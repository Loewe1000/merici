// Jahrgang 12/13 · Kapitel 2.8 Begrenztes Wachstum (Teil 1): begrw-erkennen, begrw-term-aufstellen, begrw-bestand-zeit, begrw-geschwindigkeit.
// Modell f(t) = S − c·e^(−kt) (c darf negativ sein: Abnahme zur Schranke), q-Form f(t) = S − c·q^t mit k = −ln q. Siehe scratchpad q/DESIGN-KAP2.md, 2.8.

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { tank } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Rng } from "../types";
import {
  assertDeriv, ensure, near, C, S, T, add, blk, chc, coin, div, ee, fmt, lnC, mathGap, mathOf, mis, mul, nIn, nTex, nTxt, nn, nnR, pick, randInt, retry, scale, shuffle, text, tm, withRetry, wl, type Ex, type Keys, type TMis,
} from "./util-k12-k2b";

export const begrBlocks: BlockDef[] = [];

export const dec2 = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-7;
export const rnd = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
export const kC = (vars: string[] = ["t"]): Keys => ({ exp: true, ln: true, fraction: true, exact: true, vars });
export const kV = (vars: string[] = ["t"]): Keys => ({ exp: true, ln: true, fraction: true, vars });
export const lnIn = (a: number): string => lnC(a).inp;

/** Sachkontext zum begrenzten Wachstum */
export interface BCtx {
  key: string; fn: string; unit: string; unitTex: string; t: string; tTex: string; tLong: string;
  /** Bereich der Schranke und des Anfangswerts */
  S: number[]; start: number[];
  /** Satz zur Situation (Wachstum zur Schranke, f(0) < S) bzw. Abnahme (f(0) > S) */
  up: (S: number) => string; down?: (S: number) => string;
  what: string;
  /** Einheit im Dativ („in Wörtern“) */
  unitIn?: string;
}
export const BCTX: BCtx[] = [
  { key: "getraenk", fn: "T", unit: "°C", unitTex: "^{\\circ}\\text{C}", t: "min", tTex: "\\text{min}", tLong: "Minuten", S: [20, 22, 24, 25], start: [4, 5, 6, 8], what: "Temperatur des Getränks",
    up: (S) => `Ein kaltes Getränk steht in einem Raum mit ${S} °C und erwärmt sich (t in Minuten, T in °C):`, down: (S) => `Ein heißes Getränk steht in einem Raum mit ${S} °C und kühlt ab (t in Minuten, T in °C):` },
  { key: "becken", fn: "h", unit: "cm", unitTex: "\\text{cm}", t: "h", tTex: "\\text{h}", tLong: "Stunden", S: [40, 60, 80, 100, 150, 200], start: [0, 5, 10, 20], what: "Füllstand",
    up: () => "Ein Auffangbecken füllt sich bei Regen, der Wasserstand nähert sich einer Grenze (t in Stunden, h in cm):" },
  { key: "fisch", fn: "F", unit: "Tausend", unitTex: "\\text{Tausend}", t: "a", tTex: "\\text{a}", tLong: "Jahren", S: [5, 8, 10, 12, 20], start: [1, 2, 3], what: "Fischbestand",
    up: () => "Der Fischbestand in einem Teich wächst, bis das Futter knapp wird (t in Jahren, F in Tausend):" },
  { key: "vokabeln", fn: "V", unit: "Wörter", unitIn: "Wörtern", unitTex: "\\text{Wörter}", t: "d", tTex: "\\text{d}", tLong: "Tagen", S: [300, 400, 500, 600], start: [0, 20, 50, 100], what: "Wortschatz",
    up: () => "Beim Vokabellernen wächst der gelernte Wortschatz langsamer, je mehr man schon kann (t in Tagen, V in Wörtern):" },
  { key: "pflanze", fn: "H", unit: "cm", unitTex: "\\text{cm}", t: "Wo", tTex: "\\text{Wo}", tLong: "Wochen", S: [80, 100, 120, 150, 180], start: [5, 10, 15, 20], what: "Pflanzenhöhe",
    up: () => "Eine Pflanze wächst auf eine Endhöhe zu (t in Wochen, H in cm):" },
];

/** f(t) = S − c·e^(−kt) als Ausdruck in der Variablen v */
export function bExp(S0: number, c: number, k: number, v = "t"): Ex {
  const part = scale(-c, ee(-k, v));
  return S0 === 0 ? part : add(C(S0), part);
}
/** f(t) = S − c·q^t */
export function qPow(q: number, v: string): Ex { return { tex: `${nTex(q)}^{${v}}`, inp: `${nIn(q)}^${v}`, f: (x) => q ** x }; }
export function bQ(S0: number, c: number, q: number, v = "x"): Ex {
  const part = mul(C(-c), qPow(q, v));
  return S0 === 0 ? part : add(C(S0), part);
}
export const bAt = (S0: number, c: number, k: number, t: number): number => S0 - c * Math.exp(-k * t);

export const stripE = (tex: string) => tex;
export const kTxt = (k: number) => fmt(k);

// ===========================================================================
// 1. begrw-erkennen

const NAMES = ["f", "g", "h"];
const ZUAB = ["nimmt zu", "nimmt ab"];
const S_LIST = [5, 8, 10, 12, 20, 25, 30, 40, 50, 60, 100, 120];
const C_LIST = [2, 3, 4, 5, 8, 10, 15, 20, 25, 30, 40, 50];
const Q_LIST = [0.5, 0.6, 0.7, 0.8, 0.9];
const K_LIST = [0.1, 0.2, 0.25, 0.3, 0.5, 0.7];

function erkL1(rng: Rng) {
  const nm = pick(rng, NAMES);
  const t = randInt(rng, 0, 3);
  const minus = t === 0 || t === 2;
  const Sv = pick(rng, S_LIST);
  const c = retry(() => { const v = pick(rng, C_LIST); return !minus || v < Sv ? v : null; });
  const f = t < 2 ? (minus ? bQ(Sv, c, pick(rng, Q_LIST), "x") : add(C(Sv), mul(C(c), qPow(pick(rng, Q_LIST), "x")))) : (minus ? bExp(Sv, c, pick(rng, K_LIST), "x") : bExp(Sv, -c, pick(rng, K_LIST), "x"));
  const f0 = minus ? Sv - c : Sv + c;
  ensure(near(f.f(0), f0), "f(0) in erkL1");
  const grows = minus;
  const s1 = S("Lies die Schranke S ab.", [mathOf(`${nm}(x)=${f.tex}`), text("S = ", nn(Sv, [mis(c, "Die Schranke ist der Wert, dem f für große x zustrebt.", "Der Summand mit der Potenz geht gegen 0; übrig bleibt der Summand ohne Potenz.", "Was bleibt von f(x) übrig, wenn der Potenz-Summand gegen 0 geht?", 0, "Der Potenz-Summand wird 0.")], { decimal: true }))],
    `In $${nm}(x) = ${f.tex}$: Welcher Summand verschwindet für große $x$?`, `$S=${nTex(Sv)}$`,
    [wl("Verhalten für große x", "Die Potenz mit einer Basis zwischen 0 und 1 geht gegen 0.", `\\lim_{x\\to\\infty}${nm}(x)=${nTex(Sv)}`), wl("Schranke", `Die Schranke ist S = ${fmt(Sv)}.`)]);
  const s2 = S("Berechne den Anfangswert f(0).", [mathOf(`${nm}(x)=${f.tex}`), text(`${nm}(0) = `, nn(f0, [mis(Sv, "Setze x = 0 ein: Die Potenz wird zu 1, aber sie verschwindet nicht.", "Für x = 0 ist q^0 bzw. e^0 gleich 1: Der Summand mit der Potenz bleibt.", "Setze x = 0 ein und rechne.", 0, "Die Potenz ist 1, nicht 0.")], { decimal: true }))],
    `In $${nm}(x) = ${f.tex}$: Was wird aus der Potenz, wenn $x = 0$ ist?`, `$${nm}(0)=${nTex(f0)}$`,
    [wl("Einsetzen", "Für x = 0 ist die Potenz gleich 1.", `${nm}(0)=${nTex(Sv)}${minus ? "-" : "+"}${nTex(c)}\\cdot 1`), wl("Ergebnis", `Der Anfangswert ist ${fmt(f0)}.`, `${nm}(0)=${nTex(f0)}`)]);
  const s3 = S("Wie verändert sich f mit wachsendem x?", [chc(rng, ZUAB, grows ? 0 : 1, { [grows ? 1 : 0]: { message: grows ? "Der Anfangswert liegt unter der Schranke." : "Der Anfangswert liegt über der Schranke.", why: "Der Bestand nähert sich der Schranke von der Seite des Anfangswerts.", next: "Vergleiche den Anfangswert mit der Schranke.", short: "Anfangswert und Schranke vergleichen." } }, { keep: true })],
    "Vergleiche den Startwert f(0) mit der Schranke S: Liegt er darunter oder darüber?", `${grows ? "f nimmt zu" : "f nimmt ab"}: f(0) = ${fmt(f0)} ${grows ? "<" : ">"} S = ${fmt(Sv)}.`,
    [wl("Vergleich", `Anfangswert ${fmt(f0)} und Schranke ${fmt(Sv)}.`, `${nm}(0)=${nTex(f0)}${grows ? "<" : ">"}${nTex(Sv)}=S`), wl("Verlauf", `f nähert sich S von ${grows ? "unten" : "oben"}: f ${grows ? "nimmt zu" : "nimmt ab"}.`)]);
  return { context: `l1-t${t}`, steps: [s1, s2, s3] };
}

