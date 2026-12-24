// Verbindung zwischen Bühne (three.js) und Bauleiste (React): Die Bühne sagt, welcher Platz unter dem Finger liegt, die Leiste entscheidet, was
// dort passiert. Es gibt immer nur eine Bühne, die zuletzt gebaute gilt.
import type { PlatzNr } from "./physik";

export type Ziel = PlatzNr | "schalter";
export const bruecke: {
  /** Ziel unter dem Punkt (Bildschirmkoordinaten), null: daneben */
  treffer: ((x: number, y: number) => Ziel | null) | null;
  /** Platz hervorheben (Finger darüber); „alle“: freie Plätze anbieten */
  hebe: ((ziel: Ziel | null, alle: boolean) => void) | null;
  /** Antippen eines Ziels auf der Bühne */
  onTippen: ((ziel: Ziel) => void) | null;
} = { treffer: null, hebe: null, onTippen: null };
