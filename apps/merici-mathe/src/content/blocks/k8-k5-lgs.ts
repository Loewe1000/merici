// Klasse 8 · Kapitel 5 Lineare Gleichungssysteme (5.1–5.4, Streifzug Additionsverfahren; der CAS/GTR-Streifzug entfällt)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md. Gleichungssysteme und LGS-Umformungsketten mit lgsTex
// (Zeilen I, II, III mit Herkunft „I + II“), Lösungsmengen-Feld für Zahlenpaare (im ganzen Kapitel gleich: ein Paarfeld,
// „L = { }“, „unendlich viele Lösungen“ mit Geradengleichung), Geraden zeichnen/anzeigen im Koordinatensystem.
// Zahlen intern exakt als Brüche (Q aus util-f7-k3b), Anzeige als TeX mit echten Brüchen.

import type { BlockDef, Content, EquationGap, Inline, Level, Rng, SelectGap, SolutionSet, Step, WorkedLine } from "../types";
import { chainTex, m, type TexArg } from "@schule/luecken/src/content/math";
import { keyless, lgsTex } from "@schule/luecken/src/content/helpers";

/**
 * Sachskizze zum Rechteck mit Umfang und Längenunterschied (F087): Länge x unten, Breite y links; oben ist die Länge in ein
 * Stück so lang wie die Breite (y) und den Unterschied (z. B. 2 m) geteilt. Keine Werte für x und y – die sind die Lösung.
 * Nicht maßstäblich. Zählt nicht zum Fingerabdruck.
 */
function diffRect(D: number, unit: string): Content {
  const w = 6, h = 3.2, x = 1.6, y = 1.7;
  return keyless({ t: "sketch", width: x + w + 1, height: y + h + 1, items: [
    { k: "rect", at: [x, y], w, h, fill: "accent" },
    { k: "dim", from: [x, y], to: [x + w, y], offset: -0.7, label: "x" },
    { k: "dim", from: [x, y], to: [x, y + h], offset: 0.7, label: "y" },
    { k: "line", from: [x + h, y + h - 0.25], to: [x + h, y + h + 0.25], color: "coral" },
    { k: "dim", from: [x, y + h], to: [x + h, y + h], offset: 0.6, label: "y", color: "muted" },
    { k: "dim", from: [x + h, y + h], to: [x + w, y + h], offset: 0.6, label: `${D} ${unit}`, color: "coral" },
    { k: "text", at: [x + w + 0.8, 0.05], text: "nicht maßstäblich", place: "nw", color: "muted" },
  ] });
}
import { lenPick } from "./util-k10-k7";
import {
  $, abs, add, addLin, coin, collect, type Coord, div, type Draft, eq, fnOf, holds, isInt, lhsOf, lhsPoly, lhsTex, lin, type Lin,
  linesCard, linOfY, linTex, mo, mul, neg, nn, pairSet, pairTex, parTex, pick, type Poly, pt, pTex, Q, qs, qTex, randInt,
  retry, sample, scaleLin, sel, shuffle, solve, step, sub, subLin, substTex, tgxy, toQ, val, yf, type YForm, yOfLin, yRhsTex, yTex,
} from "./util-k8-k5";
import { evalStepFull } from "./util-evalsteps";

const ALL: Level[] = [1, 2, 3];
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele"];

// ---------------------------------------------------------------------------
// kleine Helfer

const st = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step =>
  (worked ? { ...step(instruction, content, hint, explanation), worked } : step(instruction, content, hint, explanation));
/** wie st, zusätzlich mit zweitem Tipp (hintRetry, nach dem ersten Fehlversuch) */
const st2 = (instruction: string, content: Content[], hint: string, hintRetry: string, explanation: string, worked?: WorkedLine[]): Step =>
  ({ ...st(instruction, content, hint, explanation, worked), hintRetry });
const tx = (...parts: Inline[]): Content => ({ t: "text", parts });
/** ganze Zahl ≠ 0 */
const nz = (rng: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = randInt(rng, lo, hi); return v; };
const I = (v: number) => Q(v);
/** Zahl deutsch (Text) */
const de = (v: number | Q) => qs(toQ(v));
const euro = (v: number) => (Number.isInteger(v) ? `${v} €` : `${v.toFixed(2).replace(".", ",")} €`);

/** Gleichungssystem als Anzeige: I und II (ax + by = c bzw. y = …) */
function sysTex(rows: (Lin | YForm)[], order: "xy" | "yx" = "xy", names = ["I", "II", "III", "IV"]) {
  return lgsTex(rows.map((r, i) => ("a" in r ? { name: names[i], l: lhsTex(r, "frac", order), r: qTex(r.c) } : { name: names[i], l: "y", r: yRhsTex(r) })));
}

/** Gleichungslücke „Modell“ mit x und y */
type EqMistake = { equation: string; message: string; remark?: boolean };
/** jede Hinweiskarte zusätzlich mit vertauschten Seiten (die Prüfung vergleicht seitengleich) */
const bothSides = (list: EqMistake[]): EqMistake[] => list.flatMap((mm) => {
  const [l, r] = mm.equation.split("=");
  return r === undefined || l === r ? [mm] : [mm, { ...mm, equation: `${r}=${l}` }];
});
function eqGap(answer: string, mistakes: EqMistake[] = []): EquationGap {
  const list = bothSides(mistakes);
  return { gap: "equation", answer, form: "model", vars: ["x", "y"], width: 12, ...(list.length ? { mistakes: list } : {}) };
}
/** Gleichungslücke ohne Formvorgabe (jede gleichwertige Gleichung, z. B. vertauschte Seiten) */
function eqFree(answer: string, mistakes: EqMistake[] = []): EquationGap {
  const list = bothSides(mistakes);
  return { gap: "equation", answer, vars: ["x", "y"], width: 12, ...(list.length ? { mistakes: list } : {}) };
}
/** ax + by = c als Tipp-Schreibweise */
const linAns = (e: Lin) => `${pt(lhsPoly(e))}=${pt([mo(e.c)])}`;
/** Koeffizient vor einer Variablen als TeX: 1x wird x, −1x wird −x */
const cv = (c: Q, v: string, sty: "frac" | "dec" = "frac") => pTex([mo(c, v)], sty);

