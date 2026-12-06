// Klasse 8 · Kapitel 3 Terme, Abschnitte 3.6–3.10 (Ausklammern, zwei Klammern, binomische Formeln)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md.
// Termlücken mit Formen „factored“ (ausgeklammert, „klammere noch weiter aus“) und „binomial“ (Produktform), sonst
// „combined“. Terme intern als Monom-Listen (util-k8-k3b). Lücken in Formeln über m`…`/join aus math.ts.
// Streifzug „Pascal'sches Dreieck“ fehlt: Das Format Zahlendreieck (t: "numbertriangle") gibt es noch nicht.

import { join, m, texNum, type TexArg } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, FigureItem, Level, MathContent, MathSlot, Rng, SelectGap, Step, TermGap, WorkedLine } from "../types";
import { type Draft, gcd, Q, step, text } from "./util-f7-k7";
import {
  $, binomExpand, binomMistakes, binomTex, binomTip, type BinomType, coin, ekey, factorMistakes, gcdList, isConst,
  maxExp, mmul, mn, type Mn, mneg, mscale, pscale, mTex, mTexP, nn, norm, nz, type P, padd, partials, pdivm, pick, pmul, pneg,
  prodTex, prodTip, psub, pTex, pTip, randInt, res, shuffle, type Sty, tg, twoVars, varsOf,
} from "./util-k8-k3b";
import { texFixBlocks } from "./util-texfix";
import { keyless } from "@schule/luecken/src/content/helpers";
import { rectChange } from "@schule/luecken/src/content/sketchkit";

/**
 * Sachskizze „Seiten verlängern und verkürzen“ (F085, F089): Ausgangsfigur mit den Variablen an den Seiten, Zugabe schraffiert,
 * Abzug gestrichelt, nur die Seitenlängen als Maße – keine Teilflächen, kein Wert für die Variable. Nicht maßstäblich (die
 * Seiten sind Variablen); Zugabe und Abzug wachsen nur grob mit ihrer Zahl. Zählt nicht zum Fingerabdruck.
 */
function sideSketch(a: string, b: string, plusX: number, other: number, u: string, extra: { area?: string } = {}): Content {
  // Zugabe rechts mindestens so breit, dass ihr Maß („2 m“) auf der Höhe des anderen Maßes darunter Platz hat
  const dx = Math.max(1.25, 0.7 + 0.12 * plusX), dy = 0.7 + 0.12 * Math.abs(other);
  return keyless(rectChange({ a, b, plusX: `${plusX} ${u}`, dx, ...(other < 0 ? { minusY: `${-other} ${u}`, per: dy / -other } : { plusY: `${other} ${u}`, dy }), notToScale: true, ...extra }));
}

const ALL: Level[] = [1, 2, 3];
const W = 10;
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Janne", "Deniz", "Sam", "Greta", "Mats", "Nele", "Can", "Ida", "Jonas", "Lina", "Karla", "Levi"];
/** Variablen für die binomischen Formeln: ohne a und b (die stehen in den Formeln) */
const V1 = ["x", "y", "t", "m", "n", "r", "s", "z", "p", "k", "u", "v"];
/** ohne a und b (die stehen in den Formeln) */
const VS = ["x", "y", "t", "m", "n", "r", "s", "z", "p", "k", "u", "v"];

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });

/** Schritt mit zweitem Tipp: nur das Feld hintRetry ergänzen (Fingerabdruck bleibt unverändert) */
const retry = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
/** wie retry, aber ohne Feld, wenn kein zweiter Tipp sinnvoll ist */
const maybeRetry = (s: Step, hintRetry: string | undefined): Step => (hintRetry ? { ...s, hintRetry } : s);

/** Termlücke mit fester Breite (verrät die Länge nicht) */
const tgap = (answer: string, vars: string[], extra: Partial<Omit<TermGap, "gap" | "answer">> = {}): TermGap =>
  tg(answer, { vars, width: W, ...extra });

const powersFor = (...ps: P[]) => (maxExp(...ps) > 2 ? { powers: true } : {});

/** Auswahl „richtig / falsch“ mit Hinweisen */
function rightWrong(correct: boolean, msgRight: string, msgWrong: string): Content {
  return {
    t: "choice", options: ["richtig", "falsch"], answer: [correct ? 0 : 1],
    mistakes: [correct ? { option: 1, message: msgWrong } : { option: 0, message: msgRight }],
  };
}

function choiceOf(rng: Rng, correct: string, wrong: { text: string; message: string }[]): Content {
  const seen = new Set([correct]);
  const list = wrong.filter((w) => !seen.has(w.text) && (seen.add(w.text), true));
  const options = shuffle(rng, [correct, ...list.map((w) => w.text)]);
  return {
    t: "choice", options, answer: [options.indexOf(correct)],
    mistakes: list.map((w) => ({ option: options.indexOf(w.text), message: w.message })),
  };
}

