// Jahrgang 12/13 · Kapitel 3.5 (Agent B), Teil 1: flinhalt-orient-gesamt, flinhalt-ausdruecke, flinhalt-achse-intervall, flinhalt-achse-nullstellen.
// Funktionen werden rückwärts aus ganzzahligen Nullstellen gebaut (fromRoots), alle Integrale exakt (defInt/partsAtRoots), Bilder mit coord.areas.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, coord, fromRoots, fxFn, fxInp, fxPoly, fxTex, mcq, mcqMulti, mk, mn, pick, retry, sample, shuffle, step, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, mathLine } from "./util-k12-k2a";
import { areaName, areasFor, windowForArea } from "./util-k12-k3a";
import { absExact, bq, defInt, evalAt, iFx, mkR, partsAtRoots, rInp, rTex, rv, sumSigned, toR, type DefInt, type Exact, type IntPart } from "./util-k12-k3";
import { K_POT, antiField, fracStyle, intName, tf, workedAnti, type Keys } from "./util-k12-k3b";
import { exField } from "./util-k12-k3b-b";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;
const KEYS_A: Keys = { powers: true, fraction: true };

const nice = (v: number): boolean => { for (let q = 1; q <= 24; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9) return true; return false; };
const coefsNice = (f: Fx): boolean => f.every((t) => nice(t.c) && t.m.every((a) => nice(a)));
/** Koeffizienten von f und (soweit integrierbar) der Stammfunktion sind Brüche mit Nenner ≤ 24 */
export const niceFx = (f: Fx): boolean => { if (!coefsNice(f)) return false; try { return coefsNice(iFx(f, { ln: true })); } catch { return true; } };
/** Polynom a·(x − r1)(x − r2)… als Fx */
export const polyFromRoots = (roots: number[], a = 1): Fx => fxPoly(fromRoots(roots, a));
const mathNum = (v: number): string => String(v);
const bracket = (u: number, v: number): string => `[${u};\\ ${v}]`.replace(/-/g, "-");
/** Text „[−1; 3]“ (Fließtext) */
export const ivText = (u: number, v: number): string => `[${mn(String(u))}; ${mn(String(v))}]`;

/** Bild mit f, optional weiteren Graphen, und Flächen */
/** größter Betrag der Funktion auf [a; b] (abgetastet) */
export const maxAbs = (f: Fx, a: number, b: number): number => { let m = 0; for (let i = 0; i <= 80; i++) m = Math.max(m, Math.abs(fxVal(f, a + ((b - a) * i) / 80))); return m; };
export function areaPic(fns: { f: Fx; label?: string; color?: "accent" | "coral" | "muted"; domain?: [number, number] }[], from: number, to: number, areas: ReturnType<typeof areasFor>[], roots: number[] = [], extraX: number[] = []): Content {
  const val = (g: { f: Fx; domain?: [number, number] }) => (x: number): number => (g.domain && (x < g.domain[0] - 1e-9 || x > g.domain[1] + 1e-9) ? NaN : fxFnVal(g.f, x));
  const win = windowForArea({ fns: fns.map(val), from: Math.min(from, ...extraX), to: Math.max(to, ...extraX), roots, cap: 14, points: fns.flatMap((g) => [from, to].filter((x) => !g.domain || (x >= g.domain[0] && x <= g.domain[1])).map((x) => [x, fxFnVal(g.f, x)] as [number, number])) });
  return coord(win, { graphs: fns.map((g) => ({ fn: fxFn(g.f), ...(g.label ? { label: g.label } : {}), ...(g.color ? { color: g.color } : {}), ...(g.domain ? { domain: g.domain } : {}) })), areas });
}
import { fxVal } from "./util-k12-k2";
const fxFnVal = (f: Fx, x: number): number => fxVal(f, x);

// ---------------------------------------------------------------------------
// Ausdrücke: Summe von Teilintegralen mit Vorzeichen
interface PieceSpec { u: number; v: number; sign: 1 | -1 }
const pieceTex = (p: PieceSpec, first: boolean, name = "f"): string => `${p.sign === -1 ? "-" : first ? "" : "+"}\\int_{${p.u}}^{${p.v}}${name}(x)\\,\\mathrm{d}x`;
const exprTex = (ps: PieceSpec[], name = "f"): string => ps.map((p, i) => pieceTex(p, i === 0, name)).join("");

// ===========================================================================
// flinhalt-orient-gesamt

function quadRoots(rng: Rng, gapMin: number): { r1: number; r2: number } {
  return retry(() => { const r1 = pick(rng, [-4, -3, -2, -1, 0, 1]); const r2 = r1 + pick(rng, [2, 3, 4, 5]); return r2 - r1 >= gapMin && r2 <= 4 ? { r1, r2 } : null; });
}
const FA = [1, -1, 2, -2, 1 / 2, -1 / 2, 3, -3, 1 / 3];

