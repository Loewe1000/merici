// Jahrgang 12/13 · Kapitel 6.2 (Datei k12-k6a): vprod-berechnen, vprod-eigenschaften, ebene-umf-geeignete-form, ebene-nk-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.2.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, planeGiven, texVec, texPl, texLhs, texNormalForm, texCrossNum, texDot, texDotBr, texPt, mt, mx, text, vecInput, tn, tp, cl, pick, coin, randInt, randV, shuffle, step,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitiveVec, plFromNormal, anyPoint, retry, spannPair, pm, txtPl, type V3, type Wrong, type Pl,
} from "./util-k12-k6";
import { G, R, fixRowStep, rowsContent, rowsTex, colSegs, type Seg } from "./util-k12-fehlerab";
import { nf, ynFixed, fixedChoice, mixChoice, D$, vOpt, dotWrongs, vT, take, type NFWrong } from "./util-k12-k6a";

export const vprodBlocks: BlockDef[] = [];
const reg = regIn(vprodBlocks);
const E_AX: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const given2 = (u: V3, w: V3, lu = "\\vec{u}", lw = "\\vec{w}") => mt(`${lu}=${texVec(u)},\\quad ${lw}=${texVec(w)}`);
const isColl = (a: V3, b: V3) => isZeroV(crossV(a, b));
const vH = (v: readonly number[]) => `(${v.map((x) => String(cl(x))).join(" | ")})ᵀ`;
const crossRetry = (u: V3, w: V3) => `Die erste Komponente ist $${tp(u[1])}\\cdot ${tp(w[2])}-${tp(u[2])}\\cdot ${tp(w[1])}$. Die anderen beiden Komponenten rechnest du genauso.`;
const cross3Lines = (u: V3, w: V3, c: V3, lu = "\\vec{u}", lw = "\\vec{w}") => [
  W("Kreuzregel", "Jede Komponente ist ein Produkt minus ein Produkt; die Indizes laufen zyklisch.", `${lu}\\times ${lw}=\\begin{pmatrix}u_2w_3-u_3w_2\\\\u_3w_1-u_1w_3\\\\u_1w_2-u_2w_1\\end{pmatrix}`),
  W("Zahlen einsetzen", "Die Komponenten der Vektoren einsetzen (negative Zahlen in Klammern).", `${lu}\\times ${lw}=${texCrossNum(u, w)}=${texVec(c)}`),
];
const crossWrongs = (c: V3): Wrong[] => [
  { v: [c[0], -c[1], c[2]], message: "Die mittlere Komponente ist u₃w₁ − u₁w₃, nicht umgekehrt: Das Vorzeichen ist vertauscht.", why: "Die zweite Komponente wird zyklisch gebildet: u₃w₁ − u₁w₃.", tag: "mittlere Komponente", short: "Zweite Komponente: u₃w₁ − u₁w₃." },
  { v: mulV(c, -1), message: "Das ist der Gegenvektor: Die Reihenfolge der Faktoren ändert das Vorzeichen.", why: "u × w = −(w × u); die Faktorenreihenfolge entscheidet über das Vorzeichen.", tag: "Gegenvektor", short: "Faktoren in der vorgegebenen Reihenfolge einsetzen." },
];

// ===========================================================================
// 1. vprod-berechnen

function vbL1(rng: Rng): Draft | null {
  const [i, j] = pick(rng, [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]] as [number, number][]);
  const a = pick(rng, [1, 2, 3, 4, -1, -2, -3]), b = pick(rng, [1, 2, 3, -1, -2, -3]);
  if (a === 1 && b === 1 && coin(rng)) return null;
  const u = mulV(E_AX[i], a), w = mulV(E_AX[j], b);
  const c = crossV(u, w);
  const wr: Wrong[] = [{ v: mulV(c, -1), message: "Das ist der Gegenvektor: Die Reihenfolge der Faktoren ändert das Vorzeichen.", why: "Die Faktorenreihenfolge entscheidet über das Vorzeichen des Ergebnisses.", tag: "Gegenvektor", short: "u × w in der vorgegebenen Reihenfolge rechnen." }, { v: [u[0] * w[0], u[1] * w[1], u[2] * w[2]], message: "Das Vektorprodukt ist nicht das Produkt der Komponenten: Es steht senkrecht auf beiden Vektoren.", why: "Beim Vektorprodukt wird jede Komponente als Produkt minus Produkt gerechnet, nicht komponentenweise multipliziert.", tag: "komponentenweise multipliziert", short: "Kreuzregel: Jede Komponente ist ein Produkt minus ein Produkt." }];
  const s = step("Berechne das Vektorprodukt von u und w.", [given2(u, w), vecInput(c, { lead: "\\vec{u}\\times\\vec{w}=", wrongs: wr })], `$\\vec{u}=${vT(u)}$ und $\\vec{w}=${vT(w)}$ liegen auf zwei Achsen. Welche Achse bleibt für das Ergebnis übrig?`, `u × w = ${vT(c)}`, cross3Lines(u, w, c));
  s.hintRetry = crossRetry(u, w);
  return { intro: [], steps: [s], context: `vb1-${i}${j}` };
}
function vbL2(rng: Rng): Draft | null {
  const u = randV(rng, -3, 4, { maxZeros: 1 }), w = randV(rng, -3, 4, { maxZeros: 1 });
  if (isZeroV(u) || isZeroV(w) || isColl(u, w)) return null;
  const c = crossV(u, w);
  if (c.some((x) => Math.abs(x) > 16) || c[1] === 0) return null;
  const s = step("Berechne das Vektorprodukt von u und w.", [given2(u, w), vecInput(c, { lead: "\\vec{u}\\times\\vec{w}=", wrongs: crossWrongs(c) })], `Beginne mit der ersten Komponente von ${vT(u)}×${vT(w)}: Welche zwei Produkte werden dort voneinander subtrahiert?`, `u × w = ${vT(c)}`, cross3Lines(u, w, c));
  s.hintRetry = crossRetry(u, w);
  return { intro: [], steps: [s], context: "vb2" };
}
function vbL3(rng: Rng): Draft | null {
  const g = pick(rng, [2, 3, 4]);
  const u0 = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(u0) || isZeroV(w) || isColl(u0, w)) return null;
  const u = mulV(u0, g);
  const c = crossV(u, w);
  const m = primitiveVec(c);
  if (c.some((x) => Math.abs(x) > 24) || gcdV(c) < 2 || isZeroV(c)) return null;
  const f = c.find((x) => x !== 0)! < 0 ? -1 : 1;
  const gg = gcdV(c);
  const s1 = step("Berechne das Vektorprodukt von u und w.", [given2(u, w), vecInput(c, { lead: "\\vec{u}\\times\\vec{w}=", wrongs: crossWrongs(c) })], `Schreibe $${vH(u)}$ und $${vH(w)}$ je zweimal untereinander. Welche Produkte stehen dann über Kreuz?`, `u × w = ${vT(c)}`, cross3Lines(u, w, c));
  const wr: Wrong[] = [{ v: mulV(m, -1), message: "Das ist ein Vielfaches, aber die erste Zahl (ungleich 0) soll positiv sein.", why: "Mit −1 multipliziert ist der Vektor weiter ein Normalenvektor, aber die erste Zahl wird negativ.", tag: "Vorzeichen", short: "Mit −1 multiplizieren, damit die erste Zahl positiv ist." }, { v: c, message: "Noch nicht vollständig gekürzt: Teile durch den gemeinsamen Teiler.", why: "Alle Komponenten haben einen gemeinsamen Teiler.", tag: "nicht gekürzt", short: "Durch den größten gemeinsamen Teiler teilen." }];
  if (gg > 2) wr.push({ v: mulV(c, 1 / 2), message: "Noch nicht vollständig gekürzt: Teile durch den größten gemeinsamen Teiler.", why: "Der größte gemeinsame Teiler ist größer als der verwendete.", tag: "nicht gekürzt", short: "Durch den größten gemeinsamen Teiler teilen." });
  const s2 = step("Kürze auf teilerfremde ganze Zahlen. Die erste Zahl (ungleich 0) soll positiv sein.", [mt(`\\vec{u}\\times\\vec{w}=${texVec(c)}`), vecInput(m, { lead: "\\vec{n}=", wrongs: wr })], `Welche gemeinsame Zahl steckt in ${vT(c)}? Teile alle drei Komponenten durch sie und prüfe danach das Vorzeichen.`, `n = ${vT(m)}`, [
    W("Gemeinsamer Teiler", `Alle Komponenten sind durch ${gg} teilbar.`, `${texVec(c)}=${tp(f * gg)}\\cdot ${texVec(m)}`),
    W("Ergebnis", "Teilerfremd und erste Zahl positiv.", `\\vec{n}=${texVec(m)}`),
  ]);
  s1.hintRetry = crossRetry(u, w);
  s2.hintRetry = `Der gemeinsame Teiler ist $${tn(gg)}$. Teile die drei Komponenten einzeln durch ihn und prüfe zuletzt das Vorzeichen.`;
  return { intro: [], steps: [s1, s2], context: "vb3" };
}
reg("vprod-berechnen", vbL1, vbL2, vbL3);

