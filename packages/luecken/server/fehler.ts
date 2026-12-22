// Admin: Fehler-Auswertung – falsche Eingaben aller Runden, anonym gruppiert nach Übung, Stufe, Schritt, Lücke und
// Eingabe. Ziel: Fehler finden, auf die die App noch keine gezielte Rückmeldung hat („nicht abgefangen“).
//
// Regel „abgefangen“ (je falscher Lücke einer Prüfung):
//  1. neue Protokolle: CheckLog.targeted[i] (Player: Fehler MIT eigener Meldung) – maßgeblich;
//  2. sonst: CheckLog.codes[i] gesetzt (Fehlerart mit code/Stichwort) → abgefangen;
//  3. sonst: die Prüfung wird mit der gespeicherten Aufgabe nachgeholt (checkStep) – Fehler mit Meldung → abgefangen,
//     ohne Meldung → nicht abgefangen (das Kind sah nur „Deine … stimmt noch nicht.“).
// Eine Ausnahme: die Anmerkung „umweg“ (gültige Umformung, aber nicht zielführend) wird mit gezählt, gilt als abgefangen.
// Leere Felder zählen nicht (kein Denkfehler, eigener Hinweis „Noch … Felder leer“). Hinweise (remark) zählen nicht.
//
// Datenhaltung: Tabelle input_errors (Schema 31), beim Speichern einer Runde gefüllt (indexNewResult) und für ältere
// Runden in Portionen aus results.log_json nachgezogen (syncInputErrors, meta „input_errors_upto“),
// gelöscht mit dem Protokoll (purgeOldLogs, Löschen des Kontos über ON DELETE CASCADE). Die Ausgabe enthält keine
// Konten, Namen, Klassen, Pseudonyme oder Runden-IDs – nur Anzahlen, Zeitraum und eine Beispielaufgabe je Gruppe.

import { Hono, type Context } from "hono";
import crypto from "node:crypto";
import type { GapInput, GapVerdict, Level, Task } from "../src/content/types.ts";
import type { InputErrorFilter, InputErrorGroup, InputErrorList } from "../src/shared/fehler.ts";
import type { LueckenLog as TaskLog } from "../src/shared/logs.ts";
// über die App: ihre check.ts meldet die Prüfung der Fach-Bausteine an
import { checkStep, collectGaps, emptyInput, formatNumber, parseNumber, type AnyGap } from "@app/src/content/check.ts";
import { mistakeCode } from "@app/src/content/progress.ts";
import { comboKey, parseComboKey } from "../src/content/methods.ts";
import { bookGradeOf } from "@schule/kern/src/shared/grades.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, getMeta, setMeta, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { inputText } from "@app/server/mcp/tasktext.ts";
import { isAdmin } from "@schule/kern/server/sessions.ts";
import { legacyCode } from "./legacy-codes.ts";
import { parseLog, readLog } from "./log-compat.ts";

const BATCH = 50;
const MAX_KEY = 300;
export const ERROR_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

// ---------------------------------------------------------------------------
// Eingaben normalisieren

const textKinds = new Set(["number", "term", "equation", "interval"]);

/** Schlüssel einer Eingabe (Gruppierung). null = leer (zählt nicht). */
export function inputKey(input: GapInput | undefined | null): string | null {
  if (!input || typeof input !== "object" || typeof (input as { kind?: unknown }).kind !== "string") return null;
  if (input.kind === "number") {
    const text = String(input.text ?? "").trim();
    if (!text) return null;
    const value = parseNumber(text);
    return ("n:" + (value === null ? text.replace(/\s+/g, "") : formatNumber(value))).slice(0, MAX_KEY);
  }
  if (input.kind === "term" || input.kind === "equation" || input.kind === "interval") {
    const text = String(input.text ?? "").replace(/\s+/g, "").replace(/\*/g, "·").replace(/−/g, "-");
    return text ? `${input.kind[0]}:${text}`.slice(0, MAX_KEY) : null;
  }
  const values = Object.entries(input).filter(([key]) => key !== "kind").map(([, value]) => value);
  const empty = values.every((value) => value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0));
  if (empty) return null;
  return JSON.stringify(input).slice(0, MAX_KEY);
}

const isLevel = (value: unknown): value is Level => value === 1 || value === 2 || value === 3;

/** Prüfung nachholen (ältere Aufgaben können sich nicht mehr prüfen lassen → null) */
function replay(step: Task["steps"][number], inputs: readonly GapInput[]): GapVerdict[] | null {
  try { return checkStep(step, inputs); } catch { return null; }
}

