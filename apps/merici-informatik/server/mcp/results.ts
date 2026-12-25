// Verteilungen einer Klasse (Hausaufgaben, Freigaben) und die zugehörigen Übungsrunden – nur Abfragen, keine Ausgabe.
// Was davon nach außen geht, entscheiden die DTO-Mapper in anon.ts.

import { authoredText, bookOf } from "./anon.ts";
import { entryRules, type EntryRules, type PlanRowRef, type PracticeSheet, type SheetCountBy } from "../../src/shared/api-types.ts";
import { parseOptions, partWithdrawn } from "@schule/kern/server/domain.ts";
import { all, get, type Db } from "../db.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { readyBlock, seriesBlockIds, withdrawnBlock, withdrawnShare, type BlockCatalog } from "../blocks.ts";
import { assignmentTitle } from "@schule/kern/server/domain.ts";
import { entryCounts, findSheet, publicView, withSeries } from "@schule/kern/server/sheets.ts";
import { releaseSheetId } from "../releases.ts";
import { viewRows } from "../overview.ts";
import { loadClassRecipients } from "@schule/kern/server/audience.ts";

export type DistKind = "zuweisung" | "hausaufgabe" | "freigabe-kapitel" | "freigabe-serie" | "freigabe-plan";

export interface Distribution {
  /** ID für die Werkzeuge, z. B. "zuweisung:<uuid>", "hausaufgabe:<uuid>", "freigabe-kapitel:beispiel:1" */
  ref: string;
  kind: DistKind;
  /** Übung, Aufgabenserie, mehrere Übungen oder Trainingsplan */
  what: "uebung" | "serie" | "uebungen" | "plan";
  title: string;
  dueDate: string | null;
  createdAt: string;
  /** Hinweis der Lehrkraft an die Kinder */
  note: string | null;
  /** Anzahl Teile (Hausaufgabe aus mehreren Teilen), sonst 1 */
  partCount: number;
  blockIds: string[];
  worksheetId: string | null;
  sheetId: string | null;
  /** interne ID der Zuweisung bzw. Gruppe */
  rowId: string | null;
  /** freigabe-plan: Zeilen des Plans, wie die Kinder sie sehen (ref "E1", "E2" …), mit Regel für „geschafft“ */
  entries?: PlanEntry[];
  /** Hausaufgabe an einzelne Kinder: die Empfänger (interne IDs, nur noch Mitglieder); fehlt = ganze Klasse */
  recipients?: string[];
  /** Übungen dahinter, die zurückgezogen wurden: alle (Kinder sehen nichts) bzw. n von total; fehlt = keine */
  withdrawn?: { count: number; total: number; unit: "uebungen" | "aufgaben" | "eintraege" | "teile" };
}

export interface PlanEntry {
  ref: string;
  row: PlanRowRef;
  text: string;
  section: string;
  art: "uebung" | "gemischt" | "serie";
  /** gemischter Eintrag, bei dem Übungen zurückgezogen sind (die Kinder üben mit dem Rest); fehlt = keine */
  withdrawnBlocks?: number;
  /** null = Aufgabenserie (geschafft nach einem Durchgang) */
  rules: Pick<EntryRules, "countBy" | "count"> | null;
}

/** Zeilen eines freigegebenen Plans (Titel der Übungen aus dem Katalog; Texte stammen von der Lehrkraft) */
export function planEntries(db: Db, catalog: BlockCatalog, sheet: PracticeSheet): PlanEntry[] {
  const view = withSeries(db, publicView(sheet, catalog, true), false);
  return viewRows(view.sections, catalog).filter((row) => !row.item.kurs).map((row, index) => ({
    ref: `E${index + 1}`,
    row,
    text: row.blockId ? catalog.get(row.blockId)?.title ?? row.blockId : row.item.worksheetTitle ?? row.item.text,
    section: view.sections[row.s]?.title ?? "",
    // gemischt bleibt gemischt, auch wenn durch den Rückzug nur eine Übung übrig ist (keyBlockIds = volle Liste)
    art: row.item.worksheetId ? "serie" : row.item.mix && ((!row.blockId && row.item.blockIds.length > 1) || row.item.keyBlockIds) ? "gemischt" : "uebung",
    ...(row.item.keyBlockIds && row.item.keyBlockIds.length > row.item.blockIds.length ? { withdrawnBlocks: row.item.keyBlockIds.length - row.item.blockIds.length } : {}),
    rules: row.item.worksheetId ? null : entryRules(view, row.item),
  }));
}

