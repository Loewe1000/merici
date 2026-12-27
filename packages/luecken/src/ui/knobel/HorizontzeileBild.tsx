// Zeichen einer Gleichung um ihre vier Plätze herum: „· x +“, „=“, mit Klammer „· (x −“ und „)“
import { HORIZONT_ORTE } from "../../content/knobel/bild-horizont";
import type { KartenBildProps } from "./ansichten";
import "./horizont.css";

export default function HorizontzeileBild({ bild, ort }: KartenBildProps<"horizontzeile">) {
  const o = HORIZONT_ORTE(bild.klammer);
  const an = (von: number, bis: number) => ({ left: `calc(var(--u) * ${von})`, width: `calc(var(--u) * ${(bis - von).toFixed(3)})` });
  return (
    <div className="knb-kbild kb-horizontzeile" style={ort} aria-hidden="true">
      <span style={an(o[0] + 1, o[1])}>{bild.klammer ? <b>· (𝑥 −</b> : <b>· 𝑥 +</b>}</span>
      {bild.klammer && <span style={an(o[1] + 1, o[1] + 1.22)}><b>)</b></span>}
      <span style={an(o[1] + (bild.klammer ? 1.2 : 1), o[2])}><b>=</b></span>
      <span style={an(o[2] + 1, o[3])}><b>· 𝑥 +</b></span>
    </div>
  );
}
