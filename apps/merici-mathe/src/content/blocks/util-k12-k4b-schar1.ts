// Jahrgang 12/13 · Kapitel 4.4 (Agent B), Teil 1: schar-begriff, schar-gemeinsamkeiten, schar-nullstellen.
// Polynomschar f_L(x) als Liste von Gliedern c·x^i·L^j (P3); Einsetzen eines Parameterwerts liefert die Einzelfunktion (schöne Terme).

import type { BlockDef, Content, Inline, Rng } from "../types";
import { N, blk, byLevel, cl, coin, pick, randInt, retry, shuffle, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { E, T0, evInp, exprInp, exprTex, exprText, mono, poly, type Expr } from "./util-k12-k4b-schar";
import { mathToText } from "@schule/luecken/src/content/math";
import { choiceOf, mathC, pm, selA, slot1, slot2, tf, tm } from "./util-k12-k4b-sc";

export const schar1Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const LETTERS = ["t", "a", "k", "b", "c", "m"];
const letter = (rng: Rng) => pick(rng, LETTERS);
const dsp = (s: string) => s.replace(/-/g, "−");

// --- P3: Σ c·x^i·L^j ----------------------------------------------------------------
interface M3 { c: number; i: number; j: number }
type P3 = M3[];
const norm = (p: P3): P3 => {
  const m = new Map<string, M3>();
  for (const t of p) { const k = `${t.i},${t.j}`; const o = m.get(k); m.set(k, { c: (o?.c ?? 0) + t.c, i: t.i, j: t.j }); }
  return [...m.values()].filter((t) => t.c !== 0).sort((a, b) => b.i - a.i || b.j - a.j);
};
const p3Expr = (p: P3, L: string): Expr => poly(...norm(p).map((t) => mono(t.c, L, t.j, t.i)));
/** Parameter durch eine ganze Zahl ersetzen: Funktion von x */
const p3Sub = (p: P3, v: number): Expr => poly(...norm(p.map((t) => ({ c: t.c * v ** t.j, i: t.i, j: 0 }))).map((t) => mono(t.c, "x", 0, t.i)));
const p3Val = (p: P3, x: number, v: number): number => p.reduce((s, t) => s + t.c * x ** t.i * v ** t.j, 0);
const f_ = (L: string, v?: number | string) => `f_{${v === undefined ? L : v}}`;
const fSub = (_L: string, v: number): string => "f" + String(v).replace("-", "₋").replace(/\d/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)]);
const vTex = (v: number) => (v < 0 ? `-${-v}` : String(v));

// ===========================================================================
// schar-begriff

const P_LIN = (a0: number): P3 => [{ c: 1, i: 1, j: 1 }, { c: a0, i: 0, j: 0 }];
const P_QUAD_ADD: P3 = [{ c: 1, i: 2, j: 0 }, { c: 1, i: 0, j: 1 }];
const P_QUAD_COEF = (a0: number): P3 => [{ c: 1, i: 2, j: 1 }, { c: a0, i: 0, j: 0 }];
const P_QUAD_LIN: P3 = [{ c: 1, i: 2, j: 0 }, { c: 1, i: 1, j: 1 }];

