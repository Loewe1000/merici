// Jahrgang 12/13 · Kapitel 2.7 (Teil 2, mit Graphen): efgraph-graph-und-ableitung, efgraph-diskussion-vollstaendig.
// Graphenfenster werden aus den Schlüsselpunkten (Extrempunkt, Wendepunkt, Nullstelle, y-Achsenabschnitt, Asymptote) gebaut und
// über 300 Seeds geprüft (k2c/windows.mts): alle Punkte liegen im Fenster. Der Graph wird am Fenster abgeschnitten.

import type { BlockDef, Content, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import { polyTex } from "./util-k11-poly";
import { compileFn } from "@schule/luecken/src/content/fn";
import { multiChoice } from "./util-common";
import {
  N, NT, T, Tc, blk, byLevel, choiceOf, cl, coin, ep, epD, epFn, epInput, epTex, exAt, exInV, exTexV, expTex, famA, fm, pick, pm, retry, selGap, shuffle, step, text, tm, tx, wl,
  winCoord, type Win, type EP, type Opt,
} from "./util-k12-k2c";

export const ef2Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math ? math.replace(/(\d)\.(\d)/g, "$1{,}$2") : math);
const ab = Math.abs;
const dsp = (t: string) => t.replace(/-/g, "−").replace(/\./g, ",");
const STEPS = [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20];
/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
/** e^(k·x) im Tipptext, ohne Einheits-1 */
const eP = (k: number) => `e^(${k === 1 ? "" : k === -1 ? "−" : fm(k)}x)`;
/** Koeffizient mal x in Klartext, ohne 1· */
const cx = (v: number) => (v === 1 ? "x" : v === -1 ? "−x" : `${fm(v)}x`);

/** Fenster aus Schlüsselpunkten (und waagerechten Linien); null, wenn zu ungünstig */
export function keyWin(xLo: number, xHi: number, pts: [number, number][], ys: number[]): Win | null {
  const all = [...pts.map((p) => p[1]), ...ys, 0];
  let lo = Math.min(...all), hi = Math.max(...all);
  const span = Math.max(hi - lo, 0.4);
  lo -= span * 0.2; hi += span * 0.2;
  const yStep = STEPS.find((s) => (hi - lo) / s <= 12) ?? 20;
  const yMin = Math.floor(lo / yStep) * yStep, yMax = Math.ceil(hi / yStep) * yStep;
  const xs = xHi - xLo;
  if (xs > 18 || xs < 4) return null;
  const xStep = xs <= 10 ? 1 : 2;
  const xMax = xStep === 2 && xs % 2 === 1 ? xHi + 1 : xHi;
  const cells = (yMax - yMin) / yStep;
  const win: Win = { xMin: xLo, xMax, yMin: cl(yMin), yMax: cl(yMax), xStep, yStep, xLabelEvery: xStep, yLabelEvery: cells > 8 ? yStep * 2 : yStep };
  for (const [x, y] of pts) if (x < win.xMin + 0.3 || x > win.xMax - 0.3 || y < win.yMin + yStep * 0.2 || y > win.yMax - yStep * 0.2) return null;
  return win;
}
/** x-Bereich passend zur Familie a(x − z)e^(kx): beide Seiten der Schlüsselstellen und das Annähern an die Asymptote */
function xRange(k: number, keys: number[]): [number, number] {
  const lo0 = Math.min(0, ...keys), hi0 = Math.max(0, ...keys);
  const tail = Math.min(7, Math.ceil(5 / ab(k)));
  return k < 0 ? [Math.floor(lo0) - 2, Math.ceil(hi0) + tail] : [Math.floor(lo0) - tail, Math.ceil(hi0) + 2];
}
/** zusätzlicher Punkt auf dem steil laufenden Ast, damit das Fenster ihn nicht vollständig abschneidet (nur wenn er nicht viel größer ist als die Schlüsselwerte) */
function sidePoint(f: (x: number) => number, k: number, keys: number[], keyYs: number[]): [number, number][] {
  const base = Math.max(1, ...keyYs.map(Math.abs));
  for (const off of [1.5, 1, 0.5]) {
    const x = k < 0 ? Math.min(...keys, 0) - off : Math.max(...keys, 0) + off;
    const y = f(x);
    if (ab(y) <= 2.2 * base) return [[x, y]];
  }
  return [];
}
const fnOfA = (f: EP, c = 0) => (c === 0 ? epFn(f) : `${epFn(f)}${c > 0 ? "+" : "-"}${ab(c)}`);
const fnJs = (f: EP, c = 0) => (x: number) => f.p.reduce((s, q, i) => s + q * x ** i, 0) * Math.exp(f.k * x) + c;

// ===========================================================================
// 1. efgraph-graph-und-ableitung

