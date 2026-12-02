// Jahrgang 12/13 · Kapitel 7.1 (Datei k12-k7a): abstand-pe-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP7.md (7.1, Fehlerkatalog 0.6).

import type { BlockDef, Content, Rng, Step } from "../types";
import {
  W, mt, step, tn, tp, pt, eqn, givenLines, pick, shuffle, randInt, retry, dotV, n2V, subV, addV, mulV, texVec,
  type V3, type Pl,
} from "./util-k12-k7a";
import { regIn, singleFixed, crossV, randV, paramOf } from "./util-k12-k6";
import { makePointPlane, perpTo, normalVec } from "./util-k12-k7";
import { ensure, distPointPlane } from "./util-k12-k7a";
import { planeGiven } from "./util-k12-k6";
import { G, R as RW, colSegs, fixRowStep, rowsContent, rowsTex, type RRow, type Seg } from "./util-k12-fehlerab";

export const pe5Blocks: BlockDef[] = [];
const reg = regIn(pe5Blocks);

type ErrKind = "n-wurzel" | "n-summe" | "z2-vz" | "z2-d0" | "z3-betrag" | "z3-div" | "z3-n2" | "kreuz" | "d0-spann";
const ERR_ROW: Record<ErrKind, number> = { "n-wurzel": 0, "n-summe": 0, "z2-vz": 1, "z2-d0": 1, "z3-betrag": 2, "z3-div": 2, "z3-n2": 2, kreuz: 0, "d0-spann": 1 };
const ERR_TEXT: Record<ErrKind, string> = {
  "n-wurzel": "Bei der Länge von n fehlt die Wurzel.",
  "n-summe": "Bei der Länge von n wurden die Beträge der Komponenten addiert statt die Quadrate.",
  "z2-vz": "Beim Einsetzen wurde ein Vorzeichen falsch behandelt.",
  "z2-d0": "Die rechte Seite d₀ wurde addiert statt abgezogen.",
  "z3-betrag": "Der Betrag des Zählers fehlt.",
  "z3-div": "Die Division durch |n| fehlt.",
  "z3-n2": "Es wurde durch |n|² statt durch |n| geteilt.",
  kreuz: "Beim Vektorprodukt hat die mittlere Komponente das falsche Vorzeichen.",
  "d0-spann": "Für d₀ wurde ein Spannvektor statt des Stützvektors verwendet.",
};
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));
/** Bruch p/q als TeX (gekürzt), ganze Zahl ohne Nenner */
function fracTex(p: number, q: number): string {
  const g = gcdI(p, q) || 1;
  const a = p / g, b = q / g;
  const s = a < 0 !== b < 0 ? "-" : "";
  return b === 1 || b === -1 ? `${s}${tn(Math.abs(a))}` : `${s}\\frac{${tn(Math.abs(a))}}{${tn(Math.abs(b))}}`;
}

