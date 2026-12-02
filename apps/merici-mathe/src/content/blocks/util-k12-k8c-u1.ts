// Jahrgang 12/13 · Kapitel 8.5 (Teil C, 1): unabh-teilvorgaenge-baum, unabh-pruefen, unabh-vierfeldertafel, unabh-modellannahme.
// Siehe scratchpad q/DESIGN-KAP8.md (8.5). Exakte Prüfung der Unabhängigkeit immer mit Brüchen/Anzahlen.

import type { Content, Inline, Rng } from "../types";
import { qText } from "./util-k12-k8b";
import { E1, F1, EVCTX, SYM_PAIRS, evSentence, ffContent, type EvCtx, type FF } from "./util-k12-k8-tafel";
import {
  renameEF, type Draft, type MOpt, type Rat, type Tab,
  R1, bf, choiceOpts, dTex, dText, evPair, indepTab, nf, nonTrivial, pick, pm, rEq, rMul, rSub, rText, rTex, rVal, rat, sample, shiftTab, step, tabIndep, tabMin, tabN, text, until, wl, shuffle, randInt, DICE2, COINS3, COINS2, legendLine,
} from "./util-k12-k8c";
import { blk, growTree, treeContent, rIn, rAdd } from "./util-k12-k8";

const SYMS: [string, string][] = SYM_PAIRS;
const tabFF = (t: Tab): FF => ({ a: [t.a, 1], b: [t.b, 1], c: [t.c, 1], d: [t.d, 1] });

// ===========================================================================
// unabh-teilvorgaenge-baum

interface Urn { noun: string; g: "f" | "m" }
const URNS: Urn[] = [{ noun: "Urne", g: "f" }, { noun: "Beutel", g: "m" }, { noun: "Schachtel", g: "f" }, { noun: "Dose", g: "f" }, { noun: "Karton", g: "m" }];
const inUrn = (u: Urn): string => `In ${u.g === "f" ? "einer" : "einem"} ${u.noun}`;
const sameU = (u: Urn): string => `${u.g === "f" ? "derselben" : "demselben"} ${u.noun}`;

const D3 = (r: Rat): string => rTex(r, "dec");
/** Kugelzahlen: mit Zurücklegen N ∈ {4, 5, 8, 10}, ohne N ∈ {5, 6, 9, 11} (Nenner der zweiten Stufe endlich) */
function urnCounts(rng: Rng, replace: boolean): { r: number; b: number } {
  const N = pick(rng, replace ? [4, 5, 8, 10] : [5, 6, 9, 11]);
  const lo = replace ? 1 : 2;
  const r = randInt(rng, lo, N - lo);
  return { r, b: N - r };
}

function baumL1(rng: Rng): Draft {
  const u = pick(rng, URNS);
  const replace = rng() < 0.5;
  const { r, b } = urnCounts(rng, replace);
  const N = r + b;
  const cnt = (c: "rot" | "blau") => (c === "rot" ? r : b);
  const nodes = growTree(2, (path) => {
    const first = path[0]?.label as "rot" | "blau" | undefined;
    return (["rot", "blau"] as const).map((c) => {
      const k = cnt(c) - (!replace && first === c ? 1 : 0);
      return { label: c, p: rat(k, replace || !first ? N : N - 1) };
    });
  });
  const intro = text(`${inUrn(u)} liegen ${r} rote und ${b} blaue Kugeln. Es werden zwei Kugeln nacheinander gezogen, die erste Kugel wird ${replace ? "wieder zurückgelegt" : "nicht zurückgelegt"}.`);
  const tree = (fields: boolean): Content => treeContent(nodes, {
    p: (path) => {
      const here = path[path.length - 1];
      if (path.length === 1 || !fields) return rIn(here.p, "auto");
      const first = path[0].label as "rot" | "blau";
      const wrong = replace ? rat(cnt(here.label as "rot" | "blau") - (first === here.label ? 1 : 0), N - 1) : rat(cnt(here.label as "rot" | "blau"), N);
      return [nf(here.p, { width: 5, decimal: true, mistakes: rEq(wrong, here.p) || !rIsDec3(wrong) ? [] : [pm(rVal(wrong), replace ? "Die erste Kugel wurde zurückgelegt: Es sind wieder alle Kugeln da." : "Die gezogene Kugel ist beim 2. Zug nicht mehr dabei.", replace ? "Du hast so gerechnet, als fehle die erste Kugel." : "Du hast so gerechnet, als wären wieder alle Kugeln da.", "Zähle, wie viele Kugeln beim zweiten Zug noch da sind.")] })];
    },
  });
  const wr = (first: "rot" | "blau", second: "rot" | "blau") => {
    const k = cnt(second) - (!replace && first === second ? 1 : 0);
    return `P_{\\text{${first}}}(\\text{${second}})=\\frac{${k}}{${replace ? N : N - 1}}=${D3(rat(k, replace ? N : N - 1))}`;
  };
  const s1 = step("Trage die Wahrscheinlichkeiten der zweiten Stufe ein (als Dezimalzahl).", [intro, tree(true)],
    `Rot: ${r}, blau: ${b}. ${replace ? "Die erste Kugel wird zurückgelegt. Wie viele Kugeln jeder Farbe liegen beim zweiten Zug im Behälter?" : "Die erste Kugel wird nicht zurückgelegt. Wie viele Kugeln jeder Farbe sind beim zweiten Zug noch da?"}`, "Zweite Stufe: Anteil der Farbe unter den Kugeln, die beim zweiten Zug noch da sind.",
    [wl("Nach rot", replace ? "Alle Kugeln sind wieder da." : "Eine rote Kugel fehlt.", `${wr("rot", "rot")},\\qquad ${wr("rot", "blau")}`),
      wl("Nach blau", replace ? "Alle Kugeln sind wieder da." : "Eine blaue Kugel fehlt.", `${wr("blau", "rot")},\\qquad ${wr("blau", "blau")}`)]);
  s1.hintRetry = replace
    ? `Nach dem Zurücklegen sind wieder alle Kugeln da: ${r} rote und ${b} blaue.`
    : `Nach rot sind ${r - 1} von ${N - 1} Kugeln rot, nach blau ${r} von ${N - 1}. Schreibe jeden Anteil als Dezimalzahl an den passenden Ast.`;
  const p2r = rat(r - (replace ? 0 : 1), replace ? N : N - 1), p2b = rat(r, replace ? N : N - 1);
  void p2r; void p2b;
  const right = replace
    ? pick(rng, ["Ja: Auf beiden Ästen gilt für rot im 2. Zug dieselbe Wahrscheinlichkeit, der erste Zug spielt keine Rolle.", "Ja: Der 1. Zug ändert die Wahrscheinlichkeiten des 2. Zugs nicht, die Äste sind gleich.", "Ja: Die Wahrscheinlichkeit für rot im 2. Zug ist nach rot und nach blau gleich."])
    : pick(rng, ["Nein: Die Wahrscheinlichkeiten im 2. Zug sind nach rot und nach blau verschieden.", "Nein: Der 1. Zug ändert die Wahrscheinlichkeiten des 2. Zugs, die Äste sind verschieden.", "Nein: Die Wahrscheinlichkeit für rot im 2. Zug hängt vom Ergebnis des 1. Zugs ab."]);
  const opts: MOpt[] = replace
    ? [{ text: right, ok: true },
      { text: "Ja: Die Wahrscheinlichkeit für rot im 2. Zug ist nach rot und nach blau verschieden.", ok: false, msg: "Das widerspricht den Ästen im Baum: Verschiedene Wahrscheinlichkeiten bedeuten Abhängigkeit.", why: "Prüfe die Äste im Baum." },
      { text: `Nein: Beide Züge ziehen aus ${sameU(u)} und beeinflussen sich deshalb.`, ok: false, msg: "Dass die Kugeln aus demselben Behälter stammen, sagt nichts über Abhängigkeit.", why: "Vergleiche die Äste, nicht die Herkunft der Kugeln." },
      { text: "Nein: Die Wahrscheinlichkeiten für rot und blau sind verschieden, also hängen die Züge zusammen.", ok: false, msg: "Verglichen werden die Äste zum selben Ereignis, nicht verschiedene Farben.", why: "Rot und blau haben im Normalfall verschiedene Wahrscheinlichkeiten." }]
    : [{ text: right, ok: true },
      { text: "Ja: Jeder Zug für sich ist ein Zufallsexperiment, also beeinflussen sie sich nicht.", ok: false, msg: "Zufall allein bedeutet nicht Unabhängigkeit.", why: "Vergleiche die Wahrscheinlichkeiten für rot im 2. Zug nach rot und nach blau." },
      { text: "Nein: Die Wahrscheinlichkeit für rot im 2. Zug ist nach rot und nach blau gleich.", ok: false, msg: "Das widerspricht den Ästen im Baum: Gleiche Wahrscheinlichkeiten bedeuten Unabhängigkeit.", why: "Prüfe die Äste im Baum." },
      { text: `Ja: Beide Züge ziehen aus ${sameU(u)}, also gelten immer dieselben Wahrscheinlichkeiten.`, ok: false, msg: "Beim 2. Zug ist nicht mehr derselbe Inhalt wie beim 1. Zug.", why: "Eine Kugel wurde nicht zurückgelegt." }];
  const first = (c: "rot" | "blau") => rat(cnt(c) - 0, N);
  void first;
  const s2 = step("Sind der 1. und der 2. Zug stochastisch unabhängig?", [intro, tree(false), choiceOpts(rng, opts)],
    `${r} rote und ${b} blaue Kugeln: Ist die Wahrscheinlichkeit für rot im 2. Zug auf beiden Ästen gleich?`, replace ? "Auf beiden Ästen gilt dieselbe Wahrscheinlichkeit: unabhängig." : "Die Wahrscheinlichkeiten sind verschieden: abhängig.",
    [wl("Vergleich", "Unabhängig heißt: Die Wahrscheinlichkeit für rot im 2. Zug ist auf beiden Ästen gleich.", replace ? `P_{\\text{rot}}(\\text{rot})=${D3(rat(r, N))}=P_{\\text{blau}}(\\text{rot})` : `P_{\\text{rot}}(\\text{rot})=${D3(rat(r - 1, N - 1))}\\neq ${D3(rat(r, N - 1))}=P_{\\text{blau}}(\\text{rot})`)]);
  s2.hintRetry = replace
    ? `Auf beiden Ästen steht für rot im zweiten Zug ${rText(rat(r, N), "dec")}. Vergleiche die beiden Äste.`
    : `Nach rot ist rot im zweiten Zug ${rText(rat(r - 1, N - 1), "dec")}. Wie groß ist dieser Wert nach blau?`;
  return { intro: [], steps: [s1, s2], context: `urne ${replace ? "mit" : "ohne"}` };
}
const rIsDec3 = (r: Rat): boolean => { let d = r.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };

/** Dose A/B mit Anteil p rot: Anzahlen (r, b), Gesamtzahl 4, 5, 8 oder 10 (mult 1 oder 2 aus Nenner 2, 4, 5, 10) */
function canOf(p: Rat, mult: number): { r: number; b: number } {
  return { r: p.n * mult, b: (p.d - p.n) * mult };
}
const P_CAN: Rat[] = [rat(1, 5), rat(2, 5), rat(3, 5), rat(4, 5), rat(1, 4), rat(3, 4), rat(1, 10), rat(3, 10), rat(7, 10), rat(9, 10), rat(1, 2)];

