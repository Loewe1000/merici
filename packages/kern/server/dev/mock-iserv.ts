// Nachgebauter IServ-OIDC-Server – NUR für lokale Tests, niemals produktiv verwenden.
//
//   npx tsx server/dev/mock-iserv.ts            (Port 9400, oder MOCK_ISERV_PORT)
//
// Dann den Server starten mit
//   ISERV_URL=http://localhost:9400 OIDC_CLIENT_ID=<key aus profil.app.ts> OIDC_CLIENT_SECRET=geheim
//
// Er bildet die IServ-Pfade (/iserv/auth/…), client_secret_post, PKCE (S256) und das
// Claim-Format von IServ nach (groups als Objekt-Map mit id/uuid/act/name).
// Welche Person sich „anmeldet“, wählt man per  GET /mock/select?user=teacher|student|nogroups
// oder über die Seite, die /iserv/auth/auth ohne Vorauswahl anzeigt.

import http from "node:http";
import crypto from "node:crypto";
import { profil } from "../../src/shared/profil.ts";

const port = Number(process.env.MOCK_ISERV_PORT ?? 9400);
const issuer = `http://localhost:${port}`;
const clientId = process.env.MOCK_CLIENT_ID ?? profil.key;
const clientSecret = process.env.MOCK_CLIENT_SECRET ?? "geheim";

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const kid = "mock-key-1";
const jwk = { ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };

const klasse5a = { id: 20001, uuid: "0b6f2c1e-5a5a-4c1e-9d11-000000005a5a", act: "klasse.5a", name: "Klasse 5a" };
const users: Record<string, Record<string, unknown>> = {
  teacher: {
    sub: "pairwise-teacher-1",
    uuid: "uuid-teacher-1",
    preferred_username: "max.beispiel",
    name: "Max Beispiel",
    given_name: "Max",
    family_name: "Beispiel",
    email: "max.beispiel@schule.example",
    roles: [{ id: "ROLE_TEACHER", name: "Lehrer" }],
    groups: {
      "10002": { id: 10002, uuid: "uuid-lehrer", act: "lehrer", name: "Lehrer" },
      "20001": klasse5a,
    },
  },
  student: {
    sub: "pairwise-student-1",
    uuid: "uuid-student-1",
    preferred_username: "anna.test",
    name: "Anna Test",
    given_name: "Anna",
    family_name: "Test",
    email: "anna.test@schule.example",
    roles: [{ id: "ROLE_STUDENT", name: "Schüler" }],
    groups: {
      "10006": { id: 10006, uuid: "uuid-schueler", act: "schueler", name: "Schüler" },
      "20001": klasse5a,
    },
  },
  nogroups: {
    sub: "pairwise-student-2",
    preferred_username: "ohne.gruppen",
    name: "Ohne Gruppen",
  },
};

let selected: string | null = process.env.MOCK_ISERV_USER ?? null;
const codes = new Map<string, { user: string; nonce?: string; challenge?: string; redirectUri: string; scope: string }>();
const tokens = new Map<string, { user: string; scope: string }>();

function b64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function signJwt(payload: Record<string, unknown>) {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const body = b64url(JSON.stringify(payload));
  const signature = crypto.sign("sha256", Buffer.from(`${header}.${body}`), privateKey);
  return `${header}.${body}.${b64url(signature)}`;
}

/** Claims je nach freigegebenen Scopes, wie IServ: groups nur mit iserv:groups usw. */
function claimsFor(userKey: string, scope: string) {
  const u = users[userKey];
  const scopes = new Set(scope.split(" "));
  const claims: Record<string, unknown> = { sub: u.sub };
  if (scopes.has("profile")) for (const k of ["name", "given_name", "family_name", "preferred_username"]) if (u[k]) claims[k] = u[k];
  if (scopes.has("email") && u.email) Object.assign(claims, { email: u.email, email_verified: true });
  if ((scopes.has("iserv:groups") || scopes.has("groups")) && u.groups) claims.groups = u.groups;
  if ((scopes.has("iserv:roles") || scopes.has("roles")) && u.roles) claims.roles = u.roles;
  if ((scopes.has("iserv:uuid") || scopes.has("uuid")) && u.uuid) claims.uuid = u.uuid;
  return claims;
}

