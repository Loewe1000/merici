// Ansicht der Brettart „bruecken“: Karte mit zwei Ufern und sechs Inseln, Antippen baut eine Holzbrücke oder nimmt sie weg. Nach „Prüfen“ kommt der
// Sturm: erst drei Nächte einzeln, dann alle. Ein Lämpchen antippen zeigt, welche Brücken in dieser Nacht halten und wie man hinüberkommt.
import { useMemo, useState } from "react";
import { erreicht, haltenIn, naechte, PLAETZE, zwischen, type BrueckenBrett } from "../../content/knobel/art-bruecken";
import { fallLauf, Lampenfeld } from "./Lampenfeld";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./bruecken.css";

const B = 366, KARTE = 242, K = 61;
const ORTE: [number, number][] = [[15, 0], [124, 36], [242, 36], [124, 121], [242, 121], [124, 206], [242, 206], [351, 0]], IB = 27, IH = 21;
/** Brücke als [x1, y1, x2, y2] zwischen den Rändern der Inseln und Ufer */
const strecke = (p: number): [number, number, number, number] => {
  const [a, b] = PLAETZE[p], [ax, ay] = ORTE[a], [bx, by] = ORTE[b];
  if (a === 0) return [30, by, bx - IB + 4, by];
  if (b === 7) return [ax + IB - 4, ay, 336, ay];
  return ay === by ? [ax + IB - 4, ay, bx - IB + 4, by] : [ax, ay + IH - 3, bx, by - IH + 3];
};
export const lampenReihen = (n: number): { je: number; hoehe: number } => (n <= 8 ? { je: 8, hoehe: 52 } : n <= 16 ? { je: 8, hoehe: 84 } : { je: 8, hoehe: 132 });