function baumL2(rng: Rng): Draft {
  const u = pick(rng, [{ noun: "Dose", g: "f" }, { noun: "Schachtel", g: "f" }, { noun: "Urne", g: "f" }] as Urn[]);
  void u;
  const indep = rng() < 0.5;
  const trap = !indep && rng() < 0.5;
  const pa = pick(rng, P_CAN.filter((p) => p.d !== 2));
  let pb: Rat;
  if (indep) pb = pa;
  else if (trap) pb = rSub(R1, pa);
  else pb = pick(rng, P_CAN.filter((p) => !rEq(p, pa) && !rEq(p, rSub(R1, pa))));
  const ma = pick(rng, pa.d === 10 ? [1] : [1, 2]), mb = indep ? pick(rng, [1, 2, 3].filter((m) => m !== ma)) : pick(rng, pb.d === 10 ? [1] : [1, 2]);
  const ca = canOf(pa, ma), cb = canOf(pb, mb);
  const names = ["A", "B"];
  const intro = text(`Es gibt zwei Dosen. In Dose A liegen ${ca.r} rote und ${ca.b} weiße Kugeln, in Dose B liegen ${cb.r} rote und ${cb.b} weiße Kugeln. Eine Dose wird zufällig gewählt (beide gleich wahrscheinlich), daraus wird eine Kugel gezogen.`);
  const nodes = growTree(2, (path) => (path.length === 0 ? [{ label: "A", p: rat(1, 2) }, { label: "B", p: rat(1, 2) }] : (() => { const p = path[0].label === "A" ? pa : pb; return [{ label: "rot", p }, { label: "weiß", p: rSub(R1, p) }]; })()));
  const tree = treeContent(nodes, {
    p: (path) => {
      const here = path[path.length - 1];
      if (path.length === 1) return rIn(here.p, "auto");
      const other = path[0].label === "A" ? pb : pa;
      return [nf(here.p, { width: 5, decimal: true, mistakes: !rEq(other, here.p) && here.label === "rot" ? [pm(rVal(other), "Das ist der Anteil der anderen Dose.", "Du hast die Dosen vertauscht.", "Lies die Kugelzahlen der Dose, aus der gezogen wird.")] : [] })];
    },
  });
  const s1 = step("Trage die Wahrscheinlichkeiten der zweiten Stufe ein (als Dezimalzahl).", [intro, tree],
    `Dose A: ${ca.r} rote, ${ca.b} weiße; Dose B: ${cb.r} rote, ${cb.b} weiße Kugeln. Welcher Anteil in A und in B ist rot, welcher weiß?`, "Zweite Stufe: Anteil der Farbe in der gewählten Dose.",
    [wl("Dose A", `${ca.r} rote von ${ca.r + ca.b} Kugeln.`, `P_{A}(\\text{rot})=\\frac{${ca.r}}{${ca.r + ca.b}}=${D3(pa)}`), wl("Dose B", `${cb.r} rote von ${cb.r + cb.b} Kugeln.`, `P_{B}(\\text{rot})=\\frac{${cb.r}}{${cb.r + cb.b}}=${D3(pb)}`)]);
  s1.hintRetry = `In Dose A sind ${ca.r} rote und ${ca.b} weiße Kugeln, zusammen ${ca.r + ca.b}. Bilde daraus den Anteil der roten.`;
  const half = rat(1, 2);
  const pRot = rMul(half, rAdd(pa, pb));
  const ng1 = nf(pRot, { width: 5, decimal: true, mistakes: [pm(rVal(rMul(half, pa)), "Das ist nur der Pfad über Dose A. Rot kann auch über Dose B gezogen werden.", "Du hast nur einen Pfad berücksichtigt.", "Addiere die Pfade, die zu rot führen."), pm(rVal(rAdd(pa, pb)), "Die Wege über A und B müssen mit der Dosenwahl (je 1/2) gewichtet werden.", "Du hast die Dosenwahl nicht berücksichtigt.", "Multipliziere jeden Pfad mit der Wahrscheinlichkeit der Dosenwahl.")] });
  const ngA = nf(pa, { width: 5, decimal: true });
  const s2 = step("Berechne die Wahrscheinlichkeiten (als Dezimalzahl).", [intro, text("$P(\\text{rot})=$", ng1), text("$P_{A}(\\text{rot})=$", ngA)],
    `Rot kommt über Dose A (${ca.r} rote Kugeln) oder über Dose B (${cb.r} rote). Wie werden die beiden Pfade gewichtet?`, `P(rot) = ${rText(pRot, "dec")}`,
    [wl("Pfade addieren", "Rot kommt über Dose A oder über Dose B.", `P(\\text{rot})=\\frac{1}{2}\\cdot ${D3(pa)}+\\frac{1}{2}\\cdot ${D3(pb)}=${D3(pRot)}`), wl("Bedingt", "Der Ast „rot“ nach Dose A.", `P_{A}(\\text{rot})=${D3(pa)}`)]);
  s2.hintRetry = `Der Pfad über A ist ${rText(rMul(half, pa), "dec")}. Der Pfad über B kommt dazu.`;
  const ok = indep;
  const opts: MOpt[] = [
    { text: "Dosenwahl und Kugelfarbe sind stochastisch unabhängig.", ok, msg: "Vergleiche P_A(rot) mit P(rot): Sind sie gleich?", why: `P(rot) = ${rText(pRot, "dec")} und P_A(rot) = ${rText(pa, "dec")}.`, next: "Unabhängig heißt: Das Wissen über die Dose ändert die Wahrscheinlichkeit für rot nicht." },
    { text: "Dosenwahl und Kugelfarbe sind stochastisch abhängig.", ok: !ok, msg: "Vergleiche P_A(rot) mit P(rot): Sind sie gleich?", why: `P(rot) = ${rText(pRot, "dec")} und P_A(rot) = ${rText(pa, "dec")}.`, next: "Unabhängig heißt: Das Wissen über die Dose ändert die Wahrscheinlichkeit für rot nicht." },
    { text: "Das lässt sich aus dem Baum nicht entscheiden, weil nur eine Dose betrachtet wird.", ok: false, msg: "Die Wahrscheinlichkeiten im Baum reichen für die Entscheidung.", why: "Es genügt, P_A(rot) und P(rot) zu vergleichen." },
  ];
  const s3 = step("Sind die Dosenwahl und die Kugelfarbe stochastisch unabhängig?", [intro, choiceOpts(rng, opts)],
    `In Dose A liegen ${ca.r} rote, in Dose B ${cb.r} rote Kugeln. Ändert das Wissen über die Dose die Wahrscheinlichkeit für rot?`, ok ? "P_A(rot) = P(rot): unabhängig." : "P_A(rot) ≠ P(rot): abhängig.",
    [wl("Vergleich", "Vergleiche die Wahrscheinlichkeit für rot mit und ohne Wissen über die Dose.", ok ? `P_{A}(\\text{rot})=${D3(pa)}=P(\\text{rot})` : `P_{A}(\\text{rot})=${D3(pa)}\\neq ${D3(pRot)}=P(\\text{rot})`)]);
  s3.hintRetry = `P_A(rot) ist ${rText(pa, "dec")}. Wie groß war P(rot) in Schritt 2?`;
  void names;
  return { steps: [s1, s2, s3], context: `dosen ${indep ? "unabh" : trap ? "falle" : "abh"}` };
}

function baumL3(rng: Rng): Draft {
  const u = pick(rng, URNS);
  const replace = rng() < 0.45;
  const N = pick(rng, [6, 8, 10, 12]);
  const equal = rng() < 0.5;
  const r = equal ? N / 2 : randInt(rng, 2, N - 2);
  const b = N - r;
  if (!equal && r === b) return baumL3(rng);
  const pF = rat(r, N), pEF = replace ? rat(r, N) : rat(r - 1, N - 1);
  const intro = text(`${inUrn(u)} liegen ${r} rote und ${b} blaue Kugeln. Es werden zwei Kugeln nacheinander ${replace ? "mit" : "ohne"} Zurücklegen gezogen. $E$: Die 1. Kugel ist rot. $F$: Die 2. Kugel ist rot.`);
  const s1 = step("Berechne $P(F)$ als Bruch.", [intro, text("$P(F)=$", bf(pF, [[rat(r - 1, N - 1), "Das ist die Wahrscheinlichkeit für rot im 2. Zug, wenn im 1. Zug rot kam. Gefragt ist P(F) ohne dieses Wissen."]]))],
    `${inUrn(u)} liegen ${r} rote und ${b} blaue Kugeln. Welche zwei Pfade führen im zweiten Zug zu rot?`, `P(F) = ${rText(pF, "frac")}`,
    [wl("Beide Pfade", "Rot im 2. Zug nach rot oder nach blau.", replace ? `P(F)=\\frac{${r}}{${N}}\\cdot\\frac{${r}}{${N}}+\\frac{${b}}{${N}}\\cdot\\frac{${r}}{${N}}=${rTex(pF, "frac")}` : `P(F)=\\frac{${r}}{${N}}\\cdot\\frac{${r - 1}}{${N - 1}}+\\frac{${b}}{${N}}\\cdot\\frac{${r}}{${N - 1}}=${rTex(pF, "frac")}`)]);
  s1.hintRetry = replace
    ? `Nach dem Zurücklegen sind wieder alle Kugeln da: ${r} rote und ${b} blaue.`
    : `Nach einer roten Kugel ist eine rote Kugel weniger da, ${b} blaue bleiben.`;
  const s2 = step("Berechne $P_{E}(F)$ als Bruch.", [intro, text("$P_{E}(F)=$", bf(pEF, [[pF, "Das ist P(F). Gefragt ist die Wahrscheinlichkeit, wenn schon bekannt ist, dass die erste Kugel rot war."]]))],
    replace ? `Die Kugel wird zurückgelegt: Wie viele der ${r} roten und ${b} blauen Kugeln sind beim zweiten Zug da?` : `Eine rote Kugel ist weg: Wie viele der ${r} roten und ${b} blauen Kugeln bleiben?`, `P_E(F) = ${rText(pEF, "frac")}`,
    [wl("Nach rot", replace ? "Alle Kugeln sind wieder da." : "Eine rote Kugel fehlt.", `P_{E}(F)=\\frac{${replace ? r : r - 1}}{${replace ? N : N - 1}}=${rTex(pEF, "frac")}`)]);
  const dep = !replace;
  const opts: MOpt[] = dep
    ? [{ text: pick(rng, ["Abhängig: Das Wissen über den 1. Zug ändert die Wahrscheinlichkeit für rot im 2. Zug.", "Abhängig: Die Wahrscheinlichkeit für F ändert sich, wenn man E kennt."]), ok: true },
      { text: "Abhängig: P_E(F) und P(F) sind gleich groß.", ok: false, msg: "Das widerspricht den Zahlen: Gleiche Werte bedeuten Unabhängigkeit.", why: "Vergleiche P_E(F) mit P(F) genau." },
      { text: "Unabhängig: P(E) und P(F) sind gleich groß, also ändert E nichts an F.", ok: false, msg: "Gleich große Einzelwahrscheinlichkeiten genügen nicht für Unabhängigkeit.", why: `Entscheidend ist, ob P_E(F) gleich P(F) ist.`, next: "Vergleiche P_E(F) mit P(F)." },
      { text: "Unabhängig: Jeder Zug ist ein Zufallsversuch, daher hängen sie nicht zusammen.", ok: false, msg: "Zufall allein bedeutet nicht Unabhängigkeit.", why: "Der 2. Zug hängt vom Inhalt ab, den der 1. Zug verändert hat." }]
    : [{ text: pick(rng, ["Unabhängig: Das Wissen über den 1. Zug ändert nichts an der Wahrscheinlichkeit für rot im 2. Zug.", "Unabhängig: Die Wahrscheinlichkeit für F bleibt auch bei bekanntem E gleich."]), ok: true },
      { text: "Unabhängig: P_E(F) und P(F) sind verschieden.", ok: false, msg: "Das widerspricht den Zahlen: Verschiedene Werte bedeuten Abhängigkeit.", why: "Vergleiche P_E(F) mit P(F) genau." },
      { text: `Abhängig: Beide Züge ziehen aus ${sameU(u)}, deshalb beeinflussen sie sich.`, ok: false, msg: "Derselbe Behälter macht die Züge nicht abhängig, wenn die Kugel zurückgelegt wird.", why: "Prüfe P_E(F) gegen P(F)." },
      { text: "Abhängig: Beide Ereignisse betreffen rote Kugeln, also hängen sie zusammen.", ok: false, msg: "Dass beide Ereignisse rote Kugeln betreffen, sagt nichts über Abhängigkeit.", why: "Prüfe P_E(F) gegen P(F)." }];
  const s3 = step("Sind $E$ und $F$ stochastisch unabhängig?", [intro, choiceOpts(rng, opts)],
    `Bei ${r} roten und ${b} blauen Kugeln: Ändert das Wissen, dass die erste Kugel rot war, P(F)?`, dep ? "P_E(F) ≠ P(F): abhängig." : "P_E(F) = P(F): unabhängig.",
    [wl("Vergleich", dep ? "Mit dem Wissen über E ändert sich die Wahrscheinlichkeit für F, auch wenn P(E) und P(F) gleich groß sind." : "Mit und ohne Wissen über E bleibt die Wahrscheinlichkeit für F gleich.", dep ? `P_{E}(F)=${rTex(pEF, "frac")}\\neq ${rTex(pF, "frac")}=P(F)` : `P_{E}(F)=${rTex(pEF, "frac")}=P(F)`)]);
  s3.hintRetry = `P_E(F) ist ${rText(pEF, "frac")}. Wie groß ist P(F) aus Schritt 1?`;
  return { steps: [s1, s2, s3], context: `urne3 ${replace ? "mit" : "ohne"} ${equal ? "gleich" : "ungleich"}` };
}
export const baumBlock = blk("unabh-teilvorgaenge-baum", (level, rng) => (level === 1 ? baumL1(rng) : level === 2 ? baumL2(rng) : baumL3(rng)));

