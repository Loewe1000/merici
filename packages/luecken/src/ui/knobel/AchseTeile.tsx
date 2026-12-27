// Nullstellen auf der x-Achse setzen: antippen setzt eine auf die nächste ganze Stelle, ziehen verschiebt sie, darunter ein Schritt nach links oder rechts und
// wegnehmen. Die gewählte nochmal antippen setzt eine zweite darauf, gleiche liegen übereinander. Für „Durch die Ringe“ und „Schief gewachsen“.
import { useRef, useState, type ReactNode } from "react";
import { RAND } from "../../content/knobel/nullstellen";
import { zahl } from "../../content/knobel/profil";
import { useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { Schieber } from "./Schieber";
import { useTasten } from "./useZiehen";
import "./achse.css";

export const AW = 366, AS = 20.6;
export const achseX = (x: number): number => AW / 2 + x * AS;
/** Kurve als Pfad: hoehe in px über der Achse, nach oben und unten gekappt */
export function kurvenPfad(hoehe: (x: number) => number, y0: number, bis = 8.75, von = -8.75, kappe = 400): string {
  const n = Math.max(2, Math.round((bis - von) * 14));
  return bis <= von ? "" : `M${Array.from({ length: n + 1 }, (_, i) => { const x = von + ((bis - von) * i) / n; return `${achseX(x).toFixed(1)},${(y0 - Math.max(-kappe, Math.min(kappe, hoehe(x)))).toFixed(1)}`; }).join("L")}`;
}

export function useAchse({ spielt, eigene, hoechstens, gib, voll }: { spielt: boolean; eigene: readonly number[]; hoechstens: number; gib: (l: number[], mit?: boolean) => void; /** Satz, wenn keine mehr dazu geht */ voll: string }) {
  const [gewaehlt, setWahl] = useState<number | null>(null), [zieht, setZieht] = useState(false), zug = useRef<{ i: number; schon: boolean; /** war schon gewählt */ nochmal?: boolean } | null>(null), [hinweis, sag] = useHinweis(eigene.join(","));
  const wahl = spielt && gewaehlt !== null && gewaehlt < eigene.length ? gewaehlt : null, klemme = (x: number) => Math.max(-RAND, Math.min(RAND, Math.round(x)));
  const setze = (i: number, x: number, mit = false) => { const n = klemme(x); if (eigene[i] === n) return false; gib(eigene.map((y, k) => (k === i ? n : y)), mit); return true; };
  const wo = (p: Stelle) => (p.x - AW / 2) / AS;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const x = wo(p), weit = (i: number) => Math.abs(eigene[i] - x), nah = eigene.map((_, i) => i).filter((i) => weit(i) < 0.75).sort((a, b) => Number(b === wahl) - Number(a === wahl) || weit(a) - weit(b))[0];
      if (nah !== undefined) { zug.current = { i: nah, schon: false, nochmal: nah === wahl }; setWahl(nah); setZieht(true); return; }
      if (eigene.length >= hoechstens) { zug.current = null; sag(voll); return; }
      gib([...eigene, klemme(x)]); zug.current = { i: eigene.length, schon: true }; setWahl(eigene.length); setZieht(true);
    },
    fahr: (p) => { const z = zug.current; if (z && p.weit && z.i < eigene.length && setze(z.i, wo(p), z.schon)) z.schon = true; },
    hoch: (p) => {
      const z = zug.current;
      zug.current = null; setZieht(false);
      // die gewählte nochmal antippen: eine zweite auf dieselbe Stelle
      if (z?.nochmal && !p.weit && z.i < eigene.length) { if (eigene.length >= hoechstens) sag(voll); else { gib([...eigene, eigene[z.i]]); setWahl(eigene.length); } }
    },
    ab: () => { zug.current = null; setZieht(false); },
  });
  const nimm = (i: number) => { gib(eigene.filter((_, k) => k !== i)); setWahl(null); };
  const schritt = (d: number) => (wahl === null || Math.abs(eigene[wahl] + d) > RAND ? null : () => { setze(wahl, eigene[wahl] + d); });
  useTasten(spielt, (taste) => {
    if (wahl === null) return false;
    if (taste === "ArrowLeft" || taste === "ArrowRight") { schritt(taste === "ArrowLeft" ? -1 : 1)?.(); return true; }
    if (taste === "Backspace" || taste === "Delete") { nimm(wahl); return true; }
    return false;
  });
  const leiste: ReactNode = wahl === null ? undefined : <Schieber name={`Nullstelle bei ${zahl(eigene[wahl])}`} links={schritt(-1)} rechts={schritt(1)} weg={() => nimm(wahl)}><i>x</i> = {zahl(eigene[wahl])}</Schieber>;
  return { svg, griff: spielt ? griff : {}, wahl, zieht, hinweis, leiste };
}

/** x-Achse mit allen ganzen Stellen */
export const Achse = ({ y0, oben, unten }: { y0: number; oben: number; unten: number }) => (
  <g className="ac-achse">
    <path className="gitter" d={Array.from({ length: 2 * RAND + 1 }, (_, i) => `M${achseX(i - RAND)},${oben}V${unten}`).join("")} />
    <path className="linie" d={`M4,${y0}H${AW - 4}m-7,-4l7,4l-7,4M${achseX(0)},${unten}V${oben}m-4,7l4,-7l4,7`} />
    {Array.from({ length: 2 * RAND + 1 }, (_, i) => i - RAND).map((n) => <path key={n} className="strich" d={`M${achseX(n)},${y0 - 4}v8`} />)}
  </g>
);
/** Zahlen unter der Achse, über dem Graphen zu zeichnen: ein heller Saum hält sie lesbar. Die 0 steht links neben der y-Achse */
export const Achszahlen = ({ y0 }: { y0: number }) => <g className="ac-zahlen">{Array.from({ length: 2 * RAND + 1 }, (_, i) => i - RAND).map((n) => <text key={n} x={achseX(n) - (n ? (n < 0 ? 2 : 0) : 7)} y={y0 + 17}>{zahl(n)}</text>)}</g>;
/** Nullstellen als Steckköpfe; gleiche liegen übereinander, über allem, was dort schon sitzt */
export function Steckkoepfe({ eigene, schon = [], y0, wahl, zieht }: { eigene: readonly number[]; schon?: readonly number[]; y0: number; wahl: number | null; zieht: boolean }) {
  return <>{eigene.map((x, i) => { const hoch = eigene.slice(0, i).filter((y) => y === x).length + (schon.includes(x) ? 1 : 0), y = y0 - hoch * 14; return (
    <g key={i} className={"ac-kopf" + (wahl === i ? " gewaehlt" : "")}><circle cx={achseX(x)} cy={y} r={7.5} />{wahl === i && zieht && <g className="ac-blase" transform={`translate(${Math.max(26, Math.min(AW - 26, achseX(x)))} ${y - 46})`}><rect x={-22} y={-14} width={44} height={28} rx={9} /><text>{zahl(x)}</text></g>}</g>
  ); })}</>;
}