interface Stmt { text: string; ok: boolean; why: string }
function stmtPool(a1: number, k: number, x0: number, xW: number): { trues: Stmt[]; falses: Stmt[] } {
  const f = (v: number) => fm(v);
  const hasMax = a1 < 0;
  const all: Stmt[] = [
    { text: `f hat bei x = ${f(x0)} ein lokales Maximum.`, ok: hasMax, why: "f′ wechselt bei diesem x von − nach +; das ist ein lokales Minimum." },
    { text: `f hat bei x = ${f(x0)} ein lokales Minimum.`, ok: !hasMax, why: "f′ wechselt bei diesem x von + nach −; das ist ein lokales Maximum." },
    { text: `f ist für x > ${f(x0)} streng monoton wachsend.`, ok: !hasMax, why: "Für diese x ist f′ negativ, also fällt f." },
    { text: `f ist für x > ${f(x0)} streng monoton fallend.`, ok: hasMax, why: "Für diese x ist f′ positiv, also wächst f." },
    { text: `f hat bei x = ${f(xW)} eine Wendestelle.`, ok: true, why: "" },
    { text: `f hat bei x = ${f(x0)} eine Wendestelle.`, ok: false, why: "Dort hat f′ eine Nullstelle; Wendestellen von f sind Extremstellen von f′." },
    { text: `Der Graph von f hat bei x = ${f(x0)} eine waagerechte Tangente.`, ok: true, why: "" },
    { text: `Der Graph von f hat bei x = ${f(xW)} eine waagerechte Tangente.`, ok: false, why: "Dort ist f′ nicht 0, die Tangente ist nicht waagerecht." },
    { text: `Aus dem Graphen von f′ folgt f(${f(x0)}) = 0.`, ok: false, why: "Der Graph von f′ sagt nichts über Funktionswerte von f aus." },
    { text: `Für x → +∞ geht f′(x) gegen 0.`, ok: k < 0, why: "Auf dieser Seite wächst oder fällt f′ über alle Grenzen." },
    { text: `Für x → −∞ geht f′(x) gegen 0.`, ok: k > 0, why: "Auf dieser Seite wächst oder fällt f′ über alle Grenzen." },
  ];
  return { trues: all.filter((s) => s.ok), falses: all.filter((s) => !s.ok) };
}

