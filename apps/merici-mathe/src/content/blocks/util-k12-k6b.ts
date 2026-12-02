// Jahrgang 12/13 · Kapitel 6 (Datei k12-k6b): gemeinsame Helfer für util-k12-k6b-*.ts (Umformen, Raumbild, Lage Gerade–Ebene).
// Baut auf util-k12-k6.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP6.md.

import type { Content, Mistake, NumberGap, Rng } from "../types";
import { N, pm, cl, fm, tn, tp, shuffle, pick, dotV, texDot, mt, retry, type Pl, type V3, texVec, texCrossNum, W, subV, crossV, mulV, isZeroV } from "./util-k12-k6";
import type { Wrong } from "./util-k12-k6";

/** Zweiter Tipp zum Vektorprodukt: erste Komponente als Produkt minus Produkt, dann die anderen beiden */
export const crossRetry = (u: readonly number[], w: readonly number[], ln = "\\vec{n}"): string =>
  `Erste Komponente von $${ln}$: $${tp(u[1])}\\cdot ${tp(w[2])}-${tp(u[2])}\\cdot ${tp(w[1])}$. Die anderen beiden Komponenten rechnest du genauso.`;
/** Wie crossRetry, aber mit Vektornamen statt Zahlen (wenn die Faktoren erst berechnet wurden) */
export const crossRetrySym = (lu: string, lw: string, ln = "\\vec{n}"): string =>
  `Erste Komponente von $${ln}$: $${lu}_2\\cdot ${lw}_3-${lu}_3\\cdot ${lw}_1$. Die anderen beiden Komponenten rechnest du genauso.`;
/** Zweiter Tipp zur rechten Seite d: erstes Produkt mit einer Koordinate des Stützvektors, ohne das Ergebnis */
export const dotRetry = (p: readonly number[], pn = "\\vec{p}"): string => {
  const k = p.findIndex((x) => x !== 0);
  if (k < 0) return `Bei $${pn}=\\vec{o}$ enthält jedes der drei Produkte die Null. Was folgt daraus für $d$?`;
  return `$d=\\vec{n}\\cdot ${pn}$: Das Produkt an der $x_{${k + 1}}$-Stelle ist $n_{${k + 1}}\\cdot ${tp(p[k])}$. Rechne die beiden anderen Produkte dazu.`;
};

