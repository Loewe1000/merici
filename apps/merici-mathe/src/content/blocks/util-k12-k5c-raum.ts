// Jahrgang 12/13 · Kapitel 5.5/5.6 (Datei k12-k5c): lage-vier-faelle, lage-quader (Schrägbild coord3, Quader/Würfel mit Ecken A–H).
// Siehe scratchpad q/DESIGN-KAP5.md, 5.5 und 5.6. Lage und Schnittpunkt immer über classifyPair/intersect (nie von Hand).

import { cleanFig, Wfig } from "./util-k12-k5s";
import type { BlockDef, Content, Rng } from "../types";
import {
  N, abLine, addV, box3, cl, fm, mt, mulV, mx, pick, randInt, shuffle, space, step, subV, tn, tp, texVec, ptInput, text, n2V, multiFixed, classifyPair, intersect, midV, crossV, isZeroV, type V3,
} from "./util-k12-k5";
import {
  W, ROWN, mergeSteps, regIn, rTex, lin2Tex, mis, misList, lageChoice, LAGE_TXT, lageFormula, lgsRows, lgsG, rTxt, fracSlot, type Draft, type PairKind, type Row,
} from "./util-k12-k5c";
import { solveW, paraWrongs, type Names } from "./util-k12-k5c-lgs";

export const raumBlocks: BlockDef[] = [];
const reg = regIn(raumBlocks);
/** Zahl im Tipp: Negatives in Klammern, sonst Klartext */
const pf = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
/** dieselbe Skizze wie in der Aufgabe an die letzte Lösungsweg-Zeile hängen (Regel 7.1) */
function withFig<T extends ReturnType<typeof step>>(steps: T[], fig: Content | null, text: string): T[] {
  const last = steps[steps.length - 1];
  last.worked = [...(last.worked ?? []), ...(fig ? [Wfig("Skizze", text, fig)] : [])];
  return steps;
}

// ---------------------------------------------------------------------------
// Quader: A im Ursprung, B auf x₁, D auf x₂, E auf x₃ (wie in Teil A)

const NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"];
function cuboid(a: number, b: number, c: number): Record<string, V3> {
  const A: V3 = [0, 0, 0], B: V3 = [a, 0, 0], D: V3 = [0, b, 0], C: V3 = [a, b, 0];
  const up = (P: V3): V3 => [P[0], P[1], c];
  return { A, B, C, D, E: up(A), F: up(B), G: up(C), H: up(D) };
}
const EDGES: [string, string][] = [["A", "B"], ["B", "C"], ["D", "C"], ["A", "D"], ["E", "F"], ["F", "G"], ["H", "G"], ["E", "H"], ["A", "E"], ["B", "F"], ["C", "G"], ["D", "H"]];
const FACES: string[][] = [["A", "B", "C", "D"], ["E", "F", "G", "H"], ["A", "B", "F", "E"], ["D", "C", "G", "H"], ["A", "D", "H", "E"], ["B", "C", "G", "F"]];
function figCuboid(V: Record<string, V3>, extra: { at: V3; label: string; color?: "coral" | "accent" | "muted" }[] = []): Content | null {
  const hi = V.G;
  const fig = space({ segments: box3([0, 0, 0], hi), points: [...NAMES.map((n) => ({ at: V[n], label: n })), ...extra.map((p) => ({ at: p.at, label: p.label, color: p.color ?? "coral" }))] });
  return cleanFig(fig as never) as unknown as Content | null;
}
const sizeTxt = (a: number, b: number, c: number): string => (a === b && b === c ? `Würfel ABCDEFGH mit der Kantenlänge ${a} LE` : `Quader ABCDEFGH mit AB = ${a} LE, AD = ${b} LE und AE = ${c} LE`);
const SETUP = "A liegt im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse und E auf der x₃-Achse.";

interface Pt { P: V3; d: string; kind: "ecke" | "kante" | "flaeche" }
function pointSet(V: Record<string, V3>, o: { mids?: boolean; faces?: boolean }): Pt[] {
  const out: Pt[] = NAMES.map((n) => ({ P: V[n], d: n, kind: "ecke" as const }));
  if (o.mids) for (const [x, y] of EDGES) out.push({ P: midV(V[x], V[y]) as V3, d: `die Mitte von ${x}${y}`, kind: "kante" });
  if (o.faces) for (const f of FACES) out.push({ P: midV(V[f[0]], V[f[2]]) as V3, d: `den Mittelpunkt der Fläche ${f.join("")}`, kind: "flaeche" });
  return out;
}
const lineOf = (p: Pt, q: Pt) => ({ p: p.P, u: subV(q.P, p.P) as V3 });
const sameLine = (g: { p: V3; u: V3 }, h: { p: V3; u: V3 }): boolean => classifyPair(g, { q: h.p, v: h.u }) === "identisch";

