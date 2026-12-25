// Einstieg in „Fünf Netze“: Rahmen, Szene und Ablauf zusammenstecken.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  const s = baueSzene(r),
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
