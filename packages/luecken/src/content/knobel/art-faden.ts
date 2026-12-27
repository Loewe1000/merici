// Brettart „faden“: Knoten auf der Parabel y = x² bei ganzen x-Werten, dazwischen gerade Fadenstücke. Mit dem letzten Knoten schließt sich der Faden.
// Durch jeden Tropfen auf der Linie x = p soll genau ein Fadenstück laufen. Das Stück von a nach b ist dort p² + (p − a) · (b − p) hoch.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface FadenBrett {
  art: "faden"; von: number; bis: number; punkte: number;
  /** Linie, auf der die Tropfen hängen */ linie: number;
  /** Höhen der Tropfen, von unten nach oben */ tropfen: number[];
  /** Knoten, die schon sitzen */ fest?: number[];
  /** Tropfen glänzen sofort, sobald ein Faden durchläuft */ glanz?: true;
}
/** x-Werte in der Reihenfolge des Fadens, der letzte Knoten hängt wieder am ersten */
export interface FadenStand { art: "faden"; knoten: number[] }
declare module "./typen" {
  interface BrettArten { faden: FadenBrett }
  interface StandArten { faden: FadenStand }
}

/** Fadenstücke; geschlossen erst, wenn alle Knoten sitzen */
export const stueckeVon = (brett: FadenBrett, knoten: readonly number[]): [number, number][] => knoten.flatMap((a, i): [number, number][] => (i + 1 < knoten.length ? [[a, knoten[i + 1]]] : knoten.length === brett.punkte ? [[a, knoten[0]]] : []));
/** Höhe, in der ein Stück die Linie trifft; null = es läuft an der Linie vorbei */
export const schnitthoehe = (linie: number, [a, b]: readonly [number, number]): number | null => ((linie - a) * (b - linie) < 0 ? null : linie * linie + (linie - a) * (b - linie));
/** Tropfen, durch die ein Stück läuft */
export const getroffen = (brett: FadenBrett, knoten: readonly number[]): boolean[] => { const h = stueckeVon(brett, knoten).map((s) => schnitthoehe(brett.linie, s)); return brett.tropfen.map((t) => h.includes(t)); };

knobelArt("faden", {
  leer: (b) => ({ art: "faden", knoten: [...(b.fest ?? [])] }),
  istStand: (w) => Array.isArray(w.knoten) && w.knoten.length <= 12 && w.knoten.every((n) => Number.isInteger(n) && Math.abs(n as number) <= 20) && new Set(w.knoten).size === w.knoten.length,
  passt: (b, s) => s.knoten.length <= b.punkte && s.knoten.every((n) => n >= b.von && n <= b.bis) && (b.fest ?? []).every((n) => s.knoten.includes(n)),
  fehlt: (b, s) => { const n = s.knoten.length; return n < b.punkte ? `Dein Faden hat ${n === 1 ? "1 Punkt" : `${n} Punkte`}, es sollen ${b.punkte} sein.` : null; },
  brettText: (b) => `Parabel y = x² mit Punkten bei allen ganzen x von ${b.von} bis ${b.bis}. Tropfen auf der Linie x = ${b.linie} in den Höhen ${b.tropfen.join(", ")}. Geschlossener Faden über ${b.punkte} Punkte.${b.fest?.length ? ` Fest: x = ${b.fest.join(", ")}.` : ""}`,
  standText: (_, s) => (s.knoten.length ? `Knoten bei x = ${s.knoten.join(", ")}` : "leer"),
  nachbarn: (b, l) => l.knoten.flatMap((n, i) => (b.fest?.includes(n) ? [] : [n - 1, n + 1].filter((m) => m >= b.von && m <= b.bis && !l.knoten.includes(m)).map((m) => ({ ...l, knoten: l.knoten.map((q, j) => (j === i ? m : q)) })))).concat(l.knoten.slice(2).map((_, i) => ({ ...l, knoten: l.knoten.map((q, j) => (j === i + 1 ? l.knoten[i + 2] : j === i + 2 ? l.knoten[i + 1] : q)) }))),
  // gleiche Fadenstücke zählen, nicht gleiche Plätze in der Folge
  teile: (s) => s.knoten.map((a, i) => [a, s.knoten[(i + 1) % s.knoten.length]].sort((p, q) => p - q).join("|")),
  maengel: (b) => (b.tropfen.length === b.punkte && b.tropfen.every((t, i) => i === 0 || t > b.tropfen[i - 1]) ? [] : ["Faden: Es braucht so viele Tropfen wie Punkte, der Höhe nach."]),
});

knobelRegel("faden.tropfen", (v: Versuch) => {
  const b = v.brett as Brett as FadenBrett, da = getroffen(b, (v.stand as FadenStand).knoten), i = da.indexOf(false);
  return i < 0 ? null : `Durch den Tropfen bei (${b.linie} | ${b.tropfen[i]}) läuft kein Fadenstück.`;
});
