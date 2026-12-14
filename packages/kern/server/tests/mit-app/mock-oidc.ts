// Kleiner OpenID-Connect-Anbieter für Tests (nur lokal, Port frei gewählt): Discovery, JWKS, Autorisierung ohne Anmeldeseite
// (meldet sofort die gewählte Person an), Token mit signiertem ID-Token (RS256), UserInfo. client_secret_post und PKCE S256.
// Für den nachgebauten IServ zum Ausprobieren im Browser siehe server/dev/mock-iserv.ts.

import http from "node:http";
import crypto from "node:crypto";
import type { AddressInfo } from "node:net";

export interface MockOidc {
  issuer: string;
  clientId: string;
  clientSecret: string;
  /** Claims der Person, die sich als Nächstes anmeldet (sub ist Pflicht) */
  user: Record<string, unknown>;
  /** Anzahl der Abrufe des Discovery-Dokuments */
  discoveryHits: number;
  /** true: der Anbieter kennt keine angemeldete Person im Browser (keine IServ-Sitzung): prompt=none endet mit error=login_required, sonst meldet er sofort die Person in `user` an */
  keineSitzung: boolean;
  /** Parameter jedes Autorisierungsaufrufs (prompt, redirect_uri, state …), der letzte zuletzt */
  autorisierungen: URLSearchParams[];
  /** Formular jedes Token-Aufrufs (redirect_uri, code …), auch der abgewiesenen; der Anbieter prüft wie ein echter, dass redirect_uri der des Autorisierungsaufrufs gleicht */
  tokenAnfragen: URLSearchParams[];
  close(): Promise<void>;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

export async function startMockOidc({ clientId = "merici-test", clientSecret = "mock-geheim", path = "" }: { clientId?: string; clientSecret?: string; path?: string } = {}): Promise<MockOidc> {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const kid = "mock-oidc-1";
  const jwk = { ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };
  const codes = new Map<string, { claims: Record<string, unknown>; nonce?: string; challenge?: string; redirectUri: string }>();
  const tokens = new Map<string, Record<string, unknown>>();

  const sign = (payload: Record<string, unknown>) => {
    const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
    const body = b64url(JSON.stringify(payload));
    return `${head}.${body}.${b64url(crypto.sign("sha256", Buffer.from(`${head}.${body}`), privateKey))}`;
  };
  const json = (res: http.ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };

  const mock: MockOidc = { issuer: "", clientId, clientSecret, user: { sub: "nobody" }, discoveryHits: 0, keineSitzung: false, autorisierungen: [], tokenAnfragen: [], close: async () => undefined };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", mock.issuer);
    const p = url.pathname.slice(path.length);
    if (p === "/.well-known/openid-configuration") {
      mock.discoveryHits += 1;
      return json(res, 200, {
        issuer: mock.issuer,
        authorization_endpoint: `${mock.issuer}/authorize`,
        token_endpoint: `${mock.issuer}/token`,
        userinfo_endpoint: `${mock.issuer}/userinfo`,
        jwks_uri: `${mock.issuer}/jwks`,
        response_types_supported: ["code"],
        subject_types_supported: ["public"],
        id_token_signing_alg_values_supported: ["RS256"],
        token_endpoint_auth_methods_supported: ["client_secret_post"],
        code_challenge_methods_supported: ["S256"],
      });
    }
    if (p === "/jwks") return json(res, 200, { keys: [jwk] });
    if (p === "/authorize") {
      const q = url.searchParams;
      if (q.get("client_id") !== clientId) return json(res, 400, { error: "invalid_client" });
      mock.autorisierungen.push(new URLSearchParams(q));
      if (q.get("prompt") === "none" && mock.keineSitzung) {
        // OpenID Connect 3.1.2.6: ohne angemeldete Person kein Passwortformular, sondern Fehler an die Redirect-URI
        const fehler = new URL(q.get("redirect_uri") ?? "");
        fehler.searchParams.set("error", "login_required");
        if (q.get("state")) fehler.searchParams.set("state", q.get("state")!);
        res.writeHead(302, { Location: fehler.href });
        return res.end();
      }
      const code = crypto.randomBytes(12).toString("hex");
      codes.set(code, { claims: { ...mock.user }, nonce: q.get("nonce") ?? undefined, challenge: q.get("code_challenge") ?? undefined, redirectUri: q.get("redirect_uri") ?? "" });
      const target = new URL(q.get("redirect_uri") ?? "");
      target.searchParams.set("code", code);
      if (q.get("state")) target.searchParams.set("state", q.get("state")!);
      res.writeHead(302, { Location: target.href });
      return res.end();
    }
    if (p === "/token" && req.method === "POST") {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      const form = new URLSearchParams(Buffer.concat(chunks).toString());
      mock.tokenAnfragen.push(new URLSearchParams(form));
      if (form.get("client_id") !== clientId || form.get("client_secret") !== clientSecret) return json(res, 401, { error: "invalid_client" });
      const entry = codes.get(form.get("code") ?? "");
      codes.delete(form.get("code") ?? "");
      if (!entry || form.get("redirect_uri") !== entry.redirectUri) return json(res, 400, { error: "invalid_grant" });
      if (entry.challenge && b64url(crypto.createHash("sha256").update(form.get("code_verifier") ?? "").digest()) !== entry.challenge) return json(res, 400, { error: "invalid_grant" });
      const access = crypto.randomBytes(16).toString("hex");
      tokens.set(access, entry.claims);
      const now = Math.floor(Date.now() / 1000);
      const idToken = sign({ iss: mock.issuer, aud: clientId, iat: now, exp: now + 300, nonce: entry.nonce, sub: entry.claims.sub, email: entry.claims.email });
      return json(res, 200, { access_token: access, token_type: "Bearer", expires_in: 300, id_token: idToken });
    }
    if (p === "/userinfo") {
      const claims = tokens.get((req.headers.authorization ?? "").replace(/^Bearer\s+/i, ""));
      return claims ? json(res, 200, claims) : json(res, 401, { error: "invalid_token" });
    }
    json(res, 404, { error: "not found" });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  mock.issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`;
  mock.close = () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); });
  return mock;
}
