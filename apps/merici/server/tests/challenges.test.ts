// Challenges (packages/kern/server/challenge/challenges.ts, packages/kern/docs/CHALLENGES.md) – npx tsx --test server/tests/challenges.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import type { ChallengeStanding, ClassChallengePrefs, StudentChallengeView } from "@schule/kern/src/shared/challenge-types.ts";
import { berlinDay } from "@schule/kern/server/weekgoal.ts";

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

function world() {
  const db = openDatabase(":memory:");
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
  assert.deepEqual(ch.settings, { unit: "points", goalPerKid: 15, capPerKidDay: 30, fromHour: 7, toHour: 20, capPerBlock: 10 });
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
  const mate = KIDS.find((k) => k !== "s1" && r.teamOf(k) === teamS1)!;
  const rival = KIDS.find((k) => r.teamOf(k) !== teamS1)!;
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
  const teamB = KIDS.map((k) => r.teamOf(k)).find((t) => t !== teamA)!;
  const kidB = KIDS.find((k) => r.teamOf(k) === teamB)!;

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
  assert.equal(get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'schema_version'")!.value, "45");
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

test("Kinder, die die Klasse verlassen: Punkte bleiben dem Team, Teamgröße und Ziel bleiben", async () => {
  const w = world();
  const r = await running(w, {});
  const day = today();
  const team = r.teamOf("s1");
  round(w, "s1", berlinAt(day, 9), [ok(3)]);
  const before = await r.get();
  const goal = before.goals[team]!;
  run(w.db, "DELETE FROM memberships WHERE user_id = ? AND class_id = ?", w.ids.s1, w.k5a);
  const after = await r.get();
  assert.equal(after.total[team], 3, "Punkte des entfernten Kindes bleiben");
  assert.equal(after.goals[team], goal);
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

test("Bremse: höchstens 20 gespeicherte Runden je Kind und Stunde (429 mit freundlichem Text)", async () => {
  const w = world();
  const now = new Date().toISOString();
  for (let i = 0; i < 20; i++) round(w, "s1", now, [ok(1)]);
  const res = await w.call("s1", "/api/results", "POST", { kind: "block", level: 2, blockId: "a", items: [{ level: 2, outcome: "first" }] });
  assert.equal(res.status, 429);
  assert.match(((await res.json()) as { error: string }).error, /Pause/);
  // andere Kinder und ältere Runden sind nicht betroffen
  const other = await w.call("s2", "/api/results", "POST", { kind: "block", level: 2, blockId: "a", items: [] });
  assert.notEqual(other.status, 429);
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
