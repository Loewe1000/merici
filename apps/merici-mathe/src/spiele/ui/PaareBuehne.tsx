// Die Bühnen der drei Memory-Spiele: Jeder Fund verändert ein Bild.
//   turm   (Bruch-Memory): Leuchtturm von 0 bis 1, jeder Bruch wird ein Fenster auf seiner Höhe; am Ende dreht sich das Licht.
//   himmel (Darstellungs-Memory): Koordinatensystem im Nachthimmel, jede Zuordnung zeichnet ihre Linie und ihren Stern.
//   tresor (Gleichungs-Memory): Schatztruhe mit einem Schloss je Gleichung und eine Waage für die Probe.
// Rein zeichnend (SVG/CSS); Regeln und Ablauf stehen in Paare.tsx. Dazu die kleinen Startbilder (Vorschauen).
import type { GraphKurve, Trophaee } from "../paare";
import "./paare.css";

export type BuehnenArt = "turm" | "himmel" | "tresor";

export interface BuehneProps {
  art: BuehnenArt;
  trophaeen: Trophaee[];
  /** fertig gespielte Gruppen in Fundreihenfolge */
  gefunden: number[];
  /** Gruppen mit voller Punktzahl */
  gold: number[];
  /** Anteil der erreichten Punkte (0 bis 1), füllt die Truhe */
  anteil: number;
  /** alles gefunden: Höhepunkt */
  fertig: boolean;
}

export function Buehne(p: BuehneProps) {
  if (p.art === "turm") return <Turm {...p} />;
  if (p.art === "himmel") return <Himmel {...p} />;
  return <Tresor {...p} />;
}

/** fünf Farben für Linien, Schlösser und Sammlung (auf hellem und dunklem Grund sichtbar) */
export const FARBEN = ["#ffd166", "#5ee0c5", "#ff8fa3", "#9ecbff", "#c9a2ff"];

export const stern = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const w = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    return `${(cx + Math.cos(w) * d).toFixed(1)},${(cy + Math.sin(w) * d).toFixed(1)}`;
  }).join(" ");

// ---- Belohnung am Ende: so viel wie Gold gesammelt ist ----
const FEUER = [[196, 46], [44, 34], [212, 150], [120, 26], [34, 180], [188, 250], [60, 24], [224, 96]];
function Feuerwerk({ anzahl }: { anzahl: number }) {
  return (
    <g aria-hidden="true">
      {FEUER.slice(0, anzahl).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path className="pb-feuer" style={{ animationDelay: `${i * 0.28}s`, stroke: FARBEN[i % FARBEN.length] }} d="M0-7V-22M0 7V22M-7 0H-22M7 0H22M-5-5L-15-15M5-5L15-15M-5 5L-15 15M5 5L15 15" />
        </g>
      ))}
    </g>
  );
}

// ---- Leuchtturm ----
export const UNTEN = 300, OBEN = 66, HOCH = UNTEN - OBEN, MITTE = 76;
export const hoehe = (w: number) => UNTEN - w * HOCH;
/** halbe Turmbreite in Höhe y (unten breit, oben schmal) */
export const halb = (y: number) => 26 + ((y - OBEN) / HOCH) * 20;
const ABSTAND = 30;

/** Meer, Fels und Turm mit Lampe */
export function Turmbau() {
  const turm = `M${MITTE - halb(UNTEN)} ${UNTEN} L${MITTE - halb(OBEN)} ${OBEN} H${MITTE + halb(OBEN)} L${MITTE + halb(UNTEN)} ${UNTEN} Z`;
  return (
    <g>
      <path className="pb-meer" d="M0 306q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V324q0 16-16 16H16q-16 0-16-16Z" />
      <path className="pb-meer zwei" d="M0 320q20-7 40 0t40 0 40 0 40 0 40 0 40 0v6q-2 14-16 14H16q-14 0-16-14Z" />
      <path className="pb-fels" d={`M${MITTE - 62} 316q8-22 30-18h64q24-4 30 18Z`} />
      <path className="pb-mauer" d={turm} />
      {[0.14, 0.42, 0.7].map((a) => { const u = hoehe(a), o = hoehe(a + 0.14); return <path key={a} className="pb-band" d={`M${MITTE - halb(u)} ${u} L${MITTE - halb(o)} ${o} H${MITTE + halb(o)} L${MITTE + halb(u)} ${u} Z`} />; })}
      <rect className="pb-galerie" x={MITTE - 34} y={OBEN - 6} width="68" height="8" rx="3" />
      <rect className="pb-lampe" x={MITTE - 18} y={OBEN - 34} width="36" height="28" rx="4" />
      <path className="pb-dach" d={`M${MITTE - 24} ${OBEN - 34}q24-30 48 0Z`} />
    </g>
  );
}

