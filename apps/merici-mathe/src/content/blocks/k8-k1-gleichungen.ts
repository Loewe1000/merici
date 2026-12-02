// Klasse 8 · Kapitel 1 Gleichungen (Wiederholung, wdh-*)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md. Wo der Katalog eine Stufe der Klasse-7-Blöcke
// (f7-k7-gleichungen.ts) beschreibt, wird deren Generator mit passender Stufe aufgerufen (k7(...)); sonst eigene
// Generatoren, die auf util-f7-k7 / util-k8-k1 aufbauen. Neu gegenüber Klasse 7: Ausklammern, Formeln umstellen,
// Lösungsmengen-Feld, Tabellenblatt-Eingrenzen, Verhältnisse aufteilen.

import type { BlockDef, Content, EqChain, FigureItem, Inline, Level, OpChain, Rng, Step, WorkedLine } from "../types";
import { CHAIN_INV, chainNum } from "@schule/luecken/src/content/opchain";
import { chainTex, m } from "@schule/luecken/src/content/math";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { evaluateTerm, formatTerm, parseTerm, termVariables, type TermNode } from "@schule/luecken/src/content/term";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import { lenPick } from "./util-k10-k7";
import { gleichungRueckwaertsAt } from "./f7-k7-gleichungen";
import { verhaeltnisKreuzK8Stufe3 } from "./util-verhaeltnis";
import { backwardText, buildOpChain } from "./util-opchain";
import { evalChainNode, evalInstruction, evalCompact, evalLines, evalSteps, numS, SUPS, W } from "./util-evalsteps";
import {
  add, block, chain, chainRow, choice, choiceH, cmdChoice, cmdN, cmdS, cmdSentence, cmdT, type Cmd, coef, coin, collect, cst, div, type Draft,
  type Eq, eqApply, eqChain, eqS, eqTex, isInt, mo, type Mono, mul, neg, pEval, pi, pick, places, type Poly, polyTex, ps, pt, Q,
  probeStep, probeValueStep, qs, randInt, retry, sample, sel, selH, shuffle, side, solveCmds, step, sub, text, tg, val,
  workedCmdLine, workedSolve,
} from "./util-f7-k7";
import {
  ALL, atRow, chainSteps, dec, disguise, dot, euro, fallPolys, type Fall, gcdN, gen, k7, kv, lcm, NAMES, NAMES_F, NAMES_M,
  num, nz, type Piece, piecesPoly, piecesShow, piecesWrong, pn, reducedExpl, seg, sn, solveCmdsLeft, specFor, withWorked,
} from "./util-k8-k1";

type Gen = (level: Level, rng: Rng) => Draft;

/** Stufe 1–3 auf je einen Generator verteilen */
const byLevel = (g1: Gen, g2: Gen, g3: Gen): Gen => (level, rng) => (level === 1 ? g1 : level === 2 ? g2 : g3)(level, rng);
/** Klasse-7-Generator mit fester Stufe */
const k7at = (id: string, lv: Level): Gen => { const g = k7(id); return (_level, rng) => g(lv, rng); };

const table = (head: Inline[][] | null, rows: Inline[][][], rowHeads = false): Content =>
  (head ? { t: "table", head, rows, ...(rowHeads ? { rowHeads } : {}) } : { t: "table", rows, ...(rowHeads ? { rowHeads } : {}) });

const FACH: Record<number, string> = { 2: "Doppelte", 3: "Dreifache", 4: "Vierfache", 5: "Fünffache", 6: "Sechsfache", 7: "Siebenfache", 8: "Achtfache", 9: "Neunfache", 10: "Zehnfache" };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// Lösungswege (worked): Hilfen für diese Datei


/** Variablen in einem Term durch Zahlen ersetzen (negative in Klammern, „3x“ wird „3 · (…)“) */
export function substVars(show: string, env: Record<string, number>): string {
  return show.replace(/[a-z]/g, (c, off: number) => (c in env ? (/[\d,]/.test(show[off - 1] ?? "") ? " · " : "") + pn(env[c]) : c));
}

/** Satz zum Einsetzen einer Zahl für eine Variable */
const einsetzenText = (v: string, x: number) => `Ich ersetze ${v} durch ${dec(x)}.${x < 0 ? " Eine negative Zahl kommt in Klammern, damit das Minus zur Zahl gehört." : ""} Dann rechne ich Schritt für Schritt.`;

/** Lösungsweg nachträglich an die Schritte eines Entwurfs hängen (für die Klasse-7-Generatoren) */
const withW = (g: Gen, f: (d: Draft, level: Level) => (WorkedLine[] | null | undefined)[]): Gen => (level, rng) => {
  const d = g(level, rng);
  const ws = f(d, level);
  return { ...d, steps: d.steps.map((s, i) => (ws[i]?.length && !s.worked?.length ? { ...s, worked: ws[i]! } : s)) };
};

/** Text aller Zeichenketten in einem Inhalt (für das Auslesen von Entwürfen) */
const plainOf = (x: unknown): string => (typeof x === "string" ? x : Array.isArray(x) ? x.map(plainOf).join("") : x && typeof x === "object" ? Object.values(x as object).map(plainOf).join(" ") : "");

// ===========================================================================
// 1.1 Variablen und Terme

// wdh-term-wert ---------------------------------------------------------------------

function termWert1(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "a", "y", "n"]);
  const a = randInt(rng, 2, 9), b = randInt(rng, 1, 15);
  const T = [
    { show: `${a}${v} − ${b}`, f: (x: number) => a * x - b, line: (g: Inline): Inline[] => [`${a} · (`, g, `) − ${b} = `], s: (x: number) => `${a} · ${pn(x)} − ${b}` },
    { show: `${a}${v} + ${b}`, f: (x: number) => a * x + b, line: (g: Inline): Inline[] => [`${a} · (`, g, `) + ${b} = `], s: (x: number) => `${a} · ${pn(x)} + ${b}` },
    { show: `${b} − ${a}${v}`, f: (x: number) => b - a * x, line: (g: Inline): Inline[] => [`${b} − ${a} · (`, g, ") = "], s: (x: number) => `${b} − ${a} · ${pn(x)}` },
    { show: `−${a}${v} + ${b}`, f: (x: number) => -a * x + b, line: (g: Inline): Inline[] => [`−${a} · (`, g, `) + ${b} = `], s: (x: number) => `−${a} · ${pn(x)} + ${b}` },
  ][randInt(rng, 0, 3)];
  const xs = retry(() => { const p = [nz(rng, -9, 9), nz(rng, -9, 9)]; return p[0] !== p[1] && p.some((x) => x < 0) ? p : null; });
  const worked = xs.flatMap((x, i) => (i === 0 ? evalLines(T.s(x), `${v} = ${dec(x)} einsetzen`, einsetzenText(v, x)) : [evalCompact(T.s(x), `${v} = ${dec(x)}`, `Genauso mit ${v} = ${dec(x)}: ${v} ersetzen, dann ${x < 0 ? "Vorzeichen beachten, " : ""}Punkt vor Strich.`)]));
  const xn = xs.find((x) => x < 0) ?? xs[0];
  const prod = (T.show.startsWith("−") ? -1 : 1) * a * xn;
  return {
    steps: [withWorked({ ...step(
      `Setze die Zahlen für ${v} ein und berechne den Wert des Terms ${T.show}.`,
      // „x = 3 →“ statt „x = 3:“ – der Doppelpunkt las sich wie „geteilt“ (nur Darstellung, Schlüssel wie vorher)
      xs.map((x) => keyLike(text(`${v} = ${dec(x)}  →  `, ...T.line(num(x, { width: 3 })), num(T.f(x), { width: 4, mistakes: x < 0 ? [{ value: T.f(-x), message: "Das Minus gehört zur Zahl: Rechne mit der negativen Zahl in der Klammer." }] : [] })), text(`${v} = ${dec(x)}:   `, ...T.line(num(x, { width: 3 })), num(T.f(x), { width: 4, mistakes: x < 0 ? [{ value: T.f(-x), message: "Das Minus gehört zur Zahl: Rechne mit der negativen Zahl in der Klammer." }] : [] })))),
      `In ${T.show} mit ${v} = ${dec(xn)}: Warum steht die Zahl in Klammern, und was rechnest du zuerst?`,
      xs.map((x) => `${T.s(x)} = ${dec(T.f(x))}`).join("; "),
    ), hintRetry: `In ${T.show} rechnest du zuerst ${T.show.startsWith("−") ? "−" : ""}${a} · ${pn(xn)}${prod === T.f(xn) ? "" : ` = ${dec(prod)}`}.` }, worked)],
  };
}

function termWert3(_level: Level, rng: Rng): Draft {
  const [p, q] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"], ["r", "s"]]);
  const k = randInt(rng, 2, 5);
  const par2 = (n: number) => `Achte auf die Klammer: (−${-n})² = (−${-n}) · (−${-n}) = ${n * n}.`;
  const minus = (w: string) => `−${w}² heißt −(${w} · ${w}): Erst wird quadriert, das Minus davor bleibt stehen.`;
  const forms: { show: string; f: (a: number, b: number) => number; wrong: (a: number, b: number) => number; msg: (a: number, b: number) => string; first: (a: number, b: number) => string }[] = [
    { show: `${p}² − ${k}${q}`, f: (a, b) => a * a - k * b, wrong: (a, b) => (a < 0 ? -a * a - k * b : a * a - k * b), msg: (a) => par2(a), first: (a, b) => { const r = a * a; return `Rechne zuerst ${pn(a)}²${r === a * a - k * b ? "" : ` = ${dec(r)}`}.`; } },
    { show: `${k}${p}² + ${q}`, f: (a, b) => k * a * a + b, wrong: (a, b) => (a < 0 ? -k * a * a + b : k * a * a + b), msg: (a) => par2(a), first: (a, b) => { const r = a * a; return `Rechne zuerst ${pn(a)}²${r === k * a * a + b ? "" : ` = ${dec(r)}`}.`; } },
    { show: `−${p}² + ${k}${q}`, f: (a, b) => -a * a + k * b, wrong: (a, b) => a * a + k * b, msg: () => minus(p), first: (a, b) => { const r = a * a; return `Rechne zuerst ${pn(a)}²${r === -a * a + k * b ? "" : ` = ${dec(r)}`}. Das Minus vor ${p}² bleibt stehen.`; } },
    { show: `${p}² − ${q}²`, f: (a, b) => a * a - b * b, wrong: (a, b) => a * a + b * b, msg: () => minus(q), first: (a, b) => { const r = a * a; return `Rechne zuerst ${pn(a)}²${r === a * a - b * b ? "" : ` = ${dec(r)}`}.`; } },
    { show: `${p} · ${q}² − ${k}`, f: (a, b) => a * b * b - k, wrong: (a, b) => (b < 0 ? -a * b * b - k : a * b * b - k), msg: (_a, b) => par2(b), first: (a, b) => { const r = b * b; return `Rechne zuerst ${pn(b)}²${r === a * b * b - k ? "" : ` = ${dec(r)}`}.`; } },
    { show: `${k}${q} − ${p}²`, f: (a, b) => k * b - a * a, wrong: (a, b) => k * b + a * a, msg: () => minus(p), first: (a, b) => { const r = a * a; return `Rechne zuerst ${pn(a)}²${r === k * b - a * a ? "" : ` = ${dec(r)}`}.`; } },
  ];
  const F = pick(rng, forms);
  const pairs = retry(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < 3; i++) out.push([nz(rng, -5, 5), nz(rng, -6, 6)]);
    if (new Set(out.map((o) => o.join())).size < 3) return null;
    if (out.filter((o) => F.wrong(o[0], o[1]) !== F.f(o[0], o[1])).length < 2) return null;
    if (new Set(out.map((o) => o[0])).size < 2 || new Set(out.map((o) => o[1])).size < 2) return null;
    if (new Set(out.map((o) => F.f(o[0], o[1]))).size < 3) return null;
    return out;
  });
  const a = randInt(rng, 2, 9);
  const c = retry(() => { const z = randInt(rng, 2, 9); return z !== a ? z : null; });
  const w1 = pairs.map(([x, y], i) => {
    const sub2 = substVars(F.show, { [p]: x, [q]: y });
    const title = `${p} = ${dec(x)}, ${q} = ${dec(y)}`;
    return (i === 0 ? evalLines(sub2, `${title} einsetzen`, `Ich ersetze ${p} durch ${pn(x)} und ${q} durch ${pn(y)}. Negative Zahlen kommen in Klammern. Dann rechne ich Schritt für Schritt: erst Potenzen, dann Punkt vor Strich.`) : [evalCompact(sub2, title, `Zeile ${i + 1}: einsetzen, dann ${p}² als ${p} · ${p} rechnen und Punkt vor Strich beachten.`)]);
  });
  return {
    steps: [
      // Pro Zahlenpaar ein Schritt: einsetzen (negative Zahlen in Klammern) und Zeile für Zeile rechnen (Termwert-Kette)
      ...pairs.map(([x, y], i) => {
        const vars = { [p]: Q(x), [q]: Q(y) };
        return withWorked({ ...step(
          evalInstruction(F.show, vars),
          [evalChainNode(F.show, vars)],
          `In ${F.show} mit ${p} = ${dec(x)} und ${q} = ${dec(y)}: Welcher Teil wird zuerst gerechnet?`,
          `${p} = ${dec(x)}, ${q} = ${dec(y)}: ${dec(F.f(x, y))}`,
        ), hintRetry: F.first(x, y) }, w1[i]);
      }),
      withWorked(step(
        "Berechne. Achte genau auf die Klammern.",
        [
          text(`(−${a})² = `, num(a * a, { width: 3, mistakes: [{ value: -a * a, message: `Die Klammer gehört zur Basis: (−${a}) · (−${a}), und Minus mal Minus ergibt Plus.` }] })),
          text(`−${a}² = `, num(-a * a, { width: 3, mistakes: [{ value: a * a, message: `Ohne Klammer wird nur ${a} quadriert, das Minus bleibt davor: −(${a} · ${a}).` }] })),
          text(`−${p}² für ${p} = −${c}:   `, num(-c * c, { width: 3, mistakes: [{ value: c * c, message: `Erst quadrieren: (−${c})² = ${c * c}. Das Minus vor ${p}² bleibt stehen.` }] })),
        ],
        `Bei (−${a})² und −${a}²: Was wird jeweils quadriert?`,
        `(−${a})² = ${a * a}; −${a}² = −${a * a}; −(−${c})² = −${c * c}`,
      ), [
        W("Klammer um das Minus", `Steht die Klammer um die ganze Zahl, wird die negative Zahl quadriert: (−${a})² heißt (−${a}) · (−${a}).`, [`(−${a})² = (−${a}) · (−${a})`, `Minus mal Minus ergibt Plus: = ${a * a}`]),
        W("Minus bleibt stehen", `Ohne Klammer wird nur die ${a} quadriert, das Minus steht davor und bleibt: −${a}² heißt −(${a} · ${a}).`, [`−${a}² = −(${a} · ${a})`, `= −${a * a}`]),
        W(`${p} = −${c} einsetzen`, `Ich ersetze ${p} durch (−${c}). Dann steht −(−${c})²: erst die Klammer quadrieren, das Minus davor bleibt.`, [`−${p}² = −(−${c})²`, `(−${c})² = (−${c}) · (−${c}) = ${c * c}`, `−${c * c}`]),
      ]),
    ],
  };
}


/** Klasse-7-Termwerte (Stufe 2): Zahl einsetzen und schrittweise rechnen, Zahlen aus der Kurzlösung (ein Schritt je Zahl) */
const termWertK7 = withW(k7at("term-wert-berechnen", 2), (d) => d.steps.map((st, i) => {
  const chainGap = st.content.find((c): c is EqChain => c.t === "eqchain");
  if (!chainGap?.eval) return null;
  const v = Object.keys(chainGap.eval.vars)[0] ?? "x";
  const subst = st.explanation.slice(0, st.explanation.lastIndexOf(" = "));
  return i === 0
    ? evalLines(subst, "Zahl einsetzen", `Ich ersetze jedes ${v} durch die Zahl. Eine negative Zahl kommt in Klammern, damit das Minus zur Zahl gehört. Dann rechne ich Schritt für Schritt.`, true)
    : [evalCompact(subst, "Zweite Zahl", `Genauso mit der zweiten Zahl: einsetzen und dann Klammer, Punkt vor Strich und die Vorzeichenregeln beachten.`, true)];
}));

// wdh-term-aufstellen (Lösungswege auch für die Klasse-7-Stufen) --------------------------------------

const FACHN: Record<string, number> = { Doppelte: 2, Dreifache: 3, Vierfache: 4, Fünffache: 5, Sechsfache: 6, Siebenfache: 7, Achtfache: 8, Neunfache: 9, Zehnfache: 10 };
const TEILN: Record<string, number> = { Hälfte: 2, dritte: 3, vierte: 4, fünfte: 5, zehnte: 10 };

/** Rechenwörter einer Beschreibung in der Reihenfolge ihres Auftretens, jeweils mit dem Rechenzeichen */
function phraseKeys(phrase: string): string[] {
  const found: { at: number; row: string }[] = [];
  const find = (re: RegExp, f: (m: RegExpExecArray) => string) => { const m = re.exec(phrase); if (m) found.push({ at: m.index, row: f(m) }); };
  find(/(Doppelte|Dreifache|Vierfache|Fünffache|Sechsfache|Siebenfache|Achtfache|Neunfache|Zehnfache)/, (m) => `„das ${m[1]}“ → mal ${FACHN[m[1]]}`);
  find(/(Hälfte|dritte|vierte|fünfte|zehnte)/, (m) => `„${m[1] === "Hälfte" ? "die Hälfte" : `der ${m[1]} Teil`}“ → durch ${TEILN[m[1]]}`);
  find(/Summe/, () => "„Summe“ → plus");
  find(/Differenz/, () => "„Differenz aus A und B“ → A − B, A steht vorn");
  find(/Produkt/, () => "„Produkt“ → mal");
  find(/Quotient/, () => "„Quotient“ → durch");
  find(/vermehrt/, () => "„vermehrt um“ → plus");
  find(/vermindert/, () => "„vermindert um“ → minus, die Zahl steht vorn");
  find(/multipliziert mit/, () => "„multipliziert mit“ → mal");
  return found.sort((a, b) => a.at - b.at).map((f) => f.row);
}

/** Lösungsweg: eine Beschreibung in einen Term übersetzen */
function phraseWorked(phrase: string, v: string, shown: string): WorkedLine[] {
  const lines: WorkedLine[] = [
    W("Rechenwörter übersetzen", `In „${phrase}“ stecken die Rechenwörter. Jedes Wort sagt, welche Rechnung gemeint ist; die gesuchte Zahl heißt ${v}.`, phraseKeys(phrase)),
    W("Term zusammensetzen", `Ich schreibe die Rechnung in der Reihenfolge der Beschreibung auf${shown.includes("(") ? ". Wird eine Summe oder Differenz als Ganzes weiterverrechnet, steht sie in einer Klammer" : ""}.`, [shown]),
  ];
  const probe = substVars(shown, { [v]: 10 });
  const ev = evalSteps(probe);
  if (ev) lines.push(W("Probe mit einer Zahl", `Zur Kontrolle setze ich ${v} = 10 ein und prüfe, ob die Beschreibung mit der Zahl 10 dasselbe Ergebnis liefert.`, [`${probe} = ${numS(ev.result)}`]));
  return lines;
}

/** alle Lücken eines Schritts in Reihenfolge */
function gapsIn(content: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  walkDraft(content, (o) => { if ("gap" in o) out.push(o); });
  return out;
}

/** Klasse-7-Stufen „Term aus Text“: Auswahl (Stufe 1) und Term-Lücken (Stufe 2, 3) */
const termAusTextW = (d: Draft): WorkedLine[][] => {
  const st = d.steps[0];
  const v = /Die Zahl heißt (\w)\./.exec(st.instruction)?.[1] ?? "x";
  const choiceC = st.content.find((c) => c.t === "choice") as Extract<Content, { t: "choice" }> | undefined;
  if (choiceC) {
    const phrase = /„(.*)“/.exec(st.instruction)?.[1] ?? "";
    return [phraseWorked(phrase, v, choiceC.options[choiceC.answer[0]])];
  }
  const texts = st.content.filter((c): c is Extract<Content, { t: "text" }> => c.t === "text");
  if (texts.length === 1) {
    const phrase = /„(.*)“/.exec(st.instruction)?.[1] ?? "";
    const gap = gapsIn(texts[0])[0] as { answer: string };
    return [phraseWorked(phrase, v, formatTerm(gap.answer))];
  }
  return [texts.flatMap((t) => {
    const first = String(t.parts[0]).replace(/:\s*$/, "").trim();
    const gap = gapsIn(t)[0] as { answer: string };
    return phraseWorked(first.charAt(0).toLowerCase() + first.slice(1), v, formatTerm(gap.answer)).map((l, i) => (i === 0 ? { ...l, title: `„${first.slice(0, 28)}${first.length > 28 ? "…" : ""}“` } : l));
  })];
};

// wdh-term-figurenfolge (Stufe 1: Muster ohne Startwert) --------------------------------------

interface OwnPat { what: string; a: number; b: number; draw: (n: number, x0: number) => { items: FigureItem[]; w: number; h: number } }

/** Muster mit Startwert: Punktreihen mit b Punkten links, Quadratreihe (3n + 1), Dreiecksband (2n + 1), Quadrate mit Diagonale (4n + 1) */
function ownPattern(rng: Rng): OwnPat {
  const k = randInt(rng, 0, 5);
  if (k <= 2) {
    const rows = randInt(rng, 2, 4), extra = randInt(rng, 1, rows + 1);
    return { what: "Punkte", a: rows, b: extra, draw: (n, x0) => {
      const items: FigureItem[] = [];
      for (let j = 0; j < extra; j++) items.push(dot(x0 + 0.5, 1 + j));
      for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) items.push(dot(x0 + 1.7 + i, 1 + r));
      return { items, w: n + 1.2, h: Math.max(rows, extra) + 0.5 };
    } };
  }
  if (k === 3) {
    return { what: "Streichhölzer", a: 3, b: 1, draw: (n, x0) => { const items: FigureItem[] = []; for (let i = 0; i < n; i++) items.push(seg(x0 + 2 * i, 1, x0 + 2 * i + 2, 1), seg(x0 + 2 * i, 3, x0 + 2 * i + 2, 3)); for (let i = 0; i <= n; i++) items.push(seg(x0 + 2 * i, 1, x0 + 2 * i, 3)); return { items, w: 2 * n, h: 3 }; } };
  }
  if (k === 4) {
    return { what: "Streichhölzer", a: 4, b: 1, draw: (n, x0) => { const items: FigureItem[] = []; for (let i = 0; i < n; i++) items.push(seg(x0 + 2 * i, 1, x0 + 2 * i + 2, 1), seg(x0 + 2 * i, 3, x0 + 2 * i + 2, 3), seg(x0 + 2 * i, 3, x0 + 2 * i + 2, 1)); for (let i = 0; i <= n; i++) items.push(seg(x0 + 2 * i, 1, x0 + 2 * i, 3)); return { items, w: 2 * n, h: 3 }; } };
  }
  return { what: "Streichhölzer", a: 2, b: 1, draw: (n, x0) => {
    const items: FigureItem[] = [];
    const P = (j: number): [number, number] => [x0 + 1.2 * j, j % 2 === 0 ? 3 : 1];
    for (let j = 0; j <= n; j++) items.push({ k: "segment", from: P(j), to: P(j + 1) });
    for (let j = 0; j < n; j++) items.push({ k: "segment", from: P(j), to: P(j + 2) });
    return { items, w: 1.2 * (n + 1), h: 3 };
  } };
}

function patternFigure(p: OwnPat): Content {
  const items: FigureItem[] = [];
  let x = 1, h = 0;
  const parts: { x: number; w: number; n: number }[] = [];
  for (let n = 1; n <= 3; n++) {
    const d = p.draw(n, x);
    items.push(...d.items);
    parts.push({ x, w: d.w, n });
    h = Math.max(h, d.h);
    x += d.w + 2.5;
  }
  for (const part of parts) items.push({ k: "text", at: [part.x + part.w / 2, h + 1.3], text: `Figur ${part.n}` });
  return { t: "figure", width: Math.round((x - 1.5) * 10) / 10, height: h + 2, items };
}

/** Lösungsweg „Term für ein Muster finden“: Zunahme je Figur, Startzahl, Term, Probe */
function musterTermWorked(a: number, b: number, what: string, fig?: Content): WorkedLine[] {
  const f = (n: number) => a * n + b;
  return [
    W("Figuren vergleichen", `Ich zähle die ${what} in den ersten Figuren und sehe nach, wie viele von einer Figur zur nächsten dazukommen.`, [`Figur 1: ${f(1)}`, `Figur 2: ${f(2)}  (${f(1)} + ${a})`, `Figur 3: ${f(3)}  (${f(2)} + ${a})`], fig ? { show: [fig] } : {}),
    W("Zunahme je Figur", `Es kommen jedes Mal ${a} ${what} dazu. Diese ${a} gehören zu jeder Figur, also steht ${a} · n im Term.`, [`${a} · n`]),
    W("Startzahl bestimmen", `Mit ${a} · 1 = ${a} käme ich in Figur 1 auf ${a}. Gezählt habe ich ${f(1)}. Es fehlen also ${b}, und die sind in jeder Figur nur einmal da.`, [`${f(1)} − ${a} = ${b}`]),
    W("Term aufschreiben", "Zunahme mal n, dazu die Startzahl. Zur Probe setze ich Figur 2 und 3 ein.", [`${a}n + ${b}`, `n = 2: ${a} · 2 + ${b} = ${f(2)}`, `n = 3: ${a} · 3 + ${b} = ${f(3)}`]),
  ];
}

/** Klasse-7-Stufen „Figurenfolge“ (Stufe 1 und 2) */
const figurenfolgeW = (d: Draft): WorkedLine[][] => {
  const tIdx = d.steps.findIndex((s) => s.instruction.startsWith("Gib einen Term"));
  const gap = gapsIn(d.steps[tIdx].content)[0] as { answer: string };
  const [, a, b] = /^(\d+)n\+(\d+)$/.exec(gap.answer) ?? [];
  const what = /Anzahl der (.+?) in Figur/.exec(d.steps[tIdx].instruction)?.[1] ?? "Teile";
  const fig = d.intro?.[0];
  const out: WorkedLine[][] = d.steps.map(() => []);
  const A = Number(a), B = Number(b);
  out[tIdx] = musterTermWorked(A, B, what, tIdx === 1 && d.steps.length === 2 && d.steps[0].instruction.startsWith("Zähle") ? undefined : fig);
  d.steps.forEach((s, i) => {
    if (s.instruction.startsWith("Zähle")) {
      const rows = [...s.explanation.matchAll(/Figur (\d+): (\d+) · (\d+) \+ (\d+) = (\d+)/g)];
      const ns = rows.map((r) => Number(r[1])).filter((n) => n > 3);
      out[i] = [
        W("Abzählen", `Die Figuren 1 bis 3 sind gezeichnet: Ich zähle die ${what} in jeder Figur.`, [1, 2, 3].map((n) => `Figur ${n}: ${A * n + B}`), fig ? { show: [fig] } : {}),
        W("Zunahme erkennen", `Von Figur zu Figur kommen immer ${A} ${what} dazu. Das gilt auch für die nächsten Figuren.`, [`${A + B} → ${2 * A + B} → ${3 * A + B}: jedes Mal + ${A}`]),
        W("Folge fortsetzen", "Ich zähle die Zunahme dazu, bis ich bei der gesuchten Figur bin.", Array.from({ length: ns.length ? Math.max(...ns) - 3 : 0 }, (_, k) => `Figur ${4 + k}: ${A * (3 + k) + B} + ${A} = ${A * (4 + k) + B}`)),
      ];
    } else if (s.instruction.startsWith("Wie viele")) {
      const big = Number(/Figur (\d+)\?/.exec(s.instruction)?.[1]);
      out[i] = [W("Zahl in den Term einsetzen", `Ich ersetze n im Term ${A}n + ${B} durch ${big}.`, [`${A} · ${big} + ${B}`]), ...evalLines(`${A} · ${big} + ${B}`, "Ausrechnen", "Punkt vor Strich: erst malnehmen, dann dazuzählen.").slice(1)];
    }
  });
  return out;
};

/** Tipps für die Klasse-7-Vorlage: Zahlen aus dem erzeugten Entwurf, ohne den Klasse-7-Generator zu ändern */
const figurenfolgeHints = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  const termStep = d.steps.find((s) => s.instruction.startsWith("Gib einen Term"));
  const termGap = termStep ? gapsIn(termStep.content)[0] as { answer?: string } | undefined : undefined;
  const mt = /^(\d+)n\+(\d+)$/.exec(termGap?.answer ?? "");
  if (!mt || !termStep) return d;
  const a = Number(mt[1]), b = Number(mt[2]);
  const f = (n: number) => a * n + b;
  const what = /Anzahl der (.+?) in Figur/.exec(termStep.instruction)?.[1] ?? "Teile";
  return {
    ...d,
    steps: d.steps.map((s) => {
      if (s.instruction.startsWith("Zähle")) {
        return { ...s, hint: `Wie viele ${what} kommen von Figur 1 zu Figur 2 dazu?` };
      }
      if (s.instruction.startsWith("Gib einen Term")) {
        return {
          ...s,
          hint: level === 1
            ? `In Figur 1 sind es ${f(1)} ${what}, ${a} gehören zu jeder Figur. Wie viele bleiben als fester Rest?`
            : `In Figur 1 sind es ${f(1)} ${what}. Wie viele kommen von Figur 1 zu Figur 2 dazu?`,
          hintRetry: level === 1
            ? `Der feste Rest bleibt in jeder Figur gleich. Für Figur 1 rechnest du ${f(1)} − ${a}.`
            : `In Figur 2 sind es ${f(2)} ${what}. Ziehe die ${f(1)} aus Figur 1 davon ab: ${f(2)} − ${f(1)}.`,
        };
      }
      if (s.instruction.startsWith("Wie viele")) {
        const big = Number(/Figur (\d+)\?/.exec(s.instruction)?.[1]);
        return {
          ...s,
          hint: `Setze ${big} für n ein. Was ergibt ${a} · ${big}, und was zählst du danach noch dazu?`,
          hintRetry: `Von Figur 1 bis Figur ${big} sind es ${big - 1} Schritte der Größe ${a}. Wie viel kommt dabei zu ${f(1)} dazu?`,
        };
      }
      return s;
    }),
  };
};

/** Stufe 3: Term mit Startwert, Umkehrfrage und „Gibt es eine Figur mit …?“ */
function termFigurenfolge3(_level: Level, rng: Rng): Draft {
  const p = ownPattern(rng);
  const f = (n: number) => p.a * n + p.b;
  const whatDat = p.what.endsWith("n") ? p.what : `${p.what}n`;
  const nT = randInt(rng, 18, 60);
  const target = f(nT);
  const yes = coin(rng);
  const M = yes ? f(randInt(rng, 20, 70)) : f(randInt(rng, 20, 70)) + (p.a === 1 ? 0 : randInt(rng, 1, p.a - 1));
  const ok = (M - p.b) % p.a === 0;
  const term = `${p.a}n+${p.b}`;
  return {
    intro: [patternFigure(p)],
    steps: [
      withWorked({ ...step(`Gib einen Term für die Anzahl der ${p.what} in Figur n an.`, [text(`Anzahl ${p.what}: `, tg(term, { vars: ["n"], mistakes: [{ term: `${p.a}n`, message: `Prüfe mit Figur 1: Dort sind es ${f(1)} ${p.what}.` }, { term: `n+${p.a}`, message: `Mit jeder Figur kommen ${p.a} ${p.what} dazu – das ist ${p.a} · n.` }, { term: `${p.a + p.b}n`, message: `Prüfe mit Figur 2: Dort sind es ${f(2)} ${p.what}.` }] }))], `In Figur 1 sind es ${f(1)} ${p.what}, in Figur 2 sind es ${f(2)} ${p.what}. Wie viele kommen je Figur dazu?`, `${p.a}n + ${p.b}`), hintRetry: `Rechne ${f(2)} − ${f(1)}. Wie viel kommt damit je Figur dazu?` }, musterTermWorked(p.a, p.b, p.what)),
      withWorked({ ...step(`Welche Figur hat genau ${target} ${p.what}?`, [text("Figur ", num(nT, { width: 3, mistakes: [{ value: Math.round(target / p.a), message: `Ziehe zuerst ${p.b} ab, dann teile durch ${p.a}.` }] }))], `Welche Zahl ziehst du bei ${target} ${whatDat} ab, damit nur noch Gruppen zu ${p.a} übrig bleiben?`, `${p.a}n = ${target - p.b}, n = ${nT}`), hintRetry: `Ziehe die Startzahl ${p.b} von ${target} ab. Teile das Ergebnis danach durch ${p.a}.` }, workedSolve({ l: [mo(p.a, "n"), mo(p.b)], r: [mo(target)] }, [cmdN("−", p.b), cmdN(":", p.a)], "n")),
      withWorked(step(`Gibt es eine Figur mit genau ${M} ${p.what}n?`, [text("Antwort: ", sel(["ja", "nein"], ok ? 0 : 1))], `Rechne ${M} − ${p.b}. Lässt sich das Ergebnis in lauter Gruppen zu ${p.a} aufteilen?`, ok ? `${M} − ${p.b} = ${M - p.b} = ${p.a} · ${(M - p.b) / p.a}: ja, Figur ${(M - p.b) / p.a}.` : `${M} − ${p.b} = ${M - p.b} ist nicht durch ${p.a} teilbar: nein.`), [
        W("Startzahl abziehen", `Die Startzahl ${p.b} gehört nur einmal zur Figur und nicht zu den gleich großen Gruppen. Sie wird zuerst abgezogen.`, [`${M} − ${p.b} = ${M - p.b}`]),
        W("Teilbarkeit prüfen", `In jeder Figur kommen ${p.a} ${p.what} auf eine Gruppe. Der Rest muss sich deshalb in lauter Gruppen zu ${p.a} aufteilen lassen.`, [(M - p.b) % p.a === 0 ? `${M - p.b} : ${p.a} = ${(M - p.b) / p.a}` : `${M - p.b} : ${p.a} = ${Math.floor((M - p.b) / p.a)} Rest ${(M - p.b) % p.a}`]),
        W("Antwort", ok ? `Das Ergebnis ist eine ganze Zahl: Figur ${(M - p.b) / p.a} hat genau ${M} ${p.what}n. Die Antwort ist ja.` : `Das Ergebnis ist keine ganze Zahl, es gibt also keine Figur mit genau ${M} ${p.what}n. Die Antwort ist nein.`),
      ]),
    ],
  };
}

// wdh-term-tabelle-zuordnen -------------------------------------------------------------------

const valCard = (xs: number[], ys: number[]): Content => table(null, [[["x"], ...xs.map((x) => [dec(x)])], [["Wert"], ...ys.map((y) => [dec(y)])]], true);

function termTabelle12(level: Level, rng: Rng): Draft {
  const v = "x";
  const r = retry(() => {
    let terms: { show: string; f: (x: number) => number }[];
    let decoy: { f: (x: number) => number; why: string; li: number };
    let xs: number[];
    if (level === 1) {
      const as = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3);
      terms = as.map((a) => ({ show: `${a}${v}`, f: (x: number) => a * x }));
      const li = randInt(rng, 0, 2), a0 = as[li];
      decoy = { f: (x) => x + a0, why: `${a0}${v} heißt ${a0} · ${v}, nicht ${v} + ${a0}.`, li };
      xs = sample(rng, [1, 2, 3, 4, 5, 6, 8, 10], 3).sort((p, q) => p - q);
    } else {
      const b0 = nz(rng, -9, -1);
      const a1 = nz(rng, -4, 6), a2 = nz(rng, -4, 6), a3 = nz(rng, -4, 6), b3 = nz(rng, -9, 9);
      if (new Set([a1, a2]).size < 2 || [a1, a2, a3].some((a) => a === 1 || a === -1)) return null;
      const list: [number, number][] = [[a1, b0], [a2, b0], [a3, b3]];
      terms = list.map(([a, b]) => ({ show: ps([mo(a, v), mo(b)]), f: (x: number) => a * x + b }));
      decoy = { f: (x) => a1 * x - b0, why: `Achte auf das Vorzeichen der Zahl im Term ${ps([mo(a1, v), mo(b0)])}.`, li: 0 };
      xs = pick(rng, [[-1, 0, 1, 2], [0, 1, 2, 3], [-2, -1, 0, 1], [-2, 0, 2, 4]]);
    }
    const all = [...terms.map((t) => t.f), decoy.f];
    const sig = all.map((f) => xs.map(f).join());
    if (new Set(sig).size < 4) return null;
    if (new Set(terms.map((t) => t.show)).size < 3) return null;
    return { terms, decoy, xs, all };
  });
  const order = shuffle(rng, [0, 1, 2, 3]);
  const names = ["Tabelle A", "Tabelle B", "Tabelle C", "Tabelle D"];
  const cards = order.map((i) => valCard(r.xs, r.xs.map(r.all[i])));
  const answer = r.terms.map((_, i) => order.indexOf(i));
  // x-Wert, bei dem der Wert des ersten Terms in keiner anderen Tabelle steht
  const hintX = r.xs.find((x) => r.all.filter((f) => f(x) === r.terms[0].f(x)).length === 1);
  const worked12: WorkedLine[] = [
    ...r.terms.map((t, i) => W(`Term ${t.show}`, `Ich setze die x-Werte ${r.xs.map(dec).join(", ")} in ${t.show} ein und suche die Tabelle mit genau diesen Werten.`, [...r.xs.map((x) => `${v} = ${dec(x)}: ${substVars(t.show, { x })} = ${dec(t.f(x))}`), `Die Werte ${r.xs.map((x) => dec(t.f(x))).join(", ")} stehen in ${names[order.indexOf(i)]}.`])),
    W("Übrige Tabelle", `${names[order.indexOf(3)]} bleibt übrig. ${level === 2 ? "Prüfe immer mehrere Werte: Zwei Terme können in einer Spalte denselben Wert haben und trotzdem verschieden sein. " : ""}${r.decoy.why}`),
  ];
  return {
    steps: [withWorked({ ...step(
      "Ordne jedem Term die passende Wertetabelle zu. Eine Tabelle bleibt übrig.",
      [{ t: "match", left: r.terms.map((t) => t.show), right: names, answer, rightCards: cards, mistakes: [{ left: r.decoy.li, right: order.indexOf(3), message: r.decoy.why }] }],
      level === 1 ? `Setze x = ${dec(r.xs[0])} in ${r.terms[0].show} ein. Welche Tabelle zeigt diesen Wert?` : `Vergleiche die Tabellen bei x = ${dec(r.xs[0])} und x = ${dec(r.xs[r.xs.length - 1])}.`,
      r.terms.map((t, i) => `${t.show}: ${names[order.indexOf(i)]}`).join("; "),
    ), hintRetry: hintX === undefined
      ? `Für x = ${dec(r.xs[0])}: ${substVars(r.terms[0].show, { x: r.xs[0] })} = ${dec(r.terms[0].f(r.xs[0]))}. Vergleiche diesen Wert mit den Tabellen.`
      : `Für x = ${dec(hintX)}: ${substVars(r.terms[0].show, { x: hintX })} = ${dec(r.terms[0].f(hintX))}. Diese Zahl steht in nur einer Tabelle.` }, worked12)],
  };
}

function termTabelle3(_level: Level, rng: Rng): Draft {
  const r = retry(() => {
    const s = randInt(rng, -2, 2), d = pick(rng, [2, 3, 5]);
    const mm = nz(rng, -4, 5), b = nz(rng, -9, 9);
    if (mm === 1 && coin(rng, 0.5)) return null;
    const xs = [0, 1, 2, 3].map((i) => s + d * i);
    if (!xs.includes(0) && coin(rng, 0.3)) return null;
    return { xs, mm, b, d, x0: xs[0] };
  });
  const ys = r.xs.map((x) => r.mm * x + r.b);
  const y0 = ys[0];
  const wrongSlope = r.mm + (r.mm > 0 ? pick(rng, [1, 2]) : -pick(rng, [1, 2]));
  const wrongTerm = ps([mo(wrongSlope, "x"), mo(r.b)]);
  const dY = ys[1] - ys[0];
  return {
    steps: [
      withWorked({ ...step(
        "Bestimme den Term zur Wertetabelle.",
        [valCard(r.xs, ys), text("Term: ", tg(pt([mo(r.mm, "x"), mo(r.b)]), { form: "combined", vars: ["x"], width: 8, mistakes: [
          { term: pt([mo(r.mm * r.d, "x"), mo(r.b)]), message: `Die x-Werte wachsen um ${r.d}. Teile die Zunahme der Werte durch ${r.d}.` },
          ...(r.x0 !== 0 ? [{ term: pt([mo(r.mm, "x"), mo(y0)]), message: `${dec(y0)} ist der Wert für x = ${dec(r.x0)}. Gesucht ist der Wert für x = 0.` }] : []),
          { term: pt([mo(-r.mm, "x"), mo(r.b)]), message: "Prüfe das Vorzeichen: Werden die Werte größer oder kleiner, wenn x wächst?" },
        ] }))],
        `In der Tabelle wachsen die x-Werte um ${r.d}: Um wie viel wächst der Wert je Schritt?`,
        `Wenn x um ${r.d} wächst, ändert sich der Wert um ${dec(r.mm * r.d)}, also je 1 um ${dec(r.mm)}. Für x = 0: ${dec(r.b)}. Term: ${ps([mo(r.mm, "x"), mo(r.b)])}`,
      ), hintRetry: `Die Werte ändern sich von ${dec(ys[0])} auf ${dec(ys[1])}, während x um ${r.d} wächst. Teile ${dec(dY)} durch ${r.d}.` }, [
        W("Zunahme der Werte", `Ich vergleiche zwei Spalten: x wächst um ${r.d}, und die Werte ändern sich um ${dec(dY)}.`, [`x: ${dec(r.xs[0])} → ${dec(r.xs[1])}  (+${r.d})`, `Wert: ${dec(ys[0])} → ${dec(ys[1])}  (${dY < 0 ? "−" : "+"}${dec(Math.abs(dY))})`]),
        W("Änderung bei x um 1", `Wenn x um ${r.d} wächst, ändert sich der Wert um ${dec(dY)}. Bei x um 1 ist es der ${r.d}. Teil davon; das ist der Faktor vor x.`, [`${dec(dY)} : ${r.d} = ${dec(r.mm)}`]),
        W("Wert bei x = 0", r.x0 === 0 ? "In der Tabelle steht schon x = 0. Der Wert dort ist die Zahl im Term." : `Die Tabelle beginnt bei x = ${dec(r.x0)}. Ich gehe ${r.x0 > 0 ? `${r.x0} Schritte zurück bis x = 0` : `${-r.x0} Schritte vor bis x = 0`}: Jeder Schritt ändert den Wert um ${dec(r.mm)}.`, r.x0 === 0 ? [`x = 0: ${dec(r.b)}`] : [`${dec(ys[0])} − (${dec(r.mm)}) · (${dec(r.x0)}) = ${dec(r.b)}`]),
        W("Term aufschreiben und prüfen", "Faktor mal x, dazu der Wert bei x = 0. Zur Probe setze ich einen x-Wert aus der Tabelle ein.", [ps([mo(r.mm, "x"), mo(r.b)]), `x = ${dec(r.xs[1])}: ${substVars(ps([mo(r.mm, "x"), mo(r.b)]), { x: r.xs[1] })} = ${dec(ys[1])}`]),
      ]),
      withWorked(step(
        `Jemand behauptet, der Term sei ${wrongTerm}. Woran erkennt man ohne Rechnen, dass das nicht passt?`,
        [choiceH(rng, `Die Werte ändern sich je x-Schritt ${r.d} um ${dec(r.mm * r.d)}, der Term ${wrongTerm} ändert sich je ${r.d} um ${dec(wrongSlope * r.d)}.`, [
          [`Die Tabelle beginnt bei x = ${dec(r.x0)}.`, `Der Startwert sagt nichts über die Steigung: Entscheidend ist, wie stark sich die Werte je Schritt ändern.`],
          ["Weil die Werte nicht durch 2 teilbar sind.", "Teilbarkeit ist hier kein Kriterium – vergleiche die Zunahme je Schritt mit der Änderung des Terms."],
        ])],
        `Vergleiche, um wie viel die Werte je x-Schritt ${r.d} zunehmen, mit der Änderung des Terms je ${r.d}.`,
        `In der Tabelle ändert sich der Wert je ${r.d} um ${dec(r.mm * r.d)}; ${wrongTerm} würde sich je ${r.d} um ${dec(wrongSlope * r.d)} ändern.`,
      ), [
        W("Zunahme in der Tabelle", `Bei x um ${r.d} ändert sich der Wert in der Tabelle um ${dec(dY)}.`, [`${dec(ys[1])} − ${pn(ys[0])} = ${dec(dY)}`]),
        W("Zunahme im Term", `Im Term ${wrongTerm} steht ${dec(wrongSlope)} vor x. Wächst x um ${r.d}, ändert sich der Wert um ${r.d} · ${pn(wrongSlope)}.`, [`${r.d} · ${pn(wrongSlope)} = ${dec(wrongSlope * r.d)}`]),
        W("Vergleich", `${dec(dY)} und ${dec(wrongSlope * r.d)} sind verschieden. Darum passt der Term nicht zur Tabelle: Die Werte ändern sich nicht gleich stark.`),
      ]),
    ],
  };
}

// ===========================================================================
// 1.2 Äquivalente Terme und Termumformungen

/** Termwert-Zeile für zwei Terme: „Term = … = Wert“ als eine Rechenzeile je Term */
const chainStr = (subst: string): string => {
  const ev = evalSteps(subst);
  return ev ? [ev.start, ...ev.steps.map((s) => s.after)].join(" = ") : subst;
};

/** „Term mit Zahl = Wert“ in einer Zeile */
const valStr = (term: string, env: Record<string, number>): string => {
  const sub2 = substVars(term, env);
  const ev = evalSteps(sub2);
  return ev && sub2 !== numS(ev.result) ? `${sub2} = ${numS(ev.result)}` : sub2;
};

/** Zeilen „Werte vergleichen“: je Zahl beide Terme eingesetzt und ausgerechnet */
const valueLines = (v: string, t1: string, t2: string, xs: number[]): WorkedLine[] => xs.map((x, i) => W(
  `${v} = ${dec(x)}`,
  i === 0 ? `Ich setze ${dec(x)} für ${v} in beide Terme ein${x < 0 ? " (negative Zahlen in Klammern)" : ""} und rechne mit Punkt vor Strich.` : `Genauso mit ${v} = ${dec(x)}.`,
  [chainStr(substVars(t1, { [v]: x })), chainStr(substVars(t2, { [v]: x }))],
));

/** Lösungsweg zu „Gleichwertigkeit prüfen“, Stufe 1 (Tabelle und Urteil) */
const aeqTableW = (d: Draft): WorkedLine[][] => {
  const st = d.steps[0];
  const tb = st.content.find((c) => c.t === "table") as Extract<Content, { t: "table" }>;
  const cell = (c: Inline[]) => c.filter((p) => typeof p === "string").join("");
  const [v, t1, t2] = tb.head!.map(cell);
  const xs = tb.rows.map((r) => Number(cell(r[0]).replace("−", "-")));
  const eq = /^Alle Werte/.test(st.explanation);
  return [[
    ...valueLines(v, t1, t2, xs),
    W("Vergleichen", eq ? `In jeder Zeile sind beide Werte gleich. ${st.explanation.replace(/^Alle Werte stimmen überein\. /, "")}` : `${st.explanation} Schon ein einziger Unterschied genügt, damit die Terme nicht äquivalent sind.`),
  ]];
};

/** lineare Normalform a·v + b eines Terms (numerisch aus zwei Werten) */
function linNormal(term: string, v: string): { a: number; b: number; show: string } | null {
  const p = parseTerm(term);
  if (!p.ok) return null;
  const at = (n: number) => evaluateTerm(p.node, { [v]: n });
  const b = at(0), a = at(1) - b;
  if (!Number.isInteger(a) || !Number.isInteger(b) || at(3) !== 3 * a + b) return null;
  return { a, b, show: ps([mo(a, v), mo(b)]) };
}

/** Schritte vom gegebenen Term zur Normalform: Klammer ausmultiplizieren, dann zusammenfassen */
function linSteps(term: string, v: string): string[] {
  const n = linNormal(term, v);
  if (!n) return [term];
  const out = [term];
  const m1 = /^(\d+) · \((.+)\)$/.exec(term), m2 = /^\((.+)\) · (\d+)$/.exec(term);
  const k = m1 ? Number(m1[1]) : m2 ? Number(m2[2]) : 0;
  const inner = m1 ? m1[2] : m2 ? m2[1] : "";
  if (k && inner) {
    const ni = linNormal(inner, v);
    if (ni) {
      out.push(`${k} · ${ps([mo(ni.a, v)])} + ${k} · ${ni.b}`);
      out.push(`${ps([mo(k * ni.a, v)])} + ${k * ni.b}`.replace("+ -", "− "));
    }
  }
  if (out[out.length - 1].replace(/ /g, "") !== n.show.replace(/ /g, "")) out.push(n.show);
  return out;
}

/** Klasse-7-Stufe 2: „Drei Terme sind äquivalent, einer nicht“ */
const aeqOddW = (d: Draft): WorkedLine[][] => {
  const ch = d.steps[0].content.find((c) => c.t === "choice") as Extract<Content, { t: "choice" }>;
  const v = /[a-z]/.exec(ch.options[0])?.[0] ?? "x";
  const odd = ch.options[ch.answer[0]];
  const lines = ch.options.map((o, i) => W(`Term ${i + 1}: ${o}`, i === 0 ? "Ich multipliziere Klammern aus und fasse gleichartige Glieder zusammen, bis jeder Term die Form „Zahl mal Variable plus Zahl“ hat." : "Gleiche Umformung.", [linSteps(o, v).join(" = ")]));
  const forms = ch.options.map((o) => linNormal(o, v)?.show ?? o);
  const oddForm = forms[ch.answer[0]];
  const common = forms.find((_f, i) => i !== ch.answer[0]);
  return [[...lines, W("Vergleichen", `Drei Terme ergeben ${common}, nur ${odd} ergibt ${oddForm}. ${d.steps[0].explanation.split(". ").slice(1).join(". ")}`.trim())]];
};

// wdh-term-aequivalenz (Stufe 3) ---------------------------------------------------------------

function termAequivalenz3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "a", "y"]);
  const AQ = ["äquivalent", "nicht äquivalent"];
  const trulyEq = coin(rng, 0.3);
  if (trulyEq) {
    const k = randInt(rng, 2, 6), mm = randInt(rng, 1, 6);
    const P = coin(rng)
      ? { t1: `${v} · (${v} + ${k})`, t2: `${v}² + ${k}${v}`, f: (x: number) => x * (x + k), why: `Ausmultiplizieren: ${v} · (${v} + ${k}) = ${v}² + ${k}${v}.`, chain: [`${v} · (${v} + ${k}) = ${v} · ${v} + ${v} · ${k}`, `= ${v}² + ${k}${v}`] }
      : { t1: `${k} · (${v} + ${mm}) − ${v}`, t2: `${kv(k - 1, v)} + ${k * mm}`, f: (x: number) => k * (x + mm) - x, why: `Ausmultiplizieren und zusammenfassen: ${k}${v} + ${k * mm} − ${v} = ${kv(k - 1, v)} + ${k * mm}.`, chain: [`${k} · (${v} + ${mm}) − ${v} = ${k} · ${v} + ${k} · ${mm} − ${v}`, `= ${k}${v} + ${k * mm} − ${v}`, `= ${kv(k - 1, v)} + ${k * mm}`] };
    const xs = sample(rng, [0, 1, 2, 3, 4, 5, 6], 2).sort((a, b) => a - b);
    return {
      steps: [
        withWorked(step("Berechne die Werte der beiden Terme.", [table([[v], [P.t1], [P.t2]], xs.map((x) => [[String(x)], [num(P.f(x), { width: 3 })], [num(P.f(x), { width: 3 })]]))], `In der Tabelle: Setze ${v} = ${xs[0]} zuerst in beide Terme ein, dann ${v} = ${xs[1]}.`, xs.map((x) => `${v} = ${x}: ${P.f(x)} und ${P.f(x)}`).join("; ")), valueLines(v, P.t1, P.t2.replace(`${v}²`, `${v} · ${v}`), xs)),
        withWorked(step("Entscheide: Sind die Terme äquivalent (gleichwertig)?", [text("Die Terme sind ", sel(AQ, 0), ".")], `Für ${v} = ${xs[0]} und ${v} = ${xs[1]} sind die Werte gleich. Reicht das schon als Beweis für alle Zahlen?`, P.why), [
          W("Werte sind gleich", "In der Tabelle stimmen die Werte überein. Das ist nur ein Hinweis, denn es sind nur zwei Zahlen geprüft."),
          W("Mit Rechengesetzen umformen", "Für alle Zahlen zugleich zeige ich es, indem ich einen Term mit Rechengesetzen (Ausmultiplizieren, Zusammenfassen) in den anderen umforme.", P.chain),
          W("Ergebnis", "Nach dem Umformen sehen beide Terme gleich aus. Sie sind äquivalent."),
        ]),
        withWorked(step("Warum gilt das für jede Zahl?", [choice(rng, "Man kann den einen Term mit Rechengesetzen in den anderen umformen.", ["Die Werte stimmen für drei Zahlen überein – das reicht.", "In beiden Termen kommt dieselbe Variable vor.", "Beide Terme haben gleich viele Glieder."])], `Für ${v} = ${xs[0]} und ${v} = ${xs[1]} stimmen die Werte: Reicht das für alle Zahlen?`, P.why), [
          W("Einzelne Werte reichen nicht", "Gleiche Werte bei ein paar Zahlen sagen nichts über alle anderen Zahlen."),
          W("Umformen gilt immer", "Rechengesetze gelten für jede Zahl. Lässt sich ein Term damit in den anderen umformen, haben beide für jede Zahl denselben Wert.", P.chain),
        ]),
      ],
    };
  }
  const [p, q] = retry(() => { const s = [randInt(rng, 0, 5), randInt(rng, 1, 6)].sort((a, b) => a - b); return s[0] !== s[1] && s[0] + s[1] >= 2 ? s : null; });
  const pq = p * q, sum = p + q;
  const form = coin(rng);
  const T1 = form ? { show: pq ? `${v}² + ${pq}` : `${v}²`, f: (x: number) => x * x + pq, c: `x*x+${pq}` } : { show: `${v}²`, f: (x: number) => x * x, c: "x*x" };
  const T2 = form ? { show: kv(sum, v), f: (x: number) => sum * x, c: `${sum}*x` } : { show: pq ? `${kv(sum, v)} − ${pq}` : kv(sum, v), f: (x: number) => sum * x - pq, c: `${sum}*x-${pq}` };
  const rr = retry(() => { const x = randInt(rng, 0, 8); return x !== p && x !== q ? x : null; });
  const xs = [p, q];
  const cond = `${T1.c} != ${T2.c}`;
  return {
    steps: [
      withWorked(step("Berechne die Werte der beiden Terme.", [table([[v], [T1.show], [T2.show]], xs.map((x) => [[String(x)], [num(T1.f(x), { width: 3 })], [num(T2.f(x), { width: 3 })]]))], `In der Tabelle: Setze ${v} = ${dec(p)} und ${v} = ${dec(q)} in beide Terme ein.`, xs.map((x) => `${v} = ${dec(x)}: ${dec(T1.f(x))} und ${dec(T2.f(x))}`).join("; ")), valueLines(v, T1.show.replace(`${v}²`, `${v} · ${v}`), T2.show.replace(`${v}²`, `${v} · ${v}`), xs)),
      withWorked(step("Entscheide: Sind die Terme äquivalent (gleichwertig)?", [text("Die Terme sind ", sel(AQ, 1), ".")], `Für ${v} = ${dec(p)} und ${v} = ${dec(q)} stimmen die Werte. Reicht das als Beweis, dass die Terme äquivalent sind?`, `Für ${v} = ${dec(rr)}: ${dec(T1.f(rr))} ≠ ${dec(T2.f(rr))}. Die Terme stimmen nur für einzelne Zahlen überein – nicht äquivalent.`), [
        W("Gleiche Werte beweisen nichts", `Für ${v} = ${dec(p)} und ${v} = ${dec(q)} stimmen die Werte überein. Das sind nur zwei Zahlen; bei anderen Zahlen können die Werte verschieden sein.`),
        ...valueLines(v, T1.show.replace(`${v}²`, `${v} · ${v}`), T2.show.replace(`${v}²`, `${v} · ${v}`), [rr]).map((l) => ({ ...l, title: `Weitere Zahl: ${v} = ${dec(rr)}`, text: `Ich probiere eine Zahl, die noch nicht in der Tabelle steht: ${v} = ${dec(rr)}.` })),
        W("Urteil", `Für ${v} = ${dec(rr)} sind die Werte verschieden (${dec(T1.f(rr))} ≠ ${dec(T2.f(rr))}). Ein einziges solches Beispiel genügt: Die Terme sind nicht äquivalent.`),
      ]),
      withWorked(step("Gib ein Gegenbeispiel an: eine Zahl, für die die Terme verschiedene Werte haben.", [text(`Für ${v} = `, num(rr, { width: 3, accept: cond, mistakes: [{ value: p, message: `Für ${v} = ${p} stimmen die Werte gerade überein.` }, { value: q, message: `Für ${v} = ${q} stimmen die Werte gerade überein.` }] }), " sind die Werte verschieden.")], `Nimm eine Zahl außer ${dec(p)} und ${dec(q)}: Welche Werte ergeben die beiden Terme?`, `Zum Beispiel ${v} = ${dec(rr)}: ${T1.show} = ${dec(T1.f(rr))}, aber ${T2.show} = ${dec(T2.f(rr))}.`), [
        W("Zahl wählen", `Die Zahlen ${dec(p)} und ${dec(q)} sind aus der Tabelle bekannt (dort sind die Werte gleich). Ich wähle eine andere Zahl, z. B. ${dec(rr)}.`),
        ...valueLines(v, T1.show.replace(`${v}²`, `${v} · ${v}`), T2.show.replace(`${v}²`, `${v} · ${v}`), [rr]).map((l) => ({ ...l, title: "Beide Terme berechnen", text: `Ich setze ${dec(rr)} in beide Terme ein.` })),
        W("Werte vergleichen", `${dec(T1.f(rr))} und ${dec(T2.f(rr))} sind verschieden. ${v} = ${dec(rr)} ist also ein Gegenbeispiel.`),
      ]),
    ],
  };
}

/** Klasse-7-Stufen: beim ersten Vorkommen „äquivalent (gleichwertig)“ */
const aeqWording = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  const introIdx = (d.intro ?? []).findIndex((c) => c.t === "text" && c.parts.some((p) => typeof p === "string" && p.includes("äquivalent")));
  if (introIdx >= 0) {
    const intro = [...d.intro!];
    const c = intro[introIdx] as Extract<Content, { t: "text" }>;
    let done = false;
    intro[introIdx] = { ...c, parts: c.parts.map((p) => { if (!done && typeof p === "string" && p.includes("äquivalent")) { done = true; return p.replace("äquivalent", "äquivalent (gleichwertig)"); } return p; }) };
    return { ...d, intro };
  }
  const s0 = d.steps[0];
  const instruction = /äquivalent/.test(s0.instruction)
    ? s0.instruction.replace("äquivalent", "äquivalent (gleichwertig)")
    : s0.instruction.replace("Entscheide dann.", "Entscheide dann, ob sie äquivalent (gleichwertig) sind.");
  return { ...d, steps: [{ ...s0, instruction }, ...d.steps.slice(1)] };
};


/** alle Objekte eines Aufgabenentwurfs besuchen (für kleine Anpassungen an Klasse-7-Entwürfen) */
function walkDraft(node: unknown, fn: (o: Record<string, unknown>) => void): void {
  if (Array.isArray(node)) node.forEach((n) => walkDraft(n, fn));
  else if (node && typeof node === "object") { fn(node as Record<string, unknown>); Object.values(node).forEach((n) => walkDraft(n, fn)); }
}

/** Umformung angeben: Rückmeldung passend zur Frage „Welcher Befehl erzeugt die zweite Zeile?“ */
const cmdFeedback = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  walkDraft(d.steps, (o) => {
    if (o.gap !== "select" || !Array.isArray(o.mistakes)) return;
    o.mistakes = (o.mistakes as { message: string; next?: string }[]).map((m) => ({
      ...m,
      message: m.message.startsWith("Prüfe das Rechenzeichen") ? m.message : "Rechne den Befehl auf beiden Seiten aus. Kommt dann genau die zweite Zeile heraus?",
      ...(m.next ? { next: "Vergleiche die beiden Zeilen: Was hat sich auf beiden Seiten verändert?" } : {}),
    }));
  });
  return d;
};

/** Hauptnenner: ein anderes gemeinsames Vielfaches ist ein Fehler mit Hinweis (die Folgezeilen passen sonst nicht) */
const strictHN = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  walkDraft(d.steps, (o) => {
    if (o.gap !== "number" || !Array.isArray(o.mistakes)) return;
    o.mistakes = (o.mistakes as { message: string; remark?: boolean }[]).map((m) => (m.remark && /geht auch/.test(m.message) ? { ...m, remark: false, message: "Diese Zahl ist durch alle Nenner teilbar, es ginge also auch. Gefragt ist aber der Hauptnenner, das kleinste gemeinsame Vielfache – so bleiben die Zahlen klein." } : m));
  });
  return d;
};


/** Klasse-7-Deuten: bei „Warum nicht sinnvoll?“ gleich lange, sachbezogene Optionen (richtige kürzer gefasst), Rückmeldungen; Name wechselt */
const deutenOptions = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  const nm = pick(rng, NAMES_F);
  walkDraft(d, (o) => {
    for (const [key, val2] of Object.entries(o)) if (typeof val2 === "string" && val2.includes("Mia")) o[key] = val2.replace(/Mia/g, nm);
    if (Array.isArray(o.parts)) o.parts = (o.parts as unknown[]).map((p) => (typeof p === "string" ? p.replace(/Mia/g, nm) : p));
    if (Array.isArray(o.options)) o.options = (o.options as unknown[]).map((p) => (typeof p === "string" ? p.replace(/Mia/g, nm) : p));
  });
  const introText = (d.intro ?? []).map((c) => (c.t === "text" ? c.parts.filter((p) => typeof p === "string").join("") : "")).join(" ");
  const nums = (introText.match(/\d+(?:,\d+)?/g) ?? []).map((z) => z.replace(",", "."));
  const m2 = /Lösung: x = (−?[\d,]+)/.exec(introText);
  if (!m2) return d;
  const xs = m2[1], xv = Number(xs.replace("−", "-").replace(",", "."));
  const ctx = (d.context ?? "").replace("deuten: ", "");
  let correct: string[], wrongs: { text: string; msg: string }[][];
  if (ctx === "sparen") {
    const [s0, w, z] = nums.map(Number);
    correct = ["Negative Wochen gibt es nicht.", "Es gibt keine negative Anzahl von Wochen.", `${nm} hat schon jetzt mehr als ${z} € gespart.`];
    wrongs = [
      [{ text: `${nm} spart pro Woche zu wenig, deshalb klappt es nicht.`, msg: `Mit mehr Geld pro Woche wäre es noch schlimmer: ${nm} hat schon jetzt ${s0} €.` }, { text: `${nm} müsste mehr als ${w} € pro Woche sparen.`, msg: `Mehr sparen hilft nicht – ${nm} hat schon jetzt mehr als ${z} €.` }],
      [{ text: `${-xv} Wochen lang gibt ${nm} Geld aus.`, msg: `Im Text gibt ${nm} kein Geld aus, sondern legt jede Woche ${w} € dazu.` }, { text: `Man lässt das Minus weg: ${-xv} Wochen.`, msg: `Nach ${-xv} Wochen hätte ${nm} ${s0 + w * -xv} €, nicht ${z} €.` }],
      [{ text: "Die Lösung ist keine ganze Zahl.", msg: `${xs} ist eine ganze Zahl. Was bedeutet aber das Minus hier?` }],
    ];
  } else if (ctx === "tank") {
    const [v0, dd, z] = nums.map(Number);
    correct = ["Negative Tage gibt es nicht.", "Es gibt keine negative Anzahl von Tagen.", `Im Fass sind schon jetzt weniger als ${z} ℓ.`];
    wrongs = [
      [{ text: "Pro Tag wird zu wenig Wasser entnommen.", msg: `Durch Entnehmen wird es nie mehr Wasser – im Fass sind erst ${v0} ℓ.` }, { text: `Das Fass ist nach ${-xv} Tagen leer.`, msg: `Nach ${-xv} Tagen wären noch ${v0 - dd * -xv} ℓ im Fass.` }],
      [{ text: `Man lässt das Minus weg: ${-xv} Tage.`, msg: `Nach ${-xv} Tagen wären es ${v0 - dd * -xv} ℓ, nicht ${z} ℓ.` }, { text: "Es regnet zwischendurch, deshalb passt es.", msg: "Vom Regen steht nichts im Text. Was bedeutet das Minus?" }],
      [{ text: "Die Lösung ist keine ganze Zahl.", msg: `${xs} ist eine ganze Zahl. Was bedeutet aber das Minus hier?` }],
    ];
  } else {
    correct = [`Es gibt keine ${xs} Kinder.`, "Eine halbe Anzahl Kinder gibt es nicht.", `${xs} Kinder kann es nicht geben, die Angaben passen nicht.`];
    wrongs = [
      [{ text: `Man rundet auf ${Math.ceil(xv)} Kinder auf, dann stimmt es.`, msg: `Mit ${Math.ceil(xv)} Kindern ergäbe sich ein anderer Betrag.` }, { text: `Man rundet auf ${Math.floor(xv)} Kinder ab, dann stimmt es.`, msg: `Mit ${Math.floor(xv)} Kindern ergäbe sich ein anderer Betrag.` }],
      [{ text: "Die Grundgebühr zahlt jedes Kind einzeln.", msg: "Die Grundgebühr fällt nur einmal an – so steht es im Text." }, { text: "Die Grundgebühr darf man nicht abziehen.", msg: "Das Abziehen der Grundgebühr ist richtig. Schau auf das Ergebnis." }],
      [{ text: "Die Lösung ist negativ.", msg: `${xs} ist nicht negativ. Kann man ${xs} Kinder haben?` }],
    ];
  }
  return { ...d, steps: d.steps.map((st) => {
    if (!/nicht sinnvoll\?/.test(st.instruction)) return st;
    const pk = lenPick(rng, correct, wrongs.map((l) => l.map((w) => w.text)));
    const all = wrongs.flat();
    const opts = shuffle(rng, [pk.correct, ...pk.wrongs]);
    return { ...st, content: st.content.map((c) => (c.t !== "choice" ? c : { ...c, options: opts, answer: [opts.indexOf(pk.correct)], mistakes: pk.wrongs.map((w) => ({ option: opts.indexOf(w), message: all.find((x) => x.text === w)!.msg })) })) };
  }) };
};

/** Fehlende Seite ergänzt die beschriftete Teilstrecke zur gegenüberliegenden Seite (K7-Tipp führte in die Irre) */
const umfangHint = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  return { ...d, steps: d.steps.map((s) => s.hint.includes("Vergleiche mit der gegenüberliegenden Seite") ? { ...s, hint: "Die fehlende Seite ergänzt die beschriftete Teilstrecke zur gegenüberliegenden Seite: Rechne gegenüberliegende Seite minus beschriftete Teilstrecke." } : s) };
};

/** Wanderung: jede Bruchangabe bekommt ihre eigene Etappe (Mittagspause, Rast, Kaffee) */
const wanderEtappen = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  if (!(d.context ?? "").startsWith("modell: wanderung")) return d;
  const intro = (d.intro ?? []).map((c) => {
    if (c.t !== "text" || c.parts.filter((p) => typeof p === "object" && "frac" in p).length < 3) return c;
    return { ...c, parts: c.parts.map((p) => {
      if (typeof p === "string" && p.includes("der Strecke, bis zum Kaffee weitere")) return p.replace("der Strecke, bis zum Kaffee weitere", "der Strecke, bis zur Rast weitere");
      if (p === " und ") return ", bis zum Kaffee weitere ";
      return p;
    }) };
  });
  return { ...d, intro };
};

/** gleichwertige, aber andere Schreibweisen eines linearen Terms (nur ganze Koeffizienten) */
function linearForms(node: TermNode): string[] | null {
  const vars = [...termVariables(node)];
  if (vars.length !== 1) return null;
  const v = vars[0];
  const at = (n: number) => evaluateTerm(node, { [v]: n });
  const b = at(0), a = at(1) - b;
  if (!Number.isInteger(a) || !Number.isInteger(b) || at(2) !== 2 * a + b) return null;
  const body = (a === 1 ? "" : a === -1 ? "−" : String(a)) + v;
  const sign = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);
  const nStr = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));
  const out = [body + (b === 0 ? "" : sign(b))];
  if (b !== 0) out.push(`${nStr(b)}${sign(a)}${v}`);
  if (b % a === 0) out.push(`${nStr(a)}(${v}${sign(b / a)})`);
  if (Math.abs(a) > 1) out.push(`${nStr(a)}(${v})${b === 0 ? "" : sign(b)}`, b === 0 ? "" : `${nStr(b)}${sign(a)}(${v})`);
  out.push(body + sign(b - 1) + "+1");
  return out.filter(Boolean);
}

/** Strukturform eines Terms: gleiche Form bei vertauschten Faktoren eines Produkts (4 · (2a + 3) und (2a + 3) · 4) */
function shapeKey(n: TermNode): string {
  switch (n.type) {
    case "num": return `n${n.value}`;
    case "var": return `v${n.name}`;
    case "const": return `c${n.name}`;
    case "neg": return `neg(${shapeKey(n.arg)})`;
    case "paren": return shapeKey(n.arg);
    case "pow": return `pow(${shapeKey(n.base)},${n.exp})`;
    case "sqrt": return `sqrt(${shapeKey(n.arg)})`;
    case "fn": return `fn${n.name}(${shapeKey(n.arg)})`;
    case "exp": return `exp(${shapeKey(n.arg)})`;
    case "tpow": return `tpow(${shapeKey(n.base)},${shapeKey(n.exp)})`;
    case "bin": {
      if (n.op === "*" || n.op === "+") return `${n.op}[${[shapeKey(n.left), shapeKey(n.right)].sort().join(",")}]`;
      return `${n.op}(${shapeKey(n.left)},${shapeKey(n.right)})`;
    }
  }
}

/** Gleichwertigkeits-Auswahl: nur umgestellte (strukturgleiche) Optionen durch eine andere gleichwertige Schreibweise ersetzen */
const aeqOptions = (g: Gen): Gen => (level, rng) => {
  const d = g(level, rng);
  walkDraft(d.steps, (o) => {
    if (o.t !== "choice" || !Array.isArray(o.options) || (o.options as unknown[]).length < 4) return;
    const c = o as { options: string[] };
    const parsed = c.options.map((s) => parseTerm(s));
    const keys: (string | null)[] = parsed.map((q) => (q.ok ? shapeKey(q.node) : null));
    const seen = new Set<string>();
    for (let i = 0; i < parsed.length; i++) {
      const p = parsed[i];
      if (!p.ok) continue;
      const key = shapeKey(p.node);
      if (!seen.has(key)) { seen.add(key); continue; }
      const forms = linearForms(p.node);
      if (!forms) continue;
      const next = forms.find((s) => { const q = parseTerm(s); return q.ok && !keys.includes(shapeKey(q.node)); });
      if (!next) continue;
      c.options[i] = next;
      const q = parseTerm(next);
      keys[i] = q.ok ? shapeKey(q.node) : null;
    }
  });
  return d;
};

// wdh-term-zusammenfassen: Lösungsweg ---------------------------------------------------------------------

/** Summe wie „3,5a − 2 + a“ als Polynom einlesen (ein Buchstabe als Variable, Dezimalkomma) */
function polyOfString(str: string): Poly {
  const parts = str.replace(/\s/g, "").replace(/−/g, "-").replace(/-/g, "+-").split("+").filter(Boolean);
  return parts.map((part) => {
    const m2 = /^(-?)(\d+(?:,\d+)?)?([a-z])?$/.exec(part);
    if (!m2) return mo(0);
    const c = m2[2] ? Number(m2[2].replace(",", ".")) : 1;
    return mo(m2[1] ? -c : c, m2[3] ?? "");
  });
}

/** Lösungsweg: gleichartige Glieder sortieren und je Gruppe zusammenfassen */
function zusammenfassenLines(shown: Poly, label = ""): WorkedLine[] {
  const vars = [...new Set(shown.map((t) => t.v))];
  const regrouped = vars.flatMap((g) => shown.filter((t) => t.v === g));
  const lines: WorkedLine[] = [W(`${label}Gleichartige Glieder sortieren`, "Glieder mit derselben Variablen gehören zusammen, Zahlen ohne Variable bilden eine eigene Gruppe. Das Rechenzeichen vor einem Glied wandert mit.", ps(shown) === ps(regrouped) ? [ps(shown)] : [ps(shown), `= ${ps(regrouped)}`])];
  for (const g of vars) {
    const gs = shown.filter((t) => t.v === g);
    const sum = collect(gs);
    const res = sum.length ? ps(sum) : "0";
    if (!g && gs.length === 1) lines.push(W(`${label}Zahl`, "Es gibt nur eine Zahl ohne Variable. Sie bleibt, wie sie ist.", [ps(gs)]));
    else if (!g) lines.push(W(`${label}Zahlen zusammenrechnen`, "Die Zahlen ohne Variable rechne ich mit ihren Vorzeichen zusammen.", [`${ps(gs)} = ${res}`]));
    else if (gs.length === 1) lines.push(W(`${label}${g}-Glied`, `Es gibt nur ein Glied mit ${g}. Es bleibt, wie es ist.`, [ps(gs)]));
    else lines.push(W(`${label}${g}-Glieder zusammenfassen`, `Die ${g}-Glieder haben dieselbe Variable. Ich addiere nur die Zahlen vor ${g} und behalte ${g} bei.`, [`${ps(gs)} = (${ps(gs.map((t) => ({ c: t.c, v: "" })))})${g} = ${res}`]));
  }
  lines.push(W(`${label}Ergebnis`, "Ich schreibe die zusammengefassten Gruppen hintereinander.", [`${ps(shown)} = ${ps(collect(shown))}`]));
  return lines;
}

/** Klasse-7-Stufe 2 „Zusammenfassen“: Lösungsweg zu jeder Zeile */
const zusammenfassenK7W = (d: Draft): WorkedLine[][] => {
  const texts = d.steps[0].content.filter((c): c is Extract<Content, { t: "text" }> => c.t === "text");
  return [texts.flatMap((t, i) => zusammenfassenLines(polyOfString(String(t.parts[0]).replace(/\s*=\s*$/, "")), texts.length > 1 ? `Aufgabe ${i + 1}: ` : ""))];
};

// wdh-term-zusammenfassen (Stufe 2 und 3) -----------------------------------------------------------

const dq1 = (rng: Rng, lo: number, hi: number) => Q(nz(rng, lo, hi), 10);

function termZusammenfassen2(_level: Level, rng: Rng): Draft {
  const make = () => retry(() => {
    const v = pick(rng, ["a", "x", "y", "z", "b"]);
    const a1 = dq1(rng, -45, 45), a2 = dq1(rng, -45, 45), b1 = dq1(rng, -90, 90), b2 = coin(rng) ? Q(nz(rng, -12, 12)) : dq1(rng, -90, 90);
    if (add(a1, a2).n === 0 || add(b1, b2).n === 0) return null;
    if ([a1, a2].every((x) => x.n > 0) || [a1, a2, b1, b2].every(isInt)) return null;
    const terms = shuffle(rng, [mo(a1, v), mo(b1), mo(a2, v), mo(b2)]);
    if (terms[0].c.n < 0) return null;
    const res = collect(terms);
    const absA = add(Q(Math.abs(a1.n), a1.d), Q(Math.abs(a2.n), a2.d));
    return { v, terms, res, mistakes: [
      { term: pt([mo(absA, v), mo(add(b1, b2))]), message: "Das Rechenzeichen vor einem Glied gehört zu diesem Glied." },
      { term: pt([mo(add(add(a1, a2), add(b1, b2)), v)]), message: `Zahlen und Vielfache von ${v} sind nicht gleichartig.` },
      { term: pt([mo(neg(add(a1, a2)), v), mo(add(b1, b2))]), message: `Prüfe das Vorzeichen vor dem ${v}-Glied.` },
    ] };
  });
  const items = retry(() => { const two = [make(), make()]; return ps(two[0].terms) !== ps(two[1].terms) ? two : null; });
  const first = items[0];
  const firstSum = coef(collect(first.terms), first.v);
  return {
    steps: [
      withWorked({ ...step(
        "Fasse zusammen.",
        items.map((it) => text(`${ps(it.terms)} = `, tg(pt(it.res), { form: "combined", vars: [it.v], mistakes: it.mistakes, width: 10 }))),
        `In ${ps(items[0].terms)}: Welche Glieder zählen dasselbe? Fasse sie getrennt zusammen.`,
        items.map((it) => `${ps(it.terms)} = ${ps(it.res)}`).join("; "),
      ), hintRetry: `In Aufgabe 1 ergeben die ${first.v}-Glieder zusammen ${ps([mo(firstSum, first.v)])}. Fasse dann die Zahlen getrennt zusammen.` }, items.flatMap((it, i) => zusammenfassenLines(it.terms, `Aufgabe ${i + 1}: `))),
      withWorked(step(
        "Warum lassen sich gleichartige Glieder zusammenfassen?",
        [choiceH(rng, "Weil gleichartige Glieder dieselbe Variable haben: Ihre Koeffizienten werden addiert.", [
          ["Weil man alle Zahlen und alle Variablen einfach addieren darf.", `Zahlen und Vielfache der Variablen sind nicht gleichartig, z. B. $3${items[0].v}$ und $5$.`],
          ["Weil das Rechenzeichen vor einem Glied nicht dazugehört.", "Das Rechenzeichen vor einem Glied gehört zu diesem Glied: $−3x + 5x = 2x$."],
        ])],
        "In Aufgabe 1: Welche Glieder zählen dasselbe?",
        `Gleichartige Glieder haben dieselbe Variable: ${items.map((it) => `${ps(it.terms)} = ${ps(it.res)}`).join("; ")}`,
      ), [
        W("Beispiel prüfen", `Ich nehme ein Beispiel aus der Aufgabe und setze eine Zahl ein, z. B. ${items[0].v} = 10. Der Term vor und nach dem Zusammenfassen muss denselben Wert haben.`, [`vorher: ${valStr(ps(items[0].terms), { [items[0].v]: 10 })}`, `nachher: ${valStr(ps(items[0].res), { [items[0].v]: 10 })}`]),
        W("Warum das klappt", `Gleichartige Glieder haben dieselbe Variable: ${items[0].v} steht für dieselbe Zahl. Die Koeffizienten werden addiert, so wie 3 Äpfel und 4 Äpfel zusammen 7 Äpfel sind. Zahlen und Vielfache von ${items[0].v} zählen dagegen etwas Verschiedenes.`),
      ]),
    ],
  };
}

function termZusammenfassen3(_level: Level, rng: Rng): Draft {
  const [p, q] = pick(rng, [["a", "b"], ["x", "y"], ["m", "n"], ["u", "v"], ["r", "s"]]);
  const r = retry(() => {
    const cf = () => (coin(rng, 0.5) ? dq1(rng, -45, 45) : Q(nz(rng, -6, 6)));
    const a1 = cf(), a2 = cf(), b1 = cf(), b2 = cf(), c1 = Q(nz(rng, -12, 12)), c2 = coin(rng) ? Q(nz(rng, -9, 9)) : dq1(rng, -60, 60);
    const sa = add(a1, a2), sb = add(b1, b2), sc = add(c1, c2);
    if (sa.n === 0 || sb.n === 0 || sc.n === 0) return null;
    if ([a1, a2, b1, b2, c1, c2].every(isInt)) return null;
    if ([a1, a2, b1, b2].filter((x) => x.n < 0).length < 2) return null;
    const terms = shuffle(rng, [mo(a1, p), mo(b1, q), mo(c1), mo(a2, p), mo(b2, q), mo(c2)]);
    if (terms[0].c.n < 0 || terms[0].v === "") return null;
    return { terms, sa, sb, sc };
  });
  const res = collect(r.terms);
  const pTerms = r.terms.filter((t) => t.v === p);
  return {
    steps: [
      withWorked({ ...step(
        "Fasse zusammen.",
        [text(`${ps(r.terms)} = `, tg(pt(res), { form: "combined", vars: [p, q], width: 12, mistakes: [
          { term: pt([mo(add(r.sa, r.sb), p), mo(r.sc)]), message: `${p} und ${q} sind nicht gleichartig – fasse sie getrennt zusammen.` },
          { term: pt([mo(add(r.sa, r.sb), p + q), mo(r.sc)]), message: `${p} und ${q} sind nicht gleichartig – fasse sie getrennt zusammen.` },
        ] }))],
        `Welche Glieder in ${ps(r.terms)} haben dieselbe Variable? Fasse ${p}-Glieder, ${q}-Glieder und Zahlen getrennt zusammen.`,
        `${p}-Glieder: ${ps([mo(r.sa, p)])}; ${q}-Glieder: ${ps([mo(r.sb, q)])}; Zahlen: ${qs(r.sc)}. Ergebnis: ${ps(res)}`,
      ), hintRetry: `Fasse zuerst die ${p}-Glieder zusammen: ${ps(pTerms)} = ${ps([mo(r.sa, p)])}. Dann getrennt die ${q}-Glieder und die Zahlen.` }, zusammenfassenLines(r.terms)),
      withWorked(step(
        `Warum lassen sich ${p}-Glieder und ${q}-Glieder nicht zusammenfassen?`,
        [choiceH(rng, `Weil ${p} und ${q} verschiedene Variablen sind: Nur gleichartige Glieder werden jeweils addiert.`, [
          ["Weil man nur positive Glieder zusammenfassen darf.", "Auch negative gleichartige Glieder werden zusammengefasst – entscheidend ist die gleiche Variable."],
          ["Weil zuerst die Zahlen zusammengefasst werden müssen.", "Die Reihenfolge ist frei; gleichartige Glieder werden jeweils getrennt zusammengefasst."],
        ])],
        `In Aufgabe 1: Was würde aus den ${p}- und ${q}-Gliedern, wenn dahinter dieselbe Variable stünde?`,
        `${p}-Glieder: ${ps([mo(r.sa, p)])}; ${q}-Glieder: ${ps([mo(r.sb, q)])}; Zahlen: ${qs(r.sc)}.`,
      ), (() => {
        const [x1, x2] = [[2, 5], [3, 7], [4, 9]].find(([u, w]) => Math.abs(val(r.sa) * u + val(r.sb) * w - (val(r.sa) + val(r.sb)) * u) > 1e-9)!;
        const right = val(r.sa) * x1 + val(r.sb) * x2, wrong = (val(r.sa) + val(r.sb)) * x1;
        return [
          W("Ausprobieren", `Ich setze zum Beispiel ${p} = ${x1} und ${q} = ${x2} ein. Wären ${p}-Glieder und ${q}-Glieder gleichartig, dürfte ich ${ps([mo(r.sa, p), mo(r.sb, q)])} auch als (${ps([mo(r.sa), mo(r.sb)])}) · ${p} schreiben.`, [valStr(ps([mo(r.sa, p), mo(r.sb, q)]), { [p]: x1, [q]: x2 }), valStr(`(${ps([mo(r.sa), mo(r.sb)])}) · ${p}`, { [p]: x1 })]),
          W("Folgerung", `Die Werte sind verschieden (${dec(right)} ≠ ${dec(wrong)}): ${p} und ${q} stehen für verschiedene Zahlen. Darum sind ${p}-Glieder und ${q}-Glieder nicht gleichartig – sie bleiben getrennt. Nur Glieder mit derselben Variablen werden addiert.`),
        ];
      })()),
    ],
  };
}

/** Lösungsweg: Klammern auflösen (Distributivgesetz) und zusammenfassen */
function klammerLines(list: Piece[], label = ""): WorkedLine[] {
  const lines: WorkedLine[] = [];
  const flat: Poly = [];
  list.forEach((pc) => {
    if ("mono" in pc) { flat.push(pc.mono); return; }
    const k = pc.k;
    const part = (t: Mono) => `${pn(k)} · ${t.c.n < 0 ? `(${ps([t])})` : ps([t])}`;
    const exp = pc.inner.map((t) => ({ c: mul(t.c, Q(k)), v: t.v }));
    flat.push(...exp);
    const head = `${k < 0 ? "−" : ""}${Math.abs(k) === 1 ? "" : dec(Math.abs(k))}(${ps(pc.inner)})`;
    const why = k === -1 ? "Ein Minus vor der Klammer heißt: mal (−1). Jedes Vorzeichen in der Klammer dreht sich um." : k < 0 ? `Vor der Klammer steht ${dec(k)}: Jedes Glied in der Klammer wird mit ${dec(k)} multipliziert. Minus mal Plus ergibt Minus, Minus mal Minus ergibt Plus.` : `Vor der Klammer steht ${k}: Jedes Glied in der Klammer wird mit ${k} multipliziert (Distributivgesetz), nicht nur das erste.`;
    lines.push(W(`${label}Klammer auflösen`, why, [`${head} = ${pc.inner.map(part).join(" + ")}`, `= ${ps(exp)}`]));
  });
  const regrouped = [...new Set(flat.map((t) => t.v))].flatMap((g) => flat.filter((t) => t.v === g));
  const res = collect(flat);
  if (new Set(flat.map((t) => t.v)).size < flat.length) lines.push(W(`${label}Zusammenfassen`, "Jetzt sind alle Klammern weg. Ich sortiere gleichartige Glieder (mit ihren Vorzeichen) und fasse sie zusammen.", [ps(flat), ...(ps(regrouped) !== ps(flat) ? [`= ${ps(regrouped)}`] : []), `= ${ps(res)}`]));
  return lines;
}

// wdh-term-klammern --------------------------------------------------------------------------------

function innerPoly(rng: Rng, v: string, maxA = 5): Poly {
  const a = randInt(rng, 1, maxA), b = randInt(rng, 1, 9);
  const minus = coin(rng);
  return coin(rng, 0.7) ? [mo(a, v), mo(minus ? -b : b)] : [mo(b), mo(minus ? -a : a, v)];
}

function termKlammern(level: Level, rng: Rng): Draft {
  const make = () => retry(() => {
    const v = pick(rng, ["x", "a", "y", "b"]);
    let list: Piece[];
    if (level === 1) {
      const k = randInt(rng, 2, 9), c = nz(rng, -6, 8), d = nz(rng, -12, 12);
      const br: Piece = { k, inner: innerPoly(rng, v) };
      list = pick(rng, [[br, { mono: mo(c, v) }], [{ mono: mo(Math.abs(c), v) }, br], [br, { mono: mo(d) }], [{ mono: mo(Math.abs(d)) }, br]]);
    } else if (level === 2) {
      const k = randInt(rng, 2, 6), c = nz(rng, -6, 9), d = randInt(rng, 2, 20);
      const inner = innerPoly(rng, v);
      list = pick(rng, [
        [{ mono: mo(Math.abs(c) + 1, v) }, { k: -1, inner }],
        [{ mono: mo(d) }, { k: -1, inner }],
        [{ k: -k, inner }, { mono: mo(c, v) }],
        [{ mono: mo(Math.abs(c) + 1, v) }, { k: -k, inner }],
        [{ k: -k, inner }, { mono: mo(d) }],
      ] as Piece[][]);
    } else {
      const k1 = randInt(rng, 2, 6), k2 = pick(rng, [-1, -2, -3, -4, -5]);
      const i1 = innerPoly(rng, v, 4), i2 = innerPoly(rng, v, 4);
      list = coin(rng, 0.75) ? [{ k: k1, inner: i1 }, { k: k2, inner: i2 }] : [{ mono: mo(randInt(rng, 2, 9), v) }, { k: k2, inner: i2 }, { k: k1, inner: i1 }];
    }
    const res = piecesPoly(list);
    if (coef(res, v).n === 0 || cst(res).n === 0) return null;
    return { v, list, res };
  });
  const count = level === 3 ? 2 : 2;
  const items = retry(() => { const it = Array.from({ length: count }, make); return new Set(it.map((x) => piecesShow(x.list))).size === count ? it : null; });
  const flat = (list: Piece[]) => ps(list.flatMap((p) => ("mono" in p ? [p.mono] : p.inner.map((t) => ({ c: mul(t.c, Q(p.k)), v: t.v })))));
  const br0 = items[0].list.find((pc): pc is { k: number; inner: Poly } => !("mono" in pc))!;
  const br0Parts = br0.inner.map((t) => `${dec(br0.k)} · ${ps([t])} = ${ps([mo(mul(t.c, Q(br0.k)), t.v)])}`);
  const br0Sum = ps(br0.inner.map((t) => mo(mul(t.c, Q(br0.k)), t.v)));
  return {
    steps: [
      withWorked({ ...step(
        "Löse die Klammern auf und fasse zusammen.",
        items.map((it) => text(`${piecesShow(it.list)} = `, tg(pt(it.res), { form: "combined", vars: [it.v], width: 10, mistakes: piecesWrong(it.list).map((w) => ({ term: pt(w.poly), message: w.message })) }))),
        `In ${piecesShow(items[0].list)}: Womit wird jedes Glied in der Klammer multipliziert?`,
        items.map((it) => `${piecesShow(it.list)} = ${flat(it.list)} = ${ps(it.res)}`).join("; "),
      ), hintRetry: `Rechne ${br0Parts.join(" und ")}. Die Klammer wird zu ${br0Sum}.` }, items.flatMap((it, i) => klammerLines(it.list, `Aufgabe ${i + 1}: `))),
      withWorked(step(
        "Warum darf man die Klammer auflösen?",
        [choiceH(rng, "Weil jedes Glied in der Klammer mit dem Faktor davor multipliziert wird – auch bei einem Minus.", [
          ["Weil man die Klammer einfach weglassen darf.", "Ohne Faktor vor der Klammer kann sie entfallen; steht eine Zahl oder ein Minus davor, wird jedes Glied damit multipliziert."],
          ["Weil nur das erste Glied in der Klammer multipliziert wird.", "Das Distributivgesetz verlangt: JEDES Glied in der Klammer wird multipliziert – bei einem Minus davor dreht sich jedes Vorzeichen."],
        ])],
        "In Aufgabe 1: Welche Rechnung steckt hinter dem Auflösen der Klammer?",
        "Multipliziere jedes Glied der Klammer mit dem Faktor davor (bei einem Minus mit −1). Das ist das Distributivgesetz.",
      ), [
        W("Beispiel mit einer Zahl", `Ich setze für ${items[0].v} die Zahl 2 ein. Der Term mit Klammer und der aufgelöste Term müssen denselben Wert ergeben.`, [`mit Klammer: ${valStr(piecesShow(items[0].list), { [items[0].v]: 2 })}`, `aufgelöst: ${valStr(ps(items[0].res), { [items[0].v]: 2 })}`]),
        W("Warum das gilt", `Eine Zahl vor der Klammer vervielfacht die ganze Summe, also jedes Glied einzeln (Distributivgesetz).${items.some((it) => it.list.some((pc) => !("mono" in pc) && pc.k < 0)) ? " Steht ein Minus vor der Klammer, ist der Faktor negativ (bei −(…) genau −1), deshalb ändert sich jedes Vorzeichen." : ""}`),
      ]),
    ],
  };
}

// wdh-term-ausklammern -------------------------------------------------------------------------------

function coprime(rng: Rng, lo: number, hi: number): [number, number] {
  return retry(() => { const a = randInt(rng, lo, hi), b = randInt(rng, 1, 9); return gcdN(a, b) === 1 && a !== b ? [a, b] : null; });
}

/** Lösungsweg: gemeinsamen Faktor g ausklammern; inner = Inhalt der Klammer */
function ausklammernLines(g: number, inner: Poly, label = ""): WorkedLine[] {
  const terms: Poly = inner.map((t) => ({ c: mul(t.c, Q(g)), v: t.v }));
  const par2 = (t: Mono) => (t.c.n < 0 ? `(${ps([t])})` : ps([t]));
  const gS = g < 0 ? `−${-g}` : String(g);
  const gP = g < 0 ? `(−${-g})` : String(g);
  const wholeG = terms.map((t) => Math.round(Math.abs(val(t.c)))).reduce((x, y) => gcdN(x, y), 0);
  return [
    W(`${label}Gemeinsamen Faktor suchen`, g < 0
      ? `Das erste Glied ist negativ. Ich klammere deshalb ${gS} aus (die größte Zahl ${wholeG}, die in allen Gliedern steckt, mit Minus). In der Klammer steht dann vorn ein positives Glied.`
      : `Die Zahlen ${terms.map((t) => Math.abs(val(t.c))).join(", ")} sind alle durch ${wholeG} teilbar, und es gibt keine größere Zahl mit dieser Eigenschaft (größter gemeinsamer Teiler). Diese Zahl klammere ich aus.`, terms.map((t, i) => `${ps([t])} = ${gP} · ${par2(inner[i])}`)),
    W(`${label}Ausklammern`, `${g < 0 ? `Ich teile jedes Glied durch ${gS}; dabei dreht sich jedes Vorzeichen. ` : `Ich teile jedes Glied durch ${gS}. `}Die Ergebnisse stehen in der Klammer, ${gS} steht davor.`, [`${ps(terms)} = ${gS} · (${ps(inner)})`]),
    W(`${label}Probe durch Ausmultiplizieren`, "Multipliziere ich die Klammer wieder aus, muss der ursprüngliche Term herauskommen.", [`${gS} · (${ps(inner)}) = ${inner.map((t) => `${gP} · ${par2(t)}`).join(" + ")}`, `= ${ps(terms)}`]),
  ];
}

function termAusklammern(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const make = () => {
      const g = pick(rng, [2, 3, 5]);
      const [a, b] = coprime(rng, 2, 7);
      const kind = randInt(rng, 0, 3);
      const v = pick(rng, ["x", "a", "y"]);
      const fMis = { mistakes: [{ value: 1, message: "Mit 1 ändert sich nichts. Welche Zahl steckt in beiden Gliedern?" }] };
      const inMis = (x: number) => ({ mistakes: [{ value: g * x, message: `Teile jedes Glied durch den ausgeklammerten Faktor ${g}.` }] });
      if (kind === 0) return { show: `${g * a}${v} + ${g * b}`, parts: [num(g, fMis), " · (", num(a, inMis(a)), `${v} + `, num(b, inMis(b)), ")"] as Inline[], res: `${g} · (${a}${v} + ${b})`, g, inner: [mo(a, v), mo(b)] };
      if (kind === 1) return { show: `${g * a}${v} − ${g * b}`, parts: [num(g, fMis), " · (", num(a, inMis(a)), `${v} − `, num(b, inMis(b)), ")"] as Inline[], res: `${g} · (${a}${v} − ${b})`, g, inner: [mo(a, v), mo(-b)] };
      if (kind === 2) return { show: `${g * b} + ${g * a}${v}`, parts: [num(g, fMis), " · (", num(b, inMis(b)), " + ", num(a, inMis(a)), `${v})`] as Inline[], res: `${g} · (${b} + ${a}${v})`, g, inner: [mo(b), mo(a, v)] };
      const [p, q] = pick(rng, [["a", "b"], ["x", "y"], ["m", "n"]]);
      if (b === 1) return { show: `${g * a}${p} + ${g}${q}`, parts: [num(g, fMis), " · (", num(a, inMis(a)), `${p} + ${q})`] as Inline[], res: `${g} · (${a}${p} + ${q})`, g, inner: [mo(a, p), mo(1, q)] };
      return { show: `${g * a}${p} + ${g * b}${q}`, parts: [num(g, fMis), " · (", num(a, inMis(a)), `${p} + `, num(b, inMis(b)), `${q})`] as Inline[], res: `${g} · (${a}${p} + ${b}${q})`, g, inner: [mo(a, p), mo(b, q)] };
    };
    const items = retry(() => { const two = [make(), make()]; return two[0].show !== two[1].show ? two : null; });
    const first = items[0];
    const commonParts = first.inner.map((t) => first.g * Math.abs(val(t.c)));
    return {
      steps: [withWorked(step(
        "Klammere die größte gemeinsame Zahl aus.",
        items.map((it) => text(`${it.show} = `, ...it.parts)),
        `In ${first.show}: Welche gemeinsame Zahl steckt in ${commonParts[0]} und ${commonParts[1]}?`,
        items.map((it) => `${it.show} = ${it.res}`).join("; "),
      ), items.flatMap((it, i) => ausklammernLines(it.g, it.inner, `Aufgabe ${i + 1}: `)))],
    };
  }
  if (level === 2) {
    const make = () => {
      const g = pick(rng, [4, 6, 7, 8, 9, 12, 14, 15, 16, 18]);
      if (coin(rng, 0.35)) {
        const [p, q] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"]]);
        const [a, b, c] = retry(() => { const t = [randInt(rng, 1, 6), randInt(rng, 1, 6), randInt(rng, 1, 9)]; return gcdN(gcdN(t[0], t[1]), t[2]) === 1 ? t : null; });
        const s1 = coin(rng) ? -1 : 1, s2 = coin(rng) ? -1 : 1;
        const inner: Poly = [mo(a, p), mo(s1 * b, q), mo(s2 * c)];
        const show = ps(inner.map((t) => ({ c: mul(t.c, Q(g)), v: t.v })));
        return { show, ans: `${g}(${pt(inner)})`, res: `${g} · (${ps(inner)})`, vars: [p, q], g, inner };
      }
      const v = pick(rng, ["x", "a", "y"]);
      const [a, b] = coprime(rng, 1, 7);
      const s = coin(rng) ? -1 : 1;
      const inner: Poly = [mo(a, v), mo(s * b)];
      return { show: ps(inner.map((t) => ({ c: mul(t.c, Q(g)), v: t.v }))), ans: `${g}(${pt(inner)})`, res: `${g} · (${ps(inner)})`, vars: [v], g, inner };
    };
    const items = retry(() => { const two = [make(), make()]; return two[0].show !== two[1].show ? two : null; });
    const first = items[0];
    const firstFull = ps([{ c: mul(first.inner[0].c, Q(first.g)), v: first.inner[0].v }]);
    return {
      steps: [withWorked({ ...step(
        "Klammere den größten gemeinsamen Faktor aus.",
        items.map((it) => text(`${it.show} = `, tg(it.ans, { form: "factored", vars: it.vars, width: 12, mistakes: factorMistakes(it.g, it.inner) }))),
        `In ${items[0].show}: Welcher Faktor steckt in allen Zahlen?`,
        items.map((it) => `${it.show} = ${it.res}`).join("; "),
      ), hintRetry: `In Aufgabe 1 zuerst das erste Glied: ${firstFull} : ${first.g} = ${ps([first.inner[0]])}. Teile auch die anderen Glieder durch ${first.g}.` }, items.flatMap((it, i) => ausklammernLines(it.g, it.inner, `Aufgabe ${i + 1}: `)))],
    };
  }
  // Stufe 3: negative Zahl ausklammern (Form „ausgeklammert“, Vollständigkeit wird geprüft) + drei Glieder
  const v = pick(rng, ["x", "a", "y"]);
  const g1 = pick(rng, [4, 6, 8, 9, 12]);
  const [a, b] = coprime(rng, 1, 7);
  const s = coin(rng) ? 1 : -1;
  const start: Poly = [mo(-g1 * a, v), mo(s * g1 * b)];
  const inner: Poly = [mo(a, v), mo(-s * b)];
  const g2 = pick(rng, [6, 8, 9, 12, 15]);
  const [p, q] = pick(rng, [["x", "y"], ["a", "b"], ["m", "n"]]);
  const [c1, c2, c3] = retry(() => { const t = [randInt(rng, 1, 5), randInt(rng, 1, 5), randInt(rng, 1, 9)]; return gcdN(gcdN(t[0], t[1]), t[2]) === 1 && t[0] !== t[1] ? t : null; });
  const inner2: Poly = [mo(-c1, p), mo(c2, q), mo(coin(rng) ? c3 : -c3)];
  const show2 = ps(inner2.map((t) => ({ c: mul(t.c, Q(g2)), v: t.v })));
  const negInner2: Poly = inner2.map((t) => ({ c: neg(t.c), v: t.v }));
  return {
    steps: [withWorked({ ...step(
      "Klammere so weit wie möglich aus. Das erste Glied ist negativ – klammere am besten eine negative Zahl aus.",
      [
        text(`${ps(start)} = `, tg(`-${g1}(${pt(inner)})`, { form: "factored", vars: [v], width: 12, mistakes: [
          { term: `-${g1}(${pt([mo(a, v), mo(s * b)])})`, message: `Teile jedes Glied durch −${g1}: ${ps([mo(s * g1 * b)])} : (−${g1}) = ${ps([mo(-s * b)])}.` },
          { term: `-${g1}(${pt([mo(-a, v), mo(-s * b)])})`, message: `Auch das ${v}-Glied wird durch −${g1} geteilt: Minus durch Minus ergibt Plus.` },
          ...factorMistakes(-g1, inner),
        ] })),
        text(`${show2} = `, tg(`-${g2}(${pt(negInner2)})`, { form: "factored", vars: [p, q], width: 14, mistakes: factorMistakes(-g2, negInner2) })),
      ],
      `In ${ps(start)}: Welche gemeinsame Zahl steckt in allen Gliedern? Klammere sie mit Minus aus.`,
      `${ps(start)} = −${g1} · (${ps(inner)}); ${show2} = −${g2} · (${ps(negInner2)}) (auch ${g2} · (${ps(inner2)}) ist richtig)`,
    ), hintRetry: `In Aufgabe 1 zuerst das erste Glied: ${ps([start[0]])} : (−${g1}) = ${ps([inner[0]])}. Teile auch das zweite Glied durch −${g1}.` }, [...ausklammernLines(-g1, inner, "Aufgabe 1: "), ...ausklammernLines(-g2, negInner2, "Aufgabe 2: ")])],
  };
}

/** typische Fehler beim Ausklammern von g aus g · inner */
function factorMistakes(g: number, inner: Poly): { term: string; message: string }[] {
  const G = g < 0 ? `(${g})` : String(g);
  const full = inner.map((t) => ({ c: mul(t.c, Q(g)), v: t.v }));
  const signFlip = inner.map((t, i) => (i === inner.length - 1 ? { c: neg(t.c), v: t.v } : t));
  const oneOnly = inner.map((t, i) => (i === 0 ? t : { c: mul(t.c, Q(g)), v: t.v }));
  return [
    { term: `${G}(${pt(full)})`, message: `Teile jedes Glied durch ${pn(g)}, bevor du es in die Klammer schreibst.` },
    { term: `${G}(${pt(oneOnly)})`, message: `Teile JEDES Glied durch ${pn(g)}, nicht nur das erste.` },
    { term: `${G}(${pt(signFlip)})`, message: "Achte auf das Vorzeichen in der Klammer. Prüfe durch Ausmultiplizieren." },
    { term: `${G}*${pt([inner[0]])}${pt(inner.slice(1)).replace(/^(?=[^-])/, "+")}`, message: `Die Klammer fehlt: ${dec(g)} muss mit ALLEN Gliedern multipliziert werden – schreibe ${dec(g)} · (…).` },
  ];
}

/** Seitenbeschriftung im Polygon einer Skizze auslesen */
const sideLabelsOf = (fig: Content | undefined): (string | null)[] => {
  const poly = fig && fig.t === "figure" ? (fig.items.find((i) => i.k === "polygon") as { sideLabels?: (string | null)[] } | undefined) : undefined;
  return poly?.sideLabels ?? [];
};
const labelSum = (labels: string[]): string => labels.map((l) => (/[+−]/.test(l.slice(1)) ? `(${l})` : l)).join(" + ");

/** Klasse-7-Stufen „Umfangsterm“ (Rechteck, Dreieck/Viereck, L-Figur) */
const umfangW = (d: Draft): WorkedLine[][] => {
  const fig = d.intro?.[0];
  const labels = sideLabelsOf(fig);
  const tri = labels.length === 6 && labels[2] === null;
  const showFig = fig ? { show: [fig] } : {};
  if (tri) {
    const [top, right, , , bottom, left] = labels.map((l) => polyOfString(l ?? ""));
    const missH = collect([...top, ...bottom.map((t) => ({ c: neg(t.c), v: t.v }))]);
    const missV = collect([...left, ...right.map((t) => ({ c: neg(t.c), v: t.v }))]);
    const all = [...top, ...right, ...missH, ...missV, ...bottom, ...left];
    return [[
      W("Waagerechte Seite ergänzen", `Zwei Seiten sind nicht beschriftet. Die obere Seite ist so lang wie die untere Seite (${ps(bottom)}) und die fehlende Seite zusammen. Also ist die fehlende Seite die obere Seite minus die untere.`, [`${ps(top)} − ${ps(bottom)} = ${ps(missH)}`], showFig),
      W("Senkrechte Seite ergänzen", `Genauso links: Die linke Seite (${ps(left)}) ist so lang wie die kurze rechte Seite (${ps(right)}) und die fehlende Seite zusammen.`, [`${ps(left)} − ${ps(right)} = ${ps(missV)}`]),
      W("Alle sechs Seiten addieren", "Der Umfang ist die Summe aller Seitenlängen, auch der beiden berechneten.", [`u = ${ps(top)} + ${ps(right)} + ${ps(missH)} + ${ps(missV)} + ${ps(bottom)} + ${ps(left)}`]),
      ...zusammenfassenLines(all).slice(0, -1),
      W("Ergebnis", "Ich schreibe die zusammengefassten Gruppen hintereinander.", [`u = ${ps(collect(all))}`]),
    ]];
  }
  const sides = labels.filter((l): l is string => l !== null);
  const rect = sides.length === 2;
  const full = rect ? [sides[0], sides[1], sides[0], sides[1]] : sides;
  const polys = full.map(polyOfString);
  const flat = polys.flat();
  return [[
    W("Seiten ablesen", rect ? `Das Rechteck hat vier Seiten, je zwei gegenüberliegende sind gleich lang: zweimal ${sides[0]} und zweimal ${sides[1]}.` : `Ich lese alle ${sides.length} Seitenlängen aus der Skizze ab.`, [`u = ${labelSum(full)}`], showFig),
    ...zusammenfassenLines(flat).slice(0, -1),
    W("Ergebnis", "Ich schreibe die zusammengefassten Gruppen hintereinander. Der Umfang ist der Term hinter dem Gleichheitszeichen.", [`u = ${ps(collect(flat))}`]),
  ]];
};

// wdh-term-figur (Stufe 3: Flächeninhalt in zwei Schreibweisen) -------------------------------------------

function termFigur3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "y", "s"]);
  const a = randInt(rng, 2, 9);
  const [b, c] = retry(() => { const t = [pick(rng, [1, 1, 2, 3]), randInt(rng, 1, 9)]; return gcdN(t[0], t[1]) === 1 ? t : null; });
  const inner: Poly = [mo(b, v), mo(c)];
  const exp: Poly = [mo(a * b, v), mo(a * c)];
  const split = coin(rng, 0.45);
  const items: FigureItem[] = split
    ? [{ k: "polygon", points: [[1, 1], [13, 1], [13, 6], [1, 6]], sideLabels: [null, String(a), null, null] }, seg(9, 1, 9, 6), { k: "text", at: [5, 0.4], text: kv(b, v) }, { k: "text", at: [11, 0.4], text: String(c) }]
    : [{ k: "polygon", points: [[1, 1], [13, 1], [13, 6], [1, 6]], sideLabels: [ps(inner), String(a), null, null] }];
  const figC: Content = { t: "figure", width: 14, height: 7, items };
  return {
    intro: [figC],
    steps: [withWorked({ ...step(
      split ? "Gib den Flächeninhalt der ganzen Figur als Produkt und als Summe an." : "Gib den Flächeninhalt des Rechtecks als Produkt und ausmultipliziert an.",
      [
        text("Als Produkt: A = ", tg(`${a}(${pt(inner)})`, { form: "factored", vars: [v], width: 9, mistakes: [{ term: `${a}+${pt(inner)}`, message: "Flächeninhalt eines Rechtecks: Länge mal Breite." }, { term: `2(${a}+${pt(inner)})`, message: "Das ist der Umfang. Gesucht ist der Flächeninhalt: Länge mal Breite." }] })),
        text(split ? "Als Summe: A = " : "Ausmultipliziert: A = ", tg(pt(exp), { form: "combined", vars: [v], width: 9, mistakes: [{ term: pt([mo(a * b, v), mo(c)]), message: `Multipliziere beide Glieder mit ${a}.` }, { term: pt([mo(b, v), mo(a * c)]), message: `Multipliziere beide Glieder mit ${a}.` }] })),
      ],
      split ? `Oben stehen die Teilstücke ${kv(b, v)} und ${c}. Wie lang ist die ganze obere Seite, wenn du beide zusammenlegst?` : "Die Zeichnung zeigt 2 beschriftete Seiten: Welche Formel gilt für den Flächeninhalt?",
      `A = ${a} · (${ps(inner)}) = ${ps(exp)}`,
    ), ...(split ? { hintRetry: `Die Höhe ist ${a}. Das linke Teilrechteck hat die Seiten ${a} und ${kv(b, v)}: Welchen Flächeninhalt hat es?` } : {}) }, [
      W("Formel für das Rechteck", split ? `Die ganze Figur ist ein Rechteck mit den Seiten ${a} und ${ps(inner)}. Die Breite ist die Summe der beiden Teilstücke ${kv(b, v)} und ${c}.` : `Der Flächeninhalt eines Rechtecks ist Länge mal Breite. Die Seiten sind ${a} und ${ps(inner)}.`, [`A = ${a} · (${ps(inner)})`], { show: [figC] }),
      ...(split ? [W("Zwei Teilrechtecke", "Dieselbe Fläche ergibt sich aus den beiden Teilrechtecken: Jedes hat die Höhe " + a + ".", [`A₁ = ${a} · ${kv(b, v)} = ${ps([mo(a * b, v)])}`, `A₂ = ${a} · ${c} = ${a * c}`, `A = ${ps([mo(a * b, v)])} + ${a * c}`])] : []),
      W("Ausmultiplizieren", `Ich multipliziere jedes Glied in der Klammer mit ${a} (Distributivgesetz).`, [`${a} · (${ps(inner)}) = ${a} · ${kv(b, v)} + ${a} · ${c}`, `= ${ps(exp)}`]),
      W("Ergebnis", split ? "Produkt und Summe beschreiben dieselbe Fläche: Zerlegen und Ausmultiplizieren führen zum gleichen Term." : "Der Flächeninhalt als Produkt und ausmultipliziert beschreibt dieselbe Fläche.", [`A = ${a} · (${ps(inner)}) = ${ps(exp)}`]),
    ])],
  };
}

// ===========================================================================
// 1.3 Gleichungen

// wdh-gleichung-rueckwaerts (Stufe 2 und 3) ---------------------------------------------------------

type Op4 = "+" | "−" | "·" | ":";
const apply4 = (x: number, op: Op4, n: number) => (op === "+" ? x + n : op === "−" ? x - n : op === "·" ? x * n : x / n);

function chainShow(ops: { op: Op4; n: number }[], v: string): string {
  let t = v;
  ops.forEach(({ op, n }, i) => {
    const prevPM = i > 0 && (ops[i - 1].op === "+" || ops[i - 1].op === "−");
    if (op === "·" && i === 0) t = kv(n, v);
    else if ((op === "·" || op === ":") && prevPM) t = `(${t}) ${op} ${pn(n)}`;
    else t = `${t} ${op} ${pn(n)}`;
  });
  return t;
}

function rueckwaerts(level: Level, rng: Rng, stage: Level = level): Draft {
  const v = pick(rng, ["x", "x", "a", "n"]);
  const { ops, sol } = retry(() => {
    const sol = nz(rng, -12, 15);
    const pm = () => ({ op: pick(rng, ["+", "−"] as Op4[]), n: randInt(rng, 2, 20) });
    const mul3 = () => ({ op: "·" as Op4, n: randInt(rng, 2, 6) * (level === 2 && coin(rng, 0.3) ? -1 : 1) });
    const div3 = () => ({ op: ":" as Op4, n: randInt(rng, 2, 5) });
    const md = () => (coin(rng, 0.6) ? mul3() : div3());
    let ops: { op: Op4; n: number }[];
    if (level === 2) ops = coin(rng) ? [mul3(), pm(), md()] : [pm(), md(), pm()];
    else ops = pick(rng, [[pm(), mul3(), div3()], [mul3(), pm(), div3()], [div3(), pm(), mul3()], [pm(), div3(), pm()], [pm(), mul3(), pm(), div3()]]);
    const vals = [sol];
    for (const o of ops) { const x = apply4(vals[vals.length - 1], o.op, o.n); if (!Number.isInteger(x) || Math.abs(x) > 150) return null; vals.push(x); }
    if (!vals.some((x) => x < 0)) return null;
    const mdN = ops.filter((o) => o.op === "·" || o.op === ":").map((o) => Math.abs(o.n));
    if (new Set(mdN).size < mdN.length) return null;
    if (vals[vals.length - 1] === 0) return null;
    return { ops, sol };
  });
  const vals = [sol];
  for (const o of ops) vals.push(apply4(vals[vals.length - 1], o.op, o.n));
  const c = vals[vals.length - 1];
  const eqShow = `${chainShow(ops, v)} = ${dec(c)}`;
  const backText = backwardText(ops, vals);
  const probeT = chainShow(ops, "§").replace(/(\d+)§/, "$1 · §");
  const probe = probeT.replace("§", probeT.startsWith("(§") ? dec(sol) : sol < 0 ? `(${dec(sol)})` : dec(sol));
  return {
    steps: [
      { ...step(
        `Löse ${eqShow} durch Rückwärtsrechnen. Ergänze die Rechenkette.`,
        [buildOpChain(ops, sol, v, stage, rng)],
        `Kehre zuerst ${ops[ops.length - 1].op} ${ops[ops.length - 1].n} um. Rechne dann von rechts nach links weiter.`,
        `Regel: Rückwärts kehrst du jede Rechnung um, von der letzten zur ersten (aus + wird −, aus · wird :). ${backText}. Probe: Vorwärts ergibt ${dec(sol)} wieder ${dec(c)}.`,
      ), hintRetry: `Rückwärts startest du bei ${dec(c)}: Rechne zuerst ${dec(c)} ${CHAIN_INV[ops[ops.length - 1].op]} ${ops[ops.length - 1].n}. Welche Rechnung kommt danach?` },
      probeValueStep(`$${probe}$`, v, Q(sol), Q(c)),
    ],
  };
}

/** Lösungsweg „Rückwärtsrechnen“ aus der Rechenkette des Schritts (Klasse 7 und Klasse 8) */
const rueckwaertsW = (d: Draft): WorkedLine[][] => {
  const ch = d.steps[0].content.find((c) => c.t === "opchain") as OpChain | undefined;
  if (!ch) return [];
  const { ops, values: vals, v } = ch;
  const end = vals[vals.length - 1];
  const OPW: Record<string, string> = { "+": "% addiert", "−": "% subtrahiert", "·": "mit % multipliziert", ":": "durch % geteilt" };
  
  const lines: WorkedLine[] = [
    W("Rechenkette lesen", `Die Gleichung beschreibt, was mit ${v} nacheinander geschieht: ${ops.map((o) => `${o.op === ":" ? "durch" : o.op === "·" ? "mal" : o.op === "+" ? "plus" : "minus"} ${chainNum(o.n)}`).join(", dann ")}. Am Ende kommt ${chainNum(end)} heraus.`, [`${v} → ${ops.map((o) => `${o.op} ${chainNum(o.n, true)}`).join(" → ")} → ${chainNum(end)}`]),
  ];
  for (let i = ops.length - 1; i >= 0; i--) {
    const o = ops[i];
    const inv = CHAIN_INV[o.op];
    lines.push(W(`${i === ops.length - 1 ? "Letzte Rechnung" : "Davor"} umkehren: ${inv} ${chainNum(o.n, true)}`, `Hier wurde ${OPW[o.op].replace("%", chainNum(o.n))}. Rückwärts mache ich das rückgängig: ${o.op === "+" ? "Addieren wird Subtrahieren" : o.op === "−" ? "Subtrahieren wird Addieren" : o.op === "·" ? "Malnehmen wird Teilen" : "Teilen wird Malnehmen"}, mit derselben Zahl ${chainNum(o.n)}.${i === ops.length - 1 ? " Man beginnt rückwärts bei der letzten Rechnung." : ""}`, [`${chainNum(vals[i + 1], true)} ${inv} ${chainNum(o.n, true)} = ${chainNum(vals[i])}`]));
  }
  lines.push(W("Lösung", `Am Ende der Rückwärtskette steht ${v} = ${chainNum(vals[0])}. Zur Sicherheit folgt die Probe: Vorwärts muss wieder ${chainNum(end)} herauskommen.`, [`${v} = ${chainNum(vals[0])}`]));
  return [lines];
};

// Rechenkette einer Gleichung mit genau einem x: Schritt für Schritt aufbauen und rückwärts lösen ---------------

interface NStep { op: "+" | "-" | "*" | "/"; n: number; varLeft: boolean; term: string }

const containsVar = (n: TermNode, v: string): boolean => (n.type === "var" ? n.name === v : n.type === "bin" ? containsVar(n.left, v) || containsVar(n.right, v) : n.type === "paren" || n.type === "neg" ? containsVar(n.arg, v) : n.type === "pow" ? containsVar(n.base, v) : false);

function showT(n: TermNode): string {
  switch (n.type) {
    case "num": return dec(n.value);
    case "var": return n.name;
    case "neg": return "−" + showT(n.arg);
    case "paren": return `(${showT(n.arg)})`;
    case "pow": return showT(n.base) + (SUPS[n.exp] ?? `^${n.exp}`);
    case "bin": {
      if (n.op === "*" && n.left.type === "num" && n.right.type === "var") return showT(n.left) + showT(n.right);
      return `${showT(n.left)}${n.op === "*" ? " · " : n.op === "/" ? " : " : n.op === "+" ? " + " : " − "}${showT(n.right)}`;
    }
    default: return "?";
  }
}

/** Aufbau des Terms um x herum, innen nach außen; null, wenn x mehrfach vorkommt oder der Term anders gebaut ist */
function narrate(node: TermNode, v: string): NStep[] | null {
  if (node.type === "var") return node.name === v ? [] : null;
  if (node.type === "paren") return narrate(node.arg, v);
  if (node.type !== "bin") return null;
  const lv = containsVar(node.left, v), rv = containsVar(node.right, v);
  if (lv === rv) return null;
  const inner = narrate(lv ? node.left : node.right, v);
  if (!inner) return null;
  const other = lv ? node.right : node.left;
  const n = evaluateTerm(other, {});
  if (!Number.isFinite(n)) return null;
  if (node.op === "/" && !lv) return null;
  return [...inner, { op: node.op, n, varLeft: lv, term: showT(node) }];
}

/** Lösungsweg zum Aufstellen einer Gleichung aus der Rechenkette: Seite für Seite, innen nach außen */
function aufbauLines(eq: string, v: string, who = "die gedachte Zahl"): WorkedLine[] | null {
  const parts = eq.split(" = ");
  if (parts.length !== 2) return null;
  const parsed = parts.map((s) => parseTerm(s));
  if (parsed.some((q) => !q.ok)) return null;
  const nodes = parsed.map((q) => (q as { node: TermNode }).node);
  const hasVar = nodes.map((nd) => containsVar(nd, v));
  if (!hasVar.some(Boolean)) return null;
  const sides = nodes.map((nd, k) => (hasVar[k] ? narrate(nd, v) : []));
  if (sides.some((st) => st === null)) return null;
  const both = hasVar[0] && hasVar[1];
  const lines: WorkedLine[] = [W("Gesuchte Zahl benennen", `Ich nenne ${who} ${v}. Mit ${v} baue ich auf, was im Text mit der Zahl geschieht, in der Reihenfolge des Textes.`, [v])];
  sides.forEach((st, si) => {
    if (!st || !st.length) return;
    const side = both ? (si === 0 ? "Linke Seite: " : "Rechte Seite: ") : "";
    st.forEach((s, i) => {
      const num2 = dec(s.n);
      const what = s.op === "+" ? `Es wird ${num2} addiert.` : s.op === "-" ? (s.varLeft ? `Es wird ${num2} subtrahiert.` : `Die Zahl wird von ${num2} abgezogen: ${num2} steht vorn.`) : s.op === "*" ? `Es wird mit ${num2} multipliziert.` : `Es wird durch ${num2} geteilt.`;
      const brk = (s.op === "*" || s.op === "/") && i > 0 && st[i - 1].op !== "*" && st[i - 1].op !== "/" ? " Weil vorher addiert oder subtrahiert wurde und dieses Ergebnis weiterverrechnet wird, steht der bisherige Term in Klammern." : "";
      lines.push(W(`${side}${i + 1}. Rechnung: ${s.op === "+" ? "plus" : s.op === "-" ? "minus" : s.op === "*" ? "mal" : "durch"} ${num2}`, what + brk, [s.term]));
    });
  });
  lines.push(W("Gleichung aufschreiben", both ? "Beide Seiten des Rätsels stehen links und rechts vom Gleichheitszeichen. Das Wort „ist“ oder „erhalte ich“ wird zum Gleichheitszeichen." : "Was im Text als Ergebnis genannt wird, steht hinter dem Gleichheitszeichen.", [eq]));
  return lines;
}

/** Lösungsweg: Gleichung mit genau einem x durch Rückwärtsrechnen lösen */
function rueckLines(eq: string, v: string): WorkedLine[] | null {
  const [l, r] = eq.split(" = ");
  const p = parseTerm(l);
  const rhs = Number(r.replace("−", "-").replace(",", "."));
  if (!p.ok || !Number.isFinite(rhs)) return null;
  const st = narrate(p.node, v);
  if (!st || !st.length) return null;
  const lines: WorkedLine[] = [W("Rückwärts rechnen", "Im Term wurde mit x nacheinander gerechnet. Ich mache diese Schritte in umgekehrter Reihenfolge rückgängig, beim letzten beginnend. Plus und Minus, Mal und Durch heben sich gegenseitig auf.", [eq])];
  let cur = rhs;
  for (let i = st.length - 1; i >= 0; i--) {
    const s = st[i];
    const n = s.n;
    const next = s.op === "+" ? cur - n : s.op === "-" ? (s.varLeft ? cur + n : n - cur) : s.op === "*" ? cur / n : cur * n;
    const calc = s.op === "+" ? `${dec(cur)} − ${dec(n)}` : s.op === "-" ? (s.varLeft ? `${dec(cur)} + ${dec(n)}` : `${dec(n)} − ${pn(cur)}`) : s.op === "*" ? `${dec(cur)} : ${dec(n)}` : `${dec(cur)} · ${dec(n)}`;
    const undo = s.op === "+" ? `Rückgängig: ${dec(n)} wieder abziehen.` : s.op === "-" ? (s.varLeft ? `Rückgängig: ${dec(n)} wieder dazuzählen.` : `Die Zahl wurde von ${dec(n)} abgezogen. Rückgängig: ${dec(n)} minus das Ergebnis.`) : s.op === "*" ? `Rückgängig: wieder durch ${dec(n)} teilen.` : `Rückgängig: wieder mit ${dec(n)} multiplizieren.`;
    lines.push(W(`${s.term.length < 18 ? `Aus „${s.term}“ zurück` : "Schritt zurück"}`, undo, [`${calc} = ${dec(next)}`]));
    cur = next;
  }
  lines.push(W("Lösung", `Am Ende steht ${v} = ${dec(cur)}. Die Probe folgt im nächsten Schritt.`, [`${v} = ${dec(cur)}`]));
  return lines;
}

/** Gleichung als Text in eine lineare Gleichung umwandeln (aus je zwei Werten pro Seite) */
function eqFromString(eq: string, v: string): Eq | null {
  const parts = eq.split(" = ");
  if (parts.length !== 2) return null;
  const sides = parts.map((s): Poly | null => {
    const q = parseTerm(s);
    if (!q.ok) return null;
    const at = (n: number) => evaluateTerm(q.node, { [v]: n });
    const b = at(0), a = at(1) - b;
    return Math.abs(at(3) - (3 * a + b)) > 1e-9 ? null : [mo(a, v), mo(b)];
  });
  return sides[0] && sides[1] ? { l: sides[0], r: sides[1] } : null;
}

/** Lösungsweg einer linearen Gleichung (Umformungskette ohne die Probe, die als eigener Schritt folgt) */
function solveLines(e: Eq, v: string, sty: "dec" | "frac" = "dec", probeNext = true): WorkedLine[] {
  const cmds = solveCmds(e, v);
  const lines = workedSolve(e, cmds, v, sty).filter((l) => l.title !== "Probe");
  const end = cmds.reduce((q, c) => eqApply(q, c), e);
  const x = cst(coef(end.l, v).n ? end.r : end.l);
  return [...lines, W("Lösung", `Also ist ${v} = ${qs(x, sty)}.${probeNext ? " Die Probe folgt im nächsten Schritt." : ""}`)];
}

function loesenLines(eq: string, v: string): WorkedLine[] {
  const e = eqFromString(eq, v);
  return e ? solveLines(e, v) : [W("Gleichung lösen", `Ich löse ${eq} Schritt für Schritt.`, [eq])];
}

/** Zahlenrätsel (Klasse 7 Stufe 2 und 3, Klasse 8 Stufe 3): Gleichung aus dem Text aufbauen, dann lösen */
const raetselW = (d: Draft): WorkedLine[][] => {
  const out: WorkedLine[][] = d.steps.map(() => []);
  let eq = "";
  d.steps.forEach((s, i) => {
    if (/^Stelle/.test(s.instruction)) {
      eq = s.explanation.replace(/\s+/g, " ").trim();
      out[i] = aufbauLines(eq, "x", /x ist das Alter/.test(s.instruction) ? "das gesuchte Alter" : "die gedachte Zahl") ?? [
        W("Gesuchte Größe benennen", `Ich nenne ${/Alter/.test(s.instruction) ? "das gesuchte Alter" : "die gesuchte Zahl"} x und drücke jede weitere Größe aus dem Text mit x aus.`, ["x"]),
        W("Gleichung aufschreiben", "Ich setze die Ausdrücke so zusammen, wie der Text es sagt. Das Ergebnis aus dem Text steht hinter dem Gleichheitszeichen.", [eq]),
      ];
    } else if (eq && /^(Löse die Gleichung|Wie alt)/.test(s.instruction)) {
      out[i] = rueckLines(eq, "x") ?? loesenLines(eq, "x");
    }
  });
  return out;
};

/** Klasse-7-Stufe 2 „Durch Probieren lösen“: Tabelle mit Zahlen, die in beide Seiten eingesetzt werden */
const probierenW = (d: Draft): WorkedLine[][] => {
  const st = d.steps[0];
  const m1 = /\$(.+?) = (.+?)\$/.exec(st.instruction);
  const tb = st.content.find((c) => c.t === "table") as Extract<Content, { t: "table" }> | undefined;
  if (!m1 || !tb) return [];
  const [, L, R] = m1;
  const v = /[a-z]/.exec(L)?.[0] ?? "x";
  const cell = (c: Inline[]) => c.filter((q) => typeof q === "string").join("");
  const xs = tb.rows.map((rw) => Number(cell(rw[0])));
  const sol = Number(/Für \w = (\d+)/.exec(st.explanation)?.[1]);
  const lv = (x: number) => evalSteps(substVars(L, { [v]: x }))?.result, rv = (x: number) => evalSteps(substVars(R, { [v]: x }))?.result;
  return [[
    ...xs.map((x, i) => W(`${v} = ${x}`, i === 0 ? `Ich setze die Zahl für ${v} in beide Seiten ein und rechne mit Punkt vor Strich.` : `Genauso mit ${v} = ${x}.`, [chainStr(substVars(L, { [v]: x })), chainStr(substVars(R, { [v]: x })), lv(x) && rv(x) && lv(x)!.n === rv(x)!.n ? "gleiche Werte  ✓" : "verschiedene Werte"])),
    W("Lösung ablesen", `Nur für ${v} = ${sol} haben beide Seiten denselben Wert. Das ist die Lösung der Gleichung.`, [`${v} = ${sol}`]),
  ]];
};

// wdh-gleichung-tabelle (Stufe 2 und 3) ---------------------------------------------------------------

/** Lösungsweg „Lösung mit einer Wertetabelle eingrenzen“: Werte der linken Seite, Wechsel des Vergleichs */
function tabelleLines(Ls: string, v: string, c: number, xs: number[], lv: (x: number) => number, lo: number, hi: number): WorkedLine[] {
  return [
    W("Zahlen einsetzen", `Ich setze jede Zahl für ${v} in ${Ls} ein, rechne mit Punkt vor Strich und vergleiche das Ergebnis mit ${dec(c)}.`, xs.map((x) => `${valStr(substVars(Ls, { [v]: x }).replace(/ · /g, " · "), {})}  ${lv(x) < c ? "<" : lv(x) > c ? ">" : "="} ${dec(c)}`)),
    W("Wechsel finden", `Bei ${v} = ${dec(lo)} ist der Wert noch ${lv(lo) < c ? "kleiner" : "größer"} als ${dec(c)}, bei ${v} = ${dec(hi)} schon ${lv(hi) < c ? "kleiner" : "größer"}. Dazwischen wird er gleich ${dec(c)}.`, [`${dec(lo)} < ${v} < ${dec(hi)}`]),
    W("Ergebnis", `Die Lösung der Gleichung liegt zwischen ${dec(lo)} und ${dec(hi)}.`),
  ];
}

function gleichungTabelle2(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "n"]);
  const r = retry(() => {
    const a = pick(rng, [3, 6, 7, 9, -3, -6, -7]), b = randInt(rng, -12, 40);
    const c = randInt(rng, -20, 70);
    const s = Q(c - b, a);
    const sv = val(s);
    if (sv < 1.2 || sv > 9) return null;
    if (isInt(mul(s, Q(10)))) return null;
    return { a, b, c, s, sv };
  });
  const L: Poly = [mo(r.a, v), mo(r.b)];
  const Ls = ps(L);
  const lv = (x: number) => Math.round((r.a * x + r.b) * 100) / 100;
  const k = Math.floor(r.sv);
  const t = Math.floor(r.sv * 10) / 10;
  // Wechsel an wechselnder Position (nach Zeile 1, 2 oder 3)
  const off1 = randInt(rng, 0, 2), off2 = randInt(rng, 0, 2);
  const ints = [0, 1, 2, 3].map((i) => k - off1 + i).filter((x) => x >= 0);
  const tenths = [0, 1, 2, 3].map((i) => Math.round((t + 0.1 * (i - off2)) * 10) / 10);
  const CMP = [`kleiner als ${r.c}`, `größer als ${r.c}`];
  const rows = (xs: number[]) => xs.map((x) => [[dec(x)], [num(lv(x), { decimal: true, width: 5 })], [sel(CMP, lv(x) < r.c ? 0 : 1)]] as Inline[][]);
  return {
    steps: [
      withWorked({ ...step(
        `Grenze die Lösung von ${Ls} = ${dec(r.c)} ein. Berechne zuerst für ganze Zahlen.`,
        [table([[v], [Ls], ["Vergleich"]], rows(ints)), text("Die Lösung liegt zwischen ", num(k, { decimal: true, width: 3 }), " und ", num(k + 1, { decimal: true, width: 3 }), ".")],
        `Bei welchen zwei benachbarten Zahlen wechselt der Vergleich mit ${dec(r.c)}?`,
        ints.map((x) => `${v} = ${x}: ${dec(lv(x))}`).join("; ") + `. Also liegt die Lösung zwischen ${k} und ${k + 1}.`,
      ), hintRetry: `Rechne die erste Zeile vor: ${v} = ${ints[0]}, also ${substVars(Ls, { [v]: ints[0] })}.` }, tabelleLines(Ls, v, r.c, ints, lv, k, k + 1)),
      withWorked({ ...step(
        "Grenze die Lösung auf Zehntel ein.",
        [table([[v], [Ls], ["Vergleich"]], rows(tenths)), text("Die Lösung liegt zwischen ", num(t, { decimal: true, width: 3 }), " und ", num(Math.round((t + 0.1) * 10) / 10, { decimal: true, width: 3 }), ".")],
        `Rechne mit den Kommazahlen genauso: erst mal ${pn(r.a)}, dann ${r.b < 0 ? `minus ${-r.b}` : `plus ${r.b}`}. Wo wechselt der Vergleich?`,
        tenths.map((x) => `${v} = ${dec(x)}: ${dec(lv(x))}`).join("; ") + `. Die Lösung liegt zwischen ${dec(t)} und ${dec(t + 0.1)} (genau: ${qs(r.s, "frac")}).`,
      ), hintRetry: `Setze ${v} = ${dec(tenths[0])} ein: ${dec(r.a)} · ${dec(tenths[0])} = ${dec(Math.round(r.a * tenths[0] * 100) / 100)}${r.b === 0 ? "" : `, dann ${r.b < 0 ? `zieh ${dec(-r.b)} ab` : `zähle ${dec(r.b)} dazu`}`}. Vergleiche mit ${dec(r.c)}.` }, tabelleLines(Ls, v, r.c, tenths, lv, t, Math.round((t + 0.1) * 10) / 10)),
    ],
  };
}

function gleichungTabelle3(_level: Level, rng: Rng): Draft {
  const v = "x";
  const r = retry(() => {
    const a1 = nz(rng, -4, 6), a2 = nz(rng, -4, 6), b1 = nz(rng, -9, 12), b2 = nz(rng, -9, 12);
    if (a1 === a2) return null;
    const s = Q(b2 - b1, a1 - a2);
    const sv = val(s);
    if (sv < -3 || sv > 6) return null;
    if (isInt(mul(s, Q(2)))) return null;
    return { a1, a2, b1, b2, s, sv };
  });
  const L: Poly = [mo(r.a1, v), mo(r.b1)], R: Poly = [mo(r.a2, v), mo(r.b2)];
  const x0 = Math.floor(r.sv * 2) / 2 - pick(rng, [0.5, 1, 1.5]);
  const xs = [0, 1, 2, 3, 4, 5].map((i) => x0 + 0.5 * i);
  const B = (x: number) => r.a1 * x + r.b1, C = (x: number) => r.a2 * x + r.b2;
  const lo = Math.floor(r.sv * 2) / 2;
  return {
    intro: [text(`Eine Tabellenkalkulation soll die Gleichung ${ps(L)} = ${ps(R)} lösen. Spalte D enthält die Differenz B − C.`)],
    steps: [withWorked({ ...step(
      "Fülle Spalte D aus und gib an, zwischen welchen x-Werten die Lösung liegt.",
      [
        table([["A: x"], [`B: ${ps(L)}`], [`C: ${ps(R)}`], ["D: B − C"]], xs.map((x) => [[dec(x)], [dec(B(x))], [dec(C(x))], [num(B(x) - C(x), { decimal: true, width: 5, mistakes: [{ value: C(x) - B(x), message: "Differenz B − C: linke Seite minus rechte Seite." }] })]])),
        text("Das Vorzeichen der Differenz wechselt zwischen x = ", num(lo, { decimal: true, width: 4 }), " und x = ", num(lo + 0.5, { decimal: true, width: 4 }), "."),
      ],
      `Spalte D beginnt bei x = ${dec(xs[0])} mit einer ${B(xs[0]) - C(xs[0]) > 0 ? "positiven" : "negativen"} Zahl. Lies von oben nach unten: Ab welcher Zeile hat D das andere Vorzeichen?`,
      `Differenzen: ${xs.map((x) => dec(B(x) - C(x))).join("; ")}. Der Vorzeichenwechsel liegt zwischen ${dec(lo)} und ${dec(lo + 0.5)} (genau: x = ${qs(r.s, "frac")}).`,
    ), hintRetry: `In Spalte D rechnest du B − C: Bei x = ${dec(xs[0])} also ${dec(B(xs[0]))} − ${pn(C(xs[0]))}.` }, [
      W("Spalten B und C", `In Spalte B steht die linke Seite ${ps(L)}, in Spalte C die rechte Seite ${ps(R)}, jeweils für den x-Wert aus Spalte A. Beide sind schon ausgefüllt.`, [`x = ${dec(xs[0])}: B = ${valStr(ps(L), { x: xs[0] })}`, `x = ${dec(xs[0])}: C = ${valStr(ps(R), { x: xs[0] })}`]),
      W("Differenz berechnen", "In Spalte D steht B − C: die linke minus die rechte Seite. Ist D gleich 0, sind beide Seiten gleich, und x ist eine Lösung.", xs.map((x) => `x = ${dec(x)}: ${dec(B(x))} − ${pn(C(x))} = ${dec(B(x) - C(x))}`)),
      W("Vorzeichenwechsel finden", `D hat bei x = ${dec(lo)} ein anderes Vorzeichen als bei x = ${dec(lo + 0.5)}: ${dec(B(lo) - C(lo))} und ${dec(B(lo + 0.5) - C(lo + 0.5))}. Dazwischen muss D den Wert 0 annehmen.`, [`${dec(lo)} < x < ${dec(lo + 0.5)}`]),
      W("Ergebnis", `Die Lösung liegt zwischen x = ${dec(lo)} und x = ${dec(lo + 0.5)}.`),
    ])],
  };
}

// ===========================================================================
// 1.4 Äquivalenzumformungen

// wdh-gleichung-umformung-angeben (Stufe 3) -----------------------------------------------------------

function umformungAngeben3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const xItem = retry(() => {
    const a = nz(rng, -6, 9), c = nz(rng, -6, 9), b = nz(rng, -12, 12), d = nz(rng, -12, 12);
    if (a === c) return null;
    const e: Eq = { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
    const cm = coin(rng) ? cmdT(c > 0 ? "−" : "+", [mo(Math.abs(c), v)]) : cmdT(a > 0 ? "−" : "+", [mo(Math.abs(a), v)]);
    return { e, c: cm, sty: "dec" as const };
  });
  const fItem = retry(() => {
    const [d1, d2] = pick(rng, [[2, 3], [3, 4], [2, 5], [4, 6], [3, 6], [2, 4], [5, 3], [6, 4]]);
    const n1 = randInt(rng, 1, d1 - 1), n2 = randInt(rng, 1, d2 - 1);
    if (gcdN(n1, d1) !== 1 || gcdN(n2, d2) !== 1) return null;
    const hn = lcm(d1, d2);
    const b = nz(rng, -9, 9);
    const kind = randInt(rng, 0, 2);
    let e: Eq;
    if (kind === 0) e = { l: [mo(Q(n1, d1), v), mo(b)], r: [mo(Q(n2, d2), v)] };
    else if (kind === 1) e = { l: [mo(Q(n1, d1), v), mo(Q(n2, d2), v)], r: [mo(b)] };
    else e = { l: [mo(Q(n1, d1), v), mo(Q(b, d2))], r: [mo(randInt(rng, 1, 9))] };
    if (kind === 0 && n1 * d2 === n2 * d1) return null;
    if (kind === 2 && gcdN(b, d2) !== 1) return null;
    const e1 = eqApply(e, cmdN("·", hn));
    if ([...e1.l, ...e1.r].some((t) => !isInt(t.c))) return null;
    return { e, c: cmdN("·", hn), sty: "frac" as const };
  });
  const items = shuffle(rng, [xItem, fItem]);
  return {
    steps: [withWorked(step(
      "Welche Umformung wurde gemacht? Wähle den passenden Rechenbefehl.",
      items.map(({ e, c, sty }, k) => { const e1 = eqApply(e, c); return chain([chainRow(pi(e.l, sty), pi(e.r, sty), [atRow(cmdChoice(c, e, v, rng), k)]), chainRow(pi(e1.l), pi(e1.r))]); }),
      `In ${eqS(items[0].e, items[0].sty)}: Was ist in der zweiten Zeile verschwunden? Mit welcher Rechnung erreicht man das?`,
      items.map(({ e, c, sty }) => `${eqS(e, sty)} ${cmdS(c)} → ${eqS(eqApply(e, c))}`).join("; "),
    ), items.map(({ e, c, sty }, k) => workedCmdLine(e, c, v, `Gleichung ${k + 1}`, sty)))],
  };
}

// wdh-gleichung-loesen (Stufe 2 und 3) ---------------------------------------------------------------

function gleichungLoesen(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const e = retry((): Eq | null => {
    if (level === 2) {
      const a = nz(rng, -9, 9), c = nz(rng, -9, 9);
      if (a === c || (a > 0 && c > 0) || Math.abs(a - c) < 2) return null;
      const x = coin(rng, 0.8) ? -randInt(rng, 1, 12) : randInt(rng, 1, 12);
      const b = nz(rng, -15, 15);
      const d = (a - c) * x + b;
      if (d === 0 || Math.abs(d) > 70) return null;
      return { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
    }
    const D = [0.5, 1.5, 2.5, 1.2, 0.8, 0.4, 0.6, 2, 3, -0.5, -1.5, -1.2, -0.3, 0.3, 0.7, 1.1];
    const a = Q(Math.round(pick(rng, D) * 10), 10), c = Q(Math.round(pick(rng, D) * 10), 10);
    const b = Q(nz(rng, -60, 60), 10), d = Q(nz(rng, -60, 60), 10);
    const k = sub(a, c);
    if (k.n === 0 || (isInt(a) && isInt(c))) return null;
    const x = div(sub(d, b), k);
    // handliche Lösung: ganze Zahl, eine Nachkommastelle oder Bruch mit Nenner 2, 4, 5 (Probe im Kopf bzw. mit kurzer Notiz)
    if (x.n === 0 || ![1, 2, 4, 5].includes(x.d) || Math.abs(val(x)) > 10) return null;
    const lv = pEval([mo(a, v), mo(b)], { [v]: x }), rv = pEval([mo(c, v), mo(d)], { [v]: x });
    const pl = (q: typeof x) => places(q) ?? 9;
    const maxProd = x.d === 4 ? 2 : 1;
    if (pl(lv) > 2 || pl(rv) > 2 || pl(mul(a, x)) > maxProd || pl(mul(c, x)) > maxProd) return null;
    return { l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] };
  });
  const cmds = solveCmdsLeft(e, v);
  const eqs: Eq[] = [e];
  for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
  const last = eqs[eqs.length - 1];
  const xv = cst(coef(last.l, v).n ? last.r : last.l);
  // Probe nur bei handlicher Lösung (ganz oder abbrechende Dezimalzahl); krumme Brüche: Probe entfällt
  const frac = !isInt(xv) && places(xv) === null;
  const steps = chainSteps(e, cmds, cmds.map((c, i) => specFor(c, v, eqs[i], frac)), v, rng, level === 3);
  if (!frac) steps.push(probeStep(e, v, xv));
  return { steps };
}

// wdh-gleichung-klammern ---------------------------------------------------------------------------------

function gleichungKlammern(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const r = retry(() => {
    const inner = (maxA = 3) => innerPoly(rng, v, maxA);
    let Lp: Piece[], Rp: Piece[];
    if (level === 1) {
      const k = randInt(rng, 2, 6);
      const kind = randInt(rng, 0, 2);
      if (kind === 0) { Lp = [{ k, inner: inner() }]; Rp = [{ mono: mo(nz(rng, -40, 60)) }]; }
      else if (kind === 1) { Lp = [{ k, inner: inner() }]; Rp = [{ mono: mo(nz(rng, -5, 9), v) }, { mono: mo(nz(rng, -20, 20)) }]; }
      else { Lp = [{ mono: mo(nz(rng, -5, 9), v) }, { k, inner: inner() }]; Rp = [{ mono: mo(nz(rng, -40, 60)) }]; }
    } else if (level === 2) {
      const k1 = randInt(rng, 2, 6), k2 = coin(rng, 0.8) ? randInt(rng, 2, 6) : -randInt(rng, 2, 4);
      Lp = coin(rng) ? [{ k: k1, inner: inner() }] : [{ k: k1, inner: inner() }, { mono: mo(nz(rng, -12, 12)) }];
      Rp = coin(rng) ? [{ k: k2, inner: inner() }] : [{ mono: mo(nz(rng, -5, 8), v) }, { k: k2, inner: inner() }];
    } else {
      const k1 = randInt(rng, 2, 5), k2 = pick(rng, [-1, -1, -2, -3]), k3 = pick(rng, [2, 3, 4, -2, -3]);
      Lp = [{ k: k1, inner: inner(2) }, { k: k2, inner: inner(2) }];
      Rp = coin(rng, 0.7) ? [{ k: k3, inner: inner(2) }] : [{ mono: mo(nz(rng, -12, 12)) }, { k: k3, inner: inner(2) }];
    }
    const L = piecesPoly(Lp), R = piecesPoly(Rp);
    const k = sub(coef(L, v), coef(R, v));
    if (k.n === 0) return null;
    const x = div(sub(cst(R), cst(L)), k);
    if (!isInt(x) || x.n === 0 || Math.abs(x.n) > 12) return null;
    if (collect(L).length < 1 || collect(R).length < 1) return null;
    return { Lp, Rp, L, R, x };
  });
  const misFor = (list: Piece[]) => piecesWrong(list).map((w) => ({ term: pt(w.poly), message: w.message }));
  const Ls = piecesShow(r.Lp), Rs = piecesShow(r.Rp);
  const brL = r.Lp.find((pc): pc is { k: number; inner: Poly } => !("mono" in pc))!;
  const brLParts = brL.inner.map((t) => `${dec(brL.k)} · ${ps([t])} = ${ps([mo(mul(t.c, Q(brL.k)), t.v)])}`);
  const brLSum = ps(brL.inner.map((t) => mo(mul(t.c, Q(brL.k)), t.v)));
  const firstSolve = solveCmdsLeft({ l: collect(r.L), r: collect(r.R) }, v)[0];
  return {
    steps: [
      withWorked({ ...step(
        "Löse die Klammern auf und fasse beide Seiten zusammen.",
        [text(`${Ls} = ${Rs}`), text(side(r.L, v, misFor(r.Lp), 9), " = ", side(r.R, v, misFor(r.Rp), 9))],
        `In ${Ls} = ${Rs}: Womit wird jedes Glied in der Klammer multipliziert?`,
        `${ps(collect(r.L))} = ${ps(collect(r.R))}`,
      ), hintRetry: `Rechne ${brLParts.join(" und ")}. Die Klammer wird zu ${brLSum}.` }, [
        ...(r.Lp.some((pc) => !("mono" in pc)) ? klammerLines(r.Lp, "Linke Seite: ") : [W("Linke Seite", `Links stehen keine Klammern; die Seite ist schon einfach: ${ps(collect(r.L))}.`, [ps(r.Lp.flatMap((pc) => ("mono" in pc ? [pc.mono] : [])))])]),
        ...(r.Rp.some((pc) => !("mono" in pc)) ? klammerLines(r.Rp, "Rechte Seite: ") : [W("Rechte Seite", `Rechts stehen keine Klammern; die Seite ist schon einfach: ${ps(collect(r.R))}.`, [ps(collect(r.R))])]),
        W("Gleichung ohne Klammern", "Jetzt stehen beide Seiten zusammengefasst da. Damit kann ich die Gleichung lösen.", [`${ps(collect(r.L))} = ${ps(collect(r.R))}`]),
      ]),
      withWorked({ ...step(
        "Löse die Gleichung.",
        [eqChain(`${ps(collect(r.L))} = ${ps(collect(r.R))}`, level, [text(`${ps(collect(r.L))} = ${ps(collect(r.R))}`), text(`${v} = `, num(val(r.x), { width: 3 }))])],
        `In ${ps(collect(r.L))} = ${ps(collect(r.R))}: Auf welcher Seite stehen mehr ${v}-Glieder? Womit bringst du sie auf eine Seite?`,
        `${ps(collect(r.L))} = ${ps(collect(r.R))} → ${reducedExpl(r.L, r.R, v, r.x)}`,
      ), hintRetry: `${cmdSentence(firstSolve)} Danach stehen alle ${v}-Glieder auf einer Seite.` }, solveLines({ l: collect(r.L), r: collect(r.R) }, v)),
      probeStep({ l: collect(r.L), r: collect(r.R) }, v, r.x),
    ],
  };
}

// wdh-gleichung-brueche (Stufe 3) ------------------------------------------------------------------------

function gleichungBrueche3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const r = retry(() => {
    const [d1, d2] = pick(rng, [[4, 6], [2, 3], [3, 4], [2, 5], [4, 3], [6, 4], [3, 2], [5, 2], [6, 9], [4, 10]]);
    const hn = lcm(d1, d2);
    if (hn > 20) return null;
    const N1: Poly = [mo(pick(rng, [1, 1, 2]), v), mo(nz(rng, -9, 9))];
    const N2: Poly = [mo(nz(rng, -3, 3), v), mo(nz(rng, -9, 9))];
    const kindB = coin(rng, 0.45);
    let e1: Eq, x: number, rightNum = 0;
    const f1 = hn / d1, f2 = hn / d2;
    if (!kindB) {
      e1 = { l: collect(N1.map((t) => ({ c: mul(t.c, Q(f1)), v: t.v }))), r: collect(N2.map((t) => ({ c: mul(t.c, Q(f2)), v: t.v }))) };
      const k = sub(coef(e1.l, v), coef(e1.r, v));
      if (k.n === 0) return null;
      const xq = div(sub(cst(e1.r), cst(e1.l)), k);
      if (!isInt(xq) || Math.abs(xq.n) > 15) return null;
      x = xq.n;
    } else {
      x = nz(rng, -12, 15);
      const val1 = div(pEval(N1, { [v]: Q(x) }), Q(d1)), val2 = div(pEval(N2, { [v]: Q(x) }), Q(d2));
      const rv = sub(val1, val2);
      if (!isInt(rv)) return null;
      rightNum = rv.n;
      e1 = { l: collect([...N1.map((t) => ({ c: mul(t.c, Q(f1)), v: t.v })), ...N2.map((t) => ({ c: mul(t.c, Q(-f2)), v: t.v }))]), r: [mo(rightNum * hn)] };
      if (coef(e1.l, v).n === 0) return null;
    }
    return { d1, d2, hn, N1, N2, kindB, e1, x, rightNum, f1, f2 };
  });
  const fr = (N: Poly, d: number) => `\\frac{${polyTex(N)}}{${d}}`;
  const lTex = r.kindB ? `${fr(r.N1, r.d1)} - ${fr(r.N2, r.d2)}` : fr(r.N1, r.d1);
  const rTex = r.kindB ? String(r.rightNum).replace("-", "-") : fr(r.N2, r.d2);
  const firstOnly = (N: Poly, f: number): Poly => [{ c: mul(N[0].c, Q(f)), v: N[0].v }, N[1]];
  const misL = r.kindB
    ? [{ term: pt(collect([...r.N1.map((t) => ({ c: mul(t.c, Q(r.f1)), v: t.v })), { c: mul(r.N2[0].c, Q(-r.f2)), v: r.N2[0].v }, { c: mul(r.N2[1].c, Q(r.f2)), v: "" }])), message: "Das Minus vor dem Bruchstrich gilt für den ganzen Zähler. Setze den Zähler in Klammern." }, { term: pt(collect([...firstOnly(r.N1, r.f1), ...r.N2.map((t) => ({ c: mul(t.c, Q(-r.f2)), v: t.v }))])), message: "Der ganze Zähler wird multipliziert. Setze ihn in Klammern." }]
    : [{ term: pt(firstOnly(r.N1, r.f1)), message: `Der ganze Zähler wird mit ${r.f1} multipliziert. Setze ihn in Klammern.` }];
  const misR = r.kindB ? [{ term: String(r.rightNum), message: `Auch die rechte Seite wird mit ${r.hn} multipliziert.` }] : [{ term: pt(firstOnly(r.N2, r.f2)), message: `Der ganze Zähler wird mit ${r.f2} multipliziert. Setze ihn in Klammern.` }];
  const prod = r.d1 * r.d2;
  const bigger = [...new Set([prod, 2 * r.hn, 3 * r.hn])].filter((x) => x !== r.hn && x <= 72);
  const hnGap = atRow(num(r.hn, { width: 2, mistakes: [
    ...bigger.map((value) => ({ value, message: `${value} geht auch – aber mit dem Hauptnenner, dem kleinsten gemeinsamen Vielfachen der Nenner, bleiben die Zahlen kleiner.`, remark: true })),
    ...(r.d1 + r.d2 !== r.hn ? [{ value: r.d1 + r.d2, message: "Die Nenner werden nicht addiert. Gesucht ist die kleinste Zahl, die durch beide Nenner teilbar ist." }] : []),
  ] }), 0);
  const solve = solveCmds(r.e1, v);
  const mult = (d: number) => Array.from({ length: r.hn / d }, (_, k2) => d * (k2 + 1)).join(", ");
  const expandLine = (title: string, N: Poly, d: number, f: number, sign: 1 | -1) => W(title, `${sign < 0 ? "Vor dem Bruch steht ein Minus: Es gehört zum ganzen Zähler, darum steht dort eine Klammer mit umgekehrten Vorzeichen. " : ""}${r.hn} geteilt durch den Nenner ${d} ist ${f}. Der Zähler wird als Ganzes mit ${f} multipliziert (Klammer!) und dann ausmultipliziert.`, undefined, { math: `${sign < 0 ? "-" : ""}${r.hn} \\cdot ${fr(N, d)} = ${sign < 0 ? "-" : ""}${f} \\cdot (${polyTex(N)}) = ${polyTex(collect(N.map((t) => ({ c: mul(t.c, Q(sign * f)), v: t.v }))))}` });
  const w1: WorkedLine[] = [
    W("Hauptnenner bestimmen", `Der Hauptnenner ist die kleinste Zahl, die durch beide Nenner (${r.d1} und ${r.d2}) teilbar ist.`, [`Vielfache von ${r.d1}: ${mult(r.d1)}`, `Vielfache von ${r.d2}: ${mult(r.d2)}`, `kleinstes gemeinsames Vielfaches: ${r.hn}`]),
    W("Beide Seiten mal Hauptnenner", `Ich multipliziere jede Seite der Gleichung mit ${r.hn}, damit die Nenner verschwinden.`, undefined, { math: chainTex([{ l: lTex, r: rTex, cmd: ["\\cdot", String(r.hn)] }, { l: polyTex(r.e1.l), r: polyTex(r.e1.r) }]).tex }),
    expandLine(r.kindB ? "Erster Bruch" : "Linke Seite", r.N1, r.d1, r.f1, 1),
    ...(r.kindB
      ? [expandLine("Zweiter Bruch (mit Minus)", r.N2, r.d2, r.f2, -1), W("Rechte Seite", `Die Zahl rechts wird auch mit ${r.hn} multipliziert.`, [`${r.hn} · ${pn(r.rightNum)} = ${r.rightNum * r.hn}`])]
      : [expandLine("Rechte Seite", r.N2, r.d2, r.f2, 1)]),
    W("Neue Gleichung", "So steht die Gleichung ohne Brüche da, mit den zusammengefassten Gliedern.", [eqS(r.e1)]),
  ];
  return {
    steps: [
      withWorked(step(
        "Multipliziere beide Seiten mit dem Hauptnenner. Schreibe die neue Zeile ohne Brüche und fasse zusammen.",
        [chainTex([{ l: lTex, r: rTex, cmd: ["\\cdot", hnGap] }, { l: side(r.e1.l, v, misL, 9), r: side(r.e1.r, v, misR, 9) }])],
        `Der Hauptnenner von ${r.d1} und ${r.d2} ist das kleinste gemeinsame Vielfache. Ein Zähler mit zwei Gliedern wird als Ganzes multipliziert, setze ihn in Klammern.`,
        `Hauptnenner ${r.hn}: ${r.kindB ? `${r.f1} · (${ps(r.N1)}) − ${r.f2} · (${ps(r.N2)}) = ${r.hn} · ${pn(r.rightNum)}` : `${r.f1} · (${ps(r.N1)}) = ${r.f2} · (${ps(r.N2)})`}, also ${eqS(r.e1)}`,
      ), w1),
      withWorked({ ...step(
        "Löse die Gleichung.",
        [eqChain(eqS(r.e1), 3, [m`${eqTex(r.e1)} \quad\Rightarrow\quad ${v} = ${num(r.x, { width: 3 })}`])],
        `In ${eqS(r.e1)}: Bringe die ${v}-Glieder auf eine Seite und die Zahlen auf die andere.`,
        `${eqS(r.e1)} → ${reducedExpl(r.e1.l, r.e1.r, v, Q(r.x))}`,
      ), hintRetry: cmdSentence(solve[0]) }, [...workedSolve(r.e1, solve, v), { title: "Lösung", text: `Also ist $${v} = ${polyTex([mo(r.x)])}$.` }]),
      probeStep(r.e1, v, Q(r.x), "dec", "bruchfreie"),
    ],
  };
}

// wdh-gleichung-fehler (Stufe 2: Vorzeichenfehler bei der Minusklammer) -----------------------------------

/** Kette „c·x − (a·x ± b) = d“ mit Fehlern in den Zeilen errs (2 Klammer, 3 Zusammenfassen, 4 Vorzeichen beim Umformen, 5 Teilen) */
function fehlerKette(rng: Rng, v: string, errs: number[]) {
  return retry(() => {
    const c = randInt(rng, 3, 9), a = randInt(rng, 1, c - 2), b = randInt(rng, 2, 12);
    const inner: Poly = [mo(a, v), mo(coin(rng) ? b : -b)];
    const k = c - a;
    const x = nz(rng, -9, 12);
    const rc = -val(inner[1].c);
    const d = k * x + rc;
    const c2 = errs.includes(2) ? -rc : rc;
    const K = errs.includes(3) ? c + a : k;
    const cmd1 = cmdN(c2 > 0 ? "−" : "+", Math.abs(c2));
    const r4 = errs.includes(4) ? d + c2 : d - c2;
    if (r4 % K !== 0) return null;
    const x5 = errs.includes(5) ? -r4 / K : r4 / K;
    if (errs.length && x5 === x) return null;
    if (errs.includes(5) && r4 === 0) return null;
    const leftShow = `${kv(c, v)} − (${ps(inner)})`;
    const rowsS: [string, string][] = [[leftShow, dec(d)], [`${kv(c, v)} − ${kv(a, v)}${sn(c2)}`, dec(d)], [ps([mo(K, v), mo(c2)]), dec(d)], [kv(K, v), dec(r4)], [v, dec(x5)]];
    const cmds = ["", "", cmdS(cmd1), cmdS(cmdN(":", K)), ""];
    const good: [string, string][] = [[leftShow, dec(d)], [`${kv(c, v)} − ${kv(a, v)}${sn(rc)}`, dec(d)], [ps([mo(k, v), mo(rc)]), dec(d)], [kv(k, v), dec(d - rc)], [v, dec(x)]];
    const goodT: [string, string][] = [["", ""], [pt([mo(c, v), mo(-a, v), mo(rc)]), String(d)], [pt([mo(k, v), mo(rc)]), String(d)], [pt([mo(k, v)]), String(d - rc)], [v, String(x)]];
    const why: Record<number, string> = {
      2: `Zeile 2: Das Minus vor der Klammer ändert jedes Vorzeichen: −(${ps(inner)}) = −${kv(a, v)}${sn(rc)}.`,
      3: `Zeile 3: ${kv(c, v)} − ${kv(a, v)} = ${kv(k, v)}, nicht ${kv(c + a, v)}.`,
      4: `Zeile 4: ${dec(d)} ${cmdS(cmd1).slice(2)} = ${dec(d - c2)}, nicht ${dec(d + c2)}.`,
      5: `Zeile 5: ${dec(r4)} : ${pn(K)} = ${dec(r4 / K)} – das Vorzeichen stimmt nicht.`,
    };
    return { rowsS, cmds, good, goodT, x, x5, why, leftShow, d, k, rc, c, a };
  });
}

type FehlerK = ReturnType<typeof fehlerKette>;

/** Lösungsweg „Zeile für Zeile prüfen“: jede Zeile folgt (oder nicht) aus der Zeile davor */
function fehlerPruefLines(K: FehlerK, errs: number[], v: string): WorkedLine[] {
  const what: Record<number, string> = {
    2: "Die Klammer wird aufgelöst. Ein Minus vor der Klammer dreht jedes Vorzeichen in der Klammer um.",
    3: `Gleichartige Glieder werden zusammengefasst: die ${v}-Glieder miteinander.`,
    4: `Die Zahl ohne ${v} wird auf die andere Seite gebracht (${K.cmds[2]} auf beiden Seiten).`,
    5: `Beide Seiten werden durch die Zahl vor ${v} geteilt (${K.cmds[3]}).`,
  };
  const lines: WorkedLine[] = [];
  for (let i = 2; i <= 5; i++) {
    const shown = `${K.rowsS[i - 1][0]} = ${K.rowsS[i - 1][1]}`;
    const good = `${K.good[i - 1][0]} = ${K.good[i - 1][1]}`;
    const bad = errs.includes(i);
    lines.push(W(`Zeile ${i - 1} → Zeile ${i}`, `${what[i]} ${bad ? `Hier stimmt etwas nicht: ${K.why[i].replace(/^Zeile \d: /, "")}` : "Das stimmt."}`, bad ? [`geschrieben: ${shown}`, `richtig: ${good}`] : [`${shown}  ✓`]));
  }
  lines.push(W("Ergebnis", errs.length ? `Fehler in ${errs.length > 1 ? "den Zeilen " + errs.join(" und ") : "Zeile " + errs[0]}. Gefragt ist immer nur: Folgt die Zeile richtig aus der Zeile davor? Eine Zeile kann also richtig aus der Zeile davor folgen, auch wenn schon früher ein Fehler passiert ist.` : "Alle Zeilen folgen richtig aus der jeweils vorigen. Es steckt kein Fehler in der Rechnung."));
  return lines;
}

/** Lösungsweg „richtig lösen“ aus der fehlerfreien Zeilenfolge */
/** Lösungsweg der Kette; from = richtige Zeile, ab der gerechnet wird (Standard 1 = Aufgabe) */
function fehlerSolveLines(K: FehlerK, v: string, from = 1): WorkedLine[] {
  const g = K.good.map(([l, r]) => `${l} = ${r}`);
  const lines = [
    W("Klammer auflösen", "Das Minus vor der Klammer ändert das Vorzeichen jedes Glieds in der Klammer.", [g[0], g[1]]),
    W("Zusammenfassen", `Die ${v}-Glieder werden zusammengefasst: ${kv(K.c, v)} − ${kv(K.a, v)} = ${kv(K.k, v)}.`, [g[2]]),
    W("Zahl auf die andere Seite", `Die Zahl ohne ${v} wird auf beiden Seiten ${K.rc > 0 ? "abgezogen" : "addiert"}.`, [g[3]]),
    W("Durch die Zahl vor der Variablen teilen", `Beide Seiten werden durch ${K.k} geteilt.`, [g[4]]),
  ];
  return from <= 1 ? lines : [W(`Ab Zeile ${from}`, "Ich rechne mit der richtigen Zeile weiter.", [g[from - 1]]), ...lines.slice(from - 1)];
}

function fehlerRows(K: ReturnType<typeof fehlerKette>, errs: number[]) {
  const rows: Inline[][][] = K.rowsS.map(([l, r], i) => chainRow([l], [r], [K.cmds[i]]));
  const mark = errs.map((e) => ({ row: e - 1, side: (e === 2 || e === 3 ? "l" : "r") as "l" | "r", id: "fehler" }));
  return chain(rows, { labels: true, mark });
}

function gleichungFehler2(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const name = pick(rng, NAMES);
  const r0 = rng();
  const errRow = r0 < 0.28 ? 2 : r0 < 0.44 ? 3 : r0 < 0.6 ? 4 : r0 < 0.76 ? 5 : 0;
  const errs = errRow ? [errRow] : [];
  const K = fehlerKette(rng, v, errs);
  const opts = ["Zeile 2", "Zeile 3", "Zeile 4", "Zeile 5", "Kein Fehler"];
  const answer = errRow === 0 ? 4 : errRow - 2;
  // Ohne Fehler (errRow = 0) wird die Korrektur übersprungen; die Zeile 2 liefert nur gültige Platzhalter.
  const row = errRow || 2;
  const [gl, gr] = K.goodT[row - 1];
  const [wl, wr] = K.rowsS[row - 1];
  const copyMsg = `Das ist ${gen(name)} Zeile – rechne sie selbst aus der Zeile davor.`;
  const signL = gl.replace(/[+-](\d+)$/, (mm) => (mm[0] === "+" ? "-" : "+") + mm.slice(1));
  const fix = withWorked(step(
    `Schreibe Zeile ${row} richtig.`,
    [text(tg(gl, { vars: [v], width: 10, form: row === 2 ? undefined : "combined", mistakes: [{ term: wl.replace(/−/g, "-").replace(/ /g, ""), message: copyMsg }, ...(signL !== gl ? [{ term: signL, message: "Achte auf das Vorzeichen der Zahl." }] : [])] }), " = ", tg(gr, { vars: [v], width: 5, mistakes: [{ term: wr.replace(/−/g, "-"), message: copyMsg }] }))],
    `Von Zeile ${row - 1} aus: Welche Umformung führt zur richtigen Zeile ${row}?`,
    `Zeile ${row}: ${K.good[row - 1][0]} = ${K.good[row - 1][1]}`,
  ), [{ title: `Zeile ${row}`, text: "Die falsche Zeile wird genau hier korrigiert – so, wie sie aus der Zeile davor folgt.", calc: [`${K.good[row - 1][0]} = ${K.good[row - 1][1]}`] }]);
  fix.showIf = { step: 0, equals: [0, 1, 2, 3] };
  return {
    intro: [text(`${name} löst eine Gleichung:`), fehlerRows(K, errs)],
    steps: [
      withWorked(step("In welcher Zeile steckt ein Fehler?", [{ t: "choice", options: opts, answer: [answer], mistakes: opts.map((_, i) => i).filter((i) => i !== answer).map((option) => ({ option, message: option === 4 ? "Prüfe noch einmal jede Zeile: Folgt sie richtig aus der Zeile davor?" : "Rechne diese Zeile selbst nach: Folgt sie richtig aus der Zeile davor?", ...(errRow ? { mark: "fehler" } : {}) })) }], `Vergleiche in den Zeilen zu ${K.leftShow} = ${dec(K.d)}: Wurden Klammern und Vorzeichen auf beiden Seiten gleich behandelt?`, errRow ? K.why[errRow] : "Alle Zeilen sind richtig."), fehlerPruefLines(K, errs, v)),
      fix,
      // ohne Fehler (oder mit Fehler erst in der letzten Zeile) steht die Lösung schon da: nichts mehr selbst rechnen; sonst
      // geht die Kette ab der gerade korrigierten Zeile weiter
      ...(errRow === 0 || row === 5 ? [] : [withWorked(step("Löse die Gleichung richtig.", [eqChain(`${K.good[row - 1][0]} = ${K.good[row - 1][1]}`, 2, [text(`${K.leftShow} = ${dec(K.d)}`), text(`${v} = `, num(K.x, { width: 3, ...(K.x5 !== K.x ? { mistakes: [{ value: K.x5, message: `Das ist ${gen(name)} falsches Ergebnis.` }] } : {}) }))])], `Rechne ab deiner richtigen Zeile ${row} weiter.`, K.good.slice(row).map(([l, r]) => `${l} = ${r}`).join(" → ")), [...fehlerSolveLines(K, v, row), W("Lösung", `Die Lösung ist ${v} = ${dec(K.x)}.${errRow ? ` Das Ergebnis, das die Rechnung oben liefert (${v} = ${dec(K.x5)}), ist falsch.` : ""}`, [`${v} = ${dec(K.x)}`])])]),
    ],
  };
}

/** Rückmeldungen zur Zeilenauswahl (markieren nach dem 2. Versuch die Fehlerstellen) */
const lineMis = (n: number, answer: number[], noneIdx = -1, withMark = true) => Array.from({ length: n }, (_, i) => i).filter((i) => !answer.includes(i)).map((option) => ({ option, message: option === noneIdx ? "Es steckt ein Fehler in der Kette. Prüfe jede Umformung: Ist sie erlaubt?" : "Rechne diese Zeile selbst aus der Zeile davor nach – sie stimmt.", ...(withMark ? { mark: "fehler" } : {}) }));

/** Stufe 3: Mehrfachwahl „Welche Zeilen sind falsch?“ – zwei Rechenfehler, „| : x“ (auch in der Mitte) oder alles richtig */
function gleichungFehler3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const name = pick(rng, NAMES);
  const instr = "Welche Zeilen folgen nicht richtig aus der Zeile davor? Wähle alle aus.";
  const r0 = rng();
  if (r0 < 0.45) {
    // Teilen durch x bzw. richtige Alternative
    const r = retry(() => { const k = randInt(rng, 2, 7), m = nz(rng, -5, 9), b = nz(rng, -8, 9), p = nz(rng, -12, 12); return k !== m && Math.abs(k - m) >= 2 ? { k, m, b, p } : null; });
    const variant = pick(rng, ["plus", "bracket", "mid", "mid", "ok"] as const);
    const kv0 = kv(r.k, v), mv = kv(r.m, v);
    let lines: [string, string, string][], errRow: number, Lshown: string, answerL: number[], corrL = "", corrMis: { term: string; message: string }[] = [];
    const cm = cmdS(cmdT(r.m > 0 ? "−" : "+", [mo(Math.abs(r.m), v)]));
    if (variant === "mid") {
      // k·x² = (k·q)·x | : x → k·x = k·q | : k → x = q   (Fehler in Zeile 2, Zeile 3 ist richtig)
      const q = nz(rng, -6, 7);
      const kq = r.k * q;
      lines = [[`${kv0}²`, kv(kq, v), `| : ${v}`], [kv0, dec(kq), cmdS(cmdN(":", r.k))], [v, dec(q), ""]];
      errRow = 2; Lshown = `L = {${dec(q)}}`; answerL = [0, q];
      corrL = `${r.k}${v}^2${kq > 0 ? "-" : "+"}${Math.abs(kq)}${v}`;
      corrMis = [{ term: `${r.k}${v}^2${kq > 0 ? "+" : "-"}${Math.abs(kq)}${v}`, message: `Achte auf das Rechenzeichen: ${cmdS(cmdT(kq > 0 ? "−" : "+", [mo(Math.abs(kq), v)]))}.` }];
      const cmMid = cmdS(cmdT(kq > 0 ? "−" : "+", [mo(Math.abs(kq), v)]));
      return fehler3Out(name, v, instr, lines, errRow, Lshown, answerL, `Rechne in Zeile 1 statt „| : ${v}“ den Befehl „${cmMid}“. Wie heißt Zeile 2 dann?`, corrL, corrMis, `${ps([mo(r.k, v + "²"), mo(-kq, v)])} = 0`, `Von Zeile 1 zu Zeile 2 wurde durch ${v} geteilt. Das ist nicht erlaubt, weil ${v} = 0 sein könnte. Zeile 3 folgt dagegen richtig aus Zeile 2.`);
    }
    const core: [string, string, string][] = [[kv0, mv, variant === "ok" ? cm : `| : ${v}`], variant === "ok" ? [kv(r.k - r.m, v), "0", cmdS(cmdN(":", r.k - r.m))] : [dec(r.k), dec(r.m), ""]];
    if (variant === "ok") core.push([v, "0", ""]);
    const pre: [string, string, string][] = variant === "bracket"
      ? [[`${r.k}(${ps([mo(1, v), mo(r.b)])})`, ps([mo(r.m, v), mo(r.k * r.b)]), ""], [ps([mo(r.k, v), mo(r.k * r.b)]), ps([mo(r.m, v), mo(r.k * r.b)]), cmdS(cmdN(r.k * r.b > 0 ? "−" : "+", Math.abs(r.k * r.b)))]]
      : [[ps([mo(r.k, v), mo(r.p)]), ps([mo(r.m, v), mo(r.p)]), cmdS(cmdN(r.p > 0 ? "−" : "+", Math.abs(r.p)))]];
    lines = [...pre, ...core];
    errRow = variant === "ok" ? 0 : lines.length;
    Lshown = variant === "ok" ? "L = {0}" : "L = { }";
    answerL = [0];
    corrL = pt([mo(r.k - r.m, v)]);
    corrMis = [{ term: pt([mo(r.k + r.m, v)]), message: `Achte auf das Rechenzeichen: ${cm}.` }];
    if (variant === "ok") return fehler3Ok(name, v, instr, lines, Lshown);
    return fehler3Out(name, v, instr, lines, errRow, Lshown, answerL, `Rechne in Zeile ${errRow - 1} statt „| : ${v}“ den Befehl „${cm}“. Wie heißt Zeile ${errRow} dann?`, corrL, corrMis, `${ps([mo(r.k - r.m, v)])} = 0`, `Zu Zeile ${errRow} wurde durch ${v} geteilt. Das ist nicht erlaubt, weil ${v} = 0 sein könnte.`);
  }
  const errs = pick(rng, [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]]);
  const K = fehlerKette(rng, v, errs);
  const first = errs[0];
  const [gl, gr] = K.goodT[first - 1];
  const opts = ["Zeile 2", "Zeile 3", "Zeile 4", "Zeile 5", "Kein Fehler"];
  const ans = errs.map((e) => e - 2);
  const [wl, wr] = K.rowsS[first - 1];
  const copyMsg = `Das ist ${gen(name)} Zeile – rechne sie selbst aus der Zeile davor.`;
  const signL = gl.replace(/[+-](\d+)$/, (mm) => (mm[0] === "+" ? "-" : "+") + mm.slice(1));
  return {
    intro: [text(`${name} löst eine Gleichung:`), fehlerRows(K, errs)],
    steps: [
      withWorked(step(instr, [{ t: "choice", options: opts, answer: ans, multiple: true, mistakes: lineMis(opts.length, ans, 4) }], "Prüfe Zeile 2 bis Zeile 5 einzeln: Folgt jede richtig aus der Zeile davor, auch nach einer falschen Zeile?", errs.map((e) => K.why[e]).join(" ")), fehlerPruefLines(K, errs, v)),
      withWorked(step(`Schreibe Zeile ${first} richtig.`, [text(tg(gl, { vars: [v], width: 10, form: first === 2 ? undefined : "combined", mistakes: [{ term: wl.replace(/−/g, "-").replace(/ /g, ""), message: copyMsg }, ...(signL !== gl ? [{ term: signL, message: "Achte auf das Vorzeichen der Zahl." }] : [])] }), " = ", tg(gr, { vars: [v], width: 5, mistakes: [{ term: wr.replace(/−/g, "-"), message: copyMsg }] }))], `Gehe von Zeile ${first - 1} aus: Rechne die Umformung selbst nach.`, `Zeile ${first}: ${K.good[first - 1][0]} = ${K.good[first - 1][1]}`), [
        W("Von der richtigen Zeile ausgehen", `Zeile ${first} muss aus Zeile ${first - 1} folgen. Dafür rechne ich die Umformung selbst aus, ohne Rücksicht auf ${gen(name)} Zeile ${first}.`, [`Zeile ${first - 1}: ${K.good[first - 2][0]} = ${K.good[first - 2][1]}`]),
        W(`Zeile ${first} richtig`, K.why[first].replace(/^Zeile \d: /, ""), [`${K.good[first - 1][0]} = ${K.good[first - 1][1]}`]),
      ]),
      withWorked(step("Löse die Gleichung richtig.", [eqChain(`${K.good[first - 1][0]} = ${K.good[first - 1][1]}`, 3, [text(`${K.leftShow} = ${dec(K.d)}`), text(`${v} = `, num(K.x, { width: 3, mistakes: [{ value: K.x5, message: `Das ist ${gen(name)} falsches Ergebnis.` }] }))])], `Rechne ab deiner richtigen Zeile ${first} weiter.`, K.good.slice(first).map(([l, r]) => `${l} = ${r}`).join(" → ")), [...fehlerSolveLines(K, v, first), W("Lösung", `Die Lösung ist ${v} = ${dec(K.x)}.`, [`${v} = ${dec(K.x)}`])]),
    ],
  };
}

/** Lösungsweg „Umformungen prüfen“: jede Zeile aus der Zeile davor, mit Befehl hinter dem Strich */
function fehlerKettePruef(lines: [string, string, string][], errRow: number, v: string, why: string): WorkedLine[] {
  const out: WorkedLine[] = lines.slice(1).map((_, j) => {
    const [l1, r1, c1] = lines[j];
    const [l2, r2] = lines[j + 1];
    const bad = j + 2 === errRow;
    const div = new RegExp(`: ${v}$`).test(c1.trim());
    return W(`Zeile ${j + 1} → Zeile ${j + 2}`, bad ? (div ? `Hier wird durch ${v} geteilt (${c1}). Das ist nicht erlaubt, weil ${v} gleich 0 sein könnte – durch 0 darf man nicht teilen. Dabei kann die Lösung ${v} = 0 verloren gehen.` : `Hier stimmt etwas nicht: ${why}`) : `Die Umformung ${c1 ? `„${c1}“` : "(Klammer auflösen oder zusammenfassen)"} ist erlaubt und richtig gerechnet.`, [`${l1} = ${r1}   ${c1}`, `${l2} = ${r2}`]);
  });
  out.push(W("Ergebnis", errRow > 0 ? `Der Fehler steckt beim Schritt zu Zeile ${errRow}. ${why}` : "Alle Umformungen sind erlaubt und richtig gerechnet: kein Fehler."));
  return out;
}

function fehler3Out(name: string, v: string, instr: string, lines: [string, string, string][], errRow: number, Lshown: string, answerL: number[], corrInstr: string, corrL: string, corrMis: { term: string; message: string }[], corrShow: string, why: string): Draft {
  const opts = lines.slice(1).map((_, i) => `Zeile ${i + 2}`).concat(["Kein Fehler"]);
  const ans = [errRow - 2];
  const rows = lines.map(([l, rr, c]) => chainRow([l], [rr], [c]));
  const cm = /den Befehl „(.+?)“/.exec(corrInstr)?.[1] ?? "";
  const prev = lines[errRow - 2];
  const two = answerL.length === 2;
  const kCoef = two ? Number(lines[errRow - 1][0].replace(v, "").replace("−", "-")) : 0;
  const kq = two ? Number(lines[errRow - 1][1].replace("−", "-").replace(",", ".")) : 0;
  const coefRaw = /^(−?\d*)/.exec(corrShow)?.[1] ?? "";
  const w2: WorkedLine[] = [
    W(`Nicht durch ${v} teilen`, `Statt durch ${v} zu teilen, bringe ich das ${v}-Glied der rechten Seite nach links. Das geht durch Subtrahieren oder Addieren und ist immer erlaubt.`, [`${prev[0]} = ${prev[1]}   ${cm}`]),
    W("Neue Zeile", `Ich rechne die Umformung auf beiden Seiten aus. Rechts bleibt 0 stehen.`, [corrShow]),
  ];
  const w3: WorkedLine[] = two
    ? [
      W(`${v} ausklammern`, `Beide Glieder enthalten ${v}. Ich klammere ${v} aus.`, [`${corrShow}`, `${v} · (${kv(kCoef, v)} ${kq > 0 ? "−" : "+"} ${dec(Math.abs(kq))}) = 0`]),
      W("Produkt gleich 0", "Ein Produkt ist 0, wenn einer der Faktoren 0 ist. Darum gibt es zwei Lösungen.", [`${v} = 0`, `${kv(kCoef, v)} ${kq > 0 ? "−" : "+"} ${dec(Math.abs(kq))} = 0  →  ${v} = ${dec(kq / kCoef)}`]),
      W("Lösungsmenge", `Beide Zahlen sind Lösungen: L = {${answerL.map(dec).join("; ")}}.`),
    ]
    : [
      W("Durch die Zahl teilen", `Vor ${v} steht eine Zahl (${coefRaw || "1"}). Durch eine Zahl, die nicht 0 ist, darf man beide Seiten teilen.`, [`${corrShow}   | : ${pn(Number(coefRaw === "−" ? -1 : coefRaw === "" ? 1 : coefRaw.replace("−", "-")))}`, `${v} = 0`]),
      W("Lösungsmenge", `Es gibt genau eine Lösung, nämlich 0: L = {0}. Die Zahl 0 darf man nie einfach „verlieren“.`),
    ];
  return {
    intro: [text(`${name} löst eine Gleichung und notiert am Ende ${Lshown}.`), chain(rows, { labels: true, mark: [{ row: errRow - 1, side: "l", id: "fehler" }] })],
    steps: [
      withWorked(step(instr, [{ t: "choice", options: opts, answer: ans, multiple: true, mistakes: lineMis(opts.length, ans, opts.length - 1) }], `Prüfe jede Zeile einzeln: Welche Umformungen sind erlaubt? Was passiert, wenn ${v} = 0 ist?`, why), fehlerKettePruef(lines, errRow, v, why)),
      withWorked(step(corrInstr, [text(tg(corrL, { vars: [v], form: "combined", width: 9, powers: corrL.includes("^"), mistakes: corrMis }), " = ", tg("0", { vars: [v], width: 4 }))], `In Zeile ${errRow - 1}: Führe die Umformung auf beiden Seiten aus und vergleiche mit der falschen Zeile.`, corrShow), w2),
      withWorked(step("Gib die richtige Lösungsmenge an.", [{ t: "solset", answer: answerL, fields: 2, signed: true, allLabel: "L = ℚ" }], `Prüfe auch ${v} = 0: Setze 0 in die erste Gleichung ein.`, `L = {${answerL.map((x) => dec(x)).join("; ")}}`), w3),
    ],
  };
}

function fehler3Ok(name: string, v: string, instr: string, lines: [string, string, string][], Lshown: string): Draft {
  const opts = lines.slice(1).map((_, i) => `Zeile ${i + 2}`).concat(["Kein Fehler"]);
  const ans = [opts.length - 1];
  const rows = lines.map(([l, rr, c]) => chainRow([l], [rr], [c]));
  const first = lines[0];
  return {
    intro: [text(`${name} löst eine Gleichung und notiert am Ende ${Lshown}.`), chain(rows, { labels: true })],
    steps: [
      withWorked(step(instr, [{ t: "choice", options: opts, answer: ans, multiple: true, mistakes: lineMis(opts.length, ans, -1, false) }], `Prüfe jede Zeile einzeln: Welche Umformungen sind erlaubt? Was passiert, wenn ${v} = 0 ist?`, `Alles richtig: ${gen(name)} Umformungen sind alle erlaubt – geteilt wird nur durch eine Zahl.`), fehlerKettePruef(lines, 0, v, "")),
      // ohne Fehler steht die Lösungsmenge schon da; die Probe mit 0 bleibt (darum geht es in Stufe 3)
      withWorked(step(`Mache die Probe mit ${v} = 0: Welchen Wert hat die linke Seite der ersten Gleichung?`, [text(`Linke Seite: ${first[0]} = `, num(val(pEval(parseSide(first[0], v), { [v]: Q(0) })), { width: 4 }))], `Setze 0 für ${v} ein.`, `Für ${v} = 0 haben beide Seiten denselben Wert.`), [W("Null einsetzen", `Ich setze 0 für ${v} in die linke Seite ein. Ein Produkt mit 0 ist 0; übrig bleibt nur die Zahl ohne ${v}.`, [valStr(first[0], { [v]: 0 })])]),
    ],
  };
}

/** einfache Seiten wie „3x + 5“ oder „4(x − 2)“ für die Probe auswerten */
function parseSide(show: string, v: string): Poly {
  const m2 = /^(−?\d*)\((.*)\)$/.exec(show.replace(/ /g, ""));
  const toPoly = (t: string): Poly => {
    const out: Poly = [];
    for (const part of t.replace(/−/g, "-").replace(/-/g, "+-").split("+").filter(Boolean)) {
      if (part.includes(v)) { const c = part.replace(v, ""); out.push(mo(c === "" ? 1 : c === "-" ? -1 : Number(c), v)); }
      else out.push(mo(Number(part)));
    }
    return out;
  };
  if (m2) { const k = m2[1] === "" ? 1 : m2[1] === "−" ? -1 : Number(m2[1].replace("−", "-")); return toPoly(m2[2]).map((t) => ({ c: mul(t.c, Q(k)), v: t.v })); }
  return toPoly(show.replace(/ /g, ""));
}

// wdh-formel-umstellen ---------------------------------------------------------------------------------

interface Formel {
  ctx: string;
  formula: string;
  target: string;
  term: { ans: string; vars: string[]; mistakes: { term: string; message: string; remark?: boolean }[] };
  solved: string;
  given: string;
  ask: string;
  value: number;
  unit: string;
  calc: string;
  hint: string;
  why?: { q: string; ok: string; wrong: [string, string][] };
  /** Umformungsweg: [Gleichung, Befehl hinter dem Strich, Begründung] */
  way: [string, string, string][];
}

function formel(level: Level, rng: Rng): Formel {
  const list: (() => Formel | null)[] = [];
  if (level === 1) {
    list.push(() => {
      const a = randInt(rng, 3, 12), b = randInt(rng, 2, 12);
      if (a === b) return null;
      const A = a * b;
      return { ctx: "rechteck", way: [["A = a · b", "| : a", "b ist mit a malgenommen. Rückwärts teile ich beide Seiten durch a."], ["A : a = b", "", "Jetzt steht b allein."]], formula: "A = a · b", target: "b", term: { ans: "A:a", vars: ["A", "a", "b"], mistakes: [{ term: "a:A", message: "Der Flächeninhalt A wird durch die Länge a geteilt, nicht umgekehrt." }, { term: "A*a", message: "Umkehren: Statt mal a wird durch a geteilt." }, { term: "A-a", message: "a · b heißt a mal b. Die Umkehrung ist die Division." }] }, solved: "b = A : a", given: `Ein Rechteck hat den Flächeninhalt A = ${A} cm² und die Länge a = ${a} cm.`, ask: "Wie breit ist es?", value: b, unit: "cm", calc: `b = ${A} : ${a} = ${b}`, hint: `In A = a · b: Womit ist b malgenommen? Welche Rechnung macht das rückgängig?`, why: { q: "Warum darf man beide Seiten durch $a$ teilen?", ok: "Weil $a \\neq 0$ ist und Division die Umkehrung der Multiplikation ist: Teile ich beide Seiten durch $a$, bleibt $b$ allein.", wrong: [["Weil $A$ größer als $a$ ist.", "Nicht die Größe der Zahlen erlaubt das Teilen, sondern die Rechenregel: Durch eine Zahl ungleich 0 darf man beide Seiten teilen."], ["Weil man beim Umstellen nur die linke Seite verändern darf.", "Eine Äquivalenzumformung muss auf beiden Seiten geschehen, sonst stimmt die Gleichung nicht mehr."]] } };
    });
    list.push(() => {
      const a = randInt(rng, 3, 25), sides = pick(rng, [3, 4]);
      const u = sides * a;
      const fig = sides === 4 ? "Quadrat" : "gleichseitiges Dreieck";
      return { ctx: "umfang" + sides, way: [[`u = ${sides} · a`, `| : ${sides}`, `a ist mit ${sides} malgenommen. Rückwärts teile ich beide Seiten durch ${sides}.`], [`u : ${sides} = a`, "", "Jetzt steht a allein."]], formula: `u = ${sides}a`, target: "a", term: { ans: `u:${sides}`, vars: ["u", "a"], mistakes: [{ term: `${sides}u`, message: `Umkehren: Statt mal ${sides} wird durch ${sides} geteilt.` }, { term: `u-${sides}`, message: `${sides}a heißt ${sides} · a. Die Umkehrung ist die Division.` }] }, solved: `a = u : ${sides}`, given: `Ein ${fig} hat den Umfang u = ${u} cm.`, ask: "Wie lang ist eine Seite?", value: a, unit: "cm", calc: `a = ${u} : ${sides} = ${a}`, hint: `In u = ${sides}a: Womit ist a malgenommen? Welche Rechnung macht das rückgängig?`, why: { q: `Warum darf man beide Seiten durch $${sides}$ teilen?`, ok: `Weil $${sides} \\neq 0$ ist und Division die Umkehrung der Multiplikation ist: Teile ich beide Seiten durch $${sides}$, bleibt $a$ allein.`, wrong: [[`Weil $u$ ein Vielfaches von $${sides}$ ist.`, "Das ist hier zwar so, aber nicht der Grund: Durch eine Zahl ungleich 0 darf man immer beide Seiten teilen."], ["Weil nur die rechte Seite verändert werden darf.", "Eine Äquivalenzumformung muss auf beiden Seiten geschehen, sonst stimmt die Gleichung nicht mehr."]] } };
    });
    list.push(() => {
      const walk = coin(rng, 0.3);
      const vv = walk ? pick(rng, [4, 5]) : pick(rng, [12, 15, 16, 18, 20]), t = walk ? randInt(rng, 2, 4) : randInt(rng, 2, 5);
      const s = vv * t;
      return { ctx: "weg", way: [["s = v · t", "| : v", "t ist mit v malgenommen. Rückwärts teile ich beide Seiten durch v."], ["s : v = t", "", "Jetzt steht t allein."]], formula: "s = v · t", target: "t", term: { ans: "s:v", vars: ["s", "v", "t"], mistakes: [{ term: "v:s", message: "Der Weg s wird durch die Geschwindigkeit v geteilt." }, { term: "s*v", message: "Umkehren: Statt mal v wird durch v geteilt." }] }, solved: "t = s : v", given: walk ? `Eine Wandergruppe geht s = ${s} km mit einer Geschwindigkeit von v = ${vv} km/h.` : `Eine Radfahrerin fährt s = ${s} km mit einer Geschwindigkeit von v = ${vv} km/h.`, ask: "Wie lange ist sie unterwegs?", value: t, unit: "h", calc: `t = ${s} : ${vv} = ${t}`, hint: `In s = v · t: Womit ist t malgenommen? Welche Rechnung macht das rückgängig?`, why: { q: "Warum darf man beide Seiten durch $v$ teilen?", ok: "Weil $v \\neq 0$ ist und Division die Umkehrung der Multiplikation ist: Teile ich beide Seiten durch $v$, bleibt $t$ allein.", wrong: [["Weil $s$ größer als $v$ ist.", "Nicht die Größe der Zahlen erlaubt das Teilen, sondern die Rechenregel: Durch eine Zahl ungleich 0 darf man beide Seiten teilen."], ["Weil $v$ nur auf der rechten Seite vorkommt.", "Beide Seiten werden durch dieselbe Zahl geteilt – das ist der Kern der Äquivalenzumformung."]] } };
    });
    list.push(() => {
      const a = randInt(rng, 3, 15), b = randInt(rng, 2, 12), c = randInt(rng, 2, 12);
      if (a >= b + c || b >= a + c || c >= a + b) return null;
      const u = a + b + c;
      return { ctx: "dreieck-u", way: [["u = a + b + c", "| − a", "a und b sollen links weg. Ich ziehe zuerst a auf beiden Seiten ab."], ["u − a = b + c", "| − b", "Jetzt ziehe ich b auf beiden Seiten ab."], ["u − a − b = c", "", "Jetzt steht c allein."]], formula: "u = a + b + c", target: "c", term: { ans: "u-a-b", vars: ["u", "a", "b", "c"], mistakes: [{ term: "u-a+b", message: "Beide Seiten a und b werden subtrahiert: u − a − b." }, { term: "u+a+b", message: "Umkehren: Statt + wird − gerechnet." }] }, solved: "c = u − a − b", given: `Ein Dreieck hat den Umfang u = ${u} cm. Zwei Seiten sind a = ${a} cm und b = ${b} cm lang.`, ask: "Wie lang ist die dritte Seite c?", value: c, unit: "cm", calc: `c = ${u} − ${a} − ${b} = ${c}`, hint: `In u = a + b + c: Welche Rechnung bringt a und b auf die andere Seite?`, why: { q: "Warum darf man auf beiden Seiten $a$ und $b$ subtrahieren?", ok: "Weil Subtrahieren die Umkehrung des Addierens ist: Zieht man auf beiden Seiten dieselbe Zahl ab, bleibt die Gleichung gültig.", wrong: [["Weil $a$ und $b$ kleiner als $u$ sind.", "Nicht die Größe, sondern die Rechenregel erlaubt die Subtraktion auf beiden Seiten."], ["Weil man beim Umstellen nur eine Seite verändern darf.", "Eine Äquivalenzumformung muss auf beiden Seiten geschehen, sonst stimmt die Gleichung nicht mehr."]] } };
    });
  } else if (level === 2) {
    list.push(() => {
      const a = randInt(rng, 4, 20), b = randInt(rng, 2, 15);
      if (a === b) return null;
      const u = 2 * a + 2 * b;
      return { ctx: "rechteck-u", way: [["u = 2a + 2b", "| − 2b", "Ich will a allein haben. Zuerst muss 2b weg: auf beiden Seiten 2b abziehen."], ["u − 2b = 2a", "| : 2", "a ist mit 2 malgenommen. Rückwärts teile ich beide Seiten durch 2 (die ganze linke Seite!)."], ["(u − 2b) : 2 = a", "", "Jetzt steht a allein."]], formula: "u = 2a + 2b", target: "a", term: { ans: "(u-2b):2", vars: ["u", "a", "b"], mistakes: [{ term: "u-2b:2", message: "Die ganze Differenz u − 2b wird durch 2 geteilt – setze Klammern." }, { term: "(u+2b):2", message: "Umkehren: Statt + 2b wird − 2b gerechnet." }, { term: "u:2-2b", message: "Wenn du zuerst durch 2 teilst, wird auch 2b halbiert." }] }, solved: "a = (u − 2b) : 2", given: `Ein Rechteck hat den Umfang u = ${u} cm, eine Seite ist b = ${b} cm lang.`, ask: "Wie lang ist die andere Seite a?", value: a, unit: "cm", calc: `a = (${u} − 2 · ${b}) : 2 = ${u - 2 * b} : 2 = ${a}`, hint: `In u = 2a + 2b: Welche Rechnung löst zuerst 2b, welche dann 2a?` };
    });
    list.push(() => {
      const a = randInt(rng, 2, 8), b = randInt(rng, 2, 8), c = randInt(rng, 2, 9);
      const V = a * b * c;
      return { ctx: "quader", way: [["V = a · b · c", "| : (a · b)", "c ist mit a · b malgenommen. Rückwärts teile ich beide Seiten durch das ganze Produkt a · b."], ["V : (a · b) = c", "", "Jetzt steht c allein."]], formula: "V = a · b · c", target: "c", term: { ans: "V:(a*b)", vars: ["V", "a", "b", "c"], mistakes: [{ term: "V:a*b", message: "Geteilt wird durch das ganze Produkt a · b – setze a · b in Klammern.", remark: true }, { term: "V*a*b", message: "Umkehren: Statt mal a · b wird durch a · b geteilt." }, { term: "a*b:V", message: "Das Volumen V wird geteilt, nicht a · b." }] }, solved: "c = V : (a · b)", given: `Ein Quader hat das Volumen V = ${V} cm³, die Grundfläche ist a = ${a} cm lang und b = ${b} cm breit.`, ask: "Wie hoch ist der Quader?", value: c, unit: "cm", calc: `c = ${V} : (${a} · ${b}) = ${V} : ${a * b} = ${c}`, hint: `In V = a · b · c: Durch welches Produkt teilst du beide Seiten, damit c allein steht?` };
    });
    list.push(() => {
      const t = pick(rng, [2, 3, 4, 5]), vv = pick(rng, [12, 15, 16, 18, 20, 24]);
      const s2 = vv * t;
      return { ctx: "weg-v", way: [["s = v · t", "| : t", "v ist mit t malgenommen. Rückwärts teile ich beide Seiten durch t."], ["s : t = v", "", "Jetzt steht v allein."]], formula: "s = v · t", target: "v", term: { ans: "s:t", vars: ["s", "v", "t"], mistakes: [{ term: "t:s", message: "Der Weg s wird durch die Zeit t geteilt." }, { term: "s*t", message: "Umkehren: Statt mal t wird durch t geteilt." }] }, solved: "v = s : t", given: `Ein Radfahrer legt in t = ${t} h eine Strecke von s = ${s2} km zurück.`, ask: "Wie schnell fährt er im Durchschnitt (in km/h)?", value: vv, unit: "km/h", calc: `v = ${s2} : ${t} = ${vv}`, hint: `In s = v · t: Womit ist v malgenommen? Welche Rechnung macht das rückgängig?` };
    });
    list.push(() => {
      const b = randInt(rng, 3, 12), a = randInt(rng, Math.ceil(b / 2) + 1, 15);
      const u = 2 * a + b;
      return { ctx: "gleichschenklig", way: [["u = 2a + b", "| − b", "Ich will a allein haben. Zuerst muss b weg: auf beiden Seiten b abziehen."], ["u − b = 2a", "| : 2", "a ist mit 2 malgenommen. Rückwärts teile ich beide Seiten durch 2."], ["(u − b) : 2 = a", "", "Jetzt steht a allein."]], formula: "u = 2a + b", target: "a", term: { ans: "(u-b):2", vars: ["u", "a", "b"], mistakes: [{ term: "u-b:2", message: "Die ganze Differenz u − b wird durch 2 geteilt – setze Klammern." }, { term: "(u+b):2", message: "Umkehren: Statt + b wird − b gerechnet." }, { term: "u-b", message: "u − b ist 2a – teile noch durch 2." }] }, solved: "a = (u − b) : 2", given: `Ein gleichschenkliges Dreieck hat die Basis b = ${b} cm und den Umfang u = ${u} cm. Die Schenkel sind je a lang.`, ask: "Wie lang ist ein Schenkel?", value: a, unit: "cm", calc: `a = (${u} − ${b}) : 2 = ${a}`, hint: `In u = 2a + b: Was bringst du zuerst weg, was teilst du danach?` };
    });
  } else {
    list.push(() => {
      const a = randInt(rng, 5, 20), b = randInt(rng, 2, 15);
      if (a === b) return null;
      const u = 2 * (a + b);
      return { ctx: "rechteck-u2", way: [["u = 2 · (a + b)", "| : 2", "Die ganze Klammer (a + b) ist mit 2 malgenommen. Rückwärts teile ich beide Seiten durch 2."], ["u : 2 = a + b", "| − a", "Jetzt ziehe ich a auf beiden Seiten ab, damit b allein bleibt."], ["u : 2 − a = b", "", "Jetzt steht b allein."]], formula: "u = 2 · (a + b)", target: "b", term: { ans: "u:2-a", vars: ["u", "a", "b"], mistakes: [{ term: "u-a:2", message: "Teile zuerst u durch 2, dann subtrahiere a." }, { term: "(u-a):2", message: "Die Klammer (a + b) wird mit 2 multipliziert – teile deshalb zuerst u durch 2." }, { term: "u:2+a", message: "Umkehren: Statt + a wird − a gerechnet." }] }, solved: "b = u : 2 − a", given: `Ein Rechteck hat den Umfang u = ${u} cm, die Seite a ist ${a} cm lang.`, ask: "Wie lang ist die Seite b?", value: b, unit: "cm", calc: `b = ${u} : 2 − ${a} = ${u / 2} − ${a} = ${b}`, hint: `In u = 2 · (a + b): Was macht die 2 mit der Klammer? Womit fängst du beim Umstellen an?`, why: { q: "Warum wird zuerst durch $2$ geteilt?", ok: "Weil $2 \\cdot (a + b)$ als Ganzes mit $2$ multipliziert ist: Beide Seiten durch $2$ zu teilen löst zuerst diese Klammer.", wrong: [["Weil $u$ gerade ist.", "Nicht die Zahlenart, sondern die Rechenregel erlaubt das Teilen: Die Multiplikation mit 2 wird durch Teilen durch 2 rückgängig gemacht."], ["Weil man zuerst $a$ abziehen muss.", "Zuerst steht die Klammer mit dem Faktor 2 – teile also zuerst beide Seiten durch 2, dann subtrahiere $a$."]] } };
    });
    list.push(() => {
      const g = randInt(rng, 4, 16), h = randInt(rng, 3, 14);
      if ((g * h) % 2 !== 0) return null;
      const A = (g * h) / 2;
      return { ctx: "dreieck", way: [["A = g · h : 2", "| · 2", "Die rechte Seite ist durch 2 geteilt. Rückwärts multipliziere ich beide Seiten mit 2."], ["2 · A = g · h", "| : g", "h ist mit g malgenommen. Rückwärts teile ich beide Seiten durch g."], ["2 · A : g = h", "", "Jetzt steht h allein."]], formula: "A = g · h : 2", target: "h", term: { ans: "2*A:g", vars: ["A", "g", "h"], mistakes: [{ term: "A:(2*g)", message: "„: 2“ wird rückgängig gemacht durch „· 2“ – nicht noch einmal durch 2 teilen." }, { term: "2*g:A", message: "A wird durch g geteilt, nicht umgekehrt." }, { term: "A*2*g", message: "Umkehren: Statt mal g wird durch g geteilt." }] }, solved: "h = 2 · A : g", given: `Ein Dreieck hat den Flächeninhalt A = ${A} cm² und die Grundseite g = ${g} cm.`, ask: "Wie groß ist die Höhe h?", value: h, unit: "cm", calc: `h = 2 · ${A} : ${g} = ${2 * A} : ${g} = ${h}`, hint: `In A = g · h : 2: Was macht „: 2“ mit g · h? Was machst du zuerst rückgängig?`, why: { q: "Warum gilt $h = \\frac{2A}{g}$?", ok: "Weil $A = \\frac{g \\cdot h}{2}$ ist: Multipliziere beide Seiten mit $2$, dann teile beide Seiten durch $g$.", wrong: [["Weil man die $2$ im Nenner einfach streichen darf.", "Die $2$ gehört als Faktor zur ganzen rechten Seite – sie muss auf beiden Seiten berücksichtigt werden: erst mit 2 multiplizieren."], ["Weil $h$ immer doppelt so groß wie $A$ ist.", "Das hängt von der Grundseite $g$ ab. Forme $A = \\frac{g \\cdot h}{2}$ Schritt für Schritt auf beiden Seiten um."]] } };
    });
    list.push(() => {
      const [what, g, p, unit, nWord, per] = pick(rng, [
        ["Eine Taxifahrt", pick(rng, [4, 5, 3.5]), pick(rng, [2, 2.5, 1.5]), "km", "gefahrene Kilometer", "Kilometer"],
        ["Ein Handytarif", pick(rng, [5, 8, 10]), pick(rng, [0.2, 0.1, 0.3]), "Minuten", "Gesprächsminuten", "Minute"],
        ["Ein Fahrradverleih", pick(rng, [5, 6, 3]), pick(rng, [2.5, 3, 1.5]), "Stunden", "Leihstunden", "Stunde"],
        ["Ein Kopierladen", pick(rng, [2, 3]), pick(rng, [0.1, 0.05]), "Kopien", "Kopien", "Kopie"],
      ] as [string, number, number, string, string, string][]);
      const n = unit === "Kopien" ? pick(rng, [20, 40, 60, 80, 100]) : unit === "Minuten" ? pick(rng, [20, 30, 40, 50, 60]) : randInt(rng, 3, 12);
      const K = Math.round((g + p * n) * 100) / 100;
      return { ctx: "tarif-" + unit, way: [[`K = ${dec(g)} + ${dec(p)} · n`, `| − ${dec(g)}`, "Zuerst muss die Grundgebühr weg: Ich ziehe sie auf beiden Seiten ab."], [`K − ${dec(g)} = ${dec(p)} · n`, `| : ${dec(p)}`, `n ist mit ${dec(p)} malgenommen. Rückwärts teile ich beide Seiten durch ${dec(p)} (die ganze linke Seite!).`], [`(K − ${dec(g)}) : ${dec(p)} = n`, "", "Jetzt steht n allein."]], formula: `K = ${dec(g)} + ${dec(p)} · n`, target: "n", term: { ans: `(K-${g}):${p}`, vars: ["K", "n"], mistakes: [{ term: `K-${g}:${p}`, message: "Die ganze Differenz K − Grundgebühr wird geteilt – setze Klammern." }, { term: `K:${p}-${g}`, message: "Erst die Grundgebühr abziehen, dann teilen – setze Klammern." }, { term: `(K+${g}):${p}`, message: "Umkehren: Die Grundgebühr wird abgezogen." }, { term: `(K-${g})*${p}`, message: "Umkehren: Statt mal den Preis wird durch den Preis geteilt." }] }, solved: `n = (K − ${dec(g)}) : ${dec(p)}`, given: `${what} kostet ${euro(g)} Grundgebühr und ${euro(p)} je ${per}, also K = ${dec(g)} + ${dec(p)} · n (K in €, n = ${nWord}). Die Rechnung beträgt ${euro(K)}.`, ask: `Wie viele ${unit} waren es?`, value: n, unit, calc: `n = (${dec(K)} − ${dec(g)}) : ${dec(p)} = ${dec(K - g)} : ${dec(p)} = ${n}`, hint: `In K = ${dec(g)} + ${dec(p)} · n: Welche Rechnung steht bei n zuletzt? Was machst du zuerst rückgängig?`, why: { q: "Warum wird zuerst die Grundgebühr abgezogen?", ok: "Weil $K = \\text{Grundgebühr} + \\text{Preis} \\cdot n$ ist: Ziehe auf beiden Seiten die Grundgebühr ab, dann teile beide Seiten durch den Preis je Einheit.", wrong: [["Weil die Grundgebühr nur einmal gezahlt wird.", "Das erklärt, warum sie nicht zu $n$ gehört – aber nicht, warum sie zuerst abgezogen wird. Ziel ist, $n$ allein zu stellen."], ["Weil man zuerst durch $n$ teilen muss.", "Vor $n$ steht ein Produkt mit dem Preis: Erst die Grundgebühr abziehen, dann durch den Preis teilen."]] } };
    });
  }
  return retry(() => pick(rng, list)());
}

function formelUmstellen(level: Level, rng: Rng): Draft {
  const F = formel(level, rng);
  const first: Content = text(`${F.target} = `, tg(F.term.ans, { vars: F.term.vars, width: 10, mistakes: F.term.mistakes }));
  const parts = F.calc.split(" = ");
  const wayLines: WorkedLine[] = [
    W("Gesuchte Größe freistellen", `${F.target} soll allein auf einer Seite stehen. Ich mache dazu Schritt für Schritt rückgängig, was mit ${F.target} gerechnet wurde, immer auf beiden Seiten.`, [F.formula]),
    ...F.way.map(([eq, cmd, why]): WorkedLine => (cmd ? W(`Umformen ${cmd}`, why, [`${eq}   ${cmd}`]) : W("Ergebnis", why, [eq]))),
    W("Seiten tauschen", `Üblich ist, die gesuchte Größe links zu schreiben.`, [F.solved]),
  ];
  const steps: Step[] = [
    withWorked(step(`Stelle die Formel ${F.formula} nach ${F.target} um.`, [first], F.hint, F.solved), wayLines),
    withWorked({ ...step(`${F.given} ${F.ask}`, [text(`${F.target} = `, num(F.value, { width: 4, decimal: true }), ` ${F.unit}`)], `Setze die Werte aus Schritt 2 ein und berechne ${F.target}.`, F.calc), ...(parts.length > 2 ? { hintRetry: `Setze ein: ${parts[1]}.` } : {}) }, [
      W("Werte einsetzen", `Ich setze die Zahlen aus der Aufgabe in die umgestellte Formel ${F.solved} ein.`, [`${parts[0]} = ${parts[1]}`]),
      ...(parts.length > 2 ? [W("Ausrechnen", (/\(/.test(F.calc) ? "Ich rechne Schritt für Schritt: erst die Klammer, dann Punkt vor Strich." : "Ich rechne die Aufgabe aus."), [parts.slice(1).join(" = ")])] : []),
      W("Ergebnis mit Einheit", `Das Ergebnis ist ${dec(F.value)} ${F.unit}.`, [`${F.target} = ${dec(F.value)} ${F.unit}`]),
    ]),
  ];
  if (F.why) steps.splice(1, 0, withWorked(step(F.why.q, [choiceH(rng, F.why.ok, F.why.wrong)], `In Schritt 1: Welche Rechnung stellt ${F.target} allein? Ist sie auf beiden Seiten erlaubt?`, F.why.ok), [
    W("Gleichung als Waage", "Eine Gleichung bleibt wahr, wenn man auf beiden Seiten dasselbe tut: dieselbe Zahl addieren oder abziehen, mit derselben Zahl (außer 0) malnehmen oder durch sie teilen."),
    W("Hier angewendet", F.why.ok, F.way.filter(([, cmd]) => cmd).slice(0, 1).map(([eq, cmd]) => `${eq}   ${cmd}`)),
  ]));
  return { context: "formel: " + F.ctx, steps };
}

// ===========================================================================
// 1.5 Sonderfälle

/** Lösungsweg „Lösungsmenge einer Gleichung bestimmen“: eine Lösung, keine oder alle Zahlen */
function loesungsmengeLines(e: Eq, v: string): WorkedLine[] {
  const k = sub(coef(e.l, v), coef(e.r, v));
  if (k.n !== 0) {
    const lines = solveLines(e, v).slice(0, -1);
    const cmds = solveCmds(e, v);
    const end = cmds.reduce((q, c) => eqApply(q, c), e);
    const x = cst(coef(end.l, v).n ? end.r : end.l);
    return [...lines, W("Lösungsmenge", `Es bleibt genau eine Zahl übrig: L = {${qs(x)}}.`, [`L = {${qs(x)}}`])];
  }
  const a = coef(e.r, v);
  const lines: WorkedLine[] = [];
  let cur = e;
  if (a.n !== 0) {
    const c = cmdT(a.n > 0 ? "−" : "+", [mo(Q(Math.abs(a.n), a.d), v)]);
    lines.push(workedCmdLine(e, c, v, `${v}-Glieder auf eine Seite`));
    cur = eqApply(e, c);
  }
  const l0 = cst(cur.l), r0 = cst(cur.r);
  const same = l0.n === r0.n && l0.d === r0.d;
  lines.push(W("Beide Seiten vergleichen", `Das ${v} ist auf beiden Seiten verschwunden. Übrig bleibt eine Aussage nur mit Zahlen: ${qs(l0)} = ${qs(r0)}.`, [`${qs(l0)} = ${qs(r0)}`]));
  lines.push(W("Lösungsmenge", same ? `Die Aussage ist wahr, egal welche Zahl für ${v} eingesetzt wird. Also ist jede Zahl eine Lösung: L = ℚ.` : `Die Aussage ist falsch, egal welche Zahl für ${v} eingesetzt wird. Also gibt es keine Lösung: L = { }.`, [same ? "L = ℚ" : "L = { }"]));
  return lines;
}

// wdh-gleichung-loesungsmenge (Lösungsmengen-Feld) -------------------------------------------------------

function gleichungLoesungsmenge(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const falls: Fall[] = retry(() => {
    if (level === 2) { const f = [0, 1, 2].map(() => randInt(rng, 0, 2) as Fall); return new Set(f).size >= 2 ? f : null; }
    const f = [0, 1].map(() => randInt(rng, 0, 2) as Fall);
    if (level === 1 && !f.some((x) => x !== 1)) return null;
    if (level === 3) f.push(randInt(rng, 0, 2) as Fall);
    if (level === 3 && (!f.some((x) => x !== 1) || new Set(f).size < 2)) return null;
    return f;
  });
  const rows = retry(() => {
    const r = falls.map((f) => {
      const { L, R, x } = fallPolys(rng, f, v);
      const lv: Level = level === 1 ? 1 : level === 2 ? 2 : 3;
      const ls = disguise(rng, L, v, lv), rs = disguise(rng, R, v, level === 3 && coin(rng) ? 2 : lv);
      return { f, x, L, R, s: `${ls} = ${rs}`, same: ls === rs };
    });
    if (level > 1 && r.some((q) => q.same)) return null;
    return new Set(r.map((q) => q.s)).size === r.length ? r : null;
  });
  return {
    steps: rows.map((r): Step => {
      const answer = r.f === 0 ? [] : r.f === 2 ? "all" as const : [val(r.x!)];
      const expl = r.f === 1
        ? `${ps(collect(r.L))} = ${ps(collect(r.R))} → ${reducedExpl(r.L, r.R, v, r.x!)}. L = {${qs(r.x!)}}`
        : `${ps(collect(r.L))} = ${ps(collect(r.R))} → ${qs(cst(r.L))} = ${qs(cst(r.R))} ist ${r.f === 2 ? "eine wahre Aussage für jede Zahl: L = ℚ" : "eine falsche Aussage: L = { }"}`;
      const e0: Eq = { l: collect(r.L), r: collect(r.R) };
      const [ls0, rs0] = r.s.split(" = ");
      const simple = [ps(e0.l).replace(/ /g, "") === ls0.replace(/ /g, ""), ps(e0.r).replace(/ /g, "") === rs0.replace(/ /g, "")];
      const wk: WorkedLine[] = [
        ...(simple[0] && simple[1] ? [] : [W("Beide Seiten vereinfachen", "Ich löse Klammern auf und fasse jede Seite zusammen, bevor ich umforme.", [...(simple[0] ? [] : [`${ls0} = ${ps(e0.l)}`]), ...(simple[1] ? [] : [`${rs0} = ${ps(e0.r)}`])])]),
        ...loesungsmengeLines(e0, v),
      ];
      return withWorked(step(
        `Gib die Lösungsmenge von ${r.s} an.`,
        [{ t: "solset", answer, fields: 1, signed: true, allLabel: "L = ℚ" }],
        level === 3 ? `In ${r.s.split(" = ")[0]} = …: Löse die Klammern auf. Was bleibt von den ${v}-Gliedern übrig?` : `In ${r.s}: Welche Rechnung bringt die ${v}-Glieder auf eine Seite? Was bleibt?`,
        expl,
      ), wk);
    }),
  };
}

/** Klasse-7-Stufen „Sonderfall bilden“: Stufe 1 = unendlich viele Lösungen, Stufe 2 = keine Lösung */
const sonderfallBildenW = (d: Draft): WorkedLine[][] => {
  const st = d.steps[0];
  const texts = st.content.filter((c): c is Extract<Content, { t: "text" }> => c.t === "text");
  const segs = st.explanation.split("; ");
  const v = /[a-z]/.exec(String(texts[0]?.parts[0]).replace(/^[^=]*=?/, "") + String(texts[0]?.parts[0]))?.[0] ?? "x";
  const many = /unendlich viele/.test(st.instruction);
  return [texts.flatMap((t, i) => {
    const left = String(t.parts[0]).replace(/\s*=\s*$/, "");
    const m1 = /^(.+?) = (.+?):/.exec(segs[i] ?? "");
    if (!m1) return [];
    const [, X, Y] = m1;
    const px = polyOfString(X.replace(/\./g, ",")), py = polyOfString(Y);
    const a = val(coef(py, v)), b = val(cst(px)), c = val(cst(py));
    const lab = `Zeile ${i + 1}: `;
    const lines: WorkedLine[] = [];
    if (left.replace(/ /g, "") !== X.replace(/ /g, "")) lines.push(W(`${lab}Linke Seite vereinfachen`, "Ich löse Klammern auf und fasse gleichartige Glieder zusammen, damit ich die Seite besser vergleichen kann.", [`${left} = ${X}`]));
    if (many) {
      lines.push(W(`${lab}Rechte Seite gleich machen`, "Unendlich viele Lösungen gibt es, wenn beide Seiten nach dem Zusammenfassen genau gleich sind. Darum schreibe ich rechts denselben Term wie links.", [`${left} = ${Y}`]));
      lines.push(W(`${lab}Kontrolle mit Zahlen`, "Setze ich verschiedene Zahlen ein, haben beide Seiten immer denselben Wert: Jede Zahl ist Lösung.", [2, -3].map((x) => `${v} = ${dec(x)}: ${valStr(left, { [v]: x })}  |  ${valStr(Y, { [v]: x })}`)));
    } else {
      lines.push(W(`${lab}Gleiches ${v}-Glied rechts`, `Keine Lösung gibt es, wenn beim Umformen das ${v} auf beiden Seiten verschwindet und eine falsche Aussage bleibt. Dafür brauche ich rechts dasselbe ${v}-Glied wie links: ${ps([mo(a, v)])}.`, [`links: ${ps([mo(a, v)])}`, `rechts: ${ps([mo(a, v)])} ${c < 0 ? "−" : "+"} ${dec(Math.abs(c))}`]));
      lines.push(W(`${lab}Prüfen`, `Ich ziehe auf beiden Seiten ${ps([mo(a, v)])} ab. Es bleiben nur die Zahlen übrig, und die sind verschieden: eine falsche Aussage. L = { }.`, [`${X} = ${Y}   | ${a > 0 ? "−" : "+"} ${ps([mo(Math.abs(a), v)])}`, `${dec(b)} = ${dec(c)}  (falsche Aussage)`]));
    }
    return lines;
  })];
};

// wdh-gleichung-sonderfall-bilden (Stufe 3: vorgegebene Lösung erzwingen) --------------------------------

function sonderfallBilden3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a"]);
  const s = pick(rng, [-2, -3, -1, -4, 2, 3, -5]);
  const it1 = retry(() => {
    const a = nz(rng, -5, 8), b = nz(rng, -12, 12), c = nz(rng, -5, 8);
    if (a === c) return null;
    const d = (a - c) * s + b;
    if (d === 0 || Math.abs(d) > 40) return null;
    return { parts: [`${ps([mo(a, v), mo(b)])} = ${ps([mo(c, v)])} + `, num(d, { width: 3 })] as Inline[], expl: `${dec(a)} · ${pn(s)}${sn(b)} = ${dec(a * s + b)} und ${dec(c)} · ${pn(s)} + ${pn(d)} = ${dec(c * s + d)}`, lines: [
      W("Linke Seite mit der Lösung berechnen", `Die Lösung ${v} = ${dec(s)} soll die Gleichung wahr machen: Beide Seiten müssen für ${v} = ${dec(s)} denselben Wert haben. Zuerst die linke Seite.`, [chainStr(substVars(ps([mo(a, v), mo(b)]), { [v]: s }))]),
      W("Rechte Seite einrichten", `Rechts steht ${ps([mo(c, v)])} + (gesuchte Zahl). Mit ${v} = ${dec(s)} ergibt ${dec(c)} · ${pn(s)} schon ${dec(c * s)}. Damit rechts ${dec(a * s + b)} herauskommt, fehlt noch ${dec(a * s + b)} − ${pn(c * s)}.`, [`${dec(c)} · ${pn(s)} + □ = ${dec(a * s + b)}`, `□ = ${dec(a * s + b)} − ${pn(c * s)} = ${dec(d)}`]),
      W("Probe", "Beide Seiten ergeben für die Lösung denselben Wert.", [`${dec(a)} · ${pn(s)}${sn(b)} = ${dec(a * s + b)}`, `${dec(c)} · ${pn(s)}${sn(d)} = ${dec(c * s + d)}`]),
    ] };
  });
  const it2 = retry(() => {
    const a = nz(rng, -5, 8), b = nz(rng, -12, 12), d = nz(rng, -12, 12);
    const cq = (a * s + b - d) / s;
    if (!Number.isInteger(cq) || cq === a || cq === 0 || Math.abs(cq) > 12) return null;
    return { parts: [`${ps([mo(a, v), mo(b)])} = `, num(cq, { width: 3 }), `${v}${sn(d)}`] as Inline[], expl: `${dec(a)} · ${pn(s)}${sn(b)} = ${dec(a * s + b)}, also ${pn(cq)} · ${pn(s)}${sn(d)} = ${dec(cq * s + d)}`, lines: [
      W("Linke Seite mit der Lösung berechnen", `Beide Seiten müssen für ${v} = ${dec(s)} denselben Wert haben. Zuerst die linke Seite.`, [chainStr(substVars(ps([mo(a, v), mo(b)]), { [v]: s }))]),
      W("Gesuchte Zahl vor x bestimmen", `Rechts steht (gesuchte Zahl) · ${v}${sn(d)}. Mit ${v} = ${dec(s)} muss das ${dec(a * s + b)} ergeben. Erst ${pn(d)} wieder wegnehmen, dann durch ${pn(s)} teilen.`, [`□ · ${pn(s)}${sn(d)} = ${dec(a * s + b)}`, `□ · ${pn(s)} = ${dec(a * s + b)} − ${pn(d)} = ${dec(a * s + b - d)}`, `□ = ${dec(a * s + b - d)} : ${pn(s)} = ${dec(cq)}`]),
      W("Probe", "Beide Seiten ergeben für die Lösung denselben Wert.", [`${dec(a)} · ${pn(s)}${sn(b)} = ${dec(a * s + b)}`, `${pn(cq)} · ${pn(s)}${sn(d)} = ${dec(cq * s + d)}`]),
    ] };
  });
  return {
    steps: [withWorked(step(
      `Ergänze die fehlenden Zahlen so, dass beide Gleichungen die Lösungsmenge L = {${dec(s)}} haben.`,
      [text(...it1.parts), text(...it2.parts)],
      `Setze ${v} = ${dec(s)} ein. Welche Zahl macht die Gleichung dann zu einer wahren Aussage?`,
      `${it1.expl}; ${it2.expl}`,
    ), [...it1.lines.map((l) => ({ ...l, title: `Gleichung 1: ${l.title}` })), ...it2.lines.map((l) => ({ ...l, title: `Gleichung 2: ${l.title}` }))])],
  };
}

// ===========================================================================
// 1.6 Mit Gleichungen modellieren

/** Summanden einer Term-Schreibweise auf oberster Ebene (Klammern bleiben ganz) */
function topTerms(t: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of t) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "+" && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.filter(Boolean);
}

/** Probe einer aufgestellten Gleichung mit der Lösung: beide Seiten ausrechnen */
function gleichungProbeLines(eq: string, x: number): WorkedLine {
  const [l, r] = eq.replace(/\s/g, "").split("=");
  const side = (t: string) => valStr(formatTerm(t).replace(/(\d)\/(\d)/g, "$1 : $2").replace(/(\w)\/(\d)/g, "$1 : $2"), { x });
  return W("Probe mit der Lösung", `Setze ich die Lösung x = ${dec(x)} ein, müssen beide Seiten gleich sein.`, [`links: ${side(l)}`, `rechts: ${side(r)}`]);
}

/** Lösungsweg „Variable wählen“: gesuchte Größe erkennen */
function variableLines(correct: string, others: string[], ask: string): WorkedLine[] {
  return [
    W("Gesuchte Größe finden", `${ask} Genau dafür steht x.`, [correct]),
    W("Andere Größen prüfen", "Die übrigen Größen sind im Text entweder schon bekannt oder gar nicht gesucht. Sie passen deshalb nicht zur Variablen x.", others.map((o) => `„${o.replace(/^x: /, "")}“ passt nicht`)),
  ];
}

/** Klasse-7-Stufen „Gleichung aufstellen“ (Summe von Teilen, Bruchteile mit Rest) */
const modellAufstellenW = (d: Draft): WorkedLine[][] => {
  const [s1, s2] = d.steps;
  const ch = s1.content.find((c) => c.t === "choice") as Extract<Content, { t: "choice" }>;
  const correct = ch.options[ch.answer[0]];
  const others = ch.options.filter((_, i) => i !== ch.answer[0]);
  const gap = gapsIn(s2.content)[0] as { answer: string } | undefined;
  const rhs = String((s2.content[0] as Extract<Content, { t: "text" }>).parts.filter((p) => typeof p === "string").pop() ?? "").replace(/^\s*=\s*/, "");
  if (!gap) return [];
  const xv = Number(/also x = ([\d.]+)/.exec(s2.explanation)?.[1]);
  const frac = /\/\d/.test(gap.answer);
  const terms = topTerms(gap.answer.replace(/\s/g, ""));
  const shown = (t: string) => formatTerm(t);
  const fracShown = (t: string) => shown(t);
  const lines: WorkedLine[] = frac
    ? [
      W("Teile als Bruchteile von x", "Die ganze Größe nenne ich x. Jeder genannte Bruchteil ist dann Bruch mal x.", terms.filter((t) => /x/.test(t)).map((t, i) => `${i + 1}. Teil: ${fracShown(t)}`)),
      W("Rest dazu", "Was übrig bleibt, ist eine feste Zahl. Sie wird einfach dazu geschrieben.", [terms.filter((t) => !/x/.test(t)).join("") || "0"]),
      W("Alles zusammen ist das Ganze", "Alle Teile und der Rest ergeben zusammen die ganze Größe x. Das ist die rechte Seite.", [`${terms.map(shown).join(" + ")} = ${rhs}`]),
    ]
    : [
      W("Jeden Teil mit x ausdrücken", "Ich lese den Text der Reihe nach und schreibe jede genannte Größe mit x: Was zum ersten Teil gehört, was zu den anderen.", terms.map((t, i) => `${i + 1}. Teil: ${shown(t.replace(/^\((.*)\)$/, "$1"))}`)),
      W("Teile addieren", "Die Teile werden addiert, denn zusammen ergeben sie die genannte Gesamtgröße. Teile mit mehreren Gliedern stehen in Klammern.", [terms.map(shown).join(" + ")]),
      W("Gleichung aufschreiben", "Die Gesamtgröße aus dem Text steht rechts vom Gleichheitszeichen.", [`${terms.map(shown).join(" + ")} = ${rhs}`]),
    ];
  if (Number.isFinite(xv)) lines.push(gleichungProbeLines(`${gap.answer}=${rhs}`, xv));
  return [variableLines(correct, others, "Im Text wird nach einer Größe gefragt oder sie ist unbekannt."), lines];
};

// wdh-modell-aufstellen (Stufe 3: Alter mit Zeitverschiebung, Bewegungen) ---------------------------------

function modellAufstellen3(_level: Level, rng: Rng): Draft {
  const kind = randInt(rng, 0, 3);
  let ctx: string, intro: string, vars: [string, string, string], ans: string, mis: { equation: string; message: string }[], hint: string, expl: string, lines: WorkedLine[], xs: number;
  let firstStep: string;
  let scene: Content[] = [];
  if (kind === 0) {
    const r = retry(() => {
      const k = randInt(rng, 3, 5), j = randInt(rng, 2, k - 1), t = randInt(rng, 2, 12);
      const x = (t * (j - 1)) / (k - j);
      if (!Number.isInteger(x) || x < 4 || x > 15 || k * x > 55 || k * x < 25) return null;
      return { k, j, t, x };
    });
    const child = pick(rng, [...NAMES_F, ...NAMES_M]);
    const parent = pick(rng, ["Mutter", "Vater"]);
    const poss = NAMES_F.includes(child) ? "ihr" : "sein";
    ctx = "alter: zukunft";
    intro = `${cap(poss)} ${parent} ist heute ${r.k}-mal so alt wie ${child}. In ${r.t} Jahren ist ${parent === "Mutter" ? "sie" : "er"} nur noch ${r.j}-mal so alt wie ${child}.`;
    vars = [`x: Alter von ${child} heute in Jahren`, `x: Alter von ${child} in ${r.t} Jahren`, `x: Alter ${parent === "Mutter" ? "der Mutter" : "des Vaters"} heute in Jahren`];
    ans = `${r.k}x+${r.t}=${r.j}(x+${r.t})`;
    mis = [{ equation: `${r.k}x+${r.t}=${r.j}x`, message: `In ${r.t} Jahren ist auch ${child} ${r.t} Jahre älter: x + ${r.t}.` }, { equation: `${r.k}x=${r.j}(x+${r.t})`, message: `In ${r.t} Jahren ist auch ${parent === "Mutter" ? "die Mutter" : "der Vater"} ${r.t} Jahre älter.` }];
    hint = `Wie alt sind beide heute, wie alt in ${r.t} Jahren? Schreibe beide Alter mit x.`;
    firstStep = `Heute ist ${child} x und ${parent} ${r.k}x alt. In ${r.t} Jahren kommt bei beiden ${r.t} dazu.`;
    expl = `Heute: ${child} x, ${parent} ${r.k}x. In ${r.t} Jahren: ${r.k}x + ${r.t} = ${r.j} · (x + ${r.t}). Lösung x = ${r.x}.`;
    xs = r.x;
    lines = [
      W("Alter heute", `Ich nenne das Alter von ${child} heute x. ${cap(parent === "Mutter" ? "die Mutter" : "der Vater")} ist heute ${r.k}-mal so alt.`, [`${child}: x`, `${parent}: ${r.k}x`]),
      W(`Alter in ${r.t} Jahren`, `In ${r.t} Jahren sind beide ${r.t} Jahre älter: zu jedem Alter kommt ${r.t} dazu.`, [`${child}: x + ${r.t}`, `${parent}: ${r.k}x + ${r.t}`]),
      W("Bedingung aus dem Text", `In ${r.t} Jahren ist ${parent === "Mutter" ? "die Mutter" : "der Vater"} ${r.j}-mal so alt wie ${child}: Das Alter ${parent === "Mutter" ? "der Mutter" : "des Vaters"} ist das ${r.j}-Fache von ${gen(child)} Alter. Klammer, weil das ganze Alter vervielfacht wird.`, [`${r.k}x + ${r.t} = ${r.j} · (x + ${r.t})`]),
    ];
  } else if (kind === 1) {
    const r = retry(() => {
      const d = randInt(rng, 2, 6), t = randInt(rng, 2, 6), x = randInt(rng, 5, 14);
      const S = x + (x + d) + 2 * t;
      return S < 60 && d !== t ? { d, t, x, S } : null;
    });
    const [a, b] = [pick(rng, NAMES_F), pick(rng, NAMES_M)];
    const older = coin(rng) ? a : b, younger = older === a ? b : a;
    ctx = "alter: geschwister";
    intro = `${older} ist ${r.d} Jahre älter als ${younger}. In ${r.t} Jahren sind die beiden zusammen ${r.S} Jahre alt.`;
    vars = [`x: Alter von ${younger} heute in Jahren`, `x: Alter von ${younger} in ${r.t} Jahren`, "x: Altersunterschied in Jahren"];
    ans = `x+${r.t}+x+${r.d}+${r.t}=${r.S}`;
    mis = [{ equation: `x+x+${r.d}=${r.S}`, message: `Die ${r.S} Jahre gelten erst in ${r.t} Jahren – beide werden ${r.t} Jahre älter.` }, { equation: `x+x+${r.d}+${r.t}=${r.S}`, message: `Beide werden ${r.t} Jahre älter, nicht nur einer.` }];
    hint = `Schreibe beide Alter in ${r.t} Jahren mit x und addiere.`;
    firstStep = `Heute ist ${younger} x und ${older} x + ${r.d} alt. In ${r.t} Jahren kommt bei beiden ${r.t} dazu.`;
    expl = `In ${r.t} Jahren: (x + ${r.t}) + (x + ${r.d} + ${r.t}) = ${r.S}. Lösung x = ${r.x}.`;
    xs = r.x;
    lines = [
      W("Alter heute", `Ich nenne das Alter von ${younger} heute x. ${older} ist ${r.d} Jahre älter, also heute x + ${r.d}.`, [`${younger}: x`, `${older}: x + ${r.d}`]),
      W(`Alter in ${r.t} Jahren`, `In ${r.t} Jahren sind beide ${r.t} Jahre älter: Bei beiden kommt ${r.t} dazu, nicht nur bei einem.`, [`${younger}: x + ${r.t}`, `${older}: x + ${r.d} + ${r.t}`]),
      W("Summe bilden", `Zusammen sind sie in ${r.t} Jahren ${r.S} Jahre alt: Die beiden Alter in ${r.t} Jahren werden addiert.`, [`(x + ${r.t}) + (x + ${r.d} + ${r.t}) = ${r.S}`]),
    ];
  } else if (kind === 2) {
    const foot = coin(rng, 0.4);
    const r = retry(() => {
      const speeds = foot ? [3, 4, 5, 6] : [12, 15, 16, 18, 20, 24];
      const v1 = pick(rng, speeds), v2 = pick(rng, speeds), t = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
      const d = (v1 + v2) * t;
      if (!Number.isInteger(d) || d > 120 || v1 === v2) return null;
      return { v1, v2, t, d };
    });
    const [p1, p2] = [pick(rng, NAMES_F), pick(rng, NAMES_M)];
    const mode = foot ? "zu Fuß" : "mit dem Rad";
    ctx = "bewegung: gegeneinander";
    // Sachskizze (F077): die Strecke mit beiden Personen an den Enden, je ein Pfeil zur Mitte mit der Geschwindigkeit –
    // Pfeile ab den Personen, Länge wie die Geschwindigkeit (der schnellere reicht bis kurz vor die Mitte), ohne Treffpunkt und ohne Zeit
    const reach = (v: number) => 3.6 * v / Math.max(r.v1, r.v2);
    scene = [keyless({ t: "sketch", width: 10, height: 3, items: [
      { k: "line", from: [0.8, 1], to: [9.2, 1], thick: true },
      { k: "dim", from: [0.8, 1], to: [9.2, 1], offset: -0.6, label: `${r.d} km` },
      { k: "icon", name: "person", at: [0.8, 1], h: 1 }, { k: "icon", name: "person", at: [9.2, 1], h: 1, flip: true },
      { k: "text", at: [0.8, 2.25], text: p1, place: "n" }, { k: "text", at: [9.2, 2.25], text: p2, place: "n" },
      { k: "line", from: [1.3, 1.6], to: [1.3 + reach(r.v1), 1.6], arrow: true, color: "g1", label: `${r.v1} km/h` },
      { k: "line", from: [8.7, 1.6], to: [8.7 - reach(r.v2), 1.6], arrow: true, color: "g2", label: `${r.v2} km/h` },
    ] })];
    if (mode === "zu Fuß") intro = `${p1} und ${p2} sind ${r.d} km voneinander entfernt und gehen gleichzeitig los, aufeinander zu. ${p1} geht ${r.v1} km pro Stunde, ${p2} ${r.v2} km pro Stunde.`;
    else intro = `${p1} und ${p2} wohnen ${r.d} km voneinander entfernt und fahren gleichzeitig mit dem Rad los, aufeinander zu. ${p1} fährt ${r.v1} km pro Stunde, ${p2} ${r.v2} km pro Stunde.`;
    vars = ["x: Zeit bis zum Treffen in Stunden", `x: Strecke, die ${p1} bis zum Treffen zurücklegt, in km`, "x: Geschwindigkeit in km pro Stunde"];
    ans = `${r.v1}x+${r.v2}x=${r.d}`;
    mis = [{ equation: `${r.v1}x=${r.d}`, message: "Beide kommen sich entgegen – ihre Strecken ergeben zusammen die Entfernung." }, { equation: `${r.v2}x-${r.v1}x=${r.d}`, message: "Sie bewegen sich aufeinander zu: Die Strecken werden addiert." }];
    hint = `Zusammen legen ${p1} und ${p2} die ${r.d} km zurück: Wie weit kommt jede in x Stunden?`;
    firstStep = `In x Stunden schafft ${p1} ${r.v1}x km und ${p2} ${r.v2}x km.`;
    expl = `In x Stunden: ${r.v1}x + ${r.v2}x = ${r.d}. Lösung x = ${dec(r.t)} h.`;
    xs = r.t;
    lines = [
      W("Strecke jeder Person", `Beide gehen gleichzeitig los und gleich lang, nämlich x Stunden. Strecke = Geschwindigkeit · Zeit.`, [`${p1}: ${r.v1} · x = ${r.v1}x`, `${p2}: ${r.v2} · x = ${r.v2}x`]),
      W("Zusammen die ganze Entfernung", `Sie gehen aufeinander zu. Beim Treffen haben sie zusammen genau die Entfernung ${r.d} km zurückgelegt. Die Strecken werden addiert.`, [`${r.v1}x + ${r.v2}x = ${r.d}`]),
    ];
  } else {
    const r = retry(() => {
      const v1 = pick(rng, [4, 5, 6]), v2 = pick(rng, [12, 15, 16, 18, 20]), t = pick(rng, [0.5, 1, 1.5, 2]);
      const x = (v2 * t) / (v2 - v1);
      if (!isInt(mul(Q(Math.round(x * 100), 100), Q(4))) || Math.abs(x * 4 - Math.round(x * 4)) > 1e-9) return null;
      return { v1, v2, t, x };
    });
    const hrs = (t: number) => (t === 1 ? "1 Stunde" : `${dec(t)} Stunden`);
    const [walker, rider] = [pick(rng, NAMES_M), pick(rng, NAMES_F)];
    ctx = "bewegung: einholen";
    intro = `${walker} geht zu Fuß mit ${r.v1} km pro Stunde von der Schule los. ${hrs(r.t)} später fährt ${rider} mit dem Rad (${r.v2} km pro Stunde) denselben Weg hinterher.`;
    vars = [`x: Zeit von ${gen(walker)} Aufbruch bis zum Einholen in Stunden`, `x: Zeit, die ${rider} unterwegs ist, in Stunden`, "x: Länge des Weges in km"];
    ans = `${r.v1}x=${r.v2}(x-${dec(r.t).replace(",", ".")})`;
    mis = [{ equation: `${r.v1}x=${r.v2}x`, message: `${rider} ist ${hrs(r.t)} kürzer unterwegs: x − ${dec(r.t)}.` }, { equation: `${r.v1}x=${r.v2}(x+${dec(r.t).replace(",", ".")})`, message: `${rider} startet später, ist also kürzer unterwegs: x − ${dec(r.t)}.` }];
    hint = `Beim Einholen legen beide denselben Weg zurück: ${rider} startet ${hrs(r.t)} später. Wie lange ist er unterwegs?`;
    firstStep = `In x Stunden ist ${walker} ${r.v1}x km weit gekommen. ${rider} fährt nur x − ${dec(r.t)} Stunden, also ${r.v2} · (x − ${dec(r.t)}) km.`;
    expl = `${walker}: ${r.v1}x, ${rider}: ${r.v2} · (x − ${dec(r.t)}). Gleiche Strecke: ${r.v1}x = ${r.v2}(x − ${dec(r.t)}). Lösung x = ${dec(r.x)} h.`;
    xs = r.x;
    lines = [
      W("Strecke der ersten Person", `${walker} ist x Stunden unterwegs. Strecke = Geschwindigkeit · Zeit.`, [`${walker}: ${r.v1} · x = ${r.v1}x`]),
      W("Zeit der zweiten Person", `${rider} startet ${hrs(r.t)} später und ist deshalb ${hrs(r.t)} kürzer unterwegs, also x − ${dec(r.t)} Stunden.`, [`${rider}: x − ${dec(r.t)}`, `Strecke: ${r.v2} · (x − ${dec(r.t)})`]),
      W("Gleiche Strecke beim Einholen", `Beim Einholen sind beide am selben Ort, haben also gleich weit zurückgelegt.`, [`${r.v1}x = ${r.v2} · (x − ${dec(r.t)})`]),
    ];
  }
  return {
    context: "modell: " + ctx,
    intro: [text(intro), ...scene],
    steps: [
      withWorked(step("Wofür steht die Variable x sinnvollerweise?", [choice(rng, vars[0], vars.slice(1))], `Im Text steht die Zahl ${(intro.match(/\d+(?:[.,]\d+)?/) ?? ["1"])[0]}: Welche Größe wählst du als x?`, vars[0]), variableLines(vars[0], vars.slice(1), "Gesucht ist die Größe, mit der sich alle anderen im Text ausdrücken lassen.")),
      withWorked({ ...step(`Stelle die Gleichung auf (${vars[0]}).`, [text(tg0(ans, mis))], hint, expl), hintRetry: firstStep }, [...lines, gleichungProbeLines(ans, xs)]),
    ],
  };
}

/** Gleichungslücke „Modell“ */
function tg0(answer: string, mistakes: { equation: string; message: string }[]): Inline {
  return { gap: "equation", answer, vars: ["x"], form: "model", width: Math.max(12, answer.length + 2), mistakes };
}

// wdh-modell-tarif (Stufe 3: drei Tarife) ---------------------------------------------------------------

interface TarifCtx { ctx: string; unit: string; dat: string; per: string; span: string; names: [string, string, string]; bC: number[]; bB: number[]; x1: [number, number, number]; x2Add: [number, number, number]; flatWord: string }

const TARIFE: TarifCtx[] = [
  { ctx: "escooter", unit: "Minuten", dat: "Fahrminuten", per: "Minute", span: "im Monat", names: ["Anbieter Flink", "Anbieter Roll mit Abo", "Monatspass"], bC: [0.25, 0.3, 0.35], bB: [0.1, 0.15], x1: [20, 50, 10], x2Add: [40, 120, 20], flatWord: "im Monat" },
  { ctx: "carsharing", unit: "km", dat: "gefahrenen Kilometern", per: "km", span: "für einen Ausflug", names: ["Tarif Basic", "Tarif Plus", "Tagesflat"], bC: [0.4, 0.45, 0.5], bB: [0.2, 0.25], x1: [60, 140, 20], x2Add: [60, 200, 20], flatWord: "pro Tag" },
  { ctx: "streaming", unit: "Filme", dat: "Filmen", per: "Film", span: "im Monat", names: ["Einzelkauf", "Abo Basis", "Abo Premium"], bC: [4, 4.5, 5], bB: [1, 1.5, 2], x1: [2, 5, 1], x2Add: [2, 6, 1], flatWord: "im Monat" },
  { ctx: "radverleih", unit: "Stunden", dat: "Stunden", per: "Stunde", span: "an einem Tag", names: ["Stundentarif", "Kombitarif", "Tagespauschale"], bC: [3, 3.5, 4], bB: [1, 1.5], x1: [2, 4, 1], x2Add: [2, 5, 1], flatWord: "für den ganzen Tag" },
  { ctx: "kletterhalle", unit: "Besuche", dat: "Besuchen", per: "Besuch", span: "im Halbjahr", names: ["Tageskarte", "Mitgliedschaft Basis", "Mitgliedschaft Plus"], bC: [10, 12], bB: [4, 5, 6], x1: [3, 6, 1], x2Add: [3, 8, 1], flatWord: "im Halbjahr" },
  { ctx: "schwimmbad", unit: "Besuche", dat: "Besuchen", per: "Besuch", span: "in der Saison", names: ["Einzeleintritt", "Bonuskarte", "Saisonkarte"], bC: [4, 4.5, 5], bB: [2, 2.5], x1: [5, 12, 1], x2Add: [5, 15, 1], flatWord: "für die ganze Saison" },
];

const stepPick = (rng: Rng, [lo, hi, st]: [number, number, number]) => lo + st * randInt(rng, 0, Math.round((hi - lo) / st));

function modellTarif(level: Level, rng: Rng): Draft {
  const C = pick(rng, TARIFE);
  const r = retry(() => {
    const bC = pick(rng, C.bC), bB = pick(rng, C.bB);
    const x1 = stepPick(rng, C.x1), x2 = x1 + stepPick(rng, C.x2Add);
    const aB = Math.round(x1 * (bC - bB) * 100) / 100;
    const aA = Math.round((aB + x2 * bB) * 100) / 100;
    if (!Number.isInteger(aB * 2) || !Number.isInteger(aA * 2) || aB < 2) return null;
    return { bC, bB, aB, aA, x1, x2 };
  });
  const all = [{ name: C.names[0], a: 0, b: r.bC }, { name: C.names[1], a: r.aB, b: r.bB }, { name: C.names[2], a: r.aA, b: 0 }];
  const desc = (o: { name: string; a: number; b: number }) => `${o.name}: ${!o.b ? `${euro(o.a)} ${C.flatWord}` : !o.a ? `${euro(o.b)} je ${C.per}` : `${euro(o.a)} Grundgebühr und ${euro(o.b)} je ${C.per}`}.`;
  const q = (x: number) => Q(Math.round(x * 100), 100);
  const tS = (a: number, b: number) => (b === 0 ? dec(a) : a === 0 ? ps([mo(q(b), "x")]) : ps([mo(q(a)), mo(q(b), "x")]));
  const bx = (b: number) => (b === 1 ? "x" : `${b}x`);
  const tT = (a: number, b: number) => (b === 0 ? String(a) : a === 0 ? bx(b) : `${a}+${bx(b)}`);
  const units = (n: number) => `${n} ${n === 1 ? C.per : C.dat}`;
  const costOf = (o: { a: number; b: number }, x: number) => Math.round((o.a + o.b * x) * 100) / 100;
  const polyOfO = (o: { a: number; b: number }): Poly => collect([mo(q(o.a)), mo(q(o.b), "x")]);
  const setupLines = (offers: typeof all): WorkedLine[] => [
    ...offers.map((o) => W(o.name, o.a && o.b ? `Die Grundgebühr ${euro(o.a)} fällt nur einmal an und steht als feste Zahl im Term. Dazu kommen ${euro(o.b)} für jede Einheit: ${dec(o.b)} · x.` : o.b ? `Es gibt keine Grundgebühr, nur ${euro(o.b)} für jede Einheit: ${dec(o.b)} · x.` : `Eine Pauschale von ${euro(o.a)} gilt ${C.flatWord} – ganz gleich, wie viele ${C.unit}. Im Term steht nur diese feste Zahl.`, [`Kosten = ${tS(o.a, o.b)}`])),
    W("Kontrolle", `Setze ich zum Beispiel x = ${r.x1} ein, kann ich die Kosten jedes Angebots ausrechnen.`, offers.map((o) => `${o.name}: ${euro(costOf(o, r.x1))}`)),
  ];
  const eqLines = (o1: { a: number; b: number }, o2: { a: number; b: number }, xsol: number, cost: number): WorkedLine[] => [
    W("Kostenterme gleichsetzen", "Beide Angebote kosten gleich viel, wenn ihre Kostenterme denselben Wert haben. Das ist eine Gleichung für x.", [`${tS(o1.a, o1.b)} = ${tS(o2.a, o2.b)}`]),
    ...loesungsmengeLines({ l: polyOfO(o1), r: polyOfO(o2) }, "x").slice(0, -1),
    W("Kosten an dieser Stelle", `Mit x = ${xsol} kosten beide Angebote gleich viel. Ich setze in einen der Terme ein.`, [`${euro(cost)}`]),
  ];
  const rangeLines = (offers: { name: string; a: number; b: number }[], tests: number[]): WorkedLine[] => [
    W("Zahlen ausprobieren", "Ich setze eine kleine, eine mittlere und eine große Zahl für x ein und vergleiche die Kosten.", tests.flatMap((x) => [`x = ${x}: ${offers.map((o) => `${o.name} ${euro(costOf(o, x))}`).join("  |  ")}`])),
    W("Günstigstes Angebot je Bereich", "Bei jeder Zahl ist das Angebot mit den kleinsten Kosten am günstigsten. Der Wechsel passiert dort, wo die Kosten gleich sind.", tests.map((x) => { const sorted = [...offers].sort((u, w) => costOf(u, x) - costOf(w, x)); const tie = sorted.filter((o) => costOf(o, x) === costOf(sorted[0], x)); return tie.length > 1 ? `x = ${x}: ${tie.map((o) => o.name).join(" und ")} gleich teuer` : `x = ${x}: ${sorted[0].name}`; })),
  ];
  const setup = (offers: typeof all) => withWorked(step(`Stelle für jedes Angebot einen Kostenterm auf (x = Anzahl der ${C.unit}, Kosten in €).`, offers.map((o) => text(`${o.name}: `, tg(tT(o.a, o.b), { vars: ["x"], width: 9, mistakes: o.a && o.b ? [{ term: tT(o.b, o.a), message: "Welcher Betrag fällt einmal an, welcher für jede Einheit?" }, { term: `${o.a + o.b}x`, message: "Die Grundgebühr fällt nur einmal an, nicht für jede Einheit." }] : [] }))), `In den Angeboten: Welcher Betrag, zum Beispiel ${euro((offers.find((o) => o.b > 0) ?? offers[0]).b)}, fällt je ${C.per} an, welcher nur einmal?`, offers.map((o) => `${o.name}: ${tS(o.a, o.b)}`).join("; ")), setupLines(offers));
  if (level < 3) {
    const pairLow = coin(rng);
    const [cheapFirst, cheapLater] = pairLow ? [all[0], all[1]] : [all[1], all[2]];
    const xs = pairLow ? r.x1 : r.x2;
    const shown = shuffle(rng, [cheapFirst, cheapLater]);
    const names = shown.map((o) => o.name);
    const eqLine = `${tS(shown[0].a, shown[0].b)} = ${tS(shown[1].a, shown[1].b)}`;
    const cost = Math.round((cheapLater.a + cheapLater.b * xs) * 100) / 100;
    const firstCmd = solveCmds({ l: polyOfO(shown[0]), r: polyOfO(shown[1]) }, "x")[0];
    const solve = withWorked({ ...step(
      `Bei wie vielen ${C.dat} kosten beide gleich viel?`,
      [text(`${eqLine}   →   x = `, num(xs, { width: 4 })), text("Dann kosten beide ", num(cost, { money: true, width: 6 }), " €.")],
      `In ${eqLine}: ${shown[0].b > 0 && shown[1].b > 0 ? "Welche Rechnung bringt die x-Glieder auf eine Seite?" : "Welche Zahl bringst du zuerst auf die andere Seite?"}`,
      `${eqLine} → x = ${xs}; Kosten: ${euro(cost)}`,
    ), hintRetry: cmdSentence(firstCmd) }, eqLines(shown[0], shown[1], xs, cost));
    const lowT = Math.max(0, Math.floor(xs / 2)), highT = xs * 2;
    const ranges = withWorked(step(
      "Welches Angebot ist günstiger?",
      [text(`Bei weniger als ${units(xs)} ist `, sel(names, names.indexOf(cheapFirst.name)), " günstiger."), text(`Bei mehr als ${units(xs)} ist `, sel(names, names.indexOf(cheapLater.name)), " günstiger.")],
      `Die Grenze liegt bei ${units(xs)}: Welches Angebot ist darunter günstiger, welches darüber?`,
      `Unter ${xs}: ${cheapFirst.name} (${cheapFirst.a === 0 ? "keine Grundgebühr" : "kleinere Grundgebühr"}). Darüber: ${cheapLater.name} (${cheapLater.b === 0 ? "Pauschale" : "kleinerer Preis je Einheit"}).`,
    ), [...rangeLines(shown, [lowT, xs, highT]), W("Ergebnis", `Unter ${units(xs)} ist ${cheapFirst.name} günstiger, darüber ${cheapLater.name}. Bei genau ${units(xs)} kosten beide gleich viel.`)]);
    const intro: Content[] = shown.map((o) => text(desc(o)));
    if (level === 1) return { context: "tarif: " + C.ctx, intro: [...intro, text(`x = Anzahl der ${C.unit} ${C.span}. Kosten in €: ${shown.map((o) => `${o.name}: ${tS(o.a, o.b)}`).join(", ")}.`)], steps: [solve, ranges] };
    return { context: "tarif: " + C.ctx, intro, steps: [setup(shown), solve, ranges] };
  }
  const shown = shuffle(rng, [...all]);
  const names = shown.map((o) => o.name);
  const firstPairCmd = solveCmds({ l: polyOfO(all[0]), r: polyOfO(all[1]) }, "x")[0];
  return {
    context: "tarif3: " + C.ctx,
    intro: [text(`Drei Angebote (x = Anzahl der ${C.unit} ${C.span}):`), ...shown.map((o) => text(desc(o)))],
    steps: [
      setup(shown),
      withWorked({ ...step(`Bei wie vielen ${C.dat} kosten zwei Angebote gleich viel?`, [
        text(`${C.names[0]} und ${C.names[1]}: gleich teuer bei x = `, num(r.x1, { width: 4 })),
        text(`${C.names[1]} und ${C.names[2]}: gleich teuer bei x = `, num(r.x2, { width: 4 })),
      ], `In den Angeboten mit ${euro(all[0].b)} je ${C.per}: Bei welcher Zahl sind je zwei Angebote gleich teuer?`, `${tS(0, r.bC)} = ${tS(r.aB, r.bB)} → x = ${r.x1}; ${tS(r.aB, r.bB)} = ${dec(r.aA)} → x = ${r.x2}`), hintRetry: `${cmdSentence(firstPairCmd)} Beginne mit ${C.names[0]} und ${C.names[1]}.` }, [
        ...eqLines(all[0], all[1], r.x1, costOf(all[1], r.x1)).map((l) => ({ ...l, title: `${C.names[0]} und ${C.names[1]}: ${l.title}` })),
        ...eqLines(all[1], all[2], r.x2, costOf(all[2], r.x2)).map((l) => ({ ...l, title: `${C.names[1]} und ${C.names[2]}: ${l.title}` })),
      ]),
      withWorked(step("Welches Angebot ist am günstigsten?", [
        text(`Bei weniger als ${units(r.x1)}: `, sel(names, names.indexOf(C.names[0]))),
        text(`Zwischen ${r.x1} und ${units(r.x2)}: `, sel(names, names.indexOf(C.names[1]))),
        text(`Bei mehr als ${units(r.x2)}: `, sel(names, names.indexOf(C.names[2]))),
      ], `In den Bereichen bis ${units(r.x1)} und bis ${units(r.x2)}: Welches Angebot ist jeweils am günstigsten?`, `Wenige ${C.unit}: ${C.names[0]} (keine Grundgebühr). Dazwischen: ${C.names[1]}. Viele ${C.unit}: ${C.names[2]} (Pauschale).`), [...rangeLines(all, [Math.floor(r.x1 / 2), Math.round((r.x1 + r.x2) / 2), r.x2 + Math.max(1, r.x1)]), W("Ergebnis", `Wenige ${C.unit}: ${C.names[0]} ist am günstigsten. Zwischen ${r.x1} und ${r.x2}: ${C.names[1]}. Mehr als ${r.x2}: ${C.names[2]}.`)]),
    ],
  };
}

// wdh-modell-geometrie -------------------------------------------------------------------------------------

/** Lösungsweg „Seiten oder Winkel aus x berechnen“: Gleichung lösen, dann jede Größe einsetzen, Probe */
function geoSolveLines(eqSp: string, v: string, items: { label: string; what: string; unit: string }[], check: string): WorkedLine[] {
  const e = eqFromString(eqSp, v);
  const lines = e ? solveLines(e, v, "dec", false) : [W("Gleichung lösen", `Ich löse ${eqSp}.`, [eqSp])];
  const xs = e ? (() => { const cmds = solveCmds(e, v); const fin = cmds.reduce((q, c) => eqApply(q, c), e); return val(cst(coef(fin.l, v).n ? fin.r : fin.l)); })() : NaN;
  return [
    ...lines,
    ...(Number.isFinite(xs) ? [
      W("Größen berechnen", `Jetzt kenne ich ${v} = ${dec(xs)}. Ich setze diese Zahl in jede Beschriftung ein.`, items.map((it) => `${it.what}: ${it.label.includes(v) ? valStr(it.label, { [v]: xs }) : it.label}${it.unit === "°" ? "" : " "}${it.unit}`)),
      W("Probe", check, []),
    ] : []),
  ];
}

function modellGeometrie(level: Level, rng: Rng): Draft {
  if (level === 1 && coin(rng, 0.45)) {
    const r = retry(() => {
      const x = randInt(rng, 3, 15), d = randInt(rng, 1, 8);
      const third = pick(rng, [{ l: "2x", t: "2x", f: 2 * x }, { l: `x + ${d + 2}`, t: `x+${d + 2}`, f: x + d + 2 }, { l: "3x", t: "3x", f: 3 * x }]);
      const sides = [x, x + d, third.f];
      const [p1, p2, p3] = [...sides].sort((a2, b2) => a2 - b2);
      if (p1 + p2 <= p3) return null;
      return { x, d, sides, third, u: sides[0] + sides[1] + sides[2] };
    });
    const [c0, a0, b0] = r.sides; // AB = x, BC = x + d, CA = dritte Seite
    const cxr = (b0 * b0 + c0 * c0 - a0 * a0) / (2 * c0), cyr = Math.sqrt(Math.max(0, b0 * b0 - cxr * cxr));
    const sc = Math.min(12 / Math.max(c0, cxr, c0 - cxr), 6 / cyr);
    const minX = Math.min(0, cxr * sc);
    const P = (x: number, y: number): [number, number] => [Math.round((1 + x - minX) * 10) / 10, Math.round((1 + 6 - y) * 10) / 10];
    const pA = P(0, 0), pB = P(c0 * sc, 0), pC = P(cxr * sc, cyr * sc);
    const w = Math.max(pA[0], pB[0], pC[0]) + 1;
    return {
      intro: [text(`Ein Dreieck hat den Umfang ${r.u} cm. Die Seiten sind so lang, wie es die Beschriftung zeigt (in cm).`), { t: "figure", width: Math.round(w * 10) / 10, height: 8, items: [{ k: "polygon", points: [pA, pB, pC], sideLabels: ["x", `x + ${r.d}`, r.third.l] }] }],
      steps: [
        withWorked(step("Stelle eine Gleichung für den Umfang auf.", [text(tg0(`x+x+${r.d}+${r.third.t}=${r.u}`, [{ equation: `x+${r.d}+${r.third.t}=${r.u}`, message: "Addiere alle drei Seiten – auch die Seite x." }]))], `In der Zeichnung: Welche drei Seiten ergeben zusammen den Umfang ${r.u} cm?`, `x + (x + ${r.d}) + ${r.third.l.includes(" ") ? `(${r.third.l})` : r.third.l} = ${r.u}`), [
          W("Seiten ablesen", "An jeder Seite der Zeichnung steht ihre Länge in cm, ausgedrückt mit x.", [`x`, `x + ${r.d}`, r.third.l]),
          W("Umfang aufschreiben", `Der Umfang ist die Summe aller drei Seiten und beträgt ${r.u} cm. Seiten mit mehreren Gliedern stehen dabei in Klammern.`, [`x + (x + ${r.d}) + ${r.third.l.includes(" ") ? `(${r.third.l})` : r.third.l} = ${r.u}`]),
        ]),
        withWorked(step("Wie lang sind die Seiten?", [text("x: ", num(c0, { width: 3 }), " cm"), text(`x + ${r.d}: `, num(a0, { width: 3 }), " cm"), text(`${r.third.l}: `, num(b0, { width: 3 }), " cm")], `Mit dem Umfang ${r.u} cm: Setze die Lösung aus Schritt 1 in die drei Terme ein.`, `x = ${c0}; Seiten ${c0} cm, ${a0} cm, ${b0} cm`), geoSolveLines(`x + (x + ${r.d}) + (${r.third.l}) = ${r.u}`, "x", [{ label: "x", what: "x", unit: "cm" }, { label: `x + ${r.d}`, what: `x + ${r.d}`, unit: "cm" }, { label: r.third.l, what: r.third.l, unit: "cm" }], `Die Summe der Seiten ${c0} + ${a0} + ${b0} = ${r.u} ergibt den Umfang ${r.u} cm.`)),
      ],
    };
  }
  if (level === 1) {
    const r = retry(() => {
      const kind = randInt(rng, 0, 2);
      const x = randInt(rng, 3, 20), d = randInt(rng, 2, 9);
      const other = kind === 0 ? x + d : kind === 1 ? 2 * x : 3 * x;
      if (other <= 0 || other === x) return null;
      const u = 2 * x + 2 * other;
      const label = kind === 0 ? `x + ${d}` : kind === 1 ? "2x" : "3x";
      const t = kind === 0 ? `(x+${d})` : kind === 1 ? "*2x" : "*3x";
      const say = kind === 0 ? `Die Länge ist ${d} cm größer als die Breite x.` : kind === 1 ? "Die Länge ist doppelt so groß wie die Breite x." : "Die Länge ist dreimal so groß wie die Breite x.";
      return { x, other, u, label, t, say };
    });
    return {
      intro: [text(`Ein Rechteck hat den Umfang ${r.u} cm. ${r.say}`), { t: "figure", width: 14, height: 8, items: [{ k: "polygon", points: [[1, 1], [13, 1], [13, 7], [1, 7]], sideLabels: [r.label, "x", null, null] }] }],
      steps: [
        withWorked(step("Stelle eine Gleichung für den Umfang auf.", [text(tg0(`2x+2${r.t}=${r.u}`, [{ equation: `x+${r.t.replace("*", "")}=${r.u}`, message: "Das Rechteck hat vier Seiten – je zwei sind gleich lang." }]))], `In der Zeichnung: Welche vier Seiten ergeben zusammen den Umfang ${r.u} cm?`, `2x + 2 · ${r.label.includes(" ") ? `(${r.label})` : r.label} = ${r.u}`), [
          W("Seiten ablesen", `Die Breite ist x, die Länge ist ${r.label}. Gegenüberliegende Seiten sind gleich lang.`, [`Breite: x`, `Länge: ${r.label}`]),
          W("Umfang des Rechtecks", `Das Rechteck hat zwei Breiten und zwei Längen. Der Umfang beträgt ${r.u} cm.`, [`2 · x + 2 · (${r.label}) = ${r.u}`, `2x + 2 · (${r.label}) = ${r.u}`]),
        ]),
        withWorked(step("Wie lang sind die Seiten?", [text("Breite: ", num(r.x, { width: 3 }), " cm"), text("Länge: ", num(r.other, { width: 3 }), " cm")], `Mit dem Umfang ${r.u} cm: Setze die Lösung aus Schritt 1 in die Terme für Breite und Länge ein.`, `x = ${r.x}, Länge ${r.label} = ${r.other}`), geoSolveLines(`2x + 2 · (${r.label}) = ${r.u}`, "x", [{ label: "x", what: "Breite x", unit: "cm" }, { label: r.label, what: `Länge ${r.label}`, unit: "cm" }], `2 · ${r.x} + 2 · ${r.other} = ${2 * r.x + 2 * r.other} ergibt den Umfang ${r.u} cm.`)),
      ],
    };
  }
  if (level === 2) {
    const r = retry(() => {
      const cs = [0, 5, 10, 15, 20, 25, 30, 40, -5, -10, -15, -20, -30];
      const k1 = pick(rng, [1, 2, 3]), k2 = pick(rng, [1, 2]), c1 = pick(rng, cs), c2 = pick(rng, cs);
      const x = (180 - c1 - c2) / (1 + k1 + k2);
      const ang = [x, k1 * x + c1, k2 * x + c2];
      const lab = (k: number, c: number) => `${kv(k, "x")}${c ? (c > 0 ? ` + ${c}` : ` − ${-c}`) : ""}`;
      const labs = ["x", lab(k1, c1), lab(k2, c2)];
      if (!Number.isInteger(x) || ang.some((a2) => a2 < 20 || a2 > 130) || new Set(labs).size < 3) return null;
      const tt = (k: number, c: number) => `${k === 1 ? "" : k}x${c ? (c > 0 ? `+${c}` : `-${-c}`) : ""}`;
      return { x, angles: ang, labels: labs, ans: `x+${tt(k1, c1)}+${tt(k2, c2)}=180`, sum: 1 + k1 + k2, cs: c1 + c2 };
    });
    const labels = r.labels;
    const order0 = shuffle(rng, [0, 1, 2]);
    // Lage der Winkel: zuerst die gewürfelte Reihenfolge; trifft eine Beschriftung eine Seite (spitzer Winkel mit langem
    // Term), die nächste Anordnung derselben Winkel (Figuren-Prüfung wie im Selbsttest)
    const layout = (order: number[]) => {
      const al = r.angles[order[0]] * Math.PI / 180, be = r.angles[order[1]] * Math.PI / 180;
      const base = 12;
      const t = base * Math.sin(be) / Math.sin(al + be);
      let Cx = 1 + t * Math.cos(al), Cy = t * Math.sin(al);
      const scale = Cy > 8 ? 8 / Cy : 1;
      const A: [number, number] = [1, 1 + 8 * 1], B: [number, number] = [1 + base * scale, 9];
      Cx = 1 + (Cx - 1) * scale; Cy = Cy * scale;
      const Cp: [number, number] = [Math.round(Cx * 10) / 10, Math.round((9 - Cy) * 10) / 10];
      const Bp: [number, number] = [Math.round(B[0] * 10) / 10, 9];
      const minX = Math.min(0, Cp[0] - 1), maxX = Math.max(Bp[0], Cp[0]) + 1;
      const shift = -minX;
      const P = (p: [number, number]): [number, number] => [Math.round((p[0] + shift) * 10) / 10, p[1]];
      const pA = P(A), pB = P(Bp), pC = P(Cp);
      const items: FigureItem[] = [
        { k: "polygon", points: [pA, pB, pC] },
        { k: "angle", at: pA, a: pB, b: pC, label: labels[order[0]] },
        { k: "angle", at: pB, a: pC, b: pA, label: labels[order[1]] },
        { k: "angle", at: pC, a: pA, b: pB, label: labels[order[2]] },
      ];
      return { items, maxX, shift };
    };
    const orders = [order0, ...[[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].filter((o) => o.join() !== order0.join())];
    const figOf = (l: ReturnType<typeof layout>): Content => ({ t: "figure", width: Math.round((l.maxX + l.shift) * 10) / 10, height: 10, items: l.items });
    const chosen = orders.map(layout).find((l) => figureLint(figOf(l) as Extract<Content, { t: "figure" }>).length === 0) ?? layout(order0);
    const { items, maxX, shift } = chosen;

    return {
      intro: [text("In einem Dreieck hängen die Winkel so zusammen, wie es die Beschriftung zeigt (alle Angaben in Grad)."), { t: "figure", width: Math.round((maxX + shift) * 10) / 10, height: 10, items }],
      steps: [
        withWorked(step("Stelle eine Gleichung mit der Winkelsumme auf (ohne Gradzeichen).", [text(tg0(r.ans, [{ equation: r.ans.replace("=180", "=360"), message: "Im Dreieck ist die Winkelsumme 180°." }]))], "Die drei Winkel eines Dreiecks ergeben zusammen 180°.", `${labels.map((l) => (l.includes(" ") ? `(${l})` : l)).join(" + ")} = 180`), [
          W("Winkelsumme im Dreieck", "In jedem Dreieck ergeben die drei Winkel zusammen 180°.", ["α + β + γ = 180°"]),
          W("Winkel aus der Zeichnung", "An jedem Winkel steht seine Größe in Grad, ausgedrückt mit x.", labels.map((l) => l.replace("°", ""))),
          W("Gleichung aufschreiben", "Ich addiere die drei Winkel. Winkel mit mehreren Gliedern stehen in Klammern. Das Gradzeichen lasse ich weg.", [`${labels.map((l) => (l.includes(" ") ? `(${l})` : l)).join(" + ")} = 180`]),
        ]),
        withWorked(step("Wie groß sind die Winkel?", labels.map((l, i) => text(`${l.replace("°", "")}: `, num(r.angles[i], { width: 3 }), "°")), "Addiere die drei Winkel zur Winkelsumme 180°: Welchen Wert hat x?", `${r.sum}x = ${180 - r.cs}, x = ${r.x}; Winkel ${r.angles.join("°, ")}°`), geoSolveLines(`${labels.map((l) => (l.includes(" ") ? `(${l})` : l)).join(" + ")} = 180`, "x", labels.map((l) => ({ label: l.replace("°", ""), what: l.replace("°", ""), unit: "°" })), `${r.angles.join(" + ")} = 180: Die drei Winkel ergeben zusammen 180°.`)),
      ],
    };
  }
  const r = retry(() => {
    const kind = randInt(rng, 0, 1);
    if (kind === 0) {
      const [p, q] = pick(rng, [[2, 3], [3, 4], [4, 3], [1, 2], [2, 5], [3, 2], [4, 5]]);
      const f = randInt(rng, 2, 6);
      const c = p * f, a = q * f;
      if (2 * a <= c) return null;
      const u = c + 2 * a;
      return { say: `Basis und Schenkel stehen im Verhältnis ${p} : ${q}. Der Umfang beträgt ${u} cm.`, ans: `${p}x+2*${q}x=${u}`, var: "x: Länge eines Teils in cm", wrong: ["x: Länge der Basis in cm", "x: Umfang in cm"], c, a, labels: [kv(p, "x"), kv(q, "x")], mis: [{ equation: `${p}x+${q}x=${u}`, message: "Das Dreieck hat zwei gleich lange Schenkel." }], expl: `${kv(p, "x")} + ${kv(q, "x")} + ${kv(q, "x")} = ${u}, ${p + 2 * q}x = ${u}, x = ${f}` };
    }
    const d = nz(rng, -5, 8), x = randInt(rng, 4, 14);
    const a = x + d;
    if (a <= 0 || 2 * a <= x || d === 0) return null;
    const u = x + 2 * a;
    const t = d > 0 ? `x + ${d}` : `x − ${-d}`;
    return { say: `Jeder Schenkel ist ${Math.abs(d)} cm ${d > 0 ? "länger" : "kürzer"} als die Basis. Der Umfang beträgt ${u} cm.`, ans: `x+2(x${d > 0 ? "+" : "-"}${Math.abs(d)})=${u}`, var: "x: Länge der Basis in cm", wrong: ["x: Länge eines Schenkels in cm", "x: Umfang in cm"], c: x, a, labels: ["x", t], mis: [{ equation: `x+x${d > 0 ? "+" : "-"}${Math.abs(d)}=${u}`, message: "Das Dreieck hat zwei gleich lange Schenkel." }], expl: `x + 2 · (${t}) = ${u}, 3x${sn(2 * d)} = ${u}, x = ${x}` };
  });
  const h = Math.sqrt(r.a * r.a - (r.c / 2) * (r.c / 2));
  const sc = Math.min(12 / r.c, 7 / h);
  const w = r.c * sc;
  const pA: [number, number] = [1, 8], pB: [number, number] = [Math.round((1 + w) * 10) / 10, 8], pC: [number, number] = [Math.round((1 + w / 2) * 10) / 10, Math.round((8 - h * sc) * 10) / 10];
  return {
    intro: [text(`Ein gleichschenkliges Dreieck: ${r.say}`), { t: "figure", width: Math.round((w + 2) * 10) / 10, height: 9, items: [{ k: "polygon", points: [pA, pB, pC], sideLabels: [r.labels[0], r.labels[1], r.labels[1]] }] }],
    steps: [
      withWorked(step("Wofür steht x in der Zeichnung?", [choice(rng, r.var, r.wrong)], `Die drei Seiten sind mit ${r.labels[0]}, ${r.labels[1]} und ${r.labels[1]} beschriftet. Steht x allein an einer Seite, oder steckt es in jeder Seite?`, r.var), variableLines(r.var, r.wrong, "In der Zeichnung sind die Seiten mit x und Vielfachen von x beschriftet.")),
      withWorked(step("Stelle eine Gleichung für den Umfang auf.", [text(tg0(r.ans, r.mis))], `Mit dem Umfang ${r.c + 2 * r.a} cm: Welche Seiten ergeben zusammen den Umfang?`, r.expl), [
        W("Seiten ablesen", `Die Basis ist ${r.labels[0]} lang, jeder der beiden Schenkel ${r.labels[1]}.`, [`Basis: ${r.labels[0]}`, `Schenkel: ${r.labels[1]}`]),
        W("Umfang aufschreiben", "Im gleichschenkligen Dreieck sind beide Schenkel gleich lang. Der Umfang ist Basis plus zwei Schenkel.", [`${r.labels[0]} + 2 · (${r.labels[1]}) = ${r.c + 2 * r.a}`, formatTerm(r.ans.replace("=", " = "))]),
      ]),
      withWorked(step("Wie lang sind die Seiten?", [text("Basis: ", num(r.c, { width: 3 }), " cm"), text("Schenkel: ", num(r.a, { width: 3 }), " cm")], `Mit dem Umfang ${r.c + 2 * r.a} cm: Setze die Lösung aus Schritt 1 in die Terme für Basis und Schenkel ein.`, `Basis ${r.c} cm, Schenkel ${r.a} cm (Probe: ${r.c} + 2 · ${r.a} = ${r.c + 2 * r.a})`), geoSolveLines(`${r.labels[0]} + 2 · (${r.labels[1]}) = ${r.c + 2 * r.a}`, "x", [{ label: r.labels[0], what: "Basis", unit: "cm" }, { label: r.labels[1], what: "Schenkel", unit: "cm" }], `${r.c} + 2 · ${r.a} = ${r.c + 2 * r.a} ergibt den Umfang ${r.c + 2 * r.a} cm.`)),
    ],
  };
}

// ===========================================================================
// 1.7 Verhältnisgleichungen

// wdh-verhaeltnis-kreuz: Generatoren in util-verhaeltnis.ts (Verhältnisse als Brüche, Kreuz-Bögen, Stufe 3 Umformungskette)

// wdh-verhaeltnis-sachaufgabe --------------------------------------------------------------------------------

const fmtN = (x: number) => new Intl.NumberFormat("de-DE").format(x).replace(/\./g, " ");

function verhaeltnisSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [scale, place, what] = pick(rng, [
      [50000, "einer Wanderkarte vom Harz", "Wanderweg"], [25000, "einer Wanderkarte der Lüneburger Heide", "Wanderweg"], [50000, "einer Radkarte vom Emsland", "Radweg"],
      [100000, "einer Straßenkarte von Niedersachsen", "Strecke"], [20000, "einem Stadtplan von Bremen", "Weg"], [25000, "einer Karte vom Teutoburger Wald", "Wanderweg"],
    ] as [number, string, string][]);
    const cm = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 12, 2.5, 3.5, 4.5, 1.5]);
    const km = (cm * scale) / 100000;
    const back = coin(rng, 0.35);
    const sc = new Intl.NumberFormat("de-DE").format(scale).replace(/\./g, " ");
    if (back) {
      return {
        context: "massstab: " + place,
        intro: [text(`Auf ${place} (Maßstab 1 : ${sc}) soll ein ${what} eingezeichnet werden, der in Wirklichkeit ${dec(km)} km lang ist.`)],
        steps: [withWorked(step("Wie lang wird er auf der Karte?", [text("Länge auf der Karte: ", num(cm, { decimal: true, width: 4, mistakes: [{ value: km * 10, message: "Rechne die Kilometer zuerst in Zentimeter um: 1 km = 100 000 cm." }] }), " cm")], `Stelle auf: 1 : ${sc} = x : ${dec(km)} km. Rechne km in cm um.`, `${dec(km)} km = ${new Intl.NumberFormat("de-DE").format(km * 100000).replace(/\./g, " ")} cm; : ${sc} = ${dec(cm)} cm`), [
          W("Maßstab lesen", `Maßstab 1 : ${sc} heißt: 1 cm auf der Karte sind ${sc} cm in Wirklichkeit. Die Karte ist also ${sc}-mal kleiner.`, [`1 cm (Karte) → ${sc} cm (Wirklichkeit)`]),
          W("Kilometer in Zentimeter", `Damit ich vergleichen kann, brauche ich dieselbe Einheit. 1 km sind 100 000 cm.`, [`${dec(km)} km = ${dec(km)} · 100 000 cm = ${fmtN(km * 100000)} cm`]),
          W("Durch den Maßstab teilen", `Auf der Karte ist alles ${sc}-mal kleiner. Darum teile ich die wirkliche Länge durch ${sc}.`, [`${fmtN(km * 100000)} cm : ${fmtN(scale)} = ${dec(cm)} cm`]),
        ])],
      };
    }
    return {
      context: "massstab: " + place,
      intro: [text(`Auf ${place} (Maßstab 1 : ${sc}) ist ein ${what} ${dec(cm)} cm lang.`)],
      steps: [withWorked(step("Wie lang ist er in Wirklichkeit?", [text("Länge: ", num(km, { decimal: true, width: 4, mistakes: [{ value: cm * scale, message: "Das ist die Länge in Zentimetern. Rechne in Kilometer um." }, { value: (cm * scale) / 1000, message: "1 km = 100 000 cm – rechne noch einmal um." }] }), " km")], `1 cm auf der Karte sind ${sc} cm in Wirklichkeit. Rechne dann in km um.`, `${dec(cm)} cm · ${sc} = ${new Intl.NumberFormat("de-DE").format(cm * scale).replace(/\./g, " ")} cm = ${dec(km)} km`), [
        W("Maßstab lesen", `Maßstab 1 : ${sc} heißt: 1 cm auf der Karte sind ${sc} cm in Wirklichkeit.`, [`1 cm (Karte) → ${sc} cm (Wirklichkeit)`]),
        W("Mit der Kartenlänge malnehmen", `Der Weg ist ${dec(cm)} cm lang, also ${dec(cm)}-mal so lang wie 1 cm. Die wirkliche Länge ist ${dec(cm)}-mal ${sc} cm.`, [`${dec(cm)} · ${fmtN(scale)} = ${fmtN(cm * scale)} cm`]),
        W("Zentimeter in Kilometer", "100 000 cm sind 1 km (100 cm = 1 m, 1 000 m = 1 km). Darum teile ich durch 100 000.", [`${fmtN(cm * scale)} cm : 100 000 = ${dec(km)} km`]),
      ])],
    };
  }
  if (level === 2) {
    const V = pick(rng, [
      { ctx: "auto", who: "Ein Auto", fuel: "Benzin", unit: "ℓ", per: [5.5, 6, 6.5, 7, 7.5, 8, 5.2, 6.4] },
      { ctx: "transporter", who: "Ein Transporter", fuel: "Diesel", unit: "ℓ", per: [8, 8.5, 9, 9.5, 10] },
      { ctx: "wohnmobil", who: "Ein Wohnmobil", fuel: "Diesel", unit: "ℓ", per: [10, 11, 12, 12.5] },
      { ctx: "roller", who: "Ein Motorroller", fuel: "Benzin", unit: "ℓ", per: [2.5, 3, 3.5, 2.8] },
      { ctx: "eauto", who: "Ein Elektroauto", fuel: "Strom", unit: "kWh", per: [15, 16, 18, 20, 17.5] },
    ]);
    const r = retry(() => {
      const per = pick(rng, V.per), d = pick(rng, [150, 200, 250, 300, 350, 400, 450, 600, 120, 80]);
      const tot = (per * d) / 100;
      return Math.abs(tot * 100 - Math.round(tot * 100)) < 1e-9 ? { per, d, tot } : null;
    });
    if (coin(rng, 0.6)) {
      return {
        context: "verbrauch: " + V.ctx,
        intro: [text(`${V.who} verbraucht auf ${r.d} km insgesamt ${dec(r.tot)} ${V.unit} ${V.fuel}.`)],
        steps: [withWorked({ ...step("Wie hoch ist der Verbrauch auf 100 km?", [text("Verbrauch: ", num(r.per, { decimal: true, width: 5, mistakes: [{ value: Math.round((r.tot / r.d) * 10000) / 10000, message: "Das ist der Verbrauch für 1 km. Gesucht ist der Verbrauch für 100 km." }] }), ` ${V.unit} pro 100 km`)], `Stelle auf: x : 100 = ${dec(r.tot)} : ${r.d}.`, `x · ${r.d} = 100 · ${dec(r.tot)}, x = ${dec(r.per)}`), hintRetry: `Multipliziere zuerst ${dec(r.tot)} mit 100. Teile dann durch ${r.d}.` }, [
          W("Verhältnisgleichung aufstellen", `Der Verbrauch ist proportional zur Strecke. Verbrauch und Strecke stehen jeweils im selben Verhältnis: x ${V.unit} auf 100 km wie ${dec(r.tot)} ${V.unit} auf ${r.d} km.`, [`x : 100 = ${dec(r.tot)} : ${r.d}`]),
          W("Nach x auflösen", `Ich multipliziere beide Seiten mit 100, damit x allein steht.`, [`x = 100 · ${dec(r.tot)} : ${r.d}`, `x = ${dec(100 * r.tot)} : ${r.d} = ${dec(r.per)}`]),
          W("Ergebnis mit Einheit", `Der Verbrauch beträgt ${dec(r.per)} ${V.unit} pro 100 km.`, [`${dec(r.per)} ${V.unit} / 100 km`]),
        ])],
      };
    }
    return {
      context: "verbrauch: " + V.ctx,
      intro: [text(`${V.who} verbraucht ${dec(r.per)} ${V.unit} ${V.fuel} auf 100 km.`)],
      steps: [withWorked({ ...step(`Wie viel ${V.fuel} braucht es für ${r.d} km?`, [text("Verbrauch: ", num(r.tot, { decimal: true, width: 5, mistakes: [{ value: r.per * r.d, message: `${dec(r.per)} ${V.unit} gelten für 100 km, nicht für 1 km.` }] }), ` ${V.unit}`)], `Stelle auf: x : ${r.d} = ${dec(r.per)} : 100.`, `x = ${dec(r.per)} · ${r.d} : 100 = ${dec(r.tot)}`), hintRetry: `Rechne zuerst ${dec(r.per)} · ${r.d}. Teile das Ergebnis durch 100.` }, [
        W("Verhältnisgleichung aufstellen", `Verbrauch und Strecke gehören zusammen: x ${V.unit} auf ${r.d} km wie ${dec(r.per)} ${V.unit} auf 100 km.`, [`x : ${r.d} = ${dec(r.per)} : 100`]),
        W("Nach x auflösen", `Ich multipliziere beide Seiten mit ${r.d}, damit x allein steht.`, [`x = ${dec(r.per)} · ${r.d} : 100`, `x = ${dec(r.per * r.d)} : 100 = ${dec(r.tot)}`]),
        W("Ergebnis mit Einheit", `Für ${r.d} km braucht man ${dec(r.tot)} ${V.unit}.`, [`${dec(r.tot)} ${V.unit}`]),
      ])],
    };
  }
  const M = pick(rng, [
    { ctx: "beton", a: "Zement", b: "Sand", unit: "kg", scale: 10 },
    { ctx: "schorle", a: "Apfelsaft", b: "Wasser", unit: "ml", scale: 25 },
    { ctx: "muesli", a: "Haferflocken", b: "Nüsse", unit: "g", scale: 20 },
    { ctx: "farbe", a: "weiße Farbe", b: "blaue Farbe", unit: "ml", scale: 20 },
    { ctx: "tee", a: "Pfefferminze", b: "Kamille", unit: "g", scale: 5 },
    { ctx: "duenger", a: "Flüssigdünger", b: "Wasser", unit: "ml", scale: 10 },
  ]);
  const [p, q] = M.ctx === "muesli" ? pick(rng, [[3, 1], [4, 1], [5, 2], [5, 1]]) : pick(rng, [[2, 3], [1, 4], [3, 5], [2, 5], [3, 4], [1, 3], [4, 5], [2, 7]]);
  const f = retry(() => { const z = randInt(rng, 2, 12) * M.scale; return (p + q) * z <= (M.unit === "kg" ? 200 : M.ctx === "muesli" ? 1000 : M.ctx === "tee" ? 200 : 3000) ? z : null; });
  const T = (p + q) * f;
  const fmt = (x: number) => new Intl.NumberFormat("de-DE").format(x).replace(/\./g, " ");
  return {
    context: "mischung: " + M.ctx,
    intro: [text(`${cap(M.a)} und ${M.b} werden im Verhältnis ${p} : ${q} gemischt. Man nimmt ${fmt(q * f)} ${M.unit} ${M.b}.`)],
    steps: [
      withWorked({ ...step(`Wie viel ${M.a} braucht man?`, [text(`${cap(M.a)}: `, num(p * f, { width: 5, mistakes: [{ value: q * f + p - q, message: "Beim Verhältnis wird vervielfacht, nicht addiert." }, { value: q * f, message: "Die zweite Sorte ist schon bekannt. Stelle die Verhältnisgleichung für die gesuchte Sorte auf." }] }), ` ${M.unit}`)], `Stelle auf: x : ${fmt(q * f)} = ${p} : ${q}.`, `1 Teil: ${fmt(q * f)} ${M.unit} : ${q} = ${fmt(f)} ${M.unit}; ${M.a}: ${p} · ${fmt(f)} ${M.unit} = ${fmt(p * f)} ${M.unit}`), hintRetry: p === 1 ? `Teile zuerst ${fmt(q * f)} ${M.unit} durch ${q}.` : `Ein Teil: ${fmt(q * f)} ${M.unit} : ${q} = ${fmt(f)} ${M.unit}.` }, [
        W("Verhältnis lesen", `${cap(M.a)} und ${M.b} im Verhältnis ${p} : ${q} gemischt heißt: Auf ${p === 1 ? "1 Teil" : p + " Teile"} ${M.a} kommen ${q === 1 ? "1 Teil" : q + " Teile"} ${M.b}.`, [`${M.a} : ${M.b} = ${p} : ${q}`]),
        W("Verhältnisgleichung aufstellen", `${cap(M.b)} ist bekannt: ${fmt(q * f)} ${M.unit} entsprechen ${q} Teilen. Gesucht ist x für ${p === 1 ? "1 Teil" : p + " Teile"} ${M.a}.`, [`x : ${fmt(q * f)} = ${p} : ${q}`]),
        W("Ein Teil bestimmen", `Ich teile die bekannte Menge durch ihre Anzahl Teile: So groß ist ein Teil.`, [`${fmt(q * f)} ${M.unit} : ${q} = ${fmt(f)} ${M.unit}`]),
        W(`${cap(M.a)} berechnen`, `Für ${M.a} gelten ${p === 1 ? "1 Teil" : p + " Teile"}, also ${p}-mal so viel wie für ein Teil.`, [`${p} · ${fmt(f)} ${M.unit} = ${fmt(p * f)} ${M.unit}`]),
      ]),
      withWorked(step("Wie viel Mischung entsteht insgesamt?", [text("Mischung insgesamt: ", num(T, { width: 5, mistakes: [{ value: q * f, message: `Addiere noch die Menge ${M.a}.` }] }), ` ${M.unit}`)], `In Schritt 1: Welche Menge kommt zu den ${fmt(q * f)} ${M.unit} ${M.b} dazu?`, `${fmt(p * f)} ${M.unit} + ${fmt(q * f)} ${M.unit} = ${fmt(T)} ${M.unit}`), [
        W("Beide Mengen addieren", `Die Mischung enthält beide Sorten (${M.a} und ${M.b}). Die Gesamtmenge ist die Summe beider Mengen.`, [`${fmt(p * f)} ${M.unit} + ${fmt(q * f)} ${M.unit} = ${fmt(T)} ${M.unit}`]),
        W("Kontrolle mit den Teilen", `Alle ${p + q} Teile sind je ${fmt(f)} ${M.unit} groß.`, [`${p + q} · ${fmt(f)} ${M.unit} = ${fmt(T)} ${M.unit}`]),
      ]),
    ],
  };
}

// wdh-verhaeltnis-aufteilen ------------------------------------------------------------------------------------

const ART: Record<string, string> = { Tierheim: "das", Schulbibliothek: "die", Sportverein: "den" };

const AUFT = [
  { ctx: "preisgeld", intro: (n: string[], r: string, t: string) => `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} haben beim Schulwettbewerb gewonnen und teilen das Preisgeld von ${t} im Verhältnis ${r}.`, unit: "€", scale: 1, max: 300, thing: "das Preisgeld vom Schulwettbewerb" },
  { ctx: "flohmarkt", intro: (n: string[], r: string, t: string) => `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} haben auf dem Flohmarkt ${t} eingenommen. Sie teilen im Verhältnis ${r}, so wie sie Sachen mitgebracht haben.`, unit: "€", scale: 1, max: 200, thing: "die Einnahmen vom Flohmarkt" },
  { ctx: "klassenkasse", intro: (n: string[], r: string, t: string) => `Die Klassen ${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} teilen den Erlös vom Schulfest (${t}) im Verhältnis ihrer Helferstunden ${r}.`, unit: "€", scale: 1, classes: true, max: 400, min: 100, thing: "den Erlös vom Schulfest" },
  { ctx: "pizza", intro: (n: string[], r: string, t: string) => `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} bestellen zusammen Pizza für ${t} und teilen die Kosten im Verhältnis ${r}, je nachdem, wie viele Stücke jeder isst.`, unit: "€", scale: 1, max: 60, thing: "die Kosten für die Pizza", verb: "zahlt" },
  { ctx: "aepfel", intro: (n: string[], r: string, t: string) => `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} haben zusammen ${t} Äpfel gepflückt und teilen sie im Verhältnis ${r}, je nachdem, wie lange sie geholfen haben.`, unit: "kg", scale: 1, max: 40, thing: "die gepflückten Äpfel" },
  { ctx: "gartenbeet", intro: (n: string[], r: string, t: string) => `Ein Schulbeet mit ${t} wird unter den Gruppen ${n.slice(0, -1).join(", ")} und ${n[n.length - 1]} im Verhältnis ${r} aufgeteilt.`, unit: "m²", scale: 1, classes: true, max: 80, thing: "die Beetfläche" },
  { ctx: "spende", intro: (n: string[], r: string, t: string) => `Ein Sponsorenlauf bringt ${t}. Das Geld geht im Verhältnis ${r} an ${n.slice(0, -1).map((x) => ART[x] + " " + x).join(", ")} und ${ART[n[n.length - 1]]} ${n[n.length - 1]}.`, unit: "€", scale: 1, orgs: true, max: 2000, min: 200, thing: "das Geld vom Sponsorenlauf" },
];

function verhaeltnisAufteilen(level: Level, rng: Rng): Draft {
  const C = pick(rng, AUFT);
  const three = level === 3 && coin(rng, 0.5);
  const diffMode = level === 3 && !three;
  const parts = three
    ? pick(rng, [[1, 2, 3], [2, 3, 5], [1, 3, 4], [2, 2, 1], [3, 4, 5], [1, 2, 5], [2, 3, 4]])
    : level === 1 ? pick(rng, [[1, 2], [1, 3], [2, 3], [3, 2], [1, 4], [3, 1]]) : pick(rng, [[3, 5], [5, 3], [4, 7], [3, 7], [5, 7], [2, 7], [5, 4], [7, 3]]);
  const P = parts.reduce((s, x) => s + x, 0);
  const one = retry(() => {
    const f = level === 1 ? pick(rng, [2, 4, 5, 10, 15, 20, 25, 50, 100]) : randInt(rng, 3, 24) * (C.ctx === "spende" ? 10 : 1);
    const o = f * (C.unit === "€" && level > 1 && coin(rng, 0.3) ? 0.5 : 1);
    return P * o <= C.max && P * o >= ((C as { min?: number }).min ?? 12) ? o : null;
  });
  const T = P * one;
  const who = (C as { classes?: boolean }).classes ? sample(rng, ["8a", "8b", "8c", "8d"], parts.length).sort() : (C as { orgs?: boolean }).orgs ? sample(rng, ["Tierheim", "Schulbibliothek", "Sportverein"], parts.length) : sample(rng, NAMES, parts.length);
  const ratio = parts.join(" : ");
  const fmtV = (x: number) => (C.unit === "€" ? euro(x) : `${dec(x)} ${C.unit}`);
  const money = C.unit === "€";
  const g = (x: number) => num(x, { width: 5, ...(money ? { money: true } : { decimal: true }) });
  const nameCell = (i: number) => [cap(who[i])];
  const sumProbe = (shares: number[], total: number) => withWorked(step(
    "Mache die Summenprobe: Addiere die Anteile.",
    [
      text(`Addiere die Anteile: ${shares.map((x) => fmtV(x)).join(" + ")} = `, g(total)),
      text("Die Anteile ergeben ", selH(["die Gesamtsumme", "nicht die Gesamtsumme"], 0, () => "Vergleiche die Summe der Anteile mit der Gesamtsumme aus der Aufgabe."), "."),
    ],
    `Addiere ${shares.map((x) => fmtV(x)).join(" + ")}: Ergibt das die Gesamtsumme?`,
    `${shares.map((x) => fmtV(x)).join(" + ")} = ${fmtV(total)} – die Summenprobe stimmt.`,
  ), [
    W("Anteile addieren", "Alle Anteile zusammen müssen wieder die ganze Menge ergeben, denn es wird nichts übrig gelassen und nichts dazugegeben.", [`${shares.map((x) => fmtV(x)).join(" + ")} = ${fmtV(shares.reduce((u, w) => u + w, 0))}`]),
    W("Mit der Gesamtsumme vergleichen", `Die Summe ist ${fmtV(total)}, genau die Gesamtsumme aus der Aufgabe. Die Anteile stimmen.`, [`${fmtV(shares.reduce((u, w) => u + w, 0))} = ${fmtV(total)}  ✓`]),
  ]);
  if (diffMode) {
    const [p, q] = parts[0] < parts[1] ? parts : [parts[1], parts[0]];
    const [nLow, nHigh] = parts[0] < parts[1] ? [who[0], who[1]] : [who[1], who[0]];
    const D = (q - p) * one;
    const nom = (x: string) => (ART[x] ? `${ART[x] === "den" ? "der" : ART[x]} ${x}` : (C as { classes?: boolean }).classes ? `Klasse ${x}` : x);
    const intro = `${cap(nom(nLow))} und ${nom(nHigh)} teilen ${C.thing} im Verhältnis ${p} : ${q}. ${cap(nom(nHigh))} ${(C as { verb?: string }).verb ?? "bekommt"} ${fmtV(D)} mehr als ${nom(nLow)}.`;
    return {
      context: "aufteilen: differenz",
      intro: [text(intro)],
      steps: [withWorked(step(
        "Fülle die Tabelle aus.",
        [table([[""], ["Teile"], [C.unit === "€" ? "Betrag in €" : `Menge in ${C.unit}`]], [
          [["Unterschied"], [num(q - p, { width: 2 })], [fmtV(D)]],
          [["1 Teil"], ["1"], [g(one)]],
          [nameCell(0).map(() => cap(nLow)), [String(p)], [g(p * one)]],
          [[cap(nHigh)], [String(q)], [g(q * one)]],
          [["zusammen"], [num(p + q, { width: 2 })], [g((p + q) * one)]],
        ])],
        `Der Unterschied von ${fmtV(D)} entspricht ${q} − ${p} Teilen. Wie viel ist dann ein Teil?`,
        `${q} − ${p} = ${q - p} Teile ≙ ${fmtV(D)}, 1 Teil ≙ ${fmtV(one)}; ${nLow}: ${fmtV(p * one)}, ${nHigh}: ${fmtV(q * one)}, zusammen ${fmtV((p + q) * one)}`,
      ), [
        W("Unterschied in Teilen", `Das Verhältnis ${p} : ${q} heißt: ${nom(nLow)} bekommt ${p} Teile, ${nom(nHigh)} bekommt ${q} Teile. Der Unterschied zwischen beiden sind ${q} − ${p} Teile.`, [`${q} − ${p} = ${q - p} Teile`]),
        W("Ein Teil bestimmen", `Dieser Unterschied ist als ${fmtV(D)} angegeben. Also gehören ${q - p} Teile zu ${fmtV(D)}, und ein Teil ist ${fmtV(D)} geteilt durch ${q - p}.`, [`${fmtV(D)} : ${q - p} = ${fmtV(one)}`]),
        W("Beide Anteile", "Jeder Anteil ist die Anzahl seiner Teile mal ein Teil.", [`${nom(nLow)}: ${p} · ${fmtV(one)} = ${fmtV(p * one)}`, `${nom(nHigh)}: ${q} · ${fmtV(one)} = ${fmtV(q * one)}`].map((t) => t.replace(/^(\d)/, "Klasse $1"))),
        W("Zusammen", `Beide zusammen sind ${p + q} Teile, also ${p + q} · ${fmtV(one)}.`, [`${p + q} · ${fmtV(one)} = ${fmtV((p + q) * one)}`]),
      ]), sumProbe([p * one, q * one], (p + q) * one)],
    };
  }
  const rows: Inline[][][] = [
    [["zusammen"], [num(P, { width: 2, mistakes: [{ value: parts.length, message: `Zähle die Teile: ${parts.join(" + ")}.` }] })], [fmtV(T)]],
    ...(level < 3 || three ? [[["1 Teil"], ["1"], [g(one)]] as Inline[][]] : []),
    ...parts.map((p, i) => [nameCell(i), [String(p)], [g(p * one)]] as Inline[][]),
  ];
  return {
    context: "aufteilen: " + C.ctx,
    intro: [text(C.intro(who, ratio, fmtV(T)))],
    steps: [withWorked(step(
      "Fülle die Tabelle aus.",
      [table([[""], ["Teile"], [C.unit === "€" ? "Betrag in €" : `Menge in ${C.unit}`]], rows)],
      `Im Verhältnis ${ratio}: Wie viele gleich große Teile ergeben sich zusammen, und wie viel ist ein Teil?`,
      `${parts.join(" + ")} = ${P} Teile ≙ ${fmtV(T)}, 1 Teil ≙ ${fmtV(one)}; ${parts.map((p, i) => `${who[i]}: ${p} · ${fmtV(one)} = ${fmtV(p * one)}`).join(", ")}`,
    ), [
      W("Teile zählen", `Das Verhältnis ${ratio} bedeutet: Die ganze Menge wird in ${parts.join(" + ")} gleich große Teile geteilt.`, [`${parts.join(" + ")} = ${P} Teile`]),
      W("Ein Teil bestimmen", `Die ganze Menge ${fmtV(T)} gehört zu allen ${P} Teilen. Ein Teil ist also ${fmtV(T)} geteilt durch ${P}.`, [`${fmtV(T)} : ${P} = ${fmtV(one)}`]),
      W("Anteile berechnen", "Jeder bekommt so viele Teile, wie sein Wert im Verhältnis angibt. Sein Anteil ist also die Anzahl der Teile mal ein Teil.", parts.map((p, i) => `${(C as { classes?: boolean }).classes ? "Klasse " : ""}${who[i]}: ${p} · ${fmtV(one)} = ${fmtV(p * one)}`)),
    ]), sumProbe(parts.map((p) => p * one), T)],
  };
}

// ===========================================================================
// Neue Stufen nach der Kritik (Stufenabstand zu Klasse 7)

// wdh-term-aufstellen (Stufe 3: Abnahme, Bedeutung der Variablen) --------------------------------------

const ABNAHME: { ctx: string; v: string; intro: (s: string, r: string) => string; meaning: [string, string, string]; S: number[]; R: number[]; ask: (k: number) => string; unit: string; kMax: number }[] = [
  { ctx: "kerze", v: "t", intro: (s, r) => `Eine Kerze ist ${s} cm lang. Beim Brennen wird sie jede Stunde ${r} cm kürzer.`, meaning: ["t: Brenndauer in Stunden", "t: Länge der Kerze in cm", "t: Abnahme pro Stunde in cm"], S: [20, 24, 25, 30], R: [1.5, 2, 2.5], ask: (k) => `Wie lang ist die Kerze nach ${k} Stunden?`, unit: "cm", kMax: 8 },
  { ctx: "escooter-akku", v: "k", intro: (s, r) => `Der Akku eines E-Scooters ist zu ${s} % geladen. Pro gefahrenem Kilometer sinkt die Anzeige um ${r} Prozentpunkte.`, meaning: ["k: gefahrene Strecke in km", "k: Akkustand in %", "k: Verbrauch pro km"], S: [80, 90, 100], R: [2, 2.5, 4, 5], ask: (k) => `Welchen Akkustand zeigt er nach ${k} km an?`, unit: "%", kMax: 12 },
  { ctx: "mensakarte", v: "n", intro: (s, r) => `Auf einer Mensakarte sind ${s} € Guthaben. Ein Mittagessen kostet ${r} €.`, meaning: ["n: Anzahl der Mittagessen", "n: Guthaben in €", "n: Preis eines Essens in €"], S: [30, 40, 50], R: [3.5, 4, 4.5], ask: (k) => `Wie viel Guthaben ist nach ${k} Essen noch übrig (in €)?`, unit: "€", kMax: 6 },
  { ctx: "datenvolumen", v: "d", intro: (s, r) => `Ein Handytarif hat ${s} GB Datenvolumen im Monat. Pro Tag werden ungefähr ${r} GB verbraucht.`, meaning: ["d: Anzahl der Tage", "d: restliches Datenvolumen in GB", "d: Verbrauch pro Tag in GB"], S: [10, 12, 15, 20], R: [0.4, 0.5, 0.25], ask: (k) => `Wie viel Datenvolumen ist nach ${k} Tagen noch übrig (in GB)?`, unit: "GB", kMax: 16 },
  { ctx: "wanderung", v: "t", intro: (s, r) => `Bis zur Hütte im Harz sind es noch ${s} km. Die Gruppe schafft ${r} km pro Stunde.`, meaning: ["t: Gehzeit in Stunden", "t: Reststrecke in km", "t: Geschwindigkeit in km pro Stunde"], S: [12, 14, 15, 18], R: [3, 3.5, 4], ask: (k) => `Wie weit ist es nach ${k} Stunden noch bis zur Hütte (in km)?`, unit: "km", kMax: 3 },
  { ctx: "regentonne", v: "k", intro: (s, r) => `In einer Regentonne sind ${s} ℓ Wasser. Mit jeder Gießkanne werden ${r} ℓ entnommen.`, meaning: ["k: Anzahl der Gießkannen", "k: Wassermenge in der Tonne in ℓ", "k: Inhalt einer Gießkanne in ℓ"], S: [150, 180, 200, 240], R: [8, 10, 12], ask: (k) => `Wie viel Wasser ist nach ${k} Kannen noch in der Tonne (in ℓ)?`, unit: "ℓ", kMax: 12 },
  { ctx: "tankstelle", v: "t", intro: (s, r) => `Ein Wasserspeicher im Schulgarten enthält ${s} ℓ. Die Tröpfchenbewässerung verbraucht ${r} ℓ pro Tag.`, meaning: ["t: Anzahl der Tage", "t: Wasser im Speicher in ℓ", "t: Verbrauch pro Tag in ℓ"], S: [300, 400, 500], R: [15, 20, 25], ask: (k) => `Wie viel Wasser ist nach ${k} Tagen noch im Speicher (in ℓ)?`, unit: "ℓ", kMax: 10 },
];

function termAufstellen3(_level: Level, rng: Rng): Draft {
  const c0 = pick(rng, ABNAHME);
  const c = { ...c0, v: "x", meaning: c0.meaning.map((m2) => "x" + m2.slice(1)) as [string, string, string] };
  const S = pick(rng, c.S), R = pick(rng, c.R);
  const k = randInt(rng, 2, Math.min(c.kMax, Math.floor(S / R) - 1));
  const val2 = Math.round((S - R * k) * 100) / 100;
  const term = pt([mo(Q(S)), mo(Q(Math.round(-R * 100), 100), c.v)]);
  return {
    context: "abnahme: " + c.ctx,
    intro: [text(c.intro(dec(S), dec(R)))],
    steps: [
      withWorked(step(`Wofür steht die Variable ${c.v} sinnvollerweise?`, [choice(rng, c.meaning[0], c.meaning.slice(1))], `Im Text stehen ${dec(S)} und ${dec(R)}: Welche Größe kann man frei wählen?`, c.meaning[0]), [
        W("Frei wählbare Größe finden", `Die Variable ${c.v} steht für die Größe, die man sich frei aussuchen kann. Alles andere in der Aufgabe hängt davon ab.`, [c.meaning[0]]),
        W("Abhängige Größe prüfen", `Der Rest ändert sich mit ${c.v}: Zu jedem Wert von ${c.v} gehört genau ein Wert für „${c.meaning[1].slice(3)}“. Umgekehrt wäre ${c.v} nicht frei wählbar.`),
      ]),
      withWorked({ ...step(`Stelle einen Term auf (${c.meaning[0].replace(": ", " = ")}).`, [text("Term: ", tg(term, { vars: [c.v], width: 10, mistakes: [
        { term: pt([mo(Q(S)), mo(Q(Math.round(R * 100), 100), c.v)]), message: "Die Menge nimmt ab – also wird subtrahiert." },
        { term: pt([mo(Q(Math.round(R * 100), 100), c.v), mo(Q(-S))]), message: `Du beginnst mit ${dec(S)} und ziehst dann ab.` },
        { term: pt([mo(Q(S - R))]) + c.v, message: `Der Startwert ${dec(S)} steht einmal da, abgezogen wird ${dec(R)} · ${c.v}.` },
      ] }))], `Im Text stehen ${dec(S)} und ${dec(R)}: Womit beginnst du, was wird je ${c.v} weniger?`, `${dec(S)} − ${dec(R)} · ${c.v}`), hintRetry: `Eine Einheit: ${dec(S)} − ${dec(R)} = ${dec(S - R)} ${c.unit}. Dann jedes Mal ${dec(R)} ${c.unit} weniger.` }, [
        W("Startwert", `Am Anfang steht ${dec(S)} ${c.unit}. Dieser Wert bleibt als Zahl im Term stehen.`, [dec(S)]),
        W("Änderung pro Einheit", `Bei jeder Einheit von ${c.v} verändert sich der Wert um ${dec(R)} ${c.unit}. Nach ${c.v} Einheiten sind es ${dec(R)} · ${c.v}.`, [`${dec(R)} · ${c.v}`]),
        W("Abnahme: abziehen", "Der Wert wird kleiner, also wird die Änderung vom Startwert abgezogen.", [`${dec(S)} − ${dec(R)} · ${c.v}`]),
      ]),
      withWorked({ ...step(c.ask(k), [text("Antwort: ", num(val2, { width: 5, decimal: true }), ` ${c.unit}`)], `Setze ${c.v} = ${k} in deinen Term ein.`, `${dec(S)} − ${dec(R)} · ${k} = ${dec(val2)}`), hintRetry: `Setze ${c.v} = ${k} ein: ${dec(R)} · ${k}${R * k === val2 ? "" : ` = ${dec(R * k)}`}. Ziehe das von ${dec(S)} ab.` }, evalLines(`${dec(S)} − ${dec(R)} · ${k}`, `${c.v} = ${k} einsetzen`, `Ich ersetze ${c.v} durch ${k}. Dann rechne ich: erst Malnehmen, dann Abziehen.`)),
    ],
  };
}

/** Lösungsweg: Zahlen von −4 bis 4 in eine Gleichung einsetzen und die Lösungen finden */
function einsetzenAlleLines(show: string): WorkedLine[] {
  const [l, r] = show.split(" = ");
  const v = /[a-z]/.exec(show)?.[0] ?? "x";
  const pl = parseTerm(l), pr = parseTerm(r);
  if (!pl.ok || !pr.ok) return [];
  const rows = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => ({ x, lv: evaluateTerm(pl.node, { [v]: x }), rv: evaluateTerm(pr.node, { [v]: x }) })).map((q) => ({ ...q, ok: Math.abs(q.lv - q.rv) < 1e-9 }));
  const good = rows.filter((q) => q.ok);
  const bad = rows.find((q) => !q.ok);
  const lines: WorkedLine[] = [
    W("Zahlen nacheinander einsetzen", `Ich setze jede Zahl von −4 bis 4 für ${v} ein, berechne die linke und die rechte Seite und vergleiche. Gleiche Werte bedeuten: wahre Aussage, also eine Lösung.`, rows.map((q) => `${v} = ${dec(q.x)}: ${dec(q.lv)} ${q.ok ? "=" : "≠"} ${dec(q.rv)}${q.ok ? "  ✓" : ""}`)),
  ];
  if (good[0]) lines.push(W(`Genau nachgerechnet: ${v} = ${dec(good[0].x)}`, `Ich zeige für die erste Lösung die ganze Rechnung. Negative Zahlen kommen dabei in Klammern.`, [chainStr(substVars(l, { [v]: good[0].x })), chainStr(substVars(r, { [v]: good[0].x })), `${dec(good[0].lv)} = ${dec(good[0].rv)}: wahre Aussage`]));
  if (bad) lines.push(W(`Gegenprobe: ${v} = ${dec(bad.x)}`, "Zum Vergleich eine Zahl, die keine Lösung ist: Die beiden Seiten haben verschiedene Werte.", [chainStr(substVars(l, { [v]: bad.x })), chainStr(substVars(r, { [v]: bad.x })), `${dec(bad.lv)} ≠ ${dec(bad.rv)}: falsche Aussage`]));
  lines.push(W("Lösungen sammeln", good.length ? `Wahre Aussagen ergeben ${good.map((q) => dec(q.x)).join(" und ")}. Das sind alle Lösungen aus −4 … 4.` : "Keine der Zahlen ergibt eine wahre Aussage. In diesem Bereich gibt es keine Lösung."));
  return lines;
}

/** Klasse-7-Stufen „Lösung prüfen“: Stufe 1 (eine Zahl einsetzen) und Stufe 3 (alle Zahlen von −4 bis 4) */
const loesungPruefenW = (d: Draft): WorkedLine[][] => {
  const ins = d.steps[0].instruction;
  const m1 = /^Prüfe, ob (\w) = (.+?) eine Lösung der Gleichung (.+) ist\.$/.exec(ins);
  if (m1) {
    const [, v, x, eq] = m1;
    const [l, r] = eq.split(" = ");
    const xn = Number(x.replace("−", "-").replace(",", "."));
    const ev = (t: string) => evalSteps(substVars(t, { [v]: xn }))?.result;
    const lv = ev(l), rv = ev(r);
    const same = lv && rv && lv.n === rv.n && lv.d === rv.d;
    return [[
      W("Linke Seite berechnen", `Ich setze ${x} für ${v} ein und rechne mit Punkt vor Strich.`, [valStr(l, { [v]: xn })]),
      W("Rechte Seite berechnen", `Dieselbe Zahl setze ich auch rechts ein.${/[a-z]/.test(r) ? "" : " Rechts steht schon eine Zahl."}`, [valStr(r, { [v]: xn })]),
      W("Vergleichen", same ? `Beide Seiten haben denselben Wert (${lv ? numS(lv) : ""}): wahre Aussage. ${v} = ${x} ist eine Lösung.` : `Die Seiten haben verschiedene Werte (${lv ? numS(lv) : ""} und ${rv ? numS(rv) : ""}): falsche Aussage. ${v} = ${x} ist keine Lösung.`),
    ]];
  }
  const m3 = /Gleichung (.+)\? (Wähle|Gib)/.exec(ins);
  return m3 ? [einsetzenAlleLines(m3[1])] : [];
};

// wdh-gleichung-einsetzen (Stufe 3: alle Lösungen aus −4 … 4 als Lösungsmenge) ------------------------------

function einsetzen3(_level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a", "y"]);
  const fac = (r: number) => (r === 0 ? v : `(${v} ${r < 0 ? "+" : "−"} ${Math.abs(r)})`);
  const r = retry(() => {
    const kind = randInt(rng, 0, 6);
    const opts = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    let show: string, f: (x: number) => boolean;
    if (kind === 0) { const s2 = randInt(rng, 1, 4); show = `${v}² = ${s2 * s2}`; f = (x) => x * x === s2 * s2; }
    else if (kind === 1) { const s2 = randInt(rng, 1, 4); show = `${v}² = −${s2 * s2}`; f = () => false; }
    else if (kind === 2) { const [p, q, t] = sample(rng, opts, 3); show = `${fac(p)} · ${fac(q)} · ${fac(t)} = 0`; f = (x) => (x - p) * (x - q) * (x - t) === 0; }
    else if (kind === 3) { const p = pick(rng, opts); show = `${fac(p)}² = 0`; f = (x) => x === p; }
    else if (kind === 4) { const [p, q] = sample(rng, opts, 2); show = `${fac(p)} · ${fac(q)} = 0`; f = (x) => (x - p) * (x - q) === 0; }
    else if (kind === 5) { const k = randInt(rng, 1, 3); show = `${v}² + ${k * k} = 0`; f = () => false; }
    else { const s2 = randInt(rng, -4, 4), a = randInt(rng, 2, 5), b = nz(rng, -6, 6), c = randInt(rng, 1, a - 1); const d = (a - c) * s2 + b; show = eqS({ l: [mo(a, v), mo(b)], r: [mo(c, v), mo(d)] }); f = (x) => a * x + b === c * x + d; }
    const ok = opts.filter(f);
    return { show, ok };
  });
  return {
    steps: [withWorked(step(
      `Welche ganzen Zahlen von −4 bis 4 sind Lösungen der Gleichung ${r.show}? Gib alle an.`,
      [{ t: "solset", answer: r.ok, fields: 3, signed: true, allLabel: false }],
      `Setze die Zahlen von −4 bis 4 in ${r.show} ein. Bei welchen stimmen beide Seiten überein?`,
      r.ok.length ? `Lösungen: ${r.ok.map((x) => dec(x)).join("; ")}` : "Keine Zahl erfüllt die Gleichung (ein Quadrat ist nie negativ): L = { }",
    ), einsetzenAlleLines(r.show))],
  };
}

// wdh-gleichung-zahlenraetsel (Stufe 3: Variable auf beiden Seiten, Gleichungslücke „Modell“) --------------

function zahlenraetsel3(_level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const r = retry(() => {
    const x = randInt(rng, 2, 16);
    const [k1, k2] = [randInt(rng, 3, 9), randInt(rng, 2, 8)];
    if (k1 <= k2) return null;
    const kind = randInt(rng, 0, 4);
    if (kind === 0) { const n = (k1 - k2) * x; return { say: `Das ${FACH[k1]} meiner Zahl ist um ${n} größer als ihr ${FACH[k2]}s.`, ans: `${k1}x=${k2}x+${n}`, mis: [{ equation: `${k1}x=${k2}x-${n}`, message: `„Um ${n} größer als …“: Zum ${FACH[k2]}n kommt ${n} dazu.` }], x }; }
    if (kind === 1) { const n = (k1 - k2) * x; return { say: `Das ${FACH[k2]} meiner Zahl ist um ${n} kleiner als ihr ${FACH[k1]}s.`, ans: `${k2}x=${k1}x-${n}`, mis: [{ equation: `${k2}x=${k1}x+${n}`, message: `„Um ${n} kleiner als …“: Vom ${FACH[k1]}n wird ${n} abgezogen.` }], x }; }
    if (kind === 2) { const n1 = randInt(rng, 2, 20), n2 = (k1 - k2) * x - n1; if (n2 <= 0) return null; return { say: `Subtrahiere ich ${n1} vom ${FACH[k1]}n meiner Zahl, erhalte ich dasselbe, wie wenn ich zum ${FACH[k2]}n ${n2} addiere.`, ans: `${k1}x-${n1}=${k2}x+${n2}`, mis: [{ equation: `${n1}-${k1}x=${k2}x+${n2}`, message: `Vom ${FACH[k1]}n wird ${n1} subtrahiert – das ${FACH[k1]} steht vorn.` }], x }; }
    if (kind === 3) { const n = (k2 + 1) * x; return { say: `Ziehe ich meine Zahl von ${n} ab, erhalte ich das ${FACH[k2]} meiner Zahl.`, ans: `${n}-x=${k2}x`, mis: [{ equation: `x-${n}=${k2}x`, message: `Die Zahl wird VON ${n} abgezogen: ${n} − x.` }], x }; }
    const n1 = randInt(rng, 1, 9), m = randInt(rng, 2, 4);
    const c2 = k2 * (x + n1) - m * x;
    if (c2 <= 0 || m === k2) return null;
    return { say: `Das ${FACH[k2]} der um ${n1} vergrößerten Zahl ist so groß wie das ${FACH[m]} meiner Zahl, vermehrt um ${c2}.`, ans: `${k2}(x+${n1})=${m}x+${c2}`, mis: [{ equation: `${k2}x+${n1}=${m}x+${c2}`, message: "Vervielfacht wird die vergrößerte Zahl – setze eine Klammer." }], x };
  });
  const [lhs, rhs] = r.ans.split("=");
  const firstNum = (r.say.match(/\d+(?:[.,]\d+)?/) ?? ["1"])[0];
  const eqShow = r.ans.replace(/-/g, " − ").replace(/\+/g, " + ").replace(/=/g, " = ");
  const zEq = eqFromString(eqShow, "x");
  const zCmd = zEq ? solveCmdsLeft(zEq, "x")[0] : undefined;
  return {
    intro: [text(`${name}: „Ich denke mir eine Zahl. ${r.say}“`)],
    steps: [
      step("Stelle eine Gleichung auf. Die gedachte Zahl heißt x.", [text(tg0(r.ans, r.mis))], `Im Text steht die Zahl ${firstNum}: Welcher Satzteil wird zum Gleichheitszeichen?`, r.ans.replace(/-/g, " − ").replace(/\+/g, " + ").replace(/=/g, " = ")),
      { ...step("Löse die Gleichung.", [eqChain(r.ans.replace(/-/g, " − ").replace(/\+/g, " + ").replace(/=/g, " = "), 3, [text("x = ", num(r.x, { width: 3 }))])], `In ${eqShow}: Welche Seite hat mehr x-Glieder, und wohin bringst du sie?`, `x = ${r.x}`), ...(zCmd ? { hintRetry: cmdSentence(zCmd) } : {}) },
      probeStep({ l: parseSide(lhs, "x"), r: parseSide(rhs, "x") }, "x", Q(r.x)),
    ],
  };
}

// wdh-gleichung-sonderfall-fehler (eigene Fassung mit Lösungsmengen-Feld) ---------------------------------

function sonderfallFehler(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["x", "x", "a"]);
  const name = pick(rng, NAMES);
  const cmdX = (a: number) => cmdS(cmdT(a > 0 ? "−" : "+", [mo(Math.abs(a), v)]));
  const kinds = level === 1 ? ["trueWrongL", "falseWrongL", "ok"] : level === 2 ? ["times0", "times0", "trueWrongL", "falseWrongL", "ok"] : ["divX", "divX", "square", "okDiv", "numOk", "signDiv", "signDiv", "negOk"];
  const kind = pick(rng, kinds);
  let lines: string[], err: number, answer: number[] | "all", why: string;
  if (kind === "trueWrongL" || (kind === "ok" && coin(rng))) {
    const { L } = fallPolys(rng, 2, v);
    const a = val(coef(L, v)), b = val(cst(L));
    const shownL = kind === "ok" ? "L = ℚ" : pick(rng, ["L = { }", "L = {0}", `L = {${dec(b)}}`]);
    lines = [`${ps(L)} = ${ps(coin(rng) ? [...L].reverse() : L)}   ${cmdX(a)}`, `${dec(b)} = ${dec(b)}`, shownL];
    err = kind === "ok" ? -1 : 1; answer = "all";
    why = kind === "ok" ? "Alles richtig: Eine wahre Aussage bedeutet, dass jede Zahl eine Lösung ist." : `${dec(b)} = ${dec(b)} ist eine wahre Aussage – für jede Zahl. Also L = ℚ.`;
  } else if (kind === "falseWrongL" || kind === "ok") {
    const { L, R } = fallPolys(rng, 0, v);
    const a = val(coef(L, v));
    lines = [`${ps(L)} = ${ps(R)}   ${cmdX(a)}`, `${qs(cst(L))} = ${qs(cst(R))}`, kind === "ok" ? "L = { }" : pick(rng, ["L = ℚ", "L = {0}"])];
    err = kind === "ok" ? -1 : 1; answer = [];
    why = kind === "ok" ? "Alles richtig: Eine falsche Aussage bedeutet, dass es keine Lösung gibt." : `${qs(cst(L))} = ${qs(cst(R))} ist eine falsche Aussage. Keine Zahl ist Lösung: L = { }.`;
  } else if (kind === "times0") {
    const fall: Fall = coin(rng, 0.6) ? 0 : 1;
    const r = fallPolys(rng, fall, v);
    const pre = coin(rng);
    const a = val(coef(r.R, v));
    const e1 = pre ? eqApply({ l: r.L, r: r.R }, cmdT(a > 0 ? "−" : "+", [mo(Math.abs(a), v)])) : { l: r.L, r: r.R };
    lines = pre ? [`${ps(r.L)} = ${ps(r.R)}   ${cmdX(a)}`, `${eqS(e1)}   | · 0`, "0 = 0", "L = ℚ"] : [`${ps(r.L)} = ${ps(r.R)}   | · 0`, "0 = 0", "L = ℚ"];
    err = pre ? 1 : 0;
    answer = fall === 0 ? [] : [val(r.x!)];
    why = "Mit 0 multiplizieren ist keine Äquivalenzumformung: Danach steht immer 0 = 0 da, egal wie die Gleichung aussah.";
  } else if (kind === "signDiv" || kind === "negOk" || (kind === "numOk" && coin(rng, 0.4))) {
    const wrongSign = kind === "signDiv";
    // gezielt: am Ende wird durch eine negative Zahl geteilt, das Vorzeichen des Ergebnisses ist falsch
    const r = retry(() => {
      const k = -randInt(rng, 2, 9), x = nz(rng, -9, 9), b = nz(rng, -15, 15), c = coin(rng) ? nz(rng, 1, 6) : 0;
      if (c === k) return null;
      return { k, x, b, c, d: (k - c) * x + b };
    });
    const e0: Eq = { l: [mo(r.k, v), mo(r.b)], r: r.c ? [mo(r.c, v), mo(r.d)] : [mo(r.d)] };
    const cmds: Cmd[] = [...(r.c ? [cmdT("−", [mo(r.c, v)])] : []), cmdN(r.b > 0 ? "−" : "+", Math.abs(r.b)), cmdN(":", r.k - r.c)];
    const eqs: Eq[] = [e0];
    for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
    lines = eqs.map((q, i) => `${eqS(q)}${i < cmds.length ? `   ${cmdS(cmds[i])}` : ""}`);
    lines[lines.length - 1] = `${v} = ${dec(wrongSign ? -r.x : r.x)}`;
    lines.push(`L = {${dec(wrongSign ? -r.x : r.x)}}`);
    err = wrongSign ? cmds.length - 1 : -1;
    why = wrongSign ? `Beim Teilen durch ${pn(r.k - r.c)} ändert sich das Vorzeichen: ${dec((r.k - r.c) * r.x)} : ${pn(r.k - r.c)} = ${dec(r.x)}.` : `Alles richtig: ${dec((r.k - r.c) * r.x)} : ${pn(r.k - r.c)} = ${dec(r.x)}, und die Lösungsmenge passt.`;
    answer = [r.x];
  } else if (kind === "numOk") {
    const r = fallPolys(rng, 1, v);
    const e: Eq = { l: r.L, r: r.R };
    const cmds = solveCmds(e, v);
    const eqs: Eq[] = [e];
    for (const c of cmds) eqs.push(eqApply(eqs[eqs.length - 1], c));
    const x = val(r.x!);
    lines = eqs.map((q, i) => `${eqS(q)}${i < cmds.length ? `   ${cmdS(cmds[i])}` : ""}`);
    lines.push(`L = {${dec(x)}}`); err = -1; why = "Alles richtig: Jede Umformung ist erlaubt, und die Lösungsmenge passt.";
    answer = [x];
  } else if (kind === "divX" || kind === "okDiv") {
    const k = nz(rng, -9, 9);
    const m = retry(() => { const z = nz(rng, -9, 9); return Math.abs(z - k) >= 2 ? z : null; });
    const d = coin(rng) ? nz(rng, -12, 12) : 0;
    const start = d ? `${ps([mo(k, v), mo(d)])} = ${ps([mo(m, v), mo(d)])}` : `${ps([mo(k, v)])} = ${ps([mo(m, v)])}`;
    const pre = d ? [`${start}   ${cmdS(cmdN(d > 0 ? "−" : "+", Math.abs(d)))}`] : [];
    const base = `${ps([mo(k, v)])} = ${ps([mo(m, v)])}`;
    if (kind === "okDiv") {
      lines = [...pre, `${base}   ${cmdX(m)}`, `${ps([mo(k - m, v)])} = 0   | : ${pn(k - m)}`, `${v} = 0`, "L = {0}"];
      err = -1; why = `Alles richtig: Hier wird durch die Zahl ${pn(k - m)} geteilt, nicht durch ${v}.`;
    } else {
      lines = [...pre, `${base}   | : ${v}`, `${dec(k)} = ${dec(m)}`, "L = { }"];
      err = pre.length; why = `Durch ${v} teilen ist nicht erlaubt, weil ${v} = 0 sein könnte. Für ${v} = 0 steht in Zeile ${pre.length + 1} die wahre Aussage 0 = 0 – die Lösung 0 geht beim Teilen verloren: L = {0}.`;
    }
    answer = [0];
  } else {
    const k = nz(rng, -6, 9);
    lines = [`${v}² = ${ps([mo(k, v)])}   | : ${v}`, `${v} = ${dec(k)}`, `L = {${dec(k)}}`];
    err = 0; answer = [0, k];
    why = `Durch ${v} teilen ist nicht erlaubt, weil ${v} = 0 sein könnte. 0 ist auch eine Lösung: 0² = ${dec(k)} · 0. Also L = {0; ${dec(k)}}.`;
  }
  const cmdPart = (line: string) => (line.includes("   ") ? line.slice(line.indexOf("   ")).trim() : "");
  const w1: WorkedLine[] = lines.slice(0, -1).map((l, i): WorkedLine => {
    const next = lines[i + 1];
    const bad = i === err;
    const cmd = cmdPart(l);
    const concl = next.startsWith("L =");
    return W(`Zeile ${i + 1} → Zeile ${i + 2}`, bad ? why : concl ? `Aus der Aussage in Zeile ${i + 1} folgt die Lösungsmenge: Das passt.` : cmd ? `Die Umformung ${cmd.startsWith("|") ? `„${cmd}“` : cmd} wird auf beiden Seiten ausgeführt und stimmt.` : "Das stimmt.", [l.replace(/\s{3,}/, "   "), next.replace(/\s{3,}.*$/, "")]);
  });
  const eq0 = lines[0].split("   ")[0];
  const e0 = eqFromString(lines[0].split("   ")[0].replace(/\s*\|.*$/, ""), v);
  const sq = kind === "square";
  const kSq = sq ? Number(/= (−?[\d,]+)\s/.exec(lines[0].replace(/²/g, ""))?.[1]?.replace("−", "-").replace(",", ".")) : 0;
  const w2: WorkedLine[] = sq
    ? [
      W("Alles auf eine Seite", `Ich bringe alles auf eine Seite, ohne durch ${v} zu teilen.`, [`${v}² = ${kv(kSq, v)}   | ${kSq > 0 ? "−" : "+"} ${kv(Math.abs(kSq), v)}`, `${v}² ${kSq > 0 ? "−" : "+"} ${kv(Math.abs(kSq), v)} = 0`]),
      W(`${v} ausklammern`, `Beide Glieder enthalten ${v}.`, [`${v} · (${v} ${kSq > 0 ? "−" : "+"} ${dec(Math.abs(kSq))}) = 0`]),
      W("Produkt gleich 0", "Ein Produkt ist 0, wenn einer der Faktoren 0 ist.", [`${v} = 0`, `${v} ${kSq > 0 ? "−" : "+"} ${dec(Math.abs(kSq))} = 0  →  ${v} = ${dec(kSq)}`]),
      W("Lösungsmenge", `Beide Zahlen sind Lösungen: L = {0; ${dec(kSq)}}.`),
    ]
    : e0 ? loesungsmengeLines(e0, v) : [W("Gleichung lösen", "Ich löse die erste Gleichung nur mit erlaubten Umformungen.")];
  const opts0 = [...lines.slice(0, -1).map((_, i) => `von Zeile ${i + 1} zu Zeile ${i + 2}`), "Alles richtig"];
  const ansIdx0 = err < 0 ? opts0.length - 1 : err;
  const order = shuffle(rng, opts0.map((_, i) => i));
  const opts = order.map((i) => opts0[i]);
  const ansIdx = order.indexOf(ansIdx0);
  return {
    intro: [text(`${name} löst eine Gleichung:`), ...lines.map((l, i) => text(`(${i + 1})   ${l}`))],
    steps: [
      withWorked(step("Welcher Schritt ist falsch?", [{ t: "choice", options: opts, answer: [ansIdx] }], level === 3 ? (["divX", "square", "okDiv"].includes(kind) ? `Rechne jede Zeile ab ${eq0} nach. Ist jede Umformung für jede Zahl erlaubt?` : `Rechne jede Zeile ab ${eq0} nach. Stimmen Rechenzeichen, Vorzeichen und die Lösungsmenge?`) : `Rechne jede Zeile ab ${eq0} nach. Ist jede Umformung erlaubt, und passt die Lösungsmenge zur letzten Zeile?`, why), [...w1, W("Ergebnis", err < 0 ? "Alle Schritte sind erlaubt und stimmen. Es ist alles richtig." : `Falsch ist der Schritt von Zeile ${err + 1} zu Zeile ${err + 2}.`)]),
      // ohne Fehler steht die Lösungsmenge schon da: nichts mehr selbst angeben
      ...(err < 0 ? [] : [withWorked(step("Gib die richtige Lösungsmenge der ersten Gleichung an.", [{ t: "solset", answer, fields: 2, signed: true, allLabel: "L = ℚ" }], `Löse ${eq0} nur mit erlaubten Umformungen.`, answer === "all" ? "L = ℚ" : answer.length ? `L = {${answer.map((x) => dec(x)).join("; ")}}` : "L = { }"), w2)]),
    ],
  };
}

/** Wert der linken Seite einer Gleichung „a + bx = c“ für eine Zahl, mit Rechnung (Dezimalkomma, Punkt vor Strich) */
function leftValueLine(eq: string, v: string, x: number, mark: string): string {
  const left = eq.split(" = ")[0];
  const sub2 = substVars(left, { [v]: x });
  const ev = evalSteps(sub2);
  return `${v} = ${dec(x)}: ${sub2}${ev ? ` = ${numS(ev.result)}` : ""}${mark ? "  " + mark : ""}`;
}

/** Klasse-7-„Lösung deuten“ (Stufe 2: runden oder nicht sinnvoll; Stufe 3: Lösung und Behauptung) */
const deutenW = (d: Draft): WorkedLine[][] => {
  const intro = plainOf(d.intro?.[1] ?? "");
  const m1 = /Gleichung: \$?(.+?)\$?, Lösung: x = (.+?)\s*$/.exec(intro.replace(/\s+/g, " ").trim());
  return d.steps.map((st) => {
    if (/^Wie gehst du mit der Lösung um/.test(st.instruction)) {
      const sel2 = gapsIn(st.content).find((g) => g.gap === "select") as { options: string[]; answer: number } | undefined;
      const choice = sel2 ? sel2.options[sel2.answer] : "";
      return [
        W("Lösung und Frage zusammen sehen", m1 ? `Die Gleichung ${m1[1]} hat die Lösung x = ${m1[2]}. Ich frage mich, ob diese Zahl zur Frage im Text passt: Was wird gezählt, und was soll gesucht sein?` : "Ich prüfe, ob die Lösung der Gleichung zur Frage im Text passt.", m1 ? [`${m1[1]}`, `x = ${m1[2]}`] : []),
        W(`Entscheidung: Die Lösung ${choice}`, st.explanation, []),
      ];
    }
    if (/^Beantworte die Frage/.test(st.instruction)) {
      const g = gapsIn(st.content).find((q) => q.gap === "number") as { answer: number } | undefined;
      return [
        W("Zahl runden, wie entschieden", `Ich runde die Lösung ${m1 ? "x = " + m1[2] : ""} so, wie ich es gerade entschieden habe, und beantworte damit die Frage.`, [`${m1 ? "x = " + m1[2] + "  →  " : ""}${g ? dec(g.answer) : ""}`]),
        W("Antwort prüfen", st.explanation.replace(/^(\d+)/, "Die Antwort lautet $1"), []),
      ];
    }
    if (/^Warum ist die Lösung nicht sinnvoll/.test(st.instruction)) {
      return [
        W("Bedeutung der Lösung prüfen", `Ich setze die Lösung ${m1 ? "x = " + m1[2] : ""} in die Situation ein und frage: Was bedeutet diese Zahl hier?`, m1 ? [`x = ${m1[2]}`] : []),
        W("Begründung", st.explanation),
      ];
    }
    const mEq = /^Löse die Gleichung \$(.+?)\$/.exec(st.instruction);
    if (mEq) {
      const e = eqFromString(mEq[1].replace(/\s*=\s*/, " = "), "x");
      return [...(e ? solveLines(e, "x", "dec", false) : [W("Gleichung lösen", `Ich löse ${mEq[1]}.`, [mEq[1]])]), W("Einheit beachten", "Das Ergebnis ist eine Zahl mit der Einheit aus dem Text. Bei der Antwort muss ich sie wieder dazuschreiben.")];
    }
    if (/^Hat .+ recht/.test(st.instruction)) {
      return [
        W("Lösung mit Behauptung vergleichen", "Ich vergleiche die berechnete Lösung mit der Zahl in der Behauptung. Beide müssen in derselben Einheit stehen, sonst muss ich erst umrechnen.", []),
        W("Urteil", st.explanation),
      ];
    }
    return [];
  });
};

// wdh-modell-deuten (Stufe 3: Gleichung lösen, runden, antworten) -------------------------------------------

function modellDeuten3(_level: Level, rng: Rng): Draft {
  const r = retry(() => {
    const k = randInt(rng, 0, 5);
    if (k === 0) { const bus = pick(rng, [380, 420, 450, 480]), e = pick(rng, [11, 12, 13, 14]), B = pick(rng, [700, 750, 800, 850]); const x = (B - bus) / e; return { ctx: "klassenfahrt", intro: `Für einen Ausflug stehen ${B} € zur Verfügung. Der Bus kostet ${bus} €, dazu kommen ${e} € Eintritt pro Person.`, ask: "Wie viele Personen können höchstens mitfahren?", eq: `${bus} + ${e}x = ${B}`, x, up: false, unit: "Personen", say: (n: number) => `Es können ${n} Personen mitfahren.` }; }
    if (k === 1) { const g = pick(rng, [15, 20, 25]), p = pick(rng, [0.23, 0.25, 0.29, 0.19]), u = 1; const x = (g - u) / p; return { ctx: "escooter", intro: `Auf Linas Scooter-Konto sind ${g} € Guthaben. Jede Fahrt kostet 1 € Entsperrgebühr, dazu ${euro(p)} pro Minute. Lina will eine lange Tour fahren.`, ask: "Wie viele volle Minuten kann sie höchstens fahren?", eq: `1 + ${dec(p)}x = ${g}`, x, up: false, unit: "Minuten", say: (n: number) => `Lina kann ${n} Minuten fahren.` }; }
    if (k === 2) { const s0 = pick(rng, [5, 8, 10]), per = pick(rng, [1.5, 2.5, 3]), goal = pick(rng, [40, 50, 60]); const x = (goal - s0) / per; return { ctx: "sponsorenlauf", intro: `Beim Sponsorenlauf zahlt Jonas’ Patentante ${s0} € fest und ${euro(per)} pro Runde. Jonas möchte mindestens ${goal} € erlaufen.`, ask: "Wie viele Runden muss er mindestens laufen?", eq: `${s0} + ${dec(per)}x = ${goal}`, x, up: true, unit: "Runden", say: (n: number) => `${n} Runden reichen.` }; }
    if (k === 3) { const V = pick(rng, [50, 60, 80]), s0 = pick(rng, [8, 12, 15]), c = pick(rng, [7, 9, 11]); const x = (V - s0) / c; return { ctx: "wassertank", intro: `Ein Wassertank fasst ${V} ℓ. Es sind schon ${s0} ℓ darin. Mit einer Gießkanne werden je ${c} ℓ nachgefüllt.`, ask: "Wie viele Kannen braucht man mindestens, bis der Tank voll ist?", eq: `${s0} + ${c}x = ${V}`, x, up: true, unit: "Kannen", say: (n: number) => `${n} Kannen reichen.` }; }
    if (k === 4) { const n = randInt(rng, 60, 140), g = pick(rng, [12, 14, 16]), pre = pick(rng, [2, 3, 4]); const x = (n - pre * g) / g; return { ctx: "tische", intro: `Zum Schulfest kommen ${n} Gäste. ${pre} lange Tische mit je ${g} Plätzen stehen schon. Weitere Tische haben auch je ${g} Plätze.`, ask: "Wie viele weitere Tische braucht man mindestens?", eq: `${pre * g} + ${g}x = ${n}`, x, up: true, unit: "Tische", say: (n: number) => `${n} weitere Tische reichen.` }; }
    const kasse = pick(rng, [60, 75, 90]), fix = pick(rng, [8, 10, 12]), p = pick(rng, [3.5, 4.5, 5.5]); const x = (kasse - fix) / p;
    return { ctx: "pizza", intro: `Die Klasse hat ${kasse} € für eine Pizza-Party. Die Lieferung kostet ${fix} €, jede Pizza ${euro(p)}.`, ask: "Wie viele Pizzen kann sie höchstens bestellen?", eq: `${fix} + ${dec(p)}x = ${kasse}`, x, up: false, unit: "Pizzen", say: (n: number) => `${n} Pizzen reichen.` };
  });
  if (Number.isInteger(Math.round(r.x * 1e6) / 1e6) || r.x <= 1) return modellDeuten3(_level, rng);
  const ans = r.up ? Math.ceil(r.x) : Math.floor(r.x);
  const round2 = dec(Math.round(r.x * 100) / 100);
  const claim = coin(rng) ? ans : r.up ? ans - 1 : ans + 1;
  const claimOk = claim === ans;
  const dEq = eqFromString(r.eq, "x");
  const dCmd = dEq ? solveCmdsLeft(dEq, "x")[0] : undefined;
  return {
    context: "deuten3: " + r.ctx,
    intro: [text(r.intro)],
    steps: [
      withWorked({ ...step(`Löse die Gleichung ${r.eq}. Runde auf Hundertstel.`, [text("x = ", num(r.x, { decimal: true, width: 6, round: 2 }))], `In ${r.eq}: Welche Zahl bringst du zuerst auf die andere Seite?`, `x = ${round2} (gerundet)`), ...(dCmd ? { hintRetry: cmdSentence(dCmd) } : {}) }, (() => {
        const e = eqFromString(r.eq, "x");
        const lines = e ? solveLines(e, "x", "dec", false).slice(0, -1) : [W("Gleichung lösen", `Ich löse ${r.eq}.`, [r.eq])];
        return [...lines, W("Auf Hundertstel runden", `Ich rechne mit dem genauen Wert und runde erst am Schluss: Die dritte Stelle nach dem Komma entscheidet über Auf- oder Abrunden.`, [`x = ${dec(Math.floor(r.x * 10000) / 10000)}… ≈ ${round2}`])];
      })()),
      withWorked(step("Wie gehst du mit der Lösung um?", [text("Die Lösung ", sel(["muss man aufrunden", "muss man abrunden", "ist hier nicht sinnvoll"], r.up ? 0 : 1), ".")], r.up ? `In Schritt 1 ist die Lösung keine ganze Zahl: Rundest du bei ${r.unit} auf?` : `In Schritt 1 ist die Lösung keine ganze Zahl: Rundest du bei ${r.unit} ab?`, r.up ? `${Math.floor(r.x)} reichen nicht, also aufrunden.` : `Für ${Math.ceil(r.x)} reicht es nicht mehr, also abrunden.`), [
        W("Frage lesen", `Gefragt ist: ${r.ask} Es zählen nur ganze ${r.unit}.`),
        W(r.up ? "Abrunden prüfen" : "Aufrunden prüfen", r.up ? `Es soll mindestens genug sein. Ich teste die abgerundete Zahl ${Math.floor(r.x)}.` : `Es soll höchstens so viel sein, wie das Geld reicht. Ich teste die aufgerundete Zahl ${Math.ceil(r.x)}.`, [leftValueLine(r.eq, "x", r.up ? Math.floor(r.x) : Math.ceil(r.x), r.up ? `< ${r.eq.split(" = ")[1]} reicht nicht` : `> ${r.eq.split(" = ")[1]} reicht nicht`)]),
        W("Entscheidung", r.up ? `Mit ${Math.floor(r.x)} reicht es nicht. Also muss ich aufrunden.` : `Mit ${Math.ceil(r.x)} reicht es nicht mehr. Also muss ich abrunden.`),
      ]),
      withWorked(step(r.ask, [text("Antwort: ", num(ans, { width: 3, mistakes: [{ value: r.up ? Math.floor(r.x) : Math.ceil(r.x), message: r.up ? "Dann reicht es noch nicht." : "Dafür reicht es nicht mehr." }] }), ` ${r.unit}`)], `Nach Schritt 1: Wie viele ganze ${r.unit} sind es?`, `${ans} ${r.unit}`), [
        W("Gerundet antworten", `x = ${round2} wird ${r.up ? "aufgerundet" : "abgerundet"} auf die ganze Zahl.`, [`${round2} → ${ans}`]),
        W("Kontrolle", `Mit ${ans} ${r.unit} ${r.up ? "reicht es" : "reicht das Geld"}.`, [leftValueLine(r.eq, "x", ans, r.up ? `≥ ${r.eq.split(" = ")[1]}` : `≤ ${r.eq.split(" = ")[1]}`)]),
      ]),
      withWorked(step(`Ben sagt: „${r.say(claim)}“ Beurteile die Aussage.`, [text("Die Aussage ", sel(["stimmt", "stimmt nicht"], claimOk ? 0 : 1), ".")], `In Bens Aussage steht ${claim} ${r.unit}: Reicht diese Zahl?`, claimOk ? `Die Lösung ist x = ${round2}. Die genannte Zahl ${r.up ? "ist mindestens so groß" : "ist höchstens so groß"} – die Aussage stimmt.` : `Die Lösung ist x = ${round2}. Die genannte Zahl ${r.up ? "reicht nicht" : "ist zu groß"} – die Aussage stimmt nicht, richtig ist ${ans}.`), [
        W("Behauptung testen", `Ich setze die Zahl ${claim} aus Bens Satz in die Gleichung ein und vergleiche mit ${r.eq.split(" = ")[1]}.`, [leftValueLine(r.eq, "x", claim, "")]),
        W("Urteil", claimOk ? `${claim} ${r.up ? "reicht aus" : "ist nicht zu viel"}: Ben hat recht. Die genaue Lösung ist x = ${round2}; richtig gerundet ist ${ans}.` : `${claim} ${r.up ? "reicht nicht aus" : "ist zu viel"}: Ben hat nicht recht. Richtig gerundet ist ${ans}.`),
      ]),
    ],
  };
}

// ===========================================================================
// Export

export const k8GleichungenBlocks: BlockDef[] = [
  // 1.1
  block("wdh-term-wert", ALL, byLevel(termWert1, termWertK7, termWert3)),
  block("wdh-term-aufstellen", ALL, byLevel(withW(k7at("term-aus-text", 1), termAusTextW), withW(k7at("term-aus-text", 3), termAusTextW), termAufstellen3)),
  block("wdh-term-figurenfolge", ALL, byLevel(figurenfolgeHints(withW(k7at("term-figurenfolge", 1), figurenfolgeW)), figurenfolgeHints(withW(k7at("term-figurenfolge", 2), figurenfolgeW)), termFigurenfolge3)),
  block("wdh-term-tabelle-zuordnen", ALL, byLevel(termTabelle12, termTabelle12, termTabelle3)),
  // 1.2
  block("wdh-term-aequivalenz", ALL, byLevel(withW(aeqOptions(aeqWording(k7at("term-aequivalenz-pruefen", 1))), aeqTableW), withW(aeqOptions(aeqWording(k7at("term-aequivalenz-pruefen", 2))), aeqOddW), termAequivalenz3)),
  block("wdh-term-zusammenfassen", ALL, byLevel(withW(k7at("term-zusammenfassen", 2), zusammenfassenK7W), termZusammenfassen2, termZusammenfassen3)),
  block("wdh-term-klammern", ALL, termKlammern),
  block("wdh-term-ausklammern", ALL, termAusklammern),
  block("wdh-term-figur", ALL, byLevel(withW(k7at("term-umfang", 2), umfangW), withW(umfangHint(k7at("term-umfang", 3)), umfangW), termFigur3)),
  // 1.3
  block("wdh-gleichung-einsetzen", ALL, byLevel(withW(k7at("gleichung-loesung-pruefen", 1), loesungPruefenW), withW(k7at("gleichung-loesung-pruefen", 3), loesungPruefenW), einsetzen3)),
  block("wdh-gleichung-rueckwaerts", ALL, withW(byLevel((_level, rng) => gleichungRueckwaertsAt(2, 1, rng), rueckwaerts, rueckwaerts), rueckwaertsW)),
  block("wdh-gleichung-zahlenraetsel", ALL, withW(byLevel(k7at("gleichung-zahlenraetsel", 2), k7at("gleichung-zahlenraetsel", 3), zahlenraetsel3), raetselW)),
  block("wdh-gleichung-tabelle", ALL, byLevel(withW(k7at("gleichung-probieren", 2), probierenW), gleichungTabelle2, gleichungTabelle3)),
  // 1.4
  block("wdh-gleichung-umformung-angeben", ALL, cmdFeedback(byLevel(k7at("gleichung-umformung-waehlen", 2), k7at("gleichung-umformung-waehlen", 3), umformungAngeben3))),
  block("wdh-gleichung-loesen", ALL, byLevel(k7at("gleichung-loesen-beidseitig", 2), gleichungLoesen, gleichungLoesen)),
  block("wdh-gleichung-klammern", ALL, gleichungKlammern),
  block("wdh-gleichung-brueche", ALL, strictHN(byLevel(k7at("gleichung-brueche", 2), k7at("gleichung-brueche", 3), gleichungBrueche3))),
  block("wdh-gleichung-fehler", ALL, byLevel(k7at("gleichung-umformung-fehler", 2), gleichungFehler2, gleichungFehler3)),
  block("wdh-formel-umstellen", ALL, formelUmstellen),
  // 1.5
  block("wdh-gleichung-loesungsmenge", ALL, gleichungLoesungsmenge),
  block("wdh-gleichung-sonderfall-bilden", ALL, byLevel(withW(k7at("gleichung-sonderfall-bilden", 1), sonderfallBildenW), withW(k7at("gleichung-sonderfall-bilden", 2), sonderfallBildenW), sonderfallBilden3)),
  block("wdh-gleichung-sonderfall-fehler", ALL, sonderfallFehler),
  // 1.6
  block("wdh-modell-aufstellen", ALL, byLevel(withW(k7at("modell-gleichung-aufstellen", 2), modellAufstellenW), withW(wanderEtappen(k7at("modell-gleichung-aufstellen", 3)), modellAufstellenW), modellAufstellen3)),
  block("wdh-modell-tarif", ALL, modellTarif),
  block("wdh-modell-geometrie", ALL, modellGeometrie),
  block("wdh-modell-deuten", ALL, byLevel(withW(deutenOptions(k7at("modell-loesung-deuten", 2)), deutenW), withW(k7at("modell-loesung-deuten", 3), deutenW), modellDeuten3)),
  // 1.7
  block("wdh-verhaeltnis-kreuz", ALL, byLevel(k7at("verhaeltnis-kreuz", 1), k7at("verhaeltnis-kreuz", 2), verhaeltnisKreuzK8Stufe3)),
  block("wdh-verhaeltnis-sachaufgabe", ALL, verhaeltnisSach),
  block("wdh-verhaeltnis-aufteilen", ALL, verhaeltnisAufteilen),
];