// ---------------------------------------------------------------------------
// Nachziehen

interface EventRow {
  task_idx: number; step_idx: number; check_idx: number; gap_idx: number;
  block_id: string; level: Level; at: string; input_key: string; code: string | null; caught: 0 | 1;
  /** angezeigte Fassung der Rechenverfahren (Task.verfahren, z. B. "sub=ae"); '' = ohne Fassung/alte Runde */
  variant: string;
}

/** falsche Eingaben eines Protokolls (exportiert für Tests) */
export function eventsOf(log: unknown, createdAt: string): EventRow[] {
  if (!Array.isArray(log)) return [];
  const out: EventRow[] = [];
  ((readLog(log) ?? []) as unknown as TaskLog[]).forEach((entry, taskIdx) => {
    if (!entry || typeof entry !== "object" || entry.twin) return;
    const task = entry.task;
    if (!task || typeof task.blockId !== "string" || !Array.isArray(task.steps) || !isLevel(task.level)) return;
    // nur gültige Kennungen (Protokoll stammt vom Gerät): sonst wäre variant ein Freitextkanal
    const variant = typeof task.verfahren === "string" ? comboKey(parseComboKey(task.verfahren)) : "";
    (Array.isArray(entry.steps) ? entry.steps : []).forEach((stepLog, stepIdx) => {
      const step = task.steps[stepIdx];
      if (!step || !stepLog || !Array.isArray(stepLog.checks)) return;
      stepLog.checks.forEach((check, checkIdx) => {
        if (!check || !Array.isArray(check.status) || !Array.isArray(check.inputs) || !(check.status.includes("error") || (Array.isArray(check.codes) && check.codes.includes(DETOUR_CODE)))) return;
        let verdicts: GapVerdict[] | null | undefined;
        const verdictAt = (gi: number) => {
          if (verdicts === undefined) verdicts = replay(step, check.inputs);
          return verdicts?.[gi];
        };
        check.status.forEach((status, gapIdx) => {
          // Hinweis „Richtig umgeformt, aber nicht zielführend“ (Anmerkung, kein Fehler) – nur gezählt, damit man sieht, wie oft das passiert
          const detour = status === "remark" && Array.isArray(check.codes) && check.codes[gapIdx] === DETOUR_CODE;
          if (status !== "error" && !detour) return;
          const key = inputKey(check.inputs[gapIdx]);
          if (!key) return;
          const stored = Array.isArray(check.codes) ? check.codes[gapIdx] : undefined;
          let code: string | null = typeof stored === "string" && stored ? stored.slice(0, 60) : null;
          let caught: boolean;
          const flag = Array.isArray(check.targeted) ? check.targeted[gapIdx] : undefined;
          if (detour) caught = true;
          else if (typeof flag === "boolean") caught = flag;
          else if (code) caught = true;
          else {
            const verdict = verdictAt(gapIdx);
            caught = verdict?.status === "error" && !!verdict.message;
          }
          // ältere Protokolle ohne codes: Fehlerart aus der nachgeholten Prüfung
          if (!code && !Array.isArray(check.codes)) {
            const verdict = verdictAt(gapIdx);
            if (verdict && verdict.status === "error") code = mistakeCode(verdict);
          }
          // alte Protokolle: Fehlerart ohne Kennung (nur Stichwort) → Kennung der Übung (server/legacy-codes.ts)
          if (code) code = legacyCode([task.blockId], code);
          out.push({
            task_idx: taskIdx, step_idx: stepIdx, check_idx: checkIdx, gap_idx: gapIdx, block_id: task.blockId.slice(0, 100), level: task.level,
            at: typeof check.at === "string" && check.at ? check.at : createdAt, input_key: key, code, caught: caught ? 1 : 0, variant,
          });
        });
      });
    });
  });
  return out;
}

/** Fehlerart der bestärkenden Anmerkung „Richtig umgeformt – aber nicht zielführend“ (check.ts, MathContent.detour) */
const DETOUR_CODE = "umweg";