/** Quotient p/q: ganze Zahl als Zahlenfeld, sonst als gekürzter Bruch (Text) */
const gq = (p: number, q: number): Seg => (Number.isInteger(p / q) ? G(p / q) : fracTex(p, q));
interface Calc { rows: RRow[]; okRows: RRow[]; errRow: number | null; err: ErrKind | null; value: number; valueTex: string }
/** Rechnung Abstand R–E mit höchstens einem Fehler (Folgefehler bleiben konsistent); okRows = dieselben Zeilen ohne Fehler (Felder = richtige Werte) */
function calcPE(E: Pl, R: V3, err: ErrKind | null, rng: Rng): Calc {
  const n = E.n, d0 = E.d;
  const n2 = n2V(n), nrm = Math.sqrt(n2);
  // Index des falsch vorzeichenbehafteten Produkts (Z2) einmal festlegen
  const flipK = err === "z2-vz" ? retry(() => { const i = Math.floor(rng() * 3); return n[i] * R[i] !== 0 ? i : null; }) : -1;
  const build = (bad: boolean): { rows: RRow[]; value: number; valueTex: string } => {
    const e = bad ? err : null;
    // Z1
    const NB = "\\left|\\vec{n}\\right|";
    let len = nrm;
    let z1: RRow;
    const sq = n.map((x) => `${tp(x)}^{2}`).join("+");
    if (e === "n-wurzel") { len = n2; z1 = RW(NB, [sq], ["=", G(n2)]); }
    else if (e === "n-summe") { len = n.reduce((s, x) => s + Math.abs(x), 0); z1 = RW(NB, [n.map((x) => `\\left|${tn(x)}\\right|`).join("+")], ["=", G(len)]); }
    else z1 = RW(NB, ["\\sqrt{", sq, "}"], ["=", G(nrm)]);
    // Z2
    const prods = n.map((x, i) => x * R[i]);
    const prodsShown = e === "z2-vz" ? prods.map((x, i) => (i === flipK ? -x : x)) : prods;
    const parts = n.map((x, i) => `${tp(x)}\\cdot ${tp(R[i])}`);
    const d0Part = e === "z2-d0" ? `+${tp(d0)}` : d0 < 0 ? `-\\left(${tn(d0)}\\right)` : `-${tn(d0)}`;
    const d0Val = e === "z2-d0" ? (d0 < 0 ? tn(d0) : `+${tn(d0)}`) : d0 < 0 ? `+${tn(-d0)}` : `-${tn(d0)}`;
    const num = prodsShown.reduce((s, x) => s + x, 0) + (e === "z2-d0" ? d0 : -d0);
    const z2 = RW("\\vec{n}\\cdot\\vec{r}-d_0", [`${parts[0]}+${parts[1]}`], [`+${parts[2]}${d0Part}`], ["=", G(prodsShown[0]), "+", G(prodsShown[1], { par: true }), "+", G(prodsShown[2], { par: true }), d0Val], ["=", G(num)]);
    // Z3
    let value: number, valueTex: string, z3: RRow;
    const a = Math.abs(num);
    if (e === "z3-betrag") { value = num / len; valueTex = fracTex(num, len); z3 = RW("d", [`\\frac{${tn(num)}}{${tn(len)}}`], ["=", gq(num, len)]); }
    else if (e === "z3-div") { value = a; valueTex = tn(a); z3 = RW("d", [`\\left|${tn(num)}\\right|`], ["=", G(a)]); }
    else if (e === "z3-n2") { value = a / n2; valueTex = fracTex(a, n2); z3 = RW("d", [`\\frac{\\left|${tn(num)}\\right|}{${tn(n2)}}`], ["=", valueTex]); }
    else { value = a / len; valueTex = fracTex(a, len); z3 = RW("d", [`\\frac{\\left|${tn(num)}\\right|}{${tn(len)}}`], ["=", gq(a, len)]); }
    const z4 = RW("d\\left(R;E\\right)", [`${valueTex}\\text{ LE}`]);
    return { rows: [z1, z2, z3, z4], value, valueTex };
  };
  const lea = build(true), ok = build(false);
  return { rows: lea.rows, okRows: ok.rows, errRow: err ? ERR_ROW[err] : null, err, value: lea.value, valueTex: lea.valueTex };
}
const labelOf = (label: string) => (i: number) => `${label}${i + 1}`;
const mark = (label: string) => (label ? labelOf(label) : (i: number) => `(${i + 1})`);
const rowOptions = (k: number) => Array.from({ length: k }, (_, i) => `Zeile ${i + 1}`);

