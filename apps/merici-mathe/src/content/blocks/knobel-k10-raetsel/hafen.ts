// knobel-per-hafen: Auslaufen! Jede Karte verschiebt alle späteren Abfahrten, und das Wasser wiederholt sich alle 12 Stunden.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { abfahrten, faehrt, type HafenBrett, komma, ladezeit, type Schiff, uhrzeit, wasser } from "@schule/luecken/src/content/knobel/art-hafen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, sample, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

/** Hochwasser/mittlerer Stand: Stunden, a = ab (mehr als), b = bis (weniger als), Meter ohne „,5“; nur Stunden = Pause */
const FUENF = eintraege(`6/5:3a4,6a4,1a4,2a6,6a6 4/5:4a4,1a5,6a4,4a5,3a6 6/5:1a6,6a4,2a4,5a4,4a4 4/5:6a4,3a4,3a5,4a6,2a5 6/5:4a5,2a5,1a4,6a4,5a4 5/6:4a5,1a6,3a6,6a5,4a7 7/5:6a4,2a6,4a4,5a5,1a4
  5/5:3a5,6a4,5a5,1a5,3a4 3/5:3a4,6a4,3a6,5a5,1a4 7/5:4a4,6a4,1a4,1a5,6a6 5/5:6a6,1a5,6a4,3a5,2a4 7/6:1a6,2a6,5a5,4a5,6a5 5/5:4a4,4a5,2a4,2a6,6a4 6/6:3a5,1a5,2a7,6a6,6a5
  6/6:4a5,2a6,3a6,3a5,6a5 4/5:4a5,2a4,5a4,1a5,6a4 6/5:2a6,3a4,6a6,1a5,6a4 6/6:6a5,2a6,1a5,6a7,3a5 7/5:2a4,2a5,6a4,5a5,3a4 4/6:5a6,1a5,2a6,4a5,6a5 3/5:4a5,2a4,2a5,4a4,6a4
  3/6:6a5,1a5,4a5,5a5,2a6 7/5:6a6,6a4,2a6,2a5,2a4 5/6:4a5,1a7,6a5,3a5,4a6 4/5:6a4,2a5,6a5,3a5,1a4 5/5:4a6,4a4,1a6,6a4,3a5 5/5:6a4,4a4,2a6,4a5,2a5 4/6:4a5,3a6,1a6,6a5,4a6
  4/6:3a5,5a7,6a5,2a6,2a5 5/6:1a6,4a5,6a5,3a7,4a6 6/6:4a5,6a5,5a6,1a6,2a6 6/5:6a4,6a5,3a6,2a4,1a4 4/5:2a4,3a5,1a4,6a4,6a5 4/6:2a7,6a5,2a5,3a5,5a6 5/6:4a7,2a5,6a5,2a7,4a6
  4/5:3a6,4a4,6a4,2a5,3a5 4/5:4a5,1a5,6a4,3a5,4a4 6/5:4a4,6a4,1a5,2a5,5a6 3/5:6a4,2a5,3a4,4a4,3a5 5/6:2a6,6a7,6a5,2a7,2a5 5/6:1a6,2a5,3a7,6a5,6a6 4/6:6a5,3a6,4a5,3a5,2a7
  6/5:2a4,3a5,4a4,6a4,3a6 5/5:4a5,4a4,6a4,1a6,3a5 6/6:4a6,6a5,2a5,1a6,5a5 4/6:6a5,2a5,5a6,2a6,3a7 4/5:3a5,5a5,2a5,6a4,2a4 5/5:6a4,6a6,2a5,2a4,2a6 3/6:3a5,4a5,2a7,6a5,3a7
  5/6:1a6,3a5,3a6,5a7,6a5 6/5:6a4,3a5,2a5,3a4,4a4 4/5:4a4,2a4,6a4,1a4,5a6 5/5:6a4,3a4,6a6,2a4,1a5 3/6:4a5,3a5,6a5,2a5,3a6 6/5:1a5,6a5,6a4,3a4,2a5 6/5:6a4,5a5,1a5,4a4,2a5
  3/6:2a7,2a5,6a5,4a5,4a6 5/5:3a6,1a5,3a4,5a6,6a4 5/6:1a5,3a7,3a5,6a5,5a5 4/6:2a5,5a6,1a5,6a5,4a7 6/6:6a5,6a7,3a5,1a6,2a6 4/6:6a5,5a5,1a6,4a6,2a5`);
