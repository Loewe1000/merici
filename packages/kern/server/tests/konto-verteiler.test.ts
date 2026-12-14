// Konto-Sitzung im echten Verteiler mit mehreren Fach-Workern (Plan 3.8 b, Paket 6c): zwei Fächer als Worker-Threads über EINER
// Gesamtdatei, Anfragen per HTTP an die Fächer, Zustand der Personen über die Konto-Schnittstelle des Tests (eine zweite Verbindung auf
// dieselbe Datei, wie es das Werkzeug tut). Geprüft, was nur über Fach-Grenzen hinweg sichtbar ist:
//   - Abmelden im einen Fach macht die Fach-Sitzung des anderen Fachs über die Marke ungültig (der Worker löscht keine fremde Zeile),
//   - Zugang über die Konto-Sitzung ohne Fach-Cookie (Weg 2) und „keine Zuordnung“ bei veralteter Frische,
//   - Sperre wirkt in beiden Workern, im Code-Login und bei KONTO_SITZUNG=aus im einen Fach,
//   - Code-Login in einem Fach mit „aus“ beendet die Konto-Sitzung, die ein Fach mit „an“ ausgestellt hat (gestaffelter Rollout).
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
      MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", SESSION_SECRET: GEHEIMNIS, KONTO_SCHICHT: "an", ...extra,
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
    // ---- 1. Beide Fach-Cookies der Person gelten; Abmelden im einen Fach macht das andere über die Marke ungültig
    const a = await d.kindInBeidenFaechern("a");
    const br = new Browser(port).setze(FACH_COOKIE.informatik, a.fach.informatik).setze(FACH_COOKIE.musik, a.fach.musik).setze(KONTO_COOKIE, a.konto);
    assert.equal(await br.wer("informatik"), a.informatik);
    assert.equal(await br.wer("musik"), a.musik);
    const andereGeraet = new Browser(port).setze(FACH_COOKIE.musik, a.fach.musik); // ein zweites Gerät mit nur dem Musik-Cookie
    assert.equal(await andereGeraet.wer("musik"), a.musik);
    const wieder = d.fachSitzung("musik", a.musik, new Date(Date.now() - 5000).toISOString());
    const abm = await br.anfrage("informatik", "POST", "/api/logout", {});
    assert.equal(abm.status, 200, v.log());
    const gelöscht = abm.setCookies.filter((z) => /Max-Age=0/i.test(z)).map((z) => z.split("=")[0]);
    for (const n of [FACH_COOKIE.informatik, FACH_COOKIE.musik, KONTO_COOKIE]) assert.ok(gelöscht.includes(n), `${n} im Browser gelöscht`);
    assert.equal(d.zahl("konto__sitzung"), 0, "Konto-Sitzungen weg");
    assert.equal(d.zahl("konto__abmeldung"), 1, "Marke gesetzt");
    assert.equal(d.fachZeilen("musik", a.musik), 2, "der Informatik-Worker hat die Musik-Zeilen nicht angefasst (er schreibt nur sein Präfix)");
    assert.equal(await andereGeraet.wer("musik"), null, "die Musik-Sitzung vom anderen Gerät ist durch die Marke ungültig");
    assert.equal(await new Browser(port).setze(FACH_COOKIE.musik, wieder).wer("musik"), null, "auch eine ältere Zeile");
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
