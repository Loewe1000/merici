// Beschriftungen und Kurztexte der Meldungen in der Verwaltung.
import { dayLabel } from "@app/src/shared/lernstand";
import type { Report, ReportSource, ReportState } from "@app/src/shared/api-types";
import { CATEGORY_LABEL } from "@app/src/ui/ReportDialog";
import { SOURCE_LABEL_EXTRA } from "@app/src/ui/reportList.app";
import { formatClassName } from "../common";
import { kursWorte, VERDICT_LABEL, type ReportKurs, type ReportSourceBase, type ReportStatus, type ReportVerdict } from "../../shared/reports";

const SOURCE_LABEL_BASE: Record<ReportSourceBase, string> = {
  block: "freies Üben",
  assignment: "Zuweisung",
  "class-sheet": "Trainingsplan der Klasse",
  "public-sheet": "öffentlicher Trainingsplan",
  "public-worksheet": "öffentliche Aufgabenserie",
  course: "Kurs oder Spiel",
  preview: "Vorschau",
  other: "unbekannt",
};

/** Quellen je App: Grundmenge im Kern, zusätzliche (z. B. „Prüfung (Admin)“) aus der Weiche */
export const SOURCE_LABEL = { ...SOURCE_LABEL_BASE, ...SOURCE_LABEL_EXTRA } as Record<ReportSource, string>;

export const STATE_LABEL: Record<ReportState, string> = {
  edit: "beim Bearbeiten",
  wrong: "nach dem 1. Fehlversuch",
  remark: "nach einem Hinweis",
  solution: "Lösung wurde gezeigt",
  done: "richtig gelöst",
};

export const dateTime = (iso: string) => `${dayLabel(iso)} ${new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;

/** User-Agent kurz: „Handy, Chrome“ */
export function deviceText(userAgent: string | undefined): string | null {
  if (!userAgent) return null;
  const device = /iPad|Tablet/.test(userAgent) ? "Tablet" : /iPhone|Android.+Mobile|Mobile/.test(userAgent) ? "Handy" : "Computer";
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\/|CriOS/.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : null;
  return browser ? `${device}, ${browser}` : device;
}

/** Wer gemeldet hat, als einzelne Angaben: Rolle, Klasse, Name */
export function whoParts(report: Report): string[] {
  if (!report.role) return ["ohne Anmeldung"];
  const role = report.role === "student" ? "Schüler:in" : "Lehrkraft";
  return [role, report.className ? formatClassName(report.className) : null, report.userName ?? "Konto gelöscht"].filter((part): part is string => !!part);
}

export function who(report: Report): string {
  return whoParts(report).join(" · ");
}

/** Bereich und Urteil als eine Überschrift: „Tipp · hilft mir nicht“ (ohne Urteil nur der Bereich) */
export function reportWhat(category: string, verdict: ReportVerdict | null | undefined, kurs?: ReportKurs): string {
  if (kurs) {
    const worte = kursWorte(kurs.art, category, verdict);
    return worte.urteil ? `${worte.bereich} · ${worte.urteil}` : worte.bereich;
  }
  const area = (CATEGORY_LABEL as Record<string, string>)[category] ?? category;
  return verdict && VERDICT_LABEL[verdict] ? `${area} · ${VERDICT_LABEL[verdict]}` : area;
}

export type StatusFilter = ReportStatus | "alle";

export const STATUS_LABEL: Record<ReportStatus, string> = { neu: "Neu", erledigt: "Erledigt", geplant: "Geplant", umgesetzt: "Umgesetzt", abgelehnt: "Abgelehnt" };

// ---------------------------------------------------------------------------
// Postfach (Verwaltung → Postfach): Bezeichnungen in Lehrkraft-Sprache

/** Art der Meldung für Filter und Marken */
export const ART_LABEL: Record<string, string> = { task: "Aufgabe", input: "Eingabe", hint: "Tipp", feedback: "Prüfhinweis", solution: "Lösungsweg", other: "Sonstiges" };

const FINDING: Record<string, Partial<Record<ReportVerdict | "none", string>>> = {
  task: { unklar: "Aufgabentext unklar", angabe_fehlt: "Angabe in der Aufgabe fehlt", falsch: "Aufgabe oder Lösung ist falsch", none: "Aufgabe gemeldet" },
  input: { nicht_angenommen: "Richtige Antwort wird nicht angenommen", nicht_eingebbar: "Eingabe nicht möglich", none: "Eingabe gemeldet" },
  hint: { hilft_nicht: "Tipp hilft nicht weiter", unklar: "Tipp unklar", verraet_zu_viel: "Tipp verrät zu viel", none: "Tipp gemeldet" },
  feedback: { passt_nicht: "Prüfhinweis passt nicht zur Antwort", unklar: "Prüfhinweis unklar", none: "Prüfhinweis gemeldet" },
  solution: { unklar: "Lösungsweg unklar", falsch: "Lösungsweg ist falsch", schritt_fehlt: "Im Lösungsweg fehlt ein Schritt", none: "Lösungsweg gemeldet" },
  other: { none: "Sonstiges" },
};

/** Filter „Kurse und Spiele“ im Postfach (eigener Eintrag neben den Bereichen der Aufgaben) */
export const KURS_ART = { id: "kurs", label: "Kurse und Spiele" };

/** Befund einer Aufgaben-Meldung als Überschrift, aus Sicht der Lehrkraft („Tipp hilft nicht weiter“) */
export function findingOf(category: string, verdict: ReportVerdict | null | undefined, kurs?: ReportKurs): string {
  if (kurs) return kursWorte(kurs.art, category, verdict).befund;
  const table = FINDING[category];
  if (!table) return ART_LABEL[category] ?? category;
  return table[verdict ?? "none"] ?? table.none ?? ART_LABEL[category] ?? category;
}

/** Stand beim Melden, ausgeschrieben für die Lehrkraft */
export const STATE_TEXT: Record<ReportState, string> = {
  edit: "Noch nichts abgegeben",
  wrong: "Nach dem 1. Fehlversuch",
  remark: "Nach einem Hinweis",
  solution: "Lösung wurde gezeigt",
  done: "Richtig gelöst",
};

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const clock = (date: Date) => date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

/** Volles Datum mit Jahr und Uhrzeit: „Do 5.11.2026, 23:52 Uhr“ */
export function fullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${clock(d)} Uhr`;
}

/** Nur Datum mit Jahr: „Do 12.11.2026“ */
export function fullDay(date: Date = new Date()): string {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
}

/** Für die Liste: „heute 07:58“, „gestern 21:50“, bis 6 Tage „Mo 23:10“, älter „9.11.“ */
export function listTime(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  if (sameDay(d, now)) return `heute ${clock(d)}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return `gestern ${clock(d)}`;
  // bis 6 Tage zurück: Wochentag mit Uhrzeit („Mo 23:10“), älter: „9.11.“
  if (now.getTime() - d.getTime() < 6 * 86_400_000) return `${WEEKDAYS[d.getDay()]} ${clock(d)}`;
  return `${d.getDate()}.${d.getMonth() + 1}.`;
}

/** Zeitpunkt im Verlauf: „Mi 11.11., 20:15“ */
export const stampTime = (iso: string): string => `${dayLabel(iso)}, ${clock(new Date(iso))}`;
