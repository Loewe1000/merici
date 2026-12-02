// Geheime Phase (Team-Challenges): Hilfen für Kinder- und Lehrkraft-Ansicht. Nur Texte und Zeitrechnung, keine Werte.
// Vertrag: challenge-types.ts (ChallengeSettings.secretFromHour/secretDays/revealHour, ChallengeSecret). Ortszeit Berlin.
import type { Challenge, ChallengeSecret } from "../../shared/challenge-types";
import type { Duel } from "../../shared/duel-types";
import { berlinNow, dayLabel } from "./kidChallengeUtil";

export const DEFAULT_REVEAL_HOUR = 8;

export interface SecretNow {
  /** der heutige Tag ist gerade verdeckt: die Zahlen sind eingefroren */
  frozen: boolean;
  /** Tag, dessen Sieger verdeckt ist */
  day: string;
  /** „Geheim seit 18 Uhr · Auflösung morgen um 8 Uhr“ (bzw. am Morgen danach ohne „Geheim seit“) */
  line: string;
  /** „morgen um 8 Uhr“ bzw. „heute um 8 Uhr“ */
  revealText: string;
  /** „18 Uhr“ */
  sinceText: string;
}

const hourOf = (iso: string) => berlinNow(new Date(iso));

/**
 * Zustand der laufenden geheimen Phase aus `secret` (null = keine). `result`: „Klasse gegen Klasse“, da wird nach Mitternacht das
 * Ergebnis aufgelöst statt eines Tagessiegers.
 */
export function secretNow(secret: ChallengeSecret | undefined, todayDate: string, now: Date, options: { result?: boolean } = {}): SecretNow | null {
  if (!secret) return null;
  const since = hourOf(secret.since);
  const reveal = hourOf(secret.revealAt);
  const when = reveal.day === berlinNow(now).day ? "heute" : reveal.day === berlinNow(new Date(now.getTime() + 86400000)).day ? "morgen" : dayLabel(reveal.day);
  const revealText = `${when} um ${reveal.hour} Uhr`;
  const frozen = secret.day === todayDate;
  return {
    frozen, day: secret.day, revealText, sinceText: `${since.hour} Uhr`,
    line: frozen ? `Geheim seit ${since.hour} Uhr · Auflösung ${revealText}` : options.result ? `Das Ergebnis wird ${revealText} aufgelöst` : `Der Tagessieger vom ${dayLabel(secret.day)} wird ${revealText} aufgelöst`,
  };
}

/** Läuft die Regel „Geheime Phase“ an diesem Tag (laut Einstellung)? */
export const secretAppliesOn = (challenge: Challenge, date: string): boolean =>
  challenge.settings.secretFromHour !== undefined && (challenge.settings.secretDays !== "last" || date === challenge.endsOn);

/**
 * Kleiner Hinweis vorab („Ab 18 Uhr wird es geheim“), solange die Phase noch nicht begonnen hat. null = keiner nötig
 * (aus, beendet oder die Phase läuft schon).
 */
export function secretAhead(challenge: Challenge, todayDate: string): string | null {
  const from = challenge.settings.secretFromHour;
  if (from === undefined || challenge.state === "ended") return null;
  if (challenge.settings.secretDays === "last") {
    return todayDate >= challenge.endsOn && challenge.state === "running" ? `Ab ${from} Uhr wird es geheim` : `Am letzten Tag (${dayLabel(challenge.endsOn)}) wird es ab ${from} Uhr geheim`;
  }
  return `Ab ${from} Uhr wird es geheim`;
}

/** Erklärsatz für die Team-Seite des Kindes */
export function secretRule(challenge: Challenge): string | null {
  const s = challenge.settings;
  if (s.secretFromHour === undefined) return null;
  const when = s.secretDays === "last" ? `Am letzten Abend ab ${s.secretFromHour} Uhr` : `Jeden Abend ab ${s.secretFromHour} Uhr`;
  return `${when} sieht niemand mehr, wie viel die Teams üben. Gezählt wird weiter. Der Tagessieger wird am nächsten Morgen um ${s.revealHour ?? DEFAULT_REVEAL_HOUR} Uhr aufgelöst.`;
}

/**
 * „Klasse gegen Klasse“: Vorhinweis für Kinder („Ab 18 Uhr wird es geheim“) mit Erklärung, solange die Phase noch nicht läuft.
 * null = keiner nötig (aus, vorbei oder die Phase läuft schon).
 */
export function duelSecretAhead(duel: Duel, todayDate: string): string | null {
  const practice = duel.settings.practice;
  const from = practice?.secretFromHour;
  if (from === undefined || duel.kind !== "practice" || duel.state !== "running") return null;
  const reveal = `Das Ergebnis wird am nächsten Morgen um ${practice?.revealHour ?? DEFAULT_REVEAL_HOUR} Uhr aufgelöst.`;
  return todayDate >= duel.endsOn ? `Ab ${from} Uhr wird es geheim. ${reveal}` : `Am letzten Tag (${dayLabel(duel.endsOn)}) wird es ab ${from} Uhr geheim. ${reveal}`;
}
