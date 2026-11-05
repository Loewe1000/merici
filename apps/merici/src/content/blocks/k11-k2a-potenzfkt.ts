// Klasse 11 · Kapitel 2 Funktionen (2.1–2.3)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP2.md.
// Werte bei Potenz- und Hyperbelfunktionen: kurze Dezimalzahlen (≤ 3 Stellen) als Zahlfeld, sonst Bruchfeld (valueInline).

import type { BlockDef, Content, Inline, IntervalGap, Level, Mistake, Rng, Step } from "../types";
import { formatInterval } from "@schule/luecken/src/content/interval";
import { multiChoice } from "./util-common";
import { evalStepFull, evalTermStep } from "./util-evalsteps";
import { add, at, degree, divideLinear, fromRoots, polyFn, polyTex, sub, trim, type Poly } from "./util-k11-poly";
import { texFixBlocks } from "./util-texfix";
import {
  $, card, choice, hTable, numberLineFigure, coin, coord, type Draft, eqTex, FN, fm, isTerm, LETTERS, mathC, mk, mks, num, pick, powGraphs, powInput, powTex, powTxt,
  powVal, r6, randInt, texNum, relSel, RELS, RELS5, retry, sample, sel, shuffle, splitGraphs, step, supN, text, tn, tp, wl, Q, val, dq, qAdd, qMul, qDiv, valueInline, valTxt, qPow,
} from "./util-k11-k2a";

/** Zahl als TeX: kurze Dezimalzahl, sonst Bruch */
const vTex = (v: number): string => { const t = tn(v); if (!t.includes("/")) return texNum(v); const [n, d] = t.replace("−", "").split("/"); return `${t.startsWith("−") ? "-" : ""}\\frac{${n}}{${d}}`; };

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
const ctx = (context: string, draft: Draft): Draft => ({ ...draft, context });

// ===========================================================================
// 2.2 Potenzfunktionen mit natürlichen Exponenten

// potfkt-erkennen ------------------------------------------------------------

interface TermItem { s: string; a: number; n: number; msg?: string; why?: string; am?: Mistake[]; nm?: Mistake[] }
const item = (tex: string, a: number, n: number, msg?: string, why?: string): TermItem => ({ s: $(tex), a, n, ...(msg ? { msg } : {}), ...(why ? { why } : {}) });
const SUMMAND = "Hier stehen zwei Glieder nebeneinander – eine Potenzfunktion a · xⁿ hat nur eins.";
const SUMMAND_WHY = "Potenzfunktionen haben die Form a · xⁿ: ein Faktor a mal x hoch n, ohne weiteres Glied.";
const EXPO = "Bei diesem Term steht x im Exponenten – das ist eine Exponentialfunktion, keine Potenzfunktion.";
const EXPO_WHY = "Bei einer Potenzfunktion steht x in der Basis und der Exponent ist eine feste Zahl.";

/** Mehrfachauswahl aus Potenzfunktionen (good) und Nicht-Potenzfunktionen (bad) mit gezielten Hinweisen */
function termChoice(rng: Rng, good: TermItem[], bad: TermItem[], count: number): { node: Extract<Content, { t: "choice" }>; good: TermItem[]; byOption: TermItem[] } {
  const node = retry(() => multiChoice(rng, good.map((g) => g.s), bad.map((b) => b.s), count));
  const all = new Map([...good, ...bad].map((i) => [i.s, i] as const));
  const byOption = node.options.map((o) => all.get(o)!);
  const mistakes = node.options.map((_, i) => (node.answer.includes(i) || !byOption[i].msg ? null : { option: i, message: byOption[i].msg!, ...(byOption[i].why ? { why: byOption[i].why } : {}), row: i, short: byOption[i].msg! })).filter((x): x is NonNullable<typeof x> => !!x);
  return { node: mistakes.length ? { ...node, mistakes } : node, good: node.answer.map((i) => byOption[i]), byOption };
}

function erkennen(level: Level, rng: Rng): Draft {
  let good: TermItem[];
  let bad: TermItem[];
  if (level === 1) {
    const ns = sample(rng, [2, 3, 4, 5, 6], 4);
    good = ns.map((n) => item(powTex(pick(rng, [1, 2, 3, 4, 5]), n), 0, n)).map((it, i) => ({ ...it, a: Number(it.s.match(/^\$(\d*)x/)?.[1] || 1), n: ns[i] }));
    bad = [
      item(`${randInt(rng, 2, 5)}x+${randInt(rng, 1, 9)}`, 0, 0, "Dieser Term ist linear und hat ein zweites Glied – a · xⁿ hat nur eins.", SUMMAND_WHY),
      item(`x^{${randInt(rng, 2, 5)}}+${randInt(rng, 2, 6)}`, 0, 0, SUMMAND, SUMMAND_WHY),
      item(`${randInt(rng, 2, 4)}x^{${randInt(rng, 2, 4)}}-${randInt(rng, 1, 5)}`, 0, 0, SUMMAND, SUMMAND_WHY),
      item(`x^{3}+${pick(rng, ["x", "2x", "4x"])}`, 0, 0, SUMMAND, SUMMAND_WHY),
    ];
  } else if (level === 2) {
    const specs: [number, number, string?][] = [[-1, 2], [0.5, 3], [3, 1, "3 \\cdot x"], [-2, 5], [0.25, 4], [1.5, 3], [-0.5, 4], [4, 1, "4 \\cdot x"], [-3, 2], [2, 6]];
    good = sample(rng, specs, 4).map(([a, n, tex]) => item(tex ?? powTex(a, n), a, n));
    bad = [
      item(`${pick(rng, [2, 3, 4, 5])}^{x}`, 0, 0, EXPO, EXPO_WHY),
      item("0{,}5^{x}", 0, 0, EXPO, EXPO_WHY),
      item(`x^{${randInt(rng, 2, 4)}}+1`, 0, 0, SUMMAND, SUMMAND_WHY),
      item(`x^{3}-${pick(rng, ["x", "2x", "3"])}`, 0, 0, SUMMAND, SUMMAND_WHY),
      item(`${randInt(rng, 2, 4)}x^{2}+${randInt(rng, 1, 5)}x`, 0, 0, SUMMAND, SUMMAND_WHY),
    ];
  } else {
    const cand: TermItem[] = [];
    for (let t = 0; t < 5; t++) {
      const { i, j, p, q } = retry(() => {
        const i = randInt(rng, 1, 3), j = randInt(rng, 1, 3), p = pick(rng, [1, 2, 3, -1, -2]), q = pick(rng, [1, 2, 3, -1]);
        return i === j && p === q ? null : { i, j, p, q };
      });
      const s = `${powTex(p, i)} \\cdot ${q < 0 ? `\\left(${powTex(q, j)}\\right)` : powTex(q, j)}`;
      cand.push({ ...item(s, p * q, i + j), am: [mk(p + q, "Faktoren werden multipliziert, nicht addiert.", "Bei (p · xⁱ) · (q · xʲ) multiplizierst du p mit q.", "potfkt.faktor-summe", { row: 0, short: "Die Faktoren p · q multiplizieren." })], nm: [mk(i * j, "Gleiche Basen multiplizieren heißt: Exponenten addieren.", "xⁱ · xʲ = x^(i+j).", "potfkt.exp-mal", { row: 0, short: "xⁱ · xʲ = x^(i+j): Exponenten addieren." })] });
    }
    for (let t = 0; t < 5; t++) {
      const kk = pick(rng, [2, 3, -1, -2, 4]), m = pick(rng, [2, 3, 4]);
      cand.push({ ...item(`\\left(${texk(kk)}x\\right)^{${m}}`, kk ** m, m), am: [mk(kk, "Auch die Zahl in der Klammer wird mit dem Exponenten potenziert.", `(kx)ᵐ = kᵐ · xᵐ: Der Faktor k wird ebenfalls mit ${m} potenziert.`, "potfkt.klammer", { row: 0, short: "(kx)ᵐ = kᵐ · xᵐ: auch k potenzieren." })] });
    }
    good = [...cand, item("x \\cdot x^{3}", 1, 4), item("x \\cdot x^{2}", 1, 3), item("-\\left(x^{2}\\right)^{2}", -1, 4), item("\\left(x^{2}\\right)^{3}", 1, 6), item("x^{2} \\cdot x^{3}", 1, 5)]
      .map((it) => (it.s === $("\\left(x^{2}\\right)^{3}") ? { ...it, nm: [mk(5, "Bei einer Potenz von einer Potenz werden die Exponenten multipliziert.", "(x^p)^q = x^(p·q).", "potfkt.pot-pot", { row: 0, short: "(x^p)^q = x^(p·q): Exponenten multiplizieren." })] } : it));
    good = [...new Map(good.map((g) => [g.s, g])).values()];
    bad = [
      item("x^{2}+x^{3}", 0, 0, "Eine Summe verschiedener Potenzen lässt sich nicht zu einem Term a · xⁿ zusammenfassen.", SUMMAND_WHY),
      item("\\left(x+1\\right)^{2}", 0, 0, "Ausmultipliziert entsteht x² + 2x + 1 – mehrere Glieder, keine Potenzfunktion.", SUMMAND_WHY),
      item(`x^{2} \\cdot ${pick(rng, [2, 3])}^{x}`, 0, 0, "Hier steckt eine Potenz mit x im Exponenten drin – das ist keine Potenzfunktion.", EXPO_WHY),
      item(`x^{3}+${randInt(rng, 1, 5)}`, 0, 0, SUMMAND, SUMMAND_WHY),
      item(`x^{2}+${pick(rng, ["2x", "3x", "x"])}`, 0, 0, SUMMAND, SUMMAND_WHY),
    ];
  }
  const { node, good: chosen } = termChoice(rng, good, bad, 4);
  const target = pick(rng, chosen);
  const { a, n } = target;
  const abRow = level === 3 ? 1 : 0;
  const aGap = num(a, { width: 3, mistakes: mks(a, [
    ...(target.am ?? []),
    mk(n, "Das ist der Exponent – a ist der Faktor vor der Potenz.", "a und n sind vertauscht: n steht hoch, a steht als Faktor vor x.", "potfkt.a-n", { row: abRow, short: "Der Faktor steht vor x, die Hochzahl am x." }),
    a === 1 ? mk(0, "Vor dem x steht unsichtbar eine 1.", "x heißt 1 · x – der Faktor a ist dann 1.", "potfkt.a-null", { row: abRow, short: "x heißt 1 · x." }) : null,
    a < 0 ? mk(-a, "Das Minus gehört zu a.", "Ein Minus vor der Potenz ist ein negativer Faktor a.", "potfkt.a-vorzeichen", { row: abRow, short: "Das Minus vor der Potenz gehört zu a." }) : null,
  ]) });
  const nGap = num(n, { width: 3, mistakes: mks(n, [
    ...(target.nm ?? []),
    mk(a, "Das ist der Faktor a – n ist die Hochzahl von x.", "a und n sind vertauscht.", "potfkt.a-n", { row: abRow, short: "Die Hochzahl steht am x, der Faktor davor." }),
    n === 1 ? mk(0, "x steht für x¹ – der Exponent ist 1.", "Ohne Hochzahl ist der Exponent 1.", "potfkt.n-eins", { row: abRow, short: "Ohne Hochzahl ist der Exponent 1." }) : null,
  ]) });
  const nice = (o: string) => o; // Optionen stehen schon als $…$
  return {
    steps: [
      step("Wähle alle Potenzfunktionen aus.", [node], level === 2 ? "Steht x in der Basis oder im Exponenten? Hat der Term nur ein Glied?" : "Hat der Term die Form a · xⁿ – ein Faktor mal x hoch n, ohne weiteres Glied?",
        node.options.map((_, i) => `Term ${i + 1}: ${node.answer.includes(i) ? "Potenzfunktion" : "keine Potenzfunktion"}`).join("; "),
        node.options.map((o, i) => wl(`Term ${i + 1}`, `${nice(o)}: ${node.answer.includes(i) ? "hat die Form a · xⁿ ✓" : "hat nicht die Form a · xⁿ ✗"}`))),
      step("Gib Faktor und Exponent an.", [text(`Für ${target.s} gilt a = `, aGap, " und n = ", nGap, ".")],
        level === 3 ? "Fasse zuerst zu einem Term a · xⁿ zusammen: Faktoren multiplizieren, Exponenten je nach Rechenart addieren oder multiplizieren." : "Welche Zahl steht vor dem x, welche hoch am x?",
        `a = ${tn(a)}, n = ${n}`, [
          ...(level === 3 ? [wl("Zusammenfassen", `${target.s} = ${$(powTex(a, n))}`)] : []),
          wl("Ablesen", `Faktor a = ${tn(a)}, Exponent n = ${n}.`),
        ]),
    ],
  };
}
const texk = (k: number) => (k === 1 ? "" : k === -1 ? "-" : String(k));


// potfkt-graph-zuordnen ------------------------------------------------------

interface GF { a: number; n: number }
const gfTxt = (g: GF) => powTxt(g.a, g.n);
/** Gestalt des Graphen in Worten */
function gestalt(g: GF): string {
  const even = g.n % 2 === 0;
  if (even) return g.a > 0 ? "beide Äste nach oben" : "beide Äste nach unten";
  return g.a > 0 ? "von links unten nach rechts oben" : "von links oben nach rechts unten";
}
/** Hinweis, wenn die Gleichung f dem Graphen von g zugeordnet wurde */
function whyDiff(f: GF, g: GF): string {
  if (f.n % 2 !== g.n % 2) return f.n % 2 === 0 ? "Bei geradem Exponenten liegen beide Äste auf derselben Seite der x-Achse." : "Bei ungeradem Exponenten liegen die Äste auf verschiedenen Seiten der x-Achse, bei geradem auf derselben.";
  if (f.a > 0 !== g.a > 0) return "Liegt der Graph oberhalb oder unterhalb der x-Achse? Das Vorzeichen von a entscheidet.";
  if (f.n !== g.n) return "Vergleiche die Steilheit: Bei größerem Exponenten ist der Graph zwischen −1 und 1 flacher und außerhalb steiler.";
  return `Vergleiche die Steilheit: Der Wert bei x = 1 ist ${tn(f.a)}.`;
}

function graphZuordnen(level: Level, rng: Rng): Draft {
  const win = { xMin: -2, xMax: 2, yMin: -4, yMax: 4 };
  let fs: GF[];
  let must: number | null = null;
  if (level === 1) {
    const e = pick(rng, [2, 4]), o = pick(rng, [3, 5]);
    fs = [{ a: 1, n: e }, { a: -1, n: e }, { a: 1, n: o }, { a: -1, n: o }];
  } else if (level === 2) {
    const odd = coin(rng);
    const n = odd ? pick(rng, [3, 5]) : pick(rng, [2, 4]);
    const n2 = odd ? (n === 3 ? 5 : 3) : (n === 2 ? 4 : 2);
    const extras: GF[] = [{ a: 0.5, n }, { a: 2, n }, { a: -1, n }, { a: -2, n }, { a: -0.5, n }];
    fs = [{ a: 1, n }, { a: 1, n: n2 }, ...sample(rng, extras, 2)];
  } else {
    const extras: GF[] = [{ a: -0.5, n: 4 }, { a: 0.5, n: 4 }, { a: -1, n: 4 }, { a: -1, n: 6 }, { a: 2, n: 4 } ];
    fs = [{ a: 1, n: 4 }, { a: 1, n: 6 }, ...sample(rng, extras, 2)];
    must = 1;
  }
  fs = shuffle(rng, fs);
  const mustIdx = must === null ? -1 : fs.findIndex((g) => g.a === 1 && g.n === 6);
  const mustIdx4 = must === null ? -1 : fs.findIndex((g) => g.a === 1 && g.n === 4);
  const leftOut = retry(() => { const k = randInt(rng, 0, 3); return k === mustIdx || k === mustIdx4 ? null : k; });
  const asked = fs.map((_, i) => i).filter((i) => i !== leftOut);
  const names = shuffle(rng, FN);
  const cardPos = shuffle(rng, [0, 1, 2, 3]); // Graph i steht auf Kärtchen cardPos[i]
  const cards: Content[] = [];
  fs.forEach((g, i) => { cards[cardPos[i]] = card(powGraphs(g.a, g.n, win), {}, win); });
  const left = asked.map((i, k) => $(eqTex(names[k], fs[i].a, fs[i].n)));
  const answer = asked.map((i) => cardPos[i]);
  const mistakes = asked.flatMap((i, li) => fs.map((g, j) => (j === i ? null : { left: li, right: cardPos[j], message: whyDiff(fs[i], g) })).filter((x): x is { left: number; right: number; message: string } => !!x));
  const steps = [step("Ordne jeder Funktionsgleichung ihren Graphen zu.", [{ t: "match", left, right: LETTERS.slice(0, 4), answer, rightCards: cards, mistakes }],
    level === 1 ? "Liegen beide Äste oben oder unten? Ist der Graph symmetrisch zur y-Achse oder zum Ursprung?" : level === 2 ? "Welchen y-Wert hat der Graph bei x = 1? Wie steil steigt er danach?" : "Wo schneiden sich die Graphen? Welcher ist zwischen −1 und 1 flacher?",
    asked.map((i, k) => `${names[k]} → ${LETTERS[cardPos[i]]}`).join(", "),
    asked.map((i, k) => wl(`${names[k]}(x) = ${gfTxt(fs[i])}`, `${gestalt(fs[i])}${Math.abs(fs[i].a) !== 1 ? `, Wert bei x = 1 ist ${tn(fs[i].a)}` : ""} → Graph ${LETTERS[cardPos[i]]}.`)))];
  if (level === 3) {
    const k6 = asked.findIndex((i) => fs[i].a === 1 && fs[i].n === 6);
    const letter = LETTERS[answer[k6]];
    steps.push(step(`Begründe: Woran erkennst du, dass Graph ${letter} zu x⁶ gehört?`, [choice(rng, "Zwischen −1 und 1 ist er flacher als der Graph von x⁴, außerhalb steiler.", [
      "Zwischen −1 und 1 ist er steiler als der Graph von x⁴, außerhalb flacher.", "Er ist punktsymmetrisch zum Ursprung, der Graph von x⁴ achsensymmetrisch.", "Er geht durch den Punkt (2 | 6), der Graph von x⁴ durch (2 | 4).",
    ], {
      "Zwischen −1 und 1 ist er steiler als der Graph von x⁴, außerhalb flacher.": "Es ist umgekehrt: Für |x| < 1 ist x⁶ kleiner als x⁴, für |x| > 1 größer.",
      "Er ist punktsymmetrisch zum Ursprung, der Graph von x⁴ achsensymmetrisch.": "Beide Exponenten sind gerade: Beide Graphen sind achsensymmetrisch zur y-Achse.",
      "Er geht durch den Punkt (2 | 6), der Graph von x⁴ durch (2 | 4).": "Bei x = 2 hat x⁶ den Wert 64 und x⁴ den Wert 16.",
    })], "Vergleiche x⁶ mit x⁴ bei x = 0,5 und bei x = 1,5.", "Für |x| < 1 ist x⁶ kleiner als x⁴ (flacher), für |x| > 1 größer (steiler).", [
      wl("Vergleich", "Bei x = 0,5: 0,5⁶ ≈ 0,016 und 0,5⁴ ≈ 0,063 – x⁶ ist kleiner."),
      wl("Außerhalb", "Bei x = 1,5: 1,5⁶ ≈ 11,4 und 1,5⁴ ≈ 5,1 – x⁶ ist größer, also steiler."),
    ]));
  }
  return { steps };
}

// potfkt-symmetrie -----------------------------------------------------------

const SYMM = ["achsensymmetrisch zur y-Achse", "punktsymmetrisch zum Ursprung", "weder noch"];
const symOf = (n: number) => (n % 2 === 0 ? 0 : 1);
/** Auswahl der Symmetrie mit gezielten Hinweisen */
function symChoice(rng: Rng, n: number, a: number): Extract<Content, { t: "choice" }> {
  const right = SYMM[symOf(n)];
  const wrong = SYMM.filter((s) => s !== right);
  const msg: Record<string, string> = {
    [SYMM[0]]: n % 2 === 0 ? "" : `Der Exponent ${tn(n)} ist ungerade: f(−x) = −f(x), der Graph ist punktsymmetrisch zum Ursprung.`,
    [SYMM[1]]: n % 2 === 1 ? "" : a < 0 ? "Das Minus steht bei a, nicht im Exponenten: (−x) hoch eine gerade Zahl ist positiv." : `Bei geradem Exponenten ist (−x)${supN(n)} = x${supN(n)}: Der Graph ist achsensymmetrisch.`,
    [SYMM[2]]: "Bei jeder Potenzfunktion a · xⁿ liegt eine der beiden Symmetrien vor – prüfe, ob n gerade oder ungerade ist.",
  };
  return choice(rng, right, wrong, Object.fromEntries(Object.entries(msg).filter(([k, v]) => v && k !== right)));
}
const symWl = (n: number, a: number) => [
  wl("Einsetzen von −x", `(−x)${supN(n)} = ${n % 2 === 0 ? "x" + supN(n) : "−x" + supN(n)}, weil der Exponent ${tn(n)} ${n % 2 === 0 ? "gerade" : "ungerade"} ist.`),
  wl("Symmetrie", n % 2 === 0 ? `f(−x) = f(x): achsensymmetrisch zur y-Achse.` : `f(−x) = −f(x)${a === 0 ? "" : ""}: punktsymmetrisch zum Ursprung.`),
];

