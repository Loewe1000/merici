// Challenges (packages/kern/server/challenge/challenges.ts, packages/kern/docs/CHALLENGES.md) – npx tsx --test server/tests/challenges.test.ts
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
import type { ChallengeStanding, ClassChallengePrefs, KidBlockCount, StudentChallengeView } from "@schule/kern/src/shared/challenge-types.ts";
import { berlinDay } from "@schule/kern/server/weekgoal.ts";
import { beforeLeavingClass } from "@schule/kern/server/challenge/leave.ts";
import { leaders, rankTeams, teamOfDayOf } from "@schule/kern/src/shared/challenge-score.ts";
import { challengeStanding, classChallengeViews, kidBlockCounts, revealChallenge, studentChallenges } from "@schule/kern/server/challenge/challenges.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] },
    { number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Anteile", blocks: [block("c")] }] },
  ],
};
// Übungen aus dem Jahrgang davor (4) und zwei Jahrgängen davor (3): für „Klassenjahrgang und einen darunter“
const book4 = { grade: 4, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("g4")] }] }] };
const book3 = { grade: 3, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("g3")] }] }] };
const catalog = buildCatalog([book, book4, book3], () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world(file = ":memory:") {
  const db = openDatabase(file);
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6a = { "2": { id: 2, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, g5a), other: mk("o", "Andere", true, {}),
    s1: mk("s1", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a), s3: mk("s3", "Cem Dritt", false, g5a),
    s4: mk("s4", "Dora Viert", false, g5a), s5: mk("s5", "Emil Fünft", false, g5a), x: mk("x", "Fremd Kind", false, g6a),
    // vier Kinder, die nie üben: jedes Team braucht mindestens 3 Kinder (bis zu 3 Teams bei 9 Kindern)
    e1: mk("e1", "Fritz Extra", false, g5a), e2: mk("e2", "Gina Extra", false, g5a), e3: mk("e3", "Hans Extra", false, g5a), e4: mk("e4", "Ida Extra", false, g5a),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  // alle Kinder sind „schon lange“ in der Klasse (Beitritt zählt ab dem Tag von memberships.created_at)
  run(db, "UPDATE memberships SET created_at = '2000-01-01T00:00:00.000Z'");
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  // Challenges sind standardmäßig aus: für die Tests in der 5a einschalten
  run(db, "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode) VALUES (?, 1, 'random')", k5a);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k5a, call, json };
}
type World = ReturnType<typeof world>;

const KIDS = ["s1", "s2", "s3", "s4", "s5"] as const;
const ALL_KIDS = [...KIDS, "e1", "e2", "e3", "e4"] as const;
const today = () => berlinDay(new Date());
const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** ISO-Zeitpunkt zu einer Ortszeit (Europe/Berlin) an einem Tag, auch bei Sommer-/Winterzeit */
function berlinAt(day: string, hour: number, minute = 0): string {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
  const [y, m, d] = day.split("-").map(Number);
  for (const offset of [1, 2]) {
    const date = new Date(Date.UTC(y!, m! - 1, d!, hour - offset, minute));
    if (Number(fmt.format(date)) === hour && berlinDay(date) === day) return date.toISOString();
  }
  throw new Error("Ortszeit nicht darstellbar");
}

/** Runde in results ablegen (Items: Stufe, Ergebnis, optional blockId/twin) */
function round(w: World, kid: keyof World["ids"], at: string, items: object[], blockId: string | null = "a", kind = "block") {
  // Eine Runde in der Vergangenheit gibt es im Betrieb nie nachträglich (created_at ist der Speicherzeitpunkt): der Test setzt bereits festgeschriebene Tage zurück
  if (berlinDay(at) < today()) run(w.db, "UPDATE challenges SET frozen_json = NULL");
  run(
    w.db,
    "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, ?, ?, 1, 1, ?, 0, ?, ?)",
    w.ids[kid], kind, blockId, items.length, at, JSON.stringify(items),
  );
}
const ok = (level: 1 | 2 | 3, extra: object = {}) => ({ level, outcome: "first", ...extra });

/** laufende Challenge: Zeitraum heute-3 bis heute+3, Beitritt der Kinder weit zurückgesetzt, damit alte Runden zählen */
async function running(w: World, settings: object = {}, teamCount = 2) {
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", {
    classId: w.k5a, teamCount, startsOn: addDays(today(), -3), endsOn: addDays(today(), 3), settings,
  });
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}/start`, "POST");
  run(w.db, "UPDATE challenge_members SET joined_at = '2000-01-01T00:00:00.000Z' WHERE challenge_id = ?", created.challenge.id);
  run(w.db, "UPDATE challenges SET frozen_json = NULL WHERE id = ?", created.challenge.id);   // der Start hat die Tage vor dem Start schon festgeschrieben (leer)
  const teamOf = (kid: keyof World["ids"]) => started.challenge.teams.find((t) => t.members.includes(w.ids[kid]))!.id;
  const get_ = () => w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}`);
  return { id: created.challenge.id, started, teamOf, get: get_ };
}

test("Anlegen (zufällig): Teams gleichmäßig, Farben der Reihe nach, Namen und Bilder verschieden, Prüfungen", async () => {
  const w = world();
  const bad = (body: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, ...body });
  assert.equal((await bad({ teamCount: 1 })).status, 400);
  assert.equal((await bad({ teamCount: 7 })).status, 400);
  assert.equal((await bad({ teamCount: 2, settings: { fromHour: 20, toHour: 8 } })).status, 400);
  assert.equal((await bad({ teamCount: 2, startsOn: "2026-02-30" })).status, 400);
  assert.equal((await bad({ teamCount: 2, startsOn: "2026-01-01", endsOn: "2026-12-31" })).status, 400, "zu lang");
  assert.equal((await w.call("s1", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 })).status, 403, "Kind darf nicht");
  assert.equal((await w.call("other", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 })).status, 404, "fremde Lehrkraft ohne Zugriff");

  const standing = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 3 });
  const ch = standing.challenge;
  assert.equal(ch.state, "forming");
  assert.equal(ch.teamMode, "random");
  assert.equal(ch.startsOn, today());
  assert.equal(ch.endsOn, addDays(today(), 6));
  assert.deepEqual(ch.settings, { unit: "points", goalPerKid: 15, capPerKidDay: 30, fromHour: 7, toHour: 20, capPerBlock: 10, weightSteps: true });
  assert.deepEqual(ch.teams.map((t) => t.color), [0, 1, 2]);
  assert.equal(new Set(ch.teams.map((t) => t.name)).size, 3);
  assert.equal(new Set(ch.teams.map((t) => t.icon)).size, 3);
  assert.deepEqual(ch.teams.map((t) => t.members.length).sort(), [3, 3, 3], "9 Kinder auf 3 Teams");
  assert.deepEqual([...ch.teams.flatMap((t) => t.members)].sort(), ALL_KIDS.map((k) => w.ids[k]).sort(), "jedes Kind genau einmal");
  assert.equal(Object.values(standing.total).every((n) => n === 0), true);
  assert.deepEqual(standing.days, []);
  assert.deepEqual(standing.today.winner, null);

  // Mindestgröße 3 je Team: bei 9 Kindern höchstens 3 Teams
  const tooMany = await w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 4 });
  assert.equal(tooMany.status, 400);
  assert.match(((await tooMany.json()) as { error: string }).error, /mindestens 3 Kinder/);
  const trimmed = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, title: "  Zwei  " });
  assert.equal(trimmed.challenge.title, "Zwei");

  // Liste: laufende zuerst
  const list = await w.json<ChallengeStanding[]>("t", "/api/challenges");
  assert.equal(list.length, 2);
  assert.equal((await w.json<ChallengeStanding[]>("other", "/api/challenges")).length, 0);
});

test("Liste nach Klasse (?classId=, Karte „Challenge läuft“ im Überblick): nur diese Klasse, nur mit Einsicht", async () => {
  const w = world();
  await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const k6a = get<{ id: string }>(w.db, "SELECT id FROM classes WHERE name = 'Klasse 6a'")!.id;
  run(w.db, "UPDATE classes SET owner_id = ? WHERE id = ?", w.ids.t, k6a);
  const of5a = await w.json<ChallengeStanding[]>("t", `/api/challenges?classId=${w.k5a}`);
  assert.deepEqual(of5a.map((item) => item.challenge.classId), [w.k5a]);
  assert.deepEqual(await w.json<ChallengeStanding[]>("t", `/api/challenges?classId=${k6a}`), [], "eigene Klasse ohne Challenge");
  assert.equal((await w.call("other", `/api/challenges?classId=${w.k5a}`)).status, 404, "fremde Klasse");
  assert.equal((await w.call("t", "/api/challenges?classId=gibt-es-nicht")).status, 404);
  assert.equal((await w.json<ChallengeStanding[]>("t", "/api/challenges")).length, 1, "ohne Filter wie bisher");
});

