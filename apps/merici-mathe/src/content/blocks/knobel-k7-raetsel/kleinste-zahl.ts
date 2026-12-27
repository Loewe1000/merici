// knobel-rat-kleinste: Duell um die kleinste Zahl. Rechenkarten so ordnen, dass man tiefer landet als der Computer.
import { bruchrechnen, legung } from "@schule/luecken/src/content/knobel";
import { rechenlauf, saeulenBrett } from "@schule/luecken/src/content/knobel/bild-rechenreihe";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke, reihenfolgen } from "../knobel-k5-raetsel/suche";
import { formel, kartenText, termAufgabe } from "./rechenkarten";

/** „Anfang, Ergebnis des Computers, Decke: Karten“ */
const LISTEN = [`-3 -3: -6 -9 *-3 *2 | -5 -66: +6 -7 *-2 *-3 | 6 -39: -3 -9 *-2 *2 | -2 -45: +3 -6 *-3 *-2 | 1 -8: +4 -3 *-3 *-2 | -2 -2: -4 -3 *-2 *2
  | -4 -38: +4 -3 *-2 *-3 | -4 -9: +9 -6 *-1 *3 | -5 13: +5 -7 *-2 *3 | 6 -71: -3 -8 *-3 *3 | -1 -30: +6 -5 *-3 *3 | 5 9: +4 -2 *-3 *-1
  | -1 -15: -6 -9 *-3 *2 | 4 -21: +6 -7 *-1 *2 | 5 -32: -2 -8 *-2 *2 | 6 5: +5 -6 *-3 *-2 | -4 -3: +6 -7 *-1 *3 | 2 -36: +6 -9 *-2 *-3
  | 6 -76: +2 -8 *-3 *3 | 6 -90: +5 -3 *-3 *3 | 0 -24: +9 -3 *-1 *3 | 0 -25: +2 -9 *-3 *-1 | 1 -35: +7 -8 *-2 *-3 | 3 -39: +5 -6 *-3 *2
  | -3 3: -2 -9 *-2 *3 | -4 -21: +5 -8 *-2 *-1 | -5 -4: +9 -7 *-3 *2 | -6 17: -3 -2 *-2 *2 | -4 15: -2 -5 *-3 *2 | 3 -18: -3 -2 *-1 *3`, `-2 -27: +4 -9 *-1 *-2 +3 | -1 -39: +5 -9 *-3 *-1 +4 | -2 -43: +8 -4 -3 *-3 *2 | 2 -32: +6 -5 -3 *-1 *3 | 0 -23: +3 -5 -8 *-1 *2
  | 4 -27: +9 -7 *-3 *-1 -3 | -4 -44: +8 +6 -4 *-2 *2 | -6 -41: +9 -8 *-1 *-2 +4 | -3 -6: +2 -6 -4 *-2 *2 | 6 -44: +4 -9 *-3 *-2 -5
  | 5 -119: +6 +8 -5 *-2 *3 | 1 -80: +4 +8 -2 *-3 *2 | -5 -100: +8 -9 *-3 *-1 *2 | -4 -114: +5 -7 *-1 *-3 *3 | -6 -48: +4 -3 *-1 *-3 +9
  | 3 -110: +3 +6 -2 *-3 *3 | 1 -38: +3 -6 -8 *-3 *2 | 3 -91: +6 +5 -7 *-2 *3 | 3 -52: +8 -9 *-3 *-1 *2 | -3 -13: +4 +3 -5 *-1 *2
  | -3 -48: +3 -4 *-1 *-2 *3 | 3 -40: +9 -7 *-3 *-2 +2 | -6 -72: +5 -4 *-2 *-3 -2 | -2 -28: +4 -7 -9 *-3 *2 | 4 -31: +4 -8 *-3 *-2 +5
  | -4 -75: +9 -4 *-1 *-2 *3 | 2 -57: +3 -6 *-3 *-2 *2 | 2 -70: +2 -6 *-2 *-3 -8 | -6 -102: +5 -2 *-2 *-3 -9 | -1 -34: +5 -8 *-2 *-1 -7`, `-4 -112 25: +6 -7 +8 *-2 *-3 *2 | -3 -94 30: +8 -4 -6 *-2 *-2 *2 | 2 -56 25: +6 -8 -4 *-2 *-2 *2 | -4 -102 30: +6 -5 -9 *-2 *-2 *2
  | -2 -86 20: +6 -5 +7 *-2 *-3 *2 | -1 -102 25: +9 -7 +4 *-2 *-3 *2 | -6 -104 30: +8 -6 -3 *-2 *-2 *2 | -5 -71 20: +9 -8 +6 *-2 *-2 *2
  | -4 -78 25: +7 -8 +2 *-2 *-2 *2 | -5 -67 20: +4 -3 +7 *-2 *-2 *2 | -3 -77 25: +6 -3 -7 *-2 *-2 *2 | 0 -53 20: +3 -8 +5 *-2 *-2 *2
  | -2 -95 30: +9 -6 -5 *-2 *-2 *2 | -5 -77 25: +9 -8 +7 *-2 *-2 *2 | -5 -76 25: +5 -8 +3 *-2 *-2 *2 | -6 -94 25: +4 -6 -3 *-2 *-2 *2
  | -6 -67 20: +5 -3 +4 *-2 *-2 *2 | -6 -70 20: +6 -3 +5 *-2 *-2 *2 | -3 -64 20: +6 -7 +5 *-2 *-2 *2 | -5 -86 25: +9 -7 +4 *-2 *-2 *2
  | 1 -51 20: +4 -7 +9 *-2 *-2 *2 | -5 -86 25: +9 -6 -4 *-2 *-2 *2 | -5 -78 20: +9 -7 -3 *-2 *-2 *2 | -4 -103 20: +9 -5 +4 *-2 *-3 *2
  | -2 -102 20: +8 -6 -7 *-2 *-3 *2 | -3 -102 20: +8 -5 -6 *-2 *-3 *2 | -4 -130 25: +8 -6 -9 *-2 *-3 *2 | 2 -86 20: +9 -8 -4 *-2 *-3 *2
  | -5 -81 25: +7 -5 +2 *-2 *-2 *2 | -4 -100 20: +8 -9 +7 *-2 *-3 *2`].map((l) => l.split("|").map((s) => s.trim()));

