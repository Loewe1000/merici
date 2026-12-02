// Jahrgang 12/13 · Kapitel 7.4 (Datei k12-k7c): schnittw-sonderfaelle, schnittw-parameter.
// Siehe scratchpad q/DESIGN-KAP7.md (7.4).

import { mergeSteps } from "./util-k12-k7a";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { BlockDef, Content, Rng } from "../types";
import {
  W, step, tn, pick, shuffle, coin, retry, DEG, numStep, fe, dotV, n2V, angData, angTex, fm, prodForm, formField, isSq, sqrtInt, prodLine, lenLine, dotLine, alignedRows, texSurd, sqrtForm, dl, mx, mt,
  type V3, type Mistake,
  vn, withRetry, firstDotHint, magnitudeHint, squareSumHint,
} from "./util-k12-k7c";
import { regIn, singleFixed, choiceOf, texVec, makeAnglePair, randV, normalVec } from "./util-k12-k7";
import type { WorkedLine } from "../types";
import { lineAngleFig, planesAngleFig } from "./util-k12-k7bild";

export const sw3Blocks: BlockDef[] = [];
const reg = regIn(sw3Blocks);

type Sit = "gg" | "ee" | "ge";
const SIT_NAME: Record<Sit, string> = { gg: "zwei Geraden", ee: "zwei Ebenen", ge: "Gerade und Ebene" };

// ===========================================================================
// 1. schnittw-sonderfaelle

/** exakte Werte: sin/cos der Sonderwinkel als TeX und als Text */
const SPECIAL: { deg: number; sin: string; cos: string; sinT: string; cosT: string }[] = [
  { deg: 0, sin: "0", cos: "1", sinT: "0", cosT: "1" },
  { deg: 30, sin: "\\frac{1}{2}", cos: "\\frac{\\sqrt{3}}{2}", sinT: "½", cosT: "½√3" },
  { deg: 45, sin: "\\frac{\\sqrt{2}}{2}", cos: "\\frac{\\sqrt{2}}{2}", sinT: "½√2", cosT: "½√2" },
  { deg: 60, sin: "\\frac{\\sqrt{3}}{2}", cos: "\\frac{1}{2}", sinT: "½√3", cosT: "½" },
  { deg: 90, sin: "1", cos: "0", sinT: "1", cosT: "0" },
];
const sp = (deg: number) => SPECIAL.find((s) => s.deg === deg)!;

function sfL1(rng: Rng) {
  const sit = pick(rng, ["ge", "ee", "gg"] as Sit[]);
  const fn = sit === "ge" ? "sin" : "cos";
  const r = rng();
  const target = r < 0.28 ? 30 : r < 0.56 ? 45 : r < 0.84 ? 60 : pick(rng, [0, 90]);
  const tex = fn === "sin" ? sp(target).sin : sp(target).cos;
  const text = fn === "sin" ? sp(target).sinT : sp(target).cosT;
  const options = [0, 30, 45, 60, 90];
  const pool = options.filter((o) => o !== target);
  const swap = 90 - target;
  const others = shuffle(rng, pool.filter((o) => o !== swap));
  const wr = swap !== target ? [swap, ...others.slice(0, 2)] : others.slice(0, 3);
  const picks = [target, ...wr].sort((a, b) => a - b);
  const opts = picks.map((o) => {
    if (o === target) return { text: `${o}°` };
    const val = fn === "sin" ? sp(o).sinT : sp(o).cosT;
    const msg = o === swap && swap !== target
      ? `${fn === "sin" ? "sin" : "cos"}(${o}°) = ${val}, nicht ${text}. Sinus und Kosinus sind bei ${target}° und ${o}° vertauscht: Schau noch einmal auf die Werte der Tabelle.`
      : `Für ${o}° gilt ${fn}(${o}°) = ${val}, nicht ${text}.`;
    return { text: `${o}°`, message: msg, why: `${fn}(α) = ${text} gehört zu ${target}°, nicht zu ${o}°.`, next: "Prüfe die Werte für 0°, 30°, 45°, 60°, 90°.", short: `Richtig: α = ${target}°.` };
  });
  const ch = singleFixed(opts, picks.indexOf(target), 0);
  const INTROS: Record<Sit, string[]> = {
    ge: ["Für den Schnittwinkel α einer Geraden und einer Ebene gilt:", "Eine Gerade schneidet eine Ebene unter dem Winkel α. Es gilt:", "Der Schnittwinkel α von Gerade und Ebene erfüllt:"],
    ee: ["Für den Schnittwinkel α zweier Ebenen gilt:", "Zwei Ebenen schneiden sich unter dem Winkel α. Es gilt:", "Der Schnittwinkel α der Ebenen erfüllt:"],
    gg: ["Für den Schnittwinkel α zweier Geraden gilt:", "Zwei Geraden schneiden sich unter dem Winkel α. Es gilt:", "Der Schnittwinkel α der Geraden erfüllt:"],
  };
  const intro = pick(rng, INTROS[sit]);
  const s = step(`${intro}`, [mt(`\\${fn}(\\alpha)=${tex}`), ch], `Rechne ${fn}(0°), ${fn}(30°), ${fn}(45°), ${fn}(60°) und ${fn}(90°) nach. Welcher Wert stimmt mit ${text} überein?`, `${target}°`, [W("Wert erkennen", `Der Schnittwinkel liegt zwischen 0° und 90°. ${fn === "sin" ? "sin" : "cos"}(${target}°) = ${text}.`, `\\${fn}(${target}${DEG})=${tex}\\ \\Rightarrow\\ \\alpha=${angTex(target)}`)]);
  return { intro: [], steps: [s], context: `sf1-${sit}-${target}` };
}

