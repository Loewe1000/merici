// Einstieg in die Leuchtturmfahrt: Türme aufstellen, das Boot fährt auf der Mittelsenkrechten und sammelt Flaschenpost.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0x07202f,
      sonne: { farbe: 0xd7e4ff, staerke: 1.35, ort: [-6, 14, 5] },
      licht: { oben: 0x9fb8ec, unten: 0x3f4a63, staerke: 0.72 },
      umgebung: 0.16,
      schatten: 11,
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
