// Testmodus (intern „exam“, in der App „Test“): Lehrkraft legt aus einer Aufgabenserie einen Test an, startet ihn live, korrigiert
// nach und gibt die Ergebnisse frei. Kinder bearbeiten ihn ohne Rückmeldung. Ablauf und Regeln: docs/TEST-MODUS.md,
// Typen und Endpunkte: src/shared/exam-types.ts.

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type { Task } from "../src/content/types.ts";
import {
  DEFAULT_EXAM_SETTINGS,
  type Exam, type ExamAnswer, type ExamAttempt, type ExamAutoScore, type ExamFlag, type ExamItem, type ExamOverride, type ExamOverview,
  type ExamSettings, type ExamState, type StudentExamCard, type StudentExamResult, type StudentExamRun,
} from "../src/shared/exam-types.ts";
import type { CheckLog } from "../src/shared/api-types.ts";
import { formKey, generateLike } from "../src/content/formKey.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "./db.ts";
import { mayChangeOwn, requireAssignAccess, requireClassAccess } from "./access.ts";
import { getOwnSeries } from "./worksheets.ts";
import type { AppEnv } from "./api.ts";
import { slug, toCsv } from "./export.ts";

const MAX_ITEMS = 30;
const MAX_POINTS = 100;
const MAX_ANSWER_BYTES = 200_000;
/** Kulanz für das letzte Speichern nach Ablauf der Zeit (Netzverzögerung) */
const SAVE_GRACE_MS = 15_000;
const NOT_FOUND = "Diesen Test gibt es nicht (mehr).";

interface ExamRow {
  id: string;
  class_id: string;
  worksheet_id: string | null;
  teacher_id: string | null;
  title: string;
  settings_json: string;
  items_json: string;
  state: ExamState;
  code: string | null;
  created_at: string;
  opened_at: string | null;
  closed_at: string | null;
  released_at: string | null;
}

interface AttemptRow {
  exam_id: string;
  student_id: string;
  started_at: string;
  deadline_at: string | null;
  submitted_at: string | null;
  tasks_json: string;
  answers_json: string;
  overrides_json: string;
  reviewed: number;
}

const quarter = (n: number) => Math.round(n * 4) / 4;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

// ---------------------------------------------------------------------------
// Zeilen ↔ Typen

const settingsOf = (row: ExamRow): ExamSettings => ({ ...DEFAULT_EXAM_SETTINGS, ...(JSON.parse(row.settings_json) as Partial<ExamSettings>) });
const itemsOf = (row: ExamRow): ExamItem[] => JSON.parse(row.items_json) as ExamItem[];

function toExam(row: ExamRow): Exam {
  return {
    id: row.id,
    classId: row.class_id,
    worksheetId: row.worksheet_id,
    title: row.title,
    settings: settingsOf(row),
    items: itemsOf(row),
    state: row.state,
    ...(row.code ? { code: row.code } : {}),
    createdAt: row.created_at,
    openedAt: row.opened_at,
    closedAt: row.closed_at,
    releasedAt: row.released_at,
  };
}

const examRow = (db: Db, id: string): ExamRow => {
  const row = get<ExamRow>(db, "SELECT * FROM exams WHERE id = ?", id);
  if (!row) throw new HttpError(404, NOT_FOUND);
  return row;
};

const attemptRow = (db: Db, examId: string, studentId: string) =>
  get<AttemptRow>(db, "SELECT * FROM exam_attempts WHERE exam_id = ? AND student_id = ?", examId, studentId);

const answersOf = (row: AttemptRow, count: number): (ExamAnswer | null)[] => {
  const raw = JSON.parse(row.answers_json) as (ExamAnswer | null)[];
  return Array.from({ length: count }, (_, i) => raw[i] ?? null);
};
const overridesOf = (row: AttemptRow, count: number): (ExamOverride | null)[] => {
  const raw = JSON.parse(row.overrides_json) as (ExamOverride | null)[];
  return Array.from({ length: count }, (_, i) => raw[i] ?? null);
};

// ---------------------------------------------------------------------------
// Abgabe nach Zeit bzw. Beenden (lazy)

