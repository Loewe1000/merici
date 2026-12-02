// Zugspiele von Merici Mathe (zwei abwechselnd, gegen die App oder zu zweit an zwei Tablets). Angemeldet in index.ts.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { zaehlspiel } from "./zaehlspiel";
import { teilerjagd } from "./teilerjagd";
import { quadratspiel } from "./schraege-quadrate";

export const ZUGSPIELE_MATHE: SpielAnmeldung[] = [
  { block: "spiel-wer-sagt-20", zug: zaehlspiel }, // Kl. 5 · 2 Rechnen mit natürlichen Zahlen
  { block: "spiel-teilerjagd", zug: teilerjagd }, // Kl. 5 · 6 Teilbarkeit
  { block: "spiel-schraege-quadrate", zug: quadratspiel }, // Kl. 9 · 2 Satz des Pythagoras
];
