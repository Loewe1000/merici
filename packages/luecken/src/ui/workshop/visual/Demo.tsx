// Nur Entwicklung (#/dev): Testseite für die Werkstatt-Bausteine mit der Beispielvorlage prozentwert.json.
import { useMemo, useState } from "react";
import example from "../../../content/workshop/examples/prozentwert.json";
import { drawVars, normalizeTemplate, type WorkshopTemplate } from "../../../content/workshop/template";
import { testTemplate } from "@app/src/content/workshop/validate";
import { TaskTemplateEditor, VarsEditor } from "./index";
import type { Tier } from "./util";

export function VisualEditorDemo() {
  const [template, setTemplate] = useState<WorkshopTemplate>(() => normalizeTemplate(example as unknown as WorkshopTemplate));
  const [tier, setTier] = useState<Tier>("simple");
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [seed, setSeed] = useState(1);
  const env = useMemo(() => { try { let s = seed * 9301; return drawVars(template, level, () => ((s = (s * 16807) % 2147483647) / 2147483647)); } catch { return null; } }, [template, level, seed]);
  const report = useMemo(() => { try { return testTemplate(template); } catch (error) { return { error: (error as Error).message }; } }, [template]);
  (window as unknown as { __wv?: unknown }).__wv = { get: () => template, set: setTemplate, setTier, setLevel, report };
  return (
    <main className="page" style={{ maxWidth: 900 }}>
      <h1>Werkstatt-Bausteine</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
        {(["simple", "medium", "expert"] as const).map((t) => <button key={t} type="button" className="wv-btn" aria-pressed={tier === t} data-tier-btn={t} onClick={() => setTier(t)} style={tier === t ? { background: "var(--accent)", color: "#fff" } : undefined}>{{ simple: "Einfach", medium: "Mittel", expert: "Experte" }[t]}</button>)}
        {([1, 2, 3] as const).map((l) => <button key={l} type="button" className="wv-btn" onClick={() => setLevel(l)} style={level === l ? { background: "var(--accent)", color: "#fff" } : undefined}>Stufe {l}</button>)}
        <button type="button" className="wv-btn" onClick={() => setSeed(seed + 1)}>Neues Beispiel</button>
      </div>
      <VarsEditor template={template} onChange={setTemplate} tier={tier} sampleEnv={env} />
      <hr />
      <TaskTemplateEditor template={template} onChange={setTemplate} tier={tier} level={level} sampleEnv={env} />
      <pre id="wv-json" style={{ fontSize: 11, maxHeight: 200, overflow: "auto" }}>{JSON.stringify(report, null, 1).slice(0, 1500)}</pre>
    </main>
  );
}
