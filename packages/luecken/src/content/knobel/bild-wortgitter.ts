// Buchstabensalat: Buchstabenkarten in einem Gitter. Gezählt wird, auf wie vielen Wegen man ein Wort lesen kann, wenn es von Feld zu Feld nach oben, unten,
// links oder rechts geht. Lauter verschiedene Buchstaben, deshalb kommt auf einem Weg kein Feld doppelt vor.
import { knobelKartenBild } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { KartenBrett, Teil } from "./typen";

declare module "./typen" {
  interface KartenBilder {
    /** Schlange über dem Gitter: läuft nach „Prüfen“ alle Wege ab. feld = dieses Feld rahmt Tipp 3 ein; schritt = Abstand der Felder */
    wortgitter: { worte: string[]; spalten: number; schritt: number; feld: number };
  }
}
const nachbarn = (i: number, spalten: number, felder: number): number[] => [i - spalten, i + spalten, ...(i % spalten ? [i - 1] : []), ...(i % spalten < spalten - 1 ? [i + 1] : [])].filter((k) => k >= 0 && k < felder);
/** alle Wege als Listen von Feldern (zeilenweise gezählt) */
export function lesewege(felder: readonly (string | null)[], spalten: number, wort: string): number[][] {
  let wege = felder.flatMap((b, i) => (b === wort[0] ? [[i]] : []));
  for (const b of wort.slice(1)) wege = wege.flatMap((w) => nachbarn(w[w.length - 1], spalten, felder.length).filter((k) => felder[k] === b).map((k) => [...w, k]));
  return wege;
}
const felderVon = (v: Versuch): (string | null)[] => Array.from({ length: v.plaetze }, (_, i) => v.text(i));
export const wegeIm = (v: Versuch, wort: string, spalten: number): number[][] => lesewege(felderVon(v), spalten, wort);
const auf = (n: number) => (n === 0 ? "auf keinem Weg" : n === 1 ? "auf 1 Weg" : `auf ${n} Wegen`);

knobelKartenBild("wortgitter", (b) => `Gitter mit ${b.spalten} Spalten. ${b.worte.length > 1 ? `Wörter: ${b.worte.join(" und ")}` : `Wort: ${b.worte[0]}`}. Von Feld zu Feld geht es nach oben, unten, links oder rechts.`);
/** Zahl der Wege. Daten: wort, spalten */
knobelMessung("wortgitter.wege", (v, d) => (felderVon(v).includes(null) ? null : wegeIm(v, String(d.wort), Number(d.spalten)).length));
/** Genau so viele Wege. Daten: worte, ziele, spalten */
knobelRegel("wortgitter.genau", (v, d) => {
  const worte = d.worte as string[], ziele = d.ziele as number[], ist = worte.map((w) => wegeIm(v, w, Number(d.spalten)).length);
  if (ist.every((n, i) => n === ziele[i])) return null;
  return worte.length === 1 ? `Man kann ${worte[0]} ${auf(ist[0])} lesen, gesucht sind\u00a0${ziele[0]}.` : worte.map((w, i) => `${w} geht ${auf(ist[i])}, gesucht sind\u00a0${ziele[i]}.`).join(" ");
});
/** So viele Wege wie möglich (mit weiter: true). Daten: wort, spalten, ziel */
knobelRegel("wortgitter.meiste", (v, d) => { const n = wegeIm(v, String(d.wort), Number(d.spalten)).length; return n >= Number(d.ziel) ? null : `Man kann ${String(d.wort)} ${auf(n)} lesen. Es geht noch mehr.`; });

/** Gitter aus Plätzen; fest = je Feld ein Buchstabe oder „.“, karten = Buchstaben, die noch zu legen sind */
export function gitterBrett({ spalten, fest, karten, worte, feld }: { spalten: number; fest: string; karten: readonly string[]; worte: string[]; feld: number }): KartenBrett {
  const felder = [...fest], zeilen = felder.length / spalten, schritt = 1.08, breite = 6.6, links = (breite - spalten * schritt) / 2, alle = [...felder.filter((b) => b !== "."), ...karten];
  let k = 0;
  const plaetze = felder.map((b, i): Teil => ({ k: "platz", x: links + (i % spalten) * schritt + 0.04, y: Math.floor(i / spalten) * schritt + 0.04, name: `Reihe ${Math.floor(i / spalten) + 1}, Feld ${(i % spalten) + 1}`, ...(b === "." ? {} : { fest: k++ }) }));
  return { art: "karten", breite, hoehe: zeilen * schritt + 0.62, karten: alle.map((text) => ({ text })), fehlt: "Alle Karten sollen im Gitter liegen.", teile: [...plaetze, { k: "bild", x: links, y: 0, b: spalten * schritt, h: zeilen * schritt + 0.62, bild: { art: "wortgitter", worte, spalten, schritt, feld } }] };
}
