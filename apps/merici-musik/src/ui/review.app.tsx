// Prüfansicht (@schule/kern/src/ui/review/ReviewScreen.tsx): Darstellung gemeinsam mit den anderen Fächern in packages/luecken.
import { coreReviewParts } from "@schule/luecken/src/ui/review/reviewApp";
import { gemeinsameForm } from "../content/musik/luecken";
import "./content/ContentView";

/** Bücher der Musik (content/musik/gliederung.ts): ab Jahrgang 5 */
export const reviewParts = coreReviewParts(gemeinsameForm, {
  noFeedbackNote: "Hier gibt es keine festen Rückmeldungen. Bei Noten, Tasten und Vorzeichen entstehen sie erst beim Prüfen. Am besten mit „Ausprobieren“ testen.",
  gradeName: (grade) => `Jg. ${grade}`,
  otherSamplesLabel: "Andere Beispiele",
});