function symmetrie(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const n = randInt(rng, 1, 9);
    const win = { xMin: -2, xMax: 2, yMin: -4, yMax: 4 };
    const content: Content[] = [mathC(eqTex(name, 1, n)), coord(win, { graphs: powGraphs(1, n, win, { label: name }) })];
    content.push(symChoice(rng, n, 1));
    return { steps: [step("Wie liegt der Graph von " + name + " zum Koordinatensystem?", content, "Was passiert mit dem Funktionswert, wenn du statt x die Zahl −x einsetzt?",
      n % 2 === 0 ? "gerader Exponent: achsensymmetrisch zur y-Achse" : "ungerader Exponent: punktsymmetrisch zum Ursprung", symWl(n, 1))] };
  }
  if (level === 2) {
    const n = randInt(rng, 2, 7);
    const a = pick(rng, [-4, -3, -2, -0.5, 0.5, 2, 3, 4]);
    const fm1 = a * (n % 2 === 0 ? 1 : -1);
    const termGap = {
      gap: "term" as const, answer: powInput(fm1, n), vars: ["x"], powers: true, width: 7,
      mistakes: [{ term: powInput(-fm1, n), message: `Setze −x für x ein: (−x)${supN(n)} ist ${n % 2 === 0 ? "positiv" : "negativ"}, weil der Exponent ${n % 2 === 0 ? "gerade" : "ungerade"} ist.`, why: "Bei geradem Exponenten fällt das Minus weg, bei ungeradem bleibt es.", row: 1, short: n % 2 === 0 ? "(−x)ⁿ = xⁿ bei geradem n." : "(−x)ⁿ = −xⁿ bei ungeradem n." }],
    };
    return { steps: [
      step(`Bestimme ${name}(−x) und vereinfache.`, [fm([`${name}(x) = ${powTex(a, n)}\\qquad ${name}(-x) = `, termGap])], "Setze −x für x ein. Ist der Exponent gerade oder ungerade?",
        `${name}(−x) = ${tn(a)} · (−x)${supN(n)} = ${powTxt(fm1, n)}`, [
          wl("Einsetzen", `${name}(−x) = ${tn(a)} · (−x)${supN(n)}`),
          wl("Vereinfachen", `(−x)${supN(n)} = ${n % 2 === 0 ? "" : "−"}x${supN(n)}, also ${name}(−x) = ${powTxt(fm1, n)}.`),
        ]),
      step("Wie liegt der Graph?", [symChoice(rng, n, a)], "Vergleiche f(−x) mit f(x) und mit −f(x).", n % 2 === 0 ? "f(−x) = f(x): achsensymmetrisch" : "f(−x) = −f(x): punktsymmetrisch", symWl(n, a)),
    ] };
  }
  // Stufe 3
  if (coin(rng)) {
    const { p, i, q, j } = retry(() => {
      const p = pick(rng, [1, 2, 3, -1, -3, 4, -2]), i = randInt(rng, 1, 3), q = pick(rng, [1, 2, -1, 3]), j = randInt(rng, 1, 3);
      return p === 1 && q === 1 && i === 1 && j === 1 ? null : { p, i, q, j };
    });
    const a = p * q, n = i + j;
    const prodTex = `${powTex(p, i)} \\cdot ${q < 0 ? `\\left(${powTex(q, j)}\\right)` : powTex(q, j)}`;
    const simp = {
      gap: "term" as const, answer: powInput(a, n), vars: ["x"], powers: true, width: 7,
      mistakes: [
        { term: powInput(p + q, n), message: "Die Faktoren vor den x werden multipliziert, nicht addiert.", why: "Bei (p · xⁱ) · (q · xʲ) rechnest du p · q.", row: 0, short: "Die Faktoren p · q multiplizieren." },
        ...(i * j !== n ? [{ term: powInput(a, i * j), message: "Gleiche Basen multiplizieren: Die Exponenten werden addiert, nicht multipliziert.", why: "xⁱ · xʲ = x^(i+j).", row: 1, short: "Die Exponenten addieren: i + j." }] : []),
      ].filter((m) => { const t = m.term; return t !== powInput(a, n); }),
    };
    return { steps: [
      step("Vereinfache zu a · xⁿ.", [fm([`${name}(x) = ${prodTex} = `, simp])], "Multipliziere die Zahlen vor den x und addiere die Exponenten.", `${name}(x) = ${powTxt(a, n)}`, [
        wl("Faktoren", `${tn(p)} · ${tp(q)} = ${tn(a)}`),
        wl("Exponenten", `x${supN(i)} · x${supN(j)} = x${supN(n)}`),
      ]),
      step("Wie liegt der Graph?", [symChoice(rng, n, a)], "Ist der Exponent der vereinfachten Potenz gerade oder ungerade?", n % 2 === 0 ? "gerade: achsensymmetrisch" : "ungerade: punktsymmetrisch", symWl(n, a)),
    ] };
  }
  const specs: GF[] = [];
  for (let t = 0; t < 14; t++) specs.push({ a: pick(rng, [1, 2, -1, -2, 3, -3, 0.5, -0.5]), n: randInt(rng, 1, 8) });
  const good = [...new Set(specs.filter((g) => g.n % 2 === 1).map((g) => $(powTex(g.a, g.n))))];
  const bad = [...new Set(specs.filter((g) => g.n % 2 === 0).map((g) => $(powTex(g.a, g.n))))];
  const node = retry(() => multiChoice(rng, good, bad, 5));
  const info = new Map(specs.map((g) => [$(powTex(g.a, g.n)), g] as const));
  const mistakes = node.options.map((o, i) => {
    const g = info.get(o)!;
    if (node.answer.includes(i)) return null;
    return { option: i, message: g.a < 0 ? "Das Minus steht bei a, nicht im Exponenten: Es kommt auf den Exponenten an." : `Der Exponent ${g.n} ist gerade – der Graph ist achsensymmetrisch zur y-Achse.`, why: "Punktsymmetrie zum Ursprung gilt genau bei ungeradem Exponenten.", row: i, short: "Es kommt nur auf den Exponenten an." };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  return { steps: [
    step("Wähle alle Terme, deren Graph punktsymmetrisch zum Ursprung ist.", [{ ...node, mistakes }], "Ist der Exponent gerade oder ungerade? Das Vorzeichen von a ändert an der Symmetrie nichts.",
      node.options.filter((_, i) => node.answer.includes(i)).join(", "),
      node.options.map((o, i) => wl(`Term ${i + 1}`, `${o}: Exponent ${info.get(o)!.n} ist ${info.get(o)!.n % 2 === 1 ? "ungerade → punktsymmetrisch ✓" : "gerade → achsensymmetrisch ✗"}`))),
    (() => {
      const odd = coin(rng);
      const want = odd ? "punktsymmetrisch zum Ursprung" : "achsensymmetrisch zur y-Achse";
      const right = odd ? "wenn der Exponent n ungerade ist" : "wenn der Exponent n gerade ist";
      const wrong = odd ? ["wenn der Faktor a negativ ist", "wenn der Exponent n gerade ist", "wenn der Faktor a größer als 1 ist"] : ["wenn der Faktor a positiv ist", "wenn der Exponent n ungerade ist", "wenn der Faktor a kleiner als 1 ist"];
      return step(`Begründe: Wann ist der Graph von a · xⁿ ${want}?`, [choice(rng, right, wrong, {
        [wrong[0]]: "Das Vorzeichen bzw. der Betrag von a ändert die Symmetrie nicht – sie spiegelt oder streckt nur.",
        [wrong[1]]: odd ? "Bei geradem n gilt (−x)ⁿ = xⁿ: achsensymmetrisch zur y-Achse." : "Bei ungeradem n gilt (−x)ⁿ = −xⁿ: punktsymmetrisch zum Ursprung.",
        [wrong[2]]: "Das Vorzeichen bzw. der Betrag von a ändert die Symmetrie nicht.",
      })], "Was passiert mit (−x)ⁿ, wenn n gerade bzw. ungerade ist?", odd ? "Bei ungeradem n gilt f(−x) = −f(x)." : "Bei geradem n gilt f(−x) = f(x).", [
        wl("Bedingung", odd ? "Punktsymmetrie zum Ursprung heißt f(−x) = −f(x)." : "Achsensymmetrie zur y-Achse heißt f(−x) = f(x)."),
        wl("Exponent", odd ? "(−x)ⁿ = −xⁿ gilt genau für ungerade n." : "(−x)ⁿ = xⁿ gilt genau für gerade n."),
      ]);
    })(),
  ] };
}

// potfkt-globalverhalten -----------------------------------------------------

const INF = ["−∞", "+∞"];
function infSel(answer: number, wrongMsg: Record<number, string>, flip = false) {
  const opts = flip ? [...INF].reverse() : INF;
  const at = (i: number) => (flip ? 1 - i : i);
  return sel(opts, at(answer), Object.entries(wrongMsg).filter(([o]) => Number(o) !== answer).map(([o, message]) => ({ option: at(Number(o)), message })));
}
/** Verhalten (links, rechts) von a·xⁿ: 1 = +∞, 0 = −∞ */
function verhalten(a: number, n: number): [number, number] {
  const right = a > 0 ? 1 : 0;
  const left = n % 2 === 0 ? right : 1 - right;
  return [left, right];
}
function globalWrongMsgs(a: number, n: number, side: "links" | "rechts"): Record<number, string> {
  const [l, r] = verhalten(a, n);
  const ans = side === "links" ? l : r;
  const other = ans === 1 ? 0 : 1;
  const msg = ans === 1
    ? (a < 0 ? "Bei negativem a wird das Vorzeichen umgedreht – prüfe noch einmal, welches Vorzeichen xⁿ hat." : "Die Potenz xⁿ ist hier positiv und wächst: Die Werte werden beliebig groß.")
    : (a < 0 && (side === "rechts" || n % 2 === 0) ? "Hier ist xⁿ positiv, aber a ist negativ: Die Werte werden sehr negativ." : "Setze eine sehr große negative Zahl ein: Welches Vorzeichen hat xⁿ?");
  void other;
  return { [other]: side === "links" && n % 2 === 0 ? "Bei geradem Exponenten gehen beide Seiten in dieselbe Richtung." : side === "links" && n % 2 === 1 ? "Bei ungeradem Exponenten gehen die beiden Seiten in entgegengesetzte Richtungen." : msg };
}

function globalverhalten(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const flip = coin(rng);
  const limLine = (side: "links" | "rechts", a: number, n: number) => {
    const [l, r] = verhalten(a, n);
    const s = side === "links" ? l : r;
    return fm([`x \\to ${side === "links" ? "-" : "+"}\\infty: \\quad ${name}(x) \\to `, infSel(s, globalWrongMsgs(a, n, side), flip)]);
  };
  const explain = (a: number, n: number, side: "links" | "rechts") => {
    const rechts = wl("Rechts (x → +∞)", `xⁿ ist positiv und wächst; ${a > 0 ? "a > 0: f(x) → +∞" : "a < 0: f(x) → −∞"}.`);
    const links = wl("Links (x → −∞)", n % 2 === 0 ? `Exponent ${n} gerade: xⁿ ist auch links positiv – dasselbe Verhalten wie rechts.` : `Exponent ${n} ungerade: xⁿ ist links negativ – das Verhalten ist umgekehrt wie rechts.`);
    return side === "links" ? [links, rechts] : [rechts, links];
  };
  if (level < 3) {
    const a = level === 1 ? pick(rng, [1, 1, -1]) : pick(rng, [-1, -2, -3, -0.5, 0.1, 2, 3, 0.5, -0.1]);
    const n = level === 1 ? randInt(rng, 2, 5) : randInt(rng, 2, 8);
    const order: ("links" | "rechts")[] = coin(rng) ? ["rechts", "links"] : ["links", "rechts"];
    const content: Content[] = [mathC(eqTex(name, a, n))];
    if (level === 1) {
      const xs = pick(rng, [[-10, -5, 5, 10], [-10, -2, 2, 10], [-100, -10, 10, 100]].filter((l) => n <= 4 || l[3] <= 10));
      content.push(hTable(["x", ...xs], [[`${name}(x)`, ...xs.map((x) => r6(a * x ** n))]]));
    }
    const [l, r] = verhalten(a, n);
    return { steps: order.map((side) => step(side === "rechts" ? "Wohin gehen die Funktionswerte für sehr große positive x?" : "Wohin gehen die Funktionswerte für sehr große negative x?",
      [...content, limLine(side, a, n)],
      level === 1 ? "Setze sehr große Zahlen ein (siehe Tabelle): Werden die Werte groß positiv oder groß negativ?" : "Welches Vorzeichen hat xⁿ für große x dieser Seite? Was macht der Faktor a?",
      side === "rechts" ? `${name}(x) → ${INF[r]} für x → +∞` : `${name}(x) → ${INF[l]} für x → −∞`, explain(a, n, side))) };
  }
  // Stufe 3: Rückschluss
  const [l0, r0] = [pick(rng, [0, 1]), pick(rng, [0, 1])];
  const word = (v: number) => (v === 1 ? "nach oben" : "nach unten");
  const all: GF[] = [];
  for (const a of [-3, -2, -1, -0.5, 0.5, 1, 2, 3]) for (const n of [2, 3, 4, 5, 6, 7]) all.push({ a, n });
  const fits = (g: GF) => { const [l, r] = verhalten(g.a, g.n); return l === l0 && r === r0; };
  const goodG = sample(rng, all.filter(fits), 6), badG = sample(rng, all.filter((g) => !fits(g)), 6);
  const info = new Map([...goodG, ...badG].map((g) => [$(powTex(g.a, g.n)), g] as const));
  const node = retry(() => multiChoice(rng, goodG.map((g) => $(powTex(g.a, g.n))), badG.map((g) => $(powTex(g.a, g.n))), 6, { max: 4 }));
  const needN = l0 === r0 ? 0 : 1, needA = r0 === 1 ? 0 : 1; // n gerade/ungerade, a positiv/negativ
  const mistakes = node.options.map((o, i) => {
    const g = info.get(o)!;
    if (node.answer.includes(i)) return null;
    const [l, r] = verhalten(g.a, g.n);
    const message = l !== l0 && r === r0 ? "Die rechte Seite passt, aber links verhält sich der Graph anders: Prüfe, ob der Exponent gerade oder ungerade ist." : l === l0 && r !== r0 ? "Die linke Seite passt, aber rechts verhält sich der Graph anders: Prüfe das Vorzeichen von a." : "Beide Seiten verhalten sich anders als beschrieben: Prüfe Exponent und Vorzeichen von a.";
    return { option: i, message, why: "Für große x bestimmt das Vorzeichen von a die rechte Seite, die Parität von n das Verhältnis der beiden Seiten.", row: i, short: message };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  return { steps: [
    step("Welche Terme kommen infrage?", [text(`Der Graph von $${name}(x) = a \\cdot x^{n}$ verläuft für x → −∞ ${word(l0)} und für x → +∞ ${word(r0)}.`), { ...node, mistakes }],
      "Was sagt die rechte Seite über a? Was sagt der Vergleich beider Seiten über den Exponenten?", node.options.filter((_, i) => node.answer.includes(i)).join(", "),
      node.options.map((o, i) => wl(`Term ${i + 1}`, `${o}: ${node.answer.includes(i) ? "passt ✓" : "passt nicht ✗"}`))),
    step("Was folgt für n und a?", [text("n ist ", sel(["gerade", "ungerade"], needN), ", a ist ", sel(["positiv", "negativ"], needA, [{ option: needA === 0 ? 1 : 0, message: needA === 0 ? "Rechts geht der Graph nach oben – a ist positiv." : "Rechts geht der Graph nach unten – a ist negativ." }]), ".")],
      "Gehen beide Seiten in dieselbe Richtung, ist n gerade. Das Vorzeichen von a sieht man rechts.", `n ${needN === 0 ? "gerade" : "ungerade"}, a ${needA === 0 ? "positiv" : "negativ"}`, [
        wl("Exponent", l0 === r0 ? "Beide Seiten gehen in dieselbe Richtung: n ist gerade." : "Die Seiten gehen in entgegengesetzte Richtungen: n ist ungerade."),
        wl("Faktor a", r0 === 1 ? "Rechts geht der Graph nach oben: a ist positiv." : "Rechts geht der Graph nach unten: a ist negativ."),
      ]),
  ] };
}


// potfkt-punktprobe ----------------------------------------------------------

const POS = ["auf dem Graphen", "oberhalb des Graphen", "unterhalb des Graphen"];
/** typische Fehler bei xⁿ: n mal x, Vorzeichen bei negativer Basis */
function powMistakes(x: number, n: number, a: number, row = 1, aRow = 2): Mistake[] {
  const v = a * x ** n;
  return mks(v, [
    mk(a * x * n, "Potenzieren heißt: x mehrmals mit sich selbst multiplizieren – nicht mal n nehmen.", `${tp(x)}${supN(n)} bedeutet ${n} Faktoren ${tn(x)}, nicht ${tn(x)} · ${n}.`, "pot.mal-exponent", { row, short: `${n} Faktoren ${tn(x)} multiplizieren, nicht mit ${n} malnehmen.` }),
    x < 0 && a === 1 ? mk(-v, n % 2 === 0 ? `Der Exponent ${n} ist gerade: Das Produkt aus ${n} negativen Faktoren ist positiv.` : `Der Exponent ${n} ist ungerade: Das Produkt aus ${n} negativen Faktoren ist negativ.`, `${tp(x)}${supN(n)}: Bei ${n % 2 === 0 ? "geradem" : "ungeradem"} Exponenten ist das Ergebnis ${n % 2 === 0 ? "positiv" : "negativ"}.`, n % 2 === 0 ? "pot.vorzeichen-gerade" : "pot.vorzeichen-ungerade", { row, short: "Das Vorzeichen folgt aus dem Exponenten." }) : null,
    x < 0 && a !== 1 ? mk(-v, "Achte auf das Vorzeichen: Erst das Vorzeichen der Potenz bestimmen, dann mit a malnehmen.", `${tp(x)}${supN(n)} hat bei ${n % 2 === 0 ? "geradem" : "ungeradem"} Exponenten ein festes Vorzeichen; danach kommt das Vorzeichen von a dazu.`, "pot.vorzeichen", { row: aRow, short: "Erst den Wert der Potenz, dann mit a multiplizieren." }) : null,
    a !== 1 ? mk((a * x) ** n, "Nur x wird potenziert, nicht der Faktor a.", `a · xⁿ heißt: erst xⁿ ausrechnen, dann mit a malnehmen.`, "pot.a-mit-potenziert", { row: aRow, short: "Nur x wird potenziert, a bleibt Faktor." }) : null,
    a !== 1 ? mk(a * x, "Erst potenzieren, dann mit a multiplizieren.", "xⁿ ist die Potenz – a steht als Faktor davor.", "pot.kein-exponent", { row: aRow, short: "Erst xⁿ ausrechnen, dann mal a." }) : null,
  ]);
}
const posSel = (rng: Rng, state: 0 | 1 | 2, yP: number, fx: number): Extract<Content, { t: "choice" }> => {
  const msg: Record<string, string> = {
    [POS[0]]: `Vergleiche die y-Koordinate des Punktes mit dem Funktionswert ${valTxt(fx)}: Sie sind verschieden.`,
    [POS[1]]: yP > fx ? "" : `Die y-Koordinate des Punktes ist kleiner als der Funktionswert ${valTxt(fx)}.`,
    [POS[2]]: yP < fx ? "" : `Die y-Koordinate des Punktes ist größer als der Funktionswert ${valTxt(fx)}.`,
  };
  if (state === 0) msg[POS[1]] = msg[POS[2]] = `Die y-Koordinate des Punktes ist genau der Funktionswert ${valTxt(fx)}.`;
  const right = POS[state];
  return choice(rng, right, POS.filter((p) => p !== right), Object.fromEntries(Object.entries(msg).filter(([k, v]) => v && k !== right)));
};

function punktprobe(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level < 3) {
    const { a, n, x0, x1 } = retry(() => {
      const n = level === 1 ? pick(rng, [3, 4]) : randInt(rng, 2, 5);
      const a = level === 1 ? 1 : pick(rng, [2, -2, 3, -3, 4, -4, 0.5, -0.5, -1, 0.25, -0.25]);
      const xs = level === 1 ? [-3, -2, -1, 1, 2, 3] : [-3, -2, -1, 1, 2, 3, 0.5, -0.5];
      const x0 = pick(rng, xs), x1 = pick(rng, xs);
      const ok = (x: number) => { const v = powVal(a, n, x); return v.d <= 64 && Math.abs(val(v)) <= 600 && (Math.abs(x) >= 1 || n <= 4); };
      return x1 !== x0 && ok(x0) && ok(x1) && (n <= 3 || Math.abs(x0) <= 3) ? { a, n, x0, x1 } : null;
    });
    const fq = powVal(a, n, x0);
    const fx = val(fq);
    const state = pick(rng, [0, 1, 2] as const);
    const d = pick(rng, [1, 2, 3]);
    const yP = val(state === 0 ? fq : qAdd(fq, dq(state === 1 ? d : -d)));
    const P = `P\\left(${texNum(x0)} \\mid ${vTex(yP)}\\right)`;
    const fxGap = valueInline(fq, powMistakes(x0, n, a));
    const wFirst = [
      wl("Einsetzen", `${name}(${tn(x0)}) = ${a === 1 ? "" : tn(a) + " · "}${tp(x0)}${supN(n)}`),
      wl("Potenz", `${tp(x0)}${supN(n)} = ${tn(r6(x0 ** n))}`),
      ...(a === 1 ? [] : [wl("Faktor", `${tn(a)} · ${tp(r6(x0 ** n))} = ${valTxt(fx)}`)]),
    ];
    const termShow = `${a === 1 ? "" : a === -1 ? "−" : tn(a)}x${supN(n)}`;
    const steps = [
      // Stufe 2: Funktionswert als Termwert-Kette (Einsetzen mit Klammern, Potenz vor Faktor); Stufe 1 bleibt die Zahlenlücke
      level === 2 ? evalStepFull(termShow, { x: tn(x0) }, {
        instruction: `Berechne den Funktionswert $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, n)}$ ein und rechne Schritt für Schritt.`,
        before: [mathC(eqTex(name, a, n))],
        hint: "Setze x mit Klammern ein, z. B. (−2). Erst die Potenz ausrechnen, dann mit dem Faktor a malnehmen.",
        explanation: `${name}(${tn(x0)}) = ${valTxt(fx)}`,
        worked: wFirst,
      }) : step(`Berechne den Funktionswert an der Stelle ${tn(x0)}.`, [mathC(eqTex(name, a, n)), text(`${name}(${tn(x0)}) = `, fxGap)], "Erst die Potenz ausrechnen, dann mit dem Faktor a malnehmen. Achte auf das Vorzeichen bei negativem x.",
        `${name}(${tn(x0)}) = ${valTxt(fx)}`, wFirst),
      step("Liegt der Punkt auf, oberhalb oder unterhalb des Graphen?", [text(`Der Punkt $${P}$ liegt …`), posSel(rng, state, yP, fx)], "Vergleiche die y-Koordinate des Punktes mit dem Funktionswert an derselben Stelle.",
        `${valTxt(yP)} ${state === 0 ? "=" : state === 1 ? ">" : "<"} ${valTxt(fx)}: ${POS[state]}`, [
          wl("Vergleich", `Funktionswert ${name}(${tn(x0)}) = ${valTxt(fx)}, y-Koordinate des Punktes: ${valTxt(yP)}.`),
          wl("Ergebnis", state === 0 ? "Beide Werte sind gleich: Der Punkt liegt auf dem Graphen." : state === 1 ? "Die y-Koordinate ist größer: Der Punkt liegt oberhalb." : "Die y-Koordinate ist kleiner: Der Punkt liegt unterhalb."),
        ]),
    ];
    if (level === 2) {
      const y1 = val(powVal(a, n, x1));
      steps.push(evalStepFull(termShow, { x: tn(x1) }, {
        instruction: `Der Punkt $Q\\left(${texNum(x1)} \\mid y\\right)$ liegt auf dem Graphen von ${name}. Berechne y: Setze $x = ${texNum(x1)}$ in den Term $${powTex(a, n)}$ ein und rechne Schritt für Schritt.`,
        hint: `Welche y-Koordinate hat der Graph an der Stelle ${tn(x1)}? Setze x mit Klammern ein.`,
        explanation: `y = ${name}(${tn(x1)}) = ${valTxt(y1)}`,
        worked: [
          wl("Einsetzen", `y = ${name}(${tn(x1)}) = ${a === 1 ? "" : tn(a) + " · "}${tp(x1)}${supN(n)}`),
          wl("Ausrechnen", `y = ${valTxt(y1)}`),
        ],
      }));
    }
    return { steps };
  }
  // Stufe 3: fehlende x-Koordinate
  const { a, n, x1, y0, xn } = retry(() => {
    const n = randInt(rng, 2, 5);
    const a = pick(rng, [2, 3, 4, -1, -2, -3, 0.5, -0.5, 0.25, 5]);
    const x1 = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const none = n % 2 === 0 && coin(rng, 0.2);
    const base = none ? -(x1 ** n) : x1 ** n;
    const y0 = r6(a * base);
    return Math.abs(base) <= 250 && Math.abs(y0) <= 500 && isTerm(Q(Math.round(y0 * 10000), 10000), 3) && !(n === 5 && Math.abs(x1) === 3) ? { a, n, x1, y0, xn: base } : null;
  });
  const none = xn < 0 && n % 2 === 0;
  const sols = none ? [] : n % 2 === 0 ? [-Math.abs(x1), Math.abs(x1)] : [x1];
  const root = Math.abs(x1);
  return {
    intro: [mathC(`P\\left(x \\mid ${texNum(y0)}\\right) \\text{ liegt auf dem Graphen von } ${name}(x) = ${powTex(a, n)}`)],
    steps: [
      step("Forme nach xⁿ um.", [fm([`${name}(x) = ${powTex(a, n)} \\text{ und } ${name}(x) = ${texNum(y0)} \\quad\\Rightarrow\\quad x^{${n}} = `, num(xn, { width: 5, mistakes: mks(xn, [
        mk(r6(y0 * a), "Um a zu beseitigen, musst du durch a teilen, nicht mit a multiplizieren.", "a · xⁿ = y: Teile beide Seiten durch a.", "pot.mal-statt-geteilt", { row: 1, short: "Beide Seiten durch a teilen." }),
        mk(y0, "Das ist der y-Wert. Erst durch a teilen, um xⁿ allein zu erhalten.", "a steht als Faktor vor xⁿ.", "pot.a-vergessen", { row: 1, short: "y noch durch a teilen." }),
      ]) })])], "Wie bekommst du xⁿ allein auf eine Seite? Teile durch den Faktor a.", `x${supN(n)} = ${tn(y0)} : ${tp(a)} = ${tn(xn)}`, [
        wl("Gleichung", `${powTxt(a, n)} = ${tn(y0)}`),
        wl("Durch a teilen", `x${supN(n)} = ${tn(y0)} : ${tp(a)} = ${tn(xn)}`),
      ]),
      step("Bestimme x.", [{ t: "solset", answer: sols, fields: 2, signed: true, mistakes: [
        { value: xn, message: `Das ist xⁿ – gesucht ist x selbst: Welche Zahl hoch ${n} ergibt ${tn(xn)}?`, why: "Nach dem Umformen steht xⁿ auf der linken Seite; jetzt musst du die n-te Wurzel ziehen." },
      ].filter((m) => !sols.includes(m.value)) }],
        n % 2 === 0 ? "Bei geradem Exponenten: Welche zwei Zahlen haben dieselbe Potenz? Gibt es überhaupt eine?" : "Welche Zahl hoch n ergibt diesen Wert? Bei ungeradem Exponenten gibt es nur eine.",
        none ? "keine Lösung" : sols.map(tn).join(" und "), none ? [
          wl("Vorzeichen", `x${supN(n)} = ${tn(xn)} ist negativ, aber eine Potenz mit geradem Exponenten ist nie negativ.`),
          wl("Ergebnis", "Es gibt keine Lösung: L = { }."),
        ] : [
          wl("Wurzel ziehen", `x${supN(n)} = ${tn(xn)} → Betrag von x: ${root}, denn ${root}${supN(n)} = ${tn(root ** n)}.`),
          wl("Vorzeichen", n % 2 === 0 ? `Bei geradem Exponenten passen +${root} und −${root}.` : `Bei ungeradem Exponenten gibt es nur ${tn(x1)}.`),
        ]),
    ],
  };
}

// potfkt-term-bestimmen ------------------------------------------------------

function termBestimmen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const aGap = (a: number, n: number, x0: number, y0: number) => num(a, { width: 4, mistakes: mks(a, [
    Math.abs(x0) !== 1 ? mk(r6(y0 / x0), `Erst ${tp(x0)}${supN(n)} ausrechnen, dann durch diese Zahl teilen – nicht nur durch ${tn(x0)}.`, "Bei a · xⁿ muss die ganze Potenz xⁿ eingesetzt werden.", "term.nur-x", { row: 1, short: "Durch die ganze Potenz xⁿ teilen." }) : null,
    Math.abs(x0 ** n) !== 1 ? mk(r6(y0 - x0 ** n), "a ist ein Faktor: Teile y durch xⁿ, statt zu subtrahieren.", "Die Gleichung lautet a · xⁿ = y.", "term.subtrahiert", { row: 1, short: "Teilen, nicht subtrahieren." }) : null,
    mk(-a, "Prüfe das Vorzeichen: Welches Vorzeichen hat xⁿ, welches y?", "Das Vorzeichen von a ergibt sich aus dem Vorzeichen von y und von xⁿ.", "term.vorzeichen", { row: 1, short: "Vorzeichen von y und xⁿ verrechnen." }),
    mk(y0, "Das ist der y-Wert des Punktes. Teile ihn noch durch xⁿ.", "a · xⁿ = y.", "term.y-statt-a", { row: 1, short: "y noch durch xⁿ teilen." }),
  ]) });
  if (level < 3) {
    const { a, n, x0 } = retry(() => {
      const n = randInt(rng, 2, level === 1 ? 4 : 5);
      const a = level === 1 ? pick(rng, [1, 2, 3, 4, 5]) : pick(rng, [-1, -2, -3, -4, 2, 3, 4, 0.5, -0.5, 0.25, -0.25]);
      const x0 = level === 1 ? pick(rng, [2, 3]) : pick(rng, [-3, -2, -1, 2, 3, 4, 0.5, -0.5]);
      const y0 = r6(a * x0 ** n);
      return isTerm(Q(Math.round(y0 * 10000), 10000), 3) && Math.abs(y0) <= 600 && (Math.abs(x0) <= 3 || n <= 3) && !(Math.abs(x0) < 1 && n > 3) ? { a, n, x0 } : null;
    });
    const y0 = r6(a * x0 ** n);
    const xn = r6(x0 ** n);
    return { intro: [mathC(`${name}(x) = a \\cdot x^{${n}} \\text{ geht durch } P\\left(${texNum(x0)} \\mid ${texNum(y0)}\\right)`)], steps: [
      step(`Berechne ${tp(x0)}${supN(n)}.`, [text(`${tp(x0)}${supN(n)} = `, num(xn, { width: 5, mistakes: powMistakes(x0, n, 1) }))],
        "Setze die x-Koordinate des Punktes in xⁿ ein und rechne aus.", `${tp(x0)}${supN(n)} = ${tn(xn)}`, [
          wl("Einsetzen", `x = ${tn(x0)} in xⁿ: ${tp(x0)}${supN(n)}`),
          wl("Ausrechnen", `${tp(x0)}${supN(n)} = ${tn(xn)}`),
        ]),
      step("Bestimme a.", [text(`a · ${tp(xn)} = ${tn(y0)}, also a = `, aGap(a, n, x0, y0))], "Wie bekommst du a allein? Teile beide Seiten durch die Potenz.", `a = ${tn(y0)} : ${tp(xn)} = ${tn(a)}`, [
        wl("Gleichung", `a · ${tp(xn)} = ${tn(y0)}`),
        wl("Teilen", `a = ${tn(y0)} : ${tp(xn)} = ${tn(a)}`),
      ]),
      step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4, mistakes: mks(a, [mk(xn, "Das ist die Potenz, nicht der Faktor a.", "a steht als Faktor vor xⁿ.", "term.potenz-statt-a", { row: 0, short: "a ist der Faktor vor der Potenz." })]) }), ` \\cdot x^{${n}}`])], "Setze a in a · xⁿ ein.",
        `${name}(x) = ${powTxt(a, n)}`, [wl("Ergebnis", `${name}(x) = ${powTxt(a, n)}`), wl("Probe", `${name}(${tn(x0)}) = ${tn(a)} · ${tp(xn)} = ${tn(y0)} ✓`)]),
    ] };
  }
  // Stufe 3: n und a aus zwei Punkten
  const { a, n, xa, xb } = retry(() => {
    const n = randInt(rng, 2, 5);
    const a = pick(rng, [-1, 2, -2, 3, -3, 4, 0.5, -0.5, 0.25]);
    const [xa, xb] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 4], [-1, 2], [-1, 3], [-2, 4], [-1, -2], [-2, -4], [2, 6]] as [number, number][]);
    const ya = a * xa ** n, yb = a * xb ** n;
    return isTerm(Q(Math.round(ya * 10000), 10000), 3) && isTerm(Q(Math.round(yb * 10000), 10000), 3) && Math.abs(yb) <= 2000 && Math.abs(ya) <= 2000 && Math.abs(ya) > 0 ? { a, n, xa, xb } : null;
  });
  const ya = r6(a * xa ** n), yb = r6(a * xb ** n);
  const r = xb / xa;
  const quot = r6(yb / ya);
  return {
    intro: [text(`Die Potenzfunktion $${name}(x) = a \\cdot x^{n}$ geht durch $A\\left(${texNum(xa)} \\mid ${texNum(ya)}\\right)$ und $B\\left(${texNum(xb)} \\mid ${texNum(yb)}\\right)$.`)],
    steps: [
      step("Bilde den Quotienten der y-Werte.", [text(`${tn(yb)} : ${tp(ya)} = `, num(quot, { width: 5, mistakes: mks(quot, [
        mk(r6(ya / yb), "Teile den y-Wert von B durch den y-Wert von A.", "Der Quotient yB : yA gibt (xB : xA)ⁿ – die andere Reihenfolge ergibt den Kehrwert.", "term.kehrwert", { row: 1, short: "yB : yA, nicht yA : yB." }),
        mk(r6(yb - ya), "Gefragt ist der Quotient, nicht die Differenz.", "Beim Teilen fällt a heraus; beim Subtrahieren nicht.", "term.differenz", { row: 1, short: "Quotient statt Differenz." }),
      ]) }))], `Durch welche Rechnung verschwindet a aus den beiden Gleichungen?`, `${tn(yb)} : ${tp(ya)} = ${tn(quot)}`, [
        wl("Gleichungen", `A: a · ${tp(xa)}ⁿ = ${tn(ya)}  und  B: a · ${tp(xb)}ⁿ = ${tn(yb)} (n noch unbekannt)`),
        wl("Quotient", `${tn(yb)} : ${tp(ya)} = ${tn(quot)}; dabei kürzt sich a weg.`),
      ]),
      step("Bestimme n.", [text(`Die x-Werte haben den Quotienten ${tn(xb)} : ${tp(xa)} = ${tn(r)}. Es gilt ${tp(r)}ⁿ = ${tn(quot)}, also n = `, num(n, { width: 2, mistakes: mks(n, [
        mk(Math.abs(quot), "Das ist der Wert der Potenz – gesucht ist die Hochzahl.", "rⁿ = Quotient: Welche Hochzahl passt?", "term.potenz-statt-n", { row: 1, short: "Gesucht ist die Hochzahl n." }),
        mk(r6(quot / r), "Der Exponent ist die Hochzahl, nicht ein Quotient.", "Probiere n = 2, 3, 4 … aus.", "term.n-geteilt", { row: 1, short: "Hochzahl ausprobieren." }),
      ]) }))], `Welche Hochzahl macht aus ${tn(r)} den Wert ${tn(quot)}? Probiere aus.`, `${tp(r)}${supN(n)} = ${tn(quot)}, also n = ${n}`, [
        wl("Quotient der x-Werte", `(${tn(xb)} : ${tp(xa)})ⁿ = ${tp(r)}ⁿ`),
        wl("Ausprobieren", `${tp(r)}${supN(n)} = ${tn(quot)} → n = ${n}.`),
      ]),
      step("Bestimme a.", [text(`Setze A ein: a · ${tp(xa)}${supN(n)} = ${tn(ya)}, also a = `, aGap(a, n, xa, ya))], "Setze n und einen Punkt in a · xⁿ ein und löse nach a.", `a = ${tn(ya)} : ${tp(r6(xa ** n))} = ${tn(a)}`, [
        wl("Potenz", `${tp(xa)}${supN(n)} = ${tn(r6(xa ** n))}`),
        wl("Teilen", `a = ${tn(ya)} : ${tp(r6(xa ** n))} = ${tn(a)}`),
      ]),
      step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4 }), ` \\cdot x^{`, num(n, { width: 2 }), "}"])], "Setze a und n ein.", `${name}(x) = ${powTxt(a, n)}`, [
        wl("Ergebnis", `${name}(x) = ${powTxt(a, n)}`),
        wl("Probe an B", `${tn(a)} · ${tp(xb)}${supN(n)} = ${tn(yb)} ✓`),
      ]),
    ],
  };
}


