import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createState } from "../../../course/engine";
import { THEMES, type KiSetup, type KiState } from "../../../course/universes/ki";
import type { UniverseViewProps } from "./UniverseView";
import { measured, neighbourCount, neighboursOf } from "./kiDaten";
import { Blatt, Stapel, type Fokus } from "./KiBlatt";
import { Baum, Tabelle } from "./KiTabelle";
import { Maschine, Reglerleiste } from "./KiMaschine";
import { MessContext, type Mess } from "./kiMess";
import { TischFigur } from "./KiFigur";
import "./ki.css";

/**
 * KI-Labor: ein Forschertisch aus Holz. Links liegt das Streudiagramm auf Millimeterpapier (KiBlatt.tsx), daneben die Tabelle mit
 * denselben Daten (KiTabelle.tsx). Bei Aufgaben zu einem einzelnen Perzeptron steht dort die Maschine (KiMaschine.tsx), bei
 * Häufigkeiten ein Stapeldiagramm. Nach einem gelösten Lauf kommen Gebiete, Grenzen bzw. gemessene Vorhersagen dazu.
 */

/** Der zuletzt zugeordnete oder markierte Datensatz: Differenz zweier Zustände. */
function changed(before: KiState, after: KiState): Fokus | null {
  const i = after.assigned.findIndex((k, n) => k !== null && k !== before.assigned[n]);
  if (i >= 0) return { test: true, i };
  if (after.marked.length > before.marked.length) return { test: false, i: after.marked[after.marked.length - 1] };
  return null;
}

/** So lange bleibt eine Zuordnung oder Markierung bei Tempo 1 stehen, bevor der nächste Befehl folgt (ms), und höchstens alle zusammen. */
const HALTE_MS = 340;
const HALTE_ALLE_MS = 3600;
/** Stimmen drei Nachbarn ab, gibt es mehr zu lesen. */
const HALTE_WAHL_MS = 620;

