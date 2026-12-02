// Jahrgang 12/13 · Kapitel 7.3 (Datei k12-k7b): abstand-wg-lotfusspunkte, abstand-wg-ansaetze.
// Siehe scratchpad q/DESIGN-KAP7.md (7.3).

import { mergeSteps } from "./util-k12-k7a";
import type { BlockDef } from "../types";
import {
  W, cl, fm, mx, step, tn, tp, pt, numStep, fe, ensure, givenLines, pick, shuffle, dotV, n2V, subV, addV, mulV, texVec,
  al, gTex, diffRow, dotRows, lenRows, feIf, pickFixed, pickShuffled, ptInput, lin2, lin2Input, sysRows, linT, withRetry, type V3, type Content, type Opt5,
} from "./util-k12-k7b";
import { regIn, crossV, tgap, multiFixed } from "./util-k12-k6";
import { makeSkew, type Skew } from "./util-k12-k7";

import { fig, taskFig, workedFig, twoLinesFig, rightAt, type P3 } from "./util-k12-k7-skizze";

export const wg2Blocks: BlockDef[] = [];
/** g und h (Aufgabe, ohne Fußpunkte) bzw. mit gemeinsamem Lot GH (Lösungsweg) */
const lotFig = (sk: Skew, solved: boolean) => twoLinesFig({ p: sk.P, u: sk.u }, { q: sk.Q, v: sk.v }, solved ? { lot: ["G", "H"], dist: "d" } : {});
const LOT_TXT = "Das gemeinsame Lot GH steht auf g und auf h senkrecht; seine Länge ist der Abstand. Das Bild lässt sich drehen.";
/** Würfel mit zwei windschiefen Kanten g, h und ihrem gemeinsamen Lot (Kante GH) – Tipp-Bild ohne Zufall */
function cubeSketch() {
  const c: P3[] = [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0], [0, 0, 2], [2, 0, 2], [2, 2, 2], [0, 2, 2]];
  const E: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  return fig({
    segments: E.filter(([a, b]) => !(a === 0 && b === 1) && !(a === 4 && b === 7) && !(a === 0 && b === 4)).map(([a, b]) => ({ from: c[a], to: c[b], color: "muted" as const })),
    lines: [{ p: [0, 0, 0], u: [1, 0, 0], ts: [0, 2], label: "g", color: "g1" }, { p: [0, 0, 2], u: [0, 1, 0], ts: [0, 2], label: "h", color: "g2" }],
    points: [{ at: [0, 0, 0], label: "G" }, { at: [0, 0, 2], label: "H" }],
    vectors: [],
    rights: [rightAt([0, 0, 0], [1, 0, 0], [0, 0, 1]), rightAt([0, 0, 2], [0, 1, 2], [0, 0, -1])],
  });
}
const reg = regIn(wg2Blocks);
/** Zahl im Tipp, die einen Antwortwert (gleicher Betrag) verraten würde */
const clash4 = (x: number, banned: readonly number[]): boolean => banned.some((a) => Math.abs(Math.abs(x) - Math.abs(a)) < 1e-9);

// ===========================================================================
// 5. abstand-wg-lotfusspunkte

function skewFor(rng: () => number, o: { nNorm: number; orth?: boolean; uv?: number[]; ab: number[]; maxComp?: number }): Skew {
  return makeSkew(rng, { nNorm: o.nNorm, k: [-3, -2, -1, 1, 2, 3], a: o.ab, b: o.ab, orth: o.orth, maxComp: o.maxComp ?? 3, fine: o.uv ? (s) => o.uv!.includes(dotV(s.u, s.v)) : undefined });
}
const gh = (sk: Skew): V3 => subV(sk.H, sk.G);

function ghRows(sk: Skew): Content {
  return givenLines([gTex("g", sk.P, sk.u, "s"), gTex("h", sk.Q, sk.v, "t")]);
}
function footStep(P: V3, dirv: V3, par: number, X: V3, name: string, parName: string, lineName: string) {
  return step(`Bestimme den Fußpunkt ${name} auf ${lineName}: Setze ${parName} in die Gleichung von ${lineName} ein.`, [ptInput(X, { name, wrongs: [
    { v: addV(P, mulV(dirv, -par)), message: `Der Parameter ${parName} wird mit seinem Vorzeichen eingesetzt.`, next: `Setze ${parName} so ein, wie du es berechnet hast.`, why: `Der Parameter gehört mit seinem Vorzeichen in die Geradengleichung.`, short: `Richtig: ${name}(${X.map(fm).join(" | ")}).`, tag: "Vorzeichen des Parameters" },
    { v: P, message: `Das ist der Stützpunkt (${parName} = 0). Setze den berechneten Wert ein.`, next: `Setze den berechneten Wert für ${parName} ein.`, why: `Der Stützpunkt gehört zum Parameter 0.`, short: `Richtig: ${name}(${X.map(fm).join(" | ")}).`, tag: "Stützpunkt statt Fußpunkt" },
  ] })], `P$\\left(${P.map(tn).join("\\mid")}\\right)$ + ${parName} · $\\left(${dirv.map(tn).join("\\mid")}\\right)$: Welche Koordinaten hat ${name}?`, `${name}(${X.map(fm).join(" | ")})`, [
    W(`${parName} einsetzen`, `${name} liegt auf ${lineName}.`, `\\vec{${name.toLowerCase()}}=${texVec(P)}+${tp(par)}\\cdot ${texVec(dirv)}`),
    W("Koordinaten", "Komponente für Komponente.", `${name}\\left(${X.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]);
}
/** Fußpunkte G auf g und H auf h: zwei unabhängige Einsetzungen in EINEM Schritt */
function footsStep(sk: Skew) {
  const banned = [...sk.G, ...sk.H];
  const retry = !clash4(sk.s, banned) && !clash4(sk.s * sk.u[0], banned)
    ? `Setze s = ${tn(sk.s)} in g ein: ${tn(sk.s)} · ${tn(sk.u[0])} = ${tn(sk.s * sk.u[0])}. Addiere dann die erste Koordinate von P.`
    : `Setze s in g und t in h ein, Koordinate für Koordinate. Addiere dabei jeweils den Stützpunkt.`;
  return withLot(sk, withRetry(mergeSteps("Bestimme die Fußpunkte G auf g und H auf h: Setze s bzw. t in die Gleichung der Geraden ein.", [footStep(sk.P, sk.u, sk.s, sk.G, "G", "s", "g"), footStep(sk.Q, sk.v, sk.t, sk.H, "H", "t", "h")], { line: true, hint: `P$\\left(${sk.P.map(tn).join("\\mid")}\\right)$ und Q$\\left(${sk.Q.map(tn).join("\\mid")}\\right)$: Welche Koordinaten ergeben sich mit deinen Werten für s und t?`, expl: `G(${sk.G.map(fm).join(" | ")}), H(${sk.H.map(fm).join(" | ")})` }), retry));
}
function withLot<T extends { worked?: unknown[] }>(sk: Skew, st: T): T {
  st.worked = [...(st.worked ?? []), ...workedFig("Bild", LOT_TXT, lotFig(sk, true))];
  return st;
}
function lotDistStep(sk: Skew) {
  const GH = gh(sk);
  const d = Math.sqrt(n2V(GH));
  ensure(Number.isInteger(d) && Math.abs(d * d - sk.dist.num * sk.dist.num / sk.dist.n2) < 1e-9, "Lotfußpunkte Abstand");
  const iD = [0, 1, 2].find((i) => !clash4(GH[i], [d]) && !clash4(GH[i] * GH[i], [d]));
  const retry = iD !== undefined
    ? `Quadriere zuerst ${tn(GH[iD])}, das ergibt ${tn(GH[iD] * GH[iD])}. Quadriere auch die anderen beiden Komponenten und addiere.`
    : `Quadriere die drei Komponenten von GH und addiere die Quadrate.`;
  return withRetry(numStep({
    instr: "Berechne den Abstand von g und h: die Länge des Pfeils GH.", lead: "d=\\left|\\overrightarrow{GH}\\right|=", unit: "LE", answer: d,
    mistakes: [...feIf(n2V(GH), d, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
      "Die Quadratsumme ist das Quadrat der Länge; erst die Wurzel liefert die Länge.", `Richtig: d = ${d} LE.`, "Wurzel vergessen", "|GH| = √(GH₁²+GH₂²+GH₃²)."), ...feIf(GH.reduce((s, x) => s + Math.abs(x), 0), d, "Die Beträge der Komponenten dürfen nicht einfach addiert werden: erst quadrieren, addieren, dann die Wurzel.", "Betrag = Wurzel aus der Summe der Quadrate.", 1,
      "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: d = ${d} LE.`, "Summe der Beträge", "|GH| = √(GH₁²+GH₂²+GH₃²).")],
    hint: "Quadriere die drei Komponenten von GH und addiere. Was ergibt die Wurzel?",
    expl: "Der Abstand ist die Länge des Pfeils vom Fußpunkt G zum Fußpunkt H.",
    worked: [W("Pfeil GH", "Spitze minus Fuß.", diffRow("G", "H", sk.G, sk.H)), W("Länge", "Wurzel aus der Summe der Quadrate.", lenRows("d=\\left|\\overrightarrow{GH}\\right|", GH, "LE")), ...workedFig("Bild", LOT_TXT, lotFig(sk, true))],
  }), retry);
}

