// Ansicht der Brettart „bildimbild“: Das Brett ist das Bild. Jedes Kästchen „Bild“ zeigt das ganze Brett verkleinert, mehrere Stufen tief. Nach „Prüfen“
// fährt das Bild einmal in ein kleines Bild hinein, dann füllt sich der Balken; berühren sich gleiche Farben, zeigt ein Ring die Stelle.
import { useId, useMemo, useRef, useState } from "react";
import { anteilVon, beruehrung, BILD, FARBEN, type BildimbildBrett } from "../../content/knobel/art-bildimbild";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./bildimbild.css";
import "./ebenenteile.css";

const S = 300, BALKEN = 22, H = S + BALKEN + 8, FUSS = 56, INHALT = ["leer", "rot", "blau", "Bild"];
/** Flächen aller Stufen, je Farbe ein Pfad, dazu die Rahmen der Bilder (bis zur dritten Stufe) und die Bildkästchen der letzten Stufe */
function zeichne(n: number, felder: readonly number[]): { farben: string[]; punkte: string; rahmen: string[]; rest: string } {
  const bunt = felder.filter((f) => f !== BILD).length, bilder = n * n - bunt, farben = ["", "", ""], rahmen = ["", "", ""];
  let punkte = "", rest = "", tiefe = 2;
  while (tiefe < 5 && bunt * bilder ** tiefe < 2600) tiefe++;
  const geh = (x: number, y: number, g: number, stufe: number) => felder.forEach((f, i) => {
    const a = x + (i % n) * g, b = y + Math.floor(i / n) * g, kasten = `M${+a.toFixed(3)} ${+b.toFixed(3)}h${+g.toFixed(3)}v${+g.toFixed(3)}h${-g.toFixed(3)}Z`;
    if (f === 1 || f === 2) farben[f] += kasten;
    if (f === 2 && g > 20) for (const [u, v] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]]) punkte += `M${+(a + (u - 0.055) * g).toFixed(2)} ${+(b + v * g).toFixed(2)}a${+(g * 0.055).toFixed(2)} ${+(g * 0.055).toFixed(2)} 0 1 0 ${+(g * 0.11).toFixed(2)} 0a${+(g * 0.055).toFixed(2)} ${+(g * 0.055).toFixed(2)} 0 1 0 ${-(g * 0.11).toFixed(2)} 0`;
    if (f !== BILD) return;
    if (stufe <= 3) rahmen[stufe - 1] += kasten;
    if (stufe < tiefe) geh(a, b, g / n, stufe + 1); else rest += kasten;
  });
  geh(0, 0, S / n, 1);
  return { farben, punkte, rahmen, rest };
}
/** kleines Zeichen für „Bild im Bild“ */
const BildZeichen = () => <svg viewBox="0 0 26 26" aria-hidden="true"><rect x={2} y={2} width={22} height={22} rx={2} className="z" /><rect x={7} y={7} width={14} height={14} rx={1.5} className="z" /><rect x={12} y={12} width={6} height={6} rx={1} className="z voll" /></svg>;

