// Verbindung zwischen Bühne und Panel (React): Die Bühne legt über jeden Platz und den Schalter eine unsichtbare Taste, das Panel entscheidet,
// was beim Antippen passiert. Es gibt immer nur eine Bühne, die zuletzt gebaute gilt.
import type { PlatzNr } from "./physik";

export type Ziel = PlatzNr | "schalter";
export const ZIELE: readonly Ziel[] = ["schalter", 1, 2, 3, 4];
export const bruecke: {
  /** Tasten der Bühne beschriften und freigeben; offen: an diesem Platz ist die Auswahl gerade offen */
  tasten: ((frei: (ziel: Ziel) => boolean, name: (ziel: Ziel) => string, offen: Ziel | null) => void) | null;
  /** Antippen einer Taste; das Element ist der Anker für die Auswahl */
  onTippen: ((ziel: Ziel, anker: Element) => void) | null;
} = { tasten: null, onTippen: null };
