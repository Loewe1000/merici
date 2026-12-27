// Ansicht der Brettart „stempel“: links das Muster zum Färben, rechts die gestempelte Figur. Nach „Prüfen“ wird Kästchen für Kästchen gestempelt, dann
// bekommt jeder Teil seine Farbe und Nummer, Löcher werden rot. Nach dem Lösen darf man noch einmal stempeln.
import { useRef, useState } from "react";
import { flecken, gestempelt, loecher, type StempelBrett, type StempelStand } from "../../content/knobel/art-stempel";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./stempel.css";
import "./ebenenteile.css";

const P = 176, OBEN = 24, B = 366, RECHTS = B - P - 1, H = OBEN + P + 2, FUSS = 52;
const kasten = (x: number, y: number, g: number) => `M${x} ${y}h${g}v${g}h${-g}Z`;
/** Ränder der gefärbten Kästchen */
const rand = (g: number, figur: readonly number[], k: number): string => figur.map((f, i) => {
  if (!f) return "";
  const x = i % g, y = Math.floor(i / g);
  return (x && figur[i - 1] ? "" : `M${x * k} ${y * k}v${k}`) + (x < g - 1 && figur[i + 1] ? "" : `M${(x + 1) * k} ${y * k}v${k}`) + (figur[i - g] ? "" : `M${x * k} ${y * k}h${k}`) + (figur[i + g] ? "" : `M${x * k} ${(y + 1) * k}h${k}`);
}).join("");
/** Kästchen eines Flecks, das seiner Mitte am nächsten liegt: dort steht die Nummer */
function mitteVon(g: number, nummer: readonly number[], f: number): [number, number] {
  const orte = nummer.flatMap((n, i) => (n === f ? [[i % g, Math.floor(i / g)] as [number, number]] : [])), mx = orte.reduce((s, o) => s + o[0], 0) / orte.length, my = orte.reduce((s, o) => s + o[1], 0) / orte.length;
  return orte.reduce((a, o) => (Math.hypot(o[0] - mx, o[1] - my) < Math.hypot(a[0] - mx, a[1] - my) ? o : a));
}

/** Figur mit Teilen und Löchern, da = 0 bis 1 */
function Figur({ n, stufe, farben, da }: { n: number; stufe: number; farben: readonly number[]; da: number }) {
  const figur = gestempelt(n, farben, stufe), g = n ** stufe, k = P / g, stuecke = flecken(g, figur, 1), frei = loecher(g, figur), schild = Math.max(8.5, Math.min(15, k * 0.86)), zahlen = stufe === 2;
  return (
    <g>
      <path className="farbig" d={figur.map((f, i) => (f ? kasten((i % g) * k, Math.floor(i / g) * k, k) : "")).join("")} />
      <g style={{ opacity: da }}>
        {Array.from({ length: Math.min(6, stuecke.anzahl) }, (_, t) => <path key={t} className={`stueck s${t}`} d={stuecke.nummer.map((f, i) => (f >= 0 && f % 6 === t ? kasten((i % g) * k, Math.floor(i / g) * k, k) : "")).join("")} />)}
        {frei.anzahl > 0 && <path className="loch" d={frei.nummer.map((f, i) => (f >= 0 ? kasten((i % g) * k, Math.floor(i / g) * k, k) : "")).join("")} />}
      </g>
      <path className="rand" style={{ strokeWidth: stufe === 2 ? (n === 3 ? 1.8 : 1.4) : 0.7 }} d={rand(g, figur, k)} />
      {zahlen && <g style={{ opacity: da }} fontSize={schild}>
        {stuecke.anzahl > 1 && stuecke.anzahl < 40 && Array.from({ length: stuecke.anzahl }, (_, f) => { const [x, y] = mitteVon(g, stuecke.nummer, f); return <text key={f} className="nummer" x={(x + 0.5) * k} y={(y + 0.5) * k}>{f + 1}</text>; })}
        {/* Löcher erst nummerieren, wenn die Teile keine Nummern mehr haben */ stuecke.anzahl === 1 && Array.from({ length: frei.anzahl }, (_, f) => { const [x, y] = mitteVon(g, frei.nummer, f); return <text key={`l${f}`} className="nummer lochnummer" x={(x + 0.5) * k} y={(y + 0.5) * k}>{f + 1}</text>; })}
      </g>}
    </g>
  );
}