export default function KiView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KiSetup;
  const theme = THEMES[setup.theme];
  const initial = useMemo(() => createState(task).universe as KiState, [task]);
  const live = (state.universe as KiState | undefined) ?? initial;
  // Der Lauf schickt viele Rechenschritte je Sekunde; neu gezeichnet wird nur, wenn sich in der Welt etwas ändert.
  const [ui, setUi] = useState(live);
  const [seenTask, setSeenTask] = useState(task);
  const [last, setLast] = useState<Fokus | null>(null);
  /** Mit Maus oder Finger gewählte Zeile; jede Änderung in der Welt hebt die Wahl auf. */
  const [picked, setPicked] = useState<Fokus | null>(null);
  /** Zählt die gezeigten Zuordnungen und Markierungen; 0: Start. */
  const [welle, setWelle] = useState(0);
  if (live !== ui && JSON.stringify(live) !== JSON.stringify(ui)) {
    setUi(live);
    const next = changed(ui, live);
    setPicked(null);
    if (state.steps === 0 || seenTask !== task) {
      setLast(null);
      setWelle(0);
    } else if (next) {
      setLast(next);
      setWelle(welle + 1);
    }
  } else if (seenTask !== task || (state.steps === 0 && last)) {
    setLast(null);
    setWelle(0);
  }
  if (seenTask !== task) setSeenTask(task);
  useEffect(() => {
    onAnimationBusyChange(false);
    onReady?.(true);
    return () => onReady?.(false);
  }, [task, onAnimationBusyChange, onReady]);

  // Der Lauf wartet, bis die Lupe angekommen und der Weg im Baum zu sehen ist. Bei vielen Objekten kürzer.
  const tempo = useRef(speed);
  tempo.current = speed;
  const melde = useRef(onAnimationBusyChange);
  melde.current = onAnimationBusyChange;
  const k = neighbourCount(setup);
  const halte = k === 3 ? HALTE_WAHL_MS : HALTE_MS;
  const viele = (setup.classify ? setup.test : setup.rows)?.length || 1;
  useEffect(() => {
    if (!welle || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let wartet = true;
    const frei = () => {
      if (wartet) melde.current(false);
      wartet = false;
    };
    melde.current(true);
    const timer = window.setTimeout(frei, Math.min(halte, HALTE_ALLE_MS / viele) / tempo.current);
    return () => {
      window.clearTimeout(timer);
      frei();
    };
  }, [welle, viele, halte]);

  const solved = state.status === "success";
  // Mess-Level haben keine Weltbefehle (Schritte 0), sie gelten trotzdem als gelaufen.
  const done = solved || (state.steps > 0 && state.status === "error");
  // Mess-Level ordnen nichts selbst zu: Nach dem Lösen zeigt die Welt, was gemessen wurde.
  const shown = useMemo(() => {
    const guesses = solved ? measured(setup) : null;
    return guesses ? { ...ui, assigned: guesses } : ui;
  }, [setup, ui, solved]);
  const numbers = state.output.filter((value): value is number => typeof value === "number");

  // Zählvariable i als Zeiger auf die Tabelle, solange das Programm läuft (nur wo sie eindeutig eine Zeile meint).
  const i = state.variables?.i;
  // Beim nächsten Nachbarn meint i das Testobjekt und j die Trainingszeile, mit der es gerade verglichen wird.
  const sucht = !solved && setup.classify && k > 0;
  const zeile = (v: unknown, n = 0) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < n ? v : null);
  const ti = sucht ? zeile(i, setup.test?.length) : null,
    tj = ti !== null && state.status === "running" && typeof ui.assigned[ti] !== "number" ? zeile(state.variables?.j, setup.rows.length) : null;
  const mess = useMemo<Mess | null>(() => (ti === null || tj === null ? null : { i: ti, j: tj }), [ti, tj]);
  const pointer: Fokus | null =
    ti !== null ? { test: true, i: ti, name: "i" } : !solved && !setup.test?.length && !setup.bins && setup.answer !== "sorted" && typeof i === "number" && Number.isInteger(i) && i >= 0 && i < setup.rows.length
      ? { test: false, i, name: "i" }
      : null;
  const valid = (f: Fokus | null) => (f && f.i < (f.test ? (setup.test ?? []) : setup.rows).length ? f : null);
  const now = valid(picked) ?? pointer ?? (solved ? null : valid(last));
  const fokus = useMemo<Fokus | null>(
    () => (now ? { test: now.test, i: now.i, name: now.name } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now?.test, now?.i, now?.name],
  );

  const trains = !setup.neuron && (setup.separate || setup.expectLines);
  const klein = trains && setup.rows.length <= 6 && !setup.test?.length;
  // Die befragten Nachbarn des gewählten Testobjekts leuchten auch in der Trainingstabelle.
  const befragt = useMemo(() => {
    const row = fokus?.test ? setup.test?.[fokus.i] : undefined;
    return row && k > 0 && typeof shown.assigned[fokus!.i] === "number" ? neighboursOf(setup.rows, row, k) : [];
  }, [setup, k, fokus, shown]);
  const laune = solved ? "froh" : state.status === "error" ? "ratlos" : "ruhig";
  const shared = { setup, theme, ui: shown, fokus, onFokus: setPicked, anfang: solved || (state.steps === 0 && state.status !== "running") };
  return (
    <div
      className={`ki-view w-voll ki-thema-${setup.theme} ${setup.neuron ? "is-maschine" : trains ? "is-training" : ""} ${klein ? "is-klein" : ""}`}
      onPointerDown={(e) => !(e.target as Element).closest(".ki-punkt, tr[data-i]") && setPicked(null)}
      style={{ "--ki-takt": 1 / Math.max(0.25, speed) } as CSSProperties}
    >
      <div className="ki-tisch" aria-hidden="true" />
      <div className="ki-raum">
        <MessContext.Provider value={mess}>
          <div className="ki-haupt">
            {setup.neuron ? (
              <Maschine setup={setup} output={numbers} solved={solved} />
            ) : setup.bins ? (
              <Stapel setup={setup} theme={theme} values={numbers} />
            ) : (
              <Blatt {...shared} done={done} solved={solved} />
            )}
            {setup.random?.kind === "tree" && <Baum setup={setup} theme={theme} ui={shown} fokus={fokus} />}
          </div>
          {!setup.neuron && (
            <div className="ki-seite">
              {/* Testobjekte zuerst: um sie geht es. */}
              <Tabelle {...shared} test />
              <Tabelle {...shared} nachbarn={befragt} />
              {trains && <Reglerleiste line={ui.line} />}
              <div className="ki-ecke">
                <TischFigur laune={laune} ding="lupe" />
              </div>
            </div>
          )}
        </MessContext.Provider>
        {setup.neuron && (
          <div className="ki-ecke is-frei">
            <TischFigur laune={laune} ding="lupe" />
          </div>
        )}
      </div>
    </div>
  );
}
