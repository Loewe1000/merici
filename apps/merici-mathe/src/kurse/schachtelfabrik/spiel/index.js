// Einstieg in die Schachtelfabrik (Form: spielwerk/typen.d.ts)
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    spiel = baueSpiel(r, baueSzene(r));
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      r.beende();
      delete element.probe;
    },
  };
}
