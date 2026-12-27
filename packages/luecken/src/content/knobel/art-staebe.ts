// Hölzchen auf einem Punktefeld: umlegen, bis die Figur passt. Plätze sind die Strecken zwischen Nachbarpunkten, erst alle waagerechten
// (Reihe für Reihe von unten), dann alle senkrechten. Für alle Aufgaben „lege n Hölzchen um“; die Regel dazu bringt die Übung mit.
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface StaebeBrett {
  art: "staebe";
  /** Punkte nebeneinander und übereinander */
  spalten: number;
  zeilen: number;
  /** Plätze mit Hölzchen am Anfang (Nummern, aufsteigend) */
  hoelzer: number[];
  /** höchstens so viele Hölzchen dürfen am Ende auf einem neuen Platz liegen */
  umlegen: number;
  /** Symmetrieachsen bzw. Drehung nach „Prüfen“ einzeichnen; dreht = Teil einer vollen Drehung (2 = halbe, 4 = viertel) */
  zeigt?: { achsen: true; dreht?: 2 | 4 };
}
export interface StaebeStand { art: "staebe"; hoelzer: number[] }
declare module "./typen" { interface BrettArten { staebe: StaebeBrett } interface StandArten { staebe: StaebeStand } }

type Feld = Pick<StaebeBrett, "spalten" | "zeilen">;
export const platzZahl = ({ spalten: s, zeilen: z }: Feld): number => (s - 1) * z + s * (z - 1);
/** Enden eines Platzes, y zeigt nach oben */
export function platzEnden({ spalten: s, zeilen: z }: Feld, nr: number): [Zelle, Zelle] {
  const quer = (s - 1) * z;
  if (nr < quer) { const x = nr % (s - 1), y = Math.floor(nr / (s - 1)); return [[x, y], [x + 1, y]]; }
  const x = (nr - quer) % s, y = Math.floor((nr - quer) / s);
  return [[x, y], [x, y + 1]];
}
/** Hölzchen auf neuen Plätzen */
export const umgelegt = (b: StaebeBrett, hoelzer: readonly number[]): number[] => hoelzer.filter((h) => !b.hoelzer.includes(h));
/** legt ein Hölzchen um; null = Platz belegt oder schon genug umgelegt */
export function legeUm(b: StaebeBrett, s: StaebeStand, von: number, nach: number): StaebeStand | null {
  if (!s.hoelzer.includes(von) || s.hoelzer.includes(nach) || nach < 0 || nach >= platzZahl(b)) return null;
  const neu = [...s.hoelzer.filter((h) => h !== von), nach].sort((p, q) => p - q);
  return umgelegt(b, neu).length > b.umlegen ? null : { ...s, hoelzer: neu };
}

const punkt = ([x, y]: Zelle) => `${x},${y}`;
/** hängen alle Hölzchen über ihre Enden zusammen? */
export function haengtZusammen(feld: Feld, hoelzer: readonly number[]): boolean {
  if (!hoelzer.length) return true;
  const da = new Set([punkt(platzEnden(feld, hoelzer[0])[0])]);
  for (let neu = true; neu;) {
    neu = false;
    for (const h of hoelzer) { const [a, b] = platzEnden(feld, h).map(punkt); if (da.has(a) !== da.has(b)) { da.add(a); da.add(b); neu = true; } }
  }
  return hoelzer.every((h) => da.has(punkt(platzEnden(feld, h)[0])));
}

export type Achse = "senkrecht" | "waagerecht" | "steigend" | "fallend";
/** Symmetrie der Figur: Achsen durch die Mitte ihres Rahmens; dreht = 1, 2 (halbe) oder 4 (viertel Drehung) */
export function symmetrie(feld: Feld, hoelzer: readonly number[]): { mitte: Zelle; achsen: Achse[]; dreht: 1 | 2 | 4 } {
  const strecken = hoelzer.map((h) => platzEnden(feld, h)), xs = strecken.flat().map((p) => p[0]), ys = strecken.flat().map((p) => p[1]);
  // Mitte mal 2 bleibt ganzzahlig
  const mx = Math.min(...xs) + Math.max(...xs), my = Math.min(...ys) + Math.max(...ys);
  const form = (a: Zelle, b: Zelle) => [punkt(a), punkt(b)].sort().join(" "), da = new Set(strecken.map(([a, b]) => form([2 * a[0] - mx, 2 * a[1] - my], [2 * b[0] - mx, 2 * b[1] - my])));
  const bleibt = (bild: (x: number, y: number) => Zelle) => strecken.every(([a, b]) => da.has(form(bild(2 * a[0] - mx, 2 * a[1] - my), bild(2 * b[0] - mx, 2 * b[1] - my))));
  const achsen: Achse[] = [];
  if (!strecken.length) return { mitte: [0, 0], achsen, dreht: 1 };
  if (bleibt((x, y) => [-x || 0, y])) achsen.push("senkrecht");
  if (bleibt((x, y) => [x, -y || 0])) achsen.push("waagerecht");
  if (bleibt((x, y) => [y, x])) achsen.push("steigend");
  if (bleibt((x, y) => [-y || 0, -x || 0])) achsen.push("fallend");
  return { mitte: [mx / 2, my / 2], achsen, dreht: bleibt((x, y) => [-y || 0, x]) ? 4 : bleibt((x, y) => [-x || 0, -y || 0]) ? 2 : 1 };
}

