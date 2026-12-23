// Fächer nur für Plattform-Admins (FAECHER_NUR_ADMIN): die reine Logik (Schalter, Cookie-Weitergabe, Prüfung mit Zwischenspeicher) und der
// echte Verteiler mit einem offenen Fach (Informatik) und einem gesperrten (Latein, Standard der Sperre). Alle außer Plattform-Admins
// bekommen 404 und sehen das Fach nirgends; die Sperre ist geschlossen, wenn sich nicht prüfen lässt.
// Personen und Sitzungen werden wie in konto-verteiler.test.ts direkt in die Gesamtdatei geschrieben.
//   npx tsx --test packages/kern/server/tests/nur-admin.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { FachDatabase } from "../fach-db/fach-database.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import { fachPortsUmgebung } from "./fach-ports.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const ALLE_DIR = path.join(ROOT, "apps/merici-alle");
type Env = Record<string, string | undefined>;
type Antwort = { admin: boolean; setCookies: string[] };
const faecherModul = (await import(path.join(ALLE_DIR, "faecher.mjs"))) as {
  nurAdminFaecher: (env: Env) => string[];
  kontoSchalterFehler: (env: Env) => string[];
  codeZielFach: (env: Env, faecher: string[], standard: string, gesperrt?: string[]) => string | null;
  fachUmgebung: (fach: string, env: Env, o: { publicUrl: string; hops: number; datenOrdner: string; faecher?: string[] }) => Record<string, string>;
};
const { wurzelAppFach } = (await import(path.join(ALLE_DIR, "wurzel-app.mjs"))) as { wurzelAppFach: (env: Env, faecher: string[], standard: string, gesperrt?: string[]) => string | null };
const { erzeugeAdminPruefung, istSeite, kontoCookieWeitergabe, privateKopfzeilen, SPERR_TEXT } = (await import(path.join(ALLE_DIR, "nur-admin.mjs"))) as {
  erzeugeAdminPruefung: (o: { ports: number[]; kontoIntern: string; holen?: typeof fetch; fristMs?: number; merkMs?: number; merkMax?: number; jetzt?: () => number }) => (cookie?: string) => Promise<Antwort>;
  istSeite: (methode: string, pfad: string) => boolean;
  kontoCookieWeitergabe: (header?: string) => string | null;
  privateKopfzeilen: (rohe: string[], setCookies: string[]) => string[];
  SPERR_TEXT: string;
};
const SPRACHEN = ["deutsch", "englisch", "franzoesisch", "spanisch", "latein"];

// ---------- reine Logik ----------

test("FAECHER_NUR_ADMIN: Standard Sprachfächer, leer = keine, unbekannt wirft, nie mit Fach-Präfix, aufgelöst in jeder Worker-Umgebung", () => {
  assert.deepEqual(faecherModul.nurAdminFaecher({}), SPRACHEN);
  assert.deepEqual(faecherModul.nurAdminFaecher({ FAECHER_NUR_ADMIN: "" }), []);
  assert.deepEqual(faecherModul.nurAdminFaecher({ FAECHER_NUR_ADMIN: " Latein, musik ,latein" }), ["latein", "musik"]);
  for (const falsch of ["latain", "latein,x", "constructor"]) assert.throws(() => faecherModul.nurAdminFaecher({ FAECHER_NUR_ADMIN: falsch }), /FAECHER_NUR_ADMIN/, falsch);
  assert.deepEqual(faecherModul.kontoSchalterFehler({ LATEIN__FAECHER_NUR_ADMIN: "" }), ["LATEIN__FAECHER_NUR_ADMIN"]);
  const o = { publicUrl: "https://merici.example", hops: 1, datenOrdner: "/data", faecher: ["mathe", "latein"] };
  assert.equal(faecherModul.fachUmgebung("mathe", {}, o).FAECHER_NUR_ADMIN, SPRACHEN.join(","));
  assert.equal(faecherModul.fachUmgebung("latein", { FAECHER_NUR_ADMIN: "" }, o).FAECHER_NUR_ADMIN, "");
});