// ===========================================================================
// unabh-pruefen

function ctxTab(rng: Rng, t: Tab, c: EvCtx, e: string, f: string): { intro: Content[]; table: Content } {
  const n = tabN(t);
  const intro: Content[] = [text(`${c.pop(n)}: ${c.draw} $${e}$: ${evSentence(c, E1)} $${f}$: ${evSentence(c, F1)}`)];
  void rng;
  const table = ffContent(tabFF(t), { rows: [`$${e}$`, `$\\overline{${e}}$`], cols: [`$${f}$`, `$\\overline{${f}}$`], cell: (_i, _j, v) => [qText(v)] });
  return { intro, table };
}
const nRow = (t: Tab) => t.a + t.b, nCol = (t: Tab) => t.a + t.c;

function pruefL1(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYMS);
  const indep = rng() < 0.5;
  const t = until(() => {
    const base = indepTab(rng, [20, 40, 50, 60, 100], false);
    const n0 = tabN(base);
    return indep ? base : shiftTab(base, pick(rng, [-1, 1]) * randInt(rng, Math.max(2, Math.round(n0 * 0.04)), Math.max(3, Math.round(n0 * 0.1))));
  }, (x) => tabMin(x) >= 1 && (indep ? tabIndep(x) : !tabIndep(x)));
  const n = tabN(t);
  const { intro, table } = ctxTab(rng, t, c, e, f);
  const pF = rat(nCol(t), n), pEF = rat(t.a, nRow(t));
  const dep = !tabIndep(t);
  const s1 = step(`Berechne $P(${f})$ als Bruch.`, [...intro, table, text(`$P(${f})=$`, bf(pF, [[rat(t.a, n), `Das ist P(${e} ∩ ${f}). Gefragt ist die ganze Spalte von ${f}.`]]))],
    `Wie groß ist die Spaltensumme zu ${f}? Wie viele Elemente sind es insgesamt (${n})?`, `P(${f}) = ${rText(pF, "frac")}`,
    [wl("Spalte", `Alle Elemente mit ${f}: ${t.a} + ${t.c}.`, `P(${f})=\\frac{${t.a}+${t.c}}{${n}}=\\frac{${nCol(t)}}{${n}}=${rTex(pF, "frac")}`)]);
  s1.hintRetry = `In der Spalte ${f} stehen ${t.a} + ${t.c} = ${nCol(t)} Elemente, insgesamt ${n}. Wie lautet der Bruch?`;
  const s2 = step(`Berechne $P_{${e}}(${f})$ als Bruch.`, [...intro, table, text(`$P_{${e}}(${f})=$`, bf(pEF, [[rat(t.a, n), "Teile durch die Zeilensumme von E, nicht durch die Gesamtzahl."], [rat(t.a, nCol(t)), "Die Bedingung ist E: Teile durch die Zeilensumme von E."]]))],
    `Wie viele Elemente stehen im Feld ${e} ∩ ${f}, und wie viele gehören zur Zeile ${e}?`, `P_${e}(${f}) = ${rText(pEF, "frac")}`,
    [wl("Zeile E", `${t.a} von ${nRow(t)} Elementen der Zeile ${e} gehören zu ${f}.`, `P_{${e}}(${f})=\\frac{${t.a}}{${t.a}+${t.b}}=${rTex(pEF, "frac")}`)]);
  s2.hintRetry = `Im Feld ${e} ∩ ${f} stehen ${t.a} Elemente, die Zeile ${e} hat ${nRow(t)}. Wie lautet der Bruch?`;
  const opts: MOpt[] = [
    { text: pick(rng, [`Die Anteile sind gleich: ${e} und ${f} sind stochastisch unabhängig.`, `Der Anteil von ${f} ist in ${e} und in der ganzen Gruppe gleich: ${e} und ${f} sind unabhängig.`]), ok: !dep, msg: "Vergleiche P_E(F) und P(F) als Brüche.", why: `P_E(F) = ${rText(pEF, "frac")} und P(F) = ${rText(pF, "frac")}.`, next: "Unabhängig heißt: P_E(F) = P(F)." },
    { text: pick(rng, [`Die Anteile sind verschieden: ${e} und ${f} sind stochastisch abhängig.`, `Der Anteil von ${f} in ${e} und in der ganzen Gruppe ist verschieden: ${e} und ${f} sind abhängig.`]), ok: dep, msg: "Vergleiche P_E(F) und P(F) als Brüche.", why: `P_E(F) = ${rText(pEF, "frac")} und P(F) = ${rText(pF, "frac")}.`, next: "Unabhängig heißt: P_E(F) = P(F)." },
    { text: `Die Zahlen in den Feldern sind verschieden: ${e} und ${f} sind stochastisch abhängig.`, ok: false, msg: "Vergleiche Anteile, nicht Anzahlen.", why: "Verschiedene Anzahlen in den Feldern sagen nichts über Abhängigkeit.", next: "Vergleiche P_E(F) mit P(F)." },
    { text: `Die Zeilensummen sind verschieden: ${e} und ${f} sind stochastisch unabhängig.`, ok: false, msg: "Die Zeilensummen sagen nichts über Unabhängigkeit.", why: "Entscheidend ist der Vergleich von P_E(F) und P(F).", next: "Vergleiche P_E(F) mit P(F)." },
  ];
  const s3 = step(`Sind $${e}$ und $${f}$ stochastisch unabhängig?`, [...intro, table, choiceOpts(rng, opts)],
    `Vergleiche die Anteile für ${f}: in der Zeile ${e} und in der ganzen Gruppe. Sind sie gleich?`, dep ? "P_E(F) ≠ P(F): abhängig." : "P_E(F) = P(F): unabhängig.",
    [wl("Vergleich", "Vergleiche die beiden Anteile als Brüche.", dep ? `P_{${e}}(${f})=${rTex(pEF, "frac")}\\neq ${rTex(pF, "frac")}=P(${f})` : `P_{${e}}(${f})=${rTex(pEF, "frac")}=${rTex(pF, "frac")}=P(${f})`)]);
  s3.hintRetry = `P_${e}(${f}) ist ${rText(pEF, "frac")}. Wie groß ist P(${f}) aus Schritt 1?`;
  return renameEF({ steps: [s1, s2, s3], context: `tafel ${dep ? "abh" : "unabh"} ${c.id}` }, e, f);
}

