// Pausierte Runden („Später weitermachen“) und „geschafft“ je Zeile öffentlicher Trainingspläne.
//
// Eine Runde wird ab der ersten Prüfung automatisch gesichert (Zustand als JSON, vom Client erzeugt). Höchstens eine je
// Kind und Quelle, höchstens MAX_PER_CHILD je Kind. Die Stelle wird aus dem Zustand selbst abgeleitet und darf nur
// vorwärts gehen: Aufgabe, Phase (Aufgabe → fertig → ähnliche Aufgabe → fertig), Schritt und Fehlversuche nie zurück, an
// derselben Stelle nie eine andere Aufgabe, und schon gezählte Ergebnisse ändern sich nie (kein Neu-Würfeln, kein
// zurückgegebener Versuch). Pausierte Runden zählen für keine Statistik – erst die abgeschlossene Runde
// (POST /api/results); dabei gelten für die schon gesicherten Aufgaben die Ergebnisse der pausierten Runde (settlePaused),
// nicht die des Clients (sonst: Lösungsweg im einen Tab ansehen, im anderen „sofort richtig“).
// Verfall: freie Runden, Pläne und Serien 14 Tage nach der letzten Änderung; Hausaufgaben erst mit der Hausaufgabe
// (CASCADE beim Löschen).

import { Hono, type Context } from "hono";
import type { AppEnv } from "./api.ts";
import type { PracticeSheet } from "../src/shared/api-types.ts";
import { pausedCounts } from "@schule/kern/server/paused-open.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { all, get, nowIso, run, type Db, type UserRow } from "./db.ts";
import { readyBlock, seriesBlockIds, type BlockCatalog } from "./blocks.ts";
import { blockAssignedToStudent } from "./access.ts";
import { FREI_GESPERRT, freiDarf } from "@schule/kern/server/class-free-practice.ts";
import { sheetSharedWithStudent } from "@schule/kern/server/sheets.ts";
import { studentCanOpenWorksheet } from "./worksheets.ts";
import type { ItemResult, Outcome } from "../src/content/progress.ts";
import { visibleSql } from "@schule/kern/server/audience.ts";
import { partWithdrawn } from "@schule/kern/server/domain.ts";

/** Endung der Quelle eines gemischten Plan-Eintrags (wie MIX_SUFFIX in packages/kern/src/ui/player/pause.tsx) */
export const MIX_SUFFIX = "~mix";

export const PAUSE_DAYS = 14;
/** höchstens so viele pausierte Runden je Kind (die älteste freie fällt dann weg) */
export const MAX_PER_CHILD = 30;
const MAX_STATE = 120 * 1024;
const MAX_DRAFT = 48 * 1024;
const SOURCE_RE = /^(block|hw|plan|series):[^\s\u0000-\u001f]{1,400}$/;
const OUTCOMES: readonly Outcome[] = ["first", "second", "failed"];

export interface PausePos { index: number; phase: number; key: string; step: number; tries: number }

export interface PausedSummary {
  source: string;
  href: string;
  title: string;
  /** Aufgabe, bei der es weitergeht (1-basiert) */
  at: number;
  /** gezählte, fertige Aufgaben */
  done: number;
  count: number;
  createdAt: string;
  updatedAt: string;
  /** verfällt dann (null = Hausaufgabe: erst mit der Hausaufgabe) */
  expiresAt: string | null;
  /** nur gesetzt (true), wenn sich die Aufgaben seitdem geändert haben (Übung zurückgezogen): nicht fortsetzbar, die Karte entfällt */
  changed?: true;
  /** gesichert nach der Prüfung einer Aufgabe: beim Weitermachen steht erst deren Ergebnis da („Nächste Aufgabe“), `at` ist die darauf folgende */
  afterResult?: true;
  /** Runde „bis ich sicher bin“: `count` ist die Obergrenze (bei fertiger Runde = done) */
  open?: true;
}

interface PausedRow {
  user_id: string;
  source: string;
  assignment_id: string | null;
  href: string;
  title: string;
  task_index: number;
  phase: number;
  task_key: string;
  step: number;
  tries: number;
  done: number;
  count: number;
  state_json: string;
  draft_json: string | null;
  created_at: string;
  updated_at: string;
  finished_at: string | null;
}

const cutoff = (now = Date.now()) => new Date(now - PAUSE_DAYS * 86_400_000).toISOString();
/** abgelaufen: keine Hausaufgabe und länger nicht geändert */
const EXPIRED = "assignment_id IS NULL AND updated_at < ?";

/** Spalte finished_at (Abschluss-Marke) auch in Datenbanken, die Schema 21 schon ohne sie hatten */
export function ensurePausedColumns(db: Db) {
  const cols = (db.prepare("PRAGMA table_info(paused_rounds)").all() as { name: string }[]).map((c) => c.name);
  if (cols.length && !cols.includes("finished_at")) db.exec("ALTER TABLE paused_rounds ADD COLUMN finished_at TEXT");
}

/** Abgelaufene pausierte Runden und alte Abschluss-Marken löschen (Haushalt; auch bei jedem Zugriff des Kindes) */
export function purgePausedRounds(db: Db, now = Date.now()): number {
  const expired = Number(db.prepare(`DELETE FROM paused_rounds WHERE finished_at IS NULL AND ${EXPIRED}`).run(cutoff(now)).changes);
  db.prepare("DELETE FROM paused_rounds WHERE finished_at IS NOT NULL AND finished_at < ?").run(new Date(now - 86_400_000).toISOString());
  return expired;
}

