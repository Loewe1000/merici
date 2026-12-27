// knobel-sirup: Schorle nach Maß. Ganze Krüge zusammenkippen, bis die Mischung stimmt.
import { knobelAufgabe, type Stand } from "@schule/luecken/src/content/knobel";
import type { MischBrett } from "@schule/luecken/src/content/knobel/art-mischen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";

/** ein Krug: „25“ = 2 Gläser Sirup, 5 Gläser Wasser */
const liste = (text: string) => text.split("|").map((s) => s.trim());
const HALB = liste(`23 25 13 12 50 | 25 34 14 42 20 | 42 03 32 15 14 | 25 32 05 31 15 | 05 42 51 32 43 | 52 04 21 13 24 | 15 41 32 04 31 | 42 32 15 04 41 | 15 52 41 34 50
  | 21 25 13 32 14 | 42 34 41 12 20 | 15 20 41 31 52 | 15 21 05 42 32 | 24 21 52 04 13 | 51 50 24 32 13 | 12 23 41 04 24 | 42 34 12 41 51 | 52 42 15 41 20
  | 15 41 34 23 02 | 14 32 21 24 25 | 24 32 43 52 40 | 52 51 41 12 13 | 52 30 12 42 15 | 05 23 41 52 12 | 51 25 12 42 50 | 23 41 50 52 13 | 24 15 41 32 04
  | 31 42 25 14 04 | 31 14 15 25 32 | 40 24 32 43 41 | 32 13 15 25 21 | 24 51 05 32 13 | 34 25 05 31 51 | 52 13 04 43 15 | 30 52 13 23 51 | 13 41 50 32 15
  | 24 43 03 14 51 | 40 23 41 51 13 | 15 24 32 43 03 | 52 12 51 05 42`);
/** vorn das Rezept */
const REZEPT = liste(`2:3 14 21 22 52 12 50 | 3:2 14 33 20 11 41 15 | 2:1 24 50 52 43 33 25 | 2:3 13 21 42 22 34 20 | 2:3 20 24 52 31 32 25 | 1:2 32 13 41 02 43 21
  | 2:1 41 40 24 32 12 25 | 3:2 34 41 15 42 52 50 | 1:2 32 42 51 02 25 13 | 3:2 43 51 15 02 14 24 | 2:1 05 41 14 12 31 33 | 1:2 50 11 31 23 32 14
  | 2:1 14 34 15 40 22 51 | 3:2 11 51 43 20 23 24 | 3:2 41 52 13 03 33 21 | 3:2 15 14 52 31 13 23 | 2:3 42 13 32 05 25 51 | 3:2 51 50 23 25 22 15
  | 2:3 25 12 02 43 14 52 | 3:2 11 51 42 34 33 25 | 1:2 25 21 50 51 33 14 | 3:2 05 15 12 51 21 33 | 3:2 24 31 13 52 03 23 | 2:3 13 32 24 05 43 51
  | 3:2 14 42 43 31 41 02 | 3:2 05 31 41 42 13 34 | 3:2 41 42 25 33 51 15 | 3:2 21 02 31 51 24 23 | 2:1 14 11 32 02 51 22 | 2:1 15 30 11 51 22 14
  | 1:3 23 52 15 20 14 41 | 3:2 15 14 40 41 12 51 | 2:3 21 34 14 41 24 40 | 3:2 11 25 20 14 41 24 | 2:3 32 33 15 52 25 22 | 3:2 31 11 22 05 14 23
  | 2:3 14 33 22 42 15 02 | 3:2 43 42 34 41 12 05 | 2:3 03 42 25 31 14 51 | 2:3 04 25 51 22 43 14`);