function pruefL2(rng: Rng): Draft {
  const want = rng() < 0.5;
  const pr = evPair(rng, [DICE2, COINS3, COINS2], (p) => nonTrivial(p.pe) && nonTrivial(p.pf) && nonTrivial(p.pef) && p.indep === want && (p.sp.id !== "coins2" || true) && !rEq(p.pe, rat(1, 1)));
  const [e, f] = pick(rng, SYMS);
  const sp = pr.sp;
  const intro: Content[] = [text(`${sp.intro} ${legendLine(e, pr.e.text)} ${legendLine(f, pr.f.text)}`)];
  const prod = rMul(pr.pe, pr.pf);
  const s1 = step(`Berechne $P(${e})$ und $P(${f})$ als Brüche.`, [...intro, text(`$P(${e})=$`, bf(pr.pe)), text(`$P(${f})=$`, bf(pr.pf))],
    `Welche Ergebnisse gehören zu ${e}, welche zu ${f}? Zähle beide getrennt.`, `P(${e}) = ${rText(pr.pe, "frac")}, P(${f}) = ${rText(pr.pf, "frac")}`,
    [wl(`Ereignis ${e}`, `${probOfCount(sp, pr.e.f)} von ${sp.n} Ergebnissen.`, `P(${e})=\\frac{${probOfCount(sp, pr.e.f)}}{${sp.n}}=${rTex(pr.pe, "frac")}`), wl(`Ereignis ${f}`, `${probOfCount(sp, pr.f.f)} von ${sp.n} Ergebnissen.`, `P(${f})=\\frac{${probOfCount(sp, pr.f.f)}}{${sp.n}}=${rTex(pr.pf, "frac")}`)]);
  const s2 = step(`Berechne $P(${e}\\cap ${f})$ als Bruch.`, [...intro, text(`$P(${e}\\cap ${f})=$`, bf(pr.pef, [[pr.pe, `Das ist P(${e}) allein; ${e} und ${f} gleichzeitig ist seltener.`], [pr.pf, `Das ist P(${f}) allein; ${e} und ${f} gleichzeitig ist seltener.`], ...(pr.indep ? [] : [[prod, "Das ist das Produkt der Einzelwahrscheinlichkeiten. Hier zählen die Ergebnisse, die zu beiden Ereignissen gehören."] as [Rat, string]])]))],
    `Wie viele Ergebnisse gehören zu ${e} und ${f} zugleich?`, `P(${e}∩${f}) = ${rText(pr.pef, "frac")}`,
    [wl("Beide Ereignisse", `${probOfCount(sp, pr.e.f, pr.f.f)} von ${sp.n} Ergebnissen gehören zu beiden.`, `P(${e}\\cap ${f})=\\frac{${probOfCount(sp, pr.e.f, pr.f.f)}}{${sp.n}}=${rTex(pr.pef, "frac")}`)]);
  const s3 = step(`Berechne $P(${e})\\cdot P(${f})$ als Bruch.`, [...intro, text(`$P(${e})\\cdot P(${f})=$`, bf(prod, pr.indep ? [] : [[pr.pef, `Das ist P(${e} ∩ ${f}), nicht das Produkt der Einzelwahrscheinlichkeiten.`]]))],
    `Welches Produkt entsteht aus P(${e}) und P(${f})?`, `P(${e})·P(${f}) = ${rText(prod, "frac")}`,
    [wl("Produkt", "Beide Einzelwahrscheinlichkeiten multiplizieren.", `P(${e})\\cdot P(${f})=${rTex(pr.pe, "frac")}\\cdot ${rTex(pr.pf, "frac")}=${rTex(prod, "frac")}`)]);
  const opts: MOpt[] = [
    { text: `Ja, ${e} und ${f} sind stochastisch unabhängig.`, ok: pr.indep, msg: "Vergleiche die beiden Brüche aus Schritt 2 und 3.", why: `P(${e} ∩ ${f}) = ${rText(pr.pef, "frac")}, P(${e}) · P(${f}) = ${rText(prod, "frac")}.`, next: "Unabhängig heißt: Die beiden Werte sind gleich." },
    { text: `Nein, ${e} und ${f} sind stochastisch abhängig.`, ok: !pr.indep, msg: "Vergleiche die beiden Brüche aus Schritt 2 und 3.", why: `P(${e} ∩ ${f}) = ${rText(pr.pef, "frac")}, P(${e}) · P(${f}) = ${rText(prod, "frac")}.`, next: "Unabhängig heißt: Die beiden Werte sind gleich." },
    { text: `Nein, ${e} und ${f} schließen sich aus.`, ok: false, msg: `Es gibt Ergebnisse, die zu ${e} und ${f} gehören; die Ereignisse schließen sich nicht aus.`, why: `P(${e} ∩ ${f}) ist größer als 0.`, next: "Vergleiche P(E ∩ F) mit P(E) · P(F)." },
    { text: `Ja, weil ${e} und ${f} gemeinsame Ergebnisse haben.`, ok: false, msg: "Gemeinsame Ergebnisse sagen nichts über Unabhängigkeit.", why: "Auch abhängige Ereignisse können gemeinsame Ergebnisse haben.", next: "Vergleiche P(E ∩ F) mit P(E) · P(F)." },
  ];
  const s4 = step(`Gilt $P(${e}\\cap ${f})=P(${e})\\cdot P(${f})$? Was folgt daraus?`, [...intro, choiceOpts(rng, opts)],
    `Sind P(${e} ∩ ${f}) und P(${e}) · P(${f}) gleich groß?`, pr.indep ? "Beide Werte sind gleich: unabhängig." : "Die Werte sind verschieden: abhängig.",
    [wl("Produktkriterium", "E und F sind genau dann unabhängig, wenn P(E ∩ F) = P(E) · P(F) gilt.", pr.indep ? `P(${e}\\cap ${f})=${rTex(pr.pef, "frac")}=P(${e})\\cdot P(${f})` : `P(${e}\\cap ${f})=${rTex(pr.pef, "frac")}\\neq ${rTex(prod, "frac")}=P(${e})\\cdot P(${f})`)]);
  s4.hintRetry = `P(${e} ∩ ${f}) ist ${rText(pr.pef, "frac")}. Wie groß ist P(${e}) · P(${f}) aus Schritt 3?`;
  return renameEF({ steps: [s1, s2, s3, s4], context: `${sp.id} ${pr.indep ? "unabh" : "abh"}` }, e, f);
}
const probOfCount = (sp: typeof DICE2, ...fs: ((o: number[]) => boolean)[]): number => sp.outs.filter((o) => fs.every((f) => f(o))).length;

function pruefL3(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYMS);
  const n = 1000;
  const indepCase = rng() < 0.4;
  const rowSums = [200, 250, 500], colSums = [100, 200, 250, 300, 380, 400, 500, 600, 700];
  const t: Tab = until(() => {
    const nE = pick(rng, rowSums), nF = pick(rng, colSums);
    const a0 = (nE * nF) / n;
    if (!Number.isInteger(a0) || a0 < 20) return null;
    const delta = indepCase ? 0 : pick(rng, [-1, 1]) * randInt(rng, 2, 9);
    const a = a0 + delta;
    return { a, b: nE - a, c: nF - a, d: n - nE - nF + a };
  }, (x) => x !== null && tabMin(x) >= 20) as Tab;
  const dep = !tabIndep(t);
  const { intro, table } = ctxTab(rng, t, c, e, f);
  const a0 = (nRow(t) * nCol(t)) / n;
  const pF = rat(nCol(t), n), pEF = rat(t.a, nRow(t));
  const s1 = step(`Berechne $P(${f})$ als Dezimalzahl.`, [...intro, table, text(`$P(${f})=$`, nf(pF, { decimal: true, width: 6 }))],
    `Wie groß ist die Spaltensumme zu ${f}? Wie viele Elemente sind es insgesamt (${n})?`, `P(${f}) = ${rText(pF, "dec")}`,
    [wl("Spalte", `${t.a} + ${t.c} von ${n}.`, `P(${f})=\\frac{${nCol(t)}}{${n}}=${rTex(pF, "dec")}`)]);
  s1.hintRetry = `Die Spalte ${f} hat ${t.a} + ${t.c} = ${nCol(t)} Elemente von ${n}.`;
  const s2 = step(`Berechne $P_{${e}}(${f})$ als Dezimalzahl.`, [...intro, table, text(`$P_{${e}}(${f})=$`, nf(pEF, { decimal: true, width: 6, mistakes: [pm(t.a / n, "Teile durch die Zeilensumme von E, nicht durch die Gesamtzahl.", "Du hast durch 1 000 geteilt.", "Die Bedingung E bedeutet: Du betrachtest nur die Zeile von E.")] }))],
    `Welcher Wert steht im Feld ${e} ∩ ${f}, und wie groß ist die Zeilensumme von ${e}?`, `P_${e}(${f}) = ${rText(pEF, "dec")}`,
    [wl("Zeile E", `${t.a} von ${nRow(t)}.`, `P_{${e}}(${f})=\\frac{${t.a}}{${nRow(t)}}=${rTex(pEF, "dec")}`)]);
  s2.hintRetry = `Im Feld ${e} ∩ ${f} stehen ${t.a} Elemente, die Zeile ${e} hat ${nRow(t)}.`;
  const opts: MOpt[] = dep
    ? [{ text: pick(rng, [`Abhängig: ${e} und ${f} unterscheiden sich in den Anteilen, auch wenn der Unterschied klein ist.`, `Abhängig: P_${e}(${f}) und P(${f}) sind verschieden, auch wenn sie nahe beieinander liegen.`, `Abhängig: P_${e}(${f}) und P(${f}) sind nicht gleich.`]), ok: true },
      { text: `Unabhängig: P_${e}(${f}) und P(${f}) liegen so nahe beieinander, dass man sie gleichsetzen darf.`, ok: false, msg: "Unabhängigkeit verlangt exakte Gleichheit, nicht ungefähre.", why: "Auch ein kleiner Unterschied bedeutet: abhängig.", next: "Vergleiche die Werte genau." },
      { text: `Unabhängig: Die Zahlen in den Feldern der Tafel sind ähnlich groß.`, ok: false, msg: "Die Größe der Felder entscheidet nicht über Unabhängigkeit.", why: "Vergleiche die Anteile, nicht die Anzahlen.", next: "Vergleiche P_E(F) und P(F)." },
      { text: `Abhängig: $${e}\\cap ${f}$ ist kleiner als $${e}\\cap\\overline{${f}}$.`, ok: false, msg: "Die Größe der Felder entscheidet nicht über Unabhängigkeit.", why: "Vergleiche die Anteile, nicht die Anzahlen.", next: "Vergleiche P_E(F) und P(F)." }]
    : [{ text: pick(rng, [`Unabhängig: P_${e}(${f}) und P(${f}) sind gleich groß.`, `Unabhängig: Das Wissen über ${e} ändert die Wahrscheinlichkeit von ${f} nicht.`]), ok: true },
      { text: `Abhängig: $${e}\\cap ${f}$ ist kleiner als $${e}\\cap\\overline{${f}}$.`, ok: false, msg: "Die Größe der Felder entscheidet nicht über Unabhängigkeit.", why: "Vergleiche die Anteile, nicht die Anzahlen.", next: "Vergleiche P_E(F) und P(F)." },
      { text: `Abhängig: Die Felder der Tafel sind verschieden groß.`, ok: false, msg: "Verschieden große Felder sagen nichts über Abhängigkeit.", why: "Vergleiche die Anteile, nicht die Anzahlen.", next: "Vergleiche P_E(F) und P(F)." },
      { text: `Abhängig: Die Zeilensummen sind nicht gleich.`, ok: false, msg: "Die Zeilensummen entscheiden nicht über Unabhängigkeit.", why: "Vergleiche die Anteile, nicht die Anzahlen.", next: "Vergleiche P_E(F) und P(F)." }];
  const s3 = step(`Sind $${e}$ und $${f}$ stochastisch unabhängig?`, [...intro, table, choiceOpts(rng, opts)],
    `Vergleiche P_${e}(${f}) mit P(${f}). Sind die beiden Werte genau gleich?`, dep ? "P_E(F) ≠ P(F): abhängig." : "P_E(F) = P(F): unabhängig.",
    [wl("Vergleich", "Unabhängig verlangt exakt gleiche Werte.", dep ? `P_{${e}}(${f})=${rTex(pEF, "dec")}\\neq ${rTex(pF, "dec")}=P(${f})` : `P_{${e}}(${f})=${rTex(pEF, "dec")}=P(${f})`)]);
  s3.hintRetry = `P_${e}(${f}) ist ${rText(pEF, "dec")}. Wie groß ist P(${f}) aus Schritt 1?`;
  const s4 = step(`Wie viele Elemente müssten in $${e}\\cap ${f}$ liegen, damit $${e}$ und $${f}$ unabhängig sind? Die Zeilen- und Spaltensummen bleiben gleich.`, [...intro, table, text("Anzahl: ", nf(a0, { unit: c.pl, width: 5, mistakes: dep ? [pm(t.a, "Das ist der Wert in der Tafel, nicht der für Unabhängigkeit.", "Du hast das Feld abgelesen.", "Unabhängig: P(E ∩ F) = P(E) · P(F). Rechne mit der Anzahl.")] : [] }))],
    `Bilde das Produkt aus der Zeilensumme von ${e} und der Spaltensumme von ${f}. Durch welche Zahl teilst du?`, `${a0} ${c.pl}`,
    [wl("Produktkriterium", "Anzahl = Zeilensumme · Spaltensumme : Gesamtzahl.", `${t.a === a0 ? "" : ""}n(${e}\\cap ${f})=\\frac{${nRow(t)}\\cdot ${nCol(t)}}{${n}}=${a0}`)]);
  s4.hintRetry = `Zeilensumme ${nRow(t)} mal Spaltensumme ${nCol(t)} ergibt ${nRow(t) * nCol(t)}. Teile durch ${n}.`;
  return renameEF({ steps: [s1, s2, s3, s4], context: `knapp ${dep ? "abh" : "unabh"} ${c.id}` }, e, f);
}
export const pruefenBlock = blk("unabh-pruefen", (level, rng) => (level === 1 ? pruefL1(rng) : level === 2 ? pruefL2(rng) : pruefL3(rng)));

// ===========================================================================
// unabh-vierfeldertafel