/**
 * Vergleich zweier Stellen: > 0 vorwärts, 0 gleich, < 0 rückwärts. null = gleiche Aufgabe/Phase, aber eine andere
 * Aufgabe (neu gewürfelt) – unzulässig.
 */
export function comparePos(next: PausePos, prev: PausePos): number | null {
  if (next.index !== prev.index) return next.index - prev.index;
  if (next.phase !== prev.phase) return next.phase - prev.phase;
  if (next.key !== prev.key) return null;
  if (next.step !== prev.step) return next.step - prev.step;
  return next.tries - prev.tries;
}

const expiresAt = (row: Pick<PausedRow, "assignment_id" | "updated_at">) =>
  row.assignment_id ? null : new Date(Date.parse(row.updated_at) + PAUSE_DAYS * 86_400_000).toISOString();

// Runde „bis ich sicher bin“ (open, count = Obergrenze; bei fertiger Runde alle bisherigen Aufgaben): kern server/paused-open.ts
const summary = (row: PausedRow): PausedSummary => {
  const { count, at, open } = pausedCounts(row);
  return {
    source: row.source, href: row.href, title: row.title, at, done: Number(row.done), count,
    createdAt: row.created_at, updatedAt: row.updated_at, expiresAt: expiresAt(row),
    ...(Number(row.phase) % 2 === 1 && Number(row.done) < count ? { afterResult: true as const } : {}),
    ...(open ? { open: true as const } : {}),
  };
};

const isInt = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

function readPos(value: unknown, count: number): PausePos {
  const pos = value as Partial<PausePos> | null;
  if (!pos || typeof pos !== "object") throw new HttpError(400, "pos fehlt.");
  if (!isInt(pos.index, 0, count - 1)) throw new HttpError(400, "pos.index ist ungültig.");
  if (!isInt(pos.phase, 0, 3)) throw new HttpError(400, "pos.phase ist ungültig.");
  if (typeof pos.key !== "string" || !pos.key || pos.key.length > 80) throw new HttpError(400, "pos.key ist ungültig.");
  if (!isInt(pos.step, 0, 50)) throw new HttpError(400, "pos.step ist ungültig.");
  if (!isInt(pos.tries, 0, 200)) throw new HttpError(400, "pos.tries ist ungültig.");
  return { index: pos.index, phase: pos.phase, key: pos.key, step: pos.step, tries: pos.tries };
}

const rowPos = (row: PausedRow): PausePos => ({ index: Number(row.task_index), phase: Number(row.phase), key: row.task_key, step: Number(row.step), tries: Number(row.tries) });

/**
 * Teil des Zustands, aus dem Stelle und gezählte Ergebnisse folgen (Player-Snapshot, packages/luecken/src/ui/round.ts).
 * v1 (Merici bis Schritt 2): Lückenzustand flach im Player (stepIdx, runs, recorded).
 * v2 (Kern-Player): `v: 2`, Ergebnis der Aufgabe in `result`, Zustand der Übungsansicht in `view` (view.pos {step, tries}).
 * Der Server liest beide Formen dauerhaft (pausierte Hausaufgaben leben lange).
 */
interface StateCore {
  player?: {
    v?: unknown;
    current?: { index?: unknown; twin?: unknown; task?: { key?: unknown } };
    recorded?: unknown;
    stepIdx?: unknown;
    runs?: { errors?: unknown }[];
    result?: unknown;
    view?: { pos?: { step?: unknown; tries?: unknown } };
    record?: { outcomes?: unknown[] };
  };
  logs?: { task?: { key?: unknown } }[];
}

/** Stelle und gezählte Ergebnisse aus dem Zustand, v1 und v2 (null = passt nicht zum Format) */
export function pausePosOf(state: StateCore): { pos: PausePos; outcomes: Outcome[] } | null {
  const player = state?.player;
  const current = player?.current;
  if (!player || !current || !current.task || typeof current.task.key !== "string" || !isInt(current.index, 0, 200)) return null;
  if (!player.record || !Array.isArray(player.record.outcomes)) return null;
  const outcomes = player.record.outcomes;
  if (!outcomes.every((item): item is Outcome => OUTCOMES.includes(item as Outcome))) return null;
  if (player.v === 2) {
    const at = player.view?.pos;
    const step = isInt(at?.step, 0, 50) ? at.step : 0;
    const tries = isInt(at?.tries, 0, 200) ? at.tries : 0;
    // Ergebnis der Aufgabe steht da (geprüft, noch nicht weiter): Phase 1; Zwilling: +2
    return { pos: { index: current.index, phase: (current.twin ? 2 : 0) + (player.result ? 1 : 0), key: current.task.key, step, tries }, outcomes };
  }
  if (!isInt(player.stepIdx, 0, 50) || !Array.isArray(player.runs)) return null;
  const tries = player.runs.reduce<number>((sum, item) => sum + (isInt(item?.errors, 0, 2) ? item.errors : 0), 0);
  const recorded = player.recorded === `${current.index}:${current.task.key}`;
  return { pos: { index: current.index, phase: (current.twin ? 2 : 0) + (recorded ? 1 : 0), key: current.task.key, step: player.stepIdx, tries }, outcomes };
}