/** Auswahl mit gezielten Hinweisen (gemischt) */
function choiceM(rng: Rng, correct: string, wrong: { text: string; message: string }[], mix = true): Content {
  const seen = new Set<string>([correct]);
  const list = wrong.filter((w) => (seen.has(w.text) ? false : (seen.add(w.text), true)));
  const options = mix ? shuffle(rng, [correct, ...list.map((w) => w.text)]) : [correct, ...list.map((w) => w.text)];
  return { t: "choice", options, answer: [options.indexOf(correct)], mistakes: list.map((w) => ({ option: options.indexOf(w.text), message: w.message })) };
}
/** Auswahl, bei der die richtige Option nicht immer die längste ist (Textvarianten über lenPick) */
function lenChoice(rng: Rng, correct: string[], wrong: { texts: string[]; message: string }[]): Content {
  const { correct: c, wrongs } = lenPick(rng, correct, wrong.map((w) => w.texts));
  return choiceM(rng, c, wrongs.map((text, i) => ({ text, message: wrong[i].message })));
}
/** Auswahl in fester Reihenfolge */
function choiceFixed(options: string[], answer: number, messages: Record<number, string> = {}): Content {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer);
  return { t: "choice", options, answer: [answer], ...(mistakes.length ? { mistakes } : {}) };
}
function selM(options: string[], answer: number, messages: Record<number, string> = {}): SelectGap {
  const mistakes = Object.entries(messages).map(([k, message]) => ({ option: Number(k), message })).filter((mm) => mm.option !== answer);
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

const SOLNAMES = ["genau eine Lösung", "keine Lösung", "unendlich viele Lösungen"];
type Kind = "one" | "none" | "all";
const kindIndex = (k: Kind) => (k === "one" ? 0 : k === "none" ? 1 : 2);

/** Zahlenpaar ganzzahlig */
const P = (x: number, y: number): [Q, Q] => [Q(x), Q(y)];

/** zufällige Gleichung ax + by = c durch S mit ganzen Koeffizienten aus [-r, r] (≠ 0) */
function linThrough(rng: Rng, S: [Q, Q], r = 5, positive = false): Lin {
  let a = positive ? randInt(rng, 1, r) : nz(rng, -r, r);
  let b = positive ? randInt(rng, 1, r) : nz(rng, -r, r);
  // nicht beide Koeffizienten negativ (so schreibt man Gleichungen nicht hin)
  if (a < 0 && b < 0) { a = -a; b = -b; }
  return { a: I(a), b: I(b), c: add(mul(I(a), S[0]), mul(I(b), S[1])) };
}
const parallel = (e: Lin, f: Lin) => sub(mul(e.a, f.b), mul(f.a, e.b)).n === 0;

/** Lösungsweg „Paar einsetzen – ausrechnen – mit der rechten Seite vergleichen“ für ax + by = c */
function workedCheck(e: Lin, x: Q, y: Q, order: "xy" | "yx" = "xy", label = "der Gleichung"): WorkedLine[] {
  const v = lhsOf(e, x, y);
  const ok = eq(v, e.c);
  const prods = (order === "xy" ? [mul(e.a, x), mul(e.b, y)] : [mul(e.b, y), mul(e.a, x)]).filter((_, i) => (order === "xy" ? (i === 0 ? e.a : e.b) : (i === 0 ? e.b : e.a)).n !== 0);
  return [
    { title: "Paar einsetzen", text: `Die erste Zahl im Paar ist ${$("x")}, die zweite ${$("y")}. Ich setze ${$(pairTex(x, y))} auf der linken Seite ein (negative Zahlen in Klammern).`, math: `${lhsTex(e, "frac", order)} \\quad\\to\\quad ${substTex(e, x, y, "frac", order)}` },
    { title: "Linke Seite ausrechnen", text: "Erst die Malpunkte, dann zusammenfassen.", math: [substTex(e, x, y, "frac", order), pTex(prods.map((p) => mo(p))), qTex(v)].filter((t, i, a) => a.indexOf(t) === i).join(" = ") },
    ok
      ? { title: "Vergleichen", text: `Links kommt ${$(qTex(v))} heraus – genau die rechte Seite ${$(qTex(e.c))}. Die Gleichung ist wahr.`, math: `${qTex(v)} = ${qTex(e.c)}` }
      : { title: "Vergleichen", text: `Links kommt ${$(qTex(v))} heraus, rechts steht aber ${$(qTex(e.c))}. Die Gleichung ist falsch.`, math: `${qTex(v)} \neq ${qTex(e.c)}` },
    { title: "Ergebnis", text: ok ? `${$(pairTex(x, y))} ist eine **Lösung** ${label}.` : `${$(pairTex(x, y))} ist **keine Lösung** ${label}.` },
  ];
}

// ===========================================================================
// 5.1 Lineare Gleichungen mit zwei Variablen

/** Eine Zeile: Wert für eine Variable einsetzen und die andere ausrechnen (ax + by = c), als Umformungskette */
function workedSolveFor(e: Lin, known: "x" | "y", v: Q, opts: { title?: string; text?: string } = {}): WorkedLine {
  const unk = known === "x" ? "y" : "x";
  const coef = known === "x" ? e.b : e.a;
  const kq = known === "x" ? mul(e.a, v) : mul(e.b, v);
  const varTex = pTex([mo(coef, unk)]);
  const sign = varTex.startsWith("-") ? " - " : " + ";
  const varAbs = varTex.startsWith("-") ? varTex.slice(1) : varTex;
  const known0 = known === "x" ? substTex({ a: e.a, b: Q(0), c: e.c }, v, Q(0)) : substTex({ a: Q(0), b: e.b, c: e.c }, Q(0), v);
  const first = known === "x" ? `${known0}${sign}${varAbs}` : `${pTex([mo(coef, unk)])}${e.b.n < 0 ? " - " : " + "}${known0.replace(/^-/, "")}`;
  const rest = sub(e.c, kq);
  const res = div(rest, coef);
  const plain = known === "x" ? (kq.n === 0 ? varTex : `${qTex(kq)}${sign}${varAbs}`) : (kq.n === 0 ? varTex : `${varTex}${kq.n < 0 ? " - " : " + "}${qTex(abs(kq))}`);
  const unit = val(coef) === 1;
  const lines: { l: string; r: string; cmd?: [string, string] }[] = [{ l: first, r: qTex(e.c) }];
  if (plain !== first) lines.push({ l: plain, r: qTex(e.c) });
  if (kq.n !== 0) {
    lines[lines.length - 1].cmd = [kq.n > 0 ? "-" : "+", qTex(abs(kq))];
    lines.push({ l: varTex, r: qTex(rest) });
  }
  if (unit) lines[lines.length - 1].l = unk;
  else {
    lines[lines.length - 1].cmd = [":", parTex(coef)];
    lines.push({ l: unk, r: qTex(res) });
  }
  return {
    title: opts.title ?? `${known} = ${de(v)}`,
    text: opts.text ?? `Ich setze ${$(`${known} = ${qTex(v)}`)} ein und löse nach ${$(unk)} auf.`,
    math: chainTex(lines).tex,
  };
}

/** Eine Gleichung eines Systems mit einem Paar prüfen: eine Zeile mit Einsetzen, Ausrechnen und Vergleich */
function workedEq(e: Lin, x: Q, y: Q, name: string, order: "xy" | "yx" = "xy"): WorkedLine {
  const v = lhsOf(e, x, y);
  const ok = eq(v, e.c);
  const prods = (order === "xy" ? [[e.a, x], [e.b, y]] : [[e.b, y], [e.a, x]]).filter(([c]) => c.n !== 0).map(([c, w]) => mo(mul(c, w)));
  const calc = [substTex(e, x, y, "frac", order), pTex(prods), qTex(v)].filter((t, i, a) => a.indexOf(t) === i).join(" = ");
  return {
    title: `Gleichung ${name} prüfen`,
    text: ok
      ? `Ich setze ${$(`x = ${qTex(x)}`)} und ${$(`y = ${qTex(y)}`)} in ${name} ein. Links kommt ${$(qTex(v))} heraus, rechts steht ${$(qTex(e.c))}: ${name} ist **erfüllt**.`
      : `Ich setze ${$(`x = ${qTex(x)}`)} und ${$(`y = ${qTex(y)}`)} in ${name} ein. Links kommt ${$(qTex(v))} heraus, rechts steht aber ${$(qTex(e.c))}: ${name} ist **nicht erfüllt**.`,
    math: `${calc} ${ok ? "=" : "\\neq"} ${qTex(e.c)}`,
  };
}

/** Zeile „Variable v allein stellen“ für ax + by = c (v ∈ {x, y}), Umformungskette */
function workedIsolate(e: Lin, v: "x" | "y", title?: string, text?: string): WorkedLine {
  const w = v === "x" ? "y" : "x";
  const k = v === "x" ? e.a : e.b, other = v === "x" ? e.b : e.a;
  const rhs: Poly = [mo(neg(other), w), mo(e.c)];
  const rows: { l: string; r: string; cmd?: [string, string] }[] = [{ l: lhsTex(e), r: qTex(e.c), cmd: [other.n > 0 ? "-" : "+", pTex([mo(abs(other), w)])] }];
  rows.push({ l: pTex([mo(k, v)]), r: pTex(rhs) });
  if (val(k) === 1) rows[1].l = v;
  else {
    rows[1].cmd = val(k) === -1 ? ["\\cdot", "(-1)"] : [":", parTex(k)];
    rows.push({ l: v, r: pTex([mo(div(neg(other), k), w), mo(div(e.c, k))]) });
  }
  return { title: title ?? `${v} allein stellen`, text: text ?? `Ich bringe das ${w}-Glied auf die andere Seite${val(k) === 1 ? "." : val(k) === -1 ? " und multipliziere mit (−1): Dabei ändert jedes Glied sein Vorzeichen." : ` und teile jedes Glied durch ${de(k)}.`}`, math: chainTex(rows).tex };
}

/** Lösungsweg Additionsverfahren: I′ = I·f1, II′ = II·f2, dann addieren (elim = wegfallende Variable) */
function workedAddition(e1: Lin, e2: Lin, f1: Q, f2: Q, elim: "x" | "y", S: [Q, Q], opts: { names?: [string, string]; scaled?: [string, string]; probeE?: [Lin, string]; prepOnly?: boolean } = {}): WorkedLine[] {
  const names = opts.names ?? ["I", "II"];
  const probeE = opts.probeE ?? null;
  const e1k = scaleLin(e1, f1), e2k = scaleLin(e2, f2), sum = addLin(e1k, e2k);
  const scaled1 = !eq(f1, Q(1)), scaled2 = !eq(f2, Q(1));
  const n1 = scaled1 ? (opts.scaled?.[0] ?? `${names[0]}′`) : names[0], n2 = scaled2 ? (opts.scaled?.[1] ?? `${names[1]}′`) : names[1];
  const keep: "x" | "y" = elim === "x" ? "y" : "x";
  const keepCoef = keep === "y" ? sum.b : sum.a;
  const keepVal = keep === "y" ? S[1] : S[0];
  const lines: WorkedLine[] = [];
  if (scaled1 || scaled2) {
    const rows: { name: string; l: string; r: string; how?: string }[] = [{ name: names[0], l: lhsTex(e1), r: qTex(e1.c) }, { name: names[1], l: lhsTex(e2), r: qTex(e2.c) }];
    if (scaled1) rows.push({ name: n1, l: lhsTex(e1k), r: qTex(e1k.c), how: `${names[0]} · ${f1.n < 0 ? `(${qs(f1)})` : qs(f1)}` });
    if (scaled2) rows.push({ name: n2, l: lhsTex(e2k), r: qTex(e2k.c), how: `${names[1]} · ${f2.n < 0 ? `(${qs(f2)})` : qs(f2)}` });
    lines.push({ title: `${elim}-Glieder zu Gegenzahlen machen`, text: `Damit beim Addieren das ${elim}-Glied wegfällt, müssen die ${elim}-Zahlen Gegenzahlen sein. Dazu multipliziere ich ${[scaled1 ? names[0] : "", scaled2 ? names[1] : ""].filter(Boolean).join(" und ")} auf beiden Seiten – jedes Glied, auch die rechte Seite.`, math: lgsTex(rows).tex });
  }
  lines.push({ title: "Gleichungen addieren", text: `Ich addiere ${n1} und ${n2}, Glied für Glied. Die ${elim}-Glieder heben sich auf (${$(`${qTex(elim === "x" ? e1k.a : e1k.b)} + ${parTex(elim === "x" ? e2k.a : e2k.b)} = 0`)}).`, math: lgsTex([{ name: n1, l: lhsTex(e1k), r: qTex(e1k.c) }, { name: n2, l: lhsTex(e2k), r: qTex(e2k.c) }, { name: "III", l: pTex([mo(keepCoef, keep)]), r: qTex(sum.c), how: `${n1} + ${n2}` }]).tex });
  if (opts.prepOnly) return lines;
  lines.push({ title: `${keep} berechnen`, text: val(keepCoef) === 1 ? `Hier steht ${$(keep)} schon allein.` : `Ich teile durch die Zahl vor ${$(keep)}.`, math: val(keepCoef) === 1 ? `${keep} = ${qTex(keepVal)}` : chainTex([{ l: pTex([mo(keepCoef, keep)]), r: qTex(sum.c), cmd: [":", parTex(keepCoef)] }, { l: keep, r: qTex(keepVal) }]).tex });
  lines.push(workedSolveFor(e1, keep, keepVal, { title: `${elim} berechnen`, text: `Ich setze ${$(`${keep} = ${qTex(keepVal)}`)} in ${names[0]} ein und löse nach ${$(elim)} auf.` }));
  const pe = probeE ?? [e2, names[1]] as [Lin, string];
  lines.push({ ...workedEq(pe[0], S[0], S[1], pe[1]), title: `Probe in ${pe[1]}` });
  lines.push({ title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` });
  return lines;
}

/** Faktoren (f1, f2) und wegfallende Variable für das Additionsverfahren mit möglichst kleinen Zahlen */
function additionPlan(e1: Lin, e2: Lin): { f1: Q; f2: Q; elim: "x" | "y" } {
  const plan = (c1: Q, c2: Q) => {
    const a1 = val(c1), a2 = val(c2);
    const g = gcdN(Math.abs(a1), Math.abs(a2)) || 1;
    let f1 = a2 / g, f2 = -a1 / g;
    if (f1 < 0) { f1 = -f1; f2 = -f2; }
    return { f1, f2, cost: Math.max(Math.abs(f1), Math.abs(f2)) };
  };
  const px = plan(e1.a, e2.a), py = plan(e1.b, e2.b);
  const useX = px.cost <= py.cost;
  const pl = useX ? px : py;
  return { f1: I(pl.f1), f2: I(pl.f2), elim: useX ? "x" : "y" };
}

/** Komplette Lösung eines Systems mit dem Additionsverfahren (Faktoren automatisch) */
function workedSolveAuto(e1: Lin, e2: Lin, S: [Q, Q]): WorkedLine[] {
  const { f1, f2, elim } = additionPlan(e1, e2);
  return [
    { title: "Verfahren wählen", text: `Ich löse mit dem Additionsverfahren und lasse ${$(elim)} wegfallen.` },
    ...workedAddition(e1, e2, f1, f2, elim, S),
  ];
}

/** Lösungsweg Einsetzen, wenn eine Gleichung nach x aufgelöst ist: x = m·y + n */
function workedSubstX(e2: Lin, f: { m: Q; n: Q }, S: [Q, Q], from: string): WorkedLine[] {
  const coefY = add(mul(e2.a, f.m), e2.b), rest = sub(e2.c, mul(e2.a, f.n));
  const expanded: Poly = [mo(mul(e2.a, f.m), "y"), mo(e2.b, "y"), mo(mul(e2.a, f.n))];
  const rows: { l: string; r: string; cmd?: [string, string] }[] = [{ l: pTex([mo(coefY, "y"), mo(mul(e2.a, f.n))]), r: qTex(e2.c) }];
  const an = mul(e2.a, f.n);
  if (an.n !== 0) { rows[0].cmd = [an.n > 0 ? "-" : "+", qTex(abs(an))]; rows.push({ l: pTex([mo(coefY, "y")]), r: qTex(rest) }); }
  if (val(coefY) === 1) rows[rows.length - 1].l = "y";
  else { rows[rows.length - 1].cmd = [":", parTex(coefY)]; rows.push({ l: "y", r: qTex(S[1]) }); }
  return [
    { title: "Einsetzen", text: `Für x setze ich den Term aus ${from} ein – in Klammern.`, math: `${e2.a.n === 1 ? "" : e2.a.n === -1 ? "-" : `${qTex(e2.a)}`}\\left(${pTex([mo(f.m, "y"), mo(f.n)])}\\right) ${e2.b.n < 0 ? "-" : "+"} ${abs(e2.b).n === 1 ? "" : qTex(abs(e2.b))}y = ${qTex(e2.c)}` },
    { title: "Klammer auflösen und zusammenfassen", text: val(e2.a) === 1 ? "Vor der Klammer steht nur eine 1 – die Klammer kann einfach wegfallen. Dann fasse ich die y-Glieder zusammen." : "Die Zahl vor der Klammer multipliziere ich mit jedem Glied; dann fasse ich die y-Glieder zusammen.", math: `${pTex(expanded)} = ${qTex(e2.c)}` },
    { title: "Nach y auflösen", text: "Zahlen auf die andere Seite, dann teilen.", math: chainTex(rows).tex },
    { title: "x berechnen", text: `y in ${from} einsetzen.`, math: `x = ${yEvalTex(f, S[1])} = ${qTex(S[0])}` },
    { title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
  ];
}

/** Zeile „nach y umstellen“ für ax + by = c (b ≠ 0) als Umformungskette */
function workedToY(e: Lin, text = "Ich stelle die Gleichung nach y um: erst das x-Glied auf die andere Seite, dann durch die Zahl vor y teilen."): WorkedLine {
  const f = yOfLin(e);
  const rows: { l: string; r: string; cmd?: [string, string] }[] = [];
  const hasX = e.a.n !== 0;
  const unit = val(e.b) === 1;
  const mid: Poly = [mo(neg(e.a), "x"), mo(e.c)];
  rows.push({ l: linTex(e).split(" = ")[0], r: qTex(e.c) });
  if (hasX) {
    rows[0].cmd = [e.a.n > 0 ? "-" : "+", pTex([mo(abs(e.a), "x")])];
    rows.push({ l: pTex([mo(e.b, "y")]), r: pTex(mid) });
  }
  if (unit) rows[rows.length - 1].l = "y";
  else {
    rows[rows.length - 1].cmd = [":", parTex(e.b)];
    rows.push({ l: "y", r: yRhsTex(f) });
  }
  return { title: "Nach y umstellen", text, math: chainTex(rows).tex };
}

/** Koordinatensystem (Anzeige, ohne Lücken) mit Gerade y = mx + n und markierten Punkten */
function lineShow(f: YForm | { x: number }, pts: { at: [number, number]; label: string }[] = [], win: typeof WIN | { xMin: number; xMax: number; yMin: number; yMax: number } = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 }): Content {
  return { t: "coord", ...win, xLabelEvery: 2, yLabelEvery: 2, points: pts, ...("x" in f ? { vlines: [{ x: f.x, solid: true, label: "g" }] } : { graphs: [{ fn: fnOf(f), label: "g" }] }) } as Content;
}

const polyTexDec = (f: YForm) => pTex(yPolyOf(f), "dec");

/** Schlusszeile zur Anzahl der Lösungen */
function workedKindConclusion(kind: Kind, what: string): WorkedLine {
  return {
    title: "Lösungen zählen",
    text: kind === "one" ? `${what} Die Variable hat genau einen Wert, das System hat **genau eine Lösung**.`
      : kind === "none" ? `${what} Das ist eine **falsche Aussage**, die für kein Zahlenpaar wahr wird: **keine Lösung**, L = { }. Die Geraden sind parallel.`
        : `${what} Das ist eine **wahre Aussage**, die für jedes Zahlenpaar gilt, das die Gleichung erfüllt: **unendlich viele Lösungen**. Die Geraden liegen aufeinander.`,
  };
}

// lgs-paar-pruefen -------------------------------------------------------------

function paarPruefen(level: Level, rng: Rng): Draft {
  const order: "xy" | "yx" = level === 3 ? "yx" : "xy";
  const dec = level === 3;
  const { e, x, y } = retry(() => {
    let e: Lin;
    let S: [Q, Q];
    if (level === 1) {
      const a = randInt(rng, 2, 5), b = pick(rng, [1, 1, 2, 3]);
      S = P(randInt(rng, 0, 6), randInt(rng, 0, 8));
      e = { a: I(a), b: I(b), c: add(mul(I(a), S[0]), mul(I(b), S[1])) };
    } else if (level === 2) {
      S = P(randInt(rng, -6, 6), randInt(rng, -6, 6));
      if (S[0].n >= 0 && S[1].n >= 0) return null;
      e = linThrough(rng, S, 6);
      if (e.a.n > 0 && e.b.n > 0) return null;
    } else {
      const fracCoef = coin(rng);
      const a = fracCoef ? pick(rng, [Q(1, 2), Q(3, 2), Q(-1, 2), Q(5, 2), Q(-3, 2)]) : I(nz(rng, -4, 4));
      const b = I(nz(rng, -5, 5));
      S = fracCoef ? P(2 * randInt(rng, -3, 4), randInt(rng, -4, 5)) : [Q(pick(rng, [-5, -3, -1, 1, 3, 5, 7]), 2), I(randInt(rng, -4, 5))];
      e = { a, b, c: add(mul(a, S[0]), mul(b, S[1])) };
    }
    // etwa die Hälfte Lösungen, sonst daneben bzw. vertauscht
    const kind = rng() < 0.5 ? 0 : coin(rng) ? 1 : 2;
    let pair: [Q, Q] = S;
    if (kind === 1) pair = [S[0], add(S[1], I(pick(rng, [-2, -1, 1, 2])))];
    if (kind === 2) pair = [S[1], S[0]];
    if (level === 1 && pair[1].n < 0) return null;
    if (kind === 2 && (eq(pair[0], pair[1]) || holds(e, pair[0], pair[1]))) return null;
    return { e, x: pair[0], y: pair[1] };
  });
  const v = lhsOf(e, x, y);
  const ok = eq(v, e.c);
  const pairS = $(pairTex(x, y));
  const mis: { value: number; message: string }[] = [];
  const swapped = lhsOf(e, y, x);
  if (!eq(swapped, v)) mis.push({ value: val(swapped), message: level === 3 ? "Die erste Zahl im Paar gehört zu x, die zweite zu y – auch wenn in der Gleichung y zuerst steht." : "Die erste Zahl im Paar gehört zu x, die zweite zu y." });
  if (level === 2) {
    const lost = add(mul(abs(e.a), abs(x)), mul(abs(e.b), abs(y)));
    if (!eq(lost, v)) mis.push({ value: val(lost), message: "Achte auf die Vorzeichen: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." });
  }
  const valueGap = nn(v, { mistakes: mis, ...(dec ? { decimal: true } : {}) });
  const content: Content[] = [m`${linTex(e, "frac", order)}`];
  if (level === 1) content.push(tx("Setze ", pairS, " ein:"), m`${substTex(e, x, y)} = ${valueGap}`);
  else if (level === 2) {
    const pre = (c: Q, first: boolean) => {
      const a = abs(c);
      const mag = a.n === 1 && a.d === 1 ? "" : `${qTex(a)} \\cdot `;
      return (first ? (c.n < 0 ? "-" : "") : c.n < 0 ? " - " : " + ") + mag;
    };
    const gx = nn(x, { mistakes: eq(x, y) ? [] : [{ value: val(y), message: "Die erste Zahl im Paar ist der x-Wert." }] });
    const gy = nn(y);
    content.push(tx("Setze ", pairS, " ein und rechne die linke Seite aus:"), m`${pre(e.a, true)}(${gx})${pre(e.b, false)}(${gy}) = ${valueGap}`);
  } else content.push(tx("Linke Seite für ", pairS, " (als Dezimalzahl): ", valueGap));
  content.push(tx(pairS, " ist ", sel(["eine Lösung", "keine Lösung"], ok ? 0 : 1), " der Gleichung."));
  // Der Hinweis fragt nach dem x-Glied, also zeigt auch der zweite Tipp das x-Glied (auch wenn y zuerst steht).
  const firstAbs = abs(e.a);
  const firstTerm = `${e.a.n < 0 ? "-" : ""}${firstAbs.n === 1 && firstAbs.d === 1 ? parTex(x) : `${qTex(firstAbs)} \\cdot ${parTex(x)}`}`;
  const firstPart = mul(e.a, x);
  // Ohne zweites Glied oder bei Koeffizient ±1 wäre der Tipp leer bzw. nur eine Zahl.
  const retryTip = mul(e.b, y).n === 0 || (firstAbs.n === 1 && firstAbs.d === 1)
    ? undefined
    : `Rechne zuerst das x-Glied: ${$(`${firstTerm} = ${qTex(firstPart)}`)}. Zähle danach das y-Glied dazu.`;
  return {
    steps: [{
      ...st(
        "Prüfe durch Einsetzen, ob das Zahlenpaar die Gleichung erfüllt.",
        content,
        `Im Paar ${pairS} gehört der erste Wert zu x, der zweite zu y. Setze ${$(parTex(x))} für x ein und rechne das x-Glied aus.`,
        `${$(`${substTex(e, x, y, "frac", order)} = ${qTex(v)}`)}${ok ? ` – genau die rechte Seite, also ist ${pairS} eine Lösung.` : ` ≠ ${$(qTex(e.c))}, also ist ${pairS} keine Lösung.`}`,
        workedCheck(e, x, y, order),
      ),
      ...(retryTip ? { hintRetry: retryTip } : {}),
    }],
  };
}

// lgs-paare-finden -------------------------------------------------------------

function paareFinden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { a, b, c, xs } = retry(() => {
      const a = randInt(rng, 1, 5), b = pick(rng, [1, 1, 2, 3]);
      const c = randInt(rng, 8, 30);
      const cand = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => c - a * x >= 0 && (c - a * x) % b === 0);
      if (cand.length < 3) return null;
      return { a, b, c, xs: sample(rng, cand, 3).sort((p, q) => p - q) };
    });
    const e = lin(a, b, c);
    const gaps = xs.map((x) => {
      const mis: { value: number; message: string }[] = [];
      if (b !== 1) mis.push({ value: c - a * x, message: `Das ist der Wert von ${b}y – teile noch durch ${b}.` });
      if ((c + a * x) % b === 0) mis.push({ value: (c + a * x) / b, message: "Bringst du das x-Glied auf die andere Seite, wird aus + ein −." });
      return nn((c - a * x) / b, { mistakes: mis });
    });
    const firstProd = a * xs[0];
    const prodRes = xs.some((x) => (c - a * x) / b === firstProd) ? "" : ` = ${firstProd}`;
    return {
      steps: [st2(
        `Berechne zu jedem x den passenden y-Wert, sodass ${$(linTex(e))} erfüllt ist.`,
        [{ t: "table", rows: [[["x"], ...xs.map((x) => [String(x)])], [["y"], ...gaps.map((g) => [g] as Inline[])]], rowHeads: true }],
        `Setze für x zuerst ${de(xs[0])} ein. Was bleibt dann für y übrig?`,
        `Setze x = ${de(xs[0])} ein: ${$(`${qTex(I(a))} \\cdot ${qTex(I(xs[0]))}${prodRes}`)}. Ziehe das von ${de(c)} ab.`,
        xs.map((x) => $(`x = ${x}: ${a === 1 ? "" : `${a} \\cdot `}${x} + ${b === 1 ? "y" : `${b}y`} = ${c} \\Rightarrow y = ${qTex(Q(c - a * x, b))}`)).join("; "),
        xs.map((x) => workedSolveFor(e, "x", I(x))),
      )],
    };
  }
  if (level === 2 && coin(rng)) return mixedTable(rng);
  if (level === 2) {
    const { a, b, c, ys } = retry(() => {
      const a = pick(rng, [1, -1, 2, -2, 3, 4, -3]), b = nz(rng, -5, 5);
      const c = randInt(rng, -12, 15);
      const cand = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].filter((y) => (c - b * y) % a === 0 && Math.abs((c - b * y) / a) <= 12);
      if (cand.length < 3) return null;
      const ys = sample(rng, cand, 3).sort((p, q) => p - q);
      if (!ys.some((y) => (c - b * y) / a < 0)) return null;
      return { a, b, c, ys };
    });
    const e = lin(a, b, c);
    const gaps = ys.map((y) => {
      const x = (c - b * y) / a;
      const mis: { value: number; message: string }[] = [];
      if (a !== 1) mis.push({ value: c - b * y, message: `Das ist der Wert von ${a === -1 ? "−x" : `${de(a)}x`} – teile noch durch ${de(a)}.` });
      if ((c + b * y) % a === 0) mis.push({ value: (c + b * y) / a, message: "Achte auf das Vorzeichen, wenn du das y-Glied auf die andere Seite bringst." });
      mis.push({ value: -x, message: "Prüfe das Vorzeichen deines Ergebnisses durch Einsetzen." });
      return nn(x, { mistakes: mis });
    });
    const firstProd = b * ys[0];
    const prodShown = ys.some((y) => (c - b * y) / a === firstProd) ? "" : ` = ${firstProd}`;
    // Steckt eine Lösung schon als Zahl im Tipp, entfällt er (z. B. Faktor −1 und Lösung 1).
    const shownL2 = [b, ys[0], firstProd, c, a];
    const retryL2 = ys.map((y) => (c - b * y) / a).some((ans) => shownL2.some((v) => v === ans || Math.abs(v) === Math.abs(ans)))
      ? undefined
      : `Setze y = ${de(ys[0])} ein: ${$(`${qTex(I(b))} \\cdot ${parTex(I(ys[0]))}${prodShown}`)}. Ziehe das von ${$(qTex(I(c)))} ab.`;
    return {
      steps: [{
        ...st(
        `Berechne zu jedem y den passenden x-Wert, sodass ${$(linTex(e))} erfüllt ist.`,
        [{ t: "table", rows: [[["x"], ...gaps.map((g) => [g] as Inline[])], [["y"], ...ys.map((y) => [de(y)])]], rowHeads: true }],
        `Setze für y zuerst ${de(ys[0])} ein. Wie viel bleibt dann für x übrig?`,
        ys.map((y) => $(`y = ${qTex(I(y))}: ${pTex([mo(a, "x")])} ${b * y < 0 ? "-" : "+"} ${Math.abs(b * y)} = ${c} \\Rightarrow x = ${qTex(Q(c - b * y, a))}`)).join("; "),
        ys.map((y) => workedSolveFor(e, "y", I(y))),
        ),
        ...(retryL2 ? { hintRetry: retryL2 } : {}),
      }],
    };
  }
  // Stufe 3: drei Paare frei wählen, eines mit negativem x (Prüfung durch Einsetzen)
  const { e, pos, negs } = retry(() => {
    const a = pick(rng, [1, 2, 3, -2, -1, 4, -3]), b = pick(rng, [1, -1, 2, 3, -2]);
    const c = randInt(rng, -8, 12);
    const ints = (xs: number[]) => xs.filter((x) => (c - a * x) % b === 0).map((x) => P(x, (c - a * x) / b));
    const pos = ints([0, 1, 2, 3, 4, 5, 6]), negs = ints([-1, -2, -3, -4, -5, -6]);
    if (pos.length < 2 || !negs.length) return null;
    return { e: lin(a, b, c), pos: sample(rng, pos, 2), negs };
  });
  const cond = `${val(e.a)}*x+(${val(e.b)})*y=${val(e.c)}`;
  const set = (answer: [Q, Q][], extra: string): SolutionSet => ({ t: "solset", answer: answer.map(([x, y]) => [val(x), val(y)] as [number, number]), pairs: true, fields: answer.length, signed: true, decimal: true, noEmpty: true, allLabel: false, accept: `${cond} and ${extra}` });
  const retryL3 = `Für das Paar mit negativem x passt zum Beispiel ${$(`x = ${qTex(negs[0][0])}`)}. Setze es in ${$(linTex(e))} ein und löse nach ${$("y")} auf.`;
  return {
    steps: [{
      ...st(
        `Gib drei verschiedene Lösungspaare der Gleichung ${$(linTex(e))} an, eines davon mit negativem x.`,
        [tx("Zwei Lösungspaare:"), set(pos, "x = x"), tx("Ein Lösungspaar mit negativem x:"), set([negs[0]], "x < 0")],
        `Wähle für das erste Paar x = 0. Was ergibt sich dann aus ${$(`${qTex(e.b)}y = ${qTex(e.c)}`)}?`,
        `Zum Beispiel ${[...pos, negs[0]].map(([x, y]) => $(pairTex(x, y))).join(", ")} – jedes erfüllt ${$(linTex(e))}. Es gibt unendlich viele Möglichkeiten.`,
        [
          ...[...pos, negs[0]].map(([x, y], i) => workedSolveFor(e, "x", x, { title: `Paar ${i + 1}: ${i === 2 ? "negatives " : ""}x wählen`, text: `Ich wähle ${$(`x = ${qTex(x)}`)}${i === 2 ? " (negativ)" : ""}, setze ein und löse nach ${$("y")} auf. Es ergibt sich ${$(pairTex(x, y))}.` })),
          { title: "Merken", text: "Für jedes x, das ich wähle, gibt es genau ein passendes y. Darum hat die Gleichung **unendlich viele** Lösungspaare." },
        ],
      ),
      ...(retryL3 ? { hintRetry: retryL3 } : {}),
    }],
  };
}

/** Tabelle mit gemischt gegebenen x- und y-Werten (auch halbe Werte, negatives x) */
function mixedTable(rng: Rng): Draft {
  const { e, cols } = retry(() => {
    const a = pick(rng, [2, -2, 3, 4, -4, 5]), b = pick(rng, [2, 3, -3, 4, 5, -2]);
    if (Math.abs(a) === Math.abs(b)) return null;
    const c = randInt(rng, -10, 16);
    const e = lin(a, b, c);
    const xs = sample(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 2);
    const ys = sample(rng, [-3, -2, -1, 0, 1, 2, 3, 4], 2);
    if (!xs.some((x) => x < 0)) return null;
    const cols = [
      ...xs.map((x) => ({ given: "x" as const, x: I(x), y: Q(c - a * x, b) })),
      ...ys.map((y) => ({ given: "y" as const, x: Q(c - b * y, a), y: I(y) })),
    ];
    if (cols.some((col) => ![1, 2].includes(col.given === "x" ? col.y.d : col.x.d))) return null;
    if (!cols.some((col) => !isInt(col.given === "x" ? col.y : col.x))) return null;
    if (cols.some((col) => Math.abs(val(col.x)) > 12 || Math.abs(val(col.y)) > 12)) return null;
    if (new Set(cols.map((col) => `${val(col.x)}|${val(col.y)}`)).size < cols.length) return null;
    return { e, cols: shuffle(rng, cols) };
  });
  const first = cols[0];
  const firstGiven = first.given === "x" ? first.x : first.y;
  const firstCoef = first.given === "x" ? e.a : e.b;
  const firstProd = mul(firstCoef, firstGiven);
  const prodShown = cols.flatMap((col) => [col.x, col.y]).some((v) => eq(firstProd, v)) ? "" : ` = ${qTex(firstProd)}`;
  return {
    steps: [st2(
      `Ergänze die Tabelle so, dass jedes Paar die Gleichung ${$(linTex(e))} erfüllt.`,
      [{ t: "table", rows: [
        [["x"], ...cols.map((col) => (col.given === "x" ? [de(col.x)] : [nn(col.x, { decimal: true, mistakes: mixMist(e, col.x, "x") })]) as Inline[])],
        [["y"], ...cols.map((col) => (col.given === "y" ? [de(col.y)] : [nn(col.y, { decimal: true, mistakes: mixMist(e, col.y, "y") })]) as Inline[])],
      ], rowHeads: true }],
      `In der ersten Spalte ist ${cols[0].given} = ${de(cols[0].given === "x" ? cols[0].x : cols[0].y)}. Was ergibt sich für die andere Variable?`,
      `Setze ${first.given} = ${de(firstGiven)} ein: ${$(`${qTex(firstCoef)} \\cdot ${parTex(firstGiven)}${prodShown}`)}. Ziehe das von ${$(qTex(e.c))} ab.`,
      cols.map((col) => $(`${pairTex(col.x, col.y, "dec")}`)).join("; ") + ` – jedes Paar erfüllt ${$(linTex(e))}.`,
      cols.map((col) => (col.given === "x" ? workedSolveFor(e, "x", col.x) : workedSolveFor(e, "y", col.y))),
    )],
  };
}

/** typische Fehler beim Auflösen: Vorzeichen, nicht durch den Koeffizienten geteilt */
function mixMist(e: Lin, v: Q, which: "x" | "y"): { value: number; message: string }[] {
  const k = which === "x" ? e.a : e.b;
  return [
    { value: val(neg(v)), message: "Prüfe das Vorzeichen – mach die Probe durch Einsetzen." },
    { value: val(mul(v, k)), message: `Das ist der Wert von ${de(k)}${which} – teile noch durch ${de(k)}.` },
  ];
}

// lgs-nach-y ---------------------------------------------------------------------

function nachY(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = nz(rng, -6, 6), c = randInt(rng, -9, 12);
    const e = lin(a, 1, c);
    const ans: Poly = [mo(-a, "x"), mo(c)];
    const gap = tgxy(ans, [{ term: pt([mo(a, "x"), mo(c)]), message: `Rechnest du auf beiden Seiten ${a > 0 ? "−" : "+"} ${Math.abs(a) === 1 ? "" : Math.abs(a)}x, ändert sich rechts das Vorzeichen des x-Glieds.` }]);
    const cmd: [string, string] = [a > 0 ? "-" : "+", `${Math.abs(a) === 1 ? "" : Math.abs(a)}x`];
    return {
      steps: [st(
        "Stelle die Gleichung nach y um.",
        [chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: "y", r: gap }])],
        `Das Glied ${$(cv(e.a, "x"))} soll nach rechts. Welches Vorzeichen bekommt es dort?`,
        $(`y = ${pTex(ans)}`),
        [{ title: "x-Glied nach rechts", text: `Ich rechne auf beiden Seiten ${$(`${cmd[0]} ${cmd[1]}`)}.`, math: chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: "y", r: pTex(ans) }]).tex }],
      )],
    };
  }
  if (level === 2) {
    const a = nz(rng, -6, 6), c = nz(rng, -9, 9);
    const e = lin(a, -1, c);
    const mid: Poly = [mo(-a, "x"), mo(c)];
    const ans: Poly = [mo(a, "x"), mo(-c)];
    const cmd: [string, string] = [a > 0 ? "-" : "+", `${Math.abs(a) === 1 ? "" : Math.abs(a)}x`];
    const g1 = tgxy(mid, [{ term: pt([mo(a, "x"), mo(c)]), message: "Das x-Glied wechselt beim Hinüberbringen sein Vorzeichen." }]);
    const g2 = tgxy(ans, [
      { term: pt(mid), message: "Links steht noch −y. Multipliziere beide Seiten mit (−1) – jedes Glied ändert sein Vorzeichen." },
      { term: pt([mo(a, "x"), mo(c)]), message: "Beim Multiplizieren mit (−1) ändert jedes Glied sein Vorzeichen – auch die Zahl." },
      { term: pt([mo(-a, "x"), mo(-c)]), message: "Beim Multiplizieren mit (−1) ändert jedes Glied sein Vorzeichen – auch das x-Glied." },
    ]);
    return {
      steps: [st2(
        "Stelle die Gleichung nach y um.",
        [chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: "-y", r: g1, cmd: ["\\cdot", "(-1)"] }, { l: "y", r: g2 }])],
        `Bringe zuerst ${$(cv(e.a, "x"))} nach rechts. Womit multiplizierst du danach beide Seiten für y?`,
        `Beim Hinüberbringen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(e.a, "x"))} wird ${$(cv(neg(e.a), "x"))}.`,
        $(`y = ${pTex(ans)}`),
        [
          { title: "x-Glied nach rechts", text: `Ich rechne auf beiden Seiten ${$(`${cmd[0]} ${cmd[1]}`)}.`, math: chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: "-y", r: pTex(mid) }]).tex },
          { title: "Mit (−1) multiplizieren", text: "Jedes Glied ändert sein Vorzeichen.", math: chainTex([{ l: "-y", r: pTex(mid), cmd: ["\\cdot", "(-1)"] }, { l: "y", r: pTex(ans) }]).tex },
        ],
      )],
    };
  }
  const { a, b, c } = retry(() => {
    const a = nz(rng, -6, 6), b = pick(rng, [2, 3, 4, 5, -2, -3]);
    if (a % b === 0) return null;
    return { a, b, c: b * nz(rng, -5, 6) };
  });
  const e = lin(a, b, c);
  const mid: Poly = [mo(-a, "x"), mo(c)];
  const ans: Poly = [mo(Q(-a, b), "x"), mo(Q(c, b))];
  const cmd: [string, string] = [a > 0 ? "-" : "+", `${Math.abs(a) === 1 ? "" : Math.abs(a)}x`];
  const g1 = tgxy(mid, [{ term: pt([mo(a, "x"), mo(c)]), message: "Das x-Glied wechselt beim Hinüberbringen sein Vorzeichen." }], true);
  const g2 = tgxy(ans, [
    { term: pt([mo(Q(-a, b), "x"), mo(c)]), message: `Teile jedes Glied durch ${de(b)} – auch die Zahl.` },
    { term: pt([mo(-a, "x"), mo(Q(c, b))]), message: `Teile jedes Glied durch ${de(b)} – auch das x-Glied.` },
    { term: pt([mo(Q(a, b), "x"), mo(Q(c, b))]), message: "Prüfe das Vorzeichen vor dem x-Glied." },
    ...roundedSlope(Q(-a, b), Q(c, b)),
  ], true, "combined");
  return {
    steps: [st2(
      "Stelle die Gleichung nach y um.",
      [chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: `${de(b).replace("−", "-")}y`, r: g1, cmd: [":", parTex(I(b))] }, { l: "y", r: g2 }])],
      `Bringe ${$(cv(e.a, "x"))} nach rechts. Durch welche Zahl teilst du dann beide Seiten?`,
      `Beim Hinüberbringen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(e.a, "x"))} wird ${$(cv(neg(e.a), "x"))}.`,
      $(`y = ${pTex(ans)}`),
      [
        { title: "x-Glied nach rechts", text: `Ich rechne auf beiden Seiten ${$(`${cmd[0]} ${cmd[1]}`)}.`, math: chainTex([{ l: lhsTex(e), r: qTex(e.c), cmd }, { l: `${b}y`, r: pTex(mid) }]).tex },
        { title: `Durch ${de(b)} teilen`, text: `Jedes Glied wird durch ${de(b)} geteilt.`, math: chainTex([{ l: `${b}y`, r: pTex(mid), cmd: [":", parTex(I(b))] }, { l: "y", r: pTex(ans) }]).tex },
      ],
    )],
  };
}

/** Steigung als gerundete Kommazahl eingegeben (z. B. 0,33 für ⅓) → Hinweis „schreib den Bruch“ */
function roundedSlope(mq: Q, n: Q): { term: string; message: string }[] {
  if ([1, 2, 4, 5, 8, 10].includes(mq.d)) return [];
  const v = val(mq);
  const cands = [1, 2].flatMap((k) => [Math.round(v * 10 ** k) / 10 ** k, Math.trunc(v * 10 ** k) / 10 ** k]);
  return [...new Set(cands)].map((d) => ({ term: `${d}x+${val(n)}`.replace("+-", "-"), message: `${qs(abs(mq), "frac")} ist keine abbrechende Kommazahl – schreib die Steigung als Bruch.` }));
}

// lgs-gerade -----------------------------------------------------------------------

const WIN = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 } as const;

function gerade(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const e = retry(() => {
      const a = nz(rng, -3, 3), b = nz(rng, -3, 3);
      if (a < 0 && b < 0) return null;
      const l = Math.abs(a * b) / gcdN(Math.abs(a), Math.abs(b));
      const c = l * nz(rng, -6, 6);
      if (Math.abs(c / a) > 6 || Math.abs(c / b) > 6) return null;
      return lin(a, b, c);
    });
    const f = yOfLin(e);
    const xs = div(e.c, e.a), ys = div(e.c, e.b);
    const yTerm = eq(e.b, I(1)) ? "y" : eq(e.b, I(-1)) ? "-y" : `${qTex(e.b)}y`;
    return {
      steps: [st2(
        `Zeichne die Gerade zur Gleichung ${$(linTex(e))}.`,
        [{ t: "coord", ...WIN, draw: [{ gap: "curve", kind: "line", label: "g", answer: { m: val(f.m), b: val(f.n) } }] }],
        gcdN(gcdN(val(e.a), val(e.b)), val(e.c)) > 1
          ? `Du kannst die Gleichung erst durch ${gcdN(gcdN(val(e.a), val(e.b)), val(e.c))} teilen. Dann setze x = 0 ein, danach y = 0.`
          : "Setze x = 0 ein, dann y = 0. So findest du die Schnittpunkte mit den Achsen.",
        `Mit ${$("x = 0")} fällt das x-Glied weg. Es bleibt ${$(`${yTerm} = ${qTex(e.c)}`)}.`,
        `x = 0 ergibt y = ${de(ys)}, y = 0 ergibt x = ${de(xs)}. Die Gerade geht durch ${$(pairTex(Q(0), ys))} und ${$(pairTex(xs, Q(0)))}.`,
        [
          workedSolveFor(e, "x", Q(0), { title: "Punkt auf der y-Achse", text: `Auf der y-Achse ist ${$("x = 0")}. Ich setze ein und löse nach ${$("y")} auf: Die Gerade schneidet die y-Achse in ${$(pairTex(Q(0), ys))}.` }),
          workedSolveFor(e, "y", Q(0), { title: "Punkt auf der x-Achse", text: `Auf der x-Achse ist ${$("y = 0")}. Ich setze ein und löse nach ${$("x")} auf: Die Gerade schneidet die x-Achse in ${$(pairTex(xs, Q(0)))}.` }),
          { title: "Gerade zeichnen", text: "Ich trage beide Punkte ein und lege mit dem Lineal eine Gerade durch sie – über die Punkte hinaus.", show: [lineShow(f, [{ at: [0, val(ys)], label: pairTex(Q(0), ys).replace("\\mid", "|") }, { at: [val(xs), 0], label: pairTex(xs, Q(0)).replace("\\mid", "|") }])] },
        ],
      )],
    };
  }
  if (level === 2) {
    const { e, f } = retry(() => {
      const mm = pick(rng, [I(1), I(-1), I(2), I(-2), I(3), I(-3), Q(1, 2), Q(-1, 2), Q(3, 2), Q(-3, 2), Q(2, 3), Q(-2, 3)]);
      const n = randInt(rng, -4, 4);
      const f = yf(mm, n);
      const k = mm.d === 1 ? pick(rng, [1, -1, 2, -2]) : mm.d * pick(rng, [1, -1]);
      const e = scaleLin(linOfY(f), k);
      if (eq(e.b, I(1)) && e.a.n > 0) return null;
      if (e.a.n <= 0 && e.b.n < 0) return null;
      return { e, f };
    });
    const bPart = eq(e.b, I(1)) ? "." : eq(e.b, I(-1)) ? ". Ändere danach die Vorzeichen." : `. Teile danach jedes Glied durch ${de(e.b)}.`;
    return {
      steps: [st2(
        `Zeichne die Gerade zur Gleichung ${$(linTex(e))}.`,
        [{ t: "coord", ...WIN, draw: [{ gap: "curve", kind: "line", label: "g", answer: { m: val(f.m), b: val(f.n) } }] }],
        `Stelle ${$(linTex(e))} nach y um. Welche Zahl steht dann vor x?`,
        `Beim Umstellen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(e.a, "x"))} wird ${$(cv(neg(e.a), "x"))}${bPart}`,
        `${$(linTex(e))} umgestellt: ${$(yTex(f))}. Start bei ${$(pairTex(Q(0), f.n))}, dann ${f.m.d} nach rechts und ${de(Q(Math.abs(f.m.n)))} ${f.m.n < 0 ? "nach unten" : "nach oben"}.`,
        [
          workedToY(e),
          { title: "Startpunkt und Steigung ablesen", text: `In ${$(yTex(f))} ist ${$(`n = ${qTex(f.n)}`)} der y-Achsenabschnitt (Startpunkt ${$(pairTex(Q(0), f.n))}) und ${$(`m = ${qTex(f.m)}`)} die Steigung.` },
          { title: "Steigungsdreieck", text: `Vom Startpunkt gehe ich ${f.m.d} nach rechts und ${de(Q(Math.abs(f.m.n)))} ${f.m.n < 0 ? "nach unten" : "nach oben"}. So erhalte ich einen zweiten Punkt.`, show: [lineShow(f, [{ at: [0, val(f.n)], label: pairTex(Q(0), f.n).replace("\\mid", "|") }, ...(Math.abs(val(f.n) + f.m.n) <= 6 ? [{ at: [f.m.d, val(f.n) + f.m.n] as [number, number], label: "" }] : [])])] },
          { title: "Gerade zeichnen", text: "Durch beide Punkte lege ich die Gerade, über sie hinaus." },
        ],
      )],
    };
  }
  // Stufe 3: Sonderfälle x = k bzw. y = k – zeichnen (senkrechte Gerade als answer { x })
  const k = nz(rng, -5, 5);
  const vertical = coin(rng);
  const form = randInt(rng, 0, 2);
  const f = pick(rng, [2, 3, 4, -2]);
  const shown = vertical
    ? [`x = ${qTex(I(k))}`, `${f}x = ${qTex(I(f * k))}`, `x + 0 \\cdot y = ${qTex(I(k))}`][form]
    : [`y = ${qTex(I(k))}`, `${f}y = ${qTex(I(f * k))}`, `0 \\cdot x + y = ${qTex(I(k))}`][form];
  return {
    steps: [st(
      `Zeichne die Gerade zur Gleichung ${$(shown)}.`,
      [{ t: "coord", ...WIN, draw: [{ gap: "curve", kind: "line", label: "g", answer: vertical ? { x: k } : { m: 0, b: k } }] }],
      form === 0 ? `In ${$(shown)} ist eine Koordinate fest. Welche Werte darf die andere annehmen?` : `Vereinfache ${$(shown)} zuerst. Welche Koordinate ist danach festgelegt?`,
      vertical ? `${$(shown)} bedeutet x = ${de(k)} für jedes y: eine senkrechte Gerade durch ${$(pairTex(I(k), Q(0)))}, z. B. auch durch ${$(pairTex(I(k), I(2)))}.` : `${$(shown)} bedeutet y = ${de(k)} für jedes x: eine waagerechte Gerade durch ${$(pairTex(Q(0), I(k)))}, z. B. auch durch ${$(pairTex(I(2), I(k)))}.`,
      [
        ...(form === 0 ? [] : [form === 1
          ? { title: "Vereinfachen", text: `Ich teile beide Seiten durch ${$(String(f))}, damit nur noch ${$(vertical ? "x" : "y")} allein steht.`, math: chainTex([{ l: `${f}${vertical ? "x" : "y"}`, r: qTex(I(f * k)), cmd: [":", String(f < 0 ? `(${f})` : f)] }, { l: vertical ? "x" : "y", r: qTex(I(k)) }]).tex }
          : { title: "Vereinfachen", text: `${$(`0 \\cdot ${vertical ? "y" : "x"}`)} ist immer 0 – dieses Glied fällt weg.`, math: chainTex([{ l: shown.split(" = ")[0], r: qTex(I(k)) }, { l: vertical ? "x" : "y", r: qTex(I(k)) }]).tex }]),
        vertical
          ? { title: "Was die Gleichung sagt", text: `Die Gleichung legt nur ${$("x")} fest: ${$(`x = ${qTex(I(k))}`)}. Das ${$("y")} darf jede Zahl sein, zum Beispiel ${$(pairTex(I(k), I(-2)))}, ${$(pairTex(I(k), Q(0)))} oder ${$(pairTex(I(k), I(3)))}. Alle diese Punkte liegen senkrecht übereinander.` }
          : { title: "Was die Gleichung sagt", text: `Die Gleichung legt nur ${$("y")} fest: ${$(`y = ${qTex(I(k))}`)}. Das ${$("x")} darf jede Zahl sein, zum Beispiel ${$(pairTex(I(-2), I(k)))}, ${$(pairTex(Q(0), I(k)))} oder ${$(pairTex(I(3), I(k)))}. Alle diese Punkte liegen waagerecht nebeneinander.` },
        { title: "Gerade zeichnen", text: vertical ? `Ich zeichne die **senkrechte** Gerade durch ${$(pairTex(I(k), Q(0)))}.` : `Ich zeichne die **waagerechte** Gerade durch ${$(pairTex(Q(0), I(k)))}.`, show: [vertical ? lineShow({ x: k }, [{ at: [k, 0], label: pairTex(I(k), Q(0)).replace("\\mid", "|") }]) : lineShow(yf(0, k), [{ at: [0, k], label: pairTex(Q(0), I(k)).replace("\\mid", "|") }])] },
      ],
    )],
  };
}

function gcdN(a: number, b: number): number { return b === 0 ? Math.abs(a) : gcdN(b, a % b); }

// lgs-sachgleichung ------------------------------------------------------------------

interface Sach {
  ctx: string;
  a: number; b: number;
  intro: (T: string, name: string) => string;
  xName: string; yName: string;
  desc: (p: number, q: number) => string;
  wrong: (p: number, q: number) => string;
  /** für natürliche Lösungen: „beide Sorten kommen vor“ */
  both: string;
  /** für natürliche Lösungen: „eine Sorte darf fehlen“ (Gegenstück zu both) */
  none?: string;
  /** Einheit der Gesamtzahl für Texte */
  total?: (T: number) => string;
  /** Fehler-Gleichung (Einheiten gemischt) */
  unitMistake?: (T: number) => string;
}

const SACH1: Sach[] = [
  { ctx: "tierheim", a: 1, b: 1, intro: (T) => `Im Tierheim leben ${T} Tiere: Hunde und Katzen.`, xName: "die Anzahl der Hunde", yName: "die Anzahl der Katzen", desc: (p, q) => `${p} Hunde und ${q} Katzen`, wrong: (p, q) => `${p} Hunde und ${p + q} Katzen`, both: "" },
  { ctx: "schulhof", a: 1, b: 1, intro: (T) => `Auf dem Schulhof stehen ${T} Fahrzeuge: Fahrräder und Roller.`, xName: "die Anzahl der Fahrräder", yName: "die Anzahl der Roller", desc: (p, q) => `${p} Fahrräder und ${q} Roller`, wrong: (p, q) => `${p} Fahrräder und ${p + q} Roller`, both: "" },
  { ctx: "obst", a: 1, b: 1, intro: (T) => `In einer Kiste liegen Äpfel und Birnen, zusammen ${T} Stück.`, xName: "die Anzahl der Äpfel", yName: "die Anzahl der Birnen", desc: (p, q) => `${p} Äpfel und ${q} Birnen`, wrong: (p, q) => `${p} Äpfel und ${p + q} Birnen`, both: "" },
  { ctx: "teich", a: 1, b: 1, intro: (T) => `Auf dem Teich schwimmen ${T} Tiere: Enten und Gänse.`, xName: "die Anzahl der Enten", yName: "die Anzahl der Gänse", desc: (p, q) => `${p} Enten und ${q} Gänse`, wrong: (p, q) => `${p} Enten und ${p + q} Gänse`, both: "" },
  { ctx: "buecherei", a: 1, b: 1, intro: (T) => `Im Regal der Klassenbücherei stehen ${T} Bücher: Comics und Romane.`, xName: "die Anzahl der Comics", yName: "die Anzahl der Romane", desc: (p, q) => `${p} Comics und ${q} Romane`, wrong: (p, q) => `${p} Comics und ${p + q} Romane`, both: "" },
  { ctx: "kekse", a: 1, b: 1, intro: (T) => `In der Keksdose liegen ${T} Kekse: Schoko- und Butterkekse.`, xName: "die Anzahl der Schokokekse", yName: "die Anzahl der Butterkekse", desc: (p, q) => `${p} Schokokekse und ${q} Butterkekse`, wrong: (p, q) => `${p} Schokokekse und ${p + q} Butterkekse`, both: "" },
  { ctx: "sportfest", a: 1, b: 1, intro: (T) => `Beim Sportfest starten ${T} Kinder im Staffellauf oder im Weitsprung, jedes Kind in genau einer Disziplin.`, xName: "die Anzahl der Kinder im Staffellauf", yName: "die Anzahl der Kinder im Weitsprung", desc: (p, q) => `${p} Kinder im Staffellauf und ${q} im Weitsprung`, wrong: (p, q) => `${p} Kinder im Staffellauf und ${p + q} im Weitsprung`, both: "" },
];

const SACH2: Sach[] = [
  { ctx: "kanu", a: 3, b: 4, intro: (T) => `Die Klasse leiht Dreier- und Viererkanus. Alle ${T} Kinder finden genau Platz.`, xName: "die Anzahl der Dreierkanus", yName: "die Anzahl der Viererkanus", desc: (p, q) => `${p} Dreierkanus und ${q} Viererkanus`, wrong: (p, q) => `${p} Kinder in Dreierkanus und ${q} Kinder in Viererkanus`, both: "Beide Kanusorten werden benutzt.", none: "Eine der Kanusorten darf auch fehlen." },
  { ctx: "cafe", a: 4, b: 6, intro: (T) => `Im Schulcafé sitzen ${T} Gäste an Vierer- und Sechsertischen, alle Plätze sind besetzt.`, xName: "die Anzahl der Vierertische", yName: "die Anzahl der Sechsertische", desc: (p, q) => `${p} Vierertische und ${q} Sechsertische`, wrong: (p, q) => `${p} Gäste an Vierertischen und ${q} Gäste an Sechsertischen`, both: "Es gibt beide Tischsorten.", none: "Eine der Tischsorten darf auch fehlen." },
  { ctx: "herberge", a: 2, b: 3, intro: (T) => `In der Jugendherberge schlafen ${T} Kinder in Zwei- und Dreibettzimmern, alle Betten sind belegt.`, xName: "die Anzahl der Zweibettzimmer", yName: "die Anzahl der Dreibettzimmer", desc: (p, q) => `${p} Zweibettzimmer und ${q} Dreibettzimmer`, wrong: (p, q) => `${p} Kinder in Zweibettzimmern und ${q} in Dreibettzimmern`, both: "Beide Zimmersorten sind belegt.", none: "Eine der Zimmersorten darf auch fehlen." },
  { ctx: "eier", a: 6, b: 10, intro: (T) => `Ein Hofladen hat ${T} Eier in Sechser- und Zehnerpackungen verpackt.`, xName: "die Anzahl der Sechserpackungen", yName: "die Anzahl der Zehnerpackungen", desc: (p, q) => `${p} Sechserpackungen und ${q} Zehnerpackungen`, wrong: (p, q) => `${p} Eier in Sechserpackungen und ${q} in Zehnerpackungen`, both: "Es gibt beide Packungsgrößen.", none: "Eine der Packungsgrößen darf auch fehlen." },
  { ctx: "schwimmbad", a: 3, b: 5, intro: (T) => `Im Freibad kostet ein Kinderticket 3 €, ein Erwachsenenticket 5 €. Eine Gruppe zahlt zusammen ${T} €.`, xName: "die Anzahl der Kindertickets", yName: "die Anzahl der Erwachsenentickets", desc: (p, q) => `${p} Kinder und ${q} Erwachsene`, wrong: (p, q) => `${p} € für Kinder und ${q} € für Erwachsene`, both: "Es sind Kinder und Erwachsene dabei.", none: "Es dürfen auch nur Kinder oder nur Erwachsene dabei sein." },
  { ctx: "sticker", a: 5, b: 8, intro: (T, name) => `Sticker gibt es in Tüten mit 5 und mit 8 Stück. ${name} hat so ${T} Sticker gekauft.`, xName: "die Anzahl der Fünfertüten", yName: "die Anzahl der Achtertüten", desc: (p, q) => `${p} Fünfertüten und ${q} Achtertüten`, wrong: (p, q) => `${p} Sticker aus Fünfertüten und ${q} aus Achtertüten`, both: "Beide Tütengrößen sind dabei.", none: "Eine der Tütengrößen darf auch fehlen." },
  { ctx: "kita", a: 2, b: 3, intro: (T) => `Im Kindergarten stehen Roller mit 2 Rädern und Dreiräder, zusammen haben sie ${T} Räder.`, xName: "die Anzahl der Roller", yName: "die Anzahl der Dreiräder", desc: (p, q) => `${p} Roller und ${q} Dreiräder`, wrong: (p, q) => `${p} Räder an Rollern und ${q} an Dreirädern`, both: "Es gibt Roller und Dreiräder.", none: "Eine der beiden Sorten darf auch fehlen." },
  { ctx: "bus", a: 5, b: 9, intro: (T) => `Für einen Ausflug gibt es Autos mit 5 und Kleinbusse mit 9 Sitzen. ${T} Personen fahren mit, alle Sitze sind besetzt.`, xName: "die Anzahl der Autos", yName: "die Anzahl der Kleinbusse", desc: (p, q) => `${p} Autos und ${q} Kleinbusse`, wrong: (p, q) => `${p} Personen in Autos und ${q} in Kleinbussen`, both: "Es fahren Autos und Kleinbusse.", none: "Es dürfen auch nur Autos oder nur Kleinbusse fahren." },
];

interface Sach3 { ctx: string; a: number; b: number; intro: (T: string, name: string) => string; xName: string; yName: string; desc: (p: number, q: number) => string; wrong: (p: number, q: number) => string; unit: (T: number) => string; mistake: (T: number) => string; hint: string }
const SACH3: Sach3[] = [
  { ctx: "muenzen2", a: 2, b: 0.5, intro: (T) => `In einer Spardose sind nur 2-€-Münzen und 50-Cent-Münzen, zusammen ${T}.`, xName: "die Anzahl der 2-€-Münzen", yName: "die Anzahl der 50-Cent-Münzen", desc: (p, q) => `${p} Zwei-Euro-Münzen und ${q} Fünfzig-Cent-Münzen`, wrong: (p, q) => `${p} € in Zwei-Euro-Münzen und ${q} € in Fünfzig-Cent-Münzen`, unit: euro, mistake: (T) => `2x+50y=${T}`, hint: "Rechne alles in Euro (50 ct = 0,50 €) oder alles in Cent." },
  { ctx: "muenzen1", a: 1, b: 0.2, intro: (T) => `Im Portemonnaie sind nur 1-€-Münzen und 20-Cent-Münzen, zusammen ${T}.`, xName: "die Anzahl der 1-€-Münzen", yName: "die Anzahl der 20-Cent-Münzen", desc: (p, q) => `${p} Ein-Euro-Münzen und ${q} Zwanzig-Cent-Münzen`, wrong: (p, q) => `${p} € in Ein-Euro-Münzen und ${q} € in Zwanzig-Cent-Münzen`, unit: euro, mistake: (T) => `x+20y=${T}`, hint: "Rechne alles in Euro (20 ct = 0,20 €) oder alles in Cent." },
  { ctx: "mehl", a: 0.5, b: 1, intro: (T) => `Im Vorratsschrank stehen Mehlpackungen zu 500 g und zu 1 kg, zusammen ${T}.`, xName: "die Anzahl der 500-g-Packungen", yName: "die Anzahl der 1-kg-Packungen", desc: (p, q) => `${p} Packungen zu 500 g und ${q} Packungen zu 1 kg`, wrong: (p, q) => `${p} kg in 500-g-Packungen und ${q} kg in 1-kg-Packungen`, unit: (T) => `${de(T)} kg`, mistake: (T) => `500x+y=${T}`, hint: "Rechne alles in kg (500 g = 0,5 kg) oder alles in g." },
  { ctx: "saft", a: 0.25, b: 1, intro: (T) => `Für das Klassenfest gibt es Saft in 250-ml-Flaschen und in 1-l-Flaschen, zusammen ${T}.`, xName: "die Anzahl der 250-ml-Flaschen", yName: "die Anzahl der 1-l-Flaschen", desc: (p, q) => `${p} kleine und ${q} große Flaschen`, wrong: (p, q) => `${p} l in kleinen und ${q} l in großen Flaschen`, unit: (T) => `${de(T)} l`, mistake: (T) => `250x+y=${T}`, hint: "Rechne alles in Liter (250 ml = 0,25 l) oder alles in ml." },
  { ctx: "bretter", a: 0.8, b: 1.2, intro: (T) => `Für ein Hochbeet werden Bretter mit 80 cm und mit 1,20 m Länge gekauft, zusammen ${T}.`, xName: "die Anzahl der 80-cm-Bretter", yName: "die Anzahl der 1,20-m-Bretter", desc: (p, q) => `${p} kurze und ${q} lange Bretter`, wrong: (p, q) => `${p} m kurze und ${q} m lange Bretter`, unit: (T) => `${de(T)} m`, mistake: (T) => `80x+1.2y=${T}`, hint: "Rechne alles in Meter (80 cm = 0,8 m) oder alles in cm." },
  { ctx: "schreibwaren", a: 1.2, b: 0.8, intro: (T, name) => `${name} kauft Hefte zu 1,20 € und Bleistifte zu 80 ct und zahlt ${T}.`, xName: "die Anzahl der Hefte", yName: "die Anzahl der Bleistifte", desc: (p, q) => `${p} Hefte und ${q} Bleistifte`, wrong: (p, q) => `${p} € für Hefte und ${q} € für Bleistifte`, unit: euro, mistake: (T) => `1.2x+80y=${T}`, hint: "Rechne alles in Euro (80 ct = 0,80 €) oder alles in Cent." },
  { ctx: "kartoffeln", a: 0.5, b: 2.5, intro: (T) => `Der Hofladen hat Kartoffeln in 500-g-Netzen und in 2,5-kg-Säcken, zusammen ${T}.`, xName: "die Anzahl der Netze", yName: "die Anzahl der Säcke", desc: (p, q) => `${p} Netze und ${q} Säcke`, wrong: (p, q) => `${p} kg in Netzen und ${q} kg in Säcken`, unit: (T) => `${de(T)} kg`, mistake: (T) => `500x+2.5y=${T}`, hint: "Rechne alles in kg (500 g = 0,5 kg) oder alles in g." },
];

const UNIT_WORD: Record<string, string> = { kanu: "Plätze", cafe: "Plätze", herberge: "Betten", eier: "Eier", schwimmbad: "Euro", sticker: "Sticker", kita: "Räder", bus: "Sitze" };
const UNIT_FACTOR: Record<string, number> = { muenzen2: 100, muenzen1: 100, mehl: 1000, saft: 1000, bretter: 100, schreibwaren: 100, kartoffeln: 1000 };

function sachgleichung(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  let intro: string, xName: string, yName: string, desc: (p: number, q: number) => string, wrong: (p: number, q: number) => string, ctx: string;
  let ans: string, mistakes: EqMistake[], hint: string, T: number, w1: WorkedLine[];
  let retryStep0: string | undefined;
  const p = randInt(rng, 2, 9), q = retry(() => { const v = randInt(rng, 2, 9); return v !== p ? v : null; });
  if (level === 3) {
    const c = pick(rng, SACH3);
    T = val(toQ(c.a * p + c.b * q));
    ({ xName, yName, desc, wrong, ctx } = c);
    intro = c.intro(c.unit(T), name);
    ans = linAns(lin(c.a, c.b, T));
    const f = UNIT_FACTOR[c.ctx] ?? 100;
    const r3 = (v: number) => Math.round(v * 1000) / 1000;
    mistakes = [
      { equation: c.mistake(T), message: c.hint },
      { equation: `${r3(c.a * f)}x+${r3(c.b * f)}y=${T}`, message: "Links hast du umgerechnet, rechts nicht – beide Seiten brauchen dieselbe Einheit." },
      { equation: `${c.a}x+${r3(c.b * f)}y=${r3(T * f)}`, message: "Die Zahl vor x ist noch in der großen Einheit – rechne alle Zahlen um." },
    ];
    hint = c.hint;
    const eq3 = lin(c.a, c.b, T);
    w1 = [
      { title: "Unbekannte festlegen", text: `${$("x")} ist ${xName}, ${$("y")} ist ${yName}.` },
      { title: "Einheiten angleichen", text: `${c.hint} So stehen alle Zahlen in derselben Einheit.` },
      { title: "Beitrag der ersten Sorte", text: `Eine Sache der ersten Sorte zählt ${$(qTex(eq3.a, "dec"))}. Bei ${$("x")} Stück sind das ${$(`${qTex(eq3.a, "dec")} \\cdot x`)}.`, math: pTex([mo(eq3.a, "x")], "dec") },
      { title: "Beitrag der zweiten Sorte", text: `Eine Sache der zweiten Sorte zählt ${$(qTex(eq3.b, "dec"))}. Bei ${$("y")} Stück sind das ${$(`${qTex(eq3.b, "dec")} \\cdot y`)}.`, math: pTex([mo(eq3.b, "y")], "dec") },
      { title: "Zusammen", text: `Beide Beiträge ergeben zusammen die Gesamtmenge ${$(qTex(eq3.c, "dec"))}.`, math: linTex(eq3, "dec") },
    ];
    retryStep0 = `Bei ${$("x")} Stück der ersten Sorte zählst du ${$(cv(eq3.a, "x", "dec"))} mit, bei ${$("y")} Stück der zweiten ${$(cv(eq3.b, "y", "dec"))}. Was ergibt beides zusammen?`;
  } else {
    const c = pick(rng, level === 1 ? SACH1 : SACH2);
    T = c.a * p + c.b * q;
    ({ xName, yName, desc, wrong, ctx } = c);
    intro = c.intro(String(T), name);
    ans = linAns(lin(c.a, c.b, T));
    mistakes = c.a !== c.b ? [{ equation: `${c.b}x+${c.a}y=${T}`, message: "Vertauscht? Die Zahl vor x gehört zu der Sorte, die x zählt." }, { equation: `x+y=${T}`, message: `x + y zählt nur die Stücke. Jedes Stück bringt aber mehrere ${UNIT_WORD[c.ctx] ?? "Einheiten"} – multipliziere.` }] : [];
    hint = level === 1
      ? `Zusammen sind es ${T}. Welche Rechenart schreibst du zwischen x und y?`
      : `Ein Stück der ersten Sorte zählt ${c.a} ${UNIT_WORD[c.ctx] ?? "Einheiten"}, ein Stück der zweiten ${c.b} ${UNIT_WORD[c.ctx] ?? "Einheiten"}. Wie viele ${UNIT_WORD[c.ctx] ?? "Einheiten"} sind es bei x und y Stück zusammen?`;
    const eq2 = lin(c.a, c.b, T);
    const uw = UNIT_WORD[c.ctx] ?? "Einheiten";
    w1 = level === 1
      ? [
          { title: "Unbekannte festlegen", text: `${$("x")} ist ${xName}, ${$("y")} ist ${yName}.` },
          { title: "Gleichung aufstellen", text: `Jede Sorte zählt einfach ihre Stücke. Alle zusammen sind ${$(String(T))}.`, math: linTex(eq2) },
        ]
      : [
          { title: "Unbekannte festlegen", text: `${$("x")} ist ${xName}, ${$("y")} ist ${yName}.` },
          { title: "Beitrag der ersten Sorte", text: `Ein Stück der ersten Sorte bringt ${$(String(c.a))} ${uw}. Bei ${$("x")} Stück sind das ${$(`${c.a} \\cdot x`)} ${uw}.`, math: pTex([mo(eq2.a, "x")]) },
          { title: "Beitrag der zweiten Sorte", text: `Ein Stück der zweiten Sorte bringt ${$(String(c.b))} ${uw}. Bei ${$("y")} Stück sind das ${$(`${c.b} \\cdot y`)} ${uw}.`, math: pTex([mo(eq2.b, "y")]) },
          { title: "Zusammen", text: `Beide Beiträge ergeben zusammen die Gesamtzahl ${$(String(T))}.`, math: linTex(eq2) },
        ];
    if (level === 2) retryStep0 = `Bei ${$("x")} Stück der ersten Sorte zählst du ${$(cv(eq2.a, "x", "dec"))} mit, bei ${$("y")} Stück der zweiten ${$(cv(eq2.b, "y", "dec"))}. Was ergibt beides zusammen?`;
  }
  const pair = $(pairTex(I(p), I(q), "dec"));
  const step0 = st(`Stelle eine Gleichung auf. x ist ${xName}, y ist ${yName}.`, [tx(eqGap(ans, mistakes))], hint, `${$(ans.replace(/\./g, "{,}").replace(/(\d)([xy])/g, "$1$2"))}`, w1);
  return {
    intro: [tx(intro)],
    context: "sach: " + ctx,
    steps: [
      retryStep0 ? { ...step0, hintRetry: retryStep0 } : step0,
      st(`Was bedeutet das Zahlenpaar ${pair}?`, [choiceM(rng, desc(p, q), [
        { text: desc(q, p), message: "Die erste Zahl im Paar ist x, die zweite y." },
        { text: wrong(p, q), message: level === 1 ? "y zählt nur die zweite Sorte – nicht alle zusammen." : "x und y zählen Stück – nicht Personen, Euro oder Meter." },
      ])], `Im Paar ${pair} gehört ${p} zu x. Welche Sorte zählt x?`, `x = ${p} und y = ${q}: ${desc(p, q)}.`, [
        { title: "Erste Zahl ist x", text: `Im Paar ${pair} gehört die erste Zahl zu ${$("x")}. Also ist ${xName} gleich ${$(String(p))}.`, math: `x = ${p}` },
        { title: "Zweite Zahl ist y", text: `Die zweite Zahl gehört zu ${$("y")}. Also ist ${yName} gleich ${$(String(q))}.`, math: `y = ${q}` },
        { title: "Antwort", text: `${$("x")} und ${$("y")} zählen die Stücke, nicht die Gesamtmenge. Das Paar bedeutet also: ${desc(p, q)}.` },
      ]),
    ],
  };
}

// lgs-natuerliche-loesungen ------------------------------------------------------------

/** Lösungen aus natürlichen Zahlen (0 ∈ ℕ); min = 1, wenn laut Text beide Sorten vorkommen */
function natSolutions(a: number, b: number, T: number, min: 0 | 1): [number, number][] {
  const out: [number, number][] = [];
  for (let x = min; a * x <= T; x++) { const r = T - a * x; if (r % b === 0 && r / b >= min) out.push([x, r / b]); }
  return out;
}

function natuerlich(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const want = level === 1 ? 2 : level === 2 ? pick(rng, [3, 4]) : pick(rng, [0, 1, 2, 2, 3, 3, 4]);
  // Entscheidung der Lehrkraft: 0 ∈ ℕ. „Beide Sorten kommen vor“ ist eine zusätzliche Bedingung im Text (etwa jede zweite Aufgabe).
  const both = coin(rng);
  const min: 0 | 1 = both ? 1 : 0;
  const { c, T, sols } = retry(() => {
    const c = pick(rng, SACH2);
    const cands: number[] = [];
    // leere Fälle mit „beide Sorten“ nur, wenn es auch mit 0 keine Lösung gibt (die Karte „keine Anzahl 0“ greift bei L = { } nicht)
    for (let T = c.a + c.b + 1; T <= 130; T++) if (natSolutions(c.a, c.b, T, min).length === want && (want > 0 || natSolutions(c.a, c.b, T, 0).length === 0)) cands.push(T);
    // kleine Gesamtzahlen bevorzugen (realistisch, kopfrechenfreundlich)
    const pool = cands.slice(0, 40);
    if (!pool.length) return null;
    const T = pick(rng, pool);
    return { c, T, sols: natSolutions(c.a, c.b, T, min) };
  });
  const fields = level === 1 ? 2 : 4;
  const zeroMist: ({ value: [number, number]; message: string })[] = [];
  if (both) {
    const msg = "Die Gleichung stimmt – aber laut Text kommen beide Sorten vor, also ist keine Anzahl 0.";
    if (T % c.b === 0) zeroMist.push({ value: [0, T / c.b], message: msg });
    if (T % c.a === 0) zeroMist.push({ value: [T / c.a, 0], message: msg });
  }
  const set: SolutionSet = { t: "solset", answer: sols, pairs: true, fields, signed: true, allLabel: false, ...(zeroMist.length ? { mistakes: zeroMist } : {}) };
  const cond = both ? ` ${c.both} Von jeder Sorte ist also mindestens eins dabei.` : ` ${c.none ?? "Eine der Sorten darf auch fehlen."}`;
  const content: Content[] = [m`${c.a}x + ${c.b}y = ${T}`, tx(`x ist ${c.xName}, y ist ${c.yName}.${cond}`)];
  const countWord = ["keine", "eine", "zwei", "drei", "vier"];
  if (level < 3) content.push(tx(`Es gibt genau ${countWord[want]} Möglichkeiten.`), set);
  else content.push(tx("Anzahl der Möglichkeiten: ", nn(want, { signed: false })), set);
  const way = sols.length
    ? `Systematisch probieren ab x = ${min}: ${sols.map(([x, y]) => `x = ${x}: ${c.b}y = ${T - c.a * x}, y = ${y}`).join("; ")}. Also ${$(`L = \\{${sols.map(([x, y]) => pairTex(I(x), I(y))).join("; ")}\\}`)}.`
    : zeroCase(c.a, c.b, T, both);
  // In Stufe 3 ist die Anzahl der Möglichkeiten die Lösung; steht sie schon im Tipp, entfällt er.
  const natRetry = level === 3 && [min, T, c.a, T - c.a * min, c.b].includes(want)
    ? undefined
    : `Starte mit x = ${min}: ${de(T)} − ${de(c.a)} · ${min} = ${de(T - c.a * min)}. Ist dieser Rest durch ${de(c.b)} teilbar?`;
  return {
    intro: [tx(c.intro(String(T), name))],
    context: "natuerlich: " + c.ctx,
    steps: [{
      ...st(
      level < 3 ? "Gib alle Lösungspaare aus natürlichen Zahlen an, die zum Text passen." : "Bestimme alle Lösungspaare aus natürlichen Zahlen, die zum Text passen. Gibt es keine, wähle L = { }.",
      content,
      `Probiere x = ${min}, ${min + 1}, ${min + 2} der Reihe nach. Wann ist ${T} − ${c.a}x durch ${c.b} teilbar und y mindestens ${min}?`,
      way,
      natWorked(c.a, c.b, T, min, sols, level === 3, way),
      ),
      ...(natRetry ? { hintRetry: natRetry } : {}),
    }],
  };
}

/** Lösungsweg: systematisch probieren mit Tabelle */
function natWorked(a: number, b: number, T: number, min: 0 | 1, sols: [number, number][], count: boolean, way: string): WorkedLine[] {
  const rows: Inline[][][] = [];
  for (let x = min; a * x <= T; x++) {
    const rest = T - a * x;
    const ok = rest % b === 0 && rest / b >= min;
    const yCell = rest % b !== 0 ? `${rest} : ${b} ist keine ganze Zahl` : `y = ${rest / b}`;
    const note = ok ? "passt" : rest % b !== 0 ? "passt nicht" : "passt nicht (y = 0 ist ausgeschlossen)";
    rows.push([[`${x}`], [`${T} − ${a} · ${x} = ${rest}`], [yCell], [note]]);
  }
  const table: Content = { t: "table", head: [["x"], [`${b}y = ${T} − ${a}x`], ["y"], ["Probe"]], rows };
  const eqSol = sols.length ? `L = \\{${sols.map(([x, y]) => pairTex(I(x), I(y))).join("; ")}\\}` : "L = \\{\\ \\}";
  const lines: WorkedLine[] = [
    { title: "Bedingung klären", text: min === 1 ? `${$("x")} und ${$("y")} zählen Stücke, müssen also ganze Zahlen sein. Weil im Text beide Sorten vorkommen, ist jede Anzahl **mindestens 1**.` : `${$("x")} und ${$("y")} zählen Stücke, müssen also ganze Zahlen sein. Auch **0** ist erlaubt (eine Sorte darf fehlen).` },
    { title: "Nach dem y-Glied umstellen", text: `Ich stelle zuerst nach ${$(`${b}y`)} um. Für jedes ${$("x")} muss ${$(`${T} - ${a}x`)} ein Vielfaches von ${$(String(b))} sein, sonst ist ${$("y")} keine ganze Zahl.`, math: chainTex([{ l: `${a}x + ${b}y`, r: String(T), cmd: ["-", `${a}x`] }, { l: `${b}y`, r: `${T} - ${a}x` }]).tex },
    { title: `Der Reihe nach probieren, ab x = ${min}`, text: `Ich probiere alle ${$("x")} von ${min} an, solange ${$(`${a}x`)} nicht größer als ${$(String(T))} ist.`, show: [table] },
    sols.length
      ? { title: "Lösungsmenge", text: `${sols.length === 1 ? "Es passt genau ein Paar" : `Es passen genau ${sols.length} Paare`}: die Zeilen mit „passt“.`, math: eqSol }
      : { title: "Lösungsmenge", text: `Keine Zeile passt. ${way.replace(/^Systematisch probieren: /, "")}`, math: eqSol },
  ];
  if (count) lines.push({ title: "Anzahl", text: `Die Lösungsmenge hat **${sols.length}** ${sols.length === 1 ? "Element" : "Elemente"}.` });
  return lines;
}

/** Lösungsweg „keine Lösung“ */
function zeroCase(a: number, b: number, T: number, both: boolean): string {
  if (!both) return `Systematisch probieren: Für kein x = 0, 1, 2, … bleibt ein Vielfaches von ${b} übrig: L = { }.`;
  const zeros: number[] = [];
  for (let x = 1; a * x <= T; x++) if ((T - a * x) % b === 0) zeros.push(x);
  const yZero = T % b === 0 ? ` Auch x = 0 mit y = ${T / b} passt nicht, weil x = 0 ist.` : "";
  if (zeros.length) return `Systematisch probieren: Nur bei x = ${zeros.join(" bzw. ")} bleibt ein Vielfaches von ${b} übrig – aber dann ist ${b}y = 0, also y = 0. Das ist ausgeschlossen, weil laut Text beide Sorten vorkommen.${yZero} L = { }.`;
  return `Systematisch probieren: Für kein x = 1, 2, 3, … bleibt ein Vielfaches von ${b} übrig, bei dem auch y mindestens 1 ist.${yZero} L = { }.`;
}

// ===========================================================================
// 5.2 Lineare Gleichungssysteme

// lgs-system-pruefen --------------------------------------------------------------------

function systemPruefen(level: Level, rng: Rng): Draft {
  const dec = level === 3;
  const { e1, e2, pt0 } = retry(() => {
    const S = P(randInt(rng, level === 1 ? 0 : -5, 6), randInt(rng, level === 1 ? 0 : -5, 6));
    let e1: Lin, e2: Lin;
    if (level === 3) {
      const a1 = pick(rng, [Q(1, 2), Q(3, 2), Q(-1, 2), Q(1, 3), Q(2, 3)]);
      const b1 = I(nz(rng, -3, 4));
      e1 = { a: a1, b: b1, c: add(mul(a1, S[0]), mul(b1, S[1])) };
      e2 = linThrough(rng, S, 4);
      if (!isInt(e1.c) || !isInt(mul(a1, S[0]))) return null;
    } else {
      e1 = linThrough(rng, S, level === 1 ? 4 : 5, level === 1);
      e2 = linThrough(rng, S, level === 1 ? 4 : 5, false);
      if (level === 1 && e2.c.n < 0) return null;
    }
    if (parallel(e1, e2)) return null;
    const r = rng();
    const mode = level === 1 ? (r < 0.5 ? "both" : r < 0.85 ? "one" : "none") : level === 2 ? (r < 0.25 ? "both" : r < 0.85 ? "one" : "none") : (r < 0.4 ? "both" : r < 0.85 ? "one" : "none");
    let pt0: [Q, Q] = S;
    if (mode === "one") {
      const onFirst = coin(rng);
      const e = onFirst ? e1 : e2;
      const t = nz(rng, -2, 2);
      const step0 = e.a.d === 1 && e.b.d === 1 ? [e.b, neg(e.a)] : [mul(e.b, I(e.a.d)), neg(mul(e.a, I(e.a.d)))];
      pt0 = [add(S[0], mul(step0[0], I(t))), add(S[1], mul(step0[1], I(t)))];
    }
    if (mode === "none") pt0 = [add(S[0], I(nz(rng, -2, 2))), add(S[1], I(nz(rng, -2, 2)))];
    if (mode === "none" && (holds(e1, pt0[0], pt0[1]) || holds(e2, pt0[0], pt0[1]))) return null;
    if (pt0.some((v) => Math.abs(val(v)) > 12 || !isInt(v))) return null;
    if (level === 1 && pt0.some((v) => v.n < 0)) return null;
    if (level === 3 && !isInt(mul(e1.a, pt0[0]))) return null;
    return { e1, e2, pt0 };
  });
  const [x, y] = pt0;
  const v1 = lhsOf(e1, x, y), v2 = lhsOf(e2, x, y);
  const h1 = eq(v1, e1.c), h2 = eq(v2, e2.c);
  const which = h1 && h2 ? 0 : h1 ? 1 : h2 ? 2 : 3;
  const pairS = $(pairTex(x, y));
  const g = (v: Q) => nn(v, dec ? { decimal: true } : {});
  // Ist das y-Glied 0 oder trifft das x-Glied zufällig den anderen Wert, verrät der Tipp eine Lösung.
  const firstProd = mul(e1.a, x);
  const sysRetry = eq(x, Q(0)) || eq(firstProd, v1) || eq(firstProd, v2)
    ? undefined
    : `Rechne zuerst das x-Glied in I: ${$(`${qTex(e1.a)} \\cdot ${parTex(x)} = ${qTex(firstProd)}`)}. Danach zählst du das y-Glied dazu.`;
  return {
    steps: [{
      ...st(
      "Prüfe, ob das Zahlenpaar eine Lösung des Gleichungssystems ist.",
      [
        sysTex([e1, e2]),
        tx("Probe mit ", pairS, ":"),
        lgsTex([{ name: "I", l: substTex(e1, x, y), r: g(v1) }, { name: "II", l: substTex(e2, x, y), r: g(v2) }]),
        tx(pairS, " erfüllt ", selM(["beide Gleichungen", "nur Gleichung I", "nur Gleichung II", "keine der beiden"], which), "."),
        tx("Also ist ", pairS, " ", selM(["eine Lösung", "keine Lösung"], which === 0 ? 0 : 1, { 0: "Eine Lösung des Systems muss beide Gleichungen erfüllen." }), " des Gleichungssystems."),
      ],
      `Setze x = ${de(x)} und y = ${de(y)} in I ein. Rechne zuerst das x-Glied aus.`,
      `I: ${$(`${substTex(e1, x, y)} = ${qTex(v1)}`)} ${h1 ? "✓" : `≠ ${$(qTex(e1.c))}`}; II: ${$(`${substTex(e2, x, y)} = ${qTex(v2)}`)} ${h2 ? "✓" : `≠ ${$(qTex(e2.c))}`}. ${which === 0 ? `${pairS} ist eine Lösung.` : `${pairS} ist keine Lösung.`}`,
      [
        workedEq(e1, x, y, "I"),
        workedEq(e2, x, y, "II"),
        which === 0
          ? { title: "Ergebnis", text: `Beide Gleichungen sind erfüllt. Eine Lösung des Systems muss beide erfüllen – also ist ${pairS} eine **Lösung**.` }
          : { title: "Ergebnis", text: `${which === 3 ? "Keine der beiden Gleichungen ist erfüllt." : `Nur Gleichung ${which === 1 ? "I" : "II"} ist erfüllt.`} Eine Lösung des Systems muss **beide** erfüllen – also ist ${pairS} **keine Lösung**.` },
      ],
      ),
      ...(sysRetry ? { hintRetry: sysRetry } : {}),
    }],
  };
}

// lgs-aufstellen ------------------------------------------------------------------------

interface Ticket { ctx: string; place: string; A: number; K: number; aW: string; kW: string }
const TICKETS: Ticket[] = [
  { ctx: "zoo", place: "den Zoo", A: 16, K: 8, aW: "Erwachsene", kW: "Kinder" },
  { ctx: "kino", place: "das Kino", A: 9, K: 6, aW: "Erwachsene", kW: "Kinder" },
  { ctx: "freibad", place: "das Freibad", A: 5, K: 3, aW: "Erwachsene", kW: "Kinder" },
  { ctx: "kletterhalle", place: "die Kletterhalle", A: 14, K: 9, aW: "Erwachsene", kW: "Kinder" },
  { ctx: "museum", place: "das Museum", A: 8, K: 4, aW: "Erwachsene", kW: "Kinder" },
  { ctx: "theater", place: "das Theater", A: 12, K: 7, aW: "Erwachsene", kW: "Schülerinnen und Schüler" },
  { ctx: "planetarium", place: "das Planetarium", A: 10, K: 6, aW: "Erwachsene", kW: "Kinder" },
];

interface Mix { ctx: string; what: string; p1: number; p2: number; w1: string; w2: string; unit: string }
const MIXES: Mix[] = [
  { ctx: "nuesse", what: "Studentenfutter", p1: 12, p2: 6, w1: "Nüsse", w2: "Rosinen", unit: "kg" },
  { ctx: "tee", what: "eine Teemischung", p1: 40, p2: 20, w1: "Grüntee", w2: "Kräutertee", unit: "kg" },
  { ctx: "muesli", what: "Müsli", p1: 8, p2: 4, w1: "Nussmischung", w2: "Haferflocken", unit: "kg" },
  { ctx: "bonbons", what: "eine Bonbonmischung", p1: 15, p2: 10, w1: "Schokobonbons", w2: "Fruchtbonbons", unit: "kg" },
  { ctx: "kaffee", what: "eine Kaffeemischung", p1: 24, p2: 16, w1: "Hochlandkaffee", w2: "Espressobohnen", unit: "kg" },
];

function aufstellen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const y0 = randInt(rng, 4, 30);
    const kind = randInt(rng, 0, 2);
    if (kind === 0) {
      const x0 = y0 + randInt(rng, 2, 20), S = x0 + y0, D = x0 - y0;
      return {
        context: "zahlen: summe-differenz",
        steps: [st(
          `Die Summe zweier Zahlen ist ${S}, ihre Differenz ist ${D}. Stelle ein Gleichungssystem auf. x ist die größere Zahl, y die kleinere.`,
          [tx("I (Summe): ", eqGap(`x+y=${S}`)), tx("II (Differenz): ", eqGap(`x-y=${D}`, [{ equation: `y-x=${D}`, message: "x ist die größere Zahl – die Differenz ist x − y." }, { equation: `x+y=${D}`, message: "Differenz bedeutet Minus." }]))],
          `x ist die größere Zahl. Wie schreibst du mit x und y die Differenz ${D}?`,
          $(`\\text{I: } x + y = ${S}, \\quad \\text{II: } x - y = ${D}`),
          [
            { title: "Unbekannte festlegen", text: `${$("x")} ist die größere Zahl, ${$("y")} die kleinere.` },
            { title: "Summe → Gleichung I", text: `„Summe“ heißt: die beiden Zahlen addieren. Das Ergebnis ist ${$(String(S))}.`, math: `x + y = ${S}` },
            { title: "Differenz → Gleichung II", text: `„Differenz“ heißt: die kleinere von der größeren Zahl abziehen, also ${$("x")} minus ${$("y")}. Das Ergebnis ist ${$(String(D))}.`, math: `x - y = ${D}` },
            { title: "Gleichungssystem", text: "Beide Aussagen gelten gleichzeitig, deshalb schreibe ich sie untereinander.", math: lgsTex([{ name: "I", l: "x + y", r: String(S) }, { name: "II", l: "x - y", r: String(D) }]).tex },
          ],
        )],
      };
    }
    if (kind === 1) {
      const k = randInt(rng, 2, 5), x0 = k * y0, S = x0 + y0;
      return {
        context: "zahlen: vielfaches",
        steps: [st(
          `Die Summe zweier Zahlen ist ${S}. Die größere Zahl ist ${k}-mal so groß wie die kleinere. Stelle ein Gleichungssystem auf. x ist die größere Zahl, y die kleinere.`,
          [tx("I (Summe): ", eqGap(`x+y=${S}`)), tx("II (Vergleich): ", eqGap(`x=${k}y`, [{ equation: `y=${k}x`, message: `Die größere Zahl x ist ${k}-mal so groß – also x = ${k} · y.` }]))],
          `Was ergibt ${k} · y? Wie hängt das mit x zusammen?`,
          $(`\\text{I: } x + y = ${S}, \\quad \\text{II: } x = ${k}y`),
          [
            { title: "Unbekannte festlegen", text: `${$("x")} ist die größere Zahl, ${$("y")} die kleinere.` },
            { title: "Summe → Gleichung I", text: `Die Summe ist ${$(String(S))}.`, math: `x + y = ${S}` },
            { title: "Vergleich → Gleichung II", text: `„${k}-mal so groß wie“ heißt: Ich nehme die kleinere Zahl ${$("y")} mal ${$(String(k))}. Das ergibt die größere Zahl ${$("x")}.`, math: `x = ${k}y` },
            { title: "Gleichungssystem", text: "Beide Aussagen gelten gleichzeitig.", math: lgsTex([{ name: "I", l: "x + y", r: String(S) }, { name: "II", l: "x", r: `${k}y` }]).tex },
          ],
        )],
      };
    }
    const d = randInt(rng, 1, 12), x0 = 2 * y0 + d, S = x0 + y0;
    return {
      context: "zahlen: doppelt",
      steps: [st(
        `Die Summe zweier Zahlen ist ${S}. Die größere Zahl ist um ${d} größer als das Doppelte der kleineren. Stelle ein Gleichungssystem auf. x ist die größere Zahl, y die kleinere.`,
        [tx("I (Summe): ", eqGap(`x+y=${S}`)), tx("II (Vergleich): ", eqGap(`x=2y+${d}`, [{ equation: `2x=y+${d}`, message: "Das Doppelte der kleineren Zahl ist 2y." }, { equation: `x=2y-${d}`, message: `x ist um ${d} größer – dann musst du zu 2y noch ${d} addieren.` }, { equation: `x+${d}=2y`, message: `x ist um ${d} größer – dann musst du zu 2y noch ${d} addieren.` }]))],
        `Was ist das Doppelte von y? Wie kommst du von dort mit ${d} auf x?`,
        $(`\\text{I: } x + y = ${S}, \\quad \\text{II: } x = 2y + ${d}`),
        [
          { title: "Unbekannte festlegen", text: `${$("x")} ist die größere Zahl, ${$("y")} die kleinere.` },
          { title: "Summe → Gleichung I", text: `Die Summe ist ${$(String(S))}.`, math: `x + y = ${S}` },
          { title: "Das Doppelte", text: `Das Doppelte der kleineren Zahl ist ${$("2y")}.`, math: "2y" },
          { title: "Um … größer → Gleichung II", text: `„Um ${d} größer“ heißt: Zum Doppelten kommt noch ${$(String(d))} dazu (plus, nicht minus).`, math: `x = 2y + ${d}` },
          { title: "Gleichungssystem", text: "Beide Aussagen gelten gleichzeitig.", math: lgsTex([{ name: "I", l: "x + y", r: String(S) }, { name: "II", l: "x", r: `2y + ${d}` }]).tex },
        ],
      )],
    };
  }
  if (level === 2) {
    const t = pick(rng, TICKETS);
    const x0 = randInt(rng, 2, 8), y0 = randInt(rng, 3, 20), N = x0 + y0, T = t.A * x0 + t.K * y0;
    return {
      intro: [tx(`Eine Gruppe von ${N} Personen besucht ${t.place}. Der Eintritt kostet ${t.A} € für Erwachsene und ${t.K} € für ${t.kW}. Die Gruppe zahlt zusammen ${T} €.`)],
      context: "eintritt: " + t.ctx,
      steps: [
        st("Was ist in dieser Aufgabe gesucht?", [lenChoice(rng,
          [`wie viele Erwachsene und wie viele ${t.kW} in der Gruppe sind`, `die Zahl der Erwachsenen und der ${t.kW}`],
          [
            { texts: ["was eine Karte für Erwachsene und eine Karte für Kinder kostet", "der Preis einer Karte je Person", "was eine einzelne Karte für Erwachsene und für Kinder an der Kasse kostet"], message: "Die Preise stehen schon im Text." },
            { texts: ["wie viel die ganze Gruppe zusammen an der Kasse bezahlt", "der Gesamtpreis", "wie viel Geld die ganze Gruppe für alle Karten zusammen bezahlen muss"], message: "Den Gesamtpreis kennst du schon." },
          ])], `Im Text stehen ${N} Personen und ${T} €. Was ist damit gegeben, und was suchst du?`, `Gesucht sind die Anzahl der Erwachsenen und die Anzahl der ${t.kW}.`, [
          { title: "Bekanntes sammeln", text: `Im Text stehen: ${N} Personen insgesamt, ${t.A} € je Erwachsenem, ${t.K} € je Kind und ${T} € Gesamtpreis.` },
          { title: "Unbekanntes finden", text: `Nicht bekannt ist, wie sich die ${N} Personen aufteilen: Wie viele Erwachsene und wie viele ${t.kW} sind es?` },
          { title: "Ergebnis", text: `Gesucht sind die Anzahl der Erwachsenen und die Anzahl der ${t.kW}. Die Preise und den Gesamtpreis kennen wir schon.` },
        ]),
        st2(`Stelle zwei Gleichungen auf. x ist die Anzahl der Erwachsenen, y die Anzahl der ${t.kW}.`, [
          tx("I (Personen): ", eqGap(`x+y=${N}`, [{ equation: `${t.A}x+${t.K}y=${N}`, message: "In Gleichung I geht es nur um die Anzahl der Personen." }])),
          tx("II (Preis in €): ", eqGap(`${t.A}x+${t.K}y=${T}`, [
            { equation: `${t.K}x+${t.A}y=${T}`, message: "x zählt die Erwachsenen – vor x gehört der Preis für Erwachsene." },
            { equation: `${t.A}x+${t.K}y=${N}`, message: "Rechts steht in Gleichung II der Gesamtpreis." },
            { equation: `x+y=${T}`, message: "Jede Person kostet Eintritt: Multipliziere die Anzahlen mit den Preisen." },
          ])),
        ], `Was kosten ${$("x")} Erwachsene zu ${t.A} € und ${$("y")} ${t.kW} zu ${t.K} €?`, `x Erwachsene kosten ${$(`${t.A} \\cdot x = ${t.A}x`)} €, y ${t.kW} ${$(`${t.K} \\cdot y = ${t.K}y`)} €. Was ergibt beides zusammen?`, $(`\\text{I: } x + y = ${N}, \\quad \\text{II: } ${t.A}x + ${t.K}y = ${T}`), [
          { title: "Unbekannte festlegen", text: `${$("x")} ist die Anzahl der Erwachsenen, ${$("y")} die Anzahl der ${t.kW}.` },
          { title: "Gleichung I: Personen", text: `Erwachsene und ${t.kW} zusammen sind ${$(String(N))} Personen.`, math: `x + y = ${N}` },
          { title: "Kosten der Erwachsenen", text: `Jeder Erwachsene zahlt ${$(`${t.A}`)} €. Bei ${$("x")} Erwachsenen sind das ${$(`${t.A}x`)} €.`, math: `${t.A}x` },
          { title: "Kosten der zweiten Gruppe", text: `Jede Person der zweiten Gruppe (${t.kW}) zahlt ${$(`${t.K}`)} €. Bei ${$("y")} Personen sind das ${$(`${t.K}y`)} €.`, math: `${t.K}y` },
          { title: "Gleichung II: Preis", text: `Beide Beträge zusammen ergeben den Gesamtpreis ${$(String(T))} €.`, math: `${t.A}x + ${t.K}y = ${T}` },
          { title: "Gleichungssystem", text: "Beide Gleichungen gelten gleichzeitig.", math: lgsTex([{ name: "I", l: "x + y", r: String(N) }, { name: "II", l: `${t.A}x + ${t.K}y`, r: String(T) }]).tex },
        ]),
      ],
    };
  }
  if (coin(rng)) {
    // Ziffernrätsel
    const { x0, y0 } = retry(() => { const x0 = randInt(rng, 1, 9), y0 = randInt(rng, 0, 9); return x0 !== y0 && y0 > 0 ? { x0, y0 } : null; });
    const s = x0 + y0, d = Math.abs(9 * (y0 - x0));
    const bigger = y0 > x0;
    const rel = bigger ? `10y+x=10x+y+${d}` : `10y+x=10x+y-${d}`;
    return {
      intro: [tx(`Eine zweistellige Zahl hat die Quersumme ${s}. Vertauscht man ihre Ziffern, wird die Zahl um ${d} ${bigger ? "größer" : "kleiner"}.`)],
      context: "raetsel: ziffern",
      steps: [
        st("Was ist in dieser Aufgabe gesucht?", [lenChoice(rng,
          ["die beiden Ziffern der Zahl", "die Zehner- und die Einerziffer der gesuchten Zahl"],
          [
            { texts: ["die Quersumme der Zahl", "die Summe der beiden Ziffern der gesuchten Zahl"], message: "Die Quersumme steht schon im Text." },
            { texts: [`der Unterschied ${d}`, `der Unterschied ${d} zwischen der Zahl und der vertauschten Zahl`], message: "Den Unterschied kennst du schon." },
          ])], `Sind die Quersumme ${s} und der Unterschied ${d} Angaben oder Ergebnisse? Wonach wird dann gefragt?`, "Gesucht sind Zehner- und Einerziffer.", [
          { title: "Bekanntes sammeln", text: `Im Text stehen: die Quersumme ${s} und der Unterschied ${d} zwischen der Zahl und der Zahl mit vertauschten Ziffern.` },
          { title: "Unbekanntes finden", text: "Die Zahl selbst kennen wir nicht – also auch nicht ihre beiden Ziffern." },
          { title: "Ergebnis", text: "Gesucht sind die Zehnerziffer und die Einerziffer der Zahl." },
        ]),
        st2("Stelle zwei Gleichungen auf. x ist die Zehnerziffer, y die Einerziffer.", [
          tx("I (Quersumme): ", eqGap(`x+y=${s}`)),
          tx("II (Ziffern vertauscht): ", eqGap(rel, [
            { equation: bigger ? `yx=xy+${d}` : `yx=xy-${d}`, message: "yx bedeutet y · x. Die Zahl mit der Zehnerziffer y und der Einerziffer x ist 10y + x." },
            { equation: bigger ? `10x+y=10y+x+${d}` : `10x+y=10y+x-${d}`, message: "Die vertauschte Zahl hat y als Zehnerziffer: 10y + x." },
          ])),
        ], `Die Quersumme ist ${s}. Wie schreibst du die vertauschte Zahl mit x und y?`, `Zehner zählen zehnfach: Aus den Ziffern y und x wird ${$("10y + x")}.`, $(`\\text{I: } x + y = ${s}, \\quad \\text{II: } 10y + x = 10x + y ${bigger ? "+" : "-"} ${d}`), [
          { title: "Unbekannte festlegen", text: `${$("x")} ist die Zehnerziffer, ${$("y")} die Einerziffer.` },
          { title: "Gleichung I: Quersumme", text: `Die Quersumme addiert die beiden Ziffern.`, math: `x + y = ${s}` },
          { title: "Die Zahl", text: `Die Zehnerziffer zählt zehnfach: Die Zahl ist ${$("10x + y")}.`, math: "10x + y" },
          { title: "Vertauschte Zahl", text: `Vertauschen heißt: ${$("y")} steht jetzt bei den Zehnern, ${$("x")} bei den Einern. Die neue Zahl ist ${$("10y + x")}.`, math: "10y + x" },
          { title: "Gleichung II", text: `Die vertauschte Zahl ist um ${d} ${bigger ? "größer" : "kleiner"}: ${bigger ? "Zur alten Zahl kommen " + d + " dazu" : "Von der alten Zahl gehen " + d + " weg"}.`, math: `10y + x = 10x + y ${bigger ? "+" : "-"} ${d}` },
        ]),
      ],
    };
  }
  const mx = pick(rng, MIXES);
  const { x0, y0, price } = retry(() => {
    const x0 = randInt(rng, 1, 6), y0 = randInt(rng, 1, 6);
    const price = (mx.p1 * x0 + mx.p2 * y0) / (x0 + y0);
    return Math.abs(price * 10 - Math.round(price * 10)) < 1e-9 && price !== mx.p1 && price !== mx.p2 ? { x0, y0, price } : null;
  });
  const total = x0 + y0, T = mx.p1 * x0 + mx.p2 * y0;
  return {
    intro: [tx(`Für ${mx.what} werden ${mx.w1} (${mx.p1} € je kg) und ${mx.w2} (${mx.p2} € je kg) gemischt. Es sollen ${total} kg entstehen, die ${euro(price)} je kg kosten.`)],
    context: "mischung: " + mx.ctx,
    steps: [
      st("Was ist in dieser Aufgabe gesucht?", [lenChoice(rng,
        [`wie viel kg ${mx.w1} und wie viel kg ${mx.w2} gemischt werden`, `die beiden Mengen in kg`],
        [
          { texts: ["der Preis für 1 kg Mischung", "wie viel 1 kg der fertigen Mischung am Ende kostet", "was ein Kilogramm der fertigen Mischung im Laden kosten soll"], message: "Den Preis je kg der Mischung kennst du schon." },
          { texts: ["die Menge der Mischung", "wie viel kg Mischung insgesamt entstehen sollen", "wie viele Kilogramm der fertigen Mischung am Ende entstehen sollen"], message: "Die Menge der Mischung steht schon im Text." },
        ])], `Sind die ${total} kg und ${euro(price)} je kg Angaben oder Ergebnisse? Wonach wird dann gefragt?`, `Gesucht sind die Mengen von ${mx.w1} und ${mx.w2}.`, [
        { title: "Bekanntes sammeln", text: `Im Text stehen: ${mx.p1} € je kg ${mx.w1}, ${mx.p2} € je kg ${mx.w2}, ${total} kg Mischung und ${euro(price)} je kg Mischung.` },
        { title: "Unbekanntes finden", text: `Nicht bekannt ist, wie viel kg von jeder Sorte in die Mischung kommen.` },
        { title: "Ergebnis", text: `Gesucht sind die beiden Mengen in kg: ${mx.w1} und ${mx.w2}.` },
      ]),
      st2(`Stelle zwei Gleichungen auf. x ist die Menge ${mx.w1} in kg, y die Menge ${mx.w2} in kg.`, [
        tx("I (Menge): ", eqGap(`x+y=${total}`)),
        tx("II (Preis in €): ", eqGap(`${mx.p1}x+${mx.p2}y=${T}`, [
          { equation: `${mx.p1}x+${mx.p2}y=${price}`, message: "Rechts steht der Preis der ganzen Mischung: Menge mal Preis je kg." },
          { equation: `${mx.p2}x+${mx.p1}y=${T}`, message: `x ist die Menge ${mx.w1} – vor x gehört ihr Preis.` },
          { equation: `${mx.p1}x+${mx.p2}y=${price}*(x+y)`, message: `Richtig gedacht. Setze für x + y die ${total} ein.`, remark: true },
          { equation: `${mx.p1}x+${mx.p2}y=${price}(x+y)`, message: `Richtig gedacht. Setze für x + y die ${total} ein.`, remark: true },
        ])),
      ], `Was kosten ${total} kg der Mischung? Und was kosten x kg zu ${mx.p1} € und y kg zu ${mx.p2} €?`, `Rechne den Gesamtpreis der Mischung: ${$(`${total} \\cdot ${qTex(toQ(price), "dec")} = ${T}`)} €. Gegenüber stehen die Kosten der beiden Zutaten.`, $(`\\text{I: } x + y = ${total}, \\quad \\text{II: } ${mx.p1}x + ${mx.p2}y = ${T}`), [
        { title: "Unbekannte festlegen", text: `${$("x")} ist die Menge ${mx.w1} in kg, ${$("y")} die Menge ${mx.w2} in kg.` },
        { title: "Gleichung I: Menge", text: `Beide Mengen zusammen ergeben ${$(String(total))} kg.`, math: `x + y = ${total}` },
        { title: "Preis der Zutaten", text: `${$("x")} kg zu ${mx.p1} € kosten ${$(`${mx.p1}x`)} €, ${$("y")} kg zu ${mx.p2} € kosten ${$(`${mx.p2}y`)} €.`, math: `${mx.p1}x + ${mx.p2}y` },
        { title: "Preis der Mischung", text: `${$(String(total))} kg Mischung zu ${euro(price)} je kg kosten zusammen ${$(`${total} \\cdot ${qTex(toQ(price), "dec")} = ${T}`)} €.`, math: `${total} \\cdot ${qTex(toQ(price), "dec")} = ${T}` },
        { title: "Gleichung II: Preis", text: "Die Zutaten kosten zusammen so viel wie die fertige Mischung.", math: `${mx.p1}x + ${mx.p2}y = ${T}` },
      ]),
    ],
  };
}

/** Beschriftung eines Punktes im Koordinatensystem (Klartext) */
const ptLabel = (x: Q, y: Q) => `(${qs(x)} | ${qs(y)})`.replace(/−/g, "-");

/** Zeile: Gerade y = mx + n zeichnen (Startpunkt, Steigungsdreieck) */
function workedDrawLine(f: YForm, name: string): WorkedLine {
  const dx = f.m.d, dy = f.m.n;
  const second: [number, number] = [dx, val(f.n) + dy];
  const inside = Math.abs(second[1]) <= 6;
  return {
    title: `Gerade ${name} zeichnen`,
    text: `${$(yTex(f))}: Startpunkt ist der y-Achsenabschnitt ${$(pairTex(Q(0), f.n))}. Von dort gehe ich ${dx} nach rechts und ${Math.abs(dy)} ${dy < 0 ? "nach unten" : "nach oben"} (Steigung ${$(`m = ${qTex(f.m)}`)}) und erhalte den nächsten Punkt. Durch beide Punkte lege ich die Gerade.`,
    show: [lineShow(f, [{ at: [0, val(f.n)], label: ptLabel(Q(0), f.n) }, ...(inside ? [{ at: second, label: "" }] : [])])],
  };
}

/** Lösungsweg „grafisch lösen“ für zwei Geraden in y-Form (Aufgaben mit ganzzahligem Schnittpunkt) */
function workedGraphical(rows: (Lin | YForm)[], f1: YForm, f2: YForm, S: [Q, Q]): WorkedLine[] {
  const out: WorkedLine[] = [];
  const names = ["I", "II"];
  [f1, f2].forEach((f, i) => {
    const r = rows[i];
    if ("a" in r) out.push({ ...workedToY(r), title: `Gleichung ${names[i]} nach y umstellen` });
    out.push(workedDrawLine(f, names[i]));
  });
  const both: Content = { t: "coord", ...WIN, xLabelEvery: 2, yLabelEvery: 2, points: [{ at: [val(S[0]), val(S[1])], label: ptLabel(S[0], S[1]) }], graphs: [{ fn: fnOf(f1), label: "I" }, { fn: fnOf(f2), label: "II", color: "coral" }] } as Content;
  out.push({ title: "Schnittpunkt ablesen", text: `Beide Geraden schneiden sich im Punkt ${$(pairTex(S[0], S[1]))}. Seine Koordinaten sind die Lösung: Dieses Paar liegt auf beiden Geraden, erfüllt also beide Gleichungen.`, show: [both] });
  out.push({ title: "Probe", text: "Zur Sicherheit setze ich das Paar in beide Gleichungen ein.", math: rows.map((r) => ("a" in r ? `${substTex(r, S[0], S[1])} = ${qTex(r.c)}` : `${yEvalTex(r, S[0])} = ${qTex(S[1])}`)).map((t, i) => `\\text{${names[i]}: } ${t}`).join(" \\qquad ") });
  out.push({ title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` });
  return out;
}

