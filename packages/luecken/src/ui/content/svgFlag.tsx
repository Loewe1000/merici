// Rückmeldung in Zeichnungen nie nur über Farbe: kleines ✓ (grün) bzw. ✗ (rot) neben dem eigenen Element bzw. der Lösung.
// Gegenstück zu ErrorFlag (gaps.tsx) für HTML-Felder.

/** Zustand aus den üblichen Klassen ("is-ok", "is-error", "is-own-wrong") */
export const flagOf = (state: string): "ok" | "bad" | null =>
  /\bis-ok\b/.test(state) ? "ok" : /\bis-(error|own-wrong)\b/.test(state) ? "bad" : null;

export function SvgFlag({ x, y, kind, r = 8 }: { x: number; y: number; kind: "ok" | "bad" | null; r?: number }) {
  if (!kind) return null;
  const s = r * 0.45;
  return (
    <g className={"svg-flag " + kind} transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r={r} />
      <path d={kind === "ok" ? `M ${-s} 0 L ${-s * 0.25} ${s * 0.8} L ${s * 1.1} ${-s * 0.75}` : `M ${-s} ${-s} L ${s} ${s} M ${s} ${-s} L ${-s} ${s}`} />
    </g>
  );
}