function lotLv1(rng: () => number) {
  const sk = skewFor(rng, { nNorm: 3, orth: true, ab: [-2, -1, 1, 2] });
  const { P, u, Q, v } = sk;
  const PQ = subV(Q, P);
  const uu = n2V(u), vv = n2V(v);
  const c1 = dotV(PQ, u), c2 = dotV(PQ, v);
  const s = sk.s, t = sk.t;
  ensure(c1 === uu * s && c2 === -vv * t, "Lotfußpunkte L1");
  const intro: Content[] = [ghRows(sk), ...taskFig(lotFig(sk, false)), { t: "text", parts: ["G liegt auf g, H liegt auf h, und der Pfeil GH steht senkrecht auf u und v. Daraus folgen zwei Gleichungen:"] }, givenLines([`\\text{I}\\quad\\overrightarrow{GH}\\cdot\\vec{u}=${linT(c1, -uu, "s")}=0`, `\\text{II}\\quad\\overrightarrow{GH}\\cdot\\vec{v}=${linT(c2, vv, "t")}=0`])];
  const mkS = (ans: number, c: number, k: number, par: string, row: string) => numStep({
    instr: `Löse Gleichung ${row} nach ${par}.`, lead: `${par}=`, answer: ans,
    mistakes: [...feIf(-ans, ans, "Das Vorzeichen stimmt nicht: Bringe die Zahl ohne Parameter auf die andere Seite und teile durch den Faktor.", "Aus a + b·p = 0 folgt p = −a : b.", 0,
      "Das Vorzeichen dreht sich beim Umstellen: Die Zahl ohne Parameter wandert mit anderem Vorzeichen hinüber.", `Richtig: ${par} = ${ans}.`, "Vorzeichen beim Umstellen", "Aus a + b·p = 0 folgt p = −a : b."), ...feIf(cl(-c), ans, "Hier fehlt noch die Division durch den Faktor vor dem Parameter.", "Teile durch den Faktor vor dem Parameter.", 0,
      "Der Faktor vor dem Parameter ist nicht 1: Ohne Division bleibt nur der umgestellte Zähler stehen.", `Richtig: ${par} = ${ans}.`, "Division vergessen", "Nach dem Umstellen durch den Faktor vor dem Parameter teilen.")],
    hint: `Gleichung ${row}: $${linT(c, k, par)} = 0$. Welcher Wert für ${par} erfüllt sie?`,
    expl: `Löse Gleichung ${row} nach ${par} auf: Zahl auf die andere Seite, dann teilen.`,
    worked: [W(`Gleichung ${row}`, "Zahl auf die andere Seite bringen und durch den Faktor vor dem Parameter teilen.", al([`${linT(c, k, par)}&=0`, `${tn(k)}${par}&=${tn(-c)}`, `${par}&=\\frac{${tn(-c)}}{${tn(k)}}=${tn(ans)}`]))],
  });
  const s1 = mkS(s, c1, -uu, "s", "I"), s2 = mkS(t, c2, vv, "t", "II");
  const retryL1 = !clash4(-c1, [s, t])
    ? `Bringe in Gleichung I zuerst ${tn(c1)} auf die andere Seite, das ergibt ${tn(-uu)}s = ${tn(-c1)}.`
    : `In Gleichung I steht ${linT(c1, -uu, "s")} = 0. Bringe die Zahl ohne s auf die andere Seite.`;
  return { intro, steps: [withRetry(mergeSteps("Löse die Gleichungen I und II: Bestimme s aus Gleichung I und t aus Gleichung II.", [s1, s2], { line: true, hint: `In I steht $${linT(c1, -uu, "s")} = 0$, in II $${linT(c2, vv, "t")} = 0$. Welche Werte lösen die Gleichungen?`, expl: `s = ${s}, t = ${t}` }), retryL1), footsStep(sk), lotDistStep(sk)], context: "lotfuss-wg1" };
}

