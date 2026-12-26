// Kleine Helfer für level.js, ohne DOM: Auch der Server liest die Level.

/** "a|b  c|d" → ["a|b", "c|d"], getrennt durch zwei Leerzeichen. Ein einzelnes darf im Term stehen (1 1/2) */
export const steine = (text) => text.trim().split(/\s\s+/);
/**
 * Einige Werte mit ihren Schreibweisen aus formen = { Wert: [Terme] }. ohne: Zeichen, die noch nicht dran waren.
 * Bleiben weniger als drei Schreibweisen, kommt der fertige Term dazu.
 */
export const auswahl = (formen, werte, ohne = "") =>
  Object.fromEntries(werte.map((v) => {
    const f = formen[v].filter((t) => ![...ohne].some((z) => t.includes(z)));
    return [v, f.length < 3 ? [...f, v] : f];
  }));
/** alle Terme, die in einem Level vorkommen können, jeder einmal */
export const termeVon = ({ lage, saetze = [], formen }) => [...new Set([
  ...(lage ? [lage.start, ...lage.ich, ...lage.er, ...lage.rest].flatMap((s) => (typeof s === "string" ? s.split("|") : s)) : []),
  ...[...saetze.map((s) => s.formen), ...(formen ? [formen] : [])].flatMap((f) => Object.entries(f).flatMap(([v, t]) => [v, ...t])),
])];