// lgs-grafisch ---------------------------------------------------------------------------

const SLOPES = [I(-3), I(-2), I(-1), Q(-1, 2), Q(1, 2), I(1), I(2), I(3)];

/** Gerade y = mx + n durch S mit n im Fenster */
function yThrough(rng: Rng, S: [Q, Q], avoid: Q[] = []): YForm | null {
  const mm = pick(rng, SLOPES.filter((s) => !avoid.some((a) => eq(a, s))));
  const n = sub(S[1], mul(mm, S[0]));
  if (!isInt(n) || Math.abs(val(n)) > 5) return null;
  return { m: mm, n };
}

/** y = mx + n als ax + by = c mit ganzen Zahlen (umgeformt, damit man erst umstellen muss) */
function generalOf(rng: Rng, f: YForm): Lin {
  const k = f.m.d === 1 ? pick(rng, [1, -1, 2]) : f.m.d * pick(rng, [1, -1]);
  let e = scaleLin(linOfY(f), k);
  if (e.a.n < 0 && e.b.n < 0) e = scaleLin(e, -1);
  return e;
}

function grafisch(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const { f1, f2, S } = retry(() => {
      const S = P(randInt(rng, -4, 4), randInt(rng, -4, 4));
      const f1 = yThrough(rng, S);
      if (!f1) return null;
      const f2 = yThrough(rng, S, [f1.m]);
      if (!f2) return null;
      return { f1, f2, S };
    });
    const show: (Lin | YForm)[] = level === 1 ? [f1, f2] : coin(rng) ? [generalOf(rng, f1), f2] : [f1, generalOf(rng, f2)];
    const gen = show.find((r) => "a" in r) as Lin | undefined;
    const bPart = !gen ? "." : eq(gen.b, I(1)) ? "." : eq(gen.b, I(-1)) ? ". Ändere danach die Vorzeichen." : `. Teile danach durch ${de(gen.b)}.`;
    return {
      steps: [st2(
        "Löse das Gleichungssystem grafisch: Zeichne beide Geraden und lies die Lösung ab.",
        [
          sysTex(show),
          { t: "coord", ...WIN, draw: [{ gap: "curve", kind: "line", label: "I", answer: { m: val(f1.m), b: val(f1.n) } }, { gap: "curve", kind: "line", label: "II", answer: { m: val(f2.m), b: val(f2.n) } }] },
          pairSet(S),
        ],
        level === 1
          ? `Starte bei ${de(f1.n)} auf der y-Achse und gehe ${f1.m.d} nach rechts. Wo liegt der nächste Punkt?`
          : `Stelle ${$(linTex(gen!))} nach y um. Welche Steigung liest du ab?`,
        level === 1
          ? `Die Steigung ${$(`m = ${qTex(f1.m)}`)} heißt: Von jedem Punkt der Geraden aus geht es ${f1.m.d} nach rechts und ${de(Q(Math.abs(f1.m.n)))} ${f1.m.n < 0 ? "nach unten" : "nach oben"}. Setze so einen zweiten Punkt und zeichne I durch beide Punkte.`
          : `Beim Umstellen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(gen!.a, "x"))} wird ${$(cv(neg(gen!.a), "x"))}${bPart}`,
        `${level === 2 ? `Umgestellt: I: ${$(yTex(f1))}, II: ${$(yTex(f2))}. ` : ""}Die Geraden schneiden sich in ${$(pairTex(S[0], S[1]))}. Probe in beiden Gleichungen: ${show.map((r, i) => `${i ? "II" : "I"}: ${probeTex(r, S)}`).join(", ")}. L = {${$(pairTex(S[0], S[1]))}}`,
        workedGraphical(show, f1, f2, S),
      )],
    };
  }
  // Stufe 3: Schnittpunkt nicht ganzzahlig
  const { f1, f2, S } = retry(() => {
    const m1 = pick(rng, SLOPES), m2 = pick(rng, SLOPES.filter((s) => !eq(s, m1)));
    const n1 = I(randInt(rng, -4, 4)), n2 = I(randInt(rng, -4, 4));
    const x = div(sub(n2, n1), sub(m1, m2));
    if ([1, 2].includes(x.d)) return null;
    const y = add(mul(m1, x), n1);
    if (Math.abs(val(x)) > 4.5 || Math.abs(val(y)) > 4.5) return null;
    return { f1: { m: m1, n: n1 }, f2: { m: m2, n: n2 }, S: [x, y] as [Q, Q] };
  });
  const x = S[0];
  return {
    steps: [
      st2(
        "Zeichne beide Geraden und lies den Schnittpunkt so genau wie möglich ab.",
        [sysTex([f1, f2]), { t: "coord", ...WIN, draw: [{ gap: "curve", kind: "line", label: "I", answer: { m: val(f1.m), b: val(f1.n) } }, { gap: "curve", kind: "line", label: "II", answer: { m: val(f2.m), b: val(f2.n) } }] }, pairSet(S, { tolerance: 0.3, decimal: true })],
        `Zeichne I ab ${de(f1.n)} und II ab ${de(f2.n)}. Zwischen welchen Gitterlinien schneiden sie sich?`,
        `Zeichne I vom Startpunkt ${$(pairTex(Q(0), f1.n))} aus: ${f1.m.d} nach rechts und ${de(Q(Math.abs(f1.m.n)))} ${f1.m.n < 0 ? "nach unten" : "nach oben"} ergibt ${$(pairTex(I(f1.m.d), add(f1.n, I(f1.m.n))))}.`,
        `Die Geraden schneiden sich ungefähr bei ${$(pairTex(rnd(S[0], 10), rnd(S[1], 10), "dec"))}.`,
        [
          workedDrawLine(f1, "I"),
          workedDrawLine(f2, "II"),
          { title: "Schnittpunkt ablesen", text: `Die Geraden schneiden sich zwischen den Gitterlinien. Ich schätze auf eine Stelle nach dem Komma: ungefähr ${$(pairTex(rnd(S[0], 10), rnd(S[1], 10), "dec"))}.`, show: [{ t: "coord", ...WIN, xLabelEvery: 2, yLabelEvery: 2, points: [{ at: [val(S[0]), val(S[1])], label: "" }], graphs: [{ fn: fnOf(f1), label: "I" }, { fn: fnOf(f2), label: "II", color: "coral" }] } as Content] },
        ],
      ),
      st2(
        "Kontrolliere rechnerisch: Setze die rechten Seiten gleich. Runde auf Hundertstel.",
        [sysTex([f1, f2]), tx("x ≈ ", nn(S[0], { round: 2, decimal: true }), "   y ≈ ", nn(S[1], { round: 2, decimal: true, mistakes: roundedFollow([f1, f2], S) }))],
        `Setze ${$(yRhsTex(f1))} gleich ${$(yRhsTex(f2))}. Welche Gleichung mit x entsteht daraus?`,
        `Bringe ${$(cv(f2.m, "x"))} von rechts nach links: Dort wird daraus ${$(cv(neg(f2.m), "x"))}.`,
        `${$(`${yRhsTex(f1)} = ${yRhsTex(f2)}`)} ergibt ${$(`x = ${qTex(x)} \\approx ${qTex(rnd(x, 100), "dec")}`)}, dann ${$(`y = ${qTex(S[1])} \\approx ${qTex(rnd(S[1], 100), "dec")}`)}.`,
        [
          ...workedEquate(f1, f2, S).slice(0, 3),
          { title: "Runden", text: "Die Brüche runde ich auf Hundertstel. Für y rechne ich mit dem genauen Bruch für x, nicht mit dem gerundeten Wert.", math: `x = ${qTex(x)} ${eq(x, rnd(x, 100)) ? "=" : "\\approx"} ${qTex(rnd(x, 100), "dec")} \\qquad y = ${qTex(S[1])} ${eq(S[1], rnd(S[1], 100)) ? "=" : "\\approx"} ${qTex(rnd(S[1], 100), "dec")}` },
          { title: "Vergleich", text: "Der gerundete Schnittpunkt passt zu dem, was ich in der Zeichnung abgelesen habe." },
        ],
      ),
    ],
  };
}

