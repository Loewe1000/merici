// Hilfsmittel einer Übung: „ohne Hilfsmittel“ · „WTR“ · „CAS“ (aus src/content/tools.ts, je Übung und Stufe festgelegt).
// „Ohne Hilfsmittel“ ist der Normalfall und wird nirgends gezeigt; nur WTR (grüner Rahmen) und CAS (korallfarbener) erscheinen, als kleines Wort mit Symbol.
import { Calculator } from "lucide-react";
import { getBlockDef } from "@app/src/content";
import { toolFor, toolSet, toolsSummary, TOOL_NAME, TOOL_SHORT, TOOL_TEXT, type Tool } from "../content/tools";
import { type Level } from "../content/types";

/** Ein abweichendes Hilfsmittel als Marke; bei „ohne Hilfsmittel“ nichts. */
export function ToolChip({ tool, bare = false, full = false, className = "" }: { tool: Tool; /** Langform („Taschenrechner“), auf dem Handy trotzdem kurz */ full?: boolean; /** Teil einer Gruppe: Klartext steht am Umschlag */ bare?: boolean; className?: string }) {
  if (tool === "none") return null;
  const title = TOOL_TEXT[tool];
  return (
    <span className={`tool-chip tool-${tool}${full ? " tool-full" : ""} ${className}`} {...(bare ? {} : { role: "img", "aria-label": title, title })}>
      <Calculator size={14} aria-hidden="true" />
      <span className="tool-chip-text tool-chip-short" aria-hidden="true">{TOOL_SHORT[tool]}</span>
      {full && TOOL_NAME[tool] !== TOOL_SHORT[tool] && <span className="tool-chip-text tool-chip-long" aria-hidden="true">{TOOL_NAME[tool]}</span>}
    </span>
  );
}

/**
 * Hilfsmittel einer Übung. Mit level: das der Stufe. Ohne level: alle verwendeten (bei Unterschieden je Stufe, mit Klartext je Stufe im Tooltip).
 */
export function ToolBadge({ blockId, level, full = false, className = "" }: { blockId: string; level?: Level; full?: boolean; className?: string }) {
  if (level) return <ToolChip tool={toolFor(blockId, level)} full={full} className={className} />;
  const levels = getBlockDef(blockId)?.levels ?? [1, 2, 3];
  const set = toolSet(blockId, levels);
  if (set.every((tool) => tool === "none")) return null;
  const summary = toolsSummary(blockId, levels);
  return (
    <span className={"tool-set " + className} role="img" aria-label={summary} title={summary}>
      {set.map((tool) => <ToolChip key={tool} tool={tool} bare />)}
    </span>
  );
}