// ===========================================================================
// 2.3 Potenzfunktionen mit negativen Exponenten

/** typische Fehler bei a · x⁻ⁿ an der Stelle x0 */
function hypMistakes(a: number, n: number, x0: number): Mistake[] {
  const v = a * x0 ** -n;
  return mks(v, [
    mk(-a * x0 ** n, `Ein negativer Exponent macht nicht negativ: x${supN(-n)} ist der Kehrwert von x${supN(n)}.`, "x⁻ⁿ = 1 : xⁿ – das Minus im Exponenten bedeutet Kehrwert.", "hyp.minus-statt-kehrwert", { row: 0, short: "Der negative Exponent bildet den Kehrwert." }),
    mk(a * x0 ** n, `Kehrwert vergessen: x${supN(-n)} = 1 : x${supN(n)}.`, "Bei negativem Exponenten steht die Potenz im Nenner.", "hyp.kein-kehrwert", { row: 0, short: "x⁻ⁿ = 1 : xⁿ." }),
    n > 1 ? mk(a / x0, `Der Exponent bleibt erhalten: Im Nenner steht ${tp(x0)}${supN(n)}, nicht nur ${tn(x0)}.`, "x⁻ⁿ = 1 : xⁿ – der Betrag des Exponenten bleibt.", "hyp.exponent-eins", { row: 1, short: "Im Nenner steht die ganze Potenz xⁿ." }) : null,
    x0 < 0 ? mk(-v, n % 2 === 0 ? "Bei geradem Exponenten ist die Potenz einer negativen Zahl positiv – und damit auch der Kehrwert." : "Bei ungeradem Exponenten ist die Potenz einer negativen Zahl negativ – und damit auch der Kehrwert.", "Das Vorzeichen folgt aus dem Vorzeichen von xⁿ.", "hyp.vorzeichen", { row: 1, short: "Vorzeichen der Potenz bestimmen." }) : null,
    a !== 1 ? mk((a * x0) ** -n, "Nur x steht in der Potenz, nicht der Faktor a.", "a · x⁻ⁿ heißt: erst x⁻ⁿ, dann mal a.", "hyp.a-mit", { row: 2, short: "Nur x steht in der Potenz." }) : null,
  ]);
}
const hypWl = (name: string, a: number, n: number, x0: number) => {
  const pw = r6(x0 ** n);
  const v = powVal(a, -n, x0);
  return [
    wl("Als Bruch", `${tn(a)} · ${tp(x0)}${supN(-n)} = ${tn(a)} : ${tp(x0)}${supN(n)}`),
    wl("Potenz", `${tp(x0)}${supN(n)} = ${tn(pw)}`),
    wl("Ergebnis", `${name}(${tn(x0)}) = ${tn(a)} : ${tp(pw)} = ${valTxt(val(v))}`),
  ];
};
/** Punkte mit Wert a · xⁿ an der Stelle x, abbrechende Dezimalzahl */
const okVal = (a: number, n: number, x: number, max = 300) => { const q = powVal(a, -n, x); return q.d <= 64 && Math.abs(val(q)) <= max && Math.abs(val(q)) > 0; };

// hyperbel-werte-punktprobe -------------------------------------------------

function hypWerte(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const { a, n, x0 } = retry(() => {
      const n = randInt(rng, 1, 2), x0 = pick(rng, [2, 3, 4, 5, 10]);
      const r = randInt(rng, 1, 6);
      const a = r * x0 ** n;
      return a <= 100 && !(x0 === 10 && n === 2 && r > 1) ? { a, n, x0 } : null;
    });
    const v = a / x0 ** n;
    return { steps: [
      step("Schreibe als Bruch.", [fm([`${name}(x) = ${powTex(a, -n)} = \\frac{`, num(a, { width: 3, mistakes: mks(a, [mk(-a, "Das Vorzeichen des Faktors bleibt: a steht einfach im Zähler.", "a · x⁻ⁿ = a : xⁿ – a bleibt im Zähler.", "hyp.a-vorzeichen", { row: 1, short: "a bleibt mit seinem Vorzeichen im Zähler." }), mk(1, "Der Faktor a steht mit im Zähler – nur x wandert in den Nenner.", "a · x⁻ⁿ = a · (1 : xⁿ) = a : xⁿ.", "hyp.a-vergessen", { row: 1, short: "a gehört in den Zähler." })]) }), ...(n === 1 ? ["}{x}"] : ["}{x^{", num(n, { width: 3, mistakes: mks(n, [mk(-n, "Im Nenner steht die Potenz mit positivem Exponenten: Das Minus im Exponenten bedeutet Kehrwert.", "x⁻ⁿ = 1 : xⁿ.", "hyp.minus-im-nenner", { row: 0, short: "x⁻ⁿ = 1 : xⁿ." })]) }), "}}"])])],
        "Was bedeutet ein negativer Exponent? Was gehört in den Zähler, was in den Nenner?", `${tn(a)} · x${supN(-n)} = ${tn(a)} : x${supN(n)}`, [
          wl("Regel", "x⁻ⁿ = 1 : xⁿ"),
          wl("Mit Faktor", `${tn(a)} · x${supN(-n)} = ${tn(a)} : x${supN(n)}`),
        ]),
      step(`Berechne ${name}(${x0}).`, [mathC(eqTex(name, a, -n)), text(`${name}(${x0}) = `, num(v, { width: 4, mistakes: hypMistakes(a, n, x0) }))], "Setze x ein und rechne den Bruch aus.", `${name}(${x0}) = ${tn(a)} : ${tn(x0 ** n)} = ${tn(v)}`, hypWl(name, a, n, x0)),
    ] };
  }
  if (level === 2) {
    const { a, n, x0 } = retry(() => {
      const n = randInt(rng, 1, 4), a = pick(rng, [1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 12, -12, 0.5, -0.5, 8, -8]);
      const x0 = pick(rng, [-4, -3, -2, -1, 0.5, -0.5, 2, 3, 4, 5]);
      return okVal(a, n, x0) && !(Math.abs(x0) === 0.5 && n > 3) && !(Math.abs(a) === 1 && Math.abs(x0) === 1) ? { a, n, x0 } : null;
    });
    const fq = powVal(a, -n, x0);
    const fx = val(fq);
    const state = pick(rng, [0, 1, 2] as const);
    const d = pick(rng, [0.5, 1, 2]);
    const yP = val(state === 0 ? fq : qAdd(fq, dq(state === 1 ? d : -d)));
    return { steps: [
      // Funktionswert als Termwert-Kette (negativer Exponent: Kehrwert, dann Faktor)
      evalStepFull(`${a === 1 ? "" : a === -1 ? "−" : tn(a)}x${supN(-n)}`, { x: tn(x0) }, {
        instruction: `Berechne $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, -n)}$ ein und rechne Schritt für Schritt.`,
        before: [mathC(eqTex(name, a, -n))],
        hint: "Setze x mit Klammern ein, z. B. (−2). Ein negativer Exponent bedeutet den Kehrwert: x⁻ⁿ = 1 : xⁿ.",
        explanation: `${name}(${tn(x0)}) = ${valTxt(fx)}`,
        worked: hypWl(name, a, n, x0),
      }),
      step("Liegt der Punkt auf, oberhalb oder unterhalb des Graphen?", [text(`Der Punkt $P\\left(${texNum(x0)} \\mid ${vTex(yP)}\\right)$ liegt …`), posSel(rng, state, yP, fx)], "Vergleiche die y-Koordinate des Punktes mit dem Funktionswert an derselben Stelle.",
        `${valTxt(yP)} ${state === 0 ? "=" : state === 1 ? ">" : "<"} ${valTxt(fx)}: ${POS[state]}`, [
          wl("Vergleich", `Funktionswert ${name}(${tn(x0)}) = ${valTxt(fx)}, y-Koordinate des Punktes: ${valTxt(yP)}.`),
          wl("Ergebnis", state === 0 ? "Beide Werte sind gleich: Der Punkt liegt auf dem Graphen." : state === 1 ? "Die y-Koordinate ist größer: Der Punkt liegt oberhalb." : "Die y-Koordinate ist kleiner: Der Punkt liegt unterhalb."),
        ]),
    ] };
  }
  // Stufe 3
  if (coin(rng)) {
    const { a, n, x1, y0q, xn } = retry(() => {
      const n = randInt(rng, 1, 4), a = pick(rng, [1, 2, -1, -2, 4, -4, 0.5, -0.5, 8, 3, -3]);
      const x1 = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5, 0.5, -0.5]);
      const none = n % 2 === 0 && coin(rng, 0.2);
      const y0q = qMul(dq(none ? -1 : 1), powVal(a, -n, x1));
      const xn = (none ? -1 : 1) * x1 ** n;
      return okVal(none ? -a : a, n, x1) && isTerm(Q(Math.round(xn * 10000), 10000), 3) && Math.abs(xn) <= 700 && y0q.d <= 64 ? { a, n, x1, y0q, xn } : null;
    });
    const y0 = val(y0q);
    const none = xn < 0 && n % 2 === 0;
    const sols = none ? [] : n % 2 === 0 ? [-Math.abs(x1), Math.abs(x1)] : [x1];
    const root = Math.abs(x1);
    return {
      intro: [mathC(`P\\left(x \\mid ${vTex(y0)}\\right) \\text{ liegt auf dem Graphen von } ${name}(x) = ${powTex(a, -n)}`)],
      steps: [
        step("Forme nach xⁿ um.", [fm([`${powTex(a, -n)} = ${vTex(y0)} \\quad\\Rightarrow\\quad x^{${n}} = `, num(xn, { width: 5, mistakes: mks(xn, [
          mk(r6(y0 / a), "Bei a : xⁿ = y gilt xⁿ = a : y – nicht y : a.", "Aus a : xⁿ = y folgt a = y · xⁿ und damit xⁿ = a : y.", "hyp.kehrwert", { row: 1, short: "xⁿ = a : y, nicht y : a." }),
          mk(r6(a * y0), "Multipliziere beide Seiten mit xⁿ und teile dann durch y.", "a : xⁿ = y → a = y · xⁿ → xⁿ = a : y.", "hyp.mal-statt-geteilt", { row: 1, short: "xⁿ = a : y." }),
        ]) })])], "Schreibe x⁻ⁿ als Bruch und löse die Gleichung nach xⁿ.", `x${supN(n)} = ${tn(a)} : ${tp(y0)} = ${tn(xn)}`, [
          wl("Als Bruch", `${tn(a)} : x${supN(n)} = ${valTxt(y0)}`),
          wl("Umstellen", `x${supN(n)} = ${tn(a)} : ${tp(y0)} = ${tn(xn)}`),
        ]),
        step("Bestimme x.", [{ t: "solset", answer: sols, fields: 2, signed: true, decimal: true, mistakes: [
          { value: xn, message: `Das ist xⁿ – gesucht ist x selbst.`, why: "Nach dem Umformen steht xⁿ links; jetzt musst du die n-te Wurzel ziehen." },
        ].filter((m) => !sols.includes(m.value)) }],
          n % 2 === 0 ? "Bei geradem Exponenten: Welche zwei Zahlen haben dieselbe Potenz? Gibt es überhaupt eine?" : "Welche Zahl hoch n ergibt diesen Wert? Bei ungeradem Exponenten gibt es nur eine.",
          none ? "keine Lösung" : sols.map(tn).join(" und "), none ? [
            wl("Vorzeichen", `x${supN(n)} = ${tn(xn)} ist negativ, aber eine Potenz mit geradem Exponenten ist nie negativ.`),
            wl("Ergebnis", "Es gibt keine Lösung: L = { }."),
          ] : [
            wl("Wurzel ziehen", `x${supN(n)} = ${tn(xn)} → Betrag von x: ${tn(root)}, denn ${tn(root)}${supN(n)} = ${tn(r6(root ** n))}.`),
            wl("Vorzeichen", n % 2 === 0 ? `Bei geradem Exponenten passen +${tn(root)} und −${tn(root)}.` : `Bei ungeradem Exponenten gibt es nur ${tn(x1)}.`),
          ]),
      ],
    };
  }
  const { a, n, x0 } = retry(() => {
    const n = randInt(rng, 2, 4), a = pick(rng, [-0.5, 0.5, -2, 2, -3, 3, -4, 4, -1.5, 1.5, -0.25, 0.25]);
    const x0 = pick(rng, [0.5, -0.5, -2, -4, -3, 3, 0.25, -0.25]);
    return okVal(a, n, x0) && Math.abs(x0 ** -n) <= 300 && !(Math.abs(x0) === 0.25 && n > 2) ? { a, n, x0 } : null;
  });
  const pwq = qPow(dq(x0), -n);
  const pw = val(pwq);
  const fq = qMul(dq(a), pwq);
  const fx = val(fq);
  return { steps: [
    evalTermStep(`${tp(x0)}${supN(-n)}`, {
      instruction: `Berechne $\\left(${texNum(x0)}\\right)^{${-n}}$ und rechne Schritt für Schritt.`,
      hint: "Schreibe als Bruch 1 : xⁿ. Bei Brüchen oder Dezimalzahlen als Basis: Der Kehrwert ist leicht.",
      explanation: `${tp(x0)}${supN(-n)} = 1 : ${tp(r6(x0 ** n))} = ${valTxt(pw)}`,
      title: "Kehrwert und Potenz",
      intro: "Ein negativer Exponent bedeutet den Kehrwert: x⁻ⁿ = 1 : xⁿ.",
    }),
    evalStepFull(`${a === 1 ? "" : a === -1 ? "−" : tn(a)}x${supN(-n)}`, { x: tn(x0) }, {
      instruction: `Berechne $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, -n)}$ ein und rechne Schritt für Schritt.`,
      before: [mathC(eqTex(name, a, -n))],
      hint: "Benutze den Wert der Potenz von eben und multipliziere mit a.",
      explanation: `${name}(${tn(x0)}) = ${tp(a)} · ${tp(pw)} = ${valTxt(fx)}`,
      worked: [
        wl("Potenz", `${tp(x0)}${supN(-n)} = ${valTxt(pw)}`),
        wl("Mit a", `${tp(a)} · ${tp(pw)} = ${valTxt(fx)}`),
      ],
    }),
  ] };
}

// hyperbel-symmetrie-vorzeichen ---------------------------------------------

const SIDE = ["oberhalb der $x$-Achse", "unterhalb der $x$-Achse"];
function hypSymmetrie(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level < 3) {
    const n = level === 1 ? randInt(rng, 1, 4) : randInt(rng, 1, 4);
    const a = level === 1 ? 1 : pick(rng, [2, -2, 3, -3, 4, -4, 0.5, -0.5, -1]);
    const fracForm = level === 1 && coin(rng);
    const head = fracForm ? mathC(`${name}(x) = \\frac{1}{x^{${n}}}`) : mathC(eqTex(name, a, -n));
    const posSide = a > 0 ? 0 : 1; // x > 0
    const negSide = n % 2 === 0 ? posSide : 1 - posSide;
    const sideGap = (want: number, forX: "pos" | "neg") => {
      const why: Record<number, string> = {};
      why[1 - want] = forX === "pos"
        ? (a > 0 ? "Für positive x ist xⁿ positiv und damit auch der Kehrwert; a ist positiv." : "Für positive x ist der Bruch positiv – aber a ist negativ.")
        : (n % 2 === 0 ? "Bei geradem Exponenten ist xⁿ auch für negative x positiv: Das Vorzeichen der Werte ist dasselbe wie rechts." : "Bei ungeradem Exponenten ist xⁿ für negative x negativ: Das Vorzeichen der Werte ist links umgekehrt.");
      return sel(SIDE, want, Object.entries(why).map(([o, message]) => ({ option: Number(o), message })));
    };
    const symChoiceH = choice(rng, SYMM[n % 2 === 0 ? 0 : 1], SYMM.filter((s) => s !== SYMM[n % 2 === 0 ? 0 : 1]), {
      [SYMM[0]]: n % 2 === 1 ? `Der Exponent ${tn(-n)} ist ungerade: f(−x) = −f(x), punktsymmetrisch zum Ursprung.` : "",
      [SYMM[1]]: n % 2 === 0 ? (a < 0 ? "Das Minus steht bei a: Bei geradem Exponenten ist f(−x) = f(x)." : "Bei geradem Exponenten gilt (−x)ⁿ = xⁿ, also f(−x) = f(x).") : "",
      [SYMM[2]]: "Bei jeder Potenzfunktion a · xⁿ (auch mit negativem n) liegt eine der beiden Symmetrien vor.",
    } as Record<string, string>);
    const order = coin(rng);
    const textLine = order
      ? text("Für x > 0 liegt der Graph ", sideGap(posSide, "pos"), ", für x < 0 liegt er ", sideGap(negSide, "neg"), ".")
      : text("Für x < 0 liegt der Graph ", sideGap(negSide, "neg"), ", für x > 0 liegt er ", sideGap(posSide, "pos"), ".");
    const wo = [
      wl("Symmetrie", n % 2 === 0 ? "Exponent gerade: f(−x) = f(x), achsensymmetrisch zur y-Achse." : "Exponent ungerade: f(−x) = −f(x), punktsymmetrisch zum Ursprung."),
      wl("Vorzeichen", `Für x > 0 ist x${supN(n)} positiv, der Graph liegt ${a > 0 ? "oberhalb" : "unterhalb"} der x-Achse; links ${n % 2 === 0 ? "gilt dasselbe" : "kehrt sich das Vorzeichen um"}.`),
    ];
    return { steps: [
      step("Wie liegt der Graph zum Koordinatensystem?", [head, symChoiceH], "Was passiert mit dem Funktionswert, wenn du −x statt x einsetzt?", n % 2 === 0 ? "achsensymmetrisch" : "punktsymmetrisch", wo),
      step("Auf welcher Seite der x-Achse liegt der Graph?", [head, textLine], "Welches Vorzeichen hat xⁿ für positive, welches für negative x? Was macht der Faktor a?", `x > 0: ${SIDE[posSide]}, x < 0: ${SIDE[negSide]}`, wo),
    ] };
  }
  // Stufe 3: Wertetabelle ergänzen
  const { a, n, xs, showPos } = retry(() => {
    const n = randInt(rng, 1, 4), a = pick(rng, [1, -1, 2, -2, 4, -4, 8, -8, 16, -16, 6, -6, 12, -12, 3, -3]);
    const xs = pick(rng, [[1, 2, 4], [1, 2, 3], [1, 2, 5], [1, 2, 10]] as number[][]);
    return xs.every((x) => powVal(a, -n, x).d <= 64) && xs.some((x) => Math.abs(val(powVal(a, -n, x))) < 1) ? { a, n, xs, showPos: coin(rng) } : null;
  });
  const all = [...xs.map((x) => -x).reverse(), ...xs];
  const fx = (x: number) => val(powVal(a, -n, x));
  const gapOf = (x: number): Inline[] => {
    const q = powVal(a, -n, x), v = val(q);
    const sgnMsg = n % 2 === 0 ? "Bei geradem Exponenten ist f(−x) = f(x): Die Werte links sind genauso groß und haben dasselbe Vorzeichen." : "Bei ungeradem Exponenten ist f(−x) = −f(x): Links stehen die entgegengesetzten Werte.";
    return [valueInline(q, mks(v, [mk(-v, sgnMsg, "Die Symmetrie des Graphen überträgt die Werte von einer Seite auf die andere.", "hyp.tab-vorzeichen", { row: 0, short: n % 2 === 0 ? "Gleiche Werte: Das Vorzeichen bleibt." : "Entgegengesetzte Werte: Das Vorzeichen wechselt." }) ]))];
  };
  // Die volle Seite steht ganz da; auf der anderen Seite nur der äußerste Wert – daran erkennt man die Symmetrie
  const outer = Math.max(...xs);
  const isGap = (x: number) => (x > 0) !== showPos && Math.abs(x) !== outer;
  const cells = all.map((x) => (isGap(x) ? gapOf(x) : [tn(fx(x))]));
  const gapsList = all.filter(isGap);
  return { steps: [
    step("Welche Symmetrie hat der Graph?", [text(`Die Tabelle gehört zu einer Potenzfunktion ${name} mit negativem Exponenten.`), hTable(["x", ...all], [[`${name}(x)`, ...all.map((x) => (isGap(x) ? "?" : tn(fx(x))))]]), symChoice(rng, -n, a)], "Vergleiche die Werte bei x und −x, wo beide gegeben sind: Sind sie gleich oder entgegengesetzt?", n % 2 === 0 ? "achsensymmetrisch" : "punktsymmetrisch", symWl(-n, a)),
    step("Ergänze die Wertetabelle mithilfe der Symmetrie.", [
      hTable(["x", ...all], [[`${name}(x)`, ...cells]]),
    ], "Vergleiche die Werte bei x und −x an der Stelle, wo beide gegeben sind: Sind sie gleich oder entgegengesetzt?", gapsList.map((x) => `${name}(${tn(x)}) = ${tn(fx(x))}`).join(", "), [
      wl("Symmetrie erkennen", `Bei ${tn(outer)} und ${tn(-outer)} stehen ${n % 2 === 0 ? "gleiche" : "entgegengesetzte"} Werte: ${n % 2 === 0 ? "f(−x) = f(x)" : "f(−x) = −f(x)"}.`),
      wl("Werte übertragen", gapsList.map((x) => `${name}(${tn(x)}) = ${tn(fx(x))}`).join("; ")),
    ]),
  ] };
}

// hyperbel-verhalten --------------------------------------------------------

const LIM = ["0", "−∞", "+∞"];
function limSel(answer: number, wrong: Record<number, string>) {
  return sel(LIM, answer, Object.entries(wrong).filter(([o]) => Number(o) !== answer).map(([o, message]) => ({ option: Number(o), message })));
}
/** Grenzwerte von a·x⁻ⁿ: Index in LIM */
function hypLimits(a: number, n: number) {
  const pos = a > 0 ? 2 : 1; // x → 0⁺
  const neg = n % 2 === 0 ? pos : (pos === 2 ? 1 : 2); // x → 0⁻
  return { zeroPlus: pos, zeroMinus: neg, inf: 0 };
}
const ZERO_MSG = "Durch eine sehr kleine Zahl teilen macht den Wert sehr groß – er geht nicht gegen 0.";

