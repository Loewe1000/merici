// Anzeigen zu „Kraft auf Ströme“: Kraftsensor mit Blick von oben (Winkel zwischen Leiter und Feld), Blick von vorn (Leiterschaukel)
// und die Elektronen-Lupe. Keine Anzeige zeigt die Kraftrichtung als Pfeil: Die bestimmt das Kind selbst.
import { RichText } from "../../ui/content/richText";
import { anzeigeText } from "../kern/geraete";
import { zahlTex } from "../kern/messtabelle";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { K, drift, elektronenzahl, normalisiere, sensorKraft, type StromZustand } from "./physik";

const STROM = "#d97706", FELD = "#2563eb", NORD = "#c62828", SUED = "#2e7d32";

const Spitze = ({ x, y, grad, farbe }: { x: number; y: number; grad: number; farbe: string }) => <path d="M0 0L-13 -7V7Z" fill={farbe} transform={`translate(${x} ${y}) rotate(${grad})`} />;

/** Blick von oben auf die Stromwaage: Leiter fest, Magnet gedreht. Bildschirm: x nach rechts, z nach unten (zum Betrachter) */
function VonOben({ z }: { z: StromZustand }) {
  const s = z.magnetUm ? -1 : 1;
  // Feldrichtung im Bild (Grad, 0 = rechts, 90 = unten): θ = 90° zeigt nach rechts
  const grad = 90 - z.winkel + (s < 0 ? 180 : 0);
  const strom = z.stromUm ? 1 : -1;
  // bei kleinem Winkel neben den Leiter rücken, sonst verdeckt er den Feldpfeil
  const neben = z.winkel < 25 ? 16 : 0;
  const bogen = (grad * Math.PI) / 180;
  return (
    <figure style={{ margin: 0 }}>
    <figcaption style={{ textAlign: "center", fontWeight: 600 }}>Blick von oben</figcaption>
    <svg className="sp-svg" viewBox="0 0 300 230" role="img" aria-label={`Blick von oben: Der Leiter liegt fest, das Magnetfeld steht unter ${z.winkel} Grad zum Leiter.`} style={{ width: "100%", maxWidth: 340, height: 200, flex: "none", margin: "0 auto", display: "block" }}>
      <g transform={`rotate(${90 - z.winkel} 150 115)`}>
        <rect x={52} y={60} width={36} height={110} fill={z.magnetUm ? SUED : NORD} opacity={0.85} />
        <rect x={212} y={60} width={36} height={110} fill={z.magnetUm ? NORD : SUED} opacity={0.85} />
      </g>
      <line x1={150} y1={36} x2={150} y2={194} stroke={STROM} strokeWidth={8} strokeLinecap="round" />
      <Spitze x={150} y={strom > 0 ? 210 : 20} grad={strom > 0 ? 90 : -90} farbe={STROM} />
      <text x={162} y={24} style={{ fill: STROM, fontSize: 18, stroke: "var(--card, #fff)", strokeWidth: 5, paintOrder: "stroke" }}>{z.I > 0 ? "I" : "I = 0"}</text>
      <g transform={`translate(${neben} 0) rotate(${grad} 150 115)`}>
        <line x1={105} y1={115} x2={190} y2={115} stroke={FELD} strokeWidth={4} />
        <Spitze x={203} y={115} grad={0} farbe={FELD} />
      </g>
      <text x={150 + neben + 40 * Math.cos(bogen) + (neben ? 14 : 0)} y={115 + 40 * Math.sin(bogen) - 10} textAnchor="middle" style={{ fill: FELD, fontSize: 20, fontStyle: "italic", fontWeight: 700, stroke: "var(--card, #fff)", strokeWidth: 5, paintOrder: "stroke" }}>B</text>
      <text x={8} y={222} style={{ fontSize: 17 }}>θ = {z.winkel}°</text>
    </svg>
    </figure>
  );
}

/** Blick von vorn auf die Schaukel: Stab von der Stirnseite (⊙ kommt auf dich zu, ⊗ geht von dir weg), Feld zwischen den Polen */
function VonVorn({ z }: { z: StromZustand }) {
  const hinein = z.magnetUm;
  return (
    <svg className="sp-svg" viewBox="0 0 300 220" role="img" aria-label={`Blick von vorn: Nordpol ${z.magnetUm ? "unten" : "oben"}, Strom ${z.I === 0 ? "aus" : z.stromUm ? "von dir weg" : "auf dich zu"}.`} style={{ width: "100%", maxWidth: 340, height: 220, flex: "none", margin: "0 auto", display: "block" }}>
      <rect x={40} y={18} width={190} height={40} fill={z.magnetUm ? SUED : NORD} />
      <rect x={40} y={162} width={190} height={40} fill={z.magnetUm ? NORD : SUED} />
      <rect x={40} y={18} width={34} height={184} fill="#8b929c" />
      <text x={150} y={44} textAnchor="middle" style={{ fill: "#fff", fontSize: 18 }}>{z.magnetUm ? "S" : "N"}</text>
      <text x={150} y={189} textAnchor="middle" style={{ fill: "#fff", fontSize: 18 }}>{z.magnetUm ? "N" : "S"}</text>
      {[105, 195].map((x) => <g key={x}><line x1={x} y1={64} x2={x} y2={156} stroke={FELD} strokeWidth={3} /><Spitze x={x} y={hinein ? 68 : 152} grad={hinein ? -90 : 90} farbe={FELD} /></g>)}
      <circle cx={150} cy={110} r={15} fill="var(--card, #fff)" stroke={STROM} strokeWidth={4} />
      {z.I > 0 && !z.stromUm && <circle cx={150} cy={110} r={5} fill={STROM} />}
      {z.I > 0 && z.stromUm && <path d="M141 101L159 119M159 101L141 119" stroke={STROM} strokeWidth={4} />}
      <text x={250} y={70} style={{ fill: FELD, fontSize: 18, fontStyle: "italic" }}>B</text>
      <text x={172} y={106} style={{ fill: STROM, fontSize: 18, fontStyle: "italic" }}>I</text>
    </svg>
  );
}

