// Rechenlogik für die MCP-Werkzeuge klasse_aktivitaet, ferien_lesen und die Termin-Hinweise (verteilen, termin_aendern).
// Gemeinsam für alle Apps; die Apps lesen nur ihre gespeicherten Runden (results, Merici Informatik zusätzlich course_attempts) und
// reichen sie als RunInput herein. Alle Tage und Uhrzeiten in Berliner Zeit. Ferien und Feiertage aus dem Schulkalender.
import { feiertageNds, ferienAt, getFerien } from "../../src/shared/schoolcalendar.ts";
import { HttpError } from "../errors.ts";

const DAY_MS = 86_400_000;
export const MAX_AKTIVITAET_TAGE = 60;
export const STANDARD_AKTIVITAET_TAGE = 14;
export const STANDARD_FERIEN_TAGE = 120;
export const MAX_FERIEN_TAGE = 800;

const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;
const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" });

/** Berliner Datum (JJJJ-MM-TT) eines ISO-Zeitpunkts */
export const berlinTag = (iso: string | Date): string => dayFormat.format(typeof iso === "string" ? new Date(iso) : iso);
/** Berliner Stunde 0–23 */
export const berlinStunde = (iso: string | Date): number => Number(hourFormat.format(typeof iso === "string" ? new Date(iso) : iso)) % 24;

export const addTage = (day: string, n: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const tageZwischen = (von: string, bis: string) => Math.round((Date.parse(`${bis}T12:00:00Z`) - Date.parse(`${von}T12:00:00Z`)) / DAY_MS);
/** 0 = Sonntag … 6 = Samstag */
const wochentagNr = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
export const wochentagKurz = (day: string): string => WOCHENTAG[wochentagNr(day)];

const gueltigerTag = (value: string | undefined, name: string): string | undefined => {
  if (value === undefined) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T12:00:00Z`)) || new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${name}: bitte ein gültiges Datum als JJJJ-MM-TT angeben.`);
  }
  return value;
};

/** Name eines gesetzlichen Feiertags in Niedersachsen (aus Datum und Wochentag, ohne die Osterrechnung zu wiederholen) */
function feiertagName(day: string): string {
  const md = day.slice(5);
  const fest: Record<string, string> = { "01-01": "Neujahr", "05-01": "Tag der Arbeit", "10-03": "Tag der Deutschen Einheit", "10-31": "Reformationstag", "12-25": "1. Weihnachtstag", "12-26": "2. Weihnachtstag" };
  if (fest[md]) return fest[md];
  const wd = wochentagNr(day);
  if (wd === 5) return "Karfreitag";
  if (wd === 4) return "Christi Himmelfahrt";
  if (wd === 1) return Number(md.slice(0, 2)) <= 4 ? "Ostermontag" : "Pfingstmontag";
  return "Feiertag";
}

/** Ferien, Feiertag oder Wochenende an einem Tag (null = gewöhnlicher Wochentag ohne Ferien) */
export function freierTag(day: string): { art: "ferien" | "feiertag" | "wochenende"; name: string } | null {
  const ferien = ferienAt(day);
  if (ferien) return { art: "ferien", name: ferien[2] };
  if (feiertageNds(Number(day.slice(0, 4))).has(day)) return { art: "feiertag", name: feiertagName(day) };
  const wd = wochentagNr(day);
  return wd === 0 || wd === 6 ? { art: "wochenende", name: wd === 0 ? "Sonntag" : "Samstag" } : null;
}

// --- klasse_aktivitaet -----------------------------------------------------------------------------------------------

/** Eine Runde (art "runde", tasks = Aufgaben) oder eine Kurs-Abgabe (art "abgabe", zählt als eine Einheit) */
export interface RunInput { kid: string; at: string; tasks: number; art?: "runde" | "abgabe" }

export interface AktivitaetZeitraum { von: string; bis: string }

/** Zeitraum aus von/bis (Standard: die letzten 14 Tage bis heute, höchstens 60 Tage) */
export function aktivitaetZeitraum(von: string | undefined, bis: string | undefined, heute: string): AktivitaetZeitraum {
  const v = gueltigerTag(von, "von"), b = gueltigerTag(bis, "bis");
  const ende = b ?? heute;
  const anfang = v ?? addTage(ende, -(STANDARD_AKTIVITAET_TAGE - 1));
  if (anfang > ende) throw new HttpError(400, "von liegt nach bis.");
  if (tageZwischen(anfang, ende) + 1 > MAX_AKTIVITAET_TAGE) throw new HttpError(400, `Der Zeitraum darf höchstens ${MAX_AKTIVITAET_TAGE} Tage umfassen.`);
  return { von: anfang, bis: ende };
}

/** UTC-Grenzen, die den Berliner Zeitraum sicher einschließen (die Rechnung filtert danach genau) */
export function aktivitaetSqlGrenzen(zeitraum: AktivitaetZeitraum): { ab: string; vor: string } {
  return { ab: `${addTage(zeitraum.von, -1)}T00:00:00.000Z`, vor: `${addTage(zeitraum.bis, 2)}T00:00:00.000Z` };
}

const anteil = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) / 100 : 0);

