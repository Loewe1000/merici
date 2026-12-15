// Klasse gegen Klasse (packages/kern/server/challenge/duels.ts, packages/kern/docs/CHALLENGES.md) – npx tsx --test server/tests/duels.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db, type UserRow } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { DuelClassOption, DuelStanding, StudentDuelView } from "@schule/kern/src/shared/duel-types.ts";
import { berlinDay } from "@schule/kern/server/weekgoal.ts";
import { duelsAfterRound, duelStanding, studentDuels } from "@schule/kern/server/challenge/duels.ts";
import { configureCache } from "@schule/kern/server/cache.ts";
import { beforeLeavingClass } from "@schule/kern/server/challenge/leave.ts";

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

function world(file = ":memory:") {
  const db = openDatabase(file);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["ada.admin"] as readonly string[] }, secret: "s", catalog });
  const g = (id: number, name: string) => ({ [String(id)]: { id, uuid: `u${id}`, act: `klasse.${name}`, name: `Klasse ${name}` } });
  const g5a = g(1, "5a"), g5b = g(2, "5b"), g6a = g(3, "6a");
  const mk = (sub: string, name: string, teacher: boolean, groups: object, account?: string) => provisionUser(db, { sub, name, ...(account ? { preferred_username: account } : {}), ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lena Lehrer", true, { ...g5a, ...g5b }), t2: mk("t2", "Tom Zweit", true, g6a), other: mk("o", "Olga Andere", true, {}), adm: mk("adm", "Ada Admin", true, {}, "ada.admin"),
    a1: mk("a1", "Anna Eins", false, g5a), a2: mk("a2", "Ben Zwei", false, g5a),
    b1: mk("b1", "Cem Drei", false, g5b), b2: mk("b2", "Dora Vier", false, g5b), b3: mk("b3", "Emil Fünf", false, g5b), b4: mk("b4", "Fine Sechs", false, g5b),
    c1: mk("c1", "Gero Sieben", false, g6a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  // alle Kinder sind „schon lange“ in der Klasse (Beitritt zählt ab dem Tag von memberships.created_at)
  run(db, "UPDATE memberships SET created_at = '2000-01-01T00:00:00.000Z'");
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
  // Eine Runde in der Vergangenheit gibt es im Betrieb nie nachträglich: der Test setzt bereits festgeschriebene Tage zurück
  if (berlinDay(at) < today()) run(w.db, "UPDATE duels SET frozen_json = NULL");
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 1, 1, ?, 0, ?, ?)", w.ids[kid], blockId, items.length, at, JSON.stringify(items));
}
/** Übung „sicher“ machen: 10 Aufgaben der mittleren Stufe im 1. Versuch */
const makeSure = (w: World, kid: keyof World["ids"], blockId: string) => round(w, kid, new Date().toISOString(), Array.from({ length: 10 }, () => ok(2)), blockId);

const practice = (w: World, opponents: string[], extra: object = {}) =>
  w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: opponents, settings: {}, ...extra });
const mastery = (w: World, opponents: string[], goalPercent = 80, extra: object = {}) =>
  w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "mastery", classId: w.k.a, opponentIds: opponents, settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" }, goalPercent } }, ...extra });
/** Startzeitpunkt (Zeitpunkt der letzten Zustimmung) verschieben */
const startAt = (w: World, duelId: string, at: string) => {
  run(w.db, "UPDATE duel_classes SET accepted_at = ? WHERE duel_id = ? AND accepted_at IS NOT NULL", at, duelId);
  run(w.db, "UPDATE duels SET frozen_json = NULL WHERE id = ?", duelId);   // der Test verschiebt den Start rückwirkend: festgeschriebene Tage verwerfen
};

test("Klassenliste: alle Klassen mit Lehrkraft, Jahrgang, eigene markiert; nur Lehrkräfte", async () => {
  const w = world();
  const list = await w.json<DuelClassOption[]>("t", "/api/duels/classes");
  assert.deepEqual(list.map((c) => [c.name, c.grade, c.teacher, c.own]), [["5a", 5, "L. Lehrer", true], ["5b", 5, "L. Lehrer", true], ["6a", 6, "T. Zweit", false]]);
  assert.equal((await w.call("a1", "/api/duels/classes")).status, 403);
  assert.equal((await w.call("a1", "/api/duels")).status, 403);
  assert.equal((await w.call("t", "/api/my-duels")).status, 403);
});

test("Einladen: eigene Klasse sofort, fremde muss zustimmen; Start ab zwei Zusagen, offene Klassen steigen später ein; Prüfungen", async () => {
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
  assert.deepEqual(own.duel.settings, { practice: { fromHour: 7, toHour: 20, capPerBlock: 10, capPerKidDay: 30, weightSteps: true } }, "neue Duelle: Standard-Höchstmenge 30 Punkte, Mehr Schritte mehr Punkte an");

  // mit fremder Klasse: zwei eigene Klassen haben zugesagt → läuft schon, 6a steht als „eingeladen“ daneben
  const inv = await practice(w, [w.k.b, w.k.c]);
  assert.equal(inv.duel.state, "running");
  assert.deepEqual(inv.duel.classes.map((c) => c.name), ["5a", "5b"], "6a zählt erst nach der Zustimmung");
  const six = inv.duel.invited!.find((c) => c.name === "6a")!;
  assert.equal(six.acceptedAt, null);
  assert.equal(six.teacher, "T. Zweit");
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
  assert.deepEqual(accepted.duel.classes.map((c) => c.name), ["5a", "5b", "6a"], "6a steigt mit der Zustimmung ein");
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c })).status, 409);
  assert.equal(accepted.duel.classes.every((c) => c.acceptedAt !== null), true);
  // eingeladene Lehrkraft darf weder beenden noch löschen
  assert.equal((await w.call("t2", `/api/duels/${id}/end`, "POST")).status, 403);
  assert.equal((await w.call("t2", `/api/duels/${id}`, "DELETE")).status, 403);
});