function begriffBasic(rng: Rng, level: 1 | 2): Draft {
  const L = letter(rng);
  const fams: { p: P3; key: string }[] = level === 1
    ? [{ p: P_LIN(pick(rng, [1, 2, 3, -1, -2, 4])), key: "lin" }, { p: P_QUAD_ADD, key: "quadAdd" }, { p: P_QUAD_COEF(pick(rng, [1, 2, -1, -3])), key: "quadCoef" }, { p: P_QUAD_LIN, key: "quadLin" }]
    : [
      { p: [{ c: 1, i: 2, j: 0 }, { c: -1, i: 0, j: 2 }], key: "sq" }, { p: [{ c: 1, i: 2, j: 0 }, { c: -2, i: 0, j: 1 }], key: "x2m2L" }, { p: [{ c: 1, i: 1, j: 1 }, { c: pick(rng, [1, 2, -1]), i: 0, j: 0 }], key: "lin" },
      { p: [{ c: 1, i: 3, j: 0 }, { c: -1, i: 1, j: 1 }], key: "cubL" }, { p: [{ c: 1, i: 1, j: 1 }, { c: -1, i: 0, j: 2 }], key: "linSq" }, { p: [{ c: 1, i: 2, j: 1 }, { c: -1, i: 0, j: 1 }], key: "Lx2mL" },
    ];
  const fam = pick(rng, fams);
  const v = pick(rng, level === 1 ? [3, 2, -2, -1, 4, -3, 1] : [-2, -3, 2, 3, 4, -1]);
  const x0 = pick(rng, [1, 2, -1, 3, -2]);
  const sub = p3Sub(fam.p, v);
  const val = p3Val(fam.p, x0, v);
  const firstL = norm(fam.p).find((t) => t.j >= 1);
  const wrongSub = (inp: string, msg: string, why: string, next: string, short: string) => tm(inp, msg, why, next, 0, short);
  // typische Fehler: Parameter nicht ersetzt, Vorzeichen beim Einsetzen
  const mist: ReturnType<typeof tm>[] = [];
  const swapSign = p3Sub(fam.p, -v);
  mist.push(wrongSub(exprInp(swapSign), `Prüfe das Vorzeichen: ${L} wird durch ${vTex(v).replace("-", "−")} ersetzt.`, "Beim Einsetzen negativer Werte werden Potenzen und Vorzeichen leicht verwechselt.", `Setze für ${L} die Zahl ${dsp(vTex(v))} in Klammern ein und rechne dann aus.`, "Klammern beim Einsetzen."));
  mist.push(wrongSub(exprInp(p3Expr(fam.p, L)), `Der Parameter ${L} wird durch die Zahl ersetzt; übrig bleibt eine Funktion von x.`, `Du hast ${L} stehen gelassen.`, `Ersetze ${L} überall durch ${dsp(vTex(v))}.`, "Parameter durch die Zahl ersetzen."));
  const parameterOpts = ["x", L, "f", "1"].filter((o, i, a) => a.indexOf(o) === i);
  const ownRight = L;
  const opts: Opt[] = parameterOpts.filter((o) => o !== ownRight).map((o) => ({ text: o, message: o === "x" ? "x ist die Variable der Funktion, nicht der Parameter." : o === "f" ? "f ist der Name der Funktion." : "Die Zahl ist ein Koeffizient, kein Buchstabe.", why: "Der Parameter ist der Buchstabe, der in jeder einzelnen Funktion der Schar eine feste Zahl ist.", next: `Welcher Buchstabe wird beim Übergang von der Schar zu einer einzelnen Funktion durch eine Zahl ersetzt?`, short: "Parameter = Buchstabe, der durch Zahlen ersetzt wird." }));
  const steps: ReturnType<typeof step>[] = [
    { ...step(`Bilde die Funktion ${fSub(L, v)} (setze ${L} = ${dsp(vTex(v))} ein).`, [slot1(`${f_(L, vTex(v))}(x)=`, tf(exprInp(sub), "x", mist, {}))],
      `Setze für ${L} die Zahl ${dsp(vTex(v))} ein; x bleibt stehen.`, exprText(sub), [W("Parameter ersetzen", `${L} = ${dsp(vTex(v))}`, `${f_(L, vTex(v))}(x)=${exprTex(sub)}`)]),
      hintRetry: v < 0 ? `Schreibe die Zahl beim Einsetzen in Klammern: ${L} = ${dsp(vTex(v))} wird zu (${dsp(vTex(v))})${fam.p.some((t) => t.j >= 2) ? `, aus ${L}^{2} wird (${dsp(vTex(v))})^{2}` : ""}.` : firstL ? `Ersetze jedes ${L} im Term durch ${dsp(vTex(v))}. Aus $${exprTex(poly(mono(firstL.c, L, firstL.j, firstL.i)))}$ wird dabei $${exprTex(p3Sub([firstL], v))}$.` : `Ersetze jedes ${L} im Term durch ${dsp(vTex(v))}; x bleibt stehen.` },
    { ...step(`Berechne den Funktionswert für ${L} = ${dsp(vTex(v))} an der Stelle x = ${dsp(String(x0))}.`, [slot1(`${f_(L, vTex(v))}(${vTex(x0)})=`, N(val, p3Val(fam.p, x0, 0) !== val ? [pm(p3Val(fam.p, x0, 0), `Hier wurde ${L} = 0 gesetzt. Gesucht ist der Wert für ${L} = ${dsp(vTex(v))}.`, "Du hast den falschen Parameterwert benutzt.", `Setze ${L} = ${dsp(vTex(v))} und x = ${dsp(String(x0))} ein.`, 0, "Parameterwert beachten.")] : []))],
      `Berechne den Term mit ${L} = ${dsp(vTex(v))} zuerst und setze danach x = ${dsp(String(x0))} ein.`, dsp(String(val)),
      [W("Einsetzen", `Funktionswert für ${L} = ${dsp(vTex(v))} an der Stelle x = ${dsp(String(x0))}.`, `${f_(L, vTex(v))}(${vTex(x0)})=${exprTex(sub).replace(/x/g, `\\left(${vTex(x0)}\\right)`)}=${vTex(val)}`)]),
      hintRetry: Math.max(...fam.p.map((t) => t.i)) >= 2 ? `Setze ${L} = ${dsp(vTex(v))} und x = ${dsp(String(x0))} ein. Rechne zuerst die Potenz: (${dsp(String(x0))})${Math.max(...fam.p.map((t) => t.i)) === 3 ? "³" : "²"} = ${dsp(String(x0 ** Math.max(...fam.p.map((t) => t.i))))}.` : `Setze ${L} = ${dsp(vTex(v))} und x = ${dsp(String(x0))} ein. Beginne mit dem Glied, das ${L} enthält, und addiere dann die Glieder ohne ${L}.` },
  ];
  if (level === 1) steps.push(step("Welcher Buchstabe ist der Parameter?", [choiceOf(rng, ownRight, opts, 0)], `Welcher Buchstabe wird beim Übergang von $${f_(L)}$ zu $${f_(L, vTex(v))}$ durch eine Zahl ersetzt?`, ownRight, [W("Parameter", `Der Index ${L} an f nennt den Parameter.`)]));
  else {
    const same = [-3, -2, -1, 1, 2, 3].every((u) => [-2, -1, 0, 1, 2].every((x) => Math.abs(p3Val(fam.p, x, u) - p3Val(fam.p, x, -u)) < 1e-9));
    const neg = [-3, -2, -1, 1, 2, 3].every((u) => [-2, -1, 0, 1, 2].every((x) => Math.abs(p3Val(fam.p, x, u) + p3Val(fam.p, x, -u)) < 1e-9));
    const yax = !same && !neg && [-3, -2, -1, 1, 2, 3].every((u) => Math.abs(u + u) > 1e-9 && [-2, -1, 0, 1, 2].every((x) => Math.abs(p3Val(fam.p, x, -u) - p3Val(fam.p, -x, u)) < 1e-9));
    const A = `${f_(L, vTex(Math.abs(v)))} und ${f_(L, vTex(-Math.abs(v)))} sind dieselbe Funktion`, B = `${f_(L, vTex(Math.abs(v)))} und ${f_(L, vTex(-Math.abs(v)))} sind verschieden und nicht gespiegelt`, C = `${f_(L, vTex(-Math.abs(v)))} entsteht aus ${f_(L, vTex(Math.abs(v)))} durch Spiegelung an der x-Achse`, D = `${f_(L, vTex(-Math.abs(v)))} entsteht aus ${f_(L, vTex(Math.abs(v)))} durch Spiegelung an der y-Achse`;
    const right = same ? A : neg ? C : yax ? D : B;
    const to = (s: string) => s.replace(/f_\{(-?\d+)\}/g, (_m, d: string) => `f${d.replace("-", "₋").replace(/\d/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)])}`);
    const whyOf = (t: string): string =>
      t === A ? `Die Funktionen sind nicht identisch: ${to(f_(L, vTex(-Math.abs(v))))} und ${to(f_(L, vTex(Math.abs(v))))} haben verschiedene Terme.`
        : t === B ? "Die Terme sind verschieden, aber einer entsteht durch Spiegelung aus dem anderen."
          : t === C ? (yax ? `Hier gilt ${to(f_(L, vTex(-Math.abs(v))))}(x) = ${to(f_(L, vTex(Math.abs(v))))}(−x): Die Spiegelachse ist die y-Achse, nicht die x-Achse.` : "Keine der beiden Funktionen ist die Spiegelung der anderen an der x-Achse.")
            : (neg ? `Hier gilt ${to(f_(L, vTex(-Math.abs(v))))}(x) = −${to(f_(L, vTex(Math.abs(v))))}(x): Die Spiegelachse ist die x-Achse, nicht die y-Achse.` : "Keine der beiden Funktionen ist die Spiegelung der anderen an der y-Achse.");
    const o3 = [A, B, C, D].map((t): Opt => ({ text: to(t), message: "Setze beide Parameterwerte ein und vergleiche die Terme.", why: whyOf(t), next: `Bilde ${to(f_(L, vTex(Math.abs(v))))} und ${to(f_(L, vTex(-Math.abs(v))))} und vergleiche die Terme.`, short: "Beide Terme aufstellen und vergleichen." }));
    const ri = o3.find((o) => o.text === to(right))!;
    steps.push(step(`Wie verhalten sich ${to(f_(L, vTex(Math.abs(v))))} und ${to(f_(L, vTex(-Math.abs(v))))}?`, [choiceOf(rng, ri.text, o3.filter((o) => o !== ri), 0)], `Bilde $${f_(L, vTex(Math.abs(v)))}$ und $${f_(L, vTex(-Math.abs(v)))}$ und vergleiche die Terme.`, ri.text,
      [W("Vergleich", "Beide Einzelfunktionen aufstellen.", `${f_(L, vTex(Math.abs(v)))}(x)=${exprTex(p3Sub(fam.p, Math.abs(v)))},\\quad ${f_(L, vTex(-Math.abs(v)))}(x)=${exprTex(p3Sub(fam.p, -Math.abs(v)))}`)]));
  }
  return { context: `beg${level}: ${fam.key}`, intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}:`] }, mathC(`${f_(L)}(x)=${exprTex(p3Expr(fam.p, L))}`)], steps };
}

// --- Stufe 3: e-Familien mit Aussagen über alle Parameter -------------------------------
interface EFam { inp: (L: string) => string; tex: (L: string) => string; sub: (L: string, v: number) => { tex: string; inp: string }; key: string }
const sg = (v: number, t = "x") => (v === 0 ? t : v > 0 ? `${t}-${v}` : `${t}+${-v}`);
const EFAMS: EFam[] = [
  { key: "shift", inp: (L) => `e^(x-${L})+${L}`, tex: (L) => `e^{x-${L}}+${L}`, sub: (_L, v) => ({ tex: v === 0 ? "e^{x}" : `e^{${sg(v)}}${v < 0 ? "" : "+"}${v < 0 ? v : v}`.replace(/\+-/, "-"), inp: v === 0 ? "e^(x)" : `e^(${sg(v)})${v > 0 ? "+" : ""}${v}` }) },
  { key: "factor", inp: (L) => `${L}*e^(x)`, tex: (L) => `${L}\\,e^{x}`, sub: (_L, v) => ({ tex: v === 0 ? "0" : v === 1 ? "e^{x}" : v === -1 ? "-e^{x}" : `${v}e^{x}`, inp: v === 0 ? "0" : v === 1 ? "e^(x)" : v === -1 ? "-e^(x)" : `${v}e^(x)` }) },
  { key: "exponent", inp: (L) => `e^(${L}x)+x`, tex: (L) => `e^{${L}x}+x`, sub: (_L, v) => ({ tex: v === 0 ? "x+1" : v === 1 ? "e^{x}+x" : v === -1 ? "e^{-x}+x" : `e^{${v}x}+x`, inp: v === 0 ? "x+1" : v === 1 ? "e^(x)+x" : v === -1 ? "e^(-x)+x" : `e^(${v}x)+x` }) },
  { key: "decay", inp: (L) => `x*e^(-${L}x)`, tex: (L) => `x\\,e^{-${L}x}`, sub: (_L, v) => ({ tex: v === 0 ? "x" : v === 1 ? "x\\,e^{-x}" : v === -1 ? "x\\,e^{x}" : v < 0 ? `x\\,e^{${-v}x}` : `x\\,e^{-${v}x}`, inp: v === 0 ? "x" : v === 1 ? "x*e^(-x)" : v === -1 ? "x*e^(x)" : v < 0 ? `x*e^(${-v}x)` : `x*e^(-${v}x)` }) },
];
interface Stmt { tex: (L: string) => string; pred: (f: (x: number, t: number) => number) => boolean }
const TS = [-1.5, -0.5, 0.5, 1, 2, 3], XS = [-1.5, -0.5, 0.5, 1, 2];
const STMTS: Stmt[] = [
  { tex: (L) => `${f_(L)}(0)\\text{ hängt nicht von }${L}\\text{ ab}`, pred: (f) => TS.every((t) => Math.abs(f(0, t) - f(0, TS[0])) < 1e-9) },
  { tex: (L) => `${f_(L)}(x)=f_{0}(x)+${L}\\text{ für alle }x`, pred: (f) => TS.every((t) => XS.every((x) => Math.abs(f(x, t) - (f(x, 0) + t)) < 1e-9)) },
  { tex: (L) => `${f_(L)}(${L})=${L}+1`, pred: (f) => TS.every((t) => Math.abs(f(t, t) - (t + 1)) < 1e-9) },
  { tex: (L) => `${f_(L)}(x)>0\\text{ für alle }x\\text{ und alle }${L}`, pred: (f) => TS.every((t) => [-3, -1, 0, 1, 3].every((x) => f(x, t) > 0)) },
  { tex: (L) => `${f_(L)}(x)=${L}\\cdot f_{1}(x)\\text{ für alle }x`, pred: (f) => TS.every((t) => XS.every((x) => Math.abs(f(x, t) - t * f(x, 1)) < 1e-9)) },
  { tex: (L) => `f_{-${L}}(x)=f_{${L}}(x)\\text{ für alle }x`, pred: (f) => TS.every((t) => XS.every((x) => Math.abs(f(x, -t) - f(x, t)) < 1e-9)) },
  { tex: (L) => `${f_(L)}(0)=1\\text{ für jedes }${L}`, pred: (f) => TS.every((t) => Math.abs(f(0, t) - 1) < 1e-9) },
  { tex: (L) => `${f_(L)}(0)=0\\text{ für jedes }${L}`, pred: (f) => TS.every((t) => Math.abs(f(0, t)) < 1e-9) },
  { tex: (L) => `${f_(L)}(1)\\text{ hängt nicht von }${L}\\text{ ab}`, pred: (f) => TS.every((t) => Math.abs(f(1, t) - f(1, TS[0])) < 1e-9) },
];
function begriffL3(rng: Rng): Draft {
  const L = pick(rng, ["t", "a", "k", "b", "m"]);
  const fam = pick(rng, EFAMS);
  const f = (x: number, t: number) => evInp(fam.inp("t"), { x, t });
  const truths = STMTS.map((s) => s.pred(f));
  const ts = STMTS.filter((_s, i) => truths[i]), fs = STMTS.filter((_s, i) => !truths[i]);
  const vs = retry(() => { const a = pick(rng, [1, 2, 3, -1, -2]); return [a]; });
  const v = vs[0];
  const right = ts.length ? pick(rng, ts) : null;
  const sub1 = fam.sub(L, v), sub0 = fam.sub(L, 0);
  const wrongForm = fam.inp(L).replace(new RegExp(L, "g"), "(" + String(v) + ")");
  void wrongForm;
  const base: Draft["steps"] = [
    { ...step(`Bilde die Funktion ${fSub(L, v)} (setze ${L} = ${dsp(vTex(v))} ein).`, [slot1(`${f_(L, vTex(v))}(x)=`, tf(sub1.inp, "x", []))], `Setze ${L} = ${dsp(vTex(v))} ein: Jedes ${L} im Term wird durch diese Zahl ersetzt.`, dsp(sub1.inp), [W("Parameter ersetzen", `${L} = ${dsp(vTex(v))}`, `${f_(L, vTex(v))}(x)=${sub1.tex}`)]),
      hintRetry: fam.key === "factor" ? `Setze ${L} = ${dsp(vTex(v))} als Faktor vor $e^{x}$ ein; der Exponent bleibt x.` : fam.key === "shift" ? `Im Exponenten wird $x - (${dsp(vTex(v))})$ zu $x ${v < 0 ? "+" : "−"} ${Math.abs(v)}$. Die Basis e bleibt.` : fam.key === "exponent" ? `Im Exponenten steht dann $${dsp(vTex(v))} \\cdot x$; die Basis e bleibt unverändert.` : `Im Exponenten wird $−(${dsp(vTex(v))})x$ zu ${dsp(vTex(-v))}x; das Minus vor ${L} ändert also das Vorzeichen.` },
    { ...step(`Bilde die Funktion ${fSub(L, 0)} (setze ${L} = 0 ein).`, [slot1(`${f_(L, 0)}(x)=`, tf(sub0.inp, "x", []))], "Setze 0 für den Parameter ein und vereinfache (e⁰ = 1).", dsp(sub0.inp), [W("Parameter ersetzen", `${L} = 0`, `f_{0}(x)=${sub0.tex}`)]),
      hintRetry: `Bei ${L} = 0 fällt jedes Glied mit ${L} weg, auch im Exponenten. Übrig bleibt der parameterfreie Teil.` },
  ];
  if (!right || fs.length < 3) return begriffL3(rng);
  const chosen = [right, ...shuffle(rng, fs).slice(0, 3)];
  const o = chosen.map((s): Opt => ({ text: `$${s.tex(L)}$`, message: s === right ? undefined : "Prüfe die Aussage mit zwei verschiedenen Parameterwerten: Ein Gegenbeispiel genügt.", why: "Eine Aussage über jeden Parameter gilt nur, wenn sie für alle Werte stimmt.", next: "Setze zwei verschiedene Zahlen ein und vergleiche.", short: "Gegenbeispiel suchen." }));
  base.push(step("Welche Aussage gilt für jeden Parameterwert?", [choiceOf(rng, o[0].text, o.slice(1), 0)], `Setze ${L} = 1 und ${L} = 2 ein: Eine Aussage, die dann scheitert, gilt nicht für alle.`, mathToText(right.tex(L)),
    [W("Prüfen", "Aussagen mit konkreten Parameterwerten testen.", right.tex(L))]));
  return { context: `beg3: ${fam.key}`, intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}:`] }, mathC(`${f_(L)}(x)=${fam.tex(L)}`)], steps: base };
}
schar1Blocks.push(blk("schar-begriff", byLevel((_l, r) => begriffBasic(r, 1), (_l, r) => begriffBasic(r, 2), (_l, r) => begriffL3(r))));
void E; void T0; void selA; void slot2; void cl; void coin; void randInt; void text; void N;
void ({} as Content); void ({} as Inline);

