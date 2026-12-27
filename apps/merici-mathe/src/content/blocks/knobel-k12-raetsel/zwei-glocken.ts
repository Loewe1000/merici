// knobel-qlgs-parabel: Zwei Glocken. Jeder Griff bewegt beide Enden der Parabel, und zwar immer gleich stark. Wer seine Wirkung links und rechts kennt,
// kombiniert, statt zu tasten. Der Generator würfelt eine Kurve aus und behält sie, wenn man mit „immer ein bisschen näher“ hängen bleibt.
import { bruchText, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type GlockenBrett, glockenLoesungen, griffName, hoeheBei, staerkste, wirkung } from "@schule/luecken/src/content/knobel/art-glocken";
import { alsZahl, bruch, istGanz } from "@schule/luecken/src/content/knobel/bruch";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, randInt } from "../util-knobel5";
import { oft } from "./oft";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

// Stellen der Griffe, dahinter die der beiden Glocken; jede Lage gibt es auch gespiegelt
const LAGEN = [
  "12304 12305 23415 23416 24608 34516 34526 35719 45637 56748",
  "34617 46739 56739 23506 36709 46719 45728 34609 25608 24517 23608 34517 23508 35628 34709",
  "245617 234617 245709 356728 345728 246719 235708",
].map((z) => z.split(" ").map(ziffern));

/** Gerade durch alle Griffe (bzw. Parabel durch vier): dann wäre es kein echtes Biegen */
const zuFlach = (x: readonly number[], h: readonly number[]): boolean => { let d = h.map(Number); for (let j = 1; j < x.length; j++) d = d.slice(1).map((y, i) => (y - d[i]) / (x[i + j] - x[i])); return Math.abs(d[0]) < 1e-9; };
/** Kommt ans Ziel, wer immer den Griff um 1 verstellt, der beide Enden am nächsten bringt? */
function klettert(b: GlockenBrett): boolean {
  const w = b.glocken.map(([x]) => wirkung(b.griffe, x).map(alsZahl)), ab = (h: readonly number[]) => w.reduce((s, z, g) => s + Math.abs(z.reduce((t, y, i) => t + y * h[i], 0) - b.glocken[g][1]), 0);
  let h = b.start, da = ab(h);
  for (;;) {
    if (da < 1e-9) return true;
    const besser = h.flatMap((_, i) => [1, -1].map((d) => h.map((y, k) => (k === i ? y + d : y)))).filter((k) => k.every((y) => y >= 0 && y <= b.hoechstens)).map((k): [number, number[]] => [ab(k), k]).sort((p, q) => p[0] - q[0])[0];
    if (!besser || besser[0] >= da - 1e-9) return false;
    [da, h] = besser;
  }
}
function rohes(level: Level, rng: Rng): { brett: GlockenBrett; alle: number[][]; eigen: number[] } | null {
  const lage = pick(rng, LAGEN[level - 1]), n = lage.length - 2, um = coin(rng), g = um ? lage.slice(0, n).map((x) => 9 - x).reverse() : lage.slice(0, n), enden = um ? [9 - lage[n + 1], 9 - lage[n]] : lage.slice(n);
  const hoechstens = level === 1 ? 6 : 8, m = hoechstens / 2, eigen = g.map(() => randInt(rng, 0, hoechstens));
  if (zuFlach(g, eigen)) return null;
  const hoehen = enden.map((x) => hoeheBei(g, eigen, x));
  if (hoehen.some((h) => !istGanz(h) || h[0] < 0 || h[0] > 8)) return null;
  const brett: GlockenBrett = { art: "glocken", griffe: g, hoechstens, start: g.map((_, i) => (i === 1 ? m + 1 : m)), glocken: enden.map((x, i) => [x, hoehen[i][0]]) };
  const alle = glockenLoesungen(brett);
  if (alle.length > 3 || (level === 1 && alle.length < 2) || alle.some((l) => zuFlach(g, l) || l.reduce((s, y, i) => s + Math.abs(y - brett.start[i]), 0) <= 2) || klettert(brett)) return null;
  return { brett, alle, eigen };
}
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, alle, eigen } = oft(() => rohes(level, rng)), { griffe, glocken, hoechstens } = brett, [[l, hl], [r, hr]] = glocken;
  const drei = tippDrei(alle, eigen, (hoehen) => ({ art: "glocken", hoehen }), (h) => `Griff B steht auf der Höhe ${h[1]}.`, (h) => `Bei einer Lösung steht Griff B auf der Höhe ${h[1]}.`);
  const w = glocken.map(([x]) => wirkung(griffe, x)), biegen = griffe.map((x) => (x - l) * (r - x)), t = biegen.reduce(ggt), [griff, seite, viel] = staerkste(brett), betrag = bruchText([Math.abs(viel[0]), viel[1]]);
  return knobelAufgabe({
    frage: level === 3 ? "Durch die vier Griffe läuft ein Graph dritten Grades. Stell die Griffe so, dass er beide Glocken trifft." : "Durch die drei Griffe läuft eine Parabel. Stell die Griffe so, dass sie beide Glocken trifft.",
    regelzeile: `Die Griffe rasten auf ganzen Höhen von 0 bis ${hoechstens} ein.`,
    brett, regeln: [{ r: "glocken.getroffen" }], loesung: { art: "glocken", hoehen: eigen }, formeln: true, ablauf: { dauer: 1.8 },
    tipps: [
      "Beweg nur einen Griff um 1. Um wie viel wandern die beiden Enden? Wiederhole das beim nächsten Griff.",
      level === 1 ? "Denk dir die Gerade durch beide Glocken. Von ihr aus musst du biegen, ohne dass sich die Enden bewegen." : "Ein Griff wirkt immer gleich stark, egal wo die anderen stehen. Schreib seine Wirkung links und rechts auf und kombiniere.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Wirkung", text: "Ein Griff um 1 hoch verschiebt die Enden immer um dieselben Werte:", rechnung: griffe.map((_, i) => `Griff ${griffName(i)} links ${bruchText(w[0][i])}, rechts ${bruchText(w[1][i])}`) },
      level === 3 ? { titel: "Gleichungssystem", text: "Das ist ein Gleichungssystem mit zwei Gleichungen und vier Unbekannten. Es hat unendlich viele Lösungen, aber nur wenige mit ganzen Höhen im erlaubten Bereich." }
        : { titel: "Gerade und Biegung", text: `Biegt man die Gerade durch beide Glocken so, dass die Enden liegen bleiben, ändern sich die Griffe im Verhältnis ${biegen.map((b) => b / t).join(" : ")}. Die Gerade selbst hätte an den Griffen diese Höhen:`, rechnung: [griffe.map((x) => bruchText(bruch(hl * (r - x) + hr * (x - l), r - l))).join("; ")] },
      { titel: "Einstellung", text: "Diese Höhen passen:", rechnung: [eigen.map((h, i) => `${griffName(i)} = ${h}`).join(", ")] },
    ],
    ueberraschung: level === 1 ? "Durch beide Glocken gehen unendlich viele Parabeln. Erst die Griffe mit ihren ganzen Höhen lassen so wenige übrig."
      : level === 2 ? `Ein Kästchen am Griff bewegt hier ein Ende um bis zu ${betrag}. Darum sind Vorhersagen weit außerhalb der Messpunkte so unsicher.`
        : `Griff ${griffName(griff)} bewegt das ${seite ? "rechte" : "linke"} Ende ${betrag}-mal so weit wie sich selbst. Je höher der Grad, desto stärker schlagen die Enden aus.`,
  });
}
export const zweiGlocken = raetselBlock("knobel-qlgs-parabel", erzeuge);