test("Mischen, Tauschen, Namen; nur im Zustand forming; Start verteilt Kinder ohne Team auf die kleinsten", async () => {
  const w = world();
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const id = created.challenge.id;
  const shuffled = await w.json<ChallengeStanding>("t", `/api/challenges/${id}/shuffle`, "POST");
  assert.deepEqual(shuffled.challenge.teams.map((t) => t.members.length).sort(), [4, 5]);
  assert.equal((await w.call("other", `/api/challenges/${id}/shuffle`, "POST")).status, 404);

  // Tauschen: s1 und s2 gemeinsam ins erste, s3 ins zweite; s4, s5 bleiben ohne Team; Name und Bild setzen
  const [a, b] = shuffled.challenge.teams;
  const put = (teams: object[]) => w.call("t", `/api/challenges/${id}/teams`, "PUT", { teams });
  const update = await put([
    { id: a!.id, name: "Die Eins", icon: a!.icon, members: [w.ids.s1, w.ids.s2] },
    { id: b!.id, name: "Die Zwei", icon: b!.icon, members: [w.ids.s3] },
  ]);
  assert.equal(update.status, 200);
  const after = await update.json() as ChallengeStanding;
  assert.deepEqual(after.challenge.teams.map((t) => [t.name, t.members.length]), [["Die Eins", 2], ["Die Zwei", 1]]);
  // ungültig: Kind doppelt, fremdes Kind, unbekanntes Team, doppelter Name, falsche Teamzahl
  assert.equal((await put([{ id: a!.id, name: "X1", icon: a!.icon, members: [w.ids.s1] }, { id: b!.id, name: "X2", icon: b!.icon, members: [w.ids.s1] }])).status, 400);
  assert.equal((await put([{ id: a!.id, name: "X1", icon: a!.icon, members: [w.ids.x] }, { id: b!.id, name: "X2", icon: b!.icon, members: [] }])).status, 400);
  assert.equal((await put([{ id: "nein", name: "X1", icon: a!.icon, members: [] }, { id: b!.id, name: "X2", icon: b!.icon, members: [] }])).status, 400);
  assert.equal((await put([{ id: a!.id, name: "Gleich", icon: a!.icon, members: [] }, { id: b!.id, name: "gleich", icon: b!.icon, members: [] }])).status, 400);
  assert.equal((await put([{ id: a!.id, name: "Nur eins", icon: a!.icon, members: [] }])).status, 400);

  // Start: s4 und s5 kommen auf die kleinsten Teams → 3 und 2? Teams 2 und 1 Kinder: s4/s5 füllen erst das kleinere
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${id}/start`, "POST");
  assert.equal(started.challenge.state, "running");
  assert.deepEqual(started.challenge.teams.map((t) => t.members.length).sort(), [4, 5]);
  assert.equal(started.challenge.teams.flatMap((t) => t.members).length, 9);
  // danach nichts mehr ändern
  assert.equal((await w.call("t", `/api/challenges/${id}/shuffle`, "POST")).status, 409);
  assert.equal((await put([])).status, 409);
  assert.equal((await w.call("t", `/api/challenges/${id}/start`, "POST")).status, 409);
});

test("Kinder wählen selbst: Beitritt, Wechsel, Würfeln nur im eigenen Team, nur forming", async () => {
  const w = world();
  const prefs = await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`);
  assert.deepEqual(prefs, { enabled: true, teamMode: "random" });
  const saved = await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "self" });
  assert.equal(saved.teamMode, "self");

  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  assert.equal(created.challenge.teamMode, "self");
  assert.equal(created.challenge.teams.flatMap((t) => t.members).length, 0, "bei self noch niemand im Team");
  const id = created.challenge.id;
  const [a, b] = created.challenge.teams;

  let view = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
  assert.equal(view.myTeam, null);
  view = await w.json<StudentChallengeView>("s1", `/api/challenges/${id}/join`, "POST", { teamId: a!.id });
  assert.equal(view.myTeam, a!.id);
  view = await w.json<StudentChallengeView>("s1", `/api/challenges/${id}/join`, "POST", { teamId: b!.id });
  assert.equal(view.myTeam, b!.id, "Wechsel möglich");
  assert.deepEqual(view.standing.challenge.teams.find((t) => t.id === b!.id)!.members, [w.ids.s1]);
  assert.equal(view.standing.challenge.teams.find((t) => t.id === a!.id)!.members.length, 0);
  await w.json("s2", `/api/challenges/${id}/join`, "POST", { teamId: b!.id });
  assert.equal((await w.call("s1", `/api/challenges/${id}/join`, "POST", { teamId: "nein" })).status, 404);
  assert.equal((await w.call("x", `/api/challenges/${id}/join`, "POST", { teamId: a!.id })).status, 404, "Kind einer anderen Klasse");
  assert.equal((await w.call("t", `/api/challenges/${id}/join`, "POST", { teamId: a!.id })).status, 403, "Lehrkraft tritt nicht bei");

  // Würfeln: eigenes Team ja, anderes nein
  const rolled = await w.json<StudentChallengeView>("s1", `/api/challenges/${id}/teams/${b!.id}/reroll`, "POST");
  const mine = rolled.standing.challenge.teams.find((t) => t.id === b!.id)!;
  const theirs = rolled.standing.challenge.teams.find((t) => t.id === a!.id)!;
  assert.ok(mine.name);
  assert.notEqual(mine.name, theirs.name, "Name bleibt in der Challenge einmalig");
  assert.notEqual(mine.icon, theirs.icon, "Tier bleibt in der Challenge einmalig");
  assert.equal((await w.call("s1", `/api/challenges/${id}/teams/${a!.id}/reroll`, "POST")).status, 403);

  // Start: s3, s4, s5 ohne Team → auf die kleinsten Teams (a: 0, b: 2)
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${id}/start`, "POST");
  const sizes = Object.fromEntries(started.challenge.teams.map((t) => [t.id, t.members.length]));
  assert.deepEqual([sizes[a!.id], sizes[b!.id]].sort(), [4, 5], "wer kein Team gewählt hat, kommt auf die kleinsten Teams");
  assert.equal(sizes[a!.id]! >= 2, true);
  // laufend: weder Beitritt noch Würfeln
  assert.equal((await w.call("s1", `/api/challenges/${id}/join`, "POST", { teamId: a!.id })).status, 409);
  assert.equal((await w.call("s1", `/api/challenges/${id}/teams/${b!.id}/reroll`, "POST")).status, 409);
  // zufällige Challenge: Beitritt verboten
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "random" });
  const rnd = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  assert.equal((await w.call("s1", `/api/challenges/${rnd.challenge.id}/join`, "POST", { teamId: rnd.challenge.teams[0]!.id })).status, 409);
});

test("Punkte: Stufe je Aufgabe, nur first/second, keine Zwillinge, Deckel je Kind/Übung/Tag, Zeitfenster, Beitrittszeit", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 1000, capPerBlock: 3 });
  const day = today();
  const teamS1 = r.teamOf("s1");
  const total = async () => (await r.get()).total;

  // Stufen 2 + 3 (zweiter Versuch: halb, 1,5) + 1 = 4,5; failed und Zwilling zählen nicht; der Deckel (3) lässt die vierte Aufgabe weg
  round(w, "s1", berlinAt(day, 10), [ok(2), ok(3, { outcome: "second" }), { level: 3, outcome: "failed" }, ok(3, { twin: true }), ok(1), ok(3)]);
  assert.equal((await total())[teamS1], 4.5);

  // zweite Runde derselben Übung am selben Tag: Deckel ist schon erreicht
  round(w, "s1", berlinAt(day, 11), [ok(3), ok(3)]);
  assert.equal((await total())[teamS1], 4.5, "Deckel je Kind, Übung und Tag");
  // andere Übung (blockId im Item) zählt wieder, ebenso derselbe Block am nächsten Tag
  round(w, "s1", berlinAt(day, 12), [ok(3, { blockId: "b" })], null, "worksheet");
  assert.equal((await total())[teamS1], 7.5);
  round(w, "s1", berlinAt(addDays(day, -1), 12), [ok(2), ok(2), ok(2), ok(2)]);
  assert.equal((await total())[teamS1], 13.5, "gestern: 3 von 4 zählen");
  const standing = await r.get();
  assert.equal(standing.days.find((d) => d.date === addDays(day, -1))!.points[teamS1], 6);
  assert.equal(standing.today.points[teamS1], 7.5);

  // anderes Kind desselben Teams hat einen eigenen Deckel; ein Kind des anderen Teams zählt für dieses Team
  const mate = ALL_KIDS.find((k) => k !== "s1" && r.teamOf(k) === teamS1)!;
  const rival = ALL_KIDS.find((k) => r.teamOf(k) !== teamS1)!;
  round(w, mate, berlinAt(day, 9), [ok(1), ok(1)]);
  round(w, rival, berlinAt(day, 9), [ok(3)]);
  const t = await total();
  assert.equal(t[teamS1], 15.5);
  assert.equal(t[r.teamOf(rival)], 3);

  // Zeitfenster 7 bis 20 Uhr (Ortszeit): 6:59 und 20:00 zählen nicht, 7:00 und 19:59 schon
  const before = (await total())[teamS1];
  round(w, mate, berlinAt(day, 6, 59), [ok(3, { blockId: "b" })], "b");
  round(w, mate, berlinAt(day, 20, 0), [ok(3, { blockId: "b" })], "b");
  assert.equal((await total())[teamS1], before);
  round(w, mate, berlinAt(day, 7, 0), [ok(1, { blockId: "b" })], "b");
  round(w, mate, berlinAt(day, 19, 59), [ok(1, { blockId: "b" })], "b");
  assert.equal((await total())[teamS1], before + 2);

  // Sommer- und Winterzeit: 19:30 Ortszeit zählt im Januar wie im Juli (anderes Team-Fenster nicht verrutscht)
  for (const date of ["2026-01-15", "2026-07-15"]) assert.equal(berlinDay(berlinAt(date, 19, 30)), date);

  // Runde vor dem Beitritt zählt nicht, Kinder anderer Klassen auch nicht, Lehrkräfte nicht
  run(w.db, "UPDATE challenge_members SET joined_at = ? WHERE student_id = ?", berlinAt(day, 13), w.ids.s5);
  const s5Team = r.teamOf("s5");
  const s5Before = (await total())[s5Team];
  round(w, "s5", berlinAt(day, 12), [ok(3, { blockId: "b" })], "b");
  assert.equal((await total())[s5Team], s5Before);
  const sum = async () => Object.values(await total()).reduce((a, b) => a + b, 0);
  const sumBefore = await sum();
  round(w, "x", berlinAt(day, 12), [ok(3)]);
  assert.equal(await sum(), sumBefore, "Kinder anderer Klassen zählen nicht");

  // Einzelpunkte werden nie ausgeliefert: nur Team-IDs als Schlüssel
  const challenge = (await r.get()).challenge;
  const pointsKeys = new Set([...Object.keys(standing.total), ...Object.keys(standing.today.points), ...Object.keys(standing.wins), ...standing.days.flatMap((d) => Object.keys(d.points))]);
  assert.deepEqual([...pointsKeys].sort(), challenge.teams.map((tm) => tm.id).sort(), "Punkte nur je Team, nie je Kind");
});

test("Tagessieg: wer das Ziel zuerst erreicht (Zeitstempel), nicht wer mehr hat; Tage und Siege", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5 });
  const day = today();
  const yesterday = addDays(day, -1);
  const teamA = r.teamOf("s1");
  const teamB = ALL_KIDS.map((k) => r.teamOf(k)).find((t) => t !== teamA)!;
  const kidB = ALL_KIDS.find((k) => r.teamOf(k) === teamB)!;

  // gestern: B erreicht 5 um 9:00, A erst um 15:00 mit mehr Punkten
  round(w, kidB, berlinAt(yesterday, 9), [ok(3), ok(2)]);
  round(w, "s1", berlinAt(yesterday, 15), [ok(3), ok(3), ok(3)]);
  // heute: A 3 Punkte um 8:00, B 3 um 9:00, A weitere 3 um 10:00 (A: 6, erreicht), B weitere 3 um 11:00
  round(w, "s1", berlinAt(day, 8), [ok(3)]);
  round(w, kidB, berlinAt(day, 9), [ok(3)]);
  round(w, "s1", berlinAt(day, 10), [ok(3, { blockId: "b" })], "b");
  round(w, kidB, berlinAt(day, 11), [ok(3, { blockId: "b" })], "b");

  const s = await r.get();
  const y = s.days.find((d) => d.date === yesterday)!;
  assert.equal(y.winner, teamB);
  assert.equal(y.wonAt, berlinAt(yesterday, 9));
  assert.equal(y.points[teamA], 9);
  assert.equal(s.today.winner, teamA);
  assert.equal(s.today.wonAt, berlinAt(day, 10));
  assert.deepEqual([s.today.points[teamA], s.today.points[teamB]], [6, 6]);
  assert.equal(s.wins[teamA], 1);
  assert.equal(s.wins[teamB], 1);
  assert.equal(s.total[teamA], 15);
  assert.equal(s.days.length, 3, "heute-3 bis heute-1");
  assert.equal(s.days.every((d) => d.date < day), true);
  assert.equal(s.days.find((d) => d.date === addDays(day, -3))!.winner, null);

  // Kind sieht dasselbe (Team-Summen), aber ohne Einzelwerte
  const view = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
  assert.equal(view.myTeam, teamA);
  assert.deepEqual(view.standing.total, s.total);
});

test("Ende: automatisch nach endsOn, vorzeitig durch die Lehrkraft; Kinder sehen Ergebnis 7 Tage", async () => {
  const w = world();
  const d = today();
  const make = async (startsOn: string, endsOn: string) => {
    const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, startsOn, endsOn });
    await w.json("t", `/api/challenges/${c.challenge.id}/start`, "POST");
    return c.challenge.id;
  };
  const fresh = await make(d, addDays(d, 2));
  const endedYesterday = await make(addDays(d, -5), addDays(d, -1));
  const endedLongAgo = await make(addDays(d, -20), addDays(d, -10));
  const edge = await make(addDays(d, -14), addDays(d, -7));
  const forming = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, startsOn: addDays(d, -9), endsOn: addDays(d, -8) });

  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${fresh}`)).challenge.state, "running");
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${endedYesterday}`)).challenge.state, "ended");
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${forming.challenge.id}`)).challenge.state, "ended", "auch eine nie gestartete");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM challenges WHERE state = 'ended' AND ended_at IS NOT NULL")!.n, 4);
  assert.equal((await w.call("t", `/api/challenges/${endedYesterday}/start`, "POST")).status, 409);

  // Kind: laufende und bis 7 Tage nach Ende (heute-7 ist noch dabei, heute-10 nicht)
  const ids = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges")).map((v) => v.standing.challenge.id);
  assert.ok(ids.includes(fresh));
  assert.ok(ids.includes(endedYesterday));
  assert.ok(ids.includes(edge));
  assert.ok(!ids.includes(endedLongAgo));
  assert.equal(ids[0], fresh, "laufende zuerst");
  assert.equal((await w.json<StudentChallengeView[]>("x", "/api/my-challenges")).length, 0, "andere Klasse");

  // vorzeitig beenden: Zeitraum endet heute; danach nicht mehr änderbar
  const ended = await w.json<ChallengeStanding>("t", `/api/challenges/${fresh}/end`, "POST");
  assert.equal(ended.challenge.state, "ended");
  assert.equal(ended.challenge.endsOn, d);
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${fresh}/end`, "POST")).challenge.state, "ended", "idempotent");

  // Liste: beendete zuletzt
  const list = await w.json<ChallengeStanding[]>("t", "/api/challenges");
  assert.equal(list.every((s) => s.challenge.state === "ended"), true);
});

test("Rechte: Lehrkraft nach Klassenzugriff, Kinder nur eigene Klasse, löschen nur eigene", async () => {
  const w = world();
  const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const id = c.challenge.id;
  // fremde Lehrkraft ohne Zugriff
  for (const [method, path] of [["GET", `/api/challenges/${id}`], ["POST", `/api/challenges/${id}/shuffle`], ["POST", `/api/challenges/${id}/start`], ["POST", `/api/challenges/${id}/end`], ["DELETE", `/api/challenges/${id}`]] as const) {
    assert.equal((await w.call("other", path, method)).status, 404, `${method} ${path}`);
  }
  assert.equal((await w.call("other", `/api/classes/${w.k5a}/challenge-prefs`)).status, 404);
  assert.equal((await w.call("other", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: false, teamMode: "random" })).status, 404);
  // nur ansehen: lesen ja, steuern nein
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k5a, w.ids.other, w.ids.t, new Date().toISOString());
  assert.equal((await w.call("other", `/api/challenges/${id}`)).status, 200);
  assert.equal((await w.json<ChallengeStanding[]>("other", "/api/challenges")).length, 1);
  assert.equal((await w.call("other", `/api/challenges/${id}/shuffle`, "POST")).status, 403);
  assert.equal((await w.call("other", `/api/challenges/${id}/end`, "POST")).status, 403);
  assert.equal((await w.call("other", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 })).status, 403);
  assert.equal((await w.call("other", `/api/challenges/${id}`, "DELETE")).status, 403);
  // Bearbeiten-Freigabe: steuern ja, fremde Challenge löschen nein
  run(w.db, "UPDATE class_shares SET access = 'edit' WHERE teacher_id = ?", w.ids.other);
  assert.equal((await w.call("other", `/api/challenges/${id}/shuffle`, "POST")).status, 200);
  assert.equal((await w.call("other", `/api/challenges/${id}`, "DELETE")).status, 403);
  // Kinder: keine Lehrkraft-Endpunkte; Kinder anderer Klassen sehen nichts
  assert.equal((await w.call("s1", `/api/challenges/${id}`)).status, 403);
  assert.equal((await w.call("s1", "/api/challenges")).status, 403);
  assert.equal((await w.call("s1", `/api/challenges/${id}/shuffle`, "POST")).status, 403);
  assert.equal((await w.call("s1", `/api/classes/${w.k5a}/challenge-prefs`)).status, 403);
  assert.equal((await w.call("t", "/api/my-challenges")).status, 403);
  assert.equal((await w.call("x", `/api/challenges/${id}/teams/${c.challenge.teams[0]!.id}/reroll`, "POST")).status, 404);
  // Namensvorschlag für alle Angemeldeten
  const suggestion = await w.json<{ name: string; icon: string }>("s1", "/api/team-name?grade=7");
  assert.ok(suggestion.name && suggestion.icon);
  assert.equal((await w.call("t", "/api/team-name?grade=11")).status, 200);
  // Kind sieht gekürzte Namen der Klasse
  const view = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
  // Kinder sehen nur die Namen des eigenen Teams (gekürzt), bei anderen Teams nur Größe, nie Mitglieder
  const mine = view.standing.challenge.teams.find((t) => t.id === view.myTeam)!;
  assert.deepEqual(Object.keys(view.names).sort(), mine.members.slice().sort());
  assert.equal(view.standing.challenge.teams.filter((t) => t.id !== view.myTeam).every((t) => t.members.length === 0 && t.size > 0), true);
  assert.ok(Object.values(view.names).every((name) => /^\S+ \S\.$/.test(name) || /^\S+$/.test(name)));
  // löschen durch Owner: Teams und Mitglieder verschwinden mit
  assert.deepEqual(await w.json("t", `/api/challenges/${id}`, "DELETE"), { ok: true });
  assert.equal((await w.call("t", `/api/challenges/${id}`)).status, 404);
  assert.equal(get<{ n: number }>(w.db, "SELECT (SELECT COUNT(*) FROM challenge_teams) + (SELECT COUNT(*) FROM challenge_members) AS n")!.n, 0);
});

test("Klasseneinstellung aus: Anlegen verboten, my-challenges leer, Beitritt gesperrt", async () => {
  const w = world();
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "self" });
  const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  assert.equal((await w.json<StudentChallengeView[]>("s1", "/api/my-challenges")).length, 1);
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: "ja", teamMode: "self" })).status, 400);
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: false, teamMode: "mix" })).status, 400);

  const off = await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: false, teamMode: "random" });
  assert.deepEqual(off, { enabled: false, teamMode: "random" });
  const denied = await w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  assert.equal(denied.status, 403);
  assert.deepEqual(await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"), []);
  assert.equal((await w.call("s1", `/api/challenges/${c.challenge.id}/join`, "POST", { teamId: c.challenge.teams[0]!.id })).status, 403);
  // die Lehrkraft sieht bestehende Challenges weiter
  assert.equal((await w.json<ChallengeStanding[]>("t", "/api/challenges")).length, 1);
  // wieder an
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "random" });
  assert.equal((await w.json<StudentChallengeView[]>("s1", "/api/my-challenges")).length, 1);
});

test("Migration 44: Tabellen vorhanden, Version 45", () => {
  const db = openDatabase(":memory:");
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "49");
  for (const table of ["class_challenge_prefs", "challenges", "challenge_teams", "challenge_members"]) {
    assert.ok(get(db, "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", table), table);
  }
});

test("Neu in die Klasse gekommene Kinder kommen bei laufender Challenge ins kleinste Team", async () => {
  const w = world();
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const id = created.challenge.id;
  await w.call("t", `/api/challenges/${id}/start`, "POST");
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k5a, w.ids.x, new Date().toISOString());
  const after = await w.json<ChallengeStanding>("t", `/api/challenges/${id}`);
  const sizes = after.challenge.teams.map((team) => team.members.length).sort();
  assert.ok(after.challenge.teams.some((team) => team.members.includes(w.ids.x)), "Neuzugang hat ein Team");
  assert.deepEqual(sizes, [5, 5], "kam ins kleinere Team");
});

// ---------------------------------------------------------------------------
// Fairness (packages/kern/docs/CHALLENGES.md, „Fairness“)

const sumOf = (map: Record<string, number>) => Object.values(map).reduce((a, b) => a + b, 0);
const logOf = (...times: string[][]) => JSON.stringify(times.map((checks) => ({ outcome: "first", steps: [{ checks: checks.map((at) => ({ at })) }] })));
function roundWithLog(w: World, kid: keyof World["ids"], at: string, items: object[], log: string, blockId = "a") {
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', ?, 1, 1, ?, 0, ?, ?, ?)", w.ids[kid], blockId, items.length, at, JSON.stringify(items), log);
}

test("Zählart Aufgaben, Thema und Standard-Jahrgang: nur Klassenjahrgang und einer darunter, mit Thema nur dessen Übungen", async () => {
  const w = world();
  const day = today();
  // Standard (kein Thema): Übungen von Jahrgang 5 und 4 zählen, Jahrgang 3 nicht
  const plain = await running(w, { dailyGoal: 1000 });
  const kid = KIDS[0]!;
  round(w, kid, berlinAt(day, 10), [ok(3)], "a");
  round(w, kid, berlinAt(day, 10), [ok(3)], "g4");
  round(w, kid, berlinAt(day, 10), [ok(3)], "g3");
  assert.equal(sumOf((await plain.get()).total), 6, "g3 zählt nicht");

  // Zählart „Aufgaben“: jede richtige Aufgabe 1, zweiter Versuch 0,5; Thema Kapitel 1 schließt Kapitel 2 aus
  const tasks = await running(w, { dailyGoal: 1000, unit: "tasks", topic: { grade: 5, chapter: "1", label: "" } });
  round(w, "s2", berlinAt(day, 11), [ok(3), ok(1), ok(2, { outcome: "second" })], "a");
  round(w, "s2", berlinAt(day, 11), [ok(3)], "c");
  const stand = await tasks.get();
  assert.equal(stand.challenge.settings.unit, "tasks");
  assert.equal(stand.challenge.settings.topic?.label, "Kapitel 1: Zahlen");
  assert.equal(sumOf(stand.total), 3.5, "1 (Runde von s1 in a, zählt auch hier) + 1 + 1 + 0,5; Kapitel 2 und Jahrgang 4 zählen nicht");
  // Prüfungen
  const bad = (settings: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings });
  assert.equal((await bad({ unit: "stunden" })).status, 400);
  assert.equal((await bad({ topic: { grade: 5, chapter: "9" } })).status, 400, "Kapitel ohne Übungen");
  assert.equal((await bad({ goalPerKid: 0 })).status, 400);
});

test("Tagesziel je Teamgröße und Höchstmenge je Kind und Tag", async () => {
  const w = world();
  const r = await running(w, {}, 2);
  const stand = await r.get();
  const sizes = Object.fromEntries(stand.challenge.teams.map((t) => [t.id, t.members.length]));
  for (const team of stand.challenge.teams) assert.equal(stand.goals[team.id], 15 * sizes[team.id]!, "Ziel je Kind mal Teamgröße");
  assert.equal(stand.challenge.settings.capPerKidDay, 30, "Standard: 2 mal Ziel je Kind");
  // ein Kind allein: höchstens 30 Punkte am Tag, auch bei sehr vielen Aufgaben in vielen Übungen
  const day = today();
  const teamS1 = r.teamOf("s1");
  for (const id of ["a", "b", "c", "g4"]) round(w, "s1", berlinAt(day, 9), Array.from({ length: 10 }, () => ok(3)), id);
  assert.equal((await r.get()).total[teamS1], 30, "Kind allein: 30 Punkte");
  // Zählart Aufgaben: Standardziel 6 je Kind, Höchstmenge 12
  const t = await running(w, { unit: "tasks" });
  const ts = await t.get();
  assert.equal(ts.challenge.settings.goalPerKid, 6);
  assert.equal(ts.challenge.settings.capPerKidDay, 12);
});

test("Zählstand je Kind: Rest bis zur Tagesgrenze, Maximum erreicht, Deckel je Übung, Thema (Server, home-cards)", async () => {
  const w = world();
  await running(w, {}, 2);
  const day = today();
  const status = async (kid: keyof World["ids"]) => (await w.json<{ challenges: StudentChallengeView[] }>(kid, "/api/home-cards")).challenges[0]!.count!;
  // noch nichts geübt: volle Tagesgrenze (30), nichts voll
  const fresh = await status("s2");
  assert.deepEqual([fresh.unit, fresh.dayCapReached, fresh.leftToday, fresh.fullBlocks], ["points", false, 30, 0]);
  // 10 Aufgaben in einer Übung: Deckel je Übung erreicht, Rest der Tagesgrenze bleibt
  round(w, "s3", berlinAt(day, 9), Array.from({ length: 10 }, () => ok(1)), "a");
  const one = await status("s3");
  assert.ok(one.leftToday! > 0 && one.leftToday! < 30, "ein Teil der Tagesgrenze ist verbraucht");
  assert.equal(one.fullBlocks, 1);
  assert.equal(one.dayCapReached, false);
  // Tagesgrenze erreicht
  for (const id of ["a", "b", "c", "g4"]) round(w, "s1", berlinAt(day, 9), Array.from({ length: 10 }, () => ok(3)), id);
  const capped = await status("s1");
  assert.equal(capped.dayCapReached, true);
  assert.equal(capped.leftToday, 0);
  // Runden außerhalb des Zeitfensters (21 Uhr) zählen nicht in den Rest
  round(w, "s4", berlinAt(day, 21), [ok(3)], "a");
  assert.equal((await status("s4")).leftToday, 30);
});

test("Player (my-count): je Übung zählt, anderes Thema, heute voll; ohne Team oder als Lehrkraft leer", async () => {
  const w = world();
  await running(w, { topic: { grade: 5, chapter: "1", label: "" } }, 2);
  const day = today();
  const counts = async (who: keyof World["ids"], blocks = "a,c") => w.json<KidBlockCount[]>(who, `/api/my-count?blocks=${blocks}`);
  const fresh = await counts("s1");
  assert.equal(fresh.length, 1);
  assert.equal(fresh[0]!.kind, "challenge");
  assert.deepEqual(fresh[0]!.blocks, { a: "zaehlt", c: "thema" }, "c liegt in Kapitel 2");
  assert.equal(fresh[0]!.dayCapReached, false);
  // Deckel je Übung erreicht: a ist heute voll
  round(w, "s1", berlinAt(day, 9), Array.from({ length: 10 }, () => ok(1)), "a");
  const after = (await counts("s1"))[0]!;
  assert.equal(after.blocks.a, "voll");
  assert.equal(after.gainedToday, 10, "10 Aufgaben Stufe 1");
  assert.equal(fresh[0]!.gainedToday, 0);
  assert.ok(after.team.name && after.team.icon, "eigenes Team für die Kopfzeile");
  assert.equal((await counts("s2"))[0]!.blocks.a, "zaehlt", "nur für dieses Kind");
  // Lehrkraft und leere Anfrage: leere Liste
  assert.deepEqual(await counts("t"), []);
  assert.deepEqual(await counts("s1", ""), []);
});

test("Mehr Schritte, mehr Punkte: Standard an (nur Punkte), an/aus, ältere Runden ohne Schrittzahl 1x, Deckel zählt Aufgaben, Flag für den Player", async () => {
  const w = world();
  const settingsOf = async (settings?: object) => (await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, ...(settings ? { settings } : {}) })).challenge.settings;
  // Standard bei neuen Challenges: an; ausdrücklich aus oder null: nichts gespeichert; Aufgaben: kein Eintrag; Unsinn: 400
  assert.equal((await settingsOf()).weightSteps, true);
  assert.equal((await settingsOf({ weightSteps: true })).weightSteps, true);
  assert.equal((await settingsOf({ weightSteps: false })).weightSteps, undefined);
  assert.equal((await settingsOf({ weightSteps: null })).weightSteps, undefined, "null: wie aus");
  assert.equal((await settingsOf({ unit: "tasks" })).weightSteps, undefined, "Zählart Aufgaben: unverändert");
  assert.equal((await w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings: { weightSteps: "ja" } })).status, 400);

  // nur vor dem Start änderbar
  const forming = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const off = await w.json<ChallengeStanding>("t", `/api/challenges/${forming.challenge.id}`, "PATCH", { settings: { weightSteps: false } });
  assert.equal(off.challenge.settings.weightSteps, undefined);
  const on = await w.json<ChallengeStanding>("t", `/api/challenges/${forming.challenge.id}`, "PATCH", { settings: { weightSteps: true } });
  assert.equal(on.challenge.settings.weightSteps, true);
  assert.equal((await w.call("t", `/api/challenges/${forming.challenge.id}`, "PATCH", { settings: { weightSteps: "ja" } })).status, 400);

  const day = today();
  const withSteps = await running(w, { dailyGoal: 1000, capPerBlock: 3 });
  const total = async (r: { get(): Promise<ChallengeStanding> }, kid: keyof World["ids"], rr: { teamOf(k: keyof World["ids"]): string }) => (await r.get()).total[rr.teamOf(kid)];
  // Stufe 2 mit 2 Schritten = 3, Stufe 3 mit 3 Schritten, 2. Versuch = 3, Stufe 1 mit 5 Schritten = 2, Stufe 2 ohne Angabe (ältere Runde) = 2
  round(w, "s1", berlinAt(day, 10), [ok(2, { steps: 2 }), ok(3, { steps: 3, outcome: "second" }), ok(1, { steps: 5 }), ok(2)]);
  // Deckel je Übung: 3 Aufgaben (die vierte, Stufe 2 ohne Angabe, fällt weg): 3 + 3 + 2
  assert.equal(await total(withSteps, "s1", withSteps), 8);
  // Zwillinge, falsche Aufgaben und Aufgaben anderer Übungen: Zwilling zählt nie, falsche nie
  round(w, "s1", berlinAt(day, 11), [ok(3, { steps: 3, twin: true }), { level: 3, outcome: "failed", steps: 3 }, ok(2, { steps: 3, blockId: "b" })], null, "worksheet");
  assert.equal(await total(withSteps, "s1", withSteps), 12, "Übung b: Stufe 2 mal 2");
  // Player: Flag und gewonnene Punkte heute
  const mine = (await w.json<KidBlockCount[]>("s1", "/api/my-count?blocks=a,b"))[0]! as KidBlockCount & { weightSteps?: boolean };
  assert.equal(mine.weightSteps, true);
  assert.equal(mine.gainedToday, 12);

  // Höchstmenge je Kind und Tag zählt Punkte (gewichtet): Ziel 4 ergibt Höchstmenge 8
  const capped = await running(w, { goalPerKid: 4 });
  run(w.db, "DELETE FROM results");   // Runden gelten für alle Challenges der Klasse: nur die von s2 soll zählen
  round(w, "s2", berlinAt(day, 10), [ok(3, { steps: 3 }), ok(3, { steps: 3 })], "c");
  assert.equal(await total(capped, "s2", capped), 8, "6 + Rest 2");

  // ältere Challenge ohne Feld (aus): Schrittzahl ändert nichts, auch kein Flag im Player
  const old = await running(w, { dailyGoal: 1000, weightSteps: false });
  run(w.db, "DELETE FROM results");
  round(w, "s3", berlinAt(day, 10), [ok(2, { steps: 3 }), ok(3, { steps: 2 })]);
  assert.equal(await total(old, "s3", old), 5);
  // Zählart Aufgaben: jede richtige 1, Schrittzahl ohne Wirkung
  const tasks = await running(w, { unit: "tasks", weightSteps: true });
  assert.equal(tasks.started.challenge.settings.weightSteps, undefined);
  assert.equal(await total(tasks, "s3", tasks), 2);
});

test("Zählstand je Kind: Themenregel steht im Text (Thema bzw. Jahrgangsregel ohne Thema)", async () => {
  const w = world();
  await running(w, { topic: { grade: 5, chapter: "1", label: "" } });
  const count = (await w.json<{ challenges: StudentChallengeView[] }>("s1", "/api/home-cards")).challenges[0]!.count!;
  assert.match(count.topicText ?? "", /^Es zählen nur Übungen aus .+\.$/);
  const plain = world();
  await running(plain);
  const none = (await plain.json<{ challenges: StudentChallengeView[] }>("s1", "/api/home-cards")).challenges[0]!.count!;
  assert.match(none.topicText ?? "", /Jahrgangs/);
});

test("Mindestgröße 3 und Teamgröße bei Selbstwahl: höchstens aufgerundet Kinder durch Teams", async () => {
  const w = world();
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "self" });
  const bad = await w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 4 });
  assert.equal(bad.status, 400, "4 Teams brauchen 12 Kinder");
  const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const [a, b] = c.challenge.teams;
  const joins = (kid: keyof World["ids"], team: string) => w.call(kid, `/api/challenges/${c.challenge.id}/join`, "POST", { teamId: team });
  // 9 Kinder, 2 Teams: höchstens 5 je Team
  for (const kid of ["s1", "s2", "s3", "s4", "s5"] as const) assert.equal((await joins(kid, a!.id)).status, 200);
  assert.equal((await joins("e1", a!.id)).status, 409, "Team voll");
  assert.equal((await joins("e1", b!.id)).status, 200);
  // Start nur, wenn jedes Team mindestens 3 Kinder hat (die übrigen werden verteilt): 5 + 1 und 3 ohne Team → 5 und 4
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${c.challenge.id}/start`, "POST");
  assert.deepEqual(started.challenge.teams.map((t) => t.members.length).sort(), [4, 5]);
  // Lehrkraft verteilt von Hand 2 gegen 7: Start verweigert
  const c2 = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, teamMode: "random" });
  const [x, y] = c2.challenge.teams;
  const mem = (list: (keyof World["ids"])[]) => list.map((k) => w.ids[k]);
  await w.call("t", `/api/challenges/${c2.challenge.id}/teams`, "PUT", { teams: [
    { id: x!.id, name: "Eins", icon: x!.icon, members: mem(["s1", "s2"]) },
    { id: y!.id, name: "Zwei", icon: y!.icon, members: mem(["s3", "s4", "s5", "e1", "e2", "e3", "e4"]) },
  ] });
  assert.equal((await w.call("t", `/api/challenges/${c2.challenge.id}/start`, "POST")).status, 409);
});

