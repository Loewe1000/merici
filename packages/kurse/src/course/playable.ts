// Welche Kurs-Welten die Oberfläche spielen kann: der Garten (`undefined`, inkl. „Im Dunkeln“) und alle Anwenden- und
// Vertiefen-Welten. Kodier- und Werkstatt-Level gibt es nicht als Kurs (sie laufen als Übungen der Codierwerkstatt).
export const PLAYABLE_UNIVERSES: ReadonlySet<string | undefined> = new Set<string | undefined>([
  undefined,
  "rakete",
  "turtle",
  "pixel",
  "musik",
  "lager",
  "archiv",
  "automat",
  "haus",
  "netz",
  "ki",
  "kueche",
  "kitz",
  "treibgut",
]);
export const isPlayable = (task: { universe?: string }): boolean => PLAYABLE_UNIVERSES.has(task.universe);
