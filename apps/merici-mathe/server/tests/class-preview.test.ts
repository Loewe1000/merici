// Tests: Kindersicht einer Klasse („So sieht es ein Kind“, PLAN-KINDERSICHT.md) – Zugriff nur für Lehrkräfte mit
// Einsicht, Inhalt passt zur Klasse, Teil-Hausaufgaben mit Vermerk, keine Daten echter Kinder, und der Abruf verändert
// keine Zeile der Datenbank (reines GET, keine Aufräumfunktionen).
// npx tsx --test server/tests/class-preview.test.ts
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog, type TaskFactory } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { insertWorksheet } from "../worksheets.ts";
import type { Level } from "../../src/content/types.ts";
import type { ClassPreviewHome } from "@schule/kern/src/shared/class-preview.ts";
import type { ClassSheet, ClassSeries } from "../../src/shared/api-types.ts";
import type { Exam, StudentExamCard } from "../../src/shared/exam-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c", "d"].map(block) }] }],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const makeTask: TaskFactory = (blockId, level) => ({
  blockId, level, key: `${blockId}-${level}`,
  steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }],
} as never);

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
}

function world(usedCatalog = catalog) {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "s", catalog: usedCatalog, makeTask });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, g5a),
    viewer: mk("v", "Einsicht", true, g5a),
    stranger: mk("x", "Fremd", true, {}),
    admin: provisionUser(db, { sub: "chef.admin", name: "Chef Admin", preferred_username: "chef.admin", roles: ["Lehrer"] }, options).user.id,
    s1: mk("s1", "Anna Beispiel", false, g5a),
    s2: mk("s2", "Ben Zweit", false, g5a),
  };
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ?, grade = 5 WHERE id = ?", ids.t, k5a);
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k5a, call, json, cookie };
}

const NOW = "2026-11-10T09:00:00.000Z";
// Tests mit festen Challenge-/Duell-Daten (November 2026): Uhr eine Stunde nach NOW einfrieren, sonst laufen sie mit dem Kalender ab
const freezeClock = (t: TestContext) => t.mock.timers.enable({ apis: ["Date"], now: Date.parse(NOW) + 3_600_000 });
function assignment(db: Db, classId: string, teacherId: string, values: Partial<{ id: string; blockId: string; audience: "class" | "students"; groupId: string; due: string }>) {
  const id = values.id ?? "a-" + crypto.randomUUID();
  run(
    db,
    `INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at, group_id, audience)
     VALUES (?, ?, 'block', ?, 1, 6, ?, ?, ?, ?, ?)`,
    id, classId, values.blockId ?? "a", values.due ?? null, teacherId, NOW, values.groupId ?? null, values.audience ?? "class",
  );
  return id;
}

/** alle Tabellen, die die Vorschau lesen könnte: Vorher/Nachher gleich = nichts geschrieben */
function snapshot(db: Db) {
  const tables = [
    "users", "memberships", "classes", "class_shares", "assignments", "assignment_groups", "homework_recipients",
    "results", "class_releases", "worksheet_releases", "sheet_classes", "practice_sheets", "worksheets",
    "exams", "exam_attempts", "challenges", "challenge_teams", "challenge_members", "class_challenge_prefs", "duels", "duel_classes",
  ];
  return Object.fromEntries(tables.map((table) => [table, all(db, `SELECT * FROM ${table} ORDER BY rowid`)]));
}

test("Zugriff: nur Lehrkräfte, ohne Recht 403, „view“ reicht, Fremde 404", async () => {
  const w = world();
  assert.equal((await w.call("t", "/api/classes/nope/preview/home")).status, 404);
  const path = (classId = w.k5a) => `/api/classes/${classId}/preview/home`;
  assert.equal((await w.call("t", path())).status, 200, "Owner");
  assert.equal((await w.call("admin", path())).status, 200, "Admin");
  assert.equal((await w.call("stranger", path())).status, 404, "fremde Lehrkraft ohne Mitgliedschaft");
  assert.equal((await w.call("viewer", path())).status, 403, "Mitglied ohne Freigabe");
  assert.equal((await w.call("s1", path())).status, 403, "Kinder haben keine Vorschau");
  // Freigabe „view“ über die echte Route: Einsicht reicht
  const shared = await w.call("t", `/api/classes/${w.k5a}/sharing`, "PUT", { teacherId: w.ids.viewer, access: "view" });
  assert.equal(shared.status, 200);
  assert.equal((await w.call("viewer", path())).status, 200, "shared-view");
  // ohne Anmeldung
  const app = createApp({ db: w.db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog, makeTask });
  assert.equal((await app.request(path())).status, 401);
});

