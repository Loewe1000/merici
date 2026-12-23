// Kurs-API (/api/course): Katalog, Welten, Entwürfe, Abgabe mit Prüfung auf dem Server.
//
// Die Lösung eines Levels verlässt den Server nie (publicTask). Geprüft wird hier mit derselben Engine wie im Browser:
// Programm aus Blöcken (programFromWorkspace) oder Text (fromCode) → validateProgram → evaluateProgram gegen die Welt,
// die aus dem Welt-Token (Seed) neu gebaut wird (gradedRound, mit den versteckten Zusatzrunden).

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { COURSE_CHAPTERS, COURSE_TASKS as TASKS, courseAccess, courseIdOf, draftTaskIds, progressRows, seesCourseDrafts, type CourseAccess } from "./course-access.ts";
import type { CourseTaskSummary } from "../src/shared/course-types.ts";
import { BEREICHE, VERTIEFEN_THEMEN, bereichVon, vertiefenThemaVon } from "../src/course/areas.ts";
import {
  createState,
  evaluateProgram,
  ProgramValidationError,
  taskForCase,
  validateProgram,
  type Evaluation,
  type Program,
  type Task,
} from "../src/course/engine.ts";
import { fromCode } from "../src/course/code.ts";
import { istBurgBereich } from "../src/burg/stand.ts";
import { isPlayable } from "../src/course/playable.ts";
import { isPrerequisite } from "../src/course/access.ts";
import { programFromWorkspace } from "../src/course/blockProgram.ts";
import { gradedRound } from "../src/course/worldRounds.ts";
import { figurJson } from "../src/course/figur.ts";

export const MAX_SOURCE = 64_000;
const MAX_WORKSPACE = 64_000;
const MAX_EDITOR_CACHE = 64_000;
const WORLD_MS = 2 * 60 * 60 * 1000;
const MAX_OPEN_WORLDS = 200;
const WORLDS_PER_MINUTE = 60;
const TRACE_KEEP = 256;
const LANGUAGES = ["blocks", "python", "javascript", "sql", "automaton"] as const;
type Language = (typeof LANGUAGES)[number];
const KEY = /^[A-Za-z0-9_-]{8,80}$/;
const TASK_BY_ID = new Map(TASKS.map((task) => [task.id, task]));

export type ErrorCategory = "syntax" | "validation" | "runtime" | "goal" | "requirements";
export interface Diagnostic {
  code: string;
  message: string;
  category: ErrorCategory;
  caseId?: string;
  nodeId?: string;
  line?: number;
}
export interface ConceptResult {
  id: string;
  answer?: string;
  correct: boolean | null;
  explanation: string;
  misconception: string;
  prompt?: string;
  options?: { id: string; label: string }[];
  answerLabel?: string;
}
type StoredEvaluation = Omit<Evaluation, "results"> & {
  results: (Evaluation["results"][number] & { traceOmitted?: number })[];
};

// ---------------------------------------------------------------------------
// Öffentliche Fassung eines Levels

/** Ein Level für Kinder: ohne Musterlösung, richtige Antwort der Verständnisfrage und erwartete geheime Werte. */
export function publicTask(task: Task): Task {
  const visible = (expected: Task["expected"]): Task["expected"] => {
    if (!expected) return undefined;
    const { variables: _variables, output: _output, ...rest } = expected;
    void _variables;
    void _output;
    return rest;
  };
  return {
    ...task,
    solution: [],
    ...(task.check ? { check: { ...task.check, correct: "", explanation: "", misconception: "" } } : {}),
    expected: visible(task.expected),
    cases: task.cases?.map((world) => ({ ...world, expected: visible(world.expected) })),
  };
}

/** Nur das, was eine Übersicht braucht (Karten, Kapitelliste), ohne Welt und Texte. */
export function taskSummary(task: Task): CourseTaskSummary {
  return {
    id: task.id,
    title: task.title,
    subtitle: task.subtitle,
    concept: task.concept,
    difficulty: task.difficulty,
    chapterId: task.chapterId,
    role: task.role,
    knobel: task.knobel,
    universe: task.universe,
    anwendenNach: task.anwendenNach,
    version: task.version ?? 1,
    course: courseIdOf(task),
    area: bereichVon(task),
    thema: vertiefenThemaVon(task),
    languages: task.languages,
    hasCheck: Boolean(task.check),
  };
}