function errorRowStep(rng: Rng, calc: Calc, nRows: number, who = "", label = ""): Step {
  void rng;
  const er = calc.errRow!;
  const lb = mark(label);
  const opts = rowOptions(nRows);
  const m = opts.map((t, i) => (i === er ? { text: t } : {
    text: t,
    message: i < er ? `Zeile ${i + 1} ist richtig gerechnet: Rechne sie noch einmal nach.` : i === nRows - 1 && nRows === 4 ? "Zeile 4 übernimmt nur das Ergebnis aus Zeile 3: Der Fehler steckt früher." : `In Zeile ${i + 1} wird nur mit dem fehlerhaften Wert aus einer früheren Zeile weitergerechnet.`,
    why: "Der erste Fehler steckt in der ersten Zeile, deren Ergebnis nicht stimmt.", next: "Rechne die Zeilen von oben nach unten nach.", short: "Der Fehler steht früher.",
  }));
  return step(`Wo steht ${who ? `in ${who} ` : ""}der erste Fehler (Zeile 1, 2 …)?`, [singleFixed(m, er, 0) as Content], `Geh die ${nRows} Zeilen von oben nach unten durch: Welche Zeile weicht als erste von der Rechenvorschrift ab?`, `Zeile ${er + 1}`, [
    W("Zeilen nachrechnen", "Von oben nach unten: Die erste Zeile, die nicht stimmt, enthält den Fehler.", rowsTex(calc.rows.slice(er, er + 1), 0, () => lb(er))),
    ...(calc.err ? [W("Fehler benennen", `In Zeile ${er + 1}: ${ERR_TEXT[calc.err]}`)] : []),
    W("Folgen", "Spätere Zeilen übernehmen den falschen Wert.", rowsTex(calc.rows.slice(nRows - 1, nRows), 0, () => lb(nRows - 1))),
  ]);
}
function errorKindStep(rng: Rng, kind: ErrKind, pool: ErrKind[]): Step {
  const others = shuffle(rng, pool.filter((k) => k !== kind)).slice(0, 2);
  const options = [{ text: ERR_TEXT[kind] }, ...others.map((k) => ({ text: ERR_TEXT[k], message: `In Zeile ${ERR_ROW[k] + 1} steht die Rechnung richtig; dort ist dieser Fehler nicht passiert.`, why: "Der Fehler steht in der Zeile, die du vorher gefunden hast.", next: "Vergleiche die Zeile mit der richtigen Rechnung." }))];
  const order = shuffle(rng, options);
  const rightIdx = order.findIndex((o) => o.text === ERR_TEXT[kind]);
  return step("Welcher Fehler ist passiert?", [singleFixed(order.map((o) => ({ ...o, short: (o as { message?: string }).message })), rightIdx, 0) as Content], "Vergleiche die gefundene Zeile mit der Rechenvorschrift: An welcher Stelle weicht sie ab?", ERR_TEXT[kind], [
    W("Fehler benennen", "Die Zeile weicht an einer Stelle von der richtigen Rechenvorschrift ab.", `\\text{Fehler: }${kind === "kreuz" ? "u_3w_1-u_1w_3" : kind.startsWith("n-") ? "\\left|\\vec{n}\\right|=\\sqrt{n_1^{2}+n_2^{2}+n_3^{2}}" : kind.startsWith("z2") ? "n_1r_1+n_2r_2+n_3r_3-d_0" : "d=\\frac{\\left|\\vec{n}\\cdot\\vec{r}-d_0\\right|}{\\left|\\vec{n}\\right|}"}`),
    W("Richtig", ERR_TEXT[kind].replace(/\.$/, "") + ": Das ist die Stelle der Korrektur.", "\\checkmark"),
  ]);
}
function fsData(rng: Rng, norms: number[]) {
  const pp = makePointPlane(rng, { nNorm: pick(rng, norms), k: [-3, -2, -1, 1, 2, 3], maxCoord: 7, noZero: true });
  return pp;
}
const dTrue = (pp: { E: Pl; R: V3; k: number }) => { const dd = distPointPlane(pp.R, pp.E); const v = Math.abs(dd.num) / Math.sqrt(dd.n2); ensure(Math.abs(v - Math.abs(pp.k) * Math.sqrt(dd.n2)) < 1e-9, "Fehlersuche Abstand"); return v; };
/** Fehlerart wählen, die eine sichtbar falsche Rechnung liefert */
function pickErr(rng: Rng, E: Pl, R: V3, pool: ErrKind[], row?: number): { kind: ErrKind; calc: Calc } | null {
  const num = dotV(E.n, R) - E.d;
  const ok = pool.filter((k) => (row === undefined || ERR_ROW[k] === row) && !(k === "z3-betrag" && num >= 0) && !(k === "z2-d0" && E.d === 0) && !(k === "z2-vz" && E.n.every((x, i) => x * R[i] === 0)));
  if (!ok.length) return null;
  const kind = pick(rng, ok);
  const calc = calcPE(E, R, kind, rng);
  const trueD = Math.abs(num) / Math.sqrt(n2V(E.n));
  if (Math.abs(calc.value - trueD) < 1e-9) return null;
  return { kind, calc };
}