/**
 * Versuche, deren Zeit abgelaufen ist oder deren Test beendet wurde, gelten als abgegeben. Abgabezeit: Ende der Zeit bzw.
 * Zeitpunkt des Beendens (was früher war), sonst jetzt. Idempotent; wird beim Lesen und Schreiben aufgerufen.
 */
export function settleAttempts(db: Db, now: Date, filter: { examId?: string; studentId?: string } = {}): void {
  const where = ["a.submitted_at IS NULL"];
  const params: string[] = [];
  if (filter.examId) { where.push("a.exam_id = ?"); params.push(filter.examId); }
  if (filter.studentId) { where.push("a.student_id = ?"); params.push(filter.studentId); }
  const rows = all<{ exam_id: string; student_id: string; deadline_at: string | null; state: ExamState; closed_at: string | null }>(
    db,
    `SELECT a.exam_id, a.student_id, a.deadline_at, e.state, e.closed_at FROM exam_attempts a JOIN exams e ON e.id = a.exam_id WHERE ${where.join(" AND ")}`,
    ...params,
  );
  const nowText = now.toISOString();
  for (const row of rows) {
    const closed = row.state === "closed" || row.state === "released";
    const late = row.deadline_at !== null && row.deadline_at <= nowText;
    if (!closed && !late) continue;
    const candidates = [nowText, ...(late ? [row.deadline_at!] : []), ...(closed && row.closed_at ? [row.closed_at] : [])];
    run(db, "UPDATE exam_attempts SET submitted_at = ? WHERE exam_id = ? AND student_id = ? AND submitted_at IS NULL", candidates.sort()[0], row.exam_id, row.student_id);
  }
}

/** Test, in dem das Kind gerade einen offenen Versuch hat (nicht abgegeben, Test offen, Zeit nicht vorbei); sonst null */
export function activeExamOf(db: Db, studentId: string, now = new Date()): string | null {
  settleAttempts(db, now, { studentId });
  const row = get<{ exam_id: string }>(
    db,
    "SELECT a.exam_id FROM exam_attempts a JOIN exams e ON e.id = a.exam_id WHERE a.student_id = ? AND a.submitted_at IS NULL AND e.state = 'open' ORDER BY a.started_at LIMIT 1",
    studentId,
  );
  return row?.exam_id ?? null;
}

/** Pfade, die ein Kind mit offenem Versuch weiter aufrufen darf (Pfad mit „/api“) */
export function examLockAllows(path: string, examId: string): boolean {
  if (path === "/api/me" || path === "/api/config" || path === "/api/logout" || path === "/api/client-error") return true;
  // Eingaben melden und Restzeit lesen (Abmelden nach Inaktivität): sonst endete die Anmeldung mitten im Test
  if (path === "/api/konto/aktivitaet") return true;
  const match = /^\/api\/exams\/([^/]+)\/[^/]+$/.exec(path);
  return !!match && match[1] === examId;
}

// ---------------------------------------------------------------------------
// Wertung

const STATUS_OK = "ok";

/**
 * Wertung einer Aufgabe aus den CheckLogs: je Schritt Anteil der richtigen Felder; Felder mit demselben Fehlercode zählen
 * zusammen als ein Fehler (Flag same-mistake); leerer Schritt = 0 (Flag empty). Punkte = item.points × Mittel, auf Viertel.
 */
export function autoScore(item: Pick<ExamItem, "points">, answer: ExamAnswer | null, stepCount: number): ExamAutoScore {
  const steps: number[] = [];
  const flags: ExamFlag[] = [];
  for (let s = 0; s < stepCount; s++) {
    const log = answer?.steps?.[s] ?? null;
    const status = log?.status ?? [];
    if (!log || status.length === 0 || status.every((st) => st === "empty")) {
      steps.push(0);
      flags.push({ kind: "empty", step: s });
      continue;
    }
    const codes = log.codes ?? [];
    const byCode = new Map<string, number>();
    let errors = 0;
    status.forEach((st, g) => {
      if (st === STATUS_OK) return;
      const code = codes[g];
      if (typeof code === "string" && code) {
        byCode.set(code, (byCode.get(code) ?? 0) + 1);
        return;
      }
      errors += 1;
    });
    for (const [code, fields] of byCode) {
      errors += 1;
      if (fields > 1) flags.push({ kind: "same-mistake", step: s, code, fields });
    }
    steps.push(Math.max(0, 1 - errors / status.length));
  }
  const mean = steps.length ? steps.reduce((a, b) => a + b, 0) / steps.length : 0;
  return { points: Math.min(item.points, quarter(item.points * mean)), steps, flags };
}

