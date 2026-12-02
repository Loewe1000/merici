// Gemeinsame Umrechnung einer Hausaufgaben-Zeile in die Kinderansicht: Prüfung auf zurückgezogene Übungen,
// spielbare Aufgaben einer Serie und der Vertrag StudentAssignment. Die Kinder-Abfrage jeder App und die
// Kindersicht der Lehrkraft (server/class-preview.ts) benutzen dieselben Funktionen, damit beide nicht auseinanderlaufen.
import type { StudentAssignment } from "@app/src/shared/api-types.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { parseOptions, partDone, partWithdrawn, seriesBlockIds, toAssignment, withdrawnShare, type AssignmentRowWithTitle } from "./domain.ts";

/** Zeile einer Hausaufgabe mit den Feldern, die die Kinderansicht zusätzlich braucht (aus dem JOIN der Abfrage) */
export interface HomeworkRow extends AssignmentRowWithTitle {
  /** data_json der Aufgabenserie (nur kind = "worksheet") */
  ws_data?: string | null;
  /** Unterrichtstage der Klasse (Termin = Tag der Unterrichtsstunde) */
  lesson_days?: string | null;
  /** Name der Lehrkraft, die sie gestellt hat */
  teacher_name?: string | null;
  /** Stand eines Kindes (in der Vorschau 0/null) */
  rounds?: number | null;
  best_score?: number | null;
  tasks?: number | null;
}

/** Ist die Hausaufgabe ganz zurückgezogen? (Serie: alle Aufgaben aus zurückgezogenen Übungen; Block oder Mischung ebenso) */
export function homeworkWithdrawn(catalog: BlockCatalog, row: Pick<HomeworkRow, "kind" | "block_id" | "options_json" | "ws_data">): boolean {
  if (row.kind === "worksheet") {
    const share = withdrawnShare(seriesBlockIds(row.ws_data), catalog);
    return share.total > 0 && share.withdrawn === share.total;
  }
  return partWithdrawn((id) => catalog.get(id)?.withdrawn === true, row.block_id, row.options_json);
}

/** Serie teilweise zurückgezogen: so viele Aufgaben sind tatsächlich spielbar (sonst null) */
export function playableSeriesCount(catalog: BlockCatalog, row: Pick<HomeworkRow, "kind" | "ws_data">): number | null {
  if (row.kind !== "worksheet") return null;
  const share = withdrawnShare(seriesBlockIds(row.ws_data), catalog);
  return share.withdrawn > 0 && share.withdrawn < share.total ? share.total - share.withdrawn : null;
}

/**
 * Hausaufgaben-Zeile als Kinderansicht: Anzeigetitel, Art, Stufe, Anzahl und der Stand (`rounds`, `tasks`, `best_score`).
 * Ohne Stand (Vorschau: 0/0/null) ist `done` false und `solved` fehlt, also „noch nichts gemacht“.
 */
export function toStudentAssignment(row: HomeworkRow, blockTitle: (id: string) => string | undefined, catalog: BlockCatalog): StudentAssignment {
  const playable = playableSeriesCount(catalog, row);
  const rounds = Number(row.rounds ?? 0);
  const tasks = Number(row.tasks ?? 0);
  return {
    ...toAssignment(row, blockTitle),
    done: partDone({ ...parseOptions(row.options_json), count: row.count }, rounds, tasks),
    bestScore: row.best_score === null || row.best_score === undefined ? null : Number(row.best_score),
    rounds,
    ...(rounds > 0 ? { solved: tasks } : {}),
    ...(playable !== null ? { count: playable } : {}),
  };
}
