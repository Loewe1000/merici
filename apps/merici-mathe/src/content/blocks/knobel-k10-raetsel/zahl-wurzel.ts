// knobel-zahl-wurzel: Nichts bleibt übrig. Eine Maschine schneidet immer das größte Quadrat ab; gesucht ist das Blatt zum Zettel. Die Rätsel entstehen
// aus allen Blättern einer Größe, sortiert nach ihrem Zettel.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { baue, type SchneidenAngabe, sortiert, zerlege } from "@schule/luecken/src/content/knobel/form-schneiden";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

interface Blatt { lang: number; kurz: number; folge: number[] }
interface Raetsel { s: SchneidenAngabe; alle: Blatt[] }
const einmal = (f: () => Raetsel[]) => { let da: Raetsel[] | null = null; return () => (da ??= f()); };
const verschieden = (l: readonly number[]) => new Set(l).size;

/** feste Reihenfolge, Seiten bis 48 cm: 3 bis 5 Zahlen bis 5, je 2 bis 5 passende Blätter */
const FEST = einmal(() => {
  const nach = new Map<string, Blatt[]>();
  for (let lang = 2; lang <= 48; lang++) for (let kurz = 1; kurz < lang; kurz++) { const folge = zerlege(lang, kurz).map((x) => x.anzahl), k = folge.join(); if (folge.length >= 3 && folge.length <= 5 && Math.max(...folge) <= 5) nach.set(k, [...(nach.get(k) ?? []), { lang, kurz, folge }]); }
  return [...nach.values()].filter((l) => l.length >= 2 && l.length <= 5).map((alle) => ({ s: { anzahlen: alle[0].folge, bis: 48 }, alle }));
});
/** vier Zahlen in freier Reihenfolge, kleinstes Quadrat 2 bis 5 cm, enger Bereich für die Länge: 2 oder 3 Blätter mit verschiedenen Zetteln */
const FREI = einmal(() => {
  const nach = new Map<string, Blatt[]>(), out: Raetsel[] = [];
  for (let lang = 50; lang <= 110; lang++) for (let kurz = 2; kurz < lang; kurz++) { const z = zerlege(lang, kurz), klein = z.at(-1)!.seite; if (z.length !== 4 || klein < 2 || klein > 5) continue; const folge = z.map((x) => x.anzahl), k = `${sortiert(folge).join()}|${klein}`; if (Math.max(...folge) <= 6 && verschieden(folge) > 1) nach.set(k, [...(nach.get(k) ?? []), { lang, kurz, folge }]); }
  for (const [k, l] of nach) for (let von = 50; von <= 95; von += 5) for (const breit of [8, 12]) {
    const alle = l.filter((b) => b.lang >= von && b.lang <= von + breit);
    if (alle.length >= 2 && alle.length <= 3 && new Set(alle.map((b) => b.folge.join())).size > 1) out.push({ s: { anzahlen: k.split("|")[0].split(",").map(Number), frei: true, kleinstes: Number(k.split("|")[1]), von, bis: von + breit }, alle });
  }
  return out;
});
/** vier oder fünf Zahlen, gesucht ist das längste Blatt: eine oder zwei Lösungen, höchstens 130 cm */
const LANG = einmal(() => {
  const out: Raetsel[] = [], zettel = (l: number[], n: number): number[][] => (l.length === n ? [l] : [1, 2, 3, 4, 5, 6].filter((z) => z >= (l.at(-1) ?? 1)).flatMap((z) => zettel([...l, z], n)));
  const folgen = (l: number[]): number[][] => (l.length ? l.flatMap((z, i) => (l.indexOf(z) === i ? folgen(l.filter((_, k) => k !== i)).map((r) => [z, ...r]) : [])) : [[]]);
  for (const n of [4, 5]) for (const anzahlen of zettel([], n)) {
    if (verschieden(anzahlen) < 2) continue;
    const blaetter = folgen(anzahlen).filter((f) => f.at(-1) !== 1).map((folge) => ({ ...baue(folge).at(-1)!, folge })), laenge = Math.max(...blaetter.map((b) => b.lang)), alle = blaetter.filter((b) => b.lang === laenge);
    if (blaetter.length >= 6 && laenge <= 130 && alle.length <= 2) out.push({ s: { anzahlen, frei: true, kleinstes: 1, laenge }, alle });
  }
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const { s, alle } = pick(rng, [FEST, FREI, LANG][level - 1]()), l = pick(rng, alle), klein = s.kleinstes ?? zerlege(l.lang, l.kurz).at(-1)!.seite, stand = (b: Blatt) => ({ art: "zahlen" as const, texte: [String(b.lang), String(b.kurz)] });
  const zahlen = s.anzahlen.slice(0, -1).join(", "), letzte = s.anzahlen.at(-1), maschine = "Die Maschine schneidet vom Blatt immer das größte Quadrat ab, bis nichts übrig ist.", zaehlt = "Der Zettel zählt gleich große Quadrate, die größten zuerst.";
  const schritte = baue(l.folge, klein), breite = (b: { lang: number; kurz: number }) => `${b.kurz} mal ${b.lang}`, bis = level === 1 ? 48 : level === 2 ? 199 : 999, stellen = String(bis).length;
  const t = level === 1 ? null : tippDrei(alle, l, stand, (b) => `Auf dem Zettel steht ${level === 3 ? `zuerst die ${b.folge[0]} und ` : ""}zuletzt die ${b.folge.at(-1)}.`, (b) => `Bei einer Lösung steht auf dem Zettel ${level === 3 ? `zuerst die ${b.folge[0]} und ` : ""}zuletzt die ${b.folge.at(-1)}.`);
  return knobelAufgabe({
    frage: level === 1 ? `${maschine} Stelle das Blatt so ein, dass auf dem Zettel ${s.anzahlen.join(", ")} steht.`
      : `${maschine} Auf dem Zettel sollen ${zahlen} und ${letzte} stehen, die Reihenfolge ist frei. ${level === 2 ? `Das kleinste Quadrat soll ${klein} cm breit sein.` : "Mach das Blatt so lang wie möglich."}`,
    regelzeile: `${zaehlt} ${level === 1 ? "Beide Seiten sind höchstens 48 cm lang." : level === 2 ? `Das Blatt ist zwischen ${s.von} und ${s.bis} cm lang.` : "Das kleinste Quadrat ist 1 cm breit."}`,
    brett: { art: "zahlen", form: "schneiden", schneiden: s, felder: ["1. Seite", "2. Seite"].map((titel, i) => ({ name: "ab"[i], titel, einheit: "cm", stellen, von: 1, bis })) },
    regeln: [{ r: "schneiden.zettel" }, ...(s.kleinstes ? [{ r: "schneiden.kleinstes" }] : []), ...(level === 2 ? [{ r: "schneiden.bereich" }] : []), ...(level === 3 ? [{ r: "schneiden.laengstes", weiter: true as const }] : [])],
    formeln: true, ablauf: { dauer: 3.4 }, loesung: stand(l), verlauf: { titel: "Geprüft", hoechstens: 6, zeile: { m: "schneiden.zeile" }, erst: "geprueft" },
    ...(level === 3 ? { anzeige: [{ name: "Längstes Blatt", wert: { m: "schneiden.laenge" }, einheit: "cm", erst: "geprueft" as const, bisher: "gross" as const }] } : {}),
    tipps: [
      ["Stelle dir das letzte Stück vor, von dem nichts übrig bleibt. Wie sah das Blatt einen Schritt vorher aus?", "Baue das Blatt rückwärts, vom kleinsten Quadrat zum größten. Die 1 kann nie ganz hinten stehen.", "Baue das Blatt rückwärts, vom kleinsten Quadrat zum größten. Vergleiche verschiedene Reihenfolgen."][level - 1],
      ["Baue das Blatt rückwärts, vom kleinsten Quadrat zum größten. Jedes neue Quadrat ist so breit wie die lange Seite davor.", `Alle Seiten sind Vielfache von ${klein}. Welche Längen kommen dann überhaupt infrage?`, "Große Zahlen wirken außen stärker als in der Mitte."][level - 1],
      t?.tipp ?? `Eine Lösung wächst aus einem Streifen, der ${l.folge.at(-1)} cm lang und 1 cm breit ist.`,
    ],
    ...t?.mehr,
    weg: [
      { titel: "Rückwärts", text: `Ganz am Ende liegen ${l.folge.at(-1)} Quadrate mit Seite ${klein}. Das ist ein Streifen ${breite(schritte[0])}.` },
      { titel: "Anbauen", text: `Jedes größere Quadrat ist so breit wie die lange Seite davor. So wächst das Blatt: ${schritte.slice(1).map(breite).join(", dann ")}.` },
      { titel: "Blatt", text: `${l.lang} cm lang, ${l.kurz} cm breit. Auf dem Zettel steht ${l.folge.join(", ")}.` },
    ],
    ueberraschung: ["Rückwärts gelesen ist das eine Bauanleitung. Jedes Blatt mit ganzen Seiten ist irgendwann aufgebraucht.", "Bei einem Blatt, das genau √2-mal so lang wie breit ist, hört die Maschine nie auf. Auf dem Zettel steht dann 1, 2, 2, 2 …", "Liest du deinen Zettel von hinten nach vorn, gibt es dazu auch ein Blatt. Es ist genauso lang wie deins."][level - 1],
  });
}
export const zahlWurzel = raetselBlock("knobel-zahl-wurzel", erzeuge);
