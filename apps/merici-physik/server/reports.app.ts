// Weiche für die Rückmeldungen (Kern: packages/kern/server/reports.ts): was in dieser App an Aufgabe, Versuchen und Eingaben
// mitgeschickt und gespeichert wird, wie ein Themenvorschlag aus dem Buchkatalog aussieht und was vor dem Speichern einer
// Aufgaben-Meldung geprüft wird (Werkstatt-Übungen).
import { bookGradeOf } from "@schule/kern/src/shared/grades.ts";
import { bytes, isObject, MAX_TASK_BYTES, MAX_TRACE_BYTES } from "@schule/kern/server/reports-basis.ts";
import { readTask } from "@schule/luecken/server/log-compat.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { get, type Db } from "./db.ts";
import { SUGGESTION_INPUTS, type ReportContext, type SuggestionContext, type SuggestionInput } from "../src/shared/api-types.ts";
import { kursSuche } from "@schule/kurse/server/meldung.ts";
import { catalog as kurse } from "./course-catalog.app.ts";

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const numOrNull = (value: unknown) => value === null || finite(value);
const numList = (value: unknown, nullable = false): value is number[] => Array.isArray(value) && value.length <= 400 && value.every(nullable ? numOrNull : finite);
const isPt = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(finite);
const shortText = (value: unknown): value is string => typeof value === "string" && value.length <= 2000;