export const AX = ["x₁", "x₂", "x₃"];
/** Wie AX, aber als TeX-Inhalt für den Einsatz innerhalb von $...$ */
export const AXT = ["x_1", "x_2", "x_3"];
export const SUBS = ["₁", "₂", "₃"];
export const E_AX: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Fehlerkarte zu einem Zahlfeld: [Wert, Rückmeldung, nächster Handgriff?, Warum?, Stichwort?, Regel?, korrigierte Zeile?] */
export type NFWrong = readonly [number, string, string?, string?, string?, string?, string?];
/** Zahlfeld mit Fehlerwerten (Fehlwert = Lösung wird übersprungen) */
export function nf(answer: number, wrongs: readonly NFWrong[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  const seen = new Set<number>();
  const ms: Mistake[] = [];
  for (const [v, m, nx, why, tag, rule, sh] of wrongs) {
    const val = cl(v);
    if (Math.abs(val - answer) < 1e-9 || seen.has(val)) continue;
    seen.add(val);
    const w = pm(val, m, why, nx ?? "Rechne Schritt für Schritt nach.", 0, sh ?? `Richtig: ${fm(answer)}.`);
    if (tag) w.tag = tag;
    if (rule) w.rule = rule;
    ms.push(w);
  }
  return N(answer, ms, { width: 3, ...extra });
}
/** Fehlerkarte einer Auswahl: Meldung oder vollständige Angaben */
export type ChoiceMsg = string | { message: string; why?: string; tag?: string; rule?: string; next?: string; short?: string; row?: number };
/** Ja/Nein in fester Reihenfolge (ja = 0, nein = 1) */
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
/** Auswahl gemischt (Position der richtigen Option wechselt mit dem Seed) */
export function mixChoice(rng: Rng, right: { text: string }, wrongs: readonly { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number }[], row = 0): Content {
  type Opt = { text: string; message?: string; next?: string; why?: string; tag?: string; rule?: string; short?: string; row?: number; r?: boolean };
  const all = shuffle(rng, [{ ...right, r: true } as Opt, ...wrongs.map((w) => ({ ...w, r: false } as Opt))]);
  const answer = all.findIndex((o) => o.r);
  const mistakes = all.map((o, i) => (!o.r && o.message ? { option: i, message: o.message, why: o.why, tag: o.tag, rule: o.rule, next: o.next ?? "Prüfe noch einmal Schritt für Schritt.", row: o.row ?? row, short: o.short ?? right.text } : null)).filter((m): m is NonNullable<typeof m> => !!m);
  return { t: "choice", options: all.map((o) => o.text), answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}
/** Formel in Option/Text */
export const D$ = (tex: string): string => `$${tex}$`;
export const vOpt = (v: readonly number[]): string => D$(texVec(v));
/** Spalte im Fließtext */
export const vT = (v: readonly number[]): string => `(${v.map(fm).join(" | ")})ᵀ`;
/** Punkt im Fließtext */
export const pT = (name: string, p: readonly number[], unit?: string): string => `${name}(${p.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`;

/** Fehlerwerte für ein Skalarprodukt a·b */
export function dotWrongs(a: readonly number[], b: readonly number[], sumWith?: readonly number[]): [number, string, string?][] {
  const val = dotV(a, b);
  const out: [number, string, string?][] = [];
  a.forEach((x, i) => {
    const t = x * b[i];
    if (t !== 0 && (x < 0 || b[i] < 0)) out.push([cl(val - 2 * t), "Prüfe die Vorzeichen: Ein Minus in einem der Faktoren ändert das Vorzeichen des Produkts.", "Rechne jedes Produkt einzeln, dann addiere."]);
  });
  if (sumWith) out.push([cl(sumWith.reduce((s, x) => s + x, 0)), "Das ist die Summe der Koordinaten. Gefragt ist das Skalarprodukt: Multipliziere gleiche Komponenten und addiere dann.", "Multipliziere zuerst komponentenweise."]);
  if (val !== 0) out.push([-val, "Das Vorzeichen stimmt nicht: Rechne die Produkte einzeln und addiere sie."]);
  return out;
}
/** Verbindungsvektor-Fehler: Gegenvektor, Summe */
export function diffWrongs(A: readonly number[], B: readonly number[], from = "A", to = "B"): Wrong[] {
  return [
    { v: subV(A, B), message: `Das ist der Gegenvektor (von ${to} nach ${from}); „Spitze minus Fuß“ heißt ${to} − ${from}.`, next: "Der Vektor zeigt vom Fuß zur Spitze: Spitze minus Fuß.", why: `Gerechnet wurde ${from} − ${to} statt ${to} − ${from}.`, tag: "Gegenvektor", short: `${to} − ${from} rechnen (Spitze minus Fuß).` },
    { v: A.map((x, i) => cl(x + B[i])), message: "Du hast addiert; ein Verbindungsvektor entsteht durch Subtrahieren.", next: "Spitze minus Fuß, Zeile für Zeile.", why: "Der Verbindungsvektor ist die Differenz der Ortsvektoren: Endpunkt minus Anfangspunkt.", tag: "addiert statt subtrahiert", short: `${to} − ${from} zeilenweise subtrahieren.` },
  ];
}
/** Fehlvektoren zum Vektorprodukt c = u × w */
export const crossWrongs = (c: V3, u?: readonly number[], w?: readonly number[]): Wrong[] => {
  const out: Wrong[] = [
    { v: [c[0], -c[1], c[2]], message: "Die mittlere Komponente ist u₃w₁ − u₁w₃, nicht umgekehrt: Das Vorzeichen ist vertauscht.", why: "Die zweite Komponente wird zyklisch gebildet: u₃w₁ − u₁w₃.", tag: "mittlere Komponente", short: "Zweite Komponente: u₃v₁ − u₁v₃ (zyklisch)." },
    { v: mulV(c, -1), message: "Das ist der Gegenvektor: Die Reihenfolge der Faktoren ändert das Vorzeichen.", why: "u × w = −(w × u); die Faktorenreihenfolge entscheidet über das Vorzeichen.", tag: "Gegenvektor", short: "Faktoren in der vorgegebenen Reihenfolge einsetzen." },
  ];
  if (u && w) out.push({ v: [u[0] * w[0], u[1] * w[1], u[2] * w[2]], message: "Das Vektorprodukt ist nicht das Produkt der Komponenten: Es steht senkrecht auf beiden Vektoren.", why: "Beim Vektorprodukt wird jede Komponente als Produkt minus Produkt gerechnet, nicht komponentenweise multipliziert.", tag: "komponentenweise multipliziert", short: "Kreuzregel: Jede Komponente ist ein Produkt minus ein Produkt." });
  return out;
};
/** Lösungswegzeile n = u × w (Kreuzregel mit Zahlen), ein Vektor je Zeile */
export const crossLine = (u: readonly number[], w: readonly number[], c: readonly number[], lu = "\\vec{u}", lw = "\\vec{w}", ln = "\\vec{n}") =>
  W("Vektorprodukt", "Kreuzregel: Jede Komponente ist ein Produkt minus ein Produkt (negative Zahlen in Klammern).",
    `\\begin{aligned}${ln}&=${lu}\\times ${lw}\\\\&=${texVec(u)}\\times ${texVec(w)}\\\\&=${texCrossNum(u, w)}\\\\&=${texVec(c)}\\end{aligned}`);
/** Lösungswegzeile d = n · p */
export const dLine = (n: readonly number[], p: readonly number[], pn = "\\vec{p}", unit?: string) =>
  W("Rechte Seite d", "d ist das Skalarprodukt von Normalenvektor und Stützvektor.",
    `\\begin{aligned}d&=\\vec{n}\\cdot ${pn}\\\\&=${texDotU(n, p, unit)}\\\\&=${tn(dotV(n, p))}${unit ? `\\,\\text{${unit}}` : ""}\\end{aligned}`);
/** Skalarprodukt mit Einsetzwerten; unit hinter den Koordinaten des zweiten Vektors */
export function texDotU(a: readonly number[], b: readonly number[], unit?: string): string {
  if (!unit) return texDot(a, b);
  return a.map((x, i) => `${x < 0 ? `\\left(${tn(x)}\\right)` : tn(x)}\\cdot ${b[i] < 0 ? `\\left(${tn(b[i])}\\,\\text{${unit}}\\right)` : `${tn(b[i])}\\,\\text{${unit}}`}`).join("+");
}
/** Gleichung a·x₁ … mit Variablennamen (a, b, c) statt x_i */
export const texLhsV = (n: readonly number[], vars: readonly string[]): string => {
  let s = "";
  n.forEach((c, i) => {
    if (c === 0) return;
    const a = Math.abs(c);
    const body = `${a === 1 ? "" : tn(a)}${vars[i]}`;
    s += s === "" ? (c < 0 ? `-${body}` : body) : `${c < 0 ? "-" : "+"}${body}`;
  });
  return s || "0";
};
/** Probe „liegt D in E?“: ja (D in E) oder nein (D verschoben); Punkt D und Wahrheit */
export function probePoint(rng: Rng, E: Pl, inE: boolean, anchor: readonly number[], dir1: readonly number[], dir2: readonly number[]): V3 | null {
  const r = pick(rng, [-1, 1, 2, -2]), s = pick(rng, [-1, 1, 2, 0]);
  let D = anchor.map((x, i) => cl(x + r * dir1[i] + s * dir2[i])) as V3;
  if (Math.abs(dotV(E.n, D) - E.d) > 1e-9) return null;
  if (!inE) {
    const k = pick(rng, [0, 1, 2]);
    D = [...D] as V3; D[k] = cl(D[k] + pick(rng, [-1, 1, 2]));
    if (Math.abs(dotV(E.n, D) - E.d) < 1e-9) return null;
  }
  return D.some((x) => Math.abs(x) > 9) ? null : D;
}
/** Zahlfeld-Fehler für eine Koordinatengleichungs-Seite: häufige Vorzeichenfehler */
export const signWrong = (v: number, msg = "Prüfe das Vorzeichen."): [number, string] => [-v, msg];
export { retry, crossV, subV, isZeroV };
export type { Content, Wrong, Pl, V3 };
void mt;

// ===========================================================================
// Brüche (klein, exakt) und Lagebestimmung zweier Geraden mit Rechenweg

export type Fr = [number, number];
const g2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : g2(b, a % b));
export const fr = (n: number, d = 1): Fr => { const g = g2(n, d) || 1; const s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
export const frMul = (a: Fr, b: Fr): Fr => fr(a[0] * b[0], a[1] * b[1]);
export const frAdd = (a: Fr, b: Fr): Fr => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const frTex = (a: Fr): string => (a[1] === 1 ? tn(a[0]) : `${a[0] < 0 ? "-" : ""}\\frac{${Math.abs(a[0])}}{${a[1]}}`);
export const frTexP = (a: Fr): string => (a[0] < 0 ? `\\left(${frTex(a)}\\right)` : frTex(a));
/** Gleichsetzen p + r·u = q + s·v: Gleichungssystem, Lösung aus zwei Zeilen, Probe in der dritten */
export function lgsLines(g: { p: readonly number[]; u: readonly number[] }, h: { q: readonly number[]; v: readonly number[] }, schneidet: boolean) {
  const rows = [0, 1, 2].map((i) => ({ a: g.u[i], b: -h.v[i], c: cl(h.q[i] - g.p[i]) }));
  const roman = ["I", "II", "III"];
  const sys = `\\begin{aligned}${rows.map((r, i) => `\\text{${roman[i]}}\\colon\\ &${texLhsV([r.a, r.b], ["r", "s"])}=${tn(r.c)}`).join("\\\\")}\\end{aligned}`;
  const out = [W("Gleichsetzen", "p + r·u = q + s·v ergibt drei Gleichungen für r und s.", sys)];
  let pick2: [number, number] | null = null;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as [number, number][]) if (rows[i].a * rows[j].b - rows[j].a * rows[i].b !== 0) { pick2 = [i, j]; break; }
  if (!pick2) return out;
  const [i, j] = pick2, k = 3 - i - j;
  const det = rows[i].a * rows[j].b - rows[j].a * rows[i].b;
  const r = fr(rows[i].c * rows[j].b - rows[j].c * rows[i].b, det);
  const s = fr(rows[i].a * rows[j].c - rows[j].a * rows[i].c, det);
  out.push(W("Zwei Gleichungen lösen", `Aus ${roman[i]} und ${roman[j]} folgt (Einsetzen oder Addieren):`, `r=${frTex(r)},\\quad s=${frTex(s)}`));
  const val = frAdd(frMul(fr(rows[k].a), r), frMul(fr(rows[k].b), s));
  out.push(W(`${roman[k]} prüfen`, schneidet ? `Die dritte Gleichung geht auf: r und s passen zu allen drei Gleichungen.` : "Die dritte Gleichung geht nicht auf: Das System hat keine Lösung.",
    `${tn(rows[k].a)}\\cdot ${frTexP(r)}${rows[k].b < 0 ? "-" : "+"}${tp(Math.abs(rows[k].b))}\\cdot ${frTexP(s)}=${frTex(val)}${schneidet ? "=" : "\\neq"}${tn(rows[k].c)}`));
  return out;
}
