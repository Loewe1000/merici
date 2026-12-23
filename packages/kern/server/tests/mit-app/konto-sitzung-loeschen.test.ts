// destroySession und destroyFachSession (server/sessions.ts) mit der echten Datenbank der App und die Konto-Sitzung im Zusammenspiel mit
// loadSession: destroySession löscht Fach-Zeile, Fach-Cookie und die Konto-Sitzung dieses Browsers; destroyFachSession nur Fach-Zeile und
// Fach-Cookie (die Konto-Sitzung bleibt); ohne Schicht löscht destroySession wie bisher nur die Fach-Sitzung; /api/me-Zustand dazu.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-sitzung-loeschen.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { all, get, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { createSession, destroyFachSession, destroySession, loadSession, SESSION_COOKIE } from "../../sessions.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { werfeKeineZuordnung } from "../../konto/routen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { kontoCookieName } from "../../konto/schalter.ts";

const OPT = { days: 7, secure: false };
const FAECHER = ALLE_MIT_EIGENEM;

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER };
const OHNE = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, FAECHER };

const konto = (db: Db, sql: string) => (db as unknown as { roh(): { prepare(s: string): { all(): Record<string, unknown>[] } } }).roh().prepare(sql).all();

function welt(db: Db, mitKonto: boolean) {
  run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('u1', 'sub-1', 'Anna', 'student', 'iserv', ?)", nowIso());
  const personId = mitKonto ? (() => { const e = kontoNachLogin(db, { userId: "u1", rolle: "student", sub: "sub-1", uuid: "uuid-1" }); return e.art === "aus" ? "" : (konto(db, "SELECT id FROM konto__person")[0].id as string); })() : "";
  const app = new Hono();
  app.post("/anmelden", (c) => { createSession(db, c, "u1", OPT); if (mitKonto) legeKontoSitzungAn(db, c, personId, { secure: false }); return c.text("ok"); });
  app.post("/nur-konto", (c) => { legeKontoSitzungAn(db, c, personId, { secure: false }); return c.text("ok"); });
  app.post("/weg", (c) => { destroySession(db, c, OPT); return c.text("ok"); });
  app.post("/weg-fach", (c) => { destroyFachSession(db, c, OPT); return c.text("ok"); });
  // Cookie-Wächter: markiert die Anfrage bei doppeltem Fach-Cookie (Marke wie in konto/cookie-waechter.ts)
  app.post("/weg-fach-doppelt", (c) => { (c as unknown as { set(k: string, v: unknown): void }).set("kontoCookieDuplikat", true); destroyFachSession(db, c, OPT); return c.text("ok"); });
  app.get("/ich", (c) => c.json({ id: loadSession(db, c, OPT)?.id ?? null }));
  app.get("/keine-zuordnung", (c) => { try { werfeKeineZuordnung(db, c, false); return c.json({ code: null }); } catch (e) { return c.json({ code: (e as { extra?: { code?: string } }).extra?.code ?? "?" }); } });
  const cookies = (r: Response) => r.headers.getSetCookie().map((s) => s.split(";")[0]).filter((s) => !/=$/.test(s)).join("; ");
  const geloescht = (r: Response) => r.headers.getSetCookie().filter((s) => /Max-Age=0|Expires=Thu, 01 Jan 1970/.test(s)).map((s) => s.split("=")[0]);
  return { app, cookies, geloescht, personId };
}

const fachZeilen = (db: Db) => all<{ id_hash: string }>(db, "SELECT id_hash FROM sessions").length;

test("destroySession mit Schicht: Fach-Zeile, Fach-Cookie und Konto-Sitzung dieses Browsers sind weg", async () => {
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const w = welt(db, true);
    const cookie = w.cookies(await w.app.request("/anmelden", { method: "POST" }));
    assert.match(cookie, new RegExp(`${SESSION_COOKIE}=`));
    assert.match(cookie, new RegExp(`${kontoCookieName(false)}=`));
    assert.equal(fachZeilen(db), 1);
    assert.equal(konto(db, "SELECT * FROM konto__sitzung").length, 1);
    const r = await w.app.request("/weg", { method: "POST", headers: { cookie } });
    assert.equal(fachZeilen(db), 0);
    assert.equal(konto(db, "SELECT * FROM konto__sitzung").length, 0);
    assert.ok(w.geloescht(r).includes(SESSION_COOKIE) && w.geloescht(r).includes(kontoCookieName(false)), "beide Cookies gelöscht");
  });
});

