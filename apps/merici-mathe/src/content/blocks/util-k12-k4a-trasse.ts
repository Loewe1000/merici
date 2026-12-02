// Jahrgang 12/13 · Kapitel 4.1 (eA): abschn-ansatz-bedingungen, trasse-verbindung-bestimmen, trasse-sachkontext. Siehe scratchpad q/DESIGN-KAP4.md.

import type { BlockDef, Content, EquationGap, Rng, SketchContent, SketchItem } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import {
  pr, PI, N, W, aligned, blk, byLevel, choiceOf, cl, coin, coordOf, dval, differs, eqText, fm, pick, pm, polyFn, randInt, retry, shuffle, slotMath, step, trasseOk, trassePoly, tx, tp, val, window2,
  type Opt, type Trasse, type TrasseKind, type Poly,
} from "./util-k12-k4a";
import { TG, qpInp, qpTex, qpEval, qpDer, Qn, qVal, qSub, qDiv, qMul, qFrom, type QP, type Q } from "./util-k12-k3c";

export const trasseBlocks: BlockDef[] = [];
const tN = (v: number) => fm(v).replace(/-/g, "−");
const EQ = (answer: string, vars: string[], mistakes: NonNullable<EquationGap["mistakes"]> = [], model = true): EquationGap => ({ gap: "equation", answer, vars, ...(model ? { form: "model" as const } : {}), fraction: true, ...(mistakes.length ? { mistakes } : {}) });

const PROFILES = ["Profil eines Radwegs", "Profil einer Skipiste", "Profil einer Rampe", "Profil einer Bahnstrecke", "Profil einer Wasserrutsche"];

/** Bild: linke und rechte Gerade, Lücke dazwischen */
function trasseCoord(tr: Trasse, shiftRight = 0): Content | null {
  const { L, left, right } = tr;
  const xl = -L, xr = L + shiftRight;
  const dl: [number, number] = [-L - 2, xl], dr: [number, number] = [xr, xr + 2];
  const yl = [val(left, dl[0]), val(left, xl)], yr = [val(right, xr), val(right, dr[1])];
  const ys = [...yl, ...yr];
  const w = window2(dl[0], dr[1], Math.min(...ys), Math.max(...ys), { keepZero: true });
  const c = coordOf(w, { graphs: [{ fn: polyFn(left.map((v) => cl(v, 6))), domain: dl }, { fn: polyFn(right.map((v) => cl(v, 6))), domain: dr }], vlines: [{ x: xl }, { x: xr }], dots: [[xl, yl[1]], [xr, yr[0]]], xLabel: "x in m", yLabel: "y in m" });
  return c as Content;
}

/** Bild zur Aufgabe: beide Geradenstücke, Nahtstellen gestrichelt, Mittelstück k als Kurve; ohne Gitter und ohne Zahlen an
 *  der y-Achse (Werte wie k(1) oder k(−L) sollen nicht ablesbar sein) */
function trasseFull(tr: Trasse): Content | null {
  const c = trasseCoord(tr);
  if (!c || c.t !== "coord") return null;
  // beide Geradenstücke gleich (Graph 1, durchgezogen), nur das Verbindungsstück k orange gestrichelt
  return { ...c, grid: false, yNumbers: false, graphs: [...(c.graphs ?? []).map((g) => ({ ...g, color: "g1" as const })), { fn: polyFn(tr.k.map((v) => cl(v, 9))), domain: [-tr.L, tr.L], label: "k", color: "g2" }] };
}

// ===========================================================================
// 5. abschn-ansatz-bedingungen

const ANSATZ: Record<TrasseKind, { tex: string; letters: string[] }> = {
  g1: { tex: "k(x)=ax^{3}", letters: ["a"] },
  g3: { tex: "k(x)=ax^{3}+bx", letters: ["a", "b"] },
  g4: { tex: "k(x)=ax^{4}+bx^{2}+c", letters: ["a", "b", "c"] },
  g5: { tex: "k(x)=ax^{5}+bx^{3}+cx", letters: ["a", "b", "c"] },
};
const ANSATZ_POOL = ["k(x)=ax^{3}", "k(x)=ax^{3}+bx", "k(x)=ax^{3}+bx^{2}+cx+d", "k(x)=ax^{2}+c", "k(x)=ax^{4}+bx^{2}+c", "k(x)=ax^{5}+bx^{3}+cx", "k(x)=ax^{2}+bx+c"];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const supTxt = (t: string): string => t.replace(/\^\{(\d)\}/g, (_m, d: string) => SUP[Number(d)]);
const optOf = (tex: string): string => `$${tex}$`;
const KIND_WORD: Record<TrasseKind, string> = { g1: "punktsymmetrisch zum Ursprung", g3: "punktsymmetrisch zum Ursprung", g4: "achsensymmetrisch zur y-Achse", g5: "punktsymmetrisch zum Ursprung" };

function ansatzOptions(rng: Rng, kind: TrasseKind): { right: Opt; wrongs: Opt[] } {
  const rightTex = ANSATZ[kind].tex;
  const sym = kind === "g4" ? "achse" : "punkt";
  const info = (tex: string): Opt => {
    const gr = tex.includes("x^{5}") ? 5 : tex.includes("x^{4}") ? 4 : tex.includes("x^{3}") ? 3 : 2;
    const hasEven = /x\^\{2\}|x\^\{4\}|\+c$|\+d$/.test(tex), hasOdd = /x\^\{3\}|x\^\{5\}|bx$|cx$/.test(tex.replace("x^{2}", ""));
    let message = "Die Zahl der Koeffizienten passt nicht zu den Bedingungen oder zur Symmetrie.";
    if (sym === "punkt" && hasEven) message = "Punktsymmetrisch heißt: nur ungerade Exponenten.";
    else if (sym === "achse" && hasOdd) message = "Achsensymmetrisch heißt: nur gerade Exponenten.";
    else if (kind === "g1") message = "Eine Bedingung braucht nur einen Koeffizienten; dieser Ansatz hat mehr oder passt nicht zur Symmetrie.";
    else if (kind === "g3" && gr > 3) message = "Mit zwei Bedingungen genügen zwei Koeffizienten; dieser Ansatz hat mehr.";
    else if (kind === "g3" && gr < 3) message = "Zwei Bedingungen brauchen zwei Koeffizienten; dieser Grad reicht für den Anschluss nicht aus.";
    return { text: optOf(tex), message, why: message, next: "Wie viele Bedingungen gibt es? Welche Exponenten erlaubt die Symmetrie?", short: "Symmetrie und Bedingungen prüfen." };
  };
  const pool = ANSATZ_POOL.filter((t) => t !== rightTex);
  return { right: { text: optOf(rightTex) }, wrongs: shuffle(rng, pool).slice(0, 3).map(info) };
}

