// Spike 0b (nur Testsystem): Messseite für die einheitliche Anmeldung. Sie klärt drei Fragen, ohne dass die App selbst etwas davon kennt:
//   1. Unterstützt der Anmeldeanbieter prompt=none (stille Anmeldung) und prompt=login?
//   2. Wie verhält sich der Cookie-Speicher einer auf dem iPad installierten Web-App (Cookie aus dem Browser sichtbar oder nicht)?
//   3. Erscheint die Gruppen-UUID im Claim (nur Schlüssel und Form, nie Werte)?
// Aktiv NUR, wenn TESTSYSTEM_HINWEIS gesetzt ist (Testinstallation); sonst antwortet der Verteiler wie bisher (404). Der Rücksprung ist fest
// <PUBLIC_URL>/spike-0b/rueck, der Anbieter kommt aus der Umgebung (SPIKE_AUTHORIZE_URL, SPIKE_CLIENT_ID, optional SPIKE_TOKEN_URL und
// SPIKE_CLIENT_SECRET für Frage 3), nie aus der Anfrage. Es werden keine Werte gespeichert oder protokolliert, nur Klassen angezeigt.
// Ablauf der Messung: Aufrufe der Seite im Browser und als installierte Web-App, Ergebnis jeweils notieren.

import crypto from "node:crypto";
import { SPIKE_PRAEFIX, gemeinsamerCallbackAn, stateMitPraefix } from "../../packages/kern/server/oidc-callback.mjs";

const BASIS = "/spike-0b";
/** Mit OIDC_GEMEINSAMER_CALLBACK=an (Paket 1C) kommt der Anbieter an die eine gemeinsame Redirect-URI zurück; der Verteiler routet „spike.<zufall>“ hierher */
const GEMEINSAMER_RUECKSPRUNG = "/auth/iserv/callback";
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
const KOPF = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "Cache-Control": "no-store" };

/** Ordnet den Rücksprung ein (ohne Werte): was hat der Anbieter auf prompt=none/login geantwortet? */
export function bewerteRuecksprung(query) {
  const fehler = query.get("error");
  if (query.get("code")) return { klasse: "code", text: "Anmeldung ohne Rückfrage gelungen: der Anbieter hat einen Code geliefert (stille Anmeldung geht)." };
  if (fehler === "login_required") return { klasse: "login_required", text: "prompt=none wird verstanden: es besteht keine Sitzung beim Anbieter (login_required)." };
  if (fehler === "interaction_required" || fehler === "consent_required") return { klasse: fehler, text: `prompt=none wird verstanden, aber der Anbieter will eine Rückfrage (${fehler}).` };
  if (fehler === "invalid_request" || fehler === "unsupported_response_type" || fehler === "request_not_supported" || fehler === "invalid_scope") return { klasse: "nicht-unterstuetzt", text: `Der Anbieter lehnt die Anfrage ab (${fehler}): prompt=none wird wahrscheinlich nicht unterstützt.` };
  if (fehler) return { klasse: "anderer-fehler", text: `Anderer Fehler vom Anbieter (${String(fehler).replace(/[^a-z_]/gi, "").slice(0, 40)}).` };
  return { klasse: "keine-antwort", text: "Weder Code noch Fehler im Rücksprung." };
}

const istUuid = (s) => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** Beschreibt die Claims eines id_token ohne Werte: Schlüssel, und bei Gruppen nur Anzahl und wie viele wie UUIDs aussehen */
export function beschreibeClaims(claims) {
  const out = { schluessel: Object.keys(claims ?? {}).sort(), gruppen: null };
  for (const k of ["groups", "iserv_groups", "iserv:groups", "group_uuids", "iserv_uuid", "uuid"]) {
    const v = claims?.[k];
    if (Array.isArray(v)) out.gruppen = { claim: k, anzahl: v.length, alsUuid: v.filter((x) => istUuid(typeof x === "string" ? x : x?.uuid ?? x?.id)).length };
    else if (k.includes("uuid") && v !== undefined) out.gruppen ??= { claim: k, anzahl: 1, alsUuid: istUuid(v) ? 1 : 0 };
  }
  return out;
}

/** Rücksprung-Adresse: fest <publicUrl>/spike-0b/rueck, mit gemeinsamer Redirect-URI <publicUrl>/auth/iserv/callback (state mit Präfix „spike.“) */
export const ruecksprungUrl = (publicUrl, gemeinsam = false) => `${publicUrl.replace(/\/+$/, "")}${gemeinsam ? GEMEINSAMER_RUECKSPRUNG : `${BASIS}/rueck`}`;

