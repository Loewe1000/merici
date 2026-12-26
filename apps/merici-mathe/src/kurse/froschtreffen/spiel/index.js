// Einstieg in das Kängurutreffen: Sprungweite und Start einstellen, damit Rot die anderen auf einem Feld trifft.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueWelt } from "../../spielwerk/welt.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css),
    w = baueWelt(r, {
      himmel: 0xfdeccb,
      umgebung: 0.3,
      oeffnung: 16,
      schatten: 24,
      sonne: { ort: [-9, 20, 13] },
    }),
    spiel = baueSpiel(r, w, baueSzene(r, w));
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
