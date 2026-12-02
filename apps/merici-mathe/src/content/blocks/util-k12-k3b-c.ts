// Jahrgang 12/13 · Kapitel 3.4 (Agent B), Teil 3: stammf-probe-fehler, stammf-ln [eA], integral-ln-berechnen [eA].

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  coin, dFx, fx, fxVal, fxFnOf, fxInp, fxTex, mcq, mcqMulti, mk, mn, num, numDeriv, pick, retry, sample, shuffle, step, tx, tCos, tExp, tPoly, tPow, tSin, wl,
  type Draft, type Fx, type Opt, type Term,
} from "./util-k12-k2";
import { clampRows, fLine, fname, mathLine } from "./util-k12-k2a";
import { be, bq, defInt, iFx, mkR, rAdd, rDiv, rInp, rMul, rNeg, rPow, rSub, rTex, rText, rv, toR, type Bound, type R } from "./util-k12-k3";
import { A_INFO, antiField, antiMistakes, bigName, fracStyle, intTex, K_LIN_ET, K_LN, K_POT, tf, workedAnti, wrongAnti, type AKind } from "./util-k12-k3b";
import { exField } from "./util-k12-k3b-b";
import { G, R as Row, fixRowStep, rel, rowsContent, type RRow, type RS, type Seg } from "./util-k12-fehlerab";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;
const nice = (v: number): boolean => { for (let q = 1; q <= 24; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9) return true; return false; };
const niceFx = (f: Fx): boolean => f.every((t) => nice(t.c) && t.m.every((a) => nice(a)));
const SAMPLES = [0.7, -1.3, 2.9, -3.7, 1.9, 5.3, -0.45, 3.35];
/** Stichprobenstellen des Term-Felds, an denen F und f definiert sind (mindestens 3 nötig, sonst kann die Eingabe nicht geprüft werden) */
export const usableSamples = (F: Fx, f: Fx): number => SAMPLES.filter((x) => Number.isFinite(fxVal(F, x)) && Number.isFinite(fxVal(f, x))).length;

// ===========================================================================
// stammf-probe-fehler

interface FnItem { tex: string; inner: string; d: string; linear: boolean }
const wrapT = (f: Fx) => fxTex(f, SF);
function linearItem(rng: Rng): FnItem {
  const kind = pick(rng, ["pow", "sin", "cos", "exp", "frac"] as const);
  const a = pick(rng, [2, 3, 4, 5, -2, -3, 1.5]); const b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  const inner = fxTex(fx(tPoly(a, 1), tPoly(b, 0)), SF);
  const dTex = a < 0 ? `${a}` : String(a).replace(".", "{,}");
  if (kind === "pow") return { tex: wrapT(fx(tPow(1, pick(rng, [2, 3, 4, 5]), a, b))), inner, d: dTex, linear: true };
  if (kind === "frac") return { tex: wrapT(fx(tPow(1, pick(rng, [-2, -3]), a, b))), inner, d: dTex, linear: true };
  if (kind === "sin") return { tex: wrapT(fx(tSin(1, a, b))), inner, d: dTex, linear: true };
  if (kind === "cos") return { tex: wrapT(fx(tCos(1, a, b))), inner, d: dTex, linear: true };
  return { tex: wrapT(fx(tExp(1, a, b))), inner, d: dTex, linear: true };
}
function nonlinearItem(rng: Rng): FnItem {
  const kind = pick(rng, ["powsq", "cossq", "expsq", "sincube", "powcube", "fracsq", "expnegsq"] as const);
  const c = pick(rng, [1, 2, 3, 4, 5]);
  const sgn = pick(rng, ["+", "-"]);
  if (kind === "powsq") return { tex: `\\left(x^{2}${sgn}${c}\\right)^{${pick(rng, [2, 3, 4])}}`, inner: `x^{2}${sgn}${c}`, d: "2x", linear: false };
  if (kind === "cossq") return { tex: `\\cos\\left(x^{2}${coin(rng) ? `${sgn}${c}` : ""}\\right)`, inner: "x^{2}", d: "2x", linear: false };
  if (kind === "expsq") return { tex: `\\mathrm{e}^{x^{2}${coin(rng) ? `${sgn}${c}` : ""}}`, inner: "x^{2}", d: "2x", linear: false };
  if (kind === "sincube") return { tex: `\\sin\\left(x^{3}${sgn}${c}\\right)`, inner: `x^{3}${sgn}${c}`, d: "3x^{2}", linear: false };
  if (kind === "powcube") return { tex: `\\left(x^{3}${sgn}${c}\\right)^{${pick(rng, [2, 3])}}`, inner: `x^{3}${sgn}${c}`, d: "3x^{2}", linear: false };
  if (kind === "fracsq") return { tex: `\\frac{1}{\\left(x^{2}${sgn}${c}\\right)^{${pick(rng, [2, 3])}}}`, inner: `x^{2}${sgn}${c}`, d: "2x", linear: false };
  return { tex: `\\mathrm{e}^{-x^{2}}`, inner: "-x^{2}", d: "-2x", linear: false };
}

