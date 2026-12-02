// Jahrgang 12/13 · Kapitel 3.5 (Agent B), Teil 2: flinhalt-achse-intervall, flinhalt-achse-nullstellen, flinhalt-zwischen-graphen, flinhalt-zwischen-mehrere.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, collect, fxInp, fxPoly, fxTex, fxVal, mcq, mk, mn, num, pick, retry, shuffle, step, tPow, tPoly, fx, wl,
  type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { factoredTex } from "./util-k11-poly";
import { clampRows, mathLine } from "./util-k12-k2a";
import { areasFor } from "./util-k12-k3a";
import { bq, defInt, partsAtRoots, rTex, rv, toR, type PartsResult } from "./util-k12-k3";
import { K_ALL, K_POT, antiField, fracStyle, intName, tf, workedAnti, type Keys } from "./util-k12-k3b";
import { exField } from "./util-k12-k3b-b";
import { areaPic, ivText, maxAbs, niceFx, polyFromRoots } from "./util-k12-k3b-d";
import { coord } from "./util-k12-k2";

const ALL: Level[] = [1, 2, 3];
const SF = { sty: "frac" } as const;
const KEYS_A: Keys = { powers: true, fraction: true };
const KEYS_R: Keys = { powers: true, roots: true, fraction: true };
const FA = [1, -1, 2, -2, 1 / 2, -1 / 2, 3, -3, 1 / 3, -1 / 3];

const rt = (v: number): string => rTex(toR(v));
const partTex = (a: number, b: number, name = "f"): string => `\\int_{${rt(a)}}^{${rt(b)}}${name}(x)\\,\\mathrm{d}x`;
const mnum = (v: number): string => mn(String(v));

// ===========================================================================
// flinhalt-achse-intervall

interface AchseSpec { f: Fx; u: number; v: number; roots: number[]; pr: PartsResult; a: number; allRoots: number[] }
function achseSpec(level: Level, rng: Rng): AchseSpec {
  return retry(() => {
    const a = pick(rng, FA);
    let roots: number[], u: number, v: number;
    if (level === 1) {
      if (coin(rng, 0.5)) { roots = [pick(rng, [-1, 0, 1, 2])]; u = roots[0] - pick(rng, [1, 2, 3]); v = roots[0] + pick(rng, [1, 2, 3]); }
      else { const s = pick(rng, [1, 2]); roots = [-s, s]; u = -(s + pick(rng, [1, 2])); v = s + pick(rng, [1, 2]); }
    } else if (level === 2) {
      const r1 = pick(rng, [-3, -2, -1, 0, 1]); const r2 = r1 + pick(rng, [1, 2, 3, 4]);
      roots = [r1, r2];
      const mode = pick(rng, ["both", "both", "l", "r"] as const);
      u = mode === "r" ? r1 + 1 : r1 - pick(rng, [1, 2]);
      v = mode === "l" ? r2 - 1 : r2 + pick(rng, [1, 2]);
      if (mode === "r" && r2 - r1 < 2) return null;
      if (mode === "l" && r2 - r1 < 2) return null;
    } else {
      const r1 = pick(rng, [-3, -2, -1]); const r2 = pick(rng, [0, 1]); const r3 = r2 + pick(rng, [1, 2, 3]);
      if (!(r1 < r2 && r2 < r3)) return null;
      roots = [r1, r2, r3];
      const inside = pick(rng, [2, 3, 3]);
      u = inside === 3 ? r1 - pick(rng, [1, 2]) : r1 + 1; v = r3 + pick(rng, [1, 2]);
      if (inside === 2 && coin(rng)) { u = r1 - 1; v = r3 - 1; if (v <= r2) return null; }
      if (inside === 2 && u >= r2) return null;
    }
    if (!(u < v) || roots.some((r) => r === u || r === v)) return null;
    const f = polyFromRoots(roots, a);
    if (!niceFx(f) || maxAbs(f, u, v) > 12) return null;
    const inside = roots.filter((r) => r > u && r < v);
    if (!inside.length) return null;
    const pr = partsAtRoots(f, bq(u), bq(v), roots);
    if (pr.parts.length > 4 || pr.parts.some((p) => Math.abs(p.value.val) < 1e-9)) return null;
    return { f, u, v, roots: inside, pr, a, allRoots: roots };
  });
}

function intervalOptions(spec: AchseSpec, rng: Rng): { right: string; wrongs: string[] } {
  const { u, v, roots } = spec;
  const cutsToText = (cuts: number[]): string => { const pts = [u, ...cuts, v]; return pts.slice(0, -1).map((p, i) => ivText(p, pts[i + 1])).join(", "); };
  const right = cutsToText(roots);
  const cands: string[] = [];
  if (roots.length >= 2) for (let i = 0; i < roots.length; i++) cands.push(cutsToText(roots.filter((_, j) => j !== i)));
  cands.push(`${ivText(u, v)}`);
  // falsche Schnittstelle
  const wrongCut = (() => { const pool = [-3, -2, -1, 0, 1, 2, 3].filter((x) => x > u && x < v && !spec.allRoots.includes(x)); return pool.length ? pick(rng, pool) : null; })();
  if (wrongCut !== null) { cands.push(cutsToText([...roots, wrongCut].sort((p, q) => p - q))); cands.push(cutsToText(roots.length ? [...roots.slice(0, -1), wrongCut].sort((p, q) => p - q) : [wrongCut])); }
  const wr = cands.filter((c, i, arr) => c !== right && arr.indexOf(c) === i);
  return { right, wrongs: shuffle(rng, wr).slice(0, 3) };
}

