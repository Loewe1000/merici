// Zielschuss, Zahlenstrahl-Bühnen: Insel mit Kanone (Zahlenstrahl), Festwiese mit Bogen (Brüche), Weltraum mit Rakete (Wurzeln).
// Alles SVG. Die Farben der Bühne sind fest (ein Bild), der Strahl liegt auf einem hellen Band und bleibt so hell wie dunkel lesbar.
// `t` ist der Flug des Geschosses (0 bis 1), `da` = eingeschlagen, dann werden Ziel, Trefferringe und Erklärung gezeigt.
import { abstandGerundet, muenzen, reihe, werteReihe, zahlText, type ZielRunde } from "../zielschuss";

export type Thema = "insel" | "wiese" | "all" | "leuchtturm";
export type StrahlThema = Exclude<Thema, "leuchtturm">;

export const SB = 900, SH = 400, X0 = 180, X1 = 840, LY = 272;

export interface Schussbild { punkte: number; tipp: number; gold: boolean }

/** Beschriftung im SVG: Brüche „3/4“ und „1 2/3“ gestapelt mit Bruchstrich, sonst Text */
export function Beschr({ x, y, text, anker = "middle", klasse }: { x: number; y: number; text: string; anker?: "start" | "middle" | "end"; klasse?: string }) {
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text.replace(/\u00a0/g, " "));
  if (!m) return <text className={klasse} x={x} y={y} textAnchor={anker}>{text}</text>;
  const breite = Math.max(m[2].length, m[3].length) * 12 + 8;
  const ganz = m[1] ? m[1].length * 13 + 6 : 0;
  const xc = anker === "start" ? x + ganz + breite / 2 : anker === "end" ? x - breite / 2 : x + ganz / 2;
  return (
    <g className={klasse}>
      {m[1] && <text x={xc - breite / 2 - 4} y={y} textAnchor="end">{m[1]}</text>}
      <text x={xc} y={y - 9} textAnchor="middle" className="bruch">{m[2]}</text>
      <line x1={xc - breite / 2} x2={xc + breite / 2} y1={y - 5} y2={y - 5} className="bruchstrich" />
      <text x={xc} y={y + 14} textAnchor="middle" className="bruch">{m[3]}</text>
    </g>
  );
}

/** Höhe des Ballons über dem Strahl (Mitte) */
const BY = LY - 92;
/** Drehpunkt der Kanone und Länge des Rohrs */
const KX = 60, KY = 184, ROHR = 58;
const START: Record<"wiese" | "all", [number, number]> = { wiese: [66, 134], all: [56, 150] };

/** Flug des Geschosses bei `t`: Bogen von der Abschussstelle zur Stelle `ziel` in Höhe `endeY`. `oben` = Himmel über der Bühne. */
export function flugbahn(thema: StrahlThema, ziel: number, t: number, oben = 0, endeY = LY) {
  const cy = -60 - oben * 1.3;
  // Der Pfeil kommt von oben, damit er den Ballon trifft
  const cx = thema === "wiese" ? 66 + (ziel - 66) * 0.82 : ((thema === "insel" ? KX : 56) + ziel) / 2;
  const rohr = (Math.atan2(cy - KY, cx - KX) * 180) / Math.PI;
  const [x0, y0] = thema === "insel" ? [KX + ROHR * Math.cos((rohr * Math.PI) / 180), KY + ROHR * Math.sin((rohr * Math.PI) / 180)] : START[thema];
  const u = 1 - t;
  const x = u * u * x0 + 2 * u * t * cx + t * t * ziel;
  const y = u * u * y0 + 2 * u * t * cy + t * t * endeY;
  const dx = 2 * u * (cx - x0) + 2 * t * (ziel - cx);
  const dy = 2 * u * (cy - y0) + 2 * t * (endeY - cy);
  return {
    x, y, x0, y0, rohr, grad: (Math.atan2(dy, dx) * 180) / Math.PI,
    d: `M ${x0} ${y0} Q ${cx} ${cy} ${ziel} ${endeY}`,
    /** schon geflogenes Stück */
    spur: `M ${x0} ${y0} Q ${x0 + (cx - x0) * t} ${y0 + (cy - y0) * t} ${x} ${y}`,
  };
}

// ---------- Kulissen ----------