interface GCtx { rows: [string, string]; cols: [string, string]; scene: string; pl: string; mover: [string, string]; verb: (from: string, to: string) => string; one: [string, string] }
const GCTX: GCtx[] = [
  { rows: ["Schule A", "Schule B"], cols: ["einheimisch", "auswärtig"], scene: "An zwei Schulen wurde die Herkunft der Schülerinnen und Schüler erfasst.", pl: "Schüler", mover: ["Eine einheimische Schülerin", "Ein auswärtiger Schüler"], verb: (a, b) => `wechselt von ${a} zu ${b}`, one: ["einheimisch", "auswärtig"] },
  { rows: ["Klasse 11a", "Klasse 11b"], cols: ["Haustier", "kein Haustier"], scene: "In zwei Klassen wurde gefragt, ob die Kinder ein Haustier haben.", pl: "Kinder", mover: ["Ein Kind mit Haustier", "Ein Kind ohne Haustier"], verb: (a, b) => `wechselt von ${a} in ${b}`, one: ["mit Haustier", "ohne Haustier"] },
  { rows: ["Filiale Nord", "Filiale Süd"], cols: ["Kundenkarte", "keine Kundenkarte"], scene: "In zwei Filialen eines Buchladens wurden Kunden befragt.", pl: "Kunden", mover: ["Ein Kunde mit Kundenkarte", "Ein Kunde ohne Kundenkarte"], verb: (a, b) => `wechselt von ${a} zu ${b}`, one: ["mit Kundenkarte", "ohne Kundenkarte"] },
  { rows: ["Verein A", "Verein B"], cols: ["Jugendliche", "Erwachsene"], scene: "Zwei Sportvereine haben ihre Mitglieder nach dem Alter erfasst.", pl: "Mitglieder", mover: ["Ein Jugendlicher", "Ein Erwachsener"], verb: (a, b) => `wechselt von ${a} zu ${b}`, one: ["jugendlich", "erwachsen"] },
];
const gTable = (g: GCtx, t: Tab): Content => ffContent(tabFF(t), { rows: g.rows, cols: g.cols, cell: (_i, _j, v) => [qText(v)] });

function famL1(rng: Rng): Draft {
  const g = pick(rng, GCTX);
  const indep = rng() < 0.6;
  const t = until(() => {
    const base = indepTab(rng, [60, 100, 120, 200], false);
    return indep ? base : shiftTab(base, pick(rng, [-1, 1]) * randInt(rng, 3, Math.max(4, Math.round(tabN(base) * 0.08))));
  }, (x) => tabMin(x) >= 1 && (indep ? tabIndep(x) : !tabIndep(x)));
  const dep = !tabIndep(t);
  const p1 = rat(t.a, nRow(t)), p2 = rat(t.c, t.c + t.d);
  const intro: Content[] = [text(`${g.scene} Die Tafel zeigt die Anzahlen.`), gTable(g, t)];
  const lab = (i: number) => `Anteil „${g.cols[0]}“ in ${g.rows[i]}: `;
  const s1 = step(`Berechne den Anteil „${g.cols[0]}“ in jeder Zeile als Bruch.`, [...intro, text(lab(0), bf(p1, [[rat(t.a, tabN(t)), "Teile durch die Zeilensumme, nicht durch die Gesamtzahl."]])), text(lab(1), bf(p2, [[rat(t.c, tabN(t)), "Teile durch die Zeilensumme, nicht durch die Gesamtzahl."]]))],
    `Für „${g.cols[0]}“ stehen in ${g.rows[0]} ${t.a} und in ${g.rows[1]} ${t.c}. Wie viele gehören jeweils zur ganzen Zeile?`, `${rText(p1, "frac")} und ${rText(p2, "frac")}`,
    [wl(g.rows[0], `${t.a} von ${nRow(t)}.`, `\\frac{${t.a}}{${nRow(t)}}=${rTex(p1, "frac")}`), wl(g.rows[1], `${t.c} von ${t.c + t.d}.`, `\\frac{${t.c}}{${t.c + t.d}}=${rTex(p2, "frac")}`)]);
  s1.hintRetry = `In ${g.rows[0]} stehen ${t.a} von ${nRow(t)}, in ${g.rows[1]} ${t.c} von ${t.c + t.d}.`;
  const opts: MOpt[] = [
    { text: "Die Merkmale sind stochastisch unabhängig: Die Anteile sind in beiden Zeilen gleich.", ok: !dep, msg: "Vergleiche die beiden Anteile aus Schritt 1.", why: `Die Anteile sind ${rText(p1, "frac")} und ${rText(p2, "frac")}.`, next: "Unabhängig heißt: gleiche Anteile in allen Zeilen." },
    { text: "Die Merkmale sind stochastisch abhängig: Die Anteile sind in den beiden Zeilen verschieden.", ok: dep, msg: "Vergleiche die beiden Anteile aus Schritt 1.", why: `Die Anteile sind ${rText(p1, "frac")} und ${rText(p2, "frac")}.`, next: "Unabhängig heißt: gleiche Anteile in allen Zeilen." },
    { text: "Die Merkmale sind stochastisch abhängig: Die Zeilen sind verschieden groß.", ok: false, msg: "Die Größe der Zeilen sagt nichts über Abhängigkeit.", why: "Vergleiche die Anteile, nicht die Zeilensummen.", next: "Vergleiche die Anteile aus Schritt 1." },
    { text: "Die Merkmale sind stochastisch unabhängig: Die Zahlen in den Feldern sind ähnlich groß.", ok: false, msg: "Ähnlich große Felder bedeuten nicht gleiche Anteile.", why: "Vergleiche die Anteile genau.", next: "Vergleiche die Anteile aus Schritt 1." },
  ];
  const s2 = step("Sind die beiden Merkmale stochastisch unabhängig?", [...intro, choiceOpts(rng, opts)],
    `Sind die Anteile für „${g.cols[0]}“ in ${g.rows[0]} und ${g.rows[1]} gleich groß?`, dep ? "Verschiedene Anteile: abhängig." : "Gleiche Anteile: unabhängig.",
    [wl("Vergleich", "Vergleiche die Anteile beider Zeilen.", dep ? `${rTex(p1, "frac")}\\neq ${rTex(p2, "frac")}` : `${rTex(p1, "frac")}=${rTex(p2, "frac")}`)]);
  s2.hintRetry = `Der Anteil in ${g.rows[0]} ist ${rText(p1, "frac")}. Wie groß ist der Anteil in ${g.rows[1]}?`;
  return { steps: [s1, s2], context: `anteile ${dep ? "abh" : "unabh"}` };
}

function famL2(rng: Rng): Draft {
  const g = pick(rng, GCTX);
  const startIndep = rng() < 0.5;
  const p = pick(rng, [rat(2, 5), rat(3, 7), rat(4, 7), rat(3, 8), rat(5, 8), rat(2, 7), rat(3, 5), rat(1, 3), rat(2, 3)]);
  const k1 = randInt(rng, 2, 6);
  let k2 = randInt(rng, 2, 6);
  if (k2 === k1) k2 = k1 === 6 ? 5 : k1 + 1;
  const mover = rng() < 0.5 ? 0 : 1; // Spalte des wechselnden Elements
  const mk2 = (k: number): Tab => ({ a: p.n * k, b: (p.d - p.n) * k, c: 0, d: 0 });
  const A = mk2(k1), B = mk2(k2);
  const T1: Tab = { a: A.a, b: A.b, c: B.a, d: B.b }; // unabhängig (Zeile A / Zeile B)
  // Wechsel von A nach B (Spalte `mover`): Zustand nach dem Wechsel; im Fall „abhängig → unabhängig“ ist T1 der Zustand NACH dem Wechsel
  const moveAB = (t: Tab, col: number): Tab => (col === 0 ? { ...t, a: t.a - 1, c: t.c + 1 } : { ...t, b: t.b - 1, d: t.d + 1 });
  const moveBA = (t: Tab, col: number): Tab => (col === 0 ? { ...t, a: t.a + 1, c: t.c - 1 } : { ...t, b: t.b + 1, d: t.d - 1 });
  // Ausgangstafel T0 und Tafel nach dem Wechsel T2
  const T0 = startIndep ? T1 : moveBA(T1, mover);
  const T2 = moveAB(T0, mover);
  if (tabMin(T0) < 1 || tabMin(T2) < 1 || tabN(T0) > 90) return famL2(rng);
  const dep0 = !tabIndep(T0), dep2 = !tabIndep(T2);
  const row = (t: Tab, i: number): Rat => rat(i === 0 ? t.a : t.c, i === 0 ? t.a + t.b : t.c + t.d);
  const colTxt = g.cols[0];
  const intro0: Content[] = [text(`${g.scene} Die Tafel zeigt die Anzahlen.`), gTable(g, T0)];
  const s1 = step(`Berechne den Anteil „${colTxt}“ in jeder Zeile als Bruch.`, [...intro0, text(`Anteil in ${g.rows[0]}: `, bf(row(T0, 0))), text(`Anteil in ${g.rows[1]}: `, bf(row(T0, 1)))],
    `Für „${colTxt}“ stehen in ${g.rows[0]} ${T0.a} und in ${g.rows[1]} ${T0.c}. Wie viele gehören jeweils zur ganzen Zeile?`, `${rText(row(T0, 0), "frac")} und ${rText(row(T0, 1), "frac")}`,
    [wl(g.rows[0], "Feld durch Zeilensumme.", `\\frac{${T0.a}}{${T0.a + T0.b}}=${rTex(row(T0, 0), "frac")}`), wl(g.rows[1], "Feld durch Zeilensumme.", `\\frac{${T0.c}}{${T0.c + T0.d}}=${rTex(row(T0, 1), "frac")}`)]);
  s1.hintRetry = `In ${g.rows[0]} stehen ${T0.a} von ${T0.a + T0.b}, in ${g.rows[1]} ${T0.c} von ${T0.c + T0.d}.`;
  const chOpts = (dep: boolean, ra: Rat, rb: Rat): MOpt[] => [
    { text: "Die Merkmale sind stochastisch unabhängig.", ok: !dep, msg: "Vergleiche die beiden Anteile genau.", why: `Die Anteile sind ${rText(ra, "frac")} und ${rText(rb, "frac")}.`, next: "Unabhängig heißt: In beiden Zeilen ist der Anteil exakt gleich." },
    { text: "Die Merkmale sind stochastisch abhängig.", ok: dep, msg: "Vergleiche die beiden Anteile genau.", why: `Die Anteile sind ${rText(ra, "frac")} und ${rText(rb, "frac")}.`, next: "Unabhängig heißt: In beiden Zeilen ist der Anteil exakt gleich." },
    { text: "Das lässt sich aus der Tafel nicht sagen, weil die Zeilen verschieden groß sind.", ok: false, msg: "Die Tafel enthält alle nötigen Zahlen.", why: "Es genügt, die beiden Anteile zu vergleichen.", next: "Vergleiche die beiden Anteile." },
  ];
  const s2 = step("Wie hängen die beiden Merkmale zusammen?", [...intro0, choiceOpts(rng, chOpts(dep0, row(T0, 0), row(T0, 1)))],
    `Vergleiche die Anteile „${colTxt}“ in ${g.rows[0]} und ${g.rows[1]}. Sind sie gleich?`, dep0 ? "Verschiedene Anteile: abhängig." : "Gleiche Anteile: unabhängig.",
    [wl("Vergleich", "Unabhängig heißt exakt gleiche Anteile.", dep0 ? `${rTex(row(T0, 0), "frac")}\\neq ${rTex(row(T0, 1), "frac")}` : `${rTex(row(T0, 0), "frac")}=${rTex(row(T0, 1), "frac")}`)]);
  s2.hintRetry = `Der Anteil in ${g.rows[0]} ist ${rText(row(T0, 0), "frac")}. Wie groß ist er in ${g.rows[1]}?`;
  const moveText = `${g.mover[mover]} ${g.verb(g.rows[0], g.rows[1])}.`;
  const intro2: Content[] = [text(moveText), gTable(g, T0)];
  const s3 = step(`Berechne die Anteile „${colTxt}“ nach dem Wechsel in beiden Zeilen als Bruch.`, [...intro2, text(`Anteil in ${g.rows[0]}: `, bf(row(T2, 0))), text(`Anteil in ${g.rows[1]}: `, bf(row(T2, 1)))],
    `${g.mover[mover]} ${g.verb(g.rows[0], g.rows[1])}: Wie viele gehören danach in jeder Zeile zu „${colTxt}“?`, `${rText(row(T2, 0), "frac")} und ${rText(row(T2, 1), "frac")}`,
    [wl("Neue Tafel", "Der wechselnde Fall wird in der einen Zeile abgezogen und in der anderen dazugezählt.", `\\frac{${T2.a}}{${T2.a + T2.b}}=${rTex(row(T2, 0), "frac")},\\qquad \\frac{${T2.c}}{${T2.c + T2.d}}=${rTex(row(T2, 1), "frac")}`)]);
  s3.hintRetry = `In der alten Tafel stehen in ${g.rows[0]} ${T0.a} und in ${g.rows[1]} ${T0.c}. Eines wandert in die andere Zeile.`;
  const opts4: MOpt[] = [
    { text: "Jetzt sind sie stochastisch unabhängig, weil die Anteile gleich sind.", ok: !dep2, msg: "Vergleiche die neuen Anteile genau.", why: `Die Anteile sind ${rText(row(T2, 0), "frac")} und ${rText(row(T2, 1), "frac")}.`, next: "Schon eine Person ändert die Anteile; sind sie jetzt exakt gleich?" },
    { text: "Jetzt sind sie stochastisch abhängig, weil die Anteile verschieden sind.", ok: dep2, msg: "Vergleiche die neuen Anteile genau.", why: `Die Anteile sind ${rText(row(T2, 0), "frac")} und ${rText(row(T2, 1), "frac")}.`, next: "Unabhängig heißt exakt gleiche Anteile; schon eine Person ändert sie." },
    { text: "Sie bleiben so wie vorher, weil sich nur eine einzige Person ändert und das die Anteile nicht verschiebt.", ok: false, msg: "Unabhängig heißt exakt gleiche Anteile; schon eine Person ändert sie.", why: "Auch ein einzelner Wechsel verschiebt die Anteile beider Zeilen.", next: "Berechne die neuen Anteile und vergleiche sie." },
  ];
  const s4 = step("Wie hängen die Merkmale jetzt zusammen?", [...intro2, choiceOpts(rng, opts4)],
    `Sind die neuen Anteile „${colTxt}“ in ${g.rows[0]} und ${g.rows[1]} gleich?`, dep2 ? "Verschiedene Anteile: abhängig." : "Gleiche Anteile: unabhängig.",
    [wl("Vergleich", "Unabhängig heißt exakt gleiche Anteile.", dep2 ? `${rTex(row(T2, 0), "frac")}\\neq ${rTex(row(T2, 1), "frac")}` : `${rTex(row(T2, 0), "frac")}=${rTex(row(T2, 1), "frac")}`)]);
  s4.hintRetry = `Der neue Anteil in ${g.rows[0]} ist ${rText(row(T2, 0), "frac")}. Wie groß ist er in ${g.rows[1]}?`;
  return { steps: [s1, s2, s3, s4], context: `wechsel ${startIndep ? "u2a" : "a2u"}` };
}