/** Brücke waagerecht um (0|0), Länge l; bruch = 0 ganz bis 1 weggebrochen */
function Bruecke({ art, l, bruch = 0 }: { art: "holz" | "stein" | "frei"; l: number; bruch?: number }) {
  if (art === "frei") return <rect className="platz" x={-l / 2 + 7} y={-8} width={l - 14} height={16} rx={4} strokeWidth={2} strokeDasharray="6 5" />;
  if (art === "stein") return <g className="stein"><rect x={-l / 2} y={-9} width={l} height={18} rx={3} strokeWidth={1.8} /><path strokeWidth={1.3} d={`M${-l / 2} 0H${l / 2}${Array.from({ length: 4 }, (_, i) => { const x = -l / 2 + ((i + 0.6) * l) / 4; return `M${x} -9V0M${x + l / 9} 0V9`; }).join("")}`} /></g>;
  const n = 6, b = l / n;
  return (
    <g className="holzbruecke">
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${(s * l) / 2} 0) rotate(${s * -bruch * 24})`}>
          {[0, 1, 2].slice(0, bruch > 0.5 ? 2 : 3).map((i) => <rect key={i} className="brett" x={s > 0 ? -(i + 1) * b + 0.8 : i * b + 0.8} y={-9} width={b - 1.6} height={18} rx={1.5} strokeWidth={1.2} transform={bruch && i === 1 ? `rotate(${s * bruch * 14})` : undefined} />)}
          <path className="seil" strokeWidth={2.4} d={`M0 -9.5H${(-s * l) / 2 * (1 - 0.45 * bruch)}M0 9.5H${(-s * l) / 2 * (1 - 0.45 * bruch)}`} />
        </g>
      ))}
    </g>
  );
}

export default function BrueckenAnsicht({ brett, stand, onStand }: BrettProps<BrueckenBrett>) {
  const t = useAblauf(), spielt = !!onStand, holz = useMemo(() => [...stand.holz].sort((a, b) => a - b), [stand]), stelle = holz.join();
  // Zahl der Lämpchen steht vor dem Prüfen fest: so viele Nächte hat die verlangte Zahl Holzbrücken
  const gut = useMemo(() => naechte(brett, holz), [brett, holz]), alle = 2 ** brett.holz, { je, hoehe } = lampenReihen(alle), passt = gut.length === alle;
  const [wahl, setWahl] = useState<{ nr: number; zu: string } | null>(null), lesbar = t !== null && t >= 1 && passt, lauf = fallLauf(passt ? t : null, alle, 3), nacht = lesbar ? (wahl?.zu === stelle ? wahl.nr : null) : lauf.fall === null ? null : [1, 2, alle - 2][lauf.fall];
  // einzeln gezeigt werden drei Nächte aus der Liste; ihre Lämpchen gehen dabei an
  const einzeln = !lesbar && lauf.fall !== null, sturm = t !== null && t < 1 && passt;
  const wo = (x: number, y: number) => { let beste: number | null = null, nah = 27; PLAETZE.forEach((_, p) => { const [a, b, c, d] = strecke(p), lx = Math.max(Math.min(a, c), Math.min(Math.max(a, c), x)), ly = Math.max(Math.min(b, d), Math.min(Math.max(b, d), y)), weit = Math.hypot(x - lx, y - ly); if (weit < nah && !brett.stein.includes(p)) { nah = weit; beste = p; } }); return beste; };
  const { svg, zeiger, feld } = useZellen({ spalten: 13, zeilen: 1, spielt, wo, erstes: PLAETZE.findIndex((_, p) => !brett.stein.includes(p)), beginn: (p) => { onStand?.({ art: "bruecken", holz: stand.holz.includes(p) ? stand.holz.filter((q) => q !== p) : [...stand.holz, p] }); return false; } });
  const heil = nacht === null ? holz : haltenIn(holz, nacht), da = nacht === null ? null : erreicht([...brett.stein, ...heil]), drueben = da?.has(7);
  const hin = !da ? 0 : einzeln ? Math.min(1, Math.max(0, (lauf.weit - 0.35) / 0.35)) : 1;
  const satz = !lesbar ? (sturm ? "Sturm in der Nacht …" : holz.length ? `${alle} mögliche Nächte, alle gleich wahrscheinlich.` : "Tippe auf einen freien Platz.") : nacht === null ? "Tippe ein Lämpchen an, es zeigt seine Nacht." : heil.length === holz.length ? "In dieser Nacht halten alle Holzbrücken." : `In dieser Nacht ${holz.length - heil.length === 1 ? "bricht 1 Brücke" : `brechen ${holz.length - heil.length} Brücken`}. Du kommst ${drueben ? "" : "nicht "}hinüber.`;
  const gezeigt = [1, 2, alle - 2].slice(0, lauf.fall === null ? 0 : lauf.fall + (lauf.weit > 0.7 ? 1 : 0));
  return (
    <div className="knb knb-bruecken" style={masse(B / K, (KARTE + hoehe + 8) / K, 30)}>
      <svg ref={svg} className="knb-svg karte" viewBox={`0 0 ${B} ${KARTE}`} style={{ height: `calc(var(--u) * ${KARTE / K})` }} role="group" aria-label="Karte mit zwei Ufern und sechs Inseln" {...zeiger}>
        <rect className={"wasser" + (nacht !== null || sturm ? " nacht" : "")} x={0} y={0} width={B} height={KARTE} rx={12} />
        <path className="welle" strokeWidth={2} d="M52 78q7 -6 14 0t14 0M170 80q7 -6 14 0t14 0M290 164q7 -6 14 0t14 0M172 165q7 -6 14 0t14 0M50 166q7 -6 14 0t14 0M292 78q7 -6 14 0t14 0" />
        <path className={"land" + (da ? " da" : "")} strokeWidth={2} d={`M1 12Q1 1 12 1H26Q34 30 29 60T32 122T28 184T31 ${KARTE - 1}H12Q1 ${KARTE - 1} 1 ${KARTE - 12}Z`} />
        <path className={"land" + (drueben && hin >= 1 ? " da" : "")} strokeWidth={2} d={`M${B - 1} 12Q${B - 1} 1 ${B - 12} 1H${B - 27}Q${B - 33} 30 ${B - 28} 60T${B - 32} 122T${B - 28} 184T${B - 32} ${KARTE - 1}H${B - 12}Q${B - 1} ${KARTE - 1} ${B - 1} ${KARTE - 12}Z`} />
        {PLAETZE.map((_, p) => {
          const [x1, y1, x2, y2] = strecke(p), senkrecht = x1 === x2, l = senkrecht ? y2 - y1 : x2 - x1, stein = brett.stein.includes(p), steht = holz.includes(p), hebt = !stein && steht && nacht !== null && !heil.includes(p), bruch = hebt ? (einzeln ? Math.min(1, lauf.weit / 0.3) : 1) : 0, gang = !!da && (stein || heil.includes(p)) && da.has(PLAETZE[p][0]) && hin > 0;
          return (
            <g key={p} {...(stein ? { role: "img" } : feld(p))} className={"stelle" + (gang ? " gang" : "") + (hebt ? " kaputt" : "")} transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${senkrecht ? 90 : 0})`} aria-label={`${stein ? "Steinbrücke" : steht ? "Holzbrücke" : "Freier Platz"} ${zwischen(p)}${hebt ? ", gebrochen" : ""}`}>
              {!stein && <rect className="griff" x={-l / 2} y={-22} width={l} height={44} rx={10} />}
              <Bruecke art={stein ? "stein" : steht ? "holz" : "frei"} l={l} bruch={bruch} />
              {gang && <line className="weg" x1={-l / 2 - 6} x2={l / 2 + 6} y1={0} y2={0} strokeWidth={5} strokeDasharray="1 10" style={{ opacity: hin }} />}
            </g>
          );
        })}
        {ORTE.slice(1, 7).map(([x, y], i) => (
          <g key={i} className={"insel" + (da?.has(i + 1) && hin > 0.5 ? " da" : "")} transform={`translate(${x} ${y})`}>
            <path className="sand" strokeWidth={1.8} d={i % 2 ? "M-27 2Q-28 -17 -8 -20Q18 -24 26 -8Q30 14 10 20Q-24 24 -27 2Z" : "M-26 -5Q-20 -22 4 -21Q27 -19 27 -1Q27 19 2 21Q-28 21 -26 -5Z"} />
            <path className="gras" d={i % 2 ? "M-20 1Q-20 -13 -6 -14Q13 -17 19 -6Q22 10 7 14Q-17 16 -20 1Z" : "M-19 -3Q-14 -16 3 -15Q20 -13 20 0Q19 13 2 14Q-20 14 -19 -3Z"} />
            <text fontSize={19} strokeWidth={4}>{"ABCDEF"[i]}</text>
          </g>
        ))}
        {sturm && <g className="regen" aria-hidden="true" transform={`translate(0 ${((t! * 2400) % 60) - 60})`} strokeWidth={1.6}>{Array.from({ length: 48 }, (_, i) => { const x = (i * 83) % (B + 40), y = (i * 137) % (KARTE + 60); return <path key={i} d={`M${x} ${y}l-6 17`} />; })}</g>}
      </svg>
      <div className="knb-abstand" />
      <Lampenfeld
        lampen={Array.from({ length: alle }, (_, n) => ({ art: passt && gut[n] ? "gut" : "aus", ...(passt && gut[n] ? { zeichen: "haken" } : {}), name: `Nacht ${n + 1}, ${passt && gut[n] ? "hinüber" : "nicht hinüber"}` }))}
        je={je} breite={B} hoehe={hoehe} einheit={`var(--u) / ${K}`} lauf={lesbar || (t !== null && t >= 1 && passt) ? alle : einzeln ? 0 : lauf.lauf} lesbar={lesbar} gewaehlt={lesbar ? nacht : einzeln && gezeigt.length > lauf.fall! ? nacht : null} onWahl={(nr) => setWahl({ nr, zu: stelle })} name={`${alle} Nächte als Lämpchen`}
      />
      <p className="knb-lampensatz" aria-live="polite">{satz}</p>
    </div>
  );
}