test("Inhalt: alles offen, Teil-Hausaufgaben mit Vermerk, Pläne, Kapitel, Serien, offene Tests", async () => {
  const w = world();
  // Hausaufgaben: eine für die Klasse, eine nur für Anna
  assignment(w.db, w.k5a, w.ids.t, { id: "hw-class", blockId: "a", due: "2026-11-20" });
  const partialId = assignment(w.db, w.k5a, w.ids.t, { id: "hw-partial", blockId: "b", audience: "students" });
  run(w.db, "INSERT INTO homework_recipients (assignment_id, user_id, created_at) VALUES (?, ?, ?)", partialId, w.ids.s1, NOW);
  // Hausaufgabe aus mehreren Teilen (ganze Klasse) und eine Teil-Gruppe
  run(w.db, "INSERT INTO assignment_groups (id, class_id, kind, title, data_json, due_date, created_by, created_at, audience) VALUES ('grp', ?, 'blocks', 'Zwei Übungen', '{\"sections\":[]}', NULL, ?, ?, 'class')", w.k5a, w.ids.t, NOW);
  assignment(w.db, w.k5a, w.ids.t, { id: "part-1", blockId: "c", groupId: "grp" });
  assignment(w.db, w.k5a, w.ids.t, { id: "part-2", blockId: "d", groupId: "grp" });
  run(w.db, "INSERT INTO assignment_groups (id, class_id, kind, title, data_json, due_date, created_by, created_at, audience) VALUES ('grp-partial', ?, 'blocks', 'Nur für Ben', '{\"sections\":[]}', NULL, ?, ?, 'students')", w.k5a, w.ids.t, NOW);
  assignment(w.db, w.k5a, w.ids.t, { id: "part-3", blockId: "a", groupId: "grp-partial", audience: "students" });
  // Plan, der Klasse freigegeben
  const plan = await w.json<{ id: string }>("t", "/api/sheets", "POST", { title: "Plan für die Klasse", slug: "plan-klasse", sections: [{ title: "Abschnitt", items: [{ text: "Übung a", blockIds: ["a"] }] }] });
  await w.call("t", `/api/sheets/${plan.id}/classes`, "PUT", { classIds: [w.k5a] });
  // Kapitel „Zum Üben“: Übung c ist für die Klasse freigegeben
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'c', ?, ?)", w.k5a, w.ids.t, NOW);
  // Aufgabenserie, der Klasse freigegeben
  const seriesId = insertWorksheet(w.db, w.ids.t, { title: "Serie für die Klasse", mode: "fixed", items: [{ blockId: "a", level: 1, task: { blockId: "a", level: 1, key: "k1", steps: [{ content: [] }] } }], slug: null, published: false } as never);
  run(w.db, "INSERT INTO worksheet_releases (worksheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", seriesId, w.k5a, w.ids.t, NOW);
  // offener Test der Klasse
  const examSeries = insertWorksheet(w.db, w.ids.t, { title: "Testserie", mode: "fixed", items: [{ blockId: "a", level: 1, task: { blockId: "a", level: 1, key: "k2", steps: [{ content: [] }] } }], slug: null, published: false } as never);
  const exam = await w.json<Exam>("t", "/api/exams", "POST", { classId: w.k5a, worksheetId: examSeries, settings: { variants: false, navigation: true, startCode: true, minutes: null } });
  await w.call("t", `/api/exams/${exam.id}/open`, "POST");
  // eine Runde eines echten Kindes: sie darf in der Vorschau nirgends auftauchen
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, assignment_id) VALUES (?, 'a', 2, 6, 6, 100, ?, 'hw-class')", w.ids.s1, NOW);

  const before = snapshot(w.db);
  const home = await w.json<ClassPreviewHome>("t", `/api/classes/${w.k5a}/preview/home`);
  assert.deepEqual(snapshot(w.db), before, "die Vorschau verändert keine Zeile");

  assert.equal(home.classId, w.k5a);
  assert.equal(home.className, "Klasse 5a");
  assert.deepEqual(home.grades, [5]);
  assert.equal(home.niveau, null);
  assert.equal(home.freiUeben, null, "ohne Einstellung ist alles frei");

  // Hausaufgaben: beide da, nichts erledigt, keine Runden; Teil-Hausaufgabe markiert
  const byId = new Map(home.assignments.map((item) => [item.id, item]));
  assert.ok(byId.has("hw-class"));
  const partial = byId.get(partialId)!;
  assert.equal(partial.partial, true, "Teil-Hausaufgabe trägt den Vermerk");
  assert.equal(partial.teacherName, "Lehrer");
  for (const item of home.assignments) {
    assert.equal(item.done, false);
    assert.equal(item.rounds, 0);
    assert.equal(item.bestScore, null);
    assert.equal(item.solved, undefined);
    assert.ok(!("recipients" in item), "keine Empfängerlisten");
  }
  // Gruppen: beide da, Teile offen; die Teil-Gruppe markiert
  const groups = new Map(home.groups.map((group) => [group.id, group]));
  assert.deepEqual(groups.get("grp")!.parts.map((part) => part.done), [false, false]);
  assert.equal(groups.get("grp")!.partial, undefined);
  assert.equal(groups.get("grp-partial")!.partial, true);
  // Pläne und Kapitel
  const sheetIds = home.sheets.map((item: ClassSheet) => item.sheet.id);
  assert.ok(sheetIds.includes(plan.id), "freigegebener Plan");
  assert.ok(sheetIds.some((id) => id.startsWith("frei:" + w.k5a + ":")), "Kapitel „Zum Üben“");
  assert.equal(home.sheets.find((item) => item.sheet.id === plan.id)!.teacherName, "Lehrer");
  assert.ok(home.sheets.every((item) => item.sheet.entryProgress === undefined), "kein Stand eines Kindes");
  // Serien
  assert.deepEqual(home.series.map((item: ClassSeries) => item.worksheet.title), ["Serie für die Klasse"]);
  assert.equal(home.series[0]!.worksheet.count, 1);
  // offener Test als „noch nicht begonnen“
  const cards = home.cards.exams as StudentExamCard[];
  assert.deepEqual(cards.map((card) => [card.id, card.attempt, card.needsCode]), [[exam.id, "none", true]]);
  // Karten der Stufe 2 sind ausdrücklich als fehlend benannt
  assert.deepEqual(home.cards.challenges, []);
  assert.deepEqual(home.cards.duels, []);
  assert.deepEqual(home.notShown, [], "Stufe 2 ist gebaut: nichts mehr als fehlend benannt");
  // keine Daten echter Kinder in der Antwort
  const raw = JSON.stringify(home);
  for (const id of [w.ids.s1, w.ids.s2]) assert.ok(!raw.includes(id), "keine Kind-IDs");
  for (const name of ["Anna Beispiel", "Ben Zweit"]) assert.ok(!raw.includes(name), "keine Kindnamen");
});

