// Klasse gegen Klasse (packages/kern/server/challenge/duels.ts, packages/kern/docs/CHALLENGES.md) – npx tsx --test server/tests/duels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { DuelClassOption, DuelStanding, StudentDuelView } from "@schule/kern/src/shared/duel-types.ts";
import { berlinDay } from "@schule/kern/server/weekgoal.ts";
import { duelsAfterRound } from "@schule/kern/server/challenge/duels.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] },
    { number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Anteile", blocks: [block("c")] }, { number: "2.2", title: "Mehr", blocks: [block("d")] }] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g = (id: number, name: string) => ({ [String(id)]: { id, uuid: `u${id}`, act: `klasse.${name}`, name: `Klasse ${name}` } });
  const g5a = g(1, "5a"), g5b = g(2, "5b"), g6a = g(3, "6a");
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lena Lehrer", true, { ...g5a, ...g5b }), t2: mk("t2", "Tom Zweit", true, g6a), other: mk("o", "Olga Andere", true, {}),
    a1: mk("a1", "Anna Eins", false, g5a), a2: mk("a2", "Ben Zwei", false, g5a),
    b1: mk("b1", "Cem Drei", false, g5b), b2: mk("b2", "Dora Vier", false, g5b), b3: mk("b3", "Emil Fünf", false, g5b), b4: mk("b4", "Fine Sechs", false, g5b),
    c1: mk("c1", "Gero Sieben", false, g6a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), b: cls("5b"), c: cls("6a") };
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k.a, k.b);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t2, k.c);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k, call, json };
}
type World = ReturnType<typeof world>;

const today = () => berlinDay(new Date());
const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function berlinAt(day: string, hour: number, minute = 0): string {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
  const [y, m, d] = day.split("-").map(Number);
  for (const offset of [1, 2]) {
    const date = new Date(Date.UTC(y!, m! - 1, d!, hour - offset, minute));
    if (Number(fmt.format(date)) === hour && berlinDay(date) === day) return date.toISOString();
  }
  throw new Error("Ortszeit nicht darstellbar");
}
const ok = (level: 1 | 2 | 3, extra: object = {}) => ({ level, outcome: "first", ...extra });
function round(w: World, kid: keyof World["ids"], at: string, items: object[], blockId = "a") {
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 1, 1, ?, 0, ?, ?)", w.ids[kid], blockId, items.length, at, JSON.stringify(items));
}
/** Übung „sicher“ machen: 10 Aufgaben der mittleren Stufe im 1. Versuch */
const makeSure = (w: World, kid: keyof World["ids"], blockId: string) => round(w, kid, new Date().toISOString(), Array.from({ length: 10 }, () => ok(2)), blockId);

const practice = (w: World, opponents: string[], extra: object = {}) =>
  w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: opponents, settings: {}, ...extra });
const mastery = (w: World, opponents: string[], goalPercent = 80, extra: object = {}) =>
  w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: opponents, settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" }, goalPercent } }, ...extra });
/** Startzeitpunkt (Zeitpunkt der letzten Zustimmung) verschieben */
const startAt = (w: World, duelId: string, at: string) => run(w.db, "UPDATE duel_classes SET accepted_at = ? WHERE duel_id = ? AND accepted_at IS NOT NULL", at, duelId);

test("Klassenliste: alle Klassen mit Lehrkraft, Jahrgang, eigene markiert; nur Lehrkräfte", async () => {
  const w = world();
  const list = await w.json<DuelClassOption[]>("t", "/api/duels/classes");
  assert.deepEqual(list.map((c) => [c.name, c.grade, c.teacher, c.own]), [["5a", 5, "Lena L.", true], ["5b", 5, "Lena L.", true], ["6a", 6, "Tom Z.", false]]);
  assert.equal((await w.call("a1", "/api/duels/classes")).status, 403);
  assert.equal((await w.call("a1", "/api/duels")).status, 403);
  assert.equal((await w.call("t", "/api/my-duels")).status, 403);
});