// ---------------------------------------------------------------------------
// Welt-Token

const WORLD_TOKEN = /^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/;
function signWorldToken(secret: string): string {
  const value = crypto.randomBytes(32).toString("base64url");
  return `${value}.${crypto.createHmac("sha256", secret).update(value).digest("base64url")}`;
}
function verifyWorldToken(token: unknown, secret: string): token is string {
  if (typeof token !== "string" || !WORLD_TOKEN.test(token)) return false;
  const [value, mac] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(value).digest();
  const supplied = Buffer.from(mac, "base64url");
  return supplied.length === expected.length && crypto.timingSafeEqual(expected, supplied);
}

// ---------------------------------------------------------------------------
// Prüfung

function diagnosticFor(error: unknown, category: ErrorCategory): Diagnostic {
  const detail = error && typeof error === "object" ? (error as { code?: unknown; line?: unknown; nodeId?: unknown }) : {};
  return {
    category,
    code: typeof detail.code === "string" ? detail.code : category,
    message: error instanceof Error ? error.message : "Dein Programm konnte noch nicht ausgeführt werden.",
    ...(typeof detail.line === "number" ? { line: detail.line } : {}),
    ...(typeof detail.nodeId === "string" ? { nodeId: detail.nodeId } : {}),
  };
}

function preflightFailure(task: Task, diagnostic: Diagnostic): Evaluation {
  const cases = task.cases?.length ? task.cases : [{ id: task.id, name: "Welt 1" }];
  return {
    status: "error",
    passed: 0,
    total: cases.length,
    message: diagnostic.message,
    requirements: [],
    results: cases.map((world, index) => ({
      id: world.id,
      name: world.name,
      trace: [],
      result: {
        ...createState(taskForCase(task, index)),
        status: "error" as const,
        message: diagnostic.message,
        error: {
          code: diagnostic.code,
          message: diagnostic.message,
          ...(diagnostic.line !== undefined ? { line: diagnostic.line } : {}),
          ...(diagnostic.nodeId ? { nodeId: diagnostic.nodeId } : {}),
        },
      },
    })),
  };
}

export interface Document {
  language: Language;
  source: string;
  workspace?: unknown;
  program?: unknown;
}

/** Programm lesen, prüfen und gegen alle Runden des Levels auswerten. */
export function evaluateDocument(task: Task, document: Document) {
  let program: Program | null = null;
  let evaluation: Evaluation;
  const diagnostics: Diagnostic[] = [];
  try {
    const parsed: Program =
      document.language === "blocks"
        ? document.workspace !== undefined
          ? programFromWorkspace(document.workspace)
          : (document.program as Program)
        : fromCode(document.source, document.language as never, task);
    validateProgram(parsed, task);
    program = parsed;
    evaluation = evaluateProgram(task, program);
    for (const world of evaluation.results) {
      if (world.result.status === "error") {
        const error = world.result.error;
        const category = error?.code === "goal" ? "goal" : "runtime";
        diagnostics.push({
          category,
          caseId: world.id,
          code: error?.code ?? category,
          message: error?.message ?? world.result.message,
          ...(error?.nodeId ? { nodeId: error.nodeId } : {}),
          ...(error?.line !== undefined ? { line: error.line } : {}),
        });
      }
    }
    for (const message of evaluation.requirements) diagnostics.push({ category: "requirements", code: "requirements", message });
  } catch (error) {
    const category: ErrorCategory = error instanceof ProgramValidationError || document.language === "blocks" ? "validation" : "syntax";
    const diagnostic = diagnosticFor(error, category);
    diagnostics.push(diagnostic);
    evaluation = preflightFailure(task, diagnostic);
  }
  return { program, evaluation, diagnostics };
}

/** Spur auf höchstens 256 Schritte kürzen (Anfang und Ende), `traceOmitted` nennt die ausgelassene Mitte. */
function cutTraces(evaluation: Evaluation): StoredEvaluation {
  return {
    ...evaluation,
    results: evaluation.results.map((world) =>
      world.trace.length > TRACE_KEEP
        ? { ...world, trace: [...world.trace.slice(0, TRACE_KEEP / 2), ...world.trace.slice(-TRACE_KEEP / 2)], traceOmitted: world.trace.length - TRACE_KEEP }
        : world,
    ),
  };
}

