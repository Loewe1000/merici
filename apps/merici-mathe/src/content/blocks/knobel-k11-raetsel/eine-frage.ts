// Knobelaufgabe „Nur eine Frage“ (knobel-k11-differenzen): Im Kasten steckt eine geheime ganzrationale Funktion, ein einziger Wert soll sie verraten. Ist die
// eingesetzte Zahl größer als jeder Koeffizient, vermischen sich die Teile im Ergebnis nicht. Alles wird erzeugt, je Aufgabe sechs verschiedene Funktionen.
import { formatNumber } from "@schule/luecken/src/content/check";
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { funktionsterm, type KastenBrett, type KastenStand, wertBei } from "@schule/luecken/src/content/knobel/art-kasten";
import type { Level, Rng } from "../../types";
import { type Draft, raetselBlock, randInt } from "../util-knobel5";

const RUNDEN = 6;
function funktion(level: Level, rng: Rng): number[] {
  for (;;) {
    const k = level === 3 ? [randInt(rng, 1, 9), ...Array.from({ length: 4 }, () => randInt(rng, -9, 9))] : [1, 0, 0, 0].map((von) => randInt(rng, von, level === 1 ? 9 : 6));
    // nicht zu leer und nicht zu eintönig; Stufe 3 mit mindestens zwei negativen Koeffizienten
    if (k.filter((x) => !x).length > 1 || new Set(k).size < 3 || (level === 3 && k.filter((x) => x < 0).length < 2)) continue;
    return k;
  }
}

