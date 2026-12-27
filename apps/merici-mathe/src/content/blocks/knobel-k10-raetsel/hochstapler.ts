// knobel-pot-turm: Hochstapler. Zahlenkarten zu Potenztürmen stapeln, die alle gleich viel wert sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { hochText, type PotenzturmBrett, turmwert, wertText } from "@schule/luecken/src/content/knobel/art-potenzturm";
import { bruch, bruchText } from "@schule/luecken/src/content/knobel/bruch";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { teilTipp } from "./teil-tipp";

/** nur die Karten; Lösungen, Tipps und Weg rechnet der Generator aus */
const ZWEI = `2.3.5.6.8.9 2.3.5.8.9.27 2.3.4.5.6.27 2.4.6.9.16.27 2.3.5.6.8.27 2.5.8.9.16.27 2.3.6.9.16.27 2.3.4.5.9.16 2.5.6.8.9.27 2.4.6.8.9.27 2.4.8.9.16.27 2.4.6.8.16.27 2.3.4.6.9.16 2.3.4.5.6.9 3.5.8.9.16.27
  2.4.5.6.8.16 2.3.4.8.16.27 2.3.4.9.16.27 3.4.5.6.8.16 3.6.8.9.16.27 2.3.6.8.16.27 2.3.5.6.9.27 2.3.6.8.9.16 4.5.6.8.9.27 3.4.5.6.8.9 2.3.5.8.9.16 2.3.4.5.8.27 3.4.6.9.16.27 3.4.5.8.9.27 2.3.4.6.16.27
  2.3.4.5.6.8 3.4.6.8.16.27 4.5.6.9.16.27 2.4.5.6.8.9 3.4.5.8.16.27 4.5.6.8.9.16 3.4.5.6.9.16 2.4.5.8.9.16 2.4.5.8.9.27 2.3.4.5.9.27 2.4.5.8.16.27 3.5.6.8.9.16 2.6.8.9.16.27 2.4.6.8.9.16 2.3.4.5.8.16
  3.4.5.8.9.16 2.3.4.6.8.27 3.4.8.9.16.27 3.4.6.8.9.27 2.3.4.5.6.16 2.4.5.6.9.27 3.4.5.6.16.27 2.3.5.6.16.27 4.6.8.9.16.27 3.4.5.6.9.27 2.3.5.9.16.27`;
const DREI = `3.4.6.8.9.12.16.64 2.3.4.6.8.16.32.64 3.4.5.6.8.9.27.64 2.3.4.6.9.12.16.32 2.3.4.5.6.10.16.64 2.3.4.8.16.32.64.81 3.6.8.9.12.27.64.81 3.6.8.9.12.16.64.81 2.3.4.5.6.9.27.81 5.6.8.9.10.32.64.81
  4.5.6.8.10.25.32.64 2.3.4.8.9.16.25.81 5.6.8.9.12.25.27.81 2.3.4.6.9.16.27.81 2.3.4.8.12.16.25.32 2.3.4.8.16.27.64.81 2.3.4.5.8.12.16.25 3.4.6.8.9.12.27.32 2.6.8.9.12.16.25.64 3.4.6.8.9.12.25.27
  2.3.4.6.9.10.12.16 2.3.4.8.9.12.64.81 3.4.6.8.9.12.16.81 3.4.6.8.9.16.64.81 2.3.6.8.9.12.27.81 4.5.6.8.10.27.32.64 2.3.4.8.12.16.25.81 6.8.9.10.12.16.25.64 2.3.4.6.10.16.27.64 3.4.5.6.9.27.32.81
  3.4.6.8.9.32.64.81 6.8.9.10.12.25.27.81 2.3.4.6.8.9.64.81 3.4.6.9.16.27.64.81 2.3.4.6.8.12.16.27 2.3.4.6.16.32.64.81 2.3.4.8.9.16.32.64 3.4.5.6.9.27.64.81 3.4.6.8.9.16.27.81 6.8.9.12.16.27.64.81
  2.3.4.6.9.12.16.64 2.3.4.6.9.12.16.25 3.4.6.8.9.16.25.64 3.4.5.6.9.12.16.27 2.3.4.6.8.9.25.64 3.4.5.6.8.9.12.27 2.3.4.8.10.12.16.32 2.3.4.6.8.9.16.81 2.3.4.8.12.16.64.81 6.8.9.12.16.25.32.64
  2.3.4.8.9.16.64.81 3.5.6.8.10.27.32.64 5.6.8.9.10.25.32.64 2.3.4.8.9.16.27.64 2.3.4.8.16.25.64.81 4.6.8.9.12.27.32.81 3.4.6.9.10.12.27.32 3.4.8.9.10.12.16.81 3.4.8.9.16.25.64.81 2.3.4.5.6.16.25.64
  2.3.4.6.12.16.25.27 2.3.4.5.6.12.16.32 3.4.6.8.9.25.27.81 3.4.6.9.25.27.64.81 3.4.6.8.9.12.32.64 2.3.4.5.6.12.16.25 6.8.9.12.16.25.27.64 3.4.6.9.10.27.32.81 6.8.9.12.16.27.32.64 2.3.5.6.8.10.32.64
  2.3.4.8.9.10.27.81 3.4.6.8.9.10.27.64`;
