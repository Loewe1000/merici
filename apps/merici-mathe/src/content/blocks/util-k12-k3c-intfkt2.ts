// Jahrgang 12/13 · Kapitel 3.6 (Teil 2, eA): intfkt-graph-lesen, intfkt-extremstelle, intfkt-bestand-sachkontext.
// Alle Zahlen exakt; Taschenrechner nur in den Näherungsschritten der Stufe 3 von intfkt-bestand-sachkontext (Rundungsvorgabe am Feld).

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import {
  N, TG, W, coordOf, dec, dtex, pick, qEq, qInp, qMul, qNeg, qpEval, qpFn, qpInt, qpRoots, qpScale, qpSub, qpTex, qpVal, qSub, qTex, qTexP, qVal, Qn, Q1,
  qText, randInt, retry, sample, shuffle, step, window2, ex, exAdd, exE, exInp, exTex, exText,
  type Keys, type Q, type QP,
} from "./util-k12-k3c";
import { mcq } from "./util-k12-k2";

export const intfktBlocks2: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const numTex = (v: number) => dtex(v);

// ===========================================================================
// 3. intfkt-graph-lesen

interface RootSpec { r: number; mult: number }
interface FnSpec { roots: RootSpec[]; a: Q; f: QP }
const sortedRoots = (roots: RootSpec[]) => [...roots].sort((x, y) => x.r - y.r);
function makeFn(roots: RootSpec[], a: Q): FnSpec {
  const flat: number[] = [];
  for (const { r, mult } of roots) for (let i = 0; i < mult; i++) flat.push(r);
  return { roots: sortedRoots(roots), a, f: qpRoots(flat, a) };
}
const fVal = (s: FnSpec, x: number) => qpVal(s.f, x);
/** Vorzeichenwechsel-Stellen (ungerade Vielfachheit) */
const signChanges = (s: FnSpec) => s.roots.filter((r) => r.mult % 2 === 1).map((r) => r.r);
/** Extremstellen von f (rational): Quadratik, Doppelnullstelle + einfache Nullstelle */
function fExtrema(s: FnSpec): number[] {
  const rs = s.roots;
  if (rs.length === 1 && rs[0].mult === 1) return [];
  if (rs.length === 2 && rs[0].mult === 1 && rs[1].mult === 1) return [(rs[0].r + rs[1].r) / 2];
  if (rs.length === 2) {
    const dbl = rs.find((r) => r.mult === 2)!, sim = rs.find((r) => r.mult === 1)!;
    return [dbl.r, (dbl.r + 2 * sim.r) / 3];
  }
  return [];
}
const rtexD = (v: number): string => (Number.isInteger(v) ? String(v) : numTex(v));
const rtex = (v: number): string => {
  if (Number.isInteger(v)) return String(v);
  for (let d = 2; d <= 12; d++) { const n = Math.round(v * d); if (Math.abs(n / d - v) < 1e-9) return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`; }
  return numTex(Math.round(v * 100) / 100);
};

/** f aus Wurzeln: Stufe 1 linear/quadratisch, Stufe 2 und 3 auch kubisch */
function drawFn(rng: Rng, level: 1 | 2 | 3): FnSpec {
  return retry(() => {
    const kind = level === 1 ? pick(rng, ["lin", "quad", "quad", "quad"]) : pick(rng, ["quad", "cub3", "cubd", "cubd", "quadh", "quadh"]);
    const pool = [-3, -2, -1, 0, 1, 2, 3];
    if (kind === "lin") {
      const r = pick(rng, [-2, -1, 0, 1, 2, 3]);
      const a = pick(rng, [Qn(1), Qn(-1), Qn(2), Qn(-2), Qn(1, 2), Qn(-1, 2)]);
      return makeFn([{ r, mult: 1 }], a);
    }
    if (kind === "quad") {
      const [r1, r2] = sample(rng, pool, 2).sort((x, y) => x - y);
      if (r2 - r1 < 2 || r2 - r1 > 5) return null;
      return makeFn([{ r: r1, mult: 1 }, { r: r2, mult: 1 }], pick(rng, [Qn(1), Qn(-1), Qn(1, 2), Qn(-1, 2)]));
    }
    if (kind === "quadh") {
      const hp = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, -2, -1, 0, 1, 2];
      const [r1, r2] = sample(rng, hp, 2).sort((x, y) => x - y);
      if (r2 - r1 < 2 || r2 - r1 > 5 || (Number.isInteger(r1) && Number.isInteger(r2))) return null;
      return makeFn([{ r: r1, mult: 1 }, { r: r2, mult: 1 }], pick(rng, [Qn(1), Qn(-1), Qn(1, 2), Qn(-1, 2)]));
    }
    if (kind === "cub3") {
      const rs = sample(rng, [-2, -1, 0, 1, 2], 3).sort((x, y) => x - y);
      if (rs[2] - rs[0] < 3) return null;
      return makeFn(rs.map((r) => ({ r, mult: 1 })), pick(rng, [Qn(1, 2), Qn(-1, 2), Qn(1, 4), Qn(-1, 4)]));
    }
    const [r1, r2] = sample(rng, [-2, -1, 0, 1, 2], 2);
    if (Math.abs(r1 - r2) < 2) return null;
    return makeFn([{ r: r1, mult: 2 }, { r: r2, mult: 1 }], pick(rng, [Qn(1, 2), Qn(-1, 2), Qn(1, 4), Qn(-1, 4)]));
  });
}
function fWindow(s: FnSpec, extraY: number[] = []): { win: ReturnType<typeof window2>; xLo: number; xHi: number } {
  const rs = s.roots.map((r) => r.r);
  const deg = s.roots.reduce((a, r) => a + r.mult, 0);
  const padX = deg >= 3 ? 2 : 3;
  const xLo = Math.floor(Math.min(...rs)) - padX, xHi = Math.ceil(Math.max(...rs)) + padX;
  let lo = 0, hi = 0;
  for (let i = 0; i <= 120; i++) { const x = xLo + ((xHi - xLo) * i) / 120; const y = fVal(s, x); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  for (const y of extraY) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return { win: window2(xLo, xHi, lo, hi), xLo, xHi };
}
const uFTex = (u: number) => String(u);

function graphLvl1(rng: Rng) {
  const s = retry(() => {
    const x = drawFn(rng, 1);
    const { win } = fWindow(x);
    return win.yMax - win.yMin <= 22 ? x : null;
  });
  const { win, xLo, xHi } = fWindow(s);
  const u = pick(rng, [0, 1, -1, 2]);
  const roots = s.roots.map((r) => r.r);
  // Intervall [p; q] (Vielfache von 0,5), keine Nullstelle auf dem Rand
  const target = pick(rng, ["up", "up", "down", "down", "mix"] as const);
  const iv = retry(() => {
    const p = randInt(rng, (xLo + 1) * 2, (xHi - 2) * 2) / 2;
    const q = p + pick(rng, [1, 1.5, 2, 2.5]);
    if (q > xHi - 0.5) return null;
    if (roots.some((r) => Math.abs(r - p) < 1e-9 || Math.abs(r - q) < 1e-9)) return null;
    const inside = roots.filter((r) => r > p && r < q).length;
    const mid = (p + q) / 2;
    const cat: "up" | "down" | "mix" = inside > 0 ? "mix" : fVal(s, mid) > 0 ? "up" : "down";
    return cat === target ? { p, q, cat } : null;
  });
  const options = [
    `$J_{${uFTex(u)}}$ ist auf $[${rtexD(iv.p)}; ${rtexD(iv.q)}]$ streng monoton steigend`,
    `$J_{${uFTex(u)}}$ ist auf $[${rtexD(iv.p)}; ${rtexD(iv.q)}]$ streng monoton fallend`,
    `$J_{${uFTex(u)}}$ ist auf $[${rtexD(iv.p)}; ${rtexD(iv.q)}]$ weder steigend noch fallend`,
  ];
  const ans = iv.cat === "up" ? 0 : iv.cat === "down" ? 1 : 2;
  const why = iv.cat === "mix" ? "f wechselt in diesem Intervall das Vorzeichen." : iv.cat === "up" ? "f ist im Intervall positiv." : "f ist im Intervall negativ.";
  const mistakes = [0, 1, 2].filter((i) => i !== ans).map((i) => ({
    option: i,
    message: "Entscheidend ist das Vorzeichen von f, nicht ob f selbst steigt oder fällt.",
    why: "J_u′ = f: J_u steigt, wo f positiv ist, und fällt, wo f negativ ist.",
    next: "Lies am Graphen ab, ob f im Intervall über oder unter der t-Achse liegt – oder die Achse schneidet.",
    tag: "Vorzeichen von f",
    short: "Vorzeichen von f.",
  }));
  const nExt = signChangesCount(s);
  const coord = coordOf(win, { graphs: [{ fn: qpFn(s.f), label: "f" }], xLabel: "t", yLabel: "f(t)", vlines: [{ x: iv.p, color: "muted" }, { x: iv.q, color: "muted" }] });
  const s1 = step(
    `Der Graph zeigt f. Es sei $J_{${uFTex(u)}}(x)=\\int_{${uFTex(u)}}^{x} f(t)\\,\\mathrm{d}t$. Welche Aussage über $J_{${uFTex(u)}}$ ist richtig?`,
    [coord, { t: "choice", options, answer: [ans], mistakes }],
    `Die markierten Stellen $t=${rtexD(iv.p)}$ und $t=${rtexD(iv.q)}$: Liegt $f$ dazwischen ganz über, ganz unter oder schneidet es die $t$-Achse?`,
    `Auf $[${rtexD(iv.p)}; ${rtexD(iv.q)}]$: ${why}`,
    [W("Vorzeichen von f", "Die Ableitung von J_u ist f.", `J_{${uFTex(u)}}'(x)=f(x)`), W("Intervall prüfen", why, `\\text{${ans === 0 ? "J steigt" : ans === 1 ? "J fällt" : "J steigt und fällt"}}`)],
  );
  if (iv.cat === "mix") {
    const rIn = roots.find((r) => r > iv.p && r < iv.q)!;
    s1.hintRetry = `Bei $t=${rtexD(rIn)}$ schneidet der Graph die $t$-Achse. Prüfe, ob $f$ davor und danach dasselbe Vorzeichen hat.`;
  } else {
    const mid = (iv.p + iv.q) / 2;
    s1.hintRetry = `Bei $t=${rtexD(mid)}$ liegt der Graph ${fVal(s, mid) > 0 ? "über" : "unter"} der $t$-Achse. Prüfe, ob das für das ganze Intervall gilt.`;
  }
  const s2 = step(
    `Wie viele Extremstellen hat $J_{${uFTex(u)}}$ auf dem gezeichneten Bereich?`,
    [coord, { t: "text", parts: ["Anzahl: ", N(nExt, [])] }],
    `Waagerechte Tangente von $J_{${u}}$ heißt $f=0$: An welcher dieser Nullstellen wechselt $f$ die Richtung?`,
    `${nExt} Extremstelle${nExt === 1 ? "" : "n"}: ${signChanges(s).map(rtex).join(", ")}.`,
    [W("Nullstellen von f", "J_u hat genau dort Extremstellen, wo f das Vorzeichen wechselt.", `x=${signChanges(s).map(rtex).join(",\\ x=")}`)],
  );
  return { steps: [s1, s2], context: iv.cat };
}
const signChangesCount = (s: FnSpec): number => signChanges(s).length;

