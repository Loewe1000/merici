// Rechenzeilen mit Einheiten in jedem Glied (Lehrer-Regel: „G = 12 dm · 5 dm : 2 = 30 dm²“, nicht „12 · 5 : 2 = 30 dm²“).
// Die Zeilen sind Klartext – die Anzeige setzt sie zentral als Formel (src/content/formula.ts), MCP und Aufgaben-Dump
// lesen sie unverändert.
//
//   qty(12, "dm")                                   eine Größe
//   calcLine("G", [qty(12, "dm"), "·", qty(5, "dm"), ":", 2], qty(30, "dm²"))
//     → "G = 12 dm · 5 dm : 2 = 30 dm²"
//   calcLine("O", [[2, "·", qty(9, "cm"), "·", qty(8, "cm"), "+", …], [qty(144, "cm²"), "+", …]], qty(212, "cm²"))
//     → "O = 2 · 9 cm · 8 cm + … = 144 cm² + … = 212 cm²"     (Zwischenstufen als weitere Listen)
//   calcLine("c", [["√", "(", …, ")"]], qty(13.6, "cm"), { approx: true })  → „≈“ vor dem Ergebnis
//
// Geprüft wird (Fehler = Ausnahme beim Erzeugen, fällt im Selbsttest auf):
//   • Einheiten: Längen mal Längen → Fläche (cm · cm = cm²), Fläche mal Länge → Volumen, Fläche : Länge → Länge,
//     Summen nur aus gleichen Einheiten, Zahl ohne Einheit lässt die Einheit stehen (· 2, : 2).
//     Das Ergebnis jeder Stufe muss die Einheit des Ergebnisses haben.
//   • Wert: jede Stufe ergibt (ohne approx) das Ergebnis; mit approx bis auf 1 % (gerundete Zwischenwerte).
// Gemischte Längeneinheiten in einem Produkt (cm · m) sind ein Fehler: erst umrechnen.

import { formatNumber } from "@app/src/content/check";

/** Größe: Maßzahl und Einheit („cm“, „cm²“, „m³“, „€“, „%“, „kg“ …); ohne Einheit eine reine Zahl */
export interface Qty { v: number; u?: string }

export const qty = (v: number, u?: string): Qty => (u ? { v, u } : { v });

/** Rechenzeichen und Klammern in einer Kette */
export type CalcOp = "+" | "−" | "·" | ":" | "(" | ")" | "√";
export type CalcTerm = Qty | number | CalcOp;

const LENGTH = new Set(["mm", "cm", "dm", "m", "km"]);
const POW: Record<string, number> = { "²": 2, "³": 3 };
const SUP = ["", "", "²", "³"];

/** Einheit als Basis + Hochzahl: „cm²“ → { base: "cm", pow: 2 }; leer = reine Zahl */
interface Dim { base: string; pow: number }
const NONE: Dim = { base: "", pow: 0 };

function parseUnit(unit: string | undefined): Dim {
  if (!unit) return NONE;
  const m = unit.match(/^(.*?)([²³])?$/)!;
  return { base: m[1], pow: m[2] ? POW[m[2]] : 1 };
}

const unitText = (dim: Dim) => (dim.pow === 0 ? "" : dim.pow === 1 ? dim.base : `${dim.base}${SUP[dim.pow] ?? `^${dim.pow}`}`);

/** Text einer Größe: „12 dm“, „30 dm²“, „2,5“; Geld mit zwei Nachkommastellen */
export function qtyText(q: Qty | number): string {
  if (typeof q === "number") return formatNumber(q);
  const num = q.u === "€" ? q.v.toFixed(2).replace(".", ",") : formatNumber(q.v);
  return q.u ? `${num} ${q.u}` : num;
}

function mul(a: Dim, b: Dim, where: string): Dim {
  if (!a.pow) return b;
  if (!b.pow) return a;
  if (a.base !== b.base) throw new Error(`calcLine: ${where}: ${unitText(a)} · ${unitText(b)} – erst in dieselbe Einheit umrechnen`);
  if (!LENGTH.has(a.base)) throw new Error(`calcLine: ${where}: ${unitText(a)} · ${unitText(b)} ergibt keine sinnvolle Einheit`);
  return { base: a.base, pow: a.pow + b.pow };
}

function div(a: Dim, b: Dim, where: string): Dim {
  if (!b.pow) return a;
  if (a.base !== b.base) throw new Error(`calcLine: ${where}: ${unitText(a)} : ${unitText(b)} – Einheiten passen nicht`);
  return a.pow === b.pow ? NONE : { base: a.base, pow: a.pow - b.pow };
}

function add(a: Dim, b: Dim, where: string): Dim {
  if (a.base === b.base && a.pow === b.pow) return a;
  throw new Error(`calcLine: ${where}: ${unitText(a) || "Zahl"} ± ${unitText(b) || "Zahl"} – Summanden brauchen dieselbe Einheit`);
}

interface Val { v: number; d: Dim }

