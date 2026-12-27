// Ansicht der Brettart „drehbank“: die Platte mit Achsen am Rand, daneben (am Handy darunter) die Drehkörper. Antippen färbt und wechselt die Farbe, Wischen
// färbt mehrere Kästchen. Nach „Prüfen“ dreht sich jedes Stück um seine Achse, bis der Körper dasteht, und der Rauminhalt erscheint.
import { useRef } from "react";
import { ACHSWORT, breiteVon, type DrehbankBrett, type DrehbankStand, type Drehachse, FARBWORT, istBlech, ortVon, rauminhalt } from "../../content/knobel/art-drehbank";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Zeichnung } from "./ZahlenPult";
import { useZellen } from "./zellenzug";
import "./drehbank.css";

const L = 58, O = 34, U = 54;

export default function DrehbankAnsicht({ brett, stand, onStand }: BrettProps<DrehbankBrett>) {
  const n = breiteVon(brett), hoch = brett.platte.length, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), jetzt = useRef(stand.farben), pinsel = useRef(1);
  jetzt.current = stand.farben;
  const male = (i: number, f: number, mit = false) => { if (!istBlech(brett, i) || jetzt.current[i] === f) return; jetzt.current = jetzt.current.map((q, j) => (j === i ? f : q)); onStand?.({ art: "drehbank", farben: jetzt.current } satisfies DrehbankStand, mit); };
  const { svg, zeiger, feld } = useZellen({
    spalten: n, zeilen: hoch, spielt, erstes: brett.platte.join("").indexOf("#"),
    beginn: (i) => { if (!istBlech(brett, i)) return false; const da = jetzt.current[i]; if (da) pinsel.current = 3 - da; male(i, pinsel.current); return true; },
    weiter: (i) => male(i, pinsel.current, true),
  });
  // Sägeschnitte zwischen verschiedenen Farben
  const schnitte = stand.farben.flatMap((f, i) => { const x = i % n, y = Math.floor(i / n), out: string[] = []; if (f && x < n - 1 && stand.farben[i + 1] && stand.farben[i + 1] !== f) out.push(`M${(x + 1) * 100} ${y * 100}v100`); if (f && y < hoch - 1 && stand.farben[i + n] && stand.farben[i + n] !== f) out.push(`M${x * 100} ${(y + 1) * 100}h100`); return out; }).join("");
  const unten = brett.achsen.includes("unten"), links = brett.achsen.includes("links"), alt = t === null && geprueft?.art === "drehbank" ? (geprueft as DrehbankStand).farben : null, farben = alt ?? stand.farben, k = brett.achsen.length, R = brett.anzahl ? 190 : 46;
  return (
    <div className={`knb knb-drehbank${k > 1 ? " zwei" : ""}`}>
      <div className="dr-platte">
        <svg ref={svg} viewBox={`${-L} ${-O} ${n * 100 + L + R} ${hoch * 100 + O + U}`} role="group" aria-label={`Blechplatte mit ${n} Spalten und ${hoch} Reihen`} {...zeiger}>
          {Array.from({ length: n * hoch }, (_, i) => {
            const x = i % n, y = Math.floor(i / n), f = stand.farben[i], { spalte, reihe } = ortVon(brett, i);
            if (!istBlech(brett, i)) return <rect key={i} className="loch" x={x * 100 + 6} y={y * 100 + 6} width={88} height={88} rx={10} />;
            return (
              <g key={i} className={`kaestchen f${f}`} {...feld(i)} aria-label={`Spalte ${spalte}, Reihe ${reihe}: ${f ? FARBWORT[f].toLowerCase() : "noch keine Farbe"}`}>
                <rect x={x * 100} y={y * 100} width={100} height={100} />
                {f === 1 && <path className="muster" d={`M${x * 100 + 8} ${y * 100 + 52}l44 -44M${x * 100 + 8} ${y * 100 + 92}l84 -84M${x * 100 + 48} ${y * 100 + 92}l44 -44`} />}
                {f === 2 && <path className="muster" d={`M${x * 100 + 10} ${y * 100 + 26}h80m-80 24h80m-80 24h80`} />}
              </g>
            );
          })}
          {schnitte && <path className="schnitt" d={schnitte} />}
          {Array.from({ length: n }, (_, x) => <text key={`s${x}`} x={x * 100 + 50} y={hoch * 100 + 38}>{x + 1}</text>)}
          {Array.from({ length: hoch }, (_, y) => <text key={`r${y}`} x={-34} y={(hoch - y) * 100 - 50}>{y + 1}</text>)}
          {links && <g className="achse"><path d={`M-4 ${-O + 4}V${hoch * 100 + 14}`} /><path className="pfeil" d={`M-26 ${-O + 17}a22 9 0 0 0 44 0`} /><path className="spitze" d={`M9 ${-O + 19}h18l-9 -17Z`} /></g>}
          {unten && <g className="achse"><path d={`M-14 ${hoch * 100 + 4}H${n * 100 + 42}`} /><path className="pfeil" d={`M${n * 100 + 26} ${hoch * 100 + 26}a9 22 0 0 0 0 -44`} /><path className="spitze" d={`M${n * 100 + 28} ${hoch * 100 - 27}v18l-17 -9Z`} /></g>}
          {brett.anzahl?.map((soll, i) => { const ist = stand.farben.filter((f) => f === i + 1).length; return (
            <g key={i} className={`anzahl f${i + 1}`} role="img" aria-label={`${FARBWORT[i + 1]}: ${ist} Kästchen, gesucht ${soll}`} transform={`translate(${n * 100 + 40} ${10 + i * 130})`}>
              <text className="name" x={0} y={16}>{FARBWORT[i + 1]}</text><text className="ist" x={86} y={16}>{ist}</text><text className="soll" x={0} y={56}>Ziel {soll}</text>
              <path className={ist === soll ? "stimmt" : ""} d="M0 82h118" />
            </g>
          ); })}
        </svg>
      </div>
      <Zeichnung klasse="dr-koerper" lesen={k > 1 ? 130 : 150} start={{ b: 360, h: 112 }} name={t === 1 ? brett.achsen.map((a) => `Um die ${ACHSWORT[a]} Achse: Rot ${rauminhalt(brett, farben, 1, a)}π, Blau ${rauminhalt(brett, farben, 2, a)}π Kubikzentimeter.`).join(" ") : "Drehkörper"}>
        {({ b, h }) => {
          const reihen = k === 1 ? (b > h * 1.15 ? 1 : 2) : b > h * 1.9 ? 1 : 2, je = (2 * k) / reihen, fb = b / je, fh = h / reihen, schrift = Math.max(14.5, Math.min(34, fb / 6.4, fh / 5)), text = schrift * 1.5;
          const wo = (a: number, f: number): [number, number] => { const i = a * 2 + f; return k === 1 && reihen === 2 ? [0, f * fh] : [(i % je) * fb, Math.floor(i / je) * fh]; };
          if (spielt && !alt && !stand.farben.some((f) => f)) { const g = Math.max(14, Math.min(24, b / 26)); return <g className="leer"><rect className="feld" x={2} y={2} width={b - 4} height={h - 4} rx={12} />{["Antippen färbt ein Kästchen,", "noch einmal wechselt die Farbe.", "Wischen färbt mehrere."].map((s, i) => <text key={s} x={b / 2} y={h / 2 + (i - 1) * g * 1.45} style={{ fontSize: g }}>{s}</text>)}</g>; }
          if (t === null && !alt) return <g className="leer">{brett.achsen.map((a, i) => <g key={a}>{[0, 1].map((f) => { const [x, y] = wo(i, f); return <g key={f} transform={`translate(${x} ${y})`}><rect className="feld" x={2} y={2} width={fb - 4} height={fh - 4} rx={12} /><Achse achse={a} b={fb} h={fh - text} /><text x={fb / 2} y={fh - text * 0.62} style={{ fontSize: schrift * 0.86 }}>{FARBWORT[f + 1]}</text></g>; })}</g>)}</g>;
          return (
            <g className={alt ? "alt" : ""}>
              {brett.achsen.map((a, i) => {
                const von = i / k, u = t === null ? 1 : Math.max(0, Math.min(1, (t * 1.04 - von) * k)), werte = [1, 2].map((f) => rauminhalt(brett, farben, f, a)), gleich = werte[0] === werte[1];
                return (
                  <g key={a}>
                    {[0, 1].map((f) => { const [x, y] = wo(i, f); return (
                      <g key={f} transform={`translate(${x} ${y})`} className={`stueck f${f + 1}`}>
                        <rect className={"feld" + (u >= 1 && !alt ? (gleich ? " gut" : " schlecht") : "")} x={2} y={2} width={fb - 4} height={fh - 4} rx={12} />
                        <Koerper brett={brett} farben={farben} farbe={f + 1} achse={a} b={fb} h={fh - text} u={u} />
                        {u >= 0.8 && <text x={fb / 2} y={fh - text * 0.62} style={{ fontSize: schrift }}>{werte[f]}π cm³</text>}
                      </g>
                    ); })}
                    {u >= 1 && (() => { const [x, y] = wo(i, 0), hochkant = k === 1 && reihen === 2; return <g className={"zeichen" + (gleich ? " gut" : " schlecht")} transform={`translate(${hochkant ? fb * 0.85 : x + fb} ${hochkant ? fh : y + fh - text * 0.62})`}><circle r={schrift * 0.62} /><text style={{ fontSize: schrift }}>{gleich ? "=" : "≠"}</text></g>; })()}
                  </g>
                );
              })}
            </g>
          );
        }}
      </Zeichnung>
    </div>
  );
}

