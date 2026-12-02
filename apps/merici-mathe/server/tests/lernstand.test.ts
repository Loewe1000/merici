// Tests: Lernstand – Regeln „sicher / auf dem Weg / braucht Unterstützung“ (KONZEPT 4.1), Problemstellen, „Das fällt
// auf“, Rechte der Endpunkte, CSV-Format und Gesprächsbogen als PDF (Typst) – npx tsx --test server/tests/lernstand.test.ts

import { classTag, configureCache, invalidate } from "@schule/kern/server/cache.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { ensureClassFocusColumn } from "@schule/kern/server/class-focus-schema.ts";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import {
  blockStatus, classTrio, coverageNeeded, coverageOf, groupStatus, groupStatusDetail, levelStatus, problemOf, progressOf, recurringError, schoolDaysBetween, shareWords, sureNeeded, type LsItem,
} from "@schule/kern/server/lernstand-rules.ts";
import { blockZustand, csvCell, pdfPages, shortQuestion, toCsv } from "../export.ts";
import { classTaskStats, resolveRange } from "../lernstand.ts";
import { classWorkbook, type ClassExport } from "@schule/kern/server/export-class.ts";
import type { ClassLernstand, ClassStudents, MyProgress, ProblemDetail, StudentProfile } from "../../src/shared/lernstand.ts";

// ---------------------------------------------------------------------------
// Regeln

const items = (spec: string, level: Level = 2): LsItem[] =>
  [...spec].map((ch, i) => ({ level, ok: ch === "1", first: ch === "1", at: `2026-09-${String(1 + Math.floor(i / 6)).padStart(2, "0")}T10:00:00.000Z`, run: Math.floor(i / 6) }));

test("Stufe: sicher ab 10 Aufgaben mit 8 der letzten 10 ohne Lösungsweg", () => {
  assert.equal(levelStatus([]), "offen");
  assert.equal(levelStatus(items("101101011")), "weg", "9 Aufgaben reichen für die 10er-Regel nicht, die letzten 5 auch nicht");
  assert.equal(levelStatus(items("111111111")), "sicher", "9 fehlerfreie: die letzten 5 Aufgaben über Rundengrenzen (6 + 3)");
  assert.equal(levelStatus(items("1111111100")), "sicher", "8 von 10");
  assert.equal(levelStatus(items("1111111000")), "weg", "7 von 10");
  // frühe Fehler zählen nicht: nur die letzten 10
  assert.equal(levelStatus(items("0000001111111111")), "sicher");
  assert.equal(levelStatus(items("00001")), "hilfe", "ab 5 Aufgaben unter 50 %");
  assert.equal(levelStatus(items("0000")), "weg", "gerade begonnen");
  assert.equal(levelStatus(items("00011")), "hilfe");
  assert.equal(levelStatus(items("00111")), "weg", "60 %");
});

test("Übung: sicher nur über mittel/schwer, leicht gemeistert allein reicht nicht", () => {
  const easy = items("1111111111", 1);
  assert.equal(blockStatus(easy, [1, 2, 3]), "weg");
  assert.equal(blockStatus([...easy, ...items("1111111111", 2)], [1, 2, 3]), "sicher");
  assert.equal(blockStatus(items("1111111111", 3), [1, 2, 3]), "sicher", "schwer sicher zählt auch");
  assert.equal(blockStatus(items("1111111111", 1), [1]), "sicher", "Übung nur mit leicht");
  assert.equal(blockStatus(items("00000", 1), [1, 2, 3]), "hilfe");
  // leicht/mittel zählen für „braucht Unterstützung“, schwer nicht
  assert.equal(blockStatus(items("00000", 3), [1, 2, 3]), "weg");
  assert.equal(blockStatus([], [1, 2]), "offen");
  assert.equal(blockStatus(items("11", 2), [1, 2, 3], 2), "weg", "eine kleine Runde gemeistert reicht nicht mehr");
  assert.equal(blockStatus([], [1, 2, 3], 2), "sicher", "Altbestand: gemeistert, aber keine Aufgabe im letzten Jahr");
  assert.equal(blockStatus(items("11", 1), [1, 2, 3], 1), "weg", "leicht gemeistert allein nicht");
});

test("Stufe: sicher auch durch die letzte Runde mit mindestens 5 Aufgaben und 80 %", () => {
  const run = (spec: string, n: number): LsItem[] => [...spec].map((ch) => ({ level: 2 as Level, ok: ch === "1", at: `2026-09-${String(10 + n).padStart(2, "0")}T10:00:00.000Z`, run: n }));
  assert.equal(levelStatus(run("11110", 1)), "sicher", "4 von 5");
  assert.equal(levelStatus(run("1111", 1)), "weg", "4 Aufgaben sind zu wenig");
  assert.equal(levelStatus(run("11100", 1)), "weg", "3 von 5");
  // schwache Runde danach: zurück auf „auf dem Weg“, nicht tiefer
  assert.equal(levelStatus([...run("111111", 1), ...run("100", 2)]), "weg");
  assert.equal(levelStatus([...run("100", 1), ...run("111111", 2)]), "sicher", "zählt die letzte Runde");
  // kurze fehlerfreie Runde nach einer starken nimmt „sicher“ nicht weg (die letzten 5 Aufgaben über Rundengrenzen)
  assert.equal(levelStatus([...run("111111", 1), ...run("111", 2)]), "sicher", "6/6 dann 3/3");
  assert.equal(levelStatus([...run("111111", 1), ...run("00", 2)]), "weg", "6/6 dann 0/2: letzte 5 nur 3 von 5");
  assert.equal(levelStatus([...run("100", 1), ...run("111", 2)]), "weg", "nur 5 Aufgaben mit 3/5");
});

test("Menge der Klasse: Median und Höchstwert nur über Kinder mit Aufgaben", () => {
  assert.deepEqual(classTaskStats([0, 2, 22, 61]), { median: 22, max: 61 });
  assert.deepEqual(classTaskStats([0, 0]), { median: 0, max: 0 });
  assert.deepEqual(classTaskStats([48]), { median: 48, max: 48 });
});

test("Kapitel: „sicher“ braucht Mindestumfang (Hälfte der verteilten Übungen geübt)", () => {
  const rep = (n: number, st: "sicher" | "weg" | "hilfe" | "offen") => Array<typeof st>(n).fill(st);
  assert.deepEqual([1, 2, 5, 30, 31].map(coverageNeeded), [1, 1, 3, 15, 16]);
  // 6 von 30 angefasst, alle sicher: nur „sicher im Geübten“, Stand bleibt auf dem Weg
  const few = [...rep(6, "sicher"), ...rep(24, "offen")];
  assert.deepEqual(groupStatusDetail(few), { status: "weg", partial: true });
  assert.equal(groupStatus(few), "weg");
  // 15 von 30 geübt: Mindestumfang erreicht
  assert.deepEqual(groupStatusDetail([...rep(15, "sicher"), ...rep(15, "offen")]), { status: "sicher", partial: false });
  assert.equal(groupStatus([...rep(14, "sicher"), ...rep(16, "offen")]), "weg", "14 von 30 zu wenig");
  // Abschnitt (all): auch hier Mindestumfang
  assert.equal(groupStatus(["sicher", "offen", "offen"], { all: true }), "weg");
  assert.equal(groupStatus(["sicher", "sicher", "offen"], { all: true }), "sicher");
  // Unterstützungsbedarf und „noch nicht geübt“ bleiben unabhängig vom Umfang
  assert.equal(groupStatus(["hilfe", "offen", "offen", "offen"]), "hilfe");
  assert.equal(groupStatus(rep(30, "offen")), "offen");
  assert.deepEqual(groupStatusDetail(["weg", "offen"]), { status: "weg", partial: false });
  assert.deepEqual(coverageOf(["sicher", "weg", "hilfe", "offen", "offen"]), { sicher: 1, weg: 1, hilfe: 1, offen: 2, total: 5, practiced: 3 });
});

test("Kapitel: 2/3 sicher (aufgerundet) und keine mit Unterstützungsbedarf", () => {
  assert.deepEqual([3, 4, 5, 24].map(sureNeeded), [2, 3, 4, 16]);
  assert.equal(groupStatus(["sicher", "sicher", "sicher", "weg"]), "sicher");
  assert.equal(groupStatus(["sicher", "sicher", "weg", "weg"]), "weg", "2 von 4 geübten reicht nicht");
  assert.equal(groupStatus(["sicher", "sicher", "weg", "offen", "offen"]), "sicher", "2/3 der geübten");
  assert.equal(groupStatus(["sicher", "sicher", "sicher", "hilfe"]), "weg", "Unterstützung blockiert sicher");
  assert.equal(groupStatus(["hilfe", "weg", "weg", "offen"]), "hilfe", "1/3 der geübten");
  assert.equal(groupStatus(["hilfe", "weg", "weg", "weg"]), "weg", "1 von 4 geübten");
  assert.equal(groupStatus(["offen", "offen"]), "offen");
});

test("Klassen-Trio: Kinder je Stufe, höhere Stufe und Altbestand zählen als geschafft", () => {
  const blocks = [{ id: "a", levels: [1, 2] as Level[] }];
  const kids = [
    { items: new Map([["a", items("1111111111", 2)]]) },
    { items: new Map([["a", items("11", 1)]]), mastered: new Map([["a", 1]]) },
    { items: new Map([["a", items("000000", 1)]]) },
    { items: new Map<string, LsItem[]>() },
  ];
  const trio = classTrio(kids, blocks);
  assert.deepEqual(trio[1], { sicher: 1, weg: 1, hilfe: 1, offen: 1 });
  const legacy = classTrio([{ items: new Map<string, LsItem[]>(), mastered: new Map([["a", 1]]) }], blocks);
  assert.deepEqual(legacy[1], { sicher: 1, weg: 0, hilfe: 0, offen: 0 });
  assert.deepEqual(trio[2], { sicher: 1, weg: 0, hilfe: 0, offen: 3 });
  assert.equal(trio[3], undefined);
});

