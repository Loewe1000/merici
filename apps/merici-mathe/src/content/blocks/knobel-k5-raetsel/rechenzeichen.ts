// knobel-rech-operatoren: Plus und Minus zwischen feste Ziffern legen; leere Lücken lassen Ziffern zu einer Zahl zusammenwachsen.
import { knobelAufgabe, zeichenBrett, zeichenLegung } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { auswahlen, merke, zuerst } from "./suche";

interface Legung { text: string; zahlen: number[]; ergebnis: number; /** gerät unterwegs unter 0 */ unterNull: boolean; plus: number; minus: number }
/** alle Legungen einer Ziffernreihe, die mit den wenigsten Zeichen zuerst */
export const legungen = merke((ziffern: string): Legung[] => auswahlen(["", "+", "−"], ziffern.length - 1).map((z): Legung => {
  const text = [...ziffern].map((a, i) => a + (z[i] ?? "")).join(""), teile = text.match(/−?\d+/g)!.map((t) => Number(t.replace("−", "-")));
  let da = 0, unterNull = false;
  for (const t of teile) { da += t; if (da < 0) unterNull = true; }
  return { text, zahlen: teile.map(Math.abs), ergebnis: da, unterNull, plus: z.filter((x) => x === "+").length, minus: z.filter((x) => x === "−").length };
}).sort((a, b) => a.plus + a.minus - b.plus - b.minus));

export interface Vorgabe { ziffern: string; plus: number; minus: number; ziel: number }
const treffer = ({ ziffern, plus, minus, ziel }: Vorgabe) => legungen(ziffern).filter((l) => l.plus === plus && l.minus === minus && l.ergebnis === ziel);
/** Stufe 1 und 2: Ziel von 10 bis 150, ein oder zwei Lösungen, keine gerät unterwegs unter 0 */
const vorgaben = (reihen: string[], zeichen: [number, number][]) => reihen.flatMap((ziffern) => zeichen.flatMap(([plus, minus]) => {
  const ziele = [...new Set(legungen(ziffern).filter((l) => l.plus === plus && l.minus === minus && l.ergebnis >= 10 && l.ergebnis <= 150).map((l) => l.ergebnis))];
  return ziele.map((ziel): Vorgabe => ({ ziffern, plus, minus, ziel })).filter((v) => { const t = treffer(v); return t.length <= 2 && !t.some((l) => l.unterNull); });
}));
export const KARTEN = merke((level: number): Vorgabe[] => (level === 1
  ? vorgaben(["12345", "54321", "123456", "654321", "24681", "13579", "97531"], [[1, 1], [2, 1], [1, 2]])
  : vorgaben(["1234567", "7654321"], [[2, 1], [1, 2], [3, 1], [2, 2], [1, 3]])));
/** Stufe 3: Ziele ab 50 mit 8 bis 20 Wegen. Die berühmte 100 steht vorn, erst vorwärts, dann rückwärts. */
export const ZIELE = merke((): { ziffern: string; ziel: number; wege: Legung[] }[] => {
  const alle = ["123456789", "987654321"].flatMap((ziffern) => {
    const nach = new Map<number, Legung[]>();
    for (const l of legungen(ziffern)) if (l.ergebnis >= 50) nach.set(l.ergebnis, [...(nach.get(l.ergebnis) ?? []), l]);
    return [...nach].filter(([, wege]) => wege.length >= 8 && wege.length <= 20).map(([ziel, wege]) => ({ ziffern, ziel, wege }));
  });
  return [...alle.filter((a) => a.ziel === 100), ...alle.filter((a) => a.ziel !== 100)];
});

const schreibe = (text: string) => text.replace(/[+−]/g, " $& ");
const fakultaet = (n: number): number => (n < 2 ? 1 : n * fakultaet(n - 1)), ueber = (n: number, k: number) => fakultaet(n) / fakultaet(k) / fakultaet(n - k);

