// Spike 0b (apps/merici-alle/spike-0b.mjs): Mock-Anbieter, der prompt=none und prompt=login beantwortet, und die Messseite des Testsystems.
// Geprüft: nur mit TESTSYSTEM_HINWEIS aktiv, fester Rücksprung, prompt nur none/login, Zustand (state) wird verglichen, Einordnung der Antwort,
// Claims nur als Schlüssel und Form (keine Werte), Cookie-Test, Manifest.
// npx tsx --test packages/kern/server/tests/spike-0b.test.ts

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { baueAuthorizeUrl, beschreibeClaims, bewerteRuecksprung, spikeBehandeln } from "../../../../apps/merici-alle/spike-0b.mjs";

const GEHEIME_UUID = "123e4567-e89b-12d3-a456-426614174000";
const ANBIETER = { aufrufe: [] as { pfad: string; prompt: string | null; redirect: string | null }[], sitzung: false };
let idp: http.Server;
let spike: http.Server;
let idpUrl = "";
let spikeUrl = "";
let env: Record<string, string> = {};

before(async () => {
  idp = http.createServer((req, res) => {
    const u = new URL(req.url!, "http://x");
    if (u.pathname === "/authorize") {
      const prompt = u.searchParams.get("prompt");
      ANBIETER.aufrufe.push({ pfad: u.pathname, prompt, redirect: u.searchParams.get("redirect_uri") });
      const ziel = new URL(u.searchParams.get("redirect_uri")!);
      ziel.searchParams.set("state", u.searchParams.get("state")!);
      if (prompt === "none" && !ANBIETER.sitzung) ziel.searchParams.set("error", "login_required");
      else ziel.searchParams.set("code", "CODE-GEHEIM-1");
      res.writeHead(302, { Location: ziel.toString() }).end();
      return;
    }
    if (u.pathname === "/token") {
      const claims = { sub: "SUB-GEHEIM-1", name: "Erika Mustermann", groups: [GEHEIME_UUID, "kein-uuid"], iserv_uuid: GEHEIME_UUID };
      const jwt = `${Buffer.from("{}").toString("base64url")}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ id_token: jwt }));
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((r) => idp.listen(0, "127.0.0.1", r));
  idpUrl = `http://127.0.0.1:${(idp.address() as AddressInfo).port}`;
  spike = http.createServer(async (req, res) => {
    if (!(await spikeBehandeln(req, res, { env, publicUrl: spikeUrl }))) res.writeHead(404).end("andere Route");
  });
  await new Promise<void>((r) => spike.listen(0, "127.0.0.1", r));
  spikeUrl = `http://127.0.0.1:${(spike.address() as AddressInfo).port}`;
  env = { TESTSYSTEM_HINWEIS: "Testsystem", SPIKE_AUTHORIZE_URL: `${idpUrl}/authorize`, SPIKE_CLIENT_ID: "client-1", SPIKE_TOKEN_URL: `${idpUrl}/token`, SPIKE_CLIENT_SECRET: "geheim-1" };
});
after(() => { idp.close(); spike.close(); });

/** Einfacher Browser: folgt Weiterleitungen und merkt sich Cookies */
async function oeffne(start: string, jar: Record<string, string> = {}) {
  let url = start;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { redirect: "manual", headers: { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ") } });
    for (const c of r.headers.getSetCookie()) {
      const [kv, ...attr] = c.split(";");
      const [k, v] = [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)];
      if (v === "" || attr.some((a) => /max-age=0/i.test(a))) delete jar[k]; else jar[k] = v;
    }
    if (r.status >= 300 && r.status < 400) { url = new URL(r.headers.get("location")!, url).toString(); continue; }
    return { r, text: await r.text(), jar, url };
  }
  throw new Error("zu viele Weiterleitungen");
}

test("ohne TESTSYSTEM_HINWEIS ist die Seite aus (Verteiler antwortet wie bisher)", async () => {
  const saved = env.TESTSYSTEM_HINWEIS;
  delete env.TESTSYSTEM_HINWEIS;
  try {
    const { r, text } = await oeffne(`${spikeUrl}/spike-0b/`);
    assert.equal(r.status, 404);
    assert.equal(text, "andere Route");
  } finally { env.TESTSYSTEM_HINWEIS = saved; }
});

test("Seite, Skript und Manifest: Manifest mit festem Bereich, strenge CSP ohne Inline-Skript", async () => {
  const seite = await oeffne(`${spikeUrl}/spike-0b/`);
  assert.equal(seite.r.status, 200);
  assert.match(seite.r.headers.get("content-security-policy")!, /script-src 'self'/);
  assert.match(seite.text, /manifest\.webmanifest/);
  assert.ok(!/<script>[^<]/.test(seite.text), "kein Inline-Skript");
  const m = JSON.parse((await oeffne(`${spikeUrl}/spike-0b/manifest.webmanifest`)).text);
  assert.equal(m.display, "standalone");
  assert.equal(m.scope, "/spike-0b/");
  assert.equal(m.start_url, "/spike-0b/");
  assert.equal((await oeffne(`${spikeUrl}/spike-0b/spike.js`)).r.status, 200);
});

test("Cookie-Test: setzen, lesen, ohne Cookie nichts gefunden", async () => {
  assert.equal(JSON.parse((await oeffne(`${spikeUrl}/spike-0b/cookie`)).text).vorhanden, false);
  const jar: Record<string, string> = {};
  const gesetzt = await fetch(`${spikeUrl}/spike-0b/cookie`, { method: "POST" });
  const sc = gesetzt.headers.getSetCookie()[0];
  assert.match(sc, /spike0b=\d+; Path=\/spike-0b\/; Max-Age=3600; SameSite=Lax; HttpOnly/);
  jar.spike0b = sc.split(";")[0].split("=")[1];
  const gelesen = JSON.parse((await oeffne(`${spikeUrl}/spike-0b/cookie`, jar)).text);
  assert.equal(gelesen.vorhanden, true);
  assert.ok(gelesen.gesetztAm);
});

test("prompt=none ohne Sitzung beim Anbieter: login_required, fester Rücksprung, Zustand stimmt", async () => {
  ANBIETER.aufrufe.length = 0; ANBIETER.sitzung = false;
  const { text } = await oeffne(`${spikeUrl}/spike-0b/anmelden?prompt=none`);
  assert.equal(ANBIETER.aufrufe.length, 1);
  assert.equal(ANBIETER.aufrufe[0].prompt, "none");
  assert.equal(ANBIETER.aufrufe[0].redirect, `${spikeUrl}/spike-0b/rueck`, "fester Rücksprung");
  const e = JSON.parse(text.match(/<pre>([\s\S]*?)<\/pre>/)![1].replaceAll("&quot;", '"'));
  assert.equal(e.klasse, "login_required");
  assert.equal(e.zustandPasst, true);
});

test("prompt=none mit Sitzung beim Anbieter: Code, Claims nur als Schlüssel und Form, keine Werte in der Antwort", async () => {
  ANBIETER.aufrufe.length = 0; ANBIETER.sitzung = true;
  const { text } = await oeffne(`${spikeUrl}/spike-0b/anmelden?prompt=none`);
  const e = JSON.parse(text.match(/<pre>([\s\S]*?)<\/pre>/)![1].replaceAll("&quot;", '"'));
  assert.equal(e.klasse, "code");
  assert.deepEqual(e.claims.gruppen, { claim: "groups", anzahl: 2, alsUuid: 1 });
  assert.ok(e.claims.schluessel.includes("groups") && e.claims.schluessel.includes("iserv_uuid"));
  for (const w of [GEHEIME_UUID, "SUB-GEHEIM-1", "Erika", "CODE-GEHEIM-1", "geheim-1"]) assert.ok(!text.includes(w), `Antwort enthält „${w}“`);
  ANBIETER.sitzung = false;
});

test("prompt=login geht an den Anbieter; andere Werte und ein fremder Zustand werden abgewiesen", async () => {
  ANBIETER.aufrufe.length = 0; ANBIETER.sitzung = true;
  await oeffne(`${spikeUrl}/spike-0b/anmelden?prompt=login`);
  assert.equal(ANBIETER.aufrufe[0].prompt, "login");
  assert.equal((await oeffne(`${spikeUrl}/spike-0b/anmelden?prompt=consent`)).r.status, 400);
  assert.equal((await oeffne(`${spikeUrl}/spike-0b/anmelden`)).r.status, 400);
  // Rücksprung ohne den Zustand aus dem Cookie: Zustand passt nicht, kein Tausch
  const fremd = await oeffne(`${spikeUrl}/spike-0b/rueck?code=abc&state=fremd`);
  const e = JSON.parse(fremd.text.match(/<pre>([\s\S]*?)<\/pre>/)![1].replaceAll("&quot;", '"'));
  assert.equal(e.zustandPasst, false);
  assert.equal(e.claims, null);
  ANBIETER.sitzung = false;
});

test("ohne Anbieter in der Umgebung: 503 statt Weiterleitung", async () => {
  const a = env.SPIKE_AUTHORIZE_URL;
  delete env.SPIKE_AUTHORIZE_URL;
  try { assert.equal((await oeffne(`${spikeUrl}/spike-0b/anmelden?prompt=none`)).r.status, 503); } finally { env.SPIKE_AUTHORIZE_URL = a; }
});

test("Einordnung des Rücksprungs und der Claims, Aufbau der Anfrage", () => {
  const q = (s: string) => new URLSearchParams(s);
  assert.equal(bewerteRuecksprung(q("code=x&state=y")).klasse, "code");
  assert.equal(bewerteRuecksprung(q("error=login_required")).klasse, "login_required");
  assert.equal(bewerteRuecksprung(q("error=interaction_required")).klasse, "interaction_required");
  assert.equal(bewerteRuecksprung(q("error=invalid_request")).klasse, "nicht-unterstuetzt");
  assert.equal(bewerteRuecksprung(q("error=<script>")).klasse, "anderer-fehler");
  assert.ok(!bewerteRuecksprung(q("error=<script>alert(1)</script>")).text.includes("<"));
  assert.equal(bewerteRuecksprung(q("")).klasse, "keine-antwort");
  assert.deepEqual(beschreibeClaims({ a: 1, groups: [GEHEIME_UUID, "x"] }).gruppen, { claim: "groups", anzahl: 2, alsUuid: 1 });
  assert.equal(beschreibeClaims({ a: 1 }).gruppen, null);
  const u = new URL(baueAuthorizeUrl({ authorizeUrl: "https://idp.example/auth", clientId: "c", publicUrl: "https://t.example/", prompt: "none", state: "s", nonce: "n" }));
  assert.equal(u.searchParams.get("redirect_uri"), "https://t.example/spike-0b/rueck");
  assert.equal(u.searchParams.get("prompt"), "none");
  assert.throws(() => baueAuthorizeUrl({ authorizeUrl: "https://idp.example/auth", clientId: "c", publicUrl: "https://t.example", prompt: "consent", state: "s", nonce: "n" }));
});
