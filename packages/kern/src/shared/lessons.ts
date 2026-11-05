// Unterrichtsstunden und freie Tage für die Startseite der Lehrkraft: nächste/letzte Stunde einer Klasse (nur an Schultagen),
// Wochentag-Datum und der Ferien-/Feiertagshinweis. Rein rechnerisch (JJJJ-MM-TT), läuft in Browser und Server.
import { ferienAt, isFreeDay, isSchoolDay } from "./schoolcalendar";

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const noon = (day: string) => new Date(day + "T12:00:00Z");
export const addDay = (day: string, n: number) => { const d = noon(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Wochentag 0 = So … 6 = Sa */
export const weekdayOf = (day: string) => noon(day).getUTCDay();
/** „Di 3.11.“ – Datum immer mit Wochentag (kein Punkt nach dem Wochentag, kein Monatsname); das Jahr nur, wenn es nicht das aktuelle ist: „Di 5.1.2027“ */
export const wdDate = (day: string, thisYear = new Date().getFullYear()) => {
  const d = noon(day);
  const year = d.getUTCFullYear() === thisYear ? "" : String(d.getUTCFullYear());
  return `${WD[d.getUTCDay()]} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.${year}`;
};

/** Liegt der Tag in den Ferien oder ist Feiertag (ein gewöhnliches Wochenende zählt nicht)? Name für den Hinweis „liegt in den Ferien“; sonst null */
export function freeDayName(day: string): string | null {
  if (isFreeDay(day)) return ferienName(day) ?? "Feiertag";
  const wd = weekdayOf(day);
  if (wd !== 0 && wd !== 6) return null;
  // Wochenende direkt vor/nach Ferien (oder Feiertag): gehört zum freien Block, wenn dort ein Werktag frei ist
  let name: string | null = null;
  for (const step of [-1, 1]) {
    for (let d = addDay(day, step), i = 0; !isSchoolDay(d) && i < 120; d = addDay(d, step), i++) {
      const w = weekdayOf(d);
      if (w !== 0 && w !== 6 && isFreeDay(d)) { name ??= ferienName(d) ?? "Feiertag"; break; }
    }
    if (name) break;
  }
  return name;
}

/** nächste Unterrichtsstunde ab heute (heute eingeschlossen), nur an Schultagen; null = keine Stunden oder 3 Wochen nichts */
export function nextLessonDay(lessonDays: readonly number[], today: string): string | null {
  if (!lessonDays.length) return null;
  for (let i = 0; i < 60; i++) {
    const day = addDay(today, i);
    if (lessonDays.includes(weekdayOf(day)) && isSchoolDay(day)) return day;
  }
  return null;
}

/** letzte Unterrichtsstunde vor heute (nur Schultage); null = keine Stunden eingetragen oder lange nichts */
export function lastLessonDay(lessonDays: readonly number[], today: string): string | null {
  if (!lessonDays.length) return null;
  for (let i = 1; i <= 60; i++) {
    const day = addDay(today, -i);
    if (lessonDays.includes(weekdayOf(day)) && isSchoolDay(day)) return day;
  }
  return null;
}

/** Name der Ferien, in die ein Tag fällt (aus dem Ferienkalender); null = keine Ferien */
export function ferienName(day: string): string | null {
  return ferienAt(day)?.[2] ?? null;
}

/** freier Block ab `from` bis vor den nächsten Schultag (Wochenenden eingeschlossen); `name` nur, wenn mindestens ein Werktag frei ist */
function freeBlock(from: string): { to: string; name: string | null } {
  let to = from, name: string | null = null;
  for (let day = from, i = 0; !isSchoolDay(day) && i < 120; day = addDay(day, 1), i++) {
    to = day;
    const wd = weekdayOf(day);
    if (wd !== 0 && wd !== 6 && isFreeDay(day)) name ??= ferienName(day) ?? "Feiertag";
  }
  return { to, name };
}

/**
 * Hinweis oben auf der Startseite: mitten in den Ferien/an einem Feiertag „Herbstferien bis So 25.10.“, in der Woche davor
 * „Ab Sa 10.10. Herbstferien. Fr 9.10. ist letzter Schultag“. Gewöhnliche Wochenenden geben keinen Hinweis.
 */
export function holidayNote(today: string): string | null {
  const wd_ = (day: string) => wdDate(day, Number(today.slice(0, 4)));
  if (!isSchoolDay(today)) {
    const { to, name } = freeBlock(today);
    // der Block kann schon gestern begonnen haben (Freitag Feiertag, heute Samstag): Werktage davor mitzählen
    let before: string | null = name;
    for (let day = addDay(today, -1), i = 0; !before && !isSchoolDay(day) && i < 120; day = addDay(day, -1), i++) {
      const wd = weekdayOf(day);
      if (wd !== 0 && wd !== 6 && isFreeDay(day)) before = ferienName(day) ?? "Feiertag";
    }
    return before ? `${before} bis ${wd_(to)}` : null;
  }
  for (let i = 1; i <= 7; i++) {
    const day = addDay(today, i);
    if (isSchoolDay(day)) continue;
    const { to, name } = freeBlock(day);
    if (name) return `Ab ${wd_(day)} ${name === "Feiertag" ? "frei (Feiertag)" : name}. ${wd_(addDay(day, -1))} ist letzter Schultag`;
    i += (noon(to).getTime() - noon(day).getTime()) / 86_400_000;
  }
  return null;
}