function buildAttempt(exam: ExamRow, row: AttemptRow): ExamAttempt {
  const items = itemsOf(exam);
  const tasks = JSON.parse(row.tasks_json) as Task[];
  const answers = answersOf(row, items.length);
  const overrides = overridesOf(row, items.length);
  const auto = items.map((item, i) => autoScore(item, answers[i], tasks[i]?.steps.length ?? item.task.steps.length));
  const points = quarter(items.reduce((sum, _item, i) => sum + (overrides[i]?.points ?? auto[i].points), 0));
  const maxPoints = quarter(items.reduce((sum, item) => sum + item.points, 0));
  return {
    studentId: row.student_id,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    tasks,
    answers,
    auto,
    overrides,
    points,
    maxPoints,
    percent: maxPoints > 0 ? Math.round((100 * points) / maxPoints) : 0,
    reviewed: row.reviewed === 1,
  };
}

// ---------------------------------------------------------------------------
// Eingaben prüfen

function parseSettings(raw: unknown): ExamSettings {
  if (!isObject(raw)) throw new HttpError(400, "Die Einstellungen fehlen.");
  const bool = (key: "variants" | "navigation" | "startCode") => {
    const value = raw[key];
    if (value === undefined) return DEFAULT_EXAM_SETTINGS[key];
    if (typeof value !== "boolean") throw new HttpError(400, "Die Einstellungen sind ungültig.");
    return value;
  };
  let minutes: number | null = DEFAULT_EXAM_SETTINGS.minutes;
  if (raw.minutes !== undefined && raw.minutes !== null) {
    if (typeof raw.minutes !== "number" || !Number.isInteger(raw.minutes) || raw.minutes < 1 || raw.minutes > 600) throw new HttpError(400, "Bearbeitungszeit: 1 bis 600 Minuten.");
    minutes = raw.minutes;
  } else if (raw.minutes === null) {
    minutes = null;
  }
  return { variants: bool("variants"), navigation: bool("navigation"), startCode: bool("startCode"), minutes };
}

function validateAnswer(raw: unknown, task: Task): ExamAnswer {
  if (!isObject(raw) || !Array.isArray(raw.steps)) throw new HttpError(400, "Die Antwort ist ungültig.");
  if (raw.steps.length > task.steps.length) throw new HttpError(400, "Die Antwort hat zu viele Schritte.");
  if (Buffer.byteLength(JSON.stringify(raw)) > MAX_ANSWER_BYTES) throw new HttpError(413, "Die Antwort ist zu groß.");
  const steps = task.steps.map((_, s) => {
    const log = (raw.steps as unknown[])[s];
    if (log === null || log === undefined) return null;
    if (!isObject(log) || !Array.isArray(log.inputs) || !Array.isArray(log.status) || log.inputs.length !== log.status.length) throw new HttpError(400, "Die Antwort ist ungültig.");
    if (!log.status.every((st) => st === "ok" || st === "remark" || st === "error" || st === "empty")) throw new HttpError(400, "Die Antwort ist ungültig.");
    if (log.codes !== undefined && (!Array.isArray(log.codes) || !log.codes.every((c) => c === null || typeof c === "string"))) throw new HttpError(400, "Die Antwort ist ungültig.");
    return log as unknown as CheckLog;
  });
  return { steps, at: nowIso() };
}

// ---------------------------------------------------------------------------
// Start-Code und Aufgaben je Kind

