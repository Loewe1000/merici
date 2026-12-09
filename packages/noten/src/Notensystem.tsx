/**
 * Ein Notensystem als SVG mit Glyphen aus dem Notenfont Bravura (SMuFL).
 *
 * Maßeinheit ist der Linienabstand `abstand` in CSS-Pixeln. Nach SMuFL ist die Schriftgröße vier Linienabstände;
 * Glyphen stehen mit ihrem Ursprung auf der Grundlinie, Notenköpfe sind darum vertikal zentriert.
 * Das SVG wird in echter Pixelgröße gezeichnet (kein Skalieren), damit der Linienabstand auf dem Gerät stimmt.
 */
import type { ReactNode } from "react";
import { positionVon, type Schluessel, type Ton } from "./tonhoehe.ts";
import { type Vorzeichnung, VORZEICHNUNG_POS } from "./vorzeichnung.ts";

export { vzSpalten, VORZEICHNUNG_POS, type Vorzeichnung } from "./vorzeichnung.ts";

export const GLYPH = {
  violin: "",
  bass: "",
  ganze: "",
  kreuz: "",
  be: "",
  aufloesung: "",
} as const;

/** Breiten in Linienabständen (aus metadata.json von Bravura). */
const BREITE_GANZE = 1.688;
const HILFSLINIE_UEBERSTAND = 0.4;
const SCHLUESSEL_LINIE: Record<Schluessel, number> = { violin: 2, bass: 6 };
/** Ausdehnung der Schlüssel in Positionen über und unter ihrer Bezugslinie (aufgerundet). */
const SCHLUESSEL_RAUM: Record<Schluessel, [number, number]> = { violin: [-6, 9], bass: [-6, 3] };

export type NotenArt = "normal" | "geist" | "richtig" | "falsch" | "loesung";

const VZ_ABSTAND = 1.15;
const VZ_START = 3.8;

/** Platz, den die Vorzeichnung rechts vom Schlüssel braucht (in Linienabständen; Noten rücken um so viel nach rechts) */
export const vorzeichnungPlatz = (v?: Vorzeichnung) => (v && v.anzahl > 0 ? v.anzahl * VZ_ABSTAND + 0.8 : 0);

export interface NotenKopf {
  ton: Ton;
  art?: NotenArt;
  /** Spalte des Vorzeichens (0 = direkt links der Note, 1 = eine weiter links ...), für Akkorde mit mehreren Vorzeichen */
  vzSpalte?: number;
  /** Versatz nach rechts in Linienabständen, z. B. für eine Lösungsnote neben der eigenen. */
  dx?: number;
  beschriftung?: string;
}

export interface Geometrie {
  abstand: number;
  breite: number;
  hoehe: number;
  /** y der untersten Linie. */
  basisY: number;
  /** x der Notenmitte. */
  notenX: number;
  minPos: number;
  maxPos: number;
  yVon: (pos: number) => number;
  posVon: (y: number) => number;
}

export function geometrie(opts: { abstand: number; schluessel: Schluessel; minPos: number; maxPos: number; breiteInAbstaenden?: number; vorzeichnung?: Vorzeichnung }): Geometrie {
  const { abstand: s, schluessel } = opts;
  const [unten, oben] = SCHLUESSEL_RAUM[schluessel];
  const lo = Math.min(opts.minPos, SCHLUESSEL_LINIE[schluessel] + unten) - 1;
  const hi = Math.max(opts.maxPos, SCHLUESSEL_LINIE[schluessel] + oben) + 1;
  const basisY = (hi * s) / 2 + s * 0.5;
  const hoehe = basisY - (lo * s) / 2 + s * 0.5;
  const platz = vorzeichnungPlatz(opts.vorzeichnung);
  const breite = ((opts.breiteInAbstaenden ?? 14) + platz) * s;
  return {
    abstand: s,
    breite,
    hoehe,
    basisY,
    notenX: Math.max((5.5 + platz) * s, breite * 0.58),
    minPos: opts.minPos,
    maxPos: opts.maxPos,
    yVon: (pos) => basisY - (pos * s) / 2,
    posVon: (y) => Math.round(((basisY - y) * 2) / s),
  };
}

const FARBE: Record<NotenArt, string> = {
  normal: "var(--noten-tinte, #1d1b19)",
  geist: "var(--noten-geist, #2f6fdf)",
  richtig: "var(--noten-richtig, #1f7a3d)",
  falsch: "var(--noten-falsch, #b3261e)",
  loesung: "var(--noten-richtig, #1f7a3d)",
};

