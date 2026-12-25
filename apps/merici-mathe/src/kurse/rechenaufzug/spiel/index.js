// Einstieg in den Rechenaufzug: Der Aufzug fährt so, wie der gelegte Term gerechnet wird.
import css from "./spiel.css?inline";
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

/** Baut das Spiel in `element` (das braucht eine Größe): { starte(level, ort), beende() }. Optionen siehe index.d.ts */
export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    s = baueSzene(r),
    spiel = baueSpiel(r, s);
  if (import.meta.env.DEV) element.probe = spiel.probe; // für Prüfungen im Browser
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      s.beende();
      r.beende();
    },
  };
}
