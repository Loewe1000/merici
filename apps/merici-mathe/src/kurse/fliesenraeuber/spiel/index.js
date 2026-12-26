// Einstieg in „Fliesenräuber“: Rechtecke aus dem Palastboden nehmen, bis eine Sorte Fliesen fehlt (Terme, Klasse 8)
import css from "./spiel.css?inline";
import { baueRahmen } from "../../spielwerk/rahmen.js";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  r.$("schilder").insertAdjacentHTML("afterend", '<div id="term" class="mathe" aria-live="polite"></div>'); // die Szene lässt Platz dafür
  const s = baueSzene(r),
    spiel = baueSpiel(r, s);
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
