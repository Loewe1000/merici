// Jahrgang 12/13 · Kapitel 2.6 Exponentialgleichungen und natürlicher Logarithmus (Teil 1):
// elog-ln-definition, elog-gleichung, elog-keine-loesung, elog-ableitung-a-hoch-x. Siehe scratchpad q/DESIGN-KAP2.md, 2.6.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import {
  ensure, near, C, M, S, T, add, blk, chc, coin, div, ee, fmt, lnC, mathGap, mathOf, mis, mul, neg, nIn, nTex, nn, nnR, pick, randInt, retry, shuffle, sub, text, tm, withRetry, wl, type Ex, type Keys, type TMis,
} from "./util-k12-k2b";

export const elogBlocks: BlockDef[] = [];

/** Term-Feld für exakte Konstanten: exp, ln, Bruch, exact */
export const kC = (vars: string[] = ["x"]): Keys => ({ exp: true, ln: true, fraction: true, exact: true, vars });
/** Term-Feld mit Variable (kein exact) */
export const kV = (vars: string[] = ["x"]): Keys => ({ exp: true, ln: true, fraction: true, vars });
const NAMES = ["f", "g", "h"];
const lnIn = (a: number): string => lnC(a).inp;
const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });

/** x = a / k als Ausdruck (k = ±1 ohne Nenner) */
export function divK(a: Ex, k: number): Ex {
  if (k < 0) return neg(divK(a, -k));
  if (k === 1) return a;
  return div(a, C(k));
}

// ===========================================================================
// 1. elog-ln-definition

interface LnItem { tex: string; val: Ex; mist: TMis[]; hint: string; explain: string; worked: { title: string; text: string; tex?: string }[]; retry?: string }

const mkItem = (tex: string, val: Ex, mist: TMis[], hint: string, worked: LnItem["worked"], retry?: string): LnItem => ({ tex, val, mist, hint, explain: `$${tex}=${val.tex}$`, worked, retry });
const selfCancel = "ln und e hoch (…) heben sich gegenseitig auf.";

function lnItemsL1(rng: Rng): LnItem[] {
  const c = pick(rng, [2, 3, 4, 5, 6, -1, -2, -3, -4]);
  const a = mkItem(`\\ln\\left(e^{${c}}\\right)`, C(c), [
    tm(`e^(${c})`, "ln und e hoch (…) heben sich auf: Die Hochzahl bleibt übrig.", `ln(e^${c}) fragt: Mit welcher Zahl muss man e potenzieren, um e^${c} zu erhalten?`, "Die Antwort steht schon im Exponenten.", "Die Hochzahl ist das Ergebnis.", { tag: "e stehen gelassen", code: "ln.e-bleibt" }),
    ...(c < 0 ? [tm(`${-c}`, "Prüfe das Vorzeichen der Hochzahl.", "Das Ergebnis ist genau die Hochzahl, mit Vorzeichen.", "Lies die Hochzahl noch einmal.", "Das Vorzeichen bleibt.", { tag: "Vorzeichen", code: "ln.vorzeichen" })] : []),
  ], `Schreibe $${`\\ln\\left(e^{${c}}\\right)`}$ als Frage: Mit welcher Hochzahl wird e zu $e^{${c}}$?`, [
    { title: "Umkehrung", text: "ln und e hoch (…) sind Umkehrungen.", tex: `\\ln\\left(e^{${c}}\\right)=${c}` },
    { title: "Ergebnis", text: `Die Hochzahl ${c < 0 ? "−" + -c : c} bleibt übrig.` },
  ]);
  const bPool = [
    mkItem("\\ln(1)", C(0), [tm("1", "e hoch 1 ist e, nicht 1.", "ln(1) fragt: Mit welcher Hochzahl wird e zu 1?", "Welche Hochzahl macht aus e die Zahl 1?", "e^0 = 1, also ln(1) = 0.", { tag: "ln(1) = 1", code: "ln.ln1" })], "Bei ln(1): Welche Hochzahl lässt e zu 1 werden, ohne dass e selbst stehen bleibt?", [{ title: "Frage", text: "Mit welcher Hochzahl wird e zu 1?", tex: "e^{0}=1" }, { title: "Ergebnis", text: "Also ist ln(1) = 0." }]),
    mkItem("\\ln(e)", C(1), [tm("e", "ln(e) ist eine Hochzahl, keine Zahl mit e.", "ln(e) fragt: Mit welcher Hochzahl wird e zu e?", "Welche Hochzahl macht aus e die Zahl e?", "e^1 = e.", { tag: "e statt 1", code: "ln.ln-e" }), tm("0", "e hoch 0 ist 1, nicht e.", "ln(e) fragt nach der Hochzahl, die aus e wieder e macht.", "Welche Hochzahl macht aus e die Zahl e?", "e^1 = e.", { tag: "0 statt 1", code: "ln.ln-e" })], "ln(e) fragt: e hoch welche Zahl ergibt e?", [{ title: "Frage", text: "Mit welcher Hochzahl wird e zu e?", tex: "e^{1}=e" }, { title: "Ergebnis", text: "Also ist ln(e) = 1." }]),
    mkItem("e^{0}", C(1), [tm("0", "e hoch 0 ist 1.", "Jede Zahl hoch 0 ist 1.", "Was ergibt eine Potenz mit der Hochzahl 0?", "x^0 = 1.", { tag: "Potenz 0", code: "ln.e0" })], "Was ergibt eine Zahl hoch 0?", [{ title: "Potenz", text: "Jede Zahl (außer 0) hoch 0 ist 1.", tex: "e^{0}=1" }]),
  ];
  const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
  const cItem = mkItem(`e^{\\ln(${b})}`, C(b), [tm(`ln(${b})`, "e hoch ln(b) ist b selbst.", "e hoch ln(b) hebt das ln wieder auf: Es bleibt b.", selfCancel, "Das ln fällt weg.", { tag: "ln stehen gelassen", code: "ln.ln-bleibt" }), tm(`e*${b}`, "Hier wird nicht multipliziert.", "e hoch (ln(b)) bedeutet: e wird mit ln(b) potenziert.", "Wende die Umkehrung an.", "Umkehrung statt Mal.", { tag: "Mal statt Potenz", code: "ln.mal" })], `Bei e^(ln(${b})): Welche Zahl erhältst du, wenn sich e und der Logarithmus aufheben?`, [{ title: "Umkehrung", text: "e hoch ln(b) ergibt wieder b.", tex: `e^{\\ln(${b})}=${b}` }]);
  return shuffle(rng, [a, pick(rng, bPool), cItem]);
}