const MASTEN = eintraege(`6/5:2a6,4a4,1a5,4b3,6b4,5a6 9/5:6a5,2b5,4b5,6a6,3a4,1a6 3/5:4a4,5a5,1a4,6b5,3b4,3a5 6/6:5a5,2a5,3b6,2b6,6a5,4a7 6/6:3b4,6a7,2a6,5b5,1a6,5a7 8/5:5a5,6a5,4a5,1b3,5b5,1a6
  9/5:6a6,4b3,1a5,3a6,4b4,4a4 8/5:3b3,5b5,4a5,6a5,3a6,1a4 9/6:2a6,4b4,4a6,3a6,4b5,5a7 9/6:4b4,2a6,2a7,4a6,4b5,6a6 10/5:5b3,4a6,3a6,5b4,2a5,3a4 0/5:2a6,5b4,4a6,2a4,5b5,4a5
  8/6:5b4,6a6,2a7,5a5,3b5,1a5 10/6:3a6,4b6,4a7,1a6,5b6,5a7 5/5:3b4,2a6,6b5,4a6,6a6,1a5 6/6:2b6,5b5,6a5,3a6,2a6,4a6 6/6:3a6,4a6,5a7,2a6,5b5,3b5 4/5:5b5,4a6,2a6,4b3,2a4,5a5
  5/5:1a4,6a6,6b4,5a5,3b4,1a6 1/5:3a5,5b4,2a4,5a6,5b3,2a6 6/6:2b5,6a7,6b5,3a6,1a6,4a6 1/5:3a4,4a4,5a4,5b3,1b5,4a5 7/6:4a6,4a5,3b4,5a6,2b6,4a7 5/6:3a7,2b4,3a5,5a7,6a5,3b6
  1/5:6b4,2b5,5a4,2a6,5a5,2a5 9/5:3a5,6a5,5a5,2a6,4b3,2b4 4/5:4a6,2b4,5b5,5a4,5a5,1a4 1/5:6a6,6a4,1b3,2a4,1a6,6b5 1/5:1a4,3a5,4a6,3b5,6b5,5a4 9/5:5a6,1a6,6b3,6a4,2a6,2b3
  11/5:6b5,2a6,1a4,4b4,5a6,4a6 3/5:4a5,2a6,2a4,5b5,4a6,5b4 6/6:3a6,5a7,3b4,4a5,5a6,2b5 4/5:3a4,5a4,3a5,2b5,4b5,5a5 0/6:1a7,2a7,4b5,6b6,5a6,4a5 0/5:1a6,3a5,3a6,6b3,3b4,6a5
  11/6:3b4,5a5,5a6,2a5,4b6,3a6 7/6:6a5,1a6,4b4,3b6,3a7,5a5 10/6:5b6,6b6,2a6,1a6,2a7,6a6 2/5:1a5,3a4,5a5,4a5,6b4,3b5 9/5:4a4,1a6,5a6,4a6,5b5,3b4 9/5:3a4,4a6,4a5,2b4,4a4,5b5
  6/5:4b4,1a4,2a6,5a5,5a6,5b3 2/6:5b5,6b4,3a5,1a7,5a7,2a6 10/5:1a4,6b4,6a6,3a6,2a6,4b3 9/6:4a5,3a7,1b6,5b6,4a7,5a5 11/5:6b4,4b5,6a4,3a6,2a6,1a5 10/6:3a7,4b6,2a7,1a5,6b5,6a6
  7/5:2a4,3b4,6a6,6b5,4a5,1a6 2/5:2b5,3a6,2a5,6a4,3a5,6b5 8/6:2a5,1b4,3a6,6a6,5b4,5a7 7/6:3a6,5b4,4a6,3a5,1b6,6a7 11/5:4a5,1a5,5a6,4b4,2b5,6a4 6/5:6a6,2a6,5a4,4b5,2b4,3a4
  4/6:1a7,3b5,5a6,4b6,5a5,4a7 3/6:3b5,1a5,6a5,4b5,6a6,2a5 6/5:5a6,1a6,3a5,6b3,4a5,3b5 3/6:4b5,4b4,6a7,3a5,4a7,1a6 5/6:6a6,3a6,3b4,1a7,5b4,4a6 0/6:5a6,4a7,6b5,1a6,4b4,2a5
  0/5:6b4,6a4,4b3,2a5,1a6,3a5 5/5:1a6,4a5,4b3,3a6,5a5,5b5`);