function orientL1(rng: Rng): Draft {
  return retry(() => {
    const a = pick(rng, FA);
    const { r1, r2 } = quadRoots(rng, 3);
    const f = polyFromRoots([r1, r2], a);
    if (!niceFx(f)) return null;
    const mode = pick(rng, ["inside", "inside", "right", "left"] as const);
    let u: number, v: number;
    if (mode === "inside") { u = r1 + 1; v = pick(rng, [r2 - 1, r2 - 1, u + 1].filter((x) => x > u && x < r2)); }
    else if (mode === "right") { u = r2 + 1; v = u + pick(rng, [1, 2]); }
    else { v = r1 - 1; u = v - pick(rng, [1, 2]); }
    if (u >= v || maxAbs(f, u, v) > 10) return null;
    const di = defInt(f, bq(u), bq(v));
    const pos = di.val > 0;
    const pic = areaPic([{ f, label: "f" }], u, v, [areasFor(f, undefined, u, v)], [r1, r2]);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const iv = ivText(u, v);
    const ints = intName("f", String(u), String(v));
    const catOpts = ["positiv", "negativ", "gleich 0", "nicht bestimmbar"];
    const why = pos ? "Der Graph liegt im ganzen Intervall oberhalb der x-Achse." : "Der Graph liegt im ganzen Intervall unterhalb der x-Achse: Flächen unterhalb zählen beim Integral negativ.";
    const s1 = step(`Ist das Integral über ${iv} positiv oder negativ?`, [head, pic, mcq(rng, { text: pos ? "positiv" : "negativ" }, catOpts.filter((o) => o !== (pos ? "positiv" : "negativ")).map((o): Opt => ({ text: o, message: o === "gleich 0" ? "Das Integral wäre nur 0, wenn sich Teile oberhalb und unterhalb der Achse ausgleichen." : o === "nicht bestimmbar" ? "Das Vorzeichen lässt sich am Bild erkennen." : pos ? "Die gefärbte Fläche liegt oberhalb der x-Achse." : "Die gefärbte Fläche liegt unterhalb der x-Achse: Das Integral ist negativ.", why, tag: "Vorzeichen des Integrals", short: "Oberhalb zählt positiv, unterhalb negativ.", row: 0 })), 4)],
      `Der Graph von f verläuft über ${iv}. Liegt er dort oberhalb oder unterhalb der Achse?`, `Das Integral ist ${pos ? "positiv" : "negativ"}.`, [wl("Bild lesen", why)]);
    const right = pos ? `A=${ints}` : `A=-${ints}`;
    const wrongs = [pos ? `A=-${ints}` : `A=${ints}`, `A=\\left(${ints}\\right)^{2}`, `A=\\int_{${u}}^{${v}} f(x)^{2}\\,\\mathrm{d}x`];
    const optM = (tex: string, i: number): Opt => ({ text: `$${tex}$`, ...(i === 0 ? {} : { message: i === 1 && wrongs[0] === tex ? (pos ? "Der Flächeninhalt ist nie negativ: Hier wäre A negativ." : "Das Integral ist negativ, ein Flächeninhalt nie.") : "Das ist kein Flächeninhalt.", why: "Ein Flächeninhalt ist ein positiver Wert: Liegt die Fläche unter der Achse, wird das Vorzeichen gewechselt.", tag: "Flächeninhalt falsch angesetzt", short: "A = Integral bzw. minus Integral, je nach Lage.", row: 0 }) });
    const s2 = step("Wie berechnest du den Flächeninhalt A?", [mcq(rng, optM(right, 0), wrongs.map((w, i) => optM(w, i + 1)), 4)], `Das Integral über ${iv} kann ein Vorzeichen haben. Wie wird daraus ein positiver Flächeninhalt?`, `${pos ? "A ist gleich dem Integral." : "A ist das Negative des Integrals."}`, [
      wl("Flächeninhalt", pos ? "Die Fläche liegt oberhalb: Integral und Flächeninhalt sind gleich." : "Die Fläche liegt unterhalb: Der Flächeninhalt ist der Betrag des (negativen) Integrals.", right),
    ]);
    return clampRows({ context: `orient1 a=${a} ${r1} ${r2} ${u} ${v}`, steps: [s1, s2] });
  });
}

function exprOptions(ps: PieceSpec[], u: number, v: number, rng: Rng): { right: string; wrongs: string[] } {
  const right = exprTex(ps);
  const allPlus = exprTex(ps.map((p) => ({ ...p, sign: 1 })));
  const abs = `\\left|\\int_{${u}}^{${v}} f(x)\\,\\mathrm{d}x\\right|`;
  const flipOne = (i: number) => exprTex(ps.map((p, j) => (j === i ? { ...p, sign: (p.sign === 1 ? -1 : 1) as 1 | -1 } : p)));
  const neg = exprTex(ps.map((p) => ({ ...p, sign: (p.sign === 1 ? -1 : 1) as 1 | -1 })));
  const cands = [allPlus, abs, neg, ...ps.map((_, i) => flipOne(i))].filter((c, i, arr) => c !== right && arr.indexOf(c) === i);
  return { right, wrongs: shuffle(rng, cands).slice(0, 3) };
}

