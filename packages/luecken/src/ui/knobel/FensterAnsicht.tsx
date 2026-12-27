// Buntes Fenster: Scheibe antippen färbt sie ganz. Nach „Prüfen“ scheint Licht von hinten hindurch, die Meldung zeigt die gemeinsame Kante.
import { useId, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import { GLAS, glasAnteil, scheibenOrt, type FensterBrett } from "../../content/knobel/art-fenster";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./fenster.css";

const RAHMEN = 0.34, FUGE = 0.07;

export default function FensterAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<FensterBrett>) {
  const t = useAblauf(), id = `knf${useId().replace(/\W/g, "")}`, spielt = !!onStand, licht = t === null ? 0 : teil(t, 0.05, 0.8);
  const b = brett.breite + 2 * RAHMEN, h = brett.hoehe + 2 * RAHMEN + 0.3;
  const wechsle = (i: number) => onStand?.({ art: "fenster", farben: stand.farben.map((f, j) => (j === i ? (f + 1) % (brett.farben + 1) : f)) });
  const taste = (e: KeyboardEvent, i: number) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); wechsle(i); };
  return (
    <div className="knb knb-fenster" style={masse(b, h, spielt || imSpiel ? 46 : 0)}>
      <svg className="knb-svg" viewBox={`${-RAHMEN} ${-RAHMEN} ${b} ${h}`} role="group" aria-label={`Fenster aus ${brett.scheiben.length} Scheiben`}>
        <defs>
          <pattern id={`${id}r`} width={0.42} height={0.42} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={0.12} height={0.42} fill="#fff" fillOpacity={0.24} /></pattern>
          <pattern id={`${id}b`} width={0.5} height={0.5} patternUnits="userSpaceOnUse"><circle cx={0.25} cy={0.25} r={0.085} fill="#fff" fillOpacity={0.42} /></pattern>
          <radialGradient id={`${id}l`} cx="50%" cy="38%" r="75%"><stop offset="0" stopColor="#fff6cf" stopOpacity={0.62} /><stop offset="1" stopColor="#ffe9a0" stopOpacity={0.12} /></radialGradient>
          {/* farbiges Glas leuchtet vom oberen Rand her, damit die weiße Zahl in der Mitte lesbar bleibt */}
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6cf" stopOpacity={0.5} /><stop offset=".2" stopColor="#ffe9a0" stopOpacity={0.16} /><stop offset="1" stopColor="#ffe9a0" stopOpacity={0.1} /></linearGradient>
        </defs>
        <rect className="rahmen" x={-RAHMEN} y={-RAHMEN} width={b} height={brett.hoehe + 2 * RAHMEN} rx={0.18} />
        <rect className="sims" x={-RAHMEN} y={brett.hoehe + RAHMEN - 0.02} width={b} height={0.3} rx={0.1} />
        {brett.scheiben.map((s, i) => {
          const [x, y, br, ho] = s, f = stand.farben[i], anteil = glasAnteil(brett, [s]);
          const feld = { x: x + FUGE, y: y + FUGE, width: br - 2 * FUGE, height: ho - 2 * FUGE, rx: 0.08 };
          return (
            <g
              key={i} className={`scheibe f${f}`} data-scheibe={i}
              {...(spielt ? { role: "button", tabIndex: 0, onClick: () => wechsle(i), onKeyDown: (e: KeyboardEvent) => taste(e, i) } : { role: "img" })}
              aria-label={`Scheibe ${anteil} ${scheibenOrt(brett, s)}, ${GLAS[f].toLowerCase()}`}
            >
              <rect className="glas" {...feld} />
              {f > 0 && <rect {...feld} fill={`url(#${id}${f === 1 ? "r" : "b"})`} />}
              <path className="glanz" d={`M${x + 0.24} ${y + Math.min(ho * 0.55, 1.5)}V${y + 0.24}H${x + Math.min(br * 0.55, 1.5)}`} />
              {licht > 0 && <rect className="licht" {...feld} fill={`url(#${id}${f ? "f" : "l"})`} opacity={licht} />}
              <SvgTerm text={anteil} x={x + br / 2} y={y + ho / 2} g={Math.min(0.86, br * 0.34, ho * 0.34)} klasse="anteil" />
            </g>
          );
        })}
        {stellen?.map(([x1, y1, x2, y2], i) => <g key={i} className="kante"><line x1={x1} y1={y1} x2={x2} y2={y2} /><line className="kern" x1={x1} y1={y1} x2={x2} y2={y2} /></g>)}
      </svg>
      {(spielt || imSpiel) && (
        <p className={"knb-legende" + (spielt ? "" : " aus")}>
          <span>Tippen:</span>
          {(brett.farben === 1 ? [1, 0] : [1, 2, 0]).map((f, i) => <span key={f}>{i > 0 && <ArrowRight size={16} aria-hidden="true" />}<i className={`tupfer f${f}`} aria-hidden="true" />{GLAS[f]}</span>)}
        </p>
      )}
    </div>
  );
}