function ghTerms(sk: Skew) {
  const { P, u, Q, v } = sk;
  const PQ = subV(Q, P);
  const uv = dotV(u, v), uu = n2V(u), vv = n2V(v);
  return { PQ, uv, uu, vv, c1: dotV(PQ, u), c2: dotV(PQ, v) };
}
function compRow(sk: Skew): string {
  const { PQ } = ghTerms(sk);
  const comps = [0, 1, 2].map((i) => lin2(-sk.u[i], sk.v[i]).replace(/^$/, "0"));
  const items = [0, 1, 2].map((i) => { const base = PQ[i]; const lt = lin2(-sk.u[i], sk.v[i]); return base === 0 ? (lt === "0" ? "0" : lt) : lt === "0" ? tn(base) : `${tn(base)}${lt.startsWith("-") ? "" : "+"}${lt}`; });
  void comps;
  return `\\overrightarrow{GH}=\\vec{h}\\left(t\\right)-\\vec{g}\\left(s\\right)=\\begin{pmatrix}${items.join("\\\\")}\\end{pmatrix}`;
}
function tfStep(sk: Skew, which: "u" | "v") {
  const { PQ, uv, uu, vv, c1, c2 } = ghTerms(sk);
  const a = which === "u" ? -uu : -uv, b = which === "u" ? uv : vv, c = which === "u" ? c1 : c2;
  const ans = lin2Input(a, b, c);
  const mis = [
    { term: lin2Input(-a, -b, -c), message: "Das ist das Vorzeichen-umgekehrte Ergebnis: Der Pfeil GH geht von G nach H, also h(t) − g(s).", next: "Bilde GH als h(t) minus g(s).", why: "Der Pfeil GH zeigt von G nach H: Er ist h(t) − g(s), nicht g(s) − h(t).", short: "Richtig: GH beginnt bei G und endet bei H." },
    { term: lin2Input(a, 0, c), message: `Das Glied mit t fehlt: ${which === "u" ? "u · v" : "v · v"} ist ${which === "u" ? fm(uv) : fm(vv)}.`, next: "Multipliziere beide Teile von GH mit dem Vektor.", why: "Beim Ausmultiplizieren entsteht auch ein Glied mit t.", short: `Richtig: Der Term enthält ${which === "u" ? "u·v" : "v·v"} als Faktor vor t.` },
    { term: lin2Input(0, b, c), message: `Das Glied mit s fehlt: ${which === "u" ? "u · u" : "u · v"} ist ${which === "u" ? fm(uu) : fm(uv)}.`, next: "Multipliziere beide Teile von GH mit dem Vektor.", why: "Beim Ausmultiplizieren entsteht auch ein Glied mit s.", short: `Richtig: Der Term enthält ${which === "u" ? "u·u" : "u·v"} als Faktor vor s.` },
  ].filter((m) => m.term !== ans && m.term !== "0");
  const vec = which === "u" ? sk.u : sk.v;
  const nm = which;
  const comps = [0, 1, 2].map((i) => {
    const lt = lin2(-sk.u[i], sk.v[i]);
    return PQ[i] === 0 ? lt : lt === "0" ? tn(PQ[i]) : `${tn(PQ[i])}${lt.startsWith("-") ? "" : "+"}${lt}`;
  });
  const prodTerms = [0, 1, 2].filter((i) => vec[i] !== 0).map((i) => `${vec[i] === 1 ? "" : vec[i] === -1 ? "-" : ""}${vec[i] === 1 || vec[i] === -1 ? `\\left(${comps[i]}\\right)` : `${tp(vec[i])}\\cdot\\left(${comps[i]}\\right)`}`);
  return step(`Berechne ${which === "u" ? "GH · u" : "GH · v"}: Multipliziere den Pfeil GH mit dem Vektor ${nm} und fasse zusammen.`, [mx().t(`\\overrightarrow{GH}\\cdot\\vec{${nm}}=`).gap(tgap(ans, ["s", "t"], mis, { form: "combined" })).done("left")],
    "Zuerst GH = h(t) − g(s) komponentenweise aufschreiben, dann jede Komponente mit der entsprechenden Komponente des Vektors multiplizieren und addieren.", `GH · ${nm} = ${ans}`, [
      W("Pfeil GH", "GH = h(t) − g(s), Komponente für Komponente.", compRow(sk)),
      W("Skalarprodukt", `Jede Komponente mit der Komponente von ${nm} multiplizieren und addieren.`, al([`\\overrightarrow{GH}\\cdot\\vec{${nm}}&=${prodTerms[0]}`, ...prodTerms.slice(1).map((x) => `&\\quad${x.startsWith("-") ? "" : "+"}${x}`), `&=${lin2(a, b)}${c === 0 ? "" : `${c < 0 ? "-" : "+"}${tn(Math.abs(c))}`}`])),
    ]);
}

/** GH · u und GH · v: zwei voneinander unabhängige Skalarprodukte in EINEM Schritt */
function tfSteps(sk: Skew) {
  const { PQ, uv, uu, vv, c1, c2 } = ghTerms(sk);
  const lt1 = lin2(-sk.u[0], sk.v[0]);
  const comp1 = lt1 === "0" ? tn(PQ[0]) : `${tn(PQ[0])}${lt1.startsWith("-") ? "" : "+"}${lt1}`;
  const retry = `Die erste Komponente von GH ist ${comp1}. Multipliziere sie mit der ersten Komponente von u oder v und addiere die übrigen Produkte.`;
  return withRetry(mergeSteps("Berechne GH · u und GH · v: Multipliziere den Pfeil GH jeweils mit dem Vektor und fasse zusammen.", [tfStep(sk, "u"), tfStep(sk, "v")], { hint: `P$\\left(${sk.P.map(tn).join("\\mid")}\\right)$, Q$\\left(${sk.Q.map(tn).join("\\mid")}\\right)$, u$\\left(${sk.u.map(tn).join("\\mid")}\\right)$, v$\\left(${sk.v.map(tn).join("\\mid")}\\right)$: Wie lauten GH · u und GH · v komponentenweise?`, expl: `GH · u = ${lin2Input(-uu, uv, c1)}, GH · v = ${lin2Input(-uv, vv, c2)}` }), retry);
}

function solveSteps(sk: Skew, o: { scaffold: boolean }) {
  const { uv, uu, vv, c1, c2 } = ghTerms(sk);
  const a1 = -uu, b1 = uv, r1 = -c1, a2 = -uv, b2 = vv, r2 = -c2;
  const s = sk.s, t = sk.t;
  ensure(a1 * s + b1 * t === r1 && a2 * s + b2 * t === r2, "LGS Lotfußpunkte");
  const wk = [W("Gleichungssystem", "GH · u = 0 und GH · v = 0 ergeben zwei Gleichungen mit s und t.", sysRows(a1, b1, r1, a2, b2, r2, s, t))];
  const eqSafe = (a: number, b: number, r: number) => !clash4(a, [s]) && !clash4(b, [s]) && !clash4(r, [s]);
  const retryS = eqSafe(a1, b1, r1)
    ? `Gleichung I lautet ${lin2(a1, b1)} = ${tn(r1)}.`
    : eqSafe(a2, b2, r2)
      ? `Gleichung II lautet ${lin2(a2, b2)} = ${tn(r2)}.`
      : undefined;
  const tRhs = r1 - a1 * s;
  const retryT = !clash4(s, [t]) && !clash4(b1, [t]) && !clash4(tRhs, [t])
    ? `Setze s = ${tn(s)} in Gleichung I ein, das ergibt ${tn(b1)}t = ${tn(tRhs)}.`
    : undefined;
  const sSBase = numStep({ instr: "Löse das Gleichungssystem: Bestimme s.", lead: "s=", answer: s, mistakes: feIf(-s, s, "Das Vorzeichen stimmt nicht: Setze s und t zur Probe in beide Gleichungen ein.", "Probe: In beide Gleichungen einsetzen.", 0,
    "GH muss auf beiden Richtungsvektoren senkrecht stehen; mit falschem Vorzeichen erfüllt s die zweite Gleichung nicht.", `Richtig: s = ${s}.`, "Vorzeichen bei s", "s und t müssen beide Gleichungen erfüllen."), hint: o.scaffold ? "In beiden Gleichungen steht ein Vielfaches von t. Wie machst du die t-Glieder gleich groß?" : `u$\\left(${sk.u.map(tn).join("\\mid")}\\right)$ und v$\\left(${sk.v.map(tn).join("\\mid")}\\right)$: Welche zwei Gleichungen ergeben GH · u = 0 und GH · v = 0?`, expl: o.scaffold ? "Eliminiere t: Multipliziere die Gleichungen so, dass die t-Glieder verschwinden." : "Stelle GH · u = 0 und GH · v = 0 als Gleichungssystem in s und t auf und löse es.", worked: wk });
  const sS = retryS === undefined ? sSBase : withRetry(sSBase, retryS);
  const sTBase = numStep({ instr: "Bestimme t.", lead: "t=", answer: t, mistakes: feIf(-t, t, "Das Vorzeichen stimmt nicht: Setze s und t zur Probe in beide Gleichungen ein.", "Probe: In beide Gleichungen einsetzen.", 0,
    "Nach dem Einsetzen von s liefert die andere Gleichung t; ein falsches Vorzeichen verletzt die erste Gleichung.", `Richtig: t = ${t}.`, "Vorzeichen bei t", "s und t müssen beide Gleichungen erfüllen."), hint: "s ist berechnet. Welche der beiden Gleichungen liefert damit direkt t?", expl: "Setze s in eine der beiden Gleichungen ein.", worked: wk });
  const sT = retryT === undefined ? sTBase : withRetry(sTBase, retryT);
  return [sS, sT];
}

