// Die Seeszene der Algenblüte: Algenteppich nach Menge, Fische, Filterboot, Sperre am Zufluss, Sonnensegel.
import type { AlgenRunde, Massnahme, Plan } from "../algenbluete";
import { WOCHEN } from "../algenbluete";
import { zahl } from "./runden";

const FLECKEN: [number, number, number][] = [
  [200, 122, 1], [120, 140, .9], [282, 136, 1], [160, 100, .8], [245, 101, .9], [75, 112, .7], [330, 110, .7], [198, 157, .9],
  [110, 94, .6], [292, 88, .6], [55, 143, .8], [342, 150, .8], [150, 130, 1], [255, 160, .8], [138, 166, .8], [215, 82, .5],
  [95, 160, .7], [310, 164, .7], [178, 72, .5], [250, 70, .5], [40, 118, .5], [362, 128, .5], [128, 76, .5], [300, 68, .5],
];
const FISCHE: [number, number, string][] = [[95, 128, "#ff8a3d"], [250, 148, "#ffd23f"], [300, 108, "#ff6f91"], [165, 150, "#ff8a3d"], [205, 100, "#ffd23f"]];

/** woche: 0 = Start, sonst Stand nach dieser Woche */
export function See({ runde, plan, werte, woche }: { runde: AlgenRunde; plan: Plan; werte: number[]; woche: number }) {
  const menge = werte[woche] ?? runde.start;
  // Fläche: an der Schwelle ist gut ein Drittel des Sees grün, beim Dreifachen alles
  const anteil = Math.min(1, menge / (runde.schwelle * 3));
  const flecken = Math.round(anteil * FLECKEN.length * 0.85 + Math.min(1, menge / runde.schwelle) * 3);
  const radius = 14 + 30 * Math.sqrt(anteil);
  const fische = menge <= runde.schwelle * 0.6 ? 5 : menge <= runde.schwelle ? 4 : menge <= runde.schwelle * 2 ? 2 : 0;
  const bis = (m: Massnahme) => plan.slice(0, woche).includes(m);
  const filtert = woche > 0 && plan[woche - 1] === "filter";
  return (
    <svg viewBox="0 0 400 220" className="algen-see" role="img" aria-label={`See nach Woche ${woche}: etwa ${zahl(Math.round(menge))} Algen`}>
      <rect width={400} height={220} rx={14} className="ufer" />
      <path d="M22 118 C20 66 90 46 170 54 C235 30 372 52 382 108 C396 166 320 202 220 192 C120 206 26 180 22 118Z" className={"wasser" + (menge > runde.schwelle * 2 ? " trueb" : "")} />
      <clipPath id="algen-wasser"><path d="M22 118 C20 66 90 46 170 54 C235 30 372 52 382 108 C396 166 320 202 220 192 C120 206 26 180 22 118Z" /></clipPath>
      <g clipPath="url(#algen-wasser)">
        {FLECKEN.map(([x, y, g], i) => (
          <circle key={i} cx={x} cy={y} r={i < flecken ? radius * g : 0} className={"fleck" + (i % 3 === 0 ? " hell" : "")} />
        ))}
        {FISCHE.map(([x, y, f], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className={"fisch" + (i < fische ? "" : " weg")} style={{ animationDelay: `${-i * 1.3}s` }}>
              <ellipse rx={11} ry={6} fill={f} /><path d="M-9 0 L-18 -6 L-18 6 Z" fill={f} /><circle cx={5} cy={-1.5} r={1.6} fill="#123" />
            </g>
          </g>
        ))}
        {filtert && (
          <g key={"f" + woche} className="boot"><path d="M0 120 h46 l-8 13 h-30 z" className="rumpf" /><rect x={14} y={106} width={16} height={14} className="deck" /><path d="M2 133 l-10 8 h22 z" className="netz" /></g>
        )}
      </g>
      <path d="M0 62 q34 4 52 30 l-10 8 q-14 -20 -42 -24z" className="zufluss" />
      {bis("sperre") && (
        <g className="sperre">{[0, 1, 2, 3].map((i) => <rect key={i} x={40 + i * 7} y={76 + i * 8} width={11} height={11} rx={2} />)}</g>
      )}
      {bis("segel") && (
        <g className="segel"><line x1={244} y1={20} x2={244} y2={90} /><line x1={368} y1={24} x2={368} y2={92} /><path d="M244 22 Q306 48 368 26 L356 66 Q306 82 256 62 Z" /></g>
      )}
      <g transform="translate(36 30)"><g className="sonne"><circle r={13} />{Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={-17} x2={0} y2={-23} transform={`rotate(${i * 45})`} />)}</g></g>
      <g className="schild">
        <rect x={112} y={8} width={120} height={30} rx={8} />
        <text x={172} y={28} textAnchor="middle">{woche === 0 ? "Start" : `Woche ${woche} / ${WOCHEN}`}</text>
      </g>
      <g className={"pegel" + (menge > runde.schwelle ? " hoch" : "")}>
        <rect x={136} y={192} width={128} height={24} rx={8} />
        <text x={200} y={209} textAnchor="middle">{menge > 99999 ? "über 99 999" : zahl(Math.round(menge))} Algen</text>
      </g>
    </svg>
  );
}
