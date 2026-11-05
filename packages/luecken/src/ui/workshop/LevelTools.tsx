// Hilfsmittel je Stufe (ohne · WTR · CAS) in der Karte „Allgemein“: Segment-Knöpfe, kein natives Auswahlfeld.
import { TOOL_SHORT, TOOL_TEXT, TOOLS, type Tool } from "../../content/tools";
import type { WorkshopTemplate } from "../../content/workshop/template";

type Key = "1" | "2" | "3";

export function toolOf(template: WorkshopTemplate, key: Key): Tool {
  return template.tools?.[key] ?? "none";
}

/** Vorlage mit geändertem Hilfsmittel einer Stufe („ohne“ wird nicht gespeichert) */
export function withTool(template: WorkshopTemplate, key: Key, tool: Tool): WorkshopTemplate {
  const tools: Partial<Record<Key, Tool>> = { ...template.tools };
  if (tool === "none") delete tools[key]; else tools[key] = tool;
  const { tools: _old, ...rest } = template;
  return Object.keys(tools).length ? { ...rest, tools } : rest;
}

export function ToolSeg({ value, onChange, label, disabled }: { value: Tool; onChange: (tool: Tool) => void; label: string; disabled?: boolean }) {
  return (
    <div className="seg ws-tool-seg" role="radiogroup" aria-label={label}>
      {TOOLS.map((tool) => (
        <button key={tool} type="button" role="radio" aria-checked={value === tool} className={value === tool ? "on" : ""} title={TOOL_TEXT[tool]} disabled={disabled} onClick={() => onChange(tool)}>{TOOL_SHORT[tool]}</button>
      ))}
    </div>
  );
}