/**
 * Alle Verteilungen der Klasse, neueste zuerst. Titel, Hinweis (Notiz) und Plan-Zeilentexte stammen von Lehrkräften: Was nicht
 * die aufrufende Person (viewerId) geschrieben hat (Verteilende:r, Besitzer:in der Serie bzw. des Plans), trägt die Marke
 * „Text einer anderen Lehrkraft“; unbekannte Urheber:innen gelten im Zweifel als fremd. Systemtexte (Kapitel-Freigaben) bleiben unmarkiert.
 */
export function classDistributions(db: Db, catalog: BlockCatalog, builtinSheets: readonly PracticeSheet[], classId: string, viewerId: string): Distribution[] {
  const blockTitle = (id: string) => catalog.get(id)?.title;
  const out: Distribution[] = [];
  const recipients = loadClassRecipients(db, [classId]);
  const members = new Set(classStudentIds(db, classId));
  const recipientsOf = (set: Set<string> | undefined) => (set ? { recipients: [...set].filter((id) => members.has(id)) } : {});
  const assignments = all<{ id: string; kind: "block" | "worksheet"; block_id: string | null; worksheet_id: string | null; ws_title: string | null; ws_owner: string | null; created_by: string | null; due_date: string | null; note: string | null; created_at: string }>(
    db,
    `SELECT a.id, a.kind, a.block_id, a.worksheet_id, w.title AS ws_title, w.owner_id AS ws_owner, a.created_by, a.due_date, a.note, a.created_at
     FROM assignments a LEFT JOIN worksheets w ON w.id = a.worksheet_id WHERE a.class_id = ? AND a.group_id IS NULL`,
    classId,
  );
  const seriesIds = (worksheetId: string | null) => (worksheetId ? seriesBlockIds(get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", worksheetId)?.data_json) : []);
  for (const a of assignments) {
    const share = withdrawnShare(a.kind === "worksheet" ? seriesIds(a.worksheet_id) : a.block_id ? [a.block_id] : [], catalog);
    out.push({
      ref: `zuweisung:${a.id}`, kind: "zuweisung", what: a.kind === "worksheet" ? "serie" : "uebung", title: a.kind === "worksheet" ? authoredText(assignmentTitle(a, blockTitle), a.ws_owner, viewerId) : assignmentTitle(a, blockTitle),
      dueDate: a.due_date, createdAt: a.created_at, note: authoredText(a.note, a.created_by, viewerId), partCount: 1,
      blockIds: a.block_id ? [a.block_id] : [], worksheetId: a.worksheet_id, sheetId: null, rowId: a.id,
      ...recipientsOf(recipients.assignments.get(a.id)),
      ...(share.withdrawn ? { withdrawn: { count: share.withdrawn, total: share.total, unit: a.kind === "worksheet" ? "aufgaben" as const : "uebungen" as const } } : {}),
    });
  }
  const groups = all<{ id: string; kind: "blocks" | "plan"; sheet_id: string | null; title: string; due_date: string | null; note: string | null; created_by: string | null; created_at: string; parts: number }>(
    db,
    "SELECT g.id, g.kind, g.sheet_id, g.title, g.due_date, g.note, g.created_by, g.created_at, (SELECT COUNT(*) FROM assignments a WHERE a.group_id = g.id) AS parts FROM assignment_groups g WHERE g.class_id = ?",
    classId,
  );
  for (const g of groups) {
    // alle Übungen der Teile (gemischte Teile: alle aus options.mix, nicht nur block_id = erste Übung); Teilzahl ohne ganz zurückgezogene Teile
    const partRows = all<{ block_id: string | null; options_json: string | null; worksheet_id: string | null }>(db, "SELECT block_id, options_json, worksheet_id FROM assignments WHERE group_id = ? ORDER BY rowid", g.id);
    const isGone = (id: string) => catalog.get(id)?.withdrawn === true;
    const blockIds = [...new Set(partRows.flatMap((r) => { const mix = parseOptions(r.options_json).mix; return mix && mix.length > 1 ? mix : r.block_id ? [r.block_id] : []; }))];
    const livePartCount = partRows.filter((r) => (r.worksheet_id ? !seriesPartGone(db, catalog, r.worksheet_id) : !partWithdrawn(isGone, r.block_id, r.options_json))).length;
    // dieselbe Regel wie klassenstand/Kinder-Sicht: ganz zurückgezogen, wenn ALLE Teile weg sind (auch reine Serien-Teile);
    // sonst teilweise nach weggefallenen Teilen, ohne weggefallene Teile nach zurückgezogenen Übungen (z. B. in einem gemischten Teil)
    const goneParts = partRows.length - livePartCount;
    const share = withdrawnShare(blockIds, catalog);
    const withdrawn = partRows.length > 0 && goneParts > 0 ? { count: goneParts, total: partRows.length, unit: "teile" as const }
      : share.withdrawn ? { count: share.withdrawn, total: share.total, unit: "uebungen" as const } : undefined;
    out.push({
      ref: `hausaufgabe:${g.id}`, kind: "hausaufgabe", what: g.kind === "plan" ? "plan" : "uebungen", title: authoredText(g.title, g.created_by, viewerId),
      dueDate: g.due_date, createdAt: g.created_at, note: authoredText(g.note, g.created_by, viewerId), partCount: livePartCount,
      blockIds, worksheetId: null, sheetId: g.sheet_id, rowId: g.id,
      ...recipientsOf(recipients.groups.get(g.id)),
      ...(withdrawn ? { withdrawn } : {}),
    });
  }
  // einzeln freigegebene Übungen: je Kapitel eine Verteilung (so sehen die Kinder sie auch, siehe releases.ts)
  const chapters = new Map<string, Distribution>();
  for (const r of all<{ block_id: string; created_at: string }>(db, "SELECT block_id, created_at FROM class_releases WHERE class_id = ?", classId)) {
    const block = readyBlock(catalog, r.block_id) ?? withdrawnBlock(catalog, r.block_id);
    if (!block) continue;
    const book = bookOf(block);
    const ref = `freigabe-kapitel:${book.id}:${block.chapter}`;
    const entry = chapters.get(ref) ?? {
      ref, kind: "freigabe-kapitel", what: "uebungen", title: `Kapitel ${block.chapter}${block.chapterTitle ? ": " + block.chapterTitle : ""}${book.titel ? ` (${book.titel})` : ""}`,
      dueDate: null, createdAt: r.created_at, note: null, partCount: 0, blockIds: [], worksheetId: null, sheetId: releaseSheetId(classId, block), rowId: null,
    } satisfies Distribution;
    entry.blockIds.push(block.id);
    entry.partCount = entry.blockIds.length;
    if (block.withdrawn) entry.withdrawn = { count: (entry.withdrawn?.count ?? 0) + 1, total: 0, unit: "uebungen" };
    if (r.created_at > entry.createdAt) entry.createdAt = r.created_at;
    chapters.set(ref, entry);
  }
  for (const entry of chapters.values()) {
    if (entry.withdrawn) entry.withdrawn.total = entry.blockIds.length;
    entry.blockIds.sort((a, b) => catalog.get(a)!.order - catalog.get(b)!.order);
    out.push(entry);
  }
  for (const r of all<{ worksheet_id: string; title: string; owner_id: string; created_at: string }>(db, "SELECT r.worksheet_id, w.title, w.owner_id, r.created_at FROM worksheet_releases r JOIN worksheets w ON w.id = r.worksheet_id WHERE r.class_id = ?", classId)) {
    const share = withdrawnShare(seriesIds(r.worksheet_id), catalog);
    out.push({
      ref: `freigabe-serie:${r.worksheet_id}`, kind: "freigabe-serie", what: "serie", title: authoredText(r.title, r.owner_id, viewerId), dueDate: null, createdAt: r.created_at, note: null,
      partCount: 1, blockIds: [], worksheetId: r.worksheet_id, sheetId: null, rowId: null,
      ...(share.withdrawn ? { withdrawn: { count: share.withdrawn, total: share.total, unit: "aufgaben" as const } } : {}),
    });
  }
  for (const r of all<{ sheet_id: string; created_at: string }>(db, "SELECT sheet_id, created_at FROM sheet_classes WHERE class_id = ?", classId)) {
    const found = findSheet(db, builtinSheets, r.sheet_id);
    if (!found) continue;
    // eingebaute Pläne (ownerId null) sind Repo-Inhalt; sonst gehören Titel und Zeilentexte der Besitzer:in
    const by = found.ownerId === null ? undefined : found.ownerId;
    const entries = planEntries(db, catalog, found.sheet).map((entry) => (by === undefined || by === viewerId ? entry : {
      ...entry, text: entry.row.blockId ? entry.text : authoredText(entry.text, by, viewerId), section: authoredText(entry.section, by, viewerId),
    }));
    // Planzeilen, deren Übungen alle zurückgezogen sind, fehlen in entries (die Kinder sehen sie nicht) – hier mitzählen
    const counts = entryCounts(db, found.sheet, catalog);
    out.push({
      ...(counts.withdrawnEntries ? { withdrawn: { count: counts.withdrawnEntries, total: counts.entries + counts.withdrawnEntries, unit: "eintraege" as const } } : {}),
      ref: `freigabe-plan:${r.sheet_id}`, kind: "freigabe-plan", what: "plan", title: authoredText(found.sheet.title, by, viewerId), dueDate: null, createdAt: r.created_at, note: null,
      partCount: 1, blockIds: [], worksheetId: null, sheetId: r.sheet_id, rowId: null, entries,
    });
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.ref.localeCompare(b.ref));
}

export function findDistribution(list: readonly Distribution[], ref: string): Distribution {
  const found = list.find((d) => d.ref === ref.trim());
  if (!found) throw new HttpError(404, "Diese Verteilung gibt es in der Klasse nicht (IDs siehe verteilungen_auflisten).");
  return found;
}

export interface RunRow {
  user_id: string;
  kind: "block" | "worksheet";
  title: string | null;
  /** Zeile eines freigegebenen Plans (Schema 14) */
  entry_key: string | null;
  block_id: string | null;
  worksheet_id: string | null;
  level: number;
  assignment_id: string | null;
  score: number;
  /** Aufgaben der Runde */
  total: number;
  created_at: string;
  items_json: string | null;
  log_json: string | null;
  /** Fehlerarten der Runde (RoundMistake[]) */
  mistakes_json: string | null;
}

const RUN_COLUMNS = "r.user_id, r.kind, r.title, r.entry_key, r.block_id, r.worksheet_id, r.level, r.assignment_id, r.score, r.total, r.created_at, r.items_json, r.log_json, r.mistakes_json";

/** Übungsrunden zu einer Verteilung – nur von Kindern der Klasse, älteste zuerst */
export function distributionRuns(db: Db, dist: Distribution, studentIds: ReadonlySet<string>, withLogs = false): RunRow[] {
  const columns = withLogs ? RUN_COLUMNS : RUN_COLUMNS.replace(", r.log_json", ", NULL AS log_json");
  let rows: RunRow[];
  switch (dist.kind) {
    case "zuweisung":
      rows = all<RunRow>(db, `SELECT ${columns} FROM results r WHERE r.assignment_id = ? ORDER BY r.created_at, r.id`, dist.rowId!);
      break;
    case "hausaufgabe":
      rows = all<RunRow>(db, `SELECT ${columns} FROM results r JOIN assignments a ON a.id = r.assignment_id WHERE a.group_id = ? ORDER BY r.created_at, r.id`, dist.rowId!);
      break;
    case "freigabe-serie":
      rows = all<RunRow>(db, `SELECT ${columns} FROM results r WHERE r.worksheet_id = ? AND r.assignment_id IS NULL ORDER BY r.created_at, r.id`, dist.worksheetId!);
      break;
    default:
      rows = all<RunRow>(db, `SELECT ${columns} FROM results r WHERE r.sheet_id = ? ORDER BY r.created_at, r.id`, dist.sheetId!);
  }
  // Teil-Hausaufgabe: nur Runden der Empfänger
  const own = dist.recipients ? new Set(dist.recipients) : null;
  return rows.filter((row) => studentIds.has(row.user_id) && (!own || own.has(row.user_id)));
}

/** Kinder der Klasse (nur IDs – Namen werden nie geladen) */
export function classStudentIds(db: Db, classId: string): string[] {
  return all<{ user_id: string }>(db, "SELECT user_id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((r) => r.user_id);
}

/** Ein Teil einer Hausaufgabe mit seiner Regel für „erledigt“ (siehe partDone) */
export interface PartRule {
  id: string;
  count: number;
  countBy?: SheetCountBy;
}

/** Teile einer Hausaufgabe (für „erledigt“ je Teil) */
/** Teile einer Hausaufgabe aus mehreren Übungen – ohne ganz zurückgezogene (die Kinder sehen sie nicht; Zählung wie in der App) */
/** Serien-Teil für die Kinder weg: Serie gelöscht oder alle Aufgaben aus zurückgezogenen Übungen (wie partGone in groups.ts) */
function seriesPartGone(db: Db, catalog: BlockCatalog, worksheetId: string): boolean {
  const row = get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", worksheetId);
  if (!row) return true;
  const ids = seriesBlockIds(row.data_json);
  return ids.length > 0 && ids.every((id) => catalog.get(id)?.withdrawn === true);
}

export function groupPartIds(db: Db, groupId: string, catalog?: BlockCatalog): PartRule[] {
  const isGone = (id: string) => catalog?.get(id)?.withdrawn === true;
  return all<{ id: string; count: number; options_json: string | null; block_id: string | null; worksheet_id: string | null }>(db, "SELECT id, count, options_json, block_id, worksheet_id FROM assignments WHERE group_id = ?", groupId)
    .filter((r) => !catalog || (r.worksheet_id ? !seriesPartGone(db, catalog, r.worksheet_id) : !partWithdrawn(isGone, r.block_id, r.options_json)))
    .map((r) => ({ id: r.id, count: r.count, countBy: parseOptions(r.options_json).countBy }));
}

export function className(db: Db, classId: string): { name: string; grade: number | null } {
  return get<{ name: string; grade: number | null }>(db, "SELECT name, COALESCE(grade_override, grade) AS grade FROM classes WHERE id = ?", classId) ?? { name: "?", grade: null };
}