test("Problemstelle: 3 Kinder unter 50 % oder wiederkehrender Fehlercode", () => {
  const low = items("000001", 2);
  const good = items("111111", 2);
  const none = { kids: [{ id: "a", items: good, mistakes: [] }, { id: "b", items: low, mistakes: [] }, { id: "c", items: good, mistakes: [] }, { id: "d", items: good, mistakes: [] }], levels: [1, 2] as Level[] };
  assert.equal(problemOf(none), null, "ein Kind reicht nicht");
  const three = problemOf({ ...none, kids: none.kids.map((k) => ({ ...k, items: low })) });
  assert.equal(three?.kids.size, 4);
  assert.equal(three?.level, 2);
  // mindestens 3 Kinder UND mindestens 30 % der geübten
  const few = problemOf({ levels: [2], kids: [{ id: "a", items: low, mistakes: [] }, { id: "b", items: low, mistakes: [] }, { id: "e", items: good, mistakes: [] }] });
  assert.equal(few, null, "2 Kinder reichen nicht");
  const many = Array.from({ length: 12 }, (_, i) => ({ id: "k" + i, items: i < 3 ? low : good, mistakes: [] as never[] }));
  assert.equal(problemOf({ levels: [2], kids: many }), null, "3 von 12 sind unter 30 %");
  assert.equal(problemOf({ levels: [2], kids: many.slice(0, 10) })?.kids.size, 3, "3 von 10 = 30 %");
  const m = [{ code: "x", tag: "falsche Richtung", n: 1, fixed: 0 }];
  const codes = problemOf({ levels: [2], kids: ["a", "b", "c"].map((id) => ({ id, items: good, mistakes: [m, m] })) });
  assert.equal(codes?.kids.size, 3, "Fehlercode bei 3 Kindern in je 2 Runden");
  assert.equal(problemOf({ levels: [2], kids: ["a", "b", "c"].map((id) => ({ id, items: good, mistakes: [m] })) }), null, "einmaliger Fehler zählt nicht");
});

test("Das fällt auf: Fortschritt, wiederkehrender Fehler, Pause (Schultage)", () => {
  const round = (ok: number, tasks = 6, day = 1) => ({ run: day, at: `2026-09-${String(day).padStart(2, "0")}T10:00:00.000Z`, level: 2 as Level, tasks, ok });
  assert.equal(progressOf([round(2), round(3), round(3)]), null, "zu wenige Runden");
  const up = progressOf([round(2, 6, 1), round(3, 6, 2), round(3, 6, 3), round(6, 6, 4), round(6, 6, 5), round(5, 6, 6)]);
  assert.ok(up && up.k === 3 && up.before.ok === 8 && up.now.ok === 17);
  assert.equal(progressOf([round(4), round(4), round(4), round(5), round(5), round(5)]), null, "unter 25 Prozentpunkten");
  assert.equal(progressOf([round(1, 4), round(4, 4), round(4, 4), round(4, 4)]), null, "je mindestens 10 Aufgaben");

  const mk = (code: string | null, day: number) => ({ at: `2026-09-${String(day).padStart(2, "0")}T10:00:00.000Z`, level: 1 as Level, mistakes: code ? [{ code, tag: "mit 100 statt 60", n: 2, fixed: 1 }] : [] });
  assert.equal(recurringError([mk("z", 1), mk("z", 2), mk(null, 3), mk("z", 4)])?.rounds, 3);
  assert.equal(recurringError([mk("z", 1), mk("z", 2), mk(null, 3), mk(null, 4), mk("z", 5)]), null, "nur die letzten 4 Runden");
  assert.equal(recurringError([mk("z", 1), mk("z", 2)]), null);

  assert.equal(schoolDaysBetween("2026-09-18", "2026-09-28"), 6, "Fr → Mo über zwei Wochenenden: 6 Schultage");
  assert.equal(schoolDaysBetween("2026-09-15", "2026-09-28"), 9);
  assert.equal(schoolDaysBetween("2026-10-09", "2026-10-27"), 2, "Herbstferien 12.–24.10.2026 zählen nicht");
  assert.equal(schoolDaysBetween("2026-12-28", "2026-12-31"), 0, "Weihnachtsferien");
  assert.equal(schoolDaysBetween("2027-04-30", "2027-05-04"), 2, "1. Mai ist Samstag; Mo 3. und Di 4.5. zählen");
  assert.equal(schoolDaysBetween("2026-10-29", "2026-11-02"), 2, "Reformationstag Sa 31.10.; Fr 30.10. und Mo 2.11.");
  assert.deepEqual([10, 30, 50, 70, 90].map(shareWords), ["fast keine", "etwa ein Viertel", "ungefähr die Hälfte", "die meisten", "fast alle"]);
});

test("Zeitraum: Schuljahr, 4 Wochen, diese Woche, frei – nie weiter zurück als 365 Tage", () => {
  assert.deepEqual(resolveRange({}, "2026-09-28"), { from: "2026-08-01", to: "2026-09-28", preset: "jahr" });
  assert.deepEqual(resolveRange({ zeitraum: "4w" }, "2026-09-28"), { from: "2026-09-01", to: "2026-09-28", preset: "4w" });
  // diese Woche: ab Montag; Sonntag gehört zur Woche davor
  assert.deepEqual(resolveRange({ zeitraum: "woche" }, "2026-09-30"), { from: "2026-09-28", to: "2026-09-30", preset: "woche" });
  assert.deepEqual(resolveRange({ zeitraum: "woche" }, "2026-09-28"), { from: "2026-09-28", to: "2026-09-28", preset: "woche" });
  assert.deepEqual(resolveRange({ zeitraum: "woche" }, "2026-10-04"), { from: "2026-09-28", to: "2026-10-04", preset: "woche" });
  assert.equal(resolveRange({}, "2027-03-01").from, "2026-08-01");
  assert.equal(resolveRange({ zeitraum: "frei", von: "2020-01-01" }, "2026-09-28").from, "2025-09-29");
  assert.equal(resolveRange({ zeitraum: "frei", von: "quatsch" }, "2026-09-28").preset, "jahr");
});

test("CSV: Semikolon, Anführungszeichen, Schutz vor Formeln, BOM und CRLF", () => {
  assert.equal(csvCell("Emil S."), "Emil S.");
  assert.equal(csvCell("a;b"), '"a;b"');
  assert.equal(csvCell('sagt "hallo"'), '"sagt ""hallo"""');
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("+1"), "'+1");
  assert.equal(csvCell("-3"), "'-3");
  assert.equal(csvCell("@SUM(A1)"), "'@SUM(A1)");
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(42), "42");
  const csv = toCsv(["a", "b"], [["x", 1], ["=y;z", null]]);
  assert.ok(csv.startsWith("﻿a;b\r\n"));
  assert.equal(csv, "﻿a;b\r\nx;1\r\n\"'=y;z\";\r\n");
});

// ---------------------------------------------------------------------------
// API

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Natürliche Zahlen", sections: [
      { number: "1.1", title: "Daten", blocks: [block("a"), block("b")] },
      { number: "1.2", title: "Runden", blocks: [block("c")] },
    ] },
    { number: "2", title: "Rechnen", sections: [{ number: "2.1", title: "Addieren", blocks: [block("d")] }] },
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
  const g6b = { "2": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, { ...g5a, ...g6b }),
    other: mk("o", "Andere", true, g5a),
    s: mk("s", "Anna Beispiel", false, g5a),
    s2: mk("s2", "=Ben Formel", false, g5a),
    s6: mk("s6", "Kind 6b", false, g6b),
  };
  run(db, "UPDATE users SET has_logged_in = 1 WHERE id IN (?, ?)", ids.s, ids.s2);
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const req = (who: keyof typeof ids, p: string, method = "GET") => app.request(p, { method, headers: { Cookie: cookie[who] } });
  const json = async <T>(who: keyof typeof ids, p: string) => (await (await req(who, p)).json()) as T;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", ids.t, k5a, k6b);
  return { db, app, cookie, req, json, ids, k5a, k6b };
}

