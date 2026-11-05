// Lehrkraft: Aufgabenserien (intern Übungsblätter) – Texte zur Art einer Serie und Einstieg in den Editor
// (editor/SeriesEditor.tsx). Die Liste steht im Reiter „Aufgabenserien“ der Seite „Aufgaben“.
import { LEVEL_LABELS } from "@app/src/content";
import type { NewWorksheet, Worksheet, WorksheetMode } from "@app/src/shared/api-types";
import { openSeriesTemplate, openSeriesWith } from "@app/src/ui/editor/SeriesEditor";

export const MODE_INFO: Record<WorksheetMode, { title: string; text: string }> = {
  fixed: { title: "gleiche Zahlen für alle · Stufe fest", text: "Alle Kinder bekommen genau diese Aufgaben, gut zum gemeinsamen Besprechen." },
  "variant-same-level": { title: "neue Zahlen je Kind · Stufe fest", text: "Jede Aufgabe kommt mit neuen Zahlen, aber auf der eingestellten Stufe, gut gegen Abschreiben." },
  "variant-free-level": { title: "neue Zahlen je Kind · Kind wählt die Stufe", text: "Neue Zahlen; das Kind wählt leicht, mittel oder schwer und bekommt Vorschläge zum Wechseln." },
};

/** Kurzbeschreibung für Listen, z. B. „neue Zahlen je Kind · Kind wählt (Start mittel)“ */
export function seriesModeText(sheet: Pick<Worksheet, "mode" | "startLevel">): string {
  const base = MODE_INFO[sheet.mode].title;
  return sheet.mode === "variant-free-level" && sheet.startLevel ? `${base.replace(" die Stufe", "")} (Start ${LEVEL_LABELS[sheet.startLevel]})` : base;
}

/** Editor für eine neue Aufgabenserie öffnen, vorbefüllt mit einer fertigen Serie */
export function openNewSeries(template: NewWorksheet) {
  openSeriesTemplate(template);
}

export { openSeriesWith };