function readSource(value: unknown): string {
  if (typeof value !== "string" || !SOURCE_RE.test(value)) throw new HttpError(400, "Die Quelle der Runde ist ungültig.");
  return value;
}

/** Aktuelle (nicht abgelaufene, nicht abgeschlossene) pausierte Runde */
function loadRow(db: Db, userId: string, source: string): PausedRow | undefined {
  const row = get<PausedRow>(db, "SELECT * FROM paused_rounds WHERE user_id = ? AND source = ?", userId, source);
  if (!row || row.finished_at) return undefined;
  if (!row.assignment_id && row.updated_at < cutoff()) {
    run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", userId, source);
    return undefined;
  }
  return row;
}

/**
 * Gibt es die Quelle und darf das Kind sie üben? Liefert die Hausaufgabe (hw:<id>) für CASCADE.
 * plan:<sheetId>:<entryKey> (Plan-IDs können „:“ enthalten, Zeilen nicht) · series:<worksheetId>[:<sheetId>]
 */
function checkSource(db: Db, catalog: BlockCatalog | undefined, userId: string, source: string): string | null {
  const rest = source.slice(source.indexOf(":") + 1);
  if (source.startsWith("hw:")) {
    // Teil-Hausaufgabe: nur für Empfänger (sonst wie nicht vorhanden)
    const ok = get(db, `SELECT 1 FROM assignments a JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ? WHERE a.id = ? AND ${visibleSql("a", "m.user_id")}`, userId, rest);
    if (!ok) throw new HttpError(404, "Diese Hausaufgabe gibt es nicht mehr.");
    return rest;
  }
  if (source.startsWith("block:")) {
    if (catalog && !readyBlock(catalog, rest)) throw new HttpError(404, "Diese Übung gibt es nicht.");
    return null;
  }
  if (source.startsWith("plan:")) {
    const cut = rest.lastIndexOf(":");
    const sheetId = cut > 0 ? rest.slice(0, cut) : "";
    if (!sheetId || cut === rest.length - 1 || !sheetSharedWithStudent(db, sheetId, userId)) throw new HttpError(404, "Diesen Trainingsplan gibt es für dich nicht.");
    return null;
  }
  const cut = rest.indexOf(":");
  const worksheetId = cut > 0 ? rest.slice(0, cut) : rest;
  if (!studentCanOpenWorksheet(db, worksheetId, userId)) throw new HttpError(404, "Diese Aufgabenserie gibt es für dich nicht.");
  return null;
}

/** Alle Aufgaben der Serie stammen aus zurückgezogenen Werkstatt-Übungen (leere Serien zählen nicht) */
function seriesAllWithdrawn(db: Db, catalog: BlockCatalog, worksheetId: string): boolean {
  const row = get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", worksheetId);
  if (!row) return false;
  try {
    const items = (JSON.parse(row.data_json) as { items?: { blockId?: unknown }[] }).items ?? [];
    return items.length > 0 && items.every((item) => typeof item.blockId === "string" && catalog.get(item.blockId)?.withdrawn === true);
  } catch { return false; }
}

/**
 * Gibt es die Übung hinter der Quelle gerade nicht, weil die Werkstatt-Übung zurückgezogen wurde? Dann bleibt die pausierte
 * Runde in der Datenbank (bei erneuter Freigabe ist sie wieder da), erscheint aber nicht und führt nicht in eine Sackgasse.
 */
export function sourceWithdrawn(db: Db, catalog: BlockCatalog | undefined, source: string): boolean {
  if (!catalog) return false;
  const rest = source.slice(source.indexOf(":") + 1);
  const gone = (id: string) => catalog.get(id)?.withdrawn === true;
  if (source.startsWith("block:")) return gone(rest);
  if (source.startsWith("hw:")) {
    const row = get<{ kind: string; block_id: string | null; worksheet_id: string | null; options_json: string | null }>(db, "SELECT kind, block_id, worksheet_id, options_json FROM assignments WHERE id = ?", rest);
    if (!row) return false;
    return row.kind === "worksheet" ? !!row.worksheet_id && seriesAllWithdrawn(db, catalog, row.worksheet_id) : partWithdrawn(gone, row.block_id, row.options_json);
  }
  if (source.startsWith("series:")) {
    const cut = rest.indexOf(":");
    return seriesAllWithdrawn(db, catalog, cut > 0 ? rest.slice(0, cut) : rest);
  }
  if (source.startsWith("plan:")) {
    const entry = rest.slice(rest.lastIndexOf(":") + 1);
    if (entry.startsWith("serie:")) return seriesAllWithdrawn(db, catalog, entry.slice(6));
    const ids = entry.replace(MIX_SUFFIX, "").split(",").filter(Boolean);
    return ids.length > 0 && ids.every(gone);
  }
  return false;
}