function famL3(rng: Rng): Draft {
  const [e, f] = pick(rng, SYMS);
  const ps = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
  const pe = pick(rng, ps), pf = until(() => pick(rng, ps), (x) => x !== pe || rng() < 0.3);
  const evNeg = rng() < 0.4, fNeg = rng() < 0.4;
  // gegeben sind P(ev1) und P(ev2); ev1 ∈ {E, Ē}, ev2 ∈ {F, F̄}
  const pE = evNeg ? 1 - pe : pe, pF = fNeg ? 1 - pf : pf;
  const r1 = rat(Math.round(pE * 100), 100), c1 = rat(Math.round(pF * 100), 100);
  const cells: Rat[][] = [[rMul(r1, c1), rMul(r1, rSub(R1, c1))], [rMul(rSub(R1, r1), c1), rMul(rSub(R1, r1), rSub(R1, c1))]];
  const ev1 = evNeg ? `\\overline{${e}}` : e, ev2 = fNeg ? `\\overline{${f}}` : f;
  const given = `$P(${ev1})=${dTex(pe)}$ und $P(${ev2})=${dTex(pf)}$`;
  const rowSums = [r1, rSub(R1, r1)], colSums = [c1, rSub(R1, c1)];
  const dec = (r: Rat): string => dText(rVal(r));
  const mkTable = (fields: boolean): Content => {
    const ans = [[cells[0][0], cells[0][1]], [cells[1][0], cells[1][1]]];
    return {
      t: "fourfold", rowHeads: [`$${e}$`, `$\\overline{${e}}$`], colHeads: [`$${f}$`, `$\\overline{${f}}$`],
      cells: [0, 1, 2].map((i) => [0, 1, 2].map((j): Inline[] => {
        if (i < 2 && j < 2) return fields ? [nf(ans[i][j], { decimal: true, width: 5, mistakes: [pm(Math.abs(rVal(rowSums[i]) - rVal(colSums[j])), "Bei Unabhängigkeit multiplizierst du die Randwahrscheinlichkeiten.", "Du hast die Randwahrscheinlichkeiten subtrahiert.", "Jedes Feld ist das Produkt der Randwahrscheinlichkeit seiner Zeile und seiner Spalte.")].filter((m) => Math.abs(m.value - rVal(ans[i][j])) > 1e-9) })] : [dec(ans[i][j])];
        if (i === 2 && j === 2) return ["1"];
        return [dec(i === 2 ? colSums[j] : rowSums[i])];
      })),
    } as Content;
  };
  const intro: Content[] = [text(`Für die Ereignisse $${e}$ und $${f}$ gilt ${given}. $${e}$ und $${f}$ sind stochastisch unabhängig. Ergänze die Tafel.`)];
  void ev1; void ev2;
  const ws = [0, 1].flatMap((i) => [0, 1].map((j) => {
    const ri = i === 0 ? e : `\\overline{${e}}`, cj = j === 0 ? f : `\\overline{${f}}`;
    return wl(`${i === 0 ? "" : "nicht "}${e} und ${j === 0 ? "" : "nicht "}${f}`, "Bei Unabhängigkeit: Feld = Randwahrscheinlichkeit der Zeile mal Randwahrscheinlichkeit der Spalte.", `P(${ri}\\cap ${cj})=P(${ri})\\cdot P(${cj})=${rTex(rowSums[i], "dec")}\\cdot ${rTex(colSums[j], "dec")}=${rTex(cells[i][j], "dec")}`);
  }));
  const s1 = step("Trage die vier inneren Felder ein (als Dezimalzahl).", [...intro, mkTable(true)],
    `Am Rand stehen die Wahrscheinlichkeiten der Zeilen und Spalten. Welches Produkt gehört in das Feld $${ev1} \\cap ${ev2}$?`, "Feld = Produkt der Randwahrscheinlichkeiten.", ws);
  s1.hintRetry = `Am Rand stehen ${dec(rowSums[0])} und ${dec(rowSums[1])}, oben ${dec(colSums[0])} und ${dec(colSums[1])}. Multipliziere Zeilen- und Spaltenwert.`;
  // zweite Frage: eine bedingte Wahrscheinlichkeit = Randwahrscheinlichkeit
  const gi = pick(rng, [0, 1]), tj = pick(rng, [0, 1]);
  const gTex = gi === 0 ? e : `\\overline{${e}}`, tTex = tj === 0 ? f : `\\overline{${f}}`;
  const val = colSums[tj];
  const s2 = step(`Berechne $P_{${gTex}}(${tTex})$ als Dezimalzahl.`, [...intro, mkTable(false), text(`$P_{${gTex}}(${tTex})=$`, nf(val, { decimal: true, width: 5, mistakes: [pm(rVal(cells[gi][tj]), "Teile das Feld durch die Zeilensumme der Bedingung.", "Das ist das Feld selbst, nicht der Anteil in der Zeile.", "Die Bedingung bedeutet: Du betrachtest nur die Zeile von " + (gi === 0 ? "E" : "nicht E") + ".")].filter((m) => Math.abs(m.value - rVal(val)) > 1e-9) }))],
    `Zur Zeile $${gTex}$ gehört die Summe ${dec(rowSums[gi])}. Welches Feld steht dort bei $${tTex}$?`, `$P_{${gTex}}(${tTex})=${rTex(val, "dec")}$`,
    [wl("Bedingte Wahrscheinlichkeit", "Feld durch Zeilensumme.", `P_{${gTex}}(${tTex})=\\frac{${rTex(cells[gi][tj], "dec")}}{${rTex(rowSums[gi], "dec")}}=${rTex(val, "dec")}=P(${tTex})`)]);
  s2.hintRetry = `Im Feld $${gTex} \\cap ${tTex}$ steht ${dec(cells[gi][tj])}, die Zeile $${gTex}$ hat ${dec(rowSums[gi])}. Teile das Feld durch die Zeilensumme.`;
  return renameEF({ steps: [s1, s2], context: "konstruieren" }, e, f);
}
export const vierfeldBlock = blk("unabh-vierfeldertafel", (level, rng) => (level === 1 ? famL1(rng) : level === 2 ? famL2(rng) : famL3(rng)));

// ===========================================================================
// unabh-modellannahme