function graphUndAbleitung(rng: Rng, level: 1 | 2 | 3) {
  if (level === 1) {
    // Graph von f: Extrempunkt und Asymptote ablesen
    const c = pick(rng, [0, 0, 1, 2, -1]);
    const o = retry(() => {
      const A = famA(rng, { ks: [1, -1, 0.5, -0.5], as: [2, 3, 4, 5, 6, 8, -2, -3, -4, -5], zs: [-2, -1, 0, 1, 2, 3], nonzeroB: false });
      const y0 = exAt(A.f, A.x0);
      const yy = y0.c * Math.exp(y0.r);
      if (ab(yy) < 1 || ab(yy) > 9) return null;
      const [xl, xh] = xRange(A.k, [A.x0, A.z]);
      const win = keyWin(xl, xh, [[A.x0, yy + c], ...sidePoint(fnJs(A.f, c), A.k, [A.x0, A.z], [yy])], [c]);
      if (!win) return null;
      if (ab(A.b + c) > 3 * (ab(yy) + 1) && (A.b + c < win.yMin || A.b + c > win.yMax)) return null;
      return { A, yy, win };
    });
    const { A, yy, win } = o;
    const coordC = winCoord(win, [{ fn: fnOfA(A.f, c) }], { hlines: [] });
    const tolY = Math.min(0.3, win.yStep * 0.4);
    const yShown = cl(yy + c);
    const s1 = step("Lies die x-Koordinate des Extrempunkts ab.", [coordC, m`x_E=${NT(A.x0, 0.25, [pm(yShown, "Das ist die y-Koordinate.", "Du hast x und y vertauscht.", "x liest man auf der waagerechten Achse ab.", 0)])}`], `Im Fenster von x = ${fm(win.xMin)} bis x = ${fm(win.xMax)}: Wo hat der Graph seinen höchsten oder tiefsten Punkt?`, fm(A.x0), [W("Ablesen", "Der Extrempunkt liegt bei dieser x-Koordinate.", `x_E=${tx(A.x0)}`)]);
    const s2 = step("Lies die y-Koordinate des Extrempunkts ab (auf eine Nachkommastelle).", [coordC, m`y_E\approx ${NT(yShown, tolY, [pm(A.x0, "Das ist die x-Koordinate.", "Du hast x und y vertauscht.", "y liest man auf der senkrechten Achse ab.", 0)])}`], `Gehe vom Extrempunkt nach links zur senkrechten Achse. Sie reicht von ${fm(win.yMin)} bis ${fm(win.yMax)}.`, `etwa ${fm(r1(yShown))}`, [W("Ablesen", "Auf der senkrechten Achse ablesen.", `y_E\\approx ${tx(r1(yShown))}`)]);
    const s3 = step("Welcher waagerechten Linie nähert sich der Graph? Gib y = ☐ an.", [coordC, m`y=${NT(c, 0.15, [pm(yShown, "Das ist der y-Wert des Extrempunkts, nicht die Asymptote.", "Du hast den Extrempunkt gelesen.", "Wohin läuft der Graph für sehr große bzw. sehr kleine x?", 0)])}`], `Verfolge den Graphen bis x = ${fm(win.xMin)} und bis x = ${fm(win.xMax)}. An welche waagerechte Linie schmiegt er sich?`, fm(c), [W("Asymptote", "Der Graph schmiegt sich an diese Linie an.", `y=${tx(c)}`)]);
    return { steps: [s1, s2, s3], context: "L1" };
  }
  // Stufe 2 und 3: Graph von f′ gegeben
  const o = retry(() => {
    const A = famA(rng, { ks: [1, -1, 0.5, -0.5], as: [2, 3, 4, 5, 6, -2, -3, -4], zs: [-2, -1, 0, 1, 2, 3] });
    // g = f′ = a1·(x − x0)·e^(kx) (Familie A mit a1, z = x0)
    const a1 = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
    const g = ep([-a1 * A.x0, a1], A.k);
    const xW = cl(A.x0 - 1 / A.k);
    const yW = exAt(g, xW);
    const yy = yW.c * Math.exp(yW.r);
    if (ab(yy) < 0.8 || ab(yy) > 9) return null;
    const [xl, xh] = xRange(A.k, [A.x0, xW]);
    const win = keyWin(xl, xh, [[A.x0, 0], [xW, yy], ...sidePoint(fnJs(g, 0), A.k, [A.x0, xW], [yy])], [0]);
    return win ? { A, a1, g, xW, win, x0: A.x0 } : null;
  });
  const { a1, g, xW, win, x0 } = o;
  const k = o.A.k;
  const coordG = winCoord(win, [{ fn: fnOfA(g) }]);
  const pool = stmtPool(a1, k, x0, xW);
  if (level === 2) {
    const mc = retry(() => multiChoice(rng, pool.trues.map((s) => s.text), pool.falses.map((s) => s.text), 4, { min: 1, max: 3 }));
    const mcc = mc as Extract<Content, { t: "choice" }>;
    const s1 = hr(step("Der Graph zeigt f′. Welche Aussagen über f stimmen?", [coordG, mcc], `Prüfe f′ bei x = ${fm(x0)} (Nullstelle) und bei x = ${fm(xW)} (Extremum). Was folgt daraus für f?`, mcc.answer.map((i) => mcc.options[i]).join("; "),
      [W("Vorzeichen von f′", `f′ hat die Nullstelle ${fm(x0)}; links davon ist f′ ${a1 > 0 ? "negativ" : "positiv"}, rechts ${a1 > 0 ? "positiv" : "negativ"}.`), W("Wendestelle", `Der Graph von f′ hat bei x = ${fm(xW)} ein ${(a1 > 0) === (k > 0) ? "Minimum" : "Maximum"}: dort liegt die Wendestelle von f.`)]),
      `Lies zuerst die Nullstelle von f′ bei x = ${fm(x0)} ab. Links davon liegt der Graph von f′ ${a1 > 0 ? "unter" : "über"} der x-Achse.`);
    return { steps: [s1], context: "L2" };
  }
  // Stufe 3: drei Aussagen sind falsch
  const falses = shuffle(rng, pool.falses).slice(0, 3);
  const bad = new Set<string>(falses.map((s) => s.text));
  const trues = shuffle(rng, pool.trues.filter((s) => ![...bad].some((t) => t.split(" ")[0] === s.text.split(" ")[0] && false))).slice(0, 2);
  const five = shuffle(rng, [...falses, ...trues]);
  const options = five.map((s) => s.text);
  const answer = five.map((s, i) => (s.ok ? -1 : i)).filter((i) => i >= 0);
  const s1 = hr(step("Der Graph zeigt f′. Drei der Aussagen über f sind falsch. Wähle sie aus.", [coordG, { t: "choice", options, answer, multiple: true }],
    `Prüfe jede Aussage an den Stellen x = ${fm(x0)} und x = ${fm(xW)}: Vorzeichen und Extremum von f′ entscheiden.`, falses.map((s) => s.text).join("; "),
    [W("Vorzeichen von f′", `f′ hat die Nullstelle ${fm(x0)}; links davon ist f′ ${a1 > 0 ? "negativ" : "positiv"}, rechts ${a1 > 0 ? "positiv" : "negativ"}.`), W("Wendestelle", `Der Graph von f′ hat bei x = ${fm(xW)} sein Extremum: dort liegt die Wendestelle von f.`)]),
    `Der Graph von f′ hat die Nullstelle ${fm(x0)}. Links davon liegt er ${a1 > 0 ? "unter" : "über"} der x-Achse.`);
  const target = pick(rng, falses);
  const reasons: Opt[] = shuffle(rng, pool.falses.filter((s) => s.why !== target.why && s.why !== "")).slice(0, 3).map((s) => ({ text: s.why, message: "Diese Begründung passt zu einer anderen Aussage.", why: "Jede falsche Aussage hat einen eigenen Fehler.", next: "Lies die Aussage noch einmal und prüfe sie am Graphen von f′.", short: "Die Begründung passt nicht zur Aussage." }));
  const which = /x →/.test(target.text) ? "rand" : /Aus dem Graphen/.test(target.text) ? "wert" : /x >/.test(target.text) ? "rechts" : "stelle";
  const s2Retry = which === "rand"
    ? `Prüfe am Graphen von f′, wohin er für x → +∞ bzw. x → −∞ läuft. Bei x = ${fm(x0)} zeigt sich das nicht.`
    : which === "wert"
      ? `Der Graph von f′ zeigt Steigungen, nicht Funktionswerte. Prüfe, ob die Aussage eine Steigungs- oder eine Funktionswert-Aussage ist.`
      : which === "rechts"
        ? `Prüfe f′ direkt rechts von x = ${fm(x0)}: Liegt der Graph dort über oder unter der x-Achse?`
        : `Achte auf die Stelle der Aussage: Steht dort ${fm(x0)} oder ${fm(xW)}? Lies f′ an genau dieser Stelle ab.`;
  const s2 = hr(step(`Warum ist diese Aussage falsch? „${target.text}“`, [choiceOf(rng, target.why, reasons, 0)], `Vergleiche die Aussage mit der Nullstelle x = ${fm(x0)} und dem Extremum x = ${fm(xW)} von f′.`, target.why, [W("Begründung", target.why)]),
    s2Retry);
  return { steps: [s1, s2], context: "L3" };
}
const r1 = (v: number) => Math.round(v * 10) / 10;
ef2Blocks.push(blk("efgraph-graph-und-ableitung", byLevel((_l, r) => graphUndAbleitung(r, 1), (_l, r) => graphUndAbleitung(r, 2), (_l, r) => graphUndAbleitung(r, 3))));