function achseIntervall(level: Level, rng: Rng): Draft {
  return retry(() => {
    const spec = achseSpec(level, rng);
    const { f, u, v, pr, roots, a, allRoots } = spec;
    const opts = intervalOptions(spec, rng);
    if (opts.wrongs.length < 2) return null;
    const pic = areaPic([{ f, label: "f" }], u, v, [areasFor(f, undefined, u, v)], allRoots);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const iv = ivText(u, v);
    const rootsTxt = `${roots.map(mnum).join("; ")}`;
    const optM = (t: string): Opt => ({ text: t, message: "Die Nullstellen von f teilen das Intervall: Prüfe, wo f das Vorzeichen wechselt.", why: "Genau an den Nullstellen im Intervall wechselt der Graph die Seite der x-Achse.", tag: "Teilintervalle falsch", short: "Geteilt wird an den Nullstellen.", row: 0 });
    const fac = factoredTex(allRoots, a);
    const s1 = step(`In welche Teilintervalle zerlegen die Nullstellen das Intervall ${iv}?`, [head, pic, mcq(rng, { text: opts.right }, opts.wrongs.map(optM), 4)],
      `Die Fläche liegt über ${iv}. An welchen Stellen schneidet der Graph dort die x-Achse?`, `Geteilt wird an ${roots.length === 1 ? "der Nullstelle" : "den Nullstellen"} ${rootsTxt}.`, [
        wl("Nullstellen", `f(x) = 0 liefert ${allRoots.length === 1 ? "die Nullstelle" : "die Nullstellen"} ${allRoots.map(mnum).join(", ")}.`, `f(x)=${fac}=0\\;\\Rightarrow\\;x\\in\\left\\{${allRoots.join(";\\ ")}\\right\\}`),
        wl("Teilintervalle", `Im Intervall ${iv} ${roots.length === 1 ? "liegt die Nullstelle" : "liegen die Nullstellen"} ${rootsTxt}.`, pr.parts.map((p) => `[${rt(p.from.val)};\\ ${rt(p.to.val)}]`).join(",\\;")),
      ]);
    const rows: Content = {
      t: "table", head: [["Teilintervall"], ["Teilintegral"]],
      rows: pr.parts.map((p) => [[ivText(rv(toR(p.from.val)), rv(toR(p.to.val)))], [tf(p.value.inp, KEYS_A, p.positive ? [] : [{ term: p.area.inp, message: "Das Teilintegral zählt unterhalb der Achse negativ; der Betrag kommt erst beim Flächeninhalt.", why: "Das Integral ist orientiert: Teile unterhalb der x-Achse sind negativ.", tag: "Betrag statt Integral", short: "Das Integral ist hier negativ.", code: "flaeche.betrag-statt-integral", row: 0 }])]]),
    };
    const s2 = { ...step("Berechne die Teilintegrale (mit Vorzeichen).", [head, rows], `Für die Teilintegrale von ${mnum(u)} bis ${mnum(v)} brauchst du eine Stammfunktion von $${fxTex(f, SF)}$. Wie bildest du sie?`, `Teilintegrale: ${pr.parts.map((p) => mn(p.value.inp)).join("; ")}.`, [
      ...workedAnti(f, "f").slice(0, 1),
      wl("Teilintegrale", "Für jedes Teilintervall F(obere Grenze) − F(untere Grenze).", `\\begin{aligned}${pr.parts.map((p) => `${partTex(p.from.val, p.to.val)}&=${p.value.tex}`).join("\\\\")}\\end{aligned}`),
    ]), hintRetry: `Bilde zuerst eine Stammfunktion von $${fxTex(f, SF)}$. Setze dann in jedem Teilintervall F(obere Grenze) − F(untere Grenze) ein.` };
    const s3 = { ...step(`Berechne den Flächeninhalt A zwischen dem Graphen und der x-Achse über ${iv}.`, [head, pic, { t: "text", parts: ["A = ", exField(pr.total, KEYS_A, pr.signed.val !== pr.total.val ? [{ term: pr.signed.inp, message: "Das ist das Integral über das ganze Intervall: Teile unterhalb der Achse zählen dort negativ.", why: "Der Flächeninhalt addiert die Beträge der Teile.", tag: "Integral statt Flächeninhalt", short: "A addiert die Beträge der Teile.", code: "flaeche.integral-statt-flaeche", row: 0 }] : [])] }],
      `An ${rootsTxt} wechselt das Vorzeichen. Wie addierst du die Beträge der Teile?`, `A = ${mn(pr.total.inp)}.`, [
        wl("Beträge addieren", "Jeder Teil trägt mit seinem Betrag zum Flächeninhalt bei.", `A=${pr.parts.map((p) => `\\left|${p.value.tex}\\right|`).join("+")}=${pr.parts.map((p) => p.area.tex).join("+")}=${pr.total.tex}`),
      ]), hintRetry: `Das erste Teilintegral ist ${mn(pr.parts[0].value.inp)}, sein Betrag ${mn(pr.parts[0].area.inp)}. So verfährst du mit jedem Teil und addierst die Beträge.` };
    return clampRows({ context: `achse-iv${level} a=${a} ${allRoots.join(",")} ${u} ${v}`, steps: [s1, s2, s3] });
  });
}