function conceptFor(task: Task, answer?: string): ConceptResult | null {
  const check = task.check;
  if (!check) return null;
  return {
    id: check.id,
    answer,
    correct: answer === undefined ? null : answer === check.correct,
    explanation: check.explanation,
    misconception: check.misconception,
    prompt: check.prompt,
    options: check.options,
    answerLabel: check.options.find((option) => option.id === answer)?.label,
  };
}

// ---------------------------------------------------------------------------
// Eingaben prüfen

function requireUser(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  return user;
}

function taskOf(id: unknown): Task {
  const task = typeof id === "string" ? TASK_BY_ID.get(id) : undefined;
  if (!task) throw new HttpError(404, "Dieses Level gibt es nicht.");
  return task;
}

const STALE = "Das Level wurde aktualisiert. Lade es neu, bevor du dein Programm prüfst.";
function requireVersion(task: Task, supplied: unknown): number {
  const version = task.version ?? 1;
  if (!Number.isInteger(supplied) || supplied !== version) throw new HttpError(409, STALE, { version, code: "stale_version" });
  return version;
}

function readDocument(body: Record<string, unknown>): Document {
  const language = body.language ?? "blocks";
  if (typeof language !== "string" || !(LANGUAGES as readonly string[]).includes(language)) throw new HttpError(400, "Wähle Blöcke, Python oder JavaScript.");
  if (body.source !== undefined && (typeof body.source !== "string" || body.source.length > MAX_SOURCE)) {
    throw new HttpError(400, `Der Quelltext darf höchstens ${MAX_SOURCE.toLocaleString("de-DE")} Zeichen enthalten.`);
  }
  if (language !== "blocks" && typeof body.source !== "string") throw new HttpError(400, "Für ein Textprogramm fehlt der Quelltext.");
  if (body.workspace !== undefined && (language !== "blocks" || JSON.stringify(body.workspace).length > MAX_WORKSPACE)) {
    throw new HttpError(400, "Die gespeicherten Blöcke sind zu groß oder passen nicht zur Sprache.");
  }
  if (body.program !== undefined && JSON.stringify(body.program).length > MAX_WORKSPACE) throw new HttpError(400, "Das Programm ist zu groß.");
  if (language === "blocks" && body.workspace === undefined && !Array.isArray(body.program)) {
    throw new HttpError(400, "Für ein Blockprogramm fehlen die Blöcke.");
  }
  return {
    language: language as Language,
    source: typeof body.source === "string" ? body.source : "",
    ...(body.workspace !== undefined ? { workspace: body.workspace } : {}),
    ...(body.program !== undefined ? { program: body.program } : {}),
  };
}

// ---------------------------------------------------------------------------
// Speicher

interface ProgressRow {
  task_id: string;
  version: number;
  completed_at: string | null;
  attempts: number;
  best_steps: number | null;
  hint_level_max: number;
  concept_ok: number | null;
}
export interface CourseProgressView {
  taskId: string;
  version: number;
  completed: boolean;
  completedAt: string | null;
  attempts: number;
  bestSteps: number | null;
  hintLevelMax: number;
  conceptOk: boolean | null;
}
const toProgress = (row: ProgressRow): CourseProgressView => ({
  taskId: row.task_id,
  version: row.version,
  completed: row.completed_at !== null,
  completedAt: row.completed_at,
  attempts: row.attempts,
  bestSteps: row.best_steps,
  hintLevelMax: row.hint_level_max,
  conceptOk: row.concept_ok === null ? null : row.concept_ok === 1,
});
function loadProgress(db: Db, userId: string): CourseProgressView[] {
  return all<ProgressRow>(db, "SELECT * FROM course_progress WHERE user_id = ? ORDER BY task_id", userId).map(toProgress);
}
function loadOneProgress(db: Db, userId: string, taskId: string): CourseProgressView | null {
  const row = get<ProgressRow>(db, "SELECT * FROM course_progress WHERE user_id = ? AND task_id = ?", userId, taskId);
  return row ? toProgress(row) : null;
}

