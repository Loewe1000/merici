// Ansicht der Brettart „gleiten“: Parabeln am Scheitel oder an ihrem Bogen ziehen, sie rasten auf Gitterpunkten ein. Die zuletzt bewegte ist gewählt, für sie
// stehen unter dem Feld Term und vier Pfeile. Nach „Prüfen“ springt an jedem Berührpunkt ein Funke über, die erste Gerade ohne Berührung wird rot und gestrichelt.
import { useId, useRef, useState } from "react";
import { beruehrt, beruehrX, FELD, ersteLeere, geradenTerm, gleitPasst, gleitTerm, type GleitenBrett, type GleitenStand } from "../../content/knobel/art-gleiten";
import type { Zelle } from "../../content/knobel";
import { FUSS, MitFuss, useZug } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { Term } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./gleiten.css";

const RAND = 0.34, WEIT = 366, S = WEIT / (16 + 2 * RAND), HOCH = (14 + 2 * RAND) * S, X = (x: number) => (x + 8 + RAND) * S, Y = (y: number) => (8 + RAND - y) * S;
const L = -8 - RAND, R = 8 + RAND, minus = (n: number) => String(n).replace("-", "−");
/** Bogen über das ganze Feld als eine Bézierkurve */
const bogen = (o: number, d: number, e: number) => { const f = (x: number) => (o * (x - d) ** 2) / 4 + e; return `M${X(L)},${Y(f(L))}Q${X(0)},${Y(f(L) + (o * (L - d) * (R - L)) / 4)} ${X(R)},${Y(f(R))}`; };
const PFEILE: [string, Zelle, string][] = [["nach links", [-1, 0], "M8,-9L-6,0L8,9Z"], ["nach rechts", [1, 0], "M-8,-9L6,0L-8,9Z"], ["nach oben", [0, 1], "M-9,8L0,-6L9,8Z"], ["nach unten", [0, -1], "M-9,-8L0,6L9,-8Z"]];

