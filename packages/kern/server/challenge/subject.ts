// Challenges und Klasse gegen Klasse: Schnittstelle zum Fach der App (Punktequelle und Themen).
// Der Kern kennt weder Stufen noch Kurs-Level, sondern liest alles Fachliche aus `challengeSubject` der Weiche
// `@app/server/challenge.app.ts`. Regeln je Fach: packages/kern/docs/CHALLENGES.md, Abschnitt „Punkte je Fach“.
import type { Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { DuelTopic } from "../../src/shared/duel-types.ts";
import { stepFactor } from "../../src/shared/step-weight.ts";
import { HttpError } from "../errors.ts";
import { berlinDay } from "../weekgoal.ts";

/**
 * Eine zählende Einheit innerhalb einer Runde: `key` ist die Übung (bzw. das Level), für die der Deckel je Kind und Tag gilt.
 * `points` = Wert in der Zählart „Punkte“ (volles Gewicht), `tasks` = Wert in der Zählart „Aufgaben“ (Standard 1),
 * `half` = nur halb gewertet (richtig im zweiten Versuch), `steps` = Zahl der Schritte der Aufgabe („Schritt 1 von 2“; fehlt = 1),
 * wirkt nur mit CountRule.weightSteps und nur in der Zählart Punkte (`stepFactor`).
 */
export interface PointUnit { key: string; points: number; tasks?: number; half?: boolean; steps?: number }

/** Eine Runde (Abgabe) eines Kindes mit ihren zählenden Einheiten. Leere Runden darf eine Quelle weglassen. */
export interface PointRound { userId: string; at: string; units: PointUnit[] }

/**
 * Eine Punktequelle liefert die Runden der angegebenen Kinder im Zeitraum [lowerIso, upperIso) (nach Zeit sortiert).
 * Sie legt fest, WAS zählt und wie viele Punkte es gibt (auch, ob eine Aufgabe plausibel bearbeitet wurde); Zeitfenster,
 * Deckel, Teams und Tagessiege wendet der Kern an (`countPoints`).
 */
export interface PointSource {
  id: string;
  rounds(db: Db, userIds: readonly string[], lowerIso: string, upperIso: string): PointRound[];
}

/** „Wer ist zuerst sicher“ und Themen: Übungen eines Themas und Stand je Kind. Fehlt `mastery`, gibt es Themen und diese Art in der App nicht. */
export interface MasterySubject {
  /** Eingabe prüfen und das Thema vollständig machen (inkl. Anzeige-Text); wirft HttpError bei ungültigem Thema oder ohne Übungen */
  resolveTopic(catalog: BlockCatalog, raw: Partial<DuelTopic>): DuelTopic;
  /** Übungen des Themas; die Kennungen sind zugleich die `key` der Punkte-Einheiten */
  items(catalog: BlockCatalog, topic: DuelTopic): string[];
  /** Je Kind die Übungen des Themas, die jetzt sicher sind */
  sure(db: Db, catalog: BlockCatalog, topic: DuelTopic, kidIds: readonly string[], now: Date): Map<string, Set<string>>;
  /** Übungen, die es in dieser Klasse nicht gibt (z. B. abgewählt): Sie zählen für „sicher“ nicht mit */
  fehlen?(db: Db, classId: string): ReadonlySet<string>;
  /** Passt das Thema zum Jahrgang einer Klasse? (Apps mit Jahrgängen; ohne diese Funktion passt alles) */
  fitsGrade?(topic: DuelTopic, grade: number): boolean;
}

export interface ChallengeSubject {
  /** alle Quellen; ihre Runden werden zusammengeführt (nach Zeit) */
  pointSources: readonly PointSource[];
  mastery?: MasterySubject;
  /** Jahrgang einer Übung (Einheit), null = unbekannt; für „nur Klassenjahrgang und einen darunter“ (Apps mit Jahrgängen) */
  gradeOfUnit?(catalog: BlockCatalog, key: string): number | null;
}

// ---------------------------------------------------------------------------
// Zählregel (fachunabhängig)

const berlinHourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });
export const berlinHour = (date: Date) => Number(berlinHourFormat.format(date));

