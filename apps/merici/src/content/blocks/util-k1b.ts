// Gemeinsame Helfer für die Blöcke 1.5–1.8 (Größen schätzen, umrechnen, Kommaschreibweise, Maßstab).
// Alle Größen werden intern als ganze Zahlen in der kleinsten Einheit gerechnet (mm, mg, ct, s).
// Kommazahlen entstehen nur durch Division ganzer Zahlen durch 10, 100, 1000 … → keine Rundungsartefakte.

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, NumberGap, Rng, SelectGap } from "../types";

export const fmt = formatNumber;

// ---------------------------------------------------------------------------
// Zufall

export const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];
export const chance = (rng: Rng, p: number) => rng() < p;

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const sample = <T,>(rng: Rng, items: readonly T[], count: number): T[] => shuffle(rng, items).slice(0, count);

export const NAMES = ["Tim", "Lea", "Ole", "Mia", "Jonas", "Emma", "Finn", "Lina", "Paul", "Hanna", "Ben", "Frieda", "Noah", "Ida"];

// ---------------------------------------------------------------------------
// Einheiten

export type Qty = "laenge" | "masse" | "geld" | "zeit";

export interface Unit {
  sym: string;
  /** Faktor zur kleinsten Einheit (mm, mg, ct, s) */
  f: number;
  qty: Qty;
  /** „Wie viele Meter …?“ */
  name: string;
}

export const U = {
  km: { sym: "km", f: 1_000_000, qty: "laenge", name: "Kilometer" },
  m: { sym: "m", f: 1000, qty: "laenge", name: "Meter" },
  dm: { sym: "dm", f: 100, qty: "laenge", name: "Dezimeter" },
  cm: { sym: "cm", f: 10, qty: "laenge", name: "Zentimeter" },
  mm: { sym: "mm", f: 1, qty: "laenge", name: "Millimeter" },
  t: { sym: "t", f: 1_000_000_000, qty: "masse", name: "Tonnen" },
  kg: { sym: "kg", f: 1_000_000, qty: "masse", name: "Kilogramm" },
  g: { sym: "g", f: 1000, qty: "masse", name: "Gramm" },
  mg: { sym: "mg", f: 1, qty: "masse", name: "Milligramm" },
  eur: { sym: "€", f: 100, qty: "geld", name: "Euro" },
  ct: { sym: "ct", f: 1, qty: "geld", name: "Cent" },
  d: { sym: "d", f: 86_400, qty: "zeit", name: "Tage" },
  h: { sym: "h", f: 3600, qty: "zeit", name: "Stunden" },
  min: { sym: "min", f: 60, qty: "zeit", name: "Minuten" },
  s: { sym: "s", f: 1, qty: "zeit", name: "Sekunden" },
} satisfies Record<string, Unit>;

/** Einheiten je Größenart, groß → klein */
export const UNITS_OF: Record<Qty, Unit[]> = {
  laenge: [U.km, U.m, U.dm, U.cm, U.mm],
  masse: [U.t, U.kg, U.g, U.mg],
  geld: [U.eur, U.ct],
  zeit: [U.d, U.h, U.min, U.s],
};

export const QTY_NAME: Record<Qty, string> = { laenge: "Länge", masse: "Gewicht", geld: "Geld", zeit: "Zeit" };
export const QTY_ORDER: Qty[] = ["laenge", "masse", "zeit", "geld"];

/** Umrechnungszahl groß → klein */
export const factor = (big: Unit, small: Unit) => big.f / small.f;

/** 1 m = 100 cm */
export const convertLine = (big: Unit, small: Unit) => `1 ${big.sym} = ${fmt(factor(big, small))} ${small.sym}`;

/** Maßzahl von v (kleinste Einheit) in unit – exakt, da ganze Zahl / Zehnerpotenz bzw. Zeit ganzzahlig */
export const valIn = (v: number, unit: Unit) => v / unit.f;

/** Ist v in dieser Einheit eine ganze Zahl? */
export const whole = (v: number, unit: Unit) => v % unit.f === 0;

/** Darf v in der Einheit mit höchstens `maxDec` Nachkommastellen geschrieben werden? Zeit nie mit Komma. */
export function canWrite(v: number, unit: Unit, maxDec = 3): boolean {
  if (whole(v, unit)) return true;
  if (unit.qty === "zeit") return false;
  if (unit === U.eur) return true; // ct-genau → höchstens 2 Stellen
  return (v * 10 ** maxDec) % unit.f === 0;
}