const NACHT = eintraege(`2/6:6a7,4b4,2b6,6b5,4a5,2,4a7 7/5:6b4,4a4,4b4,1a5,6b3,2,5a4 9/5:4a5,3b3,2b4,5a6,3,6a5,5b4 7/5:4a5,4b3,6b3,5a5,2,1b5,6a5 7/5:3,6b5,4a6,3b4,2a6,6a5,4b4
  9/6:6a7,3a7,6a6,4b5,2,3b5,4b6 2/5:6a6,1,5a4,6b3,3b4,5b3,2a4 4/5:5a5,3a6,4a5,5b5,4b3,6b3,1 4/6:5b6,6a5,6a7,4b4,3b4,1a6,3 5/5:3,6b4,4b3,3b3,6a6,5a5,1a5
  9/5:6a6,6b3,3b4,2,3a6,6a4,2b3 0/5:6b5,3,3a5,5a5,6a6,1b4,4b3 0/5:5b3,4b3,1,3a6,6a4,5a5,4b4 8/6:5a5,6a6,2,3b4,6b6,4a7,2b5 2/6:5b4,6b6,1,4b6,1a7,6a5,5a7
  0/6:3a6,2b4,5a6,3,4b4,5b4,6a5 7/5:5a4,5b3,6a6,3,1a5,5b4,3b3 0/6:3b5,3b6,5b6,5a7,4a6,2,6a6 4/5:5b4,1,2a6,6b4,5a6,6a5,3b3 1/6:5a5,3,5a7,6a6,1b5,4b4,4b6
  7/6:5b6,6b5,1a6,6b4,5a6,2a7,3 0/6:5a7,5b5,3b4,2a7,6a6,5b4,2 8/5:3b5,5b3,2,5a6,3a5,4b4,6a6 7/5:3b4,6b5,2a6,4a6,5a6,5b5,3 5/6:1a5,2,5b6,6b5,3a7,6a7,5b5
  9/5:3a5,4b4,3,6b3,2b3,6a6,4a6 10/5:5a6,3,5b4,3b5,2a6,6b3,4a6 9/6:3a7,3,3b4,4b4,3b5,6a5,6a6 4/6:6b5,2a6,3a5,5a6,4b4,2,6b6 9/6:5a6,4a6,1,3b4,5b4,6b6,4a7
  9/5:4a5,2,3b3,4b3,4a6,6a5,5b5 6/5:3,4a5,1a6,3a5,6b3,6b4,5b5 6/6:6b6,1,6b5,5a5,5a7,3b4,2a6 1/5:4a5,3b3,3a5,6b5,3,6a5,3b4 0/6:4b6,5a6,1b5,6a5,3,5b5,4a7
  11/5:6a5,3,2b4,4b3,4a6,6b3,3a6 4/6:5a6,2a7,5a5,6b5,1,4b5,5b5 10/5:2,5a5,6b3,6a4,3b4,1b5,5a6 8/5:5a6,3a6,2,6b5,2b5,6b3,4a5 6/5:3,6a5,5b3,5b4,5b5,1a5,3a6
  5/5:6b3,6b4,5a6,5b5,1,2a4,3a5 1/6:4a5,4b5,6b4,2a7,6b5,3a6,3 9/5:3,3a5,4b4,6a6,6b3,3a6,3b3 9/6:6a7,6a6,1,4a6,4b5,2b4,5b4 3/6:5b5,3a7,5a6,4b5,5b4,3,3a5
  7/5:5b4,4b4,6a4,5a6,5b3,2a4,1 7/5:4a5,2,3b4,6b3,5a6,3a6,5b5 6/6:1a6,6b6,4a5,4b4,6b5,4a7,3 1/6:5a6,4a6,2,2b6,5b4,4a7,6b4 5/5:3,6b4,3a6,5b3,5a5,5b5,1a6
  9/6:3a7,5a5,5b4,5b6,3b6,4a7,3 0/5:6a6,2b3,4b4,4a4,4a6,3,5b3 1/5:2a5,4b4,2,6a5,3b3,5a5,6b3 6/5:4b5,4a6,3b3,6b4,6a4,2a5,3 9/5:3b3,6a4,4a6,4b3,3a5,5b3,3
  7/5:4a6,2,6a5,2b4,6b3,2b3,6a4 7/5:4b5,6b4,3,4a5,3a6,5b3,3a5 1/6:6a6,1b6,4b6,5a5,1,6b6,5a7 6/5:4a6,5b5,2a4,5a5,2,6b5,4b3 11/6:5a6,2,5a7,2b6,6b4,4b6,4a6
  2/6:3,6b5,2b6,3b5,4a7,6a7,4a6 0/6:6b4,5b4,1b6,6a7,6a6,2a7,2`);
const NAMEN = ["Krabbe", "Seestern", "Möwe", "Delfin", "Hering", "Qualle", "Robbe"];