function lnItemsL2(rng: Rng): LnItem[] {
  const c = pick(rng, [2, 3, 4, 5]);
  const a = mkItem(`\\ln\\left(\\frac{1}{e^{${c}}}\\right)`, C(-c), [tm(`${c}`, "1/e^c ist e^(−c): Die Hochzahl hat ein Minus.", `Schreibe 1/e^${c} als Potenz von e: Das Vorzeichen der Hochzahl wechselt.`, "Schreibe den Bruch als Potenz mit negativer Hochzahl.", "1/e^c = e^(−c).", { tag: "Vorzeichen", code: "ln.kehrwert" })], `Schreibe 1/e^${c} als e hoch eine negative Zahl: Welche Hochzahl entsteht?`, [{ title: "Umschreiben", text: "Ein Bruch mit e im Nenner ist e hoch eine negative Zahl.", tex: `\\frac{1}{e^{${c}}}=e^{-${c}}` }, { title: "Umkehrung", text: "ln hebt e hoch (…) auf.", tex: `\\ln\\left(e^{-${c}}\\right)=-${c}` }]);
  const q = pick(rng, [[`\\ln\\sqrt{e}`, 0.5, "√e = e^(1/2)", "e^{\\frac{1}{2}}"], [`\\ln\\left(e\\sqrt{e}\\right)`, 1.5, "e·√e = e^(3/2)", "e^{\\frac{3}{2}}"], [`\\ln\\left(\\frac{1}{\\sqrt{e}}\\right)`, -0.5, "1/√e = e^(−1/2)", "e^{-\\frac{1}{2}}"], [`\\ln\\left(e^{2}\\sqrt{e}\\right)`, 2.5, "e²·√e = e^(5/2)", "e^{\\frac{5}{2}}"]] as [string, number, string, string][]);
  const bItem = mkItem(q[0], C(q[1]), [tm(`${nIn(Math.abs(q[1]) < 1 ? q[1] * 2 : Math.round(q[1]))}`, "Die Wurzel ist die Hochzahl $\\frac{1}{2}$.", "Schreibe √e als e hoch 1/2; ln liefert dann die Hochzahl.", "Schreibe die Wurzel als Potenz.", "√e = e^(1/2).", { tag: "Wurzel nicht umgeschrieben", code: "ln.wurzel" })], `Schreibe die Wurzel in $${q[0]}$ als e hoch 1/2. Welche Hochzahlen kommen dann zusammen?`, [{ title: "Umschreiben", text: `${q[2]}.`, tex: q[3] }, { title: "Umkehrung", text: "ln liefert die Hochzahl.", tex: `${q[0]}=${nTex(q[1])}` }]);
  const op = pick(rng, ["+", "-", ":"]);
  const p = randInt(rng, 1, 6), r = randInt(rng, 1, 6);
  const val = op === "+" ? p + r : op === "-" ? p - r : p - r;
  const cTex = op === "+" ? `\\ln\\left(e^{${p}}\\cdot e^{${r}}\\right)` : op === "-" ? `\\ln\\left(\\frac{e^{${p}}}{e^{${r}}}\\right)` : `\\ln\\left(e^{${p}}:e^{${r}}\\right)`;
  const cItem = mkItem(cTex, C(val), [tm(nIn(op === "+" ? p * r : p / r), "Beim Multiplizieren von Potenzen werden die Hochzahlen addiert, beim Dividieren subtrahiert.", "Potenzgesetz: gleiche Basis, Hochzahlen addieren bzw. subtrahieren.", "Wende das Potenzgesetz an und lies dann die Hochzahl ab.", "Potenzgesetz beachten.", { tag: "Potenzgesetz", code: "ln.potenzgesetz" })], `Im Ausdruck $${cTex}$: Welche Rechenart gilt für die Hochzahlen ${p} und ${r}?`, [{ title: "Potenzgesetz", text: op === "+" ? "Gleiche Basis: Hochzahlen addieren." : "Gleiche Basis: Hochzahlen subtrahieren.", tex: `e^{${p}}${op === "+" ? "\\cdot " : ":"}e^{${r}}=e^{${val}}` }, { title: "Umkehrung", text: "ln hebt e hoch (…) auf.", tex: `${cTex}=${val}` }]);
  return shuffle(rng, [a, bItem, cItem]);
}

function lnTask(level: number, rng: Rng) {
  let items: LnItem[];
  let vars = ["x"];
  let extra: { sFour?: Content } | null = null;
  if (level === 1) items = lnItemsL1(rng);
  else if (level === 2) items = lnItemsL2(rng);
  else {
    const letter = pick(rng, ["a", "t", "u"]);
    vars = [letter];
    const m1 = pick(rng, [2, 3, 4]);
    const b1 = pick(rng, [2, 3, 5, 10]);
    const i1 = mkItem(`e^{${m1}\\ln(${b1})}`, C(b1 ** m1), [tm(`${b1}`, "Die Hochzahl vor ln wird zur Hochzahl von b.", "e hoch (m · ln(b)) = (e hoch ln(b)) hoch m = b hoch m.", "Wende ein Potenzgesetz an: e hoch (m · ln(b)) = (e hoch ln(b)) hoch m.", "Hochzahl m beachten.", { tag: "Hochzahl vergessen", code: "ln.hochzahl" })], `e^(${m1} · ln(${b1})): Welche Zahl wird mit sich selbst ${m1}-mal multipliziert?`, [{ title: "Potenzgesetz", text: "Die Hochzahl m · ln(b) kann als (e hoch ln(b)) hoch m geschrieben werden.", tex: `e^{${m1}\\ln(${b1})}=\\left(e^{\\ln(${b1})}\\right)^{${m1}}` }, { title: "Umkehrung", text: "e hoch ln(b) ist b.", tex: `\\left(${b1}\\right)^{${m1}}=${m1 === -1 ? `\\frac{1}{${b1}}` : b1 ** m1}` }], `Zuerst ist $e^{\\ln(${b1})}=${b1}$. Was ergibt ${b1} hoch ${m1}?`);
    const b2 = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
    const i2 = mkItem(`e^{-\\ln(${b2})}`, div(C(1), C(b2)), [tm(`-${b2}`, "Eine Potenz von e ist nie negativ.", "e hoch (−ln(b)) ist der Kehrwert von e hoch ln(b).", "e hoch (−y) ist 1 durch e hoch y.", "Kehrwert statt negativ.", { tag: "Minus gezogen", code: "ln.minus" }), tm(`ln(${b2})`, "e hoch (−ln(b)) hebt das ln auf, aber das Minus macht einen Kehrwert.", "e hoch (−y) = 1 / e hoch y.", "Wende die Umkehrung an und beachte das Minus.", "Das ln ist weg, das Minus bleibt als Kehrwert.", { tag: "ln stehen gelassen", code: "ln.ln-bleibt" })], `Bei e^(−ln(${b2})): Was macht das Minus im Exponenten mit der Zahl ${b2}?`, [{ title: "Kehrwert", text: "Ein Minus im Exponenten ergibt den Kehrwert.", tex: `e^{-\\ln(${b2})}=\\frac{1}{e^{\\ln(${b2})}}` }, { title: "Umkehrung", text: "e hoch ln(b) ist b.", tex: `\\frac{1}{e^{\\ln(${b2})}}=\\frac{1}{${b2}}` }], `Zuerst ist $e^{\\ln(${b2})}=${b2}$. Was macht das Minus im Exponenten mit ${b2}?`);
    const form = pick(rng, [[`${letter}+${randInt(rng, 1, 5)}`, 0], [`2${letter}`, 1], [`${letter}-${randInt(rng, 1, 5)}`, 2], [`3${letter}+${randInt(rng, 1, 4)}`, 3]] as [string, number][])[0];
    const exTex = form.replace(/(\d)([a-z])/, "$1$2");
    const i3Val: Ex = { tex: exTex, inp: form, f: () => 0 };
    const i3 = mkItem(`\\ln\\left(e^{${exTex}}\\right)`, i3Val, [tm(`e^(${form})`, "ln und e hoch (…) heben sich auf: Es bleibt die Hochzahl.", "Der Ausdruck ist ein Term mit dem Buchstaben, keine Zahl: ln(e^(Term)) = Term.", "Die Hochzahl ist das Ergebnis.", "Die Hochzahl bleibt stehen.", { tag: "e stehen gelassen", code: "ln.e-bleibt" })], `In ln(e^${exTex}) steht die Hochzahl schon im Exponenten. Was gibt der Logarithmus dann zurück?`, [{ title: "Umkehrung", text: "ln hebt e hoch (…) auf; die Hochzahl bleibt.", tex: `\\ln\\left(e^{${exTex}}\\right)=${exTex}` }]);
    items = shuffle(rng, [i1, i2, i3]);
    // S4: nicht definiert
    const cc = randInt(rng, 1, 5), dd = randInt(rng, 2, 6);
    const bad = pick(rng, [`$\\ln\\left(-${cc}\\right)$`, `$\\ln\\left(0\\right)$`, `$\\ln\\left(1-${dd}\\right)$`, `$\\ln\\left(-${dd}\\right)$`]);
    const goods = shuffle(rng, [`$\\ln\\left(e^{-${cc}}\\right)$`, `$\\ln\\left(\\frac{1}{e}\\right)$`, `$\\ln\\left(${dd}\\right)$`, `$\\ln\\left(e^{${dd}}\\right)$`, `$\\ln\\left(\\frac{1}{${dd}}\\right)$`, `$\\ln\\left(${dd + 3}\\right)$`]).slice(0, 3);
    const opts = [bad, ...goods];
    const mc = chc(rng, opts, 0, Object.fromEntries(goods.map((_, i) => [i + 1, { message: "Dieser Ausdruck ist definiert.", why: "ln ist nur für positive Zahlen definiert; hier steht eine positive Zahl bzw. eine e-Potenz (immer positiv).", next: "Prüfe bei jedem ln, ob das Argument größer als 0 ist.", short: "Das Argument ist positiv." }])));
    extra = { sFour: S("Welcher Ausdruck ist nicht definiert?", [mc], `Bei den 4 Optionen mit ${cc}, ${dd} und e-Potenzen: Welches Argument ist nicht positiv?`, `Nicht definiert ist ${bad}, denn das Argument ist nicht positiv.`, [wl("Bedingung", "ln(b) ist nur für positive Zahlen b definiert.", "\\ln(b)\\ \\text{nur für}\\ b>0"), wl("Prüfen", `Nicht definiert ist ${bad}.`)]) as unknown as Content };
  }
  const keys = kC(vars);
  const steps = items.map((it, i) => withRetry(S(i === 0 ? "Bestimme den Wert." : "Bestimme auch diesen Wert.", [mathGap(`${it.tex}=\\slot{0}`, T(it.val.inp, { ...keys, exact: !/[a-z]/.test(it.val.inp.replace(/ln|e\^|e/g, "")) }, it.mist))], it.hint, it.explain,
    it.worked.map((w) => wl(w.title, w.text, w.tex))), it.retry));
  if (extra?.sFour) steps.push(extra.sFour as unknown as ReturnType<typeof S>);
  return { context: `l${level}`, steps };
}
elogBlocks.push(blk("elog-ln-definition", (level, rng) => lnTask(level, rng)));