// ===========================================================================
// 2. efgraph-diskussion-vollstaendig

const ASY = ["y = 0 für x → +∞", "y = 0 für x → −∞", "keine waagerechte Asymptote"];
const ARTS = ["Hochpunkt", "Tiefpunkt", "Sattelpunkt"];

/** Anteil des Graphen im Fenster (Stichprobe) */
function visFrac(fn: string, w: Win): number {
  const f = compileFn(fn);
  if (!f) return 0;
  let v = 0;
  for (let i = 0; i <= 120; i++) { const y = f(w.xMin + ((w.xMax - w.xMin) * i) / 120); if (y >= w.yMin && y <= w.yMax) v++; }
  return v / 121;
}
/** größter Abstand zweier Graphen im Fenster, relativ zur Fensterhöhe */
function farApart(fa: string, fb: string, w: Win): number {
  const f = compileFn(fa), g = compileFn(fb);
  if (!f || !g) return 0;
  const clip = (y: number) => Math.max(w.yMin, Math.min(w.yMax, y));
  let d = 0;
  for (let i = 0; i <= 120; i++) { const x = w.xMin + ((w.xMax - w.xMin) * i) / 120; d = Math.max(d, Math.abs(clip(f(x)) - clip(g(x)))); }
  return d / (w.yMax - w.yMin);
}
/** zwei gut sichtbare, vom richtigen Graphen verschiedene Ersatzgraphen (zufällig) oder null */
function pickAlts(rng: Rng, trueFn: string, cands: string[], w: Win, far = 0.15): string[] | null {
  const ok = cands.filter((c) => visFrac(c, w) >= 0.2 && farApart(trueFn, c, w) >= far);
  // paarweise verschieden
  const out: string[] = [];
  for (const c of shuffle(rng, ok)) if (out.every((o) => farApart(o, c, w) >= 0.1)) out.push(c);
  return out.length >= 2 ? out.slice(0, 2) : null;
}
/** Skizzen-Auswahl: das richtige und zwei verwandte Graphen (gespiegelt, Nullstelle verschoben, negiert) */
function sketchStep(rng: Rng, correct: (x: number) => number, alts: { fn: string; label: string }[], rightFn: string, win: Win, why: string): Step {
  const cards = shuffle(rng, [{ fn: rightFn, ok: true }, ...alts.map((a) => ({ fn: a.fn, ok: false }))]);
  const right = cards.findIndex((c) => c.ok);
  void correct;
  return step("Welche Skizze zeigt den Graphen von f?", [{ t: "choice", options: cards.map((_, i) => String.fromCharCode(65 + i)), cards: cards.map((c) => winCoord(win, [{ fn: c.fn }]) as Content), answer: [right],
    mistakes: cards.map((c, i) => (c.ok ? null : { option: i, message: "Dieser Graph passt nicht zu den berechneten Punkten.", why: "Nullstelle, Hochpunkt, Tiefpunkt oder Asymptote stimmen nicht überein.", next: "Prüfe Nullstelle, Extrempunkt und Asymptote der Reihe nach.", row: 0, short: "Prüfe die berechneten Punkte." })).filter((x): x is NonNullable<typeof x> => !!x) }],
    "Nullstelle, Extrempunkt und Asymptote helfen beim Ausschließen.", `Skizze ${String.fromCharCode(65 + right)}`, [W("Ausschließen", why)]);
}

