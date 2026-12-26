// Aus einem Level wird ein Labor (regeln.js): feste Lagen mit mehreren Zahlensätzen, Zufallslagen aus geprüften Saatzahlen.
import { anfang, loese } from "./regeln.js";
import { wuerfle } from "./erzeuge.js";
import { SAATEN, SORTEN } from "./saaten.js";
import { wuerfel } from "../../spielwerk/zufall.js";

/** anlauf: Jeder nimmt den nächsten Zahlensatz. Sind alle durch, kommen sie gespiegelt wieder */
export function levellabor(L, anlauf = 0) {
  const [flaechen, platten, breiten, aus] = L.zahlen[anlauf % L.zahlen.length],
    um = Math.floor(anlauf / L.zahlen.length) % 2 ? gespiegelt : (x) => x;
  return um({
    gitter: L.raum.gitter,
    ort: L.raum.ort,
    robo: L.raum.robo,
    spalten: L.raum.spalten.map(([a, b], i) => ({ a, b, breite: breiten[i] })),
    aus: { ...L.raum.aus, breite: aus },
    platten: L.platten.map((k, i) => ({ k, seite: platten[i] })),
    geraete: (L.geraete ?? []).map(([k, art]) => ({ k, art })),
    schleime: L.schleime.map((k, i) => ({ k, a: flaechen[i] })),
  });
}
/** Links und rechts vertauscht: dieselbe Aufgabe, aber ein anderes Bild */
function gespiegelt(lab) {
  const um = ([s, r]) => [lab.gitter[0] - 1 - s, r];
  return { ...lab, ort: lab.ort.map(um), aus: { ...lab.aus, ort: um(lab.aus.ort) }, robo: um(lab.robo) };
}
export const PUFFER = 3;
/** Zufallslage: { lab, zuege } */
export function zufallslabor(saat) {
  const w = wuerfel(saat),
    sorte = w.wahl(Object.keys(SAATEN)),
    roh = wuerfle(wuerfel(w.wahl(SAATEN[sorte])), SORTEN[sorte]),
    lab = w.zahl() < 0.5 ? gespiegelt(roh) : roh;
  return { lab, zuege: loese(lab, anfang(lab)).length + PUFFER };
}