/** zwei verschiedene Geraden durch je zwei Punkte der Menge mit der gewünschten Lage */
function pairOfKind(rng: Rng, pts: Pt[], kind: PairKind, filter?: (g: [Pt, Pt], h: [Pt, Pt], S?: V3) => boolean): { g: [Pt, Pt]; h: [Pt, Pt] } | null {
  for (let tries = 0; tries < 800; tries++) {
    const g = shuffle(rng, pts).slice(0, 2) as [Pt, Pt], h = shuffle(rng, pts).slice(0, 2) as [Pt, Pt];
    const lg = lineOf(...g), lh = lineOf(...h);
    if (isZeroV(lg.u) || isZeroV(lh.u)) continue;
    const k = classifyPair(lg, { q: lh.p, v: lh.u });
    if (kind === "identisch" ? !(k === "identisch") : k !== kind) continue;
    if (kind !== "identisch" && sameLine(lg, lh)) continue;
    const S = kind === "schneidend" ? intersect(lg, { q: lh.p, v: lh.u })?.S : undefined;
    if (filter && !filter(g, h, S)) continue;
    return { g, h };
  }
  return null;
}

// ===========================================================================
// 1. lage-vier-faelle

const DIMS = [[4, 4, 4], [3, 3, 3], [2, 2, 2], [4, 3, 2], [3, 4, 5], [2, 3, 4], [5, 4, 3], [6, 4, 2], [5, 3, 4]] as const;
const LAGE_SHORT: Record<PairKind, string> = LAGE_TXT;
const LAGE_ORDER4: PairKind[] = ["parallel", "schneidend", "windschief", "identisch"];
const nm2 = (g: [Pt, Pt]) => `${g[0].d}${g[1].d}`;