test("Zurückgezogene Übung verschwindet wie beim Kind", async () => {
  const withdrawnCatalog = new Map(catalog);
  const b = withdrawnCatalog.get("b")!;
  withdrawnCatalog.set("b", { ...b, withdrawn: true, ready: false });
  const w = world(withdrawnCatalog);
  assignment(w.db, w.k5a, w.ids.t, { id: "hw-a", blockId: "a" });
  assignment(w.db, w.k5a, w.ids.t, { id: "hw-b", blockId: "b" });
  const res = await w.call("t", `/api/classes/${w.k5a}/preview/home`);
  const home = await res.json() as ClassPreviewHome;
  assert.deepEqual(home.assignments.map((item) => item.id), ["hw-a"], "zurückgezogene Übung fehlt wie beim Kind");
});

test("Niveau und Frei-Regel kommen aus der Klasse", async () => {
  const w = world();
  run(w.db, "UPDATE classes SET grade = 12, level = 'gA', free_practice = ? WHERE id = ?", JSON.stringify({ modus: "bis-eigener" }), w.k5a);
  // Physik/Mathe-Bücher: freiBuecher liest den Katalog; ohne Jahrgang 11 im Buch bleibt „bis-eigener“ auf dem ersten Buch
  const home = await w.json<ClassPreviewHome>("t", `/api/classes/${w.k5a}/preview/home`);
  assert.deepEqual(home.grades, [12]);
  assert.equal(home.niveau, "gA");
  assert.deepEqual(home.freiUeben, { buecher: [5], kapitel: [] }, "Regel der Klasse (nur das Buch bis zum eigenen Jahrgang)");
});