function ansatzL(rng: Rng, level: 1 | 2): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const L = pick(rng, [2, 3, 4]);
    let kind: TrasseKind, h: number, m: number;
    if (level === 1) { kind = coin(rng) ? "g1" : "g3"; h = pick(rng, [1, 2, 3, -1, -2, -3]); m = 0; }
    else { kind = pick(rng, ["g3", "g4", "g5", "g4", "g5"] as TrasseKind[]); m = kind === "g3" ? 0 : pick(rng, [0.5, 1, 2]); const n = pick(rng, [1, 2, -1, 0]); h = kind === "g3" ? pick(rng, [1, 2, 3, -1, -2, -3]) : m * L + n; }
    const tr = trassePoly(kind, L, h, m);
    if (!tr || !trasseOk(tr)) return null;
    if (level === 2 && kind !== "g3" && (tr.k.some((c) => Math.abs(c) < 1e-12) && kind !== "g4")) return null;
    const cd = trasseCoord(tr);
    if (!cd) return null;
    const prof = pick(rng, PROFILES);
    const ruck = tr.perSeam === 3;
    const intro: Content = { t: "text", parts: [`${prof} (Maße in m): Links und rechts verläuft es geradlinig. Dazwischen soll die Kurve k die Stücke ${tr.perSeam === 1 ? "ohne Sprung" : ruck ? "ohne Sprung, Knick und Krümmungsruck" : "ohne Sprung und Knick"} verbinden; k ist ${KIND_WORD[kind]}.`] };
    const letters = ANSATZ[kind].letters;
    const steps = [];
    const rightN = tr.perSeam;
    steps.push({ ...step("Wie viele Bedingungen gelten an der rechten Nahtstelle?", [intro, cd, { t: "text", parts: ["Anzahl: ", N(rightN, [pm(2 * rightN, "Die linke Nahtstelle liefert dieselben Gleichungen, weil der Graph symmetrisch ist.", "Du hast beide Nahtstellen gezählt.", "Zähle nur die rechte Nahtstelle." + (ruck ? " Wert, Steigung, Krümmung." : ""), 0, "Nur eine Seite zählen.")])] }],
      ruck ? `Welche Bedingungen verlangt „ohne Sprung, Knick und Krümmungsruck“ bei x = ${tN(L)}?` : rightN === 1 ? `Welche Bedingung verlangt „ohne Sprung“ bei x = ${tN(L)}?` : `Welche Bedingungen verlangen „ohne Sprung und Knick“ bei x = ${tN(L)}?`, `${rightN} Bedingungen`,
      [W("Zählen", ruck ? "Rechts: Wert, Steigung und Krümmung der Geraden müssen mit k übereinstimmen." : rightN === 1 ? "Rechts: Der Wert der Geraden muss mit k übereinstimmen." : "Rechts: Wert und Steigung der Geraden müssen mit k übereinstimmen.", ruck ? `k(${tx(L)}),\\ k'(${tx(L)}),\\ k''(${tx(L)})\\Rightarrow 3` : rightN === 1 ? `k(${tx(L)})\\Rightarrow 1` : `k(${tx(L)}),\\ k'(${tx(L)})\\Rightarrow 2`)]), hintRetry: `„${ruck ? "Ohne Sprung, Knick und Krümmungsruck" : rightN === 1 ? "Ohne Sprung" : "Ohne Sprung und Knick"}“ betrifft ${ruck ? "Wert, Steigung und Krümmung" : rightN === 1 ? "den Funktionswert" : "Wert und Steigung"}. Zähle, wie viele Bedingungen das an der rechten Nahtstelle sind.` });
    const o = ansatzOptions(rng, kind);
    steps.push({ ...step("Welcher Ansatz passt zu den Bedingungen und zur Symmetrie?", [intro, cd, choiceOf(rng, o.right.text, o.wrongs)], kind === "g4" ? `Bei den Nahtstellen x = ±${tN(L)}: Welche Potenzen von x erlaubt „achsensymmetrisch zur y-Achse“?` : `Bei den Nahtstellen x = ±${tN(L)}: Welche Potenzen von x erlaubt „punktsymmetrisch zum Ursprung“?`, "Passend ist " + supTxt(ANSATZ[kind].tex) + ".",
      [W("Ansatz", `Die Zahl der Koeffizienten ist so groß wie die Zahl der Bedingungen an einer Seite (${rightN}); die Symmetrie legt die Exponenten fest.`, ANSATZ[kind].tex)]), hintRetry: `${rightN === 1 ? "Eine Bedingung braucht einen Koeffizienten" : `Die ${rightN} Bedingungen brauchen ${rightN} Koeffizienten`} an einer Nahtstelle. Die Symmetrie lässt ${kind === "g4" ? "nur gerade" : "nur ungerade"} Exponenten zu.` });
    tr.eqs.forEach((e, i) => {
      const eq = eqText(e.cof, e.rhs, letters);
      const nm = e.what === "k" ? "k(x)" : e.what === "k'" ? "k′(x)" : "k″(x)";
      const prev = i > 0 ? eqText(tr.eqs[i - 1].cof, tr.eqs[i - 1].rhs, letters) : null;
      const kd = i === 0 ? "k" : i === 1 ? "k'" : "k''";
      const derivRow = i === 0 ? "" : `${kd}(x)=${PI0(tr, i)}`;
      steps.push({ ...step(`Stelle die Gleichung für ${e.what === "k" ? "den Funktionswert" : e.what === "k'" ? "die Steigung" : "die Krümmung"} an der rechten Nahtstelle x = ${tN(L)} auf.`, [intro, cd, { t: "text", parts: [`${nm} bei x = ${tN(L)}: `, EQ(eq.inp, letters, prev ? [{ equation: prev.inp, message: i === 1 ? "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung." : "Das ist eine frühere Bedingung. Hier ist die Krümmung gesucht.", why: "Für diese Bedingung muss eine Ableitung mehr gebildet werden.", next: "Leite den Ansatz noch einmal ab und setze x = " + tx(L) + " ein.", short: "Eine Ableitung mehr." }] : [])] }],
        i === 0 ? `Setze x = ${tN(L)} in den Ansatz ein; rechts ist der Wert der Geraden vorgegeben.` : i === 1 ? `Leite den Ansatz ab und setze x = ${tN(L)} ein; rechts ist die Steigung vorgegeben.` : `Leite den Ansatz zweimal ab und setze x = ${tN(L)} ein; rechts ist die Krümmung 0.`, eq.inp.replace("=", " = "),
        [W(i === 0 ? "Funktionswert" : i === 1 ? "Steigung" : "Krümmung", `Bedingung an der Stelle x = ${tN(L)} (x, k(x) in m).`, (derivRow ? `${derivRow}\\Rightarrow ` : "") + `${kd}(${tx(L)})=${eq.tex}`)]), hintRetry: i === 0 ? `Der Ansatz ist $${ANSATZ[kind].tex}$. Setze x = ${tN(L)} ein.` : `Die ${i === 1 ? "erste" : "zweite"} Ableitung ist $${PI0(tr, i)}$. Setze x = ${tN(L)} ein.` });
    });
    if (kind === "g1" || (level === 2 && kind === "g3")) {
      const cofL = tr.exps.map((e, i) => (-L) ** e * 1 * (i === i ? 1 : 1));
      const eqL = eqText(cofL.map((c, i) => (tr.exps[i] === 1 || tr.exps[i] === 3 ? c : c)), -tr.eqs[0].rhs, letters);
      steps.push({ ...step(`Stelle die Gleichung für den Funktionswert an der linken Nahtstelle x = ${tN(-L)} auf.`, [intro, cd, { t: "text", parts: [`k(x) bei x = ${tN(-L)}: `, EQ(eqL.inp, letters, [{ equation: eqText(tr.eqs[0].cof, tr.eqs[0].rhs, letters).inp, message: "Das ist die Gleichung der rechten Nahtstelle. Links liegt die Gerade auf der anderen Höhe.", why: "Du hast die rechte Nahtstelle eingesetzt.", next: `Setze x = ${tx(-L)} ein.`, short: "Linke Seite." }])] }],
        `Setze x = ${tN(-L)} ein; punktsymmetrisch heißt: Der Wert links ist der gespiegelte Wert rechts.`, eqL.inp.replace("=", " = "), [W("Funktionswert links", `Bedingung an der Stelle x = ${tN(-L)} (x, k(x) in m).`, `k(${tx(-L)})=${eqL.tex}`)]), hintRetry: `Bei x = ${tN(-L)} wechseln die ungeraden Potenzen das Vorzeichen. Setze die Stelle in $${ANSATZ[kind].tex}$ ein.` });
    }
    if (level === 1) return { steps: steps.slice(0, 4), context: `an1 ${kind}` };
    return { steps, context: `an2 ${kind}` };
  });
}
/** k′ bzw. k″ des Ansatzes als TeX (allgemein, mit a, b, c) */
function PI0(tr: Trasse, ord: number): string {
  const L = tr.exps.map((e, i) => ({ e, c: ["a", "b", "c"][i] }));
  const parts = L.map(({ e, c }) => {
    let coef = 1, ex = e;
    for (let k = 0; k < ord; k++) { coef *= ex; ex -= 1; }
    if (coef === 0) return "";
    const cs = coef === 1 ? "" : String(coef);
    return `${cs}${c}${ex === 0 ? "" : ex === 1 ? "x" : `x^{${ex}}`}`;
  }).filter(Boolean);
  return parts.join("+").replace(/\+-/g, "-");
}

