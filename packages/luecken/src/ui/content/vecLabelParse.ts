// Pfeil-Beschriftung in Figuren: „$\vec{a}$“, „$\vec{v}_{1}$“, „$\overrightarrow{AB}$“ (aus der ¤…¤-Markierung, siehe vecmark.ts)
export interface VecLabel { base: string; sub: string }
const RE = /^\$\\(?:vec|overrightarrow)\{([A-Za-z]{1,2})\}(?:_\{?(\d)\}?)?\$$/;
export function parseVecLabel(text: string): VecLabel | null {
  const m = RE.exec(text);
  return m ? { base: m[1], sub: m[2] ?? "" } : null;
}
/** Anzahl Zeichen, die das Label im Bild einnimmt (für Platzbedarf/Kollisionsprüfung) */
export const labelChars = (text: string): number => { const v = parseVecLabel(text); return v ? v.base.length + v.sub.length * 0.6 : text.length; };
