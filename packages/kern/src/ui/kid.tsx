// Bausteine der Kinder-Seiten (KINDER-SPEC §2.0): Stand als Wörter statt Prozent – „Gemeistert bis mittel“ (LevelDots),
// „Zuletzt: 5 von 6 auf mittel“, Marken je Aufgabe einer Runde (RunStrip), Säulen der letzten Runden (History),
// Fortschritt je Kapitel (ChapterMeter), Stufenwahl als Segment (LevelSeg). Geschafftes ist immer grün; Koralle nur für
// „stimmt nicht“ und „offen“. Keine Prozentzahlen, keine Noten-Wörter.
import { BookOpen, Check, RotateCcw } from "lucide-react";
import { LEVEL_LABELS, type Level, type Outcome } from "@app/src/content";
import type { BlockProgress, HistoryRun } from "@app/src/shared/api-types";
import { goalLevel, stageMark } from "../shared/goal";
import { profil } from "../shared/profil";
import { Meter } from "./layout";
import { CountSegOpen, type OpenCount } from "./CountSegOpen";
import "./stagechips.css";

/** höchste sichere Stufe (Lernstand-Regel, vom Server: sureLevel); ohne Angabe 0 – der alte Spielstern (mastered) zählt für Kinder nicht */
export const sureTop = (progress: Pick<BlockProgress, "sureLevel"> | null | undefined): number => progress?.sureLevel ?? 0;

/** Ab welcher Stufe gilt eine Übung als sicher (wie sureLevels im Server): mittel, bei nur leicht diese; ohne mittel schwer (Kern: shared/goal.ts) */
export const sureFrom = (levels: readonly Level[]): number => goalLevel(levels);

/** „Sicher bis mittel“ bzw. null */
export const masteredText = (mastered: number) => (mastered >= 1 ? `Sicher bis ${LEVEL_LABELS[mastered as Level]}` : null);

/** Stufen ausgeschrieben: „leicht ✓ · mittel · schwer“ – gefüllter Kreis mit Häkchen = sicher, leerer Kreis = noch nicht (eine Darstellung für Kinder) */
export function StageChips({ levels, sure, small = false }: { levels: readonly Level[]; sure: readonly Level[]; small?: boolean }) {
  const names = sure.map((l) => LEVEL_LABELS[l]).join(", ");
  const label = !sure.length ? "noch auf keiner Stufe sicher"
    : Math.max(...sure) >= sureFrom(levels) ? `sicher auf ${names}` : `auf ${names} geschafft, noch nicht sicher`;
  return (
    <span className={"kc-row" + (small ? " small" : "")} role="img" aria-label={label} title={label}>
      {levels.map((level) => {
        const on = sure.includes(level);
        return <span key={level} className={"kc" + (on ? " on" : "")} aria-hidden="true"><i>{on && <Check size={11} strokeWidth={3.5} />}</i>{LEVEL_LABELS[level]}</span>;
      })}
    </span>
  );
}

/** Gemeisterte Stufen als Häkchen-Chips (statt Punkte); `text` bleibt für alte Aufrufer, die Chips sagen es selbst */
export function LevelDots({ mastered, levels, className = "" }: { mastered: number; levels: readonly Level[]; text?: boolean; className?: string }) {
  return <span className={"kid-dots " + className}><StageChips levels={levels} sure={levels.filter((level) => level <= mastered)} small /></span>;
}

/** „5 von 6 auf mittel“ (bei einer Stufe nur „5 von 6“) */
export const runText = (run: Pick<HistoryRun, "correct" | "total" | "level">, levels: readonly Level[] = [1, 2, 3]) => `${run.correct} von ${run.total}${levels.length > 1 ? ` auf ${LEVEL_LABELS[run.level]}` : ""}`;

/** Kurzer Stand einer Übung für Karten und Zeilen: Punkte + „bis mittel“, sonst „noch nicht geübt“ */
export function StandLine({ progress, levels, last }: { progress: BlockProgress | undefined; levels: readonly Level[]; last?: HistoryRun | null }) {
  if (!progress || progress.attempts === 0) return <span className="kid-stand untouched">noch nicht geübt</span>;
  return (
    <span className="kid-stand">
      {sureTop(progress) >= 1 ? <LevelDots mastered={sureTop(progress)} levels={levels} /> : last ? null : <span className="kid-stand-muted">auf dem Weg</span>}
      {last && <span className="kid-stand-last">Zuletzt {runText(last, levels)}</span>}
    </span>
  );
}

/** Wort des Fachs für „nicht selbst geschafft“ */
const WITH_WAY = profil.mitLoesung ?? "mit Lösungsweg";
const MARK_LABEL: Record<Outcome, string> = { first: "sofort richtig", second: "selbst verbessert", failed: WITH_WAY };

/** Marken je Aufgabe: grün mit Häkchen = sofort · grüner Ring mit Pfeil = selbst verbessert · grau mit Buch = Lösungsweg */
export function RunMark({ outcome, size = 34 }: { outcome: Outcome; size?: number }) {
  const Icon = outcome === "first" ? Check : outcome === "second" ? RotateCcw : BookOpen;
  return (
    <span className={"run-mark " + outcome} style={{ width: size, height: size }} title={MARK_LABEL[outcome]}>
      <Icon size={Math.round(size * 0.5)} strokeWidth={outcome === "first" ? 3 : 2.4} aria-hidden="true" />
    </span>
  );
}

