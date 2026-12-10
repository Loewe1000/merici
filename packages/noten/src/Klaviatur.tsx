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
  /** einzelne weiße Tasten zur Orientierung beschriften (z. B. die erste Taste links), ohne alle zu beschriften */
  namen?: readonly number[];
  deaktiviert?: boolean;
  onTaste?: (midi: number) => void;
  /**
   * Zählweg: Nummern 1 bis n auf allen Tasten (weiß und schwarz) von `start` bis `ziel`, in der Richtung vom Start zum Ziel (auch abwärts).
   * Der Start trägt statt einer Nummer „Start“ und zählt nicht mit. Reine Anzeige; ohne Angabe sieht die Klaviatur aus wie bisher.
   */
  zaehlweg?: { start: number; ziel: number };
}

const FUELLUNG: Record<TastenMarke, string> = {
  richtig: "var(--noten-richtig-hell, #cdebd6)",
  falsch: "var(--noten-falsch-hell, #f6d2cf)",
  aktiv: "var(--taste-aktiv, var(--noten-geist-hell, #d6e3fa))",
  vorgabe: "var(--taste-vorgabe, var(--noten-geist-hell, #e4ecfb))",
};
const ZEICHEN: Record<TastenMarke, string> = { richtig: "✓", falsch: "✗", aktiv: "•", vorgabe: "" };
/** Vorgegebene Tasten tragen statt eines Zeichens einen kräftigen Rand, damit man sie auch ohne Farbe erkennt */
const RAND_VORGABE = "var(--taste-vorgabe-rand, var(--noten-geist, #3b5bdb))";
const rand = (marke: TastenMarke | undefined) =>
  marke === "vorgabe" ? { stroke: RAND_VORGABE, strokeWidth: 3 } : { stroke: "var(--noten-tinte, #1d1b19)", strokeWidth: 1.2 };

export function Klaviatur({ von, bis, weissBreite: w, hoehe, marken = {}, beschriften, namen = [], deaktiviert, onTaste, zaehlweg }: KlaviaturProps) {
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
  // Zählweg: Nummer je Taste (Start = 0, dann 1, 2, … bis zum Ziel)
  const richtung = zaehlweg ? Math.sign(zaehlweg.ziel - zaehlweg.start) : 0;
  const zaehlNr = (m: number): number | null => {
    if (!zaehlweg || richtung === 0) return null;
    const n = (m - zaehlweg.start) * richtung;
    return n >= 0 && n <= (zaehlweg.ziel - zaehlweg.start) * richtung ? n : null;
  };
  const zaehlMarke = (m: number, x: number, y: number, r: number, hell: boolean) => {
    const n = zaehlNr(m);
    if (n === null) return null;
    const start = n === 0;
    return (
      <g pointerEvents="none" data-zaehlweg={start ? "start" : n}>
        {start ? (
          // „Start“ als gestrichelte Kapsel, groß genug zum Lesen
          <rect x={x - r * 1.3} y={y - r * 0.65} width={r * 2.6} height={r * 1.3} rx={r * 0.65} fill={hell ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.8)"} stroke={hell ? "#f3efe9" : "var(--noten-tinte, #1d1b19)"} strokeWidth={1.5} strokeDasharray="3 2" />
        ) : (
          <circle cx={x} cy={y} r={r} fill="var(--noten-geist, #2f6fdf)" stroke="none" />
        )}
        <text x={x} y={y + r * (start ? 0.3 : 0.36)} textAnchor="middle" fontSize={start ? r * 0.85 : r * 1.15} fontWeight={700} fill={start ? (hell ? "#f3efe9" : "var(--noten-tinte, #1d1b19)") : "#fff"}>
          {start ? "Start" : n}
        </text>
      </g>
    );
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
              <text x={i * w + w / 2} y={h - (beschriften || namen.includes(m) ? 38 : 14)} textAnchor="middle" fontSize={18} fontWeight={700} pointerEvents="none">
                {ZEICHEN[marke]}
              </text>
            )}
            {zaehlMarke(m, i * w + w / 2, h - (beschriften || namen.includes(m) ? 70 : 50), Math.min(14, w * 0.4), false)}
            {(beschriften || namen.includes(m)) && (
              <text x={i * w + w / 2} y={h - 12} textAnchor="middle" fontSize={Math.min(17, w * 0.36)} fill="var(--taste-schrift, #5b5650)" pointerEvents="none">
                {tonName(tonAusMidi(m))}
              </text>
            )}
          </g>
        );
      })}
      {/* Rand der vorgegebenen weißen Tasten nach allen weißen Tasten, sonst überdeckt ihn die Nachbartaste */}
      {weisse.map((m, i) =>
        marken[m] === "vorgabe" ? <rect key={`r${m}`} x={i * w + 1.5} y={1.5} width={w - 3} height={h - 3} rx={3} fill="none" {...rand("vorgabe")} pointerEvents="none" /> : null,
      )}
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
              {...rand(marke)}
              {...a11y(m, `Taste ${tonName(tonAusMidi(m))} oder ${tonName(tonAusMidi(m, -1))}`)}
            />
            {marke && (
              <text x={x + sb / 2} y={sh - (beschriften ? 40 : 12)} textAnchor="middle" fontSize={16} fontWeight={700} pointerEvents="none">
                {ZEICHEN[marke]}
              </text>
            )}
            {zaehlMarke(m, x + sb / 2, sh - 38, Math.min(12, sb * 0.55), !marke)}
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