test("Liste nach Klasse (?classId=, Karte „Challenge läuft“ im Überblick): nur Duelle mit dieser Klasse, nur mit Einsicht", async () => {
  const w = world();
  const own = await practice(w, [w.k.b]);
  const inv = await practice(w, [w.k.c]);
  const ids = (list: DuelStanding[]) => list.map((item) => item.duel.id).sort();
  assert.deepEqual(ids(await w.json<DuelStanding[]>("t", `/api/duels?classId=${w.k.a}`)), [own.duel.id, inv.duel.id].sort());
  assert.deepEqual(ids(await w.json<DuelStanding[]>("t", `/api/duels?classId=${w.k.b}`)), [own.duel.id]);
  assert.deepEqual(ids(await w.json<DuelStanding[]>("t2", `/api/duels?classId=${w.k.c}`)), [inv.duel.id], "eingeladene Klasse sieht die Einladung");
  assert.equal((await w.call("t", `/api/duels?classId=${w.k.c}`)).status, 404, "keine Einsicht in 6a");
  assert.equal((await w.call("other", `/api/duels?classId=${w.k.a}`)).status, 404);
  // abgelehnt: die Klasse nimmt nicht mehr teil
  await w.json<DuelStanding>("t2", `/api/duels/${inv.duel.id}/decline`, "POST", { classId: w.k.c });
  assert.deepEqual(await w.json<DuelStanding[]>("t2", `/api/duels?classId=${w.k.c}`), []);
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

  // gezählt wird ab dem Beginn, auch vor der letzten Zustimmung
  startAt(w, id, berlinAt(d, 9, 30));
  const late = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(late.values[w.k.a], 4, "die Runde um 9:00 vor der letzten Zustimmung zählt mit");
  startAt(w, id, berlinAt(addDays(d, -2), 6));

  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.equal(ended.duel.state, "ended");
  assert.deepEqual(ended.winner, { classId: w.k.a, at: null });
  // Gleichstand: kein Sieger
  const tie = await practice(w, [w.k.b], { startsOn: addDays(d, 3), endsOn: addDays(d, 4) });   // beginnt nach allen Testrunden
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
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "49");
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

test("Austritt und Beitritt am selben Tag: Wer geht, fällt heraus, wer kommt, zählt ab heute mit; Sieger steht nach dem Ende fest", async () => {
  const w = world();
  const settings = { practice: { fromHour: 0, toHour: 24, capPerBlock: 10 } };
  const duel = await practice(w, [w.k.b], { settings });
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  assert.deepEqual(duel.duel.classes.map((c) => c.kids), [2, 4]);
  round(w, "a1", later(5), [ok(3), ok(3)]);
  // a2 verlässt die Klasse, c1 kommt heute neu dazu und übt viel: c1 zählt ab heute mit, Nenner bleibt 2 (a1 und c1)
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a2, w.k.a);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k.a, w.ids.c1, new Date().toISOString());
  round(w, "c1", later(6), [ok(3), ok(3), ok(3), ok(3)]);
  const s = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`);
  assert.deepEqual(s.duel.classes.map((c) => c.kids), [2, 4], "a1 und c1");
  assert.equal(s.values[w.k.a], 9, "(6 + 12) Punkte durch 2 Kinder des Tages");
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

const FULL_DAY = { practice: { fromHour: 0, toHour: 24, capPerBlock: 10 } };
const join = (w: World, kid: keyof World["ids"], classId: string, at: string) =>
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", classId, w.ids[kid], at);

test("Wer übt mehr: Wert = Summe über die Tage von (Punkte der Klasse durch die Kinder des Tages), Verlauf ebenso; Austritt und Beitritt", async () => {
  const w = world();
  const d = today();
  const yesterday = addDays(d, -1);
  const duel = await practice(w, [w.k.b], { settings: FULL_DAY, startsOn: yesterday, endsOn: addDays(d, 2) });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(yesterday, 6));
  // gestern: a1 und a2 je 3 Punkte → 6 / 2 Kinder = 3
  round(w, "a1", berlinAt(yesterday, 10), [ok(3)]);
  round(w, "a2", berlinAt(yesterday, 10), [ok(3)]);
  // c1 kommt heute dazu: seine Runde von gestern zählt nicht, die von heute ab dem Beitrittstag (auch vor der Uhrzeit des Beitritts)
  join(w, "c1", w.k.a, berlinAt(d, 8));
  round(w, "c1", berlinAt(yesterday, 11), [ok(3)]);
  round(w, "c1", berlinAt(d, 7), [ok(3), ok(3)]);
  round(w, "a1", berlinAt(d, 9), [ok(3)], "b");
  // heute: (3 + 6) Punkte durch 3 Kinder (a1, a2, c1) = 3
  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual(s.days!.map((x) => x.values[w.k.a]), [3, 6], "Verlauf: gestern 3, heute 3 dazu");
  assert.equal(s.values[w.k.a], 6);
  assert.equal(s.duel.classes.find((c) => c.classId === w.k.a)!.kids, 3);
  assert.equal(s.values[w.k.b], 0);

  // a2 verlässt die Klasse (über den Aufruf vor dem Löschen): gestern bleibt (6 / 2), heute zählen a1 und c1: 9 / 2 = 4,5
  beforeLeavingClass(w.db, w.k.a, w.ids.a2);
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a2, w.k.a);
  const after = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual(after.days!.map((x) => x.values[w.k.a]), [3, 7.5]);
  assert.equal(after.values[w.k.a], 7.5);
  assert.equal(after.duel.classes.find((c) => c.classId === w.k.a)!.kids, 2);
  // die Kinderansicht zeigt dieselben Klassenwerte, der Zählstand gilt nur für Mitglieder
  assert.deepEqual((await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!.standing.values, after.values);
  assert.deepEqual(await w.json<StudentDuelView[]>("a2", "/api/my-duels"), [], "ausgetreten: nichts mehr");

  // Ende: Endstand und Sieger bleiben, auch wenn danach noch jemand die Klasse verlässt
  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.equal(ended.winner!.classId, w.k.a);
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a1, w.k.a);
  const still = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual(still.values, ended.values);
  assert.deepEqual(still.days, ended.days);
});

test("Wer übt mehr: ältere Duelle mit kids_json zählen ihre Kinder weiter ab dem Beginn", async () => {
  const w = world();
  const d = today();
  const duel = await practice(w, [w.k.b], { settings: FULL_DAY, startsOn: addDays(d, -1), endsOn: addDays(d, 1) });
  startAt(w, duel.duel.id, berlinAt(addDays(d, -1), 6));
  // a1 ist erst „seit heute“ in der Klasse, stand aber beim Start in der festgehaltenen Liste
  run(w.db, "UPDATE memberships SET created_at = ? WHERE user_id = ?", berlinAt(d, 5), w.ids.a1);
  run(w.db, "UPDATE duel_classes SET kids_json = ? WHERE duel_id = ? AND class_id = ?", JSON.stringify([w.ids.a1, w.ids.a2]), duel.duel.id, w.k.a);
  round(w, "a1", berlinAt(addDays(d, -1), 10), [ok(3), ok(3)]);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`)).values[w.k.a], 3, "6 Punkte durch 2 Kinder");
  run(w.db, "UPDATE duel_classes SET kids_json = NULL WHERE duel_id = ?", duel.duel.id);
  startAt(w, duel.duel.id, berlinAt(addDays(d, -1), 6));
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`)).values[w.k.a], 0, "ohne Liste zählt der Beitrittstag");
});

test("zuerst sicher: Neue bekommen beim ersten Erscheinen ihren Ausgangsstand, wer geht, fällt aus dem Mittel", async () => {
  const w = world();
  makeSure(w, "c1", "a"); makeSure(w, "c1", "b");   // c1 kann schon alles, bevor es in die 5a kommt
  const duel = await mastery(w, [w.k.b], 99);
  const id = duel.duel.id;
  makeSure(w, "a1", "a");   // a1: 1 von 2 offenen, a2: 0 → 25 %
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).values[w.k.a], 25);
  join(w, "c1", w.k.a, new Date().toISOString());
  const withNew = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(withNew.values[w.k.a], 25, "c1 hatte schon alles, bei ihm ist nichts mehr zu gewinnen");
  const base = JSON.parse(get<{ b: string }>(w.db, "SELECT baseline_json AS b FROM duel_classes WHERE duel_id = ? AND class_id = ?", id, w.k.a)!.b) as Record<string, string[]>;
  assert.deepEqual(base[w.ids.c1]!.sort(), ["a", "b"], "Ausgangsstand von c1 festgehalten");
  // ein weiteres neues Kind (b1 aus der 5b kann nichts) kommt dazu und lernt: nur sein Zuwachs zählt
  join(w, "b1", w.k.a, new Date().toISOString());
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).values[w.k.a], 17, "(50 + 0 + 0) / 3 gerundet, b1 startet bei 0");
  makeSure(w, "b1", "b");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).values[w.k.a], 33, "(50 + 0 + 50) / 3");
  // a2 verlässt die Klasse: nur noch a1 (50), b1 (50)
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a2, w.k.a);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).values[w.k.a], 50);
});

test("Duell bearbeiten: vor der Zustimmung alles (nur die einladende Lehrkraft), danach nur Ende und Zeitfenster; andere Lehrkräfte sehen den Hinweis", async () => {
  const w = world();
  const d = today();
  // 6a gehört einer anderen Lehrkraft: das Duell wartet auf ihre Zustimmung
  const invited = await practice(w, [w.k.c]);
  const id = invited.duel.id;
  assert.equal(invited.duel.state, "invited");
  assert.equal(invited.duel.edited, undefined);
  assert.equal((await w.call("t2", `/api/duels/${id}`, "PATCH", { title: "Fremd" })).status, 403, "nur die Ersteller:in");
  const changed = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", {
    title: "Neuer Titel", settings: { practice: { unit: "tasks", fromHour: 8, toHour: 18 } }, startsOn: addDays(d, 1), endsOn: addDays(d, 5),
  });
  assert.equal(changed.duel.title, "Neuer Titel");
  assert.deepEqual([changed.duel.settings.practice!.unit, changed.duel.settings.practice!.fromHour, changed.duel.settings.practice!.toHour], ["tasks", 8, 18]);
  assert.deepEqual([changed.duel.startsOn, changed.duel.endsOn], [addDays(d, 1), addDays(d, 5)]);
  assert.ok(changed.duel.edited!.at && changed.duel.edited!.by.includes("Lehrer"));
  const seen = await w.json<DuelStanding>("t2", `/api/duels/${id}`);
  assert.equal(seen.duel.edited!.by, changed.duel.edited!.by, "die andere Lehrkraft sieht, wer geändert hat");
  const mastery5 = { kind: "mastery", settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" }, goalPercent: 60 } } };
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", mastery5)).status, 400, "5a und 6a: Thema passt nicht zu beiden Jahrgängen");
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { kind: "mastery", settings: { mastery: { topic: { grade: 5, chapter: "1", label: "" }, goalPercent: 0 } } })).status, 400);
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { endsOn: addDays(d, 0) })).status, 400, "Ende vor Beginn");

  // läuft (gleiche Lehrkraft): nur Ende und Zeitfenster
  const running = await practice(w, [w.k.b]);
  const rid = running.duel.id;
  assert.equal(running.duel.state, "running");
  const patch = (body: object) => w.call("t", `/api/duels/${rid}`, "PATCH", body);
  for (const locked of [{ title: "x" }, { kind: "mastery" }, { startsOn: d }, { settings: { practice: { unit: "tasks" } } }, { settings: { practice: { capPerBlock: 2 } } }]) {
    const res = await patch(locked);
    assert.equal(res.status, 409, JSON.stringify(locked));
    assert.match(((await res.json()) as { error: string }).error, /nur das Ende und das Zeitfenster/);
  }
  assert.equal((await patch({ endsOn: addDays(d, -1) })).status, 400, "Ende nicht vor heute");
  assert.equal((await patch({ settings: { practice: { fromHour: 20, toHour: 8 } } })).status, 400);
  const done = await w.json<DuelStanding>("t", `/api/duels/${rid}`, "PATCH", { endsOn: addDays(d, 9), settings: { practice: { fromHour: 6, toHour: 22 } } });
  assert.equal(done.duel.endsOn, addDays(d, 9));
  assert.deepEqual([done.duel.settings.practice!.fromHour, done.duel.settings.practice!.toHour], [6, 22]);
  assert.equal(done.duel.settings.practice!.capPerBlock, 10, "Rest bleibt");
  assert.equal(done.duel.title, running.duel.title);
  assert.equal((await w.json<DuelStanding>("t2", `/api/duels/${id}`)).duel.edited!.by.length > 0, true);
  await w.call("t", `/api/duels/${rid}/end`, "POST");
  assert.equal((await patch({ endsOn: addDays(d, 10) })).status, 409, "beendet");
});

test("Duell bearbeiten wirkt ab heute: abgeschlossene Tage behalten das alte Zeitfenster", async () => {
  const w = world();
  const d = today();
  const yesterday = addDays(d, -1);
  const duel = await practice(w, [w.k.b], { startsOn: yesterday, endsOn: addDays(d, 2) });
  startAt(w, duel.duel.id, berlinAt(yesterday, 6));
  round(w, "a1", berlinAt(yesterday, 22), [ok(3), ok(3)]);   // gestern außerhalb des Fensters 7 bis 20
  round(w, "a1", berlinAt(d, 22), [ok(3), ok(3)]);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`)).values[w.k.a], 0);
  const done = await w.json<DuelStanding>("t", `/api/duels/${duel.duel.id}`, "PATCH", { settings: { practice: { fromHour: 7, toHour: 24 } } });
  assert.deepEqual(done.days!.map((x) => x.values[w.k.a]), [0, 3], "gestern bleibt 0, heute zählt das neue Fenster (6 Punkte durch 2 Kinder)");
  assert.equal(done.values[w.k.a], 3);
});

test("Wer übt mehr: Festschreiben schlägt fehl. Anzeige (my-duels, home-cards, Lehrkraft) geht weiter, Bearbeiten bricht ab", async () => {
  const w = world();
  const d = today();
  const yesterday = addDays(d, -1);
  const duel = await practice(w, [w.k.b], { settings: FULL_DAY, startsOn: yesterday, endsOn: addDays(d, 2) });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(yesterday, 6));
  round(w, "a1", berlinAt(yesterday, 10), [ok(3)]);
  const settingsBefore = get<{ s: string }>(w.db, "SELECT settings_json AS s FROM duels WHERE id = ?", id)!.s;
  run(w.db, "CREATE TRIGGER kein_festschreiben BEFORE UPDATE OF frozen_json ON duels BEGIN SELECT RAISE(ABORT, 'gesperrt'); END");
  const original = console.error;
  console.error = () => {};
  try {
    const mine = await w.json<StudentDuelView[]>("a1", "/api/my-duels");
    assert.deepEqual(mine.map((v) => v.standing.duel.id), [id], "Kind sieht das Duell");
    assert.equal(mine[0]!.standing.days![0]!.values[w.k.a], 1.5, "berechneter Stand (3 Punkte durch 2 Kinder)");
    const home = await w.json<{ duels: StudentDuelView[] }>("a1", "/api/home-cards");
    assert.deepEqual(home.duels.map((v) => v.standing.duel.id), [id], "Startseite zeigt das Duell");
    assert.equal((await w.call("t", `/api/duels/${id}`)).status, 200);
    const res = await w.call("t", `/api/duels/${id}`, "PATCH", { settings: { practice: { fromHour: 7, toHour: 20 } } });
    assert.ok(res.status >= 500, "Bearbeiten bricht ab");
  } finally { console.error = original; }
  assert.equal(get<{ s: string }>(w.db, "SELECT settings_json AS s FROM duels WHERE id = ?", id)!.s, settingsBefore, "Regeln unverändert");
  assert.equal(get<{ f: string | null }>(w.db, "SELECT frozen_json AS f FROM duels WHERE id = ?", id)!.f, null, "nichts festgeschrieben");
});

// --- Klassen nachträglich hinzufügen und entfernen ---------------------------------------------------------------------------

/** zusätzliche Klasse (Quelle manual) mit Besitzerin und Kindern, die „schon lange“ dabei sind */
function extraClass(w: World, name: string, owner: keyof World["ids"], kids: (keyof World["ids"])[] = [], grade = 5): string {
  const id = crypto.randomUUID();
  run(w.db, "INSERT INTO classes (id, name, grade, source, created_at, owner_id) VALUES (?, ?, ?, 'manual', ?, ?)", id, `Klasse ${name}`, grade, new Date().toISOString(), w.ids[owner]);
  for (const kid of kids) join(w, kid, id, "2000-01-01T00:00:00.000Z");
  return id;
}
const frozenDays = (w: World, duelId: string) => (JSON.parse(get<{ f: string }>(w.db, "SELECT frozen_json AS f FROM duels WHERE id = ?", duelId)!.f) as { days: Record<string, Record<string, number>> }).days;