test("Kinder-Antwort: Mitglieder nur im eigenen Team, ganze Zahlen, kein wonAt; Lehrkraft sieht alles", async () => {
  const w = world();
  await running(w, { dailyGoal: 3 });
  const day = today();
  round(w, "s1", berlinAt(day, 9), [ok(2, { outcome: "second" }), ok(1), ok(1)]);
  const view = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
  const mine = view.standing.challenge.teams.find((t) => t.id === view.myTeam)!;
  const others = view.standing.challenge.teams.filter((t) => t.id !== view.myTeam);
  assert.ok(mine.members.includes(w.ids.s1));
  assert.ok(others.every((t) => t.members.length === 0 && t.size > 0));
  assert.equal(view.standing.today.points[mine.id], 3, "1 + 1 + 1 (zweiter Versuch halb)");
  const half = await running(w, { dailyGoal: 50 });
  round(w, "s3", berlinAt(day, 9), [ok(1, { outcome: "second" })], "b");
  const views = await w.json<StudentChallengeView[]>("s3", "/api/my-challenges");
  const v = views.find((x) => x.standing.challenge.id === half.id)!;
  assert.ok(Object.values(v.standing.today.points).every(Number.isInteger), "ganze Zahlen für Kinder");
  assert.ok(Object.values(v.standing.total).every(Number.isInteger));
  assert.equal(v.standing.today.wonAt, null);
  assert.ok(v.standing.days.every((d) => d.wonAt === null));
  const teacher = await half.get();
  assert.equal(sumOf(teacher.today.points), 3.5, "Lehrkraft sieht die genaue Zahl (mit der halben Aufgabe)");
  assert.ok(teacher.challenge.teams.every((t) => t.members.length > 0));
});