test("ein gesperrtes Fach wird nie Code-Fach oder Wurzel-Fach", () => {
  const env = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_CODE_GEHEIMNIS: "k".repeat(40) };
  const faecher = ["latein", "informatik"];
  assert.equal(faecherModul.codeZielFach(env, faecher, "informatik", ["latein"]), "informatik");
  assert.equal(wurzelAppFach(env, faecher, "informatik", ["latein"]), "informatik");
  const nurGesperrt = { ...env, KONTO_SITZUNG: "aus", LATEIN__KONTO_SITZUNG: "an" };
  assert.equal(faecherModul.codeZielFach(nurGesperrt, faecher, "informatik", ["latein"]), null);
  assert.equal(wurzelAppFach(nurGesperrt, faecher, "informatik", ["latein"]), null);
});

test("an die Prüfung geht nur das Konto-Cookie; doppelt, leer oder überlang wird nicht gefragt", () => {
  assert.equal(kontoCookieWeitergabe("mm_session=a; mer_session=abc; x=1"), "mer_session=abc");
  assert.equal(kontoCookieWeitergabe("__Host-mer_session=abc"), "__Host-mer_session=abc");
  for (const kopf of [undefined, "", "mm_session=a", "xmer_session=a", "MER_SESSION=a", "mer_session=", "mer_session=a; mer_session=b", `mer_session=${"a".repeat(201)}`]) {
    assert.equal(kontoCookieWeitergabe(kopf), null, String(kopf));
  }
});

test("Seite oder nicht: Schnittstelle, MCP, Dateien und Schreibanfragen bekommen keinen Hinweis", () => {
  for (const p of ["/", "/index.html", "/einrichtung", "/auth/iserv/callback"]) assert.equal(istSeite("GET", p), true, p);
  for (const p of ["/api/me", "/api", "/mcp", "/icon.svg", "/assets/x.js", "/manifest.webmanifest"]) assert.equal(istSeite("GET", p), false, p);
  assert.equal(istSeite("POST", "/"), false);
});

/** Falsche Fächer: je Port eine Antwort */
function falsch(antworten: Record<number, () => Response | Promise<Response>>) {
  const gefragt: { port: number; kopf: Record<string, string> }[] = [];
  const holen = (async (url: string, opt: RequestInit) => {
    const port = Number(new URL(url).port);
    gefragt.push({ port, kopf: opt.headers as Record<string, string> });
    return antworten[port]!();
  }) as unknown as typeof fetch;
  return { holen, gefragt };
}
const ja = (cookie?: string) => () => new Response('{"admin":true}', { headers: cookie ? { "Set-Cookie": cookie } : {} });
const nein = () => new Response('{"admin":false}');
const weg = () => Promise.reject(new Error("ECONNREFUSED"));

test("Prüfung: ein Ja genügt, alles andere heißt Nein", async () => {
  for (const [name, antworten, erwartet] of [
    ["eins sagt ja", { 1: nein, 2: ja() }, true],
    ["ja trotz Ausfall", { 1: weg, 2: ja() }, true],
    ["alle nein", { 1: nein, 2: nein }, false],
    ["nicht erreichbar", { 1: weg, 2: weg }, false],
    ["404 (Geheimnis falsch, alte Version)", { 1: () => new Response("x", { status: 404 }), 2: () => new Response('{"admin":true}', { status: 503 }) }, false],
    ["kein JSON", { 1: () => new Response("<html>"), 2: () => new Response('{"admin":"true"}') }, false],
  ] as const) {
    const f = falsch(antworten);
    const pruefe = erzeugeAdminPruefung({ ports: [1, 2], kontoIntern: "geheim", holen: f.holen });
    assert.equal((await pruefe("mm_session=fach; mer_session=abc")).admin, erwartet, name);
    assert.deepEqual(f.gefragt[0]!.kopf, { "x-konto-intern": "geheim", cookie: "mer_session=abc" }, name);
  }
});

test("Prüfung: Zeitüberschreitung heißt Nein; ohne Cookie oder ohne Fach wird nichts gefragt", async () => {
  const haengt = ((_url: string, opt: RequestInit) => new Promise((_r, reject) => {
    const halt = setTimeout(() => undefined, 5000);
    opt.signal!.addEventListener("abort", () => { clearTimeout(halt); reject(new Error("abgebrochen")); });
  })) as unknown as typeof fetch;
  assert.equal((await erzeugeAdminPruefung({ ports: [1], kontoIntern: "g", holen: haengt, fristMs: 30 })("mer_session=a")).admin, false);
  const f = falsch({ 1: ja() });
  assert.equal((await erzeugeAdminPruefung({ ports: [1], kontoIntern: "g", holen: f.holen })("mm_session=a")).admin, false);
  assert.equal((await erzeugeAdminPruefung({ ports: [], kontoIntern: "g", holen: f.holen })("mer_session=a")).admin, false);
  assert.equal(f.gefragt.length, 0);
});

