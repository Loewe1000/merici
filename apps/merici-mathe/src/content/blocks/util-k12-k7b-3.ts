// Jahrgang 12/13 · Kapitel 7.3 (Datei k12-k7b): abstand-wg-lage, abstand-wg-normalenvektor, abstand-wg-berechnen, abstand-wg-formel.
// Siehe scratchpad q/DESIGN-KAP7.md (7.3).

import { mergeSteps } from "./util-k12-k7a";
import type { BlockDef } from "../types";
import {
  kgInput2, W, cl, fm, mx, mt, step, tn, tp, pt, fe, numStep, formStep, ensure, givenLines, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec,
  al, gTex, diffRow, dotRows, lenRows, feIf, yesNo, pickFixed, pickShuffled, isSquare, vecInput, formField, lin2, sqrtForm, singleFixed, withRetry, type V3, type Content, type Opt5,
} from "./util-k12-k7b";
import { regIn, crossV, gcdV, isZeroV, randV, factorOf, isCollinear,  primitiveVec, texCrossNum, makePair, classifyPair, rowsFor, type PairKind, texLhs } from "./util-k12-k6";
import { makeSkew, perpList, qTex, qText, q as qn } from "./util-k12-k7";
import { add as qAdd, mul as qMul, div as qDiv, type Rat } from "@schule/luecken/src/content/exact";

import { fig, taskFig, workedFig, twoLinesFig, type P3 } from "./util-k12-k7-skizze";
import { pairFig, closestTs } from "./util-k12-k5r3d";

export const wg1Blocks: BlockDef[] = [];
/** zwei Geraden (Lage im Bild); Schnittpunkt S nur, wenn sie sich schneiden */
function lageFig(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }, kind: PairKind, names?: [string, string]) {
  const S = kind === "schneidend" ? (() => { const [t] = closestTs(g.p, g.u, h.q, h.v); return addV(g.p, mulV(g.u, t)) as V3; })() : undefined;
  if (kind === "identisch") {
    // dieselbe Gerade: gleich langes Stück, g durchgezogen (blau), h gestrichelt (orange) darüber; Namen an den beiden Enden
    const L = 2.5 / Math.sqrt(n2V(g.u));
    const A = addV(g.p, mulV(g.u, -L)) as P3, B = addV(g.p, mulV(g.u, L)) as P3;
    const [ng, nh] = names ?? ["g", "h"];
    return fig({ lines: [{ p: A, u: subV(B, A) as P3, ts: [0, 1], label: ng, color: "g1" }, { p: B, u: subV(A, B) as P3, ts: [0, 1], label: nh, color: "g2", dashed: true }] });
  }
  // windschief: Ausschnitt ohne Achsen, Blick so, dass sich g und h im Bild nicht scheinbar kreuzen
  // mit der kürzesten Verbindung (gestrichelt, ohne Namen): Sie hat eine Länge, die Geraden treffen sich nicht
  if (kind === "windschief") { const z = twoLinesFig(g, h, { ...(names ? { names } : {}), lot: ["", ""], zoom: true }); if (z) return z; }
  return pairFig(g, h, { names, ...(S ? { S } : {}) });
}
const LAGE_BILD: Record<PairKind, string> = { windschief: "g und h verlaufen aneinander vorbei, ohne sich zu treffen; die kürzeste Verbindung (gestrichelt) ist länger als 0.", parallel: "g und h verlaufen parallel.", schneidend: "g und h schneiden sich im Punkt S.", identisch: "g und h fallen zusammen (h gestrichelt)." };
const reg = regIn(wg1Blocks);
/** Zahl im Tipp, die einen Antwortwert (gleicher Betrag) verraten würde */
const clash = (x: number, banned: readonly number[]): boolean => banned.some((a) => Math.abs(Math.abs(x) - Math.abs(a)) < 1e-9);
/** Index, dessen Zahlen und Produkt keinen Antwortwert treffen (sonst -1) */
const safeProd = (a: readonly number[], b: readonly number[], banned: readonly number[]): number =>
  [0, 1, 2].findIndex((i) => !clash(a[i], banned) && !clash(b[i], banned) && !clash(a[i] * b[i], banned));

// ===========================================================================
// 1. abstand-wg-lage

const VERF = {
  hilfsebene: "Hilfsebene durch g, parallel zu h; Abstand eines Punktes von h dazu",
  lotverfahren: "Lotverfahren: Abstand eines Punktes von h zur Geraden g berechnen",
  null: "Der Abstand ist 0, weil die beiden Geraden gemeinsame Punkte haben",
} as const;
type VK = keyof typeof VERF;
const verfOf = (k: PairKind): VK => (k === "windschief" ? "hilfsebene" : k === "parallel" ? "lotverfahren" : "null");
const KIND_TXT: Record<PairKind, string> = { windschief: "windschief", parallel: "echt parallel", schneidend: "schneidend", identisch: "identisch" };

function verfMsg(chosen: VK, actual: PairKind): string {
  if (chosen === "lotverfahren") {
    return actual === "windschief" ? "Bei windschiefen Geraden gibt es keinen festen Abstand eines Punktes von der anderen Geraden: Dieses Verfahren passt nur bei parallelen Geraden."
      : "Die Geraden haben gemeinsame Punkte: Der Abstand ist 0, es muss nichts berechnet werden.";
  }
  if (chosen === "hilfsebene") {
    return actual === "parallel" ? "Bei parallelen Geraden ist die Ebene durch g parallel zu h nicht eindeutig: Man nimmt den Abstand eines Punktes von der anderen Geraden."
      : "Die Geraden haben gemeinsame Punkte: Der Abstand ist 0, es muss nichts berechnet werden.";
  }
  return actual === "windschief" ? "Windschiefe Geraden haben keinen gemeinsamen Punkt: Der Abstand ist nicht 0 und wird über eine Hilfsebene bestimmt."
    : "Parallele Geraden haben keinen gemeinsamen Punkt: Der Abstand ist nicht 0, sondern der Abstand eines Punktes von der anderen Geraden.";
}
function verfStep(rng: () => number, kind: PairKind, instr = "Welches Verfahren passt zur Lage von g und h?", dirs?: { u: V3; v: V3 }) {
  const right = verfOf(kind);
  const order = shuffle(rng, ["hilfsebene", "lotverfahren", "null"] as VK[]);
  const opts: Opt5[] = order.map((k) => (k === right ? { text: VERF[k] } : { text: VERF[k], message: verfMsg(k, kind), why: "Das Verfahren richtet sich nach der Lage der Geraden.", next: "Welche Lage haben g und h?", short: `Richtig: ${VERF[right]}` }));
  const hint = dirs ? `u$\\left(${dirs.u.map(tn).join("\\mid")}\\right)$ und v$\\left(${dirs.v.map(tn).join("\\mid")}\\right)$: Haben g und h einen gemeinsamen Punkt, gleiche Richtung oder keins von beidem?` : "Die Wahl des Verfahrens hängt von der Lage ab. Haben g und h einen gemeinsamen Punkt, gleiche Richtung oder keins von beidem?";
  return step(instr, [pickFixed(opts, order.indexOf(right), 0)], hint, VERF[right], [
    W("Lage und Verfahren", kind === "windschief" ? "g und h haben keinen gemeinsamen Punkt und sind nicht parallel." : kind === "parallel" ? "g und h sind echt parallel: kein gemeinsamer Punkt, aber gleiche Richtung." : "g und h haben gemeinsame Punkte.", `g\\text{ und }h\\text{ sind ${KIND_TXT[kind]}}`),
    W("Verfahren", VERF[right] + ".", right === "null" ? "d\\left(g;h\\right)=0\\text{ LE}" : right === "lotverfahren" ? "d\\left(g;h\\right)=d\\left(Q;g\\right)" : "d\\left(g;h\\right)=d\\left(Q;E\\right)"),
  ]);
}
function nullStep(rng: () => number, kind: PairKind, g: { p: V3; u: V3 }, h: { q: V3; v: V3 }) {
  const col = isCollinear(g.u, h.v);
  const k = factorOf(g.u, h.v);
  const iu = g.u.findIndex((x) => x !== 0);
  const ratio = iu >= 0
    ? `Der erste Faktor ist ${tn(h.v[iu])} : ${tn(g.u[iu])} = $${qTex(qDiv(qn(h.v[iu]), qn(g.u[iu])))}$. Prüfe, ob die anderen beiden Paare denselben Faktor ergeben.`
    : `Prüfe, ob v$\\left(${h.v.map(tn).join("\\mid")}\\right)$ ein Vielfaches von u$\\left(${g.u.map(tn).join("\\mid")}\\right)$ ist.`;
  return withRetry(step("Sind die Richtungsvektoren von g und h kollinear (ist einer ein Vielfaches des anderen)?", [yesNo(rng, "ja, kollinear", "nein, nicht kollinear", col ? "yes" : "no", col
    ? { message: `Es gilt v = ${fm(k ?? 0)}·u: Die Richtungsvektoren sind kollinear.`, next: "Prüfe, ob alle drei Komponenten denselben Faktor haben.", why: "Alle Komponenten von v sind dasselbe Vielfache der Komponenten von u.", short: "Richtig: ja, kollinear." }
    : { message: "Die Komponenten hängen nicht mit demselben Faktor zusammen: Die Richtungsvektoren sind nicht kollinear.", next: "Prüfe, ob alle drei Komponenten denselben Faktor haben.", why: "Mindestens eine Komponente passt nicht zum gemeinsamen Faktor.", short: "Richtig: nein, nicht kollinear." })], `u$\\left(${g.u.map(tn).join("\\mid")}\\right)$ und v$\\left(${h.v.map(tn).join("\\mid")}\\right)$: Haben alle drei Komponentenpaare denselben Faktor?`, col ? "ja" : "nein", [
    W("Verhältnisse der Komponenten", col ? "Alle Komponenten haben denselben Faktor." : "Die Faktoren der Komponenten sind verschieden.", col ? `\\vec{v}=${tn(k ?? 0)}\\cdot\\vec{u}` : "\\vec{v}\\neq k\\cdot\\vec{u}"),
    W("Lage", `Bei der Lage „${KIND_TXT[kind]}“ sind die Richtungsvektoren ${col ? "kollinear" : "nicht kollinear"}.`, `\\text{${KIND_TXT[kind]}}`),
  ]), ratio);
}
const KINDS_W = (rng: () => number, w: [number, number, number, number]): PairKind => {
  const x = rng() * (w[0] + w[1] + w[2] + w[3]);
  return x < w[0] ? "windschief" : x < w[0] + w[1] ? "parallel" : x < w[0] + w[1] + w[2] ? "schneidend" : "identisch";
};
function pairData(rng: () => number, kind: PairKind) {
  const pr = makePair(rng, kind, { range: 4, rMax: 2, sMax: 2, dMax: 2 });
  ensure(classifyPair(pr.g, pr.h) === kind, "Lage");
  return pr;
}
function lageLv1(rng: () => number) {
  const kind = KINDS_W(rng, [35, 25, 25, 15]);
  const pr = pairData(rng, kind);
  const sentence: Record<PairKind, string> = { windschief: "g und h sind zueinander windschief.", parallel: "g und h sind zueinander echt parallel.", schneidend: "g und h schneiden sich.", identisch: "g und h sind identisch." };
  const intro: Content[] = [givenLines([gTex("g", pr.g.p, pr.g.u, "s"), gTex("h", pr.h.q, pr.h.v, "t")]), { t: "text", parts: [sentence[kind]] }, ...taskFig(pairFig(pr.g, pr.h))];
  return { intro, steps: [verfStep(rng, kind, undefined, { u: pr.g.u, v: pr.h.v }), nullStep(rng, kind, pr.g, pr.h)], context: `lage1-${kind}` };
}

