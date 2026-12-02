// Jahrgang 12/13 · Kapitel 4.4 (Agent B), Teil 4: schar-bestimmen, schar-sachkontext.

import type { BlockDef, Content, Rng } from "../types";
import { N, blk, byLevel, cl, coin, fm, mk, pick, randInt, retry, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { E, T0, exprInp, exprTex, exprText, mono, poly } from "./util-k12-k4b-schar";
import { choiceOf, mathC, pm, slot1, tm } from "./util-k12-k4b-sc";
import { KEYS_ALL, TG } from "./util-k12-k3c";
import { eq } from "./util-k12-k4b-schar3";
import { numR, ftx, stx } from "./util-k12-k4b";

export const schar4Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const U = (u: string): string => u.replace(/%/g, "\\%");
const dsp = (s: string) => s.replace(/-/g, "−");
/** Term-Feld mit festen Tasten und den Variablen vars */
const tg = (answer: string, vars: string[], mistakes: ReturnType<typeof tm>[] = []) => TG(answer, vars, mistakes, KEYS_ALL, { width: 14 });
const plain = (g: ReturnType<typeof eq>) => { delete g.form; return g; };

// ===========================================================================
// schar-bestimmen

const LSETS: [string, string, string][] = [["a", "b", "c"], ["p", "q", "r"], ["u", "v", "w"]];
const FNS = ["f", "g", "h"];
const ineq = (v: string, i: number) => [`${v} ≠ 0`, `${v} > 0`, `${v} < 0`][i];

function bestL1(rng: Rng): Draft {
  const [A, B, C] = pick(rng, LSETS), F = pick(rng, FNS), V = [A, B, C];
  const variant = pick(rng, ["zero", "zero", "tief", "hoch"] as const);
  const q = pick(rng, [2, 3, 4, 5, -2, -3, -4, 1, -1]);
  const d = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
  const cond = variant === "zero" ? `Die Parabel geht durch den Ursprung und hat bei x = ${dsp(String(q))} eine weitere Nullstelle.` : `Die Parabel geht durch den Ursprung und hat bei x = ${dsp(String(d))} einen ${variant === "tief" ? "Tiefpunkt" : "Hochpunkt"}.`;
  const e2 = variant === "zero" ? `${q * q}*${A}+${q}*${B}=0` : `${2 * d}*${A}+${B}=0`;
  const bk = variant === "zero" ? -q : -2 * d;
  const bAns = `${bk}*${A}`;
  const schar = poly(mono(1, A, 1, 2), mono(bk, A, 1, 1));
  const e2Tex = variant === "zero" ? `${q * q}${A}${q < 0 ? "-" : "+"}${Math.abs(q)}${B}=0` : `${2 * d}${A}+${B}=0`;
  const eqMist = variant === "zero"
    ? [{ equation: `${q * q}*${A}+${q}*${B}+${C}=0`, message: `Stimmt – setze noch ${C} = 0 aus der ersten Gleichung ein.`, why: "Aus „geht durch den Ursprung“ folgt C = 0; das gehört in die zweite Bedingung.", next: `Setze ${C} = 0 in die Gleichung ein.`, remark: true }]
    : [{ equation: `${2 * d}*${A}*x+${B}=0`, message: `Hier ist x übrig. Setze die Stelle ein: Die Gleichung hat nur ${A} und ${B}.`, why: "Die Extremstelle ist eine feste Zahl; setze sie für x ein, damit nur noch die Parameter übrig bleiben.", next: `Ersetze x durch ${d}.`, short: "Stelle für x einsetzen." }];
  const need = variant === "zero" ? 0 : variant === "tief" ? 1 : 2;
  const wrongA: Opt[] = [0, 1, 2].filter((i) => i !== need).map((i): Opt => ({ text: ineq(A, i), message: need === 0 ? `Bei ${A} = 0 wäre es keine Parabel mehr; mehr verlangt die Aufgabe nicht.` : variant === "tief" ? `Ein Tiefpunkt verlangt f″ > 0, also ${A} > 0.` : `Ein Hochpunkt verlangt f″ < 0, also ${A} < 0.`, why: need === 0 ? `Nur ${A} = 0 ist ausgeschlossen.` : `Die Art des Extrempunkts hängt vom Vorzeichen von ${A} ab.`, next: need === 0 ? "Wann ist f keine Parabel mehr?" : `Setze die Stelle in f″ ein: f″(x) = 2${A}.`, short: need === 0 ? `${A} darf nicht 0 sein.` : `f″ = 2${A} bestimmt die Art.` }));
  const FA = `${F}_{${A}}`;
  return {
    context: `best1: ${variant}`,
    intro: [text(`Gesucht ist eine Funktionenschar ${F}_${A} mit dem Ansatz`), mathC(`${F}(x)=${A}x^{2}+${B}x+${C}`), text(`${cond} Bestimme die Schar.`)],
    steps: [
      step("Stelle die Gleichung für „geht durch den Ursprung“ auf.", [text(plain(eq(`${C}=0`, V, [{ equation: `${A}+${B}+${C}=0`, message: "Beim Ursprung ist x = 0 und f(0) = 0: Setze x = 0 ein.", why: "Setze x = 0 in den Ansatz ein: Dann fallen alle Glieder mit x weg.", next: `${F}(0) = ${C} = 0.`, short: "x = 0 einsetzen." }])))], "Setze x = 0 in den Ansatz ein und das Ergebnis gleich 0.", `${C} = 0`, [W("f(0) = 0", "Alle Glieder mit x fallen weg.", `${F}(0)=${C}=0`)]),
      { ...step(variant === "zero" ? `Stelle die Gleichung für die Nullstelle bei x = ${dsp(String(q))} auf (setze ${C} = 0 ein).` : `Stelle die Gleichung für die Extremstelle bei x = ${dsp(String(d))} auf.`, [text(eq(e2, V, eqMist))],
        variant === "zero" ? `Setze x = ${dsp(String(q))} in den Ansatz ein und das Ergebnis gleich 0.` : `Für die Extremstelle brauchst du ${F}′: Setze ${F}′(Stelle) = 0.`, dsp(e2.replace(/\*/g, "·")),
        [W("Bedingung", variant === "zero" ? `${F}(${q}) = 0 mit ${C} = 0.` : `${F}′(${d}) = 0 mit ${F}′(x) = 2${A}x + ${B}.`, variant === "zero" ? `${F}(${q})=${e2Tex}` : `${F}'(${d})=${e2Tex}`)]), hintRetry: variant === "zero" ? `Setze $x = ${dsp(String(q))}$ ein: $x^{2}$ wird ${q * q}, der Term lautet also ${q * q}${A}.` : `Setze $x = ${dsp(String(d))}$ ein: Aus $2${A}x$ wird ${2 * d}${A}.` },
      step(`Löse die Gleichung nach ${B} auf.`, [text(`${B} = `, tg(bAns, V, [tm(`${-bk}*${A}`, "Prüfe das Vorzeichen: Beim Umstellen wurde es nicht gedreht.", "Beim Umstellen wurde ein Vorzeichen vergessen.", `Bringe das Glied mit ${A} auf die andere Seite.`, 1, "Vorzeichen beim Umstellen.")]))],
        `In der Gleichung aus Schritt 2 steht ${B}: Was ergibt sich, wenn du das Glied mit ${A} nach rechts bringst?`, dsp(bAns), [W("Auflösen", `Nach ${B} umstellen.`, `${e2Tex}\\;\\Rightarrow\\;${B}=${bk < 0 ? "-" : ""}${Math.abs(bk) === 1 ? "" : Math.abs(bk)}${A}`)]),
      step(`Gib die Funktionenschar ${FA.replace("_{", "_").replace("}", "")} an.`, [slot1(`${FA}(x)=`, tg(exprInp(schar), ["x", A], [tm(`${A}*x^2`, `Hier fehlt das Glied mit ${B}: Setze ${B} = ${dsp(bAns.replace("*", ""))} ein.`, `Das Glied ${B}x wurde vergessen.`, `Setze ${B} in den Ansatz ein; ${C} ist 0.`, 2, `${B} in den Ansatz einsetzen.`)]))],
        `Setze ${B} aus Schritt 3 und ${C} = 0 in ${F}(x) = ${A}x² + ${B}x + ${C} ein.`, exprText(schar), [W("Schar", `${C} = 0 und ${B} eingesetzt.`, `${FA}(x)=${exprTex(schar)}`)]),
      step(`Für welche Werte von ${A} erfüllt ${FA.replace("_{", "_").replace("}", "")} die Bedingungen?`, [choiceOf(rng, ineq(A, need), wrongA, 3)], need === 0 ? `Prüfe, was bei ${A} = 0 aus ${F}(x) = ${A}x² + ${B}x + ${C} wird.` : `Setze x = ${dsp(String(d))} in ${F}″ = 2${A} ein: Welches Vorzeichen hat ${F}″?`, ineq(A, need), [W("Bedingung", need === 0 ? `Eine Parabel braucht ${A} ≠ 0.` : `${F}''(x)=2${A}`)]),
    ],
  };
}

function bestL2(rng: Rng): Draft {
  const [A, B] = pick(rng, LSETS), F = pick(rng, FNS);
  const d = pick(rng, [1, 2, 3, 4]), tief = coin(rng);
  const bk = -3 * d * d;
  const f1 = poly(mono(3, A, 1, 2), T0(1, B, B));
  const schar = poly(mono(1, A, 1, 3), mono(bk, A, 1, 1));
  const need = tief ? 1 : 2;
  const wr: Opt[] = [0, 1, 2].filter((i) => i !== need).map((i): Opt => ({ text: ineq(A, i), message: `Bei x = ${d} gilt ${F}″(${d}) = ${6 * d}${A}. Für einen ${tief ? "Tiefpunkt" : "Hochpunkt"} muss ${F}″ ${tief ? "positiv" : "negativ"} sein.`, why: `Das Vorzeichen von ${F}″ bestimmt die Art des Extrempunkts.`, next: `Berechne ${F}″(${d}) und prüfe das Vorzeichen.`, short: `Vorzeichen von ${F}″.` }));
  const FA = `${F}_{${A}}`;
  return {
    context: `best2: ${tief ? "tief" : "hoch"}`,
    intro: [text(`Gesucht ist eine Funktionenschar ${F}_${A} mit dem punktsymmetrischen Ansatz`), mathC(`${F}(x)=${A}x^{3}+${B}x`), text(`Bei x = ${d} liegt ein ${tief ? "Tiefpunkt" : "Hochpunkt"}. Bestimme die Schar.`)],
    steps: [
      { ...step("Bilde die erste Ableitung des Ansatzes.", [slot1(`${F}'(x)=`, tg(exprInp(f1), ["x", A, B], [tm(`${A}*x^3+${B}*x`, "Das ist f selbst. Leite ab.", "Du hast nicht abgeleitet.", "Leite jedes Glied nach x ab: (x³)′ = 3x².", 0, "Ableiten.")]))], `Leite $${A}x^{3}$ und $${B}x$ gliedweise nach x ab; ${A} und ${B} bleiben stehen.`, exprText(f1), [W("Ableiten", "Gliedweise.", `${F}'(x)=${exprTex(f1)}`)]), hintRetry: `Leite zuerst $${A}x^{3}$ ab: Aus $x^{3}$ wird $3x^{2}$; der Faktor ${A} bleibt.` },
      { ...step(`Stelle die Gleichung für die Extremstelle x = ${d} auf.`, [text(eq(`${3 * d * d}*${A}+${B}=0`, [A, B], [{ equation: `${3 * d * d}*${A}*x^2+${B}=0`, message: "Hier ist x übrig. Setze die Stelle ein.", why: "Die Extremstelle ist eine feste Zahl; setze sie für x ein, damit nur noch die Parameter übrig bleiben.", next: `Ersetze x durch ${d}.`, short: "Stelle für x einsetzen." }]))], `Setze x = ${d} in ${F}′ ein und das Ergebnis gleich 0.`, `${3 * d * d}${A} + ${B} = 0`, [W("Bedingung", `${F}′(${d}) = 0.`, `${F}'(${d})=${3 * d * d}${A}+${B}=0`)]), hintRetry: `Setze $x = ${d}$ ein: $x^{2}$ wird ${d * d}, also wird $3${A}x^{2}$ zu ${3 * d * d}${A}.` },
      step(`Löse die Gleichung nach ${B} auf.`, [text(`${B} = `, tg(`${bk}*${A}`, [A, B], [tm(`${-bk}*${A}`, "Prüfe das Vorzeichen beim Umstellen.", "Das Vorzeichen wurde nicht gedreht.", `Bringe ${3 * d * d}${A} auf die andere Seite.`, 1, "Vorzeichen beim Umstellen.")]))], `In der Gleichung aus Schritt 2 steht ${B}: Was ergibt sich, wenn du das Glied mit ${A} nach rechts bringst?`, dsp(`${bk}${A}`), [W("Auflösen", `Nach ${B} umstellen.`, `${B}=${bk}${A}`)]),
      step(`Gib die Funktionenschar ${F}_${A} an.`, [slot1(`${FA}(x)=`, tg(exprInp(schar), ["x", A]))], `Setze ${B} aus Schritt 3 in ${F}(x) = ${A}x³ + ${B}x ein.`, exprText(schar), [W("Schar", `${B} eingesetzt.`, `${FA}(x)=${exprTex(schar)}`)]),
      step(`Wann liegt bei x = ${d} wirklich ein ${tief ? "Tiefpunkt" : "Hochpunkt"}?`, [choiceOf(rng, ineq(A, need), wr, 3)], `Setze x = ${d} in ${F}″ ein.`, ineq(A, need),
        [W("Art", `${F}″(x) = 6${A}x.`, `${FA}''(${d})=${6 * d}${A}\\;${tief ? ">" : "<"}\\;0\\;\\Rightarrow\\;${A}\\;${tief ? ">" : "<"}\\;0`), W("Schar", `Mit ${B} eingesetzt.`, `${FA}(x)=${exprTex(schar)}`)]),
    ],
  };
}

function bestL3(rng: Rng): Draft {
  const [A, B, C] = pick(rng, LSETS), F = pick(rng, FNS), V = [A, B, C];
  const { r, w } = retry(() => { const rr = pick(rng, [2, 3, 4, 5, -2, -3, -4]), ww = pick(rng, [1, 2, 3, -1, -2]); return rr !== ww && rr !== 3 * ww ? { r: rr, w: ww } : null; });
  const kc = r * (3 * w - r);
  const schar = poly(mono(1, A, 1, 3), mono(-3 * w, A, 1, 2), mono(kc, A, 1, 1));
  const e1 = `${r ** 3}*${A}+${r ** 2}*${B}+${r}*${C}=0`;
  const e2 = `${6 * w}*${A}+2*${B}=0`;
  const MAIN = vary(rng, `Die Wendestelle liegt für jedes ${A} ≠ 0 bei x = ${dsp(String(w))}.`, `Die Wendestelle liegt für jedes ${A} ≠ 0 bei der gleichen Stelle x = ${dsp(String(w))}.`);
  const wr: Opt[] = [
    { text: vary(rng, `Die Wendestelle hängt von ${A} ab und wandert mit ${A}.`, `Die Wendestelle hängt von ${A} ab: Je größer ${A}, desto weiter wandert sie.`), message: `Setze ${F}″(x) = 0 mit ${B} = ${dsp(`${-3 * w}${A}`)}: Das ${A} kürzt sich heraus.`, why: `In ${F}″(x) = 6${A}x + 2${B} steht ${B} = ${dsp(`${-3 * w}${A}`)}; der Faktor ${A} lässt sich ausklammern.`, next: `Löse 6${A}x ${w > 0 ? "−" : "+"} ${6 * Math.abs(w)}${A} = 0 nach x.`, short: `${A} kürzt sich heraus.` },
    { text: vary(rng, `Die Wendestelle liegt nur für ${A} = 1 bei x = ${dsp(String(w))}.`, `Die Wendestelle liegt nur für ${A} = 1 bei x = ${dsp(String(w))}, sonst woanders.`), message: `Das ${A} kürzt sich heraus: Die Stelle gilt für jedes ${A} ≠ 0.`, why: `Der Faktor ${A} in der Gleichung lässt sich kürzen.`, next: `Klammere ${A} aus und teile durch ${A}.`, short: `Für jedes ${A} ≠ 0.` },
  ];
  const FA = `${F}_{${A}}`;
  const bTex = `${B}=${-3 * w}${A}`;
  return {
    context: "best3: kubik",
    intro: [text(`Gesucht ist eine Funktionenschar ${F}_${A} mit dem Ansatz`), mathC(`${F}(x)=${A}x^{3}+${B}x^{2}+${C}x`), text(`Die Graphen haben eine Nullstelle bei x = ${dsp(String(r))} und eine Wendestelle bei x = ${dsp(String(w))}. Bestimme die Schar.`)],
    steps: [
      { ...step(`Stelle die Gleichung für die Nullstelle bei x = ${dsp(String(r))} auf.`, [text(eq(e1, V, [{ equation: `${r ** 3}*${A}+${r ** 2}*${B}+${r}*${C}+d=0`, message: "Der Ansatz hat kein Absolutglied.", why: "Im Ansatz gibt es keinen Summanden ohne x; ein Absolutglied d gehört nicht dazu.", next: "Setze den Ansatz ohne d an und setze die Nullstelle ein.", short: "Kein Absolutglied im Ansatz." }]))], `Setze x = ${dsp(String(r))} in den Ansatz ein und das Ergebnis gleich 0.`, dsp(e1.replace(/\*/g, "·")), [W("Bedingung", `${F}(${r}) = 0.`, `${F}(${r})=${r ** 3}${A}+${r ** 2}${B}${r < 0 ? "" : "+"}${r}${C}=0`)]), hintRetry: `Setze $x = ${dsp(String(r))}$ ein: $x^{3}$ wird ${dsp(String(r ** 3))}, $x^{2}$ wird ${r ** 2}.` },
      { ...step(`Stelle die Gleichung für die Wendestelle bei x = ${dsp(String(w))} auf.`, [text(eq(e2, V, [{ equation: `${3 * w * w}*${A}+2*${w}*${B}+${C}=0`, message: `Das wäre ${F}′. Für die Wendestelle brauchst du ${F}″: ${F}″(x) = 6${A}x + 2${B}.`, why: "Wendestellen kommen von der zweiten Ableitung: Bilde f″ und setze die Stelle ein.", next: `Bilde f″ und setze x = ${w} ein.`, short: "f″ statt f′." }]))], `Bilde ${F}″ und setze ${F}″(Stelle) = 0.`, dsp(e2.replace(/\*/g, "·")), [W("Bedingung", `${F}″(${w}) = 0 mit ${F}″(x) = 6${A}x + 2${B}.`, `${F}''(${w})=${6 * w}${A}+2${B}=0`)]), hintRetry: `Setze $x = ${dsp(String(w))}$ ein: Aus $6${A}x$ wird ${6 * w}${A}.` },
      { ...step(`Löse nach ${B} auf.`, [text(`${B} = `, tg(`${-3 * w}*${A}`, V, [tm(`${3 * w}*${A}`, "Prüfe das Vorzeichen beim Umstellen.", "Das Vorzeichen wurde nicht gedreht.", `Bringe ${6 * Math.abs(w)}${A} auf die andere Seite und teile durch 2.`, 1, "Vorzeichen beim Umstellen.")]))], `In der Gleichung aus Schritt 2 steht ${B}: Was ergibt sich, wenn du das Glied mit ${A} nach rechts bringst?`, dsp(`${-3 * w}${A}`), [W("Auflösen", `2${B} = ${-6 * w}${A}.`, bTex)]), hintRetry: `Bringe zuerst $${6 * w}${A}$ auf die andere Seite: $2${B} = ${-6 * w}${A}$. Teile dann durch 2.` },
      step(`Bestimme ${C} (setze ${B} in die erste Gleichung ein).`, [text(`${C} = `, tg(`${kc}*${A}`, V, [tm(`${-kc}*${A}`, `Prüfe das Vorzeichen beim Auflösen nach ${C}.`, "Das Vorzeichen wurde nicht gedreht.", `Setze ${B} ein, fasse zusammen und teile durch den Faktor vor ${C}.`, 2, "Vorzeichen prüfen.")].filter(() => kc !== 0)))],
        `Setze ${B} aus Schritt 3 in die erste Gleichung ein.`, dsp(`${kc}${A}`), [W("Einsetzen", `${B} in die Gleichung der Nullstelle.`, `${r ** 3}${A}${-3 * w * r * r < 0 ? "" : "+"}${-3 * w * r * r}${A}${r < 0 ? "" : "+"}${r}${C}=0\\;\\Rightarrow\\;${C}=${kc}${A}`)]),
      step(`Gib die Funktionenschar ${F}_${A} an.`, [slot1(`${FA}(x)=`, tg(exprInp(schar), ["x", A]))], `Setze ${B} aus Schritt 3 und ${C} aus Schritt 4 in ${F}(x) = ${A}x³ + ${B}x² + ${C}x ein.`, exprText(schar), [W("Schar", `${B} und ${C} eingesetzt.`, `${FA}(x)=${exprTex(schar)}`)]),
      step(`Wie liegt die Wendestelle bei verschiedenen Werten von ${A}?`, [choiceOf(rng, MAIN, wr, 4)], `Löse ${F}″(x) = 0 und setze dabei ${B} aus Schritt 3 ein.`, MAIN, [W("Prüfen", `Für ${A} ≠ 0 lässt sich ${A} ausklammern und kürzen.`, `6${A}x${-6 * w < 0 ? "" : "+"}${-6 * w}${A}=0\\;\\Rightarrow\\;x=${w}`)]),
    ],
  };
}
schar4Blocks.push(blk("schar-bestimmen", byLevel((_l, r) => bestL1(r), (_l, r) => bestL2(r), (_l, r) => bestL3(r))));

// ===========================================================================
// schar-sachkontext

interface SC { id: string; fn: string; txt: string; yu: string; tu: string; tuPl: string; ku: string }
const SC1: SC[] = [
  { id: "wirkstoff", fn: "c", txt: "Die Konzentration eines Wirkstoffs im Blut nach der Einnahme eines Medikaments", yu: "mg/l", tu: "h", tuPl: "Stunden", ku: "1/h" },
  { id: "koffein", fn: "c", txt: "Die Konzentration von Koffein im Blut nach dem Trinken einer Tasse Kaffee", yu: "mg/l", tu: "h", tuPl: "Stunden", ku: "1/h" },
  { id: "schadstoff", fn: "s", txt: "Die Konzentration eines Schadstoffs im Fluss unterhalb einer Einleitstelle", yu: "mg/l", tu: "d", tuPl: "Tagen", ku: "1/d" },
];
const AA = [8, 12, 16, 20, 24];
const tg2 = (answer: string, vars: string[], mistakes: ReturnType<typeof tm>[] = []) => TG(answer, vars, mistakes, KEYS_ALL, { exact: false });
const mTex = (m: number): string => (m === 1 ? "" : String(m));
const defC = (c: SC, A: number, m: number) => `${c.fn}_{k}(t)=${A}t\\,e^{-${mTex(m)}kt}`;
const introC = (c: SC, A: number, m: number): Content[] => [text(`${c.txt}. Es gilt (t in ${c.tuPl}, ${c.fn} in ${c.yu}, k > 0 in ${c.ku}):`), mathC(defC(c, A, m))];
const vary = (rng: Rng, a: string, b: string): string => (rng() < 0.5 ? a : b);
const tmax = (m: number) => (m === 1 ? "1/k" : `1/(${m}*k)`);
const tmaxTex = (m: number) => `\\frac{1}{${mTex(m)}k}`;

function sachL1(rng: Rng): Draft {
  const c = pick(rng, SC1), A = pick(rng, AA), m = pick(rng, [1, 1, 2, 4]);
  const T = pick(rng, [2, 4, 5, 0.5, 2.5, 0.25]), kT = cl(1 / (m * T), 6);
  const R = vary(rng, "Früher erreicht und niedriger", "Früher erreicht, dafür aber auch niedriger");
  const o: Opt[] = [
    { text: vary(rng, "Später erreicht und höher", "Später erreicht, dafür aber höher als vorher"), message: `Der Zeitpunkt des Maximums ist ${tmax(m).replace("*", "·")}: Bei größerem k wird er kleiner.`, why: "Beide Größen (Zeitpunkt und Höhe) sinken, wenn k wächst.", next: `Vergleiche den Zeitpunkt und ${A}/(e·${m === 1 ? "" : m + "·"}k) für k = 1 und k = 2.`, short: "Beide Größen sinken." },
    { text: vary(rng, "Gleich früh, aber niedriger", "Zum gleichen Zeitpunkt, aber niedriger"), message: "Der Zeitpunkt des Maximums hängt von k ab.", why: `Der Zeitpunkt des Maximums ist ${tmax(m).replace("*", "·")}.`, next: "Setze zwei Werte von k in den Zeitpunkt ein.", short: "Zeitpunkt hängt von k ab." },
  ];
  const f1Tex = `${c.fn}_{k}'(t)=${A}\\left(1-${mTex(m)}kt\\right)e^{-${mTex(m)}kt}`;
  const mist = [tm("k", `Die Ableitung wird 0, wenn 1 − ${m === 1 ? "" : m}kt = 0 ist: Nach t aufgelöst ergibt das nicht k.`, "Beim Umstellen wurde falsch aufgelöst.", `Löse 1 − ${m === 1 ? "" : m}kt = 0 nach t.`, 1, "Nach t auflösen.")];
  if (m !== 1) mist.push(tm("1/k", `Der Exponent ist −${m}kt: Der Faktor ${m} bleibt beim Auflösen im Nenner.`, "Der Faktor aus dem Exponenten wurde vergessen.", `Löse 1 − ${m}kt = 0 nach t.`, 1, `Faktor ${m} nicht vergessen.`));
  return {
    context: `sach1: ${c.id}/m${m}`,
    intro: introC(c, A, m),
    steps: [
      { ...step("Zu welchem Zeitpunkt ist die Konzentration am höchsten? (in Abhängigkeit von k)", [slot1("t_{\\max}=", tg2(tmax(m), ["t", "k"], mist))],
        `${c.fn}′(t) = 0; e^(−${m === 1 ? "" : m}kt) ist nie 0.`, tmax(m).replace("*", "·"), [W("Ableiten", "Produkt- und Kettenregel.", f1Tex), W("Nullstelle", "Klammer gleich 0 setzen.", `1-${mTex(m)}kt=0\\;\\Rightarrow\\;t=${tmaxTex(m)}\\;(\\text{in ${c.tu}})`)]), hintRetry: `Klammere in $${c.fn}'(t) = ${A}e^{-${mTex(m)}kt} - ${A}\\,${mTex(m)}kt\\,e^{-${mTex(m)}kt}$ den Faktor $e^{-${mTex(m)}kt}$ aus. Ein Produkt ist 0, wenn ein Faktor 0 ist.` },
      { ...step(`Wie groß muss k sein, damit das Maximum nach ${fm(T)} ${c.tu} erreicht wird?`, [text("k = ", N(kT, [pm(T, `Das ist der Zeitpunkt selbst. Stelle t = ${tmax(m).replace("*", "·")} nach k um.`, "k und t sind verwechselt.", "Löse die Gleichung nach k auf.", 0, "Nach k auflösen.")], { unit: c.ku }))],
        `Stelle t = ${tmax(m).replace("*", "·")} nach k um.`, `k = 1/${m === 1 ? "" : m + "·"}${fm(T)} = ${fm(kT)} ${c.ku}`, [W("Umstellen", "Kehrwert bilden.", `k=\\frac{1}{${mTex(m)}\\,t}=\\frac{1}{${m === 1 ? "" : `${m}\\cdot `}${stx(T, 2)}\\,\\text{${c.tu}}}=${stx(kT, 4)}\\,\\tfrac{1}{\\text{${c.tu}}}`)]), hintRetry: `Setze $t = ${fm(T)}$ ein: $${fm(T)} = ${tmax(m).replace("*", "·")}$. Wie löst du diese Gleichung nach $k$ auf?` },
      step("Je größer k, desto …", [choiceOf(rng, R, o, 2)], `Setze k = 1 und k = 2 in ${defC(c, A, m)} ein: Wie ändern sich Zeitpunkt und Höhe?`, R, [W("Vergleich", `Zeitpunkt und Höchstwert werden kleiner, wenn k größer wird.`)]),
    ],
  };
}
function sachL2(rng: Rng): Draft {
  const c = pick(rng, SC1), A = pick(rng, AA), m = pick(rng, [1, 1, 2, 4]);
  const d = retry(() => {
    const k = pick(rng, [0.5, 0.25, 0.2, 2, 0.4, 0.8]);
    const v = A / (Math.E * m * k);
    const target = pick(rng, [3, 4, 5, 6, 8]);
    const k2 = A / (Math.E * m * target);
    const near = (x: number) => { const s = x * 100; return Math.abs(s - Math.floor(s) - 0.5) < 0.07; };
    return near(v) || near(k2) ? null : { k, v, target, k2 };
  });
  const { k, v, target, k2 } = d;
  const mk_ = m === 1 ? "k" : `${m}k`;
  const maxExpr = E([T0(A, "", "", 1, { tex: `e\\,${mk_}`, inp: m === 1 ? "e*k" : `e*${m}*k` })]);
  return {
    context: `sach2: ${c.id}/m${m}`,
    intro: introC(c, A, m),
    steps: [
      { ...step("Bestimme den Höchstwert der Konzentration in Abhängigkeit von k (exakt).", [slot1(`${c.fn}_{\\max}=`, TG(exprInp(maxExpr), ["t", "k"], [tm(`${A}/${m === 1 ? "k" : `(${m}*k)`}`, "Hier fehlt der Faktor e⁻¹: Setze den Zeitpunkt des Maximums in die Funktion ein.", "Der Faktor e^(−kt) wurde mit dem Zeitpunkt des Maximums nicht ausgewertet.", "Der Exponent −" + (m === 1 ? "" : m) + "kt wird beim Maximum zu −1.", 0, "e⁻¹ nicht vergessen.")], KEYS_ALL))],
        `Setze t = ${tmax(m).replace("*", "·")} in die Funktion ein: Der Exponent wird −1.`, `${A}/(e·${m === 1 ? "" : m + "·"}k)`, [W("Einsetzen", "Zeitpunkt des Maximums einsetzen.", `${c.fn}_{k}\\!\\left(${tmaxTex(m)}\\right)=${A}\\cdot${tmaxTex(m)}\\cdot e^{-1}=\\frac{${A}}{e\\,${mk_}}\\,\\text{${U(c.yu)}}`)]), hintRetry: `Rechne zuerst $${A} \\cdot t$ mit $t = ${tmax(m).replace("*", "·")}$ aus. Der Faktor $e^{-1}$ kommt danach dazu.` },
      step(`Wie hoch ist der Höchstwert für k = ${fm(k)} ${c.ku}? Runde auf Hundertstel.`, [text(`${c.fn}max = `, numR(v, 2, { unit: c.yu }))], `Setze k = ${fm(k)} in den Höchstwert ein.`, `${fm(cl(v, 2))} ${c.yu}`, [W("Einsetzen", "k einsetzen.", `${c.fn}_{\\max}=\\frac{${A}\\,\\text{${U(c.yu)}}}{e\\cdot ${m === 1 ? "" : `${m}\\cdot `}${stx(k, 2)}}\\approx ${ftx(v, 2)}\\,\\text{${U(c.yu)}}`)]),
      { ...step(`Für welches k beträgt der Höchstwert ${target} ${c.yu}? Runde auf Hundertstel.`, [text("k = ", numR(k2, 2, { unit: c.ku, mistakes: [mk(cl(A / (m * target), 4), "Hier fehlt e: Löse Höchstwert = Zahl nach k auf und denke an den Faktor e im Nenner.", "Der Faktor e im Nenner wurde vergessen.", "regression.e")] }))],
        `Löse ${A}/(e·${m === 1 ? "" : m + "·"}k) = ${target} nach k.`, `k = ${A}/(e·${m === 1 ? "" : m + "·"}${target}) ≈ ${fm(cl(k2, 2))} ${c.ku}`, [W("Auflösen", "Nach k umstellen.", `\\frac{${A}}{e\\,${mk_}}=${target}\\;\\Rightarrow\\;k=\\frac{${A}}{e\\cdot ${m === 1 ? "" : `${m}\\cdot `}${target}}\\approx ${ftx(k2, 2)}\\,\\tfrac{1}{\\text{${c.tu}}}`)]), hintRetry: `Multipliziere zuerst mit dem Nenner: $${A} = ${target} \\cdot e \\cdot ${m === 1 ? "" : `${m} \\cdot `}k$.` },
    ],
  };
}
interface SB { id: string; fn: string; txt: string; yu: string; tu: string; tuPl: string; S: number[]; A: number[]; ku: string; sub: string }
const SC3: SB[] = [
  { id: "plattform", fn: "B", txt: "Die Zahl der Besucher einer Plattform nähert sich einem Höchstwert", yu: "Tausend", tu: "Woche", tuPl: "Wochen", S: [8, 10, 12, 20], A: [4, 6, 8, 12], ku: "1/Woche", sub: "die Besucherzahl" },
  { id: "getraenk", fn: "T", txt: "Ein kühles Getränk erwärmt sich im Raum", yu: "°C", tu: "min", tuPl: "Minuten", S: [20, 22, 24], A: [12, 16, 18], ku: "1/min", sub: "die Temperatur" },
  { id: "akku", fn: "L", txt: "Der Ladestand eines Akkus beim Laden", yu: "%", tu: "h", tuPl: "Stunden", S: [100], A: [60, 80, 90], ku: "1/h", sub: "der Ladestand" },
];
function sachL3(rng: Rng): Draft {
  const c = pick(rng, SC3);
  const d = retry(() => {
    const S = pick(rng, c.S), A = pick(rng, c.A);
    if (A >= S) return null;
    const rho = pick(rng, [2, 3, 4]);
    if (A % rho !== 0) return null;
    const T = pick(rng, [2, 3, 4, 5]);
    const target = S - A / rho;
    const k = Math.log(rho) / T;
    const s = k * 1000;
    if (Math.abs(s - Math.floor(s) - 0.5) < 0.1) return null;
    return { S, A, rho, T, target, k };
  });
  const { S, A, rho, T, target, k } = d;
  const fx = `${c.fn}_{k}(t)=${S}-${A}e^{-kt}`;
  const o: Opt[] = [
    { text: vary(rng, "Der Grenzwert ist größer und wird später erreicht", "Der Grenzwert ist größer, wird aber später erreicht, weil k kleiner wird"), message: `Der Grenzwert ${S} steht im Term ohne k.`, why: "k beeinflusst nur die Geschwindigkeit, nicht den Grenzwert.", next: "Wohin geht e^(−kt) für t → ∞, egal wie groß k ist?", short: "Grenzwert hängt nicht von k ab." },
    { text: vary(rng, "Der Grenzwert ist kleiner, weil der Anfang größer ist", "Der Grenzwert ist kleiner, weil der Anfangswert größer ist"), message: "Der Anfangswert hängt nicht von k ab.", why: `${c.fn}(0) = ${S} − ${A} kommt ohne k aus.`, next: "Setze t = 0 ein.", short: "Anfangswert hängt nicht von k ab." },
  ];
  const R = "Der Wert nähert sich dem Grenzwert schneller; der Grenzwert selbst bleibt gleich.";
  const f1 = E([T0(A, "k", "k")], { tex: "e^{-kt}", inp: "e^(-kt)" });
  return {
    context: `sach3: ${c.id}`,
    intro: [text(`${c.txt}. Es gilt (t in ${c.tuPl}, ${c.fn} in ${c.yu}, k > 0 in ${c.ku}):`), mathC(fx)],
    steps: [
      step(`Wie groß ist ${c.sub} zu Beginn (t = 0)? Gib den Wert in ${c.yu} an.`, [text(`${c.fn}(0) = `, N(S - A, [pm(S, "Das ist der Grenzwert. Setze t = 0 ein: e⁰ = 1.", "Du hast den Wert für sehr große t angegeben.", "Setze t = 0 in den Term ein.", 0, "e⁰ = 1.")], { unit: c.yu }))],
        "Setze t = 0 ein; e⁰ = 1.", `${S - A} ${c.yu}`, [W("t = 0", "e⁰ = 1.", `${c.fn}_{k}(0)=${S}\\,\\text{${U(c.yu)}}-${A}\\,\\text{${U(c.yu)}}\\cdot e^{0}=${S - A}\\,\\text{${U(c.yu)}}`)]),
      step(`Gegen welchen Wert strebt ${c.sub} für große t? Gib ihn in ${c.yu} an.`, [text(`${c.fn}(t) → `, N(S, [pm(S - A, "Das ist der Wert bei t = 0, nicht der Grenzwert.", "Du hast t = 0 statt t → ∞ betrachtet.", "e^(−kt) geht für große t gegen 0.", 0, "e^(−kt) → 0.")], { unit: c.yu }))],
        `Setze t = 100 ein: Was wird aus e^(−kt)?`, `${S} ${c.yu}`, [W("Grenzwert", "e^(−kt) → 0.", `\\lim_{t\\to\\infty}${c.fn}_{k}(t)=${S}\\,\\text{${U(c.yu)}}-0=${S}\\,\\text{${U(c.yu)}}`)]),
      step("Bestimme die Änderungsrate zu Beginn in Abhängigkeit von k.", [slot1(`${c.fn}_{k}'(0)=`, tg(`${A}*k`, ["t", "k"], [tm(`${A}`, "Die innere Ableitung fehlt: (e^(−kt))′ = −k·e^(−kt).", "Der Faktor k aus der Kettenregel fehlt.", "Leite e^(−kt) mit der Kettenregel ab.", 0, "Faktor k nicht vergessen.")]))],
        `Leite ab: ${c.fn}′(t) = ${A}k·e^(−kt). Setze dann t = 0.`, `${A}k`, [W("Ableiten", "Kettenregel.", `${c.fn}_{k}'(t)=${exprTex(f1)}\\,\\text{(in ${U(c.yu)} je ${c.tu})}`), W("t = 0", "e⁰ = 1.", `${c.fn}_{k}'(0)=${A}k`)]),
      { ...step(`Für welches k wird nach ${T} ${c.tuPl} der Wert ${fm(cl(target, 2))} ${c.yu} erreicht? Runde auf Tausendstel.`, [text("k = ", numR(k, 3, { unit: c.ku, mistakes: [mk(cl(rho / T, 4), `Hier fehlt der Logarithmus: e^(−${T}k) = 1/${rho} führt zu k = ln(${rho}) : ${T}.`, "Der Logarithmus wurde nicht gebildet.", "regression.ln")] }))],
        `Setze ${c.fn}(${T}) = ${fm(cl(target, 2))} und löse nach k mit dem Logarithmus.`, `k = ln(${rho}) : ${T} ≈ ${fm(cl(k, 3))} ${c.ku}`,
        [W("Gleichung", "Wert einsetzen.", `${S}-${A}e^{-k\\cdot ${T}}=${stx(target, 2)}\\;\\Rightarrow\\;e^{-${T}k}=\\frac{1}{${rho}}`), W("Logarithmus", "Beide Seiten logarithmieren.", `k=\\frac{\\ln(${rho})}{${T}\\,\\text{${c.tu}}}\\approx ${ftx(k, 3)}\\,\\tfrac{1}{\\text{${c.tu}}}`)]), hintRetry: `Setze zuerst $t = ${T}$ ein: $${S} - ${A}e^{-${T}k} = ${fm(cl(target, 2))}$. Bringe dann ${S} auf die andere Seite.` },
      step("Wie wirkt sich ein größeres k aus?", [choiceOf(rng, R, o, 4)], `Setze t = 0 und t = 100 in ${fx} ein: Welche Größe hängt von k ab?`, R, [W("Vergleich", "Nur die Geschwindigkeit hängt von k ab.")]),
    ],
  };
}
void randInt;
schar4Blocks.push(blk("schar-sachkontext", byLevel((_l, r) => sachL1(r), (_l, r) => sachL2(r), (_l, r) => sachL3(r))));
