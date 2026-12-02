// Kleine, feste Vorschau eines Spiels für Karten (z. B. „Aufgaben verteilen“): Schiffe auf dem Meer bzw. Zahlenstrahl mit Figur.
import blau2 from "./bilder/schiff-blau-2.webp";
import blau3 from "./bilder/schiff-blau-3.webp";
import rot2 from "./bilder/schiff-rot-2.webp";
import "./spiele.css";
import { SOLO_SPIELE } from "../../spiele";
import { VORSCHAUEN } from "./registry";

const Z = 26;

export function SpielVorschau({ spiel }: { spiel: string }) {
  const Eigene = VORSCHAUEN[spiel];
  if (Eigene) return <Eigene />;
  if (spiel === "nim-zahlenstrahl") return <NimVorschau />;
  if (spiel === "schiffe-koordinaten") return <SchiffeVorschau />;
  const info = SOLO_SPIELE[spiel];
  return <p className="spiel-vorschau-text">{info?.kurz ?? ""}</p>;
}

function SchiffeVorschau() {
  const g = 3;
  const px = (v: number) => (v + g + 1) * Z;
  const py = (v: number) => (g + 1 - v) * Z;
  const w = (2 * g + 2) * Z;
  const werte = Array.from({ length: 2 * g + 1 }, (_, k) => k - g);
  // Schiff waagerecht von (a|y) bis (b|y)
  const schiff = (src: string, a: number, b: number, y: number, seiten: number) => {
    const laenge = (b - a) * Z + Z * 0.92;
    return <image href={src} x={(px(a) + px(b)) / 2 - laenge / 2} y={py(y) - laenge / seiten / 2} width={laenge} height={laenge / seiten} preserveAspectRatio="none" />;
  };
  return (
    <svg className="spiel-vorschau schiffe" viewBox={`0 0 ${w} ${w}`} role="img" aria-label="Vorschau: Schiffe im Koordinatensystem">
      <rect x={px(-g) - Z / 2} y={py(g) - Z / 2} width={(2 * g + 1) * Z} height={(2 * g + 1) * Z} rx={10} className="wasser" />
      {werte.map((v) => <g key={v}><line x1={px(v)} x2={px(v)} y1={py(g)} y2={py(-g)} className="gitter" /><line y1={py(v)} y2={py(v)} x1={px(-g)} x2={px(g)} className="gitter" /></g>)}
      <line x1={px(-g) - Z * 0.5} x2={px(g) + Z * 0.5} y1={py(0)} y2={py(0)} className="achse" />
      <line y1={py(-g) + Z * 0.5} y2={py(g) - Z * 0.5} x1={px(0)} x2={px(0)} className="achse" />
      {schiff(blau3, -3, -1, 2, 3.95)}
      {schiff(blau2, 1, 2, -2, 2.65)}
      <g transform={`rotate(-90 ${px(2)} ${(py(1) + py(2)) / 2})`}>{schiff(rot2, 1.5, 2.5, 1.5, 2.65)}</g>
      <circle cx={px(-2)} cy={py(2)} r={8} className="v-treffer" />
      <circle cx={px(-2)} cy={py(2)} r={4} className="v-kern" />
      <circle cx={px(-1)} cy={py(-1)} r={6} className="v-daneben" />
    </svg>
  );
}

function NimVorschau() {
  const von = -15, bis = 0, breite = 320, rand = 18;
  const x = (v: number) => rand + ((v - von) / (bis - von)) * (breite - 2 * rand);
  return (
    <svg className="spiel-vorschau nim" viewBox={`0 0 ${breite} 110`} role="img" aria-label="Vorschau: Zahlenstrahl von −15 bis 0 mit Spielfigur">
      <line x1={rand - 8} x2={breite - rand + 8} y1={64} y2={64} className="achse" />
      {Array.from({ length: bis - von + 1 }, (_, i) => von + i).map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={v % 5 === 0 ? 55 : 59} y2={v % 5 === 0 ? 73 : 69} className={v === bis ? "ziel" : "achse"} />
          {v % 5 === 0 && <text x={x(v)} y={92} textAnchor="middle" className={"zahl" + (v === bis ? " ziel" : "")}>{v < 0 ? "−" + -v : v}</text>}
        </g>
      ))}
      <text x={x(bis)} y={22} textAnchor="middle" className="fahne">Ziel</text>
      <g transform={`translate(${x(-9)} 0)`}><circle cx={0} cy={38} r={11} className="figur" /><path d="M -5 49 L 0 58 L 5 49 Z" className="figur" /></g>
      <path d={`M ${x(-9)} 30 Q ${(x(-9) + x(-6)) / 2} 6 ${x(-6)} 30`} className="sprung" />
    </svg>
  );
}