function orientL2(rng: Rng): Draft {
  return retry(() => {
    const a = pick(rng, FA);
    const { r1, r2 } = quadRoots(rng, 2);
    const f = polyFromRoots([r1, r2], a);
    if (!niceFx(f)) return null;
    const variant = pick(rng, ["both", "both", "left", "right"] as const);
    let u: number, v: number;
    if (variant === "both") { u = r1 - pick(rng, [1, 2]); v = r2 + pick(rng, [1, 2]); }
    else if (variant === "left") { u = r1 - pick(rng, [1, 2]); v = r2 - pick(rng, [1].filter((x) => r2 - x > r1)); }
    else { u = r1 + pick(rng, [1].filter((x) => r1 + x < r2)); v = r2 + pick(rng, [1, 2]); }
    if (!(u < v) || !Number.isFinite(u) || !Number.isFinite(v) || maxAbs(f, u, v) > 12) return null;
    const pr = partsAtRoots(f, bq(u), bq(v), [r1, r2]);
    if (pr.parts.length < 2) return null;
    if (pr.parts.some((p) => Math.abs(p.value.val) < 1e-9)) return null;
    const ps: PieceSpec[] = pr.parts.map((p) => ({ u: rv(toR(p.from.val)), v: rv(toR(p.to.val)), sign: p.positive ? 1 : -1 }));
    const pic = areaPic([{ f, label: "f" }], u, v, [areasFor(f, undefined, u, v)], [r1, r2]);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const { right, wrongs } = exprOptions(ps, u, v, rng);
    const opt = (tex: string, ok: boolean): Opt => ({ text: `$${tex}$`, ...(ok ? {} : { message: tex.startsWith("\\left|") ? "Der Betrag des ganzen Integrals gleicht oben und unten aus, statt die Teile zu addieren." : tex === exprTex(ps.map((p) => ({ ...p, sign: 1 }))) ? "So zählen Teile unterhalb der Achse negativ: Beim Flächeninhalt zählen sie positiv." : "Prüfe bei jedem Teil, ob er oberhalb (+) oder unterhalb (−) der Achse liegt.", why: "Der Flächeninhalt addiert die Beträge der Teilflächen.", tag: "Vorzeichen der Teilflächen", short: "Unterhalb der Achse wird das Vorzeichen gewechselt.", row: 0 }) });
    const s1 = step("Welcher Ausdruck gibt den Flächeninhalt A zwischen dem Graphen und der x-Achse über dem ganzen Intervall an?", [head, pic, mcq(rng, opt(right, true), wrongs.map((w) => opt(w, false)), 4)],
      `Bei ${mn(String(r1))} und ${mn(String(r2))} wechselt das Vorzeichen. Welche Teile liegen oberhalb der Achse?`, "Teile oberhalb der Achse mit +, unterhalb mit −.", [
        wl("Teilintervalle", (() => { const inside = [r1, r2].filter((r) => r > u && r < v); return inside.length === 1 ? `Die Nullstelle ${mn(String(inside[0]))} teilt das Intervall in 2 Teile.` : `Die Nullstellen ${inside.map((r) => mn(String(r))).join(" und ")} teilen das Intervall in 3 Teile.`; })()),
        wl("Vorzeichen", "Oberhalb: +, unterhalb: −, damit jeder Teil positiv beiträgt.", right),
      ]);
    // Aussagen
    const signedV = pr.signed.val, A = pr.total.val;
    const first = pr.parts[0];
    const stmts: { text: string; ok: boolean; msg: string }[] = [
      { text: "Das Integral über das ganze Intervall ist kleiner als der Flächeninhalt A.", ok: signedV < A - 1e-9, msg: "Ein Teil liegt unterhalb der Achse und zählt beim Integral negativ." },
      { text: "Das Integral über das ganze Intervall ist größer als der Flächeninhalt A.", ok: signedV > A + 1e-9, msg: "Das Integral ist nie größer als der Flächeninhalt." },
      { text: "Das Integral über das ganze Intervall ist gleich dem Flächeninhalt A.", ok: Math.abs(signedV - A) < 1e-9, msg: "Nur wenn alle Teile oberhalb der Achse liegen, sind beide gleich." },
      { text: "Das Integral über das ganze Intervall ist negativ.", ok: signedV < -1e-9, msg: "Entscheidend ist, ob die Teile unterhalb insgesamt überwiegen." },
      { text: "Das Integral über das ganze Intervall ist positiv.", ok: signedV > 1e-9, msg: "Entscheidend ist, ob die Teile oberhalb insgesamt überwiegen." },
      { text: `Das Integral über den ersten Teil ${ivText(rv(toR(first.from.val)), rv(toR(first.to.val)))} ist ${first.positive ? "positiv" : "negativ"}.`, ok: true, msg: "Der erste Teil liegt entsprechend oberhalb bzw. unterhalb der Achse." },
      { text: `Das Integral über den ersten Teil ${ivText(rv(toR(first.from.val)), rv(toR(first.to.val)))} ist ${first.positive ? "negativ" : "positiv"}.`, ok: false, msg: "Der Teil liegt auf der anderen Seite der Achse." },
      { text: "Der Flächeninhalt A ist größer als 0.", ok: true, msg: "Es gibt eine Fläche zwischen Graph und Achse." },
    ];
    const rightS = stmts.filter((s) => s.ok), wrongS = stmts.filter((s) => !s.ok);
    const mc = mcqMulti(rng, rightS.map((s): Opt => ({ text: s.text, message: s.msg, why: "Beachte, welche Teile oberhalb und welche unterhalb der Achse liegen.", tag: "Aussage übersehen", short: "Teile oberhalb zählen positiv, unterhalb negativ.", row: 0 })),
      wrongS.map((s): Opt => ({ text: s.text, message: s.msg, why: "Prüfe die Aussage am Bild.", tag: "falsche Aussage", short: "Prüfe am Bild, welche Teile oben bzw. unten liegen.", row: 0 })), 4, 1, 3);
    if (!mc) return null;
    const s2 = step("Welche Aussagen stimmen? Wähle alle aus.", [pic, mc], `Bei ${mn(String(r1))} und ${mn(String(r2))} wechselt das Vorzeichen. Prüfe jede Aussage an den Teilintegralen.`, "Die Aussagen lassen sich an den Teilflächen prüfen.", [
      wl("Teilintegrale", "Wert der Teilintegrale und Betrag des Ganzen.", `\\begin{aligned}${pr.parts.map((p) => `\\int_{${rTexNum(p.from.val)}}^{${rTexNum(p.to.val)}}f(x)\\,\\mathrm{d}x&=${p.value.tex}`).join("\\\\")}\\\\\\int_{${u}}^{${v}}f(x)\\,\\mathrm{d}x&=${pr.signed.tex}\\\\A&=${pr.total.tex}\\end{aligned}`),
    ]);
    return clampRows({ context: `orient2 a=${a} ${r1} ${r2} ${u} ${v}`, steps: [s1, s2] });
  });
}
const rTexNum = (v: number): string => rTex(toR(v));