function ansatzL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const L = pick(rng, [3, 4]);
    const y0 = pick(rng, [0, 1, 2, -1]);
    const ml = pick(rng, [0, 0, 1, -1]);
    const mr = pick(rng, [0.5, 1, 2, 0]);
    const yR = y0 + pick(rng, [2, 3, 4, 5]);
    // kubisches Mittelstück: c = ml, d = y0; a, b aus den Randbedingungen bei L
    const r1 = yR - y0 - ml * L, r2 = mr - ml;
    const b = (3 * r1 / L - r2) / L, a = (r2 - 2 * L * b) / (3 * L * L);
    if (Math.abs(a) < 1e-9) return null;
    const k: Poly = [y0, ml, b, a];
    if (Math.abs(b * 24 - Math.round(b * 24)) > 1e-6 && false) return null;
    const left: Poly = [y0, ml], right: Poly = [yR - mr * L, mr];
    const w = window2(-2, L + 2, Math.min(val(left, -2), y0, yR, val(right, L + 2)), Math.max(val(left, -2), y0, yR, val(right, L + 2)), { keepZero: true });
    const cd = coordOf(w, { graphs: [{ fn: polyFn(left), domain: [-2, 0] }, { fn: polyFn(right.map((v) => cl(v, 6))), domain: [L, L + 2] }], vlines: [{ x: 0 }, { x: L }], dots: [[0, y0], [L, yR]], xLabel: "x in m", yLabel: "y in m" }) as Content;
    void k;
    const prof = pick(rng, PROFILES);
    const intro: Content = { t: "text", parts: [`${prof} (Maße in m): Links von x = 0 und rechts von x = ${tN(L)} verläuft es geradlinig. Dazwischen soll die Kurve k die Stücke ohne Sprung und Knick verbinden. Es gibt keine Symmetrie.`] };
    const wrongG = (g: number): Opt => ({ text: `Grad ${g}`, message: g < 3 ? "Vier Bedingungen brauchen vier Koeffizienten; dieser Grad hat zu wenige." : "Dieser Ansatz hat mehr Koeffizienten als Bedingungen.", why: g < 3 ? "Vier Bedingungen brauchen vier Koeffizienten; dieser Grad hat zu wenige." : "Dieser Ansatz hat mehr Koeffizienten als Bedingungen.", next: "Zahl der Bedingungen = Zahl der Koeffizienten.", short: "Bedingungen zählen." });
    const s1 = { ...step("Wie viele Bedingungen gibt es insgesamt?", [intro, cd, { t: "text", parts: ["Anzahl: ", N(4, [pm(2, "An jeder der zwei Nahtstellen gibt es zwei Bedingungen.", "Du hast nur eine Nahtstelle gezählt.", "Zähle beide Nahtstellen: Wert und Steigung.", 0, "Beide Nähte zählen."), pm(6, "Eine Krümmungsbedingung ist hier nicht verlangt.", "Du hast die Krümmung mitgezählt.", "Gefordert sind nur kein Sprung und kein Knick.", 0, "Keine Krümmung.")])] }],
      `An den Nahtstellen x = 0 und x = ${tN(L)} soll k ohne Sprung und ohne Knick anschließen.`, "4 Bedingungen", [W("Zählen", "Zwei Nahtstellen mit je zwei Bedingungen.", "2\\cdot 2=4")]), hintRetry: `An x = 0 und x = ${tN(L)} gelten je zwei Bedingungen: Wert und Steigung. Zähle beide Nahtstellen.` };
    const s2 = { ...step("Welchen Grad muss das Mittelstück mindestens haben?", [intro, cd, choiceOf(rng, "Grad 3", [wrongG(2), wrongG(4), wrongG(5)])], `An x = 0 und x = ${tN(L)} gelten je zwei Bedingungen: Welcher Grad deckt so viele Koeffizienten?`, "Grad 3: k(x) = ax³ + bx² + cx + d.", [W("Ansatz", "Ein Polynom dritten Grades hat vier Koeffizienten.", "k(x)=ax^{3}+bx^{2}+cx+d")]), hintRetry: `Vier Bedingungen brauchen vier Koeffizienten. Welcher Grad hat vier Koeffizienten?` };
    const e = (cof: number[], rhs: number) => eqText(cof, rhs, ["a", "b", "c", "d"]);
    const q1 = e([0, 0, 0, 1], y0), q2 = e([0, 0, 1, 0], ml), q3 = e([L ** 3, L ** 2, L, 1], yR), q4 = e([3 * L * L, 2 * L, 1, 0], mr);
    const gEq = (q: { tex: string; inp: string }, text: string, hint: string, wrong: { inp: string; msg: string }[] = [], model = true, work = hint) =>
      step(text, [intro, cd, { t: "text", parts: ["Gleichung: ", EQ(q.inp, ["a", "b", "c", "d"], wrong.map((w) => ({ equation: w.inp, message: w.msg, why: "Diese Gleichung gehört zu einer anderen Bedingung.", next: "Prüfe, ob Wert oder Steigung gemeint ist.", short: "Andere Bedingung." })), model)] }], hint, q.inp.replace("=", " = "), [W("Bedingung", work, q.tex)]);
    const s3 = { ...gEq(q1, "Stelle die Gleichung für den Funktionswert an der linken Nahtstelle x = 0 auf.", "Setze x = 0 in den Ansatz ein: Welcher Summand bleibt übrig?", [], false, "k(0) ist der Wert der linken Geraden bei x = 0; k(0) = d."), hintRetry: `Bei x = 0 fallen alle Terme mit x weg. Übrig bleibt der konstante Summand d.` };
    const s3b = { ...gEq(q2, "Stelle die Gleichung für die Steigung an der linken Nahtstelle x = 0 auf.", "Leite k ab und setze x = 0 ein: Welcher Koeffizient steht dort als Steigung?", [{ inp: q1.inp, msg: "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung." }], false, "k′(0) = c ist die Steigung der linken Geraden."), hintRetry: `Die Ableitung ist k′(x) = 3ax² + 2bx + c. Bei x = 0 bleibt c.` };
    const s4 = { ...gEq(q3, `Stelle die Gleichung für den Funktionswert an der rechten Nahtstelle x = ${tN(L)} auf.`, `Setze x = ${tN(L)} in den Ansatz ein; rechts ist der Wert der rechten Geraden vorgegeben.`, [], true, `k(${tx(L)}) ist der Wert der rechten Geraden bei x = ${tN(L)}.`), hintRetry: `Der Ansatz ist k(x) = ax³+bx²+cx+d. Setze x = ${tN(L)} ein und setze gleich ${tx(yR)}.` };
    const s5 = { ...gEq(q4, `Stelle die Gleichung für die Steigung an der rechten Nahtstelle x = ${tN(L)} auf.`, `Leite k ab und setze x = ${tN(L)} ein; rechts steht die Steigung der Geraden.`, [{ inp: q3.inp, msg: "Das ist die Bedingung für den Funktionswert. Jetzt die Steigung." }], true, "Leite k ab und setze die Stelle ein; die Steigung der rechten Geraden steht rechts."), hintRetry: `Die Ableitung ist k′(x) = 3ax² + 2bx + c. Setze x = ${tN(L)} ein; rechts steht ${tx(mr)}.` };
    const s6 = { ...step("Wie viele Bedingungen sind es, wenn der Übergang zusätzlich ruckfrei sein soll?", [intro, cd, { t: "text", parts: ["Anzahl: ", N(6, [pm(4, "Für ruckfrei kommt an jeder Nahtstelle die Krümmung dazu.", "Du hast die alten vier Bedingungen genommen.", "Je Nahtstelle: Wert, Steigung, Krümmung.", 0, "Krümmung fehlt.")])] }], `Ruckfrei kommt an x = 0 und x = ${tN(L)} je eine Bedingung hinzu.`, "6 Bedingungen", [W("Zählen", "Zwei Nahtstellen mit je drei Bedingungen.", "2\\cdot 3=6")]), hintRetry: `Ruckfrei kommt an jeder Nahtstelle die Krümmung als dritte Bedingung dazu. Zähle sie an beiden Nahtstellen.` };
    const s7 = { ...step("Welchen Grad braucht das Mittelstück dann?", [intro, cd, choiceOf(rng, "Grad 5", [wrongG(3), wrongG(4), wrongG(6)])], `Ruckfrei kommt an x = 0 und x = ${tN(L)} je eine Bedingung hinzu: Welcher Grad deckt die Koeffizienten?`, "Grad 5.", [W("Ansatz", "Ein Polynom fünften Grades hat sechs Koeffizienten.", "k(x)=ax^{5}+bx^{4}+cx^{3}+dx^{2}+ex+f")]), hintRetry: `Sechs Bedingungen brauchen sechs Koeffizienten. Welcher Grad hat sechs Koeffizienten?` };
    if (coin(rng)) {
      const parts0 = (intro as { t: "text"; parts: string[] }).parts[0];
      const introR: Content = { t: "text", parts: [parts0.replace("ohne Sprung und Knick", "ohne Sprung, Knick und Krümmungsruck")] };
      const rep = (st: ReturnType<typeof step>): ReturnType<typeof step> => ({ ...st, content: st.content.map((c) => (c === intro ? introR : c)) });
      const r1 = { ...rep(step("Wie viele Bedingungen gibt es insgesamt?", [intro, cd, { t: "text", parts: ["Anzahl: ", N(6, [pm(4, "Für ruckfrei kommt an jeder Nahtstelle die Krümmung dazu.", "Du hast nur Wert und Steigung gezählt.", "Je Nahtstelle: Wert, Steigung, Krümmung.", 0, "Krümmung fehlt.")])] }], `An x = 0 und x = ${tN(L)} soll k ohne Sprung, Knick und Krümmungsruck anschließen.`, "6 Bedingungen", [W("Zählen", "Zwei Nahtstellen mit je drei Bedingungen.", "2\\cdot 3=6")])), hintRetry: `Ruckfrei kommt an jeder Nahtstelle die Krümmung als dritte Bedingung dazu. Zähle sie an beiden Nahtstellen.` };
      const r2 = { ...rep(step("Welchen Grad braucht das Mittelstück mindestens?", [intro, cd, choiceOf(rng, "Grad 5", [wrongG(3), wrongG(4), wrongG(6)])], `Je Nahtstelle drei Bedingungen an x = 0 und x = ${tN(L)}: Welcher Grad deckt so viele Koeffizienten?`, "Grad 5.", [W("Ansatz", "Ein Polynom fünften Grades hat sechs Koeffizienten.", "k(x)=ax^{5}+bx^{4}+cx^{3}+dx^{2}+ex+f")])), hintRetry: `Sechs Bedingungen brauchen sechs Koeffizienten. Welcher Grad hat sechs Koeffizienten?` };
      const eqR = (q: { tex: string; inp: string }, text: string, hint: string, work = hint) => rep(step(text, [intro, cd, { t: "text", parts: ["Gleichung: ", EQ(q.inp, ["a", "b", "c", "d"], [], false)] }], hint, q.inp.replace("=", " = "), [W("Bedingung", work, q.tex)]));
      const r3 = { ...eqR(eqText([0, 0, 0, 2], 0, ["a", "b", "c", "d"]), "Stelle die Gleichung für die Krümmung an der linken Nahtstelle x = 0 auf (Ansatz ax⁵ + bx⁴ + cx³ + dx² + ex + f).", "Welche Krümmung hat die linke Gerade bei x = 0, und welcher Term von k″ liefert sie?", "Die linke Gerade hat die Krümmung 0; k″(0) = 2d."), hintRetry: `Bilde k″(x) = 20ax³ + 12bx² + 6cx + 2d. Bei x = 0 bleibt davon nur 2d übrig.` };
      const r4 = { ...eqR(eqText([20 * L ** 3, 12 * L * L, 6 * L, 2], 0, ["a", "b", "c", "d"]), `Stelle die Gleichung für die Krümmung an der rechten Nahtstelle x = ${tN(L)} auf (Ansatz ax⁵ + bx⁴ + cx³ + dx² + ex + f).`, `Welche Krümmung hat die rechte Gerade bei x = ${tN(L)}, und was ergibt k″ dort?`, "Zweimal ableiten und die Stelle einsetzen; die rechte Gerade hat die Krümmung 0."), hintRetry: `Setze x = ${tN(L)} in k″(x) = 20ax³ + 12bx² + 6cx + 2d ein. Die rechte Gerade ist gerade, ihre Krümmung kennst du.` };
      const r5 = { ...rep(step("Wie viele Bedingungen wären es ohne die Krümmungsbedingungen (nur stetig und knickfrei)?", [intro, cd, { t: "text", parts: ["Anzahl: ", N(4, [pm(2, "An jeder der zwei Nahtstellen gibt es zwei Bedingungen.", "Du hast nur eine Nahtstelle gezählt.", "Zähle beide Nahtstellen: Wert und Steigung.", 0, "Beide Nähte.")])] }], `Ohne Krümmung bleiben bei x = 0 und x = ${tN(L)} nur Wert und Steigung übrig.`, "4 Bedingungen", [W("Zählen", "Zwei Nahtstellen mit je zwei Bedingungen.", "2\\cdot 2=4")])), hintRetry: `An einer Nahtstelle sind das Wert und Steigung, also zwei Bedingungen. Zähle sie an beiden Nahtstellen.` };
      const cnt = (text: string, ans: number, hint: string, work = hint) => rep(step(text, [intro, cd, { t: "text", parts: ["Anzahl: ", N(ans)] }], hint, `${ans}`, [W("Zählen", work, `${ans}`)]));
      const rA = { ...cnt("Wie viele Bedingungen betreffen den Funktionswert?", 2, `Welche Bedingungen an x = 0 und x = ${tN(L)} setzen nur $k$ gleich, ohne Ableitung? Wie viele sind es?`, "Je Nahtstelle eine."), hintRetry: `An einer Nahtstelle setzt nur $k(0)=g(0)$ gleich, ohne Ableitung. Zähle diese Bedingung an beiden Nahtstellen.` };
      const rB = { ...cnt("Wie viele Bedingungen betreffen die Steigung?", 2, `Welche Bedingungen an x = 0 und x = ${tN(L)} enthalten $k'$? Wie viele sind es?`, "Je Nahtstelle eine."), hintRetry: `An einer Nahtstelle steht $k'$ in der Bedingung zur Steigung der Geraden. Zähle sie an beiden Nahtstellen.` };
      const r6 = { ...rep(step("Welchen Grad hätte das Mittelstück ohne die Krümmungsbedingungen mindestens?", [intro, cd, choiceOf(rng, "Grad 3", [wrongG(2), wrongG(4), wrongG(5)])], `Ohne Krümmung bleiben bei x = 0 und x = ${tN(L)} je zwei Bedingungen: Wie viele Koeffizienten braucht der Ansatz dann?`, "Grad 3.", [W("Ansatz", "Ein Polynom dritten Grades hat vier Koeffizienten.", "k(x)=ax^{3}+bx^{2}+cx+d")])), hintRetry: `Vier Bedingungen brauchen vier Koeffizienten. Welcher Grad hat vier Koeffizienten?` };
      return { steps: [r1, r2, rA, rB, r3, r4, r5, r6], context: "an3b" };
    }
    return { steps: [s1, s2, s3, s3b, s4, s5, s6, s7], context: "an3" };
  });
}
trasseBlocks.push(blk("abschn-ansatz-bedingungen", byLevel((_l, r) => ansatzL(r, 1), (_l, r) => ansatzL(r, 2), (_l, r) => ansatzL3(r))));