/**
 * Aktivität einer Klasse im Zeitraum. kinder = Pseudonyme aller Kinder der Klasse (auch die ohne Aktivität stehen in der Liste).
 * Runden außerhalb des Zeitraums (Berliner Datum) und von Kindern außerhalb der Liste werden ignoriert.
 */
export function berechneAktivitaet(runs: readonly RunInput[], kinder: readonly string[], zeitraum: AktivitaetZeitraum) {
  const mitAbgaben = runs.some((run) => run.art === "abgabe");
  const klassenGroesse = kinder.length;
  const kindSet = new Set(kinder);
  const tage = new Map<string, { runden: number; aufgaben: number; abgaben: number; kinder: Set<string> }>();
  const stunden = Array.from({ length: 24 }, () => ({ runden: 0, aufgaben: 0, abgaben: 0 }));
  const wochentage = new Map<number, { runden: number; aufgaben: number; abgaben: number; kinder: Set<string> }>();
  const proKind = new Map<string, Map<string, number>>(); // Kind → Tag → Aufgaben (Abgaben zählen je 1)
  const kindRunden = new Map<string, number>();
  const kindAufgaben = new Map<string, number>();
  const kindAbgaben = new Map<string, number>();
  for (let day = zeitraum.von; day <= zeitraum.bis; day = addTage(day, 1)) tage.set(day, { runden: 0, aufgaben: 0, abgaben: 0, kinder: new Set() });

  for (const run of runs) {
    if (!kindSet.has(run.kid)) continue;
    const day = berlinTag(run.at);
    const entry = tage.get(day);
    if (!entry) continue;
    const abgabe = run.art === "abgabe";
    const tasks = abgabe ? 0 : Math.max(0, run.tasks);
    const hour = stunden[berlinStunde(run.at)];
    const wd = wochentagNr(day);
    const weekday = wochentage.get(wd) ?? { runden: 0, aufgaben: 0, abgaben: 0, kinder: new Set<string>() };
    wochentage.set(wd, weekday);
    for (const target of [entry, weekday]) {
      if (abgabe) target.abgaben++; else { target.runden++; target.aufgaben += tasks; }
      target.kinder.add(run.kid);
    }
    if (abgabe) { hour.abgaben++; kindAbgaben.set(run.kid, (kindAbgaben.get(run.kid) ?? 0) + 1); } else { hour.runden++; hour.aufgaben += tasks; kindRunden.set(run.kid, (kindRunden.get(run.kid) ?? 0) + 1); kindAufgaben.set(run.kid, (kindAufgaben.get(run.kid) ?? 0) + tasks); }
    const days = proKind.get(run.kid) ?? new Map<string, number>();
    days.set(day, (days.get(day) ?? 0) + (abgabe ? 1 : tasks));
    proKind.set(run.kid, days);
  }

  const tageListe = [...tage.entries()].map(([day, entry]) => {
    const frei = freierTag(day);
    return {
      tag: day, wochentag: wochentagKurz(day),
      ...(frei ? { frei: frei.art === "wochenende" ? frei.name : `${frei.art === "ferien" ? "Ferien" : "Feiertag"}: ${frei.name}` } : {}),
      runden: entry.runden, aufgaben: entry.aufgaben, ...(mitAbgaben ? { abgaben: entry.abgaben } : {}),
      kinder: entry.kinder.size, anteil_klasse: anteil(entry.kinder.size, klassenGroesse),
    };
  });

  const stundenListe = stunden.map((entry, hour) => ({ stunde: hour, ...entry })).filter((entry) => entry.runden + entry.abgaben > 0)
    .map((entry) => ({ stunde: entry.stunde, runden: entry.runden, aufgaben: entry.aufgaben, ...(mitAbgaben ? { abgaben: entry.abgaben } : {}) }));

  const wochentageListe = [1, 2, 3, 4, 5, 6, 0].map((wd) => {
    const entry = wochentage.get(wd);
    const anzahlTage = tageListe.filter((t) => wochentagNr(t.tag) === wd).length;
    return { wochentag: WOCHENTAG[wd], tage_im_zeitraum: anzahlTage, runden: entry?.runden ?? 0, aufgaben: entry?.aufgaben ?? 0, ...(mitAbgaben ? { abgaben: entry?.abgaben ?? 0 } : {}), kinder: entry?.kinder.size ?? 0 };
  });

  const kinderListe = [...kinder].sort().map((kid) => {
    const days = proKind.get(kid);
    const total = days ? [...days.values()].reduce((a, b) => a + b, 0) : 0;
    const top = days ? Math.max(...days.values()) : 0;
    const last = days ? [...days.keys()].sort().at(-1) ?? null : null;
    return {
      kind: kid, aktive_tage: days?.size ?? 0, runden: kindRunden.get(kid) ?? 0, aufgaben: kindAufgaben.get(kid) ?? 0, ...(mitAbgaben ? { abgaben: kindAbgaben.get(kid) ?? 0 } : {}),
      letzter_uebungstag: last, anteil_staerkster_tag: total > 0 ? anteil(top, total) : null,
    };
  });

  const geuebt = new Set([...proKind.keys()]);
  const aktiveSchultage = tageListe.filter((t) => !t.frei && t.runden + (t.abgaben ?? 0) > 0).length;
  return {
    zeitraum, kinder_in_klasse: klassenGroesse, kinder_mit_aktivitaet: geuebt.size,
    runden: tageListe.reduce((a, t) => a + t.runden, 0), aufgaben: tageListe.reduce((a, t) => a + t.aufgaben, 0), ...(mitAbgaben ? { abgaben: tageListe.reduce((a, t) => a + (t.abgaben ?? 0), 0) } : {}),
    tage_mit_aktivitaet: tageListe.filter((t) => t.runden + (t.abgaben ?? 0) > 0).length, tage_mit_aktivitaet_ohne_ferien: aktiveSchultage,
    je_tag: tageListe, nach_stunde: stundenListe, nach_wochentag: wochentageListe, je_kind: kinderListe,
  };
}