function hypVerhalten(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const n = randInt(rng, 1, 2), a1 = pick(rng, [1, 1, -1, 2, 0.5]);
    const win = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
    const lines = ["die Gerade y = 0", "die Gerade x = 0", "die Gerade y = x", "die Gerade y = 1", "die Gerade x = 1", "die Gerade y = −x"];
    const right = lines.slice(0, 2);
    const wrong = sample(rng, lines.slice(2), randInt(rng, 2, 3));
    const node = { ...retry(() => multiChoice(rng, right, wrong, right.length + wrong.length, { min: 2, max: 2 })) };
    const rowOf: Record<string, number> = { "die Gerade y = x": 2, "die Gerade y = −x": 2, "die Gerade y = 1": 0, "die Gerade x = 1": 1 };
    const mistakes = node.options.map((o, i) => (node.answer.includes(i) ? null : { option: i, message: o === "die Gerade y = x" || o === "die Gerade y = −x" ? "Der Graph kommt dieser Geraden nicht beliebig nahe – er schneidet sie oder entfernt sich von ihr." : o === "die Gerade y = 1" || o === "die Gerade x = 1" ? "Der Graph geht durch diese Gerade hindurch, statt sich ihr anzunähern." : "Der Graph nähert sich dieser Geraden nicht an.", why: "Die Asymptoten sind die Geraden, denen sich der Graph beliebig nähert, ohne sie zu berühren.", row: rowOf[o] ?? 2, short: o === "die Gerade y = 1" ? "Die waagerechte Asymptote ist y = 0." : o === "die Gerade x = 1" ? "Die senkrechte Asymptote ist x = 0." : "Diese Gerade ist keine Asymptote: Der Graph nähert sich y = 0 und x = 0." })).filter((x): x is NonNullable<typeof x> => !!x);
    return { steps: [
      step("Wähle die Geraden, denen sich der Graph immer weiter annähert.", [coord(win, { graphs: splitGraphs(`(${a1})*x^(${-n})`, win, { label: name }) }), { ...node, mistakes }], "Was passiert mit dem Graphen für sehr große x? Was für x nahe 0?", "y = 0 (x-Achse) und x = 0 (y-Achse)", [
        wl("Für große x", "Die Werte kommen der 0 immer näher: Der Graph nähert sich der Geraden y = 0 (x-Achse)."),
        wl("Nahe 0", "Die Werte wachsen über alle Grenzen: Der Graph nähert sich der Geraden x = 0 (y-Achse)."),
        wl("Keine Asymptote", "Eine Gerade, die der Graph schneidet oder von der er sich wieder entfernt, ist keine Asymptote."),
      ]),
      step("Ergänze.", [fm([`x \\to +\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Bei sehr großen x ist 1 : xⁿ sehr klein, aber positiv – der Wert geht gegen 0.", 2: "Durch große Zahlen zu teilen macht den Wert klein, nicht groß." })])],
        "Was passiert mit 1 : xⁿ, wenn x sehr groß wird? Probiere 100 und 1000.", `${name}(x) → 0 für x → +∞`, [
          wl("Einsetzen", "x = 100: 1 : 100ⁿ ist sehr klein; x = 1000: noch kleiner."),
          wl("Ergebnis", "Die Werte nähern sich der 0."),
        ]),
    ] };
  }
  if (level === 2) {
    const n = randInt(rng, 1, 4), a = pick(rng, [1, -1, 2, -2, 0.5, -0.5, 3, -3]);
    const win = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
    const lim = hypLimits(a, n);
    const wrongLim = (side: "0+" | "0-") => {
      const want = side === "0+" ? lim.zeroPlus : lim.zeroMinus;
      return Object.fromEntries([0, 1, 2].filter((o) => o !== want).map((o) => [o, o === 0 ? ZERO_MSG : `Schau auf die ${side === "0+" ? "rechte" : "linke"} Seite der y-Achse: Der Graph verläuft dort ${want === 2 ? "nach oben" : "nach unten"}.`]));
    };
    const fml = (t: string, want: number, wrong: Record<number, string>) => fm([`${t} \\quad ${name}(x) \\to `, limSel(want, wrong)]);
    const graph = coord(win, { graphs: splitGraphs(`(${a})*x^(${-n})`, win, { label: name }) });
    const near0 = [wl("Nahe 0", `Für kleine |x| ist x${supN(n)} sehr klein und ${n % 2 === 0 ? "positiv" : "hat das Vorzeichen von x"}; der Bruch wird betragsmäßig sehr groß.`)];
    const far = [wl("Große |x|", "Für große |x| wird der Bruch betragsmäßig sehr klein: Die Werte nähern sich 0.")];
    return { steps: [
      step("Wohin gehen die Funktionswerte, wenn x von rechts gegen 0 geht?", [graph, fml("x \\to 0^{+}:", lim.zeroPlus, wrongLim("0+"))], "Lies am Graphen ab: Wohin verläuft der Graph rechts von der y-Achse, wenn x → 0?", `${name}(x) → ${LIM[lim.zeroPlus]}`, near0),
      step("Wohin gehen die Funktionswerte, wenn x von links gegen 0 geht?", [graph, fml("x \\to 0^{-}:", lim.zeroMinus, wrongLim("0-"))], "Lies am Graphen ab: Wohin verläuft der Graph links von der y-Achse?", `${name}(x) → ${LIM[lim.zeroMinus]}`, near0),
      step("Was passiert für sehr große x?", [graph, fm([`x \\to +\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Für große x wird der Wert dem Betrag nach sehr klein.", 2: "Für große x wird der Wert dem Betrag nach sehr klein." })]), fm([`x \\to -\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Auch links wird der Wert dem Betrag nach sehr klein.", 2: "Auch links wird der Wert dem Betrag nach sehr klein." })])], "Setze sehr große positive und sehr große negative Zahlen ein.", `${name}(x) → 0 für x → ±∞`, far),
    ] };
  }
  // Stufe 3: nur Term
  const n = randInt(rng, 1, 4), a = pick(rng, [2, -2, 3, -3, 1, -1, 4, -4]);
  const lim = hypLimits(a, n);
  const POSNEG = ["positiv", "negativ"];
  const wpos = a > 0 ? 0 : 1, wneg = n % 2 === 0 ? wpos : 1 - wpos;
  const wrongSign = (forX: "pos" | "neg", want: number) => [{ option: 1 - want, message: forX === "pos" ? "Für positive x ist xⁿ positiv – das Vorzeichen des Funktionswerts kommt dann nur von a." : "Für negative x hängt das Vorzeichen von xⁿ vom Exponenten ab: gerade → positiv, ungerade → negativ." }];
  const wantW = n % 2 === 1 ? 0 : a > 0 ? 1 : 2;
  const WOPT = ["$W = \\mathbb{R} \\setminus \\{0\\}$", "$W = \\mathbb{R}^{+}$", "$W = \\mathbb{R}^{-}$", "$W = \\mathbb{R}_{0}^{+}$"];
  const wMsgs: Record<string, string> = {
    [WOPT[0]]: "Bei geradem Exponenten haben alle Funktionswerte dasselbe Vorzeichen.",
    [WOPT[1]]: n % 2 === 1 ? "Bei ungeradem Exponenten kommen links und rechts Werte mit verschiedenem Vorzeichen vor." : "Prüfe das Vorzeichen von a: Hier sind alle Werte negativ.",
    [WOPT[2]]: n % 2 === 1 ? "Bei ungeradem Exponenten kommen links und rechts Werte mit verschiedenem Vorzeichen vor." : "Prüfe das Vorzeichen von a: Hier sind alle Werte positiv.",
    [WOPT[3]]: "Der Wert 0 wird nie angenommen: Ein Bruch mit Zähler a ≠ 0 ist nie 0. Außerdem gibt es ein festes Vorzeichen bzw. beide.",
  };
  return { steps: [
    step("Bestimme die Vorzeichen der Funktionswerte.", [mathC(eqTex(name, a, -n)), text(`Für kleine x > 0 ist ${name}(x) `, sel(POSNEG, wpos, wrongSign("pos", wpos)), `, für kleine x < 0 ist ${name}(x) `, sel(POSNEG, wneg, wrongSign("neg", wneg)), ".")],
      "Setze 0,01 und −0,01 ein. Welches Vorzeichen hat xⁿ? Was macht a?", `x > 0: ${POSNEG[wpos]}, x < 0: ${POSNEG[wneg]}`, [
        wl("Rechts", `Für x > 0 ist x${supN(n)} positiv; mit a = ${tn(a)} ist der Wert ${POSNEG[wpos]}.`),
        wl("Links", n % 2 === 0 ? `Für x < 0 ist x${supN(n)} wegen des geraden Exponenten positiv: Wert ${POSNEG[wneg]}.` : `Für x < 0 ist x${supN(n)} negativ: Wert ${POSNEG[wneg]}.`),
      ]),
    step("Was passiert nahe der y-Achse?", [mathC(eqTex(name, a, -n)), fm([`x \\to 0^{+}: \\quad ${name}(x) \\to `, limSel(lim.zeroPlus, { 0: ZERO_MSG, [lim.zeroPlus === 2 ? 1 : 2]: "Prüfe das Vorzeichen der Werte für kleine positive x." })]), fm([`x \\to 0^{-}: \\quad ${name}(x) \\to `, limSel(lim.zeroMinus, { 0: ZERO_MSG, [lim.zeroMinus === 2 ? 1 : 2]: "Prüfe das Vorzeichen der Werte für kleine negative x." })])],
      "Der Betrag der Werte wird sehr groß. Welches Vorzeichen haben sie auf jeder Seite?", `rechts ${LIM[lim.zeroPlus]}, links ${LIM[lim.zeroMinus]}`, [
        wl("Betrag", "Durch sehr kleine Zahlen teilen: Der Betrag der Werte wird beliebig groß."),
        wl("Vorzeichen", `Rechts ${POSNEG[wpos]}, links ${POSNEG[wneg]}: rechts ${LIM[lim.zeroPlus]}, links ${LIM[lim.zeroMinus]}.`),
      ]),
    step("Bestimme die Wertemenge.", [mathC(eqTex(name, a, -n)), choice(rng, WOPT[wantW], WOPT.filter((_, i) => i !== wantW), Object.fromEntries(Object.entries(wMsgs).filter(([k]) => k !== WOPT[wantW])))],
      "Welche Vorzeichen kommen vor? Wird der Wert 0 jemals angenommen?", n % 2 === 1 ? "W = ℝ ∖ {0}" : a > 0 ? "ℝ⁺" : "ℝ⁻", [
        wl("Vorzeichen", n % 2 === 1 ? "Links und rechts haben die Werte verschiedene Vorzeichen: positive und negative Werte kommen vor." : `Alle Werte haben dasselbe Vorzeichen (${a > 0 ? "positiv" : "negativ"}).`),
        wl("Null", "a : xⁿ ist nie 0, also gehört 0 nicht zur Wertemenge."),
      ]),
  ] };
}


// hyperbel-graph-zuordnen ---------------------------------------------------

/** Gestalt einer Potenzfunktion a·xⁿ (n auch negativ) in Worten */
function gestaltH(g: GF): string {
  if (g.n > 0) return gestalt(g);
  return g.n % 2 !== 0 ? (g.a > 0 ? "zwei Äste im 1. und 3. Quadranten" : "zwei Äste im 2. und 4. Quadranten") : (g.a > 0 ? "zwei Äste oberhalb der x-Achse (1. und 2. Quadrant)" : "zwei Äste unterhalb der x-Achse (3. und 4. Quadrant)");
}
function whyDiffH(f: GF, g: GF): string {
  if (f.a > 0 !== g.a > 0) return "Verlaufen die Äste oberhalb oder unterhalb der x-Achse? Das Vorzeichen von a entscheidet.";
  if (f.n % 2 !== g.n % 2) return f.n % 2 === 0 ? "Bei geradem Exponenten liegen beide Äste auf derselben Seite der x-Achse." : "Bei ungeradem Exponenten liegen die beiden Äste auf verschiedenen Seiten der x-Achse (Quadranten 1 und 3 bzw. 2 und 4).";
  if (f.n !== g.n) return "Vergleiche, wie schnell die Äste sich den Achsen nähern: Bei x = 2 sind die Werte von x⁻¹ und x⁻³ verschieden.";
  return `Vergleiche die Werte bei x = 1: Dort ist der Funktionswert ${tn(f.a)}.`;
}

function hypZuordnen(level: Level, rng: Rng): Draft {
  const win = { xMin: -4, xMax: 4, yMin: -5, yMax: 5 };
  let fs: GF[];
  if (level === 1) fs = [{ a: 1, n: -1 }, { a: -1, n: -1 }, { a: 1, n: -2 }, { a: -1, n: -2 }];
  else if (level === 2) {
    const n = pick(rng, [-1, -3]);
    fs = sample(rng, [1, -1, 2, 0.5, -2, -0.5].map((a) => ({ a, n })), 4);
    if (!fs.some((g) => g.a === 1 || g.a === -1)) fs[0] = { a: 1, n };
  } else {
    const n = -3;
    fs = [...sample(rng, [1, 2, 0.5, -1, -2].map((a) => ({ a, n })), 3), pick(rng, [{ a: -1, n: -2 }, { a: 1, n: -2 }, { a: 2, n: -2 }])];
  }
  fs = shuffle(rng, fs);
  const leftOut = randInt(rng, 0, 3);
  const asked = fs.map((_, i) => i).filter((i) => i !== leftOut);
  const names = shuffle(rng, FN);
  const cardPos = shuffle(rng, [0, 1, 2, 3]);
  const cards: Content[] = [];
  fs.forEach((g, i) => { cards[cardPos[i]] = card(powGraphs(g.a, g.n, win), {}, win); });
  const left = asked.map((i, k) => $(eqTex(names[k], fs[i].a, fs[i].n)));
  const answer = asked.map((i) => cardPos[i]);
  const mistakes = asked.flatMap((i, li) => fs.map((g, j) => (j === i ? null : { left: li, right: cardPos[j], message: whyDiffH(fs[i], g) })).filter((x): x is { left: number; right: number; message: string } => !!x));
  const steps = [step("Ordne jeder Funktionsgleichung ihren Graphen zu.", [{ t: "match", left, right: LETTERS.slice(0, 4), answer, rightCards: cards, mistakes }],
    level === 1 ? "In welchen Quadranten liegen die Äste? Liegen beide Äste auf derselben Seite der x-Achse?" : level === 2 ? "Welchen y-Wert hat der Graph bei x = 1? In welchen Quadranten liegen die Äste?" : "Welchen y-Wert hat der Graph bei x = 1? Wie schnell nähert er sich den Achsen?",
    asked.map((i, k) => `${names[k]} → ${LETTERS[cardPos[i]]}`).join(", "),
    asked.map((i, k) => wl(`${names[k]}(x) = ${powTxt(fs[i].a, fs[i].n)}`, `${gestaltH(fs[i])}${Math.abs(fs[i].a) !== 1 ? `, Wert bei x = 1 ist ${tn(fs[i].a)}` : ""} → Graph ${LETTERS[cardPos[i]]}.`)))];
  if (level === 3) {
    const cands = asked.map((i, k) => ({ i, k })).filter(({ i }) => fs[i].n === -3);
    const { i, k } = pick(rng, cands);
    const letter = LETTERS[cardPos[i]];
    steps.push(step(`Lies am Graphen ${letter} den Funktionswert bei x = 1 ab.`, [text(`Graph ${letter}: y = `, num(fs[i].a, { tolerance: 0.25, width: 4 }), ` bei x = 1`)],
      "Suche auf dem Graphen den Punkt über x = 1 und lies seine Höhe ab.", `${names[k]}(1) = ${tn(fs[i].a)}`, [
        wl("Ablesen", `Bei x = 1 liegt der Graph ${letter} auf der Höhe ${tn(fs[i].a)}.`),
        wl("Kontrolle", `${names[k]}(1) = ${tn(fs[i].a)} · 1⁻³ = ${tn(fs[i].a)}.`),
      ]));
  }
  return { steps };
}

// hyperbel-faktor-bestimmen ---------------------------------------------------

const GRIDPTS: [number, number, number, number][] = [[8, 3, 1, 2], [4, 2, 1, 2], [6, 1, 1, 2], [6, 1, 2, 3], [12, 1, 2, 6], [-8, 3, 1, 2], [-4, 2, 1, 2], [-6, 1, 1, 2], [6, 1, 1, 3], [-12, 1, 2, 6], [2, 2, 1, 2]];

function hypFaktor(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const aFeld = (a: number, n: number, x0: number, y0: number, row = 2) => {
    const xn = r6(x0 ** n);
    return num(a, { width: 4, mistakes: mks(a, [
      Math.abs(xn) !== 1 ? mk(r6(y0 / xn), `Es gilt a : ${tp(xn)} = ${vt0(y0)}: Multipliziere mit ${tp(xn)}, statt zu teilen.`, "Aus a : xⁿ = y folgt a = y · xⁿ.", "hypfak.geteilt", { row, short: "Mit xⁿ multiplizieren, nicht teilen." }) : null,
      Math.abs(xn) !== 1 && Math.abs(x0) !== 1 ? mk(r6(y0 * x0), "Die ganze Potenz xⁿ muss eingesetzt werden, nicht nur x.", "Bei a · x⁻ⁿ steht im Nenner die Potenz xⁿ.", "hypfak.nur-x", { row, short: "Die ganze Potenz xⁿ einsetzen." }) : null,
      mk(-a, "Prüfe das Vorzeichen: Welches Vorzeichen hat xⁿ, welches y?", "Das Vorzeichen von a ergibt sich aus dem Vorzeichen von y und von xⁿ.", "hypfak.vorzeichen", { row, short: "Vorzeichen von y und xⁿ verrechnen." }),
      mk(y0, "Das ist der y-Wert des Punktes – a bekommst du durch Multiplizieren mit xⁿ.", "a : xⁿ = y.", "hypfak.y-statt-a", { row, short: "y noch mit xⁿ multiplizieren." }),
    ]) });
  };
  const eqStep = (a: number, n: number, x0: number, y0: number) => step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4 }), ` \\cdot x^{${-n}}`])], "Setze a ein.",
    `${name}(x) = ${powTxt(a, -n)}`, [wl("Ergebnis", `${name}(x) = ${powTxt(a, -n)}`), wl("Probe", `${name}(${tn(x0)}) = ${tn(a)} : ${tp(r6(x0 ** n))} = ${vt0(y0)} ✓`)]);
  if (level < 3) {
    const { a, n, x0 } = retry(() => {
      const n = level === 1 ? randInt(rng, 1, 2) : randInt(rng, 1, 4);
      const a = level === 1 ? pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12]) : pick(rng, [1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, 12, 0.5, -0.5]);
      const x0 = level === 1 ? pick(rng, [1, 2, 3, 4, 5]) : pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 0.5]);
      const q = powVal(a, -n, x0);
      return Math.abs(x0) === 1 && (Math.abs(a) === 1 || level === 1) ? null : q.d <= 27 && Math.abs(val(q)) <= 60 && !(Math.abs(x0) === 0.5 && n > 3) ? { a, n, x0 } : null;
    });
    const y0 = val(powVal(a, -n, x0));
    const xn = r6(x0 ** n);
    return {
      intro: [mathC(`${name}(x) = a \\cdot x^{${-n}} \\text{ geht durch } P\\left(${texNum(x0)} \\mid ${vTex(y0)}\\right)`)],
      steps: [
        step("Bestimme a.", [text(`Aus $a \\cdot \\left(${texNum(x0)}\\right)^{${-n}} = ${vTex(y0)}$ folgt a : `, num(xn, { width: 4, mistakes: mks(xn, [
          Math.abs(x0) !== 1 ? mk(x0, `Im Nenner steht die ganze Potenz ${tp(x0)}${supN(n)}, nicht nur ${tn(x0)}.`, "x⁻ⁿ = 1 : xⁿ – der Exponent bleibt.", "hypfak.nur-x", { row: 1, short: "Die ganze Potenz xⁿ einsetzen." }) : null,
          mk(r6(x0 * n), "Potenzieren heißt: mehrfach mit sich selbst multiplizieren, nicht mal n.", "xⁿ bedeutet n Faktoren x.", "hypfak.mal-n", { row: 1, short: `${n} Faktoren ${tn(x0)} multiplizieren.` }),
          x0 < 0 ? mk(-xn, n % 2 === 0 ? "Bei geradem Exponenten ist die Potenz einer negativen Zahl positiv." : "Bei ungeradem Exponenten ist die Potenz einer negativen Zahl negativ.", "Das Vorzeichen folgt aus dem Exponenten.", "hypfak.vorzeichen-potenz", { row: 1, short: "Vorzeichen aus dem Exponenten." }) : null,
        ]) }), ` = ${vt0(y0)}, also a = `, aFeld(a, n, x0, y0))], "Schreibe x⁻ⁿ als Bruch mit der Potenz im Nenner. Mit welcher Zahl musst du multiplizieren, um a allein zu erhalten?", `a = ${vt0(y0)} · ${tp(xn)} = ${tn(a)}`, [
          wl("Als Bruch", `a · ${tp(x0)}${supN(-n)} = a : ${tp(x0)}${supN(n)}`),
          wl("Potenz", `${tp(x0)}${supN(n)} = ${tn(xn)}`),
          wl("Umstellen", `a = ${vt0(y0)} · ${tp(xn)} = ${tn(a)}`),
        ]),
        eqStep(a, n, x0, y0),
      ],
    };
  }
  // Stufe 3: zwei Punkte
  const fromGraph = coin(rng, 0.35);
  let a: number, n: number, xa: number, xb: number;
  if (fromGraph) [a, n, xa, xb] = pick(rng, GRIDPTS);
  else ({ a, n, xa, xb } = retry(() => {
    const n = randInt(rng, 1, 4);
    const a = pick(rng, [1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, 12, -8, 16]);
    const [xa, xb] = pick(rng, [[1, 2], [1, 4], [2, 4], [-1, 2], [-1, 4], [-2, 4], [1, 5], [2, 10], [1, 3], [-1, 3], [3, 1]] as [number, number][]);
    const qa = powVal(a, -n, xa), qb = powVal(a, -n, xb);
    const ok = (q: Q) => q.d <= 16 && Math.abs(val(q)) <= 60 && Math.abs(val(q)) >= 0.05;
    return ok(qa) && ok(qb) && Math.abs(xb / xa) ** n <= 32 ? { a, n, xa, xb } : null;
  }));
  const qa = powVal(a, -n, xa), qb = powVal(a, -n, xb);
  const ya = val(qa), yb = val(qb);
  const r = xb / xa;
  const quotQ = qDiv(qb, qa);
  const quot = val(quotQ);
  const stepsAll: Step[] = [];
  const headIntro: Content[] = [];
  const readA = num(ya, { tolerance: 0.25, width: 4 }), readB = num(yb, { tolerance: 0.25, width: 4 });
  if (fromGraph) {
    const win = { xMin: -4, xMax: Math.max(4, xb + 1), yMin: -10, yMax: 10 };
    headIntro.push(text(`Der Graph gehört zu einer Funktion $${name}(x) = a \\cdot x^{-n}$. Die Punkte A und B liegen darauf.`));
    headIntro.push(coord(win, { graphs: powGraphs(a, -n, win), points: [{ at: [xa, ya], label: "A" }, { at: [xb, yb], label: "B" }] }));
    stepsAll.push(step("Lies die y-Koordinaten von A und B ab.", [text(`A(${tn(xa)} | `, readA, `), B(${tn(xb)} | `, readB, ")")], "Suche über der x-Stelle den markierten Punkt und lies seine Höhe ab.", `A(${tn(xa)} | ${tn(ya)}), B(${tn(xb)} | ${tn(yb)})`, [
      wl("Ablesen A", `Über x = ${tn(xa)} liegt A auf der Höhe ${tn(ya)}.`),
      wl("Ablesen B", `Über x = ${tn(xb)} liegt B auf der Höhe ${tn(yb)}.`),
    ]));
  } else headIntro.push(text(`Die Funktion $${name}(x) = a \\cdot x^{-n}$ geht durch $A\\left(${texNum(xa)} \\mid ${vTex(ya)}\\right)$ und $B\\left(${texNum(xb)} \\mid ${vTex(yb)}\\right)$.`));
  const invQ = qDiv(Q(1), quotQ);
  stepsAll.push(
    step("Bestimme den Quotienten der y-Werte und daraus n.", [text(`${vt0(yb)} : ${tp(ya)} = `, valueInline(quotQ, mks(quot, [
      mk(r6(ya / yb), "Teile den y-Wert von B durch den y-Wert von A.", "Der Quotient yB : yA ergibt (xB : xA)⁻ⁿ – die andere Reihenfolge ergibt den Kehrwert.", "hypfak.kehrwert", { row: 1, short: "yB : yA, nicht yA : yB." }),
      mk(r6(yb - ya), "Gefragt ist der Quotient, nicht die Differenz.", "Beim Teilen fällt a heraus; beim Subtrahieren nicht.", "hypfak.differenz", { row: 1, short: "Quotient statt Differenz." }),
    ])), `. Die x-Werte haben den Quotienten ${tn(xb)} : ${tp(xa)} = ${tn(r)}; es gilt ${tp(r)}⁻ⁿ = dieser Quotient, also n = `, num(n, { width: 2, mistakes: mks(n, [
      mk(-n, "Hier wird nach n gefragt, das Minus steht schon im Term x⁻ⁿ.", "Der Exponent ist −n; n selbst ist positiv.", "hypfak.n-vorzeichen", { row: 2, short: "n ist positiv, das Minus steckt im Term." }),
      mk(r6(1 / quot), "Das ist der Kehrwert – gesucht ist die Hochzahl.", "Welche Hochzahl macht aus r hoch n den Kehrwert des Quotienten?", "hypfak.potenz-statt-n", { row: 2, short: "Die Hochzahl n ausprobieren." }),
    ]) }))], "Durch welche Rechnung verschwindet a? Der Kehrwert des Quotienten ist eine Potenz von r – probiere aus.", `${vt0(yb)} : ${tp(ya)} = ${vt0(quot)}; ${tp(r)}${supN(n)} = ${vt0(val(invQ))}, also n = ${n}`, [
      wl("Gleichungen", `A: a · ${tp(xa)}⁻ⁿ = ${vt0(ya)} und B: a · ${tp(xb)}⁻ⁿ = ${vt0(yb)}`),
      wl("Quotient", `${vt0(yb)} : ${tp(ya)} = ${vt0(quot)}; dabei kürzt sich a weg.`),
      wl("Ausprobieren", `${tp(r)}${supN(n)} = ${tn(r ** n)}, der Kehrwert davon ist ${vt0(quot)} → n = ${n}.`),
    ]),
    step("Bestimme a.", [text(`Setze A ein: a : ${tp(r6(xa ** n))} = ${vt0(ya)}, also a = `, aFeld(a, n, xa, ya, 1))], "Setze n und einen Punkt in a : xⁿ ein und löse nach a.", `a = ${vt0(ya)} · ${tp(r6(xa ** n))} = ${tn(a)}`, [
      wl("Potenz", `${tp(xa)}${supN(n)} = ${tn(r6(xa ** n))}`),
      wl("Umstellen", `a = ${vt0(ya)} · ${tp(r6(xa ** n))} = ${tn(a)}`),
    ]),
    eqStep(a, n, xb, yb),
  );
  return { intro: headIntro, steps: stepsAll };
}
/** Zahl als Text, Bruch wenn nötig (für Lösungswege) */
const vt0 = (v: number) => valTxt(v);

// potfkt-sachkontext ---------------------------------------------------------

