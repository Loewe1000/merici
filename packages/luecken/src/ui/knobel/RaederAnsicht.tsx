// Räderwerk: Rad antippen, Stift antippen, oder ziehen. Was mit dem Motor verbunden ist, dreht sich sofort, Nachbarn entgegengesetzt,
// kleine Räder schneller; beim Prüfen dreht der Motor kurz auf. Alle Räder hängen an EINER Uhr, damit die Zähne ineinander laufen.
import { useEffect, useMemo, useRef } from "react";
import { raederwerk, stiftName, uebrigeRaeder, type RaederBrett } from "../../content/knobel/art-raeder";
import { useGreifen, type Stelle } from "./greifen";
import { useAblauf, wenigerBewegung } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./raeder.css";

/** Zähne: 9 je Kästchen Radius, dann ist die Teilung überall gleich */
const ZAEHNE = 9, ZAHNHOEHE = 0.1;
/** Umriss mit einem Zahn bei Winkel 0 */
function zahnrad(r: number): string {
  const n = ZAEHNE * r, aussen = r + ZAHNHOEHE * 0.85, innen = r - ZAHNHOEHE, schritt = (2 * Math.PI) / n, p = (rad: number, w: number) => `${(rad * Math.cos(w)).toFixed(3)} ${(rad * Math.sin(w)).toFixed(3)}`;
  return Array.from({ length: n }, (_, k) => { const m = k * schritt; return `${k ? "L" : "M"}${p(innen, m - schritt * 0.3)}L${p(aussen, m - schritt * 0.15)}L${p(aussen, m + schritt * 0.15)}L${p(innen, m + schritt * 0.3)}`; }).join("") + "Z";
}
const FORM: Record<number, string> = { 1: zahnrad(1), 2: zahnrad(2), 3: zahnrad(3) };

/** Zahnrad um den Ursprung: Speichenlöcher, Radius als Strich */
const Rad = ({ r }: { r: number }) => (
  <>
    <path className="zahnrad" d={FORM[r] ?? zahnrad(r)} />
    {r > 1 && Array.from({ length: r === 2 ? 4 : 6 }, (_, k) => { const n = r === 2 ? 4 : 6, w = ((k + 0.5) * 2 * Math.PI) / n; return <circle key={k} className="loch" cx={r * 0.58 * Math.cos(w)} cy={r * 0.58 * Math.sin(w)} r={r === 2 ? 0.34 : 0.46} />; })}
    <line className="radius" x1={0} y1={0} x2={r - 0.12} y2={0} />
    <circle className="nabe" r={0.2} />
  </>
);

/** Anfangsdrehung je Rad (in Grad), so dass Zahn auf Lücke trifft: vom Motor aus von Rad zu Rad */
function lagen(brett: RaederBrett, raeder: readonly number[], paare: readonly [number, number][]): number[] {
  const wl = raeder.map(() => 0), da = new Set<number>();
  for (let s = 0; s < raeder.length; s++) {
    if (da.has(s) || !raeder[s]) continue;
    da.add(s);
    const reihe = [s];
    for (let k = 0; k < reihe.length; k++) for (const [a, b] of paare) {
      const i = reihe[k], j = a === i ? b : b === i ? a : -1;
      if (j < 0 || da.has(j)) continue;
      const w = Math.atan2(-(brett.stifte[j][1] - brett.stifte[i][1]), brett.stifte[j][0] - brett.stifte[i][0]), ni = ZAEHNE * raeder[i], nj = ZAEHNE * raeder[j];
      wl[j] = w + Math.PI - (Math.PI - (w - wl[i]) * ni) / nj;
      da.add(j);
      reihe.push(j);
    }
  }
  return wl.map((w) => (w * 180) / Math.PI);
}

