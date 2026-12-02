// Prüfung der Aufgaben, gemeinsam für alle Apps (Textform der Beispielaufgabe: @app/server/review.app.ts).
// Admin: Prüfung der Aufgaben (Verwaltung → „Prüfung“). Einheit = Übung × Stufe; je Einheit drei Aspekte
// (Aufgabe & Darstellung · Lösung & Prüfung · Tipps & Rückmeldungen), jeder „ok“ oder „Problem“ mit Notiz.
//
// Fingerabdruck (geändert seit Prüfung): SHA-256 über die vollständig erzeugten Aufgaben der ersten
// REVIEW_FINGERPRINT_SAMPLES Beispiel-Seeds (src/shared/review.ts) – als JSON, also MIT Lösungsweg (worked, explanation),
// Tipps (hint, hintShow) und Rückmeldungen (mistakes mit why/rule/next …), die taskKey bewusst auslässt. Ändert sich am
// Generator etwas, das Kinder sehen können, ändert sich der Fingerabdruck. Nicht erfasst: allgemeine Meldungen der Prüfung
// (src/content/check.ts) und die Darstellung im Browser (CSS, Komponenten). Fingerabdrücke werden je Prozess zwischen-
// gespeichert (die Inhalte ändern sich nur mit einem Deploy) und für geprüfte Einheiten beim Start im Hintergrund berechnet.
//
// Sichtbarkeit: alles hier nur für Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ (server/rights.ts); 403 für
// alle anderen Lehrkräfte und Kinder. Wer den Haken gesetzt hat, sehen Admins mit Namen; Prüfende ohne Admin-Rolle sehen
// nur „du“ bzw. „andere Lehrkraft“ (datensparsam). Wird das Recht entzogen, bleiben die gesetzten Haken gültig. Lehrkräfte bekommen unter
// GET /api/reviews/badges nur, welche Stufen einer Übung vollständig geprüft (und nicht geändert) sind – ohne Notizen.

