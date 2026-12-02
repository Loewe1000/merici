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
      { ...step("Wähle alle Potenzfunktionen aus.", [node], `Beginne mit ${node.options[0]}: Steht $x$ in der Basis oder im Exponenten? Hat dieser Term nur ein Glied?`,
        node.options.map((_, i) => `Term ${i + 1}: ${node.answer.includes(i) ? "Potenzfunktion" : "keine Potenzfunktion"}`).join("; "),
        node.options.map((o, i) => wl(`Term ${i + 1}`, `${nice(o)}: ${node.answer.includes(i) ? "hat die Form a · xⁿ ✓" : "hat nicht die Form a · xⁿ ✗"}`))),
        hintRetry: `Prüfe ${node.options[0]} getrennt: ${node.answer.includes(0) ? "x steht in der Basis, und es gibt nur ein Glied." : "Entweder steht x im Exponenten oder es gibt ein zweites Glied."} So erkennst du auch die anderen Terme.` },
      { ...step("Gib Faktor und Exponent an.", [text(`Für ${target.s} gilt a = `, aGap, " und n = ", nGap, ".")],
        level === 3
          ? target.s.includes("\\cdot")
            ? `Prüfe ${target.s}: Welche Zahlen vor dem $x$ multiplizierst du, welche Hochzahlen zählst du zusammen?`
            : target.s.includes("\\right)^{") && target.s.includes("x^{")
              ? `Prüfe ${target.s}: Welche Hochzahl entsteht, wenn du die beiden Hochzahlen multiplizierst?`
              : `Prüfe ${target.s}: Wird in der Klammer auch die Zahl vor dem $x$ potenziert?`
          : `Lies ${target.s}: Welche Zahl steht vor dem $x$, welche Zahl hoch am $x$?`,
        `a = ${tn(a)}, n = ${n}`, [
          ...(level === 3 ? [wl("Zusammenfassen", `${target.s} = ${$(powTex(a, n))}`)] : []),
          wl("Ablesen", `Faktor a = ${tn(a)}, Exponent n = ${n}.`),
        ]),
        hintRetry: level === 3
          ? target.s.includes("\\cdot")
            ? `In ${target.s} stehen zwei Faktoren: Die Zahlen davor multiplizierst du, die Hochzahlen addierst du. Welche Zahl steht danach vor dem x?`
            : target.s.includes("\\right)^{") && target.s.includes("x^{")
              ? `In ${target.s} steht eine Potenz in der Klammer: Die beiden Hochzahlen multiplizierst du. Welche Hochzahl bleibt am x?`
              : `In ${target.s} steht eine Zahl in der Klammer: Auch sie wird mit der Hochzahl potenziert. Welcher Faktor steht danach vor dem x?`
          : `Zerlege ${target.s}: Die Zahl direkt vor dem x gehört zu a, die Hochzahl am x zu n.` },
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
  return `Setze x = 1 in die Gleichung ein. Welcher Graph geht durch den Punkt (1 | ${tn(f.a)})?`;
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
  const firstA = fs[asked[0]];
  // Stufe 2: Der Wert bei x = 1 trennt nur Graphen mit a ≠ 1; die Graphen mit a = 1 liegen alle bei 1.
  const uniqW = asked.find((i) => fs[i].a !== 1) ?? asked[0];
  const uniqL = left[asked.indexOf(uniqW)];
  const steps = [{ ...step("Ordne jeder Funktionsgleichung ihren Graphen zu.", [{ t: "match", left, right: LETTERS.slice(0, 4), answer, rightCards: cards, mistakes }],
    level === 1 ? `Beginne mit ${left[0]}: Liegen die beiden Äste auf derselben Seite der $x$-Achse?` : level === 2 ? `Beginne mit ${uniqL}: Welchen $y$-Wert hat dieser Graph bei $x = 1$?` : `Die Graphen von $x^{4}$ und $x^{6}$ gehen beide durch $(1 \\mid 1)$. Welcher von beiden erreicht $y = 4$ zuerst, wenn $x$ über 1 hinauswächst?`,
    asked.map((i, k) => `${names[k]} → ${LETTERS[cardPos[i]]}`).join(", "),
    asked.map((i, k) => wl(`${names[k]}(x) = ${gfTxt(fs[i])}`, `${gestalt(fs[i])}${Math.abs(fs[i].a) !== 1 ? `, Wert bei x = 1 ist ${tn(fs[i].a)}` : ""} → Graph ${LETTERS[cardPos[i]]}.`))),
    hintRetry: level === 1
      ? `Bei ${left[0]} ist die Hochzahl ${firstA.n}: ${firstA.n % 2 === 0 ? "Beide Äste liegen auf derselben Seite der x-Achse." : "Die Äste liegen auf verschiedenen Seiten der x-Achse."} Prüfe, welches Kärtchen dazu passt.`
      : level === 2
        ? `Bei x = 1 hat ${uniqL} den Wert ${tn(fs[uniqW].a)}. Suche diese Höhe bei den Kärtchen; gehen zwei Graphen durch $(1 \\mid 1)$, vergleiche sie bei $x = 1{,}5$.`
        : `Bei x = 1,2 ist x⁴ ≈ 2,1 und x⁶ ≈ 3,0${fs.some((g) => g.a === 2) ? ", 2x⁴ ≈ 4,1 liegt schon über dem Bildrand" : fs.some((g) => g.a === 0.5) ? ", 0,5x⁴ ≈ 1,0" : ""}. Suche nicht den höchsten Graphen, sondern den, dessen Werte ab x = 1 am schnellsten wachsen.` }];
  if (level === 3) {
    const k6 = asked.findIndex((i) => fs[i].a === 1 && fs[i].n === 6);
    const letter = LETTERS[answer[k6]];
    steps.push({ ...step(`Begründe: Woran erkennst du, dass Graph ${letter} zu x⁶ gehört?`, [choice(rng, "Zwischen −1 und 1 ist er flacher als der Graph von x⁴, außerhalb steiler.", [
      "Zwischen −1 und 1 ist er steiler als der Graph von x⁴, außerhalb flacher.", "Er ist punktsymmetrisch zum Ursprung, der Graph von x⁴ achsensymmetrisch.", "Er geht durch den Punkt (2 | 6), der Graph von x⁴ durch (2 | 4).",
    ], {
      "Zwischen −1 und 1 ist er steiler als der Graph von x⁴, außerhalb flacher.": "Es ist umgekehrt: Für |x| < 1 ist x⁶ kleiner als x⁴, für |x| > 1 größer.",
      "Er ist punktsymmetrisch zum Ursprung, der Graph von x⁴ achsensymmetrisch.": "Beide Exponenten sind gerade: Beide Graphen sind achsensymmetrisch zur y-Achse.",
      "Er geht durch den Punkt (2 | 6), der Graph von x⁴ durch (2 | 4).": "Bei x = 2 hat x⁶ den Wert 64 und x⁴ den Wert 16.",
    })], `Vergleiche Graph ${letter} zwischen $x = 0$ und $x = 1$ mit dem Graphen von $x^{4}$: Ist er dort flacher?`, "Für |x| < 1 ist x⁶ kleiner als x⁴ (flacher), für |x| > 1 größer (steiler).", [
      wl("Vergleich", "Bei x = 0,5: 0,5⁶ ≈ 0,016 und 0,5⁴ ≈ 0,063 – x⁶ ist kleiner."),
      wl("Außerhalb", "Bei x = 1,5: 1,5⁶ ≈ 11,4 und 1,5⁴ ≈ 5,1 – x⁶ ist größer, also steiler."),
    ]),
    hintRetry: `Bei x = 0,5 ist 0,5⁶ ≈ 0,016 und 0,5⁴ ≈ 0,063. x⁶ liegt dort näher an der x-Achse.` });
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
    return { steps: [{ ...step("Wie liegt der Graph von " + name + " zum Koordinatensystem?", content, `Setze in $${name}(x) = ${powTex(1, n)}$ einmal $-x$ statt $x$ ein: Bleibt der Funktionswert gleich oder wechselt sein Vorzeichen?`,
      n % 2 === 0 ? "gerader Exponent: achsensymmetrisch zur y-Achse" : "ungerader Exponent: punktsymmetrisch zum Ursprung", symWl(n, 1)),
      hintRetry: `Bei x = 1 ist ${name}(1) = 1. Bei x = −1 ist ${name}(−1) = ${n % 2 === 0 ? "1" : "−1"}: Vergleiche die beiden Werte.` }] };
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
      { ...step(`Bestimme ${name}(−x) und vereinfache.`, [fm([`${name}(x) = ${powTex(a, n)}\\qquad ${name}(-x) = `, termGap])], `Was ergibt $(-x)^{${n}}$: bleibt das Minus stehen oder fällt es weg?`,
        `${name}(−x) = ${tn(a)} · (−x)${supN(n)} = ${powTxt(fm1, n)}`, [
          wl("Einsetzen", `${name}(−x) = ${tn(a)} · (−x)${supN(n)}`),
          wl("Vereinfachen", `(−x)${supN(n)} = ${n % 2 === 0 ? "" : "−"}x${supN(n)}, also ${name}(−x) = ${powTxt(fm1, n)}.`),
        ]),
        hintRetry: n % 2 === 0
          ? `In (−x)${supN(n)} stecken ${n} Faktoren −x. Die ${n} Minuszeichen heben sich paarweise auf, das Ergebnis ist positiv.`
          : `In (−x)${supN(n)} stecken ${n} Faktoren −x. ${n - 1} Minuszeichen heben sich auf, eines bleibt: Das Ergebnis ist negativ.` },
      { ...step("Wie liegt der Graph?", [symChoice(rng, n, a)], `Vergleiche $${name}(-x)$ mit $${name}(x)$ aus dem Schritt davor: Sind die 2 Werte gleich oder entgegengesetzt?`, n % 2 === 0 ? "f(−x) = f(x): achsensymmetrisch" : "f(−x) = −f(x): punktsymmetrisch", symWl(n, a)),
        hintRetry: `Bei geradem Exponenten wird aus (−x)${supN(n)} wieder x${supN(n)}, bei ungeradem bleibt das Minus. Hier ist die Hochzahl ${n}.` },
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
      { ...step("Vereinfache zu a · xⁿ.", [fm([`${name}(x) = ${prodTex} = `, simp])], `Zerlege $${prodTex}$ in zwei Teile: Was machst du mit den Zahlen vor dem $x$, was mit den Hochzahlen?`, `${name}(x) = ${powTxt(a, n)}`, [
        wl("Faktoren", `${tn(p)} · ${tp(q)} = ${tn(a)}`),
        wl("Exponenten", `x${supN(i)} · x${supN(j)} = x${supN(n)}`),
      ]),
        hintRetry: `Die Zahlen ${tn(p)} und ${tp(q)} multiplizierst du zu ${tn(a)}. Die Hochzahlen zählst du danach zusammen.` },
      { ...step("Wie liegt der Graph?", [symChoice(rng, n, a)], `Von den 2 Möglichkeiten gerade oder ungerade: Welche hat die Hochzahl deiner Potenz für ${name}?`, n % 2 === 0 ? "gerade: achsensymmetrisch" : "ungerade: punktsymmetrisch", symWl(n, a)),
        hintRetry: `Bei der Hochzahl ${n} entscheidet nur, ob sie gerade oder ungerade ist. Der Faktor ${tn(a)} ändert an der Symmetrie nichts.` },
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
    { ...step("Wähle alle Terme, deren Graph punktsymmetrisch zum Ursprung ist.", [{ ...node, mistakes }], `Prüfe bei ${node.options[0]} nur die Hochzahl: Ist sie gerade oder ungerade?`,
      node.options.filter((_, i) => node.answer.includes(i)).join(", "),
      node.options.map((o, i) => wl(`Term ${i + 1}`, `${o}: Exponent ${info.get(o)!.n} ist ${info.get(o)!.n % 2 === 1 ? "ungerade → punktsymmetrisch ✓" : "gerade → achsensymmetrisch ✗"}`))),
      hintRetry: `Prüfe zuerst ${node.options[0]}: Die Hochzahl ist ${info.get(node.options[0])!.n}, also ${info.get(node.options[0])!.n % 2 === 1 ? "ungerade" : "gerade"}. Der Faktor davor spielt keine Rolle.` },
    (() => {
      const odd = coin(rng);
      const want = odd ? "punktsymmetrisch zum Ursprung" : "achsensymmetrisch zur y-Achse";
      const right = odd ? "wenn der Exponent n ungerade ist" : "wenn der Exponent n gerade ist";
      const wrong = odd ? ["wenn der Faktor a negativ ist", "wenn der Exponent n gerade ist", "wenn der Faktor a größer als 1 ist"] : ["wenn der Faktor a positiv ist", "wenn der Exponent n ungerade ist", "wenn der Faktor a kleiner als 1 ist"];
      return { ...step(`Begründe: Wann ist der Graph von a · xⁿ ${want}?`, [choice(rng, right, wrong, {
        [wrong[0]]: "Das Vorzeichen bzw. der Betrag von a ändert die Symmetrie nicht – sie spiegelt oder streckt nur.",
        [wrong[1]]: odd ? "Bei geradem n gilt (−x)ⁿ = xⁿ: achsensymmetrisch zur y-Achse." : "Bei ungeradem n gilt (−x)ⁿ = −xⁿ: punktsymmetrisch zum Ursprung.",
        [wrong[2]]: "Das Vorzeichen bzw. der Betrag von a ändert die Symmetrie nicht.",
      })], "Prüfe bei $a \\cdot x^{n}$ die 2 Fälle: Was wird aus $(-x)^{2}$ und was aus $(-x)^{3}$? Bleibt das Vorzeichen gleich oder wechselt es?", odd ? "Bei ungeradem n gilt f(−x) = −f(x)." : "Bei geradem n gilt f(−x) = f(x).", [
        wl("Bedingung", odd ? "Punktsymmetrie zum Ursprung heißt f(−x) = −f(x)." : "Achsensymmetrie zur y-Achse heißt f(−x) = f(x)."),
        wl("Exponent", odd ? "(−x)ⁿ = −xⁿ gilt genau für ungerade n." : "(−x)ⁿ = xⁿ gilt genau für gerade n."),
      ]),
        hintRetry: `Setze −x ein: $(-x)^{2}$ wird zu x², $(-x)^{3}$ bleibt −x³. Daraus folgt die Symmetrie.` };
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
    let xs: number[] | null = null;
    if (level === 1) {
      xs = pick(rng, [[-10, -5, 5, 10], [-10, -2, 2, 10], [-100, -10, 10, 100]].filter((l) => n <= 4 || l[3] <= 10));
      content.push(hTable(["x", ...xs], [[`${name}(x)`, ...xs.map((x) => r6(a * x ** n))]]));
    }
    const tablePair = (side: "links" | "rechts") => {
      const t = xs ?? [10, 100];
      return side === "rechts" ? [t[t.length - 1], t[t.length - 2]] : [t[0], t[1]];
    };
    const [l, r] = verhalten(a, n);
    return { steps: order.map((side) => ({ ...step(side === "rechts" ? "Wohin gehen die Funktionswerte für sehr große positive x?" : "Wohin gehen die Funktionswerte für sehr große negative x?",
      [...content, limLine(side, a, n)],
      level === 1 ? `Vergleiche in der Tabelle die Werte von ${name} bei $x = ${tn(tablePair(side)[0])}$ und $x = ${tn(tablePair(side)[1])}$: Groß positiv oder groß negativ?` : `Prüfe das Vorzeichen von $x^{${n}}$ auf dieser Seite: Was macht dann der Faktor $${texNum(a)}$?`,
      side === "rechts" ? `${name}(x) → ${INF[r]} für x → +∞` : `${name}(x) → ${INF[l]} für x → −∞`, explain(a, n, side)),
      hintRetry: level === 1
        ? `Bei x = ${tn(tablePair(side)[0])} steht in der Tabelle der Wert ${tn(r6(a * tablePair(side)[0] ** n))}. Ist dieser Wert groß positiv oder groß negativ?`
        : side === "rechts"
          ? `Bei x = 1000 ist x${supN(n)} sehr groß und positiv. Was macht der Faktor ${tn(a)} daraus?`
          : `Bei x = −1000 ist x${supN(n)} ${n % 2 === 0 ? "sehr groß und positiv" : "sehr groß und negativ"}. Was macht der Faktor ${tn(a)} daraus?` })) };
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
    { ...step("Welche Terme kommen infrage?", [text(`Der Graph von $${name}(x) = a \\cdot x^{n}$ verläuft für x → −∞ ${word(l0)} und für x → +∞ ${word(r0)}.`), { ...node, mistakes }],
      `Rechts geht der Graph ${word(r0)}: Welches Vorzeichen muss $a$ dann haben? Vergleiche anschließend die 2 Seiten.`, node.options.filter((_, i) => node.answer.includes(i)).join(", "),
      node.options.map((o, i) => wl(`Term ${i + 1}`, `${o}: ${node.answer.includes(i) ? "passt ✓" : "passt nicht ✗"}`))),
      hintRetry: `Rechts geht der Graph ${word(r0)}: Dafür muss a ${r0 === 1 ? "positiv" : "negativ"} sein. Sortiere die Terme nach diesem Vorzeichen.` },
    { ...step("Was folgt für n und a?", [text("n ist ", sel(["gerade", "ungerade"], needN), ", a ist ", sel(["positiv", "negativ"], needA, [{ option: needA === 0 ? 1 : 0, message: needA === 0 ? "Rechts geht der Graph nach oben – a ist positiv." : "Rechts geht der Graph nach unten – a ist negativ." }]), ".")],
      `Links geht der Graph ${word(l0)}, rechts ${word(r0)}: Was folgt aus den 2 Seiten für $n$ und $a$?`, `n ${needN === 0 ? "gerade" : "ungerade"}, a ${needA === 0 ? "positiv" : "negativ"}`, [
        wl("Exponent", l0 === r0 ? "Beide Seiten gehen in dieselbe Richtung: n ist gerade." : "Die Seiten gehen in entgegengesetzte Richtungen: n ist ungerade."),
        wl("Faktor a", r0 === 1 ? "Rechts geht der Graph nach oben: a ist positiv." : "Rechts geht der Graph nach unten: a ist negativ."),
      ]),
      hintRetry: `Rechts geht der Graph ${word(r0)}: Damit ist a ${needA === 0 ? "positiv" : "negativ"}. Was folgt aus den beiden Seiten für n?` },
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
      level === 2 ? { ...evalStepFull(termShow, { x: tn(x0) }, {
        instruction: `Berechne den Funktionswert $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, n)}$ ein und rechne Schritt für Schritt.`,
        before: [mathC(eqTex(name, a, n))],
        hint: `Setze $x = ${texNum(x0)}$ in Klammern in $${powTex(a, n)}$ ein: Was ergibt zuerst $(${texNum(x0)})${supN(n)}$?`,
        explanation: `${name}(${tn(x0)}) = ${valTxt(fx)}`,
        worked: wFirst,
      }), hintRetry: `Bei ${tp(x0)}${supN(n)} multiplizierst du ${n} Faktoren ${tn(x0)}; erst danach kommt der Faktor ${tn(a)}.` } : { ...step(`Berechne den Funktionswert an der Stelle ${tn(x0)}.`, [mathC(eqTex(name, a, n)), text(`${name}(${tn(x0)}) = `, fxGap)], `Berechne zuerst ${tp(x0)}${supN(n)}: Ist das Ergebnis positiv oder negativ?`,
        `${name}(${tn(x0)}) = ${valTxt(fx)}`, wFirst),
        hintRetry: `Schreibe ${tp(x0)}${supN(n)} als ${n} Faktoren ${tn(x0)}. ${x0 < 0 ? (n % 2 === 0 ? "Eine gerade Anzahl negativer Faktoren ergibt ein positives Ergebnis." : "Eine ungerade Anzahl negativer Faktoren ergibt ein negatives Ergebnis.") : "Alle Faktoren sind positiv."}` },
      { ...step("Liegt der Punkt auf, oberhalb oder unterhalb des Graphen?", [text(`Der Punkt $${P}$ liegt …`), posSel(rng, state, yP, fx)], `Vergleiche die $y$-Koordinate $${vTex(yP)}$ mit dem Funktionswert, den du gerade berechnet hast: Liegt der Punkt darüber oder darunter?`,
        `${valTxt(yP)} ${state === 0 ? "=" : state === 1 ? ">" : "<"} ${valTxt(fx)}: ${POS[state]}`, [
          wl("Vergleich", `Funktionswert ${name}(${tn(x0)}) = ${valTxt(fx)}, y-Koordinate des Punktes: ${valTxt(yP)}.`),
          wl("Ergebnis", state === 0 ? "Beide Werte sind gleich: Der Punkt liegt auf dem Graphen." : state === 1 ? "Die y-Koordinate ist größer: Der Punkt liegt oberhalb." : "Die y-Koordinate ist kleiner: Der Punkt liegt unterhalb."),
        ]),
        hintRetry: `Der Funktionswert ist ${valTxt(fx)}, die y-Koordinate des Punktes ist ${valTxt(yP)}. Welcher der beiden Werte ist größer?` },
    ];
    if (level === 2) {
      const y1 = val(powVal(a, n, x1));
      steps.push({ ...evalStepFull(termShow, { x: tn(x1) }, {
        instruction: `Der Punkt $Q\\left(${texNum(x1)} \\mid y\\right)$ liegt auf dem Graphen von ${name}. Berechne y: Setze $x = ${texNum(x1)}$ in den Term $${powTex(a, n)}$ ein und rechne Schritt für Schritt.`,
        hint: `Setze $x = ${texNum(x1)}$ in Klammern in $${powTex(a, n)}$ ein: Welche Höhe hat der Graph dort?`,
        explanation: `y = ${name}(${tn(x1)}) = ${valTxt(y1)}`,
        worked: [
          wl("Einsetzen", `y = ${name}(${tn(x1)}) = ${a === 1 ? "" : tn(a) + " · "}${tp(x1)}${supN(n)}`),
          wl("Ausrechnen", `y = ${valTxt(y1)}`),
        ],
      }), hintRetry: `Setze x = ${tn(x1)} mit Klammern ein: ${tp(x1)}${supN(n)} sind ${n} Faktoren ${tn(x1)}. Danach kommt der Faktor ${tn(a)}.` });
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
      { ...step("Forme nach xⁿ um.", [fm([`${name}(x) = ${powTex(a, n)} \\text{ und } ${name}(x) = ${texNum(y0)} \\quad\\Rightarrow\\quad x^{${n}} = `, num(xn, { width: 5, mistakes: mks(xn, [
        mk(r6(y0 * a), "Um a zu beseitigen, musst du durch a teilen, nicht mit a multiplizieren.", "a · xⁿ = y: Teile beide Seiten durch a.", "pot.mal-statt-geteilt", { row: 1, short: "Beide Seiten durch a teilen." }),
        mk(y0, "Das ist der y-Wert. Erst durch a teilen, um xⁿ allein zu erhalten.", "a steht als Faktor vor xⁿ.", "pot.a-vergessen", { row: 1, short: "y noch durch a teilen." }),
      ]) })])], `Die Gleichung lautet ${powTxt(a, n)} = ${tn(y0)}. Womit teilst du beide Seiten, damit $x^{${n}}$ allein steht?`, `x${supN(n)} = ${tn(y0)} : ${tp(a)} = ${tn(xn)}`, [
        wl("Gleichung", `${powTxt(a, n)} = ${tn(y0)}`),
        wl("Durch a teilen", `x${supN(n)} = ${tn(y0)} : ${tp(a)} = ${tn(xn)}`),
      ]),
        hintRetry: `Schreibe ${powTxt(a, n)} = ${tn(y0)} als x${supN(n)} = ${tn(y0)} : ${tp(a)}. Den Quotienten rechnest du danach aus.` },
      { ...step("Bestimme x.", [{ t: "solset", answer: sols, fields: 2, signed: true, mistakes: [
        { value: xn, message: `Das ist xⁿ – gesucht ist x selbst: Welche Zahl hoch ${n} ergibt ${tn(xn)}?`, why: "Nach dem Umformen steht xⁿ auf der linken Seite; jetzt musst du die n-te Wurzel ziehen." },
      ].filter((m) => !sols.includes(m.value)) }],
        `Du hast $x^{${n}} = ${tn(y0)} : ${tp(a)}$ erhalten. Welche Zahlen hoch ${n} ergeben diesen Wert?`,
        none ? "keine Lösung" : sols.map(tn).join(" und "), none ? [
          wl("Vorzeichen", `x${supN(n)} = ${tn(xn)} ist negativ, aber eine Potenz mit geradem Exponenten ist nie negativ.`),
          wl("Ergebnis", "Es gibt keine Lösung: L = { }."),
        ] : [
          wl("Wurzel ziehen", `x${supN(n)} = ${tn(xn)} → Betrag von x: ${root}, denn ${root}${supN(n)} = ${tn(root ** n)}.`),
          wl("Vorzeichen", n % 2 === 0 ? `Bei geradem Exponenten passen +${root} und −${root}.` : `Bei ungeradem Exponenten gibt es nur ${tn(x1)}.`),
        ]),
        hintRetry: none
          ? `Rechne ${tp(-root)}${supN(n)} und ${tp(root)}${supN(n)} aus: Welches Vorzeichen haben beide?`
          : `Ziehe aus x${supN(n)} = ${tn(xn)} die ${n}-te Wurzel. ${n % 2 === 0 ? "Prüfe danach beide Vorzeichen." : "Bei ungeradem Exponenten gibt es nur eine Lösung."}` },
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
      { ...step(`Berechne ${tp(x0)}${supN(n)}.`, [text(`${tp(x0)}${supN(n)} = `, num(xn, { width: 5, mistakes: powMistakes(x0, n, 1) }))],
        `Setze $x = ${texNum(x0)}$ in Klammern in $x^{${n}}$ ein: Wie viele Faktoren ${tn(x0)} multiplizierst du?`, `${tp(x0)}${supN(n)} = ${tn(xn)}`, [
          wl("Einsetzen", `x = ${tn(x0)} in xⁿ: ${tp(x0)}${supN(n)}`),
          wl("Ausrechnen", `${tp(x0)}${supN(n)} = ${tn(xn)}`),
        ]),
        hintRetry: `Schreibe ${tp(x0)}${supN(n)} als ${n} Faktoren ${tn(x0)}. ${x0 < 0 ? (n % 2 === 0 ? "Eine gerade Anzahl negativer Faktoren ergibt ein positives Ergebnis." : "Eine ungerade Anzahl negativer Faktoren ergibt ein negatives Ergebnis.") : "Alle Faktoren sind positiv."}` },
      { ...step("Bestimme a.", [text(`a · ${tp(xn)} = ${tn(y0)}, also a = `, aGap(a, n, x0, y0))], `In $a \\cdot x^{${n}} = ${tn(y0)}$ steht $a$ als Faktor. Womit teilst du beide Seiten?`, `a = ${tn(y0)} : ${tp(xn)} = ${tn(a)}`, [
        wl("Gleichung", `a · ${tp(xn)} = ${tn(y0)}`),
        wl("Teilen", `a = ${tn(y0)} : ${tp(xn)} = ${tn(a)}`),
      ]),
        hintRetry: `Aus a · ${tp(xn)} = ${tn(y0)} wird a = ${tn(y0)} : ${tp(xn)}. Rechne diesen Quotienten aus.` },
      { ...step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4, mistakes: mks(a, [mk(xn, "Das ist die Potenz, nicht der Faktor a.", "a steht als Faktor vor xⁿ.", "term.potenz-statt-a", { row: 0, short: "a ist der Faktor vor der Potenz." })]) }), ` \\cdot x^{${n}}`])], `Setze den Faktor und die Hochzahl aus den Schritten davor in $a \\cdot x^{${n}}$ ein.`,
        `${name}(x) = ${powTxt(a, n)}`, [wl("Ergebnis", `${name}(x) = ${powTxt(a, n)}`), wl("Probe", `${name}(${tn(x0)}) = ${tn(a)} · ${tp(xn)} = ${tn(y0)} ✓`)]),
        hintRetry: `Setze x = ${tn(x0)} in ${name}(x) = a · xⁿ ein: Kommt der y-Wert von P heraus?` },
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
      { ...step("Bilde den Quotienten der y-Werte.", [text(`${tn(yb)} : ${tp(ya)} = `, num(quot, { width: 5, mistakes: mks(quot, [
        mk(r6(ya / yb), "Teile den y-Wert von B durch den y-Wert von A.", "Der Quotient yB : yA gibt (xB : xA)ⁿ – die andere Reihenfolge ergibt den Kehrwert.", "term.kehrwert", { row: 1, short: "yB : yA, nicht yA : yB." }),
        mk(r6(yb - ya), "Gefragt ist der Quotient, nicht die Differenz.", "Beim Teilen fällt a heraus; beim Subtrahieren nicht.", "term.differenz", { row: 1, short: "Quotient statt Differenz." }),
      ]) }))], `A und B haben die $y$-Werte ${tn(ya)} und ${tn(yb)}. Welche Rechnung mit beiden lässt $a$ verschwinden?`, `${tn(yb)} : ${tp(ya)} = ${tn(quot)}`, [
        wl("Gleichungen", `A: a · ${tp(xa)}ⁿ = ${tn(ya)}  und  B: a · ${tp(xb)}ⁿ = ${tn(yb)} (n noch unbekannt)`),
        wl("Quotient", `${tn(yb)} : ${tp(ya)} = ${tn(quot)}; dabei kürzt sich a weg.`),
      ]),
        hintRetry: `Schreibe den Bruch ${tn(yb)} : ${tp(ya)}. Beim Teilen der beiden Gleichungen kürzt sich a weg.` },
      { ...step("Bestimme n.", [text(`Die x-Werte haben den Quotienten ${tn(xb)} : ${tp(xa)} = ${tn(r)}. Es gilt ${tp(r)}ⁿ = ${tn(quot)}, also n = `, num(n, { width: 2, mistakes: mks(n, [
        mk(Math.abs(quot), "Das ist der Wert der Potenz – gesucht ist die Hochzahl.", "rⁿ = Quotient: Welche Hochzahl passt?", "term.potenz-statt-n", { row: 1, short: "Gesucht ist die Hochzahl n." }),
        mk(r6(quot / r), "Der Exponent ist die Hochzahl, nicht ein Quotient.", "Probiere n = 2, 3, 4 … aus.", "term.n-geteilt", { row: 1, short: "Hochzahl ausprobieren." }),
      ]) }))], `Welche Hochzahl macht aus ${tn(r)} den Wert ${tn(quot)}? Probiere aus.`, `${tp(r)}${supN(n)} = ${tn(quot)}, also n = ${n}`, [
        wl("Quotient der x-Werte", `(${tn(xb)} : ${tp(xa)})ⁿ = ${tp(r)}ⁿ`),
        wl("Ausprobieren", `${tp(r)}${supN(n)} = ${tn(quot)} → n = ${n}.`),
      ]),
        hintRetry: `Der Quotient der x-Werte ist ${tn(xb)} : ${tp(xa)} = ${tn(r)}. Probiere, welche Hochzahl aus ${tn(r)} den Quotienten der y-Werte macht.` },
      { ...step("Bestimme a.", [text(`Setze A ein: a · ${tp(xa)}${supN(n)} = ${tn(ya)}, also a = `, aGap(a, n, xa, ya))], `In $a \\cdot ${tp(r6(xa ** n))} = ${tn(ya)}$ steht $a$ als Faktor. Womit teilst du beide Seiten?`, `a = ${tn(ya)} : ${tp(r6(xa ** n))} = ${tn(a)}`, [
        wl("Potenz", `${tp(xa)}${supN(n)} = ${tn(r6(xa ** n))}`),
        wl("Teilen", `a = ${tn(ya)} : ${tp(r6(xa ** n))} = ${tn(a)}`),
      ]),
        ...(r6(xa ** n) === 1 ? {} : { hintRetry: `Setze A ein: a · ${tp(xa)}${supN(n)} = ${tn(ya)}. Teile beide Seiten durch die Potenz ${tp(r6(xa ** n))}.` }) },
      { ...step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4 }), ` \\cdot x^{`, num(n, { width: 2 }), "}"])], `Trage in $${name}(x)$ den Faktor in die erste der 2 Lücken ein und behalte die Hochzahl aus dem Schritt davor bei.`, `${name}(x) = ${powTxt(a, n)}`, [
        wl("Ergebnis", `${name}(x) = ${powTxt(a, n)}`),
        wl("Probe an B", `${tn(a)} · ${tp(xb)}${supN(n)} = ${tn(yb)} ✓`),
      ]),
        hintRetry: `Setze x = ${tn(xb)} in ${name}(x) = a · xⁿ ein: Kommt der y-Wert von B heraus?` },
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
      { ...step("Schreibe als Bruch.", [fm([`${name}(x) = ${powTex(a, -n)} = \\frac{`, num(a, { width: 3, mistakes: mks(a, [mk(-a, "Das Vorzeichen des Faktors bleibt: a steht einfach im Zähler.", "a · x⁻ⁿ = a : xⁿ – a bleibt im Zähler.", "hyp.a-vorzeichen", { row: 1, short: "a bleibt mit seinem Vorzeichen im Zähler." }), mk(1, "Der Faktor a steht mit im Zähler – nur x wandert in den Nenner.", "a · x⁻ⁿ = a · (1 : xⁿ) = a : xⁿ.", "hyp.a-vergessen", { row: 1, short: "a gehört in den Zähler." })]) }), ...(n === 1 ? ["}{x}"] : ["}{x^{", num(n, { width: 3, mistakes: mks(n, [mk(-n, "Im Nenner steht die Potenz mit positivem Exponenten: Das Minus im Exponenten bedeutet Kehrwert.", "x⁻ⁿ = 1 : xⁿ.", "hyp.minus-im-nenner", { row: 0, short: "x⁻ⁿ = 1 : xⁿ." })]) }), "}}"])])],
        `Was bedeutet $x^{-${n}}$? Was gehört dann in den Zähler, was unter den Bruchstrich?`, `${tn(a)} · x${supN(-n)} = ${tn(a)} : x${supN(n)}`, [
          wl("Regel", "x⁻ⁿ = 1 : xⁿ"),
          wl("Mit Faktor", `${tn(a)} · x${supN(-n)} = ${tn(a)} : x${supN(n)}`),
        ]),
        hintRetry: `Schreibe x${supN(-n)} als 1 : x${supN(n)}: Nur das x wandert in den Nenner. Der Faktor davor bleibt im Zähler.` },
      { ...step(`Berechne ${name}(${x0}).`, [mathC(eqTex(name, a, -n)), text(`${name}(${x0}) = `, num(v, { width: 4, mistakes: hypMistakes(a, n, x0) }))], `Setze $x = ${x0}$ in $${tn(a)} : x^{${n}}$ ein: Was ergibt ${tn(x0)}${supN(n)}?`, `${name}(${x0}) = ${tn(a)} : ${tn(x0 ** n)} = ${tn(v)}`, hypWl(name, a, n, x0)),
        hintRetry: `Im Nenner steht x${supN(n)}: Berechne zuerst ${tn(x0)}${supN(n)}. Danach teilst du ${tn(a)} durch diesen Wert.` },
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
      { ...evalStepFull(`${a === 1 ? "" : a === -1 ? "−" : tn(a)}x${supN(-n)}`, { x: tn(x0) }, {
        instruction: `Berechne $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, -n)}$ ein und rechne Schritt für Schritt.`,
        before: [mathC(eqTex(name, a, -n))],
        hint: `Setze $x = ${texNum(x0)}$ in Klammern ein: Was wird aus $(${texNum(x0)})^{-${n}}$?`,
        explanation: `${name}(${tn(x0)}) = ${valTxt(fx)}`,
        worked: hypWl(name, a, n, x0),
      }), hintRetry: `Schreibe $(${texNum(x0)})^{-${n}}$ zuerst als Bruch: 1 : ${tp(x0)}${supN(n)}. Danach kommt der Faktor ${tn(a)}.` },
      { ...step("Liegt der Punkt auf, oberhalb oder unterhalb des Graphen?", [text(`Der Punkt $P\\left(${texNum(x0)} \\mid ${vTex(yP)}\\right)$ liegt …`), posSel(rng, state, yP, fx)], `Vergleiche die $y$-Koordinate $${vTex(yP)}$ mit dem Funktionswert, den du gerade berechnet hast: Liegt der Punkt darüber oder darunter?`,
        `${valTxt(yP)} ${state === 0 ? "=" : state === 1 ? ">" : "<"} ${valTxt(fx)}: ${POS[state]}`, [
          wl("Vergleich", `Funktionswert ${name}(${tn(x0)}) = ${valTxt(fx)}, y-Koordinate des Punktes: ${valTxt(yP)}.`),
          wl("Ergebnis", state === 0 ? "Beide Werte sind gleich: Der Punkt liegt auf dem Graphen." : state === 1 ? "Die y-Koordinate ist größer: Der Punkt liegt oberhalb." : "Die y-Koordinate ist kleiner: Der Punkt liegt unterhalb."),
        ]),
        hintRetry: `Der Funktionswert ist ${valTxt(fx)}, die y-Koordinate des Punktes ist ${valTxt(yP)}. Welcher der beiden Werte ist größer?` },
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
        { ...step("Forme nach xⁿ um.", [fm([`${powTex(a, -n)} = ${vTex(y0)} \\quad\\Rightarrow\\quad x^{${n}} = `, num(xn, { width: 5, mistakes: mks(xn, [
          mk(r6(y0 / a), "Bei a : xⁿ = y gilt xⁿ = a : y – nicht y : a.", "Aus a : xⁿ = y folgt a = y · xⁿ und damit xⁿ = a : y.", "hyp.kehrwert", { row: 1, short: "xⁿ = a : y, nicht y : a." }),
          mk(r6(a * y0), "Multipliziere beide Seiten mit xⁿ und teile dann durch y.", "a : xⁿ = y → a = y · xⁿ → xⁿ = a : y.", "hyp.mal-statt-geteilt", { row: 1, short: "xⁿ = a : y." }),
        ]) })])], `Aus $${powTex(a, -n)} = ${vTex(y0)}$ wird ein Bruch. Womit multiplizierst du beide Seiten, um $x^{${n}}$ zu isolieren?`, `x${supN(n)} = ${tn(a)} : ${tp(y0)} = ${tn(xn)}`, [
          wl("Als Bruch", `${tn(a)} : x${supN(n)} = ${valTxt(y0)}`),
          wl("Umstellen", `x${supN(n)} = ${tn(a)} : ${tp(y0)} = ${tn(xn)}`),
        ]),
        hintRetry: `Schreibe ${powTxt(a, -n)} als ${tn(a)} : x${supN(n)}, dann steht dort ${tn(a)} : x${supN(n)} = ${valTxt(y0)}. Wie bekommst du x${supN(n)} allein?` },
        { ...step("Bestimme x.", [{ t: "solset", answer: sols, fields: 2, signed: true, decimal: true, mistakes: [
          { value: xn, message: `Das ist xⁿ – gesucht ist x selbst.`, why: "Nach dem Umformen steht xⁿ links; jetzt musst du die n-te Wurzel ziehen." },
        ].filter((m) => !sols.includes(m.value)) }],
          `Du hast $x^{${n}} = ${tn(y0)} : ${tp(a)}$ erhalten. Welche Zahlen hoch ${n} ergeben diesen Wert?`,
          none ? "keine Lösung" : sols.map(tn).join(" und "), none ? [
            wl("Vorzeichen", `x${supN(n)} = ${tn(xn)} ist negativ, aber eine Potenz mit geradem Exponenten ist nie negativ.`),
            wl("Ergebnis", "Es gibt keine Lösung: L = { }."),
          ] : [
            wl("Wurzel ziehen", `x${supN(n)} = ${tn(xn)} → Betrag von x: ${tn(root)}, denn ${tn(root)}${supN(n)} = ${tn(r6(root ** n))}.`),
            wl("Vorzeichen", n % 2 === 0 ? `Bei geradem Exponenten passen +${tn(root)} und −${tn(root)}.` : `Bei ungeradem Exponenten gibt es nur ${tn(x1)}.`),
          ]),
          hintRetry: none
            ? `Rechne ${tp(-root)}${supN(n)} und ${tp(root)}${supN(n)} aus: Welches Vorzeichen haben beide?`
            : `Teile zuerst ${tn(a)} durch ${tp(y0)}: Dann steht dort x${supN(n)} = ${tn(xn)}. Ziehe jetzt die ${n}-te Wurzel.` },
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
    { ...evalTermStep(`${tp(x0)}${supN(-n)}`, {
      instruction: `Berechne $\\left(${texNum(x0)}\\right)^{${-n}}$ und rechne Schritt für Schritt.`,
      hint: `Schreibe $(${texNum(x0)})^{-${n}}$ als Bruch: Womit kehrst du ${tn(x0)} um?`,
      explanation: `${tp(x0)}${supN(-n)} = 1 : ${tp(r6(x0 ** n))} = ${valTxt(pw)}`,
      title: "Kehrwert und Potenz",
      intro: "Ein negativer Exponent bedeutet den Kehrwert: x⁻ⁿ = 1 : xⁿ.",
    }), hintRetry: `Schreibe ${tp(x0)}${supN(-n)} als 1 : ${tp(x0)}${supN(n)}. Berechne zuerst ${tp(x0)}${supN(n)}.` },
    { ...evalStepFull(`${a === 1 ? "" : a === -1 ? "−" : tn(a)}x${supN(-n)}`, { x: tn(x0) }, {
      instruction: `Berechne $${name}(${texNum(x0)})$. Setze $x = ${texNum(x0)}$ in den Term $${powTex(a, -n)}$ ein und rechne Schritt für Schritt.`,
      before: [mathC(eqTex(name, a, -n))],
      hint: `Multipliziere deinen Potenzwert von eben mit ${tn(a)}: Welches Vorzeichen bekommt das Ergebnis?`,
      explanation: `${name}(${tn(x0)}) = ${tp(a)} · ${tp(pw)} = ${valTxt(fx)}`,
      worked: [
        wl("Potenz", `${tp(x0)}${supN(-n)} = ${valTxt(pw)}`),
        wl("Mit a", `${tp(a)} · ${tp(pw)} = ${valTxt(fx)}`),
      ],
    }), hintRetry: `Rechne zuerst ${tp(x0)}${supN(-n)} = ${valTxt(pw)}. Multipliziere das mit ${tp(a)}, und achte auf das Vorzeichen.` },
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
      { ...step("Wie liegt der Graph zum Koordinatensystem?", [head, symChoiceH], `Setze in $${name}(x) = ${powTex(a, -n)}$ einmal $-x$ ein: Bleibt der Wert gleich oder wechselt sein Vorzeichen?`, n % 2 === 0 ? "achsensymmetrisch" : "punktsymmetrisch", wo),
        hintRetry: `Setze −x ein: ${name}(−x) = ${a === 1 ? "" : a === -1 ? "−" : `${tn(a)} · `}1/(−x)${n === 1 ? "" : supN(n)} = ${((c) => (c === 1 ? "" : c === -1 ? "−" : `${tn(c)} · `))(n % 2 === 0 ? a : -a)}1/x${n === 1 ? "" : supN(n)}. Vergleiche dann ${name}(x) und ${name}(−x).` },
      { ...step("Auf welcher Seite der x-Achse liegt der Graph?", [head, textLine], `Prüfe bei $x = 1$ und bei $x = -1$ das Vorzeichen von $${powTex(a, -n)}$: Ist es auf beiden Seiten gleich?`, `x > 0: ${SIDE[posSide]}, x < 0: ${SIDE[negSide]}`, wo),
        hintRetry: `Bei x = 1 ist ${powTxt(a, -n)} = ${tn(a)}. Prüfe nun bei x = −1, ob der Wert gleich bleibt oder das Vorzeichen wechselt.` },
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
    { ...step("Welche Symmetrie hat der Graph?", [text(`Die Tabelle gehört zu einer Potenzfunktion ${name} mit negativem Exponenten.`), hTable(["x", ...all], [[`${name}(x)`, ...all.map((x) => (isGap(x) ? "?" : tn(fx(x))))]]), symChoice(rng, -n, a)], `Vergleiche die Tabellenwerte bei $x = ${tn(outer)}$ und $x = ${tn(-outer)}$: Sind sie gleich oder entgegengesetzt?`, n % 2 === 0 ? "achsensymmetrisch" : "punktsymmetrisch", symWl(-n, a)),
      hintRetry: `In der Tabelle stehen ${name}(${tn(outer)}) = ${tn(fx(outer))} und ${name}(${tn(-outer)}) = ${tn(fx(-outer))}. Sind diese beiden Werte gleich oder entgegengesetzt?` },
    { ...step("Ergänze die Wertetabelle mithilfe der Symmetrie.", [
      hTable(["x", ...all], [[`${name}(x)`, ...cells]]),
    ], `Für $x = ${tn(gapsList[0])}$ fehlt der Wert in der Tabelle von ${name}. Welcher Tabellenwert auf der Gegenseite hilft dir?`, gapsList.map((x) => `${name}(${tn(x)}) = ${tn(fx(x))}`).join(", "), [
      wl("Symmetrie erkennen", `Bei ${tn(outer)} und ${tn(-outer)} stehen ${n % 2 === 0 ? "gleiche" : "entgegengesetzte"} Werte: ${n % 2 === 0 ? "f(−x) = f(x)" : "f(−x) = −f(x)"}.`),
      wl("Werte übertragen", gapsList.map((x) => `${name}(${tn(x)}) = ${tn(fx(x))}`).join("; ")),
    ]),
      hintRetry: n % 2 === 0
        ? `Für x = ${tn(gapsList[0])} hilft der Tabellenwert bei x = ${tn(-gapsList[0])}. Bei geradem Exponenten ist er genauso groß.`
        : `Für x = ${tn(gapsList[0])} steht bei x = ${tn(-gapsList[0])} der Wert ${tn(fx(-gapsList[0]))}. Bei ungeradem Exponenten wechselt nur das Vorzeichen.` },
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
      step("Wähle die Geraden, denen sich der Graph immer weiter annähert.", [coord(win, { graphs: splitGraphs(`(${a1})*x^(${-n})`, win, { label: name }) }), { ...node, mistakes }], `Gehe am Graphen von ${name} weit nach rechts: Welcher Geraden nähert er sich? Und nahe $x = 0$?`, "y = 0 (x-Achse) und x = 0 (y-Achse)", [
        wl("Für große x", "Die Werte kommen der 0 immer näher: Der Graph nähert sich der Geraden y = 0 (x-Achse)."),
        wl("Nahe 0", "Die Werte wachsen über alle Grenzen: Der Graph nähert sich der Geraden x = 0 (y-Achse)."),
        wl("Keine Asymptote", "Eine Gerade, die der Graph schneidet oder von der er sich wieder entfernt, ist keine Asymptote."),
      ]),
      step("Ergänze.", [fm([`x \\to +\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Bei sehr großen x ist 1 : xⁿ sehr klein, aber positiv – der Wert geht gegen 0.", 2: "Durch große Zahlen zu teilen macht den Wert klein, nicht groß." })])],
        `Rechne bei ${name} mit $x = 100$: Was wird aus $1 : x^{${n}}$, wenn $x$ sehr groß wird?`, `${name}(x) → 0 für x → +∞`, [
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
      { ...step("Wohin gehen die Funktionswerte, wenn x von rechts gegen 0 geht?", [graph, fml("x \\to 0^{+}:", lim.zeroPlus, wrongLim("0+"))], `Gehe bei ${name} auf der rechten Seite der $y$-Achse immer näher an $x = 0$: Steigt der Graph dabei oder fällt er?`, `${name}(x) → ${LIM[lim.zeroPlus]}`, near0),
        hintRetry: `Bei x = 0,01 ist x${supN(n)} eine sehr kleine positive Zahl. Der Bruch ${tn(a)} : x${supN(n)} wird dann betragsmäßig groß, sein Vorzeichen kommt von ${tn(a)}.` },
      { ...step("Wohin gehen die Funktionswerte, wenn x von links gegen 0 geht?", [graph, fml("x \\to 0^{-}:", lim.zeroMinus, wrongLim("0-"))], `Gehe bei ${name} auf der linken Seite der $y$-Achse immer näher an $x = 0$: Steigt der Graph dabei oder fällt er?`, `${name}(x) → ${LIM[lim.zeroMinus]}`, near0),
        hintRetry: `Bei x = −0,01 ist x${supN(n)} ${n % 2 === 0 ? "positiv" : "negativ"} und sehr klein. Der Bruch wird betragsmäßig groß, sein Vorzeichen folgt aus ${tn(a)} und x${supN(n)}.` },
      { ...step("Was passiert für sehr große x?", [graph, fm([`x \\to +\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Für große x wird der Wert dem Betrag nach sehr klein.", 2: "Für große x wird der Wert dem Betrag nach sehr klein." })]), fm([`x \\to -\\infty: \\quad ${name}(x) \\to `, limSel(0, { 1: "Auch links wird der Wert dem Betrag nach sehr klein.", 2: "Auch links wird der Wert dem Betrag nach sehr klein." })])], `Setze $x = 100$ und $x = -100$ in ${name} ein: Nähern sich die Werte einem festen Wert oder wachsen sie?`, `${name}(x) → 0 für x → ±∞`, far),
        hintRetry: `Bei x = 100 ist x${supN(n)} sehr groß, also wird ${tn(a)} : x${supN(n)} sehr klein. Bei x = −100 ist es genauso.` },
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
    { ...step("Bestimme die Vorzeichen der Funktionswerte.", [mathC(eqTex(name, a, -n)), text(`Für kleine x > 0 ist ${name}(x) `, sel(POSNEG, wpos, wrongSign("pos", wpos)), `, für kleine x < 0 ist ${name}(x) `, sel(POSNEG, wneg, wrongSign("neg", wneg)), ".")],
      `Setze $x = 0{,}01$ und $x = -0{,}01$ ein: Welches Vorzeichen hat $${powTex(a, -n)}$ jeweils?`, `x > 0: ${POSNEG[wpos]}, x < 0: ${POSNEG[wneg]}`, [
        wl("Rechts", `Für x > 0 ist x${supN(n)} positiv; mit a = ${tn(a)} ist der Wert ${POSNEG[wpos]}.`),
        wl("Links", n % 2 === 0 ? `Für x < 0 ist x${supN(n)} wegen des geraden Exponenten positiv: Wert ${POSNEG[wneg]}.` : `Für x < 0 ist x${supN(n)} negativ: Wert ${POSNEG[wneg]}.`),
      ]),
      hintRetry: `Bei x = 0,01 ist x${supN(n)} positiv, bei x = −0,01 ist es ${n % 2 === 0 ? "positiv" : "negativ"}. Der Faktor ${tn(a)} entscheidet, welches Vorzeichen der Funktionswert bekommt.` },
    { ...step("Was passiert nahe der y-Achse?", [mathC(eqTex(name, a, -n)), fm([`x \\to 0^{+}: \\quad ${name}(x) \\to `, limSel(lim.zeroPlus, { 0: ZERO_MSG, [lim.zeroPlus === 2 ? 1 : 2]: "Prüfe das Vorzeichen der Werte für kleine positive x." })]), fm([`x \\to 0^{-}: \\quad ${name}(x) \\to `, limSel(lim.zeroMinus, { 0: ZERO_MSG, [lim.zeroMinus === 2 ? 1 : 2]: "Prüfe das Vorzeichen der Werte für kleine negative x." })])],
      `Nahe $x = 0$ wird der Betrag bei ${name} groß. Vergleiche die Vorzeichen rechts und links der $y$-Achse.`, `rechts ${LIM[lim.zeroPlus]}, links ${LIM[lim.zeroMinus]}`, [
        wl("Betrag", "Durch sehr kleine Zahlen teilen: Der Betrag der Werte wird beliebig groß."),
        wl("Vorzeichen", `Rechts ${POSNEG[wpos]}, links ${POSNEG[wneg]}: rechts ${LIM[lim.zeroPlus]}, links ${LIM[lim.zeroMinus]}.`),
      ]),
      hintRetry: `Bei x = 0,01 ist ${tn(a)} : x${supN(n)} ${a > 0 ? "positiv" : "negativ"} und dem Betrag nach schon sehr groß. ${n % 2 === 0 ? "Rechts und links ist das Vorzeichen gleich." : "Rechts und links unterscheidet sich nur das Vorzeichen."}` },
    { ...step("Bestimme die Wertemenge.", [mathC(eqTex(name, a, -n)), choice(rng, WOPT[wantW], WOPT.filter((_, i) => i !== wantW), Object.fromEntries(Object.entries(wMsgs).filter(([k]) => k !== WOPT[wantW])))],
      `Kommen bei ${name} beide Vorzeichen vor? Wird der Wert 0 irgendwo erreicht?`, n % 2 === 1 ? "W = ℝ ∖ {0}" : a > 0 ? "ℝ⁺" : "ℝ⁻", [
        wl("Vorzeichen", n % 2 === 1 ? "Links und rechts haben die Werte verschiedene Vorzeichen: positive und negative Werte kommen vor." : `Alle Werte haben dasselbe Vorzeichen (${a > 0 ? "positiv" : "negativ"}).`),
        wl("Null", "a : xⁿ ist nie 0, also gehört 0 nicht zur Wertemenge."),
      ]),
      hintRetry: `Für x = 1 ist ${name}(1) = ${tn(a)}, für x = −1 ist ${name}(−1) = ${tn(a * (-1) ** n)}. Welche Vorzeichen kommen damit vor?` },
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
  const steps: Step[] = [{ ...step("Ordne jeder Funktionsgleichung ihren Graphen zu.", [{ t: "match", left, right: LETTERS.slice(0, 4), answer, rightCards: cards, mistakes }],
    level === 1 ? `Beginne mit ${left[0]}: Liegen die beiden Äste auf derselben Seite der $x$-Achse?` : level === 2 ? `Beginne mit ${left[0]}: Welchen $y$-Wert hat dieser Graph bei $x = 1$?` : `Vergleiche ${left[0]} bei $x = 1$ und $x = 2$: Wie schnell nähert sich der Graph den Achsen?`,
    asked.map((i, k) => `${names[k]} → ${LETTERS[cardPos[i]]}`).join(", "),
    asked.map((i, k) => wl(`${names[k]}(x) = ${powTxt(fs[i].a, fs[i].n)}`, `${gestaltH(fs[i])}${Math.abs(fs[i].a) !== 1 ? `, Wert bei x = 1 ist ${tn(fs[i].a)}` : ""} → Graph ${LETTERS[cardPos[i]]}.`))),
    hintRetry: level === 1
      ? `Beginne mit ${left[0]}: ${fs[asked[0]].n % 2 === 0 ? "Beide Äste liegen auf derselben Seite der x-Achse." : "Die beiden Äste liegen auf verschiedenen Seiten der x-Achse."} ${fs[asked[0]].n % 2 === 0 ? "Entscheide dann, ob sie oberhalb oder unterhalb verlaufen." : "Prüfe dann, ob der rechte Ast oben oder unten liegt."}`
      : level === 2
        ? `Bei x = 1 ist der Funktionswert ${tn(fs[asked[0]].a)}, denn jede Potenz von 1 ergibt 1. Suche den Graphen mit dieser Höhe an der y-Achse.`
        : `Bei x = 1 ist ${left[0]} = ${tn(fs[asked[0]].a)}, bei x = 2 nur noch ${tn(val(powVal(fs[asked[0]].a, fs[asked[0]].n, 2)))}. Welcher Graph fällt so?` }];
  if (level === 3) {
    const cands = asked.map((i, k) => ({ i, k })).filter(({ i }) => fs[i].n === -3);
    const { i, k } = pick(rng, cands);
    const letter = LETTERS[cardPos[i]];
    steps.push(step(`Lies am Graphen ${letter} den Funktionswert bei x = 1 ab.`, [text(`Graph ${letter}: y = `, num(fs[i].a, { tolerance: 0.25, width: 4 }), ` bei x = 1`)],
      `Gehe auf Graph ${letter} zur Stelle $x = 1$ und lies die Höhe an der $y$-Achse ab.`, `${names[k]}(1) = ${tn(fs[i].a)}`, [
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
  const eqStep = (a: number, n: number, x0: number, y0: number) => step("Gib die Funktionsgleichung an.", [fm([`${name}(x) = `, num(a, { width: 4 }), ` \\cdot x^{${-n}}`])], `Trage deinen Faktor vor $x^{${-n}}$ ein. Bleibt der Punkt $P$ dann erfüllt?`,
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
        { ...step("Bestimme a.", [text(`Aus $a \\cdot \\left(${texNum(x0)}\\right)^{${-n}} = ${vTex(y0)}$ folgt a : `, num(xn, { width: 4, mistakes: mks(xn, [
          Math.abs(x0) !== 1 ? mk(x0, `Im Nenner steht die ganze Potenz ${tp(x0)}${supN(n)}, nicht nur ${tn(x0)}.`, "x⁻ⁿ = 1 : xⁿ – der Exponent bleibt.", "hypfak.nur-x", { row: 1, short: "Die ganze Potenz xⁿ einsetzen." }) : null,
          mk(r6(x0 * n), "Potenzieren heißt: mehrfach mit sich selbst multiplizieren, nicht mal n.", "xⁿ bedeutet n Faktoren x.", "hypfak.mal-n", { row: 1, short: `${n} Faktoren ${tn(x0)} multiplizieren.` }),
          x0 < 0 ? mk(-xn, n % 2 === 0 ? "Bei geradem Exponenten ist die Potenz einer negativen Zahl positiv." : "Bei ungeradem Exponenten ist die Potenz einer negativen Zahl negativ.", "Das Vorzeichen folgt aus dem Exponenten.", "hypfak.vorzeichen-potenz", { row: 1, short: "Vorzeichen aus dem Exponenten." }) : null,
        ]) }), ` = ${vt0(y0)}, also a = `, aFeld(a, n, x0, y0))], `Schreibe $x^{-${n}}$ als Bruch mit der Potenz im Nenner. Womit multiplizierst du beide Seiten, um $a$ allein zu bekommen?`, `a = ${vt0(y0)} · ${tp(xn)} = ${tn(a)}`, [
          wl("Als Bruch", `a · ${tp(x0)}${supN(-n)} = a : ${tp(x0)}${supN(n)}`),
          wl("Potenz", `${tp(x0)}${supN(n)} = ${tn(xn)}`),
          wl("Umstellen", `a = ${vt0(y0)} · ${tp(xn)} = ${tn(a)}`),
        ]),
          hintRetry: `Aus a : ${tp(x0)}${supN(n)} = ${vt0(y0)} wird a = ${vt0(y0)} · ${tp(x0)}${supN(n)}. Setze jetzt die Potenz ${tp(x0)}${supN(n)} ein.` },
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
    stepsAll.push(step("Lies die y-Koordinaten von A und B ab.", [text(`A(${tn(xa)} | `, readA, `), B(${tn(xb)} | `, readB, ")")], `Suche bei $A$ über $x = ${tn(xa)}$ und bei $B$ über $x = ${tn(xb)}$ den markierten Punkt und lies seine Höhe ab.`, `A(${tn(xa)} | ${tn(ya)}), B(${tn(xb)} | ${tn(yb)})`, [
      wl("Ablesen A", `Über x = ${tn(xa)} liegt A auf der Höhe ${tn(ya)}.`),
      wl("Ablesen B", `Über x = ${tn(xb)} liegt B auf der Höhe ${tn(yb)}.`),
    ]));
  } else headIntro.push(text(`Die Funktion $${name}(x) = a \\cdot x^{-n}$ geht durch $A\\left(${texNum(xa)} \\mid ${vTex(ya)}\\right)$ und $B\\left(${texNum(xb)} \\mid ${vTex(yb)}\\right)$.`));
  const invQ = qDiv(Q(1), quotQ);
  stepsAll.push(
    { ...step("Bestimme den Quotienten der y-Werte und daraus n.", [text(`${vt0(yb)} : ${tp(ya)} = `, valueInline(quotQ, mks(quot, [
      mk(r6(ya / yb), "Teile den y-Wert von B durch den y-Wert von A.", "Der Quotient yB : yA ergibt (xB : xA)⁻ⁿ – die andere Reihenfolge ergibt den Kehrwert.", "hypfak.kehrwert", { row: 1, short: "yB : yA, nicht yA : yB." }),
      mk(r6(yb - ya), "Gefragt ist der Quotient, nicht die Differenz.", "Beim Teilen fällt a heraus; beim Subtrahieren nicht.", "hypfak.differenz", { row: 1, short: "Quotient statt Differenz." }),
    ])), `. Die x-Werte haben den Quotienten ${tn(xb)} : ${tp(xa)} = ${tn(r)}; es gilt ${tp(r)}⁻ⁿ = dieser Quotient, also n = `, num(n, { width: 2, mistakes: mks(n, [
      mk(-n, "Hier wird nach n gefragt, das Minus steht schon im Term x⁻ⁿ.", "Der Exponent ist −n; n selbst ist positiv.", "hypfak.n-vorzeichen", { row: 2, short: "n ist positiv, das Minus steckt im Term." }),
      mk(r6(1 / quot), "Das ist der Kehrwert – gesucht ist die Hochzahl.", "Welche Hochzahl macht aus r hoch n den Kehrwert des Quotienten?", "hypfak.potenz-statt-n", { row: 2, short: "Die Hochzahl n ausprobieren." }),
    ]) }))], `Bilde ${vt0(yb)} : ${tp(ya)}. Welche Hochzahl macht aus ${tn(r)} den passenden Wert?`, `${vt0(yb)} : ${tp(ya)} = ${vt0(quot)}; ${tp(r)}${supN(n)} = ${vt0(val(invQ))}, also n = ${n}`, [
      wl("Gleichungen", `A: a · ${tp(xa)}⁻ⁿ = ${vt0(ya)} und B: a · ${tp(xb)}⁻ⁿ = ${vt0(yb)}`),
      wl("Quotient", `${vt0(yb)} : ${tp(ya)} = ${vt0(quot)}; dabei kürzt sich a weg.`),
      wl("Ausprobieren", `${tp(r)}${supN(n)} = ${tn(r ** n)}, der Kehrwert davon ist ${vt0(quot)} → n = ${n}.`),
    ]),
      hintRetry: `Beim Teilen der beiden Gleichungen kürzt sich a heraus; auf der rechten Seite steht ${tp(r)} mit der Hochzahl −n. Probiere kleine Hochzahlen n aus und vergleiche mit dem Quotienten der y-Werte.` },
    step("Bestimme a.", [text(`Setze A ein: a : ${tp(r6(xa ** n))} = ${vt0(ya)}, also a = `, aFeld(a, n, xa, ya, 1))], `In $a : ${tp(r6(xa ** n))} = ${vt0(ya)}$ steht $a$ im Zähler. Womit multiplizierst du beide Seiten?`, `a = ${vt0(ya)} · ${tp(r6(xa ** n))} = ${tn(a)}`, [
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
    step("Welche Potenzfunktion beschreibt den Zusammenhang?", [mathC(s.tex), choiceNode], `Sieh dir ${$(s.tex)} an: Mit welcher Hochzahl steht die veränderte Größe darin?`, `Exponent ${tn(n)}`, [
      wl("Formel lesen", `In ${$(s.tex)} steht die veränderte Größe mit dem Exponenten ${tn(n)}.`),
      wl("Ergebnis", `Potenzfunktion mit n = ${tn(n)}.`),
    ]),
    { ...step("Bestimme, wie sich die Größe ändert.", [text(`${s.word(k)} ${s.subject} wird `, valueInline(factorQ, mks(factor, [
      mk(r6(k * n), "Der Faktor wird nicht mit dem Exponenten multipliziert, sondern mit dem Exponenten potenziert.", `Bei ${k === 0.5 ? "0,5" : tn(k)} als Faktor kommt ${k === 0.5 ? "0,5" : tn(k)}${supN(n)} heraus.`, "sach.mal-exponent", { row: 2, short: "Den Faktor mit dem Exponenten potenzieren." }),
      mk(k, "Die Größe geht mit dem Exponenten der Formel ein – der einfache Faktor reicht nicht.", "Die Änderung wirkt mit dem Exponenten n: Der Faktor wird mit n potenziert.", "sach.nur-faktor", { row: 1, short: "Der Faktor wird potenziert, nicht einfach übernommen." }),
      mk(r6(k ** -n), "Prüfe, ob die Größe größer oder kleiner wird, wenn die andere wächst.", "Das Vorzeichen des Exponenten entscheidet, ob der Faktor oder sein Kehrwert gilt.", "sach.kehrwert", { row: 2, short: "Das Vorzeichen des Exponenten beachten." }),
    ])), " mal so groß.")],
    k === 0.5 ? "Halbieren heißt durch 2 teilen: Mit welchem Faktor rechnest du? Setze ihn in die Formel aus dem Schritt davor ein." : `Die Größe ändert sich um den Faktor ${tn(k)}. Setze das in ${$(s.tex)} ein: Was wird aus ${tn(k)} hoch der Hochzahl?`, `${tn(k)}${supN(n)} = ${valTxt(factor)}`, [
      wl("Einsetzen", `Statt der Größe steht ${tn(k)}-mal die Größe: (${tn(k)} · x)${supN(n)}.`),
      wl("Herausziehen", `(${tn(k)} · x)${supN(n)} = ${tn(k)}${supN(n)} · x${supN(n)}`),
      wl("Faktor", `${tn(k)}${supN(n)} = ${valTxt(factor)}`),
    ]), ...(n === 1 ? {} : { hintRetry: n < 0 ? `Rechne zuerst ${tn(k)}${supN(-n)} = ${tn(k ** -n)}. Nimm davon jetzt den Kehrwert.` : n === 2 ? `Bei der Hochzahl 2 stehen zwei Faktoren ${tn(k)}: ${tn(k)} · ${tn(k)}.` : `Rechne zuerst ${tn(k)} · ${tn(k)} = ${tn(k * k)}, dann noch ${n - 2}-mal mit ${tn(k)} multiplizieren.` }) },
  ];
  return ctx(`sach: ${s.key}`, { steps });
}

const YESNO = [
  { key: "fahrzeit", text: "Zeit für 120 km in Abhängigkeit von der Geschwindigkeit v", yes: true, reason: "Die Zeit ist 120 geteilt durch v, also 120 · v⁻¹ – eine Potenz mit festem Exponenten.", hint: "Schreibe die Zeit für 120 km mit der Geschwindigkeit v als Formel: Steht v in der Basis oder im Exponenten?", variable: "die Geschwindigkeit v" },
  { key: "äpfel", text: "Preis für k kg Äpfel bei 2,40 € je Kilogramm", yes: true, reason: "Der Preis ist 2,4 · k, also eine Potenz mit Exponent 1.", hint: "Schreibe den Preis für k kg bei 2,40 € je Kilogramm als Formel: Steht k in der Basis oder im Exponenten?", variable: "die Menge k" },
  { key: "riesenrad", text: "Höhe einer Gondel am Riesenrad in Abhängigkeit von der Zeit", yes: false, reason: "Die Höhe steigt und fällt abwechselnd, es gibt keinen festen Exponenten.", hint: "Schreibe die Höhe der Gondel zur Zeit t als Formel: Steht t in der Basis oder im Exponenten?", variable: "die Zeit t" },
  { key: "zinsen", text: "Kontostand nach t Jahren bei 3 % Zinsen", yes: false, reason: "Die Zeit steht im Exponenten, nicht in der Basis.", hint: "Schreibe den Kontostand nach t Jahren als Formel: Steht t in der Basis oder im Exponenten?", variable: "die Zeit t" },
  { key: "quadrat", text: "Flächeninhalt eines Quadrats in Abhängigkeit von der Seitenlänge", yes: true, reason: "Der Flächeninhalt ist a · a = a², eine Potenz mit Exponent 2.", hint: "Bilde aus Seitenlänge a und Flächeninhalt A die Formel: Steht a in der Basis oder im Exponenten?", variable: "die Seitenlänge a" },
  { key: "bakterien", text: "Anzahl der Bakterien, wenn sich die Zahl jede Stunde verdoppelt", yes: false, reason: "Die Zeit steht im Exponenten, nicht in der Basis.", hint: "Schreibe die Anzahl nach t Stunden als Formel: Steht t in der Basis oder im Exponenten?", variable: "die Zeit t" },
  { key: "kugel", text: "Volumen einer Kugel in Abhängigkeit vom Radius", yes: true, reason: "Das Volumen ist 4/3 · π · r³, eine Potenz mit Exponent 3.", hint: "Bilde aus Radius r und Volumen V die Formel: Steht r in der Basis oder im Exponenten?", variable: "der Radius r" },
  { key: "strom", text: "Stromstärke bei 12 V in Abhängigkeit vom Widerstand", yes: true, reason: "Die Stromstärke ist 12 geteilt durch R, also 12 · R⁻¹.", hint: "Schreibe die Stromstärke bei 12 V mit dem Widerstand R als Formel: Steht R in der Basis oder im Exponenten?", variable: "der Widerstand R" },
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
      s.hint, s.yes ? "ja" : "nein", [
        wl("Formel", s.yes ? "Der Zusammenhang lässt sich als a · xⁿ schreiben." : "Der Zusammenhang lässt sich nicht als a · xⁿ mit festem n schreiben."),
        wl("Ergebnis", s.yes ? "Potenzfunktion." : "Keine Potenzfunktion."),
      ]),
    step("Begründe.", [node], `Prüfe jeden der 4 Sätze: Steht ${s.variable} dort in der Basis mit einer festen Hochzahl?`, s.reason, [wl("Begründung", s.reason), wl("Kontrolle", "Die anderen Sätze ziehen falsche Schlüsse.")]),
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
        level === 1 ? `${left[0]} Welche Zahl steht für die Stelle, welche für den Funktionswert?` : pairs[0].c.key === "def-ohne" ? `${left[0]} Wie schreibst du „außer“ mit einem Zeichen?` : pairs[0].c.key === "def-ab" ? `${left[0]} Welches Zeichen bedeutet „ab einschließlich“?` : `${left[0]} Welches Zeichen verbindet dort zwei Funktionswerte, und was heißt es?`,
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
    { ...step("Wähle alle wahren Aussagen.", [text(`Der grüne Graph gehört zu ${f}, der korallenfarbene zu g.`), coord(win, { graphs: [...powlessGraph(pf, f), ...powlessGraph(pg, g, "coral")] }), { ...node, mistakes }], `Prüfe eine Aussage bei $x = 0$: Welche Werte haben ${f} und g dort?`,
      node.options.filter((_, i) => node.answer.includes(i)).map((o) => info.get(o)!.msg).join(" "),
      node.options.map((o, i) => wl(`Aussage ${i + 1}`, `${o}: ${node.answer.includes(i) ? "stimmt ✓" : "stimmt nicht ✗"} – ${info.get(o)!.msg}`.trim()))),
      hintRetry: `Bei x = 0 ist ${f}(0) = ${tn(fx(0))} und g(0) = ${tn(gx(0))}. Prüfe damit zuerst alle Aussagen zu x = 0.` },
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
        `Gehe auf der $x$-Achse zur Stelle ${tn(x0)}: Auf welcher Höhe trifft der senkrechte Weg den Graphen?`, `${name}(${tn(x0)}) = ${tn(y0)}`, [
          wl("Stelle suchen", `Auf der x-Achse die Stelle ${tn(x0)} suchen.`),
          wl("Ablesen", `Senkrecht bis zum Graphen, dort liegt die Höhe ${tn(y0)}.`),
        ]),
      step("Lies die Nullstellen ab.", [graph, { t: "solset", answer: roots, fields: 3, signed: true }], `Wo schneidet oder berührt der Graph von ${name} die $x$-Achse?`, `Nullstellen: ${roots.map(tn).join("; ")}`, [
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
        `Die gestrichelte Gerade liegt bei $y = ${tn(c)}$. An welchen $x$-Stellen hat der Graph dieselbe Höhe?`, sols.length ? `L = { ${sols.map(tn).join("; ")} }` : "L = { }", sols.length ? [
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
    { ...step(`Wo liegt der Graph von ${f} oberhalb des Graphen von g?`, [text(`Der grüne Graph gehört zu ${f}, der korallenfarbene zu g.`), coord(win, { graphs: [{ fn: polyFn(pf), label: f }, { fn: polyFn(pg), label: "g", color: "coral" as const }] }), ch], `An welchen Stellen schneiden sich ${f} und g? Prüfe dann einen $x$-Wert außerhalb der Schnittstellen.`, right, [
      wl("Schnittstellen", `Die Graphen schneiden sich bei x = ${T(s1)} und x = ${T(s2)}.`),
      wl("Vergleich", outside ? "Die nach oben geöffnete Parabel liegt außerhalb der Schnittstellen über der Geraden." : "Die nach unten geöffnete Parabel liegt zwischen den Schnittstellen über der Geraden."),
    ]),
      hintRetry: `Die Graphen schneiden sich bei x = ${T(s1)} und x = ${T(s2)}. Prüfe dann, ob ${f} außerhalb oder zwischen diesen Stellen über g liegt.` },
    { ...step(`Bestimme den kleinsten Funktionswert von ${f} im Intervall [${T(p)}; ${T(qq)}].`, [coord(win, { graphs: [{ fn: polyFn(pf), label: f }], vlines: [{ x: p, solid: true }, { x: qq, solid: true }] }), text(`Kleinster Wert von ${f} auf [${T(p)}; ${T(qq)}]: `, num(minVal, { tolerance: 0.25, width: 3, mistakes: mks(minVal, [
      ...[0, 1].map((k) => mk(cand[k], "Das ist der Wert an einem Rand. Vergleiche beide Ränder und die Extremstelle im Intervall.", "Der kleinste Wert kann am Rand oder in der Mitte des Intervalls liegen.", "abl.rand", { row: 1, short: "Ränder und tiefsten Punkt im Intervall vergleichen." })),
      mk(minAt, "Das ist die Stelle, nicht der Funktionswert. Gesucht ist die Höhe.", "Der Funktionswert ist ein y-Wert.", "abl.x-statt-y", { row: 1, short: "Gesucht ist die Höhe, nicht die x-Stelle." }),
    ]) }))], `Vergleiche die Werte von ${f} bei $x = ${T(p)}$ und $x = ${T(qq)}$ mit dem tiefsten Punkt dazwischen.`, `${f} hat den kleinsten Wert ${T(minVal)}`, [
      wl("Intervall", `Nur der Teil zwischen x = ${T(p)} und x = ${T(qq)} zählt.`),
      wl("Tiefster Punkt", `Dort liegt der tiefste Punkt bei ${T(minVal)}.`),
    ]), hintRetry: a > 0 && !inside
      ? `Die Parabel ist nach oben geöffnet, ihr tiefster Punkt liegt außerhalb des Intervalls. Dann ist der kleinste Wert am Rand.`
      : a > 0
        ? `Die Parabel ist nach oben geöffnet; ihr tiefster Punkt liegt hier innerhalb des Intervalls. Vergleiche seinen Wert mit den Werten an den Rändern.`
        : `Die Parabel ist nach unten geöffnet; ihr tiefster Punkt im Intervall liegt an einem der Ränder. Vergleiche die beiden Randwerte.` },
    step("An welcher Stelle wird dieser Wert angenommen?", [text(`${f}(x) = ${T(minVal)} für x = `, num(minAt, { tolerance: 0.25, width: 3, mistakes: mks(minAt, [mk(minVal, "Das ist der Funktionswert. Gesucht ist die Stelle, an der er auftritt.", "Die Stelle ist ein x-Wert.", "abl.y-statt-x", { row: 0, short: "Gesucht ist die x-Stelle des tiefsten Punktes." })]) }))], `Gehe vom tiefsten Punkt bei $y = ${T(minVal)}$ senkrecht zur $x$-Achse: Welche $x$-Koordinate steht dort?`, `bei x = ${T(minAt)}`, [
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
/** Hinweise zu jedem falschen Zeichen: falsche Richtung, richtige Richtung ohne Randwert (strikt), „≠“ */
const wWrongDir = (kind: "min" | "max"): Record<string, string> => kind === "min"
  ? {
    "≤": "Der Graph hat einen kleinsten Wert und geht nach oben weiter: Die Werte liegen über der Grenze.",
    "<": "Der Graph hat einen kleinsten Wert und geht nach oben weiter: Die Werte liegen über der Grenze.",
    ">": "Die Richtung stimmt. Der kleinste Wert wird aber angenommen, er gehört also dazu: Nimm ≥.",
    "≠": "Es fehlt nicht nur eine Zahl: Unter dem kleinsten Wert kommen gar keine Werte vor.",
  }
  : {
    "≥": "Der Graph hat einen größten Wert und geht nach unten weiter: Die Werte liegen unter der Grenze.",
    ">": "Der Graph hat einen größten Wert und geht nach unten weiter: Die Werte liegen unter der Grenze.",
    "<": "Die Richtung stimmt. Der größte Wert wird aber angenommen, er gehört also dazu: Nimm ≤.",
    "≠": "Es fehlt nicht nur eine Zahl: Über dem größten Wert kommen gar keine Werte vor.",
  };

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
        `Sieh dir den ${kind === "min" ? "tiefsten" : "höchsten"} Punkt des Graphen an: Liegt ${tn(k)} darüber oder darunter?`, attained ? "Ja, die Höhe liegt im Wertebereich." : "Nein, die Höhe liegt außerhalb.", [
          wl("Graph ansehen", `Der Graph liegt ${kind === "min" ? "oberhalb von" : "unterhalb von"} y = ${tn(c)} (ab dem Scheitel bzw. Startpunkt).`),
          wl("Vergleich", `${tn(k)} liegt ${attained ? "im Bereich der Funktionswerte" : "außerhalb"}: ${attained ? "Ja" : "Nein"}.`),
        ]),
      { ...step(`Bestimme den ${kind === "min" ? "kleinsten" : "größten"} Funktionswert.`, [mathC(`${name}(x) = ${term}`), text(`${extremeWord[0].toUpperCase()}${extremeWord.slice(1)} Funktionswert: `, num(c, { width: 3, mistakes: mks(c, [
        mk(-c, fam === "quad-neg" ? `Bei x = 0 ist x² gleich 0. Was bleibt dann von ${name}(0) übrig? Lies die Zahl vor dem Minus genau ab.` : `Bei x = 0 ist ${fam === "quad" ? "x²" : "√x"} gleich 0. Es bleibt 0 ${c < 0 ? "−" : "+"} ${Math.abs(c)}. Was ergibt das?`, "Eine Zahl mit Plus verschiebt den Graphen nach oben, eine Zahl mit Minus nach unten.", "wm.vorzeichen", { row: 1, short: "Setze x = 0 ein und rechne aus, was übrig bleibt." }),
        mk(0, fam === "wurzel" ? "Das ist der x-Wert des Startpunkts. Gesucht ist die Höhe." : "Das ist der x-Wert des Scheitels. Gesucht ist die Höhe.", "Gefragt ist ein y-Wert.", "wm.x-statt-y", { row: 1, short: "Gesucht ist der Funktionswert (y-Wert), nicht die x-Stelle." }),
      ]) }))], fam === "wurzel" ? "Welchen Wert hat √x bei $x = 0$? Was macht die Zahl ohne $x$ damit?" : fam === "quad-neg" ? "Welchen Wert hat x² bei $x = 0$? Was macht das Minus davor?" : "Welchen Wert hat x² bei $x = 0$? Was macht die Zahl ohne $x$ damit?", `${extremeWord} Wert: ${tn(c)}`, [
        wl("Kleinster Teil", fam === "quad-neg" ? "x² ist am kleinsten bei x = 0; dort wird am wenigsten abgezogen." : `${fam === "quad" ? "x²" : "√x"} ist am kleinsten bei x = 0: Der Wert ist 0.`),
        wl("Einsetzen", `${name}(0) = ${tn(c)}`),
      ]),
        hintRetry: `Setze x = 0 ein: ${fam === "wurzel" ? "√0" : "0²"} = 0. Die Zahl ohne x bestimmt dann den Extremwert.` },
      { ...step("Gib die Wertemenge an.", [wFormula(name, kind === "min" ? "≥" : "≤", c, RELS, wWrongDir(kind))], `An der Stelle $x = 0$ liegt der ${kind === "min" ? "tiefste" : "höchste"} Punkt. Geht der Graph von dort nach ${kind === "min" ? "oben" : "unten"} weiter?`, `W = { y | y ${kind === "min" ? "≥" : "≤"} ${tn(c)} }`, [
        wl("Richtung", kind === "min" ? "Der Graph geht nach oben weiter: Die Werte sind größer oder gleich dem kleinsten Wert." : "Der Graph geht nach unten weiter: Die Werte sind kleiner oder gleich dem größten Wert."),
        wl("Randwert", `Der Wert ${tn(c)} wird angenommen, deshalb ${kind === "min" ? "≥" : "≤"}.`),
      ]),
        hintRetry: `Vom ${kind === "min" ? "tiefsten" : "höchsten"} Punkt aus geht der Graph nach ${kind === "min" ? "oben" : "unten"} weiter. Welches Zeichen gehört dann in die Wertemenge?` },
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
        { ...step(`Wie groß ist der ${kind === "min" ? "kleinste" : "größte"} Funktionswert?`, [mathC(`${name}(x) = ${term}`), text(`${kind === "min" ? "Kleinster" : "Größter"} Funktionswert: `, num(c, { width: 3, mistakes: mks(c, [
          mk(-c, s < 0 && c > 0 ? `Das Minus steht vor der Wurzel, nicht vor der ${c}. Bei x = 0 ist die Wurzel 0: Was bleibt übrig?` : `Bei x = 0 ist ${s < 0 ? "−√x" : "√x"} gleich 0. Es bleibt 0 ${c < 0 ? "−" : "+"} ${Math.abs(c)}. Was ergibt das?`, "Eine Zahl mit Plus verschiebt den Graphen nach oben, eine Zahl mit Minus nach unten.", "wm.vorzeichen", { row: 1, short: "Setze x = 0 ein und rechne aus, was übrig bleibt." }),
          mk(0, "Das ist der x-Wert des Startpunkts. Gesucht ist die Höhe.", "Gefragt ist ein y-Wert.", "wm.x-statt-y", { row: 1, short: "Gesucht ist der Funktionswert (y-Wert)." }),
        ]) }))], s < 0 ? "Welchen Wert hat −√x bei $x = 0$? Kann −√x größer als 0 werden?" : "Welchen Wert hat √x bei $x = 0$? Kann √x kleiner als 0 werden?", `${kind === "min" ? "kleinster" : "größter"} Wert: ${tn(c)}`, [
          wl("Wurzel", s < 0 ? "√x ist nie negativ, also ist −√x nie positiv. Am größten ist −√x bei x = 0, dort ist es 0." : "√x ist nie negativ und am kleinsten bei x = 0, dort ist √0 = 0."),
          wl("Einsetzen", `${name}(0) = ${tn(c)}`),
        ]),
          hintRetry: `Bei x = 0 ist ${s < 0 ? "−√0" : "√0"} = 0. Was bleibt dann von ${name}(0) übrig?` },
        { ...step("Gib die Wertemenge an.", [wFormula(name, kind === "min" ? "≥" : "≤", c, RELS5, wWrongDir(kind))], `Der Graph von ${name} startet bei $x = 0$ im Punkt (0 | ${tn(c)}). Geht er von dort nach oben oder nach unten weiter? Gehört ${tn(c)} selbst dazu?`, `W = { y | y ${kind === "min" ? "≥" : "≤"} ${tn(c)} }`, [
          wl("Richtung", kind === "min" ? "Der Graph geht nach oben weiter." : "Durch das Minus vor der Wurzel geht der Graph nach unten."),
          wl("Randwert", `${tn(c)} wird bei x = 0 angenommen: ${kind === "min" ? "≥" : "≤"}.`),
        ]),
          hintRetry: `Der Graph startet bei x = 0 und geht nach ${kind === "min" ? "oben" : "unten"} weiter. Welches Zeichen gehört dann in die Wertemenge?` },
      ] };
    }
    if (fam === "kehrwert") {
      const win = { xMin: -4, xMax: 4, yMin: -6, yMax: 6 };
      const same = coin(rng);
      const k = same ? c : c + pick(rng, [-2, -1, 1, 2]);
      const term = `\\frac{1}{x} ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
      return { steps: [
        step(`Wird der Wert ${tn(k)} angenommen?`, [mathC(`${name}(x) = ${term}`), coord(win, { graphs: splitGraphs(`1/x+(${c})`, win, { label: name }) }), choice(rng, same ? "Nein" : "Ja", [same ? "Ja" : "Nein"], { [same ? "Ja" : "Nein"]: same ? `1/x ist nie 0, also ist 1/x + ${tn(c)} nie gleich ${tn(c)}.` : `Löse 1/x = ${tn(k - c)}: Das geht mit x = ${tn(r6(1 / (k - c)))}.` })],
          `Setze ${name}(x) = ${tn(k)}. Dann muss 1/x = ${tn(k - c)} sein. Gibt es so ein x?`, same ? "Nein" : "Ja", [
            wl("Gleichung", `Aus 1/x ${c < 0 ? "−" : "+"} ${Math.abs(c)} = ${tn(k)} folgt 1/x = ${tn(k - c)}.`),
            wl("Folgerung", same ? `1/x ist nie 0. Also wird ${tn(c)} als Funktionswert nie angenommen.` : `1/x = ${tn(k - c)} gilt für x = ${tn(r6(1 / (k - c)))}. Der Wert ${tn(k)} wird angenommen.`),
          ]),
        { ...step("Gib die Wertemenge an.", [wFormula(name, "≠", c, RELS5, { "≥": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", "≤": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", ">": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt.", "<": "Es gibt Werte über und unter dieser Zahl: Nur sie selbst fehlt." })],
          `1/x wird nie 0. Welchen Wert kann ${name}(x) deshalb nie annehmen? Kommen alle anderen Werte vor?`, `W = { y | y ≠ ${tn(c)} }`, [
            wl("Fehlender Wert", `${tn(c)} wird nie angenommen.`),
            wl("Alle anderen", "Jeder andere Wert wird angenommen."),
          ]),
          hintRetry: `Bei x = 2 ist 1/x = 0,5, bei x = −2 ist 1/x = −0,5. Das ergibt Funktionswerte über und unter der verbotenen Zahl.` },
      ] };
    }
    // Tabelle einer Parabel
    const neg = fam === "tabelle-neg";
    const d = pick(rng, [-1, 0, 1]), e = c;
    const xs = [-3, -2, -1, 0, 1, 2, 3];
    const vals = xs.map((x) => (neg ? -1 : 1) * (x - d) ** 2 + e);
    return { steps: [
      step(`Bestimme den ${neg ? "größten" : "kleinsten"} Funktionswert.`, [text(`Die Tabelle gehört zu einer Parabel ${name}.`), hTable(["x", ...xs], [[`${name}(x)`, ...vals]]), text(`${neg ? "Größter" : "Kleinster"} Funktionswert: `, num(e, { width: 3, mistakes: mks(e, [mk(d, "Das ist die x-Stelle des Scheitels. Gesucht ist der y-Wert.", "Der Extremwert ist ein Funktionswert.", "wm.x-statt-y", { row: 1, short: "Der Extremwert ist der y-Wert beim Scheitel." }), mk(neg ? Math.min(...vals) : Math.max(...vals), "Das ist ein Randwert der Tabelle, nicht der Extremwert.", "Der Extremwert liegt dort, wo die Werte wieder zurückgehen.", "wm.rand", { row: 0, short: "Suche die Stelle, an der die Werte sich umkehren." })]) }))],
        `In der Tabelle von $x = ${xs[0]}$ bis $x = ${xs[xs.length - 1]}$: Wo hören die Werte auf zu ${neg ? "steigen" : "fallen"} und gehen wieder ${neg ? "herunter" : "hinauf"}?`, `${neg ? "größter" : "kleinster"} Wert: ${tn(e)}`, [
          wl("Tabelle lesen", `Die Werte ${neg ? "steigen erst und fallen dann" : "fallen erst und steigen dann"}; die Werte kehren sich bei x = ${tn(d)} um: Dort liegt der Scheitel.`),
          wl("Extremwert", `${name}(${tn(d)}) = ${tn(e)}`),
        ]),
      { ...step("Gib die Wertemenge an.", [wFormula(name, neg ? "≤" : "≥", e, RELS5, wWrongDir(neg ? "max" : "min"))], "Öffnet sich die Parabel nach oben oder nach unten? Gehört der Scheitelwert dazu?", `W = { y | y ${neg ? "≤" : "≥"} ${tn(e)} }`, [
        wl("Öffnung", neg ? "Die Werte fallen nach beiden Seiten: nach unten geöffnet." : "Die Werte steigen nach beiden Seiten: nach oben geöffnet."),
        wl("Wertemenge", `Alle Werte ${neg ? "bis" : "ab"} ${tn(e)} treten auf.`),
      ]),
        hintRetry: `Die Parabel öffnet sich nach ${neg ? "unten" : "oben"}. Welches Zeichen gehört dann in die Wertemenge?` },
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
      { ...step(`Wird der Wert ${tn(k)} angenommen?`, [mathC(`${name}(x) = ${term}`), choice(rng, ok ? "Ja" : "Nein", [ok ? "Nein" : "Ja"], { [ok ? "Nein" : "Ja"]: ok ? `Löse ${tn(a)}/x² = ${tn(k)}: x² = ${tn(r6(a / k))}, das hat Lösungen.` : k === 0 ? "Ein Bruch mit Zähler ≠ 0 ist nie 0." : `x² ist positiv, der Bruch hat immer das Vorzeichen von ${tn(a)}.` })],
        `Setze $x = 1$ in ${name}(x) ein: Welches Vorzeichen hat der Wert? Kann er dann ${tn(k)} sein?`, ok ? "Ja" : "Nein", [
          wl("Nenner", "x² ist für x ≠ 0 immer positiv."),
          wl("Bruch", `${tn(a)} : x² hat das Vorzeichen von ${tn(a)} und ist nie 0.`),
        ]),
        hintRetry: `Bei x = 1 ist ${name}(1) = ${tn(a)}, bei x = −1 genauso. Der Wert hat immer das Vorzeichen von ${tn(a)}.` },
      { ...step("Welche Werte werden angenommen?", [mathC(`${name}(x) = ${term}`), choice(rng, right, OPT.filter((o) => o !== right), Object.fromEntries(OPT.filter((o) => o !== right).map((o) => [o, o === OPT[2] ? "x² ist immer positiv – das Vorzeichen der Werte ist fest." : o === OPT[3] ? "Der Wert 0 wird nie angenommen, und es gibt nur ein Vorzeichen." : "Prüfe das Vorzeichen des Zählers."])))],
        `Welches Vorzeichen hat $${name}(x) = ${term}$ für alle $x$? Kommen alle Zahlen mit diesem Vorzeichen vor?`, right, [
          wl("Vorzeichen", `Alle Werte sind ${pos ? "positiv" : "negativ"}.`),
          wl("Vollständigkeit", `Jede ${pos ? "positive" : "negative"} Zahl kommt vor: Für kleine |x| wird der Betrag beliebig groß, für große |x| beliebig klein.`),
        ]),
        hintRetry: `Für x = 1 ist der Wert ${tn(a)}. Für sehr große x wird der Betrag beliebig klein, aber nie null.` },
      step("Gib die Wertemenge an.", [wFormula(name, pos ? ">" : "<", 0, RELS5, { "≥": "Die 0 wird nie angenommen.", "≤": "Die 0 wird nie angenommen.", "≠": "Es kommt nur ein Vorzeichen vor.", [pos ? "<" : ">"]: "Prüfe das Vorzeichen der Werte." })], `Welche Zahl kann $${name}(x) = ${term}$ nie erreichen? Welches Zeichen passt dann in die Wertemenge?`, `W = { y | y ${pos ? ">" : "<"} 0 }`, [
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
    { ...step(`Bestimme den kleinsten Funktionswert auf [${tn(p)}; ${tn(q)}].`, [mathC(`${name}(x) = ${term} \\quad \\text{auf } D = \\left[${texNum(p)}; ${texNum(q)}\\right]`), text("Kleinster Funktionswert: ", num(lo, { width: 4, mistakes: mks(lo, wrongVals(lo)) }))],
      `Berechne ${name}(${tn(p)}) und ${name}(${tn(q)}). ${fam === "quad" ? "Liegt dazwischen noch der Scheitel?" : "Steigt oder fällt der Graph im ganzen Intervall durchgehend?"}`, `kleinster Wert: ${tn(lo)}`, [
        wl("Kandidaten", `Ränder ${tn(p)} und ${tn(q)}${interior ? " sowie der Scheitel bei x = 0" : ""}: ${pts.map((x) => `${name}(${tn(x)}) = ${tn(f(x))}`).join("; ")}`),
        wl("Vergleich", `Der kleinste dieser Werte ist ${tn(lo)}.`),
      ]),
      hintRetry: interior ? `Der Scheitel der Parabel liegt bei x = 0. Vergleiche seinen Wert mit den Werten an den Rändern.` : `Zwischen den Rändern liegt keine Extremstelle im Intervall. Der kleinste Wert liegt deshalb an einem der beiden Ränder.` },
    { ...step(`Bestimme den größten Funktionswert auf [${tn(p)}; ${tn(q)}].`, [mathC(`${name}(x) = ${term} \\quad \\text{auf } D = \\left[${texNum(p)}; ${texNum(q)}\\right]`), text("Größter Funktionswert: ", num(hi, { width: 4, mistakes: mks(hi, wrongVals(hi)) }))],
      `Vergleiche wie eben die Ränder $x = ${tn(p)}$ und $x = ${tn(q)}$: Wo ist der größte Wert?`, `größter Wert: ${tn(hi)}`, [
        wl("Kandidaten", `${pts.map((x) => `${name}(${tn(x)}) = ${tn(f(x))}`).join("; ")}`),
        wl("Vergleich", `Der größte dieser Werte ist ${tn(hi)}.`),
      ]),
      hintRetry: interior ? (a < 0 ? `Der Scheitel bei x = 0 ist der höchste Punkt. Vergleiche seinen Wert mit den Werten an den Rändern.` : `Der Scheitel bei x = 0 ist der tiefste Punkt. Der größte Wert liegt deshalb an einem der beiden Ränder.`) : `Zwischen den Rändern liegt keine Extremstelle im Intervall. Der größte Wert liegt deshalb an einem der beiden Ränder.` },
    step("Gib die Wertemenge an.", [fm([`W_{${name}} = \\left\\{y \\mid `, num(lo, { width: 4 }), "\\ ", relSel(["≤", "<"], "≤", { "<": "Der Wert wird angenommen: Er gehört dazu, also ≤." }), "\\ y\\ ", relSel(["≤", "<"], "≤", { "<": "Der Wert wird angenommen: Er gehört dazu, also ≤." }), "\\ ", num(hi, { width: 4 }), "\\right\\}"])],
      "Werden der kleinste und der größte Wert tatsächlich angenommen? Welche 2 Zeichen folgen daraus?", `W = { y | ${tn(lo)} ≤ y ≤ ${tn(hi)} }`, [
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
        ].filter((m) => m.term !== termAns) }])], `Welcher der Beträge ${comma(g)} € und ${comma(p)} € kommt nur einmal dazu, welcher bei jeder weiteren Einheit?`, `${name}(x) = ${termAns.replace(/,/g, ",")}`, [
          wl("Fester Betrag", `${t.g}: ${comma(g)} € – kommt einmal dazu.`),
          wl("Veränderlicher Teil", `${comma(p)} € ${t.p}: ${comma(p)} · x.`),
          wl("Gleichung", `${name}(x) = ${comma(p)}x + ${comma(g)}`),
        ]),
        cap ? step("Welche Werte darf x annehmen?", [fm(["D = \\left\\{x \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Auch x = 0 ist sinnvoll: Dann zahlst du nur den festen Betrag." }), "\\ x\\ ", relSel(["<", "≤"], "≤", { "<": `Genau ${cap} ${t.unit} sind noch möglich („höchstens“).` }), "\\ ", num(cap, { width: 3 }), "\\right\\}"])],
          `Die ${t.x} ist höchstens ${cap} ${t.unit}. Gehört ${cap} noch dazu? Darf sie auch 0 sein?`, `D = { x | 0 ≤ x ≤ ${cap} }`, [
            wl("Untergrenze", "Die Größe ist nicht negativ; x = 0 ist möglich."),
            wl("Obergrenze", `Höchstens ${cap}: Der Wert ${cap} gehört noch dazu (≤).`),
          ]) : step("Welche Werte darf x annehmen?", [fm(["D = \\left\\{x \\mid x\\ ", relSel(relOrd, "≥", { ">": "Auch x = 0 ist sinnvoll: Dann zahlst du nur den festen Betrag.", "≤": `Die ${t.x} kann nicht negativ sein.`, "<": `Die ${t.x} kann nicht negativ sein.` }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          `Kann die ${t.x} negativ sein? Ist $x = 0$ sinnvoll?`, "D = { x | x ≥ 0 }", [
            wl("Sinnvoll", `Die ${t.x} ist nicht negativ.`),
            wl("Null", "x = 0 ist möglich (nur der feste Betrag wird bezahlt): x ≥ 0."),
          ]),
        { ...step(`Berechne den Preis bei x = ${x0} ${t.xUnit}.`, [text(`${name}(${x0}) = `, num(val0, { width: 5, unit: "€", mistakes: mks(val0, [
          mk(r6(g * x0 + p), "Prüfe, welche Zahl mit x multipliziert wird: der Preis je Einheit.", "Der feste Betrag wird nicht mit x multipliziert.", "tarif.vertauscht", { row: 0, short: "Der Preis je Einheit wird mit x multipliziert." }),
          mk(r6(p * x0), "Der feste Betrag fehlt noch.", "Zum veränderlichen Teil kommt der feste Betrag hinzu.", "tarif.ohne-fest", { row: 0, short: "Zum veränderlichen Teil den festen Betrag addieren." }),
          mk(r6((g + p) * x0), "Der feste Betrag wird nur einmal bezahlt, nicht für jede Einheit.", "Die Grundgebühr steht nur einmal in der Rechnung.", "tarif.fest-mal-x", { row: 0, short: "Der feste Betrag zählt nur einmal." }),
        ]) }))], `Setze $x = ${x0}$ in $${name}(x) = ${comma(p)}x + ${comma(g)}$ ein: Welcher Teil wird mit ${x0} malgenommen?`, `${name}(${x0}) = ${comma(p)} · ${x0} + ${comma(g)} = ${comma(val0)} €`, [
          wl("Einsetzen", `${name}(${x0}) = ${comma(p)} · ${x0} + ${comma(g)}`),
          wl("Ausrechnen", `${comma(r6(p * x0))} + ${comma(g)} = ${comma(val0)}`),
        ]), hintRetry: `Multipliziere zuerst ${comma(p)} · ${x0} = ${comma(r6(p * x0))}. Addiere dann den festen Betrag ${comma(g)} dazu.` },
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
        ] }])], `Für das Rechteck gilt $a \\cdot b = ${A}$. Womit bekommst du $b$ allein?`, `b(a) = ${A} : a`, [
          wl("Flächeninhalt", `a · b = ${A}`),
          wl("Nach b auflösen", `b = ${A} : a`),
        ]),
        capA ? step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "a = 0 geht nicht: Eine Seite der Länge 0 ergibt keine Fläche." }), "\\ a\\ ", relSel(["<", "≤"], "≤", { "<": `Genau ${capA} m sind noch erlaubt („höchstens“).` }), "\\ ", num(capA, { width: 3 }), "\\right\\}"])],
          `Darf $a = 0$ sein? Gehört ${capA} m noch dazu?`, `D = { a | 0 < a ≤ ${capA} }`, [
            wl("Untergrenze", "Eine Seitenlänge ist positiv: a > 0."),
            wl("Obergrenze", `Höchstens ${capA} m: a ≤ ${capA}.`),
          ]) : step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid a\\ ", relSel(relOrd, ">", { "≥": "a = 0 geht nicht: Eine Seite der Länge 0 ergibt keine Fläche, und durch 0 kann man nicht teilen.", "≤": "Eine Länge ist positiv.", "<": "Eine Länge ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          `Darf $a = 0$ sein, wenn die Fläche ${A} m² beträgt? Warum nicht?`, "D = { a | a > 0 }", [
            wl("Länge", "Eine Seitenlänge ist eine positive Zahl."),
            wl("Null", "a = 0 würde die Fläche 0 ergeben – das passt nicht."),
          ]),
        step(`Berechne b für a = ${a0}.`, [text(`b(${a0}) = `, num(r6(A / a0), { width: 4, unit: "m", mistakes: mks(r6(A / a0), [
          mk(A * a0, "Die Fläche wird durch a geteilt, nicht mit a multipliziert.", "b = A : a.", "fl.mal", { row: 0, short: "b = A : a." }),
          mk(r6(a0 / A), "Teile den Flächeninhalt durch a, nicht umgekehrt.", "b = A : a.", "fl.kehrwert", { row: 0, short: "A : a, nicht a : A." }),
        ]) }))], `Setze $a = ${a0}$ in $b = ${A} : a$ ein: Was ergibt ${A} : ${a0}?`, `b(${a0}) = ${A} : ${a0} = ${r6(A / a0)} m`, [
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
        ] }])], `Für den Körper gilt $V = a^{2} \\cdot h = ${V}$. Womit teilst du, um $h$ zu bekommen?`, `h(a) = ${V} : a²`, [
          wl("Volumen", `V = a² · h = ${V}`),
          wl("Nach h auflösen", `h = ${V} : a²`),
        ]),
        step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid a\\ ", relSel(relOrd, ">", { "≥": "a = 0 geht nicht: Durch 0 kann man nicht teilen.", "≤": "Eine Kantenlänge ist positiv.", "<": "Eine Kantenlänge ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          `Darf $a = 0$ sein, wenn das Volumen ${V} dm³ beträgt?`, "D = { a | a > 0 }", [wl("Länge", "Eine Kante ist eine positive Länge."), wl("Null", "a = 0 würde durch 0 teilen.")]),
        step("Welche Werte kann die Höhe annehmen?", [fm(["W = \\left\\{h \\mid h\\ ", relSel(relOrd, ">", { "≥": "h = 0 würde ein Volumen von 0 ergeben.", "≤": "Die Höhe ist positiv.", "<": "Die Höhe ist positiv." }), "\\ ", num(0, { width: 3 }), "\\right\\}"])],
          `Kann $h = 0$ werden, wenn ${V} dm³ fest bleiben?`, "W = { h | h > 0 }", [wl("Bruch", `${V} : a² ist positiv, denn a² ist positiv.`), wl("Null", "Ein Bruch mit Zähler ≠ 0 ist nie 0.")]),
        { ...step(`Berechne h für a = ${a0}.`, [text(`h(${a0}) = `, num(h0, { width: 4, unit: "dm", mistakes: mks(h0, [mk(r6(V / a0), "Im Nenner steht a², nicht nur a.", "h = V : a².", "qu.nur-a", { row: 0, short: "Durch a² teilen." }), mk(V - a0 * a0, "V wird durch a² geteilt, nicht minus a² gerechnet.", "h = V : a².", "qu.minus", { row: 0, short: "h = V : a²." })]) }))], `Setze $a = ${a0}$ in $h = ${V} : a²$ ein: Was ergibt ${a0}²?`, `h(${a0}) = ${V} : ${a0 * a0} = ${h0} dm`, [wl("Einsetzen", `h(${a0}) = ${V} : ${a0}²`), wl("Ausrechnen", `${V} : ${a0 * a0} = ${comma(h0)}`)]), hintRetry: `Rechne zuerst ${a0}² = ${a0 * a0}. Teile dann ${V} durch dieses Ergebnis.` },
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
  const termStep = step("Stelle b in Abhängigkeit von a auf.", [fm(["b(a) = ", termField])], `Für den Zaun gilt $2a + 2b = ${U}$. Was musst du mit ${U} zuerst machen, bevor du a abziehst?`, `b(a) = ${half} − a`, [
    wl("Umfang", `2a + 2b = ${U}`),
    wl("Nach b auflösen", `a + b = ${half}, also b = ${half} − a.`),
  ]);
  if (v === "zaun") {
    const a0 = pick(rng, [4, 5, 6, 8, 10].filter((x) => x < half - 1));
    return ctx(zk.key, { intro: [text(intro)], steps: [
      termStep,
      step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "a = 0 geht nicht: Dann gäbe es kein Gehege." }), "\\ a\\ ", relSel(["<", "≤"], "<", { "≤": `Bei a = ${half} wäre b = 0: Das Gehege gäbe es nicht mehr.` }), "\\ ", num(half, { width: 3 }), "\\right\\}"])],
        "Wann wäre die zweite Seite $b$ genau 0? Was folgt daraus für $a$?", `D = { a | 0 < a < ${half} }`, [
          wl("a positiv", "a muss größer als 0 sein."),
          wl("b positiv", `b = ${half} − a > 0, also a < ${half}.`),
        ]),
      step("Welche Werte kann b annehmen?", [fm(["W = \\left\\{b \\mid ", num(0, { width: 3 }), "\\ ", relSel(["<", "≤"], "<", { "≤": "b = 0 geht nicht: Dann gäbe es kein Gehege." }), "\\ b\\ ", relSel(["<", "≤"], "<", { "≤": `b = ${half} würde a = 0 bedeuten.` }), "\\ ", num(half, { width: 3 }), "\\right\\}"])],
        `Wenn $a$ fast 0 ist, wie groß wird $b$? Und wenn $a$ fast an $${U} : 2$ heranreicht?`, `W = { b | 0 < b < ${half} }`, [
          wl("Größtes b", `a fast 0: b fast ${half}, aber nie ganz.`),
          wl("Kleinstes b", "a fast so groß wie der halbe Umfang: b fast 0, aber nie ganz."),
        ]),
      { ...step(`Berechne b für a = ${a0}.`, [text(`b(${a0}) = `, num(half - a0, { width: 4, unit: "m", mistakes: mks(half - a0, [mk(U - a0, "Halbiere zuerst den Umfang.", "b = U/2 − a.", "zaun.nicht-halbiert", { row: 0, short: "b = U/2 − a." }), mk(half + a0, "Die Seite b ist kürzer, wenn a größer wird: Subtrahiere.", "b = U/2 − a.", "zaun.addiert", { row: 0, short: "b = U/2 − a: subtrahieren." })]) }))], `Setze $a = ${a0}$ in $b = ${U} : 2 − a$ ein: Was ergibt ${U} : 2?`, `b(${a0}) = ${half} − ${a0} = ${half - a0} m`, [wl("Einsetzen", `b(${a0}) = ${half} − ${a0}`), wl("Ausrechnen", `b(${a0}) = ${half - a0} m`)]), hintRetry: `Teile zuerst ${U} durch 2: ${U} : 2 = ${half}. Ziehe dann ${a0} ab.` },
    ] });
  }
  const lo = pick(rng, [2, 3, 4]), hi = pick(rng, [half - 6, half - 4, half - 8].filter((x) => x > lo + 2));
  return ctx(zk.key, { intro: [text(`${intro} Die Seite a soll mindestens ${lo} m und höchstens ${hi} m lang sein.`)], steps: [
    termStep,
    step("Welche Werte darf a annehmen?", [fm(["D = \\left\\{a \\mid ", num(lo, { width: 3 }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen sind erlaubt („zwischen … und …“ schließt sie hier ein)." }), "\\ a\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen sind erlaubt („zwischen … und …“ schließt sie hier ein)." }), "\\ ", num(hi, { width: 3 }), "\\right\\}"])],
      `Darf $a$ genau ${lo} m oder ${hi} m lang sein? Was heißt das für die Zeichen?`, `D = { a | ${lo} ≤ a ≤ ${hi} }`, [wl("Grenzen", `a darf von ${lo} m bis ${hi} m gehen.`), wl("Zeichen", "Die Grenzen sind erlaubt: ≤.")]),
    step("Welche Werte kann b annehmen?", [fm(["W = \\left\\{b \\mid ", num(half - hi, { width: 3, mistakes: mks(half - hi, [mk(half - lo, "Wenn a größer wird, wird b kleiner: Der kleinste Wert von b gehört zum größten a.", "b = U/2 − a fällt, wenn a wächst.", "zaun.umgekehrt", { row: 0, short: "b fällt, wenn a wächst." })]) }), "\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen werden angenommen: ≤." }), "\\ b\\ ", relSel(["<", "≤"], "≤", { "<": "Die Grenzen werden angenommen: ≤." }), "\\ ", num(half - lo, { width: 3 }), "\\right\\}"])],
      `Wenn $a$ von ${lo} auf ${hi} wächst, wird $b$ größer oder kleiner? Setze beide Grenzen in $b = ${U} : 2 − a$ ein.`, `W = { b | ${half - hi} ≤ b ≤ ${half - lo} }`, [
        wl("Kleinstes b", `a = ${hi}: b = ${half} − ${hi} = ${half - hi}.`),
        wl("Größtes b", `a = ${lo}: b = ${half} − ${lo} = ${half - lo}.`),
      ]),
    { ...step(`Berechne b für a = ${lo + 1}.`, [text(`b(${lo + 1}) = `, num(half - lo - 1, { width: 4, unit: "m", mistakes: mks(half - lo - 1, [mk(U - lo - 1, "Halbiere zuerst den Umfang.", "b = U/2 − a.", "zaun.nicht-halbiert", { row: 0, short: "b = U/2 − a." }), mk(half + lo + 1, "Die Seite b ist kürzer, wenn a größer wird: Subtrahiere.", "b = U/2 − a.", "zaun.addiert", { row: 0, short: "b = U/2 − a: subtrahieren." })]) }))], `Setze $a = ${lo + 1}$ in $b = ${U} : 2 − a$ ein: Was ergibt ${U} : 2?`, `b(${lo + 1}) = ${half} − ${lo + 1} = ${half - lo - 1} m`, [wl("Einsetzen", `b(${lo + 1}) = ${half} − ${lo + 1}`), wl("Ausrechnen", `b(${lo + 1}) = ${half - lo - 1} m`)]), hintRetry: `Teile zuerst ${U} durch 2: ${U} : 2 = ${half}. Ziehe dann ${lo + 1} ab.` },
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
        `Schau auf die Enden: Sind bei ${tn(a)} und ${tn(b)} die Punkte ausgefüllt oder offen?`, `${tn(a)} ${loC ? "≤" : "<"} x ${hiC ? "≤" : "<"} ${tn(b)}`, [
          wl("Linker Rand", `Bei ${tn(a)} ist der Punkt ${loC ? "ausgefüllt: Die Zahl gehört dazu (≤)" : "ein Ring: Die Zahl gehört nicht dazu (<)"}.`),
          wl("Rechter Rand", `Bei ${tn(b)} ist der Punkt ${hiC ? "ausgefüllt: Die Zahl gehört dazu (≤)" : "ein Ring: Die Zahl gehört nicht dazu (<)"}.`),
        ]),
      step("Schreibe die Menge als Intervall.", [fig, text("Intervall: ", ivGap(ans, { mistakes: [
        { interval: ivText(a, b, !loC, hiC), message: "Prüfe den linken Rand: Gehört die Zahl dazu? Dann steht die Klammer nach innen (eckig), sonst nach außen.", why: "Bei einem abgeschlossenen Rand zeigt die Klammer zur Zahl hin, bei einem offenen Rand von ihr weg.", row: 1, short: `Linker Rand ${loC ? "gehört dazu: eckig" : "gehört nicht dazu: Klammer nach außen"}.` },
        { interval: ivText(a, b, loC, !hiC), message: "Prüfe den rechten Rand: Gehört die Zahl dazu? Dann steht die Klammer nach innen (eckig), sonst nach außen.", why: "Bei einem abgeschlossenen Rand zeigt die Klammer zur Zahl hin, bei einem offenen Rand von ihr weg.", row: 1, short: `Rechter Rand ${hiC ? "gehört dazu: eckig" : "gehört nicht dazu: Klammer nach außen"}.` },
      ] }))],
        `Prüfe an den Enden ${tn(a)} und ${tn(b)}, ob dort ein Ring oder ein ausgefüllter Punkt ist: Wohin zeigt dann die Klammer?`, ivShow(ans), [
          wl("Grenzen", `Links ${tn(a)}, rechts ${tn(b)}: Die kleinere Zahl steht links.`),
          wl("Klammern", `${ivShow(ans)} – ${loC ? "links eckig nach innen" : "links nach außen"}, ${hiC ? "rechts eckig nach innen" : "rechts nach außen"}.`),
        ]),
    ] };
  }
  if (level === 2) {
    if (coin(rng, 0.12)) {
      const sp = pick(rng, [{ t: "ℝ⁺", a: "]0; ∞[", w: "alle positiven Zahlen" }, { t: "ℝ₀⁺", a: "[0; ∞[", w: "alle positiven Zahlen und die 0" }, { t: "ℝ⁻", a: "]-∞; 0[", w: "alle negativen Zahlen" }, { t: "ℝ₀⁻", a: "]-∞; 0]", w: "alle negativen Zahlen und die 0" }]);
      return { steps: [step("Schreibe die Menge als Intervall.", [text(`${sp.t} = `, ivGap(sp.a))], `Gehört bei ${sp.t} die 0 dazu? Was setzt du an der Stelle von ∞ in die Klammer?`, ivShow(sp.a), [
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
      ].filter((m) => m.interval !== ans) }))], `Gehört die Randzahl ${tn(a)} dazu? Unendlich erreichst du nie: Wie schließt du dort die Klammer?`, ivShow(ans), [
        wl("Rand", `${form === "≥" || form === "≤" ? `x ${form} ${tn(a)}: Die Zahl ${tn(a)} gehört dazu (eckig)` : `x ${form} ${tn(a)}: Die Zahl ${tn(a)} gehört nicht dazu (Klammer nach außen)`}.`),
        wl("Richtung", `${form === "≥" || form === ">" ? "Es geht nach rechts ohne Ende: bis ∞" : "Es geht nach links ohne Ende: ab −∞"}, dort immer offen.`),
      ]),
    ] };
    return { steps: [
      step("Schreibe die Menge mit einer Ungleichung.", [text(`M = ${ivShow(ans)} = `), fm([`\\left\\{${vv} \\mid ${vv}\\ `, relSel(RELS, form, { [form === "≥" ? ">" : form === ">" ? "≥" : form === "≤" ? "<" : "≤"]: form === "≥" || form === "≤" ? "Die Randzahl gehört dazu: Die Klammer zeigt zur Zahl hin." : "Die Randzahl gehört nicht dazu: Die Klammer zeigt von der Zahl weg.", [form === "≥" ? "≤" : form === "≤" ? "≥" : form === ">" ? "<" : ">"]: "Prüfe die Richtung: Wohin geht das Intervall – bis ∞ oder ab −∞?" }), "\\ ", num(a, { width: 3 }), "\\right\\}"])],
        `Geht die Menge bis ∞ oder ab −∞? Steht die Klammer bei ${tn(a)} eckig oder nach außen?`, `x ${form} ${tn(a)}`, [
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
      step("Welche Zahl gehört nicht zur Menge?", [fig, { t: "solset", answer: [a], fields: 3, signed: true, lead: "fehlt:" }], `Die Gerade ist zwischen ${Math.max(-9, a - 5)} und ${Math.min(9, a + 5)} gezeichnet. Wo fehlt ein Stück, wo sitzt ein Ring?`, `${tn(a)}`, [wl("Lücke", `Bei ${tn(a)} sitzt ein Ring: Diese Zahl gehört nicht dazu.`)]),
      { ...step("Schreibe die Menge mit Intervallen oder mit ∖.", [fig, text("M = ", ivGap(ans, { mistakes: [{ interval: "ℝ", message: "Das ist die ganze Zahlengerade. Eine Zahl soll fehlen.", why: "Die Menge hat eine Lücke.", row: 1, short: "Eine Zahl fehlt." }, { interval: `]-∞; ${iv(a)}] ∪ [${iv(a)}; ∞[`, message: "Die Zahl in der Lücke darf nicht dabei sein: Die Klammern stehen nach außen.", why: "Eckige Klammern würden die Zahl einschließen.", row: 1, short: "Die Lücke ist ausgeschlossen: Klammern nach außen." }] }))],
        `2 Teile links und rechts der Lücke: Wo beginnt und endet jeder Teil, und welche Zahl fehlt?`, `ℝ ∖ {${tn(a)}}`, [
          wl("Teile", `Links von ${tn(a)}: ]−∞; ${tn(a)}[, rechts: ]${tn(a)}; ∞[.`),
          wl("Zusammen", `Vereinigung: ]−∞; ${tn(a)}[ ∪ ]${tn(a)}; ∞[ = ℝ ∖ {${tn(a)}}.`),
        ]), hintRetry: `Der linke Teil ist ]−∞; ${tn(a)}[. Beginne den rechten bei ${tn(a)} und verbinde beide mit ∪.` },
    ] };
  }
  if (v === "ohne2") {
    const a = randInt(rng, -6, 3), b = a + randInt(rng, 2, 5);
    const fig = numberLineFigure(Math.max(-9, a - 3), Math.min(9, b + 3), [{ from: -Infinity, to: a }, { from: a, to: b }, { from: b, to: Infinity }]);
    const ans = `]-∞; ${iv(a)}[ ∪ ]${iv(a)}; ${iv(b)}[ ∪ ]${iv(b)}; ∞[`;
    return { steps: [
      step("Welche Zahlen gehören nicht zur Menge?", [fig, { t: "solset", answer: [a, b], fields: 3, signed: true, lead: "fehlt:" }], "Schau auf die Zahlengerade: An welchen 2 Stellen sitzt ein Ring?", `${tn(a)} und ${tn(b)}`, [wl("Lücken", `Bei ${tn(a)} und bei ${tn(b)} sitzt je ein Ring.`)]),
      { ...step("Schreibe die Menge mit Intervallen oder mit ∖.", [fig, text("M = ", ivGap(ans, { mistakes: [{ interval: `]-∞; ${iv(a)}[ ∪ ]${iv(b)}; ∞[`, message: "Zwischen den beiden Lücken liegen auch Zahlen, die dazugehören.", why: "Die Menge besteht aus drei Teilen.", row: 1, short: "Zwischen den Lücken liegt ein weiterer Teil." }] }))],
        "2 Zahlen fehlen: Wie viele Teile entstehen dann? Welche Grenzen hat der mittlere Teil?", `ℝ ∖ {${tn(a)}; ${tn(b)}}`, [
          wl("Teile", `Drei Teile: links von ${tn(a)}, zwischen ${tn(a)} und ${tn(b)}, rechts von ${tn(b)}.`),
          wl("Schreibweise", `ℝ ∖ {${tn(a)}; ${tn(b)}} geht auch.`),
        ]), hintRetry: `Der linke Teil ist ]−∞; ${tn(a)}[. Der mittlere reicht bis ${tn(b)}.` },
    ] };
  }
  const a = randInt(rng, -6, 3), b = a + randInt(rng, 2, 5);
  const aC = coin(rng), bC = coin(rng);
  const fig = numberLineFigure(Math.max(-9, a - 3), Math.min(9, b + 3), [{ from: -Infinity, to: a, toClosed: aC }, { from: b, to: Infinity, fromClosed: bC }]);
  const ans = `]-∞; ${iv(a)}${aC ? "]" : "["} ∪ ${bC ? "[" : "]"}${iv(b)}; ∞[`;
  return { steps: [
    step("Beschreibe die Menge mit Ungleichungen.", [fig, fm([`x\\ `, relSel(["<", "≤"], aC ? "≤" : "<", { [aC ? "<" : "≤"]: aC ? "Ausgefüllter Punkt: Die Zahl gehört dazu (≤)." : "Ring: Die Zahl gehört nicht dazu (<)." }), `\\ ${texNum(a)}\\quad\\text{oder}\\quad x\\ `, relSel([">", "≥"], bC ? "≥" : ">", { [bC ? ">" : "≥"]: bC ? "Ausgefüllter Punkt: Die Zahl gehört dazu (≥)." : "Ring: Die Zahl gehört nicht dazu (>)." }), `\\ ${texNum(b)}`])],
      `Prüfe bei ${tn(a)} und ${tn(b)}: Punkt ausgefüllt oder Ring? Welches Zeichen gehört dann dazu?`, `x ${aC ? "≤" : "<"} ${tn(a)} oder x ${bC ? "≥" : ">"} ${tn(b)}`, [
        wl("Links", `Bis ${tn(a)}: ${aC ? "≤" : "<"}.`), wl("Rechts", `Ab ${tn(b)}: ${bC ? "≥" : ">"}.`),
      ]),
    step("Schreibe die Menge mit Intervallen.", [fig, text("M = ", ivGap(ans, { form: "interval", mistakes: [{ interval: `]-∞; ${iv(b)}${bC ? "[" : "]"}`, message: "Es sind zwei getrennte Teile: Dazwischen liegen Zahlen, die nicht dazugehören.", why: "Die Menge hat eine Lücke zwischen den beiden Teilen.", row: 1, short: "Zwei getrennte Teile mit ∪ verbinden." }] }))],
      `Links bis ${tn(a)}, rechts ab ${tn(b)}: Wie verbindest du die 2 Intervalle?`, ivShow(ans), [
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
          `Durch 0 darfst du nicht teilen. Darf der Nenner ${base} überhaupt 0 werden?`, cond, [wl("Nenner", `Im Nenner steht ${base}.`), wl("Bedingung", `Der Nenner darf nicht 0 sein: ${cond}.`)]),
        step("Welche Zahl ist ausgeschlossen?", [fm([`D = \\mathbb{R} \\setminus \\left\\{`, num(z, { width: 3, mistakes: mks(z, [mk(-z, "Setze den Nenner gleich 0 und löse: Welche Zahl macht ihn zu 0?", "x − z = 0 ergibt x = z.", "def.vorzeichen", { row: 0, short: "Nenner gleich 0 setzen und nach x auflösen." })]) }), "\\right\\}"])], `Der Nenner aus dem Schritt davor darf nicht 0 werden. Wie löst du die Gleichung nach x auf?`, `D = ℝ ∖ {${tn(z)}}`, [wl("Nenner null", `${base} = 0 → x = ${tn(z)}`), wl("Menge", `D = ℝ ∖ {${tn(z)}}`)]),
      ] };
    }
    const base = z === 0 ? "x" : `x ${z > 0 ? "−" : "+"} ${Math.abs(z)}`;
    const cond = `${base} ≥ 0`;
    return { steps: [
      step("Welche Bedingung muss gelten?", [mathC(`${name}(x) = \\sqrt{${lin(1, -z)}}`), choice(rng, cond, [`${base} ≠ 0`, `${base} > 0`, `${base} ≤ 0`], { [`${base} ≠ 0`]: "Der Radikand darf auch 0 sein; verboten sind nur negative Zahlen.", [`${base} > 0`]: "√0 = 0 ist erlaubt: Der Radikand darf 0 sein.", [`${base} ≤ 0`]: "Unter der Wurzel darf nichts Negatives stehen – das Zeichen zeigt in die falsche Richtung." })],
        `Unter der Wurzel steht ${base}. Darf dieser Ausdruck negativ werden?`, cond, [wl("Radikand", `Unter der Wurzel steht ${base}.`), wl("Bedingung", `Er darf nicht negativ sein: ${cond}.`)]),
      step("Löse die Bedingung.", [fm(["x\\ ", relSel(RELS, "≥", { ">": "Auch der Randwert ist erlaubt: √0 = 0.", "≤": "Löse nach x auf: Die Richtung bleibt wie in der Bedingung.", "<": "Löse nach x auf: Die Richtung bleibt wie in der Bedingung." }), "\\ ", num(z, { width: 3, mistakes: mks(z, [mk(-z, "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", "x − z ≥ 0 ergibt x ≥ z.", "def.vorzeichen", { row: 0, short: "Die Zahl mit umgekehrtem Vorzeichen auf die andere Seite bringen." })]) })])], `Der Ausdruck unter der Wurzel muss ≥ 0 sein. Wie bringst du die Zahl auf die andere Seite?`, `x ≥ ${tn(z)}`, [wl("Umformen", `${base} ≥ 0 → x ≥ ${tn(z)}`)]),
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
        { ...step("Löse: Wann ist der Nenner 0?", [mathC(`${name}(x) = \\frac{${A}}{${term}}`), fm([`${term} = 0 \\quad\\Rightarrow\\quad x = `, num(z, { width: 3, mistakes: mks(z, [mk(-z, "Prüfe das Vorzeichen beim Umstellen.", "kx + c = 0 ergibt x = −c : k.", "def.vorzeichen", { row: 1, short: "Vorzeichen beim Umstellen prüfen." }), mk(r6(c), "Teile auch durch den Faktor vor x.", "kx = −c, also x = −c : k.", "def.faktor", { row: 1, short: "Durch den Faktor vor x teilen." }), mk(r6(-c), "Teile auch durch den Faktor vor x.", "kx = −c, also x = −c : k.", "def.faktor", { row: 1, short: "Durch den Faktor vor x teilen." })]) })])],
          `Setze ${term} = 0. Wie bekommst du x allein, wenn ${k} davorsteht?`, `x = ${tn(z)}`, [wl("Gleichung", `${term.replace(/-/g, "−")} = 0`), wl("Lösen", `x = ${tn(z)}`)]), ...(c === 0 ? {} : { hintRetry: `Bringe ${tn(c)} auf die andere Seite: ${tn(k)}x = ${tn(-c)}. Teile dann durch ${tn(k)}.` }) },
        step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans))], `Alle Zahlen sind erlaubt außer der Stelle, an der der Nenner 0 wird. Wie schreibst du das als Intervall oder mit ∖?`, `ℝ ∖ {${tn(z)}}`, [wl("Menge", `Alle Zahlen außer ${tn(z)}: ℝ ∖ {${tn(z)}} bzw. ]−∞; ${tn(z)}[ ∪ ]${tn(z)}; ∞[.`)]),
      ] };
    }
    const ans = k > 0 ? `[${iv(z)}; ∞[` : `]-∞; ${iv(z)}]`;
    const rel = k > 0 ? "≥" : "≤";
    return { steps: [
      { ...step("Löse: Was darf unter der Wurzel stehen?", [mathC(`${name}(x) = \\sqrt{${term}}`), fm([`${term} \\ge 0 \\quad\\Rightarrow\\quad x\\ `, relSel(RELS, rel, { [k > 0 ? "≤" : "≥"]: k < 0 ? "Beim Teilen durch eine negative Zahl dreht sich das Zeichen um." : "Prüfe die Richtung.", ">": "Der Randwert ist erlaubt: √0 = 0.", "<": "Der Randwert ist erlaubt: √0 = 0." }), "\\ ", num(z, { width: 3 })])],
        k < 0 ? `Teile ${term} ≥ 0 durch ${k}. Was passiert mit dem Zeichen, wenn der Teiler negativ ist?` : `Teile ${term} ≥ 0 durch ${k}: Welche Ungleichung für $x$ bleibt danach?`, `x ${rel} ${tn(z)}`, [wl("Ungleichung", `${term.replace(/-/g, "−")} ≥ 0`), wl("Lösen", k < 0 ? `Durch ${tn(k)} teilen: Das Zeichen dreht sich um: x ≤ ${tn(z)}.` : `x ≥ ${tn(z)}`)]), ...(c === 0 ? {} : { hintRetry: `Bringe ${tn(c)} auf die andere Seite: ${tn(k)}x ≥ ${tn(-c)}. Teile dann durch ${tn(k)} und prüfe das Zeichen.` }) },
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: k > 0 ? `]${iv(z)}; ∞[` : `]-∞; ${iv(z)}[`, message: "Der Randwert gehört dazu: √0 = 0 ist erlaubt.", why: "Der Radikand darf 0 sein.", row: 0, short: "Der Randwert gehört dazu: eckige Klammer." }] }))], "Der Wert 0 unter der Wurzel ist erlaubt. Setzt du an der Grenze eine eckige oder eine runde Klammer?", ivShow(ans), [wl("Menge", `x ${rel} ${tn(z)} ergibt ${ivShow(ans)}.`)]),
    ] };
  }
  // Stufe 3
  const v = pick(rng, ["a", "b", "c"] as const);
  if (v === "a") {
    const a = pick(rng, [2, 3, 4, 5, 6, 7]);
    const numer = pick(rng, ["x", "1", "2", "3", "x + 1", "5"]);
    const ans = `ℝ∖{-${a}; ${a}}`;
    return { steps: [
      step("Zerlege den Nenner.", [mathC(`${name}(x) = \\frac{${numer}}{x^{2} - ${a * a}}`), fm([`x^{2} - ${a * a} = (x - `, num(a, { width: 2 }), ")(x + ", num(a, { width: 2 }), ")"])], `x² − ${a * a} ist eine Differenz von Quadraten. Welche 2 gleichen Faktoren ergeben ${a * a}?`, `x² − ${a * a} = (x − ${a})(x + ${a})`, [wl("Formel", `a² − b² = (a − b)(a + b) mit b = ${a}`)]),
      step("Welche Zahlen sind ausgeschlossen?", [{ t: "solset", answer: [-a, a], fields: 2, signed: true, lead: "verboten:" }], "Ein Produkt wird 0, wenn ein Faktor 0 ist. Prüfe die 2 Faktoren einzeln.", `${tn(-a)} und ${tn(a)}`, [wl("Nenner null", `(x − ${a})(x + ${a}) = 0 → x = ${a} oder x = ${tn(-a)}`)]),
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans))], `Die 2 verbotenen Zahlen stehen schon fest. Wie notierst du ℝ ohne sie?`, `ℝ ∖ {${tn(-a)}; ${a}}`, [wl("Menge", `D = ℝ ∖ {${tn(-a)}; ${a}}`)]),
    ] };
  }
  if (v === "b") {
    const a = randInt(rng, -5, 6);
    const ans = `]-∞; ${iv(a)}[`;
    const radTex = a === 0 ? "-x" : `${texNum(a)} - x`;
    return { steps: [
      step("Was muss unter der Wurzel gelten?", [mathC(`${name}(x) = \\frac{1}{\\sqrt{${radTex}}}`), fm([`${radTex}\\ `, relSel(RELS, ">", { "≥": "Die Wurzel steht im Nenner: Der Nenner darf nicht 0 sein.", "≤": "Der Radikand muss positiv sein.", "<": "Der Radikand muss positiv sein." }), "\\ ", num(0, { width: 2 })])], `Die Wurzel steht im Nenner. Darf ${radTex} gleich 0 werden?`, `${a === 0 ? "−x" : `${tn(a)} − x`} > 0`, [wl("Wurzel", "Unter der Wurzel darf nichts Negatives stehen."), wl("Nenner", "Die Wurzel darf nicht 0 sein: strikt größer als 0.")]),
      step("Löse nach x auf.", [fm(["x\\ ", relSel(RELS, "<", { "≤": "Der Randwert ist verboten, weil die Wurzel im Nenner 0 wäre.", ">": "Beim Umstellen mit −x dreht sich das Zeichen um.", "≥": "Beim Umstellen mit −x dreht sich das Zeichen um." }), "\\ ", num(a, { width: 3 })])], `Die Wurzel aus dem Schritt davor muss positiv sein. Was passiert mit dem Zeichen, wenn du durch −1 teilst?`, `x < ${tn(a)}`, [wl("Umstellen", `${a === 0 ? "−x" : `${tn(a)} − x`} > 0 → x < ${tn(a)}`)]),
      step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: `]-∞; ${iv(a)}]`, message: "Der Randwert ist verboten: Die Wurzel im Nenner wäre 0.", why: "Durch 0 kann man nicht teilen.", row: 0, short: "Der Randwert ist verboten: Klammer nach außen." }] }))], "An der Grenze wäre der Nenner 0. Nimmst du die Grenze in die Menge auf?", ivShow(ans), [wl("Menge", `x < ${tn(a)}: ${ivShow(ans)}`)]),
    ] };
  }
  const a = randInt(rng, 1, 4), b = randInt(rng, 1 - a, 5);
  const ans = `[${iv(-a)}; ${iv(b)}[ ∪ ]${iv(b)}; ∞[`;
  return { steps: [
    step("Was muss unter der Wurzel gelten?", [mathC(`${name}(x) = \\frac{\\sqrt{${lin(1, a)}}}{${lin(1, -b)}}`), fm(["x\\ ", relSel(RELS, "≥", { ">": "√0 = 0 ist erlaubt.", "≤": "Der Radikand darf nicht negativ sein.", "<": "Der Radikand darf nicht negativ sein." }), "\\ ", num(-a, { width: 3, mistakes: mks(-a, [mk(a, "Bringe die Zahl auf die andere Seite: Das Vorzeichen wechselt.", "x + a ≥ 0 ergibt x ≥ −a.", "def.vorzeichen", { row: 0, short: "Die Zahl mit umgekehrtem Vorzeichen auf die andere Seite bringen." })]) })])], `Unter der Wurzel steht ${lin(1, a)}. Darf dieser Ausdruck negativ werden?`, `x ≥ ${tn(-a)}`, [wl("Radikand", `x + ${a} ≥ 0 → x ≥ ${tn(-a)}`)]),
    step("Welche Zahl ist wegen des Nenners ausgeschlossen?", [text("Verboten ist x = ", num(b, { width: 3, mistakes: mks(b, [mk(-b, "Setze den Nenner gleich 0 und löse.", "x − b = 0 ergibt x = b.", "def.vorzeichen", { row: 0, short: "Nenner gleich 0 setzen und nach x auflösen." })]) }))], `Für den Nenner gilt ${lin(1, -b)} ≠ 0. Wie formst du das nach x um?`, `x = ${tn(b)}`, [wl("Nenner null", `x ${b < 0 ? "+" : "−"} ${Math.abs(b)} = 0 → x = ${tn(b)}`)]),
    step("Gib die Definitionsmenge an.", [text("D = ", ivGap(ans, { mistakes: [{ interval: `[${iv(-a)}; ∞[`, message: "Die ausgeschlossene Zahl gehört nicht dazu – hier muss eine Lücke sein.", why: "Der Nenner darf nicht 0 werden.", row: 1, short: "An der ausgeschlossenen Stelle eine Lücke lassen." }, { interval: `ℝ∖{${iv(b)}}`, message: "Zusätzlich gilt die Wurzelbedingung: Links von der unteren Grenze fehlen die Zahlen.", why: "Beide Bedingungen gelten gleichzeitig.", row: 0, short: "Auch die Wurzelbedingung beachten." }] }))], "2 Bedingungen gelten gleichzeitig: unter der Wurzel und im Nenner. Welche Zahlen erfüllen beide?", ivShow(ans), [wl("Beides", `Ab ${tn(-a)}, aber ohne ${tn(b)}.`), wl("Menge", ivShow(ans))]),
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