function diskussionA(rng: Rng, level: 1 | 2) {
  const { A, win, alts } = retry(() => {
    const x = famA(rng, level === 1 ? { ks: [1, -1, 0.5, -0.5], as: [1, 2, -1, -2, 3], zs: [-4, -3, -2, 2, 3] } : { ks: [1, -1, 0.5, -0.5], as: [2, 3, 4, 5, 6, 8, -2, -3, -4], zs: [-3, -2, -1, 0, 1, 2, 3] });
    if (level === 1 && x.b === 0) return null;
    const ye = exAt(x.f, x.x0), yw = exAt(x.f, x.xW);
    const yEn0 = ye.c * Math.exp(ye.r), yWn0 = yw.c * Math.exp(yw.r);
    const [xl0, xh0] = xRange(x.k, [x.x0, x.xW, x.z]);
    const w = keyWin(xl0, xh0, [[x.x0, yEn0], [x.xW, yWn0], [x.z, 0], ...(ab(x.b) < 3 * (ab(yEn0) + 1) ? ([[0, x.b]] as [number, number][]) : []), ...sidePoint(fnJs(x.f), x.k, [x.x0, x.xW, x.z], [yEn0, yWn0])], [0]);
    if (!w || ab(yEn0) < 0.8 || ab(yEn0) > 12) return null;
    const cands = [
      epFn(ep([-x.a * (x.z + 2), x.a], x.k)), epFn(ep([-x.a * (x.z - 2), x.a], x.k)), epFn(ep([-x.a * x.z, x.a], x.k * 2)), epFn(ep([-x.a * x.z, x.a], x.k / 2)),
      `-(${epFn(x.f)})`, epFn(ep([x.b, -x.a], -x.k)), epFn(ep([-x.a * x.z, -x.a], x.k)),
    ];
    const al = pickAlts(rng, epFn(x.f), cands, w);
    return al ? { A: x, win: w, alts: al } : null;
  });
  const { a, b, k, z, f, f1, f2, x0, xW } = A;
  const yE = exAt(f, x0), yW = exAt(f, xW);
  const yEn = yE.c * Math.exp(yE.r), yWn = yW.c * Math.exp(yW.r);
  const art = a * k < 0 ? 0 : 1;
  const art2 = (f2.p.reduce((s, q, i) => s + q * x0 ** i, 0) < 0 ? 0 : 1);
  void art;
  const fTex = epTex(f);
  const head = { t: "math", tex: `f(x)=${fTex}` } as Content;
  const s1 = hr(step("Bestimme die Nullstelle und den y-Achsenabschnitt.", [head, m`\text{Nullstelle: }x=${N(z, [pm(b, "Das ist der y-Achsenabschnitt, nicht die Nullstelle.", "Du hast f(0) berechnet.", "Setze den Klammerfaktor gleich 0.", 0)])},\quad f(0)=${N(b, [pm(z, "f(0) erhält man, wenn man x = 0 einsetzt.", "Du hast die Nullstelle eingetragen.", "Setze x = 0 ein: e^0 = 1.", 0)])}`],
    "Nullstelle: Ein Produkt ist 0, wenn ein Faktor 0 ist. y-Achsenabschnitt: x = 0 einsetzen.", `${fm(z)}; ${fm(b)}`, [W("Nullstelle", "Nur der Klammerfaktor kann 0 werden.", `${epTex(f).replace(/\\,.*$/, "")}=0\\Rightarrow x=${tx(z)}`), W("y-Achsenabschnitt", "e^0 = 1.", `f(0)=${tx(b)}`)]),
    `Für die Nullstelle setzt du den Klammerfaktor aus f(x) gleich null. Beim y-Achsenabschnitt setzt du x gleich null ein, dann wird der e-Teil 1.`);
  const ansAsy = k < 0 ? 0 : 1;
  const s2 = hr(step("Wie verhält sich der Graph im Unendlichen?", [head, { t: "choice", options: ASY, answer: [ansAsy], mistakes: [0, 1, 2].filter((i) => i !== ansAsy).map((i) => ({ option: i, message: i === 2 ? "Der Faktor e^(kx) geht auf einer Seite gegen 0 und gewinnt gegen den Faktor ax + b." : "Prüfe, auf welcher Seite e^(kx) gegen 0 geht.", why: "Die e-Funktion geht schneller gegen 0, als der lineare Faktor wächst.", next: "Für welches Vorzeichen von x wird e^(kx) sehr klein?", row: 0, short: "Prüfe, wo e^(kx) gegen 0 geht." })) }],
    "Für welche Richtung wird e^(kx) sehr klein? Die e-Funktion gewinnt gegen den linearen Faktor.", ASY[ansAsy], [W("Grenzwert", "e^(kx) gewinnt gegen jeden Polynomfaktor.", `\\lim_{x\\to${k < 0 ? "+" : "-"}\\infty}f(x)=0`)]),
    `Setze x = 100 in ${eP(k)} ein. Der Exponent wird dabei ${fm(k * 100)}: Ist der e-Teil dort fast null oder sehr groß?`);
  const s3 = hr(step("Bestimme f′(x).", [head, m`f'(x)=${T(epInput(f1), [tm(epInput(ep([a], k)), "Auch e^(kx) wird abgeleitet: Produktregel.", "Du hast nur den Faktor ax + b abgeleitet.", "Produktregel: u′·v + u·v′.", 0, "Beide Faktoren werden abgeleitet."), ...(k !== 1 ? [tm(epInput(ep([a + b, a], k)), "Kettenregel: e^(kx) hat die Ableitung k·e^(kx).", "Der Faktor k fehlt.", "Leite den Exponenten nach x ab.", 0)] : [])])}`],
    `Schreibe ${epInput(f)} als Produkt aus Klammer und e-Teil. Welche Ableitung braucht jeder Faktor?`, dsp(epInput(f1)), [W("Produktregel", "u′·v + u·v′.", `f'(x)=${tx(a)}\\,${expTex(k)}+\\left(${polyTex(f.p, { frac: false })}\\right)\\cdot ${k === 1 ? "" : k < 0 ? `(${tx(k)})` : tx(k)}\\,${expTex(k)}=${epTex(f1)}`)]),
    `Die Ableitung der Klammer ${polyTex(f.p, { frac: false })} ist ${fm(a)}. Der e-Teil ${eP(k)} bekommt beim Ableiten den Faktor ${fm(k)}.`);
  const art3 = art2 as 0 | 1;
  const s4 = hr(step("Bestimme den Extrempunkt E(x_E | y_E) und seine Art.", [{ t: "math", tex: `f'(x)=${epTex(f1)}` }, { t: "math", tex: `f''(x)=${epTex(f2)}` },
    m`x_E=${N(x0, [pm(z, "Das ist die Nullstelle, nicht die Stelle des Extrempunkts.", "Du hast f null gesetzt statt f′.", "Setze f′(x) = 0.", 0)])}`, m`y_E=${Tc(exInV(yE), [tm(String(cl(yEn)), "Gib den exakten Wert an (e stehen lassen).", "Eine Dezimalnäherung ist kein exakter Wert.", "Setze x_E in f ein.", 0)])}`, m`\text{Art: }${selGap(ARTS, art3, { [1 - art3]: art3 === 0 ? "f″(x_E) ist negativ: Das ist ein Hochpunkt." : "f″(x_E) ist positiv: Das ist ein Tiefpunkt.", 2: "f′ wechselt bei x_E das Vorzeichen: kein Sattelpunkt." })}`],
    `Setze ${epInput(f1)} = 0. Welches Vorzeichen hat f″ an der Lösung?`, `E(${fm(x0)} | ${dsp(exInV(yE))}), ${ARTS[art3]}`,
    [W("Stelle", "f′ gleich 0 setzen.", `x_E=${tx(x0)}`), W("y-Wert", "x_E in f einsetzen.", `f(${tx(x0)})=${exTexV(yE)}`), W("Art", art3 === 0 ? "f″(x_E) < 0: Hochpunkt." : "f″(x_E) > 0: Tiefpunkt.")]),
    `Setze die Klammer von f′ = ${dsp(epInput(f1))} gleich null. Das ergibt x_E; setze x_E danach in f″ ein.`);
  const s5 = hr(step("Bestimme den Wendepunkt W(x_W | y_W).", [{ t: "math", tex: `f''(x)=${epTex(f2)}` }, m`x_W=${N(xW, [pm(x0, "Das ist die Extremstelle (f′ = 0), nicht die Wendestelle (f″ = 0).", "Du hast f′ null gesetzt.", "Setze f″(x) = 0.", 0)])},\ y_W=${Tc(exInV(yW), [tm(String(cl(yWn)), "Gib den exakten Wert an (e stehen lassen).", "Eine Dezimalnäherung ist kein exakter Wert.", "Setze x_W in f ein.", 0)])}`],
    `Setze ${epInput(f2)} = 0. Welcher Faktor kann null werden, wenn der e-Teil nie 0 wird?`, `W(${fm(xW)} | ${dsp(exInV(yW))})`, [W("Stelle", "f″ gleich 0 setzen.", `x_W=${tx(xW)}`), W("y-Wert", "x_W in f einsetzen.", `f(${tx(xW)})=${exTexV(yW)}`)]),
    `Setze die Klammer von f″ = ${dsp(epInput(f2))} gleich null. Das ergibt x_W; setze x_W danach in f ein.`);
  // Skizzen
  const s6 = sketchStep(rng, fnJs(f), alts.map((fn) => ({ fn, label: "" })), epFn(f), win, `Nullstelle ${fm(z)}, Extrempunkt bei x = ${fm(x0)}, Wendepunkt bei x = ${fm(xW)} und Asymptote y = 0 für x → ${k < 0 ? "+∞" : "−∞"} passen zusammen.`);
  return { steps: [s1, s2, s3, s4, s5, s6], context: "A-" + level };
}