function vfLv1(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, DIMS);
  const V = cuboid(a, b, c);
  const fig = figCuboid(V);
  if (!fig) return null;
  const pts = pointSet(V, {}).filter((p) => p.kind === "ecke");
  const edgePts = (e: [string, string]): [Pt, Pt] => [pts.find((p) => p.d === e[0])!, pts.find((p) => p.d === e[1])!];
  const kinds: PairKind[] = ["parallel", "schneidend", "windschief"];
  const picks: { g: [Pt, Pt]; h: [Pt, Pt]; kind: PairKind }[] = [];
  for (const k of kinds) {
    let found: { g: [Pt, Pt]; h: [Pt, Pt] } | null = null;
    for (let t = 0; t < 400 && !found; t++) {
      const e1 = pick(rng, EDGES), e2 = pick(rng, EDGES);
      if (e1 === e2) continue;
      const g = edgePts(rng() < 0.5 ? e1 : [e1[1], e1[0]]), h = edgePts(rng() < 0.5 ? e2 : [e2[1], e2[0]]);
      const lg = lineOf(...g), lh = lineOf(...h);
      if (classifyPair(lg, { q: lh.p, v: lh.u }) === k && !picks.some((p) => nm2(p.g) === nm2(g) && nm2(p.h) === nm2(h))) found = { g, h };
    }
    if (!found) return null;
    picks.push({ ...found, kind: k });
  }
  const order = shuffle(rng, picks);
  const left = order.map((p) => `${nm2(p.g)} und ${nm2(p.h)}`);
  const right = LAGE_ORDER4.map((k) => LAGE_SHORT[k]);
  const answer = order.map((p) => LAGE_ORDER4.indexOf(p.kind));
  const mistakes: { left: number; right: number; message: string }[] = [];
  order.forEach((p, i) => LAGE_ORDER4.forEach((k, j) => {
    if (k === p.kind) return;
    mistakes.push({ left: i, right: j, message: edgeMsg(k, p.kind, p.g, p.h) });
  }));
  const s = step("Ordne jedem Geradenpaar seine Lage zu. Eine Lage bleibt übrig.", [{ t: "match", left, right, answer, mistakes }], "Laufen die beiden Kanten in dieselbe Richtung? Wenn nicht: Haben sie eine gemeinsame Ecke?", order.map((p, i) => `${left[i]}: ${LAGE_SHORT[p.kind]}`).join("; "), order.map((p) => W(`${nm2(p.g)} und ${nm2(p.h)}`, p.kind === "parallel" ? "Gleiche Richtung, verschiedene Kanten: parallel." : p.kind === "schneidend" ? "Die Kanten haben eine gemeinsame Ecke: Sie schneiden sich." : "Verschiedene Richtungen und kein gemeinsamer Punkt: windschief.", lageFormula(nm2(p.g), nm2(p.h), p.kind))));
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP} Gemeint sind die Geraden durch die genannten Ecken.`), fig], steps: withFig([s], fig, "Im Schrägbild sind die Geraden durch die genannten Ecken eingezeichnet; die Lage liest man an Richtung und gemeinsamem Punkt ab."), context: `vf1-${a}${b}${c}` };
}
function edgeMsg(chosen: PairKind, actual: PairKind, g: [Pt, Pt], h: [Pt, Pt]): string {
  if (actual === "parallel") return chosen === "identisch" ? `${nm2(g)} und ${nm2(h)} sind zwei verschiedene Kanten: Die Geraden fallen nicht zusammen.` : `${nm2(g)} und ${nm2(h)} laufen in dieselbe Richtung: Die Geraden sind parallel und schneiden sich nirgends.`;
  if (chosen === "parallel") return `${nm2(g)} und ${nm2(h)} laufen in verschiedene Richtungen: Die Geraden sind nicht parallel.`;
  if (chosen === "identisch") return `${nm2(g)} und ${nm2(h)} sind verschiedene Geraden.`;
  return actual === "schneidend" ? `${nm2(g)} und ${nm2(h)} haben eine gemeinsame Ecke: Die Geraden haben einen gemeinsamen Punkt.` : `${nm2(g)} und ${nm2(h)} laufen in verschiedene Richtungen und treffen sich nirgends: Sie sind windschief.`;
}

function vfLv2(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, DIMS);
  const V = cuboid(a, b, c);
  const fig = figCuboid(V);
  if (!fig) return null;
  const pts = pointSet(V, {}).filter((p) => p.kind === "ecke");
  const kind = pick(rng, ["parallel", "schneidend", "windschief", "parallel", "windschief"] as PairKind[]);
  const pr = pairOfKind(rng, pts, kind);
  if (!pr) return null;
  const { g, h } = pr;
  const u = subV(g[1].P, g[0].P) as V3, v = subV(h[1].P, h[0].P) as V3;
  const mkV = (gp: [Pt, Pt], w: V3) => {
    const na = gp[0].d, nb = gp[1].d;
    const wr = [{ v: mulV(w, -1), message: `Das ist der Gegenvektor (von ${nb} nach ${na}); „Spitze minus Fuß“ heißt ${nb} − ${na}.` }, { v: addV(gp[0].P, gp[1].P), message: "Du hast addiert; ein Verbindungsvektor entsteht durch Subtrahieren." }];
    return step(`Bestimme den Verbindungsvektor ${na}${nb}.`, [mx().t(`\\overrightarrow{${na}${nb}}=`).col(w, { wrongs: wr as never, width: 3 }).done()], `${nb} liegt bei (${gp[1].P.map(fm).join(" | ")}), ${na} bei (${gp[0].P.map(fm).join(" | ")}). Wie rechnest du ${nb} − ${na}?`, colTxt(w), [
      W("Verbindungsvektor", "Spitze minus Fuß.", abLine(na, nb, gp[0].P, gp[1].P)),
    ]);
  };
  const s3 = step(`Wie liegen die Geraden ${nm2(g)} und ${nm2(h)} zueinander?`, [lageChoice(rng, kind, { kinds: ["parallel", "schneidend", "windschief"], fig: true })], "Sind die Richtungsvektoren in allen 3 Komponenten Vielfache? Wenn nicht: Haben die Geraden einen gemeinsamen Punkt?", LAGE_TXT[kind], [
    W("Lage", kind === "parallel" ? `Die Richtungsvektoren sind kollinear, ${g[0].d} liegt nicht auf ${nm2(h)}.` : kind === "schneidend" ? "Die Richtungsvektoren sind nicht kollinear und die Geraden haben einen gemeinsamen Punkt." : "Die Richtungsvektoren sind nicht kollinear und die Geraden haben keinen gemeinsamen Punkt.", lageFormula(nm2(g), nm2(h), kind)),
  ]);
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP}`), fig], steps: withFig([mergeSteps(`Bestimme die Verbindungsvektoren ${g[0].d}${g[1].d} und ${h[0].d}${h[1].d}.`, [mkV(g, u), mkV(h, v)], { inline: true, hint: `Wie kommst du von ${g[0].d}(${g[0].P.map(fm).join(" | ")}) zu ${g[1].d}(${g[1].P.map(fm).join(" | ")})?`, explanation: `${g[0].d}${g[1].d} = ${colTxt(u)}, ${h[0].d}${h[1].d} = ${colTxt(v)}` }), s3], fig, "Im Schrägbild erkennt man Richtung und Lage der beiden Geraden durch die genannten Ecken."), context: `vf2-${kind}` };
}