function probeL1(rng: Rng): Draft {
  const k = pick(rng, [1, 2, 2, 3]);
  const lin = retry(() => { const xs = Array.from({ length: k }, () => linearItem(rng)); return new Set(xs.map((x) => x.tex)).size === k ? xs : null; });
  const non = retry(() => { const xs = Array.from({ length: 4 - k }, () => nonlinearItem(rng)); return new Set(xs.map((x) => x.tex)).size === 4 - k ? xs : null; });
  const rights: Opt[] = lin.map((x) => ({ text: `$${x.tex}$`, message: "Die innere Funktion ist hier linear (Zahl mal x plus Zahl): ihre Ableitung ist eine feste Zahl.", why: `Die innere Funktion $${x.inner}$ hat die Ableitung $${x.d}$.`, tag: "lineare innere Funktion übersehen", short: "Hier ist die innere Ableitung eine feste Zahl.", row: 0 }));
  const wrongs: Opt[] = non.map((x) => ({ text: `$${x.tex}$`, message: "Die innere Funktion ist hier nicht linear.", why: `Ihre Ableitung $${x.d}$ ist keine feste Zahl.`, tag: "nichtlineare innere Funktion", short: "Nur bei einer festen inneren Ableitung darf man durch sie teilen.", row: 0 }));
  const mc = mcqMulti(rng, rights, wrongs, 4, k, k)!;
  const s1 = step("Bei welchen Funktionen ist die innere Funktion linear? Wähle alle aus.", [mc], k === 1 ? `Prüfe bei jeder der 4 Funktionen, ob die innere Ableitung eine feste Zahl ist.` : `Gesucht sind ${k} Funktionen mit linearer innerer Funktion. Prüfe bei jeder die innere Ableitung.`,
    k === 1 ? `Nur $${lin[0].tex}$ hat eine lineare innere Funktion.` : `${k} Funktionen haben eine lineare innere Funktion.`, [wl("Innere Funktion prüfen", "Linear ist ein Term der Form ax + b; seine Ableitung ist die feste Zahl a.", [...lin, ...non].map((x) => `\\left(${x.inner}\\right)'=${x.d}`).join("\\quad "))]);
  const target = pick(rng, non);
  const dd = target.d;
  const R4 = ((): Opt[] => { for (let tries = 0; ; tries++) { const o = buildR4(); const len = (x: string) => x.replace(/\\[a-zA-Z]+/g, "?").replace(/[{}^_$]/g, "").length; const ls = o.map((x) => len(x.text)); if (tries > 12 || !(ls[0] === Math.max(...ls) && ls.filter((l) => l === ls[0]).length === 1) || rng() > 0.7) return o; } })();
  function buildR4(): Opt[] { return [
    { text: pick(rng, [`Die innere Ableitung $${dd}$ ist keine feste Zahl; man kann nicht einfach durch sie teilen.`, `Die innere Ableitung $${dd}$ hängt von x ab, darum darf man nicht einfach durch sie teilen.`, `Weil $${dd}$ keine feste Zahl ist, funktioniert das Teilen nicht.`]) },
    { text: pick(rng, ["Zu dieser Funktion gibt es keine Stammfunktion.", "Zu dieser Funktion gibt es keine Stammfunktion, weil sie zusammengesetzt ist.", "Eine zusammengesetzte Funktion wie diese besitzt grundsätzlich keine Stammfunktion."]), message: "Stammfunktionen gibt es für jede stetige Funktion.", why: "Es gibt nur keine einfache Regel durch Teilen.", tag: "Stammfunktion existiert angeblich nicht", short: "Eine Stammfunktion gibt es; die einfache Regel gilt nur nicht.", row: 0 },
    { text: pick(rng, [`Die innere Funktion $${target.inner}$ hat die Ableitung $0$, deshalb versagt die Regel.`, `Die Ableitung von $${target.inner}$ ist $0$, darum ist die Regel nicht nutzbar.`]), message: `Die Ableitung von $${target.inner}$ ist $${dd}$, nicht 0.`, why: "Eine Ableitung ungleich 0 ist hier das Problem: Sie hängt von x ab.", tag: "innere Ableitung falsch", short: "Die innere Ableitung hängt von x ab.", row: 0 },
    { text: pick(rng, [`Man teilt durch $${dd}$ und erhält immer eine richtige Stammfunktion.`, `Das Teilen durch $${dd}$ liefert hier trotzdem immer eine richtige Stammfunktion.`, `Durch $${dd}$ zu teilen ergibt auch hier eine richtige Stammfunktion.`]), message: "Die Probe zeigt: Das Ergebnis stimmt nicht.", why: "Beim Ableiten der Stammfunktion bleibt ein Zusatzfaktor stehen, der von x abhängt.", tag: "Teilen funktioniert angeblich", short: "Teilen durch eine von x abhängige Ableitung führt zu keiner Stammfunktion.", row: 0 },
  ]; }
  const s2 = step(`Was geht schief, wenn du bei $${target.tex}$ einfach durch die innere Ableitung teilst?`, [mcq(rng, R4[0], R4.slice(1), 4)], `Bei $${target.tex}$ ist die innere Ableitung $${target.d}$. Bleibt beim Ableiten ein Faktor mit x übrig?`,
    `Die innere Ableitung ${target.d.replace(/x\^\{2\}/, "x²").replace(/-/g, "−")} ist keine feste Zahl.`, [wl("Probe", "Die innere Ableitung hängt von x ab; sie lässt sich nicht als Faktor vor das Integral ziehen.", `\\left(${target.inner}\\right)'=${target.d}`)]);
  return clampRows({ context: `probe1 ${lin.map((x) => x.tex).join("|")} ${non.map((x) => x.tex).join("|")} t=${target.tex}`, steps: [s1, s2] });
}