// ===========================================================================
// 2. vprod-eigenschaften

function veL1(rng: Rng): Draft | null {
  const a = randV(rng, -3, 4, { maxZeros: 1 }), b = randV(rng, -3, 4, { maxZeros: 1 });
  if (isZeroV(a) || isZeroV(b) || isColl(a, b)) return null;
  const c = crossV(a, b);
  if (c.some((x) => Math.abs(x) > 14) || isZeroV(c)) return null;
  const ok = coin(rng);
  let n = c;
  if (!ok) {
    const k = pick(rng, [0, 1, 2, 1].filter((i) => c[i] !== 0));
    n = [...c] as V3; n[k] = -n[k];
    if (dotV(n, a) === 0 && dotV(n, b) === 0) return null;
  }
  const intro = [mt(`\\vec{a}=${texVec(a)},\\ \\vec{b}=${texVec(b)}`), mt(`\\vec{n}=${texVec(n)}`)];
  const s12 = step("Berechne die Skalarprodukte von n mit a und von n mit b.", [...intro, mx().t("\\vec{n}\\cdot\\vec{a}=").num(dotV(n, a), dotWrongs(n, a).map(toPm), { width: 3 }).t("\\qquad \\vec{n}\\cdot\\vec{b}=").num(dotV(n, b), dotWrongs(n, b).map(toPm), { width: 3 }).done("left")], `Bilde zuerst $\\vec{n}\\cdot\\vec{a}$ mit ${vT(n)} und ${vT(a)}. Was ergibt sich dann für $\\vec{n}\\cdot\\vec{b}$?`, `n · a = ${tn(dotV(n, a))}, n · b = ${tn(dotV(n, b))}`, [W("n · a", "Gleiche Komponenten multiplizieren, Produkte addieren.", `\\vec{n}\\cdot\\vec{a}=${texDot(n, a)}=${tn(dotV(n, a))}`), W("n · b", "Gleiche Komponenten multiplizieren, Produkte addieren.", `\\vec{n}\\cdot\\vec{b}=${texDot(n, b)}=${tn(dotV(n, b))}`)]);
  s12.hintRetry = `Rechne $\\vec{n}\\cdot\\vec{a}$ Produkt für Produkt: $${texDot(n, a)}$. Addiere die Produkte mit ihren Vorzeichen und behandle $\\vec{n}\\cdot\\vec{b}$ genauso.`;
  const s3 = step("Steht n senkrecht auf a und auf b?", [...intro, ynFixed(ok, ok ? "Beide Skalarprodukte sind 0: n steht auf beiden Vektoren senkrecht." : "Mindestens ein Skalarprodukt ist nicht 0: n steht nicht auf beiden Vektoren senkrecht.", "Vergleiche beide Skalarprodukte mit 0.")], `Vergleiche $\\vec{n}\\cdot\\vec{a}$ und $\\vec{n}\\cdot\\vec{b}$ mit 0. Welche Lage von $\\vec{n}$ zu $${vT(a)}$ und $${vT(b)}$ folgt daraus?`, ok ? "Ja: beide Skalarprodukte sind 0." : "Nein: ein Skalarprodukt ist nicht 0.", [
    W("Entscheidung", ok ? "Beide Skalarprodukte sind 0." : "Ein Skalarprodukt ist nicht 0.", ok ? `\\vec{n}\\cdot\\vec{a}=0,\\quad\\vec{n}\\cdot\\vec{b}=0` : `\\vec{n}\\cdot\\vec{a}=${tn(dotV(n, a))},\\quad\\vec{n}\\cdot\\vec{b}=${tn(dotV(n, b))}`),
  ]);
  return { intro: [], steps: [s12, s3], context: `ve1-${ok}` };
}
const toPm = ([v, m, nx, why, tag, rule, sh]: NFWrong) => {
  const w = pm(cl(v), m, why, nx ?? "Rechne Schritt für Schritt nach.", 0, sh);
  if (tag) w.tag = tag;
  if (rule) w.rule = rule;
  return w;
};
function veL2(rng: Rng, collIn?: boolean): Draft | null {
  const coll = collIn ?? coin(rng);
  const a = retry(() => { const v = randV(rng, -3, 3, { maxZeros: 1 }); return !isZeroV(v) && (!coll || v.every((x) => Number.isInteger(x * 2))) ? v : null; });
  let b: V3;
  if (coll) { const k = pick(rng, [2, -1, -2, 3, 0.5].filter((x) => a.every((y) => Number.isInteger(y * x)))); b = mulV(a, k); }
  else b = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(b) || b.some((x) => Math.abs(x) > 9) || (!coll && isColl(a, b))) return veL2(rng, coll);
  const c = crossV(a, b);
  const given = mt(`\\vec{a}=${texVec(a)},\\ \\vec{b}=${texVec(b)}`);
  const wr: Wrong[] = coll ? [] : crossWrongs(c);
  const s1 = step("Berechne das Vektorprodukt von a und b.", [given, vecInput(c, { lead: "\\vec{a}\\times\\vec{b}=", wrongs: wr })], `Schreibe $${vH(a)}$ und $${vH(b)}$ je zweimal untereinander. Welche Produkte stehen dann über Kreuz?`, `a × b = ${vT(c)}`, cross3Lines(a, b, c, "\\vec{a}", "\\vec{b}"));
  s1.hintRetry = crossRetry(a, b);
  const s2 = step("Sind a und b kollinear?", [given, ynFixed(coll, coll ? "Das Vektorprodukt ist der Nullvektor: Die Vektoren liegen auf einer Geraden." : "Das Vektorprodukt ist nicht der Nullvektor: Die Vektoren sind nicht kollinear.", "Was bedeutet der Nullvektor als Ergebnis?")], `Was bedeutet es für ${vT(a)} und ${vT(b)}, wenn ihr Vektorprodukt $\\vec{o}$ ist?`, coll ? "Ja: a × b = o." : "Nein: a × b ≠ o.", [
    W("Folgerung", coll ? "Der Nullvektor als Ergebnis: a und b sind kollinear." : "Das Ergebnis ist nicht der Nullvektor: a und b sind nicht kollinear.", coll ? `\\vec{a}\\times\\vec{b}=\\vec{o}\\ \\Rightarrow\\ \\vec{a}\\parallel\\vec{b}` : `\\vec{a}\\times\\vec{b}\\neq\\vec{o}\\ \\Rightarrow\\ \\vec{a}\\nparallel\\vec{b}`),
  ]);
  return { intro: [], steps: [s1, s2], context: `ve2-${coll}` };
}

