// Einstieg in den Käsezoll: Hunde und Kraken ans Band stellen, 1000 Koffer durchlaufen lassen, nachbessern.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import { male } from "./portraet.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0xa9d3dc,
      sonne: { farbe: 0xffe2b4, staerke: 2.5, ort: [-9, 15, 11] },
      licht: { oben: 0xfff3dd, unten: 0x7f6f60, staerke: 0.85 },
      umgebung: 0.34,
      schatten: 15,
      oeffnung: 22,
    }),
    b = baueSzene(r, w),
    spiel = baueSpiel(r, b, w, male());
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      b.beende();
      w.beende();
      r.beende();
      if (import.meta.env.DEV) delete element.probe;
    },
  };
}
