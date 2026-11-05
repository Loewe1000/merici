// Jahrgang 12/13 · Kapitel 6 (Datei k12-k6c): gemeinsame Helfer für util-k12-k6c-*.ts (Lage Gerade–Ebene 6.4, Lage von Ebenen 6.5).
// Baut auf util-k12-k6.ts / util-k12-k6a.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP6.md.

import type { Content, MathContent, Rng } from "../types";
import { mx, mt, fm, cl, tn, tp, texVec, texPl, texDotBr, glInput, type Pl, type V3, type Wrong, N, pm, shuffle, pick, dotV } from "./util-k12-k6";
import { type Row, elimTrace, elimMath, backSub, backParts, classify, nTex, ROWN, termTex, rowTex as sysRowTex } from "./util-k12-k1a";

/** Regel „dieselbe Ebene“ für coordEq */
export const kgSame = (E: Pl) => ({ is: "sameAs" as const, n: [...E.n], d: E.d });

/** Gerade h: x = p + t·u als offene Antwort mit Lage zu E (Gruppe lageGE); p, u = Musterlösung */
export function lgeInput(name: string, p: readonly number[], u: readonly number[], E: Pl, rel: "intersect" | "intersectOrthogonal" | "intersectSlant" | "parallel" | "inside", at?: readonly number[]): MathContent {
  const out = glInput(name, p, u, {});
  out.groups = [...(out.groups ?? []), { kind: "lageGE", p: [0, 1, 2], u: [3, 4, 5], E: { n: [...E.n], d: E.d }, rel, ...(at ? { at: [...at] } : {}) }];
  return out;
}

/** Bruch ☐/☐ mit Wert n/d als Gruppe (Zähler, Nenner); lead/trail = TeX davor/dahinter */
export function fracInput(lead: string, n: number, d: number, trail = ""): MathContent {
  const f = mx().t(lead);
  const i = f.slots.length;
  f.slots.push(N(n, [], { width: 2 }), N(d, [], { width: 2 }));
  f.tex += `\\frac{\\slot{${i}}}{\\slot{${i + 1}}}${trail}`;
  f.groups.push({ kind: "frac", num: i, den: i + 1, value: [n, d] });
  return f.done("left");
}

/** Zahl mit Komma und „−“ als Text */
export const fN = (x: number): string => fm(x);
/** Optionstext aus TeX */
export const dlr = (tex: string): string => `$${tex}$`;

/** größter gemeinsamer Teiler */
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Fehlerwerte für ein Skalarprodukt (Vorzeichenfehler je negativem Produkt) – hier als Wrong-Liste für Zahlfelder */
export function dotMis(a: readonly number[], b: readonly number[]): [number, string, string?][] {
  const val = dotV(a, b);
  const out: [number, string, string?][] = [];
  a.forEach((x, i) => {
    const t = x * b[i];
    if (t !== 0 && (x < 0 || b[i] < 0)) out.push([cl(val - 2 * t), "Prüfe die Vorzeichen: Ein Minus in einem der Faktoren ändert das Vorzeichen des Produkts.", "Rechne jedes Produkt einzeln, dann addiere."]);
  });
  if (val !== 0) out.push([-val, "Das Vorzeichen stimmt nicht: Rechne die Produkte einzeln und addiere sie."]);
  return out;
}

/** Eintrag aus Variablen: a·x_i-Summe als Text „2x₁ − x₂“ mit Koeffizienten (nur Text) */
export const AXN = ["x₁", "x₂", "x₃"];