function lotLv2(rng: () => number) {
  const sk = skewFor(rng, { nNorm: 3, uv: [-2, -1, 1, 2], ab: [-2, -1, 0, 1, 2] });
  const { P, Q } = sk;
  const intro: Content[] = [ghRows(sk), { t: "text", parts: ["G liegt auf g, H liegt auf h, und der Pfeil GH = h(t) − g(s) steht senkrecht auf u und v."] }, ...taskFig(lotFig(sk, false))];
  const [sS, sT] = solveSteps(sk, { scaffold: true });
  void P; void Q;
  return { intro, steps: [tfSteps(sk), sS, sT, footsStep(sk), lotDistStep(sk)], context: "lotfuss-wg2" };
}

function lotLv3(rng: () => number) {
  const nn = pick(rng, [3, 7, 9]);
  const sk = skewFor(rng, { nNorm: nn, uv: [-3, -2, -1, 1, 2, 3], ab: [-2, -1, 1, 2], maxComp: 4 });
  const { u, v } = sk;
  const GH = gh(sk);
  const intro: Content[] = [ghRows(sk), { t: "text", parts: ["G liegt auf g, H liegt auf h, und GH ist das gemeinsame Lot von g und h."] }, ...taskFig(lotFig(sk, false))];
  const [sS, sT] = solveSteps(sk, { scaffold: false });
  const nc = crossV(u, v);
  const k = factorOfV(GH, nc);
  ensure(k !== null, "GH ∥ u×v");
  if (Math.abs(k! * 1000 - Math.round(k! * 1000)) > 1e-9) return null;
  const iK = [0, 1, 2].find((i) => nc[i] !== 0 && !clash4(GH[i], [k!]) && !clash4(nc[i], [k!]));
  const retryK = iK !== undefined
    ? `Vergleiche zuerst ${tn(GH[iK])} mit ${tn(nc[iK])}. Beide Komponenten unterscheiden sich um denselben Faktor.`
    : `Vergleiche die Komponenten von GH mit denen von u × v: Sie unterscheiden sich um denselben Faktor.`;
  const s6 = withRetry(numStep({
    instr: "Der Pfeil GH ist ein Vielfaches des Vektorprodukts u × v. Bestimme den Faktor k mit GH = k · (u × v).", lead: "k=", answer: k!,
    mistakes: k === 0 ? [] : [fe(-k!, "Das Vorzeichen stimmt nicht: Vergleiche eine Komponente von GH mit der entsprechenden Komponente von u × v.", "k = Komponente von GH geteilt durch Komponente von u × v.", 1,
      "Das Vorzeichen der Komponenten von GH und u × v muss übereinstimmen.", `Richtig: k = ${k}.`, "Vorzeichen des Faktors", "GH = k · (u × v): Komponenten paarweise vergleichen.")],
    hint: `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Vergleiche eine Komponente von GH mit der von u × v.`,
    expl: "GH steht senkrecht auf u und v, ist also ein Vielfaches von u × v. Teile eine Komponente von GH durch die entsprechende von u × v.",
    worked: [
      W("Vektorprodukt", "u × v bilden.", `\\vec{u}\\times\\vec{v}=${texVec(u)}\\times ${texVec(v)}=${texVec(nc)}`),
      W("Faktor", "Eine Komponente (ungleich 0) von GH durch die von u × v teilen.", `\\overrightarrow{GH}=${texVec(GH)}=${tn(k!)}\\cdot ${texVec(nc)}`),
    ],
  }), retryK);
  return { intro, steps: [tfSteps(sk), sS, sT, footsStep(sk), lotDistStep(sk), s6], context: `lotfuss-wg3-${nn}` };
}
function factorOfV(a: readonly number[], b: readonly number[]): number | null {
  let k: number | null = null;
  for (let i = 0; i < 3; i++) {
    if (b[i] === 0) { if (a[i] !== 0) return null; continue; }
    const r = a[i] / b[i];
    if (k === null) k = r; else if (Math.abs(k - r) > 1e-9) return null;
  }
  return k;
}
reg("abstand-wg-lotfusspunkte", lotLv1, lotLv2, lotLv3);

// ===========================================================================
// 6. abstand-wg-ansaetze