/** Aufgabenserie hinter der Quelle (series:…, Hausaufgabe mit Serie, Planzeile „serie:…“), sonst null */
function sourceWorksheetId(db: Db, source: string): string | null {
  const rest = source.slice(source.indexOf(":") + 1);
  if (source.startsWith("series:")) { const cut = rest.indexOf(":"); return cut > 0 ? rest.slice(0, cut) : rest; }
  if (source.startsWith("hw:")) return get<{ worksheet_id: string | null }>(db, "SELECT worksheet_id FROM assignments WHERE id = ? AND kind = 'worksheet'", rest)?.worksheet_id ?? null;
  if (source.startsWith("plan:")) { const entry = rest.slice(rest.lastIndexOf(":") + 1); return entry.startsWith("serie:") ? entry.slice(6) : null; }
  return null;
}

/**
 * Lässt sich die gesicherte Runde nicht mehr so fortsetzen, wie sie liegt? Dann zeigt der Client sie nicht als „Weiter bei …“
 * und beginnt beim Öffnen neu (mit einem Satz dazu): Eine Serie hat jetzt eine andere Zahl spielbarer Aufgaben (Übung zurückgezogen
 * oder Serie geändert) bzw. eine gemischte Runde enthält Aufgaben einer inzwischen zurückgezogenen Übung. Beides prüft der
 * Client beim Öffnen (valid in PauseGate) mit denselben Regeln. Bei erneuter Freigabe ist die Runde wieder fortsetzbar.
 */
export function roundChanged(db: Db, catalog: BlockCatalog | undefined, row: Pick<PausedRow, "source" | "count" | "state_json">): boolean {
  if (!catalog) return false;
  const worksheetId = sourceWorksheetId(db, row.source);
  if (worksheetId) {
    const ids = seriesBlockIds(get<{ data_json: string }>(db, "SELECT data_json FROM worksheets WHERE id = ?", worksheetId)?.data_json);
    return ids.length > 0 && ids.filter((id) => !!readyBlock(catalog, id)).length !== Number(row.count);
  }
  // gemischter Eintrag: die Übungsmenge steht im Schlüssel – ist eine davon nicht mehr verfügbar, gilt die Pause als geändert
  if (row.source.startsWith("plan:") && row.source.endsWith(MIX_SUFFIX)) {
    const ids = row.source.slice(row.source.lastIndexOf(":") + 1, -MIX_SUFFIX.length).split(",").filter(Boolean);
    if (ids.some((id) => !readyBlock(catalog, id))) return true;
  }
  // gemischte Runde (Plan-Eintrag oder gemischter Teil einer Plan-Hausaufgabe): die gesicherte Reihenfolge (order) nennt die Übungen
  if ((row.source.startsWith("plan:") || row.source.startsWith("hw:")) && row.state_json.includes('"order":[')) {
    try {
      const order = (JSON.parse(row.state_json) as { session?: { order?: unknown } }).session?.order;
      return Array.isArray(order) && order.some((id) => typeof id === "string" && !readyBlock(catalog, id));
    } catch { return false; }
  }
  return false;
}

/** Stelle eines Plan-Eintrags („0-2“) aus der Adresse einer Pause */
const slotOf = (href: string): string | null => /\/e\/(\d+-\d+)\//.exec(href)?.[1] ?? null;

/** Alte, nicht mehr fortsetzbare Pausen derselben Plan-Stelle (anderer Schlüssel, weil sich die Übungen geändert haben) löschen */
export function dropStaleSlot(db: Db, catalog: BlockCatalog | undefined, userId: string, source: string, href: string): number {
  const slot = slotOf(href);
  if (!slot || !catalog) return 0;
  const prefix = source.slice(0, source.lastIndexOf(":") + 1);
  let dropped = 0;
  for (const row of all<PausedRow>(db, "SELECT * FROM paused_rounds WHERE user_id = ? AND finished_at IS NULL AND source != ?", userId, source)) {
    if (!row.source.startsWith(prefix) || slotOf(row.href) !== slot || !roundChanged(db, catalog, row)) continue;
    run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", userId, row.source);
    dropped++;
  }
  return dropped;
}

/** Quelle einer fertigen Runde (wie pauseSource in packages/kern/src/ui/player/pause.tsx) */
export function resultSource(input: { kind?: unknown; blockId?: unknown; worksheetId?: unknown; assignmentId?: unknown; sheetId?: unknown; entryKey?: unknown; mix?: unknown; mixEntry?: unknown }): string | null {
  const str = (value: unknown) => (typeof value === "string" && value ? value : null);
  const assignmentId = str(input.assignmentId);
  const sheetId = str(input.sheetId);
  if (assignmentId) return "hw:" + assignmentId;
  if (input.kind === "worksheet") {
    const worksheetId = str(input.worksheetId);
    return worksheetId ? "series:" + worksheetId + (sheetId ? ":" + sheetId : "") : null;
  }
  if (sheetId) {
    const entry = str(input.entryKey) ?? str(input.blockId);
    // gemischter Eintrag (auch auf eine Übung geschrumpft): eigene Quelle, nicht die des Einzeleintrags
    const mixed = Array.isArray(input.mix) || input.mixEntry === true;
    return entry ? `plan:${sheetId}:${entry}${mixed ? MIX_SUFFIX : ""}` : null;
  }
  // gemischte Runde ohne Plan und Hausaufgabe („Runde für heute“, Kapitel gemischt): nicht pausierbar, also keine Quelle. Sonst würde sie die
  // pausierte Runde ihrer ersten Übung abschließen
  if (Array.isArray(input.mix)) return null;
  const blockId = str(input.blockId);
  return blockId && input.kind !== "worksheet" ? "block:" + blockId : null;
}