/** Leiterstück mit wandernden Elektronen: Anzahl wächst mit dem Querschnitt, Tempo mit I/A (stark gerafft) */
function Lupe({ z }: { z: StromZustand }) {
  const v = drift(z), N = elektronenzahl(z);
  const reihen = z.querschnitt === 2 ? 4 : 2;
  const hoch = reihen * 22 + 14;
  // Ein Bildabstand (40) dauert 1 s bei 0,3 mm/s
  const dauer = v > 0 ? 0.3e-3 / v : 0;
  return (
    <>
      {/* Zahlen zuerst: Im Hochformat ist die Karte niedrig, Anzahl und Tempo müssen ohne Rollen sichtbar sein */}
      <p className="sp-werte" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 20px", margin: 0 }}>
        <span><RichText text={`Elektronen im Stück: $N = ${zahlTex(N, 2)}$`} /></span>
        <span><RichText text={`Geschwindigkeit: $v = ${zahlTex(v * 1000, 2)}\\,\\mathsf{mm/s}$`} /></span>
      </p>
      {z.querschnitt === 2 && (
        <p className="sp-hinweis"><RichText text={`Vorher bei $1\\,\\mathsf{mm}^{2}$: $N = ${zahlTex(elektronenzahl({ ...z, querschnitt: 1 }), 2)}$, $v = ${zahlTex(drift({ ...z, querschnitt: 1 }) * 1000, 2)}\\,\\mathsf{mm/s}$`} /></p>
      )}
      <svg className="sp-svg" viewBox="0 10 320 110" role="img" aria-label="Leiterstück mit wandernden Elektronen" style={{ width: "100%", maxWidth: 420, height: 110, flex: "none", margin: "0 auto", display: "block" }}>
        <clipPath id="sw-draht"><rect x={20} y={65 - hoch / 2} width={280} height={hoch} rx={12} /></clipPath>
        <rect x={20} y={65 - hoch / 2} width={280} height={hoch} rx={12} fill="currentColor" opacity={0.12} />
        <g clipPath="url(#sw-draht)">
          <g>
            {Array.from({ length: 9 * reihen }, (_, i) => <circle key={i} cx={20 + (i % 9) * 40 + (Math.floor(i / 9) % 2) * 20} cy={65 - hoch / 2 + 18 + Math.floor(i / 9) * 22} r={7} fill={FELD} />)}
            {dauer > 0 && <animateTransform key={dauer} attributeName="transform" type="translate" from="0 0" to={`${z.stromUm ? 40 : -40} 0`} dur={`${dauer}s`} repeatCount="indefinite" />}
          </g>
        </g>
      </svg>
      <p className="sp-hinweis">Das Bild läuft stark gerafft. Jeder Punkt steht für sehr viele Elektronen.</p>
    </>
  );
}

export default function StromPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const F = sensorKraft(z);
  return (
    <div className="sim-panel">
      {z.versuch === 1 ? (
        // eine Karte: Mehrere Karten werden im Hochformat zusammengedrückt
        <section className="sp-karte" data-flach="" aria-labelledby="sw-sensor">
          <h3 id="sw-sensor">{z.lupe === 1 ? "Kraftsensor und Lupe in den Draht" : "Kraftsensor"}</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <div style={{ flex: "1 1 220px" }}>
              <DigitalAnzeige name="Kraft nach unten" wert={anzeigeText(F, K.sensor, 1000)} einheit="mN" zusatz={z.lupe === 1 ? undefined : "Bei I = 0 auf null gestellt. Minus: Kraft nach oben."} />
            </div>
            {z.lupe === 1 ? <div style={{ flex: "2 1 300px", minWidth: 0 }}><Lupe z={z} /></div> : <div style={{ flex: "1 1 220px" }}><VonOben z={z} /></div>}
          </div>
        </section>
      ) : (
        <section className="sp-karte" aria-labelledby="sw-vorn">
          <h3 id="sw-vorn">Blick von vorn</h3>
          <VonVorn z={z} />
          <p className="sp-hinweis">Punkt: Der Strom kommt auf dich zu. Kreuz: Er fließt von dir weg.</p>
        </section>
      )}
    </div>
  );
}