/** auch Minus und Brüche; jede Lösung ist eine ganze Zahl über 1 */
const HOHE = `-1.1/3.2.8.16.27.64.81 -3.-1.1/3.3.4.16.27.64 1/2.1/3.4.8.9.16.27.64 -3.1/2.2.3.5.9.16.64 1/2.1/4.1/3.5.8.16.64.81 -2.-1.1/2.2.5.8.27.64 -3.-1.1/4.2.5.16.64.81 -3.-1.1/3.5.8.9.27.64
  1/2.1/4.1/3.3.4.16.27.64 -3.-1.1/2.2.3.27.64.81 1/2.1/4.1/3.2.8.16.27.81 -2.1/2.1/4.1/3.4.9.16.81 1/4.1/3.2.4.8.16.27.64 -3.1/2.1/4.1/3.5.8.9.16 1/2.1/4.1/3.2.4.8.16.27 1/4.1/3.2.5.9.16.64.81
  1/2.1/3.3.5.8.27.64.81 -2.1/2.1/4.5.9.16.27.81 -3.1/2.1/4.1/3.5.9.64.81 -1.1/2.1/4.2.3.5.16.64 -2.1/2.1/3.8.9.16.27.81 -3.1/2.1/4.1/3.2.8.16.27 -2.-1.1/4.1/3.4.8.9.64 -3.-2.1/4.1/3.5.8.64.81
  -1.1/4.1/3.5.8.9.64.81 -3.-2.-1.1/3.2.5.8.16 -3.-2.1/4.1/3.2.16.64.81 -2.-1.1/4.3.5.9.16.64 -1.1/2.1/4.2.3.5.27.81 -3.-2.1/2.1/3.2.4.27.81 -3.-2.-1.1/3.4.5.8.16 -2.-1.1/2.1/4.5.9.27.81
  -3.-1.1/4.2.5.9.16.27 -3.-2.1/2.1/4.5.16.64.81 -2.1/4.1/3.3.4.5.27.81 -3.-2.1/4.1/3.16.27.64.81 -3.-2.-1.1/4.5.8.16.64 -3.1/2.1/4.1/3.4.8.9.16 1/4.1/3.2.4.5.16.64.81 -1.1/2.1/4.1/3.2.4.5.27
  -3.-1.1/4.1/3.4.8.64.81 -3.1/2.1/4.1/3.5.8.64.81 1/4.1/3.4.5.8.16.27.81 -3.1/2.1/4.1/3.8.27.64.81 1/2.1/3.2.3.8.27.64.81 -2.1/4.1/3.8.16.27.64.81 1/2.1/3.2.4.5.8.16.64 -3.-2.1/4.1/3.4.8.16.64
  -3.-1.1/3.5.8.9.64.81 -1.1/4.4.5.8.16.64.81 -3.-1.1/3.4.5.8.16.64 -3.-2.-1.1/2.8.9.64.81 -1.1/4.1/3.3.4.5.8.9 -3.1/4.1/3.3.4.8.16.27 -3.1/2.1/4.1/3.2.3.9.16 1/4.1/3.2.4.5.8.16.27
  1/2.1/3.3.5.9.27.64.81 -3.1/4.1/3.3.8.16.27.64 1/2.1/3.2.3.4.8.9.16 1/2.1/4.1/3.2.8.16.27.64 -3.1/2.1/3.2.4.8.27.81 -3.1/2.1/3.2.5.8.16.81 -3.-2.1/2.1/3.2.8.16.81 -3.-1.1/4.1/3.3.4.16.64
  -3.-1.1/4.2.4.8.27.81 -1.1/2.1/4.3.5.16.27.64 -3.-2.-1.2.3.5.27.81 -2.1/2.1/4.1/3.2.4.27.64 -3.-2.1/2.1/4.3.5.9.16 -2.1/2.1/4.3.5.9.16.27 -1.1/4.1/3.3.5.8.9.27 -3.-1.1/2.2.4.27.64.81
  -3.-1.1/2.1/4.4.5.9.27 -3.-1.1/4.1/3.3.4.8.64 -2.1/2.1/4.3.8.16.27.64 -3.-1.1/4.2.8.16.27.81 -3.-2.1/2.1/4.3.9.16.27 -3.-2.1/4.1/3.5.16.64.81 -3.-1.1/4.1/3.5.8.9.64 -2.1/4.1/3.2.4.5.8.81`;