// ===========================================================================
// 6. trasse-verbindung-bestimmen

function eqRowsTex(tr: Trasse, letters: string[]): string {
  return aligned(tr.eqs.map((e) => { const q = eqText(e.cof, e.rhs, letters); return q.tex.replace("=", "&="); }));
}
/** Dezimalzahl oder Bruch fürs Term-Feld (Nenner 2..64 bevorzugt, wenn kein Dezimalbruch mit ≤ 2 Stellen) */
const fracInp = (v: number): string => {
  if (Math.abs(v * 100 - Math.round(v * 100)) < 1e-9) return String(cl(v, 9));
  for (let d = 2; d <= 20000; d++) if (Math.abs(Math.round(v * d) / d - v) < 2e-12) return `${Math.round(v * d)}/${d}`;
  return String(cl(v, 9));
};
const KEYS = { fraction: true, powers: true };
const cf = (c: number): string => (c === 1 ? "" : c === -1 ? "-" : tx(c));
const fracText = (v: number): string => fracInp(v).replace(/-/g, "−");

function vL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const L = pick(rng, [1, 2]);
    const h = L === 1 ? pick(rng, [1, 2, 3, 4, -1, -2, -3]) : pick(rng, [1, 2, 4, -1, -2, -4]);
    const tr = trassePoly("g3", L, h, 0);
    if (!tr || !trasseOk(tr)) return null;
    const a = tr.k[3], b = tr.k[1];
    const cd = trasseCoord(tr);
    if (!cd) return null;
    const prof = pick(rng, PROFILES);
    const intro: Content = { t: "text", parts: [`${prof} (Maße in m): Die Verbindung k hat den Ansatz k(x) = ax³ + bx. An der rechten Nahtstelle x = ${tN(L)} gelten diese Gleichungen:`] };
    const eqs = { t: "math", tex: eqRowsTex(tr, ["a", "b"]), align: "left" } as Content;
    const mkT = (ans: number, mist: { term: string; message: string }[], vars = ["x"]) => TG(fracInp(ans), vars, mist.map((m) => ({ ...m, why: "Beim Auflösen ist ein Fehler passiert.", next: "Rechne die Probe mit beiden Gleichungen.", row: 0, short: "Nachrechnen." })), KEYS);
    const full = trasseFull(tr);
    const s1 = { ...step("Bestimme a (Gib den Wert als Bruch oder Dezimalzahl an).", [intro, ...(full ? [keyless(full)] : []), eqs, { t: "text", parts: ["a = ", mkT(a, [{ term: fracInp(-a), message: "Prüfe das Vorzeichen." }])] }],
      L === 1 ? `Bei x = ${tN(L)}: Wie fällt b aus den beiden Gleichungen heraus, erste minus zweite?` : `Bei x = ${tN(L)}: Wie fällt b heraus, wenn du die zweite Gleichung mit ${tx(L)} malnimmst?`, `a = ${fracText(a)}`,
      [W("Eliminieren", L === 1 ? "Erste Gleichung minus zweite Gleichung: b fällt weg." : `Zweite Gleichung mal ${tx(L)}, dann von der ersten abziehen: b fällt weg.`, aligned(L === 1 ? [`a+b&=${tx(h)}`, `3a+b&=0`, `-2a&=${tx(h)}`, `a&=${fracTex(a)}`] : [`${cf(L ** 3)}a+${cf(L)}b&=${tx(h)}`, `${cf(3 * L * L)}a+b&=0\\quad\\left|\\cdot ${tx(L)}\\right.`, `${cf(3 * L ** 3)}a+${cf(L)}b&=0`, `${cf(-2 * L ** 3)}a&=${tx(h)}`, `a&=${a === 0 ? "0" : fracTex(a)}`]))]), hintRetry: `Aus ${tx(3 * L * L)}a + b = 0 folgt b = −${tx(3 * L * L)}a. Setze das in die erste Gleichung ein.` };
    const s2 = { ...step("Bestimme b.", [intro, eqs, { t: "text", parts: ["b = ", mkT(b, [{ term: fracInp(-b), message: "Prüfe das Vorzeichen." }])] }], `Setze dein a in die Gleichung mit der Steigung bei x = ${tN(L)} ein.`, `b = ${tN(b)}`,
      [W("Einsetzen", "a in die zweite Gleichung einsetzen.", `b=-${tx(3 * L * L)}\\cdot ${a < 0 ? `\\left(${fracTex(a)}\\right)` : fracTex(a)}=${fracTex(b)}`)]), hintRetry: `In ${tx(3 * L * L)}a + b = 0 kennst du a bereits. Löse die Gleichung nach b auf.` };
    const s3 = { ...step("Gib die Funktionsgleichung der Verbindung an.", [intro, { t: "text", parts: ["k(x) = ", TG(`${fracInp(a)}${fracInp(a).includes("/") ? "*" : ""}x^3${b < 0 ? "" : "+"}${fracInp(b)}${fracInp(b).includes("/") ? "*" : ""}x`, ["x"], [{ term: PI([0, a, 0, b]).replace("*", ""), message: "Die Koeffizienten stehen bei den falschen Potenzen: a gehört zu x³, b zu x.", why: "a und b sind vertauscht.", next: "Der Ansatz ist k(x) = ax³ + bx.", row: 0, short: "a bei x³." }], KEYS)] }],
      `Setze a und b in den Ansatz k(x) = ax³ + bx ein; k gilt von x = −${tN(L)} bis ${tN(L)}.`, `k(x) = ${fracText(a)}${fracText(a).includes("/") ? " · " : ""}x³${b < 0 ? "" : " + "}${fracText(b)}${fracText(b).includes("/") ? " · " : ""}x`, [W("Einsetzen", "a und b in den Ansatz einsetzen.", `k(x)=${fracTex(a)}x^{3}${b < 0 ? "" : "+"}${fracTex(b)}x\\;(x,k(x)\\text{ in m})`)]), hintRetry: `Der Ansatz ist k(x) = ax³ + bx. Setze dein a vor x³ und dein b vor x, mit den Vorzeichen.` };
    const s4 = { ...step("Probe: Berechne k an der linken Nahtstelle.", [intro, slotMath(`k\\left(${tx(-L)}\\right)=\\slot{0}`, [N(-h, [pm(h, "Links liegt die Gerade auf der anderen Höhe: Die Funktion ist punktsymmetrisch.", "Du hast das Vorzeichen des Funktionswerts nicht gewechselt.", "Setze −" + tx(L) + " in k ein; ungerade Potenzen wechseln das Vorzeichen.", 0, "Vorzeichen.")])])],
      `Setze x = ${tN(-L)} in k ein und vergleiche mit der linken Geraden.`, `k(${tN(-L)}) = ${tN(-h)}`, [W("Probe", "Die linke Nahtstelle in k einsetzen (x, k(x) in m).", `k\\left(${tx(-L)}\\right)=${a === 1 ? "" : a === -1 ? "-" : `${fracTex(a)}\\cdot `}${tp(-L)}^{3}${b < 0 ? "-" : "+"}${pr(fracTex(Math.abs(b)), -L)}=${tx(-h)}`)]), hintRetry: `Setze x = −${tN(L)} in k(x) = ax³ + bx ein: Beide Potenzen sind ungerade. Welches Vorzeichen bekommt k(−${tN(L)})?` };
    return { steps: [s1, s2, s3, s4], context: "v1" };
  });
}
const fracTex = (v: number): string => {
  if (Math.abs(v * 100 - Math.round(v * 100)) < 1e-9) return tx(v);
  for (let d = 2; d <= 20000; d++) if (Math.abs(Math.round(v * d) / d - v) < 2e-12) return `${Math.round(v * d) < 0 ? "-" : ""}\\frac{${Math.abs(Math.round(v * d))}}{${d}}`;
  return tx(v);
};

