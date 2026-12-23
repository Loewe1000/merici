// TEST, nur Entwicklungsmodus (#/dev/einheiten): die Varianten der Einheiten-Eingabe an echten Aufgaben. Nichts wird gespeichert.
// Jede Karte zeigt Einleitung und den ersten Schritt mit Einheitenwahl; „Prüfen“ nutzt die normale Prüfung (checkStep).
import { useMemo, useState } from "react";
import { blockDefs, createRng, generateTask, locateBlock, type GapInput, type Level, type Task } from "../../content";
import { checkStep, collectGaps, solutionInput } from "../../content/check";
import type { GapVerdict } from "../../content/types";
import { ContentView } from "@schule/luecken/src/ui/content/ContentView";
import { GapProvider } from "@schule/luecken/src/ui/content/gaps";
import { RichText } from "@schule/luecken/src/ui/content/richText";
import { VARIANTEN } from "@schule/luecken/src/ui/content/einheiten/varianten";
import { ARTEN, EinheitenWahlContext, setzeEinheitenWahl, useEinheitenWahl } from "@schule/luecken/src/ui/content/einheiten/wahl";
import type { EinheitenArt } from "@schule/luecken/src/ui/content/einheiten/typen";
import "./vergleich.css";

const BEISPIELE: { blockId: string; level: Level; was: string }[] = [
  { blockId: "stromst-ablesen", level: 2, was: "Ablesen mit Vorsätzen (A, mA, µA)" },
  { blockId: "hoehenenergie-berechnen", level: 1, was: "Ergebnis einer Rechnung, fremde Größen als Ablenker" },
  { blockId: "kin-a-definition", level: 1, was: "Bruch mit Hochzahl" },
  { blockId: "elfeld-punktladung-feld", level: 1, was: "Oberstufe mit Vorsätzen im Bruch" },
  { blockId: "gesetz-boyle-mariotte", level: 3, was: "zusammengesetzte Einheit mit Malpunkt" },
  { blockId: "kin-diagramm-umwandeln-konst", level: 3, was: "mehrere Größen in einem Schritt" },
];

const istWahl = (gap: unknown) => { const g = gap as { gap?: string; units?: string[]; unitMode?: string }; return g.gap === "groesse" && !!g.units?.length && g.unitMode !== "exact"; };

/** erste Aufgabe (ab diesem Zufallsstart) mit einem Schritt, in dem die Einheit gewählt wird */
function finde(blockId: string, level: Level, start: number): { task: Task; step: number } | null {
  const def = blockDefs.find((b) => b.id === blockId);
  if (!def) return null;
  for (let seed = start; seed < start + 20; seed++) {
    const task = generateTask(def, level, createRng(seed));
    const step = task.steps.findIndex((s) => collectGaps(s).some(istWahl));
    if (step >= 0) return { task, step };
  }
  return null;
}