/** kleinster x-Abstand: Karten-Graph-Auswahl */
function cardWin(fns: QP[], xLo: number, xHi: number) {
  let lo = 0, hi = 0;
  for (let i = 0; i <= 160; i++) { const x = xLo + ((xHi - xLo) * i) / 160; for (const f of fns) { const y = qpVal(f, x); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  return window2(xLo, xHi, lo, hi);
}

function graphLvl2(rng: Rng) {
  const s = retry(() => {
    const x = drawFn(rng, 2);
    if (signChanges(x).length === 0) return null;
    const w = fWindow(x).win;
    return w.yMax - w.yMin <= 24 ? x : null;
  });
  const sc = signChanges(s);
  const right = pick(rng, sc);
  const ext = fExtrema(s).filter((x) => !s.roots.some((r) => r.r === x));
  const dbl = s.roots.filter((r) => r.mult === 2).map((r) => r.r);
  type Dec = { v: number; kind: "ext" | "dbl" | "none" };
  const decoys: Dec[] = [...ext.map((v) => ({ v, kind: "ext" as const })), ...dbl.map((v) => ({ v, kind: "dbl" as const }))];
  const fill = shuffle(rng, [-3, -2, -1, 0, 1, 2, 3, 4].filter((v) => !s.roots.some((r) => r.r === v) && !decoys.some((d) => d.v === v)));
  while (decoys.length < 3) decoys.push({ v: fill.shift()!, kind: "none" });
  const picks = shuffle(rng, decoys).slice(0, 3);
  const all = shuffle(rng, [{ v: right, kind: "right" as const }, ...picks]);
  if (new Set(all.map((a) => a.v)).size < 4) return null;
  const MSG: Record<string, [string, string, string]> = {
    ext: ["An dieser Stelle hat f eine Extremstelle – J_u hat dort keine.", "Eine Extremstelle von f ist eine Wendestelle von J_u, nicht eine Extremstelle.", "J_u hat Extremstellen dort, wo f die Achse schneidet."],
    dbl: ["Hier berührt f die x-Achse nur, ohne das Vorzeichen zu wechseln.", "Ohne Vorzeichenwechsel von f hat J_u keinen Extremwert, sondern nur eine waagerechte Tangente.", "Prüfe, ob f die Achse schneidet oder nur berührt."],
    none: ["Hier ist f(x) ≠ 0, also hat J_u dort keine waagerechte Tangente.", "J_u′ = f: Eine Extremstelle von J_u braucht f(x) = 0.", "Suche die Nullstellen von f."],
  };
  const { win, xLo, xHi } = fWindow(s);
  const coord = coordOf(win, { graphs: [{ fn: qpFn(s.f), label: "f" }], xLabel: "t", yLabel: "f(t)" });
  const optText = all.map((a) => `$x=${rtex(a.v)}$`);
  const mist = all.map((a, i) => (a.kind === "right" ? null : { option: i, message: MSG[a.kind][0], why: MSG[a.kind][1], next: MSG[a.kind][2], tag: a.kind === "ext" ? "Extremstelle von f" : a.kind === "dbl" ? "Berührstelle" : "keine Nullstelle", short: "Vorzeichenwechsel von f." })).filter((x): x is NonNullable<typeof x> => !!x);
  const s1 = step(
    "Der Graph zeigt f. Welche Stelle ist eine Extremstelle der Integralfunktion $J_u$?",
    [coord, { t: "choice", options: optText, answer: [all.findIndex((a) => a.kind === "right")], mistakes: mist }],
    `Prüfe bei ${all.map((a) => `$x=${rtex(a.v)}$`).join(", ")}: Wo wechselt $f$ das Vorzeichen?`,
    `$x = ${rtex(right)}$`,
    [W("Ableitung", "J_u′ = f.", "J_{u}'(x)=f(x)"), W("Vorzeichenwechsel", `f schneidet die t-Achse bei $t = ${rtex(right)}$ und wechselt dort das Vorzeichen.`, `f\\left(${rtex(right)}\\right)=0`)],
  );
  // S2: Karten
  const F = qpInt(s.f);
  const u = pick(rng, [-2, -1, 0, 1, 2]);
  const Ju = qpSub(F, [qpEval(F, Qn(u))]);
  const Jother = (v: number) => qpSub(F, [qpEval(F, Qn(v))]);
  const alt = u !== 0 ? 0 : sc.find((r) => r !== u) ?? 1;
  const d1 = Jother(alt);
  const d2 = qpScale(Ju, Qn(-1));
  const kShift = pick(rng, [Qn(2), Qn(-2), Qn(3, 2), Qn(-3, 2), Qn(1), Qn(-1)]);
  const d3 = qpSub(Ju, [qNeg(kShift)]);
  const polys = [Ju, d1, d2, d3];
  // alle verschieden und nur Ju geht durch (u|0)
  const zeroAtU = (p: QP) => Math.abs(qpVal(p, u)) < 1e-9;
  if (zeroAtU(d1) || zeroAtU(d2) === false || zeroAtU(d3)) return null;
  const distinct = polys.every((p, i) => polys.every((q, j) => i === j || [-2.7, -0.4, 1.3, 2.9].some((x) => Math.abs(qpVal(p, x) - qpVal(q, x)) > 1e-6)));
  if (!distinct) return null;
  const w2 = cardWin(polys, xLo, xHi);
  if (w2.yMax - w2.yMin > 56) return null;
  const order = shuffle(rng, [0, 1, 2, 3]);
  const labels = ["A", "B", "C", "D"];
  const cards: Content[] = order.map((i) => coordOf(w2, { graphs: [{ fn: qpFn(polys[i]) }] }) as Content);
  const rightIdx = order.indexOf(0);
  const cardMist = order.map((i, pos) => {
    if (i === 0) return null;
    if (i === 1) return { option: pos, message: u !== 0 ? `$J_{${u}}$ hat bei $x=${u}$ den Wert 0, nicht bei $x=0$.` : "Prüfe, ob der Graph bei x = u die x-Achse trifft.", why: "Die untere Grenze u bestimmt, wo der Graph von J_u die x-Achse trifft.", next: `Suche den Graphen, der durch (${u} | 0) geht.`, tag: "falsche Nullstelle", short: "J_u(u) = 0." };
    if (i === 2) return { option: pos, message: "Dieser Graph ist an der x-Achse gespiegelt: Wo f positiv ist, muss J_u steigen.", why: "J_u′ = f: Das Vorzeichen von f bestimmt, ob J_u steigt oder fällt.", next: "Lies ab, wo f positiv ist, und prüfe, ob J_u dort steigt.", tag: "gespiegelter Graph", short: "Steigen und Fallen." };
    return { option: pos, message: `Dieser Graph geht nicht durch (${u} | 0).`, why: "J_u(u) = ∫ᵤᵘ f = 0 – der Graph ist um eine Konstante verschoben.", next: "Prüfe, welcher Graph an der unteren Grenze den Wert 0 hat.", tag: "falsche Konstante", short: "Wert bei x = u." };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const s2 = step(
    `Welcher Graph gehört zu $J_{${uFTex(u)}}(x)=\\int_{${uFTex(u)}}^{x} f(t)\\,\\mathrm{d}t$?`,
    [{ t: "choice", options: labels, answer: [rightIdx], cards, mistakes: cardMist }],
    `Welcher der 4 Graphen geht durch $(${uFTex(u)}\\,|\\,0)$ und steigt dort, wo $f$ positiv ist?`,
    `Graph ${labels[rightIdx]}`,
    [W("Wert bei u", "J_u(u) = 0.", `J_{${uFTex(u)}}\\left(${uFTex(u)}\\right)=0`), W("Extremstellen", "Bei den Vorzeichenwechseln von f hat J_u Extremstellen.", `x=${sc.map(rtex).join(",\\ x=")}`)],
  );
  return { steps: [s1, s2], context: "lv2" };
}

function graphLvl3(rng: Rng) {
  const s = retry(() => {
    const x = drawFn(rng, 3);
    if (x.roots.length < 2 || x.roots.some((r) => r.mult > 2)) return null;
    if (x.roots.length !== 2) return null;
    const w = fWindow(x).win;
    return w.yMax - w.yMin <= 24 ? x : null;
  });
  const u = pick(rng, [-2, -1, 0, 1, 2]);
  const rs = s.roots.map((r) => r.r);
  const sc = signChanges(s);
  const ext = fExtrema(s);
  const dbl = s.roots.filter((r) => r.mult === 2).map((r) => r.r);
  const { win, xHi } = fWindow(s);
  const coord = coordOf(win, { graphs: [{ fn: qpFn(s.f), label: "f" }], xLabel: "t", yLabel: "f(t)" });
  interface Stm { text: string; ok: boolean; wrong: string; why: string; kind: string }
  const pool: Stm[] = [];
  const x1 = pick(rng, sc);
  pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${rtex(x1)}$ eine Extremstelle.`, ok: true, wrong: "", why: "", kind: "extR" });
  if (dbl.length) pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${rtex(dbl[0])}$ eine Extremstelle.`, ok: false, wrong: "An einer Berührstelle ohne Vorzeichenwechsel von f gibt es keinen Extremwert von J_u.", why: "f berührt die Achse nur: J_u hat dort eine waagerechte Tangente, wechselt aber nicht die Richtung.", kind: "extD" });
  const xe = ext.find((e) => !rs.includes(e));
  if (xe !== undefined) {
    pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${rtex(xe)}$ eine Extremstelle.`, ok: false, wrong: "Dort ist f(x) ≠ 0, also hat J_u keine waagerechte Tangente.", why: "Eine Extremstelle von J_u braucht f(x) = 0.", kind: "extF" });
    pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${rtex(xe)}$ eine Wendestelle.`, ok: true, wrong: "", why: "", kind: "wendeT" });
  }
  pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${rtex(x1)}$ eine Wendestelle.`, ok: false, wrong: "Bei einem Vorzeichenwechsel von f hat J_u eine Extremstelle, keine Wendestelle.", why: "Wendestellen von J_u liegen bei Extremstellen von f.", kind: "wendeF" });
  pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=${u}$ eine Nullstelle.`, ok: true, wrong: "", why: "", kind: "null" });
  if (u !== 0) pool.push({ text: `$J_{${u}}$ hat an der Stelle $x=0$ eine Nullstelle.`, ok: false, wrong: "Die Nullstelle liegt bei der unteren Grenze u, nicht bei 0.", why: "J_u(u) = 0.", kind: "nullF" });
  // Monotonie-Aussage
  // Flächenaussage: b > u
  const b = u + pick(rng, [2, 3]);
  const posOnUB = (() => { let ok = true; for (let i = 0; i <= 40; i++) { const x = u + ((b - u) * i) / 40; if (fVal(s, x) < -1e-9) ok = false; } return ok; })();
  const noRootInside = !rs.some((r) => r > u && r < b);
  if (b <= xHi - 0.5) pool.push({ text: `$J_{${u}}(${b})$ ist der Inhalt der Fläche, die der Graph von f mit der t-Achse zwischen $t=${u}$ und $t=${b}$ einschließt.`, ok: posOnUB && noRootInside || posOnUB, wrong: "Auf diesem Intervall liegt f unter der t-Achse oder wechselt das Vorzeichen: Das Integral ist dann nicht der Flächeninhalt.", why: "Teile unter der Achse zählen im Integral negativ.", kind: "flaeche" });
  // gewählte 5 Aussagen: Typen verschieden, 1–3 wahr
  const nRight = pick(rng, [1, 2, 2, 3]);
  const rights = shuffle(rng, pool.filter((x) => x.ok));
  const wrongs = shuffle(rng, pool.filter((x) => !x.ok));
  if (rights.length < nRight || wrongs.length < 4 - nRight) return null;
  const chosen = shuffle(rng, [...rights.slice(0, nRight), ...wrongs.slice(0, 4 - nRight)]);
  const answer = chosen.map((c, i) => (c.ok ? i : -1)).filter((i) => i >= 0);
  const mistakes = chosen.map((c, i) => (c.ok ? { option: i, message: "Eine richtige Aussage fehlt noch: Prüfe jede Aussage einzeln.", why: "J_u′ = f und J_u″ = f′ entscheiden über Extremstellen, Wendestellen und Nullstellen.", next: "Gehe jede Aussage der Reihe nach durch.", tag: "Aussage fehlt", short: "Aussage prüfen." } : { option: i, message: c.wrong, why: c.why, next: "Prüfe die Aussage mit J_u′ = f und J_u″ = f′.", tag: "falsche Aussage", short: "Aussage prüfen." }));
  const reasonOf = (c: Stm): string => (c.ok ? ({
    extR: "dort wechselt f das Vorzeichen (J_u′ = f)",
    wendeT: "dort hat f eine Extremstelle (J_u″ = f′)",
    null: "die untere Grenze u ist Nullstelle: J_u(u) = 0",
    flaeche: "f liegt dort über der t-Achse",
  } as Record<string, string>)[c.kind] ?? "die Aussage folgt aus J_u′ = f" : c.why);
  const sx = step(
    `Der Graph zeigt f. Es sei $J_{${u}}(x)=\\int_{${u}}^{x} f(t)\\,\\mathrm{d}t$. Welche Aussagen sind richtig?`,
    [coord, { t: "choice", options: chosen.map((c) => c.text), answer, multiple: true, mistakes }],
    `Prüfe die Aussagen mit $J_{${u}}'=f$ und $J_{${u}}''=f'$: Wo wechselt $f$ das Vorzeichen, wo hat $f$ eine Extremstelle?`,
    chosen.map((c, i) => `Aussage ${i + 1} ist ${c.ok ? "richtig" : "falsch"}: ${reasonOf(c)}.`).join(" "),
    [W("Zusammenhänge", "J_u′ = f, also Extremstellen von J_u bei Vorzeichenwechseln von f; J_u″ = f′, also Wendestellen von J_u bei Extremstellen von f.", `J_{${u}}\\left(${u}\\right)=0`)],
  );
  sx.hintRetry = `Bei $t=${rtex(sc[0])}$ wechselt $f$ das Vorzeichen${xe !== undefined ? `, bei $t=${rtex(xe)}$ hat $f$ eine Extremstelle` : ""}. Prüfe die Aussagen damit einzeln.`;
  return { steps: [sx], context: "lv3" };
}

