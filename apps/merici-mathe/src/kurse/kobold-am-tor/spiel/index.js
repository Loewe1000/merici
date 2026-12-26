// Einstieg in „Kobold am Tor“: Kind und Kobold ziehen denselben Steinling über rechnende Platten (Brüche mal und geteilt, Klasse 6)
import css from "./spiel.css?inline";
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    s = baueSzene(r),
    spiel = baueSpiel(r, s, optionen);
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      s.beende();
      r.beende();
      if (import.meta.env.DEV) delete element.probe;
    },
  };
}