test("Austritt: das Kind fällt sofort ganz heraus (Teamgröße, Ziel, Punkte), abgeschlossene Tage und Tagessiege bleiben", async () => {
  const w = world();
  const day = today();
  const yesterday = addDays(day, -1);
  // Ziel 1 je Kind: das Team von s1 gewinnt gestern mit s1 allein
  const r = await running(w, { goalPerKid: 1, capPerKidDay: 100, fromHour: 0, toHour: 24 });
  const team = r.teamOf("s1");
  round(w, "s1", berlinAt(yesterday, 10), [ok(3), ok(3), ok(3), ok(3), ok(3), ok(3)]);
  round(w, "s1", berlinAt(day, 9), [ok(3)], "b");
  const before = await r.get();
  const size = before.challenge.teams.find((t) => t.id === team)!.size;
  assert.equal(before.days.find((d) => d.date === yesterday)!.winner, team, "gestern gewonnen");
  assert.equal(before.total[team], 21);
  assert.equal(before.goals[team], size);

  // Austritt ohne dass jemand die Seite geöffnet hat: der Aufruf vor dem Löschen schreibt gestern fest
  run(w.db, "UPDATE challenges SET frozen_json = NULL");
  beforeLeavingClass(w.db, w.k5a, w.ids.s1);
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.s1, w.k5a);
  const after = await r.get();
  const afterTeam = after.challenge.teams.find((t) => t.id === team)!;
  assert.equal(afterTeam.size, size - 1, "Teamgröße sinkt sofort");
  assert.equal(afterTeam.members.includes(w.ids.s1), false);
  assert.equal(after.goals[team], size - 1, "Tagesziel heute richtet sich nach der neuen Größe");
  assert.equal(after.today.points[team], 0, "seine Punkte von heute zählen nicht mehr");
  const gone = after.days.find((d) => d.date === yesterday)!;
  assert.equal(gone.winner, team, "Tagessieg von gestern bleibt");
  assert.equal(gone.points[team], 18, "Punkte von gestern bleiben");
  assert.equal(gone.goals![team], size, "Ziel von gestern bleibt");
  assert.equal(after.wins[team], 1);
  assert.equal(get(w.db, "SELECT 1 FROM challenge_members WHERE student_id = ?", w.ids.s1), undefined, "Platz im Team ist weg");
});

test("Austritt per Lesezugriff: auch ohne Aufruf bleibt ein schon gelesener Tag, wie er war", async () => {
  const w = world();
  const r = await running(w, { fromHour: 0, toHour: 24 });
  const team = r.teamOf("s1");
  round(w, "s1", berlinAt(addDays(today(), -1), 10), [ok(3)]);
  const before = (await r.get()).days.find((d) => d.date === addDays(today(), -1))!;
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.s1, w.k5a);
  const after = (await r.get()).days.find((d) => d.date === addDays(today(), -1))!;
  assert.deepEqual(after, before);
  assert.equal(after.points[team], 3);
});

test("Festschreiben schlägt fehl (z. B. Datenbank gesperrt): Kinder und Lehrkraft sehen die Challenge trotzdem", async () => {
  const w = world();
  const r = await running(w, { fromHour: 0, toHour: 24 });
  const team = r.teamOf("s1");
  round(w, "s1", berlinAt(addDays(today(), -1), 10), [ok(3)]);
  run(w.db, "CREATE TRIGGER kein_festschreiben BEFORE UPDATE OF frozen_json ON challenges BEGIN SELECT RAISE(ABORT, 'gesperrt'); END");
  const original = console.error;
  console.error = () => {};
  try {
    const res = await w.call("t", `/api/challenges/${r.id}`);
    assert.equal(res.status, 200);
    const standing = await res.json() as ChallengeStanding;
    assert.equal(standing.days.find((d) => d.date === addDays(today(), -1))!.points[team], 3, "berechneter Stand wird gezeigt");
    const views = await w.json<StudentChallengeView[]>("s1", "/api/my-challenges");
    assert.deepEqual(views.map((v) => v.standing.challenge.id), [r.id], "Kind sieht die Challenge");
  } finally { console.error = original; }
  assert.equal(get<{ f: string | null }>(w.db, "SELECT frozen_json AS f FROM challenges WHERE id = ?", r.id)!.f, null, "nichts festgeschrieben");
});

test("Festschreiben schlägt fehl beim Bearbeiten oder beim Austritt: die Änderung bricht ab, nichts geht verloren", async () => {
  const w = world();
  const r = await running(w, { fromHour: 0, toHour: 24 });
  round(w, "s1", berlinAt(addDays(today(), -1), 10), [ok(3)]);
  const settingsBefore = get<{ s: string }>(w.db, "SELECT settings_json AS s FROM challenges WHERE id = ?", r.id)!.s;
  run(w.db, "CREATE TRIGGER kein_festschreiben BEFORE UPDATE OF frozen_json ON challenges BEGIN SELECT RAISE(ABORT, 'gesperrt'); END");
  const original = console.error;
  console.error = () => {};
  try {
    const res = await w.call("t", `/api/challenges/${r.id}`, "PATCH", { title: "Neu", settings: { goalPerKid: 50 } });
    assert.ok(res.status >= 500, "Bearbeiten bricht ab");
    beforeLeavingClass(w.db, w.k5a, w.ids.s1);
  } finally { console.error = original; }
  const after = get<{ s: string; t: string }>(w.db, "SELECT settings_json AS s, title AS t FROM challenges WHERE id = ?", r.id)!;
  assert.equal(after.s, settingsBefore, "Regeln unverändert");
  assert.notEqual(after.t, "Neu", "Titel unverändert");
  assert.ok(get(w.db, "SELECT 1 FROM challenge_members WHERE student_id = ?", w.ids.s1), "ohne Festschreiben bleibt der Platz im Team");
});

test("Beitritt (zufällig): kleinstes Team, Punkte ab dem Beitrittstag, Tagesziel nach der Teamgröße des jeweiligen Tages", async () => {
  const w = world();
  const day = today();
  const yesterday = addDays(day, -1);
  const r = await running(w, { fromHour: 0, toHour: 24 });
  const sizes = Object.fromEntries(r.started.challenge.teams.map((t) => [t.id, t.members.length]));
  const small = Object.keys(sizes).find((id) => sizes[id] === 4)!;
  // x kommt heute neu in die 5a und hat gestern und heute geübt
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k5a, w.ids.x, berlinAt(day, 8));
  round(w, "x", berlinAt(yesterday, 10), [ok(3)]);
  round(w, "x", berlinAt(day, 6, 30), [ok(3)], "b");
  const after = await r.get();
  const team = after.challenge.teams.find((t) => t.id === small)!;
  assert.equal(team.members.includes(w.ids.x), true, "ins kleinste Team");
  assert.deepEqual(after.challenge.teams.map((t) => t.size).sort(), [5, 5]);
  assert.equal(after.today.points[small], 3, "heute zählt (auch vor der Uhrzeit des Beitritts, ab dem Tag), gestern nicht");
  assert.equal(after.total[small], 3);
  const gone = after.days.find((d) => d.date === yesterday)!;
  assert.equal(gone.points[small], 0, "Runde von gestern zählt nicht");
  assert.equal(gone.goals![small], 15 * 4, "Ziel gestern: Teamgröße ohne x");
  assert.equal(after.goals[small], 15 * 5, "Ziel heute: mit x");
  assert.equal(after.today.goals![small], 15 * 5);
});