// ===========================================================================
// flinhalt-achse-nullstellen

interface NullSpec { f: Fx; roots: number[]; lo: number; hi: number; a: number; pr: PartsResult; sym: boolean }
function nullSpec(level: Level, rng: Rng): NullSpec {
  return retry(() => {
    const a = pick(rng, level === 1 ? [1, -1, 3, -3, 2, -2, 1 / 2, -1] : level === 2 ? [1 / 2, -1 / 2, 1, -1, 1 / 3, -1 / 3, 3, 2] : [1, -1, 5, 1 / 2, 2, -2, 3]);
    let allRoots: number[], lo: number, hi: number;
    if (level === 1) {
      if (coin(rng)) { const s = pick(rng, [1, 2, 3]); allRoots = [-s, s]; } else { const r1 = pick(rng, [0, 0, -1, -2]); const r2 = r1 + pick(rng, [2, 3, 4]); allRoots = [r1, r2]; }
      lo = allRoots[0]; hi = allRoots[1];
    } else if (level === 2) {
      const r1 = pick(rng, [-3, -2, -1, 0, 1, 2]); const r2 = r1 + pick(rng, [1, 2, 3, 4, 5, 6]);
      allRoots = [r1, r2]; lo = r1; hi = r2;
    } else {
      const s = pick(rng, [1, 2, 3]);
      if (coin(rng)) { allRoots = [-s, 0, 0, s]; lo = -s; hi = s; } else { allRoots = [-s, s]; lo = -s; hi = s; }
    }
    const isQuartic = level === 3;
    // Funktion: Quadratik aus Nullstellen, Quartik: a·x²(x²−s²) bzw. a·(x⁴ − s⁴)
    const f = !isQuartic ? polyFromRoots(allRoots, a)
      : allRoots.length === 4 ? polyFromRoots(allRoots, a)
        : fxPoly([-a * allRoots[1] ** 4, 0, 0, 0, a]);
    if (!niceFx(f) || maxAbs(f, lo, hi) > 14) return null;
    const cuts = [...new Set(allRoots)];
    const pr = partsAtRoots(f, bq(lo), bq(hi), cuts);
    if (pr.parts.some((p) => Math.abs(p.value.val) < 1e-9)) return null;
    return { f, roots: cuts, lo, hi, a, pr, sym: isQuartic };
  });
}
function achseNullstellen(level: Level, rng: Rng): Draft {
  return retry(() => {
    const sp = nullSpec(level, rng);
    const { f, lo, hi, a, pr, roots } = sp;
    const pic = areaPic([{ f, label: "f" }], lo, hi, [areasFor(f, undefined, lo, hi)], roots);
    const head = mathLine(`f(x)=${fxTex(f, SF)}`);
    const cut = (x: number, y: number) => ivText(x, y);
    const cands = new Set<string>();
    cands.add(cut(lo, hi));
    const wr: string[] = [];
    const addW = (x: number, y: number) => { if (x < y) wr.push(cut(x, y)); };
    addW(lo, 0); addW(0, hi); addW(lo - 1, hi + 1); addW(lo, hi + 1); addW(lo - 1, hi);
    if (roots.length === 2) addW(-roots[1], roots[1]);
    const wrongs = shuffle(rng, [...new Set(wr)].filter((w) => w !== cut(lo, hi))).slice(0, 3);
    if (wrongs.length < 3) return null;
    const optM = (t: string): Opt => ({ text: t, message: "Die Fläche wird von den Nullstellen begrenzt, die den Graphen mit der Achse einschließen.", why: "Setze f(x) = 0: Die äußeren Nullstellen sind die Grenzen.", tag: "falsche Grenzen", short: "Grenzen = Nullstellen.", row: 0 });
    const fac = factoredTex(roots.length === 2 && level !== 3 ? roots : level === 3 && roots.length === 3 ? [-roots[2], 0, 0, roots[2]] : roots.length === 2 ? roots : roots, a);
    const quartic = level === 3;
    const inst1 = quartic ? "Zwischen welchen Nullstellen liegen alle Flächen, die der Graph mit der x-Achse einschließt?" : "Zwischen welchen Nullstellen liegt die Fläche, die der Graph mit der x-Achse einschließt?";
    const s1 = step(inst1, [head, mcq(rng, { text: cut(lo, hi) }, wrongs.map(optM), 4)], `In f steht $${fxTex(f, SF)}$. Wo liegen die Nullstellen dieser Funktion?`, `Die Fläche liegt zwischen ${mnum(lo)} und ${mnum(hi)}.`, [
      wl("Nullstellen", `f(x) = 0 ergibt ${roots.map(mnum).join(", ")}.`, `f(x)=${quartic && roots.length === 3 ? factoredTex([-roots[2], 0, 0, roots[2]], a) : fac}=0`),
    ]);
    const s2 = { ...step("Bilde eine Stammfunktion F von f.", [head, { t: "text", parts: ["F(x) = ", antiField(f, KEYS_A)] }], `Der Integrand ist $${fxTex(f, SF)}$. Wie integrierst du jedes Glied für sich?`, `F(x) = ${mn(fxInp(fracStyle(defInt(f, bq(lo), bq(hi)).F), SF))}.`, workedAnti(f, "f")), hintRetry: `Bilde die Stammfunktion von $${fxTex(f, SF)}$ Glied für Glied: Hochzahl um eins erhöhen, dann durch die neue Hochzahl teilen.` };
    const sym = pr.parts.length > 1 && pr.parts.every((p) => Math.abs(p.area.val - pr.parts[0].area.val) < 1e-9);
    const s3 = { ...step(`Berechne den Flächeninhalt A der Fläche${quartic ? " (alle eingeschlossenen Teile zusammen)" : ""}.`, [head, pic, { t: "text", parts: ["A = ", exField(pr.total, KEYS_A, pr.signed.val !== pr.total.val ? [{ term: pr.signed.inp, message: "Das ist das Integral. Teile unterhalb der Achse zählen dort negativ.", why: "Der Flächeninhalt addiert die Beträge der Teile.", tag: "Integral statt Flächeninhalt", short: "A addiert die Beträge der Teile.", code: "flaeche.integral-statt-flaeche", row: 0 }] : [])] }],
      sym ? `Die Teile von ${mnum(rv(toR(pr.parts[0].from.val)))} bis ${mnum(rv(toR(pr.parts[0].to.val)))} sind gleich groß. Wie kommst du mit einem Teil zum Ganzen?` : `Die Grenzen sind ${mnum(lo)} und ${mnum(hi)}. Wie behandelst du Teile unterhalb der Achse?`, `A = ${mn(pr.total.inp)}.`, [
        sym
          ? wl("Symmetrie nutzen", "Beide Teile sind gleich groß: Ein Teil wird berechnet und verdoppelt.", `A=2\\left|${partTex(pr.parts[0].from.val, pr.parts[0].to.val)}\\right|=2\\cdot ${pr.parts[0].area.tex}=${pr.total.tex}`)
          : wl("Integral berechnen", pr.parts.length === 1 ? "Grenzen einsetzen; der Betrag macht den Flächeninhalt positiv." : "Teile einzeln berechnen und Beträge addieren.", (pr.parts.length === 1 ? (() => { const dd = pr.parts[0].value; return `\\left[${fxTex(fracStyle(dd.F), SF)}\\right]_{${lo}}^{${hi}}=${dd.Fb.tex}-\\left(${dd.Fa.tex}\\right)=${dd.tex}\\qquad `; })() : "") + `A=${pr.parts.map((p) => `\\left|${partTex(p.from.val, p.to.val)}\\right|`).join("+")}=${[...new Set([pr.parts.map((p) => p.area.tex).join("+"), pr.total.tex])].join("=")}`),
      ]), hintRetry: sym ? `Berechne zuerst die Fläche des ersten Teils. Verdopple diesen Wert danach.` : `Berechne zuerst das Integral über jeden Teil zwischen den Nullstellen. Von einem negativen Wert nimmst du den Betrag.` };
    return clampRows({ context: `achse-nst${level} a=${a} ${roots.join(",")} ${lo} ${hi}`, steps: [s1, s2, s3] });
  });
}

