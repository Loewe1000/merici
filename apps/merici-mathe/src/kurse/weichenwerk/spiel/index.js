// Einstieg in „Weichenwerk“: Rahmen und Bühne aus dem Spielwerk, Regeln, Szene und Ablauf von hier.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  r.$("blatt").classList.add("seite");
  const szene = baueSzene(r),
    spiel = baueSpiel(r, szene);
  if (import.meta.env.DEV) element.probe = spiel.probe; // für Prüfungen im Browser
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      szene.beende();
      r.beende();
      if (import.meta.env.DEV) delete element.probe;
    },
  };
}
