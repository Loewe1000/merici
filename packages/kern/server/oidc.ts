// Anmeldung über IServ (OpenID Connect, Authorization Code Flow + PKCE + state/nonce, vertraulicher Client).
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
import { get, run, newId, nowIso, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { createSession, type SessionOptions } from "@app/server/sessions.ts";
import { serverProfil } from "./profil.ts";

const FLOW_COOKIE = serverProfil.cookies.oidc;
const FLOW_MAX_AGE_S = 10 * 60;

type SsoConfig = Config["sso"];

function isInsecure(url: string): boolean {
  return url.startsWith("http://");
}

let configPromise: Promise<client.Configuration> | null = null;

async function loadConfiguration(sso: SsoConfig, isProduction: boolean): Promise<client.Configuration> {
  const issuer = new URL(sso.issuer!);
  const insecure = isInsecure(issuer.href);
  if (insecure && isProduction) throw new Error("OIDC_ISSUER/ISERV_URL muss in Produktion https:// verwenden.");
  const auth = client.ClientSecretPost(sso.clientSecret!);
  try {
    return await client.discovery(issuer, sso.clientId!, undefined, auth, {
      execute: insecure ? [client.allowInsecureRequests] : [],
      timeout: 10,
    });
  } catch (error) {
    // Fallback: bekannte IServ-Pfade, falls das Discovery-Dokument nicht erreichbar/abweichend ist.
    console.warn(`[sso] Discovery unter ${issuer.origin}/.well-known/openid-configuration fehlgeschlagen (${(error as Error).message}). Verwende die bekannten IServ-Endpunkte.`);
    const base = sso.iservUrl ? new URL(sso.iservUrl).origin : issuer.origin;
    const configuration = new client.Configuration(
      {
        issuer: issuer.href.replace(/\/$/, ""),
        authorization_endpoint: `${base}/iserv/auth/auth`,
        token_endpoint: `${base}/iserv/auth/public/token`,
        userinfo_endpoint: `${base}/iserv/auth/userinfo`,
        jwks_uri: `${base}/iserv/auth/public/jwk`,
      },
      sso.clientId!,
      undefined,
      auth,
    );
    if (insecure) client.allowInsecureRequests(configuration);
    return configuration;
  }
}

function getConfiguration(sso: SsoConfig, isProduction: boolean): Promise<client.Configuration> {
  if (!configPromise) {
    configPromise = loadConfiguration(sso, isProduction).catch((error) => {
      configPromise = null; // beim nächsten Versuch erneut laden
      throw error;
    });
  }
  return configPromise;
}

interface FlowRow {
  id: string;
  state: string;
  nonce: string;
  code_verifier: string | null;
  created_at: string;
}

export interface OidcDeps {
  db: Db;
  config: Config;
  provisioning: ProvisioningOptions;
  session: SessionOptions;
}

function fail(c: Context, reason: string) {
  return c.redirect(`/?anmeldung=${encodeURIComponent(reason)}`, 302);
}

export function oidcRoutes(deps: OidcDeps) {
  const { db, config, provisioning, session } = deps;
  const sso = config.sso;
  const app = new Hono();

  app.get("/login", async (c) => {
    if (!sso.enabled) return c.json({ error: "Die Anmeldung über IServ ist auf diesem Server nicht eingerichtet." }, 404);
    let configuration: client.Configuration;
    try {
      configuration = await getConfiguration(sso, config.isProduction);
    } catch (error) {
      console.error(`[sso] IServ nicht erreichbar: ${(error as Error).message}`);
      return fail(c, "iserv-nicht-erreichbar");
    }

    const state = client.randomState();
    const nonce = client.randomNonce();
    const codeVerifier = sso.pkce ? client.randomPKCECodeVerifier() : null;
    const flowId = newId();
    run(db, "INSERT INTO oidc_flows (id, state, nonce, code_verifier, created_at) VALUES (?, ?, ?, ?, ?)", flowId, state, nonce, codeVerifier, nowIso());

    const params: Record<string, string> = {
      redirect_uri: sso.redirectUri,
      scope: sso.scopes,
      state,
      nonce,
    };
    if (codeVerifier) {
      params.code_challenge = await client.calculatePKCECodeChallenge(codeVerifier);
      params.code_challenge_method = "S256";
    }
    setCookie(c, FLOW_COOKIE, flowId, {
      httpOnly: true,
      sameSite: "Lax",
      secure: session.secure,
      path: "/auth/iserv",
      maxAge: FLOW_MAX_AGE_S,
    });
    return c.redirect(client.buildAuthorizationUrl(configuration, params).href, 302);
  });

  app.get("/callback", async (c) => {
    if (!sso.enabled) return fail(c, "sso-aus");
    const flowId = getCookie(c, FLOW_COOKIE);
    deleteCookie(c, FLOW_COOKIE, { path: "/auth/iserv", secure: session.secure });
    const flow = flowId ? get<FlowRow>(db, "SELECT * FROM oidc_flows WHERE id = ?", flowId) : undefined;
    if (flow) run(db, "DELETE FROM oidc_flows WHERE id = ?", flow.id);

    const query = new URL(c.req.url).search;
    const errorParam = c.req.query("error");
    if (errorParam) {
      console.warn(`[sso] IServ meldet: ${errorParam} ${c.req.query("error_description") ?? ""}`.trim());
      return fail(c, errorParam === "access_denied" ? "abgebrochen" : "fehler");
    }
    if (!flow || Date.parse(flow.created_at) < Date.now() - FLOW_MAX_AGE_S * 1000) {
      return fail(c, "abgelaufen");
    }

    try {
      const configuration = await getConfiguration(sso, config.isProduction);
      // Die redirect_uri für den Token-Request wird aus dieser URL abgeleitet – deshalb PUBLIC_URL verwenden,
      // nicht die (evtl. per Reverse-Proxy umgeschriebene) interne Adresse.
      const currentUrl = new URL(sso.redirectUri + query);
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

      const result = provisionUser(db, claims, provisioning);
      for (const warning of result.warnings) console.warn(`[sso] ${warning}`);
      console.log(
        `[sso] Anmeldung: ${result.user.role === "teacher" ? "Lehrkraft" : "Schüler:in"} ${result.user.id.slice(0, 8)}…, ` +
          `${result.classIds.length} Klasse(n)${result.linkedImport ? ", mit CSV-Import verknüpft" : ""}`,
      );
      createSession(db, c, result.user.id, session);
      return c.redirect("/", 302);
    } catch (error) {
      const e = error as Error & { code?: string; error?: string; error_description?: string };
      console.error(`[sso] Anmeldung fehlgeschlagen: ${e.code ?? ""} ${e.error ?? ""} ${e.error_description ?? ""} ${e.message}`.replace(/\s+/g, " ").trim());
      return fail(c, "fehler");
    }
  });

  return app;
}

/** Für Tests: zwischengespeicherte Discovery verwerfen. */
export function resetOidcCache() {
  configPromise = null;
}