interface Claim { text: string; truth: boolean; right: string; wrongs: string[] }
const CLAIMS: Claim[] = [
  { text: "Der Abstand windschiefer Geraden ist der Abstand ihrer Stützpunkte.", truth: false, right: "Der Abstand ist die kürzeste Entfernung der Geraden, nicht der Abstand zweier beliebiger Punkte.", wrongs: ["Windschiefe Geraden haben immer den Abstand 0, weil sie sich nirgends berühren oder schneiden.", "Der Abstand hängt davon ab, wie man das Koordinatensystem legt und wo der Ursprung liegt.", "Die Stützpunkte lassen sich am leichtesten berechnen, deshalb nimmt man sie immer für den Abstand."] },
  { text: "Das gemeinsame Lot windschiefer Geraden steht auf beiden Geraden senkrecht.", truth: true, right: "Das Lot verbindet die beiden nächsten Punkte und steht senkrecht auf beiden Richtungsvektoren.", wrongs: ["Das Lot steht nur auf einer der beiden Geraden senkrecht und ist zur anderen geneigt.", "Das Lot verläuft parallel zu einer der beiden Geraden und trifft die andere unter einem schiefen Winkel.", "Das Lot verläuft immer in Richtung des Verbindungsvektors der beiden Stützpunkte der Geraden."] },
  { text: "Der Abstand der Stützpunkte ist nie kleiner als der Abstand der Geraden.", truth: true, right: "Der Abstand der Geraden ist der kleinste Abstand zweier Punkte, je einer auf jeder Geraden.", wrongs: ["Die Stützpunkte liegen immer auf dem gemeinsamen Lot und haben deshalb den kleinsten Abstand.", "Der Abstand der Geraden ist der größte Abstand zweier Punkte, je einer auf jeder Geraden.", "Beide Abstände sind immer gleich groß, weil alle Punkte der Geraden gleich weit auseinander liegen."] },
  { text: "Windschiefe Geraden schneiden sich, wenn man sie genügend verlängert.", truth: false, right: "Geraden sind schon unendlich lang: Windschiefe Geraden haben keinen gemeinsamen Punkt.", wrongs: ["Man muss sie nur weit genug verlängern, dann treffen sie sich immer in einem Punkt.", "Windschief heißt, dass sich die Geraden unter einem ganz schiefen Winkel im Raum schneiden.", "Nur parallele Geraden haben keinen gemeinsamen Punkt, alle anderen schneiden sich."] },
  { text: "Windschiefe Geraden liegen in zwei parallelen Ebenen.", truth: true, right: "Die Ebene durch g parallel zu h und die Ebene durch h parallel zu g sind parallel.", wrongs: ["Beide Geraden liegen immer in derselben Ebene, die den Raum in zwei Hälften teilt.", "Die beiden Ebenen schneiden sich in der Geraden g und sind zueinander geneigt.", "Es gibt nur eine einzige Ebene, die g enthält, und in dieser Ebene liegt auch h."] },
  { text: "Der Abstand windschiefer Geraden kann 0 sein.", truth: false, right: "Abstand 0 hieße, dass es einen gemeinsamen Punkt gibt; windschiefe Geraden haben keinen.", wrongs: ["Der Abstand ist 0, wenn die Richtungsvektoren senkrecht aufeinander stehen und sich schneiden.", "Der Abstand ist 0, wenn die Stützpunkte der beiden Geraden nah beieinander liegen.", "Windschiefe Geraden sind immer parallel zueinander und haben deshalb den Abstand 0."] },
  { text: "Der Normalenvektor der Hilfsebene steht senkrecht auf beiden Richtungsvektoren.", truth: true, right: "Die Hilfsebene ist parallel zu beiden Geraden: Ihr Normalenvektor ist senkrecht zu u und zu v.", wrongs: ["Der Normalenvektor ist ein Vielfaches von u, weil die Hilfsebene die Gerade g enthalten muss.", "Der Normalenvektor ist immer der Verbindungsvektor der Stützpunkte der beiden Geraden.", "Der Normalenvektor steht nur auf u senkrecht, aber nicht auf dem Richtungsvektor v."] },
  { text: "Zum Berechnen des Abstands muss man immer die Fußpunkte des Lotes bestimmen.", truth: false, right: "Die Hilfsebenen-Methode und die Formel mit n₀ kommen ohne die Fußpunkte des Lotes aus.", wrongs: ["Ohne die Fußpunkte lässt sich überhaupt kein Abstand windschiefer Geraden bestimmen.", "Die Fußpunkte des Lotes sind die Stützpunkte von g und h, man hat sie also immer.", "Der Abstand ist die Länge des Verbindungsvektors der beiden Stützpunkte von g und h."] },
  { text: "Der Abstand zweier paralleler Geraden ist der Abstand eines Punktes der einen von der anderen Geraden.", truth: true, right: "Bei parallelen Geraden hat jeder Punkt der einen Geraden von der anderen denselben Abstand.", wrongs: ["Parallele Geraden haben keinen Abstand, weil sie sich nie schneiden und unendlich lang sind.", "Der Abstand hängt davon ab, welchen Punkt man wählt, und ist nur für den Stützpunkt richtig.", "Man braucht für parallele Geraden immer eine Hilfsebene mit dem Normalenvektor u × v."] },
  { text: "Für windschiefe Geraden ist der Vektor u × v der Richtungsvektoren der Nullvektor.", truth: false, right: "Der Nullvektor entsteht nur bei kollinearen Richtungsvektoren; windschiefe Geraden sind nicht parallel.", wrongs: ["Das Vektorprodukt zweier Vektoren, die nicht senkrecht aufeinander stehen, ist immer der Nullvektor.", "Windschiefe Geraden haben immer senkrechte Richtungsvektoren, also ist das Produkt null.", "Das Vektorprodukt von u und v ist nur für Geraden mit gemeinsamem Punkt von null verschieden."] },
  { text: "Der Abstand windschiefer Geraden wird mit |PQ · n₀| berechnet, wobei n₀ die Länge 1 hat.", truth: true, right: "n₀ ist ein Einheitsvektor senkrecht zu beiden Geraden; das Skalarprodukt gibt den Anteil von PQ in Lotrichtung.", wrongs: ["n₀ muss die Länge des Abstands haben, damit das Skalarprodukt direkt den Abstand ergibt.", "n₀ ist der Verbindungsvektor der Stützpunkte, geteilt durch seine Länge, also immer PQ : |PQ|.", "Das Skalarprodukt mit einem Einheitsvektor ergibt immer die Länge von PQ selbst."] },
  { text: "Windschiefe Geraden haben immer verschiedene Richtungsvektoren, die aufeinander senkrecht stehen.", truth: false, right: "Windschiefe Geraden brauchen nur nicht kollinear zu sein; der Winkel der Richtungsvektoren ist beliebig.", wrongs: ["Senkrechte Richtungsvektoren sind die Definition von windschief, sonst wären die Geraden parallel.", "Wenn die Richtungsvektoren nicht senkrecht stehen, schneiden sich die Geraden immer im Raum.", "Nur senkrechte Richtungsvektoren führen zu einem Gleichungssystem g(s) = h(t) ohne Lösung."] },
];
function ansLv1(rng: () => number) {
  const c = pick(rng, CLAIMS);
  const wr = rng() < 0.5 ? [...c.wrongs].sort((a, b) => b.length - a.length).slice(0, 2) : shuffle(rng, c.wrongs).slice(0, 2);
  const intro: Content[] = [{ t: "text", parts: ["Aussage über zwei windschiefe Geraden g und h:"] }, { t: "text", parts: [`„${c.text}“`] }];
  const s1 = step("Stimmt die Aussage?", [pickShuffled(rng, { text: "Die Aussage stimmt." }, [{ text: "Die Aussage stimmt nicht." }], 0)], "Prüfe die Aussage an zwei windschiefen Kanten eines Würfels. Bleibt sie dort richtig?", c.truth ? "stimmt" : "stimmt nicht", [W("Beurteilung", c.right, c.truth ? "\\text{wahr}" : "\\text{falsch}")]);
  // richtige Option je nach Wahrheitswert; falsche mit Meldung
  const rightText = c.truth ? "Die Aussage stimmt." : "Die Aussage stimmt nicht.";
  const wrongText = c.truth ? "Die Aussage stimmt nicht." : "Die Aussage stimmt.";
  s1.content = [pickShuffled(rng, { text: rightText }, [{ text: wrongText, message: c.truth ? "Die Aussage stimmt: Prüfe sie an zwei windschiefen Kanten eines Würfels." : "Die Aussage stimmt nicht: Prüfe sie an zwei windschiefen Kanten eines Würfels.", why: c.right, next: "Überlege dir ein Beispiel mit zwei windschiefen Kanten eines Würfels." }], 0)];
  const s2 = step("Wie lässt sich das begründen?", [pickShuffled(rng, { text: c.right }, wr.map((w) => ({ text: w, message: "Diese Begründung passt nicht: Sie stimmt weder mit der Lage windschiefer Geraden noch mit der Definition des Abstands überein.", why: c.right, next: "Wie sind windschiefe Geraden und ihr Abstand definiert?", short: "Diese Begründung passt nicht." })), 0)], "Abstand heißt kürzeste Entfernung zweier Punkte, je einer auf jeder Geraden. Was folgt daraus für die Begründung?", c.right, [W("Begründung", c.right, c.truth ? "\\text{wahr}" : "\\text{falsch}")]);
  const cs = cubeSketch();
  if (cs) { s1.hintShow = [cs]; s2.hintShow = [cs]; }
  // Lösungsweg: Beispiel zweier windschiefer Geraden mit gemeinsamem Lot GH (senkrecht auf beiden) als Begründungshilfe
  s2.worked = [...(s2.worked ?? []), ...workedFig("Bild", "Beispiel: windschiefe Geraden g und h mit dem gemeinsamen Lot GH; es steht auf beiden Geraden senkrecht, seine Länge ist der Abstand. Das Bild lässt sich drehen.", twoLinesFig({ p: [0, 0, 0], u: [2, 1, 0] }, { q: [1, 3, 2], v: [1, -2, 1] }, { lot: ["G", "H"], dist: "d", zoom: true }))];
  return { intro, steps: [s1, s2], context: `ansaetze1-${CLAIMS.indexOf(c)}` };
}

