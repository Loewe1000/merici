// Bilder und kleine Widgets für die Erklär-Level des Magnetfeld-Kurses (ohne three.js).
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { K, SPULE_WEIT, langeSpule, nadel, spuleB, spulenLinien } from "./physik";
import { Kompass, TischBild } from "./tisch";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");

function Wahl({ name, optionen, wert, onWert }: { name: string; optionen: string[]; wert: number; onWert: (i: number) => void }) {
  return (
    <div role="group" aria-label={name} style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", margin: "8px 0" }}>
      {optionen.map((o, i) => <button key={o} type="button" className={"button " + (i === wert ? "primary" : "secondary")} aria-pressed={i === wert} onClick={() => onWert(i)}>{o}</button>)}
    </div>
  );
}

/** Feldlinien von Stabmagnet und Draht mit ein paar Kompassnadeln */
export function LinienWidget() {
  const [quelle, setQuelle] = useState(0);
  const q = { quelle, strom: true, umgepolt: false };
  const orte: [number, number][] = quelle === 0 ? [[0.085, 0], [0, -0.052], [0, 0.052], [-0.085, 0]] : [[0.053, 0], [0, -0.053], [-0.053, 0], [0, 0.053]];
  return (
    <div className="erkl-widget">
      <Wahl name="Aufbau" optionen={["Stabmagnet", "gerader Draht"]} wert={quelle} onWert={setQuelle} />
      <TischBild
        {...q} mitLinien
        label={quelle === 0 ? "Stabmagnet von oben mit Feldlinien, die außen vom Nordpol zum Südpol laufen. Kompassnadeln liegen längs der Linien." : "Draht von oben, der Strom kommt aus der Zeichenebene. Die Feldlinien sind Kreise um den Draht, gegen den Uhrzeigersinn."}
        kinder={orte.map(([x, z], i) => <Kompass key={i} x={x} z={z} r={12} richtung={nadel(q, x, z)} />)}
      />
    </div>
  );
}

/** Feld der Spule: Feldlinien von oben oder die Stromrichtung in den vorderen Windungsstücken (rechte Faust) */
export function SpuleWidget() {
  const [sicht, setSicht] = useState(0);
  const [umgepolt, setUmgepolt] = useState(false);
  const q = { quelle: 2, strom: true, umgepolt };
  const orte: [number, number][] = [[0, 0], [0.095, 0], [-0.095, 0], [0, 0.065]];
  return (
    <div className="erkl-widget">
      <Wahl name="Ansicht" optionen={["Feldlinien", "Stromrichtung"]} wert={sicht} onWert={setSicht} />
      {sicht === 0 ? (
        <div style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}>
          <TischBild
            {...q} eigeneLinien={spulenLinien(q)} rand={SPULE_WEIT}
            label={`Spule von oben mit Feldlinien. Innen laufen sie parallel zum Nordende ${umgepolt ? "links" : "rechts"}, außen zurück.`}
            kinder={orte.map(([x, z], i) => <Kompass key={i} x={x} z={z} r={10} richtung={nadel(q, x, z)} />)}
          />
        </div>
      ) : (
        <svg viewBox="0 0 420 170" role="img" aria-label={`Spule von vorn. In den vorderen Windungsstücken fließt der Strom nach ${umgepolt ? "oben" : "unten"}, das Nordende ist ${umgepolt ? "links" : "rechts"}.`} style={{ display: "block", width: "100%", maxWidth: 480, margin: "0 auto" }}>
          <rect x={90} y={45} width={240} height={80} fill="none" stroke="currentColor" />
          {Array.from({ length: 8 }, (_, i) => {
            const x = 105 + i * 30, y = umgepolt ? 72 : 98, s = umgepolt ? -1 : 1;
            return (
              <g key={i} stroke="#c8763a" strokeWidth={5} fill="none">
                <line x1={x} x2={x} y1={45} y2={125} />
                <path d={`M${x - 8},${y - s * 10} L${x},${y} L${x + 8},${y - s * 10}`} strokeWidth={3} />
              </g>
            );
          })}
          <g fontSize={24} fontWeight={700} textAnchor="middle" fill="currentColor">
            <text x={60} y={93}>{umgepolt ? "N" : "S"}</text>
            <text x={360} y={93}>{umgepolt ? "S" : "N"}</text>
          </g>
          <text x={210} y={155} fontSize={16} textAnchor="middle" fill="currentColor">{`Strom vorn nach ${umgepolt ? "oben" : "unten"}`}</text>
        </svg>
      )}
      <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
        <button type="button" className="button secondary" aria-pressed={umgepolt} onClick={() => setUmgepolt(!umgepolt)}>Anschlüsse vertauschen</button>
      </div>
    </div>
  );
}

