// Testmodus (server/exams.ts, docs/TEST-MODUS.md) – npx tsx --test server/tests/exams.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import { insertWorksheet } from "../worksheets.ts";
import type { Worksheet } from "../../src/shared/api-types.ts";
import { autoScore } from "../exams.ts";
import type { Exam, ExamAnswer, ExamAttempt, ExamOverview, StudentExamCard, StudentExamResult, StudentExamRun } from "../../src/shared/exam-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c", "d", "e", "f"].map(block) }] },
    { number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Anteile", blocks: [block("g"), block("h")] }] },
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
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g5a), other: mk("o", "Andere", true, {}), s: mk("s", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k5a, call, json };
}

// Zwei Aufgaben: die erste mit 2 Schritten, die zweite mit 1 Schritt (Inhalte spielen für den Server keine Rolle)
const task = (key: string, steps: number) => ({ blockId: "a", level: 1, key, steps: Array.from({ length: steps }, () => ({ content: [] })) });
function series(db: Db, teacherId: string): string {
  return insertWorksheet(db, teacherId, { title: "Mini-Test", mode: "fixed", items: [{ blockId: "a", level: 1, task: task("k1", 2) }, { blockId: "a", level: 1, task: task("k2", 1) }], slug: null, published: false } as never);
}
const check = (status: ("ok" | "error" | "empty")[], codes?: (string | null)[]) => ({ inputs: status.map(() => ({ kind: "number", text: "1" })), status, at: new Date().toISOString(), ...(codes ? { codes } : {}) });
const answer = (steps: (ReturnType<typeof check> | null)[]) => ({ steps, at: "x" });

async function started(w: ReturnType<typeof world>, settings: object = { variants: false, navigation: true, startCode: true, minutes: null }) {
  const sid = series(w.db, w.ids.t);
  const exam = await w.json<Exam>("t", "/api/exams", "POST", { classId: w.k5a, worksheetId: sid, settings });
  const open = await w.json<Exam>("t", `/api/exams/${exam.id}/open`, "POST");
  return { exam, open };
}

test("Wertung: Felder gleich gewichtet, gleicher Fehlercode zählt einmal, leere Schritte 0, Viertel", () => {
  const item = { points: 2 };
  const full = autoScore(item, answer([check(["ok", "ok"]), check(["ok"])]) as unknown as ExamAnswer, 2);
  assert.equal(full.points, 2);
  const same = autoScore({ points: 4 }, answer([check(["error", "error", "error", "ok"], ["x.a", "x.a", "x.a", null])]) as unknown as ExamAnswer, 1);
  assert.equal(same.steps[0], 0.75, "drei gleiche Fehler = ein Fehler bei vier Feldern");
  assert.deepEqual(same.flags, [{ kind: "same-mistake", step: 0, code: "x.a", fields: 3 }]);
  assert.equal(same.points, 3);
  const mixed = autoScore({ points: 2 }, answer([check(["ok", "error", "ok"], [null, "y", null]), null]) as unknown as ExamAnswer, 2);
  assert.equal(mixed.steps[1], 0);
  assert.deepEqual(mixed.flags, [{ kind: "empty", step: 1 }]);
  assert.equal(mixed.points, 0.75, "(2/3 + 0)/2 · 2 = 0,667 → 0,75");
  assert.equal(autoScore({ points: 3 }, null, 2).points, 0);
});

