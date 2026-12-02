import type { ReactNode } from "react";
import { gartenwelt, weltText } from "../../../content/kodier/programmWelt";
import "./kodier.css";
import "./programmWelt.css";

/** Kantenlänge eines Feldes in Zeichenflächen-Einheiten (die Zeichnung skaliert mit der Breite) */
const FELD = 40;
/** Platz für die Feldnummern links und oben */
const RAND = 24;

/** Nutrotto von oben, schaut nach oben; die Drehung setzt die Blickrichtung. Der Pfeil davor zeigt sie zusätzlich. */
function Nutrotto({ x, y, blick }: { x: number; y: number; blick: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${blick * 90})`} aria-hidden="true">
      <g transform="translate(0 4) scale(0.78)">
        <ellipse className="kd-pw__koerper" cx="0" cy="4" rx="10.5" ry="12.5" />
        <circle className="kd-pw__kopf" cx="0" cy="-6" r="7.5" />
        <circle className="kd-pw__ohr" cx="-6.5" cy="-11" r="2.6" />
        <circle className="kd-pw__ohr" cx="6.5" cy="-11" r="2.6" />
        <circle className="kd-pw__auge" cx="-3" cy="-8" r="1.3" />
        <circle className="kd-pw__auge" cx="3" cy="-8" r="1.3" />
        <circle className="kd-pw__nase" cx="0" cy="-12.2" r="1.8" />
      </g>
      <polygon className="kd-pw__pfeil" points="0,-19.5 -8,-9.5 8,-9.5" />
    </g>
  );
}

function Karotte({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <polygon className="kd-pw__karotte" points="-6,-8 6,-8 0,13" />
      <path className="kd-pw__laub" d="M0 -8 C-8 -11 -9 -17 -4 -18 C-3 -15 -1 -13 0 -8 C1 -13 3 -15 4 -18 C9 -17 8 -11 0 -8 Z" />
    </g>
  );
}

function Fahne({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <line className="kd-pw__mast" x1="-6" y1="15" x2="-6" y2="-15" />
      <polygon className="kd-pw__tuch" points="-6,-15 13,-9 -6,-3" />
      <ellipse className="kd-pw__sockel" cx="-6" cy="15.5" rx="7" ry="2.6" />
    </g>
  );
}

/**
 * Die Welt eines Programms von oben, schlank und ohne 3D: ein Raster aus Feldern mit Nutrotto (Pfeil = Blickrichtung),
 * Karotten, Fahne, Fels, Wasser und Eis. Mit Feldnummern (Spalte oben, Zeile links, ab 1), damit „Wo steht Nutrotto?“
 * mit „Spalte 3, Zeile 2“ beantwortbar ist. Formen und Zeichen tragen die Bedeutung, nicht allein die Farbe.
 */
export default function WeltKarte({ karte, koordinaten = true, unterschrift }: { karte: readonly string[]; koordinaten?: boolean; unterschrift?: string }) {
  const welt = gartenwelt(karte);
  const rand = koordinaten ? RAND : 0;
  const breite = welt.breite * FELD + rand;
  const hoehe = welt.hoehe * FELD + rand;
  const mitte = (spalte: number, zeile: number) => ({ x: rand + (spalte - 0.5) * FELD, y: rand + (zeile - 0.5) * FELD });
  const felder: ReactNode[] = [];
  karte.forEach((zeile, z) =>
    [...zeile].forEach((zeichen, s) => {
      const links = rand + s * FELD;
      const oben = rand + z * FELD;
      const m = mitte(s + 1, z + 1);
      const wasser = zeichen === "~";
      const eis = zeichen === "i";
      const fels = zeichen === "#";
      felder.push(
        <g key={`${s}-${z}`} aria-hidden="true">
          <rect className={`kd-pw__feld${wasser ? " kd-pw__feld--wasser" : eis ? " kd-pw__feld--eis" : ""}`} x={links} y={oben} width={FELD} height={FELD} />
          {wasser && <path className="kd-pw__welle" d={`M${links + 6} ${m.y - 4} q7 -6 14 0 t14 0 M${links + 6} ${m.y + 8} q7 -6 14 0 t14 0`} />}
          {eis && <path className="kd-pw__eisriss" d={`M${links + 8} ${oben + 12} l10 6 l-4 9 M${links + 24} ${oben + 8} l6 12`} />}
          {fels && <path className="kd-pw__fels" d={`M${links + 6} ${oben + 32} L${links + 10} ${oben + 14} L${links + 20} ${oben + 7} L${links + 31} ${oben + 12} L${links + 35} ${oben + 32} Z`} />}
        </g>,
      );
    }),
  );
  const dinge: ReactNode[] = [];
  welt.karotten.forEach((f) => {
    const m = mitte(f.spalte, f.zeile);
    dinge.push(<Karotte key={`k${f.spalte}-${f.zeile}`} x={m.x} y={m.y} />);
  });
  if (welt.fahne) {
    const m = mitte(welt.fahne.spalte, welt.fahne.zeile);
    dinge.push(<Fahne key="fahne" x={m.x} y={m.y} />);
  }
  const start = mitte(welt.start.spalte, welt.start.zeile);
  const ziffern: ReactNode[] = [];
  if (koordinaten) {
    for (let s = 1; s <= welt.breite; s++) ziffern.push(<text key={`s${s}`} className="kd-pw__nummer" x={rand + (s - 0.5) * FELD} y={RAND / 2 + 1}>{s}</text>);
    for (let z = 1; z <= welt.hoehe; z++) ziffern.push(<text key={`z${z}`} className="kd-pw__nummer" x={RAND / 2} y={rand + (z - 0.5) * FELD + 1}>{z}</text>);
  }
  const vorkommen = (c: string) => karte.some((zeile) => zeile.includes(c));
  return (
    <figure className="kd-pw__welt">
      <svg
        className="kd-pw__svg"
        viewBox={`0 0 ${breite} ${hoehe}`}
        style={{ maxWidth: `${Math.round(breite * 1.35)}px` }}
        role="img"
        aria-label={weltText(karte)}
      >
        {ziffern}
        {felder}
        {dinge}
        <Nutrotto x={start.x} y={start.y} blick={welt.blick} />
      </svg>
      <figcaption className="kd-pw__legende" aria-hidden="true">
        {koordinaten && <span>Spalten oben, Zeilen links, beide ab 1</span>}
        <span className="kd-pw__zeichen"><svg viewBox="-14 -20 28 36" width="14" height="18"><Nutrotto x={0} y={0} blick={0} /></svg> Nutrotto, der Pfeil zeigt seine Blickrichtung</span>
        {welt.karotten.length > 0 && <span className="kd-pw__zeichen"><svg viewBox="-12 -20 24 36" width="12" height="18"><Karotte x={0} y={0} /></svg> Karotte</span>}
        {welt.fahne && <span className="kd-pw__zeichen"><svg viewBox="-14 -18 30 36" width="15" height="18"><Fahne x={0} y={0} /></svg> Fahne</span>}
        {vorkommen("#") && <span>Grauer Block: Fels</span>}
        {vorkommen("~") && <span>Wellen: Wasser</span>}
        {unterschrift && <span>{unterschrift}</span>}
      </figcaption>
    </figure>
  );
}