/** Kette auswerten (Punkt vor Strich, Klammern, √ vor einem Glied/einer Klammer) – Wert und Einheit */
function evaluate(terms: readonly CalcTerm[], where: string): Val {
  let i = 0;
  const atom = (): Val => {
    const t = terms[i++];
    if (t === "(") {
      const inner = sum();
      if (terms[i++] !== ")") throw new Error(`calcLine: ${where}: „)“ fehlt`);
      return inner;
    }
    if (t === "√") {
      const arg = atom();
      if (arg.d.pow % 2) throw new Error(`calcLine: ${where}: Wurzel aus ${unitText(arg.d)}`);
      return { v: Math.sqrt(arg.v), d: arg.d.pow ? { base: arg.d.base, pow: arg.d.pow / 2 } : NONE };
    }
    if (typeof t === "number") return { v: t, d: NONE };
    if (t && typeof t === "object") return { v: t.v, d: parseUnit(t.u) };
    throw new Error(`calcLine: ${where}: Glied erwartet, „${String(t)}“ gefunden`);
  };
  const product = (): Val => {
    let left = atom();
    while (terms[i] === "·" || terms[i] === ":") {
      const op = terms[i++];
      const right = atom();
      left = op === "·" ? { v: left.v * right.v, d: mul(left.d, right.d, where) } : { v: left.v / right.v, d: div(left.d, right.d, where) };
    }
    return left;
  };
  const sum = (): Val => {
    let left = product();
    while (terms[i] === "+" || terms[i] === "−") {
      const op = terms[i++];
      const right = product();
      left = { v: op === "+" ? left.v + right.v : left.v - right.v, d: add(left.d, right.d, where) };
    }
    return left;
  };
  const out = sum();
  if (i < terms.length) throw new Error(`calcLine: ${where}: unerwartetes „${String(terms[i])}“`);
  return out;
}

/** Glieder als Text: „12 dm · 5 dm : 2“, „√(25 cm²)“ */
export function termsText(terms: readonly CalcTerm[]): string {
  let out = "";
  terms.forEach((t, n) => {
    const prev = terms[n - 1];
    let text = typeof t === "string" ? t : qtyText(t);
    // Wurzel aus einer Größe mit Einheit: „√(169 cm²)“
    if (prev === "√" && typeof t === "object" && t.u) text = `(${text})`;
    const tight = n === 0 || t === ")" || prev === "(" || prev === "√";
    out += (tight ? "" : " ") + text;
  });
  return out;
}

export interface CalcLineOptions {
  /** „≈“ vor dem Ergebnis (gerundet); Wertprüfung bis auf 1 % */
  approx?: boolean;
  /** Wert nicht prüfen (z. B. bewusst falsche Rechnung in Fehler-Aufgaben) – Einheiten werden trotzdem geprüft */
  noValueCheck?: boolean;
}

/**
 * Rechenzeile „lhs = Glieder = … = Ergebnis“ mit Einheit in jedem Glied. stages: eine Gliederliste oder mehrere
 * (Zwischenstufen). lhs darf leer sein („12 dm · 5 dm = 60 dm²“).
 */
export function calcLine(lhs: string, stages: readonly CalcTerm[] | readonly (readonly CalcTerm[])[], result: Qty | number, opts: CalcLineOptions = {}): string {
  const list = (Array.isArray(stages[0]) ? stages : [stages]) as readonly (readonly CalcTerm[])[];
  const want = typeof result === "number" ? { v: result, d: NONE } : { v: result.v, d: parseUnit(result.u) };
  list.forEach((terms, n) => {
    const where = `${lhs || "Zeile"}, Stufe ${n + 1}`;
    const got = evaluate(terms, where);
    if (got.d.base !== want.d.base || got.d.pow !== want.d.pow) throw new Error(`calcLine: ${where}: ergibt ${unitText(got.d) || "Zahl"}, Ergebnis hat ${unitText(want.d) || "keine Einheit"}`);
    if (!opts.noValueCheck) {
      const tol = opts.approx ? 0.01 * Math.abs(want.v) + 1e-9 : 1e-9 * Math.max(1, Math.abs(want.v));
      if (Math.abs(got.v - want.v) > tol) throw new Error(`calcLine: ${where}: ergibt ${got.v}, Ergebnis ist ${want.v}`);
    }
  });
  const parts = list.map(termsText);
  const last = qtyText(result);
  return `${lhs ? `${lhs} = ` : ""}${parts.join(" = ")} ${opts.approx ? "≈" : "="} ${last}`;
}

/** Einheit des Ergebnisses eines Produkts/Quotienten (ohne Werte): unitOf("cm", "·", "cm") → "cm²" */
export function unitOf(...terms: (string | CalcOp)[]): string {
  const asTerms: CalcTerm[] = terms.map((t) => (["+", "−", "·", ":", "(", ")", "√"].includes(t) ? (t as CalcOp) : qty(1, t || undefined)));
  return unitText(evaluate(asTerms, "unitOf").d);
}