test("Ablauf: anlegen, Code, Sperre 423, speichern, abgeben, kein zweiter Versuch", async () => {
  const w = world();
  const { exam, open } = await started(w);
  assert.equal(exam.state, "planned");
  assert.deepEqual(exam.items.map((i) => i.points), [2, 1], "Punkte = Anzahl der Schritte");
  assert.equal(open.state, "open");
  assert.match(open.code ?? "", /^\d{4}$/);

  const cards = await w.json<StudentExamCard[]>("s2", "/api/my-exams");
  assert.deepEqual(cards.map((c) => [c.id, c.attempt, c.needsCode, c.count]), [[exam.id, "none", true, 2]]);

  // Code falsch / fehlt
  assert.equal((await w.call("s2", `/api/exams/${exam.id}/start`, "POST", { code: "x" })).status, 403);

  // Kind s startet mit dem Code; damit gilt die Sperre
  assert.equal((await w.call("s", `/api/exams/${exam.id}/start`, "POST", { code: open.code })).status, 200);
  const locked = await w.call("s", "/api/my-exams");
  assert.equal(locked.status, 423);
  assert.deepEqual(await locked.json(), { error: "Du bearbeitest gerade einen Test. Gib ihn ab, dann geht es hier weiter.", code: "exam-active", examId: exam.id });
  assert.equal((await w.call("s", "/api/konto/aktivitaet")).status, 200, "Eingaben melden geht auch während eines Tests (Abmelden nach Inaktivität)");
  assert.equal((await w.call("s", "/api/me")).status, 200);
  assert.equal((await w.call("s", "/api/config")).status, 200);
  assert.equal((await w.call("s", `/api/exams/${exam.id}/run`)).status, 200);
  assert.equal((await w.call("s", "/api/classes")).status, 423);
  // Kind s2 ist frei
  assert.equal((await w.call("s2", "/api/classes")).status, 200);

  // speichern, Neuladen
  const save = await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 0, answer: answer([check(["ok", "error"], [null, "z"]), null]) });
  assert.equal(save.status, 200);
  assert.equal((await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 5, answer: answer([]) })).status, 400);
  const again = await w.json<StudentExamRun>("s", `/api/exams/${exam.id}/start`, "POST", { code: "falsch" });
  assert.equal(again.answers[0]?.steps[0]?.status.length, 2, "laufender Versuch ohne Code");
  assert.equal(again.tasks.length, 2);
  assert.equal(again.deadline, null);

  // Ergebnis erst nach Freigabe, Lehrkraft-Endpunkte nicht für Kinder
  assert.equal((await w.call("s", `/api/exams/${exam.id}/result`)).status, 403);
  assert.equal((await w.call("s", `/api/exams/${exam.id}`)).status, 423);

  // abgeben
  assert.equal((await w.call("s", `/api/exams/${exam.id}/submit`, "POST")).status, 200);
  assert.equal((await w.call("s", "/api/classes")).status, 200, "nach der Abgabe frei");
  assert.equal((await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 1, answer: answer([null]) })).status, 409);
  const second = await w.call("s", `/api/exams/${exam.id}/start`, "POST", { code: open.code });
  assert.equal(second.status, 409, "zweiter Start verboten");
  assert.equal(((await w.json<StudentExamCard[]>("s", "/api/my-exams"))[0]).attempt, "submitted");
  assert.equal((await w.call("other", `/api/exams/${exam.id}`)).status, 404, "fremde Lehrkraft");
});

