import { LOOK_COLORS, pageLook } from "../gardenAssets/nutrottoLook";
import type { Reaktion } from "./pixelReaktion";

/**
 * Nutrotto bzw. Nutrina als Maler/in am Rand der Leinwand, als Zeichnung (2D-Ansicht der Malwelt; die 3D-Ansicht hat
 * dieselbe Figur als Modell). Maße 140 x 140: links die Figur, rechts der Maltisch mit Farbpalette und Pinseltopf.
 * Reaktionen über CSS-Klassen (pixel.css): Nicken, schiefer Kopf, Applaus; bei reduzierter Bewegung ohne Bewegung als
 * gehaltene Haltung.
 */
const OUTLINE = "#2b2218";
export const FIGUR_2D = { width: 140, height: 140 };

export default function PixelFigur({
  reaction,
  palette,
  brush,
}: {
  reaction: Reaktion;
  /** Farben für die Palette (CSS) */
  palette: string[];
  /** Farbe an der Pinselspitze */
  brush: string;
}) {
  const look = pageLook();
  const c = LOOK_COLORS[look];
  const clap = reaction === "applaus";
  return (
    <g className={`pixel-figur ${reaction ? `pixel-figur-${reaction}` : ""}`} aria-hidden="true">
      {/* Tisch */}
      <ellipse cx="108" cy="132" rx="22" ry="5" fill="#000" opacity="0.1" />
      <rect x="105" y="100" width="6" height="30" rx="2" fill="#8a6a4a" />
      <ellipse cx="108" cy="98" rx="24" ry="7" fill="#d9b98a" />
      <ellipse cx="104" cy="96" rx="13" ry="4.4" fill="#f1e3c6" />
      {palette.filter(Boolean).slice(0, 5).map((colour, i) => (
        <circle key={i} cx={95 + i * 5.5} cy={95.5 + (i % 2 ? 1 : 0)} r="2.4" fill={colour} />
      ))}
      <rect x="119" y="84" width="8" height="12" rx="2" fill="#96b3df" />
      <line x1="121" y1="85" x2="118" y2="70" stroke="#8a6a4a" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="125" y1="85" x2="128" y2="71" stroke="#8a6a4a" strokeWidth="1.6" strokeLinecap="round" />
      {/* Figur (dunkle Kontur wie die 3D-Figur, damit sie auch auf dunklem Grund nicht verschwimmt) */}
      <ellipse cx="46" cy="134" rx="32" ry="5" fill="#000" opacity="0.14" />
      {/* langer, dünner Nutria-Schwanz */}
      <path d="M 28 124 C 6 130 -4 104 6 86 C 10 78 14 74 12 66" fill="none" stroke={OUTLINE} strokeWidth="6" strokeLinecap="round" />
      <path d="M 28 124 C 6 130 -4 104 6 86 C 10 78 14 74 12 66" fill="none" stroke={c.furDark} strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="34" cy="130" rx="10" ry="5" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.4" />
      <ellipse cx="58" cy="130" rx="10" ry="5" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.4" />
      <ellipse cx="46" cy="106" rx="27" ry="29" fill={c.fur} stroke={OUTLINE} strokeWidth="1.6" />
      <ellipse cx="46" cy="110" rx="16" ry="20" fill={c.muzzle} />
      <g className="pixel-figur-arm-rest">
        {/* linker Arm ruht am Körper */}
        <path d="M 24 90 C 18 100 18 108 22 114" fill="none" stroke={OUTLINE} strokeWidth="11" strokeLinecap="round" />
        <path d="M 24 90 C 18 100 18 108 22 114" fill="none" stroke={c.fur} strokeWidth="8" strokeLinecap="round" />
        <circle cx="22" cy="115" r="4.6" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.2" />
      </g>
      {!clap && (
        <g className="pixel-figur-arm-brush">
          {/* rechter Arm hält den Pinsel */}
          <path d="M 68 90 C 78 92 82 84 82 76" fill="none" stroke={OUTLINE} strokeWidth="11" strokeLinecap="round" />
          <path d="M 68 90 C 78 92 82 84 82 76" fill="none" stroke={c.fur} strokeWidth="8" strokeLinecap="round" />
          <line x1="82" y1="80" x2="90" y2="56" stroke="#8a6a4a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="82" cy="76" r="4.6" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.2" />
          <ellipse cx="91" cy="53" rx="2.8" ry="4.4" transform="rotate(20 91 53)" fill={brush} stroke="#2b3140" strokeWidth="0.8" />
        </g>
      )}
      {/* kräftiger Schal-Kragen: blau (Nutrotto) bzw. korallenrot (Nutrina) */}
      <ellipse cx="46" cy="82" rx="26" ry="8" fill={c.scarf} stroke={OUTLINE} strokeWidth="1.4" />
      <path d="M 52 86 L 60 104 L 48 98 Z" fill={c.scarf} stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />
      <g className="pixel-figur-head">
        {/* kleine runde Nutria-Ohren, weit außen am Kopf */}
        <circle cx="24" cy="44" r="6" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.4" />
        <circle cx="68" cy="44" r="6" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.4" />
        {look === "nutrina" && (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={24 + Math.cos(i * 1.2566) * 5} cy={38 + Math.sin(i * 1.2566) * 5} r="3.6" fill="#d4524a" stroke="#a8332c" strokeWidth="0.7" />
            ))}
            <circle cx="24" cy="38" r="2.6" fill="#f2c53d" />
          </g>
        )}
        <ellipse cx="46" cy="56" rx="25" ry="23" fill={c.fur} stroke={OUTLINE} strokeWidth="1.6" />
        {/* Baskenmütze wie in der 3D-Ansicht */}
        <path d="M 47 27 L 49 20" stroke="#b8412c" strokeWidth="3" strokeLinecap="round" />
        <path d="M 25 40 C 22 26 70 20 70 38 C 60 34 38 36 25 40 Z" fill="#e2573d" stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
        {/* breite helle Schnauze mit Nagezähnen und Schnurrhaaren */}
        <ellipse cx="46" cy="67" rx="15" ry="10" fill={c.muzzle} stroke={OUTLINE} strokeWidth="1.2" />
        <ellipse cx="46" cy="61" rx="4.4" ry="3.2" fill="#1d1a17" />
        <path d="M 46 64 L 46 70" stroke="#6b5646" strokeWidth="1" />
        <rect x="41.4" y="68.5" width="4.4" height="7" rx="1.2" fill="#f08a24" stroke={OUTLINE} strokeWidth="0.8" />
        <rect x="46.2" y="68.5" width="4.4" height="7" rx="1.2" fill="#f08a24" stroke={OUTLINE} strokeWidth="0.8" />
        <g stroke="#2b2218" strokeWidth="1" strokeLinecap="round" opacity="0.85">
          <path d="M 33 64 L 14 59" />
          <path d="M 33 67 L 14 68" />
          <path d="M 33 70 L 16 77" />
          <path d="M 59 64 L 78 59" />
          <path d="M 59 67 L 78 68" />
          <path d="M 59 70 L 76 77" />
        </g>
        <g className="pixel-figur-eyes">
          <circle cx="36" cy="52" r="4" fill="#fff" stroke={OUTLINE} strokeWidth="0.8" />
          <circle cx="56" cy="52" r="4" fill="#fff" stroke={OUTLINE} strokeWidth="0.8" />
          <circle cx="36" cy="53" r="2.4" fill="#1d1a17" />
          <circle cx="56" cy="53" r="2.4" fill="#1d1a17" />
        </g>
        {look === "nutrina" && (
          <g stroke="#1d1a17" strokeWidth="1.4" strokeLinecap="round">
            <path d="M 31 49 L 27 46" />
            <path d="M 34 47.5 L 32 43" />
            <path d="M 61 49 L 65 46" />
            <path d="M 58 47.5 L 60 43" />
          </g>
        )}
      </g>
      {clap && (
        <g className="pixel-figur-arm-clap">
          <path d="M 24 90 C 26 76 36 72 44 76" fill="none" stroke={OUTLINE} strokeWidth="11" strokeLinecap="round" />
          <path d="M 68 90 C 66 76 56 72 48 76" fill="none" stroke={OUTLINE} strokeWidth="11" strokeLinecap="round" />
          <path d="M 24 90 C 26 76 36 72 44 76" fill="none" stroke={c.fur} strokeWidth="8" strokeLinecap="round" />
          <path d="M 68 90 C 66 76 56 72 48 76" fill="none" stroke={c.fur} strokeWidth="8" strokeLinecap="round" />
          <circle cx="46" cy="76" r="5.4" fill={c.furDark} stroke={OUTLINE} strokeWidth="1.2" />
        </g>
      )}
    </g>
  );
}
