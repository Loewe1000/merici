// Ansicht der Brettart „tasten“: Jeder Summand ist eine Kugel mit seinem Faktor, jede Hochzahl eine Bahn. ′ geht eine Bahn hinunter, ∫ und · x eine hinauf. Rechts
// stehen die Ringe, in denen die Kugeln ankommen sollen. Die Spur wächst beim Tippen mit, nach „Prüfen“ läuft sie von vorn durch.
import { funktionTex, gleicheFunktion, TASTEN, tastenLauf, type Summand, type TastenBrett, type TastenStand } from "../../content/knobel/art-tasten";
import { MathView } from "../content/MathView";
import { SvgTerm } from "./Gesetzt";
import { useGleiten } from "./gleiten";
import { em } from "./kartenreihe";
import { teil, useAblauf } from "./lage";
import { Steckreihe, useReihen } from "./Steckreihe";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./tasten.css";

const WEIT = 366, HOCH = 186, UNTEN = 31, wert = ([, z, n]: Summand) => (n === 1 ? String(z) : `${z}/${n}`);
export default function TastenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<TastenBrett>) {
  const { start, ziel, hoechstens } = brett, spielt = !!onStand, t = useAblauf(), lauf = tastenLauf(start, stand.schritte), n = lauf.length - 1, ende = lauf[n], null0 = !ende.length, frei = hoechstens - stand.schritte.length;
  const steck = useReihen({ spielt, reihen: [stand.schritte], hoechstens: [hoechstens], setze: ([schritte]) => onStand?.({ art: "tasten", schritte } satisfies TastenStand) });
  const tippe = (k: number) => { if (spielt && !steck.voll && !null0) steck.druecke(k); };
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const k = taste === "'" ? 0 : ({ "1": 0, "2": 1, "3": 2, "*": 2, x: 2 } as Record<string, number>)[taste];
    if (k === undefined) return false;
    tippe(k);
    return true;
  });
  // ---- Bahnen und Spalten ----
  const [oben] = useGleiten([Math.max(3, ...[...lauf, ziel].flat().map(([h]) => h))], 0.3), bahn = (HOCH - UNTEN - 17) / oben, r = Math.min(13, bahn * 0.49), Y = (h: number) => HOCH - UNTEN - h * bahn, spalte = (WEIT - 76) / (hoechstens + 1), X = (i: number) => 48 + i * spalte;
  const laeuft = t !== null && t < 1, weg = laeuft ? Math.min(n, (t! / 0.92) * n) : n, nr = laeuft ? Math.min(n - 1, Math.floor(weg)) : n, u = laeuft ? teil(weg - nr, 0.05, 0.85) : 0, passt = t === 1 && gleicheFunktion(ende, ziel);
  /** Spur eines Summanden: Verschwundene stehen vorn in der Liste (kleinste Hochzahl zuerst) */
  const kugel = (i: number, p: number): Summand | undefined => lauf[i]?.[p - (start.length - lauf[i].length)];
  return (
    <div className="knb knb-dreitasten" style={masse(WEIT / 40, (HOCH + 46 + 46 + 62 + 36) / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: em(WEIT), height: em(HOCH) }} role="img" aria-label="Jede Hochzahl ist eine Bahn, jeder Summand eine Kugel mit seinem Faktor.">
        <rect className="grund" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} />
        <rect className="zielband" x={X(hoechstens + 1) - 17} y={5} width={34} height={HOCH - 10} rx={9} />
        {Array.from({ length: Math.ceil(oben) + 1 }, (_, h) => h).map((h) => Y(h) > 6 && <g key={h} className="bahn"><path d={`M30,${Y(h)}H${WEIT - 8}`} />{h ? <><text className="x" x={h > 1 ? 13 : 16} y={Y(h) + 1}>x</text>{h > 1 && <text className="hoch" x={21} y={Y(h) - 5}>{h}</text>}</> : <text x={16} y={Y(h)}>1</text>}</g>)}
        {start.map((_, p) => <path key={p} className={"spur" + (passt ? " gut" : "")} d={lauf.slice(0, nr + 1).flatMap((_, i) => { const k = kugel(i, p); return k ? [`${i ? "L" : "M"}${X(i)},${Y(k[0])}`] : i && kugel(i - 1, p) ? [`L${X(i) - spalte * 0.45},${Y(0) + 13}`] : []; }).join("") + (passt && kugel(n, p) ? `L${X(hoechstens + 1)},${Y(kugel(n, p)![0])}` : "")} />)}
        {ziel.map((s) => <g key={s[0]} className={"ring" + (passt ? " gut" : "")}><circle cx={X(hoechstens + 1)} cy={Y(s[0])} r={Math.min(15, r + 1.5)} /><Faktor s={s} x={X(hoechstens + 1)} y={Y(s[0])} r={r} /></g>)}
        {lauf.slice(0, nr + 1).flatMap((_, i) => start.map((_, p) => {
          const k = kugel(i, p);
          if (k) return <g key={`${i}-${p}`} className={"kugel" + (i === nr && !laeuft ? " jetzt" : " alt")}><circle cx={X(i)} cy={Y(k[0])} r={r} /><Faktor s={k} x={X(i)} y={Y(k[0])} r={r} /></g>;
          return i > 0 && kugel(i - 1, p) ? <path key={`${i}-${p}`} className="platzt" d={`M${X(i) - spalte * 0.45},${Y(0) + 13}m-5,-4l-4,-3m9,1v-5m5,6l4,-3m-13,8h-5m12,0h5`} /> : null;
        }))}
        {laeuft && start.map((_, p) => { const a = kugel(nr, p), b = kugel(nr + 1, p); if (!a) return null; const x = X(nr) + spalte * u * (b ? 1 : 0.55), y = b ? Y(a[0]) + (Y(b[0]) - Y(a[0])) * u : Y(0) + 13 * u; return <g key={p} className="kugel jetzt" opacity={b ? 1 : 1 - u}><circle cx={x} cy={y} r={r + 1.5} /><Faktor s={b && u > 0.5 ? b : a} x={x} y={y} r={r} /></g>; })}
        <text className="wort" x={X(hoechstens + 1)} y={HOCH - 9}>Ziel</text><text className="wort" x={X(0)} y={HOCH - 9}>Start</text>
      </svg>
      <div className="tst-stand" style={{ width: em(WEIT), height: em(46) }}>
        {null0 ? <p>Die Ableitung ist 0. Von dort führt keine Taste mehr weg.</p> : <><Feld wort={n ? "Du hast" : "Start"} f={laeuft ? lauf[nr + (u > 0.5 ? 1 : 0)] : ende} gut={passt} /><Feld wort="Ziel" f={ziel} gut={passt} /></>}
      </div>
      <div className="tst-kette" style={{ width: em(WEIT) }}>
        <Steckreihe steck={steck} reihe={stand.schritte} spielt={spielt} was="Schritt" inhalt={(k) => <MathView tex={TASTEN[k].tex} inline />} name={(k) => TASTEN[k].wort} klasse={(_, i) => (laeuft && i === nr ? "jetzt" : i >= n ? "tot" : "")} />
      </div>
      <div className={"tst-tasten" + (spielt || !imSpiel ? "" : " aus")} style={{ width: em(WEIT), height: em(62) }} role="group" aria-label={`Tasten, noch ${frei} Schritte frei`}>
        {TASTEN.map((k, i) => <button key={k.wort} type="button" className="knb-karte tst-taste" data-keep-enter disabled={!spielt || steck.voll || null0} aria-label={k.wort} onClick={() => tippe(i)}><MathView tex={k.tex} inline /><span>{k.wort === "mal x" ? <>mal <MathView tex="x" inline /></> : k.wort}</span></button>)}
      </div>
    </div>
  );
}
const Faktor = ({ s, x, y, r }: { s: Summand; x: number; y: number; r: number }) => <SvgTerm text={wert(s)} x={x} y={y} g={Math.min(s[2] === 1 ? 13.5 : 10.5, r * (s[2] === 1 ? 1.15 : 0.78))} />;
/** Breite eines Terms in Schriftgrößen, grob geschätzt: danach richtet sich die Schrift, damit drei Summanden ins Feld passen */
const breit = (f: readonly Summand[]) => funktionTex(f).replace(/\\frac\{(\d+)\}\{(\d+)\}/g, (_, a: string, b: string) => "9".repeat(Math.max(a.length, b.length))).replace(/[{}^\s\\]/g, "").length * 0.52 + f.length * 0.35;
const Feld = ({ wort, f, gut }: { wort: string; f: readonly Summand[]; gut: boolean }) => <span className={"tst-feld" + (gut ? " gut" : "")}><small>{wort}</small><span style={{ fontSize: em(Math.min(f.length > 2 ? 15.5 : 19, 104 / breit(f))) }}><MathView tex={funktionTex(f).replace(/\\frac/g, "\\tfrac")} inline /></span></span>;
