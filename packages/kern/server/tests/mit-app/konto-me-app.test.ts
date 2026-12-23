// /api/konto/me, /api/me (no-assignment) und /api/config (kontoSitzung, startUrl) in der echten App (createApp): ohne Schalter wie vorher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-me-app.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { Hono } from "hono";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const FAECHER = ALLE_MIT_EIGENEM;

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}
const roh = (db: Db) => (db as unknown as { roh(): { prepare(s: string): { get(): Record<string, unknown> } } }).roh();

function bauen(db: Db) {
  return createApp({ db, config: { ...config, logRequests: false, publicUrl: "http://localhost:3000" }, secret: "geheimnis", catalog });
}

test("ohne Schalter: /api/konto/me meldet schicht=false, /api/me bleibt das gewohnte 401 ohne Code, /api/config ohne neue Felder", async () => {
  await mitUmgebung({ MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: undefined, KONTO_SITZUNG: undefined, START_URL: undefined, FAECHER }, async () => {
    const app = bauen(openDatabase(":memory:"));
    assert.deepEqual(await (await app.request("/api/konto/me")).json(), { schicht: false, sitzungAn: false, angemeldet: false, faecher: [] });
    const me = await app.request("/api/me");
    assert.equal(me.status, 401);
    assert.equal((await me.json()).code, undefined);
    const cfg = await (await app.request("/api/config")).json();
    assert.equal("kontoSitzung" in cfg, false);
    assert.equal("startUrl" in cfg, false);
  });
});

test("mit Schalter: Konto-Sitzung ohne frische Zuordnung gibt 401 no-assignment mit Fächerliste, /api/config meldet kontoSitzung und START_URL", async () => {
  await mitUmgebung({ MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", START_URL: "https://start.example.org/", FAECHER }, async () => {
    const db = openDatabase(":memory:");
    run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('u1', 'sub-1', 'Anna', 'student', 'iserv', ?)", nowIso());
    kontoNachLogin(db, { userId: "u1", rolle: "student", sub: "sub-1", uuid: "uuid-1" });
    const personId = roh(db).prepare("SELECT id FROM konto__person").get().id as string;
    roh(db).prepare("UPDATE konto__zuordnung SET claims_stand = '2020-01-01T00:00:00.000Z'").get();
    // Konto-Cookie ausstellen (wie der IServ-Login) und mit der echten App ansprechen
    const hilfe = new Hono();
    hilfe.get("/", (c) => c.json({ ok: legeKontoSitzungAn(db, c, personId, { secure: config.cookieSecure }) }));
    const cookie = (await hilfe.request("/")).headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
    assert.ok(cookie, "Konto-Cookie gesetzt");
    const app = bauen(db);
    const me = await app.request("/api/me", { headers: { cookie } });
    assert.equal(me.status, 401);
    const koerper = await me.json();
    assert.equal(koerper.code, "no-assignment");
    assert.deepEqual(koerper.faecher.map((f: { fach: string }) => f.fach), [koerper.faecher[0].fach], "ein Fach mit Konto");
    assert.equal(koerper.faecher[0].hier, true);
    const konto = await (await app.request("/api/konto/me", { headers: { cookie } })).json();
    assert.equal(konto.angemeldet, true);
    assert.equal(konto.schicht, true);
    const cfg = await (await app.request("/api/config")).json();
    assert.equal(cfg.kontoSitzung, true);
    assert.equal(cfg.startUrl, "https://start.example.org/");
    // ohne Cookie bleibt es das gewohnte 401
    const ohne = await (await app.request("/api/me")).json();
    assert.equal(ohne.code, undefined);
  });
});
