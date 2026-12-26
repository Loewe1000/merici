// Einstieg in den Monsterlift: Ladung wählen, Tiefe messen, aus zwei Gleichungen die Gewichte finden und damit Gold holen.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  r.$("blatt").classList.add("seite");
  const w = baueWelt(r, {
      himmel: 0x241d1a,
      umgebung: 0.42,
      oeffnung: 13,
      schatten: 17,
      sonne: { farbe: 0xffe6c0, staerke: 2.1, ort: [-7, 13, 17] },
      licht: { oben: 0xfff0d8, unten: 0x6e7f80, staerke: 1.05 },
    }),
    szene = baueSzene(r, w),
    spiel = baueSpiel(r, szene);
  if (import.meta.env.DEV) element.probe = spiel.probe;
  return {
    starte: spiel.starte,
    beende() {
      spiel.beende();
      szene.beende();
      w.beende();
      r.beende();
      if (import.meta.env.DEV) delete element.probe;
    },
  };
}