test("Klassen hinzufügen (Wer übt mehr): eigene sofort, fremde nach Zustimmung; zählt rückwirkend ab Beginn, andere Klassen und festgeschriebene Tage bleiben", async () => {
  const w = world();
  const d = today();
  const yesterday = addDays(d, -1);
  const own = extraClass(w, "5c", "t", ["b1"]);
  const duel = await practice(w, [w.k.b], { settings: FULL_DAY, startsOn: yesterday, endsOn: addDays(d, 2) });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(yesterday, 6));
  // alle Runden vorab (round() setzt festgeschriebene Tage für Vergangenes zurück)
  round(w, "a1", berlinAt(yesterday, 10), [ok(3)]); round(w, "a2", berlinAt(yesterday, 10), [ok(3), ok(3)]);   // 5a gestern: 9 / 2 = 4,5
  round(w, "b1", berlinAt(yesterday, 10), [ok(3), ok(3)]);                                                    // 5b gestern: 6 / 4 = 1,5; 5c gestern: 6 / 1 = 6
  round(w, "c1", berlinAt(yesterday, 11), [ok(3), ok(3), ok(3)]); round(w, "c1", berlinAt(d, 7), [ok(3)]);   // 6a gestern 9, heute 3
  const before = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual(before.days!.map((x) => [x.values[w.k.a], x.values[w.k.b]]), [[4.5, 1.5], [4.5, 1.5]]);
  const frozenBefore = frozenDays(w, id)[yesterday]!;
  assert.deepEqual(frozenBefore, { [w.k.a]: 4.5, [w.k.b]: 1.5 });

  // eigene Klasse: sofort dabei, zählt rückwirkend ab Beginn; die anderen Werte ändern sich nicht
  const withOwn = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [own] });
  assert.equal(withOwn.duel.state, "running");
  assert.deepEqual(withOwn.duel.classes.map((c) => c.name), ["5a", "5b", "5c"]);
  assert.notEqual(withOwn.duel.classes[2]!.acceptedAt, null);
  assert.equal(withOwn.duel.invited, undefined);
  assert.equal(withOwn.values[own], 6);
  assert.deepEqual(withOwn.days!.map((x) => x.values[own]), [6, 6]);
  assert.equal(withOwn.values[w.k.a], before.values[w.k.a]);
  assert.equal(withOwn.values[w.k.b], before.values[w.k.b]);
  assert.deepEqual(frozenDays(w, id)[yesterday], { ...frozenBefore, [own]: 6 }, "festgeschriebener Tag: neue Klasse ergänzt, andere unverändert");

  // fremde Klasse: erscheint als eingeladen, das Duell läuft für die übrigen weiter
  const withInvite = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.c] });
  assert.equal(withInvite.duel.state, "running");
  assert.deepEqual(withInvite.duel.classes.map((c) => c.name), ["5a", "5b", "5c"], "nicht im Ranking");
  assert.deepEqual(withInvite.duel.invited!.map((c) => [c.name, c.teacher, c.acceptedAt]), [["6a", "T. Zweit", null]]);
  assert.equal(w.k.c in withInvite.values, false);
  assert.equal(withInvite.days![0]!.values[w.k.c], undefined);
  assert.deepEqual(withInvite.values, withOwn.values);
  assert.deepEqual(await w.json<StudentDuelView[]>("c1", "/api/my-duels"), [], "die Kinder der eingeladenen Klasse sehen noch nichts");
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!.standing.duel.invited?.length, 1);
  // andere Lehrkräfte: Hinweis und Einladung
  const seen = await w.json<DuelStanding>("t2", `/api/duels/${id}`);
  assert.ok(seen.duel.edited!.by.includes("Lehrer"));
  assert.equal((await w.json<DuelStanding[]>("t2", "/api/duels"))[0]!.duel.id, id, "Einladung steht oben");
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.a })).status, 404, "über eine fremde Klasse darf t2 nicht entscheiden");

  // Zustimmung: zählt rückwirkend ab Beginn des Duells (gestern 9, heute 3), der Start verschiebt sich nicht
  const accepted = await w.json<DuelStanding>("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c });
  assert.equal(accepted.duel.invited, undefined);
  assert.deepEqual(accepted.duel.classes.map((c) => c.name), ["5a", "5b", "5c", "6a"]);
  assert.equal(accepted.values[w.k.c], 12);
  assert.deepEqual(accepted.days!.map((x) => x.values[w.k.c]), [9, 12]);
  assert.equal(accepted.values[w.k.a], before.values[w.k.a], "Runden von gestern vor der Zustimmung zählen weiter");
  assert.equal(accepted.values[w.k.b], before.values[w.k.b]);
  assert.deepEqual(frozenDays(w, id)[yesterday], { ...frozenBefore, [own]: 6, [w.k.c]: 9 });
  assert.equal((await w.json<StudentDuelView[]>("c1", "/api/my-duels"))[0]!.standing.values[w.k.c], 12, "jetzt sehen es auch die Kinder der neuen Klasse");
});

test("Klassen hinzufügen (zuerst sicher): Ausgangsstand zum Zeitpunkt der Zustimmung, ein feststehender Sieger bleibt; Jahrgang wird geprüft", async () => {
  const w = world();
  const own = extraClass(w, "5c", "t", ["c1"]);
  const foreign = extraClass(w, "5d", "t2", ["b2"]);
  makeSure(w, "c1", "a"); makeSure(w, "b2", "a");
  const duel = await mastery(w, [w.k.b], 40);
  const id = duel.duel.id;
  makeSure(w, "a1", "a"); makeSure(w, "a1", "b");   // 5a: (100 + 0) / 2 = 50 % → Sieger steht fest
  const first = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(first.winner!.classId, w.k.a);

  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.c] })).status, 400, "6a: Thema passt nicht zum Jahrgang");
  const withOwn = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [own] });
  const base = JSON.parse(get<{ b: string }>(w.db, "SELECT baseline_json AS b FROM duel_classes WHERE duel_id = ? AND class_id = ?", id, own)!.b) as Record<string, string[]>;
  assert.deepEqual(base[w.ids.c1], ["a"], "Stand beim Hinzufügen festgehalten");
  assert.equal(withOwn.values[own], 0);
  makeSure(w, "c1", "b");
  const grown = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(grown.values[own], 100, "nur der Zuwachs danach zählt");
  assert.equal(grown.winner!.classId, w.k.a, "der Sieger bleibt");

  // fremde Klasse: wartet; ihr Ausgangsstand entsteht erst bei der Zustimmung
  const pending = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [foreign] });
  assert.equal(pending.duel.invited![0]!.name, "5d");
  assert.equal(foreign in pending.values, false);
  assert.equal(get<{ b: string | null }>(w.db, "SELECT baseline_json AS b FROM duel_classes WHERE duel_id = ? AND class_id = ?", id, foreign)!.b, null);
  makeSure(w, "b2", "b");   // vor der Zustimmung: zählt nicht als Zuwachs
  const done = await w.json<DuelStanding>("t2", `/api/duels/${id}/accept`, "POST", { classId: foreign });
  const base2 = JSON.parse(get<{ b: string }>(w.db, "SELECT baseline_json AS b FROM duel_classes WHERE duel_id = ? AND class_id = ?", id, foreign)!.b) as Record<string, string[]>;
  assert.deepEqual(base2[w.ids.b2]!.sort(), ["a", "b"]);
  assert.equal(done.values[foreign], 0, "b2 hatte beim Zustimmen schon alles");
  assert.equal(done.winner!.classId, w.k.a);
});

test("Klassen hinzufügen: höchstens 4 Klassen, keine Doppelten, Klasse muss es geben", async () => {
  const w = world();
  const d1 = extraClass(w, "5c", "t"), d2 = extraClass(w, "5d", "t"), d3 = extraClass(w, "5e", "t");
  const duel = await practice(w, [w.k.b]);
  const id = duel.duel.id;
  const patch = (body: object) => w.call("t", `/api/duels/${id}`, "PATCH", body);
  assert.equal((await patch({ addClassIds: [w.k.b] })).status, 400, "schon dabei");
  assert.equal((await patch({ addClassIds: [w.k.a] })).status, 400, "schon dabei");
  assert.equal((await patch({ addClassIds: [d1, d1] })).status, 400, "doppelt");
  assert.equal((await patch({ addClassIds: ["nein"] })).status, 404);
  assert.equal((await patch({ addClassIds: "x" })).status, 400);
  assert.equal((await patch({ addClassIds: [d1, d2, d3] })).status, 400, "5 Klassen");
  assert.equal(all(w.db, d1).length, 0, "nichts hinzugefügt, wenn es nicht geht");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).duel.classes.length, 2);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [d1, d2] })).duel.classes.length, 4, "genau 4 geht");
  assert.equal((await patch({ addClassIds: [d3] })).status, 400);
  assert.equal((await patch({ addClassIds: [w.k.c] })).status, 400);
  // beim Anlegen gilt dieselbe Grenze: eigene Klasse plus 3
  assert.equal((await practice(w, [w.k.b, d1, d2])).duel.classes.length, 4);
  // eine fremde Klasse zählt auch als Platz, solange sie eingeladen ist; nach dem Entfernen ist er wieder frei
  const full = await practice(w, [w.k.b, w.k.c, d1]);
  assert.equal(full.duel.state, "running", "drei eigene Klassen dabei: läuft, 6a ist eingeladen");
  assert.equal((await w.call("t", `/api/duels/${full.duel.id}`, "PATCH", { addClassIds: [d2] })).status, 400);
  assert.equal((await w.call("t", `/api/duels/${full.duel.id}`, "PATCH", { removeClassIds: [w.k.c], addClassIds: [d2] })).status, 200);
});

function all(db: Db, classId: string) {
  return (db.prepare("SELECT * FROM duel_classes WHERE class_id = ?").all(classId) as unknown[]);
}

