// Probearbeit (Plan: apps/merici-mathe/docs/PROBEARBEIT-PLAN.md, Typen: ../src/shared/own-tests.ts): Kinder stellen sich selbst eine
// Übungsarbeit zusammen. Eine Zeile je Probearbeit in own_tests, die Durchgänge als JSON. Der Server prüft nur Größen,
// Form und dass jede Übung für das Kind freigegeben ist; Punkte kommen vom Browser und werden nicht nachgeprüft.
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { all, get, newId, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { readyBlock, type BlockCatalog, type CatalogBlock } from "@app/server/blocks.ts";
import { sheetSharedWithStudent } from "./sheets.ts";
import { HttpError, readJson } from "./errors.ts";
import { FREI_GESPERRT } from "./class-free-practice.ts";
import {
  OWN_TEST_COUNTS, OWN_TEST_MAX, OWN_TEST_MAX_RUNS, OWN_TEST_MAX_SECTIONS, OWN_TEST_TITLE_MAX,
  type OwnTest, type OwnTestItem, type OwnTestRun, type OwnTestSpec, type OwnTestSummary,
} from "../src/shared/own-tests.ts";

/** Grenzen: Aufgaben je Durchgang, JSON-Größe einer Zeile, Schritte je Aufgabe, Alter eines nicht abgegebenen Durchgangs */
export const OWN_TEST_MAX_ITEMS = 15;
export const OWN_TEST_MAX_BYTES = 400_000;
const MAX_STEPS = 40;
const STALE_DAYS = 30;

const NOT_FOUND = "Diese Probearbeit gibt es nicht (mehr).";
const NOT_STUDENT = "Probearbeiten gibt es nur für Kinder.";
const TOO_MANY = `Du hast schon ${OWN_TEST_MAX} Probearbeiten. Lösche eine alte, dann ist Platz für eine neue.`;
const SUBMITTED = "Diese Probearbeit ist schon abgegeben.";
const PLAN_NOT_SHARED = "Dieser Übungsplan ist dir nicht freigegeben.";
const TOO_BIG = "Die Probearbeit ist zu groß zum Speichern.";

interface OwnTestRow {
  id: string;
  user_id: string;
  title: string;
  spec_json: string;
  runs_json: string;
  created_at: string;
  updated_at: string;
}

export interface OwnTestDeps {
  db: Db;
  catalog: BlockCatalog;
  /** Darf das Kind diese Übung frei üben? (App: freiDarf mit ihrer Zuweisungsprüfung) */
  mayPractice: (user: Pick<UserRow, "id" | "role">, block: CatalogBlock) => boolean;
}

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function title(value: unknown): string {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (text.length < 1 || text.length > OWN_TEST_TITLE_MAX) throw new HttpError(400, `Der Name muss 1 bis ${OWN_TEST_TITLE_MAX} Zeichen lang sein.`);
  return text;
}

function parseSpec(value: unknown): OwnTestSpec {
  if (!isObject(value)) throw new HttpError(400, "Die Angaben zur Probearbeit fehlen (spec).");
  const { source, count, difficulty } = value;
  if (!OWN_TEST_COUNTS.includes(count as never)) throw new HttpError(400, `Die Länge muss ${OWN_TEST_COUNTS.join(", ")} Aufgaben sein.`);
  if (difficulty !== "arbeit" && difficulty !== 1 && difficulty !== 2 && difficulty !== 3) throw new HttpError(400, "Die Schwierigkeit ist ungültig.");
  if (!isObject(source)) throw new HttpError(400, "Die Quelle der Probearbeit fehlt.");
  const id = (text: unknown) => typeof text === "string" && text.length >= 1 && text.length <= 120;
  if (source.kind === "plan") {
    if (!id(source.sheetId)) throw new HttpError(400, "Der Übungsplan ist ungültig.");
    return { source: { kind: "plan", sheetId: source.sheetId as string }, count: count as OwnTestSpec["count"], difficulty };
  }
  if (source.kind === "sections") {
    const list = source.sectionIds;
    if (!Array.isArray(list) || list.length < 1 || list.length > OWN_TEST_MAX_SECTIONS || !list.every(id)) throw new HttpError(400, "Die Unterkapitel sind ungültig.");
    return { source: { kind: "sections", sectionIds: [...new Set(list as string[])] }, count: count as OwnTestSpec["count"], difficulty };
  }
  throw new HttpError(400, "Die Quelle der Probearbeit ist unbekannt.");
}

function parseItems(value: unknown): OwnTestItem[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > OWN_TEST_MAX_ITEMS) throw new HttpError(400, `Eine Probearbeit hat 1 bis ${OWN_TEST_MAX_ITEMS} Aufgaben.`);
  return value.map((entry) => {
    if (!isObject(entry) || typeof entry.blockId !== "string" || !entry.blockId || entry.blockId.length > 120 || (entry.level !== 1 && entry.level !== 2 && entry.level !== 3) || !isObject(entry.task)) {
      throw new HttpError(400, "Eine Aufgabe der Probearbeit ist ungültig.");
    }
    return { blockId: entry.blockId, level: entry.level, task: entry.task };
  });
}

