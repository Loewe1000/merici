// Ansicht der Brettart „weide“: Wischen färbt, noch einmal wischen löscht, der Zaun steht sofort am Rand. Nach „Prüfen“ wird der Zaun Stück für Stück
// gebaut. Reicht er, grasen die Tiere; reicht er nicht, bleibt ein Loch, und ein Tier läuft hinaus.
import { useRef, useState } from "react";
import { anzahl, TIERE, zaunVon, type Stueck, type WeideBrett } from "../../content/knobel/art-weide";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./weide.css";

const RAND = 0.12, MAUER = 0.34;
/** Tier in der Mitte (0 | 0), etwa 62 × 46, schaut nach rechts */
export function Tier({ art }: { art: number }) {
  return art === 1 ? (
    <g className="schaf">
      <path className="bein" d="M-12 12V23M-3 13V23M8 13V23" />
      <path className="wolle" d="M-22 9a9 9 0 0 1-3-15a10 10 0 0 1 12-10a12 12 0 0 1 19 0a10 10 0 0 1 11 11a9 9 0 0 1-3 14a9 9 0 0 1-13 5a11 11 0 0 1-14 0a8 8 0 0 1-9-5Z" />
      <path className="kopf" d="M14-12q12-3 15 6q1 9-7 10q-9 0-11-8Z" /><circle className="auge" cx={22} cy={-5} r={2} />
    </g>
  ) : (
    <g className="ziege">
      <path className="bein" d="M-16 9V23M-9 10V23M5 10V23M12 8V23" />
      <path className="rumpf" d="M-21-8q-5-3-5-9q5 1 8 5q18-4 29 0l6-9l12 4q4 3 1 7q-5 2-10 3q-1 12-8 17h-28q-6-6-5-18Z" />
      <path className="horn" d="M17-20q-1-9-9-10M22-19q1-9-5-12" /><path className="bart" d="M25-9l1 8l-5-7Z" /><circle className="auge" cx={22} cy={-14} r={1.9} />
    </g>
  );
}
/** Plätze der Tiere: gleichmäßig über die Weide verteilt, die Kästchen in der Mitte zuerst */
function plaetze(felder: readonly number[], spalten: number, n: number): number[] {
  const mitte = [0, 1].map((k) => felder.reduce((s, i) => s + (k ? Math.floor(i / spalten) : i % spalten), 0) / felder.length), weit = (i: number, x: number, y: number) => Math.hypot((i % spalten) - x, Math.floor(i / spalten) - y);
  const out: number[] = [];
  while (out.length < Math.min(n, felder.length)) {
    const wert = (i: number) => (out.length ? Math.min(...out.map((j) => weit(i, j % spalten, Math.floor(j / spalten)))) : -weit(i, mitte[0], mitte[1]));
    out.push(felder.filter((i) => !out.includes(i)).reduce((a, i) => (wert(i) > wert(a) + 1e-9 ? i : a)));
  }
  return out;
}
const Latte = ({ s, klasse }: { s: Stueck; klasse: string }) => <g className={`latte ${klasse}`}><line x1={s.von[0] * E} y1={s.von[1] * E} x2={s.bis[0] * E} y2={s.bis[1] * E} /><line className="hell" x1={s.von[0] * E} y1={s.von[1] * E} x2={s.bis[0] * E} y2={s.bis[1] * E} /></g>;