/**
 * Fertige Runde gegen die pausierte Runde derselben Quelle abgleichen: Für die schon gesicherten Aufgaben gelten deren
 * Ergebnisse (nicht die des Clients). Liegt der Client hinter der pausierten Runde zurück (anderes Fenster ist weiter),
 * wird das Ergebnis abgelehnt – und die pausierte Runde bleibt. Liefert eine Funktion, die nach dem Speichern die
 * pausierte Runde als abgeschlossen markiert (null = es gibt keine passende).
 */
/**
 * `round`: Positionen der übergebenen Aufgaben in der ganzen Runde des Kindes und deren Länge – Aufgaben zurückgezogener
 * Übungen und „Ähnliche Aufgaben“ fallen vorher weg, verglichen und übernommen wird trotzdem je ursprünglicher Position.
 */
export function settlePaused(db: Db, userId: string, source: string | null, items: ItemResult[], clientLog: unknown, round?: { positions: number[]; total: number }): { items: ItemResult[]; finish: (() => void) | null; duplicate?: true } {
  if (!source) return { items, finish: null };
  const row = loadRow(db, userId, source);
  if (!row) {
    // dieselbe Runde ist auf einem anderen Gerät schon abgeschlossen (Abschluss-Marke, gleiche Quelle, gleiche erste Aufgabe): nicht noch einmal werten
    const done = get<PausedRow>(db, "SELECT * FROM paused_rounds WHERE user_id = ? AND source = ? AND finished_at IS NOT NULL", userId, source);
    const clientFirst = Array.isArray(clientLog) ? (clientLog[0] as { task?: { key?: unknown } } | null | undefined)?.task?.key : undefined;
    // nur kurz nach dem Abschluss (6 h): später ist eine Runde mit zufällig gleicher erster Aufgabe eine neue Runde
    const recent = done?.finished_at ? Date.now() - Date.parse(done.finished_at) < 6 * 3600_000 : false;
    if (done && recent && typeof clientFirst === "string") {
      let doneFirst: unknown;
      try { doneFirst = (JSON.parse(done.state_json) as StateCore).logs?.[0]?.task?.key; } catch { doneFirst = undefined; }
      if (doneFirst === clientFirst) return { items, finish: null, duplicate: true };
    }
    return { items, finish: null };
  }
  let state: StateCore = {};
  try { state = JSON.parse(row.state_json) as StateCore; } catch { /* altes/kaputtes Format: nur „nicht zurück“ */ }
  const facts = pausePosOf(state);
  // eine andere Runde derselben Quelle (z. B. ohne Verbindung neu begonnen): die pausierte bleibt unberührt
  const pausedFirst = state.logs?.[0]?.task?.key;
  const clientFirst = Array.isArray(clientLog) ? (clientLog[0] as { task?: { key?: unknown } } | undefined)?.task?.key : undefined;
  if (typeof pausedFirst === "string" && typeof clientFirst === "string" && pausedFirst !== clientFirst) return { items, finish: null };
  if ((round?.total ?? items.length) < Number(row.done)) throw new HttpError(409, "Diese Runde läuft in einem anderen Fenster weiter.");
  const outcomes = facts?.outcomes ?? [];
  const settled = items.map((item, index) => {
    const at = round ? round.positions[index] : index;
    return at < outcomes.length ? { ...item, outcome: outcomes[at] } : item;
  });
  const finish = () => {
    // Abschluss-Marke statt Löschen: ein verspätetes Sichern der letzten Aufgabe legt die Runde so nicht neu an
    run(db, "UPDATE paused_rounds SET finished_at = ?, draft_json = NULL WHERE user_id = ? AND source = ?", nowIso(), userId, source);
  };
  return { items: settled, finish };
}

/**
 * Für die Lehrkraft: angefangene (pausierte) Hausaufgaben-Runden je Zuweisung und Kind → fertige Aufgaben, Anzahl, seit.
 * Mit `catalog`: Runden, die das Kind nicht fortsetzen kann (Übung zurückgezogen, Aufgaben geändert), zählen nicht als „angefangen“ –
 * wie die Karte beim Kind, das beim Öffnen neu beginnt.
 */
export function pausedByAssignment(db: Db, assignmentIds: readonly string[], catalog?: BlockCatalog): Map<string, Record<string, { done: number; count: number; since: string; what?: string }>> {
  const out = new Map<string, Record<string, { done: number; count: number; since: string; what?: string }>>();
  if (!assignmentIds.length) return out;
  const rows = all<{ assignment_id: string; user_id: string; done: number; count: number; created_at: string; source: string; state_json: string; title: string }>(
    db,
    `SELECT assignment_id, user_id, done, count, created_at, source, state_json, title FROM paused_rounds
     WHERE assignment_id IN (${assignmentIds.map(() => "?").join(", ")}) AND finished_at IS NULL`,
    ...assignmentIds,
  );
  for (const row of rows) {
    if (catalog && (sourceWithdrawn(db, catalog, row.source) || roundChanged(db, catalog, row))) continue;
    const entry = out.get(row.assignment_id) ?? {};
    entry[row.user_id] = { done: Number(row.done), count: Number(row.count), since: row.created_at, ...(row.title ? { what: row.title } : {}) };
    out.set(row.assignment_id, entry);
  }
  return out;
}

