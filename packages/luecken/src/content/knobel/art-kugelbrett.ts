// Brettart „kugelbrett“: Nägel im Dreieck, darunter Fächer. An jedem Nagel fällt die Hälfte der Kugeln nach links, die Hälfte nach rechts;
// eine Weiche schickt alle in eine Richtung. Es starten 2 hoch Zahl der Reihen Kugeln, so gehen alle Hälften auf.
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KugelbrettBrett { art: "kugelbrett"; reihen: number; /** Kugeln je Fach von links */ ziel: number[]; /** so viele Weichen */ weichen: number; /** Tipp 3 rahmt diesen Nagel ein */ tipp?: number }
/** je Nagel reihenweise ab oben: 0 = Nagel, 1 = Weiche nach links, 2 = Weiche nach rechts */
export interface KugelbrettStand { art: "kugelbrett"; naegel: number[] }
declare module "./typen" {
  interface BrettArten { kugelbrett: KugelbrettBrett }
  interface StandArten { kugelbrett: KugelbrettStand }
}

export const nagelZahl = (reihen: number): number => (reihen * (reihen + 1)) / 2;
/** Nummer des Nagels k in Reihe r (beide ab 0) */
export const nagelNr = (r: number, k: number): number => nagelZahl(r) + k;
/** [Reihe, Stelle] ab 0 */
export const nagelOrt = (i: number): [number, number] => { let r = 0; while (nagelZahl(r + 1) <= i) r++; return [r, i - nagelZahl(r)]; };
/** Weg jeder Kugel: Stelle in Reihe 0, 1, … und am Ende das Fach. An einem Nagel gehen abwechselnd benachbarte Kugeln nach links und rechts. */
export function kugelWege(reihen: number, naegel: readonly number[]): number[][] {
  const wege = Array.from({ length: 2 ** reihen }, () => [0]);
  for (let r = 0; r < reihen; r++) for (let k = 0; k <= r; k++) {
    const hier = wege.filter((w) => w.length === r + 1 && w[r] === k), w = naegel[nagelNr(r, k)];
    hier.forEach((weg, i) => weg.push(k + (w === 1 ? 0 : w === 2 ? 1 : i % 2)));
  }
  return wege;
}
/** Kugeln je Nagel und je Fach */
export function kugelZahlen(reihen: number, naegel: readonly number[]): { nagel: number[]; fach: number[] } {
  const nagel = Array.from({ length: nagelZahl(reihen) }, () => 0), fach = Array.from({ length: reihen + 1 }, () => 0);
  nagel[0] = 2 ** reihen;
  nagel.forEach((n, i) => { const [r, k] = nagelOrt(i), w = naegel[i], links = w === 1 ? n : w === 2 ? 0 : n / 2; if (r + 1 < reihen) { nagel[nagelNr(r + 1, k)] += links; nagel[nagelNr(r + 1, k + 1)] += n - links; } else { fach[k] += links; fach[k + 1] += n - links; } });
  return { nagel, fach };
}

const von = (v: Versuch): [KugelbrettBrett, KugelbrettStand] => [v.brett as Brett as KugelbrettBrett, v.stand as KugelbrettStand];
const zahl = (s: KugelbrettStand) => s.naegel.filter(Boolean).length;
knobelArt("kugelbrett", {
  leer: (b) => ({ art: "kugelbrett", naegel: Array.from({ length: nagelZahl(b.reihen) }, () => 0) }),
  istStand: (w) => kleineZahlen(w.naegel, 2, 21),
  passt: (b, s) => s.naegel.length === nagelZahl(b.reihen),
  // auch das leere Brett darf man fallen lassen: Tipp 1 rät dazu
  fehlt: () => null,
  brettText: (b) => `Kugelbrett mit ${b.reihen} Reihen Nägeln und ${b.reihen + 1} Fächern, ${2 ** b.reihen} Kugeln. Verlangt je Fach von links: ${b.ziel.join(", ")}. Dafür ${b.weichen} Weichen.`,
  standText: (_, s) => s.naegel.flatMap((w, i) => { const [r, k] = nagelOrt(i); return w ? [`Reihe ${r + 1}, Nagel ${k + 1} nach ${w === 1 ? "links" : "rechts"}`] : []; }).join("; ") || "keine Weiche",
  nachbarn: (_, l) => l.naegel.flatMap((w, i) => (w ? [{ ...l, naegel: l.naegel.map((x, k) => (k === i ? 3 - w : x)) }] : [])),
  teile: (s) => s.naegel.map((w, i) => `${i}:${w}`),
  maengel: (b) => (b.ziel.length !== b.reihen + 1 || b.ziel.reduce((a, c) => a + c, 0) !== 2 ** b.reihen ? ["Kugelbrett: Die verlangten Kugeln passen nicht zum Brett."] : []),
});
knobelMessung("kugelbrett.weichen", (v) => zahl(von(v)[1]));
/** jedes Fach bekommt genau die verlangte Zahl, mit genau so vielen Weichen */
knobelRegel("kugelbrett.passt", (v) => {
  const [b, s] = von(v), n = zahl(s), { fach } = kugelZahlen(b.reihen, s.naegel), i = fach.findIndex((f, k) => f !== b.ziel[k]);
  if (n > b.weichen) return `Es sind ${n} Weichen eingebaut. Gesucht sind ${b.weichen}.`;
  if (i >= 0) return { text: `${i === 0 ? "Links außen" : i === b.reihen ? "Rechts außen" : `In Fach ${i + 1}`} ${fach[i] === 1 ? "landet 1 Kugel" : `landen ${fach[i]} Kugeln`}, gesucht ${b.ziel[i] === 1 ? "ist" : "sind"} ${b.ziel[i]}.`, stellen: [[i]] };
  return n === b.weichen ? null : `Es ${n === 1 ? "ist 1 Weiche" : `sind ${n} Weichen`} eingebaut. Gesucht sind ${b.weichen}.`;
});
