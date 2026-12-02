// Einheiten als Formel (MathLive): gesetzte Einheit (UnitMath). Brüche statt Schrägstrich („m/s²“ wird als Bruch gesetzt; Schrägstrich
// nur mit slash, z. B. im Fließtext). Zum Schreiben von Größen und Einheiten dient groesseFeld.tsx mit der Einheitentastatur
// (einheitenTastatur.tsx); das frühere Einheitenfeld mit 33 Tasten ist darin aufgegangen.
import { unitToLatex } from "../../content/si";
import { useMathLive } from "./mathLive";
import "./unitMath.css";

const sans = (latex: string) => (latex ? `\\mathsf{${latex}}` : "");
/** Gradzeichen: ^{\circ} setzt MathLive/Temml als kleinen Ring „∘“ (Operator), \degree als echtes „°“ */
export const gradZeichen = (latex: string) => latex.replace(/\^\{\\circ\}/g, "\\degree ");

/** gesetzte Einheit (Anzeige); bis MathLive geladen ist, der Text */
export function UnitMath({ unit, slash = false }: { unit: string; slash?: boolean }) {
  const ml = useMathLive();
  if (!ml || !unit.trim()) return <span className="unit-plain">{unit}</span>;
  // eslint-disable-next-line react/no-danger -- Markup von MathLive aus unserem eigenen Einheitentext
  return <span className="ml-static unit-math" dangerouslySetInnerHTML={{ __html: ml.convertLatexToMarkup(sans(gradZeichen(unitToLatex(unit, { slash })))).replace(/\u03bc/g, "\u00b5") }} />;
}
