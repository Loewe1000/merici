// Challenges und Klasse gegen Klasse: Bausteine für Fächer, deren Übungen aus Blöcken bestehen (Merici Mathe, Merici Physik,
// Merici Informatik: Codierwerkstatt). Punktequelle: Runden aus `results`; Thema: Kapitel oder Abschnitt eines Buchs, Stand: „sicher“ des Lernstands.
import { unpackLog } from "@schule/luecken/server/log-pack.ts";
import type { Db } from "@app/server/db.ts";
import type { BlockCatalog, CatalogBlock } from "@app/server/blocks.ts";
import { sureState } from "@app/server/lernstand.ts";
import { all } from "@app/server/db.ts";
import type { DuelTopic } from "../../src/shared/duel-types.ts";
import { HttpError } from "../errors.ts";
import type { MasterySubject, PointRound, PointSource, PointUnit } from "./subject.ts";

interface ResultRow { user_id: string; block_id: string | null; level: number; created_at: string; items_json: string | null; log_json: string | null }
interface StoredItem { level?: unknown; outcome?: unknown; blockId?: unknown; twin?: unknown; steps?: unknown }

/** Mindestzeit je Aufgabe (Sekunden), gemessen an den Zeitstempeln der Prüfungen im Protokoll */
export const MIN_TASK_SECONDS = 3;
/** Eine Runde, deren Protokoll länger als so viele Millisekunden vor dem Speichern beginnt, zählt nicht (zurückgehalten) */
export const MAX_HOLD_MS = 60 * 60 * 1000;

/** Zeitstempel (ms) der Prüfungen je Aufgabe aus dem Protokoll; null, wenn es kein brauchbares Protokoll gibt */
function logTimes(logJson: string | null, taskCount: number): { first: number | null; last: number | null }[] | null {
  if (!logJson) return null;
  let log: unknown;
  try { log = JSON.parse(logJson); } catch { return null; }
  if (!Array.isArray(log) || log.length !== taskCount) return null;
  return log.map((task: { steps?: { checks?: { at?: unknown }[] }[] } | null) => {
    const times = (task?.steps ?? []).flatMap((step) => step?.checks ?? []).map((check) => (typeof check?.at === "string" ? Date.parse(check.at) : NaN)).filter((t) => Number.isFinite(t));
    return times.length ? { first: Math.min(...times), last: Math.max(...times) } : { first: null, last: null };
  });
}

/**
 * Plausibilität einer Runde aus dem Protokoll (die Zeitstempel kommen vom Gerät des Kindes und sind kein Beweis, sie halten nur
 * einfache Tricks ab; ohne Protokoll lässt sich nichts prüfen, die Runde zählt dann):
 * - Beginnt das Protokoll mehr als eine Stunde vor dem Speichern (created_at, vom Server), zählt die Runde nicht.
 * - Eine Aufgabe zählt nicht, wenn ihre letzte Prüfung weniger als MIN_TASK_SECONDS nach der letzten Prüfung der Aufgabe davor liegt.
 * Ergebnis: je Aufgabe plausibel oder nicht; null = ganze Runde unplausibel.
 */
export function plausibleTasks(logJson: string | null, taskCount: number, createdAt: string): boolean[] | null {
  const times = logTimes(logJson, taskCount);
  if (!times) return Array(taskCount).fill(true);
  const saved = Date.parse(createdAt);
  const firsts = times.map((t) => t.first).filter((t): t is number => t !== null);
  if (firsts.length && Number.isFinite(saved) && Math.min(...firsts) < saved - MAX_HOLD_MS) return null;
  return times.map((t, i) => {
    const before = i > 0 ? times[i - 1]!.last : null;
    return before === null || t.last === null || t.last - before >= MIN_TASK_SECONDS * 1000;
  });
}

/**
 * Schrittzahl je Aufgabe aus dem Lösungsprotokoll (task.steps der Aufgabe); nur für Runden, deren Aufgaben `steps` nicht mitbringen
 * (alte Geräte). null = kein brauchbares Protokoll (dann 1 Schritt).
 */
function logStepCounts(logJson: string | null, taskCount: number): (number | null)[] | null {
  if (!logJson) return null;
  let log: unknown;
  try { log = JSON.parse(logJson); } catch { return null; }
  if (!Array.isArray(log) || log.length !== taskCount) return null;
  return log.map((task: { task?: { steps?: unknown } } | null) => (Array.isArray(task?.task?.steps) ? task!.task!.steps.length : null));
}

/** Schrittzahl einer Aufgabe, nur wenn mehr als einer (1 und Unsinn bleiben weg); höchstens 10 */
const stepsField = (n: unknown): { steps?: number } => (typeof n === "number" && Number.isInteger(n) && n >= 2 ? { steps: Math.min(n, 10) } : {});

/**
 * Punkte je Runde nach packages/kern/docs/CHALLENGES.md: Aufgaben mit Ergebnis first (voll) oder second (halb), keine
 * Zwillingsaufgaben; Wert = Stufe (1 bis 3) bzw. 1 Aufgabe. Übung = block_id der Runde bzw. blockId der Aufgabe (Übungsblätter).
 * Unplausible Aufgaben und Runden (siehe `plausibleTasks`) zählen nicht. Die Schrittzahl der Aufgabe (`steps` im gespeicherten Ergebnis,
 * sonst aus dem Protokoll, sonst 1) steht in der Einheit; ob sie zählt, entscheidet die Zählregel (weightSteps).
 */
