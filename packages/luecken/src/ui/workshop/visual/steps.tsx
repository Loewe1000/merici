// Die Aufgabe: Situation (intro) und Schritte mit Arbeitsauftrag, Inhalt, Tipp, Lösung und Lösungsweg.
import { memo, useMemo, type ReactNode } from "react";
import { Btn, DeleteBtn, ExprField, Row, TextField } from "./fields";
import { FormulaField, notationName } from "./formula";
import { GenericProps } from "./generic";
import { ArrayEditor, CondBar } from "./list";
import { ContentList } from "./nodes";
import { PlaceholderText } from "./PlaceholderText";
import { Safe } from "../Safe";
import { canStructure, isExpert, isObj, isStr, useEd, type Obj, EdContext } from "./util";

const newStep = (): Obj => ({
  instruction: "",
  // Tipp und Lösung beginnen leer (die Vorgaben stehen nur als grauer Platzhaltertext); die Darstellung wählt die Lehrkraft selbst
  // (sonst bliebe ein ungewolltes Zahlenfeld stehen, das bei Auswahl oder Formel als „Antwort fehlt“ auffällt)
  content: [],
});
const INSTRUCTION_PLACEHOLDER = "z. B. Rechne aus.";
const HINT_PLACEHOLDER = "Überlege, womit du anfängst.";
const EXPLANATION_PLACEHOLDER = "So kommst du auf die Lösung.";

const asContent = (v: unknown): Obj[] => (Array.isArray(v) ? (v as Obj[]) : []);

/** Bereich ohne Antwortfelder (Situation, Bilder zu Tipp und Lösungsweg) */
function NoGaps({ children }: { children: ReactNode }) {
  const ed = useEd();
  const value = useMemo(() => ({ ...ed, noGaps: true }), [ed]);
  return <EdContext.Provider value={value}>{children}</EdContext.Provider>;
}

