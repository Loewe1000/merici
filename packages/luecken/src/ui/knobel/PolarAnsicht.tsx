// Polarkarte: Wer hier einen Bären führt, drückt nur Schritte zusammen. Erst nach „Prüfen“ laufen die Bären los; ihre Spur bleibt liegen, damit man sieht,
// wie weit ein gleich langer Schritt innen und außen herumführt.
import type { Pol, PolarBrett, PolarStand } from "../../content/knobel/art-polar";
import { fischBei, POLAR_SCHRITTE, polarLauf } from "../../content/knobel/art-polar";
import { teil, useAblauf, useLage } from "./lage";
import { Steckreihe, useReihen } from "./Steckreihe";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./polar.css";

/** Abstand der Kreise in der Zeichnung */
const R = 36;
const xy = ([k, g]: readonly [number, number]): [number, number] => [k * R * Math.cos((g * Math.PI) / 180), -k * R * Math.sin((g * Math.PI) / 180)];
const p2 = (x: number) => Math.round(x * 100) / 100;
/** Weg über die Orte hinweg, Bögen fein geteilt; bis = so viele Schritte, auch angebrochen */
function spur(lauf: readonly Pol[], bis: number): { d: string; ort: Pol } {
  let ort = lauf[0], d = `M${xy(ort).map(p2)}`;
  for (let i = 1; i < lauf.length && i - 1 < bis; i++) {
    const f = Math.min(1, bis - i + 1), [k0, g0] = lauf[i - 1], [k1, g1] = lauf[i], n = k0 === k1 ? Math.max(1, Math.ceil((Math.abs(g1 - g0) * f) / 5)) : 1;
    for (let j = 1; j <= n; j++) { ort = [k0 + (k1 - k0) * f * (j / n), g0 + (g1 - g0) * f * (j / n)]; d += `L${xy(ort).map(p2)}`; }
  }
  return { d, ort };
}
/** Eisscholle mit unruhigem Rand */
const SCHOLLE = `M${Array.from({ length: 72 }, (_, i) => { const a = (i * 5 * Math.PI) / 180, r = 157 + 3 * Math.sin(7 * a) + 2 * Math.sin(16 * a + 1); return `${p2(r * Math.cos(a))},${p2(r * Math.sin(a))}`; }).join("L")}Z`;
const SPEICHEN = Array.from({ length: 12 }, (_, i) => i * 30);

/** Zeichen für die vier Schritte: der Punkt ist der Pol */
export const Schrittbild = ({ s }: { s: number }) => (
  <svg viewBox="0 0 24 24" className="plr-zeichen" aria-hidden="true">
    {s === 0 ? <><circle cx="5" cy="12" r="2.6" /><path d="M21 12H11.5M15 8l-4 4 4 4" /></> : s === 1 ? <><circle cx="4" cy="12" r="2.6" /><path d="M9.5 12H20M16 8l4 4-4 4" /></>
      : <g transform={s === 2 ? undefined : "matrix(-1 0 0 1 24 0)"}><circle cx="12" cy="12.6" r="2.6" /><path d="M19.4 16.4A8.4 8.4 0 1 0 5 16.9M4.2 11.8 4.6 17.4 10 16.4" /></g>}
  </svg>
);
const Baer = ({ schal, nass }: { schal: boolean; nass: boolean }) => (
  <g className="plr-baer">
    {nass && <path className="plr-welle" d="M-24,13q6,-6 12,0t12,0t12,0t12,0M-17,20q5,-5 10,0t10,0t10,0" />}
    <circle cx="-9" cy="-9.5" r="4.6" /><circle cx="9" cy="-9.5" r="4.6" />
    <ellipse rx="13.4" ry="12.2" />
    <ellipse className="plr-maul" cy="4.6" rx="6" ry="4.6" />
    <path className="plr-dunkel" d="M-2.8,2.1h5.6l-2.8,3.2zM-5.2,-2.6m-1.6,0a1.6,1.6 0 1 0 3.2,0a1.6,1.6 0 1 0 -3.2,0M5.2,-2.6m-1.6,0a1.6,1.6 0 1 0 3.2,0a1.6,1.6 0 1 0 -3.2,0" />
    {schal && <path className="plr-schal" d="M-11.6,8.2Q0,16.4 11.6,8.2L12,13Q8,16 4.6,17.2L6.8,24.4H.4L-1.4,18.2Q-7.6,17.2 -12,13Z" />}
  </g>
);
const Fisch = ({ schal }: { schal: boolean }) => (
  <g className="plr-fisch"><path d="M-13,0C-8,-8.6 3,-8.6 8,-1.2L14.6,-6.4V6.4L8,1.2C3,8.6 -8,8.6 -13,0Z" /><circle className="plr-dunkel" cx="-7.4" cy="-1.6" r="1.5" />{schal && <path className="plr-schal" d="M-3.4,-6.8H1.4V6.8H-3.4Z" />}</g>
);