export function reihenfolgen(b: HafenBrett): number[][] {
  const out: number[][] = [], n = b.karten.length;
  const weiter = (f: number[], t: number) => {
    if (f.length === n) { out.push(f); return; }
    for (let k = 0; k < n; k++) if (!f.includes(k) && faehrt(b, b.karten[k], t + b.karten[k].stunden)) weiter([...f, k], t + b.karten[k].stunden);
  };
  weiter([], 0);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, level === 1 ? FUENF : level === 2 ? MASTEN : NACHT).split(":"), [hochwasser, mitte] = vorn.split("/").map(Number), roh = hinten.split(","), namen = sample(rng, NAMEN, roh.length);
  const karten = shuffle(rng, roh.map((t, i): Schiff => { const m = /^(\d)(?:([ab])(\d))?$/.exec(t)!; return m[2] ? { name: namen[i], stunden: Number(m[1]), art: m[2] === "a" ? "tief" : "mast", meter: Number(m[3]) + 0.5 } : { name: "Pause", stunden: Number(m[1]) }; }));
  const brett: HafenBrett = { art: "hafen", karten, hochwasser, mitte, ...(level > 1 ? { kurveBis: 12 } : {}) }, alle = reihenfolgen(brett), eigen = pick(rng, alle), ganz = ladezeit(brett), stand = (f: number[]) => ({ art: "hafen" as const, faecher: [f] });
  const schluss = level === 3 ? `${uhrzeit(ganz)} am nächsten Tag` : uhrzeit(ganz);
  // ein Schiff in der Mitte, das nicht in jeder Lösung zur selben Zeit fährt
  const zeitVon = (f: number[], k: number) => abfahrten(brett, f)[f.indexOf(k)], wann = (f: number[]) => { const mitten = f.slice(1, -1).filter((k) => karten[k].art), k = mitten.find((q) => !alle.every((g) => zeitVon(g, q) === zeitVon(f, q))) ?? mitten[0]; return `fährt das Schiff ${karten[k].name} um ${uhrzeit(zeitVon(f, k))}${zeitVon(f, k) >= 24 ? " am nächsten Tag" : ""}.`; };
  const drei = tippDrei(alle, eigen, stand, (f) => `In jeder Lösung ${wann(f)}`, (f) => `Bei einer Lösung ${wann(f)}`), passend = (k: Schiff) => { const t = Array.from({ length: ganz }, (_, i) => i + 1).filter((u) => faehrt(brett, k, u)), teile: string[] = []; for (let i = 0; i < t.length; ) { let j = i; while (t[j + 1] === t[j] + 1) j++; teile.push(j > i ? `${t[i]} bis ${t[j]}` : String(t[i])); i = j + 1; } return teile.join(", "); };
  const ab = abfahrten(brett, eigen);
  return knobelAufgabe({
    frage: `Ein Kran belädt ab 0 Uhr ein Schiff nach dem anderen. Jedes fährt ab, sobald es voll ist. Finde eine Reihenfolge, bei der ${level === 1 ? "alle genug Wasser haben" : "alle wegkommen"}.${level === 3 ? " Eine Pause ist auch dabei." : ""}`,
    regelzeile: level === 1 ? "„4 h“ ist die Ladezeit. „ab 4,5 m“ heißt, das Wasser muss tiefer als 4,5 m sein." : "„4 h“ ist die Ladezeit. „ab“ heißt, das Schiff braucht mehr Wasser. „bis“ heißt, sein Mast passt nur bei weniger Wasser unter die Brücke.",
    brett, regeln: [{ r: "hafen.alle" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      level === 1 ? "Welches Schiff hat die wenigsten passenden Uhrzeiten?" : level === 2 ? "Die Kurve geht nach 12 Uhr genauso weiter. Um 14 Uhr ist das Wasser so hoch wie um 2 Uhr." : "Alle 12 Stunden wiederholt sich das Wasser. Schreib zu jedem Schiff alle passenden Uhrzeiten auf.",
      `Denke vom Ende her. Die letzte Karte ist immer um ${schluss} fertig. Welche passt dort?`, drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Passende Stunden", text: `So viele Stunden nach 0 Uhr darf jedes Schiff fahren. ${karten.filter((k) => k.art).map((k) => `${k.name}: ${passend(k)}`).join(". ")}.` },
      { titel: "Anfang und Ende", text: `Die letzte Karte ist nach ${ganz} Stunden fertig, das Wasser ist dann ${komma(wasser(brett, ganz))} m tief. Von dort rückwärts bleiben nur wenige Schiffe übrig.` },
      { titel: "Reihenfolge", text: `${eigen.map((k, i) => `${karten[k].name} (${uhrzeit(ab[i])})`).join(", ")}.` },
    ],
    ueberraschung: level === 1 ? "Hier dauert es von Hochwasser zu Hochwasser genau 12 Stunden. Am Meer sind es etwa 12 Stunden und 25 Minuten." : level === 2 ? `Das letzte Schiff fährt bei jeder Reihenfolge um ${uhrzeit(ganz)}. Die Ladezeiten ergeben zusammen immer dasselbe.` : `Es gibt hier 5040 Reihenfolgen. Nur ${alle.length} davon gehen auf.`,
  });
}
export const hafen = raetselBlock("knobel-per-hafen", erzeuge);
