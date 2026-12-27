// Brettart „abwasch“: ein Beutel mit roten und weißen Kugeln, gezogen wird ohne Zurücklegen. Wer die erste rote zieht, wäscht ab. Man verteilt die Züge
// auf zwei oder drei Kinder. Ein Fall = eine der gleich wahrscheinlichen Lagen der roten Kugeln.
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface AbwaschBrett {
  art: "abwasch"; rot: number; weiss: number; namen: string[];
  /** [Zug, Kind] ab 0: dieser Zug ist vergeben */ fest: [number, number];
  /** Verhältnis der Fälle in der Reihenfolge der Namen */ teil: number[];
  /** alle ziehen gleich oft */ gleichOft?: true;
}
/** je Zug: 0 = offen, sonst Nummer des Kindes ab 1 */
export interface AbwaschStand { art: "abwasch"; zuege: number[] }
declare module "./typen" {
  interface BrettArten { abwasch: AbwaschBrett }
  interface StandArten { abwasch: AbwaschStand }
}

/** So viele Züge sind zu vergeben: spätestens dann kommt eine rote */
export const zugZahl = (b: Pick<AbwaschBrett, "weiss">): number => b.weiss + 1;
/** alle Lagen der roten Kugeln (Nummern der Züge ab 0, aufsteigend); die erste steht vorn */
export function lagen(b: Pick<AbwaschBrett, "rot" | "weiss">): number[][] {
  const out: number[][] = [], weiter = (da: number[], ab: number) => { if (da.length === b.rot) { out.push(da); return; } for (let i = ab; i < b.rot + b.weiss; i++) weiter([...da, i], i + 1); };
  weiter([], 0);
  return out;
}
/** Fälle je Kind */
export const faelleJe = (b: AbwaschBrett, zuege: readonly number[]): number[] => { const je = b.namen.map(() => 0); for (const [erste] of lagen(b)) { const k = zuege[erste]; if (k) je[k - 1]++; } return je; };
/** Anfangsbuchstaben; bei gleichen (Ersatznamen) die ersten zwei Buchstaben */
export const kuerzel = (namen: readonly string[]): string[] => (new Set(namen.map((n) => n[0])).size === namen.length ? namen.map((n) => n[0]) : namen.map((n) => n.slice(0, 2)));

const von = (v: Versuch): [AbwaschBrett, AbwaschStand] => [v.brett as Brett as AbwaschBrett, v.stand as AbwaschStand];
const wechsel = (zuege: readonly number[], i: number, k: number) => zuege.map((w, j) => (j === i ? k : w));
knobelArt("abwasch", {
  leer: (b) => ({ art: "abwasch", zuege: Array.from({ length: zugZahl(b) }, (_, i) => (i === b.fest[0] ? b.fest[1] + 1 : 0)) }),
  istStand: (w) => kleineZahlen(w.zuege, 3, 20),
  passt: (b, s) => s.zuege.length === zugZahl(b) && s.zuege.every((k) => k <= b.namen.length) && s.zuege[b.fest[0]] === b.fest[1] + 1,
  fehlt: (_, s) => { const n = s.zuege.filter((k) => !k).length; return n ? (n === 1 ? "Ein Zug ist noch nicht vergeben." : `${n} Züge sind noch nicht vergeben.`) : null; },
  brettText: (b) => `Beutel mit ${b.rot} roten und ${b.weiss} weißen Kugeln, ${zugZahl(b)} Züge für ${b.namen.join(", ")}. Zug ${b.fest[0] + 1} gehört ${b.namen[b.fest[1]]}.`,
  standText: (b, s) => s.zuege.map((k) => (k ? b.namen[k - 1] : "offen")).join(", "),
  nachbarn: (b, l) => l.zuege.flatMap((w, i) => (i === b.fest[0] ? [] : b.namen.flatMap((_, k) => (k + 1 === w ? [] : [{ ...l, zuege: wechsel(l.zuege, i, k + 1) }])))),
  teile: (s) => s.zuege.map((k, i) => `${i}:${k}`),
});
/** Züge bzw. Fälle eines Kindes. Daten: kind ab 0 */
knobelMessung("abwasch.zuege", (v, d) => von(v)[1].zuege.filter((k) => k === Number(d.kind) + 1).length);
knobelMessung("abwasch.faelle", (v, d) => { const [b, s] = von(v); return faelleJe(b, s.zuege)[Number(d.kind)]; });
/** Fälle im Verhältnis teil, vorher bei gleichOft gleich viele Züge */
knobelRegel("abwasch.gerecht", (v) => {
  const [b, s] = von(v), n = b.namen, je = faelleJe(b, s.zuege), alle = lagen(b).length, oft = n.map((_, i) => s.zuege.filter((k) => k === i + 1).length);
  if (b.gleichOft && new Set(oft).size > 1) return `${n[0]} zieht ${oft.map((z, i) => `${i ? `${n[i]} ` : ""}${z}-mal`).join(", ")}. ${n.length === 2 ? "Beide" : "Alle"} sollen gleich oft ziehen.`;
  if (je.every((f, i) => f * b.teil[0] === je[0] * b.teil[i])) return null;
  const [x, y, z] = b.teil, zwei = n.length === 2, bruch = y === 2 ? "halb" : "ein Drittel";
  const soll = b.teil.every((t) => t === x) ? "Es sollen gleich viele sein." : z !== undefined && z > y ? `${n[2]} soll doppelt so viele haben.` : `${n[0]} soll ${bruch} so viele haben wie ${zwei ? n[1] : "die anderen"}.`;
  return `Von ${alle} Fällen: ${je.map((f, i) => `${n[i]}\u00a0${f}`).join(", ")}. ${soll}`;
});