/** Verstehens-/Begründungsschritt: Auswahl mit typischen Fehlvorstellungen */
function whyStep(rng: Rng, question: string, right: string, wrong: { text: string; message: string }[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  const s = step(question, [choiceOf(rng, right, wrong)], hint, explanation);
  return worked ? { ...s, worked } : s;
}

/** Polynom als TeX-Stücke, Glied j als Lücke (Vorzeichen bleibt davor stehen) */
function polyGap(p: P, j: number, gap: MathSlot): TexArg[] {
  const out: TexArg[] = [];
  p.forEach((t, i) => {
    if (i !== j) { out.push(mTex(t, i === 0)); return; }
    out.push(i === 0 ? (t.c.n < 0 ? "-" : "") : t.c.n < 0 ? " - " : " + ");
    out.push(gap);
  });
  return out;
}

/** echte Teiler von g (ohne 1 und g) */
const properDivs = (g: number) => Array.from({ length: g }, (_, i) => i).filter((d) => d > 1 && d < g && g % d === 0);
const absM = (t: Mn): Mn => (t.c.n < 0 ? mneg(t) : t);
const one = (t: Mn) => isConst(t) && Math.abs(t.c.n) === 1 && t.c.d === 1;

// ---------------------------------------------------------------------------
// Lösungswege (worked): Formeln stehen in `math`, Erklärungen in `text` (mit den konkreten Zahlen der Aufgabe)

const wl = (title: string, text: string, math?: string, show?: Content[]): WorkedLine => ({ title, text, ...(math ? { math } : {}), ...(show ? { show } : {}) });
const withW = (s: Step, worked: WorkedLine[]): Step => ({ ...s, worked });
/** mehrere Rechenzeilen untereinander (an „=“ ausgerichtet; Zeilen ohne „&“ bekommen eins am Anfang) */
const alignedTex = (rows: string[]) => (rows.length === 1 ? rows[0].replace("&", "") : `\\begin{aligned}${rows.map((r) => (r.includes("&") ? r : `&${r}`)).join(" \\\\ ")}\\end{aligned}`);
const COLON = " \\mathbin{:} ";
const tagT = (tag: string, title: string) => (tag ? `${tag} ${title}` : title);
/** Zahl mit Dezimalkomma als TeX */
const numT = (x: number) => String(Math.round(x * 10000) / 10000).replace(".", "{,}");
/** Faktor mal jedes Glied: F · a + F · b */
const distribTex = (F: Mn, inner: P) => inner.map((t) => `${mTexP(F)} \\cdot ${mTexP(t)}`).join(" + ");

/** Beschreibung, warum F der gemeinsame Faktor ist */
function facFindText(f: Fac): string {
  const integer = f.sum.every((t) => t.c.d === 1) && f.F.c.d === 1;
  const g = Math.abs(f.F.c.n);
  const out: string[] = [];
  if (!integer) out.push(`Ich suche den Faktor, der in jedem Glied steckt: Er ist $${pTex([f.F])}$.`);
  else if (g > 1) out.push(`Die Zahlen ${f.sum.map((t) => Math.abs(t.c.n)).join(", ")} lassen sich alle durch ${g} teilen, und ${g} ist die größte solche Zahl.`);
  const vars = Object.entries(f.F.e).filter(([, k]) => k > 0);
  vars.forEach(([v, k]) => out.push(k === 1 ? `In jedem Glied steckt $${v}$.` : `In jedem Glied steckt $${v}$, mindestens $${v}^{${k}}$ (die kleinste Hochzahl von $${v}$ ist ${k}).`));
  if (f.F.c.n < 0) out.push(g === 1 && !vars.length ? "Ich klammere −1 aus, also nur das Minus." : "Ich setze ein Minus davor, damit in der Klammer möglichst einfache Zahlen stehen.");
  if (!out.length) out.push("Ich suche den Faktor, der in jedem Glied steckt.");
  return out.join(" ");
}

/** Lösungsweg „Ausklammern“: Faktor suchen, Glieder teilen, Klammer schreiben und Probe */
function facWorked(f: Fac, tag = ""): WorkedLine[] {
  const neg = f.F.c.n < 0;
  const rows = f.sum.map((t, i) => `${mTexP(t)}${COLON}${mTexP(f.F)} &= ${mTex(f.inner[i])}`);
  return [
    wl(tagT(tag, "Gemeinsamen Faktor suchen"), facFindText(f), `\\text{Faktor: } ${pTex([f.F])}`),
    wl(tagT(tag, "Jedes Glied teilen"), neg
      ? `Ich teile jedes Glied durch $${pTex([f.F])}$. Weil der Faktor negativ ist, ändert sich dabei das Vorzeichen jedes Glieds.`
      : `Ich teile jedes Glied durch $${pTex([f.F])}$. Das Ergebnis jeder Division kommt in die Klammer, das Rechenzeichen davor bleibt.`, alignedTex(rows)),
    wl(tagT(tag, "Klammer schreiben, Probe"), `Der Faktor steht vor der Klammer, die Ergebnisse stehen darin. Zur Probe multipliziere ich wieder aus: Es muss der Ausgangsterm herauskommen.`,
      alignedTex([`${pTex(f.sum)} &= ${prodTex(f.F, f.inner)}`, `\\text{Probe: } ${prodTex(f.F, f.inner)} &= ${distribTex(f.F, f.inner)} = ${pTex(f.sum)}`])),
  ];
}

/** Summe als TeX, Glied j durch ein Kästchen ersetzt (das Vorzeichen bleibt stehen) */
const boxed = (p: P, j: number) => p.map((t, i) => (i === j ? (i === 0 ? (t.c.n < 0 ? "-" : "") : t.c.n < 0 ? " - " : " + ") + "\\square" : mTex(t, i === 0))).join("");

/** Lösungsweg „Ausmultiplizieren eines Produkts aus Faktor und Summe“ (Probe beim Ausklammern) */
function probeWorked(F: Mn, inner: P, tag = ""): WorkedLine[] {
  const parts = inner.map((t) => mmul(F, t));
  const prod = prodTex(F, inner);
  return [
    wl(tagT(tag, "Faktor mal jedes Glied"), `Der Faktor $${pTex([F])}$ vor der Klammer wird mit jedem Glied in der Klammer multipliziert.`, `${prod} = ${distribTex(F, inner)}`),
    wl(tagT(tag, "Ausrechnen"), [F, ...inner].some((t) => t.c.n < 0) ? "Ich rechne die Produkte aus. Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." : "Ich rechne die Produkte aus: Zahlen mal Zahlen, Variablen mal Variablen.", alignedTex([`${prod} &= ${pTex(parts)}`, ...(pTex(res(parts)) === pTex(parts) ? [] : [`&= ${pTex(res(parts))}`])])),
  ];
}

/** Satz zum Zusammenfassen: gleichartige Glieder, nichts zu tun oder nur Ordnen */
function combineSentence(parts: P, r: P): string {
  if (parts.filter((t) => t.c.n !== 0).length > r.length) return "Glieder mit denselben Variablen und Hochzahlen fasse ich zusammen.";
  return pTex(parts) === pTex(r) ? "Es gibt keine gleichartigen Glieder, die man zusammenfassen könnte. Das ist das Ergebnis." : "Es gibt keine gleichartigen Glieder, die man zusammenfassen könnte. Ich ordne die Glieder nur.";
}

/** Lösungsweg „zwei Klammern ausmultiplizieren“ */
function expandWorked(p: P, q: P, tag = "", lhs?: string): WorkedLine[] {
  const parts = partials(p, q);
  const r = res(pmul(p, q));
  const L = lhs ?? prodTex2(p, q);
  const hasNeg = [...p, ...q].some((t) => t.c.n < 0);
  const prods = p.flatMap((a) => q.map((b) => `${mTexP(a)} \\cdot ${mTexP(b)}`)).join(" + ");
  const same = pTex(parts) === pTex(r);
  return [
    wl(tagT(tag, "Jedes Glied mit jedem multiplizieren"), `Jedes Glied der ersten Klammer wird mit jedem Glied der zweiten multipliziert${p.length === 2 && q.length === 2 ? ": Das sind vier Produkte" : `: Das sind ${p.length * q.length} Produkte`}.${hasNeg ? " Das Vorzeichen gehört dabei zum Glied." : ""}`, `${L} = ${prods}`),
    wl(tagT(tag, "Produkte ausrechnen"), hasNeg ? "Ich rechne jedes Produkt aus: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." : "Ich rechne jedes Produkt aus: Zahlen mal Zahlen, Variablen mal Variablen.", `= ${pTex(parts)}`),
    wl(tagT(tag, same ? "Ergebnis" : "Zusammenfassen"), combineSentence(parts, r), `= ${pTex(r)}`),
  ];
}

/** Lösungsweg zu einer binomischen Formel (Ausmultiplizieren): a und b erkennen, einsetzen, ausrechnen */
function binomLines(type: BinomType, a: Mn, b: Mn, sty: Sty = "dec", tag = "", shown?: string): WorkedLine[] {
  const std = binomTex(type, a, b, sty);
  const e = binomExpand(type, a, b);
  const r = res(e);
  const sign = type === 2 ? "-" : "+";
  const A = mTex(a, true, sty), B = mTex(b, true, sty);
  const note = shown && shown !== std ? `Die Klammern sind anders geordnet, aber es ist dasselbe Produkt wie $${std}$. ` : "";
  const first = type === 3
    ? `${note}In beiden Klammern stehen dieselben Glieder $a = ${A}$ und $b = ${B}$, nur das Vorzeichen vor $b$ ist verschieden. Mit der Formel $${FORMULA[3]}$ rechne ich: erst $a$ und $b$ quadrieren, dann abziehen.`
    : `${note}Ich lese ab: $a = ${A}$ und $b = ${B}$. Das setze ich in $${FORMULA[type]}$ ein.`;
  const firstMath = type === 3
    ? `${shown ?? std} = ${sqTex(a, sty)} - ${sqTex(b, sty)}`
    : `${shown ?? std} = ${sqTex(a, sty)} ${sign} 2 \\cdot ${mTexP(a, sty)} \\cdot ${mTexP(b, sty)} + ${sqTex(b, sty)}`;
  const a2 = e[0], b2 = mmul(b, b), mid = mscale(mmul(a, b), 2);
  const coef = [a, b].some((t) => !isConst(t) && (t.c.n !== 1 || t.c.d !== 1 || Object.keys(t.e).length > 1));
  const second = type === 3
    ? `Ich quadriere: $a^2 = ${mTex(a2, true, sty)}$ und $b^2 = ${mTex(b2, true, sty)}$.${coef ? " Dabei wird alles in der Klammer quadriert, auch die Zahl vor der Variablen." : ""} Dann ziehe ich $b^2$ ab.`
    : `Ich berechne $a^2 = ${mTex(a2, true, sty)}$, das Mittelglied $2ab = ${mTex(mid, true, sty)}$ und $b^2 = ${mTex(b2, true, sty)}$.${coef ? " Dabei wird alles in der Klammer quadriert, auch die Zahl vor der Variablen." : ""}`;
  const exp = pTex(e, sty);
  return [
    wl(tagT(tag, "a und b einsetzen"), first, firstMath),
    wl(tagT(tag, "Ausrechnen"), second + (exp === pTex(r, sty) ? "" : " Zum Schluss ordne ich die Glieder."), alignedTex([`&= ${exp}`, ...(exp === pTex(r, sty) ? [] : [`&= ${pTex(r, sty)}`])])),
  ];
}

/** Lösungsweg „als Quadrat/Produkt schreiben“ (Faktorisieren): a und b aus den Quadraten, Mittelglied prüfen, schreiben */
function factorLines(type: BinomType, a: Mn, b: Mn, shownP?: P, tag = ""): WorkedLine[] {
  const e = binomExpand(type, a, b);
  const midAbs = mTex(mscale(mmul(a, b), 2), true);
  const reordered = shownP && pTex(shownP) !== pTex(e);
  const rows = [`a^2 &= ${mTex(e[0])} \\;\\Rightarrow\\; a = ${mTex(a)}`, `b^2 &= ${mTex(mmul(b, b))} \\;\\Rightarrow\\; b = ${mTex(b)}`];
  const out: WorkedLine[] = [wl(tagT(tag, reordered ? "Ordnen, Quadrate suchen" : "Quadrate suchen"),
    `${reordered ? `Zuerst ordne ich die Glieder: $${pTex(shownP!)} = ${pTex(e)}$. ` : ""}Ich suche die beiden Glieder, die Quadrate sind: $${mTex(e[0])}$ ist $a^2$, also $a = ${mTex(a)}$. ${type === 3 ? `Das Glied $${mTex(mneg(e[1]))}$ ist $b^2$` : `$${mTex(e[2])}$ ist $b^2$`}, also $b = ${mTex(b)}$.`,
    alignedTex(rows))];
  if (type !== 3) out.push(wl(tagT(tag, "Mittelglied prüfen"), `Bei einer binomischen Formel muss das Mittelglied $2ab$ sein. Ich rechne $2 \\cdot ${mTexP(a)} \\cdot ${mTexP(b)} = ${midAbs}$. Das passt zum Mittelglied $${mTex(e[1])}$ ${type === 1 ? "mit Plus" : "mit Minus (wie in der Formel $a^2 - 2ab + b^2$)"}.`, `2 \\cdot ${mTexP(a)} \\cdot ${mTexP(b)} = ${midAbs}`));
  out.push(wl(tagT(tag, type === 3 ? "Als Produkt schreiben" : "Als Quadrat schreiben"), type === 3
    ? `Eine Differenz von Quadraten wird zum Produkt $(a + b)(a - b)$.`
    : `Das Vorzeichen des Mittelglieds entscheidet: ${type === 1 ? "Plus, also $(a + b)^2$" : "Minus, also $(a - b)^2$"}.`, `${pTex(e)} = ${binomTex(type, a, b)}`));
  return out;
}

// ===========================================================================
// 3.6 Ausklammern
// ===========================================================================

/** Ausklammer-Aufgabe: Summe = F · inner */
interface Fac { sum: P; F: Mn; inner: P }
const fac = (F: Mn, inner: P): Fac => ({ sum: inner.map((t) => mmul(F, t)), F, inner });

/** Standard-Fehler beim Ausklammern (für eine Termlücke mit Form „factored“) */
function facMistakes(f: Fac) {
  const out: { term: string; message: string; code: string; tag: string }[] = [];
  const Ft = pTex([f.F]);
  f.inner.forEach((t, i) => {
    if (samePoly1(t, f.sum[i])) return;
    const inner = f.inner.map((u, k) => (k === i ? f.sum[i] : u));
    out.push({ term: prodTip(f.F, inner), message: `Teile jedes Glied durch $${Ft}$ – prüfe durch Ausmultiplizieren.`, code: "ausklammern.nicht-geteilt", tag: "nicht geteilt" });
  });
  f.inner.forEach((_, i) => {
    if (i === 0) return;
    const inner = f.inner.map((u, k) => (k === i ? mneg(u) : u));
    out.push({ term: prodTip(f.F, inner), message: "Achte auf die Vorzeichen: Das Rechenzeichen vor jedem Glied bleibt in der Klammer stehen.", code: "ausklammern.vorzeichen", tag: "Vorzeichen" });
  });
  const ones = f.inner.findIndex(one);
  if (ones >= 0 && f.inner.length > 1) {
    out.push({ term: prodTip(f.F, f.inner.filter((_, k) => k !== ones)), message: "Wird ein Glied ganz ausgeklammert, bleibt in der Klammer eine 1 stehen.", code: "ausklammern.eins-vergessen", tag: "1 vergessen" });
  }
  return out;
}
const samePoly1 = (a: Mn, b: Mn) => psub([a], [b]).length === 0;

function facExplain(f: Fac): string {
  return `Gemeinsamer Faktor: $${pTex([f.F])}$. Jedes Glied geteilt: $${pTex(f.sum)} = ${prodTex(f.F, f.inner)}$. Probe: Ausmultiplizieren ergibt wieder $${pTex(f.sum)}$.`;
}

/** zwei teilerfremde, verschiedene Zahlen aus lo…hi */
function coprimePair(rng: Rng, lo: number, hi: number): [number, number] {
  for (;;) {
    const p = randInt(rng, lo, hi), q = randInt(rng, lo, hi);
    if (p !== q && gcd(p, q) === 1 && !(p === 1 && q === 1)) return [p, q];
  }
}

// ausklammern-zahl ----------------------------------------------------------------------

function zahlFac(rng: Rng, level: Level, vars: [string, string]): Fac {
  const [u, w] = vars;
  if (level === 3) {
    const g = pick(rng, [4, 6, 8, 9, 12, 14, 15, 16, 18]);
    let cs: number[];
    do cs = [randInt(rng, 1, 9), randInt(rng, 1, 9), randInt(rng, 1, 9)]; while (new Set(cs).size < 3 || gcdList(cs) !== 1);
    const shapes = coin(rng) ? [u, w, ""] : [`${u}2`, u, ""];
    const inner = cs.map((c, i) => mn(i > 0 && coin(rng, 0.45) ? -c : c, shapes[i]));
    return fac(mn(g), inner);
  }
  const g = level === 1 ? randInt(rng, 2, 6) : pick(rng, [6, 7, 8, 9, 11, 12, 13, 14, 15]);
  const [p, q] = level === 1 ? coprimePair(rng, 1, 9) : coprimePair(rng, 2, 12);
  const second = coin(rng, 0.6) ? w : "";
  const inner = [mn(p, u), mn(coin(rng, level === 1 ? 0.3 : 0.5) ? -q : q, second)];
  return fac(mn(g), coin(rng, 0.3) && inner[1].c.n > 0 ? [inner[1], inner[0]] : inner);
}

function ausklammernZahl(level: Level, rng: Rng): Draft {
  const vars = twoVars(rng);
  const count = level === 3 ? 1 : 2;
  const items: Fac[] = [];
  while (items.length < count) {
    const f = zahlFac(rng, level, vars);
    if (!items.some((o) => pTex(o.sum) === pTex(f.sum))) items.push(f);
  }
  const keys = varsOf(...items.map((f) => f.sum));
  const steps = [withW(retry(step(
    "Klammere die größte gemeinsame Zahl aus.",
    items.map((f) => text(`$${pTex(f.sum)} = $`, tgap(prodTip(f.F, f.inner), keys, { form: "factored", mistakes: facMistakes(f), ...powersFor(f.sum) }))),
    level === 3
      ? `Nimm die Zahlen ${items[0].sum.map((t) => Math.abs(t.c.n)).join(", ")} aus dem ersten Term. Welche Zahl passt ohne Rest in alle drei?`
      : `Nimm die Zahlen ${items[0].sum.map((t) => Math.abs(t.c.n)).join(" und ")} aus dem ersten Term. Welche Zahl passt ohne Rest in beide?`,
    items.map((f) => `ggT(${f.sum.map((t) => Math.abs(t.c.n)).join(", ")}) = ${f.F.c.n}, also $${pTex(f.sum)} = ${prodTex(f.F, f.inner)}$`).join("; "),
  ), `Teile $${mTex(items[0].sum[0])}$ durch $${items[0].F.c.n}$: Das ergibt $${mTex(items[0].inner[0])}$. Das zweite Glied teilst du genauso.`), items.flatMap((f, k) => facWorked(f, items.length > 1 ? `(${k + 1})` : "")))];
  if (level === 3) {
    steps.push(whyStep(rng, "Warum lässt sich aus $7x + 12$ nichts ausklammern?", "Die Zahlen 7 und 12 haben außer 1 keinen gemeinsamen Teiler.", [
      { text: "Weil die Variablen verschieden sind.", message: "Es gibt nur eine Variable. Entscheidend sind hier die Zahlen 7 und 12." },
      { text: "Weil 12 größer ist als 7.", message: "Die Größe der Zahlen ist egal – es gibt keinen gemeinsamen Teiler außer 1." },
    ], "Welche Zahl teilt sowohl 7 als auch 12?", "7 ist eine Primzahl und teilt 12 nicht: Der einzige gemeinsame Faktor ist 1.", [
      wl("Teiler aufschreiben", "Ich suche eine Zahl, durch die sich 7 und 12 teilen lassen. Teiler von 7: 1 und 7. Teiler von 12: 1, 2, 3, 4, 6 und 12.", "7: \\; 1,\\; 7 \\qquad 12: \\; 1,\\; 2,\\; 3,\\; 4,\\; 6,\\; 12"),
      wl("Gemeinsame Teiler", "Gemeinsam ist nur die 1. Aus $7x + 12$ kann man also nur die 1 ausklammern – und das ändert nichts am Term.", "7x + 12 = 1 \\cdot (7x + 12)"),
      wl("Ergebnis", "Es gibt keinen Faktor außer 1, der in beiden Gliedern steckt. Deshalb lässt sich nichts Sinnvolles ausklammern.")]));
  }
  return { steps };
}

// ausklammern-variable -----------------------------------------------------------------

function varFac(rng: Rng, level: Level): Fac {
  if (level === 1) {
    const pool = shuffle(rng, ["a", "b", "c", "x", "y", "z", "m", "n", "r", "s"]);
    const [c, u, w] = pool;
    const kind = randInt(rng, 0, 3);
    const sg = coin(rng, 0.35) ? -1 : 1;
    let inner: P;
    if (kind === 3) inner = coin(rng) ? [mn(1, c), mn(sg * randInt(rng, 2, 9))] : [mn(randInt(rng, 2, 9), c), mn(sg, u)];
    else if (kind === 0) inner = [mn(1, u), mn(sg, w)];
    else if (kind === 1) inner = coin(rng) ? [mn(randInt(rng, 2, 9)), mn(sg, u)] : [mn(1, u), mn(sg * randInt(rng, 2, 9))];
    else { const [k, l] = coprimePair(rng, 1, 9); inner = [mn(k, u), mn(sg * l)]; }
    return fac(mn(1, c), inner);
  }
  const [x, y] = twoVars(rng, ["x", "y", "a", "b", "m", "n", "r", "s", "p", "q", "u", "v"]);
  if (level === 2) {
    const g = randInt(rng, 1, 6);
    const shapes = pick(rng, [[y, x], [y, ""], [x, ""], [`${y}2`, x], [`${x}${y}`, ""], [x, y]]);
    const [p, q] = coprimePair(rng, 1, 7);
    const inner = [mn(p, shapes[0]), mn(coin(rng) ? -q : q, shapes[1])];
    const F = mn(g === 1 ? randInt(rng, 2, 5) : g, x);
    return fac(F, inner);
  }
  // Stufe 3: gemeinsame Potenzen, oft eine 1 in der Klammer, zwei oder drei Glieder
  for (;;) {
    const i = randInt(rng, 1, 2), j = randInt(rng, 0, 1);
    if (i + j < 2) continue;
    const g = pick(rng, [1, 1, 2, 3, 4, 5]);
    const F: Mn = { c: Q(g), e: j ? { [x]: i, [y]: j } : { [x]: i } };
    const n = coin(rng, 0.6) ? 2 : 3;
    const shapes = ["", x, y, `${x}${y}`, `${x}2`, `${y}2`];
    const picked = shuffle(rng, shapes).slice(0, n);
    if (coin(rng, 0.6) && !picked.includes("")) picked[randInt(rng, 0, n - 1)] = "";
    const cs = picked.map((s) => (s === "" && coin(rng, 0.6) ? 1 : randInt(rng, 1, 6)));
    if (gcdList(cs) !== 1) continue;
    const inner = picked.map((s, k) => mn(k > 0 && coin(rng, 0.5) ? -cs[k] : cs[k], s));
    if (inner.every((t) => (t.e[x] ?? 0) > 0) || inner.every((t) => (t.e[y] ?? 0) > 0)) continue;
    const f = fac(F, inner);
    if (maxExp(f.sum) > 4) continue;
    return f;
  }
}

function ausklammernVariable(level: Level, rng: Rng): Draft {
  const f = varFac(rng, level);
  const keys = varsOf(f.sum);
  const steps = [withW(retry(step(
    level === 1 ? "Klammere die gemeinsame Variable aus." : "Klammere so viel wie möglich aus.",
    [text(`$${pTex(f.sum)} = $`, tgap(prodTip(f.F, f.inner), keys, { form: "factored", mistakes: facMistakes(f), ...(level === 3 ? { powers: true } : {}) }))],
    level === 1
      ? `Nimm die 2 Glieder von $${pTex(f.sum)}$: Welche Variable steht in beiden?`
      : `Schau auf $${pTex(f.sum)}$: Welche Zahl und welche Variablen stecken in jedem Glied?`,
    facExplain(f),
  ), `In jedem Glied steckt $${mTex(f.F)}$. Teile $${mTex(f.sum[0])}$ durch $${mTexP(f.F)}$: Das ergibt $${mTex(f.inner[0])}$.`), facWorked(f))];
  if (level === 3) {
    steps.push(whyStep(rng, "Was bleibt in der Klammer, wenn ein Glied ganz ausgeklammert wird?", "Eine 1.", [
      { text: "Eine 0.", message: "Probiere mit Zahlen: $6 : 3 = 2$, aber $3 : 3 = 1$ – beim Teilen durch sich selbst bleibt 1." },
      { text: "Das Glied selbst.", message: "Das Glied wird durch den Faktor geteilt: $b : b = 1$." },
    ], "Probiere $3ab + b = b(3a + \\ldots)$ mit einer Zahl für $a$.", "$3ab + b = b(3a + 1)$ – das zweite Glied ist nach dem Teilen 1, nicht 0.", [
      wl("Faktor teilen", "In $3ab + b$ steckt $b$ in beiden Gliedern. Ich teile jedes Glied durch $b$. Beim zweiten Glied teile ich $b$ durch sich selbst.", alignedTex(["3ab" + COLON + "b &= 3a", "b" + COLON + "b &= 1"])),
      wl("Klammer schreiben", "Ein Glied, das ganz ausgeklammert wird, hinterlässt in der Klammer eine 1 – nicht 0, denn $b \\cdot 1 = b$ (aber $b \\cdot 0 = 0$).", "3ab + b = b(3a + 1)"),
      wl("Probe", "Ausmultiplizieren bringt den Term zurück: Das zweite Glied $b \\cdot 1$ ist wieder $b$.", "b(3a + 1) = b \\cdot 3a + b \\cdot 1 = 3ab + b")]));
  }
  return { steps };
}

// ausklammern-negativ ------------------------------------------------------------------

function ausklammernNegativ(level: Level, rng: Rng): Draft {
  const [u, w] = twoVars(rng);
  if (level === 1) {
    const items: Fac[] = [];
    while (items.length < 2) {
      const g = randInt(rng, 2, 6);
      const [p, q] = coprimePair(rng, 1, 9);
      const second = coin(rng, 0.6) ? w : "";
      const inner = [mn(p, u), mn(coin(rng, 0.3) ? -q : q, second)];
      const f = fac(mn(-g), inner);
      if (!items.some((o) => pTex(o.sum) === pTex(f.sum))) items.push(f);
    }
    const keys = varsOf(...items.map((f) => f.sum));
    const nums = items[0].sum.map((t) => Math.abs(t.c.n)).join(" und ");
    return {
      steps: [withW(retry(step(
        "Klammere die negative Zahl aus: Ergänze die Klammer.",
        items.map((f) => (join([`${pTex(f.sum)} = ${f.F.c.n} \\cdot (`, tgap(pTip(f.inner), keys, { mistakes: negMistakes(f) }), ")"], ""))),
        `Nimm $${pTex(items[0].sum)}$: Welche gemeinsame Zahl steckt in ${nums}, und welches Vorzeichen bekommt der Faktor?`,
        items.map((f) => `$${pTex(f.sum)} = ${f.F.c.n}(${pTex(f.inner)})$`).join("; "),
      ), `Teile $${mTex(items[0].sum[0])}$ durch $${items[0].F.c.n}$: Das ergibt $${mTex(items[0].inner[0])}$. Wegen des Minus dreht sich das Vorzeichen.`), items.flatMap((f, k) => facWorked(f, items.length > 1 ? `(${k + 1})` : "")))],
    };
  }
  if (level === 2) {
    const g = randInt(rng, 2, 7);
    const [p, q] = coprimePair(rng, 1, 9);
    const second = coin(rng, 0.5) ? w : "";
    const inner = [mn(p, u), mn(coin(rng, 0.5) ? -q : q, second)];
    const f = fac(mn(-g), inner);
    const keys = varsOf(f.sum);
    const facGap = tgap(String(-g), keys, { mistakes: [
      { term: String(g), message: "Gefragt ist ein negativer Faktor vor der Klammer." },
      ...(g > 1 ? [{ term: "-1", message: "Es geht noch einfacher: Die Zahlen in der Klammer hätten noch einen gemeinsamen Teiler." }] : []),
      ...properDivs(g).map((d) => ({ term: String(-d), message: `−${d} geht, ist aber nicht der größte Faktor: Die Zahlen in der Klammer hätten noch einen gemeinsamen Teiler.` })),
    ] });
    return {
      steps: [withW(step(
        "Klammere eine negative Zahl aus, sodass die Klammer möglichst einfach wird.",
        [join([`${pTex(f.sum)} = `, facGap, " \\cdot (", tgap(pTip(f.inner), keys, { mistakes: [
          { term: pTip(pneg(f.inner)), message: "Das passt zu einem positiven Faktor. Mit einem negativen Faktor ändern sich alle Vorzeichen in der Klammer." },
          ...properDivs(g).map((d) => ({ term: pTip(pscale(f.inner, g / d)), message: `Das passt zum Faktor −${d}. Mit dem größten Faktor wird die Klammer einfacher.` })),
          ...negMistakes(f),
        ] }), ")"], "")],
        `Nimm die Zahlen ${f.sum.map((t) => Math.abs(t.c.n)).join(" und ")}: Welche gemeinsame Zahl steckt darin, und welches Vorzeichen brauchst du?`,
        `$${pTex(f.sum)} = ${-g} \\cdot (${pTex(f.inner)})$. Probe: $${-g} \\cdot ${mTexP(f.inner[0])} = ${mTex(f.sum[0])}$ und $${-g} \\cdot ${mTexP(f.inner[1])} = ${mTex(f.sum[1])}$.`,
      ), facWorked(f)), whyStep(rng, "Warum ist $-24a + 4b = 4(-6a + b)$ nicht die gesuchte Form?", "Der Faktor 4 ist positiv – gesucht war der negative Faktor: $-4(6a - b)$.", [
        { text: "Weil $4(-6a + b)$ falsch ausmultipliziert ist.", message: "Ausmultipliziert ergibt $4(-6a + b)$ wieder $-24a + 4b$ – die Umformung stimmt." },
        { text: "Weil man aus negativen Zahlen nicht ausklammern darf.", message: "Man darf auch $-4$ ausklammern: $-4(6a - b) = -24a + 4b$." },
      ], "Vergleiche die Faktoren $4$ und $-4$.", "$-24a + 4b = -4(6a - b)$ – beide Formen sind richtig, aber hier war der negative Faktor gefragt.", [
        wl("Die gegebene Form prüfen", "Ich multipliziere $4(-6a + b)$ aus. Es kommt wirklich der Ausgangsterm heraus – die Umformung ist richtig.", "4(-6a + b) = 4 \\cdot (-6a) + 4 \\cdot b = -24a + 4b"),
        wl("Den negativen Faktor prüfen", "Auch mit dem Faktor $-4$ geht es: Alle Vorzeichen in der Klammer ändern sich. Auch das gibt den Ausgangsterm.", "-4(6a - b) = -4 \\cdot 6a + (-4) \\cdot (-b) = -24a + 4b"),
        wl("Was war gefragt?", "Gefragt war ein negativer Faktor vor der Klammer. Der Faktor $4$ ist positiv, er ist also nicht die gesuchte Form. Gesucht ist $-4(6a - b)$.", "-24a + 4b = -4(6a - b)")])],
    };
  }
  // Stufe 3: −1 ausklammern (seltener), Dezimalfaktor mit Variable, negativer Faktor mit Variable
  const kind = pick(rng, [0, 1, 1, 2, 2]);
  if (kind === 0) {
    const shapes = pick(rng, [[`${u}2`, `${w}2`], [`${u}2`, ""], [`${u}2`, u], [u, w], [`${u}2`, `${u}${w}`]]);
    const [p, q] = coprimePair(rng, 1, 9);
    const inner = [mn(p, shapes[0]), mn(-q, shapes[1])];
    const f = fac(mn(-1), inner);
    const keys = varsOf(f.sum);
    return {
      steps: [withW(retry(step(
        "Klammere −1 aus. Schreibe nur das Minus vor die Klammer.",
        [join([`${pTex(f.sum)} = -(`, tgap(pTip(f.inner), keys, { mistakes: negMistakes(f) }), ")"], "")],
        `Was ändert sich an $${pTex(f.sum)}$, wenn du nur das Minus vor die Klammer ziehst?`,
        `$${pTex(f.sum)} = -(${pTex(f.inner)})$`,
      ), `Vor der Klammer steht nur das Minus: $${mTex(f.sum[0])}$ bekommt in der Klammer das entgegengesetzte Vorzeichen, also $${mTex(f.inner[0])}$.`), facWorked(f))],
    };
  }
  if (kind === 1) {
    const d = pick(rng, [0.1, 0.2, 0.5, 0.3]);
    const k = pick(rng, [2, 3, 4, 5, 7]);
    const F = mn(-d, u);
    const inner = coin(rng) ? [mn(1, w), mn(-k)] : [mn(k, w), mn(-1)];
    const f = fac(F, inner);
    const keys = varsOf(f.sum);
    return {
      steps: [withW(retry(step(
        `Klammere $${mTex(F)}$ aus.`,
        [join([`${pTex(f.sum)} = ${mTex(F)} \\cdot (`, tgap(pTip(f.inner), keys, { mistakes: negMistakes(f) }), ")"], "")],
        `Nimm den Faktor $${mTex(F)}$: Welches Vorzeichen bekommt jedes Glied in der Klammer?`,
        `$${pTex(f.sum)} = ${mTex(F)}(${pTex(f.inner)})$`,
      ), `Teile das erste Glied durch $${mTex(F)}$: Das ergibt $${mTex(f.inner[0])}$. Im zweiten Glied drehst du das Vorzeichen.`), facWorked(f))],
    };
  }
  const g = randInt(rng, 2, 6);
  const [p, q] = coprimePair(rng, 1, 7);
  const F = mn(-g, u);
  const inner = [mn(p, w), mn(coin(rng) ? q : -q, coin(rng) ? "" : u)];
  const f = fac(F, inner);
  const keys = varsOf(f.sum);
  return {
    steps: [withW(step(
      "Klammere einen negativen Faktor mit Zahl und Variable aus, sodass die Klammer möglichst einfach wird.",
      [join([`${pTex(f.sum)} = `, tgap(pTip([F]), keys, { mistakes: [
        { term: pTip([mneg(F)]), message: "Gefragt ist ein negativer Faktor vor der Klammer." },
        { term: String(-g), message: `Auch die Variable $${u}$ steckt in jedem Glied.` },
        { term: `-${u}`, message: "Auch eine Zahl steckt noch in jedem Glied." },
        ...properDivs(g).map((d) => ({ term: `-${d}${u}`, message: `−${d}${u} geht, ist aber nicht der größte Faktor.` })),
      ] }), " \\cdot (", tgap(pTip(f.inner), keys, { mistakes: [
        { term: pTip(pneg(f.inner)), message: "Mit einem negativen Faktor ändern sich alle Vorzeichen in der Klammer." },
        ...negMistakes(f),
      ] }), ")"], "")],
      `Schau auf $${pTex(f.sum)}$: Welche Zahl und welche Variable stecken in jedem Glied?`,
      `$${pTex(f.sum)} = ${mTex(F)} \\cdot (${pTex(f.inner)})$`,
    ), facWorked(f))],
  };
}

function negMistakes(f: Fac) {
  const out: { term: string; message: string; code: string; tag: string }[] = [];
  f.inner.forEach((_, i) => {
    const inner = f.inner.map((u, k) => (k === i ? mneg(u) : u));
    out.push({ term: pTip(inner), message: "Prüfe jedes Vorzeichen: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus.", code: "ausklammern.vorzeichen", tag: "Vorzeichen" });
  });
  return out;
}

// ausklammern-luecken ------------------------------------------------------------------

function ausklammernLuecken(level: Level, rng: Rng): Draft {
  let f: Fac;
  if (level === 1) f = coin(rng) ? zahlFac(rng, 1, twoVars(rng)) : varFac(rng, 1);
  else f = varFac(rng, 2);
  if (level === 3) {
    // zwei verschiedene Glieder: eins links (Summe), eins rechts (Klammer)
    for (;;) {
      f = varFac(rng, coin(rng) ? 2 : 3);
      if (f.inner.length === 2 || coin(rng)) break;
    }
  }
  const keys = varsOf(f.sum);
  const extra = { ...powersFor(f.sum) };
  const facPart = (F: Mn) => { const t = mTex(F); return t === "1" ? "" : t === "-1" ? "-" : t; };
  if (level === 1) {
    const j = randInt(rng, 0, f.inner.length - 1);
    const ans = absM(f.inner[j]);
    const gap = tgap(pTip([ans]), keys, { ...extra, mistakes: [
      { term: pTip([absM(f.sum[j])]), message: `Teile das Glied durch $${pTex([f.F])}$ – der Faktor steht schon vor der Klammer.` },
      { term: pTip([mneg(ans)]), message: "Das Vorzeichen steht schon vor der Lücke." },
    ] });
    return {
      steps: [withW(step(
        "Ergänze das fehlende Glied in der Klammer.",
        [join([`${pTex(f.sum)} = ${facPart(f.F)}(`, ...polyGap(f.inner, j, gap), ")"], "")],
        `Welches Glied ergibt mal $${pTex([f.F])}$ genau $${mTex(absM(f.sum[j]))}$?`,
        `$${pTex([f.F])} \\cdot ${mTexP(ans)} = ${mTex(absM(f.sum[j]))}$, also $${pTex(f.sum)} = ${prodTex(f.F, f.inner)}$`,
      ), [
        wl("Gleichung lesen", `Links steht der Term $${pTex(f.sum)}$. Rechts steht der Faktor $${pTex([f.F])}$ vor der Klammer. Ein Glied in der Klammer fehlt. Das Vorzeichen davor steht schon da.`, `${pTex(f.sum)} = ${facPart(f.F)}(${boxed(f.inner, j)})`),
        wl("Fehlendes Glied berechnen", `Das Glied $${mTex(absM(f.sum[j]))}$ links entsteht aus $${pTex([f.F])}$ mal dem gesuchten Glied. Ich teile also durch den Faktor.`, `${mTex(absM(f.sum[j]))}${COLON}${mTexP(f.F)} = ${mTex(ans)}`),
        wl("Probe", "Ich multipliziere wieder: Faktor mal Glied muss das Glied links ergeben.", alignedTex([`${pTex([f.F])} \\cdot ${mTexP(ans)} &= ${mTex(absM(f.sum[j]))}`, `${pTex(f.sum)} &= ${prodTex(f.F, f.inner)}`])),
      ])],
    };
  }
  if (level === 2) {
    const g = f.F;
    const numOnly = mn(g.c);
    const varOnly: Mn = { c: Q(1), e: g.e };
    const gap = tgap(pTip([g]), keys, { ...extra, mistakes: [
      { term: pTip([numOnly]), message: `Prüfe durch Ausmultiplizieren: Mal $${mTexP(f.inner[0])}$ muss $${mTex(f.sum[0])}$ herauskommen – auch die Variable.` },
      { term: pTip([varOnly]), message: "Auch eine Zahl steckt in jedem Glied." },
    ] });
    return {
      steps: [withW(step(
        "Ergänze den Faktor vor der Klammer.",
        [join([`${pTex(f.sum)} = `, gap, `(${pTex(f.inner)})`], "")],
        `Womit musst du $${mTexP(f.inner[0])}$ multiplizieren, um $${mTex(f.sum[0])}$ zu erhalten?`,
        `$${pTex([g])} \\cdot ${mTexP(f.inner[0])} = ${mTex(f.sum[0])}$, also $${pTex(f.sum)} = ${prodTex(f.F, f.inner)}$`,
      ), [
        wl("Gleichung lesen", `Der Faktor vor der Klammer fehlt. Das erste Glied links, $${mTex(f.sum[0])}$, entsteht aus dem Faktor mal $${mTexP(f.inner[0])}$.`, `${pTex(f.sum)} = \\square \\cdot (${pTex(f.inner)})`),
        wl("Faktor berechnen", `Ich teile das erste Glied durch das erste Glied in der Klammer. Dabei muss die Zahl und – falls vorhanden – die Variable herauskommen.`, `${mTexP(f.sum[0])}${COLON}${mTexP(f.inner[0])} = ${pTex([g])}`),
        wl("Probe am zweiten Glied", `Zur Kontrolle multipliziere ich den Faktor mit dem zweiten Glied in der Klammer. Es muss das zweite Glied links herauskommen.`, alignedTex([`${pTex([g])} \\cdot ${mTexP(f.inner[1])} &= ${mTex(f.sum[1])}`, `${pTex(f.sum)} &= ${prodTex(f.F, f.inner)}`])),
      ])],
    };
  }
  const i = randInt(rng, 0, f.inner.length - 1);
  let j = randInt(rng, 0, f.inner.length - 1);
  while (j === i) j = randInt(rng, 0, f.inner.length - 1);
  const left = tgap(pTip([absM(f.sum[i])]), keys, { ...extra, powers: true, mistakes: [
    { term: pTip([absM(f.inner[i])]), message: "Links steht die Summe vor dem Ausklammern: Multipliziere das Glied aus der Klammer mit dem Faktor." },
    { term: pTip([mneg(absM(f.sum[i]))]), message: "Das Vorzeichen steht schon vor der Lücke." },
  ] });
  const right = tgap(pTip([absM(f.inner[j])]), keys, { ...extra, powers: true, mistakes: [
    { term: pTip([absM(f.sum[j])]), message: `Teile das Glied durch $${pTex([f.F])}$.` },
    { term: pTip([mneg(absM(f.inner[j]))]), message: "Das Vorzeichen steht schon vor der Lücke." },
  ] });
  return {
    steps: [withW(step(
      "Ergänze die beiden Lücken.",
      [join([...polyGap(f.sum, i, left), ` = ${facPart(f.F)}(`, ...polyGap(f.inner, j, right), ")"], "")],
      `Nimm $${mTex(absM(f.sum[j]))}$ links und den Faktor $${mTexP(absM(f.F))}$: Mit welcher Rechnung bekommst du das fehlende Klammerglied?`,
      `$${pTex(f.sum)} = ${prodTex(f.F, f.inner)}$`,
    ), [
      wl("Gleichung lesen", `Links steht eine Summe, rechts ein Produkt aus dem Faktor $${pTex([f.F])}$ und einer Klammer. In beiden Teilen fehlt ein Glied.`, `${boxed(f.sum, i)} = ${facPart(f.F)}(${boxed(f.inner, j)})`),
      wl("Linke Lücke: multiplizieren", `Das Glied in der Klammer, $${mTex(absM(f.inner[i]))}$, wurde mit dem Faktor multipliziert. Ich rechne wieder zurück: Faktor mal Glied.`, `${pTex([f.F])} \\cdot ${mTexP(absM(f.inner[i]))} = ${mTex(absM(f.sum[i]))}`),
      wl("Rechte Lücke: teilen", `Das Glied links, $${mTex(absM(f.sum[j]))}$, wurde durch den Faktor geteilt. Ich teile also durch den Faktor.`, `${mTex(absM(f.sum[j]))}${COLON}${mTexP(f.F)} = ${mTex(absM(f.inner[j]))}`),
      wl("Probe", "Die ganze Gleichung stimmt, wenn man das Produkt wieder ausmultipliziert.", alignedTex([`${prodTex(f.F, f.inner)} &= ${distribTex(f.F, f.inner)}`, `&= ${pTex(f.sum)}`])),
    ])],
  };
}

// ausklammern-vollstaendig -------------------------------------------------------------

function vollFac(rng: Rng, level: Level): { f: Fac; shownF: Mn } | null {
  const complete = coin(rng, 0.3);
  if (level === 1) {
    const g = pick(rng, [4, 6, 8, 9, 10, 12]);
    const [u, w] = twoVars(rng);
    const [p, q] = coprimePair(rng, 1, 7);
    const F = mn(g);
    const ff = fac(F, [mn(p, u), mn(coin(rng) ? -q : q, coin(rng, 0.6) ? w : "")]);
    const divs = [2, 3, 4, 5, 6, 8, 9].filter((d) => d < g && g % d === 0);
    return { f: ff, shownF: complete ? F : mn(pick(rng, divs)) };
  }
  if (level === 2) {
    const f = varFac(rng, 2);
    if (f.F.c.n < 2) return null;
    return { f, shownF: complete ? f.F : coin(rng, 0.7) ? mn(f.F.c) : { c: Q(1), e: f.F.e } };
  }
  const f = varFac(rng, 3);
  if (!f.inner.some(one)) return null;
  const opts: Mn[] = [];
  if (f.F.c.n > 1) opts.push({ c: Q(1), e: f.F.e }, mn(f.F.c));
  for (const v of Object.keys(f.F.e)) {
    const e = { ...f.F.e, [v]: f.F.e[v] - 1 };
    opts.push({ c: f.F.c, e });
  }
  const good = opts.filter((o) => deg0(o) || o.c.n > 1);
  if (!good.length) return null;
  return { f, shownF: complete ? f.F : pick(rng, good) };
}
const deg0 = (o: Mn) => Object.values(o.e).some((k) => k > 0);

function ausklammernVollstaendig(level: Level, rng: Rng): Draft {
  let got: ReturnType<typeof vollFac> = null;
  while (!got) got = vollFac(rng, level);
  const { f, shownF } = got;
  const shownInner = pdivm(f.sum, shownF);
  const innerNums = shownInner.map((t) => Math.abs(t.c.n));
  const complete = samePoly1(shownF, f.F);
  const name = pick(rng, NAMES);
  const keys = varsOf(f.sum);
  return {
    intro: [text(`${name} hat ausgeklammert:`), { t: "math", tex: `${pTex(f.sum)} = ${prodTex(shownF, shownInner)}` }],
    steps: [
      withW(step(
        "Wurde so weit wie möglich ausgeklammert?",
        [{ t: "choice", options: ["ja, vollständig", "nein, da geht noch mehr"], answer: [complete ? 0 : 1], mistakes: [complete
          ? { option: 1, message: "Schau in die Klammer: Haben die Glieder dort noch einen gemeinsamen Faktor?" }
          : { option: 0, message: "Schau in die Klammer: Die Glieder dort haben noch einen gemeinsamen Faktor." }] }],
        `Nimm die Klammer $${pTex(shownInner)}$: Welche Teiler haben ${innerNums.join(" und ")}, und steckt eine Variable in allen Gliedern?`,
        complete ? `In der Klammer $${pTex(shownInner)}$ haben die Glieder keinen gemeinsamen Faktor mehr.` : `In der Klammer $${pTex(shownInner)}$ steckt noch $${pTex([pdivm([f.F], shownF)[0]])}$ in jedem Glied.`,
      ), complete ? [
        wl("Klammer ansehen", `${name} hat $${prodTex(shownF, shownInner)}$ geschrieben. Ich schaue in die Klammer $${pTex(shownInner)}$: Steckt in allen Gliedern noch eine gemeinsame Zahl oder Variable?`, `${pTex(f.sum)} = ${prodTex(shownF, shownInner)}`),
        wl("Gemeinsamen Teiler suchen", `Die Zahlen vor den Gliedern sind ${shownInner.map((t) => Math.abs(t.c.n)).join(" und ")}. Ihr größter gemeinsamer Teiler ist 1. ${shownInner.some((t) => Object.keys(t.e).length === 0) ? "Außerdem hat ein Glied gar keine Variable." : "Auch keine Variable steckt in allen Gliedern."}`, `\\text{ggT}(${shownInner.map((t) => Math.abs(t.c.n)).join(", ")}) = 1`),
        wl("Ergebnis", "Es lässt sich nichts mehr ausklammern. Also wurde vollständig ausgeklammert.", `${pTex(f.sum)} = ${prodTex(f.F, f.inner)}`),
      ] : (() => {
        const R = pdivm([f.F], shownF)[0];
        return [
          wl("Klammer ansehen", `${name} hat $${prodTex(shownF, shownInner)}$ geschrieben. Ich schaue in die Klammer $${pTex(shownInner)}$: Steckt in allen Gliedern noch eine gemeinsame Zahl oder Variable?`, `${pTex(f.sum)} = ${prodTex(shownF, shownInner)}`),
          wl("Gemeinsamen Teiler suchen", `Ja: Alle Glieder in der Klammer lassen sich noch durch $${pTex([R])}$ teilen. Ich teile jedes Glied.`, alignedTex(shownInner.map((t, i) => `${mTexP(t)}${COLON}${mTexP(R)} &= ${mTex(f.inner[i])}`))),
          wl("Ergebnis", `Es geht noch mehr: Der Faktor $${pTex([R])}$ kommt zusätzlich vor die Klammer. Also wurde noch nicht vollständig ausgeklammert.`, `${prodTex(shownF, shownInner)} = ${prodTex(f.F, f.inner)}`),
        ];
      })()),
      complete ? probeStep(f, keys, level === 3 ? { powers: true } : powersFor(f.sum)) : withW(retry(step(
        "Schreibe den Term vollständig ausgeklammert.",
        [text(`$${pTex(f.sum)} = $`, tgap(prodTip(f.F, f.inner), keys, { form: "factored", mistakes: facMistakes(f), ...(level === 3 ? { powers: true } : powersFor(f.sum)) }))],
        `Nimm $${pTex(f.sum)}$: Welcher Faktor steckt in allen Gliedern?`,
        facExplain(f),
      ), `Multipliziere $${mTexP(shownF)}$ mit dem ersten Glied in der Klammer: Das ergibt $${mTex(f.sum[0])}$. In der Klammer steckt aber noch ein gemeinsamer Faktor.`), facWorked(f)),
    ],
  };
}

/** Probe statt Abschreiben: das (richtige) ausgeklammerte Ergebnis wieder ausmultiplizieren */
function probeStep(f: Fac, keys: string[], extra: Partial<TermGap> = {}): Step {
  const t = prodTex(f.F, f.inner);
  return withW(retry(step(
    "Mach zur Kontrolle die Probe: Multipliziere wieder aus.",
    [text(`$${t} = $`, tgap(pTip(f.sum), keys, { form: "combined", ...extra, mistakes: facMistakes(f).length ? f.inner.map((_, i) => ({ term: pTip(f.sum.map((u, k) => (k === i ? f.inner[k] : u))), message: "Multipliziere jedes Glied in der Klammer mit dem Faktor davor." })) : [] }))],
    `Nimm den Faktor $${mTex(f.F)}$ und die Klammer $${pTex(f.inner)}$: Welche Vorzeichen entstehen beim Ausmultiplizieren?`,
    `$${t} = ${pTex(f.sum)}$ – das ist wieder der Ausgangsterm.`,
  ), `Multipliziere $${mTex(f.F)}$ mit $${mTexP(f.inner[0])}$: Das ergibt $${mTex(f.sum[0])}$. Prüfe so auch die weiteren Glieder.`), [...probeWorked(f.F, f.inner), wl("Vergleichen", `Es kommt wieder $${pTex(f.sum)}$ heraus – der Ausgangsterm. Das Ausklammern war richtig.`)]);
}

// ausklammern-fehler -------------------------------------------------------------------

function ausklammernFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const correct = coin(rng, 0.45);
  let f: Fac;
  let shown: string;
  let shownP: P;
  let why: string;
  let shownF: Mn = mn(1);
  let shownI: P = [];
  if (level === 1) {
    const [u, w] = twoVars(rng);
    const g = randInt(rng, 2, 6) * (coin(rng) ? -1 : 1);
    const [p, q] = coprimePair(rng, 1, 9);
    f = fac(mn(g), [mn(p, u), mn(coin(rng) ? q : -q, coin(rng, 0.6) ? "" : w)]);
    const wrongInner = [f.inner[0], mneg(f.inner[1])];
    shownP = correct ? f.inner : wrongInner;
    shown = prodTex(f.F, shownP);
    shownF = f.F; shownI = shownP;
    why = g < 0 ? "Bei einem negativen Faktor ändert sich das Vorzeichen jedes Glieds in der Klammer." : "Beim Ausklammern einer positiven Zahl bleibt das Rechenzeichen vor jedem Glied erhalten.";
  } else if (level === 2) {
    if (coin(rng)) {
      const [u] = twoVars(rng);
      const g = randInt(rng, 2, 6);
      const [p, q] = coprimePair(rng, 2, 9);
      f = fac(mn(g), [mn(p, u), mn(q)]);
      const i = randInt(rng, 0, 1);
      shownP = correct ? f.inner : f.inner.map((t, k) => (k === i ? f.sum[k] : t));
      shown = prodTex(f.F, shownP);
      shownF = f.F; shownI = shownP;
      why = "Ein Glied in der Klammer wurde nicht durch den Faktor geteilt.";
    } else {
      const [a, b] = twoVars(rng);
      const k = randInt(rng, 2, 7);
      // k·a·b + b = b(ka + 1); falsch: kb(a + 1)
      f = fac(mn(1, b), [mn(k, a), mn(coin(rng) ? 1 : -1)]);
      shownP = f.inner;
      const wrongF = mn(k, b);
      shown = correct ? prodTex(f.F, f.inner) : prodTex(wrongF, [mn(1, a), f.inner[1]]);
      shownF = correct ? f.F : wrongF; shownI = correct ? f.inner : [mn(1, a), f.inner[1]];
      why = `Die Zahl ${k} steckt nicht in jedem Glied – sie darf nicht mit ausgeklammert werden.`;
    }
  } else {
    const [x, y] = twoVars(rng);
    if (coin(rng)) {
      // Glied ohne die Variable: 6x² + 9x + 3 = 3x(2x + 3 + 1)
      const g = randInt(rng, 2, 5);
      let cs: number[];
      do cs = [randInt(rng, 1, 7), randInt(rng, 1, 7), randInt(rng, 1, 7)]; while (gcdList(cs) !== 1);
      const inner = [mn(cs[0], `${x}2`), mn(coin(rng) ? cs[1] : -cs[1], x), mn(coin(rng) ? cs[2] : -cs[2])];
      f = fac(mn(g), inner);
      shownP = inner;
      shown = correct ? prodTex(f.F, inner) : prodTex(mn(g, x), [mn(cs[0], x), inner[1].c.n > 0 ? mn(cs[1]) : mn(-cs[1]), inner[2]]);
      shownF = correct ? f.F : mn(g, x); shownI = correct ? inner : [mn(cs[0], x), inner[1].c.n > 0 ? mn(cs[1]) : mn(-cs[1]), inner[2]];
      why = `Das Glied $${mTex(f.sum[2], true)}$ enthält kein $${x}$ – also darf $${x}$ nicht ausgeklammert werden.`;
    } else {
      // 1 vergessen: 4xy + 2x = 2x(2y)
      const g = randInt(rng, 2, 6);
      const k = randInt(rng, 2, 7);
      const F: Mn = coin(rng) ? mn(g, x) : mn(g, `${x}${y}`);
      const other = F.e[y] ? mn(k, x) : mn(k, y);
      const inner = coin(rng) ? [other, mn(coin(rng) ? 1 : -1)] : [mn(1), mn(coin(rng) ? k : -k, other.e[x] ? x : y)];
      f = fac(F, inner);
      shownP = inner;
      const iOne = inner.findIndex(one);
      shown = correct ? prodTex(F, inner) : `${mTex(F)}(${mTex(inner[1 - iOne])})`;
      shownF = F; shownI = correct ? inner : [inner[1 - iOne]];
      why = "Wenn ein ganzes Glied ausgeklammert wird, bleibt in der Klammer eine 1 stehen.";
    }
  }
  void shownP;
  const keys = varsOf(f.sum);
  const extra = level === 3 ? { powers: true } : powersFor(f.sum);
  const steps: Step[] = [];
  const shownTerm = shown;
  const shownProbe = probeWorked(shownF, shownI);
  const shownExp = res(pmul([shownF], shownI));
  if (level === 1) {
    const shownExpanded = res(pmul([f.F], correct ? f.inner : [f.inner[0], mneg(f.inner[1])]));
    steps.push(withW(retry(step(
      `Mach die Probe: Multipliziere das Ergebnis von ${name} aus.`,
      [text(`$${shownTerm} = $`, tgap(pTip(shownExpanded), keys, { form: "combined" }))],
      `Nimm $${mTex(shownF)}$ und die Klammer $${pTex(shownI)}$: Was ergibt das Ausmultiplizieren?`,
      `$${shownTerm} = ${pTex(shownExpanded)}$`,
    ), `Multipliziere $${mTex(shownF)}$ mit $${mTexP(shownI[0])}$: Das ergibt $${mTex(shownExpanded[0])}$. So prüfst du das ganze Ergebnis.`), shownProbe));
  }
  steps.push(withW(retry(step(
    `Hat ${name} richtig ausgeklammert?`,
    [rightWrong(correct, "Multipliziere zur Probe aus: Kommt genau der Ausgangsterm heraus?", "Die Probe stimmt: Ausmultipliziert ergibt sich genau der Ausgangsterm.")],
    `Multipliziere $${shownTerm}$ im Kopf aus: Kommt $${pTex(f.sum)}$ heraus?`,
    correct ? `Richtig: $${prodTex(f.F, f.inner)} = ${pTex(f.sum)}$` : `Falsch. ${why}`,
  ), `Rechne zuerst $${mTex(shownF)} \\cdot ${mTexP(shownI[0])} = ${mTex(shownExp[0])}$. Vergleiche dann alle Glieder mit $${pTex(f.sum)}$.`), [...shownProbe, correct
    ? wl("Mit dem Ausgangsterm vergleichen", `Es kommt genau der Ausgangsterm $${pTex(f.sum)}$ heraus. ${name} hat also richtig ausgeklammert.`, `${pTex(shownExp)} = ${pTex(f.sum)}`)
    : wl("Mit dem Ausgangsterm vergleichen", `Der Ausgangsterm war $${pTex(f.sum)}$. Ausmultipliziert kommt aber $${pTex(shownExp)}$ heraus – das ist nicht dasselbe. ${why}`, `${pTex(shownExp)} \\neq ${pTex(f.sum)}`)]));
  // richtige Rechnung: kein Abschreiben – in Stufe 1 ist die Probe schon gemacht, sonst Probe statt Korrektur
  const korrektur = retry(step(
    "Schreibe den Term richtig und vollständig ausgeklammert.",
    [text(`$${pTex(f.sum)} = $`, tgap(prodTip(f.F, f.inner), keys, { form: "factored", mistakes: facMistakes(f), ...extra }))],
    `Nimm $${pTex(f.sum)}$: Welcher Faktor steckt in allen Gliedern?`,
    facExplain(f),
  ), `Teile das erste Glied $${mTex(f.sum[0])}$ durch $${mTexP(f.F)}$: Das ergibt $${mTex(f.inner[0])}$. Teile dann das zweite Glied genauso.`);
  const korrekturW = withW(korrektur, facWorked(f));
  // Stufe 1: Korrekturschritt immer mit, aber nur nach „falsch“ (showIf) – sonst verrät die Schrittzahl das Urteil
  if (level === 1) steps.push({ ...korrekturW, showIf: { step: 1, equals: [1] } });
  else if (correct) steps.push(probeStep(f, keys, extra));
  else steps.push(korrekturW);
  return {
    intro: [text(`${name} hat ausgeklammert:`), { t: "math", tex: `${pTex(f.sum)} = ${shownTerm}` }],
    steps,
  };
}

