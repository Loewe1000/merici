// Kurvenflug: das Spielfeld als Szene. Vier Welten: Laser im All, Delfin im Meer, Surfer auf der Welle, Feuerwerk über
// der Stadt. Gitter, Achsen und Zahlen liegen immer kontrastreich darüber. Alle Farben der Szene sind fest (hell wie dunkel).
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { ankunft, flugWeg, periodeText, type Flug, type FlugPunkt } from "../kurvenflug-flug";
import { besterPlatz, wert, xText, zahlText, zielPlaetze, type Bonus, type Ergebnis, type Kasten, type KRunde, type KurvenSpiel, type Werte } from "../kurvenflug";

const BREITE = 640;
const RAND = { l: 34, r: 14, t: 12, b: 26 };

/** Dauer des Fluges in ms */
export const FLUGZEIT = 1300;

export interface Schuss { werte: Werte; nr: number }

const stil = (v: Record<string, string | number>) => v as CSSProperties;
const spaet = (t: number) => stil({ animationDelay: `${Math.round(t * FLUGZEIT)}ms` });
/** Zahl ohne Zufall je Aufruf: gleiche Szene bei jedem Zeichnen */
const streu = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

function sternPunkte(cx: number, cy: number, r: number, innen = 0.45): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const w = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * innen;
    pts.push(`${(cx + rr * Math.cos(w)).toFixed(1)},${(cy + rr * Math.sin(w)).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** Teilchen, die auseinanderfliegen (Treffer, Einschlag, Spritzer) */
function Spritzer({ x, y, t, farben, anzahl = 12, weite = 40, r = 4, fall = 0 }: { x: number; y: number; t: number; farben: string[]; anzahl?: number; weite?: number; r?: number; fall?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="kf-spritzer" aria-hidden="true">
      <circle r={weite * 0.55} className="kf-welle-ring" style={{ stroke: farben[0], ...spaet(t) }} />
      {Array.from({ length: anzahl }, (_, i) => {
        const w = (i / anzahl) * Math.PI * 2 + streu(i, 3);
        const d = weite * (0.6 + 0.7 * streu(i, anzahl));
        return <circle key={i} r={r * (0.6 + 0.6 * streu(i, 7))} fill={farben[i % farben.length]} className="kf-teil"
          style={{ ...spaet(t), ...stil({ "--dx": `${(Math.cos(w) * d).toFixed(1)}px`, "--dy": `${(Math.sin(w) * d + fall).toFixed(1)}px` }) }} />;
      })}
    </g>
  );
}

// ---------- Figuren (Nase zeigt nach rechts, Mitte bei 0|0) ----------

function Delfin() {
  return (
    <g>
      <path d="M-24 2 C-33 -6 -38 -10 -40 -13 C-33 -13 -28 -10 -24 -6 C-23 -10 -20 -12 -16 -11 C-14 -5 -16 -2 -24 2 Z" fill="#4d6f8f" stroke="#1d3850" strokeWidth="1.5" />
      <path d="M-26 1 C-16 -12 2 -17 16 -10 C20 -8 22 -5 24 -3 C29 -2 33 -1 34 1 C30 4 24 4 21 4 C12 12 -8 13 -26 1 Z" fill="#6f93b4" stroke="#1d3850" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M-18 5 C-4 11 10 10 21 4 C25 4 28 3.5 31 2.5 C20 1 -2 7 -18 5 Z" fill="#dbeaf6" />
      <path d="M-6 -13 C-4 -22 2 -26 7 -26 C4 -21 5 -17 8 -13 Z" fill="#4d6f8f" stroke="#1d3850" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M2 6 C0 13 -4 17 -9 18 C-7 13 -7 10 -6 7 Z" fill="#4d6f8f" stroke="#1d3850" strokeWidth="1.3" />
      <circle cx="16" cy="-4" r="2" fill="#10202e" />
    </g>
  );
}

function Surfer() {
  return (
    <g>
      <path d="M-27 3 C-12 -1 14 -1 30 1 C24 8 -14 10 -27 3 Z" fill="#ffb02e" stroke="#7a4300" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-14 4 L18 3" stroke="#d6336c" strokeWidth="2.5" />
      <path d="M-9 1 L-6 -10 L1 -13 L8 -8 L9 1" fill="none" stroke="#14314f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 -13 L4 -23" stroke="#d6336c" strokeWidth="8" strokeLinecap="round" />
      <path d="M3 -20 L-10 -19 M3 -20 L15 -23" stroke="#a4643c" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="6" cy="-30" r="5.5" fill="#c58a5c" stroke="#14314f" strokeWidth="1.5" />
      <path d="M0 -31 C1 -38 11 -38 12 -31 C8 -33 4 -33 0 -31 Z" fill="#3a2410" />
    </g>
  );
}

function Rakete() {
  return (
    <g>
      <path d="M-12 -5 C-24 -6 -30 -2 -36 0 C-30 2 -24 6 -12 5 Z" fill="#ffb02e" className="kf-flamme" />
      <path d="M-12 -3 C-18 -3 -21 -1 -25 0 C-21 1 -18 3 -12 3 Z" fill="#fff3b0" className="kf-flamme" />
      <path d="M-12 -6 L-18 -13 L-4 -7 Z M-12 6 L-18 13 L-4 7 Z" fill="#e0436a" stroke="#fff" strokeWidth="1.2" />
      <path d="M-13 -7 L8 -7 C16 -6 20 -3 23 0 C20 3 16 6 8 7 L-13 7 Z" fill="#eef1ff" stroke="#3b2f6b" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 -5.5 C17 -4 20 -2 23 0 C20 2 17 4 12 5.5 Z" fill="#e0436a" />
      <circle cx="2" cy="0" r="3.5" fill="#63c7ff" stroke="#3b2f6b" strokeWidth="1.5" />
    </g>
  );
}

const FIGUR_GROSS = 1.3;

const FIGUR: Partial<Record<KurvenSpiel, () => ReactNode>> = { parabel: Delfin, welle: Surfer, potenz: Rakete };

interface BildPunkt { x: number; y: number; t: number; winkel: number }

/** Die Figur fliegt einmal die Bahn ab und bleibt am Ende stehen. Mit `halt` steht sie fest an einer Stelle (Vorschau) */
function Flieger({ spiel, punkte, sturz, halt, spaeter = 0, hoeher = 0, mass = 1 }: { spiel: KurvenSpiel; punkte: BildPunkt[]; sturz: boolean; halt?: number; spaeter?: number; hoeher?: number; mass?: number }) {
  const ref = useRef<SVGGElement>(null);
  const bahn = useRef(punkte);
  const Figur = FIGUR[spiel]!;
  useEffect(() => {
    const weg = bahn.current;
    if (!weg.length) return;
    const ende = weg[weg.length - 1].t;
    const setze = (t: number) => {
      const q = weg.find((p) => p.t >= t) ?? weg[weg.length - 1];
      let w = q.winkel;
      // der Surfer lehnt sich nur, er fährt nicht senkrecht
      if (spiel === "welle") w = Math.max(-45, Math.min(45, w));
      ref.current?.setAttribute("transform", `translate(${q.x.toFixed(1)} ${(q.y - hoeher).toFixed(1)}) rotate(${w.toFixed(1)}) scale(${mass})`);
    };
    if (halt !== undefined) { setze(halt * ende); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setze(ende); return; }
    let start: number | null = null;
    let bild = 0;
    const lauf = (jetzt: number) => {
      start ??= jetzt;
      const t = Math.min(ende, (jetzt - start) / FLUGZEIT - spaeter);
      // Begleiter erscheinen erst, wenn sie an der Reihe sind
      ref.current?.setAttribute("visibility", t < 0 ? "hidden" : "visible");
      setze(Math.max(0, t));
      if (t < ende) bild = requestAnimationFrame(lauf);
    };
    setze(0);
    bild = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(bild);
  }, [spiel, halt, spaeter, hoeher, mass]);
  if (!punkte.length) return null;
  return (
    <g ref={ref} className="kf-flieger" aria-hidden="true">
      <g className={sturz ? "kf-sturz" : undefined} style={spaet(punkte[punkte.length - 1].t)}><g transform={`scale(${FIGUR_GROSS})`}><Figur /></g></g>
    </g>
  );
}

// ---------- Hintergründe ----------

interface Feld { id: string; w: number; h: number; x: number; y: number; px: (x: number) => number; py: (y: number) => number }

function Himmel({ spiel, g }: { spiel: KurvenSpiel; g: Feld }) {
  const { x, y, w, h, id } = g;
  const sterne = (n: number) => Array.from({ length: n }, (_, i) => (
    <circle key={i} cx={x + streu(i, 1) * w} cy={y + streu(i, 2) * h} r={0.7 + 1.6 * streu(i, 4) ** 3} fill="#fff" opacity={0.3 + 0.5 * streu(i, 5)} className={i % 9 === 0 ? "kf-funkel" : undefined} />
  ));
  const verlauf = (name: string, farben: [number, string][]) => (
    <linearGradient id={id + name} x1="0" y1="0" x2="0" y2="1">{farben.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
  );
  if (spiel === "laser") {
    return (
      <g aria-hidden="true">
        <defs>
          {verlauf("h", [[0, "#0b1030"], [1, "#171a45"]])}
          <radialGradient id={id + "n"}><stop offset="0" stopColor="#7a4fd6" stopOpacity="0.45" /><stop offset="1" stopColor="#7a4fd6" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}h)`} />
        <ellipse cx={x + w * 0.78} cy={y + h * 0.25} rx={w * 0.34} ry={h * 0.2} fill={`url(#${id}n)`} />
        <ellipse cx={x + w * 0.2} cy={y + h * 0.82} rx={w * 0.3} ry={h * 0.18} fill={`url(#${id}n)`} />
        {sterne(70)}
      </g>
    );
  }
  if (spiel === "potenz") {
    const haeuser = Array.from({ length: 13 }, (_, i) => ({ bx: x + (i * w) / 13, bw: w / 13 - 3, bh: h * (0.05 + 0.1 * streu(i, 9)) }));
    return (
      <g aria-hidden="true">
        <defs>{verlauf("h", [[0, "#120c31"], [0.7, "#2a1a52"], [1, "#4a2a62"]])}</defs>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}h)`} />
        {sterne(50)}
        <circle cx={x + w * 0.11} cy={y + h * 0.1} r={20} fill="#fdf3c8" opacity="0.9" />
        <circle cx={x + w * 0.11 + 9} cy={y + h * 0.1 - 5} r={18} fill="#181040" />
        {haeuser.map((b, i) => (
          <g key={i}>
            <rect x={b.bx} y={y + h - b.bh} width={b.bw} height={b.bh} fill="#0c0822" />
            {[0, 1, 2, 3].map((k) => streu(i, k + 11) > 0.45 && <rect key={k} x={b.bx + 6 + (k % 2) * (b.bw - 18)} y={y + h - b.bh + 7 + Math.floor(k / 2) * 14} width={6} height={7} fill="#ffd873" opacity="0.55" />)}
          </g>
        ))}
      </g>
    );
  }
  if (spiel === "parabel") {
    const meer = g.py(0);
    let oben = `M${x} ${meer}`;
    for (let i = 0; i < Math.ceil(w / 40) + 2; i++) oben += " q10 -7 20 0 t20 0";
    return (
      <g aria-hidden="true">
        <defs>{verlauf("h", [[0, "#9fd8ff"], [1, "#e9f8ff"]])}{verlauf("w", [[0, "#62c3e6"], [1, "#1f6f9e"]])}</defs>
        <rect x={x} y={y} width={w} height={meer - y} fill={`url(#${id}h)`} />
        <circle cx={x + w * 0.88} cy={y + h * 0.1} r={24} fill="#ffd34d" />
        {[[0.16, 0.12, 1], [0.6, 0.07, 0.75]].map(([cx, cy, s], i) => (
          <path key={i} transform={`translate(${x + w * cx} ${y + h * cy}) scale(${s})`} d="M-34 10a14 14 0 0 1 8-25a20 20 0 0 1 37-4a16 16 0 0 1 22 16a9 9 0 0 1 -3 13z" fill="#fff" opacity="0.9" />
        ))}
        <rect x={x} y={meer} width={w} height={y + h - meer} fill={`url(#${id}w)`} />
        <path d={oben + ` L${x + w + 80} ${meer + 14} L${x} ${meer + 14} Z`} fill="#62c3e6" className="kf-duenung" />
        {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={x + streu(i, 21) * w} cy={meer + 24 + streu(i, 22) * (y + h - meer - 40)} r={2 + 3 * streu(i, 23)} fill="none" stroke="#fff" opacity="0.45" />)}
      </g>
    );
  }
  const boden = y + h - 30;
  let kamm = `M${x - 40} ${boden}`;
  for (let i = 0; i < Math.ceil(w / 40) + 3; i++) kamm += " q10 -8 20 0 t20 0";
  return (
    <g aria-hidden="true">
      <defs>{verlauf("h", [[0, "#bfe3ff"], [0.65, "#ffe9d2"], [1, "#ffd5ab"]])}</defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}h)`} />
      <circle cx={x + w * 0.9} cy={y + h * 0.13} r={26} fill="#ffb43a" />
      <path d={kamm + ` L${x + w + 80} ${y + h} L${x - 40} ${y + h} Z`} fill="#2d8fc4" opacity="0.85" className="kf-duenung" />
    </g>
  );
}

/** Wand in der Art der Welt; die freie Kante ist immer rot, damit die Grenze klar ist */
function Wandbild({ spiel, x, oben, unten, vonUnten }: { spiel: KurvenSpiel; x: number; oben: number; unten: number; vonUnten: boolean }) {
  const h = Math.max(2, unten - oben);
  const kante = vonUnten ? oben : unten;
  const linie = <path d={`M${x - 11} ${kante}H${x + 11}`} stroke="#e3263f" strokeWidth="4" strokeLinecap="round" />;
  if (spiel === "laser") {
    return (
      <g>
        <rect x={x - 9} y={oben} width={18} height={h} fill="#ff4d6d" opacity="0.28" />
        <rect x={x - 5} y={oben} width={10} height={h} fill="#ff4d6d" />
        <path d={`M${x} ${oben}V${unten}`} stroke="#ffd0d8" strokeWidth="3" strokeDasharray="9 7" className="kf-schild" />
        {linie}
      </g>
    );
  }
  const reihen = Math.ceil(h / 11);
  if (spiel === "potenz") {
    return (
      <g>
        <rect x={x - 7} y={oben} width={14} height={h} fill="#c4503f" stroke="#ffb4a0" strokeWidth="1.5" />
        {Array.from({ length: reihen }, (_, i) => {
          const y = oben + i * 11;
          return <path key={i} d={`M${x - 7} ${y}h14 M${x + (i % 2 ? -2 : 2)} ${y}v${Math.min(11, unten - y)}`} stroke="#5a1d17" strokeWidth="1.4" fill="none" />;
        })}
        {linie}
      </g>
    );
  }
  if (vonUnten) {
    // Fels aus dem Wasser
    let d = `M${x - 6} ${oben}L${x + 6} ${oben}`;
    for (let i = 1; i <= reihen; i++) d += `L${x + 7 + 5 * streu(i, 31)} ${Math.min(unten, oben + i * 11)}`;
    for (let i = reihen; i >= 1; i--) d += `L${x - 7 - 5 * streu(i, 37)} ${Math.min(unten, oben + i * 11)}`;
    return <g><path d={d + "Z"} fill="#7b6a63" stroke="#3f332f" strokeWidth="2" strokeLinejoin="round" />{linie}</g>;
  }
  if (spiel === "parabel") {
    // Fischernetz an einem Seil
    return (
      <g>
        <rect x={x - 7} y={oben} width={14} height={h} fill="#8a5a2b" opacity="0.25" />
        {Array.from({ length: Math.ceil(h / 10) }, (_, i) => {
          const y = oben + i * 10, y2 = Math.min(unten, y + 10);
          return <path key={i} d={`M${x - 7} ${y}L${x + 7} ${y2}M${x + 7} ${y}L${x - 7} ${y2}`} stroke="#6b431c" strokeWidth="1.8" />;
        })}
        <path d={`M${x - 7} ${oben}V${unten}M${x + 7} ${oben}V${unten}`} stroke="#6b431c" strokeWidth="2.5" />
        {linie}
      </g>
    );
  }
  return (
    <g>
      <rect x={x - 7} y={oben} width={14} height={h} fill="#9a6a3c" stroke="#54361a" strokeWidth="2" />
      {Array.from({ length: reihen }, (_, i) => <path key={i} d={`M${x - 7} ${oben + i * 11}h14`} stroke="#54361a" strokeWidth="1.5" />)}
      {linie}
    </g>
  );
}

/** Zielbild; `ring` ist die Trefferzone, der Punkt in der Mitte die genaue Stelle */
function Zielbild({ spiel, cx, cy, ring }: { spiel: KurvenSpiel; cx: number; cy: number; ring: number }) {
  if (spiel === "laser") {
    return <><polygon points={sternPunkte(cx, cy, ring + 7, 0.5)} className="kf-form" /><circle cx={cx} cy={cy} r={3} className="kf-kern" /></>;
  }
  if (spiel === "potenz") {
    return (
      <>
        <ellipse cx={cx} cy={cy} rx={ring + 2} ry={ring + 3} className="kf-form" />
        <path d={`M${cx - 7} ${cy - ring - 4}h14 M${cx - 7} ${cy + ring + 4}h14 M${cx} ${cy + ring + 4}v7`} stroke="#ffd873" strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={3.5} className="kf-kern" />
      </>
    );
  }
  return (
    <>
      <circle cx={cx} cy={cy} r={ring + 1} className="kf-form" />
      <circle cx={cx} cy={cy} r={ring + 1} className="kf-streifen" strokeDasharray={`${(((ring + 1) * Math.PI) / 4).toFixed(2)}`} />
      <circle cx={cx} cy={cy} r={3.5} className="kf-kern" />
    </>
  );
}

/** Das Bonus-Ding der Welt: Kristall, Fisch, Münze, Laterne; Mitte bei 0|0 */
export function Bonusding({ spiel }: { spiel: KurvenSpiel }) {
  if (spiel === "laser") {
    return <g><path d="M0 -15L11 -3L0 15L-11 -3Z" fill="#7df9ff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><path d="M-11 -3H11M0 -15L-4 -3L0 15" fill="none" stroke="#1b6f9e" strokeWidth="1.3" /></g>;
  }
  if (spiel === "parabel") {
    return <g><path d="M-7 0C-1 -10 11 -9 15 0C11 9 -1 10 -7 0ZM-6 0L-15 -8V8Z" fill="#ff9f1c" stroke="#7a3d00" strokeWidth="2" strokeLinejoin="round" /><circle cx="9" cy="-2" r="2" fill="#10202e" /></g>;
  }
  if (spiel === "welle") {
    return <g><circle r="13" fill="#ffd23f" stroke="#8a5a00" strokeWidth="2.5" /><circle r="8" fill="none" stroke="#b97e00" strokeWidth="1.5" /><path d="M0 -6L2 -2L6 -1.5L3 1.5L4 6L0 3.5L-4 6L-3 1.5L-6 -1.5L-2 -2Z" fill="#8a5a00" /></g>;
  }
  return <g><ellipse rx="11" ry="12" fill="#5ee38a" stroke="#eafff0" strokeWidth="2" /><path d="M-6 -13h12M-6 13h12M0 13v6" stroke="#ffd873" strokeWidth="3" strokeLinecap="round" /><path d="M-5 -8q-4 8 0 16M5 -8q4 8 0 16" fill="none" stroke="#1f7a46" strokeWidth="1.5" /></g>;
}

export interface BonusStand { stelle: Bonus; y: number | null; gefangen: boolean }

export interface Show { runden: number; kronen: number; boni: number; punkte: number; best: number; neu: boolean; ziele: number }

/** Schlussbild nach der letzten Runde: eine Parade, je mehr Kronen und Boni, desto größer das Feuerwerk */
function Schlussshow({ spiel, show, x, y, w, h, meer }: { spiel: KurvenSpiel; show: Show; x: number; y: number; w: number; h: number; meer: number }) {
  const feuer = 4 + 2 * show.kronen + 2 * show.boni;
  // Feuerwerk über der Stadt: jede gezündete Laterne steigt noch einmal auf
  const anzahl = spiel === "potenz" ? Math.min(12, show.ziele + show.boni) : show.runden + show.boni;
  const Figur = FIGUR[spiel];
  return (
    <g className="kf-show" aria-hidden="true">
      <rect x={x} y={y} width={w} height={h} fill="#0b1030" opacity="0.28" />
      {Array.from({ length: feuer }, (_, i) => (
        <Spritzer key={i} x={x + w * (0.1 + 0.8 * streu(i, 51))} y={y + h * (0.28 + 0.4 * streu(i, 52))} t={(i / feuer) * 1.2} farben={SPRITZ[spiel].slice(i % 2)} anzahl={16} weite={44 + 36 * streu(i, 53)} fall={20} />
      ))}
      {Array.from({ length: anzahl }, (_, i) => {
        const links = x + w * (0.08 + (0.84 * (i + 0.5)) / anzahl);
        const verz = { animationDelay: `${i * 0.14}s` };
        return (
          <g key={"p" + i} transform={`translate(${links.toFixed(1)} ${(spiel === "parabel" || spiel === "welle" ? meer : y + h * 0.86).toFixed(1)})`}>
            <g className={spiel === "parabel" ? "kf-sprung" : spiel === "welle" ? "kf-huepf" : "kf-steigen"} style={verz}>
              {i >= show.runden || !Figur || spiel === "potenz" ? <g transform="scale(1.3)"><Bonusding spiel={spiel} /></g> : <Figur />}
            </g>
          </g>
        );
      })}
      <g transform={`translate(${x + w / 2} ${y + 54})`}>
        <g className="kf-neu">
          <rect x={-170} y={-36} width={340} height={78} rx={16} fill="#fff" stroke="#14213d" strokeWidth="2" />
          <text y={-4} textAnchor="middle" className="kf-show-gross">{show.punkte} Punkte</text>
          <text y={29} textAnchor="middle" className="kf-show-klein">{show.neu ? "Neuer Bestwert!" : `Dein Bestwert: ${show.best}`}</text>
        </g>
      </g>
    </g>
  );
}

const SPRITZ: Record<KurvenSpiel, string[]> = {
  laser: ["#ffe066", "#fff", "#7df9ff"], parabel: ["#ffd23f", "#fff", "#ff6b35"], welle: ["#ffd23f", "#fff", "#ff5d8f"], potenz: ["#ffd23f", "#ff5d8f", "#63e6ff", "#a6ff7a"],
};
const EINSCHLAG: Record<KurvenSpiel, string[]> = {
  laser: ["#ff4d6d", "#ffd0d8"], parabel: ["#ffffff", "#bfeaff"], welle: ["#ffffff", "#9fdcff"], potenz: ["#ff8a5c", "#c4503f", "#ffd873"],
};

export function Plot({ runde, werte, live, loesung, spuren, ergebnis, kompakt, bonus, onBonus, begleiter = 0, show, gezuendet = 0 }: {
  runde: KRunde; werte?: Werte; live?: Werte | null; loesung?: Werte | null; spuren?: Schuss[]; ergebnis?: Ergebnis | null; kompakt?: boolean;
  bonus?: BonusStand | null; onBonus?: (y: number) => void; begleiter?: number; show?: Show | null; gezuendet?: number;
}) {
  const id = "kf" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const f = runde.fenster;
  const spiel = runde.spiel;
  const pw = BREITE - RAND.l - RAND.r;
  const sx = pw / (f.x1 - f.x0);
  const ph = f.gleich ? sx * (f.y1 - f.y0) : 480;
  const sy = ph / (f.y1 - f.y0);
  const hoehe = ph + RAND.t + RAND.b;
  const px = (x: number) => RAND.l + (x - f.x0) * sx;
  const py = (y: number) => RAND.t + (f.y1 - y) * sy;
  const g: Feld = { id, x: RAND.l, y: RAND.t, w: pw, h: ph, px, py };
  const dunkel = spiel === "laser" || spiel === "potenz";

  const bahn = (w: Werte): string => {
    let d = "";
    let vorher: number | null = null;
    for (let i = 0; i <= 480; i++) {
      const x = f.x0 + ((f.x1 - f.x0) * i) / 480;
      const y = wert(runde, w, x);
      if (!Number.isFinite(y) || Math.abs(y) > 1e3) { vorher = null; continue; }
      const sprung = vorher !== null && Math.abs(y - vorher) > 0.6 * (f.y1 - f.y0);
      d += (vorher === null || sprung ? "M" : "L") + px(x).toFixed(1) + " " + py(y).toFixed(1);
      vorher = y;
    }
    return d;
  };
  const linie = (s: { x: number; y: number }[]) => "M" + s.map((p) => `${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join("L");

  const xTicks: number[] = [];
  for (let k = Math.ceil(f.x0 / f.xTeil - 1e-9); k * f.xTeil <= f.x1 + 1e-9; k++) xTicks.push(k * f.xTeil);
  const yTicks: number[] = [];
  for (let k = Math.ceil(f.y0 / f.yTeil - 1e-9); k * f.yTeil <= f.y1 + 1e-9; k++) yTicks.push(k * f.yTeil);
  const nullX = f.x0 <= 0 && f.x1 >= 0;
  const nullY = f.y0 <= 0 && f.y1 >= 0;

  const letzte = spuren && spuren.length ? spuren[spuren.length - 1] : null;
  const flug: Flug | null = letzte ? flugWeg(runde, letzte.werte, sx, sy) : null;
  const endet = flug ? Math.max(0, ...flug.stuecke.map((s) => s[s.length - 1].t), ...flug.einschlaege.map((e) => e.t)) : 0;
  const bildPunkte: BildPunkt[] = flug ? flug.stuecke.flatMap((s: FlugPunkt[]) => s.map((p, i) => {
    const a = s[Math.max(0, i - 2)], b = s[Math.min(s.length - 1, i + 2)];
    return { x: px(p.x), y: py(p.y), t: p.t, winkel: (Math.atan2(py(b.y) - py(a.y), px(b.x) - px(a.x)) * 180) / Math.PI };
  })) : [];
  const zeiten = runde.ziele.map((z) => (flug ? ankunft(flug, z.x, z.y, runde.tol) : null));
  const geschafft = !!ergebnis?.ok;

  const ring = Math.max(12, runde.tol * Math.min(sx, sy));
  const figur = FIGUR[spiel];
  const fs = kompakt ? 26 : 19;

  // Beschriftungen so setzen, dass sie sich nicht gegenseitig, keine Ziele, Wände oder Achsenzahlen verdecken
  const rahmen: Kasten = { x: RAND.l, y: RAND.t, w: pw, h: ph };
  const belegt: Kasten[] = [];
  const ringR = ring + (spiel === "laser" ? 7 : 4);
  for (const z of runde.ziele) belegt.push({ x: px(z.x) - ringR, y: py(z.y) - ringR, w: 2 * ringR, h: 2 * ringR });
  for (const w of runde.waende) {
    const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
    belegt.push({ x: px(w.x) - 9, y: py(bis), w: 18, h: py(von) - py(bis) });
  }
  if (!kompakt) {
    for (const x of xTicks) belegt.push({ x: px(x) - 17, y: (nullY ? py(0) : RAND.t + ph) + 3, w: 34, h: 19 });
    for (const y of yTicks) belegt.push({ x: (nullX ? px(0) : RAND.l) - 32, y: py(y) - 10, w: 27, h: 20 });
  }
  if (bonus) {
    belegt.push({ x: px(bonus.stelle.x) - 34, y: RAND.t, w: 68, h: 24 });
    if (bonus.y !== null) belegt.push({ x: px(bonus.stelle.x) - 18, y: py(bonus.y) - 18, w: 36, h: 36 });
  }
  const platz = (plaetze: Kasten[]) => { const k = plaetze[besterPlatz(plaetze, belegt, rahmen)]; belegt.push(k); return k; };
  const zielTexte = kompakt ? [] : runde.ziele.map((z) => {
    const text = `${z.name}(${xText(runde, z.x)} | ${zahlText(z.y)})`;
    return { text, k: platz(zielPlaetze(px(z.x), py(z.y), ringR, text.length * 10, 21)) };
  });
  const wandTexte = kompakt ? [] : runde.waende.slice(0, 1).map((w) => {
    const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
    const breit = runde.wandName.length * 10;
    return platz([0.5, 0.75, 0.25, 0.9, 0.1].flatMap((t) => {
      const y = py(bis) + t * (py(von) - py(bis)) - 10;
      return [{ x: px(w.x) + 14, y, w: breit, h: 20 }, { x: px(w.x) - 14 - breit, y, w: breit, h: 20 }];
    }));
  });

  // Nach einem Fehlversuch: wo die eigene Kurve an der Stelle des Ziels wirklich ist
  const fehlt = ergebnis ? (ergebnis.abweichung.includes(null) ? ergebnis.abweichung.indexOf(null) : ergebnis.treffer.indexOf(false)) : -1;
  const lot = !kompakt && ergebnis && !ergebnis.ok && letzte ? runde.ziele.flatMap((z, i) => {
    if (i !== fehlt) return [];
    const v = wert(runde, letzte.werte, z.x);
    const wo = xText(runde, z.x);
    const da = Number.isFinite(v);
    const rund2 = Math.round(v * 100) / 100;
    const text = da ? `f(${wo}) ${Math.abs(rund2 - v) > 1e-6 ? "≈" : "="} ${zahlText(rund2)}` : `f(${wo}) gibt es nicht`;
    const yk = da ? Math.min(f.y1 - 0.25, Math.max(f.y0 + 0.25, v)) : z.y;
    const k = platz(zielPlaetze(px(z.x), py(yk), 9, text.length * 10, 21));
    return [{ i, x: px(z.x), y1: py(z.y), y2: py(yk), da, text, k }];
  }) : [];

  // Lehrreiches Beiwerk zum letzten Versuch: Steigungsdreieck (Laser) bzw. Mittellinie und Periode (Welle)
  let beiwerk: ReactNode = null;
  if (letzte && !kompakt && spiel === "laser") {
    const { m, b } = letzte.werte;
    const x2 = 1, y2 = b + m;
    if (Math.abs(m) > 1e-9) {
      beiwerk = (
        <g className="kf-erklaer" style={spaet(0.55)}>
          <path d={`M${px(0)} ${py(b)}H${px(x2)}V${py(y2)}`} />
          <text x={(px(0) + px(x2)) / 2} y={py(b) + (m > 0 ? 17 : -7)} textAnchor="middle">1</text>
          <text x={px(x2) + 7} y={(py(b) + py(y2)) / 2 + 6}>{zahlText(m)}</text>
        </g>
      );
    }
  }
  if (letzte && !kompakt && spiel === "welle") {
    const { b, d } = letzte.werte;
    const T = (2 * Math.PI) / b;
    const text = `Periode ${periodeText(b)}`;
    // eine Periode darf irgendwo beginnen: die erste Stelle, an der Klammer und Wort nichts verdecken
    const kaesten: { x: number; y: number; k: Kasten }[] = [];
    for (const y of [f.y0 + 1.1, f.y1 - 1.3, f.y0 + 2.1, f.y1 - 2.4, f.y0 + 3.1, f.y0 + 0.4]) {
      for (let x = f.x0 + 0.1; x + T <= f.x1; x += Math.PI / 4) {
        const breit = Math.max(T * sx, text.length * 10);
        kaesten.push({ x, y, k: { x: px(x + T / 2) - breit / 2 - 2, y: py(y) - 30, w: breit + 4, h: 33 } });
      }
    }
    const frei = kaesten.find(({ k }) => belegt.every((o) => k.x + k.w <= o.x || o.x + o.w <= k.x || k.y + k.h <= o.y || o.y + o.h <= k.y));
    // kein Platz für die Klammer: dann nur das Wort
    const nurWort = frei ? null : platz([f.y0 + 0.4, f.y1 - 1].flatMap((y) => [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => ({ x: RAND.l + t * pw - text.length * 5, y: py(y) - 22, w: text.length * 10, h: 22 }))));
    beiwerk = (
      <g className="kf-erklaer" style={spaet(1)}>
        <path d={`M${RAND.l} ${py(d)}H${RAND.l + pw}`} strokeDasharray="3 6" />
        {frei && <path d={`M${px(frei.x)} ${py(frei.y) - 8}V${py(frei.y)}H${px(frei.x + T)}V${py(frei.y) - 8}`} />}
        {frei && <text x={px(frei.x + T / 2)} y={py(frei.y) - 8} textAnchor="middle">{text}</text>}
        {nurWort && <text x={nurWort.x} y={nurWort.y + 17}>{text}</text>}
      </g>
    );
  }

  // Wasser unter der gefahrenen Welle
  const wasser = spiel === "welle" && letzte ? (() => {
    let d = `M${RAND.l} ${RAND.t + ph}`;
    for (let i = 0; i <= 240; i++) {
      const x = f.x0 + ((f.x1 - f.x0) * i) / 240;
      d += `L${px(x).toFixed(1)} ${py(wert(runde, letzte.werte, x)).toFixed(1)}`;
    }
    return d + `L${RAND.l + pw} ${RAND.t + ph}Z`;
  })() : null;

  const kanone = spiel === "laser" && werte ? { y: py(werte.b), winkel: (-Math.atan(werte.m * (sy / sx)) * 180) / Math.PI } : null;

  return (
    <svg viewBox={`0 0 ${BREITE} ${hoehe}`} className={`kf-svg kf-${spiel}` + (dunkel ? " kf-nacht" : " kf-tag") + (kompakt ? " kompakt" : "")} role="img" aria-label="Koordinatensystem mit Zielen und der geflogenen Kurve">
      <defs><clipPath id={id + "k"}><rect x={RAND.l} y={RAND.t} width={pw} height={ph} rx={10} /></clipPath></defs>
      <rect x={0} y={0} width={BREITE} height={hoehe} rx={14} className="kf-rahmen" />
      <g clipPath={`url(#${id}k)`}>
        <Himmel spiel={spiel} g={g} />
        {/* Laternen aus früheren Runden bleiben klein über den Dächern hängen */}
        {Array.from({ length: show ? 0 : gezuendet }, (_, i) => (
          <g key={"lat" + i} transform={`translate(${(RAND.l + pw * (0.07 + ((i * 0.137) % 0.86))).toFixed(1)} ${(RAND.t + ph - 56 - 18 * streu(i, 61)).toFixed(1)})`} opacity="0.75" aria-hidden="true">
            <circle r={13} fill="#ffd873" opacity="0.22" />
            <ellipse rx={5.5} ry={6.5} fill="#ffb35c" /><path d="M-3 -7h6M-3 7h6" stroke="#fff3c4" strokeWidth="1.5" />
          </g>
        ))}
        {wasser && <g key={"see" + letzte!.nr} className="kf-see"><path d={wasser} fill="#2d8fc4" opacity="0.38" /></g>}
      </g>
      {xTicks.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={RAND.t} y2={RAND.t + ph} className="kf-gitter" />)}
      {yTicks.map((y) => <line key={"gy" + y} y1={py(y)} y2={py(y)} x1={RAND.l} x2={RAND.l + pw} className="kf-gitter" />)}
      {nullX && <line x1={px(0)} x2={px(0)} y1={RAND.t} y2={RAND.t + ph} className="kf-achse" />}
      {nullY && <line y1={py(0)} y2={py(0)} x1={RAND.l} x2={RAND.l + pw} className="kf-achse" />}
      {bonus && (
        <g className="kf-bonus-spalte">
          <rect x={px(bonus.stelle.x) - 30} y={RAND.t} width={60} height={ph} className="kf-bonus-feld"
            onClick={(e) => {
              const svg = e.currentTarget.ownerSVGElement;
              const m = svg?.getScreenCTM();
              if (!svg || !m || !onBonus) return;
              const p = svg.createSVGPoint();
              p.x = e.clientX; p.y = e.clientY;
              const v = f.y1 - (p.matrixTransform(m.inverse()).y - RAND.t) / sy;
              onBonus(Math.round(v / bonus.stelle.schritt) * bonus.stelle.schritt);
            }} />
          <path d={`M${px(bonus.stelle.x)} ${RAND.t}V${RAND.t + ph}`} className="kf-bonus-linie" />
        </g>
      )}
      <g clipPath={`url(#${id}k)`} className="kf-durch">
        {runde.waende.map((w, i) => {
          const getroffen = !!ergebnis?.wandTreffer[i];
          const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
          return (
            <g key={"w" + i + (letzte?.nr ?? 0)} className={getroffen ? "kf-wand getroffen" : "kf-wand"} style={spaet(flug?.einschlaege.find((e) => e.wand === i)?.t ?? 1)}>
              <Wandbild spiel={spiel} x={px(w.x)} oben={py(bis)} unten={py(von)} vonUnten={w.von <= -1e3} />
            </g>
          );
        })}
        {spuren?.slice(0, -1).slice(-3).map((s, i, alle) => (
          <path key={"alt" + s.nr} d={bahn(s.werte)} className="kf-bahn alt" style={{ opacity: 0.2 + (0.3 * (i + 1)) / alle.length }} />
        ))}
        {live && <path d={bahn(live)} className="kf-bahn live" />}
        {loesung && <path d={bahn(loesung)} className="kf-bahn loesung" />}
        {flug && (
          <g key={"flug" + letzte!.nr}>
            {flug.rest.map((s, i) => s.length > 1 && <path key={"r" + i} d={linie(s)} className="kf-bahn rest" style={spaet(endet)} />)}
            {flug.stuecke.map((s, i) => {
              const t0 = s[0].t, dauer = Math.max(0.02, s[s.length - 1].t - t0);
              const zug = stil({ animationDelay: `${Math.round(t0 * FLUGZEIT)}ms`, animationDuration: `${Math.round(dauer * FLUGZEIT)}ms` });
              return (
                <g key={i}>
                  <path d={linie(s)} className="kf-bahn schein" pathLength={1} style={zug} />
                  <path d={linie(s)} className="kf-bahn flug" pathLength={1} style={zug} />
                </g>
              );
            })}
          </g>
        )}
        {beiwerk && <g key={"bei" + letzte!.nr}>{beiwerk}</g>}
      </g>

      {/* Achsenzahlen erst nach Wänden und Kurven: genau dort liest das Kind die Wandstelle ab */}
      {!kompakt && xTicks.map((x) => (nullX && Math.abs(x) < 1e-9 ? null : <text key={"tx" + x} x={px(x)} y={(nullY ? py(0) : RAND.t + ph) + 19} textAnchor="middle" className="kf-tick">{f.pi ? xText(runde, x) : zahlText(x)}</text>))}
      {!kompakt && yTicks.map((y) => (nullY && Math.abs(y) < 1e-9 ? null : <text key={"ty" + y} x={(nullX ? px(0) : RAND.l) - 6} y={py(y) + 6} textAnchor="end" className="kf-tick">{zahlText(y)}</text>))}

      {kanone && (
        <g transform={`translate(${px(0)} ${kanone.y})`} className="kf-kanone" aria-hidden="true">
          <g transform={`rotate(${kanone.winkel.toFixed(1)})`}>
            <rect x={-30} y={-6} width={60} height={12} rx={3} fill="#8f9bd0" stroke="#e6eaff" strokeWidth="1.5" />
            <rect x={24} y={-8} width={8} height={16} rx={2} fill="#7df9ff" />
            <rect x={-32} y={-8} width={8} height={16} rx={2} fill="#7df9ff" />
          </g>
          <circle r={11} fill="#39407a" stroke="#e6eaff" strokeWidth="2" />
          <circle r={4} fill="#7df9ff" />
        </g>
      )}

      {wandTexte.map((k, i) => <text key={"wt" + i} x={k.x} y={k.y + 16} className="kf-wandtext">{runde.wandName}</text>)}

      {runde.ziele.map((z, i) => {
        const t = zeiten[i];
        const hit = !!ergebnis?.treffer[i];
        const zustand = ergebnis ? (hit ? (t === null ? " hinterwand" : " treffer") : " daneben") : "";
        const cx = px(z.x), cy = py(z.y);
        const txt = zielTexte[i];
        return (
          <g key={"z" + i + ":" + (letzte?.nr ?? 0)} className={"kf-ziel" + zustand} style={stil({ "--ankunft": `${Math.round((hit ? t ?? endet : endet) * FLUGZEIT)}ms` })}>
            <g className="kf-ding" style={{ transformOrigin: `${cx}px ${cy}px` }}><Zielbild spiel={spiel} cx={cx} cy={cy} ring={ring} /></g>
            {zustand === " treffer" && !kompakt && <Spritzer x={cx} y={cy} t={t!} farben={SPRITZ[spiel]} weite={geschafft ? 62 : 42} anzahl={geschafft ? 18 : 11} fall={spiel === "potenz" ? 14 : 0} />}
            {txt && <text x={txt.k.x} y={txt.k.y + 16} className="kf-zieltext" style={{ fontSize: fs }}>{txt.text}</text>}
          </g>
        );
      })}

      {/* Feuerwerk, wenn die Runde geschafft ist */}
      {geschafft && !kompakt && letzte && (
        <g key={"fest" + letzte.nr}>
          {[[0.2, 0.22], [0.75, 0.16], [0.5, 0.35], [0.85, 0.6]].map(([a, b], i) => (
            <Spritzer key={i} x={RAND.l + pw * a} y={RAND.t + ph * b} t={1 + i * 0.14} farben={SPRITZ[spiel].slice(i % 2)} anzahl={spiel === "potenz" ? 22 : 10} weite={spiel === "potenz" ? 80 : 46} fall={18} />
          ))}
        </g>
      )}

      {flug && !kompakt && flug.einschlaege.map((e) => <Spritzer key={"e" + letzte!.nr + ":" + e.wand} x={px(e.x)} y={py(e.y)} t={e.t} farben={EINSCHLAG[spiel]} weite={46} anzahl={16} fall={spiel === "laser" ? 0 : 26} />)}
      {/* Wasserspritzer, wo der Delfin ein- und auftaucht */}
      {flug && !kompakt && spiel === "parabel" && flug.stuecke.flatMap((s, j) => s.flatMap((p, i) => (
        i > 0 && (p.y > 0) !== (s[i - 1].y > 0) ? [<Spritzer key={"s" + letzte!.nr + ":" + j + ":" + i} x={px(p.x)} y={py(0)} t={p.t} farben={["#ffffff", "#cdeeff"]} weite={28} anzahl={9} r={3.5} fall={8} />] : []
      )))}

      {bonus && (
        <g className="kf-durch">
          <text x={px(bonus.stelle.x)} y={RAND.t + 18} textAnchor="middle" className="kf-zieltext" style={{ fontSize: 16 }}>Bonus</text>
          {bonus.y !== null && (
            <g transform={`translate(${px(bonus.stelle.x)} ${py(bonus.y)})`}>
              <g key={String(bonus.gefangen)} className={bonus.gefangen ? "kf-neu" : "kf-wartet"}><g transform={`scale(${bonus.gefangen ? 1.5 : 1.15})`}><Bonusding spiel={spiel} /></g></g>
            </g>
          )}
          {bonus.gefangen && bonus.y !== null && <Spritzer x={px(bonus.stelle.x)} y={py(bonus.y)} t={0} farben={SPRITZ[spiel]} weite={70} anzahl={20} fall={14} />}
        </g>
      )}

      {/* Serie: Freunde fliegen mit */}
      {flug && figur && bildPunkte.length > 0 && Array.from({ length: begleiter }, (_, i) => (
        <Flieger key={"mit" + i + ":" + letzte!.nr} spiel={spiel} punkte={bildPunkte} sturz={false} spaeter={0.16 * (i + 1)} hoeher={i % 2 ? -26 : 26} mass={0.75} />
      ))}
      {flug && figur && bildPunkte.length > 0 && (
        <Flieger key={"obj" + letzte!.nr} spiel={spiel} punkte={bildPunkte} sturz={!kompakt && flug.einschlaege.length > 0} halt={kompakt ? 0.82 : undefined} />
      )}
      {/* wartende Figur vor dem ersten Start */}
      {!flug && figur && !kompakt && (
        <g transform={`translate(${RAND.l + 36} ${spiel === "parabel" ? py(0) - 2 : RAND.t + ph - 34})`} aria-hidden="true">
          <g className="kf-wartet"><g transform={figur === Rakete ? `rotate(-55) scale(${FIGUR_GROSS})` : `scale(${FIGUR_GROSS})`}>{figur === Rakete ? <Rakete /> : spiel === "welle" ? <Surfer /> : <Delfin />}</g></g>
        </g>
      )}

      {lot.map((l) => (
        <g key={"lot" + l.i + ":" + letzte!.nr} className="kf-lot" style={spaet(endet)}>
          {l.da && <path d={`M${l.x} ${l.y1}V${l.y2}`} />}
          {l.da && <path d={`M${l.x - 6} ${l.y2 - 6}l12 12M${l.x + 6} ${l.y2 - 6}l-12 12`} className="kreuz" />}
          <text x={l.k.x} y={l.k.y + 16}>{l.text}</text>
        </g>
      ))}

      {show && <Schlussshow spiel={spiel} show={show} x={RAND.l} y={RAND.t} w={pw} h={ph} meer={spiel === "parabel" ? py(0) : RAND.t + ph - 40} />}
    </svg>
  );
}