/** Antworten: je Aufgabe ein Array (je Schritt Stand oder null), passend zur Aufgabenzahl */
function parseAnswers(value: unknown, items: number): unknown[][] {
  if (!Array.isArray(value) || value.length !== items) throw new HttpError(400, "Die Antworten passen nicht zu den Aufgaben.");
  return value.map((steps) => {
    if (!Array.isArray(steps) || steps.length > MAX_STEPS || !steps.every((step) => step === null || isObject(step))) throw new HttpError(400, "Die Antworten passen nicht zu den Aufgaben.");
    return steps;
  });
}

function parseJsonSafe<T>(text: string, fallback: T): T {
  try { return JSON.parse(text) as T; } catch { return fallback; }
}

/** Jede Übung muss es geben und für das Kind erlaubt sein: bei Plänen genügt die Freigabe des Plans, sonst wie „Frei üben“ */
function checkBlocks(deps: OwnTestDeps, user: UserRow, spec: OwnTestSpec, items: readonly OwnTestItem[]) {
  const { db, catalog, mayPractice } = deps;
  if (spec.source.kind === "plan" && !sheetSharedWithStudent(db, spec.source.sheetId, user.id)) throw new HttpError(403, PLAN_NOT_SHARED);
  for (const id of new Set(items.map((item) => item.blockId))) {
    const block = readyBlock(catalog, id);
    if (!block) throw new HttpError(400, "Eine Übung der Probearbeit gibt es nicht mehr.");
    if (spec.source.kind === "sections" && !mayPractice(user, block)) throw new HttpError(403, FREI_GESPERRT);
  }
}

function toTest(row: OwnTestRow, runs: OwnTestRun[]): OwnTest {
  return { id: row.id, title: row.title, spec: parseJsonSafe<OwnTestSpec>(row.spec_json, null as never), runs, createdAt: row.created_at, updatedAt: row.updated_at };
}

function toSummary(row: OwnTestRow, runs: OwnTestRun[]): OwnTestSummary {
  const running = runs.find((r) => r.phase === "running");
  return {
    id: row.id,
    title: row.title,
    spec: parseJsonSafe<OwnTestSpec>(row.spec_json, null as never),
    running: running ? { runId: running.id, answered: running.answers.filter((steps) => steps.some((step) => step !== null)).length, total: running.items.length, startedAt: running.startedAt } : null,
    results: runs
      .filter((r) => r.phase === "done" && r.correct !== null && r.total !== null)
      .map((r) => ({ runId: r.id, correct: r.correct!, total: r.total!, at: r.submittedAt ?? r.startedAt, repeat: r.repeat }))
      .reverse(),
    updatedAt: row.updated_at,
  };
}

/**
 * Routen unter /api/my-tests (nur Kinder). Beim Lesen werden Durchgänge ohne Abgabe, die älter als 30 Tage sind, entfernt.
 */