function vfLv3(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, DIMS);
  const V = cuboid(a, b, c);
  const fig = figCuboid(V);
  if (!fig) return null;
  const pts = pointSet(V, {}).filter((p) => p.kind === "ecke");
  const kinds: PairKind[] = shuffle(rng, ["parallel", pick(rng, ["schneidend", "windschief", "identisch"] as PairKind[]), pick(rng, ["schneidend", "windschief", "identisch"] as PairKind[])] as PairKind[]);
  const prs: { g: [Pt, Pt]; h: [Pt, Pt]; kind: PairKind }[] = [];
  for (const k of kinds) {
    let pr: { g: [Pt, Pt]; h: [Pt, Pt] } | null = null;
    if (k === "identisch") {
      const e = pick(rng, EDGES);
      const p1 = pts.find((p) => p.d === e[0])!, p2 = pts.find((p) => p.d === e[1])!;
      pr = { g: [p1, p2], h: [p2, p1] };
    } else pr = pairOfKind(rng, pts, k);
    if (!pr || prs.some((q) => nm2(q.g) === nm2(pr!.g) && nm2(q.h) === nm2(pr!.h))) return null;
    prs.push({ ...pr, kind: k });
  }
  const STM = ["Die Geraden sind parallel.", "Die Geraden haben einen gemeinsamen Punkt.", "Die Geraden haben keinen gemeinsamen Punkt."];
  const right = (k: PairKind): number[] => (k === "parallel" ? [0, 2] : k === "identisch" ? [0, 1] : k === "schneidend" ? [1] : [2]);
  const stepFor = (p: { g: [Pt, Pt]; h: [Pt, Pt]; kind: PairKind }) => {
    const R = right(p.kind);
    const nmG = nm2(p.g), nmH = nm2(p.h);
    const why = (i: number, inR: boolean): string => {
      if (i === 0) return inR ? `${nmG} und ${nmH} haben kollineare Richtungsvektoren: Die Geraden sind parallel.` : `${nmG} und ${nmH} haben nicht kollineare Richtungsvektoren: Die Geraden sind nicht parallel.`;
      if (i === 1) return inR ? `${nmG} und ${nmH} haben mindestens einen Punkt gemeinsam.` : `${nmG} und ${nmH} haben keinen Punkt gemeinsam.`;
      return inR ? `${nmG} und ${nmH} haben keinen Punkt gemeinsam${p.kind === "windschief" ? ": Sie sind windschief" : ": Sie sind parallel und verschieden"}.` : `${nmG} und ${nmH} haben einen gemeinsamen Punkt.`;
    };
    const ch = multiFixed(STM.map((t, i) => ({ text: t, message: why(i, R.includes(i)) })), R);
    return step(`Welche Aussagen treffen auf die Geraden ${nmG} und ${nmH} zu? Es können mehrere stimmen.`, [ch], `Sind die Richtungsvektoren von ${nmG} und ${nmH} Vielfache? Haben die Geraden einen gemeinsamen Punkt?`, R.map((i) => STM[i]).join(" · "), [
      W(`${nmG} und ${nmH}`, p.kind === "parallel" ? "Parallel und verschieden: Aussage 1 und 3." : p.kind === "identisch" ? "Identisch: parallel und alle Punkte gemeinsam: Aussage 1 und 2." : p.kind === "schneidend" ? "Schneidend: nur Aussage 2." : "Windschief: nur Aussage 3.", lageFormula(nmG, nmH, p.kind)),
    ]);
  };
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP}`), fig], steps: withFig(prs.map(stepFor), fig, "Im Schrägbild sind die Geraden durch die genannten Ecken zu sehen; die Aussagen beschreiben ihre Lage."), context: `vf3-${prs.map((p) => p.kind[0]).join("")}` };
}
const colTxt = (v: readonly number[]) => `(${v.map(fm).join(" | ")})ᵀ`;
reg("lage-vier-faelle", vfLv1, vfLv2, vfLv3);

// ===========================================================================
// 2. lage-quader

const CUBES: [number, number, number][] = [[4, 4, 4], [6, 6, 6], [4, 4, 4], [4, 6, 4], [6, 4, 4], [4, 4, 6], [6, 4, 6], [2, 2, 2]];
const lineSentence = (nm: string, g: [Pt, Pt]) => `${nm} geht durch ${g[0].d} und ${g[1].d}.`;

function qdLv1(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, CUBES);
  const V = cuboid(a, b, c);
  const fig = figCuboid(V);
  if (!fig) return null;
  const corners = pointSet(V, {});
  const X = pick(rng, corners);
  const others = corners.filter((p) => p !== X);
  const Y1 = pick(rng, others), Y2 = pick(rng, others);
  if (Y1 === Y2) return null;
  const mkOrder = (Y: Pt): [Pt, Pt] => (rng() < 0.5 ? [X, Y] : [Y, X]);
  const g = mkOrder(Y1), h = mkOrder(Y2);
  const lg = lineOf(...g), lh = lineOf(...h);
  if (classifyPair(lg, { q: lh.p, v: lh.u }) !== "schneidend" || sameLine(lg, lh)) return null;
  const itx = intersect(lg, { q: lh.p, v: lh.u });
  if (!itx || n2V(subV(itx.S, X.P)) > 1e-9) return null;
  const u = lg.u, v = lh.u;
  const mkV = (gp: [Pt, Pt], w: V3, nmV: string) => step(`Bestimme den Verbindungsvektor ${gp[0].d}${gp[1].d} (Richtungsvektor von ${nmV}).`, [mx().t(`\\overrightarrow{${gp[0].d}${gp[1].d}}=`).col(w, { wrongs: [{ v: mulV(w, -1), message: `Das ist der Gegenvektor (von ${gp[1].d} nach ${gp[0].d}); „Spitze minus Fuß“ heißt ${gp[1].d} − ${gp[0].d}.` }] as never, width: 3 }).done()], `${gp[1].d} liegt bei (${gp[1].P.map(fm).join(" | ")}), ${gp[0].d} bei (${gp[0].P.map(fm).join(" | ")}). Wie rechnest du ${gp[1].d} − ${gp[0].d}?`, colTxt(w), [
    W("Verbindungsvektor", "Spitze minus Fuß.", abLine(gp[0].d, gp[1].d, gp[0].P, gp[1].P)),
  ]);
  const s3 = step("Die beiden Geraden schneiden sich in einer Ecke. Gib den Schnittpunkt an.", [ptInput(X.P, { name: "S", wrongs: [{ v: Y1.P, message: `Das ist die Ecke ${Y1.d}; sie liegt nur auf einer der beiden Geraden.` }, { v: Y2.P, message: `Das ist die Ecke ${Y2.d}; sie liegt nur auf einer der beiden Geraden.` }] })], "Welche der genannten Ecken liegt auf beiden Geraden?", `S(${X.P.map(fm).join(" | ")})`, [
    W("Gemeinsame Ecke", `Beide Geraden gehen durch ${X.d}.`, `S=${X.d}\\left(${X.P.map(tn).join("\\,|\\,")}\\right)`),
  ]);
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP}`), fig, text(`${lineSentence("g", g)} ${lineSentence("h", h)}`)], steps: withFig([mergeSteps(`Bestimme die Verbindungsvektoren ${g[0].d}${g[1].d} (Richtungsvektor von g) und ${h[0].d}${h[1].d} (Richtungsvektor von h).`, [mkV(g, u, "g"), mkV(h, v, "h")], { inline: true, hint: `Wie kommst du von ${g[0].d}(${g[0].P.map(fm).join(" | ")}) zu ${g[1].d}(${g[1].P.map(fm).join(" | ")})?`, explanation: `${g[0].d}${g[1].d} = ${colTxt(u)}, ${h[0].d}${h[1].d} = ${colTxt(v)}` }), s3], fig, "Im Schrägbild schneiden sich die Geraden in der gemeinsamen Ecke."), context: "qd1" };
}

