// Kleine Helfer für level.js, ohne DOM: Auch der Server liest die Level.

/** "a|b  c|d" → ["a|b", "c|d"], getrennt durch zwei Leerzeichen. Ein einzelnes darf im Term stehen (1 1/2) */
export const steine = (text) => text.trim().split(/\s\s+/);
/**
 * Werte und ihre Schreibweisen: "3/4: 6/8  0,75 | 1/2: 0,5  50%" → { "3/4": ["6/8", "0,75"], "1/2": ["0,5", "50%"] }.
 * Zwischen zwei Schreibweisen stehen zwei Leerzeichen, zwischen zwei Werten ein | oder eine neue Zeile.
 */
export const formen = (text) => Object.fromEntries(text.trim().split(/ \| |\s*\n\s*/).map((zeile) => {
  const [wert, terme] = zeile.split(": ");
  return [wert, steine(terme)];
}));
/**
 * Einige Werte mit ihren Schreibweisen aus formen = { Wert: [Terme] }. ohne: Zeichen, die noch nicht dran waren.
 * Bleiben dadurch weniger als drei Schreibweisen, kommt der fertige Term dazu. werte: durch Leerzeichen getrennt
 */
export const auswahl = (formen, werte, ohne = "") =>
  Object.fromEntries(werte.split(" ").map((v) => {
    const f = formen[v].filter((t) => ![...ohne].some((z) => t.includes(z)));
    return [v, f.length < Math.min(3, formen[v].length) ? [...f, v] : f];
  }));
/** alle Hälften einer Lage: start, ich, er, rest */
export const haelftenVon = (lage) => [lage.start, ...lage.ich, ...lage.er, ...lage.rest].flatMap((s) => (typeof s === "string" ? s.split("|") : s));
const listen = ({ saetze = [], formen }) => [...saetze.map((s) => s.formen), ...(formen ? [formen] : [])];
/** alle Terme, die in irgendeiner Partie des Levels auf den Steinen stehen können, jeder einmal */
export const aufSteinen = (level) =>
  [...new Set([...(level.lage ? haelftenVon(level.lage) : []), ...listen(level).flatMap((f) => Object.values(f).flat())])];
/** dazu die fertigen Werte aus den Listen: alles, was im Level zu sehen sein kann */
export const termeVon = (level) => [...new Set([...listen(level).flatMap(Object.keys), ...aufSteinen(level)])];
