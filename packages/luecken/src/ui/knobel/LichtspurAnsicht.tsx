// Ansicht der Brettart „lichtspur“: links das Koordinatensystem mit beiden Lasern und den Edelsteinen, rechts die Plätze für die Steigungen. Mit dem Schieber
// dreht man die Strahlen selbst, die Spur gibt es erst nach „Prüfen“: a läuft durch alle Zahlen, der Schnittpunkt zeichnet, getroffene Edelsteine leuchten auf.
// Spuren früherer Versuche bleiben blass stehen.
import { useEffect, useId, useState } from "react";
import { formatNumber } from "../../content/check";
import { karteTex, type LichtspurBrett, type LichtspurStand, schnitt, steigungen, treffer, wertBei } from "../../content/knobel/art-lichtspur";
import { MathView } from "../content/MathView";
import { em } from "./kartenreihe";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./lichtspur.css";

const E = 21.6, WEIT = 262, HOCH = 240, SPALTE = 96, SCHIEBER = 44, KARTE = 46, SCHRITTE = 720;
/** a = tan(w): w läuft gleichmäßig von −90° bis 90° */
const aBei = (t: number) => Math.tan((Math.min(0.9995, Math.max(0.0005, t)) - 0.5) * Math.PI);

export default function LichtspurAnsicht({ brett, stand, onStand }: BrettProps<LichtspurBrett>) {
  const { l, steine, karten } = brett, t = useAblauf(), rahmen = useId(), [a, setA] = useState(1), [alte, setAlte] = useState<{ von: string; d: string }[]>([]);
  const mitte = l / 2, X = (x: number) => WEIT / 2 + (x - mitte) * E, Y = (y: number) => HOCH / 2 - y * E, halb = WEIT / 2 / E;
  const [m, n] = steigungen(brett, stand.plaetze), laeuft = t !== null && t < 1, weit = t === null ? 0 : Math.min(1, t / 0.94), da = t === null ? [] : treffer(brett, stand.plaetze);
  // ---- Spur: Stücke, an Lücken getrennt ----
  const spurBis = (ende: number): string => {
    if (!m || !n) return "";
    let d = "", vorher: { x: number; y: number; s: number } | null = null;
    for (let i = 0; i <= Math.floor(ende * SCHRITTE); i++) {
      const w = aBei(i / SCHRITTE), ma = wertBei(m, w), nb = wertBei(n, w), p = schnitt(l, ma, nb);
      if (!p || !p.every((z) => Math.abs(z) < 60)) { vorher = null; continue; }
      const s = Math.sign(nb - ma), weiter = vorher && vorher.s === s && Math.hypot(p[0] - vorher.x, p[1] - vorher.y) < 9;
      d += `${weiter ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;
      vorher = { x: p[0], y: p[1], s };
    }
    return d;
  };
  const spur = t === null ? "" : spurBis(weit), fertig = t === 1, name = JSON.stringify(stand.plaetze);
  useEffect(() => { if (fertig && spur) setAlte((v) => (v.some((s) => s.von === name) ? v : [...v.slice(-3), { von: name, d: spur }])); }, [fertig, spur, name]);
  const hier = laeuft ? aBei(weit) : a, strahl = (x0: number, term: typeof m) => {
    if (!term) return null;
    const s = wertBei(term, hier);
    if (!Number.isFinite(s)) return null;
    return Math.abs(s) > 1e4 ? { x1: X(x0), y1: 0, x2: X(x0), y2: HOCH } : { x1: X(mitte - halb), y1: Y((mitte - halb - x0) * s), x2: X(mitte + halb), y2: Y((mitte + halb - x0) * s) };
  };
  const A = strahl(0, m), B = strahl(l, n), punkt = m && n && A && B ? schnitt(l, wertBei(m, hier), wertBei(n, hier)) : null;
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: karten.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "lichtspur", plaetze } satisfies LichtspurStand)),
    name: (k) => karten[k].replace(/−/g, "minus ").replace("/", " durch "), bild: (k) => <MathView tex={karteTex(karten[k])} inline />,
  });
  const platz = (p: number, sagt: string) => legen.platz(p, sagt, { klasse: "ls-platz", style: { height: em(KARTE) } });
  return (
    <div className="knb knb-lichtspur" style={masse(366 / 40, (HOCH + 6 + SCHIEBER + 6 + 2 * KARTE + 6) / 40)}>
      <div className="ls-oben" style={{ height: em(HOCH) }}>
        <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: em(WEIT), height: em(HOCH) }} role="img" aria-label={`Laser A bei 0, Laser B bei ${l}, ${steine.length} Edelsteine${fertig ? `, ${da.filter((x) => x !== null).length} getroffen` : ""}.`}>
          <clipPath id={rahmen}><rect x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} /></clipPath>
          <rect className="grund" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} />
          <g clipPath={`url(#${rahmen})`}>
            <g className="gitter">
              {Array.from({ length: 13 }, (_, i) => mitte - 6 + i).map((x) => <path key={x} d={`M${X(x)},0V${HOCH}`} />)}
              {Array.from({ length: 11 }, (_, i) => i - 5).map((y) => <path key={y} d={`M0,${Y(y)}H${WEIT}`} />)}
            </g>
            <path className="achse" d={`M0,${Y(0)}H${WEIT}M${X(0)},0V${HOCH}`} />
            {Array.from({ length: 13 }, (_, i) => mitte - 6 + i).filter((x) => x && x !== l && Math.abs(x - mitte) < 5.6).map((x) => <text key={x} className="zahl" x={X(x)} y={Y(0) + 10}>{formatNumber(x)}</text>)}
            {[-4, -2, 2, 4].map((y) => <text key={y} className="zahl hoch" x={X(0) - 5} y={Y(y)}>{formatNumber(y)}</text>)}
            {alte.filter((s) => s.von !== name || t === null).map((s) => <path key={s.von} className="spur alt" d={s.d} />)}
            {A && <line className={"strahl a" + (fertig ? " matt" : "")} {...A} />}{B && <line className={"strahl b" + (fertig ? " matt" : "")} {...B} />}
            {spur && <><path className="spur schein" d={spur} /><path className="spur" d={spur} /></>}
            {steine.map((s, i) => {
              const w = da[i], hell = w !== null && w !== undefined && (Math.atan(w) / Math.PI + 0.5 <= weit || fertig), auf = s[1] > 0 ? -1 : 1;
              return (
                <g key={s.join()} className={"stein" + (hell ? " hell" : "")} transform={`translate(${X(s[0])} ${Y(s[1])})`}>
                  {hell && <path className="strahlen" d={`M0,${-12 * auf}V${-17 * auf}M-12,0H-17M12,0H17M8,-9L12,-13M-8,-9L-12,-13M8,9L12,13M-8,9L-12,13`} />}
                  <path className="form" d="M-7,-3L-4,-8H4L7,-3L0,8Z" /><path className="kante" d="M-7,-3H7M-2.5,-3L0,8L2.5,-3" />
                  <text y={auf * 15}>({formatNumber(s[0])} | {formatNumber(s[1])})</text>
                </g>
              );
            })}
            {([[0, "A"], [l, "B"]] as const).map(([x, w]) => <g key={w} className={`laser ${w.toLowerCase()}`} transform={`translate(${X(x)} ${Y(0)})`}><circle r={9.5} /><text>{w}</text><text className="ort" y={17}>{x}</text></g>)}
            {punkt && !fertig && <circle className="punkt" cx={X(punkt[0])} cy={Y(punkt[1])} r={5} />}
          </g>
        </svg>
        <div className="ls-terme" style={{ width: em(SPALTE) }}>
          <span className="ls-wort a">Steigung A</span>{platz(0, "Steigung A")}
          <span className="ls-wort b">Steigung B</span>{platz(1, brett.b ? "Steigung B, erste Karte" : "Steigung B")}
          {brett.b && <><b className="ls-mit">{brett.b}</b>{platz(2, "Steigung B, zweite Karte")}</>}
        </div>
      </div>
      <label className="ls-schieber" style={{ height: em(SCHIEBER) }}>
        <span><i>a</i> = {formatNumber(a)}</span>
        <input type="range" min={-5} max={5} step={0.5} value={a} disabled={laeuft} aria-label="Wert von a, dreht die Strahlen" onChange={(e) => setA(Number(e.target.value))} onKeyDown={(e) => e.stopPropagation()} />
      </label>
      <div className="pl-vorrat ls-vorrat" role="group" aria-label="Karten" style={{ gridAutoRows: em(KARTE) }}>{karten.map((_, k) => legen.vorrat(k))}</div>
    </div>
  );
}