test("Klassen entfernen: nur ohne Zustimmung, mindestens zwei bleiben; Ablehnen einer nachträglichen Klasse lässt das Duell weiterlaufen", async () => {
  const w = world();
  const d = today();
  const invited = await practice(w, [w.k.c]);   // 5a (zugestimmt), 6a (wartet auf t2)
  const id = invited.duel.id;
  const patch = (body: object, who: keyof World["ids"] = "t") => w.call(who, `/api/duels/${id}`, "PATCH", body);
  assert.equal((await patch({ removeClassIds: [w.k.c] })).status, 400, "dann bliebe nur eine Klasse");
  assert.equal((await patch({ removeClassIds: [w.k.a] })).status, 409, "zugestimmt (die eigene Klasse)");
  assert.equal((await patch({ removeClassIds: ["nein"] })).status, 404);
  assert.equal((await patch({ addClassIds: [w.k.b] })).status, 200, "eigene Klasse sofort dabei");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).duel.state, "running", "zwei Zusagen: läuft, 6a steigt später ein");
  assert.equal((await patch({ removeClassIds: [w.k.b] })).status, 409, "5b hat (als eigene Klasse) schon zugestimmt");
  // die wartende Klasse lässt sich entfernen, das Duell läuft weiter
  const started = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { removeClassIds: [w.k.c] });
  assert.equal(started.duel.state, "running");
  assert.deepEqual(started.duel.classes.map((c) => c.name), ["5a", "5b"]);
  // laufend: fremde Klasse einladen, wieder entfernen, noch einmal einladen; Ablehnen entfernt sie aus der Liste
  const again = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.c] });
  assert.equal(again.duel.invited!.length, 1);
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { removeClassIds: [w.k.c] })).duel.invited, undefined);
  assert.equal((await w.call("t2", `/api/duels/${id}`)).status, 404, "entfernt: kein Zugriff mehr");
  await patch({ addClassIds: [w.k.c] });
  const declined = await w.json<DuelStanding>("t2", `/api/duels/${id}/decline`, "POST", { classId: w.k.c });
  assert.equal(declined.duel.state, "running");
  assert.equal(declined.duel.invited, undefined);
  assert.deepEqual(declined.duel.classes.map((c) => c.name), ["5a", "5b"]);
  // nach dem Ablehnen lässt sich dieselbe Klasse erneut einladen; nach der Zustimmung bleibt sie
  const third = await w.json<DuelStanding>("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.c] });
  assert.equal(third.duel.invited!.length, 1);
  await w.json<DuelStanding>("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c });
  assert.equal((await patch({ removeClassIds: [w.k.c] })).status, 409, "nach der Zustimmung bleibt die Klasse");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${id}`)).duel.endsOn, addDays(d, 6));
});

test("Klassen ändern: nur die einladende Lehrkraft, bei beendetem Duell gesperrt", async () => {
  const w = world();
  const extra = extraClass(w, "5c", "t");
  const duel = await practice(w, [w.k.c]);
  const id = duel.duel.id;
  await w.json<DuelStanding>("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c });
  assert.equal((await w.call("t2", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.b] })).status, 403, "beteiligte Lehrkraft darf nicht");
  assert.equal((await w.call("t2", `/api/duels/${id}`, "PATCH", { removeClassIds: [w.k.c] })).status, 403);
  assert.equal((await w.call("other", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.b] })).status, 404);
  assert.equal((await w.call("a1", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.b] })).status, 403);
  // laufend geht es, die übrigen Felder bleiben gesperrt
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.b], title: "x" })).status, 409);
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { addClassIds: [w.k.b] })).status, 200);
  await w.call("t", `/api/duels/${id}/end`, "POST");
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { addClassIds: [extra] })).status, 409, "beendet");
  assert.equal((await w.call("t", `/api/duels/${id}`, "PATCH", { removeClassIds: [extra] })).status, 409);
  // abgelehnt (nur eine Klasse übrig) ist ebenfalls gesperrt
  const lonely = await practice(w, [w.k.c]);
  await w.call("t2", `/api/duels/${lonely.duel.id}/decline`, "POST", { classId: w.k.c });
  assert.equal((await w.call("t", `/api/duels/${lonely.duel.id}`, "PATCH", { addClassIds: [w.k.b] })).status, 409);
});

/** Datenbank in einer Datei, die eine zweite Verbindung während `body` mit BEGIN IMMEDIATE sperrt (wie ein gleichzeitiger Schreiber) */
async function withLockedDb<W extends { db: Db }>(make: (file: string) => W, prepare: (w: W) => Promise<void>, body: (w: W) => Promise<void>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sperre-"));
  const w = make(path.join(dir, "db.sqlite"));
  const other = new DatabaseSync(path.join(dir, "db.sqlite"));
  const original = console.error;
  try {
    await prepare(w);
    w.db.exec("PRAGMA busy_timeout = 0");   // sonst wartet jeder Schreibversuch 5 s
    other.exec("BEGIN IMMEDIATE");
    console.error = () => {};
    await body(w);
  } finally {
    console.error = original;
    try { other.exec("ROLLBACK"); } catch { /* keine Sperre */ }
    other.close();
    w.db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("Datenbank gesperrt (anderer Schreiber): Startseite und my-duels liefern die Duelle, der Sieger wird berechnet statt gespeichert", async () => {
  let practiceId = "";
  let masteryId = "";
  await withLockedDb(world, async (w) => {
    const d = today();
    const yesterday = addDays(d, -1);
    const p = await practice(w, [w.k.b], { settings: FULL_DAY, startsOn: yesterday, endsOn: addDays(d, 2) });
    practiceId = p.duel.id;
    startAt(w, practiceId, berlinAt(yesterday, 6));
    round(w, "a1", berlinAt(yesterday, 10), [ok(3)]);   // gestern: wird beim Lesen festgeschrieben
    const m = await mastery(w, [w.k.b], 70);
    masteryId = m.duel.id;
    // 5a erreicht das Ziel ohne POST /api/results: der Sieger wird erst beim Anzeigen bemerkt (crown)
    makeSure(w, "a1", "a"); makeSure(w, "a1", "b"); makeSure(w, "a2", "a"); makeSure(w, "a2", "b");
    assert.equal(get<{ j: string | null }>(w.db, "SELECT winner_json AS j FROM duels WHERE id = ?", masteryId)!.j, null);
  }, async (w) => {
    const res = await w.call("a1", "/api/home-cards");
    assert.equal(res.status, 200);
    const home = await res.json() as { duels: StudentDuelView[] };
    assert.deepEqual(home.duels.map((v) => v.standing.duel.id).sort(), [practiceId, masteryId].sort(), "Startseite zeigt beide Duelle");
    const won = home.duels.find((v) => v.standing.duel.id === masteryId)!;
    assert.equal(won.standing.winner?.classId, w.k.a, "Sieger berechnet");
    const mine = await w.json<StudentDuelView[]>("a2", "/api/my-duels");
    assert.equal(mine.length, 2, "my-duels zeigt sie auch");
    assert.equal((await w.call("t", "/api/duels")).status, 200, "Liste der Lehrkraft");
    const detail = await w.call("t", `/api/duels/${practiceId}`);
    assert.equal(detail.status, 200, "Detailseite der Lehrkraft");
    assert.equal(((await detail.json()) as { duel: { id: string } }).duel.id, practiceId);
    assert.ok((await w.call("t", `/api/duels/${practiceId}/end`, "POST")).status >= 500, "Beenden bleibt streng und bricht ab");
  });
});

test("Admin entscheidet nicht für fremde Klassen: keine Klasse „sofort dabei“, Zustimmen nur durch die Lehrkraft der Klasse", async () => {
  const w = world();
  const options = await w.json<{ classId: string; own: boolean }[]>("adm", "/api/duels/classes");
  assert.ok(options.length >= 3);
  assert.equal(options.some((o) => o.own), false, "Admin-Recht macht keine Klasse zur eigenen");
  const duel = await practice(w, [w.k.c]);
  assert.equal(duel.duel.classes.find((c) => c.classId === w.k.c)?.acceptedAt, null);
  assert.equal((await w.call("adm", `/api/duels/${duel.duel.id}/accept`, "POST", { classId: w.k.c })).status, 403, "Admin darf nicht für 6a zustimmen");
  assert.equal((await w.call("t2", `/api/duels/${duel.duel.id}/accept`, "POST", { classId: w.k.c })).status, 200, "die Lehrkraft der 6a darf");
});

// ---------------------------------------------------------------------------
// Höchstmenge je Kind und Tag, nur aktive Kinder, geheime Phase

const userRow = (w: World, kid: keyof World["ids"]) => get<UserRow>(w.db, "SELECT * FROM users WHERE id = ?", w.ids[kid])!;
const kidView = (w: World, kid: keyof World["ids"], now: Date, duelId?: string) => studentDuels(w.db, catalog, userRow(w, kid), false, now).find((view) => !duelId || view.standing.duel.id === duelId)!;
const everyBlock = ["a", "b", "c", "d"];

test("Höchstmenge je Kind und Tag: neue Duelle 30 Punkte bzw. 12 Aufgaben, einstellbar, null = unbegrenzt; ältere ohne Feld bleiben unbegrenzt", async () => {
  const w = world();
  const mk = async (practiceSettings: object) => (await w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: { practice: practiceSettings } }));
  const body = async (res: Response) => (await res.json()) as DuelStanding;
  assert.equal((await body(await mk({}))).duel.settings.practice!.capPerKidDay, 30);
  assert.equal((await body(await mk({ unit: "tasks" }))).duel.settings.practice!.capPerKidDay, 12);
  assert.equal((await body(await mk({ capPerKidDay: 7 }))).duel.settings.practice!.capPerKidDay, 7);
  assert.equal((await body(await mk({ capPerKidDay: null }))).duel.settings.practice!.capPerKidDay, undefined, "null = ausdrücklich unbegrenzt");
  for (const bad of [0, -3, 1.5, 10_001, "5"]) assert.equal((await mk({ capPerKidDay: bad })).status, 400, String(bad));

  // gezählt wird mit der Höchstmenge: 4 Übungen mit je 10 Aufgaben zu 3 Punkten = 120, gedeckelt auf 5 (30 bei Standard)
  const fill = (kid: "a1" | "a2") => everyBlock.forEach((blockId, index) => round(w, kid, later(5 + index), Array.from({ length: 10 }, () => ok(3)), blockId));
  const capped = await body(await mk({ fromHour: 0, toHour: 24, capPerKidDay: 5 }));
  const standard = await body(await mk({ fromHour: 0, toHour: 24 }));
  const old = await body(await mk({ fromHour: 0, toHour: 24 }));
  run(w.db, "UPDATE duel_classes SET accepted_at = '2000-01-01T00:00:00.000Z'");
  run(w.db, "UPDATE duels SET settings_json = ? WHERE id = ?", JSON.stringify({ practice: { fromHour: 0, toHour: 24, capPerBlock: 10 } }), old.duel.id);   // Stand vor der Neuerung
  fill("a1");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${capped.duel.id}`)).values[w.k.a], 2.5, "5 Punkte durch 2 Kinder");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${standard.duel.id}`)).values[w.k.a], 15, "30 Punkte durch 2 Kinder");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${old.duel.id}`)).values[w.k.a], 60, "ohne Feld: unbegrenzt, 120 durch 2");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${old.duel.id}`)).duel.settings.practice!.capPerKidDay, undefined);

  // Kinder: „Heute noch X möglich“ (leftToday) nur mit Höchstmenge; ohne Feld keine Angabe
  const mine = await w.json<StudentDuelView[]>("a1", "/api/my-duels");
  const countOf = (id: string) => mine.find((view) => view.standing.duel.id === id)!.count!;
  assert.deepEqual([countOf(capped.duel.id).leftToday, countOf(capped.duel.id).dayCapReached], [0, true]);
  assert.deepEqual([countOf(standard.duel.id).leftToday, countOf(standard.duel.id).dayCapReached], [0, true]);
  assert.equal(countOf(old.duel.id).leftToday, undefined);
  const a2 = await w.json<StudentDuelView[]>("a2", "/api/my-duels");
  assert.equal(a2.find((view) => view.standing.duel.id === capped.duel.id)!.count!.leftToday, 5, "a2 hat heute noch nichts");

  // Bearbeiten vor der Zustimmung: ältere Duelle ohne Feld bleiben unbegrenzt, solange nichts gewählt wird
  const legacy = await w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.c], settings: {} });
  run(w.db, "UPDATE duels SET settings_json = ? WHERE id = ?", JSON.stringify({ practice: { fromHour: 7, toHour: 20, capPerBlock: 10 } }), legacy.duel.id);
  const edit = (settings: object) => w.json<DuelStanding>("t", `/api/duels/${legacy.duel.id}`, "PATCH", { settings });
  assert.equal((await edit({ practice: { unit: "tasks" } })).duel.settings.practice!.capPerKidDay, undefined);
  assert.equal((await edit({ practice: { capPerKidDay: 20 } })).duel.settings.practice!.capPerKidDay, 20);
  assert.equal((await edit({ practice: { capPerKidDay: null } })).duel.settings.practice!.capPerKidDay, undefined);
  // läuft: die Höchstmenge ist fest, mit Namen im Hinweis
  const res = await w.call("t", `/api/duels/${standard.duel.id}`, "PATCH", { settings: { practice: { capPerKidDay: 9 } } });
  assert.equal(res.status, 409);
  assert.match(((await res.json()) as { error: string }).error, /Höchstmenge je Kind und Tag/);
});

test("nur aktive Kinder: je Tag geteilt durch die Kinder dieses Tages, Tageswerte zusammengezählt, festgeschrieben, Anzeige der Zahl in DuelClass.active", async () => {
  const w = world();
  const d = today();
  const off = await practice(w, [w.k.b], { startsOn: addDays(d, -1), endsOn: addDays(d, 1) });
  const on = await practice(w, [w.k.b], { startsOn: addDays(d, -1), endsOn: addDays(d, 1), settings: { practice: { activeOnly: true } } });
  assert.equal(off.duel.settings.practice!.activeOnly, undefined, "Standard aus");
  assert.equal(on.duel.settings.practice!.activeOnly, true);
  assert.equal((await w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: { practice: { activeOnly: "ja" } } })).status, 400);
  for (const id of [off.duel.id, on.duel.id]) startAt(w, id, berlinAt(addDays(d, -1), 6));
  round(w, "a1", berlinAt(addDays(d, -1), 9), [ok(3), ok(3)]);   // 6 Punkte
  let s = await w.json<DuelStanding>("t", `/api/duels/${on.duel.id}`);
  assert.deepEqual([s.values[w.k.a], s.values[w.k.b]], [6, 0], "6 Punkte durch 1 aktives Kind; ohne Aktive 0");
  assert.deepEqual(s.duel.classes.map((c) => [c.name, c.kids, c.active]), [["5a", 2, 1], ["5b", 4, 0]], "kids = alle, active = mitmachende");
  const base = await w.json<DuelStanding>("t", `/api/duels/${off.duel.id}`);
  assert.equal(base.values[w.k.a], 3, "aus: 6 Punkte durch alle 2 Kinder");
  assert.equal(base.duel.classes[0]!.active, undefined, "aus: kein active");
  round(w, "a2", berlinAt(d, 10), [ok(3)]);   // 3 Punkte, zweites Kind wird aktiv (heute übt nur es)
  s = await w.json<DuelStanding>("t", `/api/duels/${on.duel.id}`);
  assert.equal(s.values[w.k.a], 9, "gestern 6 durch 1 Kind, heute 3 durch 1 Kind");
  assert.deepEqual(s.days!.map((x) => x.values[w.k.a]), [6, 9], "Verlauf steigt, auch wenn ein neues Kind einsteigt");
  assert.deepEqual(s.days!.map((x) => x.gains?.[w.k.a]), [6, 3]);
  assert.deepEqual(s.days!.map((x) => x.kids?.[w.k.a]), [1, 1]);
  assert.equal(s.duel.classes[0]!.active, 2);
  assert.equal(s.duel.classes[0]!.points, 9, "Punkte der Klasse insgesamt");
  // Kinder sehen dieselben Werte und die Zahl der Mitmachenden (nie wer)
  const view = (await w.json<StudentDuelView[]>("a1", "/api/my-duels")).find((v) => v.standing.duel.id === on.duel.id)!;
  assert.equal(view.standing.values[w.k.a], 9);
  assert.equal(view.standing.duel.classes[0]!.active, 2);
  // Beenden schreibt Punkte und Mitmachende je Tag fest: spätere Änderungen der Runden ändern den Endstand nicht
  const ended = await w.json<DuelStanding>("t", `/api/duels/${on.duel.id}/end`, "POST");
  assert.equal(ended.values[w.k.a], 9);
  assert.equal(ended.winner?.classId, w.k.a);
  run(w.db, "DELETE FROM results WHERE user_id = ?", w.ids.a2);
  const after = await w.json<DuelStanding>("t", `/api/duels/${on.duel.id}`);
  assert.equal(after.values[w.k.a], 9, "festgeschrieben");
  assert.equal(after.duel.classes[0]!.active, 2);
});

test("geheime Phase: Einstellungen prüfen, nur vor dem Start änderbar, Labels für gesperrte Felder", async () => {
  const w = world();
  const mk = (practiceSettings: object, opponents = [w.k.b]) => w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: opponents, settings: { practice: practiceSettings } });
  assert.equal((await mk({ secretFromHour: 7 })).status, 400, "nicht nach dem Beginn des Zeitfensters (7)");
  assert.equal((await mk({ secretFromHour: 21 })).status, 400, "nach dem Ende des Zeitfensters (20)");
  assert.equal((await mk({ secretFromHour: 18.5 })).status, 400);
  assert.equal((await mk({ secretFromHour: 18, revealHour: 13 })).status, 400, "Auflösung 0 bis 12");
  assert.equal((await mk({ secretFromHour: 18, revealHour: -1 })).status, 400);
  const plain = (await (await mk({})).json()) as DuelStanding;
  assert.equal(plain.duel.settings.practice!.secretFromHour, undefined, "Standard aus");
  const ok1 = (await (await mk({ secretFromHour: 18, revealHour: 9 })).json()) as DuelStanding;
  assert.deepEqual([ok1.duel.settings.practice!.secretFromHour, ok1.duel.settings.practice!.revealHour], [18, 9]);
  assert.equal(ok1.secret, undefined, "Phase läuft erst am letzten Abend");
  // ohne Beginn zählen revealHour allein nicht
  assert.equal(((await (await mk({ revealHour: 9 })).json()) as DuelStanding).duel.settings.practice!.revealHour, undefined);

  // läuft: Geheimphase, Höchstmenge und aktive Kinder sind fest (Label im Hinweis), das Zeitfenster muss zur Phase passen
  const patch = (body: object) => w.call("t", `/api/duels/${ok1.duel.id}`, "PATCH", body);
  for (const [settings, label] of [[{ secretFromHour: 17 }, /Geheime Phase/], [{ revealHour: 7 }, /Auflösung der geheimen Phase/], [{ activeOnly: true }, /Nur aktive Kinder zählen/], [{ capPerKidDay: 3 }, /Höchstmenge je Kind und Tag/]] as const) {
    const res = await patch({ settings: { practice: settings } });
    assert.equal(res.status, 409, JSON.stringify(settings));
    assert.match(((await res.json()) as { error: string }).error, label);
  }
  assert.equal((await patch({ settings: { practice: { fromHour: 8, toHour: 17 } } })).status, 400, "Zeitfenster endet vor dem Beginn der Phase");
  assert.equal((await patch({ settings: { practice: { fromHour: 18, toHour: 22 } } })).status, 400, "Phase beginnt nicht nach dem Fensterbeginn");
  assert.equal((await patch({ settings: { practice: { fromHour: 6, toHour: 22 } } })).status, 200);

  // vor der Zustimmung (invited): alles änderbar
  const waiting = (await (await mk({}, [w.k.c])).json()) as DuelStanding;
  assert.equal(waiting.duel.state, "invited");
  const changed = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { secretFromHour: 19, revealHour: 7, activeOnly: true, capPerKidDay: 20 } } });
  const got = changed.duel.settings.practice!;
  assert.deepEqual([got.secretFromHour, got.revealHour, got.activeOnly, got.capPerKidDay], [19, 7, true, 20]);
  const cleared = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { secretFromHour: null } } });
  assert.equal(cleared.duel.settings.practice!.secretFromHour, undefined);
  assert.equal(cleared.duel.settings.practice!.revealHour, undefined, "ohne Beginn keine Auflösung");
});

test("geheime Phase: Kinder sehen eingefrorene Werte ohne Sieger, Lehrkraft vollständig; Zeit, Zwischenspeicher, festgeschriebene Werte, Auflösung per Zeit", async () => {
  const w = world();
  configureCache(w.db, { enabled: true });
  const d = today();
  const duel = await practice(w, [w.k.b], { startsOn: addDays(d, -1), endsOn: d, settings: { practice: { fromHour: 7, toHour: 22, secretFromHour: 18 } } });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(addDays(d, -1), 6));
  round(w, "a1", berlinAt(addDays(d, -1), 9), [ok(3)]);       // 3 vor dem letzten Tag
  round(w, "a1", berlinAt(d, 10), [ok(3)]);                    // 3 am letzten Tag vor 18 Uhr
  round(w, "a1", berlinAt(d, 19), [ok(3), ok(3)]);             // 6 nach Beginn der Phase
  round(w, "b1", berlinAt(d, 20), [ok(3), ok(3), ok(3), ok(3)]);   // 12, ebenso verdeckt
  const kidsSee = (view: StudentDuelView) => [view.standing.values[w.k.a], view.standing.values[w.k.b]];

  // vor Beginn der Phase: alles sichtbar (hier schon mit allen Runden der Datenbank), keine Angabe
  const before = kidView(w, "a1", new Date(berlinAt(d, 17)));
  assert.equal(before.secret, undefined);
  assert.deepEqual(kidsSee(before), [6, 3], "(3+3+6) / 2 und 12 / 4");

  // am letzten Abend: Kinder bis 18 Uhr eingefroren, kein Sieger; Lehrkraft vollständig plus secret
  const night = new Date(berlinAt(d, 20));
  const frozen = kidView(w, "a1", night);
  assert.deepEqual(frozen.secret, { day: d, since: berlinAt(d, 18), revealAt: berlinAt(addDays(d, 1), 8) }, "revealHour Standard 8");
  assert.deepEqual(kidsSee(frozen), [3, 0], "(3+3) / 2; 5b hat vor 18 Uhr nichts");
  assert.equal(frozen.standing.winner, null);
  assert.equal(frozen.standing.secret, undefined);
  assert.deepEqual(frozen.standing.days!.map((x) => x.values[w.k.a]), [1.5, 3], "der letzte Tag bleibt auf dem Stand von 18 Uhr");
  assert.deepEqual(frozen.standing.days!.map((x) => x.values[w.k.b]), [0, 0]);
  const full = duelStanding(w.db, catalog, id, night)!;
  assert.deepEqual([full.values[w.k.a], full.values[w.k.b]], [12 / 2, 3], "Lehrkraft: (3+3+6) / 2 und 12 / 4");
  assert.deepEqual(full.secret, frozen.secret);

  // nach Mitternacht (Duell wird beendet): noch verdeckt, Sieger gespeichert, aber nicht für Kinder; festgeschriebene Werte verraten nichts
  const early = new Date(berlinAt(addDays(d, 1), 7));
  const ended = kidView(w, "a1", early);
  assert.equal(ended.standing.duel.state, "ended");
  assert.deepEqual(kidsSee(ended), [3, 0]);
  assert.equal(ended.standing.winner, null, "kein Sieger bis zur Auflösung");
  assert.equal(ended.secret?.day, d);
  const winnerRow = get<{ winner_json: string }>(w.db, "SELECT winner_json FROM duels WHERE id = ?", id)!;
  assert.deepEqual(JSON.parse(winnerRow.winner_json), { classId: w.k.a, at: null }, "gespeichert ist der volle Endstand: 5a mit 6 je Kind vor 5b mit 3");
  const teacherEarly = duelStanding(w.db, catalog, id, early)!;
  assert.equal(teacherEarly.winner?.classId, w.k.a);
  assert.deepEqual(teacherEarly.secret?.day, d);
  const text = JSON.stringify(ended);
  assert.equal(text.includes('"winner":{'), false, "kein Sieger in der Antwort");
  // Auflösung per Zeit: um 8 Uhr ist der Endstand da, der Zwischenspeicher gibt nichts Altes zurück
  const morning = kidView(w, "a1", new Date(berlinAt(addDays(d, 1), 8)));
  assert.equal(morning.secret, undefined);
  assert.deepEqual(kidsSee(morning), [6, 3]);
  assert.equal(morning.standing.winner?.classId, w.k.a);
  assert.deepEqual(morning.standing.days!.map((x) => x.values[w.k.a]), [1.5, 6]);
});

test("geheime Phase: Auflösen durch die einladende Lehrkraft (POST /reveal), Rechte wie Beenden; Kinder sehen danach den Endstand; Phase nur wenn nicht vorher von Hand beendet", async (t) => {
  const w = world();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  // die Phase beginnt frühestens um 1 Uhr; zwischen 0 und 1 Uhr läge sie für ein heutiges Duell noch in der Zukunft, ein gestriges wäre schon vorbei
  if (hour < 1) { t.skip("zwischen 0 und 1 Uhr nicht prüfbar"); return; }
  const day = today();
  const duel = await w.json<DuelStanding>("t", "/api/duels", "POST", {
    kind: "practice", classId: w.k.a, opponentIds: [w.k.b, w.k.c], startsOn: day, endsOn: day, settings: { practice: { fromHour: 0, toHour: 24, secretFromHour: 1, revealHour: 12 } },
  });
  const id = duel.duel.id;
  assert.equal(duel.duel.state, "running", "5a und 5b haben zugesagt");
  assert.equal((await w.call("t2", `/api/duels/${id}/accept`, "POST", { classId: w.k.c })).status, 200);
  startAt(w, id, berlinAt(day, 0, 5));
  round(w, "a1", berlinAt(day, 12), [ok(3), ok(3)]);   // nach Beginn der Phase: 6 Punkte, 3 je Kind
  const kids = async () => (await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!;
  const hidden = await kids();
  assert.equal(hidden.secret?.day, day);
  assert.equal(hidden.standing.values[w.k.a], 0, "nach 1 Uhr gezählt: für Kinder verdeckt");
  assert.equal(hidden.standing.winner, null);
  const teacher = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(teacher.values[w.k.a], 3, "Lehrkraft vollständig");
  assert.equal(teacher.secret?.day, day);
  assert.equal((await w.json<DuelStanding[]>("t2", "/api/duels"))[0]!.secret?.day, day, "auch die Lehrkraft einer beteiligten Klasse sieht vollständig");
  assert.equal((await w.json<DuelStanding[]>("t2", "/api/duels"))[0]!.values[w.k.a], 3);

  // Rechte wie Beenden
  assert.equal((await w.call("t2", `/api/duels/${id}/reveal`, "POST")).status, 403, "nur die einladende Lehrkraft");
  assert.equal((await w.call("other", `/api/duels/${id}/reveal`, "POST")).status, 404);
  assert.equal((await w.call("a1", `/api/duels/${id}/reveal`, "POST")).status, 403);
  assert.equal((await kids()).secret?.day, day, "nichts passiert");

  const revealed = await w.json<DuelStanding>("t", `/api/duels/${id}/reveal`, "POST");
  assert.equal(revealed.secret, undefined);
  assert.equal(revealed.values[w.k.a], 3);
  const open = await kids();
  assert.equal(open.secret, undefined);
  assert.equal(open.standing.values[w.k.a], 3, "Endstand für die Kinder");
  assert.equal((await w.call("t", `/api/duels/${id}/reveal`, "POST")).status, 200, "noch einmal: nichts passiert");
  assert.equal(get(w.db, "SELECT 1 AS x FROM meta WHERE key LIKE 'duel_reveal:%'") !== undefined, true);
  await w.call("t", `/api/duels/${id}`, "DELETE");
  assert.equal(get(w.db, "SELECT 1 AS x FROM meta WHERE key LIKE 'duel_reveal:%'"), undefined, "beim Löschen aufgeräumt");

  // Ohne Geheimphase (Mastery / nicht eingestellt) ist /reveal harmlos
  const plain = await practice(w, [w.k.b]);
  assert.equal((await w.call("t", `/api/duels/${plain.duel.id}/reveal`, "POST")).status, 200);

  // Von Hand vor dem Beginn der Phase beendet: keine Geheimphase mehr
  const early = await practice(w, [w.k.b], { startsOn: addDays(today(), -1), endsOn: today(), settings: { practice: { fromHour: 7, toHour: 22, secretFromHour: 18 } } });
  startAt(w, early.duel.id, berlinAt(addDays(today(), -1), 6));
  run(w.db, "UPDATE duels SET state = 'ended', ended_at = ? WHERE id = ?", berlinAt(today(), 14), early.duel.id);
  round(w, "a1", berlinAt(today(), 9), [ok(3)]);
  const manual = kidView(w, "a1", new Date(berlinAt(today(), 20)), early.duel.id);
  assert.equal(manual.secret, undefined);
  assert.equal(manual.standing.winner?.classId, w.k.a);
});

// ---------------------------------------------------------------------------
// Tageswertung (practice.dayWins)

test("Tageswertung: Einstellung (Standard aus, nur vor dem Start änderbar, Prüfung)", async () => {
  const w = world();
  const mk = (settings: object, opponents = [w.k.b]) => w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: opponents, settings: { practice: settings } });
  assert.equal((await mk({ dayWins: "ja" })).status, 400);
  const plain = (await (await mk({})).json()) as DuelStanding;
  assert.equal(plain.duel.settings.practice!.dayWins, undefined, "Standard aus");
  assert.equal(plain.dayWins, undefined);
  assert.equal(plain.days!.every((day) => day.winner === undefined), true, "ohne Tageswertung kein Tagessieger im Verlauf");
  const on = (await (await mk({ dayWins: true })).json()) as DuelStanding;
  assert.equal(on.duel.settings.practice!.dayWins, true);
  assert.deepEqual(on.dayWins, { [w.k.a]: 0, [w.k.b]: 0 });
  // läuft: nicht mehr änderbar
  const res = await w.call("t", `/api/duels/${on.duel.id}`, "PATCH", { settings: { practice: { dayWins: false } } });
  assert.equal(res.status, 409);
  assert.match(((await res.json()) as { error: string }).error, /Tageswertung/);
  // vor der Zustimmung (invited): änderbar
  const waiting = (await (await mk({}, [w.k.c])).json()) as DuelStanding;
  const changed = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { dayWins: true } } });
  assert.equal(changed.duel.settings.practice!.dayWins, true);
  const cleared = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { dayWins: false } } });
  assert.equal(cleared.duel.settings.practice!.dayWins, undefined);
});

/** drei Tage (vorgestern bis heute), 5a (2 Kinder) gegen 5b (4 Kinder), je Tag Punkte der Klassen */
async function dayDuel(w: World, plan: { a: number[]; b: number[] }, extra: object = {}) {
  const d = today();
  // Zeitfenster bis 24 Uhr: heute bleibt zu jeder Uhrzeit des Testlaufs offen (sonst wäre der Tag nach 20 Uhr schon entschieden)
  const duel = await practice(w, [w.k.b], { startsOn: addDays(d, -2), endsOn: d, settings: { practice: { dayWins: true, fromHour: 0, toHour: 24 } }, ...extra });
  startAt(w, duel.duel.id, berlinAt(addDays(d, -2), 6));
  const days = [addDays(d, -2), addDays(d, -1), d];
  for (const [index, day] of days.entries()) {
    const put = (kid: "a1" | "b1", points: number) => { if (points > 0) round(w, kid, berlinAt(day, 9), Array.from({ length: points / 3 }, () => ok(3))); };
    put("a1", plan.a[index]!);
    put("b1", plan.b[index]!);
  }
  return { id: duel.duel.id, d, days };
}

test("Tageswertung: je Tag gewinnt die Klasse mit den meisten Punkten je Kind, Sieger am Ende nach Tagessiegen (nicht nach Gesamtwert)", async () => {
  const w = world();
  // 5a: 6/2 = 3, 0, 3/2 = 1,5 ; 5b: 6/4 = 1,5, 9/4 = 2,25, 3/4 = 0,75 → Tage: a, b, (heute offen)
  const { id, d, days } = await dayDuel(w, { a: [6, 0, 3], b: [6, 9, 3] });
  const running = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.deepEqual([running.values[w.k.a], running.values[w.k.b]], [4.5, 4.5], "Gesamtwerte gleich: 3 + 0 + 1,5 und 1,5 + 2,25 + 0,75");
  assert.deepEqual(running.days!.map((x) => [x.date, x.winner]), [[days[0], w.k.a], [days[1], w.k.b], [days[2], null]], "heute noch offen");
  assert.deepEqual(running.dayWins, { [w.k.a]: 1, [w.k.b]: 1 });
  assert.equal(running.winner, null);

  // Kinder: dieselben Klassenwerte, Tagessiege und Tagessieger, keine Kinder-IDs
  const view = (await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!;
  assert.deepEqual(view.standing.dayWins, running.dayWins);
  assert.deepEqual(view.standing.days!.map((x) => x.winner), [w.k.a, w.k.b, null]);
  assert.equal(JSON.stringify(view).includes(w.ids.a1), false);

  // nach dem Ende ist auch heute abgeschlossen: 5a gewinnt den Tag (1,5 gegen 0,75) und damit das Duell mit 2 : 1 Tagessiegen
  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.deepEqual(ended.days!.map((x) => x.winner), [w.k.a, w.k.b, w.k.a]);
  assert.deepEqual(ended.dayWins, { [w.k.a]: 2, [w.k.b]: 1 });
  assert.deepEqual(ended.winner, { classId: w.k.a, at: null });
  assert.equal(d, days[2]);
});

test("Tageswertung: nach dem Ende des Zeitfensters ist heute entschieden und das Duell am letzten Tag beendet", async (t) => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  if (hour < 3) { t.skip("kurz nach Mitternacht: kein Zeitfenster, das heute schon vorbei ist"); return; }
  const w = world();
  // Fenster 0 bis zur aktuellen Stunde: jetzt schon vorbei; heute gewinnt 5a (1,5 gegen 0,75), damit auch das Duell mit 2 : 1
  const { id, days } = await dayDuel(w, { a: [6, 0, 3], b: [6, 9, 3] }, { settings: { practice: { dayWins: true, fromHour: 0, toHour: hour } } });
  // alle Runden in das Fenster legen (00:30 UTC = 1:30 bzw. 2:30 Uhr), Start davor
  run(w.db, "UPDATE results SET created_at = substr(created_at, 1, 10) || 'T00:30:00.000Z'");
  startAt(w, id, berlinAt(addDays(days[0], -1), 6));
  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(s.duel.state, "ended", "am letzten Tag nach dem Zeitfenster beendet");
  assert.deepEqual(s.days!.map((x) => x.winner), [w.k.a, w.k.b, w.k.a], "heute schon entschieden");
  assert.deepEqual(s.winner, { classId: w.k.a, at: null });
});

test("Tageswertung: Gesamtwert entscheidet bei gleich vielen Tagessiegen, sonst geteilt; Gleichstand und leere Tage ohne Tagessieger", async () => {
  // Tagessiege 1 : 1, Gesamtwert 5b höher (3 gegen 1,5)
  const w1 = world();
  const one = await dayDuel(w1, { a: [3, 0, 0], b: [0, 12, 0] });
  const e1 = await w1.json<DuelStanding>("t", `/api/duels/${one.id}/end`, "POST");
  assert.deepEqual(e1.days!.map((x) => x.winner), [w1.k.a, w1.k.b, null], "heute: beide 0 = kein Tagessieger");
  assert.deepEqual(e1.dayWins, { [w1.k.a]: 1, [w1.k.b]: 1 });
  assert.deepEqual(e1.winner, { classId: w1.k.b, at: null }, "gleich viele Tagessiege: der höhere Gesamtwert");

  // 1 : 1 und beide Gesamtwerte 1,5: geteilt
  const w2 = world();
  const two = await dayDuel(w2, { a: [3, 0, 0], b: [0, 6, 0] });
  const e2 = await w2.json<DuelStanding>("t", `/api/duels/${two.id}/end`, "POST");
  assert.deepEqual(e2.values, { [w2.k.a]: 1.5, [w2.k.b]: 1.5 });
  assert.equal(e2.winner, null, "geteilt");

  // Gleichstand an einem Tag: keiner (3/2 = 1,5 und 6/4 = 1,5)
  const w3 = world();
  const three = await dayDuel(w3, { a: [3, 3, 0], b: [6, 0, 0] });
  const e3 = await w3.json<DuelStanding>("t", `/api/duels/${three.id}/end`, "POST");
  assert.deepEqual(e3.days!.map((x) => x.winner), [null, w3.k.a, null]);
  assert.deepEqual(e3.dayWins, { [w3.k.a]: 1, [w3.k.b]: 0 });
  assert.deepEqual(e3.winner, { classId: w3.k.a, at: null });

  // nur Gleichstände und leere Tage: kein Sieger
  const w4 = world();
  const four = await dayDuel(w4, { a: [3, 0, 0], b: [6, 0, 0] });
  const e4 = await w4.json<DuelStanding>("t", `/api/duels/${four.id}/end`, "POST");
  assert.deepEqual(e4.dayWins, { [w4.k.a]: 0, [w4.k.b]: 0 });
  assert.equal(e4.winner, null);
});

test("Tageswertung: Nenner wie sonst, auch „nur aktive Kinder“; ohne Tageswertung gewinnt der Gesamtwert", async () => {
  const w = world();
  // activeOnly: 5b hat nur b1 aktiv, 5a nur a1: Nenner 1 je Klasse; Tag 1: a 3, b 6 → b; Tag 2: a 6, b 3 → a; Tag 3: a 3 → a (b 0)
  const { id } = await dayDuel(w, { a: [3, 6, 3], b: [6, 3, 0] }, { settings: { practice: { dayWins: true, activeOnly: true } } });
  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.deepEqual(ended.days!.map((x) => x.winner), [w.k.b, w.k.a, w.k.a]);
  assert.deepEqual(ended.winner, { classId: w.k.a, at: null });

  // dasselbe ohne Tageswertung (anderes Duell, gleiche Runden): Gesamtwert 12 gegen 9 → 5a, kein dayWins im Stand
  const plain = await practice(w, [w.k.b], { startsOn: addDays(today(), -2), endsOn: today(), settings: { practice: { activeOnly: true } } });
  startAt(w, plain.duel.id, berlinAt(addDays(today(), -2), 6));
  const s = await w.json<DuelStanding>("t", `/api/duels/${plain.duel.id}/end`, "POST");
  assert.equal(s.dayWins, undefined);
  assert.equal(s.winner?.classId, w.k.a);
});

test("Tageswertung und geheime Phase: der verdeckte letzte Tag hat für Kinder keinen Sieger und zählt nicht", async () => {
  const w = world();
  configureCache(w.db, { enabled: true });
  const d = today();
  const duel = await practice(w, [w.k.b], { startsOn: addDays(d, -1), endsOn: d, settings: { practice: { fromHour: 7, toHour: 22, secretFromHour: 18, dayWins: true } } });
  const id = duel.duel.id;
  startAt(w, id, berlinAt(addDays(d, -1), 6));
  round(w, "a1", berlinAt(addDays(d, -1), 9), [ok(3)]);                                  // gestern: 5a
  round(w, "b1", berlinAt(d, 10), [ok(3), ok(3), ok(3), ok(3)]);                          // heute vor 18 Uhr: 5b 3 je Kind
  round(w, "a1", berlinAt(d, 19), [ok(3), ok(3), ok(3), ok(3)]);                          // heute nach 18 Uhr: 5a 6 je Kind (verdeckt)
  const night = new Date(berlinAt(d, 20));
  const kids = kidView(w, "a1", night);
  assert.deepEqual(kids.standing.days!.map((x) => x.winner), [w.k.a, null], "der verdeckte Tag hat keinen Sieger");
  assert.deepEqual(kids.standing.dayWins, { [w.k.a]: 1, [w.k.b]: 0 });
  assert.equal(kids.standing.winner, null);
  // nach Mitternacht (beendet, noch verdeckt): weiterhin nichts verraten
  const early = new Date(berlinAt(addDays(d, 1), 7));
  const hidden = kidView(w, "a1", early);
  assert.equal(hidden.standing.duel.state, "ended");
  assert.deepEqual(hidden.standing.days!.map((x) => x.winner), [w.k.a, null]);
  assert.deepEqual(hidden.standing.dayWins, { [w.k.a]: 1, [w.k.b]: 0 });
  assert.equal(hidden.standing.winner, null);
  // Lehrkraft: vollständig, heute gewinnt 5a (6 gegen 3), 2 : 0
  const full = duelStanding(w.db, catalog, id, early)!;
  assert.deepEqual(full.days!.map((x) => x.winner), [w.k.a, w.k.a]);
  assert.deepEqual(full.dayWins, { [w.k.a]: 2, [w.k.b]: 0 });
  assert.equal(full.winner?.classId, w.k.a);
  // nach der Auflösung sehen es auch die Kinder
  const morning = kidView(w, "a1", new Date(berlinAt(addDays(d, 1), 8)));
  assert.deepEqual(morning.standing.days!.map((x) => x.winner), [w.k.a, w.k.a]);
  assert.equal(morning.standing.winner?.classId, w.k.a);
});

// ---------------------------------------------------------------------------
// weightSteps (nur speichern und prüfen)

test("weightSteps: neue Duelle (practice und together) an, ausdrücklich aus bleibt aus, nur Wahrheitswerte, älteres Duell bleibt ohne, nach dem Start nicht änderbar", async () => {
  const w = world();
  const mk = (kind: string, settings: object, opponents = [w.k.b]) => w.call("t", "/api/duels", "POST", { kind, classId: w.k.a, opponentIds: opponents, settings });
  const p = (await (await mk("practice", {})).json()) as DuelStanding;
  assert.equal(p.duel.settings.practice!.weightSteps, true);
  const t = (await (await mk("together", {})).json()) as DuelStanding;
  assert.equal(t.duel.settings.together!.weightSteps, true);
  const off = (await (await mk("practice", { practice: { weightSteps: false } })).json()) as DuelStanding;
  assert.equal(off.duel.settings.practice!.weightSteps, false);
  const offTogether = (await (await mk("together", { together: { weightSteps: false } })).json()) as DuelStanding;
  assert.equal(offTogether.duel.settings.together!.weightSteps, false);
  assert.equal((await mk("practice", { practice: { weightSteps: "ja" } })).status, 400);
  assert.equal((await mk("together", { together: { weightSteps: 1 } })).status, 400);
  // läuft: nicht änderbar
  assert.equal((await w.call("t", `/api/duels/${p.duel.id}`, "PATCH", { settings: { practice: { weightSteps: false } } })).status, 409);
  // älteres wartendes Duell ohne Feld: beim Bearbeiten bleibt es ohne
  const waiting = (await (await mk("practice", {}, [w.k.c])).json()) as DuelStanding;
  const stored = JSON.parse(get<{ settings_json: string }>(w.db, "SELECT settings_json FROM duels WHERE id = ?", waiting.duel.id)!.settings_json);
  delete stored.practice.weightSteps;
  run(w.db, "UPDATE duels SET settings_json = ? WHERE id = ?", JSON.stringify(stored), waiting.duel.id);
  const kept = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { capPerKidDay: 20 } } });
  assert.equal(kept.duel.settings.practice!.weightSteps, undefined);
  const set = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { settings: { practice: { weightSteps: true } } });
  assert.equal(set.duel.settings.practice!.weightSteps, true);
});

// ---------------------------------------------------------------------------
// „Alle zusammen“ mit mehreren Klassen (kind "together")

const together = (w: World, opponents: string[], settings: object = {}, extra: object = {}) =>
  w.json<DuelStanding>("t", "/api/duels", "POST", { kind: "together", classId: w.k.a, opponentIds: opponents, settings: { together: settings }, ...extra });

test("together: Art wird in der Datenbank als practice gespeichert und beim Lesen zu together; Standardwerte; Umschalten der Art", async () => {
  const w = world();
  const made = await together(w, [w.k.b]);
  assert.equal(made.duel.kind, "together");
  assert.equal(made.duel.state, "running");
  assert.equal(made.duel.title, "Alle zusammen");
  const row = get<{ kind: string; settings_json: string }>(w.db, "SELECT kind, settings_json FROM duels WHERE id = ?", made.duel.id)!;
  assert.equal(row.kind, "practice", "der CHECK der Tabelle lässt nur practice und mastery zu");
  assert.deepEqual(Object.keys(JSON.parse(row.settings_json)), ["together"]);
  // 7 Tage: Gesamtziel an 4 von 7 Tagen (gut die Hälfte), Spielraum 25, Höchstmenge 30, Tagesziel 15
  assert.deepEqual(made.duel.settings, { together: { fromHour: 7, toHour: 20, capPerBlock: 10, goalPerKid: 15, slack: 25, days: 4, capPerKidDay: 30, weightSteps: true } });
  assert.equal(made.winner, null);
  assert.equal(made.together!.daysNeeded, 4);
  assert.equal(made.together!.dailyGoal, 15 * 6, "Anteil = Tagesziel × Kinder (2 + 4)");
  assert.equal(made.together!.totalGoal, 90 * 4);
  assert.deepEqual(made.together!.shares, { [w.k.a]: 30, [w.k.b]: 60 });
  // Aufgaben: Höchstmenge 12, Tagesziel 6
  const tasks = await together(w, [w.k.b], { unit: "tasks" }, { startsOn: today(), endsOn: addDays(today(), 4) });
  assert.deepEqual([tasks.duel.settings.together!.capPerKidDay, tasks.duel.settings.together!.goalPerKid, tasks.duel.settings.together!.days], [12, 6, 3], "5 Tage: Gesamtziel an 3");
  assert.equal(tasks.duel.settings.together!.weightSteps, undefined, "Zählart Aufgaben: weightSteps entfällt");
  const practiceTasks = await practice(w, [w.k.b], { settings: { practice: { unit: "tasks" } } });
  assert.equal(practiceTasks.duel.settings.practice!.weightSteps, undefined);
  // Liste, einzelnes Duell und Kinder lesen dieselbe Art
  assert.equal((await w.json<DuelStanding[]>("t", "/api/duels")).find((s) => s.duel.id === made.duel.id)!.duel.kind, "together");
  assert.equal((await w.json<DuelStanding>("t", `/api/duels/${made.duel.id}`)).duel.kind, "together");
  assert.equal((await w.json<StudentDuelView[]>("a1", "/api/my-duels")).find((v) => v.standing.duel.id === made.duel.id)!.standing.duel.kind, "together");

  // Art in der Einladungsphase umschalten (hin und zurück), die Datenbank bleibt bei practice
  const waiting = await practice(w, [w.k.c]);
  assert.equal(waiting.duel.state, "invited");
  const toTogether = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { kind: "together", settings: { together: { goalPerKid: 10 } } });
  assert.equal(toTogether.duel.kind, "together");
  assert.equal(toTogether.duel.title, "Alle zusammen");
  assert.equal(toTogether.duel.settings.together!.goalPerKid, 10);
  assert.equal(toTogether.duel.settings.practice, undefined);
  assert.equal(get<{ kind: string }>(w.db, "SELECT kind FROM duels WHERE id = ?", waiting.duel.id)!.kind, "practice");
  const back = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`, "PATCH", { kind: "practice", settings: { practice: {} } });
  assert.equal(back.duel.kind, "practice");
  assert.equal(back.duel.settings.together, undefined);
  assert.equal(back.duel.title, "Wer übt mehr?");
});