/** Runde direkt speichern (created_at frei wählbar) */
function addRound(db: Db, userId: string, blockId: string, outcomes: string, level: Level, daysAgo: number, assignmentId: string | null = null, mistakes: unknown = null) {
  const list = [...outcomes].map((ch) => ({ level, outcome: ch === "1" ? "first" : ch === "2" ? "second" : "failed" }));
  const at = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  run(db, `INSERT INTO results (user_id, block_id, level, assignment_id, correct, total, score, created_at, items_json, mistakes_json) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    userId, blockId, level, assignmentId, list.filter((i) => i.outcome !== "failed").length, list.length, at, JSON.stringify(list), mistakes ? JSON.stringify(mistakes) : null);
}

test("API: Lernstand, Schüler:innen, Kind, Problemstelle – Rechte und Inhalte", async () => {
  const w = world();
  const due = new Date(Date.now() + 3 * 86_400_000).toLocaleDateString("sv-SE");
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'a', 2, 6, ?, ?, ?)", w.k5a, due, w.ids.t, new Date(Date.now() - 5 * 86_400_000).toISOString());
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'c', ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  const m = [{ code: "richtung", tag: "falsche Richtung", n: 2, fixed: 1 }];
  // Anna: a mittel sicher; Ben: a schwach, wiederkehrender Fehler
  addRound(w.db, w.ids.s, "a", "111111", 2, 4, "h1");
  addRound(w.db, w.ids.s, "a", "111112", 2, 3);
  addRound(w.db, w.ids.s2, "a", "000011", 2, 6, null, m);
  addRound(w.db, w.ids.s2, "a", "000001", 2, 4, null, m);
  addRound(w.db, w.ids.s2, "a", "000101", 2, 2, null, m);

  // Rechte: Kind 403, fremde Lehrkraft 403, Kind nicht in der Klasse 404
  assert.equal((await w.req("s", `/api/classes/${w.k5a}/lernstand`)).status, 403);
  assert.equal((await w.req("other", `/api/classes/${w.k5a}/lernstand`)).status, 403);
  assert.equal((await w.req("t", `/api/classes/${w.k5a}/students/${w.ids.s6}/profile`)).status, 404);
  assert.equal((await w.req("t", `/api/classes/${w.k6b}/students/${w.ids.s}/export.csv`)).status, 404);
  assert.equal((await w.req("other", `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.pdf`)).status, 403);
  assert.equal((await w.req("s", `/api/classes/${w.k5a}/export.csv`)).status, 403);

  const ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.chapters.map((c) => c.key), ["5-1"], "nur Kapitel mit verteilten Übungen");
  assert.deepEqual(ls.chapters[0].blockIds, ["a", "c"]);
  assert.equal(ls.currentChapter, "5-1");
  assert.equal(ls.chapters[0].homework?.due, due);
  assert.equal(ls.kennzahlen.homework.open, 1);
  assert.equal(ls.kennzahlen.homework.next?.done, 1);
  // Mittel: Anna hat nur a geübt und ist dort sicher → sicher; Ben braucht Unterstützung
  assert.deepEqual(ls.chapters[0].trio[2], { sicher: 1, weg: 0, hilfe: 1, offen: 0 }, "bezogen auf die geübten Übungen");

  const students = await w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder`);
  const anna = students.students.find((s) => s.id === w.ids.s)!;
  const ben = students.students.find((s) => s.id === w.ids.s2)!;
  assert.equal(anna.sure, 1);
  assert.equal(anna.coverage.practiced, anna.practiced, "Abdeckung = geübte Übungen des Kapitels");
  assert.equal(anna.coverage.total, anna.total);
  assert.equal(anna.coverage.sicher + anna.coverage.weg + anna.coverage.hilfe + anna.coverage.offen, anna.total);
  assert.equal(anna.coverage.sicher, anna.sure);
  assert.ok(anna.tasks > 0, "bearbeitete Aufgaben im Kapitel");
  assert.equal(students.classTasks.max, Math.max(...students.students.map((st) => st.tasks)), "Höchstwert der Klasse = Bezug der Balkenlänge");
  assert.ok(students.classTasks.median <= students.classTasks.max && students.classTasks.median > 0);
  assert.equal(anna.homework.running, 0);
  assert.equal(anna.homework.onTime, 0, "vorzeitig erledigt zählt erst ab dem Termin als fällig");
  assert.equal(anna.homework.due, 0);
  assert.equal(ben.status, "hilfe");
  assert.equal(ben.notice?.kind, "err");
  assert.equal(ben.notice?.words, "falsche Richtung");
  assert.equal(ben.notice?.block, "Übung a", "Übung in der zweiten Zeile des Chips");
  assert.deepEqual(ben.notice?.facts.length, 2);

  // Übungsstand nur für Empfänger (?kinder=…): Hausaufgabe an einzelne Kinder zählt nur diese
  const standAll = await w.json<{ kids: Record<string, number>; students: Record<string, unknown> }>("t", `/api/classes/${w.k5a}/lernstand/uebung/a`);
  const standOne = await w.json<{ kids: Record<string, number>; students: Record<string, unknown> }>("t", `/api/classes/${w.k5a}/lernstand/uebung/a?kinder=${w.ids.s}`);
  assert.deepEqual(Object.keys(standOne.students), [w.ids.s]);
  assert.equal(Object.values(standOne.kids).reduce((n, v) => n + v, 0), 1);
  assert.ok(Object.keys(standAll.students).length > 1);

  const profile = await w.json<StudentProfile>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/profile`);
  // „Fürs Gespräch“ nennt den häufigsten Fehler (eine Quelle: kidMistakes) mit Übung, Kapitel, Stand und Zähler; „Das fällt auf“ wiederholt ihn nicht
  const talkMistake = profile.forTalk?.mistake;
  assert.ok(talkMistake, "häufiger Fehler in „Fürs Gespräch“");
  assert.equal(talkMistake.action.type, "runs");
  assert.ok(talkMistake.rounds >= 2 && talkMistake.fixedRounds <= talkMistake.rounds);
  assert.ok(talkMistake.title && talkMistake.status, "Übung und Stand je Zeile");
  assert.ok(!profile.notices.some((n) => n.kind === "err"), "keine Doppelung des Fehlers in den Hinweisen");
  assert.equal((await w.json<{ top: { blockId: string } | null }>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/mistakes`)).top?.blockId, talkMistake.blockId, "Reiter Runden & Fehler: gleiche Übung zuerst");
  assert.ok(!profile.notices.some((n) => n.kind === "tip" && n.action.type === "assign" && n.action.blockId === "a"), "keine Wiederholung, solange die Hausaufgabe läuft");
  assert.equal((profile.prev ?? profile.next)?.name, "Anna Beispiel", "Blättern zum nächsten Kind");

  const problem = await w.json<ProblemDetail>("t", `/api/classes/${w.k5a}/problems/a`);
  assert.equal(problem.mistakes[0].tag, "falsche Richtung");
  assert.deepEqual(problem.mistakes[0].names, ["=Ben Formel"]);
  // „Fehler ansehen“: betroffene Kinder mit Namen (klickbar), dieselben wie studentIds
  assert.deepEqual(problem.kids?.map((k) => k.id), problem.studentIds);
  // „hier hakt es“ nur, wenn die Regel „unter 50 %“ auf der Stufe greift (nicht bei nur wiederkehrendem Fehler)
  assert.equal(problem.hot, problem.sentence.startsWith("Stufe"));

  // Kinder: nur eigene Übersicht, ohne Prozent-Texte; Lehrkräfte bekommen 403
  assert.equal((await w.req("t", "/api/me/progress")).status, 403);
  const mine = await w.json<MyProgress>("s", "/api/me/progress");
  assert.equal(mine.done.tasks, 12);
  assert.equal(mine.done.sure, 1);
  assert.ok(!JSON.stringify(mine).includes("Ben"), "keine anderen Kinder");

  // Abnahme M1: frei Geübtes steht im Kapitel, Kopfzahl = Summe der Kapitel; Kachel mit Basis „geübte“
  addRound(w.db, w.ids.s, "b", "1111111111", 2, 1);
  const mine2 = await w.json<MyProgress>("s", "/api/me/progress");
  assert.equal(mine2.done.sure, mine2.chapters.reduce((n, c) => n + c.sure, 0));
  assert.ok(mine2.chapters.some((c) => c.sections.some((sec) => sec.blocks.some((b) => b.id === "b" && b.status === "sicher"))), "frei geübte Übung im Kapitel");
  const annaProfile = await w.json<StudentProfile>("t", `/api/classes/${w.k5a}/students/${w.ids.s}/profile`);
  // Kachel „Kapitel im Blick“: dieselbe Zahl wie die Kapitelzeile (gleicher Nenner)
  const focusRow = annaProfile.chapters.find((c) => c.key === annaProfile.tiles.focus?.key);
  assert.ok(focusRow, "Kapitel im Blick steht in der Kapitelliste");
  assert.equal(focusRow.coverage.sicher, 2);
});

test("API: Seite eines Kindes aus der gefilterten Liste („?zeigen=lange“): Blättern nur in dieser Liste", async () => {
  const w = world();
  // Anna übt, Ben hat noch nie geübt: nur Ben steht in „Lange nicht geübt“
  addRound(w.db, w.ids.s, "a", "111111", 2, 1);
  const base = (sid: string) => `/api/classes/${w.k5a}/students/${sid}/profile`;
  const ben = await w.json<StudentProfile>("t", base(w.ids.s2) + "?zeigen=lange");
  assert.deepEqual(ben.position, { index: 1, total: 1 });
  assert.equal(ben.prev, null);
  assert.equal(ben.next, null);
  // ohne Filter oder mit unbekanntem Wert: alle Kinder
  assert.equal((await w.json<StudentProfile>("t", base(w.ids.s2))).position?.total, 2);
  assert.equal((await w.json<StudentProfile>("t", base(w.ids.s2) + "?zeigen=quatsch")).position?.total, 2);
  // Kind steht nicht (mehr) in der Liste: Blättern durch alle wie bisher
  const anna = await w.json<StudentProfile>("t", base(w.ids.s) + "?zeigen=lange");
  assert.equal(anna.position?.total, 2);
  assert.equal((anna.prev ?? anna.next)?.name, "=Ben Formel");
});

test("API: Export CSV (Klasse, Nummern statt Namen, Kind), Protokoll und Drosselung", async () => {
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  addRound(w.db, w.ids.s, "a", "111111", 1, 2, null, [{ code: "x", tag: "=Formel;Tag", n: 1, fixed: 0 }]);
  const res = await w.req("t", `/api/classes/${w.k5a}/export.csv`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "text/csv; charset=utf-8");
  assert.match(res.headers.get("content-disposition") ?? "", /attachment; filename="klasse-5a_lernstand_kapitel_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.csv"/);
  const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await res.arrayBuffer());
  assert.ok(text.startsWith("﻿Kind;Kapitel;Stand;Übungen verteilt;geübt;sicher;"));
  const lines = text.split("\r\n");
  assert.ok(lines.some((l) => l.includes("Anna Beispiel")), "Zeile je Kind");
  assert.ok(lines.some((l) => l.includes("'=Ben Formel")), "Name mit Formel-Anfang geschützt");

  const pseudo = new TextDecoder().decode(await (await w.req("t", `/api/classes/${w.k5a}/export.csv?pseudo=1&level=block`)).arrayBuffer());
  assert.ok(!pseudo.includes("Anna") && !pseudo.includes("Ben"), "keine Namen");
  assert.ok(pseudo.includes("\r\nK01;") && pseudo.includes("\r\nK02;"));
  assert.ok(pseudo.split("\r\n")[0].includes("Übung;verteilt als;Stand"));

  const kid = await w.req("t", `/api/classes/${w.k5a}/students/${w.ids.s}/export.csv?zeitraum=4w`);
  assert.equal(kid.status, 200);
  const kidText = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await kid.arrayBuffer());
  assert.ok(kidText.split("\r\n")[0].startsWith("﻿Kind;Klasse;KW;Woche ab"));
  assert.ok(kidText.includes('"\'=Formel;Tag ×1"'), "Fehlerart mit Formel-Schutz und Anführungszeichen");
  assert.equal(kidText.split("\r\n").filter(Boolean).length, 2, "eine Übung, eine Woche");

  const log = all<{ format: string; level: string; pseudo: number; student_id: string | null }>(w.db, "SELECT format, level, pseudo, student_id FROM export_log ORDER BY id");
  assert.deepEqual(log.map((l) => [l.format, l.level, l.pseudo, l.student_id]), [["csv", "chapter", 0, null], ["csv", "block", 1, null], ["csv", "student", 0, w.ids.s]]);

  // Drosselung: höchstens 30 je Stunde
  for (let i = 0; i < 27; i++) run(w.db, "INSERT INTO export_log (teacher_id, class_id, format, level, from_day, to_day, created_at) VALUES (?, ?, 'csv', 'chapter', 'x', 'y', ?)", w.ids.t, w.k5a, new Date().toISOString());
  assert.equal((await w.req("t", `/api/classes/${w.k5a}/export.csv`)).status, 429);
});

