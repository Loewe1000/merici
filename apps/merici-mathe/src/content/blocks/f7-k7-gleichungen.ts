// Klasse 7 · Kapitel 7 Gleichungen (7.1–7.7, Streifzug Termjagd)
// Siehe docs/AUFGABEN-LEITFADEN.md. Terme als Termlücke (Prüfung durch Einsetzen, Formanforderung „combined“ beim
// Zusammenfassen), Umformungsketten als Tabelle: je Zeile Rechenbefehl hinter dem Strich (Rechenzeichen wählen + Zahl
// oder Term) und die neue Gleichung (zwei Termlücken). Zahlen intern exakt als Brüche (util-f7-k3b).
// Verhältnisgleichungen in der Schreibweise „x : 12 = 3 : 4“ (Brüche mit Variable gehen inzwischen als Formel, siehe math.ts).
// Pilot Formelsatz (7.4/7.5): Umformungsketten sind Formeln (MathML) mit ausgerichteten „=“, Rechenbefehl hinter dem Strich
// und Lücken in der Formel; Lösungswege mit echten Brüchen (workedCmd/workedSolve in util-f7-k7).

import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Rng, SelectGap, Step, TermGap, WorkedLine } from "../types";
import { chainTex, m, plainToTex } from "@schule/luecken/src/content/math";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { backwardText, buildOpChain, chainValues } from "./util-opchain";
import {
  add, applyCmd, block, chain, chainRow, choice, choiceH, cmdChoice, cmdFields, detourOf, cmdN, cmdS, cmdT, type Cmd, coin, collect, cst, div, type Draft, hintChoice, hintMatch, selH,
  type Eq, eqApply, eqS, evalToks, ex, isInt, mo, mul, multiChoice, neg, num as baseNum, type Op, par, pEval, pi, pick,
  type Poly, ps, pt, Q, qn, qs, randInt, retry, sample, sel, shuffle, side, step, sub, text, tg,
  type Tok, val, coef, type Mono, chainOf, cmdPair, cmdSentence, eqChain, eqTex, polyTex, probeStep, probeValueStep, solveCmds, workedCmd, workedCmdLine, workedSolve,
} from "./util-f7-k7";
import { verhaeltnisKreuzK7 } from "./util-verhaeltnis";
import { schemaShow } from "./util-f7-k1";
import { evalChainNode, evalInstruction, evalStepFull } from "./util-evalsteps";

const ALL: Level[] = [1, 2, 3];

/** ASCII-Minus vor Zahlen → „−“ (für Texte, die aus rohen Zahlen zusammengesetzt sind) */
const fixMinus = (t: string) => t.replace(/(?<![\p{L}\d])-(?=\d)/gu, "−");

/** Zahlenlücke – in Kapitel 7 immer mit Minus-Taste, damit die Taste das Vorzeichen nicht verrät */
const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => baseNum(answer, { signed: true, ...extra });
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele"];
const VARS = ["x", "a", "n", "y", "z", "b"];
const FACH: Record<number, string> = { 2: "Doppelte", 3: "Dreifache", 4: "Vierfache", 5: "Fünffache", 6: "Sechsfache", 7: "Siebenfache", 8: "Achtfache", 9: "Neunfache", 10: "Zehnfache" };
const TEIL: Record<number, string> = { 2: "die Hälfte", 3: "der dritte Teil", 4: "der vierte Teil", 5: "der fünfte Teil", 10: "der zehnte Teil" };

const table = (head: Inline[][] | null, rows: Inline[][][], rowHeads = false): Content =>
  (head ? { t: "table", head, rows, ...(rowHeads ? { rowHeads } : {}) } : { t: "table", rows, ...(rowHeads ? { rowHeads } : {}) });

const nz = (rng: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = randInt(rng, lo, hi); return v; };
const euro = (q: number) => q.toFixed(2).replace(".", ",") + " €";
const dec = (q: number) => qs(qn(q));
const qp0 = (n: number) => par(Q(n));
/** Genitiv eines Namens: „Lenas“, aber „Jonas’“ */
const gen = (name: string) => (/[sxzß]$/.test(name) ? name + "’" : name + "s");
/** k·v mit weggelassener 1 */
const kv = (k: number, v: string) => (k === 1 ? v : k === -1 ? "−" + v : `${k < 0 ? "−" + -k : k}${v}`);

/** Term-Vorlage: Anzeige mit Variable und Token-Liste zum Einsetzen */
interface Tmpl {
  show: string; toks: (x: Q) => Tok[]; subst: (x: Q) => string; hint: (x: Q) => string; first?: (x: Q) => string;
  /** Wert bei einem echten Rechenfehler dieser Vorlage (nur wenn es ihn gibt): Produkt zweier negativer Zahlen als negativ */
  slip?: (x: Q) => { value: Q; message: string } | null;
}

// ===========================================================================
// 7.1 Variablen und Terme

// term-wert-berechnen --------------------------------------------------------------

interface T1 { show: string; value: (x: number) => number; line: (g: Inline) => Inline[]; lineS: (x: number) => string; first: (x: number) => string; wrong: (x: number) => { value: number; message: string }[]; xr: () => number; hint: (x: number) => string }

function tmplL1(rng: Rng, v: string): T1 {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 1, 20);
  const kind = randInt(rng, 0, 3);
  const concat = (x: number, sign: 1 | -1) => ({ value: Number(`${a}${x}`) + sign * b, message: `${a}${v} bedeutet ${a} · ${v} – nicht die Ziffern ${a} und ${x} nebeneinander.` });
  if (kind === 0) return { show: `${a}${v} + ${b}`, value: (x) => a * x + b, line: (g) => [`${a} · `, g, ` + ${b} = `], lineS: (x) => `${a} · ${x} + ${b}`, first: (x) => `${a} · ${x} = ${a * x}`, wrong: (x) => [concat(x, 1), { value: a * (x + b), message: "Punkt vor Strich: Erst multiplizieren, dann addieren." }], xr: () => randInt(rng, 2, 12), hint: (x) => `Was ergibt ${a} · ${x}?` };
  if (kind === 1) {
    const bb = randInt(rng, 1, 2 * a);
    return { show: `${a}${v} − ${bb}`, value: (x) => a * x - bb, line: (g) => [`${a} · `, g, ` − ${bb} = `], lineS: (x) => `${a} · ${x} − ${bb}`, first: (x) => `${a} · ${x} = ${a * x}`, wrong: (x) => [{ value: Number(`${a}${x}`) - bb, message: `${a}${v} bedeutet ${a} · ${v}.` }], xr: () => randInt(rng, 3, 12), hint: (x) => `Was ergibt ${a} · ${x}?` };
  }
  if (kind === 2) return { show: `${a} · (${v} + ${b})`, value: (x) => a * (x + b), line: (g) => [`${a} · (`, g, ` + ${b}) = `], lineS: (x) => `${a} · (${x} + ${b})`, first: (x) => `${x} + ${b} = ${x + b}`, wrong: (x) => [{ value: a * x + b, message: "Die Klammer wird zuerst berechnet." }], xr: () => randInt(rng, 1, 10), hint: (x) => `Was ergibt ${x} + ${b} in der Klammer?` };
  const k = pick(rng, [2, 3, 4, 5]);
  return { show: `${v} : ${k} + ${b}`, value: (x) => x / k + b, line: (g) => [g, ` : ${k} + ${b} = `], lineS: (x) => `${x} : ${k} + ${b}`, first: (x) => `${x} : ${k} = ${x / k}`, wrong: () => [], xr: () => k * randInt(rng, 2, 12), hint: (x) => `Was ergibt ${x} : ${k}?` };
}

/** Terme mit doppelt vorkommender Variable (Stufe 2) */
function tmplL2(rng: Rng, v: string): Tmpl {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 1, 9);
  const P = (x: Q) => par(x, "frac");
  const list: Tmpl[] = [
    { show: `${v} · (${v} + ${b})`, toks: (x) => [x, "·", "(", x, "+", Q(b), ")"], subst: (x) => `${P(x)} · (${P(x)} + ${b})`, hint: (x) => `Was ergibt ${P(x)} + ${b} in der Klammer?`, first: (x) => `${P(x)} + ${b} = ${qs(add(x, Q(b)), "frac")}`,
      slip: (x) => { const f = add(x, Q(b)); return x.n < 0 && f.n < 0 ? { value: neg(mul(x, f)), message: `Prüfe die Vorzeichenregeln: ${P(x)} · ${P(f)} ist ein Produkt aus zwei negativen Zahlen: Minus mal Minus ergibt Plus.` } : null; } },
    { show: `${a}${v} − ${v} · ${v}`, toks: (x) => [Q(a), "·", x, "−", x, "·", x], subst: (x) => `${a} · ${P(x)} − ${P(x)} · ${P(x)}`, hint: (x) => `Was ergibt ${a} · ${P(x)}?`, first: (x) => `${a} · ${P(x)} = ${qs(mul(Q(a), x), "frac")}`,
      slip: (x) => x.n < 0 ? { value: add(mul(Q(a), x), mul(x, x)), message: `Prüfe die Vorzeichenregeln: ${P(x)} · ${P(x)} ist ein Produkt aus zwei negativen Zahlen: Minus mal Minus ergibt Plus.` } : null },
    { show: `${v} + ${a}${v} − ${b}`, toks: (x) => [x, "+", Q(a), "·", x, "−", Q(b)], subst: (x) => `${P(x)} + ${a} · ${P(x)} − ${b}`, hint: (x) => `Was ergibt ${a} · ${P(x)}?`, first: (x) => `${a} · ${P(x)} = ${qs(mul(Q(a), x), "frac")}`,
      slip: (x) => ({ value: add(add(x, mul(Q(a), x)), Q(b)), message: `Prüfe das Rechenzeichen vor ${b}: Es steht ein Minus.` }) },
    { show: `(${v} − ${b}) · ${v}`, toks: (x) => ["(", x, "−", Q(b), ")", "·", x], subst: (x) => `(${P(x)} − ${b}) · ${P(x)}`, hint: (x) => `Was ergibt ${P(x)} − ${b} in der Klammer?`, first: (x) => `${P(x)} − ${b} = ${qs(sub(x, Q(b)), "frac")}`,
      slip: (x) => { const f = sub(x, Q(b)); return x.n < 0 ? { value: neg(mul(f, x)), message: `Prüfe die Vorzeichenregeln: ${P(f)} · ${P(x)} ist ein Produkt aus zwei negativen Zahlen: Minus mal Minus ergibt Plus.` } : null; } },
    { show: `${b} − ${v} + ${a}${v}`, toks: (x) => [Q(b), "−", x, "+", Q(a), "·", x], subst: (x) => `${b} − ${P(x)} + ${a} · ${P(x)}`, hint: (x) => `Was ergibt ${a} · ${P(x)}?`, first: (x) => `${b} − ${P(x)} = ${qs(sub(Q(b), x), "frac")}` },
    { show: `${v} · ${v} + ${a}${v}`, toks: (x) => [x, "·", x, "+", Q(a), "·", x], subst: (x) => `${P(x)} · ${P(x)} + ${a} · ${P(x)}`, hint: (x) => `Was ergibt ${P(x)} · ${P(x)}?`, first: (x) => `${P(x)} · ${P(x)} = ${qs(mul(x, x), "frac")}`,
      slip: (x) => x.n < 0 ? { value: add(neg(mul(x, x)), mul(Q(a), x)), message: `Prüfe die Vorzeichenregeln: ${P(x)} · ${P(x)} ist ein Produkt aus zwei negativen Zahlen: Minus mal Minus ergibt Plus.` } : null },
  ];
  return pick(rng, list);
}

function termWert(level: Level, rng: Rng): Draft {
  const v = pick(rng, VARS);
  if (level === 1) {
    const T = tmplL1(rng, v);
    const xs = retry(() => { const p = [T.xr(), T.xr()]; return p[0] !== p[1] ? p : null; });
    return {
      steps: [{ ...step(
        `Setze die Zahlen für ${v} ein und berechne den Wert des Terms ${T.show}.`,
        // „x = 3 →“ statt „x = 3:“ – der Doppelpunkt las sich wie „geteilt“ (nur Darstellung, Schlüssel wie vorher)
        xs.map((x) => keyLike(text(ex(`${v} = ${x}  →  `, T.line(num(x, { width: 2 })), num(T.value(x), { width: 3, mistakes: T.wrong(x) }))),
          text(ex(`${v} = ${x}:   `, T.line(num(x, { width: 2 })), num(T.value(x), { width: 3, mistakes: T.wrong(x) }))))),
        T.hint(xs[0]),
        xs.map((x) => `${T.lineS(x)} = ${T.value(x)}`).join("; "),
      ), hintRetry: `Rechne zuerst ${fixMinus(T.first(xs[0]))}. Danach kommt der Rest des Terms dran.` }],
    };
  }
  if (level === 2) {
    const T = tmplL2(rng, v);
    const fracMode = coin(rng, 0.35);
    const xs = retry(() => {
      const make = () => (fracMode && coin(rng, 0.5) ? Q(pick(rng, [-1, 1, -1, 1, -3]), 2) : Q(-randInt(rng, 1, 7)));
      const p = [make(), make()];
      if (p[0].n === p[1].n && p[0].d === p[1].d) return null;
      if (!p.some((q) => q.n < 0)) return null;
      return p;
    });
    // Pro Zahl ein Schritt: einsetzen (negative Zahl in Klammern) und Zeile für Zeile rechnen (Termwert-Kette)
    const negX = xs.find((q) => q.n < 0)!;
    const HINT = (x: Q) => T.hint(x);
    return {
      steps: [
        ...xs.map((x) => {
          const vars = { [v]: x };
          return { ...step(evalInstruction(T.show, vars), [evalChainNode(T.show, vars)], HINT(x), `${T.subst(x)} = ${qs(evalToks(T.toks(x))!, "frac")}`.replace(/-/g, "−")), hintRetry: T.first ? `Rechne zuerst ${fixMinus(T.first(x))}.` : `Setze ${qs(x, "frac")} für ${v} ein und rechne Schritt für Schritt.` };
        }),
        step(
          `Wie setzt du eine negative Zahl für ${v} ein?`,
          [text("", selH(["In Klammern: (−3) · …", "Ohne Klammern: −3 · …", "Das Minus lässt man beim Einsetzen weg."], 0, (_, i) => i === 1 ? "Das Minus gehört zur Zahl. Ohne Klammern wird es leicht zum Rechenzeichen der vorigen Operation." : "Das Vorzeichen gehört zur eingesetzten Zahl."), "")],
          `Bei ${qs(negX, "frac")}: Gehört das Minus zur Zahl oder zum Rechenzeichen davor?`,
          "Eine negative Zahl kommt beim Einsetzen in Klammern, damit das Minus zur Zahl gehört.",
        ),
      ],
    };
  }
  // Stufe 3: zwei Variablen, Tabelle
  const [p, q] = pick(rng, [["a", "b"], ["x", "y"], ["m", "n"], ["r", "s"]]);
  const k = randInt(rng, 2, 5);
  const c = randInt(rng, 1, 9);
  const forms: { show: string; f: (a: number, b: number) => number; hint: (a: number, b: number) => string; first: (a: number, b: number) => string }[] = [
    { show: `${k}${p} − ${c}${q}`, f: (a, b) => k * a - c * b, hint: (a) => `Was ergibt ${k} · ${par(Q(a))}?`, first: (a) => `${k} · ${par(Q(a))} = ${k * a}` },
    { show: `${p} · ${q} + ${p}`, f: (a, b) => a * b + a, hint: (a, b) => `Was ergibt ${par(Q(a))} · ${par(Q(b))}?`, first: (a, b) => `${par(Q(a))} · ${par(Q(b))} = ${a * b}` },
    { show: `${k} · (${p} + ${q})`, f: (a, b) => k * (a + b), hint: (a, b) => `Was ergibt ${par(Q(a))} + ${par(Q(b))} in der Klammer?`, first: (a, b) => `${par(Q(a))} + ${par(Q(b))} = ${a + b}` },
    { show: `${p} − ${k}${q} + ${c}`, f: (a, b) => a - k * b + c, hint: (_a, b) => `Was ergibt ${k} · ${par(Q(b))}?`, first: (_a, b) => `${k} · ${par(Q(b))} = ${k * b}` },
    { show: `${p} · ${q} − ${k}${q}`, f: (a, b) => a * b - k * b, hint: (a, b) => `Was ergibt ${par(Q(a))} · ${par(Q(b))}?`, first: (a, b) => `${par(Q(a))} · ${par(Q(b))} = ${a * b}` },
    { show: `(${p} − ${q}) · ${k}`, f: (a, b) => (a - b) * k, hint: (a, b) => `Was ergibt ${par(Q(a))} − ${par(Q(b))} in der Klammer?`, first: (a, b) => `${par(Q(a))} − ${par(Q(b))} = ${a - b}` },
  ];
  const F = pick(rng, forms);
  const pairs = retry(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < 3; i++) out.push([randInt(rng, -6, 8), randInt(rng, -5, 6)]);
    if (new Set(out.map((o) => o.join())).size < 3) return null;
    if (out.filter((o) => o[0] < 0 || o[1] < 0).length < 2) return null;
    return out;
  });
  // Pro Zahlenpaar ein Schritt: einsetzen (negative Zahlen in Klammern) und Zeile für Zeile rechnen (Termwert-Kette)
  return {
    steps: pairs.map(([a, b]) => {
      const vars = { [p]: Q(a), [q]: Q(b) };
      return { ...step(
        evalInstruction(F.show, vars),
        [evalChainNode(F.show, vars)],
        F.hint(a, b),
        `${p} = ${qs(Q(a))}, ${q} = ${qs(Q(b))}: ${F.f(a, b) < 0 ? "−" + -F.f(a, b) : F.f(a, b)}`,
      ), hintRetry: fixMinus(`Rechne zuerst ${F.first(a, b)}.`) };
    }),
  };
}

// term-wertetabelle ------------------------------------------------------------------

interface LinT { show: string; f: (x: number) => number; first?: (x: number) => string; wrong?: (x: number) => { value: number; message: string }[]; calc?: (x: number) => string; hint?: (x: number) => string }

function bracketTerm(rng: Rng, v: string): LinT {
  const a = randInt(rng, 2, 5);
  const b = randInt(rng, 1, 6);
  return pick(rng, [
    { show: `${a} · (${v} + ${b})`, f: (x: number) => a * (x + b), first: (x: number) => `${qp0(x)} + ${b} = ${qs(Q(x + b))}`, hint: (x: number) => `Was ergibt ${qp0(x)} + ${b} in der Klammer?`, wrong: (x: number) => [{ value: a * x + b, message: "Rechne zuerst die Klammer aus, dann mal " + a + "." }], calc: (x: number) => `${a} · (${qp0(x)} + ${b}) = ${a} · ${qp0(x + b)} = ${qs(Q(a * (x + b)))}` },
    { show: `(${v} − ${b}) · ${a}`, f: (x: number) => (x - b) * a, first: (x: number) => `${qp0(x)} − ${b} = ${qs(Q(x - b))}`, hint: (x: number) => `Was ergibt ${qp0(x)} − ${b} in der Klammer?`, wrong: (x: number) => [{ value: x - b * a, message: "Rechne zuerst die Klammer aus." }], calc: (x: number) => `(${qp0(x)} − ${b}) · ${a} = ${qp0(x - b)} · ${a} = ${qs(Q((x - b) * a))}` },
    { show: `${a} · (${b} − ${v})`, f: (x: number) => a * (b - x), first: (x: number) => `${b} − ${qp0(x)} = ${qs(Q(b - x))}`, hint: (x: number) => `Was ergibt ${b} − ${qp0(x)} in der Klammer?`, wrong: (x: number) => [{ value: a * b - x, message: "Rechne zuerst die Klammer aus." }], calc: (x: number) => `${a} · (${b} − ${qp0(x)}) = ${a} · ${qp0(b - x)} = ${qs(Q(a * (b - x)))}` },
    { show: `(${v} + ${b}) · ${a} − ${b}`, f: (x: number) => (x + b) * a - b, first: (x: number) => `${qp0(x)} + ${b} = ${qs(Q(x + b))}`, hint: (x: number) => `Was ergibt ${qp0(x)} + ${b} in der Klammer?`, calc: (x: number) => `(${qp0(x)} + ${b}) · ${a} − ${b} = ${qp0(x + b)} · ${a} − ${b} = ${qs(Q((x + b) * a - b))}` },
  ]);
}

function termWertetabelle(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "n", "a"]);
  if (level === 1) {
    const a = randInt(rng, 2, 6);
    const b = randInt(rng, 0, 9);
    const minus = coin(rng, 0.3) && b > 0;
    const T: LinT = minus ? { show: `${a}${v} − ${b}`, f: (x) => a * x - b } : { show: b ? `${a}${v} + ${b}` : `${a}${v}`, f: (x) => a * x + b };
    const xs = retry(() => { const s = [...new Set(sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 20], 4))].sort((p, q) => p - q); return s.length === 4 && (!minus || a * s[0] > b) ? s : null; });
    return {
      steps: [{ ...step(
        `Fülle die Wertetabelle für den Term $${T.show}$ aus.`,
        [table(null, [[[v], ...xs.map((x) => [String(x)])], [[`$${T.show}$`], ...xs.map((x) => [num(T.f(x), { width: 3, mistakes: [{ value: Number(`${a}${x}`) + (minus ? -b : b), message: `${a}${v} bedeutet ${a} · ${v}.` }] })])]], true)],
        `Setze jede Zahl für ${v} ein: $${a} · ${v}${b ? ` ${minus ? "−" : "+"} ${b}` : ""}$.`,
        xs.map((x) => `${a} · ${x}${b ? ` ${minus ? "−" : "+"} ${b}` : ""} = ${T.f(x)}`).join("; "),
      ), ...(b ? { hintRetry: `Rechne zuerst ${a} · ${xs[0]} = ${a * xs[0]}. Dann kommt ${minus ? "−" : "+"} ${b} dazu.` } : {}) }],
    };
  }
  if (level === 2) {
    const T = bracketTerm(rng, v);
    const xs = retry(() => { const s = [...new Set(sample(rng, [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 4))].sort((p, q) => p - q); return s[0] < 0 ? s : null; });
    // Pro x-Wert ein Schritt: oben die Wertetabelle, die Wert für Wert wächst (fertige Werte stehen, der aktuelle Wert ist
    // markiert und zeigt „?“, spätere Werte „…“), darunter die Termwert-Kette
    return {
      steps: xs.map((x, i) => {
        const vars = { [v]: Q(x) };
        const row = xs.map((y, j) => [j < i ? qs(Q(T.f(y))) : j === i ? "?" : "…"]);
        const tableNode: Content = { ...table(null, [[[v], ...xs.map((y) => [qs(Q(y))])], [[`$${T.show}$`], ...row]], true), mark: [[0, i + 1], [1, i + 1]] } as Content;
        return { ...step(
          `${i === 0 ? "Vervollständige die Wertetabelle Wert für Wert. " : "Weiter in der Wertetabelle. "}${evalInstruction(T.show, vars)}`,
          [tableNode, evalChainNode(T.show, vars)],
          T.hint ? T.hint(x) : `Rechne zuerst die Klammer mit ${qs(Q(x))} aus.`,
          `${v} = ${qs(Q(x))}: ${T.calc ? T.calc(x) : qs(Q(T.f(x)))}`,
        ), hintRetry: T.first ? `Rechne zuerst ${T.first(x)}.` : `Setze ${qs(Q(x))} in die Klammer ein und rechne sie aus.` };
      }),
    };
  }
  // Stufe 3: Spalten zuordnen, ein Term passt nicht
  const terms = retry(() => {
    const list: LinT[] = [];
    const a = randInt(rng, 2, 5), b = randInt(rng, 1, 6), c = randInt(rng, 2, 5), d = randInt(rng, 1, 6);
    list.push({ show: `${a}${v} + ${b}`, f: (x) => a * x + b });
    list.push({ show: `${a} · (${v} + ${b})`, f: (x) => a * (x + b) });
    list.push({ show: `${c}${v} − ${d}`, f: (x) => c * x - d });
    list.push({ show: `${b} + ${c}${v}`, f: (x) => b + c * x });
    list.push({ show: `${d} − ${v}`, f: (x) => d - x });
    const four = sample(rng, list, 4);
    const xs = [0, 1, 2, 3];
    const sig = four.map((t) => xs.map(t.f).join());
    if (new Set(sig).size < 4) return null;
    return four;
  });
  const xs = [0, 1, 2, 3];
  const outIdx = randInt(rng, 0, 3);
  const cols = terms.filter((_, i) => i !== outIdx);
  const colOrder = shuffle(rng, [0, 1, 2]);
  const L = ["A", "B", "C"];
  const colOf = (ti: number) => (ti === outIdx ? 3 : colOrder.indexOf(cols.indexOf(terms[ti])));
  const out = terms[outIdx];
  return {
    steps: [
      step(
        "Ordne jedem Term die passende Spalte zu. Ein Term passt zu keiner Spalte.",
        [
          table([[v], ...L.map((l) => [l])], xs.map((x) => [[String(x)], ...colOrder.map((ci) => [qs(Q(cols[ci].f(x)))])])),
          ...terms.map((t, i) => text(`$${t.show}$:  `, selH(["Spalte A", "Spalte B", "Spalte C", "keine Spalte"], colOf(i), (option, j) => {
            if (j === 3) return `Berechne den Term für alle vier Werte von ${v} und vergleiche mit jeder Spalte – prüfe, ob wirklich keine Spalte passt.`;
            const col = cols[colOrder[j]];
            const bad = xs.find((x) => col.f(x) !== t.f(x));
            return bad === undefined ? "Vergleiche alle vier Werte, nicht nur einen." : `Setze ${v} = ${bad} ein: ${t.show} ergibt ${qs(Q(t.f(bad)))}, in ${option} steht aber ${qs(Q(col.f(bad)))}.`;
          }))),
        ],
        `Rechne für ${v} = 0 und ${v} = 1 jeden der vier Terme aus und vergleiche mit den drei Spalten.`,
        terms.map((t, i) => `${t.show}: ${colOf(i) === 3 ? "keine" : L[colOf(i)]}`).join("; "),
      ),
      { ...step(
        `Berechne die Werte des Terms $${out.show}$, der übrig bleibt.`,
        [table(null, [[[v], ...xs.map((x) => [String(x)])], [[`$${out.show}$`], ...xs.map((x) => [num(out.f(x), { signed: true, width: 3 })])]], true)],
        `Was ergibt ${out.show} für ${v} = 0?`,
        xs.map((x) => `${v} = ${x}: ${qs(Q(out.f(x)))}`).join("; "),
      ), hintRetry: `Bei ${v} = 0 wird jedes Vielfache von ${v} zu 0. Rechne dann nur noch die Zahl aus.` },
    ],
  };
}

// term-aus-text ------------------------------------------------------------------------

function termAusText(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "n", "y", "z"]);
  if (level === 1) {
    const n = randInt(rng, 2, 12);
    const k = pick(rng, [2, 3, 4, 5]);
    const items: { phrase: string; ok: string; wrong: [string, string][]; expl: string }[] = [
      { phrase: `das ${FACH[k]} einer Zahl`, ok: `${k}${v}`, expl: `„das ${FACH[k]}“ heißt: mal ${k} – ${k} · ${v} = ${k}${v}`, wrong: [[`${v} + ${k}`, `„Das ${FACH[k]}“ ist ein Vielfaches, keine Summe: ${k} mal die Zahl.`], [`${v} : ${k}`, `Das ${FACH[k]} heißt mal ${k}, nicht durch ${k} teilen.`], k === 2 ? [`${v} · ${v}`, "Das Doppelte einer Zahl ist 2 mal die Zahl, nicht die Zahl mal sich selbst."] : [`${k} − ${v}`, `Das ${FACH[k]} bedeutet mal ${k}, nicht ${k} minus die Zahl.`]] },
      { phrase: `die Summe aus einer Zahl und ${n}`, ok: `${v} + ${n}`, expl: `Summe aus ${v} und ${n} → ${v} + ${n}`, wrong: [[`${n}${v}`, "Eine Summe wird addiert; ein Produkt wird multipliziert."], [`${v} − ${n}`, "Eine Summe wird gebildet, indem man addiert – nicht subtrahiert."], [`${n} − ${v}`, "Eine Summe wird gebildet, indem man addiert – nicht subtrahiert."]] },
      { phrase: `eine Zahl, vermindert um ${n}`, ok: `${v} − ${n}`, expl: `„vermindert um ${n}“ heißt: von der Zahl wird ${n} abgezogen → ${v} − ${n}`, wrong: [[`${n} − ${v}`, `„Vermindert um ${n}“ heißt: von der Zahl wird ${n} abgezogen – die Zahl steht vorn.`], [`${v} + ${n}`, "Vermindern heißt kleiner machen, also abziehen."], [`${n}${v}`, "Vermindern heißt abziehen, nicht multiplizieren."]] },
      { phrase: `die Differenz aus ${n} und einer Zahl`, ok: `${n} − ${v}`, expl: `Differenz aus ${n} und ${v}: ${n} steht vorn → ${n} − ${v}`, wrong: [[`${v} − ${n}`, `Bei „Differenz aus A und B“ steht A vorn: hier ${n} − …`], [`${n} + ${v}`, "Eine Differenz wird durch Subtrahieren gebildet."], [`${n} : ${v}`, "Eine Differenz wird durch Subtrahieren gebildet, nicht durch Teilen."]] },
      { phrase: `${TEIL[k]} einer Zahl`, ok: `${v} : ${k}`, expl: `„${TEIL[k]}“ heißt: durch ${k} teilen → ${v} : ${k}`, wrong: [[`${k}${v}`, `„${TEIL[k][0].toUpperCase() + TEIL[k].slice(1)}“ heißt teilen, nicht das ${k}-Fache nehmen.`], [`${v} − ${k}`, "Ein Teil einer Zahl entsteht durch Teilen, nicht durch Abziehen."], [`${k} : ${v}`, "Die Zahl wird geteilt, sie steht vorn: Zahl : Anzahl der Teile."]] },
      { phrase: `das Produkt aus ${n} und einer Zahl`, ok: `${n}${v}`, expl: `Produkt aus ${n} und ${v} → ${n} · ${v} = ${n}${v}`, wrong: [[`${n} + ${v}`, "Ein Produkt wird durch Multiplizieren gebildet, nicht durch Addieren."], [`${v} : ${n}`, "Ein Produkt wird durch Multiplizieren gebildet, nicht durch Teilen."], [`${v} − ${n}`, "Ein Produkt wird durch Multiplizieren gebildet, nicht durch Subtrahieren."]] },
      { phrase: `eine Zahl, vermehrt um ${n}`, ok: `${v} + ${n}`, expl: `„vermehrt um ${n}“ heißt: zu der Zahl kommt ${n} dazu → ${v} + ${n}`, wrong: [[`${n}${v}`, "Vermehren heißt dazutun (addieren), nicht vervielfachen."], [`${v} − ${n}`, "Vermehren heißt größer machen, also addieren."], [`${v} : ${n}`, "Vermehren heißt dazutun (addieren), nicht teilen."]] },
    ];
    const it = pick(rng, items);
    return {
      steps: [step(
        `Welcher Term passt zu „${it.phrase}“? Die Zahl heißt ${v}.`,
        [choiceH(rng, it.ok, it.wrong)],
        `Setze ${v} = 2 in die vier Terme ein: Welcher passt zu „${it.phrase}“?`,
        `${it.phrase} → ${it.expl}`,
      )],
    };
  }
  if (level === 2) {
    const mk = (): { phrase: string; ans: string; show: string; ex: string; first: string; mis: { term: string; message: string }[] } => {
      const k = randInt(rng, 2, 9);
      const n = randInt(rng, 1, 15);
      const kind = randInt(rng, 0, 6);
      const kk = pick(rng, [2, 3, 4, 5, 10]);
      switch (kind) {
        case 0: return { phrase: `das ${FACH[k]} einer Zahl, vermehrt um ${n}`, ans: `${k}${v}+${n}`, show: `${k}${v} + ${n}`, ex: `das ${FACH[k]} → ${k} · ${v}; vermehrt um ${n} → + ${n}`, first: `das ${FACH[k]} von ${v} schreibst du als ${k} · ${v}`, mis: [{ term: `${k}(${v}+${n})`, message: `Erst das ${FACH[k]}, dann ${n} dazu – hier brauchst du keine Klammer.` }, { term: `${n}${v}+${k}`, message: "Welche Zahl ist der Faktor vor der Zahl, welche kommt dazu?" }] };
        case 1: return { phrase: `das ${FACH[k]} einer Zahl, vermindert um ${n}`, ans: `${k}${v}-${n}`, show: `${k}${v} − ${n}`, ex: `das ${FACH[k]} → ${k} · ${v}; vermindert um ${n} → − ${n}`, first: `das ${FACH[k]} von ${v} schreibst du als ${k} · ${v}`, mis: [{ term: `${n}-${k}${v}`, message: `„Vermindert um ${n}“ heißt: ${n} wird abgezogen.` }, { term: `${k}(${v}-${n})`, message: `Erst das ${FACH[k]}, dann ${n} weg – ohne Klammer.` }] };
        case 2: return { phrase: `${TEIL[kk]} einer Zahl, vermehrt um ${n}`, ans: `${v}:${kk}+${n}`, show: `${v} : ${kk} + ${n}`, ex: `${TEIL[kk]} → ${v} : ${kk}; vermehrt um ${n} → + ${n}`, first: `${TEIL[kk]} von ${v} ist ${v} : ${kk}`, mis: [{ term: `(${v}+${n}):${kk}`, message: `Erst teilen, dann ${n} addieren – ohne Klammer.` }, { term: `${kk}${v}+${n}`, message: `„${TEIL[kk]}“ heißt: durch ${kk} teilen.` }] };
        case 3: return { phrase: `die Differenz aus ${n + 10} und dem ${FACH[k]}n einer Zahl`, ans: `${n + 10}-${k}${v}`, show: `${n + 10} − ${k}${v}`, ex: `Differenz aus ${n + 10} und dem ${FACH[k]}n: ${n + 10} steht vorn → ${n + 10} − ${k} · ${v}`, first: `${n + 10} steht vorn: ${n + 10} − …`, mis: [{ term: `${k}${v}-${n + 10}`, message: `Bei der Differenz aus A und B steht A vorn: ${n + 10} − …` }] };
        case 4: return { phrase: `die Summe aus dem ${FACH[k]}n einer Zahl und ${n}`, ans: `${k}${v}+${n}`, show: `${k}${v} + ${n}`, ex: `Summe aus ${k} · ${v} und ${n} → ${k}${v} + ${n}`, first: `das ${FACH[k]} von ${v} schreibst du als ${k} · ${v}`, mis: [{ term: `${k}(${v}+${n})`, message: "Das Vielfache gehört nur zur Zahl, nicht zur Summe." }] };
        case 5: return { phrase: `das um ${n} verminderte ${FACH[k]} einer Zahl`, ans: `${k}${v}-${n}`, show: `${k}${v} − ${n}`, ex: `das ${FACH[k]} → ${k} · ${v}; darum vermindert um ${n} → − ${n}`, first: `das ${FACH[k]} von ${v} schreibst du als ${k} · ${v}`, mis: [{ term: `${k}(${v}-${n})`, message: `Vermindert wird das ${FACH[k]} – also erst mal ${k}, dann minus ${n}.` }, { term: `${n}-${k}${v}`, message: `„Um ${n} vermindert“ heißt: minus ${n}.` }] };
        default: return { phrase: `der Quotient aus einer Zahl und ${kk}, vermindert um ${n}`, ans: `${v}:${kk}-${n}`, show: `${v} : ${kk} − ${n}`, ex: `Quotient aus ${v} und ${kk} → ${v} : ${kk}; vermindert um ${n} → − ${n}`, first: `der Quotient aus ${v} und ${kk} ist ${v} : ${kk}`, mis: [{ term: `(${v}-${n}):${kk}`, message: `Erst teilen, dann ${n} abziehen.` }] };
      }
    };
    const items = retry(() => { const p = [mk(), mk()]; return p[0].phrase !== p[1].phrase && p[0].show !== p[1].show ? p : null; });
    return {
      steps: [{ ...step(
        `Schreibe als Term. Die Zahl heißt ${v}.`,
        items.map((it) => text(`${it.phrase[0].toUpperCase() + it.phrase.slice(1)}:  `, tg(it.ans, { vars: [v], mistakes: it.mis }))),
        `In „${items[0].phrase}“: Was ergibt der Teil mit ${v}, wenn ${v} = 2 ist?`,
        items.map((it) => `${it.ex}: ${it.show}`).join("; "),
      ), hintRetry: `Beginne so: ${items[0].first}. Was kommt danach dazu oder weg?` }],
    };
  }
  const k = randInt(rng, 2, 9);
  const n = randInt(rng, 1, 12);
  const kk = pick(rng, [2, 3, 4, 5]);
  const kind = randInt(rng, 0, 5);
  const it = [
    { phrase: `das ${FACH[k]} einer um ${n} verminderten Zahl`, ans: `${k}(${v}-${n})`, show: `${k} · (${v} − ${n})`, hint: `Bei ${v} = 2: Rechne zuerst ${v} − ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 − ${n} = ${qs(Q(2 - n))}`, mis: [{ term: `${k}${v}-${n}`, message: `Vermindert wird zuerst die Zahl – das Ergebnis wird dann mal ${k} genommen. Setze eine Klammer.` }] },
    { phrase: `das Produkt aus ${k} und der Summe aus einer Zahl und ${n}`, ans: `${k}(${v}+${n})`, show: `${k} · (${v} + ${n})`, hint: `Bei ${v} = 2: Rechne zuerst ${v} + ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 + ${n} = ${2 + n}`, mis: [{ term: `${k}${v}+${n}`, message: "Die ganze Summe wird multipliziert – setze eine Klammer." }] },
    { phrase: `das ${FACH[k]} der Differenz aus einer Zahl und ${n}`, ans: `${k}(${v}-${n})`, show: `${k} · (${v} − ${n})`, hint: `Bei ${v} = 2: Rechne zuerst ${v} − ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 − ${n} = ${qs(Q(2 - n))}`, mis: [{ term: `${k}${v}-${n}`, message: "Die ganze Differenz wird vervielfacht – setze eine Klammer." }, { term: `${k}(${n}-${v})`, message: `Differenz aus einer Zahl und ${n}: Die Zahl steht vorn.` }] },
    { phrase: `der Quotient aus der Summe einer Zahl und ${n} und der Zahl ${kk}`, ans: `(${v}+${n}):${kk}`, show: `(${v} + ${n}) : ${kk}`, hint: `Bei ${v} = 2: Rechne zuerst ${v} + ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 + ${n} = ${2 + n}`, mis: [{ term: `${v}+${n}:${kk}`, message: "Die ganze Summe wird geteilt – setze eine Klammer." }] },
    { phrase: `die Summe aus einer Zahl und ${n}, multipliziert mit ${k}`, ans: `(${v}+${n})${k}`, show: `(${v} + ${n}) · ${k}`, hint: `Bei ${v} = 2: Rechne zuerst ${v} + ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 + ${n} = ${2 + n}`, mis: [{ term: `${v}+${n * k}`, message: "Die ganze Summe wird multipliziert – setze eine Klammer." }, { term: `${k}${v}+${n}`, message: "Die ganze Summe wird multipliziert – setze eine Klammer." }] },
    { phrase: `das ${FACH[k]} der Summe aus dem Doppelten einer Zahl und ${n}`, ans: `${k}(2${v}+${n})`, show: `${k} · (2${v} + ${n})`, hint: `Bei ${v} = 2: Rechne zuerst 2 · ${v} + ${n}. Warum gehört das Ergebnis in Klammern?`, first: `2 · 2 + ${n} = ${4 + n}`, mis: [{ term: `${k}·2${v}+${n}`, message: "Die ganze Summe wird vervielfacht – setze eine Klammer." }] },
  ][kind];
  return {
    steps: [{ ...step(
      `Schreibe „${it.phrase}“ als Term. Die Zahl heißt ${v}.`,
      [text("Term: ", tg(it.ans, { vars: [v], mistakes: it.mis }))],
      it.hint,
      `${it.phrase} → ${it.show}`,
    ), hintRetry: `Setze ${v} = 2 ein: ${it.first}. Dieses Ergebnis nimmst du dann als Ganzes.` }],
  };
}

// term-in-worten -----------------------------------------------------------------------

function termInWorten(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "y", "n", "a"]);
  let pairs: [string, string][];
  if (level === 1) {
    const n = randInt(rng, 2, 9);
    const all: [string, string][] = [
      [`${n}${v}`, `das ${FACH[n]} einer Zahl`],
      [`${v} + ${n}`, `eine Zahl, vermehrt um ${n}`],
      [`${v} − ${n}`, `eine Zahl, vermindert um ${n}`],
      [`${n} − ${v}`, `die Differenz aus ${n} und einer Zahl`],
      [`${v} : ${n}`, `der Quotient aus einer Zahl und ${n}`],
    ];
    pairs = sample(rng, all, 4);
  } else if (level === 2) {
    const [a, b] = retry(() => { const p = [randInt(rng, 2, 9), randInt(rng, 2, 9)]; return p[0] !== p[1] ? p : null; });
    pairs = sample(rng, [
      [`${b} + ${a}${v}`, `die Summe aus ${b} und dem ${FACH[a]}n einer Zahl`],
      [`${a}${v} − ${b}`, `das ${FACH[a]} einer Zahl, vermindert um ${b}`],
      [`${b} − ${a}${v}`, `die Differenz aus ${b} und dem ${FACH[a]}n einer Zahl`],
      [`${b}${v} + ${a}`, `das ${FACH[b]} einer Zahl, vermehrt um ${a}`],
      [`${v} : ${a} + ${b}`, `der Quotient aus einer Zahl und ${a}, vermehrt um ${b}`],
    ] as [string, string][], 4);
  } else {
    const [a, b] = retry(() => { const p = [randInt(rng, 2, 9), randInt(rng, 2, 9)]; return p[0] !== p[1] ? p : null; });
    pairs = shuffle(rng, [
      [`${a} · (${v} + ${b})`, `das ${FACH[a]} der Summe aus einer Zahl und ${b}`],
      [`${a}${v} + ${b}`, `die Summe aus dem ${FACH[a]}n einer Zahl und ${b}`],
      [`${b} · (${v} + ${a})`, `das ${FACH[b]} der Summe aus einer Zahl und ${a}`],
      [pick(rng, [`${a} · (${v} − ${b})`, `${a}${v} − ${b}`]), ""],
    ] as [string, string][]);
    const last = pairs.find((p) => p[1] === "")!;
    last[1] = last[0].includes("(") ? `das ${FACH[a]} der Differenz aus einer Zahl und ${b}` : `das ${FACH[a]} einer Zahl, vermindert um ${b}`;
  }
  const right = shuffle(rng, pairs.map((p) => p[1]));
  const firstTerm = pairs[0][0];
  const firstOp = firstTerm.includes("(") ? "eine Klammer" : firstTerm.includes("−") ? "ein Minus" : firstTerm.includes(":") ? "ein Geteiltzeichen" : firstTerm.includes("+") ? "ein Plus" : "ein Malzeichen";
  return {
    steps: [{ ...step(
      "Ordne jedem Term die passende Beschreibung zu.",
      [hintMatch({ t: "match", left: pairs.map((p) => p[0]), right, answer: pairs.map((p) => right.indexOf(p[1])) }, (term, desc) => {
        const paren = term.includes("(");
        const wholeSum = /^das \S+ der (Summe|Differenz)/.test(desc);
        if (paren !== wholeSum && level === 3) return paren ? "In diesem Term steht eine Klammer: Die ganze Summe (oder Differenz) wird vervielfacht." : "Hier steht keine Klammer: Nur die Zahl wird vervielfacht, danach kommt die Summe bzw. Differenz dazu.";
        if (term.includes("−")) return "Achte bei Minus auf die Reihenfolge: Bei „Differenz aus A und B“ steht A vorn, bei „vermindert um B“ wird B von der Zahl abgezogen.";
        if (term.includes(":")) return "Bei einem Quotienten steht die geteilte Zahl vorn: Zahl : Teiler. Lies den Term von der Variablen aus.";
        return "Lies den Term von der Variablen aus: Was passiert zuerst mit der Zahl, was kommt danach dazu? Vergleiche mit der Beschreibung.";
      })],
      level === 3 && pairs[0][0].includes("(") ? `Im Term ${pairs[0][0]} steht eine Klammer. Was wird vervielfacht?` : `Nimm den Term ${pairs[0][0]}: Was geschieht zuerst mit ${v}, was danach?`,
      pairs.map((p) => `${p[0]}: ${p[1]}`).join("; "),
    ), hintRetry: `Sieh dir zuerst ${firstTerm} an: Dort steht ${firstOp}. Welche Beschreibung nennt genau das?` }],
  };
}

// term-sachsituation ----------------------------------------------------------------

const PER_PIECE: { ctx: string; intro: (p: string) => string; what: string; v: string; unit: string; lo: number; hi: number; step: number; each: string; two: string; ask: string }[] = [
  { ctx: "hefte", intro: (p) => `Ein Schulheft kostet ${p}. Du kaufst x Hefte.`, what: "die Kosten in €", v: "x", unit: "€", lo: 0.55, hi: 1.95, step: 0.05, each: "jedes Heft", two: "2 Hefte, für 3 Hefte", ask: "Was kosten 1 Heft und 2 Hefte?" },
  { ctx: "kino", intro: (p) => `Eine Kinokarte kostet ${p}. Eine Gruppe kauft x Karten.`, what: "den Gesamtpreis in €", v: "x", unit: "€", lo: 5.5, hi: 12.5, step: 0.5, each: "jede Karte", two: "2 Karten, für 3 Karten", ask: "Was kosten 1 Karte und 2 Karten?" },
  { ctx: "bus", intro: (p) => `Eine Busfahrt kostet ${p}. Mats fährt im Monat n-mal.`, what: "seine Fahrtkosten in €", v: "n", unit: "€", lo: 1.5, hi: 3.9, step: 0.1, each: "jede Fahrt", two: "2 Fahrten, für 3 Fahrten", ask: "Was kosten 1 Fahrt und 2 Fahrten?" },
  { ctx: "broetchen", intro: (p) => `Ein Brötchen kostet ${p}. Für das Klassenfrühstück werden x Brötchen gekauft.`, what: "die Kosten in €", v: "x", unit: "€", lo: 0.3, hi: 0.85, step: 0.05, each: "jedes Brötchen", two: "2 Brötchen, für 3 Brötchen", ask: "Was kosten 1 Brötchen und 2 Brötchen?" },
  { ctx: "schwimmbad", intro: (p) => `Der Eintritt ins Freibad kostet ${p} pro Person. Es kommen x Personen.`, what: "den Eintritt für alle in €", v: "x", unit: "€", lo: 2, hi: 6.5, step: 0.5, each: "jede Person", two: "2 Personen, für 3 Personen", ask: "Was kostet der Eintritt für 1 Person, was für 2?" },
  { ctx: "rad", intro: (p) => `Greta fährt mit dem Rad ${p} pro Stunde. Sie ist t Stunden unterwegs.`, what: "die gefahrene Strecke in km", v: "t", unit: "km", lo: 10, hi: 22, step: 1, each: "jede Stunde", two: "2 Stunden, für 3 Stunden", ask: "Wie weit fährt Greta in 1 Stunde, wie weit in 2?" },
  { ctx: "sticker", intro: (p) => `Ein Päckchen Sammelsticker kostet ${p}. Levi kauft p Päckchen.`, what: "die Kosten in €", v: "p", unit: "€", lo: 0.8, hi: 1.9, step: 0.1, each: "jedes Päckchen", two: "2 Päckchen, für 3 Päckchen", ask: "Was kosten 1 Päckchen und 2 Päckchen?" },
];

const BASE_PLUS: { ctx: string; intro: (g: string, p: string) => string; what: string; v: string; g: [number, number, number]; p: [number, number, number]; money: boolean }[] = [
  { ctx: "freizeitpark", intro: (g, p) => `Auf der Kirmes kostet das Armband ${g}, jede Fahrt kostet dann noch ${p}. Nele macht x Fahrten.`, what: "ihre Kosten in €", v: "x", g: [2, 5, 1], p: [1.5, 3, 0.5], money: true },
  { ctx: "handy", intro: (g, p) => `Ein Handytarif kostet ${g} im Monat, jede Gesprächsminute ins Ausland ${p}. Es werden x Minuten telefoniert.`, what: "die Monatskosten in €", v: "x", g: [4, 12, 1], p: [0.05, 0.19, 0.01], money: true },
  { ctx: "taxi", intro: (g, p) => `Eine Taxifahrt kostet ${g} Grundpreis und ${p} je Kilometer. Die Fahrt ist x km lang.`, what: "den Fahrpreis in €", v: "x", g: [3.5, 4.5, 0.1], p: [1.8, 2.5, 0.1], money: true },
  { ctx: "radverleih", intro: (g, p) => `Ein Fahrradverleih verlangt ${g} Grundgebühr und ${p} je Stunde. Das Rad wird t Stunden geliehen.`, what: "die Leihkosten in €", v: "t", g: [2, 6, 1], p: [2, 4, 0.5], money: true },
  { ctx: "pizza", intro: (g, p) => `Ein Lieferdienst berechnet ${g} Liefergebühr und ${p} je Pizza. Es werden x Pizzen bestellt.`, what: "den Rechnungsbetrag in €", v: "x", g: [1.5, 3.5, 0.5], p: [6.5, 9.5, 0.5], money: true },
  { ctx: "wanne", intro: (g, p) => `In einem Planschbecken sind schon ${g} Wasser. Pro Minute fließen ${p} dazu.`, what: "die Wassermenge in ℓ nach t Minuten", v: "t", g: [20, 80, 10], p: [8, 15, 1], money: false },
  { ctx: "baum", intro: (g, p) => `Ein junger Baum ist ${g} hoch. Er wächst jedes Jahr um ${p}.`, what: "seine Höhe in m nach n Jahren", v: "n", g: [1.2, 2.5, 0.1], p: [0.3, 0.6, 0.1], money: false },
  { ctx: "sparen", intro: (g, p) => `Jonas hat ${g} gespart. Jede Woche legt er ${p} dazu.`, what: "sein Erspartes in € nach w Wochen", v: "w", g: [15, 60, 5], p: [2, 6, 0.5], money: true },
];

const DECREASE: { ctx: string; intro: (s: string, r: string) => string; what: string; v: string; s: number[]; r: number[]; unit: string; cont: boolean }[] = [
  { ctx: "kerze", intro: (s, r) => `Eine Kerze ist ${s} cm lang. Beim Brennen wird sie jede Stunde ${r} cm kürzer.`, what: "die Länge in cm nach t Stunden", v: "t", s: [20, 24, 25, 30, 36], r: [1.5, 2, 2.5, 3], unit: "cm", cont: true },
  { ctx: "busguthaben", intro: (s, r) => `Auf einer Buskarte sind ${s} € Guthaben. Jede Fahrt kostet ${r} €.`, what: "das Restguthaben in € nach n Fahrten", v: "n", s: [15, 20, 24, 30], r: [1.5, 2, 2.5, 3], unit: "€", cont: false },
  { ctx: "regentonne", intro: (s, r) => `In einer Regentonne sind ${s} ℓ Wasser. Mit jeder Gießkanne werden ${r} ℓ entnommen.`, what: "die Wassermenge in ℓ nach k Kannen", v: "k", s: [120, 150, 180, 200, 240], r: [10, 12, 15], unit: "ℓ", cont: false },
  { ctx: "akku", intro: (s, r) => `Ein Tablet-Akku ist zu ${s} % geladen. Beim Videoschauen sinkt die Anzeige jede Stunde um ${r} Prozentpunkte (von ${s} % auf ${Number(s) - Number(r)} %, dann weiter …).`, what: "die Anzeige in % nach t Stunden", v: "t", s: [100], r: [4, 5, 8, 10], unit: "%", cont: true },
  { ctx: "becken", intro: (s, r) => `Ein Schwimmbecken enthält ${s} m³ Wasser. Beim Ablassen fließen ${r} m³ pro Stunde ab.`, what: "die Wassermenge in m³ nach t Stunden", v: "t", s: [300, 360, 450, 480, 600], r: [20, 25, 30, 40], unit: "m³", cont: true },
  { ctx: "heft", intro: (s, r) => `Ein Tagebuch hat ${s} Seiten. Hanna schreibt jeden Tag ${r} Seiten voll.`, what: "die Anzahl der freien Seiten nach d Tagen", v: "d", s: [48, 64, 80, 96], r: [3, 4, 6, 8], unit: "Seiten", cont: false },
  { ctx: "mehl", intro: (s, r) => `In einer Bäckerei sind ${s} kg Mehl vorrätig. Für einen Teig werden ${r} kg gebraucht.`, what: "den Mehlvorrat in kg nach x Teigen", v: "x", s: [40, 50, 60, 75], r: [2.5, 5, 3], unit: "kg", cont: false },
];

function steps(lo: number, hi: number, st: number, rng: Rng) { return qn(Math.round((lo + st * randInt(rng, 0, Math.round((hi - lo) / st))) * 100) / 100); }

function termSachsituation(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PER_PIECE);
    const p = retry(() => { const q = steps(c.lo, c.hi, c.step, rng); return q.n === q.d ? null : q; });
    const shown = c.unit === "€" ? euro(val(p)) : `${qs(p)} km`;
    return {
      context: "stueckpreis: " + c.ctx,
      intro: [text(c.intro(shown))],
      steps: [{ ...step(
        `Stelle einen Term für ${c.what} auf.`,
        [text("Term: ", tg(pt([mo(p, c.v)]), { vars: [c.v], mistakes: [{ term: `${c.v}+${pt([mo(p)])}`, message: `Für ${c.each} kommt ${shown} dazu – das ist ein Vielfaches: ${qs(p)} · ${c.v}.` }] }))],
        c.ask,
        `${qs(p)} · ${c.v} = ${ps([mo(p, c.v)])}`,
      ), hintRetry: `Für 1 Einheit rechnest du ${shown}. Bei 2 Einheiten sind es ${qs(p)} · 2 = ${c.unit === "€" ? euro(val(mul(p, Q(2)))) : `${qs(mul(p, Q(2)))} km`}.` }],
    };
  }
  if (level === 2) {
    const c = pick(rng, BASE_PLUS);
    const g = steps(...c.g, rng);
    const p = retry(() => { const x = steps(...c.p, rng); return x.n !== g.n || x.d !== g.d ? x : null; });
    const f = (q: Q) => (c.money ? euro(val(q)) : c.ctx === "wanne" ? `${qs(q)} ℓ` : `${qs(q)} m`);
    return {
      context: "grundbetrag: " + c.ctx,
      intro: [text(c.intro(f(g), f(p)))],
      steps: [{ ...step(
        `Stelle einen Term für ${c.what} auf.`,
        [text("Term: ", tg(pt([mo(g), mo(p, c.v)]), { vars: [c.v], width: 10, mistakes: [
          { term: `${pt([mo(add(g, p))])}${c.v}`, message: "Der Grundbetrag kommt nur einmal dazu, nicht für jedes Stück." },
          { term: `${pt([mo(p)])}+${pt([mo(g, c.v)])}`, message: "Welcher Betrag fällt einmal an, welcher für jedes Stück?" },
          { term: `(${pt([mo(g)])}+${pt([mo(p)])})${c.v}`, message: "Der Grundbetrag kommt nur einmal dazu, nicht für jedes Stück." },
        ] }))],
        `Was kommt von ${f(g)} nur einmal, was von ${f(p)} bei jeder Einheit dazu?`,
        `${qs(g)} + ${qs(p)} · ${c.v} = ${ps([mo(g), mo(p, c.v)])}`,
      ), hintRetry: `Der Grundbetrag ${f(g)} kommt einmal dazu. Bei 2 Einheiten kommen ${f(mul(p, Q(2)))} dazu.` }],
    };
  }
  const { c, S, Rr } = retry(() => { const c = pick(rng, DECREASE); const S = pick(rng, c.s), Rr = pick(rng, c.r); const m = S / Rr; return Number.isInteger(m * 2) && m >= 6 && m <= 30 && (c.cont || Number.isInteger(m)) ? { c, S, Rr } : null; });
  const max = S / Rr;
  const options = retry(() => {
    const extra = c.cont ? randInt(rng, 1, Math.floor(max) - 2) + 0.5 : randInt(rng, 1, Math.floor(max) - 1);
    const cand = new Set<number>([0, randInt(rng, 1, Math.floor(max) - 1), max, -randInt(rng, 1, 4), Math.floor(max) + randInt(rng, 2, 6), extra]);
    return cand.size === 6 ? sample(rng, [...cand], 5) : null;
  });
  const ok = (x: number) => x >= 0 && x <= max && (c.cont || Number.isInteger(x));
  const fmtO = (x: number) => dec(x);
  return {
    context: "abnahme: " + c.ctx,
    intro: [text(c.intro(dec(S), dec(Rr)))],
    steps: [
      { ...step(
        `Stelle einen Term für ${c.what} auf.`,
        [text("Term: ", tg(pt([mo(S), mo(-Rr, c.v)]), { vars: [c.v], width: 10, mistakes: [{ term: pt([mo(S), mo(Rr, c.v)]), message: "Die Menge nimmt ab – also wird subtrahiert." }, { term: pt([mo(Rr, c.v), mo(-S)]), message: `Du beginnst mit ${dec(S)} und ziehst dann ab.` }] }))],
        `Womit beginnst du bei ${dec(S)}, und was kommt mit jeder Einheit von ${dec(Rr)} weg?`,
        `${dec(S)} − ${dec(Rr)} · ${c.v}`,
      ), hintRetry: `Du beginnst bei ${dec(S)}. Bei 1 Einheit ziehst du ${dec(Rr)} ab: ${dec(S)} − ${dec(Rr)} = ${dec(S - Rr)}.` },
      { ...step(
        `Welche Zahlen kannst du für ${c.v} sinnvoll einsetzen? Wähle alle aus.`,
        [hintChoice(multiChoice(rng, options.filter(ok).map(fmtO), options.filter((x) => !ok(x)).map(fmtO)), (option, right) => {
          const x = options.find((o) => fmtO(o) === option)!;
          if (right) return `Setze ${option} für ${c.v} ein: Der Term wird nicht negativ – diese Zahl ist sinnvoll.`;
          if (x < 0) return `Negative Werte für ${c.v} gibt es hier nicht: Es wird ab 0 gezählt.`;
          if (x > max) return `Setze ${option} ein: ${dec(S)} − ${dec(Rr)} · ${option} ist kleiner als 0 – so viel kann nicht abgenommen werden.`;
          return `Hier zählen nur ganze Zahlen für ${c.v}.`;
        })],
        `Ab welcher Zahl ${c.v} wird ${dec(S)} − ${dec(Rr)} · ${c.v} gerade 0?`,
        `Sinnvoll ist 0 ≤ ${c.v} ≤ ${dec(max)}${c.cont ? "" : `, nur ganze Zahlen`}, denn bei ${c.v} = ${dec(max)} ist nichts mehr übrig.`,
      ), hintRetry: `Bei ${c.v} = 0 bleibt ${dec(S)} übrig. Bei ${c.v} = 1 sind es ${dec(S)} − ${dec(Rr)} = ${dec(S - Rr)}.` },
    ],
  };
}

// term-figurenfolge --------------------------------------------------------------------

interface Pattern { name: string; what: string; a: number; b: number; draw: (n: number, x0: number) => { items: FigureItem[]; w: number; h: number } }

const st = (x1: number, y1: number, x2: number, y2: number): FigureItem => ({ k: "segment", from: [x1, y1], to: [x2, y2] });
const dot = (x: number, y: number): FigureItem => ({ k: "circle", center: [x, y], r: 0.32, fill: true, color: "accent" });

const PATTERNS: Pattern[] = [
  { // Dreiecksband (abwechselnd nach oben und unten): 2n + 1
    name: "dreiecke", what: "Streichhölzer", a: 2, b: 1,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      const P = (j: number): [number, number] => [x0 + 1.2 * j, j % 2 === 0 ? 4 : 2];
      for (let j = 0; j <= n; j++) items.push({ k: "segment", from: P(j), to: P(j + 1) });
      for (let j = 0; j < n; j++) items.push({ k: "segment", from: P(j), to: P(j + 2) });
      return { items, w: 1.2 * (n + 1), h: 4 };
    },
  },
  { // Quadrate in einer Reihe: 3n + 1
    name: "quadrate", what: "Streichhölzer", a: 3, b: 1,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      for (let i = 0; i < n; i++) { items.push(st(x0 + 2 * i, 2, x0 + 2 * i + 2, 2)); items.push(st(x0 + 2 * i, 4, x0 + 2 * i + 2, 4)); }
      for (let i = 0; i <= n; i++) items.push(st(x0 + 2 * i, 2, x0 + 2 * i, 4));
      return { items, w: 2 * n, h: 4 };
    },
  },
  { // Häuser: Quadrate mit Dach: 5n + 1
    name: "haeuser", what: "Streichhölzer", a: 5, b: 1,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      for (let i = 0; i < n; i++) {
        const x = x0 + 2 * i;
        items.push(st(x, 2.5, x + 2, 2.5), st(x, 4.5, x + 2, 4.5), st(x, 2.5, x + 1, 0.8), st(x + 2, 2.5, x + 1, 0.8));
      }
      for (let i = 0; i <= n; i++) items.push(st(x0 + 2 * i, 2.5, x0 + 2 * i, 4.5));
      return { items, w: 2 * n, h: 4.5 };
    },
  },
  { // Doppelreihe Quadrate: 5n + 2
    name: "doppelreihe", what: "Streichhölzer", a: 5, b: 2,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      for (let i = 0; i < n; i++) for (const y of [0.5, 2.5, 4.5]) items.push(st(x0 + 2 * i, y, x0 + 2 * i + 2, y));
      for (let i = 0; i <= n; i++) items.push(st(x0 + 2 * i, 0.5, x0 + 2 * i, 2.5), st(x0 + 2 * i, 2.5, x0 + 2 * i, 4.5));
      return { items, w: 2 * n, h: 4.5 };
    },
  },
];

const MATCH_EXTRA: Pattern[] = [
  { // Quadrate mit Diagonale: 4n + 1
    name: "diagonale", what: "Streichhölzer", a: 4, b: 1,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      for (let i = 0; i < n; i++) items.push(st(x0 + 2 * i, 2, x0 + 2 * i + 2, 2), st(x0 + 2 * i, 4, x0 + 2 * i + 2, 4), st(x0 + 2 * i, 4, x0 + 2 * i + 2, 2));
      for (let i = 0; i <= n; i++) items.push(st(x0 + 2 * i, 2, x0 + 2 * i, 4));
      return { items, w: 2 * n, h: 4 };
    },
  },
];

/** Punktmuster: zwei Reihen mit e zusätzlichen Punkten (links, oben oder rechts) – 2n + e */
function dotRows(rows: number, extra: number, where: 0 | 1 | 2): Pattern {
  return {
    name: `punkte-${rows}-${extra}-${where}`, what: "Punkte", a: rows, b: extra,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      const top = 5 - rows;
      const off = where === 0 ? 1 : 0;
      for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) items.push(dot(x0 + 0.5 + off + i, top + r));
      for (let j = 0; j < extra; j++) {
        if (where === 0) items.push(dot(x0 + 0.5, 4 - j));
        else if (where === 1) items.push(dot(x0 + 0.5 + j, top - 1));
        else items.push(dot(x0 + 0.5 + n, 4 - j));
      }
      const w = n + (where === 1 ? Math.max(0, extra - n) : 1);
      return { items, w, h: 4.5 };
    },
  };
}

/** Punktmuster als Winkel (2n + 1), T (3n + 1) oder Kreuz (4n + 1) */
function dotShape(kind: "L" | "T" | "+"): Pattern {
  const a = kind === "L" ? 2 : kind === "T" ? 3 : 4;
  return {
    name: "punkte-" + kind, what: "Punkte", a, b: 1,
    draw: (n, x0) => {
      const items: FigureItem[] = [];
      const H = 3 + 2 * 3; // Platz für Figur 3
      if (kind === "L") {
        for (let j = 0; j <= n; j++) items.push(dot(x0 + 0.5, H - j));
        for (let i = 1; i <= n; i++) items.push(dot(x0 + 0.5 + i, H));
        return { items, w: n + 1, h: H + 0.5 };
      }
      if (kind === "T") {
        for (let i = 0; i <= 2 * n; i++) items.push(dot(x0 + 0.5 + i, H - n));
        for (let j = 1; j <= n; j++) items.push(dot(x0 + 0.5 + n, H - n + j));
        return { items, w: 2 * n + 1, h: H + 0.5 };
      }
      const cy = H - n;
      items.push(dot(x0 + 0.5 + n, cy));
      for (let j = 1; j <= n; j++) items.push(dot(x0 + 0.5 + n - j, cy), dot(x0 + 0.5 + n + j, cy), dot(x0 + 0.5 + n, cy - j), dot(x0 + 0.5 + n, cy + j));
      return { items, w: 2 * n + 1, h: H + 0.5 };
    },
  };
}

function patternFor(level: Level, rng: Rng): Pattern {
  if (level === 1) {
    if (coin(rng, 0.15)) return PATTERNS[0];
    if (coin(rng, 0.2)) return dotShape("L");
    return dotRows(2, randInt(rng, 1, 4), pick(rng, [0, 1, 2] as const));
  }
  const list: (() => Pattern)[] = [
    () => PATTERNS[1], () => PATTERNS[2], () => PATTERNS[3], () => MATCH_EXTRA[0],
    () => dotShape("T"), () => dotShape("+"), () => dotRows(3, randInt(rng, 1, 3), pick(rng, [0, 1, 2] as const)),
  ];
  if (level === 3) list.push(() => PATTERNS[0], () => dotShape("L"));
  return pick(rng, list)();
}

function patternFigure(p: Pattern, count = 3): Content {
  const items: FigureItem[] = [];
  let x = 1;
  let h = 0;
  const parts: { x: number; w: number; n: number }[] = [];
  for (let n = 1; n <= count; n++) {
    const d = p.draw(n, x);
    items.push(...d.items);
    parts.push({ x, w: d.w, n });
    h = Math.max(h, d.h);
    x += d.w + 3;
  }
  for (const part of parts) items.push({ k: "text", at: [part.x + part.w / 2, h + 1.3], text: `Figur ${part.n}` });
  return { t: "figure", width: x - 1, height: h + 2, items };
}

function termFigurenfolge(level: Level, rng: Rng): Draft {
  const p = patternFor(level, rng);
  const f = (n: number) => p.a * n + p.b;
  const term = `${p.a}n+${p.b}`;
  const termShow = `${p.a}n + ${p.b}`;
  const mis = [{ term: `${p.a}n`, message: `Prüfe mit Figur 1: Dort sind es ${f(1)} ${p.what}.` }, { term: `n+${p.a}`, message: `Mit jeder Figur kommen ${p.a} ${p.what} dazu – das ist ${p.a} · n.` }, { term: `${p.a + p.b}n`, message: `Prüfe mit Figur 2: Dort sind es ${f(2)} ${p.what}.` }];
  const fig = patternFigure(p);
  if (level === 1) {
    const ns = [1, 2, 3, pick(rng, [4, 5])];
    return {
      intro: [fig],
      steps: [
        { ...step(
          `Zähle die ${p.what} und setze die Folge fort.`,
          [table(null, [[["Figur n"], ...ns.map((n) => [String(n)])], [[`Anzahl ${p.what}`], ...ns.map((n) => [num(f(n), { width: 2 })])]], true)],
          `Vergleiche Figur 1 und Figur 2: Wie viele ${p.what} kommen dazu?`,
          ns.map((n) => `Figur ${n}: ${p.a} · ${n} + ${p.b} = ${f(n)}`).join("; "),
        ), hintRetry: `Von Figur 1 zu Figur 2 kommen ${p.a} ${p.what} dazu. Prüfe: Figur 1 plus ${p.a} ergibt Figur 2.` },
        { ...step(
          `Gib einen Term für die Anzahl der ${p.what} in Figur n an.`,
          [text(`Anzahl ${p.what}: `, tg(term, { vars: ["n"], mistakes: mis }))],
          `Figur 1 hat ${f(1)} ${p.what}. Wie viele bleiben übrig, wenn du ${p.a} abziehst?`,
          `${p.a} je Figur, dazu ${p.b} ${p.b === 1 ? "einzelnes" : "weitere"}: ${termShow}`,
        ), hintRetry: `Figur 1 hat ${f(1)} ${p.what}. ${f(1)} − ${p.a} = ${p.b} bleiben übrig.` },
      ],
    };
  }
  const big = pick(rng, [10, 20, 25, 50, 100]);
  if (level === 2) {
    return {
      intro: [fig],
      steps: [
        { ...step(
          `Gib einen Term für die Anzahl der ${p.what} in Figur n an.`,
          [text(`Anzahl ${p.what}: `, tg(term, { vars: ["n"], mistakes: mis }))],
          `Prüfe deinen Term mit Figur 1: Dort sind es ${f(1)} ${p.what}. Wie viele kommen je Figur dazu?`,
          `${p.a} je Figur, dazu ${p.b}: ${termShow}`,
        ), hintRetry: `Von Figur 1 (${f(1)}) zu Figur 2 (${f(2)}) kommen ${p.a} ${p.what} dazu. Suche die Zahl, die bei n = 0 übrig bleibt.` },
        { ...step(
          `Wie viele ${p.what} hat Figur ${big}?`,
          [text(`Figur ${big}: `, num(f(big), { width: 4, mistakes: [{ value: p.a * big, message: `Vergiss die ${p.b} nicht.` }, { value: f(1) * big, message: `Die Teile der Figur hängen zusammen – setze in den Term ein.` }] }), ` ${p.what}`)],
          `Setze ${big} für n ein und rechne zuerst ${p.a} · ${big}.`,
          `${p.a} · ${big} + ${p.b} = ${f(big)}`,
        ), hintRetry: `Rechne zuerst ${p.a} · ${big} = ${p.a * big}. Danach kommt ${p.b} noch dazu.` },
      ],
    };
  }
  const nOk = randInt(rng, 12, 40);
  const okNums = [f(nOk)];
  const cands = retry(() => {
    const out = new Set<number>(okNums);
    while (out.size < 5) {
      const n = randInt(rng, 10, 45);
      out.add(coin(rng, 0.35) ? f(n) : f(n) + randInt(rng, 1, p.a - 1));
    }
    const list = [...out];
    return list.filter((x) => (x - p.b) % p.a === 0).length >= 2 ? list : null;
  });
  const fits = (x: number) => (x - p.b) % p.a === 0 && x > p.b;
  const target = pick(rng, cands.filter(fits));
  return {
    intro: [fig],
    steps: [
      { ...step(
        `Gib einen Term für die Anzahl der ${p.what} in Figur n an.`,
        [text(`Anzahl ${p.what}: `, tg(term, { vars: ["n"], mistakes: mis }))],
        `Vergleiche Figur 1 (${f(1)} ${p.what}) und Figur 2 (${f(2)} ${p.what}). Was kommt dazu?`,
        termShow,
      ), hintRetry: `Figur 1 hat ${f(1)} ${p.what}, Figur 2 hat ${f(2)}. Von Figur zu Figur kommen ${p.a} ${p.what} dazu.` },
      { ...step(
        `Welche Anzahlen von ${p.what}n kommen in der Folge vor? Wähle alle aus.`,
        [hintChoice(multiChoice(rng, cands.filter(fits).map(String), cands.filter((x) => !fits(x)).map(String)), (option, right) => right
          ? `Ziehe ${p.b} ab und teile durch ${p.a}: Bei ${option} geht das auf.`
          : `Ziehe bei ${option} zuerst ${p.b} ab und teile durch ${p.a}: Kommt eine ganze Zahl heraus?`)],
        `Ziehe bei ${cands[0]} zuerst ${p.b} ab.`,
        cands.map((x) => `${x}: ${fits(x) ? `(${x} − ${p.b}) : ${p.a} = ${(x - p.b) / p.a} ✓` : `${x} − ${p.b} = ${x - p.b} ist nicht durch ${p.a} teilbar ✗`}`).join("; "),
      ), hintRetry: `Ziehe bei ${cands[0]} zuerst ${p.b} ab: ${cands[0]} − ${p.b} = ${cands[0] - p.b}. Teile dies dann durch ${p.a}.` },
      { ...step(
        `Welche Figur hat genau ${target} ${p.what}?`,
        [text("Figur ", num((target - p.b) / p.a, { width: 3, mistakes: [
          ...(Number.isInteger(target / p.a) ? [{ value: target / p.a, message: `Ziehe zuerst ${p.b} ab, dann teile.` }] : []),
          { value: target - p.b, message: `Du hast ${p.b} abgezogen – teile noch durch ${p.a}.` },
        ] }))],
        `Was ergibt ${target} − ${p.b}?`,
        `(${target} − ${p.b}) : ${p.a} = ${(target - p.b) / p.a}`,
      ), hintRetry: `Ziehe zuerst ${p.b} ab: ${target} − ${p.b} = ${target - p.b}. Teile dann durch ${p.a}.` },
    ],
  };
}

// term-einsetzen-fehler -----------------------------------------------------------------

function termEinsetzenFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const v = pick(rng, ["x", "a", "n"]);
  const correct = coin(rng, 0.25);
  let term: string, x: number, shown: string, right: number, wrong: number, why: string, hint3 = "", retry = "";
  if (level === 1) {
    const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9);
    x = randInt(rng, 2, 9);
    const kind = randInt(rng, 0, 2);
    if (kind === 0) { term = `${a}${v} + ${v}`; right = a * x + x; wrong = a * x; shown = `${a} · ${x} = ${wrong}`; why = `Das zweite ${v} wurde nicht ersetzt.`; retry = `Zuerst ${a} · ${x} = ${a * x}. Das zweite ${v} ersetzt du auch.`; }
    else if (kind === 1) { term = `${v} · ${v} + ${b}`; right = x * x + b; wrong = x + b; shown = `${x} + ${b} = ${wrong}`; why = `${v} · ${v} bedeutet ${x} · ${x} – jedes ${v} muss ersetzt werden.`; retry = `Zuerst ${x} · ${x} = ${x * x}. Danach kommt ${b} dazu.`; }
    else { term = `${a}${v} − ${v} + ${b}`; right = a * x - x + b; wrong = a * x - 1 + b; shown = `${a} · ${x} − 1 + ${b} = ${wrong}`; why = `Für das zweite ${v} wurde 1 statt ${x} eingesetzt.`; retry = `Zuerst ${a} · ${x} = ${a * x}. Danach ziehst du ${x} ab und addierst ${b}.`; }
    if (correct) shown = kind === 0 ? `${a} · ${x} + ${x} = ${right}` : kind === 1 ? `${x} · ${x} + ${b} = ${right}` : `${a} · ${x} − ${x} + ${b} = ${right}`;
  } else if (level === 2) {
    const a = randInt(rng, 2, 9), b = randInt(rng, 3, 12);
    x = -randInt(rng, 2, 9);
    const kind = randInt(rng, 0, 2);
    const X = `(−${-x})`;
    if (kind === 0) { term = `${b} − ${v}`; right = b - x; wrong = b + x; shown = `${b} − ${-x} = ${qs(Q(wrong))}`; why = `Die negative Zahl muss in Klammern: ${b} − ${X}.`; if (correct) shown = `${b} − ${X} = ${right}`; retry = `Aus ${v} = ${qs(Q(x))} wird in der Rechnung ${X}. Setze ${X} an die Stelle von ${v}.`; }
    else if (kind === 1) { term = `${a}${v} + ${b}`; right = a * x + b; wrong = a + x + b; shown = `${a} − ${-x} + ${b} = ${qs(Q(wrong))}`; why = `${a}${v} bedeutet ${a} · ${v}, also ${a} · ${X}.`; if (correct) shown = `${a} · ${X} + ${b} = ${qs(Q(right))}`; retry = `Aus ${a}${v} wird ${a} · ${X}. Setze ${X} in Klammern ein.`; }
    else { term = `${v} · ${v} − ${b}`; right = x * x - b; wrong = -(x * x) - b; shown = `${X} · ${X} − ${b} = ${qs(Q(-(x * x)))} − ${b} = ${qs(Q(wrong))}`; why = `Minus mal Minus ergibt Plus: ${X} · ${X} = ${x * x}.`; if (correct) shown = `${X} · ${X} − ${b} = ${x * x} − ${b} = ${qs(Q(right))}`; retry = `Aus ${v} · ${v} wird ${X} · ${X}. Minus mal Minus ergibt Plus.`; }
  } else {
    const a = randInt(rng, 2, 6), b = randInt(rng, 2, 15);
    x = randInt(rng, 2, 9) * (coin(rng, 0.4) ? -1 : 1);
    const X = par(Q(x));
    const kind = randInt(rng, 0, 2);
    if (kind === 0) { term = `${b} + ${a}${v}`; right = b + a * x; wrong = (b + a) * x; shown = `${b} + ${a} · ${X} = ${b + a} · ${X} = ${qs(Q(wrong))}`; why = "Punkt vor Strich: Erst multiplizieren, dann addieren."; if (correct) shown = `${b} + ${a} · ${X} = ${b} + ${qp0(a * x)} = ${qs(Q(right))}`; retry = `Rechne zuerst ${a} · ${X} = ${qp0(a * x)}. Danach addierst du ${b}.`; }
    else if (kind === 1) { term = `${b + 10} − ${a}${v}`; right = b + 10 - a * x; wrong = (b + 10 - a) * x; shown = `${b + 10} − ${a} · ${X} = ${b + 10 - a} · ${X} = ${qs(Q(wrong))}`; why = "Punkt vor Strich: Erst multiplizieren, dann subtrahieren."; if (correct) shown = `${b + 10} − ${a} · ${X} = ${b + 10} − ${qp0(a * x)} = ${qs(Q(right))}`; retry = `Rechne zuerst ${a} · ${X} = ${qp0(a * x)}. Danach ziehst du das Ergebnis von ${b + 10} ab.`; }
    else { term = `${v} + ${v} : 2 · ${a}`; x = 2 * randInt(rng, 1, 6) * (coin(rng, 0.4) ? -1 : 1); const X2 = par(Q(x)); right = x + (x / 2) * a; wrong = ((x + x) / 2) * a; shown = `${X2} + ${X2} : 2 · ${a} = ${qs(Q(x + x))} : 2 · ${a} = ${qs(Q(wrong))}`; why = "Punkt vor Strich: Erst dividieren und multiplizieren, dann addieren."; if (correct) shown = `${X2} + ${X2} : 2 · ${a} = ${X2} + ${qp0((x / 2) * a)} = ${qs(Q(right))}`; retry = `Rechne zuerst ${X2} : 2 = ${qp0(x / 2)}. Danach mal ${a} und ${X2} addieren.`; }
    hint3 = kind === 2 ? `Rechne zuerst ${qp0(x)} : 2.` : `Rechne zuerst ${a} · ${qp0(x)}.`;
  }
  const isRight = correct || right === wrong;
  return {
    steps: [{ ...step(
      `${name} berechnet den Wert von ${term} für ${v} = ${qs(Q(x))}. Prüfe die Rechnung.`,
      [text(`${name}: ${shown}`), text("Die Rechnung ist ", selH(["richtig", "falsch"], isRight ? 0 : 1, (_, i) => i === 0
        ? (level === 1 ? `Rechne selbst nach: Wurde jedes ${v} durch ${x} ersetzt?` : level === 2 ? `Rechne selbst nach: Achte auf die Klammer bei ${qs(Q(x))}.` : "Rechne selbst nach: Punkt vor Strich, und jedes Glied einzeln.")
        : "Rechne selbst nach, Schritt für Schritt, und vergleiche jeden Schritt mit deiner eigenen Rechnung."), ".  Richtiger Wert: ", num(right, { ...(level > 1 ? { signed: true } : {}), width: 3, ...(isRight ? {} : { mistakes: [{ value: wrong, message: `Das ist ${gen(name)} Ergebnis – prüfe es noch einmal.`, why }] }) }))],
      level === 3 ? hint3 : `Setze ${qs(Q(x))} selbst an jeder Stelle für ${v} ein${x < 0 ? ", negative Zahl in Klammern" : ""}.`,
      isRight ? `Die Rechnung stimmt: ${term} = ${qs(Q(right))} für ${v} = ${qs(Q(x))}.` : `${why} Richtig ist ${qs(Q(right))}.`,
    ), hintRetry: retry }],
  };
}


// ===========================================================================
// 7.2 Äquivalente Terme und Termumformungen

// term-aequivalenz-pruefen -------------------------------------------------------------

function termAequivalenz(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "a", "y"]);
  const AQ = ["äquivalent", "nicht äquivalent"];
  if (level === 1) {
    const a = randInt(rng, 2, 6), b = randInt(rng, 1, 7);
    const eqPairs: [string, string, (x: number) => number, (x: number) => number, string][] = [
      [`${a} · (${v} + ${b})`, `${a}${v} + ${a * b}`, (x) => a * (x + b), (x) => a * x + a * b, "Distributivgesetz"],
      [`${v} + ${v} + ${b}`, `2${v} + ${b}`, (x) => 2 * x + b, (x) => 2 * x + b, "Zusammenfassen"],
      [`${b} + ${a}${v}`, `${a}${v} + ${b}`, (x) => b + a * x, (x) => a * x + b, "Kommutativgesetz"],
      [`${a}${v} + ${kv(b, v)}`, `${a + b}${v}`, (x) => (a + b) * x, (x) => (a + b) * x, "Zusammenfassen"],
      [`${a} · (${v} − ${b})`, `${a}${v} − ${a * b}`, (x) => a * (x - b), (x) => a * x - a * b, "Distributivgesetz"],
    ];
    const neqPairs: [string, string, (x: number) => number, (x: number) => number, string][] = [
      [`${a} · (${v} + ${b})`, `${a}${v} + ${b}`, (x) => a * (x + b), (x) => a * x + b, ""],
      [`${a}${v} + ${b}`, `${a + b}${v}`, (x) => a * x + b, (x) => (a + b) * x, ""],
      [`${a}${v} + ${kv(b, v)}`, `${a * b}${v}`, (x) => (a + b) * x, (x) => a * b * x, ""],
      [`${v} · ${v}`, `2${v}`, (x) => x * x, (x) => 2 * x, ""],
      [`${a}${v} − ${b}`, `${b} − ${a}${v}`, (x) => a * x - b, (x) => b - a * x, ""],
    ];
    const isEq = coin(rng);
    const P = pick(rng, isEq ? eqPairs : neqPairs.filter((n) => [0, 1, 2, 3, 4, 5, 10].some((x) => n[2](x) !== n[3](x))));
    const xs = retry(() => { const s = sample(rng, [0, 1, 2, 3, 4, 5, 10], 3).sort((p, q) => p - q); return isEq || s.some((x) => P[2](x) !== P[3](x)) ? s : null; });
    const diff = xs.find((x) => P[2](x) !== P[3](x));
    // typische Fehler je Term: Klammer übergangen („2 · (a + 4)“ wie „2a + 4“ gerechnet), „a · a“ als „2a“
    const slips = (show: string, x: number, right: number): { value: number; message: string }[] => {
      const out: { value: number; message: string }[] = [];
      const br = /^(\d+) · \(\p{L} ([+−]) (\d+)\)$/u.exec(show);
      if (br) {
        const k = Number(br[1]), c = Number(br[3]);
        out.push({ value: br[2] === "+" ? k * x + c : k * x - c, message: `Erst die Klammer: ${x} ${br[2]} ${c}, dann das Ergebnis mal ${k}. Das „mal ${k}“ gilt für alles in der Klammer.` });
      }
      if (show === `${v} · ${v}`) out.push({ value: 2 * x, message: `${v} · ${v} heißt ${v} mal ${v} – also ${x} · ${x}, nicht 2 · ${x}.` });
      return out.filter((m) => m.value !== right);
    };
    return {
      steps: [{ ...step(
        "Berechne die Werte der beiden Terme. Entscheide dann.",
        [
          table([[v], [P[0]], [P[1]]], xs.map((x) => [[String(x)], [num(P[2](x), { signed: true, width: 3, mistakes: slips(P[0], x, P[2](x)) })], [num(P[3](x), { signed: true, width: 3, mistakes: slips(P[1], x, P[3](x)) })]])),
          text("Die Terme sind ", selH(AQ, isEq ? 0 : 1, () => "Vergleiche die berechneten Werte Zeile für Zeile: Sind sie in jeder Zeile gleich? Ein einziger Unterschied genügt für „nicht äquivalent“."), "."),
        ],
        `Setze für ${v} zuerst ${xs[0]} in beide Terme ein und rechne beide Werte aus. Danach kommen ${xs[1]} und ${xs[2]} dran.`,
        isEq ? `Alle Werte stimmen überein. Nach dem ${P[4]} gilt das für jede Zahl: äquivalent.` : fixMinus(`Für ${v} = ${diff} sind die Werte verschieden (${P[2](diff!)} ≠ ${P[3](diff!)}): nicht äquivalent.`),
      ), hintRetry: `Rechne den ersten Term für ${v} = ${xs[0]} aus: Es gilt Punkt vor Strich, Klammern zuerst. Rechne dann den zweiten Term und vergleiche beide Werte.` }],
    };
  }
  if (level === 2) {
    const k = randInt(rng, 2, 5), m = randInt(rng, 1, 4), n = randInt(rng, 1, 6);
    const km = k * m, kn = k * n;
    const mx = m === 1 ? v : `${m}${v}`;
    const kmx = `${km}${v}`;
    const good = [
      `${k} · (${mx} + ${n})`, `${kmx} + ${kn}`, `${kn} + ${kmx}`,
      `${km - 1 === 1 ? "" : km - 1}${v} + ${v} + ${kn}`,
      `${kmx} + ${kn - 1} + 1`,
      `(${mx} + ${n}) · ${k}`,
    ];
    const bad = [
      [`${k} · (${mx} + ${kn})`, `Klammer: ${k} · ${kn} = ${k * kn}, nicht ${kn}.`],
      [`${kmx} + ${n}`, `Beim Ausmultiplizieren wird auch ${n} mit ${k} multipliziert.`],
      [`${k + m === 1 ? "" : k + m}${v} + ${n}`, `${k} · ${mx} ist ${kmx}, nicht ${k + m}${v}.`],
      [`${kn}${v} + ${km}`, "Zahl und Faktor vor der Variablen sind vertauscht."],
    ];
    const three = sample(rng, good.filter((g) => !g.startsWith("0")), 3);
    const [wrong, why] = pick(rng, bad);
    return {
      steps: [{ ...step(
        "Drei Terme sind äquivalent, einer nicht. Welcher Term passt nicht?",
        [hintChoice(choice(rng, wrong, three), (_option, right) => right ? undefined : `Multipliziere aus bzw. fasse zusammen: Dieser Term ergibt ${kmx} + ${kn}, er passt also zu den anderen.`)],
        three[0].includes("(") ? `Multipliziere ${three[0]} aus und vergleiche das Ergebnis mit den anderen Termen.` : `Vergleiche ${three[0]} mit den anderen Termen: Sind die Glieder gleich?`,
        `Die anderen Terme sind gleich ${kmx} + ${kn}. ${why}`,
      ), hintRetry: `Drei Terme ergeben ausmultipliziert und zusammengefasst ${kmx} + ${kn}. Rechne die Terme nacheinander aus: Welcher ergibt etwas anderes?` }],
    };
  }
  const name = pick(rng, NAMES);
  const [p, q] = retry(() => { const s = [randInt(rng, 1, 5), randInt(rng, 1, 6)].sort((a, b) => a - b); return s[0] !== s[1] ? s : null; });
  const trulyEq = coin(rng, 0.35);
  const k = randInt(rng, 2, 5);
  const form = coin(rng);
  const T1 = trulyEq ? { show: `${v} · (${v} + ${k})`, f: (x: number) => x * (x + k) } : form ? { show: `${v} · ${v} + ${p * q}`, f: (x: number) => x * x + p * q } : { show: `${v} · ${v}`, f: (x: number) => x * x };
  const T2 = trulyEq ? { show: `${v} · ${v} + ${k}${v}`, f: (x: number) => x * x + k * x } : form ? { show: `${p + q}${v}`, f: (x: number) => (p + q) * x } : { show: `${p + q}${v} − ${p * q}`, f: (x: number) => (p + q) * x - p * q };
  const r = retry(() => { const x = randInt(rng, 0, 8); return x !== p && x !== q ? x : null; });
  const xs = shuffle(rng, [p, q, r]);
  const okText = trulyEq ? "Ja – aber nicht wegen der zwei Werte, sondern wegen des Distributivgesetzes." : `Nein, für ${v} = ${r} sind die Werte verschieden.`;
  const wrongs: [string, string][] = trulyEq
    ? [["Ja, zwei übereinstimmende Werte beweisen die Äquivalenz.", `Zwei Werte reichen nie als Beweis – sieh dir ${v} = ${r} an. Entscheidend ist, ob es für jede Zahl gilt.`], [`Nein, für ${v} = ${r} sind die Werte verschieden.`, `Rechne den Wert für ${v} = ${r} noch einmal nach: Sind die beiden Werte dort wirklich verschieden?`], [`Nein, weil in einem Term eine Klammer steht und im anderen nicht.`, "Eine Klammer allein macht Terme nicht verschieden – multipliziere sie aus und vergleiche."]]
    : [["Ja, zwei übereinstimmende Werte beweisen die Äquivalenz.", `Zwei Werte reichen nie als Beweis – sieh dir ${v} = ${r} an.`], [`Ja, denn für ${v} = ${r} stimmen die Werte auch überein.`, `Rechne die Werte für ${v} = ${r} in der Tabelle noch einmal nach: Stimmen sie wirklich überein?`], [`Nein, weil in einem Term ${v} · ${v} steht und im anderen nicht – das allein reicht.`, "Verschieden aussehen heißt nicht verschieden sein: Entscheidend ist ein Zahlenbeispiel, bei dem die Werte verschieden sind."]];
  return {
    intro: [text(`${name} setzt in die Terme ${T1.show} und ${T2.show} die Zahlen ${p} und ${q} ein. Beide Male stimmen die Werte überein. ${name} sagt: „Die Terme sind äquivalent.“`)],
    steps: [
      step(
        "Berechne die Werte der Terme.",
        [table([[v], [T1.show], [T2.show]], xs.map((x) => [[String(x)], [num(T1.f(x), { width: 3 })], [num(T2.f(x), { width: 3 })]]))],
        `Setze ${v} = ${xs[0]} ein. Was ergibt ${v} · ${v}?`,
        xs.map((x) => fixMinus(`${v} = ${x}: ${T1.f(x)} und ${T2.f(x)}`)).join("; "),
      ),
      { ...step(
        `Hat ${name} recht?`,
        [choiceH(rng, okText, wrongs)],
        `Rechne die Werte für ${v} = ${r} in der Tabelle nach. Sind sie dort wirklich gleich?`,
        trulyEq ? `${v} · (${v} + ${k}) = ${v} · ${v} + ${k}${v} gilt nach dem Distributivgesetz für jede Zahl. Einzelne Werte allein beweisen das nicht.` : fixMinus(`Für ${v} = ${r}: ${T1.f(r)} ≠ ${T2.f(r)}. Ein Gegenbeispiel genügt – die Terme sind nicht äquivalent.`),
      ), hintRetry: `Für ${v} = ${r} ergibt ${T1.show} den Wert ${fixMinus(String(T1.f(r)))}, ${T2.show} den Wert ${fixMinus(String(T2.f(r)))}.` },
    ],
  };
}

// term-zusammenfassen --------------------------------------------------------------------

function termZusammenfassen(level: Level, rng: Rng): Draft {
  const make = (): { shown: Poly; mistakes: { term: string; message: string; rule?: string; next?: string }[] } => {
    const v = pick(rng, ["a", "x", "y", "b", "z"]);
    if (level === 1) {
      const cnt = randInt(rng, 2, 4);
      const shown = Array.from({ length: cnt }, () => mo(coin(rng, 0.25) ? 1 : randInt(rng, 2, 9), v));
      const c = coef(shown, v);
      const noOnes = shown.reduce((s, t) => s + (t.c.n === 1 ? 0 : t.c.n), 0);
      return { shown, mistakes: [
        { term: `${noOnes}${v}`, message: `${v} allein bedeutet 1${v}.`, rule: "Eine Variable ohne Zahl zählt als 1 · Variable.", next: "Zähle die Zahlen vor der Variablen und schreibe die Variable einmal dahinter." },
        { term: `${c.n}${v}^${cnt}`, message: "Beim Addieren werden nur die Zahlen vor der Variablen addiert.", rule: "Gleichartige Glieder werden addiert, indem nur ihre Koeffizienten addiert werden.", next: "Lass den Variablenteil unverändert und addiere die Zahlen davor." },
      ] };
    }
    if (level === 2) {
      return retry(() => {
        const a1 = nz(rng, -9, 9), a2 = nz(rng, -9, 9), b1 = nz(rng, -12, 12), b2 = nz(rng, -12, 12);
        if (a1 + a2 === 0 || b1 + b2 === 0 || (a1 > 0 && a2 > 0)) return null;
        const terms = [mo(a1, v), mo(b1), mo(a2, v), mo(b2)];
        const shown = coin(rng) ? terms : [terms[1], terms[0], terms[3], terms[2]];
        if (shown[0].c.n < 0 && coin(rng, 0.6)) return null;
        return { shown, mistakes: [
          { term: pt([mo(Math.abs(a1) + Math.abs(a2), v), mo(b1 + b2)]), message: "Das Rechenzeichen vor einem Glied gehört zu diesem Glied.", rule: "Das Vorzeichen vor einem Glied gehört zu diesem Glied und wandert beim Sortieren mit.", next: "Schreibe die gleichartigen Glieder mit ihren Vorzeichen zusammen." },
          { term: pt([mo(a1 + a2 + b1 + b2, v)]), message: `Zahlen und Vielfache von ${v} sind nicht gleichartig.`, rule: "Nur Glieder mit gleichem Variablenteil lassen sich zusammenfassen.", next: "Fasse die Glieder mit Variable und die reinen Zahlen getrennt zusammen." },
          { term: pt([mo(-(a1 + a2), v), mo(b1 + b2)]), message: "Achte auf das Vorzeichen vor dem Glied mit Variable.", rule: "Beim Zusammenfassen werden die Vorzeichen mitgezählt.", next: "Rechne die Koeffizienten mit ihren Vorzeichen aus und behalte den Variablenteil bei." },
        ] };
      });
    }
    const [p, q] = pick(rng, [["a", "b"], ["x", "y"], ["m", "n"], ["u", "v"]]);
    return retry(() => {
      const d = () => qn(nz(rng, -40, 40) / 10);
      const a1 = d(), a2 = d(), b1 = d(), b2 = d();
      if (add(a1, a2).n === 0 || add(b1, b2).n === 0) return null;
      if ([a1, a2, b1, b2].every((x) => isInt(x))) return null;
      if ([a1, a2, b1, b2].filter((x) => x.n < 0).length === 0) return null;
      const terms = [mo(a1, p), mo(b1, q), mo(a2, p), mo(b2, q)];
      const shown = coin(rng) ? terms : [terms[0], terms[1], terms[3], terms[2]];
      if (shown[0].c.n < 0) return null;
      return { shown, mistakes: [
        { term: pt([mo(add(add(a1, a2), add(b1, b2)), p + q)]), message: `${p} und ${q} sind nicht gleichartig – fasse sie getrennt zusammen.`, rule: "Nur gleichartige Glieder (gleicher Variablenteil) lassen sich zusammenfassen.", next: "Sortiere die Glieder nach ihren Variablen und fasse jede Gruppe für sich zusammen." },
        { term: pt([mo(add(add(a1, a2), add(b1, b2)), p)]), message: `${p} und ${q} sind nicht gleichartig – fasse sie getrennt zusammen.`, rule: "Nur gleichartige Glieder (gleicher Variablenteil) lassen sich zusammenfassen.", next: "Fasse die Glieder mit " + p + " und die mit " + q + " getrennt zusammen." },
      ] };
    });
  };
  const items = retry(() => { const two = [make(), make()]; return ps(two[0].shown) !== ps(two[1].shown) ? two : null; });
  const groupVars = [...new Set(items.flatMap((it) => it.shown.map((t) => t.v)).filter(Boolean))];
  const it0 = items[0];
  const v0 = it0.shown.find((t) => t.v)?.v ?? "x";
  const retryText = level === 1
    ? `Addiere zuerst die Zahlen vor ${v0}: ${it0.shown.map((t) => t.c.n).join(" + ")}. Die Variable bleibt stehen.`
    : level === 2
      ? `Nimm zuerst die ${v0}-Glieder: ${ps(it0.shown.filter((t) => t.v === v0))}. Fasse sie zusammen, dann die reinen Zahlen.`
      : `Nimm zuerst die ${groupVars[0]}-Glieder: ${ps(it0.shown.filter((t) => t.v === groupVars[0]))}. Fasse sie zusammen, dann die ${groupVars[1]}-Glieder und die Zahlen.`;
  return {
    steps: [{ ...step(
      "Fasse zusammen.",
      [
        ...items.map((it) => {
          const res = collect(it.shown);
          const vars = [...new Set(it.shown.map((t) => t.v).filter(Boolean))];
          return text(`${ps(it.shown)} = `, tg(pt(res), { form: "combined", vars, mistakes: it.mistakes, width: 8 }));
        }),
        ...(level === 3 && groupVars.length >= 2 ? [text(`Prüfe: Warum lassen sich die Glieder mit $${groupVars[0]}$ und $${groupVars[1]}$ nicht zusammenfassen? `, selH([
          `Weil $${groupVars[0]}$ und $${groupVars[1]}$ verschiedene Variablen sind – ihre Glieder bleiben getrennt.`,
          "Weil man nur Glieder mit gleichem Vorzeichen zusammenfassen darf.",
          `Weil $${groupVars[0]}$ kleiner als $${groupVars[1]}$ ist.`,
        ], 0, (_, i) => i === 1 ? "Auf die Vorzeichen kommt es beim Sortieren an, aber gleichartig heißt: gleicher Variablenteil." : "Die Größe der Zahl entscheidet nicht – gleichartig heißt gleicher Variablenteil."), ".")] : []),
      ],
      level === 1 ? `Addiere bei ${ps(items[0].shown)} die Zahlen vor ${items[0].shown.find((t) => t.v)?.v ?? "x"}; die Variable allein zählt als 1.` : `Welche Glieder in ${ps(items[0].shown)} haben dieselbe Variable?`,
      level === 1 ? items.map((it) => `${ps(it.shown)} = ${ps(collect(it.shown))}`).join("; ") : items.map((it) => {
        const groups = [...new Set(it.shown.map((t) => t.v))];
        const lines = groups.map((g) => { const gs = it.shown.filter((t) => t.v === g); return `${g ? `${g}-Glieder` : "Zahlen"}: ${ps(gs)} = ${ps(collect(gs))}`; });
        return `${lines.join("; ")}; zusammen: ${ps(collect(it.shown))}`;
      }).join("; "),
    ), hintRetry: retryText }],
  };
}

// term-ausmultiplizieren ----------------------------------------------------------------

function termAusmultiplizieren(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "a", "y", "b"]);
  if (level === 1 || level === 2) {
    const make = () => {
      const k = level === 1 ? randInt(rng, 2, 9) : -randInt(rng, 2, 9);
      const m = randInt(rng, 1, 8), n = randInt(rng, 1, 9) * (coin(rng, level === 1 ? 0.3 : 0.5) ? -1 : 1);
      const inner: Poly = coin(rng) ? [mo(m, v), mo(n)] : [mo(Math.abs(n)), mo(m * (n < 0 ? -1 : 1), v)];
      const res = inner.map((t) => ({ c: mul(t.c, Q(k)), v: t.v }));
      const shown = `${qs(Q(k))} · (${ps(inner)})`;
      const T = (t: Mono) => { const z = ps([t]); return t.c.n < 0 ? `(${z})` : z; };
      const mid = `${par(Q(k))} · ${T(inner[0])} + ${par(Q(k))} · ${T(inner[1])}`;
      const mis = [
        { term: pt([mul(inner[0].c, Q(k)), inner[1].c].map((c, i) => ({ c, v: inner[i].v }))), message: `Multipliziere jedes Glied in der Klammer mit ${qs(Q(k))}.`, rule: "Der Faktor vor der Klammer wird mit jedem Glied in der Klammer multipliziert.", next: "Schreibe ein Produkt für jedes Glied und multipliziere die Zahlen einzeln." },
        { term: pt([inner[0], { c: mul(inner[1].c, Q(k)), v: inner[1].v }]), message: `Multipliziere jedes Glied in der Klammer mit ${qs(Q(k))}.`, rule: "Der Faktor vor der Klammer wird mit jedem Glied in der Klammer multipliziert.", next: "Achte darauf, dass kein Glied der Klammer ausgelassen wird." },
      ];
      if (k < 0) mis.push({ term: pt([res[0], { c: neg(res[1].c), v: res[1].v }]), message: "Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus – prüfe jedes Glied.", rule: "Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus.", next: "Bestimme für jedes Produkt zuerst das Vorzeichen und multipliziere dann die Zahlen." }, { term: pt([{ c: neg(res[0].c), v: res[0].v }, res[1]]), message: "Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus – prüfe jedes Glied.", rule: "Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus.", next: "Prüfe jedes Glied einzeln: Entsteht Plus oder Minus?" });
      return { shown, res, mis, mid };
    };
    const items = retry(() => { const two = [make(), make()]; return two[0].shown !== two[1].shown ? two : null; });
    return {
      steps: [{ ...step(
        "Multipliziere aus.",
        [
          ...items.map((it) => text(`${it.shown} = `, tg(pt(it.res), { form: "combined", vars: [v], mistakes: it.mis, width: 8 }))),
          ...(level === 2 ? [text("Prüfe: Was bewirkt der negative Faktor vor der Klammer? ", selH([
            "Jedes Glied in der Klammer bekommt das entgegengesetzte Vorzeichen.",
            "Nur das erste Glied in der Klammer wird negativ.",
            "Das Minus fällt beim Ausmultiplizieren weg.",
          ], 0, (_, i) => i === 1 ? "Der Faktor steht vor der ganzen Klammer und gilt für jedes Glied." : "Ein Faktor vor der Klammer wird mit jedem Glied multipliziert – das Vorzeichen eingeschlossen."), ".")] : []),
        ],
        level === 1 ? `Multipliziere jedes Glied in der Klammer von ${items[0].shown} mit der Zahl davor.` : `Multipliziere jedes Glied in der Klammer von ${items[0].shown} mit der negativen Zahl davor.`,
        items.map((it) => `${it.shown} = ${it.mid} = ${ps(it.res)}`).join("; "),
      ), hintRetry: `Multipliziere zuerst ${items[0].mid.split(" + ")[0]} = ${ps([items[0].res[0]])}. Danach das zweite Glied der Klammer.` }],
    };
  }
  // Stufe 3: Faktor hinter der Klammer mit Komma, danach zusammenfassen
  return retry(() => {
    const k = qn(pick(rng, [-0.5, -1.5, -2.5, 0.5, 1.5, -0.2, 2.5]));
    const m = nz(rng, -6, 6), n = randInt(rng, 2, 12);
    const inner: Poly = [mo(n), mo(m, v)];
    const e = nz(rng, -5, 5);
    const pre: Poly = [mo(e, v)];
    const res = collect([...pre, ...inner.map((t) => ({ c: mul(t.c, k), v: t.v }))]);
    if (res.length < 2 || !res.every((t) => isInt(mul(t.c, Q(10))))) return null;
    const shown = `${ps(pre)} + (${ps(inner)}) · ${par(k)}`;
    const wrongSign = collect([...pre, { c: mul(Q(n), k), v: "" }, { c: neg(mul(Q(m), k)), v }]);
    return {
      steps: [{ ...step(
        "Multipliziere aus und fasse zusammen.",
        [text(`${shown} = `, tg(pt(res), { form: "combined", vars: [v], width: 9, mistakes: [
          { term: pt(wrongSign), message: `Prüfe die Vorzeichen: ${ps([mo(m, v)])} · ${par(k)} = ${ps([{ c: mul(Q(m), k), v }])}.` },
          { term: pt(collect([...pre, { c: mul(Q(n), k), v: "" }, mo(m, v)])), message: `Multipliziere jedes Glied in der Klammer mit ${par(k)}.` },
        ] }))],
        `Multipliziere beide Glieder in der Klammer mit ${par(k)} und fasse dann die ${v}-Glieder zusammen.`,
        `(${ps(inner)}) · ${par(k)} = ${ps(inner.map((t) => ({ c: mul(t.c, k), v: t.v })))}, also ${shown} = ${ps(res)}`,
      ), hintRetry: `Multipliziere zuerst ${n} · ${par(k)} = ${qs(mul(Q(n), k))}. Danach das ${v}-Glied.` }],
    };
  });
}

// term-umfang ----------------------------------------------------------------------------

function termUmfang(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [p, q] = pick(rng, [["a", "b"], ["x", "y"], ["m", "n"], ["c", "d"], ["r", "s"], ["x", "x"], ["a", "a"]]);
    let L: Poly = coin(rng, 0.6) ? [mo(randInt(rng, 1, 4), p)] : [mo(1, p), mo(randInt(rng, 1, 6))];
    let W: Poly = p === q ? [mo(1, q), mo(randInt(rng, 1, 5))] : [mo(randInt(rng, 1, 3), q)];
    const at3 = (P: Poly) => val(pEval(P, { [p]: Q(3), [q]: Q(3) }));
    if (at3(W) > at3(L)) { const t = L; L = W; W = t; }
    const U = collect([...L, ...W, ...L, ...W]);
    const vars = [...new Set([p, q])];
    return {
      intro: [{ t: "figure", width: 14, height: 8, items: [{ k: "polygon", points: [[1, 1], [13, 1], [13, 7], [1, 7]], sideLabels: [ps(L), ps(W), null, null] }] }],
      steps: [{ ...step(
        "Gib einen Term für den Umfang des Rechtecks an. Fasse zusammen.",
        [text("u = ", tg(pt(U), { form: "combined", vars, width: 8, mistakes: [{ term: pt(collect([...L, ...W])), message: "Das Rechteck hat vier Seiten – je zwei sind gleich lang." }] }))],
        `Addiere die vier Seiten ${ps(L)} und ${ps(W)}. Wie oft kommt jede vor?`,
        `u = ${ps(L)} + ${ps(W)} + ${ps(L)} + ${ps(W)} = ${ps(U)}`,
      ), hintRetry: `Jede Seite kommt zweimal vor: Verdopple zuerst ${ps(L)} + ${ps(L)} = ${ps(collect([...L, ...L]))}, danach dasselbe mit ${ps(W)}.` }],
    };
  }
  if (level === 2) {
    const v = pick(rng, ["x", "a", "s"]);
    const tri = coin(rng);
    const sideTerm = (): Poly => {
      const k = randInt(rng, 1, 4);
      const kind = randInt(rng, 0, 2);
      if (kind === 0) return [mo(k, v)];
      const c = coin(rng, 0.4) ? qn(randInt(rng, 1, 9) + 0.5) : Q(randInt(rng, 1, 9));
      return kind === 1 ? [mo(k, v), mo(c)] : [mo(k + 1, v), mo(neg(c))];
    };
    const sides = retry(() => { const s = Array.from({ length: tri ? 3 : 4 }, sideTerm); return new Set(s.map((x) => ps(x))).size === s.length ? s : null; });
    const pts: [number, number][] = tri ? pick(rng, [[[1, 8], [13, 8], [5, 1]], [[1, 8], [12, 8], [9, 1]], [[1, 7], [13, 8], [6, 1]]]) : pick(rng, [[[1, 8], [14, 8], [12, 1], [3, 2]], [[1, 7], [13, 8], [14, 2], [4, 1]], [[2, 8], [14, 7], [11, 1], [1, 2]]]);
    const U = collect(sides.flat());
    return {
      intro: [{ t: "figure", width: 15, height: 9, items: [{ k: "polygon", points: pts, sideLabels: sides.map((s) => ps(s)) }] }],
      steps: [{ ...step(
        `Gib einen Term für den Umfang des ${tri ? "Dreiecks" : "Vierecks"} an. Fasse zusammen.`,
        [text("u = ", tg(pt(U), { form: "combined", vars: [v], width: 9, mistakes: [
          ...sides.map((sd) => ({ term: pt(pSubL(U, sd)), message: "Eine Seite fehlt noch. Addiere alle Seitenlängen." })),
          { term: pt(collect(U.map((t) => ({ c: mul(t.c, Q(2)), v: t.v })))), message: "Nur beim Rechteck nimmt man die Seiten doppelt. Hier addierst du jede Seite einmal." },
        ] }))],
        `Addiere die ${sides.length} Seiten und fasse die ${v}-Glieder getrennt von den Zahlen zusammen.`,
        `u = ${sides.map((s) => (s.length > 1 ? `(${ps(s)})` : ps(s))).join(" + ")} = ${ps(U)}`,
      ), hintRetry: `Nimm zuerst die ersten beiden Seiten: ${ps(sides[0])} + ${ps(sides[1])} = ${ps(collect([...sides[0], ...sides[1]]))}. Danach die weiteren Seiten.` }],
    };
  }
  const [p, q] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"], ["r", "s"]]);
  const k1 = randInt(rng, 2, 5), w2 = randInt(rng, 1, k1 - 1), k2 = randInt(rng, 2, 4), h1 = randInt(rng, 1, k2 - 1);
  const sx = 11 / k1, sy = 7 / k2;
  const W = k1 * sx, H = k2 * sy, Wt = w2 * sx, Hr = h1 * sy;
  const mirror = coin(rng);
  const X = (x: number) => (mirror ? 1 + W - x : 1 + x);
  const Y = (y: number) => 1 + y;
  const pts: [number, number][] = [[X(0), Y(H)], [X(W), Y(H)], [X(W), Y(H - Hr)], [X(Wt), Y(H - Hr)], [X(Wt), Y(0)], [X(0), Y(0)]].map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  const lab = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);
  const U = collect([mo(2 * k1, p), mo(2 * k2, q)]);
  return {
    intro: [{ t: "figure", width: W + 2, height: H + 2, items: [{ k: "polygon", points: pts, sideLabels: [lab(k1, p), lab(h1, q), null, null, lab(w2, p), lab(k2, q)] }] }],
    steps: [{ ...step(
      "Gib einen Term für den Umfang der Figur an. Fasse zusammen.",
      [text("u = ", tg(pt(U), { form: "combined", vars: [p, q], width: 9, mistakes: [{ term: pt(collect([mo(k1 + w2, p), mo(k2 + h1, q)])), message: "Zwei Seiten sind nicht beschriftet. Berechne ihre Längen aus den anderen Seiten." }] }))],
      `Zwei Seiten sind unbeschriftet. Welche Länge ergibt ${lab(k1, p)} minus ${lab(w2, p)}?`,
      `Fehlende Seiten: ${lab(k1 - w2, p)} und ${lab(k2 - h1, q)}. u = ${lab(k1, p)} + ${lab(h1, q)} + ${lab(k1 - w2, p)} + ${lab(k2 - h1, q)} + ${lab(w2, p)} + ${lab(k2, q)} = ${ps(U)}`,
    ), hintRetry: `Die erste fehlende Seite ist ${lab(k1, p)} − ${lab(w2, p)} = ${lab(k1 - w2, p)}. Danach fehlt noch die zweite.` }],
  };
}

const pSubL = (a: Poly, b: Poly): Poly => collect([...a, ...b.map((t) => ({ c: neg(t.c), v: t.v }))]);

// term-umformung-fehler ------------------------------------------------------------------

function termUmformungFehler(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "a", "y"]);
  const r = (lo: number, hi: number) => randInt(rng, lo, hi);
  const okStmts = (): [string, string][] => {
    const a = r(2, 6), b = r(2, 6), c = r(1, 9), d = r(2, 5), e = r(1, 6);
    return [
      [`${a}${v} + ${b}${v} = ${a + b}${v}`, `${a} + ${b} = ${a + b}: Gleichartige Glieder werden richtig zusammengefasst.`],
      [`${a}${v} + ${c} + ${v} = ${a + 1}${v} + ${c}`, `${a}${v} + ${v} = ${a + 1}${v}, die Zahl ${c} bleibt allein: Das stimmt.`],
      [`${a + b}${v} − ${b}${v} = ${a === 1 ? "" : a}${v}`, `${a + b} − ${b} = ${a}: Das stimmt.`],
      [`${d} · (${v} + ${e}) = ${d}${v} + ${d * e}`, `Beide Glieder in der Klammer werden mit ${d} multipliziert: ${d} · ${e} = ${d * e}. Das stimmt.`],
      [`${c} + ${a}${v} − ${c} = ${a}${v}`, `${c} − ${c} = 0, übrig bleibt ${a}${v}: Das stimmt.`],
      [`−(${v} − ${e}) = −${v} + ${e}`, "Das Minus vor der Klammer ändert beide Vorzeichen: Das stimmt."],
      ...(level === 3 ? [
        [`−${d} · (${v} − ${e}) = −${d}${v} + ${d * e}`, `−${d} · (−${e}) = +${d * e}: Das stimmt.`] as [string, string],
        [`${c + 10} − (${v} − ${e}) = ${c + 10 + e} − ${v}`, `Das Minus ändert beide Vorzeichen: −(−${e}) = +${e}, also ${c + 10} + ${e}. Das stimmt.`] as [string, string],
        [`${c + 10} − ${d} · (${v} + ${e}) = ${c + 10 - d * e} − ${d}${v}`, fixMinus(`Erst ${d} · ${e} = ${d * e}, dann ${c + 10} − ${d * e} = ${c + 10 - d * e}: Das stimmt.`)] as [string, string],
      ] : []),
    ];
  };
  let wrong: string, left: string, fix: Poly, why: string, mis: { term: string; message: string }[] = [], shownWrong = "";
  if (level === 1) {
    const a = r(2, 8), b = r(2, 8), k = r(0, 2);
    if (k === 0) { left = `${a} + ${b}${v}`; wrong = `${left} = ${a + b}${v}`; shownWrong = `${a + b}${v}`; fix = [mo(b, v), mo(a)]; why = `Die Zahl ${a} und ${b}${v} sind nicht gleichartig – der Term lässt sich nicht zusammenfassen.`; }
    else if (k === 1) { left = `${a}${v} + ${b} + ${v}`; wrong = `${left} = ${a + b + 1}${v}`; shownWrong = `${a + b + 1}${v}`; fix = [mo(a + 1, v), mo(b)]; why = `Nur ${a}${v} und ${v} sind gleichartig: ${a + 1}${v} + ${b}.`; }
    else { left = `${a}${v} + ${b} − ${v}`; wrong = `${left} = ${a + b - 1}${v}`; shownWrong = `${a + b - 1}${v}`; fix = [mo(a - 1, v), mo(b)]; why = `Nur ${a}${v} und −${v} sind gleichartig: ${ps([mo(a - 1, v), mo(b)])}.`; }
  } else if (level === 2) {
    const a = r(3, 9), k = pick(rng, [0, 0, 1, 1, 2]);
    if (k === 0) { left = `${a}${v} − ${v}`; wrong = `${left} = ${a}`; shownWrong = `${a}`; fix = [mo(a - 1, v)]; why = `${v} bedeutet 1${v}: ${a}${v} − 1${v} = ${a - 1}${v}.`; }
    else if (k === 1) { left = `${a}${v} + ${v}`; wrong = `${left} = ${a}${v}`; shownWrong = `${a}${v}`; fix = [mo(a + 1, v)]; why = `${v} bedeutet 1${v}: ${a}${v} + 1${v} = ${a + 1}${v}.`; }
    else { left = `${v} + ${v} + ${v}`; wrong = `${left} = ${v}³`; shownWrong = `${v}^3`; fix = [mo(3, v)]; why = `Drei gleiche Summanden: ${v} + ${v} + ${v} = 3 · ${v} = 3${v}.`; }
    mis = [{ term: shownWrong, message: `Das ist die falsche Umformung von oben. Denk daran: ${v} ist 1${v}.` }];
  } else {
    const a = r(2, 6), b = r(2, 9), c = r(4, 15), k = r(0, 3);
    if (k === 0) { left = `−(${a}${v} − ${b})`; wrong = `${left} = −${a}${v} − ${b}`; shownWrong = `-${a}${v}-${b}`; fix = [mo(-a, v), mo(b)]; why = `Das Minus vor der Klammer ändert jedes Vorzeichen: −(−${b}) = +${b}.`; }
    else if (k === 1) { left = `${c} − ${a} · (${v} − ${b})`; wrong = `${left} = ${c} − ${a}${v} − ${a * b}`; shownWrong = `${c}-${a}${v}-${a * b}`; fix = collect([mo(c + a * b), mo(-a, v)]); why = `−${a} · (−${b}) = +${a * b}, also ${ps(fix)}.`; }
    else if (k === 2) { left = `−${a} · (${v} + ${b})`; wrong = `${left} = −${a}${v} + ${a * b}`; shownWrong = `-${a}${v}+${a * b}`; fix = [mo(-a, v), mo(-a * b)]; why = `−${a} · ${b} = −${a * b}.`; }
    else { left = `${c} − (${v} + ${b})`; wrong = `${left} = −${v} + ${c + b}`; shownWrong = `-${v}+${c + b}`; fix = collect([mo(-1, v), mo(c - b)]); why = `−(${v} + ${b}) = −${v} − ${b}, also ${ps(fix)}.`; }
    mis = [{ term: shownWrong, message: "Das ist die falsche Umformung von oben. Ein Minus vor der Klammer ändert jedes Vorzeichen in der Klammer." }, { term: pt(fix.map((t) => (t.v ? t : { c: neg(t.c), v: t.v }))), message: "Prüfe das Vorzeichen der Zahl." }];
  }
  if (level === 1) mis = [{ term: shownWrong, message: "Das ist die falsche Umformung von oben. Zahlen und Glieder mit Variable lassen sich nicht zusammenfassen." }];
  const others = sample(rng, okStmts().filter((o) => o[0] !== wrong && (level > 1 || !o[0].startsWith("−("))), 3);
  return {
    steps: [
      step(
        "Eine Umformung ist falsch. Welche?",
        [hintChoice(choice(rng, wrong, others.map((o) => o[0])), (option, right) => right ? undefined : `Rechne nach: ${others.find((o) => o[0] === option)?.[1] ?? "Diese Umformung stimmt."}`)],
        level === 3 ? "Vergleiche in jeder Zeile die Vorzeichen vor und nach dem Auflösen der Klammer. Rechne die Zeilen mit Klammer nach." : level === 2 ? `Setze für ${v} in jede Umformung dieselbe kleine Zahl ein und vergleiche links und rechts: Bei welcher Zeile kommt nicht dasselbe heraus?` : "Vergleiche bei jeder Umformung die Glieder links mit dem Ergebnis rechts: Wurden nur Glieder mit demselben Variablenteil zusammengefasst?",
        `Falsch ist: ${wrong}`,
      ),
      step(
        "Schreibe die Umformung richtig.",
        [text(`${left} = `, tg(pt(fix), { form: "combined", vars: [v], width: 8, mistakes: mis }))],
        level === 2 ? `Zähle ${v} als 1${v} und rechne ${left} Glied für Glied nach.` : level === 3 ? `Öffne die Klammer in ${left}: Welches Vorzeichen bekommt jedes Glied?` : `Fasse in ${left} nur Glieder mit demselben Variablenteil zusammen.`,
        why,
      ),
    ],
  };
}

// ===========================================================================
// 7.3 Gleichungen

const LSG = ["eine Lösung", "keine Lösung"];

// gleichung-loesung-pruefen --------------------------------------------------------------

function gleichungLoesungPruefen(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y", "z"]);
  if (level === 1 || level === 2) {
    const e = retry(() => {
      const sol = level === 1 ? randInt(rng, 1, 10) : randInt(rng, -6, 8);
      const a = randInt(rng, 2, 9), b = level === 1 ? randInt(rng, 1, 30) : nz(rng, -15, 15);
      const c = level === 1 ? 0 : nz(rng, -5, 9);
      if (c === a) return null;
      const d = (a - c) * sol + b;
      if (level === 1 && d > 120) return null;
      const L: Poly = [mo(a, v), mo(b)];
      const R: Poly = level === 1 ? [mo(d)] : [mo(c, v), mo(d)];
      const isSol = coin(rng);
      const x = isSol ? sol : sol + pick(rng, [-2, -1, 1, 2]);
      if (level === 1 && x < 1) return null;
      return { L, R, x, isSol };
    });
    const lv = val(pEval(e.L, { [v]: Q(e.x) }));
    const rv = val(pEval(e.R, { [v]: Q(e.x) }));
    const subst = (p: Poly) => p.filter((t) => t.c.n !== 0).map((t, i) => {
      const sign = i === 0 ? (t.c.n < 0 ? "−" : "") : t.c.n < 0 ? " − " : " + ";
      const a = Math.abs(val(t.c));
      return sign + (t.v ? `${a === 1 ? "" : a + " · "}${par(Q(e.x))}` : String(a));
    }).join("");
    // Stufe 2 (negative Zahlen möglich, Variable auf beiden Seiten): je Seite eine Termwert-Kette, danach der Vergleich
    if (level === 2) {
      const xq = Q(e.x);
      const eqTex = `$${plainToTex(eqS({ l: e.L, r: e.R }))}$`;
      const first = (p: Poly) => { const t = p.find((u) => u.v && Math.abs(val(u.c)) > 1); return t ? `Was ergibt ${qs(t.c)} · ${par(xq)}? Danach rechnest du mit der übrigen Zahl weiter.` : `Was ergibt ${subst(p.filter((u) => u.c.n !== 0).slice(0, 2))}? Danach rechnest du weiter, falls noch etwas übrig ist.`; };
      const side = (p: Poly, name: string, lead: string, i: number) => evalStepFull(ps(p), { [v]: xq }, {
        index: i,
        instruction: `${lead}Setze $${v} = ${qs(xq)}$ in die ${name} Seite $${plainToTex(ps(p))}$ ein und rechne Schritt für Schritt.`,
        hint: e.x < 0
          ? `Setze ${v} = ${par(xq)} in Klammern ein und rechne zuerst die Produkte, dann Plus und Minus.`
          : `Setze für ${v} die Zahl ${qs(xq)} ein und rechne zuerst die Produkte, dann Plus und Minus.`,
        explanation: `${name === "linke" ? "Links" : "Rechts"}: ${subst(p)} = ${qs(Q(name === "linke" ? lv : rv))}`,
      });
      return {
        steps: [
          { ...side(e.L, "linke", `Prüfe, ob ${v} = ${qs(xq)} eine Lösung der Gleichung ${eqTex} ist. `, 0), hintRetry: first(e.L) },
          { ...side(e.R, "rechte", "", 1), hintRetry: first(e.R) },
          { ...step(`Vergleiche die beiden Seiten. Ist ${v} = ${qs(xq)} eine Lösung?`, [text(`${v} = ${qs(xq)} ist `, selH(LSG, e.isSol ? 0 : 1, () => `Setze ${qs(xq)} links und rechts ein und vergleiche die beiden Werte: Ist die Aussage wahr?`), ".")],
            `Vergleiche die beiden Werte für ${v} = ${qs(xq)}. Stimmen sie überein?`,
            `${qs(Q(lv))} ${lv === rv ? "=" : "≠"} ${qs(Q(rv))}: ${e.isSol ? "wahre Aussage, also eine Lösung" : "falsche Aussage, also keine Lösung"}.`), hintRetry: `Links ergibt sich ${qs(Q(lv))}, rechts ${qs(Q(rv))}. Vergleiche die beiden Werte.` },
        ],
      };
    }
    return {
      steps: [{ ...step(
        `Prüfe, ob ${v} = ${qs(Q(e.x))} eine Lösung der Gleichung ${eqS({ l: e.L, r: e.R })} ist.`,
        level === 1
          ? [text(`Linke Seite: ${subst(e.L)} = `, num(lv, { width: 3, mistakes: [{ value: Number(`${val(e.L[0].c)}${e.x}`) + val(e.L[1].c), message: `${val(e.L[0].c)}${v} bedeutet ${val(e.L[0].c)} · ${v}.` }] })), text(`Rechte Seite: ${qs(Q(rv))}`), text(`${v} = ${e.x} ist `, selH(LSG, e.isSol ? 0 : 1, () => `Setze ${e.x} links und rechts ein und vergleiche die beiden Werte: Ist die Aussage wahr?`), ".")]
          : [text(`Linke Seite: ${subst(e.L)} = `, num(lv, { signed: true, width: 3 })), text(`Rechte Seite: ${subst(e.R)} = `, num(rv, { signed: true, width: 3 })), text(`${v} = ${qs(Q(e.x))} ist `, selH(LSG, e.isSol ? 0 : 1, () => `Setze ${qs(Q(e.x))} links und rechts ein und vergleiche die beiden Werte: Ist die Aussage wahr?`), ".")],
        `Setze ${qs(Q(e.x))} links und rechts ein. Ergibt sich dieselbe Zahl?`,
        `${qs(Q(lv))} ${lv === rv ? "=" : "≠"} ${qs(Q(rv))} – ${e.isSol ? "wahre Aussage, also eine Lösung" : "falsche Aussage, also keine Lösung"}.`,
      ), hintRetry: fixMinus(`Rechne zuerst ${val(e.L[0].c)} · ${e.x} = ${val(e.L[0].c) * e.x}. Danach ${val(e.L[1].c)} dazu.`) }],
    };
  }
  // Stufe 3: alle Lösungen aus −4 … 4
  const kind = randInt(rng, 0, 4);
  let show = "", f: (x: number) => boolean = () => false;
  const X = (x: number) => qp0(x);
  let probe: (x: number) => string = () => "";
  if (kind === 0) { const s = randInt(rng, 1, 4); show = `${v}² = ${s * s}`; f = (x) => x * x === s * s; probe = (x) => `${X(x)}² = ${x * x}`; }
  else if (kind === 1) { const p = nz(rng, -4, 4); show = `${v} · (${v} ${p < 0 ? "+" : "−"} ${Math.abs(p)}) = 0`; f = (x) => x * (x - p) === 0; probe = (x) => `${X(x)} · (${X(x)} ${p < 0 ? "+" : "−"} ${Math.abs(p)}) = ${X(x)} · ${X(x - p)} = ${x * (x - p)}`; }
  else if (kind === 2) { const [p, q] = retry(() => { const a = randInt(rng, -4, 4), b = randInt(rng, -4, 4); return a < b ? [a, b] : null; }); const fac = (r: number) => (r === 0 ? v : `(${v} ${r < 0 ? "+" : "−"} ${Math.abs(r)})`); show = `${fac(p)} · ${fac(q)} = 0`; f = (x) => (x - p) * (x - q) === 0; const facX = (r: number, x: number) => (r === 0 ? X(x) : `(${X(x)} ${r < 0 ? "+" : "−"} ${Math.abs(r)})`); probe = (x) => `${facX(p, x)} · ${facX(q, x)} = ${X(x - p)} · ${X(x - q)} = ${(x - p) * (x - q)}`; }
  else if (kind === 3) { const s = randInt(rng, -4, 4), a = randInt(rng, 2, 5), b = nz(rng, -6, 6), c = randInt(rng, 1, a - 1); const d = (a - c) * s + b; show = eqS({ l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] }); f = (x) => a * x + b === c * x + d; probe = (x) => `links ${a} · ${X(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${a * x + b}, rechts ${c} · ${X(x)} ${d < 0 ? "−" : "+"} ${Math.abs(d)} = ${c * x + d}`; }
  else { const s = randInt(rng, 1, 3); const t = coin(rng) ? 1 : -1; show = `(${v} ${t > 0 ? "+" : "−"} 1)² = ${s * s}`; f = (x) => (x + t) * (x + t) === s * s; probe = (x) => `(${X(x)} ${t > 0 ? "+" : "−"} 1)² = ${X(x + t)}² = ${(x + t) * (x + t)}`; }
  const opts = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const ok = opts.filter(f);
  if (!ok.length) return gleichungLoesungPruefen(level, rng);
  const miss = opts.find((x) => !ok.includes(x))!;
  return {
    steps: [{ ...step(
      `Welche ganzen Zahlen von −4 bis 4 sind Lösungen der Gleichung ${show}? Wähle alle aus.`,
      [hintChoice({ t: "choice", options: opts.map((x) => qs(Q(x))), answer: ok.map((x) => opts.indexOf(x)), multiple: true }, (option, right) => right
        ? `Setze ${option} ein: Bei dieser Zahl entsteht eine wahre Aussage.`
        : `Setze ${option} in die Gleichung ein und rechne beide Seiten aus: Entsteht wirklich eine wahre Aussage?`)],
      `Setze in ${show} der Reihe nach −4 bis 4 ein: Welche Zahlen ergeben eine wahre Aussage?`,
      fixMinus(`Lösungen: ${ok.map((x) => qs(Q(x))).join(" und ")}; ${ok.map((x) => `Probe für ${qs(Q(x))}: ${probe(x)}`).join("; ")}`),
    ), hintRetry: `Setze ${qs(Q(miss))} ein: ${probe(miss)}. Entsteht daraus eine wahre Aussage?` }],
  };
}

// gleichung-probieren ---------------------------------------------------------------------

function gleichungProbieren(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "n", "a"]);
  if (level === 1 || level === 2) {
    const e = retry(() => {
      const sol = randInt(rng, level === 1 ? 1 : 2, level === 1 ? 10 : 12);
      const a = randInt(rng, 2, 9), b = randInt(rng, 0, 20);
      const c = level === 1 ? 0 : randInt(rng, 1, a - 1);
      const d = (a - c) * sol + b;
      if (level === 2 && (d <= 0 || c === 0)) return null;
      return { sol, l: [mo(a, v), mo(b)] as Poly, r: (level === 1 ? [mo(d)] : [mo(c, v), mo(d)]) as Poly };
    });
    const xs = retry(() => { const s = [...new Set([e.sol, ...sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3)])].sort((p, q) => p - q); return s.length === 4 ? s : null; });
    const L = ps(e.l), R = ps(e.r);
    const lvs = xs.map((x) => val(pEval(e.l, { [v]: Q(x) })));
    const rvs = xs.map((x) => val(pEval(e.r, { [v]: Q(x) })));
    const lastRow = xs.length - 1;
    const row = lvs[lastRow] === rvs[lastRow] ? 0 : lastRow;
    const calc = (p: Poly, y: number) => p.map((t) => (t.v ? `${qs(t.c)} · ${dec(y)}` : qs(t.c))).join(" + ").replace(/\+ −/gu, "−");
    return {
      steps: [{ ...step(
        `Löse $${L} = ${R}$ durch Probieren. Berechne die Werte in der Tabelle.`,
        [
          table([[v], [`$${L}$`], [`$${R}$`]], xs.map((x) => [[String(x)], [num(val(pEval(e.l, { [v]: Q(x) })), { width: 3 })], [num(val(pEval(e.r, { [v]: Q(x) })), { width: 3 })]])),
          text(`Lösung: ${v} = `, num(e.sol, { width: 2 })),
        ],
        level === 1 ? `Für welche Zahl ergibt die linke Seite genau ${R}?` : `Vergleiche die Werte der beiden Terme für ${v} = ${xs.join(", ")} Zeile für Zeile: In welcher Zeile sind sie gleich?`,
        `Für ${v} = ${e.sol}: ${qs(pEval(e.l, { [v]: Q(e.sol) }))} = ${qs(pEval(e.r, { [v]: Q(e.sol) }))}`,
      ), hintRetry: `Rechne die ${row === lastRow ? "letzte" : "erste"} Zeile aus: ${calc(e.l, xs[row])} und ${calc(e.r, xs[row])}. Die linke Seite ist ${lvs[row] < rvs[row] ? "kleiner" : "größer"}, also probiere ${lvs[row] < rvs[row] ? "größere" : "kleinere"} Zahlen.` }],
    };
  }
  // Stufe 3: systematisch eingrenzen
  const e = retry(() => {
    const sol = randInt(rng, 3, 18);
    const a = randInt(rng, 3, 9), c = randInt(rng, 1, a - 1), b = randInt(rng, 0, 20);
    const d = (a - c) * sol + b;
    return d > 0 ? { sol, l: [mo(a, v), mo(b)] as Poly, r: [mo(c, v), mo(d)] as Poly } : null;
  });
  const tested: number[] = [];
  let lo = 0, hi = 21;
  while (hi - lo > 2) {
    let m = Math.floor((lo + hi) / 2);
    if (m === e.sol) m = m + 1 < hi ? m + 1 : m - 1;
    if (m <= lo || m >= hi) break;
    tested.push(m);
    if (m < e.sol) lo = m; else hi = m;
  }
  tested.sort((a, b) => a - b);
  const L = ps(e.l), R = ps(e.r);
  const CMP = ["<", ">"];
  return {
    steps: [{ ...step(
      `Die Gleichung $${L} = ${R}$ hat eine natürliche Zahl zwischen 1 und 20 als Lösung. Fülle die Probiertabelle aus und grenze die Lösung ein.`,
      [
        table([[v], ["linke Seite"], ["Vergleich"], ["rechte Seite"]], tested.map((x) => {
          const lv = val(pEval(e.l, { [v]: Q(x) })), rv = val(pEval(e.r, { [v]: Q(x) }));
          return [[String(x)], [num(lv, { width: 3 })], [sel(CMP, lv < rv ? 0 : 1)], [num(rv, { width: 3 })]];
        })),
        text(`Lösung: ${v} = `, num(e.sol, { width: 2 })),
      ],
      `Vergleiche in der Tabelle ab ${tested[0]}: Wird die linke Seite größer oder kleiner als die rechte?`,
      `Die Lösung liegt zwischen ${lo} und ${hi}. Für ${v} = ${e.sol}: ${qs(pEval(e.l, { [v]: Q(e.sol) }))} = ${qs(pEval(e.r, { [v]: Q(e.sol) }))}`,
    ), hintRetry: `Rechne zuerst bei ${v} = ${tested[0]} beide Seiten aus: Setze ${tested[0]} für ${v} in $${L}$ und in $${R}$ ein. Vergleiche dann mit < oder >.` }],
  };
}

// gleichung-loesung-zuordnen -------------------------------------------------------------

/** Gleichung plus erster Rechenschritt für den zweiten Tipp (ohne das Ergebnis zu nennen). */
function simpleEq(rng: Rng, sol: Q, v: string, level: Level): { eq: string; retry: string } {
  const kind = randInt(rng, 0, level === 1 ? 3 : 4);
  const s = sol;
  if (kind === 0) {
    const b = nz(rng, 1, 15);
    const rhs = add(s, Q(b));
    const eq = eqS({ l: [mo(1, v), mo(b)], r: [mo(rhs)] });
    return { eq, retry: `Bei ${eq} wird ${Math.abs(b)} ${b < 0 ? "abgezogen" : "addiert"}. ${b < 0 ? "Addiere" : "Ziehe"} zuerst ${Math.abs(b)}${b < 0 ? "" : " ab"}: ${qs(rhs)} ${b < 0 ? "+" : "−"} ${Math.abs(b)}.` };
  }
  if (kind === 1) {
    const a = randInt(rng, 2, 9);
    const rhs = mul(s, Q(a));
    const eq = eqS({ l: [mo(a, v)], r: [mo(rhs)] });
    return { eq, retry: `Bei ${eq} steht ${a} mal ${v}. Teile zuerst ${qs(rhs)} : ${a}.` };
  }
  if (kind === 2) {
    const a = randInt(rng, 2, 6), b = randInt(rng, 1, 12);
    const bb = level === 1 ? b : -b;
    const rhs = add(mul(s, Q(a)), Q(bb));
    const eq = eqS({ l: [mo(a, v), mo(bb)], r: [mo(rhs)] });
    return { eq, retry: `Bei ${eq} steht ${a}${v} ${bb > 0 ? "+" : "−"} ${Math.abs(bb)}. ${bb > 0 ? `Ziehe zuerst ${b} ab: ${qs(rhs)} − ${b}` : `Addiere zuerst ${b}: ${qs(rhs)} + ${b}`}.` };
  }
  if (kind === 3) {
    const b = randInt(rng, 1, 12);
    const rhs = sub(s, Q(b));
    const eq = eqS({ l: [mo(1, v), mo(-b)], r: [mo(rhs)] });
    return { eq, retry: `Bei ${eq} wird ${b} abgezogen. Addiere zuerst ${b}: ${qs(rhs)} + ${b}.` };
  }
  const a = randInt(rng, 2, 5);
  const rhs = mul(s, Q(-a));
  const eq = eqS({ l: [mo(-a, v)], r: [mo(rhs)] });
  return { eq, retry: `Bei ${eq} steht ${a} mal ${v}, mit Minus davor. Teile zuerst ${qs(rhs)} : (−${a}).` };
}

function gleichungLoesungZuordnen(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "y", "a"]);
  const count = level === 1 ? 3 : level === 2 ? 5 : 4;
  const sols = retry(() => {
    const s: Q[] = [];
    for (let i = 0; i < count; i++) {
      if (level === 1) s.push(Q(randInt(rng, 1, 12)));
      else if (level === 2) s.push(Q(randInt(rng, -9, 9)));
      else s.push(coin(rng, 0.7) ? qn((nz(rng, -19, 19) * 5) / 10) : Q(nz(rng, -9, 9)));
    }
    const keys = s.map((q) => qs(q));
    if (new Set(keys).size < count) return null;
    if (level === 2 && s.filter((q) => q.n < 0).length < 2) return null;
    if (level === 3 && s.filter((q) => !isInt(q)).length < 2) return null;
    return s;
  });
  const leftItems = retry(() => { const eqs = sols.map((s) => simpleEq(rng, s, v, level)); return new Set(eqs.map((e) => e.eq)).size === count ? eqs : null; });
  const left = leftItems.map((e) => e.eq);
  const extra: string[] = [];
  if (level === 3) {
    for (const s of sols) {
      const cand = qs(neg(s));
      if (s.n !== 0 && !sols.some((t) => qs(t) === cand) && !extra.includes(cand)) extra.push(cand);
      if (extra.length >= 2) break;
    }
    for (let k = 1; extra.length < 2; k++) {
      const cand = qs(add(sols[0], Q(k)));
      if (!sols.some((t) => qs(t) === cand) && !extra.includes(cand)) extra.push(cand);
    }
  }
  const right = shuffle(rng, [...sols.map((s) => `${v} = ${qs(s)}`), ...extra.map((x) => `${v} = ${x}`)]);
  return {
    steps: [{ ...step(
      level === 3 ? "Ordne jeder Gleichung ihre Lösung zu. Zwei Lösungen bleiben übrig." : "Ordne jeder Gleichung ihre Lösung zu.",
      [hintMatch({ t: "match", left, right, answer: sols.map((s) => right.indexOf(`${v} = ${qs(s)}`)) }, (eq, cand) => {
        const i = left.indexOf(eq);
        const candNum = cand.replace(`${v} = `, "");
        return `Setze ${candNum} für ${v} in „${eq}“ ein und vergleiche beide Seiten.${level === 3 && candNum === qs(neg(sols[i])) ? " Achte dabei auf das Vorzeichen." : ""}`;
      })],
      `Beginne mit ${left[0]}: Setze eine Lösung von rechts ein und vergleiche beide Seiten.`,
      left.map((l, i) => `${l} → ${v} = ${qs(sols[i])}`).join("; "),
    ), hintRetry: leftItems[0].retry }],
  };
}

// gleichung-rueckwaerts --------------------------------------------------------------------

const INV: Record<Op, Op> = { "+": "−", "−": "+", "·": ":", ":": "·" };
const applyOp = (x: Q, op: Op, n: Q) => (op === "+" ? add(x, n) : op === "−" ? sub(x, n) : op === "·" ? mul(x, n) : div(x, n));

function chainEquation(ops: { op: Op; n: number }[], v: string): string {
  let t = v;
  ops.forEach(({ op, n }, i) => {
    if (op === "·" && i === 0) t = `${n}${v}`;
    else if ((op === "·" || op === ":") && i > 0) t = `(${t}) ${op} ${n}`;
    else t = `${t} ${op} ${n}`;
  });
  return t;
}

/** stage = Eingabeart der Rechenkette (1 Umkehrungen vorgegeben, 2 Kärtchen, 3 getippt); level = Aufbau der Aufgabe (Klasse 8 ruft Stufe 1 mit level 2 auf) */
export function gleichungRueckwaertsAt(level: Level, stage: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "n"]);
  const { ops, sol } = retry(() => {
    const sol = level === 3 ? nz(rng, -9, 12) : randInt(rng, 1, level === 1 ? 60 : 12);
    const pm = () => ({ op: pick(rng, ["+", "−"] as Op[]), n: randInt(rng, 2, level === 1 ? 40 : 20) });
    const md = () => ({ op: pick(rng, ["·", "·", ":"] as Op[]), n: randInt(rng, 2, 9) });
    let ops: { op: Op; n: number }[];
    if (level === 1) ops = [coin(rng, 0.7) ? pm() : md()];
    else if (level === 2) ops = [md(), pm()];
    else ops = [pm(), md()];
    // Division muss aufgehen
    let x = Q(sol);
    for (const o of ops) {
      x = applyOp(x, o.op, Q(o.n));
      if (!isInt(x)) return null;
    }
    if (level < 3 && x.n <= 0) return null;
    if (level === 3 && sol > 0 && x.n > 0 && coin(rng, 0.6)) return null;
    return { ops, sol };
  });
  const vals = [Q(sol)];
  for (const o of ops) vals.push(applyOp(vals[vals.length - 1], o.op, Q(o.n)));
  const c = vals[vals.length - 1];
  const lastOp = ops[ops.length - 1];
  const invOp: Op = lastOp.op === "+" ? "−" : lastOp.op === "−" ? "+" : lastOp.op === "·" ? ":" : "·";
  const eqShow = `${chainEquation(ops, v)} = ${qs(c)}`;
  const nums = chainValues(ops, sol);
  const probeT = chainEquation(ops, "§").replace(/(\d+)§/, "$1 · §");
  const probe = probeT.replace("§", probeT.startsWith("(§") ? qs(Q(sol)) : par(Q(sol)));
  return {
    steps: [
      { ...step(
        `Löse $${eqShow}$ durch Rückwärtsrechnen. Ergänze die Rechenkette.`,
        [buildOpChain(ops, sol, v, stage, rng)],
        `Kehre zuerst ${ops[ops.length - 1].op} ${ops[ops.length - 1].n} um. Rechne dann von rechts nach links weiter.`,
        `Regel: Rückwärts kehrst du jede Rechnung um, von der letzten zur ersten (aus + wird −, aus · wird :). ${backwardText(ops, nums)}. Probe: ${probe} = ${qs(c)}`,
      ), ...(ops.length > 1 ? { hintRetry: `Rückwärts startest du bei ${qs(c)}: ${qs(c)} ${invOp} ${qs(Q(lastOp.n))}. Welche Rechnung kehrst du als Nächstes um?` } : {}) },
      probeValueStep(`$${probe}$`, v, Q(sol), c),
    ],
  };
}

function gleichungRueckwaerts(level: Level, rng: Rng): Draft {
  return gleichungRueckwaertsAt(level, level, rng);
}

// gleichung-zahlenraetsel -------------------------------------------------------------------

function gleichungZahlenraetsel(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const v = "x";
  if (level === 1) {
    const sol = randInt(rng, 2, 40);
    const kind = randInt(rng, 0, 3);
    const n = randInt(rng, 3, 25), k = randInt(rng, 2, 9);
    const P = ([
      { say: `Wenn ich zu meiner Zahl ${n} addiere, erhalte ich ${sol + n}.`, ok: `x + ${n} = ${sol + n}`, wrong: [[`x − ${n} = ${sol + n}`, `Im Rätsel wird ${n} addiert, nicht subtrahiert.`], [`${n}x = ${sol + n}`, `${n} wird zur Zahl addiert, nicht mit ihr multipliziert.`], [`x + ${sol + n} = ${n}`, `${sol + n} ist das Ergebnis und gehört hinter das Gleichheitszeichen; ${n} wird addiert.`]], x: sol, how: `${sol + n} − ${n} = ${sol}` },
      { say: `Wenn ich von meiner Zahl ${n} subtrahiere, erhalte ich ${sol}.`, ok: `x − ${n} = ${sol}`, wrong: [[`${n} − x = ${sol}`, `Von meiner Zahl wird ${n} abgezogen – die Zahl steht vorn.`], [`x + ${n} = ${sol}`, `Im Rätsel wird ${n} subtrahiert, nicht addiert.`], [`x : ${n} = ${sol}`, `Im Rätsel wird subtrahiert, nicht geteilt.`]], x: sol + n, how: `${sol} + ${n} = ${sol + n}` },
      { say: `Wenn ich meine Zahl mit ${k} multipliziere, erhalte ich ${k * sol}.`, ok: `${k}x = ${k * sol}`, wrong: [[`x + ${k} = ${k * sol}`, `Im Rätsel wird multipliziert, nicht addiert.`], [`x : ${k} = ${k * sol}`, `Im Rätsel wird mit ${k} multipliziert, nicht durch ${k} geteilt.`], [`${k * sol}x = ${k}`, `${k * sol} ist das Ergebnis (rechts), ${k} ist der Faktor vor x.`]], x: sol, how: `${k * sol} : ${k} = ${sol}` },
      { say: `Wenn ich meine Zahl durch ${k} teile, erhalte ich ${sol}.`, ok: `x : ${k} = ${sol}`, wrong: [[`${k}x = ${sol}`, `Im Rätsel wird durch ${k} geteilt, nicht mit ${k} multipliziert.`], [`${k} : x = ${sol}`, `Meine Zahl wird geteilt – sie steht vorn: x : ${k}.`], [`x − ${k} = ${sol}`, `Im Rätsel wird geteilt, nicht subtrahiert.`]], x: sol * k, how: `${sol} · ${k} = ${sol * k}` },
    ] as { say: string; ok: string; wrong: [string, string][]; x: number; how: string }[])[kind];
    const probe = kind === 0 ? { expr: `${sol} + ${n}`, value: sol + n }
      : kind === 1 ? { expr: `${sol + n} − ${n}`, value: sol }
        : kind === 2 ? { expr: `${k} · ${sol}`, value: k * sol }
          : { expr: `${sol * k} : ${k}`, value: sol };
    return {
      context: "raetsel1: " + ["addieren", "subtrahieren", "multiplizieren", "dividieren"][kind],
      intro: [text(`${name}: „Ich denke mir eine Zahl. ${P.say}“`)],
      steps: [
        step("Welche Gleichung passt zum Rätsel?", [choiceH(rng, P.ok, P.wrong)], `Welche Rechnung steht im Rätsel: plus, minus, mal oder durch? Und wie heißt die Zahl dahinter?`, P.ok),
        step("Löse die Gleichung.", [eqChain(P.ok, level, [text(`${P.ok}   →   x = `, num(P.x, { width: 3 }))])], `Löse ${P.ok}: Welche Rechnung machst du zuerst rückgängig?`, P.how),
        probeValueStep(`$${probe.expr}$`, v, Q(P.x), Q(probe.value)),
      ],
    };
  }
  if (level === 2) {
    const sol = randInt(rng, 2, 15);
    const k = randInt(rng, 2, 9), n = randInt(rng, 2, 20);
    const kind = randInt(rng, 0, 3);
    const P = [
      { say: `Ich multipliziere meine Zahl mit ${k} und subtrahiere dann ${n}. Ich erhalte ${k * sol - n}.`, l: `${k}x-${n}`, r: k * sol - n, mis: [{ term: `${k}(x-${n})`, message: `Erst mal ${k}, dann minus ${n} – ohne Klammer.` }] },
      { say: `Ich multipliziere meine Zahl mit ${k} und addiere ${n}. Ich erhalte ${k * sol + n}.`, l: `${k}x+${n}`, r: k * sol + n, mis: [{ term: `${k}(x+${n})`, message: `Erst mal ${k}, dann plus ${n} – ohne Klammer.` }, { term: `${n}x+${k}`, message: "Welche Zahl ist der Faktor, welche wird addiert?" }] },
      { say: `Ich teile meine Zahl durch ${k} und addiere ${n}. Ich erhalte ${sol + n}.`, l: `x:${k}+${n}`, r: sol + n, mis: [{ term: `(x+${n}):${k}`, message: `Erst teilen, dann ${n} addieren – ohne Klammer.` }] },
      { say: `Ich subtrahiere ${n} vom ${FACH[k]}n meiner Zahl. Ich erhalte ${k * sol - n}.`, l: `${k}x-${n}`, r: k * sol - n, mis: [{ term: `${n}-${k}x`, message: `${n} wird vom ${FACH[k]}n abgezogen – das ${FACH[k]} steht vorn.` }] },
    ][kind];
    if (P.r <= 0) return gleichungZahlenraetsel(level, rng);
    const x = kind === 2 ? sol * k : sol;
    const probeExpr = kind === 0 ? `${k} · ${x} − ${n}` : kind === 1 ? `${k} · ${x} + ${n}` : kind === 2 ? `${x} : ${k} + ${n}` : `${k} · ${x} − ${n}`;
    const solveRetry = kind === 2
      ? `Subtrahiere zuerst ${n}: ${P.r} − ${n} = ${qs(Q(P.r - n))}. Danach steht x : ${k} allein.`
      : kind === 1
        ? `Subtrahiere zuerst ${n}: ${P.r} − ${n} = ${qs(Q(P.r - n))}. Danach steht ${k}x allein.`
        : `Addiere zuerst ${n}: ${P.r} + ${n} = ${qs(Q(P.r + n))}. Danach steht ${k}x allein.`;
    return {
      context: "raetsel2: " + ["produkt-minus", "produkt-plus", "quotient-plus", "faches-minus"][kind],
      intro: [text(`${name}: „${P.say}“`)],
      steps: [
        step("Stelle die Gleichung auf. Die gedachte Zahl heißt x.", [text(tg(P.l, { vars: [v], mistakes: P.mis, width: 8 }), ` = ${P.r}`)], `Welche Rechnung macht ${name} zuerst, bevor ${P.r} herauskommt? Schreibe sie mit x auf.`, `${formatEq(P.l)} = ${P.r}`),
        { ...step("Löse die Gleichung.", [eqChain(`${formatEq(P.l)} = ${P.r}`, level, [text("x = ", num(x, { width: 3 }))])], `Mache in ${formatEq(P.l)} = ${P.r} zuerst die letzte Rechnung rückgängig.`, kind === 2 ? `${P.r} − ${n} = ${sol}, ${sol} · ${k} = ${x}` : `${P.r} ${kind === 1 ? "−" : "+"} ${n} = ${k * sol}, ${k * sol} : ${k} = ${sol}`), hintRetry: solveRetry },
        probeValueStep(`$${probeExpr}$`, v, Q(x), Q(P.r)),
      ],
    };
  }
  // Stufe 3: Klammer nötig, manchmal Alter
  if (coin(rng, 0.25)) {
    const [kid, other] = pick(rng, [["Ben", "Lina"], ["Mats", "Greta"], ["Levi", "Nele"], ["Noah", "Emma"]]);
    if (coin(rng)) {
      const x = randInt(rng, 6, 14), d = randInt(rng, 2, 6);
      return {
        context: "alter: geschwister",
        intro: [text(`${other} ist ${d} Jahre älter als ihr Bruder ${kid}. Zusammen sind die beiden ${2 * x + d} Jahre alt.`)],
        steps: [
          { ...step(`Stelle eine Gleichung auf. x ist das Alter von ${kid}.`, [text(tg(`x+x+${d}`, { vars: ["x"], width: 8, mistakes: [{ term: `x+${d}`, message: `Das ist nur das Alter von ${other}. Addiere das Alter von ${kid}.`, rule: "Beide Altersangaben zusammen ergeben die Gesamtsumme.", next: "Schreibe das Alter von beiden auf und addiere sie." }] }), ` = ${2 * x + d}`)], `Wenn ${kid} 10 Jahre alt ist, wie alt ist ${other} dann? Schreibe beide Altersangaben mit x.`, `x + (x + ${d}) = ${2 * x + d}`), hintRetry: `Bei ${kid} = 10 ist ${other} 10 + ${d} = ${10 + d} Jahre alt. Schreibe beide Altersangaben mit x.` },
          { ...step(`Wie alt ist ${kid}?`, [text(`${kid} ist `, num(x, { width: 2 }), " Jahre alt.")], `Fasse zusammen: 2x + ${d} = ${2 * x + d}. Setze dein Ergebnis am Ende zur Kontrolle ein.`, `2x = ${2 * x}, x = ${x}`), hintRetry: `Fasse zuerst zusammen: x + (x + ${d}) = 2x + ${d}. Ziehe dann ${d} ab.` },
          probeValueStep(`$${x} + ${x} + ${d}$`, "x", Q(x), Q(2 * x + d)),
        ],
      };
    }
    const x = randInt(rng, 10, 14), k = randInt(rng, 3, 4);
    return {
        context: "alter: eltern",
        intro: [text(`Eine Mutter ist ${k}-mal so alt wie ihre Tochter ${other}. Zusammen sind sie ${(k + 1) * x} Jahre alt.`)],
        steps: [
          { ...step(`Stelle eine Gleichung auf. x ist das Alter von ${other}.`, [text(tg(`x+${k}x`, { vars: ["x"], width: 8, mistakes: [{ term: `${k}x`, message: `Das ist nur das Alter der Mutter. Addiere das Alter von ${other}.`, rule: "Beide Altersangaben zusammen ergeben die Gesamtsumme.", next: "Schreibe das Alter von Mutter und Tochter mit x und addiere beide." }] }), ` = ${(k + 1) * x}`)], `Wenn die Tochter 10 Jahre alt ist, wie alt ist die Mutter dann? Schreibe beide Altersangaben mit x.`, `x + ${k}x = ${(k + 1) * x}`), hintRetry: `Bei ${other} = 10 ist die Mutter ${k} · 10 = ${k * 10} Jahre alt. Schreibe beide Altersangaben mit x.` },
          { ...step(`Wie alt ist ${other}?`, [text(`${other} ist `, num(x, { width: 2 }), " Jahre alt.")], `Teile ${(k + 1) * x} durch ${k + 1}. Was ergibt sich für x?`, `x = ${(k + 1) * x} : ${k + 1} = ${x}`), hintRetry: `Fasse zuerst zusammen: x + ${k}x = ${k + 1}x. Teile dann ${(k + 1) * x} durch ${k + 1}.` },
          probeValueStep(`$${x} + ${k} · ${x}$`, "x", Q(x), Q((k + 1) * x)),
        ],
    };
  }
  const sol = randInt(rng, 2, 20);
  const k = randInt(rng, 2, 9), n = randInt(rng, 2, 15);
  const kind = randInt(rng, 0, 2);
  const P = [
    { say: `Ich addiere ${n} zu meiner Zahl und multipliziere das Ergebnis mit ${k}. Ich erhalte ${(sol + n) * k}.`, l: `(x+${n})·${k}`, r: (sol + n) * k, x: sol, mis: [{ term: `x+${n}·${k}`, message: "Erst wird addiert, dann das Ergebnis multipliziert – setze eine Klammer." }, { term: `${k}x+${n}`, message: "Erst wird addiert, dann das Ergebnis multipliziert – setze eine Klammer." }], how: `${(sol + n) * k} : ${k} = ${sol + n}, ${sol + n} − ${n} = ${sol}` },
    { say: `Ich subtrahiere ${n} von meiner Zahl und teile das Ergebnis durch ${k}. Ich erhalte ${sol}.`, l: `(x-${n}):${k}`, r: sol, x: sol * k + n, mis: [{ term: `x-${n}:${k}`, message: "Erst wird subtrahiert, dann das Ergebnis geteilt – setze eine Klammer." }], how: `${sol} · ${k} = ${sol * k}, ${sol * k} + ${n} = ${sol * k + n}` },
    { say: `Das ${FACH[k]} der um ${n} vergrößerten Zahl ist ${k * (sol + n)}.`, l: `${k}(x+${n})`, r: k * (sol + n), x: sol, mis: [{ term: `${k}x+${n}`, message: `Vervielfacht wird die vergrößerte Zahl – setze eine Klammer.` }], how: `${k * (sol + n)} : ${k} = ${sol + n}, ${sol + n} − ${n} = ${sol}` },
  ][kind];
  const probeExpr = kind === 0 ? `(${P.x} + ${n}) · ${k}` : kind === 1 ? `(${P.x} − ${n}) : ${k}` : `${k} · (${P.x} + ${n})`;
  const solveRetry = kind === 1
    ? `Multipliziere zuerst ${P.r} mit ${k}: ${P.r} · ${k} = ${P.r * k}. Danach steht x − ${n} allein.`
    : `Teile zuerst ${P.r} durch ${k}: ${P.r} : ${k} = ${P.r / k}. Danach steht x + ${n} allein.`;
  return {
    context: "raetsel3: " + ["klammer-plus-mal", "klammer-minus-geteilt", "faches-summe"][kind],
    intro: [text(`${name}: „${kind === 2 ? "Ich denke mir eine Zahl. " : ""}${P.say}“`)],
    steps: [
      step("Stelle die Gleichung auf. Die gedachte Zahl heißt x.", [text(tg(P.l, { vars: [v], mistakes: P.mis, width: 9 }), ` = ${P.r}`)], `Die rechte Seite ist ${P.r}. Welche Rechnung kommt zuerst, und wo brauchst du eine Klammer?`, `${formatEq(P.l)} = ${P.r}`),
      { ...step("Löse die Gleichung.", [eqChain(`${formatEq(P.l)} = ${P.r}`, level, [text("x = ", num(P.x, { width: 3 }))])], `Mache in ${formatEq(P.l)} = ${P.r} zuerst die letzte Rechnung rückgängig.`, P.how), hintRetry: solveRetry },
      probeValueStep(`$${probeExpr}$`, v, Q(P.x), Q(P.r)),
    ],
  };
}

/** Tipp-Schreibweise → Anzeige („3x-2“ → „3x − 2“) */
function formatEq(t: string): string {
  return t.replace(/\./g, ",").replace(/-/g, " − ").replace(/\+/g, " + ").replace(/:/g, " : ").replace(/·/g, " · ").replace(/\(\s/g, "(");
}

// gleichung-rueckwaerts-fehler --------------------------------------------------------------

function gleichungRueckwaertsFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    return retry(() => {
      const a = randInt(rng, 2, 9), b = randInt(rng, 2, 20), x = randInt(rng, 2, 12);
      const c = a * x + b;
      const r0 = rng();
      const errStep = r0 < 0.25 ? 0 : r0 < 0.625 ? 1 : 2;
      let lines: string[], res: number, why: string;
      if (errStep === 1) {
        if ((c + b) % a !== 0) return null;
        lines = [`Schritt 1: ${c} + ${b} = ${c + b}`, `Schritt 2: ${c + b} : ${a} = ${(c + b) / a}`];
        res = (c + b) / a; why = `Die Umkehrung von + ${b} ist − ${b}.`;
      } else if (errStep === 2) {
        lines = [`Schritt 1: ${c} − ${b} = ${c - b}`, `Schritt 2: ${c - b} · ${a} = ${(c - b) * a}`];
        res = (c - b) * a; why = `Die Umkehrung von · ${a} ist : ${a}.`;
      } else {
        lines = [`Schritt 1: ${c} − ${b} = ${c - b}`, `Schritt 2: ${c - b} : ${a} = ${x}`];
        res = x; why = "Beide Umkehrrechnungen stimmen.";
      }
      const opts = ["Schritt 1 ist falsch.", "Schritt 2 ist falsch.", "Beide Schritte sind richtig."];
      return {
        intro: [text(`${name} löst ${a}x + ${b} = ${c} durch Rückwärtsrechnen:`), ...lines.map((l) => text(l))],
        steps: [
          { ...step("Prüfe die Rechnung.", [hintChoice({ t: "choice", options: opts, answer: [errStep === 0 ? 2 : errStep - 1] } as Content, (option) => option.startsWith("Schritt 1") ? `Prüfe Schritt 1: Ist es die Umkehrung der Rechnung + ${b}, und stimmt das Ergebnis?` : option.startsWith("Schritt 2") ? `Prüfe Schritt 2: Ist es die Umkehrung der Rechnung · ${a}, und stimmt das Ergebnis?` : "Prüfe jeden Schritt einzeln: Ist es die Umkehrung der Rechnung in der Gleichung, und stimmt das Ergebnis?")], `Vergleiche Schritt 1 mit ${a}x + ${b} = ${c}: Ist ${b} richtig umgekehrt?`, why), hintRetry: `Die Umkehrung von + ${b} ist − ${b}: ${c} − ${b} = ${c - b}. Prüfe damit Schritt 1.` },
          { ...step("Gib die richtige Lösung an.", [text("x = ", num(x, { width: 3, ...(res !== x ? { mistakes: [{ value: res, message: `Das ist ${gen(name)} falsches Ergebnis.`, why }] } : {}) }))], `Rechne ${c} − ${b} und teile dann durch ${a}.`, `${c} − ${b} = ${c - b}, ${c - b} : ${a} = ${x}`), hintRetry: `${c} − ${b} = ${c - b}. Teile dann durch ${a}.` },
        ],
      };
    });
  }
  if (level === 2) {
    return retry(() => {
      const a = randInt(rng, 2, 6), m = randInt(rng, 1, 5), x = randInt(rng, 2, 12);
      const plus = coin(rng);
      const b = a * m;
      const c = plus ? a * x + b : a * x - b;
      if (c < a) return null;
      const eq = `${a}x ${plus ? "+" : "−"} ${b} = ${c}`;
      const r0 = rng();
      const kind = r0 < 0.25 ? 3 : r0 < 0.65 ? 0 : 2; // 0 Reihenfolge, 2 Schritt 2 falsch, 3 alles richtig
      const back1 = plus ? c - b : c + b;
      let lines: string[], res: number, why: string;
      if (kind === 0) {
        const q = c / a;
        res = plus ? q - b : q + b;
        lines = [`Schritt 1: ${c} : ${a} = ${q}`, `Schritt 2: ${q} ${plus ? "−" : "+"} ${b} = ${qs(Q(res))}`];
        why = `Rückwärts wird die letzte Rechnung zuerst umgekehrt: erst ${plus ? "− " : "+ "}${b}, dann : ${a}.`;
      } else if (kind === 2) {
        res = back1 * a;
        lines = [`Schritt 1: ${c} ${plus ? "−" : "+"} ${b} = ${back1}`, `Schritt 2: ${back1} · ${a} = ${res}`];
        why = `Die Umkehrung von · ${a} ist : ${a}.`;
      } else {
        res = x;
        lines = [`Schritt 1: ${c} ${plus ? "−" : "+"} ${b} = ${back1}`, `Schritt 2: ${back1} : ${a} = ${x}`];
        why = "Reihenfolge und Umkehrrechnungen stimmen.";
      }
      if (kind !== 3 && res === x) return null;
      const opts = ["Die Reihenfolge ist falsch.", "Schritt 1 ist falsch.", "Schritt 2 ist falsch.", "Alles ist richtig."];
      return {
        intro: [text(`${name} löst ${eq} durch Rückwärtsrechnen:`), ...lines.map((l) => text(l))],
        steps: [
          { ...step(`Prüfe ${gen(name)} Rechnung.`, [hintChoice({ t: "choice", options: opts, answer: [kind] } as Content, (option) => option.startsWith("Die Reihenfolge") ? `Rückwärts wird die letzte Rechnung zuerst umgekehrt: Was wurde in ${eq} zuletzt gerechnet?` : option.startsWith("Schritt 1") ? "Prüfe Schritt 1: Ist es die Umkehrung der richtigen Rechnung, und stimmt das Ergebnis?" : option.startsWith("Schritt 2") ? "Prüfe Schritt 2: Ist es die Umkehrung der richtigen Rechnung, und stimmt das Ergebnis?" : "Prüfe Reihenfolge und Rechnungen einzeln: Welche Rechnung wird in der Gleichung zuletzt gemacht, und stimmt jeder Schritt?")], `In ${eq} wird zuerst mal ${a} gerechnet, dann ${plus ? "plus" : "minus"} ${b}. Was muss rückwärts zuerst passieren?`, why), hintRetry: `Rückwärts kommt zuerst ${plus ? "−" : "+"} ${b}: ${c} ${plus ? "−" : "+"} ${b} = ${back1}. Danach teilst du durch ${a}.` },
          { ...step(kind === 3 ? "Gib die Lösung an." : "Gib die richtige Lösung an.", [text("x = ", num(x, { width: 3, ...(res !== x ? { mistakes: [{ value: res, message: `Das ist ${gen(name)} falsches Ergebnis.`, why }] } : {}) }))], `Rechne zuerst ${c} ${plus ? "−" : "+"} ${b}.`, `${c} ${plus ? "−" : "+"} ${b} = ${a * x}, ${a * x} : ${a} = ${x}`), hintRetry: `${c} ${plus ? "−" : "+"} ${b} = ${back1}. Teile dann durch ${a}.` },
        ],
      };
    });
  }
  return retry(() => {
    const k = randInt(rng, 2, 9), n = randInt(rng, 2, 12), x = randInt(rng, 1, 12);
    const bracket = coin(rng, 0.6);
    const ok = rng() < 0.3;
    let eq: string, lhs: (t: number) => number, c: number, wrong: number, how: string;
    if (bracket) {
      c = (x + n) * k; lhs = (t) => (t + n) * k; eq = `(x + ${n}) · ${k} = ${c}`;
      if ((c - n) % k !== 0) return null;
      wrong = (c - n) / k; how = `${c} : ${k} = ${x + n}, ${x + n} − ${n} = ${x}`;
    } else {
      c = k * x - n; lhs = (t) => k * t - n; eq = `${k}x − ${n} = ${c}`;
      if (c <= 0 || (c - n) % k !== 0) return null;
      wrong = (c - n) / k; how = `${c} + ${n} = ${c + n}, ${c + n} : ${k} = ${x}`;
    }
    if (wrong === x || wrong <= 0) return null;
    const shown = ok ? x : wrong;
    return {
      intro: [text(`${name} löst ${eq} und erhält x = ${shown}.`)],
      steps: [
        { ...step(`Mache die Probe mit x = ${shown}.`, [text(`${bracket ? `(${shown} + ${n}) · ${k}` : `${k} · ${shown} − ${n}`} = `, num(lhs(shown), { width: 4 })), text(`x = ${shown} ist `, selH(LSG, ok ? 0 : 1, () => `Vergleiche deinen Wert der linken Seite mit ${c}: Sind beide gleich?`), ".")], `Setze ${shown} in die linke Seite ein und vergleiche mit ${c}.`, fixMinus(`${lhs(shown)} ${ok ? "=" : "≠"} ${c}, also ist ${shown} ${ok ? "eine" : "keine"} Lösung.`)), hintRetry: fixMinus(bracket ? `Rechne zuerst ${shown} + ${n} = ${shown + n}. Danach mal ${k}.` : `Rechne zuerst ${k} · ${shown} = ${k * shown}. Danach ${n} abziehen.`) },
        { ...step(ok ? "Gib die Lösung an." : "Gib die richtige Lösung an.", [text("x = ", num(x, { width: 3, ...(ok ? {} : { mistakes: [{ value: wrong, message: "Das hat die Probe gerade widerlegt.", why: bracket ? `Zum Schluss wird die Klammer mit ${k} multipliziert; rückwärts muss zuerst durch ${k} geteilt werden.` : `Zum Schluss wird ${n} subtrahiert; rückwärts muss zuerst ${n} addiert werden.`, rule: "Rückwärtsrechnen kehrt die Rechenschritte in umgekehrter Reihenfolge um.", next: bracket ? `Teile zuerst den Endwert durch ${k} und ziehe dann ${n} ab.` : `Addiere zuerst ${n} und teile dann durch ${k}.` }] }) }))], bracket ? `Die Klammer wird zuletzt mit ${k} multipliziert. Was machst du rückwärts also zuerst?` : `Zuletzt wird ${n} subtrahiert. Was machst du rückwärts also zuerst?`, how), hintRetry: bracket ? `Teile zuerst ${c} durch ${k}: ${c} : ${k} = ${c / k}. Danach ${n} abziehen.` : `Addiere zuerst ${n}: ${c} + ${n} = ${c + n}. Teile dann durch ${k}.` },
      ],
    };
  });
}

// ===========================================================================
// 7.4 Äquivalenzumformungen

/** gegenteiliger Rechenbefehl (für Fehlerhinweise) */
const oppCmd = (c: Cmd): Cmd => ({ op: INV[c.op] as Cmd["op"], p: c.p });

/** Schritt mit ausführlichem Lösungsweg (Formeln in worked[].math) */
const withWorked = (s: Step, worked: WorkedLine[]): Step => ({ ...s, worked });

/** Fehlerhinweise einer Lücke auf eine Zeile des Lösungswegs zeigen lassen */
function atRow<G extends SelectGap | TermGap | NumberGap>(gap: G, row: number): G {
  if (gap.mistakes) (gap as { mistakes: { row?: number }[] }).mistakes = gap.mistakes.map((mistake) => ({ ...mistake, row }));
  return gap;
}

/** Termlücke für eine Seite nach der Umformung, mit Fehlerhinweisen (nur eine Seite umgeformt, Rechenzeichen verdreht) */
function sideAfter(prev: Poly, c: Cmd, v: string, other?: Poly, waage = false, row?: number): TermGap {
  const now = applyCmd(prev, c);
  const mis = [
    { term: pt(prev), message: waage ? "Nimm auf beiden Seiten gleich viel weg." : "Wende die Umformung auf beide Seiten an." },
    { term: pt(applyCmd(prev, oppCmd(c))), message: waage ? "Wegnehmen heißt subtrahieren." : `Achte auf das Rechenzeichen hinter dem Strich: ${cmdS(c)}.` },
    ...(other ? [{ term: pt(applyCmd(other, c)), message: "Das gehört auf die andere Seite. Die Seiten bleiben, wo sie sind: Schreibe links, was aus der linken Seite wird." }] : []),
  ];
  const gap = side(now, v, mis);
  return row === undefined ? gap : atRow(gap, row);
}

/** neue Zeile nach dem Befehl c: zwei Termlücken; steht danach nur noch die Variable auf einer Seite, dann „x = [Zahl]“ */
function nextRow(prev: Eq, c: Cmd, v: string, waage = false, row?: number): Inline[][] {
  const now = eqApply(prev, c);
  const alone = (p: Poly) => { const q = collect(p); return q.length === 1 && q[0].v === v && q[0].c.n === 1 && q[0].c.d === 1; };
  const numOnly = (p: Poly) => collect(p).every((t) => !t.v);
  if ((alone(now.l) && numOnly(now.r)) || (alone(now.r) && numOnly(now.l))) {
    const pv = alone(now.l) ? prev.r : prev.l;
    // steht x rechts, ist die Zeile trotzdem „x = ☐“: ohne den Hinweis „Die Seiten bleiben, wo sie sind“ (der wäre widersprüchlich)
    return chainRow([v], [sideAfter(pv, c, v, undefined, waage, row)]);
  }
  return chainRow([sideAfter(prev.l, c, v, prev.r, waage, row)], [sideAfter(prev.r, c, v, prev.l, waage, row)]);
}

/** Steht nach der Umformung „Zahl = x“ (x rechts)? Die Eingabezeile heißt dann trotzdem „x = ☐“ – der Lösungsweg sagt es ausdrücklich. */
const flippedSolved = (e: Eq, v: string) => { const r = collect(e.r), l = collect(e.l); return r.length === 1 && r[0].v === v && r[0].c.n === 1 && r[0].c.d === 1 && l.every((t) => !t.v); };
function withFlipNote(lines: WorkedLine[], e: Eq, v: string): WorkedLine[] {
  if (!flippedSolved(e, v)) return lines;
  const last = lines[lines.length - 1];
  return [...lines.slice(0, -1), { ...last, text: `${last.text} Steht $${v}$ rechts, tauschst du die Seiten: $${polyTex(e.l)} = ${v}$ heißt $${v} = ${polyTex(e.l)}$.` }];
}

interface ChainStepSpec { instr: string; hint: string; given?: boolean }

/**
 * Umformungskette in Schritten: Schritt i zeigt die bisherigen Zeilen (ausgefüllt), dann Zeile i mit Befehlsauswahl
 * (oder gegebenem Befehl) und die neue Zeile mit zwei Termlücken.
 */
function chainSteps(e0: Eq, cmds: Cmd[], specs: ChainStepSpec[], v: string, rng: Rng): Step[] {
  const eqs: Eq[] = [e0];
  for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
  const all = chainOf(e0, cmds).tex;
  return cmds.map((c, i) => {
    const rows: Inline[][][] = [];
    for (let j = 0; j < i; j++) rows.push(chainRow(pi(eqs[j].l), pi(eqs[j].r), [cmdS(cmds[j])]));
    rows.push(chainRow(pi(eqs[i].l), pi(eqs[i].r), specs[i].given ? [cmdS(c)] : [atRow(cmdChoice(c, eqs[i], v, rng), 0)]));
    rows.push(nextRow(eqs[i], c, v, false, 1));
    const nx = eqs[i + 1];
    const built = withWorked(step(specs[i].instr, [specs[i].given ? chain(rows) : { ...chain(rows), detour: detourOf(eqs[i], c, v) }], specs[i].hint, `${eqS(eqs[i])}  ${cmdS(c)}  →  ${eqS(nx)}${flippedSolved(nx, v) ? `, also ${v} = ${qs(cst(nx.l))}` : ""}`), withFlipNote(workedCmd(eqs[i], c, v), nx, v));
    return i === 0 ? { ...built, fullWay: { math: all, steps: cmds.length, title: "Umformungen" } } : built;
  });
}

// gleichung-waage ----------------------------------------------------------------------------

/** Gewichtsstücke 5 kg, 2 kg, 1 kg (möglichst wenige Teile) */
function pieces(n: number): number[] {
  const out: number[] = [];
  for (const w of [10, 5, 2, 1]) while (n >= w) { out.push(w); n -= w; }
  return out;
}

function balance(e: Eq, v = "x"): Content {
  const pan = (p: Poly) => ({ ...(coef(p, v).n ? { boxes: coef(p, v).n } : {}), ...(cst(p).n ? { weights: pieces(cst(p).n) } : {}) });
  return { t: "balance", left: pan(e.l), right: pan(e.r), boxLabel: v };
}

const panCount = (p: Poly, v: string) => coef(p, v).n + pieces(cst(p).n).length;

/** Lösungsweg „Gleichung zur Waage aufstellen“: je Waagschale ein Satz, dann die Gleichung */
function panWorked(e: Eq, v: string): WorkedLine[] {
  /** „ein Päckchen und Gewichtsstücke mit zusammen 3 kg: x + 3.“ – ohne Päckchen nur die kg */
  const say = (p: Poly) => {
    const boxes = coef(p, v).n, kg = cst(p).n;
    const parts = [boxes ? (boxes === 1 ? "ein Päckchen" : `${boxes} Päckchen`) : "", kg ? `Gewichtsstücke mit zusammen ${kg} kg` : ""].filter(Boolean);
    return parts.join(" und ") + (boxes ? `, also $${polyTex(p)}$.` : ".");
  };
  return [
    { title: "Linke Waagschale", text: `Links liegen ${say(e.l)}` },
    { title: "Rechte Waagschale", text: `Rechts liegen ${say(e.r)}` },
    { title: "Gleichung aufschreiben", text: "Die Waage ist im Gleichgewicht: Beide Seiten sind gleich schwer.", math: eqTex(e) },
  ];
}

/** Lösungsweg zur Waage: je Umformung der Waagen-Satz und die Kette */
const waageWorked = (e: Eq, cmds: Cmd[], v: string, say: (c: Cmd) => string): WorkedLine[] =>
  workedSolve(e, cmds, v).map((line, i) => (i < cmds.length ? { ...line, title: `Schritt ${i + 1}`, text: `${say(cmds[i])}. In der Gleichung: ${cmdSentence(cmds[i])}` } : line));
const WAAGE_INTRO = "Alle Päckchen $x$ sind gleich schwer. Auf den Gewichtsstücken steht ihr Gewicht in kg.";

function gleichungWaage(level: Level, rng: Rng): Draft {
  const v = "x";
  if (level === 1) {
    const { e, a, x } = retry(() => {
      const x = randInt(rng, 1, 9), a = randInt(rng, 1, 8), p = pick(rng, [1, 1, 2, 3]);
      const e: Eq = coin(rng, 0.7) ? { l: [mo(p, v), mo(a)], r: [mo(p * x + a)] } : { l: [mo(p * x + a)], r: [mo(p, v), mo(a)] };
      return panCount(e.l, v) <= 4 && panCount(e.r, v) <= 4 ? { e, a, x } : null;
    });
    const c = cmdN("−", a);
    const e1 = eqApply(e, c);
    const otherPan = cst(e.l).n === a ? cst(e.r) : cst(e.l);
    const [pick1, apply1] = workedCmd(e, c, v);
    return {
      intro: [text(WAAGE_INTRO), balance(e)],
      steps: [
        withWorked({ ...step("Stelle die Gleichung zur Waage auf.", [m`${side(e.l, v)} = ${side(e.r, v)}`], `Zähle auf beiden Seiten die Päckchen und die Gewichte. Links sind es ${panCount(e.l, v)}, rechts ${panCount(e.r, v)} Teile.`, eqS(e)), hintRetry: coef(e.l, v).n ? `Links liegen ${coef(e.l, v).n} Päckchen und ${cst(e.l).n} kg. Schreibe daraus zuerst die linke Seite.` : "Links liegen nur Gewichte. Schreibe links zuerst nur die Kilogrammzahl." }, panWorked(e, v)),
        withWorked({ ...step(`Nimm auf beiden Seiten ${a} kg weg. Welche Gleichung entsteht?`, [m`${sideAfter(e.l, c, v, e.r, true, 1)} = ${sideAfter(e.r, c, v, e.l, true, 1)}`], `Nimm links und rechts je ${a} kg weg. Was bleibt auf jeder Seite übrig?`, `${eqS(e)}  ${cmdS(c)}  →  ${eqS(e1)}`), hintRetry: `Auf einer Seite bleiben nach dem Wegnehmen nur die Päckchen. Auf der anderen Seite ziehst du ${a} von ${qs(otherPan)} ab.` },
          [{ ...pick1, title: "Gewichte wegnehmen", text: `Auf beiden Seiten ${a} kg wegnehmen heißt: ${cmdSentence(c)}` }, apply1]),
        probeStep(e, v, Q(x)),
      ],
    };
  }
  const { e, cmds } = retry(() => {
    const x = randInt(rng, 1, 8), p = randInt(rng, 2, 4), q = randInt(rng, 1, p - 1), a = randInt(rng, 0, 12);
    const b = (p - q) * x + a;
    if (a === b) return null;
    const e: Eq = coin(rng, 0.75) ? { l: [mo(p, v), mo(a)], r: [mo(q, v), mo(b)] } : { l: [mo(q, v), mo(b)], r: [mo(p, v), mo(a)] };
    if (panCount(e.l, v) > 4 || panCount(e.r, v) > 4) return null;
    const big = coef(e.l, v).n > coef(e.r, v).n ? "l" : "r";
    const aa = big === "l" ? cst(e.l).n : cst(e.r).n;
    const cmds: Cmd[] = [cmdT("−", [mo(q, v)])];
    if (aa) cmds.push(cmdN("−", aa));
    if (p - q > 1) cmds.push(cmdN(":", p - q));
    if (cmds.length < 2) return null;
    if (level === 3 && coin(rng, 0.4) && aa) [cmds[0], cmds[1]] = [cmds[1], cmds[0]];
    return { e, cmds };
  });
  const eqs: Eq[] = [e];
  for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
  const last = eqs[eqs.length - 1];
  const sol = val(cst(collect(last.l).some((t) => t.v) ? last.r : last.l));
  const intro: Content[] = [text(WAAGE_INTRO), balance(e)];
  const say = (c: Cmd) => (c.op === ":" ? `Teile beide Seiten durch ${val(cst(c.p))}` : collect(c.p)[0].v ? `Nimm auf beiden Seiten ${ps(c.p) === v ? "ein Päckchen" : `${val(coef(c.p, v))} Päckchen`} weg` : `Nimm auf beiden Seiten ${val(cst(c.p))} kg weg`);
  if (level === 2) {
    return {
      intro,
      steps: [
        withWorked({ ...step("Stelle die Gleichung zur Waage auf.", [m`${side(e.l, v)} = ${side(e.r, v)}`], `Zähle auf beiden Seiten die Päckchen und die Gewichte. Links sind es ${panCount(e.l, v)}, rechts ${panCount(e.r, v)} Teile.`, eqS(e)), hintRetry: `Links liegen ${coef(e.l, v).n} Päckchen und ${cst(e.l).n} kg. Schreibe daraus zuerst die linke Seite.` }, panWorked(e, v)),
        withWorked({ ...step("Führe die Umformungen aus.", [chain([
          chainRow(pi(e.l), pi(e.r), [cmdS(cmds[0])]),
          ...cmds.slice(1).map((c, j) => { const row = nextRow(eqs[j], cmds[j], v, true, j); row[3] = [cmdS(c)]; return row; }),
          nextRow(eqs[cmds.length - 1], cmds[cmds.length - 1], v, true, cmds.length - 1),
        ])],
          `Nimm zuerst auf beiden Seiten ${ps(cmds[0].p) === v ? "ein Päckchen" : `${val(coef(cmds[0].p, v))} Päckchen`} weg. Was bleibt übrig?`,
          cmds.map((c, i) => `${say(c)}: ${eqS(eqs[i + 1])}`).join("; ")), hintRetry: `Beginne mit ${cmdS(cmds[0])} auf beiden Seiten. Schreibe die neue linke Seite hin.` }, waageWorked(e, cmds, v, say)),
        probeStep(e, v, Q(sol)),
      ],
    };
  }
  // Stufe 3: Bilderserie, zu jedem Schritt die Umformung wählen
  const content: Content[] = [];
  cmds.forEach((c, i) => {
    content.push(balance(eqs[i]));
    content.push(text("Umformung: ", atRow(cmdChoice(c, eqs[i], v, rng), i)));
  });
  content.push(balance(last));
  content.push(text("Also ist x = ", num(sol, { width: 2 }), "."));
  return {
    intro: [text(WAAGE_INTRO + " Die Bilder zeigen, wie die Waage Schritt für Schritt vereinfacht wird.")],
    steps: [
      withWorked(step("Gib zu jedem Schritt die Umformung an.", content, "Vergleiche Bild 1 und Bild 2: Welche Gewichte fehlen auf beiden Seiten?", cmds.map((c, i) => `${eqS(eqs[i])} ${cmdS(c)} → ${eqS(eqs[i + 1])}`).join("; ")), waageWorked(e, cmds, v, say)),
      probeStep(e, v, Q(sol)),
    ],
  };
}

// gleichung-umformung-ausfuehren -------------------------------------------------------------

function gleichungUmformungAusfuehren(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const make = (): { e: Eq; c: Cmd } => {
    if (level === 1) {
      const a = randInt(rng, 1, 6), b = randInt(rng, 2, 20), r = randInt(rng, 3, 40);
      const k = randInt(rng, 0, 3);
      if (k === 0) return { e: { l: [mo(a, v), mo(b)], r: [mo(r)] }, c: cmdN("−", b) };
      if (k === 1) return { e: { l: [mo(a, v), mo(-b)], r: [mo(r)] }, c: cmdN("+", b) };
      if (k === 2) return { e: { l: [mo(r)], r: [mo(1, v), mo(b)] }, c: cmdN("−", b) };
      return { e: { l: [mo(b), mo(a, v)], r: [mo(r)] }, c: cmdN("−", b) };
    }
    if (level === 2) {
      const k = -randInt(rng, 2, 9), x = nz(rng, -9, 9), b = randInt(rng, 0, 6);
      if (coin(rng, 0.5) || b === 0) return { e: { l: [mo(k, v)], r: [mo(k * x)] }, c: cmdN(":", k) };
      return { e: { l: [mo(k, v), mo(k * b)], r: [mo(k * x)] }, c: cmdN(":", k) };
    }
    const a = nz(rng, -6, 8), c = nz(rng, -6, 8), b = nz(rng, -12, 12), d = nz(rng, -12, 12);
    const which = coin(rng);
    const e: Eq = { l: [mo(a, v), mo(b)], r: coin(rng) ? [mo(c, v), mo(d)] : [mo(d), mo(c, v)] };
    return { e, c: which ? cmdT(c > 0 ? "−" : "+", [mo(Math.abs(c), v)]) : cmdT(a > 0 ? "−" : "+", [mo(Math.abs(a), v)]) };
  };
  const items = retry(() => { const two = [make(), make()]; return eqS(two[0].e) !== eqS(two[1].e) && (level !== 3 || two.every((t) => coef(t.e.l, v).n !== coef(t.e.r, v).n)) ? two : null; });
  return {
    steps: [withWorked(step(
      "Führe die Umformung auf beiden Seiten aus. Fasse zusammen.",
      items.map(({ e, c }, k) => chain([chainRow(pi(e.l), pi(e.r), [cmdS(c)]), nextRow(e, c, v, false, k)])),
      level === 2 ? `Teile bei ${eqS(items[0].e)} beide Seiten durch ${qs(cst(items[0].c.p))}. Minus durch Minus ergibt Plus.` : level === 3 ? `Der Befehl steht hinter dem Strich. Führe ihn auf beiden Seiten aus und fasse jede Seite zusammen.` : `Rechne auf beiden Seiten ${cmdS(items[0].c).slice(2)} und fasse jede Seite zusammen.`,
      items.map(({ e, c }) => { const nx = eqApply(e, c); return `${eqS(e)} ${cmdS(c)} → ${eqS(nx)}${flippedSolved(nx, v) ? `, also ${v} = ${qs(cst(nx.l))}` : ""}`; }).join("; "),
    ), items.map(({ e, c }, k) => { const line = workedCmdLine(e, c, v, `Gleichung ${k + 1}`); return withFlipNote([line], eqApply(e, c), v)[0]; }))],
  };
}

// gleichung-umformung-waehlen ---------------------------------------------------------------

function gleichungUmformungWaehlen(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const make = (): { e: Eq; c: Cmd } => {
    if (level === 1) {
      const a = randInt(rng, 1, 7), b = randInt(rng, 2, 25), r = randInt(rng, 1, 40);
      const k = randInt(rng, 0, 3);
      if (k === 0) return { e: { l: [mo(a, v), mo(b)], r: [mo(r + b)] }, c: cmdN("−", b) };
      if (k === 1) return { e: { l: [mo(a, v), mo(-b)], r: [mo(r)] }, c: cmdN("+", b) };
      if (k === 2) return { e: { l: [mo(r)], r: [mo(1, v), mo(-b)] }, c: cmdN("+", b) };
      return { e: { l: [mo(b), mo(a, v)], r: [mo(r + b)] }, c: cmdN("−", b) };
    }
    if (level === 2) {
      const k = randInt(rng, 2, 9) * (coin(rng, 0.4) ? -1 : 1), x = nz(rng, -9, 12);
      if (coin(rng)) return { e: { l: [mo(k, v)], r: [mo(k * x)] }, c: cmdN(":", k) };
      const m = randInt(rng, 2, 6);
      return { e: { l: [mo(Q(1, m), v)], r: [mo(x)] }, c: cmdN("·", m) };
    }
    const a = nz(rng, -6, 9), c = nz(rng, -6, 9), b = nz(rng, -12, 12), d = nz(rng, -12, 12);
    if (a === c) return make();
    const e: Eq = { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
    return { e, c: cmdT(c > 0 ? "−" : "+", [mo(Math.abs(c), v)]) };
  };
  const items = retry(() => { const two = [make(), make()]; return eqS(two[0].e) !== eqS(two[1].e) ? two : null; });
  return {
    steps: [withWorked(step(
      "Welche Umformung wurde gemacht? Gib den einfachsten Rechenbefehl an: Wähle das Rechenzeichen und trage die Zahl oder den Term ein.",
      items.map(({ e, c }, k) => { const e1 = eqApply(e, c); return chain([chainRow(pi(e.l), pi(e.r), cmdFields(c, e, v).map((part) => (typeof part === "string" ? part : atRow(part as SelectGap | TermGap | NumberGap, k)))), chainRow(pi(e1.l), pi(e1.r))]); }),
      level === 3 ? `In ${ps(items[0].e.l)} = …: Welches ${v}-Glied fehlt auf der anderen Seite, und mit welcher Rechnung?` : level === 2 ? `In ${eqS(items[0].e)}: Welcher Faktor steht vor ${v}, und mit welcher Rechnung verschwindet er?` : `In ${eqS(items[0].e)}: Welche Zahl ist auf einer Seite verschwunden, und mit welcher Rechnung?`,
      items.map(({ e, c }) => `${eqS(e)} ${cmdS(c)} → ${eqS(eqApply(e, c))}`).join("; "),
    ), items.map(({ e, c }, k) => workedCmdLine(e, c, v, `Gleichung ${k + 1}`)))],
  };
}

// gleichung-loesen-einseitig ------------------------------------------------------------------

function gleichungLoesenEinseitig(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "x", "a", "y"]);
  const { e, cmds } = retry(() => {
    let a: Q, b: Q, x: Q;
    if (level === 1) { a = Q(randInt(rng, 2, 9)); b = Q(randInt(rng, 1, 20) * (coin(rng, 0.3) ? -1 : 1)); x = Q(randInt(rng, 1, 12)); }
    else if (level === 2) { a = Q(nz(rng, -9, 9)); b = Q(nz(rng, -20, 20)); x = Q(nz(rng, -10, 10)); if (a.n > 0 && b.n > 0 && x.n > 0) return null; if (Math.abs(a.n) === 1) return null; }
    else { a = qn(pick(rng, [1.5, 2.5, 1.2, 0.4, -1.5, -2.5, 4, 3, -2])); b = qn(nz(rng, -40, 40) / 10); x = qn(nz(rng, -30, 30) / 2); if (isInt(a) && isInt(b)) return null; }
    const c = add(mul(a, x), b);
    if (!isInt(mul(c, Q(100)))) return null;
    const l: Poly = coin(rng, 0.3) ? [mo(b), mo(a, v)] : [mo(a, v), mo(b)];
    const e: Eq = { l, r: [mo(c)] };
    const cmds: Cmd[] = [cmdN(b.n > 0 ? "−" : "+", Q(Math.abs(b.n), b.d)), cmdN(":", a)];
    return { e, cmds };
  });
  const specs: ChainStepSpec[] = [
    { instr: `Bringe die Zahl ohne ${v} auf die rechte Seite. Wähle den Rechenbefehl und schreibe die neue Zeile.`, hint: `In ${eqS(e)}: Welche Rechnung lässt ${ps(cmds[0].p)} links verschwinden?` },
    { instr: `Löse nach ${v} auf.`, hint: `In ${eqS(e)}: Durch welche Zahl musst du teilen, damit nur ${v} übrig bleibt?` },
  ];
  const steps = chainSteps(e, cmds, specs, v, rng);
  const mid = eqApply(e, cmds[0]);
  const firstWord = cmds[0].op === "+" ? "plus" : "minus";
  const divisor = qs(cst(cmds[1].p)).startsWith("−") ? `(${qs(cst(cmds[1].p))})` : qs(cst(cmds[1].p));
  steps[0] = { ...steps[0], hintRetry: `Rechne zuerst rechts: ${qs(cst(e.r))} ${firstWord} ${qs(cst(cmds[0].p))}. Die Zahl vor ${v} bleibt dabei stehen.` };
  steps[1] = { ...steps[1], hintRetry: `Teile zuerst ${qs(cst(mid.r))} : ${divisor}. Danach steht ${v} allein.` };
  const x = cst(eqApply(eqApply(e, cmds[0]), cmds[1]).r);
  if (level < 3) steps.push(probeStep(e, v, x));
  if (level === 3) {
    // Probe mit einer Behauptung (manchmal falsch): Der Wert der linken Seite ist nicht einfach die abzulesende rechte Seite
    const name = pick(rng, NAMES);
    const good = coin(rng, 0.5);
    const cand = good ? x : neg(x);
    const subst = e.l.map((t, k) => { const sign = k === 0 ? (t.c.n < 0 ? "−" : "") : t.c.n < 0 ? " − " : " + "; const a = Q(Math.abs(t.c.n), t.c.d); return sign + (t.v ? `${qs(a)} · ${par(cand)}` : qs(a)); }).join("");
    const leftVal = pEval(e.l, { [v]: cand });
    steps.push(step(
      `${name} behauptet: ${v} = ${qs(cand)}. Prüfe die Behauptung durch Einsetzen in die linke Seite.`,
      [text(`${subst} = `, num(val(leftVal), { decimal: true, signed: true, width: 5 })), text(`${v} = ${qs(cand)} ist `, selH(LSG, good ? 0 : 1, () => `Vergleiche den Wert der linken Seite mit der rechten Seite der Gleichung ${ps(e.r)}: Sind beide gleich?`), ".")],
      `Setze ${qs(cand)} in die linke Seite ein. Vergleiche den Wert mit ${ps(e.r)}.`,
      `${subst} = ${qs(leftVal)}; rechte Seite ${ps(e.r)}: ${good ? "gleich, also eine Lösung" : `${qs(leftVal)} ≠ ${ps(e.r)}, also keine Lösung – richtig ist ${v} = ${qs(x)}`}.`,
    ));
  }
  return { steps };

}

// gleichung-loesen-beidseitig -----------------------------------------------------------------

function gleichungLoesenBeidseitig(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  if (level === 1) {
    const { e, cmds, x } = retry(() => {
      const a = randInt(rng, 1, 7), k = randInt(rng, 2, 4), x = randInt(rng, 1, 12), c = a + k;
      const b = (c - a) * x;
      if (c > 12 || b > 80) return null;
      return { e: { l: [mo(a, v), mo(b)], r: [mo(c, v)] } as Eq, cmds: [cmdT("−", [mo(a, v)]), cmdN(":", c - a)] as Cmd[], x };
    });
    const specs: ChainStepSpec[] = [
      { instr: `Bringe alle ${v}-Glieder auf die rechte Seite.`, hint: `In ${eqS(e)}: Welche Umformung lässt das ${v}-Glied links verschwinden?` },
      { instr: `Löse nach ${v} auf.`, hint: `In ${eqS(e)}: Durch welche Zahl musst du teilen, um ${v} allein zu haben?` },
    ];
    const steps = chainSteps(e, cmds, specs, v, rng);
    const a1 = coef(e.l, v), c1 = coef(e.r, v), b1 = cst(e.l);
    steps[0] = { ...steps[0], hintRetry: `Links steht ${ps([mo(a1, v)])}, rechts ${ps([mo(c1, v)])}. Ziehe links ${ps([mo(a1, v)])} ab, auf der rechten Seite genauso.` };
    steps[1] = { ...steps[1], hintRetry: `Teile zuerst ${qs(b1)} : ${qs(cst(cmds[1].p))}. Danach steht ${v} allein.` };
    steps.push(probeStep(e, v, Q(x)));
    return { steps };
  }
  const { e, cmds, x } = retry(() => {
    let a: Q, c: Q, b: Q, x: Q;
    if (level === 2) { a = Q(randInt(rng, 2, 9)); c = Q(randInt(rng, 1, 8)); if (a.n - c.n <= 1) return null; x = Q(randInt(rng, 1, 10)); b = Q(nz(rng, -15, 15)); }
    else { a = qn(pick(rng, [0.5, 1.5, 2.5, 3.5, -0.5, 1.2, 0.8])); c = qn(pick(rng, [2.5, 1.5, 3.5, -1.5, 2, 4.5, 0.2])); if (a.n * c.d === c.n * a.d) return null; x = coin(rng, 0.7) ? Q(nz(rng, -12, 12)) : qn(nz(rng, -9, 9) + 0.5); b = qn(nz(rng, -20, 20) / 2); }
    const k = sub(a, c);
    if (k.n === 0 || (Math.abs(k.n) === 1 && k.d === 1)) return null;
    const d = add(mul(k, x), b);
    if (d.n === 0 || !isInt(mul(d, Q(10)))) return null;
    const e: Eq = { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
    const cmds: Cmd[] = [cmdT(c.n > 0 ? "−" : "+", [mo(Q(Math.abs(c.n), c.d), v)]), cmdN(b.n > 0 ? "−" : "+", Q(Math.abs(b.n), b.d)), cmdN(":", k)];
    return { e, cmds, x };
  });
  const specs: ChainStepSpec[] = [
    { instr: `Bringe alle ${v}-Glieder auf die linke Seite.`, hint: `In ${eqS(e)}: Welche Umformung lässt das ${v}-Glied rechts verschwinden?` },
    { instr: `Bringe alle Zahlen ohne ${v} auf die rechte Seite.`, hint: `In ${eqS(e)}: Welche Umformung lässt die Zahl links verschwinden?` },
    { instr: `Löse nach ${v} auf.`, hint: `In ${eqS(e)}: Teile durch die Zahl vor ${v}. Achte auf das Vorzeichen.` },
  ];
  const steps = chainSteps(e, cmds, specs, v, rng);
  const after0 = eqApply(e, cmds[0]);
  const after1 = eqApply(after0, cmds[1]);
  const b = cst(e.l);
  const divK = qs(cst(cmds[2].p)).startsWith("−") ? `(${qs(cst(cmds[2].p))})` : qs(cst(cmds[2].p));
  steps[0] = { ...steps[0], hintRetry: `Links steht ${ps([mo(coef(e.l, v), v)])}, rechts ${ps(cmds[0].p)}. ${cmds[0].op === "−" ? `Ziehe rechts ${ps(cmds[0].p)} ab` : `Addiere rechts ${ps(cmds[0].p)}`}, auf der linken Seite genauso.` };
  steps[1] = { ...steps[1], hintRetry: `Links steht ${ps([mo(b)])} allein. ${b.n > 0 ? `Ziehe links ${ps([mo(Q(Math.abs(b.n), b.d))])} ab` : `Addiere links ${ps([mo(Q(Math.abs(b.n), b.d))])} dazu`}, rechts genauso.` };
  steps[2] = { ...steps[2], hintRetry: `Teile zuerst ${qs(cst(after1.r))} : ${divK}. Danach steht ${v} allein.` };
  steps.push(probeStep(e, v, x));
  return { steps };
}

// gleichung-vereinfachen-loesen ---------------------------------------------------------------

function gleichungVereinfachen(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "c", "y"]);
  const split = (p: Poly): Poly => {
    // Glieder aufteilen: a·v → p·v + (a−p)·v, Zahl b → q + (b−q)
    const out: Mono[] = [];
    for (const t of collect(p)) {
      const part = nz(rng, -6, 9);
      if (val(t.c) === part) out.push(t);
      else out.push(mo(part, t.v), mo(sub(t.c, Q(part)), t.v));
    }
    return shuffle(rng, out).sort((s, t) => (s.c.n < 0 ? 1 : 0) - (t.c.n < 0 ? 1 : 0));
  };
  let shownL: string, shownR: string, L: Poly, R: Poly, x: number, shownFirst: string;
  if (level === 1 || level === 2) {
    const r = retry(() => {
      const a = nz(rng, 2, 9), c = level === 1 ? 0 : nz(rng, -5, 8), x = level === 1 ? randInt(rng, 1, 10) : nz(rng, -8, 10);
      if (a === c) return null;
      const b = nz(rng, -15, 15);
      const d = (a - c) * x + b;
      const L: Poly = [mo(a, v), mo(b)];
      const R: Poly = level === 1 ? [mo(d)] : [mo(c, v), mo(d)];
      const sl = split(L);
      const sr = level === 1 ? R : split(R);
      if (sl.length < 3 || (level === 2 && sr.length < 3)) return null;
      if (sl[0].c.n < 0 || sr[0].c.n < 0) return null;
      const vp = sl.filter((t) => t.v);
      const vSum = mo(vp.reduce((s, t) => add(s, t.c), Q(0)), v);
      const first = vp.length > 1
        ? `Zähle zuerst die ${v}-Glieder: ${ps(vp)} = ${ps([vSum])}.`
        : `Das ${v}-Glied ist ${ps(vp)}, ein weiteres ${v}-Glied kommt nicht dazu.`;
      return { L, R, x, sl: ps(sl), sr: ps(sr), first };
    });
    ({ L, R, x } = r); shownL = r.sl; shownR = r.sr; shownFirst = r.first;
  } else {
    const r = retry(() => {
      const x = nz(rng, -9, 9);
      if (coin(rng)) {
        const k = randInt(rng, 2, 6), m = randInt(rng, 1, 5), n = nz(rng, -6, 6);
        const L = [mo(k * m, v), mo(k * n)];
        const R = [mo(k * m * x + k * n)];
        return { L, R, x, sl: `${k} · (${ps([mo(m, v), mo(n)])})`, sr: ps(R), first: fixMinus(`Multipliziere zuerst ${k} · ${ps([mo(m, v)])} = ${ps([mo(k * m, v)])}. Was ergibt dann ${k} · ${n < 0 ? `(${n})` : n}?`) };
      }
      const k1 = randInt(rng, 2, 6), k2 = randInt(rng, 2, 5), n1 = randInt(rng, 1, 9), m2 = randInt(rng, 1, 3), n2 = nz(rng, -6, 6);
      const L = collect([mo(k1, v), mo(k1 * n1), mo(-k2 * m2, v), mo(-k2 * n2)]);
      if (coef(L, v).n === 0) return null;
      const R = [mo(val(pEval(L, { [v]: Q(x) })))];
      return { L, R, x, sl: `${k1} · (${v} + ${n1}) − ${k2} · (${ps([mo(m2, v), mo(n2)])})`, sr: ps(R), first: fixMinus(`Multipliziere zuerst ${k1} · ${v} = ${k1}${v} und ${k1} · ${n1} = ${k1 * n1}. Die zweite Klammer folgt danach, mit dem Minus davor.`) };
    });
    ({ L, R, x } = r); shownL = r.sl; shownR = r.sr; shownFirst = r.first;
  }
  const rightSingle = collect(R).length < 2;
  const combine: Content[] = rightSingle
    ? [text(`${shownL} = ${shownR}`), text(side(L, v), ` = ${ps(collect(R))}`)]
    : [text(`${shownL} = ${shownR}`), text(side(L, v), " = ", side(R, v))];
  const lc = cst(collect(L)), rc = cst(collect(R));
  const lcAbs = Q(Math.abs(lc.n), lc.d);
  const retry1 = lc.n !== 0
    ? `${lc.n > 0 ? `Ziehe zuerst links ${qs(lcAbs)} ab` : `Addiere zuerst links ${qs(lcAbs)} dazu`}, auf der rechten Seite genauso: ${qs(rc)} ${lc.n > 0 ? "−" : "+"} ${qs(lcAbs)}. Danach teilst du durch die Zahl vor ${v}.`
    : `Bringe zuerst die ${v}-Glieder auf eine Seite, die Zahlen auf die andere. Danach teilst du durch die Zahl vor ${v}.`;
  return {
    steps: [
      { ...step(
        level === 3 ? "Multipliziere die Klammern aus und fasse zusammen." : "Fasse beide Seiten so weit wie möglich zusammen.",
        combine,
        level === 3 ? `Multipliziere in ${shownL} jedes Glied der Klammer, auch mit dem Minus.` : `Fasse in ${shownL} die ${v}-Glieder und die Zahlen getrennt zusammen.`,
        `${ps(collect(L))} = ${ps(collect(R))}`,
      ), hintRetry: level === 3 ? shownFirst : `${shownFirst} Danach fasst du die Zahlen zusammen.` },
      { ...step(
        "Löse die Gleichung.",
        [eqChain(`${ps(collect(L))} = ${ps(collect(R))}`, level, [text(`${ps(collect(L))} = ${ps(collect(R))}`), text(`${v} = `, num(x, { signed: true, width: 3 }))])],
        level === 1 ? `Bringe in ${ps(collect(L))} = ${ps(collect(R))} die Zahl auf die rechte Seite und teile dann.` : `Bringe in ${ps(collect(L))} = ${ps(collect(R))} die ${v}-Glieder auf eine Seite und die Zahlen auf die andere.`,
        `${ps(collect(L))} = ${ps(collect(R))} → ${reducedExpl(collect(L), collect(R), v, x)}`,
      ), hintRetry: retry1 },
      probeStep({ l: L, r: R }, v, Q(x)),
    ],
  };
}

// gleichung-brueche ---------------------------------------------------------------------------

const lcm = (a: number, b: number): number => (a * b) / gcdN(a, b);
const gcdN = (a: number, b: number): number => (b === 0 ? a : gcdN(b, a % b));

function gleichungBrueche(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const r = retry(() => {
    const x = level === 3 ? nz(rng, -12, 12) : randInt(rng, 1, 15);
    let L: Poly, R: Poly;
    const fr = (dens: number[]) => { const d = pick(rng, dens); const n = randInt(rng, 1, d - 1); return gcdN(n, d) === 1 ? Q(n, d) : Q(1, d); };
    if (level === 1) {
      const a = fr([2, 3, 4, 5, 6]);
      const b = nz(rng, -8, 8);
      L = [mo(a, v), mo(b)];
      R = [mo(add(mul(a, Q(x)), Q(b)))];
    } else if (level === 2) {
      const [d1, d2] = pick(rng, [[2, 3], [3, 2], [2, 5], [3, 4], [4, 6], [2, 6], [3, 6], [4, 3]]);
      const a1 = Q(randInt(rng, 1, d1 - 1), d1), a2 = Q(randInt(rng, 1, d2 - 1), d2);
      if (a1.d !== d1 || a2.d !== d2) return null;
      L = coin(rng) ? [mo(a1, v), mo(a2, v)] : [mo(a1, v), mo(neg(a2))];
      R = [mo(pEval(L, { [v]: Q(x) }))];
    } else {
      const a = fr([2, 3, 4, 5, 6]), b = fr([2, 3, 4, 6]), c = fr([2, 3, 4, 6]), d = Q(nz(rng, -6, 6));
      if (a.n * c.d === c.n * a.d) return null;
      L = [mo(a, v), mo(neg(b))];
      const lv = pEval(L, { [v]: Q(x) });
      R = [mo(c, v), mo(d)];
      const rv = pEval(R, { [v]: Q(x) });
      R = [mo(c, v), mo(add(d, sub(lv, rv)))];
    }
    const dens = [...L, ...R].map((t) => t.c.d);
    const hn = dens.reduce((m, d) => lcm(m, d), 1);
    if (hn === 1 || hn > 24) return null;
    const allNum = [...L, ...R].filter((t) => !t.v);
    if (allNum.some((t) => !isInt(mul(t.c, Q(hn))))) return null;
    const prod = [...new Set(dens)].reduce((m, d) => m * d, 1);
    return { L, R, x, hn, prod };
  });
  const e: Eq = { l: r.L, r: r.R };
  const hnCmd = cmdN("·", r.hn);
  const e1 = eqApply(e, hnCmd);
  const expanded = (p: Poly) => atRow(tg(pt(p), { vars: [v], form: "combined", width: 8, mistakes: [{ term: pt(p.map((t) => (t.v ? t : { c: div(t.c, Q(r.hn)), v: t.v }))), message: `Multipliziere jedes Glied mit ${r.hn} – auch die Zahlen ohne ${v}.`, rule: "Beim Multiplizieren mit dem Hauptnenner wird jedes Glied multipliziert.", next: "Multipliziere Glied für Glied und fasse anschließend gleichartige Glieder zusammen." }] }), 1);
  const dens = [...new Set([...r.L, ...r.R].map((t) => t.c.d).filter((d) => d > 1))].sort((a, b) => a - b);
  const densText = dens.length > 1 ? `${dens.slice(0, -1).join(", ")} und ${dens[dens.length - 1]}` : String(dens[0]);
  const factorN = (n: number): number[] => { const out: number[] = []; for (let p = 2; p <= n; p++) while (n % p === 0) { out.push(p); n /= p; } return out; };
  const factorCounts = new Map<number, number>();
  for (const d of dens) { const fs = factorN(d); for (const p of new Set(fs)) factorCounts.set(p, Math.max(factorCounts.get(p) ?? 0, fs.filter((q) => q === p).length)); }
  const factorText = dens.length > 1
    ? [...factorCounts].sort((a, b) => a[0] - b[0]).map(([p, k]) => `die ${p} ${k === 1 ? "einmal" : k === 2 ? "zweimal" : `${k}mal`}`).join(", ")
    : "";
  const lcB = cst(e1.l), rcB = cst(e1.r), coL = coef(e1.l, v);
  const lcAbsB = Q(Math.abs(lcB.n), lcB.d);
  const divB = qs(coL).startsWith("−") ? `(${qs(coL)})` : qs(coL);
  const retry1 = lcB.n !== 0
    ? `${lcB.n > 0 ? `Ziehe zuerst links ${qs(lcAbsB)} ab` : `Addiere zuerst links ${qs(lcAbsB)} dazu`}, rechts genauso: ${qs(rcB)} ${lcB.n > 0 ? "−" : "+"} ${qs(lcAbsB)}.`
    : `Teile zuerst ${qs(rcB)} : ${divB}.`;
  const solve = solveCmds(e1, v);
  return {
    steps: [
      { ...withWorked(step(
        "Multipliziere beide Seiten mit dem Hauptnenner. Schreibe die neue Zeile ohne Brüche.",
        [chain([
          chainRow(pi(e.l, "frac"), pi(e.r, "frac"), ["| · ", atRow(num(r.hn, { width: 2, mistakes: [...(r.prod !== r.hn && r.prod <= 72 ? [r.prod] : []), 2 * r.hn].map((value) => ({ value, message: `Das geht auch – aber nimm den Hauptnenner, das kleinste gemeinsame Vielfache der Nenner. Dann bleiben die Zahlen kleiner.`, remark: true })) }), 0)]),
          chainRow([expanded(e1.l)], [expanded(e1.r)]),
        ])],
        `Suche die kleinste Zahl, die durch ${densText} teilbar ist.`,
        `${eqS(e, "frac")} | · ${r.hn} → ${eqS(e1)}`,
      ), [
        {
          title: "Hauptnenner finden",
          text: `${dens.length > 1 ? `Die Nenner sind ${dens.slice(0, -1).join(", ")} und ${dens[dens.length - 1]}. Ihr kleinstes gemeinsames Vielfaches ist ${r.hn}` : `Der Nenner ist ${dens[0]}`} – das ist der Hauptnenner. Mit ${r.hn} multipliziert, fallen alle Brüche weg.`,
          math: chainTex([{ l: polyTex(e.l, "frac"), r: polyTex(e.r, "frac"), cmd: cmdPair(hnCmd) }]).tex,
        },
        workedCmd(e, hnCmd, v, "frac")[1],
      ]), hintRetry: factorText
        ? `Für den Hauptnenner brauchst du ${factorText}. Multipliziere beide Seiten damit.`
        : `Der Nenner ist ${dens[0]}. Multipliziere beide Seiten mit diesem Nenner.` },
      { ...withWorked(step(
        "Löse die Gleichung.",
        [eqChain(eqS(e1), level, [m`${eqTex(e1)} \quad\Rightarrow\quad ${v} = ${num(r.x, { signed: true, width: 3 })}`])],
        `Bringe in ${eqS(e1)} die ${v}-Glieder auf eine Seite und die Zahlen auf die andere.`,
        (() => { const k = sub(coef(e1.l, v), coef(e1.r, v)); const red = eqS({ l: [mo(k, v)], r: [mo(sub(cst(e1.r), cst(e1.l)))] }); return k.n === 1 && k.d === 1 ? red : `${red}, also ${v} = ${qs(Q(r.x))}`; })(),
      ), [...workedSolve(e1, solve, v), { title: "Lösung", text: `Also ist $${v} = ${polyTex([mo(r.x)])}$.` }]), hintRetry: retry1 },
      probeStep(e1, v, Q(r.x), "dec", "bruchfreie"),
    ],
  };
}

// gleichung-umformung-fehler -------------------------------------------------------------------

function gleichungUmformungFehler(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const name = pick(rng, NAMES);
  /** Kette mit Zeilennummern; mark = Fehlerstellen als benannte Stellen (Koralle erst nach dem 2. Fehlversuch), err = sofort Koralle (Lösungsweg) */
  const show = (rows: Eq[], cmds: Cmd[], wrong: { row: number; side: "l" | "r" }[] = [], asErr = false) => chain(
    rows.map((e, i) => chainRow(pi(e.l), pi(e.r), i < cmds.length ? [cmdS(cmds[i])] : [""])),
    asErr ? { labels: true, err: wrong } : { labels: true, mark: wrong.map((w) => ({ ...w, id: "fehler" })) },
  );
  /** Rückmeldungen zur Zeilen-Auswahl: markieren nach dem 2. Versuch die Fehlerstelle(n) in Leas Kette */
  const lineMistakes = (options: number, answer: number[], hasError: boolean) => Array.from({ length: options }, (_, option) => option)
    .filter((option) => !answer.includes(option) || answer.length > 1)
    .map((option) => ({
      option,
      message: answer.includes(option) ? "Es steckt noch ein Fehler in einer anderen Zeile." : hasError ? "Rechne diese Zeile selbst nach: Folgt sie richtig aus der Zeile davor?" : "Rechne die Zeile selbst nach: Wurde auf beiden Seiten dasselbe gerechnet?",
      row: 0,
      ...(hasError ? { mark: "fehler" } : {}),
    }));
  if (level === 1 || level === 2) {
    // Fehlerzeile vorab ziehen (nicht im Wiederholungsversuch): sonst kommt „Zeile 3“ zu oft vor, weil die Zeile-2-Fälle häufiger verworfen werden
    const r0 = rng();
    const errRow = r0 < 0.36 ? 0 : r0 < 0.68 ? 2 : 3;
    return retry(() => {
      const a = level === 1 ? randInt(rng, 2, 9) : -randInt(rng, 2, 9);
      const x = level === 1 ? randInt(rng, 1, 12) : nz(rng, -9, 9);
      const b = nz(rng, -20, 20);
      const c = a * x + b;
      const e0: Eq = { l: [mo(a, v), mo(b)], r: [mo(c)] };
      const c1 = cmdN(b > 0 ? "−" : "+", Math.abs(b));
      const g1 = eqApply(e0, c1);
      let e1 = g1;
      let why: string;
      if (errRow === 2) {
        e1 = level === 1 ? { l: g1.l, r: e0.r } : { l: g1.l, r: [mo(c + b)] };
        if (val(cst(e1.r)) === val(cst(g1.r))) return null;
        why = level === 1 ? `In Zeile 2 wurde nur die linke Seite umgeformt. Rechts muss auch ${cmdS(c1).slice(2)} gerechnet werden.` : `In Zeile 2 ist das Vorzeichen falsch: ${qs(Q(c))} ${cmdS(c1).slice(2)} = ${qs(cst(g1.r))}.`;
      } else why = errRow === 0 ? "Alle Zeilen sind richtig." : "";
      const c2 = cmdN(":", a);
      let e2 = eqApply(e1, c2);
      if (!isInt(cst(e2.r))) return null;
      if (errRow === 3) {
        if (level === 1) { e2 = { l: [mo(1, v)], r: e1.r }; why = `In Zeile 3 wurde nur links durch ${a} geteilt.`; }
        else { e2 = { l: [mo(1, v)], r: [mo(neg(div(cst(e1.r), Q(a))))] }; why = `In Zeile 3 ist das Vorzeichen falsch: ${qs(cst(e1.r))} : (${qs(Q(a))}) = ${qs(div(cst(e1.r), Q(a)))}.`; }
        if (val(cst(e2.r)) === x) return null;
      }
      const shown = val(cst(e2.r));
      const solveRetry = `Rechne zuerst ${qs(Q(c))} ${b > 0 ? "−" : "+"} ${qs(Q(Math.abs(b)))} = ${qs(Q(a * x))}. Danach steht ${ps([mo(a, v)])} = ${qs(Q(a * x))}.`;
      const opts = ["Zeile 2", "Zeile 3", "Kein Fehler"];
      const answer = [errRow === 0 ? 2 : errRow - 2];
      const wrong = errRow === 0 ? [] : [{ row: errRow - 1, side: "r" as const }];
      return {
        intro: [text(`${name} löst eine Gleichung:`), show([e0, e1, e2], [c1, c2], wrong)],
        steps: [
          withWorked(step("In welcher Zeile steckt ein Fehler?", [{ t: "choice", options: opts, answer, mistakes: lineMistakes(opts.length, answer, errRow !== 0) }], level === 1 ? `Wurde bei ${eqS(e0)} jede Umformung auf beiden Seiten ausgeführt?` : `Vergleiche die Zeilen zu ${eqS(e0)}: Wurden die Vorzeichen auf beiden Seiten gleich behandelt?`, why), [
            { title: `${gen(name)} Rechnung prüfen`, text: errRow === 0 ? "Jede Zeile folgt richtig aus der Zeile davor: Die Umformung wurde immer auf beiden Seiten ausgeführt." : `${why} Die Stelle ist markiert.`, math: show([e0, e1, e2], [c1, c2], wrong, true).tex },
            // ohne die letzte Zeile: die Lösung ist erst in Schritt 2 gefragt (ohne Fehler gibt es Schritt 2 nicht)
            ...(errRow === 0 ? [] : [{ title: "Richtig weiterrechnen", text: "So beginnt die Kette ohne Fehler. Den letzten Schritt machst du gleich selbst.", math: chainOf(e0, [c1]).tex }]),
          ]),
          // ohne Fehler steht die Lösung schon in der letzten Zeile: nichts mehr selbst rechnen
          ...(errRow === 0 ? [] : [{ ...withWorked(step("Löse die Gleichung richtig.", [eqChain(eqS(e0), level, [m`${v} = ${num(x, { width: 3, ...(shown !== x ? { mistakes: [{ value: shown, message: `Das ist ${gen(name)} falsches Ergebnis.`, why }] } : {}) })}`])], `Rechne ${cmdS(c1)} und dann ${cmdS(c2)}, jeweils auf beiden Seiten.`, `${eqS(e0)} ${cmdS(c1)} → ${eqS(g1)} ${cmdS(c2)} → ${v} = ${qs(Q(x))}`),
            [...workedSolve(e0, [c1, c2], v), { title: "Lösung", text: `Also ist $${v} = ${polyTex([mo(x)])}$.` }]), hintRetry: solveRetry }]),
        ],
      };
    });
  }
  // Stufe 3: zwei Fehler an zufälligen Stellen einer Kette mit x auf beiden Seiten
  return retry(() => {
    const a = randInt(rng, 3, 9), c = randInt(rng, 1, a - 1), x = nz(rng, -8, 9), b = nz(rng, -15, 15);
    if (a - c === 1) return null;
    const d = (a - c) * x + b;
    const e0: Eq = { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
    const errs = sample(rng, [2, 3, 4], 2);
    const cmd1 = cmdT("−", [mo(c, v)]);
    const E1: Eq = errs.includes(2) ? { l: [mo(a + c, v), mo(b)], r: [mo(d)] } : eqApply(e0, cmd1);
    const cmd2 = cmdN(b > 0 ? "−" : "+", Math.abs(b));
    const E2: Eq = errs.includes(3) ? { l: [mo(coef(E1.l, v), v)], r: [mo(d + b)] } : eqApply(E1, cmd2);
    const k = coef(E2.l, v);
    const cmd3 = cmdN(":", k);
    const q = div(cst(E2.r), k);
    if (!isInt(q)) return null;
    const E3: Eq = { l: [mo(1, v)], r: [mo(errs.includes(4) ? neg(q) : q)] };
    if (errs.includes(4) && q.n === 0) return null;
    if (val(cst(E3.r)) === x) return null;
    if (errs.includes(3) && b === 0) return null;
    const g1 = eqApply(e0, cmd1);
    const whyParts: string[] = [];
    if (errs.includes(2)) whyParts.push(`Zeile 2: ${ps([mo(a, v)])} − ${ps([mo(c, v)])} = ${ps([mo(a - c, v)])}, nicht ${ps([mo(a + c, v)])}.`);
    if (errs.includes(3)) whyParts.push(`Zeile 3: Rechts muss ${qs(Q(d))} ${cmdS(cmd2).slice(2)} = ${qs(Q(d - b))} stehen.`);
    if (errs.includes(4)) whyParts.push(`Zeile 4: ${qs(cst(E2.r))} : ${par(k)} = ${qs(q)} – das Vorzeichen stimmt nicht.`);
    const answer = errs.map((r) => r - 2).sort();
    const wrong = errs.map((r) => ({ row: r - 1, side: (r === 2 ? "l" : "r") as "l" | "r" }));
    const right = solveCmds(e0, v);
    const coefAfter = a - c;
    const solveRetry3 = coefAfter === x
      ? `Ziehe zuerst ${ps([mo(c, v)])} ab, auf beiden Seiten. Danach bringst du die Zahl ${ps([mo(b)])} nach rechts.`
      : `Ziehe zuerst ${ps([mo(c, v)])} ab, auf beiden Seiten. Links bleiben dann ${ps([mo(coefAfter, v)])} und ${ps([mo(b)])}.`;
    return {
      intro: [text(`${name} löst eine Gleichung:`), show([e0, E1, E2, E3], [cmd1, cmd2, cmd3], wrong)],
      steps: [
        withWorked(step("In zwei Zeilen steckt ein Fehler. Wähle beide aus.", [{ t: "choice", options: ["Zeile 2", "Zeile 3", "Zeile 4"], answer, multiple: true, mistakes: lineMistakes(3, answer, true) }], `Prüfe in der Kette zu ${eqS(e0)} die Zeilen 2 bis 4: Folgt jede richtig aus der Zeile davor?`, whyParts.join(" ")), [
          { title: `${gen(name)} Rechnung prüfen`, text: `${whyParts.join(" ")} Die Stellen sind markiert.`, math: show([e0, E1, E2, E3], [cmd1, cmd2, cmd3], wrong, true).tex },
          { title: "Richtig weiterrechnen", text: "So beginnt die Kette ohne Fehler – den letzten Schritt machst du gleich selbst.", math: chainOf(e0, right.slice(0, -1)).tex },
        ]),
        { ...withWorked(step("Löse die Gleichung richtig.", [eqChain(eqS(e0), level, [m`${v} = ${num(x, { width: 3, mistakes: [{ value: val(cst(E3.r)), message: `Das ist ${gen(name)} falsches Ergebnis.`, why: whyParts.join(" ") }] })}`])], `Rechne ${cmdS(cmd1)}, dann ${cmdS(cmd2)}, dann ${cmdS(cmdN(":", a - c))}.`, `${eqS(e0)} → ${eqS(g1)} → ${eqS(eqApply(g1, cmd2))} → ${v} = ${qs(Q(x))}`),
          [...workedSolve(e0, right, v), { title: "Lösung", text: `Also ist $${v} = ${polyTex([mo(x)])}$.` }]), hintRetry: solveRetry3 },
      ],
    };
  });
}

/** Lösungsweg „2x = 6, x = 3“ bzw. „8 = x“ (x-Glied auf der Seite mit positivem Koeffizienten) */
function reducedExpl(L: Poly, R: Poly, v: string, x: number): string {
  const k = sub(coef(L, v), coef(R, v));
  const m = sub(cst(R), cst(L));
  const red = k.n > 0 ? eqS({ l: [mo(k, v)], r: [mo(m)] }) : eqS({ l: [mo(neg(m))], r: [mo(neg(k), v)] });
  return Math.abs(k.n) === 1 && k.d === 1 ? red : `${red}, also ${v} = ${qs(Q(x))}`;
}

// gleichung-raetsel-beidseitig ------------------------------------------------------------------

function gleichungRaetselBeidseitig(level: Level, rng: Rng): Draft {
  const v = "x";
  const fach = (k: number, dat = false) => (k === 1 ? "die Zahl" : `${dat ? "dem" : "das"} ${FACH[k]}${dat ? "n" : ""}`);
  let say: string, L: Poly, R: Poly, Ls: string, Rs: string, mL: { term: string; message: string }[] = [], mR: { term: string; message: string }[] = [];
  let expandHint = "";
  if (level === 3 && coin(rng, 0.35)) {
    // Zahlenmauer: unten x, a, b·x
    return retry(() => {
      const a = randInt(rng, 2, 9), k = randInt(rng, 2, 3), x = randInt(rng, 2, 12);
      const top = (1 + k) * x + 2 * a;
      const brick = (cx: number, cy: number, label: string): FigureItem[] => [{ k: "polygon", points: [[cx - 2, cy - 1], [cx + 2, cy - 1], [cx + 2, cy + 1], [cx - 2, cy + 1]] }, { k: "text", at: [cx, cy], text: label }];
      const items: FigureItem[] = [...brick(3, 6, "x"), ...brick(7, 6, String(a)), ...brick(11, 6, `${k}x`), ...brick(5, 4, ""), ...brick(9, 4, ""), ...brick(7, 2, String(top))];
      const mauerRetry = `Rechne zuerst ${top} − ${2 * a} = ${top - 2 * a}. Danach teilst du durch ${1 + k}.`;
      return {
        intro: [text("In einer Zahlenmauer ist jeder Stein die Summe der beiden Steine darunter."), { t: "figure", width: 14, height: 8, items } as Content],
        steps: [
          step("Gib die Terme der mittleren Reihe an und stelle die Gleichung für den obersten Stein auf.", [text("links: ", tg(`x+${a}`, { vars: ["x"], form: "combined" })), text("rechts: ", tg(`${a}+${k}x`, { vars: ["x"], form: "combined" })), text("Gleichung: ", tg(`${1 + k}x+${2 * a}`, { vars: ["x"], form: "combined", width: 8, mistakes: [{ term: `${1 + k}x+${a}`, message: `Die ${a} steckt in beiden mittleren Steinen – also zweimal.`, rule: "Jeder Stein ist die Summe der beiden Steine darunter.", next: "Addiere die beiden mittleren Steine und fasse gleichartige Glieder zusammen." }] }), ` = ${top}`)], "Addiere jeweils die zwei Steine darunter und fasse zusammen. Prüfe deine Gleichung mit Figur 1.", `x + ${a} und ${a} + ${k}x; oben: ${1 + k}x + ${2 * a} = ${top}`),
          { ...step("Löse die Gleichung.", [eqChain(`${1 + k}x + ${2 * a} = ${top}`, level, [text("x = ", num(x, { width: 3 }))])], `Bringe ${2 * a} auf die rechte Seite und teile dann. Setze dein Ergebnis zur Kontrolle ein.`, `${1 + k}x = ${top - 2 * a}, x = ${x}`), hintRetry: mauerRetry },
          probeStep({ l: [mo(1 + k, v), mo(2 * a)], r: [mo(top)] }, v, Q(x)),
        ],
      };
    });
  }
  const x = randInt(rng, 2, 15);
  if (level === 1) {
    const kind = randInt(rng, 0, 2);
    const [k1, k2] = retry(() => { const p = [randInt(rng, 2, 9), randInt(rng, 2, 9)]; return p[0] !== p[1] ? p : null; });
    if (kind === 0) { const [big, small] = k1 > k2 ? [k1, k2] : [k2, k1]; const n = (big - small) * x; say = `${fach(big)[0].toUpperCase() + fach(big).slice(1)} einer Zahl ist um ${n} größer als ihr ${FACH[small]}s.`; L = [mo(big, v)]; R = [mo(small, v), mo(n)]; mR = [{ term: `${small}x-${n}`, message: `„Um ${n} größer als …“ heißt: zum ${FACH[small]}n kommt ${n} dazu.` }]; }
    else if (kind === 1) { const [big, small] = k1 > k2 ? [k1, k2] : [k2, k1]; const n = (big - small) * x; say = `Addiert man zum ${FACH[small]}n einer Zahl ${n}, erhält man ihr ${FACH[big]}s.`; L = [mo(small, v), mo(n)]; R = [mo(big, v)]; }
    else { const [big, small] = k1 > k2 ? [k1, k2] : [k2, k1]; const m = randInt(rng, 1, 20); const n2 = (big - small) * x - m; if (n2 <= 0) return gleichungRaetselBeidseitig(level, rng); say = `${fach(big)[0].toUpperCase() + fach(big).slice(1)} einer Zahl, vermindert um ${m}, ist so groß wie ihr ${FACH[small]}s, vermehrt um ${n2}.`; L = [mo(big, v), mo(-m)]; R = [mo(small, v), mo(n2)]; }
  } else if (level === 2) {
    const kind = randInt(rng, 0, 3);
    const [k1, k2] = retry(() => { const p = [randInt(rng, 2, 9), randInt(rng, 2, 9)].sort((a, b) => b - a); return p[0] !== p[1] ? p : null; });
    if (kind === 0) { const n1 = randInt(rng, 2, 20); const n2 = (k1 - k2) * x - n1; if (n2 <= 0) return gleichungRaetselBeidseitig(level, rng); say = `Die Differenz aus dem ${FACH[k1]}n einer Zahl und ${n1} ist genauso groß wie die Summe aus ihrem ${FACH[k2]}n und ${n2}.`; L = [mo(k1, v), mo(-n1)]; R = [mo(k2, v), mo(n2)]; mL = [{ term: `${n1}-${k1}x`, message: `Differenz aus dem ${FACH[k1]}n und ${n1}: Das ${FACH[k1]} steht vorn.` }]; }
    else if (kind === 1) { const n = (k1 - k2) * x; say = `Subtrahiert man vom ${FACH[k1]}n einer Zahl ${n}, erhält man ihr ${FACH[k2]}s.`; L = [mo(k1, v), mo(-n)]; R = [mo(k2, v)]; mL = [{ term: `${n}-${k1}x`, message: `Vom ${FACH[k1]}n wird ${n} subtrahiert – also ${k1}x − ${n}.` }]; }
    else if (kind === 2) { const n = (k2 + 1) * x; say = `Die Differenz aus ${n} und einer Zahl ist das ${FACH[k2]} der Zahl.`; L = [mo(n), mo(-1, v)]; R = [mo(k2, v)]; mL = [{ term: `x-${n}`, message: `Differenz aus ${n} und einer Zahl: ${n} steht vorn.` }]; }
    else { const n = (k1 - k2) * x; say = `Das ${FACH[k2]} einer Zahl ist um ${n} kleiner als ihr ${FACH[k1]}s.`; L = [mo(k2, v)]; R = [mo(k1, v), mo(-n)]; mR = [{ term: `${k1}x+${n}`, message: `„Um ${n} kleiner als …“ heißt: vom ${FACH[k1]}n wird ${n} abgezogen.` }]; }
  } else {
    const r = retry(() => {
      const k1 = randInt(rng, 2, 6), k2 = randInt(rng, 2, 6), n1 = randInt(rng, 1, 12);
      if (k1 === k2) return null;
      const num2 = k1 * (x + n1) - k2 * x;
      if (num2 % k2 !== 0) return null;
      const n2 = num2 / k2;
      if (n2 <= 0 || n2 === n1) return null;
      return { k1, k2, n1, n2 };
    });
    say = `Das ${FACH[r.k1]} der um ${r.n1} vergrößerten Zahl ist so groß wie das ${FACH[r.k2]} der um ${r.n2} vergrößerten Zahl.`;
    L = [mo(r.k1, v), mo(r.k1 * r.n1)]; R = [mo(r.k2, v), mo(r.k2 * r.n2)];
    Ls = `${r.k1}(x+${r.n1})`; Rs = `${r.k2}(x+${r.n2})`;
    expandHint = `Multipliziere zuerst aus: ${r.k1} · ${v} + ${r.k1} · ${r.n1} und ${r.k2} · ${v} + ${r.k2} · ${r.n2}.`;
    mL = [{ term: `${r.k1}x+${r.n1}`, message: "Vervielfacht wird die vergrößerte Zahl – setze eine Klammer." }];
    mR = [{ term: `${r.k2}x+${r.n2}`, message: "Vervielfacht wird die vergrößerte Zahl – setze eine Klammer." }];
  }
  Ls ??= pt(L); Rs ??= pt(R);
  const lcR = cst(L), rcR = cst(R), coRR = coef(R, v);
  const lcAbsR = Q(Math.abs(lcR.n), lcR.d);
  const moveFirst = lcR.n !== 0
    ? `${lcR.n > 0 ? `Ziehe zuerst links ${qs(lcAbsR)} ab` : `Addiere zuerst links ${qs(lcAbsR)} dazu`}, auf der rechten Seite genauso: ${ps([mo(rcR)])} ${lcR.n > 0 ? "−" : "+"} ${ps([mo(lcAbsR)])}.`
    : coRR.n > 0
      ? `Ziehe zuerst rechts ${ps([mo(coRR, v)])} ab, auf der linken Seite genauso.`
      : `Addiere zuerst rechts ${ps([mo(neg(coRR), v)])}, auf der linken Seite genauso.`;
  const retrySolve = level === 3 ? expandHint : lcR.n !== 0
    ? `${moveFirst} Danach bringst du die ${v}-Glieder auf eine Seite.`
    : `${moveFirst} Danach bleiben die Zahlen allein.`;
  const eqMistakes = [
    ...mL.map((m) => ({ equation: `${m.term} = ${Rs}`, message: m.message })),
    ...mR.map((m) => ({ equation: `${Ls} = ${m.term}`, message: m.message })),
  ];
  return {
    intro: [text(say)],
    steps: [
      step("Stelle die Gleichung auf. Schreibe den ersten Teil des Satzes links, den zweiten rechts. Die Zahl heißt x.", [text({ gap: "equation", answer: `${Ls} = ${Rs}`, vars: [v], form: "model", mistakes: eqMistakes })], "Der Satz hat 2 Teile. Übersetze jeden einzeln; das Wort, das beide Teile verbindet (z. B. „ist“ oder „erhält man“), wird zum Gleichheitszeichen.", `${formatEq(Ls)} = ${formatEq(Rs)}`),
      { ...step("Löse die Gleichung.", [eqChain(`${formatEq(Ls)} = ${formatEq(Rs)}`, level, [text("x = ", num(x, { width: 3 }))])], "Bringe die x-Glieder auf eine Seite und die Zahlen auf die andere. Setze dein Ergebnis am Ende zur Kontrolle ein.", `${eqS({ l: L, r: R })} → ${reducedExpl(L, R, v, x)}`), hintRetry: retrySolve },
      probeStep({ l: L, r: R }, v, Q(x)),
    ],
  };
}

// ===========================================================================
// 7.5 Sonderfälle

const ANZ = ["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"];

type Fall = 0 | 1 | 2; // 0 keine, 1 genau eine, 2 unendlich viele

/** Gleichungsseiten zu einem Fall (zusammengefasst) */
function fallPolys(rng: Rng, fall: Fall, v: string, decimals = false): { L: Poly; R: Poly; x?: Q } {
  return retry(() => {
    const a = nz(rng, -6, 9), b = nz(rng, -12, 12);
    const L: Poly = [mo(a, v), mo(b)];
    if (fall === 2) return { L, R: [...L] };
    if (fall === 0) { const d = nz(rng, -12, 12); return d === b ? null : { L, R: [mo(a, v), mo(d)] }; }
    const c = nz(rng, -6, 9);
    if (c === a) return null;
    const x = decimals && coin(rng) ? qn(nz(rng, -19, 19) / 2) : Q(nz(rng, -9, 9));
    const d = sub(add(mul(Q(a), x), Q(b)), mul(Q(c), x));
    if (!isInt(mul(d, Q(10)))) return null;
    return { L, R: [mo(c, v), mo(d)], x };
  });
}

/** Anzeige eines Terms (gleichwertig zu p): 1 = direkt, 2 = aufgeteilt, 3 = mit Klammer */
function disguise(rng: Rng, p: Poly, v: string, level: Level): string {
  const q = collect(p);
  if (level === 1) return ps(coin(rng, 0.3) ? [...q].reverse() : q);
  if (level === 2) {
    const out: Mono[] = [];
    for (const t of q) {
      const part = nz(rng, -5, 8);
      if (val(t.c) === part || coin(rng, 0.3)) out.push(t);
      else out.push(mo(part, t.v), mo(sub(t.c, Q(part)), t.v));
    }
    if (out.length === q.length) { const t = q[0]; out.splice(0, 1, mo(val(t.c) + 2, t.v), mo(-2, t.v)); }
    const sorted = shuffle(rng, out).sort((s, t) => (s.c.n < 0 ? 1 : 0) - (t.c.n < 0 ? 1 : 0));
    return ps(sorted);
  }
  const k = pick(rng, [2, 3, 4]);
  const a = coef(q, v), b = cst(q);
  const m = Math.round(val(a) / k) || 1, n = Math.round(val(b) / k) || 1;
  const inner = [mo(m, v), mo(n)];
  const rest = collect([mo(sub(a, Q(k * m)), v), mo(sub(b, Q(k * n)))]);
  const br = `${k} · (${ps(inner)})`;
  if (!rest.length) return br;
  const rs = ps(rest);
  return rs.startsWith("−") ? `${br} − ${rs.slice(1)}` : `${br} + ${rs}`;
}

/** Lösungsweg-Zeilen zu einer Gleichung der Sonderfall-Blöcke: zusammenfassen, x-Glied abziehen, die entscheidende Aussage (z. B. „9 = 11 ist falsch“) */
function sonderLines(r: { L: Poly; R: Poly; s: string; f: Fall }, v: string, verdict: string[]): string[] {
  const L = collect(r.L), R = collect(r.R);
  const out: string[] = [];
  const plain = `${ps(L)} = ${ps(R)}`;
  if (r.s !== plain) out.push(`${r.s}: zusammengefasst ${plain}`);
  const c = coef(R, v);
  const cmd = cmdT(c.n > 0 ? "−" : "+", [mo(Q(Math.abs(c.n), c.d), v)]);
  const b = cst(L), d = cst(R);
  if (r.f === 0) out.push(`${plain}   ${cmdS(cmd)} → ${qs(b)} = ${qs(d)} ist eine falsche Aussage, ${verdict[0]}`);
  else if (r.f === 2) out.push(`${plain}   ${cmdS(cmd)} → ${qs(b)} = ${qs(b)} ist eine wahre Aussage, ${verdict[2]}`);
  else {
    // zwei Befehle nacheinander, jede Zeile gehört zu ihrem Befehl: x-Glied abziehen, dann die Zahl links, dann teilen
    const x = div(sub(d, b), sub(coef(L, v), c));
    const e1 = eqApply({ l: L, r: R }, cmd);
    const cmd2 = cmdN(b.n > 0 ? "−" : "+", Q(Math.abs(b.n), b.d));
    const e2 = eqApply(e1, cmd2);
    const k = coef(e2.l, v);
    const tail = k.n === 1 && k.d === 1 ? "" : `   ${cmdS(cmdN(":", k))} → ${v} = ${qs(x)}`;
    out.push(`${plain}   ${cmdS(cmd)} → ${eqS(e1)}   ${cmdS(cmd2)} → ${eqS(e2)}${tail}, ${verdict[1].replace("§", qs(x))}`);
  }
  return out;
}

// gleichung-loesungsanzahl -------------------------------------------------------------------

function gleichungLoesungsanzahl(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const falls = retry(() => { const f = [0, 1, 2].map(() => randInt(rng, 0, 2) as Fall); return new Set(f).size >= 2 ? f : null; });
  const rows = retry(() => {
    const r = falls.map((f) => { const { L, R } = fallPolys(rng, f, v); const ls = disguise(rng, L, v, level), rs = disguise(rng, R, v, level); return { f, L, R, s: `${ls} = ${rs}`, same: ls === rs }; });
    if (level > 1 && r.some((x) => x.same)) return null;
    return new Set(r.map((x) => x.s)).size === 3 ? r : null;
  });
  return {
    steps: [step(
      "Wie viele Lösungen haben die Gleichungen?",
      [table(null, rows.map((r) => [[`$${r.s}$`], [selH(ANZ, r.f === 0 ? 0 : r.f === 1 ? 1 : 2, (_, i) => i === 0
        ? `Keine Lösung gibt es nur, wenn beim Umformen eine falsche Aussage wie 3 = 5 entsteht. Ziehe das ${v}-Glied ab und schau, was bleibt.`
        : i === 1 ? `Genau eine Lösung gibt es nur, wenn nach dem Zusammenfassen auf beiden Seiten verschieden viele ${v} stehen. Vergleiche die ${v}-Glieder.`
          : "Unendlich viele Lösungen gibt es nur, wenn beide Seiten nach dem Zusammenfassen gleich sind. Vergleiche die Zahlen und die Glieder mit " + v + ".")]]))],
      level === 1 ? `Vergleiche in ${rows[0].s} die ${v}-Glieder und die Zahlen.` : level === 2 ? `Fasse in ${rows[0].s} zuerst beide Seiten zusammen. Vergleiche dann.` : `Multipliziere bei allen 3 Gleichungen die Klammern aus. Vergleiche dann.`,
      rows.flatMap((r) => sonderLines(r, v, ["keine Lösung", `genau eine Lösung: ${v} = §`, "unendlich viele Lösungen"])).join("; "),
    )],
  };
}

// gleichung-loesungsmenge ------------------------------------------------------------------------

const LM = ["L = { }", "L = ℚ", "L = {eine Zahl}"];

function gleichungLoesungsmenge(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const count = level === 2 ? 3 : level === 1 ? 2 : 3;
  const falls: Fall[] = retry(() => { const f = Array.from({ length: count }, () => randInt(rng, 0, 2) as Fall); return new Set(f).size >= 2 && f.includes(1) ? f : null; });
  const dec = level === 3;
  const rows = retry(() => {
    const r = falls.map((f) => { const { L, R, x } = fallPolys(rng, f, v, dec); const ls = disguise(rng, L, v, level), rs = disguise(rng, R, v, level); return { f, x, L, R, s: `${ls} = ${rs}`, same: ls === rs }; });
    if (level > 1 && r.some((q) => q.same)) return null;
    return new Set(r.map((q) => q.s)).size === r.length ? r : null;
  });
  const lmOf = (f: Fall) => (f === 0 ? 0 : f === 2 ? 1 : 2);
  const wahr = rows.find((r) => r.f === 2);
  const eqMeaning = level === 1 && wahr ? text(`Prüfe: In einer Zeile steht $${qs(cst(wahr.L))} = ${qs(cst(wahr.L))}$. Was bedeutet das Gleichheitszeichen dort? `, selH([
    "Beide Seiten sind gleich viel wert – die Aussage stimmt für jede Zahl.",
    "Links steht eine Rechenaufgabe, deren Ergebnis rechts steht – man muss weiterrechnen.",
    "Die Gleichung hat genau eine Lösung.",
  ], 0, (_, i) => i === 1 ? "Das Gleichheitszeichen vergleicht zwei Werte; es ist keine Rechenaufforderung." : "Eine wahre Aussage wie 3 = 3 gilt für jede Zahl, nicht nur für eine."), ".") : null;
  const steps = [step(
    "Welche Art von Lösungsmenge haben die Gleichungen?",
    [
      ...rows.map((r) => text(`$${r.s}$      `, selH(LM, lmOf(r.f), (_, i) => i === 0
        ? `L = { } gilt nur, wenn beim Umformen eine falsche Aussage wie 3 = 5 entsteht. Ziehe das ${v}-Glied ab und schau, was bleibt.`
        : i === 1 ? "L = ℚ gilt nur, wenn beide Seiten nach dem Zusammenfassen gleich sind – dann ergibt sich eine wahre Aussage wie 3 = 3."
          : `Eine einzelne Lösung gibt es nur, wenn nach dem Zusammenfassen auf beiden Seiten verschieden viele ${v} stehen.`))),
      ...(eqMeaning ? [eqMeaning] : []),
    ],
    `Forme um, bis ${v} nur noch auf einer Seite steht. Wahr heißt L = ℚ, falsch heißt L = { }.`,
    rows.flatMap((r) => sonderLines(r, v, ["also L = { }", "also L = {§}", "also L = ℚ"])).join("; "),
  )];
  const ones = rows.filter((r) => r.f === 1);
  if (ones.length) {
    const r0 = ones[0];
    const c0 = coef(r0.R, v);
    const collide = Math.abs(val(c0)) === Math.abs(val(r0.x!));
    const firstMove = collide
      ? `Rechts bleibt ein ${v}-Glied. ${c0.n > 0 ? "Ziehe es auf beiden Seiten ab." : "Addiere es auf beiden Seiten."}`
      : c0.n > 0
        ? `Rechts steht ${ps([mo(c0, v)])}, also ziehst du das auf beiden Seiten ab.`
        : `Rechts steht ${ps([mo(c0, v)])}, also addierst du das auf beiden Seiten.`;
    const retryLM = firstMove;
    steps.push({ ...step(
      ones.length === 1 ? "Gib die Lösung der Gleichung an." : "Gib die Lösungen der Gleichungen an.",
      ones.map((r) => text(`$${r.s}$      L = {`, num(val(r.x!), { width: 4, ...(dec ? { decimal: true } : {}) }), "}")),
      `Bringe die ${v}-Glieder auf eine Seite und die Zahlen auf die andere.`,
      ones.map((r) => `${ps(collect(r.L))} = ${ps(collect(r.R))} → ${reducedExpl(r.L, r.R, v, val(r.x!))}`).join("; "),
    ), hintRetry: retryLM });
  }
  return { steps };
}

// gleichung-sonderfall-bilden ----------------------------------------------------------------------

function gleichungSonderfallBilden(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a"]);
  const sn = (n: number) => num(n, { signed: true, width: 3 });
  if (level === 1 || level === 2) {
    const rows = retry(() => {
      const out: { left: string; cells: Inline[]; expl: string }[] = [];
      for (let i = 0; i < 2; i++) {
        const a = nz(rng, -6, 8), b = nz(rng, -12, 12);
        const L: Poly = coin(rng, 0.3) ? [mo(b), mo(a, v)] : [mo(a, v), mo(b)];
        const left = coin(rng, 0.5) ? disguise(rng, L, v, level === 1 ? 2 : 3) : ps(L);
        if (level === 1) out.push({ left, cells: [`${left} = `, sn(a), `${v} `, selH(["+", "−"], b < 0 ? 1 : 0, () => "Prüfe das Vorzeichen: Nach dem Zusammenfassen muss rechts dasselbe stehen wie links – mit welchem Rechenzeichen steht die Zahl links?"), " ", num(Math.abs(b), { width: 3 })], expl: `${ps(collect(L))} = ${ps(collect([mo(a, v), mo(b)]))}: beide Seiten gleich → unendlich viele Lösungen` });
        else {
          const c = nz(rng, -12, 12);
          if (c === b) return null;
          out.push({ left, cells: [`${left} = `, sn(a), `${v} ${c < 0 ? "−" : "+"} ${Math.abs(c)}`], expl: `${ps(collect(L))} = ${ps([mo(a, v), mo(c)])}: gleiche ${v}-Glieder, verschiedene Zahlen → keine Lösung` });
        }
      }
      return out[0].left !== out[1].left ? out : null;
    });
    return {
      steps: [step(
        level === 1 ? "Ergänze die rechte Seite so, dass die Gleichung unendlich viele Lösungen hat." : "Ergänze die Zahl vor " + v + " so, dass die Gleichung keine Lösung hat.",
        rows.map((r) => text(...r.cells)),
        level === 1 ? "In Aufgabe 1: Wann ergeben beide Seiten nach dem Zusammenfassen denselben Term?" : `Fasse in „${rows[0].left}“ zusammen: Wann verschwindet ${v} und es bleibt eine falsche Aussage?`,
        rows.map((r) => r.expl).join("; "),
      )],
    };
  }
  // Stufe 3: a · x = b
  const k = randInt(rng, 2, 9), m = nz(rng, -12, 12), s = nz(rng, -6, 6);
  const all: { eq: Inline[]; L: string; expl: string; regular: boolean }[] = [
    { eq: [`${k} · ${v} = `, sn(0)], L: "L = {0}", expl: `${k} · ${v} = 0 nur für ${v} = 0`, regular: false },
    { eq: [sn(0), ` · ${v} = ${qs(Q(m))}`], L: "L = { }", expl: `0 · ${v} = ${qs(Q(m))} ist nie wahr`, regular: false },
    { eq: [sn(0), ` · ${v} = 0`], L: "L = ℚ", expl: `0 · ${v} = 0 gilt für jede Zahl`, regular: false },
    { eq: [sn(k), ` · ${v} = ${qs(Q(k * s))}`], L: `L = {${qs(Q(s))}}`, expl: `${k} · ${par(Q(s))} = ${qs(Q(k * s))}`, regular: true },
    { eq: [`${k} · ${v} = `, sn(k * s)], L: `L = {${qs(Q(s))}}`, expl: `${k} · ${par(Q(s))} = ${qs(Q(k * s))}`, regular: true },
  ];
  const regular = pick(rng, all.filter((r) => r.regular));
  const special = sample(rng, all.filter((r) => !r.regular), 2 + (coin(rng) ? 1 : 0));
  const rows = shuffle(rng, [regular, ...special]);
  return {
    steps: [step(
      "Ergänze die fehlende Zahl so, dass die Gleichung die angegebene Lösungsmenge hat.",
      [table([["Gleichung"], ["Lösungsmenge"]], rows.map((r) => [r.eq, [r.L]]))],
      `Was passiert, wenn vor ${v} eine 0 steht? Was, wenn rechts 0 steht?`,
      rows.map((r) => r.expl).join("; "),
    )],
  };
}

// gleichung-sonderfall-fehler -----------------------------------------------------------------------

function gleichungSonderfallFehler(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a"]);
  const name = pick(rng, NAMES);
  // Zählweise wie in gleichung-umformung-fehler: Der Fehler steht in der Zeile, die durch die falsche Umformung bzw. Rechnung entsteht
  let lines: string[], err: number, fall: Fall, x: Q | undefined, why: string, hint: string;
  let okCase = false;
  const cmdX = (a: Q) => cmdS(cmdT(a.n > 0 ? "−" : "+", [mo(Q(Math.abs(a.n), a.d), v)]));
  const variant = randInt(rng, 0, 9);
  if (level === 1) {
    // wahre Aussage: alles richtig, die Lösungsmenge falsch notiert oder falsch gerechnet
    const { L } = fallPolys(rng, 2, v);
    const a = coef(L, v), b = cst(L);
    const right = coin(rng) ? [...L].reverse() : L;
    const first = `${ps(L)} = ${ps(right)}   ${cmdX(a)}`;
    fall = 2;
    if (variant < 4) {
      okCase = true;
      lines = [first, `${qs(b)} = ${qs(b)}`, "L = ℚ"];
      err = 3;
      why = "Alles richtig: Eine wahre Aussage bedeutet, dass jede Zahl eine Lösung ist.";
    } else if (variant < 7) {
      lines = [first, `${qs(b)} = ${qs(b)}`, pick(rng, ["L = { }", "L = {0}", `L = {${qs(b)}}`])];
      err = 2;
      why = `${qs(b)} = ${qs(b)} ist eine wahre Aussage – für jede Zahl. Also L = ℚ.`;
    } else {
      const d = pick(rng, [-3, -2, -1, 1, 2, 3]);
      lines = [first, `${qs(b)} = ${qs(add(b, Q(d)))}`, "L = { }"];
      err = 1;
      why = `In Zeile 2 wurde falsch gerechnet: Nach ${cmdX(a).slice(2)} bleibt ${qs(b)} = ${qs(b)} – eine wahre Aussage, also L = ℚ.`;
    }
    hint = `Rechne jede Zeile nach. Was bedeutet eine wahre Aussage wie ${qs(b)} = ${qs(b)} für die Lösungsmenge?`;
  } else if (level === 2) {
    if (variant < 5) {
      // mit 0 multipliziert (vorher manchmal eine erlaubte Umformung); die Lösungsmenge der Gleichung wechselt: { }, {x} oder ℚ
      const fr = rng();
      fall = fr < 0.2 ? 0 : fr < 0.65 ? 1 : 2;
      const r = fallPolys(rng, fall, v);
      x = r.x;
      const pre = variant >= 3;
      const a = coef(r.R, v);
      const e1 = pre ? eqApply({ l: r.L, r: r.R }, cmdT(a.n > 0 ? "−" : "+", [mo(Q(Math.abs(a.n), a.d), v)])) : { l: r.L, r: r.R };
      lines = pre ? [`${ps(r.L)} = ${ps(r.R)}   ${cmdX(a)}`, `${eqS(e1)}   | · 0`, "0 = 0", "L = ℚ"] : [`${ps(r.L)} = ${ps(r.R)}   | · 0`, "0 = 0", "L = ℚ"];
      err = pre ? 2 : 1;
      why = `Mit 0 multiplizieren ist nicht erlaubt: In Zeile ${err + 1} steht danach immer 0 = 0, egal wie die Gleichung aussah.`;
    } else if (variant < 8) {
      // falsche Aussage, aber L = ℚ notiert
      fall = 0;
      const r = fallPolys(rng, 0, v);
      const a = coef(r.L, v);
      lines = [`${ps(r.L)} = ${ps(r.R)}   ${cmdX(a)}`, `${qs(cst(r.L))} = ${qs(cst(r.R))}`, "L = ℚ"];
      err = 2;
      why = `${qs(cst(r.L))} = ${qs(cst(r.R))} ist eine falsche Aussage. Es gibt keine Lösung: L = { }.`;
    } else if (variant < 9) {
      // Umformung richtig angesetzt, aber falsch gerechnet: aus einer falschen Aussage wird eine wahre
      fall = 0;
      const r = fallPolys(rng, 0, v);
      const a = coef(r.L, v);
      lines = [`${ps(r.L)} = ${ps(r.R)}   ${cmdX(a)}`, `${qs(cst(r.L))} = ${qs(cst(r.L))}`, "L = ℚ"];
      err = 1;
      why = `In Zeile 2 wurde falsch gerechnet: Nach ${cmdX(a).slice(2)} bleibt ${qs(cst(r.L))} = ${qs(cst(r.R))} – eine falsche Aussage. Es gibt keine Lösung: L = { }.`;
    } else {
      // weiter umgeformt bis 0 = Zahl, dann trotzdem L = ℚ notiert
      fall = 0;
      const r = fallPolys(rng, 0, v);
      const a = coef(r.L, v), b = cst(r.L), d = cst(r.R);
      lines = [`${ps(r.L)} = ${ps(r.R)}   ${cmdX(a)}`, `${qs(b)} = ${qs(d)}   | ${b.n > 0 ? "−" : "+"} ${qs(Q(Math.abs(b.n), b.d))}`, `0 = ${qs(sub(d, b))}`, "L = ℚ"];
      err = 3;
      why = `0 = ${qs(sub(d, b))} ist eine falsche Aussage. Es gibt keine Lösung: L = { }.`;
    }
    hint = `Prüfe die ${lines.length} Zeilen: Ist jede Umformung erlaubt und richtig gerechnet? Passt die Lösungsmenge zur letzten Aussage?`;
  } else {
    // durch x (oder durch x − p) geteilt: Dabei geht die Lösung 0 (bzw. p) verloren (k1 · t = k2 · t mit k1 ≠ k2)
    const k1 = nz(rng, -9, 9);
    const k2 = retry(() => { const q = nz(rng, -9, 9); return q !== k1 ? q : null; });
    const shifted = coin(rng);
    const split = variant < 5;
    let leftS: string, rightS: string, mainL: string, divisor: string, lost: Q;
    if (shifted) {
      const p = nz(rng, -5, 5);
      const t = `(${v} ${p > 0 ? "−" : "+"} ${Math.abs(p)})`;
      divisor = t; lost = Q(p);
      mainL = `${qs(Q(k1))} · ${t}`; rightS = `${qs(Q(k2))} · ${t}`;
      leftS = ps([mo(k1, v), mo(-k1 * p)]);
    } else {
      divisor = v; lost = Q(0);
      mainL = ps([mo(k1, v)]); rightS = ps([mo(k2, v)]);
      const c = retry(() => { const q = randInt(rng, 1, 5); return q !== k1 ? q : null; });
      leftS = ps([mo(k1 - c, v), mo(c, v)]);
    }
    // mit vorangestellter, noch nicht zusammengefasster Zeile: Es folgt keine Zeile mit L – sonst ergäbe die Zeilenzahl die Antwort
    // immer vier Zeilen und immer mit „L = …“ am Ende: Nur die Lage der Fehlerzeile wechselt
    lines = split
      ? [`${leftS} = ${rightS}`, `${mainL} = ${rightS}   | : ${divisor}`, `${qs(Q(k1))} = ${qs(Q(k2))}`, "L = { }"]
      : [`${mainL} = ${rightS}   | : ${divisor}`, `${qs(Q(k1))} = ${qs(Q(k2))}`, `${qs(Q(k1 - k2))} = 0`, "L = { }"];
    err = split ? 1 : 0;
    fall = 1; x = lost;
    why = `Der Rechenbefehl „| : ${divisor}“ ist nicht erlaubt, weil ${divisor} = 0 sein könnte (${v} = ${qs(lost)}). Hier geht dabei die Lösung ${qs(lost)} verloren: ${mainL} = ${rightS} ist für ${v} = ${qs(lost)} wahr (0 = 0).`;
    hint = `Darf man durch ${divisor} teilen? Prüfe, für welche Zahl ${divisor} 0 wird.`;
  }
  const opts = [...lines.map((_, i) => `Zeile ${i + 1}`), ...(level === 1 ? ["Alles richtig"] : [])];
  const lmOpts = shuffle(rng, ["L = { }", "L = ℚ", "L = {0}", ...(fall === 1 && x && x.n !== 0 ? [`L = {${qs(x)}}`] : [`L = {${qs(Q(pick(rng, [1, 2, 3, -1])))}}`])]);
  const lmRight = fall === 2 ? "L = ℚ" : fall === 0 ? "L = { }" : `L = {${qs(x!)}}`;
  const stepOne = hintChoice({ t: "choice", options: opts, answer: [err] }, (option) => {
    const i = opts.indexOf(option);
    if (option === "Alles richtig") return "Prüfe die Zeilen einzeln: Ist jede Umformung erlaubt und richtig gerechnet, und passt die Lösungsmenge zur Aussage davor?";
    if (level === 3) return i === 0
      ? "Zeile 1 ist nur eine andere Schreibweise der Gleichung – prüfe die Zeile mit dem Rechenbefehl dahinter."
      : `Prüfe Zeile ${i + 1}: Ist der Rechenbefehl hinter dieser Zeile erlaubt? Durch einen Term mit ${v} darf man nur teilen, wenn er sicher nicht 0 ist.`;
    if (i === 0) return "Zeile 1 ist die Aufgabe selbst – suche den Fehler in den folgenden Zeilen.";
    if (lines[i]?.startsWith("L =")) return "Prüfe, ob die Lösungsmenge in dieser Zeile zur Aussage davor passt.";
    return `Prüfe Zeile ${i + 1}: Folgt sie richtig aus der Zeile davor? Achte auf den Rechenbefehl dahinter und auf das Ergebnis.`;
  });
  const stepTwo = step("Gib die richtige Lösungsmenge an.", [text("Lösungsmenge: ", selH(lmOpts, lmOpts.indexOf(lmRight), (option) => option === "L = { }"
    ? "L = { } heißt: Keine Zahl erfüllt die Gleichung. Setze zur Probe eine Zahl in die ursprüngliche Gleichung ein."
    : option === "L = ℚ" ? "L = ℚ heißt: Jede Zahl erfüllt die Gleichung. Setze zur Probe eine Zahl in die ursprüngliche Gleichung ein."
      : `Setze ${fixMinus(option.replace(/^L = \{|\}$/g, ""))} in die ursprüngliche Gleichung ein: Stimmt das – und ist es die einzige Lösung?`))], "Löse die Gleichung aus Zeile 1 nur mit erlaubten Umformungen.", `${lmRight}; ${why}`);
  return {
    intro: [text(`${name} löst eine Gleichung:`), ...lines.map((l, i) => text(`(${i + 1})   ${l}`))],
    steps: [
      step(level === 1 ? "Welche Zeile ist falsch?" : "In welcher Zeile steckt der Fehler?", [stepOne], hint, why),
      okCase ? { ...stepTwo, showIf: { step: 0, equals: opts.map((_, i) => i).filter((i) => i !== err) } } : level === 1 ? { ...stepTwo, showIf: { step: 0, equals: opts.map((_, i) => i).filter((i) => i !== opts.length - 1) } } : stepTwo,
    ],
  };
}

// gleichung-schachteln --------------------------------------------------------------------------------

function schachtelBild(l: { boxes: number; sticks: number; order?: "bs" | "sb" }, r: { boxes: number; sticks: number; order?: "bs" | "sb" }): Content {
  const items: FigureItem[] = [];
  let x = 1;
  const group = (g: { boxes: number; sticks: number; order?: "bs" | "sb" }) => {
    const put = (what: "b" | "s") => {
      if (what === "b") for (let i = 0; i < g.boxes; i++) { items.push({ k: "polygon", points: [[x, 2.6], [x + 2.2, 2.6], [x + 2.2, 4], [x, 4]], fill: true }); x += 2.8; }
      else { for (let i = 0; i < g.sticks; i++) { items.push({ k: "segment", from: [x + 0.3, 4], to: [x + 0.3, 1.9] }, { k: "circle", center: [x + 0.3, 1.8], r: 0.2, color: "coral" }); x += 0.7; } x += 0.4; }
    };
    if (g.order === "sb") { put("s"); put("b"); } else { put("b"); put("s"); }
  };
  group(l);
  items.push({ k: "text", at: [x + 0.8, 3.2], text: "=" });
  x += 2.2;
  group(r);
  return { t: "figure", width: Math.round(x * 10) / 10, height: 5, items };
}

function gleichungSchachteln(level: Level, rng: Rng): Draft {
  const v = "x";
  const fall: Fall = level === 1 ? 1 : level === 2 ? (coin(rng, 0.7) ? 0 : 1) : pick(rng, [2, 2, 0, 1] as Fall[]);
  const s = retry(() => {
    const p = randInt(rng, 1, 3), a = randInt(rng, 0, 6);
    if (fall === 2) { const q1 = randInt(rng, 0, p), a1 = randInt(rng, 0, a); return { l: { boxes: p, sticks: a }, r: { boxes: p, sticks: a, order: "sb" as const }, split: [q1, a1] }; }
    if (fall === 0) { const b = randInt(rng, 0, 7); return b !== a ? { l: { boxes: p, sticks: a }, r: { boxes: p, sticks: b, order: coin(rng) ? "sb" as const : "bs" as const } } : null; }
    const q = randInt(rng, 0, 3), x = randInt(rng, 1, 6);
    if (q === p) return null;
    const b = (p - q) * x + a;
    if (b < 0 || b > 12) return null;
    return { l: { boxes: p, sticks: a }, r: { boxes: q, sticks: b }, x };
  });
  const flip = coin(rng, 0.3);
  const lg = flip ? s.r : s.l, rg = flip ? s.l : s.r;
  const P = (g: { boxes: number; sticks: number }) => [mo(g.boxes, v), mo(g.sticks)];
  const L = P(lg), R = P(rg);
  const intro: Content[] = [text("In jeder Schachtel liegen gleich viele Streichhölzer. Das Bild soll zeigen: Links liegen genauso viele Hölzer wie rechts."), schachtelBild(lg, rg)];
  const eqStep = step("Stelle die Gleichung auf. x ist die Anzahl der Hölzer in einer Schachtel.", [text(side(L, v), " = ", side(R, v))], `Zähle links und rechts getrennt: Wie viele volle Schachteln siehst du, wie viele einzelne Hölzer? Jede Schachtel steht für x.`, eqS({ l: collect(L), r: collect(R) }));
  if (level === 1) {
    return {
      intro,
      steps: [eqStep, step("Wie viele Hölzer liegen in einer Schachtel?", [text("Anzahl der Hölzer in einer Schachtel: ", num((s as { x: number }).x, { width: 2 }))], `Nimm auf beiden Seiten ${Math.min(lg.boxes, rg.boxes)} Schachteln weg. Zähle dann die Hölzer.`, reducedExpl(L, R, v, (s as { x: number }).x))],
    };
  }
  if (level === 2) {
    return {
      intro,
      steps: [eqStep, step("Wie viele Lösungen hat die Gleichung?", [choiceH(rng, ANZ[fall === 0 ? 0 : 1], ANZ.filter((a) => a !== ANZ[fall === 0 ? 0 : 1]).map((a): [string, string] => [a, a === ANZ[0] ? "Keine Lösung gäbe es, wenn nach dem Wegnehmen gleich vieler Schachteln links und rechts verschieden viele einzelne Hölzer bleiben." : a === ANZ[1] ? "Genau eine Lösung gibt es, wenn links und rechts verschieden viele Schachteln liegen." : "Unendlich viele Lösungen gibt es, wenn links und rechts gleich viele Schachteln und gleich viele Hölzer liegen."]))], `Nimm auf beiden Seiten ${Math.min(lg.boxes, rg.boxes)} Schachteln weg. Was bleibt übrig?`, fall === 0 ? `Gleich viele Schachteln, aber ${val(cst(L))} ≠ ${val(cst(R))} Hölzer – das stimmt für keine Anzahl.` : `Genau eine Lösung: ${reducedExpl(L, R, v, (s as { x: number }).x)}`)],
    };
  }
  const reasons = [
    "Gleich viele Schachteln, aber verschieden viele einzelne Hölzer – das passt für keine Anzahl.",
    "Nach dem Wegnehmen gleicher Schachteln und Hölzer bleibt genau eine passende Anzahl übrig.",
    "Auf beiden Seiten liegen gleich viele Schachteln und gleich viele Hölzer – das passt für jede Anzahl.",
  ];
  return {
    intro,
    steps: [
      eqStep,
      step("Wie viele Lösungen hat die Gleichung? Wähle die passende Begründung.", [choiceH(rng, `${ANZ[fall]}: ${reasons[fall]}`, [0, 1, 2].filter((f) => f !== fall).map((f): [string, string] => [`${ANZ[f]}: ${reasons[f]}`, `Zähle nach: Links liegen ${lg.boxes} Schachteln und ${lg.sticks} Hölzer, rechts ${rg.boxes} Schachteln und ${rg.sticks} Hölzer. Passt die Aussage dazu?`]).concat([[`${ANZ[fall]}: Weil links und rechts etwas liegt, gibt es immer eine Lösung.`, "Nicht allein die Gegenstände entscheiden: Vergleiche die Anzahl der Schachteln und der einzelnen Hölzer auf beiden Seiten."]]))], `Links liegen ${lg.boxes} ${lg.boxes === 1 ? "Schachtel" : "Schachteln"} und ${lg.sticks} Hölzer, rechts ${rg.boxes} ${rg.boxes === 1 ? "Schachtel" : "Schachteln"} und ${rg.sticks}. Vergleiche.`, reasons[fall]),
    ],
  };
}

// ===========================================================================
// Streifzug: Termjagd

const TJ_INTRO = "Termjagd: Du würfelst und setzt die Augenzahl für $x$ in deinen Term ein. Der Termwert sagt, wie viele Felder du ziehst – ist er negativ, geht es zurück.";

/** Erster Rechenschritt eines Termjagd-Terms nach dem Einsetzen; ein Ergebnis nur, wenn danach noch eine Rechnung folgt. */
function termjagdFirstStep(s: string, d: number): string {
  if (s.includes("x³")) return `Rechne zuerst die Hochzahl: ${d} · ${d} · ${d} = ${d ** 3}.`;
  if (s.includes("x²")) return `Rechne zuerst die Hochzahl: ${d} · ${d} = ${d * d}.`;
  const prod = s.match(/(\d)x/);
  if (prod) {
    const k = Number(prod[1]);
    const rest = s.replace(`${k}x`, "").replace(/[\s+−-]/g, "");
    return rest ? `Rechne zuerst ${k} · ${d} = ${k * d}.` : `Rechne das Produkt ${k} · ${d}.`;
  }
  if (/x\s*·\s*x/.test(s)) return `Rechne das Produkt ${d} · ${d}.`;
  return s.includes("−") ? "Rechne die Differenz." : "Rechne die Summe.";
}

function termjagdZug(level: Level, rng: Rng): Draft {
  const T = retry(() => {
    const c = randInt(rng, 1, 8);
    const pool: { s: string; f: (x: number) => number }[] = level === 1
      ? [{ s: `x + ${c}`, f: (x) => x + c }, { s: "2x", f: (x) => 2 * x }, { s: "3x", f: (x) => 3 * x }, { s: `2x + ${c}`, f: (x) => 2 * x + c }, { s: `${c + 1} + x`, f: (x) => c + 1 + x }]
      : level === 2
        ? [{ s: `x − ${c}`, f: (x) => x - c }, { s: `${c} − x`, f: (x) => c - x }, { s: `2x − ${c + 3}`, f: (x) => 2 * x - c - 3 }, { s: `${c + 6} − 3x`, f: (x) => c + 6 - 3 * x }, { s: `12 − x`, f: (x) => 12 - x }]
        : [{ s: `x² − ${c + 8}`, f: (x) => x * x - c - 8 }, { s: `${c + 15} − x²`, f: (x) => c + 15 - x * x }, { s: "x² − 3x", f: (x) => x * x - 3 * x }, { s: `x³ − ${10 * c}`, f: (x) => x * x * x - 10 * c }, { s: "x² − 2x", f: (x) => x * x - 2 * x }];
    const t = pick(rng, pool);
    const d = randInt(rng, 1, 6), pos = randInt(rng, 3, 40);
    const w = t.f(d);
    if (pos + w < 0 || pos + w > 80) return null;
    if (level > 1 && w >= 0 && coin(rng, 0.6)) return null;
    return { t, d, pos, w };
  });
  const substTerm = T.t.s.replace(/(\d)x/g, `$1 · ${T.d}`).replace(/x/g, `${T.d}`);
  return {
    intro: [text(TJ_INTRO)],
    steps: [{ ...step(
      `Du stehst auf Feld ${T.pos} und würfelst eine ${T.d}. Dein Term ist ${T.t.s}.`,
      [text("Zugweite: ", num(T.w, { width: 3, mistakes: level === 3 ? [{ value: T.t.f(T.d) + (T.t.s.includes("³") ? 3 * T.d - T.d ** 3 : 2 * T.d - T.d * T.d), message: `x² bedeutet x · x, x³ bedeutet x · x · x.` }] : [] }), " Felder"), text("Neues Feld: ", num(T.pos + T.w, { width: 3, mistakes: [{ value: T.pos - T.w, message: "Positive Zugweite heißt vorwärts, negative rückwärts." }] }))],
      level === 3 ? `Setze ${T.d} für x in ${T.t.s} ein und rechne zuerst die Hochzahl.` : `Setze ${T.d} für x in ${T.t.s} ein. Ist der Wert negativ, ziehst du zurück.`,
      `${T.t.s.replace(/(\d)x/g, `$1 · ${T.d}`).replace(/x/g, `${T.d}`)} = ${qs(Q(T.w))}; Feld ${T.pos} ${T.w < 0 ? "−" : "+"} ${Math.abs(T.w)} = ${T.pos + T.w}`,
    ), hintRetry: `Mit x = ${T.d} steht im Term ${substTerm}. ${termjagdFirstStep(T.t.s, T.d)}` }],
  };
}

function termjagdTermWaehlen(level: Level, rng: Rng): Draft {
  const pool = (c: number): { s: string; f: (x: number) => number }[] => [
    { s: `x + ${c}`, f: (x) => x + c }, { s: "2x", f: (x) => 2 * x }, { s: `3x − ${c}`, f: (x) => 3 * x - c }, { s: `${c + 6} − x`, f: (x) => c + 6 - x },
    { s: "x · x", f: (x) => x * x }, { s: `2x + ${c}`, f: (x) => 2 * x + c }, { s: `${2 * c + 4} − 2x`, f: (x) => 2 * c + 4 - 2 * x }, { s: `4x − ${c + 4}`, f: (x) => 4 * x - c - 4 },
  ];
  const n = level === 3 ? 3 : 2;
  const r = retry(() => {
    const terms = sample(rng, pool(randInt(rng, 1, 5)), n);
    const d = randInt(rng, 3, 12);
    const targets = level === 1 ? [d] : sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3).sort((a, b) => a - b);
    const hit = (t: { f: (x: number) => number }) => [1, 2, 3, 4, 5, 6].filter((x) => (level === 1 ? t.f(x) >= d : targets.includes(t.f(x)))).length;
    const counts = terms.map(hit);
    const best = Math.max(...counts);
    if (counts.filter((c) => c === best).length > 1 || best === 0 || (level > 1 && best < 2)) return null;
    if (level === 1 && best === 6) return null;
    return { terms, d, targets, counts, best: counts.indexOf(best) };
  });
  const L = ["A", "B", "C"];
  const head: Inline[][] = [["Augenzahl x"], ...r.terms.map((t, i) => [`Term ${L[i]}: ${t.s}`])];
  const rows: Inline[][][] = [1, 2, 3, 4, 5, 6].map((x) => [[String(x)], ...r.terms.map((t) => [num(t.f(x), { signed: true, width: 3 })])]);
  const goal = level === 1 ? `mindestens ${r.d} Felder weit ziehen` : `auf einem Sternfeld landen – die Sternfelder sind genau ${r.targets[0]}, ${r.targets[1]} oder ${r.targets[2]} Felder vor dir`;
  const firstSub = r.terms[0].s.replace(/(\d)x/g, "$1 · 1").replace(/x/g, "1");
  return {
    intro: [text(TJ_INTRO), text(`Du willst ${goal}. Du darfst vor dem Würfeln einen Term wählen.`)],
    steps: [
      { ...step("Berechne die Termwerte für alle Augenzahlen.", [table(head, rows)], `Trage für x die Zahlen 1 bis 6 ein. Beginne mit Term A: ${r.terms[0].s}.`, r.terms.map((t, i) => `${L[i]}: ${[1, 2, 3, 4, 5, 6].map((x) => qs(Q(t.f(x)))).join(", ")}`).join("; ")), hintRetry: `Beginne bei Term A mit x = 1: ${firstSub}. ${termjagdFirstStep(r.terms[0].s, 1)}` },
      step("Welcher Term ist günstiger?", [text("Günstiger ist ", selH(r.terms.map((_, i) => `Term ${L[i]}`), r.best, (_, i) => `Zähle in der Tabelle: Term ${L[i]} trifft bei ${r.counts[i]} von 6 Augenzahlen. Gibt es einen Term, der öfter trifft?`), ".")], level === 1 ? `Bei wie vielen Augenzahlen kommst du mindestens ${r.d} Felder weit? Zähle für jeden Term.` : `Bei wie vielen Augenzahlen ist der Termwert ${r.targets[0]}, ${r.targets[1]} oder ${r.targets[2]}? Zähle für jeden Term.`, r.terms.map((_, i) => `Term ${L[i]}: ${r.counts[i]} von 6 Augenzahlen`).join("; ")),
    ],
  };
}

function termjagdGleichungsfeld(level: Level, rng: Rng): Draft {
  const eqPool = (): { s: string; f: (x: number) => boolean }[] => {
    const S = () => randInt(rng, 1, 6);
    const a = randInt(rng, 2, 4), c = randInt(rng, 1, 9);
    if (level === 1) {
      const s1 = S(), s2 = S(), s3 = S(), s4 = S();
      return [
        { s: `${a} · x = ${a * s1}`, f: (x) => a * x === a * s1 }, { s: `x + ${c} = ${s2 + c}`, f: (x) => x + c === s2 + c },
        { s: `${a} · x = ${a * s3 + 1}`, f: (x) => a * x === a * s3 + 1 }, { s: `x + ${s4 + c} = ${2 * s4 + c}`.replace(/^x \+ (\d+) = (\d+)$/, `${s4 + c} + x = $2`), f: (x) => x + s4 + c === 2 * s4 + c },
      ];
    }
    if (level === 2) {
      const s1 = S(), s2 = S(), s3 = S();
      const rhs = (a - 1) * s3 - c;
      return [
        { s: `${a * s1 - c} = −${c} + ${a} · x`.replace(/^-/, "−"), f: (x) => a * s1 - c === -c + a * x },
        { s: `${c + a * 6} − ${a}x = ${c + a * 6 - a * s2}`, f: (x) => c + a * 6 - a * x === c + a * 6 - a * s2 },
        { s: `${a}x − ${c} = x${rhs === 0 ? "" : rhs > 0 ? ` + ${rhs}` : ` − ${-rhs}`}`, f: (x) => a * x - c === x + rhs },
        { s: `2x + ${c} = 2x + ${c + 1}`, f: () => false },
      ];
    }
    const p = randInt(rng, 1, 6), q = (p + randInt(rng, 1, 5) - 1) % 6 + 1, s1 = S(), t = randInt(rng, 2, 6);
    return [
      { s: `(x − ${p}) · (x − ${q}) = 0`, f: (x) => (x - p) * (x - q) === 0 }, { s: `x · x = ${s1 * s1}`, f: (x) => x * x === s1 * s1 },
      { s: `x · x = ${t}x`, f: (x) => x * x === t * x }, { s: `x · (x − ${p}) = 0`, f: (x) => x * (x - p) === 0 },
    ];
  };
  const r = retry(() => {
    const two = sample(rng, eqPool(), 2);
    const ok = [1, 2, 3, 4, 5, 6].filter((x) => two.some((e) => e.f(x)));
    return ok.length >= 1 && ok.length <= 4 && two[0].s !== two[1].s ? { two, ok } : null;
  });
  const opts = ["1", "2", "3", "4", "5", "6"];
  return {
    intro: [text(`Termjagd: Auf einem Gleichungsfeld musst du eine Augenzahl würfeln, die eine der beiden Gleichungen erfüllt:   $${r.two[0].s}$   oder   $${r.two[1].s}$`)],
    steps: [step(
      "Mit welchen Augenzahlen löst du das Gleichungsfeld? Wähle alle aus.",
      [hintChoice({ t: "choice", options: opts, answer: r.ok.map((x) => x - 1), multiple: true }, (option, right) => right
        ? `Setze ${option} in beide Gleichungen ein: Bei dieser Augenzahl wird eine der beiden Gleichungen wahr.`
        : `Setze ${option} in beide Gleichungen ein: Wird wirklich eine davon zu einer wahren Aussage?`)],
      `Prüfe zuerst $${r.two[0].s}$ für 1 bis 6. Eine Gleichung zu erfüllen reicht.`,
      r.two.map((e) => { const s2 = [1, 2, 3, 4, 5, 6].filter(e.f); return `${e.s}: ${s2.length ? s2.join(" und ") : "keine Augenzahl"}`; }).join("; "),
    )],
  };
}

// ===========================================================================
// 7.6 Mit Gleichungen modellieren

interface Modell { ctx: string; intro: string; vars: [string, string, string]; left: string; right: string; x: number; unit?: string }

function modellL1(rng: Rng): Modell {
  const k = randInt(rng, 0, 6);
  if (k === 0) { const g = pick(rng, [3.5, 4, 4.5]), p = pick(rng, [1.8, 2, 2.2, 2.5]), x = randInt(rng, 3, 15); const b = g + p * x; return { ctx: "taxi", intro: `Eine Taxifahrt kostet ${euro(g)} Grundpreis und ${euro(p)} je Kilometer. Lina bezahlt ${euro(b)}.`, vars: ["x: Länge der Fahrt in km", "x: Preis je Kilometer in €", "x: Fahrpreis in €"], left: pt([mo(g), mo(p, "x")]), right: dec(b), x }; }
  if (k === 1) { const n = randInt(rng, 3, 8), b = pick(rng, [1.5, 2, 2.5, 3]), x = pick(rng, [0.8, 0.9, 1.1, 1.2, 1.5, 1.8]); const t = n * x + b; return { ctx: "hefte", intro: `Ole kauft ${n} gleiche Hefte und einen Block für ${euro(b)}. Er bezahlt ${euro(t)}.`, vars: ["x: Preis eines Heftes in €", "x: Anzahl der Hefte", "x: Preis des Blocks in €"], left: pt([mo(n, "x"), mo(b)]), right: dec(t), x }; }
  if (k === 2) { const l = randInt(rng, 5, 15), x = randInt(rng, 2, l - 1); const u = 2 * l + 2 * x; return { ctx: "rechteck", intro: `Ein Rechteck ist ${l} cm lang. Sein Umfang beträgt ${u} cm.`, vars: ["x: Breite des Rechtecks in cm", "x: Anzahl der Ecken", "x: Flächeninhalt in cm²"], left: `2·${l}+2x`, right: String(u), x }; }
  if (k === 3) { const g = randInt(rng, 5, 12), p = pick(rng, [0.09, 0.1, 0.19, 0.2]), x = randInt(rng, 5, 40); const b = g + p * x; return { ctx: "handy", intro: `Ein Handytarif kostet ${euro(g)} im Monat. Jede SMS kostet ${euro(p)}. Die Rechnung beträgt ${euro(b)}.`, vars: ["x: Anzahl der SMS", "x: Preis einer SMS in €", "x: Rechnungsbetrag in €"], left: pt([mo(g), mo(p, "x")]), right: dec(b), x }; }
  if (k === 4) { const c = randInt(rng, 4, 10), x = randInt(rng, c / 2 + 1, 14); const u = 2 * x + c; return { ctx: "dreieck", intro: `Ein gleichschenkliges Dreieck hat eine ${c} cm lange Basis und einen Umfang von ${u} cm.`, vars: ["x: Länge eines Schenkels in cm", "x: Anzahl der Seiten", "x: Flächeninhalt in cm²"], left: `2x+${c}`, right: String(u), x }; }
  if (k === 5) { const e = pick(rng, [6, 7, 8, 9]), f = pick(rng, [10, 12, 15]), x = randInt(rng, 8, 28); const t = e * x + f; return { ctx: "kletterhalle", intro: `Eine Klasse geht in die Kletterhalle. Jedes Kind zahlt ${e} € Eintritt, dazu kommen einmal ${f} € für die Einweisung. Insgesamt kostet es ${t} €.`, vars: ["x: Anzahl der Kinder", "x: Eintritt pro Kind in €", "x: Gesamtkosten in €"], left: `${e}x+${f}`, right: String(t), x }; }
  const sv = randInt(rng, 10, 60), w = pick(rng, [3, 4, 5, 6, 7.5]), x = randInt(rng, 4, 16); const z = sv + w * x;
  return { ctx: "sparen", intro: `Mia hat ${sv} € gespart. Sie legt jede Woche ${euro(w)} dazu, bis sie ${euro(z)} für ein Skateboard hat.`, vars: ["x: Anzahl der Wochen", "x: Betrag pro Woche in €", "x: Preis des Skateboards in €"], left: pt([mo(sv), mo(w, "x")]), right: dec(z), x };
}

function modellL2(rng: Rng): Modell {
  const k = randInt(rng, 0, 5);
  if (k === 0) { const d = pick(rng, [2, 3, 5]), x = randInt(rng, 10, 25); const t = 5 * x + 10 * d; return { ctx: "laufen", intro: `Finn trainiert für einen Lauf. An fünf Tagen läuft er jeden Tag ${d} Minuten länger als am Vortag. Insgesamt läuft er ${t} Minuten.`, vars: ["x: Laufzeit am ersten Tag in Minuten", "x: Anzahl der Trainingstage", "x: Gesamtlaufzeit in Minuten"], left: `x+(x+${d})+(x+${2 * d})+(x+${3 * d})+(x+${4 * d})`, right: String(t), x }; }
  if (k === 1) { const x = randInt(rng, 12, 60); return { ctx: "zahlen", intro: `Drei aufeinanderfolgende natürliche Zahlen haben die Summe ${3 * x + 3}.`, vars: ["x: kleinste der drei Zahlen", "x: Anzahl der Zahlen", "x: Summe der drei Zahlen"], left: "x+(x+1)+(x+2)", right: String(3 * x + 3), x }; }
  if (k === 2) { const m = randInt(rng, 5, 15), x = randInt(rng, 12, 40); const t = 4 * x + m; return { ctx: "buch", intro: `Hanna liest an drei Tagen ein Buch. Am zweiten Tag liest sie doppelt so viele Seiten wie am ersten, am dritten ${m} Seiten mehr als am ersten. Insgesamt sind es ${t} Seiten.`, vars: ["x: Seiten am ersten Tag", "x: Anzahl der Lesetage", "x: Seiten insgesamt"], left: `x+2x+(x+${m})`, right: String(t), x }; }
  if (k === 3) { const a = randInt(rng, 2, 6), x = randInt(rng, a + 2, 15); const u = 4 * x + a; return { ctx: "dreieck", intro: `Bei einem Dreieck ist die zweite Seite ${a} cm länger als die erste, die dritte doppelt so lang wie die erste. Der Umfang beträgt ${u} cm.`, vars: ["x: Länge der ersten Seite in cm", "x: Anzahl der Seiten", "x: Umfang in cm"], left: `x+(x+${a})+2x`, right: String(u), x }; }
  if (k === 5) { const m = pick(rng, [4, 6, 9, 12]), x = randInt(rng, 10, 30); const t = 4 * x + m; return { ctx: "umzug", intro: `Beim Umzug packt Nele an drei Tagen Kartons. Am zweiten Tag schafft sie doppelt so viele Kartons wie am ersten, am dritten ${m} Kartons mehr als am ersten. Insgesamt sind es ${t} Kartons.`, vars: ["x: Kartons am ersten Tag", "x: Anzahl der Umzugstage", "x: Kartons insgesamt"], left: `x+2x+(x+${m})`, right: String(t), x }; }
  const m = pick(rng, [5, 8, 10]), x = randInt(rng, 10, 30); const t = 4 * x + m;
  return { ctx: "taschengeld", intro: `Jonas spart drei Monate lang. Im zweiten Monat spart er ${m} € mehr als im ersten, im dritten doppelt so viel wie im ersten. Zusammen sind es ${t} €.`, vars: ["x: Betrag im ersten Monat in €", "x: Anzahl der Monate", "x: gesamter Betrag in €"], left: `x+(x+${m})+2x`, right: String(t), x };
}

function modellL3(rng: Rng): Modell & { fr: [number, number][]; rest: number } {
  const sets: [number, number][][] = [[[1, 4], [1, 3], [2, 5]], [[1, 2], [1, 3]], [[1, 3], [1, 4]], [[2, 5], [1, 4]], [[1, 2], [1, 5]], [[1, 3], [1, 6], [1, 4]], [[1, 2], [1, 4], [1, 8]]];
  const fr = pick(rng, sets);
  const L = fr.reduce((m, [, d]) => lcm(m, d), 1);
  const sumN = fr.reduce((s2, [n, d]) => s2 + (n * L) / d, 0);
  const k = randInt(rng, 2, 4);
  const x = L * k;
  const rest = (L - sumN) * k;
  const fs = (i: number) => `${fr[i][0]}/${fr[i][1]}`;
  const ctxs = [
    { ctx: "radtour", intro: () => `Bei einer Radtour fährt eine Gruppe ${fr.map((_, i) => `am ${i + 1}. Tag ${fs(i)} der Strecke`).join(", ")}. Übrig bleiben ${rest} km.`, vars: ["x: Länge der ganzen Strecke in km", "x: Anzahl der Tage", "x: Reststrecke in km"] as [string, string, string] },
    { ctx: "taschengeld", intro: () => `Ella gibt von ihrem Taschengeld ${fr.map((_, i) => fs(i)).join(", ").replace(/, ([^,]*)$/, " und $1")} aus. Es bleiben ${rest} € übrig.`, vars: ["x: Taschengeld insgesamt in €", "x: Betrag, der übrig bleibt, in €", "x: Anzahl der Einkäufe"] as [string, string, string] },
    { ctx: "schulweg", intro: () => `Von einer Klasse kommen ${fr.map((_, i) => `${fs(i)} der Kinder ${["mit dem Rad", "mit dem Bus", "mit dem Auto"][i]}`).join(", ")}. Die übrigen ${rest} Kinder kommen zu Fuß.`, vars: ["x: Anzahl aller Kinder der Klasse", "x: Anzahl der Kinder, die zu Fuß kommen", "x: Länge des Schulwegs in km"] as [string, string, string] },
  ];
  ctxs.push(
    { ctx: "wanderung", intro: () => `Auf einer Harzwanderung schafft die Klasse bis zur Mittagspause ${fs(0)} der Strecke${fr.length > 1 ? `, bis zum Kaffee weitere ${fr.slice(1).map((_, i) => fs(i + 1)).join(" und ")}` : ""}. Dann sind es noch ${rest} km.`, vars: ["x: Länge der ganzen Wanderung in km", "x: Dauer der Wanderung in Stunden", "x: restliche Strecke in km"] as [string, string, string] },
    { ctx: "garten", intro: () => `Im Schulgarten sind ${fr.map((_, i) => `${fs(i)} der Fläche ${["Gemüsebeete", "Blumenbeete", "Kräuterbeete"][i]}`).join(", ")}. Die restlichen ${rest} m² sind Rasen.`, vars: ["x: Fläche des ganzen Gartens in m²", "x: Fläche des Rasens in m²", "x: Anzahl der Beete"] as [string, string, string] },
    { ctx: "buecher", intro: () => `In einer Bibliothek sind ${fr.map((_, i) => `${fs(i)} der Bücher ${["Romane", "Sachbücher", "Krimis"][i]}`).join(", ")}. Die restlichen ${rest} Bücher sind Bildbände.`, vars: ["x: Anzahl aller Bücher", "x: Anzahl der Bildbände", "x: Anzahl der Regale"] as [string, string, string] },
  );
  const c = pick(rng, ctxs.filter((q) => q.ctx !== "schulweg" || x <= 32));
  return { ctx: c.ctx, intro: c.intro(), vars: c.vars, left: fr.map(([n, d]) => `${n === 1 ? "" : n}x/${d}`).join("+") + `+${rest}`, right: "x", x, fr, rest };
}

/**
 * Streckenbalken zu „Anteile und Rest“ (F075/F076): ein Balken für das Ganze, je Anteil ein Abschnitt, der Rest offen mit
 * seiner Größe. Das Ganze steht nur als Klammer ohne x darunter – sonst wäre die Gleichung im Bild schon gelöst.
 */
const MODELL_BAR: Record<string, { unit: string; names: string[]; rest: string; whole: string }> = {
  radtour: { unit: "km", names: ["1. Tag", "2. Tag", "3. Tag"], rest: "Rest", whole: "ganze Strecke" },
  taschengeld: { unit: "€", names: [], rest: "Rest", whole: "ganzes Taschengeld" },
  schulweg: { unit: "Kinder", names: ["Rad", "Bus", "Auto"], rest: "zu Fuß", whole: "alle Kinder" },
  wanderung: { unit: "km", names: ["Mittag", "Kaffee"], rest: "Rest", whole: "ganze Wanderung" },
  garten: { unit: "m²", names: ["Gemüse", "Blumen", "Kräuter"], rest: "Rasen", whole: "ganzer Garten" },
  buecher: { unit: "Bücher", names: ["Romane", "Sachbücher", "Krimis"], rest: "Bildbände", whole: "alle Bücher" },
};
const MODELL_COLORS = ["green", "yellow", "blue"] as const;
function modellBar(ctx: string, fr: [number, number][], rest: number): Content[] {
  const c = MODELL_BAR[ctx];
  if (!c) return [];
  const L = fr.reduce((acc, [, d]) => lcm(acc, d), 1);
  const used = fr.reduce((sum, [n, d]) => sum + (n * L) / d, 0);
  // Wanderung mit drei Anteilen: die Namen der Etappen stehen je nach Fassung verschieden im Text – dann ohne Namen
  const names = ctx === "wanderung" && fr.length > 2 ? [] : c.names;
  const amount = `${rest} ${c.unit}`;
  const wide = (L - used) / L >= 0.12;
  return [keyless({ t: "share", shape: "bar", wholes: [{ total: L, braces: [{ label: c.whole, side: "bottom" }], segs: [
    ...fr.map(([n, d], i) => ({ n: (n * L) / d, color: MODELL_COLORS[i], text: `${n}/${d}`, ...(names[i] ? { label: names[i] } : {}) })),
    { n: L - used, open: true, ...(wide ? { text: amount, label: c.rest } : { label: `${c.rest}: ${amount}` }) },
  ] }] })];
}

const fr0 = (M: Modell) => { const f = (M as { fr?: [number, number][] }).fr![0]; return `${f[0]}/${f[1]}`; };
const fr0t = (M: Modell) => { const f = (M as { fr?: [number, number][] }).fr![0]; return `${f[0] === 1 ? "" : f[0]}x/${f[1]}`; };

function modellGleichungAufstellen(level: Level, rng: Rng): Draft {
  const M = level === 1 ? modellL1(rng) : level === 2 ? modellL2(rng) : modellL3(rng);
  const mis = level === 3 ? [{ term: M.left.replace(/\+\d+$/, ""), message: "Der Rest fehlt noch: Alle Teile zusammen ergeben die ganze Menge." }] : level === 2 ? [{ term: M.left.replace(/\(x\+\d+\)/g, "x"), message: "Beachte, um wie viel die anderen Werte größer sind." }] : [];
  const introParts: Inline[] = M.intro.split(/(\d+\/\d+)/).map((part) => { const m2 = /^(\d+)\/(\d+)$/.exec(part); return m2 ? { frac: { num: Number(m2[1]), den: Number(m2[2]) } } : part; }).filter((part) => part !== "");
  return {
    context: "modell: " + M.ctx,
    intro: [{ t: "text", parts: introParts }, ...(level === 3 ? modellBar(M.ctx, (M as { fr?: [number, number][] }).fr ?? [], (M as { rest?: number }).rest ?? 0) : [])],
    steps: [
      step("Wofür steht die Variable x sinnvollerweise?", [choiceH(rng, M.vars[0], M.vars.slice(1).map((w): [string, string] => [w, `Prüfe: Ist „${w.replace(/^x: /, "")}“ im Text schon bekannt, oder wird danach gefragt? Die Variable steht für die unbekannte, gesuchte Größe.`]))], level === 3 ? `Im Text sind Anteile wie ${fr0(M)} angegeben: Welche Größe ist noch unbekannt?` : `Im Text stehen die Gesamtgröße ${M.right} und Angaben zu den einzelnen Teilen. Welche Größe ist noch unbekannt?`, M.vars[0]),
      step(`Stelle die Gleichung auf (${M.vars[0]}).`, [text(tg(M.left, { vars: ["x"], width: 12, ...(level === 3 ? { fraction: true } : {}), mistakes: mis }), ` = ${M.right}`)], level === 3 ? `Die Teile und der Rest ergeben zusammen die ganze Menge x${(M as { fr?: [number, number][] }).fr ? `; ${fr0t(M)} ist ${fr0(M)} von x` : ""}. Wie schreibst du das als Term?` : `Die rechte Seite ist ${M.right}. Drücke jeden Teil mit x aus und addiere.`, `${formatEq(M.left).replace(/x\/(\d)/g, "x/$1")} = ${M.right} (${M.vars[0]}), also x = ${M.x}`),
    ],
  };
}

// modell-loesung-deuten -----------------------------------------------------------------------

const RUNDEN = ["muss man aufrunden", "muss man abrunden", "ist hier nicht sinnvoll"];
const WHY_WRONG = ["Kommazahlen sind nie erlaubt – man muss immer runden.", "Man rundet immer auf, damit es sicher reicht.", "Die Gleichung ist falsch, weil die Lösung keine ganze Zahl ist."];

function modellLoesungDeuten(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const name = pick(rng, ["Marla", "Lina", "Karla", "Emil"]);
    const r = retry(() => {
      const k = randInt(rng, 0, 5);
      if (k === 0) { const w = pick(rng, [4, 5, 8]), p = randInt(rng, 30, 90); const x = p / w; if (Number.isInteger(x) || !isInt(mul(Q(p, w), Q(100)))) return null; const c = Math.floor(x) + pick(rng, [0, 1]); return { ctx: "sparen", intro: `${name} spart jede Woche ${w} € für Kopfhörer, die ${p} € kosten. ${name} sagt: „Nach ${c} Wochen habe ich genug Geld.“`, eq: `${w}x = ${p}`, x, ok: c >= x, why: `Nach ${c} Wochen hat ${name} ${w * c} €, gebraucht werden ${p} €.` }; }
      if (k === 1) { const p = pick(rng, [0.08, 0.05, 0.04]), g = pick(rng, [10, 12, 15]); const x = g / p; const c = pick(rng, [2, 3, 4, 5]); return { ctx: "prepaid", intro: `${name} hat ${g} € Guthaben. Eine Gesprächsminute kostet ${euro(p)}. ${name} sagt: „Damit kann ich über ${c} Stunden telefonieren.“`, eq: `${dec(p)}x = ${g}`, x, ok: x > 60 * c, why: `${qs(qn(x))} Minuten sind ${x > 60 * c ? "mehr" : "weniger"} als ${c} · 60 = ${60 * c} Minuten.` }; }
      if (k === 2) { const l = pick(rng, [20, 24, 30]), r2 = pick(rng, [1.5, 2, 2.5, 4]); const x = l / r2; if (!isInt(mul(qn(x), Q(10)))) return null; const c = Math.round(x) + pick(rng, [-2, 1, 2]); return { ctx: "kerze", intro: `Eine Kerze ist ${l} cm lang und brennt pro Stunde ${dec(r2)} cm ab. ${name} sagt: „Die Kerze brennt länger als ${c} Stunden.“`, eq: `${dec(r2)}x = ${l}`, x, ok: x > c, why: `Die Kerze brennt ${qs(qn(x))} Stunden.` }; }
      if (k === 3) { const v = pick(rng, [3, 4, 5]), d = randInt(rng, 9, 22); const x = d / v; if (!isInt(mul(qn(x), Q(100))) || Number.isInteger(x)) return null; const c = Math.ceil(x) + pick(rng, [-1, 0]);
        return { ctx: "wandern", intro: `Eine Wandergruppe geht ${v} km pro Stunde. Die Strecke ist ${d} km lang. ${name} sagt: „Spätestens in ${c} Stunden sind wir am Ziel.“`, eq: `${v}x = ${d}`, x, ok: c >= x, why: `Die Gruppe braucht ${qs(qn(x))} Stunden, also reicht es spätestens in ${c} Stunden.` }; }
      if (k === 4) { const p = pick(rng, [4, 6, 8]), x = pick(rng, [3.5, 4.5, 5.5, 6.5, 7.5]), t = p * x; const c = Math.floor(x) + pick(rng, [0, 1]); return { ctx: "aufsatz", intro: `${name} liest jeden Tag ${p} Seiten. Das Buch hat ${t} Seiten. ${name} sagt: „Nach ${c} Tagen habe ich das Buch geschafft.“`, eq: `${p}x = ${t}`, x, ok: c >= x, why: `Nach ${c} Tagen hat ${name} ${p * c} Seiten gelesen, das Buch hat ${t} Seiten.` }; }
      const d = pick(rng, [4, 6, 8]), x = pick(rng, [12.5, 15.5, 20.5]), f = d * x; const c = Math.ceil(x) + pick(rng, [-1, 0]);
      return { ctx: "regen", intro: `In ein Fass fließen pro Stunde ${d} ℓ Regenwasser. Das Fass fasst ${f} ℓ. ${name} sagt: „Spätestens nach ${c} Stunden ist das Fass voll.“`, eq: `${d}x = ${f}`, x, ok: c >= x, why: `Das Fass ist nach ${qs(qn(x))} Stunden voll, also spätestens nach ${c} Stunden.` };
    });
    const [eqL, eqR] = r.eq.split(" = ");
    const solveRetry = `Teile zuerst ${eqR} : ${eqL.replace(/x$/, "")}. Rechne dann aus.`;
    return {
      context: "deuten: " + r.ctx,
      intro: [text(r.intro)],
      steps: [
        { ...step(`Löse die Gleichung $${r.eq}$.`, [eqChain(r.eq, level, [text("x = ", num(val(qn(r.x)), { decimal: true, width: 5 }))], { decimals: true })], `Teile in ${r.eq} beide Seiten durch die Zahl vor x. Die Lösung trägt die Einheit aus der Aufgabe.`, `x = ${qs(qn(r.x))}`), hintRetry: solveRetry },
        step(`Hat ${name} recht?`, [text(`${gen(name)} Behauptung `, selH(["stimmt", "stimmt nicht"], r.ok ? 0 : 1, () => `Vergleiche die Lösung x = ${qs(qn(r.x))} mit der Zahl in der Behauptung – beide müssen in derselben Einheit stehen.`), ".")], `Vergleiche die Lösung von ${r.eq} mit der Zahl in ${name}s Behauptung. Achte auf die Einheit.`, r.why),
      ],
    };
  }
  const notSens = level === 2 && coin(rng, 0.5);
  if (notSens) {
    const r = retry(() => {
      const k = randInt(rng, 0, 2);
      if (k === 0) { const s0 = randInt(rng, 55, 90), w = pick(rng, [2, 3, 4, 5]), z = s0 - w * randInt(rng, 2, 6); return { ctx: "sparen", intro: `Mia hat ${s0} € und legt jede Woche ${w} € dazu. Nach wie vielen Wochen hat sie ${z} €?`, eq: `${s0} + ${w}x = ${z}`, x: (z - s0) / w, why: "Eine negative Anzahl von Wochen ist nicht sinnvoll: Mia hat schon jetzt mehr als " + z + " €." }; }
      if (k === 1) { const e = pick(rng, [4, 6, 8]), g = pick(rng, [5, 10]), t = g + e * randInt(rng, 5, 12) + e / 2; return { ctx: "eintritt", intro: `Eine Gruppe zahlt ${g} € Grundgebühr und ${e} € je Kind. Insgesamt wurden ${t} € bezahlt. Wie viele Kinder waren es?`, eq: `${g} + ${e}x = ${t}`, x: (t - g) / e, why: "Eine halbe Anzahl Kinder gibt es nicht – mit diesen Angaben stimmt etwas nicht." }; }
      const v0 = randInt(rng, 60, 120), d = pick(rng, [4, 5, 6]), z = v0 + d * randInt(rng, 2, 5); return { ctx: "tank", intro: `In einem Regenfass sind ${v0} ℓ Wasser. Jeden Tag werden ${d} ℓ zum Gießen entnommen. Nach wie vielen Tagen sind noch ${z} ℓ im Fass?`, eq: `${v0} − ${d}x = ${z}`, x: (v0 - z) / d, why: `Eine negative Anzahl von Tagen ist nicht sinnvoll: Im Fass sind schon jetzt weniger als ${z} ℓ.` };
    });
    return {
      context: "deuten: " + r.ctx,
      intro: [text(r.intro), text(`Gleichung: $${r.eq}$, Lösung: x = ${qs(qn(r.x))}`)],
      steps: [
        step("Wie gehst du mit der Lösung um?", [text("Die Lösung ", selH(RUNDEN, 2, () => `Prüfe, ob x = ${qs(qn(r.x))} zur Situation passt: Kann man diese Zahl überhaupt sinnvoll runden und damit antworten?`), ".")], `Passt x = ${qs(qn(r.x))} zu dem, was gezählt wird? Prüfe, ob diese Zahl als Anzahl vorkommen kann.`, r.why),
        step("Warum ist die Lösung nicht sinnvoll?", [choiceH(rng, r.why, WHY_WRONG.map((w, i): [string, string] => [w, i === 0 ? "Kommazahlen sind oft erlaubt (z. B. bei Preisen). Es kommt auf die Situation an." : i === 1 ? "Nicht immer wird aufgerundet – es hängt davon ab, was gezählt wird." : "Die Gleichung ist richtig aufgestellt. Die Lösung passt nur nicht zur Situation – prüfe, was x bedeutet."]))], `Was bedeutet x = ${qs(qn(r.x))} in der Sachsituation? Kann diese Zahl als Anzahl vorkommen?`, r.why),
      ],
    };
  }
  const up = coin(rng, level === 1 ? 0.7 : 0.5);
  const r = retry(() => {
    if (up) {
      const k = randInt(rng, 0, 4);
      const list = [
        { ctx: "bus", cap: 50, what: "Busse", q: (n: number) => `Für den Wandertag fahren ${n} Personen mit Bussen. In einen Bus passen 50 Personen. Wie viele Busse werden mindestens gebraucht?` },
        { ctx: "zelte", cap: 4, what: "Zelte", q: (n: number) => `Im Zeltlager schlafen ${n} Kinder, in jedes Zelt passen 4. Wie viele Zelte werden mindestens gebraucht?` },
        { ctx: "tische", cap: 8, what: "Tische", q: (n: number) => `Zum Schulfest kommen ${n} Gäste. An einen Tisch passen 8 Personen. Wie viele Tische werden mindestens gebraucht?` },
        { ctx: "farbe", cap: 20, what: "Eimer", q: (n: number) => `Eine Wand ist ${n} m² groß. Ein Eimer Farbe reicht für 20 m². Wie viele Eimer müssen mindestens gekauft werden?` },
        { ctx: "aufzug", cap: 8, what: "Fahrten", q: (n: number) => `${n} Personen wollen mit dem Aufzug nach oben. Er nimmt 8 Personen mit. Wie viele Fahrten sind mindestens nötig?` },
      ];
      const c = list[k];
      const n = c.cap * randInt(rng, 2, 9) + randInt(rng, 1, c.cap - 1);
      const x = n / c.cap;
      if (!isInt(mul(Q(n, c.cap), Q(100)))) return null;
      return { ctx: c.ctx, intro: c.q(n), eq: `${c.cap}x = ${n}`, x, ans: Math.ceil(x), idx: 0, what: c.what, why: `${Math.floor(x)} ${c.what} reichen nicht, also aufrunden: ${Math.ceil(x)}.` };
    }
    const k = randInt(rng, 0, 3);
    const list = [
      { ctx: "kino", p: pick(rng, [7.5, 8, 6.5, 9]), what: "Karten", q: (g: number, p: number) => `Emma hat ${g} € und kauft Kinokarten zu je ${euro(p)}. Wie viele Karten kann sie höchstens kaufen?` },
      { ctx: "regal", p: pick(rng, [40, 60, 80]), what: "Bretter", q: (g: number, p: number) => `Ein Holzbrett ist ${g} cm lang. Daraus werden Regalbretter mit je ${p} cm Länge gesägt. Wie viele Bretter bekommt man höchstens?` },
      { ctx: "busfahrt", p: pick(rng, [2.5, 2, 1.5]), what: "Fahrten", q: (g: number, p: number) => `Auf Pauls Buskarte sind ${g} € Guthaben. Eine Fahrt kostet ${euro(p)}. Wie viele Fahrten kann er höchstens machen?` },
      { ctx: "blumen", p: pick(rng, [1.5, 2, 2.5]), what: "Blumen", q: (g: number, p: number) => `Für ein Geschenk sind ${g} € da. Eine Blume kostet ${euro(p)}. Wie viele Blumen kann man höchstens kaufen?` },
    ];
    const c = list[k];
    const g = Math.round(c.p * randInt(rng, 3, 9) + pick(rng, [0.5, 1, 1.5, 0.25, 0.75]) * c.p) + (c.ctx === "regal" ? randInt(rng, 5, 30) : 0);
    const x = g / c.p;
    if (Number.isInteger(x) || !isInt(mul(qn(x), Q(100)))) return null;
    return { ctx: c.ctx, intro: c.q(g, c.p), eq: `${dec(c.p)}x = ${g}`, x, ans: Math.floor(x), idx: 1, what: c.what, why: `Für ${Math.ceil(x)} ${c.what} reicht es nicht, also abrunden: ${Math.floor(x)}.` };
  });
  return {
    context: "deuten: " + r.ctx,
    intro: [text(r.intro), text(`Gleichung: $${r.eq}$, Lösung: x = ${qs(qn(r.x))}`)],
    steps: [
      step("Wie gehst du mit der Lösung um?", [text("Die Lösung ", selH(RUNDEN, r.idx, (_, i) => i === 2 ? "Die Lösung ist hier sinnvoll – sie muss nur zur Frage passend gerundet werden." : i === 0 ? `Prüfe: Reicht es noch für ${Math.ceil(r.x)} ${r.what}?` : `Prüfe: Reichen ${Math.floor(r.x)} ${r.what} für alle?`), ".")], up ? `Reichen ${Math.floor(r.x)} ${r.what} für alle?` : `Sind ${Math.ceil(r.x)} ${r.what} zu viele?`, r.why),
      step("Beantworte die Frage.", [text("Antwort: ", num(r.ans, { width: 3, mistakes: [{ value: r.idx === 0 ? Math.floor(r.x) : Math.ceil(r.x), message: r.idx === 0 ? "Dann reicht es nicht für alle." : "Dafür reicht es nicht mehr.", why: r.why }] }), ` ${r.what}`)], `Vergleiche ${Math.floor(r.x)} und ${Math.ceil(r.x)} ${r.what}: Welche Zahl passt zur Frage?`, `${r.ans} ${r.what}`),
    ],
  };
}

// modell-tarifvergleich -------------------------------------------------------------------------

function tarif(rng: Rng, allowFrac: boolean) {
  return retry(() => {
    const k = randInt(rng, 0, 5);
    const T = [
      { ctx: "mietwagen", unit: "km", per: "km", what: "gefahrenen Kilometer", dat: "gefahrenen Kilometern", names: ["Autovermietung A", "Autovermietung B"], aA: randInt(rng, 40, 70), bA: pick(rng, [0.2, 0.3, 0.4]), aB: randInt(rng, 20, 45), bB: pick(rng, [0.5, 0.6, 0.7]) },
      { ctx: "handy", unit: "Minuten", per: "Minute", what: "Gesprächsminuten", dat: "Gesprächsminuten", names: ["Tarif A", "Tarif B"], aA: randInt(rng, 8, 15), bA: pick(rng, [0.02, 0.03, 0.05]), aB: randInt(rng, 2, 6), bB: pick(rng, [0.09, 0.1, 0.12]) },
      { ctx: "fitness", unit: "Besuche", per: "Besuch", what: "Besuche im Monat", dat: "Besuchen im Monat", names: ["Monatsabo", "Einzelkarten"], aA: randInt(rng, 20, 35), bA: pick(rng, [0, 1, 2]), aB: 0, bB: pick(rng, [5, 6, 7, 8]) },
      { ctx: "radverleih", unit: "Stunden", per: "Stunde", what: "Leihstunden", dat: "Leihstunden", names: ["Verleih A", "Verleih B"], aA: randInt(rng, 8, 15), bA: pick(rng, [1, 1.5, 2]), aB: randInt(rng, 0, 4), bB: pick(rng, [3, 3.5, 4]) },
      { ctx: "schwimmbad", unit: "Besuche", per: "Besuch", what: "Besuche", dat: "Besuchen", names: ["Saisonkarte", "Einzeleintritt"], aA: randInt(rng, 40, 70), bA: pick(rng, [0, 1]), aB: 0, bB: pick(rng, [3.5, 4, 4.5, 5]) },
      { ctx: "strom", unit: "Kilowattstunden", per: "Kilowattstunde", what: "Kilowattstunden", dat: "Kilowattstunden", names: ["Tarif A", "Tarif B"], aA: randInt(rng, 30, 60), bA: pick(rng, [0.2, 0.25, 0.3]), aB: randInt(rng, 5, 20), bB: pick(rng, [0.4, 0.45, 0.5]) },
    ][k];
    const x = (T.aA - T.aB) / (T.bB - T.bA);
    const xr = Math.round(x * 1e6) / 1e6;
    if (x < 3 || x > 400) return null;
    if (!Number.isInteger(xr) && !(allowFrac && Number.isInteger(xr * 2))) return null;
    // Angebot mit hoher Grundgebühr zufällig als erstes oder zweites
    const hiFirst = coin(rng);
    const generic = /A$/.test(T.names[0]);
    const nameHi = generic ? T.names[hiFirst ? 0 : 1] : T.names[0];
    const nameLo = generic ? T.names[hiFirst ? 1 : 0] : T.names[1];
    return { ...T, x: xr, hiFirst, nameHi, nameLo, cost: Math.round((T.aA + T.bA * xr) * 100) / 100 };
  });
}

const tS = (a: number, b: number) => ps([mo(a), mo(b, "x")]);
const tT = (a: number, b: number) => pt([mo(a), mo(b, "x")]);

function modellTarifvergleich(level: Level, rng: Rng): Draft {
  const T = tarif(rng, level === 3);
  const desc = (name: string, a: number, b: number) => `${name}: ${!b ? `${euro(a)} pauschal` : !a ? `${euro(b)} je ${T.per}` : `${euro(a)} Grundgebühr und ${euro(b)} je ${T.per}`}.`;
  const offers = [{ name: T.nameHi, a: T.aA, b: T.bA }, { name: T.nameLo, a: T.aB, b: T.bB }];
  const shown = T.hiFirst ? offers : [offers[1], offers[0]];
  const intro: Content[] = shown.map((o) => text(desc(o.name, o.a, o.b)));
  const [o1, o2] = shown;
  const loBase = Math.min(o1.a, o2.a), bLo = Math.min(o1.b, o2.b);
  const solve = { ...step(
    "Bei wie vielen " + T.dat + " kosten beide gleich viel? (x in " + T.unit + ", Kosten in €)",
    [text(`$${tS(o1.a, o1.b)} = ${tS(o2.a, o2.b)}$   →   x = `, num(T.x, { width: 4, decimal: !Number.isInteger(T.x) })), text("Dann kosten beide ", num(T.cost, { money: true, width: 5 }), " €.")],
    `Löse $${tS(o1.a, o1.b)} = ${tS(o2.a, o2.b)}$ nach x auf: Sortiere zuerst die x-Glieder auf eine Seite und die Zahlen auf die andere, falls das noch nicht so steht. Durch welche Zahl musst du am Ende teilen?`,
    `${dec(T.bB - T.bA)}x = ${dec(T.aA - T.aB)} (x in ${T.unit}, Beträge in €), x = ${dec(T.x)}; Kosten: ${tS(T.aA, T.bA).replace("x", ` · ${dec(T.x)}`)} = ${euro(T.cost)}`,
  ), hintRetry: bLo > 0 ? `Ziehe auf beiden Seiten das kleinere x-Glied ab, also ${dec(bLo)}x. Dann stehen die x-Glieder auf einer Seite.` : loBase > 0 ? `Ziehe auf beiden Seiten die kleinere Zahl ab, also ${dec(loBase)}. Dann bleibt auf einer Seite nur das x-Glied.` : `Teile beide Seiten durch ${dec(Math.max(o1.b, o2.b))}.` };
  if (level === 1) return { context: "tarif: " + T.ctx, intro: [...intro, text(`x = Anzahl der ${T.what} (x in ${T.unit}, Kosten in €). Kosten: ${o1.name}: $${tS(o1.a, o1.b)}$, ${o2.name}: $${tS(o2.a, o2.b)}$`)], steps: [solve] };
  const setup = step(
    `Stelle für beide Angebote einen Kostenterm auf (x = Anzahl der ${T.what}, x in ${T.unit}, Kosten in €).`,
    shown.map((o) => text(`${o.name}: `, tg(tT(o.a, o.b), { vars: ["x"], width: 9, mistakes: [{ term: tT(o.b, o.a), message: "Welcher Betrag fällt einmal an, welcher für jede Einheit?" }] }))),
    `Prüfe jeden Term mit x = 0: Übrig bleibt die Grundgebühr von ${euro(o1.a)} bzw. ${euro(o2.a)}.`,
    shown.map((o) => `${o.name}: ${tS(o.a, o.b)}`).join("; "),
  );
  if (level === 2) return { context: "tarif: " + T.ctx, intro, steps: [setup, solve] };
  const names = shown.map((o) => o.name);
  const iHi = names.indexOf(T.nameHi), iLo = names.indexOf(T.nameLo);
  const whole = Number.isInteger(T.x);
  const lowSel = selH(names, iLo, () => `Rechne für eine kleine Zahl (z. B. 1) beide Kosten aus: Welches Angebot ist dort günstiger?`);
  const highSel = selH(names, iHi, () => `Rechne für eine große Zahl (z. B. ${Math.ceil(T.x) * 2}) beide Kosten aus: Welches Angebot ist dort günstiger?`);
  const content: Content[] = whole
    ? [text("Gleich teuer bei ", num(T.x, { width: 4 }), ` ${T.dat}.`), text(`Bei weniger ${T.dat} ist `, lowSel, " günstiger."), text(`Bei mehr ${T.dat} ist `, highSel, " günstiger.")]
    : [text("Rechnerisch gleich teuer bei x = ", num(T.x, { width: 5, decimal: true }), "."), text(`Bis `, num(Math.floor(T.x), { width: 4 }), ` ${T.dat} ist `, lowSel, " günstiger."), text(`Ab `, num(Math.ceil(T.x), { width: 4 }), ` ${T.dat} ist `, highSel, " günstiger.")];
  return {
    context: "tarif: " + T.ctx,
    intro,
    steps: [
      setup,
      step(
        "Vergleiche die Angebote.",
        content,
        `Rechne die Kosten bei x = 1 und bei x = ${Math.ceil(T.x) * 2} für beide Angebote aus.`,
        `Gleich teuer bei x = ${dec(T.x)}. Bei weniger als ${dec(T.x)} ${T.dat} ist ${T.nameLo} günstiger (${T.aB === 0 ? "keine Grundgebühr" : "kleinere Grundgebühr"}), bei mehr als ${dec(T.x)} ${T.dat} ist ${T.nameHi} günstiger (kleinerer Preis je Einheit).${whole ? "" : ` Weil nur ganze ${T.unit} zählen: bis ${Math.floor(T.x)}, ab ${Math.ceil(T.x)}.`}`,
      ),
    ],
  };
}

// modell-sachaufgabe -----------------------------------------------------------------------------

function modellSachaufgabe(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const k = randInt(rng, 0, 5);
    let intro: string, qa: string, qb: string, a: number, b: number, hint: string, expl: string, ctx: string;
    let meaning: string, eq: string, chain: string, x: number;
    let mis: { equation: string; message: string }[];
    if (k === 0) { const g = randInt(rng, 16, 30), n = randInt(rng, 2, 6), G = g - n; a = randInt(rng, 5, G - 1); b = G - a; const P = 3 * a + b; ctx = "fussball"; intro = `Eine Fußballmannschaft hat ${g} Spiele gespielt und ${n} davon verloren. Ein Sieg bringt 3 Punkte, ein Unentschieden 1 Punkt. Die Mannschaft hat ${P} Punkte.`; qa = "Siege: "; qb = "Unentschieden: "; x = a; meaning = "Anzahl der Siege"; eq = `3x+(${G}-x)=${P}`; chain = `2x+${G}=${P}`; hint = `x = Anzahl der Siege, dann sind ${G} − x Spiele unentschieden.`; expl = `3x + (${G} − x) = ${P}; 2x + ${G} = ${P}; x = ${a}; ${G} − ${a} = ${b}`; mis = [{ equation: `x+(${G}-x)=${P}`, message: "Ein Sieg bringt 3 Punkte, ein Unentschieden 1 Punkt." }, { equation: `3x+${G}=${P}`, message: `Es gibt ${G} Spiele ohne Niederlage; davon sind x Siege, der Rest Unentschieden.` }]; }
    else if (k === 1) { const n = randInt(rng, 8, 20), ek = pick(rng, [4, 5, 6]), ee = pick(rng, [9, 10, 12]); a = randInt(rng, 2, n - 2); b = n - a; const T = ek * a + ee * b; ctx = "eintritt"; intro = `Eine Gruppe aus ${n} Personen besucht den Zoo. Kinder zahlen ${ek} €, Erwachsene ${ee} €. Zusammen zahlen sie ${T} €.`; qa = "Kinder: "; qb = "Erwachsene: "; x = a; meaning = "Anzahl der Kinder"; eq = `${ek}x+${ee}(${n}-x)=${T}`; chain = `${ee * n}-${ee - ek}x=${T}`; hint = `x = Anzahl der Kinder, dann sind es ${n} − x Erwachsene.`; expl = `${ek}x + ${ee}(${n} − x) = ${T}; ${ee * n} − ${ee - ek}x = ${T}; x = ${a}; ${n} − ${a} = ${b}`; mis = [{ equation: `${ek}x+${ee}x=${T}`, message: "Kinder und Erwachsene zahlen verschiedene Preise." }, { equation: `${ek}x+${ee}(${n}+x)=${T}`, message: `Zusammen sind es ${n} Personen: Erwachsene sind ${n} − x.` }]; }
    else if (k === 2) { const n = randInt(rng, 10, 25); a = randInt(rng, 2, n - 2); b = n - a; const beine = 2 * a + 4 * b; ctx = "bauernhof"; intro = `Auf einem Hof leben Hühner und Kaninchen, zusammen ${n} Tiere mit ${beine} Beinen.`; qa = "Hühner: "; qb = "Kaninchen: "; x = a; meaning = "Anzahl der Hühner"; eq = `2x+4(${n}-x)=${beine}`; chain = `${4 * n}-2x=${beine}`; hint = `x = Anzahl der Hühner, dann gibt es ${n} − x Kaninchen. Hühner haben 2, Kaninchen 4 Beine.`; expl = `2x + 4(${n} − x) = ${beine}; ${4 * n} − 2x = ${beine}; x = ${a}; ${n} − ${a} = ${b}`; mis = [{ equation: `4x+2(${n}-x)=${beine}`, message: "Hühner haben 2 Beine, Kaninchen 4." }, { equation: `2x+4x=${beine}`, message: `Zusammen sind es ${n} Tiere, nicht 2x.` }]; }
    else if (k === 3) { const n = randInt(rng, 10, 30); a = randInt(rng, 2, n - 2); b = n - a; const W = a + 2 * b; ctx = "muenzen"; intro = `In Levis Spardose sind ${n} Münzen, nur 1-€- und 2-€-Münzen. Zusammen sind es ${W} €.`; qa = "1-€-Münzen: "; qb = "2-€-Münzen: "; x = a; meaning = "Anzahl der 1-€-Münzen"; eq = `x+2(${n}-x)=${W}`; chain = `${2 * n}-x=${W}`; hint = `x = Anzahl der 1-€-Münzen, dann gibt es ${n} − x 2-€-Münzen.`; expl = `x + 2(${n} − x) = ${W}; ${2 * n} − x = ${W}; x = ${a}; ${n} − ${a} = ${b}`; mis = [{ equation: `2x+(${n}-x)=${W}`, message: "1-€-Münzen zählen 1 €, 2-€-Münzen 2 €." }, { equation: `x+2x=${W}`, message: `Die Anzahl der 2-€-Münzen ist ${n} − x.` }]; }
    else if (k === 4) { const n = randInt(rng, 10, 24), ek = pick(rng, [4, 5, 6, 8]), ee = pick(rng, [10, 12, 14]); a = randInt(rng, 2, n - 2); b = n - a; const T = ek * a + ee * b; ctx = "museum"; intro = `Ein Museum besuchen ${n} Personen. Kinder zahlen ${ek} €, Erwachsene ${ee} €. Zusammen zahlen sie ${T} €.`; qa = "Kinder: "; qb = "Erwachsene: "; x = a; meaning = "Anzahl der Kinder"; eq = `${ek}x+${ee}(${n}-x)=${T}`; chain = `${ee * n}-${ee - ek}x=${T}`; hint = `x = Anzahl der Kinder, dann sind es ${n} − x Erwachsene.`; expl = `${ek}x + ${ee}(${n} − x) = ${T}; ${ee * n} − ${ee - ek}x = ${T}; x = ${a}; ${n} − ${a} = ${b}`; mis = [{ equation: `${ek}x+${ee}x=${T}`, message: "Kinder und Erwachsene zahlen verschiedene Preise." }, { equation: `${ek}x+${ee}(${n}+x)=${T}`, message: `Zusammen sind es ${n} Personen: Erwachsene sind ${n} − x.` }]; }
    else { const n = randInt(rng, 10, 26); a = randInt(rng, 2, n - 2); b = n - a; const raeder = 2 * a + 4 * b; ctx = "garage"; intro = `In einer Garage stehen ${n} Fahrzeuge, nur Fahrräder und Autos, zusammen ${raeder} Räder.`; qa = "Fahrräder: "; qb = "Autos: "; x = a; meaning = "Anzahl der Fahrräder"; eq = `2x+4(${n}-x)=${raeder}`; chain = `${4 * n}-2x=${raeder}`; hint = `x = Anzahl der Fahrräder, dann gibt es ${n} − x Autos. Fahrräder haben 2, Autos 4 Räder.`; expl = `2x + 4(${n} − x) = ${raeder}; ${4 * n} − 2x = ${raeder}; x = ${a}; ${n} − ${a} = ${b}`; mis = [{ equation: `4x+2(${n}-x)=${raeder}`, message: "Fahrräder haben 2 Räder, Autos 4." }, { equation: `2x+4x=${raeder}`, message: `Zusammen sind es ${n} Fahrzeuge, nicht 2x.` }]; }
    const plusChain = /^(\d+)x\+(\d+)=(\d+)$/.exec(chain);
    const minusChain = /^(\d+)-(\d+)x=(\d+)$/.exec(chain);
    const solveRetry3 = plusChain
      ? `Rechne zuerst ${plusChain[3]} − ${plusChain[2]} = ${Number(plusChain[3]) - Number(plusChain[2])}. Danach teilst du durch ${plusChain[1]}.`
      : minusChain
        ? Number(minusChain[2]) === 1
          ? `Addiere zuerst x auf beiden Seiten: ${minusChain[1]} = ${minusChain[3]} + x. Danach ziehst du ${minusChain[3]} ab.`
          : `Rechne zuerst ${minusChain[1]} − ${minusChain[3]} = ${Number(minusChain[1]) - Number(minusChain[3])}. Danach teilst du durch ${minusChain[2]}.`
        : "";
    return {
      context: "sach: " + ctx,
      intro: [text(intro)],
      steps: [
        step(
          `Stelle eine Gleichung auf (x = ${meaning}).`,
          [text({ gap: "equation", answer: eq, vars: ["x"], form: "model", mistakes: mis })],
          hint,
          expl,
        ),
        { ...step("Löse die Gleichung.", [eqChain(formatEq(chain), level, [text("x = ", num(x, { width: 3 }))])], "Fasse zusammen, bringe die Zahlen auf eine Seite und teile dann. Setze dein Ergebnis zur Kontrolle ein.", `${formatEq(chain).replace("=", " = ")}: x = ${a}`), hintRetry: solveRetry3 },
        step("Bestimme beide Anzahlen.", [text(qa, num(a, { width: 3, mistakes: [{ value: b, message: "Vertauscht? Prüfe, wofür deine Variable steht." }] })), text(qb, num(b, { width: 3 }))], hint, expl),
      ],
    };
  }
  const k = randInt(rng, 0, 5);
  let intro: string, eq: string, x: number, ask: string, unit: string, ctx: string, how: string, xMeaning: string;
  let misEq: { equation: string; message: string }[];
  if (k === 0) { const t = pick(rng, [12, 15, 18, 20, 25]); x = randInt(rng, 5, 14); const g = randInt(rng, 20, 60); const S = g + t * x; ctx = "buch"; xMeaning = "Anzahl der Tage"; intro = `Ein Buch hat ${S} Seiten. Emma hat schon ${g} Seiten gelesen und liest jeden Tag ${t} Seiten.`; ask = "Nach wie vielen Tagen ist sie fertig?"; eq = `${g} + ${t}x = ${S}`; unit = "Tage"; how = `${t}x = ${S - g}, x = ${x}`; misEq = [{ equation: `${g}x + ${t} = ${S}`, message: `Vertauscht: ${g} Seiten sind schon gelesen, ${t} kommen pro Tag dazu.` }, { equation: `${g} + ${t} + x = ${S}`, message: `Pro Tag kommen ${t} Seiten dazu – das ist ${t} · x.` }]; }
  else if (k === 1) { const u = randInt(rng, 2, 8); x = randInt(rng, 4, 18); const P = 3 * x + u; ctx = "fussball"; xMeaning = "Anzahl der Siege"; intro = `Eine Mannschaft hat ${P} Punkte. Sie hat ${u}-mal unentschieden gespielt (1 Punkt) und sonst nur gewonnen (3 Punkte) oder verloren (0 Punkte).`; ask = "Wie viele Spiele hat sie gewonnen?"; eq = `3x + ${u} = ${P}`; unit = "Siege"; how = `3x = ${P - u}, x = ${x}`; misEq = [{ equation: `3 + x + ${u} = ${P}`, message: "Ein Sieg bringt 3 Punkte, also 3 · x." }, { equation: `x + ${u} = ${P}`, message: "Ein Sieg zählt 3 Punkte." }]; }
  else if (k === 2) { const t = 5; x = randInt(rng, 6, 30); const B = randInt(rng, 40, 150); const A = B + t * x; ctx = "sammelbilder"; xMeaning = "Anzahl der Tüten"; intro = `Ein Sammelalbum hat ${A} Plätze. ${B} Bilder sind schon eingeklebt. In jeder Tüte sind ${t} neue Bilder (keine doppelten).`; ask = "Wie viele Tüten braucht man noch?"; eq = `${B} + ${t}x = ${A}`; unit = "Tüten"; how = `${t}x = ${A - B}, x = ${x}`; misEq = [{ equation: `${B}x + ${t} = ${A}`, message: `Vertauscht: ${B} Bilder sind schon eingeklebt, ${t} kommen pro Tüte dazu.` }]; }
  else if (k === 3) { const m = pick(rng, [5, 10, 15, 20]); x = randInt(rng, 5, 40); const T = 4 * x + m; ctx = "quiz"; xMeaning = "Betrag im ersten Umschlag in €"; intro = `Bei einem Quiz liegt Geld in drei Umschlägen, zusammen ${T} €. Im zweiten Umschlag ist doppelt so viel wie im ersten, im dritten ${m} € mehr als im ersten.`; ask = "Wie viel Geld ist im ersten Umschlag?"; eq = `x + 2x + (x + ${m}) = ${T}`; unit = "€"; how = `4x + ${m} = ${T}, 4x = ${T - m}, x = ${x}`; misEq = [{ equation: `3x + ${m} = ${T}`, message: `Im dritten Umschlag liegt x + ${m}, nicht x.` }]; }
  else if (k === 4) { const bus = pick(rng, [380, 420, 450, 500]), e = pick(rng, [8, 12, 15]); x = randInt(rng, 20, 30); const T = bus + e * x; ctx = "klassenfahrt"; xMeaning = "Anzahl der Kinder"; intro = `Für einen Klassenausflug kostet der Bus ${bus} €, dazu kommen ${e} € Eintritt pro Kind. Insgesamt kostet der Ausflug ${T} €.`; ask = "Wie viele Kinder fahren mit?"; eq = `${bus} + ${e}x = ${T}`; unit = "Kinder"; how = `${e}x = ${T - bus}, x = ${x}`; misEq = [{ equation: `${bus}x + ${e} = ${T}`, message: `Vertauscht: Der Bus kostet ${bus} € fest, ${e} € fallen pro Kind an.` }]; }
  else { const z = pick(rng, [28, 30, 32, 35]); x = randInt(rng, 4, 12); const vorher = randInt(rng, 20, 60); const T = vorher + z * x; ctx = "aufsatz"; xMeaning = "Anzahl der neuen Seiten"; intro = `Tim schreibt eine Geschichte am Computer. ${vorher} Zeilen hat er schon. Jede weitere Seite hat ${z} Zeilen. Am Ende sind es ${T} Zeilen.`; ask = "Wie viele Seiten hat er noch geschrieben?"; eq = `${vorher} + ${z}x = ${T}`; unit = "Seiten"; how = `${z}x = ${T - vorher}, x = ${x}`; misEq = [{ equation: `${vorher}x + ${z} = ${T}`, message: `Vertauscht: ${vorher} Zeilen hat er schon, ${z} kommen pro Seite dazu.` }]; }
  const eqParts = /^(\d+) \+ (\d+)x = (\d+)$/.exec(eq);
  const eqParts2 = /^(\d+)x \+ (\d+) = (\d+)$/.exec(eq);
  const solveRetry = eqParts
    ? `Rechne zuerst ${eqParts[3]} − ${eqParts[1]} = ${Number(eqParts[3]) - Number(eqParts[1])}. Danach teilst du durch ${eqParts[2]}.`
    : eqParts2
      ? `Rechne zuerst ${eqParts2[3]} − ${eqParts2[2]} = ${Number(eqParts2[3]) - Number(eqParts2[2])}. Danach teilst du durch ${eqParts2[1]}.`
      : "";
  if (level === 1) {
    return {
      context: "sach: " + ctx,
      intro: [text(intro)],
      steps: [{ ...step(
        `${ask} Löse dazu die Gleichung.`,
        [text(`Gleichung: $${formatEq(eq)}$   (x = ${xMeaning})`), text("Antwort: ", num(x, { width: 3 }), ` ${unit}`)],
        `Bringe in ${eq} die Zahl ohne x auf die andere Seite und teile dann.`,
        `${eq}; ${how}`,
      ), hintRetry: solveRetry }],
    };
  }
  return {
    context: "sach: " + ctx,
    intro: [text(intro)],
    steps: [
      step(
        `Stelle die Gleichung auf (x = ${xMeaning}).`,
        [text({ gap: "equation", answer: eq, vars: ["x"], form: "model", mistakes: misEq })],
        "Lege fest, wofür x steht. Was ist fest, was kommt pro Stück dazu?",
        eq,
      ),
      { ...step(
        `${ask} Löse mit der Gleichung und gib die Antwort mit Einheit an.`,
        [text("Antwort: ", num(x, { width: 3 }), ` ${unit}`)],
        "Setze deinen Wert zur Kontrolle ein und prüfe, ob die Aufgabe dann aufgeht.",
        `${eq}; ${how}`,
      ), hintRetry: solveRetry },
    ],
  };
}

// ===========================================================================
// 7.7 Verhältnisgleichungen

const ratio = (a: string | number, b: string | number, c: string | number, d: string | number) => `${a} : ${b} = ${c} : ${d}`;

/** gezielter Hinweis zu einer falschen Verhältnisgleichung: umgedrehte Seite oder falsch zugeordnete Zahlen */
function ratioHint(ok: string, option: string): string {
  const parse = (t: string) => /^(\S+) : (\S+) = (\S+) : (\S+)$/.exec(t)?.slice(1);
  const o = parse(ok), w = parse(option);
  if (o && w) {
    const same = (i: number, j: number, k: number, l: number) => w[i] === o[k] && w[j] === o[l];
    if (same(0, 1, 0, 1) && same(2, 3, 3, 2)) return "Rechts steht das Verhältnis umgedreht: Auf beiden Seiten muss dieselbe Größe vorn stehen.";
    if (same(0, 1, 1, 0) && same(2, 3, 2, 3)) return "Links steht das Verhältnis umgedreht: Auf beiden Seiten muss dieselbe Größe vorn stehen.";
  }
  return "Prüfe, welche Zahl zu welcher Größe gehört – und ob links und rechts dieselbe Größe vorn steht.";
}

function verhaeltnisAufstellen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [p, q] = pick(rng, [[4, 3], [3, 2], [16, 9], [5, 4], [3, 4], [2, 3]]);
    const h = q * randInt(rng, 2, 9);
    const hx = coin(rng);
    const [thing, ctxF] = pick(rng, [["Ein Foto", "foto"], ["Ein Poster", "poster"], ["Eine Leinwand", "leinwand"], ["Ein Bilderrahmen", "rahmen"], ["Ein Bildschirm", "bildschirm"], ["Eine Tischdecke", "tischdecke"]]);
    const intro = hx ? `${thing} im Format ${p} : ${q} (Breite : Höhe) ist ${h} cm hoch. Gesucht ist die Breite x.` : `${thing} im Format ${p} : ${q} (Breite : Höhe) ist ${p * h / q} cm breit. Gesucht ist die Höhe x.`;
    const known = hx ? h : p * h / q;
    const ok = hx ? ratio("x", known, p, q) : ratio(known, "x", p, q);
    const wrong = hx ? [ratio("x", known, q, p), ratio(known, "x", p, q), ratio("x", p, known, q).replace(/= (\d+) : (\d+)$/, "= $2 : $1")] : [ratio(known, "x", q, p), ratio("x", known, p, q), ratio("x", p, q, known)];
    return {
      context: "verhaeltnis: " + ctxF,
      intro: [text(intro)],
      steps: [step("Welche Verhältnisgleichung passt?", [hintChoice(choice(rng, ok, wrong), (option, right) => right ? undefined : ratioHint(ok, option))], `Schreibe links und rechts dieselbe Reihenfolge: ${p} : ${q} ist Breite : Höhe.`, `Breite : Höhe: ${ok}`)],
    };
  }
  const k = randInt(rng, 0, 5);
  let intro: string, correct: string[], wrong: string[], ctx: string;
  if (k === 0) { const [a, b] = pick(rng, [[1, 6], [1, 4], [1, 5], [1, 7]]); const s2 = pick(rng, [100, 150, 200, 250]); ctx = "sirup"; intro = `Sirup und Wasser werden im Verhältnis ${a} : ${b} gemischt. Für ${s2} ml Sirup braucht man x ml Wasser.`; correct = [ratio(s2, "x", a, b), ratio("x", s2, b, a), ratio(s2, a, "x", b)]; wrong = [ratio(s2, "x", b, a), ratio("x", s2, a, b), ratio(s2, "x", a, a + b), ratio(s2, b, "x", a)]; }
  else if (k === 1) { const [a, b] = pick(rng, [[2, 3], [3, 5], [1, 2], [3, 4]]); const bl = a * randInt(rng, 20, 60); ctx = "farbe"; intro = `Für ein Grün werden blaue und gelbe Farbe im Verhältnis ${a} : ${b} gemischt. Für ${bl} ml Blau braucht man x ml Gelb.`; correct = [ratio(bl, "x", a, b), ratio("x", bl, b, a), ratio(bl, a, "x", b)]; wrong = [ratio(bl, "x", b, a), ratio("x", bl, a, b), ratio(bl, b, "x", a), ratio(bl, "x", a, a + b)]; }
  else if (k === 2) { const h1 = randInt(rng, 2, 5), lohn = pick(rng, [12, 13, 14, 15]), h2 = randInt(rng, 3, 9); if (h1 === h2) return verhaeltnisAufstellen(level, rng); ctx = "lohn"; intro = `Für ${h1} Stunden Nachhilfe bekommt Greta ${h1 * lohn} €. Wie viel bekommt sie für ${h2} Stunden? (x in €)`; correct = [ratio("x", h2, h1 * lohn, h1), ratio(h2, "x", h1, h1 * lohn), ratio("x", h1 * lohn, h2, h1)]; wrong = [ratio("x", h1, h1 * lohn, h2), ratio(h2, "x", h1 * lohn, h1), ratio("x", h1 * lohn, h1, h2), ratio("x", h2, h1, h1 * lohn)]; }
  else if (k === 3) { const p1 = pick(rng, [4, 5]), m1 = pick(rng, [300, 250, 200]), p2 = pick(rng, [6, 8, 10, 3]); if (p1 === p2) return verhaeltnisAufstellen(level, rng); ctx = "rezept"; intro = `Für ${p1} Personen braucht man ${m1} g Mehl. Wie viel Mehl braucht man für ${p2} Personen? (x in g)`; correct = [ratio("x", p2, m1, p1), ratio(p2, "x", p1, m1), ratio("x", m1, p2, p1)]; wrong = [ratio("x", p1, m1, p2), ratio(p2, "x", m1, p1), ratio("x", m1, p1, p2), ratio(m1, "x", p2, p1)]; }
  else if (k === 4) { const [a, b] = pick(rng, [[2, 5], [1, 3], [3, 7], [2, 7]]); const ha = pick(rng, [200, 300, 400, 500]); ctx = "futter"; intro = `Hafer und Mais werden im Verhältnis ${a} : ${b} gemischt. Für ${ha} g Hafer braucht man x g Mais.`; correct = [ratio(ha, "x", a, b), ratio("x", ha, b, a), ratio(ha, a, "x", b)]; wrong = [ratio(ha, "x", b, a), ratio("x", ha, a, b), ratio(ha, b, "x", a), ratio(ha, "x", a, a + b)]; }
  else { const [a, b] = pick(rng, [[1, 5], [1, 3], [2, 7], [1, 4]]); const kk = pick(rng, [80, 120, 160, 240]); ctx = "kakao"; intro = `Kakao und Milch werden im Verhältnis ${a} : ${b} gemischt. Für ${kk} ml Kakao braucht man x ml Milch.`; correct = [ratio(kk, "x", a, b), ratio("x", kk, b, a), ratio(kk, a, "x", b)]; wrong = [ratio(kk, "x", b, a), ratio("x", kk, a, b), ratio(kk, b, "x", a), ratio(kk, "x", a, a + b)]; }
  if (level === 2) {
    return { context: "verhaeltnis: " + ctx, intro: [text(intro)], steps: [step("Welche Verhältnisgleichung passt?", [hintChoice(choice(rng, correct[0], wrong.slice(0, 3)), (option, right) => right ? undefined : ratioHint(correct[0], option))], "Achte auf die Reihenfolge: Links und rechts muss dieselbe Größe vorn stehen.", correct[0])] };
  }
  const two = sample(rng, correct, 2);
  return {
    context: "verhaeltnis: " + ctx,
    intro: [text(intro)],
    steps: [step("Welche Verhältnisgleichungen passen? Wähle alle passenden aus.", [hintChoice(multiChoice(rng, two, sample(rng, wrong, 3)), (option, right) => right ? "Prüfe auch diese Gleichung: Stehen links und rechts dieselben Größen in derselben Reihenfolge – vielleicht nur anders angeordnet?" : ratioHint(correct[0], option))], "Prüfe jede Gleichung: Stehen auf beiden Seiten die Größen in derselben Anordnung?", `Passend: ${two.join(" und ")}`)],
  };
}

function verhaeltnisSachaufgabe(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const k = randInt(rng, 0, 5);
    const [p, q] = pick(rng, [[3, 5], [2, 3], [1, 4], [3, 7], [2, 5], [4, 5]]);
    const f = randInt(rng, 3, 20);
    const T = (p + q) * f;
    const set = [
      { ctx: "preisgeld", intro: `Lea und Ben gewinnen beim Wettbewerb ${T} € und teilen im Verhältnis ${p} : ${q} (Lea : Ben).`, a: "Lea bekommt ", b: "Ben bekommt ", unit: "€" },
      { ctx: "saft", intro: `Für eine Schorle werden Saft und Wasser im Verhältnis ${p} : ${q} gemischt. Es sollen ${T * 10} ml Schorle werden.`, a: "Saft: ", b: "Wasser: ", unit: "ml", scale: 10 },
      { ctx: "klassenkasse", intro: `Zwei Klassen teilen ${T} € aus dem Schulfest im Verhältnis ${p} : ${q} (7a : 7b) auf.`, a: "Klasse 7a: ", b: "Klasse 7b: ", unit: "€" },
      { ctx: "sticker", intro: `Mila und Noah teilen ${T} Sticker im Verhältnis ${p} : ${q} (Mila : Noah) auf.`, a: "Mila: ", b: "Noah: ", unit: "Sticker" },
      { ctx: "zeit", intro: `Zwei Gruppen teilen ${T} Minuten Übungszeit im Verhältnis ${p} : ${q} auf.`, a: "Gruppe A: ", b: "Gruppe B: ", unit: "min" },
      { ctx: "futter", intro: `Für ein Tiergehege werden ${T} kg Futter im Verhältnis ${p} : ${q} auf zwei Futterstellen verteilt.`, a: "Futterstelle A: ", b: "Futterstelle B: ", unit: "kg" },
    ][k];
    const sc = set.scale ?? 1;
    return {
      context: "vsach: " + set.ctx,
      intro: [text(set.intro)],
      steps: [{ ...step("Berechne beide Anteile.", [text(set.a, num(p * f * sc, { width: 4, mistakes: [...(Number.isInteger((T * sc) / p) ? [{ value: (T * sc) / p, message: "Teile zuerst das Ganze in gleich große Teile." }] : []), ...(Number.isInteger((T * sc) / 2) ? [{ value: (T * sc) / 2, message: `Nicht halbieren: Es gibt ${p} + ${q} = ${p + q} gleich große Teile.` }] : [])] }), ` ${set.unit}`), text(set.b, num(q * f * sc, { width: 4 }), ` ${set.unit}`)], `Wie viele Teile gibt es insgesamt? ${p} + ${q} = ${p + q}.`, `Ein Teil: ${T * sc} : ${p + q} = ${f * sc}; ${p} · ${f * sc} = ${p * f * sc}, ${q} · ${f * sc} = ${q * f * sc}`), hintRetry: `Teile zuerst ${T * sc} : ${p + q}. Diesen einen Teil multiplizierst du dann mit ${p} und mit ${q}.` }],
    };
  }
  if (level === 1) {
    const k = randInt(rng, 0, 5);
    const [p, q] = pick(rng, [[3, 2], [2, 3], [4, 3], [5, 2], [1, 3]]);
    const f = randInt(rng, 3, 15);
    const set = [
      { ctx: "preisgeld", intro: `Anna und Ben teilen ein Preisgeld im Verhältnis ${p} : ${q}. Anna bekommt ${p * f} €.`, ask: "Ben bekommt ", unit: "€" },
      { ctx: "farbe", intro: `Blau und Gelb werden im Verhältnis ${p} : ${q} gemischt. Man nimmt ${p * f * 10} ml Blau.`, ask: "Gelb: ", unit: "ml", scale: 10 },
      { ctx: "saft", intro: `Saft und Wasser werden im Verhältnis ${p} : ${q} gemischt. Man nimmt ${p * f * 10} ml Saft.`, ask: "Wasser: ", unit: "ml", scale: 10 },
      { ctx: "murmeln", intro: `Tim und Ole teilen Murmeln im Verhältnis ${p} : ${q}. Tim bekommt ${p * f} Murmeln.`, ask: "Ole bekommt ", unit: "Murmeln" },
      { ctx: "sticker", intro: `Mila und Noah teilen Sticker im Verhältnis ${p} : ${q}. Mila bekommt ${p * f} Sticker.`, ask: "Noah bekommt ", unit: "Sticker" },
      { ctx: "bonbons", intro: `Lina und Paul teilen Bonbons im Verhältnis ${p} : ${q}. Lina bekommt ${p * f} Bonbons.`, ask: "Paul bekommt ", unit: "Bonbons" },
    ][k];
    const sc = set.scale ?? 1;
    return {
      context: "vsach: " + set.ctx,
      intro: [text(set.intro)],
      steps: [{ ...step("Berechne mit einer Verhältnisgleichung.", [text(set.ask, num(q * f * sc, { width: 4, mistakes: [{ value: p * f * sc + (q - p), message: `Beim Verhältnis wird nicht addiert, sondern vervielfacht: ${p * f * sc} ist das ${f * sc}-Fache von ${p}.` }, ...(Number.isInteger((p * p * f * sc) / q) ? [{ value: (p * p * f * sc) / q, message: "Vertauscht? Die Reihenfolge im Verhältnis gilt auch für die Werte." }] : [])] }), ` ${set.unit}`)], `Stelle auf: ${p * f * sc} : x = ${p} : ${q}.`, `${p * f * sc} : x = ${p} : ${q} → ${p}x = ${p * f * sc * q}, x = ${q * f * sc}`), hintRetry: `Teile zuerst ${p * f * sc} : ${p} = ${f * sc}. Diesen Wert für ein Teil multiplizierst du dann mit ${q}.` }],
    };
  }
  const k = randInt(rng, 0, 5);
  if (k === 0) {
    const r = retry(() => {
      const c = qn(pick(rng, [4.5, 5.2, 6, 6.5, 7.2, 8, 5.5])), d = pick(rng, [250, 350, 400, 450, 550, 600]);
      const fuel = div(mul(c, Q(d)), Q(100));
      return isInt(mul(fuel, Q(100))) ? { c, d, fuel } : null;
    });
    return {
      context: "vsach: verbrauch",
      intro: [text(`Ein Auto verbraucht auf ${r.d} km insgesamt ${qs(r.fuel)} ℓ Benzin.`)],
      steps: [{ ...step("Wie viel verbraucht es auf 100 km?", [text("Verbrauch: ", num(val(r.c), { decimal: true, width: 4, mistakes: [{ value: val(div(r.fuel, Q(r.d))), message: "Das ist der Verbrauch pro 1 km. Gesucht ist der Verbrauch pro 100 km.", why: "Der gesuchte Wert gehört zu 100 km, nicht zu 1 km." }] }), " ℓ pro 100 km")], `Stelle auf: x : 100 = ${qs(r.fuel)} : ${r.d} (x in ℓ).`, `x · ${r.d} = 100 · ${qs(r.fuel)}, x = ${qs(r.c)} ℓ`), hintRetry: `Teile zuerst ${qs(r.fuel)} : ${r.d}. Danach nimmst du das 100-Fache.` }],
    };
  }
  if (k === 1) {
    const rate = qn(pick(rng, [0.95, 0.9, 1.1, 1.05])), cur = rate.n * 20 > rate.d * 20 ? "US-Dollar" : "Franken";
    const base = pick(rng, [100, 200]), amount = pick(rng, [40, 60, 80, 120, 150, 30]);
    const got = mul(rate, Q(amount));
    return {
      context: "vsach: wechselkurs",
      intro: [text(`Für ${base} € bekommt man ${qs(mul(rate, Q(base)))} ${cur}.`)],
      steps: [{ ...step(`Wie viele ${cur} bekommt man für ${amount} €?`, [text(`${amount} € = `, num(val(got), { decimal: true, width: 5 }), ` ${cur}`)], `Stelle auf: x : ${amount} = ${qs(mul(rate, Q(base)))} : ${base} (x in ${cur}).`, `x = ${amount} · ${qs(mul(rate, Q(base)))} : ${base} = ${qs(got)} ${cur}`), hintRetry: `Teile zuerst ${qs(mul(rate, Q(base)))} : ${base}. Danach nimmst du das ${amount}-Fache.` }],
    };
  }
  if (k === 3) {
    const p = qn(pick(rng, [2.4, 3.6, 1.8, 4.2])), n1 = pick(rng, [3, 4, 6]), n2 = pick(rng, [5, 7, 9, 10]);
    const total1 = mul(p, Q(n1)), total2 = mul(p, Q(n2));
    return {
      context: "vsach: wanderung",
      intro: [text(`Eine Gruppe schafft in ${n1} Stunden ${qs(total1)} km.`)],
      steps: [{ ...step(`Wie viele Kilometer schafft sie in ${n2} Stunden?`, [text(`${n2} Stunden: `, num(val(total2), { decimal: true, width: 5 }), " km")], `Stelle auf: x : ${n2} = ${qs(total1)} : ${n1} (x in km).`, `x = ${n2} · ${qs(total1)} : ${n1} = ${qs(total2)} km`), hintRetry: `Teile zuerst ${qs(total1)} : ${n1}. Danach nimmst du das ${n2}-Fache.` }],
    };
  }
  if (k === 4) {
    const p = qn(pick(rng, [1.5, 2.5, 1.2, 0.8])), n1 = pick(rng, [4, 5, 8]), n2 = pick(rng, [6, 7, 10, 12]);
    const total1 = mul(p, Q(n1)), total2 = mul(p, Q(n2));
    return {
      context: "vsach: mehl",
      intro: [text(`${n1} Tüten Mehl wiegen ${qs(total1)} kg.`)],
      steps: [{ ...step(`Wie viel wiegen ${n2} Tüten?`, [text(`${n2} Tüten: `, num(val(total2), { decimal: true, width: 5 }), " kg")], `Stelle auf: x : ${n2} = ${qs(total1)} : ${n1} (x in kg).`, `x = ${n2} · ${qs(total1)} : ${n1} = ${qs(total2)} kg`), hintRetry: `Teile zuerst ${qs(total1)} : ${n1}. Danach nimmst du das ${n2}-Fache.` }],
    };
  }
  if (k === 5) {
    const p = qn(pick(rng, [40, 60, 80, 120])), n1 = pick(rng, [3, 5, 6]), n2 = pick(rng, [7, 8, 10]);
    const total1 = p.n * n1, total2 = p.n * n2;
    return {
      context: "vsach: sirup",
      intro: [text(`Für ${n1} Gläser Limonade braucht man ${total1} ml Sirup.`)],
      steps: [{ ...step(`Wie viel Sirup braucht man für ${n2} Gläser?`, [text(`${n2} Gläser: `, num(total2, { width: 5 }), " ml")], `Stelle auf: x : ${n2} = ${total1} : ${n1} (x in ml).`, `x = ${n2} · ${total1} : ${n1} = ${total2} ml`), hintRetry: `Teile zuerst ${total1} : ${n1}. Danach nimmst du das ${n2}-Fache.` }],
    };
  }
  const p = qn(pick(rng, [2.4, 3.6, 1.8, 4.2])), n1 = pick(rng, [3, 4, 6]), n2 = pick(rng, [5, 7, 9, 10]);
  const total1 = mul(p, Q(n1)), total2 = mul(p, Q(n2));
  return {
    context: "vsach: kilopreis",
    intro: [text(`${n1} kg Äpfel kosten ${euro(val(total1))}.`)],
    steps: [{ ...step(`Wie viel kosten ${n2} kg?`, [text(`${n2} kg kosten `, num(val(total2), { money: true, width: 5 }), " €")], `Stelle auf: x : ${n2} = ${qs(total1)} : ${n1} (x in €).`, `x = ${n2} · ${qs(total1)} : ${n1} = ${euro(val(total2))}`), hintRetry: `Teile zuerst ${qs(total1)} : ${n1}. Danach nimmst du das ${n2}-Fache.` }],
  };
}

function verhaeltnisFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES.filter((n) => n !== "Mia"));
  if (level === 3) {
    const r = retry(() => {
      const n1 = randInt(rng, 2, 5), n2 = randInt(rng, 3, 9), p = qn(pick(rng, [1.5, 2.5, 1.2, 0.8, 2, 3]));
      if (n1 === n2) return null;
      return { n1, n2, p, t1: mul(p, Q(n1)), t2: mul(p, Q(n2)) };
    });
    const err = randInt(rng, 1, 2);
    const wrong1 = mul(r.t1, Q(r.n1));
    const lines = err === 1
      ? [`${r.n1} Hefte kosten ${euro(val(r.t1))}.`, `1 Heft kostet ${euro(val(r.t1))} · ${r.n1} = ${euro(val(wrong1))}.`, `${r.n2} Hefte kosten ${euro(val(wrong1))} · ${r.n2} = ${euro(val(mul(wrong1, Q(r.n2))))}.`]
      : [`${r.n1} Hefte kosten ${euro(val(r.t1))}.`, `1 Heft kostet ${euro(val(r.t1))} : ${r.n1} = ${euro(val(r.p))}.`, `${r.n2} Hefte kosten ${euro(val(r.p))} · ${r.n1} = ${euro(val(mul(r.p, Q(r.n1))))}.`];
    const wrongRes = err === 1 ? mul(wrong1, Q(r.n2)) : mul(r.p, Q(r.n1));
    const miaA = `$x : ${r.n2} = ${qs(r.t1)} : ${r.n1}$`;
    const miaB = `$${r.n1}x = ${qs(mul(r.t1, Q(r.n2)))}$`;
    const miaOrder = shuffle(rng, [miaA, miaB]);
    const pairHint = (left: string, right: string) => left.startsWith("Gleicher Preis")
      ? (right === miaA ? undefined : "Diese Mia-Zeile ist schon über Kreuz multipliziert und liefert den Gesamtpreis. Gesucht ist die Zeile, die beide Einzelpreise gegenüberstellt.")
      : (right === miaB ? undefined : "Diese Mia-Zeile stellt Einzelpreise gegenüber. Gesucht ist die Zeile, die direkt den Gesamtpreis liefert.");
    const wrongWhy = err === 1
      ? `Für 1 Heft muss man durch ${r.n1} teilen, nicht mit ${r.n1} multiplizieren.`
      : `Für ${r.n2} Hefte muss man mit ${r.n2} multiplizieren, nicht mit ${r.n1}.`;
    return {
      intro: [text(`${name} rechnet mit dem Dreisatz, Mia beginnt mit einer Verhältnisgleichung.`), text(`${name}:`), ...lines.map((l, i) => text(`(${i + 1}) ${l}`)), text(`Mia: ${miaA.replace(/\$/g, "")}, also ${miaB.replace(/\$/g, "")}`)],
      steps: [
        step(
          `Ordne die Schritte einander zu: Welche Mia-Zeile gehört zu welchem Dreisatz-Schritt?`,
          [hintMatch({ t: "match", left: ["Gleicher Preis pro Heft", `Gesamtpreis für ${r.n2} Hefte`], right: miaOrder, answer: [miaOrder.indexOf(miaA), miaOrder.indexOf(miaB)] }, pairHint)],
          `Vergleiche ${miaA} und ${miaB}: Welche Zeile stellt zwei Verhältnisse gegenüber, welche ist schon umgestellt und liefert x?`,
          `Gleicher Preis pro Heft: ${miaA.replace(/\$/g, "")}; Gesamtpreis für ${r.n2} Hefte: ${miaB.replace(/\$/g, "")}`,
        ),
        step(`${name} hat einen Fehler gemacht. Welche Zeile ist falsch?`, [hintChoice({ t: "choice", options: ["Zeile 1", "Zeile 2", "Zeile 3"], answer: [err] }, (option) => option === "Zeile 1" ? `Zeile 1 steht in der Aufgabe: ${r.n1} Hefte kosten ${euro(val(r.t1))}.` : option === "Zeile 2" ? `Prüfe Zeile 2: Für 1 Heft muss man durch ${r.n1} teilen – stimmt die Rechnung?` : `Prüfe Zeile 3: Für ${r.n2} Hefte muss man mit ${r.n2} multiplizieren – welche Zahl wurde benutzt?`)], `Prüfe jede Zeile: Wird für 1 Heft geteilt? Wird dann mit ${r.n2} multipliziert?`, wrongWhy),
        {
          ...step(`Wie viel kosten ${r.n2} Hefte?`, [text(`${r.n2} Hefte kosten `, num(val(r.t2), { money: true, width: 5, mistakes: [{ value: val(wrongRes), message: `Das ist ${gen(name)} falsches Ergebnis.`, why: wrongWhy }] }), " €")], `Rechne Mias Gleichung zu Ende: Teile durch ${r.n1}.`, `${euro(val(r.p))} · ${r.n2} = ${euro(val(r.t2))}`),
          hintRetry: `Teile zuerst ${qs(r.t1)} : ${r.n1} = ${qs(r.p)}. Das ist der Preis für 1 Heft.`,
          worked: [
            { title: "Richtiger Dreisatz", text: `Erst auf 1 Heft zurückrechnen (durch ${r.n1} teilen), dann auf ${r.n2} Hefte hochrechnen (mal ${r.n2}) – rechts genauso wie links.`, show: [schemaShow("Anzahl Hefte", "Preis (€)", [String(r.n1), "1", String(r.n2)], [val(r.t1), val(r.p), val(r.t2)].map((v) => v.toFixed(2).replace(".", ",")), [{ op: ":", n: r.n1 }, { op: "·", n: r.n2 }], [r.n1, 1, r.n2])] },
            { title: "Ergebnis", text: `Mias Gleichung führt zum selben Ergebnis: ${r.n1}x = ${qs(mul(r.t1, Q(r.n2)))}, also x = ${dec(val(r.t2))}.`, calc: [`${euro(val(r.p))} · ${r.n2} = ${euro(val(r.t2))}`] },
          ],
        },
      ],
    };
  }
  const r = retry(() => {
    const c = randInt(rng, 2, 9), d = randInt(rng, 2, 9), k = randInt(rng, 2, 8);
    if (c === d) return null;
    const b = level === 1 ? d * k : c * k;
    const x = level === 1 ? c * k : d * k;
    const wx = level === 1 ? (b * d) / c : (b * c) / d;
    if (!Number.isInteger(wx) || wx === x) return null;
    return { b, c, d, x, wx };
  });
  const eq = level === 1 ? ratio("x", r.b, r.c, r.d) : ratio(r.b, "x", r.c, r.d);
  const late = coin(rng, 0.4);
  // Stufe 2: Fehler in Zeile 2, 3 oder 4 (Zeile 3: Verhältnis richtig umgedreht, aber falsch über Kreuz multipliziert)
  const mid3 = level === 2 && !late && coin(rng, 0.5);
  // später Fehler: Ansatz richtig, aber falsch geteilt (durch die falsche Zahl)
  const prodOk = level === 1 ? r.b * r.c : r.b * r.d;
  const coefOk = level === 1 ? r.d : r.c;
  const lateWrong = r.x + pick(rng, [-2, -1, 1, 2]);
  const useLate = late && Number.isInteger(lateWrong) && lateWrong !== r.x;
  const wx = useLate ? lateWrong : r.wx;
  const noErr = level === 1 && coin(rng, 0.3);
  // alle Varianten enden gleich („x = Produkt : Zahl = Ergebnis“) – das Format der letzten Zeile verrät nichts
  const lines = level === 1
    ? (noErr ? [eq, `x · ${r.d} = ${r.b} · ${r.c}`, `x = ${prodOk} : ${r.d} = ${r.x}`] : useLate ? [eq, `x · ${r.d} = ${r.b} · ${r.c}`, `x = ${prodOk} : ${r.d} = ${wx}`] : [eq, `x · ${r.c} = ${r.b} · ${r.d}`, `x = ${r.b * r.d} : ${r.c} = ${r.wx}`])
    : (useLate ? [eq, `x : ${r.b} = ${r.d} : ${r.c}`, `x · ${r.c} = ${r.b} · ${r.d}`, `x = ${prodOk} : ${r.c} = ${wx}`]
      : mid3 ? [eq, `x : ${r.b} = ${r.d} : ${r.c}`, `x · ${r.d} = ${r.b} · ${r.c}`, `x = ${r.b * r.c} : ${r.d} = ${r.wx}`]
        : [eq, `x : ${r.b} = ${r.c} : ${r.d}`, `x · ${r.d} = ${r.b} · ${r.c}`, `x = ${r.b * r.c} : ${r.d} = ${r.wx}`]);
  const errLine = noErr ? -1 : useLate ? lines.length - 1 : mid3 ? 2 : 1;
  const whyLate = `Der Ansatz stimmt, aber es wurde falsch geteilt: ${prodOk} : ${coefOk} = ${r.x}.`;
  void coefOk;
  const whyWrong = useLate ? whyLate : mid3 ? `In Zeile 3 wurde zwar umgedreht, aber nicht passend über Kreuz multipliziert.` : level === 1 ? "Die Außenglieder und Innenglieder wurden einander falsch zugeordnet." : "Es wurde nur ein Verhältnis umgedreht; ein Umdrehen muss auf beiden Seiten passieren.";
  return {
    intro: [text(`${name} löst eine Verhältnisgleichung:`), ...lines.map((l, i) => text(`(${i + 1})   ${l}`))],
    steps: [
      step("In welcher Zeile steckt der Fehler?", [level === 1
        ? hintChoice({ t: "choice", options: [...lines.map((_, i) => `Zeile ${i + 1}`), "Kein Fehler"], answer: [noErr ? lines.length : errLine] }, (option) => option === "Zeile 1" ? "Zeile 1 ist die Aufgabe selbst – suche den Fehler in den Zeilen darunter." : option === "Kein Fehler" ? "Rechne jede Zeile selbst nach: Welche Glieder stehen außen, welche innen? Und stimmt die letzte Rechnung?" : `Prüfe ${option}: Folgt sie richtig aus der Zeile davor? Außenglieder mal Außenglieder ist gleich Innenglieder mal Innenglieder.`)
        : hintChoice({ t: "choice", options: lines.slice(1).map((_, i) => `Zeile ${i + 2}`), answer: [errLine - 1] }, (option) => `Prüfe ${option}: Folgt sie richtig aus der Zeile davor? Wird ein Verhältnis umgedreht, muss das andere auch umgedreht werden; über Kreuz multiplizierst du Außenglieder und Innenglieder.`)], level === 1 ? `Welche Glieder von ${eq} stehen außen, welche innen? Prüfe auch die letzte Rechnung.` : `Drehe in ${eq} beide Verhältnisse um oder keines. Prüfe auch die letzte Rechnung.`, noErr ? "Alles richtig: Außenglieder mal Außenglieder ist gleich Innenglieder mal Innenglieder, und auch die letzte Rechnung stimmt." : useLate ? whyLate : mid3 ? `Zeile 2 ist richtig umgedreht, aber in Zeile 3 wurde falsch über Kreuz multipliziert: Richtig ist x · ${r.c} = ${r.b} · ${r.d}.` : level === 1 ? `Außenglieder sind x und ${r.d}, Innenglieder ${r.b} und ${r.c}: x · ${r.d} = ${r.b} · ${r.c}.` : `Nur links wurde umgedreht. Richtig: x : ${r.b} = ${r.d} : ${r.c}.`),
      { ...step("Gib die richtige Lösung an.", [text("x = ", num(r.x, { width: 3, ...(noErr ? {} : { mistakes: [{ value: wx, message: `Das ist ${gen(name)} falsches Ergebnis.`, why: whyWrong, rule: "Außenglieder mal Außenglieder = Innenglieder mal Innenglieder.", next: "Drehe entweder beide Verhältnisse oder keines und multipliziere dann über Kreuz." }] }) }))], `In ${eq} gilt: Außenglieder mal Außenglieder = Innenglieder mal Innenglieder.`, level === 1 ? `x · ${r.d} = ${r.b * r.c}, x = ${r.x}` : `${r.b} · ${r.d} = x · ${r.c}, x = ${r.x}`),
        // ohne Fehler steht die Lösung schon in Zeile 3 – dann entfällt der Schritt
        ...(level === 1 ? { showIf: { step: 0, equals: lines.map((_, i) => i) } } : {}),
        hintRetry: level === 1 ? `Multipliziere zuerst über Kreuz: x · ${r.d} = ${r.b} · ${r.c}.` : `Multipliziere zuerst über Kreuz: x · ${r.c} = ${r.b} · ${r.d}.` },
    ],
  };
}

// ===========================================================================
// Export

export const f7GleichungenBlocks: BlockDef[] = [
  block("term-wert-berechnen", ALL, termWert),
  block("term-wertetabelle", ALL, termWertetabelle),
  block("term-aus-text", ALL, termAusText),
  block("term-in-worten", ALL, termInWorten),
  block("term-sachsituation", ALL, termSachsituation),
  block("term-figurenfolge", ALL, termFigurenfolge),
  block("term-einsetzen-fehler", ALL, termEinsetzenFehler),
  block("term-aequivalenz-pruefen", ALL, termAequivalenz),
  block("term-zusammenfassen", ALL, termZusammenfassen),
  block("term-ausmultiplizieren", ALL, termAusmultiplizieren),
  block("term-umfang", ALL, termUmfang),
  block("term-umformung-fehler", ALL, termUmformungFehler),
  block("gleichung-loesung-pruefen", ALL, gleichungLoesungPruefen),
  block("gleichung-probieren", ALL, gleichungProbieren),
  block("gleichung-loesung-zuordnen", ALL, gleichungLoesungZuordnen),
  block("gleichung-rueckwaerts", ALL, gleichungRueckwaerts),
  block("gleichung-zahlenraetsel", ALL, gleichungZahlenraetsel),
  block("gleichung-rueckwaerts-fehler", ALL, gleichungRueckwaertsFehler),
  block("gleichung-waage", ALL, gleichungWaage),
  block("gleichung-umformung-ausfuehren", ALL, gleichungUmformungAusfuehren),
  block("gleichung-umformung-waehlen", ALL, gleichungUmformungWaehlen),
  block("gleichung-loesen-einseitig", ALL, gleichungLoesenEinseitig),
  block("gleichung-loesen-beidseitig", ALL, gleichungLoesenBeidseitig),
  block("gleichung-vereinfachen-loesen", ALL, gleichungVereinfachen),
  block("gleichung-brueche", ALL, gleichungBrueche),
  block("gleichung-umformung-fehler", ALL, gleichungUmformungFehler),
  block("gleichung-raetsel-beidseitig", ALL, gleichungRaetselBeidseitig),
  block("gleichung-loesungsanzahl", ALL, gleichungLoesungsanzahl),
  block("gleichung-loesungsmenge", ALL, gleichungLoesungsmenge),
  block("gleichung-sonderfall-bilden", ALL, gleichungSonderfallBilden),
  block("gleichung-sonderfall-fehler", ALL, gleichungSonderfallFehler),
  block("gleichung-schachteln", ALL, gleichungSchachteln),
  block("termjagd-zug", ALL, termjagdZug),
  block("termjagd-term-waehlen", ALL, termjagdTermWaehlen),
  block("termjagd-gleichungsfeld", ALL, termjagdGleichungsfeld),
  block("modell-gleichung-aufstellen", ALL, modellGleichungAufstellen),
  block("modell-loesung-deuten", ALL, modellLoesungDeuten),
  block("modell-tarifvergleich", ALL, modellTarifvergleich),
  block("modell-sachaufgabe", ALL, modellSachaufgabe),
  block("verhaeltnis-aufstellen", ALL, verhaeltnisAufstellen),
  block("verhaeltnis-kreuz", ALL, verhaeltnisKreuzK7),
  block("verhaeltnis-sachaufgabe", ALL, verhaeltnisSachaufgabe),
  block("verhaeltnis-fehler", ALL, verhaeltnisFehler),
];