test("Stufe 2: Challenge- und Duellkarten nur lesen, ohne Daten echter Kinder", async (t) => {
  freezeClock(t);
  const w = world();
  // Challenge der Klasse: zwei Teams, je ein Kind, eine Runde von Anna
  run(w.db, "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode, balanced) VALUES (?, 1, 'random', 1)", w.k5a);
  run(w.db, `INSERT INTO challenges (id, class_id, teacher_id, title, team_mode, settings_json, state, starts_on, ends_on, created_at)
             VALUES ('ch1', ?, ?, 'Wer zuerst sicher', 'random', '{"unit":"points","goalPerKid":15,"fromHour":0,"toHour":24,"capPerBlock":10}', 'running', '2026-11-01', '2026-11-30', ?)`, w.k5a, w.ids.t, NOW);
  run(w.db, "INSERT INTO challenge_teams (id, challenge_id, name, icon, color, sort) VALUES ('t1', 'ch1', 'Füchse', 'fox', 0, 0), ('t2', 'ch1', 'Eulen', 'owl', 1, 1)");
  run(w.db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES ('ch1', 't1', ?, '2026-11-01'), ('ch1', 't2', ?, '2026-11-01')", w.ids.s1, w.ids.s2);
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at) VALUES (?, 'a', 2, 6, 6, 100, ?)", w.ids.s1, NOW);
  // Duell der Klasse („Wer übt mehr“), angenommen
  run(w.db, `INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at)
             VALUES ('d1', 'practice', 'Klasse gegen Klasse', '{}', 'running', '2026-11-01', '2026-11-30', ?, ?)`, w.ids.t, NOW);
  run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES ('d1', ?, ?, ?, ?)", w.k5a, NOW, NOW, w.ids.t);

  const before = snapshot(w.db);
  const home = await w.json<ClassPreviewHome>("t", `/api/classes/${w.k5a}/preview/home`);
  assert.deepEqual(snapshot(w.db), before, "die Vorschau verändert keine Zeile");

  const challenges = home.cards.challenges;
  assert.equal(challenges.length, 1);
  const view = challenges[0]!;
  assert.equal(view.myTeam, null, "kein eigenes Team");
  assert.equal(view.count, undefined, "kein persönlicher Zählstand");
  assert.equal(view.practicingNow, undefined, "kein „übt gerade“");
  assert.deepEqual(view.names, {}, "keine Kindnamen");
  for (const team of view.standing.challenge.teams) assert.deepEqual(team.members, [], "keine Mitgliederlisten");
  assert.ok(view.standing.challenge.teams.every((team) => team.size === 1), "Teamgrößen bleiben");
  assert.equal(view.standing.challenge.state, "running");
  assert.ok(Object.keys(view.standing.today.points).length > 0);

  const duels = home.cards.duels;
  assert.equal(duels.length, 1);
  assert.equal(duels[0]!.myClassId, w.k5a);
  assert.equal(duels[0]!.count, undefined, "kein persönlicher Zählstand");
  assert.equal(duels[0]!.practicingNow, undefined);

  const raw = JSON.stringify(home.cards);
  for (const id of [w.ids.s1, w.ids.s2]) assert.ok(!raw.includes(id), "keine Kind-IDs in den Karten");
  for (const name of ["Anna Beispiel", "Ben Zweit"]) assert.ok(!raw.includes(name), "keine Kindnamen in den Karten");
});