function fsLv1(rng: Rng) {
  const pp = fsData(rng, [3]);
  const row = pick(rng, [0, 1, 2]);
  const pe = pickErr(rng, pp.E, pp.R, ["n-wurzel", "n-summe", "z2-vz", "z2-d0", "z3-betrag", "z3-div", "z3-n2"], row);
  if (!pe) return null;
  const s1 = errorRowStep(rng, pe.calc, 4);
  const s2 = errorKindStep(rng, pe.kind, ["n-wurzel", "n-summe", "z2-vz", "z2-d0", "z3-betrag", "z3-div", "z3-n2"]);
  void dTrue;
  const s3 = fixRowStep({ ok: pe.calc.okRows, lea: pe.calc.rows, errRow: pe.calc.errRow!, why: ERR_TEXT[pe.kind], hint: "Der Fehler steckt in der markierten Zeile: Welche Zahl liefert die Rechenvorschrift?" });
  return { intro: [givenLines([eqn(pp.E), pt("R", pp.R)]), rowsContent(pe.calc.rows)], steps: [s1, s2, s3], context: `fehler1-${pe.kind}` };
}
function fsLv2(rng: Rng) {
  const pp = fsData(rng, [3, 7]);
  const modes = ["A", "B", "keine"] as const;
  const mode = pick(rng, [...modes, "A", "B"]);
  const pool: ErrKind[] = ["n-wurzel", "n-summe", "z2-vz", "z2-d0", "z3-betrag", "z3-div", "z3-n2"];
  const e1 = pickErr(rng, pp.E, pp.R, pool);
  if (!e1) return null;
  const e2 = pickErr(rng, pp.E, pp.R, pool.filter((k) => k !== e1.kind));
  if (!e2) return null;
  const right = calcPE(pp.E, pp.R, null, rng);
  const A = mode === "A" ? right : e1.calc;
  const B = mode === "B" ? right : mode === "keine" ? e2.calc : e1.calc;
  if (mode === "A" || mode === "B") { /* eine richtig */ }
  const wrongCalc = mode === "A" ? B : A;
  const wrongName = mode === "A" ? "Rechnung B" : "Rechnung A";
  const opts = ["Rechnung A", "Rechnung B", "keine von beiden"];
  const rightOpt = mode === "A" ? opts[0] : mode === "B" ? opts[1] : opts[2];
  const msg = (x: string) => (x === "keine von beiden" ? "Eine der beiden Rechnungen lässt sich Zeile für Zeile bestätigen." : `In ${x} steht ein Fehler: Rechne die Zeilen nach.`);
  const s1 = step("Welche Rechnung ist richtig?", [singleFixed(opts.map((t) => ({ text: t, message: t === rightOpt ? undefined : msg(t), why: "Eine Rechnung ist nur dann richtig, wenn jede Zeile stimmt.", next: "Rechne beide Rechnungen Zeile für Zeile nach.", short: msg(t) })), opts.indexOf(rightOpt), 0) as Content], "Prüfe die vier Zeilen von A und B: Gibt es eine Rechnung ohne Fehler?", rightOpt, [
    W("Zeilenweise prüfen", "Jede Zeile nachrechnen; ein Fehler genügt, damit die Rechnung falsch ist.", `\\text{${wrongName}: Zeile }${(wrongCalc.errRow ?? 0) + 1}`),
    W("Ergebnis", mode === "keine" ? "In beiden Rechnungen steckt ein Fehler." : "Die andere Rechnung ist falsch; diese stimmt in jeder Zeile.", "\\checkmark"),
  ]);
  const target = mode === "keine" ? A : wrongCalc;
  const targetName = mode === "keine" ? "Rechnung A" : wrongName;
  const tLabel = mode === "keine" ? "A" : mode === "A" ? "B" : "A";
  const s2 = errorRowStep(rng, target, 4, targetName, tLabel);
  void dTrue;
  const lbl = labelOf(tLabel);
  const s3 = fixRowStep({ ok: target.okRows, lea: target.rows, errRow: target.errRow!, why: ERR_TEXT[target.err!], hint: "Der Fehler steckt in der markierten Zeile: Welche Zahl liefert die Rechenvorschrift?", label: lbl, rowName: (i) => `Zeile ${i + 1} von ${targetName}` });
  return { intro: [givenLines([eqn(pp.E), pt("R", pp.R)]), rowsContent(A.rows, labelOf("A")), rowsContent(B.rows, labelOf("B"))], steps: [s1, s2, s3], context: `fehler2-${mode}` };
}