function Kopf({ g, k, schluessel }: { g: Geometrie; k: NotenKopf; schluessel: Schluessel }) {
  const s = g.abstand;
  const pos = positionVon(k.ton, schluessel);
  const art = k.art ?? "normal";
  const x = g.notenX + (k.dx ?? 0) * s;
  const y = g.yVon(pos);
  const farbe = FARBE[art];
  const hilfs: number[] = [];
  for (let p = -2; p >= pos; p -= 2) hilfs.push(p);
  for (let p = 10; p <= pos; p += 2) hilfs.push(p);
  const links = x - (BREITE_GANZE / 2 + HILFSLINIE_UEBERSTAND) * s;
  const rechts = x + (BREITE_GANZE / 2 + HILFSLINIE_UEBERSTAND) * s;
  const vz = k.ton.vz === 1 ? GLYPH.kreuz : k.ton.vz === -1 ? GLYPH.be : null;
  return (
    <g opacity={art === "geist" ? 0.55 : 1} data-art={art}>
      {hilfs.map((p) => (
        <line key={p} x1={links} x2={rechts} y1={g.yVon(p)} y2={g.yVon(p)} stroke={farbe} strokeWidth={Math.max(1, 0.16 * s)} />
      ))}
      {vz && (
        <text x={x - (BREITE_GANZE / 2 + 1.3 + (k.vzSpalte ?? 0) * 1.1) * s} y={y} fontSize={4 * s} fill={farbe} className="noten-glyph">
          {vz}
        </text>
      )}
      <text x={x - (BREITE_GANZE / 2) * s} y={y} fontSize={4 * s} fill={farbe} className="noten-glyph">
        {GLYPH.ganze}
      </text>
      {art === "loesung" && (
        // Lösungsnote zusätzlich gestrichelt umrandet: Farbe ist nie das einzige Merkmal
        <ellipse cx={x} cy={y} rx={(BREITE_GANZE / 2 + 0.5) * s} ry={0.68 * s} fill="none" stroke={farbe} strokeWidth={1.5} strokeDasharray="4 3" />
      )}
      {art === "falsch" && (
        <text x={x} y={y - 1.4 * s} fontSize={1.3 * s} textAnchor="middle" fill={farbe} fontWeight={700}>
          ✗
        </text>
      )}
      {art === "richtig" && (
        <text x={x} y={y - 1.4 * s} fontSize={1.3 * s} textAnchor="middle" fill={farbe} fontWeight={700}>
          ✓
        </text>
      )}
      {k.beschriftung && (
        // Beschriftung unter dem System (nie zwischen den Linien), bei tiefen Noten unter der Note
        <text x={x} y={Math.max(y + 2.2 * s, g.yVon(0) + 1.8 * s)} fontSize={Math.max(13, 0.85 * s)} textAnchor="middle" fill={farbe}>
          {k.beschriftung}
        </text>
      )}
    </g>
  );
}

export interface NotensystemProps {
  g: Geometrie;
  schluessel: Schluessel;
  noten?: NotenKopf[];
  /** Hervorgehobene Position (Band über Linie oder Zwischenraum), z. B. beim Ziehen. */
  markierung?: number | null;
  /** Vorzeichnung hinter dem Schlüssel (nur für die Zeichnung; `geometrie` muss dieselbe Vorzeichnung kennen) */
  vorzeichnung?: Vorzeichnung;
  children?: ReactNode;
  beschreibung?: string;
}

export function Notensystem({ g, schluessel, noten = [], markierung, vorzeichnung, children, beschreibung }: NotensystemProps) {
  const s = g.abstand;
  const linien = [0, 2, 4, 6, 8];
  return (
    <svg
      width={g.breite}
      height={g.hoehe}
      viewBox={`0 0 ${g.breite} ${g.hoehe}`}
      role="img"
      aria-label={beschreibung}
      style={{ display: "block", overflow: "visible" }}
    >
      {markierung != null && (
        <rect x={0} y={g.yVon(markierung) - s / 4} width={g.breite} height={s / 2} fill="var(--noten-band, rgba(47,111,223,0.14))" />
      )}
      {linien.map((p) => (
        <line key={p} x1={0} x2={g.breite} y1={g.yVon(p)} y2={g.yVon(p)} stroke="var(--noten-tinte, #1d1b19)" strokeWidth={Math.max(1, 0.13 * s)} />
      ))}
      <line x1={g.breite} x2={g.breite} y1={g.yVon(8)} y2={g.yVon(0)} stroke="var(--noten-tinte, #1d1b19)" strokeWidth={Math.max(1, 0.16 * s)} />
      <text x={0.6 * s} y={g.yVon(SCHLUESSEL_LINIE[schluessel])} fontSize={4 * s} fill="var(--noten-tinte, #1d1b19)" className="noten-glyph">
        {GLYPH[schluessel]}
      </text>
      {vorzeichnung &&
        VORZEICHNUNG_POS[schluessel][vorzeichnung.art].slice(0, vorzeichnung.anzahl).map((p, i) => (
          <text key={`vz${i}`} x={(VZ_START + i * VZ_ABSTAND) * s} y={g.yVon(p)} fontSize={4 * s} fill="var(--noten-tinte, #1d1b19)" className="noten-glyph">
            {vorzeichnung.art === "kreuz" ? GLYPH.kreuz : GLYPH.be}
          </text>
        ))}
      {noten.map((k, i) => (
        <Kopf key={i} g={g} k={k} schluessel={schluessel} />
      ))}
      {children}
    </svg>
  );
}