function vL23(rng: Rng, level: 2 | 3): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const L = pick(rng, [2, 3, 4]);
    const m = pick(rng, [0.5, 1, 2]);
    const kind: TrasseKind = level === 2 ? "g4" : "g5";
    const n = level === 2 ? pick(rng, [1, 2, -1, 3]) : pick(rng, [1, 2, 3, -1, -2, -3, -1, -2]);
    const h = m * L + n;
    const tr = trassePoly(kind, L, h, m);
    if (!tr || !trasseOk(tr)) return null;
    const cs = kind === "g4" ? [tr.k[4], tr.k[2], tr.k[0]] : [tr.k[5], tr.k[3], tr.k[1]];
    if (cs.some((c) => Math.abs(c) < 1e-9)) return null;
    const cd = trasseCoord(tr);
    if (!cd) return null;
    const prof = pick(rng, PROFILES);
    const letters = ["a", "b", "c"];
    const intro: Content = { t: "text", parts: [`${prof} (Maße in m): Die Verbindung k hat den Ansatz ${supTxt(ANSATZ[kind].tex).replace("k(x)=", "k(x) = ")} und schließt ohne Sprung, Knick und Krümmungsruck an. An der rechten Nahtstelle x = ${tN(L)} gelten diese Gleichungen:`] };
    const eqs = { t: "math", tex: eqRowsTex(tr, letters), align: "left" } as Content;
    const cofName = kind === "g4" ? ["x⁴-Koeffizient", "x²-Koeffizient", "konstantes Glied"] : ["x⁵-Koeffizient", "x³-Koeffizient", "x-Koeffizient"];
    const gaps = cs.map((c, i) => {
      const j = (i + 1) % 3;
      const cands: (ReturnType<typeof pm> | null)[] = [
        pm(-c, "Prüfe das Vorzeichen.", `${letters[i]} ist der ${cofName[i]}: Beim Lösen des Systems wurde das Vorzeichen nicht übernommen.`, `Setze ${letters[i]} mit dem richtigen Vorzeichen in alle drei Gleichungen ein.`, 0, "Vorzeichen."),
        differs(cs[j], c) ? pm(cs[j], `Das ist der Wert von ${letters[j]}.`, `${letters[i]} und ${letters[j]} sind vertauscht: Der ${cofName[i]} gehört zu ${letters[i]}.`, "Ordne die drei Werte den Buchstaben in der Reihenfolge der Gleichungen zu.", 0, "Vertauscht.") : null,
      ];
      const seen = new Set<number>();
      return N(c, cands.filter((m): m is ReturnType<typeof pm> => !!m && differs(m.value, c) && !seen.has(m.value) && !!seen.add(m.value)), { relTolerance: 0.01, paste: true, role: letters[i] });
    });
    const full = level === 2 ? trasseFull(tr) : null;
    const s1 = { ...step("Löse das Gleichungssystem und trage die Koeffizienten ein. Mindestens vier gültige Ziffern.", [intro, ...(full ? [keyless(full)] : []), eqs, slotMath("a=\\slot{0},\\qquad b=\\slot{1},\\qquad c=\\slot{2}", gaps)],
      (level === 2 ? `Bei x = ${tN(L)} steht in keiner Gleichung nur eine Unbekannte. Welche beiden Gleichungen kommen ohne c aus?` : `Bei x = ${tN(L)} steht in keiner Gleichung nur eine Unbekannte. In $${eqText(tr.eqs[2].cof, tr.eqs[2].rhs, letters).tex}$ fehlt c: Was sagt sie über b und a?`), `a = ${fracText(cs[0])}; b = ${fracText(cs[1])}; c = ${fracText(cs[2])}`,
      [W("Lösen", "Das Gleichungssystem hat genau eine Lösung (x, k(x) in m).", aligned(letters.map((l, i) => `${l}&=${fracTex(cs[i])}\\approx ${tx(cl(cs[i], 5))}`)))],
      undefined), hintRetry: level === 2 ? `Die Gleichung für k″ enthält kein c. Nutze sie zusammen mit der für k′, um a und b zu bestimmen.` : `Die Gleichung für k″ enthält kein c. Löse die für k′ nach c auf und setze das in die Gleichung für k ein.` };
    s1.paste = true;
    const x1 = 1;
    const kv = val(tr.k, x1);
    if (level === 2) {
      const s2 = { ...step(`Probe: Wie groß ist k(${x1}) mit deinen Koeffizienten? Runde auf Hundertstel.`, [intro, slotMath(`k\\left(${x1}\\right)=\\slot{0}`, [N(kv, [], { relTolerance: 0.02, unit: "m" })])],
        "Setze x = 1 in den Ansatz mit deinen Koeffizienten ein.", `k(1) ≈ ${tN(cl(kv, 2))}`, [W("Probe", "Mit den Koeffizienten aus Schritt 1 (x, k(x) in m).", `k\\left(1\\right)=${tx(cl(cs[0], 5))}+${tp(cl(cs[1], 5))}+${tp(cl(cs[2], 5))}\\approx ${tx(cl(kv, 2))}\\;(\\text{in m})`)]), hintRetry: `Mit x = 1 werden alle Potenzen 1: k(1) ist die Summe deiner drei Koeffizienten.` };
      return { steps: [s1, s2], context: `v2 ${kind}` };
    }
    // Stufe 3: Extremstellen? k' > 0 auf [−L; L]?
    let minD = Infinity;
    const dk = (x: number) => dval(tr.k, x, 1);
    for (let i = 0; i <= 400; i++) minD = Math.min(minD, dk(-L + (2 * L * i) / 400));
    if (Math.abs(minD) < 0.05) return null;
    const wantYes = rng() < 0.5;
    if ((minD > 0) !== wantYes) return null;
    const x0 = 0;
    const s2 = { ...step("Probe: Wie groß ist k(1) mit deinen Koeffizienten? Runde auf Hundertstel.", [intro, slotMath("k\\left(1\\right)=\\slot{0}", [N(kv, [], { relTolerance: 0.02, unit: "m" })])], "Setze x = 1 in den Ansatz mit deinen Koeffizienten ein.", `k(1) ≈ ${tN(cl(kv, 2))}`,
      [W("Probe", "Mit den Koeffizienten aus Schritt 1 (x, k(x) in m).", `k\\left(1\\right)=${tx(cl(cs[0], 5))}+${tp(cl(cs[1], 5))}+${tp(cl(cs[2], 5))}\\approx ${tx(cl(kv, 2))}\\;(\\text{in m})`)]), hintRetry: `Mit x = 1 werden alle Potenzen 1: k(1) ist die Summe deiner drei Koeffizienten.` };
    const O = ["ja", "nein"];
    const order = shuffle(rng, [0, 1]);
    const s3 = { ...step("Hat das Mittelstück keine Extrempunkte (k′ > 0 für alle x zwischen den Nahtstellen)?", [intro, cd, { t: "choice", options: order.map((i) => O[i]), answer: [order.indexOf(wantYes ? 0 : 1)] }],
      `Wechselt k′ zwischen x = −${tN(L)} und x = ${tN(L)} das Vorzeichen?`, wantYes ? "ja" : "nein",
      [W("k′ prüfen", wantYes ? `k′ bleibt zwischen den Nahtstellen positiv (kleinster Wert etwa ${tN(cl(minD, 2))}).` : `k′ wird zwischen den Nahtstellen negativ (kleinster Wert etwa ${tN(cl(minD, 2))}): Es gibt Extrempunkte.`, `\\min k'\\approx ${tx(cl(minD, 2))}${wantYes ? ">0" : "<0"}`)]), hintRetry: `An beiden Nahtstellen ist k′ gleich der Steigung der Geraden und damit positiv. Prüfe, ob k′ dazwischen irgendwo 0 wird.` };
    void x0;
    return { steps: [s1, s2, s3], context: `v3 ${kind}` };
  });
}
trasseBlocks.push(blk("trasse-verbindung-bestimmen", byLevel((_l, r) => vL1(r), (_l, r) => vL23(r, 2), (_l, r) => vL23(r, 3))));

