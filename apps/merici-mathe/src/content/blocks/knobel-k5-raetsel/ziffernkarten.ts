// knobel-zahl-ziffernkarten: aus Ziffernkarten zwei oder drei Zahlen legen, die so dicht wie möglich beieinander liegen.
import { knobelAufgabe, knobelRegel, legung, ziffernBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe, reihenfolgen } from "./suche";

const NEUN = [1, 2, 3, 4, 5, 6, 7, 8, 9], ZEHN = [0, ...NEUN];
const zahl = (ziffern: readonly number[]) => Number(ziffern.join(""));
const teilmengen = (werte: readonly number[], n: number): number[][] => (n === 0 ? [[]] : werte.flatMap((w, i) => teilmengen(werte.slice(i + 1), n - 1).map((rest) => [w, ...rest])));

/** zwei Zahlen aus allen Karten: kleinster Unterschied und alle Legungen dazu, [größere, kleinere] */
export const zweiZahlen = merke((karten: string): { kleinster: number; loesungen: [number, number][] } => {
  const ziffern = [...karten].map(Number), n = ziffern.length / 2;
  const alle = reihenfolgen(ziffern).map((r): [number, number] => [zahl(r.slice(0, n)), zahl(r.slice(n))]).filter(([a, b]) => a > b);
  const kleinster = Math.min(...alle.map(([a, b]) => a - b));
  return { kleinster, loesungen: alle.filter(([a, b]) => a - b === kleinster) };
});

/** drei dreistellige Zahlen: kleinster Abstand und alle Legungen dazu, der Größe nach. fest = diese Karte liegt vorn */
export const dreiZahlen = merke((fehlt: number, fest: number | null): { kleinster: number; loesungen: [number, number, number][] } => {
  const ziffern = ZEHN.filter((z) => z !== fehlt);
  let kleinster = Infinity, loesungen: [number, number, number][] = [];
  for (const [a, b, c] of teilmengen(ziffern.filter(Boolean), 3)) {
    if ((fest !== null && ![a, b, c].includes(fest)) || (c - a) * 100 - 99 > kleinster) continue;
    const rest = ziffern.filter((z) => z !== a && z !== b && z !== c);
    for (const [p, q, r, s, t, u] of reihenfolgen(rest)) {
      const klein = zahl([a, p, q]), gross = zahl([c, r, s]), abstand = gross - klein;
      if (abstand > kleinster) continue;
      if (abstand < kleinster) { kleinster = abstand; loesungen = []; }
      loesungen.push([klein, zahl([b, t, u]), gross]);
    }
  }
  return { kleinster, loesungen };
});

/** Karten, bei denen man vorn wirklich wählen muss */
export const KARTEN: Record<1 | 2, string[]> = {
  // mindestens zwei Ziffernpaare liegen so dicht beieinander wie sonst keine
  1: teilmengen(NEUN, 4).filter((k) => { const d = teilmengen(k, 2).map(([a, b]) => b - a), m = Math.min(...d); return d.filter((x) => x === m).length >= 2; }).map((k) => k.join("")),
  // mindestens drei Paare von Nachbarn
  2: teilmengen(NEUN, 6).filter((k) => k.filter((z) => k.includes(z + 1)).length >= 3).map((k) => k.join("")),
};
/** fehlende Ziffer, dazu (wenn nicht null) eine feste Karte, mit der der beste Abstand nicht mehr geht */
export const DREIER = merke(() => ZEHN.flatMap((fehlt): [number, number | null][] => {
  const ohne = dreiZahlen(fehlt, null).kleinster;
  return [[fehlt, null], ...NEUN.filter((f) => f !== fehlt && dreiZahlen(fehlt, f).kleinster > ohne).map((f): [number, number] => [fehlt, f])];
}));

const ziffernVon = (zahlen: readonly number[]) => [...zahlen.join("")];
const vorne = (zahlen: readonly number[]) => zahlen.map((z) => Math.floor(z / 10 ** (String(z).length - 1))).sort((a, b) => a - b);
const vornText = (v: readonly number[], mehrere: boolean) => `Vorn ${mehrere ? "könnten" : "liegen"} ${reihe(v.map((z) => `die ${z}`))}${mehrere ? " liegen" : ""}.`;

/** Die größte Karte liegt nicht vorn (dann steckt sie in der kleineren Zahl) */
knobelRegel("knobel-zahl-ziffernkarten.groessteHinten", (v, d) => (Number(d.karte) === v.wert(0) || Number(d.karte) === v.wert(Number(d.stellen)) ? "Die größte Karte liegt vorn." : null));