// ausklammern-begruenden ---------------------------------------------------------------

const DIV_WORD: Record<number, string> = { 2: "gerade", 3: "durch 3 teilbar", 4: "durch 4 teilbar", 5: "durch 5 teilbar", 6: "durch 6 teilbar", 7: "durch 7 teilbar", 8: "durch 8 teilbar", 9: "durch 9 teilbar" };

function ausklammernBegruenden(level: Level, rng: Rng): Draft {
  const v = pick(rng, ["n", "k", "m", "z", "a", "x"]);
  if (level === 3) {
    const k = randInt(rng, 1, 9);
    const shape = randInt(rng, 0, 2);
    const inner: P = [mn(1, v), mn(k)];
    const sum = pmul([mn(1, v)], inner);
    const shownSum = shape === 1 ? [sum[1], sum[0]] : sum;
    const even = k % 2 !== 0;
    const other = pTex(inner);
    const correct = even
      ? `Immer gerade: $${v}$ und $${other}$ sind abwechselnd gerade und ungerade – einer der Faktoren ist immer gerade.`
      : `Nicht immer gerade: Für ungerades $${v}$ ist auch $${other}$ ungerade, und ungerade mal ungerade ist ungerade.`;
    const wrong = [
      { text: even ? `Nicht immer gerade: Für ungerades $${v}$ ist auch $${other}$ ungerade.` : `Immer gerade: $${v}$ und $${other}$ sind abwechselnd gerade und ungerade – einer der Faktoren ist immer gerade.`, message: `Setze eine ungerade Zahl für $${v}$ ein: Ist $${other}$ dann gerade oder ungerade?` },
      { text: `Immer gerade, weil $${v}^2$ immer gerade ist.`, message: `Setze $${v} = 3$ ein: $3^2 = 9$ ist ungerade.` },
      { text: `Immer gerade, weil in $${v}(${other})$ zwei Faktoren vorkommen.`, message: "Auch 3 · 5 hat zwei Faktoren und ist ungerade. Entscheidend ist, ob ein Faktor gerade ist." },
    ];
    return {
      intro: [text(`Prüfe die Behauptung: Für jede natürliche Zahl $${v}$ ist $${pTex(shownSum)}$ eine gerade Zahl.`)],
      steps: [
        withW(retry(step("Klammere aus.", [text(`$${pTex(shownSum)} = $`, tgap(prodTip(mn(1, v), shape === 1 ? [inner[1], inner[0]] : inner), [v], { form: "factored" }))],
          `Welcher Faktor steckt in $${v}^2$ und in $${mTex(sum[1])}$?`, `$${pTex(shownSum)} = ${v}(${other})$`),
        `Teile $${mTex(sum[0])}$ durch $${v}$: Das ergibt $${mTex(inner[0])}$.`),
        facWorked({ sum: shownSum, F: mn(1, v), inner: shape === 1 ? [inner[1], inner[0]] : inner })),
        withW(step("Stimmt die Behauptung? Wähle die passende Begründung.", [choiceOf(rng, correct, wrong)],
          `Probiere ein gerades und ein ungerades $${v}$ aus. Ist einer der Faktoren $${v}$ und $${other}$ immer gerade?`,
          `$${pTex(shownSum)} = ${v}(${other})$. ${even ? `Der Abstand ${Math.abs(k)} ist ungerade: Von $${v}$ und $${other}$ ist genau eine Zahl gerade, also ist das Produkt gerade.` : `Der Abstand ${Math.abs(k)} ist gerade: Ist $${v}$ ungerade, ist auch $${other}$ ungerade – das Produkt ist dann ungerade (z. B. $${v} = ${k < 0 ? -k + 1 : 1}$: $${k < 0 ? -k + 1 : 1} \\cdot ${k < 0 ? 1 : 1 + k} = ${k < 0 ? -k + 1 : 1 + k}$).`}`),
        [
          wl("Zwei Faktoren", `Nach dem Ausklammern steht ein Produkt aus den Faktoren $${v}$ und $${other}$. Ein Produkt ist gerade, wenn mindestens ein Faktor gerade ist.`, `${pTex(shownSum)} = ${v}(${other})`),
          wl("Gerades und ungerades " + v, `Ist $${v}$ gerade, ist das Produkt gerade. Ist $${v}$ ungerade, kommt es auf $${other}$ an: Der Abstand der beiden Faktoren ist ${Math.abs(k)}, also ${even ? "ungerade – dann ist einer von beiden gerade." : "gerade – dann sind beide ungerade."}`, even ? `${v} \\text{ ungerade} \\Rightarrow ${other} \\text{ gerade}` : `${v} \\text{ ungerade} \\Rightarrow ${other} \\text{ ungerade}`),
          wl("Ergebnis", correct),
        ]),
      ],
    };
  }
  interface Claim { intro: string; terms: P[]; divisor: number }
  let claim: Claim;
  const [a, b] = pick(rng, [["a", "b"], ["m", "n"], ["k", "l"], ["p", "q"], ["x", "y"], ["r", "s"], ["u", "v"]]);
  if (level === 1) {
    const c = pick(rng, [3, 3, 3, 5]);
    const d = c === 3 ? pick(rng, [1, 1, 2, 3, 4]) : pick(rng, [1, 1, 2]);
    const smallest = coin(rng);
    const offs = Array.from({ length: c }, (_, i) => (smallest ? i * d : (i - c + 1) * d));
    const word = c === 3 ? "drei" : "fünf";
    const what = d === 1 ? `${word} aufeinanderfolgenden natürlichen Zahlen` : `${word} natürlichen Zahlen, die jeweils um ${d} größer werden`;
    claim = { intro: `Behauptung: Die Summe von ${what}${d === 1 ? "" : ","} ist immer durch ${c} teilbar. Die ${smallest ? "kleinste" : "größte"} Zahl heißt $${v}$.`, terms: offs.map((o) => (o ? [mn(1, v), mn(o)] : [mn(1, v)])), divisor: c };
  } else {
    const kind = randInt(rng, 0, 5);
    if (kind === 0) claim = { intro: `Behauptung: Die Summe zweier gerader Zahlen ist gerade. Schreibe die Zahlen als $2${a}$ und $2${b}$.`, terms: [[mn(2, a)], [mn(2, b)]], divisor: 2 };
    else if (kind === 1) claim = { intro: `Behauptung: Die Summe zweier ungerader Zahlen ist gerade. Schreibe die Zahlen als $2${a} + 1$ und $2${b} + 1$.`, terms: [[mn(2, a), mn(1)], [mn(2, b), mn(1)]], divisor: 2 };
    else if (kind === 2) { const k = randInt(rng, 3, 9); claim = { intro: `Behauptung: Die Summe zweier Vielfacher von ${k} ist durch ${k} teilbar. Schreibe die Zahlen als $${k}${a}$ und $${k}${b}$.`, terms: [[mn(k, a)], [mn(k, b)]], divisor: k }; }
    else if (kind === 3) claim = { intro: `Behauptung: Die Summe von drei aufeinanderfolgenden geraden Zahlen ist durch 6 teilbar. Die kleinste heißt $2${v}$.`, terms: [[mn(2, v)], [mn(2, v), mn(2)], [mn(2, v), mn(4)]], divisor: 6 };
    else if (kind === 4) claim = { intro: `Behauptung: Die Summe von drei aufeinanderfolgenden ungeraden Zahlen ist durch 3 teilbar. Die kleinste heißt $2${v} + 1$.`, terms: [[mn(2, v), mn(1)], [mn(2, v), mn(3)], [mn(2, v), mn(5)]], divisor: 3 };
    else claim = { intro: `Behauptung: Die Summe von zwei aufeinanderfolgenden geraden Zahlen ist gerade. Die kleinere heißt $2${v}$.`, terms: [[mn(2, v)], [mn(2, v), mn(2)]], divisor: 2 };
  }
  const total = res(padd(...claim.terms));
  const g = claim.divisor;
  const inner = pdivm(total, mn(g));
  const keys = varsOf(total);
  const shownSum = claim.terms.map((t) => (t.length > 1 ? `(${pTex(t)})` : pTex(t))).join(" + ");
  const prop = DIV_WORD[g];
  const correct = `$${g}(${pTex(inner)})$ ist ${g} mal eine ganze Zahl, also ${prop}.`;
  const wrong = [
    { text: `In $${pTex(total)}$ kommt die Zahl ${g} vor.`, message: `Auch $${g}${v} + 1$ enthält eine ${g} – und ist nicht immer ${prop}. Entscheidend ist der Faktor ${g} vor der Klammer.` },
    { text: `$${pTex(inner)}$ ist immer ${prop}.`, message: `Setze eine Zahl ein: $${pTex(inner)}$ ist nicht immer ${prop}. Entscheidend ist der Faktor ${g} vor der Klammer.` },
    { text: `Es stimmt, weil es für $${keys[0]} = 1$ stimmt.`, message: "Ein Beispiel ist noch keine Begründung für alle Zahlen." },
  ];
  const simple = claim.terms.every((t) => t.length === 1);
  return {
    intro: [text(claim.intro)],
    steps: [
      ...(simple ? [] : [withW(maybeRetry(step("Schreibe die Summe als Term und fasse zusammen.", [text(`$${shownSum} = $`, tgap(pTip(total), keys, { form: "combined" }))],
        `Zähle die ${claim.terms.length} Summanden: Wie viele Glieder mit $${v}$ und wie viele reine Zahlen ergeben sie?`, `$${shownSum} = ${pTex(total)}$`), claim.terms.length > 2
        ? `Addiere zuerst $${pTex(claim.terms[0])}$ und $${pTex(claim.terms[1])}$: Das ergibt $${pTex(padd(claim.terms[0], claim.terms[1]))}$. Danach kommen die übrigen Glieder dazu.`
        : undefined), [
        wl("Klammern weglassen", "Bei einer Summe von Summen kann ich die Klammern einfach weglassen, denn vor jeder Klammer steht ein Plus.", `${shownSum} = ${pTex(claim.terms.flat())}`),
        wl("Zusammenfassen", `Ich zähle die Glieder mit $${v}$ zusammen und addiere die Zahlen für sich.`, `= ${pTex(total)}`),
      ])]),
      withW(retry(step(`Klammere ${g} aus.`, [text(`$${pTex(total)} = $`, tgap(prodTip(mn(g), inner), keys, { form: "factored" }))],
        `Nimm $${pTex(total)}$: Wie oft steckt ${g} in jedem Glied?`, `$${pTex(total)} = ${g}(${pTex(inner)})$`), `Teile das erste Glied $${mTex(total[0])}$ durch ${g}: Das ergibt $${mTex(inner[0])}$.`), facWorked({ sum: total, F: mn(g), inner })),
      withW(step("Warum stimmt die Behauptung?", [choiceOf(rng, correct, wrong)],
        `Setze für $${keys[0]}$ 3 Zahlen ein: Ist $${pTex(total)}$ jedes Mal ${prop}?`, `$${pTex(total)} = ${g}(${pTex(inner)})$: ${g} mal eine ganze Zahl ist ${prop}.`), [
        wl("Produkt lesen", `Nach dem Ausklammern steht da ein Produkt: ${g} mal die Klammer $${pTex(inner)}$.`, `${pTex(total)} = ${g}(${pTex(inner)})`),
        wl("Klammer ist eine ganze Zahl", `Egal, welche natürliche Zahl ich für $${keys[0]}$ einsetze: $${pTex(inner)}$ ist wieder eine ganze Zahl. Ein Beispiel allein beweist nichts, aber diese Überlegung gilt für jede Zahl.`),
        wl("Ergebnis", `${g} mal eine ganze Zahl ist ${prop}. Das gilt für jedes $${keys[0]}$ – die Behauptung stimmt.`),
      ]),
    ],
  };
}

// ===========================================================================
// 3.7 Ausmultiplizieren von zwei Klammern
// ===========================================================================

/** Rechteck aus Teilflächen: Teilstrecken oben (Breite) und links (Höhe), optional Beschriftung der Teilflächen */
function rectFigure(top: { label: string; len: number }[], left: { label: string; len: number }[], cells?: string[][], old?: { top: { label: string; len: number }[]; left: { label: string; len: number }[] } | "keep"): Content {
  const build = (T: typeof top, L: typeof left, x0: number, y0: number, pad: number): Extract<Content, { t: "figure" }> => {
    const items: FigureItem[] = [];
    let y = y0;
    L.forEach((Lr, r) => {
      let x = x0;
      T.forEach((Tc, c) => {
        items.push({
          k: "polygon", points: [[x, y], [x + Tc.len, y], [x + Tc.len, y + Lr.len], [x, y + Lr.len]],
          sideLabels: [r === 0 ? Tc.label : null, null, null, c === 0 ? Lr.label : null],
          ...(cells ? { label: cells[r][c] } : {}), ...(r === 0 && c === 0 ? { fill: true } : {}),
        });
        x += Tc.len;
      });
      y += Lr.len;
    });
    const w = T.reduce((sum, t) => sum + t.len, 0), h = L.reduce((sum, t) => sum + t.len, 0);
    return pad ? { t: "figure", width: Math.ceil(x0 + w + pad), height: Math.ceil(y0 + h + pad), items } : { t: "figure", width: x0 + w, height: y0 + h, items };
  };
  // Neu: kein leerer Rand (der Rahmen wird in figureFrame um die Seitenbeschriftungen erweitert) – sonst bleibt die Figur auf dem Handy klein.
  // Der Fingerabdruck (taskKey) bleibt der der früheren Zeichnung (keyAs).
  // old = "keep": Zeichnung unverändert (Bildkarten: dort zählt keyAs nicht für den Fingerabdruck)
  if (old === "keep") return build(top, left, 2.2, 1.8, 1);
  const fig = build(top, left, 0, 0, 0);
  fig.keyAs = [build(old?.top ?? top, old?.left ?? left, 2.2, 1.8, 1)];
  return fig;
}

/** gezeichnete Länge einer Zahl (nicht maßstäblich, aber monoton) */
const lenOf = (n: number) => Math.round((1.2 + 0.45 * n) * 10) / 10;
/** Anzeige eines Monoms/einer Summe als Klartext für Zeichnungen (x + 3, 2a) */
const plain = (p: P) => pTex(p).replace(/\^\{?2\}?/g, "²").replace(/-/g, "−").replace(/\s+/g, " ");

const SUB = ["₁", "₂", "₃", "₄"];

/** Fehler beim Ausmultiplizieren zweier Klammern: Teilprodukt vergessen, nur „erstes mal erstes + letztes mal letztes“, Vorzeichen */
function twoBracketMistakes(p: P, q: P) {
  const parts = partials(p, q);
  const out: { term: string; message: string; code: string; tag: string }[] = [];
  if (p.length === 2 && q.length === 2) {
    out.push({ term: pTip(norm([mmul(p[0], q[0]), mmul(p[1], q[1])])), message: "Es fehlen Teilprodukte: Jedes Glied der ersten Klammer wird mit jedem Glied der zweiten multipliziert – das sind vier Produkte.", code: "klammern2.nur-zwei", tag: "nur zwei Produkte" });
  }
  parts.forEach((_, i) => {
    out.push({ term: pTip(norm(parts.filter((__, k) => k !== i))), message: "Ein Teilprodukt fehlt. Jedes Glied der ersten Klammer mal jedes Glied der zweiten.", code: "klammern2.teilprodukt-fehlt", tag: "Teilprodukt fehlt" });
  });
  parts.forEach((t, i) => {
    if (t.c.n === 0) return;
    out.push({ term: pTip(norm(parts.map((u, k) => (k === i ? mneg(u) : u)))), message: "Prüfe die Vorzeichen der Teilprodukte: Minus mal Plus ergibt Minus, Minus mal Minus ergibt Plus.", code: "klammern2.vorzeichen", tag: "Vorzeichen" });
  });
  return out;
}

const prodTex2 = (p: P, q: P) => `(${pTex(p)})(${pTex(q)})`;
const expandExplain = (p: P, q: P) => `$${prodTex2(p, q)} = ${pTex(partials(p, q))} = ${pTex(res(pmul(p, q)))}$`;

// klammern2-flaechenmodell -------------------------------------------------------------

function klammern2Flaechenmodell(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const x = pick(rng, ["x", "a", "y", "t", "n"]);
    const [p, q] = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2).sort((u, w) => u - w);
    const s = p + q, t = p * q;
    const cands: [number, number][] = [];
    for (let i = 1; i <= 12; i++) for (let j = i; j <= 12; j++) {
      if (i === p && j === q) continue;
      if (i + j === s || i * j === t || (i === s && j === t) || (i === Math.min(s, t) && j === Math.max(s, t))) cands.push([i, j]);
    }
    const wrong = shuffle(rng, cands).slice(0, 3);
    if (wrong.length < 3) return klammern2Flaechenmodell(level, rng);
    const all = shuffle(rng, [[p, q] as [number, number], ...wrong]);
    const names = ["A", "B", "C", "D"];
    const card = ([i, j]: [number, number]) => rectFigure([{ label: x, len: 5 }, { label: String(i), len: lenOf(i) * 0.7 }], [{ label: x, len: 5 }, { label: String(j), len: lenOf(j) * 0.7 }], undefined, "keep");
    const correct = all.findIndex(([i, j]) => i === p && j === q);
    const sum = res(pmul([mn(1, x), mn(p)], [mn(1, x), mn(q)]));
    return {
      steps: [withW(step(
        `Welches Rechteck hat den Flächeninhalt $${pTex(sum)}$?`,
        [{ t: "choice", options: names, cards: all.map(card), answer: [correct], mistakes: all.map(([i, j], k) => ({ i, j, k })).filter((o) => o.k !== correct).map(({ i, j, k }) => ({
          option: k,
          message: i + j === s ? `Die beiden Streifen ergeben zusammen $${s}${x}$ – aber das kleine Eckstück hat den Inhalt ${i * j}, nicht ${t}.`
            : i * j === t ? `Das Eckstück hat den Inhalt ${t} – aber die beiden Streifen ergeben zusammen $${i + j}${x}$, nicht $${s}${x}$.`
              : `Die Zahlen aus dem Term sind nicht die Seitenlängen. Welche zwei Zahlen ergeben addiert ${s} und multipliziert ${t}?`,
        })) }],
        `Die zwei Streifen ergeben zusammen $${s}${x}$, das kleine Eckstück hat den Inhalt ${t}. Welche zwei Zahlen passen?`,
        `$(${x} + ${p})(${x} + ${q}) = ${pTex(partials([mn(1, x), mn(p)], [mn(1, x), mn(q)]))} = ${pTex(sum)}$, denn $${p} + ${q} = ${s}$ und $${p} \\cdot ${q} = ${t}$.`,
      ), [
        wl("Fläche zerlegen", `Ein Rechteck mit den Seiten $${x} + i$ und $${x} + j$ besteht aus einem Quadrat ($${x} \\cdot ${x}$), zwei Streifen ($i \\cdot ${x}$ und $j \\cdot ${x}$) und einem kleinen Eckstück ($i \\cdot j$). Hier sind $i$ und $j$ die gesuchten Zahlen.`, `(${x} + i)(${x} + j) = ${x}^2 + i${x} + j${x} + i \\cdot j = ${x}^2 + (i + j)${x} + i \\cdot j`),
        wl("Zahlen suchen", `Der Term $${pTex(sum)}$ sagt: Die beiden Streifen ergeben zusammen $${s}${x}$, also ist $i + j = ${s}$. Das Eckstück hat den Inhalt ${t}, also ist $i \\cdot j = ${t}$.`, `i + j = ${s} \\qquad i \\cdot j = ${t}`),
        wl("Rechteck wählen", `Die Zahlen ${p} und ${q} erfüllen beides: ${p} + ${q} = ${s} und ${p} · ${q} = ${t}. Das ist Rechteck ${names[correct]}. Bei den anderen Rechtecken stimmt höchstens die Summe der Streifen oder der Inhalt des Eckstücks, aber nie beides.`, `(${x} + ${p})(${x} + ${q}) = ${pTex(sum)}`, [card([p, q])]),
      ])],
    };
  }
  let top: P, left: P;
  if (level === 1) {
    const x = pick(rng, ["x", "a", "y", "t", "n", "s", "z"]);
    const [p, q] = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2);
    top = [mn(1, x), mn(p)];
    left = [mn(1, x), mn(q)];
  } else {
    const set = pick(rng, [["a", "b", "c", "d"], ["p", "q", "r", "s"], ["u", "v", "x", "y"], ["k", "m", "n", "p"], ["a", "b", "x", "y"]]);
    const k = () => pick(rng, [1, 1, 1, 2, 3]);
    top = [mn(k(), set[0]), mn(k(), set[1])];
    left = [mn(k(), set[2]), mn(k(), set[3])];
  }
  const keys = varsOf(top, left);
  // gezeichnete Längen kurz halten (insgesamt ≤ ≈ 7 Einheiten): so passt die Figur auf dem Handy ohne Scrollen und mit lesbarer Schrift
  const len = (t: Mn) => (isConst(t) ? 2.2 + 0.12 * Math.abs(t.c.n) : 3.2 + Math.min(4, Math.abs(t.c.n) - 1) * 0.3);
  const lenOld = (t: Mn) => (isConst(t) ? lenOf(t.c.n) : 4 + (t.c.n - 1) * 1.5);
  const fig = rectFigure(top.map((t) => ({ label: plain([t]), len: len(t) })), left.map((t) => ({ label: plain([t]), len: len(t) })), [["A₁", "A₂"], ["A₃", "A₄"]],
    { top: top.map((t) => ({ label: plain([t]), len: lenOld(t) })), left: left.map((t) => ({ label: plain([t]), len: lenOld(t) })) });
  const cells = [mmul(top[0], left[0]), mmul(top[1], left[0]), mmul(top[0], left[1]), mmul(top[1], left[1])];
  const sum = res(pmul(top, left));
  const cellGaps = cells.map((c) => tgap(pTip([c]), keys, { form: "combined" }));
  return {
    intro: [fig],
    steps: [
      withW(step(
        "Gib den Flächeninhalt jeder Teilfläche an.",
        [{ t: "table", head: [["Teilfläche"], ["Flächeninhalt"]], rows: cells.map((_, i) => [[`A${SUB[i]}`], [cellGaps[i]]]) }],
        `Nimm A₁, die Teilfläche oben links: Welche Länge hat ihre obere Seite, welche ihre linke?`,
        cells.map((c, i) => `$A_${i + 1} = ${mTex(c)}$`).join(", "),
      ), [
        wl("Teilflächen sind Rechtecke", "Jede Teilfläche ist ein Rechteck. Ihr Flächeninhalt ist die Breite (oben) mal die Höhe (links).", undefined,
          [rectFigure(top.map((t) => ({ label: plain([t]), len: len(t) })), left.map((t) => ({ label: plain([t]), len: len(t) })), [[plain([cells[0]]), plain([cells[1]])], [plain([cells[2]]), plain([cells[3]])]])]),
        wl("Flächeninhalte berechnen", `Ich multipliziere für jede Teilfläche die Seite oben mit der Seite links.`, alignedTex(cells.map((c, i) => `A_${i + 1} &= ${mTexP(top[i % 2])} \\cdot ${mTexP(left[Math.floor(i / 2)])} = ${mTex(c)}`))),
      ]),
      withW(step(
        "Schreibe den Flächeninhalt des ganzen Rechtecks als Produkt (erst die Breite, dann die Höhe) und als Summe.",
        [join(["A = (", tgap(pTip(top), keys, { mistakes: [{ term: pTip(left), message: "Das ist die Höhe (links). Zuerst kommt die Breite (oben)." }] }), ") \\cdot (", tgap(pTip(left), keys, { mistakes: [{ term: pTip(top), message: "Das ist die Breite (oben). Hier kommt die Höhe (links)." }] }), ") = ", tgap(pTip(sum), keys, { form: "combined", mistakes: twoBracketMistakes(top, left) })], "")],
        `Welche Summe ergeben die 2 Teilstrecken $${mTex(top[0])}$ und $${mTex(top[1])}$ zur ganzen Breite?`,
        `$A = ${prodTex2(top, left)} = ${pTex(cells)}${pTex(cells) === pTex(sum) ? "" : ` = ${pTex(sum)}`}$`,
      ), [
        wl("Breite mal Höhe", `Die ganze Breite ist die Summe der Teilstrecken oben: $${pTex(top)}$. Die ganze Höhe ist die Summe links: $${pTex(left)}$. Der Flächeninhalt ist Breite mal Höhe.`, `A = (${pTex(top)}) \\cdot (${pTex(left)})`),
        wl("Teilflächen addieren", `Das große Rechteck besteht aus den vier Teilflächen. Ich addiere ihre Inhalte aus dem ersten Schritt. ${combineSentence(cells, sum)}`, alignedTex([`A &= ${pTex(cells)}`, ...(pTex(cells) === pTex(sum) ? [] : [`&= ${pTex(sum)}`])])),
      ]),
    ],
  };
}

// klammern2-tabelle --------------------------------------------------------------------

function klammern2Tabelle(level: Level, rng: Rng): Draft {
  const x = pick(rng, ["x", "a", "y", "t", "n", "b", "z"]);
  let p: P, q: P;
  if (level === 1) {
    p = [mn(pick(rng, [1, 1, 2, 3]), x), mn(randInt(rng, 1, 9))];
    do q = [mn(1, x), mn(randInt(rng, 1, 9))]; while (pTex(q) === pTex(p));
    if (coin(rng)) [p, q] = [q, p];
  } else if (level === 2) {
    p = [mn(randInt(rng, 1, 4), x), mn(nz(rng, -9, 9))];
    q = [mn(randInt(rng, 1, 3), x), mn(nz(rng, -9, 9))];
    if (coin(rng, 0.3)) p = [p[1], p[0]];
  } else {
    const y = pick(rng, ["y", "b", "s"].filter((v) => v !== x));
    if (coin(rng)) {
      p = [mn(1, x), mn(nz(rng, -6, 6))];
      q = [mn(1, `${x}2`), mn(nz(rng, -6, 6), x), mn(nz(rng, -9, 9))];
    } else {
      p = [mn(randInt(rng, 1, 3), x), mn(nz(rng, -5, 5), y)];
      q = [mn(1, x), mn(nz(rng, -4, 4), y), mn(nz(rng, -9, 9))];
    }
  }
  const keys = varsOf(p, q);
  const extra = powersFor(pmul(p, q));
  const sum = res(pmul(p, q));
  const parts = partials(p, q);
  const likePairs: [Mn, Mn][] = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    if (ekey(parts[i].e) === ekey(parts[j].e)) likePairs.push([parts[i], parts[j]]);
  }
  const likePair = likePairs.find(([u, v]) => padd([u], [v]).length) ?? likePairs[0];
  const cellGap = (a: Mn, b: Mn) => {
    const c = mmul(a, b);
    return tgap(pTip([c]), keys, { ...extra, mistakes: [{ term: pTip([mneg(c)]), message: "Prüfe das Vorzeichen: Minus mal Plus ergibt Minus, Minus mal Minus ergibt Plus." }] });
  };
  const order = (list: P, t: Mn, where: string) => list.filter((u) => u !== t).map((u) => ({ term: pTip([u]), message: `Halte die Reihenfolge der ${where} Klammer ein: zuerst $${mTex(list[0])}$, dann $${mTex(list[1])}$${list[2] ? `, dann $${mTex(list[2])}$` : ""}.` }));
  const head = (fill: boolean) => [["$\\cdot$"], ...q.map((t) => (fill ? [tgap(pTip([t]), keys, { ...extra, mistakes: [{ term: pTip([mneg(t)]), message: "Das Rechenzeichen vor dem Glied gehört dazu." }, ...order(q, t, "zweiten")] })] : [$(mTex(t))]))];
  const rows = (fill: boolean) => p.map((a) => [fill ? [tgap(pTip([a]), keys, { ...extra, mistakes: [{ term: pTip([mneg(a)]), message: "Das Rechenzeichen vor dem Glied gehört dazu." }, ...order(p, a, "ersten")] })] : [$(mTex(a))], ...q.map((b) => [cellGap(a, b)])]);
  const filled = level === 2;
  const tableStep = withW(step(
    filled ? "Trage die Glieder der ersten Klammer links und die der zweiten oben ein (in der Reihenfolge der Klammern) und fülle die Tabelle aus." : "Fülle die Multiplikationstabelle aus.",
    [{ t: "math", tex: prodTex2(p, q) }, { t: "table", head: head(filled), rows: rows(filled), rowHeads: true }],
    `Nimm die ersten Glieder der 2 Klammern, $${mTex(p[0])}$ und $${mTex(q[0])}$: Was ergibt ihr Produkt, und welches Vorzeichen hat es?`,
    partials(p, q).map((t) => $(mTex(t))).join(", "),
  ), [
    wl("Tabelle anlegen", `Die Glieder der ersten Klammer, $${pTex(p)}$, stehen links, die der zweiten, $${pTex(q)}$, oben. In jedes Feld kommt das Produkt aus dem Glied links und dem Glied oben.`, undefined,
      [{ t: "table", head: [["$\\cdot$"], ...q.map((t) => [$(mTex(t))])], rows: p.map((a) => [[$(mTex(a))], ...q.map((b) => [$(mTex(mmul(a, b)))])]), rowHeads: true }]),
    wl("Felder ausrechnen", `Ich multipliziere für jedes Feld Zeile mal Spalte. ${[...p, ...q].some((t) => t.c.n < 0) ? "Dabei zählt das Vorzeichen zum Glied: Minus mal Minus ergibt Plus, Minus mal Plus ergibt Minus." : ""}`.trim(), alignedTex(p.flatMap((a) => q.map((b) => `${mTexP(a)} \\cdot ${mTexP(b)} &= ${mTex(mmul(a, b))}`)))),
  ]);
  return {
    steps: [
      tableStep,
      withW(retry(step(
        "Addiere alle Felder der Tabelle und fasse zusammen.",
        [text(`$${prodTex2(p, q)} = $`, tgap(pTip(sum), keys, { form: "combined", ...extra, mistakes: twoBracketMistakes(p, q) }))],
        `Welche Glieder in $${pTex(partials(p, q))}$ haben dieselbe Variable und Hochzahl?`,
        expandExplain(p, q),
      ), likePair
        ? `Addiere zuerst $${mTex(likePair[0])}$ und $${mTex(likePair[1])}$: Das ergibt $${pTex(padd([likePair[0]], [likePair[1]]))}$. Danach kommen die übrigen Felder dazu.`
        : "Suche zwei Felder mit derselben Variable und Hochzahl und addiere sie zuerst."), [
        wl("Alle Felder addieren", "Das Produkt der beiden Klammern ist die Summe aller Felder der Tabelle.", `${prodTex2(p, q)} = ${pTex(partials(p, q))}`),
        wl(pTex(partials(p, q)) === pTex(sum) ? "Ergebnis" : "Zusammenfassen", combineSentence(partials(p, q), sum), `= ${pTex(sum)}`),
      ]),
    ],
  };
}

// klammern2-ausmultiplizieren und klammern2-vorzeichen --------------------------------