test("Zeit, Beenden, Nachkorrektur, Freigabe, Ergebnis, CSV, Zurücksetzen", async () => {
  const w = world();
  const { exam, open } = await started(w, { variants: false, navigation: false, startCode: false, minutes: 30 });
  assert.equal(open.code, undefined, "ohne Startcode kein Code");
  const run1 = await w.json<StudentExamRun>("s", `/api/exams/${exam.id}/start`, "POST");
  assert.ok(run1.deadline && Date.parse(run1.deadline) - Date.parse(run1.startedAt) === 30 * 60_000);
  await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 0, answer: answer([check(["ok", "ok"]), check(["ok"])]) });
  await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 1, answer: answer([check(["error"], ["q"])]) });

  // Zeit abgelaufen → gilt als abgegeben (Sperre weg), kein Speichern mehr
  run(w.db, "UPDATE exam_attempts SET deadline_at = ? WHERE exam_id = ? AND student_id = ?", new Date(Date.now() - 60_000).toISOString(), exam.id, w.ids.s);
  assert.equal((await w.call("s", "/api/classes")).status, 200);
  assert.equal((await w.call("s", `/api/exams/${exam.id}/answer`, "PUT", { index: 1, answer: answer([null]) })).status, 409);

  // Kind s2 hat einen offenen Versuch; Beenden gibt ihn ab
  await w.json("s2", `/api/exams/${exam.id}/start`, "POST");
  assert.equal((await w.call("s2", "/api/classes")).status, 423);
  assert.equal((await w.call("t", `/api/exams/${exam.id}/release`, "POST")).status, 409, "erst beenden");
  const closed = await w.json<Exam>("t", `/api/exams/${exam.id}/close`, "POST");
  assert.equal(closed.state, "closed");
  assert.equal((await w.call("s2", "/api/classes")).status, 200);
  assert.equal((await w.call("s2", `/api/exams/${exam.id}/start`, "POST")).status, 409);

  const overview = await w.json<ExamOverview>("t", `/api/exams/${exam.id}`);
  assert.equal(overview.students.length, 2);
  const anna = overview.attempts.find((a) => a.studentId === w.ids.s)!;
  assert.ok(anna.submittedAt);
  assert.deepEqual([anna.points, anna.maxPoints, anna.percent], [2, 3, 67]);
  assert.deepEqual(anna.auto[1].flags, []);
  const ben = overview.attempts.find((a) => a.studentId === w.ids.s2)!;
  assert.deepEqual([ben.points, ben.percent], [0, 0]);
  assert.ok(ben.auto[0].flags.some((f) => f.kind === "empty"));

  // Override geht vor Auto; ungültige Punkte abgelehnt
  assert.equal((await w.call("t", `/api/exams/${exam.id}/attempts/${w.ids.s}/override`, "PUT", { index: 1, override: { points: 2 } })).status, 400);
  const fixed = await w.json<ExamAttempt>("t", `/api/exams/${exam.id}/attempts/${w.ids.s}/override`, "PUT", { index: 1, override: { points: 0.5, note: "halbe Punkte" } });
  assert.deepEqual([fixed.points, fixed.percent, fixed.overrides[1]?.note], [2.5, 83, "halbe Punkte"]);
  const reviewed = await w.json<ExamAttempt>("t", `/api/exams/${exam.id}/attempts/${w.ids.s}/reviewed`, "PUT", { reviewed: true });
  assert.equal(reviewed.reviewed, true);

  // Ergebnis nur nach Freigabe
  assert.equal((await w.call("s", `/api/exams/${exam.id}/result`)).status, 403);
  assert.equal((await w.json<Exam>("t", `/api/exams/${exam.id}/release`, "POST")).state, "released");
  const result = await w.json<StudentExamResult>("s", `/api/exams/${exam.id}/result`);
  assert.deepEqual([result.points, result.maxPoints, result.percent, result.items[1].note, result.items[1].points], [2.5, 3, 83, "halbe Punkte", 0.5]);
  const card = (await w.json<StudentExamCard[]>("s", "/api/my-exams"))[0];
  assert.deepEqual(card.result, { points: 2.5, maxPoints: 3, percent: 83 });
  assert.equal((await w.call("s", "/api/exams/" + exam.id + "/attempts/" + w.ids.s2 + "/reviewed", "PUT", { reviewed: true })).status, 403, "Kind darf nicht korrigieren");

  // CSV: BOM, Semikolon, Dezimalkomma
  const bytes = Buffer.from(await (await w.call("t", `/api/exams/${exam.id}/export.csv`)).arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], "BOM");
  const csv = bytes.toString("utf8");
  assert.ok(csv.startsWith("\uFEFFName;Aufgabe 1 (max. 2);Aufgabe 2 (max. 1);Summe;Maximal;Prozent"));
  assert.ok(csv.includes("Anna Beispiel;2;0,5;2,5;3;83"));

  // Zurücksetzen: Nachschreiben wäre wieder möglich (hier nur: Versuch weg)
  assert.deepEqual(await w.json("t", `/api/exams/${exam.id}/attempts/${w.ids.s2}/reset`, "POST"), { ok: true });
  assert.equal((await w.json<ExamOverview>("t", `/api/exams/${exam.id}`)).attempts.length, 1);
  assert.deepEqual(await w.json("t", `/api/exams/${exam.id}`, "DELETE"), { ok: true });
  assert.equal((await w.call("t", `/api/exams/${exam.id}`)).status, 404);
  assert.equal((await w.json<Exam[]>("t", `/api/classes/${w.k5a}/exams`)).length, 0);
});

// Vorbereiteter Test: Aufgabenserie mit kind "test" (Einstellungen und Punkte im Blatt)
const gapTask = (key: string) => ({ blockId: "a", level: 1, key, steps: [{ instruction: "Rechne.", hint: "", explanation: "", content: [{ t: "text", parts: ["1 + 1 = ", { gap: "number", answer: 2 }] }] }] });

