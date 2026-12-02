// Jahrgang 12/13 · Kapitel 6 (Datei k12-k6a): gemeinsame Helfer für util-k12-k6a-*.ts (Normalen-/Koordinatengleichung, Vektorprodukt, Spurpunkte).
// Baut auf util-k12-k6.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP6.md.

import type { Content, Rng } from "../types";
import { N, pm, cl, fm, tp, tn, shuffle, pick, dotV, subV, crossV, texVec, texDot, texPl, mt, mx, step, type V3, type Pl, plFromNormal, primitiveVec, gcdV, isZeroV, randV, retry, coin } from "./util-k12-k6";
import type { Mistake, NumberGap } from "../types";

/** Fehlerkarte zu einem Zahlfeld: [Wert, Rückmeldung, nächster Handgriff?, Warum?, Stichwort?, Regel?, korrigierte Zeile?] */
export type NFWrong = readonly [number, string, string?, string?, string?, string?, string?];

export const AX = ["x₁", "x₂", "x₃"];
export const AXT = ["x_1", "x_2", "x_3"];
export const SUBS = ["₁", "₂", "₃"];

/** Zahlfeld mit Fehlerwerten (Fehlwert ≠ Lösung wird von N geprüft) */
export function nf(answer: number, wrongs: readonly NFWrong[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const ms: Mistake[] = wrongs.map(([v, m, nx, why, tag, rule, sh]) => {
    const w = pm(cl(v), m, why, nx ?? "Rechne Schritt für Schritt nach.", 0, sh ?? `Richtig: ${fm(answer)}.`);
    if (tag) w.tag = tag;
    if (rule) w.rule = rule;
    return w;
  });
  return N(answer, ms, { width: 3, ...extra });
}
/** Fehlerkarte einer Auswahl: Meldung oder vollständige Angaben */
export type ChoiceMsg = string | { message: string; why?: string; tag?: string; rule?: string; next?: string; short?: string; row?: number };
/** Ja/Nein in fester Reihenfolge (ja = 0, nein = 1; showIf-fähig); wrongMsg = Rückmeldung für die falsche Antwort */
export function ynFixed(yes: boolean, wrongMsg: string, next = "Prüfe noch einmal Schritt für Schritt.", row = 0, extra: { why?: string; tag?: string; rule?: string; short?: string } = {}): Content {
  return { t: "choice", options: ["ja", "nein"], answer: [yes ? 0 : 1], mistakes: [{ option: yes ? 1 : 0, message: wrongMsg, why: extra.why, tag: extra.tag, rule: extra.rule, next, row, short: extra.short ?? `Richtig: ${yes ? "ja" : "nein"}.` }] };
}
/** Auswahl in fester Reihenfolge; msgs je falscher Option */
export function fixedChoice(options: readonly string[], right: number, msgs: Record<number, ChoiceMsg> = {}, next = "Prüfe noch einmal Schritt für Schritt.", row = 0): Content {
  const mistakes = Object.entries(msgs).filter(([k]) => Number(k) !== right).map(([k, m]) => {
    const d = typeof m === "string" ? { message: m } : m;
    return { option: Number(k), message: d.message, why: d.why, tag: d.tag, rule: d.rule, next: d.next ?? next, row: d.row ?? row, short: d.short ?? options[right] };
  });
  return { t: "choice", options: [...options], answer: [right], ...(mistakes.length ? { mistakes } : {}) };
}
/** Auswahl gemischt (Position und damit Länge der richtigen Option wechseln mit dem Seed) */
export function mixChoice(rng: Rng, right: { text: string }, wrongs: readonly { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number }[], row = 0): Content {
  type Opt = { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number; r?: boolean };
  const all = shuffle(rng, [{ ...right, r: true } as Opt, ...wrongs.map((w) => ({ ...w, r: false } as Opt))]);
  const answer = all.findIndex((o) => o.r);
  const mistakes = all.map((o, i) => (!o.r && o.message ? { option: i, message: o.message, why: o.why, tag: o.tag, rule: o.rule, next: o.next ?? "Prüfe noch einmal Schritt für Schritt.", row: o.row ?? row, short: o.short ?? right.text } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: all.map((o) => o.text), answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}
/** Formel in Option/Text */
export const D$ = (tex: string): string => `$${tex}$`;
/** Vektor als Optionstext */
export const vOpt = (v: readonly number[]): string => D$(texVec(v));
/** Zufällige Ebene n·x = d: Normalenvektor mit Komponenten −nMax … nMax, höchstens `zeros` Nullen, d aus einem ganzzahligen Punkt */
export function randPl6(rng: Rng, o: { nMax?: number; zeros?: number; minZeros?: number; dLo?: number; dHi?: number; primitive?: boolean; dNonZero?: boolean } = {}): Pl {
  return retry(() => {
    const n = randV(rng, -(o.nMax ?? 4), o.nMax ?? 4, { maxZeros: o.zeros ?? 1, minZeros: o.minZeros });
    if (isZeroV(n)) return null;
    if (o.primitive && gcdV(n) !== 1) return null;
    const P = randV(rng, -3, 4);
    const E = plFromNormal(n, P);
    if ((o.dNonZero ?? true) && E.d === 0) return null;
    if (E.d < (o.dLo ?? -30) || E.d > (o.dHi ?? 30)) return null;
    return E;
  });
}
/** Fehlerwerte für ein Skalarprodukt a·b: je negativem Summanden ein Vorzeichenfehler, Summe der Koordinaten, negiertes Ergebnis */
export function dotWrongs(a: readonly number[], b: readonly number[], sumWith?: readonly number[]): NFWrong[] {
  const val = dotV(a, b);
  const out: NFWrong[] = [];
  a.forEach((x, i) => {
    const t = x * b[i];
    if (t !== 0 && (x < 0 || b[i] < 0)) out.push([cl(val - 2 * t), "Prüfe die Vorzeichen: Ein Minus in einem der Faktoren ändert das Vorzeichen des Produkts.", "Rechne jedes Produkt einzeln, dann addiere.", "Ein Minus in einem Faktor macht genau dieses Produkt negativ; es wird beim Addieren abgezogen.", "Vorzeichen", "Minus mal Plus ergibt Minus.", "Jedes Produkt einzeln mit Vorzeichen berechnen."]);
  });
  if (sumWith) out.push([cl(sumWith.reduce((s, x) => s + x, 0)), "Das ist die Summe der Koordinaten. Gefragt ist das Skalarprodukt: Multipliziere gleiche Komponenten und addiere dann.", "Multipliziere zuerst komponentenweise.", "Beim Skalarprodukt werden gleiche Komponenten multipliziert; die Koordinaten selbst werden nicht addiert.", "Koordinaten summiert", "a · b = a₁b₁ + a₂b₂ + a₃b₃.", "Gleiche Komponenten multiplizieren, dann addieren."]);
  if (val !== 0) out.push([-val, "Das Vorzeichen stimmt nicht: Rechne die Produkte einzeln und addiere sie.", "Rechne jedes Produkt einzeln, dann addiere.", "Das Vorzeichen des Ergebnisses ergibt sich aus der Summe der einzelnen Produkte.", "Vorzeichen", "Die Summe der Produkte trägt das Vorzeichen des größeren Betrags.", "Produkte einzeln mit Vorzeichen addieren."]);
  return out;
}
/** Lösungswegzeile `a\cdot b = a₁b₁ + … = Wert` */
export const dotLine = (la: string, a: readonly number[], b: readonly number[]): string => `${la}=${texDot(a, b)}=${tn(dotV(a, b))}`;
/** Zeile mit n-Name: `\vec{p}\cdot\vec{n}=…` */
export const dotLineV = (a: readonly number[], b: readonly number[], na = "\\vec{p}", nb = "\\vec{n}"): string => `\\begin{aligned}${na}\\cdot ${nb}&=${texDot(a, b)}\\\\&=${tn(dotV(a, b))}\\end{aligned}`;
/** Punkt als Text */
export const ptT = (name: string, p: readonly number[]): string => `${name}(${p.map(fm).join(" | ")})`;
/** Spalte im Fließtext */
export const vT = (v: readonly number[]): string => `(${v.map(fm).join(" | ")})ᵀ`;
/** Kleine Auswahl: höchstens n verschiedene Elemente aus xs (Reihenfolge zufällig) */
export const take = <T,>(rng: Rng, xs: readonly T[], n: number): T[] => shuffle(rng, [...xs]).slice(0, n);
export { step, mt, mx, tp, tn, texPl, subV, crossV, pick, coin, primitiveVec };
export type { V3, Pl };