export function TaskEditor({ task, onChange }: { task: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const steps = Array.isArray(task.steps) ? (task.steps as Obj[]) : [];
  const intro = asContent(task.intro);
  return (
    <div className="wv-task">
      <section className="wv-intro" aria-label="Situation">
        <h3 className="wv-h">Situation</h3>
        <p className="wv-help">Steht über allen Schritten, ohne Antwortfelder.</p>
        <NoGaps>
          <ContentList label="Situation" noGaps items={intro} onChange={(next) => onChange(next.length ? { ...task, intro: next } : withoutKey(task, "intro"))} empty="Keine Situation. Die Aufgabe beginnt gleich mit dem ersten Schritt." />
        </NoGaps>
      </section>
      <ArrayEditor<Obj>
        items={steps}
        minItems={1}
        title={(i) => <h3 className="wv-h">Schritt {i + 1}</h3>}
        add={[{ key: "s", label: "Schritt hinzufügen", make: newStep }]}
        makeEach={() => ({ $each: "range(1, 2)", as: "k", do: newStep() })}
        onChange={(next) => onChange({ ...task, steps: next })}
        renderItem={(step, i, set) => <Safe what={`Schritt ${i + 1}`} value={step} compact><StepEditor step={step} index={i} onChange={set} /></Safe>}
      />
      {isExpert(ed.tier) && <GenericProps value={task} exclude={["intro", "steps"]} onChange={onChange} title="Weitere Eigenschaften der Aufgabe" />}
    </div>
  );
}

function withoutKey(obj: Obj, key: string): Obj { const next = { ...obj }; delete next[key]; return next; }

const StepEditor = memo(function StepEditor({ step, index, onChange }: { step: Obj; index: number; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const expert = isExpert(ed.tier);
  const set = (key: string, value: unknown) => onChange({ ...step, [key]: value });
  const setOpt = (key: string, value: unknown) => onChange(value === "" || value === undefined ? withoutKey(step, key) : { ...step, [key]: value });
  const simple = ed.tier === "simple";
  return (
    <div className="wv-step">
      <Row label="Arbeitsauftrag" hint="was die Schüler:in tun soll" stack>
        <PlaceholderText multiline placeholder={INSTRUCTION_PLACEHOLDER} aria-label={`Schritt ${index + 1}: Arbeitsauftrag`} value={isStr(step.instruction) ? step.instruction : ""} locked={simple} onChange={(v) => set("instruction", v)} />
      </Row>
      <ContentList label={`Schritt ${index + 1}`} items={asContent(step.content)} minItems={1} empty={simple
          ? <>Noch keine Darstellung. Darstellungen (Text mit Feldern, Auswahl, Formel …) lassen sich ab der Stufe „Mittel“ hinzufügen. Ohne Darstellung hat der Schritt keine Aufgabe.{ed.onMedium && <> <button type="button" className="link-button" onClick={ed.onMedium}>In Mittel wechseln</button></>}</>
          : "Noch keine Darstellung. Wähle unten „Darstellung hinzufügen“ (Text mit Feldern, Auswahl, Formel …). Ohne Darstellung hat der Schritt keine Aufgabe."} onChange={(next) => set("content", next)} />
      <details className="wv-details" open>
        <summary>Tipp, Lösung und Lösungsweg</summary>
        <Row label="Tipp" hint="verrät die Lösung nicht" stack>
          <PlaceholderText multiline placeholder={HINT_PLACEHOLDER} aria-label="Tipp" value={isStr(step.hint) ? step.hint : ""} locked={simple} onChange={(v) => set("hint", v)} />
        </Row>
        <Row label="Kurze Lösung" hint="eine Zeile" stack>
          <PlaceholderText multiline placeholder={EXPLANATION_PLACEHOLDER} aria-label="Kurze Lösung" value={isStr(step.explanation) ? step.explanation : ""} locked={simple} onChange={(v) => set("explanation", v)} />
        </Row>
        <WorkedEditor lines={Array.isArray(step.worked) ? (step.worked as Obj[]) : []} hasKey={"worked" in step} onChange={(next) => setOpt("worked", next.length ? next : undefined)} />
        {expert && (
          <>
            <Row label="Bild zum zweiten Tipp" hint="ohne Felder und ohne Lösung" stack>
              <NoGaps>
                <ContentList label="Bild zum Tipp" noGaps items={asContent(step.hintShow)} onChange={(next) => setOpt("hintShow", next.length ? next : undefined)} empty="Kein Bild." />
              </NoGaps>
            </Row>
            <FullWay step={step} onChange={onChange} />
          </>
        )}
      </details>
      {expert && <CondBar value={step} onChange={onChange} what="Dieser Schritt" />}
      {expert && <GenericProps value={step} exclude={["instruction", "content", "hint", "explanation", "worked", "hintShow", "fullWay"]} onChange={onChange} title="Weitere Eigenschaften des Schritts" />}
    </div>
  );
});

function FullWay({ step, onChange }: { step: Obj; onChange: (next: Obj) => void }) {
  const ed = useEd();
  const way = isObj(step.fullWay) ? step.fullWay : null;
  if (!way) return <Btn icon onClick={() => onChange({ ...step, fullWay: { math: "", steps: 1 } })}>Gesamtlösung als Formel</Btn>;
  const set = (key: string, v: unknown) => onChange({ ...step, fullWay: { ...way, [key]: v } });
  return (
    <div className="wv-sub">
      <strong className="wv-sub-title">Gesamtlösung</strong>
      <Row label={`Formel (${notationName(ed.notation)})`} stack><FormulaField label="Gesamtlösung" value={isStr(way.math) ? way.math : ""} onChange={(v) => set("math", v)} /></Row>
      <Row label="Gilt für Schritte" hint="dieser und die folgenden"><ExprField number noSuggest noPreview label="Anzahl Schritte" value={way.steps} onChange={(v) => set("steps", v)} /></Row>
      <Row label="Titel"><TextField label="Titel" value={isStr(way.title) ? way.title : ""} onChange={(v) => set("title", v || undefined)} /></Row>
      <DeleteBtn text="Gesamtlösung entfernen" onDelete={() => { const next = { ...step }; delete next.fullWay; onChange(next); }} />
    </div>
  );
}

function WorkedEditor({ lines, onChange, hasKey }: { lines: Obj[]; onChange: (next: Obj[]) => void; hasKey: boolean }) {
  const ed = useEd();
  const expert = isExpert(ed.tier);
  if (!lines.length && !canStructure(ed.tier)) return null;
  return (
    <div className="wv-worked">
      <strong className="wv-sub-title">Ausführlicher Lösungsweg {hasKey || lines.length ? <small>({lines.length} {lines.length === 1 ? "Zeile" : "Zeilen"})</small> : <small>(noch keiner)</small>}</strong>
      <ArrayEditor<Obj>
        items={lines}
        plain
        add={[{ key: "w", label: "Zeile hinzufügen", make: () => ({ title: "", text: "" }) }]}
        makeEach={() => ({ $each: "range(1, 2)", as: "k", do: { title: "", text: "" } })}
        onChange={onChange}
        renderItem={(line, i, set) => (
          <div className="wv-wline">
            <Row label="Was ich mache"><PlaceholderText aria-label={`Zeile ${i + 1}: Titel`} value={isStr(line.title) ? line.title : ""} locked={ed.tier === "simple"} onChange={(v) => set(v ? { ...line, title: v } : withoutKey(line, "title"))} /></Row>
            <Row label="Erklärung" stack><PlaceholderText multiline aria-label={`Zeile ${i + 1}: Text`} value={isStr(line.text) ? line.text : ""} locked={ed.tier === "simple"} onChange={(v) => set({ ...line, text: v })} /></Row>
            {expert && (
              <>
                <Row label="Rechnung" hint="eine Zeile je Eintrag" stack>
                  <ArrayEditor<string> items={Array.isArray(line.calc) ? (line.calc as string[]) : []} plain structure add={[{ key: "c", label: "Rechenzeile", make: () => "" }]}
                    onChange={(next) => set(next.length ? { ...line, calc: next } : withoutKey(line, "calc"))}
                    renderItem={(c, k, setC) => <PlaceholderText inline aria-label={`Rechenzeile ${k + 1}`} value={isStr(c) ? c : ""} onChange={setC} />} />
                </Row>
                <Row label={`Formel (${notationName(ed.notation)})`} hint="optional" stack>
                  <FormulaField label="Formel" value={isStr(line.math) ? line.math : ""} onChange={(v) => set(v ? { ...line, math: v } : withoutKey(line, "math"))} />
                </Row>
                <Row label="Bild zur Zeile" hint="ohne Felder, optional" stack>
                  <NoGaps>
                    <ContentList label={`Bild zu Zeile ${i + 1}`} noGaps items={asContent(line.show)} onChange={(next) => set(next.length ? { ...line, show: next } : withoutKey(line, "show"))} empty="Kein Bild." />
                  </NoGaps>
                </Row>
              </>
            )}
          </div>
        )}
      />
    </div>
  );
}