// lgs-grafisch-anzahl ---------------------------------------------------------------------

/** y aus dem schon gerundeten x (Folgewert): richtig gedacht, nur ungenau → Anmerkung ohne Versuchsverlust */
function roundedFollow(lines: YForm[], S: [Q, Q]) {
  const rx = Math.sign(val(S[0])) * Math.round(Math.abs(val(S[0])) * 100) / 100;
  const want = Math.sign(val(S[1])) * Math.round(Math.abs(val(S[1])) * 100) / 100;
  const out: { value: number; message: string; remark: boolean }[] = [];
  for (const f of lines) {
    const v = val(f.m) * rx + val(f.n);
    const r2 = Math.sign(v) * Math.round(Math.abs(v) * 100) / 100;
    if (Math.abs(r2 - want) > 1e-9 && !out.some((o) => Math.abs(o.value - r2) < 1e-9)) out.push({ value: r2, message: "Richtig gedacht – du hast mit dem gerundeten x weitergerechnet. Genauer wird es mit dem Bruch für x.", remark: true });
  }
  return out;
}

/** kaufmännisch runden (betragsweise, −0,75 → −0,8) auf 1/k */
const rnd = (v: Q, k: number) => Q(Math.sign(val(v)) * Math.round(Math.abs(val(v)) * k), k);

/** Probe eines Paares in einer Gleichung (beide Formen) als Formel mit ✓ */
function probeTex(r: Lin | YForm, S: [Q, Q]): string {
  return "a" in r ? `${$(`${substTex(r, S[0], S[1])} = ${qTex(r.c)}`)} ✓` : `${$(`${yEvalTex(r, S[0])} = ${qTex(S[1])}`)} ✓`;
}

/** rechte Seite von y = mx + n umsortiert „n + mx“ (bei n ≠ 0) – damit identische Geraden nicht wortgleich dastehen */
const swapRhs = (f: YForm) => (f.n.n === 0 ? yRhsTex(f) : pTex([mo(f.n), mo(f.m, "x")]));

function kindPair(rng: Rng, kind: Kind, nonzeroN = false): [YForm, YForm] {
  return retry(() => {
    const m1 = pick(rng, SLOPES), n1 = I(randInt(rng, -4, 4));
    if (nonzeroN && kind === "all" && n1.n === 0) return null;
    const f1 = { m: m1, n: n1 };
    if (kind === "all") return [f1, f1] as [YForm, YForm];
    if (kind === "none") { const n2 = I(randInt(rng, -4, 4)); return eq(n2, n1) ? null : [f1, { m: m1, n: n2 }] as [YForm, YForm]; }
    const m2 = pick(rng, SLOPES.filter((s) => !eq(s, m1)));
    const n2 = coin(rng, 0.3) ? n1 : I(randInt(rng, -4, 4));
    const x = div(sub(n2, n1), sub(m1, m2)), y = add(mul(m1, x), n1);
    if (Math.abs(val(x)) > 4 || Math.abs(val(y)) > 4) return null;
    return [f1, { m: m2, n: n2 }] as [YForm, YForm];
  });
}

/** Lösungsweg „Anzahl der Lösungen“ aus Steigungen und y-Achsenabschnitten */
function workedAnzahl(kind: Kind, f1: YForm, f2: YForm, pre: WorkedLine[] = []): WorkedLine[] {
  const same = eq(f1.m, f2.m);
  const out: WorkedLine[] = [...pre];
  out.push({
    title: "Steigungen vergleichen",
    text: same ? "Beide Geraden haben dieselbe Steigung – sie verlaufen gleich steil, also nebeneinander oder aufeinander." : "Die Steigungen sind verschieden – die Geraden verlaufen nicht gleich steil und müssen sich daher irgendwo schneiden.",
    math: `m_{\\mathrm{I}} = ${qTex(f1.m)} \\qquad m_{\\mathrm{II}} = ${qTex(f2.m)}`,
  });
  if (same) {
    out.push({
      title: "y-Achsenabschnitte vergleichen",
      text: kind === "all" ? "Auch die y-Achsenabschnitte sind gleich: Beide Geraden gehen durch denselben Punkt der y-Achse und haben dieselbe Steigung." : "Die y-Achsenabschnitte sind verschieden: Die Geraden starten an verschiedenen Punkten der y-Achse.",
      math: `n_{\\mathrm{I}} = ${qTex(f1.n)} \\qquad n_{\\mathrm{II}} = ${qTex(f2.n)}`,
    });
  }
  out.push({
    title: "Lösungen zählen",
    text: kind === "one" ? "Ein Schnittpunkt liegt auf beiden Geraden, erfüllt also beide Gleichungen. Es gibt genau einen Schnittpunkt – also **genau eine Lösung**."
      : kind === "none" ? "Parallele Geraden haben keinen gemeinsamen Punkt. Kein Paar erfüllt beide Gleichungen – also **keine Lösung**."
        : "Es ist dieselbe Gerade. Jeder Punkt darauf erfüllt beide Gleichungen – also **unendlich viele Lösungen**.",
  });
  return out;
}

const ANZ_MSG: Record<Kind, Record<number, string>> = {
  one: { 1: "Die Geraden haben verschiedene Steigungen – sie schneiden sich irgendwo.", 2: "Die Geraden liegen nicht aufeinander: Die Steigungen sind verschieden." },
  none: { 0: "Gleiche Steigung, verschiedene y-Achsenabschnitte: Die Geraden sind parallel und treffen sich nie.", 2: "Die y-Achsenabschnitte sind verschieden – die Geraden liegen nicht aufeinander." },
  all: { 0: "Die beiden Gleichungen beschreiben dieselbe Gerade – jeder Punkt darauf ist eine Lösung.", 1: "Die Geraden liegen aufeinander – sie haben alle Punkte gemeinsam." },
};

function grafischAnzahl(level: Level, rng: Rng): Draft {
  const kind = pick(rng, ["one", "none", "all"] as Kind[]);
  const [f1, f2] = kindPair(rng, kind, level === 2);
  const answer = kindIndex(kind);
  const choice = choiceFixed(SOLNAMES, answer, ANZ_MSG[kind]);
  const why = kind === "one" ? "verschiedene Steigungen, also schneiden sich die Geraden in einem Punkt: genau eine Lösung." : kind === "none" ? "gleiche Steigung, aber verschiedene y-Achsenabschnitte, also sind die Geraden parallel: keine Lösung." : "gleiche Steigung und gleichen y-Achsenabschnitt, also ist es dieselbe Gerade: unendlich viele Lösungen.";
  if (level === 1) {
    return {
      steps: [st(
        "Wie viele Lösungen hat das Gleichungssystem zu den beiden Geraden?",
        [{ t: "coord", ...WIN, graphs: [{ fn: fnOf(f1), label: "I" }, { fn: fnOf(f2), label: "II", color: "coral", dashed: true }] }, choice],
        `Vergleiche die Steigungen ${$(qTex(f1.m))} und ${$(qTex(f2.m))}. Sind sie gleich oder verschieden?`,
        `Die Geraden haben ${why}`,
        [
          { title: "Beide Geraden ansehen", text: "Ich schaue mir an, wie die beiden Geraden zueinander liegen.", show: [{ t: "coord", ...WIN, xLabelEvery: 2, yLabelEvery: 2, graphs: [{ fn: fnOf(f1), label: "I" }, { fn: fnOf(f2), label: "II", color: "coral", dashed: true }] } as Content] },
          { title: "Lage erkennen", text: kind === "one" ? "Die Geraden **kreuzen** sich in einem Punkt." : kind === "none" ? "Die Geraden verlaufen **parallel**: Sie haben überall denselben Abstand und treffen sich nie." : "Die Geraden **liegen aufeinander** – man sieht nur eine." },
          ...workedAnzahl(kind, f1, f2).slice(-1),
        ],
      )],
    };
  }
  if (level === 2) {
    const show2: Content = lgsTex([{ name: "I", l: "y", r: yRhsTex(f1) }, { name: "II", l: "y", r: kind === "all" || coin(rng) ? swapRhs(f2) : yRhsTex(f2) }]);
    return {
      steps: [st(
        "Wie viele Lösungen hat das Gleichungssystem? Entscheide ohne zu zeichnen.",
        [show2, choice],
        `Vergleiche die Steigungen ${$(qTex(f1.m))} und ${$(qTex(f2.m))} sowie die y-Achsenabschnitte ${$(qTex(f1.n))} und ${$(qTex(f2.n))}. Sind sie gleich oder verschieden?`,
        `Die Gleichungen haben ${why}`,
        workedAnzahl(kind, f1, f2),
      )],
    };
  }
  const e1 = generalOf(rng, f1);
  const e2 = retry(() => { const e = scaleLin(generalOf(rng, f2), pick(rng, [1, 2, -1, 3])); return kind === "all" && eq(e.a, e1.a) && eq(e.c, e1.c) ? null : e; });
  const bPart = eq(e1.b, I(1)) ? "." : eq(e1.b, I(-1)) ? ". Ändere danach die Vorzeichen." : `. Teile danach durch ${de(e1.b)}.`;
  return {
    steps: [st2(
      "Wie viele Lösungen hat das Gleichungssystem? Stelle erst nach y um.",
      [sysTex([e1, e2]), choice],
      `Stelle ${$(linTex(e1))} nach y um. Was steht dann vor x?`,
      `Beim Umstellen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(e1.a, "x"))} wird ${$(cv(neg(e1.a), "x"))}${bPart}`,
      `Umgestellt: I: ${$(yTex(f1))}, II: ${$(yTex(f2))} – ${why}`,
      workedAnzahl(kind, f1, f2, [{ ...workedToY(e1), title: "Gleichung I nach y umstellen" }, { ...workedToY(e2), title: "Gleichung II nach y umstellen" }]),
    )],
  };
}

// lgs-probieren ---------------------------------------------------------------------------

