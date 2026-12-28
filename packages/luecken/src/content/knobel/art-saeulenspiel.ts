// Brettart „saeulenspiel“: Leute stehen in Säulen nach ihrem Geld. In jedem Zug spielen alle einer Säule um denselben Einsatz, die Hälfte gewinnt, die
// Hälfte verliert. Gesucht ist die Verteilung, die grau dahinter steht. Der Stand ist die Folge der Züge [Säule, Einsatz]; unmögliche Züge gibt es nicht.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export type Runde = [saeule: number, einsatz: number];
export interface SaeulenspielBrett { art: "saeulenspiel"; /** Säulen für 0 €, 1 €, 2 € … */ saeulen: number; leute: number; /** so viel hat am Anfang jeder */ start: number; ziel: number[]; einsaetze: number[]; /** höchstens so viele Runden */ runden?: number }
export interface SaeulenspielStand { art: "saeulenspiel"; zuege: Runde[] }
declare module "./typen" {
  interface BrettArten { saeulenspiel: SaeulenspielBrett }
  interface StandArten { saeulenspiel: SaeulenspielStand }
}

export const anfang = (b: SaeulenspielBrett): number[] => Array.from({ length: b.saeulen }, (_, i) => (i === b.start ? b.leute : 0));
export const spiele = (v: readonly number[], [k, e]: Runde): number[] => v.map((n, i) => (i === k ? 0 : i === k - e || i === k + e ? n + v[k] / 2 : n));
const leute = (n: number) => (n === 1 ? "steht 1 Person" : `stehen ${n} Leute`);
/** Warum kann diese Säule nicht spielen? null = es geht */
export function einwandRunde(b: SaeulenspielBrett, v: readonly number[], [k, e]: Runde): string | null {
  if (!v[k]) return `Bei ${k} € steht niemand.`;
  if (v[k] % 2) return `Bei ${k} € ${leute(v[k])}. Eine ungerade Anzahl lässt sich nicht halbieren.`;
  return k - e < 0 || k + e >= b.saeulen ? `Bei ${k} € geht kein Spiel um ${e} €, sonst fällt jemand aus dem Bild.` : null;
}
/** Bilder vom Anfang bis nach dem letzten Zug; null = ein Zug geht nicht */
export function bilder(b: SaeulenspielBrett, zuege: readonly Runde[]): number[][] | null {
  const out = [anfang(b)];
  for (const z of zuege) { const v = out.at(-1)!; if (!b.einsaetze.includes(z[1]) || einwandRunde(b, v, z)) return null; out.push(spiele(v, z)); }
  return out;
}
/** mittlere quadratische Abweichung vom Anfangswert (der Mittelwert bleibt immer gleich) */
export const varianz = (b: SaeulenspielBrett, v: readonly number[]): number => v.reduce((s, n, i) => s + n * (i - b.start) ** 2, 0) / b.leute;
/** 16 Leute: genau (höchstens vier Stellen), sonst auf Hundertstel */
export const varianzText = (x: number): string => formatNumber(Math.round(x * 1e4) === x * 1e4 ? x : Math.round(x * 100) / 100);
export const rundenText = (b: SaeulenspielBrett, zuege: readonly Runde[]): string => zuege.map(([k, e]) => (b.einsaetze.length > 1 ? `${k} € um ${e} €` : `${k} €`)).join(", ");

knobelArt("saeulenspiel", {
  leer: () => ({ art: "saeulenspiel", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 200 && w.zuege.every((z) => Array.isArray(z) && z.length === 2 && z.every((x) => Number.isInteger(x) && x >= 0 && x <= 12)),
  passt: (b, s) => (b.runden === undefined || s.zuege.length <= b.runden) && bilder(b, s.zuege) !== null,
  fehlt: (_, s) => (s.zuege.length ? null : "Bisher hat noch niemand gespielt."),
  brettText: (b) => `Säulen für 0 € bis ${b.saeulen - 1} €. ${b.leute} Leute stehen bei ${b.start} €. Einsatz ${b.einsaetze.map((e) => `${e} €`).join(" oder ")}. Gesucht: ${b.ziel.flatMap((n, i) => (n ? [`${n} bei ${i} €`] : [])).join(", ")}.${b.runden ? ` Höchstens ${b.runden} Runden.` : ""}`,
  standText: (b, s) => (s.zuege.length ? `Es spielen ${rundenText(b, s.zuege)}` : "noch kein Spiel"),
  nachbarn: (b, l) => { const kurz = l.zuege.slice(0, -1), v = bilder(b, kurz)?.at(-1); return [{ art: "saeulenspiel" as const, zuege: kurz }, ...(v ? v.flatMap((_, k) => b.einsaetze.flatMap((e) => (einwandRunde(b, v, [k, e]) ? [] : [{ art: "saeulenspiel" as const, zuege: [...kurz, [k, e] as Runde] }]))) : [])]; },
  teile: (s) => s.zuege.map(String),
  verraet: (b, l, tipp) => l.zuege.length > 1 && tipp.includes(rundenText(b, l.zuege)),
  maengel: (b) => (b.ziel.length === b.saeulen && b.ziel.reduce((x, y) => x + y, 0) === b.leute && b.ziel.reduce((x, n, i) => x + n * i, 0) === b.leute * b.start ? [] : ["Säulenspiel: Das Ziel hat andere Leute oder einen anderen Mittelwert als der Anfang."]),
});

knobelRegel("saeulenspiel.bild", (v) => {
  const b = v.brett as Brett as SaeulenspielBrett, jetzt = bilder(b, v.stand.art === "saeulenspiel" ? v.stand.zuege : [])?.at(-1) ?? anfang(b), falsch = jetzt.flatMap((n, i) => (n === b.ziel[i] ? [] : [i])), k = falsch[0];
  return falsch.length ? { text: `Bei ${k} € ${jetzt[k] === 0 ? "steht niemand" : leute(jetzt[k])}, gesucht ${b.ziel[k] === 1 ? "ist 1" : `sind ${b.ziel[k]}`}.`, stellen: falsch.map((i) => [i]) } : null;
});