const ZWEI = liste(`25 15 24 14 41 13 43 | 43 31 23 15 14 24 20 | 52 12 14 34 41 51 11 | 03 33 31 12 14 32 15 | 40 15 32 14 12 33 24 | 25 33 24 12 40 14 13
  | 42 41 14 25 15 30 13 | 25 34 51 22 21 13 14 | 13 05 31 32 42 24 33 | 40 52 31 51 15 33 34 | 43 24 05 15 34 33 21 | 23 14 43 52 15 12 21
  | 32 13 25 02 23 42 33 | 12 03 14 34 33 52 32 | 12 04 41 25 22 21 13 | 13 05 34 11 32 14 52 | 41 42 25 22 04 13 33 | 15 32 11 13 30 14 21
  | 02 42 23 51 33 12 52 | 13 41 32 15 11 21 05 | 15 22 42 52 43 25 05 | 23 20 42 25 52 32 21 | 31 30 24 22 23 33 52 | 50 12 25 23 51 43 52
  | 31 15 13 41 51 25 04 | 22 14 20 33 42 52 41 | 13 12 50 14 23 15 43 | 12 02 24 22 11 13 52 | 23 22 34 05 42 41 13 | 12 04 14 21 23 51 11
  | 20 23 31 52 15 42 32 | 52 51 14 41 25 42 31 | 02 13 15 23 42 21 24 | 43 11 41 52 24 51 02 | 13 34 42 41 23 05 22 | 50 51 12 22 25 41 14
  | 11 13 03 22 42 34 15 | 43 15 20 34 14 33 21 | 25 51 32 12 31 04 15 | 23 11 52 41 14 15 24`);