/** Wertetabelle als Rechnung: für jedes x „m · x + n = y“ untereinander */
function evalRows(f: YForm, xs: number[]): string {
  const rows = xs.map((x) => {
    const expr = yEvalTex(f, Q(x)), res = qTex(add(mul(f.m, Q(x)), f.n));
    return `x = ${x}: \\quad & y = ${expr.replace(/[()]/g, "") === res ? res : `${expr} = ${res}`}`;
  });
  return `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;
}

function probieren(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const { f1, f2, S, xs } = retry(() => {
      const x0 = level === 1 ? randInt(rng, 1, 5) : randInt(rng, -5, -1);
      const y0 = level === 1 ? randInt(rng, 1, 12) : randInt(rng, -6, 8);
      const m1 = nz(rng, -3, 4), m2 = nz(rng, -3, 4);
      if (m1 === m2) return null;
      const f1 = yf(m1, y0 - m1 * x0), f2 = yf(m2, y0 - m2 * x0);
      if (level === 2 && y0 >= 0 && x0 >= 0) return null;
      const start = x0 - randInt(rng, 0, 3);
      if (level === 1 && start < 0) return null;
      const xs = [start, start + 1, start + 2, start + 3];
      const ys = xs.flatMap((x) => [m1 * x + val(f1.n), m2 * x + val(f2.n)]);
      if (ys.some((v) => Math.abs(v) > 30) || Math.abs(val(f1.n)) > 20 || Math.abs(val(f2.n)) > 20) return null;
      return { f1, f2, S: P(x0, y0), xs };
    });
    const yv = (f: YForm, x: number) => val(f.m) * x + val(f.n);
    const firstProd = mul(f1.m, I(xs[0]));
    const prodShown = xs.flatMap((xx) => [yv(f1, xx), yv(f2, xx)]).some((v) => eq(firstProd, Q(v))) ? "" : ` = ${qTex(firstProd)}`;
    // Koeffizient ±1 nicht als „1 · …“ schreiben; wenn die Zahl schon in der Tabelle steht, lieber kein Tipp.
    const mOne = abs(f1.m).n === 1 && abs(f1.m).d === 1;
    const retryTip = mOne
      ? (prodShown === "" ? undefined : `In I ist das x-Glied bei x = ${de(xs[0])} gleich ${$(qTex(firstProd))}. Dann zählst du ${$(qTex(f1.n))} dazu.`)
      : `Rechne zuerst in I: ${$(`${qTex(f1.m)} \\cdot ${qTex(I(xs[0]))}${prodShown}`)}. Dann zählst du ${$(qTex(f1.n))} dazu.`;
    return {
      steps: [{
        ...st(
          "Fülle die Tabelle aus und finde so die Lösung des Gleichungssystems.",
          [
            sysTex([f1, f2]),
            { t: "table", head: [["x"], ["y aus I"], ["y aus II"]], rows: xs.map((x) => [[de(x)], [nn(yv(f1, x))], [nn(yv(f2, x))]]) },
            pairSet(S),
          ],
          `Berechne für x = ${de(xs[0])} die y-Werte in I und II. Sind sie gleich?`,
          `Bei x = ${de(S[0])} liefern beide Gleichungen y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
          [
            { title: "y-Werte aus I", text: `In I steht ${$(yTex(f1))}. Für jedes x der Tabelle rechne ich den y-Wert aus.`, math: evalRows(f1, xs) },
          { title: "y-Werte aus II", text: `Genauso mit II: ${$(yTex(f2))}.`, math: evalRows(f2, xs) },
          { title: "Gleiche y-Werte suchen", text: `Die Lösung ist das x, bei dem **beide** Gleichungen denselben y-Wert liefern. Das ist bei ${$(`x = ${qTex(S[0])}`)} der Fall: beide ergeben ${$(`y = ${qTex(S[1])}`)}.`, show: [{ t: "table", head: [["x"], ["y aus I"], ["y aus II"]], rows: xs.map((x) => [[de(x)], [de(yv(f1, x))], [de(yv(f2, x))]]) }] },
          { title: "Lösungsmenge", text: "Dieses Paar erfüllt beide Gleichungen. Die Lösung als Zahlenpaar:", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
          ],
        ),
        ...(retryTip ? { hintRetry: retryTip } : {}),
      }],
    };
  }
  // Stufe 3: Differenzspalte, Lösung außerhalb der Tabelle
  const { f1, f2, S } = retry(() => {
    const x0 = pick(rng, [5, 6, 7, 8, -2, -3, -4]);
    const m1 = nz(rng, -3, 4);
    const m2 = m1 + pick(rng, [1, -1, 2, -2]);
    if (m2 === 0) return null;
    const y0 = randInt(rng, -5, 12);
    const f1 = yf(m1, y0 - m1 * x0), f2 = yf(m2, y0 - m2 * x0);
    if (Math.abs(val(f1.n)) > 25 || Math.abs(val(f2.n)) > 25) return null;
    return { f1, f2, S: P(x0, y0) };
  });
  const xs = [0, 1, 2, 3];
  const yv = (f: YForm, x: number) => val(f.m) * x + val(f.n);
  const diff = (x: number) => yv(f1, x) - yv(f2, x);
  const dm = sub(f1.m, f2.m);
  // Steht eine der genannten Zahlen schon als Differenz in der Tabelle, gäbe der Tipp eine Lösung.
  const diffRetry = xs.some((x) => [f1.m, f2.m, dm].some((v) => eq(Q(diff(x)), v)))
    ? undefined
    : `Die Steigung von I ist ${de(f1.m)}, die von II ${de(f2.m)}. Die Differenz I − II ändert sich also je Schritt um ${de(dm)}.`;
  return {
    steps: [{
      ...st(
      "Berechne die Differenzen. Nutze, wie sie sich ändern, um die Lösung zu finden.",
      [
        sysTex([f1, f2]),
        { t: "table", head: [["x"], ["y aus I"], ["y aus II"], ["Differenz I − II"]], rows: xs.map((x) => [[de(x)], [de(yv(f1, x))], [de(yv(f2, x))], [nn(diff(x), { mistakes: [{ value: -diff(x), message: "Rechne y aus I minus y aus II." }] })]]) },
        pairSet(S),
      ],
      `I steigt je Schritt um ${de(f1.m)}, II um ${de(f2.m)}. Wie ändert sich die Differenz I − II?`,
      `Die Differenz ändert sich je Schritt um ${de(diff(1) - diff(0))}. Sie wird 0 bei x = ${de(S[0])}; dort ist y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
      [
        { title: "y-Werte berechnen", text: `Für x = 0, 1, 2, 3 rechne ich die y-Werte aus I (${$(yTex(f1))}) und aus II (${$(yTex(f2))}) aus.`, math: `\\begin{aligned}\\text{I: } & ${xs.map((x) => qTex(Q(yv(f1, x)))).join(" \\;|\\; ")} \\\\ \\text{II: } & ${xs.map((x) => qTex(Q(yv(f2, x)))).join(" \\;|\\; ")}\\end{aligned}` },
        { title: "Differenz bilden", text: "In jeder Spalte ziehe ich den y-Wert aus II vom y-Wert aus I ab. Dort, wo die Differenz 0 ist, sind beide y-Werte gleich.", math: xs.map((x) => `${qTex(Q(yv(f1, x)))} - ${parTex(Q(yv(f2, x)))} = ${qTex(Q(diff(x)))}`).join(" \\qquad ") },
        { title: "Änderung der Differenz", text: `Die Differenz ändert sich bei jedem Schritt von x zum nächsten x um denselben Wert: ${$(String(diff(1) - diff(0)))}. In der Tabelle wird sie nicht 0, also liegt die Lösung außerhalb.`, math: `${qTex(Q(diff(1)))} - ${parTex(Q(diff(0)))} = ${qTex(Q(diff(1) - diff(0)))}` },
        { title: "Wann wird die Differenz 0?", text: `Bei ${$("x = 0")} ist die Differenz ${$(String(diff(0)))}, und mit jedem Schritt ändert sie sich um ${$(String(diff(1) - diff(0)))}. Ich suche also das ${$("x")}, für das ${$(`${diff(0)} + ${parTex(Q(diff(1) - diff(0)))} \\cdot x = 0`)} gilt.`, math: chainTex([{ l: `${qTex(Q(diff(0)))} + ${pTex([mo(diff(1) - diff(0), "x")])}`.replace("+ -", "- "), r: "0", cmd: [diff(0) > 0 ? "-" : "+", String(Math.abs(diff(0)))] }, { l: pTex([mo(diff(1) - diff(0), "x")]), r: qTex(Q(-diff(0))), cmd: [":", parTex(Q(diff(1) - diff(0)))] }, { l: "x", r: qTex(S[0]) }]).tex },
        { title: "y bestimmen", text: `Für ${$(`x = ${qTex(S[0])}`)} rechne ich y mit Gleichung I aus (II gibt denselben Wert).`, math: `y = ${yEvalTex(f1, S[0])} = ${qTex(S[1])}` },
        { title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar:", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
      ],
      ),
      ...(diffRetry ? { hintRetry: diffRetry } : {}),
    }],
  };
}

// lgs-tarifvergleich ------------------------------------------------------------------------

interface Tarif { ctx: string; intro: string; xLabel: string; unit: string; unitPl: string; aName: string; bName: string; per: string; less: string; more: string }
const TARIFE: Tarif[] = [
  { ctx: "fahrrad", intro: "Zwei Fahrradverleihe", xLabel: "Zeit in h", unit: "Stunde", unitPl: "h", aName: "Verleih A", bName: "Verleih B", per: "je Stunde", less: "kürzerer Leihdauer", more: "längerer" },
  { ctx: "kanu", intro: "Zwei Kanuverleihe", xLabel: "Zeit in h", unit: "Stunde", unitPl: "h", aName: "Verleih A", bName: "Verleih B", per: "je Stunde", less: "kürzerer Leihdauer", more: "längerer" },
  { ctx: "kletterhalle", intro: "Eine Kletterhalle bietet zwei Tarife an", xLabel: "Anzahl der Besuche", unit: "Besuch", unitPl: "Besuchen", aName: "Tarif A", bName: "Tarif B", per: "je Besuch", less: "weniger Besuchen", more: "mehr" },
  { ctx: "schwimmbad", intro: "Ein Hallenbad bietet zwei Tarife an", xLabel: "Anzahl der Besuche", unit: "Besuch", unitPl: "Besuchen", aName: "Tarif A", bName: "Tarif B", per: "je Besuch", less: "weniger Besuchen", more: "mehr" },
  { ctx: "taxi", intro: "Zwei Taxiunternehmen", xLabel: "Strecke in km", unit: "km", unitPl: "km", aName: "Taxi A", bName: "Taxi B", per: "je km", less: "kürzeren Strecken", more: "längeren" },
  { ctx: "handy", intro: "Zwei Prepaid-Tarife", xLabel: "Datenvolumen in GB", unit: "GB", unitPl: "GB", aName: "Tarif A", bName: "Tarif B", per: "je GB", less: "weniger Datenvolumen", more: "mehr" },
];

function tarifvergleich(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const ctx = pick(rng, ["parkhaus", "fahrrad", "tretboot"] as const);
    // richtige Antwort ausgeglichen: zuerst festlegen, welcher Anbieter günstiger sein soll
    const aCheaper = coin(rng);
    const { p, g, q, hours, costA, costB } = retry(() => {
      const p = pick(rng, [2, 3, 4, 5]), g = pick(rng, [2, 3, 4, 5, 6]), q = pick(rng, [1, 2]);
      const hours = pick(rng, [1.5, 2.5, 3.5, 2.25, 1.75, 3.25, 4.5, 1.25, 2.75]);
      const costA = p * Math.ceil(hours), costB = g + q * hours;
      return costA !== costB && (costA < costB) === aCheaper ? { p, g, q, hours, costA, costB } : null;
    });
    const names = { parkhaus: ["Parkhaus A", "Parkhaus B", "Parkdauer"], fahrrad: ["Verleih A", "Verleih B", "Leihdauer"], tretboot: ["Bootsverleih A", "Bootsverleih B", "Fahrzeit mit dem Tretboot"] }[ctx];
    const X = 6;
    const segs = Array.from({ length: X }, (_, k) => ({ points: [[k, p * (k + 1)], [k + 1, p * (k + 1)]] as [number, number][], color: "accent" as const }));
    const yMax = Math.ceil(Math.max(p * X, g + q * X) / 5) * 5 + 5;
    const hText = Number.isInteger(hours * 2) ? `${de(hours)} h` : `${Math.floor(hours)} h ${Math.round((hours % 1) * 60)} min`;
    return {
      intro: [tx(`${names[0]} kostet ${p} € je angefangene Stunde. ${names[1]} kostet ${g} € Grundgebühr und ${q} € je Stunde, minutengenau abgerechnet.`)],
      context: "treppe: " + ctx,
      steps: [st2(
        `Vergleiche die Kosten für eine ${names[2]} von ${hText}.`,
        [
          { t: "coord", xMin: 0, xMax: X, yMin: 0, yMax, xStep: 0.5, xLabelEvery: 1, yStep: 1, yLabelEvery: 5, xLabel: "Zeit in h", yLabel: "Preis in €", lines: segs, dots: Array.from({ length: X }, (_, k) => [k + 1, p * (k + 1)] as [number, number]), graphs: [{ fn: `${g}+${q}*x`, label: "B", color: "coral" }], points: [{ at: [X - 0.5, p * X], label: "A" }] },
          tx(`${names[0]}: `, nn(costA, { money: true, signed: false, mistakes: [{ value: p * hours, message: "Jede angefangene Stunde zählt voll." }] }), " €"),
          tx(`${names[1]}: `, nn(costB, { money: true, signed: false, mistakes: [{ value: g + q * Math.ceil(hours), message: "Hier wird minutengenau abgerechnet, nicht nach angefangenen Stunden." }] }), " €"),
          tx("Günstiger ist ", sel([names[0], names[1]], costA < costB ? 0 : 1), "."),
        ],
        `Bei A zählt jede angefangene Stunde ${p} €. Wie viele angefangene Stunden sind in ${hText}?`,
        `Bei A zählen angefangene Stunden: ${hText} sind ${Math.ceil(hours)} begonnene Stunden zu je ${p} €.`,
        `A: ${Math.ceil(hours)} angefangene Stunden · ${p} € = ${euro(costA)}; B: ${g} € + ${de(hours)} · ${q} € = ${euro(costB)}. Günstiger ist ${costA < costB ? names[0] : names[1]}.`,
        [
          { title: `Angefangene Stunden bei ${names[0]}`, text: `${names[0]} rechnet nach **angefangenen** Stunden: Jede begonnene Stunde zählt voll. ${hText} sind also ${$(String(Math.ceil(hours)))} angefangene Stunden.`, math: `\\lceil ${qTex(toQ(hours), "dec")} \\rceil = ${Math.ceil(hours)}` },
          { title: `Kosten bei ${names[0]}`, text: `Jede angefangene Stunde kostet ${$(String(p))} €.`, math: `${Math.ceil(hours)} \\cdot ${p} = ${costA}` },
          { title: `Kosten bei ${names[1]}`, text: `Hier wird **minutengenau** abgerechnet: erst die Grundgebühr ${$(String(g))} €, dazu ${$(String(q))} € für jede Stunde – auch für Bruchteile, also mit ${$(qTex(toQ(hours), "dec"))}.`, math: `${g} + ${q} \\cdot ${qTex(toQ(hours), "dec")} = ${qTex(toQ(costB), "dec")}` },
          { title: "Vergleichen", text: `${names[0]} kostet ${euro(costA)}, ${names[1]} kostet ${euro(costB)}. Der kleinere Preis gewinnt: **${costA < costB ? names[0] : names[1]}** ist günstiger.`, math: `${qTex(toQ(costA), "dec")} ${costA < costB ? "<" : ">"} ${qTex(toQ(costB), "dec")}` },
        ],
      )],
    };
  }
  const t = pick(rng, TARIFE);
  const r = t.ctx === "taxi" ? retry(() => {
    // realistische Taxipreise: Grundgebühr 3–5 €, 1,50–3 € je km, Strecken bis 15 km
    const m1 = pick(rng, [1.5, 2, 2.5]), m2 = m1 + pick(rng, [0.5, 1]);
    const n2 = randInt(rng, 3, 4), n1 = n2 + pick(rng, [1, 2]) ;
    if (n1 > 5) return null;
    const xs = (n1 - n2) / (m2 - m1);
    if (!Number.isInteger(xs) || xs < 2 || xs > 10) return null;
    const c = n1 + m1 * xs;
    if (!Number.isInteger(c)) return null;
    return { xs, c, flat: { n: n1, m: m1 }, steep: { n: n2, m: m2 } };
  }) : retry(() => {
    const xs = randInt(rng, 2, 6);
    const m1 = randInt(rng, 1, 4), m2 = m1 + randInt(rng, 1, 3);
    const n2 = coin(rng, 0.5) ? 0 : randInt(rng, 1, 4);
    const n1 = n2 + (m2 - m1) * xs;
    const c = n1 + m1 * xs;
    if (c > 40 || n1 > 24) return null;
    return { xs, c, flat: { n: n1, m: m1 }, steep: { n: n2, m: m2 } };
  });
  const { xs, c } = r;
  // A ist zufällig der Tarif mit Grundgebühr (flach) oder der steile – so ist die Antwort nicht immer dieselbe
  const aFlat = coin(rng);
  const A = aFlat ? r.flat : r.steep, B = aFlat ? r.steep : r.flat;
  const X = xs + randInt(rng, 3, 4);
  const yMax = Math.ceil(Math.max(A.n + A.m * X, B.n + B.m * X) / 2) * 2 + 2;
  const coordBase: Coord = { t: "coord", xMin: 0, xMax: X, yMin: 0, yMax: Math.min(yMax, 80), yStep: 2, yLabelEvery: 10, xLabel: t.xLabel, yLabel: "Preis in €" };
  const desc = (name: string, T: { n: number; m: number }) => (T.n ? `${name}: ${euro(T.n)} Grundgebühr und ${euro(T.m)} ${t.per}` : `${name}: ${euro(T.m)} ${t.per}, keine Grundgebühr`);
  const cheapFirst = aFlat ? 1 : 0; // der steile Tarif ist zuerst günstiger
  const names = [t.aName, t.bName];
  const questions: Content[] = [
    tx("Bei ", nn(xs, { mistakes: [{ value: c, message: "Hier ist der Wert auf der x-Achse gefragt, nicht der Preis." }] }), ` ${t.unitPl} kosten beide gleich viel, nämlich `, nn(c, { mistakes: [{ value: xs, message: "Der Preis steht auf der y-Achse." }] }), " €."),
    tx(`Bei ${t.less} ist `, selM(names, cheapFirst, { [1 - cheapFirst]: "Links vom Schnittpunkt: Welche Gerade liegt dort tiefer?" }), ` günstiger, bei ${t.more} `, selM(names, 1 - cheapFirst, { [cheapFirst]: "Rechts vom Schnittpunkt: Welche Gerade liegt dort tiefer?" }), "."),
  ];
  const expl = `Schnittpunkt ${$(`(${xs} \\mid ${c})`)}: Bei ${xs} ${t.unitPl} kosten beide ${c} €. Davor liegt die Gerade von ${names[cheapFirst]} tiefer (günstiger), danach die von ${names[1 - cheapFirst]}.`;
  const hint = `A steigt je ${t.unit} um ${euro(A.m)}, B um ${euro(B.m)}. Wo schneiden sich die beiden Geraden?`;
  const introT = tx(`${t.intro}: ${desc(t.aName, A)}. ${desc(t.bName, B)}.`);
  const graphs = [{ fn: `${A.n}+${A.m}*x`, label: "A" }, { fn: `${B.n}+${B.m}*x`, label: "B", color: "coral" as const }];
  const costTex = (T: { n: number; m: number }, v: string) => `${T.n ? `${qTex(toQ(T.n), "dec")} + ` : ""}${qTex(toQ(T.m), "dec")} \\cdot ${v}`;
  const workedPlan: WorkedLine[] = [
    { title: `Preisterm ${t.aName}`, text: `${$("x")} ist die Größe „${t.xLabel}“, ${$("y")} der Preis in €. ${A.n ? `Die Grundgebühr (${euro(A.n)}) wird einmal bezahlt. Dazu kommt der Preis ${t.per} (${euro(A.m)}) mal ${$("x")}.` : `Es gibt keine Grundgebühr. Der Preis ist ${euro(A.m)} ${t.per} mal ${$("x")}.`}`, math: `y = ${costTex(A, "x")}`.replace("1 \\cdot x", "x") },
    { title: `Preisterm ${t.bName}`, text: `Genauso bei ${t.bName}: ${B.n ? `Grundgebühr ${euro(B.n)}, ` : "keine Grundgebühr, "}${euro(B.m)} ${t.per}.`, math: `y = ${costTex(B, "x")}` },
  ];
  const pointCoord: Content = { ...coordBase, graphs, points: [{ at: [xs, c], label: `(${xs} | ${c})` }] } as Content;
  const workedCompare: WorkedLine[] = [
    ...workedPlan,
    { title: "Schnittpunkt suchen", text: `Dort, wo sich die Geraden schneiden, kosten beide gleich viel. Ich lese ab: bei ${xs} ${t.unitPl} kosten beide ${c} €.`, show: [pointCoord] },
    { title: "Kontrolle durch Einsetzen", text: `Ich setze ${$(`x = ${xs}`)} in beide Preisterme ein.`, math: `\\text{${t.aName}: } ${costTex(A, String(xs))} = ${c} \\qquad \\text{${t.bName}: } ${costTex(B, String(xs))} = ${c}` },
    { title: "Vorher und nachher", text: `Links vom Schnittpunkt (bei ${t.less}) liegt die Gerade von **${names[cheapFirst]}** tiefer – dort ist sie günstiger. Rechts davon (bei ${t.more}) liegt die Gerade von **${names[1 - cheapFirst]}** tiefer.` },
  ];
  const eqRetry = `Setze beide Preisterme gleich: ${$(`${costTex(A, "x")} = ${costTex(B, "x")}`)}.`;
  if (level === 1) {
    return {
      intro: [introT],
      context: "tarif: " + t.ctx,
      steps: [st2("Lies am Graphen ab und vergleiche die Angebote.", [{ ...coordBase, graphs }, ...questions], hint, eqRetry, expl, workedCompare)],
    };
  }
  return {
    intro: [introT],
    context: "tarif: " + t.ctx,
    steps: [
      st2("Zeichne die Geraden für beide Angebote.", [{ ...coordBase, draw: [{ gap: "curve", kind: "line", label: "A", answer: { m: A.m, b: A.n }, snapY: 1 }, { gap: "curve", kind: "line", label: "B", answer: { m: B.m, b: B.n }, snapY: 1 }] }],
        `Starte A bei ${euro(A.n)} und B bei ${euro(B.n)} auf der y-Achse. Wie weit geht es je Einheit nach oben?`,
        `Von ${$(pairTex(Q(0), toQ(A.n)))} aus: 1 nach rechts und ${$(qTex(toQ(A.m), "dec"))} nach oben ergibt ${$(pairTex(Q(1), toQ(A.n + A.m)))}.`,
        `A: Start bei ${euro(A.n)}, je ${t.unit} ${euro(A.m)} mehr. B: Start bei ${euro(B.n)}, je ${t.unit} ${euro(B.m)} mehr.`,
        [
          ...workedPlan,
          { title: `Gerade ${t.aName} zeichnen`, text: `Startpunkt auf der y-Achse: ${$(pairTex(Q(0), toQ(A.n)))}. Dann ${A.m} € mehr für jede weitere Einheit: Von dort 1 nach rechts und ${$(qTex(toQ(A.m), "dec"))} nach oben.`, show: [{ ...coordBase, graphs: [graphs[0]], points: [{ at: [0, A.n], label: `(0 | ${A.n})` }, { at: [1, A.n + A.m], label: "" }] } as Content] },
          { title: `Gerade ${t.bName} zeichnen`, text: `Startpunkt: ${$(pairTex(Q(0), toQ(B.n)))}. Von dort 1 nach rechts und ${$(qTex(toQ(B.m), "dec"))} nach oben.`, show: [{ ...coordBase, graphs, points: [{ at: [0, B.n], label: `(0 | ${B.n})` }, { at: [1, B.n + B.m], label: "" }] } as Content] },
        ]),
      st2("Vergleiche die Angebote.", [{ ...coordBase, graphs }, ...questions], hint, eqRetry, expl, workedCompare),
    ],
  };
}

// ===========================================================================
// 5.3 Gleichsetzungs- und Einsetzungsverfahren

/** ganzzahlige Lösung im kleinen Bereich */
const randS = (rng: Rng, lo = -5, hi = 6): [Q, Q] => P(randInt(rng, lo, hi), randInt(rng, lo, hi));

function gleichsetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { f1, f2, S } = retry(() => {
      const S = randS(rng);
      const m1 = nz(rng, -4, 4), m2 = nz(rng, -4, 4);
      if (m1 === m2 || S[0].n === 0) return null;
      const f1 = yf(m1, sub(S[1], mul(I(m1), S[0]))), f2 = yf(m2, sub(S[1], mul(I(m2), S[0])));
      if (Math.abs(val(f1.n)) > 15 || Math.abs(val(f2.n)) > 15) return null;
      return { f1, f2, S };
    });
    const eqRow = sysTex([f1, f2]);
    return {
      steps: [st(
        "Löse mit dem Gleichsetzungsverfahren: Setze die rechten Seiten gleich und bestimme die Lösungsmenge.",
        [eqRow, tx("III (I = II): ", eqFree(`${pt(yPolyOf(f1))}=${pt(yPolyOf(f2))}`)), pairSet(S)],
        `Beide rechten Seiten ergeben y: ${$(yRhsTex(f1))} und ${$(yRhsTex(f2))}. Was setzt du gleich?`,
        `${$(`${yRhsTex(f1)} = ${yRhsTex(f2)}`)} ergibt x = ${de(S[0])}; in I: y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
        workedEquate(f1, f2, S),
      )],
    };
  }
  if (level === 2) {
    const { e1, f1, f2, S } = retry(() => {
      const S = randS(rng);
      const m1 = nz(rng, -4, 4), m2 = nz(rng, -4, 4);
      if (m1 === m2) return null;
      const f1 = yf(m1, sub(S[1], mul(I(m1), S[0]))), f2 = yf(m2, sub(S[1], mul(I(m2), S[0])));
      if (Math.abs(val(f1.n)) > 12 || Math.abs(val(f2.n)) > 12) return null;
      const e1 = scaleLin(linOfY(f1), pick(rng, [1, -1]));
      return { e1, f1, f2, S };
    });
    // Verrät der Umstellschritt die Lösung? Nur wenn rechts nur das x-Glied steht.
    const umstellenRetry = f1.n.n === 0
      ? undefined
      : `Beim Umstellen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(e1.a, "x"))} wird ${$(cv(neg(e1.a), "x"))}${e1.b.n < 0 ? ". Multipliziere danach mit (−1)." : "."}`;
    return {
      steps: [{
        ...st(
        "Löse mit dem Gleichsetzungsverfahren. Stelle I zuerst nach y um.",
        [lgsTex([
          { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
          { name: "II", l: "y", r: yRhsTex(f2) },
          { name: "I′", l: "y", r: tgxy([mo(f1.m, "x"), mo(f1.n)], [
            { term: pt([mo(neg(f1.m), "x"), mo(f1.n)]), message: "Prüfe das Vorzeichen des x-Glieds nach dem Umstellen." },
            { term: pt([mo(f1.m, "x"), mo(neg(f1.n))]), message: "Beim Multiplizieren mit (−1) ändert jedes Glied sein Vorzeichen – auch die Zahl." },
            { term: pt([mo(neg(f1.m), "x"), mo(neg(f1.n))]), message: "Links steht noch −y: Multipliziere beide Seiten mit (−1)." },
          ]), how: "I nach y" },
        ]), tx("III (I′ = II): ", eqFree(`${pt(yPolyOf(f1))}=${pt(yPolyOf(f2))}`)), pairSet(S)],
        `Was musst du mit dem x-Glied in ${$(linTex(e1))} machen, damit y allein steht?`,
        `I′: ${$(yTex(f1))}. ${$(`${yRhsTex(f1)} = ${yRhsTex(f2)}`)} ergibt x = ${de(S[0])}, y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
        workedEquate(f1, f2, S),
        ),
        ...(umstellenRetry ? { hintRetry: umstellenRetry } : {}),
      }],
    };
  }
  // Stufe 3: nach x umstellen, Lösung mit Bruch (Komma)
  const { e1, e2, S } = retry(() => {
    const b1 = nz(rng, -5, 5), b2 = nz(rng, -5, 5), s = pick(rng, [1, -1]);
    const c1 = randInt(rng, -8, 10), c2 = randInt(rng, -8, 10);
    const e1 = lin(1, b1, c1), e2 = lin(s, b2, c2);
    if (Math.abs(b1) === 1 || Math.abs(b2) === 1) return null;
    const sol = solve(e1, e2);
    if (!Array.isArray(sol)) return null;
    if (sol.some((v) => ![1, 2, 4].includes(v.d)) || sol.every(isInt) || sol.some((v) => Math.abs(val(v)) > 15)) return null;
    return { e1, e2, S: sol };
  });
  const r1: Poly = [mo(neg(e1.b), "y"), mo(e1.c)];
  const r2: Poly = e2.a.n > 0 ? [mo(neg(e2.b), "y"), mo(e2.c)] : [mo(e2.b, "y"), mo(neg(e2.c))];
  const retryTerm = neg(e1.b);
  const retrySafe = r1[1].c.n !== 0 && !(eq(retryTerm, r2[0].c) && r2[1].c.n === 0);
  const umstellenRetry = retrySafe
    ? `Beim Hinüberbringen wechselt das y-Glied sein Vorzeichen: aus ${$(cv(e1.b, "y"))} wird ${$(cv(neg(e1.b), "y"))}.`
    : undefined;
  return {
    steps: [{
      ...st(
      "Löse mit dem Gleichsetzungsverfahren; hier ist es günstig, beide Gleichungen nach x aufzulösen. Gib die Lösung als Dezimalzahlen an.",
      [lgsTex([
        { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
        { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
        { name: "I′", l: "x", r: tgxy(r1, [], false), how: "I nach x" },
        { name: "II′", l: "x", r: tgxy(r2, e2.a.n < 0 ? [{ term: pt([mo(neg(e2.b), "y"), mo(e2.c)]), message: "Links steht noch −x: Multipliziere mit (−1), dann ändert jedes Glied sein Vorzeichen." }] : [], false), how: "II nach x" },
      ]), tx("III (I′ = II′): ", eqFree(`${pt(r1)}=${pt(r2)}`)), pairSet(S, { decimal: true })],
      `Bringe in I ${$(`${qTex(e1.b)}y`)} nach rechts. Was bleibt für x stehen?`,
      `I′: ${$(`x = ${pTex(r1)}`)}, II′: ${$(`x = ${pTex(r2)}`)}. Gleichsetzen: ${$(`${pTex(r1)} = ${pTex(r2)}`)} ergibt y = ${de(S[1])}, dann x = ${de(S[0])}. L = {${$(pairTex(S[0], S[1], "dec"))}}`,
    workedEquateX(e1, e2, r1, r2, S),
    ),
      ...(umstellenRetry ? { hintRetry: umstellenRetry } : {}),
    }],
  };
}

/** Lösungsweg Gleichsetzen, wenn beide Gleichungen nach x aufgelöst werden (e1: 1·x + b1·y = c1) */
function workedEquateX(e1: Lin, e2: Lin, r1: Poly, r2: Poly, S: [Q, Q]): WorkedLine[] {
  const absY = (e: Lin) => pTex([mo(abs(e.b), "y")]);
  const lines: WorkedLine[] = [
    { title: "I nach x umstellen", text: "Vor x steht 1 – so muss ich nicht teilen. Ich bringe nur das y-Glied auf die andere Seite.", math: chainTex([{ l: lhsTex(e1), r: qTex(e1.c), cmd: [e1.b.n > 0 ? "-" : "+", absY(e1)] }, { l: "x", r: pTex(r1) }]).tex },
  ];
  if (e2.a.n > 0) lines.push({ title: "II nach x umstellen", text: "Auch hier steht vor x eine 1. Ich bringe das y-Glied auf die andere Seite.", math: chainTex([{ l: lhsTex(e2), r: qTex(e2.c), cmd: [e2.b.n > 0 ? "-" : "+", absY(e2)] }, { l: "x", r: pTex(r2) }]).tex });
  else lines.push({ title: "II nach x umstellen", text: "Links steht −x. Erst das y-Glied auf die andere Seite, dann mit (−1) multiplizieren: Dabei ändert jedes Glied sein Vorzeichen.", math: chainTex([{ l: lhsTex(e2), r: qTex(e2.c), cmd: [e2.b.n > 0 ? "-" : "+", absY(e2)] }, { l: "-x", r: pTex([mo(neg(e2.b), "y"), mo(e2.c)]), cmd: ["\\cdot", "(-1)"] }, { l: "x", r: pTex(r2) }]).tex });
  const cy = sub(r1[0].c, r2[0].c), cn = sub(r2[1].c, r1[1].c);
  lines.push(
    { title: "Gleichsetzen", text: "Beide Gleichungen sagen jetzt, was x ist. Also sind die rechten Seiten gleich.", math: `${pTex(r1)} = ${pTex(r2)}` },
    { title: "Nach y auflösen", text: "y-Glieder auf eine Seite, Zahlen auf die andere, dann durch die Zahl vor y teilen.", math: chainTex([{ l: pTex([mo(cy, "y")]), r: qTex(cn), cmd: [":", parTex(cy)] }, { l: "y", r: qTex(S[1]) }]).tex },
    { title: "x berechnen", text: "Ich setze y in I′ ein.", math: `x = ${yEvalTex({ m: neg(e1.b), n: e1.c }, S[1])} = ${qTex(S[0])}` },
    { title: "Lösungsmenge", text: "Als Dezimalzahlen:", math: `L = \\{${pairTex(S[0], S[1], "dec")}\\}` },
  );
  return lines;
}

/** Lösungsweg Gleichsetzen für zwei y-Formen */
function workedEquate(f1: YForm, f2: YForm, S: [Q, Q]): WorkedLine[] {
  const dm = sub(f1.m, f2.m), dn = sub(f2.n, f1.n);
  return [
    { title: "Gleichsetzen", text: "Beide Gleichungen sagen, was y ist. Also sind die rechten Seiten gleich.", math: `${yRhsTex(f1)} = ${yRhsTex(f2)}` },
    { title: "Nach x auflösen", text: "x-Glieder auf eine Seite, Zahlen auf die andere, dann teilen.", math: val(dm) === 1 ? chainTex([{ l: "x", r: qTex(S[0]) }]).tex : chainTex([{ l: pTex([mo(dm, "x")]), r: qTex(dn), cmd: [":", parTex(dm)] }, { l: "x", r: qTex(S[0]) }]).tex },
    { title: "y berechnen", text: "x in I einsetzen.", math: `y = ${qTex(S[1])}` },
    { title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
  ];
}

// lgs-einsetzen ---------------------------------------------------------------------------

function einsetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { f, e2, S } = retry(() => {
      const S = randS(rng);
      const mm = nz(rng, -4, 4);
      const f = yf(mm, sub(S[1], mul(I(mm), S[0])));
      if (f.n.n === 0 || Math.abs(val(f.n)) > 12) return null;
      const e2 = linThrough(rng, S, 5);
      if (eq(e2.b, I(1)) || Math.abs(val(e2.c)) > 40) return null;
      if (parallel(linOfY(f), e2)) return null;
      return { f, e2, S };
    });
    const sub3: Poly = [mo(e2.a, "x"), mo(mul(e2.b, f.m), "x"), mo(mul(e2.b, f.n))];
    const noBracket: Poly = [mo(e2.a, "x"), mo(mul(e2.b, f.m), "x"), mo(f.n)];
    return {
      steps: [st2(
        "Löse mit dem Einsetzungsverfahren: Setze den Term für y aus I in II ein und bestimme die Lösungsmenge.",
        [lgsTex([
          { name: "I", l: "y", r: yRhsTex(f) },
          { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
          { name: "III", l: tgxy(sub3, [{ term: pt(noBracket), message: `Setze den Term für y in Klammern ein: ${de(e2.b)} · (…) – die Zahl vor y gilt für jedes Glied.` }, { term: pt([mo(mul(e2.b, f.m), "x"), mo(mul(e2.b, f.n))]), message: "Das x-Glied aus II fehlt noch – nur y wird ersetzt." }]), r: qTex(e2.c), how: "I in II" },
        ]), pairSet(S)],
        `In II steht ${$(`${e2.b.n < 0 ? "-" : ""}${abs(e2.b).n === 1 ? "" : qTex(abs(e2.b))}y`)}. Was wird daraus, wenn du für y ${$(yRhsTex(f))} einsetzt?`,
        `Multipliziere die Klammer aus: ${$(pTex(sub3))}. Fasse danach die x-Glieder zusammen.`,
        `${$(`${pTex([mo(e2.a, "x")])} ${e2.b.n < 0 ? "-" : "+"} ${abs(e2.b).n === 1 ? "" : qTex(abs(e2.b))}(${yRhsTex(f)}) = ${qTex(e2.c)}`)} ergibt x = ${de(S[0])}; in I: y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
        workedSubst(e2, f, S, "I"),
      )],
    };
  }
  if (level === 2) {
    const { e1, e2, S, f } = retry(() => {
      const S = randS(rng);
      const a = nz(rng, -4, 4), s = pick(rng, [1, -1]);
      const e1 = { a: I(a), b: I(s), c: add(mul(I(a), S[0]), mul(I(s), S[1])) };
      const e2 = linThrough(rng, S, 5);
      if (Math.abs(val(e2.b)) === 1 || Math.abs(val(e2.c)) > 40 || parallel(e1, e2)) return null;
      return { e1, e2, S, f: yOfLin(e1) };
    });
    const sub3: Poly = [mo(e2.a, "x"), mo(mul(e2.b, f.m), "x"), mo(mul(e2.b, f.n))];
    return {
      steps: [st(
        "Löse mit dem Einsetzungsverfahren. Stelle I zuerst nach y um.",
        [lgsTex([
          { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
          { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
          { name: "I′", l: "y", r: tgxy(yPolyOf(f), yFlipMistakes(f)), how: "I nach y" },
          { name: "III", l: tgxy(sub3), r: qTex(e2.c), how: "I′ in II" },
        ]), pairSet(S)],
        `Welches Glied in ${$(linTex(e1))} muss auf die andere Seite, damit y allein steht?`,
        `I′: ${$(yTex(f))}. In II: ${$(`${pTex([mo(e2.a, "x")])} ${e2.b.n < 0 ? "-" : "+"} ${abs(e2.b).n === 1 ? "" : qTex(abs(e2.b))}(${yRhsTex(f)}) = ${qTex(e2.c)}`)} ergibt x = ${de(S[0])}, y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
        workedSubst(e2, f, S, "I′"),
      )],
    };
  }
  // Stufe 3: ky als Ganzes einsetzen
  const { k, f, e2, S } = retry(() => {
    const S = randS(rng);
    const k = randInt(rng, 2, 5);
    const mm = nz(rng, -4, 5);
    const n = sub(mul(I(k), S[1]), mul(I(mm), S[0]));
    if (n.n === 0 || Math.abs(val(n)) > 15) return null;
    const a2 = nz(rng, -5, 6);
    const s = pick(rng, [1, -1]);
    const e2 = { a: I(a2), b: I(s * k), c: add(mul(I(a2), S[0]), mul(I(s * k), S[1])) };
    if (a2 + s * mm === 0) return null;
    return { k, f: { m: I(mm), n }, e2, S };
  });
  const s = e2.b.n > 0 ? 1 : -1;
  const sub3: Poly = [mo(e2.a, "x"), mo(mul(I(s), f.m), "x"), mo(mul(I(s), f.n))];
  const noBracket: Poly = [mo(e2.a, "x"), mo(mul(I(s), f.m), "x"), mo(f.n)];
  return {
    steps: [st2(
      `Löse mit dem Einsetzungsverfahren. Setze den Term für ${k}y aus I als Ganzes in II ein.`,
      [lgsTex([
        { name: "I", l: `${k}y`, r: yRhsTex(f) },
        { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
        { name: "III", l: tgxy(sub3, s < 0 ? [{ term: pt(noBracket), message: "Vor der Klammer steht ein Minus: Jedes Glied in der Klammer ändert sein Vorzeichen." }] : []), r: qTex(e2.c), how: `${k}y aus I in II` },
      ]), pairSet(S)],
      `In I steht ${$(`${k}y = ${yRhsTex(f)}`)}. Was setzt du für ${$(`${s < 0 ? "-" : ""}${k}y`)} in II ein, und warum brauchst du eine Klammer?`,
      `In II steht ${s < 0 ? "-" : ""}${k}y. Setze für ${k}y den ganzen Term in Klammern ein: ${$(`${s < 0 ? "-" : "+"}(${yRhsTex(f)})`)}.`,
      `${$(`${pTex([mo(e2.a, "x")])} ${s < 0 ? "-" : "+"} (${yRhsTex(f)}) = ${qTex(e2.c)}`)} ergibt x = ${de(S[0])}; in I: ${k}y = ${de(add(mul(f.m, S[0]), f.n))}, y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
      (() => {
        const coefX = add(e2.a, mul(I(s), f.m)), rest = sub(e2.c, mul(I(s), f.n));
        const ky = add(mul(f.m, S[0]), f.n);
        const rows: { l: string; r: string; cmd?: [string, string] }[] = [{ l: pTex([mo(coefX, "x"), mo(mul(I(s), f.n))]), r: qTex(e2.c) }];
        if (f.n.n !== 0) {
          rows[0].cmd = [mul(I(s), f.n).n > 0 ? "-" : "+", qTex(abs(f.n))];
          rows.push({ l: pTex([mo(coefX, "x")]), r: qTex(rest) });
        }
        if (val(coefX) !== 1) { rows[rows.length - 1].cmd = [":", parTex(coefX)]; rows.push({ l: "x", r: qTex(S[0]) }); } else rows[rows.length - 1].l = "x";
        return [
          { title: `${k}y in II ersetzen`, text: `In II steht ${$(`${s < 0 ? "-" : ""}${k}y`)}. In I steht, was ${$(`${k}y`)} gleich ist. Diesen ganzen Term setze ich ein – in Klammern${s < 0 ? ", weil davor ein Minus steht" : ""}.`, math: `${pTex([mo(e2.a, "x")])} ${s < 0 ? "-" : "+"} \\left(${yRhsTex(f)}\\right) = ${qTex(e2.c)}` },
          { title: "Klammer auflösen", text: s < 0 ? "Vor der Klammer steht ein Minus: Jedes Glied in der Klammer ändert sein Vorzeichen." : "Vor der Klammer steht ein Plus: Die Glieder bleiben, wie sie sind.", math: `${pTex(sub3)} = ${qTex(e2.c)}` },
          { title: "Zusammenfassen und nach x auflösen", text: "Die x-Glieder fasse ich zusammen, die Zahl bringe ich auf die andere Seite, dann teile ich.", math: chainTex(rows).tex },
          { title: `${k}y berechnen`, text: `Ich setze ${$(`x = ${qTex(S[0])}`)} in I ein.`, math: `${k}y = ${yEvalTex(f, S[0])} = ${qTex(ky)}` },
          { title: "y berechnen", text: `Ich teile durch ${$(String(k))}.`, math: chainTex([{ l: `${k}y`, r: qTex(ky), cmd: [":", String(k)] }, { l: "y", r: qTex(S[1]) }]).tex },
          { title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
        ] as WorkedLine[];
      })(),
    )],
  };
}

const yPolyOf = (f: YForm): Poly => [mo(f.m, "x"), mo(f.n)];

/** typische Vorzeichenfehler beim Umstellen nach y (nur ein Glied bzw. keins umgedreht) */
function yFlipMistakes(f: YForm): { term: string; message: string }[] {
  const out = [
    { term: pt([mo(neg(f.m), "x"), mo(f.n)]), message: "Prüfe das Vorzeichen des x-Glieds – mach die Probe mit einem Zahlenpaar." },
    { term: pt([mo(f.m, "x"), mo(neg(f.n))]), message: "Prüfe das Vorzeichen der Zahl – beim Umstellen muss jedes Glied stimmen." },
    { term: pt([mo(neg(f.m), "x"), mo(neg(f.n))]), message: "Beide Vorzeichen sind vertauscht: Stand links noch −y? Dann multipliziere mit (−1)." },
  ];
  return out.filter((_, i) => (i === 1 ? f.n.n !== 0 : i === 0 ? f.m.n !== 0 : f.n.n !== 0 && f.m.n !== 0));
}

/** m · x + n mit eingesetztem x als TeX: „2 \cdot (−3) + 1“ */
function yEvalTex(f: YForm, x: Q): string {
  const am = abs(f.m);
  const one = am.n === 1 && am.d === 1;
  const mx = f.m.n === 0 ? "" : `${f.m.n < 0 ? "-" : ""}${one ? parTex(x) : `${qTex(am)} \\cdot ${parTex(x)}`}`;
  if (f.n.n === 0) return mx || "0";
  return mx ? `${mx} ${f.n.n < 0 ? "-" : "+"} ${qTex(abs(f.n))}` : qTex(f.n);
}

function workedSubst(e2: Lin, f: YForm, S: [Q, Q], from: string): WorkedLine[] {
  const coefX = add(e2.a, mul(e2.b, f.m)), rest = sub(e2.c, mul(e2.b, f.n));
  return [
    { title: "Einsetzen", text: `Für y setze ich den Term aus ${from} ein – in Klammern.`, math: `${pTex([mo(e2.a, "x")])} ${e2.b.n < 0 ? "-" : "+"} ${abs(e2.b).n === 1 ? "" : qTex(abs(e2.b))}\\left(${yRhsTex(f)}\\right) = ${qTex(e2.c)}` },
    { title: "Nach x auflösen", text: "Klammer auflösen, zusammenfassen, Zahlen nach rechts, teilen.", math: chainTex([{ l: pTex([mo(coefX, "x")]), r: qTex(rest) }, { l: "x", r: qTex(S[0]) }]).tex },
    { title: "y berechnen", text: `x in ${from} einsetzen.`, math: `y = ${yEvalTex(f, S[0])} = ${qTex(S[1])}` },
    { title: "Lösungsmenge", text: "Die Lösung als Zahlenpaar.", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
  ];
}

// lgs-umstellen-waehlen ---------------------------------------------------------------------

function umstellenWaehlen(level: Level, rng: Rng): Draft {
  const { M, S, pos } = retry(() => {
    const S = randS(rng, -4, 6);
    const M = [[0, 0], [0, 0]].map(() => [0, 0].map(() => pick(rng, [2, 3, 4, 5, -2, -3, -4, 6])));
    let pos: [number, number];
    if (level === 1 || level === 2) {
      pos = [randInt(rng, 0, 1), randInt(rng, 0, 1)];
      M[pos[0]][pos[1]] = level === 1 ? 1 : -1;
    } else {
      pos = [randInt(rng, 0, 1), randInt(rng, 0, 1)];
      const k = pick(rng, [2, 3]);
      M[pos[0]][pos[1]] = k * pick(rng, [1, -1]);
      M[pos[0]][1 - pos[1]] = k * pick(rng, [1, 2, 3, -1, -2]);
    }
    const cs = M.map((row) => row[0] * val(S[0]) + row[1] * val(S[1]));
    if (M[0][0] * M[1][1] - M[0][1] * M[1][0] === 0) return null;
    // Eindeutigkeit: nur an pos ohne Brüche auflösbar
    const clean = (r: number, c: number) => Math.abs(M[r][c]) === 1 || (M[r][1 - c] % M[r][c] === 0 && cs[r] % M[r][c] === 0);
    const cleanList = [[0, 0], [0, 1], [1, 0], [1, 1]].filter(([r, c]) => clean(r, c));
    if (cleanList.length !== 1 || cleanList[0][0] !== pos[0] || cleanList[0][1] !== pos[1]) return null;
    if (level === 3 && M.flat().some((v) => Math.abs(v) === 1)) return null;
    if (level === 2 && M.flat().some((v) => v === 1)) return null;
    if (Math.abs(cs[0]) > 40 || Math.abs(cs[1]) > 40) return null;
    return { M, S, pos, cs };
  });
  const cs = M.map((row) => row[0] * val(S[0]) + row[1] * val(S[1]));
  const e = [lin(M[0][0], M[0][1], cs[0]), lin(M[1][0], M[1][1], cs[1])];
  const opts = ["I nach x", "I nach y", "II nach x", "II nach y"];
  const idx = pos[0] * 2 + pos[1];
  const msgs: Record<number, string> = {};
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([r, c], i) => {
    if (i !== idx) msgs[i] = `Vor ${c === 0 ? "x" : "y"} steht in ${r === 0 ? "I" : "II"} die ${de(M[r][c])} – beim Teilen entstehen Brüche oder Kommazahlen.`;
  });
  const [r, cIdx] = pos;
  const v = cIdx === 0 ? "x" : "y", w = cIdx === 0 ? "y" : "x";
  const k = I(M[r][cIdx]), other = I(M[r][1 - cIdx]), c = I(cs[r]);
  const ans: Poly = [mo(div(neg(other), k), w), mo(div(c, k))];
  const mistakes = [{ term: pt([mo(div(other, k), w), mo(div(c, k))]), message: `Beim Hinüberbringen wechselt das ${w}-Glied sein Vorzeichen.` }];
  if (k.n === -1) mistakes.push({ term: pt([mo(neg(other), w), mo(c)]), message: `Links steht noch −${v}: Multipliziere mit (−1).` });
  if (Math.abs(val(k)) !== 1) {
    mistakes.push({ term: pt([mo(neg(other), w), mo(c)]), message: `Teile noch jedes Glied durch ${de(k)}.` });
    mistakes.push({ term: pt([mo(div(neg(other), k), w), mo(c)]), message: `Teile jedes Glied durch ${de(k)} – auch die Zahl.` });
    mistakes.push({ term: pt([mo(neg(other), w), mo(div(c, k))]), message: `Teile jedes Glied durch ${de(k)} – auch das ${w}-Glied.` });
  }
  const gap = tgxy(ans, mistakes);
  return {
    steps: [
      st("Welche Gleichung lässt sich nach welcher Variablen am einfachsten auflösen?", [sysTex(e), choiceFixed(opts, idx, msgs)],
        level === 3
          ? `Prüfe I (${de(M[0][0])}, ${de(M[0][1])}, ${de(cs[0])}) und II (${de(M[1][0])}, ${de(M[1][1])}, ${de(cs[1])}). In welcher Gleichung teilt eine Zahl alle drei ohne Rest?`
          : `Vor x und y stehen in I ${de(M[0][0])} und ${de(M[0][1])}, in II ${de(M[1][0])} und ${de(M[1][1])}. Wo steht eine 1 oder −1?`,
        `In ${r === 0 ? "I" : "II"} steht vor ${v} die ${de(k)}${Math.abs(val(k)) === 1 ? "" : `, und alle anderen Zahlen dieser Gleichung sind durch ${de(abs(k))} teilbar`} – so entstehen keine Brüche.`,
        [
          { title: "Was ich suche", text: level === 3 ? "Ich möchte eine Variable allein stellen, ohne dass dabei Brüche entstehen. Das klappt, wenn alle anderen Zahlen der Gleichung durch die Zahl vor dieser Variablen teilbar sind." : "Ich möchte eine Variable allein stellen, ohne dass dabei Brüche entstehen. Das klappt am einfachsten, wenn vor der Variablen 1 oder −1 steht – dann muss ich nicht teilen." },
          { title: "Die vier Möglichkeiten prüfen", text: "Ich schaue bei jeder Möglichkeit auf die Zahl vor der Variablen, die allein stehen soll.", show: [{ t: "table", head: [["Umstellen"], ["Zahl davor"], ["Rest teilbar?"]], rows: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([rr, cc], i) => [[opts[i]], [de(M[rr][cc])], [Math.abs(M[rr][cc]) === 1 ? "es muss nicht geteilt werden" : (M[rr][1 - cc] % M[rr][cc] === 0 && cs[rr] % M[rr][cc] === 0) ? `ja, alles durch ${de(M[rr][cc])} teilbar` : "nein, es entstehen Brüche"]]) }] },
          { title: "Entscheidung", text: `Nur bei ${opts[idx]} steht ${Math.abs(val(k)) === 1 ? `die ${de(k)} vor der Variablen` : `die ${de(k)} vor ${v}, und alle anderen Zahlen sind durch ${de(abs(k))} teilbar`}. Alle anderen Möglichkeiten führen zu Brüchen oder Kommazahlen.` },
        ]),
      st2(`Löse ${r === 0 ? "I" : "II"} nach ${v} auf.`, [sysTex(e), m`${v} = ${gap}`],
        `Bringe in ${$(lhsTex(e[r]))} das ${w}-Glied nach rechts.${Math.abs(val(k)) === 1 ? " Welches Vorzeichen bekommt es dort?" : " Durch welche Zahl teilst du dann beide Seiten?"}`,
        `Beim Hinüberbringen wechselt das ${w}-Glied sein Vorzeichen: aus ${$(`${qTex(other)}${w}`)} wird ${$(`${qTex(neg(other))}${w}`)}${Math.abs(val(k)) === 1 ? "." : `. Teile danach durch ${de(k)}.`}`,
        $(`${v} = ${pTex(ans)}`),
        [workedIsolate(e[r], v as "x" | "y", `${r === 0 ? "I" : "II"} nach ${v} auflösen`), { title: "Ergebnis", text: `Damit ist ${$(`${v} = ${pTex(ans)}`)}.` }]),
    ],
  };
}

// lgs-verfahren-waehlen -------------------------------------------------------------------

const V_G = "Gleichsetzen – beide Gleichungen sind nach y aufgelöst.";
const V_E = "Einsetzen – eine Gleichung ist nach einer Variablen aufgelöst.";
const V_A = "Addieren – bei einer Variablen stehen Gegenzahlen.";

function verfahrenWaehlen(level: Level, rng: Rng): Draft {
  // Schwerpunkt je Stufe, aber nicht immer dieselbe richtige Antwort
  const type = level === 1 ? (rng() < 0.7 ? "G" : "E") : level === 2 ? (rng() < 0.7 ? "E" : "G") : pick(rng, ["G", "E", "A"] as const);
  const S = randS(rng, -4, 6);
  let show: Content;
  let rows: (Lin | YForm)[];
  const make = (): { rows: (Lin | YForm)[]; show: Content } | null => {
    if (type === "G") {
      const m1 = nz(rng, -4, 4), m2 = nz(rng, -4, 4);
      if (m1 === m2) return null;
      const f1 = yf(m1, sub(S[1], mul(I(m1), S[0]))), f2 = yf(m2, sub(S[1], mul(I(m2), S[0])));
      return { rows: [f1, f2], show: sysTex([f1, f2]) };
    }
    if (type === "E") {
      const mm = nz(rng, -4, 4);
      const f = yf(mm, sub(S[1], mul(I(mm), S[0])));
      const e2 = linThrough(rng, S, 5);
      if (Math.abs(val(e2.b)) === 1 || Math.abs(val(e2.a)) === 1 || parallel(linOfY(f), e2)) return null;
      const xForm = coin(rng, 0.3);
      if (xForm) {
        // x = my + n
        const f2 = { m: I(mm), n: sub(S[0], mul(I(mm), S[1])) };
        return { rows: [e2, f2], show: lgsTex([{ name: "I", l: lhsTex(e2), r: qTex(e2.c) }, { name: "II", l: "x", r: pTex([mo(f2.m, "y"), mo(f2.n)]) }]) };
      }
      return { rows: [f, e2], show: sysTex([f, e2]) };
    }
    const a1 = nz(rng, -5, 5), a2 = nz(rng, -5, 5), b = randInt(rng, 2, 5);
    if (a1 + a2 === 0 || Math.abs(a1) === 1 || Math.abs(a2) === 1) return null;
    const onX = coin(rng);
    const e1 = onX ? lin(b, a1, b * val(S[0]) + a1 * val(S[1])) : lin(a1, b, a1 * val(S[0]) + b * val(S[1]));
    const e2 = onX ? lin(-b, a2, -b * val(S[0]) + a2 * val(S[1])) : lin(a2, -b, a2 * val(S[0]) - b * val(S[1]));
    return { rows: [e1, e2], show: sysTex([e1, e2]) };
  };
  ({ rows, show } = retry(make));
  const onXA = type === "A" && eq(add((rows[0] as Lin).a, (rows[1] as Lin).a), Q(0));
  const right = type === "G" ? V_G : type === "E" ? V_E : V_A;
  const options = [V_G, V_E, V_A];
  const gegen = type === "G" && "m" in rows[0] && "m" in rows[1] && eq(rows[0].m, neg(rows[1].m));
  const msg: Record<string, string> = {
    [V_G]: "Gleichsetzen geht direkt nur, wenn beide Gleichungen nach derselben Variablen aufgelöst sind.",
    [V_E]: type === "G" ? "Das ginge auch – aber wenn beide Gleichungen nach y aufgelöst sind, ist Gleichsetzen am kürzesten." : "Hier ist keine Gleichung nach einer Variablen aufgelöst.",
    [V_A]: gegen ? "Addieren würde hier auch eine Variable entfernen – da beide Gleichungen aber schon nach y aufgelöst sind, ist Gleichsetzen der direkteste Weg." : "Schau auf die Koeffizienten: Stehen irgendwo Gegenzahlen wie 3 und −3?",
  };
  const choiceNode = choiceM(rng, right, options.filter((o) => o !== right).map((o) => ({ text: o, message: msg[o] })));
  const solveRetry = type === "G"
    ? `Setze die rechten Seiten gleich: ${$(`${yRhsTex(rows[0] as YForm)} = ${yRhsTex(rows[1] as YForm)}`)}. Bringe danach die x-Glieder auf eine Seite.`
    : type === "E"
      ? (() => {
          const linRow = rows.find((r) => "a" in r) as Lin;
          const form = rows.find((r) => "m" in r) as YForm;
          const xForm = !("m" in rows[0]);
          const coef = xForm ? linRow.a : linRow.b;
          // x = m·y + n: der Term über y, nicht über x (sonst bliebe x stehen)
          const rhs = xForm ? pTex([mo(form.m, "y"), mo(form.n)]) : yRhsTex(form);
          return `Setze für ${xForm ? "x" : "y"} den Term ${$(rhs)} in Klammern ein: ${$(`${qTex(coef)} \\cdot (${rhs})`)}.`;
        })()
      : `Addiere die beiden Gleichungen: Die ${onXA ? "x" : "y"}-Glieder ${$(qTex((rows[0] as Lin)[onXA ? "a" : "b"]))} und ${$(qTex((rows[1] as Lin)[onXA ? "a" : "b"]))} heben sich auf.`;
  return {
    steps: [
      st("Welches Verfahren ist hier am günstigsten?", [show, choiceNode],
        type === "G"
          ? `In I und II steht links nur ${$("y")}, rechts ${$(yRhsTex(rows[0] as YForm))} und ${$(yRhsTex(rows[1] as YForm))}. Was bietet sich an?`
          : type === "E"
            ? `In ${$(lhsTex(rows.find((r) => "a" in r) as Lin))} = ${$(qTex((rows.find((r) => "a" in r) as Lin).c))} stehen zwei Variablen. Steht in der anderen Gleichung schon x oder y allein?`
            : `Sind die Zahlen vor ${onXA ? "x" : "y"} in I (${de(onXA ? (rows[0] as Lin).a : (rows[0] as Lin).b)}) und II (${de(onXA ? (rows[1] as Lin).a : (rows[1] as Lin).b)}) Gegenzahlen? Ist eine Gleichung nach x oder y aufgelöst?`,
        type === "G" ? "Beide Gleichungen beginnen mit y = … – Gleichsetzen." : type === "E" ? "Eine Gleichung ist nach einer Variablen aufgelöst – Einsetzen." : "Bei einer Variablen stehen Gegenzahlen – beim Addieren fällt sie weg.",
        type === "G"
          ? [
              { title: "Gleichungen ansehen", text: `Beide Gleichungen sind schon nach ${$("y")} aufgelöst: Links steht nur ${$("y")}.`, math: (show as { tex?: string }).tex ?? "" },
              { title: "Verfahren wählen", text: "Beide rechten Seiten sind gleich y, also gleich groß. Ich kann sie direkt **gleichsetzen** – das ist am kürzesten." },
              { title: "Warum nicht die anderen?", text: "Einsetzen oder Addieren ginge auch, ist hier aber umständlicher: Beim Gleichsetzen entsteht sofort eine Gleichung nur mit x." },
            ]
          : type === "E"
            ? [
                { title: "Gleichungen ansehen", text: `Eine Gleichung ist schon nach einer Variablen aufgelöst (links steht nur ${$("y")} bzw. ${$("x")}). Die andere hat beide Variablen.`, math: (show as { tex?: string }).tex ?? "" },
                { title: "Verfahren wählen", text: "Den Term der aufgelösten Gleichung kann ich in die andere **einsetzen**. Dann bleibt eine Gleichung mit nur einer Variablen." },
                { title: "Warum nicht die anderen?", text: "Gleichsetzen geht nur, wenn beide Gleichungen nach derselben Variablen aufgelöst sind. Beim Addieren fällt keine Variable weg: Es stehen keine Gegenzahlen untereinander." },
              ]
            : [
                { title: "Gleichungen ansehen", text: "Beide Gleichungen haben die Form ax + by = c, keine ist nach einer Variablen aufgelöst. Ich schaue auf die Zahlen vor x und vor y.", math: (show as { tex?: string }).tex ?? "" },
                { title: "Gegenzahlen finden", text: `Bei ${$(onXA ? "x" : "y")} stehen Gegenzahlen untereinander: ${$(`${qTex((rows[0] as Lin)[onXA ? "a" : "b"])} \\text{ und } ${qTex((rows[1] as Lin)[onXA ? "a" : "b"])}`)}. Beim **Addieren** beider Gleichungen fällt diese Variable weg.` },
                { title: "Warum nicht die anderen?", text: "Gleichsetzen und Einsetzen brauchen eine Gleichung, die schon nach einer Variablen aufgelöst ist. Hier müsste ich erst umstellen." },
              ]),
      st2("Löse das Gleichungssystem und gib die Lösungsmenge an.", [show, pairSet(S)],
        type === "G"
          ? `Setze deine Lösung in ${$(yRhsTex(rows[0] as YForm))} und ${$(yRhsTex(rows[1] as YForm))} ein. Kommt beide Male dasselbe heraus?`
          : `Setze deine Lösung in ${$(lhsTex(rows.find((r) => "a" in r) as Lin))} = ${$(qTex((rows.find((r) => "a" in r) as Lin).c))} ein. Stimmt sie auch in der anderen?`,
        solveRetry,
        `L = {${$(pairTex(S[0], S[1]))}}; Probe: ${rows.map((r, i) => `${i === 0 ? "I" : "II"}: ${probeTex(r, S)}`).join(", ")}`,
        (() => {
          const r0 = rows[0], r1 = rows[1];
          if (type === "G") return workedEquate(r0 as YForm, r1 as YForm, S);
          if (type === "E") {
            if ("m" in r0) return workedSubst(r1 as Lin, r0, S, "I");
            return workedSubstX(r0 as Lin, { m: (r1 as unknown as { m: Q }).m, n: (r1 as unknown as { n: Q }).n }, S, "II");
          }
          return workedAddition(r0 as Lin, r1 as Lin, Q(1), Q(1), onXA ? "x" : "y", S);
        })()),
    ],
  };
}

// lgs-probe --------------------------------------------------------------------------------

/** Zweiter Tipp zur Probe: erster Termwert mit Ergebnis, ohne die gesamte linke Seite zu verraten. */
function probeRetry(e: Lin, R: [Q, Q]): string | undefined {
  // Fällt das y-Glied weg, wäre der x-Term schon die gesuchte linke Seite.
  if (mul(e.b, R[1]).n === 0) return undefined;
  const a = abs(e.a);
  if (a.n === 1 && a.d === 1) return undefined;
  return `Beginne mit ${$(`${qTex(e.a)} \\cdot ${parTex(R[0])} = ${qTex(mul(e.a, R[0]))}`)}. Danach rechnest du das y-Glied aus.`;
}

function probe(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level < 3) {
    const { e1, e2, S, R } = retry(() => {
      const S = randS(rng);
      const e1 = linThrough(rng, S, 5), e2 = linThrough(rng, S, 5);
      if (parallel(e1, e2) || Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 40 || (e1.c.n === 0 && e2.c.n === 0)) return null;
      const wrong = rng() < (level === 2 ? 0.75 : 0.25);
      const R: [Q, Q] = wrong ? (coin(rng) ? [S[0], add(S[1], I(nz(rng, -2, 2)))] : [add(S[0], I(nz(rng, -2, 2))), S[1]]) : S;
      return { e1, e2, S, R };
    });
    const v1 = lhsOf(e1, R[0], R[1]), v2 = lhsOf(e2, R[0], R[1]);
    const ok = holds(e1, R[0], R[1]) && holds(e2, R[0], R[1]);
    const pairS = $(pairTex(R[0], R[1]));
    return {
      intro: [tx(`${name} hat das Gleichungssystem gelöst und ${pairS} herausbekommen.`)],
      steps: [
        // Probe je Gleichung als Termwert-Kette (Einsetzen mit Klammern, dann rechnen), danach der Vergleich
        ...[[e1, "I", 0], [e2, "II", 1]].map(([e, label, i]) => {
          const retry = probeRetry(e as Lin, R);
          return {
            ...probeChain(e as Lin, label as string, i as number, [e1, e2], R, "Mache die Probe in", `Gleichung ${label}`),
            ...(retry ? { hintRetry: retry } : {}),
          };
        }),
        st("Vergleiche mit den rechten Seiten und entscheide.", [
          sysTex([e1, e2]),
          tx(pairS, " ist ", selM(["eine Lösung", "keine Lösung"], ok ? 0 : 1, { 0: "Vergleiche jede Probe mit der rechten Seite ihrer Gleichung. Beide müssen stimmen." }), " des Systems."),
        ], `Vergleiche das Ergebnis aus I mit ${de(e1.c)} und das aus II mit ${de(e2.c)}.`,
        `I: ${$(`${substTex(e1, R[0], R[1])} = ${qTex(v1)}`)} ${eq(v1, e1.c) ? "✓" : `≠ ${de(e1.c)}`}; II: ${$(`${substTex(e2, R[0], R[1])} = ${qTex(v2)}`)} ${eq(v2, e2.c) ? "✓" : `≠ ${de(e2.c)}`}.`,
        [
          ok
            ? { title: "Ergebnis", text: `Beide Proben stimmen. Das Paar erfüllt beide Gleichungen – es ist eine **Lösung** des Systems.` }
            : { title: "Ergebnis", text: `${holds(e1, R[0], R[1]) || holds(e2, R[0], R[1]) ? `Nur eine der beiden Proben stimmt.` : "Keine der Proben stimmt."} Ein Paar muss **beide** Gleichungen erfüllen. Es ist **keine Lösung** des Systems.` },
        ]),
        st(ok ? "Notiere die Lösungsmenge." : "Die Probe ging schief. Löse das System selbst und notiere die Lösungsmenge.", [sysTex([e1, e2]), pairSet(S)],
          ok ? `Trage das Paar ${$(pairTex(S[0], S[1]))} in geschweiften Klammern als L ein.` : `Löse das System mit einem Verfahren deiner Wahl. Prüfe dein Paar danach in ${$(lhsTex(e2))} = ${$(qTex(e2.c))}.`,
          `L = {${$(pairTex(S[0], S[1]))}}`,
          ok
            ? [
                { title: "Lösungsmenge notieren", text: `Das Paar ${pairS} hat beide Proben bestanden. Eine Lösung schreibe ich als Zahlenpaar in Mengenklammern.`, math: `L = \\{${pairTex(S[0], S[1])}\\}` },
              ]
            : [
                ...workedSolveAuto(e1, e2, S),
              ]),
      ],
    };
  }
  // Stufe 3: Probe nur in der umgeformten Gleichung – meist falsch umgestellt, etwa jedes dritte Mal richtig
  const correct = rng() < 0.34;
  const { e1, f1, shownF, e2, S, R } = retry(() => {
    const S = randS(rng, -4, 5);
    const a = nz(rng, -4, 4);
    const e1 = lin(a, 1, a * val(S[0]) + val(S[1]));
    const f1 = yOfLin(e1);
    if (correct) {
      const e2 = linThrough(rng, S, 5);
      if (parallel(e1, e2) || Math.abs(val(e2.c)) > 40) return null;
      return { e1, f1, shownF: f1, e2, S, R: S };
    }
    const shownF = { m: neg(f1.m), n: f1.n }; // Vorzeichenfehler beim Umstellen
    const xr = randInt(rng, -4, 5);
    const R: [Q, Q] = [I(xr), add(mul(shownF.m, I(xr)), shownF.n)];
    if (eq(R[0], S[0]) || Math.abs(val(R[1])) > 15) return null;
    // II durch S und R
    const dx = val(R[0]) - val(S[0]), dy = val(R[1]) - val(S[1]);
    const g = gcdN(Math.abs(dx), Math.abs(dy)) || 1;
    const a2 = dy / g, b2 = -dx / g;
    const e2 = lin(a2, b2, a2 * val(S[0]) + b2 * val(S[1]));
    if (a2 === 0 || b2 === 0 || Math.abs(a2) > 8 || Math.abs(b2) > 8 || parallel(e1, e2)) return null;
    return { e1, f1, shownF, e2, S, R };
  });
  const v1 = lhsOf(e1, R[0], R[1]);
  const pairS = $(pairTex(R[0], R[1]));
  return {
    intro: [tx(`${name} hat I nach y umgestellt: ${$(yTex(shownF))}. Mit II kommt ${pairS} heraus. Die Probe in dieser umgestellten Gleichung und in II stimmt.`)],
    steps: [
      // Probe je Ausgangsgleichung als Termwert-Kette, danach der Vergleich
      ...[[e1, "I", 0], [e2, "II", 1]].map(([e, label, i]) => {
        const retry = probeRetry(e as Lin, R);
        return {
          ...probeChain(e as Lin, label as string, i as number, [e1, e2], R, "Mache die Probe in der Ausgangsgleichung", String(label)),
          ...(retry ? { hintRetry: retry } : {}),
        };
      }),
      st("Vergleiche mit den rechten Seiten und entscheide.", [
        sysTex([e1, e2]),
        tx(pairS, " ist ", selM(["eine Lösung", "keine Lösung"], correct ? 0 : 1, correct ? { 1: "Beide Proben in den Ausgangsgleichungen stimmen – dann ist das Paar eine Lösung." } : { 0: "Die Probe in I stimmt nicht – dann ist das Paar keine Lösung." }), " des Systems."),
      ], `Vergleiche die Probe aus I mit ${de(e1.c)}. Stimmt die linke Seite mit der rechten überein?`,
      correct ? `I: ${probeTex(e1, R)}, II: ${probeTex(e2, R)}. Hier war auch das Umstellen richtig.` : `I: ${$(`${substTex(e1, R[0], R[1])} = ${qTex(v1)}`)} ≠ ${de(e1.c)}. Der Fehler steckt im Umstellen: richtig ist ${$(yTex(f1))}.`,
      [
        { title: "Warum nicht die umgestellte Zeile prüfen?", text: `Die Probe muss in den Gleichungen aus der Aufgabe gemacht werden. Hat ${name} beim Umstellen einen Fehler gemacht, würde die Probe in der umgestellten Zeile ihn nicht verraten.` },
        correct
          ? { title: "Ergebnis", text: "Beide Proben in den Ausgangsgleichungen stimmen: Das Paar ist eine **Lösung**." }
          : { title: "Ergebnis", text: `Die Probe in I stimmt nicht – das Paar ist **keine Lösung**. ${name} hat beim Umstellen einen Vorzeichenfehler gemacht.` },
      ]),
      st(correct ? "Notiere die Lösungsmenge." : "Löse das System richtig und notiere die Lösungsmenge.", [sysTex([e1, e2]), pairSet(S)],
        correct ? `Trage das Paar ${$(pairTex(S[0], S[1]))} in geschweiften Klammern als L ein.` : `In I steht ${$(lhsTex(e1))} = ${$(qTex(e1.c))}. Bringe das x-Glied nach rechts; welches Vorzeichen bekommt es?`,
        correct ? `L = {${$(pairTex(S[0], S[1]))}}` : `${$(yTex(f1))} in II einsetzen ergibt L = {${$(pairTex(S[0], S[1]))}}.`,
        correct
          ? [{ title: "Lösungsmenge notieren", text: `Beide Proben haben gestimmt. Das Paar ${pairS} ist die Lösung.`, math: `L = \\{${pairTex(S[0], S[1])}\\}` }]
          : [
              { ...workedToY(e1), title: "I richtig nach y umstellen", text: "Das x-Glied wechselt beim Hinüberbringen das Vorzeichen." },
              ...workedSubst(e2, f1, S, "I′"),
            ]),
    ],
  };
}

/** Probe in einer Gleichung: linke Seite mit den Zahlen einsetzen und ausrechnen (Termwert-Kette); die Rechenzeile mit dem Ergebnis steht im Lösungsweg */
function probeChain(e: Lin, label: string, index: number, system: Lin[], R: [Q, Q], lead: string, where: string): Step {
  const v = lhsOf(e, R[0], R[1]);
  const show = pt(lhsPoly(e));
  return evalStepFull(show, { x: R[0], y: R[1] }, {
    index,
    instruction: `${lead} ${where}. Setze $x = ${qTex(R[0])}$ und $y = ${qTex(R[1])}$ in die linke Seite $${lhsTex(e)}$ ein und rechne Schritt für Schritt.`,
    before: [sysTex(system)],
    hint: `Beginne mit ${$(`${qTex(e.a)} \\cdot ${parTex(R[0])}`)}. Was addierst du danach?`,
    explanation: `${label}: ${$(`${substTex(e, R[0], R[1])} = ${qTex(v)}`)}, rechts steht ${de(e.c)}.`,
    worked: [workedEq(e, R[0], R[1], label)],
  });
}

// lgs-fehler -------------------------------------------------------------------------------

interface Faulty {
  system: Content;
  lines: { l: string; r: string; how?: string }[];
  bad: number;
  S: [Q, Q];
  why: string;
  hint: string;
  /** korrigierte Fehlerzeile als Eingabe: dieselbe Gestalt, Lücken statt der falschen Stelle */
  fix: { l: TexArg; r: TexArg };
  /** die richtige Fehlerzeile als Formel */
  right: string;
  /** Denkanstoß für die Korrektur */
  fixHint: string;
}

function fehlerSolution(level: Level, rng: Rng): Faulty {
  if (level === 1) {
    const variant = coin(rng) ? 1 : 2;
    return retry(() => {
      const S = randS(rng, -4, 6);
      const mm = nz(rng, -3, 4);
      const f = yf(mm, sub(S[1], mul(I(mm), S[0])));
      if (f.n.n === 0) return null;
      const b = randInt(rng, 2, 4), a = nz(rng, -3, 6);
      const e2 = lin(a, -b, a * val(S[0]) - b * val(S[1]));
      if (a - b * mm === 0) return null;
      // falsch weitergerechnet
      const coefX = a - b * val(f.m);
      // Fehler: die Zahl in der Klammer wird nicht mit −b multipliziert (bleibt +n)
      const constWrong = val(f.n);
      const xW = Q(Math.round((val(e2.c) - constWrong) * 1000), Math.round(coefX * 1000));
      if (!isInt(xW) || eq(xW, S[0]) || Math.abs(val(xW)) > 12) return null;
      const yW = add(mul(f.m, xW), f.n);
      const inner = yRhsTex(f);
      const lines = variant === 1
        ? [
          { l: `${pTex([mo(a, "x")])} - ${b} \\cdot ${f.m.n < 0 ? `(${pTex([mo(f.m, "x")])})` : pTex([mo(f.m, "x")])} ${f.n.n < 0 ? "-" : "+"} ${qTex(abs(f.n))}`, r: qTex(e2.c), how: "I in II" },
          { l: `${pTex([mo(coefX, "x")])} ${constWrong < 0 ? "-" : "+"} ${Math.abs(constWrong)}`, r: qTex(e2.c) },
          { l: "x", r: qTex(xW) },
          { l: "y", r: qTex(yW), how: "x in I" },
        ]
        : [
          { l: `${pTex([mo(a, "x")])} - ${b}\\left(${inner}\\right)`, r: qTex(e2.c), how: "I in II" },
          { l: `${pTex([mo(a, "x")])} ${-b * val(f.m) < 0 ? "-" : "+"} ${Math.abs(b * val(f.m)) === 1 ? "" : Math.abs(b * val(f.m))}x ${constWrong < 0 ? "-" : "+"} ${Math.abs(constWrong)}`, r: qTex(e2.c) },
          { l: "x", r: qTex(xW) },
          { l: "y", r: qTex(yW), how: "x in I" },
        ];
      const why = variant === 1 ? `In Zeile (1) fehlt die Klammer: Die −${b} gilt für den ganzen Term aus I, also auch für die ${de(f.n)}.` : `In Zeile (2) wurde nur das x-Glied mit −${b} multipliziert, die ${de(f.n)} in der Klammer nicht.`;
      const fixTerm: Poly = [mo(f.m, "x"), mo(f.n)];
      const correctConst = mul(I(-b), f.n);
      const fix = variant === 1
        ? { l: m`${pTex([mo(a, "x")])} - ${b} \cdot \left(${tgxy(fixTerm, [{ term: pt([mo(f.m, "x")]), message: why }])}\right)`, r: qTex(e2.c) }
        : { l: m`${pTex([mo(coefX, "x")])} + ${nn(correctConst, { mistakes: [{ value: constWrong, message: why }] })}`, r: qTex(e2.c) };
      const right = variant === 1
        ? `${pTex([mo(a, "x")])} - ${b}\\left(${pTex(fixTerm)}\\right) = ${qTex(e2.c)}`
        : `${pTex([mo(coefX, "x")])} ${correctConst.n < 0 ? "-" : "+"} ${Math.abs(val(correctConst))} = ${qTex(e2.c)}`;
      return {
        system: sysTex([f, e2]), lines, bad: variant - 1, S, why,
        hint: variant === 1
          ? `Rechne die Zeilen der Reihe nach nach. Prüfe, ob die −${b} vor dem eingesetzten Term mit jedem Glied multipliziert wurde.`
          : `Rechne die Zeilen der Reihe nach nach. Prüfe, ob die ${b} vor der Klammer auch mit jedem Glied multipliziert wurde.`,
        fix,
        right,
        fixHint: variant === 1
          ? `Setze den ganzen Term aus I in Klammern ein, auch die ${de(f.n)}.`
          : `Die ${b} vor der Klammer gilt für jedes Glied. Multipliziere auch die ${de(f.n)} mit ${de(-b)}.`,
      };
    });
  }
  if (level === 2 && coin(rng)) {
    // I schon nach y aufgelöst und in I selbst eingesetzt: Fehler in Zeile (1)
    return retry(() => {
      const S = randS(rng, -4, 6);
      const mm = nz(rng, -4, 4);
      const f = yf(mm, sub(S[1], mul(I(mm), S[0])));
      const e2 = linThrough(rng, S, 5);
      if (parallel(linOfY(f), e2) || f.n.n === 0) return null;
      const why = "In Zeile (1) wurde der Term für y wieder in I eingesetzt – in die Gleichung, aus der er stammt. Er muss in II eingesetzt werden.";
      const sub3: Poly = [mo(e2.a, "x"), mo(mul(e2.b, f.m), "x"), mo(mul(e2.b, f.n))];
      return {
        system: sysTex([f, e2]),
        lines: [
          { l: yRhsTex(f), r: yRhsTex(f), how: "y eingesetzt" },
          { l: "0", r: "0", how: `− (${yRhsTex(f)})`.replace(/[{}]/g, "").replace(/-/g, "−") },
          { l: "\\text{Aussage}", r: "\\text{wahr}" },
          { l: "L", r: "\\{(x \\mid y) \\mid " + yTex(f) + "\\}" },
        ],
        bad: 0, S, why,
        hint: `Der Term ${$(yRhsTex(f))} stammt aus I. In welche Gleichung gehört er?`,
        fix: { l: tgxy(sub3, [{ term: pt(yPolyOf(f)), message: why }]), r: qTex(e2.c) },
        right: `${pTex(collect(sub3))} = ${qTex(e2.c)}`,
        fixHint: `Setze ${$(yRhsTex(f))} in II ein und fasse zusammen.`,
      };
    });
  }
  if (level === 2) {
    return retry(() => {
      const S = randS(rng, -4, 6);
      const a = nz(rng, -4, 4);
      const e1 = lin(a, 1, a * val(S[0]) + val(S[1]));
      const e2 = linThrough(rng, S, 5);
      if (parallel(e1, e2) || Math.abs(val(e2.b)) === 1) return null;
      const f = yOfLin(e1);
      const lines = [
        { l: "y", r: yRhsTex(f), how: "I nach y" },
        { l: `${pTex([mo(a, "x")])} + \\left(${yRhsTex(f)}\\right)`, r: qTex(e1.c), how: "y eingesetzt" },
        { l: qTex(e1.c), r: qTex(e1.c) },
        { l: "L", r: "\\{(x \\mid y) \\mid " + yTex(f) + "\\}" },
      ];
      const why = "In Zeile (2) wurde der Term wieder in I eingesetzt – in die Gleichung, aus der er stammt. Er muss in II eingesetzt werden.";
      const sub3: Poly = [mo(e2.a, "x"), mo(mul(e2.b, f.m), "x"), mo(mul(e2.b, f.n))];
      const lea: Poly = [mo(add(e1.a, f.m), "x"), mo(f.n)];
      return {
        system: sysTex([e1, e2]), lines, bad: 1, S, why,
        hint: `Der Term ${$(yRhsTex(f))} stammt aus I. In welche Gleichung gehört er?`,
        fix: { l: tgxy(sub3, [{ term: pt(lea), message: why }]), r: qTex(e2.c) },
        right: `${pTex(collect(sub3))} = ${qTex(e2.c)}`,
        fixHint: `Setze ${$(yRhsTex(f))} in II ein und fasse zusammen.`,
      };
    });
  }
  const equate = coin(rng);
  return retry(() => {
    const S = randS(rng, -4, 6);
    if (equate) {
      const mm = nz(rng, 1, 3);
      const n1 = sub(S[1], mul(I(mm), S[0])), n2 = sub(S[1], mul(I(-mm), S[0]));
      if (eq(n1, n2)) return null;
      const f1 = yf(mm, n1), f2 = yf(-mm, n2);
      const why = `In Zeile (2): ${mm === 1 ? "" : mm}x − ${mm === 1 ? "" : mm}x fällt links weg, aber rechts wird aus −${mm === 1 ? "" : mm}x − ${mm === 1 ? "" : mm}x nicht 0, sondern −${2 * mm}x.`;
      const fixTerm: Poly = [mo(neg(I(2 * mm)), "x"), mo(n2)];
      return {
        system: sysTex([f1, f2]),
        lines: [
          { l: yRhsTex(f1), r: yRhsTex(f2), how: "I = II" },
          { l: qTex(n1), r: qTex(n2), how: `− ${mm === 1 ? "" : mm}x` },
          { l: "L", r: "\\{\\,\\}" },
        ],
        bad: 1, S, why,
        hint: `Beim Abziehen von ${de(I(mm))}x: Was bleibt links, was bleibt rechts?`,
        fix: { l: qTex(n1), r: tgxy(fixTerm, [{ term: pt([mo(n2)]), message: why }]) },
        right: `${qTex(n1)} = ${pTex(fixTerm)}`,
        fixHint: `Auf der rechten Seite stehen zwei x-Glieder. Addiere ${de(I(-mm))}x und ${de(I(-mm))}x.`,
      };
    }
    const a1 = nz(rng, -4, 5), a2 = a1, b = randInt(rng, 2, 5);
    const e1 = lin(a1, b, a1 * val(S[0]) + b * val(S[1])), e2 = lin(a2, -b, a2 * val(S[0]) - b * val(S[1]));
    const d = sub(e1.c, e2.c);
    if (d.n === 0) return null;
    const why = `In Zeile (1): Bei I − II fällt x weg, aber ${b}y − (−${b}y) ist ${2 * b}y, nicht 0.`;
    const twoB = I(2 * b);
    return {
      system: sysTex([e1, e2]),
      lines: [
        { l: "0", r: qTex(d), how: "I − II" },
        { l: "\\text{Aussage}", r: "\\text{falsch}" },
        { l: "L", r: "\\{\\,\\}" },
      ],
      bad: 0, S, why,
      hint: `Rechne I − II Glied für Glied. Was ergibt ${de(b)}y − (−${de(b)}y)?`,
      fix: {
        l: tgxy([mo(twoB, "y")], [{ term: "0", message: why }]),
        r: nn(d, { mistakes: [{ value: val(sub(e2.c, e1.c)), message: "Achte auf die Reihenfolge: Bei I − II wird die rechte Seite von II abgezogen." }] }),
      },
      right: `${pTex([mo(twoB, "y")])} = ${qTex(d)}`,
      fixHint: `Subtrahiere Glied für Glied: Was ergibt ${de(b)}y − (−${de(b)}y)?`,
    };
  });
}

function fehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const F = fehlerSolution(level, rng);
  const chain = lgsTex(F.lines.map((line, i) => ({ name: `(${i + 1})`, l: line.l, r: line.r, ...(line.how ? { how: line.how } : {}) })));
  const opts = F.lines.map((_, i) => `Zeile (${i + 1})`);
  const msgs: Record<number, string> = {};
  opts.forEach((_, i) => { if (i < F.bad) msgs[i] = `Zeile (${i + 1}) ist noch richtig.`; else if (i > F.bad) msgs[i] = `In Zeile (${i + 1}) wurde folgerichtig weitergerechnet – der Fehler steckt davor.`; });
  const fixed = F.lines.map((line, i) => (i === F.bad
    ? { name: `(${i + 1})`, l: F.fix.l, r: F.fix.r, ...(line.how ? { how: line.how } : {}) }
    : { name: `(${i + 1})`, l: line.l, r: line.r, ...(line.how ? { how: line.how } : {}) }));
  return {
    intro: [tx(`So hat ${name} das Gleichungssystem gelöst:`), F.system, chain],
    steps: [
      st("In welcher Zeile steckt der erste Fehler?", [choiceFixed(opts, F.bad, msgs)], F.hint, F.why, [
        ...F.lines.slice(0, F.bad).map((line, i) => ({ title: `Zeile (${i + 1}) prüfen`, text: `Ich rechne die Zeile selbst nach${line.how ? ` (Rechenschritt: ${line.how})` : ""}. Sie stimmt.`, math: chainTex([{ l: line.l, r: line.r }]).tex })),
        { title: `Zeile (${F.bad + 1}) prüfen`, text: `Hier steckt der erste Fehler. ${F.why}`, math: chainTex([{ l: F.lines[F.bad].l, r: F.lines[F.bad].r }]).tex },
        ...(F.bad < F.lines.length - 1 ? [{ title: "Die weiteren Zeilen", text: `Die Zeilen danach rechnen mit dem falschen Ergebnis folgerichtig weiter. Der Fehler steckt also schon in Zeile (${F.bad + 1}) – nicht später.` }] : []),
        { title: "Antwort", text: `Der erste Fehler steht in **Zeile (${F.bad + 1})**.` },
      ]),
      st(`Korrigiere genau die Zeile (${F.bad + 1}).`, [F.system, lgsTex(fixed)], F.fixHint,
        `Zeile (${F.bad + 1}) muss heißen: ${$(F.right)}. ${F.why}`, [
          { title: "Fehler benennen", text: F.why },
          { title: "Richtig rechnen", text: `${F.fixHint} Die Zeile muss so lauten:`, math: F.right },
          { title: "Prüfen", text: `Mit dieser Zeile stimmt die Rechnung bis hierhin. Nur Zeile (${F.bad + 1}) wird geändert; die anderen Zeilen bleiben, wie sie sind.` },
        ]),
    ],
  };
}

// lgs-sachaufgabe -------------------------------------------------------------------------

interface SumDiff { ctx: string; intro: (S: number, D: number, n1: string, n2: string) => string; x: (n1: string) => string; y: (n2: string) => string; answer: (n1: string, n2: string) => [string, string, string]; range: [number, number] }
const SUMDIFF: SumDiff[] = [
  { ctx: "geschwister", intro: (S, D, n1, n2) => `${n1} und ${n2} sind Geschwister und zusammen ${S} Jahre alt. ${n1} ist ${D} Jahre älter.`, x: (n1) => `das Alter von ${n1}`, y: (n2) => `das Alter von ${n2}`, answer: (n1, n2) => [`${n1} ist `, ` Jahre alt, ${n2} ist `, " Jahre alt."], range: [4, 15] },
  { ctx: "sammelkarten", intro: (S, D, n1, n2) => `${n1} und ${n2} haben zusammen ${S} Sammelkarten. ${n1} hat ${D} Karten mehr.`, x: (n1) => `die Anzahl der Karten von ${n1}`, y: (n2) => `die Anzahl der Karten von ${n2}`, answer: (n1, n2) => [`${n1} hat `, ` Karten, ${n2} hat `, " Karten."], range: [10, 60] },
  { ctx: "quiz", intro: (S, D) => `Beim Klassenquiz holen Team Rot und Team Blau zusammen ${S} Punkte. Team Rot hat ${D} Punkte mehr.`, x: () => "die Punktzahl von Team Rot", y: () => "die Punktzahl von Team Blau", answer: () => ["Team Rot hat ", " Punkte, Team Blau hat ", " Punkte."], range: [8, 50] },
  { ctx: "spenden", intro: (S, D) => `Die Klassen 8a und 8b sammeln zusammen ${S} € für das Tierheim. Die 8a sammelt ${D} € mehr.`, x: () => "der Betrag der 8a in €", y: () => "der Betrag der 8b in €", answer: () => ["Die 8a sammelt ", " €, die 8b ", " €."], range: [40, 150] },
  { ctx: "garten", intro: (S, D) => `Im Schulgarten wachsen ${S} Tomaten- und Paprikapflanzen. Es sind ${D} Tomatenpflanzen mehr.`, x: () => "die Anzahl der Tomatenpflanzen", y: () => "die Anzahl der Paprikapflanzen", answer: () => ["Es sind ", " Tomaten- und ", " Paprikapflanzen."], range: [6, 30] },
  { ctx: "lauf", intro: (S, D, n1, n2) => `Beim Sponsorenlauf schaffen ${n1} und ${n2} zusammen ${S} Runden. ${n1} läuft ${D} Runden mehr.`, x: (n1) => `die Rundenzahl von ${n1}`, y: (n2) => `die Rundenzahl von ${n2}`, answer: (n1, n2) => [`${n1} läuft `, ` Runden, ${n2} `, " Runden."], range: [8, 30] },
];

interface Rect { ctx: string; what: string; noun: string; unit: string; range: [number, number] }
const RECTS: Rect[] = [
  { ctx: "beet", what: "Ein rechteckiges Gemüsebeet", noun: "Das Beet", unit: "m", range: [2, 9] },
  { ctx: "poster", what: "Ein rechteckiges Poster", noun: "Das Poster", unit: "cm", range: [30, 70] },
  { ctx: "spielfeld", what: "Ein rechteckiges Kleinspielfeld", noun: "Das Spielfeld", unit: "m", range: [15, 30] },
  { ctx: "rahmen", what: "Ein rechteckiger Bilderrahmen", noun: "Der Rahmen", unit: "cm", range: [15, 40] },
  { ctx: "terrasse", what: "Eine rechteckige Terrasse", noun: "Die Terrasse", unit: "m", range: [3, 9] },
  { ctx: "tisch", what: "Eine rechteckige Tischplatte", noun: "Die Tischplatte", unit: "cm", range: [60, 100] },
];

function sachaufgabe(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, SUMDIFF);
    const [n1, n2] = sample(rng, NAMES, 2);
    const y0 = randInt(rng, c.range[0], c.range[1]), D = randInt(rng, 1, Math.max(2, Math.round(c.range[1] / 3)));
    const x0 = y0 + D, S = x0 + y0;
    const [a, b, z] = c.answer(n1, n2);
    return {
      intro: [tx(c.intro(S, D, n1, n2))],
      context: "sachaufgabe: " + c.ctx,
      steps: [
        st(`Stelle ein Gleichungssystem auf. x ist ${c.x(n1)}, y ist ${c.y(n2)}.`, [tx("I (zusammen): ", eqGap(`x+y=${S}`)), tx("II (Unterschied): ", eqGap(`x-y=${D}`, [{ equation: `y-x=${D}`, message: "x ist der größere Wert – der Unterschied ist x − y." }, { equation: `y=x+${D}`, message: `x ist der größere Wert – also ist x um ${D} größer: x = y + ${D}.` }, { equation: `x+${D}=y`, message: `x ist der größere Wert – also ist x um ${D} größer: x = y + ${D}.` }]))], `In I steht „zusammen“, in II „${D} mehr“. Welche Rechenart gehört zu jedem Wort?`, $(`\\text{I: } x + y = ${S}, \\quad \\text{II: } x - y = ${D}`), [
          { title: "Unbekannte festlegen", text: `${$("x")} ist ${c.x(n1)}, ${$("y")} ist ${c.y(n2)}. ${$("x")} ist der größere Wert.` },
          { title: "„zusammen“ → Gleichung I", text: `Beide Werte zusammen sind ${$(String(S))}. Zusammen heißt: addieren.`, math: `x + y = ${S}` },
          { title: "„${D} mehr“ → Gleichung II".replace("${D}", String(D)), text: `${$("x")} ist um ${$(String(D))} größer als ${$("y")}. Der Unterschied ist also ${$("x - y")}.`, math: `x - y = ${D}` },
          { title: "Gleichungssystem", text: "Beide Aussagen gelten gleichzeitig.", math: lgsTex([{ name: "I", l: "x + y", r: String(S) }, { name: "II", l: "x - y", r: String(D) }]).tex },
        ]),
        st2("Löse das Gleichungssystem.", [sysTex([lin(1, 1, S), lin(1, -1, D)]), pairSet(P(x0, y0))], `In II steht x − y = ${D}. Wie bekommst du x allein?`, `Bringe ${$("y")} in II nach rechts: ${$(`x = y + ${D}`)}. Setze das dann in I ein.`, `x = y + ${D} in I: (y + ${D}) + y = ${S}, 2y = ${S - D}, y = ${y0}; x = ${x0}. L = {${$(`(${x0} \\mid ${y0})`)}}`,
          [workedIsolate(lin(1, -1, D), "x", "II nach x umstellen"), ...workedSubstX(lin(1, 1, S), { m: I(1), n: I(D) }, P(x0, y0), "II′")]),
        st("Schreibe einen Antwortsatz.", [tx(a, nn(x0), b, nn(y0), z)], `x ist ${c.x(n1)}, y ist ${c.y(n2)}. Wer von beiden hat ${D} mehr?`, `${a}${x0}${b}${y0}${z}`, [
          { title: "Was bedeuten x und y?", text: `${$("x")} ist ${c.x(n1)}, ${$("y")} ist ${c.y(n2)}. Aus der Lösung ${$(`x = ${x0}`)} und ${$(`y = ${y0}`)} lese ich die Antwort ab.` },
          { title: "Antwortsatz", text: `${a}**${x0}**${b}**${y0}**${z}` },
          { title: "Probe am Text", text: `Zusammen ${$(`${x0} + ${y0} = ${S}`)} und der Unterschied ${$(`${x0} - ${y0} = ${D}`)} – beides passt zum Text.` },
        ]),
      ],
    };
  }
  if (level === 2) {
    const c = pick(rng, RECTS);
    const y0 = randInt(rng, c.range[0], c.range[1]), D = randInt(rng, 1, Math.max(2, Math.round(c.range[1] / 3)));
    const x0 = y0 + D, U = 2 * (x0 + y0);
    return {
      intro: [tx(`${c.what} hat den Umfang ${U} ${c.unit}. Es ist ${D} ${c.unit} länger als breit.`), diffRect(D, c.unit)],
      context: "rechteck: " + c.ctx,
      steps: [
        st(`Stelle ein Gleichungssystem auf. x ist die Länge, y die Breite in ${c.unit}.`, [
          tx("I (Umfang): ", eqGap(`2x+2y=${U}`, [{ equation: `x+y=${U}`, message: "Der Umfang besteht aus zwei Längen und zwei Breiten." }, { equation: `xy=${U}`, message: "Das wäre der Flächeninhalt. Gegeben ist der Umfang." }])),
          tx("II (Unterschied): ", eqGap(`x-y=${D}`, [{ equation: `y-x=${D}`, message: "Die Länge ist größer als die Breite: x − y." }])),
        ], `Der Umfang ${U} ${c.unit} besteht aus zwei Längen und zwei Breiten. Wie viele x und y stecken darin?`, $(`\\text{I: } 2x + 2y = ${U}, \\quad \\text{II: } x - y = ${D}`), [
          { title: "Unbekannte festlegen", text: `${$("x")} ist die Länge, ${$("y")} die Breite (in ${c.unit}).` },
          { title: "Umfang → Gleichung I", text: `Ein Rechteck hat zwei Längen und zwei Breiten. Der Umfang ist ${$(String(U))} ${c.unit}.`, math: `2x + 2y = ${U}` },
          { title: "Unterschied → Gleichung II", text: `Es ist ${$(String(D))} ${c.unit} länger als breit: Länge minus Breite ist ${$(String(D))}.`, math: `x - y = ${D}` },
          { title: "Gleichungssystem", text: "Beide Aussagen gelten gleichzeitig.", math: lgsTex([{ name: "I", l: "2x + 2y", r: String(U) }, { name: "II", l: "x - y", r: String(D) }]).tex },
        ]),
        st2("Löse das Gleichungssystem.", [sysTex([lin(2, 2, U), lin(1, -1, D)]), pairSet(P(x0, y0))], `In II steht x − y = ${D}. Wie bekommst du x allein?`, `Bringe ${$("y")} in II nach rechts: ${$(`x = y + ${D}`)}. Setze das dann in I ein.`, `x = y + ${D} in I: 2(y + ${D}) + 2y = ${U}, 4y = ${U - 2 * D}, y = ${y0}; x = ${x0}. L = {${$(`(${x0} \\mid ${y0})`)}}`,
          [workedIsolate(lin(1, -1, D), "x", "II nach x umstellen"), ...workedSubstX(lin(2, 2, U), { m: I(1), n: I(D) }, P(x0, y0), "II′")]),
        st("Schreibe einen Antwortsatz.", [tx(`${c.noun} ist `, nn(x0), ` ${c.unit} lang und `, nn(y0), ` ${c.unit} breit.`)], `Die Länge ist um ${D} ${c.unit} größer als die Breite. Welcher Wert aus Schritt 2 ist also die Länge?`, `Länge ${x0} ${c.unit}, Breite ${y0} ${c.unit}.`, [
          { title: "Was bedeuten x und y?", text: `${$("x")} ist die Länge, ${$("y")} die Breite.` },
          { title: "Antwortsatz", text: `${c.noun} ist **${x0} ${c.unit}** lang und **${y0} ${c.unit}** breit.` },
          { title: "Probe am Text", text: `Umfang: ${$(`2 \\cdot ${x0} + 2 \\cdot ${y0} = ${U}`)} ${c.unit}. Länge minus Breite: ${$(`${x0} - ${y0} = ${D}`)} ${c.unit}. Beides passt.` },
        ]),
      ],
    };
  }
  const { x0, y0 } = retry(() => { const x0 = randInt(rng, 1, 9), y0 = randInt(rng, 1, 9); return x0 !== y0 ? { x0, y0 } : null; });
  const s = x0 + y0, d = Math.abs(9 * (y0 - x0)), bigger = y0 > x0;
  return {
    intro: [tx(`Eine zweistellige Zahl hat die Quersumme ${s}. Vertauscht man ihre Ziffern, wird die Zahl um ${d} ${bigger ? "größer" : "kleiner"}.`)],
    context: "sachaufgabe: ziffern",
    steps: [
      st("Stelle ein Gleichungssystem auf. x ist die Zehnerziffer, y die Einerziffer.", [
        tx("I (Quersumme): ", eqGap(`x+y=${s}`)),
        tx("II (vertauscht): ", eqGap(bigger ? `10y+x=10x+y+${d}` : `10y+x=10x+y-${d}`, [{ equation: bigger ? `yx=xy+${d}` : `yx=xy-${d}`, message: "yx bedeutet y · x. Die Zahl mit der Zehnerziffer y und der Einerziffer x ist 10y + x." }, { equation: bigger ? `10y+x=10x+y-${d}` : `10y+x=10x+y+${d}`, message: `Prüfe das Vorzeichen: Die vertauschte Zahl ist ${bigger ? "größer" : "kleiner"}.` }])),
      ], `Die Quersumme ist ${s}. Wie schreibst du die Zahl und die vertauschte Zahl mit x und y?`, $(`\\text{I: } x + y = ${s}, \\quad \\text{II: } 10y + x = 10x + y ${bigger ? "+" : "-"} ${d}`), [
        { title: "Unbekannte festlegen", text: `${$("x")} ist die Zehnerziffer, ${$("y")} die Einerziffer.` },
        { title: "Quersumme → Gleichung I", text: `Die Quersumme addiert die beiden Ziffern.`, math: `x + y = ${s}` },
        { title: "Die Zahl und die vertauschte Zahl", text: `Die Zahl ist ${$("10x + y")} (Zehnerziffer zählt zehnfach). Vertauscht steht ${$("y")} bei den Zehnern: ${$("10y + x")}.`, math: "10x + y \\qquad 10y + x" },
        { title: "Vertauschen → Gleichung II", text: `Die vertauschte Zahl ist um ${d} ${bigger ? "größer" : "kleiner"}.`, math: `10y + x = 10x + y ${bigger ? "+" : "-"} ${d}` },
      ]),
      st2("Löse das Gleichungssystem.", [sysTex([lin(1, 1, s), lin(-9, 9, bigger ? d : -d)]), tx("(II ist schon zusammengefasst.)"), pairSet(P(x0, y0))], `In II steht 10y + x = 10x + y ${bigger ? "+" : "−"} ${d}. Bringe zuerst alle x auf eine Seite.`, `Bringe ${$("10x")} nach links: ${$(`10y + x - 10x = y ${bigger ? "+" : "-"} ${d}`)}.`, `II: −9x + 9y = ${de(bigger ? d : -d)}, also y = x ${bigger ? "+" : "−"} ${d / 9}. In I: 2x ${bigger ? "+" : "−"} ${d / 9} = ${s}, x = ${x0}, y = ${y0}. L = {${$(`(${x0} \\mid ${y0})`)}}`, [
        { title: "II zusammenfassen", text: "In II bringe ich alles auf eine Seite und fasse zusammen: Auf der linken Seite bleibt 9y − 9x übrig.", math: chainTex([{ l: `10y + x`, r: `10x + y ${bigger ? "+" : "-"} ${d}`, cmd: ["-", "10x"] }, { l: `-9x + 10y`, r: `y ${bigger ? "+" : "-"} ${d}`, cmd: ["-", "y"] }, { l: `-9x + 9y`, r: `${bigger ? "" : "-"}${d}`, cmd: [":", "9"] }, { l: `-x + y`, r: `${bigger ? "" : "-"}${d / 9}` }]).tex },
        workedIsolate(lin(-1, 1, bigger ? d / 9 : -d / 9), "y", "II′ nach y umstellen"),
        ...workedSubst(lin(1, 1, s), yf(1, bigger ? d / 9 : -d / 9), P(x0, y0), "II′"),
      ]),
      st("Schreibe einen Antwortsatz.", [tx("Die Zahl heißt ", nn(10 * x0 + y0, { mistakes: [{ value: 10 * y0 + x0, message: "Das ist die Zahl mit vertauschten Ziffern." }] }), ".")], `Die Zahl ist 10x + y. Setze die Ziffern ein, deren Summe ${s} ist.`, `Die Zahl heißt ${10 * x0 + y0}; vertauscht ${10 * y0 + x0}.`, [
        { title: "Zahl aus den Ziffern bilden", text: `${$("x")} ist die Zehnerziffer, ${$("y")} die Einerziffer. Die gesuchte Zahl ist ${$("10x + y")}.`, math: `10 \\cdot ${x0} + ${y0} = ${10 * x0 + y0}` },
        { title: "Antwortsatz", text: `Die Zahl heißt **${10 * x0 + y0}**.` },
        { title: "Probe am Text", text: `Quersumme: ${$(`${x0} + ${y0} = ${s}`)}. Vertauscht: ${$(String(10 * y0 + x0))}, das ist ${d} ${bigger ? "mehr" : "weniger"} als ${$(String(10 * x0 + y0))}. Beides passt.` },
      ]),
    ],
  };
}

