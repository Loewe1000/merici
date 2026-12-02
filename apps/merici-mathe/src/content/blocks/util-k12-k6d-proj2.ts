// Jahrgang 12/13 · Kapitel 6.6 (Datei k12-k6d): projektion-matrix-bestimmen, projektion-unverzerrt, projektion-eigenschaften, projektion-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.6.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, regIn, ptInput, text, step, subV, addV, mulV, QUADS, permSign, fixMinus, type Wrong } from "./util-k12-k6";
import { claimStep, reasonStep, lenOk, take, type Claim, type Reasons } from "./util-k12-k6d-aus";
import { R } from "./util-k12-k6d-reasons";
import { G, R as Row, colSegs, fixRowStep, rowsContent, rowsTex as numTex, type RRow, type Seg } from "./util-k12-fehlerab";
import {
  nf, mixChoice, fixedChoice, ynFixed, D$, vT, isWhole, halfInt, mProj, bild, win2, coordBild, quader, texMat,
  cl, fm, tn, tp, kl, sqTxt, shuffle, pick, coin, randInt, mx, mt, texVec, type V3, type Pair, plus } from "./util-k12-k6d";

export const proj2Blocks: BlockDef[] = [];
const reg = regIn(proj2Blocks);

const MAT = `\\begin{pmatrix}a&1&0\\\\b&0&1\\end{pmatrix}`;
const rowsTex = (rows: readonly string[]) => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const aligned = rowsTex;

// ===========================================================================
// 1. projektion-matrix-bestimmen

/** Koeffizient a oder b: ganz −3 … 3 (ohne 0) oder, wenn halb erlaubt, ±0,5 / ±1,5 */
const coef = (rng: Rng, half: boolean): number => pick(rng, [-1, 1, ...(half ? [-1.5, -0.5, -0.5, 0.5, 1.5] : [])]);
function mbWrongs(p1: number, p2: number, q: number, which: "a" | "b"): [number, string, string?][] {
  const out: [number, string, string?][] = [];
  out.push([cl(q - 0), `Du hast ${which === "a" ? "p₂" : "p₃"} nicht abgezogen: Die Zeile heißt ${which === "a" ? "a" : "b"} · p₁ + ${which === "a" ? "p₂" : "p₃"} = ${which === "a" ? "x₂′" : "x₃′"}.`, "Stelle die Gleichung auf und löse sie nach der Unbekannten."]);
  out.push([cl(q + p2), "Prüfe das Vorzeichen: Du musst die Zahl auf der linken Seite abziehen, nicht addieren.", "Subtrahiere erst, dann teile."]);
  if (p1 !== 1) out.push([cl(q - p2), `Du hast noch nicht durch p₁ = ${fm(p1)} geteilt.`, "Teile durch den Faktor vor der Unbekannten."]);
  return out;
}
function mbSteps(P: V3, a: number, b: number, extra: Content[]): ReturnType<typeof step>[] {
  const q = bild(a, b, P);
  const [p1, p2, p3] = P;
  const s12 = step("Bestimme a und b.", [...extra, mx().t("a=").gap(nf(a, mbWrongs(p1, p2, q[0], "a"), { width: 3 })).t(",\\quad b=").gap(nf(b, mbWrongs(p1, p3, q[1], "b"), { width: 3 })).done("left")], `Setze $P(${P.map(tn).join(" \\mid ")})$ und $P'(${q.map(tn).join(" \\mid ")})$ ein: Welche Gleichung für $a$ entsteht?`, `a = ${fm(a)}, b = ${fm(b)}`, [W("Erste Zeile", "x₂′ = a · p₁ + p₂ nach a auflösen.", eqRow(p1, p2, q[0], "a", a)), W("Zweite Zeile", "x₃′ = b · p₁ + p₃ nach b auflösen.", eqRow(p1, p3, q[1], "b", b))]);
  const aInRow = [p1, p2, q[0]].some((x) => x === a);
  s12.hintRetry = aInRow
    ? `Die erste Zeile lautet a · p₁ + p₂ = x₂′. Bringe p₂ auf die andere Seite und teile durch p₁, dann genauso mit b.`
    : `In der ersten Zeile steht ${kl(p1)} · a + ${kl(p2)} = ${fm(q[0])}. Stelle die Gleichung nach a um.`;
  return [s12];
}
function eqRow(p1: number, p: number, rhs: number, name: string, val: number): string {
  const num = cl(rhs - p);
  return p1 === 1
    ? `\\begin{aligned}${tn(p1)}\\cdot ${name}${plus(p)}&=${tn(rhs)}\\\\${name}&=${tn(rhs)}-${tp(p)}=${tn(val)}\\end{aligned}`
    : `\\begin{aligned}${tn(p1)}\\cdot ${name}${plus(p)}&=${tn(rhs)}\\\\${tn(p1)}\\cdot ${name}&=${tn(num)}\\\\${name}&=${tn(val)}\\end{aligned}`;
}
function mbGiven(P: V3, q: Pair): Content[] {
  return [text(`Eine Schrägbild-Matrix M = (a 1 0; b 0 1) bildet P(${P.map(fm).join(" | ")}) auf P′(${q.map(fm).join(" | ")}) ab. Bestimme a und b. Die Zahlen a und b legen fest, wie die x₁-Achse im Bild liegt (üblich: a = b = −0,5).`), mt(`${MAT}\\cdot ${texVec(P)}=\\begin{pmatrix}${tn(q[0])}\\\\${tn(q[1])}\\end{pmatrix}`)];
}
function mbL1(rng: Rng): Draft | null {
  const a = coef(rng, false), b = coef(rng, false);
  const P: V3 = [1, randInt(rng, -3, 5), randInt(rng, -3, 5)];
  return { intro: [], steps: mbSteps(P, a, b, mbGiven(P, bild(a, b, P))), context: `mb1-${a}-${b}` };
}
function mbL2(rng: Rng): Draft | null {
  const a = coef(rng, true), b = coef(rng, true);
  const p1 = pick(rng, [2, 3, 4]);
  if ((!isWhole(a) || !isWhole(b)) && p1 % 2 !== 0) return null;
  const P: V3 = [p1, randInt(rng, -3, 5), randInt(rng, -3, 5)];
  const q = bild(a, b, P);
  if (!q.every(isWhole)) return null;
  return { intro: [], steps: mbSteps(P, a, b, mbGiven(P, q)), context: `mb2-${p1}` };
}
function mbL3(rng: Rng): Draft | null {
  const l = pick(rng, [2, 4]), w = pick(rng, [2, 3]), h = pick(rng, [2, 3]);
  const a = coef(rng, l % 2 === 0), b = coef(rng, l % 2 === 0);
  const body = quader(l, w, h);
  const A: Pair = [0, 0], B = bild(a, b, [l, 0, 0]), D: Pair = [w, 0], E: Pair = [0, h];
  const G = bild(a, b, [l, w, h]);
  if (![B, G].every((p) => p.every(isWhole))) return null;
  const win = win2([A, B, D, E, G]);
  if (!win) return null;
  const pic = coordBild(win, {
    points: [{ at: A, label: "A′" }, { at: B, label: "B′" }, { at: D, label: "D′" }, { at: E, label: "E′" }],
    lines: [{ points: [A, B] }, { points: [A, D] }, { points: [A, E] }].map((x) => ({ ...x, color: "accent" as const })),
  });
  const given: Content[] = [text(`Ein ${body.words} (A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse, E auf der x₃-Achse) wurde mit einer Schrägbild-Matrix M = (a 1 0; b 0 1) auf die x₂x₃-Ebene abgebildet. Eingezeichnet sind A′, B′, D′ und E′ sowie die Bilder der Kanten AB, AD und AE.`), pic];
  const wrA: [number, string, string?][] = [[B[0], `Du hast die x₂′-Koordinate von B′ als a genommen; B hat p₁ = ${fm(l)}, also gilt a · ${fm(l)} = x₂′ von B′.`, "Teile durch die Kantenlänge in x₁-Richtung."]];
  const wrB: [number, string, string?][] = [[B[1], `Du hast die x₃′-Koordinate von B′ als b genommen; B hat p₁ = ${fm(l)}, also gilt b · ${fm(l)} = x₃′ von B′.`, "Teile durch die Kantenlänge in x₁-Richtung."]];
  const s12 = step("Bestimme a und b aus dem Bild.", [...given, mx().t("a=").gap(nf(a, wrA.filter(([v]) => v !== a), { width: 3 })).t(",\\quad b=").gap(nf(b, wrB.filter(([v]) => v !== b), { width: 3 })).done("left")], `Lies B′ im Bild ab. B liegt bei (${fm(l)} | 0 | 0): Welche Gleichung ergibt sich für a?`, `a = ${fm(a)}, b = ${fm(b)}`, [W("Ecke B: a", "B hat die Koordinaten (l | 0 | 0): B′ = (a · l | b · l).", `\\begin{aligned}a\\cdot ${tn(l)}&=${tn(B[0])}\\\\a&=${tn(a)}\\end{aligned}`), W("Ecke B: b", "Zweite Koordinate von B′.", `\\begin{aligned}b\\cdot ${tn(l)}&=${tn(B[1])}\\\\b&=${tn(b)}\\end{aligned}`)]);
  const Gp = [l, w, h] as V3;
  const wr: Wrong[] = [{ v: [cl(a + w), cl(b + h)], message: "Der Faktor a gehört zu p₁ = l: x₂′ = a · l + w, x₃′ = b · l + h.", next: "Multipliziere die Kantenlänge in x₁-Richtung mit a bzw. b." }, { v: [G[1], G[0]], message: "Die Koordinaten sind vertauscht: Zuerst x₂′, dann x₃′.", next: "Erste Zeile gibt x₂′, zweite Zeile x₃′." }];
  const s3 = step("Gib den Bildpunkt von G an.", [...given, text(`G(${Gp.map(fm).join(" | ")})`), ptInput(G, { name: "G'", wrongs: wr, width: 3 })], `Setze G(${Gp.map(fm).join(" | ")}) ein: Welche zwei Produkte stehen in der ersten Zeile?`, `G′(${G.map(fm).join(" | ")})`, [W("Bildpunkt G′", "Zeile mal Spalte.", `\\begin{pmatrix}${tp(a)}\\cdot ${tp(l)}${plus(w)}\\\\${tp(b)}\\cdot ${tp(l)}${plus(h)}\\end{pmatrix}=\\begin{pmatrix}${tn(G[0])}\\\\${tn(G[1])}\\end{pmatrix}`)]);
  const aTxt = a === G[0] || a === G[1] ? "a" : kl(a);
  s3.hintRetry = `Für G(${Gp.map(fm).join(" | ")}) beginnst du mit ${aTxt} · ${fm(l)} + ${fm(w)} für x₂′. Wie lautet danach x₃′?`;
  return { intro: [], steps: [s12, s3], context: `mb3-${l}-${w}-${h}` };
}
reg("projektion-matrix-bestimmen", mbL1, mbL2, mbL3);