function Insel({ oben, rohr, schuss }: { oben: number; rohr: number; schuss: boolean }) {
  return (
    <g>
      <rect y={-oben} width={SB} height={SH + oben} fill="url(#zs-himmel)" />
      <circle cx={830} cy={52 - oben * 0.7} r={34} fill="#ffd966" />
      <g fill="#fff" opacity=".85">
        <ellipse cx={300} cy={60} rx={46} ry={15} /><ellipse cx={330} cy={50} rx={28} ry={17} /><ellipse cx={680} cy={96} rx={40} ry={12} />
        {oben > 120 && <><ellipse cx={130} cy={20 - oben * 0.4} rx={52} ry={14} /><ellipse cx={590} cy={-oben * 0.3} rx={60} ry={16} /></>}
      </g>
      <rect y={200} width={SB} height={200} fill="url(#zs-meer)" />
      <g className="zsch-wellen" stroke="#bfe6f5" strokeWidth={3} fill="none" opacity=".8">
        {[224, 366, 392].map((y, i) => <path key={y} d={`M ${-40 + i * 17} ${y} ${"q15 -9 30 0 t30 0 ".repeat(17)}`} />)}
      </g>
      {/* Insel mit Palme und Kanone */}
      <ellipse cx={90} cy={220} rx={250} ry={38} fill="#eccd8a" />
      <path d="M22 196 Q10 140 30 82" stroke="#8a5a2b" strokeWidth={9} fill="none" strokeLinecap="round" />
      <g fill="#2f8f4e">
        <path d="M30 82 q-40 -18 -56 12 q28 -12 56 -12z" /><path d="M30 82 q-8 -42 -48 -36 q30 6 48 36z" />
        <path d="M30 82 q22 -38 54 -20 q-32 0 -54 20z" /><path d="M30 82 q42 -4 46 34 q-18 -28 -46 -34z" />
      </g>
      <g transform={`translate(${KX} ${KY})`}>
        <g className="zsch-rohr" style={{ transform: `rotate(${rohr}deg)` }}>
          <g className={schuss ? "zsch-rueckstoss" : undefined}>
            <rect x={-20} y={-17} width={ROHR + 14} height={34} rx={15} fill="#33424d" />
            <rect x={ROHR - 14} y={-20} width={14} height={40} rx={4} fill="#222d35" />
            <rect x={-4} y={-18} width={8} height={36} fill="#c8920a" />
          </g>
        </g>
        <circle cy={12} r={20} fill="#7a4d24" stroke="#4d2f14" strokeWidth={5} />
        <path d="M-18 12 H18 M0 -6 V30" stroke="#4d2f14" strokeWidth={3} />
        <circle cy={12} r={5} fill="#4d2f14" />
      </g>
    </g>
  );
}

const ROT = "#e05a4f", GELB = "#f2b134", BLAU = "#3d8bd0";

