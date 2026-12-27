// knobel-gl-raetsel: Der Zaubertrick. Drei Kinder denken sich verschiedene Zahlen und rechnen dieselben Karten.
import { bruch, bruchrechnen, bruchText, legung, type Bruch } from "@schule/luecken/src/content/knobel";
import { trickBrett } from "@schule/luecken/src/content/knobel/bild-rechenreihe";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke, reihenfolgen } from "../knobel-k5-raetsel/suche";
import { formel, kartenText, termAufgabe } from "./rechenkarten";

/** „drei Startzahlen, Ziel: Karten“, x = „− deine Zahl“; in Stufe 3 ohne Ziel (jedes Kind soll seine Zahl wieder haben) */
const LISTEN = [`2 6 -6 2: *3 *6 /3 /6 +6 | 4 9 -5 11: *2 *4 /2 /4 +22 | 2 10 -2 26: *2 *4 /2 /4 +13 | 4 12 -12 7: *2 *3 /2 /3 +21 | 4 10 -8 28: *2 *6 /2 /6 +14
  | 3 7 -7 2: *5 *6 /5 /6 +10 | 3 6 -3 24: *3 *6 /3 /6 +8 | 4 6 -8 24: *2 *6 /2 /6 +12 | 2 8 -12 1: *5 *6 /5 /6 +5 | 4 12 -8 16: *4 *6 /4 /6 +4
  | 3 9 -9 21: *3 *6 /3 /6 +7 | 4 9 -1 8: *3 *4 /3 /4 +24 | 3 12 -6 15: *3 *5 /3 /5 +5 | 10 12 -12 12: *2 *3 /2 /3 +6 | 9 12 -3 12: *3 *5 /3 /5 +4
  | 3 9 -3 27: *3 *6 /3 /6 +9 | 2 3 -1 1: *4 *6 /4 /6 +4 | 4 12 -4 28: *4 *5 /4 /5 +7 | 5 10 -10 20: *5 *6 /5 /6 +4 | 6 12 -6 12: *3 *6 /3 /6 +2
  | 8 12 -12 20: *3 *4 /3 /4 +5 | 6 9 -9 18: *3 *5 /3 /5 +6 | 8 12 -2 30: *2 *6 /2 /6 +15 | 3 9 -12 2: *2 *4 /2 /4 +4 | 3 9 -9 27: *3 *5 /3 /5 +9
  | 9 10 -10 1: *4 *5 /4 /5 +5 | 8 12 -8 12: *4 *5 /4 /5 +3 | 2 6 -3 10: *2 *5 /2 /5 +20 | 4 12 -4 12: *2 *4 /2 /4 +3 | 2 8 -10 24: *2 *3 /2 /3 +12`, `2 11 -6 -6: *6 /5 -6 x x | 3 9 -6 30: *6 /3 +5 x x | 2 6 -6 -3: *6 /3 -9 x x | 5 9 -1 6: *6 /5 +5 x x | 7 9 -2 -5: *5 /4 -5 x x
  | 9 11 -5 18: *3 /2 +12 x x | 2 9 -8 -9: *5 /4 -9 x x | 3 9 -1 -6: *2 /3 -9 x x | 8 11 -1 2: *5 /4 +8 x x | 5 9 -1 -9: *3 /2 -6 x x
  | 6 8 -1 5: *6 /5 +5 x x | 11 12 -6 6: *4 /2 +12 x x | 3 12 -3 -2: *3 /2 -2 x x | 2 6 -3 12: *3 /2 +8 x x | 5 12 -8 6: *3 /2 +12 x x
  | 4 6 -4 8: *4 /2 +2 x x | 7 11 -3 8: *5 /4 +8 x x | 6 12 -6 -6: *3 /2 -6 x x | 3 8 -5 4: *2 /4 +8 x x | 6 10 -4 -8: *6 /5 -8 x x
  | 7 12 -4 1: *6 /5 +5 x x | 4 11 -5 1: *4 /2 +2 x x | 3 7 -8 4: *4 /2 +8 x x | 7 8 -8 12: *3 /2 +12 x x | 4 6 -7 4: *3 /2 +8 x x
  | 2 12 -4 -3: *3 /2 -2 x x | 3 10 -1 -9: *6 /5 -9 x x | 5 11 -3 -3: *6 /5 -3 x x | 2 5 -7 -3: *3 /2 -6 x x | 3 4 -4 8: *3 /2 +8 x x`, `4 6 -2: *5 /2 /2 +5 -4 x | 2 8 -8: *3 *2 /4 +4 -3 x | 5 8 -3: *5 /2 /2 +4 -1 x | 6 7 -4: *6 /4 +6 -9 x x | 5 8 -5: *5 /3 +5 -1 x x
  | 10 11 -8: *2 *2 /3 +3 -12 x | 10 12 -3: *4 /2 +2 -8 x x | 3 6 -2: *2 *2 /3 +8 -4 x | 8 9 -5: *8 /3 /2 +4 -8 x | 2 3 -7: *8 /3 /2 +12 -6 x
  | 9 10 -5: *3 *2 /5 +3 -9 x | 10 12 -8: *6 *2 /4 +12 -3 x | 7 10 -2: *7 /3 /2 +3 -6 x | 8 9 -2: *5 /2 /2 +12 -3 x | 4 7 -1: *6 /2 /2 +2 -12 x
  | 8 10 -2: *6 /4 +2 -12 x x | 4 10 -8: *8 /3 /2 +3 -8 x | 2 8 -4: *6 *2 /4 +8 -2 x | 6 7 -6: *7 /3 /2 +2 -7 x | 5 12 -4: *5 /2 /2 +8 -4 x
  | 2 12 -6: *6 /2 /2 +12 -2 x | 2 3 -2: *2 *2 /3 +2 -3 x | 3 6 -2: *3 *2 /5 +3 -1 x | 3 8 -7: *6 /4 +4 -1 x x | 9 12 -5: *6 /4 +8 -2 x x
  | 5 9 -8: *7 /3 /2 +6 -12 x | 8 9 -6: *2 *2 /3 +3 -9 x | 6 8 -2: *8 /3 /2 +6 -1 x | 7 12 -2: *7 /3 /2 +2 -4 x | 3 4 -8: *2 *2 /3 +5 -10 x`].map((l) => l.split("|").map((s) => s.trim()));

