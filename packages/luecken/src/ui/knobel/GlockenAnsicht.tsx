// Ansicht der Brettart „glocken“: Griffe auf Schienen ziehen, der Graph folgt über die ganze Breite. Die Glocken hängen an Seilen, eine getroffene läutet
// sofort. Läuft der Graph aus dem Bild, zeigt ein Pfeil am Rand seine Höhe. Nach „Prüfen“ läuft eine Perle von der Mitte zu beiden Glocken.
import { useId } from "react";
import { alsZahl, bruchText } from "../../content/knobel/bruch";
import { graphBei, griffName, hoeheBei, trefferVon, type GlockenBrett } from "../../content/knobel/art-glocken";
import { FUSS, MitFuss } from "./EbenenTeile";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { Spalte, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import { useGleiten } from "./gleiten";
import "./glocken.css";

const W = 366, DX = 35, LINKS = 32, OBEN = 40, S = 28.5, HOCH = 8, X = (x: number) => LINKS + x * DX, Y = (y: number) => OBEN + (HOCH - y) * S, BODEN = Y(0), RAND = Y(-0.95), H = RAND + 22;

export default function GlockenAnsicht({ brett, stand, onStand, stellen }: BrettProps<GlockenBrett>) {
  const { griffe, hoechstens } = brett, h = stand.hoehen, spielt = !!onStand, t = useAblauf(), kappe = useId(), nr = griffe.length;
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: h, fest: () => false, von: 0, bis: hoechstens, gib: (neu, mit) => onStand?.({ art: "glocken", hoehen: neu as number[] }, mit),
    spalte: (x) => { const u = (x - LINKS) / DX; return griffe.reduce((n, g, i) => (Math.abs(g - u) < Math.abs(griffe[n] - u) ? i : n), 0); }, hoehe: (y) => (BODEN - y) / S,
    name: (i) => `Griff ${griffName(i)}`, anfang: "Zieh die Griffe hoch oder runter.",
  });
  // der Graph gleitet zur neuen Höhe, gerechnet wird mit den gerasteten
  const weich = useGleiten(h, 0.16), f = (x: number) => graphBei(griffe, weich, x), treffer = trefferVon(brett, h);
  const kurve = Array.from({ length: 121 }, (_, i) => { const x = -0.6 + (i * 10.2) / 120; return `${X(x).toFixed(1)},${Math.max(-900, Math.min(1500, Y(f(x)))).toFixed(1)}`; }).join("L");
  const mitte = griffe[Math.floor((nr - 1) / 2)], laeuft = t !== null && t < 1, q = t === null ? 0 : teil(t, 0.05, 0.72);
  return (
    <MitFuss
      klasse="knb-glocken" spielt={spielt} mehr={leiste}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Graph durch ${h.map((y, i) => `Griff ${griffName(i)} bei x = ${griffe[i]} auf Höhe ${y}`).join(", ")}. ${brett.glocken.map(([x, y], i) => `Glocke bei x = ${x} auf Höhe ${y}${treffer[i] ? ", getroffen" : ""}`).join(", ")}.`}>
            <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <clipPath id={kappe}><rect x={2} y={8} width={W - 4} height={RAND - 6} rx={6} /></clipPath>
            <g className="gitter">{Array.from({ length: 10 }, (_, x) => <path key={x} d={`M${X(x)},${Y(8)}V${BODEN}`} />)}{Array.from({ length: HOCH + 1 }, (_, y) => <path key={`h${y}`} d={`M${X(0)},${Y(y)}H${X(9)}`} />)}</g>
            <path className="achse" d={`M${X(0) - 6},${BODEN}H${X(9) + 8}`} />
            <g className="zahlen" aria-hidden="true">{Array.from({ length: HOCH + 1 }, (_, y) => <text key={y} x={12} y={Y(y)}>{y}</text>)}{Array.from({ length: 10 }, (_, x) => <text key={`x${x}`} x={X(x)} y={H - 12}>{x}</text>)}</g>
            {wahl !== null && <Spalte x={X(griffe[wahl])} breite={DX + 6} blatt={W} y={OBEN - 12} hoch={BODEN - OBEN + 24} />}
            {griffe.map((g) => <g key={g} className="gleis"><path d={`M${X(g)},${Y(hoechstens)}V${BODEN}`} /><path className="rast" d={Array.from({ length: hoechstens + 1 }, (_, y) => `M${X(g) - 4},${Y(y)}h8`).join("")} /></g>)}
            {brett.glocken.map(([x, y]) => <path key={x} className="seil" d={`M${X(x)},4V${Y(y) - 13}`} />)}
            <g clipPath={`url(#${kappe})`}><path className="graph" d={`M${kurve}`} /></g>
            {brett.glocken.map(([x, y], i) => {
              const ist = hoeheBei(griffe, h, x), hoehe = alsZahl(ist), drin = hoehe >= -0.95 && hoehe <= HOCH + 0.95, oben = hoehe > y, zeig = t !== null && !treffer[i] && q === 1;
              const rand = oben ? 24 : RAND - 10, seite = i ? -1 : 1;
              return (
                <g key={x}>
                  {zeig && <path className="luecke" d={`M${X(x)},${Y(y)}V${drin ? Y(hoehe) : rand}`} />}
                  <g className={"glocke" + (treffer[i] ? " laeutet" : "") + (stellen?.[0]?.[0] === i ? " gemeint" : "")} transform={`translate(${X(x)} ${Y(y)})`}>
                    {treffer[i] && <path className="klang" d={`${x ? "M-19,-8a14,14 0 0 0 0,16M-25,-11a20,20 0 0 0 0,22" : ""}${x < 9 ? "M19,-8a14,14 0 0 1 0,16M25,-11a20,20 0 0 1 0,22" : ""}`} />}
                    <g className="koerper"><circle className="kloeppel" cy={11} r={3.4} /><path d="M-12.5,9C-8.5,5 -9.5,-2 -7,-7.5C-5.4,-11.4 5.4,-11.4 7,-7.5C9.5,-2 8.5,5 12.5,9Z" /><path className="oese" d="M-3,-10.6a3,3 0 0 1 6,0" /><circle className="ziel" r={2.6} /></g>
                  </g>
                  {drin ? !treffer[i] && <circle className="stelle" cx={X(x)} cy={Y(f(x))} r={4.4} /> : (
                    <g className="draussen"><path d={oben ? `M${X(x)},${rand - 16}l7,10h-14z` : `M${X(x)},${rand + 6}l7,-10h-14z`} /><rect x={X(x) + (i ? -58 : 10)} y={rand - 17} width={48} height={24} rx={7} /><SvgTerm text={bruchText(ist)} x={X(x) + seite * 34} y={rand - 5} g={/\//.test(bruchText(ist)) ? 10.5 : 14} /></g>
                  )}
                </g>
              );
            })}
            {laeuft && brett.glocken.map(([x]) => { const p = mitte + (x - mitte) * q; return <circle key={x} className="perle" cx={X(p)} cy={Math.max(10, Math.min(RAND, Y(f(p))))} r={5.5} />; })}
            {h.map((_, i) => <g key={i} className={"griffknopf" + (wahl === i ? " gewaehlt" : "")}><circle cx={X(griffe[i])} cy={Y(weich[i])} r={12} /><text x={X(griffe[i])} y={Y(weich[i]) + 0.5}>{griffName(i)}</text></g>)}
          </svg>
        </div>
      }
    />
  );
}