function orientL3(rng: Rng): Draft {
  return retry(() => {
    const kind = pick(rng, ["lin", "cubic", "cubic", "lin"] as const);
    const a = pick(rng, [1, -1, 2, -2, 1 / 2, -1 / 2, 3]);
    let f: Fx; let u: number, v: number; let roots: number[];
    if (kind === "lin") { f = polyFromRoots([0], a); const s = pick(rng, [1, 2, 3]); u = -s; v = coin(rng, 0.35) ? s : s + pick(rng, [1, 2]); roots = [0]; }
    else { const r = pick(rng, [1, 2, 3]); f = polyFromRoots([-r, 0, r], a); u = -r; v = coin(rng, 0.35) ? r : r + pick(rng, [1, 2]); roots = [-r, 0, r]; if (u === v) return null; }
    if (!niceFx(f) || maxAbs(f, u, v) > 12) return null;
    const pr = partsAtRoots(f, bq(u), bq(v), roots);
    if (Math.abs(pr.total.val) < 1e-9) return null;
    const sv = pr.signed.val;
    const cat = Math.abs(sv) < 1e-9 ? "gleich 0" : sv > 0 ? "positiv" : "negativ";
    const pic = areaPic([{ f, label: "f" }], u, v, [areasFor(f, undefined, u, v)], roots);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const iv = ivText(u, v);
    const opts = ["positiv", "negativ", "gleich 0", "nicht bestimmbar"];
    const s1 = step(`Ist das Integral über ${iv} positiv, negativ oder gleich 0?`, [head, pic, mcq(rng, { text: cat }, opts.filter((o) => o !== cat).map((o): Opt => ({ text: o, message: o === "nicht bestimmbar" ? "Das Vorzeichen lässt sich aus dem Bild und den Teilflächen bestimmen." : "Vergleiche die Teile oberhalb und unterhalb der Achse: Welche sind größer?", why: "Teile oberhalb zählen positiv, Teile unterhalb negativ; gleich große Teile gleichen sich aus.", tag: "Vorzeichen des Integrals", short: "Teile oben und unten vergleichen.", row: 0 })), 4)],
      `Der Graph wechselt bei ${roots.map((r) => mn(String(r))).join(" und ")} die Seite. Welche Teile überwiegen?`, `Das Integral ist ${cat}.`, [wl("Teile vergleichen", Math.abs(sv) < 1e-9 ? "Die Teile oberhalb und unterhalb der Achse sind gleich groß und gleichen sich aus." : `Die Teile ${sv > 0 ? "oberhalb" : "unterhalb"} der Achse überwiegen.`, `\\int_{${u}}^{${v}}f(x)\\,\\mathrm{d}x=${pr.signed.tex}`)]);
    const partsTex = pr.parts.map((p) => `\\left|\\int_{${rTexNum(p.from.val)}}^{${rTexNum(p.to.val)}}f(x)\\,\\mathrm{d}x\\right|`).join("+");
    const s2 = { ...step(`Berechne den Flächeninhalt A der Fläche zwischen dem Graphen und der x-Achse über ${iv}.`, [head, pic, { t: "text", parts: ["A = ", exField(pr.total, KEYS_A, [
      { term: pr.signed.inp, message: sv === 0 ? "Das Integral ist 0, weil sich die Teile ausgleichen; die Fläche ist trotzdem vorhanden." : "Das ist das Integral. Teile unterhalb der Achse zählen dort negativ, beim Flächeninhalt positiv.", why: "Der Flächeninhalt addiert die Beträge der Teilflächen.", tag: "Integral statt Flächeninhalt", short: "A addiert die Beträge der Teile.", code: "flaeche.integral-statt-flaeche", row: 1 },
    ])] }], `Bei ${roots.map((r) => mn(String(r))).join(" und ")} wird das Integral geteilt. Wie addierst du die Beträge der Teile?`, `A = ${mn(pr.total.inp)}.`, [
      wl("Teilintegrale", "Das Integral wird an den Nullstellen geteilt.", `\\begin{aligned}${pr.parts.map((p) => `\\int_{${rTexNum(p.from.val)}}^{${rTexNum(p.to.val)}}f(x)\\,\\mathrm{d}x&=${p.value.tex}`).join("\\\\")}\\end{aligned}`),
      wl("Flächeninhalt", "Beträge der Teile addieren.", `A=${partsTex}=${pr.parts.map((p) => p.area.tex).join("+")}=${pr.total.tex}`),
    ]), hintRetry: `Berechne zuerst das Integral über jeden Teil zwischen den Nullstellen. Von einem negativen Teilwert nimmst du den Betrag.` };
    return clampRows({ context: `orient3 ${kind} a=${a} ${u} ${v}`, steps: [s1, s2] });
  });
}
const orient = (level: Level, rng: Rng): Draft => (level === 1 ? orientL1(rng) : level === 2 ? orientL2(rng) : orientL3(rng));

// ===========================================================================
// flinhalt-ausdruecke

