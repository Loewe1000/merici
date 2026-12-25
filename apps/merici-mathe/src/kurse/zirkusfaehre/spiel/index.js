// Einstieg in die Zirkusfähre: zwei Kisten warten am Steg, der Unterschied der Seiten muss klein bleiben.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSzene } from "./szene.js";
import { baueSpiel } from "./spiel.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0xf6dfc6,
      nebel: { farbe: 0xf4e0cb, von: 27, bis: 74 },
      sonne: { farbe: 0xffe6c0, staerke: 2.2, ort: [-9, 14, 11] },
      licht: { oben: 0xfff1e0, unten: 0x7f9a94, staerke: 0.95 },
      schatten: 15,
      oeffnung: 24,
    }),
    spiel = baueSpiel(r, baueSzene(r, w), w);
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      w.beende();
      r.beende();
      if (import.meta.env.DEV) delete element.probe;
    },
  };
}
