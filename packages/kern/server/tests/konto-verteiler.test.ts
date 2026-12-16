// Konto-Sitzung im echten Verteiler mit mehreren Fach-Workern (Plan 3.8 b, Paket 6c): zwei Fächer als Worker-Threads über EINER
// Gesamtdatei, Anfragen per HTTP an die Fächer, Zustand der Personen über die Konto-Schnittstelle des Tests (eine zweite Verbindung auf
// dieselbe Datei, wie es das Werkzeug tut). Geprüft, was nur über Fach-Grenzen hinweg sichtbar ist:
//   - Abmelden im einen Fach macht die Fach-Sitzung des anderen Fachs über die Marke ungültig (der Worker löscht keine fremde Zeile),
//   - Zugang über die Konto-Sitzung ohne Fach-Cookie (Weg 2) und „keine Zuordnung“ bei veralteter Frische,
//   - Sperre wirkt in beiden Workern, im Code-Login und bei KONTO_SITZUNG=aus im einen Fach,
//   - Code-Login in einem Fach mit „aus“ beendet die Konto-Sitzung, die ein Fach mit „an“ ausgestellt hat (gestaffelter Rollout).
//   - Eine gemeinsame Redirect-URI (OIDC_GEMEINSAMER_CALLBACK, Paket 1C) mit Mock-Anbieter: Anmeldung in zwei Fächern über dieselbe URI, falsches,
//     fehlendes und fremdes Präfix, stille Anmeldung, Spike-Seite, Schalter aus (Pfad-URIs wie bisher), Fach-Präfix-Variable bricht den Start ab.
//     Jeder Verteiler hier bekommt einen eigenen Block interner Fach-Ports (FACH_PORT_BASIS, fach-ports.ts), damit die Datei neben anderen parallel läuft.
// Die Anmeldung per IServ ist über Mock-Tests abgedeckt (mit-app); hier werden Personen und Sitzungen direkt in die Datei geschrieben.
//   npx tsx --test packages/kern/server/tests/konto-verteiler.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { FachDatabase } from "../fach-db/fach-database.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { entsperren, sperren } from "../konto/operationen.ts";
import { GESPERRT_HINWEIS, legeKontoSitzungAn } from "../konto/sitzung.ts";
import { startMockOidc, type MockOidc } from "./mit-app/mock-oidc.ts";
import { fachPortsUmgebung } from "./fach-ports.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const ALLE_DIR = path.join(ROOT, "apps/merici-alle");
const GEHEIMNIS = "verteiler-test-geheimnis-0123456789";
const FACH_COOKIE = { informatik: "nutrotto_session", musik: "mu_session" } as const;
const KONTO_COOKIE = "mer_session"; // PUBLIC_URL ohne https
type Fach = keyof typeof FACH_COOKIE;
const TAG = 24 * 60 * 60 * 1000;
const KONTO_ENV = { KONTO_SCHICHT: "an", FAECHER: "informatik,musik" };