test("Mein Fortschritt: neutrales Beispielkind der Klasse, nur lesen", async () => {
  const w = world();
  assignment(w.db, w.k5a, w.ids.t, { id: "hw-a", blockId: "a" });
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, assignment_id) VALUES (?, 'a', 2, 6, 6, 100, ?, 'hw-a')", w.ids.s1, NOW);

  const before = snapshot(w.db);
  const progress = await w.json<{ name: string; range: { preset: string }; done: Record<string, number>; newSure: unknown[]; better: unknown[]; weeks: { tasks: number }[]; chapters: { key: string }[]; practice: unknown[] }>("t", `/api/classes/${w.k5a}/preview/progress?zeitraum=jahr`);
  assert.deepEqual(snapshot(w.db), before, "die Vorschau verändert keine Zeile");

  assert.equal(progress.name, "Beispielkind");
  assert.equal(progress.range.preset, "jahr");
  assert.deepEqual(progress.done, { days: 0, tasks: 0, sure: 0, homework: 0 }, "noch nichts gemacht");
  assert.deepEqual(progress.newSure, []);
  assert.deepEqual(progress.better, []);
  assert.equal(progress.weeks.length, 8);
  assert.ok(progress.weeks.every((week) => week.tasks === 0), "keine Wochenaufgaben");
  assert.ok(progress.chapters.length > 0, "Kapitel der Klasse erscheinen");
  assert.ok(progress.practice.length > 0, "offene Hausaufgabe als nächster Schritt");
  const raw = JSON.stringify(progress);
  for (const id of [w.ids.s1, w.ids.s2]) assert.ok(!raw.includes(id), "keine Kind-IDs");
  for (const name of ["Anna Beispiel", "Ben Zweit"]) assert.ok(!raw.includes(name), "keine Kindnamen");
  // „4 Wochen“ funktioniert genauso
  const month = await w.json<{ range: { preset: string } }>("t", `/api/classes/${w.k5a}/preview/progress?zeitraum=4w`);
  assert.equal(month.range.preset, "4w");
  // Rechte wie beim Startbild
  assert.equal((await w.call("s1", `/api/classes/${w.k5a}/preview/progress`)).status, 403);
  assert.equal((await w.call("stranger", `/api/classes/${w.k5a}/preview/progress`)).status, 404);
});