const hasTypst = (() => { try { execFileSync(process.env.TYPST_BIN || "typst", ["--version"], { stdio: "ignore" }); return true; } catch { return false; } })();

test("Gesprächsbogen: PDF mit Typst, eine Seite, Optionen, Protokoll", { skip: hasTypst ? false : "typst nicht installiert" }, async () => {
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'b', ?, ?)", w.k5a, w.ids.t, new Date().toISOString(), w.k5a, w.ids.t, new Date().toISOString());
  for (let d = 12; d > 0; d -= 2) addRound(w.db, w.ids.s, "a", d > 6 ? "002111" : "111111", 2, d);
  // zwei Runden mit derselben Fehlerart: „Häufige Fehler“ kommt auf den Bogen, es bleibt bei einer Seite
  addRound(w.db, w.ids.s, "b", "012111", 2, 3, null, [{ code: "x.klammer", tag: "Klammer vergessen", rule: "Klammer zuerst.", n: 2, fixed: 1 }]);
  addRound(w.db, w.ids.s, "b", "012111", 2, 2, null, [{ code: "x.klammer", tag: "Klammer vergessen", rule: "Klammer zuerst.", n: 1, fixed: 0 }]);
  const res = await w.req("t", `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.pdf?unterschriften=0&zahlenAnStufen=1&ohne=5-9`);
  assert.equal(res.status, 200, await res.clone().text());
  assert.equal(res.headers.get("content-type"), "application/pdf");
  const pdf = Buffer.from(await res.arrayBuffer());
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.equal(pdfPages(pdf), 1);
  assert.equal(res.headers.get("x-seiten"), "1");
  assert.match(res.headers.get("content-disposition") ?? "", /gespraechsbogen_anna-beispiel_/);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM export_log WHERE format = 'pdf' AND level = 'gespraech'")!.n, 1);
});

test("Gesprächsbogen: Aufgabentext für Eltern – nur die Frage, ohne Auswahl, Tabelle und Antwortfeld", () => {
  assert.equal(shortQuestion("Welche Einheit gehört nicht dazu? Optionen: mg · cm · kg · g – Antwort: …"), "Welche Einheit gehört nicht dazu?");
  assert.equal(shortQuestion("Umfrage „Alter“ – so wurde geantwortet (Urliste): | 11 Jahre | 9 Jahre …"), "Umfrage „Alter“ – so wurde geantwortet (Urliste)");
  assert.equal(shortQuestion("Zahl"), null, "zu kurz, um etwas zu erklären");
  assert.ok((shortQuestion("Lies die Anzahlen aus der Strichliste ab und trage sie in die Tabelle ein, danach rechne weiter ".repeat(3)) ?? "").length <= 100);
});

test("Gesprächsbogen-Vorschau: PNG, Seitenzahl, Zwischenspeicher/ETag, Rechte, kein Export-Protokoll", { skip: hasTypst ? false : "typst nicht installiert" }, async () => {
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  for (let d = 12; d > 0; d -= 2) addRound(w.db, w.ids.s, "a", "111112", 2, d);
  const url = `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.png?wochen=0&ppi=1x`;
  const first = await w.req("t", url);
  assert.equal(first.status, 200, await first.clone().text());
  assert.equal(first.headers.get("content-type"), "image/png");
  assert.equal(first.headers.get("x-seiten"), "1");
  assert.equal(first.headers.get("x-cache"), "miss");
  const png = Buffer.from(await first.arrayBuffer());
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  const etag = first.headers.get("etag")!;
  assert.ok(etag);
  // gleiche Optionen: aus dem Zwischenspeicher bzw. 304 mit ETag
  const again = await w.req("t", url);
  assert.equal(again.headers.get("x-cache"), "hit");
  assert.equal(again.headers.get("etag"), etag);
  const notModified = await w.app.request(url, { headers: { Cookie: w.cookie.t, "If-None-Match": etag } });
  assert.equal(notModified.status, 304);
  // andere Optionen → anderes Bild
  const other = await w.req("t", `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.png?wochen=1&ppi=1x`);
  assert.notEqual(other.headers.get("etag"), etag);
  // Rechte wie beim PDF
  assert.equal((await w.req("other", url)).status, 403);
  assert.equal((await w.req("s", url)).status, 403);
  assert.equal((await w.req("t", `/api/classes/${w.k5a}/students/${w.ids.s6}/gespraech.png`)).status, 404);
  // Vorschau ist kein Export
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM export_log")!.n, 0);
});

test("Export für geteilte Klassen: geteilte Lehrkraft darf CSV und Gesprächsbogen, Protokoll nennt sie; fremde Lehrkraft nicht", async () => {
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  addRound(w.db, w.ids.s, "a", "111112", 2, 3);
  // „other“ bekommt die Klasse nur zur Einsicht geteilt; eine dritte Lehrkraft ist bloß IServ-Mitglied
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, granted_by, created_at) VALUES (?, ?, 'view', ?, ?)", w.k5a, w.ids.other, w.ids.t, new Date().toISOString());
  const stranger = provisionUser(w.db, { sub: "f", name: "Fremd", roles: ["Lehrer"], groups: { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } } }, options).user.id;
  const asStranger = (p: string) => w.app.request(p, { headers: { Cookie: sessionFor(w.db, stranger) } });

  const urls = [
    `/api/classes/${w.k5a}/export.csv`,
    `/api/classes/${w.k5a}/export.csv?level=block&pseudo=1`,
    `/api/classes/${w.k5a}/students/${w.ids.s}/export.csv`,
  ];
  for (const url of urls) {
    assert.equal((await w.req("other", url)).status, 200, url);
    assert.equal((await asStranger(url)).status, 403, url);
  }
  if (hasTypst) {
    const pdf = await w.req("other", `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.pdf`);
    assert.equal(pdf.status, 200, await pdf.clone().text());
    assert.equal((await w.req("other", `/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.png?ppi=1x`)).status, 200);
  }
  assert.equal((await asStranger(`/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.pdf`)).status, 403);
  assert.equal((await asStranger(`/api/classes/${w.k5a}/students/${w.ids.s}/gespraech.png`)).status, 403);

  // Protokoll: exportierende Lehrkraft, nicht die Klassenlehrkraft; fremde Versuche nicht protokolliert
  const log = all<{ teacher_id: string; level: string }>(w.db, "SELECT teacher_id, level FROM export_log ORDER BY id");
  assert.equal(log.length, urls.length + (hasTypst ? 1 : 0));
  assert.ok(log.every((l) => l.teacher_id === w.ids.other));
  if (hasTypst) assert.equal(log.at(-1)!.level, "gespraech");
});