type Turm = string[];
const karten = (rng: Rng, liste: string) => pick(rng, liste.split(/\s+/)).replaceAll("-", "−").split(".");
/** alle Mengen aus so vielen gleich hohen Türmen ohne gemeinsame Karte; jeder Turm von unten nach oben */
function gleiche(alle: readonly string[], hoehe: 2 | 3, tuerme: 2 | 3): Turm[][] {
  const nach = new Map<string, Turm[]>(), bau = (t: Turm) => {
    if (t.length < hoehe) { for (const k of alle) if (!t.includes(k)) bau([...t, k]); return; }
    const w = turmwert(t);
    if (typeof w !== "string") nach.set(w.marke, [...(nach.get(w.marke) ?? []), t]);
  };
  bau([]);
  const waehle = (l: Turm[], n: number): Turm[][] => (n === 0 ? [[]] : l.flatMap((t, i) => waehle(l.slice(i + 1).filter((u) => !u.some((k) => t.includes(k))), n - 1).map((r) => [t, ...r])));
  return [...nach.values()].flatMap((l) => waehle(l, tuerme));
}
const stand = (alle: readonly string[], l: Turm[]) => ({ art: "potenzturm" as const, plaetze: l.flat().map((k) => alle.indexOf(k)) });
const wert = (t: Turm): string => { const w = turmwert(t); return typeof w === "string" ? "" : wertText(w); };
const hoch = (a: string, n: string | number) => `${a}${hochText(Number(n))}`;

