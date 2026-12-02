// „Alle zusammen“ (Gemeinschafts-Challenge): gemeinsame Anzeige für Lehrkraft, Kinder und später die Klassen-Variante im Duell.
// Generisch über Einheiten (Team oder Klasse) und TogetherStanding (Rechnung: shared/together.ts).
// Teile: Tagesbalken je Tag (gestapelt in den Farben der Einheiten, Ziellinie, Haken), Gesamtbalken, Liste „voll dabei“.
// Keine Rangfolge, kein Tagessieg. Farbe je Einheit als CSS-Wert (color, z. B. teamColor(0)) oder Farbklasse (colorClass, setzt --tc).
import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";
import type { TogetherStanding } from "../../shared/challenge-types";
import { fullDaysText, goalDaysText, togetherCount, togetherDateLabel } from "./togetherUtil";
import "./together.css";

export interface TogetherUnit {
  id: string;
  name: string;
  /** CSS-Farbwert (z. B. var(--team-0)) */
  color?: string;
  /** oder Farbklasse, die --tc setzt (z. B. kid-c0) */
  colorClass?: string;
  icon?: ReactNode;
}

const unitProps = (unit: TogetherUnit) => ({ style: unit.color ? ({ ["--tc" as string]: unit.color } as CSSProperties) : undefined });
const pct = (n: number) => `${Math.max(0, Math.min(100, n))}%`;

interface Common {
  units: TogetherUnit[];
  together: TogetherStanding;
  /** „Punkte“ oder „Aufgaben“ */
  unitWord?: string;
}