test("Einladen: eigene Klasse sofort, fremde muss zustimmen; Start = letzte Zustimmung; Prüfungen", async () => {
  const w = world();
  const bad = (body: object) => w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, settings: {}, ...body });
  assert.equal((await bad({ opponentIds: [] })).status, 400);
  assert.equal((await bad({ opponentIds: [w.k.b, w.k.c, w.k.a] })).status, 400, "selbst");
  assert.equal((await bad({ opponentIds: [w.k.b, w.k.b] })).status, 400, "doppelt");
  assert.equal((await bad({ opponentIds: ["nein"] })).status, 404);
  assert.equal((await bad({ opponentIds: [w.k.b], kind: "x" })).status, 400);
  assert.equal((await bad({ opponentIds: [w.k.b], endsOn: "2020-01-01" })).status, 400);
  assert.equal((await w.call("other", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: {} })).status, 404, "kein Zugriff auf die eigene Klasse");
  assert.equal((await w.call("a1", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: {} })).status, 403);

  // nur eigene Klassen → läuft sofort
  const own = await practice(w, [w.k.b]);
  assert.equal(own.duel.state, "running");
  assert.equal(own.duel.title, "Wer übt mehr?");
  assert.equal(own.duel.startsOn, today());
  assert.equal(own.duel.endsOn, addDays(today(), 6));
  assert.deepEqual(own.duel.classes.map((c) => [c.name, c.kids, c.acceptedAt !== null]), [["5a", 2, true], ["5b", 4, true]]);
  assert.deepEqual(own.duel.settings, { practice: { fromHour: 7, toHour: 20, capPerBlock: 10 } });

  // mit fremder Klasse: wartet
  const inv = await practice(w, [w.k.b, w.k.c]);
  assert.equal(inv.duel.state, "invited");
  const six = inv.duel.classes.find((c) => c.name === "6a")!;
  assert.equal(six.acceptedAt, null);
  assert.equal(six.teacher, "Tom Z.");
  const id = inv.duel.id;
  // Einladung steht bei t2 oben; Fremde sehen nichts
  const list2 = await w.json<DuelStanding[]>("t2", "/api/duels");
  assert.equal(list2[0]!.duel.id, id);
  assert.equal((await w.json<DuelStanding[]>("other", "/api/duels")).length, 0);
  assert.equal((await w.call("other", `/api/duels/${id}`)).status, 404);
  // Zustimmen nur mit edit-Recht an der Klasse
  assert.equal((await w.call("t", `/api/duels/${id}/accept`, "POST", { classId: w.k.c })).status, 404, "kein Zugriff auf 6a");
  assert.equal((await w.call("other", `/api/duels/${id}/accept`, "POST", { classId: w.k.c })).status, 404);
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.a })).status, 404, "nicht die Klasse der Einladenden");
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: "nein" })).status, 404);
  const accepted = await w.json<DuelStanding>("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c });
  assert.equal(accepted.duel.state, "running");
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c })).status, 409);
  assert.equal(accepted.duel.classes.every((c) => c.acceptedAt !== null), true);
  // eingeladene Lehrkraft darf weder beenden noch löschen
  assert.equal((await w.call("t2", `/api/duels/${id}/end`, "POST")).status, 403);
  assert.equal((await w.call("t2", `/api/duels/${id}`, "DELETE")).status, 403);
});

test("Ablehnen: übrige Klassen laufen weiter (mindestens zwei), sonst declined – nur für die Einladende sichtbar", async () => {
  const w = world();
  const three = await practice(w, [w.k.b, w.k.c]);
  const declined = await w.json<DuelStanding>("t2", `/api/duels/${three.duel.id}/decline`, "POST", { classId: w.k.c });
  assert.equal(declined.duel.state, "running", "5a und 5b laufen weiter");
  assert.deepEqual(declined.duel.classes.map((c) => c.name), ["5a", "5b"]);
  assert.equal((await w.json<StudentDuelView[]>("c1", "/api/my-duels")).length, 0);

  const two = await practice(w, [w.k.c]);
  const gone = await w.json<DuelStanding>("t2", `/api/duels/${two.duel.id}/decline`, "POST", { classId: w.k.c });
  assert.equal(gone.duel.state, "declined");
  assert.equal(gone.duel.classes.length, 2, "abgelehnt: beide Klassen bleiben sichtbar");
  const mine = await w.json<DuelStanding[]>("t", "/api/duels");
  assert.equal(mine.some((s) => s.duel.id === two.duel.id && s.duel.state === "declined"), true, "für die Einladende sichtbar");
  assert.equal((await w.json<DuelStanding[]>("t2", "/api/duels")).some((s) => s.duel.id === two.duel.id), false);
  assert.equal((await w.call("t2", `/api/duels/${two.duel.id}`)).status, 404);
  assert.equal((await w.call("t", `/api/duels/${two.duel.id}/end`, "POST")).status, 409);
  // eine wartende Einladung bleibt wartend, wenn eine andere Klasse zustimmt
  const wait = await practice(w, [w.k.c]);
  assert.equal(wait.duel.state, "invited");
});

