// Weiche: App-Teile der Meldungsliste in der Verwaltung (zusätzliche Quellen, Angaben zu Schritt und „Warum?“, Eingabeform beim Vorschlag).
import type { Report, ReportSource, ReportSourceBase } from "../shared/api-types";
import { INPUT_LABEL } from "./SuggestDialog";

/** Quellen über die Grundmenge des Kerns hinaus */
export const SOURCE_LABEL_EXTRA: Record<Exclude<ReportSource, ReportSourceBase>, string> = {
  review: "Prüfung (Admin)",
};

/** Angaben zur Meldung nach „Aufgabe x von y“: Schritt, Stand (stateText, bei Prüfung keiner), Tipp, „Warum?“ */
export function reportFacts(report: Report, stateText: string | null): (string | null)[] {
  const context = report.context;
  return [
    report.stepIndex !== null && (context?.task?.steps.length ?? 1) > 1 ? `Schritt ${report.stepIndex + 1}` : null,
    context && context.source !== "review" ? stateText : null,
    context?.hintShown ? "Tipp offen" : null,
    context?.whyShown ? "„Warum?“ offen" : null,
  ];
}

/** Schritt der Meldung für den Kopf des Details („Schritt 2 von 4“); nur bei Aufgaben mit mehreren Schritten */
export function stepText(report: Report): string | null {
  const count = report.context?.task?.steps.length ?? 1;
  return report.stepIndex !== null && count > 1 ? `Schritt ${report.stepIndex + 1} von ${count}` : null;
}

/** Zusatz in der Zeile unter dem Vorschlag: gewünschte Eingabeform */
export function suggestionMetaExtra(report: Report): string {
  const s = report.suggestion;
  return s?.inputs?.length ? " · Eingabe: " + s.inputs.map((item) => INPUT_LABEL[item]).join(", ") : "";
}