function erkL2(rng: Rng) {
  const geo = rng() < 0.6;
  const R0 = pick(rng, [50, 60, 80, 100, 120]);
  const b0 = pick(rng, [0, 10, 20]);
  const Sv = R0 + b0;
  const R: number[] = [R0];
  if (geo) {
    const q = retry(() => { const qq = pick(rng, [0.5, 0.6, 0.75, 0.8, 0.9]); return dec2(R0 * qq ** 3) ? qq : null; });
    for (let i = 1; i <= 3; i++) R.push(rnd(R0 * q ** i, 4));
  } else {
    retry(() => {
      R.length = 1;
      const qs = [0, 1, 2].map(() => pick(rng, [0.4, 0.5, 0.6, 0.75, 0.8, 0.9]));
      if (qs[0] === qs[1] && qs[1] === qs[2]) return null;
      for (const q of qs) R.push(rnd(R[R.length - 1] * q, 4));
      return R.every(dec2) ? true : null;
    });
  }
  const B = R.map((r) => rnd(Sv - r, 4));
  const quot = [1, 2, 3].map((i) => rnd(R[i] / R[i - 1], 4));
  const mkTable = (restGap: boolean, quotGap: boolean): Content => ({
    t: "table", head: [["t"], ["B(t)"], ["S − B(t)"], ["Quot."]],
    rows: [0, 1, 2, 3].map((i) => [[String(i)], [fmt(B[i])], [restGap && i > 0 ? nn(R[i], i === 1 ? [mis(B[i], "Gesucht ist der Rest bis zur Schranke: S − B(t).", "Die Spalte S − B(t) zeigt, wie weit der Bestand noch von der Schranke entfernt ist.", "Rechne S minus B(t).", 0, "S − B(t) rechnen.")] : [], { decimal: true }) : fmt(R[i])], [quotGap && i > 0 ? nn(quot[i - 1], [mis(rnd(R[i - 1] / R[i], 4), "Teile den neuen Rest durch den alten Rest, nicht umgekehrt.", "Der Quotient vergleicht die Reste aufeinanderfolgender Zeiten: neu geteilt durch alt.", "Welcher Rest steht oben im Bruch?", 0, "neu : alt.")], { decimal: true }) : i === 0 || !quotGap ? "–" : ""]]),
  });
  const s1 = withRetry(S("Berechne die Restbestände S − B(t).", [text(`Die Schranke ist S = ${fmt(Sv)}.`), mkTable(true, false)],
    `Mit S = ${fmt(Sv)} und B(1) = ${fmt(B[1])}: Wie groß ist der Rest S − B(1)?`, `Reste: ${R.slice(1).map(fmt).join("; ")}.`,
    [wl("Rest", "Der Restbestand ist der Abstand zur Schranke.", `S-B(t)=${nTex(Sv)}-B(t)`), wl("Werte", "Für t = 0 bis 3:", R.map((r) => nTex(r)).join(",\\ "))]),
    `Der Rest ist der Abstand zur Schranke: ${nTex(Sv)} − B(t). Für t = 1 steht dort ${nTex(Sv)} − ${nTex(B[1])}.`);
  const s2 = withRetry(S("Berechne die Quotienten aufeinanderfolgender Restbestände.", [mkTable(false, true)],
    `Teile den Rest ${fmt(R[2])} durch den Rest ${fmt(R[1])}: Welcher Quotient entsteht?`, `Quotienten: ${quot.map(fmt).join("; ")}.`,
    [wl("Quotient", "Neuer Rest durch alten Rest.", `\\frac{${nTex(R[1])}}{${nTex(R[0])}}=${nTex(quot[0])}`), wl("Alle Quotienten", "Für t = 1, 2, 3:", quot.map((q) => nTex(q)).join(",\\ "))]),
    `Die Reste zu t = 0 und t = 1 sind ${nTex(R[0])} und ${nTex(R[1])}. Rechne mit t = 2 genauso.`);
  const same = quot.every((q) => Math.abs(q - quot[0]) < 1e-9);
  const s3 = S("Handelt es sich um begrenztes Wachstum mit der Schranke S?", [chc(rng, ["Ja, es ist begrenztes Wachstum mit der Schranke.", "Nein, die Restbestände nehmen nicht mit gleichem Faktor ab."], same ? 0 : 1, { [same ? 1 : 0]: { message: same ? "Die Quotienten sind alle gleich." : "Die Quotienten sind nicht gleich.", why: "Bei begrenztem Wachstum ist der Quotient aufeinanderfolgender Restbestände immer gleich.", next: "Vergleiche die drei Quotienten.", short: "Gleiche Quotienten bedeuten begrenztes Wachstum." } }, { keep: true })],
    "Vergleiche die 3 Quotienten aus der Tabelle: Sind sie alle gleich?", same ? "Ja: Alle Quotienten sind gleich." : "Nein: Die Quotienten unterscheiden sich.",
    [wl("Vergleich", "Sind alle Quotienten gleich?", quot.map((q) => nTex(q)).join("\\ ,\\ ")), wl("Ergebnis", same ? "Gleiche Quotienten: Der Rest nimmt mit konstantem Faktor ab, das ist begrenztes Wachstum." : "Verschiedene Quotienten: Das ist kein begrenztes Wachstum mit dieser Schranke.")]);
  return { context: geo ? "l2-ja" : "l2-nein", steps: [s1, s2, s3] };
}

