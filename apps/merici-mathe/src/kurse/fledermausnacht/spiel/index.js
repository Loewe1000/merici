// Einstieg in die Fledermausnacht: Frieda sammelt Falter und muss mit ihrer Kraft zurück zur Höhle kommen.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSzene } from "./szene.js";
import { baueSpiel } from "./spiel.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0x101a44,
      sonne: { farbe: 0xc6d3ff, staerke: 2, ort: [-7, 14, 8] },
      licht: { oben: 0x8fa0ee, unten: 0x4a3f6a, staerke: 1.25 },
      umgebung: 0.22,
      schatten: 13,
      oeffnung: 22,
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