function ausmultPair(rng: Rng, level: Level, signs: boolean): [P, P] {
  const x = pick(rng, ["x", "a", "y", "t", "n", "b", "z", "d"]);
  if (!signs) {
    if (level === 1) {
      const p = randInt(rng, 1, 9), q = randInt(rng, 1, 9);
      return [[mn(1, x), mn(p)], [mn(1, x), mn(q)]];
    }
    if (level === 2) {
      if (coin(rng)) {
        const a: P = [mn(randInt(rng, 1, 5), x), mn(randInt(rng, 1, 9))];
        const b: P = [mn(randInt(rng, 2, 5), x), mn(randInt(rng, 1, 9))];
        return [coin(rng) ? [a[1], a[0]] : a, coin(rng) ? [b[1], b[0]] : b];
      }
      const [u, v] = twoVars(rng);
      return [[mn(randInt(rng, 1, 4), u), mn(randInt(rng, 1, 4), v)], [mn(randInt(rng, 1, 4), u), mn(randInt(rng, 1, 5), v)]];
    }
    const kind = randInt(rng, 0, 2);
    if (kind === 0) return [[mn(1, `${x}2`), mn(randInt(rng, 1, 6))], [mn(1, x), mn(randInt(rng, 1, 6))]];
    if (kind === 1) return [[mn(1, x), mn(randInt(rng, 1, 5))], [mn(1, `${x}2`), mn(randInt(rng, 1, 5), x), mn(randInt(rng, 1, 9))]];
    const [u, v] = twoVars(rng);
    return [[mn(randInt(rng, 1, 3), u), mn(1, v)], [mn(1, u), mn(randInt(rng, 1, 3), v), mn(randInt(rng, 1, 6))]];
  }
  if (level === 1) {
    for (;;) {
      const p = nz(rng, -9, 9), q = nz(rng, -9, 9);
      if (p < 0 || q < 0) return [[mn(1, x), mn(p)], [mn(1, x), mn(q)]];
    }
  }
  if (level === 2) {
    const [u, v] = twoVars(rng);
    const a: P = [mn(randInt(rng, 1, 9)), mn(-randInt(rng, 1, 3), u)];
    const b: P = [mn(randInt(rng, 1, 3), v), mn(-randInt(rng, 1, 9))];
    return [coin(rng) ? a : [mn(randInt(rng, 1, 3), u), mn(-randInt(rng, 1, 9))], coin(rng) ? b : [mn(randInt(rng, 1, 9)), mn(-randInt(rng, 1, 3), v)]];
  }
  const vs = shuffle(rng, ["r", "s", "t", "u", "v", "w"]).slice(0, 3).sort();
  const a: P = [mn(-randInt(rng, 2, 9), vs[0]), mn(nz(rng, -9, 9), vs[1])];
  const b: P = [mn(nz(rng, -9, 9), vs[1]), mn(-randInt(rng, 2, 9), vs[2])];
  return coin(rng) ? [a, b] : [b, a];
}

function klammern2Ausmult(signs: boolean) {
  return (level: Level, rng: Rng): Draft => {
    const count = level === 1 ? 2 : 1;
    const items: [P, P][] = [];
    while (items.length < count) {
      const it = ausmultPair(rng, level, signs);
      if (!items.some((o) => prodTex2(...o) === prodTex2(...it))) items.push(it);
    }
    const keys = varsOf(...items.flat());
    const extra = powersFor(...items.map(([p, q]) => pmul(p, q)));
    const steps = [withW(retry(step(
      signs ? "Multipliziere aus und fasse zusammen. Achte auf die Vorzeichen." : "Multipliziere aus und fasse zusammen.",
      items.map(([p, q]) => text(`$${prodTex2(p, q)} = $`, tgap(pTip(res(pmul(p, q))), keys, { form: "combined", ...extra, mistakes: twoBracketMistakes(p, q) }))),
      signs
        ? `Nimm $${prodTex2(items[0][0], items[0][1])}$: Wie viele Teilprodukte ergeben sich, und welches Vorzeichen hat jedes?`
        : `Nimm $${prodTex2(items[0][0], items[0][1])}$: Was ergibt $${mTexP(items[0][0][0])} \\cdot ${mTexP(items[0][1][0])}$ und was $${mTexP(items[0][0][0])} \\cdot ${mTexP(items[0][1][1] ?? items[0][1][0])}$?`,
      items.map(([p, q]) => expandExplain(p, q)).join("; "),
    ), signs
      ? `Rechne zuerst $${mTexP(items[0][0][0])} \\cdot ${mTexP(items[0][1][0])} = ${mTex(mmul(items[0][0][0], items[0][1][0]))}$. Das Vorzeichen gehört jeweils zum Glied.`
      : `Rechne zuerst $${mTexP(items[0][0][0])} \\cdot ${mTexP(items[0][1][0])} = ${mTex(mmul(items[0][0][0], items[0][1][0]))}$. Danach multiplizierst du jedes Glied mit jedem.`), items.flatMap(([p, q], k) => expandWorked(p, q, items.length > 1 ? `(${k + 1})` : "")))];
    if (level === 2) {
      steps.push(signs
        ? whyStep(rng, "Woran erkennt man im Ergebnis, dass in beiden Klammern ein Minus stand?", "Teilprodukte aus zwei negativen Gliedern werden positiv: Minus mal Minus ergibt Plus.", [
          { text: "Daran, dass alle Glieder positiv sind.", message: "Nur die Teilprodukte mit zwei Minuszeichen werden positiv – die anderen bleiben negativ." },
          { text: "Daran, dass das letzte Glied positiv ist.", message: "Auch ohne zwei Minusklammern kann das letzte Glied positiv sein. Prüfe die Vorzeichen der Teilprodukte." },
        ], `Nimm die Klammern mit ${varsOf(items[0][0], items[0][1]).map((v) => `$${v}$`).join(" und ")}: Welches der 4 Teilprodukte hat zwei Minuszeichen?`, "Minus mal Minus ergibt Plus: Die Teilprodukte mit zwei Minuszeichen sind im Ergebnis positiv.", [
          wl("Vier Teilprodukte", "Ich nehme als Beispiel $(x - 2)(x - 3)$ und multipliziere jedes Glied mit jedem. Das Minus gehört zum Glied.", "(x - 2)(x - 3) = x \\cdot x + x \\cdot (-3) + (-2) \\cdot x + (-2) \\cdot (-3)"),
          wl("Vorzeichen der Teilprodukte", "Nur $(-2) \\cdot (-3)$ hat zwei Minuszeichen und wird positiv. Die beiden Mittelglieder haben je ein Minus und bleiben negativ.", "= x^2 - 3x - 2x + 6"),
          wl("Ergebnis", "Das letzte Glied ist positiv, weil Minus mal Minus Plus ergibt. Daran erkennt man die zwei Minuszeichen.", "= x^2 - 5x + 6"),
        ])
        : whyStep(rng, "Prüfe mit $x = 2$: $(x + 2)(x + 3) = x^2 + 5x + 6$.", "Beide Seiten ergeben für $x = 2$ den Wert $20$.", [
          { text: "Linke Seite $20$, rechte Seite $25$.", message: "Rechne nach: $x^2 + 5x + 6 = 4 + 10 + 6 = 20$." },
          { text: "Linke Seite $25$, rechte Seite $20$.", message: "Rechne nach: $(2 + 2)(2 + 3) = 4 \\cdot 5 = 20$." },
        ], "Setze $x = 2$ in beide Seiten ein.", "$(2 + 2)(2 + 3) = 20$ und $4 + 10 + 6 = 20$ – die Umformung stimmt.", [
          wl("Linke Seite", "Ich setze $x = 2$ in die Klammern ein und rechne aus.", "(2 + 2)(2 + 3) = 4 \\cdot 5 = 20"),
          wl("Rechte Seite", "Ich setze $x = 2$ in jedes Glied ein.", "2^2 + 5 \\cdot 2 + 6 = 4 + 10 + 6 = 20"),
          wl("Vergleichen", "Beide Seiten ergeben 20. Für $x = 2$ stimmt die Umformung also. (Ein Beispiel beweist es noch nicht, aber ein Fehler würde sich oft zeigen.)"),
        ]));
    }
    return { steps };
  };
}

// klammern2-sachterm -------------------------------------------------------------------

const NUM_DESC: { acc: string; dat: string; p: (v: string) => P }[] = [
  { acc: "den Nachfolger der gedachten Zahl", dat: "dem Nachfolger der gedachten Zahl", p: (v) => [mn(1, v), mn(1)] },
  { acc: "den Vorgänger der gedachten Zahl", dat: "dem Vorgänger der gedachten Zahl", p: (v) => [mn(1, v), mn(-1)] },
  { acc: "die übernächste Zahl", dat: "der übernächsten Zahl", p: (v) => [mn(1, v), mn(2)] },
  { acc: "die um 3 größere Zahl", dat: "der um 3 größeren Zahl", p: (v) => [mn(1, v), mn(3)] },
  { acc: "die um 5 größere Zahl", dat: "der um 5 größeren Zahl", p: (v) => [mn(1, v), mn(5)] },
  { acc: "die um 4 kleinere Zahl", dat: "der um 4 kleineren Zahl", p: (v) => [mn(1, v), mn(-4)] },
  { acc: "die um 2 kleinere Zahl", dat: "der um 2 kleineren Zahl", p: (v) => [mn(1, v), mn(-2)] },
  { acc: "die Zahl, die um 1 größer ist als das Doppelte der gedachten Zahl,", dat: "der Zahl, die um 1 größer ist als das Doppelte der gedachten Zahl", p: (v) => [mn(2, v), mn(1)] },
  { acc: "die Zahl, die um 2 kleiner ist als das Dreifache der gedachten Zahl,", dat: "der Zahl, die um 2 kleiner ist als das Dreifache der gedachten Zahl", p: (v) => [mn(3, v), mn(-2)] },
];

const RECT_CTX = [
  { ctx: "beet", intro: "Ein rechteckiges Beet", unit: "m" },
  { ctx: "poster", intro: "Ein rechteckiges Poster", unit: "cm" },
  { ctx: "terrasse", intro: "Eine rechteckige Terrasse", unit: "m" },
  { ctx: "tisch", intro: "Eine rechteckige Tischplatte", unit: "dm" },
  { ctx: "foto", intro: "Ein rechteckiges Foto", unit: "cm" },
  { ctx: "spielfeld", intro: "Ein rechteckiges Spielfeld", unit: "m" },
  { ctx: "teppich", intro: "Ein rechteckiger Teppich", unit: "dm" },
  { ctx: "pinnwand", intro: "Eine rechteckige Pinnwand", unit: "cm" },
];

function klammern2Sachterm(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const v = pick(rng, ["n", "z", "x", "k"]);
    const [d1, d2] = shuffle(rng, NUM_DESC).slice(0, 2);
    const p = d1.p(v), q = d2.p(v);
    const keys = [v];
    const sum = res(pmul(p, q));
    return {
      intro: [text(`Denk dir eine Zahl $${v}$. Multipliziere ${d1.acc} mit ${d2.dat}.`)],
      steps: [
        withW(step("Schreibe das Produkt als Term – in der Reihenfolge aus dem Text.",
          [join(["(", tgap(pTip(p), keys, { mistakes: [{ term: pTip(q), message: "Das ist der zweite Faktor. Halte die Reihenfolge aus dem Text ein." }] }), ") \\cdot (", tgap(pTip(q), keys, { mistakes: [{ term: pTip(p), message: "Das ist der erste Faktor. Halte die Reihenfolge aus dem Text ein." }] }), ")"], "")],
          `Die Zahl heißt $${v}$. Welcher der 2 Faktoren gehört zu ${d1.dat}?`,
          `$${prodTex2(p, q)}$`), [
          wl("Erster Faktor", `Die gedachte Zahl heißt $${v}$. Für ${d1.acc} schreibe ich den Term $${pTex(p)}$.`, pTex(p)),
          wl("Zweiter Faktor", `Für ${d2.acc} schreibe ich den Term $${pTex(q)}$.`, pTex(q)),
          wl("Produkt aufschreiben", "Ich setze beide Terme in Klammern und multipliziere sie – in der Reihenfolge aus dem Text.", `(${pTex(p)}) \\cdot (${pTex(q)})`),
        ]),
        withW(retry(step("Multipliziere aus und fasse zusammen.",
          [text(`$${prodTex2(p, q)} = $`, tgap(pTip(sum), keys, { form: "combined", mistakes: twoBracketMistakes(p, q) }))],
          `Nimm $${prodTex2(p, q)}$: Wie viele Teilprodukte ergeben sich?`, expandExplain(p, q)), `Rechne zuerst $${mTexP(p[0])} \\cdot ${mTexP(q[0])} = ${mTex(mmul(p[0], q[0]))}$. Danach multiplizierst du jedes Glied mit jedem.`), expandWorked(p, q)),
      ],
    };
  }
  const c = pick(rng, RECT_CTX);
  const square = coin(rng);
  const [x, y] = square ? [pick(rng, ["x", "a", "s"]), ""] : pick(rng, [["x", "y"], ["a", "b"], ["m", "n"], ["u", "v"]]);
  const p = randInt(rng, 1, 9), q = randInt(rng, 1, 9);
  const shrink = level === 2 && coin(rng, 0.4);
  const newL: P = [mn(1, x), mn(p)];
  const newW: P = [mn(1, square ? x : y), mn(shrink ? -q : q)];
  const keys = varsOf(newL, newW);
  const u = c.unit;
  const introText = square
    ? `${c.intro.replace("rechteckige", "quadratische").replace("rechteckiger", "quadratischer").replace("rechteckiges", "quadratisches")} hat die Seitenlänge $${x}$ ${u}. ${!shrink && p === q ? `Jede Seite wird um ${p} ${u} verlängert.` : `Eine Seite wird um ${p} ${u} verlängert, die andere um ${q} ${u} ${shrink ? "verkürzt" : "verlängert"}.`}`
    : `${c.intro} ist $${x}$ ${u} lang und $${y}$ ${u} breit. Die Länge wird um ${p} ${u} verlängert, die Breite um ${q} ${u}${shrink ? " verkürzt" : ""}.`;
  const sum = res(pmul(newL, newW));
  const old = square ? [mn(1, `${x}2`)] : [mn(1, `${x}${y}`)];
  const productStep = withW(step(
    "Stelle einen Term für den neuen Flächeninhalt als Produkt auf (erst die neue Länge, dann die neue Breite).",
    [join(["A = (", tgap(pTip(newL), keys, { mistakes: [{ term: pTip(newW), message: "Das ist die neue Breite. Zuerst kommt die neue Länge." }] }), ") \\cdot (", tgap(pTip(newW), keys, { mistakes: [{ term: pTip(newL), message: "Das ist die neue Länge. Hier kommt die neue Breite." }] }), ")"], "")],
    `${square ? "Die eine Seite" : "Die Länge"} $${x}$ ${u} wird um ${p} ${u} länger: Welcher Term beschreibt sie? Und die ${square ? "andere Seite" : "Breite"} bei ${q} ${u} ${shrink ? "weniger" : "mehr"}?`,
    `$A = ${prodTex2(newL, newW)}$`,
  ), [
    wl(square ? "Erste Seite" : "Neue Länge", square ? `Die Seitenlänge $${x}$ ${u} wird bei der ersten Seite um ${p} ${u} verlängert: $${pTex(newL)}$.` : `Die Länge $${x}$ ${u} wird um ${p} ${u} verlängert: $${pTex(newL)}$.`, pTex(newL)),
    wl(square ? "Zweite Seite" : "Neue Breite", `${square ? `Die andere Seite ($${x}$ ${u})` : `Die Breite $${y}$ ${u}`} wird um ${q} ${u} ${shrink ? "verkürzt" : "verlängert"}: $${pTex(newW)}$.`, pTex(newW)),
    wl("Flächeninhalt als Produkt", "Der Flächeninhalt eines Rechtecks ist Länge mal Breite. Ich schreibe beide neuen Seiten in Klammern.", `A = (${pTex(newL)}) \\cdot (${pTex(newW)})`),
  ]);
  const scene = sideSketch(x, square ? x : y, p, shrink ? -q : q, u);
  if (level === 2) {
    return {
      context: c.ctx,
      intro: [text(introText), scene],
      steps: [productStep, withW(retry(step("Multipliziere aus und fasse zusammen.",
        [text(`$A = ${prodTex2(newL, newW)} = $`, tgap(pTip(sum), keys, { form: "combined", mistakes: twoBracketMistakes(newL, newW) }))],
        `Nimm $${prodTex2(newL, newW)}$: Wie viele Teilprodukte ergeben sich?`, expandExplain(newL, newW)), `Rechne zuerst $${mTexP(newL[0])} \\cdot ${mTexP(newW[0])} = ${mTex(mmul(newL[0], newW[0]))}$. Danach multiplizierst du jedes Glied mit jedem.`), expandWorked(newL, newW, "", `A = ${prodTex2(newL, newW)}`))],
    };
  }
  const grow = res(psub(pmul(newL, newW), old));
  return {
    context: c.ctx,
    intro: [text(introText), scene],
    steps: [
      withW(retry(step("Gib den neuen Flächeninhalt ausmultipliziert an.",
        [text(`$A_{\\text{neu}} = $`, tgap(pTip(sum), keys, { form: "combined", mistakes: twoBracketMistakes(newL, newW) }))],
        square ? `Die eine Seite $${x}$ ${u} wird um ${p} ${u} länger, die andere um ${q} ${u} ${shrink ? "kürzer" : "länger"}: Welche 2 Terme ergeben sich?` : `Die Länge $${x}$ ${u} wird um ${p} ${u} länger, die Breite um ${q} ${u} ${shrink ? "kürzer" : "länger"}: Welche 2 Terme ergeben sich?`, expandExplain(newL, newW)), `Rechne zuerst $${mTexP(newL[0])} \\cdot ${mTexP(newW[0])} = ${mTex(mmul(newL[0], newW[0]))}$. Danach multiplizierst du jedes Glied mit jedem.`), [
        ...expandWorked(newL, newW, "", `A_{\\text{neu}} = ${prodTex2(newL, newW)}`),
      ]),
      withW(step(`Um wie viel ${u}² ist der Flächeninhalt gewachsen? Gib einen Term an.`,
        [text("Zuwachs $= $", tgap(pTip(grow), keys, { form: "combined", mistakes: [
          { term: String(p * q), message: "Das ist nur das kleine Eckstück. Auch die beiden Streifen an den Seiten kommen dazu." },
          { term: pTip(res(psub(grow, [mn(p * q)]))), message: "Das Eckstück fehlt noch." },
          { term: pTip(sum), message: `Das ist der ganze neue Flächeninhalt. Ziehe den alten Flächeninhalt $${pTex(old)}$ ab.` },
        ] }))],
        `Der alte Flächeninhalt ist $${pTex(old)}$. Was ziehst du davon vom neuen $${pTex(sum)}$ ab?`,
        `$${pTex(sum)} - ${pTex(old)} = ${pTex(grow)}$`), [
        wl("Alter Flächeninhalt", `Vorher war die Fläche Seite mal Seite: $${pTex(old)}$.`, `A_{\\text{alt}} = ${pTex(old)}`),
        wl("Zuwachs berechnen", `Der Zuwachs ist der neue Flächeninhalt minus der alte. Das Glied $${pTex(old)}$ fällt dabei weg. Übrig bleiben die Streifen an den Seiten und das kleine Eckstück (${p} · ${q} = ${p * q} ${u}²).`, alignedTex([`A_{\\text{neu}} - A_{\\text{alt}} &= ${pTex(sum)} - ${old.length > 1 ? "(" : ""}${pTex(old)}${old.length > 1 ? ")" : ""}`, `&= ${pTex(grow)}`])),
      ]),
    ],
  };
}

// klammern2-fehler ---------------------------------------------------------------------

function klammern2Fehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const correct = coin(rng, 0.45);
  const x = pick(rng, ["x", "a", "y", "t", "n", "b", "z"]);
  let p: P, q: P, shownLines: string[];
  let why: string;
  let errLine = 0; // Stufe 3: 0 = kein Fehler, 1 = erste Zeile, 2 = zweite Zeile
  if (level === 1) {
    p = [mn(pick(rng, [1, 1, 2, 3]), x), mn(randInt(rng, 1, 9))];
    q = [mn(1, x), mn(randInt(rng, 1, 9))];
    const wrong = norm([mmul(p[0], q[0]), mmul(p[1], q[1])]);
    shownLines = [pTex(correct ? res(pmul(p, q)) : wrong)];
    why = "Es fehlen zwei Teilprodukte: Jedes Glied der ersten Klammer wird mit jedem Glied der zweiten multipliziert.";
  } else if (level === 2) {
    for (;;) {
      p = [mn(pick(rng, [1, 1, 2]), x), mn(nz(rng, -9, 9))];
      q = [mn(1, x), mn(nz(rng, -9, 9))];
      if (p[1].c.n < 0 || q[1].c.n < 0) break;
    }
    const parts = partials(p, q);
    const i = pick(rng, [1, 2, 3]);
    const wrong = res(parts.map((t, k) => (k === i ? mneg(t) : t)));
    shownLines = [pTex(correct ? res(parts) : wrong)];
    why = "Ein Teilprodukt hat das falsche Vorzeichen: Minus mal Plus ergibt Minus, Minus mal Minus ergibt Plus.";
  } else {
    for (;;) {
      p = [mn(randInt(rng, 2, 4), x), mn(nz(rng, -7, 7))];
      q = [mn(1, x), mn(nz(rng, -7, 7))];
      const mid = res(partials(p, q).slice(1, 3));
      if (mid.length === 1 && Math.abs(p[1].c.n) !== Math.abs(q[1].c.n * p[0].c.n)) break;
    }
    const parts = partials(p, q);
    errLine = correct ? 0 : coin(rng, 0.35) ? 1 : 2;
    if (errLine === 1) {
      // Vorzeichenfehler in einem Teilprodukt, danach richtig zusammengefasst
      const i = pick(rng, [1, 2, 3]);
      const line1 = parts.map((t, k) => (k === i ? mneg(t) : t));
      shownLines = [pTex(line1), pTex(res(line1))];
      why = `Schon in der ersten Zeile hat das Teilprodukt $${mTex(parts[i])}$ das falsche Vorzeichen.`;
    } else {
      const kind = errLine === 0 ? -1 : randInt(rng, 0, 2);
      const a = parts[1].c.n, b = parts[2].c.n;
      let midWrong = a + b;
      if (kind === 0) midWrong = a - b === a + b ? a + b + 2 : a - b;
      if (kind === 1) midWrong = -(Math.abs(a) + Math.abs(b)) === a + b ? Math.abs(a) + Math.abs(b) : -(Math.abs(a) + Math.abs(b));
      const line2 = kind === 2 ? norm([parts[0], mn(a + b, x), mneg(parts[3])]) : norm([parts[0], mn(midWrong, x), parts[3]]);
      shownLines = [pTex(parts), pTex(line2)];
      why = kind === 2 ? "Die erste Zeile stimmt, aber in der zweiten Zeile hat die Zahl am Ende das falsche Vorzeichen." : `Die erste Zeile stimmt, aber beim Zusammenfassen der mittleren Glieder ist ein Fehler passiert: $${pTex([parts[1], parts[2]])} = ${pTex(norm([parts[1], parts[2]]))}$.`;
    }
  }
  const keys = [x];
  const sum = res(pmul(p, q));
  const tex = `\\begin{aligned}${prodTex2(p, q)} &= ${shownLines[0]}${shownLines[1] ? ` \\\\ &= ${shownLines[1]}` : ""}\\end{aligned}`;
  const decideW = [
    ...expandWorked(p, q),
    correct
      ? wl(`Mit der Rechnung von ${name} vergleichen`, `Meine Rechnung stimmt mit der von ${name} überein: Alle Zeilen sind richtig.`, `${prodTex2(p, q)} = ${pTex(sum)}`)
      : wl(`Mit der Rechnung von ${name} vergleichen`, `${why} Richtig ist $${pTex(sum)}$.`, `${shownLines[shownLines.length - 1]} \\neq ${pTex(sum)}`),
  ];
  const decide = level === 3
    ? step(`In welcher Zeile steckt ein Fehler?`,
      [{ t: "choice", options: ["in der ersten Zeile", "in der zweiten Zeile", "nirgends – alles richtig"], answer: [errLine === 0 ? 2 : errLine - 1], mistakes: [0, 1, 2].filter((o) => o !== (errLine === 0 ? 2 : errLine - 1)).map((o) => ({
        option: o,
        message: o === 2 ? "Rechne beide Zeilen selbst nach: erst die vier Teilprodukte, dann das Zusammenfassen." : o === 0 ? "Prüfe die vier Teilprodukte mit Vorzeichen noch einmal." : "Prüfe, ob die zweite Zeile aus der ersten richtig zusammengefasst ist.",
      })) }],
      `Nimm $${prodTex2(p, q)}$: Rechne zuerst die vier Teilprodukte mit Vorzeichen nach.`,
      errLine === 0 ? `Alles richtig: ${expandExplain(p, q)}` : `${why} Richtig: ${expandExplain(p, q)}`)
    : step(`Hat ${name} richtig gerechnet?`,
      [rightWrong(correct, "Rechne selbst nach: Stimmen alle vier Teilprodukte mit Vorzeichen und die Zusammenfassung?", "Rechne noch einmal nach: Alle Teilprodukte und die Zusammenfassung stimmen.")],
      `Nimm $${prodTex2(p, q)}$: Rechne die vier Teilprodukte mit Vorzeichen nach.`,
      correct ? `Richtig: ${expandExplain(p, q)}` : `Falsch. ${why} Richtig: ${expandExplain(p, q)}`);
  return {
    intro: [text(`${name} hat ausmultipliziert:`), { t: "math", tex }],
    steps: [
      withW(retry(decide, `Rechne zuerst $${mTexP(p[0])} \\cdot ${mTexP(q[0])} = ${mTex(mmul(p[0], q[0]))}$. Vergleiche dann alle Teilprodukte mit der Rechnung.`), decideW),
      correct ? insertCheck(prodTex2(p, q), pmul(p, q), x, pick(rng, [1, 2, 3]), [p, q]) : withW(retry(step("Schreibe das richtige Ergebnis auf.",
        [text(`$${prodTex2(p, q)} = $`, tgap(pTip(sum), keys, { form: "combined", mistakes: twoBracketMistakes(p, q) }))],
        `Nimm $${prodTex2(p, q)}$: Wie viele Teilprodukte ergeben sich?`, expandExplain(p, q)), `Rechne zuerst $${mTexP(p[0])} \\cdot ${mTexP(q[0])} = ${mTex(mmul(p[0], q[0]))}$. Danach multiplizierst du jedes Glied mit jedem.`), expandWorked(p, q)),
    ],
  };
}

/** Wert eines Polynoms an einer Stelle (eine Variable) */
const evalAt = (p: P, v: string, x: number) => p.reduce((s, t) => s + (t.c.n / t.c.d) * x ** (t.e[v] ?? 0), 0);

/** Probe durch Einsetzen statt Abschreiben (richtige Rechnung): beide Seiten für v = x auswerten und vergleichen */
function insertCheck(lhsTex: string, p: P, v: string, x: number, factors: P[]): Step {
  const val = Math.round(evalAt(p, v, x) * 10000) / 10000;
  const r = res(p);
  const gap = () => nn(val, { signed: true, ...(Number.isInteger(val) ? {} : { decimal: true }) });
  const fv = factors.map((f) => Math.round(evalAt(f, v, x) * 10000) / 10000);
  const par = (n: number) => (n < 0 ? `(${numT(n)})` : numT(n));
  const termVals = r.map((t, i) => { const tv = Math.round(evalAt([t], v, x) * 10000) / 10000; return i === 0 ? numT(tv) : tv < 0 ? ` - ${numT(-tv)}` : ` + ${numT(tv)}`; }).join("");
  return withW(step(
    `Mach die Probe: Setze $${v} = ${x}$ in beide Seiten ein.`,
    [m`${lhsTex} = ${gap()} \qquad ${pTex(r)} = ${gap()} \quad \text{für } ${v} = ${x}`],
    `Rechne beide Seiten für $${v} = ${x}$ einzeln aus und vergleiche.`,
    `Für $${v} = ${x}$: $${lhsTex} = ${texNum(val)}$ und $${pTex(r)} = ${texNum(val)}$ – beide Seiten ergeben dasselbe, die Probe stimmt.`,
  ), [
    wl("Linke Seite", `Ich setze $${v} = ${x}$ in die Klammern ein und rechne aus.`, alignedTex([`${lhsTex} &= ${fv.map(par).join(" \\cdot ")}`, `&= ${numT(val)}`])),
    wl("Rechte Seite", `Ich setze $${v} = ${x}$ in jedes Glied von $${pTex(r)}$ ein und rechne aus.`, alignedTex([`${pTex(r)} &= ${termVals}`, `&= ${numT(val)}`])),
    wl("Vergleichen", `Beide Seiten ergeben ${String(val).replace(".", ",")}. Die Probe stimmt: Die Umformung ist richtig.`),
  ]);
}

// ===========================================================================
// 3.8 / 3.9 Die 1. und 2. binomische Formel
// ===========================================================================

const FORMULA: Record<BinomType, string> = { 1: "(a + b)^2 = a^2 + 2ab + b^2", 2: "(a - b)^2 = a^2 - 2ab + b^2", 3: "(a + b)(a - b) = a^2 - b^2" };
const ORD: Record<BinomType, string> = { 1: "1.", 2: "2.", 3: "3." };

/** Quadrat eines Monoms als TeX mit Klammer, wo nötig: x^2, (3x)^2, (-7)^2 */
const sqTex = (t: Mn, sty: Sty = "dec") => (t.c.n < 0 || (!isConst(t) && !(t.c.n === 1 && t.c.d === 1)) || t.c.d !== 1 || Object.keys(t.e).length > 1 || (!isConst(t) && Object.values(t.e).some((k) => k > 1)) ? `(${mTex(t, true, sty)})^2` : `${mTex(t, true, sty)}^2`);

/** einzelne Variable ohne Zahl und ohne Hochzahl: dann wäre „$y^2 = y^2$“ eine leere Gleichung */
const plainVar = (t: Mn): boolean => !isConst(t) && t.c.n === 1 && t.c.d === 1 && Object.keys(t.e).length === 1 && Object.values(t.e).every((k) => k === 1);

/** erster Tipp-Schritt zu a², ohne leere Gleichung bei einer einzelnen Variablen */
const firstSquare = (a: Mn, sty: Sty = "dec"): string =>
  plainVar(a)
    ? `Hier ist $a = ${mTex(a, true, sty)}$, also $a^2 = ${mTex(mmul(a, a), true, sty)}$.`
    : `Das erste Quadrat ist $${sqTex(a, sty)} = ${mTex(mmul(a, a), true, sty)}$.`;

/** Rechnung mit der Formel: (a ± b)² = a² ± 2·a·b + b² = … */
function binomWork(type: BinomType, a: Mn, b: Mn, sty: Sty = "dec"): string {
  const r = res(binomExpand(type, a, b));
  const sign = type === 2 ? "-" : "+";
  if (type === 3) return `${binomTex(3, a, b, sty)} = ${sqTex(a, sty)} - ${sqTex(b, sty)} = ${pTex(binomExpand(3, a, b), sty)}`;
  const mid = `2 \\cdot ${mTexP(a, sty)} \\cdot ${mTexP(b, sty)}`;
  const expanded = pTex(binomExpand(type, a, b), sty);
  return `${binomTex(type, a, b, sty)} = ${sqTex(a, sty)} ${sign} ${mid} + ${sqTex(b, sty)} = ${expanded}${pTex(r, sty) === expanded ? "" : ` = ${pTex(r, sty)}`}`;
}

const FRACS: Q[] = [Q(1, 2), Q(1, 3), Q(2, 3), Q(1, 4), Q(3, 4), Q(1, 5), Q(2, 5), Q(3, 2), Q(5, 2), Q(4, 3)];
const DECS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2.5];

// binomN-schema ------------------------------------------------------------------------