test("Beitritt (Kinder wählen selbst): das neue Kind wählt auf seiner Karte, voll ist voll, Wechseln gibt es nicht mehr", async () => {
  const w = world();
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, teamMode: "self", startsOn: today(), endsOn: addDays(today(), 3) });
  const id = created.challenge.id;
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${id}/start`, "POST");
  const bySize = [...started.challenge.teams].sort((a, b) => a.size - b.size);
  assert.deepEqual(bySize.map((t) => t.size), [4, 5]);
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'manual', ?)", w.k5a, w.ids.x, new Date().toISOString());
  const view = (await w.json<StudentChallengeView[]>("x", "/api/my-challenges"))[0]!;
  assert.equal(view.myTeam, null, "kein automatisches Team");
  // Obergrenze aufgerundet 10 / 2 = 5: das Team mit 5 ist voll
  assert.equal((await w.call("x", `/api/challenges/${id}/join`, "POST", { teamId: bySize[1]!.id })).status, 409);
  const joined = await w.json<StudentChallengeView>("x", `/api/challenges/${id}/join`, "POST", { teamId: bySize[0]!.id });
  assert.equal(joined.myTeam, bySize[0]!.id);
  assert.equal(joined.standing.challenge.teams.find((t) => t.id === bySize[0]!.id)!.size, 5);
  assert.equal((await w.call("x", `/api/challenges/${id}/join`, "POST", { teamId: bySize[1]!.id })).status, 409, "laufende Challenge: kein Wechsel");
  // auch ein Kind, das schon ein Team hat, kann nicht mehr wechseln
  const s1Team = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!.myTeam;
  assert.equal((await w.call("s1", `/api/challenges/${id}/join`, "POST", { teamId: bySize.find((t) => t.id !== s1Team)!.id })).status, 409);
});

test("Bearbeiten: Titel, Ende, Zeitfenster und Tagesziel auch während sie läuft; Thema, Zählart und Beginn sind fest", async () => {
  const w = world();
  const day = today();
  const r = await running(w, {});
  const patch = (body: object, who: keyof World["ids"] = "t") => w.call(who, `/api/challenges/${r.id}`, "PATCH", body);
  for (const locked of [{ startsOn: day }, { settings: { unit: "tasks" } }, { settings: { topics: [] } }, { settings: { capPerBlock: 5 } }, { teamCount: 3 }]) {
    const res = await patch(locked);
    assert.equal(res.status, 409, JSON.stringify(locked));
    assert.match(((await res.json()) as { error: string }).error, /fest/);
  }
  assert.equal((await patch({ endsOn: addDays(day, -1) })).status, 400, "Ende nicht vor heute");
  assert.equal((await patch({ endsOn: addDays(day, 100) })).status, 400, "zu lang");
  assert.equal((await patch({ settings: { fromHour: 20, toHour: 8 } })).status, 400);
  assert.equal((await patch({ title: "  " })).status, 400);
  assert.equal((await patch({ title: "Neu" }, "s1")).status, 403);
  assert.equal((await patch({ title: "Neu" }, "other")).status, 404);
  const done = await w.json<ChallengeStanding>("t", `/api/challenges/${r.id}`, "PATCH", { title: "  Neuer   Titel ", endsOn: addDays(day, 10), settings: { fromHour: 6, toHour: 22, goalPerKid: 20 } });
  assert.equal(done.challenge.title, "Neuer Titel");
  assert.equal(done.challenge.endsOn, addDays(day, 10));
  assert.deepEqual([done.challenge.settings.fromHour, done.challenge.settings.toHour, done.challenge.settings.goalPerKid, done.challenge.settings.capPerKidDay], [6, 22, 20, 40], "Höchstmenge folgt dem Ziel");
  assert.equal(done.challenge.startsOn, r.started.challenge.startsOn);
  assert.equal(done.challenge.teams.length, 2);
  // beendet: keine Änderung mehr
  await w.call("t", `/api/challenges/${r.id}/end`, "POST");
  assert.equal((await patch({ title: "Noch mal" })).status, 409);
  // vor dem Start: ebenfalls änderbar
  const forming = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2 });
  const changed = await w.json<ChallengeStanding>("t", `/api/challenges/${forming.challenge.id}`, "PATCH", { endsOn: addDays(day, 12) });
  assert.equal(changed.challenge.endsOn, addDays(day, 12));
  assert.equal(changed.challenge.state, "forming");
});

test("Bearbeiten wirkt ab heute: abgeschlossene Tage behalten Zeitfenster, Ziel und Sieger der alten Regel", async () => {
  const w = world();
  const day = today();
  const yesterday = addDays(day, -1);
  const r = await running(w, { goalPerKid: 1, capPerKidDay: 100 });
  const team = r.teamOf("s1");
  // gestern: 10:00 zählt (Fenster 7 bis 20) und gewinnt (6 Punkte, Ziel 1 je Kind), 22:00 zählt nicht; heute: 22:00 zählt erst mit dem neuen Fenster
  round(w, "s1", berlinAt(yesterday, 10), [ok(3), ok(3), ok(3), ok(3), ok(3), ok(3)]);
  round(w, "s1", berlinAt(yesterday, 22), [ok(3)], "b");
  round(w, "s1", berlinAt(day, 22), [ok(3)], "c");
  assert.equal((await r.get()).total[team], 18);
  assert.equal((await r.get()).today.points[team], 0);
  const done = await w.json<ChallengeStanding>("t", `/api/challenges/${r.id}`, "PATCH", { settings: { toHour: 24, goalPerKid: 100 } });
  const old = done.days.find((d) => d.date === yesterday)!;
  assert.equal(old.points[team], 18, "gestern: die Runde um 22 Uhr zählt auch jetzt nicht");
  assert.equal(old.winner, team, "Tagessieg bleibt, obwohl das neue Ziel höher wäre");
  assert.equal(old.goals![team], done.challenge.teams.find((t) => t.id === team)!.size, "gestern galt Ziel 1 je Kind");
  assert.equal(done.today.points[team], 3, "heute gilt das neue Zeitfenster");
  assert.equal(done.goals[team], 100 * done.challenge.teams.find((t) => t.id === team)!.size);
  assert.equal(done.wins[team], 1);
});

test("Spalten für festgeschriebene Tage sind da", () => {
  const db = openDatabase(":memory:");
  const has = (table: string, column: string) => (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).some((c) => c.name === column);
  assert.ok(has("challenges", "frozen_json") && has("duels", "frozen_json") && has("duels", "edited_json"));
});

test("Plausibilität: zu schnelle Aufgaben (unter 3 s) und zurückgehaltene Runden (über 1 h) zählen nicht", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 1000 });
  const day = today();
  const at = berlinAt(day, 12);
  const t = (sec: number) => new Date(Date.parse(at) + sec * 1000).toISOString();
  // Aufgabe 1 bei 0 s, Aufgabe 2 nach 10 s, Aufgabe 3 nur 1 s später: Aufgabe 3 zählt nicht
  roundWithLog(w, "s1", t(30), [ok(2), ok(2), ok(2)], logOf([t(0)], [t(10)], [t(11)]));
  assert.equal(sumOf((await r.get()).total), 4);
  // Runde, deren Protokoll mehr als 1 Stunde vor dem Speichern beginnt: zählt nicht
  roundWithLog(w, "s2", t(4000), [ok(3), ok(3)], logOf([t(0)], [t(20)]));
  assert.equal(sumOf((await r.get()).total), 4);
  // ohne Protokoll lässt sich nichts prüfen: zählt
  round(w, "s3", at, [ok(3)]);
  assert.equal(sumOf((await r.get()).total), 7);
});

test("Keine Rundenbremse: auch die 21. Runde in einer Stunde wird gespeichert", async () => {
  const w = world();
  const now = new Date().toISOString();
  for (let i = 0; i < 20; i++) round(w, "s1", now, [ok(1)]);
  const res = await w.call("s1", "/api/results", "POST", { kind: "block", level: 1, blockId: "a", items: [{ level: 1, outcome: "first" }] });
  assert.equal(res.status, 200, "die 21. Runde wird gespeichert");
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM results WHERE user_id = ?", w.ids.s1)?.n ?? 0, 21);
  // andere Kinder sind nicht betroffen
  const other = await w.call("s2", "/api/results", "POST", { kind: "block", level: 1, blockId: "a", items: [{ level: 1, outcome: "first" }] });
  assert.equal(other.status, 200);
});

// ---------------------------------------------------------------------------
// „Zufällig, ausgewogen“

test("Ausgewogen: Standard ohne Einstellung, Speichern und Lesen, bestehende random bleiben ganz zufällig", async () => {
  const w = world();
  assert.equal((await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`)).teamMode, "random", "bestehende Zeile bleibt");
  run(w.db, "DELETE FROM class_challenge_prefs");
  assert.deepEqual(await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`), { enabled: false, teamMode: "balanced" });
  const saved = await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "balanced" });
  assert.deepEqual(saved, { enabled: true, teamMode: "balanced" });
  const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 3 });
  assert.equal(c.challenge.teamMode, "balanced");
  assert.equal("balanced" in c.challenge.settings, false, "kein Zusatzfeld in den Einstellungen");
  assert.equal(get<{ team_mode: string }>(w.db, "SELECT team_mode FROM challenges WHERE id = ?", c.challenge.id)!.team_mode, "random");
  assert.equal((await w.json<ClassChallengePrefs>("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "random" })).teamMode, "random");
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "mixed" })).status, 400);
  const plain = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 3 });
  assert.equal(plain.challenge.teamMode, "random");
});

test("Ausgewogen: starke und schwache Kinder gleichmäßig verteilt, Neu mischen ergibt andere Teams, keine Stärkewerte in Antworten", async () => {
  const w = world();
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "balanced" });
  // Stärke 1 bis 9: Kind k hat an k Tagen der letzten Wochen je einen Punkt gesammelt
  const order = ["s1", "s2", "s3", "s4", "s5", "e1", "e2", "e3", "e4"] as const;
  order.forEach((kid, index) => { for (let day = 1; day <= index + 1; day++) round(w, kid, berlinAt(addDays(today(), -day), 12), [ok(1)]); });
  const rank = new Map(order.map((kid, index) => [w.ids[kid], index]));
  const groupOf = (id: string) => Math.floor(rank.get(id)! / 3);
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 3 });
  const signatures = new Set<string>();
  let current = created;
  for (let run_ = 0; run_ < 15; run_++) {
    for (const team of current.challenge.teams) {
      assert.deepEqual(team.members.map(groupOf).sort(), [0, 1, 2], "je Team ein Kind aus jeder Stärke-Gruppe");
    }
    signatures.add(current.challenge.teams.map((t) => t.members.slice().sort().join("+")).sort().join("|"));
    current = await w.json<ChallengeStanding>("t", `/api/challenges/${created.challenge.id}/shuffle`, "POST");
  }
  assert.ok(signatures.size > 3, `verschiedene Teams bei mehreren Läufen (${signatures.size})`);
  // keine Stärkewerte oder Ränge in Antworten, nichts gespeichert
  const text = JSON.stringify([current, await w.json("t", "/api/challenges"), await w.json("s1", "/api/my-challenges")]);
  assert.equal(/strength|staerke|rank|rang/i.test(text), false);
  const tables = get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM sqlite_master WHERE sql LIKE '%strength%'")!.n;
  assert.equal(tables, 0);
});

test("Ausgewogen: Kinder ohne Daten kommen in die mittlere Gruppe, Teamgrößen unterscheiden sich um höchstens 1", async () => {
  const w = world();
  await w.json("t", `/api/classes/${w.k5a}/challenge-prefs`, "PUT", { enabled: true, teamMode: "balanced" });
  round(w, "s1", berlinAt(addDays(today(), -2), 12), [ok(3)]);
  round(w, "s2", berlinAt(addDays(today(), -2), 12), [ok(1)]);
  for (const count of [2, 3]) {
    const c = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: count });
    const sizes = c.challenge.teams.map((t) => t.members.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${count} Teams: ${sizes}`);
    assert.equal(sizes.reduce((a, b) => a + b, 0), 9);
  }
});

test("Themenliste bei Team-Challenges: Kapitel und Abschnitt zählen, Rest nicht; altes topic wird zur Liste", async () => {
  const w = world();
  const day = today();
  const r = await running(w, { dailyGoal: 1000, topics: [{ grade: 5, chapter: "1", section: "1.1" }, { grade: 5, chapter: "2" }] });
  const stand = await r.get();
  assert.equal(stand.challenge.settings.topics!.length, 2);
  assert.equal(stand.challenge.settings.topicsLabel, "Kapitel 2 komplett · 1.1");
  round(w, "s1", berlinAt(day, 10), [ok(2)], "a");
  round(w, "s1", berlinAt(day, 10), [ok(2)], "c");
  round(w, "s1", berlinAt(day, 10), [ok(2)], "g4");
  assert.equal(sumOf((await r.get()).total), 4, "a und c zählen, g4 nicht");
  const bad = (settings: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings });
  assert.equal((await bad({ topics: [{ grade: 5, chapter: "1" }, { grade: 4, chapter: "1" }] })).status, 400, "verschiedene Bücher");
  assert.equal((await bad({ topics: "nein" })).status, 400);
  // altes Einzel-topic
  run(w.db, "UPDATE challenges SET settings_json = ? WHERE id = ?", JSON.stringify({ dailyGoal: 1000, topic: { grade: 5, chapter: "2", label: "Kapitel 2: Brüche" } }), r.id);
  const old = await r.get();
  assert.deepEqual(old.challenge.settings.topics!.map((t) => t.chapter), ["2"]);
  assert.equal(sumOf(old.total), 2, "nur Kapitel 2 (Übung c)");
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

test("Datenbank gesperrt (anderer Schreiber): Startseite und my-challenges liefern die Challenge trotzdem", async () => {
  let id = "";
  let team = "";
  await withLockedDb(world, async (w) => {
    const r = await running(w, { fromHour: 0, toHour: 24 });
    id = r.id;
    team = r.teamOf("s1");
    round(w, "s1", berlinAt(addDays(today(), -1), 10), [ok(3)]);   // gestern: wird beim Lesen festgeschrieben
  }, async (w) => {
    // settleChallenges schreibt bei jedem Lesen (UPDATE und DELETE, auch ohne Treffer): das scheitert jetzt
    assert.throws(() => run(w.db, "UPDATE challenges SET title = title WHERE 0"), /locked|busy/i, "die Sperre greift auch für UPDATE ohne Treffer");
    const res = await w.call("s1", "/api/home-cards");
    assert.equal(res.status, 200);
    const home = await res.json() as { challenges: StudentChallengeView[] };
    assert.deepEqual(home.challenges.map((v) => v.standing.challenge.id), [id], "Startseite zeigt die Challenge");
    assert.equal(home.challenges[0]!.standing.days.find((d) => d.date === addDays(today(), -1))!.points[team], 3, "berechneter Stand");
    const views = await w.json<StudentChallengeView[]>("s2", "/api/my-challenges");
    assert.deepEqual(views.map((v) => v.standing.challenge.id), [id], "my-challenges zeigt sie auch");
    assert.equal((await w.call("t", "/api/challenges")).status, 200, "Liste der Lehrkraft");
    const detail = await w.call("t", `/api/challenges/${id}`);
    assert.equal(detail.status, 200, "Detailseite der Lehrkraft");
    assert.equal(((await detail.json()) as { challenge: { id: string } }).challenge.id, id);
    const res2 = await w.call("t", `/api/challenges/${id}`, "DELETE");
    assert.ok(res2.status >= 500, "Löschen bleibt streng und bricht ab");
  });
});

// ---------------------------------------------------------------------------
// Geheime Phase (Uhr als Parameter `now`: studentChallenges, classChallengeViews, challengeStanding, revealChallenge)

/** Kind-Sicht und Lehrkraft-Sicht zu einem Zeitpunkt */
function secretViews(w: World, id: string, now: Date) {
  const user = (kid: keyof World["ids"]) => get<UserRow>(w.db, "SELECT * FROM users WHERE id = ?", w.ids[kid])!;
  const kid = (who: keyof World["ids"] = "s1") => studentChallenges(w.db, catalog, user(who), false, now).find((v) => v.standing.challenge.id === id)!;
  const teacher = () => challengeStanding(w.db, catalog, id, now);
  const preview = () => classChallengeViews(w.db, catalog, w.k5a, now).find((v) => v.standing.challenge.id === id)!;
  return { kid, teacher, preview };
}

test("Geheime Phase: Kind sieht den eingefrorenen Stand und keinen Tagessieg, Lehrkraft alles plus secret; Auflösung um revealHour", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, capPerKidDay: 10, secretFromHour: 18 });
  const day = today();
  const tomorrow = addDays(day, 1);
  const teamA = r.teamOf("s1");
  const teamB = ALL_KIDS.map((k) => r.teamOf(k)).find((t) => t !== teamA)!;   // alle 9 Kinder: beide Teams kommen sicher vor
  const kidB = ALL_KIDS.find((k) => r.teamOf(k) === teamB)!;
  round(w, "s1", berlinAt(day, 10), [ok(2)]);
  round(w, kidB, berlinAt(day, 17), [ok(3)]);
  round(w, "s1", berlinAt(day, 19), [ok(3, { blockId: "b" })], "b");   // A erreicht das Ziel in der geheimen Phase
  round(w, kidB, berlinAt(day, 19, 30), [ok(3, { blockId: "b" })], "b");
  const secret = { day, since: berlinAt(day, 18), revealAt: berlinAt(tomorrow, 8) };

  // vor 18 Uhr: noch keine Phase
  const before = secretViews(w, r.id, new Date(berlinAt(day, 17, 30)));
  assert.equal(before.kid().secret, undefined);
  assert.equal(before.teacher().secret, undefined);

  // 21 Uhr: Phase läuft
  const evening = secretViews(w, r.id, new Date(berlinAt(day, 21)));
  const kid = evening.kid();
  assert.deepEqual(kid.secret, secret);
  assert.equal(kid.standing.secret, undefined, "secret steht in der Kinderansicht außen, nicht im standing");
  assert.deepEqual([kid.standing.today.points[teamA], kid.standing.today.points[teamB]], [2, 3], "nur Runden bis 18 Uhr");
  assert.equal(kid.standing.today.winner, null);
  assert.equal(kid.standing.today.wonAt, null);
  assert.deepEqual([kid.standing.total[teamA], kid.standing.total[teamB]], [2, 3]);
  assert.deepEqual([kid.standing.wins[teamA], kid.standing.wins[teamB]], [0, 0]);
  const user = get<UserRow>(w.db, "SELECT * FROM users WHERE id = ?", w.ids.s1)!;
  const evNow = new Date(berlinAt(day, 21));
  assert.deepEqual(kidBlockCounts(w.db, catalog, user, ["a"], evNow).find((c) => c.id === r.id)?.secret, secret, "my-count meldet die Phase");
  assert.equal(kidBlockCounts(w.db, catalog, user, ["a"], new Date(berlinAt(day, 17))).find((c) => c.id === r.id)?.secret, undefined);
  assert.equal(kid.count?.leftToday, 5, "persönlicher Wert bleibt ehrlich: 10 Deckel minus 5 geholte Punkte");
  const teacher = evening.teacher();
  assert.deepEqual(teacher.secret, secret);
  assert.deepEqual([teacher.today.points[teamA], teacher.today.points[teamB]], [5, 6]);
  assert.equal(teacher.today.winner, teamA);
  assert.equal(teacher.wins[teamA], 1);
  assert.deepEqual(evening.preview().secret, secret, "Kindersicht der Lehrkraft verdeckt ebenso");
  assert.equal(evening.preview().standing.today.winner, null);

  // nach Mitternacht: der Tag ist festgeschrieben, aber frozen_json verrät nichts; die Kinder sehen ihn weiter verdeckt
  const night = secretViews(w, r.id, new Date(berlinAt(tomorrow, 6)));
  const nightKid = night.kid();
  const hiddenDay = nightKid.standing.days.find((d) => d.date === day)!;
  assert.equal(hiddenDay.winner, null);
  assert.deepEqual([hiddenDay.points[teamA], hiddenDay.points[teamB]], [2, 3]);
  assert.equal(nightKid.standing.wins[teamA], 0);
  const frozenKeys = () => Object.keys((JSON.parse(get<{ frozen_json: string | null }>(w.db, "SELECT frozen_json FROM challenges WHERE id = ?", r.id)!.frozen_json ?? "{\"days\":{}}") as { days: object }).days);
  assert.equal(frozenKeys().includes(day), false, "der verdeckte Tag wird von der Kinderansicht nicht festgeschrieben");
  assert.equal(night.teacher().days.find((d) => d.date === day)!.winner, teamA, "Lehrkraft sieht den Sieger");
  assert.equal(frozenKeys().includes(day), true, "die Lehrkraft-Ansicht schreibt den vollständigen Tag fest");
  const again = night.kid();
  assert.equal(again.standing.days.find((d) => d.date === day)!.winner, null, "auch festgeschrieben bleibt er für Kinder verdeckt");
  assert.deepEqual(again.secret, secret);

  // 8 Uhr: automatische Auflösung
  const morning = secretViews(w, r.id, new Date(berlinAt(tomorrow, 8)));
  const open = morning.kid();
  assert.equal(open.secret, undefined);
  assert.equal(open.standing.days.find((d) => d.date === day)!.winner, teamA);
  assert.deepEqual([open.standing.total[teamA], open.standing.total[teamB]], [5, 6]);
  assert.equal(open.standing.wins[teamA], 1);
  assert.equal(morning.teacher().secret, undefined);
});

