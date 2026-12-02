// Formel umstellen (t: "umstellen"): MathLive-Feld für die rechte Seite („I = …“) mit Bildschirmtastatur darunter (Größenzeichen der Aufgabe,
// Ziffern, Bruch, Hochzahl, Wurzel, Rechenzeichen). Brüche, Wurzeln, Hochzahlen, Indizes (v₀, E_kin) und Griechisch werden gesetzt; gespeichert und
// geprüft wird der Klartext (content/physik/umstellen.ts, Umrechnung in formelLatex.ts). Geprüft wird nie hier, sondern mit „Prüfen“.
import { useId } from "react";
import type { GapInput, UmstellenContent } from "../../content";
import { formelToLatex, latexToFormel, symbolLatex } from "../../content/physik/formelLatex";
import { umstellenSolution } from "../../content/physik/umstellen";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { FORMULA_DIGIT_KEYS, FORMULA_OPERATOR_KEYS, FormulaField, type FormulaKey } from "@schule/luecken/src/ui/content/formulaMath";
import { SymbolMath } from "./symbolMath";
import "./physik.css";

type UmstellenInput = Extract<GapInput, { kind: "umstellen" }>;

export function UmstellenView({ node }: { node: UmstellenContent }) {
  const gap = node.draw;
  const view = useGap(gap, { kind: "umstellen", text: "" } as UmstellenInput);
  const id = useId();
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const text = loesung ? umstellenSolution(gap).text : view.input.text;
  const label = gap.label ?? `${gap.ziel} =`;
  const keys: FormulaKey[] = [
    ...gap.symbols.filter((symbol) => symbol !== gap.ziel).map((symbol) => ({ label: symbol, labelLatex: symbolLatex(symbol), aria: `Zeichen ${symbol}`, insert: symbolLatex(symbol) })),
    ...FORMULA_DIGIT_KEYS,
    ...FORMULA_OPERATOR_KEYS,
  ];
  return (
    <div className={"ct-umstellen" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      <div className="um-row">
        <span className="gr-label" id={`${id}-label`}><SymbolMath symbol={gap.label ? gap.label.replace(/\s*=\s*$/, "") : gap.ziel} suffix=" =" /></span>
        <FormulaField
          value={text}
          readOnly={!view.editable}
          label={`${label} rechte Seite der umgestellten Formel`}
          placeholder="umgestellte Formel"
          keys={keys}
          toLatex={(value) => formelToLatex(value, gap.symbols)}
          fromLatex={(latex) => latexToFormel(latex, gap.symbols)}
          onValue={(value) => view.set({ kind: "umstellen", text: value })}
          onEnter={() => { if (view.editable) view.submit?.(); }}
        />
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      </div>
    </div>
  );
}
