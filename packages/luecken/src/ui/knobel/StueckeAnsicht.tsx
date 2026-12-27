// Schatzkarte zerteilen: Stück wählen, Kästchen antippen oder wischen. Nach „Prüfen“ legen sich die Stücke nacheinander auf Stück 1, bis zum ersten,
// das nicht passt, und gehen dann zurück.
import { useMemo, useRef, useState } from "react";
import { aufeinander, deckungsgleich, grenzen, verlege, type Lage8 } from "../../content/knobel/deckung";
import { inKarte, STUECKNAMEN, stueckZellen, type StueckeBrett } from "../../content/knobel/art-stuecke";
import type { Zelle } from "../../content/knobel";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./stuecke.css";

const KOPF = 0.42, RAND = 0.12;

/** Truhe in der Mitte eines Kästchens */
const Truhe = ({ x, y }: { x: number; y: number }) => (
  <g className="truhe" transform={`translate(${x * E + 50} ${y * E + 52})`}>
    <path className="holz" d="M-27 -4V20Q-27 24 -23 24H23Q27 24 27 20V-4Z" /><path className="deckel" d="M-27 -4Q-27 -24 -10 -24H10Q27 -24 27 -4Z" />
    <path className="band" d="M-15 -23V24M15 -23V24M-27 -4H27" /><rect className="schloss" x={-7} y={-10} width={14} height={15} rx={3} />
  </g>
);
function reise(zellen: readonly Zelle[], [k, dx, dy]: Lage8, t: number): string {
  const r = grenzen(zellen), mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2, [zx, zy] = verlege([k, dx, dy], [mx, my]);
  const dreh = [0, 90, 180, -90][k % 4] * t;
  return `translate(${(mx + 0.5 + (zx - mx) * t) * E} ${(my + 0.5 + (zy - my) * t) * E}) rotate(${dreh}) scale(${k >= 4 ? 1 - 2 * t : 1} 1) translate(${-(mx + 0.5) * E} ${-(my + 0.5) * E})`;
}

