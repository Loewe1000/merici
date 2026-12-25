// Einstieg in „Klecks und Falz“: Rahmen, Szene und Ablauf zusammenstecken.
import { baueRahmen } from "../../spielwerk/rahmen.js";
import css from "./spiel.css?inline";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

export async function starteSpiel(element, optionen) {
  const r = await baueRahmen(element, optionen, css);
  const frei = r.frei;
  // Am Handy quer sitzt die Kopfzeile über dem Bedienfeld, das Blatt bekommt die ganze Höhe
  r.frei = () => {
    const f = frei();
    return r.$("rechtsoben").getBoundingClientRect().left > r.$("pult").getBoundingClientRect().left && f.b < element.clientWidth
      ? { ...f, y: 0, h: element.clientHeight }
      : f;
  };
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