function erkL3(rng: Rng) {
  const nm = pick(rng, NAMES);
  const Sv = pick(rng, [-5, -4, -2, 0, 0, 3, 8, 10, 20]);
  const c = retry(() => { const v = pick(rng, [-12, -10, -8, -5, -3, -2, 2, 3, 5, 8, 10, 15]); return v !== 0 && Math.abs(Sv - v) > 0 ? v : null; });
  const k = pick(rng, [0.1, 0.2, 0.25, 0.5]);
  const f = bExp(Sv, -c, k, "x"); // f = S + c e^{-kx}
  const f0 = Sv + c;
  const up = c < 0;
  const tex = `${nm}(x)=${f.tex}`;
  const s1 = S("Wie verändert sich f mit wachsendem x?", [mathOf(tex), chc(rng, ZUAB, up ? 0 : 1, { [up ? 1 : 0]: { message: up ? "Vergleiche f(0) mit der Schranke." : "Vergleiche f(0) mit der Schranke.", why: `f(0) = ${fmt(f0)} liegt ${up ? "unter" : "über"} der Schranke ${fmt(Sv)}.`, next: "Der Bestand nähert sich der Schranke von der Seite des Anfangswerts.", short: "Anfangswert und Schranke vergleichen." } }, { keep: true })],
    `In $${tex}$: Setze $x = 0$ ein. Liegt der Startwert über oder unter ${fmt(Sv)}?`, `f ${up ? "nimmt zu" : "nimmt ab"}.`,
    [wl("Anfangswert", "Für x = 0 ist die Potenz 1.", `${nm}(0)=${nTex(f0)}`), wl("Vergleich", `Anfangswert ${fmt(f0)} und Schranke ${fmt(Sv)}.`, `${nm}(0)${up ? "<" : ">"}S`)]);
  const s2 = S("Lies die Schranke ab.", [mathOf(tex), text("S = ", nn(Sv, [mis(c, "Die Schranke ist der Wert ohne den Potenz-Summanden.", "Der Summand mit e^(−kx) geht gegen 0.", "Was bleibt für große x übrig?", 0, "Nur der Summand ohne Potenz bleibt."), ...(Sv !== 0 ? [mis(0, "Die Schranke ist der Summand ohne e^(…).", "Der Summand ohne Potenz ist hier nicht 0.", "Lies den Summanden ohne e^(…) ab.", 0, "Der Summand ohne e-Potenz.")] : [])], { decimal: true }))],
    `In $${tex}$: Welcher Summand bleibt für sehr große $x$ übrig?`, `$S=${nTex(Sv)}$`,
    [wl("Grenzwert", "Der Summand mit e^(−kx) geht gegen 0.", `\\lim_{x\\to\\infty}${nm}(x)=${nTex(Sv)}`), wl("Schranke", `Die Schranke ist S = ${fmt(Sv)}.`)]);
  // Aussagen
  const pos = f0 > 0 && Sv >= 0;
  const bank: { t: string; ok: boolean; msg: string }[] = [
    { t: `${nm} ist für alle x ≥ 0 positiv.`, ok: pos, msg: pos ? "Anfangswert und Schranke sind positiv, dazwischen bleibt f positiv." : "Der Anfangswert oder die Schranke ist nicht positiv." },
    { t: `${nm} erreicht die Schranke ${fmt(Sv)} nie.`, ok: true, msg: "e^(−kx) wird nie 0, also wird die Schranke nur angenähert." },
    { t: `${nm}(0) = ${fmt(f0)}.`, ok: true, msg: "Für x = 0 ist e^0 = 1." },
    { t: `${nm}(0) = ${fmt(Sv)}.`, ok: false, msg: "Für x = 0 ist die Potenz 1, nicht 0: Der Wert ist S plus c." },
    { t: `${nm} ist für x ≥ 0 streng monoton ${up ? "fallend" : "wachsend"}.`, ok: false, msg: `f ${up ? "wächst" : "fällt"} auf die Schranke zu.` },
    { t: `${nm} ist für x ≥ 0 streng monoton ${up ? "wachsend" : "fallend"}.`, ok: true, msg: `f ${up ? "wächst" : "fällt"} auf die Schranke zu.` },
    { t: `Für alle x gilt ${nm}(x) ${c > 0 ? ">" : "<"} ${fmt(Sv)}.`, ok: true, msg: `Der Abstand zur Schranke bleibt ${c > 0 ? "positiv" : "negativ"}.` },
    { t: `Für alle x gilt ${nm}(x) ${c > 0 ? "<" : ">"} ${fmt(Sv)}.`, ok: false, msg: `Der Abstand zur Schranke hat das Vorzeichen von c.` },
    { t: `Der Graph hat die Asymptote y = ${fmt(Sv)}.`, ok: true, msg: "Die Schranke ist die waagerechte Asymptote." },
    { t: `Für große x ist ${nm}(x) negativ.`, ok: Sv < 0, msg: Sv < 0 ? "Die Schranke ist negativ." : "Die Schranke ist nicht negativ." },
  ];
  const trues = shuffle(rng, bank.filter((b) => b.ok)), falses = shuffle(rng, bank.filter((b) => !b.ok));
  const nTrue = pick(rng, [1, 2, 2, 3]);
  const chosen = shuffle(rng, [...trues.slice(0, nTrue), ...falses.slice(0, 4 - nTrue)]);
  const right = chosen.map((b, i) => (b.ok ? i : -1)).filter((i) => i >= 0);
  const mc = chc(rng, chosen.map((b) => b.t), right, Object.fromEntries(chosen.map((b, i) => [i, { message: "Eine angekreuzte Aussage stimmt nicht.", why: b.msg, next: "Prüfe die Aussage mit f(0), der Schranke und dem Verlauf.", short: b.msg }])), { multiple: true, keep: true, missing: Object.fromEntries(chosen.map((b, i) => [i, { message: "Prüfe auch die Aussagen, die du nicht angekreuzt hast.", why: b.msg, next: "Setze x = 0 ein und denke an das Verhalten für große x.", short: b.msg }])) });
  const s3 = S("Welche Aussagen sind wahr?", [mathOf(tex), mc], `In $${tex}$: Prüfe die 4 Aussagen mit dem Startwert und der Schranke ${fmt(Sv)}.`, `Wahr: ${right.map((i) => `„${chosen[i].t}“`).join("; ")}`,
    chosen.map((b, i) => wl(`Aussage ${i + 1}`, `${b.ok ? "wahr" : "falsch"}: ${b.msg}`)));
  return { context: `l3-${up ? "auf" : "ab"}-${nTrue}`, steps: [s1, s2, s3] };
}
begrBlocks.push(blk("begrw-erkennen", (level, rng) => (level === 1 ? erkL1(rng) : level === 2 ? erkL2(rng) : erkL3(rng))));

// ===========================================================================
// 2. begrw-term-aufstellen