// Vektoren mit Komponenten −3 … 3; Paare mit ganzzahligem Produkt der Beträge (|a|·|b| = √(|a|²·|b|²))
const IV: V3[] = [];
for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if (a || b || c) IV.push([a, b, c]);
const nz = (v: V3): number => v.filter((x) => x !== 0).length;
function pairsWhere(pred: (a: V3, b: V3, prod: number, dot: number) => boolean): [V3, V3][] {
  const out: [V3, V3][] = [];
  for (const a of IV) for (const b of IV) {
    if (nz(a) + nz(b) < 3) continue;
    const pp = n2V(a) * n2V(b);
    if (!isSq(pp)) continue;
    const prod = Math.sqrt(pp), dot = dotV(a, b);
    if (pred(a, b, prod, dot)) out.push([a, b]);
  }
  return out;
}
let PAIR_HALF: [V3, V3][] | null = null, PAIR_ORTH: [V3, V3][] | null = null, PAIR_PAR: [V3, V3][] | null = null;
const pairHalf = () => (PAIR_HALF ??= pairsWhere((_a, _b, p, d) => Math.abs(2 * Math.abs(d) - p) < 1e-9 && p >= 2));
const pairOrth = () => (PAIR_ORTH ??= pairsWhere((_a, _b, _p, d) => d === 0));
const pairPar = () => (PAIR_PAR ??= pairsWhere((a, b, p, d) => Math.abs(Math.abs(d) - p) < 1e-9 && !a.every((x, i) => Math.abs(x) === Math.abs(b[i]))));
const NAMES: Record<Sit, [string, string]> = { gg: ["u", "v"], ee: ["n_1", "n_2"], ge: ["u", "n"] };
const TXT: Record<Sit, [string, string]> = { gg: ["u", "v"], ee: ["n₁", "n₂"], ge: ["u", "n"] };
function introVec(sit: Sit, a: V3, b: V3): Content {
  const [na, nb] = NAMES[sit];
  const lead = { gg: "Zwei Geraden haben die Richtungsvektoren", ee: "Zwei Ebenen haben die Normalenvektoren", ge: "Eine Gerade hat den Richtungsvektor u, die Ebene den Normalenvektor n:" }[sit];
  void lead;
  return mt(`\\begin{aligned}&${vn(na)}=${texVec(a)}\\\\&${vn(nb)}=${texVec(b)}\\end{aligned}`);
}
const introText = (sit: Sit): Content => ({ t: "text", parts: [{ gg: "Gegeben sind die Richtungsvektoren zweier Geraden. Bestimme den Schnittwinkel.", ee: "Gegeben sind die Normalenvektoren zweier Ebenen. Bestimme den Schnittwinkel.", ge: "Gegeben sind der Richtungsvektor einer Geraden und der Normalenvektor einer Ebene. Bestimme den Schnittwinkel." }[sit]] });