/** Flächenmodell zum Quadrat (a + b)²: die vier Teilflächen A₁…A₄ den Termen zuordnen */
function binomSquareStep(a: Mn, b: Mn, type: 1 | 2): Step {
  const keys = varsOf([a, b]);
  // gezeichnete Längen bewusst kurz: die Figur bleibt so schmal, dass sie auf dem Handy in voller Breite (ohne Scrollen) mit lesbarer Schrift passt
  const fl = (t: Mn) => (isConst(t) ? 2.2 + 0.12 * Math.abs(t.c.n) : 3.6 + Math.min(4, Math.abs(t.c.n) - 1) * 0.2);
  const top = [{ label: plain([a]), len: fl(a) }, { label: plain([b]), len: fl(b) }];
  const flOld = (t: Mn) => (isConst(t) ? lenOf(t.c.n) : 4 + (t.c.n - 1) * 1.5);
  const topOld = [{ label: plain([a]), len: flOld(a) }, { label: plain([b]), len: flOld(b) }];
  const cells = [mmul(a, a), mmul(b, a), mmul(a, b), mmul(b, b)];
  const gaps = cells.map((c) => tgap(pTip([c]), keys, { form: "combined", mistakes: [{ term: pTip([mneg(c)]), message: "Prüfe das Vorzeichen der Teilfläche." }] }));
  const expl = `Das ganze Quadrat hat die Seite $${mTex(a)} + ${mTex(b)}$: $(${mTex(a)} + ${mTex(b)})^2 = ${pTex(cells)} = ${pTex(res(cells))}$.${type === 2 ? ` In der 2. binomischen Formel steht in der Klammer ein Minus – dann wird nur das Mittelglied negativ: $${pTex(binomExpand(2, a, b))}$.` : ""}`;
  const sides = [a, b];
  return withW(step("Gib zu jeder Teilfläche den Flächeninhalt an.", [
    rectFigure(top, top.map((t) => ({ ...t })), [["A₁", "A₂"], ["A₃", "A₄"]], { top: topOld, left: topOld.map((t) => ({ ...t })) }),
    { t: "table", head: [["Teilfläche"], ["Flächeninhalt"]], rows: cells.map((_, i) => [[`A${SUB[i]}`], [gaps[i]]]) },
  ], `Nimm A₁: Welche Seite steht oben ($${mTex(a)}$ oder $${mTex(b)}$), welche links?`, expl), [
    wl("Quadrat zerlegen", `${type === 2 ? "Zur Anschauung nehme ich zuerst das Quadrat mit der Seite $a + b$. " : ""}Das Quadrat mit der Seite $${mTex(a)} + ${mTex(b)}$ besteht aus vier Teilflächen: einem Quadrat mit der Seite $${mTex(a)}$, einem Quadrat mit der Seite $${mTex(b)}$ und zwei Rechtecken. Jede Teilfläche ist Seite oben mal Seite links.`, undefined,
      [rectFigure(top, top.map((t) => ({ ...t })), [[plain([cells[0]]), plain([cells[1]])], [plain([cells[2]]), plain([cells[3]])]], { top: topOld, left: topOld.map((t) => ({ ...t })) })]),
    wl("Flächeninhalte berechnen", "Ich multipliziere für jede Teilfläche die Seite oben mit der Seite links.", alignedTex(cells.map((c, i) => `A_${i + 1} &= ${mTexP(sides[i % 2])} \\cdot ${mTexP(sides[Math.floor(i / 2)])} = ${mTex(c)}`))),
    wl("Alles addieren", `Das ganze Quadrat ist die Summe der vier Teilflächen. Die beiden Rechtecke sind gleich groß: Sie ergeben zusammen das Mittelglied $${mTex(mscale(mmul(a, b), 2))}$.${type === 2 ? ` In der 2. Formel steht in der Klammer ein Minus – dann wird nur das Mittelglied negativ: $${pTex(binomExpand(2, a, b))}$.` : ""}`, alignedTex([`(${mTex(a)} + ${mTex(b)})^2 &= ${pTex(cells)}`, `&= ${pTex(res(cells))}`])),
  ]);
}