test("Prüfung: kurz gemerkt, begrenzt, gleichzeitig nur einmal, Set-Cookie nie gemerkt, Ausfall nie gemerkt", async () => {
  let jetzt = 0;
  const f = falsch({ 1: ja("mer_session=neu; Path=/") });
  const pruefe = erzeugeAdminPruefung({ ports: [1], kontoIntern: "g", holen: f.holen, merkMs: 1000, merkMax: 2, jetzt: () => jetzt });
  const [erst, zweit] = await Promise.all([pruefe("mer_session=a"), pruefe("mer_session=a")]);
  assert.equal(f.gefragt.length, 1);
  assert.deepEqual([erst.admin, zweit.admin, erst.setCookies, zweit.setCookies], [true, true, ["mer_session=neu; Path=/"], []]);
  assert.deepEqual(await pruefe("mer_session=a"), { admin: true, setCookies: [] });
  jetzt = 1001;
  await pruefe("mer_session=a");
  assert.equal(f.gefragt.length, 2, "nach Ablauf neu gefragt");
  await pruefe("mer_session=b");
  await pruefe("mer_session=c");
  await pruefe("mer_session=a");
  assert.equal(f.gefragt.length, 5, "der älteste Eintrag fiel heraus");
  const aus = falsch({ 1: weg });
  const p2 = erzeugeAdminPruefung({ ports: [1], kontoIntern: "g", holen: aus.holen });
  await p2("mer_session=a");
  await p2("mer_session=a");
  assert.equal(aus.gefragt.length, 2);
});

test("Antworten an Admins: privat, und die Cookie-Zeilen der Prüfung stehen vor denen des Fachs (das neue Cookie gewinnt)", () => {
  const kopf = privateKopfzeilen(["Set-Cookie", "mer_session=neu", "Cache-Control", "public", "X-A", "1"], ["mer_session=alt"]);
  assert.deepEqual(kopf, ["Set-Cookie", "mer_session=alt", "Set-Cookie", "mer_session=neu", "X-A", "1", "Cache-Control", "private, no-store"]);
});

test("offene Sprach-App nach dem Ende der Anmeldung: 404 auf /api/config führt zur Startseite, alles andere bleibt", async () => {
  const { zurStartseiteFallsGesperrt } = await import("../../../sprachen/src/ui/gesperrt.ts");
  const lauf = async (holen: () => Promise<{ status: number }>) => {
    const spur: string[] = [];
    const o = { holen: (pfad: string) => { spur.push(pfad); return holen(); }, vorher: () => { spur.push("vorher"); }, wechsle: (ziel: string) => { spur.push(ziel); } };
    const [a, b] = await Promise.all([zurStartseiteFallsGesperrt(o), zurStartseiteFallsGesperrt(o)]);
    assert.equal(a, b);
    return spur;
  };
  assert.deepEqual(await lauf(async () => ({ status: 404 })), ["/api/config", "vorher", "../"]);
  for (const status of [200, 401, 503]) assert.deepEqual(await lauf(async () => ({ status })), ["/api/config"], String(status));
  assert.deepEqual(await lauf(() => Promise.reject(new Error("offline"))), ["/api/config"]);
});

// ---------- echter Verteiler ----------

const UUID_ADMIN = "uuid-admin";

