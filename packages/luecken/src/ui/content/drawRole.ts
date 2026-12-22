// Zeichenrollen (Farbkonzept B): g1 blau · g2 orange (lang gestrichelt) · g3 violett (Strich-Punkt) · aux Hilfslinie ·
// mark gesucht (gelb hinterlegt) · ink Tinte. Alte Farbnamen bleiben gültig (accent = g1, coral = g2, muted = aux);
// die CSS-Klassen beider Namen sind gleich gestaltet (content.css, „Zeichenrollen“).
import type { DrawColor, DrawRole } from "../../content/types";

const ALIAS: Record<string, DrawRole> = { accent: "g1", coral: "g2", muted: "aux", blue: "g1", gold: "mark" };

/** Rolle zu einem (auch alten) Farbnamen */
export const roleOf = (color: DrawColor | string): DrawRole | string => ALIAS[color] ?? color;

const SERIES: DrawRole[] = ["g1", "g2", "g3"];

/**
 * Rollen für mehrere Graphen/Reihen: eigene Farbe bleibt; ohne Farbe der Reihe nach Graph 1, 2, 3
 * (gleicher Name = gleiche Rolle, z. B. ein Graph in mehreren Stücken).
 */
export function seriesRoles(items: readonly { color?: DrawColor; label?: string }[]): string[] {
  const byLabel = new Map<string, string>();
  let next = 0;
  return items.map((item) => {
    if (item.color) return item.color;
    if (item.label && byLabel.has(item.label)) return byLabel.get(item.label)!;
    const role = SERIES[next++ % SERIES.length];
    if (item.label) byLabel.set(item.label, role);
    return role;
  });
}