interface Expr { tex: string; kind: "vec" | "zero" | "nullvec" | "undef"; v?: (c: V3) => V3; rule: string; chain: (c: V3) => string }
function exprBank(k: number): Expr[] {
  const cv = (c: V3) => texVec(c);
  return [
    { tex: "\\vec{b}\\times\\vec{a}", kind: "vec", v: (c) => mulV(c, -1), rule: "Prüfe die Regel für das Vertauschen der Faktoren: Was passiert mit dem Vorzeichen?", chain: (c) => `\\vec{b}\\times\\vec{a}=-\\left(\\vec{a}\\times\\vec{b}\\right)=-${cv(c)}=${cv(mulV(c, -1))}` },
    { tex: "\\vec{a}\\times\\vec{a}", kind: "nullvec", rule: "Ein Vektor ist zu sich selbst kollinear: Was folgt für das Vektorprodukt?", chain: () => "\\vec{a}\\times\\vec{a}=\\vec{o}" },
    { tex: `\\left(${k === -2 ? "-2" : k}\\vec{a}\\right)\\times\\vec{b}`, kind: "vec", v: (c) => mulV(c, k), rule: "Ein Faktor vor einem der Vektoren lässt sich vor das Vektorprodukt ziehen.", chain: (c) => `\\left(${tn(k)}\\vec{a}\\right)\\times\\vec{b}=${tp(k)}\\cdot\\left(\\vec{a}\\times\\vec{b}\\right)=${tp(k)}\\cdot ${cv(c)}=${cv(mulV(c, k))}` },
    { tex: "\\vec{a}\\times\\left(-\\vec{b}\\right)", kind: "vec", v: (c) => mulV(c, -1), rule: "Das Minuszeichen lässt sich als Faktor −1 vor das Vektorprodukt ziehen.", chain: (c) => `\\vec{a}\\times\\left(-\\vec{b}\\right)=-\\left(\\vec{a}\\times\\vec{b}\\right)=${cv(mulV(c, -1))}` },
    { tex: "\\left(\\vec{a}\\times\\vec{b}\\right)\\cdot\\vec{a}", kind: "zero", rule: "Das Vektorprodukt a × b steht senkrecht auf a: Was ergibt dann das Skalarprodukt?", chain: () => "\\left(\\vec{a}\\times\\vec{b}\\right)\\cdot\\vec{a}=0\\ \\text{(senkrecht)}" },
    { tex: "\\left(\\vec{a}\\times\\vec{b}\\right)\\cdot\\vec{b}", kind: "zero", rule: "Das Vektorprodukt a × b steht senkrecht auf b: Was ergibt dann das Skalarprodukt?", chain: () => "\\left(\\vec{a}\\times\\vec{b}\\right)\\cdot\\vec{b}=0\\ \\text{(senkrecht)}" },
    { tex: "\\left(\\vec{a}\\cdot\\vec{b}\\right)\\times\\vec{a}", kind: "undef", rule: "Das Skalarprodukt ist eine Zahl: Ist ein Vektorprodukt mit einer Zahl erklärt?", chain: () => "\\left(\\vec{a}\\cdot\\vec{b}\\right)\\times\\vec{a}\\ \\text{(Zahl}\\times\\text{Vektor)}\\ \\text{nicht definiert}" },
    { tex: "\\vec{a}\\times\\left(\\vec{a}+\\vec{b}\\right)", kind: "vec", v: (c) => c, rule: "Zerlege das Vektorprodukt mit dem Verteilungsgesetz und beachte, was a × a ergibt.", chain: (c) => `\\vec{a}\\times\\left(\\vec{a}+\\vec{b}\\right)=\\vec{a}\\times\\vec{a}+\\vec{a}\\times\\vec{b}=\\vec{o}+${cv(c)}=${cv(c)}` },
    { tex: "\\left(\\vec{a}+\\vec{b}\\right)\\times\\vec{b}", kind: "vec", v: (c) => c, rule: "Zerlege das Vektorprodukt mit dem Verteilungsgesetz und beachte, was b × b ergibt.", chain: (c) => `\\left(\\vec{a}+\\vec{b}\\right)\\times\\vec{b}=\\vec{a}\\times\\vec{b}+\\vec{b}\\times\\vec{b}=${cv(c)}+\\vec{o}=${cv(c)}` },
    { tex: "\\left(-\\vec{a}\\right)\\times\\left(-\\vec{b}\\right)", kind: "vec", v: (c) => c, rule: "Zwei Minuszeichen lassen sich als Faktor vor das Vektorprodukt ziehen.", chain: (c) => `\\left(-\\vec{a}\\right)\\times\\left(-\\vec{b}\\right)=\\left(-1\\right)\\cdot\\left(-1\\right)\\cdot\\left(\\vec{a}\\times\\vec{b}\\right)=${cv(c)}` },
    { tex: "\\left(\\vec{a}\\times\\vec{b}\\right)\\times\\left(\\vec{a}\\times\\vec{b}\\right)", kind: "nullvec", rule: "Das Vektorprodukt eines Vektors mit sich selbst ist besonders einfach.", chain: () => "\\left(\\vec{a}\\times\\vec{b}\\right)\\times\\left(\\vec{a}\\times\\vec{b}\\right)=\\vec{o}" },
  ];
}
const CATS = ["die Zahl 0", "der Nullvektor", "ein Vektor ungleich o", "nicht definiert"];
function veL3(rng: Rng): Draft | null {
  const c = randV(rng, -4, 5, { maxZeros: 1 });
  if (isZeroV(c)) return null;
  const k = pick(rng, [2, 3, -2]);
  const bank = exprBank(k);
  const chosen = take(rng, bank, 3);
  if (chosen.filter((e) => e.kind === "vec").length === 3 && coin(rng)) return null;
  const head = mt(`\\vec{a}\\times\\vec{b}=${texVec(c)}`);
  const steps = chosen.map((e) => {
    let right: string;
    const wrongs: { text: string; message: string }[] = [];
    if (e.kind === "vec") {
      const v = e.v!(c);
      right = vOpt(v);
      const pool: V3[] = [mulV(v, -1), c, mulV(c, -1), mulV(v, 2), [0, 0, 0]];
      const seen = new Set([v.join()]);
      for (const p of pool) { if (wrongs.length >= 3) break; if (!seen.has(p.join())) { seen.add(p.join()); wrongs.push({ text: vOpt(p), message: e.rule }); } }
      if (wrongs.length < 3) return null;
    } else {
      const right0 = e.kind === "zero" ? CATS[0] : e.kind === "nullvec" ? CATS[1] : CATS[3];
      right = right0;
      CATS.filter((x) => x !== right0).forEach((x) => wrongs.push({ text: x, message: e.rule }));
    }
    return step("Was ergibt der folgende Ausdruck?", [head, mt(e.tex), mixChoice(rng, { text: right }, wrongs)], `Mit $\\vec{a}\\times\\vec{b}=${vT(c)}$: Wie formst du $${e.tex}$ mit einer Rechenregel um?`, e.kind === "vec" ? vT(e.v!(c)) : right, [W("Rechenregel", "Mit den Rechenregeln umformen.", e.chain(c))]);
  });
  if (steps.some((s) => s === null)) return null;
  return { intro: [], steps: steps as ReturnType<typeof step>[], context: `ve3-${chosen.map((e) => bank.indexOf(e)).join("-")}` };
}
reg("vprod-eigenschaften", veL1, veL2, veL3);

// ===========================================================================
// 3. ebene-umf-geeignete-form