/** „3 m“, „3,45 m“, „2,40 €“ – v in kleinster Einheit */
export function q(v: number, unit: Unit): string {
  if (unit === U.eur && v % 100 !== 0) {
    return `${fmt(Math.floor(v / 100))},${String(v % 100).padStart(2, "0")} €`;
  }
  return `${fmt(v / unit.f)} ${unit.sym}`;
}

/** „3 m 45 cm“ */
export function mixed(v: number, big: Unit, small: Unit): string {
  const a = Math.floor(v / big.f);
  const b = (v - a * big.f) / small.f;
  return `${fmt(a)} ${big.sym} ${fmt(b)} ${small.sym}`;
}

/** Größte Einheit (ohne dm), in der v ganzzahlig und ≥ 1 ist – so sagt man es im Alltag. */
export function niceUnit(v: number, qty: Qty): Unit {
  const units = UNITS_OF[qty].filter((unit) => unit !== U.dm);
  return units.find((unit) => whole(v, unit) && v >= unit.f) ?? units[units.length - 1];
}

export const niceText = (v: number, qty: Qty) => q(v, niceUnit(v, qty));

// ---------------------------------------------------------------------------
// Bausteine

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort, doppelte oder ungültige Werte werden entfernt. */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (!Number.isInteger(answer)) gap.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((item) => {
      if (!Number.isFinite(item.value) || item.value < 0 || Math.abs(item.value - answer) < 1e-9) return false;
      const key = Math.round(item.value * 1e6);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });

export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

export const CMP = ["<", "=", ">"];
export const cmpIndex = (a: number, b: number) => (a < b ? 0 : a === b ? 1 : 2);

/** Einfach- oder Mehrfachauswahl; Reihenfolge gemischt, Texte eindeutig. */
export function choice(rng: Rng, correct: string[], wrong: string[]): Content {
  const uniqueWrong = [...new Set(wrong)].filter((item) => !correct.includes(item));
  const options = shuffle(rng, [...correct, ...uniqueWrong]);
  const answer = correct.map((item) => options.indexOf(item)).sort((a, b) => a - b);
  return correct.length > 1 ? { t: "choice", options, answer, multiple: true } : { t: "choice", options, answer };
}

/** Sortieren: items mit Schlüssel; Kärtchen liegen nie schon richtig. */
export function sortNode(rng: Rng, items: { text: string; key: number }[], ascending: boolean, direction: string): Content {
  let shown = shuffle(rng, items);
  const target = () => [...shown.keys()].sort((a, b) => (ascending ? shown[a].key - shown[b].key : shown[b].key - shown[a].key));
  for (let i = 0; i < 20 && target().every((value, index) => value === index); i++) shown = shuffle(rng, items);
  if (target().every((value, index) => value === index)) shown = [...shown].reverse();
  return { t: "sort", items: shown.map((item) => item.text), answer: target(), direction };
}

/** Zuordnen: Paare (links → rechts); rechte Seite gemischt, eindeutig. */
export function matchNode(rng: Rng, pairs: { left: string; right: string }[], extraRight: string[] = []): Content {
  const right = shuffle(rng, [...new Set([...pairs.map((pair) => pair.right), ...extraRight])]);
  return { t: "match", left: pairs.map((pair) => pair.left), right, answer: pairs.map((pair) => right.indexOf(pair.right)) };
}

/** Fehlerhinweise für falsche Umrechnungszahlen. dir "down": a·x, "up": a:x (nur ganzzahlig). */
export function factorMistakes(a: number, big: Unit, small: Unit, dir: "down" | "up"): Mistake[] {
  const f = factor(big, small);
  const out: Mistake[] = [];
  for (const x of [10, 100, 1000, 60, 24]) {
    if (x === f) continue;
    const value = dir === "down" ? a * x : a / x;
    if (!Number.isInteger(value)) continue;
    const message = big.qty === "zeit" && x >= 100
      ? `Bei der Zeit ist die Umrechnungszahl nicht ${x}: ${convertLine(big, small)}.`
      : big.qty === "zeit"
        ? `Du hast mit ${x} gerechnet. Von ${big.sym} in ${small.sym} ist die Umrechnungszahl ${f}.`
        : `Die Umrechnungszahl von ${big.sym} in ${small.sym} ist ${fmt(f)}, nicht ${fmt(x)}.`;
    out.push({ value, message });
  }
  return out;
}

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