function alleKarten(level: 1 | 2, rng: Rng): Draft {
  const vorgabe = pick(rng, KARTEN(level)), { ziffern, plus, minus, ziel } = vorgabe, loesungen = treffer(vorgabe), eine = loesungen[0];
  const { teile: _, ...brett } = zeichenBrett({ ziffern, zeichen: [...Array<string>(plus).fill("+"), ...Array<string>(minus).fill("−")], ziel });
  const groesste = Math.max(...eine.zahlen), raum = ueber(ziffern.length - 1, plus + minus) * ueber(plus + minus, plus), weg = eine.text.includes(`−${groesste}`);
  const tipp = (z: number[]) => `In der Rechnung kommt die ${Math.max(...z)} vor.`;
  return knobelAufgabe({
    ...brett,
    frage: `Lege alle Rechenzeichen zwischen die Ziffern, sodass ${ziel} herauskommt. Bleibt eine Lücke leer, werden die Ziffern zu einer Zahl: Aus 1 und 2 wird 12.`,
    loesung: zeichenLegung(brett.brett, eine.text),
    tipps: level === 1
      ? [`Welche Zahlen können entstehen, wenn Lücken leer bleiben? Welche liegt nah an ${ziel}?`, "Suche erst eine große Zahl, die dich in die Nähe bringt. Lege dann die anderen Zeichen.", tipp(eine.zahlen)]
      : [`Aus sieben Ziffern werden nur ${plus + minus + 1 === 4 ? "vier" : "fünf"} Zahlen. Wie lang müssen manche davon sein?`, "Probiere zuerst nur die größte Zahl aus. Wie viel musst du danach noch dazulegen oder wegnehmen?", tipp(eine.zahlen)],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((l) => ({ loesung: zeichenLegung(brett.brett, l.text), tipp: tipp(l.zahlen) })) } : {}),
    weg: [
      {
        titel: "Die größte Zahl",
        text: weg ? `Die ${groesste} wird hier abgezogen. Die anderen Zahlen müssen also zusammen deutlich größer sein.`
          : groesste > ziel ? `Mit der ${groesste} ist man ${groesste - ziel} zu hoch, also muss noch etwas weg.` : groesste < ziel ? `Von der ${groesste} fehlen noch ${ziel - groesste} bis zum Ziel.` : `Die ${groesste} ist schon das Ziel. Die anderen Zahlen müssen sich aufheben.`,
      },
      { titel: "Die ganze Rechnung", text: "So kommt das Ziel heraus.", rechnung: [`${schreibe(eine.text)} = ${ziel}`] },
    ],
    ueberraschung: `Von ${raum} möglichen Legungen ${loesungen.length === 1 ? "stimmt nur diese" : "stimmen nur zwei"}.`,
  });
}

function beliebig(rng: Rng): Draft {
  const { ziffern, ziel, wege } = zuerst(rng, ZIELE(), 2), eine = wege[0], wenige = eine.plus + eine.minus;
  const { teile, ...brett } = zeichenBrett({ ziffern, zeichen: ["+", "−"], ziel, beliebig: true }), groesste = (l: Legung) => Math.max(...l.zahlen);
  /** Anfang und größte Zahl, aber nie die ganze Rechnung */
  const tipp = (l: Legung) => (l.zahlen.length < 4 ? `Ein Weg beginnt mit der ${l.zahlen[0]}.`
    : `Ein Weg beginnt mit ${schreibe(l.text).split(" ").slice(0, 3).join(" ")}.${l.zahlen.indexOf(groesste(l)) > 1 ? ` Die größte Zahl darin ist die ${groesste(l)}.` : ""}`);
  const minus = (eine.text.match(/−\d+/g) ?? []).map((t) => t.slice(1)), plus = eine.zahlen.map(String).filter((z) => !minus.includes(z)), summe = (z: string[]) => z.reduce((s, x) => s + Number(x), 0);
  return knobelAufgabe({
    ...brett,
    frage: `Lege Plus und Minus zwischen die Ziffern, so oft du willst. Am Ende soll ${ziel} herauskommen. Bleibt eine Lücke leer, werden die Ziffern zu einer Zahl.`,
    loesung: zeichenLegung(brett.brett, eine.text),
    tipps: [
      `Lass ein paar Lücken leer. Welche große Zahl bringt dich in die Nähe von ${ziel}?`,
      "Fast am Ziel? Machst du aus einem + ein −, wird das Ergebnis kleiner, und zwar um das Doppelte der Zahl dahinter.",
      tipp(eine),
    ],
    tippJeLoesung: wege.map((l) => ({ loesung: zeichenLegung(brett.brett, l.text), tipp: tipp(l) })),
    weg: [
      { titel: "Sammeln", text: minus.length ? "Erst alles mit Plus zusammenzählen, dann alles mit Minus abziehen." : "Mit diesen Zahlen reicht das Zusammenzählen.", rechnung: minus.length ? [`${plus.join(" + ")} = ${summe(plus)}`, `${summe(plus)} − ${summe(minus)} = ${ziel}`] : [`${plus.join(" + ")} = ${ziel}`] },
      { titel: "Die ganze Rechnung", text: "So geht es zum Beispiel:", rechnung: [`${schreibe(eine.text)} = ${ziel}`] },
    ],
    ueberraschungen: [
      { text: `Es gibt ${wege.length} Wege. Mit weniger Zeichen als bei dir geht es nicht.`, wenn: [{ r: "hoechstens", wert: { m: "zeichen", teile }, ziel: wenige }] },
      { text: `Es gibt ${wege.length} Wege. Einer kommt mit nur ${wenige} Zeichen aus.` },
    ],
    weiterspielen: true,
  });
}

export const rechenzeichen = raetselBlock("knobel-rech-operatoren", (level: Level, rng: Rng) => (level === 3 ? beliebig(rng) : alleKarten(level, rng)));