const unitT = (ctx: BCtx, v: number) => `${nTex(v)}\\,${ctx.unitTex}`;
const unitTx = (ctx: BCtx, v: number) => `${fmt(v)} ${ctx.unit}`;
const timeTx = (ctx: BCtx, v: number) => `${fmt(v)} ${ctx.t}`;
/** Größen in der Einheiten-Klammer kursiv: „(t in Stunden, h in cm)“ → „($t$ in Stunden, $h$ in cm)“; Fingerabdruck wie vorher */
const vars = (s: string) => s.replace(/\(([A-Za-z]) in ([^,()]+), ([A-Za-z]) in /, (_m, a: string, u: string, b: string) => `($${a}$ in ${u}, $${b}$ in `);
const vtext = (s: string): Content => (vars(s) === s ? text(s) : keyLike(text(vars(s)), text(s)));
const sentence = (ctx: BCtx, Sv: number, down: boolean) => (down && ctx.down ? ctx.down(Sv) : ctx.up(Sv)).replace(/:$/, ".");
const cm = (c: number) => `${c < 0 ? "+" : "-"}${nTex(Math.abs(c))}`;
const cmU = (ctx: BCtx, c: number) => `${c < 0 ? "+" : "-"}${unitT(ctx, Math.abs(c))}`;

function termL1(rng: Rng) {
  const ctx = pick(rng, BCTX);
  const q = pick(rng, [0.5, 0.6, 0.75, 0.8, 0.9]);
  const { Sv, f0 } = retry(() => { const SS = pick(rng, ctx.S), ff = pick(rng, ctx.start); return ff > 0 && ff < SS && dec2((SS - ff) * q) && (SS - ff) >= 10 ? { Sv: SS, f0: ff } : null; });
  const c = Sv - f0;
  const f1 = rnd(Sv - c * q, 4);
  ensure(near(Sv - c, f0) && near(f1, rnd(Sv - c * q, 4)), "Messwerte q-Form");
  const intro = [vtext(sentence(ctx, Sv, false)), text(`Die Schranke ist S = ${unitTx(ctx, Sv)}. Gemessen: ${ctx.fn}(0) = ${unitTx(ctx, f0)}, ${ctx.fn}(1) = ${unitTx(ctx, f1)}.`)];
  const s1 = S("Bestimme c im Modell f(t) = S − c · q^t.", [mathOf(`${ctx.fn}(t)=${nTex(Sv)}-c\\cdot q^{t}`), text("c = ", nn(c, [mis(f0, "c ist der Abstand zur Schranke: c = S − f(0).", "Zu Beginn ist q^0 = 1: Aus f(0) = S − c folgt c = S − f(0).", "Setze t = 0 ein und stelle nach c um.", 0, "c = S − f(0).")], { decimal: true, unit: ctx.unit }))],
    `In $${ctx.fn}(t) = ${nTex(Sv)} - c \\cdot q^t$: Was ergibt $q^0$?`, `$c=${nTex(c)}$`,
    [wl("Ansatz", "Zu Beginn gilt t = 0:", `${ctx.fn}(0)=${unitT(ctx, Sv)}-c\\cdot 1=${unitT(ctx, f0)}`), wl("Auflösen", "c ist der Abstand zur Schranke.", `c=${unitT(ctx, Sv)}-${unitT(ctx, f0)}=${unitT(ctx, c)}`)]);
  const s2 = withRetry(S("Bestimme q mit dem zweiten Messwert.", [mathOf(`${nTex(f1)}=${nTex(Sv)}-${nTex(c)}\\cdot q`), text("q = ", nn(q, [mis(f1 / c, "Stelle die Gleichung erst nach q um: Rest durch c.", "Aus f(1) = S − c·q folgt q = (S − f(1)) / c.", "Rechne S − f(1) und teile durch c.", 0, "Rest durch c."), mis(1 - q, "q ist der Faktor, mit dem der Rest abnimmt.", "Aus f(1) = S − c·q folgt q = (S − f(1)) / c; das ist nicht 1 − q.", "Rechne S − f(1) und teile durch c.", 0, "q = Rest : c.")], { decimal: true }))],
    `In $${nTex(f1)} = ${nTex(Sv)} - ${nTex(c)} \\cdot q$: Wie löst du nach $q$ auf?`, `$q=${nTex(q)}$`,
    [wl("Einsetzen", "t = 1 und f(1) einsetzen:", `${unitT(ctx, f1)}=${unitT(ctx, Sv)}-${unitT(ctx, c)}\\cdot q`), wl("Umstellen", "Nach q auflösen.", `q=\\frac{${unitT(ctx, Sv)}-${unitT(ctx, f1)}}{${unitT(ctx, c)}}=${nTex(q)}`)]),
    `Ziehe $${nTex(f1)}$ von $${nTex(Sv)}$ ab, das ergibt $${nTex(Sv - f1)}$. Durch welche Zahl teilst du dann?`);
  const good = `$${ctx.fn}(t)=${nTex(Sv)}-${nTex(c)}\\cdot ${nTex(q)}^{t}$`;
  const w1 = `$${ctx.fn}(t)=${nTex(Sv)}-${nTex(f0 === c ? c + 5 : f0)}\\cdot ${nTex(q)}^{t}$`;
  const w2 = `$${ctx.fn}(t)=${nTex(Sv)}+${nTex(c)}\\cdot ${nTex(q)}^{t}$`;
  const w3 = `$${ctx.fn}(t)=${nTex(c)}-${nTex(Sv)}\\cdot ${nTex(q)}^{t}$`;
  const mc = chc(rng, [good, w1, w2, w3], 0, {
    1: { message: "c ist nicht der Anfangswert, sondern der Abstand zur Schranke.", why: "c = S − f(0).", next: "Prüfe f(0) mit dem Term.", short: "c = S − f(0)." },
    2: { message: "Der Bestand liegt unter der Schranke: Es wird etwas abgezogen.", why: "Bei Wachstum zur Schranke steht ein Minus vor der Potenz.", next: "Setze t = 0 ein und prüfe f(0).", short: "Minus vor der Potenz." },
    3: { message: "S und c sind vertauscht.", why: "S steht allein, c vor der Potenz.", next: "Setze t = 0 ein und prüfe f(0).", short: "S allein, c vor der Potenz." },
  });
  const s3 = S("Welcher Term gehört zu den Messwerten?", [mc], `Welcher der 4 Terme ergibt bei t = 0 den Wert ${fmt(f0)} und bei t = 1 den Wert ${fmt(f1)}?`, `$${ctx.fn}(t)=${nTex(Sv)}-${nTex(c)}\\cdot ${nTex(q)}^{t}$`,
    [wl("Term", "Mit c und q:", `${ctx.fn}(t)=${unitT(ctx, Sv)}-${unitT(ctx, c)}\\cdot ${nTex(q)}^{t}`), wl("Probe", "Für t = 0 und t = 1 ergeben sich die Messwerte.", `${ctx.fn}(0)=${unitT(ctx, f0)},\\quad ${ctx.fn}(1)=${unitT(ctx, f1)}`)]);
  return { context: `l1-${ctx.key}`, intro, steps: [s1, s2, s3] };
}

/** f(t) = S − c·e^(−kt) aus f(0), f(t1) */
function termExpData(rng: Rng, ctx: BCtx, allowDown: boolean) {
  return retry(() => {
    const down = allowDown && !!ctx.down && rng() < 0.5;
    const SS = pick(rng, down ? [20, 22, 25] : ctx.S);
    const ff = down ? pick(rng, [70, 80, 85, 90, 95]) : pick(rng, ctx.start);
    if (!down && ff >= SS) return null;
    const c = SS - ff;
    const r = pick(rng, [1.25, 1.5, 2, 2.5, 3, 4, 5]);
    const rest = c / r;
    if (!dec2(rest * 10) || Math.abs(rest * 10 - Math.round(rest * 10)) > 1e-7) return null;
    const t1 = pick(rng, [2, 3, 5, 10, 12]);
    const f1 = rnd(SS - rest, 4);
    return { down, Sv: SS, f0: ff, c, r, t1, f1, rest };
  });
}

function termL2(rng: Rng, variant: "l2" | "l3a" | "l3b") {
  const ctx = variant === "l3b" ? BCTX[0] : pick(rng, BCTX);
  const d = termExpData(rng, ctx, variant === "l3b");
  if (variant === "l3b" && !d.down) return termL2(rng, variant);
  const { Sv, f0, c, r, t1, f1, down } = d;
  const kExact = div(lnC(r), C(t1));
  const kVal = Math.log(r) / t1;
  ensure(near(Sv - c * Math.exp(-kVal * t1), f1), "k aus f(t1)");
  const intro = [vtext(sentence(ctx, Sv, down)), text(`Gemessen: ${ctx.fn}(0) = ${unitTx(ctx, f0)}, nach ${timeTx(ctx, t1)}: ${ctx.fn}(${t1}) = ${unitTx(ctx, f1)}. Die Schranke ist S = ${unitTx(ctx, Sv)}.`), mathOf(`${ctx.fn}(t)=${nTex(Sv)}-c\\cdot e^{-k\\cdot t}`)];
  const s1 = S("Bestimme c.", [text("c = ", nn(c, [mis(f0, "c ist der Abstand zur Schranke: c = S − f(0).", "Für t = 0 ist e^0 = 1: Aus f(0) = S − c folgt c = S − f(0).", "Setze t = 0 ein.", 0, "c = S − f(0)."), ...(down ? [mis(-c, "Prüfe das Vorzeichen: Der Anfangswert liegt über der Schranke.", "c = S − f(0) ist negativ, wenn f(0) über der Schranke liegt.", "Rechne S − f(0).", 0, "Vorzeichen von c.")] : [])], { decimal: true, signed: true, unit: ctx.unit }))],
    `Bei t = 0 ist e^0 = 1. Aus ${fmt(f0)} = ${fmt(Sv)} − c: Wie rechnest du c aus?`, `$c=${nTex(c)}$`,
    [wl("Ansatz", "Zu Beginn gilt t = 0:", `${ctx.fn}(0)=${unitT(ctx, Sv)}-c\\cdot 1=${unitT(ctx, f0)}`), wl("Auflösen", "c ist der Abstand zur Schranke.", `c=${unitT(ctx, Sv)}-${unitT(ctx, f0)}=${unitT(ctx, c)}`)]);
  const mist2: TMis[] = [tm(lnIn(r), "Noch durch die Zeit teilen.", `Aus e^(−k·${t1}) = ${nTxt(1 / r)} folgt −k · ${t1} = ln(1/${fmt(r)}), also k = ln(${fmt(r)}) geteilt durch ${t1}.`, `Teile durch ${t1}.`, "Durch die Zeit teilen.", { tag: "nicht durch t geteilt", code: "begr.k-nicht-geteilt" }), tm(`-${kExact.inp}`, "k ist positiv: Das Vorzeichen stimmt nicht.", "Im Modell steht e^(−kt) mit positivem k; das Minus im Exponenten ist schon dabei.", "Prüfe das Vorzeichen: Der Rest wird kleiner, k ist positiv.", "k ist positiv.", { tag: "Vorzeichen", code: "begr.k-vorzeichen" })];
  const s2 = withRetry(S("Bestimme k exakt.", [mathOf(`${nTex(f1)}=${nTex(Sv)}${cm(c)}\\cdot e^{-k\\cdot ${t1}}`), text("k = ", T(kExact.inp, kC(["k"]), mist2))],
    `Stelle nach e^(−k·${t1}) um: Isoliere die Potenz, dann logarithmiere.`, `$k=${kExact.tex}\\,\\tfrac{1}{${ctx.tTex}}$`,
    [wl("Einsetzen", `t = ${t1} und f(${t1}) einsetzen:`, `${unitT(ctx, f1)}=${unitT(ctx, Sv)}${cmU(ctx, c)}\\cdot e^{-k\\cdot ${t1}\\,${ctx.tTex}}`), wl("Rest isolieren", "e hoch (…) allein.", `e^{-k\\cdot ${t1}\\,${ctx.tTex}}=\\frac{${nTex(Sv - f1)}\\,${ctx.unitTex}}{${nTex(c)}\\,${ctx.unitTex}}=${nTex(1 / r)}`), wl("Logarithmieren", "ln anwenden und nach k auflösen.", `k=\\frac{\\ln(${nTex(r)})}{${t1}\\,${ctx.tTex}}`)]),
    c > 0
      ? `Ziehe $${nTex(f1)}$ von $${nTex(Sv)}$ ab und teile durch $${nTex(c)}$, das ergibt $${nTex(1 / r)}$. Nach dem Logarithmieren steht $-${nTex(t1)}k=\\ln\\left(${nTex(1 / r)}\\right)$.`
      : `Ziehe $${nTex(Sv)}$ von $${nTex(f1)}$ ab und teile durch $${nTex(-c)}$, das ergibt $${nTex(1 / r)}$. Nach dem Logarithmieren steht $-${nTex(t1)}k=\\ln\\left(${nTex(1 / r)}\\right)$.`);
  const s3 = S("Berechne k.", [text("k ≈ ", nnR(kVal, 3, [mis(Math.log(r), "Noch durch die Zeit teilen.", "Der Logarithmus allein ist noch nicht k.", `Teile durch ${t1}.`, 0, "Durch die Zeit teilen.")], { decimal: true, unit: `1/${ctx.t}` }))],
    `In $${nTex(f1)} = ${nTex(Sv)} - c\\cdot e^{-k\\cdot ${t1}}$: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 3 Stellen.`, `$k\\approx ${nTex(rnd(kVal, 3))}\\,\\tfrac{1}{${ctx.tTex}}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `k=\\frac{\\ln(${nTex(r)})}{${t1}\\,${ctx.tTex}}`), wl("Näherung", "Gerundet auf drei Nachkommastellen.", `k\\approx ${nTex(rnd(kVal, 3))}\\,\\tfrac{1}{${ctx.tTex}}`)]);
  return { context: `${variant}-${ctx.key}${down ? "-ab" : ""}`, intro, steps: [s1, s2, s3] };
}

function termL3q(rng: Rng) {
  const ctx = pick(rng, BCTX);
  const { Sv, c } = retry(() => { const SS = pick(rng, ctx.S); const cc = pick(rng, [10, 15, 20, 25, 30, 40, 50, 60]); return cc < SS * 1.2 ? { Sv: SS, c: cc } : null; });
  const q = pick(rng, [0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9]);
  const kExact = neg0(lnC(q));
  const kVal = -Math.log(q);
  const intro = [vtext(sentence(ctx, Sv, false) + " Das Modell lautet:"), mathOf(`${ctx.fn}(t)=${nTex(Sv)}-${nTex(c)}\\cdot ${nTex(q)}^{t}`), text("Es soll in der Form S − c · e^(−kt) geschrieben werden.")];
  const s1 = S("Lies c ab.", [text("c = ", nn(c, [mis(Sv, "c ist der Faktor vor der Potenz, nicht die Schranke.", "Im Term S − c · q^t steht c vor der Potenz.", "Lies den Faktor vor q^t ab.", 0, "c steht vor der Potenz.")], { decimal: true, unit: ctx.unit }))],
    `Im Term $${nTex(Sv)} - c \\cdot ${nTex(q)}^t$: Welche Zahl steht vor der Potenz?`, `$c=${nTex(c)}$`, [wl("Term", "Im Term S − c · q^t steht c vor q^t.", `${ctx.fn}(t)=${nTex(Sv)}-${nTex(c)}\\cdot ${nTex(q)}^{t}`)]);
  const s2 = withRetry(S("Bestimme k exakt aus q.", [mathOf(`${nTex(q)}^{t}=e^{-k\\cdot t}`), text("k = ", T(kExact.inp, kC(["k"]), [tm(lnIn(q), "Prüfe das Vorzeichen: k ist positiv.", `q^t = e^(t · ln(q)), und ln(q) ist für q < 1 negativ; e^(−kt) verlangt k = −ln(q).`, "Vergleiche die Hochzahlen: −k = ln(q).", "k = −ln(q).", { tag: "Vorzeichen", code: "begr.k-vorzeichen" }), tm(nIn(q), "k ist der Logarithmus von q, nicht q selbst.", "Aus q = e^(−k) folgt −k = ln(q).", "Wende ln auf beide Seiten an.", "ln fehlt.", { tag: "ln fehlt", code: "elog.ln-fehlt" })]))],
    `In $${nTex(q)}^t = e^{-k\\cdot t}$: Wie lautet der Exponent von $e$, wenn du $${nTex(q)}$ als e-Potenz schreibst?`, `$k=-\\ln(${nTex(q)})$`,
    [wl("Umschreiben", "q hoch t ist e hoch (t · ln(q)).", `${nTex(q)}^{t}=e^{t\\cdot\\ln(${nTex(q)})}`), wl("Vergleich", "Vergleiche mit e hoch (−k · t).", `-k=\\ln(${nTex(q)})\\Rightarrow k=-\\ln(${nTex(q)})`)]),
    `Mit dem Taschenrechner: $\\ln(${nTex(q)}) \\approx ${nTex(rnd(Math.log(q), 4))}$. Das Vorzeichen drehst du noch um.`);
  const s3 = S("Berechne k.", [text("k ≈ ", nnR(kVal, 3, [mis(Math.log(q), "Das Vorzeichen: k ist positiv.", "ln(q) ist negativ, k = −ln(q) positiv.", "Setze das Minus vor ln(q).", 0, "Vorzeichen.")], { decimal: true, unit: `1/${ctx.t}` }))],
    `Tippe $${kExact.tex}$ ein und runde auf 3 Stellen.`, `$k\\approx ${nTex(rnd(kVal, 3))}\\,\\tfrac{1}{${ctx.tTex}}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `k=-\\ln(${nTex(q)})`), wl("Näherung", "Gerundet auf drei Nachkommastellen.", `k\\approx ${nTex(rnd(kVal, 3))}\\,\\tfrac{1}{${ctx.tTex}}`)]);
  return { context: `l3c-${ctx.key}`, intro, steps: [s1, s2, s3] };
}
const neg0 = (e: Ex): Ex => mul(C(-1), e);

