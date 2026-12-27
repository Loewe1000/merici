// Ansicht der Brettart „fahrtenschreiber“: oben die Tempokurve, unten der Plan. Kreuzungen antippen oder die Straßen entlangfahren. Bleibt die Richtung gleich,
// wird die letzte Etappe länger, denn gehalten wird nur beim Abbiegen. Eine Etappe in der Kurve antippen hebt sie in Kurve und Plan hervor.
import { useRef, useState } from "react";
import { etappen, falscheEtappe, frei, ort, punktText, quer, type FahrtenschreiberBrett, type FahrtenschreiberStand } from "../../content/knobel/art-fahrtenschreiber";
import { useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./fahrtenschreiber.css";

const WEIT = 366, P = 40, PL = 27, PO = 12, PLAN = PO + 6 * P + 26, KL = 32, KH = 17, KO = 26, FUSS = 30;
const X = (x: number) => PL + x * P, Y = (y: number) => PO + (6 - y) * P;

export default function FahrtenschreiberAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FahrtenschreiberBrett>) {
  const { xs, ys, tempo } = brett, { weg } = stand, spielt = !!onStand, teile = etappen(tempo), n = teile.length, da = Math.max(0, weg.length - 1), t = useAblauf(), { ablauf } = useLage();
  const [hinweis, sag] = useHinweis(weg.join()), [wahl, setWahl] = useState<number | null>(null), fahrt = useRef<{ von: number; dazu: boolean } | null>(null);
  const vMax = Math.max(3, ...tempo.map((p) => p[1])), T = tempo.at(-1)![0], KB = Math.min(20, (WEIT - KL - 12) / T), KURVE = KO + vMax * KH + 22, kx = (s: number) => KL + s * KB, ky = (v: number) => KO + (vMax - v) * KH;
  const kreuzungen = xs.length * ys.length, setze = (neu: number[], mit = false) => { setWahl(null); onStand?.({ art: "fahrtenschreiber", weg: neu } satisfies FahrtenschreiberStand, mit); };
  /** Weg nach dem Antippen einer Kreuzung; Text = geht nicht */
  const weiter = (k: number): number[] | string => {
    const l = weg.at(-1), v = weg.at(-2);
    if (l === undefined) return [k];
    if (k === l) return v === undefined ? (brett.start === undefined ? [] : "Bei S geht es los.") : weg.slice(0, -1);
    if (!frei(brett, l, k)) { const i = weg.indexOf(k); return i >= 0 ? weg.slice(0, i + 1) : v === undefined && brett.start === undefined ? [k] : "Dorthin führt von hier keine gerade Straße."; }
    // gleiche Richtung: die letzte Etappe endet nun hier
    if (v !== undefined && quer(brett, v, l) === quer(brett, l, k)) return k === v ? weg.slice(0, -1) : [...weg.slice(0, -1), k];
    return da >= n ? `Der Fahrtenschreiber zeigt nur ${n} Etappen.` : [...weg, k];
  };
  const antippen = (k: number, mit = false) => { const w = weiter(k); if (typeof w === "string") { if (!mit) sag(w); return false; } setze(w, mit); return true; };
  const nah = (p: Stelle, weit: number) => Array.from({ length: kreuzungen }, (_, k) => { const [x, y] = ort(brett, k); return { k, d: Math.hypot(X(x) - p.x, Y(y) - (p.y - KURVE)) }; }).filter((q) => q.d <= weit).sort((a, b) => a.d - b.d)[0]?.k ?? -1;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { fahrt.current = p.y < KURVE - 4 ? null : { von: nah(p, 30), dazu: false }; },
    fahr: (p) => {
      const f = fahrt.current, k = f && p.weit ? nah(p, 13) : -1;
      if (!f || k < 0 || k === weg.at(-1)) return;
      if (!f.dazu) { if (!weg.length && f.von >= 0 && f.von !== k && frei(brett, f.von, k)) { setze([f.von, k]); f.dazu = true; return; } if (weg.length && f.von !== weg.at(-1)) return; }
      if (antippen(k, f.dazu)) f.dazu = true;
    },
    hoch: (p) => {
      const f = fahrt.current;
      fahrt.current = null;
      if (f) { if (!f.dazu && f.von >= 0 && (!p.weit || nah(p, 30) === f.von)) antippen(f.von); return; }
      const s = (p.x - KL) / KB, i = teile.findIndex((q) => s >= q.von && s <= q.bis);
      setWahl(i < 0 || i === wahl ? null : i);
    },
    ab: () => { fahrt.current = null; },
  });

  // ---- Fahrt nach „Prüfen“: das Auto fährt, wie die Kurve es zeigt, bis zur ersten Etappe, die nicht passt ----
  const falsch = t === null ? -1 : falscheEtappe(brett, stand), schluss = falsch < 0 ? T : teile[falsch].bis, zeit = t === null ? 0 : Math.min(1, t / 0.94) * schluss, i = Math.min(da - 1, teile.findIndex((q) => zeit <= q.bis));
  const auto = t !== null && i >= 0 ? (() => { const a = ort(brett, weg[i]), b = ort(brett, weg[i + 1]), u = Math.min(1, bis(tempo, teile[i].von, zeit) / teile[i].flaeche); return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, w: (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI }; })() : null;
  const an = t !== null && t < 1 ? i : falsch >= 0 ? falsch : wahl, gut = t === 1 && ablauf?.status === "ok", tJetzt = t !== null && t < 1 ? zeit : null;
  const flaeche = (q: { von: number; bis: number }) => `${kx(q.von)},${ky(0)} ${tempo.filter(([s]) => s >= q.von && s <= q.bis).map(([s, v]) => `${kx(s)},${ky(v)}`).join(" ")} ${kx(q.bis)},${ky(0)}`;
  return (
    <div className="knb knb-fahrt" style={masse(WEIT / 40, (KURVE + PLAN + FUSS) / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${KURVE + PLAN}`} style={{ width: `calc(var(--u) * ${WEIT / 40})`, height: `calc(var(--u) * ${(KURVE + PLAN) / 40})` }} role="group" aria-label={`Plan. Fahrt: ${weg.map((k) => punktText(brett, k)).join(", ") || "noch leer"}`} {...griff}>
        <g className="kurve">
          <rect className="grund" x={KL} y={ky(vMax)} width={T * KB} height={vMax * KH} />
          <path className="netz" d={Array.from({ length: T + 1 }, (_, s) => `M${kx(s)},${ky(0)}V${ky(vMax)}`).join("") + Array.from({ length: vMax + 1 }, (_, v) => `M${KL},${ky(v)}H${kx(T)}`).join("")} />
          {teile.map((q, k) => <polygon key={k} className={"etappe" + (k === an ? (k === falsch && t === 1 ? " falsch" : " an") : gut ? " gut" : "")} points={flaeche(q)} />)}
          <polyline className="linie" points={tempo.map(([s, v]) => `${kx(s)},${ky(v)}`).join(" ")} />
          <path className="achse" d={`M${KL},${ky(vMax) - 5}V${ky(0)}H${kx(T) + 5}`} />
          {Array.from({ length: vMax }, (_, v) => <text key={v} className="zahl rechts" x={KL - 5} y={ky(v + 1)}>{(v + 1) * 5}</text>)}
          {Array.from({ length: Math.floor(T / 5) }, (_, k) => <text key={k} className="zahl" x={kx((k + 1) * 5)} y={ky(0) + 11}>{(k + 1) * 50}</text>)}
          <text className="wort links" x={2} y={8}>Tempo in m/s</text><text className="wort rechts" x={WEIT - 2} y={8}>Zeit in s</text>
          {teile.map((q, k) => <Nummer key={k} x={kx((q.von + q.bis) / 2)} y={ky(gipfel(tempo, q) / 2)} n={k + 1} an={k === an} klein />)}
          {tJetzt !== null && <path className="zeiger" d={`M${kx(tJetzt)},${ky(0)}V${ky(vMax) - 3}`} />}
        </g>
        <g transform={`translate(0 ${KURVE})`}>
          <rect className="stadt" x={X(0) - 9} y={Y(6) - 9} width={8 * P + 18} height={6 * P + 18} rx={8} />
          <path className="netz" d={Array.from({ length: 9 }, (_, x) => `M${X(x)},${Y(6)}V${Y(0)}`).join("") + Array.from({ length: 7 }, (_, y) => `M${X(0)},${Y(y)}H${X(8)}`).join("")} />
          {["rand", "strasse"].map((k) => <path key={k} className={k} d={xs.flatMap((x, a) => ys.flatMap((y, b) => [...(a + 1 < xs.length && !brett.fehlt.includes(`${a}${b}w`) ? [`M${X(x)},${Y(y)}H${X(xs[a + 1])}`] : []), ...(b + 1 < ys.length && !brett.fehlt.includes(`${a}${b}s`) ? [`M${X(x)},${Y(y)}V${Y(ys[b + 1])}`] : [])])).join("")} />)}
          {Array.from({ length: 9 }, (_, x) => <text key={x} className="zahl" x={X(x)} y={Y(0) + 20}>{x}</text>)}
          {Array.from({ length: 7 }, (_, y) => <text key={y} className="zahl rechts" x={X(0) - 17} y={Y(y)}>{y}</text>)}
          <polyline className={"fahrt" + (gut ? " gut" : "")} points={weg.map((k) => { const [x, y] = ort(brett, k); return `${X(x)},${Y(y)}`; }).join(" ")} />
          {an !== null && an >= 0 && an < da && (() => { const [x, y] = ort(brett, weg[an]), [u, v] = ort(brett, weg[an + 1]); return <line className={"fahrt " + (an === falsch && t === 1 ? "falsch" : "an")} x1={X(x)} y1={Y(y)} x2={X(u)} y2={Y(v)} />; })()}
          {Array.from({ length: kreuzungen }, (_, k) => {
            const [x, y] = ort(brett, k), nr = weg.indexOf(k), letzte = spielt && weg.at(-1) === k;
            return (
              <g key={k} className={"kreuzung" + (nr >= 0 ? " da" : "") + (letzte ? " letzte" : "")} transform={`translate(${X(x)} ${Y(y)})`} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `Kreuzung ${punktText(brett, k)}${nr >= 0 ? ", auf der Fahrt" : ""}`, onKeyDown: (e) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); antippen(k); } } : {})}>
                {letzte && <circle className="ring" r={12.5} />}<circle r={nr >= 0 ? 5.4 : 4} />
              </g>
            );
          })}
          {weg.length > 0 && (() => { const [x, y] = ort(brett, weg[0]); return <g className="start" transform={`translate(${X(x)} ${Y(y)})`}><circle r={10} /><text>S</text></g>; })()}
          {schilder(weg.map((k) => ort(brett, k))).map(([x, y], j) => <Nummer key={j} x={X(x)} y={Y(y)} n={j + 1} an={j === an} />)}
          {auto && <g className="auto" transform={`translate(${X(auto.x)} ${Y(auto.y)}) rotate(${auto.w})`}><rect className="reifen" x={-8} y={-7.4} width={5} height={14.8} rx={1.4} /><rect className="reifen" x={3} y={-7.4} width={5} height={14.8} rx={1.4} /><path className="blech" d="M-12,-5.6H7Q12.5,-5 12.5,0T7,5.6H-12Z" /><path className="scheibe" d="M2,-4.4L5.4,-3.6V3.6L2,4.4Z" /></g>}
        </g>
      </svg>
      <div className={"fs-fuss" + (spielt || t !== null || !imSpiel ? "" : " ruht")} style={{ height: `calc(var(--u) * ${FUSS / 40})` }}>
        {hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : <p className="fs-text">{!weg.length ? "Tippe an, wo die Fahrt beginnt." : da === 0 ? "Tippe an, wo das Auto zuerst hält." : `Etappe ${da} von ${n}`}</p>}
      </div>
    </div>
  );
}
/** Plätze der Etappennummern: möglichst in der Mitte, aber nicht auf einer anderen Etappe oder Nummer */
function schilder(weg: (readonly number[])[]): (readonly [number, number])[] {
  const da: (readonly [number, number])[] = [];
  for (let j = 1; j < weg.length; j++) {
    const [x, y] = weg[j - 1], [u, v] = weg[j], lang = Math.abs(u - x) + Math.abs(v - y);
    const stoert = ([p, q]: readonly [number, number]) => da.filter((d) => Math.hypot(d[0] - p, d[1] - q) < 0.45).length * 2 + weg.slice(1).filter((b, k) => k !== j - 1 && p > Math.min(weg[k][0], b[0]) - 0.35 && p < Math.max(weg[k][0], b[0]) + 0.35 && q > Math.min(weg[k][1], b[1]) - 0.35 && q < Math.max(weg[k][1], b[1]) + 0.35).length;
    const orte = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].filter((s) => lang / 2 - Math.abs(s) >= 0.45).map((s) => { const a = 0.5 + s / lang; return [x + (u - x) * a, y + (v - y) * a] as const; });
    da.push(orte.map((o) => ({ o, n: stoert(o) })).reduce((a, b) => (b.n < a.n ? b : a)).o);
  }
  return da;
}
/** Fläche unter der Kurve von einer Zeit bis zur anderen, in Kästchen */
function bis(tempo: FahrtenschreiberBrett["tempo"], von: number, zeit: number): number {
  let s = 0;
  for (let i = 1; i < tempo.length; i++) {
    const [a, u] = tempo[i - 1], [b, v] = tempo[i], p = Math.max(a, von), q = Math.min(b, zeit), hoehe = (x: number) => u + ((v - u) * (x - a)) / (b - a);
    if (q > p) s += ((q - p) * (hoehe(p) + hoehe(q))) / 2;
  }
  return s;
}
const gipfel = (tempo: FahrtenschreiberBrett["tempo"], q: { von: number; bis: number }) => { const m = (q.von + q.bis) / 2, i = tempo.findIndex(([s]) => s >= m), [a, u] = tempo[i - 1], [b, v] = tempo[i]; return Math.max(0.8, u + ((v - u) * (m - a)) / (b - a)); };
const Nummer = ({ x, y, n, an, klein }: { x: number; y: number; n: number; an: boolean; klein?: boolean }) => <g className={"nummer" + (an ? " an" : "")} transform={`translate(${x} ${y})`}><circle r={klein ? 7 : 8.4} /><text>{n}</text></g>;
