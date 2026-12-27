// knobel-parabel-schnitt: Die Spinne. Ein geschlossener Faden über Punkte der Parabel y = x², durch jeden Tautropfen läuft genau ein Stück.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type FadenBrett, schnitthoehe, stueckeVon } from "@schule/luecken/src/content/knobel/art-faden";
import type { Level, Rng } from "../../types";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { coin, type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** Höhen der Tropfen. Stufe 1: davor der feste Punkt als x + 6 (es gibt ihn auch gespiegelt). Stufe 3: Tropfen auf x = 1 oder gespiegelt auf x = −1. */
const RAETSEL: Record<Level, string> = {
  1: `
    2 2 4 6 12, a 2 4 8 16, b 2 5 8 20, 2 2 4 8 16, 1 6 8 15 20, 9 3 5 12 20, 3 3 5 15 25, 4 2 4 8 16, 8 2 4 8 16, 3 2 4 6 12, 3 3 5 9 15, 3 4 6 8 12, 3 4 6 10 15,
    8 4 6 8 12, b 4 8 10 20, 7 3 5 12 20, 5 2 5 10 25, 1 6 10 15 25, a 3 5 12 20, a 8 10 12 15, a 8 10 20 25, 8 4 6 10 15, b 8 10 20 25, 9 9 12 15 20, b 1 3 5 15,
    5 2 4 6 12, 1 3 5 15 25, 8 6 8 12 16, 3 9 12 15 20, a 4 8 10 20`,
  2: `
    8 12 20 30, 4 6 24 36, 8 10 16 20, 2 4 6 12, 1 3 5 15, 10 12 25 30, 4 6 8 12, 6 10 18 30, 6 10 15 25, 2 6 8 24, 12 15 20 25, 20 24 30 36, 6 9 12 18, 10 12 15 18,
    6 12 15 30, 4 6 16 24, 3 6 15 30, 4 8 12 24, 9 12 15 20, 4 10 12 30, 3 6 9 18, 2 5 10 25, 4 6 10 15, 8 12 24 36, 4 6 12 18, 3 5 18 30, 10 12 20 24, 1 4 6 24,
    15 18 20 24, 16 20 24 30, 8 12 16 24, 2 4 10 20, 8 10 24 30, 2 4 12 24, 12 15 24 30, 9 15 18 30, 15 18 30 36, 2 5 8 20, 6 12 18 36, 3 5 12 20, 1 3 6 18, 3 6 18 36,
    8 10 12 15, 3 6 12 24, 12 18 20 30, 6 8 15 20, 2 6 12 36, 9 12 18 24, 4 6 20 30, 12 16 18 24, 15 18 25 30, 4 8 10 20, 12 18 24 36, 2 6 10 30, 10 12 30 36, 2 4 8 16,
    2 5 12 30, 3 5 9 15, 6 10 12 20, 6 8 12 16`,
  3: `
    4 6 10 19 21 25, 3 5 7 11 21 25, 3 5 9 13 19 25, 4 7 10 13 17 25, 2 4 6 9 11 13, 2 4 7 11 13 16, 2 5 7 11 13 21, 3 5 7 10 19 25, 2 4 7 13 17 25, 3 5 7 9 17 25,
    3 5 7 9 11 16, 2 4 6 19 21 25, 7 9 11 13 19 21, 5 7 10 13 17 19, 2 5 7 9 13 17, 5 7 9 17 19 25, 7 10 13 16 21 25, 5 7 11 19 21 25, 2 4 6 11 13 19, 4 6 9 11 13 17,
    2 5 7 13 17 19, 3 5 7 11 16 19, 5 7 13 16 21 25, 3 5 7 9 13 19, 2 4 6 13 17 21, 5 7 9 11 21 25, 3 7 9 13 17 19, 4 6 10 13 17 21, 5 7 11 13 17 21, 2 4 6 10 13 21,
    2 4 7 10 13 25, 5 9 13 16 19 21, 3 7 9 11 13 21, 2 5 7 16 19 21, 9 11 13 19 21 25, 5 9 11 16 19 25, 7 9 11 13 16 25, 3 6 9 16 19 25, 3 6 9 11 13 25, 4 7 10 16 21 25`,
};

/** alle Rundfolgen, jede nur einmal (kleinster Knoten vorn, dann der kleinere Nachbar) */
const loesungen = merke((json: string): number[][] => {
  const b = JSON.parse(json) as FadenBrett, out: number[][] = [];
  const weiter = (k: number[], rest: number[]) => {
    if (k.length === b.punkte) { const h = schnitthoehe(b.linie, [k.at(-1)!, k[0]]); if (rest.length === 1 && rest[0] === h && k[1] < k.at(-1)! && (b.fest ?? []).every((f) => k.includes(f))) out.push(k); return; }
    for (let x = k[0] + 1; x <= b.bis; x++) { if (k.includes(x)) continue; const h = schnitthoehe(b.linie, [k.at(-1)!, x]); if (h !== null && rest.includes(h)) weiter([...k, x], rest.filter((q) => q !== h)); }
  };
  for (let x = b.von; x < b.linie; x++) weiter([x], b.tropfen);
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const zahlen = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" "), um = coin(rng) ? -1 : 1, linie = level === 3 ? um : 0, tropfen = (level === 1 ? zahlen.slice(1) : zahlen).map(Number), weit = level === 2 ? 6 : 5;
  const fest = level === 1 ? [um * (parseInt(zahlen[0], 36) - 6)] : undefined;
  const brett: FadenBrett = { art: "faden", von: -weit, bis: weit, punkte: level === 3 ? 6 : 4, linie, tropfen, ...(fest ? { fest } : {}), ...(level === 1 ? { glanz: true } : {}) };
  const alle = loesungen(JSON.stringify(brett)), eigen = alle[0], l = `x = ${fmt(linie)}`, stuecke = stueckeVon(brett, eigen).map(([a, b]) => ({ a: Math.min(a, b), b: Math.max(a, b), h: schnitthoehe(linie, [a, b])! })).sort((p, q) => p.h - q.h);
  // Beispiel für Tipp 2: ein Faden, dessen Höhe unter den Tropfen nicht vorkommt
  const beispiel = [[2, 3], [2, 5], [3, 4], [1, 5], [3, 3], [1, 3]].find(([a, b]) => !tropfen.includes(a * b) && !eigen.includes(-a))! ?? [2, 3];
  const nachbarn = (k: number[], x: number) => { const i = k.indexOf(x), n = k.length; return [k[(i + n - 1) % n], k[(i + 1) % n]].sort((a, b) => a - b); };
  const mehr = (k: number[]) => k.filter((x) => !fest?.includes(x)).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  const drei = tippDrei(alle, eigen, (knoten) => ({ art: "faden", knoten }),
    (k) => (level === 1 ? `Ein weiterer Punkt liegt bei x = ${fmt(mehr(k))}.` : level === 2 ? `Ein Faden läuft von x = ${fmt(k[0])} nach x = ${fmt(k.at(-1)!)}.` : `Von x = ${fmt(k[0])} laufen die Fäden nach ${nachbarn(k, k[0]).map((x) => `x = ${fmt(x)}`).join(" und nach ")}.`),
    (k) => (level === 1 ? `Bei einer Lösung liegt auch ein Punkt bei x = ${fmt(mehr(k))}.` : level === 2 ? `Bei einer Lösung läuft ein Faden von x = ${fmt(k[0])} nach x = ${fmt(k.at(-1)!)}.` : `Bei einer Lösung laufen von x = ${fmt(k[0])} die Fäden nach ${nachbarn(k, k[0]).map((x) => `x = ${fmt(x)}`).join(" und nach ")}.`));
  return knobelAufgabe({
    regelzeile: "Die Parabel hat die Gleichung y = x².",
    frage: level === 1 ? "Spanne einen geschlossenen Faden über vier Punkte der Parabel. Durch jeden Tropfen soll ein Stück laufen. Ein Punkt sitzt schon fest."
      : `Spanne einen geschlossenen Faden über ${level === 2 ? "vier" : "sechs"} Punkte der Parabel. Durch jeden Tropfen soll ein Stück laufen.`,
    brett, regeln: [{ r: "faden.tropfen" }], loesung: { art: "faden", knoten: fest ? [...eigen.slice(eigen.indexOf(fest[0])), ...eigen.slice(0, eigen.indexOf(fest[0]))] : eigen }, formeln: true, ablauf: { dauer: 3 },
    tipps: [
      level === 3 ? `Alle Tropfen hängen auf der Linie ${l}. Wie weit sind die Punkte links und rechts von dieser Linie entfernt?` : "Wo trifft ein Fadenstück die y-Achse? Vergleiche die Höhe mit den x-Werten der beiden Punkte.",
      level === 3 ? `Zieh von der Höhe eines Tropfens 1 ab. Du bekommst das Produkt der zwei Abstände zur Linie ${l}.` : `Der Faden von x = ${fmt(-beispiel[0])} nach x = ${beispiel[1]} trifft die y-Achse bei ${beispiel[0] * beispiel[1]}. Was haben die drei Zahlen miteinander zu tun?`,
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      level === 3 ? { titel: "Höhe auf der Linie", text: `Liegen zwei Punkte links und rechts der Linie ${l} in den Abständen a und b, dann ist der Faden dort a · b + 1 hoch.` }
        : { titel: "Höhe auf der y-Achse", text: "Der Faden von x = −a nach x = b trifft die y-Achse in der Höhe a · b. Zerlege jede Höhe in zwei Faktoren." },
      { titel: "Jeder Punkt zählt doppelt", text: "Jeder Punkt gehört zu zwei Fadenstücken. Sein Abstand steckt also in zwei Tropfen." },
      { titel: "So passt es", text: `Der Faden läuft von ${fmt(eigen[0])} über ${reihe(eigen.slice(1).map(fmt))} zurück nach ${fmt(eigen[0])}.`, rechnung: stuecke.map(({ a, b, h }) => `${linie - a} · ${b - linie}${linie ? " + 1" : ""} = ${h}`) },
    ],
    ueberraschung: [
      "Die Parabel kann malnehmen. Der Faden von x = −a nach x = b trifft die y-Achse genau bei $a {}\\cdot b$.",
      "Mit einem Lineal an der Parabel kannst du malnehmen. Von x = −7 nach x = 8 trifft es die y-Achse bei 56.",
      `Die Parabel kann auch neben der y-Achse malnehmen, hier mit den Abständen zur Linie ${l}.`,
    ][level - 1],
  });
}

export const spinne = raetselBlock("knobel-parabel-schnitt", erzeuge);
