/**
 * Klaviatur als SVG. Jede Taste reagiert auf Zeiger (Finger, Stift, Maus), mehrere Finger gleichzeitig gehen.
 * Markierungen tragen immer auch ein Zeichen (✓, ✗, Punkt), nie nur eine Farbe.
 */
import type { KeyboardEvent, PointerEvent } from "react";
import { istSchwarz, tonAusMidi, tonName } from "./tonhoehe.ts";

/** aktiv = gewählt, vorgabe = schon markiert (z. B. die übrigen Töne einer Tonleiter) */
export type TastenMarke = "richtig" | "falsch" | "aktiv" | "vorgabe";

export interface KlaviaturProps {
  /** Tiefste Taste (MIDI, sollte eine weiße sein). */
  von: number;
  /** Höchste Taste (MIDI). */
  bis: number;
  weissBreite: number;
  hoehe?: number;
  marken?: Record<number, TastenMarke>;
  beschriften?: boolean;
  deaktiviert?: boolean;
  onTaste?: (midi: number) => void;
}

const FUELLUNG: Record<TastenMarke, string> = {
  richtig: "var(--noten-richtig-hell, #cdebd6)",
  falsch: "var(--noten-falsch-hell, #f6d2cf)",
  aktiv: "var(--taste-aktiv, var(--noten-geist-hell, #d6e3fa))",
  vorgabe: "var(--taste-vorgabe, var(--noten-geist-hell, #e4ecfb))",
};
const ZEICHEN: Record<TastenMarke, string> = { richtig: "✓", falsch: "✗", aktiv: "•", vorgabe: "" };

export function Klaviatur({ von, bis, weissBreite: w, hoehe, marken = {}, beschriften, deaktiviert, onTaste }: KlaviaturProps) {
  const h = hoehe ?? Math.round(w * 4);
  const weisse: number[] = [];
  const schwarze: { midi: number; x: number }[] = [];
  for (let m = von; m <= bis; m++) {
    if (istSchwarz(m)) schwarze.push({ midi: m, x: weisse.length * w - w * 0.32 });
    else weisse.push(m);
  }
  // schwarze Tasten etwas breiter als am echten Klavier, damit sie mit dem Finger treffbar bleiben
  const sb = w * 0.64;
  const sh = h * 0.62;
  const breite = weisse.length * w;
  const druck = (m: number) => (e: PointerEvent<SVGRectElement>) => {
    if (deaktiviert) return;
    e.preventDefault();
    onTaste?.(m);
  };
  const taste = (m: number) => (e: KeyboardEvent<SVGRectElement>) => {
    if (deaktiviert || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    onTaste?.(m);
  };
  const a11y = (m: number, name: string) => ({ onPointerDown: druck(m), onKeyDown: taste(m), role: "button", tabIndex: deaktiviert ? -1 : 0, "aria-label": name });
  return (
    <svg width={breite + 2} height={h + 2} viewBox={`-1 -1 ${breite + 2} ${h + 2}`} className="klaviatur" style={{ touchAction: "none", display: "block" }}>
      {weisse.map((m, i) => {
        const marke = marken[m];
        return (
          <g key={m}>
            <rect
              x={i * w}
              y={0}
              width={w}
              height={h}
              rx={4}
              fill={marke ? FUELLUNG[marke] : "var(--taste-weiss, #fffdf9)"}
              stroke="var(--noten-tinte, #1d1b19)"
              strokeWidth={1.2}
              {...a11y(m, `Taste ${tonName(tonAusMidi(m))}`)}
            />
            {marke && (
              <text x={i * w + w / 2} y={h - (beschriften ? 38 : 14)} textAnchor="middle" fontSize={18} fontWeight={700} pointerEvents="none">
                {ZEICHEN[marke]}
              </text>
            )}
            {beschriften && (
              <text x={i * w + w / 2} y={h - 12} textAnchor="middle" fontSize={Math.min(17, w * 0.36)} fill="var(--taste-schrift, #5b5650)" pointerEvents="none">
                {tonName(tonAusMidi(m))}
              </text>
            )}
          </g>
        );
      })}
      {schwarze.map(({ midi: m, x }) => {
        const marke = marken[m];
        return (
          <g key={m}>
            <rect
              x={x}
              y={0}
              width={sb}
              height={sh}
              rx={3}
              fill={marke ? FUELLUNG[marke] : "var(--taste-schwarz, #262321)"}
              stroke="var(--noten-tinte, #1d1b19)"
              strokeWidth={1.2}
              {...a11y(m, `Taste ${tonName(tonAusMidi(m))} oder ${tonName(tonAusMidi(m, -1))}`)}
            />
            {marke && (
              <text x={x + sb / 2} y={sh - (beschriften ? 40 : 12)} textAnchor="middle" fontSize={16} fontWeight={700} pointerEvents="none">
                {ZEICHEN[marke]}
              </text>
            )}
            {beschriften && (
              // beide Namen der schwarzen Taste, z. B. cis′ und des′
              <text x={x + sb / 2} y={sh - 24} textAnchor="middle" fontSize={Math.min(12, sb * 0.34)} fill={marke ? "var(--noten-tinte, #1d1b19)" : "#f3efe9"} pointerEvents="none">
                <tspan x={x + sb / 2}>{tonName(tonAusMidi(m))}</tspan>
                <tspan x={x + sb / 2} dy="1.2em">
                  {tonName(tonAusMidi(m, -1))}
                </tspan>
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