test("together: Prüfung der Einstellungen; nach dem Start nur Ende und Zeitfenster; kürzerer Zeitraum kürzt das Gesamtziel", async () => {
  const w = world();
  const mk = (settings: object, extra: object = {}, opponents = [w.k.b]) => w.call("t", "/api/duels", "POST", { kind: "together", classId: w.k.a, opponentIds: opponents, settings: { together: settings }, ...extra });
  assert.equal((await mk({ slack: 10 })).status, 400, "Spielraum nur 0 oder 25");
  assert.equal((await mk({ slack: "25" })).status, 400);
  assert.equal((await mk({ days: 0 })).status, 400);
  assert.equal((await mk({ days: 8 })).status, 400, "mehr Tage als der Zeitraum (7)");
  assert.equal((await mk({ days: 2.5 })).status, 400);
  assert.equal((await mk({ goalPerKid: 0 })).status, 400);
  assert.equal((await mk({ goalPerKid: 1001 })).status, 400);
  assert.equal((await mk({ capPerKidDay: 0 })).status, 400);
  assert.equal((await mk({ capPerBlock: 0 })).status, 400);
  assert.equal((await mk({ unit: "x" })).status, 400);
  assert.equal((await mk({ fromHour: 20, toHour: 8 })).status, 400);
  assert.equal((await mk({ dayWins: true })).status, 400, "keine Tageswertung");
  assert.equal((await mk({ secretFromHour: 18 })).status, 400, "keine geheime Phase");
  assert.equal((await mk({ activeOnly: true })).status, 400);
  assert.equal((await w.call("t", "/api/duels", "POST", { kind: "together", classId: w.k.a, opponentIds: [w.k.b], settings: { practice: { dayWins: true } } })).status, 400);
  assert.equal((await mk({ days: 9 }, { endsOn: addDays(today(), 8) })).status, 200, "9 Tage Zeitraum: 9 von 9 erlaubt");
  const ok0 = (await (await mk({ slack: 0, days: 2, goalPerKid: 4, capPerKidDay: null })).json()) as DuelStanding;
  assert.deepEqual([ok0.duel.settings.together!.slack, ok0.duel.settings.together!.days, ok0.duel.settings.together!.goalPerKid, ok0.duel.settings.together!.capPerKidDay], [0, 2, 4, undefined], "capPerKidDay null = unbegrenzt");
  // „nur aktive Kinder“, Tageswertung gibt es bei practice weiter
  assert.equal((await w.call("t", "/api/duels", "POST", { kind: "practice", classId: w.k.a, opponentIds: [w.k.b], settings: { practice: { dayWins: true } } })).status, 200);

  // nach dem Start: Zeitfenster und Ende ja, Rest 409
  const patch = (body: object) => w.call("t", `/api/duels/${ok0.duel.id}`, "PATCH", body);
  for (const [settings, label] of [[{ goalPerKid: 3 }, /Tagesziel je Kind/], [{ slack: 25 }, /Spielraum/], [{ days: 3 }, /Gesamtziel/], [{ capPerKidDay: 5 }, /Höchstmenge/], [{ weightSteps: false }, /Mehr Schritte/]] as const) {
    const res = await patch({ settings: { together: settings } });
    assert.equal(res.status, 409);
    assert.match(((await res.json()) as { error: string }).error, label);
  }
  assert.equal((await patch({ settings: { practice: { fromHour: 8 } } })).status, 409, "falsche Art");
  const window = await w.json<DuelStanding>("t", `/api/duels/${ok0.duel.id}`, "PATCH", { settings: { together: { fromHour: 8, toHour: 18 } } });
  assert.deepEqual([window.duel.settings.together!.fromHour, window.duel.settings.together!.toHour, window.duel.settings.together!.goalPerKid], [8, 18, 4]);
  assert.equal((await patch({ settings: { together: { fromHour: 18, toHour: 8 } } })).status, 400);
  // Ende früher: Gesamtziel an 2 Tagen bleibt, bei 1 Tag wird es auf 1 gekürzt
  const shorter = await w.json<DuelStanding>("t", `/api/duels/${ok0.duel.id}`, "PATCH", { endsOn: today() });
  assert.equal(shorter.duel.settings.together!.days, 1);
  assert.equal(shorter.together!.daysNeeded, 1);
  assert.equal(shorter.together!.daysTotal, 1);
});