test("Stufe 2: wirksam beendete Challenges und Duelle (ohne settle), alte fallen weg", async (t) => {
  freezeClock(t);
  const w = world();
  run(w.db, "INSERT INTO class_challenge_prefs (class_id, enabled, team_mode, balanced) VALUES (?, 1, 'random', 1)", w.k5a);
  const mkChallenge = (id: string, state: string, starts: string, ends: string) => run(w.db,
    `INSERT INTO challenges (id, class_id, teacher_id, title, team_mode, settings_json, state, starts_on, ends_on, created_at)
     VALUES (?, ?, ?, ?, 'random', '{"unit":"tasks","goalPerKid":6,"fromHour":0,"toHour":24,"capPerBlock":10}', ?, ?, ?, ?)`,
    id, w.k5a, w.ids.t, "Challenge " + id, state, starts, ends, NOW);
  const team = (challenge: string, id: string) => run(w.db, "INSERT INTO challenge_teams (id, challenge_id, name, icon, color, sort) VALUES (?, ?, ?, 'fox', 0, 0)", id, challenge, "Team " + id);
  // vorbei und älter als 7 Tage: erscheint nicht
  mkChallenge("old", "running", "2026-09-01", "2026-09-30"); team("old", "old-t"); run(w.db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES ('old', 'old-t', ?, '2026-09-01')", w.ids.s1);
  // vorbei, innerhalb von 7 Tagen, in der DB noch „running“: gilt als beendet und zählt die Runden
  mkChallenge("recent", "running", "2026-11-01", "2026-11-08"); team("recent", "recent-t"); run(w.db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES ('recent', 'recent-t', ?, '2026-11-01')", w.ids.s1);
  run(w.db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'a', 1, 6, 6, 100, '2026-11-05T09:00:00.000Z', '[{\"outcome\":\"first\",\"level\":1}]')", w.ids.s1);
  // alte „forming“, ebenfalls vorbei: beendet, Runden zählen (nicht wie forming leer)
  mkChallenge("forming", "forming", "2026-11-01", "2026-11-07"); team("forming", "forming-t"); run(w.db, "INSERT INTO challenge_members (challenge_id, team_id, student_id, joined_at) VALUES ('forming', 'forming-t', ?, '2026-11-01')", w.ids.s2);

  // Duell: vorbei und alt (fällt weg) sowie vorbei innerhalb von 7 Tagen (gilt als beendet)
  const mkDuel = (id: string, starts: string, ends: string) => {
    run(w.db, `INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at)
               VALUES (?, 'practice', ?, '{}', 'running', ?, ?, ?, ?)`, id, "Duell " + id, starts, ends, w.ids.t, NOW);
    run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES (?, ?, ?, ?, ?)", id, w.k5a, NOW, NOW, w.ids.t);
  };
  mkDuel("d-old", "2026-09-01", "2026-09-30");
  mkDuel("d-recent", "2026-11-01", "2026-11-08");

  const before = snapshot(w.db);
  const home = await w.json<ClassPreviewHome>("t", `/api/classes/${w.k5a}/preview/home`);
  assert.deepEqual(snapshot(w.db), before, "die Vorschau verändert keine Zeile");

  const ids = home.cards.challenges.map((view) => view.standing.challenge.id).sort();
  assert.deepEqual(ids, ["forming", "recent"], "alte (älter als 7 Tage) fehlt, wirksam beendete bleiben");
  for (const view of home.cards.challenges) {
    assert.equal(view.standing.challenge.state, "ended");
    assert.equal(view.myTeam, null);
    assert.ok(view.standing.challenge.teams.every((team) => team.members.length === 0));
  }
  const recent = home.cards.challenges.find((view) => view.standing.challenge.id === "recent")!;
  assert.ok(recent.standing.total["recent-t"] > 0, "Runden der wirksam beendeten Challenge zählen");
  const forming = home.cards.challenges.find((view) => view.standing.challenge.id === "forming")!;
  assert.equal(forming.standing.challenge.state, "ended");

  const duels = home.cards.duels.map((view) => view.standing.duel.id);
  assert.deepEqual(duels, ["d-recent"], "altes Duell fehlt, wirksam beendetes bleibt");
  assert.equal(home.cards.duels[0]!.standing.duel.state, "ended");
});

test("Serie öffnen: nur Serien der Klasse (Freigabe oder Hausaufgabe), Zugriff wie die Startseite, nichts geschrieben", async () => {
  const w = world();
  const item = { blockId: "a", level: 1, task: { blockId: "a", level: 1, key: "k1", steps: [{ content: [] }] } };
  const released = insertWorksheet(w.db, w.ids.t, { title: "Freigegeben", mode: "fixed", items: [item], slug: null, published: false } as never);
  const homework = insertWorksheet(w.db, w.ids.t, { title: "Als Hausaufgabe", mode: "fixed", items: [item], slug: null, published: false } as never);
  const foreign = insertWorksheet(w.db, w.ids.t, { title: "Nicht für die Klasse", mode: "fixed", items: [item], slug: null, published: false } as never);
  run(w.db, "INSERT INTO worksheet_releases (worksheet_id, class_id, teacher_id, created_at) VALUES (?, ?, ?, ?)", released, w.k5a, w.ids.t, NOW);
  run(w.db, `INSERT INTO assignments (id, class_id, kind, worksheet_id, level, count, due_date, created_by, created_at, audience)
             VALUES ('hw-serie', ?, 'worksheet', ?, 1, 1, NULL, ?, ?, 'students')`, w.k5a, homework, w.ids.t, NOW);
  const path = (id: string) => `/api/classes/${w.k5a}/preview/series/${id}`;
  const before = snapshot(w.db);
  const got = await w.json<{ title: string; items: unknown[] }>("t", path(released));
  assert.equal(got.title, "Freigegeben");
  assert.equal(got.items.length, 1);
  assert.equal((await w.json<{ title: string }>("t", path(homework))).title, "Als Hausaufgabe", "auch Teil-Hausaufgaben");
  assert.equal((await w.call("t", path(foreign))).status, 404, "Serie, die die Klasse nicht hat");
  assert.equal((await w.call("t", path("gibt-es-nicht"))).status, 404);
  assert.equal((await w.call("s1", path(released))).status, 403, "Kinder haben keine Vorschau");
  assert.equal((await w.call("stranger", path(released))).status, 404, "fremde Lehrkraft");
  assert.deepEqual(snapshot(w.db), before, "der Abruf schreibt nichts");
});