function Karte({ art, blockId, level, was }: { art: EinheitenArt; blockId: string; level: Level; was: string }) {
  const [seed, setSeed] = useState(1);
  const fund = useMemo(() => finde(blockId, level, seed), [blockId, level, seed]);
  const step = fund?.task.steps[fund.step];
  const gaps = useMemo(() => (step ? collectGaps(step) : []), [step]);
  const [inputs, setInputs] = useState<GapInput[]>([]);
  const [verdicts, setVerdicts] = useState<GapVerdict[]>([]);
  const [erinnerung, setErinnerung] = useState<string | null>(null);
  const [loesung, setLoesung] = useState(false);
  const [versuche, setVersuche] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  if (!fund || !step) return <p className="ev-karte">{blockId}: keine passende Aufgabe.</p>;
  const neu = () => { setInputs([]); setVerdicts([]); setErinnerung(null); setLoesung(false); setVersuche(0); };
  const pruefen = () => {
    const merken = art === "heute" ? undefined : VARIANTEN[art].erinnerung;
    for (let i = 0; i < gaps.length; i++) {
      const input = inputs[i];
      // wie im Player: erinnern, solange bei einer Größe mit Einheit nur die Zahl dasteht (kein Versuch)
      if (!istWahl(gaps[i]) || !merken || !(gaps[i] as { unit?: string }).unit) continue;
      const text = merken(input?.kind === "groesse" ? input.value : "", input?.kind === "groesse" ? input.unit : "");
      if (text) { setErinnerung(text); return; }
    }
    setErinnerung(null);
    const v = checkStep(step, inputs);
    setVerdicts(v);
    if (v.some((x) => x.status === "error")) setVersuche((n) => n + 1);
  };
  const richtig = verdicts.length > 0 && verdicts.every((v) => v.status === "ok");
  const meldungen = [...new Set(verdicts.flatMap((v) => ("message" in v && v.message ? [v.message] : [])))];
  return (
    <section className="ev-karte">
      <p className="ev-was">{locateBlock(blockId)?.block.title ?? blockId}: {was}</p>
      {fund.task.intro?.length ? <ContentView content={fund.task.intro} /> : null}
      <p className="ev-auftrag"><RichText text={step.instruction} formulas /></p>
      <GapProvider
        value={{
          indexOf: (gap) => gaps.indexOf(gap as never),
          inputs: loesung ? gaps.map(solutionInput) : inputs,
          set: (i, input) => { setInputs((alt) => { const next = [...alt]; next[i] = input; return next; }); setVerdicts((alt) => alt.map((v, j) => (j === i ? { status: "empty" } : v))); setErinnerung(null); },
          active,
          activate: setActive,
          marks: loesung ? [] : verdicts.map((v) => (v.status === "ok" || v.status === "error" || v.status === "remark" ? v.status : null)),
          mode: loesung || richtig ? "done" : "edit",
          submit: pruefen,
        }}
      >
        <ContentView content={step.content} />
      </GapProvider>
      <div className="ev-meldung" role="status" aria-live="polite">
        {erinnerung && <p className="ev-erinnerung"><RichText text={erinnerung} formulas /></p>}
        {richtig && !loesung && <p className="ev-richtig">Richtig.</p>}
        {!richtig && verdicts.some((v) => v.status === "error") && <p className="ev-falsch">Noch nicht richtig. Fehlversuche: {versuche}</p>}
        {!richtig && meldungen.map((m) => <p key={m}><RichText text={m} formulas /></p>)}
      </div>
      <div className="ev-knoepfe">
        <button type="button" className="button primary" onClick={pruefen} disabled={loesung || richtig}>Prüfen</button>
        <button type="button" className="button secondary" onClick={() => setLoesung(!loesung)}>{loesung ? "Lösung ausblenden" : "Lösung zeigen"}</button>
        <button type="button" className="button secondary" onClick={neu}>Leeren</button>
        <button type="button" className="button secondary" onClick={() => { neu(); setSeed((s) => s + 20); }}>Andere Zahlen</button>
      </div>
    </section>
  );
}

export function EinheitenVergleich() {
  const art = useEinheitenWahl(true);
  const v = art === "heute" ? null : VARIANTEN[art];
  return (
    <main className="page narrow ev-seite">
      <h1>Einheiten-Eingabe im Vergleich</h1>
      <p>Test, nur im Entwicklungsmodus. Die Wahl gilt in diesem Browser auch beim Üben. Nichts wird gespeichert.</p>
      <div className="ev-reiter" role="group" aria-label="Variante">
        {ARTEN.map((a) => <button key={a} type="button" className={"button " + (a === art ? "primary" : "secondary")} aria-pressed={a === art} onClick={() => setzeEinheitenWahl(a)}>{a === "heute" ? "heute" : `${a}: ${VARIANTEN[a].name}`}</button>)}
      </div>
      <p className="ev-idee">{v ? v.idee : "Stand heute: Zahlfeld mit Systemtastatur und darunter die Einheiten der Aufgabe als Knöpfe."}</p>
      <EinheitenWahlContext.Provider value={art}>
        {BEISPIELE.map((b) => <Karte key={art + b.blockId} art={art} {...b} />)}
      </EinheitenWahlContext.Provider>
      <p><a href="#/dev">Zur Entwickler-Vorschau</a></p>
    </main>
  );
}
