// Gemeinsame Hilfen der vier Wettbewerb-Dialoge (Neue Challenge, Challenge bearbeiten, Klasse gegen Klasse, Klasse gegen Klasse bearbeiten):
// Zahlen und Tage, Standardwerte je Art und die Sätze der Liste „So läuft es“. Nur reine Funktionen, keine Oberfläche.
import { DEFAULT_CHALLENGE_SETTINGS, DEFAULT_GOAL_PER_KID, type ScoreUnit, type TeamMode } from "../../shared/challenge-types";
import { togetherCount } from "./togetherUtil";

// ---------------------------------------------------------------------------
// Zahlen und Tage

/** Ganze Zahl aus einem Eingabefeld, in [min, max] geklemmt; leer oder keine Zahl = fallback */
export const clampInt = (value: string, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && value !== "" ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Vorschlag fürs Gesamtziel „Tagesziel an x von y Tagen“: gut die Hälfte der Tage (halbe Tageszahl abgerundet plus 1, höchstens alle Tage) */
export const suggestedDays = (dayCount: number) => Math.max(1, Math.min(Math.max(1, dayCount), Math.floor(dayCount / 2) + 1));

/** Gesamtziel „Tagesziel an x von y Tagen“ (Duelle): Eingabe leer = Vorschlag, sonst 1 bis y */
export const neededOf = (text: string, dayCount: number): number => {
  const fallback = suggestedDays(dayCount);
  const n = Math.round(Number(text));
  return text.trim() !== "" && Number.isFinite(n) ? Math.min(Math.max(1, dayCount), Math.max(1, n)) : fallback;
};

/** Höchstmenge aus dem Eingabefeld (Duelle): leer = unbegrenzt (null), sonst eine ganze Zahl; NaN = ungültig */
export const capOf = (text: string): number | null => (text.trim() === "" ? null : Math.round(Number(text)));

/** Höchstmenge je Kind und Tag bei neuen „Wer übt mehr“: 30 Punkte bzw. 12 Aufgaben (wie im Server) */
export const DEFAULT_DUEL_CAP: Record<ScoreUnit, number> = { points: 30, tasks: 12 };

export const addDays = (iso: string, days: number) => {
  const date = new Date(iso + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("sv-SE");
};

/** „2026-11-05“ als „5.11.“ */
export const shortDate = (iso: string) => (iso.length === 10 ? `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.` : "");

/** Zahl der Tage von … bis … (beide eingeschlossen); 0, wenn das Ende vor dem Anfang liegt */
export const dayCountOf = (startsOn: string, endsOn: string) =>
  endsOn >= startsOn ? Math.round((new Date(endsOn + "T12:00:00").getTime() - new Date(startsOn + "T12:00:00").getTime()) / 86400000) + 1 : 0;

/** „13. bis 19.11.“ (gleicher Monat) bzw. „28.11. bis 4.12.“; leer, wenn der Zeitraum nicht stimmt */
export function rangeShort(startsOn: string, endsOn: string): string {
  if (startsOn.length !== 10 || endsOn.length !== 10 || endsOn < startsOn) return "";
  const sameMonth = startsOn.slice(0, 7) === endsOn.slice(0, 7);
  return sameMonth ? `${Number(startsOn.slice(8, 10))}. bis ${shortDate(endsOn)}` : `${shortDate(startsOn)} bis ${shortDate(endsOn)}`;
}

/** Teile mit „ · “ verbinden, leere weglassen */
export const joinParts = (parts: readonly (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ");

export const unitWordOf = (unit: ScoreUnit) => (unit === "points" ? "Punkte" : "Aufgaben");

// ---------------------------------------------------------------------------
// Standardwerte je Art

/** Team-Challenge (Gegeneinander und Alle zusammen): Standard beim Anlegen */
export const TEAM_DEFAULTS = {
  unit: DEFAULT_CHALLENGE_SETTINGS.unit,
  goalPerKid: DEFAULT_GOAL_PER_KID,
  fromHour: DEFAULT_CHALLENGE_SETTINGS.fromHour,
  toHour: DEFAULT_CHALLENGE_SETTINGS.toHour,
  weightSteps: true,
  slack: 25,
};

/** Klasse gegen Klasse: Standard beim Anlegen (Höchstmenge: DEFAULT_DUEL_CAP) */
export const DUEL_DEFAULTS = {
  unit: "points" as ScoreUnit,
  goalPerKid: DEFAULT_GOAL_PER_KID,
  weightSteps: true,
  slack: 25,
  goalPercent: 80,
  activeOnly: false,
  dayWins: false,
};

// ---------------------------------------------------------------------------
// Sätze der Liste „So läuft es“

export const countSentence = (unit: ScoreUnit, weightSteps: boolean) =>
  unit === "points" ? `Punkte nach Stufe (1 bis 3)${weightSteps ? ", Aufgaben mit mehr Schritten zählen mehr" : ""}.` : "Jede richtige Aufgabe zählt 1, ein 2. Versuch halb.";

export const goalSentence = (goal: number, unit: ScoreUnit) => `Tagesziel ${togetherCount(goal, unitWordOf(unit))} je Kind.`;

/** cap null = keine Höchstmenge */
export const capSentence = (cap: number | null, unit: ScoreUnit) =>
  cap === null ? "Keine Höchstmenge je Kind und Tag." : `Höchstens ${togetherCount(cap, unitWordOf(unit))} je Kind und Tag.`;

export const denominatorSentence = (activeOnly: boolean, unit: ScoreUnit = "points") =>
  activeOnly ? `${unitWordOf(unit)} je Tag geteilt nur durch die Kinder, die an dem Tag üben.` : `${unitWordOf(unit)} geteilt durch alle Kinder der Klasse.`;

export const DAY_WINS_TEXT = "Jeder Tag zählt einzeln.";
export const GOAL_COUNTS_TEXT = "Wertung: Tagessieg 2 Punkte, geschafftes Tagesziel 1 Punkt.";
export const TEAM_OF_DAY_TEXT = "Der Tagessieger trägt am nächsten Tag einen Stern.";

export const windowSentence = (from: number, to: number) => `Es zählt von ${from} bis ${to} Uhr.`;

export const teamModeSentence = (mode: TeamMode) =>
  mode === "balanced" ? "Teams zufällig, aber ausgewogen gebildet." : mode === "random" ? "Teams ganz zufällig gebildet." : "Kinder wählen ihr Team selbst.";

/** from/reveal als Zahlen (Uhr); every = jeden Abend, sonst nur am letzten Abend */
export const secretSentence = (from: number | string, every: boolean, reveal: number | string) =>
  `Stand geheim ab ${from} Uhr ${every ? "jeden Abend" : "am letzten Abend"}, Auflösung am nächsten Morgen um ${reveal} Uhr.`;

/** „Alle zusammen“: Gesamtziel und Ausgleich; total null = Zahl der Kinder unbekannt */
export function togetherSentence(needed: number, dayCount: number, total: number | null, slack: number, unit: ScoreUnit): string {
  const goal = `Gesamtziel an ${needed} von ${dayCount} ${dayCount === 1 ? "Tag" : "Tagen"}${total !== null ? `, zusammen ${total} ${unitWordOf(unit)}` : ""}.`;
  return `${goal} ${slack === 0 ? "Kein Ausgleich." : "Ausgleich erlaubt."}`;
}

export const masterySentence = (percent: number) => `Wer ${percent} Prozent der Übungen zuerst sicher hat, gewinnt.`;

// ---------------------------------------------------------------------------
// „Warum?“-Zeilen (kurz, mit Beispiel)

export const WHY = {
  countPoints: "Aufgaben einer höheren Stufe bringen mehr Punkte als leichte. Der 2. Versuch zählt halb.",
  weightSteps: "Mit 2 Schritten zählt eine Aufgabe 1,5-fach, mit 3 oder mehr Schritten doppelt. Der 2. Versuch zählt halb.",
  countTasks: "Jede richtige Aufgabe zählt gleich viel, egal wie schwer sie ist. Beispiel: 10 richtige im 1. und 2 im 2. Versuch ergeben 11.",
  goal: "Das ist das Ziel für jedes Kind an einem Tag. Beispiel: Ein Team mit 4 Kindern hat bei 15 Punkten je Kind ein Teamziel von 60.",
  goalTogether: "Jedes Team bzw. jede Klasse hat einen Anteil: Tagesziel mal Zahl der Kinder. Beispiel: Ein Team mit 4 Kindern hat bei 15 Punkten je Kind einen Anteil von 60.",
  cap: "Mehr zählt an einem Tag nicht. So übt sich niemand am letzten Abend durch, und es kommt auf alle im Team an. Beispiel: Bei 30 zählen von 45 Punkten an einem Tag nur 30.",
  capDuel: "Mehr zählt an einem Tag nicht. So bleibt es fair, wenn einzelne Kinder sehr viel üben. Beispiel: Bei 30 zählen von 45 Punkten an einem Tag nur 30. Leer lassen heißt unbegrenzt.",
  window: "Es zählen nur Aufgaben aus diesem Zeitfenster. Beispiel: Eine Aufgabe um 21 Uhr zählt nicht, wenn das Fenster um 20 Uhr endet.",
  teamsBalanced: "Die Teams werden zufällig gebildet, aber so, dass fleißige und weniger aktive Kinder gleichmäßig verteilt sind. Niemand sieht Werte oder Ränge.",
  teamsRandom: "Die Kinder werden ganz zufällig auf die Teams verteilt, ohne auf Leistung zu achten.",
  teamsSelf: "Die Kinder wählen ihr Team selbst, solange die Teams gebildet werden.",
  goalCounts: "Ein Tagessieg bringt 2 Wertungspunkte, ein geschafftes Tagesziel ohne Sieg 1. Am Ende gewinnt das Team mit den meisten Wertungspunkten.",
  teamOfDay: "Das Team, das einen Tag gewinnt, trägt am nächsten Tag einen Stern. Dafür gibt es keine Punkte.",
  secretTeam: "Ab einer Uhrzeit sieht niemand mehr, wie viel die Teams üben. Gezählt wird weiter. Das Ergebnis wird am nächsten Morgen aufgelöst, du kannst vorher am Beamer auflösen.",
  secretDuel: "Am letzten Abend ab einer Uhrzeit sehen die Kinder nicht mehr, wie viel die Klassen üben. Gezählt wird weiter. Am nächsten Morgen wird automatisch aufgelöst, oder du löst vorher auf.",
  togetherTeam: "Je Tag zählt höchstens das Tagesziel der Klasse. Geschafft ist es, wenn das Gesamtziel erreicht ist und jedes Team an mindestens 2 Tagen seinen vollen Anteil gebracht hat.",
  togetherDuel: "Je Tag zählt höchstens das Tagesziel aller Klassen. Geschafft ist es, wenn das Gesamtziel erreicht ist und jede Klasse an mindestens 2 Tagen ihren vollen Anteil gebracht hat.",
  denominator: "Standard sind alle Kinder der Klasse, so zählt auch, wer nicht mitmacht. Mit „Nur Kinder, die mitmachen“ wird jeden Tag nur durch die Kinder geteilt, die an dem Tag mindestens eine zählende Aufgabe lösen. Wer nicht jeden Tag üben kann, zieht die Klasse an den anderen Tagen nicht herunter.",
  dayWins: "Jeden Tag gewinnt die Klasse mit den meisten Punkten je Kind an diesem Tag. Am Ende gewinnt, wer die meisten Tage gewonnen hat. Ein Endspurt entscheidet nur den letzten Tag.",
  mastery: "Gemessen wird der Anteil der Übungen, die neu sicher sind. Wer das Ziel zuerst erreicht, gewinnt.",
} as const;

/** Erklärung zum Ausgleich je Team bzw. Klasse (Server-Werte 0 und 25) */
export const slackWhy = (slack: number, who: "Team" | "Klasse") =>
  slack === 0
    ? `Kein Ausgleich: ${who === "Team" ? "jedes Team" : "jede Klasse"} muss ${who === "Team" ? "seinen" : "ihren"} Anteil selbst schaffen.`
    : `Ausgleich erlaubt: ${who === "Team" ? "ein Team" : "eine Klasse"} darf bis zu ein Viertel mehr bringen und so ${who === "Team" ? "andere Teams" : "andere Klassen"} ausgleichen.`;
