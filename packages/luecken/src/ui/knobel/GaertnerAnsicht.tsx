// Ansicht der Brettart „gaertner“: oben die Teiche, unten der Plan mit einem Feld je Tag. Teich antippen und Tage antippen, oder den Teich auf den Tag
// ziehen. Nach „Prüfen“ laufen die Tage ab: tagsüber schneidet der Gärtner, nachts wachsen die Seerosen, bis ein Teich zu ist.
import { type KeyboardEvent, useState } from "react";
import { bestand, type GaertnerBrett, TEICHNAMEN, verlauf, wuchsText } from "../../content/knobel/art-gaertner";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { type Stelle, useFinger } from "./finger";
import "./gaertner.css";
import "./ebenenteile.css";

const B = 366, FUSS = 38;
/** Plätze der Seerosen im Teich, Halbachsen 1: gleichmäßig verteilt, von einer Stelle aus */
const BLAETTER = Array.from({ length: 34 }, (_, i): [number, number, number] => { const r = Math.sqrt((i + 0.5) / 34) * 0.9, w = i * 2.39996; return [0.12 * (1 - r) + r * Math.cos(w), r * Math.sin(w), (i * 77) % 360]; });

function Teich({ x, y, b, h, share, voll }: { x: number; y: number; b: number; h: number; share: number; voll: boolean }) {
  const n = voll ? 34 : Math.max(1, Math.min(33, Math.round(share * 34)));
  return (
    <g transform={`translate(${x} ${y})`} className={"teich" + (voll ? " voll" : "")}>
      <ellipse className="ufer" rx={b + 4} ry={h + 4} /><ellipse className="wasser" rx={b} ry={h} />
      {n < 18 && <path className="welle" d={`M${-b * 0.55} ${h * 0.45}q6-5 12 0t12 0M${b * 0.1} ${-h * 0.5}q6-5 12 0t12 0`} />}
      {BLAETTER.slice(0, n).map(([u, v, w], i) => <g key={i} transform={`translate(${(u * b * 0.96).toFixed(1)} ${(v * h * 0.94).toFixed(1)}) rotate(${w})`}><path className="blatt" d="M0 0L6.6-2.6A7.4 7.4 0 1 0 6.6 2.6Z" />{i % 5 === 1 && <circle className="bluete" r={2.8} />}</g>)}
    </g>
  );
}