type ErrK = "kreuz" | "pq" | "betrag" | "nonorm" | "n2";
const ERR_ROW: Record<ErrK, number> = { kreuz: 0, pq: 1, betrag: 2, nonorm: 2, n2: 2 };
const ERR_TXT: Record<ErrK, string> = {
  kreuz: "Beim Vektorprodukt hat die mittlere Komponente das falsche Vorzeichen.",
  pq: "Beim Verbindungsvektor wurde eine Komponente addiert statt subtrahiert.",
  betrag: "Der Betrag des Zählers fehlt.",
  nonorm: "Die Division durch |n| fehlt.",
  n2: "Es wurde durch |n|² statt durch |n| geteilt.",
};
const gcdI = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdI(b, a % b));
function fracT(p: number, q: number): string {
  const g = gcdI(p, q) || 1;
  const a = p / g, b = q / g;
  const sgn = (a < 0) !== (b < 0) ? "-" : "";
  return Math.abs(b) === 1 ? `${sgn}${tn(Math.abs(a))}` : `${sgn}\\frac{${tn(Math.abs(a))}}{${tn(Math.abs(b))}}`;
}
interface Calc { rows: string[]; value: number; errRow: number | null }
function calcWg(sk: Skew, err: ErrK | null, rng: () => number): Calc | null {
  const { P, u, Q, v } = sk;
  const n = crossV(u, v);
  const nw: V3 = err === "kreuz" ? [n[0], -n[1], n[2]] : n;
  if (err === "kreuz" && n[1] === 0) return null;
  let PQ = subV(Q, P);
  let PQshow = PQ;
  if (err === "pq") {
    const idx = [0, 1, 2].filter((i) => P[i] !== 0);
    if (!idx.length) return null;
    const i = pick(rng, idx);
    PQshow = PQ.map((x, j) => (j === i ? cl(Q[j] + P[j]) : x)) as V3;
  }
  PQ = PQshow;
  const z = dotV(PQ, nw);
  const N2 = n2V(nw), N = Math.sqrt(N2);
  if (!Number.isInteger(N)) return null;
  const col = (x: readonly number[]) => texVec(x);
  const z1 = `&\\vec{n}=\\vec{u}\\times\\vec{v}\\\\&{}=${col(u)}\\times ${col(v)}\\\\&{}=${col(nw)}`;
  const prods = PQ.map((x, i) => x * nw[i]);
  const pt3 = PQ.map((x, i) => `${tp(x)}\\cdot ${tp(nw[i])}`);
  const z2 = `&\\overrightarrow{PQ}=${col(PQ)}\\\\&\\overrightarrow{PQ}\\cdot\\vec{n}=${pt3[0]}\\\\&\\quad+${pt3[1]}\\\\&\\quad+${pt3[2]}\\\\&{}=${prods.map((x) => tn(x)).join("+").replace(/\+-/g, "-")}=${tn(z)}`;
  const az = Math.abs(z);
  let value: number, z3: string;
  if (err === "betrag") { if (z >= 0) return null; value = z / N; z3 = `&d=\\frac{${tn(z)}}{${tn(N)}}=${fracT(z, N)}`; }
  else if (err === "nonorm") { value = az; z3 = `&d=\\left|${tn(z)}\\right|=${tn(az)}`; }
  else if (err === "n2") { value = az / N2; z3 = `&d=\\frac{\\left|${tn(z)}\\right|}{${tn(N2)}}=${fracT(az, N2)}`; }
  else { value = az / N; z3 = `&d=\\frac{\\left|${tn(z)}\\right|}{${tn(N)}}=${fracT(az, N)}`; }
  const trueD = Math.abs(sk.dist.num) / Math.sqrt(sk.dist.n2);
  if (err && Math.abs(value - trueD) < 1e-9) return null;
  if (!err && Math.abs(value - trueD) > 1e-9) return null;
  return { rows: [z1, z2, z3], value, errRow: err ? ERR_ROW[err] : null };
}
const aligned3 = (rows: readonly string[]): string => `\\begin{aligned}${rows.map((r, i) => `\\text{Z${i + 1}}\\quad${r}`).join("\\\\")}\\end{aligned}`;

