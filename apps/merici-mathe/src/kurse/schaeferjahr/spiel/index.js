// Einstieg ins Schäferjahr
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

/** Baut das Spiel in `element` (das braucht eine Größe): { starte(level, ort), beende() } */
export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    szene = baueSzene(r),
    spiel = baueSpiel(r, szene);
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.halt();
      szene.beende();
      r.beende();
    },
  };
}