// ===========================================================================
// schar-gemeinsamkeiten

const HANG = (L: string) => [`hängt von ${L} ab`, `hängt nicht von ${L} ab`];
function gemL1(rng: Rng): Draft {
  const L = letter(rng);
  const a0 = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
  const fams: { p: P3; flags: [boolean, boolean, boolean]; y0: number; key: string }[] = [
    { p: [{ c: 1, i: 1, j: 1 }, { c: a0, i: 0, j: 0 }], flags: [false, true, true], y0: a0, key: "lin" },
    { p: [{ c: 1, i: 2, j: 1 }, { c: a0, i: 0, j: 0 }], flags: [false, false, true], y0: a0, key: "quad" },
    { p: [{ c: 1, i: 2, j: 0 }, { c: 1, i: 1, j: 1 }, { c: a0, i: 0, j: 0 }], flags: [false, true, true], y0: a0, key: "qlin" },
  ];
  const fam = pick(rng, fams);
  const labels = ["Funktionswert bei x = 0", "Steigung bei x = 0", "Nullstellen"];
  const opts = HANG(L);
  const rows: Inline[][][] = labels.map((lb, i): Inline[][] => [[lb], [selA(opts, fam.flags[i] ? 0 : 1, { [fam.flags[i] ? 1 : 0]: i === 0 ? `Setze x = 0 ein: Was passiert mit ${L}?` : i === 1 ? "Leite ab und setze x = 0 ein." : `Löse f(x) = 0 für zwei verschiedene Werte von ${L} und vergleiche.` })]]);
  const tbl: Content = { t: "table", head: [["Eigenschaft"], ["Antwort"]], rows };
  const why = (i: number): string => [`f(0) = ${fam.y0}`.replace(/-/g, "−"), "f′(0) steht im Term", "Nullstellen ändern sich mit dem Parameter"][i];
  void why;
  return {
    context: `gem1: ${fam.key}`,
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}:`] }, mathC(`${f_(L)}(x)=${exprTex(p3Expr(fam.p, L))}`)],
    steps: [
      { ...step("Welche Eigenschaften der Graphen ändern sich mit dem Parameter?", [tbl], `Setze ${L} = 1 und ${L} = 2 ein und vergleiche die Funktionswerte bei x = 0.`, labels.map((l, i) => `${l}: ${opts[fam.flags[i] ? 0 : 1]}`).join("; "),
        [W("Vergleich", "Zwei Parameterwerte einsetzen.", `${f_(L, 1)}(x)=${exprTex(p3Sub(fam.p, 1))},\\quad ${f_(L, 2)}(x)=${exprTex(p3Sub(fam.p, 2))}`)]),
        hintRetry: `Leite für die Steigung ab und setze x = 0 ein. Löse für die Nullstellen $f(x) = 0$ nach x auf: Kommt $${L}$ in der Lösung vor?` },
      step("Alle Graphen gehen durch einen gemeinsamen Punkt auf der y-Achse. Bestimme ihn.", [{ t: "text", parts: ["Alle Graphen gehen durch (0 | ", N(fam.y0, [pm(0, "Setze x = 0 in den Term ein: Welche Glieder bleiben stehen?", "Du hast den Wert ohne die Konstante bestimmt.", "Setze x = 0 ein und fasse zusammen.", 0, "x = 0 einsetzen.")].filter(() => fam.y0 !== 0)), ")."] }],
        `Setze x = 0 ein: ${L} fällt weg.`, `(0 | ${dsp(String(fam.y0))})`, [W("x = 0", `Für x = 0 fallen alle Glieder mit x weg.`, `${f_(L)}(0)=${fam.y0}`)]),
    ],
  };
}
function gemL2(rng: Rng): Draft {
  const L = letter(rng);
  const d = retry(() => {
    const a = randInt(rng, -3, 2), b = randInt(rng, a + 1, 4);
    const k = pick(rng, [1, 1, 2, -1]);
    const al = pick(rng, [1, 2, 3, -1, -2]), be = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    return { a, b, k, al, be };
  });
  const { a, b, k, al, be } = d;
  const g: P3 = [{ c: k, i: 2, j: 0 }, { c: -k * (a + b), i: 1, j: 0 }, { c: k * a * b, i: 0, j: 0 }];
  const f: P3 = [...g.map((t) => ({ ...t, j: 1 })), { c: al, i: 1, j: 0 }, { c: be, i: 0, j: 0 }];
  const h = (x: number) => al * x + be;
  const gE = p3Expr(g.map((t) => ({ ...t, j: 0 })), L);
  const sorted = [a, b];
  return {
    context: "gem2: faktor",
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Sortiere den Term nach ${L}.`] }, mathC(`${f_(L)}(x)=${exprTex(p3Expr(f, L))}`)],
    steps: [
      { ...step(`Schreibe f als ${L} · g(x) + h(x). Bestimme g(x), den Faktor vor ${L}.`, [slot1("g(x)=", tf(exprInp(gE), L, [tm(exprInp(p3Expr(f, L)), `Hier steht noch der ganze Term. Gesucht ist nur der Faktor, mit dem ${L} multipliziert wird.`, "Du hast f statt g angegeben.", `Klammere ${L} aus den Gliedern mit ${L} aus.`, 0, `Nur der Faktor vor ${L}.`)]))],
        `Klammere ${L} aus den Gliedern aus, die ${L} enthalten; ${al < 0 ? "−" : ""}${Math.abs(al) === 1 ? "" : Math.abs(al)}x und ${be} bleiben ohne ${L}.`, exprText(gE), [W("Ausklammern", `Alle Glieder mit ${L} sammeln.`, `${f_(L)}(x)=${L}\\cdot\\left(${exprTex(gE)}\\right)+${exprTex(p3Expr([{ c: al, i: 1, j: 0 }, { c: be, i: 0, j: 0 }], L))}`)]),
        hintRetry: `Sortiere zuerst: Alle Glieder mit ${L} nach vorn, die Glieder ohne ${L} nach hinten. Der Faktor vor ${L} ist dann $g(x)$.` },
      { ...step("Für welche x ist g(x) = 0?", [{ t: "solset", answer: sorted, signed: true, mistakes: [{ value: sorted[0] === 0 ? 1 : -sorted[0], message: "Setze die Zahl in g ein: Wird g wirklich 0?", why: `g(x) = 0 gilt nur für die Nullstellen von g; setze ${sorted[0] === 0 ? 1 : -sorted[0]} zur Probe in g ein.`, next: "Löse g(x) = 0 durch Ausklammern oder mit der Lösungsformel.", short: "Probe: g(Stelle) = 0?" }].filter((m) => !sorted.includes(m.value as number)) }],
        "Löse g(x) = 0 durch Ausklammern, Faktorisieren oder mit der Lösungsformel.", `${sorted.map((v) => dsp(String(v))).join("; ")}`, [W("Nullstellen von g", "g(x) = 0 lösen.", `${exprTex(gE)}=0\\;\\Rightarrow\\;x=${vTex(a)}\\;\\text{oder}\\;x=${vTex(b)}`)]),
        hintRetry: k === 1 ? `Setze $g(x) = 0$; die quadratische Klammer hat zwei Nullstellen. Löse mit der Lösungsformel.` : `Setze $g(x) = 0$ und klammere zuerst den gemeinsamen Faktor ${dsp(String(k))} aus. Der Rest ist eine quadratische Klammer mit zwei Nullstellen.` },
      { ...step("Alle Graphen gehen durch zwei gemeinsame Punkte. Gib sie an.", [{ t: "solset", answer: [[a, h(a)], [b, h(b)]], pairs: true, fields: 2, signed: true, mistakes: [{ value: [a, 0] as [number, number], message: "Setze die Stelle in f ein: Der Summand ohne Parameter bleibt übrig.", why: `An der Stelle x = ${a} fällt der Term mit ${L} weg; es bleibt der parameterfreie Summand h(x).`, next: `Setze x = ${a} in f ein und lies den y-Wert ab.`, short: "y-Wert = h(Stelle)." }, { value: [b, 0] as [number, number], message: "Setze die Stelle in f ein: Der Summand ohne Parameter bleibt übrig.", why: `An der Stelle x = ${b} fällt der Term mit ${L} weg; es bleibt der parameterfreie Summand h(x).`, next: `Setze x = ${b} in f ein und lies den y-Wert ab.`, short: "y-Wert = h(Stelle)." }].filter((m) => h((m.value as [number, number])[0]) !== 0) }],
        `Setze die Nullstellen von $g$ aus Schritt 2 in $f$ ein: Was bleibt vom Term übrig?`, `(${dsp(String(a))} | ${dsp(String(h(a)))}); (${dsp(String(b))} | ${dsp(String(h(b)))})`,
        [W("Gemeinsame Punkte", "Dort ist nur noch h(x) übrig.", `${f_(L)}(${vTex(a)})=0${h(a) < 0 ? "" : "+"}${vTex(h(a))},\\quad ${f_(L)}(${vTex(b)})=0${h(b) < 0 ? "" : "+"}${vTex(h(b))}`)]),
        hintRetry: `An den Stellen aus Schritt 2 fällt der ganze Term mit ${L} weg. Übrig bleibt $h(x) = ${al === 1 ? "" : al === -1 ? "−" : dsp(String(al))}x ${be < 0 ? "−" : "+"} ${Math.abs(be)}$.` },
    ],
  };
}
function gemL3(rng: Rng): Draft {
  const L = letter(rng);
  const two = coin(rng);
  const al = pick(rng, [1, 2, -1, -2, 3]), be = pick(rng, [-2, -1, 1, 2, 3]);
  const n = pick(rng, [1, 2, 3, -1, -2]);
  let fTex: string, y0: number;
  if (two) { fTex = exprTex(p3Expr([{ c: 1, i: 2, j: 2 }, { c: -n, i: 1, j: 2 }, { c: al, i: 1, j: 0 }, { c: be, i: 0, j: 0 }], L)); y0 = be; }
  else { fTex = `e^{${L}x}${al < 0 ? "-" : "+"}${Math.abs(al) === 1 ? "" : Math.abs(al)}x${be < 0 ? "-" : "+"}${Math.abs(be)}`; y0 = 1 + be; }
  const ONE = "Genau ein gemeinsamer Punkt", TWO = "Genau zwei gemeinsame Punkte", NONE = "Kein gemeinsamer Punkt";
  const right = two ? TWO : ONE;
  const msg = (t: string): string => (t === NONE ? "Bei x = 0 hängt der Wert nicht vom Parameter ab: Es gibt mindestens einen gemeinsamen Punkt." : two ? (t === ONE ? `Auch bei x = ${n} verschwindet der Teil mit ${L}².` : "Prüfe, wie viele Stellen den Parameter unwirksam machen.") : `Für x ≠ 0 ändert sich e^(${L}x), wenn sich ${L} ändert.`);
  const o = [ONE, TWO, NONE].filter((t) => t !== right).map((t): Opt => ({ text: t, message: msg(t), why: "Gemeinsame Punkte entstehen nur dort, wo der Parameter keinen Einfluss hat.", next: `Für welche x ändert sich der Funktionswert nicht, wenn sich ${L} ändert?`, short: "Stellen ohne Parameter-Einfluss suchen." }));
  return {
    context: `gem3: ${two ? "zwei" : "exp"}`,
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}:`] }, mathC(`${f_(L)}(x)=${fTex}`)],
    steps: [
      { ...step(`Berechne den Funktionswert an der Stelle x = 0. Er ist für jeden Parameter gleich.`, [slot1(`${f_(L)}(0)=`, N(y0, [pm(be, "e⁰ ist 1, nicht 0: Vergiss den e-Term nicht.", "Der e-Term wurde nicht beachtet.", "Setze x = 0 in e^(Lx) ein.", 0, "e⁰ = 1.")].filter(() => !two && be !== y0)))],
        "Setze x = 0 ein und vereinfache.", dsp(String(y0)), [W("x = 0", "Alle Glieder mit x fallen weg.", `${f_(L)}(0)=${two ? vTex(be) : `e^{0}${be < 0 ? "" : "+"}${vTex(be)}=${vTex(y0)}`}`)]),
        hintRetry: `Bei x = 0 wird der Exponent null. Dann ist $e$ hoch null gleich 1; dieses Glied hängt nicht von ${L} ab.` },
      step("Wie viele Punkte haben alle Graphen der Schar gemeinsam?", [choiceOf(rng, right, o, 0)], two ? `Setze x = 0 und x = ${vTex(n)} ein: An welcher Stelle ändert sich der Wert nicht mit ${L}?` : `Setze x = 0 ein: Welchen Wert hat $e^{${L}·0}$ für jedes ${L}?`, right,
        [W("Prüfen", two ? `Der Teil mit ${L}² verschwindet bei x = 0 und x = ${n}.` : `Nur bei x = 0 ist e^(${L}x) = 1 für jeden Parameter.`)]),
    ],
  };
}
schar1Blocks.push(blk("schar-gemeinsamkeiten", byLevel((_l, r) => gemL1(r), (_l, r) => gemL2(r), (_l, r) => gemL3(r))));

// ===========================================================================
// schar-nullstellen

const ZER3: Opt[] = [];
void ZER3;
function nullL1(rng: Rng): Draft {
  const L = letter(rng);
  const c = pick(rng, [1, 1, 2, 3]), m = pick(rng, [1, 2, 3]);
  const dep = coin(rng);
  const f: P3 = dep ? [{ c, i: 2, j: 0 }, { c: -c * m * m, i: 0, j: 2 }] : [{ c, i: 2, j: 1 }, { c: -c * m * m, i: 0, j: 1 }];
  const x1 = dep ? poly(mono(-m, L, 1, 0)) : E([T0(-m)]);
  const x2 = dep ? poly(mono(m, L, 1, 0)) : E([T0(m)]);
  const swap = (e: Expr) => tm(exprInp(e), "Das ist die andere Nullstelle: x₁ ist die kleinere, x₂ die größere.", "Du hast die Reihenfolge vertauscht.", `Für ${L} > 0 kannst du die beiden Zahlen am Zahlenstrahl ordnen.`, 0, "Kleinere zuerst.");
  const sqr = (e: Expr) => tm(exprInp(e), "Aus x² = a folgt x = ±√a, nicht x = a.", "Du hast die Wurzel nicht gezogen.", "Ziehe die Wurzel aus beiden Seiten.", 0, "Wurzel ziehen.");
  const sq = dep ? E([T0(m * m, `${L}^{2}`, `${L}^2`)]) : null;
  const mist1 = [swap(x2), ...(sq ? [sqr(sq)] : [])];
  const OPT = [`Ja, sie ändern sich mit ${L}.`, `Nein, sie bleiben gleich.`];
  return {
    context: `nul1: ${dep ? "abh" : "unabh"}`,
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Sei ${L} > 0.`] }, mathC(`${f_(L)}(x)=${exprTex(p3Expr(f, L))}`)],
    steps: [
      step("Bestimme die kleinere Nullstelle.", [slot1("x_{1}=", tf(exprInp(x1), L, mist1.slice(0, 1).map(() => swap(x2)).concat(sq ? [sqr(sq)] : [])))], dep ? `Löse f(x) = 0 wie eine Gleichung mit einer Zahl statt ${L}.` : `Klammere ${L} aus; ein Faktor ist 0.`, exprText(x1), [W("Nullstellen", "f(x) = 0 lösen.", `${exprTex(p3Expr(f, L))}=0\\;\\Rightarrow\\;x_{1}=${exprTex(x1)},\\;x_{2}=${exprTex(x2)}`)]),
      step("Bestimme die größere Nullstelle.", [slot1("x_{2}=", tf(exprInp(x2), L, [swap(x1)].concat(sq ? [sqr(sq)] : [])))], `Ziehe aus der Gleichung aus Schritt 1 die Wurzel und beachte beide Vorzeichen.`, exprText(x2), [W("Nullstellen", "Zwei Lösungen: ±.", `x_{2}=${exprTex(x2)}`)]),
      step(`Hängen die Nullstellen von ${L} ab?`, [choiceOf(rng, dep ? OPT[0] : OPT[1], [{ text: dep ? OPT[1] : OPT[0], message: dep ? `Die Nullstellen enthalten ${L}: Sie ändern sich mit ${L}.` : `Der Parameter kürzt sich heraus: Die Nullstellen sind Zahlen ohne ${L}.`, why: "Entscheidend ist, ob der Parameter in den Nullstellen vorkommt.", next: "Setze zwei Parameterwerte ein und vergleiche die Nullstellen.", short: "Kommt der Parameter in den Nullstellen vor?" }], 2)], `Setze ${L} = 1 und ${L} = 2 ein: Ändern sich die Nullstellen?`, dep ? OPT[0] : OPT[1], [W("Vergleich", dep ? `Die Nullstellen ±${m === 1 ? "" : m}${L} enthalten ${L}.` : "Die Nullstellen sind feste Zahlen.")]),
    ],
  };
}
function nullL2(rng: Rng): Draft {
  const L = letter(rng);
  const kind = pick(rng, ["B1", "B2", "B3"] as const);
  const c = pick(rng, [1, 1, 2]);
  let f: P3, x1: Expr, x2: Expr, vertauscht: boolean;
  if (kind === "B1") { const m = pick(rng, [1, 2, 3]); f = [{ c, i: 2, j: 0 }, { c: -2 * c * m, i: 1, j: 1 }]; x1 = E([T0(0)]); x2 = poly(mono(2 * m, L, 1, 0)); vertauscht = true; }
  else if (kind === "B2") {
    const a = pick(rng, [-3, -2, -1, 1, 2]), b = pick(rng, [2, 3, 4, 1]);
    const aa = Math.min(a, b), bb = Math.max(a, b);
    f = [{ c, i: 2, j: 0 }, { c: -c * (aa + bb), i: 1, j: 1 }, { c: c * aa * bb, i: 0, j: 2 }];
    x1 = poly(mono(aa, L, 1, 0)); x2 = poly(mono(bb, L, 1, 0)); vertauscht = true;
    if (aa === bb || aa === 0 || bb === 0) return nullL2(rng);
  } else { const mm = pick(rng, [2, 3, 4]); f = [{ c, i: 2, j: 1 }, { c: -c * mm, i: 1, j: 1 }]; x1 = E([T0(0)]); x2 = E([T0(mm)]); vertauscht = false; }
  const swap = (e: Expr) => tm(exprInp(e), "Das ist die andere Nullstelle: x₁ ist die kleinere, x₂ die größere.", "Du hast die Reihenfolge vertauscht.", `Für ${L} > 0 kannst du die beiden Zahlen am Zahlenstrahl ordnen.`, 0, "Kleinere zuerst.");
  const O = [`Die beiden Nullstellen behalten ihre Reihenfolge.`, `Die beiden Nullstellen tauschen ihre Reihenfolge.`];
  const fTex = exprTex(p3Expr(f, L));
  const right = vertauscht ? O[1] : O[0];
  return {
    context: `nul2: ${kind}`,
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}. Sei ${L} > 0.`] }, mathC(`${f_(L)}(x)=${fTex}`)],
    steps: [
      step("Bestimme die kleinere Nullstelle.", [slot1("x_{1}=", tf(exprInp(x1), L, [swap(x2)]))], kind === "B2" ? (c === 1 ? `Zerlege den Term in zwei Klammern, jede ergibt 0.` : `Klammere ${c} aus und zerlege den Rest in zwei Klammern, jede ergibt 0.`) : `Klammere x aus; ein Faktor ist 0.`, exprText(x1), [W("Nullstellen", "f(x) = 0 lösen.", `${fTex}=0\\;\\Rightarrow\\;x_{1}=${exprTex(x1)},\\;x_{2}=${exprTex(x2)}`)]),
      step("Bestimme die größere Nullstelle.", [slot1("x_{2}=", tf(exprInp(x2), L, [swap(x1)]))], "Aus dem Produkt folgt: ein Faktor ist 0.", exprText(x2), [W("Nullstellen", "Zweite Lösung.", `x_{2}=${exprTex(x2)}`)]),
      step(`Was gilt für ${L} < 0?`, [choiceOf(rng, right, [{ text: vertauscht ? O[0] : O[1], message: vertauscht ? `Für ${L} < 0 wird ${L} mal eine positive Zahl negativ: Die Reihenfolge dreht sich.` : `Die Nullstellen sind feste Zahlen ohne ${L}: Die Reihenfolge bleibt.`, why: "Entscheidend ist, ob der Parameter in der Nullstelle vorkommt.", next: `Setze ${L} = −1 ein und vergleiche die beiden Nullstellen.`, short: "Parameter −1 einsetzen." }], 1)], `Setze ${L} = −1 ein: Wie ändert sich die Reihenfolge der beiden Nullstellen?`, right, [W("Vorzeichen", vertauscht ? `Multiplikation mit ${L} < 0 dreht die Ordnung um.` : "Die Nullstellen hängen nicht von dem Parameter ab.")]),
    ],
  };
}
function nullL3(rng: Rng): Draft {
  const L = letter(rng);
  const c = pick(rng, [1, 1, 2]);
  const m = pick(rng, [-2, -1, 0, 1, 2, 3]);
  const f: P3 = [{ c, i: 2, j: 0 }, { c: -2 * c * m, i: 1, j: 0 }, { c: -c, i: 0, j: 1 }];
  const rad = m === 0 ? `\\sqrt{${L}}` : `\\sqrt{${m * m}+${L}}`, radI = m === 0 ? `√${L}` : `√(${m * m}+${L})`;
  const x1 = E([...(m !== 0 ? [T0(m)] : []), T0(-1, rad, radI)]);
  const x2 = E([...(m !== 0 ? [T0(m)] : []), T0(1, rad, radI)]);
  const NB = " ";
  const lim = m === 0 ? `${L}${NB}>${NB}0` : `${L}${NB}>${NB}−${m * m}`;
  const limEq = m === 0 ? `${L}${NB}=${NB}0` : `${L}${NB}=${NB}−${m * m}`, limLt = m === 0 ? `${L}${NB}<${NB}0` : `${L}${NB}<${NB}−${m * m}`;
  const cases = [lim, limEq, limLt];
  const count = [2, 1, 0];
  const NR = ["keine Nullstelle", "eine Nullstelle", "zwei Nullstellen"];
  const rowOrder = shuffle(rng, [0, 1, 2]);
  const rows: Inline[][][] = rowOrder.map((i): Inline[][] => { const cs = cases[i]; return [[cs], [selA(NR, count[i], i === 1 ? { 0: "Bei dieser Grenze fallen beide Lösungen zusammen: Es bleibt eine.", 2: "Bei dieser Grenze fallen beide Lösungen zusammen: Es bleibt eine." } : i === 0 ? { 0: "Hier ist der Radikand positiv: Es gibt zwei Lösungen.", 1: "Hier ist der Radikand positiv: Es gibt zwei Lösungen." } : { 1: "Hier ist der Radikand negativ: Es gibt keine reelle Lösung.", 2: "Hier ist der Radikand negativ: Es gibt keine reelle Lösung." })]]; });
  const swap = (e: Expr) => tm(exprInp(e), "Das ist die andere Nullstelle: x₁ ist die kleinere, x₂ die größere.", "Du hast die Reihenfolge vertauscht.", "Die Wurzel ist positiv: Mit „−“ entsteht die kleinere Zahl.", 0, "Kleinere mit minus.");
  const fTex = exprTex(p3Expr(f, L));
  return {
    context: `nul3: m=${m}`,
    intro: [{ t: "text", parts: [`Gegeben ist die Funktionenschar mit dem Parameter ${L}:`] }, mathC(`${f_(L)}(x)=${fTex}`)],
    steps: [
      step("Wie viele Nullstellen hat f in den drei Fällen?", [{ t: "table", head: [["Fall"], ["Anzahl"]], rows }], `Setze in $${m === 0 ? L : `${m * m} + ${L}`}$ für jeden der drei Fälle einen Wert für ${L} ein: Wann wird der Term positiv, null oder negativ?`, rowOrder.map((i) => `${cases[i]}: ${NR[count[i]]}`).join("; "),
        [W("Diskriminante", "Der Radikand bestimmt die Anzahl der Lösungen.", `x=${m === 0 ? "" : `${m}\\pm`}${m === 0 ? "\\pm " : ""}${rad}`)]),
      step(`Bestimme die kleinere Nullstelle für ${lim}.`, [slot1("x_{1}=", tf(exprInp(x1), L, [swap(x2)]))], `Löse mit der Lösungsformel oder quadratischer Ergänzung. Es gilt ${lim}.`, exprText(x1), [W("Nullstellen", "Lösungsformel.", `${fTex}=0\\;\\Rightarrow\\;x_{1}=${exprTex(x1)},\\;x_{2}=${exprTex(x2)}`)]),
      step(`Bestimme die größere Nullstelle für ${lim}.`, [slot1("x_{2}=", tf(exprInp(x2), L, [swap(x1)]))], `Für ${lim} ist $${rad}$ positiv. Welche der beiden Lösungen ist dann die größere?`, exprText(x2), [W("Nullstellen", "Zweite Lösung.", `x_{2}=${exprTex(x2)}`)]),
    ],
  };
}
schar1Blocks.push(blk("schar-nullstellen", byLevel((_l, r) => nullL1(r), (_l, r) => nullL2(r), (_l, r) => nullL3(r))));