intfktBlocks2.push(blk("intfkt-graph-lesen", byLevel((_l, r) => retry(() => graphLvl1(r)), (_l, r) => retry(() => graphLvl2(r)), (_l, r) => retry(() => graphLvl3(r)))));

// ===========================================================================
// 4. intfkt-extremstelle

const KEYS_EX: Keys = { exp: true, powers: true, fraction: true };

function extremLvl12(rng: Rng, level: 1 | 2) {
  let f: QP, F: QP, xs: number, art: "Maximum" | "Minimum", u: number, fTexT: string, targetTxt = "";
  let smaller: number | null = null;
  if (level === 1) {
    const m = pick(rng, [Qn(1), Qn(2), Qn(3), Qn(1, 2), Qn(2), Qn(4)]);
    const r = pick(rng, [2, 3, 4, 5, 6]);
    const up = rng() < 0.5; // f = m(r − t) (Max) oder m(t − r) (Min)
    const sign = up ? Qn(-1) : Q1;
    f = qpRoots([r], qMul(m, sign));
    xs = r; art = up ? "Maximum" : "Minimum";
    u = pick(rng, [0, 0, 1, 2].filter((x) => x < r));
    fTexT = qpTex(f, "t");
  } else {
    const [r1, r2] = sample(rng, [-2, -1, 0, 1, 2, 3, 4], 2).sort((a, b) => a - b);
    const a = pick(rng, [Qn(1), Qn(-1), Qn(2), Qn(-2), Qn(1, 2), Qn(-1, 2), Qn(3), Qn(-3)]);
    if (r2 - r1 < 2 || Math.abs(r1 + r2) > 6) return null;
    f = qpRoots([r1, r2], a);
    xs = r2;
    smaller = r1;
    art = qVal(a) > 0 ? "Minimum" : "Maximum";
    u = pick(rng, [-1, 0, 1, 2, 3].filter((v) => v !== r1 && v !== r2));
    fTexT = qpTex(f, "t");
    targetTxt = " Gib die größere der beiden Extremstellen an.";
  }
  F = qpInt(f);
  const J = qSub(qpEval(F, Qn(xs)), qpEval(F, Qn(u)));
  const Jneg = qNeg(J);
  const t1 = step(
    `Gegeben ist $f(t)=${fTexT}$ und $J_{${u}}(x)=\\int_{${u}}^{x} f(t)\\,\\mathrm{d}t$.${targetTxt || " An welcher Stelle hat $J_" + u + "$ seine Extremstelle?"}`,
    [{ t: "text", parts: ["x = ", TG(String(xs), ["x"], [], KEYS_EX)] }],
    `An welchen Stellen wird $f(t)=${fTexT}$ null? Dort liegen die Extremstellen von $J_{${u}}$.`,
    `x = ${xs}`,
    [W("Nullstelle von f", level === 1 ? "J_u′ = f; Extremstelle bei f(x) = 0." : "J_u′ = f; die Nullstellen von f sind t = " + MINUS(String(sampleRoots(f))) + ".", `f(x)=0\\ \\Rightarrow\\ x=${xs}`)],
  );
  if (level === 2 && smaller !== null) {
    t1.hintRetry = `Die kleinere Nullstelle von $f$ ist $t=${smaller}$. Die gesuchte Extremstelle liegt weiter rechts.`;
  }
  const t2 = step(
    `Welche Art von Extremstelle liegt bei $x=${xs}$ vor?`,
    [{ t: "math", tex: `f(t)=${fTexT}` }, mcq(rng, art, [{ text: art === "Maximum" ? "Minimum" : "Maximum", message: art === "Maximum" ? "Vor x = " + xs + " ist f positiv, danach negativ: J_u steigt, dann fällt." : "Vor x = " + xs + " ist f negativ, danach positiv: J_u fällt, dann steigt.", why: "Entscheidend ist der Vorzeichenwechsel von f = J_u′.", next: "Prüfe das Vorzeichen von f links und rechts der Stelle.", tag: "falsche Extremart", short: "Vorzeichenwechsel von f." }, { text: "keine Extremstelle", message: "f wechselt dort das Vorzeichen.", why: "Bei Vorzeichenwechsel von f = J_u′ ändert J_u die Richtung.", next: "Prüfe f links und rechts der Stelle.", tag: "falsche Extremart", short: "Vorzeichenwechsel." }], 3)],
    `Prüfe das Vorzeichen von $f$ links und rechts von $x=${xs}$: Wechselt es von plus nach minus oder umgekehrt?`,
    art,
    [W("Vorzeichenwechsel", art === "Maximum" ? "f wechselt von + nach −: J_u hat ein Maximum." : "f wechselt von − nach +: J_u hat ein Minimum.", `f\\ \\text{wechselt ${art === "Maximum" ? "von + nach −" : "von − nach +"}}`)],
  );
  t2.hintRetry = `Bei $t=${xs - 1}$ ist $f(t)=${dec(qpVal(f, xs - 1))}$, bei $t=${xs + 1}$ ist $f(t)=${dec(qpVal(f, xs + 1))}$. Vergleiche die beiden Vorzeichen.`;
  const Fx = qpTex(F, "t");
  const t3 = step(
    `Berechne den Wert $J_{${u}}(${xs})$ am ${art === "Maximum" ? "Hochpunkt" : "Tiefpunkt"}.`,
    [{ t: "text", parts: [`$J_{${u}}(${xs})=$ `, TG(qInp(J), ["x"], [{ term: qInp(Jneg), message: "Prüfe die Reihenfolge: obere Grenze minus untere Grenze.", why: "Du hast das Vorzeichen des Ergebnisses vertauscht.", next: "Berechne F(" + xs + ") − F(" + u + ") in dieser Reihenfolge.", tag: "Grenzen vertauscht", row: 0, short: "Obere minus untere Grenze." } as never], KEYS_EX)] }],
    `Welche Stammfunktion hat $f(t)=${fTexT}$? Setze dann $x=${xs}$ und $x=${u}$ ein.`,
    `J = ${MINUS(qInp(J))}`,
    [W("Stammfunktion", "Glied für Glied integrieren.", `F(t)=${Fx}`), W("Einsetzen", "Obere minus untere Grenze.", `J_{${u}}(${xs})=F(${xs})-F(${u === 0 ? "0" : u})=${qTex(qpEval(F, Qn(xs)))}-${qTexP(qpEval(F, Qn(u)))}=${qTex(J)}`)],
  );
  t3.hintRetry = `Eine Stammfunktion ist $F(t)=${Fx}$. Setze $t=${xs}$ und $t=${u}$ ein und subtrahiere.`;
  return { steps: [t1, t2, t3], context: level === 1 ? "lin" : "quad" };
}
function sampleRoots(f: QP): string {
  const rs: number[] = [];
  for (let x = -6; x <= 8; x++) if (Math.abs(qpVal(f, x)) < 1e-9) rs.push(x);
  return rs.join(" und ");
}