export default function GaertnerAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<GaertnerBrett>) {
  const { teiche, tage, frei } = brett, spielt = !!onStand, t = useAblauf(), vier = teiche.length > 3, [wahl, setWahl] = useState(0), [zieht, setZieht] = useState<{ i: number; x: number; y: number } | null>(null);
  const kb = vier ? 179 : 118, kh = vier ? 98 : 164, karte = (i: number): [number, number] => (vier ? [(i % 2) * (kb + 8), Math.floor(i / 2) * (kh + 8)] : [i * (kb + 6), 0]);
  const oben = (vier ? 2 * kh + 8 : kh) + 16, je = tage / 2, fb = (B - 5 * (je - 1)) / je, fh = 54, platz = (d: number): [number, number] => [(d % je) * (fb + 5), oben + Math.floor(d / je) * (fh + 6)], H = oben + 2 * fh + 8;
  const lauf = verlauf(brett, stand.plan), nie = stand.plan.every((p) => p < 0);
  // welcher Tag gerade läuft und wie weit
  const uhr = t === null ? null : Math.min(lauf.tage.length - 1e-6, (t / 0.94) * lauf.tage.length), tag = uhr === null ? null : Math.floor(uhr), phase = uhr === null ? 0 : uhr - tag!, fertig = t !== null && t >= 0.94;
  const menge = (i: number): number => { if (tag === null) return teiche[i].start; const { davor, danach, nacht } = lauf.tage[tag]; return phase < 0.3 ? davor[i] + (danach[i] - davor[i]) * teil(phase, 0, 0.3) : danach[i] * (nacht[i] / danach[i]) ** teil(phase, 0.4, 0.95); };
  const zu = (i: number) => fertig && lauf.voll === i;
  const setze = (d: number, i: number) => { if (d + 1 === frei) return; onStand?.({ art: "gaertner", plan: stand.plan.map((p, k) => (k === d ? i : p)) }); };
  const trifft = (p: Stelle, wo: (i: number) => [number, number], n: number, b: number, h: number, rand: number) => Array.from({ length: n }, (_, i) => i).find((i) => { const [x, y] = wo(i); return p.x >= x - rand && p.x <= x + b + rand && p.y >= y - rand && p.y <= y + h + rand; });
  const tippTag = (d: number) => setze(d, stand.plan[d] === wahl ? -1 : wahl);
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { const i = trifft(p, karte, teiche.length, kb, kh, 0); if (i !== undefined) { setWahl(i); setZieht({ i, x: p.x, y: p.y }); } },
    fahr: (p) => setZieht((z) => z && { ...z, x: p.x, y: p.y }),
    hoch: (p) => { const d = trifft(p, platz, tage, fb, fh, 2.5); if (zieht) { if (d !== undefined) setze(d, zieht.i); } else if (d !== undefined && !p.weit) tippTag(d); setZieht(null); },
    ab: () => setZieht(null),
  });
  const ziel = zieht ? trifft({ ...zieht, je: 1, weit: true, finger: true }, platz, tage, fb, fh, 2.5) : undefined;
  const taste = (tun: () => void) => (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); tun(); } }, geplant = stand.plan.filter((p) => p >= 0).length + (frei && !nie ? 1 : 0);
  return (
    <div className="knb knb-gaertner" style={masse(B / 40, (H + 2) / 40, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`-1 -1 ${B + 2} ${H + 2}`} role="group" aria-label={`${teiche.length} Teiche und ein Plan für ${tage} Tage.`} {...griff}>
        {teiche.map((d, i) => {
          const [x, y] = karte(i), wort = wuchsText(d.faktor).split(" "), halb = wort.length > (vier ? 2 : 3) ? 2 : 1, m = menge(i), an = spielt && wahl === i, tx = vier ? 98 : kb / 2;
          return (
            <g key={i} transform={`translate(${x} ${y})`} className={`karte${an ? " an" : ""}${zu(i) ? " zu" : ""}`} {...(spielt ? { role: "button", tabIndex: 0, "aria-pressed": an, onKeyDown: taste(() => setWahl(i)) } : {})} aria-label={`Teich ${TEICHNAMEN[i]}, ${d.groesse} Quadratmeter, ${wuchsText(d.faktor)}, am Anfang ${d.start}`}>
              <rect className="feld" width={kb} height={kh} rx={12} />
              {vier ? <Teich x={50} y={57} b={40} h={28} share={m / d.groesse} voll={zu(i)} /> : <Teich x={kb / 2} y={66} b={46} h={27} share={m / d.groesse} voll={zu(i)} />}
              <g className={`marke m${i}`} transform="translate(17 17)"><circle r={12} /><text y={0.5}>{TEICHNAMEN[i]}</text></g>
              <text className="gross" x={vier ? tx : kb / 2 + 12} y={vier ? 21 : 22} style={{ textAnchor: vier ? "start" : "middle" }}>{d.groesse} m²</text>
              <text className="wuchs" x={tx} y={vier ? 39 : 118} style={{ textAnchor: vier ? "start" : "middle" }}><tspan x={tx}>{wort.slice(0, halb).join(" ")}</tspan><tspan x={tx} dy={15}>{wort.slice(halb).join(" ")}</tspan></text>
              <text className={"menge" + (tag === null ? "" : " jetzt")} x={tx} y={vier ? 73 : 154} style={{ textAnchor: vier ? "start" : "middle" }}>{tag === null ? <><tspan x={tx}>{vier ? "am Anfang" : `am Anfang ${zahl(d.start)} m²`}</tspan>{vier && <tspan x={tx} dy={15}>{zahl(d.start)} m²</tspan>}</> : <tspan x={tx} dy={vier ? 9 : 0}>{bestand(m, d.groesse)} m²</tspan>}</text>
            </g>
          );
        })}
        {stand.plan.map((p, d) => {
          const [x, y] = platz(d), ruht = d + 1 === frei, jetzt = tag === d && !fertig, kaputt = fertig && lauf.voll !== null && d === lauf.tage.length - 1, gut = t !== null && (d < tag! || (fertig && !kaputt && d <= tag!));
          return (
            <g key={d} transform={`translate(${x} ${y})`} className={`tag${ruht ? " ruht" : ""}${jetzt ? " jetzt" : ""}${jetzt && phase > 0.4 ? " nacht" : ""}${kaputt ? " kaputt" : ""}${gut ? " gut" : ""}${ziel === d && !ruht ? " ziel" : ""}`} {...(spielt && !ruht ? { role: "button", tabIndex: 0, onKeyDown: taste(() => tippTag(d)) } : {})} aria-label={`Tag ${d + 1}: ${ruht ? "frei" : p < 0 ? "noch kein Teich" : `Teich ${TEICHNAMEN[p]}`}`}>
              <rect className="feld" width={fb} height={fh} rx={9} />
              <text className="nr" x={7} y={14}>{d + 1}</text>
              {jetzt && phase > 0.4 && <path className="mond" transform={`translate(${fb - 13} 12)`} d="M2-6a6.5 6.5 0 1 0 5 8a5.6 5.6 0 0 1-5-8Z" />}
              {ruht ? <text className="freiwort" x={fb / 2} y={fh / 2 + 9}>frei</text> : p >= 0 && <g className={`marke m${p}`} transform={`translate(${fb / 2} ${fh / 2 + 5})`}><circle r={15.5} /><text y={0.5}>{TEICHNAMEN[p]}</text></g>}
              {kaputt && <path className="kreuz" d={`M${fb - 17} 6l10 10m0-10l-10 10`} />}
            </g>
          );
        })}
        {zieht && <g className={`marke m${zieht.i} fliegt`} transform={`translate(${zieht.x} ${zieht.y - 14})`}><circle r={18} /><text y={0.5}>{TEICHNAMEN[zieht.i]}</text></g>}
      </svg>
      {(spielt || imSpiel) && <div className={"knb-gaertnerfuss" + (spielt ? "" : " aus")}><p className="knb-noch">{nie ? "Teich antippen, dann Tage antippen." : `Tag ${geplant} von ${tage} geplant`}</p></div>}
    </div>
  );
}
const zahl = (n: number) => String(n).replace(".", ",");