const rechne = (z: number, k: string): number => { const n = Number(k.slice(1)); return k[0] === "+" ? z + n : k[0] === "-" ? z - n : z * n; };
/** tiefste Zahl und alle Reihenfolgen dorthin */
const tiefste = merke((start: number, karten: string, decke: number | null): { beste: number; reihen: string[][] } => {
  let beste = Infinity, reihen: string[][] = [];
  for (const r of new Map(reihenfolgen(karten.split(" ")).map((q) => [q.join(" "), q])).values()) {
    let z = start;
    if (!r.every((k) => { z = rechne(z, k); return decke === null || z <= decke; })) continue;
    if (z < beste) { beste = z; reihen = [r]; } else if (z === beste) reihen.push(r);
  }
  return { beste, reihen };
});
const kippt = (k: string) => k.startsWith("*-");

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, text] = pick(rng, LISTEN[level - 1]).split(":").map((t) => t.trim()), [start, computer, decke = null] = kopf.split(" ").map(Number) as [number, number, number?], { beste, reihen } = tiefste(start, text, decke), muster = reihen[0], karten = text.split(" ").map(kartenText);
  const werte = muster.reduce<number[]>((l, k) => [...l, rechne(l[l.length - 1], k)], [start]), tief = Math.min(beste, computer), brett = saeulenBrett(karten, { start, computer, tief, hoch: Math.max(decke === null ? 0 : decke * 1.3, computer * 1.25, -tief * 0.22, ...werte.map((w) => w * 1.15)), ...(decke === null ? {} : { decke }) });
  const zuletzt = muster.map(kippt).lastIndexOf(true), schon = muster.slice(0, zuletzt).some(kippt), mal = karten.find((k) => /^· \d/.test(k)), zwei = (r: readonly string[]) => `„${formel(kartenText(r[0]))}“ und „${formel(kartenText(r[1]))}“`;
  const verrat = (r: readonly string[]) => `${reihen.length > 1 ? "Eine der tiefsten Reihenfolgen" : "Die tiefste Reihenfolge"} beginnt mit den Karten ${zwei(r)}.`, tipps3 = [...new Map(reihen.map((r) => [verrat(r), r])).values()].slice(0, 8);
  return termAufgabe({
    frage: `Starte bei ${fmt(start)} und lege alle ${["vier", "fünf", "sechs"][level - 1]} Karten in eine Reihenfolge. Der Computer kommt damit bis ${fmt(computer)}. Lande noch tiefer.`,
    ...(decke === null ? {} : { regelzeile: `Zwischendurch darf die Zahl nie größer als ${decke} sein.` }),
    brett, regeln: [...(decke === null ? [] : [{ r: "reihe.decke", start, decke }]), { r: "reihe.tiefer", start, computer }], loesung: legung(brett, muster.map(kartenText)), formeln: true, weiterspielen: true, ablauf: { dauer: 2.8, wann: "geloest" },
    tipps: [
      ["Was macht eine Malkarte mit negativer Zahl aus einer großen Zahl? Und aus einer kleinen?", "Achte auf die Malkarten mit negativer Zahl. Was passiert dort mit deiner Zahl?", `Wo stößt deine Zahl an die ${decke}? Welche Karte könntest du vorher legen?`][level - 1],
      level === 3 && mal ? `Unter 0 macht „${formel(mal)}“ deine Zahl kleiner. Über 0 bringt die Karte dich nur schneller an die Grenze.`
        : schon ? "Vor der letzten negativen Malkarte brauchst du eine große Zahl. Geh dafür erst weit unter 0."
          : werte[zuletzt] <= 0 ? "Unter 0 wirft dich die negative Malkarte nach oben. Lege sie, solange deine Zahl nahe bei 0 ist."
            : zuletzt === 0 ? "Kippe die Zahl sofort unter 0. Dort macht eine positive Malkarte sie noch kleiner." : "Werde zuerst größer. Die negative Malkarte kippt die Zahl dann weit unter 0.",
      verrat(muster),
    ],
    ...(tipps3.length > 1 ? { tippJeLoesung: tipps3.map((r) => ({ loesung: legung(brett, r.map(kartenText)), tipp: verrat(r) })) } : {}),
    weg: [
      { titel: "Zwei Arten von Malkarten", text: "Ist deine Zahl positiv, führt eine negative Malkarte weit unter 0. Unter 0 macht eine positive Malkarte deine Zahl noch kleiner." },
      { titel: "Tiefer geht es nicht", text: "Von der Startzahl bis zum Ende:", rechnung: [rechenlauf(start, muster.map(kartenText)).map((z) => bruchrechnen.bruchText(z)).join(" → ")] },
    ],
    ueberraschungen: [{ text: `Tiefer als ${fmt(beste)} geht es mit diesen Karten nicht.`, wenn: [{ r: "reihe.beste", start, beste }] }, { text: `Es geht sogar noch tiefer, bis ${fmt(beste)}.` }],
    ueberraschung: `Tiefer als ${fmt(beste)} geht es mit diesen Karten nicht.`,
  });
}
export const kleinsteZahl = raetselBlock("knobel-rat-kleinste", erzeuge);
