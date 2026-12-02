// Verteilung der Punkte einer Challenge bzw. von „Klasse gegen Klasse“ für die Lehrkraft (MCP challenge_stand): je Team bzw. Klasse
// und Tag die Punkte und wie viele Kinder dazu beigetragen haben, dazu wie breit die Punkte verteilt sind. Nie wer: das Ergebnis enthält
// keine Kinder, keine Pseudonyme und keine Einzelpunkte (Grundsatz in packages/kern/docs/CHALLENGES.md). Gerechnet wird nach der
// heutigen Regel; der offizielle Stand (festgeschriebene Tage, Teilen durch die Kinder) bleibt der von challengeStanding/duelStanding.

import { round1 } from "./subject.ts";

/** Eine gezählte Runde: Einheit (Team oder Klasse), Kind, Tag, Punkte nach allen Regeln */
export interface CountedGain { unit: string; userId: string; day: string; points: number }

export interface SpreadUnit {
  id: string;
  /** Kinder der Einheit (Mitglieder des Teams bzw. der Klasse) */
  kids: number;
  /** Kinder, die im Zeitraum mindestens einen Punkt geholt haben */
  kidsWithPoints: number;
  total: number;
  /** je Tag: Punkte und Zahl der Kinder mit Punkten */
  days: { date: string; points: number; kids: number }[];
  /** Anteil des stärksten Tages an allen Punkten (Prozent, null ohne Punkte) */
  topDayShare: number | null;
  /** Anteil der drei Kinder mit den meisten Punkten an allen Punkten (Prozent; null ohne Punkte oder bei weniger als 6 Kindern mit Punkten) */
  top3Share: number | null;
}

export interface Spread {
  units: SpreadUnit[];
  /** Anteil des letzten Tages an allen Punkten (Prozent, null ohne Punkte) */
  lastDayShare: number | null;
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);

/** Verteilung aus den gezählten Runden; dayList = Tage im Zeitraum (bis heute bzw. bis zum Ende) */
export function spreadOf(units: readonly { id: string; kids: number }[], gains: readonly CountedGain[], dayList: readonly string[]): Spread {
  const out = units.map((unit): SpreadUnit => {
    const own = gains.filter((g) => g.unit === unit.id);
    const perKid = new Map<string, number>();
    for (const g of own) perKid.set(g.userId, (perKid.get(g.userId) ?? 0) + g.points);
    const total = own.reduce((sum, g) => sum + g.points, 0);
    const days = dayList.map((date) => {
      const ofDay = own.filter((g) => g.day === date);
      return { date, points: round1(ofDay.reduce((sum, g) => sum + g.points, 0)), kids: new Set(ofDay.map((g) => g.userId)).size };
    });
    const top3 = [...perKid.values()].sort((a, b) => b - a).slice(0, 3).reduce((sum, v) => sum + v, 0);
    return {
      id: unit.id, kids: unit.kids, kidsWithPoints: perKid.size, total: round1(total), days,
      topDayShare: percent(Math.max(0, ...days.map((d) => d.points)), total),
      top3Share: perKid.size >= 6 ? percent(top3, total) : null,
    };
  });
  const all = gains.reduce((sum, g) => sum + g.points, 0);
  const last = dayList[dayList.length - 1];
  return { units: out, lastDayShare: last ? percent(gains.filter((g) => g.day === last).reduce((sum, g) => sum + g.points, 0), all) : null };
}
