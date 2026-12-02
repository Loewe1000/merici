// Hilfen für „Alle zusammen“ (Gemeinschafts-Challenge): Wörter, Datum, Spielraum eines Teams heute.
// Die Rechnung selbst steht in shared/together.ts (Server); hier nur Anzeige und „was kann mein Team heute noch beitragen“.
import type { TogetherStanding } from "../../shared/challenge-types";

/** „Mo., 3.11.“ */
export function togetherDateLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year!, month! - 1, day).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
}

/** „1 Punkt“, „12 Aufgaben“ (unitWord = „Punkte“ oder „Aufgaben“) */
export function togetherCount(n: number, unitWord: string): string {
  const r = Math.round(n);
  const one = unitWord === "Aufgaben" ? "Aufgabe" : unitWord === "Punkte" ? "Punkt" : unitWord;
  return `${r} ${r === 1 ? one : unitWord}`;
}

/** „an 1 von 2 Tagen voll dabei“ bzw. (Soll erreicht) „an 3 Tagen voll dabei“ */
export function fullDaysText(done: number, needed: number): string {
  if (done >= needed) return `an ${done} ${done === 1 ? "Tag" : "Tagen"} voll dabei`;
  return `an ${done} von ${needed} ${needed === 1 ? "Tag" : "Tagen"} voll dabei`;
}

export interface TogetherRoom {
  /** Anteil der Einheit am Tagesziel */
  share: number;
  /** Maximum der Einheit pro Tag (Anteil mit Spielraum) */
  cap: number;
  /** bisher heute gezählt (gedeckelt) */
  done: number;
  /** noch bis zum eigenen Anteil (0, wenn schon erreicht) */
  toShare: number;
  /** noch bis zum Maximum (0, wenn erreicht) */
  toCap: number;
}

/** Was die Einheit (Team) an diesem Tag schon gebracht hat und wie viel noch geht */
export function togetherRoom(t: TogetherStanding, unitId: string, date: string): TogetherRoom {
  const share = t.shares[unitId] ?? 0;
  const cap = t.caps[unitId] ?? share;
  const done = t.days.find((d) => d.date === date)?.contrib[unitId] ?? 0;
  return { share, cap, done, toShare: Math.max(0, Math.ceil(share - done)), toCap: Math.max(0, Math.floor(cap - done)) };
}

/** Satz für Kinder: „Dein Team kann heute noch 12 Punkte beitragen.“ (bis zum Maximum; über dem eigenen Anteil steht es als Zugabe) */
export function togetherRoomText(room: TogetherRoom, unitWord: string, who = "Dein Team"): string {
  if (room.toCap <= 0) return `${who} hat heute das Maximum erreicht. Mehr zählt heute nicht.`;
  if (room.toShare > 0) return `${who} kann heute noch ${togetherCount(room.toCap, unitWord)} beitragen. Bis zum eigenen Anteil fehlen ${togetherCount(room.toShare, unitWord)}.`;
  return `${who} hat ${who.startsWith("Deine") ? "ihren" : "seinen"} Anteil geschafft. Heute ist noch Platz für ${togetherCount(room.toCap, unitWord)}.`;
}

/** Namen des Spielraums für die Anzeige */
export const slackLabel = (slack: number) => (slack === 0 ? "Kein Ausgleich" : "Ausgleich erlaubt");

/** Satz zum Gesamtziel: „Tagesziel an 4 von 7 Tagen“ */
export const goalDaysText = (t: Pick<TogetherStanding, "daysNeeded" | "daysTotal">) => `Tagesziel an ${t.daysNeeded} von ${t.daysTotal} ${t.daysTotal === 1 ? "Tag" : "Tagen"}`;

/** Spielregeln in Kindersprache (Team-Seite, „So geht's“) */
export function togetherRules(t: Pick<TogetherStanding, "daysNeeded" | "daysTotal" | "totalGoal" | "dailyGoal" | "slack" | "minFullDays">, unitWord: string): string[] {
  return [
    "Alle Teams arbeiten zusammen und haben ein gemeinsames Ziel. Es gibt keine Sieger und keine Rangfolge.",
    `Jedes Team hat einen Anteil am Tagesziel der Klasse (${t.dailyGoal} ${unitWord}). ${t.slack === 0 ? "Dein Team kann am Tag höchstens seinen Anteil beitragen." : "Dein Team kann am Tag höchstens seinen Anteil plus ein Viertel beitragen, so kann es ein anderes Team ausgleichen."}`,
    `Je Tag zählt höchstens das Tagesziel. Das Gesamtziel: ${goalDaysText(t)}, das sind ${t.totalGoal} ${unitWord}.`,
    `Geschafft ist es, wenn das Gesamtziel erreicht ist und jedes Team an mindestens ${t.minFullDays} Tagen seinen vollen Anteil gebracht hat.`,
  ];
}