const FORMS = ["Parameterform", "Normalenform", "Koordinatenform"] as const;
type Form = 0 | 1 | 2;
interface Task1 { f: Form; text: string; hint: string; against: Record<number, string> }
function pt3(rng: Rng): V3 { return randV(rng, -3, 5); }
function task1Bank(rng: Rng): Task1[] {
  const A = pt3(rng), B = pt3(rng), C = pt3(rng), P = pt3(rng), Q = pt3(rng);
  const ptx = (n: string, p: V3) => `${n}(${p.map((x) => String(x).replace("-", "−")).join(" | ")})`;
  return [
    { f: 0, text: "Gib drei verschiedene Punkte der Ebene E an.", hint: "Welche Form zeigt Punkte der Ebene direkt ohne weitere Rechnung?", against: { 1: "In der Normalenform müsstest du erst Punkte suchen, die die Gleichung erfüllen.", 2: "In der Koordinatenform wählst du zwei Koordinaten und rechnest die dritte aus: Das ist mehr Aufwand." } },
    { f: 0, text: `Stelle eine Gleichung der Ebene durch ${ptx("A", A)}, ${ptx("B", B)} und ${ptx("C", C)} auf.`, hint: "Aus 2 Verbindungsvektoren der Punkte entsteht die Ebene direkt. Welche Form nutzt das?", against: { 1: "Für die Normalenform brauchst du einen Normalenvektor, den du erst mit dem Vektorprodukt berechnen müsstest.", 2: "Für die Koordinatenform brauchst du erst den Normalenvektor und dann d: mehr Aufwand." } },
    { f: 0, text: "Die Ebene E enthält eine Gerade g und einen Punkt Q, der nicht auf g liegt. Stelle eine Gleichung von E auf.", hint: "Welche Angaben zu g und Q sind schon da: Punkt, Richtung, Normalenvektor? Streiche die Formen, die eine fehlende Angabe erst berechnen müssten.", against: { 1: "Für die Normalenform fehlt dir noch ein Normalenvektor.", 2: "Für die Koordinatenform fehlt dir noch der Normalenvektor und die Zahl d." } },
    { f: 1, text: "Die Ebene E steht senkrecht auf der Geraden g und enthält den Punkt Q. Stelle eine Gleichung von E auf.", hint: "Der Richtungsvektor von g steht senkrecht auf E. Welche Form braucht nur diesen Vektor und Q?", against: { 0: "Für die Parameterform bräuchtest du zwei Richtungsvektoren in E, die erst berechnet werden müssten.", 2: "Für die Koordinatenform müsstest du zuerst den Normalenvektor und d bestimmen: Die Normalenform liefert das direkt." } },
    { f: 1, text: `Stelle eine Gleichung der Mittelebene (senkrecht halbierende Ebene) der Strecke von ${ptx("A", A)} nach ${ptx("B", B)} auf.`, hint: "Die Strecke AB steht senkrecht auf der Mittelebene, ihr Mittelpunkt liegt darin. Welche Form setzt das direkt um?", against: { 0: "Zwei Spannvektoren in der Mittelebene zu finden ist aufwendig.", 2: "Für die Koordinatenform müsstest du zuerst n und d bestimmen; die Normalenform liefert beides direkt." } },
    { f: 1, text: `Von E sind der Punkt ${ptx("P", P)} und ein Vektor n gegeben, der auf E senkrecht steht. Stelle eine Gleichung von E auf.`, hint: "Ein Punkt und ein Normalenvektor sind gegeben. Welche Form setzt beide ohne Umweg ein?", against: { 0: "Für die Parameterform fehlen dir zwei Richtungsvektoren der Ebene.", 2: "Für die Koordinatenform musst du noch d berechnen; die Normalenform braucht nur die gegebenen Größen." } },
    { f: 2, text: `Prüfe, ob der Punkt ${ptx("P", P)} in E liegt.`, hint: "Du musst einen Punkt in E einsetzen. Welche Form erlaubt das ohne Klammern und ohne Gleichungssystem?", against: { 0: "In der Parameterform müsstest du ein Gleichungssystem mit zwei Unbekannten lösen.", 1: "In der Normalenform bildest du erst die Differenz P − p; die Koordinatenform braucht nur das Einsetzen." } },
    { f: 2, text: "Bestimme die Spurpunkte von E.", hint: "Für Spurpunkte setzt du 2 Koordinaten gleich 0. Welche Form zeigt die Gleichung dafür direkt?", against: { 0: "In der Parameterform müsstest du für jede Achse ein Gleichungssystem lösen.", 1: "In der Normalenform müsstest du erst ausmultiplizieren; die Koordinatenform zeigt die Gleichung direkt." } },
    { f: 2, text: `Bestimme den Schnittpunkt der Geraden g mit E (g durch ${ptx("Q", Q)}).`, hint: "Beim Einsetzen der Geraden soll nur eine Unbekannte bleiben. Welche Form leistet das?", against: { 0: "Mit der Parameterform entsteht ein Gleichungssystem mit drei Unbekannten.", 1: "Die Normalenform enthält noch Klammern; die Koordinatenform ergibt nach dem Einsetzen nur eine Gleichung in t." } },
  ];
}
function guL1(rng: Rng): Draft | null {
  const bank = task1Bank(rng);
  const per: Task1[] = [0, 1, 2].map((f) => pick(rng, bank.filter((t) => t.f === f)));
  const order = shuffle(rng, per);
  const steps = order.map((t) => step("Welche Form der Ebenengleichung ist für diese Aufgabe am besten geeignet?", [text(t.text), mixChoice(rng, { text: FORMS[t.f] }, ([0, 1, 2] as Form[]).filter((x) => x !== t.f).map((x) => ({ text: FORMS[x], message: t.against[x], why: "Die günstigste Form richtet sich nach den gegebenen Angaben und der gesuchten Größe.", tag: "andere Form", rule: "Wähle die Form, die sich mit den gegebenen Angaben direkt aufstellen lässt." })))], t.hint, FORMS[t.f], [W("Antwort", `Am günstigsten ist die ${FORMS[t.f]}.`, t.f === 0 ? "E\\colon\\ \\vec{x}=\\vec{p}+r\\vec{u}+s\\vec{w}" : t.f === 1 ? "\\left(\\vec{x}-\\vec{p}\\right)\\cdot\\vec{n}=0" : "n_1x_1+n_2x_2+n_3x_3=d")]));
  return { intro: [], steps, context: `gu1-${order.map((t) => t.f).join("")}-${per.map((t) => bank.indexOf(t)).join("")}` };
}