function erzeuge(level: Level, rng: Rng): Draft {
  const funktionen: number[][] = [];
  while (funktionen.length < RUNDEN) { const k = funktion(level, rng); if (!funktionen.some((f) => f.join() === k.join())) funktionen.push(k); }
  const x = [10, 7, 100][level - 1], grenze = level === 2 ? 7 : 1000, brett: KastenBrett = { art: "kasten", funktionen, von: level === 3 ? -9 : 0, bis: level === 2 ? 6 : 9, xVon: -grenze, xBis: grenze };
  const loesung = (nr: number): KastenStand => ({ art: "kasten", nr, frage: x, x: "", felder: funktionen[nr].map(String) }), z = (w: number) => formatNumber(w), k = funktionen[0], wert = wertBei(k, x);
  const tipp3 = (f: number[]) => (level === 1 ? "Frag nach $f(10)$." : level === 2 ? `Hier ist f(7) = ${z(wertBei(f, 7))}, und $a$ ist ${f[0]}.` : `Hier ist f(100) = ${z(wertBei(f, 100))}, und $e$ ist ${z(f[4])}.`);
  const r1 = wert - k[0] * 343, r2 = r1 - k[1] * 49;
  // Stufe 3: von hinten je zwei Ziffern abspalten
  let rest = wert;
  const zerlegt = level === 3 ? ["e", "d", "c", "b", "a"].map((name, i) => { const c = k[4 - i]; rest = (rest - c) / 100; return `${name} = ${z(c)}${i < 4 ? `, bleibt ${z(rest)}` : ""}`; }).join("\n") : "";
  return knobelAufgabe({
    frage: level === 3 ? "Im Kasten steckt $f(x) = ax^4 + bx^3 + cx^2 + dx + e$, die Koeffizienten sind ganze Zahlen von −9 bis 9. Nur eine einzige Zahl darfst du einsetzen lassen. Welche Funktion ist es?" : `Im Kasten steckt $f(x) = ax^3 + bx^2 + cx + d$ mit Ziffern von 0 bis ${brett.bis} für a, b, c und d. Nur eine einzige Zahl darfst du einsetzen lassen. Welche Funktion ist es?`,
    regelzeile: `Erlaubt sind ganze Zahlen von −${grenze} bis ${grenze}.`,
    brett, regeln: [{ r: "kasten.funktion" }], loesung: loesung(0), formeln: true, ablauf: { dauer: 2.8 },
    tipps: [
      ["Probiere in Gedanken x = 1 aus. Warum reicht die Antwort nicht, und was müsste bei einer besseren Zahl anders sein?", "Die 10 ist verboten. Warum würde es mit ihr sofort klappen, und welche erlaubte Zahl kann fast dasselbe?", "Was geht bei x = 10 schief, wenn ein Koeffizient negativ ist? Hilft eine größere Zahl?"][level - 1],
      ["Suche eine Zahl für x, bei der sich die vier Teile nicht vermischen. Dann verrät jede Stelle des Ergebnisses einen Koeffizienten.", "Bei x = 7 besteht das Ergebnis aus 343ern, 49ern, 7ern und Einern. Wie viele 343er passen höchstens hinein?", "Nimm x = 100 und lies von hinten, immer zwei Ziffern. 97 am Ende kann nur bedeuten:\n100 − 3"][level - 1],
      tipp3(k),
    ], ...(level === 1 ? {} : { tippJeLoesung: funktionen.map((f, i) => ({ loesung: loesung(i), tipp: tipp3(f) })), tippFolgt: true }),
    weg: [
      [
        { titel: "Die richtige Frage", text: `Setze 10 ein. Dann werden die Potenzen von x zu Tausendern, Hundertern, Zehnern und Einern. Zum Beispiel ist dann:\nf(10) = ${z(wert)}` },
        { titel: "Ablesen", text: `Weil a, b, c und d Ziffern sind, liest man sie einfach ab:\nf(x) = ${funktionsterm(k)}` },
        { titel: "Andere Fragen", text: "Mit 100 oder 1000 geht es genauso." },
      ],
      [
        { titel: "Die richtige Frage", text: `Setze die größte erlaubte Zahl ein. Zum Beispiel ist dann:\nf(7) = ${z(wert)}\nDas sind so viele 343er, 49er, 7er und Einer.` },
        { titel: "Pakete packen", text: `Von allem gibt es höchstens 6, sonst wäre schon ein größeres Paket voll. Also nimmt man immer so viele wie möglich:\n${z(wert)} : 343 = ${k[0]} Rest ${z(r1)}\n${z(r1)} : 49 = ${k[1]} Rest ${r2}\n${r2} : 7 = ${k[2]} Rest ${k[3]}` },
        { titel: "Ablesen", text: `Die Ergebnisse und der letzte Rest sind die Koeffizienten:\nf(x) = ${funktionsterm(k)}` },
      ],
      [
        { titel: "Die richtige Frage", text: `Setze eine große Zahl ein, 100 zum Beispiel. Dann ist etwa:\nf(100) = ${z(wert)}` },
        { titel: "Von hinten lesen", text: "Jetzt von hinten in Zweierblöcken lesen. Ist ein Block über 50, steckt eine negative Zahl darin, und der nächste Block bekommt eins dazu." },
        { titel: "Der Reihe nach", text: `So geht es weiter:\n${zerlegt}` },
        { titel: "Die Funktion", text: `Zusammen ist das:\nf(x) = ${funktionsterm(k)}` },
      ],
    ][level - 1],
    ueberraschungen: [
      [{ text: "Jede Zahl ist so gebaut, {1} zum Beispiel:\n{2}", werte: [{ m: "kasten.wert", x: 10 }, { m: "kasten.stellen", x: 10 }] }],
      [{ text: "Du hast eine Zahl im Siebenersystem abgelesen: {1} schreibt man dort als {2}.", werte: [{ m: "kasten.wert", x: 7 }, { m: "kasten.ziffern" }] }],
      [{ text: "Schon mit x = 19 hätte ein einziger Wert gereicht. Das geht aber nur, weil man weiß, wie groß die Koeffizienten höchstens sind." }],
    ][level - 1],
  });
}

export const eineFrage = raetselBlock("knobel-k11-differenzen", erzeuge);
