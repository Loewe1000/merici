// knobel-k11-umkehr: Der Laserstrahl. Ein Strahl springt zwischen Graph und Diagonale hin und her. Ein Punkt in Spalte a auf Höhe b schickt ihn von a nach b.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type LaserstrahlBrett, type LaserstrahlStand, strahlweg } from "@schule/luecken/src/content/knobel/art-laserstrahl";
import type { Level, Rng } from "../../types";
import { merke } from "../knobel-k5-raetsel/suche";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { teilTipp } from "../knobel-k10-raetsel/teil-tipp";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";

/** Zahl der Spalten, größter Höhenunterschied, feste Punkte (Spalte, Höhe) */
const RAETSEL: Record<Level, string> = {
  1: `
    632645, 736472, 731261, 632453, 633462, 731346, 6331, 731336, 633661, 731562, 633546, 732741, 631625, 633446, 733152, 633542, 632532, 734254, 731653,
    831548, 734364, 631436, 736174, 631463, 635465, 834286, 833487, 8367, 833287, 631423, 834287, 731524, 633453, 733772, 632554, 6312, 733562, 734153,
    832653, 6345, 632342, 633654, 631326, 634352, 835264, 832775, 731362, 732543`,
  2: `
    835471, 8217, 834571, 7261, 735263, 731637, 7272, 832681, 833582, 826273, 732753, 7337, 731752, 823671, 834582, 721763, 8316, 7252, 7352, 7361,
    831782, 725271, 8271, 733462, 822836, 723572, 831661, 732751, 731725, 723671, 721725, 824562, 733652, 823762, 8338, 833845, 722536, 735361, 8226,
    733672, 7263, 822854, 7316, 834562, 721627, 831627, 831645, 8362`,
  3: `
    635364, 8337, 734264, 837382, 6325, 734165, 731326, 832167, 632145, 732145, 832463, 832336, 733547, 832642, 835873, 833264, 733746, 832652, 732462,
    736371, 834758, 834576, 6351, 833285, 731774, 835786, 7317, 8347, 8383, 731423, 831632, 833751, 7352, 731264, 8363, 831365, 833157, 734552, 833241,
    732475, 834264, 832375, 833662, 735163, 8381, 834165, 834863, 734775`,
};