interface Task2 { text: (r: Rng) => string; show?: (r: Rng) => Content[]; f: Form; hint: string; hint2: string; why: string[]; against: string[] }
const ptS = (p: readonly number[], n: string) => `${n}(${p.map((x) => String(x).replace("-", "−")).join(" | ")})`;
const paramShow = (r: Rng): Content[] => { const E = retry(() => { const n = randV(r, -3, 3, { maxZeros: 1 }); const E0 = plFromNormal(n, randV(r, -2, 4)); return !isZeroV(n) && E0.d !== 0 ? E0 : null; }); const p = anyPoint(E, r, -3, 5)!; const [u, w] = spannPair(E, r, { max: 2 }); return [planeGiven("E", p, u, w)]; };
const TASKS2: Task2[] = [
  { text: (r) => `Gesucht ist ein weiterer Punkt der Ebene durch ${ptS(pt3(r), "A")}, ${ptS(pt3(r), "B")} und ${ptS(pt3(r), "C")}.`, f: 0, hint: "Drei Punkte sind gegeben. Welche Form entsteht aus 2 Verbindungsvektoren ohne weitere Rechnung?", hint2: "Was sparst du dir, wenn du den weiteren Punkt direkt aus 2 Spannvektoren bildest?",
    why: ["Die Spannvektoren AB und AC sind sofort bekannt; dann genügt es, Zahlen für r und s einzusetzen.", "Die Parameterform enthält schon die Gleichung in x₁, x₂ und x₃, aus der man Punkte ablesen kann.", "In der Parameterform muss man zuerst das Vektorprodukt bilden, bevor ein Punkt entsteht."],
    against: ["Für die Normalenform brauchst du erst einen Normalenvektor aus dem Vektorprodukt.", "Für die Koordinatenform brauchst du erst das Vektorprodukt und danach d."] },
  { text: (r) => `Die Ebene E soll die Gerade g durch ${ptS(pt3(r), "P")} und den Punkt ${ptS(pt3(r), "Q")} enthalten (Q liegt nicht auf g).`, f: 0, hint: "Gerade g liefert Stützvektor und Richtung, Q einen zweiten Spannvektor. Welche Form braucht beides nur einzusetzen?", hint2: "Warum genügen Stützvektor und Richtung von g, um die Ebene aufzustellen?",
    why: ["Stützvektor und Richtung von g sind schon bekannt; nur ein zweiter Spannvektor muss berechnet werden.", "Die Normalenform ist sofort aufgestellt, weil der Richtungsvektor von g der Normalenvektor ist.", "Für die Koordinatenform genügt der Punkt P, die Richtung von g wird gar nicht gebraucht."],
    against: ["Für die Normalenform fehlt dir noch ein Normalenvektor, der erst berechnet werden müsste.", "Für die Koordinatenform fehlen dir der Normalenvektor und die Zahl d."] },
  { text: (r) => `Gesucht ist eine Ebene, die senkrecht auf der Geraden g steht und durch ${ptS(pt3(r), "P")} geht.`, f: 1, hint: "Der Richtungsvektor von g steht senkrecht auf E. Welche Form braucht nur ihn und P?", hint2: "Welche Zwischenrechnung entfällt, wenn du den Richtungsvektor von g als Normalenvektor nutzt?",
    why: ["Der Richtungsvektor von g ist direkt der Normalenvektor, der Ortsvektor von P der Stützvektor.", "Die Normalenform ist die kürzeste Schreibweise und deshalb bei jeder Aufgabe die beste Wahl.", "In der Normalenform lassen sich die Spurpunkte sofort ablesen, ohne zu rechnen."],
    against: ["Für die Parameterform müsstest du zwei Richtungsvektoren der Ebene erst bestimmen.", "Für die Koordinatenform musst du zusätzlich die Zahl d berechnen."] },
  { text: (r) => `Gesucht ist die Mittelebene der Strecke von ${ptS(pt3(r), "A")} nach ${ptS(pt3(r), "B")} (senkrecht halbierende Ebene).`, f: 1, hint: "Die Strecke AB steht senkrecht auf der Mittelebene. Welche Form setzt Richtung und Mittelpunkt direkt ein?", hint2: "Warum sind Mittelpunkt und Streckenrichtung hier genau die Bausteine der Ebene?",
    why: ["Der Vektor AB ist ein Normalenvektor, der Mittelpunkt der Strecke ein passender Stützpunkt.", "Die Mittelebene enthält die Strecke AB, deshalb ist AB ein Spannvektor der Ebene.", "Der Mittelpunkt wird als Normalenvektor gebraucht, die Richtung von AB als Stützvektor."],
    against: ["Zwei Spannvektoren in der Mittelebene zu finden ist umständlich.", "Für die Koordinatenform müsstest du n und d erst berechnen; die Normalenform liefert beides direkt."] },
  { text: (r) => `Von zehn Punkten, darunter ${ptS(pt3(r), "P")}, soll geprüft werden, welche in der Ebene E liegen.`, show: paramShow, f: 2, hint: "Viele Punkte sollen geprüft werden. Welche Form braucht pro Punkt nur einen Einsetzvorgang?", hint2: "Warum ist ein einmaliges Umformen für zehn Punkte günstiger als zehn Gleichungssysteme?",
    why: ["Nach einmaligem Umformen braucht jeder Punkt nur einen Einsetzvorgang statt eines Gleichungssystems.", "In der Parameterform genügt es, die Koordinaten der Punkte mit den Spannvektoren zu vergleichen.", "Die Koordinatenform enthält die Spannvektoren, mit denen man jeden Punkt erzeugen kann."],
    against: ["In der Parameterform müsstest du für jeden Punkt ein Gleichungssystem mit zwei Unbekannten lösen.", "In der Normalenform müsstest du für jeden Punkt erst die Differenz P − p bilden."] },
  { text: (r) => `Bestimme den Schnittpunkt der Geraden g durch ${ptS(pt3(r), "P")} mit der Ebene E.`, show: paramShow, f: 2, hint: "Beim Einsetzen der Geraden soll nur eine Unbekannte bleiben. Welche Form leistet das?", hint2: "Warum bleibt beim Einsetzen in eine Koordinatengleichung nur eine Unbekannte?",
    why: ["Setzt man g in eine Koordinatengleichung ein, bleibt nur eine Gleichung mit einer Unbekannten (t).", "Die Koordinatenform kommt ohne Vektorprodukt aus, wenn man sie aus der Parameterform herstellt.", "In der Koordinatenform kann man den Stützvektor von g einsetzen und sofort ablesen."],
    against: ["Mit der Parameterform entsteht ein Gleichungssystem mit drei Unbekannten (r, s und t).", "Die Normalenform enthält noch Klammern, die erst aufgelöst werden müssen."] },
];
const REASON = [
  "Der Stützvektor und die Spannvektoren sind schnell aufgestellt; weitere Punkte entstehen durch Einsetzen von Zahlen für r und s.",
  "Ein Normalenvektor und ein Punkt der Ebene sind schon bekannt oder sofort ablesbar; mehr braucht die Gleichung nicht.",
  "Die Aufgabe läuft auf das Einsetzen in nur eine Gleichung hinaus; es entsteht kein Gleichungssystem mit mehreren Unbekannten.",
];
function guL2(rng: Rng): Draft | null {
  const i = randInt(rng, 0, TASKS2.length - 1);
  const t = TASKS2[i];
  const wrongForms = ([0, 1, 2] as Form[]).filter((x) => x !== t.f);
  const txt = t.text(rng);
  const head: Content[] = [text(txt), ...(t.show ? t.show(rng) : [])];
  const s1 = step("Welche Form der Ebenengleichung ist hier am günstigsten?", [...head, mixChoice(rng, { text: FORMS[t.f] }, wrongForms.map((x, k) => ({ text: FORMS[x], message: t.against[k], why: "Die günstigste Form richtet sich nach den gegebenen Angaben und der gesuchten Größe.", tag: "andere Form", rule: "Wähle die Form, die die wenigsten Zwischenrechnungen braucht." })))], t.hint, FORMS[t.f], [W("Antwort", `Am günstigsten ist die ${FORMS[t.f]}.`)]);
  const s2 = step("Welche Begründung passt?", [...head, mixChoice(rng, { text: REASON[t.f] }, ([0, 1, 2] as Form[]).filter((x) => x !== t.f).map((x) => ({ text: REASON[x], message: "Diese Begründung gehört zu einer anderen Art von Aufgabe: Hier trifft sie nicht zu.", why: "Die Begründung muss zu den gegebenen Größen dieser Aufgabe passen.", tag: "Begründung passt nicht", rule: "Prüfe, welche Größen in der Aufgabe schon bekannt sind." })))], t.hint2, REASON[t.f], [W("Begründung", REASON[t.f])]);
  return { intro: [], steps: [s1, s2], context: `gu2-${i}` };
}