export const resultsSource: PointSource = {
  id: "results",
  rounds(db: Db, userIds: readonly string[], lowerIso: string, upperIso: string): PointRound[] {
    if (!userIds.length) return [];
    const rows = all<ResultRow>(
      db,
      `SELECT user_id, block_id, level, created_at, items_json, log_json FROM results
        WHERE user_id IN (${userIds.map(() => "?").join(", ")}) AND created_at >= ? AND created_at < ? AND items_json IS NOT NULL ORDER BY created_at, id`,
      ...userIds, lowerIso, upperIso,
    );
    const out: PointRound[] = [];
    for (const row of rows) {
      let items: StoredItem[];
      try { items = JSON.parse(row.items_json!) as StoredItem[]; } catch { continue; }
      if (!Array.isArray(items)) continue;
      const plausible = plausibleTasks(unpackLog(row.log_json), items.length, row.created_at);
      if (!plausible) continue;
      const units: PointUnit[] = [];
      // Protokoll nur lesen, wenn eine zählende Aufgabe die Schrittzahl nicht mitbringt (Runden alter Geräte)
      const needLog = items.some((item) => item && item.twin !== true && (item.outcome === "first" || item.outcome === "second") && item.steps === undefined);
      const logSteps = needLog ? logStepCounts(unpackLog(row.log_json), items.length) : null;
      items.forEach((item, index) => {
        if (!item || item.twin === true || (item.outcome !== "first" && item.outcome !== "second") || !plausible[index]) return;
        const key = (typeof item.blockId === "string" ? item.blockId : null) ?? row.block_id ?? "";
        const level = item.level === 1 || item.level === 2 || item.level === 3 ? item.level : row.level;
        units.push({ key, points: level, ...stepsField(item.steps ?? logSteps?.[index]), ...(item.outcome === "second" ? { half: true } : {}) });
      });
      if (units.length) out.push({ userId: row.user_id, at: row.created_at, units });
    }
    return out;
  },
};

/** Wie ein Thema zu einem Buch gehört: Merici/Physik über den Jahrgang des Buchs, Informatik über die Buch-ID */
export interface BlockMasteryOptions {
  /** "grade": Thema hat `grade` (1 bis 13), Blöcke werden über `block.grade` zugeordnet; "book": Thema hat `book`, Blöcke über `bookOf` */
  by: "grade" | "book";
  bookOf?: (block: CatalogBlock) => string;
  /** Bücher, die als Thema erlaubt sind (nur bei by "book"); Standard: alle */
  allowedBooks?: readonly string[];
}

const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Übungen eines Themas: fertig, nicht zurückgezogen, nicht „Knobeln und Spielen“ */
export function topicBlocks(catalog: BlockCatalog, topic: DuelTopic, options: BlockMasteryOptions): string[] {
  const inBook = (block: CatalogBlock) => (options.by === "grade" ? (block as CatalogBlock & { grade?: number }).grade === topic.grade : options.bookOf!(block) === topic.book);
  return [...catalog.values()]
    .filter((b) => inBook(b) && b.chapter === topic.chapter && (!topic.section || b.section === topic.section) && b.ready && !b.withdrawn && !(b as CatalogBlock & { knobeln?: boolean }).knobeln)
    .map((b) => b.id);
}

export function blockMastery(options: BlockMasteryOptions): MasterySubject {
  return {
    resolveTopic(catalog, raw) {
      const t = raw as Partial<DuelTopic> | undefined;
      if (options.by === "grade") {
        if (!t || !isInt(t.grade, 1, 13) || typeof t.chapter !== "string" || !t.chapter) throw new HttpError(400, "Das Thema fehlt (Jahrgang und Kapitel).");
      } else if (!t || typeof t.book !== "string" || !t.book || (options.allowedBooks && !options.allowedBooks.includes(t.book)) || typeof t.chapter !== "string" || !t.chapter) {
        throw new HttpError(400, "Das Thema fehlt (Buch und Kapitel).");
      }
      if (t.section !== undefined && (typeof t.section !== "string" || !t.section)) throw new HttpError(400, "Der Abschnitt ist ungültig.");
      const topic: DuelTopic = {
        ...(options.by === "grade" ? { grade: t.grade } : { book: t.book }),
        chapter: t.chapter!, ...(t.section ? { section: t.section } : {}), label: "",
      };
      const blocks = topicBlocks(catalog, topic, options);
      if (!blocks.length) throw new HttpError(400, "Zu diesem Thema gibt es keine Übungen.");
      const first = catalog.get(blocks[0]!)!;
      const given = typeof t.label === "string" ? t.label.replace(/\s+/g, " ").trim() : "";
      topic.label = (given || (topic.section ? `Abschnitt ${topic.section}: ${first.sectionTitle}` : `Kapitel ${topic.chapter}: ${first.chapterTitle}`)).slice(0, 100);
      return topic;
    },
    items: (catalog, topic) => topicBlocks(catalog, topic, options),
    sure(db, catalog, topic, kidIds, now) {
      const blocks = topicBlocks(catalog, topic, options);
      const out = new Map<string, Set<string>>();
      const sure = kidIds.length ? sureState(db, catalog, kidIds, now) : new Map();
      for (const id of kidIds) out.set(id, new Set(blocks.filter((b) => sure.get(id)?.blocks.has(b))));
      return out;
    },
    ...(options.by === "grade" ? { fitsGrade: (topic: DuelTopic, grade: number) => topic.grade === grade } : {}),
  };
}