function flach(rng: Rng, tuerme: 2 | 3): Draft {
  const alle = karten(rng, tuerme === 2 ? ZWEI : DREI), loesungen = gleiche(alle, 2, tuerme), eigen = pick(rng, loesungen);
  const { tipp, mehr } = teilTipp(rng, loesungen, eigen, (l) => stand(alle, l), (l) => l.map(([a, b]) => `steht unten in einem Turm die ${a} und darauf die ${b}`));
  // gemeinsame Grundzahl der Türme
  const w = turmwert(eigen[0]), r = typeof w === "string" ? 1 : w.r, grund = eigen.filter(([a]) => Number(a) !== r).map(([a, b]) => { const n = Math.round(Math.log(Number(a)) / Math.log(r)); return `${a} = ${hoch(`${r}`, n)}, also ${hoch(a, b)} = ${hoch(`${r}`, n * Number(b))}`; });
  const paare = alle.flatMap((a) => alle.filter((b) => b !== a).map((b) => [Number(a), Number(b)])), [ga, gb] = paare.reduce((m, p) => (p[1] * Math.log(p[0]) > m[1] * Math.log(m[0]) ? p : m)), spitze = hoch(`${ga}`, gb);
  return knobelAufgabe({
    frage: `Baue aus den Karten ${tuerme === 2 ? "zwei Türme, die gleich viel" : "drei Türme, die alle gleich viel"} wert sind. Unten steht die Grundzahl, darauf die Hochzahl.`,
    regelzeile: "Jede Karte gibt es nur einmal. Zwei Karten bleiben übrig.",
    brett: { art: "potenzturm", karten: alle, tuerme, hoehe: 2 } satisfies PotenzturmBrett, regeln: [{ r: "potenzturm.gleich" }], loesung: stand(alle, eigen), formeln: true, ablauf: { dauer: 2.4 },
    tipps: ["Welche Karten sind selbst Potenzen einer kleineren Karte?", "Schreib große Karten als Potenz einer kleinen Zahl. Aus 36² wird zum Beispiel 6⁴. Dann musst du nur noch die Hochzahlen vergleichen.", tipp], ...mehr,
    weg: [
      { titel: "Gleiche Grundzahl", text: `Hier lassen sich die Grundzahlen als Potenz von ${r} schreiben`, rechnung: grund },
      { titel: tuerme === 2 ? "Zwei gleiche Türme" : "Drei gleiche Türme", text: tuerme === 2 ? "Damit sind beide Türme gleich viel wert" : "Damit sind alle drei Türme gleich viel wert", rechnung: [`${eigen.map(([a, b]) => hoch(a, b)).join(" = ")} ${wert(eigen[0]).replace(/^(?!≈)/, "= ")}`] },
    ],
    ueberraschung: tuerme === 3 ? `Der höchste Turm aus deinen Karten wäre ${spitze}. Diese Zahl hat ${Math.floor(gb * Math.log10(ga)) + 1} Stellen.` : ga !== Math.max(...alle.map(Number)) ? `Die größte Karte unten macht nicht den größten Turm. Aus deinen Karten wäre ${spitze} am meisten wert.` : "Man kann zwei Potenzen vergleichen, ohne eine einzige auszurechnen.",
  });
}