import { Hono, type Context } from "hono";
import crypto from "node:crypto";
import type { Level, Task } from "@app/src/content/types.ts";
import {
  REVIEW_ASPECTS, REVIEW_ASPECT_LABEL, REVIEW_FINGERPRINT_SAMPLES, REVIEW_STATES, reviewSeed,
  type ReviewAspect, type ReviewAspectInfo, type ReviewBadges, type ReviewCounts, type ReviewFilter, type ReviewMark,
  type ReviewOverview, type ReviewState, type ReviewUnit, type ReviewUnitRow,
} from "../src/shared/review.ts";
import { bookGradeOf } from "../src/shared/grades.ts";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog, CatalogBlock, TaskFactory } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import { all, get, newId, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { isDraftEntry } from "./entwurf.ts";
import type { Pruefstand } from "../src/shared/entwurf.ts";
import { reviewSampleText as appSampleText } from "@app/server/review.app.ts";
import { cleanText, length, NOTE_MAX } from "./reports-basis.ts";
import { hasRight } from "@app/server/rights.ts";
import { isAdmin } from "@app/server/sessions.ts";

export const REVIEW_PAGE_SIZE = 50;
/** Version des Fingerabdruck-Verfahrens (bei einer Änderung hier gelten alle Prüfungen als geändert) */
const FP_VERSION = "1";

const isLevel = (value: unknown): value is Level => value === 1 || value === 2 || value === 3;
const isAspect = (value: unknown): value is ReviewAspect => REVIEW_ASPECTS.includes(value as ReviewAspect);
const fold = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

// ---------------------------------------------------------------------------
// Fingerabdruck und Textform

/** Aufgabe ohne internen Kontext (nur Varianz-Tests) – alles andere zählt */
const visibleTask = (task: Task | null) => {
  if (!task) return null;
  const { context: _context, ...rest } = task;
  return rest;
};

/** Textform einer Aufgabe zum Vergleichen (Vorher/Nachher); die App liefert sie (@app/server/review.app.ts) */
export function reviewSampleText(task: Task | null): string {
  if (!task) return "(keine Aufgabe für diesen Seed)";
  try {
    const text = appSampleText(task);
    if (text !== null) return text;
  } catch { /* Rohform */ }
  return ["Aufgabe (Rohform):", JSON.stringify(visibleTask(task), null, 1)].join("\n");
}

export interface Fingerprinter {
  /** Fingerabdruck einer Einheit (null = keine Generatoren auf diesem Server) */
  of(blockId: string, level: Level): string | null;
  /** Textform der ersten Beispielaufgabe */
  sample(blockId: string, level: Level): string | null;
  /** Aufgabe zu Beispiel `index` */
  task(blockId: string, level: Level, index: number): Task | null;
  /** schon berechnet? (für das Nachziehen im Hintergrund) */
  has(blockId: string, level: Level): boolean;
}

export function createFingerprinter(makeTask: TaskFactory | undefined): Fingerprinter {
  const prints = new Map<string, string | null>();
  const samples = new Map<string, string>();
  const make = (blockId: string, level: Level, index: number): Task | null => {
    if (!makeTask) return null;
    try { return makeTask(blockId, level, reviewSeed(index)); } catch { return null; }
  };
  return {
    of(blockId, level) {
      const key = `${blockId}:${level}`;
      if (prints.has(key)) return prints.get(key)!;
      let value: string | null = null;
      if (makeTask) {
        const tasks = Array.from({ length: REVIEW_FINGERPRINT_SAMPLES }, (_, i) => visibleTask(make(blockId, level, i)));
        value = crypto.createHash("sha256").update(FP_VERSION + JSON.stringify(tasks)).digest("hex").slice(0, 24);
      }
      prints.set(key, value);
      return value;
    },
    sample(blockId, level) {
      if (!makeTask) return null;
      const key = `${blockId}:${level}`;
      if (!samples.has(key)) samples.set(key, reviewSampleText(make(blockId, level, 0)));
      return samples.get(key)!;
    },
    task: make,
    has: (blockId, level) => prints.has(`${blockId}:${level}`),
  };
}

// ---------------------------------------------------------------------------
// Lesen

interface ReviewRow {
  block_id: string; level: number; aspect: ReviewAspect; status: ReviewMark; note: string | null; report_id: string | null;
  reviewer_id: string | null; fingerprint: string; created_at: string; updated_at: string; reviewer_name?: string | null;
}

type Marks = ReviewUnitRow["marks"];

/** Stand aus den drei Aspekten: geändert vor Problem vor geprüft vor teilweise */
export function stateOf(marks: Marks): ReviewState {
  const list = REVIEW_ASPECTS.map((aspect) => marks[aspect]);
  if (list.every((mark) => !mark)) return "ungeprueft";
  if (list.some((mark) => mark?.stale)) return "geaendert";
  if (list.some((mark) => mark?.status === "problem")) return "problem";
  if (list.every((mark) => mark?.status === "ok")) return "geprueft";
  return "teilweise";
}

const emptyMarks = (): Marks => ({ task: null, solution: null, hints: null });
const emptyCounts = (): ReviewCounts => ({ ungeprueft: 0, teilweise: 0, geprueft: 0, problem: 0, geaendert: 0, total: 0 });

export interface ReviewDeps { db: Db; catalog: BlockCatalog; prints: Fingerprinter }

/** alle Prüfungen, gruppiert nach Einheit, mit „geändert“ */
function loadMarks({ db, catalog, prints }: ReviewDeps): Map<string, { marks: Marks; updatedAt: string }> {
  const out = new Map<string, { marks: Marks; updatedAt: string }>();
  for (const row of all<ReviewRow>(db, "SELECT * FROM task_reviews")) {
    if (!isLevel(row.level) || !catalog.get(row.block_id)) continue;
    const key = `${row.block_id}:${row.level}`;
    const entry = out.get(key) ?? { marks: emptyMarks(), updatedAt: row.updated_at };
    const current = prints.of(row.block_id, row.level);
    entry.marks[row.aspect] = { status: row.status, stale: current !== null && current !== row.fingerprint };
    if (row.updated_at > entry.updatedAt) entry.updatedAt = row.updated_at;
    out.set(key, entry);
  }
  return out;
}

/** prüfbar: übbar oder Entwurf (Prüfende müssen Entwürfe sehen, bevor sie veröffentlicht werden) */
const reviewable = (block: CatalogBlock | undefined): block is CatalogBlock => Boolean(block && (block.ready || isDraftEntry(block)));

/** prüfbare Einheiten (übbare Übungen und Entwürfe) in Buchreihenfolge */
export function units(catalog: BlockCatalog): { block: CatalogBlock; level: Level }[] {
  return [...catalog.values()].filter(reviewable).sort((a, b) => a.order - b.order).flatMap((block) => block.levels.map((level) => ({ block, level })));
}

/**
 * Jahrgang des Filters im Katalog: Mathe und Physik haben einen gemeinsamen Katalog 12/13 (Bücher bis 12, 13 heißt dort 12),
 * Informatik eigene Bücher für 12 (Q1) und 13 (Q2). 13 wird also nur dann zu 12, wenn es keine Übung mit Jahrgang 13 gibt.
 */
function catalogGrade(catalog: BlockCatalog, wanted: number | undefined): number | undefined {
  if (wanted !== 13) return wanted;
  for (const block of catalog.values()) if (block.grade === 13) return 13;
  return bookGradeOf(wanted) ?? wanted;
}

export function parseReviewFilter(raw: Record<string, unknown>): ReviewFilter {
  const filter: ReviewFilter = {};
  const str = (key: string) => { const v = raw[key]; return typeof v === "string" && v.trim() ? v.trim() : undefined; };
  const int = (key: string) => { const v = raw[key]; const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isInteger(n) ? n : undefined; };
  const grade = int("grade");
  if (grade !== undefined) { if (grade < 5 || grade > 13) throw new HttpError(400, "Den Jahrgang gibt es nicht."); filter.grade = grade; }
  const chapter = str("chapter"); if (chapter) filter.chapter = chapter.slice(0, 20);
  const state = str("state");
  if (state) { if (!REVIEW_STATES.includes(state as ReviewState)) throw new HttpError(400, "Diesen Stand gibt es nicht."); filter.state = state as ReviewState; }
  const q = str("q"); if (q) filter.q = q.slice(0, 100);
  const page = int("page"); if (page !== undefined && page > 1) filter.page = page;
  return filter;
}

export function reviewOverview(deps: ReviewDeps, filterRaw: ReviewFilter, pageSize = REVIEW_PAGE_SIZE): ReviewOverview {
  const filter = { ...filterRaw, grade: catalogGrade(deps.catalog, filterRaw.grade) };
  const marks = loadMarks(deps);
  const gradeCounts = new Map<number, ReviewCounts>();
  const chapterCounts = new Map<string, { title: string; counts: ReviewCounts }>();
  const q = filter.q ? fold(filter.q) : null;
  const matching: ReviewUnitRow[] = [];
  for (const { block, level } of units(deps.catalog)) {
    const entry = marks.get(`${block.id}:${level}`);
    const unitMarks = entry?.marks ?? emptyMarks();
    const state = stateOf(unitMarks);
    const g = gradeCounts.get(block.grade) ?? emptyCounts();
    g[state]++; g.total++;
    gradeCounts.set(block.grade, g);
    if (filter.grade !== undefined && block.grade !== filter.grade) continue;
    if (filter.grade !== undefined) {
      const c = chapterCounts.get(block.chapter) ?? { title: block.chapterTitle, counts: emptyCounts() };
      c.counts[state]++; c.counts.total++;
      chapterCounts.set(block.chapter, c);
    }
    if (filter.chapter && block.chapter !== filter.chapter) continue;
    if (q && !fold(block.title).includes(q) && !block.id.toLowerCase().includes(q)) continue;
    if (filter.state && state !== filter.state) continue;
    matching.push({
      blockId: block.id, title: block.title, grade: block.grade, chapter: block.chapter, section: block.section, level, levels: block.levels,
      state, marks: unitMarks, updatedAt: entry?.updatedAt ?? null,
    });
  }
  const page = filter.page ?? 1;
  return {
    grades: [...gradeCounts].sort((a, b) => a[0] - b[0]).map(([grade, counts]) => ({ grade, counts })),
    chapters: [...chapterCounts].map(([chapter, item]) => ({ chapter, title: item.title, counts: item.counts })),
    units: matching.slice((page - 1) * pageSize, page * pageSize),
    total: matching.length,
    page,
    pageSize,
  };
}

/** nächste Einheit (Buchreihenfolge) nach der angegebenen, die noch Arbeit braucht (ungeprüft, teilweise, geändert) */
export function nextOpenUnit(deps: ReviewDeps, after: { blockId: string; level: Level } | null, filter: Pick<ReviewFilter, "grade" | "chapter"> = {}): { blockId: string; level: Level } | null {
  const marks = loadMarks(deps);
  const grade = catalogGrade(deps.catalog, filter.grade);
  const list = units(deps.catalog).filter(({ block }) => (grade === undefined || block.grade === grade) && (!filter.chapter || block.chapter === filter.chapter));
  const start = after ? list.findIndex(({ block, level }) => block.id === after.blockId && level === after.level) + 1 : 0;
  const open = (item: { block: CatalogBlock; level: Level }) => {
    const state = stateOf(marks.get(`${item.block.id}:${item.level}`)?.marks ?? emptyMarks());
    return state === "ungeprueft" || state === "teilweise" || state === "geaendert";
  };
  const found = list.slice(start).find(open) ?? list.slice(0, Math.max(0, start - 1)).find(open);
  return found ? { blockId: found.block.id, level: found.level } : null;
}

function requireUnit(catalog: BlockCatalog, blockId: string, level: unknown): { block: CatalogBlock; level: Level } {
  const block = catalog.get(blockId);
  if (!reviewable(block)) throw new HttpError(404, "Diese Übung gibt es nicht (oder sie hat noch keine Aufgaben).");
  const n = typeof level === "string" ? Number(level) : level;
  if (!isLevel(n) || !block.levels.includes(n)) throw new HttpError(404, `Stufe ${String(level)} gibt es bei dieser Übung nicht.`);
  return { block, level: n };
}

/** Wer schaut? Admins sehen Namen; sonst nur „du“ und „andere Lehrkraft“. Ohne Angabe (interner Aufruf): Namen. */
export interface ReviewViewer { id: string; admin: boolean }
const OTHER_REVIEWER = "andere Lehrkraft";
const nameFor = (viewer: ReviewViewer | undefined, reviewerId: string | null, name: string | null): string | null => {
  if (!viewer || viewer.admin) return name;
  if (!reviewerId) return null;
  return reviewerId === viewer.id ? "du" : OTHER_REVIEWER;
};

export function reviewUnit(deps: ReviewDeps, blockId: string, levelRaw: unknown, viewer?: ReviewViewer): ReviewUnit {
  const { db, catalog, prints } = deps;
  const { block, level } = requireUnit(catalog, blockId, levelRaw);
  const rows = all<ReviewRow>(db, "SELECT r.*, u.name AS reviewer_name FROM task_reviews r LEFT JOIN users u ON u.id = r.reviewer_id WHERE r.block_id = ? AND r.level = ?", block.id, level);
  const current = prints.of(block.id, level);
  const aspects: ReviewAspectInfo[] = REVIEW_ASPECTS.flatMap((aspect) => {
    const row = rows.find((item) => item.aspect === aspect);
    return row ? [{ aspect, status: row.status, note: row.note, stale: current !== null && current !== row.fingerprint, reviewerName: nameFor(viewer, row.reviewer_id, row.reviewer_name ?? null), updatedAt: row.updated_at, reportId: row.report_id }] : [];
  });
  const marks = emptyMarks();
  for (const item of aspects) marks[item.aspect] = { status: item.status, stale: item.stale };
  // Vorher/Nachher: älteste geänderte Prüfung mit gespeicherter Textform
  let change: ReviewUnit["change"] = null;
  const stale = rows.filter((row) => current !== null && row.fingerprint !== current).sort((a, b) => (a.updated_at < b.updated_at ? -1 : 1));
  for (const row of stale) {
    const before = get<{ sample_text: string }>(db, "SELECT sample_text FROM task_review_samples WHERE block_id = ? AND level = ? AND fingerprint = ?", block.id, level, row.fingerprint)?.sample_text;
    const after = prints.sample(block.id, level);
    if (before && after) { change = { before, after, reviewedAt: row.updated_at }; break; }
  }
  const all_ = loadMarks(deps);
  const log = all<{ aspect: ReviewAspect; status: ReviewMark | "cleared"; note: string | null; reviewer_id: string | null; reviewer_name: string | null; at: string }>(
    db, "SELECT l.aspect, l.status, l.note, l.reviewer_id, u.name AS reviewer_name, l.at FROM task_review_log l LEFT JOIN users u ON u.id = l.reviewer_id WHERE l.block_id = ? AND l.level = ? ORDER BY l.id DESC LIMIT 20", block.id, level,
  ).map((row) => ({ aspect: row.aspect, status: row.status, note: row.note, reviewerName: nameFor(viewer, row.reviewer_id, row.reviewer_name), at: row.at }));
  return {
    blockId: block.id,
    title: block.title,
    description: block.description ?? "",
    grade: block.grade,
    chapter: block.chapter,
    chapterTitle: block.chapterTitle,
    section: block.section,
    level,
    levels: block.levels,
    levelText: block.levelTexts?.[level] ?? null,
    state: stateOf(marks),
    aspects,
    otherLevels: block.levels.map((item) => ({ level: item, state: stateOf(all_.get(`${block.id}:${item}`)?.marks ?? emptyMarks()) })),
    change,
    log,
  };
}

/** Prüfstand je Gruppe von Übungen (z. B. alle Übungen eines Kapitels): Stufen insgesamt, geprüft, Probleme, seit der Prüfung geändert */
export function pruefstaende(deps: ReviewDeps, groups: readonly ReadonlySet<string>[]): Pruefstand[] {
  const marks = loadMarks(deps);
  const list = units(deps.catalog);
  return groups.map((group) => {
    const stand: Pruefstand = { total: 0, geprueft: 0, problem: 0, geaendert: 0 };
    for (const { block, level } of list) {
      if (!group.has(block.id)) continue;
      const state = stateOf(marks.get(`${block.id}:${level}`)?.marks ?? emptyMarks());
      stand.total++;
      if (state === "geprueft") stand.geprueft++;
      else if (state === "problem") stand.problem++;
      else if (state === "geaendert") stand.geaendert++;
    }
    return stand;
  });
}

/** Lehrkräfte: geprüfte Stufen je Übung (alle drei Aspekte ok, nichts geändert) */
export function reviewBadges(deps: ReviewDeps): ReviewBadges {
  const blocks: Record<string, Level[]> = {};
  for (const [key, entry] of loadMarks(deps)) {
    if (stateOf(entry.marks) !== "geprueft") continue;
    // Entwürfe sind für Lehrkräfte ohne Recht nicht da: kein Abzeichen, das sie verraten würde
    if (isDraftEntry(deps.catalog.get(key.slice(0, key.lastIndexOf(":"))))) continue;
    const [blockId, level] = [key.slice(0, key.lastIndexOf(":")), Number(key.slice(key.lastIndexOf(":") + 1)) as Level];
    (blocks[blockId] ??= []).push(level);
  }
  for (const list of Object.values(blocks)) list.sort();
  return { blocks };
}

// ---------------------------------------------------------------------------
// Schreiben

const REPORT_CATEGORY: Record<ReviewAspect, "task" | "solution" | "hint"> = { task: "task", solution: "solution", hints: "hint" };

export interface SetReview {
  status: ReviewMark;
  note?: string | null;
  /** bei „Problem“: Meldung anlegen bzw. die vorhandene aktualisieren (Verwaltung → Meldungen) */
  ticket?: boolean;
  /** Beispiel (Index), das gerade zu sehen war – kommt in die Meldung */
  sample?: number;
}

export function parseSetReview(body: Record<string, unknown>): SetReview {
  if (body.status !== "ok" && body.status !== "problem") throw new HttpError(400, 'status muss "ok" oder "problem" sein.');
  if (body.note !== undefined && body.note !== null && typeof body.note !== "string") throw new HttpError(400, "Die Notiz ist ungültig.");
  const note = typeof body.note === "string" ? cleanText(body.note) : "";
  if (length(note) > NOTE_MAX) throw new HttpError(400, `Die Notiz darf höchstens ${NOTE_MAX} Zeichen haben.`);
  const sample = typeof body.sample === "number" && Number.isInteger(body.sample) && body.sample >= 0 && body.sample <= 10_000 ? body.sample : undefined;
  return { status: body.status, note: note || null, ticket: body.ticket === true, ...(sample !== undefined ? { sample } : {}) };
}

export function setReview(deps: ReviewDeps, user: UserRow, blockId: string, levelRaw: unknown, aspectRaw: unknown, input: SetReview, viewer?: ReviewViewer): ReviewUnit {
  const { db, catalog, prints } = deps;
  const { block, level } = requireUnit(catalog, blockId, levelRaw);
  if (!isAspect(aspectRaw)) throw new HttpError(400, 'Aspekt muss "task", "solution" oder "hints" sein.');
  const aspect = aspectRaw;
  const fingerprint = prints.of(block.id, level) ?? "unbekannt";
  const now = nowIso();
  transaction(db, () => {
    const existing = get<ReviewRow>(db, "SELECT * FROM task_reviews WHERE block_id = ? AND level = ? AND aspect = ?", block.id, level, aspect);
    let reportId = existing?.report_id ?? null;
    if (reportId && !get(db, "SELECT 1 FROM reports WHERE id = ?", reportId)) reportId = null;
    if (input.status === "problem" && input.ticket) {
      const comment = `Prüfung (${REVIEW_ASPECT_LABEL[aspect]}): ${input.note ?? "Problem"}`.slice(0, 1000);
      if (reportId) {
        run(db, "UPDATE reports SET comment = ?, updated_at = ? WHERE id = ?", comment, now, reportId);
      } else {
        const index = input.sample ?? 0;
        const task = prints.task(block.id, level, index);
        const context = {
          state: "done", source: "review", title: `${block.title} · Stufe ${level}`, route: `#/lehrkraft/verwaltung/pruefung/${encodeURIComponent(block.id)}/${level}`,
          ...(task && Buffer.byteLength(JSON.stringify(task)) <= 60_000 ? { task } : {}),
        };
        reportId = newId();
        run(
          db,
          `INSERT INTO reports (id, created_at, user_id, role, kind, block_id, level, task_key, category, comment, context_json, status)
           VALUES (?, ?, ?, 'teacher', 'report', ?, ?, ?, ?, ?, ?, 'neu')`,
          reportId, now, user.id, block.id, level, task?.key ?? null, REPORT_CATEGORY[aspect], comment, JSON.stringify(context),
        );
      }
    }
    run(
      db,
      `INSERT INTO task_reviews (block_id, level, aspect, status, note, report_id, reviewer_id, fingerprint, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(block_id, level, aspect) DO UPDATE SET status = excluded.status, note = excluded.note, report_id = excluded.report_id,
         reviewer_id = excluded.reviewer_id, fingerprint = excluded.fingerprint, updated_at = excluded.updated_at`,
      block.id, level, aspect, input.status, input.note ?? null, reportId, user.id, fingerprint, existing?.created_at ?? now, now,
    );
    const sample = prints.sample(block.id, level);
    if (sample) run(db, "INSERT OR IGNORE INTO task_review_samples (block_id, level, fingerprint, sample_text, created_at) VALUES (?, ?, ?, ?, ?)", block.id, level, fingerprint, sample, now);
    run(db, "INSERT INTO task_review_log (block_id, level, aspect, status, note, reviewer_id, fingerprint, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", block.id, level, aspect, input.status, input.note ?? null, user.id, fingerprint, now);
  });
  return reviewUnit(deps, block.id, level, viewer);
}

/** Aspekt zurücksetzen (wieder ungeprüft); ohne Aspekt: alle drei. Die Meldung bleibt bestehen. */
export function clearReview(deps: ReviewDeps, user: UserRow, blockId: string, levelRaw: unknown, aspectRaw?: unknown, viewer?: ReviewViewer): ReviewUnit {
  const { db, catalog } = deps;
  const { block, level } = requireUnit(catalog, blockId, levelRaw);
  if (aspectRaw !== undefined && !isAspect(aspectRaw)) throw new HttpError(400, 'Aspekt muss "task", "solution" oder "hints" sein.');
  const aspects = aspectRaw === undefined ? [...REVIEW_ASPECTS] : [aspectRaw as ReviewAspect];
  const now = nowIso();
  transaction(db, () => {
    for (const aspect of aspects) {
      const removed = db.prepare("DELETE FROM task_reviews WHERE block_id = ? AND level = ? AND aspect = ?").run(block.id, level, aspect);
      if (Number(removed.changes) > 0) run(db, "INSERT INTO task_review_log (block_id, level, aspect, status, note, reviewer_id, fingerprint, at) VALUES (?, ?, ?, 'cleared', NULL, ?, NULL, ?)", block.id, level, aspect, user.id, now);
    }
  });
  return reviewUnit(deps, block.id, level, viewer);
}

/**
 * Fingerabdrücke der geprüften Einheiten im Hintergrund berechnen (beim Start), damit die Übersicht sofort antwortet.
 * Höchstens `budgetMs` je Aufruf; true = es fehlen noch welche.
 */
export function warmReviewPrints(deps: ReviewDeps, budgetMs = 200): boolean {
  const started = Date.now();
  const rows = all<{ block_id: string; level: number }>(deps.db, "SELECT DISTINCT block_id, level FROM task_reviews");
  for (const row of rows) {
    if (!isLevel(row.level) || deps.prints.has(row.block_id, row.level) || !deps.catalog.get(row.block_id)) continue;
    deps.prints.of(row.block_id, row.level);
    if (Date.now() - started > budgetMs) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Routen

/** Prüfen dürfen Admins und Lehrkräfte mit dem Recht „review“ (server/rights.ts) */
export function requireReviewAccess(user: UserRow | null | undefined, deps: { db: Db; config: Config }): UserRow {
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  if (!hasRight(deps.db, deps.config, user, "review")) throw new HttpError(403, "Die Prüfung der Aufgaben dürfen nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“.");
  return user;
}

/** Wer schaut hin (für die Namen im Prüfverlauf) */
export const viewerOf = (user: UserRow, config: Config): ReviewViewer => ({ id: user.id, admin: isAdmin(user, config) });

async function jsonBody(c: Context): Promise<Record<string, unknown>> {
  let body: unknown;
  try { body = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
  return body as Record<string, unknown>;
}

/** /api/admin/reviews – Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ */
export function reviewAdminRoutes(deps: ReviewDeps & { config: Config }) {
  const app = new Hono<AppEnv>();
  const access = (c: Context<AppEnv>) => requireReviewAccess(c.get("user"), deps);
  app.get("/", (c) => { access(c); return c.json(reviewOverview(deps, parseReviewFilter(c.req.query()))); });
  app.get("/next", (c) => {
    access(c);
    const blockId = c.req.query("blockId");
    const level = Number(c.req.query("level"));
    const filter = parseReviewFilter(c.req.query());
    return c.json({ next: nextOpenUnit(deps, blockId && isLevel(level) ? { blockId, level } : null, filter) });
  });
  app.get("/:blockId/:level", (c) => { const user = access(c); return c.json(reviewUnit(deps, c.req.param("blockId"), c.req.param("level"), viewerOf(user, deps.config))); });
  app.put("/:blockId/:level/:aspect", async (c) => {
    const user = access(c);
    const input = parseSetReview(await jsonBody(c));
    return c.json(setReview(deps, user, c.req.param("blockId"), c.req.param("level"), c.req.param("aspect"), input, viewerOf(user, deps.config)));
  });
  app.delete("/:blockId/:level/:aspect", (c) => { const user = access(c); return c.json(clearReview(deps, user, c.req.param("blockId"), c.req.param("level"), c.req.param("aspect"), viewerOf(user, deps.config))); });
  app.delete("/:blockId/:level", (c) => { const user = access(c); return c.json(clearReview(deps, user, c.req.param("blockId"), c.req.param("level"), undefined, viewerOf(user, deps.config))); });
  return app;
}

/** /api/reviews/badges – Lehrkräfte (auch Admins): nur „geprüft“ je Stufe, keine Notizen. Kinder: 403. */
export function reviewBadgeRoutes(deps: ReviewDeps) {
  const app = new Hono<AppEnv>();
  app.get("/badges", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "teacher") throw new HttpError(403, "Das dürfen nur Lehrkräfte.");
    return c.json(reviewBadges(deps));
  });
  return app;
}