function diskussionL3(rng: Rng) {
  // f(x) = a·x + c·e^(−k·x) (k ∈ {1, 2}), a ∈ {1, 2}; c > 0 mit q = c·k/a ∈ {2,3,4}: Tiefpunkt; c < 0: monoton
  const o = retry(() => {
    const k = pick(rng, [1, 2]), a = pick(rng, [1, 2]);
    const pos = coin(rng, 0.6);
    const q = pick(rng, [2, 3, 4]);
    const c = pos ? cl((q * a) / k) : -pick(rng, [2, 3, 4]);
    if (ab(c) > 9) return null;
    const sy = (x: number) => a * x + c * Math.exp(-k * x);
    const x0m = pos ? Math.log(q) / k : 0;
    const ymn = pos ? (a * Math.log(q)) / k + a / k : 0;
    const keys: [number, number][] = [...(pos ? ([[x0m, ymn]] as [number, number][]) : []), [5.5, sy(5.5)], [-0.5, sy(-0.5)]];
    const w = keyWin(-4, 6, keys.filter((p) => ab(p[1]) < 12), [0]);
    if (!w) return null;
    const sg = c < 0 ? "-" : "+", sgn = c < 0 ? "+" : "-";
    const trueFn = `${a}*x${sg}${ab(c)}*exp(-${k}*x)`;
    const cands = [`${a}*x${sgn}${ab(c)}*exp(-${k}*x)`, `${a}*x${sg}${ab(c)}*exp(${k}*x)`, `${a}*x`, `${a + 1}*x${sg}${ab(c)}*exp(-${k}*x)`, `${a}*x${sg}${ab(c)}*exp(-${k === 1 ? 2 : 1}*x)`, `${a}*x${sg}${ab(c) + 2}*exp(-${k}*x)`];
    const al = pickAlts(rng, trueFn, cands, w, 0.3);
    return al ? { k, a, c, q, pos, win: w, sy, alts: al } : null;
  });
  const { k, a, c, q, pos, win, sy: sampleY, alts } = o;
  const fTex = `${a === 1 ? "" : tx(a)}x${c < 0 ? "-" : "+"}${ab(c) === 1 ? "" : tx(ab(c))}${expTex(-k)}`;
  const head = { t: "math", tex: `f(x)=${fTex}` } as Content;
  const ZER = ["keine Nullstelle", "genau eine Nullstelle", "zwei Nullstellen"];
  const zAns = pos ? 0 : 1;
  const lnq = `ln(${q})`;
  const x0In = k === 1 ? lnq : `${lnq}/${k}`;
  const yBeta = a / k;
  const yIn = `${yBeta === 1 ? "" : cl(yBeta)}ln(${q})+${cl(a / k)}`;
  const s1 = hr(step("Wie viele Nullstellen hat f?", [head, { t: "choice", options: ZER, answer: [zAns], mistakes: [0, 1, 2].filter((i) => i !== zAns).map((i) => ({ option: i, message: pos ? "Der kleinste Funktionswert liegt über der x-Achse." : "f ist streng monoton wachsend: höchstens eine Nullstelle, und es gibt eine.", why: pos ? "Der Tiefpunkt liegt oberhalb der x-Achse, der Graph schneidet sie nie." : "Der Graph ist monoton, kommt aus −∞ und geht nach +∞.", next: "Welche Funktionswerte hat f für x → ±∞, und gibt es einen Tiefpunkt?", row: 0, short: "Beachte Monotonie und Grenzverhalten." })) }],
    `Vergleiche ${cx(a)} und ${fm(c)}·${eP(-k)} für sehr große x und für sehr kleine x. Welches Vorzeichen hat f dort jeweils?`, ZER[zAns], [W("Verhalten", pos ? "f ist für große |x| positiv; der Tiefpunkt liegt über der x-Achse." : "f läuft von −∞ nach +∞ und ist streng monoton.", "")]),
    `f(0) = ${fm(c)}. Für x → +∞ geht e^(−${fm(k)}x) gegen 0; für x → −∞ wächst es und bestimmt das Verhalten.`);
  const s2 = hr(step("Gib die Gleichung der Asymptote für x → +∞ an.", [head, m`y=${T(`${a === 1 ? "" : a}x`, [tm("0", "Der Summand a·x geht gegen ∞, die Asymptote ist schief.", "Du hast nur den e-Term betrachtet.", "Welcher Summand bleibt für x → +∞ übrig?", 0)])}`], "Welcher Summand bleibt für x → +∞ übrig, wenn e^(−kx) gegen 0 geht?", `y = ${a === 1 ? "" : a}x`, [W("Asymptote", "e^(−kx) → 0.", `f(x)-${a === 1 ? "" : tx(a)}x=${tx(c)}\\,${expTex(-k)}\\to 0`)]),
    `Bei x = 100 ist der e-Term etwa e^(−${fm(k * 100)}) und damit fast null. Vergleiche ihn mit ${cx(a)} = ${fm(a * 100)}.`);
  const f1In = `${a}${c * -k < 0 ? "-" : "+"}${ab(c * k) === 1 ? "" : cl(ab(c * k))}${k === 1 ? "e^(-x)" : "e^(-2x)"}`;
  const f1Tex = `${tx(a)}${c * -k < 0 ? "-" : "+"}${ab(c * k) === 1 ? "" : tx(ab(c * k))}${expTex(-k)}`;
  const s3 = hr(step("Bestimme f′(x).", [head, m`f'(x)=${T(f1In, [tm(`${a}${c < 0 ? "-" : "+"}${ab(c) === 1 ? "" : ab(c)}${k === 1 ? "e^(-x)" : "e^(-2x)"}`, "Kettenregel: e^(−kx) hat die Ableitung −k·e^(−kx).", "Der Faktor −k fehlt.", "Leite den Exponenten −kx nach x ab.", 0)])}`], `Leite ${a}x und ${ab(c)}·${k === 1 ? "e^(−x)" : `e^(−${k}x)`} getrennt ab. Was macht die Kettenregel mit dem Exponenten?`, dsp(f1In), [W("Ableiten", "Summen- und Kettenregel.", `f'(x)=${f1Tex}`)]),
    `Die Ableitung von ${cx(a)} ist ${fm(a)}. Der e-Teil ${eP(-k)} bekommt beim Ableiten den Faktor −${fm(k)}.`);
  // Extrempunkt vorhanden?
  const EX = ["ja, einen Tiefpunkt", "ja, einen Hochpunkt", "nein, keinen Extrempunkt"];
  const exAns = pos ? 0 : 2;
  const s4a = hr(step("Hat f einen Extrempunkt?", [{ t: "math", tex: `f'(x)=${f1Tex}` }, { t: "choice", options: EX, answer: [exAns], mistakes: [0, 1, 2].filter((i) => i !== exAns).map((i) => ({ option: i, message: pos ? "f′ hat eine Nullstelle mit Vorzeichenwechsel von − nach +." : "f′ ist für alle x positiv, es gibt keine Nullstelle.", why: "Entscheidend ist, ob f′(x) = 0 lösbar ist und ob f′ das Vorzeichen wechselt.", next: "Löse f′(x) = 0: Ist die e-Gleichung lösbar?", row: 0, short: "Prüfe, ob f′ = 0 eine Lösung hat." })) }],
    "Löse f′(x) = 0. Hat die e-Gleichung eine Lösung?", EX[exAns], [W("f′ = 0", pos ? "e^(−kx) = a/(c·k) ist lösbar." : "e^(−kx) = Betrag/negative Zahl hat keine Lösung.")]),
    `Setze f′ = 0: ${f1In} = 0. Bringe den e-Term allein auf eine Seite.`);
  const tail: Step[] = [];
  if (pos) {
    const s4b = hr(step("Gib den Extrempunkt exakt an.", [{ t: "math", tex: `f'(x)=${f1Tex}` }, m`x_E=${Tc(x0In)}`, m`y_E=${Tc(yIn)}`], `Stelle ${a}${c * -k < 0 ? "−" : "+"}${ab(c * k)}·${k === 1 ? "e^(−x)" : `e^(−${k}x)`} = 0 nach ${k === 1 ? "e^(−x)" : `e^(−${k}x)`} um. Wie kommst du dann vom e-Term auf x_E?`, `E(${dsp(x0In)} | ${dsp(yIn)})`,
      [W("Stelle", "f′ gleich 0, ln anwenden.", `x_E=${k === 1 ? "\\ln(" + q + ")" : `\\frac{\\ln(${q})}{${k}}`}`), W("y-Wert", "x_E in f einsetzen.", `f(x_E)=${tx(a / k)}\\ln(${q})+${tx(a / k)}`)]),
      `Aus f′ = 0 folgt ${a} = ${ab(c * k)}·${eP(-k)}. Teile durch ${ab(c * k)}.`);
    s4b.showIf = { step: 3, equals: [0] };
    tail.push(s4b);
  }
  const CURV = ["f″(x) > 0 für alle x", "f″(x) < 0 für alle x", "f″ wechselt das Vorzeichen"];
  const cAns = c > 0 ? 0 : 1;
  const s5 = hr(step("Wie ist der Graph gekrümmt?", [{ t: "math", tex: `f''(x)=${tx(c * k * k)}\\,${expTex(-k)}` }, { t: "choice", options: CURV, answer: [cAns], mistakes: [0, 1, 2].filter((i) => i !== cAns).map((i) => ({ option: i, message: i === 2 ? "e^(−kx) ist nie 0: f″ wechselt das Vorzeichen nie." : "Prüfe das Vorzeichen von c·k²·e^(−kx).", why: "Das Vorzeichen von f″ hängt nur vom Vorzeichen von c ab.", next: "Wie ist das Vorzeichen von c?", row: 0, short: "Das Vorzeichen von c entscheidet." })) }],
    `In ${cl(c * k * k)}·${k === 1 ? "e^(−x)" : `e^(−${k}x)`} ist der e-Teil immer positiv. Welches Vorzeichen hat f″?`, CURV[cAns], [W("Vorzeichen", c > 0 ? "c > 0: f″ > 0." : "c < 0: f″ < 0.", `f''(x)=${tx(c * k * k)}\\,${expTex(-k)}`)]),
    `Bei jedem x ist ${eP(-k)} positiv. Prüfe deshalb nur das Vorzeichen von ${fm(c * k * k)}.`);
  // Skizzen
  const fFn = `${a}*x${c < 0 ? "-" : "+"}${ab(c)}*exp(-${k}*x)`;
  const s6 = sketchStep(rng, sampleY, alts.map((fn) => ({ fn, label: "" })), fFn, win, "Asymptote, Nullstellenzahl und Extrempunkt passen nur zu einem Graphen.");
  void s1;
  return { steps: [s1, s2, s3, s4a, ...tail, s5, s6], context: pos ? "L3-pos" : "L3-neg" };
}
ef2Blocks.push(blk("efgraph-diskussion-vollstaendig", byLevel((_l, r) => diskussionA(r, 1), (_l, r) => diskussionA(r, 2), (_l, r) => diskussionL3(r))));

void epD; void text; void selGap;