interface T1 { r: number; s: number; k: number; flip: boolean; f: Fx; g: Fx; c: number }
/** f(x) = ±k(r² − x²), g = ±k(r² − s²) */
function mkT1(r: number, s: number, k: number, flip: boolean): T1 {
  const sg = flip ? -1 : 1;
  const f = fxPoly([sg * k * r * r, 0, -sg * k]);
  const c = sg * k * (r * r - s * s);
  const g = fxPoly([c]);
  return { r, s, k, flip, f, g, c };
}
interface Region { name: string; label: string; areas: ReturnType<typeof areasFor>; area: DefInt }
function regionsOf(t: T1): Region[] {
  const { r, s, f, g } = t;
  const mkR_ = (n: number, fnA: Fx, gA: Fx | undefined, a: number, b: number, integrand: Fx): Region => ({ name: areaName(n), label: areaName(n), areas: areasFor(fnA, gA, a, b, areaName(n)), area: defInt(integrand, bq(a), bq(b)) });
  const sg = t.flip ? -1 : 1;
  // Integranden mit Vorzeichen so, dass der Wert positiv ist
  const scaleFx = (h: Fx, m: number): Fx => fxPoly(h.length ? h[0].m.map((cc) => cc * h[0].c * m) : [0]);
  const diff = fxPoly(f.length ? (f[0].m.map((cc, i) => cc * f[0].c - (g[0]?.m[i] ?? 0) * (g[0]?.c ?? 0))) : [0]);
  const gFx = scaleFx(g, sg), fFx = scaleFx(f, sg);
  return [
    mkR_(1, f, g, -s, s, scaleFx(diff, sg)),
    mkR_(2, f, undefined, -r, -s, fFx),
    mkR_(3, f, undefined, s, r, fFx),
    mkR_(4, g, undefined, -s, s, gFx),
  ];
}
const T1_POOL: [number, number][] = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 2], [4, 3]];
function t1Random(rng: Rng, flip?: boolean): T1 {
  return retry(() => {
    const [r, s] = pick(rng, T1_POOL);
    const k = pick(rng, [1, 1, 2, 1 / 2, 1 / 4, 3]);
    const t = mkT1(r, s, k, flip ?? coin(rng));
    return niceFx(t.f) && nice(t.c) ? t : null;
  });
}
const sumLabel = (idx: number[]): string => idx.map((i) => areaName(i + 1)).join(" + ");
function t1Picture(t: T1, regs: Region[]): Content {
  const win = windowForArea({ fns: [(x) => fxVal(t.f, x), (x) => fxVal(t.g, x)], from: -t.r, to: t.r, roots: [-t.r, -t.s, t.s, t.r], ys: [t.c, fxVal(t.f, 0)], cap: 14 });
  return coord(win, { graphs: [{ fn: fxFn(t.f), label: "f" }, { fn: fxFn(t.g), label: "g", color: "muted" as const }], areas: regs.map((r) => r.areas) });
}

interface Desc { text: string; set: number[] }
function t1Descs(t: T1): Desc[] {
  const { r, s } = t;
  const D: Desc[] = [
    { text: `Fläche zwischen f und der x-Achse über ${ivText(-r, r)}`, set: [0, 1, 2, 3] },
    { text: `Fläche zwischen g und der x-Achse über ${ivText(-s, s)}`, set: [3] },
    { text: `Fläche zwischen f und der x-Achse über ${ivText(-s, s)}`, set: [0, 3] },
    { text: `Fläche zwischen f und der x-Achse außerhalb von ${ivText(-s, s)}`, set: [1, 2] },
    { text: `Fläche zwischen f und der x-Achse über ${ivText(-r, -s)}`, set: [1] },
    { text: `Fläche zwischen f und g über ${ivText(-s, s)}`, set: [0] },
    { text: `Fläche zwischen f und der x-Achse über ${ivText(s, r)}`, set: [2] },
  ];
  return D;
}

function ausdrueckeL1(rng: Rng): Draft {
  const t = t1Random(rng);
  const regs = regionsOf(t);
  const D = shuffle(rng, t1Descs(t)).slice(0, 3);
  const extraSets: number[][] = [[0, 1, 2], [0, 1, 3], [1, 2, 3], [0, 3], [1, 2], [3], [0, 1, 2, 3]].filter((s) => !D.some((d) => d.set.join() === s.join()));
  const extras = shuffle(rng, extraSets).slice(0, 2);
  const right = shuffle(rng, [...D.map((d) => d.set), ...extras]);
  const rightTexts = right.map((s) => sumLabel(s));
  if (new Set(rightTexts).size !== rightTexts.length) return ausdrueckeL1(rng);
  const answer = D.map((d) => rightTexts.indexOf(sumLabel(d.set)));
  const mistakes: { left: number; right: number; message: string; why: string; tag: string; short: string; row: number }[] = [];
  D.forEach((d, i) => right.forEach((s, j) => {
    if (j === answer[i]) return;
    const missing = d.set.filter((x) => !s.includes(x)), extra = s.filter((x) => !d.set.includes(x));
    const nm = (xs: number[]) => (xs.length === 1 ? areaName(xs[0] + 1) : `${xs.slice(0, -1).map((x) => areaName(x + 1)).join(", ")} und ${areaName(xs[xs.length - 1] + 1)}`);
    const msg = missing.length ? `${nm(missing)} ${missing.length > 1 ? "gehören" : "gehört"} auch dazu.` : `${nm(extra)} ${extra.length > 1 ? "gehören" : "gehört"} nicht dazu.`;
    mistakes.push({ left: i, right: j, message: msg, why: "Prüfe im Bild, welche Teilflächen zur beschriebenen Fläche gehören.", tag: missing.length ? "Teilfläche fehlt" : "Teilfläche zu viel", short: "Im Bild zählen, welche Teilflächen gemeint sind.", row: 0 });
  }));
  const pic = t1Picture(t, regs);
  const head = mathLine(`f(x)=${fxTex(t.f, SF)},\\quad g(x)=${fxTex(t.g, SF)}`);
  const s1 = { ...step("Ordne jeder beschriebenen Fläche den passenden Ausdruck aus den Teilflächen zu.", [head, pic, { t: "match", left: D.map((d) => d.text), right: rightTexts, answer, mistakes }],
    `${D[0].text}: Welche Teilflächen gehören dazu?`, "Die Teilflächen werden addiert.", [
      wl("Teilflächen zuordnen", "Im Bild nachsehen, welche Teilflächen zur beschriebenen Fläche gehören.", `\\begin{aligned}${D.map((d, i) => `\\text{${i + 1}.}\\quad ${sumLabel(d.set).replace(/ \+ /g, "+")}`).join("\\\\")}\\end{aligned}`),
    ]), hintRetry: `Im Bild sind die Teilflächen A₁ bis A₄ beschriftet. Prüfe bei jeder Beschreibung zuerst die Grenzen, dann die Lage zu f und g.` };
  return clampRows({ context: `ausdr1 r=${t.r} s=${t.s} k=${t.k} flip=${t.flip} ${D.map((d) => d.set.join("")).join("|")}`, steps: [s1] });
}