interface Sach { key: string; subject: string; change: string; tex: string; n: number; word: (k: number) => string; ks: number[] }
const scaleWord = (what: string) => (k: number) => (k === 0.5 ? `${what} wird halbiert.` : k === 2 ? `${what} wird verdoppelt.` : k === 3 ? `${what} wird verdreifacht.` : k === 4 ? `${what} wird vervierfacht.` : `${what} wird auf das ${k === 5 ? "Fünffache" : k === 10 ? "Zehnfache" : tn(k) + "-Fache"} vergrößert.`);
const SACH1: Sach[] = [
  { key: "würfel-volumen", subject: "Das Volumen", change: "Die Kantenlänge eines Würfels", tex: "V = k^{3}", n: 3, word: scaleWord("Die Kantenlänge eines Würfels"), ks: [2, 3, 4, 5, 0.5] },
  { key: "würfel-oberfläche", subject: "Die Oberfläche", change: "Die Kantenlänge eines Würfels", tex: "A = 6k^{2}", n: 2, word: scaleWord("Die Kantenlänge eines Würfels"), ks: [2, 3, 4, 5, 0.5] },
  { key: "quadrat-fläche", subject: "Der Flächeninhalt", change: "Die Seitenlänge eines Quadrats", tex: "A = a^{2}", n: 2, word: scaleWord("Die Seitenlänge eines Quadrats"), ks: [2, 3, 4, 5, 0.5] },
  { key: "würfel-kanten", subject: "Die Summe aller Kantenlängen", change: "Die Kantenlänge eines Würfels", tex: "s = 12k", n: 1, word: scaleWord("Die Kantenlänge eines Würfels"), ks: [2, 3, 4, 5, 0.5] },
  { key: "quader-grundfläche", subject: "Das Volumen", change: "Die Grundkante eines Quaders mit quadratischer Grundfläche (Höhe 5 cm)", tex: "V = 5a^{2}", n: 2, word: scaleWord("Die Grundkante eines Quaders mit quadratischer Grundfläche (Höhe bleibt)"), ks: [2, 3, 4, 0.5] },
  { key: "quadrat-umfang", subject: "Der Umfang", change: "Die Seitenlänge eines Quadrats", tex: "U = 4a", n: 1, word: scaleWord("Die Seitenlänge eines Quadrats"), ks: [2, 3, 4, 5, 0.5] },
  { key: "zylinder-volumen", subject: "Das Volumen", change: "Der Radius einer zylindrischen Dose (Höhe 4 cm)", tex: "V = 4\\pi \\cdot r^{2}", n: 2, word: scaleWord("Der Radius einer zylindrischen Dose (Höhe bleibt)"), ks: [2, 3, 4, 0.5] },
];
const SACH2: Sach[] = [
  { key: "fahrzeit", subject: "Die Fahrzeit", change: "", tex: "t = 120 \\cdot v^{-1}", n: -1, word: scaleWord("Die Geschwindigkeit bei einer Strecke von 120 km"), ks: [2, 3, 4, 5, 10] },
  { key: "kreisfläche", subject: "Der Flächeninhalt", change: "", tex: "A = \\pi \\cdot r^{2}", n: 2, word: scaleWord("Der Radius eines Kreises"), ks: [2, 3, 4, 5, 10] },
  { key: "fallstrecke", subject: "Die Fallstrecke", change: "", tex: "s = 5 \\cdot t^{2}", n: 2, word: scaleWord("Die Fallzeit"), ks: [2, 3, 4, 0.5] },
  { key: "stromstärke", subject: "Die Stromstärke", change: "", tex: "I = 12 \\cdot R^{-1}", n: -1, word: scaleWord("Der Widerstand bei 12 V Spannung"), ks: [2, 3, 4, 5, 10] },
  { key: "beleuchtung", subject: "Die Beleuchtungsstärke", change: "", tex: "E = 80 \\cdot r^{-2}", n: -2, word: scaleWord("Der Abstand zur Lampe"), ks: [2, 3, 4, 5, 10, 0.5] },
  { key: "helfer", subject: "Die Arbeitszeit", change: "", tex: "t = 60 \\cdot h^{-1}", n: -1, word: scaleWord("Die Zahl der Helfer bei einer festen Aufgabe"), ks: [2, 3, 4, 5, 10] },
  { key: "stoppweg", subject: "Der Bremsweg", change: "", tex: "s = 0{,}01 \\cdot v^{2}", n: 2, word: scaleWord("Die Geschwindigkeit eines Fahrzeugs"), ks: [2, 3, 4, 0.5] },
];
const SACH3: Sach[] = [
  { key: "gravitation", subject: "Die Anziehungskraft", change: "", tex: "F = c \\cdot r^{-2}", n: -2, word: scaleWord("Der Abstand zweier Körper"), ks: [2, 3, 4, 5, 10, 0.5] },
  { key: "licht", subject: "Die Lichtintensität", change: "", tex: "I = c \\cdot r^{-2}", n: -2, word: scaleWord("Der Abstand zur Lichtquelle"), ks: [2, 3, 4, 5, 10, 0.5] },
  { key: "schall", subject: "Die Schallintensität", change: "", tex: "I = c \\cdot r^{-2}", n: -2, word: scaleWord("Der Abstand zur Schallquelle"), ks: [2, 3, 4, 5, 10, 0.5] },
  { key: "kugel-volumen", subject: "Das Volumen", change: "", tex: "V = \\frac{4}{3}\\pi \\cdot r^{3}", n: 3, word: scaleWord("Der Radius einer Kugel"), ks: [2, 3, 4, 0.5] },
  { key: "rohr", subject: "Die Durchflussmenge", change: "", tex: "Q = c \\cdot d^{4}", n: 4, word: scaleWord("Der Rohrdurchmesser"), ks: [2, 3, 0.5] },
];
const EXP_OPTS = [-3, -2, -1, 1, 2, 3, 4];

function sachFaktor(level: Level, rng: Rng, list: Sach[]): Draft {
  const s = pick(rng, list);
  const k = pick(rng, s.ks);
  const n = s.n;
  const factorQ = qPow(dq(k), n);
  const factor = val(factorQ);
  const opts = sample(rng, (level === 1 ? [1, 2, 3, 4] : EXP_OPTS).filter((e) => e !== n), 2);
  const optTexts = [n, ...opts].map((e) => `Potenzfunktion mit n = ${tn(e)}`);
  const rightOpt = optTexts[0];
  const msg = (e: number): string => (Math.sign(e) !== Math.sign(n) ? "Prüfe das Vorzeichen des Exponenten: Wird die Größe größer oder kleiner, wenn die andere Größe wächst?" : Math.abs(e) > Math.abs(n) ? "Der Exponent ist dem Betrag nach zu groß: Prüfe, wie oft die Größe in die Formel eingeht." : "Der Exponent ist dem Betrag nach zu klein: Prüfe, wie oft die Größe in die Formel eingeht.");
  const choiceNode = choice(rng, rightOpt, optTexts.slice(1), Object.fromEntries(optTexts.slice(1).map((t, i) => [t, msg(opts[i])])));
  const steps = [
    step("Welche Potenzfunktion beschreibt den Zusammenhang?", [mathC(s.tex), choiceNode], "In welcher Potenz kommt die veränderte Größe in der Formel vor?", `Exponent ${tn(n)}`, [
      wl("Formel lesen", `In ${$(s.tex)} steht die veränderte Größe mit dem Exponenten ${tn(n)}.`),
      wl("Ergebnis", `Potenzfunktion mit n = ${tn(n)}.`),
    ]),
    step("Bestimme, wie sich die Größe ändert.", [text(`${s.word(k)} ${s.subject} wird `, valueInline(factorQ, mks(factor, [
      mk(r6(k * n), "Der Faktor wird nicht mit dem Exponenten multipliziert, sondern mit dem Exponenten potenziert.", `Bei ${k === 0.5 ? "0,5" : tn(k)} als Faktor kommt ${k === 0.5 ? "0,5" : tn(k)}${supN(n)} heraus.`, "sach.mal-exponent", { row: 2, short: "Den Faktor mit dem Exponenten potenzieren." }),
      mk(k, "Die Größe geht mit dem Exponenten der Formel ein – der einfache Faktor reicht nicht.", "Die Änderung wirkt mit dem Exponenten n: Der Faktor wird mit n potenziert.", "sach.nur-faktor", { row: 1, short: "Der Faktor wird potenziert, nicht einfach übernommen." }),
      mk(r6(k ** -n), "Prüfe, ob die Größe größer oder kleiner wird, wenn die andere wächst.", "Das Vorzeichen des Exponenten entscheidet, ob der Faktor oder sein Kehrwert gilt.", "sach.kehrwert", { row: 2, short: "Das Vorzeichen des Exponenten beachten." }),
    ])), " mal so groß.")],
    `Setze für die Größe den k-fachen Wert ein: Wie ändert sich ${$(s.tex)}?`, `${tn(k)}${supN(n)} = ${valTxt(factor)}`, [
      wl("Einsetzen", `Statt der Größe steht ${tn(k)}-mal die Größe: (${tn(k)} · x)${supN(n)}.`),
      wl("Herausziehen", `(${tn(k)} · x)${supN(n)} = ${tn(k)}${supN(n)} · x${supN(n)}`),
      wl("Faktor", `${tn(k)}${supN(n)} = ${valTxt(factor)}`),
    ]),
  ];
  return ctx(`sach: ${s.key}`, { steps });
}

const YESNO = [
  { key: "fahrzeit", text: "Zeit für 120 km in Abhängigkeit von der Geschwindigkeit v", yes: true, reason: "Die Zeit ist 120 geteilt durch v, also 120 · v⁻¹ – eine Potenz mit festem Exponenten." },
  { key: "äpfel", text: "Preis für k kg Äpfel bei 2,40 € je Kilogramm", yes: true, reason: "Der Preis ist 2,4 · k, also eine Potenz mit Exponent 1." },
  { key: "riesenrad", text: "Höhe einer Gondel am Riesenrad in Abhängigkeit von der Zeit", yes: false, reason: "Die Höhe steigt und fällt abwechselnd, es gibt keinen festen Exponenten." },
  { key: "zinsen", text: "Kontostand nach t Jahren bei 3 % Zinsen", yes: false, reason: "Die Zeit steht im Exponenten, nicht in der Basis." },
  { key: "quadrat", text: "Flächeninhalt eines Quadrats in Abhängigkeit von der Seitenlänge", yes: true, reason: "Der Flächeninhalt ist a · a = a², eine Potenz mit Exponent 2." },
  { key: "bakterien", text: "Anzahl der Bakterien, wenn sich die Zahl jede Stunde verdoppelt", yes: false, reason: "Die Zeit steht im Exponenten, nicht in der Basis." },
  { key: "kugel", text: "Volumen einer Kugel in Abhängigkeit vom Radius", yes: true, reason: "Das Volumen ist 4/3 · π · r³, eine Potenz mit Exponent 3." },
  { key: "strom", text: "Stromstärke bei 12 V in Abhängigkeit vom Widerstand", yes: true, reason: "Die Stromstärke ist 12 geteilt durch R, also 12 · R⁻¹." },
];

const WRONGS: Record<string, string[]> = {
  fahrzeit: ["Wenn v größer wird, wird die Zeit größer, also ist der Zusammenhang proportional.", "Die Zeit steht im Exponenten, weil sie von v abhängt.", "Es gibt keinen festen Exponenten, weil sich die Zeit ändert."],
  "äpfel": ["Der Preis wächst immer schneller, also steht k im Exponenten.", "Der Preis ist k geteilt durch 2,40, also eine Potenz mit Exponent −1.", "Der Preis hängt nicht von k ab, also gibt es keinen Exponenten."],
  riesenrad: ["Die Höhe ist proportional zur Zeit, also eine Potenz mit Exponent 1.", "Die Höhe ist t², weil das Rad rund ist.", "Die Zeit steht im Exponenten, weil sich das Rad immer weiter dreht."],
  zinsen: ["Der Kontostand wächst wie t², also eine Potenz mit Exponent 2.", "Der Kontostand wächst jedes Jahr um denselben Betrag, also ist er linear.", "Es gibt keinen Exponenten, weil die Zinsen prozentual sind."],
  quadrat: ["Der Flächeninhalt ist 4 · a, also eine Potenz mit Exponent 1.", "Der Flächeninhalt wächst gleich schnell wie die Seite, also linear.", "Der Flächeninhalt hat keinen festen Exponenten, weil a verschieden sein kann."],
  bakterien: ["Die Anzahl wächst wie t², also eine Potenz mit Exponent 2.", "Die Anzahl ist 2 · t, also eine Potenz mit Exponent 1.", "Es gibt einen festen Exponenten, nämlich 2."],
  kugel: ["Das Volumen ist 4/3 · π · r², eine Potenz mit Exponent 2.", "Das Volumen wächst gleich schnell wie der Radius, also linear.", "Der Radius steht im Exponenten, weil die Kugel rund ist."],
  strom: ["Die Stromstärke ist 12 · R, also eine Potenz mit Exponent 1.", "Die Stromstärke ist 12 hoch R, also steht R im Exponenten.", "Die Stromstärke hängt nicht vom Widerstand ab."],
};
function sachEntscheiden(rng: Rng): Draft {
  const s = pick(rng, YESNO);
  const wrong = sample(rng, WRONGS[s.key], 3);
  const node = choice(rng, s.reason, wrong, Object.fromEntries(wrong.map((w) => [w, "Prüfe die Begründung an der Formel: Steht die Größe in der Basis mit festem Exponenten oder anders?"])));
  return ctx(`sach: ${s.key}`, { steps: [
    step("Ist der Zusammenhang eine Potenzfunktion?", [text(`${s.text}.`), choice(rng, s.yes ? "ja, eine Potenzfunktion" : "nein, keine Potenzfunktion", [s.yes ? "nein, keine Potenzfunktion" : "ja, eine Potenzfunktion"], { [s.yes ? "nein, keine Potenzfunktion" : "ja, eine Potenzfunktion"]: s.yes ? "Schreibe den Zusammenhang als Formel: Steht die veränderliche Größe in der Basis mit festem Exponenten?" : "Prüfe, ob die veränderliche Größe im Exponenten oder in einer Wellenbewegung steckt." })],
      "Kannst du den Zusammenhang als a · xⁿ mit festem Exponenten n schreiben?", s.yes ? "ja" : "nein", [
        wl("Formel", s.yes ? "Der Zusammenhang lässt sich als a · xⁿ schreiben." : "Der Zusammenhang lässt sich nicht als a · xⁿ mit festem n schreiben."),
        wl("Ergebnis", s.yes ? "Potenzfunktion." : "Keine Potenzfunktion."),
      ]),
    step("Begründe.", [node], "Welche Begründung passt zur Formel des Zusammenhangs?", s.reason, [wl("Begründung", s.reason), wl("Kontrolle", "Die anderen Sätze ziehen falsche Schlüsse.")]),
  ] });
}

function sachkontext(level: Level, rng: Rng): Draft {
  if (level === 1) return sachFaktor(level, rng, SACH1);
  if (level === 2) return sachFaktor(level, rng, SACH2);
  return coin(rng) ? sachFaktor(level, rng, SACH3) : sachEntscheiden(rng);
}


// ===========================================================================
// 2.1 Funktionen

// fktsprache-symbole-uebersetzen ---------------------------------------------

interface Sprach { key: string; text: (n: string, a: number, b: number) => string; tex: (n: string, a: number, b: number) => string; why: string }
const tx = (v: number) => texNum(v);
const SPR1: Sprach[] = [
  { key: "wert", text: (n, a, b) => `Der Funktionswert von ${n} an der Stelle ${tn(a)} ist ${tn(b)}.`, tex: (n, a, b) => `${n}(${tx(a)}) = ${tx(b)}`, why: "In der Klammer steht die Stelle (x-Wert), hinter dem Gleichheitszeichen der Funktionswert (y-Wert)." },
  { key: "y-achse", text: (n, _a, b) => `Der Graph von ${n} schneidet die y-Achse bei ${tn(b)}.`, tex: (n, _a, b) => `${n}(0) = ${tx(b)}`, why: "Die y-Achse liegt bei x = 0: In der Klammer steht 0, hinter dem Gleichheitszeichen der y-Wert." },
  { key: "nullstelle", text: (n, a) => `${tn(a)} ist eine Nullstelle von ${n}.`, tex: (n, a) => `${n}(${tx(a)}) = 0`, why: "Bei einer Nullstelle ist der Funktionswert 0." },
  { key: "oberhalb", text: (n, a) => `Der Graph von ${n} liegt bei x = ${tn(a)} oberhalb der x-Achse.`, tex: (n, a) => `${n}(${tx(a)}) > 0`, why: "Oberhalb der x-Achse heißt: Der Funktionswert ist größer als 0." },
  { key: "unterhalb", text: (n, a) => `Der Graph von ${n} liegt bei x = ${tn(a)} unterhalb der x-Achse.`, tex: (n, a) => `${n}(${tx(a)}) < 0`, why: "Unterhalb der x-Achse heißt: Der Funktionswert ist kleiner als 0." },
];
const SPR2: Sprach[] = [
  { key: "def-ohne", text: (n, a) => `Für ${n} darf man alle Zahlen außer ${tn(a)} einsetzen.`, tex: (n, a) => `D_{${n}} = \\mathbb{R} \\setminus \\left\\{${tx(a)}\\right\\}`, why: "Die Definitionsmenge D enthält alle erlaubten Zahlen; „außer a“ wird mit ℝ ∖ {a} geschrieben." },
  { key: "schnitt", text: (n, a) => `Die Graphen von ${n} und g schneiden sich bei x = ${tn(a)}.`, tex: (n, a) => `${n}(${tx(a)}) = g(${tx(a)})`, why: "Schnittpunkt heißt: An dieser Stelle haben beide Funktionen denselben Wert." },
  { key: "unter", text: (n, a) => `Bei x = ${tn(a)} liegt der Graph von ${n} unterhalb des Graphen von g.`, tex: (n, a) => `${n}(${tx(a)}) < g(${tx(a)})`, why: "Unterhalb heißt: Der y-Wert der ersten Funktion ist kleiner als der der zweiten." },
  { key: "ober", text: (n, a) => `Bei x = ${tn(a)} liegt der Graph von ${n} oberhalb des Graphen von g.`, tex: (n, a) => `${n}(${tx(a)}) > g(${tx(a)})`, why: "Oberhalb heißt: Der y-Wert der ersten Funktion ist größer als der der zweiten." },
  { key: "def-ab", text: (n, a) => `Für ${n} darf man jede Zahl ab ${tn(a)} (einschließlich) einsetzen.`, tex: (n, a) => `D_{${n}} = \\left\\{x \\mid x \\ge ${tx(a)}\\right\\}`, why: "„Ab a einschließlich“ heißt x ≥ a: Die Zahl a selbst ist erlaubt." },
];

function sprache(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const pool = level === 1 ? SPR1 : SPR2;
    const n = level === 2 ? pick(rng, ["f", "h", "k"]) : pick(rng, FN);
    const chosen = sample(rng, pool, 3);
    const rest = pool.filter((p) => !chosen.includes(p));
    const a = sample(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 3), b = sample(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 3);
    const pairs = chosen.map((c, i) => ({ c, a: a[i], b: b[i] }));
    // Ablenker: nicht gewählte Aussage bzw. vertauschte Stelle/Wert
    let distractor: { tex: string; msg: string };
    if (level === 1) {
      const p0 = pairs.find((p) => p.c.key === "wert");
      if (p0 && coin(rng)) distractor = { tex: `${n}(${tx(p0.b)}) = ${tx(p0.a)}`, msg: "Hier sind Stelle und Wert vertauscht: In der Klammer steht die Stelle." };
      else { const r = pick(rng, rest); distractor = { tex: r.tex(n, a[0], b[0]), msg: r.why }; }
    } else { const r = pick(rng, rest); distractor = { tex: r.tex(n, a[0], b[0]), msg: r.why }; }
    const texts = [...pairs.map((p) => `$${p.c.tex(n, p.a, p.b)}$`), `$${distractor.tex}$`];
    if (new Set(texts).size !== 4) return sprache(level, rng);
    const order = shuffle(rng, [0, 1, 2, 3]);
    const right = order.map((i) => texts[i]);
    const answer = pairs.map((_, i) => order.indexOf(i));
    const left = pairs.map((p) => p.c.text(n, p.a, p.b));
    const mistakes = pairs.flatMap((p, li) => right.map((_, rj) => (rj === answer[li] ? null : { left: li, right: rj, message: order[rj] === 3 ? distractor.msg : p.c.why })).filter((x): x is NonNullable<typeof x> => !!x));
    return { steps: [
      step("Ordne jedem Satz die passende Schreibweise zu.", [{ t: "match", left, right, answer, mistakes }],
        level === 1 ? "Welche Zahl ist die Stelle (x), welche der Funktionswert (y)?" : "Was bedeutet das Zeichen <, >, = zwischen den beiden Funktionswerten? Was gehört zur Definitionsmenge?",
        pairs.map((_, i) => `${left[i]} → ${right[answer[i]]}`).join("; "),
        pairs.map((_, i) => wl(`Satz ${i + 1}`, `${left[i]} → ${right[answer[i]]}`))),
    ] };
  }
  // Stufe 3: zwei Graphen
  const win = { xMin: -5, xMax: 5, yMin: -8, yMax: 8 };
  const { s1, s2, c, m, q } = retry(() => {
    const s1 = randInt(rng, -3, 1), s2 = s1 + randInt(rng, 2, 4);
    const c = pick(rng, [1, -1]), m = pick(rng, [-2, -1, 0, 1, 2]), q = randInt(rng, -2, 3);
    if (s2 > 4) return null;
    const pf = add(fromRoots([s1, s2], c), [q, m]);
    const ok = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => Math.abs(at(pf, x)) <= 7 && Math.abs(q + m * x) <= 7);
    return ok.length >= 7 && Math.abs(at(pf, s1)) <= 6 && Math.abs(at(pf, s2)) <= 6 ? { s1, s2, c, m, q } : null;
  });
  const pg: Poly = [q, m];
  const pf = add(fromRoots([s1, s2], c), pg);
  const f = pick(rng, FN.filter((x) => x !== "g")), g = "g";
  const okX = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => Math.abs(at(pf, x)) <= 7 && Math.abs(at(pg, x)) <= 7);
  const fx = (x: number) => at(pf, x), gx = (x: number) => at(pg, x);
  const stm: { tex: string; ok: boolean; msg: string }[] = [];
  for (const x0 of sample(rng, okX, 6)) {
    const fv = fx(x0), gv = gx(x0);
    const both = `Bei x = ${tn(x0)} liest du ab: ${f}(${tn(x0)}) = ${tn(fv)} und g(${tn(x0)}) = ${tn(gv)}.`;
    const X = tx(x0);
    stm.push({ tex: `${f}(${X}) = g(${X})`, ok: fv === gv, msg: both });
    stm.push({ tex: `${f}(${X}) < g(${X})`, ok: fv < gv, msg: both });
    stm.push({ tex: `${f}(${X}) > g(${X})`, ok: fv > gv, msg: both });
  }
  for (const x0 of sample(rng, okX, 3)) {
    const fv = fx(x0);
    const v = coin(rng) ? fv : fv + pick(rng, [-2, -1, 1, 2]);
    stm.push({ tex: `${f}(${tx(x0)}) = ${tx(v)}`, ok: v === fv, msg: `Bei x = ${tn(x0)} ist ${f}(${tn(x0)}) = ${tn(fv)}.` });
  }
  const zs = [s1, s2, s1 - 1, s2 + 1];
  for (const r of sample(rng, zs, 2)) stm.push({ tex: `${f}(${tx(r)}) = 0`, ok: fx(r) === 0, msg: `${f}(${tn(r)}) = ${tn(fx(r))}: ${fx(r) === 0 ? "Dort schneidet der Graph die x-Achse" : "Dort schneidet der Graph die x-Achse nicht"}.` });
  for (const x0 of sample(rng, okX.filter((x) => gx(x) !== 0), 2)) {
    const gv = gx(x0), op = pick(rng, ["<", ">"]);
    stm.push({ tex: `g(${tx(x0)}) ${op} 0`, ok: op === "<" ? gv < 0 : gv > 0, msg: `Lies g bei x = ${tn(x0)} ab: g(${tn(x0)}) = ${tn(gv)}.` });
  }
  // wenige Aussagen wählen: nur Aussagen mit verschiedenen Texten
  const uniq = [...new Map(stm.map((s) => [s.tex, s])).values()];
  const good = uniq.filter((s) => s.ok), bad = uniq.filter((s) => !s.ok);
  const info = new Map<string, (typeof uniq)[number]>(uniq.map((s) => [`$${s.tex}$`, s]));
  const node = retry(() => multiChoice(rng, good.map((s) => `$${s.tex}$`), bad.map((s) => `$${s.tex}$`), 5));
  const mistakes = node.options.map((o, i) => (node.answer.includes(i) ? null : { option: i, message: info.get(o)!.msg, why: "Lies die Werte an der angegebenen Stelle in beiden Graphen ab und vergleiche.", row: i, short: info.get(o)!.msg })).filter((x): x is NonNullable<typeof x> => !!x);
  return { steps: [
    step("Wähle alle wahren Aussagen.", [text(`Der grüne Graph gehört zu ${f}, der korallenfarbene zu g.`), coord(win, { graphs: [...powlessGraph(pf, f), ...powlessGraph(pg, g, "coral")] }), { ...node, mistakes }], "Lies an der angegebenen Stelle beide Werte ab und vergleiche sie.",
      node.options.filter((_, i) => node.answer.includes(i)).map((o) => info.get(o)!.msg).join(" "),
      node.options.map((o, i) => wl(`Aussage ${i + 1}`, `${o}: ${node.answer.includes(i) ? "stimmt ✓" : "stimmt nicht ✗"} – ${info.get(o)!.msg}`.trim()))),
  ] };
}
/** Graph eines Polynoms für coord.graphs */
function powlessGraph(p: Poly, label: string, color?: "coral") {
  return [{ fn: polyFn(p), label, ...(color ? { color } : {}) }];
}

// fkt-graph-ablesen ----------------------------------------------------------

/** Polynome, deren sämtliche reellen Nullstellen ganzzahlig sind: Liste der Nullstellen, sonst null */
function allIntRoots(p: Poly): number[] | null {
  let q = trim(p);
  const roots: number[] = [];
  for (let x = -7; x <= 7; x++) while (degree(q) > 0 && Math.abs(at(q, x)) < 1e-7) { roots.push(x); q = divideLinear(q, x).quotient; }
  if (degree(q) === 0) return [...new Set(roots)].sort((a, b) => a - b);
  if (degree(q) === 2) { const [c0, c1, c2] = q; return c1 * c1 - 4 * c2 * c0 < -1e-9 ? [...new Set(roots)].sort((a, b) => a - b) : null; }
  return null;
}
/** Extremwerte im Fenster (aus Abtastung): alle lokalen Extrema liegen innerhalb ±lim? */
function extremaIn(p: Poly, lim: number, x0 = -5, x1 = 5): boolean {
  let prev = at(p, x0), slope = 0;
  for (let x = x0 + 0.05; x <= x1 + 1e-9; x += 0.05) {
    const v = at(p, x), s = Math.sign(v - prev);
    if (slope !== 0 && s !== 0 && s !== slope && Math.abs(prev) > lim) return false;
    if (s !== 0) slope = s;
    prev = v;
  }
  return true;
}
const WIN_A = { xMin: -5, xMax: 5, yMin: -6, yMax: 6 };
type Kind = "gerade" | "parabel" | "kubik";
function shape(rng: Rng, kind: Kind): { p: Poly; kind: Kind } {
  return retry(() => {
    let p: Poly;
    if (kind === "gerade") { const m = pick(rng, [-2, -1, 1, 2, 0.5, -0.5]), r = randInt(rng, -4, 4); p = fromRoots([r], m); }
    else if (kind === "parabel") { const r1 = randInt(rng, -4, 2), r2 = r1 + randInt(rng, 0, 4); p = fromRoots([r1, r2], pick(rng, [1, -1, 1, -1, 0.5, -0.5, 2, -2])); }
    else { const rs = [randInt(rng, -3, 0), randInt(rng, -1, 2), randInt(rng, 1, 3)].sort((a, b) => a - b); p = fromRoots(rs, pick(rng, [1, -1, 0.5, -0.5])); }
    return extremaIn(p, 6) ? { p, kind } : null;
  });
}
const gridValues = (p: Poly, lim = 6) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => { const v = at(p, x); return Number.isInteger(v) && Math.abs(v) <= lim; });

