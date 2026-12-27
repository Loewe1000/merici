// Vorzeichen kippen: Antippen dreht das Vorzeichen einer Zahl um. Am Rand stehen je Reihe die Summe und das Vorzeichen des Produkts; ob eine Reihe
// stimmt, zeigt erst „Prüfen“ (Haken oder Kreuz, nacheinander).
import { formatNumber } from "../../content/check";
import { reihenAus, reiheStimmt, type KippenBrett } from "../../content/knobel/art-kippen";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./kippen.css";

const SEITE = 118, UNTEN = 88;

export default function KippenAnsicht({ brett, stand, onStand, stellen }: BrettProps<KippenBrett>) {
  const t = useAblauf(), spielt = !!onStand, { spalten, zeilen } = brett, reihen = reihenAus(brett, stand.minus);
  const { svg, zeiger, feld } = useZellen({ spalten, zeilen, spielt, beginn: (i) => { onStand?.({ art: "kippen", minus: stand.minus.map((m, j) => (j === i ? 1 - m : m)) }); return false; } });
  const breite = spalten * E + SEITE, hoehe = zeilen * E + UNTEN;
  return (
    <div className="knb knb-kippen" style={masse(breite / E, hoehe / E)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${breite} ${hoehe}`} role="group" aria-label={`Zahlen in ${zeilen} Zeilen und ${spalten} Spalten`} {...zeiger}>
        {brett.zahlen.map((z, i) => {
          const x = (i % spalten) * E, y = Math.floor(i / spalten) * E, m = stand.minus[i] === 1;
          return (
            <g key={i} {...feld(i)} className={"feld" + (m ? " minus" : "")} aria-label={`Zeile ${Math.floor(i / spalten) + 1}, Spalte ${(i % spalten) + 1}: ${m ? "minus " : ""}${z}`}>
              <rect x={x + 4} y={y + 4} width={E - 8} height={E - 8} rx={14} />
              <text x={x + 50 - (m ? 5 : 0)} y={y + 65}>{m ? "−" : ""}{z}</text>
            </g>
          );
        })}
        {reihen.map((r, k) => {
          const quer = k < zeilen, x = quer ? spalten * E + 10 : (k - zeilen) * E + 4, y = quer ? k * E + 6 : zeilen * E + 10, b = quer ? SEITE - 12 : E - 8, h = quer ? E - 12 : UNTEN - 14;
          const da = t !== null && t * reihen.length * 1.05 >= k + 0.6, gut = reiheStimmt(brett, r);
          return (
            <g key={k} className={"randfeld" + (da ? (gut ? " gut" : " nein") : "")} role="img" aria-label={`${r.name}: Summe ${formatNumber(r.summe)}, Produkt ${r.produkt === 1 ? "positiv" : "negativ"}`}>
              <rect x={x} y={y} width={b} height={h} rx={12} />
              <text className={"summe" + (!quer && Math.abs(r.summe) > 9 ? " eng" : "")} x={x + b / 2 - (da ? 15 : 0)} y={y + h / 2 + 1}>{formatNumber(r.summe)}</text>
              {da && <path className="marke" transform={`translate(${x + b - (quer ? 19 : 15)} ${y + h / 2 - 10}) scale(${quer ? 1 : 0.8})`} d={gut ? "M-10 0L-3 8L10 -9" : "M-8 -8L8 8M8 -8L-8 8"} />}
              <text className="produkt" x={x + b / 2} y={y + h / 2 + 27}>Produkt {r.produkt === 1 ? "+" : "−"}</text>
            </g>
          );
        })}
        {/* in der freien Ecke: was in den Randfeldern oben und unten steht */}
        <g className="ecke" aria-hidden="true"><text x={spalten * E + 10 + (SEITE - 12) / 2} y={zeilen * E + 10 + (UNTEN - 14) / 2 - 4}>Summe</text><text x={spalten * E + 10 + (SEITE - 12) / 2} y={zeilen * E + 10 + (UNTEN - 14) / 2 + 24}>Produkt</text></g>
        {!!stellen?.length && (() => { const xs = stellen.map((s) => s[0]), ys = stellen.map((s) => s[1]), x = Math.min(...xs) * E, y = Math.min(...ys) * E; return <rect className="gemeint" x={x + 2} y={y + 2} width={(Math.max(...xs) + 1) * E - x - 4} height={(Math.max(...ys) + 1) * E - y - 4} rx={16} />; })()}
      </svg>
    </div>
  );
}