interface Sc3 { intro: string; given: (r: Rng, E: Pl, p: V3, u: V3, w: V3) => Content; s1: [string, string[]]; s2: [string, string[]]; count: number }
const COUNTS = ["genau einmal", "genau zweimal", "gar nicht"];
const SC3: Sc3[] = [
  { intro: "E ist in Parameterform gegeben. Du sollst prüfen, ob drei Punkte A, B, C in E liegen, und die Spurpunkte von E bestimmen.", given: (_r, _E, p, u, w) => planeGiven("E", p, u, w), count: 0,
    s1: ["Parameterform in Koordinatenform umformen", ["Koordinatenform in Parameterform umformen", "Parameterform in Normalenform umformen", "Parameterform mit einem zweiten Stützvektor neu schreiben"]],
    s2: ["Erst in Koordinatenform umformen, dann beide Teilaufgaben mit dieser Gleichung lösen.", ["Erst die Spurpunkte aus der Parameterform bestimmen, dann umformen und die Punktprobe machen.", "Für jede Teilaufgabe die Gleichung neu umformen und beide Male wieder ganz von vorn rechnen."]] },
  { intro: "E ist in Koordinatenform gegeben. Du sollst drei verschiedene Punkte von E angeben und eine Gerade angeben, die in E liegt.", given: (_r, E) => mt(texPl(E)), count: 0,
    s1: ["Koordinatenform in Parameterform umformen", ["Parameterform in Koordinatenform umformen", "Koordinatenform in Normalenform umformen", "Koordinatenform mit einem Faktor erweitern"]],
    s2: ["Erst in Parameterform umformen, dann beide Teilaufgaben mit den Spannvektoren lösen.", ["Erst die drei Punkte durch Probieren finden, dann umformen und die Gerade bestimmen.", "Für jede Teilaufgabe die Gleichung neu umformen und beide Male wieder ganz von vorn rechnen."]] },
  { intro: "E ist in Normalenform gegeben. Du sollst prüfen, ob drei Punkte in E liegen, und die Spurpunkte von E bestimmen.", given: (_r, E, p) => mt(texNormalForm(p, E.n, { name: "E" })), count: 0,
    s1: ["Normalenform in Koordinatenform umformen", ["Normalenform in Parameterform umformen", "Koordinatenform in Normalenform umformen", "Normalenform durch einen zweiten Punkt ergänzen"]],
    s2: ["Erst in Koordinatenform umformen (Skalarprodukt aus p und n), dann beide Teilaufgaben lösen.", ["Erst die Spurpunkte aus der Normalenform bestimmen, dann in Koordinatenform umformen.", "Für jede Teilaufgabe die Gleichung neu umformen und beide Male wieder ganz von vorn rechnen."]] },
  { intro: "E ist in Koordinatenform gegeben. Du sollst prüfen, ob drei Punkte in E liegen, und die Spurpunkte von E bestimmen.", given: (_r, E) => mt(texPl(E)), count: 2,
    s1: ["gar nicht umformen", ["Koordinatenform in Parameterform umformen", "Koordinatenform in Normalenform umformen", "Koordinatenform in eine zweite Gleichung verdoppeln"]],
    s2: ["Direkt mit der Koordinatengleichung rechnen: Einsetzen für die Punktprobe, Nullsetzen für die Spurpunkte.", ["Erst in Parameterform umformen, dann beide Teilaufgaben mit den Spannvektoren lösen und die Ergebnisse prüfen.", "Erst in Normalenform umformen, dann Punkte prüfen und anschließend die Spurpunkte berechnen, wie gewohnt."]] },
  { intro: "Zwei Ebenen E₁ und E₂ sind in Parameterform gegeben. Für jede Ebene sollst du prüfen, ob ein Punkt P in ihr liegt, und die Spurpunkte bestimmen.", given: (_r, _E, p, u, w) => { return mt(`\\begin{aligned}E_1\\colon\\ &\\vec{x}=${texVec(p)}+r\\cdot ${texVec(u)}+s\\cdot ${texVec(w)}\\\\E_2\\colon\\ &\\vec{x}=${texVec(addV(p, w))}+r\\cdot ${texVec(subV(u, w))}+s\\cdot ${texVec(u)}\\end{aligned}`); }, count: 1,
    s1: ["jede Ebene in Koordinatenform umformen", ["nur E₁ in Koordinatenform umformen", "beide Ebenen in Normalenform umformen", "beide Ebenen gleichsetzen und umformen"]],
    s2: ["Jede Ebene einmal in Koordinatenform umformen, dann Punktprobe und Spurpunkte mit der jeweiligen Gleichung.", ["Nur eine der beiden Ebenen umformen und die Ergebnisse danach einfach auf die andere übertragen.", "Beide Ebenen in Normalenform umformen und die Spurpunkte anschließend aus den Klammern ablesen."]] },
];
const SC3_H1 = [
  "E liegt in Parameterform vor; Punktprobe und Spurpunkte brauchen eine Gleichung ohne r und s. Welche Umformung bringt beide?",
  "Punkte und eine Gerade in E brauchst du ohne Gleichungssystem. Welche Form liefert beides aus E?",
  "Aus der Normalenform fehlt für Punktprobe und Spurpunkte noch eine Gleichung ohne Klammern. Welche Umformung leistet das?",
  "E liegt bereits in Koordinatenform vor. Was kannst du für Punktprobe und Spurpunkte direkt tun?",
  "Zwei Ebenen liegen in Parameterform vor. Welche Umformung brauchst du für beide Punktproben und Spurpunkte?",
];
const SC3_H2 = [
  "Beide Teilaufgaben brauchen dieselbe Form. Womit löst du sie, ohne zweimal umzuformen?",
  "Beide Teilaufgaben brauchen Spannvektoren. In welcher Reihenfolge kommst du mit einer Umformung aus?",
  "Beide Teilaufgaben brauchen dieselbe Gleichung. Was formst du zuerst um?",
  "Beide Teilaufgaben lassen sich mit derselben Gleichung lösen. Welche Reihenfolge ist günstig?",
  "Beide Ebenen brauchen dieselbe Behandlung. In welcher Reihenfolge formst du um?",
];
const SC3_H3 = [
  "Wie oft musst du E umformen, wenn beide Teilaufgaben dieselbe Gleichung nutzen?",
  "Wie oft musst du umformen, wenn Punkte und Gerade dieselbe Form brauchen?",
  "Wie oft musst du die Normalenform umformen, wenn beide Teilaufgaben dieselbe Gleichung nutzen?",
  "Prüfe für die Punktprobe und die Spurpunkte, ob die Koordinatenform schon ausreicht. Wie oft musst du dann umformen?",
  "Wie oft musst du umformen, wenn zwei Ebenen und je zwei Teilaufgaben vorliegen?",
];
function guL3(rng: Rng): Draft | null {
  const cls = randInt(rng, 0, 2);
  const pool = SC3.map((x, i) => [x, i] as const).filter(([x]) => x.count === cls);
  const [c, sc] = pick(rng, pool);
  const E: Pl = retry(() => { const n = randV(rng, -3, 3, { maxZeros: 1 }); const E0 = plFromNormal(n, randV(rng, -2, 4)); return !isZeroV(n) && E0.d !== 0 && Math.abs(E0.d) < 20 ? E0 : null; });
  const p = anyPoint(E, rng, -3, 5);
  if (!p) return null;
  const [u, w] = spannPair(E, rng, { max: 2 });
  const given = [text(c.intro), c.given(rng, E, p, u, w)];
  const s1 = step("Welche Umformung lohnt sich zuerst?", [...given, mixChoice(rng, { text: c.s1[0] }, c.s1[1].map((o) => ({ text: o, message: "Mit dieser Umformung kommst du bei dieser Aufgabe nicht am günstigsten voran.", why: "Entscheidend sind die vorliegende Form und die Form, die die Teilaufgaben brauchen.", tag: "Umformung", rule: "Forme in die Form um, die für alle Teilaufgaben gebraucht wird." })))], SC3_H1[sc], c.s1[0], [W("Antwort", c.s1[0] + ".")]);
  const s2 = step("In welcher Reihenfolge gehst du vor?", [...given, mixChoice(rng, { text: c.s2[0] }, c.s2[1].map((o) => ({ text: o, message: "Diese Reihenfolge führt zu unnötigem Mehraufwand.", why: "Jede Umformung soll nur einmal gemacht werden und allen Teilaufgaben dienen.", tag: "Reihenfolge", rule: "Erst umformen, dann alle Teilaufgaben mit derselben Gleichung lösen." })))], SC3_H2[sc], c.s2[0], [W("Reihenfolge", c.s2[0])]);
  const s3 = step("Wie oft musst du umformen?", [...given, fixedChoice(COUNTS, c.count, { 0: { message: "Prüfe, ob für alle Teilaufgaben schon eine passende Form vorliegt oder ob mehrere Ebenen betroffen sind.", why: "Umgeformt wird nur, wenn die vorliegende Form für eine Teilaufgabe nicht passt.", tag: "falsche Anzahl", rule: "Zähle die Ebenen, die in eine andere Form gebracht werden müssen." }, 1: { message: "Prüfe, wie viele Ebenen betroffen sind: Jede Ebene muss nur einmal umgeformt werden.", why: "Jede Ebene wird höchstens einmal umgeformt.", tag: "falsche Anzahl", rule: "Pro Ebene und Zielform höchstens eine Umformung." }, 2: { message: "Ganz ohne Umformen geht es hier nicht: Eine Form liegt nicht vor.", why: "Ohne passende Form muss mindestens einmal umgeformt werden.", tag: "falsche Anzahl", rule: "Passt keine vorliegende Form zu den Teilaufgaben, wird umgeformt." } })], SC3_H3[sc], COUNTS[c.count], [W("Anzahl", c.count === 2 ? "Es ist keine Umformung nötig." : c.count === 1 ? "Beide Ebenen sind in Parameterform, also wird zweimal umgeformt (je Ebene einmal)." : "Einmal umformen genügt.")])
  ;
  return { intro: [], steps: [s1, s2, s3], context: `gu3-${sc}` };
}
reg("ebene-umf-geeignete-form", guL1, guL2, guL3);

// ===========================================================================
// 4. ebene-nk-fehlersuche