/** Schilder rechts nach Höhe legen, ohne dass sie sich überdecken */
function schilder(ys: number[]): number[] {
  const folge = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const aus = new Array<number>(ys.length);
  let vorher = 30 - ABSTAND;
  for (const f of folge) { vorher = Math.max(f.y, vorher + ABSTAND); aus[f.i] = vorher; }
  let boden = 312 + ABSTAND;
  for (const f of [...folge].reverse()) { boden = Math.min(aus[f.i], boden - ABSTAND); aus[f.i] = boden; }
  return aus;
}

export function Turm({ trophaeen, gefunden, gold, fertig }: BuehneProps) {
  const sichtbar = gefunden.filter((g) => trophaeen[g].turm);
  const werte = sichtbar.map((g) => trophaeen[g].turm!.z / trophaeen[g].turm!.n);
  const ys = schilder(werte.map(hoehe));
  return (
    <svg className={"pb pb-turm" + (fertig ? " fertig" : "")} viewBox="0 0 240 340" role="img" aria-label={`Leuchtturm mit ${sichtbar.length} leuchtenden Fenstern`}>
      <rect className="pb-nacht" x="0" y="0" width="240" height="340" rx="16" />
      {[[20, 24], [46, 70], [214, 22], [176, 46], [16, 130], [226, 90], [130, 16]].map(([x, y]) => <circle key={x} className="pb-funkel" cx={x} cy={y} r="1.6" />)}
      {fertig && <Feuerwerk anzahl={gold.length} />}
      <g className="pb-strahlen" aria-hidden="true">
        <path d={`M${MITTE} 46 L-90 14 L-90 82 Z`} />
        <path d={`M${MITTE} 46 L260 14 L260 82 Z`} />
      </g>
      <Turmbau />
      {[0, 0.5, 1].map((w) => (
        <g key={w}>
          <line className="pb-marke" x1="14" x2="28" y1={hoehe(w)} y2={hoehe(w)} />
          {w !== 0.5 && <text className="pb-grenze" x="13" y={hoehe(w) + 6} textAnchor="end">{w}</text>}
        </g>
      ))}
      <line className="pb-leiste" x1="21" x2="21" y1={UNTEN} y2={OBEN} />
      {sichtbar.map((g, i) => {
        const t = trophaeen[g].turm!;
        const y = hoehe(werte[i]), s = ys[i];
        const istGold = gold.includes(g);
        return (
          <g key={g} className={"pb-fenster" + (istGold ? " gold" : "")}>
            <line className="pb-zeiger" x1={MITTE + 8} y1={y} x2={MITTE + halb(y) + 6} y2={y} />
            <polyline className="pb-zeiger" points={`${MITTE + halb(y) + 6},${y} 134,${s} 142,${s}`} fill="none" />
            <rect className="pb-luke" x={MITTE - 9} y={y - 6} width="18" height="12" rx="5" />
            <rect className="pb-schild" x="142" y={s - 14} width={t.zusatz ? 94 : 34} height="28" rx="7" />
            <text className="pb-bruch" x="159" y={s - 2.5} textAnchor="middle">{t.z}</text>
            <line className="pb-strich" x1="150" x2="168" y1={s} y2={s} />
            <text className="pb-bruch" x="159" y={s + 11.5} textAnchor="middle">{t.n}</text>
            {t.zusatz && <text className="pb-zusatz" x="173" y={s + 5}>{t.zusatz}</text>}
            {istGold && <polygon className="pb-stern" points={stern(MITTE - halb(y) - 7, y, 8)} />}
          </g>
        );
      })}
    </svg>
  );
}

// ---- Sternenhimmel ----
export const HX = 34, HY = 268, HW = 250, HH = 244, XM = 12, YM = 24;
export const px = (x: number) => HX + (x / XM) * HW, py = (y: number) => HY - (y / YM) * HH;

export function linie(k: GraphKurve): string {
  const f = (x: number) => (k.typ === "prop" ? k.k * x : k.typ === "anti" ? k.k / x : k.k * x + (k.b ?? 0));
  const von = k.typ === "anti" ? k.k / YM : 0;
  const bis = k.typ === "anti" ? XM : Math.min(XM, (YM - (k.b ?? 0)) / k.k);
  const n = k.typ === "anti" ? 60 : 1;
  return Array.from({ length: n + 1 }, (_, i) => { const x = von + ((bis - von) * i) / n; return `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(f(x)).toFixed(1)}`; }).join(" ");
}