export function ownTestRoutes(deps: OwnTestDeps) {
  const { db } = deps;
  const app = new Hono<AppEnv>();
  const requireStudent = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "student") throw new HttpError(403, NOT_STUDENT);
    return user;
  };

  /** Zeile des Kindes samt Durchgängen (alte, nicht abgegebene fallen weg und werden gleich gespeichert) */
  const load = (user: UserRow, id: string): { row: OwnTestRow; runs: OwnTestRun[] } => {
    const row = get<OwnTestRow>(db, "SELECT * FROM own_tests WHERE id = ? AND user_id = ?", id, user.id);
    if (!row) throw new HttpError(404, NOT_FOUND);
    return { row, runs: pruned(row) };
  };
  const pruned = (row: OwnTestRow): OwnTestRun[] => {
    const runs = parseJsonSafe<OwnTestRun[]>(row.runs_json, []);
    const limit = Date.now() - STALE_DAYS * 86_400_000;
    const kept = runs.filter((r) => r.phase === "done" || Date.parse(r.startedAt) >= limit);
    if (kept.length !== runs.length) run(db, "UPDATE own_tests SET runs_json = ? WHERE id = ?", JSON.stringify(kept), row.id);
    return kept;
  };
  const save = (row: OwnTestRow, runs: OwnTestRun[], now = nowIso()): OwnTestRow => {
    const runsJson = JSON.stringify(runs);
    if (runsJson.length > OWN_TEST_MAX_BYTES) throw new HttpError(413, TOO_BIG);
    run(db, "UPDATE own_tests SET runs_json = ?, updated_at = ? WHERE id = ?", runsJson, now, row.id);
    return { ...row, runs_json: runsJson, updated_at: now };
  };
  const newRun = (items: OwnTestItem[], repeat: boolean, now: string): OwnTestRun => ({
    id: newId(), items, answers: items.map(() => []), phase: "running", repeat, startedAt: now, submittedAt: null, correct: null, total: null,
  });

  app.get("/", (c) => {
    const user = requireStudent(c);
    const rows = all<OwnTestRow>(db, "SELECT * FROM own_tests WHERE user_id = ? ORDER BY updated_at DESC, id", user.id);
    return c.json({ tests: rows.map((row) => toSummary(row, pruned(row))) });
  });

  app.get("/:id", (c) => {
    const user = requireStudent(c);
    const { row, runs } = load(user, c.req.param("id"));
    return c.json(toTest(row, runs));
  });

  app.post("/", async (c) => {
    const user = requireStudent(c);
    const body = await readJson(c);
    const name = title(body.title);
    const spec = parseSpec(body.spec);
    const items = parseItems(body.items);
    const count = get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM own_tests WHERE user_id = ?", user.id)!.n;
    if (count >= OWN_TEST_MAX) throw new HttpError(409, TOO_MANY);
    checkBlocks(deps, user, spec, items);
    const now = nowIso();
    const first = newRun(items, false, now);
    const runsJson = JSON.stringify([first]);
    if (runsJson.length > OWN_TEST_MAX_BYTES) throw new HttpError(413, TOO_BIG);
    const row: OwnTestRow = { id: newId(), user_id: user.id, title: name, spec_json: JSON.stringify(spec), runs_json: runsJson, created_at: now, updated_at: now };
    run(db, "INSERT INTO own_tests (id, user_id, title, spec_json, runs_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", row.id, row.user_id, row.title, row.spec_json, row.runs_json, row.created_at, row.updated_at);
    return c.json(toTest(row, [first]));
  });

  app.patch("/:id", async (c) => {
    const user = requireStudent(c);
    const { row, runs } = load(user, c.req.param("id"));
    const body = await readJson(c);
    const name = title(body.title);
    const now = nowIso();
    run(db, "UPDATE own_tests SET title = ?, updated_at = ? WHERE id = ?", name, now, row.id);
    return c.json(toTest({ ...row, title: name, updated_at: now }, runs));
  });

  app.delete("/:id", (c) => {
    const user = requireStudent(c);
    const { row } = load(user, c.req.param("id"));
    run(db, "DELETE FROM own_tests WHERE id = ?", row.id);
    return c.json({ ok: true as const });
  });

  // neuer Durchgang: ein noch laufender wird ersetzt, ältere über OWN_TEST_MAX_RUNS fallen weg
  app.post("/:id/runs", async (c) => {
    const user = requireStudent(c);
    const { row, runs } = load(user, c.req.param("id"));
    const body = await readJson(c);
    const items = parseItems(body.items);
    checkBlocks(deps, user, parseJsonSafe<OwnTestSpec>(row.spec_json, null as never), items);
    const now = nowIso();
    const next = [...runs.filter((r) => r.phase !== "running"), newRun(items, body.repeat === true, now)].slice(-OWN_TEST_MAX_RUNS);
    const saved = save(row, next, now);
    return c.json(toTest(saved, next));
  });

  // Autosave des laufenden Durchgangs
  app.put("/:id/runs/:runId", async (c) => {
    const user = requireStudent(c);
    const { row, runs } = load(user, c.req.param("id"));
    const target = runs.find((r) => r.id === c.req.param("runId"));
    if (!target) throw new HttpError(404, NOT_FOUND);
    if (target.phase === "done") throw new HttpError(409, SUBMITTED);
    const body = await readJson(c);
    target.answers = parseAnswers(body.answers, target.items.length);
    save(row, runs);
    return c.json({ ok: true as const });
  });

  // Abgeben: idempotent, ein zweites Abgeben gibt denselben Stand zurück
  app.post("/:id/runs/:runId/submit", async (c) => {
    const user = requireStudent(c);
    const { row, runs } = load(user, c.req.param("id"));
    const target = runs.find((r) => r.id === c.req.param("runId"));
    if (!target) throw new HttpError(404, NOT_FOUND);
    if (target.phase === "done") return c.json(toTest(row, runs));
    const body = await readJson(c);
    const answers = parseAnswers(body.answers, target.items.length);
    const { correct, total } = body;
    if (!Number.isInteger(correct) || !Number.isInteger(total) || total !== target.items.length || (correct as number) < 0 || (correct as number) > (total as number)) {
      throw new HttpError(400, "Das Ergebnis passt nicht zu den Aufgaben.");
    }
    const now = nowIso();
    Object.assign(target, { answers, phase: "done", submittedAt: now, correct, total });
    const saved = save(row, runs, now);
    return c.json(toTest(saved, runs));
  });

  return app;
}
