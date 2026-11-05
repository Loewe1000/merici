// Schulkalender Niedersachsen: Ferien und gesetzliche Feiertage. Grundlage für „Schultage“ (Nachfragen im Lernstand,
// Wochenziel der Kinder). Ferien aus der amtlichen „Übersicht über die Schulferien in Niedersachsen“ des Kultusministeriums
// (mk.niedersachsen.de/download/190058, Stand Nov. 2022), jeweils erster und letzter Ferientag. Bewegliche Ferientage einzelner
// Schulen sind nicht enthalten. Zur Laufzeit kommen die Ferien aus der Datenbank (setFerien; Admins aktualisieren sie von openholidaysapi.org), FERIEN_NDS ist Startbestand und Rückfall.

/** [erster, letzter Ferientag] als JJJJ-MM-TT */
export const FERIEN_NDS: readonly (readonly [string, string])[] = [
  // 2024
  ["2024-02-01", "2024-02-02"], ["2024-03-18", "2024-03-28"], ["2024-05-10", "2024-05-10"], ["2024-05-21", "2024-05-21"],
  ["2024-06-24", "2024-08-03"], ["2024-10-04", "2024-10-19"], ["2024-11-01", "2024-11-01"], ["2024-12-23", "2025-01-04"],
  // 2025
  ["2025-02-03", "2025-02-04"], ["2025-04-07", "2025-04-19"], ["2025-04-30", "2025-04-30"], ["2025-05-02", "2025-05-02"],
  ["2025-05-30", "2025-05-30"], ["2025-06-10", "2025-06-10"], ["2025-07-03", "2025-08-13"], ["2025-10-13", "2025-10-25"],
  ["2025-12-22", "2026-01-05"],
  // 2026
  ["2026-02-02", "2026-02-03"], ["2026-03-23", "2026-04-07"], ["2026-05-15", "2026-05-15"], ["2026-05-26", "2026-05-26"],
  ["2026-07-02", "2026-08-12"], ["2026-10-12", "2026-10-24"], ["2026-12-23", "2027-01-09"],
  // 2027
  ["2027-02-01", "2027-02-02"], ["2027-03-22", "2027-04-03"], ["2027-05-07", "2027-05-07"], ["2027-05-18", "2027-05-18"],
  ["2027-07-08", "2027-08-18"], ["2027-10-16", "2027-10-30"], ["2027-12-23", "2028-01-08"],
  // 2028
  ["2028-01-31", "2028-02-01"], ["2028-04-10", "2028-04-22"], ["2028-05-26", "2028-05-26"], ["2028-06-06", "2028-06-06"],
  ["2028-07-20", "2028-08-30"], ["2028-10-02", "2028-10-02"], ["2028-10-23", "2028-11-04"], ["2028-12-27", "2029-01-06"],
  // 2029
  ["2029-02-01", "2029-02-02"], ["2029-03-19", "2029-04-03"], ["2029-04-30", "2029-04-30"], ["2029-05-11", "2029-05-11"],
  ["2029-05-22", "2029-05-22"], ["2029-07-19", "2029-08-29"], ["2029-10-04", "2029-10-05"], ["2029-10-22", "2029-11-02"],
  ["2029-12-21", "2030-01-05"],
  // 2030
  ["2030-01-31", "2030-02-01"], ["2030-04-08", "2030-04-23"], ["2030-05-31", "2030-05-31"], ["2030-06-11", "2030-06-11"],
  ["2030-07-11", "2030-08-21"],
];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 12));

/** Ostersonntag (Gauß/Meeus, gregorianisch) */
function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, month, day);
}

const holidayCache = new Map<number, Set<string>>();
/** Gesetzliche Feiertage in Niedersachsen (seit 2018 mit Reformationstag) */
export function feiertageNds(y: number): Set<string> {
  const cached = holidayCache.get(y);
  if (cached) return cached;
  const e = easter(y);
  const off = (n: number) => { const d = new Date(e); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const set = new Set([`${y}-01-01`, off(-2), off(1), `${y}-05-01`, off(39), off(50), `${y}-10-03`, `${y}-10-31`, `${y}-12-25`, `${y}-12-26`]);
  holidayCache.set(y, set);
  return set;
}

/** Ferienblock mit Namen: [erster, letzter Tag, Name] (JJJJ-MM-TT) */
export type FerienEntry = readonly [from: string, to: string, name: string];

/** Name der Ferien nach Lage im Jahr (Rückfall und Startbestand, solange die Datenbank keinen Namen hat) */
export function guessFerienName(from: string, to: string): string {
  const month = Number(from.slice(5, 7));
  const days = (utc(Number(to.slice(0, 4)), Number(to.slice(5, 7)), Number(to.slice(8, 10))).getTime() - utc(Number(from.slice(0, 4)), month, Number(from.slice(8, 10))).getTime()) / 86_400_000 + 1;
  if (days <= 2 && month >= 4 && month <= 11 && month !== 7) return "schulfreier Tag";
  if (month === 12) return "Weihnachtsferien";
  if (month === 1 || month === 2) return "Halbjahresferien";
  if (month === 3 || month === 4) return "Osterferien";
  if (month === 7 || month === 8 || (month === 6 && days > 14)) return "Sommerferien";
  if (month === 10) return "Herbstferien";
  return "schulfrei";
}

/** eingebaute Ferien mit Namen (Rückfall und Startbestand der Datenbank) */
export const FERIEN_BUILTIN: readonly FerienEntry[] = FERIEN_NDS.map(([from, to]) => [from, to, guessFerienName(from, to)] as const);

let ferien: readonly FerienEntry[] = FERIEN_BUILTIN;

/** Die verwendeten Ferien ersetzen (Server: aus der Datenbank; Browser: von /api/calendar/ferien). Leere Liste = nur Wochenenden und Feiertage. */
export function setFerien(list: readonly (readonly [string, string, string?])[]) {
  ferien = list.map(([from, to, name]) => [from, to, name || guessFerienName(from, to)] as const);
}
/** Die aktuell verwendeten Ferien */
export function getFerien(): readonly FerienEntry[] { return ferien; }
/** Ferienblock, in den der Tag fällt; null = keine Ferien */
export function ferienAt(day: string): FerienEntry | null {
  return ferien.find(([from, to]) => day >= from && day <= to) ?? null;
}

/** Ferientag (Niedersachsen) oder Feiertag? */
export function isFreeDay(day: string): boolean {
  if (feiertageNds(Number(day.slice(0, 4))).has(day)) return true;
  return ferienAt(day) !== null;
}

/** Schultag: Mo–Fr, kein Feiertag, keine Ferien (JJJJ-MM-TT) */
export function isSchoolDay(day: string): boolean {
  const wd = new Date(day + "T12:00:00Z").getUTCDay();
  return wd !== 0 && wd !== 6 && !isFreeDay(day);
}