/** Eine gezählte Runde mit ihren Punkten */
export interface RoundPoints<R> { round: R; day: string; points: number }

export interface CountRule {
  startsOn: string; endsOn: string; fromHour: number; toHour: number; capPerBlock: number;
  /** Zählart (Standard Punkte) */
  unit?: "points" | "tasks";
  /** Höchstmenge je Kind und Tag über alle Übungen */
  capPerKidDay?: number;
  /** „Mehr Schritte, mehr Punkte“ (nur Zählart Punkte): Punkte einer Einheit mal `stepFactor(steps)`; fehlt oder false = jede Aufgabe 1× */
  weightSteps?: boolean;
  /** nur Einheiten dieser Übungen zählen */
  keep?: (key: string) => boolean;
}

export { stepFactor };

/**
 * Wert einer Einheit in der gewählten Zählart (zweiter Versuch zählt halb). Mit `weightSteps` zählt in der Zählart Punkte
 * die Schrittzahl mit (stepFactor); die Zählart Aufgaben bleibt unverändert.
 */
export const unitValue = (unit: PointUnit, mode: "points" | "tasks" = "points", weightSteps = false): number =>
  (mode === "tasks" ? unit.tasks ?? 1 : unit.points * (weightSteps ? stepFactor(unit.steps) : 1)) * (unit.half ? 0.5 : 1);

/**
 * Gemeinsame Punkteregel (Challenges und Klasse gegen Klasse, packages/kern/docs/CHALLENGES.md): je Kind, Übung und Tag
 * höchstens capPerBlock Einheiten, je Kind und Tag höchstens capPerKidDay Punkte (bzw. Aufgaben); nur im Zeitfenster
 * [fromHour, toHour) nach Ortszeit Europe/Berlin und an Tagen von startsOn bis endsOn; zweiter Versuch zählt halb.
 * `rounds` müssen nach Zeit sortiert sein.
 */
export function countPoints<R extends { userId: string; at: string; units: readonly PointUnit[] }>(
  rounds: readonly R[],
  rule: CountRule,
): RoundPoints<R>[] {
  const used = new Map<string, number>();
  const daily = new Map<string, number>();
  const out: RoundPoints<R>[] = [];
  for (const round of rounds) {
    const day = berlinDay(round.at);
    if (day < rule.startsOn || day > rule.endsOn) continue;
    const hour = berlinHour(new Date(round.at));
    if (hour < rule.fromHour || hour >= rule.toHour) continue;
    let points = 0;
    const dayKey = `${round.userId}|${day}`;
    for (const unit of round.units) {
      if (rule.keep && !rule.keep(unit.key)) continue;
      const key = `${round.userId}|${unit.key}|${day}`;
      const so = used.get(key) ?? 0;
      if (so >= rule.capPerBlock) continue;
      let value = unitValue(unit, rule.unit, rule.weightSteps === true);
      if (rule.capPerKidDay !== undefined) {
        const left = rule.capPerKidDay - (daily.get(dayKey) ?? 0);
        if (left <= 0) continue;
        value = Math.min(value, left);
      }
      used.set(key, so + 1);
      daily.set(dayKey, (daily.get(dayKey) ?? 0) + value);
      points += value;
    }
    if (points > 0) out.push({ round, day, points });
  }
  return out;
}

/** Runden aller Quellen einer App, nach Zeit sortiert (bei gleicher Zeit bleibt die Reihenfolge der Quelle) */
export function collectRounds(sources: readonly PointSource[], db: Db, userIds: readonly string[], lowerIso: string, upperIso: string): PointRound[] {
  if (!userIds.length) return [];
  const all = sources.flatMap((source) => source.rounds(db, userIds, lowerIso, upperIso));
  return sources.length > 1 ? all.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)) : all;
}

export const noMastery = (): never => { throw new HttpError(400, "Themen und „Wer ist zuerst sicher“ gibt es in dieser App nicht."); };

/** Auf eine Nachkommastelle runden (Anzeige rundet weiter) */
export const round1 = (n: number): number => Math.round(n * 10) / 10;
