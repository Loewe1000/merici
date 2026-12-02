// Ziel „sicher“ für Kinder: Punkteleiste der letzten Aufgaben auf der Zielstufe und die Marken an den Stufen (ZIEL, EXTRA,
// „sicher“, „auf leicht geschafft“). Nur Darstellung, für alle Apps gleich: Modell und Texte kommen aus shared/goal.ts,
// die Regel aus shared/sure.ts. Was eine App beisteuert: das Modell (goalBar mit den Stufen der Übung und dem Stand des Kindes).
import { Check, Flag } from "lucide-react";
import { geklapptWorte, type GoalBarModel } from "../shared/goal";
import "./goal.css";

/** Punkte und der Satz „Noch N richtige Aufgaben …“; compact = knapp über der Aufgabe einer Runde (ohne zweite Zeile) */
export function GoalBar({ model, compact = false }: { model: GoalBarModel; compact?: boolean }) {
  const words = geklapptWorte();
  const dotText = { ok: words.ok, miss: words.miss, open: "noch offen" } as const;
  // Legende unter den Punkten (auf dem iPad gibt es kein title): voll, gestreift, leer
  const legend = { ok: `voll = ${words.ok}`, miss: `gestreift = ${words.miss}`, open: "leer = noch offen" } as const;
  const okN = model.dots.filter((dot) => dot === "ok").length;
  return (
    <div className={"goal-bar" + (model.sure ? " sure" : "") + (compact ? " compact" : "")} role="group" aria-label={`Ziel ${model.name}`}>
      <span className="goal-dots" role="img" aria-label={`Letzte Aufgaben auf ${model.name}: ${okN} von ${model.dots.length} ${words.ok}`}>
        {model.dots.map((dot, index) => <i key={index} className={"goal-dot " + dot} title={dotText[dot]} />)}
      </span>
      <span className="goal-text">
        <span className="goal-main" role="status">{model.main}</span>
        {!compact && model.sub && <span className="goal-sub">{model.sub}</span>}
        {!model.sure && (
          <span className="goal-legend" aria-hidden="true">
            {(["ok", "miss", "open"] as const).map((dot) => <span key={dot} className="goal-legend-item"><i className={"goal-dot " + dot} /> {legend[dot]}</span>)}
          </span>
        )}
      </span>
    </div>
  );
}

/** Marke oben am Rand einer Stufe in der Stufenwahl: ZIEL (mit Flagge) oder EXTRA; Aussehen in levelchoice.css */
export function LevelTag({ kind }: { kind: "goal" | "extra" }) {
  return <span className={"level-tag " + kind}>{kind === "goal" ? <><Flag size={13} strokeWidth={3} aria-hidden="true" /> ZIEL</> : "EXTRA"}</span>;
}

/** Marke an einer Stufe in der Stufenwahl (stageMark aus shared/goal.ts): „✓ sicher“ oder der halbe Kreis mit „auf leicht geschafft“ */
export function LevelMark({ mark }: { mark: { kind: "sicher" | "geschafft"; text: string } }) {
  return (
    <span className={"level-option-done" + (mark.kind === "geschafft" ? " part" : "")} title={mark.text}>
      {mark.kind === "geschafft" ? <i className="level-done-weg" aria-hidden="true" /> : <Check size={14} strokeWidth={3.5} aria-hidden="true" />} {mark.text}
    </span>
  );
}