function Wiese({ gespannt, oben }: { gespannt: boolean; oben: number }) {
  const hand = gespannt ? 14 : 36;
  return (
    <g>
      <rect y={-oben} width={SB} height={SH + oben} fill="url(#zs-himmel)" />
      <g fill="#fff" opacity=".9"><ellipse cx={250} cy={50 - oben * 0.3} rx={50} ry={15} /><ellipse cx={282} cy={40 - oben * 0.3} rx={30} ry={17} /><ellipse cx={660} cy={-oben * 0.5} rx={56} ry={16} /></g>
      <path d="M0 210 Q180 150 380 205 T900 190 V400 H0Z" fill="#9bd07a" />
      {/* Riesenrad */}
      <g transform="translate(790 118)">
        <path d="M0 0 L-44 100 M0 0 L44 100" stroke="#6b7280" strokeWidth={7} />
        <g className="zsch-rad">
          <circle r={78} fill="none" stroke="#8b93a5" strokeWidth={4} />
          {Array.from({ length: 8 }, (_, i) => {
            const w = (i / 8) * Math.PI * 2, x = Math.cos(w) * 78, y = Math.sin(w) * 78;
            return <g key={i}><line x2={x} y2={y} stroke="#8b93a5" strokeWidth={2.5} /><circle cx={x} cy={y} r={11} fill={[ROT, GELB, BLAU, "#b25fc0"][i % 4]} /></g>;
          })}
        </g>
        <circle r={9} fill="#4b5563" />
      </g>
      <path d="M0 236 Q240 208 500 234 T900 228 V400 H0Z" fill="#6fb455" />
      {/* Wimpelkette */}
      <path d="M160 6 Q450 62 740 6" stroke="#7a5b3a" strokeWidth={2} fill="none" />
      {Array.from({ length: 13 }, (_, i) => {
        const t = (i + 0.5) / 13, x = 160 + 580 * t, y = 6 + 112 * t * (1 - t);
        return <path key={i} d={`M ${x - 11} ${y} h22 l-11 22z`} fill={[ROT, GELB, BLAU][i % 3]} />;
      })}
      {/* Schießbude */}
      <rect x={-6} y={50} width={10} height={190} fill="#8a5a2b" /><rect x={126} y={50} width={10} height={190} fill="#8a5a2b" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-10 + i * 26} 42 h26 v22 q-13 14 -26 0z`} fill={i % 2 ? "#fff" : ROT} stroke="#8a2f25" strokeWidth={1.5} />)}
      <rect x={-10} y={30} width={156} height={16} rx={6} fill="#8a2f25" />
      {/* Schützin */}
      <g>
        <path d="M22 196 L14 240 M34 196 L44 240" stroke="#2f3b52" strokeWidth={10} strokeLinecap="round" />
        <rect x={13} y={146} width={30} height={56} rx={13} fill={BLAU} />
        <circle cx={27} cy={122} r={18} fill="#f0c4a0" />
        <path d="M8 118 Q27 88 48 116 L62 120 L40 121 Q26 110 8 122Z" fill="#2f8f4e" />
        <circle cx={34} cy={122} r={2.5} fill="#14232b" />
        <path d="M31 131 q5 4 10 0" stroke="#14232b" strokeWidth={2} fill="none" />
        <path d={`M28 156 L${hand} 137`} stroke="#f0c4a0" strokeWidth={8} strokeLinecap="round" />
      </g>
      <path d="M40 80 Q100 134 40 190" stroke="#a0461f" strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d={`M40 80 L${hand} 135 L40 190`} stroke="#4a3a2a" strokeWidth={2.5} fill="none" />
      <path d="M32 158 L68 136" stroke="#f0c4a0" strokeWidth={8} strokeLinecap="round" />
    </g>
  );
}

const STERNE = Array.from({ length: 46 }, (_, i) => [(i * 197 + 31) % 900, (i * 89 + 17) % 232, i % 5 === 0 ? 2.6 : 1.4]);

function All({ oben, tank }: { oben: number; tank: number | null }) {
  return (
    <g>
      <rect y={-oben} width={SB} height={SH + oben} fill="url(#zs-all)" />
      <g fill="#fff">{STERNE.map(([x, y, r], i) => <circle key={i} cx={x} cy={y - (i % 3 === 1 ? oben : i % 3 === 2 ? oben / 2 : 0)} r={r} opacity={i % 3 === 0 ? 0.95 : 0.55} className={i % 7 === 0 ? "zsch-funkel" : undefined} />)}</g>
      <circle cx={806} cy={196} r={30} fill="#c9783f" /><ellipse cx={806} cy={196} rx={52} ry={10} fill="none" stroke="#e8c48a" strokeWidth={4} transform="rotate(-18 806 196)" />
      <path d="M0 340 Q200 300 450 330 T900 322 V400 H0Z" fill="#4a3f6e" />
      <ellipse cx={180} cy={368} rx={30} ry={9} fill="#372e56" /><ellipse cx={690} cy={378} rx={44} ry={11} fill="#372e56" />
      {/* Startrampe mit Turm */}
      <path d="M22 240 L40 170 H72 L90 240 Z" fill="#8f9bb0" />
      <path d="M30 212 H82 M36 192 H76" stroke="#5b6578" strokeWidth={4} />
      <path d="M94 240 V96 M110 240 V96 M94 96 l16 24 -16 24 16 24 -16 24 16 24 -16 24 M94 128 H74" stroke="#c9d1e0" strokeWidth={3} fill="none" />
      <circle cx={102} cy={90} r={6} fill="#ff5a4f" className="zsch-funkel" />
      {tank != null && (
        <g transform="translate(130 114)">
          <rect x={-3} y={-3} width={30} height={106} rx={9} fill="#1c1848" stroke="#c9d1e0" strokeWidth={3} />
          {tank > 0 && <rect className="zsch-neu" x={2} y={tank === 2 ? 2 : 50} width={20} height={tank === 2 ? 96 : 48} rx={5} fill={tank === 2 ? "#7ee08a" : "#ffb02e"} />}
          <text x={12} y={120} textAnchor="middle" fill="#fff" fontSize={15} fontWeight={800}>Tank</text>
        </g>
      )}
    </g>
  );
}

function Geschoss({ thema, gold }: { thema: StrahlThema; gold: boolean }) {
  const glanz = gold ? "#ffc61a" : null;
  if (thema === "insel") return <g><circle r={16} fill={glanz ?? "#26333c"} stroke="#10181d" strokeWidth={2} /><circle cx={-4} cy={-4} r={4} fill="#fff" opacity=".55" /></g>;
  if (thema === "wiese") {
    return (
      <g>
        <line x1={-52} x2={-4} y1={0} y2={0} stroke={glanz ?? "#7a4a1f"} strokeWidth={5} strokeLinecap="round" />
        <path d="M4 0 L-12 -8 L-12 8Z" fill={glanz ?? "#37474f"} />
        <path d="M-52 0 l-10 -10 h14 l8 10 -8 10 h-14z" fill={glanz ?? "#e05a4f"} />
      </g>
    );
  }
  return (
    <g>
      <path d="M-30 0 l-16 -6 6 6 -6 6z" fill="#ffb02e" className="zsch-flamme" />
      <path d="M6 0 Q-4 -12 -22 -10 H-30 V10 H-22 Q-4 12 6 0Z" fill={glanz ?? "#eef2fa"} />
      <path d="M-30 -10 l-8 -8 h12 l8 8z M-30 10 l-8 8 h12 l8 -8z" fill="#e05a4f" />
      <circle cx={-10} r={4.5} fill="#3d8bd0" />
    </g>
  );
}

function Einschlag({ thema, x, ok }: { thema: StrahlThema; x: number; ok: boolean }) {
  const farbe = thema === "insel" ? "#ffffff" : thema === "wiese" ? "#f7e3a1" : "#ffd27a";
  return (
    <g transform={`translate(${x} ${LY})`} aria-hidden="true">
      <g className="zsch-ringe" fill="none" stroke={farbe} strokeWidth={4}><ellipse rx={22} ry={8} /><ellipse rx={38} ry={14} /></g>
      <g className="zsch-spritzer" fill={farbe}>
        {Array.from({ length: ok ? 12 : 8 }, (_, i) => {
          const w = Math.PI * (1.1 + (0.8 * i) / (ok ? 11 : 7));
          return <circle key={i} r={i % 3 === 0 ? 6 : 4} style={{ ["--dx" as string]: `${Math.cos(w) * 70}px`, ["--dy" as string]: `${Math.sin(w) * 80}px` }} />;
        })}
      </g>
    </g>
  );
}

/** Schatztruhe, springt bei Volltreffer mit Gold auf */
function Truhe({ voll, krone }: { voll: boolean; krone?: boolean }) {
  return (
    <g>
      {krone && !voll && <path d="M-14 -44 l5 8 9 -13 9 13 5 -8 v16 h-28z" fill="#ffc61a" stroke="#8a6200" strokeWidth={2} />}
      {voll && <g className="zsch-gold" fill="#ffc61a" stroke="#a87400" strokeWidth={1.5}>{[-20, -6, 8, 21].map((x, i) => <circle key={x} cx={x} cy={-30 - (i % 2) * 14} r={7} />)}</g>}
      <rect x={-24} y={-22} width={48} height={24} rx={3} fill="#9a5b28" stroke="#4d2f14" strokeWidth={2.5} />
      <g className={voll ? "zsch-deckel offen" : "zsch-deckel"}><path d="M-25 -22 q0 -18 25 -18 t25 18z" fill="#b56d33" stroke="#4d2f14" strokeWidth={2.5} /></g>
      <rect x={-5} y={-24} width={10} height={12} rx={2} fill="#ffc61a" stroke="#4d2f14" strokeWidth={2} />
      {krone && voll && <path d="M-14 -58 l5 8 9 -13 9 13 5 -8 v16 h-28z" fill="#ffc61a" stroke="#8a6200" strokeWidth={2} />}
    </g>
  );
}

/** Was an der richtigen Stelle erscheint: Truhe oder Fahne (den Ballon zeichnet `Ballon`) */
function Preis({ thema, voll, koenig }: { thema: "insel" | "all"; voll: boolean; koenig: boolean }) {
  if (thema === "insel") return <g transform={`scale(${koenig ? 1.8 : 1.35})`}><Truhe voll={voll} krone={koenig} /></g>;
  return (
    <g transform="translate(34 62)">
      <line x1={0} x2={0} y1={0} y2={-92} stroke="#eef2fa" strokeWidth={5} strokeLinecap="round" />
      <g className="zsch-fahne">
        <path d="M2 -92 H52 L40 -76 L52 -60 H2Z" fill={voll ? "#ffc61a" : "#e05a4f"} stroke="#fff" strokeWidth={2} />
        <path d="M22 -86 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#fff" />
      </g>
    </g>
  );
}

const BUNT = ["#e05a4f", "#f2b134", "#3d8bd0", "#6fb455", "#b25fc0"];

/** Teilchen, die von einer Stelle auseinanderfliegen (Konfetti, Feuerwerk) */
function Sprung({ x, y, n = 14, weite = 60, warte = 0, farbe }: { x: number; y: number; n?: number; weite?: number; warte?: number; farbe?: string }) {
  return (
    <g className="zsch-spritzer" transform={`translate(${x} ${y})`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const w = (i / n) * Math.PI * 2, d = weite * (i % 2 ? 1 : 0.65);
        return <circle key={i} r={i % 3 === 0 ? 6 : 4} fill={farbe ?? BUNT[i % BUNT.length]} style={{ animationDelay: `${warte}s`, ["--dx" as string]: `${Math.cos(w) * d}px`, ["--dy" as string]: `${Math.sin(w) * d}px` }} />;
      })}
    </g>
  );
}

/** Ballon am Stand: steigt beim Abschuss auf, platzt beim Volltreffer mit lautem „Peng“ */
function Ballon({ x, platzt }: { x: number; platzt: boolean }) {
  const y = BY;
  if (platzt) {
    const zacken = Array.from({ length: 24 }, (_, i) => {
      const w = (i / 24) * Math.PI * 2, d = i % 2 ? 46 : 78;
      return `${x + Math.cos(w) * d * 1.15},${y + Math.sin(w) * d * 0.8}`;
    }).join(" ");
    return (
      <g>
        <g className="zsch-peng">
          <polygon points={zacken} fill="#ffc61a" stroke="#fff" strokeWidth={4} />
          <text x={x} y={y + 14}>PENG!</text>
        </g>
        <Sprung x={x} y={y} n={26} weite={150} />
        <g className="zsch-fetzen" fill={ROT} stroke="#fff" strokeWidth={2}>
          <path d={`M ${x - 92} ${y - 34} q18 -22 34 -2 l-15 8z`} /><path d={`M ${x + 62} ${y - 52} q26 -2 24 24 l-15 -10z`} />
          <path d={`M ${x + 82} ${y + 30} q6 22 -20 24 l5 -16z`} /><path d={`M ${x - 80} ${y + 34} q-4 22 22 24 l-6 -16z`} />
        </g>
      </g>
    );
  }
  return (
    <g className="zsch-ballon">
      <path d={`M ${x} ${y + 46} q-12 18 0 40`} stroke="#5b4630" strokeWidth={2.5} fill="none" />
      <ellipse cx={x} cy={y} rx={38} ry={46} fill={ROT} stroke="#fff" strokeWidth={3} />
      <path d={`M ${x - 6} ${y + 52} l6 -8 6 8z`} fill={ROT} />
      <ellipse cx={x - 14} cy={y - 17} rx={8} ry={14} fill="#fff" opacity=".6" />
    </g>
  );
}

export interface Beute { p: number; name: string }
export interface SammlungStand { beute: Beute[]; anzahl: number; mindest: number; neu: boolean }

const SLOT = (i: number) => 312 + i * 62;

/** Die Ausbeute bleibt in der Welt: Schatzkammer (Gold), Sternkarte (Planeten bis zur Station), Ballons an der Schießbude */
function Sammlung({ thema, stand, oben }: { thema: StrahlThema; stand: SammlungStand; oben: number }) {
  const { beute, anzahl, mindest } = stand;
  const summe = beute.reduce((s, b) => s + b.p, 0);
  if (thema === "wiese") {
    const platz: [number, number][] = [[20, -30], [66, -52], [112, -28], [42, -2], [94, -2]];
    return (
      <g aria-hidden="true">
        {beute.map((b, i) => {
          if (b.p === 0) return null;
          const [x, y] = platz[i % platz.length];
          const gross = b.p >= 3;
          return (
            <g key={i} className="zsch-neu">
              <path d={`M ${x} ${y + 20} Q ${x} 20 66 32`} stroke="#5b4630" strokeWidth={1.5} fill="none" />
              <ellipse cx={x} cy={y} rx={gross ? 22 : b.p === 2 ? 18 : 14} ry={gross ? 26 : b.p === 2 ? 22 : 17} fill={gross ? "#ffc61a" : BUNT[(i * 2) % BUNT.length]} stroke="#fff" strokeWidth={3} />
              {gross && <path d={`M ${x} ${y - 10} l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z`} fill="#fff" />}
            </g>
          );
        })}
      </g>
    );
  }
  const y = -oben + 8;
  if (thema === "insel") {
    const gold = beute.reduce((s, b, i) => s + muenzen(b.p, i === anzahl - 1), 0);
    return (
      <g className="zsch-hud" transform={`translate(0 ${y})`} aria-hidden="true">
        <rect x={130} y={0} width={640} height={70} rx={16} />
        <text x={146} y={42}>Schatzkammer</text>
        {Array.from({ length: anzahl }, (_, i) => {
          const b = beute[i], koenig = i === anzahl - 1;
          return (
            <g key={i} transform={`translate(${SLOT(i)} 58)`}>
              {b && b.p > 0
                ? <g className="zsch-neu"><g transform={`scale(${(b.p >= 3 ? 0.76 : b.p === 2 ? 0.66 : 0.56) * (koenig ? 1.15 : 1)})`}><Truhe voll={b.p >= 3} krone={koenig} /></g></g>
                : <><rect className="leer" x={-22} y={-30} width={44} height={30} rx={5} />{!b && koenig && <path d="M-12 -38 l4 8 8 -12 8 12 4 -8 v14 h-24z" fill="#ffc61a" />}</>}
            </g>
          );
        })}
        <circle cx={622} cy={35} r={16} fill="#ffc61a" stroke="#8a6200" strokeWidth={3} />
        <text key={gold} x={646} y={42} className="zsch-neu">{zahlText(gold)} Gold</text>
      </g>
    );
  }
  const da = summe >= mindest;
  const bonus = stand.neu && beute.length === anzahl && beute.every((b) => b.p > 0);
  return (
    <g className="zsch-hud all" transform={`translate(0 ${y})`} aria-hidden="true">
      <rect x={130} y={0} width={640} height={70} rx={16} />
      <text x={146} y={42}>Sternkarte</text>
      {Array.from({ length: anzahl }, (_, i) => <line key={i} className={"zsch-route" + (beute[i] && beute[i].p > 0 ? " hell" : "")} x1={SLOT(i)} x2={SLOT(i) + 62} y1={35} y2={35} />)}
      {Array.from({ length: anzahl }, (_, i) => {
        const b = beute[i];
        if (!b || b.p === 0) return <circle key={i} className="leer" cx={SLOT(i)} cy={35} r={17} style={{ fill: "#1c1848" }} />;
        const gross = b.p >= 3;
        return (
          <g key={i} transform={`translate(${SLOT(i)} 35)`}>
            <g className="zsch-neu">
              <circle r={gross ? 25 : b.p === 2 ? 23 : 21} fill={gross ? "#ffc61a" : b.p === 2 ? "#8fd0f2" : "#d79a6a"} />
              {gross && <ellipse cy={12} rx={30} ry={6} fill="none" stroke="#ffe9a8" strokeWidth={3} />}
              <text y={4} textAnchor="middle" className="zsch-planet">{b.name}</text>
            </g>
          </g>
        );
      })}
      {/* Station: leuchtet, sobald genug Punkte da sind */}
      <g transform={`translate(${SLOT(anzahl)} 35)`}>
        {da && <circle r={30} fill="#ffd34d" opacity=".4" className="zsch-funkel" />}
        <rect x={-30} y={-6} width={16} height={12} fill={da ? "#7ee08a" : "#6b66a8"} /><rect x={14} y={-6} width={16} height={12} fill={da ? "#7ee08a" : "#6b66a8"} />
        <circle r={16} fill={da ? "#ffd34d" : "#6b66a8"} stroke="#fff" strokeWidth={2.5} />
        <path d="M0 -8 l2.5 6 6.5 .5 -5 4.5 1.5 6.5 -5.5 -3.5 -5.5 3.5 1.5 -6.5 -5 -4.5 6.5 -.5z" fill="#fff" />
      </g>
      <text x={686} y={42}>{da ? "Ziel!" : "Station"}</text>
      {bonus && (
        <g transform={`translate(${SLOT(0)} 35)`}>
          <g className="zsch-bonus" style={{ ["--weg" as string]: `${SLOT(anzahl) - SLOT(0)}px` }}>
            <Geschoss thema="all" gold />
          </g>
        </g>
      )}
    </g>
  );
}

function Quadrate({ k, n, links }: { k: number; n: number; links: boolean }) {
  const S = 96 / (k + 1);
  const seiten = [{ s: k, a: k * k, t: `${k}` }, { s: Math.sqrt(n), a: n, t: `√${n}` }, { s: k + 1, a: (k + 1) ** 2, t: `${k + 1}` }];
  return (
    <g className="zsch-quadrate" transform={`translate(${links ? 8 : 504} 4)`}>
      <rect width={388} height={156} rx={14} fill="#fffdf6" />
      {seiten.map((q, i) => {
        const l = q.s * S, x = 16 + i * 126 + (100 - l) / 2;
        return (
          <g key={i} style={{ animationDelay: `${i * 0.25}s` }}>
            <rect x={x} y={130 - l} width={l} height={l} fill={i === 1 ? "#ffd84d" : "#b9d8f0"} stroke="#14232b" strokeWidth={2.5} />
            <text x={x + l / 2} y={130 - l - 7} textAnchor="middle" className="zsch-q">Fläche {q.a}</text>
            <text x={x + l / 2} y={150} textAnchor="middle" className="zsch-q">Seite {q.t}</text>
          </g>
        );
      })}
    </g>
  );
}

const STEMPEL = ["Daneben", "Knapp dran", "Sehr nah!", "Volltreffer!"];

export function StrahlSzene({ thema, r, wert, erg, t, da, sichtVon, sichtBis, gezoomt, gold, oben = 0, serie = 0, tank = null, letzte = false, sammlung }: {
  thema: StrahlThema; r: ZielRunde; wert: number | null; erg: Schussbild | null; t: number; da: boolean; sichtVon: number; sichtBis: number; gezoomt: boolean; gold: boolean;
  oben?: number; serie?: number; tank?: number | null; letzte?: boolean; sammlung?: SammlungStand;
}) {
  const z = r.zoom;
  const x = (w: number) => X0 + ((w - sichtVon) / (sichtBis - sichtVon)) * (X1 - X0);
  const imBild = (w: number) => w >= sichtVon - 1e-9 && w <= sichtBis + 1e-9;
  const marken = gezoomt && z ? reihe(sichtVon, sichtBis, z.markenAbstand, z.text) : r.marken;
  const striche = gezoomt && z ? werteReihe(sichtVon, sichtBis, z.strichAbstand) : (da && r.stricheDanach) || r.striche;
  const xz = x(r.ziel);
  const xm = wert == null ? null : x(wert);
  const anker = xz < 130 ? "start" : xz > SB - 130 ? "end" : "middle";
  const naehe = erg ? (Math.abs(erg.tipp - r.ziel) <= r.toleranz[0] + 1e-9 ? 3 : Math.abs(erg.tipp - r.ziel) <= r.toleranz[1] + 1e-9 ? 2 : Math.abs(erg.tipp - r.ziel) <= r.toleranz[2] + 1e-9 ? 1 : 0) : 0;
  const voll = naehe === 3;
  // Beim Volltreffer fliegt der Pfeil in den Ballon, sonst in den Strahl
  const endeY = thema === "wiese" && voll ? BY : LY;
  const flug = erg && !da && xm != null ? flugbahn(thema, xm, t, oben, endeY) : null;
  const steckt = erg && da && xm != null ? flugbahn(thema, xm, 1, oben, endeY) : null;
  const rohr = xm != null ? flugbahn("insel", xm, 0, oben).rohr : -35;
  const koenig = thema === "insel" && letzte;
  const stempelY = oben > 120 ? 118 - oben : r.quadrate ? 56 : 44;
  const groesse = thema === "all" ? 2.2 : thema === "wiese" ? 1.9 : koenig ? 1.3 : 1.15;
  const tl = r.teilung;
  const ring = (tol: number) => {
    const a = Math.max(X0, x(r.ziel - tol)), b = Math.min(X1, x(r.ziel + tol));
    return { x: a, width: Math.max(0, b - a) };
  };
  return (
    <>
      <defs>
        <linearGradient id="zs-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0f2" /><stop offset="1" stopColor="#e2f5fb" /></linearGradient>
        <linearGradient id="zs-meer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a93c4" /><stop offset="1" stopColor="#14628f" /></linearGradient>
        <linearGradient id="zs-all" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1033" /><stop offset="1" stopColor="#2b2560" /></linearGradient>
      </defs>
      {thema === "insel" ? <Insel oben={oben} rohr={rohr} schuss={!!erg} /> : thema === "wiese" ? <Wiese gespannt={xm != null && !erg} oben={oben} /> : <All oben={oben} tank={tank} />}
      {sammlung && <Sammlung thema={thema} stand={sammlung} oben={oben} />}
      {/* vor dem Start: Rakete auf der Rampe, Pfeil im gespannten Bogen */}
      {!erg && thema === "all" && <g transform="translate(56 170) rotate(-90) scale(1.5) translate(38 0)"><Geschoss thema="all" gold={gold} /></g>}
      {!erg && thema === "wiese" && xm != null && <g transform="translate(96 135) scale(1.5)"><Geschoss thema="wiese" gold={gold} /></g>}

      {/* helles Band mit Strahl: immer gleich gut lesbar */}
      <rect className="zsch-band" x={12} y={LY - 24} width={SB - 24} height={92} rx={16} />

      <g key={`${sichtVon}-${sichtBis}`} className={gezoomt ? "zsch-zoom" : undefined}>
        {da && r.nachbarn && imBild(r.nachbarn[0]) && imBild(r.nachbarn[1]) && !gezoomtAus(r, gezoomt) && (
          <rect className="zsch-nachbar" x={x(r.nachbarn[0])} y={LY - 20} width={x(r.nachbarn[1]) - x(r.nachbarn[0])} height={40} rx={6} />
        )}
        {da && imBild(r.ziel) && (
          <g className="zsch-zone">
            <rect className="bronze" y={LY - 11} height={22} {...ring(r.toleranz[2])} />
            <rect className="silber" y={LY - 11} height={22} {...ring(r.toleranz[1])} />
            <rect className="gold" y={LY - 11} height={22} {...ring(r.toleranz[0])} />
          </g>
        )}
        <line className="zsch-achse" x1={X0 - 16} y1={LY} x2={X1 + 16} y2={LY} />
        {striche.map((w) => <line key={"s" + w} className="zsch-strich" x1={x(w)} y1={LY - 9} x2={x(w)} y2={LY + 9} />)}
        {marken.map((m) => (
          <g key={"m" + m.wert}>
            <line className="zsch-marke" x1={x(m.wert)} y1={LY - 15} x2={x(m.wert)} y2={LY + 15} />
            <Beschr klasse="zsch-text" x={x(m.wert)} y={LY + 46} text={m.text} />
          </g>
        ))}
        {da && tl && tl.anzahl > 0 && (
          <g className="zsch-teile">
            {!!tl.ganze && (
              <g style={{ animationDelay: "0s" }}>
                <rect className="ganz" x={x(0) + 1} y={LY - 46} width={x(tl.ganze) - x(0) - 2} height={24} rx={5} />
                <text x={(x(0) + x(tl.ganze)) / 2} y={LY - 28}>{tl.ganze === 1 ? "1 Ganzes" : `${tl.ganze} Ganze`}</text>
              </g>
            )}
            {Array.from({ length: tl.anzahl }, (_, i) => {
              const a = x(tl.von + i * tl.schritt), b = x(tl.von + (i + 1) * tl.schritt);
              return (
                <g key={i} style={{ animationDelay: `${0.25 + i * 0.16}s` }}>
                  <rect className={i % 2 ? "teil b" : "teil"} x={a + 1} y={LY - 46} width={Math.max(2, b - a - 2)} height={24} rx={4} />
                  {b - a > 22 && <text x={(a + b) / 2} y={LY - 28}>{i + 1}</text>}
                </g>
              );
            })}
          </g>
        )}
      </g>

      {gezoomt && z && !da && (
        <g className="zsch-uebersicht">
          <rect x={286} y={10} width={328} height={50} rx={12} />
          <line x1={320} x2={580} y1={28} y2={28} />
          <rect className="fenster" x={320 + (260 * (sichtVon - r.von)) / (r.bis - r.von)} y={18} width={(260 * z.breite) / (r.bis - r.von)} height={20} rx={3} />
          <text x={320} y={52}>{z.text(r.von)}</text><text x={580} y={52}>{z.text(r.bis)}</text>
          <text x={450} y={52} className="lupe">Lupe</text>
        </g>
      )}

      {/* Zielen: Flugbahn als Punktlinie und Fadenkreuz */}
      {xm != null && !erg && (
        <g className="zsch-marker">
          <path className="zsch-bahn" d={flugbahn(thema, xm, 0, oben).d} />
          <line x1={xm} y1={206} x2={xm} y2={LY} />
          <circle cx={xm} cy={184} r={24} />
          <path className="kreuz" d={`M ${xm - 32} 184 h18 M ${xm + 14} 184 h18 M ${xm} 152 v18 M ${xm} 198 v18`} />
          <circle className="punkt" cx={xm} cy={184} r={5} />
        </g>
      )}
      {erg && !da && thema === "wiese" && imBild(r.ziel) && <Ballon x={xz} platzt={false} />}
      {flug && (
        <g>
          {thema === "all" && <><path className="zsch-spur" d={flug.spur} stroke="#ff8a2e" strokeWidth={16} opacity={0.45} /><path className="zsch-spur" d={flug.spur} stroke="#ffe9a8" strokeWidth={5} /></>}
          {thema === "wiese" && <path className="zsch-spur" d={flug.spur} stroke="#fff" strokeWidth={5} strokeDasharray="14 12" />}
          {thema === "insel" && <path className="zsch-spur" d={flug.spur} stroke="#fff" strokeWidth={13} strokeDasharray="1 24" opacity={0.75} />}
          <g transform={`translate(${flug.x} ${flug.y}) rotate(${thema === "insel" ? 0 : flug.grad}) scale(${groesse})`}><Geschoss thema={thema} gold={gold} /></g>
        </g>
      )}
      {flug && thema === "insel" && t < 0.45 && (
        <g aria-hidden="true">
          <circle className="zsch-rauch" cx={flug.x0} cy={flug.y0} r={14 + t * 100} opacity={Math.max(0, 0.9 - t * 2)} />
          {t < 0.16 && <circle cx={flug.x0} cy={flug.y0} r={30} fill="#ffc61a" />}
          <text className="zsch-knall" x={Math.max(160, flug.x0 + 80)} y={flug.y0 - 46}>BUMM!</text>
        </g>
      )}
      {flug && thema === "all" && t < 0.4 && (
        <g className="zsch-rauch" opacity={0.85 - t * 2}>
          {[-30, 0, 30].map((d) => <circle key={d} cx={flug.x0 + d * (1 + t * 3)} cy={236} r={16 + t * 50} />)}
        </g>
      )}
      {steckt && (
        <>
          <Einschlag thema={thema} x={xm as number} ok={voll} />
          {thema === "insel" && <path className="zsch-hier" d={`M ${xm} ${LY - 2} l -11 -20 h 22 z`} />}
        </>
      )}

      {da && imBild(r.ziel) && (
        <g>
          <g className="zsch-ziel">
            <line x1={xz} y1={thema === "all" ? LY - 62 : LY - 24} x2={xz} y2={LY + 20} />
            <rect x={anker === "start" ? xz - 14 : anker === "end" ? xz - zielBreite(r.zielText) + 14 : xz - zielBreite(r.zielText) / 2} y={LY - (thema === "all" ? 184 : 226)} width={zielBreite(r.zielText)} height={58} rx={12} />
            <Beschr x={xz} y={LY - (r.zielText.includes("/") ? 153 : 147) - (thema === "all" ? 0 : 42)} text={r.zielText} anker={anker} />
          </g>
          {thema === "wiese"
            ? <Ballon x={xz} platzt={voll} />
            : <g transform={`translate(${xz} ${LY - 62})`}><g className="zsch-preis"><Preis thema={thema} voll={voll} koenig={koenig} /></g></g>}
        </g>
      )}

      {/* nach dem Ziel gezeichnet: Pfeil und Rakete stehen vor der Ziellinie */}
      {steckt && thema === "wiese" && !voll && <g transform={`translate(${steckt.x} ${steckt.y - 2}) rotate(${steckt.grad}) scale(1.9)`}><Geschoss thema={thema} gold={gold} /></g>}
      {steckt && thema === "wiese" && voll && <path className="zsch-hier" d={`M ${xm} ${LY - 2} l -11 -20 h 22 z`} />}
      {steckt && thema === "all" && <g transform={`translate(${steckt.x} ${LY}) rotate(-90) scale(2) translate(38 0)`}><Geschoss thema={thema} gold={gold} /></g>}

      {da && xm != null && imBild(r.ziel) && Math.abs(xm - xz) > 8 && abstandGerundet(r, (erg as Schussbild).tipp) > 0 && (
        <g className="zsch-abstand">
          <line x1={xm} y1={LY + 82} x2={xz} y2={LY + 82} />
          <line x1={xm} y1={LY + 74} x2={xm} y2={LY + 90} />
          <line x1={xz} y1={LY + 74} x2={xz} y2={LY + 90} />
          <text x={Math.min(SB - 60, Math.max(60, (xm + xz) / 2))} y={LY + 116}>{zahlText(abstandGerundet(r, (erg as Schussbild).tipp), r.stellen)}{r.einheit}</text>
        </g>
      )}

      {/* auf der Seite gegenüber dem Ziel, damit dessen Schild frei bleibt */}
      {da && r.quadrate && <Quadrate k={r.quadrate.k} n={r.quadrate.n} links={xz > SB / 2} />}
      {da && (
        <g transform={`translate(${r.quadrate && oben <= 120 ? (xz > SB / 2 ? 740 : 260) : 450} ${stempelY})`}>
          <g className={`zsch-stempel p${naehe}`}>
            <rect x={-112} y={-30} width={224} height={54} rx={14} />
            <text y={7}>{STEMPEL[naehe]}</text>
          </g>
        </g>
      )}
      {/* Gold fliegt in die Schatzkammer */}
      {da && thema === "insel" && naehe > 0 && sammlung && (
        <g aria-hidden="true">
          {Array.from({ length: naehe * 3 }, (_, i) => (
            <circle key={i} className="zsch-muenze" cx={xz + (i % 3 - 1) * 18} cy={LY - 90} r={9} style={{ animationDelay: `${0.45 + i * 0.07}s`, ["--dx" as string]: `${622 - xz - (i % 3 - 1) * 18}px`, ["--dy" as string]: `${43 - oben - (LY - 90)}px` }} />
          ))}
          <text className="zsch-plus" x={Math.min(SB - 100, Math.max(100, xz))} y={LY - 244}>+{zahlText(muenzen(erg ? (erg.gold && voll ? 6 : erg.gold ? 0 : naehe) : 0, letzte))} Gold</text>
        </g>
      )}
      {/* Volltreffer: Feuerwerk, in einer Serie noch mehr */}
      {da && voll && (
        <g>
          <Sprung x={Math.max(70, xz - 110)} y={150} weite={65} warte={0.15} />
          <Sprung x={Math.min(SB - 70, xz + 120)} y={110} weite={75} warte={0.35} />
          {serie >= 2 && <Sprung x={Math.max(90, xz - 220)} y={90} n={18} weite={90} warte={0.55} />}
          {serie >= 2 && <Sprung x={Math.min(SB - 90, xz + 230)} y={170} n={18} weite={90} warte={0.7} />}
        </g>
      )}
    </>
  );
}

/** Nachbarmarken nur auf der passenden Skala: bei Zoom-Runden erst im Ausschnitt (auf der ganzen Strecke wären sie ein Strich) */
const gezoomtAus = (r: ZielRunde, gezoomt: boolean) => !!r.zoom && !gezoomt;
const zielBreite = (text: string) => Math.max(70, (/^(\d+ )?\d+\/\d+$/.test(text) ? 4 : text.length) * 14 + 28);
