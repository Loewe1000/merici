// Auswertungsfläche der Elektronenbeugungsröhre: Kristallit mit Netzebenen und Bragg-Winkel (Kristallit drehbar), Kegel zum Ring, Zahlen zu λ, θ und D
// (exakt gegen Kleinwinkelnäherung). Zeichnet nur aus dem Zustand (physik.ts).
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import type { PanelProps } from "../ui/panelTyp";
import { NoniusLupe, OeffnungStellen, type BackenStand } from "./NoniusLupe";
import { ebenen, glanzwinkel, normalisiere, ringDurchmesser, ringKlein, schieberAbweichung, schieberAmRing, verschiebung, wellenlaenge } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const RAD = Math.PI / 180;
const LAMBDA = "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}";
const LAMBDA_REL = "\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A} \\cdot (1 + \\frac{e \\cdot U_{A}}{2 \\cdot m \\cdot c^{2}})}}";
/** Winkel der Beispielzeichnung, wenn die Zahlen der Röhre ausgeblendet sind */
const THETA_BEISPIEL = 3;

export default function BeugungPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const [ring, setRing] = useState<1 | 2>(1);
  const [psi, setPsi] = useState(3);
  const d = ebenen(z)[ring - 1]!;
  const lam = wellenlaenge(z);
  const theta = glanzwinkel(z, d);
  // Messlevels (zahlen = false): keine Zahlen der Röhre, sonst wäre das Ergebnis der Aufgabe abzulesen. Die Zeichnung zeigt dann nur ein Beispiel.
  // Beim Ablesen am Nonius (ablesen > 0) stehen die Zahlen nie da: Die Öffnung des Messschiebers kommt nur von der Skala.
  const abliest = z.ablesen > 0;
  const zeige = z.zahlen && !abliest;
  const thetaGrad = zeige ? theta / RAD : THETA_BEISPIEL;
  const D = ringDurchmesser(z, d);
  const Dk = ringKlein(z, d);
  const abw = (Dk / D - 1) * 100;
  const trifft = Math.abs(psi - thetaGrad) <= 0.35;
  const v = verschiebung(z);
  const stand: BackenStand = schieberAmRing(z, 1) ? "passt" : schieberAbweichung(z, 1) > 0 ? "weit" : "eng";

  return (
    <div className="sim-panel zweispaltig" aria-label={abliest ? "Messschieber mit Nonius, Kristallschema und Formeln" : "Kristallschema und Zahlen"}>
      {abliest && (
        <section className="sp-karte sp-breit nonius-karte" aria-labelledby="sp-nonius">
          <h3 id="sp-nonius" style={{ margin: "0 0 2px", fontSize: "1rem" }}>Messschieber mit Nonius</h3>
          <p className="sp-hinweis" style={{ margin: "0 0 4px", lineHeight: 1.3, fontSize: ".85rem" }}>Schiebe die Backen auf die Mitte des inneren Rings (grün, wenn sie passen). Lies die Öffnung ab: ganze Millimeter links vom Nullstrich, Zehntel am fluchtenden Nonius-Strich.</p>
          <div className="nonius-block" style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", alignItems: "center" }}>
            <div style={{ flex: "1.7 1 340px", minWidth: 0, maxWidth: 400 }}><NoniusLupe offen={z.D1} hilfslinie={z.ablesen === 1} name="Messschieber am inneren Ring" /></div>
            <div style={{ flex: "1 1 230px", minWidth: 0 }}><OeffnungStellen offen={z.D1} name="Messschieber am inneren Ring" gesperrt={gesperrt.includes("D1")} stand={stand} onWert={(m) => onAendern("D1", m)} /></div>
          </div>
        </section>
      )}
      <section className="sp-karte" aria-labelledby="sp-kristall">
        <h3 id="sp-kristall">Kristallit und Bragg-Winkel</h3>
        {zeige && (
          <div className="sp-knoepfe" role="group" aria-label="Ring wählen">
            <button type="button" className={"sp-knopf" + (ring === 1 ? " gewaehlt" : "")} aria-pressed={ring === 1} onClick={() => setRing(1)}>innerer Ring</button>
            <button type="button" className={"sp-knopf" + (ring === 2 ? " gewaehlt" : "")} aria-pressed={ring === 2} onClick={() => setRing(2)}>äußerer Ring</button>
          </div>
        )}
        <KristallBild psi={psi} thetaGrad={thetaGrad} trifft={trifft} beispiel={!zeige} />
        <label className="sp-regler-label" htmlFor="sp-psi"><RichText text={"Kristallit drehen: Winkel zwischen Strahl und Netzebenen $\\theta$ = " + de(psi, 1) + "°"} /></label>
        <input id="sp-psi" className="sp-schieber" type="range" min={0} max={10} step={0.1} value={psi} aria-valuetext={`${de(psi, 1)} Grad`} onChange={(e) => setPsi(Number(e.target.value))} />
        <p role="status" aria-live="polite">{trifft
          ? "Der Strahl wird reflektiert: Die an den Netzebenen gestreuten Wellen verstärken sich. Das ist die Bragg-Bedingung."
          : "Keine Reflexion: Die Wellen von den Netzebenen löschen sich fast aus. Dreh den Kristallit, bis der Strahl reflektiert wird."}</p>
        <p className="sp-hinweis"><RichText text={(z.folie === 1 ? "In der Folie X" : "Im Graphit") + " liegen sehr viele Kristallite in allen Richtungen. Zu jedem Winkel gibt es Kristallite, die ihn gerade passend haben. Alle abgelenkten Strahlen zusammen bilden einen Kegel mit dem Öffnungswinkel $4\\theta$, auf dem Schirm einen Ring. Die Zeichnung ist nicht maßstäblich, die Netzebenen sind weit auseinander gezeichnet."} /></p>
      </section>

      <div className="sp-spalte">
        <section className="sp-karte" aria-labelledby="sp-kegel">
          <h3 id="sp-kegel">Vom Kristallit zum Ring</h3>
          <KegelBild thetaGrad={thetaGrad} />
        </section>
        <section className="sp-karte" aria-labelledby="sp-zahlen">
          {zeige ? (
            <>
              <h3 id="sp-zahlen">Zahlen zur Beugung ({ring === 1 ? "innerer" : "äußerer"} Ring)</h3>
              <ul className="sp-werte">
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
              <ul className="sp-werte">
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

/** Kristallit (drehbar): Netzebenen als Linien, Strahl von links, reflektierter Strahl um 2θ abgelenkt */
function KristallBild({ psi, thetaGrad, trifft, beispiel }: { psi: number; thetaGrad: number; trifft: boolean; beispiel: boolean }) {
  const W = 520, Hh = 230, cx = 250, cy = 115;
  const p = psi * RAD;
  // Netzebenen: Geraden unter dem Winkel p gegen den Strahl (Strahl läuft in +x), Abstand zwischen ihnen auf dem Bild 26 px
  const abstand = 26;
  const nx = Math.sin(p), ny = Math.cos(p);
  const linien = [-3, -2, -1, 0, 1, 2, 3].map((i) => {
    const mx = cx + nx * abstand * i, my = cy + ny * abstand * i;
    const tx = Math.cos(p), ty = -Math.sin(p);
    return { x1: mx - tx * 95, y1: my - ty * 95, x2: mx + tx * 95, y2: my + ty * 95, i };
  });
  // reflektierter Strahl: um 2·p nach oben abgelenkt
  const q = 2 * p;
  const ex = cx + Math.cos(q) * 210, ey = cy - Math.sin(q) * 210;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={`Kristallit mit Netzebenen, Strahl unter ${psi.toFixed(1)} Grad, ${trifft ? "Reflexion" : "keine Reflexion"}`}>
      <rect x={cx - 110} y={cy - 85} width={220} height={170} rx={14} fill="#eef1f5" stroke="#55657a" strokeDasharray="6 5" />
      {linien.map((l) => <line key={l.i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#3b4656" strokeWidth={2.2} />)}
      <line x1={10} y1={cy} x2={cx} y2={cy} stroke="#2563eb" strokeWidth={4} />
      <polygon points={`${cx - 4},${cy - 7} ${cx + 8},${cy} ${cx - 4},${cy + 7}`} fill="#2563eb" />
      {trifft
        ? <><line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#138a5c" strokeWidth={4} /><text x={cx + 120} y={cy - 40} fill="#138a5c">reflektiert</text></>
        : <line x1={cx} y1={cy} x2={cx + 215} y2={cy} stroke="#2563eb" strokeWidth={2} strokeDasharray="3 6" opacity={0.6} />}
      {p > 0.01 && <path d={`M ${cx + 70} ${cy} A 70 70 0 0 0 ${cx + 70 * Math.cos(p)} ${cy - 70 * Math.sin(p)}`} fill="none" stroke="#1c2733" strokeWidth={1.5} />}
      <text x={cx + 78} y={cy - 6} className="kursiv">θ</text>
      <text x={14} y={cy - 12}>Elektronenstrahl</text>
      <text x={cx + 112} y={cy + 70}>Netzebenen, Abstand <tspan className="kursiv">d</tspan></text>
      {trifft && <text x={cx + 140} y={cy - 82}>Ablenkung 2<tspan className="kursiv">θ</tspan></text>}
      <text x={14} y={Hh - 10}>{beispiel ? "Beispiel-Kristallit, Reflexion bei" : "Bragg-Winkel dieses Rings:"} {de(thetaGrad, beispiel ? 1 : 2)}°</text>
    </svg>
  );
}

/** Kegel vom Kristallit zum Ring (Seitenansicht): Folie, Schirm, Abstand L, Durchmesser D */
function KegelBild({ thetaGrad }: { thetaGrad: number }) {
  const W = 440, Hh = 200, x0 = 60, x1 = 360, yM = 100;
  // Öffnung zur Deutlichkeit vergrößert: der echte Winkel wäre kaum zu erkennen
  const R = 36 + Math.min(40, thetaGrad * 4);
  return (
    <svg className="sp-svg" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Seitenansicht: Elektronenstrahl, Folie, Kegel und Schirm">
      <line x1={10} y1={yM} x2={x0} y2={yM} stroke="#2563eb" strokeWidth={4} />
      <rect x={x0 - 3} y={yM - 24} width={6} height={48} fill="#3b4656" />
      <rect x={x1 - 3} y={yM - 80} width={6} height={160} fill="#8aa2b8" />
      <polygon points={`${x0},${yM} ${x1},${yM - R} ${x1},${yM + R}`} fill="#138a5c" opacity={0.18} />
      <line x1={x0} y1={yM} x2={x1} y2={yM - R} stroke="#138a5c" strokeWidth={2.5} />
      <line x1={x0} y1={yM} x2={x1} y2={yM + R} stroke="#138a5c" strokeWidth={2.5} />
      <line x1={x0} y1={yM + 62} x2={x1} y2={yM + 62} stroke="#1c2733" strokeWidth={1.5} />
      <text x={(x0 + x1) / 2 - 5} y={yM + 82} className="kursiv">L</text>
      <line x1={x1 + 22} y1={yM - R} x2={x1 + 22} y2={yM + R} stroke="#1c2733" strokeWidth={1.5} />
      <text x={x1 + 28} y={yM + 5} className="kursiv">D</text>
      <text x={x0 - 28} y={yM - 32}>Folie</text>
      <text x={x1 - 22} y={yM - 88}>Schirm</text>
      <text x={x0 + 36} y={yM - 6 - R / 3}>Kegel, Öffnung 4<tspan className="kursiv">θ</tspan></text>
    </svg>
  );
}