/** drei Tage (vorgestern bis heute), 5a (2 Kinder, Anteil 6, Maximum 7,5) und 5b (4 Kinder, Anteil 12, Maximum 15), Tagesziel 18 */
async function togetherDuel(w: World, plan: { a: number[]; b: number[] }, settings: object = {}) {
  const d = today();
  const duel = await together(w, [w.k.b], { goalPerKid: 3, days: 2, fromHour: 0, toHour: 24, ...settings }, { startsOn: addDays(d, -2), endsOn: d });
  startAt(w, duel.duel.id, berlinAt(addDays(d, -2), 6));
  const days = [addDays(d, -2), addDays(d, -1), d];
  for (const [index, day] of days.entries()) {
    const put = (kid: "a1" | "b1", points: number) => { if (points > 0) round(w, kid, berlinAt(day, 9), Array.from({ length: points / 3 }, () => ok(3))); };
    put("a1", plan.a[index]!);
    put("b1", plan.b[index]!);
  }
  return { id: duel.duel.id, days };
}

test("together: Klassen als Einheiten, Deckel je Klasse (Anteil plus 25 %), Tageswerte, Gesamtziel, voll dabei, Ergebnis geschafft", async () => {
  const w = world();
  // Tag 1: a 9 (Maximum 7,5), b 12 (voll) → 19,5, Tageswert höchstens 18 → geschafft; Tag 2: a 6 (voll), b 9 → 15; Tag 3: a 0, b 12 (voll) → 12
  const { id, days } = await togetherDuel(w, { a: [9, 6, 0], b: [12, 9, 12] });
  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  const t = s.together!;
  assert.deepEqual([t.dailyGoal, t.totalGoal, t.daysNeeded, t.daysTotal, t.slack], [18, 36, 2, 3, 25]);
  assert.deepEqual(t.shares, { [w.k.a]: 6, [w.k.b]: 12 });
  assert.deepEqual(t.caps, { [w.k.a]: 7.5, [w.k.b]: 15 });
  assert.deepEqual(t.days.map((x) => x.date), days);
  assert.deepEqual(t.days.map((x) => x.contrib[w.k.a]), [7.5, 6, 0], "Deckel je Klasse: 9 Punkte zählen nur bis 7,5");
  assert.deepEqual(t.days.map((x) => x.contrib[w.k.b]), [12, 9, 12]);
  assert.deepEqual(t.days.map((x) => x.total), [18, 15, 12], "je Tag höchstens das Tagesziel");
  assert.deepEqual(t.days.map((x) => x.reached), [true, false, false]);
  assert.equal(t.total, 45);
  assert.deepEqual(t.fullDays, { [w.k.a]: 2, [w.k.b]: 2 });
  assert.equal(t.reached, true, "45 von 36 und beide Klassen an 2 Tagen voll dabei");
  assert.deepEqual(s.values, { [w.k.a]: 13.5, [w.k.b]: 33 }, "Werte = Summe der gedeckelten Beiträge je Klasse");
  assert.equal(s.winner, null, "kein Sieger");
  assert.equal(s.days, undefined);

  // Kinder: ganze Zahlen (Beitrag gerundet, Maximum abgerundet), keine Kinder-IDs, kein Sieger
  const view = (await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!;
  assert.equal(view.standing.duel.kind, "together");
  assert.deepEqual(view.standing.together!.caps, { [w.k.a]: 7, [w.k.b]: 15 });
  assert.deepEqual(view.standing.together!.days.map((x) => x.contrib[w.k.a]), [8, 6, 0]);
  assert.equal(view.standing.winner, null);
  assert.equal(view.count?.unit, "points");
  assert.equal(JSON.stringify(view).includes(w.ids.a1), false);

  // Ende: Ergebnis steht fest, kein Sieger (winner_json bleibt "null")
  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.equal(ended.duel.state, "ended");
  assert.equal(ended.winner, null);
  assert.equal(ended.together!.reached, true);
  assert.equal(get<{ winner_json: string | null }>(w.db, "SELECT winner_json FROM duels WHERE id = ?", id)!.winner_json, "null");
  assert.deepEqual((await w.json<StudentDuelView[]>("a1", "/api/my-duels"))[0]!.standing.together!.reached, true);
});

test("together: Gesamtziel nicht geschafft; „voll dabei“ fehlt; Spielraum 0; Höchstmenge je Kind", async () => {
  // genug Punkte, aber 5a war nur an einem Tag voll dabei: nicht geschafft
  const w = world();
  const { id } = await togetherDuel(w, { a: [9, 3, 0], b: [12, 9, 12] });
  const s = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(s.together!.total >= s.together!.totalGoal, true, "Punkte reichen (18 + 12 + 12 = 42 von 36)");
  assert.deepEqual(s.together!.fullDays, { [w.k.a]: 1, [w.k.b]: 2 });
  assert.equal(s.together!.reached, false);
  const ended = await w.json<DuelStanding>("t", `/api/duels/${id}/end`, "POST");
  assert.equal(ended.together!.reached, false);
  assert.equal(ended.winner, null);

  // Gesamtziel an 3 von 3 Tagen: 54 Punkte nötig, nur 45 da
  const w2 = world();
  const three = await togetherDuel(w2, { a: [9, 6, 0], b: [12, 9, 12] }, { days: 3 });
  const s2 = await w2.json<DuelStanding>("t", `/api/duels/${three.id}`);
  assert.equal(s2.together!.totalGoal, 54);
  assert.equal(s2.together!.reached, false);

  // Spielraum 0: jede Klasse höchstens ihr Anteil (5a 6 statt 9)
  const w3 = world();
  const zero = await togetherDuel(w3, { a: [9, 0, 0], b: [0, 0, 0] }, { slack: 0 });
  const s3 = await w3.json<DuelStanding>("t", `/api/duels/${zero.id}`);
  assert.deepEqual(s3.together!.caps, { [w3.k.a]: 6, [w3.k.b]: 12 });
  assert.equal(s3.together!.days[0]!.contrib[w3.k.a], 6);

  // Höchstmenge je Kind und Tag: ein Kind mit 12 Punkten zählt nur 9 (Klasse 5b, Anteil 12)
  const w4 = world();
  const cap = await togetherDuel(w4, { a: [0, 0, 0], b: [12, 0, 0] }, { capPerKidDay: 9 });
  const s4 = await w4.json<DuelStanding>("t", `/api/duels/${cap.id}`);
  assert.equal(s4.together!.days[0]!.contrib[w4.k.b], 9);
  assert.equal(s4.duel.settings.together!.capPerKidDay, 9);
});

test("together: Einladen und Zustimmen wie bei practice (Start ab zwei Zusagen); abgelehnt, wenn weniger als zwei Klassen bleiben", async () => {
  const w = world();
  const inv = await together(w, [w.k.b, w.k.c]);
  assert.equal(inv.duel.state, "running", "5a und 5b haben zugesagt, 6a steigt später ein");
  assert.equal(inv.duel.kind, "together");
  assert.deepEqual(inv.duel.invited!.map((c) => c.name), ["6a"]);
  const accepted = await w.json<DuelStanding>("t2", `/api/duels/${inv.duel.id}/accept`, "POST", { classId: w.k.c });
  assert.equal(accepted.duel.state, "running");
  assert.equal(accepted.duel.kind, "together");
  assert.equal(accepted.duel.classes.length, 3);
  assert.equal(accepted.together!.shares[w.k.c], 15, "Anteil der eingestiegenen Klasse (1 Kind)");
  const b = await together(w, [w.k.c]);
  const declined = await w.json<DuelStanding>("t2", `/api/duels/${b.duel.id}/decline`, "POST", { classId: w.k.c });
  assert.equal(declined.duel.state, "declined");
  assert.equal(declined.duel.kind, "together");
  // keine Prüfung des Jahrgangs wie bei „zuerst sicher“: 5a und 6a gehen
  assert.equal(accepted.duel.classes.map((c) => c.name).includes("6a"), true);
});

test("together: Beitritt und Austritt ändern festgeschriebene Tage nicht (Rohpunkte je Klasse und Tag)", async () => {
  const w = world();
  const { id, days } = await togetherDuel(w, { a: [6, 0, 0], b: [12, 0, 0] });
  const before = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  assert.equal(before.together!.days[0]!.contrib[w.k.a], 6);
  // die Tage vor heute sind festgeschrieben: ein später ausgetretenes Kind ändert sie nicht
  const frozen = JSON.parse(get<{ frozen_json: string }>(w.db, "SELECT frozen_json FROM duels WHERE id = ?", id)!.frozen_json) as { days: Record<string, Record<string, number>> };
  assert.deepEqual(frozen.days[days[0]!], { [w.k.a]: 6, [w.k.b]: 12 }, "rohe Punkte je Klasse");
  beforeLeavingClass(w.db, w.k.a, w.ids.a2);
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.a2, w.k.a);
  const after = await w.json<DuelStanding>("t", `/api/duels/${id}`);
  const keptRaw = JSON.parse(get<{ frozen_json: string }>(w.db, "SELECT frozen_json FROM duels WHERE id = ?", id)!.frozen_json) as { days: Record<string, Record<string, number>> };
  assert.equal(keptRaw.days[days[0]!]![w.k.a], 6, "die festgeschriebenen Rohpunkte bleiben");
  // der Anteil richtet sich wie bei den Teams nach der heutigen Größe der Klasse (1 Kind: Anteil 3, Maximum 3,75)
  assert.deepEqual(after.together!.shares, { [w.k.a]: 3, [w.k.b]: 12 });
  assert.equal(after.together!.days[0]!.contrib[w.k.a], 3.8);
});

test("Start ab zwei Zusagen: ein wartendes Duell mit schon zwei Zusagen startet beim nächsten Abruf", async () => {
  const w = world();
  const waiting = await practice(w, [w.k.c, w.k.b], {});
  // 5a und 5b eigene Klassen, also schon gestartet; ein älteres wartendes Duell nachbauen: zurück auf „invited“ mit zwei Zusagen
  w.db.prepare("UPDATE duels SET state = 'invited' WHERE id = ?").run(waiting.duel.id);
  w.db.prepare("UPDATE duel_classes SET added_at = NULL WHERE duel_id = ?").run(waiting.duel.id);
  const read = await w.json<DuelStanding>("t", `/api/duels/${waiting.duel.id}`);
  assert.equal(read.duel.state, "running");
  assert.deepEqual(read.duel.invited!.map((c) => c.name), ["6a"], "6a steigt später ein");
});