function extremLvl3(rng: Rng) {
  const fam = pick(rng, ["A", "B"]);
  let fTexT: string, FTexT: string, xs: Q, art: "Maximum" | "Minimum", valInp: string, valTex: string, F0txt = "0";
  if (fam === "A") {
    // f(t) = a(1 − k t)e^(−k t), F(t) = a t e^(−k t); J_0 = F
    const k = pick(rng, [Qn(1), Qn(2), Qn(1, 2), Qn(3), Qn(1, 3), Qn(4), Qn(1, 4)]);
    const a = pick(rng, [Qn(1), Qn(2), Qn(3), Qn(-1), Qn(-2), Qn(4), Qn(5), Qn(-3), Qn(6), Qn(-4), Qn(-5), Qn(-6)]);
    xs = qDiv1(k);
    const kt = qEq(k, Q1) ? "" : qTex(k);
    const ex = `e^{-${kt}t}`;
    fTexT = `${qEq(a, Q1) ? "" : qEq(a, Qn(-1)) ? "-" : qTex(a)}\\left(1-${kt}t\\right)${ex}`;
    FTexT = `${qEq(a, Q1) ? "" : qEq(a, Qn(-1)) ? "-" : qTex(a)}\\,t\\,${ex}`;
    art = qVal(a) > 0 ? "Maximum" : "Minimum";
    const c = qMul(a, xs); // a/k
    const exv = exE(c, -1);
    valInp = exInp(exv); valTex = exTex(exv);
  } else {
    // f(t) = α(s − t)e^(−t), F(t) = α(t + 1 − s)e^(−t), J_0(x) = F(x) − F(0) = α(t+1−s)e^(−t) − α(1−s)
    const sInt = pick(rng, [1, 2, 3]);
    const al = pick(rng, [Qn(1), Qn(2), Qn(3), Qn(-1), Qn(-2)]);
    xs = Qn(sInt);
    fTexT = `${qEq(al, Q1) ? "" : qEq(al, Qn(-1)) ? "-" : qTex(al)}\\left(${sInt}-t\\right)e^{-t}`;
    FTexT = `${qEq(al, Q1) ? "" : qEq(al, Qn(-1)) ? "-" : qTex(al)}\\left(t+${1 - sInt < 0 ? "(" + (1 - sInt) + ")" : 1 - sInt}\\right)e^{-t}`.replace("+(-", "-(").replace(/\(-(\d)\)\)/, "$1)");
    FTexT = `${qEq(al, Q1) ? "" : qEq(al, Qn(-1)) ? "-" : qTex(al)}\\left(t${1 - sInt === 0 ? "" : 1 - sInt > 0 ? "+" + (1 - sInt) : "-" + (sInt - 1)}\\right)e^{-t}`;
    art = qVal(al) > 0 ? "Maximum" : "Minimum";
    // Wert J_0(s) = α·(e^(−s) + s − 1)
    const exv = exAdd(exE(al, -sInt), ex(qMul(al, Qn(sInt - 1))));
    valInp = exInp(exv); valTex = exTex(exv);
    F0txt = exText(ex(qMul(al, Qn(1 - sInt))));
  }
  const FT = FTexT;
  const intro = `$f(t)=${fTexT}$. Eine Stammfunktion von f ist $F(t)=${FT}$.`;
  const keys: Keys = { exp: true, powers: true, fraction: true };
  const t1 = step(
    `${intro} Bestimme die Extremstelle von $J_0(x)=\\int_{0}^{x} f(t)\\,\\mathrm{d}t$.`,
    [{ t: "text", parts: ["x = ", TG(qInp(xs), ["x"], [], keys)] }],
    `Die e-Funktion ist nie null: Für welches $t$ wird die Klammer in $f(t)=${fTexT}$ null?`,
    `x = ${qText(xs)}`,
    [W("Nullstelle", "Der Faktor mit e^(−t) ist immer positiv; die Klammer wird null.", `f(x)=0\\ \\Rightarrow\\ x=${qTex(xs)}`)],
  );
  const t2 = step(
    `Welche Art von Extremstelle liegt bei $x=${qText(xs)}$ vor?`,
    [mcq(rng, art, [{ text: art === "Maximum" ? "Minimum" : "Maximum", message: "Prüfe das Vorzeichen von f vor und hinter der Stelle.", why: "Wechselt f von + nach −, hat J_0 ein Maximum, sonst ein Minimum.", next: "Setze einen Wert links und einen rechts der Stelle in f ein.", tag: "falsche Extremart", short: "Vorzeichenwechsel." }, { text: "keine Extremstelle", message: "f wechselt dort das Vorzeichen.", why: "Bei Vorzeichenwechsel von f ändert J_0 die Richtung.", next: "Prüfe f links und rechts der Stelle.", tag: "falsche Extremart", short: "Vorzeichenwechsel." }], 3)],
    `Prüfe das Vorzeichen von $f$ links und rechts von $x=${qText(xs)}$: Wechselt es von plus nach minus oder umgekehrt?`,
    art,
    [W("Vorzeichenwechsel", art === "Maximum" ? "f wechselt von + nach −." : "f wechselt von − nach +.", "J_{0}'=f")],
  );
  const t3 = step(
    `Gib den Wert $J_0(${qText(xs)})$ exakt an.`,
    [{ t: "text", parts: [`$J_0(${qText(xs)})=$ `, TG(valInp, ["x"], [], keys, { exact: true })] }],
    `Setze $x=${qText(xs)}$ und $x=0$ in die gegebene Stammfunktion ein: Was ergibt die Differenz?`,
    `J = ${MINUS(valInp)}`,
    [W("Hauptsatz", "Obere minus untere Grenze.", `J_{0}(${qTex(xs)})=F\\left(${qTex(xs)}\\right)-F(0)=${valTex}`)],
  );
  t3.hintRetry = `$F(0)=${F0txt}$. Setze dann $x=${qText(xs)}$ in $F$ ein und subtrahiere.`;
  return { steps: [t1, t2, t3], context: fam };
}
const qDiv1 = (k: Q): Q => Qn(k.d, k.n);

intfktBlocks2.push(blk("intfkt-extremstelle", byLevel((_l, r) => retry(() => extremLvl12(r, 1)), (_l, r) => retry(() => extremLvl12(r, 2)), (_l, r) => retry(() => extremLvl3(r)))));
