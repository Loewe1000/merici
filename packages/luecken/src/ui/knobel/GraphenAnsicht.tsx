// Ansicht der Brettart „graphen“: unten die Karten, oben ein großes Fenster. Vor dem Prüfen zeigt es die zuletzt berührte Karte groß (langes Drücken
// zeigt sie, ohne sie zu legen). Nach „Prüfen“ legen sich die Karten dort nacheinander übereinander; ist die Summe gerade, fährt ein Bügeleisen darüber,
// sonst tritt die krummste Stelle hervor.
import { useRef, useState } from "react";
import { type GraphenBrett, hoeheBei, kartenAuf, kartenName, krumm, summeVon } from "../../content/knobel/art-graphen";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./graphen.css";
import "./ebenenteile.css";

const B = 366, FENSTER = 158, FUSS = 30, KH = 97, KB = B / 4;
const minus = (x: number) => String(x).replace("-", "−");
const r1 = (x: number) => Math.round(x * 10) / 10;
/** Kurve durch fünf Höhen als Linienzug */
const kurve = (h: readonly number[], X: (x: number) => number, Y: (y: number) => number) => Array.from({ length: 41 }, (_, i) => { const x = -2 + i / 10; return `${r1(X(x))},${r1(Y(hoeheBei(h, x)))}`; }).join(" ");
/** Gitter mit Achsen; je = Abstand der waagerechten Linien */
const Gitter = ({ X, Y, bis, je = 1 }: { X: (x: number) => number; Y: (y: number) => number; bis: number; je?: number }) => {
  const zeilen = Array.from({ length: 2 * Math.floor(bis / je) + 1 }, (_, i) => (i - Math.floor(bis / je)) * je);
  return <><path className="gitter" d={[-2, -1, 0, 1, 2].map((x) => `M${X(x)} ${Y(bis)}V${Y(-bis)}`).join("") + zeilen.map((y) => `M${X(-2)} ${Y(y)}H${X(2)}`).join("")} /><path className="achsen" d={`M${X(-2)} ${Y(0)}H${X(2)}M${X(0)} ${Y(bis)}V${Y(-bis)}`} /></>;
};
const Zahlen = ({ X, Y, bis, je }: { X: (x: number) => number; Y: (y: number) => number; bis: number; je: number }) => <>{[-2, -1, 0, 1, 2].map((x) => <text key={x} className="skala" x={X(x)} y={Y(-bis) + 10}>{minus(x)}</text>)}{Array.from({ length: 2 * Math.floor(bis / je) + 1 }, (_, i) => (i - Math.floor(bis / je)) * je).map((y) => <text key={y} className="skala y" x={X(-2) - 6} y={Y(y)}>{minus(y)}</text>)}</>;
const Eisen = ({ x, y, grad }: { x: number; y: number; grad: number }) => <g className="eisen" transform={`translate(${x} ${y}) rotate(${grad})`}><path className="sohle" d="M-24 0H22Q20 -9 10 -13H-16Q-23 -12 -24 0Z" /><path className="henkel" d="M-14 -13V-19Q-14 -23 -9 -23H8Q13 -23 13 -18" /></g>;

