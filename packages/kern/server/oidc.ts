// Anmeldung per OpenID Connect (Authorization Code Flow + PKCE + state/nonce, vertraulicher Client), für jeden Anbieter:
//   /auth/iserv/…     Anbieter aus der .env (unverändert: gleiche Redirect-URI, gleiche users.sub), ohne .env ein in die
//                     Datenbank übernommener IServ-Anbieter; gibt es keinen von beiden, führt /auth/iserv/login zum ersten
//                     eingeschalteten Anbieter (die Anmeldeseite kennt nur diese eine Adresse als Standard)
//   /auth/sso/:id/…   Anbieter aus der Datenbank (Verwaltung → „Anmeldung“, kern/server/sso-providers.ts)
// Je Anbieter: GET login, GET callback, GET test (Testanmeldung nur für Admins: legt niemanden an, zeigt die Claims in der
// Verwaltung, hält sie nur kurz im Speicher).
//
// IServ-Endpunkte (doku.iserv.de/manage/system/sso/):
//   Authorization  /iserv/auth/auth
//   Token          /iserv/auth/public/token   (Client-Authentifizierung: client_secret_post)
//   UserInfo       /iserv/auth/userinfo
//   JWKS           /iserv/auth/public/jwk
// Discovery: <Basis-URL>/.well-known/openid-configuration, Issuer = Basis-URL.