/** a · x + b */
type Lin = [a: Bruch, b: Bruch];
const { durch, gleich, mal, minus, plus } = bruchrechnen;
function wende([a, b]: Lin, k: string): Lin {
  if (k === "x") return [minus(a, [1, 1]), b];
  const n = bruch(Number(k.slice(1)));
  return k[0] === "+" ? [a, plus(b, n)] : k[0] === "-" ? [a, minus(b, n)] : k[0] === "*" ? [mal(a, n), mal(b, n)] : [durch(a, n)!, durch(b, n)!];
}
/** x nach jeder Karte */
const lauf = (karten: readonly string[]): Lin[] => karten.reduce<Lin[]>((l, k) => [...l, wende(l[l.length - 1], k)], [[[1, 1], [0, 1]]]);
const schreib = ([a, b]: Lin): string => { const x = a[0] === 0 ? "" : `${a[1] === 1 && Math.abs(a[0]) === 1 ? (a[0] < 0 ? "−" : "") : bruchText(a)}x`; return !x ? bruchText(b) : b[0] === 0 ? x : `${x} ${b[0] < 0 ? "−" : "+"} ${bruchText([Math.abs(b[0]), b[1]])}`; };
const loesungen = merke((karten: string, ziel: number | null, frei: number): string[][] => {
  const alle = karten.split(" "), passt = (r: readonly string[]) => { const [a, b] = lauf(r)[r.length]; return ziel === null ? gleich(a, [1, 1]) && b[0] === 0 : a[0] === 0 && gleich(b, bruch(ziel)); };
  return [...new Map(reihenfolgen(alle, frei).map((r) => (frei < alle.length ? [...r, "x"] : r)).filter(passt).map((r) => [r.join(" "), r])).values()];
});

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, text] = pick(rng, LISTEN[level - 1]).split(":").map((t) => t.trim()), zahlen = kopf.split(" ").map(Number), kinder = zahlen.slice(0, 3), ziel = level === 3 ? null : zahlen[3], karten = text.split(" "), n = level === 1 ? 4 : karten.length;
  const alle = loesungen(text, ziel, level === 1 ? 3 : n), muster = alle[0], brett = trickBrett(kinder, karten.map(kartenText), ziel ?? undefined, n, level === 1), einer = alle.length === 1, karte = (k: string) => `„${formel(kartenText(k))}“`;
  const lege = (r: readonly string[]) => legung(brett, r.map(kartenText)), malK = karten.find((k) => k[0] === "*")!, plusK = karten.find((k) => k[0] === "+"), minusK = karten.find((k) => k[0] === "-"), rest = Number(malK.slice(1)) - 1;
  const verrat = (r: readonly string[]) => (level === 1 ? `${einer ? "Die" : "Bei einer Lösung ist die"} erste Karte ${einer ? "ist " : ""}${karte(r[0])}.` : `${einer ? "Zuerst kommt" : "Bei einer Lösung kommt zuerst"} ${karte(r[0])}, zuletzt ${karte(r[r.length - 1])}.`), tipps3 = [...new Map(alle.map((r) => [verrat(r), r])).values()];
  return termAufgabe({
    frage: `Drei Kinder starten mit verschiedenen Zahlen und rechnen dieselben Karten. ${level === 1 ? `Lege drei Karten vor die letzte, sodass am Ende alle bei ${fmt(ziel!)} landen.` : level === 2 ? `Lege alle fünf Karten so, dass am Ende alle bei ${fmt(ziel!)} landen.` : "Lege alle sechs Karten so, dass am Ende jedes Kind wieder seine eigene Zahl hat."}`,
    regelzeile: "„−\u00a0deine Zahl“ zieht die Zahl ab, mit der das Kind angefangen hat.",
    brett, regeln: [{ r: "trick.ende", kinder, ...(ziel === null ? {} : { ziel }) }], loesung: lege(muster), formeln: true, ablauf: { dauer: 2.6, wann: "geloest" },
    tipps: [
      level === 1 ? "Was muss vor der letzten Karte dastehen, damit danach alle dieselbe Zahl haben?" : level === 2 ? "Achte auf die Abstände zwischen den Kindern. Welche Karten machen sie kleiner?" : `Am Ende darf von der Karte ${karte(plusK!)} nichts mehr zu sehen sein. Was kann sie aufheben?`,
      level === 1 ? `Vor der letzten Karte braucht jedes Kind genau seine Zahl ${ziel! < 0 ? "minus" : "plus"} ${Math.abs(ziel!)}. Eine Malkarte und eine Geteiltkarte müssen sich also aufheben.`
        : level === 2 ? `Rechne mit x statt mit einer Zahl. Nach ${karte(malK)} und „− deine Zahl“ ${rest === 1 ? "ist noch x" : `sind noch ${formel(`${rest}x`)}`} übrig.` : `Rechne mit x statt mit einer Zahl. Ohne ${karte(plusK!)} und ${karte(minusK!)} muss genau ein x übrig bleiben.`,
      verrat(muster),
    ],
    ...(tipps3.length > 1 ? { tippJeLoesung: tipps3.map((r) => ({ loesung: lege(r), tipp: verrat(r) })) } : {}),
    weg: [
      { titel: "Mit x statt einer Zahl", text: "Rechne mit x statt mit einer Startzahl. Dann siehst du, was bei jedem Kind passiert." },
      { titel: "Nach jeder Karte", text: "So verändert sich das x:", rechnung: lauf(muster).slice(1).map((l, i) => `${schreib(lauf(muster)[i])} → ${schreib(l)}`) },
      { titel: "Am Ende", text: level === 3 ? "Es bleibt genau x übrig. Jedes Kind hat wieder seine Zahl." : `Das x ist weg. Übrig bleibt ${fmt(ziel!)}, egal mit welcher Zahl man anfängt.` },
    ],
    ueberraschung: level === 3 ? "Das klappt mit jeder Startzahl, auch mit 1000." : `Auch wer mit 1000 startet, landet bei ${fmt(ziel!)}.`,
  });
}
export const zaubertrick = raetselBlock("knobel-gl-raetsel", erzeuge);