test("practice: Punkte je Kind der Klasse, ab Start, Verlauf je Tag, Sieger nach dem Ende", async () => {
  const w = world();
  const d = today();
  const duel = await practice(w, [w.k.b], { startsOn: addDays(d, -2), endsOn: addDays(d, 2) });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(addDays(d, -2), 6));
  // 5a (2 Kinder): vorgestern 5 Punkte (Stufen 3 + 2), heute 3; Zwilling und failed zählen nicht
  round(w, "a1", berlinAt(addDays(d, -2), 9), [ok(3), ok(2), ok(3, { twin: true }), { level: 3, outcome: "failed" }]);
  round(w, "a1", berlinAt(d, 9), [ok(3)]);
  // 5b (4 Kinder): vorgestern 6 Punkte
  round(w, "b1", berlinAt(addDays(d, -2), 9), [ok(3), ok(3)]);
  // außerhalb des Zeitfensters, vor dem Start, Fremde: nichts
  round(w, "a2", berlinAt(d, 21), [ok(3)]);
  round(w, "a2", berlinAt(addDays(d, -2), 5), [ok(3)]);
  round(w, "c1", berlinAt(d, 10), [ok(3)]);

  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual([s.values[w.k.a], s.values[w.k.b]], [4, 1.5], "(5 + 3) / 2 und 6 / 4");
  assert.deepEqual(s.days!.map((x) => x.date), [addDays(d, -2), addDays(d, -1), d]);
  assert.deepEqual(s.days!.map((x) => x.values[w.k.a]), [2.5, 2.5, 4]);
  assert.deepEqual(s.days!.map((x) => x.values[w.k.b]), [1.5, 1.5, 1.5]);
  assert.equal(s.winner, null, "läuft noch");

  // Kinder sehen dieselben Klassenwerte, aber nichts über einzelne Kinder
  const view = (await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!;
  assert.equal(view.myClassId, w.k.a);
  assert.deepEqual(view.standing.values, s.values);
  const text = JSON.stringify(view);
  for (const kid of ["a1", "a2", "b1", "c1"] as const) assert.equal(text.includes(w.ids[kid]), false, `keine Kinder-ID ${kid}`);

  // Startzeitpunkt: Runden vor der letzten Zustimmung zählen nicht
  startAt(w, id, berlinAt(d, 9, 30));
  const late = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(late.values[w.k.a], 0, "die Runde um 9:00 liegt vor dem Start");
  startAt(w, id, berlinAt(addDays(d, -2), 6));

  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.equal(ended.duel.state, "ended");
  assert.deepEqual(ended.winner, { classId: w.k.a, at: null });
  // Gleichstand: kein Sieger
  const tie = await practice(w, [w.k.b]);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${tie.duel.id}/end`, "POST")).winner, null);
});

test("mastery: Anteil sicherer Übungen, Mittel über Kinder, Sieger beim Erreichen des Ziels bleibt stehen", async () => {
  const w = world();
  const bad = (settings: object) => w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings });
  assert.equal((await bad({})).status, 400, "Thema fehlt");
  assert.equal((await bad({ mastery: { topic: { grade: 5, chapter: "9", label: "" } } })).status, 400, "Kapitel ohne Übungen");
  assert.equal((await bad({ mastery: { topic: { grade: 5, chapter: "1", label: "" }, goalPercent: 0 } })).status, 400);

  const duel = await mastery(w, [w.k.b], 70);
  const id = duel.duel.id;
  assert.equal(duel.duel.settings.mastery!.goalPercent, 70);
  assert.equal(duel.duel.settings.mastery!.topic.label, "Kapitel 1: Zahlen");
  assert.deepEqual(duel.values, { [w.k.a]: 0, [w.k.b]: 0 });
  assert.equal(duel.winner, null);

  // 5a: a1 hat a und b sicher (100 %), a2 nur a (50 %) → 75 %; 5b: b1 hat a (50 %) von 4 Kindern → 13 % (12,5 gerundet)
  makeSure(w, "a1", "a"); makeSure(w, "a1", "b"); makeSure(w, "a2", "a");
  makeSure(w, "b1", "a");
  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(s.values[w.k.a], 75);
  assert.equal(s.values[w.k.b], 13);
  assert.equal(s.winner!.classId, w.k.a, "5a erreicht 70 % zuerst");
  assert.ok(s.winner!.at && Date.parse(s.winner!.at) <= Date.now());
  const at = s.winner!.at;

  // später überholt 5b mit 100 %: der Sieger bleibt
  for (const kid of ["b1", "b2", "b3", "b4"] as const) { makeSure(w, kid, "a"); makeSure(w, kid, "b"); }
  const later = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(later.values[w.k.b], 100);
  assert.deepEqual(later.winner, { classId: w.k.a, at });

  // Abschnitt als Thema, andere Kapitel zählen nicht; Knobeln und nicht fertige Übungen gehören nicht zum Thema
  const section = await w.json<DuelStanding>("t", "/api/duels", "POST", {
    kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic: { grade: 5, chapter: "2", section: "2.1", label: "Anteile" } } },
  });
  assert.equal(section.duel.settings.mastery!.goalPercent, 80);
  assert.deepEqual(section.values, { [w.k.a]: 0, [w.k.b]: 0 });
  makeSure(w, "a1", "c"); makeSure(w, "a2", "c");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${section.duel.id}`)).values[w.k.a], 100);

  // Kinder: dieselben Klassenwerte
  const view = (await w.json<StudentDuelView[]>("b2", "/api/my-duels")).find((v) => v.standing.duel.id === id)!;
  assert.equal(view.myClassId, w.k.b);
  assert.deepEqual(view.standing.winner, later.winner);
});