function binomSchema(type: 1 | 2) {
  return (level: Level, rng: Rng): Draft => {
    const v = pick(rng, VS);
    let a: Mn, b: Mn;
    if (level === 1) { a = mn(1, v); b = mn(randInt(rng, 1, 9)); }
    else if (level === 2) {
      if (coin(rng, 0.7)) { a = mn(randInt(rng, 2, 6), v); b = mn(randInt(rng, 1, 9)); }
      else { const w = pick(rng, VS.filter((u) => u !== v)); a = mn(randInt(rng, 1, 5), v); b = mn(randInt(rng, 2, 5), w); }
    } else {
      const w = pick(rng, VS.filter((u) => u !== v));
      const kind = type === 1 ? pick(rng, [0, 1, 1, 2, 2, 2]) : randInt(rng, 0, 2);
      if (type === 1) {
        if (kind === 0) { a = mn(-randInt(rng, 2, 9)); b = mn(randInt(rng, 2, 9), v); }
        else if (kind === 1) { a = mn(1, [v, w].sort().join("")); b = mn(randInt(rng, 2, 9)); }
        else { a = mn(randInt(rng, 2, 5), v); b = mn(randInt(rng, 2, 5), w); }
      } else {
        if (kind === 0) { a = mn(-pick(rng, [1, 1, 2, 3]), v); b = mn(randInt(rng, 1, 9)); }
        else if (kind === 1) { a = mn(randInt(rng, 2, 9)); b = mn(randInt(rng, 2, 6), v); }
        else { a = mn(1, [v, w].sort().join("")); b = mn(randInt(rng, 2, 9)); }
      }
    }
    const keys = varsOf([a, b]);
    const bSign = type === 2 ? "In $(a - b)^2$ steht das Minus schon in der Formel – b ist ohne dieses Minus." : "Das Vorzeichen gehört zum Glied dazu.";
    const aGap = tgap(pTip([a]), keys, { mistakes: [
      ...(a.c.n < 0 ? [{ term: pTip([mneg(a)]), message: "Das Minus vor dem ersten Glied gehört zu a." }] : []),
      { term: pTip([b]), message: "a ist das erste Glied in der Klammer, b das zweite." },
    ] });
    const bGap = tgap(pTip([b]), keys, { mistakes: [
      ...(type === 2 ? [{ term: pTip([mneg(b)]), message: bSign }] : []),
      { term: pTip([a]), message: "a ist das erste Glied in der Klammer, b das zweite." },
    ] });
    const shown = binomTex(type, a, b);
    const r = res(binomExpand(type, a, b));
    const s1 = withW(step(
      `Vergleiche mit $${FORMULA[type]}$. Setze $a$ als erstes Glied der Klammer, $b$ als zweites. Was ist $a$, was ist $b$?`,
      [join([`${shown}: \\qquad a = `, aGap, " \\qquad b = ", bGap], "")],
      `In $${shown}$: Woran erkennst du am ${type === 2 ? "Minus" : "Plus"}zeichen, welches Glied $a$ und welches $b$ ist?`,
      `$a = ${mTex(a)}$, $b = ${mTex(b)}$`,
    ), [
      wl("Formel ansehen", `In der Formel $${FORMULA[type]}$ steht in der Klammer zuerst $a$, dann ${type === 2 ? "ein Minus und " : "ein Plus und "}$b$.`),
      wl("a und b ablesen", `In $${shown}$ steht vorn $${mTex(a)}$: Das ist $a$. Danach folgt $${mTex(b)}$: Das ist $b$.${type === 2 ? " Das Minus zwischen den Gliedern gehört zur Formel, nicht zu $b$." : ""}${a.c.n < 0 ? " Das Minus vor dem ersten Glied gehört zu $a$." : ""}`, `a = ${mTex(a)} \\qquad b = ${mTex(b)}`),
    ]);
    let s2: Step;
    if (level === 3) {
      s2 = withW(retry(step("Setze in die Formel ein und fasse zusammen.",
        [text(`$${shown} = $`, tgap(pTip(r), keys, { form: "combined", mistakes: binomMistakes(type, a, b) }))],
        `Setze $a = ${mTex(a)}$ und $b = ${mTex(b)}$ ein: Was ergibt $a^2$, was $2ab$?`,
        `$${binomWork(type, a, b)}$`), `${firstSquare(a)} ${type === 2 ? "Danach wird $2ab$ abgezogen." : "Danach kommt das Mittelglied $2ab$."}`), binomLines(type, a, b));
    } else {
      const a2 = mmul(a, a), ab2 = mscale(mmul(a, b), 2), b2 = mmul(b, b);
      const naive = (t: Mn): Mn => ({ c: t.c, e: Object.fromEntries(Object.entries(t.e).map(([u, k]) => [u, 2 * k])) });
      const slots = [
        tgap(pTip([a2]), keys, { mistakes: [{ term: pTip([naive(a)]), message: "Quadriere auch die Zahl vor der Variablen." }, { term: pTip([mscale(a, 2)]), message: "a² heißt a · a, nicht 2 · a." }] }),
        tgap(pTip([ab2]), keys, { mistakes: [{ term: pTip([mmul(a, b)]), message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." }] }),
        tgap(pTip([b2]), keys, { mistakes: [{ term: pTip([mscale(b, 2)]), message: "b² heißt b · b, nicht 2 · b." }, ...(!isConst(b) ? [{ term: pTip([naive(b)]), message: "Quadriere auch die Zahl vor der Variablen." }] : [])] }),
      ];
      s2 = withW(step("Berechne a², 2ab und b² und setze ein.",
        [join([`${shown} = `, slots[0], type === 1 ? " + " : " - ", slots[1], " + ", slots[2]], "")],
        `Setze $a = ${mTex(a)}$ und $b = ${mTex(b)}$ in die Formel ein: Was ergibt $a^2$?`,
        `$${binomWork(type, a, b)}$`), binomLines(type, a, b));
    }
    const model = (level === 1 && type === 1) || (level === 2 && type === 2) ? [binomSquareStep(a, b, type)] : [];
    return { steps: [s1, ...model, s2] };
  };
}

// binomN-ausmultiplizieren -------------------------------------------------------------

function binomPair(rng: Rng, level: Level, _type: BinomType): { a: Mn; b: Mn; frac?: boolean } {
  const v = pick(rng, V1);
  const w = pick(rng, V1.filter((u) => u !== v));
  if (level === 1) return { a: mn(1, v), b: mn(randInt(rng, 3, 12)) };
  if (level === 2) {
    if (coin(rng)) return { a: mn(randInt(rng, 2, 6), v), b: mn(randInt(rng, 1, 9)) };
    const k = randInt(rng, 1, 6), l = randInt(rng, 1, 6);
    return k === 1 && l === 1 ? { a: mn(2, v), b: mn(1, w) } : { a: mn(k, v), b: mn(l, w) };
  }
  if (coin(rng)) {
    const [p, q] = shuffle(rng, DECS).slice(0, 2);
    return coin(rng) ? { a: mn(p, v), b: mn(q) } : { a: mn(p, v), b: mn(q, w) };
  }
  const [p, q] = shuffle(rng, FRACS).slice(0, 2);
  return coin(rng) ? { a: { c: p, e: { [v]: 1 } }, b: { c: q, e: {} }, frac: true } : { a: { c: p, e: { [v]: 1 } }, b: { c: q, e: { [w]: 1 } }, frac: true };
}

function binomAusmult(type: BinomType) {
  return (level: Level, rng: Rng): Draft => {
    const count = level === 3 ? 1 : 2;
    const items: { a: Mn; b: Mn; shown: string; sty: Sty }[] = [];
    while (items.length < count) {
      const { a, b, frac } = binomPair(rng, level, type);
      const sty: Sty = frac ? "frac" : "dec";
      const A = mTex(a, true, sty), B = mTex(b, true, sty);
      let shown = binomTex(type, a, b, sty);
      if (type === 3 && level >= 2) {
        // vertauschte Reihenfolge: (−b + a)(a + b), (a − b)(b + a) …
        const f1 = coin(rng) ? `${A} + ${B}` : `${B} + ${A}`;
        const f2 = coin(rng) ? `${A} - ${B}` : `-${B} + ${A}`;
        shown = coin(rng) ? `(${f1})(${f2})` : `(${f2})(${f1})`;
      } else if (type === 3 && coin(rng, 0.4)) shown = `(${A} - ${B})(${A} + ${B})`;
      if (!items.some((o) => o.shown === shown || pTex([o.b]) === pTex([b]))) items.push({ a, b, shown, sty });
    }
    const keys = varsOf(...items.map(({ a, b }) => [a, b]));
    const frac = items.some((it) => it.sty === "frac");
    const steps = [withW(retry(step(
      `Multipliziere mit der ${ORD[type]} binomischen Formel aus.`,
      items.map(({ a, b, shown, sty }) => text(`$${shown} = $`, tgap(pTip(norm(binomExpand(type, a, b)), sty), keys, { form: "combined", ...(frac ? { fraction: true } : {}), mistakes: binomMistakes(type, a, b) }))),
      type === 3
        ? `In $${items[0].shown}$: Welches Glied steht in beiden Klammern gleich?`
        : `Nimm $${items[0].shown}$: Welches Glied ist $a$, welches $b$?`,
      items.map(({ a, b, sty }) => `$${binomWork(type, a, b, sty)}$`).join("; "),
    ), `${firstSquare(items[0].a, items[0].sty)} ${type === 3 ? "Danach ziehst du $b^2$ ab." : type === 2 ? "Danach wird $2ab$ abgezogen." : "Danach kommt das Mittelglied $2ab$."}`), items.flatMap(({ a, b, sty, shown }, k) => binomLines(type, a, b, sty, items.length > 1 ? `(${k + 1})` : "", shown)))];
    if (level === 2) {
      if (type === 1) {
        steps.push(whyStep(rng, "Stimmt $(a + b)^2 = a^2 + b^2$? Prüfe mit $a = 2$, $b = 3$.", "Nein: $(2 + 3)^2 = 25$, aber $2^2 + 3^2 = 13$.", [
          { text: "Ja, man quadriert jedes Glied.", message: "Probiere mit $a = 2$, $b = 3$: $(2 + 3)^2 = 25$, aber $2^2 + 3^2 = 13$." },
          { text: "Ja, für $a = 0$ stimmt es.", message: "Ein einzelner Fall reicht nicht – prüfe mit weiteren Zahlen." },
        ], "Setze $a = 2$ und $b = 3$ ein und rechne beide Seiten aus.", "$(2 + 3)^2 = 25$, aber $2^2 + 3^2 = 13$ – das Mittelglied $2ab$ fehlt.", [
          wl("Linke Seite", "Ich setze $a = 2$ und $b = 3$ ein. Links rechne ich zuerst die Klammer aus und quadriere dann.", "(2 + 3)^2 = 5^2 = 25"),
          wl("Rechte Seite", "Rechts quadriere ich $a$ und $b$ einzeln und addiere.", "2^2 + 3^2 = 4 + 9 = 13"),
          wl("Vergleichen", "25 und 13 sind verschieden. Es fehlen 12, und das ist genau das Mittelglied $2ab = 2 \\cdot 2 \\cdot 3$. Also gilt $(a + b)^2 = a^2 + b^2$ nicht.", "25 = 13 + 12 = 2^2 + 2 \\cdot 2 \\cdot 3 + 3^2"),
        ]));
      } else if (type === 2) {
        steps.push(whyStep(rng, "Warum ist $(a - b)^2 = a^2 - 2ab + b^2$ und nicht $a^2 - b^2$?", "Beim Ausmultiplizieren entstehen zwei Mittelglieder $-ab$; sie ergeben $-2ab$, und $b^2$ bleibt positiv.", [
          { text: "Weil $b^2$ negativ wird.", message: "$b^2$ ist ein Quadrat und wird addiert: $(a - b)^2 = a^2 - 2ab + b^2$." },
          { text: "Weil sich die Mittelglieder aufheben.", message: "Bei $(a + b)(a - b)$ heben sie sich auf – bei $(a - b)^2$ stehen zwei gleiche Mittelglieder $-ab$." },
        ], "Multipliziere die 2 Klammern $(a - b)(a - b)$ Glied für Glied aus.", "$(a - b)(a - b) = a^2 - ab - ab + b^2 = a^2 - 2ab + b^2$.", [
          wl("Zwei gleiche Klammern", "$(a - b)^2$ heißt $(a - b)(a - b)$. Ich multipliziere jedes Glied mit jedem.", "(a - b)(a - b) = a \\cdot a + a \\cdot (-b) + (-b) \\cdot a + (-b) \\cdot (-b)"),
          wl("Teilprodukte", "Die beiden Mittelglieder sind gleich, beide $-ab$. Das letzte Teilprodukt $(-b) \\cdot (-b)$ hat zwei Minuszeichen und wird positiv.", "= a^2 - ab - ab + b^2"),
          wl("Zusammenfassen", "Aus $-ab - ab$ wird $-2ab$. Das letzte Glied $b^2$ bleibt positiv – es ist also nicht $a^2 - b^2$.", "= a^2 - 2ab + b^2"),
        ]));
      } else {
        steps.push(whyStep(rng, "Warum fällt das Mittelglied bei $(a + b)(a - b)$ weg?", "Beim Ausmultiplizieren entstehen $+ab$ und $-ab$ – sie heben sich auf.", [
          { text: "Weil a und b gleich sind.", message: "a und b sind verschiedene Glieder. Die beiden Mittelglieder sind $+ab$ und $-ab$." },
          { text: "Weil das Minus nur vor einem Glied steht.", message: "Das reicht als Begründung nicht. Entscheidend ist: Beim Ausmultiplizieren entstehen $-ab$ und $+ab$, und die heben sich auf." },
        ], "Multipliziere alle 4 Teilprodukte aus.", "$(a + b)(a - b) = a^2 - ab + ab - b^2 = a^2 - b^2$.", [
          wl("Alle vier Teilprodukte", "Ich multipliziere jedes Glied der ersten Klammer mit jedem der zweiten.", "(a + b)(a - b) = a \\cdot a + a \\cdot (-b) + b \\cdot a + b \\cdot (-b)"),
          wl("Mittelglieder", "Die Mittelglieder sind $-ab$ und $+ab$. Sie sind gleich groß, aber haben verschiedene Vorzeichen.", "= a^2 - ab + ab - b^2"),
          wl("Aufheben", "$-ab + ab = 0$: Die Mittelglieder heben sich auf. Übrig bleibt $a^2 - b^2$.", "= a^2 - b^2"),
        ]));
      }
    }
    return { steps };
  };
}

// binomN-faktorisieren -----------------------------------------------------------------

function reorder(rng: Rng, p: P): P {
  for (;;) {
    const s = shuffle(rng, p);
    if (s.some((t, i) => t !== p[i])) return s;
  }
}

function binomFaktor(type: 1 | 2) {
  return (level: Level, rng: Rng): Draft => {
    const v = pick(rng, V1);
    const make = (lv: Level, t: 1 | 2): { a: Mn; b: Mn } => {
      if (lv === 1) return { a: mn(1, v), b: mn(randInt(rng, 1, 12)) };
      if (coin(rng, 0.7)) { const [k, l] = coprimePair(rng, 2, 9); return { a: mn(Math.min(k, 7), v), b: mn(l) }; }
      const w = pick(rng, V1.filter((u) => u !== v));
      const [k, l] = coprimePair(rng, 1, 6);
      void t;
      return { a: mn(k, v), b: mn(l, w) };
    };
    const gapFor = (t: 1 | 2, a: Mn, b: Mn) => tgap(binomTip(t, a, b), varsOf([a, b]), { form: "binomial", mistakes: factorMistakes(t, a, b) });
    if (level < 3) {
      const { a, b } = make(level, type);
      const e = binomExpand(type, a, b);
      const shown = level === 1 && coin(rng) ? `${mTex(e[0])} ${type === 2 ? "-" : "+"} 2 \\cdot ${mTex(b)}${mTex(a)} + ${mTex(e[2])}` : pTex(e);
      return {
        steps: [withW(retry(step(
          `Schreibe als Quadrat einer ${type === 1 ? "Summe" : "Differenz"}.`,
          [text(`$${shown} = $`, gapFor(type, a, b))],
          `Nimm $${shown}$: Welches Glied ist $a^2$, welches $b^2$?`,
          `$a^2 = ${mTex(e[0])}$, also $a = ${mTex(a)}$; $b^2 = ${mTex(e[2])}$, also $b = ${mTex(b)}$; Mittelglied $2 \\cdot ${mTexP(a)} \\cdot ${mTexP(b)} = ${mTex(mscale(mmul(a, b), 2))}$ passt. Also $${pTex(e)} = ${binomTex(type, a, b)}$.`,
        ), `Das erste Quadrat ist $${mTex(e[0])}$: Also ist $a = ${mTex(a)}$. Prüfe dann das Mittelglied.`), factorLines(type, a, b))],
      };
    }
    if (type === 2) {
      // zwei umsortierte Terme: einmal 1., einmal 2. Formel
      const items = shuffle(rng, [1, 2] as (1 | 2)[]).map((t) => {
        const { a, b } = make(2, t);
        return { t, a, b, shown: reorder(rng, binomExpand(t, a, b)) };
      });
      return {
        steps: [withW(retry(step(
          "Schreibe als Quadrat einer Summe oder einer Differenz.",
          items.map(({ t, a, b, shown }) => text(`$${pTex(shown)} = $`, gapFor(t, a, b))),
          `Nimm $${pTex(items[0].shown)}$: Welches Glied ist $a^2$, welches $b^2$?`,
          items.map(({ t, a, b, shown }) => `$${pTex(shown)} = ${pTex(binomExpand(t, a, b))} = ${binomTex(t, a, b)}$`).join("; "),
        ), `Suche zuerst ein Quadrat: $${mTex(mmul(items[0].a, items[0].a))}$, also $a = ${mTex(items[0].a)}$. Prüfe dann das Mittelglied.`), items.flatMap(({ t, a, b, shown }, k) => factorLines(t, a, b, shown, `(${k + 1})`)))],
      };
    }
    // Stufe 3 (1. Formel): welche Terme sind Quadrate? Dann einen umsortierten umwandeln
    const good1 = make(2, 1), good2 = make(1, 1);
    const shownGood = reorder(rng, binomExpand(1, good1.a, good1.b));
    const p = randInt(rng, 2, 9);
    const notDoubled = [mn(1, `${v}2`), mn(p, v), mn(p * p)];
    const notSquare = [mn(1, `${v}2`), mn(2 * p, v), mn(p * p + pick(rng, [-1, 1]))];
    const correct = [$(pTex(shownGood)), $(pTex(binomExpand(1, good2.a, good2.b)))];
    const wrong = [$(pTex(notDoubled)), $(pTex(notSquare))];
    if (new Set([...correct, ...wrong]).size < 4) return binomFaktor(type)(level, rng);
    const options = shuffle(rng, [...correct, ...wrong]);
    return {
      steps: [
        withW(step("Welche Terme kannst du mit der 1. binomischen Formel als Quadrat schreiben?",
          [{ t: "choice", options, answer: correct.map((c) => options.indexOf(c)), multiple: true, mistakes: [
            { option: options.indexOf(wrong[0]), message: "Prüfe das Mittelglied: Es müsste 2 · a · b sein." },
            { option: options.indexOf(wrong[1]), message: "Prüfe das Glied ohne Variable: Ist es eine Quadratzahl?" },
            { option: options.indexOf(correct[0]), message: "Sortiere die Glieder: a², Mittelglied, b² – dann passt es." },
          ] }],
          "Prüfe bei jedem Term: Sind erstes und letztes Glied Quadrate, ist das Mittelglied genau 2ab?",
          `Quadrate: ${correct.join(" und ")}. Bei ${wrong[0]} fehlt die 2 im Mittelglied, bei ${wrong[1]} ist das Glied ohne Variable keine Quadratzahl.`), [
          ...[[good1.a, good1.b, shownGood], [good2.a, good2.b, binomExpand(1, good2.a, good2.b)]].map(([a, b, term]) => {
            const aa = a as Mn, bb = b as Mn, tt = term as P;
            const ee = binomExpand(1, aa, bb);
            return wl(plain(tt), `Sortiert: $${pTex(ee)}$. Das erste Glied $${mTex(ee[0])}$ ist $a^2$ mit $a = ${mTex(aa)}$, das letzte $${mTex(ee[2])}$ ist $b^2$ mit $b = ${mTex(bb)}$. Das Mittelglied muss $2ab = 2 \\cdot ${mTexP(aa)} \\cdot ${mTexP(bb)} = ${mTex(ee[1])}$ sein – und das stimmt. Dieser Term passt.`);
          }),
          wl(plain(notDoubled), `Das erste Glied $${v}^2$ ist $a^2$ mit $a = ${v}$, das letzte $${p * p}$ ist $b^2$ mit $b = ${p}$. Das Mittelglied müsste aber $2ab = 2 \\cdot ${v} \\cdot ${p} = ${2 * p}${v}$ sein. Hier steht nur $${p}${v}$ – die 2 fehlt. Dieser Term passt nicht.`),
          wl(plain(notSquare), `Das Mittelglied $${2 * p}${v}$ passt zu $a = ${v}$ und $b = ${p}$. Aber dann müsste das letzte Glied $b^2 = ${p * p}$ sein. Hier steht ${notSquare[2].c.n}, und das ist keine Quadratzahl. Dieser Term passt nicht.`),
        ]),
        withW(retry(step("Schreibe den umsortierten Term als Quadrat.",
          [text(`$${pTex(shownGood)} = $`, gapFor(1, good1.a, good1.b))],
          `Nimm $${pTex(shownGood)}$: Welches Glied ist $a^2$, welches $2ab$?`,
          `$${pTex(shownGood)} = ${pTex(binomExpand(1, good1.a, good1.b))} = ${binomTex(1, good1.a, good1.b)}$`), `Ein Quadrat ist $${mTex(mmul(good1.a, good1.a))}$, also $a = ${mTex(good1.a)}$. Prüfe dann das Mittelglied.`), factorLines(1, good1.a, good1.b, shownGood)),
      ],
    };
  };
}

// binomN-luecken (Zahlen-Lücken, eindeutig, weil a, b > 0; Bruch-Gruppen zeigen die Minus-Taste) --

/**
 * Bruch-Lücken in der Formel als Bruchgruppe ohne Minus-Taste (unsigned): Zähler und Nenner gemeinsam nach dem Wert
 * geprüft; ungekürzt → Anmerkung „kürze noch“, vertauscht → Gruppenmeldung „Kehrwert“.
 * „Quadrat statt Wurzel“ hängt nur an EINEM Feld (Zähler, bei Zähler 1 am Nenner), weil gezielte Feldfehler Vorrang vor
 * der Kürzen-Anmerkung haben: So bleibt z. B. 6/4 für 3/2 eine Anmerkung. Der Text deckt den seltenen Zusammenfall
 * (Erweitern mit genau dieser Zahl, z. B. 9/6) mit ab.
 */
const SQ_MSG = "Hast du quadriert statt die Wurzel zu ziehen? In die Klammer gehört a bzw. b, nicht a² bzw. b² – und der Bruch vollständig gekürzt.";
const fracSlots = (q: Q) => q.n > 1
  ? [nn(q.n, { mistakes: [{ value: q.n * q.n, message: SQ_MSG }] }), nn(q.d)]
  : [nn(q.n), nn(q.d, { mistakes: [{ value: q.d * q.d, message: SQ_MSG }] })];

function binomLuecken(type: BinomType) {
  return (level: Level, rng: Rng): Draft => {
    const v = pick(rng, V1);
    const w = pick(rng, V1.filter((u) => u !== v));
    const s = type === 2 ? "-" : "+";
    let content: MathContent;
    let expl: string;
    let hint: string;
    let wk: WorkedLine[] = [];
    if (type !== 3) {
      if (level === 1) {
        const p = randInt(rng, 2, 15);
        if (coin(rng)) {
          content = m`(${v} ${s} ${p})^2 = ${v}^2 ${s} ${2 * p}${v} + ${nn(p * p, { mistakes: [{ value: 2 * p, message: "b² heißt b · b, nicht 2 · b." }, { value: p, message: "Das letzte Glied ist b², nicht b." }] })}`;
          expl = `$b = ${p}$, also $b^2 = ${p * p}$`;
          hint = `In der Klammer steht ${p}. Was ergibt ${p} mal ${p}?`;
          wk = [
            wl("a und b erkennen", `In der Klammer steht $a = ${v}$ und $b = ${p}$. Rechts steht $a^2 ${s} 2ab + b^2$. Die Lücke ist das letzte Glied, also $b^2$.`, `(${v} ${s} ${p})^2 = ${v}^2 ${s} 2 \\cdot ${v} \\cdot ${p} + b^2`),
            wl("b² berechnen", `$b = ${p}$, also ist $b^2 = ${p} \\cdot ${p} = ${p * p}$. Es ist $b$ mal $b$, nicht $2$ mal $b$.`, `b^2 = ${p}^2 = ${p * p}`),
            wl("Ganze Formel", "Jetzt passt die Lücke in die Formel.", `(${v} ${s} ${p})^2 = ${v}^2 ${s} ${2 * p}${v} + ${p * p}`),
          ];
        } else {
          content = m`(${v} ${s} ${p})^2 = ${v}^2 ${s} ${nn(2 * p, { mistakes: [{ value: p, message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." }, { value: p * p, message: "Das ist b². Das Mittelglied ist 2 · a · b." }] })}${v} + ${p * p}`;
          expl = `Mittelglied $2 \\cdot ${v} \\cdot ${p} = ${2 * p}${v}$`;
          hint = `In der Klammer steht ${p}. Was ergibt 2 · ${v} · ${p}?`;
          wk = [
            wl("a und b erkennen", `In der Klammer steht $a = ${v}$ und $b = ${p}$. Rechts steht $a^2 ${s} 2ab + b^2$. Die Lücke ist die Zahl im Mittelglied.`, `(${v} ${s} ${p})^2 = ${v}^2 ${s} 2ab + ${p * p}`),
            wl("Mittelglied berechnen", `Das Mittelglied ist $2ab$: das Doppelte vom Produkt aus $a$ und $b$. Also $2 \\cdot ${v} \\cdot ${p} = ${2 * p}${v}$.`, `2ab = 2 \\cdot ${v} \\cdot ${p} = ${2 * p}${v}`),
            wl("Ganze Formel", "Jetzt passt die Lücke in die Formel.", `(${v} ${s} ${p})^2 = ${v}^2 ${s} ${2 * p}${v} + ${p * p}`),
          ];
        }
      } else if (level === 2) {
        const [k, l] = coprimePair(rng, 2, 9);
        const twoVar = coin(rng, 0.4);
        const kk = coin(rng, 0.25) ? 1 : Math.min(k, 7);
        const bVar = twoVar ? w : "";
        if (type === 2 && coin(rng)) {
          // (☐ − l·v)² = a² − ☐v + l²v²  (Zahl vorne)
          content = m`(${nn(kk)} - ${l === 1 ? "" : l}${v})^2 = ${kk * kk} - ${nn(2 * kk * l, { mistakes: [{ value: kk * l, message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." }] })}${v} + ${l * l === 1 ? "" : l * l}${v}^2`;
          expl = `$a^2 = ${kk * kk}$, also $a = ${kk}$; Mittelglied $2 \\cdot ${kk} \\cdot ${l === 1 ? "" : l}${v} = ${2 * kk * l}${v}$`;
          wk = [
            wl("a bestimmen", `Das erste Glied rechts ist $a^2 = ${kk * kk}$. Welche Zahl ergibt quadriert ${kk * kk}? Das ist $a = ${kk}$ – die erste Lücke in der Klammer. Das zweite Glied in der Klammer ist $b = ${l === 1 ? "" : l}${v}$.`, `a^2 = ${kk * kk} \\;\\Rightarrow\\; a = ${kk}`),
            wl("Mittelglied berechnen", `Das Mittelglied ist $2ab$, also das Doppelte vom Produkt aus $a$ und $b$.`, `2ab = 2 \\cdot ${kk} \\cdot ${l === 1 ? "" : l}${v} = ${2 * kk * l}${v}`),
            wl("Ganze Formel", "Jetzt passen beide Lücken in die Formel.", `(${kk} - ${l === 1 ? "" : l}${v})^2 = ${kk * kk} - ${2 * kk * l}${v} + ${l * l === 1 ? "" : l * l}${v}^2`),
          ];
          hint = `Rechts steht $${kk * kk}$ als erstes Quadrat: Zu welchem Glied der Klammer gehört es? Das Mittelglied ist das Doppelte vom Produkt beider Glieder.`;
        } else {
          const ax = kk === 1 ? v : `${kk}${v}`;
          content = m`(${ax} ${s} ${nn(l)}${bVar})^2 = ${kk * kk === 1 ? "" : kk * kk}${v}^2 ${s} ${nn(2 * kk * l, { mistakes: [{ value: kk * l, message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." }] })}${[v, bVar].sort().join("")} + ${l * l}${bVar ? `${bVar}^2` : ""}`;
          expl = `$b^2 = ${l * l}${bVar ? `${bVar}^2` : ""}$, also $b = ${l}${bVar}$; Mittelglied $2 \\cdot ${ax} \\cdot ${l}${bVar} = ${2 * kk * l}${[v, bVar].sort().join("")}$`;
          wk = [
            wl("a und b erkennen", `Aus $a^2 = ${kk * kk === 1 ? "" : kk * kk}${v}^2$ folgt $a = ${ax}$. Aus $b^2 = ${l * l}${bVar ? `${bVar}^2` : ""}$ folgt $b = ${l}${bVar}$.`, alignedTex([`a^2 &= ${kk * kk === 1 ? "" : kk * kk}${v}^2 \\;\\Rightarrow\\; a = ${ax}`, `b^2 &= ${l * l}${bVar ? `${bVar}^2` : ""} \\;\\Rightarrow\\; b = ${l}${bVar}`])),
            wl("Mittelglied berechnen", `Das Mittelglied ist $2ab$, also das Doppelte vom Produkt aus $a$ und $b$.`, `2ab = 2 \\cdot ${ax} \\cdot ${l}${bVar} = ${2 * kk * l}${[v, bVar].sort().join("")}`),
            wl("Ganze Formel", "Jetzt passt die Lücke in die Formel.", `(${ax} ${s} ${l}${bVar})^2 = ${kk * kk === 1 ? "" : kk * kk}${v}^2 ${s} ${2 * kk * l}${[v, bVar].sort().join("")} + ${l * l}${bVar ? `${bVar}^2` : ""}`),
          ];
          hint = `Rechts steht $${l * l}${bVar ? `${bVar}^2` : ""}$: Welcher Term ergibt quadriert diesen Wert?`;
        }
      } else {
        const [p, q] = shuffle(rng, FRACS).slice(0, 2);
        const bVar = coin(rng) ? w : "";
        const a: Mn = { c: p, e: { [v]: 1 } }, b: Mn = { c: q, e: bVar ? { [bVar]: 1 } : {} };
        const r = binomExpand(type, a, b);
        content = { t: "math", tex: `\\left(\\frac{\\slot{0}}{\\slot{1}}${v} ${s} \\frac{\\slot{2}}{\\slot{3}}${bVar}\\right)^2 = ${pTex(r, "frac")}`, slots: [...fracSlots(p), ...fracSlots(q)],
          groups: [{ kind: "frac", num: 0, den: 1, value: [p.n, p.d], reduce: "remark", unsigned: true }, { kind: "frac", num: 2, den: 3, value: [q.n, q.d], reduce: "remark", unsigned: true }] };
        expl = `$${binomWork(type, a, b, "frac")}$`;
        wk = [
          wl("a und b bestimmen", "Die Lücken sind die Brüche in der Klammer. Ich suche den Bruch, der quadriert das passende Glied rechts ergibt – der Bruch wird dabei im Zähler und im Nenner quadriert.", alignedTex([`a^2 &= ${mTex(mmul(a, a), true, "frac")} \\;\\Rightarrow\\; a = ${mTex(a, true, "frac")}`, `b^2 &= ${mTex(mmul(b, b), true, "frac")} \\;\\Rightarrow\\; b = ${mTex(b, true, "frac")}`])),
          ...binomLines(type, a, b, "frac").slice(1),
        ];
        hint = `Rechts steht $${mTex(mmul(a, a), true, "frac")}$. Welcher Bruch ergibt quadriert diesen Wert?`;
        void r;
      }
    } else {
      if (level === 1) {
        const p = randInt(rng, 2, 12);
        const kind = randInt(rng, 0, 2);
        const sqGap = () => nn(p * p, { mistakes: [{ value: 2 * p, message: "b² heißt b · b, nicht 2 · b." }, { value: p, message: "Auch b wird quadriert." }] });
        if (kind === 0) content = m`(${v} + ${p})(${v} - ${nn(p)}) = ${v}^2 - ${sqGap()}`;
        else if (kind === 1) content = m`(${v} + ${nn(p)})(${v} - ${p}) = ${v}^2 - ${sqGap()}`;
        else content = m`(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${nn(p * p, { mistakes: [{ value: 2 * p, message: "b² heißt b · b, nicht 2 · b." }, { value: p, message: "Auch b wird quadriert." }] })}`;
        expl = `$(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${p * p}$`;
        wk = [
          wl("a und b erkennen", `Bei $(a + b)(a - b)$ steht in beiden Klammern dasselbe $a = ${v}$ und dasselbe $b = ${p}$, nur das Vorzeichen vor $b$ ist verschieden. Fehlt ein $b$ in einer Klammer, schreibe ich dort ${p} hin.`, `(${v} + ${p})(${v} - ${p})`),
          wl("b² berechnen", `Die 3. Formel lautet $${FORMULA[3]}$. Ich rechne $b^2 = ${p} \\cdot ${p} = ${p * p}$.`, `b^2 = ${p}^2 = ${p * p}`),
          wl("Ganze Gleichung", "Jetzt passen die Lücken in die Formel.", `(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${p * p}`),
        ];
        hint = `Vergleiche die beiden Klammern: Welche Zahl ist $b$, und was bedeutet $b^2$?`;
      } else if (level === 2) {
        const [k, l] = coprimePair(rng, 2, 9);
        content = m`(${nn(k)}${v} + ${l})(${nn(k)}${v} - ${nn(l)}) = ${k * k}${v}^2 - ${l * l}`;
        expl = `$a^2 = ${k * k}${v}^2$, also $a = ${k}${v}$; $b^2 = ${l * l}$, also $b = ${l}$: $(${k}${v} + ${l})(${k}${v} - ${l}) = ${k * k}${v}^2 - ${l * l}$`;
        wk = [
          wl("a und b bestimmen", `Rechts steht $a^2 - b^2$. Aus $a^2 = ${k * k}${v}^2$ folgt $a = ${k}${v}$, aus $b^2 = ${l * l}$ folgt $b = ${l}$. Diese Zahlen stehen in beiden Klammern.`, alignedTex([`a^2 &= ${k * k}${v}^2 \\;\\Rightarrow\\; a = ${k}${v}`, `b^2 &= ${l * l} \\;\\Rightarrow\\; b = ${l}`])),
          wl("Ganze Gleichung", "Jetzt passen die Lücken in die Formel.", `(${k}${v} + ${l})(${k}${v} - ${l}) = ${k * k}${v}^2 - ${l * l}`),
        ];
        hint = `Rechts steht $${k * k}${v}^2$ und $${l * l}$: Welcher Term ist $a^2$, welcher $b^2$?`;
      } else if (coin(rng, 0.3)) {
        // Stolperstelle: Summe von Quadraten lässt sich nicht so zerlegen
        const k = pick(rng, [2, 3, 4, 5, 0.5, 1.5]);
        const d = pick(rng, [0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1.2]);
        const sq = (x: number) => Math.round(x * x * 10000) / 10000;
        const plus = coin(rng);
        const term = `${texNumQ(sq(k))}${v}^2 ${plus ? "+" : "-"} ${texNumQ(sq(d))}${w}^2`;
        return {
          steps: [withW(step(`Lässt sich $${term}$ mit der 3. binomischen Formel als Produkt $(\\ldots + \\ldots)(\\ldots - \\ldots)$ schreiben?`,
            [{ t: "choice", options: ["ja", "nein"], answer: [plus ? 1 : 0], mistakes: [plus
              ? { option: 0, message: "Rechne (a + b)(a − b) aus: Es entsteht immer eine Differenz a² − b², nie eine Summe." }
              : { option: 1, message: "Hier steht eine Differenz zweier Quadrate – genau das liefert die 3. binomische Formel." }] }],
            `Der Term ist $${term}$. Rechne $(a + b)(a - b)$ aus: Steht zwischen den Quadraten ein Plus oder ein Minus?`,
            plus ? `Nein: $(a + b)(a - b) = a^2 - b^2$ ist immer eine Differenz. Die Summe $${term}$ lässt sich so nicht zerlegen.`
              : `Ja: $${term} = (${texNumQ(k)}${v} + ${texNumQ(d)}${w})(${texNumQ(k)}${v} - ${texNumQ(d)}${w})$.`), [
            wl("Was kommt bei der 3. Formel heraus?", "Ich multipliziere $(a + b)(a - b)$ aus: Die Mittelglieder heben sich auf, und es bleibt eine Differenz.", "(a + b)(a - b) = a^2 - ab + ab - b^2 = a^2 - b^2"),
            plus
              ? wl("Term prüfen", `Der Term $${term}$ ist eine Summe von zwei Quadraten, zwischen den Gliedern steht ein Plus. Die 3. Formel liefert aber immer ein Minus zwischen den Quadraten. Also lässt sich der Term so nicht zerlegen.`, `${texNumQ(sq(k))}${v}^2 + ${texNumQ(sq(d))}${w}^2 \\neq a^2 - b^2`)
              : wl("Term prüfen", `Der Term $${term}$ ist eine Differenz von zwei Quadraten: $a^2 = ${texNumQ(sq(k))}${v}^2$ mit $a = ${texNumQ(k)}${v}$ und $b^2 = ${texNumQ(sq(d))}${w}^2$ mit $b = ${texNumQ(d)}${w}$. Das passt zur 3. Formel.`, `${term} = (${texNumQ(k)}${v} + ${texNumQ(d)}${w})(${texNumQ(k)}${v} - ${texNumQ(d)}${w})`),
          ])],
        };
      } else {
        const k = pick(rng, [2, 3, 4, 5, 0.5, 1.5, 0.3, 1.2]);
        const d = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2]);
        const sq = (x: number) => Math.round(x * x * 10000) / 10000;
        const dec = { decimal: true };
        content = m`(${nn(k, dec)}${v} + ${d}${w})(${nn(k, dec)}${v} - ${nn(d, { ...dec, mistakes: [{ value: sq(d), message: "In die Klammer gehört b, nicht b²." }] })}${w}) = ${sq(k)}${v}^2 - ${nn(sq(d), { ...dec, mistakes: [{ value: 2 * d, message: "b² heißt b · b, nicht 2 · b." }, { value: r4(d * d * 10), message: "Zähle die Nachkommastellen: Beim Quadrieren verdoppelt sich ihre Anzahl." }] })}${w}^2`;
        expl = `$(${texNumQ(k)}${v} + ${texNumQ(d)}${w})(${texNumQ(k)}${v} - ${texNumQ(d)}${w}) = ${texNumQ(sq(k))}${v}^2 - ${texNumQ(sq(d))}${w}^2$`;
        wk = [
          wl("a und b erkennen", `In beiden Klammern stehen dieselben Glieder $a = ${texNumQ(k)}${v}$ und $b = ${texNumQ(d)}${w}$, nur das Vorzeichen vor $b$ ist verschieden.`, `(${texNumQ(k)}${v} + ${texNumQ(d)}${w})(${texNumQ(k)}${v} - ${texNumQ(d)}${w})`),
          wl("Quadrate berechnen", `Ich quadriere die Zahlen. Bei Dezimalzahlen verdoppelt sich die Zahl der Nachkommastellen: ${texNumQ(d).replace("{,}", ",")} · ${texNumQ(d).replace("{,}", ",")} = ${texNumQ(sq(d)).replace("{,}", ",")}.`, alignedTex([`a^2 &= (${texNumQ(k)}${v})^2 = ${texNumQ(sq(k))}${v}^2`, `b^2 &= (${texNumQ(d)}${w})^2 = ${texNumQ(sq(d))}${w}^2`])),
          wl("Ganze Gleichung", "Jetzt passen die Lücken in die Formel.", `(${texNumQ(k)}${v} + ${texNumQ(d)}${w})(${texNumQ(k)}${v} - ${texNumQ(d)}${w}) = ${texNumQ(sq(k))}${v}^2 - ${texNumQ(sq(d))}${w}^2`),
        ];
        hint = `In der zweiten Klammer steht $${texNumQ(d)}${w}$: Wie viele Nachkommastellen hat sein Quadrat?`;
      }
    }
    return {
      steps: [withW(step("Ergänze die fehlenden Zahlen.", [content], hint, expl), wk)],
    };
  };
}
const texNumQ = (x: number) => String(x).replace(".", "{,}");

// binomN-kopfrechnen -------------------------------------------------------------------

const r4 = (x: number) => Math.round(x * 10000) / 10000;

/** Lösungsweg „Quadrat im Kopf“: n = T ± e zerlegen, Formel anwenden, zusammenrechnen */
function squareLines(n: number, T: number, e: number, type: 1 | 2, tag = ""): WorkedLine[] {
  const s = type === 1 ? "+" : "-";
  const dec = !Number.isInteger(n) || !Number.isInteger(e);
  const mid = r4(2 * T * e), sq = r4(e * e), tot = r4(n * n);
  return [
    wl(tagT(tag, "Zahl zerlegen"), `${numT(n).replace("{,}", ",")} ist ${type === 1 ? "etwas größer" : "etwas kleiner"} als die runde Zahl ${numT(T).replace("{,}", ",")}: ${numT(n).replace("{,}", ",")} = ${numT(T).replace("{,}", ",")} ${s === "+" ? "+" : "−"} ${numT(e).replace("{,}", ",")}. So wird aus dem schwierigen Quadrat eine binomische Formel mit einer runden Zahl.`, `${numT(n)}^2 = (${numT(T)} ${s} ${numT(e)})^2`),
    wl(tagT(tag, "Formel anwenden"), `Mit $${FORMULA[type]}$, $a = ${numT(T)}$ und $b = ${numT(e)}$ rechne ich $a^2$, $2ab$ und $b^2$ einzeln aus.${dec ? " Beim Quadrieren einer Dezimalzahl verdoppelt sich die Zahl der Nachkommastellen." : ""}`, alignedTex([`${numT(n)}^2 &= ${numT(T)}^2 ${s} 2 \\cdot ${numT(T)} \\cdot ${numT(e)} + ${numT(e)}^2`, `&= ${numT(r4(T * T))} ${s} ${numT(mid)} + ${numT(sq)}`])),
    wl(tagT(tag, "Zusammenrechnen"), `Zum Schluss rechne ich von links nach rechts.`, `= ${numT(tot)}`),
  ];
}

/** Lösungsweg „Produkt (T + e)(T − e) im Kopf“ */
function productLines(T: number, e: number, tag = ""): WorkedLine[] {
  return [
    wl(tagT(tag, "Mitte finden"), `Die Zahlen ${T + e} und ${T - e} liegen gleich weit von ${T} entfernt, nämlich ${e}. Also ist ${T + e} = ${T} + ${e} und ${T - e} = ${T} − ${e}.`, `${T + e} \\cdot ${T - e} = (${T} + ${e})(${T} - ${e})`),
    wl(tagT(tag, "3. Formel anwenden"), `Das ist $(a + b)(a - b) = a^2 - b^2$ mit $a = ${T}$ und $b = ${e}$.`, `= ${T}^2 - ${e}^2 = ${T * T} - ${e * e}`),
    wl(tagT(tag, "Ausrechnen"), "Ich ziehe ab.", `= ${(T + e) * (T - e)}`),
  ];
}

/** Zeile „n² = (T ± e)² = T² ± 2Te + e² = n²“ mit Lücken; given = T vorgegeben */
function squareRow(n: number, T: number, e: number, type: 1 | 2, given: boolean, dec: boolean): MathContent {
  const s = type === 1 ? "+" : "-";
  const o = dec ? { decimal: true } : {};
  const mid = r4(2 * T * e), sq = r4(e * e), total = r4(n * n);
  const totalGap = nn(total, { ...o, mistakes: [
    { value: r4(T * T + (type === 1 ? 1 : -1) * 0 + e * e), message: `Das Mittelglied 2 · ${texNumQ(T).replace("{,}", ",")} · ${texNumQ(e).replace("{,}", ",")} fehlt.` },
    { value: r4(T * T + (type === 1 ? 1 : -1) * T * e + e * e), message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." },
    ...(type === 2 ? [{ value: r4(T * T - mid - sq), message: "b² wird addiert, auch bei der 2. binomischen Formel." }] : []),
  ] });
  const midGap = nn(mid, { ...o, mistakes: [{ value: r4(T * e), message: "Das Mittelglied ist 2 · a · b – vergiss die 2 nicht." }] });
  const sqGap = nn(sq, { ...o, mistakes: [{ value: r4(2 * e), message: "b² heißt b · b, nicht 2 · b." }] });
  if (given) return m`${n}^2 = (${T} ${s} ${nn(e, o)})^2 = ${r4(T * T)} ${s} ${midGap} + ${sqGap} = ${totalGap}`;
  return m`${n}^2 = (${nn(T, o)} ${s} ${nn(e, o)})^2 = ${nn(r4(T * T), o)} ${s} ${midGap} + ${sqGap} = ${totalGap}`;
}

function binomKopf(type: 1 | 2) {
  return (level: Level, rng: Rng): Draft => {
    const word = type === 1 ? "1." : "2.";
    if (level === 1) {
      const pool1 = [11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 31, 32, 33, 34, 41, 42, 43];
      const pool2 = [2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((t) => [1, 2, 3].map((e) => t * 10 - e));
      const ns = shuffle(rng, type === 1 ? pool1 : pool2).slice(0, 2);
      const rows = ns.map((n) => (type === 1 ? squareRow(n, Math.floor(n / 10) * 10, n % 10, 1, true, false) : squareRow(n, Math.ceil(n / 10) * 10, Math.ceil(n / 10) * 10 - n, 2, true, false)));
      const partsOf = (n: number) => { const T = type === 1 ? Math.floor(n / 10) * 10 : Math.ceil(n / 10) * 10; return { T, e: Math.abs(n - T) }; };
      return {
        steps: [withW(step(`Rechne im Kopf mit der ${word} binomischen Formel.`, rows,
          type === 1 ? `Zerlege ${ns[0]} in Zehner und Einer: Welche runde Zahl liegt darunter?` : `Wie weit ist ${ns[0]} von der nächsten Zehnerzahl entfernt?`,
          ns.map((n) => { const T = type === 1 ? Math.floor(n / 10) * 10 : Math.ceil(n / 10) * 10; const e = Math.abs(n - T); return `$${n}^2 = (${T} ${type === 1 ? "+" : "-"} ${e})^2 = ${T * T} ${type === 1 ? "+" : "-"} ${2 * T * e} + ${e * e} = ${n * n}$`; }).join("; ")), ns.flatMap((n, k) => squareLines(n, partsOf(n).T, partsOf(n).e, type, `(${k + 1})`)))],
      };
    }
    if (level === 2) {
      const pool: number[] = [];
      // nur geschickte Zerlegungen: Einer 1–4 (1. Formel) bzw. Rest 1–4 zur nächsten Zehnerzahl (2. Formel)
      if (type === 1) for (let n = 21; n <= 99; n++) { if (n % 10 >= 1 && n % 10 <= 4) pool.push(n); }
      else for (let n = 16; n <= 99; n++) { const e = Math.ceil(n / 10) * 10 - n; if (e >= 1 && e <= 4) pool.push(n); }
      const ns = shuffle(rng, pool).slice(0, 2);
      const rows = ns.map((n) => (type === 1 ? squareRow(n, Math.floor(n / 10) * 10, n % 10, 1, false, false) : squareRow(n, Math.ceil(n / 10) * 10, Math.ceil(n / 10) * 10 - n, 2, false, false)));
      const partsOf = (n: number) => { const T = type === 1 ? Math.floor(n / 10) * 10 : Math.ceil(n / 10) * 10; return { T, e: Math.abs(n - T) }; };
      return {
        steps: [withW(step(type === 1 ? "Zerlege in Zehner und Einer und rechne mit der 1. binomischen Formel." : "Schreibe als Differenz zur nächsten Zehnerzahl und rechne mit der 2. binomischen Formel.", rows,
          type === 1 ? `Zerlege ${ns[0]} in Zehner und Einer: Welche runde Zahl liegt darunter?` : `Wie weit ist ${ns[0]} von der nächsten Zehnerzahl entfernt?`,
          ns.map((n) => { const T = type === 1 ? Math.floor(n / 10) * 10 : Math.ceil(n / 10) * 10; const e = Math.abs(n - T); return `$${n}^2 = (${T} ${type === 1 ? "+" : "-"} ${e})^2 = ${T * T} ${type === 1 ? "+" : "-"} ${2 * T * e} + ${e * e} = ${n * n}$`; }).join("; ")), ns.flatMap((n, k) => squareLines(n, partsOf(n).T, partsOf(n).e, type, `(${k + 1})`)))],
      };
    }
    // Stufe 3
    if (type === 1 || coin(rng)) {
      let n: number, T: number, e: number, instr: string;
      if (type === 1 && coin(rng, 0.45)) {
        T = pick(rng, [100, 200, 300, 400, 500]); e = randInt(rng, 1, 9); n = T + e;
        instr = "Zerlege in Hunderter und Rest und rechne mit der 1. binomischen Formel.";
      } else if (type === 1) {
        T = pick(rng, [1, 2, 3, 4, 5, 10, 20, 30, 40, 50]); e = r4(randInt(rng, 1, 9) / 10); n = r4(T + e);
        instr = "Zerlege in die ganze Zahl und den Rest nach dem Komma und rechne mit der 1. binomischen Formel.";
      } else {
        T = pick(rng, [2, 3, 4, 5, 6, 10, 20, 30]); e = r4(randInt(rng, 1, 4) / 10); n = r4(T - e);
        instr = "Schreibe als Differenz zur nächsten ganzen Zahl und rechne mit der 2. binomischen Formel.";
      }
      const dec = !Number.isInteger(n);
      return {
        steps: [withW(step(instr, [squareRow(n, T, e, type, false, dec)],
          dec ? `Nimm $${texNumQ(n)}$: ${type === 1 ? "Der Rest nach dem Komma" : "Der Abstand zur nächsten ganzen Zahl"} hat 1 Stelle. Wie viele Nachkommastellen hat sein Quadrat?` : `Zerlege ${n} in eine runde Zahl und einen kleinen Rest: Was ergibt der Rest mal sich selbst?`,
          `$${texNumQ(n)}^2 = (${texNumQ(T)} ${type === 1 ? "+" : "-"} ${texNumQ(e)})^2 = ${texNumQ(r4(T * T))} ${type === 1 ? "+" : "-"} ${texNumQ(r4(2 * T * e))} + ${texNumQ(r4(e * e))} = ${texNumQ(r4(n * n))}$`), squareLines(n, T, e, type))],
      };
    }
    // geschickte Wahl zwischen 1. und 2. Formel
    const T = randInt(rng, 2, 9) * 10;
    const d = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
    const n = T + d;
    const up = d > 5;
    const opt1 = `$(${T} + ${d})^2$`, opt2 = `$(${T + 10} - ${10 - d})^2$`, both = "beide gleich geschickt";
    const ans = d === 5 ? 2 : up ? 1 : 0;
    return {
      steps: [
        withW(step(`Welche Zerlegung ist für $${n}^2$ geschickter?`,
          [{ t: "choice", options: [opt1, opt2, both], answer: [ans], mistakes: [0, 1, 2].filter((o) => o !== ans).map((o) => ({ option: o, message: o === 2 ? "Vergleiche die Reste: Einer ist kleiner – mit ihm rechnet es sich leichter." : d === 5 ? "Beide Reste sind 5 – keine Zerlegung ist leichter." : "Beide gehen – aber mit dem kleineren Rest rechnet es sich leichter." })) }],
          `Für $${n}^2$: Wie weit ist ${n} von ${T} und wie weit von ${T + 10} entfernt?`,
          d === 5 ? `$${n} = ${T} + 5 = ${T + 10} - 5$ – beide Reste sind gleich.` : up ? `$${n} = ${T + 10} - ${10 - d}$ – der Rest ${10 - d} ist kleiner als ${d}.` : `$${n} = ${T} + ${d}$ – der Rest ${d} ist kleiner als ${10 - d}.`), [
          wl("Zwei Möglichkeiten", `${n} liegt zwischen ${T} und ${T + 10}. Ich kann ${n} als Summe schreiben oder als Differenz.`, alignedTex([`${n} &= ${T} + ${d}`, `${n} &= ${T + 10} - ${10 - d}`])),
          wl("Reste vergleichen", d === 5 ? `Beide Reste sind 5. Beide Zerlegungen sind gleich geschickt.` : `Der Rest bei der Summe ist ${d}, bei der Differenz ${10 - d}. Mit dem kleineren Rest ist das Quadrieren und das Mittelglied $2ab$ leichter. Hier ist das ${up ? "die Differenz (2. Formel)" : "die Summe (1. Formel)"}.`, `${d} ${d < 10 - d ? "<" : d > 10 - d ? ">" : "="} ${10 - d}`),
        ]),
        withW(step(`Berechne $${n}^2$.`, [m`${n}^2 = ${nn(n * n, { mistakes: [{ value: up ? (T + 10) ** 2 + (10 - d) ** 2 : T * T + d * d, message: "Das Mittelglied 2ab fehlt." }] })}`],
          up ? `$(${T + 10} - ${10 - d})^2 = a^2 - 2ab + b^2$` : `$(${T} + ${d})^2 = a^2 + 2ab + b^2$`,
          up ? `$(${T + 10} - ${10 - d})^2 = ${(T + 10) ** 2} - ${2 * (T + 10) * (10 - d)} + ${(10 - d) ** 2} = ${n * n}$` : `$(${T} + ${d})^2 = ${T * T} + ${2 * T * d} + ${d * d} = ${n * n}$`),
          up ? squareLines(n, T + 10, 10 - d, 2) : squareLines(n, T, d, 1)),
      ],
    };
  };
}

// binomN-fehler ------------------------------------------------------------------------

function binomFehler(type: BinomType) {
  return (level: Level, rng: Rng): Draft => {
    const name = pick(rng, NAMES);
    const correct = coin(rng, 0.45);
    const v = pick(rng, V1);
    const p = randInt(rng, 2, 9);
    if (type === 3 && level === 3) return binom3FehlerSchwer(rng, name, v, p);
    // Zahlen je Stufe schwerer; die Fehlertypen sind über alle Stufen gemischt
    const a: Mn = level === 1 ? mn(1, v) : level === 2 ? (coin(rng) ? mn(1, v) : mn(randInt(rng, 2, 4), v)) : mn(randInt(rng, 2, 5), v);
    const b: Mn = mn(p);
    let shownL = binomTex(type, a, b);
    let shownR: P;
    let why: string;
    let t: BinomType = type;
    const e = binomExpand(type, a, b);
    const a2 = e[0], b2 = mmul(b, b), ab = mmul(a, b), ab2 = mscale(ab, 2);
    const naiveA: Mn = { c: a.c, e: { [v]: 2 } };
    const hasCoef = a.c.n !== 1;
    type Err = { r: P; why: string };
    let errs: Err[];
    if (type === 1) errs = [
      { r: [a2, b2], why: "Das Mittelglied 2ab fehlt." },
      { r: [a2, ab, b2], why: "Das Mittelglied ist 2ab – es wurde nicht verdoppelt." },
      { r: [a2, ab2, b], why: "b wurde nicht quadriert: Das letzte Glied ist b · b." },
      { r: [a2, mneg(ab2), b2], why: "Das ist die 2. binomische Formel – bei (a + b)² ist das Mittelglied positiv." },
      ...(hasCoef ? [{ r: [naiveA, ab2, b2], why: `Die Zahl vor $${v}$ wurde nicht mitquadriert: $${sqTex(a)} = ${mTex(a2)}$.` }] : []),
    ];
    else if (type === 2) errs = [
      { r: [a2, mneg(b2)], why: "Das Mittelglied −2ab fehlt, und b² wird addiert – das ist keine 3. binomische Formel." },
      { r: [a2, mneg(ab2), mneg(b2)], why: "b² ist ein Quadrat und wird addiert: (a − b)² = a² − 2ab + b²." },
      { r: [a2, mneg(ab), b2], why: "Das Mittelglied ist −2ab – es wurde nicht verdoppelt." },
      { r: [a2, ab2, b2], why: "Das ist die 1. binomische Formel – bei (a − b)² ist das Mittelglied negativ." },
      ...(hasCoef ? [{ r: [naiveA, mneg(ab2), b2], why: `Die Zahl vor $${v}$ wurde nicht mitquadriert: $${sqTex(a)} = ${mTex(a2)}$.` }] : []),
    ];
    else errs = [
      { r: [a2, mneg(b)], why: "b wurde nicht quadriert: (a + b)(a − b) = a² − b²." },
      { r: [a2, b2], why: "Zwischen a² und b² steht ein Minus: (a + b)(a − b) = a² − b²." },
      { r: [a2, mneg(ab2), b2], why: "Das ist die 2. binomische Formel. Bei (a + b)(a − b) heben sich die Mittelglieder auf." },
      ...(hasCoef ? [{ r: [naiveA, mneg(b2)], why: `Die Zahl vor $${v}$ wurde nicht mitquadriert: $${sqTex(a)} = ${mTex(a2)}$.` }] : []),
    ];
    const err = pick(rng, errs);
    shownR = correct ? e : err.r;
    why = err.why;
    if (type === 2 && level === 3 && coin(rng, 0.5)) {
      // (−v − p)² = (v + p)²  bzw. (−v + p)² = (v − p)²
      const plus = coin(rng);
      t = plus ? 1 : 2;
      shownL = plus ? `(-${mTex(a)} - ${p})^2` : `(-${mTex(a)} + ${p})^2`;
      shownR = correct ? binomExpand(t, a, b) : binomExpand(plus ? 2 : 1, a, b);
      why = plus ? `$${shownL} = ${binomTex(1, a, b)}$: Minus mal Minus ergibt Plus, das Mittelglied ist positiv.` : `$${shownL} = ${binomTex(2, a, b)}$: Das Mittelglied ist negativ.`;
    }
    const keys = varsOf([a, b]);
    const r = res(binomExpand(t, a, b));
    const src = shownL !== binomTex(t, a, b) ? `$${shownL} = ${binomTex(t, a, b)} = ${pTex(r)}$` : `$${binomWork(t, a, b)}$`;
    const alt = shownL !== binomTex(t, a, b);
    const facts: P[] = alt ? (t === 1 ? [[mneg(a), mneg(b)], [mneg(a), mneg(b)]] : [[mneg(a), b], [mneg(a), b]]) : t === 3 ? [[a, b], [a, mneg(b)]] : t === 1 ? [[a, b], [a, b]] : [[a, mneg(b)], [a, mneg(b)]];
    const rightLines = [...(alt ? [wl("Klammer umformen", why, `${shownL} = ${binomTex(t, a, b)}`)] : []), ...binomLines(t, a, b)];
    const compareLine = correct
      ? wl("Mit dem Ergebnis von " + name + " vergleichen", `Das Ergebnis von ${name} stimmt mit meiner Rechnung überein.`, `${pTex(shownR)} = ${pTex(r)}`)
      : wl("Mit dem Ergebnis von " + name + " vergleichen", alt ? `${name} hat das Ergebnis der anderen Formel genommen: $${pTex(shownR)}$. Richtig ist $${pTex(r)}$.` : `${why} Richtig ist $${pTex(r)}$.`, `${pTex(shownR)} \\neq ${pTex(r)}`);
    return {
      intro: [text(`${name} hat gerechnet:`), { t: "math", tex: `${shownL} = ${pTex(shownR)}` }],
      steps: [
        withW(retry(step(`Hat ${name} richtig gerechnet?`,
          [rightWrong(correct, "Rechne selbst mit der binomischen Formel nach und vergleiche Glied für Glied.", "Rechne noch einmal nach: Alle Glieder stimmen.")],
          `Nimm $${shownL}$: Welches Glied ist $a$, welches $b$?`,
          correct ? `Richtig: ${src}` : `Falsch. ${why} Richtig: ${src}`), t === 3
            ? `Rechne zuerst $a^2 = ${mTex(a2)}$ und $b^2 = ${mTex(b2)}$ aus. Vergleiche dann die beiden Quadrate mit der Rechnung von ${name}.`
            : `${firstSquare(a)} Vergleiche dann das Mittelglied.`), [...rightLines, compareLine]),
        correct ? insertCheck(shownL, binomExpand(t, a, b), v, pick(rng, [1, 2, 3]), facts) : withW(retry(step("Schreibe das richtige Ergebnis auf.",
          [text(`$${shownL} = $`, tgap(pTip(r), keys, { form: "combined", mistakes: binomMistakes(t, a, b) }))],
          `Nimm $${shownL}$: Welches Glied ist $a$, welches $b$?`, src), `${firstSquare(a)} ${t === 3 ? "Danach ziehst du $b^2$ ab." : t === 2 ? "Danach wird $2ab$ abgezogen." : "Danach kommt das Mittelglied $2ab$."}`), rightLines),
      ],
    };
  };
}

// ===========================================================================
// 3.10 Die 3. binomische Formel
// ===========================================================================

/** Stufe 3: Summe zweier Quadrate „faktorisiert“, Quadrate in den Klammern – Aussagen prüfen, dann korrigieren */
function binom3FehlerSchwer(rng: Rng, name: string, v: string, p: number): Draft {
  const w = pick(rng, V1.filter((u) => u !== v));
  const [q, r] = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((k) => k !== p)).slice(0, 2);
  const two = coin(rng, 0.5);
  const A = `${v}^2`;
  const B2 = two ? `${w}^2` : String(p * p);
  const B = two ? w : String(p);
  const sumSq = `$${A} + ${B2} = (${v} + ${B})(${v} - ${B})$`;
  const inSq = `$${A} - ${B2} = (${A} + ${B2})(${A} - ${B2})$`;
  const asSq = `$${v}^2 - ${r * r} = (${v} - ${r})^2$`;
  const ok1 = `$${q * q} - ${v}^2 = (${q} + ${v})(${q} - ${v})$`;
  const ok2 = `$${v}^2 - ${r * r} = (${v} - ${r})(${v} + ${r})$`;
  const wrongs = [sumSq, inSq];
  const options = shuffle(rng, [...wrongs, ok1, ok2]);
  void asSq;
  const a = mn(1, v), b = two ? mn(1, w) : mn(p);
  const keys = varsOf([a, b]);
  return {
    intro: [text(`${name} hat mit der 3. binomischen Formel umgeformt.`)],
    steps: [
      withW(step("Welche Umformungen sind richtig?",
        [{ t: "choice", options, multiple: true, answer: [options.indexOf(ok1), options.indexOf(ok2)], mistakes: [
          { option: options.indexOf(sumSq), message: "Rechne die rechte Seite aus: Es kommt eine Differenz heraus, keine Summe. Eine Summe von Quadraten lässt sich so nicht zerlegen." },
          { option: options.indexOf(inSq), message: "Rechne die rechte Seite aus: Es entstehen Hochzahlen 4. In die Klammern gehören a und b, nicht a² und b²." },
          { option: options.indexOf(ok2), message: "Die Reihenfolge der Klammern ist egal – rechne nach." },
        ] }],
        "Prüfe jede rechte Seite mit der 3. binomischen Formel und vergleiche mit links.",
        `Richtig sind ${ok1} und ${ok2}. Falsch: ${sumSq} (rechts ergibt $${A} - ${B2}$) und ${inSq} (rechts ergibt Hochzahlen 4).`), [
        wl("Summe von Quadraten", `${sumSq}: Ich multipliziere die rechte Seite aus. Es kommt eine Differenz heraus, links steht aber eine Summe. Eine Summe von Quadraten lässt sich so nicht zerlegen. Falsch.`, `(${v} + ${B})(${v} - ${B}) = ${v}^2 - ${B2}`),
        wl("Quadrate in den Klammern", `${inSq}: Ich multipliziere die rechte Seite aus. Es entstehen Hochzahlen 4, links stehen aber nur Hochzahlen 2. In die Klammern gehören $a$ und $b$, nicht $a^2$ und $b^2$. Falsch.`, `(${A} + ${B2})(${A} - ${B2}) = ${v}^4 - ${two ? `${w}^4` : String((p * p) ** 2)}`),
        wl("Richtige Umformung (1)", `${ok1}: Hier ist $a = ${q}$ und $b = ${v}$. Ausmultipliziert gibt die rechte Seite $a^2 - b^2$, also die linke Seite. Richtig.`, `(${q} + ${v})(${q} - ${v}) = ${q * q} - ${v}^2`),
        wl("Richtige Umformung (2)", `${ok2}: Hier ist $a = ${v}$ und $b = ${r}$. Die Reihenfolge der Klammern ist egal, das Produkt bleibt gleich. Richtig.`, `(${v} - ${r})(${v} + ${r}) = ${v}^2 - ${r * r}`),
      ]),
      withW(retry(step(`Forme $${A} - ${B2}$ richtig mit der 3. binomischen Formel um.`,
        [text(`$${A} - ${B2} = $`, tgap(binomTip(3, a, b), keys, { form: "binomial", mistakes: [...factorMistakes(3, a, b), { term: `(${A}+${B2})(${A}-${B2})`, message: "In die Klammern gehören a und b, nicht a² und b²." }] }))],
        `Welcher Term ergibt quadriert $${A}$, welcher $${B2}$?`,
        `$${A} - ${B2} = ${binomTex(3, a, b)}$`), `$${A}$ ist das Quadrat von $${mTex(a)}$, also $a = ${mTex(a)}$. Suche dann den Term für $${B2}$.`), factorLines(3, a, b)),
    ],
  };
}

function binom3Faktor(level: Level, rng: Rng): Draft {
  const v = pick(rng, V1);
  const w = pick(rng, V1.filter((u) => u !== v));
  let a: Mn, b: Mn, shown: P;
  if (level === 1) { a = mn(1, v); b = mn(randInt(rng, 2, 12)); shown = binomExpand(3, a, b); }
  else if (level === 2) {
    if (coin(rng)) { a = mn(randInt(rng, 2, 12)); b = mn(1, v); shown = binomExpand(3, a, b); }
    else { const [k, l] = coprimePair(rng, 2, 9); a = mn(k, v); b = coin(rng) ? mn(l) : mn(l, w); shown = binomExpand(3, a, b); }
  } else {
    const kind = randInt(rng, 0, 2);
    if (kind === 0) { a = mn(randInt(rng, 2, 12)); b = mn(pick(rng, [1, 1, 2, 3]), v); const e = binomExpand(3, a, b); shown = [e[1], e[0]]; }
    else if (kind === 1) { a = mn(1, [v, w].sort().join("")); b = mn(randInt(rng, 2, 9)); shown = binomExpand(3, a, b); }
    else { a = mn(randInt(rng, 2, 9)); b = mn(randInt(rng, 2, 5), [v, w].sort().join("")); shown = binomExpand(3, a, b); }
  }
  const keys = varsOf([a, b]);
  return {
    steps: [withW(retry(step(
      "Schreibe als Produkt mit der 3. binomischen Formel.",
      [text(`$${pTex(shown)} = $`, tgap(binomTip(3, a, b), keys, { form: "binomial", mistakes: factorMistakes(3, a, b) }))],
      `In $${pTex(shown)}$: Welches Glied ist $a^2$ (mit Plus), welches $b^2$ (mit Minus)?`,
      `$${pTex(shown)} = ${sqTex(a)} - ${sqTex(b)} = ${binomTex(3, a, b)}$`,
    ), `In $${pTex(shown)}$ ist $${sqTex(a)}$ das Quadrat mit Plus: $a = ${mTex(a)}$. Suche dann das Quadrat mit Minus.`), factorLines(3, a, b, shown))],
  };
}

function binom3Kopf(level: Level, rng: Rng): Draft {
  const row = (T: number, e: number, given: boolean) => {
    const prod = (T + e) * (T - e);
    const res1 = nn(prod, { mistakes: [{ value: T * T + e * e, message: "Bei der 3. binomischen Formel wird b² abgezogen." }, { value: T * T - 2 * e, message: "b² heißt b · b, nicht 2 · b." }] });
    if (given) return m`${T + e} \cdot ${T - e} = (${T} + ${nn(e)})(${T} - ${nn(e)}) = ${T * T} - ${nn(e * e, { mistakes: [{ value: 2 * e, message: "b² heißt b · b, nicht 2 · b." }] })} = ${res1}`;
    return m`${T + e} \cdot ${T - e} = (${nn(T)} + ${nn(e)})(${nn(T)} - ${nn(e)}) = ${nn(T * T)} - ${nn(e * e, { mistakes: [{ value: 2 * e, message: "b² heißt b · b, nicht 2 · b." }] })} = ${res1}`;
  };
  const expl = (T: number, e: number) => `$${T + e} \\cdot ${T - e} = (${T} + ${e})(${T} - ${e}) = ${T * T} - ${e * e} = ${(T + e) * (T - e)}$`;
  if (level === 1) {
    const pairs = shuffle(rng, [20, 30, 40, 50, 60, 70, 80, 90].flatMap((T) => [1, 2, 3, 4, 5].map((e) => [T, e]))).slice(0, 2);
    return {
      steps: [withW(step("Rechne geschickt mit der 3. binomischen Formel.", pairs.map(([T, e]) => row(T, e, true)),
        `Nimm ${pairs[0][0] + pairs[0][1]} und ${pairs[0][0] - pairs[0][1]}: Welche Zehnerzahl liegt genau in der Mitte?`, pairs.map(([T, e]) => expl(T, e)).join("; ")), pairs.flatMap(([T, e], k) => productLines(T, e, `(${k + 1})`)))],
    };
  }
  if (level === 2) {
    const T = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100]);
    const e = randInt(rng, 3, 9);
    const [x, y] = [T + e, T - e];
    return {
      steps: [withW(step(`Berechne $${x} \\cdot ${y}$ geschickt mit der 3. binomischen Formel.`, [row(T, e, false)],
        `Nimm ${x} und ${y}: Welche Zahl liegt genau in der Mitte?`, expl(T, e)), productLines(T, e))],
    };
  }
  const yes: [number, number][] = [], no: [number, number][] = [];
  while (yes.length < 2) {
    const T = randInt(rng, 2, 9) * 10, e = randInt(rng, 1, 8);
    if (!yes.some(([t, f]) => t === T && f === e)) yes.push([T, e]);
  }
  while (no.length < 2) {
    const a = randInt(rng, 21, 95), b = a + pick(rng, [1, 3, 5, 7, 9]);
    if (!no.some(([u]) => u === a)) no.push([a, b]);
  }
  const yesT = yes.map(([T, e]) => `$${T + e} \\cdot ${T - e}$`);
  const noT = no.map(([a, b]) => `$${b} \\cdot ${a}$`);
  const options = shuffle(rng, [...yesT, ...noT]);
  const [T, e] = yes[0];
  return {
    steps: [
      withW(step("Bei welchen Produkten hilft die 3. binomische Formel beim Kopfrechnen?",
        [{ t: "choice", options, multiple: true, answer: yesT.map((o) => options.indexOf(o)), mistakes: noT.map((o) => ({ option: options.indexOf(o), message: "Die Mitte zwischen diesen Faktoren ist keine ganze Zahl – die Formel hilft hier nicht." })) }],
        "Prüfe bei jedem Produkt mit der 3. binomischen Formel, ob die Mitte rund ist.",
        `Passend: ${yesT.join(" und ")} (Mitte ${yes[0][0]} bzw. ${yes[1][0]}). Bei ${noT.join(" und ")} ist der Abstand ungerade.`), [
        wl("Mitte suchen", "Die 3. Formel hilft, wenn beide Faktoren gleich weit von einer runden Zahl in der Mitte entfernt liegen. Die Mitte ist die Summe beider Faktoren geteilt durch 2.", undefined),
        wl("Passende Produkte", `Bei ${yesT[0]} und ${yesT[1]} liegt die Mitte genau auf einer runden Zahl.`, alignedTex(yes.map(([t, f]) => `(${t + f} + ${t - f})${COLON}2 &= ${t}`))),
        wl("Nicht passende Produkte", `Bei ${noT[0]} und ${noT[1]} liegt die Mitte zwischen zwei ganzen Zahlen – der Abstand der Faktoren ist ungerade. Die Formel hilft hier nicht.`, alignedTex(no.map(([a, b]) => `(${b} + ${a})${COLON}2 &= ${numT((a + b) / 2)}`))),
      ]),
      withW(step(`Berechne ${yesT[0]}.`, [m`${T + e} \cdot ${T - e} = ${nn((T + e) * (T - e), { mistakes: [{ value: T * T + e * e, message: "Bei der 3. binomischen Formel wird b² abgezogen." }] })}`],
        `Nimm ${T + e} und ${T - e}: Welche Zahl liegt genau in der Mitte?`, expl(T, e)), productLines(T, e)),
    ],
  };
}

function binom3Flaeche(level: Level, rng: Rng): Draft {
  // Quadrat oben, das umgelegte Rechteck darunter (nicht nebeneinander): so bleibt die Zeichnung schmal und auf dem Handy mit lesbarer
  // Schrift ohne waagerechtes Scrollen darstellbar (nebeneinander war sie ~19 Einheiten breit). Fingerabdruck (taskKey) = frühere Zeichnung (keyAs).
  const figure = (la: string, lb: string, rect: [string, string] | null, ratio?: number): Content => {
    const A = 4.4;
    const B = ratio !== undefined ? Math.round(Math.min(2, Math.max(0.9, A * ratio)) * 10) / 10 : 1.6;
    const items: FigureItem[] = [
      { k: "polygon", points: [[0, 0], [A, 0], [A, A - B], [A - B, A - B], [A - B, A], [0, A]], fill: true, sideLabels: [la, null, null, null, null, la] },
      { k: "polygon", points: [[A - B, A - B], [A, A - B], [A, A], [A - B, A]], hatch: "muted", sideLabels: [null, lb, lb, null] },
    ];
    let width = A, height = A;
    if (rect) {
      const ry = A + 1.4;
      items.push({ k: "polygon", points: [[0, ry], [A + B, ry], [A + B, ry + A - B], [0, ry + A - B]], fill: true, sideLabels: [null, null, rect[0], rect[1]] }); // Länge unten, Breite links (rechts würde die Zeichnung breiter)
      items.push({ k: "segment", from: [A, ry], to: [A, ry + A - B], dashed: true });
      width = A + B;
      height = ry + A - B;
    }
    // frühere Zeichnung (Quadrat und Rechteck nebeneinander) nur für den Fingerabdruck
    const AO = 7;
    const BO = ratio !== undefined ? Math.round(Math.min(3.5, Math.max(1.2, AO * ratio)) * 10) / 10 : 2.6;
    const x0 = 1.5, y0 = 1.5;
    const oldItems: FigureItem[] = [
      { k: "polygon", points: [[x0, y0], [x0 + AO, y0], [x0 + AO, y0 + AO - BO], [x0 + AO - BO, y0 + AO - BO], [x0 + AO - BO, y0 + AO], [x0, y0 + AO]], fill: true, sideLabels: [la, null, null, null, null, la] },
      { k: "polygon", points: [[x0 + AO - BO, y0 + AO - BO], [x0 + AO, y0 + AO - BO], [x0 + AO, y0 + AO], [x0 + AO - BO, y0 + AO]], hatch: "muted", sideLabels: [null, lb, lb, null] },
    ];
    let widthOld = x0 + AO + 2;
    if (rect) {
      const rx = x0 + AO + 3, ry = y0 + 1;
      oldItems.push({ k: "polygon", points: [[rx, ry], [rx + AO + BO, ry], [rx + AO + BO, ry + AO - BO], [rx, ry + AO - BO]], fill: true, sideLabels: [null, rect[1], rect[0], null] });
      oldItems.push({ k: "segment", from: [rx + AO, ry], to: [rx + AO, ry + AO - BO], dashed: true });
      widthOld = rx + AO + BO + 1.5;
    }
    return { t: "figure", width, height, items, keyAs: [{ t: "figure", width: Math.ceil(widthOld), height: Math.ceil(y0 + AO + 1.5), items: oldItems }] };
  };
  if (level === 1) {
    // Buchstaben oder Zahlen (Seitenlängen in cm)
    let [a, b] = pick(rng, [["a", "b"], ["x", "y"], ["p", "q"], ["m", "n"], ["r", "s"], ["u", "v"]]);
    let unit = "";
    let ratio: number | undefined;
    if (coin(rng, 0.7)) { const A = randInt(rng, 5, 20); const bb = randInt(rng, 1, Math.floor(A / 2)); a = String(A); b = String(bb); unit = " cm"; ratio = bb / A; }
    const left = ["das große Quadrat (mit dem kleinen)", "das kleine, ausgeschnittene Quadrat", "die getönte Restfläche, berechnet als Differenz", "das Rechteck nach dem Umlegen, berechnet als Länge mal Breite"];
    const rightAll = [$(`${a}^2`), $(`${b}^2`), $(`${a}^2 - ${b}^2`), $(`(${a} + ${b})(${a} - ${b})`)];
    const right = shuffle(rng, rightAll);
    return {
      intro: [text(`Aus einem Quadrat mit der Seite $${a}$${unit} wird ein kleines Quadrat mit der Seite $${b}$${unit} ausgeschnitten. Der Rest wird zu einem Rechteck umgelegt.`), figure(a, b, [`${a} + ${b}`, `${a} − ${b}`], ratio)],
      steps: [withW(step("Ordne jeder Fläche den passenden Term zu.",
        [{ t: "match", left, right, answer: rightAll.map((r) => right.indexOf(r)), mistakes: [
          { left: 2, right: right.indexOf(rightAll[3]), message: "Die Restfläche berechnest du hier als großes Quadrat minus kleines Quadrat." },
          { left: 3, right: right.indexOf(rightAll[2]), message: "Beim Rechteck rechnest du Länge mal Breite." },
        ] }],
        `Nimm die Quadrate mit den Seiten $${a}$ und $${b}$: Wie groß ist die getönte Restfläche vorher, und welche Seiten hat das Rechteck danach?`,
        `$${a}^2 - ${b}^2 = (${a} + ${b})(${a} - ${b})$: Die getönte Fläche ist vor und nach dem Umlegen gleich groß.`), (() => {
        const num = /^[0-9]+$/.test(a);
        const A = Number(a), Bn = Number(b);
        return [
          wl("Großes Quadrat", `Das große Quadrat hat die Seite $${a}$${unit}. Sein Flächeninhalt ist Seite mal Seite.`, `${a}^2${num ? ` = ${A * A}` : ""}`, [figure(a, b, [`${a} + ${b}`, `${a} − ${b}`], ratio)]),
          wl("Kleines Quadrat", `Das ausgeschnittene Quadrat hat die Seite $${b}$${unit}. Sein Flächeninhalt ist Seite mal Seite.`, `${b}^2${num ? ` = ${Bn * Bn}` : ""}`),
          wl("Restfläche", `Die getönte Restfläche bleibt übrig, wenn man das kleine Quadrat vom großen abzieht.`, `${a}^2 - ${b}^2${num ? ` = ${A * A} - ${Bn * Bn} = ${A * A - Bn * Bn}` : ""}`),
          wl("Rechteck nach dem Umlegen", `Legt man die Restfläche um, entsteht ein Rechteck mit der Länge $${a} + ${b}$ und der Breite $${a} - ${b}$. Sein Flächeninhalt ist Länge mal Breite – genauso groß wie die Restfläche.`, `(${a} + ${b})(${a} - ${b})${num ? ` = ${A + Bn} \\cdot ${A - Bn} = ${(A + Bn) * (A - Bn)}` : ""}`),
        ];
      })())],
    };
  }
  const v = pick(rng, ["x", "a", "s", "y", "t", "z", "u"]);
  const p = randInt(rng, 1, 12);
  if (level === 2) {
    const keys = [v];
    return {
      intro: [text(`Aus einem Quadrat mit der Seite $${v}$ wird ein Quadrat mit der Seite ${p} ausgeschnitten. Der Rest wird zu einem Rechteck umgelegt.`), figure(v, String(p), ["?", "?"])],
      steps: [withW(step("Gib die Seitenlängen des Rechtecks und seinen Flächeninhalt an.",
        [join(["\\text{Länge} = ", tgap(pTip([mn(1, v), mn(p)]), keys, { mistakes: [{ term: `${v}-${p}`, message: "Die lange Seite wird durch das Umlegen länger." }] }),
          " \\qquad \\text{Breite} = ", tgap(pTip([mn(1, v), mn(-p)]), keys, { mistakes: [{ term: `${v}+${p}`, message: "Die kurze Seite ist um das ausgeschnittene Stück kürzer." }] })], ""),
        text("Flächeninhalt $= $", tgap(pTip([mn(1, `${v}2`), mn(-p * p)]), keys, { form: "combined", mistakes: binomMistakes(3, mn(1, v), mn(p)) }))],
        `Aus der Seite $${v}$ wird ${p} ausgeschnitten: Was wird aus der langen Seite, was aus der kurzen?`,
        `Länge $${v} + ${p}$, Breite $${v} - ${p}$, Flächeninhalt $(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${p * p}$`), [
        wl("Streifen umlegen", `Aus dem Quadrat mit der Seite $${v}$ wird ein Quadrat mit der Seite ${p} ausgeschnitten. Der übrige Streifen wird umgelegt, sodass ein Rechteck entsteht.`, undefined, [figure(v, String(p), [`${v} + ${p}`, `${v} − ${p}`])]),
        wl("Länge und Breite", `Die lange Seite wird um ${p} länger: $${v} + ${p}$. Die kurze Seite ist um ${p} kürzer als $${v}$: $${v} - ${p}$.`, `\\text{Länge} = ${v} + ${p} \\qquad \\text{Breite} = ${v} - ${p}`),
        wl("Flächeninhalt", `Der Flächeninhalt ist Länge mal Breite. Mit der 3. binomischen Formel $${FORMULA[3]}$ ($a = ${v}$, $b = ${p}$) ist das $a^2 - b^2$.`, alignedTex([`A &= (${v} + ${p})(${v} - ${p})`, `&= ${v}^2 - ${p}^2`, `&= ${v}^2 - ${p * p}`])),
      ])],
    };
  }
  const correct = `Aus einem Quadrat mit der Seite $${v}$ wird ein Quadrat mit der Seite ${p} ausgeschnitten.`;
  const wrong = shuffle(rng, [
    { text: `Aus einem Quadrat mit der Seite $${v} + ${p}$ wird ein Quadrat mit der Seite ${p} ausgeschnitten.`, message: `Rechne nach: $(${v} + ${p})^2 - ${p * p}$ ist nicht $${v}^2 - ${p * p}$.` },
    { text: `Ein Quadrat mit der Seite $${v}$ wird an einer Seite um ${p} verlängert.`, message: `Das ergäbe $${v}(${v} + ${p})$ – hier fehlt das Minus.` },
    { text: `Aus einem Quadrat mit der Seite $${v}$ wird ein Streifen der Breite ${p} abgeschnitten.`, message: `Das ergäbe $${v}(${v} - ${p}) = ${v}^2 - ${p}${v}$.` },
    { text: `Ein Rechteck hat die Seiten $${v}$ und ${p}.`, message: `Das ergäbe $${p}${v}$ – ohne Quadrat.` },
    { text: `Ein Quadrat hat die Seite $${v} - ${p}$.`, message: `Das ergäbe $(${v} - ${p})^2$ – mit Mittelglied.` },
  ]).slice(0, 3);
  return {
    steps: [withW(step(`Welche Beschreibung passt zum Flächeninhalt $(${v} + ${p})(${v} - ${p})$?`, [choiceOf(rng, correct, wrong)],
      `Rechne $(${v} + ${p})(${v} - ${p})$ zuerst mit der 3. binomischen Formel aus.`,
      `$(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${p * p}$: großes Quadrat $${v}^2$ minus kleines Quadrat $${p}^2$.`), [
      wl("Term ausmultiplizieren", `Mit der 3. binomischen Formel $${FORMULA[3]}$ ($a = ${v}$, $b = ${p}$) rechne ich den Flächeninhalt aus.`, `(${v} + ${p})(${v} - ${p}) = ${v}^2 - ${p}^2 = ${v}^2 - ${p * p}`),
      wl("Passende Beschreibung", `$${v}^2$ ist ein Quadrat mit der Seite $${v}$, $${p * p}$ ist ein Quadrat mit der Seite ${p}. Der Term $${v}^2 - ${p * p}$ passt also dazu, dass aus dem großen Quadrat das kleine ausgeschnitten wird.`, `${v}^2 - ${p}^2`),
      ...wrong.map((w) => wl("Andere Beschreibung", `${w.text} ${w.message}`)),
    ])],
  };
}

// ===========================================================================
// Gemischt: passende Formel, vereinfachen, Gleichungen
// ===========================================================================

interface WTerm { tex: string; kind: BinomType | 0; product: boolean; a?: Mn; b?: Mn; answer?: TermGap; why: string }

/** Term für „welche Formel?“: Produktform oder ausmultipliziert; kind 0 = keine Formel passt */
function welcheTerm(rng: Rng, kind: BinomType | 0, product: boolean): WTerm {
  const v = pick(rng, V1);
  // kein gemeinsamer Faktor (sonst wäre erst auszuklammern): ggT(k, b) = 1
  const k = pick(rng, [1, 1, 2, 3]);
  let bn: number;
  do bn = randInt(rng, 1, 9); while (gcd(k, bn) !== 1);
  const a = mn(k, v), b = mn(bn);
  const keys = [v];
  if (kind === 0) {
    const p = b.c.n;
    const opts: P[] = [
      [mmul(a, a), mmul(a, b), mmul(b, b)],
      [mmul(a, a), mmul(b, b)],
      [mmul(a, a), mscale(mmul(a, b), 2), mneg(mmul(b, b))],
    ];
    const whys = [
      `Hier wäre $a = ${mTex(a)}$ und $b = ${p}$. Das Mittelglied müsste dann $2ab = ${mTex(mscale(mmul(a, b), 2))}$ sein, hier steht aber nur $${mTex(mmul(a, b))}$.`,
      `Das ist eine Summe von zwei Quadraten. Die 3. Formel hat zwischen den Quadraten ein Minus, die 1. und 2. Formel haben ein Mittelglied. Es passt also keine Formel.`,
      `Das letzte Glied hat ein Minus. Bei der 1. und 2. Formel ist das letzte Glied $b^2$ immer positiv. Es passt also keine Formel.`,
    ];
    if (product) {
      const q = p === 9 ? 8 : p + randInt(rng, 1, 9 - p);
      return { tex: `(${mTex(a)} + ${p})(${mTex(a)} + ${q})`, kind: 0, product, why: `Beide Klammern haben ein Plus, aber das zweite Glied ist verschieden (${p} und ${q}). Bei der 1. Formel wäre es zweimal dieselbe Klammer, bei der 3. Formel hätte eine Klammer ein Minus. Es passt also keine Formel.` };
    }
    const oi = pick(rng, [0, 1, 2]);
    return { tex: pTex(opts[oi]), kind: 0, product, why: whys[oi] };
  }
  const e = binomExpand(kind, a, b);
  const whyProduct = kind === 1 ? "Das ist das Quadrat einer Summe: In der Klammer steht ein Plus, und die ganze Klammer ist hoch 2. Das passt zur 1. Formel." : kind === 2 ? "Das ist das Quadrat einer Differenz: In der Klammer steht ein Minus, und die ganze Klammer ist hoch 2. Das passt zur 2. Formel." : "Hier stehen zwei Klammern mit denselben Gliedern, eine mit Plus und eine mit Minus. Das passt zur 3. Formel.";
  const mid = mTex(mscale(mmul(a, b), 2));
  const whySum = kind === 1 ? `Das erste Glied ist $a^2$ mit $a = ${mTex(a)}$, das letzte $b^2$ mit $b = ${bn}$. Das Mittelglied müsste $2ab = ${mid}$ sein, und das stimmt – mit Plus. Das passt zur 1. Formel.` : kind === 2 ? `Das erste Glied ist $a^2$ mit $a = ${mTex(a)}$, das letzte $b^2$ mit $b = ${bn}$. Es ist $2ab = ${mid}$, und das Mittelglied hat ein Minus. Das passt zur 2. Formel.` : `Es gibt nur zwei Glieder, $a^2 = ${mTex(e[0])}$ und $b^2 = ${mTex(mneg(e[1]))}$, mit einem Minus dazwischen und ohne Mittelglied. Das passt zur 3. Formel.`;
  if (product) return { tex: binomTex(kind, a, b), kind, product, a, b, answer: tgap(pTip(res(e)), keys, { form: "combined", mistakes: binomMistakes(kind, a, b) }), why: whyProduct };
  return { tex: pTex(e), kind, product, a, b, answer: tgap(binomTip(kind, a, b), keys, { form: "binomial", mistakes: factorMistakes(kind, a, b) }), why: whySum };
}

const FORM_OPTS = ["1. Formel", "2. Formel", "3. Formel", "keine"];

function formSelect(kind: BinomType | 0, withNone: boolean, product: boolean): SelectGap {
  const options = withNone ? FORM_OPTS : FORM_OPTS.slice(0, 3);
  const answer = kind === 0 ? 3 : kind - 1;
  return { gap: "select", options, answer, mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({
    option: i,
    message: kind === 0 ? "Prüfe genau: Ist das Mittelglied wirklich 2ab, ist das letzte Glied ein Quadrat mit dem richtigen Vorzeichen?"
      : i === 3 ? "Hier passt eine Formel – vergleiche mit a² + 2ab + b², a² − 2ab + b² und a² − b²."
        : product ? "Schau auf die Klammern: (a + b)² → 1., (a − b)² → 2., eine Plus- und eine Minusklammer → 3."
          : "Zähle die Glieder und schau auf die Vorzeichen: mit +2ab → 1., mit −2ab → 2., nur a² − b² → 3.",
  })) };
}