// ===========================================================================
// flinhalt-zwischen-graphen

interface ZwSpec { f: Fx; g: Fx; x1: number; x2: number; area: ReturnType<typeof defInt>; upperIsF: boolean; vertical: boolean; ctx: string }
const gFxOf = (c: number): Fx => fxPoly([c]);
/** Koeffizienten (aufsteigend) eines Polynom-Fx (einziges poly-Glied) */
const coefsOf = (p: Fx): number[] => (p[0] ? p[0].m.map((a) => a * p[0].c) : [0]);
const addCoefs = (a: number[], b: number[]): number[] => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
function zwSpec(level: Level, rng: Rng): ZwSpec {
  return retry(() => {
    let f: Fx, g: Fx, x1: number, x2: number, vertical = false, ctx = "";
    if (level === 1) {
      if (coin(rng)) { const s = pick(rng, [1, 2, 3, 4]); const a = pick(rng, [1, 2, 1 / 2, -1, 3]); f = fxPoly([0, 0, a]); g = gFxOf(a * s * s); x1 = -s; x2 = s; ctx = `p-const ${a} ${s}`; }
      else { const m = pick(rng, [1, 2, 3, 4, -1, -2, -3]); const a = pick(rng, [1, 1, 2, 1 / 2]); f = fxPoly([0, 0, a]); g = fxPoly([0, a * m]); x1 = Math.min(0, m); x2 = Math.max(0, m); ctx = `p-line ${a} ${m}`; }
    } else if (level === 2) {
      if (coin(rng)) {
        const r1 = pick(rng, [-3, -2, -1, 0, 1]); const r2 = r1 + pick(rng, [2, 3, 4]); const a = pick(rng, [1, 2, 1 / 2, -1]);
        const m = pick(rng, [0, 1, 2, -1]); const n = pick(rng, [-2, -1, 0, 1, 2, 3]);
        g = fxPoly([n, m]); f = fxPoly(addCoefs(coefsOf(polyFromRoots([r1, r2], a)), [n, m])); x1 = r1; x2 = r2; ctx = `p-line2 ${a} ${r1} ${r2} ${m} ${n}`;
      } else {
        const s = pick(rng, [1, 2, 3]); const a = pick(rng, [1, 2, 1 / 2]); const b = pick(rng, [1, 2, 1 / 2]);
        f = fxPoly([0, 0, a]); g = fxPoly([(a + b) * s * s, 0, -b]); x1 = -s; x2 = s; ctx = `p-p ${a} ${b} ${s}`;
      }
    } else {
      vertical = true;
      const kind = pick(rng, ["poly", "poly", "recip", "sqrt"] as const);
      if (kind === "poly") { const a = pick(rng, [1, 1 / 2, 2]); const c = pick(rng, [2, 3, 4, 5]); const m = pick(rng, [1, 2, -1, 1 / 2]); const d = pick(rng, [-2, -1, 0, 1, 2]); f = fxPoly([c, 0, a]); g = fxPoly([d, m]); x1 = pick(rng, [-1, -2, 0]); x2 = x1 + pick(rng, [2, 3, 4]); ctx = `vert-poly ${a} ${c} ${m} ${d}`; }
      else if (kind === "recip") { const c = pick(rng, [1, 2, 3]); const k = pick(rng, [8, 4, 6, 12]); f = fx(tPow(c, -2)); g = fxPoly([0, c / k]); x1 = 1; x2 = 2; ctx = `vert-recip ${c} ${k}`; }
      else { const c = pick(rng, [1, 2, 3]); f = fx(tPow(c, -0.5)); g = fxPoly([0, 1 / pick(rng, [1, 2])]); x1 = 1; x2 = pick(rng, [4, 9]); ctx = `vert-sqrt ${c}`; }
    }
    if (level < 3 && coin(rng)) [f, g] = [g, f];
    if (level === 3 && coin(rng)) [f, g] = [g, f];
    if (!niceFx(f) || !niceFx(g)) return null;
    const diffAt = (x: number) => fxVal(f, x) - fxVal(g, x);
    const inner = Array.from({ length: 25 }, (_, i) => x1 + ((x2 - x1) * (i + 0.5)) / 25).map(diffAt);
    const upperIsF = inner.every((d) => d > 1e-9);
    if (!upperIsF && !inner.every((d) => d < -1e-9)) return null;
    if (maxAbs(f, x1, x2) > 14 || maxAbs(g, x1, x2) > 14) return null;
    let area;
    try { area = defInt(difference(f, g, upperIsF), bq(x1), bq(x2)); } catch { return null; }
    if (!(area.val > 0)) return null;
    return { f, g, x1, x2, area, upperIsF, vertical, ctx };
  });
}
/** oberer minus unterer Graph als Fx (nur Summe aus Gliedern: Glieder des unteren mit umgekehrtem Vorzeichen) */
function difference(f: Fx, g: Fx, upperIsF: boolean): Fx {
  const up = upperIsF ? f : g, lo = upperIsF ? g : f;
  return collect(fx(...up, ...lo.map((t) => ({ ...t, c: -t.c, m: t.m }))));
}
const diffFxOf = difference;