interface MCtx { setup: (p: string) => string; pl: string; one: string; both: string; any: string; none: string; /** Gegenteil-Ereignis, Satzteil */ right: string[]; args: string[]; bad?: boolean }
const L1CTX: MCtx[] = [
  { setup: (p) => `Eine Expedition nimmt zwei Taschenlampen mit. Jede leuchtet mit der Wahrscheinlichkeit ${p}.`, pl: "Taschenlampen", one: "Taschenlampe", both: "beide Taschenlampen leuchten", any: "mindestens eine Taschenlampe leuchtet", none: "keine Taschenlampe leuchtet", right: [], args: [] },
  { setup: (p) => `Eine Anlage hat zwei Sensoren. Jeder Sensor erkennt einen Defekt mit der Wahrscheinlichkeit ${p}.`, pl: "Sensoren", one: "Sensor", both: "beide Sensoren melden den Defekt", any: "mindestens ein Sensor meldet den Defekt", none: "kein Sensor meldet den Defekt", right: [], args: [] },
  { setup: (p) => `Zwei Studierende reichen unabhängig voneinander ein Projekt ein. Jedes Projekt wird mit der Wahrscheinlichkeit ${p} angenommen.`, pl: "Projekte", one: "Projekt", both: "beide Projekte werden angenommen", any: "mindestens ein Projekt wird angenommen", none: "kein Projekt wird angenommen", right: [], args: [] },
  { setup: (p) => `In einem Haus hängen zwei Rauchmelder. Jeder löst bei Rauch mit der Wahrscheinlichkeit ${p} aus.`, pl: "Rauchmelder", one: "Rauchmelder", both: "beide Rauchmelder lösen aus", any: "mindestens ein Rauchmelder löst aus", none: "kein Rauchmelder löst aus", right: [], args: [] },
  { setup: (p) => `Zwei Bäckereien beliefern ein Café. Jede liefert mit der Wahrscheinlichkeit ${p} pünktlich.`, pl: "Bäckereien", one: "Bäckerei", both: "beide Bäckereien liefern pünktlich", any: "mindestens eine Bäckerei liefert pünktlich", none: "keine Bäckerei liefert pünktlich", right: [], args: [] },
  { setup: (p) => `Zwei Pumpen sichern einen Keller. Jede Pumpe springt bei Hochwasser mit der Wahrscheinlichkeit ${p} an.`, pl: "Pumpen", one: "Pumpe", both: "beide Pumpen springen an", any: "mindestens eine Pumpe springt an", none: "keine Pumpe springt an", right: [], args: [] },
  { setup: (p) => `Zwei Kandidatinnen bewerben sich unabhängig voneinander auf eine Stelle. Jede hat mit der Wahrscheinlichkeit ${p} Erfolg.`, pl: "Kandidatinnen", one: "Kandidatin", both: "beide Kandidatinnen haben Erfolg", any: "mindestens eine Kandidatin hat Erfolg", none: "keine Kandidatin hat Erfolg", right: [], args: [] },
  { setup: (p) => `Ein Imker besitzt zwei Völker. Jedes Volk überlebt den Winter mit der Wahrscheinlichkeit ${p}.`, pl: "Völker", one: "Volk", both: "beide Völker überleben", any: "mindestens ein Volk überlebt", none: "kein Volk überlebt", right: [], args: [] },
];
const pctOf = (p: number): string => `${Math.round(p * 100)} %`;
const nonPl = ["Die beiden {pl} hängen voneinander ab.", "Die beiden {pl} verhalten sich immer gleich.", "Die beiden {pl} schließen sich gegenseitig aus."];
const yesPl = ["Die beiden {pl} beeinflussen sich nicht.", "Die beiden {pl} sind stochastisch unabhängig.", "Das Verhalten der beiden {pl} hat nichts miteinander zu tun."];
const fillPl = (s: string, c: MCtx): string => s.replace("{pl}", c.pl);

function modL1(rng: Rng): Draft {
  const c = pick(rng, L1CTX);
  const p = pick(rng, [0.5, 0.6, 0.7, 0.8, 0.9]);
  const intro: Content[] = [text(c.setup(pctOf(p)))];
  const pBoth = rat(Math.round(p * p * 100), 100), pAny = rSub(R1, rat(Math.round((1 - p) * (1 - p) * 100), 100));
  const opts: MOpt[] = [
    { text: fillPl(pick(rng, yesPl), c), ok: true },
    ...sample(rng, nonPl, 3).map((t): MOpt => ({ text: fillPl(t, c), ok: false, msg: "Mit dieser Annahme kann man die Wahrscheinlichkeiten nicht einfach multiplizieren.", why: "Zum Multiplizieren braucht man, dass der eine Vorgang den anderen nicht beeinflusst.", next: "Welche Annahme erlaubt die Pfadregel mit festen Wahrscheinlichkeiten?" })),
  ];
  const s1 = step(`Welche Annahme braucht man, um die Wahrscheinlichkeit durch Multiplizieren zu berechnen?`, [...intro, choiceOpts(rng, opts)],
    `Zwei ${c.pl} mit je ${pctOf(p)}: Was muss zwischen ihnen gelten, damit du einfach multiplizieren darfst?`, "Annahme: Die Vorgänge sind unabhängig.",
    [wl("Annahme", "Das Produktkriterium P(E ∩ F) = P(E) · P(F) gilt nur bei Unabhängigkeit.", "P(E\\cap F)=P(E)\\cdot P(F)")]);
  s1.hintRetry = `Für zwei ${c.pl} mit je ${pctOf(p)} rechnest du ${pctOf(p)} · ${pctOf(p)}, wenn sich die Vorgänge nicht beeinflussen.`;
  const s2 = step(`Mit welcher Wahrscheinlichkeit gilt: ${c.both}? Nimm Unabhängigkeit an.`, [...intro, text("Wahrscheinlichkeit: ", nf(pBoth, { decimal: true, width: 5, mistakes: [pm(p, "Beide müssen es schaffen: multipliziere die Wahrscheinlichkeiten.", "Du hast nur eine Wahrscheinlichkeit angegeben.", "Wende die Pfadregel auf beide Vorgänge an."), pm(Math.min(1, 2 * p), "Beide müssen zugleich eintreten: Wahrscheinlichkeiten werden nicht addiert.", "Du hast addiert.", "Multipliziere.")] }))],
    `Jede ${c.one} mit ${pctOf(p)}: Welche Rechenart verbindet zwei Wahrscheinlichkeiten bei „und“?`, `${dText(rVal(pBoth))} – beide Wahrscheinlichkeiten multipliziert`,
    [wl("Produkt", "Unabhängig: Wahrscheinlichkeiten multiplizieren.", `P(\\text{beide})=${dTex(p)}\\cdot ${dTex(p)}=${rTex(pBoth, "dec")}`)]);
  s2.hintRetry = `Für jeden der beiden Vorgänge gilt ${pctOf(p)}. Multipliziere die beiden Wahrscheinlichkeiten.`;
  const none = rat(Math.round((1 - p) * (1 - p) * 100), 100);
  const s3 = step(`Mit welcher Wahrscheinlichkeit gilt: ${c.any}?`, [...intro, text("Wahrscheinlichkeit: ", nf(pAny, { decimal: true, width: 5, mistakes: [pm(rVal(none), "Das ist die Wahrscheinlichkeit, dass keines von beiden eintritt (Gegenereignis).", "Du hast das Gegenereignis berechnet.", "Ziehe das Gegenereignis von 1 ab.")] }))],
    `Gegenteil von „${c.any}“: Wie lautet dieser Fall, und wie wahrscheinlich ist er bei ${pctOf(p)}?`, `${dText(rVal(pAny))} – Gegenereignis von 1 abgezogen`,
    [wl("Gegenereignis", `Das Gegenteil: ${c.none}.`, `P(\\text{keiner})=${dTex(1 - p)}\\cdot ${dTex(1 - p)}=${rTex(none, "dec")}`), wl("Ergebnis", "Von 1 abziehen.", `P(\\text{mindestens einer})=1-${rTex(none, "dec")}=${rTex(pAny, "dec")}`)]);
  s3.hintRetry = `Das Gegenereignis ist: ${c.none}. Seine Wahrscheinlichkeit ist ${dText(rVal(none))}.`;
  return { steps: [s1, s2, s3], context: `modell1 ${c.pl}` };
}

interface PCtx { setup: (p: string) => string; both: string; pl: string; shared: string; right: [string, string]; wrong: [string, string] }
const L2CTX: PCtx[] = [
  { setup: (p) => `Zwei Pakete werden im selben Lieferwagen transportiert. Jedes Paket hat mit der Wahrscheinlichkeit ${p} Verspätung.`, both: "beide Pakete pünktlich ankommen", pl: "Pakete", shared: "Beide Pakete fahren im selben Lieferwagen.", right: ["Derselbe Stau betrifft beide Pakete.", "Beide Pakete hängen vom selben Fahrer ab."], wrong: ["Die beiden Pakete haben verschiedene Empfänger.", "Die beiden Pakete sind verschieden schwer."] },
  { setup: (p) => `Zwei Server stehen im selben Rechenzentrum. Jeder Server fällt mit der Wahrscheinlichkeit ${p} im Monat aus.`, both: "beide Server den Monat überstehen", pl: "Server", shared: "Beide Server stehen im selben Rechenzentrum.", right: ["Ein Stromausfall betrifft beide Server.", "Beide Server hängen an derselben Kühlung."], wrong: ["Die beiden Server haben verschiedene Namen.", "Die beiden Server laufen unterschiedliche Programme."] },
  { setup: (p) => `Zwei Aufzüge befinden sich im selben Gebäude. Jeder Aufzug hat mit der Wahrscheinlichkeit ${p} im Jahr eine Störung.`, both: "beide Aufzüge ohne Störung bleiben", pl: "Aufzüge", shared: "Beide Aufzüge hängen am selben Gebäude.", right: ["Bei einem Stromausfall im Gebäude fallen beide aus.", "Dieselbe Firma wartet beide Aufzüge."], wrong: ["Die Aufzüge haben verschiedene Etagenzahlen.", "Die Aufzüge sind verschieden schnell."] },
  { setup: (p) => `Zwei Geschwister leben im selben Haushalt. Jedes erkrankt im Winter mit der Wahrscheinlichkeit ${p} an einer Grippe.`, both: "beide gesund bleiben", pl: "Geschwister", shared: "Beide Geschwister leben im selben Haushalt.", right: ["Wer erkrankt, steckt oft das andere Kind an.", "Beide sind demselben Erreger zu Hause ausgesetzt."], wrong: ["Die Geschwister sind verschieden alt.", "Die Geschwister haben verschiedene Hobbys."] },
  { setup: (p) => `Zwei Felder liegen nebeneinander. Jedes Feld erleidet mit der Wahrscheinlichkeit ${p} im Jahr einen Frostschaden.`, both: "beide Felder ohne Frostschaden bleiben", pl: "Felder", shared: "Beide Felder liegen nebeneinander.", right: ["Dieselbe Kältewelle trifft beide Felder.", "Beide Felder haben dasselbe Wetter."], wrong: ["Die Felder haben verschiedene Größen.", "Auf den Feldern wachsen verschiedene Pflanzen."] },
  { setup: (p) => `Zwei Züge fahren auf derselben Strecke hintereinander. Jeder Zug hat mit der Wahrscheinlichkeit ${p} Verspätung.`, both: "beide Züge pünktlich sind", pl: "Züge", shared: "Beide Züge fahren auf derselben Strecke.", right: ["Eine Streckensperrung betrifft beide Züge.", "Der zweite Zug muss hinter dem ersten warten."], wrong: ["Die Züge haben verschiedene Nummern.", "Die Züge haben verschieden viele Wagen."] },
];
const GENERIC_WRONG = ["Die Wahrscheinlichkeit ist ein kleiner Wert.", "Beide haben dieselbe Wahrscheinlichkeit.", "Zwei Ereignisse können nie unabhängig sein.", "Es sind nur zwei Ereignisse."];

