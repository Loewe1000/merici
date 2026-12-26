// Tests: Lernspiele (Regeln und Räume zu zweit) – in einer App: npx tsx --test ../../packages/kern/server/tests/mit-app/spiele.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Hono } from "hono";
import { openDatabase, run, type UserRow } from "@app/server/db.ts";
import { nim, verlustFelder } from "../../../src/spiele/nim.ts";
import { flotteFehler, schiffe, zufallsFlotte, type SchiffeStand } from "../../../src/spiele/schiffe.ts";
import { registriereSpiele } from "../../../src/spiele/index.ts";
import { spieleRouten } from "../../spiele.ts";
import { HttpError } from "../../errors.ts";

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test("Nim: Verlustfelder −4, −8, −12 bei Schritten 1 bis 3; perfekte App gewinnt als Startende", () => {
  const v = verlustFelder(0, -15, [1, 2, 3]);
  for (const p of [0, -4, -8, -12]) assert.ok(v.has(p), `${p} sollte Verlustfeld sein`);
  for (const p of [-1, -2, -3, -15]) assert.ok(!v.has(p));
  let s = nim.start("minus15", rnd, 1);
  while (nim.sieger(s) === null) {
    const sitz = nim.amZug(s)!;
    const z = sitz === 1 ? nim.appZug(s, 1, 3, rnd) : { nach: s.pos + 1 };
    const neu = nim.zug(s, sitz, z);
    assert.equal(typeof neu, "object");
    s = neu as typeof s;
  }
  assert.equal(nim.sieger(s), 1);
});

test("Nim: falsche Züge geben verständliche Fehler", () => {
  const s = nim.start("minus15", rnd, 0);
  assert.match(nim.zug(s, 1, { nach: -14 }) as string, /nicht dran/);
  assert.match(nim.zug(s, 0, { nach: -16 }) as string, /nach rechts/);
  assert.match(nim.zug(s, 0, { nach: -10 }) as string, /5 Schritte/);
  assert.equal((nim.zug(s, 0, { nach: -12 }) as { pos: number }).pos, -12);
});

test("Schiffe: Zufallsflotte ist gültig, berührende Schiffe nicht; Sicht verdeckt fremde Schiffe", () => {
  for (const id of ["klein", "gross", "schraeg"]) {
    const s = schiffe.start(id, rnd, 0);
    for (let i = 0; i < 20; i++) assert.equal(flotteFehler(s, zufallsFlotte(s, rnd)), null);
  }
  const s = schiffe.start("klein", rnd, 0);
  assert.match(flotteFehler(s, [[[0, 0], [1, 0]], [[0, 1], [1, 1]]])!, /berühren/);
  assert.match(flotteFehler(s, [[[0, 0], [2, 0]], [[-3, -3], [-3, -2]]])!, /geraden Reihe/);
  let st = schiffe.zug(s, 0, { t: "flotte", schiffe: [[[0, 0], [1, 0]], [[-3, -3], [-3, -2]]] }) as SchiffeStand;
  st = schiffe.zug(st, 1, { t: "flotte", schiffe: [[[2, 2], [2, 3]], [[-2, 0], [-1, 0]]] }) as SchiffeStand;
  assert.equal(schiffe.sicht(st, 0).flotte[1]!.length, 0);
  st = schiffe.zug(st, 0, { t: "schuss", x: 2, y: 2 }) as SchiffeStand;
  assert.equal(st.schuesse[0][0].treffer, true);
  assert.match(schiffe.zug(st, 0, { t: "schuss", x: 0, y: 0 }) as string, /nicht dran/);
  st = schiffe.zug(st, 1, { t: "schuss", x: 3, y: 3 }) as SchiffeStand;
  st = schiffe.zug(st, 0, { t: "schuss", x: 2, y: 3 }) as SchiffeStand;
  assert.equal(st.schuesse[0][1].versenkt, true);
  assert.equal(schiffe.sicht(st, 0).flotte[1]!.length, 1, "versenktes Schiff wird sichtbar");
});

function testApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spiele-"));
  const db = openDatabase(path.join(dir, "t.sqlite"));
  for (const [id, name] of [["a", "Anna Berg"], ["b", "Ben Kurz"], ["c", "Cem Fremd"]]) run(db, "INSERT INTO users (id, name, role, origin, created_at) VALUES (?, ?, 'student', 'csv', 'now')", id, name);
  run(db, "INSERT INTO classes (id, name, grade, source, created_at) VALUES ('k7', '7a', 7, 'manual', 'now'), ('k8', '8b', 8, 'manual', 'now')");
  run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('k7', 'a', 'student', 'manual', 'now'), ('k7', 'b', 'student', 'manual', 'now'), ('k8', 'c', 'student', 'manual', 'now')");
  const app = new Hono<{ Variables: { user: UserRow | null } }>();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message }, e.status) : c.json({ error: String(e) }, 500)));
  app.use("*", async (c, next) => { c.set("user", { id: c.req.header("x-user") ?? "", name: { a: "Anna Berg", b: "Ben Kurz", c: "Cem Fremd" }[c.req.header("x-user") ?? ""] ?? "", role: "student" } as UserRow); await next(); });
  for (const { path: p, app: sub } of spieleRouten({ db })) app.route(p, sub);
  const call = async (user: string, method: string, url: string, body?: unknown) => {
    const res = await app.request(url, { method, headers: { "x-user": user, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, data: await res.json() as Record<string, unknown> };
  };
  return { call };
}

test("Räume: nur gleiche Klasse tritt bei, Züge werden geprüft, Gegner sieht verdeckte Flotte", async () => {
  const { call } = testApp();
  const raum = await call("a", "POST", "/api/spiele/raeume", { spiel: "schiffe-koordinaten", variante: "klein" });
  assert.equal(raum.status, 200);
  const offen = await call("b", "GET", "/api/spiele/raeume/offen?spiel=schiffe-koordinaten");
  assert.equal((offen.data.raeume as unknown[]).length, 1);
  assert.equal(((await call("c", "GET", "/api/spiele/raeume/offen")).data.raeume as unknown[]).length, 0, "andere Klasse sieht den Raum nicht");
  assert.equal((await call("c", "POST", "/api/spiele/raeume/beitreten", { code: raum.data.code })).status, 403);
  const b = await call("b", "POST", "/api/spiele/raeume/beitreten", { code: raum.data.code });
  assert.equal(b.status, 200);
  assert.equal(b.data.gegner, "Anna");
  const id = raum.data.id as string;
  await call("a", "POST", `/api/spiele/raeume/${id}/zug`, { zug: { t: "flotte", schiffe: [[[0, 0], [1, 0]], [[-3, -3], [-3, -2]]] } });
  const sichtB = await call("b", "GET", `/api/spiele/raeume/${id}?v=0`);
  assert.deepEqual((sichtB.data.stand as SchiffeStand).flotte[0], [], "B sieht As Schiffe nicht");
  const falsch = await call("b", "POST", `/api/spiele/raeume/${id}/zug`, { zug: { t: "flotte", schiffe: [[[0, 0], [1, 0]], [[0, 1], [1, 1]]] } });
  assert.equal(falsch.status, 400);
  assert.equal((await call("c", "GET", `/api/spiele/raeume/${id}?v=0`)).status, 404);
});

test("Ergebnis gegen die App: Sterne = höchste gewonnene Stufe je Variante", async () => {
  const { call } = testApp();
  await call("a", "POST", "/api/spiele/ergebnis", { spiel: "nim-zahlenstrahl", variante: "minus15", stufe: 2, gewonnen: true });
  await call("a", "POST", "/api/spiele/ergebnis", { spiel: "nim-zahlenstrahl", variante: "minus15", stufe: 3, gewonnen: false });
  const best = await call("a", "GET", "/api/spiele/bestwerte?spiel=nim-zahlenstrahl");
  assert.deepEqual(best.data.sterne, { minus15: 2 });
});

test("Spiel über mehrere Runden: Jede Runde zählt einmal, und zwar für jeden, der sie geschafft hat", async () => {
  // Zähler: gerade Stände sind eine beendete Runde, die beide geschafft haben, bei 4 nur Sitz 1
  type S = { n: number };
  registriereSpiele([{ zug: {
    id: "test-runden", titel: "Runden", varianten: [{ id: "x", titel: "X", kurz: "" }],
    start: (): S => ({ n: 1 }), zug: (s: S, _sitz, z: { plus: number }) => ({ n: s.n + z.plus }), amZug: () => null, sieger: () => null,
    ergebnis: (s: S) => (s.n % 2 ? null : [s.n !== 4, true]), sicht: (s: S) => s, appZug: () => ({ plus: 0 }),
  } }]);
  const { call } = testApp();
  const raum = await call("a", "POST", "/api/spiele/raeume", { spiel: "test-runden", variante: "x" });
  await call("b", "POST", "/api/spiele/raeume/beitreten", { code: raum.data.code });
  const zug = (wer: string, plus: number) => call(wer, "POST", `/api/spiele/raeume/${raum.data.id as string}/zug`, { zug: { plus } });
  const siege = async (wer: string) => ((await call(wer, "GET", "/api/spiele/bestwerte?spiel=test-runden")).data.siegeZuZweit as Record<string, number>).x ?? 0;
  await zug("a", 1);
  await zug("b", 0); // Runde bleibt beendet: kein zweites Ergebnis
  assert.deepEqual([await siege("a"), await siege("b")], [1, 1]);
  await zug("a", 1);
  await zug("b", 1);
  assert.deepEqual([await siege("a"), await siege("b")], [1, 2]);
});

test("Nochmal: erst wenn beide wollen, beginnt im selben Raum eine neue Partie mit vertauschtem Anfang", async () => {
  type S = { beginnt: number; sieger: 0 | 1 | null };
  registriereSpiele([{ zug: {
    id: "test-nochmal", titel: "Nochmal", varianten: [{ id: "x", titel: "X", kurz: "" }],
    start: (_v, _rnd, beginnt): S => ({ beginnt, sieger: null }), zug: (s: S, sitz) => ({ ...s, sieger: sitz }), amZug: () => null,
    sieger: (s: S) => s.sieger, sicht: (s: S) => s, appZug: () => ({}),
  } }]);
  const { call } = testApp();
  const raum = await call("a", "POST", "/api/spiele/raeume", { spiel: "test-nochmal", variante: "x" });
  await call("b", "POST", "/api/spiele/raeume/beitreten", { code: raum.data.code });
  const ort = `/api/spiele/raeume/${raum.data.id as string}`;
  const anfang = (raum.data.stand as S).beginnt;
  assert.deepEqual((await call("a", "POST", `${ort}/nochmal`)).data.nochmal, [false, false], "mitten in der Partie zählt der Wunsch nicht");
  await call("a", "POST", `${ort}/zug`, { zug: {} });
  assert.deepEqual((await call("a", "POST", `${ort}/nochmal`)).data.nochmal, [true, false]);
  const b = await call("b", "GET", `${ort}?v=0`);
  assert.deepEqual([b.data.nochmal, b.data.partie, (b.data.stand as S).sieger], [[false, true], 1, 0]);
  const neu = await call("b", "POST", `${ort}/nochmal`);
  assert.deepEqual([neu.data.nochmal, neu.data.partie, neu.data.stand], [[false, false], 2, { beginnt: 1 - anfang, sieger: null }]);
  await call("a", "POST", `${ort}/verlassen`);
  assert.equal((await call("b", "POST", `${ort}/nochmal`)).status, 409);
});