test("Ende: automatisch nach endsOn (mastery hält den Sieger fest), Kinder sehen 7 Tage, Rechte der Ersteller:in", async () => {
  const w = world();
  const d = today();
  const m = await mastery(w, [w.k.b], 50);
  makeSure(w, "a1", "a"); makeSure(w, "a1", "b"); makeSure(w, "a2", "a"); makeSure(w, "a2", "b");
  run(w.db, "UPDATE duels SET ends_on = ?, starts_on = ? WHERE id = ?", addDays(d, -1), addDays(d, -3), m.duel.id);
  const ended = await w.json<DuelStanding>("t", `/api/duels/${m.duel.id}`);
  assert.equal(ended.duel.state, "ended");
  assert.equal(ended.winner!.classId, w.k.a, "beim automatischen Ende festgehalten");
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels")).length, 1, "gestern beendet: noch sichtbar");
  run(w.db, "UPDATE duels SET ends_on = ? WHERE id = ?", addDays(d, -8), m.duel.id);
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels")).length, 0, "nach 7 Tagen weg");
  assert.equal((await w.json<DuelStanding[]>("t", "/api/duels")).length, 1, "die Lehrkraft sieht es weiter");

  // eine nie zugestimmte Einladung ist nach endsOn ebenfalls beendet
  const inv = await practice(w, [w.k.c]);
  run(w.db, "UPDATE duels SET ends_on = ? WHERE id = ?", addDays(d, -1), inv.duel.id);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${inv.duel.id}`)).duel.state, "ended");
  assert.equal((await w.json<StudentDuelView[]>("c1", "/api/my-duels")).length, 0, "eingeladene, nicht laufende Duelle zeigen Kinder nicht");

  // Kinder sehen laufende Duelle ihrer Klasse, eingeladene erst nach der Zustimmung
  const pending = await practice(w, [w.k.c]);
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels")).length, 0);
  await w.json("t2", `/api/duels/${pending.duel.id}/accept`, "POST", { classId: w.k.c });
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels")).length, 1);
  assert.equal((await w.json<StudentDuelView[]>("c1", "/api/my-duels")).length, 1);
  assert.equal((await w.call("a1", `/api/duels/${pending.duel.id}`)).status, 403, "Kinder nur über my-duels");

  // Löschen und Beenden durch die Ersteller:in; Freigabe zum Ansehen erlaubt nur Lesen
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k.a, w.ids.other, w.ids.t, new Date().toISOString());
  assert.equal((await w.call("other", `/api/duels/${pending.duel.id}`)).status, 200);
  assert.equal((await w.call("other", `/api/duels/${pending.duel.id}/end`, "POST")).status, 403);
  assert.equal((await w.call("other", `/api/duels/${pending.duel.id}/accept`, "POST", { classId: w.k.c })).status, 404, "kein Zugriff auf 6a");
  assert.deepEqual(await w.json("t", `/api/duels/${pending.duel.id}`, "DELETE"), { ok: true });
  assert.equal((await w.call("t", `/api/duels/${pending.duel.id}`)).status, 404);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM duel_classes WHERE duel_id = ?", pending.duel.id)!.n, 0);
});

test("Migration 45: Tabellen vorhanden, Version 45", () => {
  const db = openDatabase(":memory:");
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "45");
  for (const table of ["duels", "duel_classes"]) assert.ok(get(db, "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", table), table);
});

// ---------------------------------------------------------------------------
// Fairness (packages/kern/docs/CHALLENGES.md, „Fairness“)

const makeSureAt = (w: World, kid: keyof World["ids"], blockId: string, at: string) => round(w, kid, at, Array.from({ length: 10 }, () => ok(2)), blockId);
const later = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

test("zuerst sicher zählt nur den Zuwachs seit dem Start (Stand beim Start wird festgehalten)", async () => {
  const w = world();
  // a1 kann das Thema schon vor dem Start (Übungen a und b), a2 noch nichts
  makeSure(w, "a1", "a"); makeSure(w, "a1", "b");
  const duel = await mastery(w, [w.k.b], 70);
  assert.equal(duel.values[w.k.a], 0, "Vorwissen zählt nicht");
  const base = get<{ baseline_json: string }>(w.db, "SELECT baseline_json FROM duel_classes WHERE duel_id = ? AND class_id = ?", duel.duel.id, w.k.a)!;
  assert.deepEqual(JSON.parse(base.baseline_json)[w.ids.a1].sort(), ["a", "b"]);
  // a2 lernt Übung a (von 2 offenen): 50 %; a1 hat nichts mehr offen und zählt nicht mit
  makeSureAt(w, "a2", "a", later(5));
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.equal(s.values[w.k.a], 50);
  // 5b: b1 lernt beide Übungen (100 %), die anderen drei nichts: Mittel 25 %
  makeSureAt(w, "b1", "a", later(5)); makeSureAt(w, "b1", "b", later(6));
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`)).values[w.k.b], 25);
});