export default function RaederAnsicht({ brett, stand, onStand, stellen }: BrettProps<RaederBrett>) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), spielt = !!onStand, { breite: b, hoehe: h, stifte } = brett;
  const werk = useMemo(() => raederwerk(brett, stand.raeder), [brett, stand]), anfang = useMemo(() => lagen(brett, stand.raeder, werk.paare), [brett, stand, werk]);
  const uebrig = uebrigeRaeder(brett, stand.raeder), sorten = [...new Set(brett.vorrat)], y = (v: number) => h - v;
  // Vorrat: verkleinert unter dem Brett, jede Sorte mit Anzahl
  const KLEIN = 0.32, VH = 3.1, feldB = b / sorten.length, vorratX = (i: number) => feldB * (i + 0.5), vorratY = h + 0.3 + VH / 2;
  const setze = (raeder: number[]) => onStand?.({ art: "raeder", raeder });
  const mit = (aenderung: Record<number, number>) => setze(stand.raeder.map((r, i) => aenderung[i] ?? r));
  const platz = (x: number, py: number): number | null => {
    if (py > h + 0.2) return null;
    const nah = stifte.map(([sx, sy], i) => ({ i, d: Math.hypot(sx - x, y(sy) - py) })).sort((p, q) => p.d - q.d)[0];
    return nah.d <= 1.05 ? nah.i : null;
  };
  const griff = useGreifen({
    spielt, ziel, platz, belegt: (i) => stand.raeder[i] > 0,
    was: (x, py): Stelle | null => {
      if (py > h + 0.2) { const i = Math.floor(x / feldB), r = sorten[i]; return r && uebrig.includes(r) ? { von: "vorrat", sorte: r } : null; }
      const nr = platz(x, py);
      if (nr !== null) return { von: "platz", nr };
      const im = stand.raeder.findIndex((r, i) => r > 0 && Math.hypot(stifte[i][0] - x, y(stifte[i][1]) - py) <= r);
      return im < 0 ? null : { von: "platz", nr: im };
    },
    lege: (r, i) => mit({ [i]: r }), tausche: (p, q) => mit({ [p]: stand.raeder[q], [q]: stand.raeder[p] }), nimm: (i) => mit({ [i]: 0 }),
  });
  const { gewaehlt, zug } = griff;

  // eine Uhr für alle Räder; Winkel je Rad = Anfang + Richtung · Zeit / Radius
  const gruppen = useRef<(SVGGElement | null)[]>([]), zeit = useRef(0), laeuft = werk.richtung.some(Boolean), t = useAblauf(), tempo = useRef(1);
  tempo.current = t !== null && t < 1 ? 1 + 3 * Math.sin(Math.PI * t) : 1;
  const stelle = () => stand.raeder.forEach((r, i) => { if (r) gruppen.current[i]?.setAttribute("transform", `rotate(${(anfang[i] + (werk.richtung[i] * zeit.current * 42) / r).toFixed(2)})`); });
  const jetzt = useRef(stelle);
  jetzt.current = stelle;
  useEffect(() => { jetzt.current(); });
  useEffect(() => {
    if (!laeuft || wenigerBewegung()) return;
    let vorher = performance.now(), bild = requestAnimationFrame(function weiter(t) { zeit.current += tempo.current * Math.min(0.1, (t - vorher) / 1000); vorher = t; jetzt.current(); bild = requestAnimationFrame(weiter); });
    return () => cancelAnimationFrame(bild);
  }, [laeuft]);

  const markiert = new Set((stellen ?? []).map(([i]) => i)), gezogen = zug && (zug.stelle.von === "vorrat" ? zug.stelle.sorte : stand.raeder[zug.stelle.nr]);
  const pfeil = (r: number, um: number) => { const w = 0.95, a = r * 0.8, sx = a * Math.sin(w), sy = -a * Math.cos(w); return <path className="pfeil" d={um > 0 ? `M${-sx} ${sy}A${a} ${a} 0 0 1 ${sx} ${sy}m-.36 -.08l.36 .08l.08 -.36` : `M${sx} ${sy}A${a} ${a} 0 0 0 ${-sx} ${sy}m.36 -.08l-.36 .08l-.08 -.36`} />; };
  return (
    <div className="knb knb-raeder" style={masse(b + 0.3, h + 0.5 + VH)}>
      <svg ref={svg} className="knb-svg" viewBox={`-.15 -.15 ${b + 0.3} ${h + 0.5 + VH}`} role="group" aria-label="Stifte und Zahnräder" {...griff.zeiger}>
        <defs><clipPath id="knb-raeder-brett"><rect x={-0.12} y={-0.12} width={b + 0.24} height={h + 0.24} rx={0.45} /></clipPath></defs>
        <rect className="platte" x={0.02} y={0.02} width={b - 0.04} height={h - 0.04} rx={0.4} />
        <g className="gitter">{Array.from({ length: b - 1 }, (_, i) => <line key={`x${i}`} x1={i + 1} x2={i + 1} y1={0.04} y2={h - 0.04} />)}{Array.from({ length: h - 1 }, (_, i) => <line key={`y${i}`} x1={0.04} x2={b - 0.04} y1={i + 1} y2={i + 1} />)}</g>
        <g clipPath="url(#knb-raeder-brett)">
          {stifte.map(([sx, sy], i) => ({ sx, sy, i, r: stand.raeder[i] })).filter((q) => q.r > 0).sort((p, q) => q.r - p.r).map(({ sx, sy, i, r }) => (
            <g key={i} data-rad={i} className={"rad" + (i === 0 ? " motor" : "") + (werk.gerammt[i] ? " rot" : "") + (gewaehlt?.von === "platz" && gewaehlt.nr === i ? " gewaehlt" : "") + (zug?.stelle.von === "platz" && zug.stelle.nr === i ? " leer" : "") + (markiert.has(i) ? " markiert" : "")} transform={`translate(${sx} ${y(sy)})`}>
              <g ref={(e) => { gruppen.current[i] = e; }}><Rad r={r} /></g>
              {werk.richtung[i] !== 0 && pfeil(r, werk.richtung[i])}
              {werk.gerammt[i] && <path className="kreuz" d="M-.34 -.34L.34 .34M.34 -.34L-.34 .34" />}
            </g>
          ))}
        </g>
        {stifte.map(([sx, sy], i) => {
          const r = stand.raeder[i], leer = !r, wahl = gewaehlt?.von === "platz" && gewaehlt.nr === i;
          return (
            <g key={i} data-stift={i} className={"stift" + (i === 0 ? " motor" : "") + (leer ? " leer" : "") + (wahl ? " gewaehlt" : "") + (zug?.ueber === i ? " ueber" : "") + (leer && (gewaehlt?.von === "vorrat" || zug) ? " lockt" : "")} transform={`translate(${sx} ${y(sy)})`} {...griff.knopf({ von: "platz", nr: i }, `${i === 0 ? "Motor" : `Stift ${stiftName(i)}`}, ${leer ? "frei" : `Rad mit Radius ${r}, ${werk.richtung[i] ? "dreht sich" : "steht"}`}`)}>
              <circle className="hof" r={0.78} />
              <circle className="zapfen" r={0.24} />
              <text className="name" x={leer ? (i ? 0.42 : 0) : 0} y={leer ? (i ? -0.42 : -0.62) : 0.01}>{i === 0 ? (leer ? "Motor" : "M") : stiftName(i)}</text>
            </g>
          );
        })}
        {sorten.map((r, i) => {
          const n = uebrig.filter((q) => q === r).length, wahl = gewaehlt?.von === "vorrat" && gewaehlt.sorte === r;
          return (
            <g key={r} data-vorrat={r} className={"sorte" + (n ? "" : " aus") + (wahl ? " gewaehlt" : "")} transform={`translate(${vorratX(i)} ${vorratY})`} {...(n ? griff.knopf({ von: "vorrat", sorte: r }, `Rad mit Radius ${r}, noch ${n}`) : { role: "img", "aria-label": `Rad mit Radius ${r}, keins mehr übrig` })}>
              <rect className="fach" x={-feldB / 2 + 0.12} y={-VH / 2 + 0.1} width={feldB - 0.24} height={VH - 0.2} rx={0.35} />
              <g transform={`translate(${-feldB / 2 + 1.32} -.42) scale(${KLEIN})`}><Rad r={r} /></g>
              <text className="anzahl" x={feldB / 2 - 0.78} y={-0.42}>{`${n}×`}</text>
              <text className="wort" x={0} y={VH / 2 - 0.58}>{`Radius ${r}`}</text>
            </g>
          );
        })}
        {zug && gezogen ? <g className="rad gezogen" transform={zug.ueber === null ? `translate(${zug.x} ${zug.y})` : `translate(${stifte[zug.ueber][0]} ${y(stifte[zug.ueber][1])})`}><Rad r={gezogen} /></g> : null}
      </svg>
    </div>
  );
}
