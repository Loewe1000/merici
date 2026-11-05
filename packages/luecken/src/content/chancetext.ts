// Textform der Zufallsgeräte, Verteilungen und Pfeildiagramme für Gutachter-Auszüge (scripts/dump-tasks.ts) und MCP (tasktext.ts).
import type { ArrowDiagContent, ChanceContent, ChanceDevice, DistContent, DistSeries } from "@app/src/content/types";

const de = (value: number) => String(value).replace(".", ",").replace("-", "−");

function deviceText(d: ChanceDevice): string {
  const name = d.name ? `${d.name}: ` : "";
  switch (d.k) {
    case "urn": return `${name}${d.vessel === "box" ? "Dose" : "Urne"} mit ${d.balls.map((b) => `${b.n}× ${b.color}${b.label ? " „" + b.label + "“" : ""}`).join(", ")}${d.sorted ? " (geordnet)" : " (gemischt)"}`;
    case "die": return `${name}Würfel${d.sides && d.sides !== 6 ? " W" + d.sides : ""}${d.value !== undefined ? " zeigt " + d.value : ""}`;
    case "coin": return `${name}Münze${d.side ? " zeigt " + (d.side === "W" ? "Wappen" : "Zahl") : " (beide Seiten)"}`;
    case "cards": return `${name}Karten${d.pile ? ` verdeckter Stapel ${d.pile}` : ""}${d.faces?.length ? " aufgedeckt " + d.faces.join(" ") : ""}`;
    case "outcomes": return `${name}Ergebnisraster ${d.rows.length}×${d.cols.length} (Zeilen ${d.rows.join(",")}; Spalten ${d.cols.join(",")}${d.cells && d.cells !== "none" ? "; Felder zeigen " + d.cells : "; Felder leer"}${d.tint ? "; Farbe nach " + d.tint : ""}${d.colors ? "; Farben einzeln gesetzt" : ""})`;
    case "slots": return `${name}Reihe mit ${d.n} Plätzen${d.marks?.length ? ", besetzt " + d.marks.map((m) => m.at + (m.text ? "=" + m.text : "")).join(", ") : ""}`;
  }
}

export function chanceText(c: ChanceContent): string {
  return "Zufallsgeräte: " + c.devices.map(deviceText).join(" | ");
}

function seriesText(s: DistSeries): string {
  return `${s.label ? s.label + " " : ""}${s.binom ? `Binomialverteilung n=${s.binom.n}, p=${de(s.binom.p)}` : `P(X=k) ab k=${s.start ?? 0}: ${(s.values ?? []).map(de).join("; ")}`}`;
}

export function distText(c: DistContent): string {
  return `Säulendiagramm einer Verteilung${c.from !== undefined || c.to !== undefined ? ` (k ${c.from ?? "…"} bis ${c.to ?? "…"})` : ""}: ${c.series.map(seriesText).join(" | ")}`
    + (c.highlight?.length ? "; hervorgehoben: " + c.highlight.map(([a, b]) => (a === b ? `k=${a}` : `k=${a}…${b}`)).join(", ") : "")
    + (c.edges?.length ? "; Ränder k ± 0,5 markiert bei k = " + c.edges.join(", ") : "");
}

export function arrowDiagText(c: ArrowDiagContent): string {
  return `Pfeildiagramm ${c.leftName ?? "links"} → ${c.rightName ?? "rechts"} (links: ${c.left.join(", ")}; rechts: ${c.right.join(", ")}): `
    + c.arrows.map(([a, b]) => `${c.left[a] ?? "?"} → ${c.right[b] ?? "?"}`).join("; ");
}