/** Koordinatengleichung nach dem Schema c₁x₁ + … = d mit Parameter a: Koeffizient c = c0 + c1·a (TeX), 1 und 0 entfallen */
export function coefA(c0: number, c1: number, v: string, par = "a"): string {
  if (c0 === 0 && c1 === 0) return "";
  if (c1 === 0) return `${c0 < 0 ? "-" : "+"}${Math.abs(c0) === 1 ? "" : tn(Math.abs(c0))}${v}`;
  if (c0 === 0) return `${c1 < 0 ? "-" : "+"}${Math.abs(c1) === 1 ? "" : tn(Math.abs(c1))}${par}${v}`;
  return `+\\left(${c1 === 1 ? "" : c1 === -1 ? "-" : tn(c1)}${par}${c0 < 0 ? "-" : "+"}${tn(Math.abs(c0))}\\right)${v}`;
}
/** rechte Seite d0 + d1·a */
export function constA(d0: number, d1: number, par = "a"): string {
  if (d0 === 0 && d1 === 0) return "0";
  const a1 = d1 === 0 ? "" : `${d1 < 0 ? "-" : ""}${Math.abs(d1) === 1 ? "" : tn(Math.abs(d1))}${par}`;
  if (d0 === 0) return a1;
  if (d1 === 0) return tn(d0);
  return `${tn(d0)}${d1 < 0 ? "" : "+"}${a1}`;
}
const stripLead = (s: string): string => (s.startsWith("+") ? s.slice(1) : s);
/** Gleichung (n0 + a·n1)·x = d0 + a·d1 als TeX */
export function texScar(n0: readonly number[], n1: readonly number[], d0: number, d1: number, name = "E_a", par = "a"): string {
  const lhs = stripLead([0, 1, 2].map((i) => coefA(n0[i], n1[i], `x_${i + 1}`, par)).join(""));
  return `${name}\\colon\\ ${lhs || "0"}=${constA(d0, d1, par)}`;
}

/** Spaltenvektor mit Buchstaben (Zahlen oder TeX-Texte) */
export const vecSym = (items: readonly (number | string)[]): string => `\\begin{pmatrix}${items.map((x) => (typeof x === "number" ? tn(x) : x)).join("\\\\")}\\end{pmatrix}`;

/** Lösungsweg des Gauß-Verfahrens für ein 3×3-System (Zeilen Pl) bis zur Stufenform: Rechenblöcke je Zeilenoperation (aligned) */
export function gaussBlocks(rows: readonly Pl[], names: readonly string[] = ROWN): { tex: string[]; tri: Row[] } | null {
  const sys: Row[] = rows.map((r) => ({ a: [...r.n], c: r.d }));
  const tr = elimTrace(sys);
  if (!tr) return null;
  const vars = ["x_1", "x_2", "x_3"];
  return { tex: tr.steps.map((e) => elimMath(e, names, vars)), tri: tr.tri };
}
export { elimTrace, elimMath, backSub, backParts, classify, nTex, ROWN, termTex, sysRowTex };
export type { Row };

/** Zufällige Auswahl ohne Wiederholung */
export const take = <T,>(rng: Rng, xs: readonly T[], n: number): T[] => shuffle(rng, [...xs]).slice(0, n);

/** Skalarprodukt als Rechnung in aligned: label = Σ Produkte (nach zwei Summanden umbrochen) = Wert [tail] */
export const dotEq = (label: string, a: readonly number[], b: readonly number[], tail = ""): string =>
  `\\begin{aligned}${label}&=${texDotBr(a, b)}\\\\&=${tn(dotV(a, b))}${tail}\\end{aligned}`;
/** Koordinatengleichung als offene Antwort in zwei Zeilen (schmale Bildschirme): E: ☐x₁ + ☐x₂ + ☐x₃ / = ☐ */
export function kgInput2(sol: Pl, rule: Extract<NonNullable<MathContent["groups"]>[number], { kind: "coordEq" }>["rule"], o: { name?: string } = {}): MathContent {
  const f = mx().t(`\\begin{aligned}${o.name ?? "E"}\\colon\\ &`);
  f.num(sol.n[0], [], { width: 3 }).t("\\,x_1+");
  f.num(sol.n[1], [], { width: 3 }).t("\\,x_2+");
  f.num(sol.n[2], [], { width: 3 }).t("\\,x_3\\\\&=");
  f.num(sol.d, [], { width: 3 }).t("\\end{aligned}");
  const out = f.done("left");
  out.groups = [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule }];
  return out;
}

/** Anzahl Nullen */
export const zeros = (v: readonly number[]): number => v.filter((x) => x === 0).length;
export type { Content, V3, Wrong };
export { mx, mt, texVec, texPl, tp, pick, pm };
