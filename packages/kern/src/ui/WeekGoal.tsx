// Wochenziel auf der Startseite der Kinder (server/weekgoal.ts): sieben Tagespunkte, Ziel dieser Woche, Serie ohne
// Verlustangst („Wochen mit Ziel“ sinkt nie, Ferien und eine Pause brechen nichts). Ziel wählbar 2–4 Tage oder aus.
import { useEffect, useState, type ReactNode } from "react";
import { Settings2, Sprout } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { WeekGoal } from "@app/src/shared/api-types";
import { Pop } from "./layout";
import { Nutrotto, showNutrotto } from "./Nutrotto";
import "./weekgoal.css";

const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Titel der Wochenziel-Karte: nie „5 von 2“ – übertroffen heißt „Geschafft: 5 Tage, Ziel: 2 Tage“. */
function goalTitle(g: WeekGoal): string {
  const days = (n: number) => `${n} ${n === 1 ? "Tag" : "Tagen"}`;
  if (g.done > g.goal) return `Geschafft: ${g.done} Tage, Ziel: ${g.goal} Tage`;
  if (g.done === g.goal) return `Geschafft: ${g.done} von ${days(g.goal)}`;
  return `Wochenziel: ${g.done} von ${days(g.goal)}`;
}

function sentence(g: WeekGoal): string {
  if (g.holiday) return g.done ? "Ferien, und du übst. Schön!" : "Ferien. Erhol dich gut, üben darfst du trotzdem.";
  if (g.reached) return g.streak > 1 ? `${g.streak} Wochen in Folge, stark!` : "Prima, weiter so!";
  const left = g.target - g.done;
  return g.done === 0 ? `Diese Woche an ${g.target} ${g.target === 1 ? "Tag" : "Tagen"} üben, heute reicht eine Runde mit mindestens 3 Aufgaben.` : `Noch ${left} ${left === 1 ? "Tag" : "Tage"} bis zum Wochenziel.`;
}

/**
 * Kopf der Startseite: Begrüßung mit kleinem Nutrotto daneben (mit dem Satz zum Wochenziel), darunter bzw. rechts das
 * Wochenziel als schmale Karte. Ohne Nutrotto (Oberstufe, ausgeblendet) steht der Satz in der Karte.
 */
export function KidHello({ name, weekLine, praise, goal }: { name: string; weekLine: ReactNode; /** neue Lob-Karte (Umschlag) oder nichts */ praise?: ReactNode; goal: WeekGoal | null | undefined }) {
  const [g, setG] = useState(goal ?? null);
  useEffect(() => { setG(goal ?? null); }, [goal]);
  const mascot = showNutrotto();
  const said = g && g.goal ? sentence(g) : "Schön, dass du da bist!";
  return (
    <div className={"kid-hello" + (g ? " with-goal" : "")}>
      <div className="kid-hello-left">
        <div className="kid-hello-head">
          {mascot && <Nutrotto className="kid-hello-nt" mood={g?.reached ? "wave" : "calm"} size={64} />}
          <div className="kid-hello-text">
            <h1 className="hello">Hallo {name}!</h1>
            {mascot && <p className="kid-hello-said">{said}</p>}
          </div>
        </div>
        {weekLine}
        {praise}
      </div>
      {g && <WeekGoalCard goal={g} onChange={setG} sayInside={!mascot} />}
    </div>
  );
}

/** Zahnrad: Wochenziel 2/3/4 Tage oder keins */
function WeekGoalPicker({ goal: g, onChange, onError }: { goal: WeekGoal; onChange: (next: WeekGoal) => void; onError?: (message: string | null) => void }) {
  const change = async (goal: 0 | 2 | 3 | 4) => {
    onError?.(null);
    try { onChange(await apiRequest<WeekGoal>("PUT", "/api/me/week-goal", { goal })); } catch (err) { onError?.(errorMessage(err)); }
  };
  return (
    <Pop label="Wochenziel ändern" className="wg-pop" button={<span className="icon-button wg-gear" title="Wochenziel ändern"><Settings2 size={18} aria-hidden="true" /></span>}>
      {(close) => (
        <div className="wg-pick" role="group" aria-label="Wochenziel">
          <p className="pop-title">An wie vielen Tagen pro Woche willst du üben?</p>
          <div className="wg-seg">
            {([2, 3, 4] as const).map((n) => <button key={n} type="button" aria-pressed={g.goal === n} onClick={() => { void change(n); close(); }}>{n} Tage</button>)}
          </div>
          <button type="button" className="link-button" aria-pressed={g.goal === 0} onClick={() => { void change(0); close(); }}>Kein Wochenziel</button>
        </div>
      )}
    </Pop>
  );
}

export function WeekGoalCard({ goal: g, onChange, sayInside = true }: { goal: WeekGoal; onChange: (next: WeekGoal) => void; sayInside?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const picker = <WeekGoalPicker goal={g} onChange={onChange} onError={setError} />;
  // ohne Ziel trotzdem die Woche: an welchen Tagen schon geübt (Zahnrad setzt ein Ziel)
  const practiced = g.week.filter((d) => d.practiced).length;
  return (
    <section className={"wg-card" + (g.goal && g.reached ? " reached" : "")} aria-label="Wochenziel">
      <div className="wg-head">
        <h2 className="wg-title"><Sprout size={18} aria-hidden="true" /> {g.goal ? goalTitle(g) : `Diese Woche: an ${practiced} ${practiced === 1 ? "Tag" : "Tagen"} geübt`}</h2>
        {picker}
      </div>
      <ol className="wg-days" aria-label={`Diese Woche an ${g.done} ${g.done === 1 ? "Tag" : "Tagen"} geübt`}>
        {g.week.map((d, i) => (
          <li key={d.day} className={["wg-day", d.practiced ? "done" : "", d.today ? "today" : "", d.school ? "" : "free", d.future ? "future" : ""].filter(Boolean).join(" ")} title={`${WD[i]} ${Number(d.day.slice(8))}.${Number(d.day.slice(5, 7))}.${d.practiced ? ", geübt" : ""}${!d.school ? ", frei" : ""}`}>
            <span className="wg-dot" aria-hidden="true">{!d.practiced && !d.school && <span className="wg-free-dash" />}{d.practiced && <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
            <span className="wg-wd">{WD[i]}{d.today && <small className="wg-today">heute</small>}{!d.school && !d.practiced && <span className="visually-hidden"> (frei)</span>}</span>
          </li>
        ))}
      </ol>
      {sayInside && g.goal > 0 && <p className="wg-line">{sentence(g)}</p>}
      {g.total > 0 && g.total !== g.streak && <p className="wg-total muted">Wochen mit erreichtem Ziel: {g.total}{g.streak > 1 && !g.reached ? ` · gerade ${g.streak} in Folge` : ""}</p>}
      {error && <p className="field-error">{error}</p>}
    </section>
  );
}