export default function PolarAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<PolarBrett>) {
  const spielt = !!onStand, t = useAblauf(), { geprueft, alt } = useLage(), n = stand.schritte.length, zwei = brett.baeren.length > 1;
  const steck = useReihen({ spielt, reihen: [stand.schritte], hoechstens: [brett.hoechstens], setze: ([schritte]) => onStand?.({ art: "polar", schritte }) });
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    if (/^[1-4]$/.test(taste)) { steck.druecke(Number(taste) - 1); return true; }
    return false;
  });
  const laeufe = brett.baeren.map((_, i) => polarLauf(brett, stand.schritte, i)), roh = t === null ? 0 : Math.min(1, t / 0.94) * n, schritt = Math.min(n, Math.floor(roh)), bis = schritt + teil(roh - schritt, 0, 1);
  const alteSpur = t === null && alt && geprueft?.art === "polar" ? (geprueft as PolarStand).schritte : null, geholt = fischBei(brett, laeufe[0]);
  const orte = laeufe.map((l) => spur(l, bis)), amZiel = (i: number) => t === 1 && laeufe[i].length === n + 1 && Math.hypot(xy(orte[i].ort)[0] - xy(brett.baeren[i].ziel)[0], xy(orte[i].ort)[1] - xy(brett.baeren[i].ziel)[1]) < 1;
  // stehen beide Bären am selben Ort, rücken sie ein Stück auseinander
  const eng = zwei && Math.hypot(xy(orte[0].ort)[0] - xy(orte[1].ort)[0], xy(orte[0].ort)[1] - xy(orte[1].ort)[1]) < 20;
  const fischOrt = brett.fisch && (t !== null && geholt !== null && bis >= geholt ? null : xy(brett.fisch));
  const wort = `Karte rund um den Pol mit vier Kreisen. ${brett.baeren.map((b, i) => `${zwei ? `Bär ${i ? "ohne" : "mit"} Schal` : "Eisbär"} auf dem ${b.start[0]}0-m-Kreis bei ${b.start[1]} Grad, ${brett.fisch ? "Höhle" : "Fisch"} auf dem ${b.ziel[0]}0-m-Kreis bei ${b.ziel[1]} Grad`).join(". ")}${brett.fisch ? `. Fisch auf dem ${brett.fisch[0]}0-m-Kreis bei ${brett.fisch[1]} Grad` : ""}.`;
  return (
    <div className="knb knb-polar">
      <div className="plr-karte">
        <svg viewBox="-194 -194 388 388" role="img" aria-label={wort}>
          <rect className="plr-meer" x="-194" y="-194" width="388" height="388" rx="14" />
          <path className="plr-eis" d={SCHOLLE} />
          {SPEICHEN.map((g) => { const [x, y] = xy([1, g]), [u, v] = xy([157 / R, g]), [a, b] = xy([175 / R, g]); return <g key={g}><path className="plr-speiche" d={`M${p2(x * 0.45)},${p2(y * 0.45)}L${p2(u)},${p2(v)}`} /><text className="plr-grad" x={p2(a)} y={p2(b)}>{g}°</text></g>; })}
          {[1, 2, 3, 4].map((k) => <circle key={k} className="plr-kreis" r={k * R} />)}
          <circle className="plr-loch" r="13" />
          {[1, 2, 3, 4].map((k) => { const [x, y] = xy([k, 45]); return <text key={k} className="plr-meter" x={p2(x)} y={p2(y)}>{k}0 m</text>; })}
          {alteSpur && brett.baeren.map((_, i) => <path key={i} className={`plr-spur alt b${i}`} d={spur(polarLauf(brett, alteSpur, i), 99).d} />)}
          {t !== null && orte.map((o, i) => <path key={i} className={`plr-spur b${i}`} d={o.d} />)}
          {brett.fisch && <g transform={`translate(${xy(brett.baeren[0].ziel).map(p2)})`} className="plr-hoehle"><path d="M-19,13C-20,-8 -10,-17 0,-17S20,-8 19,13Z" /><path className="plr-dunkel" d="M-9.5,13C-10,1 -5,-5 0,-5S10,1 9.5,13Z" /></g>}
          {brett.fisch ? fischOrt && <g transform={`translate(${fischOrt.map(p2)})`}><Fisch schal={false} /></g>
            : brett.baeren.map((b, i) => !amZiel(i) && <g key={i} transform={`translate(${xy(b.ziel).map(p2)})`}><Fisch schal={zwei && i === 0} /></g>)}
          {orte.map((o, i) => { const [x, y] = xy(o.ort), nass = o.ort[0] < 0.6 || o.ort[0] > 4.6, beute = brett.fisch ? t !== null && geholt !== null && bis >= geholt : amZiel(i); return <g key={i} transform={`translate(${p2(x + (eng ? (i ? 13 : -13) : 0))},${p2(y)})`}><Baer schal={zwei && i === 0} nass={nass} />{beute && <g transform="translate(0 11) scale(.72)"><Fisch schal={zwei && i === 0} /></g>}</g>; })}
        </svg>
      </div>
      <Steckreihe steck={steck} reihe={stand.schritte} spielt={spielt} inhalt={(s) => <Schrittbild s={s} />} name={(s) => POLAR_SCHRITTE[s]} klasse={(_, i) => (t !== null && t < 1 && i === schritt ? "jetzt" : "")} />
      {(imSpiel || spielt) && (
        <div className={"plr-knoepfe" + (spielt ? "" : " aus")} role="group" aria-label="Schritte">
          {POLAR_SCHRITTE.map((name, s) => <button key={s} type="button" className="knb-karte plr-knopf" data-keep-enter disabled={!spielt || steck.voll} onClick={() => steck.druecke(s)}><Schrittbild s={s} /><span>{name}</span></button>)}
        </div>
      )}
    </div>
  );
}