export default function BildimbildAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<BildimbildBrett>) {
  const { n, farben, fest, ziel } = brett, g = S / n, spielt = !!onStand, t = useAblauf(), id = useId(), [stift, setStift] = useState(1);
  const zu = new Set(fest.map(([i]) => i)), zug = useRef<{ felder: number[]; mit: number; geaendert: boolean } | null>(null);
  const setze = (i: number) => {
    const z = zug.current!;
    if (zu.has(i) || z.felder[i] === z.mit || (z.mit === 0 && z.felder[i] !== stift)) return;
    z.felder = z.felder.map((f, j) => (j === i ? z.mit : f));
    onStand?.({ art: "bildimbild", felder: z.felder }, z.geaendert);
    z.geaendert = true;
  };
  const { svg, zeiger, feld } = useZellen({
    spalten: n, zeilen: n, spielt, erstes: Array.from({ length: n * n }, (_, i) => i).find((i) => !zu.has(i)),
    wo: (x, y) => { const a = Math.floor(x / g), c = Math.floor(y / g); return a < 0 || c < 0 || a >= n || c >= n ? null : c * n + a; },
    beginn: (i) => { if (zu.has(i)) return false; zug.current = { felder: stand.felder, mit: stand.felder[i] === stift ? 0 : stift, geaendert: false }; setze(i); },
    weiter: setze, ende: () => { zug.current = null; },
  });
  const bild = useMemo(() => zeichne(n, stand.felder), [n, stand.felder]), stelle = useMemo(() => Array.from({ length: farben }, (_, k) => beruehrung(n, stand.felder, k + 1)).find(Boolean) ?? null, [n, stand.felder, farben]);
  // in das erste Bildkästchen hineinfahren: am Ende sieht es genauso aus wie am Anfang
  const loch = stand.felder.indexOf(BILD), fahrt = t !== null && t < 0.68 && !stelle && loch >= 0 ? n ** teil(t, 0.04, 0.66) : 1, fix = (k: number) => (k * g * n) / (n - 1), fx = fix(loch % n), fy = fix(Math.floor(loch / n));
  const anteile = Array.from({ length: farben }, (_, k) => { const a = anteilVon(stand.felder, k + 1); return a ? a[0] / a[1] : 0; }), voll = t === null ? 0 : teil(t, 0.68, 0.98), ziele = ziel.map((z) => { const [a, b] = z.split("/").map(Number); return a / (b || 1); });
  const ring = stelle && t !== null ? teil(t, 0.1, 0.5) : 0, mischung = Math.round((anteile[0] + (anteile[1] ?? 0)) * 100);
  return (
    <div className="knb knb-bildimbild" style={{ ...masse((S + 4) / 40, (H + 4) / 40, spielt || imSpiel ? FUSS : 0), "--misch": `${mischung}%`, "--rotteil": `${Math.round((100 * anteile[0]) / Math.max(1e-9, anteile[0] + (anteile[1] ?? 0)))}%` } as React.CSSProperties}>
      <svg ref={svg} className="knb-svg" viewBox={`-2 -2 ${S + 4} ${H + 4}`} role="group" aria-label={`Bild mit ${n} mal ${n} Kästchen.`} {...zeiger}>
        <defs><clipPath id={`${id}b`}><rect width={S} height={S} /></clipPath></defs>
        <rect className="blatt" width={S} height={S} />
        <g clipPath={`url(#${id}b)`}><g transform={fahrt === 1 ? undefined : `translate(${fx} ${fy}) scale(${fahrt}) translate(${-fx} ${-fy})`}>
          <path className="rest" d={bild.rest} /><path className="rot" d={bild.farben[1]} /><path className="blau" d={bild.farben[2]} /><path className="punkte" d={bild.punkte} />
          <path className="raster" d={Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * g} 0V${S}M0 ${(i + 1) * g}H${S}`).join("")} />
          {bild.rahmen.map((d, k) => d && <path key={k} className={`rahmen r${k}`} d={d} />)}
        </g></g>
        <rect className="aussen" width={S} height={S} />
        {fest.map(([i]) => <g key={i} className="schloss" transform={`translate(${(i % n) * g + 13} ${Math.floor(i / n) * g + 14})`}><circle r={10} /><rect x={-4.6} y={-1.4} width={9.2} height={7} rx={1.4} /><path d="M-2.8-1.4v-2a2.8 2.8 0 0 1 5.6 0v2" /></g>)}
        {stelle && t !== null && <g className="ring" style={{ opacity: ring }}><circle className="unter" cx={stelle.x * g} cy={stelle.y * g} r={Math.max(17, (stelle.lang * g) / 2 + 9) * (1.8 - 0.8 * ring)} /><circle cx={stelle.x * g} cy={stelle.y * g} r={Math.max(17, (stelle.lang * g) / 2 + 9) * (1.8 - 0.8 * ring)} /></g>}
        <g transform={`translate(0 ${S + 8})`} className="balken" style={{ visibility: t === null || stelle ? "hidden" : "visible" }}>
          <rect className="blatt" y={3} width={S} height={BALKEN - 8} rx={3} />
          <rect className="rot" y={3} width={S * anteile[0] * voll} height={BALKEN - 8} />{farben === 2 && <rect className="blau" y={3} x={S * (1 - anteile[1] * voll)} width={S * anteile[1] * voll} height={BALKEN - 8} />}
          <rect className="aussen" y={3} width={S} height={BALKEN - 8} rx={3} />
          {ziele.map((z, k) => <path key={k} className="marke" d={`M${(k ? 1 - z : z) * S} -1V${BALKEN - 1}`} />)}
        </g>
        {stand.felder.map((f, i) => !zu.has(i) && <rect key={`t${i}`} {...feld(i)} className="feld" x={(i % n) * g + 3} y={Math.floor(i / n) * g + 3} width={g - 6} height={g - 6} rx={6} aria-label={`Zeile ${Math.floor(i / n) + 1}, Kästchen ${(i % n) + 1}, ${INHALT[f]}`} />)}
      </svg>
      {(spielt || imSpiel) && (
        <div className={"knb-ebenenfuss" + (spielt ? "" : " aus")}>
          {[1, ...(farben === 2 ? [2] : []), BILD].map((f) => <button key={f} type="button" className={"knb-wahl" + (stift === f ? " an" : "")} aria-pressed={stift === f} onClick={() => setStift(f)} data-keep-enter>{f === BILD ? <BildZeichen /> : <i className={`muster f${f}`} />}{f === BILD ? "Bild" : FARBEN[f]}</button>)}
        </div>
      )}
    </div>
  );
}
