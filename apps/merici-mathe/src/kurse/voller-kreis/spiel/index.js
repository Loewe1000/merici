// Einstieg in „Voller Kreis“ (Form: spielwerk/typen.d.ts).
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  r.$("feld").innerHTML = '<div id="auslage"></div>'; // steht vor der Szene da, denn die richtet sich nach dem Bedienfeld
  const szene = baueSzene(r),
    spiel = baueSpiel(r, szene);
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      szene.w.beende();
      r.beende();
    },
  };
}