function newCode(db: Db, classId: string): string {
  const taken = new Set(all<{ code: string | null }>(db, "SELECT code FROM exams WHERE class_id = ? AND state = 'open' AND code IS NOT NULL", classId).map((r) => r.code));
  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(0, 10_000)).padStart(4, "0");
    if (!taken.has(code)) return code;
  }
  return String(crypto.randomInt(0, 10_000)).padStart(4, "0");
}

/** Aufgabensatz eines Kindes: bei variants und bekannter Form neue Aufgaben gleicher Form, sonst die der Lehrkraft */
function tasksFor(settings: ExamSettings, items: ExamItem[]): Task[] {
  return items.map((item) => {
    if (!settings.variants || !item.form) return item.task;
    try {
      const own = generateLike(item.blockId, item.level, item.task, crypto.randomInt(1, 2 ** 31 - 1));
      return own ?? item.task;
    } catch {
      return item.task;
    }
  });
}

function runOf(exam: ExamRow, attempt: AttemptRow, now: Date): StudentExamRun {
  const settings = settingsOf(exam);
  const items = itemsOf(exam);
  return {
    id: exam.id,
    title: exam.title,
    settings: { navigation: settings.navigation, minutes: settings.minutes },
    tasks: JSON.parse(attempt.tasks_json) as Task[],
    answers: answersOf(attempt, items.length),
    startedAt: attempt.started_at,
    deadline: attempt.deadline_at,
    now: now.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Routen

export interface ExamDeps {
  db: Db;
}

/** Gibt es für das Kind einen geplanten oder laufenden Test seiner Klassen? (Startseite fragt dann öfter nach, home-cards) */
export function studentExamsSoon(db: Db, user: UserRow): boolean {
  return !!get(db, "SELECT 1 FROM exams WHERE state IN ('planned', 'open') AND class_id IN (SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student') LIMIT 1", user.id);
}

/** Karten der Tests eines Kindes (GET /my-exams und GET /home-cards): offene und freigegebene Tests der eigenen Klassen */
export function studentExamCards(db: Db, user: UserRow): StudentExamCard[] {
  settleAttempts(db, new Date(), { studentId: user.id });
  const rows = all<ExamRow>(
    db,
    `SELECT e.* FROM exams e WHERE e.class_id IN (SELECT class_id FROM memberships WHERE user_id = ? AND role = 'student')
       AND e.state IN ('open', 'released') ORDER BY e.created_at DESC LIMIT 50`,
    user.id,
  );
  const cards: StudentExamCard[] = [];
  for (const row of rows) {
    const attempt = attemptRow(db, row.id, user.id);
    if (row.state === "released" && !attempt) continue;
    const settings = settingsOf(row);
    const state: StudentExamCard["attempt"] = !attempt ? "none" : attempt.submitted_at ? "submitted" : "running";
    const card: StudentExamCard = {
      id: row.id, title: row.title, classId: row.class_id, state: row.state, attempt: state,
      needsCode: settings.startCode, count: itemsOf(row).length, minutes: settings.minutes,
    };
    if (row.state === "released" && attempt?.submitted_at) {
      const { points, maxPoints, percent } = buildAttempt(row, attempt);
      card.result = { points, maxPoints, percent };
    }
    cards.push(card);
  }
  return cards;
}

/**
 * Testkarten EINER Klasse für die Kindersicht der Lehrkraft (class-preview.ts): offene Tests als „noch nicht begonnen“,
 * freigegebene Tests fehlen wie bei einem Kind ohne Versuch. Reines Lesen: kein settleAttempts, keine Versuche.
 */
export function classExamCards(db: Db, classId: string): StudentExamCard[] {
  const rows = all<ExamRow>(
    db,
    "SELECT * FROM exams WHERE class_id = ? AND state = 'open' ORDER BY created_at DESC LIMIT 50",
    classId,
  );
  return rows.map((row) => {
    const settings = settingsOf(row);
    return {
      id: row.id, title: row.title, classId: row.class_id, state: row.state, attempt: "none" as const,
      needsCode: settings.startCode, count: itemsOf(row).length, minutes: settings.minutes,
    };
  });
}

export function examRoutes({ db }: ExamDeps) {  const app = new Hono<AppEnv>();

  const requireUser = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const requireTeacher = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    return user;
  };
  const requireStudent = (c: Context<AppEnv>): UserRow => {
    const user = requireUser(c);
    if (user.role !== "student") throw new HttpError(403, "Das ist für Schüler:innen.");
    return user;
  };
  const isMember = (userId: string, classId: string) =>
    !!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, userId);
  const students = (classId: string) =>
    all<{ id: string; name: string }>(db, "SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student' ORDER BY u.name COLLATE NOCASE", classId);

  /** Test laden und Rechte der Lehrkraft prüfen (view = Einsicht, edit = Test steuern) */
  const teacherExam = (c: Context<AppEnv>, need: "view" | "edit") => {
    const user = requireTeacher(c);
    const row = examRow(db, c.req.param("id")!);
    const access = requireClassAccess(db, row.class_id, user, need);
    settleAttempts(db, new Date(), { examId: row.id });
    return { user, row: examRow(db, row.id), access };
  };

  // --- Lehrkraft ---------------------------------------------------------

  app.post("/exams", async (c) => {
    const user = requireTeacher(c);
    const body = await readJson(c);
    if (typeof body.classId !== "string" || typeof body.worksheetId !== "string") throw new HttpError(400, "Klasse und Aufgabenserie fehlen.");
    const settings = parseSettings(body.settings);
    const sheet = getOwnSeries(db, user, body.worksheetId);
    if (!sheet.items.length) throw new HttpError(400, "Die Aufgabenserie hat keine Aufgaben.");
    if (sheet.items.length > MAX_ITEMS) throw new HttpError(400, `Ein Test hat höchstens ${MAX_ITEMS} Aufgaben.`);
    let points: number[] | undefined;
    if (body.points !== undefined && body.points !== null) {
      if (!Array.isArray(body.points) || body.points.length !== sheet.items.length) throw new HttpError(400, "Die Punkte passen nicht zur Aufgabenzahl.");
      points = body.points.map((p) => {
        if (typeof p !== "number" || !Number.isFinite(p) || p < 0.25 || p > MAX_POINTS) throw new HttpError(400, `Punkte: 0,25 bis ${MAX_POINTS}.`);
        return quarter(p);
      });
    }
    let title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
    if (!title) title = sheet.title;
    if (title.length > 120) throw new HttpError(400, "Titel: bitte höchstens 120 Zeichen.");
    const items: ExamItem[] = sheet.items.map((item, i) => {
      let form: string | undefined;
      try {
        form = formKey(item.task);
      } catch {
        form = undefined; // noch nicht umgesetzt oder nicht bestimmbar: Aufgabe wird für alle gleich gestellt
      }
      return { blockId: item.blockId, level: item.level, task: item.task, points: points?.[i] ?? item.task.steps.length, ...(form ? { form } : {}) };
    });
    const id = newId();
    transaction(db, () => {
      requireAssignAccess(db, body.classId as string, user);
      run(
        db,
        "INSERT INTO exams (id, class_id, worksheet_id, teacher_id, title, settings_json, items_json, state, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'planned', ?)",
        id, body.classId as string, sheet.id, user.id, title, JSON.stringify(settings), JSON.stringify(items), nowIso(),
      );
    });
    return c.json(toExam(examRow(db, id)));
  });

  app.get("/classes/:id/exams", (c) => {
    const user = requireTeacher(c);
    const classId = c.req.param("id")!;
    requireClassAccess(db, classId, user, "view");
    return c.json(all<ExamRow>(db, "SELECT * FROM exams WHERE class_id = ? ORDER BY created_at DESC", classId).map(toExam));
  });

  app.get("/exams/:id", (c) => {
    const { row } = teacherExam(c, "view");
    const attempts = all<AttemptRow>(db, "SELECT * FROM exam_attempts WHERE exam_id = ? ORDER BY started_at", row.id).map((a) => buildAttempt(row, a));
    const body: ExamOverview = { exam: toExam(row), students: students(row.class_id), attempts };
    return c.json(body);
  });

  app.post("/exams/:id/open", (c) => {
    const { row } = teacherExam(c, "edit");
    if (row.state !== "planned") throw new HttpError(409, row.state === "open" ? "Der Test läuft schon." : "Dieser Test wurde schon beendet.");
    const code = settingsOf(row).startCode ? newCode(db, row.class_id) : null;
    run(db, "UPDATE exams SET state = 'open', code = ?, opened_at = ? WHERE id = ? AND state = 'planned'", code, nowIso(), row.id);
    return c.json(toExam(examRow(db, row.id)));
  });

  app.post("/exams/:id/close", (c) => {
    const { row } = teacherExam(c, "edit");
    if (row.state === "planned") throw new HttpError(409, "Der Test wurde noch nicht gestartet.");
    if (row.state === "open") {
      run(db, "UPDATE exams SET state = 'closed', closed_at = ? WHERE id = ? AND state = 'open'", nowIso(), row.id);
      settleAttempts(db, new Date(), { examId: row.id }); // offene Versuche gelten als abgegeben
    }
    return c.json(toExam(examRow(db, row.id)));
  });

  app.post("/exams/:id/release", (c) => {
    const { row } = teacherExam(c, "edit");
    if (row.state === "released") return c.json(toExam(row));
    if (row.state !== "closed") throw new HttpError(409, "Beende den Test zuerst, dann kannst du die Ergebnisse freigeben.");
    run(db, "UPDATE exams SET state = 'released', released_at = ? WHERE id = ? AND state = 'closed'", nowIso(), row.id);
    return c.json(toExam(examRow(db, row.id)));
  });

  const teacherAttempt = (c: Context<AppEnv>) => {
    const ctx = teacherExam(c, "edit");
    const attempt = attemptRow(db, ctx.row.id, c.req.param("studentId")!);
    if (!attempt) throw new HttpError(404, "Dieses Kind hat den Test nicht gestartet.");
    return { ...ctx, attempt };
  };

  app.put("/exams/:id/attempts/:studentId/override", async (c) => {
    const { row, attempt } = teacherAttempt(c);
    if (row.state !== "closed" && row.state !== "released") throw new HttpError(409, "Punkte kannst du nach dem Beenden des Tests ändern.");
    if (attempt.submitted_at === null) throw new HttpError(409, "Dieser Versuch ist noch nicht abgegeben.");
    const body = await readJson(c);
    const items = itemsOf(row);
    const index = body.index;
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= items.length) throw new HttpError(400, "Diese Aufgabe gibt es nicht.");
    const overrides = overridesOf(attempt, items.length);
    if (body.override === null) {
      overrides[index] = null;
    } else {
      const raw = body.override;
      if (!isObject(raw) || typeof raw.points !== "number" || !Number.isFinite(raw.points) || raw.points < 0 || raw.points > items[index].points) throw new HttpError(400, `Punkte: 0 bis ${items[index].points}.`);
      const note = typeof raw.note === "string" ? raw.note.replace(/\s+/g, " ").trim().slice(0, 500) : "";
      overrides[index] = { points: quarter(raw.points), ...(note ? { note } : {}) };
    }
    run(db, "UPDATE exam_attempts SET overrides_json = ? WHERE exam_id = ? AND student_id = ?", JSON.stringify(overrides), row.id, attempt.student_id);
    return c.json(buildAttempt(row, attemptRow(db, row.id, attempt.student_id)!));
  });

  app.put("/exams/:id/attempts/:studentId/reviewed", async (c) => {
    const { row, attempt } = teacherAttempt(c);
    const body = await readJson(c);
    if (typeof body.reviewed !== "boolean") throw new HttpError(400, "reviewed fehlt.");
    run(db, "UPDATE exam_attempts SET reviewed = ? WHERE exam_id = ? AND student_id = ?", body.reviewed ? 1 : 0, row.id, attempt.student_id);
    return c.json(buildAttempt(row, attemptRow(db, row.id, attempt.student_id)!));
  });

  app.post("/exams/:id/attempts/:studentId/reset", (c) => {
    const { row, attempt } = teacherAttempt(c);
    run(db, "DELETE FROM exam_attempts WHERE exam_id = ? AND student_id = ?", row.id, attempt.student_id);
    return c.json({ ok: true });
  });

  app.delete("/exams/:id", (c) => {
    const { user, row, access } = teacherExam(c, "view");
    if (!mayChangeOwn(access.access, row.teacher_id, user.id)) throw new HttpError(403, "Diesen Test hat eine andere Lehrkraft angelegt.");
    run(db, "DELETE FROM exams WHERE id = ?", row.id);
    return c.json({ ok: true });
  });

  app.get("/exams/:id/export.csv", (c) => {
    const { row } = teacherExam(c, "view");
    const items = itemsOf(row);
    const byStudent = new Map(all<AttemptRow>(db, "SELECT * FROM exam_attempts WHERE exam_id = ?", row.id).map((a) => [a.student_id, buildAttempt(row, a)]));
    const num = (n: number) => String(n).replace(".", ","); // Excel (deutsch): Komma
    const header = ["Name", ...items.map((item, i) => `Aufgabe ${i + 1} (max. ${num(item.points)})`), "Summe", "Maximal", "Prozent"];
    const rows = students(row.class_id).map((s) => {
      const attempt = byStudent.get(s.id);
      if (!attempt) return [s.name, ...items.map(() => ""), "", num(quarter(items.reduce((sum, item) => sum + item.points, 0))), ""];
      return [
        s.name,
        ...items.map((_item, i) => num(attempt.overrides[i]?.points ?? attempt.auto[i].points)),
        num(attempt.points),
        num(attempt.maxPoints),
        attempt.percent,
      ];
    });
    c.header("Content-Type", "text/csv; charset=utf-8");
    c.header("Content-Disposition", `attachment; filename="test-${slug(row.title)}.csv"`);
    return c.body(toCsv(header, rows));
  });

  // --- Kind --------------------------------------------------------------

  app.get("/my-exams", (c) => c.json(studentExamCards(db, requireStudent(c))));

  app.post("/exams/:id/start", async (c) => {
    const user = requireStudent(c);
    const row = examRow(db, c.req.param("id")!);
    if (!isMember(user.id, row.class_id) || row.state === "planned") throw new HttpError(404, NOT_FOUND);
    const now = new Date();
    settleAttempts(db, now, { examId: row.id, studentId: user.id });
    const existing = attemptRow(db, row.id, user.id);
    if (existing) {
      if (existing.submitted_at) throw new HttpError(409, "Du hast diesen Test schon abgegeben.", { code: "exam-over" });
      return c.json(runOf(row, existing, now));
    }
    if (row.state !== "open") throw new HttpError(409, "Dieser Test ist beendet.", { code: "exam-over" });
    const settings = settingsOf(row);
    if (settings.startCode) {
      const body = await readJson(c);
      const code = typeof body.code === "string" ? body.code.trim() : "";
      if (!row.code || code !== row.code) throw new HttpError(403, "Der Startcode stimmt nicht.", { code: "wrong-code" });
    }
    // Aufgaben vor der Transaktion ziehen (kann dauern)
    const tasks = tasksFor(settings, itemsOf(row));
    const deadline = settings.minutes ? new Date(now.getTime() + settings.minutes * 60_000).toISOString() : null;
    const inserted = run(
      db,
      "INSERT OR IGNORE INTO exam_attempts (exam_id, student_id, started_at, deadline_at, tasks_json, answers_json, overrides_json) VALUES (?, ?, ?, ?, ?, '[]', '[]')",
      row.id, user.id, now.toISOString(), deadline, JSON.stringify(tasks),
    );
    const attempt = attemptRow(db, row.id, user.id)!;
    if (Number(inserted.changes) === 0 && attempt.submitted_at) throw new HttpError(409, "Du hast diesen Test schon abgegeben.", { code: "exam-over" });
    return c.json(runOf(row, attempt, now));
  });

  /** eigener, laufender Versuch; abgegeben/beendet → 409 exam-over */
  const runningAttempt = (c: Context<AppEnv>, graceMs = 0) => {
    const user = requireStudent(c);
    const row = examRow(db, c.req.param("id")!);
    if (!isMember(user.id, row.class_id) || row.state === "planned") throw new HttpError(404, NOT_FOUND);
    const now = new Date();
    // Kulanz beim Speichern: Versuch erst nach Ablauf + Kulanz als zu spät behandeln
    settleAttempts(db, new Date(now.getTime() - graceMs), { examId: row.id, studentId: user.id });
    const fresh = examRow(db, row.id);
    const attempt = attemptRow(db, row.id, user.id);
    if (!attempt) throw new HttpError(404, "Du hast diesen Test noch nicht gestartet.");
    if (attempt.submitted_at) throw new HttpError(409, "Dieser Test ist abgegeben.", { code: "exam-over" });
    return { user, row: fresh, attempt, now };
  };

  app.get("/exams/:id/run", (c) => {
    const { row, attempt, now } = runningAttempt(c);
    return c.json(runOf(row, attempt, now));
  });

  app.put("/exams/:id/answer", async (c) => {
    const { user, row, attempt } = runningAttempt(c, SAVE_GRACE_MS);
    if (row.state !== "open") throw new HttpError(409, "Dieser Test ist beendet.", { code: "exam-over" });
    const body = await readJson(c);
    const items = itemsOf(row);
    const index = body.index;
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= items.length) throw new HttpError(400, "Diese Aufgabe gibt es nicht.");
    const tasks = JSON.parse(attempt.tasks_json) as Task[];
    const answer = validateAnswer(body.answer, tasks[index]);
    const answers = answersOf(attempt, items.length);
    answers[index] = answer;
    const saved = run(db, "UPDATE exam_attempts SET answers_json = ? WHERE exam_id = ? AND student_id = ? AND submitted_at IS NULL", JSON.stringify(answers), row.id, user.id);
    if (Number(saved.changes) === 0) throw new HttpError(409, "Dieser Test ist abgegeben.", { code: "exam-over" });
    return c.json({ ok: true, at: answer.at });
  });

  app.post("/exams/:id/submit", (c) => {
    const user = requireStudent(c);
    const row = examRow(db, c.req.param("id")!);
    if (!isMember(user.id, row.class_id) || row.state === "planned") throw new HttpError(404, NOT_FOUND);
    settleAttempts(db, new Date(), { examId: row.id, studentId: user.id });
    const attempt = attemptRow(db, row.id, user.id);
    if (!attempt) throw new HttpError(404, "Du hast diesen Test noch nicht gestartet.");
    if (!attempt.submitted_at) run(db, "UPDATE exam_attempts SET submitted_at = ? WHERE exam_id = ? AND student_id = ? AND submitted_at IS NULL", nowIso(), row.id, user.id);
    return c.json({ ok: true });
  });

  app.get("/exams/:id/result", (c) => {
    const user = requireStudent(c);
    const row = examRow(db, c.req.param("id")!);
    if (!isMember(user.id, row.class_id) || row.state === "planned") throw new HttpError(404, NOT_FOUND);
    if (row.state !== "released") throw new HttpError(403, "Die Ergebnisse sind noch nicht freigegeben.");
    settleAttempts(db, new Date(), { examId: row.id, studentId: user.id });
    const attemptRaw = attemptRow(db, row.id, user.id);
    if (!attemptRaw || !attemptRaw.submitted_at) throw new HttpError(404, "Du hast diesen Test nicht abgegeben.");
    const attempt = buildAttempt(row, attemptRaw);
    const items = itemsOf(row);
    const body: StudentExamResult = {
      id: row.id,
      title: row.title,
      points: attempt.points,
      maxPoints: attempt.maxPoints,
      percent: attempt.percent,
      items: items.map((item, i) => ({
        task: attempt.tasks[i],
        answer: attempt.answers[i],
        points: attempt.overrides[i]?.points ?? attempt.auto[i].points,
        maxPoints: item.points,
        ...(attempt.overrides[i]?.note ? { note: attempt.overrides[i]!.note } : {}),
      })),
    };
    return c.json(body);
  });

  return app;
}