// ===========================================================================
// 2. projektion-unverzerrt

interface Unv { A: V3; B: V3; d: V3; axis: 2 | 3; a: number; b: number; L?: number }
const AXN = { 2: "x₂", 3: "x₃" } as const;
/** Bildvektor der Strecke AB */
const imgVec = (a: number, b: number, d: readonly number[]): Pair => bild(a, b, d);
function mkUnvParallel(rng: Rng): Unv | null {
  const axis = pick(rng, [2, 3] as const);
  const k = coef(rng, true);
  const d1 = pick(rng, [1, 2, 3, 4]);
  if (!isWhole(k) && d1 % 2 !== 0) return null;
  const free = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  // axis 2: Bild parallel zur x₂-Achse → x₃′-Differenz 0: b·d1 + d3 = 0; axis 3: a·d1 + d2 = 0
  const d: V3 = axis === 2 ? [d1, free, cl(-k * d1)] : [d1, cl(-k * d1), free];
  const A: V3 = [randInt(rng, -2, 3), randInt(rng, -2, 3), randInt(rng, -2, 3)];
  const other = coef(rng, false);
  return { A, B: addV(A, d), d, axis, a: axis === 3 ? k : other, b: axis === 2 ? k : other };
}
const unvIntro = (u: Unv, extra = ""): Content[] => [text(`Eine Schrägbild-Matrix M = (a 1 0; b 0 1) soll die Strecke AB mit A(${u.A.map(fm).join(" | ")}) und B(${u.B.map(fm).join(" | ")}) so abbilden, dass ${extra}`)];
function unL1(rng: Rng): Draft | null {
  const u = mkUnvParallel(rng);
  if (!u) return null;
  const ax = u.axis, nm = ax === 2 ? "b" : "a";
  const coefD = ax === 2 ? u.d[2] : u.d[1];
  const k = ax === 2 ? u.b : u.a;
  const given = unvIntro(u, `das Bild A′B′ parallel zur ${AXN[ax]}-Achse verläuft. Bestimme ${nm}.`);
  const other = ax === 2 ? "x₃′" : "x₂′";
  const f = mx().t("");
  f.gap(nf(u.d[0], [[coefD, `Die Zahl vor ${nm} ist die Differenz der x₁-Koordinaten von B und A, nicht die der anderen Koordinaten.`, "Bilde AB = B − A und lies die erste Koordinate ab."]], { width: 3, row: 1 }));
  f.t(`\\cdot ${nm}+`);
  f.gap(nf(coefD, [[u.d[0], "Die Zahl ohne Unbekannte ist die Koordinate des Verbindungsvektors, die in der Zeile steht, nicht seine erste.", "Setze AB in die entsprechende Zeile der Matrix ein."]], { width: 3, row: 1 }));
  f.t("=0");
  const gl = f.done("left");
  const st1 = step(`Stelle eine Gleichung für ${nm} auf: Die ${other}-Koordinaten von A′ und B′ sollen übereinstimmen.`, [...given, gl], `Bilde AB = B − A = $${texVec(u.d)}$. Welche Koordinate des Bildvektors muss 0 sein, damit A′B′ parallel zur ${AXN[ax]}-Achse liegt?`, `${tn(u.d[0])}·${nm} + ${tn(coefD)} = 0`, [
    W("Verbindungsvektor", "AB = B − A.", `\\overrightarrow{AB}=\\vec{b}-\\vec{a}=${texVec(u.B)}-${texVec(u.A)}=${texVec(u.d)}`),
    W("Bedingung", `Die ${other}-Koordinate des Bildvektors ist ${ax === 2 ? "b · d₁ + d₃" : "a · d₁ + d₂"}; sie soll 0 sein.`, `${tn(u.d[0])}\\cdot ${nm}${plus(coefD)}=0`),
  ]);
  const wr: [number, string, string?][] = [[coefD, `Du hast nicht durch ${fm(u.d[0])} geteilt.`, "Löse die Gleichung nach der Unbekannten."], [cl(-k), "Prüfe das Vorzeichen: Bringe die Zahl auf die andere Seite.", "Auf beiden Seiten gleich umformen."]];
  const st2 = step(`Bestimme ${nm}.`, [...given, mx().t(`${nm}=`).gap(nf(k, wr.filter(([v]) => v !== k && (v !== coefD || u.d[0] !== 1)), { width: 3 })).done("left")], `In ${tn(u.d[0])}·${nm} + ${tn(coefD)} = 0: Welche Zahl bringst du zuerst auf die andere Seite?`, `${nm} = ${fm(k)}`, [W("Auflösen", "Zahl auf die andere Seite, dann teilen.", `\\begin{aligned}${tn(u.d[0])}\\cdot ${nm}&=${tn(cl(-coefD))}\\\\${nm}&=${tn(k)}\\end{aligned}`)]);
  st1.hintRetry = `AB = (${u.d.map(fm).join(" | ")}): Die erste Koordinate ${fm(u.d[0])} steht vor ${nm}, die ${ax === 2 ? "dritte" : "zweite"} Koordinate ${fm(coefD)} ist die Zahl ohne ${nm}.`;
  st2.hintRetry = k === coefD || k === u.d[0]
    ? `Bringe die Zahl ohne ${nm} auf die andere Seite. Teile danach durch die Zahl vor ${nm}.`
    : `In ${kl(u.d[0])} · ${nm} + ${kl(coefD)} = 0 bringst du zuerst ${kl(coefD)} auf die andere Seite. Teile danach durch ${kl(u.d[0])}.`;
  return { intro: [], steps: [st1, st2], context: `un1-${ax}` };
}
function mkUnvLen(rng: Rng): Unv | null {
  const axis = pick(rng, [2, 3] as const);
  const quad = pick(rng, QUADS.filter((q) => q.d <= 9 && q.a > 0));
  const d = permSign(rng, [quad.a, quad.b, quad.c]);
  const L = quad.d;
  if (d[0] === 0) return null;
  // axis 3: a = −d2/d1, b = (L − d3)/d1 (B′ über A′); axis 2: b = −d3/d1, a = (L − d2)/d1 (B′ rechts von A′)
  const par = axis === 3 ? -d[1] / d[0] : -d[2] / d[0];
  const len = axis === 3 ? (L - d[2]) / d[0] : (L - d[1]) / d[0];
  if (!halfInt(par) || !halfInt(len) || par === 0 && false) return null;
  if (Math.abs(par) > 1.5 || Math.abs(len) > 1.5) return null;
  const A: V3 = [randInt(rng, -2, 3), randInt(rng, -2, 3), randInt(rng, -2, 3)];
  return { A, B: addV(A, d), d, axis, a: axis === 3 ? par : len, b: axis === 3 ? len : par, L };
}
const unvCond = (u: Unv) => `das Bild A′B′ parallel zur ${AXN[u.axis]}-Achse verläuft, B′ ${u.axis === 3 ? "über" : "rechts von"} A′ liegt und A′B′ genauso lang ist wie AB.`;
function unSteps(u: Unv, o: { withLen: boolean; C?: V3 }): ReturnType<typeof step>[] {
  const ax = u.axis, L = u.L!;
  const kpar = ax === 3 ? u.a : u.b, nmPar = ax === 3 ? "a" : "b";
  const klen = ax === 3 ? u.b : u.a, nmLen = ax === 3 ? "b" : "a";
  const dPar = ax === 3 ? u.d[1] : u.d[2];
  const dLen = ax === 3 ? u.d[2] : u.d[1];
  const given = unvIntro(u, unvCond(u));
  const otherPar = ax === 3 ? "x₂′" : "x₃′", otherLen = ax === 3 ? "x₃′" : "x₂′";
  const st: ReturnType<typeof step>[] = [];
  const stPar = step(`Bestimme ${nmPar} (parallel zur ${AXN[ax]}-Achse).`, [...given, mx().t(`${nmPar}=`).gap(nf(kpar, [[cl(-dPar), "Du hast nicht durch die erste Koordinate von AB geteilt.", "Löse d₁ · Unbekannte + d₂ = 0 (bzw. d₃) nach der Unbekannten."], [cl(dPar / u.d[0]), `Prüfe das Vorzeichen: Die ${otherPar}-Koordinaten von A′ und B′ stimmen überein, also ist die Summe 0.`, "Bringe die Zahl auf die andere Seite."]].filter(([v]) => v !== kpar) as [number, string, string?][], { width: 3, row: 1 })).done("left")], `Bilde AB = $${texVec(u.d)}$. Welche Koordinate des Bildvektors muss 0 sein, damit A′B′ parallel zur ${AXN[ax]}-Achse liegt?`, `${nmPar} = ${fm(kpar)}`, [
    W("Verbindungsvektor", "AB = B − A.", `\\overrightarrow{AB}=${texVec(u.B)}-${texVec(u.A)}=${texVec(u.d)}`),
    W("Parallel", `Die ${otherPar}-Koordinate des Bildvektors ist 0.`, `\\begin{aligned}${nmPar}\\cdot ${tp(u.d[0])}${plus(dPar)}&=0\\\\${nmPar}&=${tn(kpar)}\\end{aligned}`),
  ]);
  stPar.hintRetry = `AB = (${u.d.map(fm).join(" | ")}): Die erste Koordinate ${fm(u.d[0])} steht vor ${nmPar}, die ${ax === 2 ? "dritte" : "zweite"} Koordinate ${fm(dPar)} ist die Zahl ohne ${nmPar}.`;
  st.push(stPar);
  if (o.withLen) {
    const n2 = u.d.reduce((s, x) => s + x * x, 0);
    const stLen = step("Wie lang ist die Strecke AB?", [...given, mx().t("\\left|\\overrightarrow{AB}\\right|=").gap(nf(L, [[n2, "Das ist das Quadrat der Länge: Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme."], [u.d.reduce((s, x) => s + Math.abs(x), 0), "Die Länge ist nicht die Summe der Beträge, sondern die Wurzel aus der Quadratsumme.", "Satz des Pythagoras im Raum."]].filter(([v]) => v !== L) as [number, string, string?][], { width: 3 })).done("left")], `Für AB = $${texVec(u.d)}$: Was rechnest du mit den drei Koordinaten, um die Länge zu erhalten?`, `${fm(L)}`, [W("Länge", "Satz des Pythagoras im Raum.", `\\left|\\overrightarrow{AB}\\right|=\\sqrt{${u.d.map((x) => tp(x) + "^{2}").join("+")}}=\\sqrt{${tn(n2)}}=${tn(L)}`)]);
    stLen.hintRetry = `Quadriere die drei Koordinaten von AB: ${sqTxt(u.d[0])}, ${sqTxt(u.d[1])} und ${sqTxt(u.d[2])}. Addiere sie dann.`;
    st.push(stLen);
  }
  const eqLen = `${nmLen}\\cdot ${tp(u.d[0])}${plus(dLen)}&=${tn(L)}`;
  const stLen2 = step(`Bestimme ${nmLen} (gleiche Länge, B′ ${ax === 3 ? "über" : "rechts von"} A′).`, [...given, mx().t(`${nmLen}=`).gap(nf(klen, [[cl((-L - dLen) / u.d[0]), `Beachte, dass B′ ${ax === 3 ? "über" : "rechts von"} A′ liegt: Die ${otherLen}-Koordinate des Bildvektors ist +${fm(L)}, nicht −${fm(L)}.`, "Setze +Länge ein."], [cl(L / u.d[0]), `Die ${otherLen}-Koordinate des Bildvektors ist ${nmLen} · d₁ + ${ax === 3 ? "d₃" : "d₂"}; vergiss die Summe nicht.`, "Stelle die Gleichung auf und löse sie."], [cl((L + dLen) / u.d[0]), "Prüfe das Vorzeichen: Bringe die Zahl auf die andere Seite.", "Auf beiden Seiten gleich umformen."]].filter(([v]) => v !== klen) as [number, string, string?][], { width: 3 })).done("left")], `A(${u.A.map(fm).join(" | ")}): Der Bildvektor ist so lang wie AB und zeigt nach ${ax === 3 ? "oben" : "rechts"}. Welche Gleichung stellst du für ${nmLen} auf?`, `${nmLen} = ${fm(klen)}`, [
    W("Länge im Bild", `Der Bildvektor hat die Länge |AB|; er zeigt ${ax === 3 ? "nach oben" : "nach rechts"}.`, `\\begin{aligned}${eqLen}\\\\${nmLen}&=\\frac{${tn(L)}-${tp(dLen)}}{${tn(u.d[0])}}=${tn(klen)}\\end{aligned}`),
  ]);
  stLen2.hintRetry = `Die ${otherLen}-Koordinate des Bildvektors soll ${fm(L)} sein. Setze also ${nmLen} · ${kl(u.d[0])} + ${kl(dLen)} gleich ${fm(L)}.`;
  st.push(stLen2);
  if (o.C) {
    const C = o.C;
    const Cp = bild(u.a, u.b, C);
    const wr: Wrong[] = [{ v: [cl(u.a + C[1]), cl(u.b + C[2])], message: "Der Faktor a gehört zu p₁: x₂′ = a · p₁ + p₂, x₃′ = b · p₁ + p₃.", next: "Multipliziere p₁ mit a bzw. b." }, { v: [Cp[1], Cp[0]], message: "Die Koordinaten sind vertauscht: erst x₂′, dann x₃′." }];
    const stC = step("Gib den Bildpunkt von C an.", [text(`Mit diesen Werten von a und b: C(${C.map(fm).join(" | ")}).`), ptInput(Cp, { name: "C'", wrongs: wr, width: 3 })], `Setze C(${C.map(fm).join(" | ")}) ein: Welche zwei Produkte stehen in der ersten Zeile?`, `C′(${Cp.map(fm).join(" | ")})`, [W("Bildpunkt C′", "Zeile mal Spalte mit den berechneten a und b.", `\\begin{pmatrix}${tp(u.a)}\\cdot ${tp(C[0])}${plus(C[1])}\\\\${tp(u.b)}\\cdot ${tp(C[0])}${plus(C[2])}\\end{pmatrix}=\\begin{pmatrix}${tn(Cp[0])}\\\\${tn(Cp[1])}\\end{pmatrix}`)]);
    stC.hintRetry = `Für C(${C.map(fm).join(" | ")}) beginnst du mit ${kl(u.a)} · ${kl(C[0])} + ${kl(C[1])} für x₂′.`;
    st.push(stC);
  }
  void L;
  return st;
}
function unL2(rng: Rng): Draft | null {
  const u = mkUnvLen(rng);
  if (!u) return null;
  const im = imgVec(u.a, u.b, u.d);
  if (Math.abs(Math.hypot(im[0], im[1]) - u.L!) > 1e-9) return null;
  return { intro: [], steps: unSteps(u, { withLen: true }), context: `un2-${u.axis}` };
}
function unL3(rng: Rng): Draft | null {
  const u = mkUnvLen(rng);
  if (!u) return null;
  const even = !isWhole(u.a) || !isWhole(u.b);
  const C: V3 = [even ? 2 * randInt(rng, -2, 2) : randInt(rng, -2, 3), randInt(rng, -2, 4), randInt(rng, -2, 4)];
  if (C[0] === 0 || C.join() === u.A.join() || C.join() === u.B.join()) return null;
  const Cp = bild(u.a, u.b, C);
  if (!Cp.every(isWhole)) return null;
  return { intro: [], steps: unSteps(u, { withLen: false, C }), context: `un3-${u.axis}` };
}
reg("projektion-unverzerrt", unL1, unL2, unL3);

