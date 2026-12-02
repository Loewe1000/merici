// Bragg-Bild im Erklär-Level „Warum entstehen Ringe?“: Winkel θ einstellen, Gangunterschied in Vielfachen von λ beobachten.
// Die Zeichnung (typst/bragg.typ) ist schematisch: λ ist so gewählt, dass die erste Verstärkung bei 22° liegt (Werte aus bragg.stufen.ts).
import { useState } from "react";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import { BRAGG_MAX, BRAGG_MIN, braggModus, gangunterschiedInLambda, verstaerkungOrdnung } from "./typst/bragg.stufen";
import { de } from "./zahlen";

const BRAGG = import.meta.glob("./svg/bragg/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

export function BraggWidget() {
  const [theta, setTheta] = useState(10);
  const dsl = gangunterschiedInLambda(theta);
  const n = verstaerkungOrdnung(dsl);
  const modus = braggModus(dsl);
  const bild = useTypstStufe(BRAGG, String(theta));
  const wert = `${de(dsl, 2)} λ`;
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Zwei Strahlen treffen unter dem Winkel ${theta} Grad auf Netzebenen. Der Gangunterschied der reflektierten Wellen beträgt ${de(dsl, 2)} Wellenlängen, ${modus === "verstaerkt" ? "die Wellen verstärken sich" : modus === "aus" ? "die Wellen löschen sich fast ganz aus" : "die Wellen verstärken sich nur teilweise"}.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\theta$ zwischen Strahl und Netzebene =" wert={theta} text={`${theta}°`} min={BRAGG_MIN} max={BRAGG_MAX} schritt={1} onChange={setTheta} />
        <p className={"erkl-status erkl-status-fest" + (n > 0 ? " ja" : "")} role="status" aria-live="polite">
          {modus === "verstaerkt"
            ? `Gangunterschied ${wert}: Die Wellen verstärken sich. Das ist die Bragg-Bedingung mit n = ${n}.`
            : modus === "aus"
              ? `Gangunterschied ${wert}: Berg trifft auf Tal, die Wellen löschen sich fast ganz aus.`
              : `Gangunterschied ${wert}: Die Wellen verstärken sich nur teilweise. Im Kristall mit sehr vielen Netzebenen bleibt davon fast nichts übrig.`}
        </p>
      </div>
    </div>
  );
}
