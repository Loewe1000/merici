// knobel-k11-betrag: Kein Knick. Von jedem Term zählen nur die Steigung vorn, die Steigung hinten und der Höhengewinn, dann ist es ein Domino mit f′(x).
// Fassungen: Strecke umdrehen (halbe Drehung, Höhe bleibt) und, wo nicht „so hoch wie möglich“ gefragt ist, an der x-Achse spiegeln. Die Karten werden gemischt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { gewinn, gleisTerm, hinten, type GleisBrett, vorn } from "@schule/luecken/src/content/knobel/art-gleis";
import type { Level, Rng } from "../../types";
import { type Draft, coin, fmt, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

type K = [number, number, number];
// je Karte die drei Zahlen vor x³, x² und x, jeweils + 9 (ab 10 Buchstaben); in der ersten Liste vorn die Höhe des Bahnhofs + 9
const VIER = eintraege(`797b9a798b9899b89b7 79a79b699897b9a9997 b97a9a99c698b97b9b7 b97b9a999b9a898b9b7 b9b79aa9979a997b98b 99b89a998b9a7998989 b9aa99b9b797c98998b b9a69899b79c699b98b 79a798897b9899b79a8
  b98998b99b9b79a999a 99a99a79a898c98998b 79b79a797b9979889a9 998996c9a99a797b98b b97b9b898b98c9b79a9 b98b97b9b79b69a998a 99b79a998b9a79899a8 99899a998b98a97b9a7 b9b799798b9a89a997b
  79b797b9a796c9a9997 998b9a998a9899a799a 79a79899b797c9a697b b97b9c69b898b9b79a9 79b69899b799b97b9a7 79aa98a9b797b9899a7 797c97b9a99a79979b7 998b9a99889899a797c 99a79a998b97b98999a
  798897b97a9a79b7989 99a799a9b79899a998b 999b9899a79b89a998b`);
const HOCH = eintraege(`89989c8ba9b6a5c8c998b9a7 a5c8aa8b99b67c798a8c99a7 7bb99b7c689b9899a7a798c8 a5cb7ab77a8b8c699b9a9899 8b879c88b7d99b7a9699ba79 8c8a79a7a98b8abb59b7779c 7ab9a97b9a979a79aa8aaa6c
  b8798999b98ab598b88ab7bb a7988ca99a98a87a888ab8aa 8abb5b7d989aa5b9a78c7989 a6ab77997b79a888b9a8b97c 7c797b89c8c98b7b887d99a7 8c997cb77b87a5cb5998b989 8aba6a7d78b99a98a8a6b9a7
  a6a7c7a6c7bb8c99b78b8989 9a98c6a9988b7bbb7779cb59 7bba7998c8b98aa998a98989 a6c998a998c88aaa797c77bb a97a997d9a78a7a97c98bb78 7d998988ba96a69b6cb96a6c 7b9a79a7a8aba788c8b87b5b
  8b77b989c7bb88bb887c79a9 a9898b99bb969a7a797c7b59 8c979c7d9aa68997bba96a6a b598c8b77b5ba6ca799b7a8b 9a97c7a888c997c9899a7a8b a6a8c9a887d68d78a998c89c 98997a8b9b7ab6898c8c6b77
  a99b6c9a7a9679c7b98aba69 9a97ab8c68c879c899b5b8b7`);
const PAAR = eintraege(`a6b97b9a77c8a88b699a9b79 9a9b888a97d798b7b99a788c 88b7d98aa98baa69a99b6a5b 8c69c6a9689996c79c8a99b8 98b7d7a878b87ab7d99899a9 7b9b7998b7d7a7b9a989a9a7 a97a7aa899aaa6cb6a98999a
  8c77c998b989b6a9b77b98aa a6ca999c688b89c9a996cb96 7d77c98b8b7998b7d9a797ab a7ab77a78a999a798997ca89 a5c9c69898d7899a9696c9a7 97a9c6a6cb698998aa9b6a89 a888aa9a88b98b7b6998998a
  8b98d67bba898c898a98b97a a7997c9a78aa7c98a89a88c9 7c98b898b97cb59989b878d7 99797b9a79a97b9b5b7c7b87 7c97d98b8b7997b9a69a788b 98998ba6c9a97d7b96a5bb79 7d78c6997b79a5b9a999b7ab
  8a88b87c98b7a7998998b9b7 7c79a7b778c897b7c9a79989 97bb779a87c98a98aa9a9b69 8c67c67c9a899c697a89989c 99bb69a9898ba7a9a9a798ab a8999a9a8a798ba98b8aab6a 9aa8aa7d899a89ca798a99a8
  989b8889c9b8a6ca798b7998 b799a798ba98989b69b5b8a9`);

/** alle Ketten ohne Knick: vorn und hinten waagerecht; genau = nur mit so vielen Gleisen */
export function ketten(karten: readonly K[], genau?: number): number[][] {
  const out: number[][] = [];
  const weiter = (w: number[], m: number) => {
    if (w.length && m === 0 && (!genau || w.length === genau)) out.push(w);
    if (w.length < (genau ?? 8)) karten.forEach((k, i) => { if (!w.includes(i) && vorn(k) === m) weiter([...w, i], hinten(k)); });
  };
  weiter([], 0);
  return out;
}
const summe = (karten: readonly K[], w: readonly number[]) => w.reduce((s, i) => s + gewinn(karten[i]), 0), WORT = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs"];
const lage = (h: number, als = "") => (h === 0 ? `genauso hoch${als && " wie der Start"}` : `${WORT[Math.abs(h)]} Kästchen ${h < 0 ? "tiefer" : "höher"}${als}`);

function erzeuge(level: Level, rng: Rng): Draft {
  const z = [...pick(rng, level === 1 ? VIER : level === 2 ? HOCH : PAAR)].map((x) => parseInt(x, 36) - 9), drehen = coin(rng), kopf = level !== 2 && coin(rng) ? -1 : 1, ab = level === 1 ? 1 : 0;
  const roh = shuffle(rng, Array.from({ length: (z.length - ab) / 3 }, (_, i): K => { const [a, b, c] = z.slice(ab + 3 * i, ab + 3 * i + 3).map((n) => kopf * n || 0); return drehen ? [a, -3 * a - b || 0, 3 * a + 2 * b + c] : [a, b, c]; }));
  const finde = (karten: K[]) => {
    if (level === 1) return ketten(karten, 4).filter((w) => summe(karten, w) === kopf * z[0]);
    if (level === 2) { const q = ketten(karten), h = Math.max(...q.map((w) => summe(karten, w))); return q.filter((w) => summe(karten, w) === h); }
    const q = ketten(karten, 4);
    return q.flatMap((u, i) => q.slice(i + 1).filter((v) => summe(karten, u) === summe(karten, v) && !v.some((k) => u.includes(k))).map((v) => [...u, ...v]));
  };
  // einfach der Reihe nach getippt soll es keine Lösung sein
  let karten = roh, alle = finde(karten);
  if (alle.some((w) => w.every((k, i) => k === i))) { karten = [...roh.slice(1), roh[0]]; alle = finde(karten); }
  const eigen = pick(rng, alle), h = summe(karten, level === 3 ? eigen.slice(0, 4) : eigen), brett: GleisBrett = { art: "gleis", karten, form: level === 1 ? "ziel" : level === 2 ? "frei" : "paar", ...(level === 1 ? { ziel: h } : {}) };
  const stand = (w: number[]) => ({ art: "gleis" as const, plaetze: Array.from({ length: level === 1 ? 4 : 8 }, (_, i) => w[i] ?? null) }), term = (k: number) => gleisTerm(karten[k]);
  const eins = (w: number[]) => (level === 1 ? `ist das letzte Gleis ${term(w[3])}.` : level === 2 ? `beginnt mit ${term(w[0])}.` : `beginnt eine Strecke mit ${term(w[0])}.`), davor = level === 2 ? `Der Bahnhof kann auf Höhe ${fmt(h)} liegen. ` : level === 3 ? `Der Bahnhof liegt ${lage(h, h ? " als der Start" : "x")}. ` : "";
  const drei = tippDrei(alle, eigen, stand, (w) => `${davor}${level === 2 ? "Jede beste Strecke" : "In jeder Lösung"} ${eins(w)}`, (w) => `${davor}${level === 2 ? "Eine beste Strecke" : "Bei einer Lösung"} ${eins(w)}`);
  const enden = (k: number) => `${term(k)}: vorn ${fmt(vorn(karten[k]))}, hinten ${fmt(hinten(karten[k]))}${level === 2 ? `, Gewinn ${fmt(gewinn(karten[k]))}` : ""}`, stufen = (w: number[]) => w.map((_, i) => fmt(summe(karten, w.slice(0, i + 1)))).join("; ");
  return knobelAufgabe({
    frage: level === 1 ? `Lege vier Gleise so, dass der Zug ohne Knick vom Start zum Bahnhof fährt. Der Bahnhof liegt ${lage(h, h ? "" : "x")}.` : level === 2 ? "Baue eine Strecke ohne Knick, deren Bahnhof am Ende so hoch wie möglich liegt. Du musst nicht alle Gleise benutzen." : "Zwei Züge fahren vom selben Start zum selben Bahnhof. Lege aus allen acht Gleisen beide Strecken ohne Knick.",
    regelzeile: level === 2 ? "Jedes Gleis ist der Graph seines Terms von x = 0 bis x = 1. Anfang und Ende sind waagerecht." : "Jedes Gleis ist der Graph seines Terms von x = 0 bis x = 1. Es beginnt dort, wo das vorige aufhört.",
    brett, regeln: [{ r: "gleis.glatt" }, level === 2 ? { r: "gleis.hoch", soll: h, weiter: true } : { r: "gleis.hoehe" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 1 ? 3.4 : 4 },
    tipps: [
      level === 1 ? "Am Start und am Bahnhof ist das Gleis waagerecht. Welche Karten können dort liegen?" : level === 2 ? "Suche zuerst irgendeine kurze Strecke, die funktioniert. Welche Gleise beginnen waagerecht, welche hören waagerecht auf?" : "Wo der Bahnhof liegt, sagt dir niemand. Was weißt du über die Höhe, wenn alle Gleise gebraucht werden?",
      level === 1 ? "Schreib zu jeder Karte zwei Zahlen: die Steigung bei x = 0 und bei x = 1. Es wird ein Domino, gespielt mit f′(x)." : level === 2 ? "Schreib zu jeder Karte drei Zahlen: die Steigung bei x = 0, die Steigung bei x = 1 und den Höhengewinn f(1). Auch ein Gleis, das Höhe kostet, kann sich lohnen." : "Alle acht Werte f(1) zusammen ergeben beide Höhen, jede Strecke bekommt genau die Hälfte. Danach ist es ein Domino mit f′(0) und f′(1).",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Ohne Knick", text: "Zwei Gleise passen ohne Knick zusammen, wenn die Steigung hinten am ersten so groß ist wie vorn am zweiten." },
      ...(level === 1 ? [{ titel: "Steigungen", text: "Vorn steht f′(0), hinten f′(1), hier für die Lösung.", rechnung: eigen.map(enden) }, { titel: "Höhen", text: "Die Höhe ändert sich je Gleis um f(1). Höhen nach jedem Gleis:", rechnung: [stufen(eigen)] }]
        : level === 2 ? [{ titel: "Alle Karten", text: "Vorn steht f′(0), hinten f′(1), der Gewinn ist f(1).", rechnung: karten.map((_, k) => enden(k)) }, { titel: "Beste Kette", text: "Geht man alle Ketten durch, die mit Steigung 0 beginnen und aufhören, kommt diese am höchsten.", rechnung: eigen.map(term) }, { titel: "Höhen", text: "Höhen nach jedem Gleis:", rechnung: [stufen(eigen)] }]
        : [{ titel: "Höhe des Bahnhofs", text: "Addiere f(1) für alle acht Karten. Die Hälfte davon ist die Höhe des Bahnhofs.", rechnung: [`${fmt(2 * h)} : 2 = ${fmt(h)}`] }, { titel: "Erste Strecke", text: "Vorn steht f′(0), hinten f′(1).", rechnung: eigen.slice(0, 4).map(enden) }, { titel: "Zweite Strecke", text: "Hier genauso.", rechnung: eigen.slice(4).map(enden) }]),
    ],
    ueberraschung: level === 1 ? "Gleiche Steigung an der Nahtstelle genügt: Dann ist die ganze Strecke dort differenzierbar." : level === 2 ? "Ein Gleis, das Höhe kostet, war nötig, um am höchsten anzukommen." : "Wo der Bahnhof liegt, stand vor dem ersten Gleis fest: Alle acht $f(1)$ zusammen ergeben genau das Doppelte.",
  });
}
export const betrag = raetselBlock("knobel-k11-betrag", erzeuge);
