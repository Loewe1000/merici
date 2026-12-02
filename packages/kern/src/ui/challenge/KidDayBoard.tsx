// Tageswertung auf der Kinderkarte „Klasse gegen Klasse“: der Stand von heute groß (Balken und Zahl je Klasse), die Tagessiege klein daneben.
// Handy: Name und Siege oben, darunter Balken und Zahl. Die Erklärung steht hinter dem Info-Knopf, damit die Karte kurz bleibt.
import { useState } from "react";
import { Crown, Trophy } from "lucide-react";
import { oneDecimal } from "./challengeLive";
import { KidInfoButton } from "./KidInfoButton";
import "./kid-challenge.css";

export interface DayBoardClass {
  id: string;
  name: string;
  /** Farbe 0 bis 3 (kid-duel-t0 bis t3) */
  tone: number;
  mine: boolean;
  /** Wert je Kind heute */
  today: number;
  wins: number;
  /** liegt heute allein vorn */
  leading: boolean;
}

const INFO = "Wer am Abend vorn liegt, gewinnt den Tag. Am Ende zählen die Tagessiege. Ein Endspurt entscheidet nur den letzten Tag.";

export function KidDayBoard({ classes, unitWord }: { classes: DayBoardClass[]; /** „Punkte“ oder „Aufgaben“ (nur für Vorleser) */ unitWord: string }) {
  const [info, setInfo] = useState(false);
  const top = Math.max(1, ...classes.map((c) => c.today));
  return (
    <div className="kdb">
      <div className="kdb-head">
        <span>Heute</span>
        <span className="kdb-head-wins">Tagessiege <KidInfoButton open={info} onToggle={() => setInfo(!info)} label="Erklärung zu den Tagessiegen" /></span>
      </div>
      {info && <p className="kid-note" role="note">{INFO}</p>}
      <div className="kdb-bars" role="list">
        {classes.map((c) => (
          <div key={c.id} role="listitem" className={`kdb-row kid-duel-t${c.tone}${c.mine ? " mine" : ""}${c.leading ? " lead" : ""}`}
            aria-label={`${c.name}${c.mine ? " (deine Klasse)" : ""}: heute ${oneDecimal(c.today)} ${unitWord} je Kind${c.leading ? ", heute vorn" : ""}, ${c.wins} ${c.wins === 1 ? "Tagessieg" : "Tagessiege"}`}>
            <span className="kdb-name" aria-hidden="true">{c.name}</span>
            <span className={`kdb-wins${c.wins > 0 ? " has" : ""}`} aria-hidden="true"><Trophy size={18} className="kid-cup" /> {c.wins}</span>
            <span className="kid-track kdb-track" aria-hidden="true"><span className="kid-fill" style={{ width: `${Math.min(100, (c.today / (top * 1.15)) * 100)}%` }} /></span>
            <span className="kdb-num" aria-hidden="true">{c.leading && <Crown size={20} className="kdb-crown" />}{oneDecimal(c.today)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
