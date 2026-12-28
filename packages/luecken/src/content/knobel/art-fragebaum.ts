// Brettart „fragebaum“: Ergebnisse mit verschiedenen Wahrscheinlichkeiten, dazu ein Baum aus Ja-Nein-Fragen. Gebaut wird von unten: Eine Frage trennt zwei
// Gruppen. Der Stand ist die Liste der Fragen; 0 … n − 1 sind die Ergebnisse, n + k ist die Gruppe der Frage k.
import { knobelArt } from "./arten";
import { knapp } from "./knapp";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export type Gabel = [ja: number, nein: number];
export interface FragebaumBrett {
  art: "fragebaum"; /** der Häufigkeit nach geordnet, häufigstes zuerst */ ergebnisse: { name: string; gewicht: number; /** Farbstreifen auf der Karte (Rad) */ farbe?: "rot" | "gelb" | "blau" }[];
  /** Minuten für „Ja“ und „Nein“: dann hat jede Frage eine Ja-Seite (links) und eine Nein-Seite */ minuten?: [ja: number, nein: number];
}
export interface FragebaumStand { art: "fragebaum"; gabeln: Gabel[] }
declare module "./typen" {
  interface BrettArten { fragebaum: FragebaumBrett }
  interface StandArten { fragebaum: FragebaumStand }
}

/** Gruppen, die noch an keiner Frage hängen */
export function wurzeln(n: number, gabeln: readonly Gabel[]): number[] {
  const drin = new Set(gabeln.flat());
  return Array.from({ length: n + gabeln.length }, (_, k) => k).filter((k) => !drin.has(k));
}
/** Ergebnisse unter einem Knoten, von links nach rechts */
export const blaetter = (n: number, gabeln: readonly Gabel[], k: number): number[] => (k < n ? [k] : gabeln[k - n].flatMap((x) => blaetter(n, gabeln, x)));
/** Kosten je Ergebnis: Zahl der Fragen bzw. Minuten; null = der Baum ist noch nicht fertig */
export function kostenJe(b: FragebaumBrett, gabeln: readonly Gabel[]): number[] | null {
  const n = b.ergebnisse.length, [ja, nein] = b.minuten ?? [1, 1], out: number[] = Array(n).fill(0) as number[];
  if (gabeln.length !== n - 1) return null;
  const geh = (k: number, c: number): void => { if (k < n) { out[k] = c; return; } geh(gabeln[k - n][0], c + ja); geh(gabeln[k - n][1], c + nein); };
  geh(wurzeln(n, gabeln)[0], 0);
  return out;
}
export const gesamt = (b: FragebaumBrett): number => b.ergebnisse.reduce((s, e) => s + e.gewicht, 0);
/** Summe aus Gewicht mal Kosten; durch gesamt geteilt ist es das Mittel */
export const kostenSumme = (b: FragebaumBrett, gabeln: readonly Gabel[]): number => kostenJe(b, gabeln)?.reduce((s, c, i) => s + c * b.ergebnisse[i].gewicht, 0) ?? NaN;
/** Frage k wegnehmen, dazu alles, was darüber hängt */
export function ohneGabel(n: number, gabeln: readonly Gabel[], k: number): Gabel[] {
  const weg = new Set([n + k]);
  gabeln.forEach((g, i) => { if (g.some((x) => weg.has(x))) weg.add(n + i); });
  const neu = new Map<number, number>(), out: Gabel[] = [];
  const nr = (x: number) => (x < n ? x : neu.get(x)!);
  gabeln.forEach((g, i) => { if (!weg.has(n + i)) { neu.set(n + i, n + out.length); out.push([nr(g[0]), nr(g[1])]); } });
  return out;
}
/** Klammerschreibweise „(KR | (ZG | ZB))“, links Ja */
export const baumText = (b: FragebaumBrett, gabeln: readonly Gabel[], k: number): string => { const n = b.ergebnisse.length; return k < n ? b.ergebnisse[k].name : `(${gabeln[k - n].map((x) => baumText(b, gabeln, x)).join(" | ")})`; };

knobelArt("fragebaum", {
  leer: () => ({ art: "fragebaum", gabeln: [] }),
  istStand: (w) => {
    if (!Array.isArray(w.gabeln) || w.gabeln.length > 11 || !w.gabeln.every((g) => Array.isArray(g) && g.length === 2 && g.every((x) => Number.isInteger(x) && x >= 0 && x < 24))) return false;
    const alle = (w.gabeln as number[][]).flat();
    return new Set(alle).size === alle.length;
  },
  passt: (b, s) => s.gabeln.length < b.ergebnisse.length && s.gabeln.every((g, i) => g.every((x) => x < b.ergebnisse.length + i)),
  fehlt: (b, s) => { const offen = b.ergebnisse.length - s.gabeln.length; return offen > 1 ? `Es liegen noch ${offen} Gruppen da. Am Ende soll alles an einem Baum hängen.` : null; },
  brettText: (b) => `Ergebnisse mit Wahrscheinlichkeit: ${b.ergebnisse.map((e) => `${e.name} ${e.gewicht}/${gesamt(b)}`).join(", ")}. Zwei Gruppen antippen: Eine Frage trennt sie.${b.minuten ? ` Links liegt Ja (${b.minuten[0]} Minute), rechts Nein (${b.minuten[1]} Minuten).` : ""}`,
  standText: (b, s) => wurzeln(b.ergebnisse.length, s.gabeln).map((k) => baumText(b, s.gabeln, k)).join(" ") + (b.minuten ? ", links Ja" : ""),
  nachbarn: (b, l) => b.ergebnisse.flatMap((_, i) => b.ergebnisse.slice(i + 1).map((__, j) => ({ art: "fragebaum" as const, gabeln: l.gabeln.map((g) => g.map((x) => (x === i ? i + 1 + j : x === i + 1 + j ? i : x)) as Gabel) }))),
  maengel: (b) => [...(b.ergebnisse.length >= 3 && b.ergebnisse.length <= 8 ? [] : ["Fragebaum: 3 bis 8 Ergebnisse."]), ...(b.ergebnisse.every((e, i, a) => !i || a[i - 1].gewicht >= e.gewicht) ? [] : ["Fragebaum: Die Ergebnisse stehen nicht der Häufigkeit nach."])],
});

/** { r: "fragebaum.mittel", ziel: 2.05 }: im Mittel höchstens so viele Fragen bzw. Minuten (ziel mit höchstens zwei Stellen nach dem Komma) */
knobelRegel("fragebaum.mittel", (v, d) => {
  const b = v.brett as Brett as FragebaumBrett, ziel = d.ziel as number, n = gesamt(b), summe = kostenSumme(b, (v.stand as FragebaumStand).gabeln);
  return summe * 100 <= Math.round(ziel * 100) * n ? null : `Im Mittel brauchst du ${knapp(summe / n, ziel)} ${b.minuten ? "Minuten" : "Fragen"}, höchstens ${knapp(ziel)} sollen es sein.`;
});