begrBlocks.push(blk("begrw-term-aufstellen", (level, rng) => (level === 1 ? termL1(rng) : level === 2 ? termL2(rng, "l2") : (() => { const t = rng(); return t < 0.4 ? termL2(rng, "l3a") : t < 0.75 ? termL2(rng, "l3b") : termL3q(rng); })())));

// ===========================================================================
// 3. begrw-bestand-zeit

const upSentence = (ctx: BCtx, Sv: number, down: boolean) => (down && ctx.down ? ctx.down(Sv) : ctx.up(Sv));
const fracStr = (v: number): { tex: string; inp: string } => {
  if (Math.abs(v - Math.round(v)) < 1e-9 || dec2(v)) return { tex: nTex(v), inp: nIn(v) };
  for (let q = 2; q <= 60; q++) { const p = Math.round(v * q); if (Math.abs(p / q - v) < 1e-9) return { tex: `\\frac{${p}}{${q}}`, inp: `${p}/${q}` }; }
  return { tex: nTex(v), inp: nIn(v) };
};

interface Bm { ctx: BCtx; Sv: number; f0: number; c: number; k: number; down: boolean }
function pickModel(rng: Rng, o: { down?: boolean; ks?: number[]; ctxs?: BCtx[] } = {}): Bm {
  return retry(() => {
    const ctx = pick(rng, o.ctxs ?? BCTX);
    const down = !!o.down && !!ctx.down;
    const Sv = pick(rng, down ? [20, 22, 25] : ctx.S);
    const f0 = down ? pick(rng, [70, 80, 90]) : pick(rng, ctx.start);
    if (!down && f0 >= Sv) return null;
    return { ctx, Sv, f0, c: Sv - f0, k: pick(rng, o.ks ?? [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]), down };
  });
}