function wgSkewData(rng: () => number, nNorms: number[]): Skew {
  return makeSkew(rng, { nNorm: pick(rng, nNorms), k: [-3, -2, -1, 1, 2, 3], a: [-2, -1, 0, 1, 2], b: [-2, -1, 0, 1, 2], maxComp: 3 });
}
function ansLv2(rng: () => number) {
  const sk = wgSkewData(rng, [3, 3, 7]);
  const { P, u, Q, v } = sk;
  const n = crossV(u, v);
  if (n.some((x) => Math.abs(x) > 24) || !Number.isInteger(Math.sqrt(n2V(n)))) return null;
  const kind = pick(rng, ["kreuz", "pq", "betrag", "nonorm", "n2"] as ErrK[]);
  const calc = calcWg(sk, kind, rng);
  if (!calc) return null;
  const trueD = Math.abs(sk.dist.num) / Math.sqrt(sk.dist.n2);
  const er = calc.errRow!;
  const rowOpts = ["Zeile 1", "Zeile 2", "Zeile 3"];
  const rm = rowOpts.map((t, i) => (i === er ? { text: t } : { text: t, message: i < er ? `Zeile ${i + 1} ist richtig gerechnet: Rechne sie noch einmal nach.` : `In Zeile ${i + 1} wird nur mit dem fehlerhaften Wert aus einer früheren Zeile weitergerechnet.`, why: "Der erste Fehler steckt in der ersten Zeile, deren Ergebnis nicht stimmt.", next: "Rechne die Zeilen von oben nach unten nach.", short: "Der Fehler steht in einer anderen Zeile." }));
  const intro: Content[] = [{ t: "text", parts: ["Gegeben sind zwei windschiefe Geraden g und h. Der Abstand soll mit der Formel d = |PQ · n| : |n| bestimmt werden."] }, givenLines([pt("P", P), `\\vec{u}=${texVec(u)}`, pt("Q", Q), `\\vec{v}=${texVec(v)}`]), mt3(aligned3(calc.rows))];
  const s1 = step("Wo steht der erste Fehler (Zeile Z1, Z2 oder Z3)?", [pickFixed(rm, er, 0)], `Rechne die Zeilen von oben nach unten selbst nach, zuerst n = u × v mit u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$. In welcher Zeile weicht dein Ergebnis zuerst ab?`, `Zeile ${er + 1}`, [
    W("Zeilen nachrechnen", "Von oben nach unten: Die erste Zeile, die nicht stimmt, enthält den Fehler.", `\\begin{aligned}\\text{Z${er + 1}}\\quad${calc.rows[er]}\\end{aligned}`),
  ]);
  s1.hintRetry = `Beginne mit n = u × v: Die erste Koordinate ist $u_2v_3-u_3v_2=(${tn(u[1])})\\cdot(${tn(v[2])})-(${tn(u[2])})\\cdot(${tn(v[1])})$. Vergleiche mit Z1 und mache dann mit PQ · n weiter.`;
  const pool: ErrK[] = ["kreuz", "pq", "betrag", "nonorm", "n2"];
  const others = shuffle(rng, pool.filter((k) => k !== kind)).slice(0, 2);
  const opts = shuffle(rng, [kind, ...others]);
  const rightIdx = opts.indexOf(kind);
  const s2 = step("Welcher Fehler ist passiert?", [pickFixed(opts.map((k) => (k === kind ? { text: ERR_TXT[k] } : { text: ERR_TXT[k], message: `In Zeile ${ERR_ROW[k] + 1} steht die Rechnung richtig; dort ist dieser Fehler nicht passiert.`, why: "Der Fehler steht in der Zeile, die du vorher gefunden hast.", next: "Vergleiche die Zeile mit der richtigen Rechenvorschrift.", short: "Dieser Fehler steht nicht in der gefundenen Zeile." })), rightIdx, 0)], `Rechne PQ = Q − P mit P$\\left(${P.map(tn).join("\\mid")}\\right)$ und Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ nach, dann n = u × v. Was weicht in der Zeile ab?`, ERR_TXT[kind], [
    W("Fehler benennen", ERR_TXT[kind], kind === "kreuz" ? "u_3v_1-u_1v_3" : kind === "pq" ? "\\overrightarrow{PQ}=\\vec{q}-\\vec{p}" : kind === "betrag" ? "d=\\frac{\\left|\\overrightarrow{PQ}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}" : kind === "nonorm" ? "d=\\frac{\\left|\\overrightarrow{PQ}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}" : "\\left|\\vec{n}\\right|=\\sqrt{n_1^{2}+n_2^{2}+n_3^{2}}"),
  ]);
  const zN = Math.abs(sk.dist.num) / sk.dist.n2;
  void zN;
  const nr = crossV(u, v);
  const zr = dotV(subV(Q, P), nr);
  const pqR = subV(Q, P);
  const retryS3 = [0, 1, 2].some((i) => clash4(pqR[i], [trueD]))
    ? `Starte mit PQ = Q − P: Ziehe die Koordinaten von P von denen von Q ab.`
    : `Starte mit PQ = Q − P: Das ergibt $\\left(${pqR.map(tn).join("\\mid")}\\right)$. Setze dann in d = |PQ · n| : |n| ein.`;
  const s3 = withRetry(numStep({
    instr: "Berechne den richtigen Abstand von g und h.", lead: "d=", unit: "LE", answer: trueD,
    mistakes: [...feIf(Math.abs(zr), trueD, "Das ist der Betrag von PQ · n. Teile noch durch |n|.", "Teile durch den Betrag von n.", 2,
      "Der Zähler muss noch durch |n| geteilt werden.", `Richtig: d = ${trueD} LE.`, "Division durch |n|", "d = |PQ·n| : |n|."), ...feIf(cl(calc.value), trueD, "Das ist das fehlerhafte Ergebnis aus der Aufgabe.", "Rechne die Zeilen selbst neu.", 2,
      "Übernimm nicht das fehlerhafte Ergebnis aus der Aufgabe: Rechne selbst nach.", `Richtig: d = ${trueD} LE.`, "Fehler übernommen", "d = |PQ·n| : |n| mit n = u × v.")],
    hint: `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und Q$\\left(${Q.map(tn).join("\\mid")}\\right)$: Welcher Abstand ergibt sich mit n = u × v?`,
    expl: "d = |PQ · n| : |n| mit n = u × v; rechne jede Zeile selbst.",
    worked: [W("Vektorprodukt", "n = u × v.", `\\vec{n}=${texVec(nr)}`), W("Verbindungsvektor und Skalarprodukt", "PQ = Q − P, dann das Skalarprodukt mit n.", dotRows("\\overrightarrow{PQ}\\cdot\\vec{n}", subV(Q, P), nr)), W("Abstand", "Betrag durch |n|.", `d=\\frac{\\left|${tn(zr)}\\right|}{${tn(Math.sqrt(n2V(nr)))}}=${tn(trueD)}\\text{ LE}`)],
  }), retryS3);
  return { intro, steps: [s1, s2, s3], context: `ansaetze2-${kind}` };
}
const mt3 = (tex: string): Content => ({ t: "math", tex });