// ===========================================================================
// 2. elog-gleichung

const dec2 = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-7;
const expTexOf = (k: number, r: number): string => ee(1, "x").tex && `e^{${polyExpTex(k, r)}}`;
/** Exponent kx + r als TeX (ohne Klammern): 0,5x−3, 3−x, 2x */
function polyExpTex(k: number, r: number): string {
  const kx = k === 1 ? "x" : k === -1 ? "-x" : `${nTex(k)}x`;
  if (r === 0) return kx;
  if (k < 0 && r > 0) return `${nTex(r)}${kx}`;
  return `${kx}${r < 0 ? "-" : "+"}${nTex(Math.abs(r))}`;
}
const polyExpTxt = (k: number, r: number): string => {
  const kx = k === 1 ? "x" : k === -1 ? "−x" : `${fmt(k)}x`;
  if (r === 0) return kx;
  if (k < 0 && r > 0) return `${fmt(r)} − ${fmt(-k) === "1" ? "x" : fmt(-k) + "x"}`;
  return `${kx} ${r < 0 ? "−" : "+"} ${fmt(Math.abs(r))}`;
};

interface EqA { c: number; d: number; k: number; r: number; R: number; b: number; dFirst: boolean }
function eqAPick(level: number, rng: Rng): EqA {
  return retry(() => {
    if (level === 1) {
      const c = pick(rng, [2, 2, 3, 4, 5]), R = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 2.5, 3.5, 7.5]);
      const b = c * R;
      return Number.isInteger(b) ? { c, d: 0, k: 1, r: 0, R, b, dFirst: false } : null;
    }
    if (level === 2) {
      const c = pick(rng, [1, 1, 2, 3]), k = pick(rng, [2, 3, -1, -2, 0.5]), d = nz(rng, -6, 6), R = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
      return { c, d, k, r: 0, R, b: c * R + d, dFirst: rng() < 0.5 };
    }
    const c = pick(rng, [1, 2, 2, 3]), k = pick(rng, [0.5, 2, -1, -2, 3, -0.5]), r = nz(rng, -4, 4), R = pick(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const x = (Math.log(R) - r) / k;
    return x > -3 && x < 30 ? { c, d: 0, k, r, R, b: c * R, dFirst: false } : null;
  });
}
const eqATex = (e: EqA): string => {
  const core = `${e.c === 1 ? "" : nTex(e.c)}${expTexOf(e.k, e.r)}`;
  if (e.d === 0) return `${core}=${nTex(e.b)}`;
  return e.dFirst ? `${nTex(e.d)}${e.c === 1 ? "+" : "+"}${core}=${nTex(e.b)}`.replace("+-", "-") : `${core}${e.d < 0 ? "-" : "+"}${nTex(Math.abs(e.d))}=${nTex(e.b)}`;
};

function xExpr(R: number, k: number, r: number): Ex {
  const top = r === 0 ? lnC(R) : sub(lnC(R), C(r));
  return divK(top, k);
}