export default function GleitenAnsicht({ brett, stand, onStand }: BrettProps<GleitenBrett>) {
  const { parabeln, geraden } = brett, spielt = !!onStand, kappe = useId(), [wahl, setWahl] = useState(0), [zieht, setZieht] = useState<Zelle | null>(null);
  const griffe = useRef<{ nr: number; von: Zelle; x: number; y: number; stapel: number[] } | null>(null), t = useAblauf(), { ablauf } = useLage();
  const ort = (i: number): Zelle => (zieht && i === wahl ? zieht : stand.scheitel[i]);
  const setze = (nr: number, p: Zelle) => { if (gleitPasst(p) && p.join() !== stand.scheitel[nr].join()) onStand?.({ art: "gleiten", scheitel: stand.scheitel.map((q, i) => (i === nr ? p : q)) } satisfies GleitenStand); };
  /** Parabeln unter dem Finger: erst Scheitel (alle, die dort liegen), sonst der nächste Bogen */
  const unter = (p: Stelle): number[] => {
    const weit = Math.max(16, 24 * p.je), s = parabeln.map((_, i) => ({ i, d: Math.hypot(X(stand.scheitel[i][0]) - p.x, Y(stand.scheitel[i][1]) - p.y) })).filter((q) => q.d <= weit).sort((a, b) => a.d - b.d);
    if (s.length) return s.filter((q) => q.d < s[0].d + 0.5).map((q) => q.i);
    const x = p.x / S - 8 - RAND, b = parabeln.map((o, i) => { const [d, e] = stand.scheitel[i], a = 0.5 * o * (x - d); return { i, d: Math.abs(Y(o * (x - d) ** 2 / 4 + e) - p.y) / Math.hypot(1, a) }; }).filter((q) => q.d <= weit * 0.8).sort((a, c) => a.d - c.d);
    return b.slice(0, 1).map((q) => q.i);
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { const da = unter(p); if (!da.length) return; const nr = da.includes(wahl) ? wahl : da[0]; griffe.current = { nr, von: stand.scheitel[nr], x: p.x, y: p.y, stapel: da.includes(wahl) ? da : [] }; if (nr !== wahl) setWahl(nr); },
    fahr: (p) => { const g = griffe.current; if (!g || !p.weit) return; const q: Zelle = [Math.max(FELD.xMin, Math.min(FELD.xMax, g.von[0] + Math.round((p.x - g.x) / S))), Math.max(FELD.yMin, Math.min(FELD.yMax, g.von[1] - Math.round((p.y - g.y) / S)))]; if (q.join() !== zieht?.join()) setZieht(q); },
    hoch: () => { const g = griffe.current; griffe.current = null; if (!g) return; if (zieht) { setZieht(null); setze(g.nr, zieht); } else if (g.stapel.length > 1) setWahl(g.stapel[(g.stapel.indexOf(g.nr) + 1) % g.stapel.length]); },
    ab: () => { griffe.current = null; setZieht(null); },
  });
  const schieb = (um: Zelle) => setze(wahl, [stand.scheitel[wahl][0] + um[0], stand.scheitel[wahl][1] + um[1]]);
  useTasten(spielt, (taste) => {
    const um = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, Zelle>)[taste];
    if (um) schieb(um); else if (/^[1-4]$/.test(taste) && Number(taste) <= parabeln.length) setWahl(Number(taste) - 1); else return false;
    return true;
  });
  // sanftes Gleiten nach Pfeil und „Zurück“, beim Ziehen sofort
  const stelle = stand.scheitel.join("/"), [paar, setPaar] = useState({ von: stand.scheitel, nach: stand.scheitel });
  if (paar.nach !== stand.scheitel) setPaar({ von: paar.nach, nach: stand.scheitel });
  const u = useZug(stelle, 0.16, spielt), sicht = (i: number): Zelle => { const [a, b] = [paar.von[i], ort(i)]; return zieht || u === 1 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.5 ? b : [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };

  const leer = t === null ? -1 : ersteLeere(brett, stand), an = (g: number) => (t === null ? 0 : teil(t, (g / geraden.length) * 0.72, (g / geraden.length) * 0.72 + 0.16)), schluss = t === null ? 0 : teil(t, 0.86, 1), gut = ablauf?.status === "ok" && t !== null;
  const reihenfolge = parabeln.map((_, i) => i).sort((a, b) => Number(a === wahl) - Number(b === wahl));
  return (
    <MitFuss
      klasse="knb-gleitfeld" spielt={spielt}
      mehr={
        <div className="gl-fuss">
          <span className={`gl-term p${wahl}`}><i aria-hidden="true">{wahl + 1}</i><Term text={gleitTerm(parabeln[wahl], ort(wahl))} /></span>
          <span className="gl-pfeile">{PFEILE.map(([name, um, d]) => <button key={name} type="button" className="knb-karte" data-keep-enter aria-label={`Parabel ${wahl + 1} ${name}`} disabled={!gleitPasst([ort(wahl)[0] + um[0], ort(wahl)[1] + um[1]])} onClick={() => schieb(um)}><svg viewBox="-14 -14 28 28" aria-hidden="true"><path d={d} /></svg></button>)}</span>
        </div>
      }
      feld={
        <div className="knb" style={masse(WEIT / 40, HOCH / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} role="group" aria-label={`Geraden ${geraden.map(geradenTerm).join("; ")}. ${parabeln.map((o, i) => `Parabel ${i + 1}: ${gleitTerm(o, ort(i))}`).join(". ")}.`} {...griff}>
            <rect className="grund" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} />
            <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={HOCH - 4} rx={11} /></clipPath>
            <g className="gitter">{Array.from({ length: 17 }, (_, i) => <path key={`x${i}`} d={`M${X(i - 8)},${Y(-6)}V${Y(8)}`} />)}{Array.from({ length: 15 }, (_, i) => <path key={`y${i}`} d={`M${X(-8)},${Y(i - 6)}H${X(8)}`} />)}</g>
            <path className="achsen" d={`M${X(-8)},${Y(0)}H${X(8.28)}M${X(8.02)},${Y(0.2)}L${X(8.28)},${Y(0)}L${X(8.02)},${Y(-0.2)}M${X(0)},${Y(-6)}V${Y(8.28)}M${X(-0.2)},${Y(8.02)}L${X(0)},${Y(8.28)}L${X(0.2)},${Y(8.02)}`} />
            <g clipPath={`url(#${kappe})`}>
              {geraden.map((g, i) => { const rot = i === leer && schluss > 0, da = i !== leer && an(i) > 0 && parabeln.some((o, k) => beruehrt(o, stand.scheitel[k], g)); return <path key={i} className={"gerade" + (rot ? " rot" : da ? " da" : "")} style={rot ? { opacity: 0.4 + 0.6 * schluss } : undefined} d={`M${X(L)},${Y(g[0] * L + g[1])}L${X(R)},${Y(g[0] * R + g[1])}`} />; })}
              {reihenfolge.map((i) => <path key={i} className={`parabel p${i}` + (i === wahl && spielt ? " wahl" : "")} d={bogen(parabeln[i], ...sicht(i))} />)}
            </g>
            <g className="zahlen" aria-hidden="true">{[-6, -4, -2, 2, 4, 6].map((x) => <text key={`x${x}`} x={X(x)} y={Y(0) + 10}>{minus(x)}</text>)}{[-4, -2, 2, 4, 6].map((y) => <text key={`y${y}`} x={X(0) - 9} y={Y(y)}>{minus(y)}</text>)}</g>
            {t !== null && geraden.map((g, i) => parabeln.map((o, k) => {
              const [d] = stand.scheitel[k], x = beruehrX(o, d, g[0]), y = g[0] * x + g[1], z = an(i);
              if (z === 0 || !beruehrt(o, stand.scheitel[k], g) || Math.abs(x) > R || y > 8 + RAND || y < -6 - RAND) return null;
              return <g key={`${i}|${k}`} className="funke" transform={`translate(${X(x)} ${Y(y)}) scale(${z < 1 ? 0.6 + 1.1 * Math.sin(z * Math.PI * 0.75) : 1})`}><path d="M0,-9L2,-2L9,0L2,2L0,9L-2,2L-9,0L-2,-2Z" /></g>;
            }))}
            {reihenfolge.map((i) => { const [x, y] = sicht(i); return <g key={i} className={`griff p${i}` + (i === wahl && spielt ? " wahl" : "") + (gut && t === 1 ? " fertig" : "")} transform={`translate(${X(x)} ${Y(y)})`}>{i === wahl && spielt && <circle className="ring" r={14.5} />}<circle r={9.6} /><text>{i + 1}</text></g>; })}
          </svg>
        </div>
      }
    />
  );
}