const welcheLine = (t: WTerm, title: string): WorkedLine => wl(title, `$${t.tex}$: ${t.why}`, `${t.tex} \\quad\\to\\quad \\text{${t.kind ? `${ORD[t.kind]} Formel` : "keine Formel"}}`);
const welcheNext = (t: WTerm): WorkedLine[] => (t.product ? binomLines(t.kind as BinomType, t.a!, t.b!) : factorLines(t.kind as BinomType, t.a!, t.b!));

function binomWelcheFormel(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const kind = pick(rng, [1, 2, 3] as BinomType[]);
    const t = welcheTerm(rng, kind, coin(rng));
    return {
      steps: [
        withW(step("Welche binomische Formel passt?", [text(`$${t.tex}$: `, formSelect(kind, false, t.product))],
          `Nimm $${t.tex}$: Wie viele Glieder hat der Term, und welche Vorzeichen stehen darin?`,
          `$${t.tex}$ passt zur ${ORD[kind]} binomischen Formel: $${FORMULA[kind]}$`), [welcheLine(t, "Term untersuchen")]),
        withW(retry(step(t.product ? "Multipliziere mit dieser Formel aus." : "Schreibe mit dieser Formel als Produkt.", [text(`$${t.tex} = $`, t.answer!)],
          `Nimm $${t.tex}$: Welches Glied ist $a$, welches $b$?`,
          t.product ? `$${binomWork(kind, t.a!, t.b!)}$` : `$${t.tex} = ${binomTex(kind, t.a!, t.b!)}$`), `${firstSquare(t.a!)} Bestimme dann das zweite Quadrat.`), welcheNext(t)),
      ],
    };
  }
  const kinds: (BinomType | 0)[] = level === 1 ? shuffle(rng, [1, 2, 3, pick(rng, [1, 2, 3])] as BinomType[]) : shuffle(rng, [1, 2, 3, 0, pick(rng, [0, 1, 2, 3]) as BinomType | 0].slice(0, 4) as (BinomType | 0)[]);
  const terms: WTerm[] = [];
  for (const k of kinds) {
    for (;;) {
      const t = welcheTerm(rng, k, coin(rng));
      if (!terms.some((o) => o.tex === t.tex)) { terms.push(t); break; }
    }
  }
  const table: Content = { t: "table", head: [["Term"], ["passt zur"]], rows: terms.map((t) => [[$(t.tex)], [formSelect(t.kind, level === 3, t.product)]]) };
  const expl = terms.map((t) => `$${t.tex}$: ${t.kind ? `${ORD[t.kind]} Formel` : "keine"}`).join("; ");
  const probe = terms.find((t) => !t.product && (t.kind === 1 || t.kind === 2) && t.a && t.b)
    ?? terms.find((t) => !t.product && t.a && t.b)
    ?? terms.find((t) => t.a && t.b);
  const s1Hint = probe
    ? probe.product
      ? `Nimm $${probe.tex}$: Welche Vorzeichen stehen in den Klammern?`
      : `Nimm $${probe.tex}$: Welche Zahl ergibt quadriert $${mTex(mmul(probe.b!, probe.b!))}$, und passt sie zum Mittelglied?`
    : `Nimm $${terms[0].tex}$: Welches Mittelglied müsste zu den beiden Quadraten passen?`;
  const s1 = withW(step("Welche binomische Formel passt zu welchem Term?", [table],
    s1Hint, expl), terms.map((t, i) => welcheLine(t, `Term ${i + 1}`)));
  if (level === 1) return { steps: [s1] };
  const target = pick(rng, terms.filter((t) => t.kind !== 0));
  const k = target.kind as BinomType;
  return {
    steps: [s1, withW(retry(step(`Forme $${target.tex}$ mit der passenden Formel um.`, [text(`$${target.tex} = $`, target.answer!)],
      `Nimm $${target.tex}$: Welches Glied ist $a$, welches $b$?`,
      target.product ? `$${binomWork(k, target.a!, target.b!)}$` : `$${target.tex} = ${binomTex(k, target.a!, target.b!)}$`), `${firstSquare(target.a!)} Bestimme dann das zweite Quadrat.`), welcheNext(target))],
  };
}