const plus = (parts: Seg[][]): Seg[] => parts.flatMap((p, i) => (i ? (["+", ...p] as Seg[]) : p));
function fsL1(rng: Rng): Draft | null {
  const n = randV(rng, -3, 3, { maxZeros: 0 }), P = randV(rng, -3, 3, { maxZeros: 0 });
  if (n.every((x) => x > 0) || P.every((x) => x > 0)) return null;
  const terms = [0, 1, 2].map((i) => n[i] * P[i]);
  const d = terms.reduce((a, b) => a + b, 0);
  const negIdx = [0, 1, 2].filter((i) => terms[i] < 0);
  const r = randInt(rng, 1, 3);
  let Pv: number[] = [...P], t2 = [...terms], d2 = d, d3 = d;
  if (r === 1) { const i = pick(rng, [1, 2]); Pv = P.map((x, k) => (k === i ? P[0] : x)); t2 = terms.map((_, k) => n[k] * Pv[k]); d2 = d3 = t2.reduce((a, b) => a + b, 0); }
  if (r === 2) { if (!negIdx.length) return null; const i = pick(rng, negIdx); t2 = [...terms]; t2[i] = -t2[i]; d2 = d3 = t2.reduce((a, b) => a + b, 0); }
  if (r === 3) { d3 = -d; if (d === 0) return null; }
  if (d2 === d && r !== 3) return null;
  if (d === 0) return null;
  const wrongE = r === 3 ? d3 : d2;
  // Zeilen (Felder = Werte): (1) Produkte mit p, (2) Summe der Produkte, (3) Koordinatengleichung
  const rowD = R("d", "\\vec{n}\\cdot\\vec{p}");
  const rowP = (pv: readonly number[]) => R("", plus([0, 1, 2].map((k) => [tp(n[k]), "\\cdot ", G(pv[k], { par: true })])));
  const rowS = (ts: readonly number[], sum: number) => R("", [...plus(ts.map((t) => [G(t, { par: true })])), "=", G(sum)]);
  const rowE = (dv: number) => R(`E\\colon\\ ${texLhs(n)}`, [G(dv)]);
  const ok = [rowD, rowP(P), rowS(terms, d), rowE(d)];
  const lea = [rowD, rowP(Pv), rowS(t2, d2), rowE(d3)];
  const why = r === 1 ? "Eine Komponente von n wurde mit der falschen Koordinate von P multipliziert: Gleiche Komponenten werden multipliziert (n₁·p₁ + n₂·p₂ + n₃·p₃)." : r === 2 ? "Beim Addieren der Produkte wurde ein Vorzeichen falsch übernommen: Ein negatives Produkt bleibt negativ." : "Das Vorzeichen von d ist falsch: Die Gleichung enthält d = n · p, nicht −d.";
  const head = text(`Die Ebene E soll durch ${`P(${P.map((x) => String(x).replace("-", "−")).join(" | ")})`} gehen und den Normalenvektor n = ${vT(n)} haben. So wurde gerechnet:`);
  const intro = [head, rowsContent(lea)];
  const msgs: Record<number, { message: string; why?: string; tag?: string; rule?: string }> = {};
  [0, 1, 2, 3].forEach((row) => {
    if (row < r) msgs[row] = { message: "Diese Zeile ist richtig gerechnet; prüfe die Zeilen darunter.", why: "In dieser Zeile stimmt die Rechnung noch.", tag: "Zeile richtig", rule: "Vergleiche Zeile für Zeile: Die erste Abweichung ist die Fehlerzeile." };
    if (row > r) msgs[row] = { message: "Hier steht nur die Folge des Fehlers; der Fehler passiert schon weiter oben.", why: "Diese Zeile übernimmt den Fehler aus einer früheren Zeile.", tag: "Folgefehler", rule: "Die Fehlerzeile ist die erste Abweichung, nicht ihre Folge." };
  });
  const pStr = `P(${P.map((x) => String(x).replace("-", "−")).join(" | ")})`;
  const s1 = step("In welcher Zeile steckt der erste Fehler?", [...intro, fixedChoice(["Zeile 1", "Zeile 2", "Zeile 3", "Zeile 4"], r, msgs, "Rechne die Zeilen von oben her nach.")], `Rechne die Produkte in Zeile 1 mit ${vT(n)} und ${pStr} nach. Vergleiche dann Zeile für Zeile.`, `Zeile ${r + 1}`, [
    W("Fehler benennen", `In Zeile ${r + 1} steckt der erste Fehler: ${why}`, rowsTex(lea.slice(r, r + 1), 0, () => `(${r + 1})`)),
    W("Richtige Zeile", `So lautet Zeile ${r + 1} richtig:`, rowsTex(ok.slice(r, r + 1), 0, () => `(${r + 1})`)),
  ]);
  s1.hintRetry = `Rechne in Zeile 2 das erste Produkt nach: $${tn(n[0])}\\cdot ${tp(P[0])}=${tn(n[0] * P[0])}$. Dann gehst du zeilenweise weiter.`;
  void wrongE;
  const s2 = fixRowStep({ ok, lea, errRow: r, why, hint: `Multipliziere in Zeile ${r + 1} die 3 Komponenten paarweise und addiere dann die Produkte.` });
  s2.content = [head, ...s2.content];
  return { intro: [], steps: [s1, s2], context: `fs1-${r}` };
}
const FS2_OPT = ["Der Normalenvektor wurde aus dem Stützvektor abgelesen.", "Im Vektorprodukt ist ein Vorzeichen falsch.", "d wurde als Summe der Koordinaten berechnet."];
function fsL2(rng: Rng): Draft | null {
  const v = pick(rng, [0, 1, 2]);
  const optsShuf = FS2_OPT;
  const wrongMsg = ["Hier stimmt das Vektorprodukt oder der Normalenvektor; prüfe die Rechnung noch einmal.", "Prüfe die Rechnung noch einmal Zeile für Zeile."];
  void wrongMsg;
  const FS2_W = [["Das Skalarprodukt für d wurde falsch ausgerechnet.", "Das Vorzeichen von d wurde falsch gesetzt."], ["Die Vektoren u und w wurden falsch abgelesen.", "Die Komponenten wurden in der falschen Reihenfolge berechnet."], ["Der Normalenvektor wurde aus dem Stützvektor abgelesen.", "Das Vorzeichen von d wurde falsch gesetzt."]];
  const mkS1 = (intro: Content[], hint: string) => step("Welcher Fehler steckt in der Rechnung?", [...intro, mixChoice(rng, { text: optsShuf[v] }, FS2_W[v].map((t) => ({ text: t, message: "Diese Beschreibung passt nicht zu der Rechnung: Rechne Zeile für Zeile nach.", why: "Die Beschreibung muss zu der Stelle passen, an der die Rechnung von der richtigen abweicht.", tag: "falsche Stelle", rule: "Rechne Zeile für Zeile nach und benenne den ersten Unterschied." })))], hint, optsShuf[v], [W("Fehler", optsShuf[v])]);
  if (v === 0) {
    const p = randV(rng, -3, 3, { maxZeros: 1 }), n = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(p) || isZeroV(n) || p.join() === n.join() || isColl(p, n)) return null;
    const dW = dotV(p, p);
    const rN = (v: V3) => R("\\vec{n}", colSegs(v.map((x) => [G(x)])));
    const rD = [R("d", "\\vec{n}\\cdot\\vec{p}"), R("", p.map((x) => `${tp(x)}\\cdot ${tp(x)}`).join("+")), R("", `${tn(dW)}`)];
    const rE = R(`E\\colon\\ ${texLhs(p)}`, [`${tn(dW)}`]);
    const lea = [rN(p), ...rD, rE];
    const ok = [rN(n), ...rD, rE];
    const why = "Der Normalenvektor steht in der Normalengleichung hinter der Klammer; hier wurde der Stützvektor als Normalenvektor genommen.";
    const head: Content[] = [text("Aufgabe: Die Ebene E hat die Normalengleichung"), mt(texNormalForm(p, n)), text("Gesucht ist die Koordinatengleichung. So wurde gerechnet:")];
    const intro: Content[] = [...head, rowsContent(lea)];
    const s2 = fixRowStep({ ok, lea, errRow: 0, why, hint: `In $${texNormalForm(p, n)}$ steht der Normalenvektor hinter der Klammer. Welcher Vektor gehört in die erste Zeile?` });
    s2.content = [...head, ...s2.content];
    return { intro: [], steps: [mkS1(intro, `Vergleiche den Normalenvektor in der Rechnung mit dem hinter der Klammer in $${texNormalForm(p, n)}$. Welcher Vektor wurde eingesetzt?`), s2], context: "fs2-a" };
  }
  if (v === 1) {
    const u = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(u) || isZeroV(w) || isColl(u, w)) return null;
    const c = crossV(u, w);
    const k = retry(() => { const i = randInt(rng, 0, 2); return c[i] !== 0 ? i : null; });
    const shown = [...c] as V3; shown[k] = -shown[k];
    if (c.some((x) => Math.abs(x) > 12)) return null;
    const rC = (v: V3) => R("\\vec{n}", "\\vec{u}\\times\\vec{w}", `=${texCrossNum(u, w)}`, ["=", ...colSegs(v.map((x) => [G(x)]))]);
    const lea = [rC(shown)], ok = [rC(c)];
    const why = `Die ${["erste", "zweite", "dritte"][k]} Komponente hat das falsche Vorzeichen: Die Komponenten des Vektorprodukts sind Produkt minus Produkt, die Indizes laufen zyklisch.`;
    const head: Content[] = [text("Aufgabe: Bestimme einen Normalenvektor der Ebene mit den Spannvektoren u und w. So wurde gerechnet:"), mt(`\\vec{u}=${texVec(u)},\\ \\vec{w}=${texVec(w)}`)];
    const intro: Content[] = [...head, rowsContent(lea)];
    const s2 = fixRowStep({ ok, lea, errRow: 0, why, hint: `Rechne jede Komponente von $${vH(u)}$×$${vH(w)}$ mit der Kreuzregel nach. Bei welcher stimmt die Reihenfolge der Produkte nicht?` });
    s2.content = [...head, ...s2.content];
    s2.worked = [...cross3Lines(u, w, c, "\\vec{u}", "\\vec{w}"), ...(s2.worked ?? [])];
    return { intro: [], steps: [mkS1(intro, `Rechne die drei Komponenten von ${vT(u)}×${vT(w)} einzeln nach. Bei welcher stimmt das Ergebnis nicht?`), s2], context: "fs2-b" };
  }
  const n = randV(rng, -3, 3, { maxZeros: 1 }), P = randV(rng, -3, 4, { maxZeros: 1 });
  const d = dotV(n, P), dW = P.reduce((a, b) => a + b, 0);
  if (isZeroV(n) || isZeroV(P) || d === dW || d === 0) return null;
  const rLea = R("d", [...plus(P.map((x) => [tp(x)])), "=", G(dW)]);
  const rOk = R("d", [n.map((x, i) => `${tp(x)}\\cdot ${tp(P[i])}`).join("+"), "=", G(d)]);
  const rE = (dv: number) => R(`E\\colon\\ ${texLhs(n)}`, [`${tn(dv)}`]);
  const lea = [rLea, rE(dW)], ok = [rOk, rE(d)];
  const why = "d ist das Skalarprodukt von n und p (gleiche Komponenten multiplizieren, Produkte addieren), nicht die Summe der Koordinaten von P.";
  const pStr = `P(${P.map((x) => String(x).replace("-", "−")).join(" | ")})`;
  const head: Content[] = [text(`Aufgabe: Die Ebene E geht durch ${pStr} und hat den Normalenvektor n = ${vT(n)}. So wurde gerechnet:`)];
  const intro: Content[] = [...head, rowsContent(lea)];
  const s2 = fixRowStep({ ok, lea, errRow: 0, why, hint: `Bilde $\\vec{n}\\cdot\\vec{p}$ mit ${vT(n)} und ${pStr}. Welche Zahl muss für d stehen?` });
  s2.content = [...head, ...s2.content];
  return { intro: [], steps: [mkS1(intro, `Vergleiche die Zeile für d mit $\\vec{n}\\cdot\\vec{p}$ aus ${vT(n)} und ${pStr}. Welche Zahl muss d sein?`), s2], context: "fs2-c" };
}