function ausdrueckeL2(rng: Rng): Draft {
  return retry(() => {
    const t = t1Random(rng);
    const regs = regionsOf(t);
    const { r, s } = t;
    const topIsF = !t.flip;
    const lim = `{${-s}}^{${s}}`;
    const targets = pick(rng, ["zw", "unterg", "zw"] as const);
    let rightTex: string, wrongTexs: string[], what: string, areaIdx: number[];
    if (targets === "zw") {
      what = "Fläche zwischen f und g über [−s; s]".replace("s", String(s)).replace("s", String(s));
      areaIdx = [0];
      rightTex = topIsF ? `\\int_${lim}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x` : `\\int_${lim}\\bigl(g(x)-f(x)\\bigr)\\mathrm{d}x`;
      wrongTexs = [topIsF ? `\\int_${lim}\\bigl(g(x)-f(x)\\bigr)\\mathrm{d}x` : `\\int_${lim}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x`, `A_{1}+A_{4}`, `A_{2}+A_{3}`, `\\int_{${-r}}^{${r}}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x`];
    } else {
      what = `Fläche zwischen g und der x-Achse über ${ivText(-s, s)}`;
      areaIdx = [3];
      rightTex = `${t.flip ? "-" : ""}\\int_${lim}g(x)\\,\\mathrm{d}x`;
      wrongTexs = [`${t.flip ? "" : "-"}\\int_${lim}g(x)\\,\\mathrm{d}x`, `\\int_${lim}f(x)\\,\\mathrm{d}x`, `A_{1}`, `\\int_{${-r}}^{${r}}g(x)\\,\\mathrm{d}x`];
    }
    if (targets === "zw") what = `Fläche zwischen f und g über ${ivText(-s, s)}`;
    const wrongMsgs: Record<string, string> = {};
    const optsW = wrongTexs.map((w, i): Opt => ({
      text: `$${w}$`,
      message: i === 0 ? "Der obere Graph steht vorn: Prüfe, welcher Graph oben liegt." : w.startsWith("A_") ? "Diese Teilflächen gehören zu einer anderen Fläche." : w.includes(`${-r}`) ? "Die Grenzen sind die Schnittstellen bzw. Grenzen der beschriebenen Fläche." : "Dieser Ausdruck beschreibt eine andere Fläche.",
      why: "Der obere Graph wird vom unteren abgezogen; die Grenzen sind die Grenzen der beschriebenen Fläche.", tag: "falscher Ausdruck", short: "Oberer minus unterer Graph, passende Grenzen.", row: 0,
    }));
    void wrongMsgs;
    const lensA = [rightTex, ...wrongTexs].map((x) => x.length);
    if (lensA[0] === Math.max(...lensA) && rng() < 0.6) return null;
    const pic = t1Picture(t, regs);
    const head = mathLine(`f(x)=${fxTex(t.f, SF)},\\quad g(x)=${fxTex(t.g, SF)}`);
    const s1 = step(`Welcher Ausdruck gibt die ${what.replace(/^Fläche/, "Fläche")} an?`, [head, pic, mcq(rng, { text: `$${rightTex}$` }, optsW, 4)],
      targets === "zw" ? `f und g schneiden sich bei ${-s} und ${s}. Welcher Graph liegt dazwischen oben?` : `Der Graph von g verläuft über ${ivText(-s, s)}. Liegt er dort oberhalb oder unterhalb der Achse?`, `Richtig: ${rightTex.replace(/\\/g, "")}`.replace(/.*/, "Der passende Ausdruck steht in der Auswahl."), [
        wl("Lage prüfen", targets === "zw" ? `Zwischen ${-s} und ${s} liegt ${topIsF ? "f oberhalb von g" : "g oberhalb von f"}.` : `Der Graph von g liegt ${t.flip ? "unterhalb" : "oberhalb"} der x-Achse.`, rightTex),
      ]);
    // Schritt 2: Wert der Fläche
    const di = regs[areaIdx[0]].area;
    const s2 = { ...step("Berechne den Flächeninhalt dieser Fläche.", [head, pic, { t: "text", parts: ["A = ", exField(di, KEYS_A, [])] }], `Die Grenzen sind ${-s} und ${s}. Welche Stammfunktion brauchst du für den Integranden?`, `A = ${mn(di.inp)}.`, [
      wl("Integral berechnen", "Stammfunktion bilden, Grenzen einsetzen.", `${rightTex}=${di.tex}`),
    ]), hintRetry: `Der Integrand ist ${targets === "zw" ? (topIsF ? "$f(x)-g(x)$" : "$g(x)-f(x)$") : "$g(x)$"}. Bilde dazu zuerst eine Stammfunktion, dann setze die Grenzen ${-s} und ${s} ein.` };
    return clampRows({ context: `ausdr2 r=${r} s=${s} k=${t.k} flip=${t.flip} ${targets}`, steps: [s1, s2] });
  });
}