function graphAblesen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const { p, roots, x0 } = retry(() => {
      const { p } = shape(rng, pick(rng, ["parabel", "kubik", "gerade", "parabel", "kubik"] as Kind[]));
      const roots = allIntRoots(p);
      const xs = roots ? gridValues(p).filter((x) => !roots.includes(x)) : [];
      return roots && xs.length ? { p, roots, x0: pick(rng, xs) } : null;
    });
    const y0 = at(p, x0);
    const win = WIN_A;
    const graph = coord(win, { graphs: [{ fn: polyFn(p), label: name }] });
    return { steps: [
      step(`Lies den Funktionswert an der Stelle ${tn(x0)} ab.`, [graph, text(`${name}(${tn(x0)}) = `, num(y0, { tolerance: 0.25, width: 3, mistakes: mks(y0, [mk(x0, "Das ist die x-Stelle. Gesucht ist die Höhe des Graphen über dieser Stelle.", "Der Funktionswert ist der y-Wert.", "graph.x-statt-y", { row: 1, short: "Über der Stelle senkrecht zum Graphen: Der Funktionswert ist die Höhe." })]) }))],
        "Gehe an der x-Achse zur Stelle und dann senkrecht nach oben bzw. unten bis zum Graphen.", `${name}(${tn(x0)}) = ${tn(y0)}`, [
          wl("Stelle suchen", `Auf der x-Achse die Stelle ${tn(x0)} suchen.`),
          wl("Ablesen", `Senkrecht bis zum Graphen, dort liegt die Höhe ${tn(y0)}.`),
        ]),
      step("Lies die Nullstellen ab.", [graph, { t: "solset", answer: roots, fields: 3, signed: true }], "Wo schneidet oder berührt der Graph die x-Achse?", `Nullstellen: ${roots.map(tn).join("; ")}`, [
        wl("Nullstellen", "Die Nullstellen sind die x-Werte, an denen der Graph die x-Achse trifft."),
        wl("Ablesen", `L = { ${roots.map(tn).join("; ")} }`),
      ]),
    ], };
  }
  if (level === 2) {
    const { p, c, sols } = retry(() => {
      const { p } = shape(rng, pick(rng, ["parabel", "kubik", "parabel", "gerade"] as Kind[]));
      const c = randInt(rng, -5, 5);
      const r = allIntRoots(sub(p, [c]));
      return r && r.every((x) => x >= -4.5 && x <= 4.5) && (r.length > 0 || coin(rng, 0.5)) && Math.abs(c) <= 5 ? { p, c, sols: r } : null;
    });
    const win = WIN_A;
    const n = name;
    return { steps: [
      step(`Für welche x gilt ${n}(x) = ${tn(c)}?`, [coord(win, { graphs: [{ fn: polyFn(p), label: n }], hlines: [{ y: c }] }), { t: "solset", answer: sols, fields: 3, signed: true, mistakes: [{ value: c, message: "Das ist der y-Wert der Geraden. Gesucht sind die x-Stellen, an denen der Graph diese Höhe erreicht.", why: "Die Lösungen sind x-Werte der Schnittpunkte." }].filter((m) => !sols.includes(m.value)) }],
        "Wo schneidet die gestrichelte Gerade den Graphen? Gibt es noch eine zweite Stelle – oder keine?", sols.length ? `L = { ${sols.map(tn).join("; ")} }` : "L = { }", sols.length ? [
          wl("Gerade beachten", `Die gestrichelte Gerade liegt bei y = ${tn(c)}.`),
          wl("Schnittstellen", `Sie schneidet den Graphen bei x = ${sols.map(tn).join(" und x = ")}.`),
        ] : [
          wl("Gerade beachten", `Die gestrichelte Gerade liegt bei y = ${tn(c)}.`),
          wl("Schnittstellen", "Der Graph erreicht diese Höhe nie: L = { }."),
        ]),
    ] };
  }
  // Stufe 3: zwei Graphen, Minimum auf einem Intervall
  const win = { xMin: -5, xMax: 5, yMin: -8, yMax: 8 };
  const { a, d, e, s1, s2 } = retry(() => {
    const a = pick(rng, [1, -1]), d = randInt(rng, -2, 2), e = randInt(rng, -3, 3);
    const s1 = randInt(rng, d - 4, d - 1), s2 = s1 + pick(rng, [2, 3, 4]);
    if (s1 + s2 - 2 * d === 0 || s1 < -4 || s2 > 4) return null;
    const pf = [e + a * d * d, -2 * a * d, a];
    return [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => Math.abs(at(pf, x)) <= 7).length >= 7 && Math.abs(at(pf, s1)) <= 7 ? { a, d, e, s1, s2 } : null;
  });
  const pf: Poly = [e + a * d * d, -2 * a * d, a];
  const slope = a * (s1 + s2 - 2 * d);
  const pg: Poly = [at(pf, s1) - slope * s1, slope];
  const f = pick(rng, ["f", "h", "k"]);
  const outside = a > 0;
  const T = (v: number) => tn(v);
  const OPT_OUT = `x < ${T(s1)} oder x > ${T(s2)}`, OPT_IN = `${T(s1)} < x < ${T(s2)}`, OPT_L = `x < ${T(s1)}`, OPT_R = `x > ${T(s2)}`;
  const right = outside ? OPT_OUT : OPT_IN;
  const msgs: Record<string, string> = outside ? {
    [OPT_IN]: "Zwischen den Schnittstellen liegt die Parabel unterhalb der Geraden.",
    [OPT_L]: `Links von der ersten Schnittstelle stimmt es – aber auch rechts von der zweiten Schnittstelle liegt ${f} über g.`,
    [OPT_R]: `Rechts von der zweiten Schnittstelle stimmt es – aber auch links von der ersten Schnittstelle liegt ${f} über g.`,
  } : {
    [OPT_OUT]: "Außerhalb der Schnittstellen liegt die nach unten geöffnete Parabel unter der Geraden.",
    [OPT_L]: `Links von der ersten Schnittstelle liegt ${f} unter g.`,
    [OPT_R]: `Rechts von der zweiten Schnittstelle liegt ${f} unter g.`,
  };
  const { p, qq } = retry(() => {
    const p = randInt(rng, -4, 1), qq = Math.min(p + randInt(rng, 3, 5), 4);
    return qq - p >= 3 && [p, qq, d].every((x) => Math.abs(at(pf, x)) <= 7) ? { p, qq } : null;
  });
  const cand = [p, qq].map((x) => at(pf, x));
  const inside = d >= p && d <= qq;
  const minVal = a > 0 ? (inside ? e : Math.min(...cand)) : Math.min(...cand);
  const minAt = a > 0 ? (inside ? d : (cand[0] <= cand[1] ? p : qq)) : (cand[0] <= cand[1] ? p : qq);
  const ch = choice(rng, right, [OPT_OUT, OPT_IN, OPT_L, OPT_R].filter((o) => o !== right), Object.fromEntries(Object.entries(msgs).filter(([k, v]) => v && k !== right)));
  return { steps: [
    step(`Wo liegt der Graph von ${f} oberhalb des Graphen von g?`, [text(`Der grüne Graph gehört zu ${f}, der korallenfarbene zu g.`), coord(win, { graphs: [{ fn: polyFn(pf), label: f }, { fn: polyFn(pg), label: "g", color: "coral" as const }] }), ch], "Wo schneiden sich die Graphen? Auf welcher Seite der Schnittstellen liegt die Parabel über der Geraden?", right, [
      wl("Schnittstellen", `Die Graphen schneiden sich bei x = ${T(s1)} und x = ${T(s2)}.`),
      wl("Vergleich", outside ? "Die nach oben geöffnete Parabel liegt außerhalb der Schnittstellen über der Geraden." : "Die nach unten geöffnete Parabel liegt zwischen den Schnittstellen über der Geraden."),
    ]),
    step(`Bestimme den kleinsten Funktionswert von ${f} im Intervall [${T(p)}; ${T(qq)}].`, [coord(win, { graphs: [{ fn: polyFn(pf), label: f }], vlines: [{ x: p, solid: true }, { x: qq, solid: true }] }), text(`Kleinster Wert von ${f} auf [${T(p)}; ${T(qq)}]: `, num(minVal, { tolerance: 0.25, width: 3, mistakes: mks(minVal, [
      ...[0, 1].map((k) => mk(cand[k], "Das ist der Wert an einem Rand. Vergleiche beide Ränder und die Extremstelle im Intervall.", "Der kleinste Wert kann am Rand oder in der Mitte des Intervalls liegen.", "abl.rand", { row: 1, short: "Ränder und tiefsten Punkt im Intervall vergleichen." })),
      mk(minAt, "Das ist die Stelle, nicht der Funktionswert. Gesucht ist die Höhe.", "Der Funktionswert ist ein y-Wert.", "abl.x-statt-y", { row: 1, short: "Gesucht ist die Höhe, nicht die x-Stelle." }),
    ]) }))], "Wo ist der Graph in diesem Intervall am tiefsten: am Rand oder dazwischen?", `${f} hat den kleinsten Wert ${T(minVal)}`, [
      wl("Intervall", `Nur der Teil zwischen x = ${T(p)} und x = ${T(qq)} zählt.`),
      wl("Tiefster Punkt", `Dort liegt der tiefste Punkt bei ${T(minVal)}.`),
    ]),
    step("An welcher Stelle wird dieser Wert angenommen?", [text(`${f}(x) = ${T(minVal)} für x = `, num(minAt, { tolerance: 0.25, width: 3, mistakes: mks(minAt, [mk(minVal, "Das ist der Funktionswert. Gesucht ist die Stelle, an der er auftritt.", "Die Stelle ist ein x-Wert.", "abl.y-statt-x", { row: 0, short: "Gesucht ist die x-Stelle des tiefsten Punktes." })]) }))], "Über welcher x-Stelle liegt der tiefste Punkt?", `bei x = ${T(minAt)}`, [
      wl("Stelle", `Der tiefste Punkt liegt über x = ${T(minAt)}.`),
      wl("Kontrolle", `${f}(${T(minAt)}) = ${T(minVal)}.`),
    ]),
  ] };
}


// wertemenge-bestimmen -------------------------------------------------------

const comma = (v: number) => String(r6(v)).replace(".", ",");
/** „W = {y | y ☐ ☐}“ mit Relationszeichen-Auswahl und Zahlenfeld */
function wFormula(name: string, rel: string, bound: number, options: readonly string[], wrong: Record<string, string>, mist: Mistake[] = []) {
  return fm([`W_{${name}} = \\left\\{y \\mid y\\ `, relSel(options, rel, wrong), "\\ ", num(bound, { width: 3, mistakes: mist }), "\\right\\}"]);
}
const wWrongDir = (kind: "min" | "max"): Record<string, string> => kind === "min"
  ? { "≤": "Der Graph hat einen kleinsten Wert und geht nach oben weiter: Die Werte liegen über der Grenze.", "<": "Der Graph hat einen kleinsten Wert und geht nach oben weiter: Die Werte liegen über der Grenze." }
  : { "≥": "Der Graph hat einen größten Wert und geht nach unten weiter: Die Werte liegen unter der Grenze.", ">": "Der Graph hat einen größten Wert und geht nach unten weiter: Die Werte liegen unter der Grenze." };