export function baueAuthorizeUrl({ authorizeUrl, clientId, publicUrl, prompt, state, nonce, gemeinsam = false }) {
  if (prompt !== "none" && prompt !== "login") throw new Error("prompt nur none oder login");
  const u = new URL(authorizeUrl);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", ruecksprungUrl(publicUrl, gemeinsam));
  u.searchParams.set("scope", "openid profile iserv:groups iserv:uuid");
  u.searchParams.set("prompt", prompt);
  u.searchParams.set("state", state);
  u.searchParams.set("nonce", nonce);
  return u.toString();
}

const SEITE = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Spike 0b</title><link rel="manifest" href="${BASIS}/manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes">
<style>body{font:16px/1.4 system-ui,sans-serif;max-width:40rem;margin:1rem auto;padding:0 1rem}button,a.b{display:inline-block;margin:.25rem .25rem .25rem 0;padding:.5rem .8rem;border:1px solid #555;border-radius:6px;background:#fff;color:#000;text-decoration:none;font:inherit}pre{background:#eee;padding:.6rem;overflow:auto}</style></head>
<body><h1>Spike 0b</h1><p>Messseite des Testsystems. Nichts wird gespeichert, nur angezeigt.</p>
<h2>Anzeigemodus</h2><pre id="modus">…</pre>
<h2>Cookie-Speicher</h2><p>Erst im Browser setzen, dann zum Home-Bildschirm hinzufügen, dort öffnen und lesen.</p>
<button id="setzen" type="button">Cookie setzen</button><button id="lesen" type="button">Cookie lesen</button><pre id="cookie">…</pre>
<h2>Stille Anmeldung</h2><p>Der Rücksprung ist fest eingestellt. Ergebnis erscheint auf der Rücksprungseite.</p>
<a class="b" href="${BASIS}/anmelden?prompt=none">prompt=none</a><a class="b" href="${BASIS}/anmelden?prompt=login">prompt=login</a>
<script src="${BASIS}/spike.js"></script></body></html>`;

const SKRIPT = `
const modus = [
  "display-mode standalone: " + matchMedia("(display-mode: standalone)").matches,
  "navigator.standalone: " + String(navigator.standalone),
  "Cookies erlaubt: " + navigator.cookieEnabled,
  "Zeit: " + new Date().toISOString(),
];
document.getElementById("modus").textContent = modus.join("\\n");
const ausgabe = (t) => { document.getElementById("cookie").textContent = t; };
document.getElementById("setzen").onclick = async () => { const r = await fetch("${BASIS}/cookie", { method: "POST" }); ausgabe("gesetzt: HTTP " + r.status + " (" + new Date().toISOString() + ")"); };
document.getElementById("lesen").onclick = async () => { const r = await fetch("${BASIS}/cookie"); const j = await r.json(); ausgabe("Cookie vorhanden: " + j.vorhanden + (j.gesetztAm ? ", gesetzt " + j.gesetztAm : "") + " | modus standalone: " + matchMedia("(display-mode: standalone)").matches); };
`;

function cookies(req) {
  const out = {};
  for (const teil of (req.headers.cookie ?? "").split(";")) {
    const i = teil.indexOf("=");
    if (i > 0) out[teil.slice(0, i).trim()] = teil.slice(i + 1).trim();
  }
  return out;
}

const antworte = (res, status, typ, body, extra = {}) => {
  res.writeHead(status, { "Content-Type": typ, ...KOPF, ...extra });
  res.end(body);
  return true;
};

/**
 * Behandelt Anfragen unter /spike-0b. Liefert true, wenn behandelt. Ohne TESTSYSTEM_HINWEIS immer false (Verteiler antwortet wie bisher).
 * `holen` ist für Tests austauschbar (Tausch des Codes beim Anbieter).
 */
export async function spikeBehandeln(req, res, { env, publicUrl, holen = fetch }) {
  if (!env.TESTSYSTEM_HINWEIS) return false;
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== BASIS && !url.pathname.startsWith(`${BASIS}/`)) return false;
  const pfad = url.pathname.slice(BASIS.length) || "/";
  const gemeinsam = gemeinsamerCallbackAn(env);
  const cookieAttr = `Path=${BASIS}/; Max-Age=3600; SameSite=Lax; HttpOnly${publicUrl.startsWith("https://") ? "; Secure" : ""}`;
  // das Cookie mit dem state muss beim Rücksprung am Wurzelpfad mitkommen (der Browser schickt ein Cookie nur unter seinem Pfad)
  const stateAttr = gemeinsam ? cookieAttr.replace(`Path=${BASIS}/`, "Path=/auth/iserv/") : cookieAttr;
  if (pfad === "/" && req.method === "GET") return antworte(res, 200, "text/html; charset=utf-8", SEITE, { "Content-Security-Policy": CSP });
  if (pfad === "/spike.js") return antworte(res, 200, "text/javascript; charset=utf-8", SKRIPT);
  if (pfad === "/manifest.webmanifest") {
    return antworte(res, 200, "application/manifest+json", JSON.stringify({ name: "Spike 0b", short_name: "Spike", start_url: `${BASIS}/`, scope: `${BASIS}/`, display: "standalone", background_color: "#ffffff", theme_color: "#b42318" }));
  }
  if (pfad === "/cookie" && req.method === "POST") {
    return antworte(res, 200, "application/json", '{"ok":true}', { "Set-Cookie": `spike0b=${Date.now()}; ${cookieAttr}` });
  }
  if (pfad === "/cookie" && req.method === "GET") {
    const wert = cookies(req).spike0b;
    return antworte(res, 200, "application/json", JSON.stringify({ vorhanden: !!wert, gesetztAm: wert ? new Date(Number(wert)).toISOString() : null }));
  }
  if (pfad === "/anmelden" && req.method === "GET") {
    const prompt = url.searchParams.get("prompt");
    if (!env.SPIKE_AUTHORIZE_URL || !env.SPIKE_CLIENT_ID) return antworte(res, 503, "text/plain; charset=utf-8", "SPIKE_AUTHORIZE_URL und SPIKE_CLIENT_ID fehlen in der Umgebung des Testsystems.");
    if (prompt !== "none" && prompt !== "login") return antworte(res, 400, "text/plain; charset=utf-8", "prompt nur none oder login.");
    const zufall = crypto.randomBytes(16).toString("hex");
    const state = gemeinsam ? stateMitPraefix(SPIKE_PRAEFIX, zufall) : zufall;
    const ziel = baueAuthorizeUrl({ authorizeUrl: env.SPIKE_AUTHORIZE_URL, clientId: env.SPIKE_CLIENT_ID, publicUrl, prompt, state, nonce: crypto.randomBytes(16).toString("hex"), gemeinsam });
    return antworte(res, 302, "text/plain; charset=utf-8", "", { Location: ziel, "Set-Cookie": `spike0b-state=${state}; ${stateAttr}` });
  }
  if (pfad === "/rueck" && req.method === "GET") {
    const stimmt = cookies(req)["spike0b-state"] && cookies(req)["spike0b-state"] === url.searchParams.get("state");
    const bewertung = bewerteRuecksprung(url.searchParams);
    let claims = null;
    let tauschFehler = null;
    if (stimmt && url.searchParams.get("code") && env.SPIKE_TOKEN_URL && env.SPIKE_CLIENT_SECRET) {
      try {
        const r = await holen(env.SPIKE_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code"), redirect_uri: ruecksprungUrl(publicUrl, gemeinsam), client_id: env.SPIKE_CLIENT_ID, client_secret: env.SPIKE_CLIENT_SECRET }),
        });
        const j = await r.json();
        const teil = String(j.id_token ?? "").split(".")[1];
        claims = teil ? beschreibeClaims(JSON.parse(Buffer.from(teil, "base64url").toString("utf8"))) : null;
        if (!claims) tauschFehler = `Kein id_token (HTTP ${r.status}).`;
      } catch (e) {
        tauschFehler = `Tausch fehlgeschlagen (${e?.name ?? "Fehler"}).`;
      }
    }
    const ergebnis = { zustandPasst: !!stimmt, ...bewertung, claims, tauschFehler };
    return antworte(
      res, 200, "text/html; charset=utf-8",
      `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Spike 0b: Rücksprung</title><body style="font:16px/1.4 system-ui;max-width:40rem;margin:1rem auto;padding:0 1rem"><h1>Rücksprung</h1><pre>${JSON.stringify(ergebnis, null, 2).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</pre><p><a href="${BASIS}/">Zurück</a></p>`,
      { "Content-Security-Policy": CSP, "Set-Cookie": `spike0b-state=; ${stateAttr}; Max-Age=0` },
    );
  }
  return antworte(res, 404, "text/plain; charset=utf-8", "Nicht gefunden.");
}