// binom-vereinfachen -------------------------------------------------------------------

interface Part { s: 1 | -1; type: BinomType | 0; a: Mn; b: Mn }
const partTex = (p: Part, first: boolean) => {
  const body = p.type === 0 ? mTex(p.a) : binomTex(p.type, p.a, p.b);
  if (first) return (p.s < 0 ? "-" : "") + body;
  return (p.s < 0 ? " - " : " + ") + body;
};
const partVal = (p: Part): P => (p.type === 0 ? [p.a] : binomExpand(p.type, p.a, p.b)).map((t) => mscale(t, p.s));

function binomVereinfachen(level: Level, rng: Rng): Draft {
  const v = pick(rng, V1);
  const X = mn(1, v);
  const n = () => mn(randInt(rng, 1, 9));
  let parts: Part[];
  for (;;) {
    if (level === 1) {
      const b = n();
      parts = pick(rng, [
        [{ s: 1, type: 1, a: X, b }, { s: -1, type: 0, a: mn(1, `${v}2`), b }],
        [{ s: 1, type: 2, a: X, b }, { s: -1, type: 0, a: mn(1, `${v}2`), b }],
        [{ s: 1, type: 3, a: X, b }, { s: 1, type: 0, a: mmul(b, b), b }],
        [{ s: 1, type: 1, a: X, b }, { s: -1, type: 0, a: mmul(b, b), b }],
        [{ s: 1, type: 0, a: mn(1, `${v}2`), b }, { s: -1, type: 2, a: X, b }],
      ] as Part[][]);
    } else if (level === 2) {
      const b = n(), c = n();
      parts = pick(rng, [
        [{ s: 1, type: 1, a: X, b }, { s: -1, type: 2, a: X, b: c }],
        [{ s: 1, type: 1, a: X, b }, { s: 1, type: 2, a: X, b }],
        [{ s: 1, type: 3, a: X, b }, { s: -1, type: 2, a: X, b }],
        [{ s: 1, type: 2, a: X, b }, { s: -1, type: 3, a: X, b: c }],
      ] as Part[][]);
    } else {
      const b = n(), c = n(), d = n();
      const A = coin(rng) ? X : mn(randInt(rng, 2, 3), v);
      const t1 = pick(rng, [1, 2] as BinomType[]);
      parts = [{ s: 1, type: t1, a: A, b }, ...shuffle(rng, [
        { s: -1, type: t1 === 1 ? 2 : 1, a: A, b: c },
        { s: -1, type: 3, a: A, b: d },
      ] as Part[])];
    }
    if (parts[0].s > 0 || parts[0].type === 0) break;
  }
  const result = res(padd(...parts.map(partVal)));
  if (!result.length) return binomVereinfachen(level, rng);
  const tex = parts.map((p, i) => partTex(p, i === 0)).join("");
  // Fehler: Minusklammer nur auf das erste Glied angewendet; Mittelglied vergessen
  const mistakes: { term: string; message: string; code: string; tag: string }[] = [];
  parts.forEach((p, i) => {
    if (p.type === 0) return;
    const e = binomExpand(p.type, p.a, p.b);
    if (p.s < 0) {
      const wrong = [mneg(e[0]), ...e.slice(1)];
      mistakes.push({ term: pTip(res(padd(...parts.map((q, k) => (k === i ? wrong : partVal(q)))))), message: "Vor der Klammer steht ein Minus: Setze das Ergebnis der Formel in Klammern und ändere alle Vorzeichen.", code: "binom.minusklammer", tag: "Minusklammer" });
      if (e.length === 3) {
        // häufigster Fall: das letzte Glied behält sein Vorzeichen
        const lastKept = [mneg(e[0]), mneg(e[1]), e[2]];
        mistakes.push({ term: pTip(res(padd(...parts.map((q, k) => (k === i ? lastKept : partVal(q)))))), message: "Das Minus vor der Klammer ändert das Vorzeichen jedes Glieds – auch das des letzten.", code: "binom.minusklammer", tag: "Minusklammer" });
      }
    }
    if (p.type !== 3) {
      const noMid = [e[0], e[2]].map((t) => mscale(t, p.s));
      mistakes.push({ term: pTip(res(padd(...parts.map((q, k) => (k === i ? noMid : partVal(q)))))), message: "Zum Quadrat einer Summe oder Differenz gehört das Mittelglied 2ab – es fehlt.", code: "binom.mittelglied-fehlt", tag: "Mittelglied fehlt" });
    }
  });
  const keys = [v];
  const lines = parts.map((p, i) => {
    const e = partVal({ ...p, s: 1 });
    const body = pTex(e);
    const wrap = e.length > 1 ? `(${body})` : body;
    return i === 0 ? (p.s < 0 ? `-${wrap}` : body) : p.s < 0 ? ` - ${wrap}` : ` + ${wrap}`;
  }).join("");
  const binomParts = parts.filter((p) => p.type !== 0);
  const hasMinusBracket = parts.some((p) => p.s < 0 && p.type !== 0);
  const firstBinom = binomParts[0];
  const minusNote = firstBinom.s < 0 ? " Davor steht ein Minus, also drehen sich beim Auflösen alle Vorzeichen des Ergebnisses um." : "";
  const steps = [withW(retry(step("Vereinfache so weit wie möglich.",
    [text(`$${tex} = $`, tgap(pTip(result), keys, { form: "combined", mistakes }))],
    `Nimm $${tex}$: Welche Binome stecken darin, und welches Vorzeichen steht davor?`,
    `$${tex} = ${lines} = ${pTex(result)}$`), `Beginne mit $${binomTex(firstBinom.type as BinomType, firstBinom.a, firstBinom.b)}$: $a = ${mTex(firstBinom.a)}$, $b = ${mTex(firstBinom.b)}$.${minusNote}`), [
    ...binomParts.map((p, k) => wl(`Binom ${k + 1} ausrechnen`, `Ich rechne $${binomTex(p.type as BinomType, p.a, p.b)}$ mit der ${ORD[p.type as BinomType]} binomischen Formel aus: $a = ${mTex(p.a)}$, $b = ${mTex(p.b)}$.`, binomWork(p.type as BinomType, p.a, p.b))),
    wl("Ergebnisse einsetzen", `Ich setze die ausgerechneten Binome in Klammern in den Term ein.${hasMinusBracket ? " Steht vor einer Klammer ein Minus, ändert sich beim Auflösen das Vorzeichen jedes Glieds in der Klammer – auch das des letzten." : ""}`, `${tex} = ${lines}`),
    wl("Zusammenfassen", "Ich löse die Klammern auf und fasse gleichartige Glieder zusammen.", `= ${pTex(result)}`),
  ])];
  if (level === 2) {
    steps.push(whyStep(rng, "Warum ist $(a + b)^2 - (a - b)^2 = 4ab$?", "Ausmultipliziert: $(a^2 + 2ab + b^2) - (a^2 - 2ab + b^2) = 4ab$.", [
      { text: "Weil sich alle Glieder außer $4ab$ aufheben.", message: "Genau – nach dem Auflösen der Minusklammer bleibt $2ab + 2ab = 4ab$." },
      { text: "Weil $(a + b)^2 = a^2 + b^2$ und $(a - b)^2 = a^2 - b^2$ ist.", message: "Beide Formeln haben ein Mittelglied: $a^2 \\pm 2ab + b^2$." },
    ], "Setze $a = 2$ und $b = 1$ ein: Was ergibt jede Seite?", "$(a + b)^2 - (a - b)^2 = a^2 + 2ab + b^2 - a^2 + 2ab - b^2 = 4ab$.", [
      wl("Beide Binome ausrechnen", "Ich rechne beide Quadrate mit den binomischen Formeln aus.", `(a + b)^2 = a^2 + 2ab + b^2 \\qquad (a - b)^2 = a^2 - 2ab + b^2`),
      wl("Minusklammer auflösen", "Das zweite Binom steht hinter einem Minus. Beim Auflösen der Klammer ändert sich jedes Vorzeichen.", "(a^2 + 2ab + b^2) - (a^2 - 2ab + b^2) = a^2 + 2ab + b^2 - a^2 + 2ab - b^2"),
      wl("Zusammenfassen", "$a^2$ und $b^2$ heben sich auf. Die beiden Mittelglieder $2ab$ und $+2ab$ bleiben und ergeben zusammen $4ab$.", "= 4ab"),
    ]));
  }
  return { steps };
}

// binom-gleichungen --------------------------------------------------------------------

/** Probe zu einer gelösten Gleichung: beide Seiten an der Lösung auswerten und vergleichen */
function glProbe(lhs: P, rhs: P, sol: number): Step {
  const lv = evalAt(lhs, "x", sol), rv = evalAt(rhs, "x", sol);
  const vals = (p: P) => res(p).map((t, i) => { const tv = r4(evalAt([t], "x", sol)); return i === 0 ? numT(tv) : tv < 0 ? ` - ${numT(-tv)}` : ` + ${numT(tv)}`; }).join("");
  return withW(step(`Mach die Probe: Setze $x = ${sol}$ in die Ausgangsgleichung ein.`, [
    { t: "math", tex: `${pTex(lhs)} = \\slot{0} \\qquad ${pTex(rhs)} = \\slot{1}`, slots: [nn(lv, { signed: true }), nn(rv, { signed: true })] },
  ], `Setze $x = ${sol}$ links und rechts ein: Ergibt sich derselbe Wert?`, `$x = ${sol}$: $${pTex(lhs)} = ${lv}$ und $${pTex(rhs)} = ${rv}$ – beide Seiten ergeben denselben Wert.`), [
    wl("Linke Seite", `Ich setze $x = ${sol}$ in jedes Glied der linken Seite ein und rechne aus.`, alignedTex([`${pTex(lhs)} &= ${vals(lhs)}`, `&= ${numT(lv)}`])),
    wl("Rechte Seite", `Ich setze $x = ${sol}$ in jedes Glied der rechten Seite ein und rechne aus.`, alignedTex([`${pTex(rhs)} &= ${vals(rhs)}`, `&= ${numT(rv)}`])),
    wl("Vergleichen", lv === rv ? `Beide Seiten ergeben ${String(lv).replace(".", ",")}. Die Lösung $x = ${sol}$ stimmt.` : "Die Seiten sind verschieden – die Lösung stimmt nicht."),
  ]);
}

const GL_CTX = [
  { ctx: "beet", what: "Ein quadratisches Beet", unit: "m", min: 2, max: 15 },
  { ctx: "terrasse", what: "Eine quadratische Terrasse", unit: "m", min: 3, max: 8 },
  { ctx: "zimmer", what: "Ein quadratisches Zimmer", unit: "m", min: 3, max: 8 },
  { ctx: "plakat", what: "Ein quadratisches Plakat", unit: "dm", min: 3, max: 15 },
  { ctx: "teppich", what: "Ein quadratischer Teppich", unit: "dm", min: 10, max: 40 },
  { ctx: "garten", what: "Ein quadratischer Garten", unit: "m", min: 5, max: 40 },
  { ctx: "fliese", what: "Eine quadratische Fliese", unit: "cm", min: 10, max: 40 },
  { ctx: "spielfeld", what: "Ein quadratisches Spielfeld", unit: "m", min: 10, max: 40 },
];

function binomGleichungen(level: Level, rng: Rng): Draft {
  const v = "x";
  const X = mn(1, v);
  if (level === 3) {
    let c = pick(rng, GL_CTX);
    if (coin(rng)) {
      // (x + p)(x − q) = x²; Kontext passend zur Lösung x (keine 2-m-Zimmer, keine 3-cm-Fliesen)
      let pairs: [number, number, number][] = [];
      for (let tries = 0; tries < 50 && !pairs.length; tries++) {
        if (tries) c = pick(rng, GL_CTX);
        for (let p = 2; p <= 12; p++) for (let q = 1; q < p; q++) { const x = (p * q) / (p - q); if (Number.isInteger(x) && x > q && x >= c.min && x <= c.max) pairs.push([p, q, x]); }
      }
      const [p, q, x] = pick(rng, pairs);
      const u = c.unit;
      return {
        context: c.ctx,
        intro: [text(`${c.what} hat die Seitenlänge $x$ ${u}. Ein Rechteck, das ${p} ${u} länger und ${q} ${u} schmaler ist, hat denselben Flächeninhalt.`), sideSketch("x", "x", p, -q, u)],
        steps: [
          withW(step("Stelle eine Gleichung für $x$ auf.", [text({ gap: "equation", answer: `(x+${p})(x-${q})=x^2`, vars: ["x"], form: "model", width: 14 })],
            `Das Quadrat hat die Seite $x$ ${u}. Wie lang und wie breit ist das Rechteck (${p} ${u} länger, ${q} ${u} schmaler)?`, `$(x + ${p})(x - ${q}) = x^2$`), [
            wl("Quadrat", `Das Quadrat hat die Seitenlänge $x$ ${u}. Sein Flächeninhalt ist Seite mal Seite.`, `A_{\\text{Quadrat}} = x \\cdot x = x^2`),
            wl("Rechteck", `Das Rechteck ist ${p} ${u} länger: $x + ${p}$. Es ist ${q} ${u} schmaler: $x - ${q}$. Sein Flächeninhalt ist Länge mal Breite.`, `A_{\\text{Rechteck}} = (x + ${p})(x - ${q})`),
            wl("Gleichsetzen", "Beide Flächen sind gleich groß. Daraus entsteht die Gleichung.", `(x + ${p})(x - ${q}) = x^2`),
          ]),
          withW(step("Löse die Gleichung.", [m`x = ${nn(x, { unit: u })}`],
            `Multipliziere $(x + ${p})(x - ${q})$ aus: Welches Glied hat $x^2$?`,
            `$x^2 + ${p - q}x - ${p * q} = x^2 \\Rightarrow ${p - q}x = ${p * q} \\Rightarrow x = ${x}\\,\\text{${u}}$`), [
            wl("Links ausmultiplizieren", "Ich multipliziere die Klammern aus und fasse zusammen.", alignedTex([`(x + ${p})(x - ${q}) &= x \\cdot x + x \\cdot (-${q}) + ${p} \\cdot x + ${p} \\cdot (-${q})`, `&= x^2 - ${q}x + ${p}x - ${p * q}`, `&= x^2 + ${p - q}x - ${p * q}`])),
            wl("x² abziehen", "Auf beiden Seiten steht $x^2$. Ich ziehe $x^2$ von beiden Seiten ab. Es bleibt eine Gleichung ohne $x^2$.", alignedTex([`x^2 + ${p - q}x - ${p * q} &= x^2 \\quad | - x^2`, `${p - q}x - ${p * q} &= 0`])),
            wl("Zahl nach rechts", `Ich addiere ${p * q} auf beiden Seiten.`, alignedTex([`${p - q}x - ${p * q} &= 0 \\quad | + ${p * q}`, `${p - q}x &= ${p * q}`])),
            wl(`Durch ${p - q} teilen`, `Ich teile beide Seiten durch ${p - q}.`, alignedTex([`x &= ${p * q} \\mathbin{:} ${p - q}`, `&= ${x}`])),
          ]),
          withW(step(`Mach die Probe: Setze $x = ${x}\\,\\text{${u}}$ in die Ausgangsgleichung ein.`, [
            { t: "math", tex: `(x + ${p})(x - ${q}) = \\slot{0} \\qquad x^2 = \\slot{1}`, slots: [nn(x * x, { unit: `${u}²` }), nn(x * x, { unit: `${u}²` })] },
          ], `Setze $x = ${x}$ links ein: Was ergibt $(x + ${p})(x - ${q})$?`, `Beide Seiten ergeben $${x * x}\\,\\text{${u}}^2$ – die Lösung $x = ${x}\\,\\text{${u}}$ stimmt.`), [
            wl("Linke Seite", `Ich setze $x = ${x}$ in beide Klammern ein und multipliziere.`, alignedTex([`(x + ${p})(x - ${q}) &= (${x} + ${p})(${x} - ${q})`, `&= ${x + p} \\cdot ${x - q}`, `&= ${(x + p) * (x - q)}`])),
            wl("Rechte Seite", `Ich setze $x = ${x}$ in $x^2$ ein.`, alignedTex([`x^2 &= ${x}^2`, `&= ${x * x}`])),
            wl("Vergleichen", `Beide Seiten ergeben ${x * x} ${u}². Die Lösung $x = ${x}$ ${u} stimmt.`),
          ]),
        ],
      };
    }
    const p = randInt(rng, 1, 5), x = randInt(rng, Math.max(3, c.min), Math.min(20, c.max));
    const A = 2 * p * x + p * p;
    const u = c.unit;
    return {
      context: c.ctx,
      intro: [text(`${c.what} hat die Seitenlänge $x$ ${u}. Wird jede Seite um ${p} ${u} verlängert, wächst der Flächeninhalt um ${A} ${u}².`), sideSketch("x", "x", p, p, u, { area: `Zuwachs: ${A} ${u}²` })],
      steps: [
        withW(step("Stelle eine Gleichung für $x$ auf.", [text({ gap: "equation", answer: `(x+${p})^2=x^2+${A}`, vars: ["x"], form: "model", width: 14 })],
          `Die neue Seite ist $x + ${p}$ ${u} lang. Wie groß ist ihr Flächeninhalt als Produkt?`, `$(x + ${p})^2 = x^2 + ${A}$`), [
          wl("Neuer Flächeninhalt", `Jede Seite wird um ${p} ${u} länger: Die neue Seite ist $x + ${p}$. Der neue Flächeninhalt ist Seite mal Seite.`, `A_{\\text{neu}} = (x + ${p})^2`),
          wl("Alter Flächeninhalt plus Zuwachs", `Der alte Flächeninhalt ist $x^2$. Er wächst um ${A} ${u}², also ist der neue Flächeninhalt $x^2 + ${A}$.`, `A_{\\text{neu}} = x^2 + ${A}`),
          wl("Gleichsetzen", "Beide Ausdrücke beschreiben denselben neuen Flächeninhalt.", `(x + ${p})^2 = x^2 + ${A}`),
        ]),
        withW(step("Löse die Gleichung.", [m`x = ${nn(x, { unit: u })}`],
          `Multipliziere $(x + ${p})^2$ aus: Was ergibt $2 \\cdot x \\cdot ${p}$?`,
          `$x^2 + ${2 * p}x + ${p * p} = x^2 + ${A} \\Rightarrow ${2 * p}x = ${A - p * p} \\Rightarrow x = ${x}\\,\\text{${u}}$`), [
          wl("Links mit der 1. Formel ausmultiplizieren", `Mit $(a + b)^2 = a^2 + 2ab + b^2$ und $a = x$, $b = ${p}$ wird aus der linken Seite eine Summe.`, `(x + ${p})^2 = x^2 + 2 \\cdot x \\cdot ${p} + ${p}^2 = x^2 + ${2 * p}x + ${p * p}`),
          wl("x² abziehen", "Auf beiden Seiten steht $x^2$. Ich ziehe es ab.", alignedTex([`x^2 + ${2 * p}x + ${p * p} &= x^2 + ${A} \\quad | - x^2`, `${2 * p}x + ${p * p} &= ${A}`])),
          wl(`${p * p} abziehen`, `Ich ziehe ${p * p} von beiden Seiten ab.`, alignedTex([`${2 * p}x + ${p * p} &= ${A} \\quad | - ${p * p}`, `${2 * p}x &= ${A - p * p}`])),
          wl(`Durch ${2 * p} teilen`, `Ich teile beide Seiten durch ${2 * p}.`, alignedTex([`x &= ${A - p * p} \\mathbin{:} ${2 * p}`, `&= ${x}`])),
        ]),
        withW(step(`Mach die Probe: Setze $x = ${x}\\,\\text{${u}}$ in die Ausgangsgleichung ein.`, [
          { t: "math", tex: `(x + ${p})^2 = \\slot{0} \\qquad x^2 + ${A} = \\slot{1}`, slots: [nn(x * x + A, { unit: `${u}²` }), nn(x * x + A, { unit: `${u}²` })] },
        ], `Setze $x = ${x}$ links ein: Was ergibt $(x + ${p})^2$?`, `Beide Seiten ergeben $${x * x + A}\\,\\text{${u}}^2$ – die Lösung $x = ${x}\\,\\text{${u}}$ stimmt.`), [
          wl("Linke Seite", `Ich setze $x = ${x}$ ein, rechne die Klammer aus und quadriere.`, alignedTex([`(x + ${p})^2 &= (${x} + ${p})^2`, `&= ${x + p}^2`, `&= ${(x + p) ** 2}`])),
          wl("Rechte Seite", `Ich setze $x = ${x}$ in $x^2 + ${A}$ ein.`, alignedTex([`x^2 + ${A} &= ${x}^2 + ${A}`, `&= ${x * x} + ${A}`, `&= ${x * x + A}`])),
          wl("Vergleichen", `Beide Seiten ergeben ${x * x + A} ${u}². Die Lösung $x = ${x}$ ${u} stimmt.`),
        ]),
      ],
    };
  }
  for (;;) {
    let L: Part, R: P, rTex: string;
    const x0 = nz(rng, -9, 9);
    if (level === 1) {
      const t = pick(rng, [1, 2] as BinomType[]);
      const b = mn(randInt(rng, 1, 6));
      L = { s: 1, type: t, a: X, b };
      const lin = res(binomExpand(t, X, b));
      const cc = (t === 1 ? 2 : -2) * b.c.n * x0 + b.c.n * b.c.n;
      R = [mn(1, "x2"), mn(cc)];
      void lin;
      rTex = pTex(R);
    } else {
      const t1 = pick(rng, [1, 2, 3] as BinomType[]), t2 = pick(rng, [1, 2, 3] as BinomType[]);
      const b1 = mn(randInt(rng, 1, 7)), b2 = mn(randInt(rng, 1, 7));
      L = { s: 1, type: t1, a: X, b: b1 };
      R = binomExpand(t2, X, b2);
      const diff = res(psub(binomExpand(t1, X, b1), R));
      const k = diff.find((t) => t.e.x === 1)?.c.n ?? 0;
      const c0 = diff.find((t) => isConst(t))?.c.n ?? 0;
      if (!k || !Number.isInteger(-c0 / k) || -c0 / k === 0 || Math.abs(-c0 / k) > 12) continue;
      rTex = binomTex(t2, X, b2);
      const Lx = res(binomExpand(t1, X, b1));
      const sol = -c0 / k;
      const keys = ["x"];
      const lTex = binomTex(t1, X, b1);
      const leftMid = t1 === 1
        ? `Links ist $a = x$ und $b = ${mTex(b1)}$: Das Mittelglied wird $${mTex(mscale(mmul(X, b1), 2))}$.`
        : t1 === 2
          ? `Links ist $a = x$ und $b = ${mTex(b1)}$: Das Mittelglied wird $${mTex(mneg(mscale(mmul(X, b1), 2)))}$.`
          : `Links ist eine Differenz von Quadraten: $a = x$, $b = ${mTex(b1)}$; ein Mittelglied gibt es nicht.`;
      return {
        steps: [
          withW(retry(step("Multipliziere beide Seiten aus.",
            [join(["\\begin{aligned}", `${lTex} &= ${rTex} \\\\ `, tgap(pTip(Lx), keys, { form: "combined", mistakes: binomMistakes(t1, X, b1) }), " &= ", tgap(pTip(res(R)), keys, { form: "combined", mistakes: binomMistakes(t2, X, b2) }), "\\end{aligned}"], "")],
            `Links steht $${lTex}$, rechts $${rTex}$. Welche Formel passt zu welcher Seite?`,
            `$${pTex(Lx)} = ${pTex(res(R))}$`), `${leftMid} Rechts setzt du $b = ${mTex(b2)}$ ein.`), [...binomLines(t1, X, b1, "dec", "(links)"), ...binomLines(t2, X, b2, "dec", "(rechts)")]),
          withW(step("Löse die Gleichung.", [m`x = ${nn(sol, { signed: true })}`],
            `In $${lTex} = ${rTex}$: Welches Glied enthält auf beiden Seiten $x^2$?`,
            `$${pTex(Lx)} = ${pTex(res(R))} \\Rightarrow ${k}x = ${-c0} \\Rightarrow x = ${sol}$`), [
            wl("x² abziehen", "Auf beiden Seiten steht $x^2$. Ich ziehe es auf beiden Seiten ab, dann bleibt eine Gleichung ohne $x^2$.", alignedTex([`${pTex(Lx)} &= ${pTex(res(R))} \\quad | - x^2`, `${pTex(res(psub(Lx, [mn(1, "x2")])))} &= ${pTex(res(psub(res(R), [mn(1, "x2")])))}`])),
            (() => {
              const x2 = [mn(1, "x2")];
              const l1 = res(psub(Lx, x2)), r1 = res(psub(res(R), x2));
              const coefX = (p: P) => p.find((t) => t.e.x === 1)?.c.n ?? 0, coefC = (p: P) => p.find((t) => isConst(t))?.c.n ?? 0;
              const kR = coefX(r1), cL = coefC(l1);
              const ops = [kR !== 0 ? `${kR < 0 ? "+" : "-"} ${Math.abs(kR)}x` : "", cL !== 0 ? `${cL < 0 ? "+" : "-"} ${Math.abs(cL)}` : ""].filter(Boolean).join(",\\; ");
              return wl("x links, Zahlen rechts", `Ich bringe alle Glieder mit $x$ nach links und alle Zahlen nach rechts. Dazu rechne ich auf beiden Seiten: ${ops.replace(/,\\; /g, " und ")}. Dann steht links ${k}x und rechts ${-c0}.`, alignedTex([`${pTex(l1)} &= ${pTex(r1)} \\quad | ${ops}`, `${k}x &= ${-c0}`]));
            })(),
            wl(`Durch ${k} teilen`, `Ich teile beide Seiten durch ${k}.`, alignedTex([`x &= ${-c0} \\mathbin{:} ${k < 0 ? `(${k})` : k}`, `&= ${sol}`])),
          ]),
          glProbe(Lx, res(R), sol),
        ],
      };
    }
    // Stufe 1
    const LT = L.type as BinomType;
    const Lx = res(binomExpand(LT, X, L.b));
    const keys = ["x"];
    const lTex = binomTex(LT, X, L.b);
    const k = Lx.find((t) => t.e.x === 1)!.c.n;
    const c0 = Lx.find((t) => isConst(t))!.c.n;
    const cc = R[1].c.n;
    if ((cc - c0) / k !== x0) continue;
    return {
      steps: [
        withW(retry(step("Multipliziere die linke Seite aus.",
          [join(["\\begin{aligned}", `${lTex} &= ${rTex} \\\\ `, tgap(pTip(Lx), keys, { form: "combined", mistakes: binomMistakes(LT, X, L.b) }), ` &= ${rTex}`, "\\end{aligned}"], "")],
          `$${FORMULA[LT]}$`, `$${pTex(Lx)} = ${rTex}$`), LT === 2
            ? `Setze $a = x$ und $b = ${mTex(L.b)}$: Das erste Glied ist $x^2$, das Mittelglied wird $${mTex(mneg(mscale(mmul(X, L.b), 2)))}$.`
            : `Setze $a = x$ und $b = ${mTex(L.b)}$: Das erste Glied ist $x^2$, das Mittelglied wird $${mTex(mscale(mmul(X, L.b), 2))}$.`), binomLines(LT, X, L.b)),
        withW(step("Löse die Gleichung.", [m`x = ${nn(x0, { signed: true })}`],
          `In $${lTex} = ${rTex}$: Welches Glied enthält auf beiden Seiten $x^2$?`,
          `$${pTex(Lx)} = ${rTex} \\Rightarrow ${k}x + ${c0} = ${cc} \\Rightarrow ${k}x = ${cc - c0} \\Rightarrow x = ${x0}$`.replace(/\+ -/g, "- ")), [
          wl("x² abziehen", "Auf beiden Seiten steht $x^2$. Ich ziehe es auf beiden Seiten ab, dann bleibt eine Gleichung ohne $x^2$.", alignedTex([`${pTex(Lx)} &= ${rTex} \\quad | - x^2`, `${pTex(res(psub(Lx, [mn(1, "x2")])))} &= ${cc}`])),
          wl(`${c0 < 0 ? `${-c0} addieren` : `${c0} abziehen`}`, `Ich bringe die Zahl ${c0} auf die rechte Seite: ${c0 < 0 ? `Ich addiere ${-c0}` : `Ich ziehe ${c0} ab`}.`, alignedTex([`${pTex(res(psub(Lx, [mn(1, "x2")])))} &= ${cc} \\quad | ${c0 < 0 ? `+ ${-c0}` : `- ${c0}`}`, `${k}x &= ${cc - c0}`])),
          wl(`Durch ${k} teilen`, `Ich teile beide Seiten durch ${k}.`, alignedTex([`x &= ${cc - c0} \\mathbin{:} ${k < 0 ? `(${k})` : k}`, `&= ${x0}`])),
        ]),
        glProbe(Lx, res(R), x0),
      ],
    };
  }
}

// ===========================================================================

export const k8KlammernBlocks: BlockDef[] = texFixBlocks([
  block("ausklammern-zahl", ausklammernZahl),
  block("ausklammern-variable", ausklammernVariable),
  block("ausklammern-negativ", ausklammernNegativ),
  block("ausklammern-luecken", ausklammernLuecken),
  block("ausklammern-vollstaendig", ausklammernVollstaendig),
  block("ausklammern-fehler", ausklammernFehler),
  block("ausklammern-begruenden", ausklammernBegruenden),
  block("klammern2-flaechenmodell", klammern2Flaechenmodell),
  block("klammern2-tabelle", klammern2Tabelle),
  block("klammern2-ausmultiplizieren", klammern2Ausmult(false)),
  block("klammern2-vorzeichen", klammern2Ausmult(true)),
  block("klammern2-sachterm", klammern2Sachterm),
  block("klammern2-fehler", klammern2Fehler),
  block("binom1-schema", binomSchema(1)),
  block("binom1-ausmultiplizieren", binomAusmult(1)),
  block("binom1-faktorisieren", binomFaktor(1)),
  block("binom1-luecken", binomLuecken(1)),
  block("binom1-kopfrechnen", binomKopf(1)),
  block("binom1-fehler", binomFehler(1)),
  block("binom2-schema", binomSchema(2)),
  block("binom2-ausmultiplizieren", binomAusmult(2)),
  block("binom2-faktorisieren", binomFaktor(2)),
  block("binom2-luecken", binomLuecken(2)),
  block("binom2-kopfrechnen", binomKopf(2)),
  block("binom2-fehler", binomFehler(2)),
  block("binom3-ausmultiplizieren", binomAusmult(3)),
  block("binom3-faktorisieren", binom3Faktor),
  block("binom3-luecken", binomLuecken(3)),
  block("binom3-kopfrechnen", binom3Kopf),
  block("binom3-flaechenmodell", binom3Flaeche),
  block("binom3-fehler", binomFehler(3)),
  block("binom-welche-formel", binomWelcheFormel),
  block("binom-vereinfachen", binomVereinfachen),
  block("binom-gleichungen", binomGleichungen),
]);