function zwei(level: 1 | 2, rng: Rng): Draft {
  const karten = pick(rng, KARTEN[level]), ziffern = [...karten].map(Number), stellen = level + 1, { kleinster, loesungen } = zweiZahlen(karten);
  const [gross, klein] = loesungen[0], [b, a] = [gross, klein].map((z) => Number(String(z)[0])), mehrere = new Set(loesungen.map((l) => vorne(l).join())).size > 1;
  const brett = ziffernBrett({ ziffern, zahlen: 2, stellen, kleinster }), rest = ziffern.filter((z) => z !== a && z !== b), hinten = (z: number) => reihe([...String(z).slice(1)]);
  return knobelAufgabe({
    ...brett,
    frage: `Lege aus allen ${level === 1 ? "vier" : "sechs"} Karten zwei ${level === 1 ? "zweistellige" : "dreistellige"} Zahlen. Ihr Unterschied soll so klein wie möglich sein.`,
    loesung: legung(brett.brett, ziffernVon([gross, klein])),
    tipps: [
      ...(level === 1
        ? ["Welche Karten entscheiden am meisten, ob zwei Zahlen dicht beieinander liegen: die vorderen oder die hinteren?", "Lege vorn zwei Karten hin, die dicht beieinander liegen. Probiere dann, welche Karte hinten zu welcher Zahl gehört."] as const
        : ["Vorn gibt es mehrere Nachbarpaare. Welche Karten bleiben dann jeweils für hinten übrig?", "Die größere Zahl soll hinten ganz klein sein, die kleinere Zahl hinten ganz groß. Welches Paar vorn lässt dir dafür die besten Karten?"] as const),
      level === 1 || mehrere ? vornText([a, b], mehrere) : `Die größere Zahl beginnt mit ${b}, die kleinere mit ${a}.`,
    ],
    ...(mehrere ? { tippJeLoesung: loesungen.flatMap((l) => [l, [l[1], l[0]]].map((z) => ({ loesung: legung(brett.brett, ziffernVon(z)), tipp: vornText(vorne(l), true) }))) } : {}),
    weg: [
      { titel: "Vorn", text: `Die vorderen Karten zählen am meisten. ${b - a === 1 ? `Vorn liegen die Nachbarn ${a} und ${b}.` : `Vorn liegen die ${a} und die ${b}, sie sind dicht beieinander.`}` },
      {
        titel: "Hinten",
        text: level === 1 ? "Die größere Zahl bekommt hinten die kleinste Karte, die übrig ist. Die kleinere Zahl bekommt die größte."
          : `Übrig sind ${reihe(rest)}. Die größere Zahl bekommt ${hinten(gross)}, die kleinere ${hinten(klein)}.`,
        rechnung: [`${gross} − ${klein} = ${kleinster}`],
      },
    ],
    ...(level === 1
      ? { ueberraschungen: [{ text: `Die ${Math.max(...ziffern)} ist deine größte Karte und steckt trotzdem in der kleineren Zahl.`, wenn: [{ r: "knobel-zahl-ziffernkarten.groessteHinten", karte: Math.max(...ziffern), stellen }] }] }
      : { ueberraschung: `Nur ${loesungen.length === 1 ? "eine" : loesungen.length} von 360 Legungen ${loesungen.length === 1 ? "hat" : "haben"} einen so kleinen Unterschied.` }),
  });
}

function drei(rng: Rng): Draft {
  const [fehlt, fest] = pick(rng, DREIER()), { kleinster, loesungen } = dreiZahlen(fehlt, fest);
  const brett = ziffernBrett({ ziffern: ZEHN.filter((z) => z !== fehlt), zahlen: 3, stellen: 3, kleinster, fest });
  // die Zahl mit der festen Karte steht oben
  const lagen = (l: readonly number[]) => reihenfolgen(l).filter((z) => fest === null || vorne([z[0]])[0] === fest).map((z) => legung(brett.brett, ziffernVon(z)));
  const gruppen = loesungen.filter((l, i) => loesungen.findIndex((q) => vorne(q).join() === vorne(l).join()) === i), [klein, , gross] = loesungen[0];
  return knobelAufgabe({
    ...brett,
    frage: `Lege aus allen neun Karten drei dreistellige Zahlen. Der Abstand zwischen der größten und der kleinsten soll so klein wie möglich sein.${fest === null ? "" : ` Die ${fest} liegt schon fest.`}`,
    loesung: lagen(loesungen[0])[0],
    tipps: [
      "Drei Zahlen, aber nur zwei zählen für den Abstand. Welche?",
      "Lege vorn drei Karten hin, die dicht beieinander liegen. Kümmere dich dann um die größte und die kleinste Zahl. Die mittlere nimmt, was übrig bleibt.",
      vornText(vorne(loesungen[0]), gruppen.length > 1),
    ],
    ...(gruppen.length > 1 ? { tippJeLoesung: gruppen.flatMap((l) => lagen(l).map((loesung) => ({ loesung, tipp: vornText(vorne(l), true) }))) } : {}),
    weg: [
      { titel: "Vorn", text: `Vorn liegen drei Karten, die dicht beieinander sind. Hier sind es ${reihe(vorne(loesungen[0]))}.` },
      { titel: "Hinten", text: "Die kleinste Zahl bekommt die größten übrigen Karten, die größte Zahl die kleinsten.", rechnung: [`${gross} − ${klein} = ${fmt(kleinster)}`] },
      { titel: "Die mittlere Zahl", text: "Sie nimmt die Karten, die übrig sind. Für den Abstand zählt sie nicht." },
    ],
    ueberraschung: "Vertausche in der mittleren Zahl die letzten zwei Karten. Der Abstand bleibt gleich.",
    weiterspielen: true,
  });
}

export const ziffernkarten = raetselBlock("knobel-zahl-ziffernkarten", (level: Level, rng: Rng) => (level === 3 ? drei(rng) : zwei(level, rng)));