function json(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString();
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", issuer);
  try {
    if (url.pathname === "/.well-known/openid-configuration") {
      return json(res, 200, {
        issuer,
        authorization_endpoint: `${issuer}/iserv/auth/auth`,
        token_endpoint: `${issuer}/iserv/auth/public/token`,
        userinfo_endpoint: `${issuer}/iserv/auth/userinfo`,
        jwks_uri: `${issuer}/iserv/auth/public/jwk`,
        scopes_supported: ["openid", "profile", "email", "iserv:groups", "iserv:roles", "iserv:uuid", "groups", "roles", "uuid"],
        response_types_supported: ["code", "code id_token", "id_token", "token id_token"],
        subject_types_supported: ["pairwise"],
        id_token_signing_alg_values_supported: ["RS256"],
        token_endpoint_auth_methods_supported: ["client_secret_post"],
      });
    }
    if (url.pathname === "/iserv/auth/public/jwk") return json(res, 200, { keys: [jwk] });

    if (url.pathname === "/mock/select") {
      const user = url.searchParams.get("user") ?? "";
      if (!users[user]) return json(res, 400, { error: "unknown user" });
      selected = user;
      return json(res, 200, { selected });
    }

    if (url.pathname === "/iserv/auth/auth") {
      const p = url.searchParams;
      if (p.get("client_id") !== clientId) return json(res, 400, { error: "invalid_client" });
      if (p.get("response_type") !== "code") return json(res, 400, { error: "unsupported_response_type" });
      const redirectUri = p.get("redirect_uri") ?? "";
      const user = p.get("mock_user") ?? selected;
      if (!user) {
        // Auswahlseite (für Tests im Browser)
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        const links = Object.keys(users).map((k) => {
          const q = new URLSearchParams(p);
          q.set("mock_user", k);
          return `<li><a href="/iserv/auth/auth?${q}">${k}</a></li>`;
        });
        return res.end(`<h1>Mock-IServ</h1><p>Als wen anmelden?</p><ul>${links.join("")}</ul>`);
      }
      if (p.get("code_challenge") && p.get("code_challenge_method") !== "S256") return json(res, 400, { error: "invalid_request" });
      const code = crypto.randomBytes(16).toString("hex");
      codes.set(code, {
        user,
        nonce: p.get("nonce") ?? undefined,
        challenge: p.get("code_challenge") ?? undefined,
        redirectUri,
        scope: p.get("scope") ?? "openid",
      });
      const target = new URL(redirectUri);
      target.searchParams.set("code", code);
      if (p.get("state")) target.searchParams.set("state", p.get("state")!);
      res.writeHead(302, { Location: target.href });
      return res.end();
    }

    if (url.pathname === "/iserv/auth/public/token" && req.method === "POST") {
      const form = new URLSearchParams(await readBody(req));
      if (req.headers.authorization) return json(res, 401, { error: "invalid_client", error_description: "nur client_secret_post" });
      if (form.get("client_id") !== clientId || form.get("client_secret") !== clientSecret) return json(res, 401, { error: "invalid_client" });
      const entry = codes.get(form.get("code") ?? "");
      codes.delete(form.get("code") ?? "");
      if (!entry || form.get("grant_type") !== "authorization_code") return json(res, 400, { error: "invalid_grant" });
      if (form.get("redirect_uri") !== entry.redirectUri) return json(res, 400, { error: "invalid_grant", error_description: "redirect_uri mismatch" });
      if (entry.challenge) {
        const verifier = form.get("code_verifier") ?? "";
        if (b64url(crypto.createHash("sha256").update(verifier).digest()) !== entry.challenge) {
          return json(res, 400, { error: "invalid_grant", error_description: "PKCE" });
        }
      }
      const accessToken = crypto.randomBytes(24).toString("hex");
      tokens.set(accessToken, { user: entry.user, scope: entry.scope });
      const now = Math.floor(Date.now() / 1000);
      const idToken = signJwt({
        iss: issuer,
        aud: clientId,
        iat: now,
        exp: now + 3600,
        nonce: entry.nonce,
        ...claimsFor(entry.user, entry.scope),
      });
      return json(res, 200, { access_token: accessToken, token_type: "Bearer", expires_in: 3600, id_token: idToken, scope: entry.scope });
    }

    if (url.pathname === "/iserv/auth/userinfo") {
      const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      const entry = tokens.get(token);
      if (!entry) return json(res, 401, { error: "invalid_token" });
      return json(res, 200, claimsFor(entry.user, entry.scope));
    }

    json(res, 404, { error: "not found" });
  } catch (error) {
    json(res, 500, { error: String(error) });
  }
});

server.listen(port, () => console.log(`[mock-iserv] läuft auf ${issuer} (Client-ID ${clientId}, Secret ${clientSecret})`));