function eqRows(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }): { rows: string; lines: string[] } {
  const rs = rowsFor(g, h);
  const names = ["I", "II", "III"];
  const lines = rs.map((r, i) => `\\text{${names[i]}}\\quad&${lin2(r.a, -r.b)}=${tn(r.c)}`);
  return { rows: al(lines), lines };
}
interface Solved { s: Rat; t: Rat; third: number; value: Rat; c3: number }
function solve2(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }): Solved | null {
  const rs = rowsFor(g, h);
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) {
    const a1 = rs[i].a, b1 = -rs[i].b, a2 = rs[j].a, b2 = -rs[j].b;
    const D = a1 * b2 - a2 * b1;
    if (D === 0) continue;
    const s = qDiv(qn(rs[i].c * b2 - rs[j].c * b1), qn(D));
    const t = qDiv(qn(a1 * rs[j].c - a2 * rs[i].c), qn(D));
    const value = qAdd(qMul(qn(rs[k].a), s), qMul(qn(-rs[k].b), t));
    return { s, t, third: k, value, c3: rs[k].c };
  }
  return null;
}

const LAGE4 = ["parallel, aber verschieden", "identisch", "die Geraden schneiden sich", "windschief"];
const lage4Idx = (k: PairKind) => (k === "parallel" ? 0 : k === "identisch" ? 1 : k === "schneidend" ? 2 : 3);

function lageMsgs(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }, kind: PairKind): string[] {
  const col = isCollinear(g.u, h.v);
  const k = factorOf(g.u, h.v);
  const onG = factorOf(g.u, subV(h.q, g.p));
  const notCol = "Die Richtungsvektoren sind nicht kollinear: v ist kein Vielfaches von u.";
  const sol = !col ? solve2(g, h) : null;
  const rowName = (i: number) => ["I", "II", "III"][i];
  const m: string[] = [];
  // gewählt: parallel
  m.push(kind === "identisch" ? `Die Richtungsvektoren sind kollinear, aber der Stützpunkt von h liegt auf g (Stützpunkt = P ${(onG ?? 0) < 0 ? "−" : "+"} ${Math.abs(onG ?? 0) === 1 ? "" : `${fm(Math.abs(onG ?? 0))}·`}u): Die Geraden sind identisch.` : notCol);
  // gewählt: identisch
  m.push(kind === "parallel" ? "Der Stützpunkt von h liegt nicht auf g: Die Geraden sind parallel, aber verschieden." : notCol);
  // gewählt: schneiden sich
  m.push(col ? `Die Richtungsvektoren sind kollinear (v = ${fm(k ?? 0)}·u): Die Geraden haben keinen einzelnen Schnittpunkt.` : sol ? `Die Gleichungen ${["I", "II", "III"].filter((_, i) => i !== sol.third).join(" und ")} lassen sich erfüllen (s = ${qText(sol.s)}, t = ${qText(sol.t)}), die Gleichung ${rowName(sol.third)} aber nicht.` : "Das Gleichungssystem hat keine Lösung.");
  // gewählt: windschief
  m.push(col ? `Die Richtungsvektoren sind kollinear (v = ${fm(k ?? 0)}·u): Die Geraden sind parallel oder identisch, nicht windschief.` : sol ? `Alle drei Gleichungen sind für s = ${qText(sol.s)} und t = ${qText(sol.t)} erfüllt: Die Geraden schneiden sich.` : "Das Gleichungssystem hat eine Lösung: Die Geraden schneiden sich.");
  return m;
}

function lageWorked(g: { p: V3; u: V3 }, h: { q: V3; v: V3 }, kind: PairKind) {
  const k = factorOf(g.u, h.v);
  const onG = factorOf(g.u, subV(h.q, g.p));
  if (k !== null) {
    return [
      W("Richtungsvektoren", "Ist ein Richtungsvektor ein Vielfaches des anderen, sind die Geraden parallel oder identisch.", `\\vec{v}=${tn(k)}\\cdot\\vec{u}`),
      W("Stützpunkt prüfen", kind === "identisch" ? "Der Stützpunkt von h liegt auf g: Der Pfeil vom Stützpunkt von g dorthin ist ein Vielfaches von u." : "Der Stützpunkt von h liegt nicht auf g.", kind === "identisch" ? `\\overrightarrow{PQ}=${texVec(subV(h.q, g.p))}=${tn(onG ?? 0)}\\cdot\\vec{u}` : `\\overrightarrow{PQ}=${texVec(subV(h.q, g.p))}\\neq r\\cdot\\vec{u}`),
    ];
  }
  const { rows } = eqRows(g, h);
  const sol = solve2(g, h)!;
  const idx = ["I", "II", "III"];
  const used = idx.filter((_, i) => i !== sol.third).join(" und ");
  const out = [
    W("Richtungsvektoren", "Die Richtungsvektoren sind nicht kollinear: g und h sind nicht parallel.", `\\vec{v}\\neq k\\cdot\\vec{u}`),
    W("Gleichungssystem g(s) = h(t)", "Komponente für Komponente: s·u − t·v = Q − P.", rows),
    W(`${used} lösen`, "Aus zwei Gleichungen folgen s und t.", `s=${qTex(sol.s)},\\quad t=${qTex(sol.t)}`),
  ];
  const val = sol.value;
  out.push(W(`In ${idx[sol.third]} einsetzen`, kind === "schneidend" ? "Die dritte Gleichung stimmt auch: Die Geraden schneiden sich." : "Die dritte Gleichung stimmt nicht: Das System hat keine Lösung, die Geraden sind windschief.",
    kind === "schneidend" ? `${tn(rowsFor(g, h)[sol.third].a)}\\cdot ${qTex(sol.s)}${rowsFor(g, h)[sol.third].b <= 0 ? "+" : "-"}${tn(Math.abs(rowsFor(g, h)[sol.third].b))}\\cdot ${qTex(sol.t)}=${tn(sol.c3)}\\ \\checkmark`
      : `${qTex(val)}\\neq ${tn(sol.c3)}`));
  return out;
}

function lageLv2(rng: () => number) {
  const kind = KINDS_W(rng, [25, 30, 25, 20]);
  const pr = pairData(rng, kind);
  const g = pr.g, h = pr.h;
  const col = isCollinear(g.u, h.v);
  const intro: Content[] = [givenLines([gTex("g", g.p, g.u, "s"), gTex("h", h.q, h.v, "t")])];
  const iv = g.u.findIndex((x) => x !== 0);
  const retry1 = iv >= 0
    ? `Der Faktor der ersten Komponente ist ${tn(h.v[iv])} : ${tn(g.u[iv])} = $${qTex(qDiv(qn(h.v[iv]), qn(g.u[iv])))}$. Prüfe, ob die anderen beiden Paare denselben Faktor ergeben.`
    : `Prüfe, ob v$\\left(${h.v.map(tn).join("\\mid")}\\right)$ ein Vielfaches von u$\\left(${g.u.map(tn).join("\\mid")}\\right)$ ist.`;
  const s1 = withRetry(step("Sind die Richtungsvektoren von g und h kollinear (ist einer ein Vielfaches des anderen)?", [yesNo(rng, "ja, kollinear", "nein, nicht kollinear", col ? "yes" : "no", col
    ? { message: `Es gilt v = ${fm(factorOf(g.u, h.v) ?? 0)}·u: Die Richtungsvektoren sind kollinear.`, next: "Prüfe, ob alle Komponenten mit demselben Faktor zusammenhängen.", why: "Alle Komponenten von v sind dasselbe Vielfache der Komponenten von u.", short: "Richtig: ja, kollinear." }
    : { message: "Die Komponenten hängen nicht mit demselben Faktor zusammen: Die Richtungsvektoren sind nicht kollinear.", next: "Prüfe, ob alle Komponenten mit demselben Faktor zusammenhängen.", why: "Mindestens eine Komponente passt nicht zum gemeinsamen Faktor.", short: "Richtig: nein, nicht kollinear." })], `u$\\left(${g.u.map(tn).join("\\mid")}\\right)$ und v$\\left(${h.v.map(tn).join("\\mid")}\\right)$: Haben alle drei Komponentenpaare denselben Faktor?`, col ? "ja" : "nein", [
    W("Verhältnisse der Komponenten", col ? "Alle Komponenten haben denselben Faktor." : "Die Faktoren der Komponenten sind verschieden (oder eine Komponente passt nicht).", col ? `\\vec{v}=${tn(factorOf(g.u, h.v) ?? 0)}\\cdot\\vec{u}` : "\\vec{v}\\neq k\\cdot\\vec{u}"),
  ]), retry1);
  const ms = lageMsgs(g, h, kind);
  const right = lage4Idx(kind);
  const s2 = step("Wie liegen g und h zueinander?", [pickFixed(LAGE4.map((t, i) => (i === right ? { text: t } : { text: t, message: ms[i], why: "Die Lage folgt aus den Richtungsvektoren und, falls nötig, aus dem Gleichungssystem g(s) = h(t).", next: "Prüfe zuerst die Richtungsvektoren, dann das Gleichungssystem.", short: `Richtig: g und h sind ${KIND_TXT[kind]}.` })), right, 0)],
    `u$\\left(${g.u.map(tn).join("\\mid")}\\right)$ und v$\\left(${h.v.map(tn).join("\\mid")}\\right)$: Vergleiche die Richtungsvektoren, dann prüfe g(s) = h(t) auf eine Lösung.`, LAGE4[right], [...lageWorked(g, h, kind), ...workedFig("Kontrolle im Bild", `${LAGE_BILD[kind]} Das Bild lässt sich drehen.`, lageFig(g, h, kind))]);
  return { intro, steps: [s1, s2, verfStep(rng, kind, "Welches Verfahren passt zur Lage von g und h?", { u: g.u, v: h.v })], context: `lage2-${kind}` };
}