// ===========================================================================
// 3. projektion-eigenschaften

type P1 = { w: Claim; f: Claim };
const PE1: P1[] = [
  {
    w: { ctx: "e1w", text: "Parallele Strecken im Raum haben im Schrägbild parallele Bilder (oder Bildpunkte).", truth: true, fact: "Parallele Strecken haben Richtungsvektoren, die Vielfache voneinander sind; die Matrix erhält diese Vielfachen.", reasons: R.e1w, hint: "Sind zwei Strecken parallel, dann sind ihre Richtungsvektoren Vielfache. Was macht die Matrix mit Vielfachen?" },
    f: { ctx: "e1f", text: "Das Schrägbild einer Strecke ist immer genauso lang wie die Strecke selbst.", truth: false, fact: "Strecken in Strahlrichtung werden zu einem Punkt, andere werden verkürzt oder verlängert.", reasons: R.e1f, hint: "Vergleiche eine Strecke in Strahlrichtung mit einer quer dazu: Bleibt jede Länge gleich?" },
  },
  {
    w: { ctx: "e2w", text: "Das Schrägbild eines Parallelogramms ist wieder ein Parallelogramm (oder zu einer Strecke entartet).", truth: true, fact: "Gegenüberliegende Seiten sind parallel und gleich lang; das gilt für ihre Bilder wieder.", reasons: R.e2w, hint: "Was geschieht mit den beiden Paaren paralleler Seiten eines Parallelogramms im Bild?" },
    f: { ctx: "e2f", text: "Das Schrägbild eines Quadrats ist immer wieder ein Quadrat.", truth: false, fact: "Rechte Winkel und gleiche Seitenlängen bleiben im Schrägbild nicht erhalten.", reasons: R.e2f, hint: "Bleiben rechte Winkel und gleiche Seitenlängen im Schrägbild erhalten?" },
  },
  {
    w: { ctx: "e3w", text: "Eine Strecke parallel zur x₂x₃-Ebene wird in wahrer Länge abgebildet.", truth: true, fact: "Ihr Verbindungsvektor hat die erste Koordinate 0; dann ist das Bild gleich den Koordinaten x₂ und x₃.", reasons: R.e3w, hint: "Welche erste Koordinate hat eine Strecke parallel zur x₂x₃-Ebene, und was macht die Matrix damit?" },
    f: { ctx: "e3f", text: "Eine Strecke in x₁-Richtung hat bei jeder Wahl von a und b ein gleich langes Bild.", truth: false, fact: "Das Bild einer Strecke der Länge l in x₁-Richtung hat die Länge l · √(a² + b²).", reasons: R.e3f, hint: "Berechne das Bild von $l\\cdot\\vec{e}_1$: Wie lang ist es in Abhängigkeit von a und b?" },
  },
  {
    w: { ctx: "e4w", text: "Für a = b = 0 ist das Bild des Punktes P(p₁ | p₂ | p₃) der Punkt (p₂ | p₃).", truth: true, fact: "Bei a = b = 0 lautet die Matrix (0 1 0; 0 0 1): Die Koordinate p₁ wird einfach weggelassen (senkrechte Projektion, Aufriss).", reasons: R.e4w, hint: "Setze a = b = 0 in die Matrix ein: Welche Koordinaten bleiben vom Punkt P?" },
    f: { ctx: "e4f", text: "Für a = b = 0 werden alle Punkte des Raumes auf den Ursprung abgebildet.", truth: false, fact: "Für a = b = 0 wird P(p₁ | p₂ | p₃) auf (p₂ | p₃) abgebildet: Die Matrix (0 1 0; 0 0 1) ist nicht die Nullmatrix.", reasons: R.e4f, hint: "Setze a = b = 0: Was wird aus der x₁-Koordinate, was aus p₂ und p₃?" },
  },
  {
    w: { ctx: "e5w", text: "Alle Punkte einer Geraden mit der Richtung (−1 | a | b) haben denselben Bildpunkt.", truth: true, fact: "Das sind genau die Punkte auf einem Projektionsstrahl.", reasons: R.e5w, hint: "Welche Punkte liegen auf einem Strahl durch den Bildpunkt?" },
    f: { ctx: "e5f", text: "Jeder Bildpunkt gehört zu genau einem Raumpunkt.", truth: false, fact: "Zu einem Bildpunkt gehören alle Punkte des Strahls mit der Richtung (−1 | a | b).", reasons: R.e5f, hint: "Wie viele Raumpunkte liegen auf dem Strahl, der auf denselben Bildpunkt führt?" },
  },
];
function peL1(rng: Rng): Draft | null {
  const idx = take(rng, [0, 1, 2, 3, 4], 2);
  const steps: ReturnType<typeof step>[] = [];
  const ctx: string[] = [];
  for (const i of idx) {
    const c = coin(rng) ? PE1[i].w : PE1[i].f;
    if (!c.reasons || !lenOk(c.reasons)) return null;
    steps.push(claimStep(c));
    const why = /^e[12]/.test(c.ctx) ? "Welche Eigenschaft der Abbildung erklärt die Aussage: Linearität oder Erhalt von Längen?" : /^e3/.test(c.ctx) ? "Welche Rolle spielt die erste Koordinate eines Verbindungsvektors im Bild?" : /^e4/.test(c.ctx) ? "Welche Einträge der Matrix werden für a = b = 0 zu 0, welche bleiben 1?" : "Welche Punkte liegen auf einem Strahl, und was haben sie gemeinsam?";
    steps.push(reasonStep(rng, c.reasons, "Welche Begründung passt?", why, "Diese Begründung passt nicht zur Aussage.", undefined, c.ctx));
    ctx.push(c.ctx);
  }
  return { intro: [], steps, context: `pe1-${ctx.join("-")}` };
}
function peL2(rng: Rng): Draft | null {
  const half = coin(rng, 0.3);
  const a = pick(rng, [-1, 1, ...(half ? [-1.5, -0.5, 0.5, 1.5] : [])]), b = pick(rng, [-1, 1, ...(half ? [-1.5, -0.5, 0.5, 1.5] : [])]);
  const needEven = !isWhole(a) || !isWhole(b);
  const rp = (): V3 => [needEven ? 2 * randInt(rng, -1, 2) : randInt(rng, -2, 3), randInt(rng, -2, 4), randInt(rng, -2, 4)];
  const A = rp(), B = rp(), C = rp();
  const par = coin(rng, 0.6);
  let D: V3 = addV(A, subV(C, B));
  if (!par) { const s = pick(rng, [[0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1], [0, 1, 1]] as V3[]); D = addV(D, s); }
  const dd = subV(C, B);
  const ab = subV(B, A);
  if (A.join() === B.join() || ab.every((x) => x === 0) || dd.every((x) => x === 0)) return null;
  // ABCD kein entartetes Parallelogramm im Raum: AB und BC nicht kollinear
  const cr = [ab[1] * dd[2] - ab[2] * dd[1], ab[2] * dd[0] - ab[0] * dd[2], ab[0] * dd[1] - ab[1] * dd[0]];
  if (cr.every((x) => x === 0)) return null;
  const pts = [A, B, C, D];
  const im = pts.map((p) => bild(a, b, p));
  if (!im.every((p) => p.every(isWhole)) || !D.every((x) => Math.abs(x) <= 6)) return null;
  const vAB = subV(im[1], im[0]) as unknown as Pair, vDC = subV(im[2], im[3]) as unknown as Pair;
  const truth = vAB[0] === vDC[0] && vAB[1] === vDC[1];
  if (truth !== par) return null;
  const intro: Content[] = [text(`Das Viereck ABCD hat die Ecken A(${A.map(fm).join(" | ")}), B(${B.map(fm).join(" | ")}), C(${C.map(fm).join(" | ")}) und D(${D.map(fm).join(" | ")}). Es wird mit M = (a 1 0; b 0 1), a = ${fm(a)} und b = ${fm(b)}, auf die x₂x₃-Ebene abgebildet.`)];
  const mk = (from: number, to: number, nm: string) => {
    const v = subV(im[to], im[from]);
    const dvec = subV(pts[to], pts[from]);
    const wr: Wrong[] = [{ v: [-v[0], -v[1]], message: "Das ist der Gegenvektor: Der Bildvektor zeigt von " + nm[0] + "′ nach " + nm[1] + "′ (Spitze minus Fuß).", next: "Spitze minus Fuß.", row: 1 }, { v: [dvec[1], dvec[2]], message: "Du hast die Koordinaten des Verbindungsvektors im Raum benutzt; der Bildvektor entsteht erst mit der Matrix.", next: "Rechne M · (Verbindungsvektor) oder bilde erst die Bildpunkte." }];
    return {
      v, wr, nm,
      worked: [
        W(`Bildpunkte ${nm[0]}′ und ${nm[1]}′`, "Zeile mal Spalte für beide Punkte.", `${nm[0]}'\\left(${tn(im[from][0])}\\,|\\,${tn(im[from][1])}\\right),\\ ${nm[1]}'\\left(${tn(im[to][0])}\\,|\\,${tn(im[to][1])}\\right)`),
        W(`Bildvektor ${nm[0]}′${nm[1]}′`, "Spitze minus Fuß.", `\\overrightarrow{${nm[0]}'${nm[1]}'}=\\begin{pmatrix}${tn(im[to][0])}-${tp(im[from][0])}\\\\${tn(im[to][1])}-${tp(im[from][1])}\\end{pmatrix}=${texVec(v)}`),
      ],
    };
  };
  const m1 = mk(0, 1, "AB"), m2 = mk(3, 2, "DC");
  const s12 = step("Berechne die Bildvektoren A′B′ und D′C′.", [...intro, mx().t("\\overrightarrow{A'B'}=").col(m1.v, { wrongs: m1.wr, width: 3 }).t("\\qquad \\overrightarrow{D'C'}=").col(m2.v, { wrongs: m2.wr, width: 3 }).done()], `Bilde A(${A.map(fm).join(" | ")}) und B(${B.map(fm).join(" | ")}) mit der Matrix ab. Wie lautet der Vektor von A′ nach B′?`, `A′B′ = ${vT(m1.v)}, D′C′ = ${vT(m2.v)}`, [...m1.worked, ...m2.worked]);
  s12.hintRetry = `Bilde A(${A.map(fm).join(" | ")}) mit der Matrix ab: ${kl(a)} · ${kl(A[0])} + ${kl(A[1])}. Bei B genauso, dann A′ von B′ abziehen.`;
  const s3 = step("Ist A′B′C′D′ ein Parallelogramm?", [...intro, ynFixed(truth, truth ? "A′B′ und D′C′ sind gleiche Vektoren: Das Viereck ist ein Parallelogramm." : "A′B′ und D′C′ sind verschiedene Vektoren: Gegenüberliegende Seiten sind nicht gleich.", "Vergleiche die Vektoren A′B′ und D′C′.")], `Mit a = ${fm(a)} und b = ${fm(b)}: Sind die Vektoren A′B′ und D′C′ gleich?`, truth ? "ja" : "nein", [W("Vergleich", truth ? "Die Bildvektoren sind gleich: A′B′C′D′ ist ein Parallelogramm." : "Die Bildvektoren sind verschieden: A′B′C′D′ ist kein Parallelogramm.", `\\overrightarrow{A'B'}=${texVec(vAB)}${truth ? "=" : "\\neq"}${texVec(vDC)}=\\overrightarrow{D'C'}`)]);
  return { intro: [], steps: [s12, s3], context: `pe2-${par}` };
}
// Stufe 3: Gegenbeispiel unter drei Konfigurationen
const vOpt3 = (A: readonly number[], B: readonly number[], s = "") => `A${s}(${A.map(fm).join(" | ")}), B${s}(${B.map(fm).join(" | ")})`;
const PE3W: { w: Claim; f: Claim }[] = [
  { w: { ctx: "e3Aw", text: "Zu jedem Bildpunkt gibt es unendlich viele Raumpunkte, die auf ihn abgebildet werden.", truth: true, fact: "Alle Punkte des Projektionsstrahls durch den Bildpunkt haben dieses Bild.", reasons: R.e3Aw, hint: "Welche Punkte haben denselben Bildpunkt wie ein gegebener Punkt?" },
    f: { ctx: "e3Af", text: "Aus dem Bild einer Strecke lässt sich die Strecke im Raum eindeutig rekonstruieren.", truth: false, fact: "Verschiebt man die Strecke in Strahlrichtung, ändert sich das Bild nicht.", reasons: R.e3Af, hint: "Verschiebe die Strecke in Richtung der Projektionsstrahlen. Ändert sich dann ihr Bild?" } },
  { w: { ctx: "e3Cw", text: "Für a = b = 0 ist das Bild eines Quaders mit einer Kante in x₁-Richtung ein Rechteck.", truth: true, fact: "Die Kanten in x₁-Richtung werden zu Punkten; es bleibt die Seitenfläche in der x₂x₃-Ebene.", reasons: R.e3Cw, hint: "Was wird bei a = b = 0 aus den Kanten in x₁-Richtung?" },
    f: { ctx: "e3Cf", text: "Für a = b = 0 ist das Bild eines Quaders mit einer Kante in x₁-Richtung ein Parallelogramm, aber kein Rechteck.", truth: false, fact: "Bei a = b = 0 entsteht ein Rechteck (Aufriss).", reasons: R.e3Cf, hint: "Bleiben bei a = b = 0 die Kanten in x₂- und x₃-Richtung senkrecht zueinander?" } },
];
function peL3(rng: Rng): Draft | null {
  const a = pick(rng, [-1, 1]), b = pick(rng, [-1, 1]);
  const v: V3 = [-1, a, b];
  const rp = (): V3 => [randInt(rng, -2, 3), randInt(rng, -2, 3), randInt(rng, -2, 3)];
  const truth1 = coin(rng);
  const kind = pick(rng, ["strecke", "gerade"] as const);
  let claim: Claim;
  let counter: Reasons;
  if (kind === "strecke") {
    const A = rp(), B = rp();
    if (A.join() === B.join()) return null;
    const shift = (s: V3) => [addV(A, s), addV(B, s)] as [V3, V3];
    const good = shift(mulV(v, pick(rng, [-2, -1, 1, 2, 3])));
    const bad = (): [V3, V3] | null => { for (let k = 0; k < 60; k++) { const s = rp(); const m = bild(a, b, s); if (m[0] !== 0 || m[1] !== 0) return shift(s); } return null; };
    const b1 = bad(), b2 = bad();
    if (!b1 || !b2 || b1[0].join() === b2[0].join()) return null;
    counter = { right: vOpt3(good[0], good[1], "*"), wrongs: [vOpt3(b1[0], b1[1], "*"), vOpt3(b2[0], b2[1], "*")] };
    claim = { ...(truth1 ? PE3W[0].w : PE3W[0].f), given: [`M=${texMat(mProj(a, b))}`] } as Claim;
    const intro: Content[] = [text(`Die Matrix M = (a 1 0; b 0 1) mit a = ${fm(a)} und b = ${fm(b)} bildet den Raum auf die x₂x₃-Ebene ab. Gegeben ist die Strecke ${vOpt3(A, B)}.`)];
    return finishPe3(rng, claim, counter, intro, `st`, a, b);
  }
  // Gerade: welche Gerade wird auf einen Punkt abgebildet?
  const P = rp();
  const k = pick(rng, [-2, 2, 3]);
  const gl = (p: V3, u: V3) => D$(`g\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}`);
  const u1 = mulV(v, k);
  const wrongU = (): V3 | null => { for (let i = 0; i < 80; i++) { const u = rp(); if (!u.every((x) => x === 0) && !(u[1] * -1 === a * u[0] && u[2] * -1 === b * u[0]) && (bild(a, b, u)[0] !== 0 || bild(a, b, u)[1] !== 0)) return u; } return null; };
  const w1 = wrongU(), w2 = wrongU();
  if (!w1 || !w2 || w1.join() === w2.join()) return null;
  counter = { right: gl(P, u1), wrongs: [gl(rp(), w1), gl(rp(), w2)] };
  claim = {
    ctx: "e3B" + truth1, text: truth1 ? "Das Bild einer Geraden ist eine Gerade oder ein Punkt." : "Das Bild einer Geraden ist immer wieder eine Gerade.", truth: truth1,
    fact: truth1 ? "Hat die Gerade die Strahlrichtung, so ist ihr Bild ein Punkt; sonst eine Gerade." : "Eine Gerade in Strahlrichtung wird auf einen einzigen Punkt abgebildet.",
    reasons: R.ge,
    hint: `Die Matrix hat a = ${fm(a)} und b = ${fm(b)}. Welche Richtung muss eine Gerade haben, damit ihr Bild nur ein Punkt ist?`,
  };
  const intro: Content[] = [text(`Die Matrix M = (a 1 0; b 0 1) mit a = ${fm(a)} und b = ${fm(b)} bildet den Raum auf die x₂x₃-Ebene ab.`)];
  return finishPe3(rng, claim, counter, intro, "ge", a, b);
}
function finishPe3(rng: Rng, claim: Claim, counter: Reasons, intro: Content[], tag: string, a: number, b: number): Draft | null {
  if (!lenOk(counter) || !claim.reasons && !claim.fact) return null;
  const reasons = claim.reasons ?? (PE3W.find((x) => x.w.ctx === claim.ctx || x.f.ctx === claim.ctx)?.[claim.truth ? "w" : "f"].reasons);
  if (!reasons || !lenOk(reasons)) return null;
  const steps: ReturnType<typeof step>[] = [{ ...claimStep({ ...claim, given: claim.given }), content: [...intro, ...claimStep({ ...claim, given: claim.given }).content] }];
  const cs = reasonStep(rng, counter, tag === "ge" ? "Welche Gerade wird auf einen einzigen Punkt abgebildet?" : "Welche Strecke hat dasselbe Bild wie die gegebene Strecke?", tag === "ge" ? `Mit a = ${fm(a)} und b = ${fm(b)}: Bilde den Richtungsvektor jeder Geraden ab. Wann ist er der Nullvektor?` : `Mit a = ${fm(a)} und b = ${fm(b)}: Bilde Anfangs- und Endpunkt mit M ab und vergleiche die Bildvektoren.`, "Dieses Beispiel zeigt keinen Widerspruch zur Aussage.", { step: 0, equals: [1] });
  cs.content = [...intro.slice(0, 0), ...cs.content];
  cs.worked = [W("Gegenbeispiel", tag === "ge" ? "Der Richtungsvektor ist ein Vielfaches der Strahlrichtung: Sein Bildvektor ist o." : "Die Verschiebung in Strahlrichtung ändert das Bild nicht.")];
  steps.push(cs);
  steps.push(reasonStep(rng, reasons, "Welche Begründung passt?", `Mit a = ${fm(a)} und b = ${fm(b)}: Welche Eigenschaft der Abbildung erklärt die Aussage?`, "Diese Begründung passt nicht.", { step: 0, equals: [0] }, claim.ctx.replace(/(true|false)$/, "").replace(/^e3B$/, "ge")));
  return { intro: [], steps, context: `pe3-${tag}-${claim.ctx}` };
}
reg("projektion-eigenschaften", peL1, peL2, peL3);