/** alle Lösungen: jede Höhe genau einmal, nie zu steil, Spalte für Spalte */
const suche = merke((json: string): number[][] => {
  const b = JSON.parse(json) as LaserstrahlBrett, n = b.spalten, out: number[][] = [], h: number[] = [], fest = new Map(b.naegel);
  const passt = () => { const runden = b.runden === "alle" ? n : b.runden; return b.runden === "alle" ? strahlweg(h, 1, n).indexOf(1, 1) === n : h.every((_, i) => strahlweg(h, i + 1, runden).at(-1) === i + 1); };
  const rec = (a: number) => {
    if (a > n) { if (passt()) out.push([...h]); return; }
    const da = fest.get(a), davor = h[a - 2];
    for (let x = da ?? Math.max(1, (davor ?? 1) - (a > 1 ? b.schritt : 0)); x <= (da ?? (a > 1 ? Math.min(n, davor + b.schritt) : n)); x++) {
      if (h.includes(x) || (a > 1 && Math.abs(x - davor) > b.schritt) || (b.runden === 2 && x < a && h[x - 1] !== a)) continue;
      h.push(x); rec(a + 1); h.pop();
    }
  };
  rec(1);
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const [n, schritt, ...rest] = ziffern(pick(rng, RAETSEL[level].trim().split(/,\s+/))), dreh = coin(rng), d = (x: number) => (dreh ? n + 1 - x : x);
  const naegel = Array.from({ length: rest.length / 2 }, (_, i): [number, number] => [d(rest[2 * i]), d(rest[2 * i + 1])]).sort((a, b) => a[0] - b[0]);
  const brett: LaserstrahlBrett = { art: "laserstrahl", spalten: n, schritt, naegel, runden: level === 1 ? "alle" : level }, alle = suche(JSON.stringify(brett)), eigen = pick(rng, alle);
  const stand = (hoehen: number[]): LaserstrahlStand => ({ art: "laserstrahl", hoehen }), fest = new Set(naegel.map((p) => p[0])), drei = teilTipp(rng, alle, eigen, stand, (l) => l.flatMap((h, i) => (fest.has(i + 1) ? [] : [`liegt der Punkt in Spalte ${i + 1} auf Höhe ${h}`])));
  const [a, b] = pick(rng, naegel), kreise = level === 1 ? [strahlweg(eigen, 1, n)] : eigen.flatMap((_, i) => { const w = strahlweg(eigen, i + 1, level); return Math.min(...w) === i + 1 ? [w] : []; });
  const echte = kreise.filter((k) => new Set(k).size > 1), allein = kreise.filter((k) => new Set(k).size === 1).map((k) => k[0]);
  return knobelAufgabe({
    frage: level === 1 ? "Setze je Spalte einen Punkt, sodass der Strahl ab Spalte 1 jede Spalte genau einmal besucht und zurückkehrt."
      : `Setze in jede Spalte einen Punkt. Egal in welcher Spalte der Strahl startet: Nach ${level === 2 ? "zwei" : "drei"} Runden soll er wieder dort sein.`,
    regelzeile: `Eine Runde: senkrecht zum Graphen, waagerecht zur Diagonalen. Dort beginnt die nächste. Nachbarhöhen: höchstens ${schritt} Unterschied.`,
    brett, regeln: [{ r: "laserstrahl.heim" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 1 ? 3.6 : 2.4 },
    tipps: [
      `${naegel.length > 1 ? "Ein" : "Der"} feste${naegel.length > 1 ? "r" : ""} Punkt schickt den Strahl von Spalte ${a} in Spalte ${b}. ${level === 1 ? "Was passiert, wenn zwei Punkte gleich hoch liegen?" : level === 2 ? `Wohin muss Spalte ${b} ihn schicken?` : "Wo muss er nach der zweiten Runde sein, damit die dritte passt?"}`,
      level === 1 ? `Jede Höhe kommt genau einmal vor. Schreib den Weg als Kette auf. Diese Stücke stehen fest:\n${naegel.map(([x, y]) => `${x} → ${y}`).join(", ")}`
        : level === 2 ? "Zu jedem Punkt $(a \\mid b)$ gehört der Punkt $(b \\mid a)$, sein Spiegelbild an der Diagonalen. Nur Punkte auf ihr brauchen keinen Partner."
          : "Immer drei Spalten bilden einen Kreis: von $a$ nach $b$, von $b$ nach $c$, von $c$ nach $a$. Nur Punkte auf der Diagonalen kommen allein aus.",
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Jeder Punkt ist eine Weiche", text: `Liegt der Punkt in Spalte $a$ auf Höhe $b$, dann springt der Strahl von Spalte $a$ in Spalte $b$. ${level === 1 ? "Gesucht ist ein einziger Kreis durch alle Spalten." : level === 2 ? "Gesucht sind Paare, die sich gegenseitig zurückschicken. Einzelne Punkte dürfen auf der Diagonalen liegen." : "Gesucht sind Dreierkreise. Einzelne Punkte dürfen auf der Diagonalen liegen."}` },
      { titel: "Und nirgends zu steil", text: `Nachbarspalten dürfen sich nur um höchstens ${schritt} unterscheiden. Das passt mit diesen Höhen, von Spalte 1 bis ${n}:`, rechnung: [`$${eigen.join("; ")}$`] },
      { titel: "So läuft der Strahl", text: allein.length ? `${allein.length > 1 ? "Die Spalten" : "Spalte"} ${allein.join(" und ")} ${allein.length > 1 ? "schicken" : "schickt"} ihn zu sich selbst zurück. Sonst gilt:` : "Von Spalte zu Spalte:", rechnung: echte.map((k) => k.join(" → ")) },
    ],
    ueberraschung: level === 1 ? "Jede Höhe kommt genau einmal vor. Darum gibt es eine Umkehrfunktion, und der Strahl könnte denselben Weg rückwärts laufen."
      : level === 2 ? "Deine Punkte sind ihr eigenes Spiegelbild an der Diagonalen. So eine Funktion ist ihre eigene Umkehrfunktion." : "Zwei Runden machen hier eine Runde rückgängig. Darum ist $f(f(x))$ die Umkehrfunktion von $f(x)$.",
  });
}

export const laserstrahl = raetselBlock("knobel-k11-umkehr", erzeuge);