function lageLv3(rng: () => number) {
  // g ∥ i (verschieden), h schneidet g in S, h liegt nicht in der Ebene aus g und i ⇒ h und i windschief
  const v = retry(() => { const x = randV(rng, -3, 3, { maxZeros: 1 }); return isZeroV(x) ? null : x; });
  const m = pick(rng, [-2, -1, 1, 2]);
  const S = mulV(v, m);
  const u = retry(() => { const x = randV(rng, -2, 2, { maxZeros: 1 }); return isZeroV(x) || isCollinear(x, v) ? null : x; });
  const s0 = pick(rng, [-2, -1, 1, 2]);
  const P = subV(S, mulV(u, s0));
  const k = pick(rng, [-2, -1, 2, 3]);
  const wv = retry(() => { const x = randV(rng, -3, 3); return isZeroV(crossV(u, x)) || dotV(crossV(u, x), v) === 0 ? null : x; });
  const Pi = addV(P, wv);
  const iu = mulV(u, k);
  const Q: V3 = [0, 0, 0];
  if (P.some((x) => Math.abs(x) > 9) || Pi.some((x) => Math.abs(x) > 9)) return null;
  const roles = { A: { p: P, u }, B: { p: Pi, u: iu }, C: { p: Q, u: v } };
  // Namen zufällig
  const nm = shuffle(rng, ["g", "h", "i"]);
  const name = { A: nm[0], B: nm[1], C: nm[2] };
  const par = { A: "r", B: "s", C: "t" } as const;
  void par;
  ensure(classifyPair(roles.A, { q: roles.B.p, v: roles.B.u }) === "parallel", "Paar A,B");
  ensure(classifyPair(roles.A, { q: roles.C.p, v: roles.C.u }) === "schneidend", "Paar A,C");
  ensure(classifyPair(roles.B, { q: roles.C.p, v: roles.C.u }) === "windschief", "Paar B,C");
  const order = ["g", "h", "i"];
  const lines = order.map((n) => { const role = (["A", "B", "C"] as const).find((r) => name[r] === n)!; return { n, ...roles[role] }; });
  const par3 = ["s", "t", "r"];
  const intro: Content[] = [givenLines(lines.map((l, i) => (isZeroV(l.p) ? `${l.n}\\colon\\ \\vec{x}=${par3[i]}\\cdot ${texVec(l.u)}` : gTex(l.n, l.p, l.u, par3[i]))))];
  const pairs: [string, string][] = [["g", "h"], ["g", "i"], ["h", "i"]];
  const pairLabel = (a: string, b: string) => `${a} und ${b}`;
  const rel = (a: string, b: string): PairKind => { const A_ = lines.find((l) => l.n === a)!, B_ = lines.find((l) => l.n === b)!; return classifyPair({ p: A_.p, u: A_.u }, { q: B_.p, v: B_.u }); };
  const relOf: PairKind[] = pairs.map(([a, b]) => rel(a, b));
  const labels = pairs.map(([a, b]) => pairLabel(a, b));
  const qs = [
    { kind: "windschief" as PairKind, text: "Für welches Paar von Geraden braucht man eine Hilfsebene, um den Abstand zu bestimmen?" },
    { kind: "schneidend" as PairKind, text: "Welches Paar von Geraden hat den Abstand 0?" },
    { kind: "parallel" as PairKind, text: "Welches Paar von Geraden ist zueinander parallel?" },
  ];
  const picked = shuffle(rng, qs).slice(0, 2);
  const msgFor = (idxChosen: number, wanted: PairKind): string => {
    const r = relOf[idxChosen];
    const [a, b] = pairs[idxChosen];
    const what = r === "windschief" ? `${a} und ${b} sind windschief: Der Abstand ist nicht 0 und es gibt eine Hilfsebene.` : r === "parallel" ? `${a} und ${b} sind parallel (die Richtungsvektoren sind kollinear).` : `${a} und ${b} schneiden sich: Der Abstand ist 0.`;
    void wanted;
    return what;
  };
  const pairWorked = (a: string, b: string): ReturnType<typeof W> => {
    const A_ = lines.find((l) => l.n === a)!, B_ = lines.find((l) => l.n === b)!;
    const kindAB = classifyPair({ p: A_.p, u: A_.u }, { q: B_.p, v: B_.u });
    if (isCollinear(A_.u, B_.u)) {
      const c = factorOf(A_.u, B_.u) ?? 0;
      const on = factorOf(A_.u, subV(B_.p, A_.p));
      const idxC = [0, 1, 2].find((j) => B_.u[j] !== 0 && A_.u[j] !== 0) ?? 0;
      const cTex = Number.isInteger(c) ? tn(c) : qTex(qDiv(qn(B_.u[idxC]), qn(A_.u[idxC])));
      const onTex = on === null ? `\\neq r\\cdot\\vec{u}_{${a}}` : Number.isInteger(on) ? `=${tn(on)}\\cdot\\vec{u}_{${a}}` : `=${qTex(qDiv(qn(subV(B_.p, A_.p)[idxC]), qn(A_.u[idxC])))}\\cdot\\vec{u}_{${a}}`;
      return W(`${a} und ${b}: Richtungen`, "Vielfache prüfen: Die Richtungsvektoren sind kollinear.", `\\vec{u}_{${b}}=${cTex}\\cdot\\vec{u}_{${a}},\\quad \\overrightarrow{${a}${b}}${onTex}\\quad\\Rightarrow\\ \\text{${kindAB === "identisch" ? "identisch" : "parallel"}}`);
    }
    const sol = solve2({ p: A_.p, u: A_.u }, { q: B_.p, v: B_.u })!;
    return W(`${a} und ${b}: Schnitt`, `${a}(s)=${b}(t) komponentenweise lösen.`, `s=${qTex(sol.s)},\\quad t=${qTex(sol.t)}\\quad\\Rightarrow\\ \\text{${kindAB === "schneidend" ? "schneiden sich" : "keine Lösung, windschief"}}`);
  };
  const fig3 = (() => {
    const [L0, L1, L2] = lines;
    const [t] = closestTs(roles.A.p, roles.A.u, roles.C.p, roles.C.u);
    const Sx = addV(roles.A.p, mulV(roles.A.u, t)) as P3;
    return pairFig({ p: L0.p, u: L0.u }, { q: L1.p, v: L1.u }, { names: [L0.n, L1.n], S: Sx, sLabel: "S", extra: [{ p: L2.p, u: L2.u, ts: [-1, 1], label: L2.n, color: "g3" }] });
  })();
  const nA = name.A, nB = name.B, nC = name.C;
  const workedAll = [
    ...pairs.map(([a, b]) => pairWorked(a, b)),
    ...workedFig("Kontrolle im Bild", `${nA} und ${nB} sind parallel, ${nC} schneidet ${nA} im Punkt S und verläuft an ${nB} vorbei. Das Bild lässt sich drehen.`, fig3),
  ];
  const mkStep = (q: { kind: PairKind; text: string }) => {
    const right = relOf.indexOf(q.kind);
    ensure(right >= 0, "Paar");
    return step(q.text, [pickFixed(labels.map((t, i) => (i === right ? { text: t } : { text: t, message: msgFor(i, q.kind), why: "Prüfe zuerst alle Paare auf Parallelität, dann die übrigen auf einen Schnittpunkt.", next: "Untersuche jedes Paar einzeln.", short: `Richtig: ${labels[right]}` })), right, 0)], "Prüfe die Paare g und h, g und i, h und i. Wo sind die Richtungen parallel, wo gibt es einen Schnittpunkt?", labels[right], workedAll);
  };
  return { intro, steps: picked.map(mkStep), context: `lage3-${picked.map((p) => p.kind[0]).join("")}` };
}
reg("abstand-wg-lage", lageLv1, lageLv2, lageLv3);

// ===========================================================================
// 2. abstand-wg-normalenvektor

