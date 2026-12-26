// Weiche für die Rückmeldungen (Kern: packages/kern/server/reports.ts): was in dieser App an Aufgabe und Protokoll
// mitgeschickt und gespeichert wird und wie ein Themenvorschlag aus dem Katalog aussieht.
import { bytes, isObject, MAX_TASK_BYTES, MAX_TRACE_BYTES } from "@schule/kern/server/reports-basis.ts";
import type { Db } from "./db.ts";
import type { ReportContext, SuggestionContext } from "../src/shared/api-types.ts";
import { kursSuche } from "@schule/kurse/server/meldung.ts";
import { catalog as kurse } from "./course-catalog.app.ts";

/** App-eigener Teil des Kontexts: Aufgabe, Protokoll der Ansicht, Hinweis-Marke, Zahl der offenen Tipps.
 *  Ohne Anmeldung (anonymous) werden Aufgabe und Protokoll gar nicht gespeichert. */
export function sanitizeContextApp(input: Record<string, unknown>, anonymous: boolean, context: ReportContext): void {
  const task = input.task;
  if (!anonymous && isObject(task) && typeof task.kind === "string" && task.data !== undefined && bytes(task) <= MAX_TASK_BYTES) {
    context.task = task as unknown as ReportContext["task"];
  }
  if (!anonymous && input.log !== undefined && input.log !== null && bytes(input.log) <= MAX_TRACE_BYTES) context.log = input.log;
  if (input.hintShown === true) context.hintShown = true;
  // wie viele Tipps der Kodier-Aufgabe offen waren (1 bis 3); alles andere fällt weg
  if (typeof input.hintLevel === "number" && Number.isInteger(input.hintLevel) && input.hintLevel >= 1 && input.hintLevel <= 3) context.hintLevel = input.hintLevel as 1 | 2 | 3;
}

/** Hinweis, wenn ein Thema fehlt oder ungültig ist */
export const TOPIC_REQUIRED = "Bitte ein Thema wählen (Buch und Kapitel) oder ein neues Thema eintragen.";

/** Thema aus dem Katalog (Buch → Kapitel → Abschnitt); null = ungültig */
export function catalogTopic(topic: Record<string, unknown>, label: string, id: (value: unknown) => string | null): Extract<SuggestionContext["topic"], { label: string }> | null {
  if (!label) return null;
  return { bookId: id(topic.bookId), chapterId: id(topic.chapterId), sectionId: id(topic.sectionId), label };
}

/** Weitere Angaben des Vorschlags: hier keine */
export function sanitizeSuggestionExtra(_input: Record<string, unknown>, _context: SuggestionContext): void {}

/** Prüfung vor dem Speichern einer Aufgaben-Meldung zu einer Übung: hier keine */
export function checkReportBlock(_db: Db, _blockId: string | null, _context: ReportContext): void {}

/** Kurs und Level einer Meldung aus einem Kurs oder Spiel (null = gibt es nicht) */
export const kursFuerMeldung = kursSuche(kurse, { kurs: (id) => `#/kurse/${id}`, level: (_kurs, level) => `#/kurs/level/${level}` });