// ===========================================================================
// 7. trasse-sachkontext: S-Rampe k(x) = (3H/d²)x² − (2H/d³)x³ auf [0; d]

interface RampDef { name: string; ds: number[]; Hs: number[]; obst?: { art: string; vehicle: string; hvs: number[] } }
interface Ramp { name: string; d: number; H: number; obst?: { art: string; vehicle: string; hv: number } }
const RAMPS: RampDef[] = [
  { name: "Skaterrampe", ds: [4, 5, 6, 8], Hs: [0.8, 1, 1.2, 1.5] },
  { name: "Ausfahrt einer Tiefgarage", ds: [20, 24], Hs: [2, 2.4, 2.5, 3], obst: { art: "ein Rohr", vehicle: "Das Fahrzeug", hvs: [1.6, 1.8, 2] } },
  { name: "Verladerampe", ds: [5, 8, 10], Hs: [1, 1.2, 1.5], obst: { art: "ein Träger", vehicle: "Der Transporter", hvs: [2, 2.2, 2.4] } },
  { name: "Wasserrutsche", ds: [6, 8, 10], Hs: [1, 1.5, 2] },
  { name: "Radbrücke", ds: [16, 20], Hs: [1.5, 2, 2.5, 3] },
  { name: "Werkstattzufahrt", ds: [10, 12], Hs: [1, 1.5, 1.8], obst: { art: "ein Balken", vehicle: "Der Lieferwagen", hvs: [1.8, 2, 2.2] } },
];
const pickRamp = (rng: Rng, needObst: boolean, ok: (r: Ramp) => boolean = () => true): Ramp => retry(() => {
  const def = pick(rng, RAMPS.filter((x) => !needObst || x.obst));
  const d = pick(rng, def.ds), H = pick(rng, def.Hs);
  const slope = (3 * H) / (2 * d);
  if (slope < 0.08 || slope > 0.4) return null;
  const r: Ramp = { name: def.name, d, H, ...(def.obst ? { obst: { art: def.obst.art, vehicle: def.obst.vehicle, hv: pick(rng, def.obst.hvs) } } : {}) };
  return ok(r) ? r : null;
});
function rampK(r: Ramp): QP {
  const H = qFrom(r.H), d = Qn(r.d);
  const c2 = qDiv(qMul(Qn(3), H), qMul(d, d)), c3 = qDiv(qMul(Qn(-2), H), qMul(qMul(d, d), d));
  return [Qn(0), Qn(0), c2, c3];
}
const dec2 = (v: number): boolean => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
const kAt = (k: QP, x: number): number => cl(qVal(qpEval(k, Qn(x))), 9);
const dAt = (k: QP, x: number): number => cl(qVal(qpEval(qpDer(k), Qn(x))), 9);
const UNIT = "\\;(\\text{in m})";

/** Lösungsweg-Bild: Rampe als Graph, Tangente an der Stelle xt mit Steigungsdreieck (Δx, Δy) */
function rampTangentCoord(r: Ramp, k: QP, xt: number): Content {
  const fn = polyFn(k.map((c) => cl(qVal(c), 12)));
  const yt = kAt(k, xt), m = dAt(k, xt);
  const dx = r.d / 4;
  // Fenster ab 0 (keine negativen Achsenzahlen, die sich am Ursprung überlagerten); Tangente kürzer, der Name „k“ bleibt frei
  const w = { ...window2(0, r.d, 0, r.H * 1.15), xMin: 0, yMin: 0 };
  const lo = Math.max(0, xt - dx * 1.2), hi = Math.min(r.d, xt + dx * 1.25);
  return coordOf(w, {
    xLabel: "x in m", yLabel: "k(x) in m",
    graphs: [{ fn, domain: [0, r.d], label: "k" }, { fn: `(${cl(m, 9)})*(x-(${xt}))+(${cl(yt, 9)})`, domain: [lo, hi], color: "g2" }],
    points: [{ at: [xt, yt], label: "P" }],
    slopes: [{ at: [xt, yt], dx, dy: cl(dx * m, 9), dxLabel: "Δx", dyLabel: "Δy", color: "g2" }],
  }) as Content;
}

/** Aufgaben-Bild: Rampe als Graph (ohne Tangente und Steigungsdreieck – die Steigung wird erst berechnet) */
function rampCoord(r: Ramp, k: QP): Content {
  const w = { ...window2(0, r.d, 0, r.H * 1.15), xMin: 0, yMin: 0 };
  return coordOf(w, { xLabel: "x in m", yLabel: "k(x) in m", graphs: [{ fn: polyFn(k.map((c) => cl(qVal(c), 12))), domain: [0, r.d], label: "k" }] }) as Content;
}

/** Aufgaben-Bild (nicht maßstäblich, damit „passt / passt nicht“ nicht abzulesen ist): Rampe, Hindernis bei x = xo mit Höhe der
 *  Unterkante über dem Rampenanfang, das Fahrzeug unten am Rampenanfang mit seiner Höhe. Fahrbahnhöhe und Oberkante bleiben frei. */