function modL2(rng: Rng): Draft {
  const c = pick(rng, L2CTX);
  const pl = pick(rng, [5, 6, 7, 8, 9, 12, 15]);
  const pg = 1 - pl / 100;
  const val = pg * pg;
  const intro: Content[] = [text(c.setup(`${pl} %`))];
  const s1 = step(`Mit welcher Wahrscheinlichkeit gilt: ${c.both}? Nimm Unabhängigkeit an (auf Tausendstel gerundet).`, [...intro, text("Wahrscheinlichkeit: ", nf(val, { round: 3, width: 6, decimal: true, mistakes: [pm(pg, "Beide müssen pünktlich sein: Du musst die Wahrscheinlichkeit mit sich selbst multiplizieren.", "Du hast nur ein Ereignis berücksichtigt.", "Wende die Pfadregel auf beide Ereignisse an."), pm((pl / 100) * (pl / 100), "Gefragt ist das Gegenteil: beide ohne Verspätung bzw. Störung.", "Du hast mit der Wahrscheinlichkeit des Ausfalls gerechnet.", "Rechne mit 1 minus dieser Wahrscheinlichkeit.")] }))],
    `Jedes der beiden ${c.pl} hat mit ${pl} % das Problem aus der Aufgabe. Wie groß ist die Wahrscheinlichkeit, dass es bei einem einzelnen nicht auftritt?`, `${dText(Math.round(val * 1000) / 1000)}`,
    [wl("Einzelne Wahrscheinlichkeit", "Das Gegenereignis von „Verspätung/Ausfall“.", `1-${dTex(pl / 100)}=${dTex(pg)}`), wl("Produkt", "Unabhängig: multiplizieren.", `P(\\text{beide})=${dTex(pg)}\\cdot ${dTex(pg)}=${dTex(cl4(val))}\\approx ${dTex(Math.round(val * 1000) / 1000)}`)]);
  s1.hintRetry = `Die Gegenwahrscheinlichkeit zu ${pl} % ist ${dText(pg)}. Beide Ereignisse müssen gemeinsam eintreten.`;
  const rights = c.right.map((t) => ({ text: t, ok: true, msg: "Eine gemeinsame Ursache spricht gegen Unabhängigkeit.", why: "Das ist ein Grund, die Annahme zu bezweifeln." } as MOpt));
  const wrongs: MOpt[] = [...c.wrong, ...sample(rng, GENERIC_WRONG, 2)].map((t) => ({ text: t, ok: false, msg: "Das ist kein Grund gegen die Annahme der Unabhängigkeit.", why: "Gesucht sind Gründe, warum das eine Ereignis das andere beeinflussen könnte.", next: "Gibt es eine gemeinsame Ursache für beide Ereignisse?" }));
  const nR = rng() < 0.5 ? 1 : 2;
  const chosenR = sample(rng, rights, nR), chosenW = sample(rng, wrongs, 4 - nR);
  const all = shuffle(rng, [...chosenR, ...chosenW]);
  const choice: Content = { t: "choice", multiple: true, options: all.map((o) => o.text), answer: all.flatMap((o, i) => (o.ok ? [i] : [])), mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.msg!, why: o.why, next: o.next }])) };
  const s2 = step(`Welche Argumente sprechen gegen die Annahme, dass die beiden ${c.pl} unabhängig sind?`, [...intro, choice],
    `Beide ${c.pl} mit ${pl} % Ausfall: Gibt es etwas, das auf beide zugleich wirkt?`, "Eine gemeinsame Ursache macht beide Ereignisse abhängig.",
    [wl("Gemeinsame Ursache", `Argumente gegen die Annahme: ${chosenR.map((r) => r.text).join(" ")}`)]);
  s2.hintRetry = `${c.shared} Prüfe, welche Optionen diesen gemeinsamen Grund aufgreifen.`;
  return { steps: [s1, s2], context: `modell2 ${c.pl}` };
}
const cl4 = (v: number): number => Math.round(v * 10000) / 10000;

function modL3(rng: Rng): Draft {
  const sc = pick(rng, [
    { setup: (p: string) => `Beim Dosenwerfen trifft eine Spielerin bei jedem Wurf mit der Wahrscheinlichkeit ${p}. Sie wirft dreimal. Die Würfe werden als unabhängig angenommen.`, w: "Würfe", s: "Wurf", hit: "Treffer", miss: "Nieten", tired: "Die Trefferquote sinkt, wenn die Spielerin müde wird.", hot: "Nach einem Treffer wirft die Spielerin sicherer und trifft öfter." },
    { setup: (p: string) => `Ein Basketballspieler trifft jeden Freiwurf mit der Wahrscheinlichkeit ${p}. Er wirft dreimal. Die Würfe werden als unabhängig angenommen.`, w: "Freiwürfe", s: "Freiwurf", hit: "Treffer", miss: "Fehlwürfe", tired: "Die Trefferquote sinkt, wenn der Spieler müde wird.", hot: "Nach einem Treffer steigt das Selbstvertrauen und die Trefferquote." },
    { setup: (p: string) => `Eine Schützin trifft bei jedem Schuss mit der Wahrscheinlichkeit ${p}. Sie schießt dreimal. Die Schüsse werden als unabhängig angenommen.`, w: "Schüsse", s: "Schuss", hit: "Treffer", miss: "Fehlschüsse", tired: "Die Trefferquote sinkt, wenn die Schützin müde wird.", hot: "Nach einem Treffer wird die Schützin ruhiger und trifft öfter." },
  ]);
  const p = pick(rng, [0.5, 0.6, 0.7, 0.8]);
  const none = Math.pow(1 - p, 3);
  const val = 1 - none;
  const intro: Content[] = [text(sc.setup(pctOf(p)))];
  const s1 = step(`Mit welcher Wahrscheinlichkeit gibt es mindestens einen ${sc.hit.replace(/r$/, "").replace("Treffe", "Treffer")}? Gib die Wahrscheinlichkeit als Dezimalzahl an.`, [...intro, text("Wahrscheinlichkeit: ", nf(val, { decimal: true, width: 6, mistakes: [pm(none, `Das ist die Wahrscheinlichkeit für lauter ${sc.miss}, also das Gegenereignis.`, "Du hast das Gegenereignis berechnet.", "Ziehe das Gegenereignis von 1 ab."), pm(p, "Es gibt drei Versuche: Betrachte, wann kein Treffer fällt.", "Du hast nur einen Versuch betrachtet.", "Nutze das Gegenereignis „kein Treffer“.")] }))],
    `Bei ${pctOf(p)} Trefferquote: Wie wahrscheinlich sind 3 Fehlversuche hintereinander?`, `${dText(cl4(val))}`,
    [wl("Gegenereignis", "Dreimal hintereinander kein Treffer.", `P(\\text{kein Treffer})=${dTex(1 - p)}^{3}=${dTex(cl4(none))}`), wl("Ergebnis", "Von 1 abziehen.", `P(\\text{mindestens ein Treffer})=1-${dTex(cl4(none))}=${dTex(cl4(val))}`)]);
  s1.hintRetry = `Dreimal kein Treffer hat die Wahrscheinlichkeit ${dText(cl4(none))}.`;
  const rights: MOpt[] = [{ text: sc.tired, ok: true, msg: "Sinkt die Quote im Lauf der Würfe, hängen die Würfe zusammen." }, { text: sc.hot, ok: true, msg: "Beeinflusst ein Treffer die folgenden Würfe, sind sie nicht unabhängig." }, { text: "Die Bedingungen ändern sich im Lauf der Serie (Wind, Licht).", ok: true, msg: "Ändern sich die Bedingungen, ist die Trefferwahrscheinlichkeit nicht für alle gleich." }];
  const wrongs: MOpt[] = [{ text: `Jeder ${sc.s} ist zufällig.`, ok: false, msg: "Zufall allein spricht nicht gegen Unabhängigkeit.", why: "Unabhängigkeit ist die Annahme, dass sich die Versuche nicht beeinflussen." }, { text: `Es gibt nur zwei Ausgänge: ${sc.hit} oder kein ${sc.hit}.`, ok: false, msg: "Zwei Ausgänge haben mit Unabhängigkeit nichts zu tun.", why: "Es geht um die Beeinflussung zwischen den Versuchen." }, { text: `Die ${sc.w} werden nacheinander ausgeführt.`, ok: false, msg: "Nacheinander heißt nicht abhängig.", why: "Auch unabhängige Versuche finden nacheinander statt." }];
  const nR = rng() < 0.5 ? 1 : 2;
  const all = shuffle(rng, [...sample(rng, rights, nR), ...sample(rng, wrongs, 4 - nR)]);
  const choice: Content = { t: "choice", multiple: true, options: all.map((o) => o.text), answer: all.flatMap((o, i) => (o.ok ? [i] : [])), mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.msg!, why: o.why }])) };
  const s2 = step("Wann wäre die Annahme der Unabhängigkeit fragwürdig?", [...intro, choice],
    `Drei Versuche mit ${pctOf(p)}: Was könnte den ${sc.s} nach einem Treffer verändern?`, "Unabhängigkeit ist fragwürdig, wenn ein Versuch den nächsten beeinflussen kann.",
    [wl("Gründe", "Beeinflussen sich die Versuche, passt das Modell mit festem p nicht.")]);
  s2.hintRetry = `Bei ${pctOf(p)} Trefferquote gilt für jeden Wurf dieselbe Wahrscheinlichkeit. Prüfe, ob ein Treffer den nächsten ändert.`;
  const claims = [
    { t: `„Nach drei ${sc.miss} muss jetzt ein ${sc.hit.replace(/r$/, "r")} kommen.“`, ok: false },
    { t: `„Nach drei Treffern muss jetzt eine Niete kommen.“`, ok: false },
    { t: `„Beim vierten ${sc.s} ist die Wahrscheinlichkeit für einen Treffer genauso groß wie beim ersten.“`, ok: true },
    { t: `„Wer dreimal getroffen hat, trifft jetzt mit größerer Wahrscheinlichkeit nicht.“`, ok: false },
  ];
  const cl0 = pick(rng, claims);
  const O: MOpt[] = cl0.ok
    ? [{ text: pick(rng, ["Richtig: Im Modell bleibt p bei jedem Wurf gleich.", "Richtig: Im Modell bleibt die Wahrscheinlichkeit bei jedem Wurf unverändert."]), ok: true }, { text: "Falsch: Nach einer langen Serie gleicht sich das Ergebnis bei unabhängigen Würfen aus.", ok: false, msg: "Ein Ausgleich nach einer Serie gibt es bei unabhängigen Versuchen nicht.", why: "Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich." }, { text: "Richtig: Nach einer Serie ist das Gegenteil jetzt wahrscheinlicher geworden.", ok: false, msg: "Das Modell hat kein Gedächtnis.", why: "Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich." }, { text: "Falsch: Die Wahrscheinlichkeit sinkt im Modell mit jedem weiteren Versuch.", ok: false, msg: "Im Modell sinkt sie nicht.", why: "Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich." }]
    : [{ text: pick(rng, ["Falsch: Im Modell bleibt p bei jedem Wurf gleich.", "Falsch: Im Modell bleibt die Wahrscheinlichkeit bei jedem Wurf unverändert."]), ok: true }, { text: "Richtig: Nach einer langen Serie gleicht sich das Ergebnis bei unabhängigen Würfen aus.", ok: false, msg: "Ein Ausgleich nach einer Serie gibt es bei unabhängigen Versuchen nicht.", why: "Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich." }, { text: "Richtig: Das Modell merkt sich frühere Versuche und passt p daran an.", ok: false, msg: "Das Modell hat kein Gedächtnis.", why: "Unabhängig heißt: frühere Versuche ändern nichts." }, { text: "Falsch: Die Wahrscheinlichkeit sinkt im Modell mit jedem weiteren Versuch.", ok: false, msg: "Im Modell sinkt sie nicht.", why: "Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich." }];
  const s3 = step(`Beurteile die Aussage: ${cl0.t}`, [...intro, choiceOpts(rng, O)],
    `Bleibt die Trefferquote bei ${pctOf(p)}, auch wenn davor schon getroffen wurde?`, cl0.ok ? "Im Modell richtig." : "Im Modell falsch.",
    [wl("Modell", "Unabhängige Versuche haben kein Gedächtnis: Die Wahrscheinlichkeit bleibt bei jedem Versuch gleich.")]);
  return { steps: [s1, s2, s3], context: `modell3 ${sc.s}` };
}
export const modellBlock = blk("unabh-modellannahme", (level, rng) => (level === 1 ? modL1(rng) : level === 2 ? modL2(rng) : modL3(rng)));
