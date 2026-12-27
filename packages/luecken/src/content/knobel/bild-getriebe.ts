// Bild „getriebe“ in einer Kartenanordnung: Zahnräder von der Kurbel bis zur Fahne. Jede Karte ist ein Rad mit so vielen Zähnen.
// 3 Plätze = drei Räder hintereinander; 4 bzw. 6 Plätze = die Räder dazwischen teilen sich zu zweit eine Achse.
import { knobelKartenBild } from "./arten";
import { bruch, bruchText, gleich, mal, type Bruch } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Karte, KartenBrett, Teil } from "./typen";

export interface Getriebe { /** Zähne aller Karten: danach richtet sich der Maßstab */ zaehne: number[] }
declare module "./typen" {
  interface KartenBilder { getriebe: Getriebe }
  interface KartenFormen { zahnrad: true }
}

/** Plätze je Achse, von der Kurbel zur Fahne */
export const achsenVon = (plaetze: number): number[][] => (plaetze === 3 ? [[0], [1], [2]] : [[0], ...Array.from({ length: plaetze / 2 - 1 }, (_, i) => [2 * i + 1, 2 * i + 2]), [plaetze - 1]]);
/** so oft dreht sich das letzte Rad bei einer Kurbeldrehung; null = ein Rad fehlt */
export function drehungen(zaehne: readonly (number | null)[]): Bruch | null {
  if (zaehne.some((z) => !z)) return null;
  const z = zaehne as number[];
  if (z.length === 3) return bruch(z[0], z[2]);
  let n = bruch(1);
  for (let i = 0; i < z.length; i += 2) n = mal(n, bruch(z[i], z[i + 1]));
  return n;
}
const zaehneVon = (v: Versuch) => Array.from({ length: v.plaetze }, (_, i) => v.wert(i));

knobelKartenBild("getriebe", (_, brett) => (brett.teile.filter((t) => t.k === "platz").length === 3
  ? "Rad 1 mit der Kurbel treibt Rad 2, Rad 2 treibt Rad 3 mit der Fahne."
  : `${achsenVon(brett.teile.filter((t) => t.k === "platz").length).slice(1, -1).map(([a, b]) => `Rad ${a + 1} und Rad ${b + 1} sitzen auf derselben Achse`).join(", ")}. Rad 1 mit der Kurbel treibt Rad 2, das letzte Rad dreht die Fahne.`));
/** Die Fahne dreht sich ziel-mal. Daten: ziel */
knobelRegel("getriebe.fahne", (v, d) => {
  const ist = drehungen(zaehneVon(v));
  return ist && gleich(ist, bruch(Number(d.ziel))) ? null : `Die Fahne dreht sich ${ist ? bruchText(ist, true) : "?"}-mal, gesucht ist ${Number(d.ziel)}-mal.`;
});

export const radKarte = (zaehne: number): Karte => ({ text: String(zaehne), wert: zaehne, form: "zahnrad" });
const BREITE = 7.75, OBEN = 3.55;
/** linker Rand jedes Platzes und Abstand zwischen den Achsen, in Einheiten */
export function platzOrte(plaetze: number): { x: number[]; luft: number } {
  const achsen = achsenVon(plaetze), breit = plaetze + (achsen.length === 3 && plaetze === 3 ? 0 : (achsen.length - 2) * 0.1), luft = Math.min(0.95, (BREITE - 0.3 - breit) / (achsen.length - 1)), orte: number[] = [];
  let x = (BREITE - breit - luft * (achsen.length - 1)) / 2;
  for (const nr of achsen) { nr.forEach((p, i) => { orte[p] = x + i * 1.1; }); x += (nr.length > 1 ? 2.1 : 1) + luft; }
  return { x: orte, luft };
}
/** Räder oben, darunter je Rad ein Platz; Plätze derselben Achse liegen in einem Kasten */
export function getriebeBrett(karten: readonly number[], plaetze: number): KartenBrett {
  const breite = BREITE, oben = OBEN, { x: orte, luft } = platzOrte(plaetze);
  const teile: Teil[] = [{ k: "bild", x: 0, y: 0, b: breite, h: oben, bild: { art: "getriebe", zaehne: [...karten] } }];
  achsenVon(plaetze).forEach((nr, a) => {
    const x = orte[nr[0]];
    if (a) teile.push({ k: "linie", von: [x - luft, oben + 0.67], bis: [x, oben + 0.67] });
    if (nr.length > 1) teile.push({ k: "flaeche", x: x - 0.09, y: oben + 0.08, b: 2.28, h: 1.18, stil: "kasten" });
    for (const p of nr) teile.push({ k: "platz", x: orte[p], y: oben + 0.17, name: `${p + 1}${p === 0 ? ", Kurbel" : p === plaetze - 1 ? ", Fahne" : ""}` });
  });
  return { art: "karten", breite, hoehe: oben + 1.3, karten: karten.map(radKarte), teile, fehlt: "Ein Platz ist noch frei." };
}