export default function StueckeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<StueckeBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), spielt = !!onStand, { spalten, zeilen } = brett, n = spalten * zeilen;
  const [farbe, setFarbe] = useState(1), malt = useRef<{ farbe: number; farben: number[] } | null>(null);
  const setze = (i: number, mit: boolean) => {
    const m = malt.current!;
    if (!inKarte(brett, i) || m.farben[i] === m.farbe) return;
    m.farben = m.farben.map((f, j) => (j === i ? m.farbe : f));
    onStand?.({ art: "stuecke", farben: m.farben }, mit);
  };
  const { svg, zeiger, feld } = useZellen({
    spalten, zeilen, spielt, erstes: Array.from({ length: n }, (_, i) => i).find((i) => inKarte(brett, i)),
    beginn: (i) => { if (!inKarte(brett, i)) return false; malt.current = { farbe: stand.farben[i] === farbe ? 0 : farbe, farben: stand.farben }; setze(i, false); },
    weiter: (i) => setze(i, true),
  });
  const teile = useMemo(() => Array.from({ length: brett.stuecke }, (_, k) => stueckZellen(brett, stand.farben, k + 1)), [brett, stand]);
  /** so viele Stücke wandern: bis zum ersten, das nicht passt */
  const zuege = useMemo(() => {
    if (!ablauf || teile.some((z) => !z.length)) return [];
    const falsch = teile.findIndex((z) => !deckungsgleich(teile[0], z));
    return teile.slice(1, falsch < 0 ? undefined : falsch + 1).map((z) => aufeinander(teile[0], z).lage);
  }, [ablauf, teile]);
  const wegVon = (k: number) => { if (t === null || !zuege[k - 1]) return 0; const je = 0.66 / zuege.length; return teil(t, 0.03 + (k - 1) * je, 0.03 + k * je) - teil(t, 0.88, 1); };
  const anders = (i: number, j: number, innen: boolean) => !innen || !inKarte(brett, j) || stand.farben[j] !== stand.farben[i];
  const rand = (z: readonly Zelle[]) => z.flatMap(([x, y]) => {
    const i = y * spalten + x, px = x * E, py = y * E;
    return [anders(i, i - 1, x > 0) ? `M${px} ${py}v${E}` : "", anders(i, i + 1, x < spalten - 1) ? `M${px + E} ${py}v${E}` : "", anders(i, i - spalten, y > 0) ? `M${px} ${py}h${E}` : "", anders(i, i + spalten, y < zeilen - 1) ? `M${px} ${py + E}h${E}` : ""];
  }).join("");
  const karte = Array.from({ length: n }, (_, i): [number, Zelle] => [i, [i % spalten, Math.floor(i / spalten)]]).filter(([i]) => inKarte(brett, i));
  const schatz = ([x, y]: Zelle) => brett.schaetze.some((s) => s[0] === x && s[1] === y);
  // das wandernde Stück liegt oben
  const reihe = teile.map((_, k) => k).sort((a, b) => Number(wegVon(a) > 0) - Number(wegVon(b) > 0) || a - b);
  return (
    <div className="knb knb-stuecke" style={masse(spalten + KOPF + RAND, zeilen + KOPF + RAND, spielt || imSpiel ? 64 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`${-KOPF * E} ${-KOPF * E} ${(spalten + KOPF + RAND) * E} ${(zeilen + KOPF + RAND) * E}`} role="group" aria-label={`Karte aus ${karte.length} Kästchen mit ${brett.schaetze.length} Schätzen`} {...zeiger}>
        <g className="zahlen" aria-hidden="true">
          {Array.from({ length: spalten }, (_, x) => <text key={`x${x}`} x={(x + 0.5) * E} y={-15}>{x + 1}</text>)}
          {Array.from({ length: zeilen }, (_, y) => <text key={`y${y}`} x={-22} y={(y + 0.5) * E + 9}>{y + 1}</text>)}
        </g>
        {karte.map(([i, [x, y]]) => <rect key={i} className="papier" x={x * E} y={y * E} width={E} height={E} />)}
        <path className="kartenrand" d={karte.map(([i, [x, y]]) => [x > 0 && inKarte(brett, i - 1) ? "" : `M${x * E} ${y * E}v${E}`, x < spalten - 1 && inKarte(brett, i + 1) ? "" : `M${(x + 1) * E} ${y * E}v${E}`, y > 0 && inKarte(brett, i - spalten) ? "" : `M${x * E} ${y * E}h${E}`, y < zeilen - 1 && inKarte(brett, i + spalten) ? "" : `M${x * E} ${(y + 1) * E}h${E}`].join("")).join("")} />
        {karte.filter(([i, z]) => !stand.farben[i] && schatz(z)).map(([i, [x, y]]) => <Truhe key={i} x={x} y={y} />)}
        {reihe.map((k) => {
          const weit = wegVon(k);
          return (
            <g key={k} className={`stueck s${k + 1}` + (weit > 0 ? " fliegt" : "")} transform={weit > 0 ? reise(teile[k], zuege[k - 1], weit) : undefined}>
              {teile[k].map(([x, y]) => <g key={`${x}-${y}`}><rect className="farbe" x={x * E} y={y * E} width={E} height={E} />{schatz([x, y]) && <Truhe x={x} y={y} />}<text className="nr" x={x * E + 17} y={y * E + 29}>{k + 1}</text></g>)}
              <path className="rand" d={rand(teile[k])} />
            </g>
          );
        })}
        {(t === null || t >= 1) && karte.map(([i, [x, y]]) => (
          <rect key={`t${i}`} {...feld(i)} className="feld" x={x * E + 3} y={y * E + 3} width={E - 6} height={E - 6} rx={6} aria-label={`Reihe ${y + 1}, Spalte ${x + 1}, ${schatz([x, y]) ? "Schatz, " : ""}${stand.farben[i] ? `Stück ${stand.farben[i]}` : "noch kein Stück"}`} />
        ))}
      </svg>
      {(spielt || imSpiel) && (
        <div className={"knb-fuss" + (spielt ? "" : " aus")} role="group" aria-label="Stück wählen">
          {teile.map((_, k) => (
            <button key={k} type="button" className={"knb-wahl" + (farbe === k + 1 ? " an" : "")} aria-pressed={farbe === k + 1} aria-label={`Stück ${k + 1}, ${STUECKNAMEN[k]}`} onClick={() => setFarbe(k + 1)} data-keep-enter>
              <i className={`tupfer s${k + 1}`} aria-hidden="true">{k + 1}</i>{STUECKNAMEN[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