// ---- Stufe 3: Aussagen prüfen ----
interface Stmt { tex: string; kind: "order" | "limits" | "factor"; /** Wahrheitswert aus den Zahlen */ ok: boolean; /** Teilfläche(n), auf die sich die Aussage bezieht */ target: "A1" | "A4" | "A1A4" | "A2" | "A2A3" }
/** Differenzfunktion f − g als Polynom */
const diffFx = (f: Fx, g: Fx): Fx => fxPoly(Array.from({ length: Math.max(f[0]?.m.length ?? 1, g[0]?.m.length ?? 1) }, (_, i) => (f[0]?.m[i] ?? 0) * (f[0]?.c ?? 0) - (g[0]?.m[i] ?? 0) * (g[0]?.c ?? 0)));
function ausdrueckeL3(rng: Rng): Draft {
  return retry(() => {
    const t = t1Random(rng, false);
    const regs = regionsOf(t);
    const { r, s, f, g } = t;
    const [A1, A2, A3, A4] = regs.map((x) => x.area.val);
    const I = (fn: Fx, a: number, b: number): number => defInt(fn, bq(a), bq(b)).val;
    const h = diffFx(f, g), hr = diffFx(g, f);
    const fq = (a: number, b: number) => `\\int_{${a}}^{${b}}f(x)\\,\\mathrm{d}x`;
    const eq = (x: number, y: number) => Math.abs(x - y) < 1e-9;
    const all: Stmt[] = [
      { tex: `A_{2}+A_{3}=2\\cdot ${fq(-r, -s)}`, kind: "factor", ok: eq(A2 + A3, 2 * I(f, -r, -s)), target: "A2A3" },
      { tex: `A_{2}+A_{3}=${fq(-r, -s)}`, kind: "factor", ok: eq(A2 + A3, I(f, -r, -s)), target: "A2A3" },
      { tex: `A_{1}=\\int_{${-s}}^{${s}}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x`, kind: "order", ok: eq(A1, I(h, -s, s)), target: "A1" },
      { tex: `A_{1}=\\int_{${-s}}^{${s}}\\bigl(g(x)-f(x)\\bigr)\\mathrm{d}x`, kind: "order", ok: eq(A1, I(hr, -s, s)), target: "A1" },
      { tex: `A_{4}=\\int_{${-s}}^{${s}}g(x)\\,\\mathrm{d}x`, kind: "order", ok: eq(A4, I(g, -s, s)), target: "A4" },
      { tex: `A_{4}=\\int_{${-s}}^{${s}}\\bigl(g(x)-f(x)\\bigr)\\mathrm{d}x`, kind: "order", ok: eq(A4, I(hr, -s, s)), target: "A4" },
      { tex: `A_{1}+A_{4}=${fq(-s, s)}`, kind: "limits", ok: eq(A1 + A4, I(f, -s, s)), target: "A1A4" },
      { tex: `A_{1}+A_{4}=${fq(-r, r)}`, kind: "limits", ok: eq(A1 + A4, I(f, -r, r)), target: "A1A4" },
      { tex: `A_{2}=${fq(-r, -s)}`, kind: "limits", ok: eq(A2, I(f, -r, -s)), target: "A2" },
      { tex: `A_{1}=\\int_{${-r}}^{${r}}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x`, kind: "limits", ok: eq(A1, I(h, -r, r)), target: "A1" },
    ];
    // die Aussagen sind Paare: richtige und falsche Fassung derselben Fläche
    const trues = all.filter((x) => x.ok), falses = all.filter((x) => !x.ok);
    if (!trues.length || !falses.length) return null;
    const bad = pick(rng, falses);
    const others = trues.filter((x) => x.target !== bad.target && x.kind !== bad.kind);
    const kinds = new Set<string>();
    const chosen = shuffle(rng, others).filter((x) => { const key = x.target; if (kinds.has(key)) return false; kinds.add(key); return true; }).slice(0, 3);
    if (chosen.length < 3) return null;
    const lines = shuffle(rng, [...chosen, bad]);
    const badIdx = lines.indexOf(bad);
    const lens = lines.map((l) => l.tex.length);
    if (lens[badIdx] === Math.max(...lens) && lens.filter((x) => x === lens[badIdx]).length === 1 && rng() < 0.7) return null;
    const pic = t1Picture(t, regs);
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}`);
    const s1 = step("Eine der vier Aussagen ist falsch. Welche?", [head, pic, { t: "choice", options: lines.map((l) => `$${l.tex}$`), answer: [badIdx], mistakes: lines.flatMap((_l, i) => (i === badIdx ? [] : [{ option: i, message: "Diese Aussage stimmt: Prüfe sie am Bild und mit den Grenzen.", why: "Vergleiche die Teilflächen im Bild mit dem Ausdruck.", tag: "richtige Aussage gewählt", short: "Diese Aussage besteht die Prüfung am Bild.", row: 0 }])) }],
      `Die Aussagen enthalten die Grenzen ${-r}, ${-s} und ${s}. Prüfe je Aussage Grenzen, Reihenfolge und Faktor.`, `Falsch ist die ${badIdx + 1}. Aussage.`, [
        wl("Aussagen prüfen", "Jede Aussage wird mit dem Bild verglichen; eine stimmt nicht.", bad.tex.replace("=", "\\neq ")),
      ]);
    const KIND = {
      order: "Der obere Graph steht nicht vorn: Die Differenz ist falsch herum.",
      limits: "Die Integrationsgrenzen passen nicht zur beschriebenen Fläche.",
      factor: "Bei der Symmetrie fehlt der Faktor 2.",
    };
    const kindOpts: Opt[] = (["order", "limits", "factor"] as const).map((k) => ({ text: KIND[k], ...(k === bad.kind ? {} : { message: "Diese Fehlerart passt nicht zur falschen Aussage.", why: "Vergleiche Grenzen, Reihenfolge und Faktor mit dem Bild.", tag: "andere Fehlerart", short: "Grenzen, Reihenfolge, Faktor prüfen.", row: 0 }) }));
    kindOpts.push({ text: "Die Funktion wurde falsch abgelesen.", message: "Die Funktionsterme stimmen; der Fehler steckt in der Aussage.", why: "Prüfe Grenzen, Reihenfolge und Faktor.", tag: "andere Fehlerart", short: "Grenzen, Reihenfolge, Faktor prüfen.", row: 0 });
    const rightKind = kindOpts.find((o) => o.text === KIND[bad.kind])!;
    const s2 = step("Welcher Fehler steckt in der falschen Aussage?", [mathLine(bad.tex), mcq(rng, rightKind, kindOpts.filter((o) => o !== rightKind), 4)], `Vergleiche die Aussage mit der Fläche zwischen $f$ und $g$ über ${ivText(-r, r)}: Welche der 4 Fehlerarten passt?`, KIND[bad.kind], [wl("Fehlerart", KIND[bad.kind])]);
    let s3: Step;
    if (bad.kind === "order") {
      const integ = bad.target === "A1" ? h : g;
      const lead = bad.target === "A1" ? "A_{1}" : "A_{4}";
      s3 = { ...step("Gib den richtigen Integranden an.", [mathLine(`${lead}=\\int_{${-s}}^{${s}}\\bigl(\\ldots\\bigr)\\mathrm{d}x`), { t: "text", parts: ["Integrand: ", tf(fxInp(integ, SF), K_POT, [{ term: fxInp(bad.target === "A1" ? hr : diffFx(g, f), SF), message: "Der obere Graph steht vorn: Prüfe, welcher Graph oben liegt.", why: "Oberer Graph minus unterer Graph ergibt einen positiven Wert.", tag: "Reihenfolge vertauscht", short: "Oberer minus unterer Graph.", code: "ausdr.reihenfolge", row: 0 }])] }],
        `Über ${ivText(-s, s)} liegt ein Graph oben. Welcher Graph wird von welchem abgezogen?`, `Integrand: ${mn(fxInp(integ, SF))}.`, [wl("Richtig", bad.target === "A1" ? "Oberer Graph minus unterer Graph." : "Zwischen g und der x-Achse ist der obere Graph g selbst.", `${lead}=\\int_{${-s}}^{${s}}\\bigl(${fxTex(integ, SF)}\\bigr)\\mathrm{d}x`)]), hintRetry: `Über ${ivText(-s, s)} liegt ${bad.target === "A1" ? "f" : "g"} oben. Ziehe den unteren Graphen vom oberen ab.` };
    } else if (bad.kind === "limits") {
      const answerVal = s;
      const lead = bad.target === "A1" ? `A_{1}=\\int_{${-s}}^{\\slot{0}}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x` : bad.target === "A1A4" ? `A_{1}+A_{4}=\\int_{${-s}}^{\\slot{0}}f(x)\\,\\mathrm{d}x` : `A_{2}=\\int_{${-r}}^{\\slot{0}}f(x)\\,\\mathrm{d}x`;
      const ans = bad.target === "A2" ? -s : answerVal;
      s3 = { ...step("Gib die richtige obere Grenze an.", [{ t: "math", tex: lead, slots: [{ gap: "number", answer: ans, signed: true, decimal: false, width: 3, mistakes: [mk(r, "Das ist die Grenze der ganzen Fläche, nicht die der beschriebenen Teilfläche.", "Die Teilfläche reicht nur bis zur Schnittstelle bzw. Nullstelle.", "ausdr.grenze", { tag: "falsche Grenze", rule: "Die obere Grenze gehört zur beschriebenen Teilfläche.", next: "Lies die rechte Grenze der Teilfläche im Bild ab.", short: "Grenze der Teilfläche ablesen.", row: 0 })].filter((m) => m.value !== ans) }] }],
        `Welche Schnittstelle oder Nullstelle begrenzt die Fläche $${bad.target === "A2" ? "A_{2}" : bad.target === "A1A4" ? "A_{1}+A_{4}" : "A_{1}"}$?`, `Obere Grenze: ${mn(String(ans))}.`, [wl("Grenze ablesen", "Die Teilfläche reicht bis zu dieser Stelle.", lead.replace("\\slot{0}", String(ans)))]), hintRetry: bad.target === "A2" ? `Die Teilfläche A₂ beginnt bei ${-r}. Ihre rechte Grenze liest du im Bild an der nächsten Nullstelle ab.` : `Die linke Grenze der Fläche ist ${-s}. Die rechte Grenze liest du im Bild an der Nullstelle oder Schnittstelle ab.` };
    } else {
      const val = A2 + A3;
      s3 = { ...step("Berechne den richtigen Wert für A₂ + A₃.", [head, pic, { t: "text", parts: ["A₂ + A₃ = ", tf(rInp(toR(val)), K_POT, [{ term: rInp(toR(val / 2)), message: "Das ist nur eine der beiden Teilflächen.", why: "A₂ und A₃ sind gleich groß: zusammen das Doppelte.", tag: "Faktor 2 fehlt", short: "Symmetrie: beide Teile zählen.", code: "ausdr.faktor-fehlt", row: 0 }])] }],
        `A2 und A3 sind wegen der Symmetrie gleich groß. Was ergibt ihre Summe?`, `A₂ + A₃ = ${rInp(toR(val)).replace(/-/g, "−")}.`, [wl("Symmetrie nutzen", "Die beiden äußeren Teile sind gleich groß.", `A_{2}+A_{3}=2\\cdot ${defInt(f, bq(-r), bq(-s)).tex}=${rTex(toR(val))}`)]), hintRetry: `A₂ und A₃ sind wegen der Symmetrie gleich groß. Berechne zuerst eine der beiden Teilflächen und verdopple ihren Wert danach.` };
    }
    return clampRows({ context: `ausdr3 r=${r} s=${s} k=${t.k} bad=${bad.kind} ${bad.tex} ${lines.map((l) => l.tex).join("|")}`, steps: [s1, s2, s3] });
  });
}
const ausdruecke = (level: Level, rng: Rng): Draft => (level === 1 ? ausdrueckeL1(rng) : level === 2 ? ausdrueckeL2(rng) : ausdrueckeL3(rng));

export { orient, ausdruecke };
export const k12FlaechenPart1: BlockDef[] = [
  { id: "flinhalt-orient-gesamt", levels: ALL, generate: orient },
  { id: "flinhalt-ausdruecke", levels: ALL, generate: ausdruecke },
];
void sample; void evalAt; void absExact; void mkR; void antiField; void fracStyle; void workedAnti; void mathNum; void bracket; void (null as unknown as Exact); void (null as unknown as IntPart); void sumSigned; void rv; void (null as unknown as Rng);