const KIND_TXT: Partial<Record<AKind, string>> = {
  "no-n1": "Es wurde nicht durch den neuen Exponenten geteilt.",
  "no-k": "Es wurde nicht durch die innere Ableitung geteilt.",
  "mul-k": "Es wurde mit der inneren Ableitung multipliziert statt geteilt.",
  "sign-k": "Das Vorzeichen der inneren Ableitung wurde vergessen.",
  "trig-sign": "Bei sin bzw. cos stimmt das Vorzeichen nicht.",
  deriv: "Es wurde abgeleitet statt integriert.",
};
const KIND_POOL: AKind[] = ["no-n1", "no-k", "mul-k", "sign-k", "trig-sign", "deriv"];
const lineFx = (rng: Rng): Fx => {
  const kind = pick(rng, ["pow", "pow", "exp", "sin", "cos", "neg"] as const);
  const a = pick(rng, [2, 3, 4, 5, -1, -2, -3]); const b = pick(rng, [-3, -2, -1, 1, 2, 3, 0, 0]);
  const c = pick(rng, [1, 1, 2, 3, 4, 6]);
  if (kind === "pow") return fx(tPow(c, pick(rng, [2, 3, 4]), a, b || 1));
  if (kind === "neg") return fx(tPow(c, pick(rng, [-2, -3]), a, b || 1));
  if (kind === "exp") return fx(tExp(c, a, b));
  return fx(kind === "sin" ? tSin(c, a, b) : tCos(c, a, b));
};

function probeL2(rng: Rng): Draft {
  const nm = fname(rng);
  return retry(() => {
    const fs = Array.from({ length: 4 }, () => lineFx(rng));
    if (new Set(fs.map((f) => fxInp(f))).size < 4) return null;
    if (!fs.every((f) => niceFx(iFx(f)))) return null;
    const wrongIdx = Math.floor(rng() * 4);
    const cand = wrongAnti(fs[wrongIdx], KIND_POOL);
    if (!cand.length) return null;
    const w = pick(rng, cand);
    const Fs = fs.map((f, i) => (i === wrongIdx ? w.fx : fracStyle(iFx(f))));
    // numerische Prüfung: drei Zeilen stimmen, eine nicht
    const ok = Fs.map((F, i) => { const g = fxFnOf(F), f = fxFnOf(fs[i]); return [0.45, 0.8, 1.35, 1.9, 2.6, -0.65, -1.4].every((x) => { const d = numDeriv(g, x), v = f(x); return !Number.isFinite(d) || !Number.isFinite(v) || Math.abs(d - v) <= 1e-4 * Math.max(1, Math.abs(v)); }); });
    if (ok.filter((x) => !x).length !== 1 || ok[wrongIdx]) return null;
    const lea: RRow[] = fs.map((f, i) => rel(Row(fxTex(f, SF), fxTex(fracStyle(Fs[i]), SF)), "\\to"));
    const texts = ["Zeile 1", "Zeile 2", "Zeile 3", "Zeile 4"];
    const mk1: NonNullable<Extract<Content, { t: "choice" }>["mistakes"]> = texts.flatMap((_, i) => (i === wrongIdx ? [] : [{ option: i, message: "Leite die angegebene Stammfunktion ab: Es kommt die Funktion heraus – diese Zeile stimmt.", why: "Eine Stammfunktion ist richtig, wenn ihre Ableitung die Funktion ergibt.", tag: "richtige Zeile gewählt", short: "Diese Zeile besteht die Probe.", row: 0 }]));
    const intro = [{ t: "text", parts: ["Lea bildet zu vier Funktionen eine Stammfunktion. Eine Zeile enthält einen Fehler."] } as Content, rowsContent(lea)];
    const s1 = { ...step("In welcher Zeile steckt der Fehler?", [{ t: "choice", options: texts, answer: [wrongIdx], mistakes: mk1 }],
      `Beginne mit Zeile 1: Ergibt die Ableitung von $${fxTex(Fs[0], SF)}$ wieder $${fxTex(fs[0], SF)}$?`, `Zeile ${wrongIdx + 1} ist falsch.`, [
        wl("Probe", "Jede angegebene Stammfunktion wird abgeleitet.", `\\left(${fxTex(Fs[wrongIdx], SF)}\\right)'=${fxTex(dFx(Fs[wrongIdx]), SF)}\\neq ${fxTex(fs[wrongIdx], SF)}`),
      ]), hintRetry: "Leite die rechte Seite jeder Zeile ab, nacheinander von Zeile 1 bis Zeile 4. Die Zeile, bei der nicht die linke Seite herauskommt, ist falsch; bei verketteten Funktionen zählt die innere Ableitung mit." };
    const labels = [w.kind, ...shuffle(rng, KIND_POOL.filter((k) => k !== w.kind)).slice(0, 3)] as AKind[];
    const dWrong = mn(fxInp(dFx(Fs[wrongIdx]), SF));
    const fWrong = mn(fxInp(fs[wrongIdx], SF));
    const R = labels.map((k, i): Opt => ({ text: KIND_TXT[k]!, ...(i === 0 ? {} : { message: `Die Probe zu Zeile ${wrongIdx + 1} ergibt ${dWrong} statt ${fWrong}: Das ist nicht ${KIND_TXT[k]!.replace(/\.$/, "")}.`, why: "Vergleiche die abgeleitete Zeile mit der Funktion.", tag: "andere Fehlerart", short: "Die Probe zeigt, welcher Faktor fehlt oder falsch ist.", row: 0 }) }));
    const info = A_INFO[w.kind];
    const s2 = step(`Welcher Fehler steckt in Zeile ${wrongIdx + 1}?`, [mathLine(`${fxTex(fs[wrongIdx], SF)}\\;\\to\\;${fxTex(fracStyle(Fs[wrongIdx]), SF)}`), mcq(rng, R[0], R.slice(1), 4)],
      `Die Funktion ist $${fxTex(fs[wrongIdx], SF)}$. Welche Ableitung müsste ihre Stammfunktion haben?`, KIND_TXT[w.kind]!, [wl("Fehlerart", info.message, `\\left(${fxTex(w.fx, SF)}\\right)'=${fxTex(dFx(w.fx), SF)}`)]);
    const gap = antiField(fs[wrongIdx], K_LIN_ET, { max: 3 });
    if (!gap.mistakes?.some((m) => m.term === w.inp)) gap.mistakes = [{ term: w.inp, message: `Das ist Leas Stammfunktion aus Zeile ${wrongIdx + 1}: ${info.message}`, why: info.message, next: `Leite deine Stammfunktion ab und vergleiche mit der Funktion.`, row: 0, short: info.short, tag: info.tag, code: info.code }, ...(gap.mistakes ?? [])];
    const rhsOk = fxTex(fracStyle(iFx(fs[wrongIdx])), SF);
    const okRows: RRow[] = lea.map((r, i) => (i === wrongIdx ? rel(Row(fxTex(fs[i], SF), [{ s: true, slot: gap, plain: rhsOk } as RS]), "\\to") : r));
    const s3 = fixRowStep({ ok: okRows, lea, errRow: wrongIdx, why: KIND_TXT[w.kind]!, hint: `In der Zeile steht $${fxTex(fs[wrongIdx], SF)}$. Teile durch die Zahl vor x in der Klammer.`, answer: `${bigName(nm)}(x) = ${mn(fxInp(fracStyle(iFx(fs[wrongIdx])), SF))}` });
    return clampRows({ context: `probe2 ${fs.map((f) => fxInp(f)).join("|")} w=${wrongIdx} ${w.kind}`, intro, steps: [s1, s2, s3] });
  });
}

