// Ansicht der Brettart „schatten“: Boden von oben, Antippen hängt einen Ballon auf und lässt ihn steigen. Zwei Tafeln zeigen die gesuchten Zeichen; die
// gewählte liegt als Umriss auf dem Boden. Nach „Prüfen“ gleiten die Schatten erst im Morgenlicht, dann im Abendlicht an ihren Platz.
import { useState } from "react";
import type { Zelle } from "../../content/knobel";
import { ballonsVon, schattenVon, TAGESZEIT, vergleich, type SchattenBrett } from "../../content/knobel/art-schatten";
import { ortText } from "../../content/knobel/raum";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./schatten.css";

/** Kästchen in Einheiten der Zeichnung, Platz für die Achsenzahlen links und unten */
const F = 44, LINKS = 16, UNTEN = 16;
const gleich = (p: Zelle, q: Zelle) => p[0] === q[0] && p[1] === q[1];
const Kreuz = ({ x, y, r }: { x: number; y: number; r: number }) => <path className="kreuz" d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} />;

export default function SchattenAnsicht({ brett: b, stand, onStand }: BrettProps<SchattenBrett>) {
  const spielt = !!onStand, t = useAblauf(), { spalten: n, zeilen: m } = b, [sicht, setSicht] = useState(0), ballons = ballonsVon(b, stand), laeuft = t !== null && t < 1;
  const urteil = t === null ? null : ([0, 1] as const).map((i) => vergleich(b, stand, i)), gut = (i: number) => !!urteil && !urteil[i].fehlt.length && !urteil[i].zuviel.length;
  const sonne = laeuft ? (t < 0.5 ? 0 : 1) : sicht, flug = laeuft ? teil((t * 2) % 1, 0.08, 0.72) : t === 1 ? 1 : 0, da = t !== null && flug > 0.98;
  const tipp = (i: number) => { const k = (m - 1 - Math.floor(i / n)) * n + (i % n); onStand?.({ art: "schatten", hoehen: stand.hoehen.map((h, j) => (j === k ? (h + 1) % (b.hoch + 1) : h)) }); };
  const { svg, zeiger, feld } = useZellen({ spalten: n, zeilen: m, spielt, erstes: (m - 1) * n, wo: (x, y) => { const a = Math.floor((x - LINKS) / F), c = Math.floor(y / F); return a < 0 || c < 0 || a >= n || c >= m ? null : c * n + a; }, beginn: tipp });
  const mx = (x: number) => LINKS + (x + 0.5) * F, my = (y: number) => (m - 0.5 - y) * F, breite = LINKS + n * F + 2, hoehe = m * F + UNTEN;
  const soll = b.zeichen[sonne], ist = urteil?.[sonne];

  return (
    <div className="knb knb-schatten" style={{ "--n": n, "--m": m } as React.CSSProperties}>
      <div className="sch-tafeln" role="group" aria-label="Gesuchte Schatten">
        {([0, 1] as const).map((i) => {
          const [a, c] = b.sonnen[i], u = urteil && (!laeuft || i === 0 ? (laeuft ? t >= 0.42 : true) : false) ? urteil[i] : null, l = Math.hypot(a, c), e = [a / l, -c / l], w = 11.5;
          return (
            <button key={i} type="button" className={`sch-tafel s${i}` + (sonne === i ? " an" : "")} data-keep-enter aria-pressed={sonne === i} onClick={() => setSicht(i)}
              aria-label={`${TAGESZEIT[i]}: Licht läuft in Richtung ${ortText([a, c, -1])}. Gesuchte Schatten auf ${b.zeichen[i].map((p) => p.join(" | ")).join(", ")}.${u ? (gut(i) ? " Stimmt." : " Stimmt noch nicht.") : ""}`}>
              <svg className="mini" viewBox={`-1 -1 ${n * w + 2} ${m * w + 2}`} aria-hidden="true">
                <path className="netz" d={[...Array.from({ length: n + 1 }, (_, x) => `M${x * w} 0V${m * w}`), ...Array.from({ length: m + 1 }, (_, y) => `M0 ${y * w}H${n * w}`)].join("")} />
                {b.zeichen[i].map((p) => { const fehlt = u?.fehlt.some((q) => gleich(p, q)); return <rect key={p.join()} className={fehlt ? "fehlt" : "zeichen"} x={p[0] * w + 0.8} y={(m - 1 - p[1]) * w + 0.8} width={w - 1.6} height={w - 1.6} />; })}
                {u?.zuviel.map(([x, y]) => x >= 0 && y >= 0 && x < n && y < m && <Kreuz key={`${x},${y}`} x={(x + 0.5) * w} y={(m - 0.5 - y) * w} r={3.4} />)}
              </svg>
              <span className="wort"><b>{TAGESZEIT[i]}{u && <i className={gut(i) ? "ja" : "nein"} aria-hidden="true">{gut(i) ? "✓" : "✗"}</i>}</b>
                <svg className="licht" viewBox="-31 -21 62 42" aria-hidden="true"><g transform={`translate(${-16 * e[0]} ${-11 * e[1]})`}><circle r={7} />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M0 -9.2V-12`} transform={`rotate(${k * 45})`} />)}</g><g transform={`rotate(${Math.atan2(e[1], e[0]) * 57.29578})`}><path className="pfeil" d={`M${-16 * e[0] * e[0] - 11 * e[1] * e[1] + 13} 0H${19 * Math.abs(e[0]) + 13 * Math.abs(e[1])}m-6 -5l6 5l-6 5`} /></g></svg>
                <span className="vektor">{ortText([a, c, -1])}</span></span>
            </button>
          );
        })}
      </div>
      <svg ref={svg} className="sch-boden" viewBox={`0 0 ${breite} ${hoehe}`} role={spielt ? "group" : "img"} aria-label={`Boden mit ${n} mal ${m} Feldern, ${ballons.length === 1 ? "ein Ballon" : `${ballons.length} Ballons`}`} data-unten {...zeiger}>
        <defs><clipPath id="sch-rand"><rect x={LINKS} y={0} width={n * F} height={m * F} /></clipPath></defs>
        <rect className="grund" x={LINKS} y={0.75} width={n * F} height={m * F - 0.75} />
        <g className={`soll s${sonne}`}>{soll.map(([x, y]) => <g key={`${x},${y}`}><rect x={mx(x) - F / 2 + 1.5} y={my(y) - F / 2 + 1.5} width={F - 3} height={F - 3} />{[-1, 0, 1].map((k) => <path key={k} d={sonne ? `M${mx(x) - 14 + 11 * Math.max(0, k)} ${my(y) - 14 - 11 * Math.min(0, k)}l${28 - 11 * Math.abs(k)} ${28 - 11 * Math.abs(k)}` : `M${mx(x) + 14 - 11 * Math.max(0, k)} ${my(y) - 14 - 11 * Math.min(0, k)}l${-28 + 11 * Math.abs(k)} ${28 - 11 * Math.abs(k)}`} />)}</g>)}</g>
        <path className="linien" d={[...Array.from({ length: n + 1 }, (_, x) => `M${LINKS + x * F} 0.75V${m * F}`), ...Array.from({ length: m + 1 }, (_, y) => `M${LINKS} ${Math.max(0.75, y * F)}H${LINKS + n * F}`)].join("")} />
        <g className="zahlen" aria-hidden="true">{Array.from({ length: n }, (_, x) => <text key={x} x={mx(x)} y={m * F + 9}>{x}</text>)}{Array.from({ length: m }, (_, y) => <text key={`y${y}`} x={7} y={my(y)}>{y}</text>)}</g>
        {t !== null && (
          <g clipPath="url(#sch-rand)" className="schatten">
            {ballons.map((p) => { const z = schattenVon(p, b.sonnen[sonne]), x = mx(p[0]) + (mx(z[0]) - mx(p[0])) * flug, y = my(p[1]) + (my(z[1]) - my(p[1])) * flug; return <g key={p.join()}><path className="strahl" d={`M${mx(p[0])} ${my(p[1])}L${x} ${y}`} /><ellipse cx={x} cy={y} rx={17} ry={14.5} /></g>; })}
            {da && ist?.fehlt.map(([x, y]) => <rect key={`${x},${y}`} className="fehlt" x={mx(x) - F / 2 + 4} y={my(y) - F / 2 + 4} width={F - 8} height={F - 8} rx={5} />)}
            {da && ist?.zuviel.map(([x, y]) => <Kreuz key={`${x},${y}`} x={mx(x)} y={my(y)} r={10} />)}
          </g>
        )}
        {ballons.map(([x, y, h]) => { const k = 0.8 + 0.08 * h; return <g key={`${x},${y}`} className={"ballon" + (t !== null && !laeuft ? " fertig" : "")} transform={`translate(${mx(x)} ${my(y)})`}><g transform={`translate(0 ${-1.5}) scale(${k})`}><path className="schnur" d="M0 14Q4 18 0 22" /><path className="huelle" d="M0 15C-9 9 -13.5 3 -13.5 -3.5A13.5 13.5 0 0 1 13.5 -3.5C13.5 3 9 9 0 15ZM-3 18L0 14.4L3 18Z" /><path className="glanz" d="M-8.6 -5.5A9 9 0 0 1 -3.4 -11" /></g><text y={-4}>{h}</text></g>; })}
        {Array.from({ length: n * m }, (_, i) => { const x = i % n, y = m - 1 - Math.floor(i / n), h = stand.hoehen[y * n + x]; return <rect key={i} className="feld" x={LINKS + x * F} y={(m - 1 - y) * F} width={F} height={F} {...feld(i)} aria-label={`Feld ${x} | ${y}, ${h ? `Ballon auf Höhe ${h}` : "leer"}`} />; })}
      </svg>
      <p className="sch-zahl">{b.ballons ? <>Ballons: {ballons.length} von {b.ballons}</> : <>Ballons: {ballons.length}</>}</p>
    </div>
  );
}