function fsLv3(rng: Rng) {
  // Parameterform: u, w ⊥ n, Vektorprodukt n′ = u × w
  const norm = pick(rng, [3, 7]);
  const nPrim = normalVec(rng, norm);
  const u = perpTo(nPrim, rng, { maxComp: 3 });
  const w = u && perpTo(nPrim, rng, { maxComp: 3, not: [u] });
  if (!u || !w) return null;
  const n = crossV(u, w) as V3;
  if (n.every((x) => x === 0) || n.some((x) => Math.abs(x) > 12)) return null;
  const lam = n.find((x) => x !== 0)! / nPrim.find((x) => x !== 0)!;
  if (!Number.isInteger(lam)) return null;
  const p = randV(rng, -3, 3);
  const k = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const F = addV(p, addV(mulV(u, randInt(rng, -2, 2)), mulV(w, randInt(rng, -2, 2))));
  const R = addV(F, mulV(nPrim, k));
  if (R.some((x) => Math.abs(x) > 9)) return null;
  const nrm = Math.sqrt(n2V(n));
  if (!Number.isInteger(nrm)) return null;
  const d0 = dotV(n, p);
  const dist = Math.abs(k) * norm;
  ensure(Math.abs(Math.abs(distPointPlane(R, { n, d: d0 }).num) / nrm - dist) < 1e-9, "fehlersuche L3");
  const kind = pick(rng, ["kreuz", "d0-spann", "z3-div"] as const);
  const row = kind === "kreuz" ? 0 : kind === "d0-spann" ? 1 : 2;
  // Zeilen: Z1 Vektorprodukt, Z2 d₀, Z3 Abstand
  const nWrong: V3 = kind === "kreuz" ? [n[0], -n[1], n[2]] : n;
  if (kind === "kreuz" && n[1] === 0) return null;
  const nUse = nWrong;
  const d0use = kind === "d0-spann" ? dotV(nUse, u) : dotV(nUse, p);
  const d0Src = kind === "d0-spann" ? u : p;
  const numUse = dotV(nUse, R) - d0use;
  const nrmUse = Math.sqrt(n2V(nUse));
  const aNum = Math.abs(numUse);
  const val = kind === "z3-div" ? aNum : aNum / nrmUse;
  if (Math.abs(val - dist) < 1e-9) return null;
  const z1 = (v: V3) => RW("\\vec{n}", [`\\vec{u}\\times\\vec{w}=${texVec(u)}\\times ${texVec(w)}`], ["=", ...colSegs(v.map((x) => [G(x)]))]);
  const z2 = (nv: V3, src: V3, srcName: string, dv: number) => { const t = nv.map((x, i) => `${tp(x)}\\cdot ${tp(src[i])}`); return RW("d_0", [`\\vec{n}\\cdot${srcName}`], [`=${t[0]}+${t[1]}`], [`+${t[2]}`], ["=", G(dv)]); };
  const z3 = (bad: boolean, nv: V3, dv: number): RRow => {
    const nm = dotV(nv, R) - dv, nr = Math.sqrt(n2V(nv)), an = Math.abs(nm);
    return bad ? RW("d", [`\\left|\\vec{n}\\cdot\\vec{r}-d_0\\right|=\\left|${tn(nm)}\\right|`], ["=", gq(an, 1)])
      : RW("d", [`\\frac{\\left|\\vec{n}\\cdot\\vec{r}-d_0\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|${tn(nm)}\\right|}{${tn(nr)}}`], ["=", gq(an, nr)]);
  };
  const lea: RRow[] = [z1(nUse), z2(nUse, d0Src, kind === "d0-spann" ? "\\vec{u}" : "\\vec{p}", d0use), z3(kind === "z3-div", nUse, d0use)];
  const ok: RRow[] = [z1(n), z2(n, p, "\\vec{p}", d0), z3(false, n, d0)];
  const calc: Calc = { rows: lea, okRows: ok, errRow: row, err: kind, value: val, valueTex: "" };
  const s1 = errorRowStep(rng, calc, 3);
  const s2 = fixRowStep({ ok, lea, errRow: row, why: ERR_TEXT[kind], hint: kind === "kreuz" ? "Vergleiche u × w komponentenweise mit der markierten Zeile: Welche Komponente weicht ab?" : "Rechne die markierte Zeile mit der Rechenvorschrift nach: Welche Zahl gehört an die markierten Stellen?" });
  const head = [planeGiven("E", p, u, w), mt(pt("R", R))];
  void paramOf;
  return { intro: [...head, rowsContent(lea)], steps: [s1, s2], context: `fehler3-${kind}` };
}
reg("abstand-pe-fehlersuche", fsLv1, fsLv2, fsLv3);

void Math;
void subV;
