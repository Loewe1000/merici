// knobel-gl-fehler: Ein Hölzchen daneben. In einer Gleichung aus Hölzchen genau eins umlegen, dann stimmt sie.
import { bruch, bruchText } from "@schule/luecken/src/content/knobel";
import { holzLoesung, holzZuege, seitenBei, zeichenVon, type HolzgleichungStand } from "@schule/luecken/src/content/knobel/art-holzgleichung";
import { linearText } from "@schule/luecken/src/content/knobel/art-seiten";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";
import { formel, termAufgabe } from "./rechenkarten";

/** „Gleichung, gesuchte Lösung“; in Stufe 3 soll jede Zahl passen */
const LISTEN = [`5x+9=41 4 | 7x-4=58 6 | 5x+7=23 3 | 7x+5=89 9 | 9x+9=65 6 | 3x-3=19 4 | 7x+9=16 8 | 9x-3=33 6 | 5x+9=24 5 | 8x+3=51 9 | 5x+3=31 8 | 9x+3=13 1
  | 3x-3=78 9 | 8x+9=70 8 | 4x-6=29 6 | 7x+2=69 8 | 6x+7=79 8 | 8x-2=76 9 | 5x-6=37 5 | 7x-9=15 3 | 7x+5=76 1 | 9x+1=52 7 | 6x-8=40 9 | 9x-2=51 6
  | 6x+3=61 6 | 5x-6=71 1 | 3x-7=80 9 | 9x-7=35 7 | 8x-3=51 7 | 7x+3=58 5`, `6x-5=8x+5 5 | 8x-5=7x+5 -4 | 8x+8=5x-9 -4 | 3x+9=8x+3 -2 | 9x-3=6x-1 -1 | 7x-5=3x+9 2 | 9x+5=4x-7 2 | 3x-1=8x+5 1 | 3x-3=7x+8 6 | 5x+9=8x+1 -2
  | 7x+6=9x+3 9 | 9x-7=6x-6 -4 | 9x-7=6x+6 7 | 9x+5=6x-6 4 | 2x-9=6x-6 -1 | 2x+9=3x-9 6 | 6x-9=9x+3 6 | 3x+3=5x+9 2 | 8x-9=9x-6 9 | 6x-5=9x-3 -1
  | 4x-9=9x-3 -3 | 2x+9=8x-6 3 | 5x+3=6x-3 5 | 7x-8=3x-3 1 | 3x+3=6x-6 9 | 9x-7=8x+1 -4 | 2x+6=6x+9 -1 | 7x+5=8x-3 6 | 6x-3=2x-9 -2 | 9x+8=8x+5 -5`, `6·(x-5)=6x+54 | 9·(x+7)=3x+83 | 9·(x-2)=8x+18 | 8·(x-3)=9x+27 | 5·(x+6)=9x+64 | 8·(x-6)=8x-84 | 9·(x+3)=8x+81 | 8·(x-4)=9x-35 | 3·(x+8)=9x-72
  | 5·(x-3)=6x+18 | 9·(x-6)=3x-64 | 6·(x+9)=6x+16 | 5·(x+6)=8x+54 | 6·(x-3)=8x-19 | 5·(x-5)=9x+45 | 6·(x-6)=8x-35 | 8·(x+5)=6x-30 | 8·(x+9)=6x-72
  | 6·(x-6)=5x-30 | 9·(x+6)=8x+40 | 5·(x+6)=5x-38 | 9·(x-8)=5x-81 | 8·(x-9)=5x-81 | 6·(x+3)=6x+64 | 3·(x-6)=3x+19 | 7·(x-8)=7x+63 | 3·(x-6)=9x-45
  | 5·(x-8)=9x-81 | 8·(x-3)=9x-21 | 3·(x+3)=9x-27`].map((l) => l.split("|").map((s) => s.trim()));
const schreib = (kurz: string): string => kurz.replace(/-/g, "−").replace(/[+−=·]/g, " $& ");

const loesungen = merke((gleichung: string, x: number | null) => holzZuege(gleichung).filter(({ neu }) => { const l = holzLoesung(neu); return x === null ? l === "alle" : typeof l === "object" && l[0] === x && l[1] === 1; }));

/** Name eines Zeichens: „die Zahl vor dem x“, mit Seite, wenn es auf beiden Seiten etwas davon gibt */
function name(gleichung: string, i: number, level: Level): { wo: string; was: string } {
  const z = zeichenVon(gleichung), mitte = z.findIndex((q) => q.text === "="), rechts = i > mitte, seite = rechts ? z.slice(mitte + 1) : z.slice(0, mitte), k = rechts ? i - mitte - 1 : i, wo = level === 1 ? "" : rechts ? "rechts" : level === 3 ? "" : "links";
  if (seite[k].art === "rechen") return { wo, was: level === 3 && !rechts ? "das Zeichen in der Klammer" : "das Rechenzeichen" };
  const vor = seite[k - 1]?.art === "ziffer", nach = seite[k + 1]?.art === "ziffer", ziffer = vor ? "zweite Ziffer" : nach ? "erste Ziffer" : null;
  if (level === 1 && rechts) return { wo, was: ziffer ? `die ${ziffer} rechts` : "die Zahl rechts" };
  if (level === 3 && !rechts) return { wo, was: k === 0 ? "die Zahl vor der Klammer" : ziffer ? `die ${ziffer} in der Klammer` : "die Zahl in der Klammer" };
  if (seite[k + 1]?.text === "x") return { wo, was: "die Zahl vor dem x" };
  const art = level === 1 ? "hinter dem Rechenzeichen" : "ohne x";
  return { wo, was: ziffer ? `die ${ziffer} der Zahl ${art}` : `die Zahl ${art}` };
}
const gross = (t: string) => t[0].toUpperCase() + t.slice(1);