export default function GraphenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<GraphenBrett>) {
  const { karten, stapel } = brett, spielt = !!onStand, t = useAblauf(), zwei = stapel === 2, H = FENSTER + 6 + 2 * KH;
  const [gross, setGross] = useState<number | null>(null), uhr = useRef(0), gehalten = useRef(false);
  const lege = (i: number) => { setGross(i); onStand?.({ art: "graphen", liegt: stand.liegt.map((x, j) => (j === i ? (x + 1) % (stapel + 1) : x)) }); };
  useTasten(spielt, (taste) => { const i = "abcdefghij".indexOf(taste.toLowerCase()); if (taste.length > 1 || i < 0 || i >= karten.length) return false; lege(i); return true; });
  const wort = (i: number) => (stand.liegt[i] ? (zwei ? `auf Stapel ${stand.liegt[i]}` : "liegt") : "liegt nicht");
  const XK = (x: number) => KB / 2 + x * 17.5, YK = (y: number) => 57.5 - y * 8.8;

  /** große Karte vor dem Prüfen */
  const einzeln = (i: number) => {
    const X = (x: number) => 120 + x * 35, Y = (y: number) => 72 - y * 16;
    return <><Gitter X={X} Y={Y} bis={4} /><Zahlen X={X} Y={Y} bis={4} je={2} /><polyline className="kurve" points={kurve(karten[i], X, Y)} />{karten[i].map((h, x) => <circle key={x} className="punkt" cx={X(x - 2)} cy={Y(h)} r={4.4} />)}<text className="name gross" x={17} y={18}>{kartenName(i)}</text></>;
  };
  /** Summe eines Stapels im Fenster; mitte = Lage, halb = halbe Breite einer Einheit */
  const summe = (n: number, mitte: number, je: number) => {
    const drauf = kartenAuf(stand, n), m = drauf.length;
    if (t === null || !m) return null;
    const weit = Math.min(1, t / 0.7) * m, k = Math.min(m, Math.floor(weit)), rest = teil(weit - k, 0.15, 0.95), bisher = summeVon(brett, drauf.slice(0, k)), mit = summeVon(brett, drauf.slice(0, Math.min(m, k + 1))), jetzt = bisher.map((h, i) => h + (mit[i] - h) * rest), ganz = summeVon(brett, drauf), fehler = krumm(ganz);
    // die Skala passt für jede Zwischensumme
    const hoechste = Math.max(4, ...drauf.flatMap((_, i) => { const z = summeVon(brett, drauf.slice(0, i + 1)); return Array.from({ length: 21 }, (_, q) => Math.abs(hoeheBei(z, -2 + q / 5))); })), stufe = hoechste > 12 ? 4 : hoechste > 6 ? 2 : 1, bis = Math.ceil(hoechste / stufe - 0.05) * stufe;
    const X = (x: number) => mitte + x * je, Y = (y: number) => 72 - (y * 64) / bis, ende = t >= 0.72, eisen = teil(t, 0.74, 0.97), grad = (Math.atan2(Y(ganz[4]) - Y(ganz[0]), X(2) - X(-2)) * 180) / Math.PI;
    const punkt = (x: number, h = ganz) => `${X(x)} ${Y(h[x + 2])}`, falten = m > 1 && weit < m && k < m ? karten[drauf[k]] : null;
    return (
      <g key={n}>
        <Gitter X={X} Y={Y} bis={bis} je={stufe} /><Zahlen X={X} Y={Y} bis={bis} je={stufe * (bis / stufe > 4 ? 2 : 1)} />
        {falten && <polyline className="kurve leise" points={kurve(falten, X, Y)} style={{ opacity: 1 - rest }} />}
        {ende && fehler && <path className="sehne" d={`M${punkt(fehler.x - 1)}L${punkt(fehler.x + 1)}M${punkt(fehler.x)}L${X(fehler.x)} ${(Y(ganz[fehler.x + 1]) + Y(ganz[fehler.x + 3])) / 2}`} />}
        <polyline className={"kurve summe" + (ende && !fehler ? " gerade" : "")} points={kurve(jetzt, X, Y)} />
        {jetzt.map((h, x) => <circle key={x} className={"punkt" + (ende && fehler && fehler.x + 2 === x ? " krumm" : "")} cx={X(x - 2)} cy={Y(h)} r={ende && fehler && fehler.x + 2 === x ? 6 + 3 * Math.abs(Math.sin(Math.min(1, (t - 0.72) / 0.28) * Math.PI * 2)) : 3.8} />)}
        {ende && !fehler && eisen < 1 && <Eisen x={X(-2 + 4 * eisen)} y={Y(ganz[0] + (ganz[4] - ganz[0]) * eisen) - 2} grad={grad} />}
      </g>
    );
  };
  const liste = (n: number) => kartenAuf(stand, n).map(kartenName).join(" + ") || "noch leer";
  return (
    <div className="knb knb-graphen" style={masse(B / 40, H / 40, spielt || imSpiel ? FUSS : 0)}>
      <div className="grf-feld">
        <svg className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`${zwei ? [1, 2].map((n) => `Stapel ${n}: ${liste(n)}`).join(". ") : `Es liegen: ${liste(1)}`}.${t !== null ? ` ${[1, 2].slice(0, stapel).map((n) => `Summe ${zwei ? `auf Stapel ${n} ` : ""}bei −2 bis 2: ${summeVon(brett, kartenAuf(stand, n)).map(minus).join(", ")}`).join(". ")}.` : ""}`}>
          <rect className="fenster" x={1} y={1} width={B - 2} height={FENSTER - 2} rx={9} />
          {t !== null ? (zwei ? [1, 2].map((n) => <g key={n} className={`stapel s${n}`}>{summe(n, n === 1 ? 104 : 288, 33)}<text className="name" x={n === 1 ? 14 : 198} y={14}>{n}</text></g>) : summe(1, 112, 41))
            : gross !== null ? einzeln(gross) : <text className="leise" x={B / 2} y={FENSTER / 2}>Hier erscheint die Karte, die du antippst.</text>}
          {(t !== null || gross !== null) && (zwei ? t === null && [1, 2].map((n) => <g key={n} className={`stapel s${n}`}><text className="titel" x={214} y={20 + (n - 1) * 68}>Stapel {n}</text>{kartenAuf(stand, n).map((k, i) => <text key={k} className="name" x={221 + (i % 5) * 29} y={43 + (n - 1) * 68 + Math.floor(i / 5) * 22}>{kartenName(k)}</text>)}</g>)
            : <g><text className="titel" x={t === null ? 214 : 218} y={20}>{t === null ? "Es liegen" : "Summe"}</text>{kartenAuf(stand, 1).map((k, i) => <text key={k} className="name" x={(t === null ? 221 : 224) + (i % 4) * 34} y={46 + Math.floor(i / 4) * 26}>{kartenName(k)}</text>)}</g>)}
        </svg>
        <div className="grf-karten" style={{ top: `${((FENSTER + 6) / H) * 100}%` }}>
          {karten.map((h, i) => {
            const n = stand.liegt[i], bild = (
              <svg viewBox={`0 0 ${KB} ${KH}`} aria-hidden="true"><rect className="karte" x={2} y={2} width={KB - 4} height={KH - 5} rx={7} /><Gitter X={XK} Y={YK} bis={4} /><polyline className="kurve" points={kurve(h, XK, YK)} />{h.map((y, x) => <circle key={x} className="punkt" cx={XK(x - 2)} cy={YK(y)} r={2.7} />)}
                <text className="name" x={KB / 2 - 35} y={10}>{kartenName(i)}</text>{n > 0 && <g className={`marke s${n}`} transform={`translate(${KB / 2 + 35} 10.5)`}><circle r={8.2} />{zwei ? <text y={0.6}>{n}</text> : <path d="M-3.8 .2L-1.2 3L4 -2.8" />}</g>}</svg>);
            const klasse = "grf-karte" + (n ? ` liegt s${n}` : "") + (gross === i && t === null && spielt ? " gross" : ""), ort = { width: "25%", height: "50%" };
            return spielt ? (
              <button key={i} type="button" className={klasse} style={ort} data-keep-enter aria-pressed={n > 0} aria-label={`Karte ${kartenName(i)}, Höhen ${h.map(minus).join(", ")}, ${wort(i)}`} onContextMenu={(e) => e.preventDefault()}
                onPointerDown={() => { gehalten.current = false; window.clearTimeout(uhr.current); uhr.current = window.setTimeout(() => { gehalten.current = true; setGross(i); }, 420); }} onPointerUp={() => window.clearTimeout(uhr.current)} onPointerLeave={() => window.clearTimeout(uhr.current)} onPointerCancel={() => window.clearTimeout(uhr.current)}
                onClick={() => { if (gehalten.current) gehalten.current = false; else lege(i); }}>{bild}</button>
            ) : <span key={i} className={klasse} style={ort}>{bild}</span>;
          })}
        </div>
      </div>
      {(spielt || imSpiel) && <p className={"knb-noch fussnote" + (spielt ? "" : " aus")}>{zwei ? "Nochmal antippen legt auf Stapel 2." : "Lange drücken zeigt eine Karte nur groß."}</p>}
    </div>
  );
}