const minus = (k: string) => k.startsWith("−"), istBruch = (k: string) => k.includes("/"), tex = (k: string) => (istBruch(k) ? `\\frac{${k.replace("/", "}{")}}` : k.replace("−", "-"));
/** Hochzahl gesetzt, Grundzahl bei Minus und Bruch in Klammern */
const potenz = (a: string, h: string) => `${/[−/]/.test(a) ? `(${tex(a)})` : a}^{${tex(h)}}`;
/** Wert der oberen beiden Karten als Text */
function oben(b: string, c: string): string {
  const w = turmwert([b, c]);
  if (typeof w === "string") return "";
  const x = (w.minus ? -1 : 1) * Math.exp(w.ln), n = Math.round(Math.abs(x) >= 1 ? x : 1 / x);
  return bruchText(Math.abs(x) >= 0.999 ? bruch(n) : bruch(n < 0 ? -1 : 1, Math.abs(n)));
}
function dreistoeckig(rng: Rng): Draft {
  const alle = karten(rng, HOHE), loesungen = gleiche(alle, 3, 2), eigen = pick(rng, loesungen), neg = alle.some(minus), br = alle.some(istBruch), tuerme = eigen.flat(1);
  const { tipp, mehr } = teilTipp(rng, loesungen, eigen, (l) => stand(alle, l), (l) => l.map(([a, , c]) => `hat ein Turm unten ${a} und ganz oben ${c}`));
  const art = (l: Turm[]) => [l.some((t) => minus(t[1])) && "mitte", l.some((t) => minus(t[2])) && "minus", l.some((t) => istBruch(t[2])) && "wurzel"].filter(Boolean).join(" "), arten = new Set(loesungen.map(art)), eine = arten.size === 1 ? art(eigen) : "";
  const kehrt = loesungen.every((l) => l.every((t) => !minus(t[2]) || istBruch(t[1])));
  const wurzel = loesungen.every((l) => l.some((t) => minus(t[2]) && !istBruch(t[1]) && t[1] !== "1"));
  const saetze = [eigen.some((t) => minus(t[2])) && "Eine Minuszahl ganz oben macht aus der Karte darunter einen Kehrwert.", eigen.some((t) => istBruch(t[2])) && "Ein Bruch wie 1/2 oder 1/3 ganz oben zieht eine Wurzel.", tuerme.some((k, i) => i % 3 === 1 && k === "−1") && "Minus eins hoch eine gerade Zahl ist 1."].filter(Boolean);
  return knobelAufgabe({
    frage: "Baue zwei Türme mit je drei Stockwerken, die gleich viel wert sind.",
    regelzeile: "Gerechnet wird von oben nach unten. Jede Karte gibt es nur einmal, zwei bleiben übrig.",
    brett: { art: "potenzturm", karten: alle, tuerme: 2, hoehe: 3 } satisfies PotenzturmBrett, regeln: [{ r: "potenzturm.gleich" }], loesung: stand(alle, eigen), formeln: true, ablauf: { dauer: 2.6 },
    tipps: [neg ? `Was macht eine Minuszahl ganz oben mit der Karte darunter?${br ? " Und was macht ein Bruch?" : ""}` : "Was macht ein Bruch ganz oben mit der Karte darunter?", "Rechne zuerst nur die oberen zwei Karten aus. Suche Paare, bei denen eine handliche Zahl herauskommt.", tipp], ...mehr,
    weg: [
      { titel: "Ganz oben", text: saetze.join(" ") || "Die oberen zwei Karten werden zuerst ausgerechnet." },
      ...eigen.map((t, i) => { const h = oben(t[1], t[2]); return { titel: `Turm ${i + 1}`, text: "Von oben nach unten", rechnung: [`$${potenz(t[1], t[2])} = ${tex(h)}$`, `$${potenz(t[0], h)} = ${wert(t).replace(/\s/g, "\\,")}$`] }; }),
    ],
    ueberraschung: eine.includes("mitte") ? "Selbst eine negative Karte mitten im Turm kann einen positiven Wert ergeben." : eine === "minus wurzel" ? "Eine Minuszahl und ein Bruch sind verbaut, und trotzdem kommt eine glatte Zahl heraus." : eine === "minus" && kehrt ? "Das Minus in der Hochzahl hat nichts negativ gemacht. Es hat nur einen Bruch umgedreht." : eine === "minus" && wurzel ? "Die Minuszahl ganz oben hat eine Wurzel gezogen. Das kann nicht nur ein Bruch." : eine === "wurzel" ? "Ein Bruch als Hochzahl macht den Turm nicht klein, er zieht nur eine Wurzel." : "Drei Stockwerke genügen für Riesen. Ein Turm aus drei Neunen ergibt eine Zahl mit mehr als 369 Millionen Stellen.",
  });
}

export const potTurm = raetselBlock("knobel-pot-turm", (level: Level, rng: Rng) => (level === 3 ? dreistoeckig(rng) : flach(rng, level === 1 ? 2 : 3)));