/** Kurztext zum Ergebnis von klasse_aktivitaet */
export function aktivitaetText(klasse: string, data: ReturnType<typeof berechneAktivitaet>): string {
  return `${klasse}: ${data.kinder_mit_aktivitaet} von ${data.kinder_in_klasse} Kindern haben vom ${data.zeitraum.von} bis ${data.zeitraum.bis} geübt (${data.runden} Runden, ${data.aufgaben} Aufgaben, an ${data.tage_mit_aktivitaet} Tagen).`;
}

// --- ferien_lesen ---------------------------------------------------------------------------------------------------

export function ferienZeitraum(von: string | undefined, bis: string | undefined, heute: string): AktivitaetZeitraum {
  const v = gueltigerTag(von, "von"), b = gueltigerTag(bis, "bis");
  const anfang = v ?? heute;
  const ende = b ?? addTage(anfang, STANDARD_FERIEN_TAGE);
  if (anfang > ende) throw new HttpError(400, "von liegt nach bis.");
  if (tageZwischen(anfang, ende) + 1 > MAX_FERIEN_TAGE) throw new HttpError(400, `Der Zeitraum darf höchstens ${MAX_FERIEN_TAGE} Tage umfassen.`);
  return { von: anfang, bis: ende };
}

/** Ferienblöcke und Feiertage, die den Zeitraum berühren */
export function ferienImZeitraum(zeitraum: AktivitaetZeitraum) {
  const ferien = getFerien().filter(([from, to]) => to >= zeitraum.von && from <= zeitraum.bis)
    .map(([from, to, name]) => ({ name, von: from, bis: to, tage: tageZwischen(from, to) + 1, ...(from < zeitraum.von || to > zeitraum.bis ? { teilweise_im_zeitraum: true } : {}) }))
    .sort((a, b) => a.von.localeCompare(b.von));
  const feiertage: { tag: string; wochentag: string; name: string; in_ferien?: true }[] = [];
  for (let year = Number(zeitraum.von.slice(0, 4)); year <= Number(zeitraum.bis.slice(0, 4)); year++) {
    for (const day of feiertageNds(year)) {
      if (day >= zeitraum.von && day <= zeitraum.bis) feiertage.push({ tag: day, wochentag: wochentagKurz(day), name: feiertagName(day), ...(ferienAt(day) ? { in_ferien: true as const } : {}) });
    }
  }
  feiertage.sort((a, b) => a.tag.localeCompare(b.tag));
  const bekannt = getFerien().reduce<string | null>((max, [, to]) => (!max || to > max ? to : max), null);
  return { ferien, feiertage, ferien_bekannt_bis: bekannt, ...(bekannt && bekannt < zeitraum.bis ? { hinweis: `Ferien sind nur bis ${bekannt} eingetragen, danach fehlen sie noch (Admin: Verwaltung, Ferien).` } : {}) };
}

// --- Hinweise zu Terminen -------------------------------------------------------------------------------------------

/**
 * Hinweise zu einem Hausaufgaben-Termin: Ferien, Feiertag, Wochenende, kein Unterrichtstag der Klasse. Lehnt nie ab.
 * lessonDays = Unterrichtstage der Klasse (1 = Mo … 5 = Fr; leer = nicht eingestellt, dann keine Prüfung).
 */
export function terminHinweise(termin: string, lessonDays: readonly number[] = [], klasse?: string): string[] {
  const out: string[] = [];
  const wer = klasse ? ` (${klasse})` : "";
  const frei = freierTag(termin);
  const wd = wochentagNr(termin);
  if (frei?.art === "ferien") out.push(`Der Termin ${termin}${wer} liegt in den Ferien (${frei.name}).`);
  else if (frei?.art === "feiertag") out.push(`Der Termin ${termin}${wer} ist ein Feiertag (${frei.name}).`);
  else if (frei?.art === "wochenende") out.push(`Der Termin ${termin}${wer} ist ein ${frei.name}.`);
  if (lessonDays.length && wd >= 1 && wd <= 5 && !lessonDays.includes(wd)) out.push(`Der Termin ${termin}${wer} ist kein Unterrichtstag der Klasse (${lessonDays.map((d) => WOCHENTAG[d % 7]).join(", ")}).`);
  return out;
}