function verteiler(dir: string, port: number, extra: Record<string, string>) {
  const kind = spawn(process.execPath, [path.join(ALLE_DIR, "verteiler.mjs")], {
    cwd: ALLE_DIR,
    env: {
      ...process.env, DATA_DIR: dir, FAECHER: "informatik,musik", PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, TRUST_PROXY_HOPS: "0",
      MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", SESSION_SECRET: GEHEIMNIS, KONTO_SCHICHT: "an", ...fachPortsUmgebung(port), ...extra,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  kind.stdout.on("data", (d) => (log += d));
  kind.stderr.on("data", (d) => (log += d));
  const ende = new Promise<number | null>((r) => kind.once("exit", (code) => r(code)));
  return { kind, ende, log: () => log };
}

async function warteGesund(port: number, faecher: string[]) {
  let gesund: Record<string, unknown> = {};
  for (let i = 0; i < 240 && !faecher.every((f) => gesund[f] === true); i++) {
    await new Promise((r) => setTimeout(r, 250));
    try { gesund = (await (await fetch(`http://127.0.0.1:${port}/healthz`)).json()) as Record<string, unknown>; } catch { /* noch nicht offen */ }
  }
  return gesund;
}

/** Ein Browser: Cookies je Name, `anfrage` schickt sie mit und nimmt die Antwort auf */
class Browser {
  readonly cookies = new Map<string, string>();
  constructor(private readonly port: number) {}
  setze(name: string, wert: string) { this.cookies.set(name, wert); return this; }
  async anfrage(fach: Fach, methode: string, pfad: string, body?: unknown) {
    const kopf = [...this.cookies].map(([n, w]) => `${n}=${w}`).join("; ");
    const r = await fetch(`http://127.0.0.1:${this.port}/${fach}${pfad}`, {
      method: methode, redirect: "manual",
      headers: { "Content-Type": "application/json", Origin: `http://localhost:${this.port}`, ...(kopf ? { Cookie: kopf } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const zeilen = r.headers.getSetCookie();
    for (const z of zeilen) {
      const [paar, ...attr] = z.split(";");
      const i = paar.indexOf("=");
      const name = paar.slice(0, i).trim();
      const weg = attr.some((a) => /^\s*max-age=0\s*$/i.test(a)) || paar.slice(i + 1) === "";
      if (/path=\/(;|$)/i.test(z) || !/path=/i.test(z)) { if (weg) this.cookies.delete(name); else this.cookies.set(name, paar.slice(i + 1).trim()); }
    }
    const text = await r.text();
    let json: Record<string, unknown> = {};
    try { json = JSON.parse(text); } catch { /* keine JSON-Antwort */ }
    return { status: r.status, json, setCookies: zeilen };
  }
  async wer(fach: Fach): Promise<string | null> {
    const r = await this.anfrage(fach, "GET", "/api/me");
    return r.status === 200 ? (r.json.id as string) : null;
  }
}

/** Die Gesamtdatei von außen (wie das Werkzeug): je Fach eine Verbindung, mit der Personen, Sitzungen und Sperren angelegt werden */
function datei(dir: string) {
  const pfad = path.join(dir, "merici.sqlite");
  const verbinde = (fach: Fach) => {
    const db = new FachDatabase(pfad, fach);
    db.exec("PRAGMA busy_timeout = 20000");
    return db;
  };
  const dbs = { informatik: verbinde("informatik"), musik: verbinde("musik") };
  const jetzt = () => new Date().toISOString();
  const nutzer = (fach: Fach, id: string, name = id) =>
    dbs[fach].prepare("INSERT INTO users (id, name, role, origin, created_at) VALUES (?, ?, 'student', 'iserv', ?)").run(id, name, jetzt());
  /** Fach-Sitzung mit gewähltem Zeitpunkt; liefert das Cookie */
  const fachSitzung = (fach: Fach, userId: string, angelegt = jetzt()) => {
    const id = crypto.randomBytes(32).toString("base64url");
    dbs[fach].prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)")
      .run(crypto.createHash("sha256").update(id).digest("hex"), userId, angelegt, new Date(Date.now() + 30 * TAG).toISOString(), angelegt);
    return id;
  };
  const fachZeilen = (fach: Fach, userId: string) => (dbs[fach].prepare("SELECT count(*) AS n FROM sessions WHERE user_id = ?").get(userId) as { n: number }).n;
  const login = (fach: Fach, userId: string, sub: string, uuid: string, jetztIso = jetzt()) =>
    kontoNachLogin(dbs[fach], { userId, rolle: "student", sub, uuid }, { env: KONTO_ENV, jetzt: jetztIso });
  const roh = dbs.musik.roh();
  const personVon = (fach: Fach, userId: string) => (dbs[fach].roh().prepare("SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?").get(fach, userId) as { person_id: string }).person_id;
  /** Konto-Sitzung für die Person ausstellen (über die echte Funktion), liefert das Cookie */
  const kontoSitzung = async (fach: Fach, personId: string) => {
    const a = new Hono();
    a.post("/", (c) => { legeKontoSitzungAn(dbs[fach], c, personId, { secure: false, env: { ...KONTO_ENV, KONTO_SITZUNG: "an" } }); return c.text("x"); });
    return (await a.request("/", { method: "POST" })).headers.get("set-cookie")!.split(";")[0].split("=")[1];
  };
  const zahl = (tabelle: string) => (roh.prepare(`SELECT count(*) AS n FROM ${tabelle}`).get() as { n: number }).n;
  /** Kind in beiden Fächern mit Zuordnung (IServ-Anmeldung früher), mit Fach-Sitzungen und Konto-Sitzung */
  const kindInBeidenFaechern = async (n: string) => {
    for (const f of ["informatik", "musik"] as Fach[]) { nutzer(f, `${n}-${f}`, `Kind ${n} ${f}`); login(f, `${n}-${f}`, `sub-${n}`, `uuid-${n}`); }
    const person = personVon("musik", `${n}-musik`);
    return {
      person, informatik: `${n}-informatik`, musik: `${n}-musik`,
      fach: { informatik: fachSitzung("informatik", `${n}-informatik`), musik: fachSitzung("musik", `${n}-musik`) },
      konto: await kontoSitzung("musik", person),
    };
  };
  const schliessen = () => { for (const db of Object.values(dbs)) db.close(); };
  return { dbs, roh, nutzer, fachSitzung, fachZeilen, login, personVon, kontoSitzung, zahl, kindInBeidenFaechern, schliessen, jetzt };
}

async function beendeVerteiler(v: ReturnType<typeof verteiler>) {
  v.kind.kill("SIGTERM");
  assert.equal(await v.ende, 0, v.log());
}

test("Verteiler mit zwei Workern, beide mit KONTO_SITZUNG=an: Abmelden, Weg 2, Frische, Sperre und Code-Login über Fach-Grenzen", { timeout: 240_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-konto-vt-"));
  const port = 18810;
  const v = verteiler(dir, port, { INFORMATIK__KONTO_SITZUNG: "an", MUSIK__KONTO_SITZUNG: "an" });
  const gesund = await warteGesund(port, ["informatik", "musik"]);
  assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
  const d = datei(dir);
  try {
    // ---- 1. Beide Fach-Cookies der Person gelten; „Abmelden“ im einen Fach beendet das andere in diesem Browser, ein zweites Gerät bleibt; „Überall abmelden“ nicht
    const a = await d.kindInBeidenFaechern("a");
    const br = new Browser(port).setze(FACH_COOKIE.informatik, a.fach.informatik).setze(FACH_COOKIE.musik, a.fach.musik).setze(KONTO_COOKIE, a.konto);
    assert.equal(await br.wer("informatik"), a.informatik);
    assert.equal(await br.wer("musik"), a.musik);
    // ein zweites Gerät mit eigener Anmeldung
    const andereGeraet = new Browser(port).setze(FACH_COOKIE.musik, d.fachSitzung("musik", a.musik, new Date(Date.now() - 5000).toISOString())).setze(KONTO_COOKIE, await d.kontoSitzung("musik", a.person));
    assert.equal(await andereGeraet.wer("musik"), a.musik);
    const abm = await br.anfrage("informatik", "POST", "/api/logout", {});
    assert.equal(abm.status, 200, v.log());
    const gelöscht = abm.setCookies.filter((z) => /Max-Age=0/i.test(z)).map((z) => z.split("=")[0]);
    for (const n of [FACH_COOKIE.informatik, FACH_COOKIE.musik, KONTO_COOKIE]) assert.ok(gelöscht.includes(n), `${n} im Browser gelöscht`);
    assert.equal(d.zahl("konto__sitzung"), 1, "nur die Konto-Sitzung dieses Browsers ist weg");
    assert.equal(d.zahl("konto__abmeldung"), 0, "keine Marke");
    assert.equal(d.fachZeilen("musik", a.musik), 2, "der Informatik-Worker hat die Musik-Zeilen nicht angefasst (er schreibt nur sein Präfix)");
    assert.equal(await new Browser(port).setze(FACH_COOKIE.musik, a.fach.musik).wer("musik"), null, "das Musik-Cookie dieses Browsers gilt nicht mehr");
    assert.equal(await andereGeraet.wer("musik"), a.musik, "das zweite Gerät bleibt angemeldet");
    const ueberall = await new Browser(port).setze(FACH_COOKIE.informatik, d.fachSitzung("informatik", a.informatik)).anfrage("informatik", "POST", "/api/konto/abmelden-ueberall", {});
    assert.equal(ueberall.status, 200, v.log());
    assert.equal(d.zahl("konto__abmeldung"), 1, "Marke gesetzt");
    assert.equal(await andereGeraet.wer("musik"), null, "die Musik-Sitzung vom anderen Gerät ist durch die Marke ungültig");
    assert.equal(d.fachZeilen("musik", a.musik), 0, "der Musik-Worker hat sie beim Laden gelöscht");
    assert.equal(await br.wer("informatik"), null);
    // neue Anmeldung nach der Marke gilt
    assert.equal(await new Browser(port).setze(FACH_COOKIE.musik, d.fachSitzung("musik", a.musik)).wer("musik"), a.musik);

    // ---- 2. Weg 2: nur Konto-Sitzung mit frischer Zuordnung: das Fach stellt die Fach-Sitzung aus; veraltete Frische: 401 no-assignment
    const b = await d.kindInBeidenFaechern("b");
    const nurKonto = new Browser(port).setze(KONTO_COOKIE, b.konto);
    const weg2 = await nurKonto.anfrage("informatik", "GET", "/api/me");
    assert.equal(weg2.status, 200, JSON.stringify(weg2.json));
    assert.equal(weg2.json.id, b.informatik, "im Fach ohne Fach-Cookie meldet die Konto-Sitzung die Fach-Person an");
    assert.ok(nurKonto.cookies.has(FACH_COOKIE.informatik), "das Fach hat ausdrücklich eine Fach-Sitzung ausgestellt");
    assert.equal(d.fachZeilen("informatik", b.informatik), 2, "neben der des Seeds");
    d.roh.prepare("UPDATE konto__zuordnung SET claims_stand = ? WHERE fach = 'musik' AND user_id = ?").run(new Date(Date.now() - 8 * TAG).toISOString(), b.musik);
    const veraltet = await new Browser(port).setze(KONTO_COOKIE, b.konto).anfrage("musik", "GET", "/api/me");
    assert.equal(veraltet.status, 401);
    assert.equal(veraltet.json.code, "no-assignment");
    assert.deepEqual((veraltet.json.faecher as { fach: string }[]).map((f) => f.fach), ["informatik", "musik"]);
    // das Fach-Cookie derselben Person gilt trotz veralteter Frische (Vorrang, kein IServ-Umweg)
    assert.equal(await new Browser(port).setze(KONTO_COOKIE, b.konto).setze(FACH_COOKIE.musik, d.fachSitzung("musik", b.musik)).wer("musik"), b.musik);

    // ---- 3. Sperre: wirkt in beiden Workern, auf Fach-Cookie und Konto-Sitzung; Code-Login einer gesperrten Person wird abgewiesen
    const c = await d.kindInBeidenFaechern("c");
    const bc = new Browser(port).setze(FACH_COOKIE.informatik, c.fach.informatik).setze(FACH_COOKIE.musik, c.fach.musik).setze(KONTO_COOKIE, c.konto);
    assert.equal(await bc.wer("informatik"), c.informatik);
    d.dbs.musik.prepare("INSERT INTO classes (id, name, source, created_at) VALUES ('k1', '5a', 'manual', ?)").run(d.jetzt());
    d.dbs.informatik.prepare("INSERT INTO classes (id, name, source, created_at) VALUES ('k1', '5a', 'manual', ?)").run(d.jetzt());
    d.dbs.informatik.prepare("INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('k1', ?, 'student', 'manual', ?)").run(c.informatik, d.jetzt());
    const code = (nr: number, ziel: string) => {
      const klar = ["ACDEFH34", "ACDEFH44", "ACDEFH43"][nr];
      d.dbs.informatik.prepare("INSERT INTO login_codes (id, code_hash, student_id, class_id, created_at, expires_at) VALUES (?, ?, ?, 'k1', ?, ?)")
        .run(`lc${nr}`, crypto.createHmac("sha256", GEHEIMNIS).update(`login-code|${klar}`).digest("hex"), ziel, d.jetzt(), new Date(Date.now() + TAG).toISOString());
      return klar;
    };
    sperren(d.roh, c.person);
    assert.equal(await bc.wer("informatik"), null, "Informatik-Worker lehnt die gesperrte Person ab");
    assert.equal(await bc.wer("musik"), null, "Musik-Worker auch");
    assert.equal(await new Browser(port).setze(KONTO_COOKIE, c.konto).wer("musik"), null);
    const zu = await new Browser(port).anfrage("informatik", "POST", "/api/login-code", { code: code(0, c.informatik) });
    assert.equal(zu.status, 403);
    assert.equal(zu.json.error, GESPERRT_HINWEIS);
    assert.ok(!zu.setCookies.some((z) => z.startsWith(`${FACH_COOKIE.informatik}=`)), "keine Sitzung");
    entsperren(d.roh, c.person);
    const ok = await new Browser(port).anfrage("informatik", "POST", "/api/login-code", { code: code(1, c.informatik) });
    assert.equal(ok.status, 200, JSON.stringify(ok.json));

    // ---- 4. Zwei Personen: ein Code-Login im einen Fach beendet die Konto-Sitzung der Vorperson, das andere Fach sieht sie nicht mehr
    const e = await d.kindInBeidenFaechern("e");
    d.nutzer("informatik", "code-kind", "Code Kind");
    d.dbs.informatik.prepare("INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('k1', 'code-kind', 'student', 'manual', ?)").run(d.jetzt());
    const browser = new Browser(port).setze(KONTO_COOKIE, e.konto);
    assert.equal(await browser.wer("musik"), e.musik, "die Konto-Sitzung öffnet Musik");
    const codeLogin = await browser.anfrage("informatik", "POST", "/api/login-code", { code: code(2, "code-kind") });
    assert.equal(codeLogin.status, 200, JSON.stringify(codeLogin.json));
    assert.equal(browser.cookies.has(KONTO_COOKIE), false, "das Konto-Cookie ist gelöscht");
    assert.equal(await browser.wer("informatik"), "code-kind");
    assert.equal((d.roh.prepare("SELECT count(*) AS n FROM konto__sitzung WHERE person_id = ?").get(e.person) as { n: number }).n, 0, "die Konto-Sitzung der Vorperson ist serverseitig weg");
    assert.equal(await new Browser(port).setze(KONTO_COOKIE, e.konto).wer("musik"), null, "das alte Konto-Cookie führt in Musik zu niemandem");
  } finally {
    d.schliessen();
    await beendeVerteiler(v);
  }
});

test("Verteiler gestaffelt (Informatik aus, Musik an): Code-Login im aus-Fach beendet die Konto-Sitzung, die Sperre gilt auch im aus-Fach", { timeout: 240_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-konto-vt-"));
  const port = 18811;
  const v = verteiler(dir, port, { MUSIK__KONTO_SITZUNG: "an" });
  const gesund = await warteGesund(port, ["informatik", "musik"]);
  assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
  const d = datei(dir);
  try {
    const a = await d.kindInBeidenFaechern("a");
    d.dbs.informatik.prepare("INSERT INTO classes (id, name, source, created_at) VALUES ('k1', '5a', 'manual', ?)").run(d.jetzt());
    d.nutzer("informatik", "code-kind", "Code Kind");
    d.dbs.informatik.prepare("INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('k1', 'code-kind', 'student', 'manual', ?)").run(d.jetzt());
    d.dbs.informatik.prepare("INSERT INTO login_codes (id, code_hash, student_id, class_id, created_at, expires_at) VALUES ('lc', ?, 'code-kind', 'k1', ?, ?)")
      .run(crypto.createHmac("sha256", GEHEIMNIS).update("login-code|ACDEFH34").digest("hex"), d.jetzt(), new Date(Date.now() + TAG).toISOString());

    // Merici-App an der Wurzel (Paket 16): ein Fach mit Konto-Sitzung reicht. Manifest, Service Worker und mitteilungen.js kommen vom Verteiler,
    // auch mit dem Referer einer Fachseite (vor dem Referer-Rückfall); nur GET und HEAD
    const wurzel = async (pfad: string, init: RequestInit = {}) => {
      const r = await fetch(`http://127.0.0.1:${port}${pfad}`, { redirect: "manual", ...init });
      return { status: r.status, art: r.headers.get("content-type") ?? "", bereich: r.headers.get("service-worker-allowed"), text: await r.text() };
    };
    const manifest = await wurzel("/manifest.webmanifest", { headers: { Referer: `http://127.0.0.1:${port}/musik/` } });
    assert.equal(manifest.status, 200);
    assert.match(manifest.art, /application\/manifest\+json/);
    assert.equal(JSON.parse(manifest.text).scope, "/");
    const sw = await wurzel("/sw.js", { headers: { Referer: `http://127.0.0.1:${port}/informatik/` } });
    assert.equal(sw.status, 200);
    assert.equal(sw.bereich, "/");
    assert.match(sw.text, /Hintergrunddienst an der Wurzel/, "der Wurzel-Dienst, nicht der eines Fachs");
    assert.equal((await wurzel("/sw.js", { method: "HEAD" })).status, 200);
    assert.notEqual((await wurzel("/sw.js", { method: "POST" })).bereich, "/", "POST bekommt nicht den Dienst");
    const skript = await wurzel("/mitteilungen.js");
    assert.equal(skript.status, 200);
    assert.match(skript.art, /javascript/);
    assert.match(await (await fetch(`http://127.0.0.1:${port}/`)).text(), /<meta name="merici-push-fach" content="musik"/, "Startseite meldet über das Fach mit Konto-Sitzung an");

    // Informatik nimmt keine Konto-Sitzung an: mit nur dem Konto-Cookie kommt niemand hinein, in Musik schon
    const br = new Browser(port).setze(KONTO_COOKIE, a.konto);
    assert.equal(await br.wer("informatik"), null, "aus: die Konto-Sitzung wird nicht angenommen");
    assert.equal(await br.wer("musik"), a.musik);
    // der Code-Login im aus-Fach beendet die Konto-Sitzung der Vorperson trotzdem (sonst bliebe sie in Musik wirksam)
    const r = await br.anfrage("informatik", "POST", "/api/login-code", { code: "ACDEFH34" });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(d.zahl("konto__sitzung"), 0);
    assert.equal(await new Browser(port).setze(KONTO_COOKIE, a.konto).wer("musik"), null, "Musik sieht die Vorperson nicht mehr");

    // Sperre im aus-Fach: das Fach-Cookie einer gesperrten Person gilt nicht (der Schalter aus hebt keine Sperre auf)
    const b = await d.kindInBeidenFaechern("b");
    assert.equal(await new Browser(port).setze(FACH_COOKIE.informatik, b.fach.informatik).wer("informatik"), b.informatik);
    sperren(d.roh, b.person);
    assert.equal(await new Browser(port).setze(FACH_COOKIE.informatik, b.fach.informatik).wer("informatik"), null);
    assert.equal(await new Browser(port).setze(FACH_COOKIE.musik, b.fach.musik).wer("musik"), null);
  } finally {
    d.schliessen();
    await beendeVerteiler(v);
  }
});

test("Verteiler: die internen Kennzahlen-Routen sind für Browser nie erreichbar (404 vom Verteiler, auch mit Referer-Rückfall und mit erratenem Header), die Fach-Routen laufen normal", { timeout: 240_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-konto-kz-"));
  const port = 18814;
  const v = verteiler(dir, port, { INFORMATIK__KONTO_SITZUNG: "an", MUSIK__KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an" });
  const gesund = await warteGesund(port, ["informatik", "musik"]);
  assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
  try {
    const abfrage = async (pfad: string, kopf: Record<string, string> = {}) => {
      const r = await fetch(`http://127.0.0.1:${port}${pfad}`, { redirect: "manual", headers: { Origin: `http://localhost:${port}`, ...kopf } });
      return { status: r.status, art: r.headers.get("content-type") ?? "", text: await r.text() };
    };
    // vom Verteiler selbst beantwortet: Text statt JSON { error, code } eines Fach-Servers
    for (const pfad of [
      "/informatik/api/konto/kennzahlen/schule", "/musik/api/konto/kennzahlen/klasse/uuid:x", "/INFORMATIK/api/konto/Kennzahlen/schule",
      "/informatik/api%2Fkonto/kennzahlen/schule", "/informatik/api/konto/./kennzahlen/mitglieder/uuid:x", "/informatik/api/konto/x/../kennzahlen/schule",
    ]) {
      const r = await abfrage(pfad);
      assert.equal(r.status, 404, pfad);
      assert.match(r.art, /text\/plain/, `${pfad}: vom Verteiler, nicht vom Fach`);
    }
    // Referer-Rückfall: absoluter Pfad ohne Fach, aus einer Fach-Seite
    const referer = await abfrage("/api/konto/kennzahlen/schule", { Referer: `http://127.0.0.1:${port}/informatik/` });
    assert.equal(referer.status, 404);
    assert.match(referer.art, /text\/plain/, "auch der Referer-Rückfall führt nie zu einem Fach");
    // ein erratener oder gefälschter Header kommt nie beim Fach an: Der Verteiler leitet gar nicht erst weiter
    const falsch = await abfrage("/informatik/api/konto/kennzahlen/schule", { "x-konto-intern": "erraten", "X-Konto-Intern": "erraten2" });
    assert.equal(falsch.status, 404);
    assert.match(falsch.art, /text\/plain/);
    // das Fach selbst antwortet auf andere Pfade ganz normal (kein 404 vom Verteiler), und der Header wird auch dort nicht durchgereicht
    const me = await abfrage("/informatik/api/me", { "x-konto-intern": "erraten" });
    assert.equal(me.status, 401);
    assert.match(me.art, /json/);
  } finally {
    await beendeVerteiler(v);
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Eine Redirect-URI für alle Fächer (OIDC_GEMEINSAMER_CALLBACK, Paket 1C)

/** Browser mit Pfaden: ein Cookie geht nur an Adressen unter seinem Pfad (wie im echten Browser; die Anmeldung braucht das am Wurzelpfad) */
class Glas {
  private readonly eintraege = new Map<string, { name: string; wert: string; pfad: string }>();
  nimm(r: Response) {
    for (const zeile of r.headers.getSetCookie()) {
      const [paar, ...attribute] = zeile.split(";");
      const gleich = paar.indexOf("=");
      const name = paar.slice(0, gleich).trim();
      const wert = paar.slice(gleich + 1).trim();
      const pfad = attribute.map((a) => /^\s*path=(.*)$/i.exec(a)?.[1]).find(Boolean) ?? "/";
      const weg = attribute.some((a) => /^\s*max-age=0\s*$/i.test(a)) || wert === "";
      if (weg) this.eintraege.delete(`${name} ${pfad}`); else this.eintraege.set(`${name} ${pfad}`, { name, wert, pfad });
    }
    return r;
  }
  kopf(adresse: string): string {
    const pfad = adresse.split("?")[0];
    return [...this.eintraege.values()].filter((e) => e.pfad === "/" || pfad === e.pfad || pfad.startsWith(e.pfad.endsWith("/") ? e.pfad : `${e.pfad}/`)).map((e) => `${e.name}=${e.wert}`).join("; ");
  }
  pfadVon(name: string) { return [...this.eintraege.values()].find((e) => e.name === name)?.pfad; }
  hat(name: string) { return [...this.eintraege.values()].some((e) => e.name === name); }
}

const KLASSE_5A = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
const KIND = (n: string) => ({ sub: n, "iserv:uuid": `uuid-${n}`, name: `Kind ${n}`, preferred_username: n, groups: KLASSE_5A });

function oidcWelt(port: number, mock: MockOidc) {
  const wurzel = `http://127.0.0.1:${port}`;
  const anfrage = (glas: Glas, pfad: string, o: { methode?: string; body?: unknown; kopf?: Record<string, string> } = {}) =>
    fetch(`${wurzel}${pfad}`, {
      method: o.methode ?? "GET", redirect: "manual",
      headers: { ...(o.body !== undefined ? { "Content-Type": "application/json", Origin: `http://localhost:${port}` } : {}), ...(glas.kopf(pfad) ? { Cookie: glas.kopf(pfad) } : {}), ...o.kopf },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    }).then((r) => glas.nimm(r));
  /** Klick „Mit IServ anmelden“ im Fach, Besuch beim Anbieter, Rückkehr; liefert Start, Rückkehr-Adresse und Antwort des Callbacks */
  const anmelden = async (glas: Glas, fach: string, claims: Record<string, unknown>, loginPfad = "auth/iserv/login") => {
    mock.user = claims;
    const start = await anfrage(glas, `/${fach}/${loginPfad}`);
    assert.equal(start.status, 302, `Login-Start in ${fach}`);
    const beiAnbieter = await fetch(start.headers.get("location")!, { redirect: "manual" });
    const rueck = new URL(beiAnbieter.headers.get("location")!);
    const callback = await anfrage(glas, rueck.pathname + rueck.search);
    return { start, rueck, callback };
  };
  const wer = async (glas: Glas, fach: string) => {
    const r = await anfrage(glas, `/${fach}/api/me`);
    return r.status === 200 ? ((await r.json()) as { id: string }).id : null;
  };
  return { wurzel, anfrage, anmelden, wer };
}

function oidcEnv(mock: MockOidc, extra: Record<string, string> = {}): Record<string, string> {
  return { NODE_ENV: "test", OIDC_ISSUER: mock.issuer, OIDC_CLIENT_ID: mock.clientId, OIDC_CLIENT_SECRET: mock.clientSecret, ...extra };
}

test("Eine Redirect-URI: Anmeldung in zwei Fächern über dieselbe URI, Präfix im state, fremder state abgelehnt, stille Anmeldung über dieselbe URI", { timeout: 240_000 }, async () => {
  const mock = await startMockOidc();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-oidc-vt-"));
  const port = 18840;
  const v = verteiler(dir, port, oidcEnv(mock, { OIDC_GEMEINSAMER_CALLBACK: "an", KONTO_SITZUNG: "an" }));
  try {
    const gesund = await warteGesund(port, ["informatik", "musik"]);
    assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
    const w = oidcWelt(port, mock);
    const EINE = `http://localhost:${port}/auth/iserv/callback`;

    // ---- 1. Informatik und Musik melden über dieselbe Redirect-URI an (ohne Fach), der state trägt das Fach, das Flow-Cookie liegt am Wurzelpfad
    const glas = new Glas();
    const info = await w.anmelden(glas, "informatik", KIND("k1"));
    const a1 = mock.autorisierungen.at(-1)!;
    assert.equal(a1.get("redirect_uri"), EINE, "Authorize ohne Fach-Pfad");
    assert.match(a1.get("state")!, /^informatik\.[A-Za-z0-9_-]+$/);
    assert.equal(info.rueck.pathname, "/auth/iserv/callback");
    assert.equal(glas.pfadVon("nutrotto_oidc_informatik"), undefined, "nach der Rückkehr gelöscht (am selben Pfad wie gesetzt)");
    assert.ok(info.start.headers.getSetCookie().some((z) => /^nutrotto_oidc_informatik=.+Path=\/auth\/iserv\b/i.test(z)), `Flow-Cookie am Wurzelpfad: ${info.start.headers.getSetCookie().join(" | ")}`);
    assert.equal(info.callback.status, 302, v.log());
    assert.equal(info.callback.headers.get("location"), "/informatik/", "Weiterleitung des Fachs unverändert (relativ, im Pfad des Fachs)");
    assert.equal(glas.hat("nutrotto_session"), true, "Set-Cookie der Antwort kam durch den Verteiler zurück");
    const idInfo = await w.wer(glas, "informatik");
    assert.ok(idInfo, "angemeldet in Informatik");
    assert.equal(mock.tokenAnfragen.at(-1)!.get("redirect_uri"), EINE, "Token-Tausch mit derselben redirect_uri wie Authorize (der Mock lehnt jede andere ab)");

    const musik = await w.anmelden(glas, "musik", KIND("k1"));
    assert.equal(mock.autorisierungen.at(-1)!.get("redirect_uri"), EINE, "Musik nutzt dieselbe URI");
    assert.match(mock.autorisierungen.at(-1)!.get("state")!, /^musik\./);
    assert.equal(musik.callback.status, 302, v.log());
    assert.equal(musik.callback.headers.get("location"), "/musik/");
    assert.ok(await w.wer(glas, "musik"), "angemeldet in Musik");
    assert.equal(mock.tokenAnfragen.at(-1)!.get("redirect_uri"), EINE);
    assert.ok(mock.tokenAnfragen.every((t) => t.get("redirect_uri") === EINE), "kein Token-Tausch mit einer Fach-Pfad-URI");

    // ---- 2. falsches, fehlendes, fremdes, doppeltes Präfix: 400, neutrale Seite, nie eine Weiterleitung, nichts aus der Anfrage im Text
    for (const suche of ["", "?code=c", "?state=", "?state=ohne-praefix", "?code=c&state=mathe.abc", "?state=quiz.abc", "?state=spike.abc", "?state=auth.abc",
      "?state=informatik.a&state=musik.b", "?state=%2F%2Fevil.example", "?state=..%2Fmusik.x", "?state=Informatik.abc", "?error=access_denied"]) {
      const r = await w.anfrage(new Glas(), `/auth/iserv/callback${suche}`);
      assert.equal(r.status, 400, `${suche} -> 400`);
      assert.equal(r.headers.get("location"), null, `${suche}: keine Weiterleitung`);
      const text = await r.text();
      assert.match(text, /Anmeldung/);
      assert.ok(!/evil|abc|quiz/i.test(text), "kein Echo der Anfrage");
    }
    assert.equal((await w.anfrage(new Glas(), "/auth/iserv/callback?state=informatik.x", { methode: "POST", body: {} })).status, 405, "nur GET");
    assert.equal((await w.anfrage(new Glas(), "/auth/iserv/login")).status, 404, "andere Pfade am Wurzelpfad gibt es weiterhin nicht");
    assert.equal((await w.anfrage(new Glas(), "/auth/iserv/callback/")).status, 404);

    // ---- 3. state des einen Fachs im anderen Fach: abgelehnt, ohne die laufende Anmeldung zu zerstören
    const g2 = new Glas();
    mock.user = KIND("k2");
    const startM = await w.anfrage(g2, "/musik/auth/iserv/login");
    const beiM = await fetch(startM.headers.get("location")!, { redirect: "manual" });
    const rueckM = new URL(beiM.headers.get("location")!);
    const stateM = rueckM.searchParams.get("state")!;
    assert.match(stateM, /^musik\./);
    // direkt im falschen Fach (am Verteiler vorbei über den Fach-Pfad): das Fach prüft sein Präfix selbst
    const direkt = await w.anfrage(g2, `/informatik/auth/iserv/callback${rueckM.search}`);
    assert.equal(direkt.status, 302);
    assert.match(direkt.headers.get("location")!, /^\/informatik\/\?anmeldung=abgelaufen/);
    assert.equal(g2.hat("nutrotto_session"), false, "keine Sitzung in Informatik");
    // Präfix umgeschrieben auf Informatik: der Verteiler routet dorthin, Informatik kennt weder Flow noch Cookie
    const umgeschrieben = await w.anfrage(g2, `/auth/iserv/callback?code=${rueckM.searchParams.get("code")}&state=informatik.${stateM.slice("musik.".length)}`);
    assert.equal(umgeschrieben.status, 302);
    assert.match(umgeschrieben.headers.get("location")!, /^\/informatik\/\?anmeldung=abgelaufen/);
    assert.equal(g2.hat("nutrotto_session"), false);
    // die echte Rückkehr nach Musik klappt danach noch (die Anmeldung wurde nicht zerstört)
    const echt = await w.anfrage(g2, rueckM.pathname + rueckM.search);
    assert.equal(echt.status, 302);
    assert.equal(echt.headers.get("location"), "/musik/");
    assert.ok(await w.wer(g2, "musik"));
    // dieselbe Rückkehr ein zweites Mal (Wiedergabe): abgelaufen, einmalig
    const wieder = await w.anfrage(g2, rueckM.pathname + rueckM.search);
    assert.match(wieder.headers.get("location")!, /anmeldung=abgelaufen/);

    // ---- 4. Stille Anmeldung („Fach öffnen“) über dieselbe URI: Konto-Sitzung aus Informatik, dann Musik ohne Passwort
    const g3 = new Glas();
    await w.anmelden(g3, "informatik", KIND("k3"));
    assert.ok(g3.hat("mer_session"), "Konto-Sitzung ausgestellt (Path=/, kommt am Wurzelpfad mit)");
    assert.equal(await w.wer(g3, "musik"), null, "in Musik noch nicht angemeldet");
    const nachher = mock.autorisierungen.length;
    const stille = await w.anfrage(g3, "/musik/auth/iserv/stille-anmeldung", { methode: "POST", body: {} });
    assert.equal(stille.status, 200, JSON.stringify(await stille.clone().json()) + v.log());
    const url = new URL(((await stille.json()) as { url: string }).url);
    assert.equal(url.searchParams.get("redirect_uri"), EINE, "stille Anmeldung nutzt dieselbe URI");
    assert.equal(url.searchParams.get("prompt"), "none");
    assert.match(url.searchParams.get("state")!, /^musik\./, "und denselben Präfix-Mechanismus");
    const beiIdp = await fetch(url, { redirect: "manual" });
    assert.equal(mock.autorisierungen.length, nachher + 1);
    const zurueck = new URL(beiIdp.headers.get("location")!);
    assert.equal(zurueck.pathname, "/auth/iserv/callback");
    const stilleRueck = await w.anfrage(g3, zurueck.pathname + zurueck.search);
    assert.equal(stilleRueck.status, 302, v.log());
    assert.equal(stilleRueck.headers.get("location"), "/musik/");
    assert.ok(await w.wer(g3, "musik"), "ohne Passwort in Musik angemeldet");
    assert.equal(mock.tokenAnfragen.at(-1)!.get("redirect_uri"), EINE);
    // login_required (keine Sitzung beim Anbieter): zurück in das Fach, das den Versuch begonnen hat
    const g4 = new Glas();
    await w.anmelden(g4, "musik", KIND("k4"));
    mock.keineSitzung = true;
    const stille4 = await w.anfrage(g4, "/informatik/auth/iserv/stille-anmeldung", { methode: "POST", body: {} });
    assert.equal(stille4.status, 200, v.log());
    const beiIdp4 = await fetch(((await stille4.json()) as { url: string }).url, { redirect: "manual" });
    const rueck4 = new URL(beiIdp4.headers.get("location")!);
    assert.equal(rueck4.searchParams.get("error"), "login_required");
    assert.match(rueck4.searchParams.get("state")!, /^informatik\./, "auch die Fehlerantwort trägt das Präfix");
    const fehler4 = await w.anfrage(g4, rueck4.pathname + rueck4.search);
    assert.match(fehler4.headers.get("location")!, /^\/informatik\/\?anmeldung=stille-nein/);
    mock.keineSitzung = false;
  } finally {
    await mock.close();
    await beendeVerteiler(v);
  }
});

test("Eine Redirect-URI im Testsystem: Spike-Seite mit Präfix spike über dieselbe URI, im Fach weiter normal", { timeout: 240_000 }, async () => {
  const mock = await startMockOidc();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-oidc-vt-"));
  const port = 18841;
  const v = verteiler(dir, port, oidcEnv(mock, {
    OIDC_GEMEINSAMER_CALLBACK: "an", TESTSYSTEM_HINWEIS: "Testsystem",
    SPIKE_AUTHORIZE_URL: `${mock.issuer}/authorize`, SPIKE_CLIENT_ID: mock.clientId, SPIKE_TOKEN_URL: `${mock.issuer}/token`, SPIKE_CLIENT_SECRET: mock.clientSecret,
  }));
  try {
    const gesund = await warteGesund(port, ["informatik", "musik"]);
    assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
    const w = oidcWelt(port, mock);
    const EINE = `http://localhost:${port}/auth/iserv/callback`;
    mock.user = KIND("s1");
    const glas = new Glas();
    const start = await w.anfrage(glas, "/spike-0b/anmelden?prompt=login");
    assert.equal(start.status, 302);
    const zielUrl = new URL(start.headers.get("location")!);
    assert.equal(zielUrl.searchParams.get("redirect_uri"), EINE, "Spike nutzt dieselbe URI");
    assert.match(zielUrl.searchParams.get("state")!, /^spike\.[0-9a-f]{32}$/);
    assert.ok(start.headers.getSetCookie().some((z) => /^spike0b-state=spike\..+Path=\/auth\/iserv\//i.test(z)), "Cookie mit dem state am Rücksprungpfad");
    const beiAnbieter = await fetch(zielUrl, { redirect: "manual" });
    const rueck = new URL(beiAnbieter.headers.get("location")!);
    const seite = await w.anfrage(glas, rueck.pathname + rueck.search);
    assert.equal(seite.status, 200, v.log());
    const text = await seite.text();
    assert.match(text, /&quot;zustandPasst&quot;: true|"zustandPasst": true/);
    assert.match(text, /"klasse": "code"/);
    assert.equal(mock.tokenAnfragen.at(-1)!.get("redirect_uri"), EINE, "Tausch des Codes der Spike-Seite mit derselben URI");
    assert.equal(glas.hat("spike0b-state"), false, "Cookie danach gelöscht");
    // ein Fach lässt sich daneben normal anmelden
    const info = await w.anmelden(glas, "informatik", KIND("s2"));
    assert.equal(info.callback.headers.get("location"), "/informatik/");
    assert.ok(await w.wer(glas, "informatik"));
    // ein Fach-state geht nie an die Spike-Seite und umgekehrt: spike.-state ohne Cookie zeigt nur „Zustand passt nicht“
    const ohneCookie = await w.anfrage(new Glas(), `/auth/iserv/callback?code=x&state=spike.${"a".repeat(32)}`);
    assert.equal(ohneCookie.status, 200);
    assert.match(await ohneCookie.text(), /zustandPasst[^t]*false/);
    // die Spike-Seite kennt nur den IServ-Rücksprung
    assert.equal((await w.anfrage(new Glas(), `/auth/sso/abc/callback?state=spike.${"a".repeat(32)}`)).status, 400);
  } finally {
    await mock.close();
    await beendeVerteiler(v);
  }
});

test("Ohne den Schalter OIDC_GEMEINSAMER_CALLBACK bleibt alles wie vorher: Pfad-URIs je Fach, state ohne Präfix, nichts am Wurzelpfad", { timeout: 240_000 }, async () => {
  const mock = await startMockOidc();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-oidc-vt-"));
  const port = 18842;
  const v = verteiler(dir, port, oidcEnv(mock, { OIDC_GEMEINSAMER_CALLBACK: "aus" }));
  try {
    const gesund = await warteGesund(port, ["informatik", "musik"]);
    assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
    const w = oidcWelt(port, mock);
    const glas = new Glas();
    for (const [fach, cookie] of [["informatik", "nutrotto_oidc"], ["musik", "mu_oidc"]] as const) {
      const r = await w.anmelden(glas, fach, KIND(`r-${fach}`));
      const a = mock.autorisierungen.at(-1)!;
      assert.equal(a.get("redirect_uri"), `http://localhost:${port}/${fach}/auth/iserv/callback`, `${fach}: Pfad-URI wie bisher`);
      assert.ok(!a.get("state")!.includes("."), "state ohne Präfix");
      assert.ok(r.start.headers.getSetCookie().some((z) => new RegExp(`^${cookie}=.+Path=/${fach}/auth/iserv\\b`, "i").test(z)), `${fach}: Flow-Cookie unter dem Pfad des Fachs, alter Name`);
      assert.equal(r.rueck.pathname, `/${fach}/auth/iserv/callback`);
      assert.equal(r.callback.status, 302, v.log());
      assert.equal(r.callback.headers.get("location"), `/${fach}/`);
      assert.ok(await w.wer(glas, fach), `${fach} angemeldet`);
      assert.equal(mock.tokenAnfragen.at(-1)!.get("redirect_uri"), `http://localhost:${port}/${fach}/auth/iserv/callback`);
    }
    // ohne KONTO_SITZUNG gibt es die Merici-App an der Wurzel nicht: 404 wie vorher, die Startseite ohne Manifest und Mitteilungen
    for (const pfad of ["/manifest.webmanifest", "/sw.js", "/mitteilungen.js"]) {
      const r = await fetch(`http://127.0.0.1:${port}${pfad}`, { redirect: "manual" });
      assert.equal(r.status, 404, pfad);
      await r.body?.cancel();
    }
    const start = await (await fetch(`http://127.0.0.1:${port}/`)).text();
    assert.ok(!/<link rel="manifest"|<meta name="merici-push-fach"|<script src="mitteilungen\.js"|<section id="mitteilungen"/.test(start), "Startseite ohne die Teile der Merici-App");
    // am Wurzelpfad nimmt der Verteiler nichts an: wie bisher unbekannt
    const g = await w.anfrage(new Glas(), "/auth/iserv/callback?code=c&state=informatik.abc");
    assert.equal(g.status, 404);
    assert.equal(await g.text(), "Nicht gefunden.");
    // ein state mit Präfix wird im Fach ohne Schalter nicht verlangt, aber auch nicht gebraucht: Aufruf mit falschem state endet wie bisher
    const falsch = await w.anfrage(glas, "/informatik/auth/iserv/callback?code=c&state=fremd");
    assert.match(falsch.headers.get("location")!, /anmeldung=abgelaufen|anmeldung=fehler/);
  } finally {
    await mock.close();
    await beendeVerteiler(v);
  }
});

test("OIDC_GEMEINSAMER_CALLBACK mit Fach-Präfix bricht den Start des Verteilers ab", { timeout: 60_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merici-oidc-vt-"));
  const v = verteiler(dir, 18843, { MUSIK__OIDC_GEMEINSAMER_CALLBACK: "an", OIDC_GEMEINSAMER_CALLBACK: "an" });
  const code = await v.ende;
  assert.equal(code, 1, v.log());
  assert.match(v.log(), /MUSIK__OIDC_GEMEINSAMER_CALLBACK nicht erlaubt/);
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")), "nichts angelegt");
});