function crossWorked(u: V3, v: V3, n: V3) {
  return [
    W("Vektorprodukt", "Komponente für Komponente: u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁.", `\\vec{u}\\times\\vec{v}=${texVec(u)}\\times ${texVec(v)}=${texCrossNum(u, v)}=${texVec(n)}`),
    W("Probe", "Das Skalarprodukt mit beiden Richtungsvektoren muss 0 sein.", al([dotRows("\\vec{n}\\cdot\\vec{u}", n, u).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), dotRows("\\vec{n}\\cdot\\vec{v}", n, v).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, "")])),
  ];
}
function nVecStep(u: V3, v: V3, n: V3, instr: string) {
  const mid: V3 = [n[0], -n[1], n[2]];
  const comps = [
    { a: u[1], b: v[2], c: u[2], d: v[1], ord: "erste" },
    { a: u[2], b: v[0], c: u[0], d: v[2], ord: "zweite" },
    { a: u[0], b: v[1], c: u[1], d: v[0], ord: "dritte" },
  ];
  const pc = comps.find((x) => x.a !== 0 && x.b !== 0 && x.c !== 0 && x.d !== 0) ?? comps[0];
  const p1c = pc.a * pc.b, p2c = pc.c * pc.d;
  const nRetry = clash(p1c, n) || clash(p2c, n)
    ? `Bilde zuerst ${tn(pc.a)} · ${tn(pc.b)} und ${tn(pc.c)} · ${tn(pc.d)}. Die ${pc.ord} Komponente ist deren Differenz.`
    : `Rechne zuerst ${tn(pc.a)} · ${tn(pc.b)} = ${tn(p1c)} und ${tn(pc.c)} · ${tn(pc.d)} = ${tn(p2c)}. Die ${pc.ord} Komponente ist deren Differenz.`;
  return withRetry(step(instr, [mx().t("\\vec{n}=").col(n, { rule: { is: "orthogonal", to: [u, v] }, name: "Normalenvektor", wrongs: n[1] !== 0 ? [{ v: mid, message: "Die mittlere Komponente hat das falsche Vorzeichen: u₃v₁ − u₁v₃.", next: "Mittlere Komponente: u₃v₁ − u₁v₃." }] : [] }).done("left")],
    `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welcher Vektor steht auf beiden senkrecht?`, `n = (${n.map(fm).join(" | ")})ᵀ`, crossWorked(u, v, n)), nRetry);
}
function twoVecs(rng: () => number, o: { zeros?: boolean; max: number; gcdMin?: number; maxN: number }): { u: V3; v: V3; n: V3 } {
  return retry(() => {
    const u = randV(rng, -o.max, o.max, o.zeros ? { minZeros: 1, maxZeros: 1 } : { maxZeros: 1 });
    const v = randV(rng, -o.max, o.max, o.zeros ? { minZeros: 1, maxZeros: 1 } : { maxZeros: 1 });
    if (isZeroV(u) || isZeroV(v)) return null;
    const n = crossV(u, v);
    if (isZeroV(n) || n.some((x) => Math.abs(x) > o.maxN)) return null;
    if (gcdV(n) < (o.gcdMin ?? 1) || (o.gcdMin === undefined && gcdV(n) > 1)) return null;
    return { u, v, n };
  });
}
function normLv1(rng: () => number) {
  const { u, v, n } = twoVecs(rng, { zeros: true, max: 3, maxN: 9 });
  const intro: Content[] = [{ t: "text", parts: ["Zwei Geraden haben die Richtungsvektoren u und v."] }, givenLines([`\\vec{u}=${texVec(u)}`, `\\vec{v}=${texVec(v)}`])];
  return { intro, steps: [nVecStep(u, v, n, "Bestimme einen Vektor n, der auf u und auf v senkrecht steht.")], context: "normal1" };
}
function normLv2(rng: () => number) {
  // n primitiv, u und v senkrecht dazu: u × v = λ·n mit |λ| ≥ 2 (Kürzen nötig)
  const np0 = randV(rng, -3, 3);
  if (isZeroV(np0) || gcdV(np0) !== 1) return null;
  const np = primitiveVec(np0);
  const pool = perpList(np, 4);
  if (pool.length < 4) return null;
  const u = pick(rng, pool), v = pick(rng, pool);
  if (isCollinear(u, v)) return null;
  const n = crossV(u, v);
  if (gcdV(n) < 2 || n.some((x) => Math.abs(x) > 24)) return null;
  const right = mulV(n, 1 / gcdV(n));
  const intro: Content[] = [{ t: "text", parts: ["Zwei Geraden haben die Richtungsvektoren u und v."] }, givenLines([`\\vec{u}=${texVec(u)}`, `\\vec{v}=${texVec(v)}`])];
  const s1 = nVecStep(u, v, n, "Bestimme einen Vektor n, der auf u und auf v senkrecht steht.");
  const k = pick(rng, [2, 3, -2]);
  const big = mulV(right, k);
  const flips = [0, 1, 2].filter((i) => right[i] !== 0 && (right[i] * u[i] !== 0 || right[i] * v[i] !== 0));
  if (!flips.length) return null;
  const idxFlip = pick(rng, flips);
  const bad = right.map((x, i) => (i === idxFlip ? -x : x)) as V3;
  const badDotU = dotV(bad, u), badDotV = dotV(bad, v);
  const badMsg = badDotU !== 0 ? `Dieser Vektor steht nicht senkrecht auf u: Das Skalarprodukt mit u ist ${fm(badDotU)}.` : `Dieser Vektor steht nicht senkrecht auf v: Das Skalarprodukt mit v ist ${fm(badDotV)}.`;
  const dl = (x: V3) => `$${texVec(x)}$`;
  const opts = [
    { text: dl(right), r: true as boolean, message: "" },
    { text: dl(big), r: false, message: `Dieser Vektor ist ein Normalenvektor, lässt sich aber noch durch ${fm(Math.abs(k))} kürzen.` },
    { text: dl(bad), r: false, message: badMsg },
  ];
  // vierte Option: anderer Vielfacher
  const k2 = pick(rng, [2, 3].filter((x) => x !== Math.abs(k)));
  opts.push({ text: dl(mulV(right, -k2)), r: false, message: `Dieser Vektor ist ein Normalenvektor, lässt sich aber noch durch ${fm(k2)} kürzen.` });
  const sh = shuffle(rng, opts);
  const s2 = step("Welcher der Vektoren ist ein Normalenvektor von u und v, der sich nicht mehr kürzen lässt?", [singleFixed(sh.map((o) => (o.r ? { text: o.text } : { text: o.text, message: o.message, why: "Der gesuchte Vektor steht senkrecht auf u und v und hat keinen gemeinsamen Teiler der Komponenten.", next: "Prüfe die Skalarprodukte mit u und v und die gemeinsamen Teiler der Komponenten.", short: `Richtig: n⃗ = (${right.map(fm).join(" | ")})ᵀ.` })), sh.findIndex((o) => o.r), 0)],
    `Berechne u × v mit u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$. Welcher der vier Vektoren ist ein Vielfaches davon?`, `n = (${right.map(fm).join(" | ")})ᵀ`, [
      W("Kürzen", "Alle Komponenten durch ihren größten gemeinsamen Teiler teilen.", `\\vec{n}=${tn(gcdV(n))}\\cdot ${texVec(right)}`),
      W("Ergebnis", "Jedes Vielfache ist ein Normalenvektor; der gekürzte Vektor hat die kleinsten Zahlen.", `\\vec{n}_{\\text{kurz}}=${texVec(right)}`),
    ]);
  return { intro, steps: [s1, s2], context: "normal2" };
}
function normLv3(rng: () => number) {
  if (coin(rng)) {
    // (a) Gleichungssystem n = (a | b | 1)
    const a = randInt(rng, -3, 3), b = randInt(rng, -3, 3);
    const n: V3 = [a, b, 1];
    const pool = perpList(n, 4).filter((x) => x[0] !== 0 || x[1] !== 0);
    if (pool.length < 2) return null;
    const u = pick(rng, pool);
    const v = retry(() => { const x = pick(rng, pool); return !isCollinear(u, x) && u[0] * x[1] - u[1] * x[0] !== 0 ? x : null; });
    const a1 = u[0], b1 = u[1], r1 = -u[2], a2 = v[0], b2 = v[1], r2 = -v[2];
    const D = a1 * b2 - a2 * b1;
    const intro: Content[] = [{ t: "text", parts: ["Zwei Geraden haben die Richtungsvektoren u und v. Der Vektor n = (a | b | 1) steht auf beiden senkrecht."] }, givenLines([`\\vec{u}=${texVec(u)}`, `\\vec{v}=${texVec(v)}`])];
    const wk = [
      W("Skalarprodukte gleich 0", "n steht senkrecht auf u und v: Beide Skalarprodukte sind 0.", al([`\\text{I}\\quad&\\vec{n}\\cdot\\vec{u}=${lin2(a1, b1, "a", "b")}${u[2] === 0 ? "" : `${u[2] < 0 ? "-" : "+"}${tn(Math.abs(u[2]))}`}=0`, `\\text{II}\\quad&\\vec{n}\\cdot\\vec{v}=${lin2(a2, b2, "a", "b")}${v[2] === 0 ? "" : `${v[2] < 0 ? "-" : "+"}${tn(Math.abs(v[2]))}`}=0`])),
      W("Gleichungssystem lösen", "Ein Gleichungssystem mit zwei Unbekannten a und b.", sysAB(a1, b1, r1, a2, b2, r2, a, b, D)),
    ];
    const sa = numStep({ instr: "Bestimme a.", lead: "a=", answer: a, mistakes: feIf(-a, a, "Das Vorzeichen stimmt nicht: Prüfe, ob beide Gleichungen mit deinem Wert erfüllt sind.", "Setze a und b in beide Gleichungen ein.", 1,
      "Mit falschem Vorzeichen erfüllt a eine der beiden Gleichungen nicht.", `Richtig: a = ${a}.`, "Vorzeichen", "Beide Skalarprodukte müssen 0 ergeben."), hint: "Setze c = 1 und löse das Gleichungssystem aus den beiden Skalarprodukten.", worked: wk });
    const sb = numStep({ instr: "Bestimme b.", lead: "b=", answer: b, mistakes: feIf(-b, b, "Das Vorzeichen stimmt nicht: Prüfe, ob beide Gleichungen mit deinem Wert erfüllt sind.", "Setze a und b in beide Gleichungen ein.", 1,
      "Mit falschem Vorzeichen erfüllt b eine der beiden Gleichungen nicht.", `Richtig: b = ${b}.`, "Vorzeichen", "Beide Skalarprodukte müssen 0 ergeben."), hint: "Setze a in eine der beiden Gleichungen ein.", worked: wk });
    const prodAB = u.map((c, i) => `${c < 0 ? `(${tn(c).replace("-", "−")})` : tn(c)}·${["a", "b", "1"][i]}`).join(" + ");
    const retryAB = `Mit c = 1 ist n = (a | b | 1). Multipliziere n mit u$\\left(${u.map(tn).join("\\mid")}\\right)$: ${prodAB} = 0.`;
    return { intro, steps: [withRetry(mergeSteps("Bestimme a und b.", [sa, sb], { line: true, hint: `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Setze c = 1 und löse die beiden Skalarprodukt-Gleichungen nach a und b.`, expl: `a = ${a}, b = ${b}` }), retryAB)], context: "normal3-a" };
  }
  // (b) Vektorprodukt mit ganzzahligem Betrag
  const nn = pick(rng, [3, 7]);
  const sk = makeSkew(rng, { nNorm: nn, k: [1], a: [0], b: [0], maxComp: 3 });
  const u = sk.u, v = sk.v;
  const n = crossV(u, v);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > 15)) return null;
  const len = Math.sqrt(n2V(n));
  if (!Number.isInteger(len)) return null;
  const intro: Content[] = [{ t: "text", parts: ["Zwei Geraden haben die Richtungsvektoren u und v."] }, givenLines([`\\vec{u}=${texVec(u)}`, `\\vec{v}=${texVec(v)}`])];
  const mid: V3 = [n[0], -n[1], n[2]];
  const p1 = u[1] * v[2], p2 = u[2] * v[1];
  const retryN1 = clash(p1, n) || clash(p2, n)
    ? `Bilde zuerst ${tn(u[1])} · ${tn(v[2])} und ${tn(u[2])} · ${tn(v[1])}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`
    : `Rechne zuerst ${tn(u[1])} · ${tn(v[2])} = ${tn(p1)} und ${tn(u[2])} · ${tn(v[1])} = ${tn(p2)}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`;
  const s1 = withRetry(step("Berechne das Vektorprodukt n = u × v (in dieser Reihenfolge).", [mx().t("\\vec{n}=\\vec{u}\\times\\vec{v}=").col(n, { wrongs: [...(n[1] !== 0 ? [{ v: mid, message: "Die mittlere Komponente hat das falsche Vorzeichen: u₃v₁ − u₁v₃.", next: "Mittlere Komponente: u₃v₁ − u₁v₃." }] : []), { v: mulV(n, -1), message: "Das ist v × u: Die Reihenfolge ist u × v.", next: "Die Reihenfolge der Faktoren bestimmt das Vorzeichen." }] }).done("left")],
    `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welche drei Zahlen liefert das Vektorprodukt?`, `n = (${n.map(fm).join(" | ")})ᵀ`, crossWorked(u, v, n).slice(0, 1)), retryN1);
  const iSq = [0, 1, 2].find((i) => !clash(n[i], [len]) && !clash(n[i] * n[i], [len]));
  const retryN2 = iSq !== undefined
    ? `Quadriere zuerst ${tn(n[iSq])}, das ergibt ${tn(n[iSq] * n[iSq])}. Quadriere auch die anderen beiden Komponenten und addiere.`
    : `Quadriere die drei Komponenten von n und addiere die Quadrate.`;
  const s2 = withRetry(numStep({
    instr: "Berechne den Betrag von n.", lead: "\\left|\\vec{n}\\right|=", unit: "LE", answer: len,
    mistakes: [...feIf(n.reduce((s, x) => s + Math.abs(x), 0), len, "Die Beträge der Komponenten dürfen nicht einfach addiert werden: erst quadrieren, addieren, dann die Wurzel.", "Betrag = Wurzel aus der Summe der Quadrate.", 0,
      "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: |n| = ${len}.`, "Summe der Beträge", "|n| = √(n₁²+n₂²+n₃²)."), ...feIf(n2V(n), len, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 0,
      "Die Quadratsumme ist |n|²; erst die Wurzel liefert den Betrag.", `Richtig: |n| = ${len}.`, "Wurzel vergessen", "|n| = √(n₁²+n₂²+n₃²).")],
    hint: "Quadriere die Komponenten deines Vektors n und addiere. Was ergibt die Wurzel?",
    expl: "|n| = √(n₁² + n₂² + n₃²).", worked: [W("Betrag", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\vec{n}\\right|", n, "LE"))],
  }), retryN2);
  return { intro, steps: [s1, s2], context: "normal3-b" };
}
function sysAB(a1: number, b1: number, r1: number, a2: number, b2: number, r2: number, a: number, b: number, D: number): string {
  void D;
  const co = (k: number) => (k === 1 ? "" : k === -1 ? "-" : tn(k));
  const rows = [
    `\\text{I}\\quad&${lin2(a1, b1, "a", "b")}=${tn(r1)}`,
    `\\text{II}\\quad&${lin2(a2, b2, "a", "b")}=${tn(r2)}`,
    a1 === 0 ? `\\text{aus I}\\quad&${co(b1)}b=${tn(r1)}\\\\&\\Rightarrow\\ b=${tn(b)}` : a2 === 0 ? `\\text{aus II}\\quad&${co(b2)}b=${tn(r2)}\\\\&\\Rightarrow\\ b=${tn(b)}` : `${tp(a2)}\\cdot\\text{I}-${tp(a1)}\\cdot\\text{II}\\quad&${co(b1 * a2 - b2 * a1)}b=${tn(r1 * a2 - r2 * a1)}\\\\&\\Rightarrow\\ b=${tn(b)}`,
  ];
  const [ea, eb, er, lab] = a1 !== 0 ? [a1, b1, r1, "I"] : [a2, b2, r2, "II"];
  rows.push(`b\\text{ in ${lab}}\\quad&${co(ea)}a${eb === 0 ? "" : `${eb < 0 ? "-" : "+"}${Math.abs(eb) === 1 ? "" : `${tn(Math.abs(eb))}\\cdot `}${tp(b)}`}=${tn(er)}\\\\&\\Rightarrow\\ a=${tn(a)}`);
  return al(rows);
}
reg("abstand-wg-normalenvektor", normLv1, normLv2, normLv3);

// ===========================================================================
// 3. abstand-wg-berechnen

function skewLines(sk: { P: V3; u: V3; Q: V3; v: V3 }, unit?: string): Content {
  return givenLines([gTex("g", sk.P, sk.u, "s", { unit }), gTex("h", sk.Q, sk.v, "t", { unit })]);
}
const absRows = (z: number, nTxt: string, d: string) => `d=\\frac{\\left|${tn(z)}\\right|}{${nTxt}}=${d}`;

/** windschiefe Geraden g, h und die Hilfsebene E durch g parallel zu h (Aufgabe); solved: gemeinsames Lot GH (Lösungsweg) */
function wgFig(sk: { P: V3; u: V3; Q: V3; v: V3 }, solved: boolean) {
  return twoLinesFig({ p: sk.P, u: sk.u }, { q: sk.Q, v: sk.v }, { plane: "E", zoom: true, ...(solved ? { lot: ["G", "H"] as [string, string], dist: "d" } : {}) });
}
const WG_TXT = "E enthält g und ist parallel zu h; der Abstand von h zu E ist die Länge des gemeinsamen Lots GH. Das Bild lässt sich drehen.";
function berLv1(rng: () => number) {
  const sk = makeSkew(rng, { nNorm: 3, k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2] });
  const { P, Q, n } = sk;
  const d0 = dotV(n, P);
  const z = dotV(n, Q) - d0;
  const k = z / 9;
  ensure(Number.isInteger(k) && Math.abs(k) * 3 === Math.abs(z) / 3, "berechnen L1");
  const dist = Math.abs(z) / 3;
  const intro: Content[] = [skewLines(sk), mt(`\\vec{n}=${texVec(n)}`), { t: "text", parts: ["n steht senkrecht auf u und v. Die Ebene E enthält g und ist parallel zu h."] }, ...taskFig(wgFig(sk, false))];
  const ip1 = safeProd(n, P, [d0]);
  const retryB1 = ip1 >= 0
    ? `Multipliziere zuerst ${tn(n[ip1])} · ${tn(P[ip1])} = ${tn(n[ip1] * P[ip1])}. Addiere die anderen beiden Produkte dazu.`
    : `Multipliziere n komponentenweise mit P und addiere.`;
  const s1 = withRetry(numStep({
    instr: "Bestimme die Zahl rechts in der Gleichung von E. E enthält g, also auch den Stützpunkt P von g.", lead: `E\\colon\\ ${texLhs(n)}=`, answer: d0,
    mistakes: feIf(dotV(n, Q), d0, "Hier wurde der Stützpunkt von h eingesetzt. E enthält g und damit den Stützpunkt von g.", "Setze die Koordinaten des Stützpunkts von g ein.", 0,
      "E enthält g, nicht h: Es zählt der Stützpunkt P von g.", `Richtig: d₀ = ${d0}.`, "falscher Stützpunkt", "Den Stützpunkt der Geraden einsetzen, die in E liegt."),
    hint: `P$\\left(${P.map(tn).join("\\mid")}\\right)$ liegt in E. Welche Bedingung muss die rechte Seite der Gleichung deshalb erfüllen?`,
    expl: "E enthält g, also den Stützpunkt P. Setze die Koordinaten von P links ein.",
    worked: [W("Stützpunkt einsetzen", "P liegt in E.", `d_0=${n.map((x, i) => `${tp(x)}\\cdot ${tp(P[i])}`).join("+")}=${tn(d0)}`), W("Gleichung", "Normalenvektor und Zahl.", `E\\colon\\ ${texLhs(n)}=${tn(d0)}`)],
  }), retryB1);
  const ip2 = safeProd(n, Q, [z]);
  const retryB2 = ip2 >= 0
    ? `Multipliziere zuerst ${tn(n[ip2])} · ${tn(Q[ip2])} = ${tn(n[ip2] * Q[ip2])}. Addiere die anderen beiden Produkte dazu.`
    : `Setze Q komponentenweise in n · x ein und addiere.`;
  const s2 = withRetry(numStep({
    instr: "Berechne n₁q₁ + n₂q₂ + n₃q₃ − d₀ für den Stützpunkt Q von h.", lead: "n_1q_1+n_2q_2+n_3q_3-d_0=", answer: z,
    mistakes: [...feIf(dotV(n, Q), z, "Hier fehlt noch das Abziehen von d₀.", "Von n · Q wird d₀ abgezogen.", 0,
      "Zum Zähler gehört das Abziehen der rechten Seite der Ebenengleichung.", `Richtig: n·Q − d₀ = ${z}.`, "d₀ vergessen", "Zähler = n·Q − d₀."), ...feIf(cl(dotV(n, Q) + d0), z, "d₀ wird abgezogen, nicht addiert.", "Von n · Q wird d₀ abgezogen.", 0,
      "In der Ebenengleichung steht n·x − d₀: d₀ wird abgezogen.", `Richtig: n·Q − d₀ = ${z}.`, "d₀ addiert", "Zähler = n·Q − d₀.")],
    hint: `Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ und n$\\left(${n.map(tn).join("\\mid")}\\right)$: Was ergibt n · Q, und was ziehst du davon ab?`,
    expl: "Setze die Koordinaten von Q in die linke Seite der Gleichung von E ein und ziehe die Zahl rechts ab.",
    worked: [W("Zähler", "Koordinaten von Q einsetzen, d₀ abziehen.", `${n.map((x, i) => `${tp(x)}\\cdot ${tp(Q[i])}`).join("+")}-${tp(d0)}=${tn(z)}`)],
  }), retryB2);
  const lenN = Math.sqrt(n2V(n)), sumSq = n2V(n);
  const lenSafe = !clash(lenN, [dist]), sqSafe = !clash(sumSq, [dist]);
  const retryB3 = lenSafe && sqSafe
    ? `Die Länge von n ist ${tn(lenN)}, denn die Quadrate der Komponenten ergeben ${tn(sumSq)}.`
    : sqSafe
      ? `Addiere zuerst die Quadrate der Komponenten von n, das ergibt ${tn(sumSq)}.`
      : lenSafe
        ? `Die Länge von n ist ${tn(lenN)}.`
        : `Berechne die Länge von n aus den Quadraten der Komponenten.`;
  const s3 = withRetry(numStep({
    instr: "Berechne den Abstand von g und h.", lead: "d\\left(g;h\\right)=", unit: "LE", answer: dist,
    mistakes: [...feIf(Math.abs(z), dist, "Das ist der Betrag des Zählers. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", 1,
      "Der Betrag des Zählers ist noch kein Abstand: Es fehlt die Division durch |n|.", `Richtig: d = ${dist} LE.`, "Division durch |n|", "d = |Zähler| : |n|."), ...(z < 0 ? feIf(z / 3, dist, "Ein Abstand ist nie negativ: Der Betrag macht den Zähler positiv.", "Betrag des Zählers, dann durch |n| teilen.", 1,
      "Ein Abstand ist nie negativ.", `Richtig: d = ${dist} LE.`, "Betrag vergessen", "d = |Zähler| : |n|.") : [])],
    hint: `Q$\\left(${Q.map(tn).join("\\mid")}\\right)$: Wie kommst du vom Zähler mit |n| auf den Abstand?`,
    expl: "Abstand des Punktes Q von der Ebene E: |Zähler| : |n|.",
    worked: [W("Länge von n", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\vec{n}\\right|", n)), W("Abstand", "Betrag des Zählers durch |n|.", absRows(z, "3", `${tn(dist)}\\text{ LE}`)), ...workedFig("Bild", WG_TXT, wgFig(sk, true))],
  }), retryB3);
  return { intro, steps: [s1, s2, s3], context: "wgberechnen1" };
}

function crossStep(u: V3, v: V3, nPr: V3) {
  const nc = crossV(u, v);
  const mid: V3 = [nPr[0], -nPr[1], nPr[2]];
  const c1 = u[1] * v[2], c2 = u[2] * v[1];
  const retry = clash(c1, nPr) || clash(c2, nPr)
    ? `Bilde zuerst ${tn(u[1])} · ${tn(v[2])} und ${tn(u[2])} · ${tn(v[1])}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`
    : `Rechne zuerst ${tn(u[1])} · ${tn(v[2])} = ${tn(c1)} und ${tn(u[2])} · ${tn(v[1])} = ${tn(c2)}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`;
  return withRetry(step("Bestimme einen Normalenvektor n, der auf u und v senkrecht steht.", [mx().t("\\vec{n}=").col(nPr, { rule: { is: "orthogonal", to: [u, v] }, name: "Normalenvektor", wrongs: nPr[1] !== 0 ? [{ v: mid, message: "Die mittlere Komponente hat das falsche Vorzeichen: u₃v₁ − u₁v₃.", next: "Mittlere Komponente: u₃v₁ − u₁v₃.", why: "Die mittlere Komponente des Vektorprodukts ist u₃v₁ − u₁v₃.", short: `Richtig: n⃗ = (${nPr.map(fm).join(" | ")})ᵀ.`, tag: "Vorzeichen mittlere Komponente" }] : [] }).done("left")],
    `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welches Vektorprodukt entsteht, und lässt es sich kürzen?`, `n = (${nPr.map(fm).join(" | ")})ᵀ`, [
      W("Vektorprodukt", "Komponente für Komponente.", `\\vec{u}\\times\\vec{v}=${texVec(u)}\\times ${texVec(v)}=${texCrossNum(u, v)}=${texVec(nc)}`),
      ...(nPr.some((x, i) => x !== nc[i]) ? [W("Kürzen", "Der gekürzte Vektor ist auch ein Normalenvektor.", `\\vec{n}=${texVec(nPr)}`)] : []),
    ]), retry);
}
function eStep(P: V3, u: V3, v: V3, nPr: V3, d0: number) {
  const sol = { n: nPr, d: d0 };
  const retry = `P$\\left(${P.map(tn).join("\\mid")}\\right)$ liegt in E. Setze seine drei Koordinaten für x₁, x₂ und x₃ in n · x ein.`;
  return withRetry(step("Stelle die Gleichung der Hilfsebene E auf: E enthält g und ist parallel zu h.", [kgInput2(sol, [{ is: "containsLine", p: [...P], u: [...u] }, { is: "parallelToLine", u: [...v] }], { name: "E" })],
    `n$\\left(${nPr.map(tn).join("\\mid")}\\right)$ und P$\\left(${P.map(tn).join("\\mid")}\\right)$: Welche Zahl rechts macht P zur Lösung von n · x = d₀?`, `E: ${texLhsText(nPr)} = ${fm(d0)}`, [
      W("Normalenvektor", "E ist parallel zu h und enthält g: n steht auf u und v senkrecht.", `\\vec{n}=${texVec(nPr)}`),
      W("Rechte Seite", "P liegt in E.", `d_0=${nPr.map((x, i) => `${tp(x)}\\cdot ${tp(P[i])}`).join("+")}=${tn(d0)}`),
      W("Gleichung", "Normalenvektor und Zahl.", `E\\colon\\ ${texLhs(nPr)}=${tn(d0)}`),
    ]), retry);
}
const texLhsText = (n: readonly number[]): string => n.map((c, i) => (c === 0 ? "" : `${c < 0 ? "−" : "+"} ${Math.abs(c) === 1 ? "" : fm(Math.abs(c))}x${"₁₂₃"[i]}`)).filter((x) => x).join(" ").replace(/^\+ /, "").replace(/^− /, "−");

function distWgStep(sk: { P: V3; u: V3; Q: V3; v: V3; dist: { num: number; n2: number } }, nPr: V3, d0: number, surd: boolean) {
  const z = dotV(nPr, sk.Q) - d0;
  const n2 = n2V(nPr);
  const dd = { num: Math.abs(z), n2 };
  const lenTex = surd ? `\\sqrt{${tn(n2)}}` : tn(Math.sqrt(n2));
  const form = surd ? (() => { const sf = sqrtForm(z * z); void sf; const kk = Math.abs(z) / n2; return { kind: "root" as const, a: kk, b: n2 }; })() : { kind: "int" as const, v: Math.abs(z) / Math.sqrt(n2) };
  const form2 = surd && n2 === 1 ? { kind: "int" as const, v: Math.abs(z) } : form;
  void dd;
  const wk = [
    W("Zähler", "Koordinaten des Stützpunkts Q von h einsetzen, d₀ abziehen.", `${nPr.map((x, i) => `${tp(x)}\\cdot ${tp(sk.Q[i])}`).join("+")}-${tp(d0)}=${tn(z)}`),
    W("Länge von n", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\vec{n}\\right|", nPr)),
    W("Abstand", surd ? "Betrag des Zählers durch |n|; den Nenner rational machen." : "Betrag des Zählers durch |n|.", surd
      ? al([`d&=\\frac{\\left|${tn(z)}\\right|}{${lenTex}}=\\frac{${tn(Math.abs(z))}\\cdot${lenTex}}{${tn(n2)}}`, `&=${form.kind === "root" ? `${form.a === 1 ? "" : tn(form.a)}\\sqrt{${tn(form.b)}}` : tn(Math.abs(z))}\\text{ LE}`])
      : absRows(z, lenTex, `${tn(Math.abs(z) / Math.sqrt(n2))}\\text{ LE}`)),
    ...workedFig("Bild", WG_TXT, wgFig(sk, true)),
  ];
  const mis = !surd ? [...feIf(Math.abs(z), form2.kind === "int" ? form2.v : -1, "Das ist der Betrag des Zählers. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", 2,
    "Der Betrag des Zählers ist noch kein Abstand: Es fehlt die Division durch |n|.", form2.kind === "int" ? `Richtig: d = ${form2.v} LE.` : "Richtig: durch |n| teilen.", "Division durch |n|", "d = |Zähler| : |n|."), ...feIf(cl(Math.abs(z) / n2), form2.kind === "int" ? form2.v : -1, "Es wurde durch |n|² geteilt statt durch |n|.", "Im Nenner steht der Betrag |n|, nicht sein Quadrat.", 2,
    "Im Nenner der Abstandsformel steht |n|, nicht |n|².", form2.kind === "int" ? `Richtig: d = ${form2.v} LE.` : "Richtig: durch |n| teilen.", "|n|² statt |n|", "d = |Zähler| : |n|.")].filter((m) => Number.isFinite(m.value)) : [];
  const retry = `Q$\\left(${sk.Q.map(tn).join("\\mid")}\\right)$ liegt auf h. Setze Q in n · x ein und ziehe d₀ ab, das ist der Zähler.`;
  return withRetry(formStep({
    instr: surd ? "Berechne den Abstand von g und h. Gib ihn mit Wurzel an (Nenner rational machen)." : "Berechne den Abstand von g und h.", lead: "d\\left(g;h\\right)=", form: form2, unit: "LE", mistakes: mis,
    hint: surd ? `Q$\\left(${sk.Q.map(tn).join("\\mid")}\\right)$: Wie machst du beim Teilen durch |n| den Nenner rational?` : `Q$\\left(${sk.Q.map(tn).join("\\mid")}\\right)$: Was ergibt der Zähler geteilt durch |n|?`,
    expl: surd ? "Abstand des Punktes Q von E: |Zähler| : |n|. Erweitere mit der Wurzel, damit der Nenner rational wird." : "Abstand des Punktes Q von E: |Zähler| : |n|.", worked: wk,
  }), retry);
}

function berLv2(rng: () => number) {
  const nn = pick(rng, [5, 7, 9, 7]);
  const sk = makeSkew(rng, { nNorm: nn, k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2], maxComp: 4 });
  const { P, u, v } = sk;
  const nPr = primitiveVec(crossV(u, v));
  if (n2V(nPr) !== nn * nn) return null;
  const d0 = dotV(nPr, P);
  const intro: Content[] = [skewLines(sk), ...taskFig(wgFig(sk, false))];
  return { intro, steps: [crossStep(u, v, nPr), eStep(P, u, v, nPr, d0), distWgStep(sk, nPr, d0, false)], context: `wgberechnen2-${nn}` };
}
function berLv3(rng: () => number) {
  const sk = makeSkew(rng, { nNorm: "surd", k: [-2, -1, 1, 2], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2], maxComp: 4 });
  const { P, u, Q, v, n } = sk;
  const nPr = primitiveVec(crossV(u, v));
  if (n2V(nPr) !== n2V(n) || isSquare(n2V(nPr)) || Math.abs(dotV(nPr, Q) - dotV(nPr, P)) > 40) return null;
  const d0 = dotV(nPr, P);
  const intro: Content[] = [skewLines(sk), ...taskFig(wgFig(sk, false))];
  return { intro, steps: [crossStep(u, v, nPr), eStep(P, u, v, nPr, d0), distWgStep(sk, nPr, d0, true)], context: `wgberechnen3-${n2V(n)}` };
}
reg("abstand-wg-berechnen", berLv1, berLv2, berLv3);

// ===========================================================================
// 4. abstand-wg-formel

const nTexCol = (n: V3) => texVec(n);
function formLv1(rng: () => number) {
  const sk = makeSkew(rng, { nNorm: 3, k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2] });
  const { P, Q, n } = sk;
  const PQ = subV(Q, P);
  const z = dotV(PQ, n);
  const dist = Math.abs(z) / 3;
  const intro: Content[] = [givenLines([`\\overrightarrow{PQ}=${texVec(PQ)}`, `\\vec{n}=${texVec(n)}`, `\\vec{n}_0=\\frac{1}{3}\\cdot ${nTexCol(n)}`]), { t: "text", parts: ["P ist der Stützpunkt von g, Q der von h; n steht senkrecht auf beiden Richtungsvektoren und n₀ ist der Einheitsvektor dazu."] }];
  const ipF1 = safeProd(PQ, n, [z]);
  const retryF1 = ipF1 >= 0
    ? `Multipliziere zuerst ${tn(PQ[ipF1])} · ${tn(n[ipF1])} = ${tn(PQ[ipF1] * n[ipF1])}. Addiere die anderen beiden Produkte dazu.`
    : `Multipliziere PQ und n komponentenweise und addiere.`;
  const s1 = withRetry(numStep({
    instr: "Berechne das Skalarprodukt PQ · n (mit n, ohne den Faktor ⅓).", lead: "\\overrightarrow{PQ}\\cdot\\vec{n}=", answer: z,
    mistakes: z === 0 ? [] : [fe(-z, "Das Vorzeichen stimmt nicht: Multipliziere Komponente für Komponente und addiere.", "Rechne jede Komponente einzeln nach.", 0,
      "Das Vorzeichen des Skalarprodukts folgt aus den Vorzeichen der Komponenten.", `Richtig: PQ · n = ${z}.`, "Vorzeichen", "Komponenten mit Vorzeichen multiplizieren und addieren.")],
    hint: `Multipliziere komponentenweise: ${PQ[0] < 0 ? `(${tn(PQ[0])})` : tn(PQ[0])} · ${n[0] < 0 ? `(${tn(n[0])})` : tn(n[0])}, ${PQ[1] < 0 ? `(${tn(PQ[1])})` : tn(PQ[1])} · ${n[1] < 0 ? `(${tn(n[1])})` : tn(n[1])}, ${PQ[2] < 0 ? `(${tn(PQ[2])})` : tn(PQ[2])} · ${n[2] < 0 ? `(${tn(n[2])})` : tn(n[2])}. Welche drei Produkte entstehen?`,
    expl: "Rechne zuerst mit n und teile erst am Ende durch |n|.",
    worked: [W("Skalarprodukt", "Komponenten multiplizieren und addieren.", dotRows("\\overrightarrow{PQ}\\cdot\\vec{n}", PQ, n))],
  }), retryF1);
  const lenF1 = 3, absZ = Math.abs(z);
  const absSafe = !clash(absZ, [dist]), lenSafeF1 = !clash(lenF1, [dist]);
  const retryF2 = absSafe && lenSafeF1
    ? `Der Betrag des Zählers ist ${tn(absZ)}, die Länge von n ist ${tn(lenF1)}.`
    : absSafe
      ? `Der Betrag des Zählers ist ${tn(absZ)}.`
      : lenSafeF1
        ? `Die Länge von n ist ${tn(lenF1)}.`
        : `Rechne mit dem Betrag des Zählers und der Länge von n.`;
  const s2 = withRetry(numStep({
    instr: "Berechne den Abstand d = |PQ · n₀| von g und h.", lead: "d=", unit: "LE", answer: dist,
    mistakes: [...feIf(Math.abs(z), dist, "Das ist der Betrag von PQ · n. Es fehlt noch die Division durch |n| (n₀ = n : |n|).", "n₀ ist n geteilt durch |n|.", 1,
      "n₀ ist n geteilt durch |n|: Erst die Division liefert den Abstand.", `Richtig: d = ${dist} LE.`, "Division durch |n|", "d = |PQ·n| : |n|."), ...(z < 0 ? feIf(z / 3, dist, "Ein Abstand ist nie negativ: Der Betrag macht aus dem Wert eine positive Zahl.", "Betrag des Skalarprodukts.", 1,
      "Ein Abstand ist nie negativ.", `Richtig: d = ${dist} LE.`, "Betrag vergessen", "d = |PQ·n| : |n|.") : [])],
    hint: "Der Zähler steht fest: Was ergibt der Betrag geteilt durch |n|?",
    expl: "d = |PQ · n₀| = |PQ · n| : |n|.",
    worked: [W("Länge von n", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\vec{n}\\right|", n)), W("Abstand", "Betrag des Skalarprodukts durch |n|.", `d=\\left|\\overrightarrow{PQ}\\cdot\\vec{n}_0\\right|=\\frac{\\left|\\overrightarrow{PQ}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|${tn(z)}\\right|}{3}=${tn(dist)}\\text{ LE}`)],
  }), retryF2);
  return { intro, steps: [s1, s2], context: "formel1" };
}

function formLv2(rng: () => number) {
  const nn = pick(rng, [3, 7, 9]);
  const sk = makeSkew(rng, { nNorm: nn, k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2], maxComp: 4 });
  const { P, u, Q, v } = sk;
  const PQ = subV(Q, P);
  const nc = crossV(u, v);
  const len = Math.sqrt(n2V(nc));
  if (!Number.isInteger(len) || nc.some((x) => Math.abs(x) > 30)) return null;
  const z = dotV(PQ, nc);
  const dist = Math.abs(z) / len;
  ensure(Number.isInteger(dist), "formel L2");
  const intro: Content[] = [givenLines([pt("P", P), `\\vec{u}=${texVec(u)}`, pt("Q", Q), `\\vec{v}=${texVec(v)}`]), { t: "text", parts: ["P und Q sind die Stützpunkte von g und h, u und v ihre Richtungsvektoren."] }];
  const dq0 = Q[0] - P[0];
  const retryG1 = clash(dq0, PQ)
    ? `Ziehe zuerst ${tn(Q[0])} − ${tn(P[0])} ab. Rechne die anderen beiden Koordinaten genauso.`
    : `Ziehe zuerst die erste Koordinate ab: ${tn(Q[0])} − ${tn(P[0])} = ${tn(dq0)}. Rechne die anderen beiden Koordinaten genauso.`;
  const s1 = withRetry(step("Bestimme den Verbindungsvektor PQ.", [vecInput(PQ, { lead: "\\overrightarrow{PQ}=", wrongs: [{ v: mulV(PQ, -1), message: "Das ist der Pfeil von Q nach P: Spitze minus Fuß heißt Q minus P.", next: "Der Pfeil geht von P nach Q." }] })], `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und Q$\\left(${Q.map(tn).join("\\mid")}\\right)$: Welche Komponenten hat Q − P?`, `PQ = (${PQ.map(fm).join(" | ")})ᵀ`, [W("Pfeil PQ", "Spitze minus Fuß.", diffRow("P", "Q", P, Q))]), retryG1);
  const mid: V3 = [nc[0], -nc[1], nc[2]];
  const g1 = u[1] * v[2], g2 = u[2] * v[1];
  const retryG2 = clash(g1, nc) || clash(g2, nc)
    ? `Bilde zuerst ${tn(u[1])} · ${tn(v[2])} und ${tn(u[2])} · ${tn(v[1])}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`
    : `Rechne zuerst ${tn(u[1])} · ${tn(v[2])} = ${tn(g1)} und ${tn(u[2])} · ${tn(v[1])} = ${tn(g2)}. Die erste Komponente ist die Differenz, die anderen beiden genauso.`;
  const s2 = withRetry(step("Berechne n = u × v (in dieser Reihenfolge).", [vecInput(nc, { lead: "\\vec{n}=\\vec{u}\\times\\vec{v}=", wrongs: [...(nc[1] !== 0 ? [{ v: mid, message: "Die mittlere Komponente hat das falsche Vorzeichen: u₃v₁ − u₁v₃.", next: "Mittlere Komponente: u₃v₁ − u₁v₃." }] : []), { v: mulV(nc, -1), message: "Das ist v × u: Die Reihenfolge ist u × v.", next: "Die Reihenfolge der Faktoren bestimmt das Vorzeichen." }] })], `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welche drei Zahlen liefert das Vektorprodukt?`, `n = (${nc.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente.", `\\vec{u}\\times\\vec{v}=${texVec(u)}\\times ${texVec(v)}=${texCrossNum(u, v)}=${texVec(nc)}`)]), retryG2);
  const ipG3 = safeProd(PQ, nc, [z]);
  const retryG3 = ipG3 >= 0
    ? `Multipliziere zuerst ${tn(PQ[ipG3])} · ${tn(nc[ipG3])} = ${tn(PQ[ipG3] * nc[ipG3])}. Addiere die anderen beiden Produkte dazu.`
    : `Multipliziere PQ und n komponentenweise und addiere.`;
  const s3 = withRetry(numStep({
    instr: "Berechne das Skalarprodukt PQ · n.", lead: "\\overrightarrow{PQ}\\cdot\\vec{n}=", answer: z,
    mistakes: z === 0 ? [] : [fe(-z, "Das Vorzeichen stimmt nicht: Multipliziere Komponente für Komponente und addiere.", "Rechne jede Komponente einzeln nach.", 0,
      "Das Vorzeichen des Skalarprodukts folgt aus den Vorzeichen der Komponenten.", `Richtig: PQ · n = ${z}.`, "Vorzeichen", "Komponenten mit Vorzeichen multiplizieren und addieren.")],
    hint: `PQ$\\left(${PQ.map(tn).join("\\mid")}\\right)$ und n$\\left(${nc.map(tn).join("\\mid")}\\right)$: Welche Zahl ergibt das Skalarprodukt?`,
    expl: "Komponenten multiplizieren und addieren. Das Vorzeichen spielt erst im nächsten Schritt keine Rolle mehr.",
    worked: [W("Skalarprodukt", "Komponenten multiplizieren und addieren.", dotRows("\\overrightarrow{PQ}\\cdot\\vec{n}", PQ, nc))],
  }), retryG3);
  const ipG4 = [0, 1, 2].find((i) => !clash(nc[i], [len]) && !clash(nc[i] * nc[i], [len]));
  const retryG4 = ipG4 !== undefined
    ? `Quadriere zuerst ${tn(nc[ipG4])}, das ergibt ${tn(nc[ipG4] * nc[ipG4])}. Quadriere auch die anderen beiden Komponenten und addiere.`
    : `Quadriere die drei Komponenten von n und addiere die Quadrate.`;
  const s4 = withRetry(numStep({
    instr: "Berechne den Betrag von n.", lead: "\\left|\\vec{n}\\right|=", answer: len,
    mistakes: [...feIf(n2V(nc), len, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 0,
      "Die Quadratsumme ist |n|²; erst die Wurzel liefert den Betrag.", `Richtig: |n| = ${len}.`, "Wurzel vergessen", "|n| = √(n₁²+n₂²+n₃²)."), ...feIf(nc.reduce((s, x) => s + Math.abs(x), 0), len, "Die Beträge der Komponenten dürfen nicht einfach addiert werden: erst quadrieren, addieren, dann die Wurzel.", "Betrag = Wurzel aus der Summe der Quadrate.", 0,
      "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: |n| = ${len}.`, "Summe der Beträge", "|n| = √(n₁²+n₂²+n₃²).")],
    hint: "Quadriere die Komponenten deines Vektors n und addiere. Was ergibt die Wurzel?",
    expl: "|n| = √(n₁² + n₂² + n₃²).", worked: [W("Betrag", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\vec{n}\\right|", nc))],
  }), retryG4);
  const absZ2 = Math.abs(z);
  const absSafe2 = !clash(absZ2, [dist]), lenSafe2 = !clash(len, [dist]);
  const retryG5 = absSafe2 && lenSafe2
    ? `Der Betrag des Zählers ist ${tn(absZ2)}, die Länge von n ist ${tn(len)}.`
    : absSafe2
      ? `Der Betrag des Zählers ist ${tn(absZ2)}.`
      : lenSafe2
        ? `Die Länge von n ist ${tn(len)}.`
        : `Rechne mit dem Betrag des Zählers und der Länge von n.`;
  const s5 = withRetry(numStep({
    instr: "Berechne den Abstand von g und h.", lead: "d=", unit: "LE", answer: dist,
    mistakes: [...feIf(Math.abs(z), dist, "Das ist der Betrag des Zählers. Teile noch durch |n|.", "Teile durch den Betrag von n.", 0,
      "Der Betrag des Skalarprodukts ist noch kein Abstand: Es fehlt die Division durch |n|.", `Richtig: d = ${dist} LE.`, "Division durch |n|", "d = |PQ·n| : |n|."), ...(z < 0 ? feIf(z / len, dist, "Ein Abstand ist nie negativ: Der Betrag macht aus dem Wert eine positive Zahl.", "Betrag des Skalarprodukts, dann durch |n| teilen.", 0,
      "Ein Abstand ist nie negativ.", `Richtig: d = ${dist} LE.`, "Betrag vergessen", "d = |PQ·n| : |n|.") : [])],
    hint: "Zähler und |n| stehen fest. Was ergibt der Betrag des Zählers geteilt durch |n|?",
    expl: "d = |PQ · n| : |n|.", worked: [W("Abstand", "Betrag des Skalarprodukts durch |n|.", `d=\\frac{\\left|\\overrightarrow{PQ}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|${tn(z)}\\right|}{${tn(len)}}=${tn(dist)}\\text{ LE}`)],
  }), retryG5);
  return { intro, steps: [s1, s2, s3, s4, s5], context: `formel2-${nn}` };
}

