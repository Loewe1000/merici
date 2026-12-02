// Gemeinschafts-Challenge („alle zusammen“): Teams einer Klasse oder mehrere Klassen arbeiten an einem gemeinsamen Ziel.
// Eine Rechenregel für Server und Oberfläche (Team-Challenge mit mode "together" und Klassen-Variante im Duell).
//
//   Anteil einer Einheit (Team bzw. Klasse) am Tagesziel = Ziel je Kind × Kinder der Einheit
//   Tagesziel = Summe der Anteile
//   Maximum je Einheit und Tag = Anteil × (1 + Spielraum)   (Spielraum 0 % „alle müssen mitmachen“, 25 % „fast alle“)
//   Tageswert = Summe der gedeckelten Beiträge, höchstens das Tagesziel
//   Gesamtziel = Tagesziel × daysNeeded („Tagesziel an x von y Tagen“, angezeigt als Punkte)
//   geschafft = Summe der Tageswerte ≥ Gesamtziel UND jede Einheit hat an mindestens minFullDays Tagen ihren vollen Anteil gebracht
import type { TogetherStanding } from "./challenge-types";

export const TOGETHER_MIN_FULL_DAYS = 2;
export const TOGETHER_SLACKS = [0, 25] as const;

export interface TogetherInput {
  /** Einheiten (Team- bzw. Klassen-IDs) mit Kinderzahl (für den Anteil; mindestens 1) */
  units: { id: string; kids: number }[];
  goalPerKid: number;
  /** Prozent: 0 oder 25 */
  slack: number;
  /** x in „Tagesziel an x von y Tagen“ */
  daysNeeded: number;
  /** alle Tage des Zeitraums (YYYY-MM-DD), y = Anzahl */
  dates: string[];
  /** rohe Punkte je Tag und Einheit (nach den Regeln je Kind: Zeitfenster, Thema, Deckel je Übung, Höchstmenge je Kind) */
  raw: Record<string, Record<string, number>>;
  /** nur Tage bis einschließlich heute auswerten (spätere Tage leer) */
  today: string;
  minFullDays?: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function togetherOf(input: TogetherInput): TogetherStanding {
  const minFullDays = input.minFullDays ?? TOGETHER_MIN_FULL_DAYS;
  const shares: Record<string, number> = {};
  const caps: Record<string, number> = {};
  for (const u of input.units) {
    shares[u.id] = Math.max(1, Math.round(input.goalPerKid * Math.max(1, u.kids)));
    caps[u.id] = round1(shares[u.id]! * (1 + input.slack / 100));
  }
  const dailyGoal = Object.values(shares).reduce((a, b) => a + b, 0);
  const daysNeeded = Math.max(1, Math.min(input.daysNeeded, input.dates.length));
  const fullDays: Record<string, number> = Object.fromEntries(input.units.map((u) => [u.id, 0]));
  let total = 0;
  const days = input.dates.filter((d) => d <= input.today).map((date) => {
    const raw = input.raw[date] ?? {};
    const contrib: Record<string, number> = {};
    let sum = 0;
    for (const u of input.units) {
      const v = round1(Math.min(raw[u.id] ?? 0, caps[u.id]!));
      contrib[u.id] = v;
      sum += v;
      if ((raw[u.id] ?? 0) >= shares[u.id]!) fullDays[u.id]! += 1;
    }
    const dayTotal = round1(Math.min(sum, dailyGoal));
    total += dayTotal;
    return { date, contrib, total: dayTotal, reached: sum >= dailyGoal };
  });
  total = round1(total);
  const totalGoal = dailyGoal * daysNeeded;
  const everyoneIn = input.units.every((u) => (fullDays[u.id] ?? 0) >= minFullDays);
  return { dailyGoal, totalGoal, daysNeeded, daysTotal: input.dates.length, slack: input.slack, shares, caps, days, total, fullDays, minFullDays, reached: total >= totalGoal && everyoneIn };
}