function bestandL1(rng: Rng) {
  const m = pickModel(rng, { ks: [0.1, 0.2, 0.25, 0.5], down: coin(rng, 0.2) });
  const { ctx, Sv, c, k } = m;
  const mm = pick(rng, [1, 2, 3]);
  const t0 = mm / k;
  const val = bAt(Sv, c, k, t0);
  const fe = `${ctx.fn}(t)=${bExp(Sv, c, k).tex}`;
  const exact = add(C(Sv), mul(C(-c), eConstR(-mm)));
  // Auffangbecken: Wasserspiegel zu Beginn (h(0), maßstäblich zur Grenze, ohne Zahl), Höhenmarke der Grenze S (steht im Funktionsterm)
  const bild: Content[] = ctx.key === "becken" ? [keyless(tank({ ...(bAt(Sv, c, k, 0) > 0 ? { levelLabel: "h(0)", level: Math.min(0.97, Math.max(0.1, (0.85 * bAt(Sv, c, k, 0)) / Sv)) } : { level: 0.02 }), limit: `Grenze ${fmt(Sv)} cm`, limitAt: 0.85 }))] : [];
  const intro = [vtext(upSentence(ctx, Sv, m.down)), ...bild, mathOf(fe)];
  const s1 = withRetry(S(`Berechne ${ctx.fn}(${t0}) exakt.`, [text(`${ctx.fn}(${fmt(t0)}) = `, T(exact.inp, kC(["t"]), [
    tm(add(C(Sv), mul(C(-c), eConstR(-t0))).inp, "Im Exponenten steht −k · t, nicht nur −t.", `Die Hochzahl ist −${fmt(k)} · ${fmt(t0)}.`, "Rechne zuerst die Hochzahl aus.", "Hochzahl −k · t.", { tag: "Hochzahl falsch", code: "begr.hochzahl" }),
    tm(add(C(Sv), mul(C(c), eConstR(-mm))).inp, "Prüfe das Vorzeichen vor dem e-Term.", "Der Term lautet S − c · e^(−kt), mit dem Vorzeichen aus dem Funktionsterm.", "Setze t in den Term ein, ohne die Vorzeichen zu ändern.", "Vorzeichen vor dem e-Term.", { tag: "Vorzeichen", code: "begr.vorzeichen" }),
  ]))],
    `In $${fe}$: Setze $t = ${nTex(t0)}$ ein. Welche Zahl steht dann im Exponenten?`, `$${ctx.fn}(${nTex(t0)})=${exact.tex}$`,
    [wl("Einsetzen", `t = ${fmt(t0)} ${ctx.t} in den Term einsetzen.`, `${ctx.fn}(${nTex(t0)})=${unitT(ctx, Sv)}${c < 0 ? "+" : "-"}${unitT(ctx, Math.abs(c))}\\cdot e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot ${nTex(t0)}\\,${ctx.tTex}}`), wl("Hochzahl", `Die Einheiten kürzen sich: −${fmt(k)} · ${fmt(t0)} ist eine reine Zahl.`, `-${nTex(k)}\\cdot ${nTex(t0)}=-${mm}`), wl("Exakter Wert", `e hoch −${fmt(mm)} bleibt stehen.`, `${ctx.fn}(${nTex(t0)})=${exact.tex}\\,${ctx.unitTex}`)]),
    `Die Hochzahl ist $-${nTex(k)} \\cdot ${nTex(t0)} = -${nTex(mm)}$. Setze das in $${ctx.fn}$ ein.`);
  const s2 = S("Berechne den Wert.", [text(`${ctx.fn}(${fmt(t0)}) ≈ `, nnR(val, 1, [mis(Sv - c, "Der e-Term darf nicht ganz wegfallen.", "Für t = " + fmt(t0) + " ist e^(−" + mm + ") ungleich 0.", `Berechne e hoch −${fmt(mm)}.`, 0, `e^(−${fmt(mm)}) ist nicht 0.`)], { decimal: true, unit: ctx.unit }))],
    `In $${fe}$ mit $t = ${nTex(t0)}$: Welchen Wert hat $e^{-${nTex(mm)}}$?`, `$${ctx.fn}(${nTex(t0)})\\approx ${nTex(rnd(val, 1))}\\,${ctx.unitTex}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `${ctx.fn}(${nTex(t0)})=${exact.tex}\\,${ctx.unitTex}`), wl("Näherung", "Gerundet auf eine Nachkommastelle.", `${ctx.fn}(${nTex(t0)})\\approx ${nTex(rnd(val, 1))}\\,${ctx.unitTex}`)]);
  return { context: `l1-${ctx.key}`, intro, steps: [s1, s2] };
}
function eConstR(r: number): Ex { return mul(C(1), eC(r)); }
import { eConst as eC } from "./util-k12-k2b";

function zielZeit(rng: Rng, level: 2 | 3) {
  return retry(() => {
    const m = pickModel(rng, { down: level === 2 && coin(rng, 0.25) });
    const { Sv, f0, c, k } = m;
    let Z: number, rho: number;
    if (level === 2) {
      Z = m.down ? Sv + Math.round(((f0 - Sv) * pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6])) / 1) : Math.round(f0 + (Sv - f0) * pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]));
      if (!Number.isInteger(Z)) return null;
      const rest = Sv - Z;
      if (rest === 0 || Math.sign(c / rest) <= 0) return null;
      rho = c / rest;
      if (!dec2(rho) || rho <= 1) return null;
      return { m, Z, rho, t: Math.log(rho) / k, p: 0 };
    }
    const p = pick(rng, [0.95, 0.9]);
    Z = p * Sv;
    if (!Number.isInteger(Z) || m.down) return null;
    rho = c / ((1 - p) * Sv);
    if (!dec2(rho) || rho <= 1) return null;
    return { m, Z, rho, t: Math.log(rho) / k, p };
  });
}

function bestandL23(level: 2 | 3, rng: Rng) {
  const { m, Z, rho, t, p } = zielZeit(rng, level);
  const { ctx, Sv, c, k, down } = m;
  const fe = `${ctx.fn}(t)=${bExp(Sv, c, k).tex}`;
  const q = level === 2 ? (down ? `Wann beträgt ${ctx.what === "Temperatur des Getränks" ? "die Temperatur" : "der Wert"} ${fmt(Z)} ${ctx.unit}?` : `Wann beträgt ${ctx.what === "Füllstand" ? "der Füllstand" : ctx.what === "Fischbestand" ? "der Bestand" : ctx.what === "Wortschatz" ? "der Wortschatz" : ctx.what === "Pflanzenhöhe" ? "die Höhe" : "die Temperatur"} ${fmt(Z)} ${ctx.unit}?`) : `Wann sind ${fmt(p * 100)} % der Schranke erreicht?`;
  const intro = [vtext(upSentence(ctx, Sv, down)), mathOf(fe), text(q)];
  const rest = Sv - Z;
  ensure(near(bAt(Sv, c, k, t), Z), "Zeitpunkt für den Zielwert");
  const rhoE = fracStr(rho);
  const tExInp = `${nIn(1 / k)}ln(${rhoE.inp})`;
  const invTex = (() => { const f = fracStr(1 / rho).tex; return /\d{5,}/.test(f.replace(/\{,\}/g, "")) ? "" : f; })();
  const wlU = [wl("Zielwert", `Der Zielwert ist ${fmt(Z)} ${ctx.unit}.`, `${ctx.fn}(t)=${unitT(ctx, Z)}`), wl("Gleichung", "Funktionsterm gleich dem Zielwert setzen.", `${unitT(ctx, Z)}=${unitT(ctx, Sv)}${c < 0 ? "+" : "-"}${unitT(ctx, Math.abs(c))}\\cdot e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}`)];
  const s1 = level === 2
    ? S("Berechne den Restbestand S − Zielwert.", [mathOf(`${nTex(Z)}=${nTex(Sv)}${c < 0 ? "+" : "-"}${nTex(Math.abs(c))}\\cdot e^{-${nTex(k)}t}`), text("S − Zielwert = ", nn(rest, [mis(Z, "Gesucht ist der Abstand zur Schranke: S minus Zielwert.", "Der Restbestand ist S − Z.", "Rechne S minus Zielwert.", 0, "S − Z.")], { decimal: true, signed: true, unit: ctx.unit }))],
      `In $${nTex(Z)} = ${nTex(Sv)} ${c < 0 ? "+" : "-"} ${nTex(Math.abs(c))} \\cdot e^{-${nTex(k)}t}$: Welcher Rest bleibt nach dem Umstellen?`, `$S-Z=${nTex(rest)}$`, [...wlU, wl("Restbestand", "Umstellen: Der Rest ist c mal e hoch (−kt).", `${nTex(rest)}\\,${ctx.unitTex}=${nTex(c)}\\,${ctx.unitTex}\\cdot e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}`)])
    : S(`Berechne den Zielwert ${fmt(p * 100)} % von S.`, [text(`${fmt(p * 100)} % von ${fmt(Sv)} ${ctx.unit} = `, nn(Z, [mis(rest, "Gesucht sind " + fmt(p * 100) + " % der Schranke, nicht der Rest.", "Der Zielwert ist p mal S.", "Rechne p mal S.", 0, "p · S.")], { decimal: true, unit: ctx.unit }))],
      `Wie viel sind ${fmt(p * 100)} % von ${fmt(Sv)} ${ctx.unit}?`, `$${nTex(Z)}\\,${ctx.unitTex}$`, [wl("Zielwert", `${fmt(p * 100)} % der Schranke.`, `${nTex(p)}\\cdot ${unitT(ctx, Sv)}=${unitT(ctx, Z)}`), wl("Rest", "Zum Ziel fehlt noch:", `${unitT(ctx, Sv)}-${unitT(ctx, Z)}=${unitT(ctx, rest)}`)]);
  const m2: TMis[] = [tm(lnIn(rho), "Noch durch k teilen.", "Aus e^(−kt) = 1/ρ folgt −kt = ln(1/ρ); dann durch k teilen.", "Teile durch k.", "Durch k teilen.", { tag: "nicht durch k geteilt", code: "begr.t-nicht-geteilt" }), tm(`-${tExInp}`, "Die Zeit ist positiv: Prüfe das Vorzeichen.", "Aus e^(−kt) = 1/ρ folgt t = ln(ρ)/k mit ρ > 1.", "Setze ein Minus vor den Logarithmus, wenn du ln(1/ρ) verwendest, und kürze es weg.", "t ist positiv.", { tag: "Vorzeichen", code: "begr.t-vorzeichen" })];
  const s2 = withRetry(S("Löse nach t. Gib die Zeit exakt an.", [mathOf(`${nTex(rest)}=${nTex(c)}\\cdot e^{-${nTex(k)}t}`), text("t = ", T(tExInp, kC(["t"]), m2))],
    `In $${nTex(rest)} = ${nTex(c)} \\cdot e^{-${nTex(k)}t}$: Nach dem Teilen durch ${fmt(c)} und dem Logarithmieren, was fehlt noch?`, `$t=\\frac{\\ln(${rhoE.tex})}{${nTex(k)}}$`,
    [wl("Isolieren", `Teile durch ${fmt(c)} ${ctx.unit}.`, `e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}=\\frac{${nTex(rest)}}{${nTex(c)}}${invTex === "" || invTex === `\\frac{${nTex(rest)}}{${nTex(c)}}` ? "" : `=${invTex}`}`), wl("Logarithmieren", "ln anwenden und nach t auflösen.", `t=\\frac{\\ln(${rhoE.tex})}{${nTex(k)}}\\,${ctx.tTex}`)]),
    `Teile ${nTex(rest)} durch ${nTex(c)}: Das ergibt $${fracStr(rest / c).tex}$. Nach dem Logarithmieren steht $-${nTex(k)}t=\\ln\\left(${fracStr(rest / c).tex}\\right)$.`);
  const s3 = S("Berechne t.", [text("t ≈ ", nnR(t, 2, [mis(Math.log(rho), "Noch durch k teilen.", "Der Logarithmus allein ist noch nicht die Zeit.", "Teile durch k.", 0, "Durch k teilen.")], { decimal: true, unit: ctx.t }))],
    level === 2 ? `Für den Zielwert ${fmt(Z)} ${ctx.unit}: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 2 Stellen.` : `Für ${fmt(p * 100)} % von ${fmt(Sv)} ${ctx.unit}: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 2 Stellen.`, `$t\\approx ${nTex(rnd(t, 2))}\\,${ctx.tTex}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `t=\\frac{\\ln(${rhoE.tex})}{${nTex(k)}}\\,${ctx.tTex}`), wl("Näherung", `Gerundet auf Hundertstel in ${ctx.tLong}.`, `t\\approx ${nTex(rnd(t, 2))}\\,${ctx.tTex}`)]);
  return { context: `l${level}-${ctx.key}${down ? "-ab" : ""}`, intro, steps: [s1, s2, s3] };
}
begrBlocks.push(blk("begrw-bestand-zeit", (level, rng) => (level === 1 ? bestandL1(rng) : bestandL23(level as 2 | 3, rng))));