interface Cx { g: [Pt, Pt]; h: [Pt, Pt]; S: V3; r: number; s: number }
function crossInCuboid(rng: Rng, V: Record<string, V3>): Cx | null {
  const pts = pointSet(V, { mids: true, faces: rng() < 0.35 });
  const pr = pairOfKind(rng, pts, "schneidend", (g, h, S) => {
    if (!S) return false;
    const lg = lineOf(...g), lh = lineOf(...h);
    const it = intersect(lg, { q: lh.p, v: lh.u });
    if (!it) return false;
    const half = (x: number) => Math.abs(2 * x - Math.round(2 * x)) < 1e-9;
    if (!half(it.r) || !half(it.s)) return false;
    if (Math.abs(it.r) > 3 || Math.abs(it.s) > 3 || it.r === 0 || it.s === 0) return false;
    if (g[0].kind === "ecke" && g[1].kind === "ecke" && h[0].kind === "ecke" && h[1].kind === "ecke") return false;
    // S ist kein Punkt, durch den eine der Geraden laut Beschreibung geht
    if ([g[0], g[1], h[0], h[1]].some((p) => n2V(subV(p.P, S)) < 1e-9)) return false;
    const inside = S.every((x, i) => x >= -1e-9 && x <= V.G[i] + 1e-9);
    const isCorner = Object.values(V).some((P) => n2V(subV(P, S)) < 1e-9);
    return inside && !isCorner;
  });
  if (!pr) return null;
  const it = intersect(lineOf(...pr.g), { q: lineOf(...pr.h).p, v: lineOf(...pr.h).u })!;
  return { ...pr, S: it.S, r: it.r, s: it.s };
}
const descr = (p: Pt): string => p.d;
const lineSen2 = (nm: string, g: [Pt, Pt]) => `${nm} geht durch ${descr(g[0])} und ${descr(g[1])}.`;