test("Geheime Phase: die Lehrkraft deckt auf (POST reveal), Rechte, ohne verdeckten Tag ändert sich nichts", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, secretFromHour: 18, revealHour: 10 });
  const day = today();
  const teamA = r.teamOf("s1");
  round(w, "s1", berlinAt(day, 19), [ok(3), ok(3)]);
  const now = new Date(berlinAt(day, 22));
  const views = secretViews(w, r.id, now);
  assert.equal(views.kid().standing.today.winner, null);
  assert.equal(views.kid().secret?.revealAt, berlinAt(addDays(day, 1), 10), "revealHour 10");
  assert.equal(views.teacher().secret?.day, day);

  const revealed = revealChallenge(w.db, catalog, r.id, now);
  assert.equal(revealed.secret, undefined);
  assert.equal(revealed.today.winner, teamA);
  const kid = views.kid();
  assert.equal(kid.secret, undefined);
  assert.equal(kid.standing.today.winner, teamA);
  assert.equal(kid.standing.wins[teamA], 1);
  assert.equal(views.preview().standing.today.winner, teamA);
  // der nächste Abend ist wieder verdeckt (nur der aufgedeckte Tag ist frei)
  const next = secretViews(w, r.id, new Date(berlinAt(addDays(day, 1), 20)));
  assert.equal(next.kid().secret?.day, addDays(day, 1));
  assert.equal(next.kid().standing.days.find((d) => d.date === day)!.winner, teamA);

  // Route: Rechte; ohne verdeckten Tag (echte Uhr, Challenge ohne geheime Phase) bleibt alles wie es ist
  const plain = await running(w, { dailyGoal: 5 });
  assert.equal((await w.call("s1", `/api/challenges/${plain.id}/reveal`, "POST")).status, 403, "Kind darf nicht");
  assert.equal((await w.call("other", `/api/challenges/${plain.id}/reveal`, "POST")).status, 404, "fremde Lehrkraft");
  assert.equal((await w.call("t", "/api/challenges/gibt-es-nicht/reveal", "POST")).status, 404);
  const res = await w.call("t", `/api/challenges/${plain.id}/reveal`, "POST");
  assert.equal(res.status, 200);
  assert.equal(((await res.json()) as ChallengeStanding).secret, undefined);
  // Aufdecken schreibt den Merker in meta, ein Löschen der Challenge räumt ihn weg
  assert.ok(get(w.db, "SELECT 1 AS x FROM meta WHERE key LIKE ?", `challenge_reveal:${r.id}:%`));
  assert.equal((await w.call("t", `/api/challenges/${r.id}`, "DELETE")).status, 200);
  assert.equal(get(w.db, "SELECT 1 AS x FROM meta WHERE key LIKE ?", `challenge_reveal:${r.id}:%`), undefined);
});

test("Geheime Phase: secretDays \"last\" gilt nur am letzten Tag; die Auflösung ist zugleich das Endergebnis", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, secretFromHour: 18, secretDays: "last" });
  const day = today();
  const last = addDays(day, 3);
  const teamA = r.teamOf("s1");
  round(w, "s1", berlinAt(day, 19), [ok(3), ok(3)]);
  round(w, "s1", berlinAt(last, 10), [ok(2)]);
  round(w, "s1", berlinAt(last, 19), [ok(3, { blockId: "b" })], "b");

  const normal = secretViews(w, r.id, new Date(berlinAt(day, 21)));
  assert.equal(normal.kid().secret, undefined, "nicht der letzte Tag");
  assert.equal(normal.kid().standing.today.winner, teamA);
  assert.equal(normal.teacher().secret, undefined);

  const lastEvening = secretViews(w, r.id, new Date(berlinAt(last, 21)));
  assert.deepEqual(lastEvening.kid().secret, { day: last, since: berlinAt(last, 18), revealAt: berlinAt(addDays(last, 1), 8) });
  assert.equal(lastEvening.kid().standing.today.points[teamA], 2);
  assert.equal(lastEvening.kid().standing.today.winner, null);
  assert.equal(lastEvening.kid().standing.days.find((d) => d.date === day)!.winner, teamA, "frühere Tage bleiben sichtbar");
  assert.equal(lastEvening.teacher().today.points[teamA], 5);
  assert.equal(lastEvening.teacher().secret?.day, last);

  // nach dem Ende (endsOn vorbei): bis zur Auflösung bleibt der letzte Abend verborgen
  const ended = secretViews(w, r.id, new Date(berlinAt(addDays(last, 1), 7)));
  const endedKid = ended.kid();
  assert.equal(endedKid.standing.challenge.state, "ended");
  assert.equal(endedKid.secret?.day, last);
  assert.equal(endedKid.standing.days.find((d) => d.date === last)!.winner, null);
  assert.equal(endedKid.standing.total[teamA], 8, "6 am ersten Tag, 2 am letzten bis 18 Uhr");
  assert.equal(ended.teacher().days.find((d) => d.date === last)!.winner, teamA);
  assert.equal(ended.kid().standing.days.find((d) => d.date === last)!.winner, null, "auch nach dem Festschreiben durch die Lehrkraft");

  const result = secretViews(w, r.id, new Date(berlinAt(addDays(last, 1), 8)));
  assert.equal(result.kid().secret, undefined);
  assert.equal(result.kid().standing.days.find((d) => d.date === last)!.winner, teamA);
  assert.equal(result.kid().standing.total[teamA], 11);
});

test("Geheime Phase: Einstellungen prüfen (Beginn nach fromHour und höchstens toHour, secretDays, revealHour), nur vor dem Start änderbar", async () => {
  const w = world();
  const create = (settings: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings });
  for (const bad of [{ secretFromHour: 7 }, { secretFromHour: 21 }, { secretFromHour: 7.5 }, { secretFromHour: "18" }, { secretFromHour: 18, secretDays: "weekly" }, { secretFromHour: 18, revealHour: 13 }, { secretFromHour: 18, revealHour: -1 }, { secretFromHour: 5, fromHour: 8 }]) {
    assert.equal((await create(bad)).status, 400, JSON.stringify(bad));
  }
  const edge = await create({ secretFromHour: 20, secretDays: "last", revealHour: 12 });
  assert.equal(edge.status, 200);
  const made = (await edge.json()) as ChallengeStanding;
  assert.deepEqual([made.challenge.settings.secretFromHour, made.challenge.settings.secretDays, made.challenge.settings.revealHour], [20, "last", 12]);
  assert.equal((await create({ secretFromHour: 8 })).status, 200, "fromHour + 1 ist der früheste Beginn");
  const none = (await (await create({ secretDays: "last", revealHour: 9 })).json()) as ChallengeStanding;
  assert.equal(none.challenge.settings.secretFromHour, undefined, "ohne Beginn keine geheime Phase");
  assert.equal(none.challenge.settings.secretDays, undefined);

  // Bearbeiten: vor dem Start möglich, null schaltet aus, muss zum Zeitfenster passen
  const id = made.challenge.id;
  const patch = (body: object) => w.call("t", `/api/challenges/${id}`, "PATCH", body);
  const changed = await patch({ settings: { secretFromHour: 15, revealHour: 6 } });
  assert.equal(changed.status, 200);
  const settings = ((await changed.json()) as ChallengeStanding).challenge.settings;
  assert.deepEqual([settings.secretFromHour, settings.secretDays, settings.revealHour], [15, "last", 6]);
  assert.equal((await patch({ settings: { secretFromHour: 7 } })).status, 400);
  assert.equal((await patch({ settings: { toHour: 14 } })).status, 400, "Zeitfenster darf die geheime Phase nicht verdrängen");
  assert.equal((await patch({ settings: { secretFromHour: 20, toHour: 22 } })).status, 200);
  const off = ((await (await patch({ settings: { secretFromHour: null } })).json()) as ChallengeStanding).challenge.settings;
  assert.deepEqual([off.secretFromHour, off.secretDays, off.revealHour], [undefined, undefined, undefined]);

  // nach dem Start gesperrt, mit Namen in der Meldung
  await patch({ settings: { secretFromHour: 15 } });
  assert.equal((await w.call("t", `/api/challenges/${id}/start`, "POST")).status, 200);
  const locked = await patch({ settings: { secretFromHour: 16, revealHour: 9, secretDays: "every" } });
  assert.equal(locked.status, 409);
  const message = ((await locked.json()) as { error: string }).error;
  assert.match(message, /Beginn der geheimen Phase/);
  assert.match(message, /Tage der geheimen Phase/);
  assert.match(message, /Auflösung der geheimen Phase/);
  assert.equal((await patch({ settings: { goalPerKid: 20 } })).status, 200, "Tagesziel bleibt änderbar");
});

// ---------------------------------------------------------------------------
// „Ziel zählt mit“ (Wochenwertung) und „Team des Tages“

/** Ein Kind je Team (bei allen 9 Kindern kommen alle Teams vor) */
const kidOf = (r: Awaited<ReturnType<typeof running>>, team: string) => ALL_KIDS.find((k) => r.teamOf(k) === team)!;
/** Das Team gewinnt den Tag (5 Punkte um `at`), weitere Teams schaffen das Ziel später am Tag (kein Sieg) */
function dayResult(w: World, r: Awaited<ReturnType<typeof running>>, day: string, winner: string | null, later: string[] = [], hour = 9) {
  if (winner) round(w, kidOf(r, winner), berlinAt(day, hour), [ok(3), ok(2)]);
  for (const team of later) round(w, kidOf(r, team), berlinAt(day, hour + 6), [ok(3), ok(2)]);
}