test("Loben-Karten: Lehrkraft schickt (Anlässe aus „Loben“ + Satz), Kind sieht sie einmal, Rechte und Grenzen", async () => {
  const w = world();
  // Anna wird auf mittel sicher
  addRound(w.db, w.ids.s, "a", "111111", 2, 2);
  addRound(w.db, w.ids.s, "a", "111111", 2, 1);
  const post = (who: keyof typeof w.ids, p: string, body: unknown) =>
    w.app.request(p, { method: "POST", headers: { Cookie: w.cookie[who], "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const base = `/api/classes/${w.k5a}/students/${w.ids.s}/praise`;
  const info = await w.json<{ reasons: { blockId: string; kind: string }[]; sent: unknown[] }>("t", base);
  assert.ok(!info.reasons.some((r) => r.kind === "sicher"), "eine neu sichere Übung ist noch kein Anlass (erst ab 5)");
  assert.equal((await post("s", base, { message: "hallo" })).status, 403, "Kinder schicken keine Karten");
  assert.equal((await post("other", base, { message: "hallo" })).status, 403, "fremde Lehrkraft");
  assert.equal((await post("t", `/api/classes/${w.k5a}/students/${w.ids.s6}/praise`, { message: "x" })).status, 404, "Kind nicht in der Klasse");
  assert.equal((await post("t", base, { message: "x".repeat(281) })).status, 400);
  const sent = await post("t", base, { message: "  Du bist drangeblieben –   das sieht man! " });
  assert.equal(sent.status, 201);
  const card = await sent.json() as { id: string; reasons: { blockId: string }[]; message: string; from: string };
  assert.deepEqual(card.reasons.map((r) => r.blockId), info.reasons.map((r) => r.blockId), "ohne Auswahl: alle Anlässe");
  assert.equal(card.message, "Du bist drangeblieben – das sieht man!");
  assert.equal(card.from, "Lehrer");
  // Kind: sieht die Karte, markiert sie als gesehen; andere Kinder sehen nichts
  const mine = await w.json<{ id: string; opened: boolean }[]>("s", "/api/me/praise");
  assert.deepEqual(mine.map((c) => [c.id, c.opened]), [[card.id, false]]);
  assert.deepEqual(await w.json<unknown[]>("s2", "/api/me/praise"), []);
  assert.equal((await post("s2", `/api/me/praise/${card.id}/open`, {})).status, 404, "fremde Karte");
  assert.equal((await post("s", `/api/me/praise/${card.id}/open`, {})).status, 200);
  assert.equal((await w.json<{ opened: boolean }[]>("s", "/api/me/praise"))[0].opened, true);
  // höchstens 3 am Tag
  await post("t", base, { message: "zwei" });
  await post("t", base, { message: "drei" });
  assert.equal((await post("t", base, { message: "vier" })).status, 429);
});

test("API: Export der Klasse als Excel-Arbeitsmappe und als PDF (Typst)", async () => {
  const w = world();
  addRound(w.db, w.ids.s, "a", "111111", 1, 2);
  const xlsx = await w.req("t", `/api/classes/${w.k5a}/export.xlsx?pseudo=1`);
  assert.equal(xlsx.status, 200);
  assert.equal(xlsx.headers.get("content-type"), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  assert.match(xlsx.headers.get("content-disposition") ?? "", /klasse-5a_lernstand_.*\.xlsx"/);
  const bytes = Buffer.from(await xlsx.arrayBuffer());
  assert.equal(bytes.subarray(0, 2).toString("latin1"), "PK", "ZIP-Datei");
  assert.ok(bytes.includes(Buffer.from("xl/worksheets/sheet1.xml")));
  assert.equal((await w.req("s", `/api/classes/${w.k5a}/export.xlsx`)).status, 403);
  if (hasTypst) {
    const pdf = await w.req("t", `/api/classes/${w.k5a}/export.pdf`);
    assert.equal(pdf.status, 200, await pdf.clone().text());
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.ok(pdfPages(Buffer.from(await pdf.arrayBuffer())) >= 2);
  }
  const log = all<{ format: string; level: string; pseudo: number }>(w.db, "SELECT format, level, pseudo FROM export_log ORDER BY id");
  assert.deepEqual(log.slice(0, 1).map((l) => [l.format, l.level, l.pseudo]), [["csv", "xlsx", 1]]);
});

test("Excel-Arbeitsmappe: Begriffe wie in der App (Kapitel statt Raster, Schüler:innen, Lob passt, Lange nicht geübt)", () => {
  const kids = { sicher: 1, weg: 0, hilfe: 0, offen: 1 };
  const d: ClassExport = {
    klasse: "5a", zeitraum: "seit Schuljahresbeginn", stand: "Mi 4.11.", sicherText: "sicher", pseudo: false,
    wichtig: { geuebt: 1, schueler: 2, kw: 45, probleme: [], nachfragen: [{ name: "Ben", text: "noch nie geübt" }], loben: [{ name: "Anna", was: "Addieren" }] },
    kapitel: [{ nummer: "1", titel: "Natürliche Zahlen", verteilt: 1, kinder: kids, abschnitte: [] }],
    raster: [{ nummer: "1", titel: "Natürliche Zahlen", uebungen: [{ titel: "Addieren", abschnitt: "1.1", stufen: [1], kinder: kids }], kinder: [{ name: "Anna", stand: "sicher", zellen: [{ s: "sicher", sicher: [1], aufgaben: 5 }] }] }],
    kinder: [{ name: "Anna", zuletzt: "Mi 4.11.", nieAngemeldet: false, ha: { puenktlich: 0, spaeter: 0, versaeumt: 0, laufend: 0 }, kapitel: [{ nummer: "1", stand: "sicher", sicher: 1, geuebt: 1, verteilt: 1, aufgaben: 5 }], hinweis: null }],
    woerter: { sicher: "sicher", weg: "auf dem Weg", hilfe: "noch schwierig", offen: "noch nicht geübt" },
    stufen: { 1: "leicht", 2: "mittel", 3: "schwer" } as ClassExport["stufen"],
  };
  const sheets = classWorkbook(d);
  assert.deepEqual(sheets.map((x) => x.name), ["Überblick", "Kapitel 1", "Alle Kapitel", "Jetzt wichtig", "Erklärung"]);
  for (const sheet of sheets) assert.ok(sheet.name.length <= 31 && !/[:\\/?*[\]]/.test(sheet.name), `Blattname „${sheet.name}“ ist in Excel erlaubt`);
  const text = JSON.stringify(sheets.map((x) => x.rows));
  assert.ok(text.includes("Lob passt") && text.includes("Lange nicht geübt") && text.includes("Schüler:in"));
  assert.ok(!/Raster|"Kind"|Kindern|"Loben"/.test(text), "keine alten Begriffe");
});

test("API: Übersicht der Startseite – offene Hausaufgaben, seit der letzten Stunde, Zwischenspeicher", async () => {
  const w = world();
  // der Zwischenspeicher ist in Tests aus (config.responseCache); hier an, um sein Verhalten zu prüfen
  configureCache(w.db, { enabled: true });
  type Ov = import("../../src/shared/lernstand.ts").TeacherLernstandOverview;
  // Schultage Di und Fr; irgendwann in den letzten 8 Tagen lag mindestens eine Stunde (außer in Ferien: dann null)
  run(w.db, "UPDATE classes SET lesson_days = ? WHERE id = ?", JSON.stringify([2, 5]), w.k5a);
  addRound(w.db, w.ids.s, "a", "111111", 2, 0);
  const first = await w.json<Ov>("t", "/api/lernstand/uebersicht");
  const k5a = first.classes.find((c) => c.classId === w.k5a)!;
  assert.equal(k5a.openHomework, 0, "keine Hausaufgabe → Hinweis „Verteilen“ auf der Startseite");
  assert.ok(k5a.trendSure >= 0);
  if (k5a.lastLesson) assert.ok(k5a.sinceLesson && k5a.sinceLesson.practiced >= 0);
  else assert.equal(k5a.sinceLesson, null);
  assert.equal(first.classes.find((c) => c.classId === w.k6b)?.lastLesson, null, "ohne Mathestunden keine Zeile");
  // Zwischenspeicher: eine neue Hausaufgabe erscheint erst nach der Frist
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h9', ?, 'a', 2, 6, NULL, ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  const second = await w.json<Ov>("t", "/api/lernstand/uebersicht");
  assert.equal(second.classes.find((c) => c.classId === w.k5a)!.openHomework, 0, "aus dem Speicher (60 s)");
  // wer den Speicher kennt (Änderung über die App, hier simuliert), macht ihn ungültig: sofort der neue Stand
  invalidate(w.db, classTag(w.k5a));
  const third = await w.json<Ov>("t", "/api/lernstand/uebersicht");
  assert.equal(third.classes.find((c) => c.classId === w.k5a)!.openHomework, 1, "nach der Änderung sofort aktuell");
});

test("homeworkTally: fällig = Termin ≤ heute; früher Erledigtes ist „vorzeitig“, nicht fällig", async () => {
  const { homeworkTally, dayLabel } = await import("../../src/shared/lernstand.ts");
  const t = homeworkTally([
    { due: "2026-10-20", state: "puenktlich" },
    { due: "2026-10-21", state: "spaeter" },
    { due: "2026-10-21", state: "laeuft" },
    { due: "2026-10-19", state: "versaeumt" },
    { due: "2026-10-30", state: "puenktlich" },
    { due: "2026-10-30", state: "laeuft" },
  ], "2026-10-21");
  assert.deepEqual(t, { due: 4, done: 2, onTime: 1, late: 1, missed: 1, early: 1, open: 2, running: 2 });
  assert.equal(dayLabel("2026-10-21", new Date("2026-10-21T12:00:00")), "Mi 21.10.");
});

test("isEarlyDone: Zählung und Liste „vorzeitig erledigt“ sind dieselbe Regel (ohne Termin einfach erledigt)", async () => {
  const { homeworkTally, isEarlyDone } = await import("../../src/shared/lernstand.ts");
  const list = [
    { due: "2026-10-23", state: "puenktlich" },
    { due: null, state: "erledigt" },
    { due: "2026-10-20", state: "puenktlich" },
    { due: "2026-10-23", state: "laeuft" },
  ];
  assert.equal(list.filter((h) => isEarlyDone(h, "2026-10-21")).length, homeworkTally(list, "2026-10-21").early);
  assert.equal(homeworkTally(list, "2026-10-21").early, 1);
  assert.equal(isEarlyDone({ due: null, state: "erledigt" }, "2026-10-21"), false);
});

// ---------------------------------------------------------------------------
// Rechenwege des Lernstands: Gruppierung der Runden (levelRounds) und gemerkte Teilergebnisse müssen dasselbe liefern wie die
// einfache Neuberechnung aus allen Runden (so rechnete der Server vor der Beschleunigung, Lastmessung 11/2026)

test("Lernstand: betterList/praiseOf aus gemerkten Teilergebnissen = einfache Neuberechnung aus allen Runden", async () => {
  const { betterList, classCtx, praiseOf, roundsOf, kidBlockStatus } = await import("../lernstand.ts");
  const { RULES } = await import("@schule/kern/server/lernstand-rules.ts");
  const w = world();
  let seed = 4242;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const ids = [...catalog.keys()];
  const kids = [w.ids.s, w.ids.s2];
  for (const kid of kids) {
    for (let i = 0; i < 60; i++) {
      const level = (1 + Math.floor(rnd() * 3)) as Level;
      const blockId = ids[Math.floor(rnd() * ids.length)];
      // spätere Runden besser: gibt Fortschritt (strenge Regel) und gelegentlich nur die schwächere Verbesserung
      const p = Math.min(0.95, 0.35 + (60 - i) * -0.004 + i * 0.01 + rnd() * 0.1);
      const n = 4 + Math.floor(rnd() * 8);
      const outcomes = [...Array(n)].map(() => (rnd() < p ? "1" : rnd() < 0.5 ? "2" : "0")).join("");
      addRound(w.db, kid, blockId, outcomes, level, Math.floor((60 - i) * 1.6 + rnd()));
    }
  }
  const ctx = classCtx(w.db, catalog, [], w.k5a);
  const rangeOf = (from: string, to: string) => ({ from, to, preset: "frei" as const });
  const today = ctx.today;
  // Kalendertag in Berlin (wie der Server), sonst rutscht der Tag kurz vor Mitternacht bzw. über die Zeitumstellung
  const dayBack = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  const ranges = [rangeOf("0000-01-01", "9999-12-31"), rangeOf(dayBack(120), today), rangeOf(dayBack(30), today), rangeOf(dayBack(14), dayBack(3))];

  // so rechnete der Server vorher: je Übung und Stufe alle Runden des Kindes durchsuchen
  const naiveRounds = (kidId: string, blockId: string, level: Level, range: (typeof ranges)[number]) => {
    const out = [];
    for (const round of roundsOf(ctx, kidId, range)) {
      const tally = round.per.get(blockId)?.get(level);
      if (tally) out.push({ run: round.id, at: round.at, level, tasks: tally.tasks, ok: tally.ok, first: tally.first });
    }
    return out;
  };
  const naiveBetter = (kidId: string, range: (typeof ranges)[number]) => {
    const sureNow = (blockId: string) => kidBlockStatus(ctx, kidId, blockId, null) === "sicher";
    const candidates: { blockId: string; up: NonNullable<ReturnType<typeof progressOf>> }[] = [];
    for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
      const b = ctx.catalog.get(blockId);
      if (!b) continue;
      for (const level of b.levels) { const up = progressOf(naiveRounds(kidId, blockId, level, range)); if (up) candidates.push({ blockId, up }); }
    }
    candidates.sort((a, b) => b.up.delta - a.up.delta);
    const improvements: { blockId: string; level: Level; first: ReturnType<typeof naiveRounds>[number]; last: ReturnType<typeof naiveRounds>[number]; delta: number }[] = [];
    for (const blockId of ctx.data.get(kidId)?.items.keys() ?? []) {
      const b = ctx.catalog.get(blockId);
      if (!b) continue;
      let best: (typeof improvements)[number] | null = null;
      for (const level of b.levels) {
        const rounds = naiveRounds(kidId, blockId, level, range).filter((r) => r.tasks >= 4);
        if (rounds.length < 2) continue;
        const a = rounds[0], z = rounds[rounds.length - 1];
        const delta = z.ok / z.tasks - a.ok / a.tasks;
        if (delta >= 0.2 - 1e-9 && z.ok > a.ok && (!best || delta > best.delta)) best = { blockId, level, first: a, last: z, delta };
      }
      if (best) improvements.push(best);
    }
    improvements.sort((x, y) => y.delta - x.delta);
    const out: unknown[] = [];
    const seen = new Set<string>();
    for (const { blockId, up } of candidates) {
      if (seen.has(blockId)) continue;
      seen.add(blockId);
      out.push({ blockId, level: up.level, before: up.before, now: up.now, firstAt: up.first[0].at, lastAt: up.last[up.last.length - 1].at, sure: sureNow(blockId), k: up.k });
    }
    for (const u of improvements) {
      if (seen.has(u.blockId)) continue;
      seen.add(u.blockId);
      out.push({ blockId: u.blockId, level: u.level, before: { ok: u.first.ok, tasks: u.first.tasks }, now: { ok: u.last.ok, tasks: u.last.tasks }, firstAt: u.first.at, lastAt: u.last.at, sure: sureNow(u.blockId), k: 1 });
    }
    return out;
  };

  let better = 0;
  for (const kid of kids) {
    for (const range of ranges) {
      const fast = betterList(ctx, kid, range);
      assert.deepEqual(fast, naiveBetter(kid, range), `betterList ${kid.slice(0, 4)} ${range.from}..${range.to}`);
      assert.equal(betterList(ctx, kid, range), fast, "zweiter Aufruf liefert dieselbe (gemerkte) Liste");
      better += fast.length;
    }
    // praiseOf: wie vorher aus kidBlockStatus (mit/ohne Zeitgrenze) und betterList über alle Runden
    const praise = praiseOf(ctx, kid);
    assert.ok(Array.isArray(praise));
    assert.equal(praiseOf(ctx, kid), praise);
    for (const p of praise) assert.ok(ctx.catalog.has(p.blockId) || p.kind === "fleiss", "Lob nennt eine bekannte Übung");
  }
  assert.ok(better > 0, "der Testdatensatz erzeugt tatsächlich Fortschritte");
  assert.ok(RULES.upPoints > 0);
});

// ---------------------------------------------------------------------------
// „Kapitel im Blick“ (UI-Plan P2): Grund, „Auch aktiv“, fest gewählt je Klasse

test("Schülerliste „Alle Kapitel“: Stand über alle verteilten Übungen, Hausaufgaben je Kapitel", async () => {
  const w = world();
  const now = new Date().toISOString();
  const past = new Date(Date.now() - 2 * 86_400_000).toLocaleDateString("sv-SE");
  const made = new Date(Date.now() - 6 * 86_400_000).toISOString();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'd', ?, ?)", w.k5a, w.ids.t, now, w.k5a, w.ids.t, now);
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'a', 2, 6, ?, ?, ?), ('h2', ?, 'd', 2, 6, ?, ?, ?)", w.k5a, past, w.ids.t, made, w.k5a, past, w.ids.t, made);
  addRound(w.db, w.ids.s, "a", "111111", 2, 4, "h1");
  addRound(w.db, w.ids.s, "a", "111112", 2, 3);
  const ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  const [k1, k2] = ["1", "2"].map((n) => ls.chapters.find((c) => c.number === n)!.key);
  const list = (kapitel: string) => w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder?kapitel=${kapitel}`);
  const annaIn = (data: ClassStudents) => data.students.find((s) => s.id === w.ids.s)!;
  const [one, two, alle] = [await list(k1), await list(k2), await list("alle")];

  assert.equal(one.scope, "kapitel");
  assert.equal(alle.scope, "alle");
  assert.equal(alle.chapter, null, "„Alle Kapitel“ hat kein einzelnes Kapitel");
  assert.deepEqual(alle.chapters.map((c) => c.key), [k1, k2], "Kapitelliste bleibt für die Wahl");
  // Stand: sicher von verteilten, über alle Kapitel zusammen
  assert.equal(annaIn(one).coverage.total, 1);
  assert.equal(annaIn(alle).coverage.total, 2, "a und d verteilt");
  assert.equal(annaIn(alle).coverage.sicher, 1);
  assert.equal(annaIn(alle).total, 2);
  assert.equal(annaIn(alle).sure, annaIn(alle).coverage.sicher);
  // Hausaufgaben: `homework` zählt immer alle, `chapterHomework` nur die des gewählten Kapitels
  assert.deepEqual([annaIn(alle).homework.due, annaIn(alle).homework.done, annaIn(alle).homework.missed], [2, 1, 1]);
  assert.equal(annaIn(alle).chapterHomework, undefined, "bei „Alle Kapitel“ kein Kapitelwert");
  assert.deepEqual([annaIn(one).chapterHomework?.due, annaIn(one).chapterHomework?.done, annaIn(one).chapterHomework?.missed], [1, 1, 0]);
  assert.deepEqual([annaIn(two).chapterHomework?.due, annaIn(two).chapterHomework?.done, annaIn(two).chapterHomework?.missed], [1, 0, 1]);
  assert.equal(annaIn(one).homework.due, 2);
  // unbekanntes Kapitel: wie bisher das Kapitel im Blick, nicht „Alle“
  assert.equal((await list("gibt-es-nicht")).scope, "kapitel");
});

test("Schülerliste „Ein Kapitel“: zuletzt je Kapitel (dieselben Übungen und Zeitraum wie die Aufgaben), nicht bei „Alle Kapitel“", async () => {
  const { classCtx, kidChapterBlocks, lastIn, tasksIn } = await import("../lernstand.ts");
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'd', ?, ?)", w.k5a, w.ids.t, new Date().toISOString(), w.k5a, w.ids.t, new Date().toISOString());
  // Anna: a vor 30 und vor 2 Tagen, d vor 5 Tagen, dazu frei geübt b (gleiches Kapitel, nicht verteilt) vor 1 Tag; Ben nichts
  addRound(w.db, w.ids.s, "a", "111111", 2, 30);
  addRound(w.db, w.ids.s, "a", "111111", 2, 2);
  addRound(w.db, w.ids.s, "d", "11", 2, 5);
  addRound(w.db, w.ids.s, "b", "11", 2, 1);
  const at = (blockId: string, daysAgo: number) => get<{ created_at: string }>(w.db, "SELECT created_at FROM results WHERE block_id = ? ORDER BY created_at DESC LIMIT 1 OFFSET ?", blockId, daysAgo)!.created_at;
  const list = (kapitel: string) => w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder?kapitel=${kapitel}`);
  const [one, two, alle] = [await list("5-1"), await list("5-2"), await list("alle")];
  const anna = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s)!;
  const ben = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s2)!;
  assert.equal(anna(one).chapterLast, at("b", 0), "frei geübtes b (gestern) zählt wie bei den Aufgaben");
  assert.equal(anna(one).tasks, 14, "6 + 6 in a, 2 in b");
  assert.equal(anna(two).chapterLast, at("d", 0));
  assert.equal(anna(two).tasks, 2);
  assert.equal(ben(one).chapterLast, null, "nichts geübt");
  assert.equal(ben(one).tasks, 0);
  assert.equal(anna(alle).chapterLast, undefined, "bei „Alle Kapitel“ kein Kapitelwert (dort steht „zuletzt“ unter dem Namen)");
  assert.equal(anna(alle).last, at("b", 0), "`last` bleibt die letzte Runde überhaupt");
  assert.equal(anna(two).last, at("b", 0), "…auch im anderen Kapitel");

  // Zeitraum: nur Aufgaben im Zeitraum, genau wie tasksIn
  const ctx = classCtx(w.db, catalog, [], w.k5a);
  // Kalendertag in Berlin (wie der Server), sonst rutscht der Tag kurz vor Mitternacht bzw. über die Zeitumstellung
  const dayBack = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  const range = (from: string, to: string) => ({ from, to, preset: "frei" as const });
  const blocks = kidChapterBlocks(ctx, w.ids.s, "5-1");
  for (const r of [range(dayBack(40), dayBack(20)), range(dayBack(3), ctx.today), range(dayBack(40), ctx.today), range(dayBack(15), dayBack(10))]) {
    const last = lastIn(ctx, w.ids.s, blocks, r);
    assert.equal(last === null, tasksIn(ctx, w.ids.s, blocks, r) === 0, `ohne Aufgaben im Zeitraum auch kein „zuletzt“ (${r.from}..${r.to})`);
  }
  const before = lastIn(ctx, w.ids.s, blocks, range(dayBack(40), dayBack(20)));
  assert.equal(before && new Date(before).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }), dayBack(30), "nur die Runde vor 30 Tagen");
  assert.equal(lastIn(ctx, w.ids.s, blocks, range(dayBack(15), dayBack(10))), null);
});