const FR_R = [
  "PQ · n₀ ist die Länge der Projektion von PQ auf die gemeinsame Lotrichtung.",
  "Der Betrag |PQ · n₀| ist der Anteil von PQ in Richtung des gemeinsamen Lotes.",
  "PQ · n₀ misst, wie weit Q von der Ebene durch g in Lotrichtung entfernt liegt.",
];
const FR_W: Opt5[] = [
  { text: "PQ · n₀ ist der Winkel zwischen den Vektoren PQ und n₀, gemessen in Grad.", message: "Ein Skalarprodukt ist kein Winkel; der Winkel steckt im Kosinus." },
  { text: "PQ · n₀ ist die Länge des Verbindungsvektors PQ der beiden Stützpunkte.", message: "Die Länge von PQ wäre |PQ|, und die ist im Allgemeinen größer als der Abstand der Geraden." },
  { text: "PQ · n₀ ist immer gleich 1, weil n₀ ein Einheitsvektor ist und PQ · n₀ = 1 gilt.", message: "Nur n₀ · n₀ ist 1 (n₀ hat die Länge 1); PQ · n₀ hängt von PQ ab." },
  { text: "PQ · n₀ ist der Abstand der Stützpunkte P und Q, also die kürzeste Verbindung.", message: "Der Abstand der Stützpunkte ist |PQ|; er ist nie kleiner als der Abstand der Geraden." },
  { text: "PQ · n₀ ist die Länge von n₀, mit der Länge des Vektors PQ multipliziert.", message: "n₀ hat die Länge 1; die Multiplikation mit n₀ ändert keine Länge." },
];
const gcdN = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdN(b, a % b));
function formLv3(rng: () => number) {
  const nn = pick(rng, [3, 7, 9, 11]);
  const pool = (nn === 3 ? [[1, 2, 2]] : nn === 7 ? [[2, 3, 6]] : nn === 9 ? [[1, 4, 8], [4, 4, 7]] : [[2, 6, 9], [6, 6, 7]]) as number[][];
  const n0 = pick(rng, pool);
  const n = n0.map((x) => x * pick(rng, [1, -1])) as V3;
  const PQ = retry(() => { const x = randV(rng, -6, 6); const zz = dotV(x, n); return zz !== 0 && Math.abs(zz) < 100 ? x : null; });
  const z = dotV(PQ, n);
  const num = Math.abs(z), g = gcdN(num, nn);
  const form = (num % nn === 0 ? { kind: "int" as const, v: num / nn } : { kind: "frac" as const, p: num / g, q: nn / g });
  const right = pick(rng, FR_R);
  const wrongs = shuffle(rng, FR_W).slice(0, 3);
  const intro: Content[] = [{ t: "text", parts: ["Der Abstand windschiefer Geraden lässt sich mit d = |PQ · n₀| berechnen (P, Q Stützpunkte, n₀ Einheitsvektor, senkrecht auf beiden Richtungsvektoren)."] }];
  const s1 = step("Warum liefert |PQ · n₀| den Abstand der Geraden?", [pickShuffled(rng, { text: right }, wrongs.map((w) => ({ text: w.text, message: w.message, why: "Das Skalarprodukt mit einem Einheitsvektor gibt die Komponente von PQ in Lotrichtung an.", next: "Überlege, was das Skalarprodukt mit einem Einheitsvektor bedeutet.", short: `Richtig: ${right}` })), 0)],
    "n₀ hat die Länge 1: Was misst PQ · n₀ in Richtung des gemeinsamen Lots?", right, [
      W("Skalarprodukt mit Einheitsvektor", "PQ · n₀ ist der Betrag der Komponente von PQ in Richtung von n₀.", "\\overrightarrow{PQ}\\cdot\\vec{n}_0=\\left|\\overrightarrow{PQ}\\right|\\cdot\\cos(\\varphi)"),
      W("Lotrichtung", "Das gemeinsame Lot steht senkrecht auf beiden Geraden: Sein Anteil an PQ ist der Abstand.", "d=\\left|\\overrightarrow{PQ}\\cdot\\vec{n}_0\\right|"),
    ]);
  const dField = formField("d=", form, { unit: "LE" });
  const nTxt = texVec(n);
  const bannedF3 = form.kind === "int" ? [form.v] : [form.p, form.q];
  const ipF3 = safeProd(PQ, n, bannedF3);
  const retryF3 = ipF3 >= 0
    ? `Multipliziere zuerst ${tn(PQ[ipF3])} · ${tn(n[ipF3])} = ${tn(PQ[ipF3] * n[ipF3])}. Addiere die anderen beiden Produkte dazu.`
    : `Multipliziere PQ und n komponentenweise und addiere.`;
  const s2 = withRetry(step(`Berechne den Abstand für PQ = (${PQ.map(fm).join(" | ")})ᵀ und n₀ = ⅟${nn} · (${n.map(fm).join(" | ")})ᵀ. Gib einen vollständig gekürzten Bruch oder eine ganze Zahl an.`.replace("⅟", "1/"), [mt(`\\overrightarrow{PQ}=${texVec(PQ)},\\quad \\vec{n}_0=\\frac{1}{${nn}}\\cdot ${nTxt}`), dField], `Bilde PQ · n. Was ergibt der Betrag geteilt durch ${nn}?`, form.kind === "int" ? String(form.v) : `${form.p}/${form.q}`, [
    W("Skalarprodukt mit n", "Komponenten multiplizieren und addieren.", dotRows("\\overrightarrow{PQ}\\cdot\\vec{n}", PQ, n)),
    W("Abstand", "Betrag durch |n| teilen und kürzen.", `d=\\frac{\\left|${tn(z)}\\right|}{${tn(nn)}}=${form.kind === "int" ? tn(form.v) : `\\frac{${tn(form.p)}}{${tn(form.q)}}`}\\text{ LE}`),
  ]), retryF3);
  return { intro, steps: [s1, s2], context: `formel3-${nn}` };
}
reg("abstand-wg-formel", formLv1, formLv2, formLv3);

