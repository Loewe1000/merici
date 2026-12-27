// knobel-qwachs-verdopplung: Die Rutschpartie. Von a auf der Achse hoch zum Graphen, auf der Tangente hinunter zu a − f(a) : f′(a). e-Karten verschieben immer
// um dasselbe Stück, Potenzkarten nehmen die Stelle mal. Erzeugt: Karten und Start zufällig, alle Reihenfolgen durchsucht, das Ziel mit passend vielen Lösungen genommen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { RUTSCHEN, stellen, stelleText, type RutscheBrett, zahlTex } from "@schule/luecken/src/content/knobel/art-rutsche";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt, retry, sample, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reiheTex } from "./reihe";

const E = ["e^x", "e^(2x)", "e^(x/2)", "e^(x/3)", "e^(−x)", "e^(−2x)", "e^(−x/2)", "e^(−x/3)"], P = ["x²", "x³", "1/x", "1/x²"];
const WO = ["erster", "zweiter", "dritter", "vierter", "fünfter", "sechster"], tex = (k: string) => `$${RUTSCHEN[k].tex}$`;
/** so wirkt eine Karte, als Satz */
function wirkt(k: string): string {
  const { schub } = RUTSCHEN[k];
  if (schub) return `Mit ${tex(k)} geht es ${fmt(Math.abs(schub[0] / schub[1]))} nach ${schub[0] < 0 ? "links" : "rechts"}.`;
  return `Mit ${tex(k)} ${({ "x²": "kommt man zur halben Stelle", "x³": "kommt man zu $\\frac{2}{3}$ der Stelle", "√x": "dreht sich das Vorzeichen der Stelle um", "1/x": "kommt man zur doppelten Stelle", "1/x²": "kommt man zur 1,5-fachen Stelle" } as Record<string, string>)[k]}.`;
}

interface Lauf { w: number[]; ende: number[]; /** kleinste und größte Stelle unterwegs */ eng: boolean }
/** alle Reihenfolgen mit so vielen Karten, die für alle Kinder gehen */
export function laeufe(karten: readonly string[], plaetze: number, start: readonly number[]): Lauf[] {
  const wirkung = karten.map((k) => { const r = RUTSCHEN[k]; return { s: r.schub ? r.schub[0] / r.schub[1] : 0, f: r.faktor ? r.faktor[0] / r.faktor[1] : 1, nur: r.nur }; }), out: Lauf[] = [];
  const weiter = (w: number[], x: readonly number[], eng: boolean) => {
    if (w.length === plaetze) { out.push({ w, ende: [...x], eng }); return; }
    wirkung.forEach(({ s, f, nur }, k) => {
      if (w.includes(k) || (nur === "rechts" && x.some((a) => a < 1e-9)) || (nur === "nicht0" && x.some((a) => Math.abs(a) < 1e-9))) return;
      const neu = x.map((a) => a * f + s);
      weiter([...w, k], neu, eng && neu.every((a) => a > -9.6 && a < 13.1));
    });
  };
  weiter([], start, true);
  return out;
}
/** benachbarte e-Karten bzw. Potenzkarten dürfen vertauscht werden, das ist kein anderer Weg */
export function wegart(karten: readonly string[], w: readonly number[]): string {
  const teile: string[][] = [];
  w.forEach((k, i) => { const e = !!RUTSCHEN[karten[k]].schub; if (i && e === !!RUTSCHEN[karten[w[i - 1]]].schub) teile[teile.length - 1].push(karten[k]); else teile.push([karten[k]]); });
  return teile.map((t) => t.sort().join("+")).join(" ");
}