test("Schülerliste „Ein Kapitel“: Hinweise nur zu Übungen des Kapitels, dieselbe Regel wie „Alle Kapitel“, Pause gehört nicht dazu", async () => {
  const { noticesInBlocks } = await import("../lernstand.ts");
  const w = world();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'd', ?, ?)", w.k5a, w.ids.t, new Date().toISOString(), w.k5a, w.ids.t, new Date().toISOString());
  const m = [{ code: "richtung", tag: "falsche Richtung", n: 2, fixed: 0 }];
  // Anna: wiederkehrender Fehler nur in d (Kapitel 2), in a nur geübt; Ben hat nie geübt (Hinweis „Pause“ ohne Kapitelbezug)
  addRound(w.db, w.ids.s, "a", "111111", 2, 0);
  for (const days of [4, 3, 2]) addRound(w.db, w.ids.s, "d", "000011", 2, days, null, m);
  const list = (kapitel: string) => w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder?kapitel=${kapitel}`);
  const [one, two, alle] = [await list("5-1"), await list("5-2"), await list("alle")];
  const anna = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s)!;
  const ben = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s2)!;
  const blockOf = (n: { action: { type: string; blockId?: string } }) => n.action.blockId;

  // dieselben Hinweise wie bisher: `notices` ändert sich mit dem Kapitel nicht (CSV und Export nutzen sie)
  assert.deepEqual(anna(one).notices, anna(alle).notices);
  assert.deepEqual(anna(two).notices, anna(alle).notices);
  assert.ok(anna(alle).notices!.some((n) => n.kind === "err" && blockOf(n) === "d"), "Fehler in d steht in „Alle Kapitel“");
  assert.equal(anna(alle).chapterNotices, undefined);
  // Kapitel 1 (a, b, c): kein Fehler aus d; Kapitel 2: der Fehler
  assert.ok(!anna(one).chapterNotices!.some((n) => n.kind === "err"));
  assert.ok(anna(one).chapterNotices!.every((n) => ["a", "b", "c"].includes(blockOf(n)!)));
  const err = anna(two).chapterNotices!.find((n) => n.kind === "err");
  assert.equal(err?.words, "falsche Richtung");
  assert.ok(anna(two).chapterNotices!.every((n) => blockOf(n) === "d"));
  // Reihenfolge der Hinweise bleibt die der vorhandenen Regel
  const order = ["pause", "up", "err", "tip"];
  for (const d of [one, two]) { const kinds = anna(d).chapterNotices!.map((n) => order.indexOf(n.kind)); assert.deepEqual(kinds, [...kinds].sort((x, y) => x - y)); }
  // Pause (nie geübt) hat keine Übung: in keinem Kapitel
  assert.equal(ben(alle).notice?.kind, "pause");
  assert.deepEqual(ben(one).chapterNotices!.filter((n) => n.kind === "pause"), []);
  assert.deepEqual(ben(two).chapterNotices!.filter((n) => n.kind === "pause"), []);

  // reine Filterfunktion
  const mk = (kind: "pause" | "err" | "tip", action: object) => ({ kind, words: kind, text: "", facts: [], detail: "", why: "", action }) as never;
  const notices = [mk("pause", { type: "none" }), mk("err", { type: "runs", blockId: "a", label: "" }), mk("tip", { type: "assign", blockId: "d", level: 2, label: "", note: "" })];
  assert.deepEqual(noticesInBlocks(notices, new Set(["a"])).map((n) => n.kind), ["err"]);
  assert.deepEqual(noticesInBlocks(notices, new Set(["a", "d"])).map((n) => n.kind), ["err", "tip"]);
  assert.deepEqual(noticesInBlocks(notices, new Set()), []);
});

test("Schülerliste „Ein Kapitel“: laufende Hausaufgabe des Kapitels (nächster Termin, Übungen fertig), Fälliges bleibt in der Zählung", async () => {
  const w = world();
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("sv-SE");
  const made = new Date(Date.now() - 6 * 86_400_000).toISOString();
  const now = new Date().toISOString();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'b', ?, ?), (?, 'd', ?, ?)", w.k5a, w.ids.t, now, w.k5a, w.ids.t, now, w.k5a, w.ids.t, now);
  // Kapitel 1: Gruppe mit zwei Übungen (a, b) bis in 5 Tagen, eine einzelne auf a bis in 2 Tagen; Kapitel 2: d bis morgen
  run(w.db, "INSERT INTO assignment_groups (id, class_id, kind, title, data_json, due_date, created_by, created_at) VALUES ('g1', ?, 'blocks', 'Zwei Übungen', '{}', ?, ?, ?)", w.k5a, day(5), w.ids.t, made);
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at, group_id) VALUES ('ga', ?, 'a', 2, 6, ?, ?, ?, 'g1'), ('gb', ?, 'b', 2, 6, ?, ?, ?, 'g1')", w.k5a, day(5), w.ids.t, made, w.k5a, day(5), w.ids.t, made);
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'a', 2, 6, ?, ?, ?), ('h2', ?, 'd', 2, 6, ?, ?, ?)", w.k5a, day(2), w.ids.t, made, w.k5a, day(1), w.ids.t, made);
  addRound(w.db, w.ids.s, "a", "111111", 2, 1, "ga"); // Anna: ein Teil der Gruppe fertig
  addRound(w.db, w.ids.s, "a", "111111", 2, 1, "h1"); // und die Einzelne vorzeitig fertig
  const list = (kapitel: string) => w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder?kapitel=${kapitel}`);
  const [one, two, alle] = [await list("5-1"), await list("5-2"), await list("alle")];
  const anna = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s)!;
  const ben = (d: ClassStudents) => d.students.find((st) => st.id === w.ids.s2)!;

  // nichts fällig, aber es läuft etwas: Termin der nächsten laufenden und Übungen fertig innerhalb dieser Hausaufgabe
  assert.equal(ben(one).chapterHomework?.due, 0);
  assert.deepEqual(ben(one).chapterHw, { n: 2, next: { due: day(2), done: 0, parts: 1 } }, "Ben: nächster Termin ist die Einzelne");
  assert.equal(anna(one).chapterHomework?.early, 1, "h1 vorzeitig erledigt");
  assert.deepEqual(anna(one).chapterHw, { n: 2, next: { due: day(5), done: 1, parts: 2 } }, "Anna: bleibt die Gruppe, 1 von 2 Übungen fertig");
  // Kapitel 2 kennt nur d; „Alle Kapitel“ hat keinen Kapitelwert
  assert.deepEqual(ben(two).chapterHw, { n: 1, next: { due: day(1), done: 0, parts: 1 } });
  assert.deepEqual(anna(two).chapterHw, { n: 1, next: { due: day(1), done: 0, parts: 1 } });
  assert.equal(ben(alle).chapterHw, undefined);
  // fällig bleibt Zählung wie bisher: Termin gestern, nicht erledigt
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h3', ?, 'a', 2, 6, ?, ?, ?)", w.k5a, day(-1), w.ids.t, made);
  const later = await list("5-1");
  assert.deepEqual([ben(later).chapterHomework?.due, ben(later).chapterHomework?.missed], [1, 1]);
  assert.equal(ben(later).chapterHw?.n, 3);
  // Kapitel ohne Hausaufgabe
  run(w.db, "DELETE FROM assignments WHERE id = 'h2'");
  assert.deepEqual(ben(await list("5-2")).chapterHw, { n: 0, next: null });
});

