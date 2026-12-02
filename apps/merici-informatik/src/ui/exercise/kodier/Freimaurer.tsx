import type { ReactNode } from "react";
import { FM_GITTER_LINIEN, FM_GRUPPEN, FM_KEILE, fmBuchstaben, fmZeichen, freimaurerText, FREIMAURER_TAFEL_TEXT, type FmZeichen } from "../../../content/kodier/freimaurer";
import "./kodier.css";
import "./bausteine.css";
import "./freimaurer.css";

/**
 * Zeichen des Freimaurer-Codes als SVG (Aufbau und Zuordnung der Buchstaben: content/kodier/freimaurer.ts).
 * Jedes Zeichen liegt in einer Zeichenfläche von 48 mal 48: Gitterfelder als Linien um ein Feld von 8 bis 40,
 * Kreuzkeile als V-Form mit Armen von 18 (45 Grad), der Punkt mitten im Feld bzw. im Keil.
 */

/** Gitterfeld: die Linien, die das Feld einrahmen (nur die Seiten, an denen eine Linie steht) */
const SEITE: Readonly<Record<string, string>> = { o: "M8 8H40", r: "M40 8V40", u: "M8 40H40", l: "M8 8V40" };

/** Kreuzkeile: die beiden Arme als Linienzug und die Lage des Punkts (Reihenfolge wie FM_KEILE: oben, links, rechts, unten) */
const KEIL: readonly { pfad: string; punkt: readonly [number, number] }[] = [
  { pfad: "M6 14L24 32L42 14", punkt: [24, 19.5] }, // oben: V-Form
  { pfad: "M14 6L32 24L14 42", punkt: [19.5, 24] }, // links: >-Form
  { pfad: "M34 6L16 24L34 42", punkt: [28.5, 24] }, // rechts: <-Form
  { pfad: "M6 34L24 16L42 34", punkt: [24, 28.5] }, // unten: ^-Form
];

function Glyphe({ z, groesse }: { z: FmZeichen; groesse: number }) {
  const linien = z.form === "gitter" ? [...FM_GITTER_LINIEN[z.feld]].map((s) => SEITE[s]).join("") : KEIL[z.feld].pfad;
  const punkt: readonly [number, number] = z.form === "gitter" ? [24, 24] : KEIL[z.feld].punkt;
  return (
    <svg className="kd-fm__glyphe" viewBox="0 0 48 48" width={groesse} height={groesse} aria-hidden="true" focusable="false">
      <path d={linien} className="kd-fm__linie" fill="none" />
      {z.punkt && <circle cx={punkt[0]} cy={punkt[1]} r={4.4} className="kd-fm__punkt" />}
    </svg>
  );
}

/** Eine Folge von Freimaurer-Zeichen; ein Leerzeichen ist eine Wortlücke. `klein`: für Antwortkarten. */
export default function FreimaurerZeichen({ zeichen, klein, unterschrift }: { zeichen: string; klein?: boolean; unterschrift?: string }) {
  const groesse = klein ? 44 : 64;
  return (
    <figure className="kd-comp kd-fm" data-klein={klein ? "ja" : undefined} role="img" aria-label={freimaurerText(zeichen)}>
      <span className="kd-fm__folge" aria-hidden="true">
        {fmBuchstaben(zeichen).map((c, i) => {
          const z = fmZeichen(c);
          return z ? <Glyphe key={i} z={z} groesse={groesse} /> : <span key={i} className="kd-fm__luecke" />;
        })}
      </span>
      {unterschrift && <figcaption className="kd-fm__unter">{unterschrift}</figcaption>}
    </figure>
  );
}

/** Die Tafel: vier Zeichnungen (zwei Gitter, zwei Kreuze) mit den Buchstaben in ihren Feldern; Punkte stehen dort, wo sie im Zeichen stehen */
export function FreimaurerTafel() {
  return (
    <figure className="kd-comp kd-fmt" role="img" aria-label={FREIMAURER_TAFEL_TEXT}>
      <div className="kd-fmt__reihe" aria-hidden="true">
        {FM_GRUPPEN.map((g) => (
          <div key={g.id} className="kd-fmt__gruppe">
            <svg className="kd-fmt__bild" viewBox="0 0 150 150" focusable="false">
              {g.form === "gitter" ? <GitterTafel gruppe={g} /> : <KreuzTafel gruppe={g} />}
            </svg>
            <span className="kd-fmt__name">
              {g.buchstaben[0]} bis {g.buchstaben[g.buchstaben.length - 1]}
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}

type Gruppe = (typeof FM_GRUPPEN)[number];

function GitterTafel({ gruppe }: { gruppe: Gruppe }): ReactNode {
  const zelle = 130 / 3;
  const mitte = (i: number) => 10 + zelle * (i + 0.5);
  return (
    <>
      <path d={`M${10 + zelle} 10V140M${10 + 2 * zelle} 10V140M10 ${10 + zelle}H140M10 ${10 + 2 * zelle}H140`} className="kd-fmt__linie" fill="none" />
      {[...gruppe.buchstaben].map((b, i) => {
        const cx = mitte(i % 3);
        const cy = mitte(Math.floor(i / 3));
        return (
          <g key={b}>
            {gruppe.punkt && <circle cx={cx} cy={cy - 9} r={3.6} className="kd-fm__punkt" />}
            <text x={cx} y={cy + 15} textAnchor="middle" className="kd-fmt__buchstabe">
              {b}
            </text>
          </g>
        );
      })}
    </>
  );
}

function KreuzTafel({ gruppe }: { gruppe: Gruppe }): ReactNode {
  // Buchstabe außen im Keil, Punkt innen (näher am Kreuzungspunkt), so wie der Punkt im Zeichen steht
  const lage: readonly { b: readonly [number, number]; p: readonly [number, number] }[] = [
    { b: [75, 40], p: [75, 54] },
    { b: [32, 82], p: [51, 75] },
    { b: [118, 82], p: [99, 75] },
    { b: [75, 124], p: [75, 96] },
  ];
  return (
    <>
      <path d="M10 10L140 140M140 10L10 140" className="kd-fmt__linie" fill="none" />
      {[...gruppe.buchstaben].map((b, i) => (
        <g key={b}>
          {gruppe.punkt && <circle cx={lage[i].p[0]} cy={lage[i].p[1]} r={3.6} className="kd-fm__punkt" />}
          <text x={lage[i].b[0]} y={lage[i].b[1] + 6} textAnchor="middle" className="kd-fmt__buchstabe" data-keil={FM_KEILE[i]}>
            {b}
          </text>
        </g>
      ))}
    </>
  );
}