const INSERT_SQL = `INSERT INTO input_errors (result_id, task_idx, step_idx, check_idx, gap_idx, block_id, level, at, input_key, code, caught, variant)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function insertEvents(db: Db, resultId: number, log: unknown, createdAt: string): void {
  const insert = db.prepare(INSERT_SQL);
  for (const e of eventsOf(log, createdAt)) {
    insert.run(resultId, e.task_idx, e.step_idx, e.check_idx, e.gap_idx, e.block_id, e.level, e.at, e.input_key, e.code ?? "", e.caught, e.variant);
  }
}

/**
 * Gleich beim Speichern einer Runde auswerten (das Protokoll ist schon gelesen) – nur, wenn alle älteren Runden schon
 * ausgewertet sind; sonst holt syncInputErrors sie der Reihe nach. Fehler hier dürfen das Speichern nie stören.
 */
export function indexNewResult(db: Db, resultId: number, log: unknown, createdAt: string): void {
  try {
    const upto = Number(getMeta(db, "input_errors_upto") ?? "0") || 0;
    const before = get<{ id: number | null }>(db, "SELECT MAX(id) AS id FROM results WHERE id < ?", resultId)?.id ?? 0;
    if (before > upto) return;
    transaction(db, () => {
      insertEvents(db, resultId, log, createdAt);
      setMeta(db, "input_errors_upto", String(resultId));
    });
  } catch (error) {
    console.error("[fehler] Runde nicht ausgewertet:", error);
  }
}

/**
 * Tabelle input_errors nachziehen (ältere Runden, z. B. nach dem Update auf Schema 31), höchstens `budgetMs` lang.
 * Gibt true zurück, wenn noch Runden fehlen. Gelöschte Protokolle entfernt purgeOldLogs, gelöschte Konten ON DELETE CASCADE.
 */
export function syncInputErrors(db: Db, budgetMs = 2500): boolean {
  const started = Date.now();
  let from = Number(getMeta(db, "input_errors_upto") ?? "0") || 0;
  const max = get<{ id: number | null }>(db, "SELECT MAX(id) AS id FROM results")?.id ?? 0;
  while (from < max) {
    // nur Runden mit mindestens einer falschen Lücke lesen
    const rows = all<{ id: number; created_at: string; log_json: string | null }>(
      db,
      `SELECT id, created_at, CASE WHEN instr(log_json, '"error"') > 0 THEN log_json END AS log_json
       FROM results WHERE id > ? AND id <= ? AND log_json IS NOT NULL ORDER BY id LIMIT ?`,
      from, max, BATCH,
    );
    const last = rows.length ? rows[rows.length - 1].id : max;
    transaction(db, () => {
      for (const row of rows) {
        if (!row.log_json) continue;
        let log: unknown;
        try { log = JSON.parse(row.log_json); } catch { continue; }
        insertEvents(db, row.id, log, row.created_at);
      }
      setMeta(db, "input_errors_upto", String(last));
    });
    from = last;
    if (Date.now() - started > budgetMs) break;
  }
  return from < max;
}

// ---------------------------------------------------------------------------
// Abfrage

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const startIso = (day: string) => new Date(day + "T00:00:00").toISOString();
const nextDay = (day: string) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const fold = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** Filter aus Query-Parametern (API) bzw. MCP-Argumenten prüfen */
export function parseFilter(raw: Record<string, unknown>): InputErrorFilter {
  const filter: InputErrorFilter = {};
  const str = (key: string) => { const v = raw[key]; return typeof v === "string" && v.trim() ? v.trim() : undefined; };
  const int = (key: string) => { const v = raw[key]; const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isInteger(n) ? n : undefined; };
  const grade = int("grade");
  if (grade !== undefined) { if (grade < 5 || grade > 13) throw new HttpError(400, "Den Jahrgang gibt es nicht."); filter.grade = grade; }
  const chapter = str("chapter"); if (chapter) filter.chapter = chapter.slice(0, 20);
  const blockId = str("blockId"); if (blockId) filter.blockId = blockId.slice(0, 100);
  const q = str("q"); if (q) filter.q = q.slice(0, 100);
  const level = int("level");
  if (level !== undefined) { if (!isLevel(level)) throw new HttpError(400, "Die Stufe ist 1, 2 oder 3."); filter.level = level; }
  for (const key of ["from", "to"] as const) {
    const v = str(key);
    if (v) { if (!DATE.test(v)) throw new HttpError(400, "Datum bitte als JJJJ-MM-TT."); filter[key] = v; }
  }
  const code = str("code"); if (code) filter.code = code.slice(0, 60);
  const uncaught = raw.uncaught;
  if (uncaught === true || uncaught === "1" || uncaught === "true") filter.uncaught = true;
  const minCount = int("minCount"); if (minCount !== undefined && minCount > 1) filter.minCount = Math.min(minCount, 100000);
  const page = int("page"); if (page !== undefined && page > 1) filter.page = page;
  const pageSize = int("pageSize"); if (pageSize !== undefined && pageSize > 0) filter.pageSize = Math.min(pageSize, MAX_PAGE_SIZE);
  return filter;
}

interface GroupRow {
  block_id: string; level: Level; step_idx: number; gap_idx: number; input_key: string; code: string; caught: 0 | 1; variant: string;
  n: number; first_at: string; last_at: string; ex: number;
}

/** Beispiel einer Gruppe: Aufgabe, Prüfung und nachgeholte Rückmeldung */
export interface Example { task: Task; inputs: GapInput[]; status: GapVerdict["status"][]; verdict: GapVerdict | undefined; gap: AnyGap | undefined }

export function loadExample(db: Db, rowid: number, cache: Map<number, TaskLog[] | null>): Example | null {
  const ref = get<{ result_id: number; task_idx: number; step_idx: number; check_idx: number; gap_idx: number }>(db, "SELECT result_id, task_idx, step_idx, check_idx, gap_idx FROM input_errors WHERE rowid = ?", rowid);
  if (!ref) return null;
  let log = cache.get(ref.result_id);
  if (log === undefined) {
    const row = get<{ log_json: string | null }>(db, "SELECT log_json FROM results WHERE id = ?", ref.result_id);
    log = parseLog(row?.log_json) as unknown as TaskLog[] | null;
    cache.set(ref.result_id, log);
  }
  const entry = log?.[ref.task_idx];
  const step = entry?.task?.steps?.[ref.step_idx];
  const check = entry?.steps?.[ref.step_idx]?.checks?.[ref.check_idx];
  if (!entry || !step || !check) return null;
  let gaps: AnyGap[] = [];
  try { gaps = collectGaps(step); } catch { /* ältere Aufgabe */ }
  // Freitext, der sich nicht als Zahl/Term darstellen lässt (z. B. Wörter), nicht ausgeben
  const inputs = check.inputs.map((input, index) => {
    if (!input || !textKinds.has(input.kind) || input.kind === "number") return input;
    const text = (input as { text?: string }).text ?? "";
    return text.trim() && inputText(gaps[index], input) === null ? (gaps[index] ? emptyInput(gaps[index]) : { ...input, text: "" }) as GapInput : input;
  });
  const verdict = replay(step, check.inputs)?.[ref.gap_idx];
  // nur die Aufgabe und die eine Prüfung – keine Zeiten, keine weiteren Versuche
  return { task: { blockId: entry.task.blockId, level: entry.task.level, key: "", ...(entry.task.intro ? { intro: entry.task.intro } : {}), steps: entry.task.steps } as Task, inputs, status: check.status, verdict, gap: gaps[ref.gap_idx] };
}

/** Filter → SQL (Übung/Jahrgang/Kapitel/Suche, Stufe, Zeitraum; Fehlerart und „nicht abgefangen“ filtert listInputErrors) */
function whereOf(filter: InputErrorFilter, catalog: BlockCatalog): { sql: string; params: (string | number)[] } {
  const parts: string[] = [];
  const params: (string | number)[] = [];
  if (filter.blockId) { parts.push("block_id = ?"); params.push(filter.blockId); }
  if (filter.grade !== undefined || filter.chapter || filter.q) {
    const grade = bookGradeOf(filter.grade ?? null);
    const q = filter.q ? fold(filter.q) : null;
    const ids = [...catalog.values()]
      .filter((b) => (grade === null || b.grade === grade) && (!filter.chapter || b.chapter === filter.chapter) && (!q || fold(b.title).includes(q) || b.id.toLowerCase().includes(q)))
      .map((b) => b.id);
    parts.push("block_id IN (SELECT value FROM json_each(?))");
    params.push(JSON.stringify(ids));
  }
  if (filter.level) { parts.push("level = ?"); params.push(filter.level); }
  if (filter.from) { parts.push("at >= ?"); params.push(startIso(filter.from)); }
  if (filter.to) { parts.push("at < ?"); params.push(startIso(nextDay(filter.to))); }
  return { sql: parts.length ? "WHERE " + parts.join(" AND ") : "", params };
}

/** Fehler-Auswertung (nach syncInputErrors). Anonym: keine Konten, Klassen, Pseudonyme oder Runden-IDs. */
export function listInputErrors(db: Db, catalog: BlockCatalog, filter: InputErrorFilter, budgetMs?: number): InputErrorList {
  const pending = syncInputErrors(db, budgetMs);
  const pageSize = filter.pageSize ?? ERROR_PAGE_SIZE;
  const page = filter.page ?? 1;
  const where = whereOf(filter, catalog);
  // EINE Abfrage über den deckenden Index; Fehlerart, „nicht abgefangen“, Mindestzahl, Summen und Seiten in JS
  const all_ = all<GroupRow>(
    db,
    `SELECT block_id, level, step_idx, gap_idx, input_key, code, caught, variant, COUNT(*) AS n, MIN(at) AS first_at, MAX(at) AS last_at, MAX(rowid) AS ex
     FROM input_errors ${where.sql} GROUP BY block_id, level, step_idx, gap_idx, input_key, code, caught, variant`,
    ...where.params,
  );
  let events = 0, uncaughtEvents = 0;
  const codeCounts = new Map<string, number>();
  const matching: GroupRow[] = [];
  for (const row of all_) {
    // block_id stammt aus dem Protokoll vom Gerät: nur Übungen aus dem Katalog zählen (sonst wäre die ID/der Titel ein Freitextkanal)
    if (!catalog.has(row.block_id)) continue;
    if (!filter.code || row.code === filter.code) { events += row.n; if (!row.caught) uncaughtEvents += row.n; }
    if (filter.uncaught && row.caught) continue;
    if (row.code) codeCounts.set(row.code, (codeCounts.get(row.code) ?? 0) + row.n);
    if (filter.code && row.code !== filter.code) continue;
    if (filter.minCount && row.n < filter.minCount) continue;
    matching.push(row);
  }
  matching.sort((a, b) => b.n - a.n || (a.last_at < b.last_at ? 1 : a.last_at > b.last_at ? -1 : 0) || b.ex - a.ex);
  const rows = matching.slice((page - 1) * pageSize, page * pageSize);
  const codes = [...codeCounts].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code)).slice(0, 40);
  const total = matching.length;
  const cache = new Map<number, TaskLog[] | null>();
  const groups: InputErrorGroup[] = rows.map((row) => {
    const block = catalog.get(row.block_id);
    const example = loadExample(db, row.ex, cache);
    const verdict = example?.verdict;
    const text = example ? inputText(example.gap, example.inputs[row.gap_idx]) : null;
    const message = verdict && verdict.status === "error" && verdict.message
      ? verdict.message
      : row.caught && row.code ? `Fehlerart „${row.code}“` : text ? `Deine ${text} stimmt noch nicht.` : "Das stimmt noch nicht.";
    return {
      id: crypto.createHash("sha1").update([row.block_id, row.level, row.step_idx, row.gap_idx, row.input_key, row.code, row.caught, ...(row.variant ? [row.variant] : [])].join("\u0000")).digest("hex").slice(0, 16),
      blockId: row.block_id,
      blockTitle: block?.title ?? "",
      grade: block?.grade ?? 0,
      chapter: block?.chapter ?? "",
      level: row.level,
      step: row.step_idx,
      steps: example?.task.steps.length ?? row.step_idx + 1,
      gap: row.gap_idx,
      count: row.n,
      firstAt: row.first_at,
      lastAt: row.last_at,
      caught: row.caught === 1,
      code: row.code || null,
      ...(row.variant ? { variant: row.variant } : {}),
      tag: verdict && verdict.status === "error" && typeof verdict.tag === "string" ? verdict.tag : null,
      message,
      inputText: text,
      example: example ? { task: example.task, inputs: example.inputs, status: example.status } : null,
    };
  });
  return { groups, total, page, pageSize, events, uncaughtEvents, codes, ...(pending ? { pending: true } : {}) };
}

// ---------------------------------------------------------------------------
// Route (nur Admins; andere Lehrkräfte und Kinder: 403)

export function requireErrorAdmin(user: UserRow | null | undefined, config: Config): UserRow {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Die Fehler-Auswertung gibt es nur für Admins.");
  return user;
}

export function errorRoutes({ db, config, catalog }: { db: Db; config: Config; catalog: BlockCatalog }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c: Context<AppEnv>) => {
    requireErrorAdmin(c.get("user"), config);
    return c.json(listInputErrors(db, catalog, parseFilter(c.req.query())));
  });
  return app;
}