const ERR3 = ["kein Fehler", "Im Vektorprodukt ist ein Vorzeichen falsch.", "d wurde mit dem falschen Vektor berechnet.", "Der Normalenvektor wurde nicht aus den Verbindungsvektoren gebildet.", "Das Vorzeichen von d ist falsch."];
function fsL3(rng: Rng): Draft | null {
  const A = randV(rng, -2, 3), B = addV(A, randV(rng, -3, 3, { maxZeros: 1 })), C = addV(A, randV(rng, -3, 3, { maxZeros: 1 }));
  const u = subV(B, A), w = subV(C, A);
  if (isZeroV(u) || isZeroV(w) || isColl(u, w)) return null;
  const c = crossV(u, w);
  const d = dotV(c, A);
  const cross2 = crossV(A, B);
  if (c.some((x) => Math.abs(x) > 12) || c[1] === 0 || d === 0 || isZeroV(cross2) || isColl(cross2, c) || isZeroV(A) || isColl(A, B)) return null;
  const kinds = coin(rng) || rng() < 0.3 ? shuffle(rng, [0, 1, 2, 3, 4]).slice(0, 3) : shuffle(rng, [1, 2, 3, 4]).slice(0, 3);
  const sols = kinds.map((kd) => {
    let n = c, dd = d, nLine = `\\vec{n}=\\overrightarrow{AB}\\times\\overrightarrow{AC}`, dLine = "\\vec{n}\\cdot\\vec{a}", dBase: readonly number[] = A;
    if (kd === 1) { n = [c[0], -c[1], c[2]]; dd = dotV(n, A); }
    if (kd === 2) { dd = dotV(c, u); dLine = "\\vec{n}\\cdot\\overrightarrow{AB}"; dBase = u; }
    if (kd === 3) { n = cross2; dd = dotV(n, A); nLine = "\\vec{n}=\\vec{a}\\times\\vec{b}"; }
    if (kd === 4) { dd = -d; }
    if (kd === 0) { const g = gcdV(c); if (g > 1) { n = mulV(c, 1 / g); dd = d / g; } }
    const dRow = kd === 4 ? `d&=-\\left(${dLine}\\right)=${tn(dd)}` : `d&=${dLine}\\\\&=${texDotBr(n, dBase)}\\\\&=${tn(dd)}`;
    return { kd, n, dd, tex: [`${nLine}=${texVec(n)}`, `\\begin{aligned}${dRow}\\end{aligned}`, texPl({ n, d: dd }, "E")] };
  });
  const bad = sols.some((s) => s.kd !== 0 && (s.kd === 4 ? s.dd === d : (s.kd === 2 ? s.dd === d : isColl(s.n, c) && s.dd === d))) || sols.some((s) => s.kd === 1 && isColl(s.n, c));
  if (bad || sols.some((s) => s.kd === 3 && (s.n.join() === c.join()))) return null;
  const names = ["A", "B", "C"].map((x) => `Lösung ${x}`);
  const aStr = `A(${A.map((x) => String(x).replace("-", "−")).join(" | ")})`;
  const intro: Content[] = [text(`Aufgabe: Bestimme eine Koordinatengleichung der Ebene durch ${aStr}, ${`B(${B.map((x) => String(x).replace("-", "−")).join(" | ")})`} und ${`C(${C.map((x) => String(x).replace("-", "−")).join(" | ")})`}.`)];
  sols.forEach((s, i) => { intro.push(text(`**${names[i]}**`)); s.tex.forEach((t) => intro.push(mt(t))); });
  const steps = sols.map((s, i) => step(`Welcher Fehler steckt in ${names[i]}?`, [mixChoice(rng, { text: ERR3[s.kd] }, ERR3.filter((_, j) => j !== s.kd).map((t) => ({ text: t, message: "Diese Beschreibung passt nicht: Rechne die Lösung Zeile für Zeile nach.", why: "Die Beschreibung muss zu der Stelle passen, an der die Lösung von der richtigen Rechnung abweicht.", tag: "falsche Stelle", rule: "Prüfe Normalenvektor, d und Gleichung in dieser Reihenfolge." })))], `Prüfe $\\vec{n}$ gegen die Verbindungsvektoren von ${aStr} aus. Stimmt danach $d=\\vec{n}\\cdot\\vec{a}$?`, ERR3[s.kd], [
    W("Richtig ist", "Normalenvektor aus den Verbindungsvektoren, d mit dem Ortsvektor von A.", `\\begin{aligned}\\vec{n}&=\\overrightarrow{AB}\\times\\overrightarrow{AC}=${texVec(c)}\\\\d&=\\vec{n}\\cdot\\vec{a}\\\\&=${texDotBr(c, A)}\\\\&=${tn(d)}\\end{aligned}`),
    W("Ergebnis", s.kd === 0 ? "Diese Lösung ist richtig (gekürzte Form des richtigen Ergebnisses)." : `Fehler: ${ERR3[s.kd]}`, s.kd === 0 ? `${texPl({ n: c, d }, "E")}` : undefined),
  ]));
  return { intro, steps, context: `fs3-${kinds.join("")}` };
}
reg("ebene-nk-fehlersuche", fsL1, fsL2, fsL3);
void D$; void nf; void txtPl; void texPt; void texLhs; void plFromNormal; void addV;
