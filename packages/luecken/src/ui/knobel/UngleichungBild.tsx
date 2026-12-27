// Eine Zeile „☐ · x + ☐ < ☐“ um die Plätze herum: vorn die Nummer, dazwischen die Zeichen. Eine negative Zahl hinter dem Plus steht in Klammern.
import type { KartenBildProps } from "./ansichten";
import { Term } from "./Gesetzt";
import "./lichterkette.css";

export default function UngleichungBild({ bild, ort, v }: KartenBildProps<"ungleichung">) {
  const je = bild.jeZeile, mitte = v.wert(bild.zeile * je + 1), klammern = je === 3 && mitte !== null && mitte < 0, V = 0.55;
  const an = (x: number, b: number) => ({ left: `calc(var(--u) * ${V + x})`, width: `calc(var(--u) * ${b})` });
  return (
    <div className="knb-kbild kb-ungleichung" style={ort} aria-hidden="true">
      <i className={`nr n${bild.zeile}`}>{bild.zeile + 1}</i>
      <span style={an(1, je === 2 ? 1.0 : 0.82)}><Term text="· x" /></span>
      {je === 2 ? <span style={an(2.05, 0.75)}><Term text="<" /></span> : <>
        <span style={an(1.88, 0.6)}><Term text="+" /></span>
        {klammern && <><b style={an(2.5, 0.25)}>(</b><b style={an(3.75, 0.25)}>)</b></>}
        <span style={an(4.05, 0.9)}><Term text="<" /></span>
      </>}
    </div>
  );
}