test("Ziel zählt mit: Wochenwertung (Sieg 2, Ziel 1), Kinderansicht gleich; Standard aus = keine Zusatzfelder", async () => {
  const w = world();
  const on = await running(w, { dailyGoal: 5, goalCounts: true, teamOfDay: true });
  const w2 = world();   // eigene Welt: Runden gehören den Kindern, nicht der Challenge
  const off = await running(w2, { dailyGoal: 5 });
  const A = on.teamOf("s1");
  const B = ALL_KIDS.map((k) => on.teamOf(k)).find((t) => t !== A)!;
  const offA = off.teamOf("s1");
  const offB = ALL_KIDS.map((k) => off.teamOf(k)).find((t) => t !== offA)!;
  // vorgestern: B gewinnt, A schafft das Ziel später; gestern: A gewinnt, B nur 3 Punkte; heute: A 3 Punkte
  for (const [world_, challenge, a, b] of [[w, on, A, B], [w2, off, offA, offB]] as const) {
    const kidA = ALL_KIDS.find((k) => challenge.teamOf(k) === a)!;
    const kidB = ALL_KIDS.find((k) => challenge.teamOf(k) === b)!;
    round(world_, kidB, berlinAt(addDays(today(), -2), 9), [ok(3), ok(2)]);
    round(world_, kidA, berlinAt(addDays(today(), -2), 15), [ok(3), ok(2)]);
    round(world_, kidA, berlinAt(addDays(today(), -1), 9), [ok(3), ok(2)]);
    round(world_, kidB, berlinAt(addDays(today(), -1), 12), [ok(3)]);
    round(world_, kidA, berlinAt(today(), 8), [ok(3)]);
  }
  const s = await on.get();
  assert.deepEqual([s.wins[A], s.wins[B]], [1, 1]);
  assert.deepEqual([s.goalsReached?.[A], s.goalsReached?.[B]], [2, 1], "Tage mit geschafftem Ziel (Siege eingeschlossen)");
  assert.deepEqual([s.score?.[A], s.score?.[B]], [3, 2], "A: Sieg 2 + Ziel ohne Sieg 1; B: Sieg 2");
  const kid = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges")).find((v) => v.standing.challenge.id === on.id)!;
  assert.deepEqual([kid.standing.score?.[A], kid.standing.score?.[B]], [3, 2]);
  assert.deepEqual(kid.standing.goalsReached, s.goalsReached);
  // heute erreicht A das Ziel: Wertung steigt sofort um 1 (Ziel geschafft), danach um den Sieg
  round(w, "s1", berlinAt(today(), 9), [ok(2)]);
  const later = await on.get();
  assert.equal(later.today.winner, A);
  assert.deepEqual([later.score?.[A], later.score?.[B]], [5, 2]);

  // Standard aus: genau das alte Verhalten, keine neuen Felder, nichts gespeichert
  const plain = await off.get();
  assert.equal(plain.score, undefined);
  assert.equal(plain.goalsReached, undefined);
  assert.equal(plain.teamOfDay, undefined);
  assert.equal(plain.challenge.settings.goalCounts, undefined);
  assert.equal(plain.challenge.settings.teamOfDay, undefined);
  assert.deepEqual([plain.wins[offA], plain.wins[offB]], [1, 1], "Tagessiege wie bisher");
  const created = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings: { goalCounts: false, teamOfDay: false } });
  assert.equal("goalCounts" in created.challenge.settings, false, "false wird nicht gespeichert");
});

test("Ziel zählt mit: Gewinner nach Wertung, bei Gleichstand mehr Tagessiege, dann mehr Punkte; ohne Option nach Tagessiegen", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, goalCounts: true }, 3);
  const [A, B, C] = [...new Set(ALL_KIDS.map((k) => r.teamOf(k)))] as [string, string, string];
  assert.equal(new Set([A, B, C]).size, 3);
  // vor 3 Tagen: A gewinnt, B schafft das Ziel; vorgestern: C gewinnt, B schafft es; gestern: A gewinnt, B schafft es; heute: C gewinnt, B schafft es
  const d = (n: number) => addDays(today(), n);
  dayResult(w, r, d(-3), A, [B]);
  dayResult(w, r, d(-2), C, [B]);
  dayResult(w, r, d(-1), A, [B]);
  dayResult(w, r, d(0), C, [B]);
  const s = await r.get();
  assert.deepEqual([s.wins[A], s.wins[B], s.wins[C]], [2, 0, 2]);
  assert.deepEqual([s.score?.[A], s.score?.[B], s.score?.[C]], [4, 4, 4], "B hat ohne Siege dieselbe Wertung");
  // Gleichstand 4:4:4 → mehr Tagessiege (A und C vor B), A und C gleich bei Siegen, dann mehr Punkte
  const rank = (st: ChallengeStanding) => rankTeams(st).map((e) => `${e.id === A ? "A" : e.id === B ? "B" : "C"}${e.rank}`);
  const withTotals = (st: ChallengeStanding, totals: Record<string, number>): ChallengeStanding => ({ ...st, total: totals });
  assert.deepEqual(rank(withTotals(s, { [A]: 20, [B]: 20, [C]: 20 })).sort(), ["A1", "B3", "C1"], "A und C gleich auf Rang 1, B hinter beiden");
  assert.deepEqual(rank(withTotals(s, { [A]: 20, [B]: 99, [C]: 21 })), ["C1", "A2", "B3"], "gleiche Wertung und Siege: mehr Punkte entscheiden");
  assert.deepEqual(leaders(withTotals(s, { [A]: 20, [B]: 99, [C]: 21 })).map((t) => t.id), [C]);
  assert.deepEqual(leaders(withTotals(s, { [A]: 20, [B]: 20, [C]: 20 })).map((t) => t.id).sort(), [A, C].sort(), "geteilter Sieg");
  // eine andere Wertung dreht die Reihenfolge: B holt zusätzlich Ziele, die Wertung zählt vor den Tagessiegen
  const more: ChallengeStanding = { ...s, score: { [A]: 4, [B]: 5, [C]: 4 } };
  assert.deepEqual(rank(more)[0], "B1", "höchste Wertung gewinnt, auch ohne Tagessieg");
  assert.deepEqual(leaders(more).map((t) => t.id), [B]);
  // ohne Wertung (altes Verhalten): nur Tagessiege
  const plain: ChallengeStanding = { ...s, score: undefined, goalsReached: undefined, challenge: { ...s.challenge, settings: { ...s.challenge.settings, goalCounts: false } } };
  assert.deepEqual(leaders(plain).map((t) => t.id).sort(), [A, C].sort());
  assert.deepEqual(rank(plain).map((x) => x.slice(1)), ["1", "1", "3"]);
  // ohne Punkte keine Wertung: kein Gewinner
  assert.deepEqual(leaders({ ...s, score: { [A]: 0, [B]: 0, [C]: 0 } }), []);
});

test("Team des Tages: Sieger des letzten Tages bis Ende des Folgetags, ohne Punkte, Standard aus", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, teamOfDay: true });
  const d = (n: number) => addDays(today(), n);
  const A = r.teamOf("s1");
  const B = ALL_KIDS.map((k) => r.teamOf(k)).find((t) => t !== A)!;
  round(w, "s1", berlinAt(d(-2), 9), [ok(3), ok(2)]);   // vorgestern gewinnt A
  round(w, kidOf(r, B), berlinAt(today(), 9), [ok(3), ok(2)]);   // heute gewinnt B
  const at = (day: string, hour: number) => challengeStanding(w.db, catalog, r.id, new Date(berlinAt(day, hour)));
  // am Tag des Siegs noch kein Titel (der Tag ist erst am Ende aufgelöst)
  assert.equal(at(d(-2), 21).teamOfDay, null);
  assert.deepEqual(at(d(-1), 7).teamOfDay, { teamId: A, day: d(-2) }, "am Folgetag");
  assert.deepEqual(at(d(-1), 23).teamOfDay, { teamId: A, day: d(-2) }, "bis Ende des Folgetags");
  assert.equal(at(d(0), 7).teamOfDay, null, "danach abgelaufen (gestern ohne Sieger)");
  assert.deepEqual(at(d(1), 7).teamOfDay, { teamId: B, day: d(0) });
  assert.equal(at(d(2), 7).teamOfDay, null);
  // ohne Punkte: Wertung und Summen unverändert
  const s = await r.get();
  assert.equal(s.score, undefined);
  assert.equal(s.total[A], 5);
  // Kinderansicht
  const user = get<UserRow>(w.db, "SELECT * FROM users WHERE id = ?", w.ids.s1)!;
  const view = studentChallenges(w.db, catalog, user, false, new Date(berlinAt(d(-1), 12))).find((v) => v.standing.challenge.id === r.id)!;
  assert.deepEqual(view.standing.teamOfDay, { teamId: A, day: d(-2) });
  assert.equal(teamOfDayOf(view.standing, new Date(berlinAt(d(-1), 12)))?.id, A);
  assert.equal(teamOfDayOf(view.standing, new Date(berlinAt(d(0), 12))), null, "Client: über Mitternacht offen gebliebene Seite zeigt ihn nicht mehr");
  // Standard aus: kein Feld
  const off = await running(w, { dailyGoal: 5 });
  assert.equal(challengeStanding(w.db, catalog, off.id, new Date(berlinAt(d(-1), 12))).teamOfDay, undefined);
  // forming: kein Titel
  const forming = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings: { teamOfDay: true, goalCounts: true } });
  assert.equal(forming.teamOfDay, null);
  assert.deepEqual([forming.score, forming.goalsReached].map((x) => Object.values(x ?? {}).join()), ["0,0", "0,0"]);
});

test("Geheime Phase: Team des Tages und Wertung des verdeckten Tages erst nach der Auflösung (auch nach Aufdecken)", async () => {
  const w = world();
  const r = await running(w, { dailyGoal: 5, secretFromHour: 18, revealHour: 8, goalCounts: true, teamOfDay: true });
  const day = today();
  const tomorrow = addDays(day, 1);
  const A = r.teamOf("s1");
  round(w, "s1", berlinAt(day, 19), [ok(3), ok(2)]);   // A gewinnt in der geheimen Phase
  const evening = secretViews(w, r.id, new Date(berlinAt(day, 21)));
  assert.equal(evening.teacher().score?.[A], 2, "Lehrkraft sieht die volle Wertung");
  assert.equal(evening.kid().standing.score?.[A], 0, "Kinder ohne den verdeckten Tag");
  assert.equal(evening.kid().standing.goalsReached?.[A], 0);
  const night = secretViews(w, r.id, new Date(berlinAt(tomorrow, 6)));
  assert.equal(night.kid().standing.teamOfDay, null, "erst nach der Auflösung");
  assert.equal(night.teacher().teamOfDay, null, "auch die Lehrkraft-Seite wartet (Beamer)");
  assert.equal(night.kid().standing.score?.[A], 0);
  // 8 Uhr: automatisch aufgelöst
  const morning = secretViews(w, r.id, new Date(berlinAt(tomorrow, 8)));
  assert.deepEqual(morning.kid().standing.teamOfDay, { teamId: A, day });
  assert.deepEqual(morning.teacher().teamOfDay, { teamId: A, day });
  assert.equal(morning.kid().standing.score?.[A], 2);
  assert.equal(morning.kid().standing.goalsReached?.[A], 1);
  // Aufdecken durch die Lehrkraft vor 8 Uhr
  revealChallenge(w.db, catalog, r.id, new Date(berlinAt(tomorrow, 6)));
  const revealed = secretViews(w, r.id, new Date(berlinAt(tomorrow, 6)));
  assert.deepEqual(revealed.kid().standing.teamOfDay, { teamId: A, day });
  assert.equal(revealed.kid().standing.score?.[A], 2);
});