function verteiler(dir: string, port: number, extra: Record<string, string>) {
  const env: Env = {
    ...process.env, DATA_DIR: dir, FAECHER: "informatik,latein", PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, TRUST_PROXY_HOPS: "0",
    MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", SESSION_SECRET: "nur-admin-test-geheimnis-0123456789", KONTO_SCHICHT: "an",
    ...fachPortsUmgebung(port),
  };
  delete env.FAECHER_NUR_ADMIN;
  const kind = spawn(process.execPath, [path.join(ALLE_DIR, "verteiler.mjs")], { cwd: ALLE_DIR, env: { ...env, ...extra }, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  kind.stdout.on("data", (d) => (log += d));
  kind.stderr.on("data", (d) => (log += d));
  const ende = new Promise<number | null>((r) => kind.once("exit", (code) => r(code)));
  return { kind, ende, log: () => log };
}

interface Roh { status: number; kopf: http.IncomingHttpHeaders; text: string }
/** ohne fetch: Referer und Cookie sollen genau so ankommen */
function hole(port: number, pfad: string, o: { cookie?: string; methode?: string; referer?: string } = {}): Promise<Roh> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: pfad, method: o.methode ?? "GET", headers: { host: `localhost:${port}`, ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.referer ? { referer: `http://localhost:${port}${o.referer}` } : {}) } },
      (res) => {
        let text = "";
        res.setEncoding("utf8");
        res.on("data", (t) => (text += t));
        res.on("end", () => resolve({ status: res.statusCode!, kopf: res.headers, text }));
      },
    );
    req.on("error", reject);
    req.end();
  });
}

async function warteGesund(port: number) {
  let stand: Record<string, unknown> = {};
  for (let i = 0; i < 240 && stand.phase !== "laeuft"; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const r = await hole(port, "/healthz");
      if (r.status === 200) stand = JSON.parse(r.text) as Record<string, unknown>;
    } catch { /* noch nicht offen */ }
  }
  return stand;
}

const STATE = `latein.${"a".repeat(43)}`;
/** jeder Weg zum gesperrten Fach: Name, Pfad, Angaben, ist es eine Seite */
const WEGE: [string, string, { methode?: string; referer?: string }, boolean][] = [
  ["Seite", "/latein/", {}, true],
  ["ohne Schrägstrich", "/latein", {}, true],
  ["Datei", "/latein/icon.svg", {}, false],
  ["api", "/latein/api/config", {}, false],
  ["auth", "/latein/auth/iserv/login", {}, true],
  ["mcp", "/latein/mcp", { methode: "POST" }, false],
  ["Referer-Rückfall", "/api/config", { referer: "/latein/" }, false],
  ["Referer-Rückfall Datei", "/icon.svg", { referer: "/latein/" }, false],
  ["Callback", `/auth/iserv/callback?state=${STATE}&code=x`, {}, true],
];

async function istGesperrt(port: number, wer: string, cookie?: string) {
  for (const [name, pfad, o, seite] of WEGE) {
    const r = await hole(port, pfad, { ...o, cookie });
    const wo = `${wer}: ${name} → ${r.status} ${r.text.slice(0, 120)}`;
    assert.equal(r.status, 404, wo);
    assert.equal(r.kopf["cache-control"], "no-store", wo);
    assert.equal(r.kopf.location, undefined, wo);
    if (seite) assert.ok(r.text.includes(SPERR_TEXT) && r.text.includes('href="/"'), wo);
    else assert.equal(r.text, "Nicht gefunden.", wo);
  }
  const start = await hole(port, "/", { cookie });
  assert.equal(start.status, 200);
  assert.equal(start.kopf["cache-control"], "private, no-store");
  assert.doesNotMatch(start.text, /latein|deutsch\/|spanisch|französisch|englisch|Nur für dich|class="nur-admin"/i, `${wer}: Startseite`);
  assert.match(start.text, /<li data-fach="informatik">/);
  assert.match(start.text, /<main style="--n:1">/);
  assert.doesNotMatch(start.text, />Sprachen</, `${wer}: leere Gruppe`);
}