/** Hall-Plättchen im Feld: angezeigt wird nur der Anteil senkrecht zur Fläche */
export function HallWidget() {
  const [alpha, setAlpha] = useState(0);
  const a = (alpha * Math.PI) / 180, B = 10, anteil = B * Math.cos(a);
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 420 190" role="img" aria-label={`Ein Plättchen im Magnetfeld. Seine Normale ist um ${alpha} Grad gegen das Feld gedreht.`} style={{ display: "block", width: "100%", maxWidth: 480, margin: "0 auto" }}>
        {[40, 95, 150].map((y) => (
          <g key={y} stroke="#1765c4" strokeWidth={2} fill="none">
            <line x1={20} x2={400} y1={y} y2={y} />
            <path d={`M378,${y - 7} L394,${y} L378,${y + 7}`} />
          </g>
        ))}
        <text x={24} y={30} fontSize={18} fill="#1765c4" fontStyle="italic">B</text>
        <g transform={`translate(210 95) rotate(${alpha})`}>
          <rect x={-6} y={-60} width={12} height={120} fill="#e0a800" stroke="#7a5b00" />
          <line x1={0} y1={0} x2={92} y2={0} stroke="currentColor" strokeWidth={2.5} strokeDasharray="6 4" />
          <text x={96} y={5} fontSize={17} fill="currentColor" fontStyle="italic">n</text>
        </g>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Drehung $\alpha$ =" wert={alpha} text={`${alpha}°`} min={0} max={90} schritt={15} onChange={setAlpha} />
        <p className="erkl-zeile"><RichText text={`Beispiel mit $B = 10\\,\\mathsf{mT}$. Die Sonde zeigt $B \\cdot \\cos(\\alpha) = ${de(anteil, 1).replace(",", "{,}")}\\,\\mathsf{mT}$.`} /></p>
      </div>
    </div>
  );
}

/** Zwei Zahlen, eine Größe: Windungen je Meter */
export function DichteWidget() {
  const [N, setN] = useState(200);
  const [l, setL] = useState(40);
  const n = N / (l / 100);
  const breite = l * 6;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 400 100" role="img" aria-label={`Spule mit ${N} Windungen auf ${l} Zentimetern.`} style={{ display: "block", width: "100%", maxWidth: 480, margin: "0 auto" }}>
        <rect x={200 - breite / 2} y={18} width={breite} height={50} fill="none" stroke="currentColor" />
        {Array.from({ length: N / 10 }, (_, i) => {
          const x = 200 - breite / 2 + (breite * (i + 0.5)) / (N / 10);
          return <line key={i} x1={x - 2} y1={18} x2={x + 2} y2={68} stroke="#c8763a" strokeWidth={2} />;
        })}
        <text x={200} y={90} textAnchor="middle" fontSize={16} fill="currentColor">{`l = ${l} cm, ein Strich steht für 10 Windungen`}</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Windungszahl $N$ =" wert={N} text={String(N)} min={100} max={300} schritt={100} onChange={setN} />
        <ErklaerRegler label="Länge $l$ =" wert={l} text={`${l} cm`} min={20} max={60} schritt={10} onChange={setL} />
        <p className="erkl-zeile"><RichText text={`Windungen je Meter: $\\frac{N}{l} = ${de(n, 0)}\\,\\frac{1}{\\mathsf{m}}$`} /></p>
      </div>
    </div>
  );
}

/** Wie gut passt die Formel der langen Spule? Verlauf entlang der Achse, bezogen auf die Näherung */
export function KurzWidget() {
  const [l, setL] = useState(8);
  const L = l / 100;
  const ideal = langeSpule(300, L, 1);
  const X = (x: number) => 40 + ((x + 0.35) / 0.7) * 380, Y = (v: number) => 150 - v * 120;
  const punkte = Array.from({ length: 141 }, (_, i) => -0.35 + i * 0.005).map((x) => `${X(x)},${Y(spuleB(300, L, 1, x) / ideal)}`).join(" ");
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 440 190" role="img" aria-label={`Flussdichte entlang der Achse einer ${l} Zentimeter langen Spule, bezogen auf die Formel der langen Spule.`} style={{ display: "block", width: "100%", maxWidth: 520, margin: "0 auto" }}>
        <rect x={X(-L / 2)} y={20} width={X(L / 2) - X(-L / 2)} height={130} fill="#c8763a" opacity={0.15} />
        <line x1={40} x2={420} y1={Y(1)} y2={Y(1)} stroke="currentColor" strokeDasharray="5 4" />
        <line x1={40} x2={420} y1={Y(0.5)} y2={Y(0.5)} stroke="currentColor" opacity={0.3} />
        <line x1={40} x2={420} y1={150} y2={150} stroke="currentColor" />
        <polyline points={punkte} fill="none" stroke="#1765c4" strokeWidth={3} />
        {[[1, "100 %"], [0.5, "50 %"]].map(([v, t]) => <text key={t as string} x={36} y={Y(v as number) + 4} fontSize={12} textAnchor="end" fill="currentColor">{t}</text>)}
        {[-30, -15, 0, 15, 30].map((c) => <text key={c} x={X(c / 100)} y={168} fontSize={13} textAnchor="middle" fill="currentColor">{de(c, 0)}</text>)}
        <text x={230} y={185} fontSize={13} textAnchor="middle" fill="currentColor">Ort x in cm (gefärbt: die Spule)</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Länge $l$ =" wert={l} text={`${l} cm`} min={4} max={60} schritt={4} onChange={setL} />
        <p className="erkl-zeile">{`Ziehe an der Länge. In der Mitte erreicht das Feld ${de((spuleB(300, L, 1, 0, K.radius) / ideal) * 100, 1)} % des Wertes der Formel.`}</p>
      </div>
    </div>
  );
}
