// Anzeigen zum Coulomb-Versuch: Kraftsensor und Messverstärker mit der Lage der Kugeln auf der Abstandsskala, dazu das Feldlinienbild.
// Keine Anzeige nennt ein Gesetz oder markiert den feldfreien Punkt.
import { anzeigeText } from "../kern/geraete";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { Feldbild, MINUS, PLUS } from "./feldbild";
import { K, normalisiere, q1, q2, sensorKraft, verstaerker, type CoulombZustand } from "./physik";

/** Kugeln maßstäblich über der Abstandsskala: Nullpunkt in der Mitte von Kugel 1 */
function Skala({ z }: { z: CoulombZustand }) {
  const S = 1100, x0 = 40;
  const x = (m: number) => x0 + m * S;
  return (
    <svg className="sp-svg" viewBox="0 0 340 92" role="img" aria-label={`Abstandsskala: Die Mitten der Kugeln sind ${(z.r * 100).toFixed(1).replace(".", ",")} Zentimeter voneinander entfernt.`} style={{ width: "100%", maxWidth: 480, margin: "0 auto" }}>
      <circle cx={x(0)} cy={28} r={K.R * S} fill={PLUS} />
      <circle cx={x(z.r)} cy={28} r={K.R * S} fill={z.minus ? MINUS : PLUS} />
      <text x={x(0)} y={34} textAnchor="middle" style={{ fill: "#fff" }}>1</text>
      <text x={x(z.r)} y={34} textAnchor="middle" style={{ fill: "#fff" }}>2</text>
      <line x1={x(0)} y1={60} x2={x(0.25)} y2={60} stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: 26 }, (_, i) => <line key={i} x1={x(i / 100)} y1={60} x2={x(i / 100)} y2={i % 5 === 0 ? 70 : 65} stroke="currentColor" strokeWidth={1} />)}
      {[0, 5, 10, 15, 20, 25].map((i) => <text key={i} x={x(i / 100)} y={86} textAnchor="middle">{i === 25 ? "25 cm" : i}</text>)}
      <path d={`M${x(z.r)} 60l-5 -9h10z`} fill="currentColor" />
    </svg>
  );
}

export default function CoulombPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const F = sensorKraft(z);
  const nc = (v: number) => anzeigeText(v, K.ladung, 1e9);
  return (
    <div className="sim-panel">
      <section className="sp-karte" data-flach="" aria-labelledby="co-sensor">
        <h3 id="co-sensor" data-kurz="Kraftsensor">Kraftsensor und Messverstärker</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "stretch", justifyContent: "center" }}>
          <div style={{ flex: "1 1 190px" }}>
            <DigitalAnzeige name="Kraft auf Kugel 1" wert={z.blind ? "- - -" : anzeigeText(Math.abs(F), K.sensor, 1000)} einheit="mN" zusatz={z.blind ? "abgedeckt" : F === 0 ? "keine Kraft" : F > 0 ? "Abstoßung" : "Anziehung"} />
          </div>
          <div style={{ flex: "1 1 130px" }}><DigitalAnzeige name="Ladung Kugel 1" wert={nc(verstaerker(z, 1))} einheit="nC" /></div>
          <div style={{ flex: "1 1 130px" }}><DigitalAnzeige name="Ladung Kugel 2" wert={nc(verstaerker(z, 2))} einheit="nC" /></div>
        </div>
        <Skala z={z} />
        {z.warten === 1 && <p className="sp-hinweis">Seit dem Aufladen sind {z.t} Minuten vergangen.</p>}
      </section>
      <section className="sp-karte" aria-labelledby="co-feld">
        <h3 id="co-feld">Feldlinien</h3>
        <Feldbild a={q1(z)} b={q2(z)} r={z.r} label="Feldlinien der beiden geladenen Kugeln" />
      </section>
    </div>
  );
}