test("Verteiler: gesperrtes Fach nur für Plattform-Admins, alle anderen 404 auf jedem Weg", { timeout: 240_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-nur-admin-"));
  const oberflaeche = fs.mkdtempSync(path.join(os.tmpdir(), "merici-nur-admin-dist-"));
  fs.writeFileSync(path.join(oberflaeche, "index.html"), "<!doctype html><html><head></head><body>OBERFLAECHE-LATEIN</body></html>");
  fs.writeFileSync(path.join(oberflaeche, "icon.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  const port = 18860;
  const env = {
    KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: `${UUID_ADMIN},uuid-kindadmin,uuid-scheinlehrkraft`, OIDC_GEMEINSAMER_CALLBACK: "an",
    LATEIN__STATIC_DIR: oberflaeche, INFORMATIK__ADMIN_ACCOUNTS: "fachadmin", LATEIN__ADMIN_ACCOUNTS: "fachadmin",
  };
  const v = verteiler(dir, port, env);
  let dbs: Record<string, FachDatabase> = {};
  try {
    const stand = await warteGesund(port);
    assert.deepEqual(stand, { phase: "laeuft", informatik: true }, `${v.log()}\n/healthz nennt das gesperrte Fach nicht`);

    const pfad = path.join(dir, "merici.sqlite");
    dbs = { informatik: new FachDatabase(pfad, "informatik"), latein: new FachDatabase(pfad, "latein") };
    for (const db of Object.values(dbs)) db.exec("PRAGMA busy_timeout = 20000");
    const kontoEnv = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: "informatik,latein" };
    /** Person in einem Fach mit Zuordnung (wie nach einer IServ-Anmeldung) und Konto-Sitzung; liefert Cookie und Schlüssel der Zeile */
    const person = async (n: string, rolle: "teacher" | "student", uuid: string, fach = "informatik") => {
      const db = dbs[fach]!;
      db.prepare("INSERT INTO users (id, name, role, origin, account, created_at) VALUES (?, ?, ?, 'iserv', ?, ?)").run(n, n, rolle, n, new Date().toISOString());
      kontoNachLogin(db, { userId: n, rolle, sub: `sub-${n}`, uuid }, { env: kontoEnv });
      const personId = (db.roh().prepare("SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?").get(fach, n) as { person_id: string }).person_id;
      const sitzung = async () => {
        const a = new Hono();
        a.post("/", (c) => c.text(String(legeKontoSitzungAn(db, c, personId, { secure: false, uuid, env: kontoEnv }))));
        const id = (await a.request("/", { method: "POST" })).headers.get("set-cookie")!.split(";")[0]!.split("=")[1]!;
        return { cookie: `mer_session=${id}`, hash: crypto.createHash("sha256").update(id).digest("hex") };
      };
      return { ...(await sitzung()), sitzung };
    };
    const sql = (text: string, ...werte: string[]) => dbs.informatik!.roh().prepare(text).run(...werte);

    await istGesperrt(port, "nicht angemeldet");
    await istGesperrt(port, "erfundenes Cookie", "mer_session=erfunden");
    await istGesperrt(port, "Kind", (await person("kind", "student", "uuid-kind")).cookie);
    await istGesperrt(port, "Kind mit uuid der Betreiberliste", (await person("kindadmin", "student", "uuid-kindadmin")).cookie);
    await istGesperrt(port, "Lehrkraft", (await person("lehrkraft", "teacher", "uuid-lehrkraft")).cookie);
    await istGesperrt(port, "Fach-Admin", (await person("fachadmin", "teacher", "uuid-fachadmin")).cookie);

    // eine Person der Betreiberliste, je Fall mit eigener Sitzung (sonst gälte die gemerkte Antwort)
    const chef = await person("admin", "teacher", UUID_ADMIN);
    const abgelaufen = await chef.sitzung();
    sql("UPDATE konto__sitzung SET expires_at = ? WHERE id_hash = ?", new Date(Date.now() - 1000).toISOString(), abgelaufen.hash);
    const r = await hole(port, "/latein/", { cookie: abgelaufen.cookie });
    assert.equal(r.status, 404);
    assert.ok(r.kopf["set-cookie"]?.some((z) => /^mer_session=;.*Max-Age=0/i.test(z)), "das beendete Cookie wird gelöscht, auch auf der 404");
    await istGesperrt(port, "abgelaufene Sitzung", abgelaufen.cookie);

    // Rolle nur noch in der Zuordnung: das Fach selbst muss die Lehrkraft bestätigen
    const schein = await person("schein", "teacher", "uuid-scheinlehrkraft");
    dbs.informatik!.prepare("UPDATE users SET role = 'student' WHERE id = 'schein'").run();
    await istGesperrt(port, "keine Lehrkraft im Fach", schein.cookie);

    const admin = await chef.sitzung();
    await istGesperrt(port, "Admin mit doppeltem Cookie", `${admin.cookie}; mer_session=fremd`);
    const code = await chef.sitzung();
    sql("UPDATE konto__sitzung SET per_code = 1 WHERE id_hash = ?", code.hash);
    await istGesperrt(port, "Code-Sitzung", code.cookie);

    // ---- Plattform-Admin: jeder Weg erreicht das Fach, nichts davon darf zwischengespeichert werden
    for (const [name, weg, o] of WEGE) {
      const antwort = await hole(port, weg, { ...o, cookie: admin.cookie });
      const wo = `${name} → ${antwort.status} ${antwort.text.slice(0, 120)}`;
      assert.ok(!antwort.text.includes(SPERR_TEXT), wo);
      assert.equal(antwort.kopf["cache-control"], "private, no-store", wo);
    }
    assert.match((await hole(port, "/latein/", { cookie: admin.cookie })).text, /OBERFLAECHE-LATEIN/);
    assert.equal((await hole(port, "/latein", { cookie: admin.cookie })).status, 301);
    assert.equal((await hole(port, "/latein/icon.svg", { cookie: admin.cookie })).status, 200);
    assert.equal((await hole(port, "/latein/api/config", { cookie: admin.cookie })).status, 200);
    assert.equal((await hole(port, "/icon.svg", { cookie: admin.cookie, referer: "/latein/" })).kopf.vary, "Referer");
    const start = await hole(port, "/", { cookie: admin.cookie });
    assert.equal(start.kopf["cache-control"], "private, no-store");
    assert.match(start.text, /<main style="--n:2">/);
    assert.match(start.text, />Sprachen<\/h2>\s*<p>Nur für dich sichtbar<\/p>[\s\S]*<li data-fach="latein">[\s\S]*<strong>Latein<\/strong>[\s\S]*<li data-fach="informatik">/);
    assert.equal(start.text.match(/Nur für dich/g)!.length, 1);
    assert.equal(start.text.match(/data-fach="latein"/g)!.length, 1);

    // die interne Route gibt es von außen nicht, auch nicht für den Admin
    for (const p of ["/informatik/api/konto/intern/plattform-admin", "/latein/api/konto/intern/plattform-admin"]) {
      const intern = await hole(port, p, { cookie: admin.cookie });
      assert.equal(intern.status, 404, p);
      assert.doesNotMatch(intern.text, /"admin"/, p);
    }
    // die Fach-Sitzung allein (ohne Konto-Sitzung) reicht nie
    await istGesperrt(port, "nur Fach-Cookie", "mla_session=irgendwas; nutrotto_session=irgendwas");
  } finally {
    for (const db of Object.values(dbs)) db.close();
    v.kind.kill("SIGTERM");
    await v.ende;
  }
});

test("Verteiler: lässt sich nicht prüfen (kein offenes Fach mit Konto-Sitzung), bleibt das Fach zu", { timeout: 180_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-nur-admin-zu-"));
  const port = 18861;
  const v = verteiler(dir, port, { LATEIN__KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: UUID_ADMIN });
  try {
    assert.equal((await warteGesund(port)).phase, "laeuft", v.log());
    assert.match(v.log(), /So sieht sie niemand/);
    assert.equal((await hole(port, "/latein/api/config", { cookie: "mer_session=irgendwas" })).status, 404);
    assert.doesNotMatch((await hole(port, "/", { cookie: "mer_session=irgendwas" })).text, /latein/i);
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
});

test("Verteiler: leerer Schalter gibt alle frei; unbekanntes Fach oder nur gesperrte Fächer brechen den Start ab", { timeout: 180_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-nur-admin-frei-"));
  const port = 18862;
  for (const [extra, meldung] of [[{ FAECHER_NUR_ADMIN: "latain" }, /Unbekanntes Fach in FAECHER_NUR_ADMIN/], [{ FAECHER: "latein" }, /Niemand könnte sich anmelden/]] as const) {
    const v = verteiler(dir, port, extra);
    assert.equal(await v.ende, 1, v.log());
    assert.match(v.log(), meldung);
  }
  const v = verteiler(dir, port, { FAECHER_NUR_ADMIN: "" });
  try {
    assert.deepEqual(await warteGesund(port), { phase: "laeuft", informatik: true, latein: true }, v.log());
    assert.equal((await hole(port, "/latein/api/config")).status, 200);
    const start = await hole(port, "/");
    assert.equal(start.kopf["cache-control"], "no-cache");
    assert.match(start.text, /<li data-fach="latein">/);
    assert.doesNotMatch(start.text, /Nur für dich/);
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
});
