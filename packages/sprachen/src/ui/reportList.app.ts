// Weiche: App-Teile der Meldungsliste in der Verwaltung (Merici Sprachen: keine zusätzlichen Quellen, kein Schritt, keine Eingabeform).
import type { Report, ReportSource, ReportSourceBase } from "../shared/api-types";

/** Quellen über die Grundmenge des Kerns hinaus */
export const SOURCE_LABEL_EXTRA: Record<Exclude<ReportSource, ReportSourceBase>, string> = {};

/** Angaben zur Meldung nach „Aufgabe x von y“: Stand (stateText), Tipp */
export function reportFacts(report: Report, stateText: string | null): (string | null)[] {
  const context = report.context;
  return [
    stateText,
    context?.hintLevel ? `${context.hintLevel} ${context.hintLevel === 1 ? "Tipp" : "Tipps"} offen` : context?.hintShown ? "Tipp offen" : null,
  ];
}

/** Schritt der Meldung für den Kopf des Details (Merici Sprachen: Aufgaben haben keine Schritte) */
export function stepText(_report: Report): string | null {
  return null;
}

/** Zusatz in der Zeile unter dem Vorschlag (Merici Sprachen: keiner) */
export function suggestionMetaExtra(_report: Report): string {
  return "";
}