test("Test als Aufgabenserie: speichern, Liste, nicht verteilbar, Anlegen aus dem Test", async () => {
  const w = world();
  const body = {
    title: "Vorbereiteter Test", mode: "fixed", slug: "oeffentlich", published: true, kind: "test",
    items: [{ blockId: "a", level: 1, task: gapTask("t1") }, { blockId: "a", level: 1, task: gapTask("t2") }],
    exam: { settings: { variants: true, navigation: false, startCode: true, minutes: 20 }, points: [2, 1.3] },
  };
  const made = await w.json<Worksheet>("t", "/api/worksheets", "POST", body);
  assert.equal(made.kind, "test");
  assert.equal(made.mode, "variant-same-level", "eigene Werte je Kind bestimmen die Art der Zahlen");
  assert.equal(made.published, false, "kein öffentlicher Link");
  assert.equal(made.slug, null);
  assert.deepEqual(made.exam, { settings: { variants: true, navigation: false, startCode: true, minutes: 20 }, points: [2, 1.25] }, "Punkte in Vierteln");

  // ungültig: ohne exam, falsche Punktzahl, falsche Art
  assert.equal((await w.call("t", "/api/worksheets", "POST", { ...body, exam: undefined })).status, 400);
  assert.equal((await w.call("t", "/api/worksheets", "POST", { ...body, exam: { ...body.exam, points: [1] } })).status, 400);
  assert.equal((await w.call("t", "/api/worksheets", "POST", { ...body, exam: { ...body.exam, points: [0, 1] } })).status, 400);
  assert.equal((await w.call("t", "/api/worksheets", "POST", { ...body, kind: "quiz" })).status, 400);

  // normale Serien haben keine Art
  const plain = await w.json<Worksheet>("t", "/api/worksheets", "POST", { title: "Serie", mode: "fixed", slug: null, published: false, items: body.items });
  assert.equal(plain.kind, undefined);
  assert.equal(plain.exam, undefined);

  // ändern behält den Test; ein Aufrufer ohne kind (z. B. MCP) macht ihn nicht zur Serie
  const changed = await w.json<Worksheet>("t", `/api/worksheets/${made.id}`, "PUT", { title: "Umbenannt", mode: "fixed", slug: null, published: false, items: body.items });
  assert.equal(changed.kind, "test");
  assert.deepEqual(changed.exam?.points, [2, 1.25]);

  // als Hausaufgabe oder Freigabe nicht verteilbar
  const dist = await w.call("t", "/api/assign/distribute", "POST", { target: { type: "series", worksheetId: made.id }, mode: "release", classIds: [w.k5a] });
  assert.equal(dist.status, 400);

  // Anlegen: Einstellungen und Punkte aus dem Test
  const exam = await w.json<Exam>("t", "/api/exams", "POST", { classId: w.k5a, worksheetId: made.id, settings: made.exam!.settings, points: made.exam!.points });
  assert.deepEqual(exam.items.map((i) => i.points), [2, 1.25]);
  assert.equal(exam.settings.minutes, 20);
  assert.equal(exam.title, "Umbenannt");
});

test("Startseite: bei geplantem oder laufendem Test fragt der Client alle 15 s (home-cards), sonst alle 60 s", async () => {
  const w = world();
  const refresh = async () => (await w.json<{ refreshMs: number; exams: unknown[] }>("s2", "/api/home-cards")).refreshMs;
  assert.equal(await refresh(), 60_000, "kein Test");
  const sid = series(w.db, w.ids.t);
  const exam = await w.json<Exam>("t", "/api/exams", "POST", { classId: w.k5a, worksheetId: sid, settings: { variants: false, navigation: true, startCode: false, minutes: null } });
  assert.equal(await refresh(), 15_000, "geplant: Kind sieht noch nichts, die Lehrkraft kann jeden Moment starten");
  assert.equal((await w.json<{ exams: unknown[] }>("s2", "/api/home-cards")).exams.length, 0);
  await w.json("t", `/api/exams/${exam.id}/open`, "POST");
  assert.equal(await refresh(), 15_000, "läuft");
  assert.equal((await w.json<{ exams: unknown[] }>("s2", "/api/home-cards")).exams.length, 1, "Karte ist da");
  await w.json("t", `/api/exams/${exam.id}/close`, "POST");
  assert.equal(await refresh(), 60_000, "beendet");
});