function rohes(level: Level, rng: Rng): { karten: string[]; start: number[]; ziel: number[]; loesungen: number[][] } | null {
  const potenzen = level === 1 ? randInt(rng, 2, 3) : level === 2 ? 2 : randInt(rng, 3, 4), plaetze = [4, 6, 5][level - 1], anzahl = [5, 6, 7][level - 1];
  const karten = shuffle(rng, [...sample(rng, P, potenzen), ...(level === 2 ? ["√x"] : []), ...sample(rng, E, anzahl - potenzen - (level === 2 ? 1 : 0))]);
  const a = randInt(rng, level === 3 ? 1 : 2, level === 3 ? 4 : 9), start = level === 3 ? [a, a + randInt(rng, 1, 6)] : [a];
  if (start.some((x) => x > 9)) return null;
  const alle = laeufe(karten, plaetze, start), nach = new Map<string, Lauf[]>();
  for (const l of alle) { const s = l.ende.map((x) => Math.round(x * 1e6)).join(";"); nach.set(s, [...(nach.get(s) ?? []), l]); }
  const gut = [...nach.values()].filter((g) => {
    const { ende } = g[0];
    if (g.length < 2 || g.length > (level === 3 ? 4 : 6) || !g.every((l) => l.eng) || ende.some((x) => Math.abs(x - Math.round(x)) > 1e-9 || Math.abs(x) > 9.1 || Math.round(x) === 0)) return false;
    // nicht der Reihe nach getippt, nicht zurück zum Start, wirklich verschiedene Wege; bei zwei Kindern ändert sich der Abstand
    if (g.some((l) => l.w.every((k, i) => k === i)) || (level === 1 && ende[0] < 0) || Math.abs(ende[0] - start[0]) < 1e-9 || new Set(g.map((l) => wegart(karten, l.w))).size < 2) return false;
    return level < 3 || Math.abs(Math.abs(ende[1] - ende[0]) - (start[1] - start[0])) > 1e-9;
  });
  if (!gut.length) return null;
  const g = pick(rng, gut);
  return { karten, start, ziel: g[0].ende.map((x) => Math.round(x)), loesungen: g.map((l) => l.w) };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { karten, start, ziel, loesungen } = retry(() => rohes(level, rng)), plaetze = [4, 6, 5][level - 1], brett: RutscheBrett = { art: "rutsche", karten, plaetze, namen: level === 3 ? ["Lea", "Ben"] : ["Lea"], start, ziel: ziel.map((z) => [z, 1]) };
  const eigen = pick(rng, loesungen), stand = (w: number[]) => ({ art: "rutsche" as const, faecher: [w] }), rest = (w: number[]) => karten.filter((_, k) => !w.includes(k)).map(tex).join(" und ");
  // Tipp 3: ein Platz, der in jeder Lösung gleich ist, sonst der erste
  const fest = [0, plaetze - 1].find((p) => loesungen.every((w) => karten[w[p]] === karten[eigen[p]])) ?? 0;
  const drei = level === 3 ? tippDrei(loesungen, eigen, stand, (w) => `Übrig bleiben ${rest(w)}.`, (w) => `Bei einer Lösung bleiben ${rest(w)} übrig.`)
    : tippDrei(loesungen, eigen, stand, (w) => `In jeder Lösung liegt ${tex(karten[w[fest]])} an ${WO[fest]} Stelle.`, (w) => `Bei einer Lösung liegt ${tex(karten[w[fest]])} an ${WO[fest]} Stelle.`);
  const orte = (i: number) => stellen(brett, start[i], eigen).map(stelleText).join("; "), abstand = [start[1] - start[0], Math.abs(ziel[1] - ziel[0])];
  return knobelAufgabe({
    frage: level === 3 ? `Lea steht bei ${start[0]}, Ben bei ${start[1]}. Lege fünf Rutschen für beide so, dass Lea bei ${fmt(ziel[0])} landet und Ben bei ${fmt(ziel[1])}.` : `Lea steht auf der x-Achse bei ${start[0]}. Lege ${level === 1 ? "vier" : "alle sechs"} Rutschen so, dass sie am Ende bei ${fmt(ziel[0])} landet.`,
    regelzeile: `Eine Rutsche führt hoch zum Graphen und auf der Tangente hinunter zur Achse.${level === 1 ? " Eine Karte bleibt übrig." : level === 3 ? " Zwei Karten bleiben übrig." : ""}`,
    brett, regeln: [{ r: "rutsche.ziel" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 1 ? 3.2 : 4 },
    tipps: [
      level === 3 ? "Lege eine einzelne Karte und schau auf den Abstand der beiden. Welche Karten ändern ihn, welche nie?" : "Lege e-Karten und Potenzkarten einzeln an verschiedene Stellen. Bei welchen Karten ist die Rutsche immer gleich weit?",
      level === 3 ? `Am Anfang sind die beiden ${abstand[0]} auseinander, am Ende ${abstand[1]}. Such zuerst die Karten, die genau das schaffen. Danach die Karten, die beide verschieben.` : "Schreib dir zu jeder Karte auf, was sie mit der Stelle macht: verschieben oder malnehmen. Danach suchst du die Reihenfolge.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Landestelle", text: "Die Tangente an der Stelle $a$ trifft die Achse hier.", rechnung: ["$a - \\frac{f(a)}{f'(a)}$"] },
      { titel: "Wirkung", text: karten.map(wirkt).join(" ") },
      ...(level === 3 ? [{ titel: "Abstand", text: `Der Abstand muss von ${abstand[0]} auf ${abstand[1]} kommen. Das schaffen nur Potenzkarten, die e-Karten verschieben beide gleich.` }] : []),
      { titel: "Reihenfolge", text: "Diese Reihenfolge passt.", rechnung: [`$${reiheTex(eigen.map((k) => RUTSCHEN[karten[k]].tex))}$`] },
      { titel: "Stellen", text: level === 3 ? "Oben stehen die Stellen von Lea, unten die von Ben." : "So geht es über die Achse.", rechnung: start.map((_, i) => `$${reiheTex(zahlTex(orte(i)).split("; "))}$`) },
    ],
    ueberraschung: level === 1 ? "Bei $e^x$ landet man immer genau 1 weiter links, egal wo man startet. Das schaffen nur $e^x$ und seine Vielfachen." : level === 2 ? "Mit $\\sqrt{x}$ landet man immer genau so weit auf der anderen Seite der 0, wie man vorher weg war." : "Nur Potenzkarten ändern den Abstand. Auf jeder e-Karte rutschen beide gleich weit, egal wo sie stehen.",
  });
}
export const rutschpartie = raetselBlock("knobel-qwachs-verdopplung", erzeuge);
