// Einstieg in „Riese, Zwerg, Riese“: Zauberbögen vor die Hindernisse setzen, dann läuft der Wichtel los.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSzene } from "./szene.js";
import { baueSpiel } from "./spiel.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0xfbe3cf,
      nebel: { farbe: 0xfbe3cf, von: 1.25, bis: 3.6, relativ: true },
      sonne: { farbe: 0xffe2b8, staerke: 2.5, ort: [-9, 12, 9] },
      licht: { oben: 0xfff0e2, unten: 0x8c9a62, staerke: 0.95 },
      schatten: 13,
      oeffnung: 26,
    }),
    spiel = baueSpiel(r, baueSzene(r, w), w, optionen);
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