function qdLv2(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, CUBES);
  const V = cuboid(a, b, c);
  const fig = figCuboid(V);
  if (!fig) return null;
  const cx = crossInCuboid(rng, V);
  if (!cx) return null;
  const { g, h, S, r, s } = cx;
  const lg = lineOf(...g), lh = lineOf(...h);
  const nm: Names = ["r", "s"];
  const mkV = (gp: [Pt, Pt], w: V3, nmV: string) => step(`Bestimme den Richtungsvektor ${nmV} der Geraden ${nmV === "u" ? "g" : "h"} (vom ersten zum zweiten Punkt).`, [mx().t(`\\vec{${nmV}}=`).col(w, { wrongs: [{ v: mulV(w, -1), message: "Das ist der Gegenvektor: gerechnet wurde erster Punkt minus zweiter Punkt." }, { v: addV(gp[0].P, gp[1].P), message: "Du hast addiert; ein Verbindungsvektor entsteht durch Subtrahieren." }] as never, width: 3 }).done()], `${gp[1].d}(${gp[1].P.map(fm).join(" | ")}) minus ${gp[0].d}(${gp[0].P.map(fm).join(" | ")}): Wie lautet der Verbindungsvektor?`, colTxt(w), [
    W("Richtungsvektor", "Spitze minus Fuß; die Koordinaten der Mitten sind Mittelwerte.", `\\vec{${nmV}}=${texVec(gp[1].P)}-${texVec(gp[0].P)}=${texVec(w)}`),
  ]);
  const pair = { p: lg.p, u: lg.u, q: lh.p, v: lh.u };
  const rows: Row[] = lgsRows(pair);
  const iA = [0, 1, 2].filter((i) => [0, 1, 2].filter((j) => j !== i).every(() => true)).find((i) => {
    const [x, y] = [0, 1, 2].filter((j) => j !== i);
    return rows[x].a * rows[y].b - rows[y].a * rows[x].b !== 0;
  });
  if (iA === undefined) return null;
  const [iX, iY] = [0, 1, 2].filter((j) => j !== iA);
  const shortPt = (p: Pt): string => p.kind === "ecke" ? p.d : p.kind === "kante" ? `Mitte ${p.d.slice(-2)}` : `Mitte der Fläche ${p.d.slice(-4)}`;
  const hintSolve = (() => {
    const iOnlyS = [iX, iY].find((i) => rows[i].a === 0);
    if (iOnlyS !== undefined) return `In Zeile ${ROWN[iOnlyS]} steht nur s. Welches s folgt daraus, und wie bekommst du dann r?`;
    const iOnlyR = [iX, iY].find((i) => rows[i].b === 0);
    if (iOnlyR !== undefined) return `In Zeile ${ROWN[iOnlyR]} steht nur r. Wie bekommst du r allein?`;
    return `In den Zeilen ${ROWN[iX]} und ${ROWN[iY]} stehen r und s. Wie entfernst du s, um r zu bekommen?`;
  })();
  const f3 = mx().t("r="); fracSlot(f3, r);
  const f4 = mx().t("s="); fracSlot(f4, s);
  const sysTex = lgsG(rows, { names: nm });
  const s3 = step(`Setze die Geraden gleich: g: x = P + r·u und h: x = Q + s·v. Löse mit den Zeilen ${ROWN[iX]} und ${ROWN[iY]}. Bestimme r.`, [mt(`\\vec{p}=${texVec(lg.p)},\\quad\\vec{q}=${texVec(lh.p)}`), sysTex, f3.done()], hintSolve, `r = ${rTxt(r)}`, solveW(rows, iX, iY, r, s, nm));
  const s4 = step(`Bestimme s aus denselben beiden Zeilen.`, [f4.done()], `Mit r = ${rTxt(r)}: Welche Zeile liefert s?`, `s = ${rTxt(s)}`, solveW(rows, iX, iY, r, s, nm));
  const s5 = {
    ...step("Berechne den Schnittpunkt S.", [ptInput(S, { name: "S", wrongs: [{ v: lh.p, message: "Das ist der Startpunkt von h. Setze s ein." }, { v: lg.p, message: "Das ist der Startpunkt von g. Setze r ein." }] })], `Setz dein r in die erste Zeile von g ein. Welchen Punkt erhältst du?`, `S(${S.map(fm).join(" | ")})`, [
      W("Einsetzen", "r in die Gleichung von g einsetzen.", `\\overrightarrow{OS}=${texVec(lg.p)}+${rTex(r) === "1" ? "" : `${r < 0 ? `\\left(${rTex(r)}\\right)` : rTex(r)}\\cdot `}${texVec(lg.u)}=${texVec(S)}`),
    ]),
    ...(S.some((x) => [r, lg.p[0], lg.u[0]].some((y) => cl(x) === cl(y))) ? {} : { hintRetry: `Ersetze r durch ${rTxt(r)}: In der ersten Zeile von g steht dann ${pf(lg.p[0])} + ${rTxt(r)} · ${pf(lg.u[0])}.` }),
  };
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP}`), fig, text(`${lineSen2("g", g)} ${lineSen2("h", h)} Die Geraden schneiden sich.`)], steps: withFig([mergeSteps("Bestimme die Richtungsvektoren u der Geraden g und v der Geraden h (jeweils vom ersten zum zweiten Punkt).", [mkV(g, lg.u, "u"), mkV(h, lh.u, "v")], { inline: true, hint: `Punktpaare: ${shortPt(g[0])} und ${shortPt(g[1])}; ${shortPt(h[0])} und ${shortPt(h[1])}. Wie bildest du beide Differenzen?`, explanation: `u = ${colTxt(lg.u)}, v = ${colTxt(lh.u)}` }), s3, s4, s5], fig, "Im Schrägbild sieht man die beiden Geraden und ihren Schnittpunkt."), context: "qd2" };
}

function qdLv3(rng: Rng): Draft | null {
  const [a, b, c] = pick(rng, CUBES);
  const V = cuboid(a, b, c);
  const cx = crossInCuboid(rng, V);
  if (!cx) return null;
  const { g, h, S } = cx;
  // Kante XY, deren Mittelsenkrechtenebene S enthält: dann sind XS und YS gleich lang (gleichschenkliges Dreieck XYS)
  const cand: { X: string; Y: string; n: number; l: number }[] = [];
  for (const [x, y] of EDGES) {
    const k = [0, 1, 2].find((i) => V[x][i] !== V[y][i])!;
    const l = Math.abs(V[x][k] - V[y][k]);
    if (Math.abs(S[k] - (V[x][k] + V[y][k]) / 2) > 1e-9) continue;
    const n = n2V(subV(V[x], S));
    const rad = n - (l / 2) * (l / 2);
    const sq = Math.round(Math.sqrt(rad));
    if (rad > 0 && sq * sq !== rad && [4, 9, 16, 25].every((q) => rad % q !== 0) && Number.isInteger(n)) cand.push({ X: x, Y: y, n, l });
  }
  if (!cand.length) return null;
  const { X, Y, n, l } = pick(rng, cand);
  const half = l / 2;
  const rad = n - half * half;
  const fig = figCuboid(V, [{ at: S, label: "S" }]);
  if (!fig) return null;
  const XS = subV(S, V[X]);
  const sVec = step(`Bestimme den Verbindungsvektor ${X}S.`, [mx().t(`\\overrightarrow{${X}S}=`).col(XS, { wrongs: [{ v: mulV(XS, -1), message: `Das ist der Gegenvektor (von S nach ${X}); „Spitze minus Fuß“ heißt S − ${X}.` }] as never, width: 3 }).done()], `S liegt bei (${S.map(fm).join(" | ")}), ${X} bei (${V[X].map(fm).join(" | ")}). Wie rechnest du S − ${X}?`, colTxt(XS), [
    W("Verbindungsvektor", "Spitze minus Fuß.", abLine(X, "S", V[X], S).split("\\vec{s}").join("\\overrightarrow{OS}").split(`\\vec{${X.toLowerCase()}}`).join(`\\overrightarrow{O${X}}`)),
  ]);
  const f1 = mx().t(`\\begin{aligned}&\\left|\\overrightarrow{${X}S}\\right|^{2}\\\\&=${XS.map((x) => `${tp(x)}^{2}`).join("+")}=`).num(n, misList(n, [mis(cl(XS.reduce((s0, x) => s0 + Math.abs(x), 0)), "Das ist die Summe der Beträge. Jede Komponente wird quadriert und dann addiert.", "Quadriere jede Komponente und addiere.", 0, "qd.summe"), ...(Number.isInteger(Math.sqrt(n)) ? [] : [mis(cl(Math.sqrt(n), 3), "Das ist die Wurzel. Gefragt ist das Quadrat der Länge, also die Quadratsumme.", "Quadratsumme, ohne Wurzel.", 0, "qd.wurzel")])]), { width: 3, unit: "LE²" }).t("\\end{aligned}").done();
  const s1 = {
    ...step(`Das Dreieck ${X}${Y}S hat die Seiten ${X}S und ${Y}S gleich lang. Berechne das Quadrat der Länge von ${X}S.`, [f1], `Quadriere die 3 Komponenten von ${X}S und addiere sie. Was ergibt das?`, `|${X}S|² = ${n} LE²`, [
      W("Quadrat der Länge", "Quadratsumme der Komponenten (LE).", `\\left|\\overrightarrow{${X}S}\\right|^{2}=${XS.map((x) => `\\left(${tn(x)}\\,\\text{LE}\\right)^{2}`).join("+")}=${tn(n)}\\,\\text{LE}^{2}`),
    ]),
    ...(XS[0] === 0 || cl(XS[0] * XS[0]) === n ? {} : { hintRetry: `Rechne zuerst ${pf(XS[0])}² = ${pf(cl(XS[0] * XS[0]))}. Quadriere dann die zweite und dritte Komponente und addiere alles.` }),
  };
  const f2 = mx().t(`h^{2}=${tn(n)}-${tn(half)}^{2}=`).num(rad, misList(rad, [mis(n, "Das ist das Quadrat der Seite. Ziehe noch das Quadrat der halben Grundseite ab.", "Satz des Pythagoras im halben Dreieck: h² = Seite² − (halbe Basis)².", 0, "qd.ohne-abzug"), mis(cl(n - l * l), "Du hast die ganze Grundseite quadriert; im rechtwinkligen Teildreieck steht die halbe Grundseite.", "Halbiere die Grundseite vor dem Quadrieren.", 0, "qd.ganze-basis")]), { width: 3, unit: "LE²" }).done();
  const s2 = {
    ...step(`Die Grundseite ${X}${Y} ist ${l} LE lang. Berechne h², das Quadrat der Höhe über ${X}${Y} (Pythagoras im halben Dreieck).`, [f2], `Die Grundseite ${X}${Y} ist ${l} LE lang. Mit welcher Länge rechnest du im rechtwinkligen Halbdreieck?`, `h² = ${rad} LE²`, [
      W("Höhe", "Pythagoras im rechtwinkligen Halbdreieck mit der halben Grundseite.", `h^{2}=\\left|\\overrightarrow{${X}S}\\right|^{2}-\\left(\\frac{${tn(l)}\\,\\text{LE}}{2}\\right)^{2}=${tn(n)}\\,\\text{LE}^{2}-${tn(half * half)}\\,\\text{LE}^{2}=${tn(rad)}\\,\\text{LE}^{2}`),
    ]),
    hintRetry: `Rechne zuerst ${l} : 2 und quadriere das Ergebnis.`,
  };
  const fa = mx().t(`\\begin{aligned}&A=\\frac{1}{2}\\cdot ${tn(l)}\\,\\text{LE}\\cdot\\sqrt{${tn(rad)}}\\,\\text{LE}\\\\&=`);
  const i0 = fa.slots.length;
  fa.slots.push(N(half, [], { width: 2 }), N(rad, [], { width: 2 }));
  fa.tex += `\\slot{${i0}}\\sqrt{\\slot{${i0 + 1}}}\\,\\text{LE}^{2}\\end{aligned}`;
  fa.groups.push({ kind: "root", coef: i0, rad: i0 + 1, value: [half, rad], simplify: "remark" });
  const s3 = {
    ...step("Berechne die Fläche des Dreiecks als Wurzelterm (exakt).", [fa.done()], `Die Grundseite ist ${l} LE lang, die Höhe √${rad} LE. Was rechnest du für die Fläche?`, `A = ${half}√${rad} LE²`, [
      W("Fläche", "Grundseite mal Höhe geteilt durch 2.", `A=\\frac{${tn(l)}\\,\\text{LE}\\cdot\\sqrt{${tn(rad)}}\\,\\text{LE}}{2}=${tn(half)}\\sqrt{${tn(rad)}}\\,\\text{LE}^{2}`),
    ]),
    hintRetry: `Die Fläche ist halbe Grundseite mal Höhe. Setz ${l} und √${rad} ein.`,
  };
  return { intro: [text(`${sizeTxt(a, b, c)}. ${SETUP} ${lineSen2("g", g)} ${lineSen2("h", h)} Die Geraden schneiden sich in S(${S.map(fm).join(" | ")}).`), fig], steps: withFig([sVec, s1, s2, s3], fig, "Im Schrägbild sind der Schnittpunkt S und die Kante XY zu sehen; daraus ergibt sich das gleichschenklige Dreieck XYS."), context: "qd3" };
}
reg("lage-quader", qdLv1, qdLv2, qdLv3);
void ROWN; void lin2Tex; void crossV; void randInt; void paraWrongs;
