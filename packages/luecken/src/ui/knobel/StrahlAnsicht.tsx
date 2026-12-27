// Ansicht der Brettart „strahl“: Spiegel antippen dreht ihn um 22,5°, Ziehen im Kreis dreht ihn frei. Vor dem Prüfen ist nur das Licht bis zum ersten
// Spiegel zu sehen. Nach „Prüfen“ läuft der Strahl los; der letzte bleibt blass liegen, solange man weiterdreht.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Punkt } from "../../content/knobel";
import { erstesStueck, leuchte, type StrahlBrett, type StrahlStand } from "../../content/knobel/art-strahl";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./strahl.css";

const pfad = (weg: readonly Punkt[]) => weg.map(([x, y], i) => `${i ? "L" : "M"}${x} ${-y}`).join("");
const laenge = (weg: readonly Punkt[]) => weg.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - weg[i][0], p[1] - weg[i][1]), 0);

export default function StrahlAnsicht({ brett, stand, onStand }: BrettProps<StrahlBrett>) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), t = useAblauf(), { ablauf, geprueft } = useLage(), spielt = !!onStand, { spalten: B, zeilen: H, spiegel } = brett;
  const [dreht, setDreht] = useState<number | null>(null), zug = useRef<{ i: number; x: number; y: number; ab: number; bewegt: boolean; gestellt: boolean; letzte: number } | null>(null);
  // gezeigter Winkel läuft weiter statt zurückzuspringen (157,5° → 180°)
  const zeigt = useRef<number[]>([]);
  stand.stellungen.forEach((o, i) => { const vorher = zeigt.current[i] ?? o * 22.5, um = ((((o * 22.5 - vorher) % 180) + 270) % 180) - 90; zeigt.current[i] = vorher + um; });
  const stelle = (i: number, o: number, mit?: boolean) => { const neu = ((o % 8) + 8) % 8; if (neu !== stand.stellungen[i]) onStand?.({ art: "strahl", stellungen: stand.stellungen.map((x, k) => (k === i ? neu : x)) }, mit); };
  const winkelZu = (i: number, p: { x: number; y: number }) => (Math.atan2(-p.y - spiegel[i][1], p.x - spiegel[i][0]) * 180) / Math.PI;
  /** erst ab etwas Abstand zur Mitte ist der Winkel ruhig */
  const ruhig = (i: number, p: { x: number; y: number }) => Math.hypot(p.x - spiegel[i][0], -p.y - spiegel[i][1]) >= 0.16;
  const runter = (e: PointerEvent<SVGSVGElement>) => {
    const p = spielt && e.button === 0 ? ziel(e) : null;
    if (!p) return;
    const i = spiegel.findIndex(([x, y]) => Math.hypot(p.x - x, -p.y - y) <= 0.5);
    if (i < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    zug.current = { i, x: e.clientX, y: e.clientY, ab: ruhig(i, p) ? stand.stellungen[i] * 22.5 - winkelZu(i, p) : NaN, bewegt: false, gestellt: false, letzte: stand.stellungen[i] };
    setDreht(i);
  };
  const bewegt = (e: PointerEvent<SVGSVGElement>) => {
    const z = zug.current, p = z && ziel(e);
    if (!z || !p || (!z.bewegt && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 8)) return;
    const w = winkelZu(z.i, p);
    if (!ruhig(z.i, p)) return;
    z.bewegt = true;
    if (Number.isNaN(z.ab)) { z.ab = z.letzte * 22.5 - w; return; }
    const o = (((Math.round((z.ab + w) / 22.5) % 8) + 8) % 8);
    if (o !== z.letzte) { z.letzte = o; stelle(z.i, o, z.gestellt); z.gestellt = true; }
  };
  const hoch = () => { const z = zug.current; zug.current = null; setDreht(null); if (z && !z.bewegt) stelle(z.i, stand.stellungen[z.i] + 1); };
  const taste = (i: number) => (e: KeyboardEvent) => {
    const um = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1, " ": 1, Enter: 1 }[e.key];
    if (um) { e.preventDefault(); e.stopPropagation(); stelle(i, stand.stellungen[i] + um); }
  };
  const lauf = t === null ? null : leuchte(brett, stand.stellungen), alt = t === null && geprueft?.art === "strahl" ? leuchte(brett, (geprueft as StrahlStand).stellungen) : null;
  const ganz = lauf ? laenge(lauf.weg) : 0, weit = t === null ? 0 : Math.min(ganz, (t / 0.9) * ganz), da = !!lauf && weit >= ganz - 1e-9, imZiel = da && lauf.ende === "ziel", fertig = ablauf?.status === "ok";
  // wie weit war das Licht, als es Spiegel i zum ersten Mal traf?
  const bis = lauf ? lauf.weg.map((_, k) => laenge(lauf.weg.slice(0, k + 1))) : [], hell = (i: number) => { const k = lauf ? lauf.folge.indexOf(i) : -1; return k >= 0 && weit >= bis[k + 1] - 1e-9; };
  const ende = lauf?.weg.at(-1), anfang = erstesStueck(brett);
  return (
    <div className="knb knb-strahl" style={masse(B, H)}>
      <svg ref={svg} className="knb-svg" viewBox={`-0.5 ${-H + 0.5} ${B} ${H}`} role="group" aria-label={`Lampe, ${spiegel.length} Spiegel und Ziel.`} onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={() => { zug.current = null; setDreht(null); }}>
        <rect className="boden" x={-0.48} y={-H + 0.52} width={B - 0.04} height={H - 0.04} rx={0.16} />
        <g className="punkte" aria-hidden="true">{Array.from({ length: B * H }, (_, i) => <circle key={i} cx={i % B} cy={-Math.floor(i / B)} r={0.035} />)}</g>
        {alt && <path className="alt" d={pfad(alt.weg)} />}
        {t === null && <><path className="schein" d={pfad(anfang)} /><path className="licht" d={pfad(anfang)} /></>}
        {lauf && <><path className="schein" d={pfad(lauf.weg)} strokeDasharray={`${weit} ${ganz + 9}`} /><path className="licht" d={pfad(lauf.weg)} strokeDasharray={`${weit} ${ganz + 9}`} /></>}
        {brett.saeulen.map(([x, y], i) => <g key={i} className="saeule"><circle cx={x} cy={-y} r={0.3} /><circle className="innen" cx={x} cy={-y} r={0.19} /></g>)}
        <g className={"zielscheibe" + (imZiel ? " an" : "")} transform={`translate(${brett.ziel[0]} ${-brett.ziel[1]})`}>
          {imZiel && <circle className="glut" r={0.36 + 0.12 * teil(t!, 0.9, 1)} />}
          <circle className="z1" r={0.32} /><circle className="z2" r={0.2} /><circle className="z3" r={0.08} />
        </g>
        <g className="lampe" transform={`translate(${brett.lampe[0]} ${-brett.lampe[1]}) rotate(${-45 * brett.richtung})`}><path className="kopf" d="M.02 -.2L.26 -.29V.29L.02 .2Z" /><rect className="griff" x={-0.34} y={-0.15} width={0.38} height={0.3} rx={0.06} /></g>
        {spiegel.map(([x, y], i) => (
          <g
            key={i} className={"spiegel" + (hell(i) ? " hell" : "") + (dreht === i ? " dreht" : "") + (imZiel && !lauf!.folge.includes(i) ? " ausgelassen" : "")} transform={`translate(${x} ${-y})`}
            role={spielt ? "button" : undefined} tabIndex={spielt ? 0 : undefined} aria-label={`Spiegel ${i + 1}, ${String(stand.stellungen[i] * 22.5).replace(".", ",")} Grad. Pfeiltasten drehen.`} onKeyDown={spielt ? taste(i) : undefined}
          >
            <circle className="hof" r={0.47} />
            <g className="platte" style={{ transform: `rotate(${-zeigt.current[i]}deg)` }}><line className="rand" x1={-0.42} x2={0.42} /><line className="glas" x1={-0.4} x2={0.4} /></g>
            <circle className="knopf" r={0.155} /><text fontSize={0.23} y={0.012}>{i + 1}</text>
          </g>
        ))}
        {da && ende && !fertig && lauf.ende !== "ziel" && <path className="aus" d={`M${ende[0] - 0.13} ${-ende[1] - 0.13}l.26 .26m0 -.26l-.26 .26`} style={{ opacity: teil(t!, 0.9, 1) }} />}
      </svg>
    </div>
  );
}