test("Kapitel im Blick: Grund (Hausaufgabe, zuletzt geübt, erstes), Auch aktiv, fest wählen mit Rechten", async () => {
  const w = world();
  const now = new Date().toISOString();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?), (?, 'd', ?, ?)", w.k5a, w.ids.t, now, w.k5a, w.ids.t, now);
  let ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  const [k1, k2] = ["1", "2"].map((n) => ls.chapters.find((c) => c.number === n)!.key);
  assert.deepEqual(ls.focus, { key: k1, reason: "first" }, "nichts geübt, keine Hausaufgabe: erstes Kapitel");
  assert.deepEqual(ls.alsoActive, []);

  addRound(w.db, w.ids.s, "d", "111111", 2, 2);
  ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.focus, { key: k2, reason: "recent" }, "zuletzt geübt");

  const due = new Date(Date.now() + 4 * 86_400_000).toLocaleDateString("sv-SE");
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('hf', ?, 'a', 2, 6, ?, ?, ?)", w.k5a, due, w.ids.t, now);
  ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.focus, { key: k1, reason: "homework", due }, "Hausaufgabe geht vor");
  assert.equal(ls.currentChapter, k1);
  assert.deepEqual(ls.alsoActive.map((c) => c.key), [k2], "Kapitel 2: Runden in den letzten 7 Tagen");

  // fest wählen: Kind, Lehrkraft ohne Bearbeitungsrecht, falscher Wert, fremdes Kapitel, mitbetreuende Lehrkraft
  const put = (who: keyof typeof w.ids, classId: string, body: unknown) =>
    w.app.request(`/api/classes/${classId}/focus-chapter`, { method: "PUT", headers: { Cookie: w.cookie[who], "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert.equal((await put("s", w.k5a, { chapter: k2 })).status, 403);
  assert.equal((await put("other", w.k5a, { chapter: k2 })).status, 403);
  assert.equal((await put("t", w.k5a, { chapter: 2 })).status, 400);
  assert.equal((await put("t", w.k5a, { chapter: "gibt-es-nicht" })).status, 400, "Kapitel, das nicht zur Klasse gehört");
  // mitbetreuende Lehrkraft: Freigabe nur lesen → 403, Freigabe bearbeiten → 200
  run(w.db, "INSERT INTO class_shares (class_id, teacher_id, access, created_at) VALUES (?, ?, 'view', ?)", w.k5a, w.ids.other, now);
  assert.equal((await put("other", w.k5a, { chapter: k2 })).status, 403, "Freigabe nur lesen");
  run(w.db, "UPDATE class_shares SET access = 'edit' WHERE class_id = ? AND teacher_id = ?", w.k5a, w.ids.other);
  assert.equal((await put("other", w.k5a, { chapter: null })).status, 200, "Freigabe bearbeiten");
  assert.equal(get<{ focus_chapter: string | null }>(w.db, "SELECT focus_chapter FROM classes WHERE id = ?", w.k5a)?.focus_chapter, null);
  const res = await put("t", w.k5a, { chapter: k2 });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { focusChapter: k2 });
  ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.focus, { key: k2, reason: "fixed" }, "fest gewählt geht vor der Hausaufgabe");
  assert.deepEqual(ls.alsoActive.map((c) => c.key), [k1], "Kapitel 1: offene Hausaufgabe");
  const kids = await w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder`);
  assert.equal(kids.chapter?.key, k2, "auch die Tabelle zeigt das fest gewählte Kapitel");
  const ov = await w.json<{ classes: { classId: string; chapter: { key: string; reason: string } | null; alsoActive: { key: string }[] }[] }>("t", "/api/lernstand/uebersicht");
  const row = ov.classes.find((c) => c.classId === w.k5a)!;
  assert.equal(row.chapter?.key, k2);
  assert.equal(row.chapter?.reason, "fixed");
  assert.deepEqual(row.alsoActive.map((c) => c.key), [k1]);
  // unbekanntes Kapitel (z. B. nichts mehr verteilt): wieder automatisch
  run(w.db, "UPDATE classes SET focus_chapter = 'gibt-es-nicht' WHERE id = ?", w.k5a);
  ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.equal(ls.focus?.reason, "homework");
  // zurück auf automatisch
  assert.equal((await put("t", w.k5a, { chapter: null })).status, 200);
  assert.equal(get<{ focus_chapter: string | null }>(w.db, "SELECT focus_chapter FROM classes WHERE id = ?", w.k5a)?.focus_chapter, null);
});

test("Kapitel im Blick: Wahl aus allen Kapiteln des Jahrgangs, auch ohne verteilte Übung", async () => {
  const w = world();
  const now = new Date().toISOString();
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'a', ?, ?)", w.k5a, w.ids.t, now);
  let ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.chapters.map((c) => c.number), ["1"], "Lernstand: nur Kapitel mit verteilten Übungen");
  assert.deepEqual(ls.focusChoices.map((c) => c.number), ["1", "2"], "Wahl: auch Kapitel 2 aus dem Katalog");
  const k2 = ls.focusChoices[1].key;
  const res = await w.app.request(`/api/classes/${w.k5a}/focus-chapter`, { method: "PUT", headers: { Cookie: w.cookie.t, "Content-Type": "application/json" }, body: JSON.stringify({ chapter: k2 }) });
  assert.equal(res.status, 200);
  ls = await w.json<ClassLernstand>("t", `/api/classes/${w.k5a}/lernstand`);
  assert.deepEqual(ls.focus, { key: k2, reason: "fixed" }, "die Klasse fängt mit Kapitel 2 an");
  assert.deepEqual(ls.chapters.find((c) => c.key === k2)?.blockIds, ["d"], "das gewählte Kapitel steht mit seinen Übungen im Lernstand");
  const kids = await w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder`);
  assert.equal(kids.chapter?.key, k2);
  const ls6 = await w.json<ClassLernstand>("t", `/api/classes/${w.k6b}/lernstand`);
  assert.deepEqual(ls6.focusChoices, [], "Jahrgang 6: kein Kapitel im (Jahrgang-5-)Katalog");
});