function wertemenge(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const fam = pick(rng, ["quad", "quad-neg", "wurzel"] as const);
    const c = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const kind = fam === "quad-neg" ? "max" : "min";
    const term = fam === "quad" ? `x^{2} ${c < 0 ? "-" : "+"} ${Math.abs(c)}` : fam === "quad-neg" ? `${c} - x^{2}` : `\\sqrt{x} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
    const fn = fam === "quad" ? `x^2+(${c})` : fam === "quad-neg" ? `(${c})-x^2` : `sqrt(x)+(${c})`;
    const win = { xMin: -4, xMax: 4, yMin: -6, yMax: 8 };
    const attained = coin(rng);
    const k = kind === "min" ? (attained ? c + pick(rng, [1, 2, 3]) : c - pick(rng, [1, 2])) : (attained ? c - pick(rng, [1, 2, 3]) : c + pick(rng, [1, 2]));
    const gr = coord(win, { graphs: [{ fn, label: name, ...(fam === "wurzel" ? { domain: [0, 4] as [number, number] } : {}) }] });
    const extremeWord = kind === "min" ? "kleinster" : "größter";
    return { steps: [
      step(`Gibt es ein x mit ${name}(x) = ${tn(k)}?`, [mathC(`${name}(x) = ${term}`), gr, choice(rng, attained ? "Ja" : "Nein", [attained ? "Nein" : "Ja"], { [attained ? "Nein" : "Ja"]: attained ? `Der Graph erreicht die Höhe ${tn(k)}: Eine waagerechte Linie bei ${tn(k)} würde ihn schneiden.` : `Der Graph erreicht die Höhe ${tn(k)} nie: Er liegt ${kind === "min" ? "darüber" : "darunter"}.` })],
        "Wie tief (bzw. hoch) kommt der Graph? Liegt die Höhe darüber oder darunter?", attained ? "Ja, die Höhe liegt im Wertebereich." : "Nein, die Höhe liegt außerhalb.", [
          wl("Graph ansehen", `Der Graph liegt ${kind === "min" ? "oberhalb von" : "unterhalb von"} y = ${tn(c)} (ab dem Scheitel bzw. Startpunkt).`),
          wl("Vergleich", `${tn(k)} liegt ${attained ? "im Bereich der Funktionswerte" : "außerhalb"}: ${attained ? "Ja" : "Nein"}.`),
        ]),
      step(`Bestimme den ${kind === "min" ? "kleinsten" : "größten"} Funktionswert.`, [mathC(`${name}(x) = ${term}`), text(`${extremeWord[0].toUpperCase()}${extremeWord.slice(1)} Funktionswert: `, num(c, { width: 3, mistakes: mks(c, [
        mk(-c, "Prüfe das Vorzeichen der Konstanten: Der Graph ist nur verschoben.", "Die Zahl ohne x verschiebt den Graphen nach oben oder unten.", "wm.vorzeichen", { row: 1, short: "Die Konstante verschiebt nur: Vorzeichen prüfen." }),
        mk(0, fam === "wurzel" ? "Das ist der x-Wert des Startpunkts. Gesucht ist die Höhe." : "Das ist der x-Wert des Scheitels. Gesucht ist die Höhe.", "Gefragt ist ein y-Wert.", "wm.x-statt-y", { row: 1, short: "Gesucht ist der Funktionswert (y-Wert), nicht die x-Stelle." }),
      ]) }))], fam === "wurzel" ? "Welchen Wert hat √x am kleinsten?" : fam === "quad-neg" ? "Welchen Wert hat x² am kleinsten (es wird subtrahiert)?" : "Welchen Wert hat x² am kleinsten?", `${extremeWord} Wert: ${tn(c)}`, [
        wl("Kleinster Teil", fam === "quad-neg" ? "x² ist am kleinsten bei x = 0; dort wird am wenigsten abgezogen." : `${fam === "quad" ? "x²" : "√x"} ist am kleinsten bei x = 0: Der Wert ist 0.`),
        wl("Einsetzen", `${name}(0) = ${tn(c)}`),
      ]),
      step("Gib die Wertemenge an.", [wFormula(name, kind === "min" ? "≥" : "≤", c, RELS, wWrongDir(kind))], "Geht der Graph nach oben oder nach unten weiter? Gehört der Extremwert dazu?", `W = { y | y ${kind === "min" ? "≥" : "≤"} ${tn(c)} }`, [
        wl("Richtung", kind === "min" ? "Der Graph geht nach oben weiter: Die Werte sind größer oder gleich dem kleinsten Wert." : "Der Graph geht nach unten weiter: Die Werte sind kleiner oder gleich dem größten Wert."),
        wl("Randwert", `Der Wert ${tn(c)} wird angenommen, deshalb ${kind === "min" ? "≥" : "≤"}.`),
      ]),
    ] };
  }
  if (level === 2) {
    const fam = pick(rng, ["wurzel", "wurzel-neg", "kehrwert", "tabelle", "tabelle-neg"] as const);
    const c = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    if (fam === "wurzel" || fam === "wurzel-neg") {
      const s = fam === "wurzel" ? 1 : -1;
      const term = `${s < 0 ? "-" : ""}\\sqrt{x} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
      const kind = s > 0 ? "min" : "max";
      return { steps: [
        step(`Wie groß ist der ${kind === "min" ? "kleinste" : "größte"} Funktionswert?`, [mathC(`${name}(x) = ${term}`), text(`${kind === "min" ? "Kleinster" : "Größter"} Funktionswert: `, num(c, { width: 3, mistakes: mks(c, [
          mk(-c, "Prüfe das Vorzeichen der Konstanten.", "Die Konstante verschiebt den Graphen in y-Richtung.", "wm.vorzeichen", { row: 1, short: "Die Konstante verschiebt nur: Vorzeichen prüfen." }),
          mk(0, "Das ist der x-Wert des Startpunkts. Gesucht ist die Höhe.", "Gefragt ist ein y-Wert.", "wm.x-statt-y", { row: 1, short: "Gesucht ist der Funktionswert (y-Wert)." }),
        ]) }))], "Welchen Wert hat √x mindestens? Was ändert das Minus vor der Wurzel?", `${kind === "min" ? "kleinster" : "größter"} Wert: ${tn(c)}`, [
          wl("Wurzel", "√x ist nie negativ und am kleinsten bei x = 0: √0 = 0."),
          wl("Einsetzen", `${name}(0) = ${tn(c)}`),
        ]),
        step("Gib die Wertemenge an.", [wFormula(name, kind === "min" ? "≥" : "≤", c, RELS5, { ...wWrongDir(kind), "≠": "Nicht nur eine Zahl fehlt: Der Graph hat einen größten bzw. kleinsten Wert." })], "Geht der Graph nach oben oder nach unten weiter?", `W = { y | y ${kind === "min" ? "≥" : "≤"} ${tn(c)} }`, [
          wl("Richtung", kind === "min" ? "Der Graph geht nach oben weiter." : "Durch das Minus vor der Wurzel geht der Graph nach unten."),
          wl("Randwert", `${tn(c)} wird bei x = 0 angenommen: ${kind === "min" ? "≥" : "≤"}.`),
        ]),
      ] };
    }
    if (fam === "kehrwert") {
      const win = { xMin: -4, xMax: 4, yMin: -6, yMax: 6 };
      const same = coin(rng);
      const k = same ? c : c + pick(rng, [-2, -1, 1, 2]);
      const term = `\\frac{1}{x} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
      return { steps: [
        step(`Wird der Wert ${tn(k)} angenommen?`, [mathC(`${name}(x) = ${term}`), coord(win, { graphs: splitGraphs(`1/x+(${c})`, win, { label: name }) }), choice(rng, same ? "Nein" : "Ja", [same ? "Ja" : "Nein"], { [same ? "Ja" : "Nein"]: same ? `1/x ist nie 0, also ist 1/x + ${tn(c)} nie gleich ${tn(c)}.` : `Löse 1/x = ${tn(k - c)}: Das geht mit x = ${tn(r6(1 / (k - c)))}.` })],
          "Wann ist der Bruch 1/x gleich 0? Was heißt das für den Funktionswert?", same ? "Nein" : "Ja", [
            wl("Bruch", "1/x kann nie 0 werden."),
            wl("Folgerung", same ? `Also wird ${tn(c)} als Funktionswert nie angenommen.` : `Der Wert ${tn(k)} wird angenommen: 1/x = ${tn(k - c)}.`),
          ]),
        step("Gib die Wertemenge an.", [wFormula(name, "≠", c, RELS5, { "≥": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", "≤": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", ">": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", "<": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt." })],
          "Welcher einzelne Wert wird nie angenommen? Alle anderen kommen vor.", `W = { y | y ≠ ${tn(c)} }`, [
            wl("Fehlender Wert", `${tn(c)} wird nie angenommen.`),
            wl("Alle anderen", "Jeder andere Wert wird angenommen."),
          ]),
      ] };
    }
    // Tabelle einer Parabel
    const neg = fam === "tabelle-neg";
    const d = pick(rng, [-1, 0, 1]), e = c;
    const xs = [-3, -2, -1, 0, 1, 2, 3];
    const vals = xs.map((x) => (neg ? -1 : 1) * (x - d) ** 2 + e);
    return { steps: [
      step(`Bestimme den ${neg ? "größten" : "kleinsten"} Funktionswert.`, [text(`Die Tabelle gehört zu einer Parabel ${name}.`), hTable(["x", ...xs], [[`${name}(x)`, ...vals]]), text(`${neg ? "Größter" : "Kleinster"} Funktionswert: `, num(e, { width: 3, mistakes: mks(e, [mk(d, "Das ist die x-Stelle des Scheitels. Gesucht ist der y-Wert.", "Der Extremwert ist ein Funktionswert.", "wm.x-statt-y", { row: 1, short: "Der Extremwert ist der y-Wert beim Scheitel." }), mk(neg ? Math.min(...vals) : Math.max(...vals), "Das ist ein Randwert der Tabelle, nicht der Extremwert.", "Der Extremwert liegt dort, wo die Werte wieder zurückgehen.", "wm.rand", { row: 0, short: "Suche die Stelle, an der die Werte sich umkehren." })]) }))],
        "Wo in der Tabelle kehren sich die Werte um? Der Scheitel liegt dort.", `${neg ? "größter" : "kleinster"} Wert: ${tn(e)}`, [
          wl("Tabelle lesen", `Die Werte ${neg ? "steigen erst und fallen dann" : "fallen erst und steigen dann"}; die Werte kehren sich bei x = ${tn(d)} um: Dort liegt der Scheitel.`),
          wl("Extremwert", `${name}(${tn(d)}) = ${tn(e)}`),
        ]),
      step("Gib die Wertemenge an.", [wFormula(name, neg ? "≤" : "≥", e, RELS5, wWrongDir(neg ? "max" : "min"))], "Öffnet sich die Parabel nach oben oder nach unten?", `W = { y | y ${neg ? "≤" : "≥"} ${tn(e)} }`, [
        wl("Öffnung", neg ? "Die Werte fallen nach beiden Seiten: nach unten geöffnet." : "Die Werte steigen nach beiden Seiten: nach oben geöffnet."),
        wl("Wertemenge", `Alle Werte ${neg ? "bis" : "ab"} ${tn(e)} treten auf.`),
      ]),
    ] };
  }
  // Stufe 3
  if (coin(rng)) {
    const a = pick(rng, [1, -1, 2, -2, 3, -3, 4, -4, 0.5, -0.5]);
    const pos = a > 0;
    const k = pick(rng, [0, 0, 1, -1, 2, -2, 0.5]);
    const ok = k !== 0 && (k > 0) === pos;
    const term = `\\frac{${texNum(a)}}{x^{2}}`;
    const OPT = ["nur positive Zahlen", "nur negative Zahlen", "alle Zahlen außer 0", "alle Zahlen"];
    const right = pos ? OPT[0] : OPT[1];
    return { steps: [
      step(`Wird der Wert ${tn(k)} angenommen?`, [mathC(`${name}(x) = ${term}`), choice(rng, ok ? "Ja" : "Nein", [ok ? "Nein" : "Ja"], { [ok ? "Nein" : "Ja"]: ok ? `Löse ${tn(a)}/x² = ${tn(k)}: x² = ${tn(r6(a / k))}, das hat Lösungen.` : k === 0 ? "Ein Bruch mit Zähler ≠ 0 ist nie 0." : `x² ist positiv, der Bruch hat immer das Vorzeichen von ${tn(a)}.` })],
        "Was weißt du über das Vorzeichen von x²? Kann ein Bruch mit Zähler ≠ 0 gleich 0 sein?", ok ? "Ja" : "Nein", [
          wl("Nenner", "x² ist für x ≠ 0 immer positiv."),
          wl("Bruch", `${tn(a)} : x² hat das Vorzeichen von ${tn(a)} und ist nie 0.`),
        ]),
      step("Welche Werte werden angenommen?", [mathC(`${name}(x) = ${term}`), choice(rng, right, OPT.filter((o) => o !== right), Object.fromEntries(OPT.filter((o) => o !== right).map((o) => [o, o === OPT[2] ? "x² ist immer positiv – das Vorzeichen der Werte ist fest." : o === OPT[3] ? "Der Wert 0 wird nie angenommen, und es gibt nur ein Vorzeichen." : "Prüfe das Vorzeichen des Zählers."])))],
        "Welches Vorzeichen hat der Bruch? Kommen alle Zahlen dieses Vorzeichens vor?", right, [
          wl("Vorzeichen", `Alle Werte sind ${pos ? "positiv" : "negativ"}.`),
          wl("Vollständigkeit", `Jede ${pos ? "positive" : "negative"} Zahl kommt vor: Für kleine |x| wird der Betrag beliebig groß, für große |x| beliebig klein.`),
        ]),
      step("Gib die Wertemenge an.", [wFormula(name, pos ? ">" : "<", 0, RELS5, { "≥": "Die 0 wird nie angenommen.", "≤": "Die 0 wird nie angenommen.", "≠": "Es kommt nur ein Vorzeichen vor.", [pos ? "<" : ">"]: "Prüfe das Vorzeichen der Werte." })], "Welche Zahl wird nie angenommen? Welches Vorzeichen haben die Werte?", `W = { y | y ${pos ? ">" : "<"} 0 }`, [
        wl("Vorzeichen", `Alle Werte sind ${pos ? "positiv" : "negativ"}.`),
        wl("Randwert", "0 wird nie angenommen: Das Zeichen ist strikt."),
      ]),
    ] };
  }
  // eingeschränkter Definitionsbereich
  const { fam, a, c, p, q } = retry(() => {
    const fam = pick(rng, ["quad", "quad", "kubik"] as const);
    const a = fam === "quad" ? pick(rng, [1, -1, 2, -2, 0.5, -0.5]) : pick(rng, [1, -1, 0.5]);
    const c = randInt(rng, -4, 4);
    const p = randInt(rng, -3, 1), q = p + randInt(rng, 2, 5);
    return q <= 4 && Math.abs(a * q * q + c) <= 40 && Math.abs(a * p * p + c) <= 40 && (fam === "quad" || (p >= -2 && q <= 3)) ? { fam, a, c, p, q } : null;
  });
  const f = (x: number) => (fam === "quad" ? a * x * x + c : a * x * x * x + c);
  const pts = [p, q, ...(fam === "quad" && p < 0 && q > 0 ? [0] : [])];
  const lo = Math.min(...pts.map(f)), hi = Math.max(...pts.map(f));
  const term = `${fam === "quad" ? (a === 1 ? "x^{2}" : a === -1 ? "-x^{2}" : `${texNum(a)}x^{2}`) : (a === 1 ? "x^{3}" : a === -1 ? "-x^{3}" : `${texNum(a)}x^{3}`)}${c === 0 ? "" : c < 0 ? ` - ${Math.abs(c)}` : ` + ${c}`}`;
  const sortedVals = [...new Set(pts.map(f))];
  const wrongVals = (target: number) => sortedVals.filter((v) => v !== target).map((v) => mk(v, "Das ist ein anderer Wert, den der Graph im Intervall annimmt. Vergleiche die Werte an beiden Rändern und an der Extremstelle.", "Der kleinste bzw. größte Wert kann am Rand oder im Inneren des Intervalls liegen.", "wm.anderer-wert", { row: 1, short: "Alle Kandidatenwerte vergleichen." }));
  const interior = pts.includes(0) && fam === "quad";
  return { steps: [
    step(`Bestimme den kleinsten Funktionswert auf [${tn(p)}; ${tn(q)}].`, [mathC(`${name}(x) = ${term} \\quad \\text{auf } D = \\left[${texNum(p)}; ${texNum(q)}\\right]`), text("Kleinster Funktionswert: ", num(lo, { width: 4, mistakes: mks(lo, wrongVals(lo)) }))],
      "Vergleiche die Werte an beiden Rändern. Liegt dazwischen eine Extremstelle?", `kleinster Wert: ${tn(lo)}`, [
        wl("Kandidaten", `Ränder ${tn(p)} und ${tn(q)}${interior ? " sowie der Scheitel bei x = 0" : ""}: ${pts.map((x) => `${name}(${tn(x)}) = ${tn(f(x))}`).join("; ")}`),
        wl("Vergleich", `Der kleinste dieser Werte ist ${tn(lo)}.`),
      ]),
    step(`Bestimme den größten Funktionswert auf [${tn(p)}; ${tn(q)}].`, [mathC(`${name}(x) = ${term} \\quad \\text{auf } D = \\left[${texNum(p)}; ${texNum(q)}\\right]`), text("Größter Funktionswert: ", num(hi, { width: 4, mistakes: mks(hi, wrongVals(hi)) }))],
      "Vergleiche die Werte an beiden Rändern. Liegt dazwischen eine Extremstelle?", `größter Wert: ${tn(hi)}`, [
        wl("Kandidaten", `${pts.map((x) => `${name}(${tn(x)}) = ${tn(f(x))}`).join("; ")}`),
        wl("Vergleich", `Der größte dieser Werte ist ${tn(hi)}.`),
      ]),
    step("Gib die Wertemenge an.", [fm([`W_{${name}} = \\left\\{y \\mid `, num(lo, { width: 4 }), "\\ ", relSel(["≤", "<"], "≤", { "<": "Der Wert wird angenommen: Er gehört dazu, also ≤." }), "\\ y\\ ", relSel(["≤", "<"], "≤", { "<": "Der Wert wird angenommen: Er gehört dazu, also ≤." }), "\\ ", num(hi, { width: 4 }), "\\right\\}"])],
      "Gehören der kleinste und der größte Wert dazu?", `W = { y | ${tn(lo)} ≤ y ≤ ${tn(hi)} }`, [
        wl("Grenzen", `Kleinster Wert ${tn(lo)}, größter Wert ${tn(hi)}.`),
        wl("Randwerte", "Beide Werte werden angenommen, deshalb ≤ auf beiden Seiten."),
      ]),
  ] };
}

// fkt-sachkontext-vorschrift -------------------------------------------------

interface Tarif { key: string; one: string; g: string; p: string; x: string; unit: string; xUnit: string; intro: (g: number, p: number) => string }
const TARIFE: Tarif[] = [
  { key: "kletterhalle", one: "Stunde", g: "Eintritt", p: "je Stunde", x: "Dauer", unit: "Stunden", xUnit: "h", intro: (g, p) => `Eine Kletterhalle verlangt ${comma(g)} € Eintritt und ${comma(p)} € je Stunde.` },
  { key: "taxi", one: "Kilometer", g: "Grundpreis", p: "je Kilometer", x: "Strecke", unit: "Kilometer", xUnit: "km", intro: (g, p) => `Ein Taxi berechnet ${comma(g)} € Grundpreis und ${comma(p)} € je Kilometer.` },
  { key: "handy", one: "Gigabyte", g: "Grundgebühr", p: "je Gigabyte", x: "Datenmenge", unit: "Gigabyte", xUnit: "GB", intro: (g, p) => `Ein Handytarif kostet ${comma(g)} € Grundgebühr im Monat und ${comma(p)} € je Gigabyte.` },
  { key: "kanu", one: "Stunde", g: "Leihgebühr", p: "je Stunde", x: "Mietdauer", unit: "Stunden", xUnit: "h", intro: (g, p) => `Ein Kanu kostet ${comma(g)} € Leihgebühr und ${comma(p)} € je Stunde.` },
  { key: "parkhaus", one: "Stunde", g: "Einfahrt", p: "je Stunde", x: "Parkdauer", unit: "Stunden", xUnit: "h", intro: (g, p) => `Ein Parkhaus verlangt ${comma(g)} € für die Einfahrt und ${comma(p)} € je Stunde.` },
  { key: "wasser", one: "Kubikmeter", g: "Grundgebühr", p: "je Kubikmeter", x: "Wassermenge", unit: "Kubikmeter", xUnit: "m³", intro: (g, p) => `Der Wasserversorger berechnet ${comma(g)} € Grundgebühr im Monat und ${comma(p)} € je Kubikmeter.` },
];
const FLAECHE = [
  { key: "beet", what: "Ein rechteckiges Beet", unit: "m" },
  { key: "schulhof", what: "Eine rechteckige Fläche auf dem Schulhof", unit: "m" },
  { key: "buehne", what: "Eine rechteckige Bühne", unit: "m" },
  { key: "teppich", what: "Ein rechteckiger Teppich", unit: "m" },
  { key: "gewaechshaus", what: "Ein rechteckiges Gewächshaus", unit: "m" },
  { key: "sandkasten", what: "Ein rechteckiger Sandkasten", unit: "m" },
];

function sachVorschrift(level: Level, rng: Rng): Draft {
  const relOrd = shuffle(rng, RELS);
  const capOk = level === 3;
  if (level === 1) {
    const t = pick(rng, TARIFE);
    const g = pick(rng, [2, 2.5, 4, 4.5, 8, 10]), p = pick(rng, [1.5, 2, 2.5, 3, 4]);
    const cap = capOk && coin(rng, 0.35) ? pick(rng, [6, 8, 10, 12]) : null;
    const x0 = pick(rng, [2, 3, 4, 5, 6, 8, 10].filter((v) => !cap || v <= cap));
    const val0 = r6(g + p * x0);
    const name = pick(rng, FN);
    const termAns = `${comma(p)}x+${comma(g)}`;
    return ctx(`tarif: ${t.key}`, {
      intro: [text(`${t.intro(g, p)} Die ${t.x} in ${t.unit} heißt x, der Preis in € ist ${name}(x).${cap ? ` Es sind höchstens ${cap} ${t.unit} möglich.` : ""}`)],
      steps: [
        step("Stelle die Funktionsgleichung auf.", [fm([`${name}(x) = `, { gap: "term", answer: termAns, vars: ["x"], width: 8, mistakes: [
          { term: `${comma(g)}x+${comma(p)}`, message: `Prüfe, was je ${t.one} neu dazukommt: Das steht mit dem x.`, why: "Der Faktor vor x ist der Preis je Einheit, die Zahl ohne x ist der feste Betrag.", row: 1, short: "Der Preis je Einheit steht mit dem x." },
          { term: `${comma(r6(g + p))}x`, message: "Der feste Betrag wird nur einmal bezahlt – er gehört nicht zu jedem x.", why: "Die Grundgebühr steht allein, ohne x.", row: 0, short: "Der feste Betrag steht allein, ohne x." },
        ].filter((m) => m.term !== termAns) }])], `Was wird nur einmal bezahlt, was je ${t.one}?`, `${name}(x) = ${termAns.replace(/,/g, ",")}`, [
          wl("Fester Betrag", `${t.g}: ${comma(g)} € – kommt einmal dazu.`),
          wl("Veränderlicher Teil", `${comma(p)} € ${t.p}: ${comma(p)} · x.`),
          wl("Gleichung", `${name}(x) = ${comma(p)}x + ${comma(g)}`),
        ]),
        cap ? step("Welche Werte darf x annehmen?", [fm(["D = \\left\\{x \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Auch x = 0 ist sinnvoll: Dann zahlst du nur den festen Betrag." }), "\\ x\\ ", relSel(["<", "≤"], "≤", { "<": `Genau ${cap} ${t.unit} sind noch möglich („höchstens“).` }), "\\ ", num(cap, { width: 3 }), "\\right\\}"])],
          `Kann die ${t.x} negativ sein? Was heißt „höchstens“?`, `D = { x | 0 ≤ x ≤ ${cap} }`, [
            wl("Untergrenze", "Die Größe ist nicht negativ; x = 0 ist möglich."),
            wl("Obergrenze", `Höchstens ${cap}: Der Wert ${cap} gehört noch dazu (≤).`),
          ]) : step("Welche Werte darf x annehmen?", [fm(["D = \\left\\{x \\mid x\\ ", relSel(relOrd, "≥", { ">": "Auch x = 0 ist sinnvoll: Dann zahlst du nur den festen Betrag.", "≤": `Die ${t.x} kann nicht negativ sein.`, "<": `Die ${t.x} kann nicht negativ sein.` }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          `Kann die ${t.x} negativ sein? Ist 0 sinnvoll?`, "D = { x | x ≥ 0 }", [
            wl("Sinnvoll", `Die ${t.x} ist nicht negativ.`),
            wl("Null", "x = 0 ist möglich (nur der feste Betrag wird bezahlt): x ≥ 0."),
          ]),
        step(`Berechne den Preis bei x = ${x0} ${t.xUnit}.`, [text(`${name}(${x0}) = `, num(val0, { width: 5, unit: "€", mistakes: mks(val0, [
          mk(r6(g * x0 + p), "Prüfe, welche Zahl mit x multipliziert wird: der Preis je Einheit.", "Der feste Betrag wird nicht mit x multipliziert.", "tarif.vertauscht", { row: 0, short: "Der Preis je Einheit wird mit x multipliziert." }),
          mk(r6(p * x0), "Der feste Betrag fehlt noch.", "Zum veränderlichen Teil kommt der feste Betrag hinzu.", "tarif.ohne-fest", { row: 0, short: "Zum veränderlichen Teil den festen Betrag addieren." }),
          mk(r6((g + p) * x0), "Der feste Betrag wird nur einmal bezahlt, nicht für jede Einheit.", "Die Grundgebühr steht nur einmal in der Rechnung.", "tarif.fest-mal-x", { row: 0, short: "Der feste Betrag zählt nur einmal." }),
        ]) }))], "Setze x in die Gleichung ein.", `${name}(${x0}) = ${comma(p)} · ${x0} + ${comma(g)} = ${comma(val0)} €`, [
          wl("Einsetzen", `${name}(${x0}) = ${comma(p)} · ${x0} + ${comma(g)}`),
          wl("Ausrechnen", `${comma(r6(p * x0))} + ${comma(g)} = ${comma(val0)}`),
        ]),
      ],
    });
  }
  if (level === 2) {
    const c = pick(rng, FLAECHE);
    const A = pick(rng, [12, 18, 24, 36, 48, 60]);
    const divs = [2, 3, 4, 6, 8, 9, 12].filter((d) => A % d === 0 && d < A);
    const capA = capOk && coin(rng, 0.4) ? pick(rng, divs.filter((d) => d >= 4)) : null;
    const a0 = pick(rng, divs.filter((d) => !capA || d <= capA));
    const term = `${A}/a`;
    return ctx(`fläche: ${c.key}`, {
      intro: [text(`${c.what} soll ${A} m² groß sein. Eine Seite ist a m lang, die andere b m.${capA ? ` Die Seite a ist höchstens ${capA} m lang.` : ""}`)],
      steps: [
        step("Stelle b in Abhängigkeit von a auf.", [fm(["b(a) = ", { gap: "term", answer: term, vars: ["a"], fraction: true, width: 6, mistakes: [
          { term: `${A}a`, message: "Prüfe mit a = 2: Kommt dann wirklich die Fläche heraus?", why: "a · b = A, also ist b gleich A geteilt durch a – nicht A mal a.", row: 1, short: "b = A : a, nicht A · a." },
          { term: `${A}-a`, message: "Für die Fläche gilt a · b = A – eine Summe beschreibt etwas anderes.", why: "Bei einem Rechteck mit festem Flächeninhalt wird die Seite b größer, wenn a kleiner wird: a · b = A.", row: 1, short: "Dividieren, nicht subtrahieren." },
          { term: `a/${A}`, message: "Löse a · b = A nach b auf: b steht allein, a geht in den Nenner.", why: "b = A : a.", row: 1, short: "A steht im Zähler, a im Nenner." },
        ] }])], "Wie hängen a, b und der Flächeninhalt zusammen? Löse nach b auf.", `b(a) = ${A} : a`, [
          wl("Flächeninhalt", `a · b = ${A}`),
          wl("Nach b auflösen", `b = ${A} : a`),
        ]),
        capA ? step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "a = 0 geht nicht: Eine Seite der Länge 0 ergibt keine Fläche." }), "\\ a\\ ", relSel(["<", "≤"], "≤", { "<": `Genau ${capA} m sind noch erlaubt („höchstens“).` }), "\\ ", num(capA, { width: 3 }), "\\right\\}"])],
          "Kann eine Seitenlänge 0 sein? Was heißt „höchstens“?", `D = { a | 0 < a ≤ ${capA} }`, [
            wl("Untergrenze", "Eine Seitenlänge ist positiv: a > 0."),
            wl("Obergrenze", `Höchstens ${capA} m: a ≤ ${capA}.`),
          ]) : step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid a\\ ", relSel(relOrd, ">", { "≥": "a = 0 geht nicht: Eine Seite der Länge 0 ergibt keine Fläche, und durch 0 kann man nicht teilen.", "≤": "Eine Länge ist positiv.", "<": "Eine Länge ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          "Kann eine Seitenlänge 0 oder negativ sein?", "D = { a | a > 0 }", [
            wl("Länge", "Eine Seitenlänge ist eine positive Zahl."),
            wl("Null", "a = 0 würde die Fläche 0 ergeben – das passt nicht."),
          ]),
        step(`Berechne b für a = ${a0}.`, [text(`b(${a0}) = `, num(r6(A / a0), { width: 4, unit: "m", mistakes: mks(r6(A / a0), [
          mk(A * a0, "Die Fläche wird durch a geteilt, nicht mit a multipliziert.", "b = A : a.", "fl.mal", { row: 0, short: "b = A : a." }),
          mk(r6(a0 / A), "Teile den Flächeninhalt durch a, nicht umgekehrt.", "b = A : a.", "fl.kehrwert", { row: 0, short: "A : a, nicht a : A." }),
        ]) }))], "Setze a in die Gleichung ein.", `b(${a0}) = ${A} : ${a0} = ${r6(A / a0)} m`, [
          wl("Einsetzen", `b(${a0}) = ${A} : ${a0}`),
          wl("Ausrechnen", `b(${a0}) = ${comma(A / a0)} m`),
        ]),
      ],
    });
  }
  // Stufe 3
  const v = pick(rng, ["quader", "zaun", "zaun-eingeschraenkt"] as const);
  if (v === "quader") {
    const V = pick(rng, [36, 48, 72, 75, 100, 144, 150, 200]);
    const as = [2, 3, 4, 5, 6, 10].filter((d) => V % (d * d) === 0);
    if (!as.length) return sachVorschrift(level, rng);
    const a0 = pick(rng, as);
    const h0 = V / (a0 * a0);
    const qk = pick(rng, [
      { key: "quader", intro: `Ein Quader hat eine quadratische Grundfläche mit der Kantenlänge a dm und das Volumen ${V} dm³. Seine Höhe ist h dm.` },
      { key: "saeule", intro: `Eine Säule hat eine quadratische Grundfläche mit der Kantenlänge a dm und das Volumen ${V} dm³. Ihre Höhe ist h dm.` },
      { key: "tank", intro: `Ein quaderförmiger Tank hat eine quadratische Grundfläche mit der Kantenlänge a dm und das Volumen ${V} dm³. Seine Höhe ist h dm.` },
    ]);
    return ctx(qk.key, {
      intro: [text(qk.intro)],
      steps: [
        step("Stelle h in Abhängigkeit von a auf.", [fm(["h(a) = ", { gap: "term", answer: `${V}/a²`, vars: ["a"], powers: true, fraction: true, width: 7, mistakes: [
          { term: `${V}/a`, message: "Die Grundfläche ist a · a = a²: Im Nenner steht a².", why: "V = a² · h, also h = V : a².", row: 1, short: "Im Nenner steht a²." },
          { term: `${V}a²`, message: "Löse V = a² · h nach h auf: a² wandert in den Nenner.", why: "h = V : a².", row: 1, short: "a² in den Nenner." },
        ] }])], "Wie berechnet man das Volumen? Löse nach h auf.", `h(a) = ${V} : a²`, [
          wl("Volumen", `V = a² · h = ${V}`),
          wl("Nach h auflösen", `h = ${V} : a²`),
        ]),
        step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid a\\ ", relSel(relOrd, ">", { "≥": "a = 0 geht nicht: Durch 0 kann man nicht teilen.", "≤": "Eine Kantenlänge ist positiv.", "<": "Eine Kantenlänge ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          "Kann eine Kantenlänge 0 oder negativ sein?", "D = { a | a > 0 }", [wl("Länge", "Eine Kante ist eine positive Länge."), wl("Null", "a = 0 würde durch 0 teilen.")]),
        step("Welche Werte kann die Höhe annehmen?", [fm(["W = \\left\\{h \\mid h\\ ", relSel(relOrd, ">", { "≥": "h = 0 würde ein Volumen von 0 ergeben.", "≤": "Die Höhe ist positiv.", "<": "Die Höhe ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          "Kann die Höhe 0 werden, wenn das Volumen fest ist?", "W = { h | h > 0 }", [wl("Bruch", `${V} : a² ist positiv, denn a² ist positiv.`), wl("Null", "Ein Bruch mit Zähler ≠ 0 ist nie 0.")]),
        step(`Berechne h für a = ${a0}.`, [text(`h(${a0}) = `, num(h0, { width: 4, unit: "dm", mistakes: mks(h0, [mk(r6(V / a0), "Im Nenner steht a², nicht nur a.", "h = V : a².", "qu.nur-a", { row: 0, short: "Durch a² teilen." }), mk(V - a0 * a0, "V wird durch a² geteilt, nicht minus a² gerechnet.", "h = V : a².", "qu.minus", { row: 0, short: "h = V : a²." })]) }))], "Setze a in die Gleichung ein.", `h(${a0}) = ${V} : ${a0 * a0} = ${h0} dm`, [wl("Einsetzen", `h(${a0}) = ${V} : ${a0}²`), wl("Ausrechnen", `${V} : ${a0 * a0} = ${comma(h0)}`)]),
      ],
    });
  }
  const U = pick(rng, [24, 30, 36, 40, 50, 60]);
  const half = U / 2;
  const ans = `${half}-a`;
  const termField = { gap: "term" as const, answer: ans, vars: ["a"], width: 6, mistakes: [
    { term: `${U}-a`, message: "Der Umfang ist 2a + 2b: Für b musst du zuerst halbieren.", why: "a + b ist der halbe Umfang.", row: 1, short: "Zuerst den halben Umfang bilden." },
    { term: `${U}-2a`, message: "Rechne mit dem Umfang 2a + 2b = U und löse nach b auf: Teile erst durch 2.", why: "Aus 2a + 2b = U folgt b = U/2 − a.", row: 1, short: "Durch 2 teilen, dann a abziehen." },
  ].filter((m) => m.term !== ans) };
  const zk = pick(rng, [
    { key: "zaun", intro: `Ein rechteckiges Gehege wird mit ${U} m Zaun umgeben. Eine Seite ist a m lang, die andere b m.` },
    { key: "beet-eingezäunt", intro: `Ein rechteckiges Beet wird mit ${U} m Zaun eingezäunt. Eine Seite ist a m lang, die andere b m.` },
    { key: "garten-eingezäunt", intro: `Ein rechteckiger Garten wird mit ${U} m Zaun eingezäunt. Eine Seite ist a m lang, die andere b m.` },
  ]);
  const intro = zk.intro;
  const termStep = step("Stelle b in Abhängigkeit von a auf.", [fm(["b(a) = ", termField])], "Der Umfang ist 2a + 2b. Löse nach b auf.", `b(a) = ${half} − a`, [
    wl("Umfang", `2a + 2b = ${U}`),
    wl("Nach b auflösen", `a + b = ${half}, also b = ${half} − a.`),
  ]);
  if (v === "zaun") {
    const a0 = pick(rng, [4, 5, 6, 8, 10].filter((x) => x < half - 1));
    return ctx(zk.key, { intro: [text(intro)], steps: [
      termStep,
      step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "a = 0 geht nicht: Dann gäbe es kein Gehege." }), "\\ a\\ ", relSel(["<", "≤"], "<", { "≤": `Bei a = ${half} wäre b = 0: Das Gehege gäbe es nicht mehr.` }), "\\ ", num(half, { width: 3 }), "\\right\\}"])],
        "Beide Seiten müssen positiv sein. Wann wird b = 0?", `D = { a | 0 < a < ${half} }`, [
          wl("a positiv", "a muss größer als 0 sein."),
          wl("b positiv", `b = ${half} − a > 0, also a < ${half}.`),
        ]),
      step("Welche Werte kann b annehmen?", [fm(["W = \\left\\{b \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "b = 0 geht nicht: Dann gäbe es kein Gehege." }), "\\ b\\ ", relSel(["<", "≤"], "<", { "≤": `b = ${half} würde a = 0 bedeuten.` }), "\\ ", num(half, { width: 3 }), "\\right\\}"])],
        "Wenn a fast 0 ist, wie groß ist b? Und wenn a fast den halben Umfang erreicht?", `W = { b | 0 < b < ${half} }`, [
          wl("Größtes b", `a fast 0: b fast ${half}, aber nie ganz.`),
          wl("Kleinstes b", "a fast so groß wie der halbe Umfang: b fast 0, aber nie ganz."),
        ]),
      step(`Berechne b für a = ${a0}.`, [text(`b(${a0}) = `, num(half - a0, { width: 4, unit: "m", mistakes: mks(half - a0, [mk(U - a0, "Halbiere zuerst den Umfang.", "b = U/2 − a.", "zaun.nicht-halbiert", { row: 0, short: "b = U/2 − a." }), mk(half + a0, "Die Seite b ist kürzer, wenn a größer wird: Subtrahiere.", "b = U/2 − a.", "zaun.addiert", { row: 0, short: "b = U/2 − a: subtrahieren." })]) }))], "Setze a in die Gleichung ein.", `b(${a0}) = ${half} − ${a0} = ${half - a0} m`, [wl("Einsetzen", `b(${a0}) = ${half} − ${a0}`), wl("Ausrechnen", `b(${a0}) = ${half - a0} m`)]),
    ] });
  }
  const lo = pick(rng, [2, 3, 4]), hi = pick(rng, [half - 6, half - 4, half - 8].filter((x) => x > lo + 2));
  return ctx(zk.key, { intro: [text(`${intro} Die Seite a soll mindestens ${lo} m und höchstens ${hi} m lang sein.`)], steps: [
    termStep,
    step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(lo, { width: 3 }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen sind erlaubt („zwischen … und …“ schließt sie hier ein)." }), "\\ a\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen sind erlaubt („zwischen … und …“ schließt sie hier ein)." }), "\\ ", num(hi, { width: 3 }), "\\right\\}"])],
      "Gehören die Grenzen dazu? Die Länge darf so kurz bzw. so lang wie angegeben sein.", `D = { a | ${lo} ≤ a ≤ ${hi} }`, [wl("Grenzen", `a darf von ${lo} m bis ${hi} m gehen.`), wl("Zeichen", "Die Grenzen sind erlaubt: ≤.")]),
    step("Welche Werte kann b annehmen?", [fm(["W = \\left\\{b \\mid ", num(half - hi, { width: 3, mistakes: mks(half - hi, [mk(half - lo, "Wenn a größer wird, wird b kleiner: Der kleinste Wert von b gehört zum größten a.", "b = U/2 − a fällt, wenn a wächst.", "zaun.umgekehrt", { row: 0, short: "b fällt, wenn a wächst." })]) }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen werden angenommen: ≤." }), "\\ b\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen werden angenommen: ≤." }), "\\ ", num(half - lo, { width: 3 }), "\\right\\}"])],
      "Wenn a größer wird, was passiert mit b? Setze die Grenzen von a ein.", `W = { b | ${half - hi} ≤ b ≤ ${half - lo} }`, [
        wl("Kleinstes b", `a = ${hi}: b = ${half} − ${hi} = ${half - hi}.`),
        wl("Größtes b", `a = ${lo}: b = ${half} − ${lo} = ${half - lo}.`),
      ]),
    step(`Berechne b für a = ${lo + 1}.`, [text(`b(${lo + 1}) = `, num(half - lo - 1, { width: 4, unit: "m", mistakes: mks(half - lo - 1, [mk(U - lo - 1, "Halbiere zuerst den Umfang.", "b = U/2 − a.", "zaun.nicht-halbiert", { row: 0, short: "b = U/2 − a." }), mk(half + lo + 1, "Die Seite b ist kürzer, wenn a größer wird: Subtrahiere.", "b = U/2 − a.", "zaun.addiert", { row: 0, short: "b = U/2 − a: subtrahieren." })]) }))], "Setze a in die Gleichung ein.", `b(${lo + 1}) = ${half} − ${lo + 1} = ${half - lo - 1} m`, [wl("Einsetzen", `b(${lo + 1}) = ${half} − ${lo + 1}`), wl("Ausrechnen", `b(${lo + 1}) = ${half - lo - 1} m`)]),
  ] });
}


// ===========================================================================
// Intervall-Blöcke (Intervallfeld)

const iv = (v: number) => String(v);
/** Intervall als answer-Text: ]-2; 5] */
const ivText = (lo: number, hi: number, loC: boolean, hiC: boolean) => `${loC ? "[" : "]"}${iv(lo)}; ${iv(hi)}${hiC ? "]" : "["}`;
const ivGap = (answer: string, extra: Partial<IntervalGap> = {}): IntervalGap => ({ gap: "interval", answer, union: true, reals: true, width: 14, ...extra });
/** Darstellung im Text: ]−2; 5] */
const ivShow = (answer: string) => formatInterval(answer);

// defmenge-intervall-schreibweise ---------------------------------------------

function intervallSchreibweise(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { a, b } = retry(() => { const a = randInt(rng, -8, 6), b = a + randInt(rng, 2, 9); return b <= 8 ? { a, b } : null; });
    const loC = coin(rng), hiC = coin(rng);
    const fig = numberLineFigure(Math.max(-9, a - 1), Math.min(9, b + 1), [{ from: a, to: b, fromClosed: loC, toClosed: hiC }]);
    const ans = ivText(a, b, loC, hiC);
    return { steps: [
      step("Beschreibe die markierte Menge mit Ungleichungen.", [fig, fm([`\\left\\{x \\mid ${texNum(a)}\\ `, relSel(["<", "≤"], loC ? "≤" : "<", { [loC ? "<" : "≤"]: loC ? "Prüfe den linken Rand: Der ausgefüllte Punkt heißt, die Zahl gehört dazu (≤)." : "Prüfe den linken Rand: Der offene Kreis heißt, die Zahl gehört nicht dazu (<)." }), "\\ x\\ ", relSel(["<", "≤"], hiC ? "≤" : "<", { [hiC ? "<" : "≤"]: hiC ? "Prüfe den rechten Rand: Der ausgefüllte Punkt heißt, die Zahl gehört dazu (≤)." : "Prüfe den rechten Rand: Der offene Kreis heißt, die Zahl gehört nicht dazu (<)." }), `\\ ${texNum(b)}\\right\\}`])],
        "Ist der Randpunkt selbst dabei? Dann ist der Punkt ausgefüllt.", `${tn(a)} ${loC ? "≤" : "<"} x ${hiC ? "≤" : "<"} ${tn(b)}`, [
          wl("Linker Rand", `Bei ${tn(a)} ist der Punkt ${loC ? "ausgefüllt: Die Zahl gehört dazu (≤)" : "ein Ring: Die Zahl gehört nicht dazu (<)"}.`),
          wl("Rechter Rand", `Bei ${tn(b)} ist der Punkt ${hiC ? "ausgefüllt: Die Zahl gehört dazu (≤)" : "ein Ring: Die Zahl gehört nicht dazu (<)"}.`),
        ]),
      step("Schreibe die Menge als Intervall.", [fig, text("Intervall: ", ivGap(ans, { mistakes: [
        { interval: ivText(a, b, !loC, hiC), message: "Prüfe den linken Rand: Gehört die Zahl dazu? Dann steht die Klammer nach innen (eckig), sonst nach außen.", why: "Bei einem abgeschlossenen Rand zeigt die Klammer zur Zahl hin, bei einem offenen Rand von ihr weg.", row: 1, short: `Linker Rand ${loC ? "gehört dazu: eckig" : "gehört nicht dazu: Klammer nach außen"}.` },
        { interval: ivText(a, b, loC, !hiC), message: "Prüfe den rechten Rand: Gehört die Zahl dazu? Dann steht die Klammer nach innen (eckig), sonst nach außen.", why: "Bei einem abgeschlossenen Rand zeigt die Klammer zur Zahl hin, bei einem offenen Rand von ihr weg.", row: 1, short: `Rechter Rand ${hiC ? "gehört dazu: eckig" : "gehört nicht dazu: Klammer nach außen"}.` },
      ] }))],
        "Ausgefüllter Punkt: Klammer zeigt zur Zahl. Ring: Klammer zeigt von der Zahl weg.", ivShow(ans), [
          wl("Grenzen", `Links ${tn(a)}, rechts ${tn(b)}: Die kleinere Zahl steht links.`),
          wl("Klammern", `${ivShow(ans)} – ${loC ? "links eckig nach innen" : "links nach außen"}, ${hiC ? "rechts eckig nach innen" : "rechts nach außen"}.`),
        ]),
    ] };
  }
  if (level === 2) {
    if (coin(rng, 0.12)) {
      const sp = pick(rng, [{ t: "ℝ⁺", a: "]0; ∞[", w: "alle positiven Zahlen" }, { t: "ℝ₀⁺", a: "[0; ∞[", w: "alle positiven Zahlen und die 0" }, { t: "ℝ⁻", a: "]-∞; 0[", w: "alle negativen Zahlen" }, { t: "ℝ₀⁻", a: "]-∞; 0]", w: "alle negativen Zahlen und die 0" }]);
      return { steps: [step("Schreibe die Menge als Intervall.", [text(`${sp.t} = `, ivGap(sp.a))], "Gehört die 0 zur Menge? Unendlich ist keine Zahl.", ivShow(sp.a), [
        wl("Bedeutung", `${sp.t} sind ${sp.w}.`),
        wl("Intervall", `${ivShow(sp.a)}: ${sp.a.includes("[0") || sp.a.includes("0]") ? "die 0 gehört dazu (eckige Klammer)" : "die 0 gehört nicht dazu (Klammer nach außen)"}, bei ∞ immer offen.`),
      ])] };
    }
    const a = randInt(rng, -9, 9);
    const vv = pick(rng, ["x", "x", "t", "z"]);
    const form = pick(rng, ["≥", ">", "≤", "<"]);
    const ans = form === "≥" ? `[${iv(a)}; ∞[` : form === ">" ? `]${iv(a)}; ∞[` : form === "≤" ? `]-∞; ${iv(a)}]` : `]-∞; ${iv(a)}[`;
    if (coin(rng)) return { steps: [
      step("Schreibe die Menge als Intervall.", [text(`M = {${vv} | ${vv} ${form} ${tn(a)}} = `, ivGap(ans, { mistakes: [
        { interval: ans.replace("∞[", "∞]").replace("]-∞", "[-∞"), message: "Unendlich ist keine Zahl: Dort steht immer die Klammer nach außen.", why: "∞ kann man nie erreichen.", row: 1, short: "Bei ∞ steht immer die Klammer nach außen." },
      ].filter((m) => m.interval !== ans) }))], "Gehört die Randzahl dazu? Unendlich ist keine Zahl.", ivShow(ans), [
        wl("Rand", `${form === "≥" || form === "≤" ? `x ${form} ${tn(a)}: Die Zahl ${tn(a)} gehört dazu (eckig)` : `x ${form} ${tn(a)}: Die Zahl ${tn(a)} gehört nicht dazu (Klammer nach außen)`}.`),
        wl("Richtung", `${form === "≥" || form === ">" ? "Es geht nach rechts ohne Ende: bis ∞" : "Es geht nach links ohne Ende: ab −∞"}, dort immer offen.`),
      ]),
    ] };
    return { steps: [
      step("Schreibe die Menge mit einer Ungleichung.", [text(`M = ${ivShow(ans)} = `), fm([`\\left\\{${vv} \\mid ${vv}\\ `, relSel(RELS, form, { [form === "≥" ? ">" : form === ">" ? "≥" : form === "≤" ? "<" : "≤"]: form === "≥" || form === "≤" ? "Die Randzahl gehört dazu: Die Klammer zeigt zur Zahl hin." : "Die Randzahl gehört nicht dazu: Die Klammer zeigt von der Zahl weg.", [form === "≥" ? "≤" : form === "≤" ? "≥" : form === ">" ? "<" : ">"]: "Prüfe die Richtung: Wohin geht das Intervall – bis ∞ oder ab −∞?" }), "\\ ", num(a, { width: 3 }), "\\right\\}"])],
        "Wohin geht das Intervall? Gehört die Randzahl dazu?", `x ${form} ${tn(a)}`, [
          wl("Richtung", ans.endsWith("∞[") ? "Das Intervall geht bis ∞: x ist größer." : "Das Intervall geht ab −∞: x ist kleiner."),
          wl("Rand", `Klammer ${form === "≥" || form === "≤" ? "eckig: Die Zahl gehört dazu (≥ bzw. ≤)" : "nach außen: Die Zahl gehört nicht dazu (> bzw. <)"}.`),
        ]),
    ] };
  }
  // Stufe 3
  const v = pick(rng, ["ohne", "ohne2", "oder"] as const);
  if (v === "ohne") {
    const a = randInt(rng, -8, 8);
    const fig = numberLineFigure(Math.max(-9, a - 5), Math.min(9, a + 5), [{ from: -Infinity, to: a }, { from: a, to: Infinity }]);
    const ans = `]-∞; ${iv(a)}[ ∪ ]${iv(a)}; ∞[`;
    return { steps: [
      step("Welche Zahl gehört nicht zur Menge?", [fig, { t: "solset", answer: [a], fields: 3, signed: true, lead: "fehlt:" }], "Wo ist die Gerade unterbrochen?", `${tn(a)}`, [wl("Lücke", `Bei ${tn(a)} sitzt ein Ring: Diese Zahl gehört nicht dazu.`)]),
      step("Schreibe die Menge mit Intervallen oder mit ∖.", [fig, text("M = ", ivGap(ans, { mistakes: [{ interval: "ℝ", message: "Das ist die ganze Zahlengerade. Eine Zahl soll fehlen.", why: "Die Menge hat eine Lücke.", row: 1, short: "Eine Zahl fehlt." }, { interval: `]-∞; ${iv(a)}] ∪ [${iv(a)}; ∞[`, message: "Die Zahl in der Lücke darf nicht dabei sein: Die Klammern stehen nach außen.", why: "Eckige Klammern würden die Zahl einschließen.", row: 1, short: "Die Lücke ist ausgeschlossen: Klammern nach außen." }] }))],
        "Zwei Teile: links und rechts von der Lücke. Oder: alle Zahlen außer einer.", `ℝ ∖ {${tn(a)}}`, [
          wl("Teile", `Links von ${tn(a)}: ]−∞; ${tn(a)}[, rechts: ]${tn(a)}; ∞[.`),
          wl("Zusammen", `Vereinigung: ]−∞; ${tn(a)}[ ∪ ]${tn(a)}; ∞[ = ℝ ∖ {${tn(a)}}.`),
        ]),
    ] };
  }
  if (v === "ohne2") {
    const a = randInt(rng, -6, 3), b = a + randInt(rng, 2, 5);
    const fig = numberLineFigure(Math.max(-9, a - 3), Math.min(9, b + 3), [{ from: -Infinity, to: a }, { from: a, to: b }, { from: b, to: Infinity }]);
    const ans = `]-∞; ${iv(a)}[ ∪ ]${iv(a)}; ${iv(b)}[ ∪ ]${iv(b)}; ∞[`;
    return { steps: [
      step("Welche Zahlen gehören nicht zur Menge?", [fig, { t: "solset", answer: [a, b], fields: 3, signed: true, lead: "fehlt:" }], "Wo sitzen die Ringe?", `${tn(a)} und ${tn(b)}`, [wl("Lücken", `Bei ${tn(a)} und bei ${tn(b)} sitzt je ein Ring.`)]),
      step("Schreibe die Menge mit Intervallen oder mit ∖.", [fig, text("M = ", ivGap(ans, { mistakes: [{ interval: `]-∞; ${iv(a)}[ ∪ ]${iv(b)}; ∞[`, message: "Zwischen den beiden Lücken liegen auch Zahlen, die dazugehören.", why: "Die Menge besteht aus drei Teilen.", row: 1, short: "Zwischen den Lücken liegt ein weiterer Teil." }] }))],
        "Wie viele Teile entstehen, wenn zwei Zahlen fehlen?", `ℝ ∖ {${tn(a)}; ${tn(b)}}`, [
          wl("Teile", `Drei Teile: links von ${tn(a)}, zwischen ${tn(a)} und ${tn(b)}, rechts von ${tn(b)}.`),
          wl("Schreibweise", `ℝ ∖ {${tn(a)}; ${tn(b)}} geht auch.`),
        ]),
    ] };
  }
  const a = randInt(rng, -6, 3), b = a + randInt(rng, 2, 5);
  const aC = coin(rng), bC = coin(rng);
  const fig = numberLineFigure(Math.max(-9, a - 3), Math.min(9, b + 3), [{ from: -Infinity, to: a, toClosed: aC }, { from: b, to: Infinity, fromClosed: bC }]);
  const ans = `]-∞; ${iv(a)}${aC ? "]" : "["} ∪ ${bC ? "[" : "]"}${iv(b)}; ∞[`;
  return { steps: [
    step("Beschreibe die Menge mit Ungleichungen.", [fig, fm([`x\\ `, relSel(["<", "≤"], aC ? "≤" : "<", { [aC ? "<" : "≤"]: aC ? "Ausgefüllter Punkt: Die Zahl gehört dazu (≤)." : "Ring: Die Zahl gehört nicht dazu (<)." }), `\\ ${texNum(a)}\\quad\\text{oder}\\quad x\\ `, relSel([">", "≥"], bC ? "≥" : ">", { [bC ? ">" : "≥"]: bC ? "Ausgefüllter Punkt: Die Zahl gehört dazu (≥)." : "Ring: Die Zahl gehört nicht dazu (>)." }), `\\ ${texNum(b)}`])],
      "Ausgefüllter Punkt: Die Zahl gehört dazu.", `x ${aC ? "≤" : "<"} ${tn(a)} oder x ${bC ? "≥" : ">"} ${tn(b)}`, [
        wl("Links", `Bis ${tn(a)}: ${aC ? "≤" : "<"}.`), wl("Rechts", `Ab ${tn(b)}: ${bC ? "≥" : ">"}.`),
      ]),
    step("Schreibe die Menge mit Intervallen.", [fig, text("M = ", ivGap(ans, { form: "interval", mistakes: [{ interval: `]-∞; ${iv(b)}${bC ? "[" : "]"}`, message: "Es sind zwei getrennte Teile: Dazwischen liegen Zahlen, die nicht dazugehören.", why: "Die Menge hat eine Lücke zwischen den beiden Teilen.", row: 1, short: "Zwei getrennte Teile mit ∪ verbinden." }] }))],
      "Zwei Teile mit ∪ verbinden.", ivShow(ans), [
        wl("Teile", `Links ${ivShow(`]-∞; ${iv(a)}${aC ? "]" : "["}`)}, rechts ${ivShow(`${bC ? "[" : "]"}${iv(b)}; ∞[`)}.`),
        wl("Zusammen", `${ivShow(ans)}`),
      ]),
  ] };
}

// defmenge-bestimmen ---------------------------------------------------------

const lin = (k: number, c: number) => polyTex([c, k]);
function defmengeBestimmen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level === 1) {
    const z = randInt(rng, -8, 8);
    const nenner = coin(rng);
    if (nenner) {
      const A = randInt(rng, 1, 9);
      const base = z === 0 ? "x" : `x ${z > 0 ? "−" : "+"} ${Math.abs(z)}`;
      const cond = `${base} ≠ 0`;
      const opts = [cond, "x ≠ 0", `${A} ≠ 0`, `${base} ≥ 0`].filter((o, i, all) => all.indexOf(o) === i);
      return { steps: [
        step("Welche Bedingung muss gelten?", [mathC(`${name}(x) = \\frac{${A}}{${lin(1, -z)}}`), choice(rng, cond, opts.slice(1), Object.fromEntries(Object.entries({ "x ≠ 0": "Nicht x selbst darf 0 sein, sondern der Nenner.", [`${A} ≠ 0`]: "Der Zähler darf 0 sein. Verboten ist nur ein Nenner von 0.", [`${base} ≥ 0`]: "Ein Nenner darf auch negativ sein – nur 0 ist verboten." }).filter(([k]) => k !== cond)))],
          "Durch welche Zahl darf man nicht teilen? Was steht im Nenner?", cond, [wl("Nenner", `Im Nenner steht ${base}.`), wl("Bedingung", `Der Nenner darf nicht 0 sein: ${cond}.`)]),
        step("Welche Zahl ist ausgeschlossen?", [fm([`D = \\mathbb{R} \\setminus \\left\\{`, num(z, { width: 3, mistakes: mks(z, [mk(-z, "Setze den Nenner gleich 0 und löse: Welche Zahl macht ihn zu 0?", "x − z = 0 ergibt x = z.", "def.vorzeichen", { row: 0, short: "Nenner gleich 0 setzen und nach x auflösen." })]) }), "\\right\\}"])], "Für welches x wird der Nenner 0?", `D = ℝ ∖ {${tn(z)}}`, [wl("Nenner null", `${base} = 0 → x = ${tn(z)}`), wl("Menge", `D = ℝ ∖ {${tn(z)}}`)]),
      ] };
    }
    const base = z === 0 ? "x" : `x ${z > 0 ? "−" : "+"} ${Math.abs(z)}`;
    const cond = `${base} ≥ 0`;
    return { steps: [
      step("Welche Bedingung muss gelten?", [mathC(`${name}(x) = \\sqrt{${lin(1, -z)}}`), choice(rng, cond, [`${base} ≠ 0`, `${base} > 0`, `${base} ≤ 0`], { [`${base} ≠ 0`]: "Der Radikand darf auch 0 sein; verboten sind nur negative Zahlen.", [`${base} > 0`]: "√0 = 0 ist erlaubt: Der Radikand darf 0 sein.", [`${base} ≤ 0`]: "Unter der Wurzel darf nichts Negatives stehen – das Zeichen zeigt in die falsche Richtung." })],
        "Was darf unter der Wurzel nie stehen?", cond, [wl("Radikand", `Unter der Wurzel steht ${base}.`), wl("Bedingung", `Er darf nicht negativ sein: ${cond}.`)]),
      step("Löse die Bedingung.", [fm(["x\\ ", relSel(RELS, "≥", { ">": "Auch der Randwert ist erlaubt: √0 = 0.", "≤": "Löse nach x auf: Die Richtung bleibt wie in der Bedingung.", "<": "Löse nach x auf: Die Richtung bleibt wie in der Bedingung." }), "\\ ", num(z, { width: 3, mistakes: mks(z, [mk(-z, "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", "x − z ≥ 0 ergibt x ≥ z.", "def.vorzeichen", { row: 0, short: "Die Zahl mit umgekehrtem Vorzeichen auf die andere Seite bringen." })]) })])], "Bringe die Zahl auf die andere Seite.", `x ≥ ${tn(z)}`, [wl("Umformen", `${base} ≥ 0 → x ≥ ${tn(z)}`)]),
    ] };
  }
  if (level === 2) {
    const k = pick(rng, [2, 3, 4, -2, -3]), z = randInt(rng, -6, 6);
    const c = -k * z; // k·x + c = k(x − z)
    const nenner = coin(rng);
    const term = lin(k, c);
    if (nenner) {
      const A = randInt(rng, 1, 9);
      const ans = `ℝ∖{${iv(z)}}`;
      return { steps: [
        step("Löse: Wann ist der Nenner 0?", [mathC(`${name}(x) = \\frac{${A}}{${term}}`), fm([`${term} = 0 \\quad\\Rightarrow\\quad x = `, num(z, { width: 3, mistakes: mks(z, [mk(-z, "Prüfe das Vorzeichen beim Umstellen.", "kx + c = 0 ergibt x = −c : k.", "def.vorzeichen", { row: 1, short: "Vorzeichen beim Umstellen prüfen." }), mk(r6(c), "Teile auch durch den Faktor vor x.", "kx = −c, also x = −c : k.", "def.faktor", { row: 1, short: "Durch den Faktor vor x teilen." }), mk(r6(-c), "Teile auch durch den Faktor vor x.", "kx = −c, also x = −c : k.", "def.faktor", { row: 1, short: "Durch den Faktor vor x teilen." })]) })])],
          "Setze den Nenner gleich 0 und löse die Gleichung.", `x = ${tn(z)}`, [wl("Gleichung", `${term.replace(/-/g, "−")} = 0`), wl("Lösen", `x = ${tn(z)}`)]),
        step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans))], "Alle Zahlen außer der einen.", `ℝ ∖ {${tn(z)}}`, [wl("Menge", `Alle Zahlen außer ${tn(z)}: ℝ ∖ {${tn(z)}} bzw. ]−∞; ${tn(z)}[ ∪ ]${tn(z)}; ∞[.`)]),
      ] };
    }
    const ans = k > 0 ? `[${iv(z)}; ∞[` : `]-∞; ${iv(z)}]`;
    const rel = k > 0 ? "≥" : "≤";
    return { steps: [
      step("Löse: Was darf unter der Wurzel stehen?", [mathC(`${name}(x) = \\sqrt{${term}}`), fm([`${term} \\ge 0 \\quad\\Rightarrow\\quad x\\ `, relSel(RELS, rel, { [k > 0 ? "≤" : "≥"]: k < 0 ? "Beim Teilen durch eine negative Zahl dreht sich das Zeichen um." : "Prüfe die Richtung.", ">": "Der Randwert ist erlaubt: √0 = 0.", "<": "Der Randwert ist erlaubt: √0 = 0." }), "\\ ", num(z, { width: 3 })])],
        k < 0 ? "Beim Teilen durch eine negative Zahl dreht sich das Zeichen um." : "Löse die Ungleichung wie eine Gleichung.", `x ${rel} ${tn(z)}`, [wl("Ungleichung", `${term.replace(/-/g, "−")} ≥ 0`), wl("Lösen", k < 0 ? `Durch ${tn(k)} teilen: Das Zeichen dreht sich um: x ≤ ${tn(z)}.` : `x ≥ ${tn(z)}`)]),
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: k > 0 ? `]${iv(z)}; ∞[` : `]-∞; ${iv(z)}[`, message: "Der Randwert gehört dazu: √0 = 0 ist erlaubt.", why: "Der Radikand darf 0 sein.", row: 0, short: "Der Randwert gehört dazu: eckige Klammer." }] }))], "Gehört der Randwert dazu?", ivShow(ans), [wl("Menge", `x ${rel} ${tn(z)} ergibt ${ivShow(ans)}.`)]),
    ] };
  }
  // Stufe 3
  const v = pick(rng, ["a", "b", "c"] as const);
  if (v === "a") {
    const a = pick(rng, [2, 3, 4, 5, 6, 7]);
    const numer = pick(rng, ["x", "1", "2", "3", "x + 1", "5"]);
    const ans = `ℝ∖{-${a}; ${a}}`;
    return { steps: [
      step("Zerlege den Nenner.", [mathC(`${name}(x) = \\frac{${numer}}{x^{2} - ${a * a}}`), fm([`x^{2} - ${a * a} = (x - `, num(a, { width: 2 }), ")(x + ", num(a, { width: 2 }), ")"])], "Welche Binomische Formel passt?", `x² − ${a * a} = (x − ${a})(x + ${a})`, [wl("Formel", `a² − b² = (a − b)(a + b) mit b = ${a}`)]),
      step("Welche Zahlen sind ausgeschlossen?", [{ t: "solset", answer: [-a, a], fields: 2, signed: true, lead: "verboten:" }], "Wann ist ein Produkt 0?", `${tn(-a)} und ${tn(a)}`, [wl("Nenner null", `(x − ${a})(x + ${a}) = 0 → x = ${a} oder x = ${tn(-a)}`)]),
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans))], "Alle Zahlen außer den beiden.", `ℝ ∖ {${tn(-a)}; ${a}}`, [wl("Menge", `D = ℝ ∖ {${tn(-a)}; ${a}}`)]),
    ] };
  }
  if (v === "b") {
    const a = randInt(rng, -5, 6);
    const ans = `]-∞; ${iv(a)}[`;
    const radTex = a === 0 ? "-x" : `${texNum(a)} - x`;
    return { steps: [
      step("Was muss unter der Wurzel gelten?", [mathC(`${name}(x) = \\frac{1}{\\sqrt{${radTex}}}`), fm([`${radTex}\\ `, relSel(RELS, ">", { "≥": "Die Wurzel steht im Nenner: Der Nenner darf nicht 0 sein.", "≤": "Der Radikand muss positiv sein.", "<": "Der Radikand muss positiv sein." }), "\\ ", num(0, { width: 2 })])], "Die Wurzel steht im Nenner – darf sie 0 sein?", `${a === 0 ? "−x" : `${tn(a)} − x`} > 0`, [wl("Wurzel", "Unter der Wurzel darf nichts Negatives stehen."), wl("Nenner", "Die Wurzel darf nicht 0 sein: strikt größer als 0.")]),
      step("Löse nach x auf.", [fm(["x\\ ", relSel(RELS, "<", { "≤": "Der Randwert ist verboten, weil die Wurzel im Nenner 0 wäre.", ">": "Beim Umstellen mit −x dreht sich das Zeichen um.", "≥": "Beim Umstellen mit −x dreht sich das Zeichen um." }), "\\ ", num(a, { width: 3 })])], "Bei −x dreht sich das Zeichen um.", `x < ${tn(a)}`, [wl("Umstellen", `${a === 0 ? "−x" : `${tn(a)} − x`} > 0 → x < ${tn(a)}`)]),
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: `]-∞; ${iv(a)}]`, message: "Der Randwert ist verboten: Die Wurzel im Nenner wäre 0.", why: "Durch 0 kann man nicht teilen.", row: 0, short: "Der Randwert ist verboten: Klammer nach außen." }] }))], "Gehört der Randwert dazu?", ivShow(ans), [wl("Menge", `x < ${tn(a)}: ${ivShow(ans)}`)]),
    ] };
  }
  const a = randInt(rng, 1, 4), b = randInt(rng, 1 - a, 5);
  const ans = `[${iv(-a)}; ${iv(b)}[ ∪ ]${iv(b)}; ∞[`;
  return { steps: [
    step("Was muss unter der Wurzel gelten?", [mathC(`${name}(x) = \\frac{\\sqrt{${lin(1, a)}}}{${lin(1, -b)}}`), fm(["x\\ ", relSel(RELS, "≥", { ">": "√0 = 0 ist erlaubt.", "≤": "Der Radikand darf nicht negativ sein.", "<": "Der Radikand darf nicht negativ sein." }), "\\ ", num(-a, { width: 3, mistakes: mks(-a, [mk(a, "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", "x + a ≥ 0 ergibt x ≥ −a.", "def.vorzeichen", { row: 0, short: "Die Zahl mit umgekehrtem Vorzeichen auf die andere Seite bringen." })]) })])], "Was darf unter der Wurzel nie stehen?", `x ≥ ${tn(-a)}`, [wl("Radikand", `x + ${a} ≥ 0 → x ≥ ${tn(-a)}`)]),
    step("Welche Zahl ist wegen des Nenners ausgeschlossen?", [text("Verboten ist x = ", num(b, { width: 3, mistakes: mks(b, [mk(-b, "Setze den Nenner gleich 0 und löse.", "x − b = 0 ergibt x = b.", "def.vorzeichen", { row: 0, short: "Nenner gleich 0 setzen und nach x auflösen." })]) }))], "Wann ist der Nenner 0?", `x = ${tn(b)}`, [wl("Nenner null", `x ${b < 0 ? "+" : "−"} ${Math.abs(b)} = 0 → x = ${tn(b)}`)]),
    step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: `[${iv(-a)}; ∞[`, message: "Die ausgeschlossene Zahl gehört nicht dazu – hier muss eine Lücke sein.", why: "Der Nenner darf nicht 0 werden.", row: 1, short: "An der ausgeschlossenen Stelle eine Lücke lassen." }, { interval: `ℝ∖{${iv(b)}}`, message: "Zusätzlich gilt die Wurzelbedingung: Links von der unteren Grenze fehlen die Zahlen.", why: "Beide Bedingungen gelten gleichzeitig.", row: 0, short: "Auch die Wurzelbedingung beachten." }] }))], "Beide Bedingungen gelten gleichzeitig.", ivShow(ans), [wl("Beides", `Ab ${tn(-a)}, aber ohne ${tn(b)}.`), wl("Menge", ivShow(ans))]),
  ] };
}

// @@EXPORT
export const k11PotenzFktBlocks: BlockDef[] = texFixBlocks([
  blk("potfkt-erkennen", erkennen),
  blk("potfkt-graph-zuordnen", graphZuordnen),
  blk("potfkt-symmetrie", symmetrie),
  blk("potfkt-globalverhalten", globalverhalten),
  blk("potfkt-punktprobe", punktprobe),
  blk("potfkt-term-bestimmen", termBestimmen),
  blk("hyperbel-werte-punktprobe", hypWerte),
  blk("hyperbel-symmetrie-vorzeichen", hypSymmetrie),
  blk("hyperbel-verhalten", hypVerhalten),
  blk("hyperbel-graph-zuordnen", hypZuordnen),
  blk("hyperbel-faktor-bestimmen", hypFaktor),
  blk("potfkt-sachkontext", sachkontext),
  blk("fktsprache-symbole-uebersetzen", sprache),
  blk("fkt-graph-ablesen", graphAblesen),
  blk("wertemenge-bestimmen", wertemenge),
  blk("fkt-sachkontext-vorschrift", sachVorschrift),
  blk("defmenge-intervall-schreibweise", intervallSchreibweise),
  blk("defmenge-bestimmen", defmengeBestimmen),
]);