// ---- Stufe 3: Rechnung mit Grenzen ----
type EKind = "stamm" | "grenzen" | "potenz" | "vorzeichen";
const E_TXT: Record<EKind, string> = {
  stamm: "Die Stammfunktion ist falsch gebildet.",
  grenzen: "Obere und untere Grenze sind vertauscht.",
  potenz: "Eine Potenz mit negativer Basis wurde falsch ausgewertet.",
  vorzeichen: "Beim Subtrahieren einer negativen Zahl wurde das Vorzeichen falsch behandelt.",
};
const E_LINE: Record<EKind, number> = { stamm: 2, grenzen: 3, potenz: 4, vorzeichen: 5 };
const rT = (r: R): string => rTex(r);
const rP = (r: R): string => (r[0] < 0 ? `\\left(${rTex(r)}\\right)` : rTex(r));
const termAt = (k: R, p: number, x: number): string => `${rv(k) === 1 ? "" : `${rP(k)}\\cdot `}${x < 0 ? `\\left(${x}\\right)` : x}^{${p}}`;

function probeL3(rng: Rng): Draft {
  return retry(() => {
    const fam = pick(rng, ["x2", "x3", "x4", "x2", "neg2"] as const);
    const c = pick(rng, [1, 2, 3, 4, 6, 3, 5]);
    const n = fam === "x2" ? 2 : fam === "x3" ? 3 : fam === "x4" ? 4 : -2;
    let a: number, b: number;
    if (fam === "neg2") { a = -pick(rng, [4, 3, 2]); b = a + pick(rng, [1, 2]); if (b >= 0) return null; }
    else { a = -pick(rng, [1, 2, 3]); b = pick(rng, [1, 2, 3]); }
    const p = n + 1;
    const k = rDiv(mkR(c), mkR(p));       // richtig
    const kWrong = mkR(c);                // ohne Teilen durch p
    const V = (kk: R, x: number): R => rMul(kk, rPow(mkR(x), p));
    const vb = V(k, b), va = V(k, a);
    const feasible: EKind[] = ["stamm", "grenzen"];
    if (p % 2 === 0 && a < 0 && va[0] !== 0) feasible.push("potenz");
    if (va[0] < 0) feasible.push("vorzeichen");
    const kind = pick(rng, feasible);
    const right = rSub(vb, va);
    // fehlerhafte Rechnung
    let kU = k, vbU = vb, vaU = va, order: "ba" | "ab" = "ba", resU = right;
    if (kind === "stamm") { kU = kWrong; vbU = V(kU, b); vaU = V(kU, a); resU = rSub(vbU, vaU); }
    else if (kind === "grenzen") { order = "ab"; resU = rSub(va, vb); }
    else if (kind === "potenz") { vaU = rNeg(va); resU = rSub(vb, vaU); }
    else { resU = rAdd(vb, va); }
    if (resU[0] === right[0] && resU[1] === right[1]) return null;
    const fF = fx(tPow(c, n));
    const f = fF;
    const Ftex = (kk: R) => `${rv(kk) === 1 ? "" : rTex(kk)}x^{${p}}`;
    const lim = `{${a}}^{${b}}`;
    const intS = `\\int_${lim}${fxTex(f)}\\,\\mathrm{d}x`;
    const coef = (kk: R): string => (rv(kk) === 1 ? "" : `${rP(kk)}\\cdot `);
    const bracket = (kk: R): string => `\\left[${Ftex(kk)}\\right]_{${a}}^{${b}}`;
    const v1 = order === "ba" ? vbU : va, v2 = order === "ba" ? vaU : vb;
    const leaE = E_LINE[kind] - 1;
    const keyPow = (xv: number): Seg[] => [coef(kU), G(xv, { par: true, w: 2 }), `^{${p}}`];
    const lea: RRow[] = [
      rel(Row(intS, ""), ""),
      Row("", bracket(kU)),
      Row("", kind === "grenzen" ? [...keyPow(a), "-", ...keyPow(b)] : `${termAt(kU, p, b)}-${termAt(kU, p, a)}`),
      Row("", `${rT(v1)}-${rP(v2)}`),
      Row("", rT(resU)),
    ];
    const rsT = (r: R, bad?: R): RS => ({ s: true, slot: tf(rInp(r), { powers: true, fraction: true }, bad ? [{ term: rInp(bad), message: `Das ist Leas Wert aus Zeile (${leaE + 1}): Hier steckt der Fehler.`, why: E_TXT[kind], tag: "Fehler übernommen", short: "Das ist der Wert aus Leas fehlerhafter Zeile.", row: 0 }] : []), plain: rT(r) });
    const gapStamm = antiField(f, K_POT, { max: 3, kinds: ["no-n1"] });
    const okRows: RRow[] = [
      lea[0],
      kind === "stamm" ? Row("", ["\\left[", { s: true, slot: gapStamm, plain: Ftex(k) } as RS, `\\right]_{${a}}^{${b}}`]) : Row("", bracket(k)),
      kind === "grenzen" ? Row("", [coef(k), G(b, { par: true, w: 2 }), `^{${p}}-`, coef(k), G(a, { par: true, w: 2 }), `^{${p}}`]) : Row("", `${termAt(k, p, b)}-${termAt(k, p, a)}`),
      kind === "potenz" ? Row("", [rsT(vb), "-", rsT(va, vaU)]) : Row("", `${rT(vb)}-${rP(va)}`),
      kind === "vorzeichen" ? Row("", [rsT(right, resU)]) : Row("", rT(right)),
    ];
    const lineNo = E_LINE[kind];
    const nm = "Aufgabe";
    void nm;
    const s1 = { ...step("In welcher Zeile steht der erste Fehler?", [{ t: "choice", options: ["Zeile (2)", "Zeile (3)", "Zeile (4)", "Zeile (5)"], answer: [lineNo - 2],
      mistakes: [2, 3, 4, 5].filter((l) => l !== lineNo).map((l) => ({ option: l - 2, message: l < lineNo ? `Zeile (${l}) folgt richtig aus der Zeile davor: Rechne nach.` : `Zeile (${l}) setzt die Zeile davor korrekt fort: Der Fehler steckt weiter oben.`, why: "Prüfe Zeile für Zeile, ob sie aus der vorherigen folgt.", tag: "falsche Zeile", short: "Rechne die Zeile aus der vorherigen nach.", row: 0 })) }],
    `Die Grenzen sind ${a} und ${b}. Prüfe die Zeilen von oben nach unten.`, `Der erste Fehler steht in Zeile (${lineNo}).`, [
      wl("Rechnung prüfen", "Jede Zeile wird aus der vorigen nachgerechnet.", `\\begin{aligned}\\int_${lim}${fxTex(f)}\\,\\mathrm{d}x&=\\left[${Ftex(k)}\\right]_{${a}}^{${b}}\\\\&=${termAt(k, p, b)}-${termAt(k, p, a)}\\\\&=${rT(vb)}-${rP(va)}\\\\&=${rT(right)}\\end{aligned}`),
    ]), hintRetry: `Prüfe Zeile (2) aus Zeile (1); danach Zeile (3) und alle weiteren Zeilen der Reihe nach.` };
    const labels = (Object.keys(E_TXT) as EKind[]);
    const lineShown = kind === "stamm" ? bracket(kU) : kind === "grenzen" ? `${termAt(kU, p, a)}-${termAt(kU, p, b)}` : `${rT(v1)}-${rP(v2)}`;
    const R4 = labels.map((e): Opt => ({ text: E_TXT[e], ...(e === kind ? {} : { message: `In Zeile (${lineNo}) steht $${lineShown}$: Daraus folgt nicht „${E_TXT[e]}“.`, why: "Vergleiche die falsche Zeile mit der Zeile davor.", tag: "andere Fehlerart", short: "Vergleiche die Zeile mit der davor.", row: 0 }) }));
    const rightOpt = R4.find((_, i) => labels[i] === kind)!;
    const s2 = step(`Welcher Fehler steckt in Zeile (${lineNo})?`, [mcq(rng, rightOpt, R4.filter((o) => o !== rightOpt), 4)], `Zeile (${lineNo}) soll aus Zeile (${lineNo - 1}) folgen. Was hat sich geändert, obwohl es gleich bleiben müsste?`, E_TXT[kind], [wl("Fehlerart", E_TXT[kind])]);
    const s3 = fixRowStep({ ok: okRows, lea, errRow: leaE, why: E_TXT[kind], hint: `Rechne Zeile (${lineNo}) noch einmal aus Zeile (${lineNo - 1}) nach.`, rowName: (n) => `Zeile (${n + 1})`, answer: ({ stamm: `Stammfunktion ${gapStamm.answer.replace(/-/g, "−")}`, grenzen: "obere Grenze minus untere Grenze", potenz: `${rInp(vb)} − ${rInp(va)}`, vorzeichen: rInp(right) } as Record<EKind, string>)[kind].replace(/(?<=^|\s)-/g, "−") });
    const intro = [{ t: "text", parts: ["Lea berechnet ein bestimmtes Integral. Eine Zeile ihrer Rechnung enthält einen Fehler."] } as Content, rowsContent(lea)];
    return clampRows({ context: `probe3 ${fam} c=${c} ${a} ${b} ${kind}`, intro, steps: [s1, s2, s3] });
  });
}
const probe = (level: Level, rng: Rng): Draft => (level === 1 ? probeL1(rng) : level === 2 ? probeL2(rng) : probeL3(rng));