function stepsA(e: EqA, roundDigits: number): ReturnType<typeof S>[] {
  const xv = (Math.log(e.R) - e.r) / e.k;
  ensure(near(e.c * Math.exp(e.k * xv + e.r) + e.d, e.b), "Gleichung Typ A");
  const xe = xExpr(e.R, e.k, e.r);
  const expT = expTexOf(e.k, e.r);
  const eqT = eqATex(e);
  const wrongMis: Mistake[] = [];
  if (e.c !== 1 || e.d !== 0) wrongMis.push(mis(e.b, e.c !== 1 && e.d === 0 ? "Teile zuerst durch den Faktor vor e." : "Isoliere zuerst die Potenz: Bringe alles andere auf die andere Seite.", "Auf der linken Seite soll nur noch e hoch (…) stehen.", e.c !== 1 && e.d === 0 ? "Teile beide Seiten durch den Faktor vor e." : "Rechne zuerst die Zahl ohne e auf die andere Seite, dann teile durch den Faktor.", 0, "Erst isolieren."));
  if (e.d !== 0) wrongMis.push(mis((e.b + e.d) / e.c, "Prüfe das Vorzeichen, wenn du die Zahl auf die andere Seite bringst.", "Eine Zahl, die links addiert wird, wird rechts subtrahiert.", "Rechne auf beiden Seiten die entgegengesetzte Operation.", 0, "Vorzeichen beim Seitenwechsel."));
  const shiftRetry = e.d !== 0 && e.c !== 1
    ? `${e.d > 0 ? "Ziehe" : "Zähle"} ${nTex(Math.abs(e.d))} ${e.d > 0 ? "ab" : "dazu"}: Dann steht $${nTex(e.c)}${expT}=${nTex(e.b - e.d)}$. Was machst du mit dem Faktor $${nTex(e.c)}$?`
    : e.d !== 0
      ? `${e.d > 0 ? "Ziehe" : "Zähle"} ${nTex(Math.abs(e.d))} ${e.d > 0 ? "ab" : "dazu"}, auf beiden Seiten. Rechne rechts $${nTex(e.b)}${e.d > 0 ? "-" : "+"}${nTex(Math.abs(e.d))}$ aus.`
      : undefined;
  const s1 = withRetry(S(`Isoliere die Potenz: e hoch (…) steht allein.`, [mathOf(eqT), mathGap(`e^{${polyExpTex(e.k, e.r)}}=\\slot{0}`, mis0(e.R, wrongMis))],
    e.d !== 0 ? `In $${eqT}$: Welche Zahl steht außer der e-Potenz noch links, und wie bringst du sie weg?` : e.c !== 1 ? `In $${eqT}$: Durch welche Zahl teilst du beide Seiten, damit e hoch (…) allein steht?` : `In $${eqT}$: Die linke Seite ist schon eine reine e-Potenz. Welche Zahl steht rechts?`, `$e^{${polyExpTex(e.k, e.r)}}=${nTex(e.R)}$`,
    [wl("Gleichung", "Ausgangspunkt:", eqT), ...(e.d !== 0 ? [wl("Zahl wegnehmen", `${e.d > 0 ? "Subtrahiere" : "Addiere"} ${fmt(Math.abs(e.d))} auf beiden Seiten.`, `${e.c === 1 ? "" : nTex(e.c)}${expT}=${nTex(e.b - e.d)}`)] : []), ...(e.c !== 1 ? [wl("Durch den Faktor teilen", `Teile beide Seiten durch ${fmt(e.c)}.`, `${expT}=${nTex(e.R)}`)] : [wl("Ergebnis", "Die Potenz steht allein.", `${expT}=${nTex(e.R)}`)])]), shiftRetry);
  const m2: TMis[] = [tm(`${nIn(e.R)}`, "ln fehlt: x steht in der Hochzahl.", "Die Hochzahl ist nicht gleich der Zahl rechts: Die Hochzahl ist erst der Logarithmus dieser Zahl.", "Wende auf beiden Seiten den Logarithmus ln an.", "ln auf beiden Seiten anwenden.", { tag: "ln vergessen", code: "elog.ln-fehlt" })];
  if (e.k !== 1 || e.r !== 0) m2.push(tm(lnIn(e.R), e.k !== 1 && e.r === 0 ? `Aus e^(${polyExpTxt(e.k, 0)}) = ${fmt(e.R)} folgt ${polyExpTxt(e.k, 0)} = ln(${fmt(e.R)}): noch nach x auflösen.` : "Löse die Gleichung nach x auf: Hochzahl gleich dem Logarithmus der Zahl rechts, dann umstellen.", "Nach dem Logarithmieren steht noch der ganze Exponent links; x ist noch nicht allein.", "Stelle die Gleichung für den Exponenten nach x um.", "x noch nicht allein.", { tag: "nicht nach x aufgelöst", code: "elog.nicht-aufgeloest" }));
  if (e.r !== 0) m2.push(tm(divK(add(lnC(e.R), C(e.r)), e.k).inp, "Prüfe das Vorzeichen, wenn du den Summanden im Exponenten auf die andere Seite bringst.", "Eine Zahl im Exponenten, die addiert wird, wird auf der anderen Seite subtrahiert.", "Rechne mit entgegengesetzten Operationen.", "Vorzeichen im Exponenten.", { tag: "Vorzeichen", code: "elog.vorzeichen" }));
  const kc = kC();
  const logRetry = e.k !== 1 ? `Nach dem Logarithmieren steht $${polyExpTex(e.k, e.r)}=\\ln(${nTex(e.R)})$. Stelle das nach x um.` : undefined;
  const s2 = withRetry(S("Löse die Gleichung nach x. Gib die Lösung exakt an.", [mathOf(`e^{${polyExpTex(e.k, e.r)}}=${nTex(e.R)}`), text("x = ", T(xe.inp, kc, m2))],
    `Wende den Logarithmus auf beide Seiten von $${eqT}$ an: Was wird aus der e-Potenz?`, `$x=${xe.tex}$`,
    [wl("Logarithmieren", "ln auf beide Seiten anwenden.", `\\ln\\left(e^{${polyExpTex(e.k, e.r)}}\\right)=\\ln(${nTex(e.R)})`), wl("Hochzahl", "ln und e heben sich auf.", `${polyExpTex(e.k, e.r)}=\\ln(${nTex(e.R)})`), wl("Nach x auflösen", "Löse nach x auf.", `x=${xe.tex}`)]), logRetry);
  const m3: Mistake[] = [];
  if (e.k !== 1 || e.r !== 0) m3.push(mis(Math.log(e.R), "Das ist nur der Logarithmus der Zahl – x steht noch nicht allein.", "Du hast nach dem Logarithmieren nicht mehr nach x aufgelöst.", "Setze die exakte Lösung aus dem vorigen Schritt in den Rechner ein.", 0, "x noch nicht allein."));
  const s3 = S(`Berechne x.`, [text("x ≈ ", nnR(xv, roundDigits, m3, { decimal: true }))],
    `In $${eqT}$: Der exakte Wert aus Schritt 2 enthält einen Logarithmus. Rechne ihn aus: Welche Zahl ergibt das gerundet auf ${roundDigits} Stellen?`, `$x=${xe.tex}\\approx ${nTex(Math.round(xv * 10 ** roundDigits) / 10 ** roundDigits)}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `x=${xe.tex}`), wl("Näherung", `Eingabe in den Taschenrechner, gerundet auf ${roundDigits} Nachkommastellen.`, `x\\approx ${nTex(Math.round(xv * 10 ** roundDigits) / 10 ** roundDigits)}`)]);
  return [s1, s2, s3];
}
const mis0 = (v: number, list: Mistake[]) => nn(v, list, { decimal: true });

function stepsC(rng: Rng): { eq: string; steps: ReturnType<typeof S>[]; ctx: string } {
  const { k, r, m, x } = retry(() => {
    const kk = pick(rng, [2, 3, -1, -2, 0.5]), rr = nz(rng, -4, 4), mm = pick(rng, [1, -1, 2, -2, 3, 0.5]);
    const xx = (mm - rr) / kk;
    return Number.isFinite(xx) && Number.isInteger(xx * 2) && xx !== 0 && Math.abs(xx) <= 6 ? { k: kk, r: rr, m: mm, x: xx } : null;
  });
  ensure(near(k * x + r, m), "Typ C");
  const rhs = m === 1 ? "e" : m === -1 ? "\\frac{1}{e}" : m === 0.5 ? "\\sqrt{e}" : m < 0 ? `\\frac{1}{e^{${-m}}}` : `e^{${m}}`;
  const eqT = `${expTexOf(k, r)}=${rhs}`;
  const s1 = S("Vergleiche die Hochzahlen.", [mathOf(eqT), mathGap(`${polyExpTex(k, r)}=\\slot{0}`, nn(m, [mis(Math.exp(m), "Rechts steht e hoch eine Zahl: Du brauchst die Hochzahl.", "Zwei Potenzen von e sind gleich, wenn ihre Hochzahlen gleich sind.", "Schreibe die rechte Seite als e hoch (Zahl).", 0, "Die Hochzahl rechts."), ...(m !== 1 ? [mis(1, "Prüfe die Hochzahl rechts noch einmal.", "Rechts steht keine einfache Potenz e^1.", "Schreibe die rechte Seite als e hoch (Zahl), auch Bruch und Wurzel haben eine Hochzahl.", 0, "Bruch bzw. Wurzel als Hochzahl.")] : [])], { decimal: true }))],
    `In $${eqT}$: Schreibe $${rhs}$ als e hoch eine Zahl. Welche Hochzahl steht dann rechts?`, `$${polyExpTex(k, r)}=${nTex(m)}$`,
    [wl("Rechte Seite", "Als Potenz von e schreiben.", `${rhs}=e^{${nTex(m)}}`), wl("Hochzahlen", "Gleiche Basis e: Die Hochzahlen sind gleich.", `${polyExpTex(k, r)}=${nTex(m)}`)]);
  const cRetry = k !== 1
    ? (r !== 0 ? `Ziehe ${nTex(Math.abs(r))} ${r > 0 ? "ab" : "dazu"}: Dann steht $${nTex(k)}x=${nTex(m - r)}$. Teile durch $${nTex(k)}$.` : `Es steht $${nTex(k)}x=${nTex(m)}$ da. Teile durch $${nTex(k)}$.`)
    : undefined;
  const s2 = withRetry(S("Löse die Gleichung nach x.", [mathOf(`${polyExpTex(k, r)}=${nTex(m)}`), text("x = ", nn(x, [mis((m + r) / k, "Prüfe das Vorzeichen, wenn du die Zahl im Exponenten auf die andere Seite bringst.", "Eine Zahl, die links addiert wird, wird rechts subtrahiert.", "Rechne mit entgegengesetzten Operationen, dann durch den Faktor vor x.", 0, "Vorzeichen beim Seitenwechsel."), mis(m - r, "x steht noch vor einem Faktor.", "Nach dem Wegnehmen der Zahl musst du noch durch den Faktor vor x teilen.", "Teile durch den Faktor vor x.", 0, "Noch durch k teilen.")], { decimal: true }))],
    `In $${polyExpTex(k, r)} = ${nTex(m)}$: Wie löst du diese Gleichung nach x auf?`, `$x=${nTex(x)}$`,
    [wl("Gleichung", "Lineare Gleichung im Exponenten.", `${polyExpTex(k, r)}=${nTex(m)}`), wl("Auflösen", "Zahl auf die andere Seite, dann durch den Faktor vor x teilen.", `x=${nTex(x)}`)]), cRetry);
  return { eq: eqT, steps: [s1, s2], ctx: "C" };
}

function stepsB(rng: Rng): { eq: string; steps: ReturnType<typeof S>[]; ctx: string } {
  const a = pick(rng, [2, 3, 5, 7]);
  const b = retry(() => { const v = randInt(rng, 10, 100); let p = a; while (p < v) p *= a; return p === v ? null : v; });
  const eqT = `${a}^{x}=${b}`;
  const xv = Math.log(b) / Math.log(a);
  ensure(near(a ** xv, b), "Gleichung Typ B");
  const ans = `$x=\\frac{\\ln(${b})}{\\ln(${a})}$`;
  const mc = chc(rng, [ans, `$x=\\frac{${b}}{${a}}$`, `$x=\\ln(${b})\\cdot \\ln(${a})$`, `$x=\\frac{\\ln(${a})}{\\ln(${b})}$`], 0, {
    1: { message: "Das wäre die Lösung von a · x = b, nicht von a hoch x = b.", why: "x steht in der Hochzahl: Man braucht den Logarithmus.", next: "Wende ln auf beide Seiten an und nutze ln(a^x) = x · ln(a).", short: "x steht im Exponenten." },
    2: { message: "Bei ln(a^x) = ln(b) wird x · ln(a) geteilt, nicht multipliziert.", why: "x · ln(a) = ln(b) ergibt x = ln(b) / ln(a).", next: "Stelle x · ln(a) = ln(b) nach x um.", short: "Durch ln(a) teilen." },
    3: { message: "Zähler und Nenner sind vertauscht.", why: "x · ln(a) = ln(b): x = (ln(b)) geteilt durch (ln(a)).", next: "Stelle x · ln(a) = ln(b) nach x um.", short: "ln(b) steht im Zähler." },
  });
  const s1 = S("Welche Umformung führt zur Lösung?", [mathOf(eqT), mc], `In $${eqT}$ steht x in der Hochzahl. Welche Rechenregel holt x herunter?`, `$x=\\frac{\\ln(${b})}{\\ln(${a})}$`,
    [wl("Logarithmieren", "ln auf beide Seiten.", `\\ln\\left(${a}^{x}\\right)=\\ln(${b})`), wl("Logarithmusgesetz", "Der Exponent kommt vor den Logarithmus.", `x\\cdot\\ln(${a})=\\ln(${b})`), wl("Auflösen", "Durch ln(a) teilen.", `x=\\frac{\\ln(${b})}{\\ln(${a})}`)]);
  const exact = div(lnC(b), lnC(a));
  const s2 = withRetry(S("Gib die Lösung exakt an.", [mathOf(eqT), text("x = ", T(exact.inp, kC(), [tm(`${nIn(b / a)}`, "Das ist b geteilt durch a, nicht die Lösung der Potenzgleichung.", "x steht in der Hochzahl: Man braucht ln.", "Wende ln auf beide Seiten an.", "ln fehlt.", { tag: "ln fehlt", code: "elog.ln-fehlt" }), tm(lnIn(b), "Dann fehlt noch die Division durch ln(a).", "Aus x · ln(a) = ln(b) folgt x = ln(b) geteilt durch ln(a).", "Teile durch ln(a).", "Durch ln(a) teilen.", { tag: "nicht durch ln(a) geteilt", code: "elog.nicht-aufgeloest" })]))],
    `Aus der Hochzahlengleichung für $${eqT}$: Wie bekommst du x allein auf eine Seite?`, `$x=\\frac{\\ln(${b})}{\\ln(${a})}$`,
    [wl("Auflösen", "ln(b) geteilt durch ln(a).", `x=\\frac{\\ln(${b})}{\\ln(${a})}`)]),
    `Nach dem Logarithmieren steht $x\\cdot \\ln(${a})=\\ln(${b})$. Stelle nach x um.`);
  const s3 = S("Berechne x.", [text("x ≈ ", nnR(xv, 3, [mis(Math.log(b), "Du hast nur ln(b) gerechnet; es fehlt die Division durch ln(a).", "Der Wert ist der Zähler allein.", "Teile durch ln(a).", 0, "Durch ln(a) teilen.")], { decimal: true }))],
    `In $${eqT}$: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 3 Stellen.`, `$x\\approx ${nTex(Math.round(xv * 1000) / 1000)}$`, [wl("Exakter Wert", "Aus dem vorigen Schritt:", `x=\\frac{\\ln(${b})}{\\ln(${a})}`), wl("Näherung", "Gerundet auf drei Nachkommastellen.", `x\\approx ${nTex(Math.round(xv * 1000) / 1000)}`)]);
  return { eq: eqT, steps: [s1, s2, s3], ctx: `B-a${a}` };
}

function stepsD(rng: Rng): { eq: string; steps: ReturnType<typeof S>[]; ctx: string; intro: Content[] } {
  const { c, k, m, rho } = retry(() => {
    const cc = pick(rng, [1, 2, 3]), kk = pick(rng, [2, 3, 0.5, 4, 1.5]), mm = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
    const rr = mm / (cc * kk);
    return rr > 0 && dec2(rr) && rr !== 1 ? { c: cc, k: kk, m: mm, rho: rr } : null;
  });
  const f = mul(C(c), ee(k));
  const d = mul(C(c * k), ee(k));
  const x0 = Math.log(rho) / k;
  ensure(near(c * k * Math.exp(k * x0), m), "Gleichung Typ D");
  const intro: Content[] = [mathOf(`f(x)=${f.tex}`), text(`Gesucht ist die Stelle x₀ mit f′(x₀) = ${fmt(m)}.`)];
  const s1 = withRetry(S("Bilde die erste Ableitung f′.", [text("f′(x) = ", T(d.inp, kV(), [tm(f.inp, "Das ist f selbst. Die Hochzahl hat die Ableitung k: Der Faktor k kommt dazu.", "Bei e hoch (kx) kommt die Ableitung der Hochzahl als Faktor vor die Funktion.", "Kettenregel: Ableitung der Hochzahl mal e hoch (kx).", "Der Faktor k fehlt.", { tag: "innere Ableitung fehlt", code: "kette.innere" })]))],
    `Bei $f(x) = ${f.tex}$: Welcher Faktor kommt beim Ableiten der Hochzahl $${polyExpTex(k, 0)}$ dazu?`, `$f'(x)=${d.tex}$`,
    [wl("Kettenregel", "Ableitung der Hochzahl mal e hoch (…).", `f'(x)=${d.tex}`)]),
    c !== 1 ? `Die Hochzahl $${polyExpTex(k, 0)}$ ergibt abgeleitet $${nTex(k)}$, das kommt als Faktor vor die e-Potenz. Der Faktor $${nTex(c)}$ bleibt davor stehen.` : undefined);
  const xe = divK(lnC(rho), k);
  const s2 = withRetry(S("Löse f′(x₀) = " + fmt(m) + " exakt nach x₀.", [mathOf(`${d.tex}=${nTex(m)}`), text("x₀ = ", T(xe.inp, kC(), [tm(lnIn(rho), "Noch durch den Faktor vor x teilen.", "Nach dem Logarithmieren steht k · x₀ = ln(…); x₀ steht noch nicht allein.", "Stelle nach x₀ um.", "Durch k teilen.", { tag: "nicht aufgelöst", code: "elog.nicht-aufgeloest" }), tm(lnIn(m), "Erst durch den Faktor vor e teilen, dann ln.", `Teile beide Seiten durch ${fmt(c * k)}, bevor du ln anwendest.`, "Isoliere zuerst e hoch (kx).", "Erst isolieren.", { tag: "nicht isoliert", code: "elog.ln-fehlt" })]))],
    `In $${d.tex} = ${nTex(m)}$: Durch welche Zahl teilst du beide Seiten, bevor du logarithmierst?`, `$x_0=${xe.tex}$`,
    [wl("Isolieren", `Teile durch ${fmt(c * k)}.`, `e^{${polyExpTex(k, 0)}}=${nTex(rho)}`), wl("Logarithmieren", "ln hebt e hoch (…) auf.", `${polyExpTex(k, 0)}=\\ln(${nTex(rho)})`), wl("Auflösen", "Durch k teilen.", `x_0=${xe.tex}`)]),
    c * k !== 1 ? `Teile beide Seiten durch $${nTex(c * k)}$: Dann steht $e^{${polyExpTex(k, 0)}}=${nTex(rho)}$. Wende dann den Logarithmus an.` : undefined);
  const s3 = S("Berechne x₀.", [text("x₀ ≈ ", nnR(x0, 3, [], { decimal: true }))], `Für $f'(x_0) = ${nTex(m)}$: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 3 Stellen.`, `$x_0\\approx ${nTex(Math.round(x0 * 1000) / 1000)}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `x_0=${xe.tex}`), wl("Näherung", "Gerundet auf drei Nachkommastellen.", `x_0\\approx ${nTex(Math.round(x0 * 1000) / 1000)}`)]);
  return { eq: "", steps: [s1, s2, s3], ctx: `D-k${k}`, intro };
}

function gleichungTask(level: number, rng: Rng) {
  if (level === 1) {
    const e = eqAPick(1, rng);
    return { context: "A1", intro: [text("Löse die Gleichung."), mathOf(eqATex(e))], steps: stepsA(e, 3) };
  }
  if (level === 2) {
    if (rng() < 0.6) {
      const e = eqAPick(2, rng);
      return { context: "A2", intro: [text("Löse die Gleichung."), mathOf(eqATex(e))], steps: stepsA(e, 3) };
    }
    const q = stepsC(rng);
    return { context: q.ctx, intro: [text("Löse die Gleichung."), mathOf(q.eq)], steps: q.steps };
  }
  const t = rng();
  if (t < 0.4) {
    const e = eqAPick(3, rng);
    return { context: "A3", intro: [text("Löse die Gleichung."), mathOf(eqATex(e))], steps: stepsA(e, 3) };
  }
  if (t < 0.7) {
    const q = stepsB(rng);
    return { context: q.ctx, intro: [text("Löse die Gleichung."), mathOf(q.eq)], steps: q.steps };
  }
  const q = stepsD(rng);
  return { context: q.ctx, intro: q.intro, steps: q.steps };
}
elogBlocks.push(blk("elog-gleichung", (level, rng) => gleichungTask(level, rng)));

// ===========================================================================
// 3. elog-keine-loesung

const HAS = "Die Gleichung hat eine Lösung.";
const NONE = "Die Gleichung hat keine Lösung.";

interface NoSolCase { eq: string; solvable: boolean; right: string; opposite: string; extras: string[]; hint: string; worked: { title: string; text: string; tex?: string }[]; explain: string }

function noSolCase(level: number, rng: Rng): NoSolCase {
  const solvable = rng() < 0.5;
  if (level < 3) {
    const k = pick(rng, [1, -1, 2, -2, 3, 0.5]);
    const kx = k === 1 ? "x" : k === -1 ? "-x" : `${nTex(k)}x`;
    const core = `e^{${kx}}`;
    let eq: string, R: number;
    if (level === 1) {
      R = solvable ? randInt(rng, 2, 9) : -randInt(rng, 0, 5);
      eq = `${core}=${nTex(R)}`;
    } else {
      const d = nz(rng, -6, 6), c = pick(rng, [1, 1, 2, 3]);
      R = solvable ? randInt(rng, 2, 8) : -randInt(rng, 0, 4);
      const b = c * R + d;
      eq = d > 0 ? `${nTex(d)}+${c === 1 ? "" : nTex(c)}${core}=${nTex(b)}` : `${c === 1 ? "" : nTex(c)}${core}${d < 0 ? "-" : "+"}${nTex(Math.abs(d))}=${nTex(b)}`;
    }
    return {
      eq, solvable,
      right: solvable ? `$${core}=${R}$ hat die Lösung $x=${divK(lnC(R), k).tex}$, denn $${R}>0$.` : `$${core}$ ist immer positiv, kann also nicht den Wert ${R < 0 ? "−" : ""}${Math.abs(R)} annehmen.`,
      opposite: solvable ? `$${core}$ ist immer positiv, kann also nicht den Wert ${R} annehmen.` : `$${core}=${R}$ hat die Lösung $x=${divK(lnC(Math.max(R, 1)), k).tex.replace(/\\ln(1)/, `\\ln\\left(${nTex(R)}\\right)`)}$, denn ln darf jede Zahl aufnehmen.`,
      extras: [`$${core}$ nimmt für kleine $x$ den Wert 0 an.`, "Jede Gleichung mit e hoch (…) hat genau eine Lösung, weil e hoch x jeden reellen Wert annimmt."],
      hint: `In $${eq}$: Welche Werte kann e hoch (…) überhaupt annehmen?`,
      worked: [{ title: "Isolieren", text: "Bringe die Gleichung auf die Form e hoch (…) = Zahl.", tex: `${core}=${nTex(R)}` }, { title: "Prüfen", text: solvable ? "Die Zahl rechts ist positiv: ln kann angewendet werden." : "e hoch (…) ist immer positiv; die Zahl rechts ist es nicht.", tex: solvable ? `x=${divK(lnC(R), k).tex}` : `${core}>0` }],
      explain: solvable ? `Lösung: $x=${divK(lnC(R), k).tex}$.` : "Keine Lösung, weil e hoch (…) immer positiv ist.",
    };
  }
  const k = pick(rng, [1, 2, -1]);
  const a = pick(rng, [1, 2, 3, 4]), c = pick(rng, [1, 2, 3]);
  const ep1 = `e^{${expTex2(k)}}`, ep2 = `e^{${expTex2(-k)}}`;
  const aT = a === 1 ? "" : String(a), cT = c === 1 ? "" : String(c);
  const sumTex = `${aT}${ep1}+${cT}${ep2}`;
  const sameExtras = [`$${ep1}$ und $${ep2}$ heben sich gegenseitig auf, die Summe ist deshalb immer genau 0.`, `Die Summe $${ep1}+${ep2}$ ist immer kleiner als 1.`];
  if (solvable) {
    return { eq: `${sumTex}=${a + c}`, solvable, right: `$x=0$ erfüllt die Gleichung: $${a}\\cdot 1+${c}\\cdot 1=${a + c}$.`, opposite: "Beide Summanden sind positiv, die Summe kann also nicht gleich der rechten Zahl sein.", extras: sameExtras, hint: `In $${sumTex} = ${a + c}$: Setze x = 0 ein. Was ergibt die linke Seite, und was steht rechts?`, worked: [{ title: "Probe", text: "Setze x = 0 ein: e hoch 0 ist 1.", tex: `${a}\\cdot 1+${c}\\cdot 1=${a + c}` }, { title: "Ergebnis", text: "Die Gleichung ist erfüllt: Es gibt eine Lösung." }], explain: "x = 0 ist eine Lösung." };
  }
  const bb = -randInt(rng, 0, 4);
  const valueTxt = `den Wert ${bb < 0 ? "−" : ""}${Math.abs(bb)}`;
  if (coin(rng)) {
    return { eq: `${sumTex}=${bb}`, solvable, right: `Beide Summanden sind positiv: Die Summe kann nicht ${valueTxt} annehmen.`, opposite: "$x=0$ erfüllt die Gleichung, denn e hoch 0 ist 1 und die Summe stimmt dann.", extras: sameExtras, hint: `In $${sumTex}=${bb}$: Die rechte Seite ist ${bb}. Kann eine Summe positiver e-Potenzen diesen Wert erreichen?`, worked: [{ title: "Prüfen", text: "e hoch (…) ist immer positiv, also ist auch die Summe positiv.", tex: `${ep1}>0,\\quad ${ep2}>0` }, { title: "Ergebnis", text: "Die rechte Seite ist nicht positiv: keine Lösung." }], explain: "Keine Lösung: Die Summe positiver Zahlen ist positiv." };
  }
  const sv = randInt(rng, 2, 6);
  return { eq: `${aT}${ep1}-${sv}=-${sv}-${cT}${ep2}`, solvable, right: "Nach dem Umformen steht links die Summe zweier positiver Zahlen und rechts 0: Die Summe ist immer größer als 0.", opposite: "$x=0$ erfüllt die Gleichung, denn e hoch 0 ist 1 und die Summe stimmt dann.", extras: sameExtras, hint: `In $${aT}${ep1}-${sv}=-${sv}-${cT}${ep2}$: Bringe beide e-Summanden auf eine Seite. Was steht dann rechts?`, worked: [{ title: "Umformen", text: "Bringe beide Summanden mit e auf die linke Seite.", tex: `${sumTex}=0` }, { title: "Prüfen", text: "Beide Summanden sind positiv, also ist die Summe positiv und nie 0." }], explain: "Keine Lösung: Die Summe positiver Zahlen ist nie 0." };
}
const expTex2 = (k: number): string => (k === 1 ? "x" : k === -1 ? "-x" : `${k}x`);

function noSolTask(level: number, rng: Rng) {
  const c = noSolCase(level, rng);
  const s1 = S("Hat die Gleichung eine Lösung?", [mathOf(c.eq), chc(rng, [HAS, NONE], c.solvable ? 0 : 1, { [c.solvable ? 1 : 0]: { message: c.solvable ? "Probiere es: Kann der Wert angenommen werden?" : "e hoch (…) ist immer positiv. Prüfe die rechte Seite.", why: c.solvable ? "Wenn die Zahl, die e hoch (…) annehmen soll, positiv ist, gibt es eine Lösung." : "e hoch (…) kann nie 0 oder negativ werden; ein solcher Wert wird nie angenommen.", next: "Isoliere e hoch (…) und prüfe das Vorzeichen der Zahl.", short: c.solvable ? "Die Zahl ist erreichbar." : "e hoch (…) ist immer positiv." } })],
    c.hint, c.solvable ? HAS : NONE, c.worked.map((w) => wl(w.title, w.text, w.tex)));
  const opts = [c.right, c.opposite, ...c.extras];
  const s2 = S("Welche Begründung passt?", [mathOf(c.eq), chc(rng, opts, 0, Object.fromEntries(opts.map((_, i) => [i, i === 1
    ? { message: "Diese Begründung gehört zum anderen Fall.", why: `Doch: ${c.right}`, next: "Setze den passenden Wert ein und prüfe die Gleichung.", short: c.solvable ? "Jeder positive Wert ist erreichbar." : "Der Wert x = 0 erfüllt die Gleichung nicht." }
    : { message: "Das stimmt so nicht.", why: "Die Begründung muss zur Gleichung passen: Prüfe, welche Werte e hoch (…) annimmt.", next: "Prüfe die Aussage mit einem konkreten Wert.", short: "Diese Begründung stimmt nicht." }])))],
    `In $${c.eq}$: Welche Werte nimmt e hoch (…) an, und welche Zahl steht rechts?`, c.explain, [wl("Begründung", c.right.replace(/\$/g, ""), undefined)].map((w) => ({ ...w, text: c.right })));
  return { context: `l${level}-${c.solvable ? "ja" : "nein"}`, intro: [text("Untersuche die Gleichung.")], steps: [s1, s2] };
}
elogBlocks.push(blk("elog-keine-loesung", (level, rng) => noSolTask(level, rng)));

// ===========================================================================
// 4. elog-ableitung-a-hoch-x

function ahochTask(level: number, rng: Rng) {
  const nm = pick(rng, NAMES);
  const v = pick(rng, ["x", "t"]);
  let a: number, c = 1, k = 1, d = 0;
  if (level === 1) a = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
  else if (level === 2) { a = pick(rng, [2, 3, 5, 7, 10]); c = pick(rng, [1, 1, 2, 3, 5]); d = pick(rng, [-1, 3, -5, 2, 4, -3]); }
  else {
    a = pick(rng, [0.5, 0.8, 0.25, 1.5, 2, 3, 5, 7, 0.5, 0.8]);
    k = pick(rng, [1, 2, 3, 0.5, -1, 2]);
    c = pick(rng, [1, 1, 5, 100, 0.5, 2]);
    d = coin(rng, 0.3) ? pick(rng, [-1, 2, 5]) : 0;
  }
  const kv = k === 1 ? v : k === -1 ? `-${v}` : `${nTex(k)}${v}`;
  const powTex = `${nTex(a)}^{${kv}}`;
  const fTex = `${c === 1 ? "" : `${nTex(c)}\\cdot `}${powTex}${d === 0 ? "" : d < 0 ? `-${nTex(-d)}` : `+${nTex(d)}`}`;
  const lnA = lnC(a);
  const rewrite = `${powTex}=e^{${k === 1 ? "" : k === -1 ? "-" : `${nTex(k)}`}${v}\\cdot ${lnA.tex}}`.replace("e^{\\cdot", "e^{");
  const slot = mul(C(c * k), lnA);
  const fa = (x: number) => c * a ** (k * x);
  ensure(near((fa(0.7 + 1e-6) - fa(0.7 - 1e-6)) / 2e-6, c * k * Math.log(a) * a ** (k * 0.7), 1e-5), "Ableitung a^x");
  const keys = kC([v]);
  const goodOpt = `$${a === 0.5 ? "" : ""}${powTex}=e^{${kv}\\cdot ${lnA.tex}}$`;
  const wrongA = `$${powTex}=e^{${nTex(a)}\\cdot ${kv}}$`;
  const wrongB = k === 1 ? `$${powTex}=${nTex(a)}\\cdot e^{${v}}$` : `$${powTex}=${nTex(k)}\\cdot e^{${v}\\cdot ${lnA.tex}}$`;
  const wrongC = `$${powTex}=e^{${kv}\\cdot \\ln\\left(${nTex(a + 1)}\\right)}+1$`;
  const mc = chc(rng, [goodOpt, wrongA, wrongB, wrongC], 0, {
    1: { message: "Die Basis a wird nicht mit x multipliziert, sondern als e hoch (ln(a)) geschrieben.", why: "Eine Zahl a > 0 lässt sich als a = e hoch (ln(a)) schreiben.", next: "Schreibe a als e hoch (ln(a)) und nutze das Potenzgesetz.", short: "a = e^(ln(a))." },
    2: { message: "Hier wurde die Potenz nicht richtig in eine e-Potenz umgeschrieben.", why: "a hoch x ist nicht dasselbe wie a mal e hoch x.", next: "Schreibe a als e hoch (ln(a)); dann steht x · ln(a) im Exponenten.", short: "a^x = e^(x · ln(a))." },
    3: { message: "ln steht um die falsche Zahl: Es geht um ln(a).", why: "Aus a = e hoch (ln(a)) folgt a hoch (kx) = e hoch (kx · ln(a)).", next: "Schreibe nur die Basis a als e hoch (ln(a)).", short: "Der Logarithmus gehört zur Basis a." },
  });
  const s1 = S(`Wie lässt sich ${M(powTex)} mit der Basis e schreiben?`, [mathOf(`${nm}(${v})=${fTex}`), mc],
    `In $${fTex}$: Wie kannst du $${powTex}$ als e-Potenz schreiben, damit die Kettenregel hilft?`, `$${rewrite}$`,
    [wl("Basis umschreiben", "Jede positive Zahl a ist e hoch (ln(a)).", `${nTex(a)}=e^{${lnA.tex}}`), wl("Potenzgesetz", "Potenz einer Potenz: Hochzahlen multiplizieren.", `${powTex}=\\left(e^{${lnA.tex}}\\right)^{${kv}}=e^{${kv}\\cdot ${lnA.tex}}`)]);
  const mist: TMis[] = [
    tm("1", "Nur für die Basis e ist die Ableitung gleich der Funktion; hier kommt ein Faktor dazu.", "(e hoch x)′ = e hoch x gilt nur für die Basis e. Bei a hoch x steht der Faktor ln(a) davor.", "Leite e hoch (x · ln(a)) mit der Kettenregel ab.", "Der Faktor ln(a) fehlt.", { tag: "Faktor fehlt", code: "ahochx.faktor" }),
    tm(v, "Die Potenzregel gilt hier nicht: x steht im Exponenten, die Basis ist eine Zahl.", "Bei x hoch n wird der Exponent nach vorn gezogen. Bei a hoch x ist es umgekehrt: x steht im Exponenten.", "Schreibe a hoch x als e hoch (x · ln(a)) und leite ab.", "Der Faktor ist eine Zahl, kein x.", { tag: "Potenzregel", code: "ahochx.potenzregel" }),
    tm(nIn(a), "Der Faktor ist ln(a), nicht a.", "Beim Ableiten von e hoch (x · ln(a)) steht die Ableitung der Hochzahl, also ln(a), vor der Funktion.", "Die innere Ableitung ist der Faktor vor x im Exponenten.", "ln(a), nicht a.", { tag: "a statt ln(a)", code: "ahochx.a-statt-ln" }),
  ];
  if (c * k !== 1) mist.push(tm(lnA.inp, "Auch die Zahl vor der Potenz und der Faktor im Exponenten gehören zum Faktor.", "Der Faktor vor der Potenz bleibt, und die Hochzahl liefert noch den Faktor k.", "Multipliziere ln(a) mit dem Faktor vor der Potenz und mit dem Faktor vor x in der Hochzahl.", "c · k · ln(a).", { tag: "Faktor c·k fehlt", code: "ahochx.faktor-ck" }));
  if (a < 1) mist.push(tm(mul(C(c * k), neg(lnA)).inp, "ln einer Zahl kleiner als 1 ist negativ – das Vorzeichen bleibt.", "Für 0 < a < 1 ist ln(a) negativ; es wird nicht wegdiskutiert.", "Lass das Vorzeichen von ln(a) stehen.", "ln(a) ist negativ.", { tag: "Vorzeichen", code: "ahochx.vorzeichen" }));
  const s2 = withRetry(S(`Bilde die Ableitung von ${nm}.`, [mathGap(`${nm}'(${v})=\\slot{0}\\cdot ${powTex}`, T(slot.inp, keys, mist))],
    `Bei $${fTex}$: Die Hochzahl enthält den Logarithmus der Basis. Was passiert damit beim Ableiten?`, `$${nm}'(${v})=${slot.tex}\\cdot ${powTex}$`,
    [wl("Umschreiben", "Zuerst mit der Basis e schreiben.", `${nm}(${v})=${c === 1 ? "" : nTex(c)}e^{${kv}\\cdot ${lnA.tex}}${d === 0 ? "" : d < 0 ? `-${nTex(-d)}` : `+${nTex(d)}`}`), wl("Ableiten", "Kettenregel: Ableitung der Hochzahl mal e hoch (…).", `${nm}'(${v})=${c === 1 ? "" : `${nTex(c)}\\cdot `}${k === 1 ? "" : `${nTex(k)}\\cdot `}${lnA.tex}\\cdot e^{${kv}\\cdot ${lnA.tex}}`), wl("Zurückschreiben", "e hoch (kx · ln(a)) ist wieder a hoch (kx).", `${nm}'(${v})=${slot.tex}\\cdot ${powTex}`)]),
    c * k !== 1 ? `Schreibe die Potenz als e-Potenz: $${powTex}=e^{${kv}\\cdot \\ln(${nTex(a)})}$. Leite dann diese e-Potenz mit der Kettenregel ab.` : undefined);
  return { context: `l${level}-a${a}-k${k}`, steps: [s1, s2] };
}
elogBlocks.push(blk("elog-ableitung-a-hoch-x", (level, rng) => ahochTask(level, rng)));