/** Passt die Eingabe zur Form von GapInput (kind + passende Felder)? Alles andere wird nicht gespeichert (sonst scheiterte später das Lesen). */
export function validGapInput(raw: unknown): boolean {
  if (!isObject(raw)) return false;
  switch (raw.kind) {
    case "number": case "term": case "equation": case "interval": return shortText(raw.text);
    case "select": return numOrNull(raw.index);
    case "bar": case "point": case "angle": case "slider": case "unitpoint": return numOrNull(raw.value);
    case "choice": return numList(raw.indices);
    case "sort": return numList(raw.order);
    case "match": return numList(raw.pairs, true);
    case "shade": return Array.isArray(raw.cells) && raw.cells.length <= 2000 && raw.cells.every(isPt);
    case "gridpoint": return raw.value === null || isPt(raw.value);
    case "pie": case "strip": case "boxplot": return raw.values === null || numList(raw.values);
    case "hist": case "konten": return numList(raw.values, true);
    case "kaestchen": return numList(raw.cells);
    case "freitext": return shortText(raw.text) && (raw.ruling === undefined || (isObject(raw.ruling) && (raw.ruling.v === "richtig" || raw.ruling.v === "falsch" || raw.ruling.v === "offen") && (raw.ruling.text === undefined || shortText(raw.ruling.text))));
    case "kisatz": return shortText(raw.text) && (raw.wahl === undefined || (Array.isArray(raw.wahl) && raw.wahl.length <= 12 && raw.wahl.every((w) => w === null || (typeof w === "string" && w.length <= 20)))) && (raw.unklar === undefined || typeof raw.unklar === "boolean")
      && (raw.ruling === undefined || (isObject(raw.ruling) && (raw.ruling.v === "richtig" || raw.ruling.v === "falsch" || raw.ruling.v === "unklar") && (raw.ruling.text === undefined || shortText(raw.ruling.text))));
    case "umstellen": return typeof raw.text === "string" && raw.text.length <= 60;
    case "kraftpfeile": return Array.isArray(raw.pfeile) && raw.pfeile.length <= 12 && raw.pfeile.every((p) => p === null || (Array.isArray(p) && p.length === 4 && p.every(finite))) && numList(raw.wahl);
    case "zeiger": return Array.isArray(raw.pfeile) && raw.pfeile.length <= 12 && raw.pfeile.every((p) => p === null || (Array.isArray(p) && p.length === 4 && p.every(finite)));
    case "feldlinien": return numOrNull(raw.index) && Array.isArray(raw.richtung) && raw.richtung.length <= 12 && raw.richtung.every((r) => r === 0 || r === 1 || r === -1) && Array.isArray(raw.winkel) && raw.winkel.length <= 12 && raw.winkel.every(numOrNull);
    case "schaltplan": return Array.isArray(raw.teile) && raw.teile.length <= 24 && raw.teile.every((t) => t === null || (isObject(t) && finite(t.x) && finite(t.y) && (t.dreh === 0 || t.dreh === 90 || t.dreh === 180 || t.dreh === 270))) && Array.isArray(raw.drahte) && raw.drahte.length <= 80 && raw.drahte.every((d) => Array.isArray(d) && d.length === 4 && d.every(finite)) && numList(raw.wahl) && numList(raw.umgelegt);
    case "strahlengang": return Array.isArray(raw.wege) && raw.wege.length <= 12 && raw.wege.every((w) => Array.isArray(w) && w.length <= 6 && w.every(isPt)) && Array.isArray(raw.punkte) && raw.punkte.length <= 6 && raw.punkte.every((p) => p === null || isPt(p));
    case "magnete": return Array.isArray(raw.dreh) && raw.dreh.length <= 12 && raw.dreh.every((d) => typeof d === "boolean") && Array.isArray(raw.pole) && raw.pole.length <= 24 && raw.pole.every((p) => p === 0 || p === 1 || p === 2) && Array.isArray(raw.wirkung) && raw.wirkung.length <= 12 && raw.wirkung.every((w) => w === 0 || w === 1 || w === 2);
    case "schatten": return Array.isArray(raw.marken) && raw.marken.length <= 2 && raw.marken.every(finite) && numOrNull(raw.lampe);
    case "optikbank": return numOrNull(raw.g) && numOrNull(raw.s) && numOrNull(raw.loch);
    case "elektromagnet": return numOrNull(raw.windungen) && numOrNull(raw.batterien) && numOrNull(raw.antwort) && (raw.kern === null || typeof raw.kern === "boolean") && (raw.an === null || typeof raw.an === "boolean");
    case "sankey": return Array.isArray(raw.wahl) && raw.wahl.length <= 12 && raw.wahl.every((i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < 12) && typeof raw.zahl === "string" && raw.zahl.length <= 20;
    case "ladung": return typeof raw.striche === "number" && Number.isInteger(raw.striche) && raw.striche >= 0 && raw.striche <= 40 && (raw.richtung === 0 || raw.richtung === 1 || raw.richtung === 2) && Array.isArray(raw.wirkung) && raw.wirkung.length <= 12 && raw.wirkung.every((w) => w === 0 || w === 1 || w === 2 || w === 3) && Array.isArray(raw.zeichen) && raw.zeichen.length <= 8 && raw.zeichen.every((z) => z === 0 || z === 1 || z === 2 || z === 3);
    case "elektronenkreis": return Array.isArray(raw.pfeile) && raw.pfeile.length <= 12 && raw.pfeile.every((p) => p === 0 || p === 1 || p === 2);
    case "mond": return raw.pos === null || (typeof raw.pos === "number" && Number.isInteger(raw.pos) && raw.pos >= 0 && raw.pos <= 7);
    case "dreifinger": return Array.isArray(raw.wahl) && raw.wahl.length <= 3 && raw.wahl.every((w) => w === null || (Number.isInteger(w) && (w as number) >= 0 && (w as number) <= 5));
    case "groesse": return typeof raw.value === "string" && raw.value.length <= 40 && typeof raw.unit === "string" && raw.unit.length <= 40;
    case "kettenbau": return Array.isArray(raw.slots) && raw.slots.length <= 12 && raw.slots.every((id) => id === null || (typeof id === "string" && id.length <= 40)) && Array.isArray(raw.arrows) && raw.arrows.length <= 13 && raw.arrows.every((form) => form === null || (typeof form === "string" && form.length <= 20));
    case "circle": return raw.value === null || (isObject(raw.value) && isPt(raw.value.center) && finite(raw.value.r));
    case "curve": return Array.isArray(raw.points) && raw.points.length <= 10 && raw.points.every(isPt) && numOrNull(raw.level);
    case "eqchain": return Array.isArray(raw.steps) && raw.steps.length <= 100 && raw.steps.every(isObject) && shortText(raw.op) && shortText(raw.line) && (raw.field === "op" || raw.field === "line");
    default: return false;
  }
}

/** App-eigener Teil des Kontexts: Aufgabe, Eingaben, Versuche, Hinweis-Marken, Werkstatt-Version.
 *  Ohne Anmeldung (anonymous) werden Aufgabe, Versuche und Eingaben gar nicht gespeichert. */
export function sanitizeContextApp(input: Record<string, unknown>, anonymous: boolean, context: ReportContext): void {
  // beide Formen (Altform und Kern-Modell, log-compat.ts); gespeichert wird die Altform
  const task = readTask(input.task);
  if (!anonymous && task && task.steps.length > 0 && task.steps.every(isObject) && bytes(task) <= MAX_TASK_BYTES) {
    context.task = task;
  }
  const traceOk = (value: unknown) => bytes(value) <= MAX_TRACE_BYTES;
  if (!anonymous && Array.isArray(input.inputs) && input.inputs.length <= 400 && input.inputs.every(validGapInput) && traceOk(input.inputs)) {
    context.inputs = input.inputs as ReportContext["inputs"];
  }
  if (!anonymous && Array.isArray(input.steps) && input.steps.length <= 50 && traceOk(input.steps) && input.steps.every((step) =>
    step === null || (isObject(step) && Array.isArray(step.checks) && step.checks.every((check) => isObject(check) && Array.isArray(check.inputs) && check.inputs.every(validGapInput) && Array.isArray(check.status) && check.status.every((status) => typeof status === "string"))))) {
    context.steps = input.steps as ReportContext["steps"];
  }
  for (const flag of ["hintShown", "whyShown", "wayShown"] as const) if (input[flag] === true) context[flag] = true;
  if (typeof input.workshopVersion === "number" && Number.isInteger(input.workshopVersion) && input.workshopVersion >= 1 && input.workshopVersion <= 100000) context.workshopVersion = input.workshopVersion;
}

/** Hinweis, wenn ein Thema fehlt oder ungültig ist */
export const TOPIC_REQUIRED = "Bitte ein Thema wählen (Jahrgang und Kapitel) oder ein neues Thema eintragen.";

/** Thema aus dem Katalog (Jahrgang → Kapitel → Abschnitt); null = ungültig */
export function catalogTopic(topic: Record<string, unknown>, label: string, id: (value: unknown) => string | null): Extract<SuggestionContext["topic"], { label: string }> | null {
  const grade = typeof topic.grade === "number" && Number.isInteger(topic.grade) && topic.grade >= 1 && topic.grade <= 13 ? bookGradeOf(topic.grade) : null;
  if (!label || grade === null) return null;
  return { grade, chapterId: id(topic.chapterId), sectionId: id(topic.sectionId), label };
}

/** Weitere Angaben des Vorschlags: bevorzugte Eingabeformen */
export function sanitizeSuggestionExtra(input: Record<string, unknown>, context: SuggestionContext): void {
  if (Array.isArray(input.inputs)) {
    const inputs = [...new Set(input.inputs.filter((item): item is SuggestionInput => SUGGESTION_INPUTS.includes(item as SuggestionInput)))];
    if (inputs.length) context.inputs = inputs;
  }
}

/** Prüfung vor dem Speichern einer Aufgaben-Meldung zu einer Übung (blockId aus der Meldung; wirft HttpError, ändert ggf. den Kontext) */
export function checkReportBlock(db: Db, blockId: string | null, context: ReportContext): void {
  // Werkstatt-Übungen (w-…) gibt es nur in der Datenbank: Meldungen zu erfundenen IDs gar nicht erst annehmen
  if (blockId && /^w-/i.test(blockId) && !get(db, "SELECT 1 FROM workshop_blocks WHERE id = ?", blockId)) throw new HttpError(400, "Diese Übung gibt es nicht.");
  // Werkstatt-Übung: die Version, aus der die Aufgabe stammt (vom Gerät des Kindes, ein alter offener Tab zeigt eine ältere Fassung).
  // Gilt nur, wenn es diese Version gibt und sie nicht neuer ist als die aktuell bzw. zuletzt freigegebene; sonst bleibt nur
  // Stufe/Schritt (ohne Aufgabentext). Ohne Angabe (ältere Clients) gilt die jetzt freigegebene Version.
  if (blockId) {
    const row = get<{ published_version: number | null; published_at: string | null }>(db, "SELECT published_version, published_at FROM workshop_blocks WHERE id = ?", blockId);
    if (row) {
      const claimed = context.workshopVersion;
      delete context.workshopVersion;
      if (claimed === undefined) {
        if (row.published_version) context.workshopVersion = row.published_version;
      } else {
        const newest = row.published_version ?? (row.published_at ? get<{ v: number | null }>(db, "SELECT MAX(version) AS v FROM workshop_versions WHERE block_id = ?", blockId)?.v ?? 0 : 0);
        if (claimed <= newest && get(db, "SELECT 1 FROM workshop_versions WHERE block_id = ? AND version = ?", blockId, claimed)) context.workshopVersion = claimed;
      }
    }
  }
}

/** Kurs und Level einer Meldung aus einem Kurs oder Spiel (null = gibt es nicht) */
export const kursFuerMeldung = kursSuche(kurse, { kurs: (id) => `#/kurs/${id}`, level: (kurs, level) => `#/kurs/${kurs}/${level}` });