// ===========================================================================
// 4. begrw-geschwindigkeit

const rate = (ctx: BCtx) => `${ctx.unit}/${ctx.t}`;
const rateTex = (ctx: BCtx) => `\\tfrac{${ctx.unitTex}}{${ctx.tTex}}`;

function geschwL1(rng: Rng) {
  const m = pickModel(rng, { ks: [0.1, 0.2, 0.25, 0.5], down: coin(rng, 0.25) });
  const { ctx, Sv, c, k, down } = m;
  const kc = rnd(k * c, 4);
  const fe = `${ctx.fn}(t)=${bExp(Sv, c, k).tex}`;
  const d1 = mul(C(kc), ee(-k, "t"));
  const t0 = pick(rng, [2, 5, 10]);
  const v0 = kc * Math.exp(-k * t0);
  assertDeriv(bExp(Sv, c, k), d1, "Wachstumsgeschwindigkeit");
  const intro = [vtext(upSentence(ctx, Sv, down)), mathOf(fe)];
  const s1 = withRetry(S(`Bilde die Ableitung ${ctx.fn}′.`, [text(`${ctx.fn}′(t) = `, T(d1.inp, kV(["t"]), [
    tm(mul(C(-kc), ee(-k, "t")).inp, c > 0 ? "Beim Ableiten von −c · e^(−kt) heben sich die zwei Minuszeichen auf." : "Prüfe das Vorzeichen: Der Bestand nimmt ab, die Ableitung ist negativ.", c > 0 ? "−c · (−k) = +c·k: Das Minus vor c und das Minus der inneren Ableitung ergeben Plus." : "Hier ist c negativ: c · k ist negativ.", "Multipliziere die Vorzeichen der Faktoren: −c, innere Ableitung −k.", "Vorzeichen.", { tag: "Vorzeichen", code: "begr.ableitung-vorzeichen" }),
    tm(mul(C(c), ee(-k, "t")).inp, "Der Faktor k aus der Hochzahl fehlt.", "Die innere Ableitung von −kt ist −k: Dieser Faktor gehört dazu.", "Kettenregel: Ableitung der Hochzahl mal e hoch (−kt).", "Faktor k fehlt.", { tag: "innere Ableitung fehlt", code: "kette.innere" }),
  ]))],
    `In $${fe}$: Welcher Faktor kommt beim Ableiten aus dem Exponenten $-${nTex(k)}t$ nach vorn?`, `$${ctx.fn}'(t)=${d1.tex}$`,
    [wl("Term", "Der konstante Summand S fällt weg.", `${ctx.fn}(t)=${bExp(Sv, c, k).tex}`), wl("Kettenregel", "Ableitung der Hochzahl mal e hoch (…).", `${ctx.fn}'(t)=${nTex(-c)}\\cdot (${nTex(-k)})\\cdot e^{-${nTex(k)}t}=${d1.tex}\\,\\tfrac{${ctx.unitTex}}{${ctx.tTex}}`)]),
    `Multipliziere die Faktoren: $${nTex(-c)}$ mal $${nTex(-k)}$ ergibt $${nTex(kc)}$. Jetzt fehlt noch der e-Faktor.`);
  const s2 = S(`Berechne die Geschwindigkeit nach ${fmt(t0)} ${ctx.t}.`, [text(`${ctx.fn}′(${fmt(t0)}) ≈ `, nnR(v0, 2, [mis(kc, "Setze t ein: Die Potenz wird nicht 1.", "e^(−k·t) ist für t > 0 kleiner als 1.", "Berechne e hoch (−k·t).", 0, "e^(−kt) einsetzen.")], { decimal: true, signed: true, unit: rate(ctx) }))],
    `Setze $t = ${nTex(t0)}$ in die Ableitung ein: Was ergibt $e^{-${nTex(k)}\\cdot ${nTex(t0)}}$?`, `$${ctx.fn}'(${nTex(t0)})\\approx ${nTex(rnd(v0, 2))}\\,${rateTex(ctx)}$`,
    [wl("Einsetzen", `t = ${fmt(t0)} ${ctx.t} in die Ableitung einsetzen.`, `${ctx.fn}'(${nTex(t0)})=${nTex(kc)}\\,${rateTex(ctx)}\\cdot e^{-${nTex(k)}\\cdot ${nTex(t0)}}`), wl("Näherung", "Gerundet auf Hundertstel.", `${ctx.fn}'(${nTex(t0)})\\approx ${nTex(rnd(v0, 2))}\\,${rateTex(ctx)}`)]);
  return { context: `l1-${ctx.key}${down ? "-ab" : ""}`, intro, steps: [s1, s2] };
}

function geschwL2(rng: Rng) {
  const { m, rho, v, t } = retry(() => {
    const mm = pickModel(rng, { ks: [0.1, 0.2, 0.25, 0.3, 0.4, 0.5] });
    const kc = rnd(mm.k * mm.c, 4);
    const rr = pick(rng, [2, 4, 5, 8, 10, 12, 15, 18, 20]);
    const vv = kc / rr;
    const tt = Math.log(rr) / mm.k;
    return dec2(vv) && vv >= 0.1 && tt >= 1 && tt <= 60 ? { m: mm, rho: rr, v: vv, t: tt } : null;
  });
  const { ctx, Sv, c, k } = m;
  const kc = rnd(k * c, 4);
  ensure(near(rnd(k * c, 4) * Math.exp(-k * t), v, 1e-9), "Geschwindigkeit L2");
  const fe = `${ctx.fn}(t)=${bExp(Sv, c, k).tex}`;
  const intro = [vtext(upSentence(ctx, Sv, false)), mathOf(fe), text(`Wann beträgt die Wachstumsgeschwindigkeit ${fmt(v)} ${rate(ctx)}?`)];
  const s1 = S("Setze die Ableitung gleich der Geschwindigkeit und isoliere e hoch (−kt).", [mathOf(`${nTex(kc)}\\cdot e^{-${nTex(k)}t}=${nTex(v)}`), mathGap(`e^{-${nTex(k)}t}=\\slot{0}`, T(`1/${rho}`, kC(["t"]), [tm(nIn(v), "Teile durch den Faktor vor e.", `Auf beiden Seiten durch ${fmt(kc)} teilen.`, "Isoliere e hoch (−kt).", "Erst durch den Faktor teilen.", { tag: "nicht geteilt", code: "begr.nicht-geteilt" }), tm(`${rho}`, "Der Kehrwert: e^(−kt) ist kleiner als 1.", "e^(−kt) = v / (k·c) und v ist kleiner als k·c.", "Teile die Geschwindigkeit durch k·c, nicht umgekehrt.", "Zähler und Nenner vertauscht.", { tag: "Kehrwert", code: "begr.kehrwert" })]))],
    `In $${nTex(kc)} \\cdot e^{-${nTex(k)}t} = ${nTex(v)}$: Durch welche Zahl teilst du beide Seiten?`, `$e^{-${nTex(k)}t}=\\frac{1}{${rho}}$`,
    [wl("Ableitung", "Die Ableitung ist k · c · e^(−kt).", `${ctx.fn}'(t)=${nTex(kc)}\\,${rateTex(ctx)}\\cdot e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}`), wl("Gleichung", "Gleich der gegebenen Geschwindigkeit setzen und teilen.", `e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}=\\frac{${nTex(v)}}{${nTex(kc)}}=\\frac{1}{${rho}}`)]);
  const tExInp = `${nIn(1 / k)}ln(${rho})`;
  const s2 = withRetry(S("Löse nach t. Gib die Zeit exakt an.", [mathOf(`e^{-${nTex(k)}t}=\\frac{1}{${rho}}`), text("t = ", T(tExInp, kC(["t"]), [tm(`ln(${rho})`, "Noch durch k teilen.", "Aus −kt = ln(1/ρ) folgt t = ln(ρ)/k.", "Teile durch k.", "Durch k teilen.", { tag: "nicht durch k geteilt", code: "begr.t-nicht-geteilt" }), tm(`-${tExInp}`, "Die Zeit ist positiv: Prüfe das Vorzeichen.", "ln(1/ρ) = −ln(ρ); das Minus kürzt sich mit dem Minus vor kt.", "Wende ln an und kürze die Minuszeichen.", "t ist positiv.", { tag: "Vorzeichen", code: "begr.t-vorzeichen" })]))],
    `In $e^{-${nTex(k)}t} = \\frac{1}{${rho}}$: Wie holst du $t$ aus der Hochzahl?`, `$t=\\frac{\\ln(${rho})}{${nTex(k)}}$`,
    [wl("Logarithmieren", "ln hebt e hoch (…) auf.", `-${nTex(k)}t=\\ln\\frac{1}{${rho}}=-\\ln(${rho})`), wl("Auflösen", "Durch k teilen.", `t=\\frac{\\ln(${rho})}{${nTex(k)}}\\,${ctx.tTex}`)]),
    `Nach dem Logarithmieren steht $-${nTex(k)}t = -\\ln(${nTex(rho)})$. Kürze die Minuszeichen und teile durch $${nTex(k)}$.`);
  const s3 = S("Berechne t.", [text("t ≈ ", nnR(t, 2, [mis(Math.log(rho), "Noch durch k teilen.", "Der Logarithmus allein ist noch nicht die Zeit.", "Teile durch k.", 0, "Durch k teilen.")], { decimal: true, unit: ctx.t }))],
    `Für die Geschwindigkeit ${fmt(v)} ${rate(ctx)}: Tippe den exakten Wert aus dem vorigen Schritt ein und runde auf 2 Stellen.`, `$t\\approx ${nTex(rnd(t, 2))}\\,${ctx.tTex}$`,
    [wl("Exakter Wert", "Aus dem vorigen Schritt:", `t=\\frac{\\ln(${rho})}{${nTex(k)}}\\,${ctx.tTex}`), wl("Näherung", `Gerundet auf Hundertstel in ${ctx.tLong}.`, `t\\approx ${nTex(rnd(t, 2))}\\,${ctx.tTex}`)]);
  return { context: `l2-${ctx.key}`, intro, steps: [s1, s2, s3] };
}

