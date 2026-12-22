// Prüfansicht (@schule/kern/src/ui/review/ReviewScreen.tsx): Darstellung gemeinsam mit den anderen Fächern in packages/luecken.
import { coreReviewParts } from "@schule/luecken/src/ui/review/reviewApp";
import { gemeinsameForm } from "../content/kodier/luecken";
import "./content/ContentView";

/** Bücher der Informatik (content/kodier/gliederung.ts): 11 = Einführungsphase, 12 = Q1, 13 = Q2 */
const GRADE_NAME: Record<number, string> = { 9: "Jg. 9", 10: "Jg. 10", 11: "EP", 12: "Q1", 13: "Q2" };

export const reviewParts = coreReviewParts(gemeinsameForm, {
  noFeedbackNote: "Hier gibt es keine festen Rückmeldungen. Bei Geräten, Tabellen, Rechenwegen und Programmen entstehen sie erst beim Prüfen. Am besten mit „Ausprobieren“ testen.",
  gradeName: (grade) => GRADE_NAME[grade] ?? `Jg. ${grade}`,
  otherSamplesLabel: "Andere Beispiele",
});