function rampObstacleSketch(r: Ramp, xo: number, R: number): SketchContent {
  const o = r.obst!;
  const X0 = 3, X1 = 8.4, base = 0.8, rise = 1.3;
  const t = (x: number) => (x - X0) / (X1 - X0);
  const road = `${base}+${rise}*(3*((x-${X0})/${X1 - X0})^2-2*((x-${X0})/${X1 - X0})^3)`;
  const X = X0 + ((X1 - X0) * xo) / r.d;
  const roadAt = (x: number) => base + rise * (3 * t(x) ** 2 - 2 * t(x) ** 3);
  // Unterkante so hoch, wie die Oberkante des Fahrzeugs dort im Bild läge (Fahrbahn + Fahrzeughöhe): weder „passt“ noch
  // „stößt an“ ist ablesbar (früher deutlich höher – das legte „passt“ nahe)
  const under = roadAt(X) + 1.75 + 0.05;
  const items: SketchItem[] = [
    { k: "ground", from: [0.2, base], to: [X0, base] },
    { k: "curve", fn: road, domain: [X0, X1], thick: true },
    { k: "ground", from: [X1, base + rise], to: [9.8, base + rise] },
    // Fahrzeug am Rampenanfang: Kasten, Fahrerhaus mit Fenster, zwei Räder
    { k: "rect", at: [0.5, base + 0.25], w: 1.45, h: 1.5, fill: "muted" },
    { k: "poly", points: [[2, base + 0.25], [2.65, base + 0.25], [2.65, base + 0.8], [2.45, base + 1.25], [2, base + 1.25]], fill: "accent" },
    { k: "poly", points: [[2.1, base + 0.8], [2.55, base + 0.8], [2.4, base + 1.15], [2.1, base + 1.15]], fill: true },
    { k: "circle", center: [0.9, base + 0.23], r: 0.23, fill: "ink" },
    { k: "circle", center: [2.3, base + 0.23], r: 0.23, fill: "ink" },
    { k: "dim", from: [0.5, base], to: [0.5, base + 1.75], offset: 0.35, label: `${tN(o.hv)} m` },
    // Hindernis quer über der Fahrbahn, Unterkante über dem Rampenanfang (gestrichelte Bezugslinie)
    { k: "rect", at: [X - 0.7, under], w: 1.4, h: 0.3, fill: "muted" },
    { k: "line", from: [X0, base], to: [X + 1.1, base], dashed: true, color: "aux" },
    { k: "line", from: [X, roadAt(X)], to: [X, under], dashed: true, color: "aux" },
    { k: "dim", from: [X + 1, base], to: [X + 1, under], label: `${tN(R)} m`, side: "right" },
    { k: "text", at: [X, base], text: `x = ${xo} m`, place: "s" },
    { k: "text", at: [9.8, 5.3], text: "nicht maßstäblich", place: "w", color: "aux" },
    // Fahrtrichtung: das Fahrzeug fährt die Rampe hinauf bis unter das Hindernis (dort nicht gezeichnet – sonst wirkte „passt“ ablesbar)
    { k: "curve", fn: `${road}+0.55`, domain: [X0 + 0.1, X - 0.85], dashed: true, arrow: true, color: "aux", label: "Fahrt" },
  ];
  return { t: "sketch", width: 10, height: 5.6, items };
}

function sachL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const r = pickRamp(rng, false, (q) => { const kk = rampK(q); return Array.from({ length: q.d - 1 }, (_, i) => i + 1).some((x) => dec2(kAt(kk, x)) && dec2(dAt(kk, x) * 100) && dAt(kk, x) > 0); });
  const k = rampK(r);
  const xs = Array.from({ length: r.d - 1 }, (_, i) => i + 1).filter((x) => dec2(kAt(k, x)) && dec2(dAt(k, x) * 100) && dAt(k, x) > 0);
  const x1 = pick(rng, xs);
  const kv = kAt(k, x1), sv = dAt(k, x1);
  const intro: Content[] = [{ t: "text", parts: [`${r.name}: Der Verlauf ist durch k gegeben (x und k(x) in m, 0 ≤ x ≤ ${r.d}).`] }, { t: "math", tex: `k(x)=${qpTex(k)}`, align: "left" }];
  const s1 = { ...step(`Berechne die Höhe der Fahrbahn bei x = ${x1} m.`, [...intro, slotMath(`k\\left(${x1}\\right)=\\slot{0}`, [N(kv, [], { unit: "m" })])], `Setze x = ${x1} in k ein (x und k(x) in m).`, `k(${x1}) = ${tN(kv)} m`,
    [W("Einsetzen", "Stelle in k einsetzen (x, k(x) in m).", `k\\left(${x1}\\right)=${qpTexSub(k, x1)}=${tx(kv)}${UNIT}`)]), hintRetry: `Im Ansatz kommen x² und x³ vor. Rechne zuerst ${x1}² und ${x1}³ aus.` };
  const dk = qpDer(k);
  const s2 = { ...step(`Berechne die Steigung bei x = ${x1} m in Prozent.`, [...intro, slotMath(`\\text{Steigung}=\\slot{0}`, [N(cl(sv * 100, 6), [pm(sv, "Prozent: mit 100 multiplizieren.", "Die Steigung k′ ist hier noch ein Verhältnis.", "Steigung in % = k′(x) · 100.", 0, "Mal 100.")], { unit: "%" })])],
    "Steigung = k′; Prozent = Steigung · 100.", `${tN(cl(sv * 100, 6))} %`,
    [W("Ableiten", "k′ bilden, einsetzen, mal 100 (x in m).", aligned([`k'(x)&=${qpTex(dk)}\\;(x\\text{ in m})`, `k'\\left(${x1}\\right)&=${tx(sv)}=${tx(cl(sv * 100, 6))}\\,\\%`])), { ...W("Tangente", `Die Steigung k′(${x1}) ist die Steigung der Tangente t im Punkt P: Δy : Δx.`), show: [rampTangentCoord(r, k, x1)] }]), hintRetry: `Leite k einmal ab; in k′ kommen x² und x vor. Setze dann x = ${x1} ein.` };
  const xe = pick(rng, [0, r.d, Math.floor(r.d / 2), Math.floor(r.d / 4), Math.floor((3 * r.d) / 4)]);
  const flat = xe === 0 || xe === r.d;
  const where = xe === 0 ? "am Anfang (x = 0)" : xe === r.d ? `am Ende (x = ${r.d} m)` : `bei x = ${xe} m`;
  const wrong = (t: string, msg: string): Opt => ({ text: t, message: msg, why: "Die Steigung lässt sich aus k′ berechnen.", next: `Berechne k′(${xe}).`, short: "k′ prüfen." });
  const s3 = { ...step(`Wie verläuft die Fahrbahn der Rampe ${where}?`, [...intro, choiceOf(rng, flat ? "waagerecht" : "steigend", flat ? [wrong("steigend", "Dort ist die Steigung 0."), wrong("fallend", "Die Fahrbahn fällt nirgends.")] : [wrong("waagerecht", "Dort ist die Steigung nicht 0."), wrong("fallend", "Die Fahrbahn fällt nirgends.")])],
    `Berechne k′ bei x = ${xe} und vergleiche mit 0.`, flat ? "Waagerecht: k′ ist dort 0." : "Steigend: k′ ist dort positiv.", [W("Steigung prüfen", `k′ an der Stelle (x in m).`, `k'\\left(${xe}\\right)=${qpTexSub(dk, xe)}=${tx(dAt(k, xe))}\\;(x\\text{ in m})`)]), hintRetry: `Berechne zuerst k′(${xe}). Ist der Wert 0, verläuft die Fahrbahn waagerecht; ist er positiv, steigt sie.` };
  return { steps: [s1, s2, s3], context: `sa1 ${r.name}` };
}
/** Einsetzen als TeX: p(x) mit eingesetztem Wert (Brüche, Klammer bei Negativem) */
function qpTexSub(p: QP, x: number): string {
  const ts = p.map((c, i) => [c, i] as [Q, number]).filter(([c]) => c.n !== 0).reverse();
  return ts.map(([c, i], k) => {
    const a = Math.abs(c.n);
    const coef = c.d === 1 ? (a === 1 ? "" : String(a)) : `\\frac{${a}}{${c.d}}`;
    const body = i === 0 ? "" : i === 1 ? String(x) : `${x}^{${i}}`;
    const mid = coef && body ? "\\cdot " : "";
    return (c.n < 0 ? "-" : k > 0 ? "+" : "") + (coef || (body ? "" : "1")) + mid + body;
  }).join("");
}

