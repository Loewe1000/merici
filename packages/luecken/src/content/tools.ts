// Hilfsmittel je Übung und Stufe: ohne Hilfsmittel · wissenschaftlicher Taschenrechner (WTR) · CAS.
// Reines Metadatum (gehört NICHT zur Aufgabe): ändert weder Generatoren noch taskKey. Festgelegt je Übung und Stufe –
// die Lehrkraft wählt beim Freigeben nicht um. Standard ohne Eintrag: „ohne“.
// Die Tabelle steht in tools-table.ts (aus der Einstufung erzeugt, zum Gegenlesen sortiert nach Block-ID).
import { LEVEL_LABELS, type Level } from "@app/src/content/types";
import { TOOLS_TABLE } from "@app/src/content/tools-table";
import { getBlockDef } from "@app/src/content/blocks/index";

export type Tool = "none" | "wtr" | "cas";
export const TOOLS: readonly Tool[] = ["none", "wtr", "cas"];

/** Kurzform (Chips, Filter) */
export const TOOL_SHORT: Record<Tool, string> = { none: "ohne", wtr: "WTR", cas: "CAS" };
/** Langform für die Marke an der Aufgabe (Handy: Kurzform) */
export const TOOL_NAME: Record<Tool, string> = { none: "ohne Taschenrechner", wtr: "Taschenrechner", cas: "CAS" };
/** Anzeige im Aufgabenkopf */
export const TOOL_LABEL: Record<Tool, string> = { none: "ohne Hilfsmittel", wtr: "WTR", cas: "CAS" };
/** Klartext für Tooltip und Screenreader */
export const TOOL_TEXT: Record<Tool, string> = {
  none: "Ohne Hilfsmittel: Kopfrechnen bzw. Rechnen mit Stift und Papier",
  wtr: "Wissenschaftlicher Taschenrechner (WTR) erlaubt",
  cas: "CAS erlaubt (Computeralgebra, z. B. Grafikrechner oder GeoGebra)",
};

/** Eintrag der Tabelle: ein Hilfsmittel für alle Stufen oder je Stufe (fehlende Stufe = ohne) */
export type ToolEntry = Tool | Partial<Record<Level, Tool>>;

/** Hilfsmittel einer Übung auf einer Stufe (Standard „ohne“) */
export function toolFor(blockId: string, level: Level): Tool {
  // Werkstatt-Übungen tragen ihre Hilfsmittel selbst (auch als Ersatz einer eingebauten Übung)
  const own = getBlockDef(blockId)?.tools;
  if (own) return own[level] ?? "none";
  const entry: ToolEntry | undefined = TOOLS_TABLE[blockId];
  if (!entry) return "none";
  return typeof entry === "string" ? entry : entry[level] ?? "none";
}

/** Hilfsmittel einer Übung je Stufe (für die vorhandenen Stufen) */
export function toolsByLevel(blockId: string, levels: readonly Level[]): Partial<Record<Level, Tool>> {
  return Object.fromEntries(levels.map((level) => [level, toolFor(blockId, level)])) as Partial<Record<Level, Tool>>;
}

/** Verschiedene Hilfsmittel einer Übung über ihre Stufen, in der Reihenfolge ohne → WTR → CAS */
export function toolSet(blockId: string, levels: readonly Level[]): Tool[] {
  const used = new Set(levels.map((level) => toolFor(blockId, level)));
  return TOOLS.filter((tool) => used.has(tool));
}

/** Klartext je Stufe, z. B. „leicht: ohne Hilfsmittel · mittel: WTR · schwer: WTR“ (zusammengefasst, wenn alle gleich) */
export function toolsSummary(blockId: string, levels: readonly Level[]): string {
  const set = toolSet(blockId, levels);
  if (set.length === 1) return TOOL_TEXT[set[0]];
  return levels.map((level) => `${LEVEL_LABELS[level]}: ${TOOL_LABEL[toolFor(blockId, level)]}`).join(" · ");
}

/** Passt die Übung zum Filter (mindestens eine Stufe mit diesem Hilfsmittel)? */
export const matchesTool = (blockId: string, tool: Tool | "all", levels: readonly Level[]): boolean =>
  tool === "all" || toolSet(blockId, levels).includes(tool);