// ===========================================================================
// stammf-ln [eA]

const domOpts = (t: R, up: boolean): { right: string; wrongs: string[] } => {
  const T = rTex(t);
  return up
    ? { right: `$x>${T}$`, wrongs: [`$x<${T}$`, `$x\\geq ${T}$`, `$x\\neq ${T}$`, `$x\\in\\mathbb{R}$`, `$x\\geq ${T}\\ \\text{oder}\\ x\\leq ${T}$`] }
    : { right: `$x<${T}$`, wrongs: [`$x>${T}$`, `$x\\leq ${T}$`, `$x\\neq ${T}$`, `$x\\in\\mathbb{R}$`, `$x\\geq ${T}\\ \\text{oder}\\ x\\leq ${T}$`] };
};
function stammLnOnce(level: Level, rng: Rng): Draft {
  const nm = fname(rng);
  const keys = K_LN;
  let f: Fx; let a = 1, b = 0;
  if (level === 1) {
    const c = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1 / 2, 3 / 2, 5 / 2, 1 / 3, 2 / 3, 3 / 4, 1 / 4, 5 / 4]);
    f = fx(tPow(c, -1));
  } else if (level === 2) {
    if (coin(rng)) { f = fx(tPoly(pick(rng, [1, 2, 3, -1]), pick(rng, [1, 2])), tPow(pick(rng, [1, 2, 3, -1]), -1)); }
    else { a = pick(rng, [2, 3, 4, 5, -2, -3]); b = pick(rng, [-5, -3, -2, -1, 1, 2, 3, 5]); f = fx(tPow(pick(rng, [1, 1, 2, 3]), -1, a, b)); }
  } else {
    if (coin(rng, 0.4)) { f = fx(tPow(pick(rng, [1, 2, 3]), -1), tPow(pick(rng, [1, 2, 3, -1, 4]), -pick(rng, [2, 3]))); }
    else { a = pick(rng, [2, 3, 4, -2, -3, -4, 5]); b = pick(rng, [-5, -3, -1, 1, 2, 3, 4, 5]); f = fx(tPow(pick(rng, [3, 2, 4, 5, 1 / 2, 3 / 2, -1, -2]), -1, a, b)); }
  }
  if (!niceFx(iFx(f, { ln: true })) || usableSamples(iFx(f, { ln: true }), f) < 3) throw new Error("ln: Koeffizienten oder Definitionsbereich");
  const lnTerm = f.find((t) => t.u === "pow" && t.n === -1)!;
  const aa = lnTerm.v[1] ?? 1, bb = lnTerm.v[0] ?? 0;
  const thr = rDiv(mkR(Math.round(-bb * 24), 24), toR(aa));
  const dom = domOpts(thr, aa > 0);
  const inner = fxTex(fx(tPoly(aa, 1), tPoly(bb, 0)), SF);
  const arg = rv(toR(aa)) === 1 && bb === 0 ? "x" : inner;
  const domQ = step(`Für welche x ist $\\ln(${arg})$ definiert?`, [mcq(rng, { text: dom.right }, shuffle(rng, dom.wrongs).slice(0, 3).map((w): Opt => ({ text: w, message: "Das Argument des Logarithmus muss positiv sein.", why: `Es muss ${arg === "x" ? "x" : arg} > 0 gelten.`, tag: "Definitionsbereich", short: "Argument > 0.", row: 0 })), 4)],
    `Bei $\\ln(${arg})$ muss das Argument positiv sein. Setze das Argument größer als 0 und löse die Ungleichung.`, `Definiert für x ${aa > 0 ? ">" : "<"} ${rText(thr)}.`, [wl("Definitionsbereich", "Das Argument des Logarithmus muss positiv sein.", `${inner}>0\\;\\Rightarrow\\;${dom.right.replace(/\$/g, "")}`)]);
  const lnSimple = rv(toR(aa)) === 1 && bb === 0;
  const lnCoef = lnTerm.c;
  const more = f.length > 1 ? " Den weiteren Summanden integrierst du danach." : "";
  const lnRetry = aa === 1
    ? Math.abs(lnCoef) === 1
      ? f.length === 1 ? undefined : `Aus dem Bruch $\\frac{1}{${inner}}$ wird $\\ln\\left(${inner}\\right)$; die innere Ableitung von ${inner} ist 1.${more}`
      : `Aus dem Bruch $\\frac{1}{${inner}}$ wird beim Integrieren $\\ln\\left(${inner}\\right)$. Was passiert mit dem Faktor ${mn(String(lnCoef).replace(".", ","))} davor?${more}`
    : Math.abs(lnCoef) === 1
      ? `Aus dem Bruch $\\frac{1}{${inner}}$ wird $\\ln\\left(${inner}\\right)$; geteilt wird durch die innere Ableitung ${mn(String(aa).replace(".", ","))}.${more}`
      : `Der Faktor ${mn(String(lnCoef).replace(".", ","))} bleibt vor $\\ln\\left(${inner}\\right)$ stehen; geteilt wird durch die innere Ableitung ${mn(String(aa).replace(".", ","))}.${more}`;
  const stamm = { ...step(`Gib eine Stammfunktion ${bigName(nm)} von ${nm} an.`, [fLine(f, nm, SF), { t: "text", parts: [`${bigName(nm)}(x) = `, antiField(f, keys, { ln: true })] }],
    lnSimple ? `In $${fxTex(f, SF)}$ steht der Bruch mit x im Nenner. Welche Funktion ergibt abgeleitet 1/x?` : `In $${fxTex(f, SF)}$ steht $${inner}$ im Nenner. Welcher Faktor gleicht die innere Ableitung aus?`, `${bigName(nm)}(x) = ${mn(fxInp(fracStyle(iFx(f, { ln: true })), SF))}.`, workedAnti(f, nm, { ln: true })), hintRetry: lnRetry };
  const fact = pick(rng, ["dom", "dom", "ln1", "lne"] as const);
  const factQ: Step = fact === "dom" ? domQ : step(fact === "ln1" ? "Welchen Wert hat ln(1)?" : "Welchen Wert hat ln(e)?", [{ t: "text", parts: [fact === "ln1" ? "ln(1) = " : "ln(e) = ", num(fact === "ln1" ? 0 : 1, { signed: true, decimal: false, width: 2, mistakes: [mk(fact === "ln1" ? 1 : 0, fact === "ln1" ? "Es gilt e⁰ = 1, also ln(1) = 0." : "Es gilt e¹ = e, also ln(e) = 1.", "ln ist die Umkehrfunktion von eˣ.", "ln.wert-vertauscht", { tag: "ln-Wert vertauscht", rule: "ln ist die Umkehrfunktion von eˣ: ln(eᵏ) = k.", next: "Frage: e hoch welche Zahl ergibt diesen Wert?", short: "eˣ und ln sind Umkehrungen.", row: 0 })] })] }],
    fact === "ln1" ? "Es gilt e^0 = 1. Welche Hochzahl gehört dann zu 1?" : "Es gilt e^0 = 1. Welche Hochzahl ergibt e?", fact === "ln1" ? "ln(1) = 0." : "ln(e) = 1.", [wl("Umkehrfunktion", "ln ist die Umkehrfunktion von eˣ.", fact === "ln1" ? "\\mathrm{e}^{0}=1\\;\\Rightarrow\\;\\ln(1)=0" : "\\mathrm{e}^{1}=\\mathrm{e}\\;\\Rightarrow\\;\\ln(\\mathrm{e})=1")]);
  const steps: Step[] = level === 1 ? [stamm, factQ] : [
    step("Welche Zahl a steht vor x im Nenner? Das ist die innere Ableitung.", [fLine(f, nm, SF), { t: "text", parts: ["Innere Ableitung: ", num(aa, { signed: true, decimal: true, width: 3, mistakes: [
      ...(aa !== 1 ? [mk(1, "Die innere Funktion ist ax + b: Ihre Ableitung ist a.", "Die Zahl vor x bestimmt die innere Ableitung.", "ln.eins", { tag: "Ableitung von x", rule: "Die innere Funktion ax + b hat die Ableitung a, nicht 1.", next: "Lies a als Zahl vor x ab.", short: "Nicht 1: Zahl vor x.", row: 0 })] : []),
      ...(aa !== -aa ? [mk(-aa, "Prüfe das Vorzeichen der Zahl vor x.", "Die innere Ableitung hat dasselbe Vorzeichen wie die Zahl vor x.", "ln.vorzeichen", { tag: "Vorzeichen", rule: "Die innere Ableitung hat das Vorzeichen der Zahl vor x.", next: "Übernimm das Vorzeichen von a.", short: "Vorzeichen von a übernehmen.", row: 0 })] : []),
    ] })] }], `In $${fxTex(f, SF)}$ steht $${inner}$ im Nenner. Welche Steigung hat diese innere Funktion?`, `Innere Ableitung: ${mn(String(aa))}.`, [wl("Innere Funktion", "Bei ax + b ist die Ableitung a.", `\\left(${inner}\\right)'=${mn(String(aa)).replace("−", "-")}`)]),
    stamm, domQ,
  ];
  return clampRows({ context: `stammln${level} ${fxInp(f)} ${nm}`, steps });
}