export default function StempelAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<StempelBrett>) {
  const { n, sperre, soll } = brett, k = P / n, spielt = !!onStand, t = useAblauf(), lage = useLage(), [mehr, setMehr] = useState(false);
  const zug = useRef<{ farben: number[]; mit: number; geaendert: boolean } | null>(null);
  const faerbe = (i: number) => {
    const z = zug.current!;
    if (sperre.includes(i) || z.farben[i] === z.mit) return;
    z.farben = z.farben.map((f, j) => (j === i ? z.mit : f));
    onStand?.({ art: "stempel", farben: z.farben }, z.geaendert);
    z.geaendert = true;
  };
  const { svg, zeiger, feld } = useZellen({
    spalten: n, zeilen: n, spielt, erstes: Array.from({ length: n * n }, (_, i) => i).find((i) => !sperre.includes(i)),
    wo: (x, y) => { const a = Math.floor((x - 1) / k), c = Math.floor((y - OBEN) / k); return a < 0 || c < 0 || a >= n || c >= n ? null : c * n + a; },
    beginn: (i) => { if (sperre.includes(i)) return false; zug.current = { farben: stand.farben, mit: stand.farben[i] ? 0 : 1, geaendert: false }; faerbe(i); },
    weiter: faerbe, ende: () => { zug.current = null; },
  });
  const an = stand.farben.flatMap((f, i) => (f ? [i] : [])), alt = t === null && lage.geprueft?.art === "stempel" ? (lage.geprueft as StempelStand).farben : null;
  // stempeln: ein Kästchen nach dem anderen, danach die Teile
  const weit = t === null ? 0 : Math.min(1, t / 0.66) * an.length, da = t === null ? 0 : teil(t, 0.7, 0.95), klein = rand(n, stand.farben, k / n), grund = stand.farben.map((f, i) => (f ? kasten((i % n) * (k / n), Math.floor(i / n) * (k / n), k / n) : "")).join("");
  return (
    <div className="knb knb-stempeln" style={masse(B / 40, H / 40, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Muster mit ${n} mal ${n} Kästchen, ${an.length} von ${soll} gefärbt. Daneben die gestempelte Figur.`} {...zeiger}>
        <text className="titel" x={1} y={14}>Dein Muster</text><text className="titel" x={RECHTS} y={14}>{alt ? "Zuletzt gestempelt" : "Gestempelt"}</text>
        <g transform={`translate(1 ${OBEN})`}>
          <rect className="blatt" width={P} height={P} />
          {sperre.map((i) => <g key={i} className="zu" transform={`translate(${(i % n) * k} ${Math.floor(i / n) * k})`}><rect width={k} height={k} /><path d={`M${k * 0.3} ${k * 0.3}L${k * 0.7} ${k * 0.7}M${k * 0.7} ${k * 0.3}L${k * 0.3} ${k * 0.7}`} /></g>)}
          {an.map((i) => <rect key={i} className="farbig" x={(i % n) * k} y={Math.floor(i / n) * k} width={k} height={k} />)}
          <path className="raster" d={Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * k} 0V${P}M0 ${(i + 1) * k}H${P}`).join("")} />
          <path className="rand" d={rand(n, stand.farben, k)} /><rect className="rahmen" width={P} height={P} />
        </g>
        <g transform={`translate(${RECHTS} ${OBEN})`} className={alt ? "alt" : ""}>
          <rect className="blatt" width={P} height={P} />
          {t === null ? alt && <Figur n={n} stufe={2} farben={alt} da={0} /> : t < 0.68 ? an.map((i, j) => {
            const x = (i % n) * k, y = Math.floor(i / n) * k, druck = Math.max(0, Math.min(1, weit - j));
            return druck === 0 ? <rect key={i} className="wartet" x={x} y={y} width={k} height={k} /> : <g key={i} transform={`translate(${x + k / 2} ${y + k / 2}) scale(${1.35 - 0.35 * druck}) translate(${-k / 2} ${-k / 2})`} style={{ opacity: 0.35 + 0.65 * druck }}><path className="farbig" d={grund} /><path className="rand" d={klein} /></g>;
          }) : <Figur n={n} stufe={mehr && lage.geloest ? 3 : 2} farben={stand.farben} da={da} />}
          <path className="raster" d={Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * k} 0V${P}M0 ${(i + 1) * k}H${P}`).join("")} /><rect className="rahmen" width={P} height={P} />
        </g>
        {stand.farben.map((f, i) => !sperre.includes(i) && <rect key={`t${i}`} {...feld(i)} className="feld" x={(i % n) * k + 3} y={OBEN + Math.floor(i / n) * k + 2} width={k - 4} height={k - 4} rx={4} aria-label={`Zeile ${Math.floor(i / n) + 1}, Kästchen ${(i % n) + 1}, ${f ? "gefärbt" : "frei"}`} />)}
      </svg>
      {(spielt || imSpiel) && (
        <div className="knb-ebenenfuss">
          {lage.geloest ? <button type="button" className="knb-wahl" onClick={() => setMehr(!mehr)} data-keep-enter>{mehr ? "Zurück zur Figur" : "Noch einmal stempeln"}</button> : <p className="knb-noch">Kästchen {an.length} von {soll}</p>}
        </div>
      )}
    </div>
  );
}
