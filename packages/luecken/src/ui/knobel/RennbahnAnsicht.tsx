// Ansicht der Brettart „rennbahn“: Vom Start aus die Bahn ziehen, Zurückziehen nimmt sie wieder weg. Antippen eines Nachbarfelds verlängert, Antippen der
// Bahn kürzt sie bis dorthin. Nach „Prüfen“ fahren beide Autos gleich schnell: Wer den kürzeren Weg hat, wartet am Ziel.
import { type KeyboardEvent, useRef } from "react";
import { bruecken, geschlossen, laenge, type RennbahnBrett, weiter } from "../../content/knobel/art-rennbahn";
import { type Stelle, useFinger } from "./finger";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./rennbahn.css";
import "./ebenenteile.css";

const FUSS = 38, SPUR = 12.5, EINHEIT = 2.5; // 100 Einheiten je Feld, 40 cm
type Punkt = [number, number];
interface Stueck { feld: number; a: Punkt; b: Punkt; mx: number; my: number; k: number; halb: boolean }
/** Stelle auf einem Stück: s = 0 bis 1, quer = Abstand nach rechts */
function auf({ a, b, mx, my, k }: Stueck, s: number, quer: number): { x: number; y: number; winkel: number } {
  if (!k) return { x: mx + a[0] * (s - 0.5) * 100 - a[1] * quer, y: my + a[1] * (s - 0.5) * 100 + a[0] * quer, winkel: (Math.atan2(a[1], a[0]) * 180) / Math.PI };
  const w = (s * Math.PI) / 2, r = 50 + k * quer, c = Math.cos(w), n = Math.sin(w);
  return { x: mx + (b[0] - a[0]) * 50 + r * (a[0] * n - b[0] * c), y: my + (b[1] - a[1]) * 50 + r * (a[1] * n - b[1] * c), winkel: (Math.atan2(a[1] * c + b[1] * n, a[0] * c + b[0] * n) * 180) / Math.PI };
}
/** Linie im Abstand quer, von s1 bis s2 */
function linie(st: Stueck, quer: number, s1 = 0, s2 = 1): string {
  const p = auf(st, s1, quer), q = auf(st, s2, quer), f = (n: number) => +n.toFixed(2);
  return st.k ? `M${f(p.x)} ${f(p.y)}A${50 + st.k * quer} ${50 + st.k * quer} 0 0 ${st.k > 0 ? 0 : 1} ${f(q.x)} ${f(q.y)}` : `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`;
}
function stuecke(spalten: number, weg: readonly number[]): Stueck[] {
  const zu = geschlossen(weg), n = zu ? weg.length - 1 : weg.length, schritt = (d: number): Punkt => (Math.abs(d) === spalten ? [0, Math.sign(d)] : [Math.sign(d), 0]);
  return Array.from({ length: n }, (_, i) => {
    const feld = weg[i], a: Punkt = i ? schritt(feld - weg[i - 1]) : [1, 0], halb = weg[i + 1] === undefined, b = halb ? a : schritt(weg[i + 1] - feld);
    return { feld, a, b, mx: (feld % spalten) * 100 + 50, my: Math.floor(feld / spalten) * 100 + 50, k: a[1] * b[0] - a[0] * b[1] || 0, halb };
  });
}
const Baum = ({ x, y }: { x: number; y: number }) => <g className="baum" transform={`translate(${x} ${y})`}><ellipse className="schatten" cx={5} cy={27} rx={25} ry={8} /><rect x={-5} y={8} width={10} height={20} rx={3} /><path d="M0-36C16-36 22-24 20-17C30-13 29 3 17 6C12 15-10 16-15 7C-29 5-31-11-20-17C-22-26-14-36 0-36Z" /><path className="licht" d="M-10-20q5-8 13-7M-16-3q4 5 10 4" /></g>;
const Auto = ({ stelle, wer }: { stelle: { x: number; y: number; winkel: number }; wer: "rot" | "blau" }) => (
  <g className={`auto ${wer}`} transform={`translate(${stelle.x} ${stelle.y}) rotate(${stelle.winkel})`}>
    <rect className="rad" x={-12} y={-10} width={8} height={20} rx={2} /><rect className="rad" x={5} y={-10} width={8} height={20} rx={2} /><path className="lack" d="M-17-6Q-17-8.5-14-8.5H9Q18-7 18 0T9 8.5H-14Q-17 8.5-17 6Z" /><rect className="glas" x={4} y={-5.6} width={5} height={11.2} rx={2} />
    <g transform={`translate(-5 0) rotate(${-stelle.winkel})`}><circle className="schild" r={6.6} /><text y={0.5}>{wer === "rot" ? 1 : 2}</text></g>
  </g>
);

