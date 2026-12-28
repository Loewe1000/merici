// Brettart „nadeln“: mehrere Zahlenstrahlen, auf jedem ein Intervall je Institut und eine Nadel für den wahren Wert. Ein Institut liegt richtig, wenn die Nadel
// in seinem Intervall steckt, der Rand zählt dazu. Verlangt ist, wie oft jedes Institut richtig liegt. Der Stand ist die Stelle jeder Nadel in ganzen Prozent.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

/** ein Zahlenstrahl: erste Zahl und je Institut [untere, obere Grenze] */
export interface Strahl { von: number; intervalle: [number, number][] }
export interface NadelnBrett { art: "nadeln"; strahlen: Strahl[]; /** so viele Prozent zeigt jeder Strahl */ breit: number; /** so oft soll jedes Institut richtig liegen */ treffer: number[]; /** die Zahlen in treffer gelten in beliebiger Reihenfolge */ frei?: true; /** alle Nadeln zusammen */ summe?: number; /** „Anteil“ oder „Partei“ */ wort: string }
export interface NadelnStand { art: "nadeln"; nadeln: number[] }
declare module "./typen" {
  interface BrettArten { nadeln: NadelnBrett }
  interface StandArten { nadeln: NadelnStand }
}

export const INSTITUT = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon"], GRIECHISCH = ["α", "β", "γ", "δ", "ε"], STRAHL = ["A", "B", "C", "D", "E"];
export const getroffen = (s: Strahl, nadel: number): boolean[] => s.intervalle.map(([a, b]) => a <= nadel && nadel <= b);
/** so oft liegt jedes Institut richtig; bis = nur die ersten Strahlen zählen */
export const trefferZahlen = (b: NadelnBrett, nadeln: readonly number[], bis = b.strahlen.length): number[] => b.treffer.map((_, i) => b.strahlen.reduce((n, s, k) => n + (k < bis && getroffen(s, nadeln[k])[i] ? 1 : 0), 0));
const MAL = ["keinmal", "einmal", "zweimal", "dreimal", "viermal", "fünfmal"], sortiert = (z: readonly number[]) => [...z].sort((x, y) => y - x).join();
export const undListe = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(", ")} und ${w.at(-1)}` : w[0] ?? "niemand");

knobelArt("nadeln", {
  leer: (b) => ({ art: "nadeln", nadeln: b.strahlen.map((s) => s.von) }),
  istStand: (w) => Array.isArray(w.nadeln) && w.nadeln.length >= 1 && w.nadeln.length <= 6 && w.nadeln.every((x) => Number.isInteger(x) && x >= 0 && x <= 100),
  passt: (b, s) => s.nadeln.length === b.strahlen.length && s.nadeln.every((x, k) => x >= b.strahlen[k].von && x <= b.strahlen[k].von + b.breit),
  fehlt: (b, s) => (s.nadeln.every((x, k) => x === b.strahlen[k].von) ? "Alle Nadeln stehen noch am Anfang." : null),
  brettText: (b) => b.strahlen.map((s, k) => `${b.wort} ${STRAHL[k]} (${s.von} bis ${s.von + b.breit}): ${s.intervalle.map(([x, y], i) => `${INSTITUT[i]} ${x} bis ${y}`).join(", ")}`).join(". ") + ". Alle Angaben in Prozent.",
  standText: (b, s) => s.nadeln.map((x, k) => `${b.wort} ${STRAHL[k]} ${x} %`).join(", "),
  nachbarn: (b, l) => l.nadeln.flatMap((_, k) => Array.from({ length: b.breit + 1 }, (_, d) => ({ art: "nadeln" as const, nadeln: l.nadeln.map((x, j) => (j === k ? b.strahlen[k].von + d : x)) }))),
  // auch „ungefähr gleich“ zählt, sonst passt Tipp 3 selten zur nächsten Lösung
  teile: (s) => s.nadeln.flatMap((x, k) => [`${k}: ${x}`, `${k} um ${Math.round(x / 4)}`]),
  maengel: (b) => (b.strahlen.every((s) => s.intervalle.length === b.treffer.length && s.intervalle.every(([x, y]) => x > s.von && x < y && y <= s.von + b.breit)) ? [] : ["Nadeln: Ein Intervall liegt am Rand oder fehlt."]),
});

knobelRegel("nadeln.treffer", (v) => {
  const b = v.brett as Brett as NadelnBrett, z = trefferZahlen(b, v.stand.art === "nadeln" ? v.stand.nadeln : []);
  if (b.frei) {
    if (sortiert(z) === sortiert(b.treffer)) return null;
    const viele = Math.max(...b.treffer), selten = Math.min(...b.treffer);
    return { text: `Treffer: ${undListe(z.map(String))}. Gesucht: ${MAL[b.treffer.filter((x) => x === viele).length]} ${viele}, einmal ${selten}.`, stellen: [] };
  }
  const falsch = z.flatMap((x, i) => (x === b.treffer[i] ? [] : [i])), i = falsch[0];
  return falsch.length ? { text: `${INSTITUT[i]} liegt ${MAL[z[i]]} richtig, gesucht ist genau ${MAL[b.treffer[i]]}.`, stellen: falsch.map((x) => [x]) } : null;
});
knobelRegel("nadeln.summe", (v) => {
  const b = v.brett as Brett as NadelnBrett, ist = v.stand.art === "nadeln" ? v.stand.nadeln.reduce((x, y) => x + y, 0) : 0;
  return b.summe === undefined || ist === b.summe ? null : `Zusammen sind es ${ist} %, es müssen ${b.summe} % sein.`;
});

/** Abschnitt eines Strahls, in dem dieselben Institute danebenliegen */
export interface Zone { von: number; bis: number; daneben: number[] }
export function zonen(b: NadelnBrett, k: number): Zone[] {
  const s = b.strahlen[k], out: Zone[] = [];
  for (let x = s.von; x <= s.von + b.breit; x++) {
    const daneben = getroffen(s, x).flatMap((ja, i) => (ja ? [] : [i])), letzte = out.at(-1);
    if (letzte && letzte.daneben.join() === daneben.join()) letzte.bis = x; else out.push({ von: x, bis: x, daneben });
  }
  return out;
}
/** alle Lösungen als Zonen je Strahl (mit Summe: nur solche, in denen sie sich einstellen lässt); höchstens so viele */
export function nadelLoesungen(b: NadelnBrett, hoechstens = 20): Zone[][] {
  const n = b.strahlen.length, alle = b.strahlen.map((_, k) => zonen(b, k)), out: Zone[][] = [], weg: Zone[] = [], fehler = b.treffer.map(() => 0), erlaubt = b.treffer.map((t) => n - t), viel = Math.max(...erlaubt), wenig = Math.min(...erlaubt), rater = erlaubt.filter((x) => x > wenig).length;
  const rec = (k: number) => {
    if (out.length >= hoechstens) return;
    if (k === n) {
      const z = fehler.map((f) => n - f);
      if (b.frei ? sortiert(z) !== sortiert(b.treffer) : z.some((x, i) => x !== b.treffer[i])) return;
      if (b.summe !== undefined && (weg.reduce((s, x) => s + x.von, 0) > b.summe || weg.reduce((s, x) => s + x.bis, 0) < b.summe)) return;
      out.push([...weg]);
      return;
    }
    for (const zone of alle[k]) {
      for (const i of zone.daneben) fehler[i]++;
      if (b.frei ? fehler.every((f) => f <= viel) && fehler.filter((f) => f > wenig).length <= rater : fehler.every((f, i) => f <= erlaubt[i])) { weg.push(zone); rec(k + 1); weg.pop(); }
      for (const i of zone.daneben) fehler[i]--;
    }
  };
  rec(0);
  return out;
}