test("Wertung und Team des Tages: Booleans prüfen, nur vor dem Start änderbar, Labels in der Meldung", async () => {
  const w = world();
  const create = (settings: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings });
  for (const bad of [{ goalCounts: "ja" }, { goalCounts: 1 }, { teamOfDay: "true" }, { teamOfDay: [] }]) assert.equal((await create(bad)).status, 400, JSON.stringify(bad));
  const made = (await (await create({ goalCounts: true })).json()) as ChallengeStanding;
  assert.equal(made.challenge.settings.goalCounts, true);
  assert.equal(made.challenge.settings.teamOfDay, undefined);
  const id = made.challenge.id;
  const patch = (settings: object) => w.call("t", `/api/challenges/${id}`, "PATCH", { settings });
  assert.equal((await patch({ teamOfDay: 1 })).status, 400);
  const edited = (await (await patch({ goalCounts: false, teamOfDay: true })).json()) as ChallengeStanding;
  assert.equal(edited.challenge.settings.goalCounts, undefined, "false schaltet aus");
  assert.equal(edited.challenge.settings.teamOfDay, true);
  assert.equal((await patch({ goalPerKid: 12 })).status, 200, "andere Felder lassen die Wertung unberührt");
  assert.equal(((await w.json<ChallengeStanding>("t", `/api/challenges/${id}`)).challenge.settings.teamOfDay), true);
  assert.equal((await w.call("t", `/api/challenges/${id}/start`, "POST")).status, 200);
  const locked = await patch({ goalCounts: true, teamOfDay: false });
  assert.equal(locked.status, 409);
  const message = ((await locked.json()) as { error: string }).error;
  assert.match(message, /Ziel zählt mit/);
  assert.match(message, /Team des Tages/);
  assert.equal((await patch({ goalPerKid: 20 })).status, 200, "Tagesziel bleibt änderbar");
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${id}`)).challenge.settings.teamOfDay, true, "unverändert");
});

// ---------------------------------------------------------------------------
// „Alle zusammen“ (mode "together"): Regeln in packages/kern/src/shared/together.ts

/** Kinder (Schlüssel) eines Teams */
const kidsOfTeam = (w: World, st: ChallengeStanding, teamId: string) => ALL_KIDS.filter((k) => st.challenge.teams.find((t) => t.id === teamId)!.members.includes(w.ids[k]));
/** Ein Team bringt an einem Tag rohe Punkte (verteilt auf seine Kinder, je Kind höchstens 20 = Höchstmenge bei Ziel 10, je Übung höchstens 10 Aufgaben mit Stufe 1) */
function give(w: World, kids: readonly (keyof World["ids"])[], day: string, points: number) {
  let left = points;
  for (const kid of kids) {
    const n = Math.min(20, left);
    if (n <= 0) break;
    left -= n;
    for (let i = 0; i < n; i += 10) round(w, kid, berlinAt(day, 9), Array.from({ length: Math.min(10, n - i) }, () => ok(1)), i === 0 ? "a" : "b");
  }
  assert.equal(left, 0, "genug Kinder im Team");
}
const TOGETHER = { mode: "together", goalPerKid: 10 };
const togetherOf_ = (st: ChallengeStanding) => st.together!;

test("Alle zusammen: Anlegen, Standard (Spielraum 25 %, gut die Hälfte der Tage), Anteile und Tagesziel; compete bleibt unverändert", async () => {
  const w = world();
  const made = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings: { mode: "together", goalPerKid: 10 } });
  assert.equal(made.challenge.settings.mode, "together");
  assert.equal(made.challenge.settings.togetherSlack, 25);
  assert.equal(made.challenge.settings.togetherDays, 4, "7 Tage: aufgerundet die Hälfte");
  assert.equal(made.challenge.settings.goalCounts, undefined);
  const t = togetherOf_(made);
  assert.equal(t.dailyGoal, 90, "9 Kinder mal 10");
  assert.equal(t.totalGoal, 360, "4 mal Tagesziel");
  assert.deepEqual(Object.values(t.shares).sort(), [40, 50]);
  assert.deepEqual(Object.values(t.caps).sort((a, b) => a - b), [50, 62.5]);
  assert.equal(t.days.every((d) => d.total === 0 && !d.reached), true, "vor dem Start zählt nichts");
  assert.equal(t.reached, false);
  // Standard „gegeneinander“: keine Zusatzfelder, kein together im Stand
  const compete = await w.json<ChallengeStanding>("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings: { mode: "compete" } });
  assert.deepEqual(compete.challenge.settings, { unit: "points", goalPerKid: 15, capPerKidDay: 30, fromHour: 7, toHour: 20, capPerBlock: 10, weightSteps: true });
  assert.equal(compete.together, undefined);
  assert.equal(made.together !== undefined && Object.keys(made.wins).length === 2 && Object.values(made.wins).every((n) => n === 0), true);
  // Liste und Kinderansicht liefern together ebenfalls
  const list = await w.json<ChallengeStanding[]>("t", "/api/challenges");
  assert.equal(list.find((s) => s.challenge.id === made.challenge.id)!.together?.dailyGoal, 90);
  const started = await w.json<ChallengeStanding>("t", `/api/challenges/${made.challenge.id}/start`, "POST");
  assert.deepEqual(togetherOf_(started).shares, t.shares, "Anteile gleich nach dem Start");
  const kid = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges")).find((v) => v.standing.challenge.id === made.challenge.id)!;
  assert.equal(kid.standing.together!.dailyGoal, 90);
});

test("Alle zusammen: Eingaben prüfen (Spielraum 0 oder 25, Tage 1 bis Anzahl, keine Tagessiege, Wertung, Team des Tages, geheime Phase)", async () => {
  const w = world();
  const create = (settings: object, extra: object = {}) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings, ...extra });
  for (const bad of [
    { mode: "alle" }, { mode: "together", togetherSlack: 10 }, { mode: "together", togetherSlack: "25" }, { mode: "together", togetherSlack: 12.5 },
    { mode: "together", togetherDays: 0 }, { mode: "together", togetherDays: 8 }, { mode: "together", togetherDays: 2.5 }, { mode: "together", togetherDays: "3" },
    { mode: "together", goalCounts: true }, { mode: "together", teamOfDay: true }, { mode: "together", secretFromHour: 18 },
    { togetherSlack: 0 }, { mode: "compete", togetherDays: 3 },
  ]) assert.equal((await create(bad)).status, 400, JSON.stringify(bad));
  // Tage hängen am Zeitraum: bei 3 Tagen höchstens 3, Standard 2
  const short = { startsOn: today(), endsOn: addDays(today(), 2) };
  assert.equal((await create({ mode: "together", togetherDays: 4 }, short)).status, 400);
  const three = (await (await create({ mode: "together", togetherDays: 3 }, short)).json()) as ChallengeStanding;
  assert.equal(three.challenge.settings.togetherDays, 3);
  assert.equal(((await (await create({ mode: "together" }, short)).json()) as ChallengeStanding).challenge.settings.togetherDays, 2);
  // false bei Wertung ist erlaubt (nichts gespeichert)
  const ok0 = (await (await create({ mode: "together", goalPerKid: 10, togetherSlack: 0, goalCounts: false })).json()) as ChallengeStanding;
  assert.equal(ok0.challenge.settings.togetherSlack, 0);
  assert.equal(ok0.challenge.settings.goalCounts, undefined);

  // Bearbeiten: Art nie, Spielraum und Gesamtziel nur in forming, Wertung/geheime Phase bei together nie (400)
  const id = ok0.challenge.id;
  const patch = (settings: object) => w.call("t", `/api/challenges/${id}`, "PATCH", { settings });
  assert.equal((await patch({ mode: "compete" })).status, 409);
  assert.equal((await patch({ goalCounts: true })).status, 400);
  assert.equal((await patch({ secretFromHour: 18 })).status, 400);
  assert.equal((await patch({ togetherSlack: 7 })).status, 400);
  assert.equal((await patch({ togetherDays: 9 })).status, 400);
  const edited = (await (await patch({ togetherSlack: 25, togetherDays: 5 })).json()) as ChallengeStanding;
  assert.deepEqual([edited.challenge.settings.togetherSlack, edited.challenge.settings.togetherDays], [25, 5]);
  assert.deepEqual(Object.values(togetherOf_(edited).caps).sort((a, b) => a - b), [50, 62.5]);
  // kürzerer Zeitraum zieht das Gesamtziel mit
  assert.equal(((await (await w.call("t", `/api/challenges/${id}`, "PATCH", { endsOn: addDays(today(), 2) })).json()) as ChallengeStanding).challenge.settings.togetherDays, 3);
  assert.equal((await w.call("t", `/api/challenges/${id}/start`, "POST")).status, 200);
  const locked = await patch({ togetherSlack: 0 });
  assert.equal(locked.status, 409);
  assert.match(((await locked.json()) as { error: string }).error, /Spielraum/);
  assert.equal((await patch({ togetherDays: 1 })).status, 409);
  assert.equal((await patch({ goalPerKid: 12 })).status, 200, "Tagesziel je Kind bleibt änderbar");
  // gegeneinander: Spielraum nie änderbar
  const competeId = ((await (await create({})).json()) as ChallengeStanding).challenge.id;
  assert.equal((await w.call("t", `/api/challenges/${competeId}`, "PATCH", { settings: { togetherSlack: 0 } })).status, 409);
});

test("Alle zusammen: Deckel je Team (0 % und 25 %), Tageswert höchstens Tagesziel, keine Tagessieger", async () => {
  for (const slack of [0, 25]) {
    const w = world();
    const r = await running(w, { ...TOGETHER, togetherSlack: slack, togetherDays: 2 });
    const st = r.started;
    const [a, b] = st.challenge.teams.map((t) => t.id) as [string, string];
    const day = today();
    // Team A holt weit mehr als sein Maximum, Team B nichts
    give(w, kidsOfTeam(w, st, a), day, 20 * kidsOfTeam(w, st, a).length);
    let t = togetherOf_(await r.get());
    const share = t.shares[a]!;
    const cap = t.caps[a]!;
    assert.equal(cap, Math.round(share * (1 + slack / 100) * 10) / 10);
    const today_ = t.days.find((d) => d.date === day)!;
    assert.equal(today_.contrib[a], cap, `Deckel je Team bei ${slack} %`);
    assert.equal(today_.contrib[b], 0);
    assert.equal(today_.total, cap);
    assert.equal(today_.reached, false);
    // beide Teams weit über dem Maximum: Tageswert höchstens das Tagesziel (90), der Tag gilt als geschafft
    give(w, kidsOfTeam(w, st, b), day, 20 * kidsOfTeam(w, st, b).length);
    const full = await r.get();
    t = togetherOf_(full);
    const d = t.days.find((x) => x.date === day)!;
    assert.equal(d.contrib[b], t.caps[b]);
    assert.equal(d.total, 90, "höchstens das Tagesziel");
    assert.equal(d.reached, true);
    assert.equal(t.total, 90);
    // keine Tagessieger, keine Siege
    assert.equal(full.today.winner, null);
    assert.equal(full.days.every((x) => x.winner === null), true);
    assert.equal(Object.values(full.wins).every((n) => n === 0), true);
    // Kinderansicht: ganze Zahlen, Maximum abgerundet, keine fremden Mitglieder
    const kid = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
    const kt = kid.standing.together!;
    assert.equal(Object.values(kt.caps).every((n) => Number.isInteger(n)), true);
    assert.equal(kt.days.every((x) => Object.values(x.contrib).every((n) => Number.isInteger(n))), true);
    assert.equal(kt.total, 90);
  }
});

test("Alle zusammen: Gesamtziel = x mal Tagesziel, je Tag höchstens das Tagesziel; geschafft nur mit mindestens 2 Tagen voll dabei je Team", async () => {
  const w = world();
  const r = await running(w, { ...TOGETHER, togetherSlack: 25, togetherDays: 1 });
  const st = r.started;
  const [a, b] = st.challenge.teams.map((t) => t.id) as [string, string];
  const t0 = togetherOf_(await r.get());
  assert.equal(t0.totalGoal, 90, "1 mal Tagesziel");
  assert.equal(t0.daysTotal, 7);
  const part = Math.floor(0.9 * t0.shares[b]!);   // B bleibt knapp unter seinem Anteil
  const day = today();
  const [d3, d2, d1] = [addDays(day, -3), addDays(day, -2), addDays(day, -1)];
  // zwei Tage: A voll (mit Zugabe), B knapp: Tageswert erreicht das Tagesziel, aber B war nie voll dabei
  for (const d of [d2, d1]) {
    give(w, kidsOfTeam(w, st, a), d, t0.shares[a]!);
    give(w, kidsOfTeam(w, st, b), d, part);
  }
  let t = togetherOf_(await r.get());
  assert.equal(t.days.find((x) => x.date === d1)!.total, t.shares[a]! + part, "Summe der Beiträge, unter dem Tagesziel gedeckelt");
  // A voll und etwas mehr, B knapp: 90 erreicht
  give(w, kidsOfTeam(w, st, a), d1, Math.round(t.caps[a]!));
  t = togetherOf_(await r.get());
  assert.equal(t.days.find((x) => x.date === d1)!.total, 90, "höchstens das Tagesziel");
  assert.equal(t.total >= t.totalGoal, true, "Gesamtziel an Punkten erreicht");
  assert.deepEqual([t.fullDays[a], t.fullDays[b]], [2, 0]);
  assert.equal(t.reached, false, "B war an keinem Tag voll dabei");
  // B an einem Tag voll: noch nicht genug (mindestens 2)
  give(w, kidsOfTeam(w, st, b), d3, t.shares[b]!);
  t = togetherOf_(await r.get());
  assert.equal(t.fullDays[b], 1);
  assert.equal(t.reached, false, "an 1 von 2 Tagen");
  // heute zweiter voller Tag für B: geschafft
  give(w, kidsOfTeam(w, st, b), day, t.shares[b]!);
  t = togetherOf_(await r.get());
  assert.equal(t.fullDays[b], 2);
  assert.equal(t.minFullDays, 2);
  assert.equal(t.reached, true);
  // Ende: Ergebnis steht im Stand (Lehrkraft und Kind)
  const ended = await w.json<ChallengeStanding>("t", `/api/challenges/${r.id}/end`, "POST");
  assert.equal(ended.challenge.state, "ended");
  assert.equal(togetherOf_(ended).reached, true);
  const kid = (await w.json<StudentChallengeView[]>("s1", "/api/my-challenges"))[0]!;
  assert.equal(kid.standing.together!.reached, true);
  assert.equal(kid.standing.challenge.state, "ended");
  // Festschreiben: Tage bleiben nach dem Ende gleich (kein Tagessieger festgeschrieben)
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${r.id}`)).days.every((x) => x.winner === null), true);
});

test("Alle zusammen: nicht geschafft, wenn das Gesamtziel fehlt; das Maximum je Kind und Tag und das Zeitfenster gelten wie bisher", async () => {
  const w = world();
  const r = await running(w, { ...TOGETHER, togetherSlack: 0, togetherDays: 3 });
  const st = r.started;
  const [a] = st.challenge.teams.map((t) => t.id) as [string];
  const kidA = kidsOfTeam(w, st, a)[0]!;
  // ein Kind: höchstens 20 am Tag (Höchstmenge 2 mal Ziel), 40 Aufgaben in 4 Übungen
  for (const id of ["a", "b", "c", "g4"]) round(w, kidA, berlinAt(today(), 9), Array.from({ length: 10 }, () => ok(1)), id);
  // außerhalb des Zeitfensters: zählt nicht
  round(w, kidA, berlinAt(today(), 22), Array.from({ length: 5 }, () => ok(1)), "a");
  const t = togetherOf_(await r.get());
  assert.equal(t.days.find((x) => x.date === today())!.contrib[a], 20);
  assert.equal(t.totalGoal, 270, "3 mal 90");
  assert.equal(t.reached, false);
  const ended = await w.json<ChallengeStanding>("t", `/api/challenges/${r.id}/end`, "POST");
  assert.equal(togetherOf_(ended).reached, false);
});

test("Höchstmenge je Kind und Tag: beim Anlegen frei wählbar (Zahl, ohne Grenze, Standard doppeltes Ziel), vor dem Start änderbar, danach fest", async () => {
  const w = world();
  const create = (settings: object) => w.call("t", "/api/challenges", "POST", { classId: w.k5a, teamCount: 2, settings });
  const std = await (await create({ goalPerKid: 10 })).json() as ChallengeStanding;
  assert.equal(std.challenge.settings.capPerKidDay, 20, "Standard: doppeltes Ziel je Kind");
  const set = await (await create({ capPerKidDay: 25 })).json() as ChallengeStanding;
  assert.equal(set.challenge.settings.capPerKidDay, 25);
  const off = await (await create({ capPerKidDay: null })).json() as ChallengeStanding;
  assert.equal(off.challenge.settings.capPerKidDay, undefined, "null = ohne Grenze");
  assert.equal((await create({ capPerKidDay: 0 })).status, 400);
  // vor dem Start änderbar (auch ausschalten), danach 409
  const patch = (id: string, capPerKidDay: number | null) => w.call("t", `/api/challenges/${id}`, "PATCH", { settings: { capPerKidDay } });
  assert.equal((await patch(set.challenge.id, 40)).status, 200);
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${set.challenge.id}`)).challenge.settings.capPerKidDay, 40);
  assert.equal((await patch(set.challenge.id, null)).status, 200);
  assert.equal((await w.json<ChallengeStanding>("t", `/api/challenges/${set.challenge.id}`)).challenge.settings.capPerKidDay, undefined);
  const r = await running(w, { capPerKidDay: 12 });
  const locked = await patch(r.id, 30);
  assert.equal(locked.status, 409);
  assert.match(((await locked.json()) as { error: string }).error, /Höchstmenge je Kind und Tag/);
});