test("Kapitel im Blick: Spalte classes.focus_chapter wird nachgerüstet (idempotent)", () => {
  const db = new DatabaseSync(":memory:");
  ensureClassFocusColumn(db);
  db.exec("CREATE TABLE classes (id TEXT PRIMARY KEY, name TEXT)");
  db.exec("INSERT INTO classes (id, name) VALUES ('k', '5a')");
  ensureClassFocusColumn(db);
  ensureClassFocusColumn(db);
  const cols = (db.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).map((c) => c.name);
  assert.deepEqual(cols, ["id", "name", "focus_chapter"]);
  assert.equal((db.prepare("SELECT focus_chapter FROM classes").get() as { focus_chapter: string | null }).focus_chapter, null, "bestehende Klassen: automatisch");
  const fresh = openDatabase(":memory:");
  assert.ok((fresh.prepare("PRAGMA table_info(classes)").all() as { name: string }[]).some((c) => c.name === "focus_chapter"), "neue Datenbank hat die Spalte");
});

test("Gesprächsbogen: Zustand je Übung (sicher / auf leicht geschafft / geübt / schwierig / offen), ohne Doppelzählung", () => {
  const t = (sure: boolean, tasks = 8) => ({ tasks, solved: tasks, sure, mastered: sure });
  assert.equal(blockZustand({ status: "weg", trio: { 1: t(true), 2: t(false) } }), "leicht", "leicht sicher, mittel noch nicht");
  assert.equal(blockZustand({ status: "sicher", trio: { 1: t(true), 2: t(true) } }), "sicher", "mittel sicher: sicher, nicht zusätzlich leicht");
  assert.equal(blockZustand({ status: "weg", trio: { 1: t(false), 2: t(false) } }), "geuebt");
  assert.equal(blockZustand({ status: "weg", trio: { 2: t(false), 3: t(false) } }), "geuebt", "ohne Stufe leicht");
  assert.equal(blockZustand({ status: "hilfe", trio: { 1: t(true), 2: t(false) } }), "schwierig", "noch schwierig geht vor leicht");
  assert.equal(blockZustand({ status: "offen", trio: {} }), "offen");
  // Übung mit nur einer Stufe (leicht): nach den Regeln sofort sicher, nie „leicht geschafft“
  const items = Array.from({ length: 10 }, () => ({ level: 1 as Level, ok: true, ts: "2026-09-01T10:00:00Z" })) as unknown as LsItem[];
  assert.equal(blockZustand({ status: blockStatus(items, [1]), trio: { 1: t(true, 10) } }), "sicher");
});

test("„auf leicht geschafft“ gilt nur, weil jede eingebaute Übung leicht, mittel und schwer hat (Ziel mittel); Texte und Zählung setzen das voraus", async () => {
  const { blockDefs } = await import("../../src/content/index.ts");
  const odd = blockDefs.filter((d) => ![1, 2, 3].every((level) => d.levels.includes(level as Level)) || d.levels.length !== 3).map((d) => d.id);
  assert.deepEqual(odd, [], "Übungen mit anderen Stufen als leicht/mittel/schwer: Text „mittel (das Ziel)“ und Leicht-Zählung neu bedenken");
});

test("Zählung „davon auf leicht geschafft“: je Kapitel, Abschnitt und Kind aus einer Quelle, Teilmenge von „auf dem Weg“, CSV-Spalte danach", async () => {
  const { classChapters, classCtx, forKid, kidChapters, resolveRange } = await import("../lernstand.ts");
  const { classChapterCsv } = await import("../export.ts");
  const w = world();
  run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'a', 2, 6, NULL, ?, ?)", w.k5a, w.ids.t, new Date(Date.now() - 5 * 86_400_000).toISOString());
  run(w.db, "INSERT INTO class_releases (class_id, block_id, teacher_id, created_at) VALUES (?, 'c', ?, ?)", w.k5a, w.ids.t, new Date().toISOString());
  // Anna: a nur leicht sicher (auf leicht geschafft, mittel noch nicht), c mittel sicher; Ben: a nur Fehler auf leicht (noch schwierig, nie „leicht geschafft“)
  addRound(w.db, w.ids.s, "a", "1111111111", 1, 4);
  addRound(w.db, w.ids.s, "c", "1111111111", 2, 3);
  addRound(w.db, w.ids.s2, "a", "00000", 1, 2);

  const ctx = classCtx(w.db, catalog, [], w.k5a);
  const range = resolveRange({ zeitraum: "jahr" }, ctx.today);
  const chapters = (kid: string) => kidChapters(ctx, kid, forKid(ctx, kid, classChapters(ctx, range)), range);
  const anna = chapters(w.ids.s)[0];
  assert.equal(anna.coverage.sicher, 1);
  assert.equal(anna.coverage.weg, 1);
  assert.equal(anna.coverage.leicht, 1, "Kapitel: eine Übung auf leicht geschafft");
  assert.ok(anna.coverage.leicht! <= anna.coverage.weg, "Teilmenge von „auf dem Weg“, nie zusätzlich zu „sicher“");
  assert.deepEqual(anna.sections.map((s) => s.coverage.leicht), [1, 0], "je Abschnitt (a in 1.1, c in 1.2)");
  assert.equal(chapters(w.ids.s2)[0].coverage.leicht, 0, "noch schwierig zählt nicht als leicht geschafft");

  // Klassenliste: dieselbe Zahl je Kind
  const students = await w.json<ClassStudents>("t", `/api/classes/${w.k5a}/lernstand/kinder`);
  assert.equal(students.students.find((s) => s.id === w.ids.s)!.coverage.leicht, 1);
  assert.equal(students.students.find((s) => s.id === w.ids.s2)!.coverage.leicht, 0);

  // CSV: Spalte „davon leicht geschafft“ direkt nach „auf dem Weg“
  const [head, ...lines] = classChapterCsv(ctx, range, false).replace(/^﻿/, "").trim().split(/\r?\n/);
  const cols = head.split(";");
  const at = cols.indexOf("auf dem Weg");
  assert.ok(at > 0 && cols[at + 1] === "davon leicht geschafft" && cols[at + 2] === "noch schwierig", `Kopfzeile: ${head}`);
  const annaLine = lines.find((l) => l.startsWith("Anna"))!.split(";");
  assert.equal(annaLine[at + 1], "1");
});