test("zuerst sicher: Thema muss zum Jahrgang aller Klassen passen; „Wer übt mehr“ geht immer", async () => {
  const w = world();
  const res = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.c], settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" } } } });
  assert.equal(res.status, 400, "6a ist Jahrgang 6");
  assert.match(((await res.json()) as { error: string }).error, /Jahrgang/);
  const mixed = await w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.c], settings: {} });
  assert.equal(mixed.status, 200);
  assert.equal((await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" } } } })).status, 200);
});

test("Wer übt mehr: Zählart Aufgaben und Thema (nur Aufgaben des Themas)", async () => {
  const w = world();
  const duel = await practice(w, [w.k.b], { settings: { practice: { fromHour: 0, toHour: 24, capPerBlock: 10, unit: "tasks", topic: { grade: 5, chapter: "1", label: "" } } } });
  assert.equal(duel.duel.settings.practice?.unit, "tasks");
  assert.equal(duel.duel.settings.practice?.topic?.label, "Kapitel 1: Zahlen");
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  round(w, "a1", later(5), [ok(3), ok(1), ok(2, { outcome: "second" })], "a");
  round(w, "a1", later(6), [ok(3)], "c");
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.equal(s.values[w.k.a], 1.3, "2,5 Aufgaben durch 2 Kinder, Kapitel 2 zählt nicht");
  assert.equal((await w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: { practice: { unit: "x" } } })).status, 400);
});