export default function WeideAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<WeideBrett>) {
  const { spalten, zeilen, wasser, mauer, herden } = brett, spielt = !!onStand, t = useAblauf(), [tier, setTier] = useState(1);
  const zug = useRef<{ farben: number[]; mit: number; geaendert: boolean } | null>(null);
  const faerbe = (i: number) => {
    const z = zug.current!;
    if (wasser.includes(i) || z.farben[i] === z.mit) return;
    // Löschen nimmt nur die gewählte Herde weg
    if (z.mit === 0 && z.farben[i] !== tier) return;
    z.farben = z.farben.map((f, j) => (j === i ? z.mit : f));
    onStand?.({ art: "weide", farben: z.farben }, z.geaendert);
    z.geaendert = true;
  };
  const { svg, zeiger, feld } = useZellen({
    spalten, zeilen, spielt, erstes: Array.from({ length: spalten * zeilen }, (_, i) => i).find((i) => !wasser.includes(i)),
    beginn: (i) => { zug.current = { farben: stand.farben, mit: stand.farben[i] === tier ? 0 : tier, geaendert: false }; faerbe(i); },
    weiter: faerbe, ende: () => { zug.current = null; },
  });
  const zaun = zaunVon(brett, stand.farben), zuviel = zaun.length - brett.zaun, reicht = zuviel <= 0, felder = [1, 2].map((f) => stand.farben.flatMap((g, i) => (g === f ? [i] : [])));
  // hinter dem Rand der Wiese ist das Tier ganz weg, sonst steht es neben der Weide
  const amRand = ({ innen, nach }: Stueck) => { const u = (innen % spalten) + nach[0], v = Math.floor(innen / spalten) + nach[1]; return u < 0 || v < 0 || u >= spalten || v >= zeilen; };
  const gebaut = t === null ? zaun.length : Math.round(teil(t, 0, 0.5) * Math.min(zaun.length, brett.zaun)), da = t === null ? 0 : teil(t, 0.4, 0.6), loch = !reicht && t !== null ? zaun[brett.zaun] : null, raus = loch ? teil(t!, 0.6, 1) * (amRand(loch) ? 1.35 : 0.92) : 0;
  const x = (i: number) => i % spalten, y = (i: number) => Math.floor(i / spalten), nass = new Set(wasser);
  const tiere = felder.flatMap((f, k) => (f.length ? plaetze(f, spalten, t === null ? 1 : Math.max(1, Math.min(6, Math.round(f.length / 3)))).map((i, n) => ({ i, art: k + 1, n })) : []));
  // wer neben dem Loch steht, geht
  const laeufer = loch ? stand.farben[loch.innen] : 0;
  return (
    <div className="knb knb-weide" style={masse(spalten + 2 * RAND, zeilen + MAUER + RAND, spielt || imSpiel ? 56 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`${-RAND * E} ${-MAUER * E} ${(spalten + 2 * RAND) * E} ${(zeilen + MAUER + RAND) * E}`} role="group" aria-label={`Wiese mit ${spalten} Spalten und ${zeilen} Zeilen. Zaun ${zaun.length} von ${brett.zaun}.`} {...zeiger}>
        <rect className="wiese" x={0} y={0} width={spalten * E} height={zeilen * E} />
        {stand.farben.map((f, i) => f > 0 && <g key={i} transform={`translate(${x(i) * E} ${y(i) * E})`}><rect className={`gras g${f}`} width={E} height={E} />{f === 1 ? <path className="halm" d="M20 34l4-13l4 13M70 82l4-13l4 13" /> : <g className="bluete"><circle cx={24} cy={27} r={5} /><circle cx={76} cy={76} r={5} /></g>}</g>)}
        <path className="raster" d={Array.from({ length: spalten + 1 }, (_, k) => `M${k * E} 0V${zeilen * E}`).join("") + Array.from({ length: zeilen + 1 }, (_, k) => `M0 ${k * E}H${spalten * E}`).join("")} />
        <g className="see">
          {wasser.map((i) => <g key={i}><rect x={x(i) * E + 3} y={y(i) * E + 3} width={94} height={94} rx={26} />{nass.has(i + 1) && x(i) < spalten - 1 && <rect x={x(i) * E + 50} y={y(i) * E + 3} width={100} height={94} />}{nass.has(i + spalten) && <rect x={x(i) * E + 3} y={y(i) * E + 50} width={94} height={100} />}</g>)}
          {wasser.map((i) => <path key={`w${i}`} d={`M${x(i) * E + 24} ${y(i) * E + 40}q9-9 18 0t18 0t18 0M${x(i) * E + 34} ${y(i) * E + 64}q8-8 16 0t16 0`} />)}
        </g>
        {mauer.map((k) => <g key={k} className="mauer" transform={`translate(${k * E} -30)`}><rect width={E} height={30} /><path d="M0 15H100M50 0V15M25 15V30M75 15V30M0 0V15M100 0V15" /></g>)}
        {tiere.map(({ i, art, n }) => <g key={`${art}${n}`} className="tier" opacity={(n === 0 && t === null ? 1 : da) * (loch && laeufer === art && n === 0 ? 0 : 1)} transform={`translate(${x(i) * E + 50} ${y(i) * E + 50 - 14 * Math.sin(Math.PI * da) * (t === null ? 0 : 1)}) scale(${n % 2 ? -1.15 : 1.15} 1.15)`}><Tier art={art} /></g>)}
        {zaun.map((s, k) => (k < gebaut || (t !== null && k < brett.zaun)) && <g key={k} opacity={k < gebaut ? 1 : 0.18}><Latte s={s} klasse={t === null && !reicht ? "zuviel" : ""} /></g>)}
        {zaun.flatMap((s, k) => (k < gebaut ? [s.von, s.bis] : [])).map(([a, c], k) => <circle key={k} className={"pfosten" + (t === null && !reicht ? " zuviel" : "")} cx={a * E} cy={c * E} r={9} />)}
        {t !== null && !reicht && zaun.slice(brett.zaun).map((s, k) => <line key={k} className="loch" x1={s.von[0] * E} y1={s.von[1] * E} x2={s.bis[0] * E} y2={s.bis[1] * E} style={{ opacity: teil(t, 0.45, 0.6) }} />)}
        {loch && da > 0 && <g className="tier" opacity={da} transform={`translate(${(x(loch.innen) + 0.5 + loch.nach[0] * raus) * E} ${(y(loch.innen) + 0.5 + loch.nach[1] * raus) * E - 6 * Math.abs(Math.sin(raus * 4 * Math.PI))}) scale(${loch.nach[0] < 0 ? -1.15 : 1.15} 1.15)`}><Tier art={laeufer} /></g>}
        {stand.farben.map((f, i) => !nass.has(i) && <rect key={`t${i}`} {...feld(i)} className="feld" x={x(i) * E + 5} y={y(i) * E + 5} width={90} height={90} rx={8} aria-label={`Zeile ${y(i) + 1}, Spalte ${x(i) + 1}, ${f ? (herden === 1 ? "Weide" : TIERE[f]) : "Wiese"}`} />)}
      </svg>
      {(spielt || imSpiel) && (
        <div className={"knb-weidefuss" + (spielt ? "" : " aus")}>
          {herden === 2 ? [1, 2].map((f) => (
            <button key={f} type="button" className={"knb-wahl" + (tier === f ? " an" : "")} aria-pressed={tier === f} onClick={() => setTier(f)} data-keep-enter><svg viewBox="-32 -32 64 58" aria-hidden="true"><Tier art={f} /></svg>{TIERE[f]} {anzahl(stand.farben, f)}</button>
          )) : <p className="knb-noch">{!reicht && t === null ? `${zuviel} Stück Zaun zu viel.` : "Wischen färbt, noch einmal wischen löscht."}</p>}
        </div>
      )}
    </div>
  );
}