function requireStudent(c: Context<AppEnv>): UserRow {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
  // Lehrkräfte (Ausprobieren) pausieren nie auf dem Server – ihre Runden zählen nicht
  if (user.role !== "student") throw new HttpError(403, "Nur Schüler:innen können Runden pausieren.");
  return user;
}

async function body(c: Context): Promise<Record<string, unknown>> {
  let value: unknown;
  try { value = await c.req.json(); } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON-Objekt.");
  return value as Record<string, unknown>;
}

export function pausedRoutes({ db, catalog, builtinSheets = [] }: { db: Db; catalog?: BlockCatalog; builtinSheets?: readonly PracticeSheet[] }) {
  ensurePausedColumns(db);
  const app = new Hono<AppEnv>();

  /** alle pausierten Runden des Kindes (ohne Zustand) – für die Karten „Weiter bei Aufgabe 4 von 6“ */
  app.get("/", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "student") return c.json([] as PausedSummary[]);
    run(db, `DELETE FROM paused_rounds WHERE user_id = ? AND finished_at IS NULL AND ${EXPIRED}`, user.id, cutoff());
    // Hausaufgabe, die nicht (mehr) für das Kind gilt (Kinder geändert): Runde bleibt liegen, erscheint aber nicht
    const rows = all<PausedRow>(
      db,
      `SELECT * FROM paused_rounds p WHERE p.user_id = ? AND p.finished_at IS NULL
         AND (p.assignment_id IS NULL OR EXISTS (SELECT 1 FROM assignments a WHERE a.id = p.assignment_id AND ${visibleSql("a", "p.user_id")}))
       ORDER BY p.updated_at DESC`,
      user.id,
    );
    // Runden zurückgezogener Werkstatt-Übungen bleiben liegen, erscheinen aber nicht
    // geänderte Aufgaben (nur ein Teil der Übungen zurückgezogen): mit Kennzeichen – Karten zeigen sie nicht, beim Öffnen wird neu begonnen
    return c.json(rows.filter((row) => !sourceWithdrawn(db, catalog, row.source)).map((row): PausedSummary => (roundChanged(db, catalog, row) ? { ...summary(row), changed: true } : summary(row))));
  });

  /** eine pausierte Runde samt Zustand (?source=…); 404 = keine */
  app.get("/one", (c) => {
    const user = requireStudent(c);
    const source = readSource(c.req.query("source"));
    const row = loadRow(db, user.id, source);
    if (!row || sourceWithdrawn(db, catalog, source)) throw new HttpError(404, "Keine pausierte Runde.");
    let state: unknown = null;
    try { state = JSON.parse(row.state_json); } catch { state = null; }
    let draft: unknown = null;
    if (row.draft_json) {
      try {
        const parsed = JSON.parse(row.draft_json) as { pos?: PausePos; inputs?: unknown };
        // Eingaben gelten nur an genau der gesicherten Stelle
        if (parsed.pos && comparePos(parsed.pos, rowPos(row)) === 0) draft = parsed.inputs ?? null;
      } catch { draft = null; }
    }
    return c.json({ ...summary(row), ...(roundChanged(db, catalog, row) ? { changed: true as const } : {}), pos: rowPos(row), state, draft });
  });

  /** Zustand sichern (nur vorwärts); legt die pausierte Runde an, falls es noch keine gibt */
  app.put("/", async (c) => {
    const user = requireStudent(c);
    const input = await body(c);
    const source = readSource(input.source);
    if (typeof input.href !== "string" || !input.href.startsWith("#/") || input.href.length > 500) throw new HttpError(400, "href ist ungültig.");
    const title = typeof input.title === "string" ? input.title.replace(/\s+/g, " ").trim().slice(0, 160) : "";
    if (!isInt(input.count, 1, 60)) throw new HttpError(400, "count ist ungültig.");
    const count = input.count;
    const pos = readPos(input.pos, count);
    if (!isInt(input.done, 0, count)) throw new HttpError(400, "done ist ungültig.");
    const done = input.done;
    // fertige Aufgaben passen zur Stelle: vor Aufgabe i sind i fertig, nach ihrer Prüfung i + 1
    if (done !== pos.index + (pos.phase >= 1 ? 1 : 0)) throw new HttpError(400, "done passt nicht zur Stelle.");
    if (input.state === null || typeof input.state !== "object") throw new HttpError(400, "state fehlt.");
    const stateJson = JSON.stringify(input.state);
    if (stateJson.length > MAX_STATE) throw new HttpError(413, "Der Zustand der Runde ist zu groß.");
    // Stelle und Ergebnisse stehen im Zustand selbst – sie müssen zur angegebenen Stelle passen
    const facts = pausePosOf(input.state as StateCore);
    if (!facts || comparePos(facts.pos, pos) !== 0 || facts.outcomes.length !== done) throw new HttpError(400, "Der Zustand passt nicht zur Stelle.");
    // Übung während des Übens zurückgezogen: nichts mehr sichern, das Kind bekommt aber keine Fehlermeldung
    if (sourceWithdrawn(db, catalog, source)) return c.json({ ok: true as const, at: Math.min(count, done + 1) });
    const assignmentId = checkSource(db, catalog, user.id, source);
    // freie Runde einer Übung, die für die Klasse nicht zum freien Üben freigegeben ist (Zugewiesenes bleibt erreichbar)
    if (catalog && source.startsWith("block:")) {
      const block = catalog.get(source.slice("block:".length));
      if (block && !freiDarf(db, user, block, catalog, (d, u, b) => blockAssignedToStudent(d, u, b, builtinSheets))) throw new HttpError(403, FREI_GESPERRT);
    }
    const now = nowIso();
    let existing = loadRow(db, user.id, source);
    // nicht mehr fortsetzbare Runde (Aufgaben geändert): eine neue Runde ersetzt sie, kein „anderes Fenster“ (409)
    if (existing && roundChanged(db, catalog, existing)) {
      run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", user.id, source);
      existing = undefined;
    }
    // Plan-Eintrag mit anderem Schlüssel an derselben Stelle (Übung in einer Mischrunde zurückgezogen): die alte, nicht mehr
    // fortsetzbare Pause verfällt mit dem Start der neuen – sonst erscheint sie nach einer erneuten Freigabe wieder
    if (source.startsWith("plan:")) dropStaleSlot(db, catalog, user.id, source, input.href);
    const finished = get<PausedRow>(db, "SELECT * FROM paused_rounds WHERE user_id = ? AND source = ? AND finished_at IS NOT NULL", user.id, source);
    if (existing) {
      if (Number(existing.count) !== count) throw new HttpError(409, "Es gibt schon eine andere pausierte Runde.");
      // Rundenzugehörigkeit: eine NEUE Runde derselben Quelle (andere erste Aufgabe, z. B. auf einem zweiten Gerät begonnen)
      // überschreibt die gesicherte nicht – wie beim Abrechnen (settlePaused) entscheidet die erste Aufgabe
      let storedFirst: unknown;
      let newFirst: unknown;
      try { storedFirst = (JSON.parse(existing.state_json) as StateCore).logs?.[0]?.task?.key; } catch { storedFirst = undefined; }
      try { newFirst = (JSON.parse(stateJson) as StateCore).logs?.[0]?.task?.key; } catch { newFirst = undefined; }
      if (typeof storedFirst === "string" && typeof newFirst === "string" && storedFirst !== newFirst) throw new HttpError(409, "Diese Runde läuft schon in einem anderen Fenster.");
      const order = comparePos(pos, rowPos(existing));
      if (order === null || order < 0 || done < Number(existing.done)) throw new HttpError(409, "Die Runde ist schon weiter.");
      // schon gezählte Ergebnisse bleiben, wie sie sind
      let before: Outcome[] = [];
      try { before = pausePosOf(JSON.parse(existing.state_json) as StateCore)?.outcomes ?? []; } catch { before = []; }
      if (before.some((outcome, index) => facts.outcomes[index] !== outcome)) throw new HttpError(409, "Die Runde ist schon weiter.");
      run(
        db,
        `UPDATE paused_rounds SET href = ?, title = ?, task_index = ?, phase = ?, task_key = ?, step = ?, tries = ?, done = ?,
           state_json = ?, draft_json = NULL, updated_at = ? WHERE user_id = ? AND source = ?`,
        input.href, title, pos.index, pos.phase, pos.key, pos.step, pos.tries, done, stateJson, now, user.id, source,
      );
    } else {
      // gerade abgeschlossen: ein verspätetes Sichern derselben (fertigen) Runde legt sie nicht neu an
      // (eine neue Runde beginnt mit 0 bzw. 1 fertigen Aufgaben, die alte stand weiter)
      if (finished && done > 1 && done >= Number(finished.done) && Number(finished.count) === count) throw new HttpError(409, "Diese Runde ist schon fertig.");
      // dieselbe Runde, auf einem anderen Gerät gerade beendet (gleiche erste Aufgabe, gleiche Länge, innerhalb von 6 h): nicht
      // neu anlegen – sonst würde sie hier ein zweites Mal gewertet
      // (nur wenn hier schon mehr als eine Aufgabe fertig ist – eine wirklich neue Runde sichert vorher schon mit 0 bzw. 1)
      if (finished && done > 1 && Number(finished.count) === count && finished.finished_at && Date.now() - Date.parse(finished.finished_at) < 6 * 3600_000) {
        let finishedFirst: unknown;
        let newFirst: unknown;
        try { finishedFirst = (JSON.parse(finished.state_json) as StateCore).logs?.[0]?.task?.key; } catch { finishedFirst = undefined; }
        try { newFirst = (JSON.parse(stateJson) as StateCore).logs?.[0]?.task?.key; } catch { newFirst = undefined; }
        if (typeof finishedFirst === "string" && finishedFirst === newFirst) throw new HttpError(409, "Diese Runde ist schon fertig.");
      }
      // höchstens MAX_PER_CHILD je Kind: die älteste freie (nicht Hausaufgabe) fällt weg
      const others = all<{ source: string; assignment_id: string | null }>(
        db, "SELECT source, assignment_id FROM paused_rounds WHERE user_id = ? AND finished_at IS NULL AND source <> ? ORDER BY updated_at ASC", user.id, source,
      );
      if (others.length >= MAX_PER_CHILD) {
        const oldest = others.find((row) => !row.assignment_id);
        if (!oldest) throw new HttpError(429, "Zu viele angefangene Runden.");
        run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", user.id, oldest.source);
      }
      run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", user.id, source);
      run(
        db,
        `INSERT INTO paused_rounds (user_id, source, assignment_id, href, title, task_index, phase, task_key, step, tries, done, count, state_json, draft_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        user.id, source, assignmentId, input.href, title, pos.index, pos.phase, pos.key, pos.step, pos.tries, done, count, stateJson, now, now,
      );
    }
    return c.json({ ok: true as const, at: Math.min(count, done + 1) });
  });

  /** Eingaben der laufenden Aufgabe (klein; auch beim Verlassen der Seite) – nur an genau der gesicherten Stelle */
  app.put("/draft", async (c) => {
    const user = requireStudent(c);
    const input = await body(c);
    const source = readSource(input.source);
    const row = loadRow(db, user.id, source);
    if (!row) throw new HttpError(404, "Keine pausierte Runde.");
    if (sourceWithdrawn(db, catalog, source)) return c.json({ ok: true as const });
    const pos = readPos(input.pos, Number(row.count));
    if (comparePos(pos, rowPos(row)) !== 0) throw new HttpError(409, "Die Runde steht woanders.");
    const draftJson = JSON.stringify({ pos, inputs: input.inputs ?? null });
    if (draftJson.length > MAX_DRAFT) throw new HttpError(413, "Die Eingaben sind zu groß.");
    run(db, "UPDATE paused_rounds SET draft_json = ?, updated_at = ? WHERE user_id = ? AND source = ?", draftJson, nowIso(), user.id, source);
    return c.json({ ok: true as const });
  });

  /** „Runde löschen“ (?source=…) */
  app.delete("/", (c) => {
    const user = requireStudent(c);
    const source = readSource(c.req.query("source"));
    run(db, "DELETE FROM paused_rounds WHERE user_id = ? AND source = ?", user.id, source);
    return c.json({ ok: true as const });
  });

  return app;
}

// ---------------------------------------------------------------------------
// „Geschafft“ je Zeile öffentlicher Trainingspläne (angemeldete Kinder; vorher nur localStorage des Geräts)

const PLAN_KEY_RE = /^[A-Za-z0-9._:-]{1,160}$/;

function readPlanKey(value: string | undefined): string {
  if (!value || !PLAN_KEY_RE.test(value)) throw new HttpError(400, "Der Plan ist ungültig.");
  return value;
}

function readEntryKey(value: unknown): string {
  if (typeof value !== "string" || !value || value.length > 600 || /[\u0000-\u001f]/.test(value)) throw new HttpError(400, "Die Zeile ist ungültig.");
  return value;
}

function planDone(db: Db, userId: string, planKey: string): Record<string, number> {
  const rows = all<{ entry_key: string; tasks: number }>(db, "SELECT entry_key, tasks FROM plan_done WHERE user_id = ? AND plan_key = ?", userId, planKey);
  return Object.fromEntries(rows.map((row) => [row.entry_key, Number(row.tasks)]));
}

export function planDoneRoutes({ db }: { db: Db }) {
  const app = new Hono<AppEnv>();

  app.get("/:plan", (c) => {
    const user = requireStudent(c);
    return c.json(planDone(db, user.id, readPlanKey(c.req.param("plan"))));
  });

  /** Runde fertig: Aufgaben zur Zeile addieren */
  app.post("/:plan", async (c) => {
    const user = requireStudent(c);
    const planKey = readPlanKey(c.req.param("plan"));
    const input = await body(c);
    const entryKey = readEntryKey(input.entryKey);
    if (!isInt(input.tasks, 1, 60)) throw new HttpError(400, "tasks ist ungültig.");
    run(
      db,
      `INSERT INTO plan_done (user_id, plan_key, entry_key, tasks, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, plan_key, entry_key) DO UPDATE SET tasks = MIN(tasks + excluded.tasks, 100000), updated_at = excluded.updated_at`,
      user.id, planKey, entryKey, input.tasks, nowIso(),
    );
    return c.json(planDone(db, user.id, planKey));
  });

  /** Stand vom Gerät übernehmen (einmalig, beim ersten Laden): je Zeile das Größere */
  app.post("/:plan/import", async (c) => {
    const user = requireStudent(c);
    const planKey = readPlanKey(c.req.param("plan"));
    const input = await body(c);
    const entries = input.entries;
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) throw new HttpError(400, "entries fehlt.");
    const list = Object.entries(entries as Record<string, unknown>);
    if (list.length > 300) throw new HttpError(400, "Zu viele Zeilen.");
    const now = nowIso();
    for (const [key, tasks] of list) {
      if (!isInt(tasks, 1, 100000)) continue;
      const entryKey = readEntryKey(key);
      run(
        db,
        `INSERT INTO plan_done (user_id, plan_key, entry_key, tasks, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (user_id, plan_key, entry_key) DO UPDATE SET tasks = MAX(tasks, excluded.tasks), updated_at = excluded.updated_at`,
        user.id, planKey, entryKey, tasks, now,
      );
    }
    return c.json(planDone(db, user.id, planKey));
  });

  return app;
}