type Step = import("../types").Step;
const stammLn = (level: Level, rng: Rng): Draft => retry(() => { try { return stammLnOnce(level, rng); } catch { return null; } });

// ===========================================================================
// integral-ln-berechnen [eA]

function integralLn(level: Level, rng: Rng): Draft {
  return retry(() => {
    let f: Fx; let a: Bound; let b: Bound; let ctx: string;
    if (level === 1) {
      const c = pick(rng, [1, 1, 2, 3, 4, 5, 1 / 2, 3 / 2]);
      const [ea, eb] = pick(rng, [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3], [-1, 0], [-1, 1], [-2, 0], [-1, 2], [-2, 1], [0, 4]]);
      f = fx(tPow(c, -1)); a = ea === 0 ? bq(1) : be(ea); b = eb === 0 ? bq(1) : be(eb); ctx = `l1 c=${c} ${ea} ${eb}`;
    } else if (level === 2) {
      const c = pick(rng, [1, 2, 3, 4, 5, -1, -2, 1 / 2]);
      const [x1, x2] = pick(rng, [[1, 5], [1, 2], [1, 3], [2, 6], [1, 4], [2, 5], [3, 4], [1, 10], [2, 8]]);
      if (coin(rng, 0.3)) { f = fx(tPow(c, -1)); a = bq(1); b = be(pick(rng, [2, 3])); ctx = `l2e c=${c}`; }
      else { f = fx(tPow(c, -1)); a = bq(x1); b = bq(x2); ctx = `l2 c=${c} ${x1} ${x2}`; }
    } else {
      const kind = pick(rng, ["sum-e", "sum-e", "lin"] as const);
      if (kind === "sum-e") {
        const c1 = pick(rng, [1, 2, 3, 1]); const c2 = pick(rng, [1, 2, 3, -1, 4]); const m = pick(rng, [2, 3]);
        f = fx(tPow(c1, -1), tPow(c2, -m)); a = bq(1); b = be(1); ctx = `l3e ${c1} ${c2} ${m}`;
      } else {
        const c = pick(rng, [2, 3, 4, 1, 6]); const k = pick(rng, [1, 2, 3, 1]); const r = pick(rng, [1, 2, -1, 3, 0].filter((x) => k !== 1 || x !== 0));
        const [x1, x2] = pick(rng, [[1, 2], [0, 1], [3, 4], [1, 3], [2, 5], [0, 2]]);
        if (k * x1 + r <= 0) return null;
        f = fx(tPow(c, -1, k, r)); a = bq(x1); b = bq(x2); ctx = `l3lin ${c} ${k} ${r} ${x1} ${x2}`;
      }
    }
    try {
      const di = defInt(f, a, b, { ln: true });
      if (!niceFx(di.F) || !Number.isFinite(di.val) || usableSamples(di.F, f) < 3) return null;
      const F = fracStyle(di.F);
      const head = mathLine(intTex(f, a, b));
      const lnTermI = f.find((t) => t.u === "pow" && t.n === -1);
      const lnInner = lnTermI ? fxTex(fx(tPoly(lnTermI.v[1] ?? 1, 1), tPoly(lnTermI.v[0] ?? 0, 0)), SF) : "x";
      const s1 = { ...step("Bilde eine Stammfunktion F des Integranden.", [head, { t: "text", parts: ["F(x) = ", antiField(f, K_LN, { ln: true })] }], f.length > 1 ? `Der Integrand ist $${fxTex(f, SF)}$. Welcher Summand ergibt ein ln, welchen integrierst du als Potenz von x?` : `Der Integrand ist $${fxTex(f, SF)}$. Wie integrierst du den Bruch mit $${lnInner}$ im Nenner?`, `F(x) = ${mn(fxInp(F, SF))}.`, workedAnti(f, "f", { ln: true })), hintRetry: `Welche Funktion hat abgeleitet $\\frac{1}{${lnInner}}$${lnTermI && lnTermI.c !== 1 ? `, und was passiert mit dem Faktor $${tx(lnTermI.c)}$ vor dem Bruch` : ""}?${lnTermI && (lnTermI.v[1] ?? 1) !== 1 ? ` Gleiche die innere Ableitung $${tx(lnTermI.v[1] ?? 1)}$ aus.` : ""}${f.length > 1 ? " Den weiteren Summanden integrierst du danach." : ""}` };
      const wrong = di.val !== 0 ? [{ term: `${di.val.toFixed(2).replace(".", ",")}`, message: "Gib den exakten Wert an, nicht eine Näherung.", remark: true, tag: "Näherung statt exaktem Wert", short: "Exakt, z. B. mit ln.", code: "ln.exakt", row: 0 }] : [];
      void wrong;
      const bl = (x: Bound) => (x.kind === "e" ? (rv(x.r) === 1 ? "\\mathrm{e}" : `\\mathrm{e}^{${rTex(x.r)}}`) : rTex(x.r));
      const rowsTex = `${intTex(f, a, b)}=\\left[${fxTex(F, SF)}\\right]_{${bl(a)}}^{${bl(b)}}=F\\left(${bl(b)}\\right)-F\\left(${bl(a)}\\right)=${di.Fb.tex}-${/^-|[+\-]/.test(di.Fa.tex.slice(1)) || di.Fa.tex.startsWith("-") ? `\\left(${di.Fa.tex}\\right)` : di.Fa.tex}${di.tex === `${di.Fb.tex}-${di.Fa.tex}` ? "" : `=${di.tex}`}`;
      const lnTip = `Was ergibt $F\\left(${bl(b)}\\right)$, was $F\\left(${bl(a)}\\right)$?`;
      const s2 = { ...step("Berechne den exakten Wert des Integrals.", [head, { t: "text", parts: ["Wert = ", exField(di, K_LN, [], {})] }],
        lnTip, `Wert = ${mn(di.inp)}.`, [
          wl("Grenzen einsetzen", "Obere Grenze minus untere Grenze; ln(1) = 0 und ln(e) = 1 nutzen.", rowsTex),
        ]), hintRetry: `Die obere Grenze ist $${bl(b)}$. Setze sie in $F(x)=${fxTex(F, SF)}$ ein und berechne den Wert.` };
      return clampRows({ context: `intln ${ctx}`, steps: [s1, s2] });
    } catch { return null; }
  });
}

export const k12StammfPart3: BlockDef[] = [
  { id: "stammf-probe-fehler", levels: ALL, generate: probe },
  { id: "stammf-ln", levels: ALL, generate: stammLn },
  { id: "integral-ln-berechnen", levels: ALL, generate: integralLn },
];
void iFx; void antiMistakes; void K_LIN_ET; void sample; void tCos; void tSin; void rAdd; void rSub; void dFx; void numDeriv; void (null as unknown as Term); void (null as unknown as Rng);
