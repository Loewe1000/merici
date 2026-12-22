// Auswahl-Lücken (SelectGap) einer Aufgabe mit allen Antwortmöglichkeiten, für die Prüfansicht: In Aufgabe und Lösung stehen die Lücken
// leer („…“) bzw. nur mit der richtigen Antwort, die Lehrkraft muss aber die Ablenker sehen. Gilt für jede Auswahl-Lücke, auch im
// Energieflussdiagramm (Kästchen, Pfeil) und in Formeln.
import { collectGaps } from "../../content/check";
import { type Step } from "../../content/types";

export interface GapOptionList {
  /** Nummer des Felds im Schritt (wie bei den Rückmeldungen), null wenn der Schritt nur eine Lücke hat */
  field: number | null;
  options: { text: string; /** Musterlösung */ answer: boolean; /** gleichwertig richtig (accept) */ alsoRight: boolean }[];
}

export function gapOptionLists(step: Pick<Step, "content">): GapOptionList[] {
  let gaps: object[] = [];
  try { gaps = collectGaps(step); } catch { return []; }
  const out: GapOptionList[] = [];
  gaps.forEach((gap, index) => {
    const g = gap as { gap?: unknown; options?: unknown; answer?: unknown; accept?: unknown };
    if (g.gap !== "select" || !Array.isArray(g.options)) return;
    const accept = Array.isArray(g.accept) ? (g.accept as number[]) : [];
    out.push({
      field: gaps.length > 1 ? index + 1 : null,
      options: (g.options as unknown[]).map((option, i) => ({ text: String(option), answer: i === g.answer, alsoRight: i !== g.answer && accept.includes(i) })),
    });
  });
  return out;
}
