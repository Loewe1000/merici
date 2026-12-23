/**
 * Gezeichnete Felder und Zeichen des Gartens für die 2D-Ansichten (ganze Karte und „Im Dunkeln“): dieselben Farben und
 * Dinge wie in der 3D-Welt, als SVG. Die Beschriftung setzt die Karte, die Bilder selbst sind Schmuck.
 */
import type { ReactNode } from "react";
import { FARBE } from "./welt/farben";

export type Boden = "land" | "wasser" | "fels" | "eis" | "rand";

const UMRISS = { stroke: FARBE.tinte, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Untergrund eines Feldes, 100 × 100. `schach`: jedes zweite Feld etwas dunkler, so bleiben Felder zählbar. */
export function BodenBild({ boden, schach }: { boden: Boden; schach?: boolean }) {
  if (boden === "wasser")
    return (
      <g>
        <rect width="100" height="100" rx="10" fill={schach ? "#41a9b8" : "#4db5c0"} />
        <path d="M14 34q9-8 18 0t18 0M48 72q9-8 18 0t18 0" fill="none" stroke={FARBE.schaum} strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  if (boden === "rand") return <rect width="100" height="100" rx="10" fill={FARBE.grasDunkel} />;
  const [oben, kante] = boden === "eis" ? ["#c4e6fb", "#8fc4e6"] : boden === "fels" ? [FARBE.steinHell, FARBE.steinDunkel] : [schach ? "#ecd194" : "#f3dfae", "#b98f57"];
  return (
    <g>
      <rect width="100" height="100" rx="10" fill={FARBE.grasDunkel} />
      <rect x="4" y="7" width="92" height="90" rx="14" fill={kante} />
      <rect x="4" y="4" width="92" height="87" rx="14" fill={oben} />
      {boden === "eis" && <path d="M20 62L46 24M40 74L58 48M66 40L78 22" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />}
      {boden === "fels" && (
        <g {...UMRISS} stroke="#5f676d">
          <path d="M22 72q-6-30 18-42q22-10 34 12q12 18 4 30z" fill={FARBE.steinDunkel} />
          <path d="M36 44q8-10 20-8" fill="none" stroke={FARBE.steinHell} strokeWidth="5" />
        </g>
      )}
    </g>
  );
}

const ZEICHEN: Record<string, ReactNode> = {
  "🥕": (
    <g {...UMRISS}>
      <path d="M50 40Q34 16 26 22Q28 34 46 42M50 40Q46 12 54 8Q62 18 54 40M52 42Q68 18 78 26Q74 38 56 44" fill={FARBE.laubHell} />
      <path d="M34 46q16-12 32 0q2 22-16 46q-18-24-16-46z" fill={FARBE.orange} />
      <path d="M40 58h10M50 70h8" fill="none" stroke="#b85a18" />
    </g>
  ),
  "✹": (
    <g {...UMRISS}>
      <path d="M18 62q14-16 30-8q20-12 34 6q-6 20-32 18q-26 0-32-16z" fill={FARBE.orange} />
      <path d="M40 54Q32 34 24 38M52 52Q52 32 60 30" fill="none" stroke={FARBE.laub} strokeWidth="6" />
    </g>
  ),
  "⚑": (
    <g {...UMRISS}>
      <path d="M30 90V12" stroke={FARBE.holzDunkel} strokeWidth="7" />
      <path d="M33 15L82 32L33 50z" fill={FARBE.rot} />
    </g>
  ),
  "≡": (
    <g {...UMRISS}>
      {[18, 36, 54, 72].map((y) => (
        <rect key={y} x="12" y={y - 6} width="76" height="15" rx="6" fill="#f0cd72" />
      ))}
      <path d="M28 10v76M72 10v76" stroke={FARBE.holzDunkel} strokeWidth="5" />
    </g>
  ),
  "⌇": (
    <g strokeLinecap="round">
      <path d="M26 92Q24 50 30 20M44 92Q44 40 40 12M60 92Q58 50 62 16M76 92Q80 56 74 28" fill="none" stroke="#3f8a45" strokeWidth="6" />
      <path d="M30 34v-12M40 28v-12M62 30v-12M74 42v-12" stroke={FARBE.rinde} strokeWidth="12" />
    </g>
  ),
  "+": <path d="M50 22v56M22 50h56" stroke={FARBE.weiss} strokeWidth="11" strokeLinecap="round" />,
  "◎": (
    <g {...UMRISS}>
      <ellipse cx="50" cy="54" rx="40" ry="30" fill="#dfae4c" />
      <ellipse cx="50" cy="50" rx="24" ry="15" fill="#f6d987" />
      <path d="M14 58l14 6M86 58l-14 6M36 80l6-10M64 80l-6-10" fill="none" />
    </g>
  ),
  "◍": (
    <g {...UMRISS}>
      <ellipse cx="50" cy="52" rx="38" ry="32" fill="#9a6a42" />
      <ellipse cx="50" cy="54" rx="26" ry="21" fill="#2a1a12" />
    </g>
  ),
  "❦": (
    <g {...UMRISS}>
      <path d="M50 44Q26 30 30 12Q46 14 50 40Q54 14 70 12Q74 30 50 44" fill={FARBE.laubHell} />
      <path d="M22 58q0-18 28-18t28 18q0 22-28 34q-28-12-28-34z" fill="#b3267a" />
      <path d="M32 74q18 8 36 0" fill="none" stroke="#fff0dc" />
    </g>
  ),
  "▮": (
    <g {...UMRISS}>
      <path d="M24 88V36q0-24 26-24t26 24v52z" fill={FARBE.stein} />
      <circle cx="50" cy="46" r="12" fill="none" />
    </g>
  ),
  "▭": (
    <g {...UMRISS}>
      <rect x="12" y="50" width="76" height="24" rx="8" fill={FARBE.stein} />
    </g>
  ),
  "▥": (
    <g {...UMRISS}>
      <path d="M14 30h72M14 66h72" stroke={FARBE.holzDunkel} strokeWidth="8" />
      {[24, 41, 59, 76].map((x) => (
        <rect key={x} x={x - 6} y="16" width="12" height="70" rx="5" fill={FARBE.holz} />
      ))}
    </g>
  ),
  "⌜": (
    <g {...UMRISS}>
      <rect x="10" y="16" width="13" height="70" rx="5" fill={FARBE.holz} />
      <rect x="77" y="16" width="13" height="70" rx="5" fill={FARBE.holz} />
      <path d="M50 78V34M36 48l14-16l14 16" fill="none" stroke={FARBE.gut} strokeWidth="8" />
    </g>
  ),
  "⏚": (
    <g {...UMRISS}>
      <path d="M50 66L68 24" stroke={FARBE.holzDunkel} strokeWidth="8" />
      <circle cx="69" cy="22" r="10" fill={FARBE.rot} />
      <rect x="22" y="62" width="56" height="22" rx="8" fill={FARBE.metallHell} />
    </g>
  ),
  "◯": (
    <g {...UMRISS}>
      <path d="M50 90V52" stroke={FARBE.holzDunkel} strokeWidth="8" />
      <rect x="32" y="16" width="36" height="38" rx="9" fill={FARBE.metallHell} />
    </g>
  ),
  "☀": (
    <g {...UMRISS}>
      <circle cx="50" cy="35" r="32" fill={FARBE.lampe} fillOpacity=".6" stroke="none" />
      <path d="M50 90V52" stroke={FARBE.holzDunkel} strokeWidth="8" />
      <rect x="32" y="16" width="36" height="38" rx="9" fill={FARBE.gelb} />
    </g>
  ),
  "♧": (
    <g {...UMRISS}>
      <rect x="14" y="60" width="72" height="26" rx="8" fill={FARBE.holz} />
      <path d="M32 60V44M50 60V40M68 60V44" stroke={FARBE.laub} strokeWidth="7" />
    </g>
  ),
  "✿": (
    <g {...UMRISS}>
      <rect x="14" y="60" width="72" height="26" rx="8" fill={FARBE.holz} />
      {[[32, FARBE.rosa], [50, FARBE.gelb], [68, FARBE.flieder]].map(([x, farbe]) => (
        <circle key={x} cx={x} cy="40" r="13" fill={farbe as string} />
      ))}
    </g>
  ),
  "📦": (
    <g {...UMRISS}>
      <rect x="18" y="26" width="64" height="56" rx="7" fill={FARBE.kork} />
      <path d="M18 44h64M50 26v30" fill="none" />
    </g>
  ),
  "▣": (
    <g {...UMRISS}>
      <rect x="18" y="24" width="64" height="58" rx="9" fill={FARBE.blau} />
      <path d="M32 44h36" stroke={FARBE.weiss} strokeWidth="8" />
    </g>
  ),
  "✓": <path d="M24 54l18 20l36-44" fill="none" stroke={FARBE.gut} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />,
};

/** Fels und Eis zeichnet schon der Boden. */
const IM_BODEN = ["◆", "❄", ""];

/** Zeichen zu einem Kurzzeichen aus `nutriaCell`/`sichtVon`; Zahlen stehen auf dem Trikot eines Jungtiers. */
export function Zeichen({ glyph }: { glyph: string }) {
  if (IM_BODEN.includes(glyph)) return null;
  if (/^\d+$/.test(glyph))
    return (
      <g {...UMRISS}>
        <circle cx="33" cy="24" r="9" fill="#b39373" />
        <circle cx="67" cy="24" r="9" fill="#b39373" />
        <circle cx="50" cy="52" r="36" fill="#b39373" />
        <circle cx="50" cy="56" r="25" fill="#27509b" stroke={FARBE.weiss} />
        <text x="50" y="69" textAnchor="middle" fontSize="36" fontWeight="800" fill={FARBE.weiss} stroke="none">
          {glyph}
        </text>
      </g>
    );
  return <>{ZEICHEN[glyph] ?? null}</>;
}

/** Nutrotto von oben, Blickrichtung 0 bis 3 (Norden, Osten, Süden, Westen) */
export function NutrottoZeichen({ richtung }: { richtung: number }) {
  return (
    <g transform={`rotate(${richtung * 90} 50 50)`} {...UMRISS}>
      <path d="M50 2L64 19H36z" fill={FARBE.weiss} />
      <path d="M50 82q-4 12 8 15" fill="none" stroke="#795a46" strokeWidth="6" />
      <ellipse cx="50" cy="60" rx="24" ry="27" fill="#98765a" />
      <path d="M27 50q23 14 46 0" fill="none" stroke="#27509b" strokeWidth="9" />
      <circle cx="31" cy="42" r="8" fill="#795a46" />
      <circle cx="69" cy="42" r="8" fill="#795a46" />
      <circle cx="50" cy="38" r="20" fill="#98765a" />
      <ellipse cx="50" cy="27" rx="11" ry="8" fill="#dfc4a0" />
      <circle cx="50" cy="21" r="3.5" fill="#302f29" stroke="none" />
    </g>
  );
}

/** Pfeil in Blickrichtung, klein in der Ecke des eigenen Feldes */
export function Blickpfeil({ richtung }: { richtung: number }) {
  return (
    <g transform={`translate(76 76) rotate(${richtung * 90})`}>
      <circle r="18" fill={FARBE.weiss} stroke="#27509b" strokeWidth="4" />
      <path d="M0 9V-9M-7 -2L0 -10L7 -2" fill="none" stroke="#27509b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