const AP_R: Opt5[] = [
  { text: "Ebene durch g parallel zu h bestimmen, dann den Abstand eines Punktes von h zu dieser Ebene berechnen", message: "Dieser Ansatz führt zum Ziel: Die Hilfsebene durch g parallel zu h hat von h überall denselben Abstand." },
  { text: "Fußpunkte G, H des gemeinsamen Lotes aus GH · u = 0 und GH · v = 0 bestimmen, dann |GH| berechnen", message: "Dieser Ansatz führt zum Ziel: GH ist das gemeinsame Lot, seine Länge ist der Abstand." },
  { text: "|PQ · n₀| mit n₀ = (u × v) : |u × v| berechnen", message: "Dieser Ansatz führt zum Ziel: PQ · n₀ misst, wie weit PQ in Richtung des gemeinsamen Lotes reicht." },
];
const AP_W: Opt5[] = [
  { text: "Abstand der Stützpunkte P und Q berechnen", message: "|PQ| ist der Abstand zweier bestimmter Punkte, im Allgemeinen größer als der Abstand der Geraden." },
  { text: "Abstand des Stützpunkts P von der Geraden h berechnen", message: "Das ist der Abstand eines Punktes von h; andere Punkte von g liegen h näher." },
  { text: "Die Ebene durch beide Stützpunkte P und Q als Hilfsebene verwenden", message: "Zwei Punkte legen keine Ebene fest, und diese Ebene enthält im Allgemeinen keine der Geraden." },
];
function ansLv3(rng: () => number) {
  const equal = rng() < 0.5;
  const sk = makeSkew(rng, { nNorm: pick(rng, [3, 3, 7]), k: [-3, -2, -1, 1, 2, 3], a: equal ? [0] : [-2, -1, 1, 2], b: equal ? [0] : [-2, -1, 0, 1, 2], maxComp: 3 });
  const { P, u, Q, v } = sk;
  const n = crossV(u, v);
  const len = Math.sqrt(n2V(n));
  if (!Number.isInteger(len) || n.some((x) => Math.abs(x) > 24)) return null;
  const PQ = subV(Q, P);
  const z = dotV(PQ, n);
  const d = Math.abs(z) / len;
  ensure(Number.isInteger(d), "Ansätze L3 d");
  const retryA3 = [0, 1, 2].some((i) => clash4(PQ[i], [d]))
    ? `Starte mit PQ = Q − P: Ziehe die Koordinaten von P von denen von Q ab.`
    : `Starte mit PQ = Q − P: Das ergibt $\\left(${PQ.map(tn).join("\\mid")}\\right)$. Bilde als Nächstes das Vektorprodukt u × v.`;
  const nr = pick(rng, [1, 2, 2, 3]);
  const rs = shuffle(rng, AP_R).slice(0, nr), ws = shuffle(rng, AP_W).slice(0, 4 - nr);
  const all = shuffle(rng, [...rs.map((o) => ({ o, r: true })), ...ws.map((o) => ({ o, r: false }))]);
  const intro: Content[] = [givenLines([gTex("g", P, u, "s"), gTex("h", Q, v, "t")]), { t: "text", parts: ["g und h sind windschief."] }];
  const s1 = step("Welche Ansätze führen zum Abstand von g und h?", [multiFixed(all.map((x) => ({ text: x.o.text, message: x.o.message, ...(x.r ? {} : { why: "Der Ansatz muss die kürzeste Entfernung zwischen den Geraden erfassen.", next: "Prüfe, ob der Ansatz die kürzeste Entfernung erfasst.", short: "Dieser Ansatz erfasst nicht die kürzeste Entfernung." }) })), all.map((x, i) => (x.r ? i : -1)).filter((i) => i >= 0), 0)], `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Prüfe jeden Ansatz, ob er die kürzeste Entfernung erfasst.`, all.filter((x) => x.r).map((x) => x.o.text).join("; "), [
    W("Richtige Ansätze", "Richtig sind Ansätze, die auf die kürzeste Entfernung zwischen den Geraden führen.", `\\text{${nr} von 4 Ansätzen führen zum Abstand}`),
  ]);
  const s2 = withRetry(numStep({
    instr: "Berechne den Abstand von g und h auf einem Weg deiner Wahl.", lead: "d=", unit: "LE", answer: d,
    mistakes: [...feIf(Math.abs(z), d, "Das ist der Betrag von PQ · n. Teile noch durch |n|.", "Teile durch den Betrag von n.", 2,
      "Der Betrag des Skalarprodukts ist noch kein Abstand: Es fehlt die Division durch |n|.", `Richtig: d = ${d} LE.`, "Division durch |n|", "d = |PQ·n| : |n|."), ...(Number.isInteger(Math.sqrt(n2V(PQ))) ? feIf(Math.sqrt(n2V(PQ)), d, "Das ist der Abstand der Stützpunkte, nicht der Geraden.", "Der Abstand der Geraden ist der kleinste Abstand.", 2,
      "|PQ| ist der Abstand zweier bestimmter Punkte, mindestens so groß wie der Abstand der Geraden.", `Richtig: d = ${d} LE.`, "Stützpunkte statt Geraden", "Der Abstand der Geraden ist der kleinste Abstand.") : [])],
    hint: `u$\\left(${u.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welche Hilfsebene durch g ist parallel zu h?`,
    expl: "Hilfsebene durch g parallel zu h (Normalenvektor u × v), dann Abstand von Q.",
    worked: [W("Vektorprodukt", "n = u × v.", `\\vec{n}=${texVec(u)}\\times ${texVec(v)}=${texVec(n)}`), W("Skalarprodukt", "PQ = Q − P, dann das Skalarprodukt mit n.", dotRows("\\overrightarrow{PQ}\\cdot\\vec{n}", PQ, n)), W("Abstand", "Betrag durch |n|.", `d=\\frac{\\left|${tn(z)}\\right|}{${tn(len)}}=${tn(d)}\\text{ LE}`)],
  }), retryA3);
  const pq2 = n2V(PQ), d2 = d * d;
  const rightIdx = pq2 === d2 ? 1 : pq2 > d2 ? 0 : 2;
  const o3 = ["größer als d", "so groß wie d", "kleiner als d"];
  const relWord = pq2 === d2 ? "gleich" : pq2 > d2 ? "größer" : "kleiner";
  const mm = [
    pq2 === d2
      ? "Die Quadrate sind gleich: Die Stützpunkte liegen auf dem gemeinsamen Lot (|PQ| = d)."
      : `|PQ|² = ${tn(pq2)} LE² ist größer als d² = ${tn(d2)} LE²: Die Stützpunkte liegen weiter auseinander als die Geraden.`,
    pq2 === d2
      ? `|PQ|² = ${tn(pq2)} LE² und d² = ${tn(d2)} LE² sind gleich.`
      : `|PQ|² = ${tn(pq2)} LE² ist ${relWord} als d² = ${tn(d2)} LE²: Die Stützpunkte liegen ${relWord === "größer" ? "weiter auseinander als die Geraden" : "näher beieinander als das gemeinsame Lot"}.`,
    pq2 === d2
      ? `Die Quadrate sind gleich: |PQ|² = ${tn(pq2)} LE² und d² = ${tn(d2)} LE².`
      : `|PQ|² = ${tn(pq2)} LE² ist nicht kleiner als d² = ${tn(d2)} LE²: Der Abstand der Geraden ist der kleinste Abstand.`,
  ];
  const s3 = step("Wie verhält sich der Abstand |PQ| der Stützpunkte zum Abstand d der Geraden? |PQ| ist …", [pickFixed(o3.map((t, i) => (i === rightIdx ? { text: t } : { text: t, message: mm[i], why: "Der Abstand der Geraden ist der kleinste Abstand zweier Punkte, je einer auf jeder Geraden.", next: "Berechne |PQ|² und d² und vergleiche.", short: mm[i] })), rightIdx, 0)], `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und Q$\\left(${Q.map(tn).join("\\mid")}\\right)$: Vergleiche |PQ|² mit d².`, `|PQ| ist ${o3[rightIdx]}`, [
    W("Quadrate vergleichen", "Beide Längen sind positiv: Es genügt, die Quadrate zu vergleichen.", al([`\\left|\\overrightarrow{PQ}\\right|^{2}&=${PQ.map((x) => `${tp(x)}^{2}`).join("+")}=${tn(pq2)}\\text{ LE}^{2}`, `d^{2}&=${tn(d)}^{2}=${tn(d2)}\\text{ LE}^{2}`])),
    W("Ergebnis", pq2 === d2 ? "Die Stützpunkte liegen auf dem gemeinsamen Lot: beide Abstände sind gleich." : "Die Stützpunkte liegen nicht auf dem gemeinsamen Lot: |PQ| ist größer als d.", `\\left|\\overrightarrow{PQ}\\right|${pq2 === d2 ? "=" : ">"}d`),
  ]);
  return { intro, steps: [s1, s2, s3], context: `ansaetze3-${nr}-${pq2 === d2 ? "gleich" : "groesser"}` };
}
reg("abstand-wg-ansaetze", ansLv1, ansLv2, ansLv3);