function sfL2(rng: Rng) {
  const sit = pick(rng, ["ge", "ee", "gg"] as Sit[]);
  const kindR = rng();
  const special = kindR < 0.2 ? "lage" : "half";
  const [na, nb] = TXT[sit];
  if (special === "lage") {
    const orth = coin(rng);
    const [a0, b0] = pick(rng, orth ? pairOrth() : pairPar());
    const sgn = coin(rng) ? 1 : -1;
    const a = a0, b = b0.map((x) => x * sgn) as V3;
    const dot = dotV(a, b);
    const prod = sqrtInt(n2V(a) * n2V(b));
    const s1 = withRetry(step(`Berechne das Skalarprodukt ${na} · ${nb}.`, [introVec(sit, a, b), mx().t(`${vn(NAMES[sit][0])}\\cdot${vn(NAMES[sit][1])}=`).num(dot, [fe(prod, "Das ist das Produkt der Beträge, nicht das Skalarprodukt. Multipliziere gleiche Komponenten und addiere.", "Gleiche Komponenten multiplizieren und addieren.", 0)].filter((m) => m.value !== dot), { width: 3 }).done("left")], `${na} = (${a.map(fm).join(" | ")}), ${nb} = (${b.map(fm).join(" | ")}): Welche Vorzeichen haben die 3 Produkte?`, fm(dot), [W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine(NAMES[sit][0], NAMES[sit][1], a, b))]), firstDotHint(a, b, dot));
    // Lage: orthogonal (dot = 0) oder parallel (|dot| = |a||b|)
    const objs = sit === "gg" ? ["Die Geraden", "die Geraden"] : sit === "ee" ? ["Die Ebenen", "die Ebenen"] : ["Die Gerade", "die Gerade"];
    // Winkel: Schnittwinkel 0° oder 90°
    const angle = sit === "ge" ? (orth ? 0 : 90) : orth ? 90 : 0;
    // je Option eine kurze, mittlere oder lange Fassung (zufällig verteilt): die Länge verrät nichts
    const VAR: Record<Sit, Record<number, string[]>> = {
      ge: {
        0: ["Die Gerade ist parallel zu E (oder liegt in E): 0°.", "Die Gerade verläuft parallel zu E oder liegt in E: 0°.", "Die Gerade verläuft parallel zu E oder liegt sogar ganz in der Ebene E: 0°."],
        90: ["Die Gerade steht senkrecht auf E: 90°.", "Die Gerade steht senkrecht auf E und durchstößt E: 90°.", "Die Gerade steht senkrecht auf E, ihr Richtungsvektor ist parallel zu n: 90°."],
        45: ["Die Gerade schneidet E schräg: 45°.", "Die Gerade schneidet E schräg unter dem Winkel von 45°.", "Die Gerade schneidet E schräg, der Schnittwinkel beträgt genau 45°, nicht mehr."],
      },
      ee: {
        0: ["Die Ebenen sind parallel (oder gleich): 0°.", "Die Ebenen sind parallel zueinander oder gleich: 0°.", "Die Ebenen sind parallel zueinander oder sogar dieselbe Ebene: 0°."],
        90: ["Die Ebenen stehen senkrecht aufeinander: 90°.", "Die Ebenen stehen genau senkrecht aufeinander: 90°.", "Die Ebenen stehen senkrecht aufeinander, ihre Normalenvektoren sind orthogonal: 90°."],
        45: ["Die Ebenen schneiden sich unter 45°.", "Die Ebenen schneiden sich schräg unter dem Winkel 45°.", "Die Ebenen schneiden sich schräg, der Schnittwinkel beträgt genau 45°, nicht mehr."],
      },
      gg: {
        0: ["Die Geraden sind parallel (oder gleich): 0°.", "Die Geraden sind parallel zueinander oder gleich: 0°.", "Die Geraden sind parallel zueinander oder sogar dieselbe Gerade: 0°."],
        90: ["Die Geraden stehen senkrecht aufeinander: 90°.", "Die Geraden stehen genau senkrecht aufeinander: 90°.", "Die Geraden stehen senkrecht aufeinander, ihre Richtungsvektoren sind orthogonal: 90°."],
        45: ["Die Geraden schneiden sich unter 45°.", "Die Geraden schneiden sich schräg unter dem Winkel 45°.", "Die Geraden schneiden sich schräg, der Schnittwinkel beträgt genau 45°, nicht mehr."],
      },
    };
    const perm = shuffle(rng, [0, 1, 2]);
    const lenIdx: Record<number, number> = { 0: perm[0], 90: perm[1], 45: perm[2] };
    const txt = (ang: number) => VAR[sit][ang][lenIdx[ang]];
    const msgOf = (ang: number): string => {
      const fnn = sit === "ge" ? "sin" : "cos";
      if (ang === 45) return `45° würde ${fnn}(α) = ½√2 bedeuten; hier ist das Skalarprodukt ${orth ? "0" : "±|a|·|b|"}.`;
      if (sit === "ge") return orth ? "Aus u·n = 0 folgt u ⊥ n: g verläuft parallel zu E, steht aber nicht senkrecht auf E." : "Aus |u·n| = |u|·|n| folgt u ∥ n: g steht senkrecht auf E, ist aber nicht parallel zu E.";
      return orth ? "Das Skalarprodukt ist 0: Die Vektoren stehen senkrecht aufeinander (90°), sie sind nicht parallel." : "Es gilt |a·b| = |a|·|b|: Die Vektoren sind parallel (0°), sie stehen nicht senkrecht aufeinander.";
    };
    const rightOpt = txt(angle);
    const wr = [0, 90, 45].filter((x) => x !== angle).map((x) => ({ text: txt(x), message: msgOf(x), why: "Aus dem Skalarprodukt folgt die Lage der Vektoren.", next: "Welche Lage folgt aus dem Skalarprodukt?", short: `Richtig: ${rightOpt}` }));
    const s2 = step("Welche Lage folgt daraus?", [choiceOf(rng, rightOpt, wr, 0)], orth ? "Skalarprodukt 0 heißt: Die Vektoren stehen senkrecht aufeinander." : `Ist |a·b| = |a|·|b|, so sind die Vektoren parallel (cos = ±1).${sit === "ge" ? " Bei Gerade und Ebene: u ∥ n bedeutet, g steht senkrecht auf E." : ""}`, rightOpt, [W("Lage", orth ? "u·n = 0 bedeutet u ⊥ n." : "Parallele Vektoren: cos = ±1.", orth ? `${vn(NAMES[sit][0])}\\cdot${vn(NAMES[sit][1])}=0\\ \\Rightarrow\\ ${vn(NAMES[sit][0])}\\perp${vn(NAMES[sit][1])}` : `\\left|${vn(NAMES[sit][0])}\\cdot${vn(NAMES[sit][1])}\\right|=${tn(prod)}=\\left|${vn(NAMES[sit][0])}\\right|\\cdot\\left|${vn(NAMES[sit][1])}\\right|`)]);
    void objs;
    return { intro: [introText(sit)], steps: [s1, s2], context: `sf2-lage-${sit}-${orth ? "o" : "p"}` };
  }
  // cos oder sin = ½
  const [a0, b0] = pick(rng, pairHalf());
  const neg = coin(rng);
  const b = (neg ? b0.map((x) => x * (dotV(a0, b0) > 0 ? -1 : 1)) : b0.map((x) => x * (dotV(a0, b0) > 0 ? 1 : -1))) as V3;
  const a = a0;
  const d = angData(a, b, sit === "ge" ? "sin" : "cos");
  const prod = sqrtInt(d.la2 * d.lb2);
  if (Math.abs(d.deg - (sit === "ge" ? 30 : 60)) > 1e-6) return null;
  const alpha = sit === "ge" ? 30 : 60;
  const fn = sit === "ge" ? "\\sin" : "\\cos";
  const s1 = withRetry(step(`Berechne das Skalarprodukt ${na} · ${nb} (mit Vorzeichen).`, [introVec(sit, a, b), mx().t(`${vn(NAMES[sit][0])}\\cdot${vn(NAMES[sit][1])}=`).num(d.dot, [fe(d.adot, "Hier noch ohne Betragsstriche: Das Vorzeichen bleibt stehen.", "Rechne mit den Vorzeichen.", 0,
    "Im Skalarprodukt bleibt das Vorzeichen stehen; der Betrag kommt erst in der Formel.", `Richtig: a·b = ${d.dot}.`, "Betrag zu früh", "Erst das Skalarprodukt mit Vorzeichen bilden."), fe(prod, "Das ist das Produkt der Beträge, nicht das Skalarprodukt.", "Gleiche Komponenten multiplizieren und addieren.", 0,
    "Das Produkt der Beträge ist keine Summe gleicher Komponenten.", `Richtig: a·b = ${d.dot}.`, "Beträge multipliziert", "Skalarprodukt: Komponente mal Komponente, dann addieren.")].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], `${na} = (${a.map(fm).join(" | ")}), ${nb} = (${b.map(fm).join(" | ")}): Welche Vorzeichen haben die 3 Produkte?`, fm(d.dot), [W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine(NAMES[sit][0], NAMES[sit][1], a, b))]), firstDotHint(a, b, d.dot));
  const s2 = withRetry(step(`Berechne das Produkt der Beträge |${na}| · |${nb}|.`, [mx().t(`\\left|${vn(NAMES[sit][0])}\\right|\\cdot\\left|${vn(NAMES[sit][1])}\\right|=`).num(prod, [fe(d.adot, "Das ist der Betrag des Skalarprodukts. Gesucht sind die Beträge der Vektoren, multipliziert.", "|v| = √(v₁² + v₂² + v₃²).", 0,
    "Der Betrag des Skalarprodukts ist nicht das Produkt der Beträge.", `Richtig: |a|·|b| = ${prod}.`, "Skalarprodukt statt Beträge", "|v| = √(v₁²+v₂²+v₃²), dann multiplizieren.")].filter((m) => m.value !== prod), { width: 3 }).done("left")], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Wie multiplizierst du die beiden Wurzeln?", fm(prod), [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine(NAMES[sit][0], a), lenLine(NAMES[sit][1], b), prodLine(NAMES[sit][0], NAMES[sit][1], d.la2, d.lb2)]))]), magnitudeHint(TXT[sit][0], TXT[sit][1], d.la2, d.lb2, prod));
  const mis: Mistake[] = [fe(90 - alpha, `Sinus und Kosinus sind vertauscht: ${sit === "ge" ? "Bei Gerade und Ebene gilt sin(α) = ½, also α = 30° (sin(30°) = ½)." : "Bei zwei Geraden bzw. Ebenen gilt cos(α) = ½, also α = 60° (cos(60°) = ½)."}`, "sin(30°) = ½ und cos(60°) = ½.", 0,
    sit === "ge" ? "Bei Gerade und Ebene steht der Sinus im Zähler." : "Zwischen zwei Geraden bzw. Ebenen steht der Kosinus im Zähler.", `Richtig: α = ${alpha}°.`, "sin statt cos", sit === "ge" ? "Gerade–Ebene: sin(α) = |u·n| : (|u|·|n|)." : "Gerade–Gerade/Ebene–Ebene: cos(α) = |n₁·n₂| : (|n₁|·|n₂|).")];
  if (d.dot < 0 && sit !== "ge") mis.push(fe(180 - alpha, "Das Skalarprodukt ist negativ: Das ist der stumpfe Winkel der Vektoren. Der Schnittwinkel ist höchstens 90° (Betrag).", "Nimm den Betrag des Skalarprodukts.", 0,
    "Das Skalarprodukt ist negativ: Ohne Betrag erhält man den stumpfen Winkel.", `Richtig: α = ${alpha}°.`, "Betrag vergessen", "Der Schnittwinkel ist höchstens 90°."));
  const s3 = numStep({
    instr: "Berechne den Schnittwinkel (exakter Wert).", lead: "\\alpha=", unit: "°", answer: alpha, width: 4, mistakes: mis.filter((m) => m.value !== alpha),
    hint: `Der Bruch ist 1/2. Welcher Winkel gehört bei ${sit === "ge" ? "sin(α)" : "cos(α)"} dazu?`,
    expl: `Der Winkel ist ${alpha}°, denn ${fn === "\\sin" ? "sin(30°) = ½" : "cos(60°) = ½"}.`,
    worked: [W(fn === "\\sin" ? "Sinus" : "Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge, gekürzt.", `${fn}(\\alpha)=\\frac{\\left|${tn(d.dot)}\\right|}{${tn(prod)}}=\\frac{${tn(d.adot)}}{${tn(prod)}}=\\frac{1}{2}`), W("Winkel", fn === "\\sin" ? "sin(30°) = ½." : "cos(60°) = ½.", `\\alpha=${angTex(alpha)}`)],
  });
  return { intro: [introText(sit)], steps: [s1, s2, s3], context: `sf2-half-${sit}` };
}

const QUOT_OPTS = [
  { v: "half", tex: "\\frac{1}{2}", t: "½" },
  { v: "r2", tex: "\\frac{\\sqrt{2}}{2}", t: "½√2" },
  { v: "r3", tex: "\\frac{\\sqrt{3}}{2}", t: "½√3" },
  { v: "one", tex: "1", t: "1" },
];
function sfL3(rng: Rng) {
  const sit = pick(rng, ["ge", "ee", "gg"] as Sit[]);
  const c2: [number, number] = coin(rng) ? [1, 2] : [3, 4];
  let pairAV: { a: V3; v: V3 };
  try { pairAV = makeAnglePair(rng, { cos2: c2, maxA: 3, maxV: 4 }); } catch { return null; }
  const { a, v } = pairAV;
  const neg = coin(rng);
  const b = v.map((x) => x * ((dotV(a, v) < 0) === neg ? 1 : -1)) as V3;
  const d = angData(a, b, sit === "ge" ? "sin" : "cos");
  if (isSq(d.la2 * d.lb2) || d.dot === 0) return null;
  const form = prodForm(d.la2, d.lb2);
  if (form.kind !== "root") return null;
  const [na, nb] = TXT[sit];
  const fn = sit === "ge" ? "\\sin" : "\\cos";
  const exact = c2[0] === 1 ? "r2" : "r3";
  const alpha = sit === "ge" ? (exact === "r2" ? 45 : 60) : exact === "r2" ? 45 : 30;
  const s1 = withRetry(step(`Berechne das Skalarprodukt ${na} · ${nb} (mit Vorzeichen).`, [introVec(sit, a, b), mx().t(`${vn(NAMES[sit][0])}\\cdot${vn(NAMES[sit][1])}=`).num(d.dot, [fe(d.adot, "Hier noch ohne Betragsstriche: Das Vorzeichen bleibt stehen.", "Rechne mit den Vorzeichen.", 0,
    "Im Skalarprodukt bleibt das Vorzeichen stehen; der Betrag kommt erst in der Formel.", `Richtig: a·b = ${d.dot}.`, "Betrag zu früh", "Erst das Skalarprodukt mit Vorzeichen bilden.")].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], "Je 3 Komponenten: Multipliziere gleiche Komponenten mit Vorzeichen und addiere.", fm(d.dot), [W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine(NAMES[sit][0], NAMES[sit][1], a, b))]), firstDotHint(a, b, d.dot));
  const s2 = step(`Berechne das Produkt der Beträge |${na}| · |${nb}| exakt (mit Wurzel, vereinfacht).`, [formField(`\\left|${vn(NAMES[sit][0])}\\right|\\cdot\\left|${vn(NAMES[sit][1])}\\right|=`, form)], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Ziehe den Faktor vor die Wurzel.", `${form.a === 1 ? "" : form.a}√${form.b}`, [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine(NAMES[sit][0], a), lenLine(NAMES[sit][1], b), prodLine(NAMES[sit][0], NAMES[sit][1], d.la2, d.lb2)]))]);
  const answerText = QUOT_OPTS.find((o) => o.v === exact)!.t;
  const opts = QUOT_OPTS.map((o) => {
    if (o.v === exact) return { text: dl(o.tex) };
    const msg = o.v === "half" ? "Das ist ½. Im Nenner steht aber noch eine Wurzel: Kürze und erweitere mit der Wurzel (a : (a√b) = 1 : √b = √b : b)." : o.v === "one" ? "1 ergibt sich nur für parallele Vektoren; hier ist |a·b| kleiner als |a|·|b|." : "Prüfe den Quotienten: Kürze den Faktor vor der Wurzel und erweitere mit der Wurzel, um den Nenner rational zu machen.";
    return { text: dl(o.tex), message: msg, why: "Beim Vereinfachen wird zuerst gekürzt und dann mit der Wurzel erweitert.", next: "Kürze, dann erweitere mit der Wurzel.", short: `Richtig: ${answerText}` };
  });
  const ch = choiceOf(rng, dl(QUOT_OPTS.find((o) => o.v === exact)!.tex), opts.filter((o) => o.text !== dl(QUOT_OPTS.find((o2) => o2.v === exact)!.tex)), 0);
  const quotWorked = `${fn}(\\alpha)=\\frac{${tn(d.adot)}}{${form.kind === "root" ? texSurd(form.a, form.b) : ""}}=${QUOT_OPTS.find((o) => o.v === exact)!.tex}`;
  const s3 = step(`Welcher Wert ergibt ${sit === "ge" ? "sin(α)" : "cos(α)"}, vereinfacht?`, [ch], "Kürze den Bruch und mache dann den Nenner rational. In 2 Schritten: Kürzen und mit der Wurzel erweitern.", answerText, [W("Quotient", "Betrag des Skalarprodukts durch das Produkt der Beträge; vereinfachen.", quotWorked)]);
  const s4 = numStep({
    instr: "Berechne den Schnittwinkel (exakter Wert).", lead: "\\alpha=", unit: "°", answer: alpha, width: 4,
    mistakes: [fe(90 - alpha, `Sinus und Kosinus sind vertauscht: ${sit === "ge" ? "Bei Gerade und Ebene steht der Sinus." : "Bei zwei Geraden bzw. Ebenen steht der Kosinus."}`, "Welche Funktion steht in der Formel?", 0,
      sit === "ge" ? "Bei Gerade und Ebene steht der Sinus im Zähler." : "Zwischen zwei Geraden bzw. Ebenen steht der Kosinus im Zähler.", `Richtig: α = ${alpha}°.`, "sin statt cos", sit === "ge" ? "Gerade–Ebene: sin(α) = |u·n| : (|u|·|n|)." : "Gerade–Gerade/Ebene–Ebene: cos(α) = |n₁·n₂| : (|n₁|·|n₂|)."), ...(d.dot < 0 && sit !== "ge" ? [fe(180 - alpha, "Das Skalarprodukt ist negativ: Das ist der stumpfe Winkel. Nimm den Betrag.", "Der Schnittwinkel ist höchstens 90°.", 0,
      "Das Skalarprodukt ist negativ: Ohne Betrag erhält man den stumpfen Winkel.", `Richtig: α = ${alpha}°.`, "Betrag vergessen", "Der Schnittwinkel ist höchstens 90°.")] : [])].filter((m) => m.value !== alpha),
    hint: `Aus dem Wert von ${sit === "ge" ? "sin" : "cos"}(α) folgt α zwischen 0° und 90°. Welcher Winkel aus der Tabelle passt?`,
    expl: `Der Winkel ist ${alpha}°.`,
    worked: [W("Winkel", `Aus ${sit === "ge" ? "sin" : "cos"}(α) = ${answerText}.`, `${fn}(${alpha}${DEG})=${QUOT_OPTS.find((o) => o.v === exact)!.tex}\\ \\Rightarrow\\ \\alpha=${angTex(alpha)}`)],
  });
  void SIT_NAME; void sqrtForm;
  return { intro: [introText(sit)], steps: [s1, s2, s3, s4], context: `sf3-${sit}-${exact}` };
}
reg("schnittw-sonderfaelle", sfL1, sfL2, sfL3);

// ===========================================================================
// 2. schnittw-parameter

const PY: [number, number][] = [[3, 4], [5, 12], [6, 8], [8, 15], [9, 12]];
const LET = ["a", "b", "c"];
const PLANES = [{ m: 2, name: "x₁x₂-Ebene" }, { m: 1, name: "x₁x₃-Ebene" }, { m: 0, name: "x₂x₃-Ebene" }];
const pmTex = (c: string) => `${c}`;

function gLine(P: V3, u: (number | string)[]): string {
  const col = `\\begin{pmatrix}${u.map((x) => (typeof x === "number" ? tn(x) : x)).join("\\\\")}\\end{pmatrix}`;
  return `g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot${col}`;
}

/** Gerade g mit Parameter c an der Stelle der Plane-Normalen; Winkel 45°: c² = p² + q² */
/** Lösungsweg-Zeile mit Bild: g mit dem Parameterwert c gegen die Koordinatenebene (Winkel deg°, Skizze ohne Achsen) */
function withParFig(w: WorkedLine, comps: (number | string)[], m: number, c: number, deg: number, plane: string): WorkedLine {
  const e: V3 = [0, 0, 0];
  e[m] = 1;
  const fig = lineAngleFig(comps.map((x) => (typeof x === "number" ? x : c)), e, { E: plane, alpha: `${deg}°` });
  return fig ? { ...w, show: [fig] } : w;
}
function parLine(rng: Rng, signs: boolean) {
  const pl = pick(rng, PLANES);
  const [p0, q0] = pick(rng, PY);
  const [p, q] = coin(rng) ? [p0, q0] : [q0, p0];
  const sg = (x: number) => (signs && coin(rng) ? -x : x);
  const known = [sg(p), sg(q)];
  const idxOther = [0, 1, 2].filter((i) => i !== pl.m);
  const comps: (number | string)[] = [0, 0, 0];
  comps[pl.m] = LET[pl.m];
  comps[idxOther[0]] = known[0];
  comps[idxOther[1]] = known[1];
  return { pl, p: Math.abs(p), q: Math.abs(q), comps, P: randV(rng, -3, 3), letter: LET[pl.m], c2: p * p + q * q, c: Math.sqrt(p * p + q * q), known };
}
function parL1(rng: Rng) {
  const g = parLine(rng, false);
  const L = g.letter;
  const intro = [mt(gLine(g.P, g.comps)), { t: "text", parts: [`Die Gerade g bildet mit der ${g.pl.name} den Winkel 45° (${L} > 0).`] } as Content];
  const s1 = withRetry(numStep({
    instr: `Die Gleichung für den Winkel 45° ist vorgegeben. Berechne ${L}².`, lead: `${L}^{2}=`, answer: g.c2, width: 3,
    before: [mt(`\\frac{1}{2}=\\frac{${L}^{2}}{${tn(g.c2)}+${L}^{2}}`)],
    mistakes: [fe(g.p + g.q, `Es gilt ${L}² = ${g.p}² + ${g.q}²: Erst quadrieren, dann addieren.`, "Quadriere die beiden Zahlen einzeln.", 0,
      "Die Quadrate stehen einzeln: p² + q², nicht (p + q).", `Richtig: ${L}² = ${g.c2}.`, "quadriert addieren", "Erst jede Zahl quadrieren, dann addieren."), fe(g.c, `Das ist schon ${L}. Hier ist ${L}² gesucht.`, "Erst quadrieren und addieren.", 0,
      "Gesucht ist das Quadrat der Länge, nicht die Länge selbst.", `Richtig: ${L}² = ${g.c2}.`, "Wurzel statt Quadrat", "L² = p² + q².")].filter((m) => m.value !== g.c2),
    hint: `In 1/2 = ${L}² : (${g.c2} + ${L}²) steht ${L}² auch im Nenner. Wie bringst du den Bruch weg?`,
    expl: `${L}² = ${g.c2}`,
    worked: [W("Gleichung", `Beim Winkel 45° ist sin²(α) = ½.`, `\\frac{1}{2}=\\frac{${L}^{2}}{${tn(g.c2)}+${L}^{2}}`), W("Auflösen", `Mit 2·${L}² = ${tn(g.c2)} + ${L}²:`, `${L}^{2}=${g.p}^{2}+${g.q}^{2}=${tn(g.c2)}`)],
  }), `Multipliziere beide Seiten mit 2·(${g.c2} + ${L}²). Dann bleibt ${g.c2} + ${L}² = 2·${L}². Sortiere die ${L}²-Terme.`);
  const s2 = numStep({
    instr: `Bestimme ${L} (mit ${L} > 0).`, lead: `${L}=`, answer: g.c, width: 3,
    mistakes: [fe(g.c2, `Das ist ${L}². Ziehe noch die Wurzel.`, "Wurzel aus der Quadratsumme.", 0,
      "Aus L² folgt L erst durch das Wurzelziehen.", `Richtig: ${L} = ${g.c}.`, "Wurzel vergessen", "L = √(L²).")],
    hint: `Aus ${L}² folgen 2 Lösungen: ±√${L}². Welche ist positiv?`,
    expl: `${L} = ${g.c}`,
    worked: [withParFig(W("Wurzel", `Wegen ${L} > 0 gilt nur die positive Lösung. Im Bild: g mit ${L} = ${fm(g.c)} gegen die ${g.pl.name}.`, `${L}=\\sqrt{${tn(g.c2)}}=${tn(g.c)}`), g.comps, g.pl.m, g.c, 45, g.pl.name)],
  });
  void pmTex;
  return { intro, steps: [s1, s2], context: `par1-${g.pl.m}` };
}
function parL2(rng: Rng) {
  const g = parLine(rng, true);
  const L = g.letter;
  const intro = [mt(gLine(g.P, g.comps)), { t: "text", parts: [`Die Gerade g bildet mit der ${g.pl.name} den Winkel 45°. Bestimme ${L}.`] } as Content];
  const s1 = withRetry(numStep({
    instr: `Stelle die Gleichung für den Winkel 45° auf und löse sie: Berechne ${L}².`, lead: `${L}^{2}=`, answer: g.c2, width: 3,
    mistakes: [fe(g.p + g.q, `Es gilt ${L}² = ${g.p}² + ${g.q}²: Erst quadrieren, dann addieren.`, "Quadriere die beiden Zahlen einzeln.", 0,
      "Die Quadrate stehen einzeln: p² + q², nicht (p + q).", `Richtig: ${L}² = ${g.c2}.`, "quadriert addieren", "Erst jede Zahl quadrieren, dann addieren."), fe(g.c, `Das ist schon ${L} (positive Lösung). Hier ist ${L}² gesucht.`, "Erst quadrieren und addieren.", 0,
      "Gesucht ist das Quadrat der Länge, nicht die Länge selbst.", `Richtig: ${L}² = ${g.c2}.`, "Wurzel statt Quadrat", "L² = p² + q².")].filter((m) => m.value !== g.c2),
    hint: `Setze ${g.comps.map((x) => (typeof x === "number" ? fm(x) : x)).join(", ")} in sin(α) ein. Was steht nach dem Quadrieren unter dem Bruchstrich?`,
    expl: `${L}² = ${g.c2}`,
    worked: [W("Gleichung", `Beim Winkel 45° ist sin²(α) = ½: ${L}² wird die Hälfte von ${L}² + ${g.p}² + ${g.q}².`, `\\sin(45${DEG})=\\frac{\\left|${L}\\right|}{\\sqrt{${g.p}^{2}+${g.q}^{2}+${L}^{2}}}\\ \\Rightarrow\\ \\frac{1}{2}=\\frac{${L}^{2}}{${tn(g.c2)}+${L}^{2}}`), W("Auflösen", `Mit 2·${L}² = ${tn(g.c2)} + ${L}²:`, `${L}^{2}=${tn(g.c2)}`)],
  }), squareSumHint(g.p, g.q));
  const s2 = numStep({
    instr: `Gib die kleinere Lösung ${L}₁ an.`, lead: `${L}_1=`, answer: -g.c, width: 3,
    mistakes: [fe(g.c, `${L}² = ${fm(g.c2)} hat zwei Lösungen. Die kleinere ist negativ.`, "Die Gleichung hat eine positive und eine negative Lösung.", 0,
      "Aus L² = c² folgen zwei Lösungen: c und −c.", `Richtig: ${L}₁ = ${-g.c}.`, "Vorzeichen", "L² = c² ⇒ L = ±c."), fe(g.c2, `Das ist ${L}², nicht ${L}. Ziehe die Wurzel.`, `Wurzel aus ${L}².`, 0,
      "L² ist das Quadrat; die Lösung ist die Wurzel daraus.", `Richtig: ${L}₁ = ${-g.c}.`, "Wurzel vergessen", "L = ±√(L²)."), fe(-g.c2, `Das ist −${L}², nicht ${L}. Ziehe die Wurzel.`, `Wurzel aus ${L}².`, 0,
      "−L² ist nicht L: Ziehe aus L² die Wurzel.", `Richtig: ${L}₁ = ${-g.c}.`, "−L² statt L", "L = ±√(L²).")],
    hint: `Aus ${L}² folgen 2 Lösungen mit verschiedenem Vorzeichen. Welche ist die kleinere?`,
    worked: [W("Zwei Lösungen", `Beide Vorzeichen erfüllen ${L}² = ${tn(g.c2)}.`, `${L}_{1}=-\\sqrt{${tn(g.c2)}}=${tn(-g.c)}`)],
  });
  const s3 = numStep({
    instr: `Gib die größere Lösung ${L}₂ an.`, lead: `${L}_2=`, answer: g.c, width: 3,
    mistakes: [fe(-g.c, `Das ist die kleinere Lösung ${L}₁. Gesucht ist die größere.`, "Die größere Lösung ist die positive.", 0,
      "Die größere der beiden Wurzellösungen ist die positive.", `Richtig: ${L}₂ = ${g.c}.`, "andere Lösung", "L² = c² ⇒ L = ±c."), fe(g.c2, `Das ist ${L}², nicht ${L}. Ziehe die Wurzel.`, `Wurzel aus ${L}².`, 0,
      "L² ist das Quadrat; die Lösung ist die Wurzel daraus.", `Richtig: ${L}₂ = ${g.c}.`, "Wurzel vergessen", "L = ±√(L²).")],
    hint: `Die positive Lösung von ${L}² = ${fm(g.c2)}.`,
    worked: [withParFig(W("Positive Lösung", `Die positive Wurzel ist die größere Lösung. Im Bild: g mit ${L}₂ = ${fm(g.c)}; mit ${L}₁ = ${fm(-g.c)} bildet g mit der ${g.pl.name} denselben Winkel 45°.`, `${L}_{2}=\\sqrt{${tn(g.c2)}}=${tn(g.c)}`), g.comps, g.pl.m, g.c, 45, g.pl.name)],
  });
  return { intro, steps: [s1, mergeSteps(`Gib beide Lösungen an: die kleinere ${L}₁ und die größere ${L}₂.`, [s2, s3], { line: true, sep: "\\quad\\text{und}\\quad ", hint: `${L}² hat 2 Lösungen mit verschiedenem Vorzeichen: die kleinere ${L}₁, die größere ${L}₂.`, expl: `${L}₁ = ${-g.c}, ${L}₂ = ${g.c}` })], context: `par2-${g.pl.m}` };
}

type Restr = "both" | "pos" | "neg";
/** AUS „Welche Werte für L?“ mit Einschränkung */
function valuesStep(rng: Rng, L: string, root: { a: number; b: number }, restr: Restr) {
  const r = texSurd(root.a, root.b);
  const alt = texSurd(root.a + 1, root.b);
  const O = {
    pos: dl(`${L}=${r}`),
    neg: dl(`${L}=-${r}`),
    both: dl(`${L}=${r}\\ \\text{oder}\\ ${L}=-${r}`),
    wrong: dl(`${L}=${alt}\\ \\text{oder}\\ ${L}=-${alt}`),
    none: dl(`\\text{Es gibt keinen solchen Wert für }${L}`),
  };
  const msg: Record<keyof typeof O, string> = {
    pos: restr === "both" ? `Auch ${L} = −${root.a === 1 ? "" : root.a}√${root.b} erfüllt die Gleichung: ${L}² hat zwei Lösungen.` : `Laut Aufgabe soll ${L} negativ sein.`,
    neg: restr === "both" ? `Auch die positive Wurzel erfüllt die Gleichung: ${L}² hat zwei Lösungen.` : `Laut Aufgabe soll ${L} positiv sein.`,
    both: `Laut Aufgabe ist nur ein Vorzeichen zugelassen: Prüfe die Bedingung ${L} ${restr === "pos" ? ">" : "<"} 0.`,
    wrong: `Die Wurzel stimmt nicht: Nimm ${L}² und ziehe die Wurzel (vereinfacht).`,
    none: `Es gibt Lösungen: ${L}² ist positiv.`,
  };
  const rightKey: keyof typeof O = restr === "both" ? "both" : restr;
  const keys = (["pos", "neg", "both", "wrong", "none"] as (keyof typeof O)[]);
  const must = [rightKey, "wrong" as keyof typeof O];
  const rest = shuffle(rng, keys.filter((k) => !must.includes(k))).slice(0, 2);
  const used = [...new Set([...must, ...rest])];
  const opts = used.filter((k) => k !== rightKey).map((k) => ({ text: O[k], message: msg[k], why: "Aus L² folgen zwei Werte; die Bedingung der Aufgabe legt das erlaubte Vorzeichen fest.", next: "Welche Vorzeichen sind laut Aufgabe erlaubt?", short: `Richtig: ${O[rightKey]}` }));
  return choiceOf(rng, O[rightKey], opts, 0);
}

function parL3(rng: Rng) {
  const useLine = coin(rng);
  const restr = pick(rng, ["both", "pos", "neg"] as Restr[]);
  return retry(() => {
    if (useLine) {
      const pl = pick(rng, PLANES);
      const p = pick(rng, [1, 2, 3]), q = pick(rng, [1, 2, 3]);
      const c2 = 3 * (p * p + q * q);
      if (isSq(c2)) return null;
      const root = sqrtForm(c2);
      const idxOther = [0, 1, 2].filter((i) => i !== pl.m);
      const comps: (number | string)[] = [0, 0, 0];
      comps[pl.m] = LET[pl.m];
      comps[idxOther[0]] = p;
      comps[idxOther[1]] = q;
      const L = LET[pl.m];
      const P = randV(rng, -3, 3);
      const restrTxt = restr === "pos" ? ` (${L} > 0)` : restr === "neg" ? ` (${L} < 0)` : "";
      const intro = [mt(gLine(P, comps)), { t: "text", parts: [`Die Gerade g bildet mit der ${pl.name} den Winkel 60°${restrTxt}. Bestimme ${L}.`] } as Content];
      const s1 = withRetry(numStep({
        instr: `Stelle die Gleichung für den Winkel 60° auf und löse sie: Berechne ${L}².`, lead: `${L}^{2}=`, answer: c2, width: 3,
        mistakes: [fe(p * p + q * q, `Das ist nur die Summe der Quadrate. Beim Winkel 60° gilt sin²(α) = ¾: ${L}² ist das Dreifache davon.`, `Löse ¾ = ${L}² : (${p * p + q * q} + ${L}²) nach ${L}² auf.`, 0,
          "Bei 60° ist sin²(α) = ¾: Aus ¾ = L² : (Summe + L²) folgt L² als Dreifaches der Quadratsumme.", `Richtig: ${L}² = ${c2}.`, "Faktor aus sin²(α)", "sin²(60°) = ¾.")].filter((m) => m.value !== c2),
        hint: `Stelle $\\sin(60°)=\\frac{|\\vec{u}\\cdot\\vec{n}|}{|\\vec{u}|\\cdot|\\vec{n}|}$ mit den Komponenten auf und quadriere.`,
        expl: `${L}² = ${c2}`,
        worked: [W("Gleichung", `Beim Winkel 60° ist sin²(α) = ¾.`, `\\frac{3}{4}=\\frac{${L}^{2}}{${tn(p * p + q * q)}+${L}^{2}}`), W("Auflösen", `Mit 3·(${tn(p * p + q * q)} + ${L}²) = 4·${L}²:`, `${L}^{2}=3\\cdot ${tn(p * p + q * q)}=${tn(c2)}`)],
      }), `Die Quadrate sind ${p}² = ${p * p} und ${q}² = ${q * q}. Addiere sie und multipliziere mit 3.`);
      const f = root.b === 1 ? null : { kind: "root" as const, a: root.a, b: root.b };
      const s2 = step(`Bestimme |${L}| exakt (mit Wurzel, vereinfacht).`, [formField(`\\left|${L}\\right|=`, f!)], `Ziehe die Wurzel aus ${L}² (2 Faktoren) und bringe Quadratfaktoren vor das Wurzelzeichen.`, `${root.a === 1 ? "" : root.a}√${root.b}`, [W("Wurzel", "Wurzel ziehen und vereinfachen.", `\\left|${L}\\right|=\\sqrt{${tn(c2)}}${root.a === 1 ? "" : `=${texSurd(root.a, root.b)}`}`)]);
      const cv = Math.sqrt(c2);
      const s3 = step(`Welche Werte für ${L} erfüllen die Bedingung?`, [valuesStep(rng, L, root, restr)], `Aus ${L}² = ${fm(c2)} folgen zwei Werte; die Aufgabe kann ein Vorzeichen festlegen.`, restr === "both" ? "beide Vorzeichen" : restr === "pos" ? "positiv" : "negativ", [withParFig(W("Lösungen", "Beide Vorzeichen lösen die quadrierte Gleichung; Einschränkungen der Aufgabe beachten.", restr === "both" ? `${L}=\\pm ${texSurd(root.a, root.b)}` : `${L}=${restr === "neg" ? "-" : ""}${texSurd(root.a, root.b)}`), comps, pl.m, restr === "neg" ? -cv : cv, 60, pl.name)]);
      return { intro, steps: [s1, s2, s3], context: `par3-g-${restr}` };
    }
    // Ebene E: Parameter k im Koeffizienten, Winkel mit Koordinatenebene
    const m = pick(rng, [0, 1, 2]); // Normale der Bezugsebene
    const pl = PLANES.find((x) => x.m === m)!;
    const i = pick(rng, [0, 1, 2].filter((x) => x !== m));
    const j = [0, 1, 2].find((x) => x !== m && x !== i)!;
    const theta = pick(rng, [60, 45]);
    const q = pick(rng, [2, 3, 4]), p = pick(rng, [1, 2, 3]);
    const k2 = theta === 60 ? 3 * q * q - p * p : q * q - p * p;
    if (k2 <= 0 || isSq(k2)) return null;
    const root = sqrtForm(k2);
    if (root.b === 1) return null;
    const coef: (number | string)[] = [0, 0, 0];
    coef[i] = "k"; coef[j] = p; coef[m] = q;
    const xs = ["x_1", "x_2", "x_3"];
    const lhs = coef.map((cc, idx) => (typeof cc === "string" ? cc : tn(cc)) + xs[idx]).join("+").replace(/\+-/g, "-");
    const rhs = randInt(rng, 2, 9);
    const E = `E\\colon\\ ${lhs}=${tn(rhs)}`;
    const restrTxt = restr === "pos" ? " (k > 0)" : restr === "neg" ? " (k < 0)" : "";
    const intro = [mt(E), { t: "text", parts: [`Die Ebene E schneidet die ${pl.name} unter dem Winkel ${theta}°${restrTxt}. Bestimme k.`] } as Content];
    const rel = theta === 60 ? { tex: "\\cos(60^{\\circ})=\\frac{1}{2}", rhs: `4·${q}² = k² + ${p}² + ${q}²` } : { tex: "\\cos(45^{\\circ})=\\frac{\\sqrt{2}}{2}", rhs: `2·${q}² = k² + ${p}² + ${q}²` };
    const s1 = withRetry(numStep({
      instr: "Stelle die Gleichung für den Schnittwinkel auf und löse sie: Berechne k².", lead: "k^{2}=", answer: k2, width: 3,
      mistakes: [fe(theta === 60 ? 3 * q * q + p * p : q * q + p * p, `Prüfe das Vorzeichen von ${p}² bei der Umformung: k² = ${theta === 60 ? `3·${q}² − ${p}²` : `${q}² − ${p}²`}.`, `Bringe ${p}² auf die andere Seite: Es wird abgezogen.`, 0,
        "Beim Umstellen wird p² abgezogen, nicht addiert.", `Richtig: k² = ${k2}.`, "Vorzeichen beim Umstellen", `k² = ${theta === 60 ? "3q² − p²" : "q² − p²"}.`)].filter((m2) => m2.value !== k2),
      hint: `Der Winkel zwischen E und der $x_${[0, 1, 2].filter((x) => x !== pl.m)[0] + 1}x_${[0, 1, 2].filter((x) => x !== pl.m)[1] + 1}$-Ebene beträgt ${theta}°. Welche Vektoren bilden ihn, und was steht im Zähler?`,
      expl: `k² = ${k2}`,
      worked: [W("Gleichung", `Normalenvektor von E und der Koordinatenebene: cos(α) = ${q} : √(k² + ${p}² + ${q}²).`, `${rel.tex}=\\frac{${q}}{\\sqrt{k^{2}+${p}^{2}+${q}^{2}}}`), W("Auflösen", "Quadrieren und nach k² umstellen.", theta === 60 ? `4\\cdot ${q}^{2}=k^{2}+${p}^{2}+${q}^{2}\\ \\Rightarrow\\ k^{2}=3\\cdot ${q}^{2}-${p}^{2}=${tn(k2)}` : `2\\cdot ${q}^{2}=k^{2}+${p}^{2}+${q}^{2}\\ \\Rightarrow\\ k^{2}=${q}^{2}-${p}^{2}=${tn(k2)}`)],
    }), `Rechne ${theta === 60 ? `3 · ${q}²` : `${q}²`} = ${theta === 60 ? 3 * q * q : q * q}. Was bleibt, wenn du ${p}² abziehst?`);
    const s2 = step("Bestimme |k| exakt (mit Wurzel, vereinfacht).", [formField("\\left|k\\right|=", { kind: "root", a: root.a, b: root.b })], `Ziehe die Wurzel aus k² = ${k2}. Gibt es in ${k2} einen quadratischen Faktor?`, `${root.a === 1 ? "" : root.a}√${root.b}`, [W("Wurzel", "Wurzel ziehen und vereinfachen.", `\\left|k\\right|=\\sqrt{${tn(k2)}}${root.a === 1 ? "" : `=${texSurd(root.a, root.b)}`}`)]);
    // Lösungsweg: beide Ebenen (k > 0 und k < 0) – anders als das Bild der Aufgabe
    const fig = planesAngleFig(theta, ["E", pl.name], "E′");
    const wl = W("Lösungen", `Beide Vorzeichen lösen die quadrierte Gleichung; Einschränkungen der Aufgabe beachten.${fig ? ` Im Bild: Zu k und −k gehört je eine Ebene: E und die gestrichelte zweite Ebene; beide schneiden die ${pl.name} (grau) unter dem Winkel ${theta}°.` : ""}`, restr === "both" ? `k=\\pm ${texSurd(root.a, root.b)}` : `k=${restr === "neg" ? "-" : ""}${texSurd(root.a, root.b)}`);
    const s3 = step("Welche Werte für k erfüllen die Bedingung?", [valuesStep(rng, "k", root, restr)], `Aus k² = ${fm(k2)} folgen zwei Werte; die Aufgabe kann ein Vorzeichen festlegen.`, restr === "both" ? "beide Vorzeichen" : restr === "pos" ? "positiv" : "negativ", [fig ? { ...wl, show: [fig] } : wl]);
    // Skizze schon in der Aufgabe (der Winkel ist gegeben, nichts wird verraten); zählt nicht zum Fingerabdruck
    return { intro: [...intro, keyless(planesAngleFig(theta, ["E", pl.name])), keyless<Content>({ t: "text", parts: [`Grau: die ${pl.name}.`] })], steps: [s1, s2, s3], context: `par3-e-${theta}-${restr}` };
  });
}
function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
reg("schnittw-parameter", parL1, parL2, parL3);
void normalVec; void retry;
