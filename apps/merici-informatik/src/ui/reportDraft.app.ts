// Weiche für Meldungen aus der Aufgabe: Beschriftungen hier, Momentaufnahme und Auszug gemeinsam in packages/luecken (ui/reports).
import type { ReactNode } from "react";
import { lueckenReportExcerpt } from "@schule/luecken/src/ui/reports/reportDraft";
import type { ReportDraft } from "@schule/kern/src/ui/reportBasis";
import type { ReportCategory } from "../shared/api-types";

export const CATEGORY_LABEL: Record<ReportCategory, string> = {
  task: "Aufgabe",
  input: "Eingabe",
  hint: "Tipp",
  feedback: "Rückmeldung",
  solution: "Lösung",
  other: "Etwas anderes",
};

/** Hinweis unter dem Textfeld (Merici Informatik: keiner) */
export const REPORT_PRIVACY_NOTE: string | null = null;

export const reportExcerpt = (draft: ReportDraft, category: ReportCategory): ReactNode | null => lueckenReportExcerpt(draft, category);
export { lueckenReportDraft as reportDraft } from "@schule/luecken/src/ui/reports/reportDraft";