function sachL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  return retry(() => {
    const r = pickRamp(rng, true);
    const k = rampK(r);
    const xs = Array.from({ length: r.d - 1 }, (_, i) => i + 1).filter((x) => dec2(kAt(k, x * 1)) && x >= r.d * 0.25 && x <= r.d * 0.75);
    if (!xs.length) return null;
    const xo = pick(rng, xs);
    const kv = kAt(k, xo);
    const o = r.obst!;
    const top = cl(kv + o.hv, 6);
    const passes = rng() < 0.5;
    const delta = pick(rng, [0.1, 0.2, 0.3, 0.4]);
    const R = cl(passes ? top + delta : top - delta, 6);
    const intro: Content[] = [{ t: "text", parts: [`${r.name}: Der Verlauf ist durch k gegeben (x und k(x) in m, 0 ≤ x ≤ ${r.d}).`] }, { t: "math", tex: `k(x)=${qpTex(k)}`, align: "left" },
      { t: "text", parts: [`Bei x = ${xo} m hängt quer über der Fahrbahn ${o.art}; die Unterkante liegt ${tN(R)} m über dem Rampenanfang. ${o.vehicle} ist ${tN(o.hv)} m hoch.`] }, keyless(rampObstacleSketch(r, xo, R))];
    const s1 = { ...step(`Berechne die Höhe der Fahrbahn bei x = ${xo} m.`, [...intro, slotMath(`k\\left(${xo}\\right)=\\slot{0}`, [N(kv, [pm(kAt(k, r.d), "Das ist die Höhe am Ende der Rampe. Gesucht ist die Stelle, an der das Hindernis hängt.", "Du hast die falsche Stelle eingesetzt.", `Setze x = ${xo} ein.`, 0, "Falsche Stelle.")].filter((m) => differs(m.value, kv)), { unit: "m" })])], `Setze x = ${xo} in k ein: Wie hoch liegt die Fahrbahn dort?`, `k(${xo}) = ${tN(kv)} m`,
      [W("Einsetzen", "Stelle des Hindernisses in k einsetzen (x, k(x) in m).", `k\\left(${xo}\\right)=${qpTexSub(k, xo)}=${tx(kv)}${UNIT}`)]), hintRetry: `Im Ansatz stehen x² und x³. Rechne zuerst ${xo}² und ${xo}³ aus, dann multipliziere mit den Koeffizienten.` };
    // Skizze (keyless) nur beim ersten Schritt
    const introText = intro.filter((c) => c.t !== "sketch");
    const s2 = { ...step("Wie hoch über dem Rampenanfang liegt die Oberkante des Fahrzeugs an dieser Stelle?", [...introText, slotMath("\\text{Oberkante}=\\slot{0}", [N(top, [pm(kv, "Das Fahrzeug steht auf der Fahrbahn: Seine Höhe kommt dazu.", "Du hast nur die Fahrbahnhöhe genommen.", "Addiere die Höhe des Fahrzeugs.", 0, "Fahrzeughöhe fehlt.")], { unit: "m" })])],
      `Fahrbahnhöhe bei x = ${xo} plus Höhe des Fahrzeugs (${tN(o.hv)} m).`, `${tN(top)} m`, [W("Addieren", "Fahrbahnhöhe plus Fahrzeughöhe (in m).", `${tx(kv)}\\,\\text{m}+${tx(o.hv)}\\,\\text{m}=${tx(top)}\\,\\text{m}`)]), hintRetry: `Die Fahrbahn liegt an dieser Stelle auf der Höhe aus Schritt 1. Dazu kommt die Fahrzeughöhe von ${tN(o.hv)} m.` };
    const A = "passt unter das Hindernis", B = "stößt an das Hindernis";
    // beim Vergleich wieder die Skizze (keyless, ohne neue Zahlen)
    const s3 = { ...step(`Kommt ${o.vehicle.replace(/^./, (c) => c.toLowerCase())} unter dem Hindernis hindurch?`, [...intro, choiceOf(rng, passes ? A : B, [{ text: passes ? B : A, message: passes ? "Die Oberkante liegt unter der Unterkante des Hindernisses." : "Die Oberkante liegt über der Unterkante des Hindernisses.", why: "Der Vergleich passt nicht zu den Höhen.", next: "Vergleiche die Oberkante mit der Unterkante des Hindernisses.", short: "Höhen vergleichen." }])],
      `Vergleiche die Oberkante bei x = ${xo} mit der Unterkante des Hindernisses (${tN(R)} m).`, passes ? A : B,
      [W("Vergleich", `Oberkante ${tN(top)} m, Unterkante des Hindernisses ${tN(R)} m (Höhen über dem Rampenanfang).`, `${tx(top)}\\,\\text{m}${passes ? "<" : ">"}${tx(R)}\\,\\text{m}`)]), hintRetry: `Die Oberkante liegt bei ${tN(top)} m, die Unterkante des Hindernisses bei ${tN(R)} m. Vergleiche die beiden Höhen.` };
    return { steps: [s1, s2, s3], context: `sa2 ${r.name}` };
  });
}

function sachL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  const r = pickRamp(rng, false, (q) => dec2(cl((3 * q.H) / (2 * q.d) * 100, 6)));
  const k = rampK(r);
  const k2 = qpDer(qpDer(k));
  const maxS = cl((3 * r.H) / (2 * r.d) * 100, 6);
  const intro: Content[] = [{ t: "text", parts: [`${r.name}: Der Verlauf ist durch k gegeben (x und k(x) in m, 0 ≤ x ≤ ${r.d}).`] }, { t: "math", tex: `k(x)=${qpTex(k)}`, align: "left" }];
  const mist = [{ term: qpInp(qpDer(k)), message: "Das ist die erste Ableitung; k″ ist die Ableitung davon." }].map((m) => ({ ...m, why: "Du hast nur einmal abgeleitet.", next: "Leite die Ableitung noch einmal ab.", row: 0, short: "Zweimal ableiten." }));
  const s1 = { ...step("Bilde die zweite Ableitung k″.", [...intro, keyless(rampCoord(r, k)), { t: "text", parts: ["k″(x) = ", TG(qpInp(k2), ["x"], mist, KEYS)] }], `Leite $k(x)=${qpTex(k)}$ zweimal ab.`, `k″(x) = ${qpInp(k2)}`,
    [W("Ableiten", "Zweimal ableiten.", aligned([`k'(x)&=${qpTex(qpDer(k))}\\;(x\\text{ in m})`, `k''(x)&=${qpTex(k2)}\\;(x\\text{ in m})`]))]), hintRetry: `Leite zuerst k ab: k′(x) = $${qpTex(qpDer(k))}$. Danach leitest du k′ noch einmal ab.` };
  const xw = r.d / 2;
  const s2 = { ...step("Bestimme die Wendestelle von k (k″ = 0).", [...intro, slotMath(`x_{W}=\\slot{0}`, [N(xw, [], { unit: "m" })])], "Setze k″(x) gleich 0.", `x_W = ${tN(xw)} m`,
    [W("Wendestelle", "k″ gleich 0 setzen (x in m).", `${qpTex(k2)}=0\\Rightarrow x_{W}=${tx(xw)}\\;(\\text{in m})`)]), hintRetry: `k″ hängt linear von x ab. Stelle k″(x) = 0 und löse die Gleichung nach x auf.` };
  const s3 = { ...step("Wie groß ist die größte Steigung der Rampe in Prozent?", [...intro, slotMath("\\text{größte Steigung}=\\slot{0}", [N(maxS, [pm(cl(dAt(k, r.d / 4) * 100, 6), "Die Steigung ist an der Wendestelle am größten, nicht an dieser Stelle.", "Du hast an einer anderen Stelle ausgewertet.", "Setze die Wendestelle in k′ ein.", 0, "Wendestelle nehmen.")].filter((m) => differs(m.value, maxS)), { unit: "%" })])],
    `Setze die Wendestelle x = ${tN(xw)} in k′ ein.`, `${tN(maxS)} %`,
    [W("Größte Steigung", "k′ an der Wendestelle (x in m).", `k'\\left(${tx(xw)}\\right)=${qpTexSub(qpDer(k), xw)}=${tx(cl(maxS / 100, 6))}=${tx(maxS)}\\,\\%\\;(x\\text{ in m})`), { ...W("Tangente", `An der Wendestelle x = ${tN(xw)} m ist die Tangente am steilsten.`), show: [rampTangentCoord(r, k, xw)] }]), hintRetry: `An der Wendestelle ist die Tangente am steilsten. Berechne k′ dort und rechne das Ergebnis in Prozent um.` };
  const limits = [maxS + 5, maxS - 5].map((v) => cl(v, 6));
  const allowed = rng() < 0.5;
  const lim = allowed ? limits[0] : limits[1];
  const A = "ja", B = "nein";
  const order = shuffle(rng, [0, 1]);
  const s4 = { ...step(`Die Rampe darf höchstens ${tN(lim)} % Steigung haben. Ist das erfüllt?`, [...intro, { t: "choice", options: order.map((i) => [A, B][i]), answer: [order.indexOf(allowed ? 0 : 1)] }],
    `Vergleiche k′(${tN(xw)}) mit der Grenze ${tN(lim)} %.`, allowed ? A : B, [W("Vergleich", "Größte Steigung gegen Grenzwert.", `\\text{größte Steigung}=${tx(maxS)}\\,\\%${allowed ? "\\le" : ">"}${tx(lim)}\\,\\%`)]), hintRetry: `Vergleiche deinen Wert aus Schritt 3 mit der Grenze. Achte auf das Vergleichszeichen.` };
  return { steps: [s1, s2, s3, s4], context: `sa3 ${r.name}` };
}
trasseBlocks.push(blk("trasse-sachkontext", byLevel((_l, r) => sachL1(r), (_l, r) => sachL2(r), (_l, r) => sachL3(r))));
void qSub; void randInt;
