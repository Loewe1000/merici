// Filter „Hilfsmittel: alle · ohne · WTR · CAS“ für den Katalog der Lehrkraft (gemerkt im Browser, wie der Niveau-Filter).
// Eine Übung passt, wenn mindestens eine ihrer Stufen dieses Hilfsmittel hat. Übungen ohne Aufgaben fallen bei gesetztem Filter weg.
import { useCallback, useSyncExternalStore } from "react";
import { Calculator } from "lucide-react";
import { getBlockDef } from "@app/src/content";
import { matchesTool, TOOL_LABEL, type Tool } from "../content/tools";
import { type Book, type Chapter } from "../content/types";
import { Select } from "@schule/kern/src/ui/Select";
import { profil } from "@schule/kern/src/shared/profil";

export type ToolFilterValue = Tool | "all";

const KEY = `${profil.storage.dot}.hilfsmittel`;
const listeners = new Set<() => void>();
let current: ToolFilterValue = (() => {
  try { const value = localStorage.getItem(KEY); return value === "none" || value === "wtr" || value === "cas" ? value : "all"; } catch { return "all"; }
})();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function setToolFilter(value: ToolFilterValue) {
  current = value;
  try { localStorage.setItem(KEY, value); } catch { /* ohne Speicher */ }
  listeners.forEach((fn) => fn());
}
export function useToolFilter(): [ToolFilterValue, (value: ToolFilterValue) => void] {
  const value = useSyncExternalStore(subscribe, () => current, () => "all" as ToolFilterValue);
  return [value, useCallback((next: ToolFilterValue) => setToolFilter(next), [])];
}

/** passt die Übung zum Filter? (alle = ja, auch ohne Aufgaben) */
export const blockPassesTool = (blockId: string, tool: ToolFilterValue): boolean => {
  if (tool === "all") return true;
  const def = getBlockDef(blockId);
  return !!def && matchesTool(blockId, tool, def.levels);
};

/** Kapitel mit nur den zum Filter passenden Übungen (leere Abschnitte entfallen; Identität bleibt bei „alle“) */
export function chapterForTool(chapter: Chapter, tool: ToolFilterValue): Chapter {
  if (tool === "all") return chapter;
  const sections = chapter.sections
    .map((section) => ({ ...section, blocks: section.blocks.filter((block) => blockPassesTool(block.id, tool)) }))
    .filter((section) => section.blocks.length > 0);
  return { ...chapter, sections };
}
/** Buch mit nur den zum Filter passenden Kapiteln */
export function bookForTool(book: Book, tool: ToolFilterValue): Book {
  if (tool === "all") return book;
  return { ...book, chapters: book.chapters.map((chapter) => chapterForTool(chapter, tool)).filter((chapter) => chapter.sections.length > 0) };
}

const TOOL_OPTIONS = [
  { value: "all" as ToolFilterValue, label: "Hilfsmittel: alle", short: "Hilfsmittel", text: "Hilfsmittel: alle" },
  { value: "none" as ToolFilterValue, label: TOOL_LABEL.none, text: "ohne Hilfsmittel" },
  { value: "wtr" as ToolFilterValue, label: "WTR (Taschenrechner)", short: "WTR", text: "WTR" },
  { value: "cas" as ToolFilterValue, label: "CAS", text: "CAS" },
];

/** Auswahlfeld „Hilfsmittel“ für Katalog und Auswahlfenster */
export function ToolFilter({ className = "" }: { className?: string }) {
  const [filter, setFilter] = useToolFilter();
  return (
    <Select
      size="sm"
      className={"tool-filter " + className}
      aria-label="Hilfsmittel filtern"
      icon={<Calculator size={18} aria-hidden="true" />}
      highlight={filter !== "all"}
      value={filter}
      onChange={setFilter}
      options={TOOL_OPTIONS}
    />
  );
}