/** gestrichelte Achse als Platzhalter */
const Achse = ({ achse, b, h }: { achse: Drehachse; b: number; h: number }) => <path className="platzhalter" d={achse === "links" ? `M${b / 2} ${h * 0.16}V${h * 0.92}` : `M${b * 0.14} ${h * 0.54}H${b * 0.86}`} />;

/** Körper aus Ringen: Scheibe für Scheibe von unten, in jeder Scheibe erst die hinteren Hälften von außen nach innen, dann die vorderen von innen nach außen.
 *  u = 0 bis 1: das flache Stück dreht sich, dabei wird der Körper sichtbar. Um die untere Achse liegt dieselbe Zeichnung auf der Seite. */
function Koerper({ brett, farben, farbe, achse, b, h, u }: { brett: DrehbankBrett; farben: readonly number[]; farbe: number; achse: Drehachse; b: number; h: number; u: number }) {
  const n = breiteVon(brett), hoch = brett.platte.length, liegt = achse === "unten", weit = liegt ? hoch : n, lang = liegt ? n : hoch, kipp = 0.26;
  // Scheibe z (0 = unten bzw. links), Ring r (0 = an der Achse)
  const da = (z: number, r: number) => farben[(liegt ? hoch - 1 - r : hoch - 1 - z) * n + (liegt ? z : r)] === farbe;
  const quer = 2 * weit + 0.3, laengs = lang + 2 * kipp * weit + 0.3, g = Math.min(liegt ? b / laengs : b / quer, liegt ? h / quer : h / laengs) * 0.95;
  const bogen = (r: number, y: number, vorn: boolean, rueck = false) => `${rueck ? "L" : "M"}${(rueck ? r : -r) * g} ${y}A${r * g} ${r * g * kipp} 0 0 ${vorn !== rueck ? 0 : 1} ${(rueck ? -r : r) * g} ${y}`;
  const teile: React.ReactNode[] = [], halb = (r0: number, r1: number, y: number, vorn: boolean) => `${bogen(r1, y, vorn)}${r0 ? bogen(r0, y, vorn, true) : ""}Z`;
  for (let z = 0; z < lang; z++) {
    const ringe: [number, number][] = [];
    for (let r = 0; r < weit; r++) if (da(z, r)) { const l = ringe.at(-1); if (l && l[1] === r) l[1] = r + 1; else ringe.push([r, r + 1]); }
    const y0 = -z * g, y1 = -(z + 1) * g;
    for (const [i, [a, c]] of [...ringe].reverse().entries()) teile.push(<g key={`${z}h${i}`}>{a > 0 && <path className="innen" d={`${bogen(a, y1, false)}L${a * g} ${y0}A${a * g} ${a * g * kipp} 0 0 0 ${-a * g} ${y0}Z`} />}<path className="deckel" d={halb(a, c, y1, false)} /></g>);
    for (const [i, [a, c]] of ringe.entries()) teile.push(<g key={`${z}v${i}`}><path className="wand" d={`${bogen(c, y1, true)}L${c * g} ${y0}A${c * g} ${c * g * kipp} 0 0 1 ${-c * g} ${y0}Z`} /><path className="deckel" d={halb(a, c, y1, true)} /></g>);
  }
  const mitte = liegt ? `translate(${b / 2 - (lang * g) / 2} ${h / 2 + 2}) rotate(90)` : `translate(${b / 2} ${h / 2 + (lang * g) / 2 + 2})`, dreh = Math.cos(u * Math.PI * 5);
  const flach = Array.from({ length: lang * weit }, (_, i) => [Math.floor(i / weit), i % weit]).filter(([z, r]) => da(z, r)).map(([z, r]) => `M${r * g} ${-z * g}h${g}v${-g}h${-g}Z`).join("");
  return (
    <g transform={mitte} className="koerper">
      <path className="drehachse" d={`M0 ${(kipp * weit * 0.6 + 0.25) * g}V${-(lang + kipp * weit * 0.6 + 0.25) * g}`} />
      {u < 1 && <path className="flach" transform={`scale(${dreh.toFixed(3)} 1)`} d={flach} opacity={1 - teil(u, 0.7, 0.95)} />}
      <g opacity={teil(u, 0.3, 0.85)}>{teile}</g>
    </g>
  );
}