// ===========================================================================
// 4. projektion-fehlersuche

const ROWS = ["Zeile 1", "Zeile 2", "Zeile 3"];
const rowMsgs = (r: number): Record<number, string> => {
  const m: Record<number, string> = {};
  [1, 2, 3].forEach((row) => {
    if (row < r) m[row - 1] = "Diese Zeile ist richtig gerechnet; prüfe die Zeilen darunter.";
    if (row > r) m[row - 1] = "Hier steht nur die Folge des Fehlers; der Fehler passiert schon weiter oben.";
  });
  return m;
};
const lineSel = (r: number) => fixedChoice(ROWS, r - 1, rowMsgs(r), "Rechne die Zeilen von oben her nach.");
const prodRows = (a: number, b: number, P: readonly number[]) => [[a, 1, 0], [b, 0, 1]].map((r) => r.map((x, i) => `${tp(x)}\\cdot ${tp(P[i])}`).join("+"));
/** Schritt 1: Fehlerzeile finden (Leas Rechnung steht in der Aufgabe) */
function errStep(lea: readonly RRow[], ok: readonly RRow[], e: number, why: string, hint: string) {
  const lbl = () => `(${e + 1})`;
  return step("In welcher Zeile steckt der erste Fehler?", [lineSel(e + 1)], hint, `Zeile ${e + 1}`, [
    W("Fehlerzeile", `In Zeile ${e + 1} steckt der erste Fehler. ${why}`, numTex(lea.slice(e, e + 1), 0, lbl)),
    W("Richtige Zeile", `So lautet Zeile ${e + 1} richtig:`, numTex(ok.slice(e, e + 1), 0, lbl)),
  ]);
}
const pcol = (x: readonly string[]) => `\\begin{pmatrix}${x.join("\\\\")}\\end{pmatrix}`;
/** Spaltenvektor aus Zahlenfeldern (Zellen) */
const colG = (vals: readonly number[], o: Parameters<typeof G>[1] = {}): Seg[] => colSegs(vals.map((v) => [G(v, o)]));
const ptG = (x: number, y: number, o: Parameters<typeof G>[1] = {}): Seg[] => ["\\left(", G(x, o), "\\,|\\,", G(y, o), "\\right)"];
const AVEC = "\\vec{a}\\,'";
function pfLines(a: number, b: number, P: V3, kind: number): { lea: RRow[]; ok: RRow[]; r: number; why: string } | null {
  const q = bild(a, b, P);
  const prods = prodRows(a, b, P);
  const head = Row(AVEC, colSegs(prods.map((p) => [p])));
  const row2 = (x: number, y: number) => Row("", colG([x, y]));
  const row3 = (x: number, y: number) => Row("A'", ptG(x, y));
  switch (kind) {
    case 1: { // Zeilen vertauscht (Zeile 2)
      if (q[0] === q[1]) return null;
      return { lea: [head, row2(q[1], q[0]), row3(q[1], q[0])], ok: [head, row2(q[0], q[1]), row3(q[0], q[1])], r: 2, why: "Die Zeilen sind vertauscht: Die erste Zeile gibt x₂′, die zweite x₃′." };
    }
    case 2: { // p₁ nicht mit a multipliziert (Zeile 1)
      if (P[0] === 1 || a === 0) return null;
      const w0 = cl(a + P[1]);
      if (w0 === q[0]) return null;
      const cell1 = [prods[1]];
      const tail: Seg[] = ["+1\\cdot ", G(P[1], { par: true, w: 2 }), `+0\\cdot ${tp(P[2])}`];
      const leaCell: Seg[] = [G(a, { w: 2 }), ...tail];
      const okCell: Seg[] = [G(a, { w: 2 }), "\\cdot ", G(P[0], { w: 1 }), ...tail];
      return { lea: [Row(AVEC, colSegs([leaCell, cell1])), row2(w0, q[1]), row3(w0, q[1])], ok: [Row(AVEC, colSegs([okCell, cell1])), row2(q[0], q[1]), row3(q[0], q[1])], r: 1, why: "Der Faktor a gehört zu p₁: Jede Zeile der Matrix wird mit allen drei Koordinaten multipliziert: a · p₁ + p₂." };
    }
    case 3: { // Bild als Tripel (Zeile 3)
      return { lea: [head, row2(q[0], q[1]), Row("A'", ["\\left(", G(0), "\\,|\\,", G(q[0]), "\\,|\\,", G(q[1]), "\\right)"])], ok: [head, row2(q[0], q[1]), row3(q[0], q[1])], r: 3, why: "Das Bild liegt in der x₂x₃-Ebene und hat zwei Koordinaten." };
    }
  }
  return null;
}
function pfL1(rng: Rng): Draft | null {
  const a = pick(rng, [-1, 1]), b = pick(rng, [-1, 1]);
  const P: V3 = [randInt(rng, 2, 5), randInt(rng, -3, 4), randInt(rng, -3, 4)];
  const kind = pick(rng, [1, 2, 3]);
  const L = pfLines(a, b, P, kind);
  if (!L) return null;
  const intro: Content[] = [text(`Aufgabe: Bilde A(${P.map(fm).join(" | ")}) mit M = (a 1 0; b 0 1), a = ${fm(a)}, b = ${fm(b)}, ab. So wurde gerechnet:`), rowsContent(L.lea)];
  const s1 = errStep(L.lea, L.ok, L.r - 1, L.why, `Rechne die Zeilen mit A(${P.map(fm).join(" | ")}) nach: Wo stimmt die Rechnung nicht mehr?`);
  const s2 = fixRowStep({ ok: L.ok, lea: L.lea, errRow: L.r - 1, why: L.why, hint: `Setze A(${P.map(fm).join(" | ")}) ein: Was ergibt die erste Matrixzeile, was die zweite?` });
  s2.hintRetry = `Rechne die erste Zeile: ${kl(a)} · ${kl(P[0])} + ${kl(P[1])}. Vergleiche dann die Bildkoordinaten in der letzten Zeile mit deinen Werten.`;
  return { intro, steps: [s1, s2], context: `pf1-${kind}` };
}
function pfL2(rng: Rng): Draft | null {
  const kind = pick(rng, [1, 2, 3]);
  if (kind === 1) { // Dezimalfehler
    const a = pick(rng, [0.5, -0.5, 1.5, -1.5]), b = pick(rng, [-1, 1]);
    const p1 = 2 * randInt(rng, 1, 3);
    const P: V3 = [p1, randInt(rng, -3, 4), randInt(rng, -3, 4)];
    const q = bild(a, b, P);
    if (!q.every(isWhole)) return null;
    const prod = cl(a * p1), wrongProd = cl(prod * 10);
    const wrongX = cl(wrongProd + P[1]);
    const bp = cl(b * p1);
    const head = Row(AVEC, colSegs(prodRows(a, b, P).map((p) => [p])));
    const row2 = (x: number) => Row("", colSegs([[G(x), plus(P[1])], [G(bp), plus(P[2])]]));
    const row3 = (x: number) => Row("", colG([x, q[1]]));
    const lea = [head, row2(wrongProd), row3(wrongX)], ok = [head, row2(prod), row3(q[0])];
    const intro: Content[] = [text(`Aufgabe: Bilde A(${P.map(fm).join(" | ")}) mit M = (a 1 0; b 0 1), a = ${fm(a)}, b = ${fm(b)}, ab. So wurde gerechnet:`), rowsContent(lea)];
    const why = `Ein Produkt mit der Dezimalzahl ${fm(a)} ist falsch gerechnet: Prüfe, ob das Komma richtig steht.`;
    const s1 = errStep(lea, ok, 1, why, `Rechne ${fm(a)} · ${fm(p1)} und ${fm(b)} · ${fm(p1)} nach.`);
    const s2 = fixRowStep({ ok, lea, errRow: 1, why, hint: `Rechne ${fm(a)} · ${fm(p1)} allein: Was trägst du dann in die erste Zeile vor ${fm(P[1])} ein?` });
    s2.hintRetry = `Multipliziere zuerst ${fm(a)} mit ${fm(p1)}. Addiere danach ${fm(P[1])}.`;
    return { intro, steps: [s1, s2], context: "pf2-dez" };
  }
  if (kind === 2) { // t-Vorzeichen: bei der Lösung der Gleichung (Zeile 2) oder beim Einsetzen (Zeile 3)
    const a = pick(rng, [-1, 1]), b = pick(rng, [-1, 1]);
    const p1 = pick(rng, [1, 2, 3, 4]);
    const P: V3 = [p1, randInt(rng, -3, 4), randInt(rng, -3, 4)];
    const q = bild(a, b, P);
    const r = coin(rng) ? 2 : 3;
    const r1 = Row("x_1", [`${tn(p1)}+t\\cdot\\left(-1\\right)=0`]);
    const setup = (t: number, sgn: string) => colSegs([[`${tn(P[1])}${sgn}${tp(t)}\\cdot ${tp(a)}`], [`${tn(P[2])}${sgn}${tp(t)}\\cdot ${tp(b)}`]]);
    const row3 = (t: number, sgn: string, v: readonly number[], fields: boolean) => Row("A'", [...setup(t, sgn), "=", ...(fields ? colG(v, { w: 2 }) : colSegs(v.map((x) => [tn(x)])))]);
    const intro0 = text(`Aufgabe: Die Gerade durch A(${P.map(fm).join(" | ")}) in Richtung v = (−1 | ${fm(a)} | ${fm(b)})ᵀ trifft die x₂x₃-Ebene im Bildpunkt A′. So wurde gerechnet:`);
    if (r === 2) {
      const tW = -p1;
      const wImg: Pair = [cl(P[1] + tW * a), cl(P[2] + tW * b)];
      const lea = [r1, Row("t", [G(tW)]), row3(tW, "+", wImg, false)], ok = [r1, Row("t", [G(p1)]), row3(p1, "+", q, true)];
      const why = "Aus p₁ − t = 0 folgt t = p₁ (positiv): Das Minuszeichen gehört zu t, nicht zu p₁.";
      const s1 = errStep(lea, ok, 1, why, `Löse ${tn(p1)} + t · (−1) = 0 nach t auf.`);
      const s2 = fixRowStep({ ok, lea, errRow: 1, why, hint: "Setze die erste Koordinate gleich 0: p₁ + t · (−1) = 0." });
      s2.hintRetry = `In ${fm(p1)} + t · (−1) = 0 bringst du ${fm(p1)} auf die andere Seite. Teile danach durch (−1).`;
      return { intro: [intro0, rowsContent(lea)], steps: [s1, s2], context: "pf2-t2" };
    }
    const wImg: Pair = [cl(P[1] - p1 * a), cl(P[2] - p1 * b)];
    if (wImg[0] === q[0]) return null;
    const lea = [r1, Row("t", [tn(p1)]), row3(p1, "-", wImg, true)], ok = [r1, Row("t", [tn(p1)]), row3(p1, "+", q, true)];
    const why = "Der Bildpunkt ist Stützvektor plus t mal Richtungsvektor: Das Produkt t · v wird addiert, nicht subtrahiert.";
    const s1 = errStep(lea, ok, 2, why, `Rechne mit t = ${tn(p1)}: Welche zwei Zahlen ergeben sich für A′?`);
    const s2 = fixRowStep({ ok, lea, errRow: 2, why, hint: `Rechne ${tn(P[1])} + ${tn(p1)} · ${tn(a)} und ${tn(P[2])} + ${tn(p1)} · ${tn(b)}.` });
    s2.hintRetry = `Berechne zuerst das Produkt ${fm(p1)} · ${fm(a)}. Rechne danach beide Koordinaten von A′ aus.`;
    return { intro: [intro0, rowsContent(lea)], steps: [s1, s2], context: "pf2-t3" };
  }
  // Spalte statt Zeile: erste Koordinate mit (a, b)
  const a = pick(rng, [-1, 1]), b = pick(rng, [-1, 1]);
  const P: V3 = [randInt(rng, 2, 5), pick(rng, [-3, -2, 2, 3, 4]), randInt(rng, -3, 4)];
  const q = bild(a, b, P);
  const wrongX = cl(a * P[0] + b * P[1]);
  if (wrongX === q[0]) return null;
  const r1 = (c: readonly number[]) => Row("x_2'", [G(c[0], { w: 2 }), `\\cdot ${tp(P[0])}+`, G(c[1], { w: 2 }), `\\cdot ${tp(P[1])}+`, G(c[2], { w: 2 }), `\\cdot ${tp(P[2])}`]);
  const r2 = Row("x_3'", [`${tp(b)}\\cdot ${tp(P[0])}+1\\cdot ${tp(P[2])}`]);
  const r3 = (x: number) => Row("A'", ptG(x, q[1]));
  const lea = [r1([a, b, 0]), r2, r3(wrongX)], ok = [r1([a, 1, 0]), r2, r3(q[0])];
  const intro: Content[] = [text(`Aufgabe: Bilde A(${P.map(fm).join(" | ")}) mit M = (a 1 0; b 0 1), a = ${fm(a)}, b = ${fm(b)}, ab. So wurde gerechnet:`), rowsContent(lea)];
  const why = "Die erste Zeile der Matrix ist (a | 1 | 0); in Zeile 1 steht stattdessen (a | b | 0).";
  const s1 = errStep(lea, ok, 0, why, `Vergleiche Zeile 1 mit $M=${texMat(mProj(a, b))}$: Welcher Faktor steht dort bei p₂?`);
  const s2 = fixRowStep({ ok, lea, errRow: 0, why, hint: `Setze in Zeile 1 den Faktor ${fm(a)} bei p₁ und den Faktor 1 bei p₂ ein.` });
  s2.hintRetry = `In der ersten Zeile steht ${fm(a)} · ${fm(P[0])} + ${fm(P[1])}. Die zweite Zeile mit ${fm(b)} · ${fm(P[0])} + ${fm(P[2])} übernimmst du unverändert.`;
  return { intro, steps: [s1, s2], context: "pf2-sp" };
}
const PERR = ["kein Fehler", "Die beiden Zeilen der Matrix wurden vertauscht.", "Der Faktor a wurde bei p₁ nicht berücksichtigt.", "Das Bild wurde mit drei Koordinaten angegeben.", "Für x₂′ wurde die falsche Matrixzeile benutzt."];
const PMSG: Record<string, string> = {
  "kein Fehler": "Diese Lösung enthält einen Fehler: Rechne Zeile mal Spalte selbst nach und vergleiche.",
  [PERR[1]]: "Die beiden Zeilen stehen hier in der richtigen Reihenfolge: x₂′ oben, x₃′ unten.",
  [PERR[2]]: "Der Faktor a ist bei p₁ berücksichtigt; der Fehler liegt woanders.",
  [PERR[3]]: "Das Bild hat hier zwei Koordinaten, wie es sein muss.",
  [PERR[4]]: "Für x₂′ wurde hier die richtige Matrixzeile (a | 1 | 0) benutzt.",
};
function pfL3(rng: Rng): Draft | null {
  const a = pick(rng, [-1, 1]), b = pick(rng, [-1, 1]);
  const P: V3 = [randInt(rng, 2, 5), pick(rng, [-3, -2, 2, 3, 4]), randInt(rng, -3, 4)];
  const q = bild(a, b, P);
  if (q[0] === q[1]) return null;
  const kinds = coin(rng, 0.7) ? shuffle(rng, [0, 1, 2, 3, 4]).slice(0, 3) : shuffle(rng, [1, 2, 3, 4]).slice(0, 3);
  const sols = kinds.map((kd) => {
    const prods = prodRows(a, b, P);
    let first = prods[0], second = prods[1], res: string[] = [tn(q[0]), tn(q[1])], pt = `A'\\left(${tn(q[0])}\\,|\\,${tn(q[1])}\\right)`;
    if (kd === 1) { res = [tn(q[1]), tn(q[0])]; pt = `A'\\left(${tn(q[1])}\\,|\\,${tn(q[0])}\\right)`; }
    if (kd === 2) { const w0 = cl(a + P[1]); if (w0 === q[0]) return null; first = `${tp(a)}+1\\cdot ${tp(P[1])}+0\\cdot ${tp(P[2])}`; res = [tn(w0), tn(q[1])]; pt = `A'\\left(${tn(w0)}\\,|\\,${tn(q[1])}\\right)`; }
    if (kd === 3) { pt = `A'\\left(0\\,|\\,${tn(q[0])}\\,|\\,${tn(q[1])}\\right)`; }
    if (kd === 4) { const w0 = cl(a * P[0] + b * P[1]); if (w0 === q[0]) return null; first = `${tp(a)}\\cdot ${tp(P[0])}+${tp(b)}\\cdot ${tp(P[1])}+0\\cdot ${tp(P[2])}`; res = [tn(w0), tn(q[1])]; pt = `A'\\left(${tn(w0)}\\,|\\,${tn(q[1])}\\right)`; }
    return { kd, tex: rowsTex([`&${pcol([first, second])}`, `&=${pcol(res)}`, `&${pt}`]) };
  });
  if (sols.some((s) => !s)) return null;
  const NM = ["A", "B", "C"].map((x) => `Lösung ${x}`);
  const intro: Content[] = [text(`Aufgabe: Bilde A(${P.map(fm).join(" | ")}) mit M = (a 1 0; b 0 1), a = ${fm(a)}, b = ${fm(b)}, ab.`)];
  sols.forEach((s, i) => { intro.push(text(`**${NM[i]}**`)); intro.push(mt(s!.tex)); });
  const steps = sols.map((s, i) => {
    const kd = s!.kd;
    const wrongs = PERR.filter((_, j) => j !== kd).map((t) => ({ text: t, message: PMSG[t] }));
    return step(`Welcher Fehler steckt in ${NM[i]}?`, [mixChoice(rng, { text: PERR[kd] }, wrongs)], `Prüfe ${NM[i]} Zeile für Zeile: erste Matrixzeile (${fm(a)} | 1 | 0), zweite (${fm(b)} | 0 | 1).`, PERR[kd], [
      W("Richtig ist", "Zeile mal Spalte.", `\\vec{a}\\,'=${pcol(prodRows(a, b, P))}=${pcol([tn(q[0]), tn(q[1])])}`),
      W("Ergebnis", kd === 0 ? "Diese Lösung ist richtig." : `Fehler: ${PERR[kd]}`),
    ]);
  });
  return { intro, steps, context: `pf3-${kinds.join("")}` };
}
reg("projektion-fehlersuche", pfL1, pfL2, pfL3);
void fixMinus; void D$; void aligned; void halfInt;
