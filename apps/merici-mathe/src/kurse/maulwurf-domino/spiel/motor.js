// Einstieg für alle Domino-Spiele: Der Motor (Regeln, Maulwurf, Höhle, Bedienung) ist gleich, das Thema bringt die Terme mit.
import css from "./spiel.css?inline";
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

/** thema: siehe wurzeln.js. Alles andere wie starteSpiel in spielwerk/typen.d.ts */
export async function starteDomino(thema, element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  const s = baueSzene(r, thema.tracht),
    spiel = baueSpiel(r, s, thema, optionen);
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