function erzeuge(level: Level, rng: Rng): Draft {
  const [kurz, x = null] = pick(rng, LISTEN[level - 1]).split(" ").map((t, i) => (i ? Number(t) : t)) as [string, number?], gleichung = schreib(kurz), alle = loesungen(gleichung, x), muster = alle[0], vorher = holzLoesung(gleichung), einer = alle.length === 1;
  const stand = (zug: number[]): HolzgleichungStand => ({ art: "holzgleichung", zug }), davor = x === null ? null : seitenBei(gleichung, bruch(x))!, danach = x === null ? null : seitenBei(muster.neu, bruch(x))!;
  const verrat = (zug: readonly number[]): string => {
    const [von, , nach] = zug, { wo, was } = name(gleichung, von, level), bei = einer ? "" : "Bei einer Lösung ";
    if (von === nach) return `${bei ? `${bei}ändert sich nur` : "Es ändert sich nur"}${wo ? ` ${wo}` : ""} ${was}.`;
    return bei ? `${bei}verliert ${wo ? `${wo} ` : ""}${was} ein Hölzchen.` : wo ? `${gross(wo)} verliert ${was} ein Hölzchen.` : `${gross(was)} verliert ein Hölzchen.`;
  };
  /** Seite der Gleichung am Anfang, Klammer aufgelöst */
  const vorn = (k: 0 | 1): string => { const b = seitenBei(gleichung, bruch(0))![k][0]; return formel(linearText(seitenBei(gleichung, bruch(1))![k][0] - b, b)); };
  // ausmultipliziert: das steht am Ende auf beiden Seiten
  const fertig = muster.neu.split(" = ")[1], geben = "Nur 6, 7, 8, 9 und Plus können ein Hölzchen an ein anderes Zeichen abgeben.";
  return termAufgabe({
    frage: x === null ? "Lege genau ein Hölzchen um, sodass die Gleichung für jede Zahl x stimmt." : `Lege genau ein Hölzchen um, sodass x = ${fmt(x)} die Lösung der Gleichung ist.`,
    regelzeile: "Die Ziffern sehen aus wie auf einer Digitaluhr. Aus einem Plus kann ein Minus werden und umgekehrt.",
    brett: { art: "holzgleichung", gleichung, probe: x === null ? [1, 2, 3] : [x] }, regeln: [{ r: "holz.lesbar" }, x === null ? { r: "holz.immer" } : { r: "holz.loesung", x }], loesung: stand(muster.zug), formeln: true, ablauf: { dauer: x === null ? 3 : 1.8 },
    tipps: [
      x === null ? "Löse die Klammer im Kopf auf. Wie viele x stehen links, wie viele rechts?" : `Setze ${fmt(x)} für x ein. Wie weit liegen links und rechts auseinander?`,
      x === null ? `Nach dem Auflösen der Klammer muss auf beiden Seiten dasselbe stehen. ${geben}` : `${geben} Manchmal wandert es auch innerhalb einer Ziffer.`,
      verrat(muster.zug),
    ],
    ...(einer ? {} : { tippJeLoesung: alle.map((l) => ({ loesung: stand(l.zug), tipp: verrat(l.zug) })) }),
    weg: x === null ? [
      { titel: "Klammer auflösen", text: `Links ergibt die Klammer am Anfang ${vorn(0)}, rechts steht ${vorn(1)}. Am Ende muss auf beiden Seiten dasselbe stehen.` },
      { titel: "Umlegen", text: `${verrat(muster.zug)} So passt es:`, rechnung: [muster.neu] },
      { titel: "Prüfen", text: `Links ergibt die Klammer aufgelöst ${formel(fertig)}. Dasselbe steht rechts.` },
    ] : [
      { titel: "Einsetzen", text: `Setze ${fmt(x)} für x ein. Links kommt ${bruchText(davor![0])} heraus, rechts ${bruchText(davor![1])}.` },
      { titel: "Umlegen", text: `${verrat(muster.zug)} Dann heißt die Gleichung:`, rechnung: [muster.neu] },
      { titel: "Prüfen", text: `Für x = ${fmt(x)} ergeben jetzt beide Seiten ${bruchText(danach![0])}.` },
    ],
    ueberraschung: x === null ? `Löst man die Klammer auf, steht auf beiden Seiten ${formel(fertig)}.` : typeof vorher === "object" ? `Ein einziges Hölzchen, und die Lösung springt von ${bruchText(vorher)} auf ${fmt(x)}.` : `Ein einziges Hölzchen, und aus ${vorher === "alle" ? "jeder Zahl" : "keiner Lösung"} wird genau eine Lösung.`,
    ...(alle.length > 1 && x === null ? { ueberraschung: "Löst man die Klammer auf, steht auf beiden Seiten dasselbe." } : {}),
  });
}
export const hoelzchen = raetselBlock("knobel-gl-fehler", erzeuge);
