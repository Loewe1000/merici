// Wohin fällt ein gezogenes Kärtchen? Gemeinsame Regel aller Zieh-Formate (Mathe, Physik, Informatik): Eine Ablagefläche reagiert, sobald
// das gezogene Element auf ihr liegt, nicht erst, wenn der Finger selbst darauf ist. Der Finger allein genügt weiterhin.
// Reine Rechnung ohne DOM (Tests: packages/kern/scripts/dropZiel.test.ts).

export interface Box { left: number; top: number; right: number; bottom: number }
export interface DropZone<K> {
  key: K;
  /** Fläche der Ablage */
  box: Box;
  /** nur für den Finger: größere Trefferfläche (Spielraum), sonst box */
  hit?: Box;
}

/** So viel muss überdeckt sein: Anteil an der kleineren der beiden Flächen (Kärtchen oder Ablage), damit auch ein kleines Formelkästchen unter einem breiten Kärtchen zählt */
export const MIN_ANTEIL = 0.3;
/** Liegt das Kärtchen zu mehr als der Hälfte auf einer anderen Fläche als der Finger, gilt, was man sieht */
const UEBERWIEGEND = 0.5;

const area = (b: Box) => Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top);
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const inside = (x: number, y: number, b: Box) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
const encloses = (outer: Box, inner: Box) => outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom;

/** Rechteck eines gezogenen Kärtchens aus Finger, Griffpunkt und Größe */
export const chipBox = (x: number, y: number, d: { ox: number; oy: number; w: number; h: number }): Box => ({ left: x - d.ox, top: y - d.oy, right: x - d.ox + d.w, bottom: y - d.oy + d.h });

/** Ablage, auf der das Kärtchen liegt: zuerst die kleinste unter seiner Mitte (ineinanderliegende Bereiche), sonst die am stärksten überdeckte */
function underChip<K>(zones: readonly DropZone<K>[], chip: Box, minShare: number): DropZone<K> | null {
  const chipArea = area(chip);
  if (chipArea < 1) return null;
  const mx = (chip.left + chip.right) / 2, my = (chip.top + chip.bottom) / 2;
  const hits = zones.filter((z) => { const a = area(z.box); return a > 0 && overlap(chip, z.box) / Math.min(chipArea, a) >= minShare; });
  const atCentre = hits.filter((z) => inside(mx, my, z.box)).sort((a, b) => area(a.box) - area(b.box))[0];
  if (atCentre) return atCentre;
  return [...hits].sort((a, b) => overlap(chip, b.box) - overlap(chip, a.box) || area(a.box) - area(b.box))[0] ?? null;
}

/**
 * Entscheidung, wenn der Finger-Treffer schon feststeht (`pointerKey`, z. B. aus elementsFromPoint):
 * Finger und Kärtchen auf derselben Fläche, oder nur eines von beiden trifft: klar. Treffen sie verschiedene Flächen, gewinnt das Kärtchen, wenn
 * es überwiegend dort liegt; bei ineinanderliegenden Bereichen zählt immer der innere.
 */
export function zielMitKaertchen<K>(pointerKey: K | null, zones: readonly DropZone<K>[], chip: Box | null, minShare = MIN_ANTEIL): K | null {
  const byChip = chip ? underChip(zones, chip, minShare) : null;
  if (!byChip) return pointerKey;
  if (pointerKey === null || byChip.key === pointerKey) return byChip.key;
  const atPointer = zones.find((z) => z.key === pointerKey);
  if (!atPointer) return byChip.key;
  if (encloses(byChip.box, atPointer.box)) return pointerKey;
  if (encloses(atPointer.box, byChip.box)) return byChip.key;
  return overlap(chip!, byChip.box) / area(chip!) >= UEBERWIEGEND ? byChip.key : pointerKey;
}

/** Ziel aus Finger und Kärtchen; null = über keiner Ablage. Unter dem Finger: zuerst die echten Flächen (bei ineinanderliegenden die kleinste), der Spielraum erst, wenn keine getroffen ist */
export function dropZiel<K>(zones: readonly DropZone<K>[], x: number, y: number, chip: Box | null, minShare = MIN_ANTEIL): K | null {
  const smallest = (pick: (z: DropZone<K>) => Box) => {
    let best: DropZone<K> | null = null;
    for (const z of zones) if (area(z.box) > 0 && inside(x, y, pick(z)) && (!best || area(z.box) < area(best.box))) best = z;
    return best;
  };
  const pointer = smallest((z) => z.box) ?? smallest((z) => z.hit ?? z.box);
  return zielMitKaertchen(pointer ? pointer.key : null, zones, chip, minShare);
}