test("Einfrieren: Kinderzahl fest, Neuzugänge zählen nicht, Entfernte behalten ihre Punkte; Sieger steht nach dem Ende fest", async () => {
  const w = world();
  const settings = { practice: { fromHour: 0, toHour: 24, capPerBlock: 10 } };
  const duel = await practice(w, [w.k.b], { settings });
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  assert.deepEqual(duel.duel.classes.map((c) => c.kids), [2, 4]);
  round(w, "a1", later(5), [ok(3), ok(3)]);
  // a2 verlässt die Klasse, c1 kommt neu dazu und übt viel: Nenner bleibt 2, c1 zählt nicht, a1 bleibt
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a2, w.k.a);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k.a, w.ids.c1, new Date().toISOString());
  round(w, "c1", later(6), [ok(3), ok(3), ok(3), ok(3)]);
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.deepEqual(s.duel.classes.map((c) => c.kids), [2, 4], "Nenner fest");
  assert.equal(s.values[w.k.a], 3, "6 Punkte durch 2 (c1 zählt nicht mit)");
  // Beenden: Sieger 5a steht fest, auch wenn 5b danach (rechnerisch) mehr hätte
  const ended = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}/end`, "POST");
  assert.equal(ended.winner!.classId, w.k.a);
  for (const kid of ["b1", "b2", "b3", "b4"] as const) round(w, kid, later(7), [ok(3), ok(3), ok(3), ok(3)]);
  const after = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.equal(after.winner!.classId, w.k.a, "festgeschrieben");
  assert.equal(get<{ w: string }>(w.db, "SELECT winner_json AS w FROM duels WHERE id = ?", duel.duel.id)!.w.includes(w.k.a), true);
  // Gleichstand am Ende: "kein Sieger" steht ebenfalls fest
  const w3 = world();
  const tie = await practice(w3, [w3.k.b], { settings });
  const done = await w3.json<DuelStanding>("t", `/api/duels/${tie.duel.id}/end`, "POST");
  assert.equal(done.winner, null);
  assert.equal(get<{ w: string }>(w3.db, "SELECT winner_json AS w FROM duels WHERE id = ?", tie.duel.id)!.w, "null");
});

test("zuerst sicher: Sieger nach Zeitpunkt der Runde, nicht nach Wert; Gleichstand entscheidet die frühere Runde", async () => {
  const w = world();
  // mit Meldung nach der Runde (duelsAfterRound): 5a erreicht das Ziel zuerst, 5b danach mit höherem Wert
  const duel = await mastery(w, [w.k.b], 40);
  const t1 = later(10), t2 = later(20);
  makeSureAt(w, "a1", "a", t1); makeSureAt(w, "a1", "b", t1); makeSureAt(w, "a2", "a", t1);
  duelsAfterRound(w.db, catalog, w.ids.a1, t1);
  for (const kid of ["b1", "b2", "b3", "b4"] as const) { makeSureAt(w, kid, "a", t2); makeSureAt(w, kid, "b", t2); }
  duelsAfterRound(w.db, catalog, w.ids.b1, t2);
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.deepEqual(s.winner, { classId: w.k.a, at: t1 }, "Zeitpunkt der Runde, mit der 5a das Ziel erreicht hat");
  assert.equal(s.values[w.k.b], 100);

  // ohne Meldung (beide erreichen das Ziel, ehe jemand abruft): die früher beendete Arbeit gewinnt, nicht der höhere Wert
  const w2 = world();
  const d2 = await mastery(w2, [w2.k.b], 40);
  makeSureAt(w2, "b1", "a", later(10)); makeSureAt(w2, "b1", "b", later(11));
  for (const kid of ["b2", "b3", "b4"] as const) { makeSureAt(w2, kid, "a", later(12)); makeSureAt(w2, kid, "b", later(13)); }
  makeSureAt(w2, "a1", "a", later(30)); makeSureAt(w2, "a1", "b", later(31)); makeSureAt(w2, "a2", "a", later(32));
  const s2 = await w2.json<DuelStanding>("t", `/api/duels/${d2.duel.id}`);
  assert.equal(s2.winner!.classId, w2.k.b, "5b war zuerst fertig (100 % gegen 75 %)");
});

// ---------------------------------------------------------------------------
// Mehrere Themen (topics)

test("Themenliste: Kapitel und Abschnitt gemischt, Vereinigung der Übungen, Kurzfassung, altes Einzel-topic bleibt lesbar", async () => {
  const w = world();
  const topics = [{ grade: 5, chapter: "1", label: "" }, { grade: 5, chapter: "2", section: "2.1", label: "" }];
  const duel = await w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings: { mastery: { topics, goalPercent: 50 } } });
  const m = duel.duel.settings.mastery!;
  assert.deepEqual(m.topics!.map((t) => t.label), ["Kapitel 1: Zahlen", "Abschnitt 2.1: Anteile"]);
  assert.equal(m.topicsLabel, "Kapitel 1 komplett · 2.1");
  assert.equal(m.topic.label, "Kapitel 1: Zahlen", "erster Eintrag für ältere Oberflächen");
  // Vereinigung: a, b (Kapitel 1) und c (Abschnitt 2.1), nicht d (2.2). a2 lernt a und c: 2 von 3 offenen
  makeSureAt(w, "a2", "a", later(5)); makeSureAt(w, "a2", "c", later(6)); makeSureAt(w, "a2", "d", later(7));
  makeSureAt(w, "a1", "a", later(5)); makeSureAt(w, "a1", "b", later(5)); makeSureAt(w, "a1", "c", later(5));
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.equal(s.values[w.k.a], Math.round((100 * (2 / 3 + 1)) / 2), "Mittel aus 67 % und 100 %");
  // Prüfungen: leere Liste = kein Thema (Fehler bei mastery), gemischte Bücher, zu viele, doppelte fallen weg
  const post = (settings: object) => w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.b], settings });
  assert.equal((await post({ mastery: { topics: [] } })).status, 400);
  assert.equal((await post({ mastery: { topics: Array.from({ length: 31 }, () => ({ grade: 5, chapter: "1" })) } })).status, 400);
  assert.equal((await post({ mastery: { topics: [{ grade: 5, chapter: "1" }, { grade: 6, chapter: "1" }] } })).status, 400, "verschiedene Jahrgänge");
  const dup = (await (await post({ mastery: { topics: [{ grade: 5, chapter: "1" }, { grade: 5, chapter: "1" }] } })).json()) as DuelStanding;
  assert.equal(dup.duel.settings.mastery!.topics!.length, 1);
  // Jahrgang aller Einträge gegen alle Klassen
  const grade = await w.call("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: [w.k.c], settings: { mastery: { topics } } });
  assert.equal(grade.status, 400);
  // altes Einzel-topic in gespeicherten Daten: liest sich als Liste mit einem Eintrag
  const old = await mastery(w, [w.k.b]);
  run(w.db, "UPDATE duels SET settings_json = ? WHERE id = ?", JSON.stringify({ mastery: { topic: { grade: 5, chapter: "1", label: "Kapitel 1: Zahlen" }, goalPercent: 80 } }), old.duel.id);
  const read = await w.json<DuelStanding>("t", `/api/duels/${old.duel.id}`);
  assert.deepEqual(read.duel.settings.mastery!.topics!.map((t) => t.chapter), ["1"]);
  assert.equal(read.duel.settings.mastery!.topicsLabel, "Kapitel 1: Zahlen");
});

test("Wer übt mehr mit Themenliste: nur Aufgaben aus der Vereinigung zählen", async () => {
  const w = world();
  const settings = { practice: { fromHour: 0, toHour: 24, capPerBlock: 10, topics: [{ grade: 5, chapter: "2", section: "2.1" }, { grade: 5, chapter: "2", section: "2.2" }] } };
  const duel = await practice(w, [w.k.b], { settings });
  assert.equal(duel.duel.settings.practice!.topicsLabel, "2.1, 2.2");
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  round(w, "a1", later(5), [ok(2)], "c"); round(w, "a1", later(6), [ok(2)], "d"); round(w, "a1", later(7), [ok(3)], "a");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`)).values[w.k.a], 2, "4 Punkte durch 2 Kinder, Übung a zählt nicht");
});
