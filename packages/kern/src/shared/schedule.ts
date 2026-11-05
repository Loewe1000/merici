// Unterrichtstage einer Klasse und Termin-Vorschläge – gemeinsam für Server (Prüfen, MCP, Tests) und Oberfläche.
// Wochentage wie Date.getDay(): 1 = Mo … 5 = Fr (Wochenende gibt es als Unterrichtstag nicht).
// Ein Hausaufgaben-Termin ist der Tag der Unterrichtsstunde: bis zur Stunde an diesem Tag ist die Hausaufgabe zu erledigen.
import { isSchoolDay } from "./schoolcalendar";

export const WEEKDAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;
export const WEEKDAY_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"] as const;
/** Mo–Fr in Reihenfolge */
export const SCHOOL_WEEKDAYS = [1, 2, 3, 4, 5] as const;

/** Unterrichtstage prüfen: nur 1–5, ohne Doppelte, aufsteigend; null = ungültig */
export function normalizeLessonDays(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length > 5) return null;
  if (!value.every((day) => typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 5)) return null;
  return [...new Set(value as number[])].sort((a, b) => a - b);
}

/** gespeicherte Spalte (JSON) lesen; kaputt oder leer → [] */
export function parseLessonDays(json: string | null | undefined): number[] {
  if (!json) return [];
  try { return normalizeLessonDays(JSON.parse(json)) ?? []; } catch { return []; }
}

/** „Di, Do“ */
export function lessonDaysText(days: readonly number[]): string {
  return days.map((day) => WEEKDAY_SHORT[day]).join(", ");
}

/** „Dienstag“, „Dienstag und Donnerstag“ (für Sätze) */
export function lessonDaysLong(days: readonly number[]): string {
  const names = days.map((day) => WEEKDAY_LONG[day]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}` : names.join("");
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12);
}

export const weekdayOf = (iso: string) => parseIso(iso).getDay();
const toIso = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
const addDays = (date: Date, days: number) => { const next = new Date(date); next.setDate(next.getDate() + days); return next; };

/** „Di 29.9.“ */
export function shortDue(iso: string): string {
  const date = parseIso(iso);
  return `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.`;
}

/** Ist das Datum ein Unterrichtstag? (ohne eingestellte Tage: immer true) */
export function isLessonDay(iso: string, days: readonly number[]): boolean {
  return days.length === 0 || days.includes(weekdayOf(iso));
}

/**
 * Unterrichtstage aus bisherigen Terminen erraten (Mo–Fr, häufigste zuerst, höchstens 3; Ausreißer – seltener als ein
 * Viertel aller Termine – fallen weg). Nur als Vorschlag, solange die Lehrkraft nichts eingestellt hat.
 */
export function guessLessonDays(dueDates: readonly (string | null)[]): number[] {
  const counts = new Map<number, number>();
  let total = 0;
  for (const due of dueDates) {
    if (!due) continue;
    const day = weekdayOf(due);
    if (day < 1 || day > 5) continue;
    counts.set(day, (counts.get(day) ?? 0) + 1);
    total++;
  }
  return [...counts]
    .filter(([, n]) => n * 4 >= total)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 3)
    .map(([day]) => day)
    .sort((a, b) => a - b);
}

/** Vorschlag im Verteilen-Dialog: next/second/week sind feste Plätze (auch bei mehreren Klassen je Klasse ein Datum) */
export type DueSlot = "next" | "second" | "week";
export interface DueSuggestion { slot: DueSlot; iso: string; hint: string }

/**
 * Termin-Vorschläge, frühestens morgen (heute zählt nicht als „nächste Stunde“).
 * Mit Unterrichtstagen: nächste Stunde, übernächste Stunde, „in einer Woche“ = die Stunde eine Woche nach der nächsten.
 * Ohne: nächster Schultag, übernächster Schultag, in einer Woche (Wochenende → Montag).
 * Liefert immer alle drei Plätze; bei nur einem Unterrichtstag fallen „übernächste Stunde“ und „in einer Woche“ zusammen.
 */
export function dueSuggestions(today: string, lessonDays: readonly number[] = []): DueSuggestion[] {
  const start = parseIso(today);
  const days = lessonDays.filter((day) => day >= 1 && day <= 5);
  if (days.length) {
    // nur Unterrichtsstunden an Schultagen (Ferien und Feiertage überspringen); ein Ferienblock kann > 2 Wochen dauern
    const lessons: Date[] = [];
    for (let offset = 1; offset <= 70 && lessons.length < 2; offset++) {
      const date = addDays(start, offset);
      if (days.includes(date.getDay()) && isSchoolDay(toIso(date))) lessons.push(date);
    }
    if (lessons.length === 2) {
      // „in einer Woche“: eine Woche nach der nächsten Stunde – fällt das in Ferien, die nächste Stunde danach
      let week = addDays(lessons[0], 7);
      for (let i = 0; i < 70 && !(days.includes(week.getDay()) && isSchoolDay(toIso(week))); i++) week = addDays(week, 1);
      return [
        { slot: "next", iso: toIso(lessons[0]), hint: "nächste Stunde" },
        { slot: "second", iso: toIso(lessons[1]), hint: "übernächste Stunde" },
        { slot: "week", iso: toIso(week), hint: "in einer Woche" },
      ];
    }
  }
  const schoolDay = (date: Date) => { let next = date; for (let i = 0; i < 70 && !isSchoolDay(toIso(next)); i++) next = addDays(next, 1); return next; };
  const first = schoolDay(addDays(start, 1));
  return [
    { slot: "next", iso: toIso(first), hint: "nächster Schultag" },
    { slot: "second", iso: toIso(schoolDay(addDays(first, 1))), hint: "übernächster Schultag" },
    { slot: "week", iso: toIso(schoolDay(addDays(start, 7))), hint: "in einer Woche" },
  ];
}

/** Vorschläge ohne doppelte Termine (für die Chips einer einzelnen Klasse) */
export function distinctSuggestions(list: readonly DueSuggestion[]): DueSuggestion[] {
  return list.filter((item, index) => list.findIndex((other) => other.iso === item.iso) === index);
}
