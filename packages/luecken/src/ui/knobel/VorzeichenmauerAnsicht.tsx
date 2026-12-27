// Plus-Minus-Mauer: Kippen lässt sich die unterste Reihe, alle Steine darüber rechnen sofort mit; geänderte zucken kurz. Umrandete Steine tragen
// ihr Sollzeichen in der Ecke, feste einen Riegel. „Prüfen“ geht die umrandeten Steine von unten nach oben durch.
import { useState } from "react";
import { mauerReihen, type VorzeichenmauerBrett } from "../../content/knobel/art-vorzeichenmauer";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./vorzeichenmauer.css";

const UNTEN = 104, HOCH = 68;
const Zeichen = ({ x, y, g, minus }: { x: number; y: number; g: number; minus: boolean }) => <path className="zeichen" d={`M${x - g} ${y}H${x + g}${minus ? "" : `M${x} ${y - g}V${y + g}`}`} />;

export default function VorzeichenmauerAnsicht({ brett, stand, onStand, stellen, imSpiel }: BrettProps<VorzeichenmauerBrett>) {
  const t = useAblauf(), spielt = !!onStand, n = brett.steine, reihen = mauerReihen(stand.unten), text = stand.unten.join("");
  // welche Steine hat der letzte Zug geändert?
  const [zuletzt, setZuletzt] = useState<{ text: string; anders: Set<string>; zug: number }>({ text, anders: new Set(), zug: 0 });
  if (zuletzt.text !== text) {
    const vorher = mauerReihen([...zuletzt.text].map(Number));
    setZuletzt({ text, zug: zuletzt.zug + 1, anders: new Set(reihen.flatMap((reihe, r) => reihe.flatMap((m, s) => (vorher[r]?.[s] === m ? [] : [`${r}-${s}`])))) });
  }
  const istFest = (i: number) => !!brett.fest?.some((f) => f[0] === i);
  const { svg, zeiger, feld } = useZellen({ spalten: n, zeilen: 1, spielt, wo: (x, y) => { const i = Math.floor(x / E); return y < (n - 1) * HOCH || i < 0 || i >= n ? null : i; }, erstes: Array.from({ length: n }, (_, i) => i).find((i) => !istFest(i)), beginn: (i) => { if (!istFest(i)) onStand?.({ art: "vorzeichenmauer", unten: stand.unten.map((m, j) => (j === i ? 1 - m : m)) }); return false; } });
  const ringe = [...(brett.ringe ?? [])].sort((p, q) => p[0] - q[0] || p[1] - q[1]), stimmt = ringe.map(([r, s, m]) => reihen[r][s] === m), bis = stimmt.indexOf(false);
  const hoehe = (n - 1) * HOCH + UNTEN;
  return (
    <div className="knb knb-vorzeichenmauer" style={masse(n + 0.06, (hoehe + 6) / E, ringe.length && (spielt || imSpiel) ? 46 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`-3 -3 ${n * E + 6} ${hoehe + 6}`} role="group" aria-label={`Mauer mit ${n} Steinen unten`} {...zeiger}>
        {reihen.map((reihe, r) => reihe.map((m, s) => {
          const x = s * E + r * 50, h = r ? HOCH : UNTEN, y = r ? (n - 1 - r) * HOCH : (n - 1) * HOCH, nr = ringe.findIndex((q) => q[0] === r && q[1] === s), fest = r === 0 && istFest(s);
          // geprüft wird bis zum ersten falschen Stein
          const da = nr >= 0 && t !== null && (bis < 0 || nr <= bis) && t * (bis < 0 ? ringe.length : bis + 1) * 1.05 >= nr + 0.6, blinkt = !!stellen?.some((q) => q[0] === s && q[1] === r);
          return (
            <g
              key={`${r}-${s}`} className={"stein" + (m ? " minus" : "") + (nr >= 0 ? " ring" : "") + (da ? (stimmt[nr] ? " gut" : " nein") : "") + (blinkt ? " blinkt" : "") + (r === 0 && !fest ? " kippt" : "")}
              {...(r === 0 && !fest ? feld(s) : { role: "img" })} aria-label={`Reihe ${r + 1}, Stein ${s + 1}: ${m ? "Minus" : "Plus"}${nr >= 0 ? `, soll ${ringe[nr][2] ? "Minus" : "Plus"} sein` : ""}${fest ? ", liegt fest" : ""}`}
            >
              <g key={zuletzt.anders.has(`${r}-${s}`) ? zuletzt.zug : 0} className={zuletzt.anders.has(`${r}-${s}`) && t === null ? "zuckt" : ""}>
                <rect x={x + 3} y={y + 3} width={E - 6} height={h - 6} rx={9} />
                <Zeichen x={x + 50 - (nr >= 0 ? 13 : 0)} y={y + h / 2} g={r ? 13 : 19} minus={!!m} />
              </g>
              {nr >= 0 && <g className="soll" aria-hidden="true"><circle cx={x + 77} cy={y + h / 2 + (r ? -9 : -20)} r={14} /><Zeichen x={x + 77} y={y + h / 2 + (r ? -9 : -20)} g={7.5} minus={!!ringe[nr][2]} /></g>}
              {da && <path className="marke" transform={`translate(${x + 77} ${y + h / 2 + 18})`} d={stimmt[nr] ? "M-8 0L-2 6L8 -7" : "M-6 -6L6 6M6 -6L-6 6"} />}
              {fest && <g className="riegel" aria-hidden="true"><rect x={x + 73} y={y + h - 24} width={19} height={14} rx={2.5} /><path d={`M${x + 77} ${y + h - 24}v-4a5.5 5.5 0 0 1 11 0v4`} /></g>}
            </g>
          );
        }))}
      </svg>
      {ringe.length > 0 && (spielt || imSpiel) && <p className="knb-legende">Der kleine Kreis zeigt das gesuchte Zeichen.</p>}
    </div>
  );
}