import { Hono, type Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import * as client from "openid-client";
import type { Config } from "@app/server/config.ts";
import { get, run, newId, nowIso, type Db, type UserRow } from "@app/server/db.ts";
import { parseClaims, provisionUser, type ProvisioningOptions } from "./provisioning.ts";
import { createSession, destroyFachSession, destroySession, isAdmin, loadSession, type SessionOptions } from "./sessions.ts";
import { serverProfil } from "./profil.ts";
import { rememberAddress } from "./mail/prefs.ts";
import { ensureSsoSchema } from "./sso-schema.ts";
import { audit, authState, iservRouteProvider, ssoRouteProvider, type RuntimeProvider } from "./sso-providers.ts";
import { prepareClaims, provisioningFor, rememberIdentity, testResultFor } from "./sso-provision.ts";
import type { SsoTestResult } from "../src/shared/sso-types.ts";
import { basisPfad, mitBasis } from "./basis.ts";
import { gemeinsamerCallback, stateGehoertZu, stateMitPraefix } from "./oidc-callback.mjs";
import { istCookieDuplikat } from "./konto/cookie-waechter.ts";
import { kontoNachLogin } from "./konto/personen.ts";
import { fachPersonGesperrt, fachPersonZugeordnet, kontoKontext, kontoPruefung, kontoSchichtLaeuft, legeKontoSitzungAn, merkeFachAnmeldung } from "./konto/sitzung.ts";
import { flowGeraet, geraetAus, merkeFlowGeraet, verknuepfeFachSitzung } from "./konto/leerlauf.ts";
import { neuAnmeldenParameter } from "./konto/neu-anmelden.ts";
import { anmeldeRuecksprung, merkeAnmeldeRuecksprung } from "./konto/anmelde-ruecksprung.ts";
import {
  STILLE_NEIN_TEXT, STILLE_ROUTE, istDiePerson, istStilleFlow, loescheStilleVersuch, merkeStilleFlow, notiereStilleVersuch, pruefeStilleAnfrage,
  stilleIdentitaetUrteil, stilleRueckkehrPruefen, stilleStartPruefen, type StilleFlowSpalten,
} from "./konto/stille-anmeldung.ts";

const FLOW_COOKIE = serverProfil.cookies.oidc;
const FLOW_MAX_AGE_S = 10 * 60;
/** Rücksprung nach einer Testanmeldung: Verwaltung → „Anmeldung“ */
export const TEST_RETURN = "/#/lehrkraft/verwaltung/anmeldung";

function isInsecure(url: string): boolean {
  return url.startsWith("http://");
}

// --- Discovery-Zwischenspeicher: je Anbieter und Stand (updated_at); beim Speichern geleert (clearDiscovery) ---

const discoveryCache = new Map<string, Promise<client.Configuration>>();

async function loadConfiguration(provider: RuntimeProvider, isProduction: boolean): Promise<client.Configuration> {
  const issuer = new URL(provider.issuer);
  const insecure = isInsecure(issuer.href);
  if (insecure && isProduction) {
    throw new Error(provider.source === "env" ? "OIDC_ISSUER/ISERV_URL muss in Produktion https:// verwenden." : "Der Issuer muss in Produktion https:// verwenden.");
  }
  if (!provider.clientSecret) throw new Error("Client-Geheimnis fehlt oder lässt sich nicht entschlüsseln.");
  const auth = client.ClientSecretPost(provider.clientSecret);
  try {
    return await client.discovery(issuer, provider.clientId, undefined, auth, {
      execute: insecure ? [client.allowInsecureRequests] : [],
      timeout: 10,
    });
  } catch (error) {
    if (provider.kind !== "iserv") throw error;
    // Fallback: bekannte IServ-Pfade, falls das Discovery-Dokument nicht erreichbar/abweichend ist.
    console.warn(`[sso] Discovery unter ${issuer.origin}/.well-known/openid-configuration fehlgeschlagen (${(error as Error).message}). Verwende die bekannten IServ-Endpunkte.`);
    const base = provider.iservUrl ? new URL(provider.iservUrl).origin : issuer.origin;
    const configuration = new client.Configuration(
      {
        issuer: issuer.href.replace(/\/$/, ""),
        authorization_endpoint: `${base}/iserv/auth/auth`,
        token_endpoint: `${base}/iserv/auth/public/token`,
        userinfo_endpoint: `${base}/iserv/auth/userinfo`,
        jwks_uri: `${base}/iserv/auth/public/jwk`,
      },
      provider.clientId,
      undefined,
      auth,
    );
    if (insecure) client.allowInsecureRequests(configuration);
    return configuration;
  }
}

function getConfiguration(provider: RuntimeProvider, isProduction: boolean): Promise<client.Configuration> {
  let entry = discoveryCache.get(provider.cacheKey);
  if (!entry) {
    entry = loadConfiguration(provider, isProduction).catch((error) => {
      discoveryCache.delete(provider.cacheKey); // beim nächsten Versuch erneut laden
      throw error;
    });
    discoveryCache.set(provider.cacheKey, entry);
  }
  return entry;
}

/** Zwischengespeicherte Discovery eines Anbieters (alle Stände) verwerfen; ohne ID: alle */
export function clearDiscovery(providerId?: string) {
  for (const key of [...discoveryCache.keys()]) if (providerId === undefined || key.startsWith(`${providerId}|`)) discoveryCache.delete(key);
}

/** Für Tests: Schlüssel im Zwischenspeicher */
export const discoveryCacheKeys = () => [...discoveryCache.keys()];

/** Für Tests: zwischengespeicherte Discovery verwerfen. */
export function resetOidcCache() {
  clearDiscovery();
}

// --- Ergebnisse der Testanmeldung: nur im Speicher, je Admin das letzte, 10 Minuten ---

const testResults = new Map<string, { result: SsoTestResult; expires: number }>();

export function readTestResult(actorId: string): SsoTestResult | null {
  const entry = testResults.get(actorId);
  if (!entry) return null;
  if (entry.expires < Date.now()) { testResults.delete(actorId); return null; }
  return entry.result;
}

export function clearTestResult(actorId: string) {
  testResults.delete(actorId);
}

function storeTestResult(actorId: string, result: SsoTestResult) {
  for (const [key, entry] of testResults) if (entry.expires < Date.now()) testResults.delete(key);
  testResults.set(actorId, { result, expires: Date.now() + FLOW_MAX_AGE_S * 1000 });
}

// --- Ablauf ---

interface FlowRow extends StilleFlowSpalten {
  id: string;
  state: string;
  nonce: string;
  code_verifier: string | null;
  created_at: string;
  provider_id: string | null;
  purpose: string | null;
  actor_id: string | null;
}

export interface OidcDeps {
  db: Db;
  config: Config;
  provisioning: ProvisioningOptions;
  session: SessionOptions;
  /** Server-Geheimnis (entschlüsselt die Client-Geheimnisse der Anbieter aus der Datenbank) */
  secret?: string;
  /** angemeldete Admin-Person dieser Anfrage oder null (für die Testanmeldung); Standard: Sitzung + isAdmin */
  currentAdmin?: (c: Context) => UserRow | null;
}

function adminOf(c: Context, deps: OidcDeps): UserRow | null {
  if (deps.currentAdmin) return deps.currentAdmin(c);
  const user = loadSession(deps.db, c, deps.session);
  return user && user.role === "teacher" && isAdmin(user, deps.config) ? user : null;
}

/** Weiterleitungsziel im Browser: unter einem Basispfad (PUBLIC_URL …/mathe) davor gesetzt, kern/server/basis.ts */
const ziel = (deps: Pick<OidcDeps, "config">, pfad: string) => mitBasis(basisPfad(deps.config.publicUrl), pfad);

function fail(c: Context, deps: Pick<OidcDeps, "config">, reason: string) {
  return c.redirect(ziel(deps, `/?anmeldung=${encodeURIComponent(reason)}`), 302);
}

/**
 * Das Flow-Cookie (bindet die Anmeldung an den Browser). Mit gemeinsamer Redirect-URI (OIDC_GEMEINSAMER_CALLBACK, Paket 1C) kommt der Browser am
 * Wurzelpfad zurück (/auth/iserv/callback, nicht unter /<fach>/): Das Cookie liegt dann auf dem Anbieter-Pfad ohne Fach und trägt das Fach im Namen
 * (Physik und Mathe teilen den alten Namen), sonst wie bisher.
 */
function flowCookie(deps: Pick<OidcDeps, "config">, provider: RuntimeProvider): { name: string; path: string } {
  const gemeinsam = gemeinsamerCallback(deps.config.publicUrl);
  return gemeinsam ? { name: `${FLOW_COOKIE}_${gemeinsam.fach}`, path: provider.basePath } : { name: FLOW_COOKIE, path: ziel(deps, provider.basePath) };
}

const canLogin = (provider: RuntimeProvider) => provider.enabled && !!provider.clientSecret;

/**
 * Beginnt einen Anmeldeablauf. Mit `stille` (nur der Klick-Dialog „Fach öffnen“, Plan 2.4): prompt=none, die Flow-Zeile trägt Rücksprung und
 * erwartete Person, `opt.geraet` (Haken „Auf diesem Gerät angemeldet bleiben“ oder installierte App) steht ebenfalls dort, und die Antwort ist JSON mit der IServ-Adresse statt einer Weiterleitung (ein Formular-POST mit 302 nach IServ scheitert an
 * form-action der CSP).
 */
async function startFlow(c: Context, deps: OidcDeps, provider: RuntimeProvider, purpose: "login" | "test", actorId: string | null, stille?: { fach: string; personId: string }, opt: { nach?: string; geraet?: string } = {}) {
  let configuration: client.Configuration;
  try {
    configuration = await getConfiguration(provider, deps.config.isProduction);
  } catch (error) {
    console.error(`[sso] Anbieter ${provider.id} nicht erreichbar: ${(error as Error).message}`);
    if (purpose === "test" && actorId) return testFailed(c, deps, provider, actorId, `Anbieter nicht erreichbar: ${(error as Error).message}`);
    if (stille) return c.json({ error: STILLE_NEIN_TEXT, code: "stille-nein" }, 409);
    return fail(c, deps, "iserv-nicht-erreichbar");
  }

  // gemeinsame Redirect-URI: der state trägt das Fach („mathe.<zufall>“), der Verteiler routet den Callback danach
  const gemeinsam = gemeinsamerCallback(deps.config.publicUrl);
  const state = gemeinsam ? stateMitPraefix(gemeinsam.fach, client.randomState()) : client.randomState();
  const nonce = client.randomNonce();
  const codeVerifier = provider.pkce ? client.randomPKCECodeVerifier() : null;
  const flowId = newId();
  run(
    deps.db,
    "INSERT INTO oidc_flows (id, state, nonce, code_verifier, created_at, provider_id, purpose, actor_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    flowId, state, nonce, codeVerifier, nowIso(), provider.id, purpose, actorId,
  );
  if (stille) merkeStilleFlow(deps.db, flowId, stille.fach, stille.personId);
  // Ziel nach der Rückkehr aus einer festen Liste (Verwaltung an der Wurzel, nur mit KONTO_VERWALTUNG)
  else if (purpose === "login") {
    merkeAnmeldeRuecksprung(deps.db, flowId, opt.nach);
    kontoPruefung(() => merkeFlowGeraet(kontoKontext(deps.db, deps.session.secure), flowId, geraetAus(opt.geraet)));
  }

  const params: Record<string, string> = {
    redirect_uri: provider.redirectUri,
    scope: provider.scopes,
    state,
    nonce,
  };
  if (codeVerifier) {
    params.code_challenge = await client.calculatePKCECodeChallenge(codeVerifier);
    params.code_challenge_method = "S256";
  }
  // Testanmeldung: Konto frei wählen lassen, wo der Anbieter das kann
  if (purpose === "test" && provider.kind === "oidc") params.prompt = "select_account";
  // stille Anmeldung: IServ zeigt nie ein Formular, sondern meldet die vorhandene Sitzung oder den Fehler login_required
  if (stille) params.prompt = "none";
  // nach dem Abmelden in diesem Browser (OIDC_NACH_ABMELDEN, nur mit Konto-Schicht gesetzt): neue Anmeldung beim Anbieter verlangen (geteilte Geräte)
  else if (purpose === "login") Object.assign(params, neuAnmeldenParameter(c, deps.session.secure) ?? {});
  const cookie = flowCookie(deps, provider);
  setCookie(c, cookie.name, flowId, {
    httpOnly: true,
    sameSite: "Lax",
    secure: deps.session.secure,
    path: cookie.path,
    maxAge: FLOW_MAX_AGE_S,
  });
  const adresse = client.buildAuthorizationUrl(configuration, params).href;
  if (stille) return c.json({ url: adresse });
  return c.redirect(adresse, 302);
}

function testFailed(c: Context, deps: OidcDeps, provider: RuntimeProvider, actorId: string, error: string) {
  storeTestResult(actorId, {
    providerId: provider.id, providerLabel: provider.label, at: nowIso(), error,
    claims: {}, groups: null, roles: null, preview: { role: "student", classes: [], admin: false, name: "", warnings: [] },
  });
  audit(deps.db, actorId, "provider.test-failed", provider.id);
  return c.redirect(ziel(deps, TEST_RETURN), 302);
}

async function finishFlow(c: Context, deps: OidcDeps, provider: RuntimeProvider) {
  const { db, config, session } = deps;
  // doppeltes Session-Cookie (Cookie-Wächter): Anmeldung abbrechen, ein untergeschobenes Cookie würde die neue Sitzung überdecken
  if (istCookieDuplikat(c)) return fail(c, deps, "cookie-doppelt");
  // gemeinsame Redirect-URI: Der Verteiler leitet nach dem Präfix im state hierher, trotzdem gilt nur ein state mit dem Präfix dieses Fachs
  // (ein state eines anderen Fachs, auch bei direktem Aufruf, endet hier ohne etwas zu lesen oder zu löschen)
  const gemeinsam = gemeinsamerCallback(config.publicUrl);
  if (gemeinsam && !stateGehoertZu(c.req.query("state"), gemeinsam.fach)) return fail(c, deps, "abgelaufen");
  const cookie = flowCookie(deps, provider);
  const flowId = getCookie(c, cookie.name);
  deleteCookie(c, cookie.name, { path: cookie.path, secure: session.secure });
  const flow = flowId ? get<FlowRow>(db, "SELECT * FROM oidc_flows WHERE id = ?", flowId) : undefined;
  if (flow) run(db, "DELETE FROM oidc_flows WHERE id = ?", flow.id);
  const isTest = flow?.purpose === "test";
  // Testanmeldung: nur die Admin-Person, die sie gestartet hat
  const admin = isTest ? adminOf(c, deps) : null;
  if (isTest && (!admin || admin.id !== flow!.actor_id)) return fail(c, deps, "abgelaufen");

  // Stille Anmeldung (Plan 2.4): Zuerst muss die mitgesendete Konto-Sitzung noch zur erwarteten Person gehören, sonst Abbruch ohne Fach-Sitzung
  // (Personenwechsel zwischen Start und Rückkehr). Nur der Umgebungsanbieter kennt den stillen Weg. Die Flow-Zeile ist schon gelöscht (einmalig).
  let stille: Extract<ReturnType<typeof stilleRueckkehrPruefen>, { art: "ok" }> | null = null;
  if (flow && !isTest && istStilleFlow(flow)) {
    if (provider.source !== "env") return fail(c, deps, "stille-nein");
    const rueckkehr = kontoPruefung(() => stilleRueckkehrPruefen(db, session.secure, c, flow));
    if (rueckkehr.art !== "ok") return fail(c, deps, rueckkehr.art === "person" ? "stille-person" : "stille-nein");
    stille = rueckkehr;
  }

  const query = new URL(c.req.url).search;
  const errorParam = c.req.query("error");
  if (errorParam) {
    console.warn(`[sso] Anbieter ${provider.id} meldet: ${errorParam}`);
    if (isTest) return testFailed(c, deps, provider, admin!.id, `Der Anbieter meldet „${errorParam}“.`);
    // login_required, interaction_required und alles andere: zurück zur normalen Anmeldeseite, die Konto-Sitzung bleibt, kein weiterer stiller Versuch
    if (stille) return fail(c, deps, "stille-nein");
    return fail(c, deps, errorParam === "access_denied" ? "abgebrochen" : "fehler");
  }
  // Flows von vor dem Umbau (ohne provider_id) gehören zum .env-Anbieter
  const flowProvider = flow?.provider_id ?? (provider.source === "env" ? provider.id : null);
  if (!flow || flowProvider !== provider.id || Date.parse(flow.created_at) < Date.now() - FLOW_MAX_AGE_S * 1000) {
    return fail(c, deps, "abgelaufen");
  }
  if (!isTest && !canLogin(provider)) return fail(c, deps, "sso-aus");

  try {
    const configuration = await getConfiguration(provider, config.isProduction);
    // Die redirect_uri für den Token-Request wird aus dieser URL abgeleitet – deshalb PUBLIC_URL verwenden,
    // nicht die (evtl. per Reverse-Proxy umgeschriebene) interne Adresse.
    const currentUrl = new URL(provider.redirectUri + query);
    const tokens = await client.authorizationCodeGrant(configuration, currentUrl, {
      expectedState: flow.state,
      expectedNonce: flow.nonce,
      pkceCodeVerifier: flow.code_verifier ?? undefined,
      idTokenExpected: true,
    });
    const idClaims = tokens.claims();
    if (!idClaims) throw new Error("Kein ID-Token erhalten");

    let userinfo: Record<string, unknown> = {};
    try {
      userinfo = await client.fetchUserInfo(configuration, tokens.access_token, idClaims.sub);
    } catch (error) {
      console.warn(`[sso] UserInfo-Abruf fehlgeschlagen, verwende nur ID-Token-Claims: ${(error as Error).message}`);
    }
    const claims: Record<string, unknown> = { ...idClaims, ...userinfo };

    if (isTest) {
      const { nonce: _n, at_hash: _a, c_hash: _c, ...shown } = claims;
      storeTestResult(admin!.id, { providerId: provider.id, providerLabel: provider.label, at: nowIso(), ...testResultFor(provider, shown, deps.provisioning, config.adminAccounts) });
      audit(db, admin!.id, "provider.test", provider.id);
      console.log(`[sso] Testanmeldung über ${provider.id} (nichts angelegt)`);
      return c.redirect(ziel(deps, TEST_RETURN), 302);
    }

    const prepared = prepareClaims(provider, claims);
    // Stille Anmeldung: Passt die Identität aus den Claims zur erwarteten Person? Ohne iserv_uuid (hier oder in der Konto-Identität) gibt es
    // weder stille Anmeldung noch Verknüpfung: normale Anmeldung, die Konto-Sitzung bleibt stehen, es wird nichts angelegt. Bei Widerspruch
    // (anderer Mensch im IServ-Browser) wird nichts verknüpft: die Person aus den Claims meldet sich normal an, die alte Konto-Sitzung geht.
    let stilleAktiv = stille !== null;
    if (stille) {
      const urteil = kontoPruefung(() => stilleIdentitaetUrteil(stille!.k, stille!.erwartet, parseClaims(prepared).uuid, stille!.sitzung.uuid));
      if (urteil === "nein") return fail(c, deps, "stille-nein");
      if (urteil === "widerspruch") stilleAktiv = false;
    }
    const result = provisionUser(db, prepared, provisioningFor(provider, deps.provisioning));
    for (const warning of result.warnings) console.warn(`[sso] ${warning}`);
    rememberIdentity(db, provider, String(idClaims.sub), result.user.id, prepared);
    // Adresse für E-Mail-Benachrichtigungen (Claim „email“): Lehrkräfte immer, Kinder nur mit eingeschalteter Benachrichtigung
    try { rememberAddress(db, result.user, claims.email); }
    catch (error) { console.warn(`[mail] Adresse nicht gespeichert: ${(error as Error).message}`); }
    // Gemeinsames Konto: Person, Zuordnung und Identität des Fachs, nur für Logins über den Umgebungs-IServ (Anbieter aus der Verwaltung
    // und übernommene Anbieter bekommen nie eine Konto-Identität, Plan 2.5a). Ohne KONTO_SCHICHT=an (Standard) tut das nichts.
    // Ein Fehler hier bricht die Anmeldung im Fach nicht ab, mit einer Ausnahme (fail-closed, siehe unten): Hat die Person noch keine Zuordnung,
    // lässt sich ihre Sperre nicht prüfen.
    let kontoPerson: string | null = null;
    let kontoSchrittFehler = false;
    if (provider.source === "env") {
      try {
        const konto = kontoNachLogin(db, { userId: result.user.id, rolle: result.user.role, sub: result.user.sub ?? "", uuid: result.user.iserv_uuid, origin: result.user.origin });
        if ("personId" in konto) kontoPerson = konto.personId;
      } catch (error) { kontoSchrittFehler = true; console.warn(`[konto] Konto-Schritt nach der Anmeldung übersprungen: ${(error as Error).message}`); }
    }
    // Gesperrte Konto-Person (Plan 2.3): keine Sitzung, weder im Fach noch im Konto. Die Prüfung steht nach dem Konto-Schritt, damit auch eine
    // gerade erst zugeordnete Fach-Person einer gesperrten Person draußen bleibt. Scheitert die Prüfung selbst, gilt die Anmeldung als gescheitert.
    if (fachPersonGesperrt(db, result.user.id)) {
      console.warn(`[sso] Anmeldung abgewiesen (gesperrt): ${result.user.id.slice(0, 8)}…`);
      return fail(c, deps, "gesperrt");
    }
    // Scheiterte der Konto-Schritt (etwa SQLITE_BUSY) und hat die Fach-Person noch keine Zuordnung (erster Login in diesem Fach), fand die
    // Sperrprüfung oben nichts: eine gesperrte Person käme sonst hinein. Bei laufender Schicht deshalb abweisen (fail-closed, Plan 2.3);
    // wer schon eine Zuordnung hat, wurde oben geprüft und bleibt von einem späteren Fehler des Schritts unberührt. Ohne Schicht tut das nichts.
    if (kontoSchrittFehler && kontoSchichtLaeuft(db, session.secure) && !fachPersonZugeordnet(db, result.user.id)) {
      console.warn(`[sso] Anmeldung abgewiesen (Sperre nicht prüfbar, Konto-Schritt gescheitert): ${result.user.id.slice(0, 8)}…`);
      return fail(c, deps, "fehler");
    }
    // Stille Anmeldung: Der Konto-Schritt muss genau die erwartete Person ergeben (sonst gehörte die Fach-Person zu einer anderen), und ein Kind
    // ohne Klasse geht den normalen Weg. In allen Fällen bleibt die Konto-Sitzung stehen und es entsteht keine Fach-Sitzung.
    if (stilleAktiv) {
      const gleich = kontoPerson !== null && kontoPruefung(() => istDiePerson(stille!.k, kontoPerson!, stille!.erwartet));
      if (!gleich || (result.user.role === "student" && result.classIds.length === 0)) {
        console.warn(`[sso] Stille Anmeldung abgebrochen: ${result.user.id.slice(0, 8)}…`);
        return fail(c, deps, "stille-nein");
      }
    }
    console.log(
      `[sso] Anmeldung${provider.source === "env" ? "" : ` (${provider.id.slice(0, 8)})`}: ${result.user.role === "teacher" ? "Lehrkraft" : "Schüler:in"} ${result.user.id.slice(0, 8)}…, ` +
        `${result.classIds.length} Klasse(n)${result.linkedImport ? ", mit CSV-Import verknüpft" : ""}`,
    );
    // Mit laufender Konto-Schicht endet beim Login die Sitzung des Browsers (alte Fach-Zeile, alte Konto-Sitzung): Wechsel der Person am
    // gemeinsamen Gerät (Plan 2.3; der Callback tat das bisher nicht, anders als Code, Einladung, lokaler Admin und Demo). Ohne Schicht
    // bleibt alles wie vorher.
    // Stille Anmeldung: dieselbe Person bleibt, nur die Fach-Zeile dieses Browsers wird ersetzt und die Konto-Sitzung nicht berührt.
    if (stilleAktiv) destroyFachSession(db, c, session);
    else if (kontoSchichtLaeuft(db, session.secure)) destroySession(db, c, session);
    const fachHash = createSession(db, c, result.user.id, session);
    const geraet = flowGeraet(flow);
    // eigene Leerlauf-Frist im Fach (Paket 19); entsteht gleich eine Konto-Sitzung oder gibt es sie schon (still), gilt deren Frist
    merkeFachAnmeldung(db, fachHash, geraet);
    if (stilleAktiv) {
      kontoPruefung(() => verknuepfeFachSitzung(stille!.k, fachHash, stille!.sitzung.idHash));
      // gelungen: der Zähler der Schleifenbremse für dieses Fach entfällt (Fehler hier ändern am Login nichts)
      try { loescheStilleVersuch(stille!.k, stille!.sitzung.idHash); }
      catch (error) { console.warn(`[konto] Zähler der stillen Anmeldung nicht zurückgesetzt: ${(error as Error).message}`); }
    }
    // Nur dieser Login (Umgebungs-IServ, Person im Konto) stellt eine Konto-Sitzung aus; ohne KONTO_SITZUNG=an im Fach tut das nichts.
    // Ein Fehler hier bricht die Anmeldung im Fach nicht ab (die Person bleibt dann nur im Fach angemeldet).
    if (kontoPerson && !stilleAktiv) {
      try { legeKontoSitzungAn(db, c, kontoPerson, { secure: session.secure, uuid: result.user.iserv_uuid, geraet, fachSitzung: fachHash }); }
      catch (error) { console.warn(`[konto] Konto-Sitzung nicht ausgestellt: ${(error as Error).message}`); }
    }
    return c.redirect(anmeldeRuecksprung(flow) ?? ziel(deps, "/"), 302);
  } catch (error) {
    const e = error as Error & { code?: string; error?: string; error_description?: string };
    console.error(`[sso] Anmeldung fehlgeschlagen: ${e.code ?? ""} ${e.error ?? ""} ${e.error_description ?? ""} ${e.message}`.replace(/\s+/g, " ").trim());
    if (isTest) return testFailed(c, deps, provider, admin!.id, `Anmeldung fehlgeschlagen: ${e.error_description ?? e.error ?? e.message}`);
    return fail(c, deps, "fehler");
  }
}

function startTest(c: Context, deps: OidcDeps, provider: RuntimeProvider | null) {
  const admin = adminOf(c, deps);
  if (!admin) return c.json({ error: "Die Testanmeldung dürfen nur Admins starten." }, 403);
  if (!provider) return c.json({ error: "Diesen Anbieter gibt es nicht." }, 404);
  if (!provider.clientSecret) return testFailed(c, deps, provider, admin.id, "Das Client-Geheimnis fehlt oder lässt sich nicht entschlüsseln. Bitte neu eintragen.");
  return startFlow(c, deps, provider, "test", admin.id);
}

/** /auth/iserv: .env-Anbieter (unverändert), sonst übernommener IServ-Anbieter, sonst Weiterleitung zum ersten Anbieter */
export function oidcRoutes(deps: OidcDeps) {
  const { db, config } = deps;
  ensureSsoSchema(db);
  const app = new Hono();
  const provider = () => iservRouteProvider(db, config, deps.secret ?? "");

  app.get("/login", async (c) => {
    const p = provider();
    if (p && canLogin(p)) return startFlow(c, deps, p, "login", null, undefined, { nach: c.req.query("nach"), geraet: c.req.query("geraet") });
    const first = authState(db, config).buttons[0];
    const geraet = geraetAus(c.req.query("geraet"));
    if (first && first.href !== "/auth/iserv/login") return c.redirect(ziel(deps, first.href) + (geraet ? `?geraet=${geraet}` : ""), 302);
    return c.json({ error: "Die Anmeldung über IServ ist auf diesem Server nicht eingerichtet." }, 404);
  });

  // „Fach öffnen“ (Plan 2.4): fetch-POST mit JSON, Antwort { url } mit prompt=none, danach navigiert der Client. Unter /auth gilt csrfGuard nicht,
  // deshalb prüft die Route Herkunft und JSON selbst. Nein heißt 409 mit Code stille-nein: der Client nimmt den normalen Weg.
  app.post(STILLE_ROUTE, async (c) => {
    c.header("Cache-Control", "no-store");
    const abgelehnt = pruefeStilleAnfrage(c, config.publicUrl);
    if (abgelehnt) return c.json({ error: abgelehnt.error }, abgelehnt.status);
    const p = provider();
    if (!p || !canLogin(p) || p.source !== "env") return c.json({ error: STILLE_NEIN_TEXT, code: "stille-nein", grund: "aus" }, 409);
    const start = kontoPruefung(() => stilleStartPruefen(db, deps.session.secure, c));
    if (!start.ok) return c.json({ error: STILLE_NEIN_TEXT, code: "stille-nein", grund: start.grund }, 409);
    // der Versuch zählt ab jetzt (auch wenn der Browser nie zurückkommt): höchstens einer je Konto-Sitzung, Fach und Stunde
    kontoPruefung(() => notiereStilleVersuch(start.k, start.sitzung.idHash));
    return startFlow(c, deps, p, "login", null, { fach: start.k.fach, personId: start.sitzung.personId });
  });

  app.get("/test", (c) => startTest(c, deps, provider()));

  app.get("/callback", async (c) => {
    const p = provider();
    if (!p) return fail(c, deps, "sso-aus");
    return finishFlow(c, deps, p);
  });

  return app;
}

/** /auth/sso/:id: Anbieter aus der Datenbank */
export function ssoRoutes(deps: OidcDeps) {
  const { db, config } = deps;
  ensureSsoSchema(db);
  const app = new Hono();
  const provider = (id: string) => ssoRouteProvider(db, config, deps.secret ?? "", id);

  app.get("/:id/login", async (c) => {
    const p = provider(c.req.param("id"));
    if (!p || !canLogin(p)) return c.json({ error: "Diese Anmeldung ist auf diesem Server nicht eingerichtet." }, 404);
    return startFlow(c, deps, p, "login", null, undefined, { geraet: c.req.query("geraet") });
  });

  app.get("/:id/test", (c) => startTest(c, deps, provider(c.req.param("id"))));

  app.get("/:id/callback", async (c) => {
    const p = provider(c.req.param("id"));
    if (!p) return fail(c, deps, "sso-aus");
    return finishFlow(c, deps, p);
  });

  return app;
}
