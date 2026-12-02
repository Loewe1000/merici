// Gemeinsame Helfer für Generatoren (alle Jahrgänge): Mehrfachauswahl mit zufälliger Anzahl richtiger Karten,
// Quoten für „richtig/falsch“ in Fehler-Blöcken. Keine eigenen Inhalte, nur Zufall und Zusammenbau.
import type { Content, Rng } from "../types";

/** ganze Zufallszahl von min bis max (einschließlich) */
const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * Anzahl richtiger Karten für eine Mehrfachauswahl mit n Karten: zufällig von min (Standard 1) bis max (Standard n − 1,
 * damit mindestens eine falsche bleibt). So verrät die Anzahl nichts („es sind immer genau zwei“).
 */
export function correctCount(rng: Rng, n: number, min = 1, max = n - 1): number {
  return between(rng, Math.max(1, min), Math.max(Math.max(1, min), Math.min(n, max)));
}

/**
 * Mehrfachauswahl aus Kandidaten: `count` Karten, davon zufällig viele richtige (correctCount). Liefert null, wenn es
 * nicht genug richtige oder falsche Kandidaten gibt. Doppelte Texte werden vermieden.
 */
export function multiChoice(rng: Rng, correct: readonly string[], wrong: readonly string[], count: number, opts: { min?: number; max?: number } = {}): Extract<Content, { t: "choice" }> | null {
  const right = [...new Set(correct)], fake = [...new Set(wrong)].filter((item) => !right.includes(item));
  const k = correctCount(rng, count, opts.min, Math.min(opts.max ?? count - 1, right.length));
  if (k > right.length || count - k > fake.length) return null;
  const chosen = [...shuffled(rng, right).slice(0, k).map((text) => ({ text, ok: true })), ...shuffled(rng, fake).slice(0, count - k).map((text) => ({ text, ok: false }))];
  const options = shuffled(rng, chosen);
  return { t: "choice", options: options.map((item) => item.text), answer: options.flatMap((item, i) => (item.ok ? [i] : [])), multiple: true };
}

/**
 * Quote für Fehler-Blöcke („Ist die Rechnung richtig?“): true = richtig. share = Anteil richtiger Beispiele
 * (Standard 0,35); bei mehreren Beispielen mindestens ein richtiges und ein falsches.
 */
export function quota(rng: Rng, count: number, share = 0.35): boolean[] {
  if (count <= 1) return [rng() < share];
  const right = Math.min(count - 1, Math.max(1, Math.round(count * share + (rng() - 0.5))));
  return shuffled(rng, Array.from({ length: count }, (_, i) => i < right));
}
