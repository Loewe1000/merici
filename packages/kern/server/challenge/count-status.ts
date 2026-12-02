// Persönlicher Zählstand eines Kindes: warum Üben für die Challenge (bzw. Klasse gegen Klasse) gerade zählt oder nicht, soweit das
// nur der Server weiß (Höchstmenge je Tag, Deckel je Übung, Themenregel). Das Zeitfenster rechnet der Client (kidChallengeUtil.ts).
// Dieselbe Regel wie countPoints (subject.ts); packages/kern/docs/CHALLENGES.md, „Zeitfenster“ und „Zählstand“.
import type { BlockCount, KidCountStatus } from "../../src/shared/challenge-types.ts";
import { berlinDay } from "../weekgoal.ts";
import { berlinHour, countPoints, round1, type CountRule, type PointRound } from "./subject.ts";

/** `rounds` = Runden dieses Kindes im Zeitraum der Challenge (nach Zeit sortiert, ab Beitritt bzw. Start), `today` = Berlin-Tag */
export function kidCountStatus(rounds: readonly PointRound[], rule: CountRule, today: string, topicText?: string): KidCountStatus {
  const unit = rule.unit ?? "points";
  const gained = gainedToday(rounds, rule, today);
  const perKey = unitsToday(rounds, rule, today);
  const fullBlocks = [...perKey.values()].filter((n) => n >= rule.capPerBlock).length;
  const left = rule.capPerKidDay === undefined ? undefined : Math.max(0, round1(rule.capPerKidDay - gained));
  return { unit, dayCapReached: left !== undefined && left <= 0, ...(left !== undefined ? { leftToday: left } : {}), fullBlocks, ...(topicText ? { topicText } : {}) };
}

/** Einheiten je Übung heute im Zeitfenster (nur die, die zur Themenregel passen) */
function unitsToday(rounds: readonly PointRound[], rule: CountRule, today: string): Map<string, number> {
  const perKey = new Map<string, number>();
  for (const round of rounds) {
    if (berlinDay(round.at) !== today) continue;
    const hour = berlinHour(new Date(round.at));
    if (hour < rule.fromHour || hour >= rule.toHour) continue;
    for (const u of round.units) if (!rule.keep || rule.keep(u.key)) perKey.set(u.key, (perKey.get(u.key) ?? 0) + 1);
  }
  return perKey;
}

/**
 * Player: zählt Üben in diesen Übungen gerade? Je Übung „zaehlt“, „thema“ (passt nicht zur Themenregel) oder „voll“ (Deckel je
 * Übung heute erreicht). Zeitfenster und Höchstmenge je Tag stehen daneben (KidBlockCount); hier nur, was je Übung gilt.
 */
export function blockCounts(rounds: readonly PointRound[], rule: CountRule, today: string, blockIds: readonly string[]): Record<string, BlockCount> {
  const perKey = unitsToday(rounds, rule, today);
  return Object.fromEntries(blockIds.map((id) => [id, rule.keep && !rule.keep(id) ? "thema" : (perKey.get(id) ?? 0) >= rule.capPerBlock ? "voll" : "zaehlt"]));
}

/** Was das Kind heute schon für die Challenge geholt hat (nach allen Regeln: Zeitfenster, Thema, Deckel, Höchstmenge) */
export function gainedToday(rounds: readonly PointRound[], rule: CountRule, today: string): number {
  return round1(countPoints(rounds, rule).filter((p) => p.day === today).reduce((sum, p) => sum + p.points, 0));
}