export default function RennbahnAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<RennbahnBrett>) {
  const { spalten, zeilen, start, baeume, fahnen, tippfeld } = brett, { weg } = stand, spielt = !!onStand, t = useAblauf(), { tipps } = useLage(), B = spalten * 100, H = zeilen * 100;
  const zug = useRef<{ weg: number[]; geaendert: boolean; kuerzen: number | null } | null>(null), zu = geschlossen(weg);
  const feldBei = (x: number, y: number, rand: number): number | null => { const a = Math.floor(x / 100), c = Math.floor(y / 100), u = x - a * 100, v = y - c * 100; return a < 0 || c < 0 || a >= spalten || c >= zeilen || u < rand || v < rand || u > 100 - rand || v > 100 - rand ? null : c * spalten + a; };
  const gib = (neu: number[], mit = false) => onStand?.({ art: "rennbahn", weg: neu.length > 1 ? neu : [] }, mit);
  const nimm = (neu: number[]) => { const z = zug.current!; z.weg = neu; gib(neu, z.geaendert); z.geaendert = true; };
  const kurz = (i: number): number[] => (i === 0 && zu ? weg.slice(0, -1) : weg.slice(0, i + 1));
  const { svg, griff } = useFinger(spielt, {
    runter: (p: Stelle) => {
      const f = feldBei(p.x, p.y, 0);
      if (f === null) return;
      // Weiterbauen geht vor: Antippen des Starts schließt die Bahn, Antippen eines geraden Stücks daneben kreuzt es
      const alt = weg.length ? weg : [start], i = alt.lastIndexOf(f), neu = weiter(brett, alt, f);
      if (neu) { zug.current = { weg: alt, geaendert: false, kuerzen: null }; nimm(neu); return; }
      if (i < 0) return;
      zug.current = { weg: alt, geaendert: false, kuerzen: i < alt.length - 1 ? i : zu ? 0 : null };
    },
    fahr: (p) => {
      const z = zug.current, f = feldBei(p.x, p.y, 14);
      if (!z || f === null || f === z.weg.at(-1)) return;
      if (z.kuerzen !== null) { const neu = kurz(z.kuerzen); z.kuerzen = null; if (neu.at(-1) !== f) nimm(neu); }
      if (z.weg.length > 1 && f === z.weg.at(-2)) { nimm(z.weg.slice(0, -1)); return; }
      const neu = weiter(brett, z.weg, f);
      if (neu) { nimm(neu); return; }
      // schnelle Finger überspringen ein Feld
      const ende = z.weg.at(-1)!;
      for (const d of [1, -1, spalten, -spalten]) { const a = weiter(brett, z.weg, ende + d), c = a && weiter(brett, a, f); if (c) { nimm(c); return; } }
    },
    hoch: (p) => { const z = zug.current; zug.current = null; if (z && z.kuerzen !== null && !p.weit) gib(kurz(z.kuerzen)); },
    ab: () => { zug.current = null; },
  });
  const taste = (e: KeyboardEvent) => {
    const d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: spalten, ArrowUp: -spalten } as Record<string, number>)[e.key], alt = weg.length ? weg : [start];
    if (e.key === "Backspace" && weg.length) { e.preventDefault(); gib(weg.slice(0, -1)); return; }
    if (d === undefined) return;
    e.preventDefault();
    const f = alt.at(-1)! + d, neu = alt.length > 1 && f === alt.at(-2) ? alt.slice(0, -1) : weiter(brett, alt, f);
    if (neu) gib(neu);
  };
  const st = stuecke(spalten, weg), hoch = bruecken(weg), oben = (i: number) => hoch.includes(weg[i]) && weg.indexOf(weg[i]) < i;
  const lang = [laenge(spalten, weg, 0) * EINHEIT, laenge(spalten, weg, 1) * EINHEIT], strecke = t === null ? 0 : Math.min(1, t / 0.95) * Math.max(...lang), sm = { mx: (start % spalten) * 100 + 50, my: Math.floor(start / spalten) * 100 + 50 };
  // Autos stehen hinter der Ziellinie, die in der Mitte des Startfelds liegt
  const auto = (spur: 0 | 1): { i: number; s: number } => {
    let rest = Math.min(strecke, lang[spur]) + 50;
    if (t === null || !zu || strecke >= lang[spur]) return { i: 0, s: 0.5 };
    for (let i = 0; i <= st.length; i++) { const teil = st[i % st.length], l = teil.k === 0 ? 100 : ((50 + teil.k * (spur ? -SPUR : SPUR)) * Math.PI) / 2; if (rest <= l) return { i: i % st.length, s: rest / l }; rest -= l; }
    return { i: 0, s: 0.5 };
  };
  const wagen = ([0, 1] as const).map((spur) => { const { i, s } = auto(spur), ersatz: Stueck = { feld: start, a: [1, 0], b: [1, 0], ...sm, k: 0, halb: true }, quer = spur ? -SPUR : SPUR; const p = auf(st[i] ?? ersatz, s, quer); return { i, p: s === 0.5 && i === 0 ? { ...p, x: p.x - 21 } : p, wer: spur ? "blau" as const : "rot" as const }; });
  const Strasse = ({ liste }: { liste: Stueck[] }) => <>
    <path className="saum" d={liste.map((s) => linie(s, 0, 0, s.halb ? 0.5 : 1)).join("")} /><path className="asphalt" d={liste.map((s) => linie(s, 0, 0, s.halb ? 0.5 : 1)).join("")} />
    <path className="rotspur" d={liste.map((s) => linie(s, SPUR, 0, s.halb ? 0.5 : 1)).join("")} /><path className="blauspur" d={liste.map((s) => linie(s, -SPUR, 0, s.halb ? 0.5 : 1)).join("")} /><path className="mitte" d={liste.map((s) => linie(s, 0, 0, s.halb ? 0.5 : 1)).join("")} />
  </>;
  const unten = st.filter((_, i) => !oben(i)), ueber = st.filter((_, i) => oben(i)), fehlt = fahnen.filter((f) => !weg.includes(f)).length, ende = st.at(-1);
  return (
    <div className="knb knb-rennbahn" style={masse(spalten + 0.08, zeilen + 0.08, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`-4 -4 ${B + 8} ${H + 8}`} role="application" tabIndex={spielt ? 0 : undefined} onKeyDown={spielt ? taste : undefined} aria-label={`Wiese mit ${spalten} mal ${zeilen} Feldern. ${weg.length ? `Bahn über ${st.length} Felder, ${zu ? "geschlossen" : "offen"}.` : "Noch keine Bahn."} Mit den Pfeiltasten verlängern.`} {...griff}>
        <rect className="wiese" width={B} height={H} rx={12} />
        <path className="raster" d={Array.from({ length: spalten - 1 }, (_, i) => `M${(i + 1) * 100} 0V${H}`).join("") + Array.from({ length: zeilen - 1 }, (_, i) => `M0 ${(i + 1) * 100}H${B}`).join("")} />
        {(tipps ?? 0) >= 3 && tippfeld !== undefined && <rect className="tippfeld" x={(tippfeld % spalten) * 100 + 5} y={Math.floor(tippfeld / spalten) * 100 + 5} width={90} height={90} rx={10} />}
        {!weg.length && <Strasse liste={[{ feld: start, a: [1, 0], b: [1, 0], ...sm, k: 0, halb: false }]} />}
        <Strasse liste={unten} />
        <g transform={`translate(${sm.mx} ${sm.my})`} className="ziel"><rect className="weiss" x={-5} y={-25} width={10} height={50} />{Array.from({ length: 5 }, (_, i) => <rect key={i} x={i % 2 ? 0 : -5} y={-25 + i * 10} width={5} height={10} />)}</g>
        {fahnen.map((f) => { const da = weg.includes(f); return <g key={f} transform={`translate(${(f % spalten) * 100 + 14} ${Math.floor(f / spalten) * 100 + 40})`} className={"fahne" + (da ? " da" : "")}><path className="stange" d="M0 0V-32" /><path className="tuch" d="M0-32L27-24L0-15Z" /><circle r={3} /></g>; })}
        {baeume.map((f) => <Baum key={f} x={(f % spalten) * 100 + 50} y={Math.floor(f / spalten) * 100 + 52} />)}
        {wagen.filter((w) => !oben(w.i)).map((w) => <Auto key={w.wer} stelle={w.p} wer={w.wer} />)}
        {ueber.map((s, i) => <g key={i}><path className="brueckenschatten" d={linie(s, 6, 0.06, 0.94)} /><Strasse liste={[s]} /><path className="gelaender" d={linie(s, 27, 0.1, 0.9) + linie(s, -27, 0.1, 0.9)} /></g>)}
        {wagen.filter((w) => oben(w.i)).map((w) => <Auto key={w.wer} stelle={w.p} wer={w.wer} />)}
        {(tipps ?? 0) >= 3 && tippfeld !== undefined && weg.includes(tippfeld) && <rect className="tippfeld rahmen" x={(tippfeld % spalten) * 100 + 5} y={Math.floor(tippfeld / spalten) * 100 + 5} width={90} height={90} rx={10} />}
        {spielt && !zu && (() => { const p = ende ? auf(ende, 0.5, 0) : { x: sm.mx, y: sm.my, winkel: 0 }; return <g className="spitze" transform={`translate(${p.x} ${p.y}) rotate(${p.winkel})`}><path d="M24-15L42 0L24 15" /></g>; })()}
      </svg>
      {(spielt || imSpiel) && <p className={"knb-noch fussnote" + (spielt ? "" : " aus")}>{!weg.length ? "Zieh die Bahn vom Start aus nach rechts." : `${fahnen.length - fehlt} von ${fahnen.length} ${fahnen.length === 1 ? "Fahne" : "Fahnen"}, ${zu ? "Bahn geschlossen" : "Bahn offen"}`}</p>}
    </div>
  );
}
