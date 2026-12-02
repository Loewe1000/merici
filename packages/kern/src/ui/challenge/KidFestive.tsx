// Bausteine für die Karten der Kinder: Endspurt-Banner (letzter Tag, solange gezählt wird), Hinweis „knappes Rennen“ und einmaliges
// Konfetti für das siegreiche Team bzw. die siegreiche Klasse. Alles ohne Einzelwerte; mit reduzierter Bewegung kein Flackern, kein Konfetti.
import type { CSSProperties } from "react";
import { Clock, Lock, Star } from "lucide-react";
import type { RaceHint } from "./kidRace";

/** Endspurt als ruhige Zeile: Uhr-Symbol, „Letzter Tag · noch 2 Std. 15 Min. (zählt bis 20 Uhr)“; left = „Noch 2 Std. 15 Min.“ */
export function KidEndspurt({ left, toHour, compact = false }: { left: string; toHour: number; compact?: boolean }) {
  return (
    <span className={`kid-spurt${compact ? " compact" : ""}`}>
      <Clock size={compact ? 18 : 20} aria-hidden="true" />
      <span>Letzter Tag · <span className="kid-spurt-time">{left.replace(/^Noch/, "noch")}</span> (zählt bis {toHour >= 24 ? "Mitternacht" : `${toHour} Uhr`})</span>
    </span>
  );
}

/** Geheime Phase: Schloss und Zeile („Geheim seit 18 Uhr · Auflösung morgen um 8 Uhr“); `quiet` = nur der Vorab-Hinweis („Ab 18 Uhr wird es geheim“) */
export function KidSecret({ text, quiet = false, compact = false }: { text: string; quiet?: boolean; compact?: boolean }) {
  return <span className={`kid-secret${quiet ? " quiet" : ""}${compact ? " compact" : ""}`}><Lock size={compact ? 16 : 18} aria-hidden="true" /><span>{text}</span></span>;
}

/** „Team des Tages“: Stern und eine ruhige Zeile (ohne Punkte); text z. B. „Dein Team ist Team des Tages“ */
export function KidTeamOfDay({ text, compact = false }: { text: string; compact?: boolean }) {
  return <span className={`kid-tod${compact ? " compact" : ""}`}><Star size={compact ? 16 : 18} fill="currentColor" aria-hidden="true" /><span>{text}</span></span>;
}

/** Eine ruhige Zeile bei knappem Rennen (ohne Farbfläche) */
export function KidRaceHint({ hint, compact = false }: { hint: RaceHint; compact?: boolean }) {
  return <span className={`kid-race ${hint.kind}${compact ? " compact" : ""}`}>{hint.text}</span>;
}

const PIECES = 16;
const COLORS = ["var(--kid-coral, #d85a30)", "var(--accent, #3a7bd5)", "#c9a30a", "var(--good, #2e8b57)"];

/** Dezentes Konfetti, einmalig (wird nach dem Fallen entfernt: onDone). Positionen fest, damit nichts springt. */
export function KidConfetti({ onDone }: { onDone(): void }) {
  return (
    <span className="kid-confetti" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => (
        <span key={i} className="kid-confetti-piece" onAnimationEnd={i === PIECES - 1 ? onDone : undefined}
          style={{ "--x": `${(i * 37 + 8) % 96}%`, "--d": `${(i % 6) * 0.14}s`, "--c": COLORS[i % COLORS.length], "--rot": `${(i % 2 ? 1 : -1) * (200 + (i % 5) * 60)}deg`, "--fall": `${180 + (i % 4) * 40}px` } as CSSProperties} />
      ))}
    </span>
  );
}