// ===========================================================================
// Streifzug: Additionsverfahren

const HOW = ["I + II", "I − II"];

function additionDirekt(level: Level, rng: Rng): Draft {
  const { e1, e2, S, onX, plus } = retry(() => {
    const S = randS(rng);
    const onX = coin(rng);
    const k = randInt(rng, 2, 5);
    const o1 = nz(rng, -5, 5), o2 = nz(rng, -5, 5);
    const plus = level === 1 ? true : coin(rng);
    // nur eine Rechnung soll passen: die andere Variable darf weder gleiche noch Gegenzahlen haben
    if (Math.abs(o1) === Math.abs(o2)) return null;
    const kk2 = plus ? -k : k;
    const e1 = onX ? lin(k, o1, k * val(S[0]) + o1 * val(S[1])) : lin(o1, k, o1 * val(S[0]) + k * val(S[1]));
    const e2 = onX ? lin(kk2, o2, kk2 * val(S[0]) + o2 * val(S[1])) : lin(o2, kk2, o2 * val(S[0]) + kk2 * val(S[1]));
    const r = plus ? addLin(e1, e2) : subLin(e1, e2);
    if ((onX ? r.b : r.a).n === 0 || parallel(e1, e2)) return null;
    if (Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 40) return null;
    return { e1, e2, S, onX, plus };
  });
  const r = plus ? addLin(e1, e2) : subLin(e1, e2);
  const rest: Poly = onX ? [mo(r.b, "y")] : [mo(r.a, "x")];
  const wrongSign: Poly = onX ? [mo(plus ? sub(e1.b, e2.b) : add(e1.b, e2.b), "y")] : [mo(plus ? sub(e1.a, e2.a) : add(e1.a, e2.a), "x")];
  const gl = tgxy(rest, wrongSign[0].c.n === 0 ? [] : [{ term: pt(wrongSign), message: plus ? "Das ergibt I − II. Hier fällt eine Variable aber nur beim Addieren weg – prüfe deine Wahl." : "Das ergibt I + II. Hier fällt eine Variable aber nur beim Subtrahieren weg – prüfe deine Wahl." }]);
  const gr = nn(r.c, { mistakes: [{ value: val(plus ? sub(e1.c, e2.c) : add(e1.c, e2.c)), message: plus ? "Das ergibt I − II. Hier fällt eine Variable aber nur beim Addieren weg." : "Das ergibt I + II. Hier fällt eine Variable aber nur beim Subtrahieren weg." }] });
  const howOpts = level === 3 ? ["I′ + II", "I′ − II"] : HOW;
  const howArg = level === 1 ? "I + II" : m`\cmd{}{${selM(howOpts, plus ? 0 : 1, { [plus ? 1 : 0]: plus ? "Die Koeffizienten sind Gegenzahlen – beim Addieren fällt die Variable weg." : "Die Koeffizienten sind gleich – beim Subtrahieren fällt die Variable weg." })}}`;
  const rows: { name: string; l: Parameters<typeof lgsTex>[0][number]["l"]; r: Parameters<typeof lgsTex>[0][number]["r"]; how?: Parameters<typeof lgsTex>[0][number]["how"] }[] = [];
  let e1s = e1;
  if (level === 3) {
    // I ungeordnet: ax = c − by  bzw. by = c − ax
    const orderedGapL = tgxy(lhsPoly(e1), [], false);
    rows.push({ name: "I", l: onX ? pTex([mo(e1.a, "x")]) : pTex([mo(e1.b, "y")]), r: onX ? pTex([mo(e1.c), mo(neg(e1.b), "y")]) : pTex([mo(e1.c), mo(neg(e1.a), "x")]) });
    rows.push({ name: "II", l: lhsTex(e2), r: qTex(e2.c) });
    rows.push({ name: "I′", l: orderedGapL, r: nn(e1.c), how: "I geordnet" });
    e1s = e1;
  } else {
    rows.push({ name: "I", l: lhsTex(e1), r: qTex(e1.c) }, { name: "II", l: lhsTex(e2), r: qTex(e2.c) });
  }
  rows.push({ name: "III", l: gl, r: gr, how: howArg });
  const restCoef = rest[0].c, restV = rest[0].v, restVal = de(onX ? S[1] : S[0]);
  const restLine = restCoef.n === 1
    ? $(`${restV} = ${qTex(r.c)}`)
    : `${$(`${pTex(rest)} = ${qTex(r.c)}`)}, also ${restV} = ${restVal}`;
  return {
    steps: [st2(
      level === 3 ? `Bringe in I das ${onX ? "y" : "x"}-Glied auf die linke Seite, sodass die Variablen untereinanderstehen. Dann addiere oder subtrahiere und gib die Lösungsmenge an.` : level === 2 ? "Wähle, ob du addierst oder subtrahierst, damit eine Variable wegfällt. Gib dann die Lösungsmenge an." : "Addiere die Gleichungen, damit eine Variable wegfällt. Gib dann die Lösungsmenge an.",
      [lgsTex(rows), pairSet(S)],
      `Vor ${onX ? "x" : "y"} stehen in I ${de(onX ? e1.a : e1.b)} und in II ${de(onX ? e2.a : e2.b)}. Sind das Gegenzahlen oder gleiche Zahlen?`,
      `Vor ${onX ? "x" : "y"} stehen ${$(qTex(onX ? e1.a : e1.b))} und ${$(qTex(onX ? e2.a : e2.b))}, also ${plus ? "Gegenzahlen" : "gleiche Zahlen"}. Bei welcher Rechnung heben sie sich auf?`,
      `${plus ? "I + II" : "I − II"}: ${restLine}. Einsetzen in I: ${onX ? "x" : "y"} = ${de(onX ? S[0] : S[1])}. L = {${$(pairTex(S[0], S[1]))}}`,
      [
        { title: plus ? "Addieren" : "Subtrahieren", text: `Links und rechts ${plus ? "addieren" : "subtrahieren"}, Glied für Glied.`, math: lgsTex([{ name: "I", l: lhsTex(e1s), r: qTex(e1s.c) }, { name: "II", l: lhsTex(e2), r: qTex(e2.c) }, { name: "III", l: pTex(rest), r: qTex(r.c), how: plus ? "I + II" : "I − II" }]).tex },
        { title: "Lösen", text: "Die übrige Variable ausrechnen, dann in I einsetzen.", math: `L = \\{${pairTex(S[0], S[1])}\\}` },
      ],
    )],
  };
}

