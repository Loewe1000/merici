// Räderwerk: Zahnräder auf Stifte stecken. Stift 0 ist der Motor. Zwei Räder greifen ineinander, wenn sie sich genau berühren.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface RaederBrett {
  art: "raeder";
  /** Größe des Kästchengitters, links unten ist (0 | 0) */
  breite: number;
  hoehe: number;
  /** Stifte auf Gitterpunkten, y zeigt nach oben; der erste ist der Motor, die anderen heißen A, B, C … */
  stifte: Zelle[];
  /** Radien der vorhandenen Räder in Kästchen, aufsteigend */
  vorrat: number[];
}
/** je Stift der Radius des Rads; 0 = leer */
export interface RaederStand { art: "raeder"; raeder: number[] }
declare module "./typen" { interface BrettArten { raeder: RaederBrett } interface StandArten { raeder: RaederStand } }

export const stiftName = (nr: number): string => (nr === 0 ? "Motor" : String.fromCharCode(64 + nr));

export interface Raederwerk {
  /** Räder, die ein anderes überdecken */
  gerammt: boolean[];
  /** Drehrichtung: 1, −1 oder 0 = steht */
  richtung: (1 | -1 | 0)[];
  /** ein Ring mit dem Motor klemmt */
  klemmt: boolean;
  /** greifen ineinander */
  paare: [number, number][];
}
/** Wer dreht sich? Alles in ganzen Zahlen: Abstand² gegen (Summe der Radien)² */
export function raederwerk({ stifte }: Pick<RaederBrett, "stifte">, raeder: readonly number[]): Raederwerk {
  const n = stifte.length, gerammt = Array.from({ length: n }, () => false), paare: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (!raeder[i] || !raeder[j]) continue;
    const weit = (stifte[i][0] - stifte[j][0]) ** 2 + (stifte[i][1] - stifte[j][1]) ** 2, summe = (raeder[i] + raeder[j]) ** 2;
    if (weit < summe) gerammt[i] = gerammt[j] = true;
    else if (weit === summe) paare.push([i, j]);
  }
  const richtung: (1 | -1 | 0)[] = stifte.map(() => 0);
  let klemmt = false;
  if (raeder[0] && !gerammt[0]) {
    richtung[0] = 1;
    const reihe = [0];
    for (let k = 0; k < reihe.length; k++) for (const [a, b] of paare) {
      const i = reihe[k], j = a === i ? b : b === i ? a : -1;
      if (j < 0 || gerammt[j]) continue;
      if (richtung[j] === 0) { richtung[j] = richtung[i] === 1 ? -1 : 1; reihe.push(j); } else if (richtung[j] === richtung[i]) klemmt = true;
    }
  }
  return { gerammt, richtung: klemmt ? richtung.map(() => 0) : richtung, klemmt, paare };
}

/** Räder, die noch nicht stecken */
export const uebrigeRaeder = (b: RaederBrett, raeder: readonly number[]): number[] => { const da = [...b.vorrat]; for (const r of raeder) { const i = r ? da.indexOf(r) : -1; if (i >= 0) da.splice(i, 1); } return da; };

const lies = (v: Versuch) => { const brett = v.brett as Brett as RaederBrett, { raeder } = v.stand as RaederStand; return { brett, raeder, werk: raederwerk(brett, raeder) }; };
const ZAHL = ["keine", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben"];

knobelArt("raeder", {
  leer: (b) => ({ art: "raeder", raeder: b.stifte.map(() => 0) }),
  istStand: (w) => Array.isArray(w.raeder) && w.raeder.length <= 20 && w.raeder.every((r) => Number.isInteger(r) && r >= 0 && r <= 9),
  passt: (b, s) => s.raeder.length === b.stifte.length && uebrigeRaeder(b, s.raeder).length === b.vorrat.length - s.raeder.filter(Boolean).length,
  fehlt: (_, s) => (s.raeder.some(Boolean) ? null : "Stecke zuerst ein Rad auf."),
  brettText: (b) => `Stifte auf einem Kästchengitter: ${b.stifte.map(([x, y], i) => `${stiftName(i)} (${x} | ${y})`).join(", ")}. Räder mit Radius ${b.vorrat.join(", ")} Kästchen.`,
  standText: (b, s) => `${b.stifte.map((_, i) => `${stiftName(i)}: ${s.raeder[i] ? `Radius ${s.raeder[i]}` : "frei"}`).join(", ")}`,
  nachbarn: (_, l) => l.raeder.flatMap((r, i) => [...(r ? [{ ...l, raeder: l.raeder.map((q, j) => (j === i ? 0 : q)) }] : []), ...l.raeder.slice(i + 1).flatMap((q, k) => (q === r ? [] : [{ ...l, raeder: l.raeder.map((p, j) => (j === i ? q : j === i + 1 + k ? r : p)) }]))]),
  teile: (s) => s.raeder.map((r, i) => `${i}:${r}`),
});

/** keine zwei Räder übereinander; stellen = Stifte */
knobelRegel("raeder.frei", (v) => { const { werk } = lies(v); return werk.gerammt.some(Boolean) ? { text: "Zwei Räder sitzen ineinander fest. Räder dürfen sich nur berühren.", stellen: werk.gerammt.flatMap((g, i) => (g ? [[i]] : [])) } : null; });
/** kein Ring mit ungerader Zahl von Rädern */
knobelRegel("raeder.ring", (v) => (lies(v).werk.klemmt ? "Im Ring klemmt es: Zwei Nachbarn wollen sich gleich herum drehen." : null));
/** alle aufgesteckten Räder drehen sich */
knobelRegel("raeder.drehen", (v) => {
  const { raeder, werk } = lies(v), alle = raeder.filter(Boolean).length, dreht = werk.richtung.filter(Boolean).length;
  if (dreht === alle) return null;
  if (!raeder[0]) return "Auf dem Motor steckt kein Rad. So dreht sich nichts.";
  return `${dreht} von ${alle} Rädern ${dreht === 1 ? "dreht" : "drehen"} sich. Es sollen alle sein.`;
});
/** genau so viele Stifte bleiben frei. Daten: ziel */
knobelRegel("raeder.voll", (v, d) => { const n = lies(v).raeder.filter((r) => !r).length, ziel = d.ziel as number; return n === ziel ? null : `${n === 1 ? "Ein Stift ist" : `${n} Stifte sind`} frei. Frei bleiben ${ziel === 0 ? "darf keiner" : ziel === 1 ? "soll einer" : `sollen ${ZAHL[ziel]}`}.`; });