/** Achsen und Raster des Sternenhimmels */
export function Gitter({ ohne }: { /** Stelle mit eigener Beschriftung: dort keine Zahl an der Achse */ ohne?: number }) {
  return (
    <g>
      {[4, 8, 12].map((x) => <g key={x}><line className="pb-raster" x1={px(x)} x2={px(x)} y1={HY} y2={py(YM)} /><text className="pb-tick" x={px(x)} y={HY + 18} textAnchor="middle">{ohne !== undefined && Math.abs(ohne - x) < 1.5 ? "" : x}</text></g>)}
      {[8, 16, 24].map((y) => <g key={y}><line className="pb-raster" x1={HX} x2={px(XM)} y1={py(y)} y2={py(y)} /><text className="pb-tick" x={HX - 6} y={py(y) + 5} textAnchor="end">{y}</text></g>)}
      <path className="pb-achse" d={`M${HX} ${py(YM) - 8}V${HY}H${px(XM) + 8}`} />
      <text className="pb-tick" x={HX - 6} y={HY + 18} textAnchor="end">0</text>
      <text className="pb-tick" x={px(XM) + 8} y={HY - 6} textAnchor="middle">x</text>
      <text className="pb-tick" x={HX + 9} y={16}>y</text>
    </g>
  );
}

function Himmel({ trophaeen, gefunden, gold, fertig }: BuehneProps) {
  return (
    <svg className={"pb pb-himmel" + (fertig ? " fertig" : "")} viewBox="0 0 300 300" role="img" aria-label={`Sternenhimmel mit ${gefunden.length} Linien`}>
      <rect className="pb-nacht" x="0" y="0" width="300" height="300" rx="16" />
      {Array.from({ length: 34 }, (_, i) => <circle key={i} className="pb-funkel" cx={(i * 97 + 23) % 292 + 4} cy={(i * 61 + 11) % 252 + 6} r={i % 5 === 0 ? 1.8 : 1} style={{ animationDelay: `${(i % 7) * 0.4}s` }} />)}
      <Gitter />
      {gefunden.map((g, i) => {
        const h = trophaeen[g].himmel;
        if (!h) return null;
        const farbe = FARBEN[i % FARBEN.length];
        return (
          <g key={g}>
            <path className="pb-glut" d={linie(h.kurve)} stroke={farbe} pathLength={1} />
            <path className="pb-linie" d={linie(h.kurve)} stroke={farbe} pathLength={1} />
            <polygon className="pb-stern" points={stern(px(h.x), py(h.y), gold.includes(g) ? 11 : 6)} fill={gold.includes(g) ? "#ffd166" : farbe} />
          </g>
        );
      })}
      {fertig && gold.length > 1 && (
        // Sternbild: die goldenen Sterne werden verbunden
        <path className="pb-sternbild" pathLength={1} d={gold.map((g) => trophaeen[g].himmel!).sort((a, b) => a.x - b.x).map((h, i) => `${i ? "L" : "M"}${px(h.x)} ${py(h.y)}`).join(" ")} />
      )}
      {fertig && <path className="pb-schnuppe" d="M286 18 L206 66" />}
      {fertig && gold.length >= trophaeen.length && <><path className="pb-schnuppe" style={{ animationDelay: ".5s" }} d="M150 22 L86 62" /><path className="pb-schnuppe" style={{ animationDelay: ".9s" }} d="M290 120 L226 160" /></>}
    </svg>
  );
}

// ---- Schatztruhe und Waage ----
function Tresor({ trophaeen, gefunden, gold, anteil, fertig }: BuehneProps) {
  const n = trophaeen.length;
  const breite = 300 / n;
  return (
    <svg className={"pb pb-tresor" + (fertig ? " fertig" : "")} viewBox="0 130 300 190" role="img" aria-label={`Schatztruhe, ${gefunden.length} von ${n} Schlössern offen`}>
      <rect className="pb-keller" x="0" y="130" width="300" height="190" rx="16" />
      <g className="pb-truhe">
        <ellipse className="pb-schein" cx="150" cy="222" rx="120" ry="46" />
        {/* je mehr Punkte, desto mehr Münzen und Edelsteine, bei voller Punktzahl eine Krone */}
        <g className="pb-gold">{Array.from({ length: 6 + Math.round(30 * anteil) }, (_, i) => <circle key={i} cx={52 + ((i * 47) % 196)} cy={222 + (i % 4) * 5 - (i % 3) * 4} r="9" />)}</g>
        {fertig && gold.map((_g, i) => <path key={i} className="pb-juwel" d={`M${62 + i * 40 + (i > 1 ? 14 : 0)} 210l9-9 9 9-9 12Z`} fill={FARBEN[(i + 1) % FARBEN.length]} />)}
        {fertig && gold.length >= n && <path className="pb-krone" d="M126 220 L122 194 L138 206 L150 186 L162 206 L178 194 L174 220Z" />}
        <g className="pb-deckel"><path d="M34 232 V212 q0-36 40-36 H226 q40 0 40 36 V232Z" /><path className="pb-beschlag" d="M70 178 V232 M230 178 V232" /></g>
        <rect className="pb-kiste" x="34" y="232" width="232" height="72" rx="8" />
        <path className="pb-beschlag" d="M34 246 H266 M70 232 V304 M230 232 V304" />
      </g>
      {trophaeen.map((_t, i) => {
        const gr = gefunden[i];
        const x = breite * i + breite / 2;
        return (
          <g key={i} className={"pb-schloss" + (gr !== undefined ? " auf" : "") + (gr !== undefined && gold.includes(gr) ? " gold" : "")} style={{ transform: `translate(${(x - 150) * 0.66 + 150}px, 270px)` }}>
            <path className="pb-buegel" d="M-8 0 V-8 a8 8 0 0 1 16 0 V0" />
            <rect x="-13" y="-1" width="26" height="22" rx="5" />
            <circle cx="0" cy="8" r="3.4" /><path d="M0 9 V15" />
          </g>
        );
      })}
    </svg>
  );
}