function additionVorbereiten(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const { e1, e2, k, onX } = retry(() => {
      const S = randS(rng);
      const onX = coin(rng);
      const c2 = nz(rng, -3, 3);
      const k = level === 1 ? pick(rng, [2, 3]) : -pick(rng, [1, 2, 3]);
      if (level === 2 && k === -1 && coin(rng, 0.5)) return null;
      const c1 = -k * c2;
      const o1 = nz(rng, -5, 5), o2 = nz(rng, -4, 4);
      const e1 = onX ? lin(c1, o1, c1 * val(S[0]) + o1 * val(S[1])) : lin(o1, c1, o1 * val(S[0]) + c1 * val(S[1]));
      const e2 = onX ? lin(c2, o2, c2 * val(S[0]) + o2 * val(S[1])) : lin(o2, c2, o2 * val(S[0]) + c2 * val(S[1]));
      if (parallel(e1, e2) || Math.abs(c1) === Math.abs(c2) || Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 30) return null;
      // die andere Variable soll nicht schon direkt wegfallen
      if (Math.abs(o1) === Math.abs(o2)) return null;
      return { e1, e2, k, onX };
    });
    const e2k = scaleLin(e2, k);
    const sum = addLin(e1, e2k);
    const v = onX ? "x" : "y";
    const rest: Poly = onX ? [mo(sum.b, "y")] : [mo(sum.a, "x")];
    const fk = nn(k, { mistakes: [{ value: -k, message: `Achte auf das Vorzeichen: Beim Addieren sollen sich die ${v}-Glieder aufheben.` }] });
    return {
      steps: [st(
        `Multipliziere II so, dass beim Addieren ${v} wegfällt. Ergänze die Zeilen.`,
        [lgsTex([
          { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
          { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
          { name: "II′", l: tgxy(lhsPoly(e2k), [{ term: pt([lhsPoly(e2k)[0], lhsPoly(e2)[1]]), message: "Multipliziere jedes Glied mit dem Faktor." }, { term: pt([lhsPoly(e2)[0], lhsPoly(e2k)[1]]), message: "Multipliziere jedes Glied mit dem Faktor." }]), r: nn(e2k.c, { mistakes: [{ value: val(e2.c), message: "Auch die rechte Seite wird multipliziert." }] }), how: m`\cmd{}{\text{II} \cdot ${fk}}` },
          { name: "III", l: tgxy(rest), r: nn(sum.c), how: "I + II′" },
        ])],
        `Vor ${v} stehen in I ${de(onX ? e1.a : e1.b)} und in II ${de(onX ? e2.a : e2.b)}. Womit machst du daraus Gegenzahlen?`,
        `${$(`\\text{II} \\cdot ${parTex(I(k))}`)}: ${$(linTex(e2k))}. I + II′: ${$(`${pTex(rest)} = ${qTex(sum.c)}`)}.`,
        [
          { title: "Zahlen vor " + v + " vergleichen", text: `In I steht vor ${$(v)} die ${$(qTex(onX ? e1.a : e1.b))}, in II die ${$(qTex(onX ? e2.a : e2.b))}. Beim Addieren soll ${$(v)} wegfallen, also müssen dort **Gegenzahlen** stehen.` },
          { title: "Faktor bestimmen", text: `Ich suche die Zahl, mit der ich II multiplizieren muss, damit aus ${$(qTex(onX ? e2.a : e2.b))} die Gegenzahl von ${$(qTex(onX ? e1.a : e1.b))} wird, nämlich ${$(qTex(neg(onX ? e1.a : e1.b)))}.`, math: `${qTex(onX ? e2.a : e2.b)} \\cdot ${parTex(I(k))} = ${qTex(neg(onX ? e1.a : e1.b))}` },
          ...workedAddition(e1, e2, Q(1), I(k), onX ? "x" : "y", [Q(0), Q(0)], { prepOnly: true }),
        ],
      )],
    };
  }
  // Stufe 3: beide vervielfachen (kgV), I mit positiver Zahl
  const { e1, e2, k1, k2 } = retry(() => {
    const S = randS(rng);
    const a1 = pick(rng, [2, 3, 4, 5, 6]), a2 = pick(rng, [2, 3, 4, 5, -2, -3, -4]);
    const l = Math.abs(a1 * a2) / gcdN(a1, Math.abs(a2));
    if (l === Math.abs(a1) || l === Math.abs(a2)) return null;
    const b1 = nz(rng, -5, 5), b2 = nz(rng, -5, 5);
    // y soll nicht einfacher wegfallen (gleiche Beträge oder nur ein Faktor nötig)
    if (b1 % b2 === 0 || b2 % b1 === 0) return null;
    const e1 = lin(a1, b1, a1 * val(S[0]) + b1 * val(S[1])), e2 = lin(a2, b2, a2 * val(S[0]) + b2 * val(S[1]));
    if (parallel(e1, e2) || Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 40) return null;
    const k1 = l / a1, k2 = -l / a2;
    return { e1, e2, k1, k2 };
  });
  const e1k = scaleLin(e1, k1), e2k = scaleLin(e2, k2), sum = addLin(e1k, e2k);
  return {
    steps: [st(
      "Multipliziere beide Gleichungen mit möglichst kleinen Zahlen (I mit einer positiven), sodass beim Addieren x wegfällt. Ergänze die Zeilen.",
      [lgsTex([
        { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
        { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
        { name: "I′", l: tgxy(lhsPoly(e1k)), r: nn(e1k.c), how: m`\cmd{}{\text{I} \cdot ${nn(k1, { mistakes: [{ value: Math.abs(val(e2.a)), message: "Das ginge, aber es ist nicht die kleinste Möglichkeit: Suche das kleinste gemeinsame Vielfache der Zahlen vor x." }] })}}` },
        { name: "II′", l: tgxy(lhsPoly(e2k)), r: nn(e2k.c), how: m`\cmd{}{\text{II} \cdot ${nn(k2, { mistakes: [{ value: -k2, message: "Achte auf das Vorzeichen: Die x-Glieder in I′ und II′ sollen Gegenzahlen sein." }] })}}` },
        { name: "III", l: tgxy([mo(sum.b, "y")]), r: nn(sum.c), how: "I′ + II′" },
      ])],
      `In I steht vor x ${de(abs(e1.a))}, in II ${de(abs(e2.a))}. Welches kgV der beiden Zahlen bringt Gegenzahlen?`,
      `kgV von ${de(abs(e1.a))} und ${de(abs(e2.a))} ist ${de(mul(e1.a, I(k1)))}: ${$(`\\text{I} \\cdot ${k1}`)}, ${$(`\\text{II} \\cdot ${parTex(I(k2))}`)}. I′ + II′: ${$(`${pTex([mo(sum.b, "y")])} = ${qTex(sum.c)}`)}.`,
      [
        { title: "Zahlen vor x vergleichen", text: `In I steht vor ${$("x")} die ${$(qTex(e1.a))}, in II die ${$(qTex(e2.a))}. Ich suche Faktoren, sodass dort Gegenzahlen stehen – und zwar mit möglichst kleinen Zahlen.` },
        { title: "Kleinstes gemeinsames Vielfaches", text: `Das kleinste gemeinsame Vielfache von ${$(qTex(abs(e1.a)))} und ${$(qTex(abs(e2.a)))} ist ${$(String(Math.abs(val(e1.a) * k1)))}. Ich brauche also ${$(String(Math.abs(val(e1.a) * k1)))} bei I und ${$(`-${Math.abs(val(e1.a) * k1)}`)} bei II.`, math: `${qTex(e1.a)} \\cdot ${k1} = ${val(e1.a) * k1} \\qquad ${qTex(e2.a)} \\cdot ${parTex(I(k2))} = ${-val(e1.a) * k1}` },
        ...workedAddition(e1, e2, I(k1), I(k2), "x", [Q(0), Q(0)], { prepOnly: true }),
      ],
    )],
  };
}

function additionLoesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { e1, e2, S } = retry(() => {
      const S = randS(rng);
      const onX = coin(rng), k = randInt(rng, 2, 5), o1 = nz(rng, -5, 5), o2 = nz(rng, -5, 5);
      const e1 = onX ? lin(k, o1, k * val(S[0]) + o1 * val(S[1])) : lin(o1, k, o1 * val(S[0]) + k * val(S[1]));
      const e2 = onX ? lin(-k, o2, -k * val(S[0]) + o2 * val(S[1])) : lin(o2, -k, o2 * val(S[0]) - k * val(S[1]));
      if (parallel(e1, e2) || Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 40) return null;
      return { e1, e2, S };
    });
    const sum = addLin(e1, e2);
    return {
      steps: [st2(
        "Löse mit dem Additionsverfahren und gib die Lösungsmenge an.",
        [sysTex([e1, e2]), pairSet(S)],
        `Vor ${eq(add(e1.a, e2.a), Q(0)) ? "x" : "y"} stehen in I ${de(eq(add(e1.a, e2.a), Q(0)) ? e1.a : e1.b)} und in II ${de(eq(add(e1.a, e2.a), Q(0)) ? e2.a : e2.b)}. Was bleibt nach dem Addieren stehen?`,
        `Addiere I und II: ${$(`${pTex(lhsPoly(sum))} = ${qTex(sum.c)}`)}. Löse das dann nach der übrigen Variablen auf.`,
        `I + II: ${$(`${pTex(lhsPoly(sum))} = ${qTex(sum.c)}`)}. Damit und durch Einsetzen in I: L = {${$(pairTex(S[0], S[1]))}}. Probe in II: ${$(`${substTex(e2, S[0], S[1])} = ${qTex(e2.c)}`)} ✓`,
        workedAddition(e1, e2, Q(1), Q(1), eq(add(e1.a, e2.a), Q(0)) ? "x" : "y", S),
      )],
    };
  }
  if (level === 2) {
    const { e1, e2, k, S } = retry(() => {
      const S = randS(rng);
      const c2 = nz(rng, -3, 3);
      const k = pick(rng, [2, 3, -2, -3, 4]);
      const c1 = -k * c2;
      const o1 = nz(rng, -5, 5), o2 = nz(rng, -4, 4);
      const e1 = lin(o1, c1, o1 * val(S[0]) + c1 * val(S[1])), e2 = lin(o2, c2, o2 * val(S[0]) + c2 * val(S[1]));
      if (parallel(e1, e2) || Math.abs(val(e1.c)) > 40 || Math.abs(val(e2.c)) > 30) return null;
      if (Math.abs(o1) === Math.abs(o2) || o1 % o2 === 0 || o2 % o1 === 0) return null;
      return { e1, e2, k, S };
    });
    const e2k = scaleLin(e2, k), sum = addLin(e1, e2k);
    return {
      steps: [st(
        "Löse mit dem Additionsverfahren so, dass y wegfällt, und gib die Lösungsmenge an.",
        [lgsTex([
          { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
          { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
          { name: "III", l: tgxy([mo(sum.a, "x")]), r: nn(sum.c), how: m`\cmd{}{\text{I} + \text{II} \cdot ${nn(k, { mistakes: [{ value: -k, message: "Achte auf das Vorzeichen: Die y-Glieder sollen sich aufheben." }] })}}` },
        ]), pairSet(S)],
        `In I steht vor y ${de(e1.b)}, in II ${de(e2.b)}. Womit multiplizierst du II für Gegenzahlen?`,
        `${$(`\\text{II} \\cdot ${parTex(I(k))}`)}: ${$(linTex(e2k))}; I + II′: ${$(`${pTex([mo(sum.a, "x")])} = ${qTex(sum.c)}`)}, x = ${de(S[0])}; einsetzen: y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}. Probe in I: ${$(`${substTex(e1, S[0], S[1])} = ${qTex(e1.c)}`)} ✓, in II: ${$(`${substTex(e2, S[0], S[1])} = ${qTex(e2.c)}`)} ✓`,
        workedAddition(e1, e2, Q(1), I(k), "y", S),
      )],
    };
  }
  // Stufe 3: Brüche oder Dezimalzahlen erst beseitigen
  const { e1, e2, F1, S, dec1 } = retry(() => {
    const S = randS(rng, -4, 6);
    const dec1 = coin(rng);
    // I mit Brüchen (Nenner 2, 3, 4) bzw. Dezimalzahlen (Zehntel)
    const d = dec1 ? 10 : pick(rng, [2, 3, 4, 6]);
    const A = nz(rng, -6, 6), B = nz(rng, -6, 6);
    const e1 = { a: Q(A, dec1 ? 10 : pick(rng, [1, d])), b: Q(B, d), c: Q(0) };
    e1.c = add(mul(e1.a, S[0]), mul(e1.b, S[1]));
    // kleinste Zahl, die alle Brüche beseitigt (Hauptnenner)
    const lcm = (p: number, q: number) => (p * q) / gcdN(p, q);
    const F1 = lcm(lcm(e1.a.d, e1.b.d), e1.c.d);
    if (F1 === 1) return null;
    if (dec1 && ![1, 2, 5, 10].includes(e1.c.d)) return null;
    const scaled = scaleLin(e1, F1);
    if (![scaled.a, scaled.b, scaled.c].every(isInt)) return null;
    if (isInt(e1.a) && isInt(e1.b)) return null;
    const e2 = linThrough(rng, S, 5);
    if (parallel(e1, e2) || Math.abs(val(scaled.c)) > 60) return null;
    return { e1, e2, F1, S, dec1 };
  });
  const sty = dec1 ? "dec" : "frac";
  const e1s = scaleLin(e1, F1);
  // y soll wegfallen: I′ · k1 + II · k2 mit möglichst kleinen ganzen Zahlen
  const g = gcdN(Math.abs(val(e1s.b)), Math.abs(val(e2.b)));
  let k1 = div(e2.b, I(g)), k2 = div(neg(e1s.b), I(g));
  if (k1.n < 0) { k1 = neg(k1); k2 = neg(k2); }
  const e1k = scaleLin(e1s, k1), e2k = scaleLin(e2, k2), sum = addLin(e1k, e2k);
  const factors = `${k1.n === 1 ? "I′" : `I′ · ${$(parTex(k1))}`} + ${k2.n === 1 ? "II" : `II · ${$(parTex(k2))}`}`;
  const extra = [
    k1.n === 1 ? "" : `I′ · ${$(parTex(k1))}: ${$(linTex(e1k))}. `,
    k2.n === 1 ? "" : `II · ${$(parTex(k2))}: ${$(linTex(e2k))}. `,
  ].join("");
  return {
    steps: [st(
      `Beseitige zuerst die ${dec1 ? "Dezimalzahlen" : "Brüche"} in I. Löse dann mit dem Additionsverfahren.`,
      [lgsTex([
        { name: "I", l: lhsTex(e1, sty), r: qTex(e1.c, sty) },
        { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
        { name: "I′", l: tgxy(lhsPoly(e1s)), r: nn(e1s.c), how: `I · ${F1}` },
      ]), pairSet(S)],
      `In I stehen ${$(lhsTex(e1, sty))} = ${$(qTex(e1.c, sty))}. Womit verschwinden die ${dec1 ? "Kommazahlen" : "Brüche"}?`,
      `I · ${F1}: ${$(linTex(e1s))}. ${extra}${factors}: ${$(`${pTex([mo(sum.a, "x")])} = ${qTex(sum.c)}`)}, x = ${de(S[0])}; einsetzen: y = ${de(S[1])}. L = {${$(pairTex(S[0], S[1]))}}. Probe in I: ${$(`${substTex(e1, S[0], S[1], sty)} = ${qTex(e1.c, sty)}`)} ✓`,
      [
        { title: `${dec1 ? "Dezimalzahlen" : "Brüche"} beseitigen`, text: `In I stehen ${dec1 ? "Dezimalzahlen" : "Brüche"}. Ich multipliziere beide Seiten mit ${$(String(F1))}${dec1 ? ", damit keine Kommazahlen mehr vorkommen" : ", dem Hauptnenner, damit alle Brüche verschwinden"}. Jedes Glied wird mit ${$(String(F1))} multipliziert, auch die rechte Seite.`, math: lgsTex([{ name: "I", l: lhsTex(e1, sty), r: qTex(e1.c, sty) }, { name: "I′", l: lhsTex(e1s), r: qTex(e1s.c), how: `I · ${F1}` }]).tex },
        ...workedAddition(e1s, e2, k1, k2, "y", S, { names: ["I′", "II"], scaled: ["I″", "II′"], probeE: [e1, "I"] }),
      ],
    )],
  };
}

interface Combo { ctx: string; A: [string, string]; B: [string, string]; intro: string; pA: number[]; pB: number[]; money: boolean; unit: string }
const COMBOS: Combo[] = [
  { ctx: "zoo", A: ["Kind", "Kinder"], B: ["Erwachsener", "Erwachsene"], intro: "Eintritt im Zoo", pA: [6, 7, 8, 9], pB: [12, 14, 15, 16], money: true, unit: "€" },
  { ctx: "baeckerei", A: ["Brötchen", "Brötchen"], B: ["Brezel", "Brezeln"], intro: "In der Bäckerei", pA: [0.4, 0.45, 0.5, 0.6], pB: [0.9, 1.1, 1.2], money: true, unit: "€" },
  { ctx: "eis", A: ["Kugel Eis", "Kugeln Eis"], B: ["Waffel", "Waffeln"], intro: "An der Eisdiele", pA: [1.5, 1.6, 1.8, 2], pB: [0.5, 0.8, 1], money: true, unit: "€" },
  { ctx: "schreibwaren", A: ["Heft", "Hefte"], B: ["Stift", "Stifte"], intro: "Im Schreibwarenladen", pA: [0.8, 1.2, 1.5], pB: [0.6, 1, 2.5], money: true, unit: "€" },
  { ctx: "pakete", A: ["kleines Paket", "kleine Pakete"], B: ["großes Paket", "große Pakete"], intro: "Auf der Paketwaage", pA: [2, 3, 4], pB: [5, 6, 8], money: false, unit: "kg" },
  { ctx: "obst", A: ["Apfel", "Äpfel"], B: ["Birne", "Birnen"], intro: "Auf dem Wochenmarkt", pA: [0.4, 0.5, 0.6], pB: [0.7, 0.8], money: true, unit: "€" },
];

function additionGeschickt(level: Level, rng: Rng): Draft {
  const c = pick(rng, COMBOS);
  const cnt = (n: number, w: [string, string]) => `${n} ${n === 1 ? w[0] : w[1]}`;
  const ask = (p: number, q: number) => `${cnt(p, c.A)} und ${cnt(q, c.B)}`;
  const { pA, pB, r1, r2, target, op, k } = retry(() => {
    const pA = pick(rng, c.pA), pB = pick(rng, c.pB);
    const r1: [number, number] = [randInt(rng, 1, 4), randInt(rng, 1, 4)], r2: [number, number] = [randInt(rng, 1, 4), randInt(rng, 1, 4)];
    if (r1[0] * r2[1] === r1[1] * r2[0]) return null;
    let target: [number, number], op: string, k = 1;
    if (level === 1) { target = [r1[0] + r2[0], r1[1] + r2[1]]; op = "I + II"; }
    else if (level === 2) {
      k = pick(rng, [2, 3]);
      if (coin(rng)) { target = [k * r1[0] + r2[0], k * r1[1] + r2[1]]; op = `${k} · I + II`; }
      else { target = [r1[0] + k * r2[0], r1[1] + k * r2[1]]; op = `I + ${k} · II`; }
    } else if (coin(rng)) {
      if (r2[0] <= r1[0] || r2[1] <= r1[1]) return null;
      target = [r2[0] - r1[0], r2[1] - r1[1]]; op = "II − I";
    } else {
      if (r1[0] <= r2[0] || r1[1] <= r2[1]) return null;
      target = [r1[0] - r2[0], r1[1] - r2[1]]; op = "I − II";
    }
    return { pA, pB, r1, r2, target, op, k };
  });
  const cents = (a: number, b: number) => Math.round((a * pA + b * pB) * 100) / 100;
  const T1 = cents(r1[0], r1[1]), T2 = cents(r2[0], r2[1]), TT = cents(target[0], target[1]);
  const fmt = (v: number) => (c.money ? euro(v) : `${de(v)} ${c.unit}`);
  const verb = c.money ? "kosten" : "wiegen";
  const ops = shuffle(rng, level === 2 ? ["I + II", `${k} · I + II`, `I + ${k} · II`, `${k} · I − II`] : ["I + II", "I − II", "II − I"]);
  const opIdx = ops.indexOf(op);
  const opMsgs: Record<number, string> = {};
  ops.forEach((o, i) => { if (i !== opIdx) opMsgs[i] = level === 3 && o === "I + II" ? "Addieren ergibt mehr Stück, als gefragt sind. Welche Angabe hat mehr – und um wie viel?" : "Rechne die Anzahlen dieser Kombination nach: Kommen genau die gesuchten Anzahlen heraus?"; });
  return {
    intro: [tx(`${c.intro}: ${ask(r1[0], r1[1])} ${verb} zusammen ${fmt(T1)} (I), ${ask(r2[0], r2[1])} ${verb} zusammen ${fmt(T2)} (II).`)],
    context: "kombinieren: " + c.ctx,
    steps: [st(
      `Wie viel ${verb} ${ask(target[0], target[1])} zusammen? Rechne ohne die Einzel${c.money ? "preise" : "gewichte"}.`,
      [
        { t: "table", head: [[""], [c.A[1]], [c.B[1]], [c.money ? "Preis" : "Gewicht"]], rows: [[["I"], [String(r1[0])], [String(r1[1])], [fmt(T1)]], [["II"], [String(r2[0])], [String(r2[1])], [fmt(T2)]]] },
        tx("Rechnung: ", selM(ops, opIdx, opMsgs), " ergibt ", nn(TT, c.money ? { money: true, signed: false } : { decimal: true, signed: false }), ` ${c.unit}.`),
      ],
      `In I stehen ${ask(r1[0], r1[1])}, in II ${ask(r2[0], r2[1])}. Welche Rechnung liefert ${target[0]} und ${target[1]}?`,
      `${op}: ${ask(target[0], target[1])} – ${op === "II − I" ? `${fmt(T2)} − ${fmt(T1)}` : op === "I − II" ? `${fmt(T1)} − ${fmt(T2)}` : op.startsWith("I +") && level === 2 ? `${fmt(T1)} + ${k} · ${fmt(T2)}` : level === 2 ? `${k} · ${fmt(T1)} + ${fmt(T2)}` : `${fmt(T1)} + ${fmt(T2)}`} = ${fmt(TT)}.`,
      (() => {
        const comb = (a: number, b: number, t: number, dec: boolean) => {
          const n = (v: number) => (!dec ? String(v) : c.money && !Number.isInteger(v) ? v.toFixed(2).replace(".", "{,}") : qTex(toQ(v), "dec"));
          if (op === "II − I") return `${n(b)} - ${n(a)} = ${n(t)}`;
          if (op === "I − II") return `${n(a)} - ${n(b)} = ${n(t)}`;
          if (op.startsWith("I +") && level === 2) return `${n(a)} + ${k} \\cdot ${n(b)} = ${n(t)}`;
          if (level === 2) return `${k} \\cdot ${n(a)} + ${n(b)} = ${n(t)}`;
          return `${n(a)} + ${n(b)} = ${n(t)}`;
        };
        const unit = c.money ? "€" : c.unit;
        return [
          { title: "Gesuchte Anzahlen", text: `Gesucht sind ${ask(target[0], target[1])}. In I stehen ${ask(r1[0], r1[1])}, in II ${ask(r2[0], r2[1])}.` },
          { title: "Kombination finden", text: `Ich suche eine Rechnung mit I und II, bei der für beide Sorten genau die gesuchten Anzahlen herauskommen. Das klappt mit ${$(`\\text{${op.replace(/·/g, "\\cdot")}}`.replace("\\text{", "\\mathrm{"))}.`.replace("$\mathrm{", "$\mathrm{"), math: `\\begin{aligned}\\text{${c.A[1]}: } & ${comb(r1[0], r2[0], target[0], false)} \\\\ \\text{${c.B[1]}: } & ${comb(r1[1], r2[1], target[1], false)}\\end{aligned}` },
          { title: "Dieselbe Rechnung mit den Gesamtwerten", text: `Was für die Anzahlen gilt, gilt auch für die Gesamtwerte. Ich muss die Einzel${c.money ? "preise" : "gewichte"} gar nicht kennen.`, math: `${comb(T1, T2, TT, true)}\\;\\text{${unit}}` },
          { title: "Ergebnis", text: `${ask(target[0], target[1])} ${verb} zusammen **${fmt(TT)}**.` },
        ] as WorkedLine[];
      })(),
    )],
  };
}

// ===========================================================================
// 5.4 Sonderfälle

/** Gleichungssystem mit gewünschter Lösungsart (ganzzahlig, ax + by = c) */
function kindSystem(rng: Rng, kind: Kind): { e1: Lin; e2: Lin; S?: [Q, Q] } {
  return retry(() => {
    const S = randS(rng, -4, 5);
    const e1 = linThrough(rng, S, 5);
    if (Math.abs(val(e1.c)) > 30 || gcdN(gcdN(Math.abs(val(e1.a)), Math.abs(val(e1.b))), Math.abs(val(e1.c))) > 1) return null;
    if (kind === "one") {
      const e2 = linThrough(rng, S, 5);
      if (parallel(e1, e2) || Math.abs(val(e2.c)) > 30) return null;
      return { e1, e2, S };
    }
    const k = pick(rng, [2, 3, -1, -2]);
    const e2 = scaleLin(e1, k);
    if (kind === "none") e2.c = add(e2.c, I(nz(rng, -5, 5)));
    return { e1, e2 };
  });
}

function sonderfallErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = pick(rng, ["one", "none", "all", "one", "none", "all"] as Kind[]);
    const a = nz(rng, -9, 9), b = randInt(rng, 2, 9);
    const stmt = kind === "none" ? pick(rng, [`0 = ${qTex(I(a))}`, `${b} = ${qTex(I(b + a))}`, `0x = ${qTex(I(a))}`]) : kind === "all" ? pick(rng, ["0 = 0", `${b} = ${b}`, "0x = 0"]) : pick(rng, [`x = ${qTex(I(a))}`, "x = 0", `${b}y = ${qTex(I(a * b))}`, "0 = x", `y = ${qTex(I(a))}`]);
    const isZeroVar = /^(x = 0|0 = x)$/.test(stmt);
    return {
      steps: [st(
        `Beim Lösen eines Gleichungssystems entsteht am Ende die Zeile ${$(stmt)}. Wie viele Lösungen hat das System?`,
        [choiceFixed(SOLNAMES, kindIndex(kind), kind === "one" ? { 1: isZeroVar ? "x = 0 ist eine ganz normale Lösung: x hat den Wert 0." : "Hier steht noch eine Variable – daraus lässt sich ihr Wert bestimmen.", 2: "Die Variable hat genau einen Wert." } : kind === "none" ? { 0: "Links und rechts stehen verschiedene Zahlen, die Variable ist weg – das ist eine falsche Aussage.", 2: "Die Aussage ist falsch – kein Zahlenpaar macht sie wahr." } : { 0: "Die Variable ist weg und die Aussage ist immer wahr.", 1: "Die Aussage ist wahr – sie gilt für jedes Zahlenpaar der Geraden." })],
        kind === "one"
          ? `In der Zeile steht ${$(stmt)}. Ist der Wert der Variablen damit eindeutig festgelegt?`
          : `In der Zeile steht ${$(stmt)}. Ist die Variable weggefallen und die Aussage wahr oder falsch?`,
        kind === "one" ? `${$(stmt)} legt den Wert der Variablen fest – genau eine Lösung.` : kind === "none" ? `${$(stmt)} ist eine falsche Aussage – keine Lösung (parallele Geraden).` : `${$(stmt)} ist immer wahr – unendlich viele Lösungen (identische Geraden).`,
        [
          { title: "Die Zeile ansehen", text: kind === "one" ? `In ${$(stmt)} steht noch eine Variable. Daraus kann ich ihren Wert bestimmen.` : `In ${$(stmt)} ist keine Variable mehr übrig (auch ${$("0x")} ist immer 0). Es steht nur noch eine Aussage über Zahlen da.`, math: stmt },
          (() => {
            if (kind !== "one") return { title: "Aussage prüfen", text: kind === "none" ? "Links und rechts stehen verschiedene Zahlen. Die Aussage ist **falsch**." : "Links und rechts stehen dieselben Zahlen. Die Aussage ist **wahr**." };
            const mm = stmt.match(/^(?:(\d+))?([xy]) = (-?\d+)$/);
            const vr = mm ? mm[2] : "x", cf = mm && mm[1] ? Number(mm[1]) : 1, rhs = mm ? Number(mm[3]) : 0;
            return { title: "Wert bestimmen", text: cf === 1 ? `Die Zeile sagt direkt, welchen Wert ${$(vr)} hat. Die Variable ist nicht weggefallen, ihr Wert ist festgelegt.` : `Ich teile durch ${$(String(cf))}, dann steht ${$(vr)} allein. Die Variable ist nicht weggefallen, ihr Wert ist festgelegt.`, math: cf === 1 ? `${vr} = ${rhs}` : chainTex([{ l: stmt.split(" = ")[0], r: String(rhs), cmd: [":", String(cf)] }, { l: vr, r: String(rhs / cf) }]).tex };
          })(),
          workedKindConclusion(kind, "Die Rechnung endet so."),
        ],
      )],
    };
  }
  const kind: Kind = level === 2 ? pick(rng, ["none", "all", "none", "all", "one"] as Kind[]) : pick(rng, ["one", "none", "all"] as Kind[]);
  if (level === 2) {
    const [f1, f2] = kindPair(rng, kind, true);
    const r2 = kind === "all" || coin(rng) ? swapRhs(f2) : yRhsTex(f2);
    // I = II, dann | − m2 x
    const dm = sub(f1.m, f2.m);
    const lPoly: Poly = [mo(dm, "x"), mo(f1.n)];
    const cmd: [string, string] = [f2.m.n > 0 ? "-" : "+", pTex([mo(abs(f2.m), "x")])];
    return {
      steps: [st2(
        "Löse durch Gleichsetzen. Wie viele Lösungen hat das System?",
        [lgsTex([{ name: "I", l: "y", r: yRhsTex(f1) }, { name: "II", l: "y", r: r2 }]), lgsTex([
          { name: "III", l: yRhsTex(f1), r: r2, how: "I = II" },
          { name: "", l: tgxy(lPoly), r: tgxy([mo(f2.n)]), how: m`\cmd{${cmd[0]}}{${cmd[1]}}` },
        ]), choiceFixed(SOLNAMES, kindIndex(kind), ANZ_MSG[kind])],
        `Setze ${$(yRhsTex(f1))} = ${$(r2)}. Fällt x nach dem ${cmd[0] === "-" ? "Abziehen" : "Addieren"} weg?`,
        `Beim Hinüberbringen wechselt das x-Glied sein Vorzeichen: aus ${$(cv(f2.m, "x"))} wird ${$(cv(neg(f2.m), "x"))}.`,
        `${$(`${pTex(lPoly)} = ${qTex(f2.n)}`)} – ${kind === "one" ? "x bleibt stehen: genau eine Lösung." : kind === "none" ? "x fällt weg, die Aussage ist falsch: keine Lösung." : "x fällt weg, die Aussage ist wahr: unendlich viele Lösungen."}`,
        (() => {
          const xs = kind === "one" ? div(sub(f2.n, f1.n), dm) : null;
          return [
            { title: "Gleichsetzen", text: "Beide Gleichungen sagen, was y ist. Also sind die rechten Seiten gleich.", math: `${yRhsTex(f1)} = ${yRhsTex(f2)}` },
            { title: `${cmd[0] === "-" ? "Abziehen" : "Addieren"} auf beiden Seiten`, text: `Ich rechne auf beiden Seiten ${$(`${cmd[0]} ${cmd[1]}`)}, damit die x-Glieder auf einer Seite zusammenkommen.`, math: chainTex([{ l: yRhsTex(f1), r: yRhsTex(f2), cmd }, { l: pTex(lPoly), r: qTex(f2.n) }]).tex },
            kind === "one"
              ? { title: "Nach x auflösen", text: `${$("x")} bleibt stehen. Ich bringe die Zahl auf die andere Seite und teile durch ${$(qTex(dm))}.`, math: chainTex([{ l: pTex([mo(dm, "x")]), r: qTex(sub(f2.n, f1.n)), cmd: [":", parTex(dm)] }, { l: "x", r: qTex(xs!) }]).tex }
              : { title: "Aussage prüfen", text: `Auf der linken Seite fällt ${$("x")} weg (${$(`${qTex(f1.m)} - ${parTex(f2.m)} = 0`)}). Es bleibt die Aussage ${$(`${qTex(f1.n)} = ${qTex(f2.n)}`)}: ${kind === "none" ? "sie ist **falsch**" : "sie ist **wahr**"}.`, math: `${qTex(f1.n)} ${kind === "none" ? "\\neq" : "="} ${qTex(f2.n)}` },
            workedKindConclusion(kind, kind === "one" ? "x hat einen festen Wert." : "x ist weggefallen."),
          ];
        })(),
      )],
    };
  }
  const { e1, e2 } = kindSystem(rng, kind);
  // x fällt weg: I · f1 + II · f2 mit ganzen Zahlen (möglichst klein)
  const a1 = val(e1.a), a2 = val(e2.a), g = gcdN(Math.abs(a1), Math.abs(a2));
  let f1 = a2 / g, f2 = -a1 / g;
  if (f1 < 0) { f1 = -f1; f2 = -f2; }
  const sum = addLin(scaleLin(e1, f1), scaleLin(e2, f2));
  const term = (f: number, name: string) => (f === 1 ? name : `${name} · ${f < 0 ? `(−${-f})` : f}`);
  const howText = `${term(f1, "I")} + ${term(f2, "II")}`;
  return {
    steps: [st(
      "Löse mit dem Additionsverfahren. Wie viele Lösungen hat das System?",
      [lgsTex([
        { name: "I", l: lhsTex(e1), r: qTex(e1.c) },
        { name: "II", l: lhsTex(e2), r: qTex(e2.c) },
        { name: "III", l: tgxy([mo(sum.b, "y")], [], !isInt(sum.b)), r: nn(sum.c, isInt(sum.c) ? {} : { decimal: true }), how: howText },
      ]), choiceFixed(SOLNAMES, kindIndex(kind), ANZ_MSG[kind])],
      `In I steht vor x ${de(e1.a)}, in II ${de(e2.a)}. Womit machst du daraus Gegenzahlen?`,
      `III: ${$(`${pTex([mo(sum.b, "y")])} = ${qTex(sum.c)}`)} – ${kind === "one" ? "y bleibt stehen: genau eine Lösung." : kind === "none" ? "alle Variablen fallen weg, die Aussage ist falsch: keine Lösung." : "alle Variablen fallen weg, die Aussage ist wahr: unendlich viele Lösungen."}`,
      [
        ...workedAddition(e1, e2, I(f1), I(f2), "x", [Q(0), Q(0)], { prepOnly: true }).map((l) => (l.title === "Gleichungen addieren" ? { ...l, text: `Ich addiere ${term(f1, "I") === "I" ? "I" : "I′"} und ${term(f2, "II") === "II" ? "II" : "II′"}, Glied für Glied. Die x-Glieder heben sich auf.` } : l)),
        kind === "one"
          ? { title: "y bestimmen", text: `${$("y")} bleibt stehen, die Gleichung hat einen eindeutigen Wert für ${$("y")}.`, math: val(sum.b) === 1 ? `y = ${qTex(sum.c)}` : chainTex([{ l: pTex([mo(sum.b, "y")]), r: qTex(sum.c), cmd: [":", parTex(sum.b)] }, { l: "y", r: qTex(div(sum.c, sum.b)) }]).tex }
          : { title: "Aussage prüfen", text: `Auch das y-Glied ist weggefallen: Es bleibt die Aussage ${$(`0 = ${qTex(sum.c)}`)}. Sie ist ${kind === "none" ? "**falsch**" : "**wahr**"}.`, math: `0 ${kind === "none" ? "\\neq" : "="} ${qTex(sum.c)}` },
        workedKindConclusion(kind, kind === "one" ? "y hat einen festen Wert." : "Beide Variablen sind weggefallen."),
      ],
    )],
  };
}

function sonderfallLoesungsmenge(level: Level, rng: Rng): Draft {
  const r = rng();
  const kind: Kind = level === 1 ? (r < 0.75 ? "none" : "one") : level === 2 ? (r < 0.7 ? "all" : r < 0.85 ? "none" : "one") : pick(rng, ["one", "none", "all"] as Kind[]);
  let show: Content;
  let f1: YForm;
  let f2w: YForm | null = null;
  let eW: Lin[] = [];
  let g2: Lin | null = null;
  let S: [Q, Q] | null = null;
  if (level < 3) {
    const pair = retry(() => {
      const p = kindPair(rng, kind);
      // Geraden-Antwort: m und b ≠ 0 (ein Feld mit 0 bliebe bei „Lösung zeigen“ leer)
      if (kind === "all" && p[0].n.n === 0) return null;
      return kind === "one" && !isInt(div(sub(p[1].n, p[0].n), sub(p[0].m, p[1].m))) ? null : p;
    });
    f1 = pair[0];
    f2w = pair[1];
    if (kind === "one") { const x = div(sub(pair[1].n, pair[0].n), sub(pair[0].m, pair[1].m)); S = [x, add(mul(pair[0].m, x), pair[0].n)]; }
    // Stufe 2: bei „unendlich viele“ die zweite Gleichung als Vielfaches in der Form ax + by = c
    if (level === 2) g2 = generalOf(rng, pair[1]);
    show = level === 2 ? sysTex([pair[0], g2!]) : sysTex(pair);
  } else {
    const term = (q: Q) => [1, 2, 4, 5, 10].includes(q.d);
    const sys = retry(() => {
      const s = kindSystem(rng, kind);
      if (eq(s.e1.b, Q(0))) return null;
      const f = yOfLin(s.e1);
      // Geraden-Antwort nur mit abbrechenden Dezimalzahlen (m und b werden als Dezimalzahl eingegeben)
      if (kind === "all" && (f.n.n === 0 || f.m.n === 0 || !term(f.m) || !term(f.n))) return null;
      return s;
    });
    f1 = yOfLin(sys.e1);
    f2w = yOfLin(sys.e2);
    eW = [sys.e1, sys.e2];
    S = sys.S ?? null;
    show = sysTex([sys.e1, sys.e2]);
  }
  const answer = kind === "one" ? S! : kind === "none" ? "none" as const : f1;
  const bPartOf = (b: Q) => eq(b, I(1)) ? "." : eq(b, I(-1)) ? ". Ändere danach die Vorzeichen." : `. Teile danach durch ${de(b)}.`;
  const retryStep = level === 2
    ? `Beim Umstellen von II wechselt das x-Glied sein Vorzeichen: aus ${$(cv(g2!.a, "x"))} wird ${$(cv(neg(g2!.a), "x"))}${bPartOf(g2!.b)}`
    : level === 3
      ? `Beim Umstellen von I wechselt das x-Glied sein Vorzeichen: aus ${$(cv(eW[0].a, "x"))} wird ${$(cv(neg(eW[0].a), "x"))}${bPartOf(eW[0].b)}`
      : undefined;
  return {
    steps: [{
      ...st(
      "Löse das Gleichungssystem und gib die Lösungsmenge an (Zahlen als Dezimalzahlen).",
      [show, pairSet(answer, { decimal: true })],
      level === 1
        ? `Vergleiche die Steigungen ${$(qTex(f1.m))} und ${$(qTex(f2w!.m))}. Was bedeutet das für die Geraden?`
        : level === 2
          ? `Stelle ${$(linTex(g2!))} nach y um. Welche Steigung bekommst du?`
          : `Stelle ${$(linTex(eW[0]))} und ${$(linTex(eW[1]))} nach y um. Was steht vor x?`,
      kind === "one" ? `Genau ein Schnittpunkt: L = {${$(pairTex(S![0], S![1]))}}` : kind === "none" ? "Beim Rechnen entsteht eine falsche Aussage (parallele Geraden): L = { }" : `Beide Gleichungen beschreiben dieselbe Gerade ${$(yTex(f1))}: ${$(`L = \\{(x \\mid y) \\mid ${yTex(f1)}\\}`)}`,
      (() => {
        const pre: WorkedLine[] = level === 2 ? [workedToY(g2!, "Ich stelle die zweite Gleichung nach y um, damit ich die Geraden vergleichen kann.")] : level === 3 ? [{ ...workedToY(eW[0]), title: "I nach y umstellen" }, { ...workedToY(eW[1]), title: "II nach y umstellen" }] : [];
        const f2 = f2w!;
        if (kind === "one") {
          return [...pre, ...(level === 3 ? workedSolveAuto(eW[0], eW[1], S!) : workedEquate(f1, f2, S!))];
        }
        return [
          ...pre,
          ...workedAnzahl(kind, f1, f2),
          kind === "none"
            ? { title: "Lösungsmenge", text: "Es gibt kein Zahlenpaar, das beide Gleichungen erfüllt. Die Lösungsmenge ist leer.", math: "L = \\{\\ \\}" }
            : { title: "Lösungsmenge", text: `Alle Punkte der Geraden ${$(yTex(f1))} sind Lösungen. Ich notiere die Gleichung der Geraden mit Steigung und y-Achsenabschnitt als Dezimalzahlen: ${$(`m = ${qTex(f1.m, "dec")}`)}, ${$(`n = ${qTex(f1.n, "dec")}`)}.`, math: `L = \\{(x \\mid y) \\mid y = ${polyTexDec(f1)}\\}` },
        ];
      })(),
      ),
      ...(retryStep ? { hintRetry: retryStep } : {}),
    }],
  };
}

function sonderfallBilden(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const e1 = retry(() => {
      const a = nz(rng, -5, 6), b = randInt(rng, 1, 5), c = randInt(rng, -12, 15);
      if (gcdN(gcdN(Math.abs(a), b), Math.abs(c)) > 1 || c === 0) return null;
      return lin(a, b, c);
    });
    const k = level === 1 ? pick(rng, [2, 3, 4]) : pick(rng, [2, 3, -2]);
    const kb = val(e1.b) * k, kc = val(e1.c) * k, ka = val(e1.a) * k;
    const kS = k < 0 ? `(${de(k)})` : de(k);
    const bGap = nn(kb, { mistakes: [{ value: val(e1.b), message: `Die Zahl vor x wurde mit ${kS} multipliziert – das gilt auch für die Zahl vor y.` }] });
    const cGap = level === 1
      ? nn(kc, { mistakes: [{ value: val(e1.c), message: `Auch die rechte Seite muss mit ${kS} multipliziert werden.` }] })
      : nn(kc + (kc > 0 ? 1 : -1), { accept: `x != ${kc}`, mistakes: [{ value: kc, message: "Dann wären die Gleichungen Vielfache voneinander – das gibt unendlich viele Lösungen." }] });
    const target = level === 1 ? "unendlich viele Lösungen" : "keine Lösung";
    return {
      steps: [st(
        `Ergänze II so, dass das Gleichungssystem ${target} hat.`,
        [lgsTex([{ name: "I", l: lhsTex(e1), r: qTex(e1.c) }, { name: "II", l: m`${qTex(I(ka))}x + ${bGap}y`, r: cGap }])],
        level === 1
          ? `In I steht vor x ${de(e1.a)}, in II ${de(I(ka))}. Womit wurde I multipliziert?`
          : `In II steht vor x ${de(I(ka))}, in I ${de(e1.a)}. Welcher Faktor verbindet die beiden Zahlen?`,
        level === 1 ? `II = I · ${kS}: ${$(`${qTex(I(ka))}x + ${kb}y = ${qTex(I(kc))}`)}.` : `Vor y muss ${de(kb)} stehen (I · ${kS}), rechts aber nicht ${de(kc)} – z. B. ${de(kc + (kc > 0 ? 1 : -1))}.`,
        level === 1
          ? [
              { title: "Zusammenhang erkennen", text: `Unendlich viele Lösungen gibt es, wenn beide Gleichungen dieselbe Gerade beschreiben. Dann ist II ein Vielfaches von I. Vor ${$("x")} steht in I die ${$(qTex(e1.a))}, in II die ${$(qTex(I(ka)))}: Es wurde mit ${$(kS)} multipliziert.`, math: `${qTex(e1.a)} \\cdot ${kS} = ${ka}` },
              { title: "Faktor auf alle Glieder anwenden", text: `Mit demselben Faktor ${$(kS)} multipliziere ich auch die Zahl vor ${$("y")} und die rechte Seite.`, math: `${qTex(e1.b)} \\cdot ${kS} = ${kb} \\qquad ${qTex(e1.c)} \\cdot ${kS} = ${kc}` },
              { title: "Gleichung II", text: "So sieht II aus. Beide Gleichungen haben dieselben Lösungen.", math: lgsTex([{ name: "I", l: lhsTex(e1), r: qTex(e1.c) }, { name: "II", l: `${qTex(I(ka))}x + ${kb}y`.replace("+ -", "- "), r: String(kc), how: `I · ${kS}` }]).tex },
            ]
          : [
              { title: "Zusammenhang erkennen", text: `Keine Lösung gibt es, wenn die Geraden parallel sind: gleiche Steigung, aber verschiedene Lage. Die Gleichungen müssen sich also in den linken Seiten wie ein Vielfaches verhalten, rechts aber nicht.` },
              { title: "Linke Seite ergänzen", text: `Vor ${$("x")} steht in II die ${$(qTex(I(ka)))} – das ist ${$(qTex(e1.a))} mal ${$(kS)}. Damit die Steigung gleich bleibt, muss auch die Zahl vor ${$("y")} mit ${$(kS)} multipliziert werden.`, math: `${qTex(e1.b)} \\cdot ${kS} = ${kb}` },
              { title: "Rechte Seite ändern", text: `Das Vielfache wäre ${$(`${qTex(e1.c)} \\cdot ${kS} = ${kc}`)}. Würde ich genau ${$(String(kc))} schreiben, wäre es dieselbe Gerade (unendlich viele Lösungen). Ich wähle deshalb eine andere Zahl, zum Beispiel ${$(String(kc + (kc > 0 ? 1 : -1)))}.`, math: `${kc} \\neq ${kc + (kc > 0 ? 1 : -1)}` },
              { title: "Gleichung II", text: "Die Geraden sind parallel und haben keinen gemeinsamen Punkt.", math: lgsTex([{ name: "I", l: lhsTex(e1), r: qTex(e1.c) }, { name: "II", l: `${qTex(I(ka))}x + ${kb}y`.replace("+ -", "- "), r: String(kc + (kc > 0 ? 1 : -1)) }]).tex },
            ],
      )],
    };
  }
  // Stufe 3: vorgegebene Lösung erzwingen
  const { e1, S, b2, c2, a2 } = retry(() => {
    const S = P(nz(rng, -4, 5), randInt(rng, -4, 5));
    const e1 = linThrough(rng, S, 5);
    const b2 = nz(rng, -5, 5);
    const a2 = nz(rng, -6, 6);
    const e2 = lin(a2, b2, a2 * val(S[0]) + b2 * val(S[1]));
    if (parallel(e1, e2) || Math.abs(val(e2.c)) > 40 || Math.abs(val(e1.c)) > 40) return null;
    return { e1, S, a2, b2, c2: e2.c };
  });
  const aGap = nn(a2, { mistakes: [{ value: -a2, message: "Prüfe dein Vorzeichen durch Einsetzen." }] });
  const restTerm = mul(I(b2), S[1]);
  const bildenRetry = eq(restTerm, I(a2))
    ? undefined
    : `Setze das Paar in II ein: ${$(`${qTex(I(b2))} \\cdot ${parTex(S[1])} = ${qTex(restTerm)}`)}. Dann bringst du das y-Glied auf die andere Seite.`;
  return {
    steps: [{
      ...st(
      `Ergänze II so, dass ${$(pairTex(S[0], S[1]))} die einzige Lösung des Gleichungssystems ist.`,
      [lgsTex([{ name: "I", l: lhsTex(e1), r: qTex(e1.c) }, { name: "II", l: m`${aGap}x ${b2 < 0 ? "-" : "+"} ${Math.abs(b2) === 1 ? "" : Math.abs(b2)}y`, r: qTex(c2) }])],
      `Setze ${$(pairTex(S[0], S[1]))} in II ein und berechne das y-Glied. Wie viel bleibt für die Zahl vor x?`,
      `${$(`\\square \\cdot ${parTex(S[0])} ${b2 < 0 ? "-" : "+"} ${Math.abs(b2)} \\cdot ${parTex(S[1])} = ${qTex(c2)}`)} ergibt ${de(a2)}. Die Geraden sind nicht parallel, also gibt es genau diese eine Lösung.`,
      (() => {
        const rest = b2 * val(S[1]);
        return [
          { title: "Paar einsetzen", text: `${$(pairTex(S[0], S[1]))} soll Lösung sein, muss also auch II erfüllen. Ich schreibe die gesuchte Zahl als ${$("a")} und setze ${$(`x = ${qTex(S[0])}`)} und ${$(`y = ${qTex(S[1])}`)} ein.`, math: `a \\cdot ${parTex(S[0])} ${b2 < 0 ? "-" : "+"} ${Math.abs(b2)} \\cdot ${parTex(S[1])} = ${qTex(c2)}` },
          { title: "Nach a auflösen", text: "Ich rechne das y-Glied aus, bringe es auf die andere Seite und teile durch die Zahl vor a.", math: chainTex([{ l: `a \\cdot ${parTex(S[0])} ${rest < 0 ? "-" : "+"} ${Math.abs(rest)}`, r: qTex(c2), cmd: [rest > 0 ? "-" : "+", String(Math.abs(rest))] }, { l: `a \\cdot ${parTex(S[0])}`, r: String(val(c2) - rest), cmd: [":", parTex(S[0])] }, { l: "a", r: String(a2) }]).tex },
          { title: "Genau eine Lösung", text: `II lautet jetzt ${$(`${a2}x ${b2 < 0 ? "-" : "+"} ${Math.abs(b2) === 1 ? "" : Math.abs(b2)}y = ${qTex(c2)}`)}. Weil die Geraden nicht parallel sind (verschiedene Steigungen), ist ${$(pairTex(S[0], S[1]))} die **einzige** Lösung.` },
        ] as WorkedLine[];
      })(),
      ),
      ...(bildenRetry ? { hintRetry: bildenRetry } : {}),
    }],
  };
}

function sonderfallLage(level: Level, rng: Rng): Draft {
  const kinds: Kind[] = shuffle(rng, ["one", "none", "all"]);
  const details = kinds.map((kind): { text: string; f1: YForm; f2: YForm; pre: WorkedLine[] } => {
    if (level === 1) { const [f1, f2] = kindPair(rng, kind, true); return { text: `${$(yTex(f1))} und ${$(`y = ${kind === "all" ? swapRhs(f2) : yRhsTex(f2)}`)}`, f1, f2, pre: [] }; }
    if (level === 2) {
      const [f1, f2] = kindPair(rng, kind);
      const g = generalOf(rng, f2);
      return { text: `${$(yTex(f1))} und ${$(linTex(g))}`, f1, f2, pre: [workedToY(g, "Ich stelle die zweite Gleichung nach y um, damit ich Steigung und y-Achsenabschnitt vergleichen kann.")] };
    }
    const { e1, e2 } = kindSystem(rng, kind);
    return { text: `${$(linTex(e1))} und ${$(linTex(e2))}`, f1: yOfLin(e1), f2: yOfLin(e2), pre: [workedToY(e1, "Ich stelle die erste Gleichung nach y um."), workedToY(e2, "Ich stelle die zweite Gleichung nach y um.")] };
  });
  const systems = details.map((d) => d.text);
  const card = (kind: Kind): Content => kind === "one"
    ? linesCard([{ f: yf(1, 1) }, { f: yf(-1, 2), color: "coral", dashed: true }], 4)
    : kind === "none" ? linesCard([{ f: yf(Q(1, 2), 2) }, { f: yf(Q(1, 2), -1), color: "coral", dashed: true }], 4)
      : linesCard([{ f: yf(-1, 1) }, { f: yf(-1, 1), color: "coral", dashed: true }], 4);
  const rightKinds: Kind[] = shuffle(rng, ["one", "none", "all"]);
  const right = ["A", "B", "C"];
  const answer = kinds.map((k) => rightKinds.indexOf(k));
  const mistakes = kinds.flatMap((k, li) => rightKinds.map((rk, ri) => ({ left: li, right: ri, rk, k }))).filter((x) => x.rk !== x.k).map((x) => ({
    left: x.left, right: x.right,
    // Hinweis zur gewählten Karte, ohne die richtige Lage zu nennen
    message: x.rk === "one" ? "Schneiden können sich zwei Geraden nur, wenn ihre Steigungen verschieden sind. Vergleiche die Steigungen."
      : x.rk === "none" ? "Parallel heißt: gleiche Steigung, aber verschiedene y-Achsenabschnitte. Vergleiche beides."
        : "Aufeinander liegen die Geraden nur, wenn Steigung und y-Achsenabschnitt übereinstimmen. Vergleiche beides.",
  }));
  return {
    steps: [st(
      "Ordne jedem Gleichungssystem die Lage der Geraden zu.",
      [{ t: "match", left: systems, right, answer, rightCards: rightKinds.map(card), mistakes }],
      level === 3
        ? `Vergleiche in System 1 ${systems[0]}. Sind die linken Seiten Vielfache voneinander?`
        : `Vergleiche in System 1 die Steigungen ${$(qTex(details[0].f1.m))} und ${$(qTex(details[0].f2.m))}. Sind sie gleich?`,
      kinds.map((k, i) => `${i + 1}: ${k === "one" ? "schneiden sich" : k === "none" ? "parallel" : "identisch"}`).join("; "),
      [
        ...details.flatMap((d, i): WorkedLine[] => [
          ...d.pre.map((l) => ({ ...l, title: `System ${i + 1}: ${l.title}` })),
          {
            title: `System ${i + 1} vergleichen`,
            text: eq(d.f1.m, d.f2.m)
              ? (eq(d.f1.n, d.f2.n) ? "Steigung **und** y-Achsenabschnitt sind gleich: Die Geraden liegen aufeinander." : "Die Steigungen sind gleich, die y-Achsenabschnitte verschieden: Die Geraden sind parallel.")
              : "Die Steigungen sind verschieden: Die Geraden schneiden sich in einem Punkt.",
            math: `m_1 = ${qTex(d.f1.m)},\\; n_1 = ${qTex(d.f1.n)} \\qquad m_2 = ${qTex(d.f2.m)},\\; n_2 = ${qTex(d.f2.n)}`,
          },
        ]),
        { title: "Zuordnen", text: `Jetzt ordne ich die Karten zu: ${kinds.map((k, i) => `System ${i + 1} gehört zur Karte ${right[rightKinds.indexOf(k)]} (${k === "one" ? "Geraden schneiden sich" : k === "none" ? "Geraden parallel" : "Geraden liegen aufeinander"})`).join("; ")}.` },
      ],
    )],
  };
}

// ===========================================================================

export const k8LgsBlocks: BlockDef[] = [
  { id: "lgs-paar-pruefen", levels: ALL, generate: paarPruefen },
  { id: "lgs-paare-finden", levels: ALL, generate: paareFinden },
  { id: "lgs-nach-y", levels: ALL, generate: nachY },
  { id: "lgs-gerade", levels: ALL, generate: gerade },
  { id: "lgs-sachgleichung", levels: ALL, generate: sachgleichung },
  { id: "lgs-natuerliche-loesungen", levels: ALL, generate: natuerlich },
  { id: "lgs-system-pruefen", levels: ALL, generate: systemPruefen },
  { id: "lgs-aufstellen", levels: ALL, generate: aufstellen },
  { id: "lgs-grafisch", levels: ALL, generate: grafisch },
  { id: "lgs-grafisch-anzahl", levels: ALL, generate: grafischAnzahl },
  { id: "lgs-probieren", levels: ALL, generate: probieren },
  { id: "lgs-tarifvergleich", levels: ALL, generate: tarifvergleich },
  { id: "lgs-gleichsetzen", levels: ALL, generate: gleichsetzen },
  { id: "lgs-einsetzen", levels: ALL, generate: einsetzen },
  { id: "lgs-umstellen-waehlen", levels: ALL, generate: umstellenWaehlen },
  { id: "lgs-verfahren-waehlen", levels: ALL, generate: verfahrenWaehlen },
  { id: "lgs-probe", levels: ALL, generate: probe },
  { id: "lgs-fehler", levels: ALL, generate: fehler },
  { id: "lgs-sachaufgabe", levels: ALL, generate: sachaufgabe },
  { id: "lgs-addition-direkt", levels: ALL, generate: additionDirekt },
  { id: "lgs-addition-vorbereiten", levels: ALL, generate: additionVorbereiten },
  { id: "lgs-addition-loesen", levels: ALL, generate: additionLoesen },
  { id: "lgs-addition-geschickt", levels: ALL, generate: additionGeschickt },
  { id: "lgs-sonderfall-erkennen", levels: ALL, generate: sonderfallErkennen },
  { id: "lgs-sonderfall-loesungsmenge", levels: ALL, generate: sonderfallLoesungsmenge },
  { id: "lgs-sonderfall-bilden", levels: ALL, generate: sonderfallBilden },
  { id: "lgs-sonderfall-lage", levels: ALL, generate: sonderfallLage },
];