test("destroyFachSession: nur Fach-Zeile und Fach-Cookie, die Konto-Sitzung bleibt; destroySession löscht danach beides", async () => {
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const w = welt(db, true);
    const cookie = w.cookies(await w.app.request("/anmelden", { method: "POST" }));
    const r = await w.app.request("/weg-fach", { method: "POST", headers: { cookie } });
    assert.equal(fachZeilen(db), 0, "Fach-Zeile weg");
    assert.deepEqual(w.geloescht(r), [SESSION_COOKIE], "nur das Fach-Cookie wird gelöscht");
    assert.equal(konto(db, "SELECT * FROM konto__sitzung").length, 1, "Konto-Sitzung bleibt");
    // mit dem Konto-Cookie allein: Person ist im Fach nicht zugeordnet frisch genug? Zuordnung ist frisch (gerade angelegt) → loadSession stellt eine Fach-Sitzung aus
    const konto1 = cookie.split("; ").find((s) => s.startsWith(kontoCookieName(false)))!;
    const weiter = await w.app.request("/weg", { method: "POST", headers: { cookie: konto1 } });
    assert.equal(konto(db, "SELECT * FROM konto__sitzung").length, 0, "destroySession löscht die Konto-Sitzung");
    assert.ok(w.geloescht(weiter).includes(kontoCookieName(false)));
  });
});

test("destroySession ohne Schicht: wie bisher nur die Fach-Sitzung, keine Konto-Tabellen", async () => {
  await mitUmgebung(OHNE, async () => {
    const db = openDatabase(":memory:");
    const w = welt(db, false);
    const cookie = w.cookies(await w.app.request("/anmelden", { method: "POST" }));
    assert.equal(fachZeilen(db), 1);
    await w.app.request("/weg", { method: "POST", headers: { cookie } });
    assert.equal(fachZeilen(db), 0);
    assert.equal(konto(db, "SELECT name FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").length, 0);
  });
});

test("doppeltes Fach-Cookie: destroyFachSession fasst nichts an (Cookie-Wächter)", async () => {
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const w = welt(db, true);
    const cookie = w.cookies(await w.app.request("/anmelden", { method: "POST" }));
    const fach = cookie.split("; ").find((s) => s.startsWith(SESSION_COOKIE + "="))!;
    await w.app.request("/weg-fach-doppelt", { method: "POST", headers: { cookie: `${fach}; ${fach}` } });
    assert.equal(fachZeilen(db), 1, "bei Duplikat keine Löschung");
  });
});

test("Konto-Sitzung ohne frische Zuordnung: /api/me-Zustand no-assignment, loadSession meldet niemanden", async () => {
  await mitUmgebung(MIT, async () => {
    const db = openDatabase(":memory:");
    const w = welt(db, true);
    const cookie = w.cookies(await w.app.request("/nur-konto", { method: "POST" }));
    // Zuordnung veraltet machen: ohne frische claims_stand gibt es im Fach keinen Zugang über die Konto-Sitzung
    run(db as Db, "SELECT 1");
    (db as unknown as { roh(): { exec(s: string): void } }).roh().exec("UPDATE konto__zuordnung SET claims_stand = '2020-01-01T00:00:00.000Z'");
    assert.deepEqual(await (await w.app.request("/ich", { headers: { cookie } })).json(), { id: null });
    assert.deepEqual(await (await w.app.request("/keine-zuordnung", { headers: { cookie } })).json(), { code: "no-assignment" });
    assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM sessions")!.n, 0, "keine Fach-Sitzung ausgestellt");
  });
});
