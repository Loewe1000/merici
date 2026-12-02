// Helfer für Klasse 7, Kapitel 2 (Prozent- und Zinsrechnung).
// Geld wird intern in Cent gerechnet, Prozentsätze in Zehnteln oder Hundertsteln Prozent (ganze Zahlen).
// Kommazahlen entstehen nur als ganze Zahl / Zehnerpotenz → keine Rundungsartefakte.

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, NumberGap, Step } from "../types";
import { gap } from "./util-k7b";

export const fmt = formatNumber;

/** Wert n · 10^−d (exakt, sofern n ganzzahlig) */
export const dv = (n: number, d: number) => n / 10 ** d;

/** Zahl mit Komma (höchstens 6 Nachkommastellen, Endnullen weg) */
export function nf(x: number): string {
  const r = Math.round(x * 1e6) / 1e6;
  return fmt(r);
}

/** Geld aus Cent: ganze Euro ohne Nachkommastellen, sonst zwei Stellen („12,50 €“) */
export function eur(c: number): string {
  if (c % 100 === 0) return fmt(c / 100) + " €";
  return eur2(c);
}

/** Geld aus Cent, immer zwei Nachkommastellen („408,00 €“) */
export function eur2(c: number): string {
  const sign = c < 0 ? "−" : "";
  const a = Math.abs(c);
  return `${sign}${fmt(Math.floor(a / 100))},${String(a % 100).padStart(2, "0")} €`;
}

/** Prozentsatz als Text („12,5 %“) */
export const pc = (p: number) => nf(p) + " %";

/** Prozentsatz mit fester einer Nachkommastelle („52,0 %“) */
export const pc1 = (p: number) => (Math.round(p * 10 + 1e-7) / 10).toFixed(1).replace(".", ",") + " %";

/** Zahlenlücke mit Kommataste und fester Mindestbreite (verrät die Stellenzahl nicht) */
export function ngap(answer: number, unit?: string, mistakes?: Mistake[], width = 5): NumberGap {
  const len = nf(answer).replace(/\s/g, "").length;
  return gap(answer, { decimal: true, width: Math.max(width, len), ...(unit ? { unit } : {}), ...(mistakes ? { mistakes } : {}) });
}

/** Geldlücke aus Cent */
export const egap = (c: number, mistakes?: Mistake[]) => ngap(c / 100, "€", mistakes?.map((x) => ({ ...x, value: Math.round(x.value * 1e4) / 1e6 })), 7);

/** Geld-Fehlerhinweis in Cent (wird von egap in Euro umgerechnet) */
export const mc = (cents: number, message: string): Mistake => ({ value: cents, message });

/**
 * Zusatz hinter der Formel p = W/G · 100: Die Rechnung ergibt nur die Zahl p. Das Prozentzeichen kommt danach („also 84,1 %“),
 * nicht hinter „· 100“ (TeX; num = Zahl als TeX).
 */
export const alsoPct = (num: string) => `${num} \\quad \\text{also } ${num}\\,\\%`;

/** Prozentlücke */
export const pgap = (p: number, mistakes?: Mistake[]) => ngap(p, "%", mistakes);

/** kaufmännisch runden: a / b auf ganze Zahl (a, b ≥ 0, ganzzahlig) */
export const roundDiv = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

/** K · (f / 10^k)^n in Cent, exakt mit BigInt; mode round (kaufmännisch) oder floor */
export function powCents(cents: number, fNum: number, fDigits: number, n: number, mode: "round" | "floor" = "round"): number {
  const num = BigInt(cents) * BigInt(fNum) ** BigInt(n);
  const den = (10n ** BigInt(fDigits)) ** BigInt(n);
  if (mode === "floor") return Number(num / den);
  return Number((2n * num + den) / (2n * den));
}

/** Zeile im Dreisatz-Schema */
export interface DsRow { left: Inline[]; right: Inline[]; op?: Inline[] }

/**
 * Dreisatz-Schema als Tabelle: links | ≙ | rechts | Rechenschritt (gilt für beide Seiten). Die App zeichnet den
 * Rechenschritt als gebogene Pfeile links und rechts (table.arrows, mirror; zählt nicht zum Fingerabdruck).
 */
export function dreisatz(head: [string, string], rows: DsRow[]): Content {
  return {
    t: "table",
    head: [[head[0]], [""], [head[1]], ["Schritt (beide Seiten)"]],
    rows: rows.map((row) => [row.left, ["≙"], row.right, row.op ? ["↓ ", ...row.op] : [""]]),
    arrows: { right: true, mirror: true, ...(rows.length === 3 ? { unit: 1 } : {}), ...(rows.length > 1 ? { result: rows.length - 1 } : {}) },
  };
}

export const mkStep = (instruction: string, content: Content[], hint: string, explanation: string, hintRetry?: string): Step => ({ instruction, content, hint, explanation, ...(hintRetry ? { hintRetry } : {}) });

/** Namen ohne s-Endung (für „Leas Buch“) */
export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Paul", "Mila", "Ben", "Ida", "Noah", "Lina", "Emil", "Frieda", "Jonte", "Nele", "Luca", "Maja", "Tom", "Aylin", "Can", "Sophie", "Leon"];
