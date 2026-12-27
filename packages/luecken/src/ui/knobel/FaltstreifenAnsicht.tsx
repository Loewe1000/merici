// Papierstreifen mit Käfern: Stelle antippen oder die Linie ziehen (springt auf ganze Zahlen), dann knicken. Der linke Teil klappt nach rechts, die
// Knickstelle wird zur neuen 0. Oben stehen klein die Streifen vor den bisherigen Knicken. Nach „Prüfen“ laufen alle Knicke noch einmal ab.
import { useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { bereich, type FaltstreifenBrett, mitMinus, nach, RAND, spinneTrifft, stellenNach } from "../../content/knobel/art-faltstreifen";
import { useGleiten } from "./gleiten";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import { Halteknopf, useMasse } from "./ZahlenPult";
import "./faltstreifen.css";

const Kaefer = ({ nr, r }: { nr: number; r: number }) => {
  const punkte = [[[0, 1]], [[-4, 0], [4, 3]], [[-4, -1], [4, -1], [0, 5]], [[-4, -2], [4, -2], [-4, 4], [4, 4]], [[-4.5, -2], [4.5, -2], [0, 1.5], [-4.5, 5], [4.5, 5]], [[-4.5, -3], [4.5, -3], [-5, 1], [5, 1], [-4, 5.5], [4, 5.5]]][nr % 6];
  return <g className="kaefer" transform={`scale(${r / 12})`}><path className="bein" d="M-10 -2L-13 -4M-10.5 2H-14M-10 6L-13 8M10 -2L13 -4M10.5 2H14M10 6L13 8" /><circle className="kopf" cy={-8} r={5} /><ellipse className="panzer" cy={1.5} rx={10.5} ry={10} /><path className="naht" d="M0 -8V11.5" />{punkte.map(([x, y], i) => <circle key={i} className="punkt" cx={x} cy={y} r={2} />)}</g>;
};
const Spinne = ({ r }: { r: number }) => <g className="spinne" transform={`scale(${r / 12})`}><path d="M-5 -3C-9 -9 -12 -8 -13 -4M-6 0C-10 -3 -14 -1 -14 3M-6 3C-10 3 -13 6 -13 9M-4 6C-7 8 -9 11 -8 14M5 -3C9 -9 12 -8 13 -4M6 0C10 -3 14 -1 14 3M6 3C10 3 13 6 13 9M4 6C7 8 9 11 8 14" /><circle cy={3} r={7} /><circle cy={-5} r={4.4} /><circle className="auge" cx={-1.7} cy={-6} r={1.1} /><circle className="auge" cx={1.7} cy={-6} r={1.1} /></g>;
const Blatt = ({ r }: { r: number }) => <g className="blatt" transform={`scale(${r / 12})`}><path d="M-13 3C-9 -7 6 -9 14 0C8 9 -6 11 -13 3Z" /><path className="ader" d="M-17 5C-9 2 4 1 10 0.5" /></g>;

export default function FaltstreifenAnsicht({ brett, stand, onStand, stellen }: BrettProps<FaltstreifenBrett>) {
  const spielt = !!onStand, t = useAblauf(), { knicke } = stand, n = knicke.length, [von, bis] = papierRand(knicke, n), offen = spielt && n < brett.knicke;
  // beim Zurücknehmen klappt der letzte Knick wieder auf: dafür bleibt er gemerkt
  const gemerkt = useRef<number[]>([]);
  if (knicke.length >= gemerkt.current.length || knicke.some((k, i) => k !== gemerkt.current[i])) gemerkt.current = [...knicke];
  const [g] = useGleiten([n], 0.55), weit = t === null ? g : t >= 1 ? n : t < 0.06 ? n - n * teil(t, 0, 0.06) : Math.min(n, Math.floor(((t - 0.06) / 0.84) * n) + teil((((t - 0.06) / 0.84) * n) % 1, 0.12, 0.8)), i = Math.min(Math.floor(weit), gemerkt.current.length), z = weit - i, folge = gemerkt.current;
  const [marke, setMarke] = useState<{ bei: number; wo: number } | null>(null), wo = offen && marke?.bei === n ? marke.wo : null, [zieht, setZieht] = useState(false);
  const setze = (w: number) => setMarke({ bei: n, wo: Math.max(von, Math.min(bis, w)) });
  const knick = () => { if (wo !== null) { onStand?.({ art: "faltstreifen", knicke: [...knicke, wo] }); setMarke(null); } };
  const schritt = (um: number) => setze(wo === null ? Math.round((von + bis) / 2) : wo + um);
  useTasten(offen, (taste) => { if (taste === "ArrowLeft" || taste === "ArrowRight") { schritt(taste === "ArrowLeft" ? -1 : 1); return true; } if (taste === " " && wo !== null) { knick(); return true; } return false; });
  const [feld, { b, h }] = useMasse<HTMLDivElement>(366, 160), u = b / (2 * RAND + 2.2), links = 1.1 * u, r = Math.min(u * 0.94, h * 0.13, 30), papier = Math.min(46, Math.max(26, h * 0.2)), boden = h - Math.max(20, h * 0.14) - papier, schrift = Math.min(24, Math.max(13, u * 0.92));
  const min = i === 0 ? -RAND : 0, k = z > 0 ? folge[i] : 0, px = (x: number) => links + (x - min) * u, stellenJetzt = brett.kaefer.map((x) => nach(x, folge, i)), spinne = brett.spinne === undefined ? null : nach(brett.spinne, folge, i), [links0, rechts] = papierRand(folge, i);
  const zeiger = (e: PointerEvent) => { const f = e.currentTarget.getBoundingClientRect(); setze(Math.round((n ? 0 : -RAND) + (e.clientX - f.left - links) / u)); };
  const hub = Math.min(r * 1.65, (boden - r * 2.2) / Math.max(1, brett.kaefer.length - 1 + (brett.spinne === undefined ? 0 : 1)));
  // Käfer auf derselben Stelle sitzen übereinander, die Spinne ganz unten
  const stapel = (x: number, bisNr: number) => stellenJetzt.slice(0, bisNr).filter((y) => y === x).length + (spinne === x ? 1 : 0), freude = t !== null && t < 1 ? Math.abs(Math.sin(teil(t, 0.92, 1) * Math.PI)) * 6 * (stellenNach(brett, knicke).length === 1 ? 1 : 0) : 0;
  const teilstueck = (klappt: boolean) => {
    const hier = z > 0, a = px(klappt || !hier ? links0 : Math.max(k, links0)), e = px(klappt ? Math.min(k, rechts) : rechts), dabei = (x: number) => (z > 0 ? (klappt ? x < k : x >= k) : true);
    return (
      <>
        <rect className={"papier" + (klappt && z > 0.5 ? " hinten" : "")} x={a - (hier && !klappt ? 0 : 10)} y={boden} width={e < a ? 0 : e - a + (hier ? 10 : 20)} height={papier} rx={3} />
        {Array.from({ length: 2 * RAND + 1 }, (_, q) => min + q).filter((x) => x >= links0 && x <= rechts && dabei(x)).map((x) => <path key={x} className="strich" d={`M${px(x)} ${boden}v${papier * (x % 4 ? (x % 2 ? 0.18 : 0.3) : 0.42)}`} />)}
        {brett.blatt !== undefined && z === 0 && <g transform={`translate(${px(brett.blatt)} ${boden + papier * 0.62})`} opacity={i === brett.knicke ? 1 : 0.4}><Blatt r={Math.max(r, 13)} /></g>}
        {spinne !== null && dabei(spinne) && <g transform={`translate(${px(spinne)} ${boden - r * 1.1})`}><Spinne r={r} /></g>}
        {stellenJetzt.map((x, nr) => dabei(x) && <g key={nr} transform={`translate(${px(x)} ${boden - r - stapel(x, nr) * hub - freude})`}><Kaefer nr={nr} r={r} /></g>)}
      </>
    );
  };
  const besetzt = new Set([...stellenJetzt, ...(spinne === null ? [] : [spinne]), ...(brett.blatt === undefined ? [] : [brett.blatt])]), falsch = stellen?.[0]?.[0] ?? (t !== null ? spinneTrifft(brett, knicke) - 1 : -1);
  return (
    <div className="knb knb-faltstreifen">
      <ol className="fs-vorher" aria-label="Bisherige Knicke">
        {Array.from({ length: brett.knicke }, (_, q) => <li key={q} className={q < n ? "" : "leer"}><span>Knick {q + 1}{q < n && <b>{mitMinus(knicke[q])}</b>}</span>{q < n ? <Klein brett={brett} knicke={knicke} nr={q} achtung={falsch >= 0 && t !== null && falsch === q - 1} /> : <i />}</li>)}
      </ol>
      <div ref={feld} className={"fs-feld" + (offen ? " offen" : "")} {...(offen ? { onPointerDown: (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setZieht(true); zeiger(e); }, onPointerMove: (e: PointerEvent<HTMLDivElement>) => { if (zieht) zeiger(e); }, onPointerUp: () => setZieht(false), onPointerCancel: () => setZieht(false) } : {})}>
        <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Streifen nach ${n} ${n === 1 ? "Knick" : "Knicken"}. Käfer auf ${stellenNach(brett, knicke).map(mitMinus).join(", ")}${brett.spinne === undefined ? "" : `. Spinne auf ${mitMinus(nach(brett.spinne, knicke))}`}${brett.blatt === undefined ? "" : `. Blatt auf ${brett.blatt}`}.`}>
          <g transform={z > 0 ? `translate(${-(k - min) * u * z} 0)` : undefined}>
            {teilstueck(false)}
            {z > 0 && <g transform={`translate(${px(k)} ${boden + papier}) skewY(${(-9 * Math.sin(Math.PI * z)).toFixed(2)}) scale(${Math.cos(Math.PI * z).toFixed(4)} 1) translate(${-px(k)} ${-boden - papier})`}>{teilstueck(true)}</g>}
          </g>
          {z === 0 && Array.from({ length: 2 * RAND + 1 }, (_, q) => min + q).filter((x) => besetzt.has(x) || (x >= links0 && x <= rechts && x % 4 === 0 && (u > 26 || (!besetzt.has(x - 1) && !besetzt.has(x + 1))))).map((x) => <text key={x} className={besetzt.has(x) ? "da" : ""} x={px(x) - (x < 0 ? schrift * 0.2 : 0)} y={boden + papier + schrift * 1.1} fontSize={schrift} textAnchor="middle">{mitMinus(x)}</text>)}
          {wo !== null && z === 0 && <g className="linie" transform={`translate(${px(wo)} 0)`}><path d={`M0 ${schrift * 2}V${boden + papier + 5}`} /><g transform={`translate(${Math.max(26 - px(wo), Math.min(b - 26 - px(wo), 0))} 0)`}><rect x={-24} y={1} width={48} height={schrift * 1.85} rx={8} /><text y={schrift * 1.36} fontSize={schrift * 1.3} textAnchor="middle">{mitMinus(wo)}</text></g></g>}
        </svg>
      </div>
      <div className={"fs-knoepfe" + (offen ? "" : " aus")}>
        <Halteknopf name="Knick weiter links" aus={!offen || wo === von} tun={() => schritt(-1)}><ChevronLeft size={24} aria-hidden="true" /></Halteknopf>
        <button type="button" className="fs-knick" disabled={wo === null} onClick={knick} data-keep-enter>{wo === null ? "Streifen antippen" : <>Bei <b>{mitMinus(wo)}</b> knicken</>}</button>
        <Halteknopf name="Knick weiter rechts" aus={!offen || wo === bis} tun={() => schritt(1)}><ChevronRight size={24} aria-hidden="true" /></Halteknopf>
      </div>
    </div>
  );
}
/** linkes und rechtes Ende des Papiers nach nr Knicken */
const papierRand = (knicke: readonly number[], nr: number): [number, number] => knicke.slice(0, nr).reduce<[number, number]>(([a, e], k) => (k > e ? [k - e, k - a] : k < a ? [a - k, e - k] : [0, Math.max(k - a, e - k)]), [-RAND, RAND]);

/** kleiner Streifen vor Knick nr + 1: Punkte mit Anzahl, die Knickstelle gestrichelt */
function Klein({ brett, knicke, nr, achtung }: { brett: FaltstreifenBrett; knicke: number[]; nr: number; achtung: boolean }) {
  const [von, bis] = bereich(nr), px = (x: number) => 14 + ((x - von) / (bis - von)) * 272, da = new Map<number, number>();
  for (const x of brett.kaefer) { const s = nach(x, knicke, nr); da.set(s, (da.get(s) ?? 0) + 1); }
  const [anfang, ende] = papierRand(knicke, nr), sp = brett.spinne === undefined ? null : nach(brett.spinne, knicke, nr);
  return (
    <svg viewBox="0 0 300 28" className={achtung ? "achtung" : ""} aria-hidden="true">
      <rect className="papier" x={px(anfang) - 8} y={8} width={px(ende) - px(anfang) + 16} height={12} rx={2} />
      <path className="knick" d={`M${px(knicke[nr])} 0V28`} />
      {[...da].map(([x, m]) => <g key={x} transform={`translate(${px(x)} 14)`}><circle className="punkt-da" r={8.5} />{m > 1 && <text y={4.2} fontSize={12} textAnchor="middle">{m}</text>}</g>)}
      {sp !== null && <g transform={`translate(${px(sp)} 14)`}><Spinne r={8} /></g>}
    </svg>
  );
}