const REIHE = (nr: number, n: number, [erst, letzt]: [string, string], art: string) => (nr === 0 ? erst : nr === n - 1 ? letzt : `in der ${["ersten", "zweiten", "dritten", "vierten", "fünften"][nr]} ${art}`);
/** „das waagerechte Hölzchen ganz oben rechts“ */
export function platzWorte(feld: Feld, nr: number): string {
  const [[x, y], [x2]] = platzEnden(feld, nr), drittel = (i: number, n: number, w: [string, string]) => (i === 0 ? w[0] : i === n - 1 ? w[1] : n === 3 ? "in der Mitte" : `an ${i + 1}. Stelle`);
  return x !== x2
    ? `das waagerechte Hölzchen ${REIHE(feld.zeilen - 1 - y, feld.zeilen, ["ganz oben", "ganz unten"], "Reihe von oben")} ${drittel(x, feld.spalten - 1, ["links", "rechts"])}`
    : `das senkrechte Hölzchen ${REIHE(x, feld.spalten, ["ganz links", "ganz rechts"], "Spalte")} ${drittel(feld.zeilen - 2 - y, feld.zeilen - 1, ["oben", "unten"])}`;
}

const strecke = (b: Feld, h: number) => platzEnden(b, h).map(([x, y]) => `(${x} | ${y})`).join(" bis ");
const lies = (v: Versuch) => { const brett = v.brett as Brett as StaebeBrett, { hoelzer } = v.stand as StaebeStand; return { brett, hoelzer }; };

knobelArt("staebe", {
  leer: (b) => ({ art: "staebe", hoelzer: [...b.hoelzer] }),
  istStand: (w) => Array.isArray(w.hoelzer) && w.hoelzer.length <= 80 && w.hoelzer.every((k, i, liste) => Number.isInteger(k) && k >= 0 && k < 200 && (i === 0 || liste[i - 1] < k)),
  passt: (b, s) => s.hoelzer.length === b.hoelzer.length && s.hoelzer.every((h) => h < platzZahl(b)) && umgelegt(b, s.hoelzer).length <= b.umlegen,
  fehlt: (b, s) => (umgelegt(b, s.hoelzer).length ? null : "Lege zuerst ein Hölzchen um."),
  brettText: (b) => `Punktefeld mit ${b.spalten} mal ${b.zeilen} Punkten, (0 | 0) ist unten links. Hölzchen: ${b.hoelzer.map((h) => strecke(b, h)).join(", ")}.`,
  standText: (b, s) => { const neu = umgelegt(b, s.hoelzer), weg = b.hoelzer.filter((h) => !s.hoelzer.includes(h)); return neu.length ? `weg: ${weg.map((h) => strecke(b, h)).join(", ")}; neu: ${neu.map((h) => strecke(b, h)).join(", ")}` : "nichts umgelegt"; },
  nachbarn: (b, l) => umgelegt(b, l.hoelzer).flatMap((h) => Array.from({ length: platzZahl(b) }, (_, n) => n).filter((n) => !l.hoelzer.includes(n)).map((n) => ({ ...l, hoelzer: [...l.hoelzer.filter((q) => q !== h), n].sort((p, q) => p - q) }))),
  teile: (s) => s.hoelzer,
});

/** alle Hölzchen hängen zusammen */
knobelRegel("staebe.zusammen", (v) => { const { brett, hoelzer } = lies(v); return haengtZusammen(brett, hoelzer) ? null : "Die Figur ist auseinandergefallen. Alle Hölzchen sollen zusammenhängen."; });
/** Achsenzahl und Drehung. Daten: achsen (0, 1, 2, 4), dreht (1, 2, 4) */
knobelRegel("staebe.symmetrie", (v, d) => {
  const { brett, hoelzer } = lies(v), ist = symmetrie(brett, hoelzer), wort = (n: number) => (n === 0 ? "keine Symmetrieachse" : n === 1 ? "eine Symmetrieachse" : `${n === 2 ? "zwei" : "vier"} Symmetrieachsen`);
  if (ist.achsen.length !== d.achsen) return `Deine Figur hat ${wort(ist.achsen.length)}. Gesucht ${d.achsen === 0 ? "ist keine" : d.achsen === 1 ? "ist eine" : `sind ${d.achsen === 2 ? "zwei" : "vier"}`}.`;
  if (d.dreht === 4 && ist.dreht !== 4) return "Nach einer Vierteldrehung sieht die Figur anders aus. Sie soll gleich aussehen.";
  if (d.dreht === 2 && ist.dreht === 1) return "Nach einer halben Drehung sieht die Figur anders aus. Sie soll gleich aussehen.";
  if (d.dreht === 2 && ist.dreht === 4 && d.achsen === 0) return "Schon nach einer Vierteldrehung sieht die Figur gleich aus. Da soll sie anders aussehen.";
  return null;
});