const SPEED_Q: { q: string; opts: string[]; ans: number; why: string }[] = [
  { q: "Wann ist die Wachstumsgeschwindigkeit am größten?", opts: ["gleich zu Beginn, also bei t = 0", "genau nach der Halbwertszeit", "kurz vor dem Erreichen der Schranke", "zu keinem bestimmten Zeitpunkt"], ans: 0, why: "Je weiter der Bestand von der Schranke entfernt ist, desto größer ist die Geschwindigkeit: am größten zu Beginn." },
  { q: "Wie verhält sich die Geschwindigkeit für große t?", opts: ["Sie nähert sich mit der Zeit dem Wert 0.", "Sie wächst weiter über alle Grenzen.", "Sie bleibt von jetzt an dauerhaft konstant.", "Sie wird irgendwann sogar negativ."], ans: 0, why: "Der Abstand zur Schranke wird immer kleiner, also auch die Geschwindigkeit." },
  { q: "Was passiert mit der Geschwindigkeit, wenn der Bestand näher an die Schranke kommt?", opts: ["Sie wird kleiner.", "Sie wird größer.", "Sie bleibt gleich groß.", "Sie wechselt das Vorzeichen."], ans: 0, why: "Die Geschwindigkeit ist proportional zum Abstand von der Schranke." },
  { q: "Wird die Geschwindigkeit irgendwann negativ?", opts: ["Nein, sie bleibt positiv, wird aber beliebig klein.", "Ja, sobald der Bestand die Schranke überschritten hat.", "Ja, nach etwa der Halbwertszeit des Wachstums.", "Nein, sie bleibt immer genauso groß wie am Anfang."], ans: 0, why: "Der Bestand erreicht die Schranke nie; die Geschwindigkeit bleibt positiv." },
];

function geschwL3(rng: Rng) {
  const m = pickModel(rng, { ks: [0.1, 0.2, 0.25, 0.5] });
  const { ctx, Sv, k } = m;
  const hStar = retry(() => { const h = Math.round(Sv * pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7])); return h > m.f0 && h < Sv && dec2(k * (Sv - h)) ? h : null; });
  const v = rnd(k * (Sv - hStar), 4);
  const tHalf = Math.log(2) / k;
  const intro = [text(upSentence(ctx, Sv, false).replace(/\(t in[^)]*\):?/, "").trim().replace(/[:,]$/, "") + ". Seine Änderungsrate hängt vom Abstand zur Schranke ab:"), mathOf(`${ctx.fn}'(t)=${nTex(k)}\\cdot\\bigl(${nTex(Sv)}-${ctx.fn}(t)\\bigr)`), text(`Einheiten: t in ${ctx.tLong}, ${ctx.fn} in ${ctx.unitIn ?? ctx.unit}.`)];
  const s1 = withRetry(S(`Berechne die Geschwindigkeit bei ${ctx.fn} = ${fmt(hStar)} ${ctx.unit}.`, [text(`${ctx.fn}′ = `, nn(v, [mis(k * hStar, `Setze den Bestand in (S − ${ctx.fn}) ein.`, "In der Formel steht der Abstand zur Schranke.", `Rechne ${fmt(Sv)} − ${fmt(hStar)} und multipliziere mit k.`, 0, "S − h.")], { decimal: true, unit: rate(ctx) }))],
    `Bei ${ctx.fn} = ${fmt(hStar)} ${ctx.unit}: Wie groß ist der Abstand ${fmt(Sv)} − ${fmt(hStar)}?`, `$${ctx.fn}'=${nTex(v)}\\,${rateTex(ctx)}$`,
    [wl("Einsetzen", "Bestand in die Formel einsetzen.", `${ctx.fn}'=${nTex(k)}\\,\\tfrac{1}{${ctx.tTex}}\\cdot\\left(${unitT(ctx, Sv)}-${unitT(ctx, hStar)}\\right)`), wl("Ergebnis", "Abstand mal k.", `${ctx.fn}'=${nTex(v)}\\,${rateTex(ctx)}`)]),
    `Der Abstand ist $${nTex(Sv)} - ${nTex(hStar)} = ${nTex(Sv - hStar)}$. Multipliziere ihn mit dem Faktor $${nTex(k)}$ vor der Klammer.`);
  const s2 = withRetry(S("Nach welcher Zeit ab jetzt hat sich die Geschwindigkeit halbiert?", [text("t ≈ ", nnR(tHalf, 2, [mis(Math.log(2), "Noch durch k teilen.", "Halbe Geschwindigkeit bedeutet halber Abstand: e^(−k·t) = 1/2, also t = ln(2) / k.", "Teile ln(2) durch k.", 0, "Durch k teilen.")], { decimal: true, unit: ctx.t }))],
    `Beim halben Abstand zur Schranke ${fmt(Sv)}: Welche Gleichung für $e^{-kt}$ folgt?`, `$t=\\frac{\\ln(2)}{${nTex(k)}}\\approx ${nTex(rnd(tHalf, 2))}\\,${ctx.tTex}$`,
    [wl("Ansatz", "Der Abstand zur Schranke nimmt mit e^(−kt) ab.", `e^{-${nTex(k)}\\,\\frac{1}{${ctx.tTex}}\\cdot t}=\\frac{1}{2}`), wl("Auflösen", "ln anwenden und durch k teilen.", `t=\\frac{\\ln(2)}{${nTex(k)}}\\,${ctx.tTex}\\approx ${nTex(rnd(tHalf, 2))}\\,${ctx.tTex}`)]),
    `Halber Abstand heißt $e^{-${nTex(k)}t}=\\frac{1}{2}$. Nach dem Logarithmieren steht $-${nTex(k)}t=-\\ln(2)$.`);
  const qs = pick(rng, SPEED_Q);
  const mc = chc(rng, qs.opts, qs.ans, Object.fromEntries(qs.opts.map((_, i) => [i, { message: "Prüfe mit der Formel: Die Geschwindigkeit ist k mal der Abstand zur Schranke.", why: qs.why, next: "Denke an den Abstand zur Schranke.", short: qs.why }])));
  const s3 = S(qs.q, [mc], `In $${ctx.fn}'(t) = ${nTex(k)} \\cdot (${nTex(Sv)} - ${ctx.fn}(t))$: Was passiert mit der Geschwindigkeit nahe ${fmt(Sv)}?`, qs.opts[qs.ans], [wl("Formel", "Die Geschwindigkeit hängt vom Abstand ab.", `${ctx.fn}'=${nTex(k)}\\cdot(S-${ctx.fn})`), wl("Folgerung", qs.why)]);
  return { context: `l3-${ctx.key}`, intro, steps: [s1, s2, s3] };
}
begrBlocks.push(blk("begrw-geschwindigkeit", (level, rng) => (level === 1 ? geschwL1(rng) : level === 2 ? geschwL2(rng) : geschwL3(rng))));