interface DraftRow {
  task_id: string; version: number; language: Language; source: string; program_json: string | null; workspace_json: string | null;
  editor_cache_json: string | null; world_seed: number | null; updated_at: string;
}
const parseJson = (text: string | null): unknown => {
  if (text === null) return null;
  try { return JSON.parse(text); } catch { return null; }
};
const toDraft = (row: DraftRow) => ({
  taskId: row.task_id,
  version: row.version,
  language: row.language,
  source: row.source,
  program: parseJson(row.program_json),
  workspace: parseJson(row.workspace_json),
  editorCache: parseJson(row.editor_cache_json),
  worldSeed: row.world_seed,
  updatedAt: row.updated_at,
});

interface AttemptRow {
  id: string; task_id: string; version: number; language: string; status: "success" | "fail" | "error"; error_category: string | null;
  diagnostics_json: string; evaluation_json: string; hint_level: number; concept_answer: string | null; world_seed: number | null; created_at: string;
}
function attemptView(row: AttemptRow) {
  const evaluation = parseJson(row.evaluation_json) as StoredEvaluation;
  return {
    id: row.id,
    taskId: row.task_id,
    version: row.version,
    language: row.language,
    status: row.status,
    errorCategory: row.error_category,
    diagnostics: parseJson(row.diagnostics_json) as Diagnostic[],
    hintLevel: row.hint_level,
    conceptAnswer: row.concept_answer,
    worldSeed: row.world_seed,
    passed: evaluation.passed,
    total: evaluation.total,
    message: evaluation.message,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Routen

export function courseRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  const app = new Hono<AppEnv>();
  const worldSecret = crypto.createHmac("sha256", secret).update("course-world").digest("hex");
  const worldRequests = new Map<string, { count: number; start: number }>();

  /** Antworten mit dem Namen der gewählten Figur („Nutrotto“/„Nutrina“, Header X-Figur): Platzhalter {er}/{ihm} werden aufgelöst. */
  const send = (c: Context<AppEnv>, body: unknown, status: 200 | 201 = 200) => {
    c.header("Vary", "X-Figur");
    const figur = c.req.header("x-figur") === "nutrina" ? "nutrina" : "nutrotto";
    return c.body(figurJson(JSON.stringify(body), figur), status, { "Content-Type": "application/json; charset=UTF-8" });
  };

  const access = (user: UserRow): CourseAccess => courseAccess(db, config, user);
  const requireOpen = (user: UserRow, task: Task): CourseAccess => {
    const current = access(user);
    if (!current.unlockedTaskIds.includes(task.id)) {
      throw new HttpError(403, current.locked[task.id] === "sequence"
        ? "Dieses Level ist noch zu: Löse zuerst die Level davor."
        : "Dieses Level hat deine Lehrkraft noch nicht freigegeben.", { code: "locked", reason: current.locked[task.id] });
    }
    return current;
  };

  // --- Katalog ---
  app.get("/", (c) => {
    const user = requireUser(c);
    const summary = c.req.query("summary") === "1";
    // Entwürfe (Kurse, Kurskapitel): für Admins mit Liste `draftTaskIds` (Abzeichen), für alle anderen gar nicht da
    const drafts = draftTaskIds(db);
    const sees = seesCourseDrafts(config, user);
    const tasks = sees || drafts.size === 0 ? TASKS : TASKS.filter((task) => !drafts.has(task.id));
    const withTasks = new Set(tasks.map((task) => task.chapterId));
    const chapters = sees || drafts.size === 0 ? COURSE_CHAPTERS : COURSE_CHAPTERS.filter((chapter) => withTasks.has(chapter.id));
    return send(c, {
      chapters,
      tasks: summary ? tasks.map(taskSummary) : tasks.map(publicTask),
      ...(sees && drafts.size > 0 ? { draftTaskIds: [...drafts] } : {}),
      areas: BEREICHE,
      themen: VERTIEFEN_THEMEN,
    });
  });

  // --- Stand und Zugang ---
  app.get("/progress", (c) => {
    const user = requireUser(c);
    return send(c, { progress: loadProgress(db, user.id), access: access(user) });
  });

  // --- Weiter im Kurs: das nächste offene Pflicht-Level (für die Startseite) ---
  app.get("/next", (c) => {
    const user = requireUser(c);
    const current = access(user);
    const unlocked = new Set(current.unlockedTaskIds);
    const done = new Set(progressRows(db, user.id).filter((row) => row.completed && row.version === (TASK_BY_ID.get(row.taskId)?.version ?? 1)).map((row) => row.taskId));
    const next = TASKS.find((task) => isPlayable(task) && isPrerequisite(task) && bereichVon(task) !== "anwenden" && unlocked.has(task.id) && !done.has(task.id));
    const chapter = next ? COURSE_CHAPTERS.find((item) => item.id === next.chapterId) : undefined;
    return send(c, { next: next ? { taskId: next.id, title: next.title, chapterTitle: chapter?.title ?? "", course: courseIdOf(next), number: chapter ? chapter.number : 0 } : null });
  });

  /** Crypto-Castle läuft als eigenes Spiel (burg.ts): Dort zählt der Spielstand, eine Abgabe gibt es nicht */
  const requireRunner = (task: Task): void => { if (istBurgBereich(task.id)) throw new HttpError(400, "Dieses Level spielst du in der Burg."); };

  // --- Welt holen ---
  app.post("/world", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const task = taskOf(body.taskId);
    requireRunner(task);
    const version = requireVersion(task, body.version);
    requireOpen(user, task);
    const now = Date.now();
    for (const [key, entry] of worldRequests) if (now - entry.start >= 60_000) worldRequests.delete(key);
    const entry = worldRequests.get(user.id) ?? { count: 0, start: now };
    if (entry.count >= WORLDS_PER_MINUTE) throw new HttpError(429, "Zu viele neue Welten. Warte bitte eine Minute.");
    entry.count++;
    worldRequests.set(user.id, entry);

    const seed = crypto.randomInt(0, 0x1_0000_0000);
    const round = gradedRound(task, seed);
    const token = signWorldToken(worldSecret);
    transaction(db, () => {
      const stamp = nowIso();
      run(db, "DELETE FROM course_world_rounds WHERE expires_at < ?", stamp);
      // höchstens so viele offene Welten je Konto: die ältesten fallen weg
      run(db, `DELETE FROM course_world_rounds WHERE user_id = ? AND token NOT IN
               (SELECT token FROM course_world_rounds WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?)`, user.id, user.id, MAX_OPEN_WORLDS - 1);
      run(db, "INSERT INTO course_world_rounds (token, user_id, task_id, version, seed, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        token, user.id, task.id, version, seed, stamp, new Date(now + WORLD_MS).toISOString());
    });
    // rounds: in so vielen Welten prüft die Abgabe (Hinweis in der Levelansicht); die Welten selbst bleiben verborgen.
    return send(c, { task: { ...publicTask({ ...round, cases: undefined }), rounds: round.cases?.length ?? 1 }, worldToken: token, seed });
  });

  /** Welt zum Token: eigene, nicht abgelaufene Welt dieses Levels (sonst 403/409), neu gebaut aus dem Seed. */
  const worldFor = (user: UserRow, task: Task, token: unknown): { task: Task; seed: number } => {
    if (token === undefined) throw new HttpError(409, "Die Startwelt fehlt. Lade eine Welt, bevor du dein Programm prüfst.", { code: "world_required" });
    if (typeof token !== "string" || token.length > 512) throw new HttpError(400, "Die Startwelt ist ungültig. Wähle eine neue Welt.");
    if (!verifyWorldToken(token, worldSecret)) throw new HttpError(403, "Die Startwelt konnte nicht bestätigt werden. Wähle eine neue Welt.");
    const round = get<{ user_id: string; task_id: string; version: number; seed: number; expires_at: string }>(
      db, "SELECT user_id, task_id, version, seed, expires_at FROM course_world_rounds WHERE token = ?", token);
    if (round && round.user_id !== user.id) throw new HttpError(403, "Diese Startwelt gehört zu einem anderen Konto. Wähle eine neue Welt.");
    if (!round || round.expires_at <= nowIso() || round.task_id !== task.id || round.version !== (task.version ?? 1)) {
      throw new HttpError(409, "Die Startwelt ist abgelaufen oder gehört zu einem anderen Level. Wähle eine neue Welt.", { code: "world_expired" });
    }
    return { task: { ...gradedRound(task, round.seed), solution: [] }, seed: round.seed };
  };

  // --- Entwürfe ---
  app.get("/draft/:taskId", (c) => {
    const user = requireUser(c);
    const task = taskOf(c.req.param("taskId"));
    const row = get<DraftRow>(db, "SELECT * FROM course_drafts WHERE user_id = ? AND task_id = ?", user.id, task.id);
    // ein Entwurf einer älteren Fassung wird nicht mehr angeboten
    return send(c, { draft: row && row.version === (task.version ?? 1) ? toDraft(row) : null });
  });

  app.put("/draft/:taskId", async (c) => {
    const user = requireUser(c);
    const task = taskOf(c.req.param("taskId"));
    const body = await readJson(c);
    const version = requireVersion(task, body.version);
    requireOpen(user, task);
    const document = readDocument(body);
    let editorCache: string | null = null;
    if (body.editorCache !== undefined && body.editorCache !== null) {
      editorCache = JSON.stringify(body.editorCache);
      if (editorCache.length > MAX_EDITOR_CACHE) throw new HttpError(400, "Der Editor-Zwischenspeicher ist zu groß.");
    }
    const seed = Number.isInteger(body.worldSeed) && (body.worldSeed as number) >= 0 && (body.worldSeed as number) < 2 ** 32 ? (body.worldSeed as number) : null;
    // Ein unfertiger Text ist ein gültiger Entwurf; ein Blockprogramm braucht aber lesbare Blöcke.
    let program: Program | null = null;
    try {
      const parsed: Program = document.language === "blocks"
        ? document.workspace !== undefined ? programFromWorkspace(document.workspace) : (document.program as Program)
        : fromCode(document.source, document.language as never, task);
      validateProgram(parsed, task);
      program = parsed;
    } catch (error) {
      if (document.language === "blocks" && document.workspace === undefined) throw new HttpError(400, error instanceof Error ? error.message : "Ungültiges Blockprogramm.");
    }
    saveDraft(db, user.id, task.id, version, document, program, editorCache, seed);
    return send(c, { saved: true, updatedAt: nowIso() });
  });

  // --- Ausprobieren ohne Speichern ---
  app.post("/preview", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const task = taskOf(body.taskId);
    requireRunner(task);
    requireVersion(task, body.version);
    requireOpen(user, task);
    const document = readDocument(body);
    const selected = worldFor(user, task, body.worldToken);
    const { program, evaluation, diagnostics } = evaluateDocument(selected.task, document);
    return send(c, { program, result: evaluation.results[0]?.result, evaluation, diagnostics, seed: selected.seed });
  });

  // --- Abgeben ---
  app.post("/submit", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const task = taskOf(body.taskId);
    requireRunner(task);

    // Ein nachgesendetes Ergebnis wird nicht doppelt gespeichert: die erste Antwort kommt noch einmal.
    let key: string | null = null;
    if (body.idempotencyKey !== undefined) {
      if (typeof body.idempotencyKey !== "string" || !KEY.test(body.idempotencyKey)) throw new HttpError(400, "Der Schlüssel der Abgabe ist ungültig.");
      key = body.idempotencyKey;
      const earlier = get<AttemptRow>(db, "SELECT * FROM course_attempts WHERE user_id = ? AND idempotency_key = ?", user.id, key);
      if (earlier) {
        if (earlier.task_id !== task.id) throw new HttpError(409, "Dieser Schlüssel gehört zu einem anderen Level.");
        const view = attemptView(earlier);
        return send(c, {
          repeated: true,
          evaluation: parseJson(earlier.evaluation_json),
          attempt: view,
          concept: conceptFor(task, earlier.concept_answer ?? undefined),
          progress: loadOneProgress(db, user.id, task.id),
          access: access(user),
        });
      }
    }

    const version = requireVersion(task, body.version);
    requireOpen(user, task);
    const document = readDocument(body);
    const selected = worldFor(user, task, body.worldToken);

    const check = task.check;
    let conceptAnswer: string | undefined;
    if (body.conceptAnswer !== undefined && body.conceptAnswer !== null) {
      if (!check || typeof body.conceptAnswer !== "string" || !check.options.some((option) => option.id === body.conceptAnswer)) {
        throw new HttpError(400, "Die Verständnisantwort passt nicht zu diesem Level.");
      }
      conceptAnswer = body.conceptAnswer;
    }
    const hintLevel = body.hintLevel ?? 0;
    if (!Number.isInteger(hintLevel) || (hintLevel as number) < 0 || (hintLevel as number) > (task.tips?.length ?? 3)) throw new HttpError(400, "Das Tippniveau ist ungültig.");

    const { program, evaluation, diagnostics } = evaluateDocument(selected.task, document);
    const success = evaluation.status === "success" && program !== null;
    const status = success ? "success" : program === null ? "error" : "fail";
    const steps = evaluation.results.reduce((total, world) => total + world.result.steps, 0);
    const concept = conceptFor(task, conceptAnswer);
    const stored = cutTraces(evaluation);
    const id = newId();
    const stamp = nowIso();

    transaction(db, () => {
      run(db,
        `INSERT INTO course_attempts (id, user_id, task_id, version, language, source, program_json, workspace_json, world_seed, status,
                                      error_category, diagnostics_json, evaluation_json, hint_level, concept_answer, created_at, idempotency_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, user.id, task.id, version, document.language, document.source, program ? JSON.stringify(program) : null,
        document.workspace !== undefined ? JSON.stringify(document.workspace) : null, selected.seed, status,
        diagnostics[0]?.category ?? null, JSON.stringify(diagnostics), JSON.stringify(stored), hintLevel as number, conceptAnswer ?? null, stamp, key);
      const conceptOk = concept?.correct === null || concept === null ? null : concept.correct ? 1 : 0;
      const old = get<ProgressRow>(db, "SELECT * FROM course_progress WHERE user_id = ? AND task_id = ?", user.id, task.id);
      if (!old || old.version !== version) {
        // erste Abgabe oder neue Fassung des Levels: der Stand fängt neu an
        run(db, `INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, best_steps, hint_level_max, concept_ok)
                 VALUES (?, ?, ?, ?, 1, ?, ?, ?)
                 ON CONFLICT(user_id, task_id) DO UPDATE SET version = excluded.version, completed_at = excluded.completed_at, attempts = 1,
                   best_steps = excluded.best_steps, hint_level_max = excluded.hint_level_max, concept_ok = excluded.concept_ok`,
          user.id, task.id, version, success ? stamp : null, success ? steps : null, hintLevel as number, conceptOk);
      } else {
        run(db, `UPDATE course_progress SET attempts = attempts + 1,
                   completed_at = CASE WHEN completed_at IS NULL AND ? = 1 THEN ? ELSE completed_at END,
                   best_steps = CASE WHEN ? = 1 THEN (CASE WHEN best_steps IS NULL THEN ? ELSE MIN(best_steps, ?) END) ELSE best_steps END,
                   hint_level_max = MAX(hint_level_max, ?),
                   concept_ok = CASE WHEN ? IS NULL THEN concept_ok ELSE ? END
                 WHERE user_id = ? AND task_id = ?`,
          success ? 1 : 0, stamp, success ? 1 : 0, steps, steps, hintLevel as number, conceptOk, conceptOk, user.id, task.id);
      }
      // Das abgegebene Programm ist auch der jüngste Entwurf (auch bei einem Syntaxfehler).
      saveDraft(db, user.id, task.id, version, document, program, null, selected.seed, true);
    });

    const attempt = get<AttemptRow>(db, "SELECT * FROM course_attempts WHERE id = ?", id)!;
    return send(c, {
      evaluation,
      result: evaluation.results[0]?.result,
      attempt: attemptView(attempt),
      concept,
      progress: loadOneProgress(db, user.id, task.id),
      access: access(user),
    });
  });

  return app;
}

function saveDraft(db: Db, userId: string, taskId: string, version: number, document: Document, program: Program | null, editorCache: string | null, seed: number | null, keepCache = false) {
  run(db,
    `INSERT INTO course_drafts (user_id, task_id, version, language, source, program_json, workspace_json, editor_cache_json, world_seed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, task_id) DO UPDATE SET version = excluded.version, language = excluded.language, source = excluded.source,
       program_json = excluded.program_json, workspace_json = excluded.workspace_json,
       editor_cache_json = ${keepCache ? "CASE WHEN course_drafts.version = excluded.version THEN course_drafts.editor_cache_json ELSE NULL END" : "excluded.editor_cache_json"},
       world_seed = excluded.world_seed, updated_at = excluded.updated_at`,
    userId, taskId, version, document.language, document.source, program ? JSON.stringify(program) : null,
    document.workspace !== undefined ? JSON.stringify(document.workspace) : null, editorCache, seed, nowIso());
}

/** Für Tests und spätere Lehrkraft-Ansichten: die abgeschlossenen Level eines Kindes. */
export function completedTaskIds(db: Db, userId: string): string[] {
  return progressRows(db, userId).filter((row) => row.completed).map((row) => row.taskId);
}