export function RunStrip({ outcomes, size = 34, animate = false, label }: { outcomes: readonly Outcome[]; size?: number; animate?: boolean; label?: string }) {
  const counts = (["first", "second", "failed"] as Outcome[]).map((outcome) => [outcome, outcomes.filter((item) => item === outcome).length] as const).filter(([, n]) => n > 0);
  const aria = label ?? counts.map(([outcome, n]) => `${n} ${MARK_LABEL[outcome]}`).join(", ");
  return (
    <span className={"run-strip" + (animate ? " animate" : "")} role="img" aria-label={aria}>
      {outcomes.map((outcome, index) => <span key={index} style={animate ? { animationDelay: `${index * 60}ms` } : undefined}><RunMark outcome={outcome} size={size} /></span>)}
    </span>
  );
}

/** „4 sofort · 1 selbst verbessert · 1 mit Lösungsweg“ – nur Werte größer 0 */
export function RunCounts({ outcomes }: { outcomes: readonly Outcome[] }) {
  const n = (outcome: Outcome) => outcomes.filter((item) => item === outcome).length;
  const parts = [[n("first"), "sofort"], [n("second"), "selbst verbessert"], [n("failed"), WITH_WAY]] as const;
  return (
    <p className="run-counts">
      {parts.filter(([count]) => count > 0).map(([count, text], index) => <span key={index}><b>{count}</b> {text}</span>)}
    </p>
  );
}

/** Säulen der letzten Runden (älteste links), Höhe = gelöst/gesamt; ohne Achsen, ohne Pfeile */
export function History({ runs, label = "deine letzten Runden" }: { runs: readonly Pick<HistoryRun, "correct" | "total">[]; label?: string }) {
  const shown = runs.slice(-5);
  return (
    <span className="history" role="img" aria-label={`${label}: ${shown.map((run) => `${run.correct} von ${run.total}`).join(", ")}`}>
      {shown.map((run, index) => (
        <i key={index} className={index === shown.length - 1 ? "now" : ""} style={{ height: `${Math.max(12, Math.round((run.total ? run.correct / run.total : 0) * 100))}%` }} />
      ))}
    </span>
  );
}

/** Fortschritt je Kapitel/Abschnitt: dünner Balken + „12 geübt · 5 gemeistert“; bei 0 nur Text */
export function ChapterMeter({ practiced, mastered, total, idle, always = false }: { practiced: number; mastered: number; total: number; idle?: string; /** Kachel: immer „x von y geübt“ mit Balken (auch bei 0) */ always?: boolean }) {
  if (always) return <span className="chapter-meter"><Meter value={practiced} total={total} /><span>{practiced} von {total} geübt</span></span>;
  if (practiced === 0) return <span className="chapter-meter idle">{idle ?? "noch nicht geübt"}</span>;
  return (
    <span className="chapter-meter">
      <Meter value={practiced} total={total} />
      <span>{practiced} geübt{mastered ? ` · ${mastered} sicher` : ""}</span>
    </span>
  );
}

/** Stufenwahl als Segment (je 44 px): die gewählte Stufe nur gefüllt (ohne Haken), „sicher“ als kleiner Haken bei den anderen; nie gesperrt */
export function LevelSeg({ levels, value, onChange, mastered = 0, label = "Stufe", className = "" }: {
  levels: readonly Level[];
  value: Level;
  onChange: (level: Level) => void;
  mastered?: number;
  label?: string;
  className?: string;
}) {
  // Übungen mit nur einer Stufe: nichts zu wählen
  if (levels.length <= 1) return null;
  return (
    <span className={"seg kid-seg " + className} role="radiogroup" aria-label={label}>
      {levels.map((level) => {
        const mark = stageMark(level, levels, mastered);
        return (
          <button key={level} type="button" role="radio" aria-checked={value === level} className={value === level ? "on" : ""} onClick={() => onChange(level)}>
            {LEVEL_LABELS[level]}
            {mark && (mark.kind === "geschafft"
              ? <span className="kid-seg-done part" title={mark.text} role="img" aria-label={mark.text} />
              : <span className="kid-seg-done" title={mark.text}><Check size={13} strokeWidth={3} aria-label={mark.text} /></span>)}
          </button>
        );
      })}
    </span>
  );
}

/** Anzahl wählen: 3 · 5 · 10, optional dazu „bis ich sicher bin“ (open) */
export function CountSeg({ counts, value, onChange, label = "Wie viele?", open }: { counts: readonly number[]; value: number; onChange: (count: number) => void; label?: string; open?: OpenCount }) {
  return <CountSegOpen counts={counts} value={value} onChange={onChange} label={label} open={open} />;
}

/** „vor 4 Wochen“ / „vor 3 Tagen“ */
export function agoText(iso: string | null, now = Date.now()): string {
  if (!iso) return "";
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "heute";
  if (days === 1) return "gestern";
  if (days < 14) return `vor ${days} Tagen`;
  const weeks = Math.round(days / 7);
  if (weeks < 9) return `vor ${weeks} Wochen`;
  return `vor ${Math.round(days / 30)} Monaten`;
}