type Krug = [number, number];
const kruegeAus = (text: string): Krug[] => text.split(" ").map((k) => [Number(k[0]), Number(k[1])]);
const summe = (kruege: readonly Krug[], welche: readonly number[]): Krug => welche.reduce<Krug>(([s, w], k) => [s + kruege[k][0], w + kruege[k][1]], [0, 0]);
/** Auswahlen von Krügen mit der Mischung a : b; mit teilung müssen beide Teile passen, und Krug 0 ist immer dabei */
const passende = merke((text: string, a: number, b: number, teilung: boolean): number[][] => {
  const kruege = kruegeAus(text), alle = kruege.map((_, i) => i), out: number[][] = [];
  for (let maske = 1; maske < 2 ** kruege.length - (teilung ? 1 : 0); maske++) {
    if (teilung && !(maske & 1)) continue;
    const [s, w] = summe(kruege, alle.filter((i) => maske & (1 << i)));
    if (s * b === w * a) out.push(alle.filter((i) => maske & (1 << i)));
  }
  return out.sort((x, y) => x.length - y.length);
});
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
const krugText = ([s, w]: Krug) => `${s} Sirup und ${w} Wasser`;
const glaeser = (n: number) => (n === 1 ? "1 Glas" : `${n} Gläser`);

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, level === 1 ? HALB : level === 2 ? REZEPT : ZWEI), text = level === 2 ? eintrag.slice(4) : eintrag, kruege = kruegeAus(text), alle = kruege.map((_, i) => i), [ganzS, ganzW] = summe(kruege, alle), t = ggt(ganzS, ganzW);
  const [a, b]: Krug = level === 1 ? [1, 1] : level === 2 ? [Number(eintrag[0]), Number(eintrag[2])] : [ganzS / t, ganzW / t];
  const zwei = level === 3, loesungen = passende(text, a, b, zwei), rest = (l: readonly number[]) => alle.filter((i) => !l.includes(i)), muster = loesungen[0];
  const stand = (l: number[]): Stand => ({ art: "mischen", faecher: zwei ? [l, rest(l)] : [l] }), brett: MischBrett = { art: "mischen", kruege, schuesseln: zwei ? 2 : 1, ...(zwei ? {} : { rezept: [a, b] }) };
  /** die größten Krüge zuerst */
  const grosse = (l: readonly number[]) => [...l].sort((x, y) => kruege[y][0] + kruege[y][1] - kruege[x][0] - kruege[x][1]);
  const verrat = (l: number[]): string => {
    if (!zwei) return `Bei einer Lösung ist der Krug mit ${krugText(kruege[grosse(l)[0]])} dabei.`;
    const viele = l.length > rest(l).length ? l : rest(l), [x, y] = grosse(viele);
    return `Bei einer Lösung kommen der Krug mit ${krugText(kruege[x])} und der mit ${krugText(kruege[y])} in dieselbe Schüssel.`;
  };
  const [s, w] = summe(kruege, muster), plus = (l: readonly number[], was: 0 | 1) => `${l.map((k) => kruege[k][was]).join(" + ")} = ${summe(kruege, l)[was]}`;
  const zuVielS = muster.reduce((n, k) => n + Math.max(0, kruege[k][0] - kruege[k][1]), 0), saetze = [1, 2, 3].map((k) => `${k * a} und ${k * b}`);
  return knobelAufgabe({
    frage: level === 1 ? "Kippe einige der fünf Krüge in die Schüssel, sodass genau so viel Sirup wie Wasser darin ist."
      : level === 2 ? `Im Rezept ${a === 1 ? "kommen auf 1 Glas" : `kommen auf ${a} Gläser`} Sirup ${glaeser(b)} Wasser. Kippe Krüge in die Schüssel, bis die Mischung genau so ist.`.replace("kommen auf 2 Gläser Sirup 1 Glas", "kommt auf 2 Gläser Sirup 1 Glas")
        : "Kippe alle sieben Krüge in zwei Schüsseln. Beide sollen genau gleich schmecken.",
    brett, loesung: stand(muster), formeln: true,
    regeln: [zwei ? { r: "mischen.gleich" } : { r: "mischen.rezept", sirup: a, wasser: b }],
    regelzeile: "Krüge werden immer ganz ausgekippt.",
    ablauf: { dauer: 2 },
    tipps: [
      ...(level === 1 ? ["In welchen Krügen ist mehr Sirup, in welchen mehr Wasser? Wie viele Gläser mehr sind es?", "3 Gläser Wasser zu viel brauchen 3 Gläser Sirup zu viel."] as const
        : level === 2 ? ["Welche Mengen Sirup und Wasser passen zum Rezept? Finde mehrere.", `Zusammen müssen es ${a + b}, ${2 * (a + b)}, ${3 * (a + b)} … Gläser sein. Welche Krüge ergeben so eine Zahl?`] as const
          : ["Die Schüsseln müssen nicht gleich voll sein. Es kommt nur auf den Geschmack an.", "Kippe in Gedanken alles zusammen. Wie viel Sirup und wie viel Wasser wäre das?"] as const),
      verrat(muster),
    ],
    tippJeLoesung: loesungen.flatMap((l) => [{ loesung: stand(l), tipp: verrat(l) }, ...(zwei ? [{ loesung: stand(rest(l)), tipp: verrat(l) }] : [])]),
    weg: level === 1
      ? [
        { titel: "Was ist zu viel?", text: `Vergleiche in jedem Krug. Bei dieser Lösung ${zuVielS === 1 ? "ist" : "sind"} insgesamt ${glaeser(zuVielS)} Sirup zu viel und genauso ${glaeser(zuVielS)} Wasser zu viel.` },
        { titel: "Das gleicht sich aus", text: `${muster.length} Krüge ergeben ${s} Gläser Sirup und ${w} Gläser Wasser.`, rechnung: [plus(muster, 0), plus(muster, 1)] },
      ]
      : level === 2
        ? [
          { titel: "Passende Mengen", text: `Sirup und Wasser müssen ${saetze.join(" oder ")} Gläser sein, oder noch mehr davon.` },
          { titel: "Alle Gläser zählen", text: `Zusammen ist die Zahl durch ${a + b} teilbar.`, rechnung: [`${muster.map((k) => kruege[k][0] + kruege[k][1]).join(" + ")} = ${s + w}`] },
          { titel: "Nachrechnen", text: `Darin sind ${s} Gläser Sirup und ${w} Gläser Wasser.`, rechnung: [plus(muster, 0), plus(muster, 1)] },
        ]
        : [
          { titel: "Alles zusammen", text: `Alle Krüge zusammen haben ${ganzS} Gläser Sirup und ${ganzW} Gläser Wasser. Das ist die Mischung ${a} : ${b}.` },
          { titel: "Beide Schüsseln", text: `Schmecken beide gleich, dann schmecken sie auch wie alles zusammen. Jede Schüssel braucht also ${a} : ${b}.` },
          { titel: "Eine Schüssel füllen", text: `Diese Krüge passen: ${muster.map((k) => krugText(kruege[k])).join("; ")}. Der Rest passt dann von selbst.`, rechnung: [plus(muster, 0), plus(muster, 1)] },
        ],
    ueberraschung: zwei ? "Beide Schüsseln schmecken wie alle Krüge zusammen. Anders geht es gar nicht." : "Kein einziger Krug hatte für sich die richtige Mischung.",
  });
}

export const schorle = raetselBlock("knobel-sirup", erzeuge);
