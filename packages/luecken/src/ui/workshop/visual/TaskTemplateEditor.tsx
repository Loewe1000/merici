// Visueller Editor für den Inhalt einer Vorlage (template.task bzw. die eigene Aufgabe einer Stufe) – ohne JSON.
import { useMemo } from "react";
import type { Env } from "../../../content/workshop/expr";
import { notationOf } from "../../../content/workshop/notation";
import type { TaskTemplate, WorkshopTemplate } from "../../../content/workshop/template";
import { Btn, DeleteBtn } from "./fields";
import { TaskEditor } from "./steps";
import { Dices } from "lucide-react";
import { EdContext, isObj, useStableEnv, type Ed, type Obj, type Tier } from "./util";

interface TaskTemplateEditorProps {
  template: WorkshopTemplate;
  onChange: (template: WorkshopTemplate) => void;
  tier: Tier;
  level: 1 | 2 | 3;
  sampleEnv: Map<string, unknown> | null;
  /** wechselt in die Stufe „Mittel“ (für den Hinweis im leeren Schritt) */
  onMedium?: () => void;
}

function variableNames(template: WorkshopTemplate, level: number): string[] {
  const own = template.levels?.[String(level) as "1"]?.vars ?? {};
  return ["level", ...new Set([...Object.keys(template.vars ?? {}), ...Object.keys(own)])];
}

export function TaskTemplateEditor({ template, onChange, tier, level, sampleEnv, onMedium }: TaskTemplateEditorProps) {
  const key = String(level) as "1";
  const spec = template.levels?.[key];
  const own = spec?.task;
  const task = (own ?? template.task ?? { steps: [] }) as unknown as Obj;
  // Die Umgebung bleibt dieselbe, solange sich ihr Inhalt nicht ändert – so zeichnen sich unveränderte Teile nicht neu
  const env = useStableEnv(sampleEnv as Env | null);
  const names = variableNames(template, level);
  const namesKey = names.join("\u0001");
  const notation = notationOf(template);
  const ed: Ed = useMemo(() => ({ tier, level, env, names: namesKey.split("\u0001"), notation, onMedium }), [tier, level, env, namesKey, notation, onMedium]);
  const several = Object.keys(template.levels ?? {}).length > 1;

  const setTask = (next: Obj) => {
    if (own) onChange({ ...template, levels: { ...template.levels, [key]: { ...(spec ?? {}), task: next as unknown as TaskTemplate } } });
    else onChange({ ...template, task: next as unknown as TaskTemplate });
  };
  const makeOwn = () => onChange({ ...template, levels: { ...template.levels, [key]: { ...(spec ?? {}), task: JSON.parse(JSON.stringify(task)) as TaskTemplate } } });
  const useShared = () => {
    const levelSpec = { ...(spec ?? {}) }; delete levelSpec.task;
    onChange({ ...template, levels: { ...template.levels, [key]: levelSpec } });
  };

  return (
    <EdContext.Provider value={ed}>
      <div className="wv-root" data-tier={tier}>
        {tier === "simple" && (
          <p className="wv-legend" role="note">
            <span className="wv-vchip static" aria-hidden="true"><Dices size={12} /><span>8</span></span>
            Farbige Felder sind Zufallswerte und ändern sich bei jeder Aufgabe. Gezeigt wird nur ein Beispiel.
          </p>
        )}
        {own && (
          <div className="wv-banner" role="note">
            <span>Stufe {level} hat eine <strong>eigene Aufgabe</strong>. Änderungen hier gelten nur für Stufe {level}{several ? ", nicht für die anderen Stufen" : ""}. Die gemeinsame Aufgabe gilt hier nicht.</span>
            {tier !== "simple" && (template.task
              ? <DeleteBtn text="gemeinsame Aufgabe verwenden" onDelete={useShared} />
              : <span className="wv-muted">(Es gibt keine gemeinsame Aufgabe.)</span>)}
          </div>
        )}
        {!own && several && tier !== "simple" && (
          <div className="wv-banner calm" role="note">
            <span>Diese Aufgabe gilt für <strong>alle Stufen</strong>.</span>
            <Btn onClick={makeOwn}>eigene Aufgabe für Stufe {level}</Btn>
          </div>
        )}
        <TaskEditor task={isObj(task) ? task : { steps: [] }} onChange={setTask} />
      </div>
    </EdContext.Provider>
  );
}