function zwischenGraphen(level: Level, rng: Rng): Draft {
  return retry(() => {
    const sp = zwSpec(level, rng);
    const { f, g, x1, x2, area, upperIsF, vertical } = sp;
    const pic = areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], x1, x2, [areasFor(f, g, x1, x2)], vertical ? [] : [x1, x2]);
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}`);
    const steps: Step[] = [];
    const intg = diffFxOf(f, g, upperIsF);
    const upName = upperIsF ? "f" : "g", loName = upperIsF ? "g" : "f";
    if (!vertical) {
      const sx = { ...step("Bestimme die Schnittstellen der beiden Graphen (x₁ < x₂).", [head, pic, { t: "text", parts: ["x₁ = ", num(x1, { signed: true, decimal: true, width: 3, mistakes: [mk(x2, "Hier steht die kleinere Schnittstelle zuerst.", "Trage x₁ < x₂ ein.", "zw.reihenfolge", { tag: "Reihenfolge", rule: "x₁ ist die kleinere, x₂ die größere Schnittstelle.", next: "Trage die kleinere Schnittstelle bei x₁ ein.", short: "x₁ < x₂ eintragen.", row: 0 })] }), ",   x₂ = ", num(x2, { signed: true, decimal: true, width: 3, mistakes: [mk(x1, "Hier steht die größere Schnittstelle.", "Trage x₁ < x₂ ein.", "zw.reihenfolge", { tag: "Reihenfolge", rule: "x₁ ist die kleinere, x₂ die größere Schnittstelle.", next: "Trage die größere Schnittstelle bei x₂ ein.", short: "x₁ < x₂ eintragen.", row: 0 })] })] }],
        `Setze $${fxTex(f, SF)} = ${fxTex(g, SF)}$: Welche x erfüllen das?`, `x₁ = ${mnum(x1)}, x₂ = ${mnum(x2)}.`, [
          wl("Gleichsetzen", "Die Schnittstellen sind die Lösungen von f(x) = g(x), also die Nullstellen der Differenz.", `\\begin{aligned}${fxTex(f, SF)}&=${fxTex(g, SF)}\\\\${fxTex(diffFxOf(f, g, true), SF)}&=0\\\\${factoredTex([x1, x2], (diffFxOf(f, g, true)[0]?.m[2] ?? 1) * (diffFxOf(f, g, true)[0]?.c ?? 1))}&=0\\;\\Rightarrow\\;x_1=${x1},\\;x_2=${x2}\\end{aligned}`),
        ]), hintRetry: `Setze $${fxTex(f, SF)}$ und $${fxTex(g, SF)}$ gleich. Bringe alle Glieder auf eine Seite; die Nullstellen der Differenz sind die Schnittstellen.` };
      steps.push(sx);
    } else {
      const picN = areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], x1, x2, [areasFor(f, g, x1, x2, undefined, "pos")], []);
      const optsU = ["Der Graph von f liegt oben.", "Der Graph von g liegt oben.", "Die Graphen schneiden sich im Inneren des Intervalls.", "Das lässt sich nicht entscheiden."];
      const rightU = upperIsF ? optsU[0] : optsU[1];
      steps.push(step(`Welcher Graph liegt im Intervall ${ivText(x1, x2)} oben?`, [head, picN, mcq(rng, { text: rightU }, optsU.filter((o) => o !== rightU).map((o): Opt => ({ text: o, message: o === optsU[2] ? "Im Inneren des Intervalls schneiden sich die Graphen nicht: Die Schnittstellen sind die Grenzen." : "Prüfe den Wert beider Funktionen an einer Stelle im Intervall.", why: "Der obere Graph hat den größeren Funktionswert.", tag: "oberer Graph", short: "An einer Stelle im Intervall vergleichen.", row: 0 })), 4)],
        `Die Grenzen sind ${mnum(x1)} und ${mnum(x2)}. Welcher Graph hat in der Mitte den größeren Wert?`, `Oben liegt ${upName}.`, [wl("Werte vergleichen", `In der Mitte des Intervalls ist ${upName} größer als ${loName}.`, `${upName}(${(x1 + x2) / 2})>${loName}(${(x1 + x2) / 2})`.replace(/\(([^)]*)\)/g, (_m, v) => `(${String(rt(Number(v)))})`))]));
    }
    const diffTexp = fxTex(intg, SF);
    steps.push({ ...step(`Gib den Integranden an: ${upName}(x) − ${loName}(x).`, [head, { t: "text", parts: [`${upName}(x) − ${loName}(x) = `, tf(fxInp(intg, SF), KEYS_R, [{ term: fxInp(diffFxOf(f, g, !upperIsF), SF), message: "Der obere Graph steht vorn: Dann ist der Integrand positiv.", why: "Oberer minus unterer Graph.", tag: "Reihenfolge vertauscht", short: "Oberer minus unterer Graph.", code: "zw.reihenfolge", row: 0 }])] }],
      `Zwischen ${mnum(x1)} und ${mnum(x2)} liegt ${upName} oben. Welche Differenz ergibt dann positive Werte?`, `${upName}(x) − ${loName}(x) = ${mn(fxInp(intg, SF))}.`, [wl("Differenzfunktion", "Oberer Graph minus unterer Graph.", `${upName}(x)-${loName}(x)=\\left(${fxTex(upperIsF ? f : g, SF)}\\right)-\\left(${fxTex(upperIsF ? g : f, SF)}\\right)=${diffTexp}`)]), hintRetry: `Bilde zuerst die Differenz ${upName}(x) − ${loName}(x). Jedes Glied von ${loName} bekommt dabei ein Minus.` });
    const di = area;
    steps.push({ ...step("Berechne den Flächeninhalt A zwischen den Graphen.", [head, pic, { t: "text", parts: ["A = ", exField(di, KEYS_R, [{ term: `-(${di.inp})`, message: "Ein Flächeninhalt ist nie negativ.", why: "Der obere Graph steht vorn.", tag: "negativer Flächeninhalt", short: "Flächeninhalt > 0.", row: 0 }])] }],
      `Die Grenzen sind ${mnum(x1)} und ${mnum(x2)}. Welche Funktion steht im Integral?`, `A = ${mn(di.inp)}.`, [
        wl("Differenzfunktion", "Der Integrand ist die Differenz der beiden Funktionen.", `h(x)=${upName}(x)-${loName}(x)=${diffTexp}`),
        ...workedAnti(intg, "h").slice(0, 1),
        wl("Flächeninhalt", "Stammfunktion, Grenzen einsetzen.", `A=\\int_{${rt(x1)}}^{${rt(x2)}}\\left(${diffTexp}\\right)\\mathrm{d}x=\\left[${fxTex(fracStyle(di.F), SF)}\\right]_{${rt(x1)}}^{${rt(x2)}}=${di.tex}`),
      ]), hintRetry: `Eine Stammfunktion von $${diffTexp}$ ist $${fxTex(fracStyle(di.F), SF)}$. Setze dann die Grenzen ${mnum(x1)} und ${mnum(x2)} ein.` });
    return clampRows({ context: `zw${level} ${sp.ctx} ${x1} ${x2}`, steps });
  });
}

// ===========================================================================
// flinhalt-zwischen-mehrere

function zwischenMehrere(level: Level, rng: Rng): Draft {
  return retry(() => {
    const r = ((): number[] => {
      if (level === 1) return pick(rng, [[0, 1, 4], [-1, 0, 2], [0, 2, 3], [-2, 0, 1], [0, 1, 3], [-1, 1, 2], [0, 3, 4]]);
      if (level === 2) return pick(rng, [[-2, 0, 2], [-1, 0, 1], [-3, 0, 3], [-2, 0, 2], [-1, 1, 3], [0, 2, 4], [-3, -1, 1]]);
      return pick(rng, [[-1, 1, 4], [-3, 0, 1], [-2, 1, 3], [-1, 2, 3], [0, 1, 4], [-2, 0, 3], [-3, -1, 2], [-1, 0, 3]]);
    })();
    const a = pick(rng, level === 1 ? [1, -1, 1 / 2, 1] : [1, -1, 1 / 2, -1 / 2, 2]);
    const gl = pick(rng, [[0, 1], [2], [-1, 2], [1, -1], [0, 2], [1, 1], [0, -2], [-1, -1]] as number[][]);
    const g = fxPoly(gl.every((x) => x === 0) ? [0] : gl);
    const prod = polyFromRoots(r, a);
    const f = fxPoly(Array.from({ length: 4 }, (_, i) => (prod[0]?.m[i] ?? 0) * (prod[0]?.c ?? 1) + (g[0]?.m[i] ?? 0) * (g[0]?.c ?? 0)));
    if (!niceFx(f) || !niceFx(g)) return null;
    const hf = fxPoly(Array.from({ length: 4 }, (_, i) => (prod[0]?.m[i] ?? 0) * (prod[0]?.c ?? 1)));
    const pr = partsAtRoots(hf, bq(r[0]), bq(r[2]), r);
    if (pr.parts.length !== 2 || pr.parts.some((p) => Math.abs(p.value.val) < 1e-9)) return null;
    if (level === 3 && Math.abs(pr.parts[0].area.val - pr.parts[1].area.val) < 1e-9) return null;
    if (maxAbs(f, r[0] - 1, r[2] + 1) > 12 || maxAbs(g, r[0] - 1, r[2] + 1) > 12) return null;
    const pic = areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], r[0], r[2], [areasFor(f, g, r[0], r[1]), areasFor(f, g, r[1], r[2])], r);
    const head = mathLine(`f(x)=${fxTex(f, SF)},\\quad g(x)=${fxTex(g, SF)}`);
    const intro: Content = { t: "text", parts: [`Die Graphen von f und g schneiden sich in den Stellen ${r.map(mnum).join(", ")}.`] };
    const steps: Step[] = [];
    const nameTex = (p: typeof pr.parts[number]) => `\\int_{${rt(p.from.val)}}^{${rt(p.to.val)}}\\bigl(f(x)-g(x)\\bigr)\\mathrm{d}x`;
    if (level === 1) {
      void 0;
    } else {
      const fields = r.map((x) => num(x, { signed: true, decimal: true, width: 3, mistakes: r.filter((y) => y !== x).slice(0, 1).map((y) => mk(y, "Diese Schnittstelle gehört an eine andere Stelle: Trage x₁ < x₂ < x₃ ein.", "Die Schnittstellen werden der Größe nach eingetragen.", "zwm.reihenfolge", { tag: "Reihenfolge", rule: "Die Schnittstellen werden der Größe nach eingetragen: x₁ < x₂ < x₃.", next: "Sortiere die Schnittstellen der Größe nach.", short: "x₁ < x₂ < x₃ eintragen.", row: 0 })) }));
      steps.push({ ...step("Bestimme die Schnittstellen der beiden Graphen (x₁ < x₂ < x₃).", [head, pic, { t: "text", parts: ["x₁ = ", fields[0], ",   x₂ = ", fields[1], ",   x₃ = ", fields[2]] }], `In f steht $${fxTex(f, SF)}$, in g $${fxTex(g, SF)}$. Wo sind beide gleich?`, `x₁ = ${mnum(r[0])}, x₂ = ${mnum(r[1])}, x₃ = ${mnum(r[2])}.`, [
        wl("Differenz bilden", "f(x) − g(x) = 0 liefert die Schnittstellen.", `f(x)-g(x)=${fxTex(hf, SF)}=0\\;\\Rightarrow\\;x\\in\\left\\{${r.join(";\\ ")}\\right\\}`),
      ]), hintRetry: `Setze $${fxTex(f, SF)}$ und $${fxTex(g, SF)}$ gleich. Die Nullstellen der Differenz $${fxTex(hf, SF)}$ sind die Schnittstellen.` });
    }
    if (level === 3) {
      const [p1, p2] = pr.parts;
      const topOf = (p: typeof p1) => (p.positive ? "f" : "g");
      const opt = ["Graph von f oben", "Graph von g oben"];
      steps.push(step("Welcher Graph liegt in den beiden Teilintervallen oben?", [head, areaPic([{ f, label: "f" }, { f: g, label: "g", color: "muted" as const }], r[0], r[2], [areasFor(f, g, r[0], r[2], undefined, "pos")], r), { t: "text", parts: [`${ivText(r[0], r[1])}: `, { gap: "select", options: opt, answer: topOf(p1) === "f" ? 0 : 1, mistakes: [{ option: topOf(p1) === "f" ? 1 : 0, message: "Prüfe einen Wert in der Mitte des Teilintervalls.", why: "Der obere Graph hat den größeren Funktionswert.", tag: "oberer Graph", short: "In der Mitte des Teilintervalls vergleichen.", row: 0 }] }, `;   ${ivText(r[1], r[2])}: `, { gap: "select", options: opt, answer: topOf(p2) === "f" ? 0 : 1, mistakes: [{ option: topOf(p2) === "f" ? 1 : 0, message: "Prüfe einen Wert in der Mitte des Teilintervalls.", why: "Der obere Graph hat den größeren Funktionswert.", tag: "oberer Graph", short: "In der Mitte des Teilintervalls vergleichen.", row: 0 }] }] }],
        `Vergleiche f und g an je einer Stelle in ${ivText(r[0], r[1])} und ${ivText(r[1], r[2])}: Welcher Wert ist größer?`, `${ivText(r[0], r[1])}: ${topOf(p1)} oben; ${ivText(r[1], r[2])}: ${topOf(p2)} oben.`, [wl("Vorzeichen der Differenz", "Positiv: f oben, negativ: g oben.", `\\begin{aligned}${pr.parts.map((p) => `${nameTex(p)}&${p.positive ? ">" : "<"}0\\;\\Rightarrow\\;${p.positive ? "f" : "g"}\\text{ oben}`).join("\\\\")}\\end{aligned}`)]));
    }
    const partFields = pr.parts.map((p) => tf(p.area.inp, KEYS_A, [{ term: p.value.inp, message: p.positive ? "" : "Der Flächeninhalt eines Teils ist nie negativ: Hier liegt g oben.", why: "Der Betrag des Teilintegrals ist die Teilfläche.", tag: "Vorzeichen", short: "Teilfläche = Betrag.", code: "zwm.vorzeichen", row: 0 }].filter((m) => m.message)));
    steps.push({ ...step("Berechne die beiden Teilflächen.", [head, ...(level === 1 ? [intro] : []), pic, { t: "table", head: [["Teilintervall"], ["Teilfläche"]], rows: pr.parts.map((_p, i) => [[ivText(r[i], r[i + 1])], [partFields[i]]]) }], `Die Teilintervalle sind ${ivText(r[0], r[1])} und ${ivText(r[1], r[2])}. Wie behandelst du ein negatives Teilintegral?`, `Teilflächen: ${pr.parts.map((p) => mn(p.area.inp)).join("; ")}.`, [
      wl("Differenzfunktion", "Der Integrand ist die Differenz der beiden Funktionen.", `h(x)=f(x)-g(x)=${fxTex(hf, SF)}`),
      ...workedAnti(hf, "h").slice(0, 1),
      wl("Teilflächen", "Je Teilintervall das Integral der Differenz, davon der Betrag.", `\\begin{aligned}${pr.parts.map((p) => `\\left|${nameTex(p)}\\right|&=${p.area.tex}`).join("\\\\")}\\end{aligned}`),
    ]), hintRetry: `Der Integrand ist $${fxTex(hf, SF)}$. Bilde zuerst eine Stammfunktion; je Teilintervall nimmst du dann den Betrag.` });
    steps.push(step("Berechne den Gesamtflächeninhalt A.", [head, pic, { t: "text", parts: ["A = ", exField(pr.total, KEYS_A, [{ term: pr.signed.inp, message: "Das ist das Integral über das ganze Intervall: Teile mit g oben zählen dort negativ.", why: "Die Teilflächen werden mit ihren Beträgen addiert.", tag: "Integral statt Flächeninhalt", short: "Beträge der Teilflächen addieren.", code: "zwm.integral-statt-flaeche", row: 0 }].filter(() => Math.abs(pr.signed.val - pr.total.val) > 1e-9))] }],
      `Die beiden Teilflächen gehören zu ${ivText(r[0], r[1])} und ${ivText(r[1], r[2])}. Wie kommst du auf A?`, `A = ${mn(pr.total.inp)}.`, [wl("Teilflächen addieren", "Summe der Beträge.", `A=${pr.parts.map((p) => p.area.tex).join("+")}=${pr.total.tex}`)]));
    return clampRows({ context: `zwm${level} ${r.join(",")} a=${a} ${gl.join(",")}`, steps });
  });
}

export const k12FlaechenPart2: BlockDef[] = [
  { id: "flinhalt-achse-intervall", levels: ALL, generate: achseIntervall },
  { id: "flinhalt-achse-nullstellen", levels: ALL, generate: achseNullstellen },
  { id: "flinhalt-zwischen-graphen", levels: ALL, generate: zwischenGraphen },
  { id: "flinhalt-zwischen-mehrere", levels: ALL, generate: zwischenMehrere },
];
void coord; void K_ALL; void K_POT; void intName; void tPoly; void (null as unknown as Rng);