/** Eine Zeile je Tag: gestapelter Balken, Ziellinie, Haken wenn das Tagesziel geschafft ist */
export function TogetherDays({ units, together, unitWord = "Punkte", todayDate, ended = false, highlightId, limit }: Common & { todayDate?: string; ended?: boolean; highlightId?: string; /** nur die letzten Tage zeigen (kompakt) */ limit?: number }) {
  const t = together;
  const rows = limit ? t.days.slice(-limit) : t.days;
  const top = Math.max(t.dailyGoal * (1 + t.slack / 100), ...t.days.map((d) => units.reduce((s, u) => s + (d.contrib[u.id] ?? 0), 0)), 1);
  if (rows.length === 0) return <p className="tg-empty">Noch kein Tag gezählt.</p>;
  return (
    <ul className="tg-days" aria-label="Die Tage">
      {rows.map((day) => {
        const isToday = day.date === todayDate;
        const parts = units.map((u) => `${u.name} ${Math.round(day.contrib[u.id] ?? 0)}`).join(", ");
        return (
          <li key={day.date} className={"tg-day" + (isToday ? " today" : "") + (day.reached ? " reached" : "")}>
            <span className="tg-day-date">{togetherDateLabel(day.date)}{isToday ? <small>heute</small> : null}</span>
            <span className="tg-track" role="img" aria-label={`${togetherDateLabel(day.date)}: ${Math.round(day.total)} von ${t.dailyGoal} ${unitWord}. ${parts}`}>
              <span className="tg-fill">
                {units.map((u) => {
                  const v = day.contrib[u.id] ?? 0;
                  return v > 0 ? <span key={u.id} className={"tg-seg " + (u.colorClass ?? "") + (highlightId === u.id ? " mine" : "")} style={{ ...unitProps(u).style, width: pct((v / top) * 100) }} /> : null;
                })}
              </span>
              <span className="tg-goal" style={{ left: pct((t.dailyGoal / top) * 100) }} />
            </span>
            <span className="tg-day-num"><strong>{Math.round(day.total)}</strong><small> / {t.dailyGoal}</small></span>
            <span className="tg-day-mark">
              {day.reached
                ? <><Check size={20} aria-hidden="true" /><span className="visually-hidden">Tagesziel geschafft</span></>
                : isToday && !ended ? <small>läuft</small> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Gesamtbalken „860 von 1200 Punkten“: gestapelt nach Einheiten (Summe der gedeckelten Beiträge, je Tag höchstens das Tagesziel) */
export function TogetherTotal({ units, together, unitWord = "Punkte", highlightId }: Common & { highlightId?: string }) {
  const t = together;
  // Je Tag zählt höchstens das Tagesziel: bei mehr Beiträgen werden die Anteile des Tages entsprechend verkleinert, die Summe stimmt dann mit dem Gesamtwert überein
  const per: Record<string, number> = Object.fromEntries(units.map((u) => [u.id, 0]));
  for (const day of t.days) {
    const sum = units.reduce((s, u) => s + (day.contrib[u.id] ?? 0), 0);
    const f = sum > day.total && sum > 0 ? day.total / sum : 1;
    for (const u of units) per[u.id] = (per[u.id] ?? 0) + (day.contrib[u.id] ?? 0) * f;
  }
  const scale = Math.max(t.totalGoal, t.total, 1);
  const total = Math.round(t.total);
  const done = t.total >= t.totalGoal;
  return (
    <div className="tg-total">
      <p className="tg-total-text"><strong>{total}</strong> von <strong>{t.totalGoal}</strong> {unitWord}{done ? <Check className="tg-total-check" size={26} aria-hidden="true" /> : null}</p>
      <span className="tg-track tg-total-track" role="img" aria-label={`Gesamt: ${total} von ${t.totalGoal} ${unitWord}. ${units.map((u) => `${u.name} ${Math.round(per[u.id] ?? 0)}`).join(", ")}`}>
        <span className="tg-fill">
          {units.map((u) => ((per[u.id] ?? 0) > 0 ? <span key={u.id} className={"tg-seg " + (u.colorClass ?? "") + (highlightId === u.id ? " mine" : "")} style={{ ...unitProps(u).style, width: pct(((per[u.id] ?? 0) / scale) * 100) }} /> : null))}
        </span>
        <span className="tg-goal" style={{ left: pct((t.totalGoal / scale) * 100) }} />
      </span>
      <p className="tg-total-sub">Gesamtziel: {goalDaysText(t)}, das sind {t.totalGoal} {unitWord}. Je Tag zählt höchstens das Tagesziel von {t.dailyGoal}.</p>
    </div>
  );
}

/** Liste „voll dabei“: je Einheit, an wie vielen Tagen sie ihren vollen Anteil gebracht hat (mindestens `minFullDays` nötig) */
export function TogetherUnits({ units, together, unitWord = "Punkte", highlightId, compact = false }: Common & { highlightId?: string; compact?: boolean }) {
  const t = together;
  return (
    <ul className="tg-units" aria-label="Wer ist voll dabei">
      {units.map((u) => {
        const n = t.fullDays[u.id] ?? 0;
        const ok = n >= t.minFullDays;
        return (
          <li key={u.id} style={unitProps(u).style} className={"tg-unit " + (u.colorClass ?? "") + (ok ? " ok" : "") + (highlightId === u.id ? " mine" : "")}>
            {u.icon && <span className="tg-unit-icon" aria-hidden="true">{u.icon}</span>}
            <span className="tg-unit-text">
              <span className="tg-unit-name">{u.name}</span>
              <span className="tg-unit-line">{fullDaysText(n, t.minFullDays)}</span>
              {!compact && <small className="tg-unit-share">Anteil {togetherCount(t.shares[u.id] ?? 0, unitWord)} am Tag, höchstens {togetherCount(t.caps[u.id] ?? 0, unitWord)}</small>}
            </span>
            <span className="tg-unit-mark">{ok ? <><Check size={22} aria-hidden="true" /><span className="visually-hidden">voll dabei</span></> : null}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Alles zusammen; kompakt (Kinderkarte): Gesamtbalken, die letzten Tage, die Liste ohne Anteile */
export function TogetherView({ units, together, unitWord = "Punkte", todayDate, ended = false, highlightId, compact = false, showUnits = true, legend = "Der Strich zeigt das Tagesziel. Jedes Team hat seine Farbe." }: Common & {
  todayDate?: string; ended?: boolean; highlightId?: string; compact?: boolean; showUnits?: boolean;
  /** Satz unter den Tagen (Standard für Teams; bei Klassen: „… Jede Klasse hat ihre Farbe.“) */
  legend?: string;
}) {
  const common = { units, together, unitWord, highlightId };
  return (
    <div className={"tg" + (compact ? " compact" : "")}>
      <section className="tg-sec" aria-label="Gesamtziel"><TogetherTotal {...common} /></section>
      <section className="tg-sec" aria-label="Die Tage">
        {!compact && <h3 className="tg-h">Die Tage</h3>}
        <TogetherDays {...common} todayDate={todayDate} ended={ended} {...(compact ? { limit: 3 } : {})} />
        {!compact && <p className="tg-legend">{legend}</p>}
      </section>
      {showUnits && <section className="tg-sec" aria-label="Voll dabei">{!compact && <h3 className="tg-h">Voll dabei</h3>}<TogetherUnits {...common} compact={compact} /></section>}
    </div>
  );
}
