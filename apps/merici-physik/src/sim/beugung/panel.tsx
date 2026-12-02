// Auswertungsfläche der Elektronenbeugungsröhre: nur Messkarten. Messschieber mit Nonius (beim Ablesen) und „Zahlen zur Beugung“ (λ, θ und D, exakt gegen
// Kleinwinkelnäherung; ohne Zahlen die Formeln). Kristallit und Kegel stehen nicht mehr hier, sondern in den Erklär-Leveln (bilder.tsx, erklaer.tsx).
// Zeichnet nur aus dem Zustand (physik.ts).
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import type { PanelProps } from "../ui/panelTyp";
import { NoniusLupe, OeffnungStellen, type BackenStand } from "./NoniusLupe";
import { de, tex } from "./zahlen";
import { ebenen, glanzwinkel, normalisiere, ringDurchmesser, ringKlein, schieberAbweichung, schieberAmRing, verschiebung, wellenlaenge } from "./physik";

const RAD = Math.PI / 180;
const LAMBDA = "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}";
const LAMBDA_REL = "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A} \\cdot (1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}})}}";

export default function BeugungPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const [ring, setRing] = useState<1 | 2>(1);
  const d = ebenen(z)[ring - 1]!;
  const lam = wellenlaenge(z);
  const theta = glanzwinkel(z, d);
  // Messlevels (zahlen = false): keine Zahlen der Röhre, sonst wäre das Ergebnis der Aufgabe abzulesen.
  // Beim Ablesen am Nonius (ablesen > 0) stehen die Zahlen nie da: Die Öffnung des Messschiebers kommt nur von der Skala.
  const abliest = z.ablesen > 0;
  const zeige = z.zahlen && !abliest;
  const thetaGrad = theta / RAD;
  const D = ringDurchmesser(z, d);
  const Dk = ringKlein(z, d);
  const abw = (Dk / D - 1) * 100;
  const v = verschiebung(z);
  const stand: BackenStand = schieberAmRing(z, 1) ? "passt" : schieberAbweichung(z, 1) > 0 ? "weit" : "eng";

  return (
    <div className="sim-panel" aria-label={abliest ? "Messschieber mit Nonius und Formeln" : "Zahlen zur Beugung"}>
      {abliest && (
        <section className="sp-karte sp-breit nonius-karte" aria-labelledby="sp-nonius">
          <h3 id="sp-nonius" style={{ margin: "0 0 2px", fontSize: "1rem" }}>Messschieber mit Nonius</h3>
          <div className="nonius-block">
            <div className="nonius-lupe">
              <p className="sp-hinweis">Schiebe die Backen auf die Mitte des inneren Rings (grün, wenn sie passen). Lies die Öffnung ab: ganze Millimeter links vom Nullstrich, Zehntel am fluchtenden Nonius-Strich.</p>
              <NoniusLupe offen={z.D1} hilfslinie={z.ablesen === 1} name="Messschieber am inneren Ring" />
            </div>
            <div className="nonius-bedienung">
              <OeffnungStellen offen={z.D1} name="Messschieber am inneren Ring" gesperrt={gesperrt.includes("D1")} stand={stand} onWert={(m) => onAendern("D1", m)} />
            </div>
          </div>
        </section>
      )}
      <div className="sp-spalte">
        <section className="sp-karte" aria-labelledby="sp-zahlen">
          {zeige ? (
            <>
              <h3 id="sp-zahlen">Zahlen zur Beugung ({ring === 1 ? "innerer" : "äußerer"} Ring)</h3>
              <div className="sp-knoepfe" role="group" aria-label="Ring wählen">
                <button type="button" className={"sp-knopf" + (ring === 1 ? " gewaehlt" : "")} aria-pressed={ring === 1} onClick={() => setRing(1)}>innerer Ring</button>
                <button type="button" className={"sp-knopf" + (ring === 2 ? " gewaehlt" : "")} aria-pressed={ring === 2} onClick={() => setRing(2)}>äußerer Ring</button>
              </div>
              <ul className="sp-werte sp-werte-formeln">
                <li>Wellenlänge{z.rel ? " (relativistisch korrigiert)" : ""}:<br /><RichText text={`$${z.rel ? LAMBDA_REL : LAMBDA} = ${tex(lam * 1e12, 2)}\\,\\mathsf{pm}$`} /></li>
                <li>Bragg-Winkel:<br /><RichText text={`$2 \\cdot d \\cdot \\sin(\\theta) = \\lambda$ ergibt $\\theta = ${tex(thetaGrad, 2)}^{\\circ}$`} /></li>
                <li>Ringdurchmesser genau:<br /><RichText text={`$D = 2 \\cdot L \\cdot \\tan(2\\theta) = ${tex(D * 1000, 2)}\\,\\mathsf{mm}$`} /></li>
                <li>Kleinwinkelnäherung:<br /><RichText text={`$D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d} = ${tex(Dk * 1000, 2)}\\,\\mathsf{mm}$ (${de(Math.abs(abw), 2)} % Abweichung)`} /></li>
                {z.Bm !== 0 && <li><RichText text={`Der Magnet verschiebt das Muster um $${tex(Math.abs(v) * 1000, 1)}\\,\\mathsf{mm}$ ${v > 0 ? "nach rechts" : "nach links"}.`} /></li>}
              </ul>
            </>
          ) : (
            <>
              <h3 id="sp-zahlen">Formeln zur Beugung</h3>
              <ul className="sp-werte sp-werte-formeln">
                <li>Wellenlänge:<br /><RichText text={"$\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$"} /></li>
                <li>Bragg-Bedingung:<br /><RichText text={"$2 \\cdot d \\cdot \\sin(\\theta) = \\lambda$"} /></li>
                <li>Ringdurchmesser genau:<br /><RichText text={"$D = 2 \\cdot L \\cdot \\tan(2\\theta)$"} /></li>
                <li>Kleinwinkelnäherung:<br /><RichText text={"$D \\approx \\frac{2 \\cdot L \\cdot \\lambda}{d}$"} /></li>
              </ul>
              <p className="sp-hinweis">{abliest ? "Die Durchmesser liest du am Messschieber ab, die anderen Zahlen rechnest du selbst aus." : "Die Zahlen rechnest du selbst aus oder misst sie an der Röhre."}</p>
            </>
          )}
          {z.folie === 0 && <p className="sp-hinweis"><RichText text={"Die Netzebenenabstände $d_{1} = 213\\,\\mathsf{pm}$ und $d_{2} = 123\\,\\mathsf{pm}$ stehen auch in den Röhrendaten."} /></p>}
        </section>
      </div>
    </div>
  );
}