// ---- Startbilder ----
const karte = (x: number, y: number, farbe: string, inhalt: string, dreh = 0) => (
  <g transform={`translate(${x} ${y}) rotate(${dreh})`}>
    <rect x="-28" y="-36" width="56" height="72" rx="9" fill={farbe} stroke="#fff" strokeWidth="3" />
    <text x="0" y="8" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff">{inhalt}</text>
  </g>
);

export function BruchVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 320 150" role="img" aria-label="Vorschau: Karten und ein Leuchtturm">
      <rect width="320" height="150" rx="14" fill="#14325c" />
      <path d="M262 36 L150 14 V60 Z" fill="#ffe08a" opacity=".45" />
      <path d="M240 134 L250 50 H276 L286 134 Z" fill="#f4efe6" /><path d="M243 108 H283 L281 92 H245 Z M247 76 H279 L277 62 H249 Z" fill="#d9534f" />
      <rect x="251" y="28" width="24" height="22" rx="3" fill="#ffd166" /><path d="M247 29 q16-22 32 0Z" fill="#8a2f2c" />
      <path d="M0 134q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V140q0 10-12 10H12Q0 150 0 140Z" fill="#1f7fb8" />
      {karte(64, 76, "#2563ab", "½", -9)}
      {karte(128, 74, "#23805a", "50%", 7)}
    </svg>
  );
}

export function DarstellungsVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 320 150" role="img" aria-label="Vorschau: Karten und Linien am Sternenhimmel">
      <rect width="320" height="150" rx="14" fill="#10163a" />
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 73 + 11) % 312 + 4} cy={(i * 41 + 7) % 140 + 5} r="1.4" fill="#fff" opacity=".7" />)}
      <path d="M170 130 L296 30" stroke="#5ee0c5" strokeWidth="4" fill="none" /><path d="M182 24 Q200 118 298 122" stroke="#ff8fa3" strokeWidth="4" fill="none" />
      <polygon points={stern(233, 80, 11)} fill="#ffd166" /><polygon points={stern(270, 118, 8)} fill="#ffd166" />
      {karte(56, 76, "#7a4aa8", "y", -9)}
      {karte(120, 74, "#b4581b", "2x", 7)}
    </svg>
  );
}

export function GleichungsVorschau() {
  return (
    <svg className="spiel-vorschau" viewBox="0 0 320 150" role="img" aria-label="Vorschau: Karten und eine Schatztruhe">
      <rect width="320" height="150" rx="14" fill="#4a3322" />
      <ellipse cx="236" cy="70" rx="70" ry="34" fill="#ffd166" opacity=".35" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={198 + i * 10} cy={74 - (i % 3) * 6} r="9" fill="#ffd166" stroke="#c99a2e" strokeWidth="2" />)}
      <path d="M182 56 V40 q0-20 24-20 h60 q24 0 24 20 v16Z" fill="#a4622a" />
      <rect x="182" y="78" width="108" height="56" rx="7" fill="#b9702a" /><path d="M182 92 H290 M206 78 V134 M266 78 V134" stroke="#f0c25a" strokeWidth="6" fill="none" />
      <rect x="225" y="92" width="22" height="20" rx="4" fill="#f0c25a" /><circle cx="236" cy="101" r="3" fill="#4a3322" />
      {karte(56, 76, "#2563ab", "x", -9)}
      {karte(120, 74, "#23805a", "=5", 7)}
    </svg>
  );
}
