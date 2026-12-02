// Jahrgang 12/13 · Kapitel 7.2 (Datei k12-k7b): abstand-pg-parallele-geraden, abstand-pg-dreieck, abstand-pg-sachkontext, abstand-pg-verfahren.
// Siehe scratchpad q/DESIGN-KAP7.md (7.2).

import type { BlockDef } from "../types";
import {
  W, cl, fm, step, tn, tp, pt, fe, numStep, formStep, ensure, givenLines, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, withRetry,
  al, gTex, diffRow, dotRows, lenRows, feIf, yesNo, pickFixed, onLineAt, distFromD2, ptText, isSquare, ptInput, sgnWord, multiFixed, singleFixed, type V3, type Content, type Opt5,
} from "./util-k12-k7b";
import { regIn, crossV, isZeroV, randV, factorOf, isCollinear, intNorm } from "./util-k12-k6";
import { makePointLine, sqrtForm, qTex, q as qn } from "./util-k12-k7";
import { div as qDiv } from "@schule/luecken/src/content/exact";

import { fig, widest, taskFig, taskFigNote, workedFig, pointLineFig, twoLinesFig, rightAt, zoomFig, viewAlong, type P3 } from "./util-k12-k7-skizze";
import type { R3dSpec } from "./util-k12-k5r3d";
import { projFromView } from "@schule/luecken/src/content/solid3proj";
import { flightFig, flightTidy, pairFig } from "./util-k12-k5r3d";

export const pg2Blocks: BlockDef[] = [];
/** Lösungsweg-Bild an einen Schritt anhängen */
function addFig<T extends { worked?: unknown[] }>(s: T, title: string, text: string, f: Parameters<typeof workedFig>[2]): T {
  s.worked = [...(s.worked ?? []), ...workedFig(title, text, f)];
  return s;
}
/** zwei Geraden g (Stützpunkt P) und h (Stützpunkt Q); lot: Lot von Q auf g mit Fußpunkt F (nur Lösungsweg) */
function parFig(P: V3, u: V3, Q: V3, v: V3, lot: boolean) {
  // Ausschnitt ohne Achsen (Blick quer zum Lot): die parallelen Geraden liegen im Bild deutlich getrennt
  if (!lot) return twoLinesFig({ p: P, u }, { q: Q, v }, { pts: [{ at: Q, label: "Q" }], zoom: true });
  const t = dotV(subV(Q, P), u) / n2V(u);
  const F = addV(P, mulV(u, t)) as P3;
  const spec = {
    // gleich lange Stücke um F bzw. Q (g blau, h orange wie im Bild der Aufgabe)
    lines: [{ p: P, u, ts: [t - 2.5 / Math.sqrt(n2V(u)), t + 2.5 / Math.sqrt(n2V(u))], label: "g", color: "g1" }, { p: Q, u: v, ts: [-2.5 / Math.sqrt(n2V(v)), 2.5 / Math.sqrt(n2V(v))], label: "h", color: "g2" }],
    points: [{ at: Q, label: "Q" }, { at: F, label: "F", color: "g3" }],
    segments: [{ from: Q, to: F, dashed: true, color: "g3", label: "d" }],
    rights: [rightAt(F, Q, u)],
  } satisfies R3dSpec;
  // Ausschnitt ohne Achsen: Q, F und das Lot liegen sonst auf wenigen Pixeln
  return zoomFig(spec) ?? fig(spec);
}
const reg = regIn(pg2Blocks);

const norm3 = (a: readonly number[]): number => Math.sqrt(a.reduce((s, x) => s + x * x, 0));
const frTex = (a: number, b: number): string => qTex(qDiv(qn(a), qn(b)));

/** Lotfuß-Parameter s von R auf P + s·u: s = (PR · u) : (u · u), zwei Zeilen */
function sRows(R: V3, P: V3, u: V3, s: number, o: { unit?: string; name?: string; par?: string } = {}): string {
  const PR = subV(R, P);
  const par = o.par ?? "s";
  const nm = o.name ?? "R";
  const dd = dotV(PR, u), n2 = n2V(u);
  return al([
    dotRows(`\\overrightarrow{P${nm}}\\cdot\\vec{u}`, PR, u).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""),
    `\\vec{u}\\cdot\\vec{u}&=${tn(n2)}`,
    `${par}&=\\frac{\\overrightarrow{P${nm}}\\cdot\\vec{u}}{\\vec{u}\\cdot\\vec{u}}=\\frac{${tn(dd)}}{${tn(n2)}}=${tn(s)}`,
  ]);
}
const sHint = (par: string, nm: string) => `Für den Lotfußpunkt F = Stützvektor + ${par}·u gilt (F − ${nm}) · u = 0. Löse nach ${par} auf.`;

function sStep(R: V3, P: V3, u: V3, s: number, o: { instr: string; par?: string; name?: string }) {
  const PR = subV(R, P);
  const dd = dotV(PR, u);
  const n2 = n2V(u);
  return withRetry(numStep({
    instr: o.instr, lead: `${o.par ?? "s"}=`, answer: s,
    mistakes: [...feIf(-s, s, "Beim Auflösen hat sich das Vorzeichen verdreht.", "Das Skalarprodukt wird durch u · u geteilt, mit dem Vorzeichen.", 2), ...feIf(dd, s, "Hier fehlt noch die Division durch u · u.", "Teile durch das Skalarprodukt u · u.", 2)],
    hint: `${o.name ?? "R"}$\\left(${R.map(tn).join("\\mid")}\\right)$ und Richtung u$\\left(${u.map(tn).join("\\mid")}\\right)$: Welche Gleichung muss der Pfeil zum Lotfußpunkt F erfüllen?`,
    expl: sHint(o.par ?? "s", o.name ?? "R"),
    worked: [
      W("Ansatz", "Der Pfeil vom Punkt zu F steht senkrecht auf u.", `\\left(\\vec{p}+s\\cdot\\vec{u}-\\vec{${(o.name ?? "R").toLowerCase()}}\\right)\\cdot\\vec{u}=0\\ \\Rightarrow\\ s\\cdot\\vec{u}\\cdot\\vec{u}=\\overrightarrow{P${o.name ?? "R"}}\\cdot\\vec{u}`),
      W("Skalarprodukte", "P ist der Stützpunkt von g.", sRows(R, P, u, s, { name: o.name, par: o.par })),
    ],
  }), `Der Nenner ist $\\vec{u}\\cdot\\vec{u}=${u.map((x) => (x < 0 ? `(${tn(x)})^2` : `${tn(x)}^2`)).join("+")}=${tn(n2)}$. Der Pfeil vom Stützpunkt von g zu ${o.name ?? "R"} ist $${texVec(PR)}$: Multipliziere ihn mit u und teile durch ${tn(n2)}.`);
}

// ===========================================================================
// 5. abstand-pg-parallele-geraden

type Mode = "par" | "ident" | "nicht";
const LAGE_OPTS = ["parallel und verschieden", "identisch, also dieselbe Gerade", "weder parallel noch identisch"];
const lageIdx = (m: Mode) => (m === "par" ? 0 : m === "ident" ? 1 : 2);

function collRows(u: V3, v: V3): { math: string; text: string } {
  const k = factorOf(u, v);
  if (k !== null) return { math: `\\vec{v}=${tn(k)}\\cdot\\vec{u}`, text: "Ein Richtungsvektor ist ein Vielfaches des anderen." };
  const parts: string[] = [];
  for (let i = 0; i < 3; i++) parts.push(u[i] !== 0 ? `\\frac{v_${i + 1}}{u_${i + 1}}=${frTex(v[i], u[i])}` : `u_${i + 1}=0,\\ v_${i + 1}=${tn(v[i])}`);
  return { math: al(parts.map((p) => `&${p}`)), text: "Die Verhältnisse der Komponenten sind nicht gleich: kein Vielfaches." };
}

function parSteps(rng: () => number, o: { mode: Mode; P: V3; u: V3; Q: V3; v: V3; s0: number; F: V3; d2: number; level: 2 | 3 }) {
  const { mode, P, u, Q, v, s0, F, d2 } = o;
  const k = factorOf(u, v);
  const onG = factorOf(u, subV(Q, P));
  const right = lageIdx(mode);
  const msgs = [
    // gewählt: parallel, aber verschieden
    mode === "ident" ? `Die Richtungsvektoren sind kollinear, aber der Stützpunkt Q von h liegt auf g (Q = P ${(onG ?? 0) < 0 ? "−" : "+"} ${Math.abs(onG ?? 0) === 1 ? "" : `${fm(Math.abs(onG ?? 0))}·`}u): Dann sind g und h identisch.` : `Die Richtungsvektoren sind nicht kollinear: v ist kein Vielfaches von u.`,
    // gewählt: identisch
    mode === "par" ? "Der Stützpunkt Q von h liegt nicht auf g: Setzt man Q in die Gleichung von g ein, passt eine Zeile nicht. Die Geraden sind parallel, aber verschieden." : `Die Richtungsvektoren sind nicht kollinear: v ist kein Vielfaches von u.`,
    // gewählt: nicht parallel
    `Die Richtungsvektoren sind kollinear (v = ${fm(k ?? 0)}·u): Die Geraden sind parallel.`,
  ];
  const i1 = u.findIndex((x) => x !== 0);
  const ratio = i1 >= 0
    ? `Ein Komponentenpaar liefert ${tn(v[i1])} : ${tn(u[i1])} = ${frTex(v[i1], u[i1])}. Prüfe, ob die anderen beiden Paare dasselbe Verhältnis haben.`
    : `Prüfe, ob v$\\left(${v.map(tn).join("\\mid")}\\right)$ ein Vielfaches von u$\\left(${u.map(tn).join("\\mid")}\\right)$ ist.`;
  const s1 = withRetry(step("Wie liegen g und h zueinander?", [pickFixed(LAGE_OPTS.map((t, i) => (i === right ? { text: t } : { text: t, message: msgs[i], why: "Zuerst prüft man die Richtungsvektoren, dann den Stützpunkt.", next: "Prüfe zuerst, ob v ein Vielfaches von u ist." })), right, 0)],
    `Ist der Richtungsvektor $\\left(${v.map(tn).join("\\mid")}\\right)$ von h ein Vielfaches des Richtungsvektors $\\left(${u.map(tn).join("\\mid")}\\right)$ von g? Liegt danach der Stützpunkt Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ von h auf g?`, LAGE_OPTS[right], [
      W("Richtungsvektoren vergleichen", collRows(u, v).text, collRows(u, v).math),
      mode === "nicht" ? W("Ergebnis", "Die Richtungsvektoren sind nicht kollinear: g und h sind nicht parallel.", "\\text{g und h sind nicht parallel}") : mode === "ident"
        ? W("Stützpunkt prüfen", "Der Stützpunkt Q von h liegt auf g: Der Pfeil PQ ist ein Vielfaches von u.", `\\overrightarrow{PQ}=${texVec(subV(Q, P))}=${tn(onG ?? 0)}\\cdot\\vec{u}`)
        : W("Stützpunkt prüfen", "Der Stützpunkt Q von h liegt nicht auf g: Der Pfeil PQ ist kein Vielfaches von u.", `\\overrightarrow{PQ}=${texVec(subV(Q, P))}\\neq r\\cdot\\vec{u}`),
    ]), ratio);
  const s2 = sStep(Q, P, u, s0, { name: "Q", instr: "Für welchen Wert von s liegt der Lotfußpunkt des Stützpunkts Q von h auf g (g: x = Stützvektor + s · u)?" });
  const form = distFromD2(d2);
  let s3;
  const QF = subV(F, Q);
  const workedD = [
    W("Pfeil QF", "Spitze minus Fuß, Komponente für Komponente.", diffRow("Q", "F", Q, F)),
    W("Länge", "Betrag des Vektors.", lenRows(`d=\\left|\\overrightarrow{QF}\\right|`, QF, "LE")),
  ];
  if (mode === "ident") {
    s3 = numStep({
      instr: "Wie groß ist der Abstand von g und h?", lead: "d=", unit: "LE", answer: 0,
      mistakes: [fe(cl(Math.sqrt(n2V(subV(Q, P)))), "Das ist der Abstand der Stützpunkte. Der Stützpunkt Q von h liegt aber auf g.", "Liegt der Lotfußpunkt von Q auf g mit Q zusammen?", 0)].filter((m) => Number.isFinite(m.value) && Math.abs(m.value * 1000 - Math.round(m.value * 1000)) < 1e-6 && m.value !== 0),
      hint: `Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ liegt auf g. Was folgt daraus für die Länge des Lots von Q auf g?`,
      expl: "Liegt Q auf g, hat es von g den Abstand …",
      worked: [W("Q = F", "Q liegt auf g, also ist der Lotfußpunkt von Q der Punkt Q selbst.", `F=Q\\ \\Rightarrow\\ d=\\left|\\overrightarrow{QF}\\right|=0\\text{ LE}`)],
    });
  } else {
    const PQ2 = n2V(subV(Q, P));
    const sw = form.kind === "int" ? [...feIf(d2, form.v, "Das ist d², die Länge zum Quadrat. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1), ...(isSquare(PQ2) ? feIf(Math.sqrt(PQ2), form.v, "Das ist der Abstand der Stützpunkte P und Q; der kleinste Abstand ist der zum Lotfußpunkt.", "Gesucht ist die Länge des Pfeils vom Punkt zum Lotfußpunkt.", 1) : [])] : [];
    s3 = withRetry(formStep({
      instr: mode === "par" ? `Wie groß ist der Abstand von g und h?${form.kind === "int" ? "" : " Gib ihn mit Wurzel an."}` : `Wie groß ist der Abstand des Punktes Q von g?${form.kind === "int" ? "" : " Gib ihn mit Wurzel an."}`,
      lead: mode === "par" ? "d=" : "d\\left(Q;g\\right)=", form, unit: "LE", mistakes: sw,
      hint: `Setze dein s in g ein: Welchen Punkt F erhältst du? Ziehe dann Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ von F ab.`,
      expl: mode === "par" ? "Der Abstand paralleler Geraden ist der Abstand eines Punktes von h zu g: Länge des Pfeils von Q zum Lotfußpunkt." : "Der Abstand von Q zu g ist die Länge des Pfeils von Q zum Lotfußpunkt F.",
      worked: workedD,
    }), `Ziehe Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ von F ab, Komponente für Komponente. Quadriere dann die drei Komponenten von QF und addiere.`);
  }
  void rng;
  addFig(s1, "Kontrolle im Bild", mode === "nicht" ? "g und h verlaufen nicht parallel; das Bild lässt sich drehen." : mode === "ident" ? "h liegt auf g (gestrichelt); das Bild lässt sich drehen." : "g und h verlaufen parallel; das Bild lässt sich drehen.", mode === "ident" ? pairFig({ p: P, u }, { q: Q, v }) : twoLinesFig({ p: P, u }, { q: Q, v }, { zoom: true }));
  if (mode !== "ident") addFig(s3, "Bild", "Das Lot von Q auf g endet im Lotfußpunkt F; seine Länge ist der gesuchte Abstand. Das Bild lässt sich drehen.", parFig(P, u, Q, v, true));
  return [s1, s2, s3];
}

function parLv1(rng: () => number) {
  const pl = makePointLine(rng, { uNorm: 3, wNorm: "int", t0: [-2, -1, 1, 2, 3] });
  const { P, u, R: Q, F, t0 } = pl;
  const v = u;
  const intro: Content[] = [givenLines([gTex("g", P, u, "s"), gTex("h", Q, v, "t")]), { t: "text", parts: ["g und h sind parallel."] }, ...taskFig(parFig(P, u, Q, v, false))];
  const s1 = sStep(Q, P, u, t0, { name: "Q", instr: "Für welchen Wert von s liegt der Lotfußpunkt des Stützpunkts Q von h auf g?" });
  const s2 = withRetry(step("Bestimme den Lotfußpunkt F von Q auf g.", [ptInput(F, { name: "F", wrongs: [{ v: onLineAt(P, u, -t0), message: "Der Parameter wird mit seinem Vorzeichen in die Gleichung von g eingesetzt.", next: "Setze s so ein, wie du es berechnet hast." }, { v: P, message: "Das ist der Stützpunkt P (s = 0).", next: "Setze den berechneten Wert für s ein." }] })], `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und u$\\left(${u.map(tn).join("\\mid")}\\right)$: Was ergibt P + s · u mit deinem Wert für s?`, `F(${F.map(fm).join(" | ")})`, [
    W("s einsetzen", "F liegt auf g.", `\\vec{f}=${texVec(P)}+${tp(t0)}\\cdot ${texVec(u)}`),
    W("Koordinaten", "Komponente für Komponente.", `F\\left(${F.map((x) => tn(x)).join("\\,|\\,")}\\right)`),
  ]), `Multipliziere $s = ${tp(t0)}$ mit u$\\left(${u.map(tn).join("\\mid")}\\right)$, das ergibt $\\left(${mulV(u, t0).map(tn).join("\\mid")}\\right)$. Addiere dann P$\\left(${P.map(tn).join("\\mid")}\\right)$.`);
  const d = Math.sqrt(pl.d2);
  ensure(Number.isInteger(d), "parallele L1");
  const QF = subV(F, Q);
  const PQ2 = n2V(subV(Q, P));
  const s3 = withRetry(numStep({
    instr: "Wie groß ist der Abstand der parallelen Geraden g und h?", lead: "d=", unit: "LE", answer: d,
    mistakes: [...feIf(Math.sqrt(PQ2), d, "Das ist der Abstand der Stützpunkte P und Q. Der kleinste Abstand ist der zum Lotfußpunkt.", "Gesucht ist die Länge des Pfeils von Q zum Lotfußpunkt F.", 1)].filter((m) => Math.abs(m.value * 1000 - Math.round(m.value * 1000)) < 1e-6),
    hint: `Q$\\left(${Q.map(tn).join("\\mid")}\\right)$: Wie lang ist der kürzeste Pfeil von Q zu g?`,
    expl: "Der Abstand paralleler Geraden ist der Abstand des Punktes Q von g: Länge des Pfeils QF.",
    worked: [W("Pfeil QF", "Spitze minus Fuß, Komponente für Komponente.", diffRow("Q", "F", Q, F)), W("Länge", "Betrag des Vektors.", lenRows("d=\\left|\\overrightarrow{QF}\\right|", QF, "LE")), ...workedFig("Bild", "Das Lot von Q auf g endet im Lotfußpunkt F; seine Länge ist der Abstand der parallelen Geraden. Das Bild lässt sich drehen.", parFig(P, u, Q, v, true))],
  }), `Ziehe Q$\\left(${Q.map(tn).join("\\mid")}\\right)$ von F ab, Komponente für Komponente. Quadriere dann die drei Komponenten von QF und addiere.`);
  return { intro, steps: [s1, s2, s3], context: "parallele1" };
}

function modePick(rng: () => number, w: [number, number, number]): Mode {
  const x = rng() * (w[0] + w[1] + w[2]);
  return x < w[0] ? "par" : x < w[0] + w[1] ? "ident" : "nicht";
}

function parLv2(rng: () => number) {
  const mode = modePick(rng, [45, 20, 35]);
  const norm = pick(rng, [3, 5, 7]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: [-2, -1, 1, 2] });
  const { P, u, R, F, t0, d2 } = pl;
  let Q: V3 = R, v: V3;
  if (mode === "nicht") {
    v = retry(() => { const x = randV(rng, -3, 3, { maxZeros: 1 }); return isZeroV(x) || isCollinear(u, x) ? null : x; });
  } else {
    const k = pick(rng, [-2, -1, 2, 3, -3]);
    v = mulV(u, k);
    if (mode === "ident") Q = F;
  }
  const s0 = t0;
  if (mode === "ident") ensure(factorOf(u, subV(Q, P)) === t0, "parallele L2 ident");
  const intro: Content[] = [givenLines([gTex("g", P, u, "s"), gTex("h", Q, v, "t")])];
  const d2use = mode === "ident" ? 0 : d2;
  return { intro, steps: parSteps(rng, { mode, P, u, Q, v, s0, F, d2: d2use, level: 2 }), context: `parallele2-${mode}` };
}

function parLv3(rng: () => number) {
  const mode3 = pick(rng, ["fast", "ident", "surd"] as const);
  const norm = pick(rng, [3, 5, 7]);
  const mode: Mode = mode3 === "fast" ? "nicht" : mode3 === "ident" ? "ident" : "par";
  const pl = makePointLine(rng, { uNorm: norm, wNorm: mode3 === "ident" ? "int" : "surd", t0: [-2, -1, 1, 2] });
  const { P, u, R, F, t0, d2 } = pl;
  if (d2 > 60) return null;
  let Q: V3 = R, v: V3;
  if (mode3 === "fast") {
    const k = pick(rng, [-2, 2, -1, 3]);
    v = mulV(u, k);
    const j = retry(() => { const x = randInt(rng, 0, 2); return u[x] !== 0 ? x : null; });
    v[j] = -v[j];
    if (isCollinear(u, v)) return null;
  } else {
    const k = pick(rng, [-3, -2, 2, 3]);
    v = mulV(u, k);
    if (mode3 === "ident") Q = F;
  }
  const intro: Content[] = [givenLines([gTex("g", P, u, "s"), gTex("h", Q, v, "t")])];
  const d2use = mode === "ident" ? 0 : d2;
  return { intro, steps: parSteps(rng, { mode, P, u, Q, v, s0: t0, F, d2: d2use, level: 3 }), context: `parallele3-${mode3}` };
}
reg("abstand-pg-parallele-geraden", parLv1, parLv2, parLv3);

// ===========================================================================
// 6. abstand-pg-dreieck

const areaTex = (g: string, h: string, unit?: string) => `A=\\frac{1}{2}\\cdot ${g}\\cdot ${h}${unit ? "" : ""}`;

function dreiLv1(rng: () => number) {
  const i = randInt(rng, 0, 2);
  const j = retry(() => { const x = randInt(rng, 0, 2); return x !== i ? x : null; });
  const g = randInt(rng, 3, 8), h = randInt(rng, 2, 6);
  if ((g * h) % 2 !== 0) return null;
  const A: V3 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
  const e = (k: number, x: number): V3 => [0, 0, 0].map((_, m) => (m === k ? x : 0)) as V3;
  const B = addV(A, e(i, g));
  const c0 = randInt(rng, 1, g - 1);
  const hs = pick(rng, [-1, 1]) * h;
  const C = addV(addV(A, e(i, c0)), e(j, hs));
  const area = (g * h) / 2;
  const AB = subV(B, A), AC = subV(C, A);
  const intro: Content[] = [givenLines([pt("A", A), pt("B", B), pt("C", C)])];
  const s1 = numStep({
    instr: "Berechne die Länge der Seite AB.", lead: "\\left|\\overrightarrow{AB}\\right|=", unit: "LE", answer: g,
    mistakes: [],
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$ und B$\\left(${B.map(tn).join("\\mid")}\\right)$: Welche Koordinaten ändern sich im Pfeil AB?`,
    expl: "AB verläuft parallel zu einer Koordinatenachse: Nur eine Koordinate ändert sich.",
    worked: [W("Pfeil AB", "Spitze minus Fuß.", diffRow("A", "B", A, B)), W("Länge", "Nur eine Komponente ist ungleich 0.", lenRows("\\left|\\overrightarrow{AB}\\right|", AB, "LE"))],
  });
  const ACl = Math.sqrt(n2V(AC));
  const s2 = numStep({
    instr: "Berechne die Höhe des Dreiecks zur Seite AB: den Abstand des Punktes C von der Geraden AB.", lead: "h=", unit: "LE", answer: h,
    mistakes: [...(isSquare(n2V(AC)) ? feIf(ACl, h, "Das ist die Länge der Seite AC, nicht der Abstand von C zur Geraden AB.", "Die Höhe steht senkrecht auf AB.", 0) : [])],
    hint: `C$\\left(${C.map(tn).join("\\mid")}\\right)$: Welche Koordinate weicht von der Geraden AB ab?`,
    expl: "AB verläuft parallel zu einer Achse. Wie weit liegt C in der Richtung senkrecht dazu von AB entfernt?",
    worked: [W("Höhe ablesen", `C und AB unterscheiden sich nur in der Koordinate x${"₁₂₃"[j]}.`, `h=\\left|${tn(C[j])}-${tp(A[j])}\\right|=${tn(h)}\\text{ LE}`)],
  });
  const s3 = numStep({
    instr: "Berechne den Flächeninhalt des Dreiecks ABC.", lead: "A_{ABC}=", unit: "FE", answer: area,
    mistakes: feIf(g * h, area, "Es fehlt der Faktor ½: Der Flächeninhalt eines Dreiecks ist die Hälfte von Grundseite mal Höhe.", "A = ½ · g · h.", 0),
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$, B$\\left(${B.map(tn).join("\\mid")}\\right)$, C$\\left(${C.map(tn).join("\\mid")}\\right)$: Welche Grundseite und Höhe gehören zu diesem Dreieck?`,
    expl: "Fläche eines Dreiecks: halbe Grundseite mal Höhe.",
    worked: [W("Flächeninhalt", "Halbe Grundseite mal Höhe.", `A_{ABC}=\\frac{1}{2}\\cdot ${tn(g)}\\text{ LE}\\cdot ${tn(h)}\\text{ LE}=${tn(area)}\\text{ FE}`)],
  });
  s3.hintRetry = `Setze die Grundseite und die Höhe in die Formel A = ½ · g · h ein. Denke an den Faktor ½ vor dem Produkt.`;
  return { intro, steps: [s1, s2, s3], context: "dreieck1" };
}

function dreiLv2(rng: () => number) {
  const norm = pick(rng, [3, 5]);
  const c = pick(rng, [2, 4]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: c === 2 ? [-1, 1, 3] : [-1, 1, 2, 3, 5] });
  const { P: A, u, R: C, F, t0, d2 } = pl;
  const AB = mulV(u, c);
  const B = addV(A, AB);
  if ([B, C].some((p) => p.some((x) => Math.abs(x) > 12))) return null;
  const tt = cl(t0 / c);
  const len = c * norm;
  const h = Math.sqrt(d2);
  const area = cl((len * h) / 2);
  const AC = subV(C, A);
  const dd = dotV(AB, AC), n2 = n2V(AB);
  ensure(Math.abs(dd / n2 - tt) < 1e-9, "dreieck L2 t");
  const intro: Content[] = [givenLines([pt("A", A), pt("B", B), pt("C", C)])];
  const s1 = numStep({
    instr: "Berechne die Länge der Seite AB.", lead: "\\left|\\overrightarrow{AB}\\right|=", unit: "LE", answer: len,
    mistakes: feIf(n2, len, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1),
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$ und B$\\left(${B.map(tn).join("\\mid")}\\right)$: Welche Komponenten hat der Pfeil AB?`,
    expl: "Länge des Pfeils AB: Wurzel aus der Summe der Quadrate seiner Komponenten.",
    worked: [W("Pfeil AB", "Spitze minus Fuß.", diffRow("A", "B", A, B)), W("Länge", "Wurzel aus der Summe der Quadrate.", lenRows("\\left|\\overrightarrow{AB}\\right|", AB, "LE"))],
  });
  const s2 = numStep({
    instr: "Für welchen Wert von t liegt der Lotfußpunkt F von C auf g (g: x = A + t · AB)?", lead: "t=", answer: tt,
    mistakes: [...feIf(t0, tt, "Hier wurde mit einem kürzeren Richtungsvektor gerechnet. In der Gleichung steht der Pfeil AB.", "Teile durch AB · AB, nicht durch die Länge von AB.", 2), ...feIf(dd, tt, "Hier fehlt noch die Division durch AB · AB.", "Teile durch das Skalarprodukt AB · AB.", 2), ...feIf(cl(dd / len), tt, "Es wurde durch die Länge von AB geteilt statt durch AB · AB.", "Im Nenner steht AB · AB, nicht |AB|.", 2)],
    hint: `C$\\left(${C.map(tn).join("\\mid")}\\right)$: Welche Gleichung muss der Pfeil von C zum Lotfußpunkt F erfüllen?`,
    expl: "Für den Lotfußpunkt F = A + t · AB gilt (F − C) · AB = 0. Löse nach t auf.",
    worked: [
      W("Ansatz", "Der Pfeil von C zu F steht senkrecht auf AB.", "t=\\frac{\\overrightarrow{AC}\\cdot\\overrightarrow{AB}}{\\overrightarrow{AB}\\cdot\\overrightarrow{AB}}"),
      W("Pfeil AC", "Spitze minus Fuß.", diffRow("A", "C", A, C)),
      W("Skalarprodukte", "Skalarprodukte ausrechnen und teilen.", al([dotRows("\\overrightarrow{AC}\\cdot\\overrightarrow{AB}", AC, AB).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), `\\overrightarrow{AB}\\cdot\\overrightarrow{AB}&=${tn(n2)}`, `t&=\\frac{${tn(dd)}}{${tn(n2)}}=${tn(tt)}`])),
    ],
  });
  const s3 = numStep({
    instr: "Berechne die Höhe des Dreiecks zur Seite AB: die Länge des Pfeils CF.", lead: "h=", unit: "LE", answer: h,
    mistakes: [...feIf(d2, h, "Das ist h², die Länge zum Quadrat. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1), ...(isSquare(n2V(AC)) ? feIf(Math.sqrt(n2V(AC)), h, "Das ist die Länge der Seite AC, nicht die Höhe.", "Die Höhe steht senkrecht auf AB.", 1) : [])],
    hint: `C$\\left(${C.map(tn).join("\\mid")}\\right)$: Wie lang ist der Pfeil von C zum Lotfußpunkt F?`,
    expl: "Die Höhe ist die Länge des Pfeils von C zum Lotfußpunkt F.",
    worked: [W("Lotfußpunkt", "F = A + t · AB.", `F=${texVec(A)}+${tp(tt)}\\cdot ${texVec(AB)}=${texVec(F)}`), W("Pfeil CF", "Spitze minus Fuß.", diffRow("C", "F", C, F)), W("Länge", "Wurzel aus der Summe der Quadrate.", lenRows("h=\\left|\\overrightarrow{CF}\\right|", subV(F, C), "LE"))],
  });
  const s4 = numStep({
    instr: "Berechne den Flächeninhalt des Dreiecks ABC.", lead: "A_{ABC}=", unit: "FE", answer: area,
    mistakes: feIf(cl(len * h), area, "Es fehlt der Faktor ½: Der Flächeninhalt eines Dreiecks ist die Hälfte von Grundseite mal Höhe.", "A = ½ · g · h.", 0),
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$, B$\\left(${B.map(tn).join("\\mid")}\\right)$, C$\\left(${C.map(tn).join("\\mid")}\\right)$: Welche Grundseite und Höhe gehören zu diesem Dreieck?`,
    expl: "Fläche eines Dreiecks: halbe Grundseite mal Höhe.",
    worked: [W("Flächeninhalt", "Halbe Grundseite mal Höhe.", `A_{ABC}=\\frac{1}{2}\\cdot ${tn(len)}\\text{ LE}\\cdot ${tn(h)}\\text{ LE}=${tn(area)}\\text{ FE}`)],
  });
  s1.hintRetry = `Der Pfeil AB ist B − A = $\\left(${AB.map(tn).join("\\mid")}\\right)$. Quadriere diese drei Zahlen und addiere sie.`;
  s2.hintRetry = `Der Nenner ist AB · AB = ${tn(n2)}. Teile AC · AB durch ${tn(n2)}.`;
  s3.hintRetry = `Setze dein t in F = A + t · AB ein. Ziehe dann C$\\left(${C.map(tn).join("\\mid")}\\right)$ von F ab.`;
  s4.hintRetry = `Setze die Grundseite AB und die Höhe in A = ½ · g · h ein. Denke an den Faktor ½ vor dem Produkt.`;
  return { intro, steps: [s1, s2, s3, s4], context: `dreieck2-${c}` };
}

/** Trapez V0 V1 V2 V3 mit V0V1 ∥ V3V2 (gleiche Richtung, V0V1 = k·u lang, V3V2 = u kurz); Namen A, B, C, D = V_s … V_s+3 mit s ∈ {0, 1} */
/**
 * Startansicht für ein Vieleck im Raum (z. B. schlankes Trapez): Blick schräg von vorn auf die Fläche (nicht von der Kante),
 * die Höhe hv kaum verkürzt, und so, dass die Figur das breite Bildfeld (etwa 1,6 : 1) möglichst gut ausnutzt.
 */
function trapView(poly: readonly V3[], n: readonly number[], hv: readonly number[]): { az: number; el: number } {
  let best = viewAlong([n[0], n[1], n[2] + 0.25]), bs = -Infinity;
  const hl = Math.sqrt(n2V(hv as V3)) || 1;
  for (let el = 10; el <= 75; el += 5) for (let az = 0; az < 360; az += 5) {
    const pr = projFromView({ az, el });
    const d = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (Math.abs(d(pr.V, n)) < 0.6) continue;
    if (Math.hypot(d(pr.R, hv), d(pr.U, hv)) / hl < 0.75) continue;
    const q = poly.map((p) => [d(pr.R, p), d(pr.U, p)]);
    let ar = 0;
    for (let i = 0; i < q.length; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length]; ar += x1 * y2 - x2 * y1; }
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    const sc = Math.abs(ar) / 2 / Math.max(bw / 1.6, bh) ** 2 - Math.abs(el - 30) / 2000;
    if (sc > bs) { bs = sc; best = { az, el }; }
  }
  return best;
}
function dreiLv3(rng: () => number) {
  const norm = pick(rng, [3, 3, 5]);
  const k = pick(rng, [3, 3, 5]);
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "surd", t0: [-1, 1, 2, 3] });
  const { P: V0, u, R: V3p, d2 } = pl;
  if (d2 > 30) return null;
  const V = [V0, addV(V0, mulV(u, k)), addV(V3p, u), V3p];
  if (V.some((p) => p.some((x) => Math.abs(x) > 12))) return null;
  const s = pick(rng, [0, 1]);
  const [A, B, C, D] = [V[s], V[(s + 1) % 4], V[(s + 2) % 4], V[(s + 3) % 4]];
  // s = 0: AB ∥ DC, lange Seite AB, Höhenpunkt D, Richtung DC.  s = 1: AD ∥ BC, lange Seite AD, Höhenpunkt B, Richtung BC.
  const hp = s === 0 ? D : B, hpName = s === 0 ? "D" : "B";
  const dirName = s === 0 ? "DC" : "BC";
  const longName = s === 0 ? "AB" : "AD";
  const dirVec = s === 0 ? subV(C, D) : subV(C, B);
  const longVec = s === 0 ? subV(B, A) : subV(D, A);
  const kk = factorOf(dirVec, longVec);
  ensure(kk !== null && Math.abs(kk) === k, "trapez parallel");
  const dd = dotV(subV(hp, A), dirVec), nd = n2V(dirVec);
  const tF = cl(dd / nd);
  ensure(Number.isInteger(tF), "trapez t");
  if (tF === 0) return null;
  const Fp = addV(A, mulV(dirVec, tF));
  const w = subV(hp, Fp);
  ensure(dotV(w, dirVec) === 0 && n2V(w) === d2, "trapez Lot");
  const hh = sqrtForm(d2);
  const lenShort = norm, lenLong = k * norm;
  const sumHalf = ((lenLong + lenShort) / 2) * hh.a;
  ensure(hh.c === 1, "trapez Höhe");
  const pairText = s === 0 ? "AB ∥ DC" : "AD ∥ BC";
  const intro: Content[] = [{ t: "text", parts: ["Das Viereck ABCD ist ein Trapez: Zwei gegenüberliegende Seiten sind parallel und gleich gerichtet."] }, givenLines([pt("A", A), pt("B", B), pt("C", C), pt("D", D)])];
  const AB = subV(B, A), DC = subV(C, D), AD = subV(D, A), BC = subV(C, B);
  const optsAll = ["AB ∥ DC", "AD ∥ BC", "AC ∥ BD"];
  const msgOf = (t: string): string => t === "AC ∥ BD" ? "AC und BD sind die Diagonalen des Vierecks, keine gegenüberliegenden Seiten."
    : t === "AB ∥ DC" ? "Der Pfeil AB ist kein Vielfaches von DC: Diese Seiten sind nicht parallel." : "Der Pfeil AD ist kein Vielfaches von BC: Diese Seiten sind nicht parallel.";
  const sOpts = optsAll.map((t) => (t === pairText ? { text: t } : { text: t, message: msgOf(t), why: "Parallele Seiten haben kollineare Richtungsvektoren.", next: "Vergleiche die Pfeile der gegenüberliegenden Seiten.", short: msgOf(t) }));
  const idx = optsAll.indexOf(pairText);
  const s1 = step("Welche beiden Seiten des Trapezes sind parallel?", [pickFixed(sOpts, idx, 0)], `A$\\left(${A.map(tn).join("\\mid")}\\right)$, B$\\left(${B.map(tn).join("\\mid")}\\right)$, C$\\left(${C.map(tn).join("\\mid")}\\right)$, D$\\left(${D.map(tn).join("\\mid")}\\right)$: Bei welchem Paar gegenüberliegender Seiten ist ein Pfeil ein Vielfaches des anderen?`, pairText, [
    W("Pfeile vergleichen", "Bei den parallelen Seiten ist ein Pfeil ein Vielfaches des anderen.", s === 0
      ? `\\overrightarrow{AB}=${texVec(AB)}=${tn(kk!)}\\cdot ${texVec(DC)}=${tn(kk!)}\\cdot\\overrightarrow{DC}`
      : `\\overrightarrow{AD}=${texVec(AD)}=${tn(kk!)}\\cdot ${texVec(BC)}=${tn(kk!)}\\cdot\\overrightarrow{BC}`),
  ]);
  const tStep = numStep({
    instr: `Die Höhe des Trapezes ist der Abstand des Punktes ${hpName} von der Geraden ${longName}. Für welchen Wert von t liegt der Lotfußpunkt F von ${hpName} auf g (g: x = A + t · ${dirName})?`, lead: "t=", answer: tF,
    mistakes: [...feIf(-tF, tF, "Beim Auflösen hat sich das Vorzeichen verdreht.", `Das Skalarprodukt wird durch ${dirName} · ${dirName} geteilt, mit dem Vorzeichen.`, 1), ...feIf(dd, tF, `Hier fehlt noch die Division durch ${dirName} · ${dirName}.`, `Teile durch das Skalarprodukt ${dirName} · ${dirName}.`, 1)],
    hint: `${hpName}$\\left(${hp.map(tn).join("\\mid")}\\right)$: Welche Gleichung muss der Pfeil zum Lotfußpunkt F auf ${dirName} erfüllen?`,
    expl: `Für den Lotfußpunkt F = A + t · ${dirName} gilt (F − ${hpName}) · ${dirName} = 0. Löse nach t auf.`,
    worked: [
      W("Ansatz", `Der Pfeil von ${hpName} zu F steht senkrecht auf ${dirName}.`, `t=\\frac{\\overrightarrow{A${hpName}}\\cdot\\overrightarrow{${dirName}}}{\\overrightarrow{${dirName}}\\cdot\\overrightarrow{${dirName}}}`),
      W("Skalarprodukte", "Skalarprodukte ausrechnen und teilen.", al([dotRows(`\\overrightarrow{A${hpName}}\\cdot\\overrightarrow{${dirName}}`, subV(hp, A), dirVec).replace(/\\begin\\{aligned\\}|\\end\\{aligned\\}/g, ""), `\\overrightarrow{${dirName}}\\cdot\\overrightarrow{${dirName}}&=${tn(nd)}`, `t&=\\frac{${tn(dd)}}{${tn(nd)}}=${tn(tF)}`])),
    ],
  });
  const hForm = hh.b === 1 ? { kind: "int" as const, v: hh.a } : { kind: "root" as const, a: hh.a, b: hh.b };
  const hw = formStep({
    instr: `Berechne die Höhe h des Trapezes: die Länge des Pfeils von ${hpName} zu F.${hh.b === 1 ? "" : " Gib sie mit Wurzel an."}`, lead: "h=", form: hForm, unit: "LE",
    hint: `${hpName}$\\left(${hp.map(tn).join("\\mid")}\\right)$: Wie lang ist der Pfeil zum Lotfußpunkt F?`,
    expl: `Die Höhe ist die Länge des Pfeils von ${hpName} zum Lotfußpunkt F.`,
    worked: [
      W("Lotfußpunkt", `F = A + t · ${dirName}.`, `F=${texVec(A)}+${tp(tF)}\\cdot ${texVec(dirVec)}=${texVec(Fp)}`),
      W(`Pfeil ${hpName}F`, "Spitze minus Fuß.", diffRow(hpName, "F", hp, Fp)),
      W("Länge", "Wurzel aus der Summe der Quadrate.", lenRows(`h=\\left|\\overrightarrow{${hpName}F}\\right|`, subV(Fp, hp), "LE")),
    ],
  });
  const aForm = hh.b === 1 ? { kind: "int" as const, v: sumHalf } : { kind: "root" as const, a: sumHalf, b: hh.b };
  const hTex = hh.b === 1 ? tn(hh.a) : `${hh.a === 1 ? "" : tn(hh.a)}\\sqrt{${tn(hh.b)}}`;
  const s4 = formStep({
    instr: `Berechne den Flächeninhalt des Trapezes: Mittelwert der parallelen Seiten mal Höhe.${hh.b === 1 ? "" : " Gib ihn mit Wurzel an."}`, lead: "A_{ABCD}=", form: aForm, unit: "FE",
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$, B$\\left(${B.map(tn).join("\\mid")}\\right)$, C$\\left(${C.map(tn).join("\\mid")}\\right)$, D$\\left(${D.map(tn).join("\\mid")}\\right)$: Wie lang sind die beiden parallelen Seiten?`,
    expl: "A = ½ · (a + c) · h, wobei a und c die Längen der parallelen Seiten sind.",
    worked: [
      W("Längen der parallelen Seiten", "Betrag der beiden parallelen Pfeile.", al([`a&=\\left|${s === 0 ? "\\overrightarrow{AB}" : "\\overrightarrow{AD}"}\\right|=${tn(lenLong)}\\text{ LE}`, `c&=\\left|${s === 0 ? "\\overrightarrow{DC}" : "\\overrightarrow{BC}"}\\right|=${tn(lenShort)}\\text{ LE}`])),
      W("Flächeninhalt", "Halbe Summe der parallelen Seiten mal Höhe.", `A=\\frac{a+c}{2}\\cdot h=\\frac{${tn(lenLong)}\\text{ LE}+${tn(lenShort)}\\text{ LE}}{2}\\cdot ${hTex}\\text{ LE}=${hh.b === 1 ? tn(sumHalf) : `${tn(sumHalf)}\\sqrt{${tn(hh.b)}}`}\\text{ FE}`),
    ],
  });
  // Bild nur im Lösungsweg: Die Form zeigt, welche Seiten parallel sind
  // Ausschnitt ohne Achsen, Blick fast senkrecht auf das Trapez: breit, Höhe h kaum verkürzt
  // rechter Winkel bei F auf der Seite zur Trapezmitte (der Name F steht außen, vom Bild weg)
  const ctr = [0, 1, 2].map((i) => (A[i] + B[i] + C[i] + D[i]) / 4);
  const inward = dotV(subV(ctr as V3, Fp), dirVec) >= 0 ? dirVec : mulV(dirVec, -1);
  const trap = (withH: boolean) => { const spec: R3dSpec = {
    planes: [{ points: [A, B, C, D], color: "accent" }],
    // fällt F mit einer Ecke zusammen, steht dort „D = F“
    points: (([["A", A], ["B", B], ["C", C], ["D", D]] as [string, V3][]).map(([nm, X]) => (withH && X.every((x, i) => x === Fp[i]) ? { at: X, label: `${nm} = F`, color: "g3" as const } : { at: X, label: nm })) as NonNullable<R3dSpec["points"]>).concat(withH && ![A, B, C, D].some((X) => X.every((x, i) => x === Fp[i])) ? [{ at: Fp, label: "F", color: "g3" as const, labelDir: subV(Fp, hp) }] : []),
    ...(withH ? { segments: [{ from: hp, to: Fp, dashed: true, color: "g3" as const, label: "h" }, ...(A.every((x, i) => x === Fp[i]) || (tF / kk! > 0 && tF / kk! < 1) ? [] : [{ from: A, to: Fp, dashed: true, color: "muted" as const }])], rights: [{ ...rightAt(Fp, hp, inward), r: Math.round(Math.sqrt(n2V(subV(Fp, hp))) * 30) / 100 }] } : {}),
  };
    const nT = crossV(subV(B, A), subV(D, A)), nl = Math.sqrt(n2V(nT)) || 1;
    const up = nT[2] < 0 ? -1 : 1;
    return zoomFig(spec, trapView([A, B, C, D], [(up * nT[0]) / nl, (up * nT[1]) / nl, (up * nT[2]) / nl], subV(Fp, hp))) ?? zoomFig(spec, viewAlong([(up * nT[0]) / nl, (up * nT[1]) / nl, (up * nT[2]) / nl + 0.25])) ?? widest(fig(spec), [A, B, C, D]);
  };
  tStep.hintRetry = `Der Nenner ist ${dirName} · ${dirName} = ${tn(nd)}. Teile A${hpName} · ${dirName} durch ${tn(nd)}.`;
  hw.hintRetry = `Setze dein t in F = A + t · ${dirName} ein. Bilde dann den Pfeil von ${hpName} zu F.`;
  s4.hintRetry = `Setze die parallelen Seiten und die Höhe in A = ½ · (a + c) · h ein. Addiere a und c zuerst.`;
  addFig(s1, "Kontrolle im Bild", `Das Trapez ABCD im Raum: ${pairText.replace("∥", "und")} sind parallel. Das Bild lässt sich drehen.`, trap(false));
  addFig(hw, "Bild", `Die Höhe ist das Lot von ${hpName} auf die Gerade ${longName} mit dem Lotfußpunkt F. Das Bild lässt sich drehen.`, trap(true));
  return { intro, steps: [s1, tStep, hw, s4], context: `dreieck3-${s}-${k}` };
}
reg("abstand-pg-dreieck", dreiLv1, dreiLv2, dreiLv3);
void crossV; void intNorm; void sgnWord; void areaTex;

// ===========================================================================
// 7. abstand-pg-sachkontext

interface SK { intro: (A: V3, B: V3, R: V3) => string; ob: string; obD: string; item: string }
const SK_B: SK[] = [
  { intro: (A, B, R) => `Eine Seilbahn führt geradlinig von der Talstation ${ptText("A", A)} zur Bergstation ${ptText("B", B)}. Im Punkt ${ptText("R", R)} steht die Spitze eines Funkmastes.`, ob: "Funkmast", obD: "dem Funkmast", item: "die Seilbahn" },
  { intro: (A, B, R) => `Ein Förderband läuft geradlinig von ${ptText("A", A)} nach ${ptText("B", B)}. Im Punkt ${ptText("R", R)} hängt eine Lampe.`, ob: "Lampe", obD: "der Lampe", item: "das Förderband" },
  { intro: (A, B, R) => `Eine Rohrleitung verläuft geradlinig von ${ptText("A", A)} nach ${ptText("B", B)}. Im Punkt ${ptText("R", R)} liegt ein Messpunkt.`, ob: "Messpunkt", obD: "dem Messpunkt", item: "die Rohrleitung" },
];
const MAXS = 120;
function shiftOk(ps: readonly V3[]): boolean {
  return ps.every((p) => p[0] >= 0 && p[1] >= 0 && p[2] >= 4 && p.every((x) => x <= MAXS));
}
function sachLv1(rng: () => number) {
  const ctx = pick(rng, SK_B);
  const norm = pick(rng, [3, 5, 7]);
  const c = pick(rng, [2, 4, 5]);
  const t0s = c === 2 ? [1] : c === 4 ? [1, 2, 3] : [1, 2, 3, 4];
  const pl = makePointLine(rng, { uNorm: norm, wNorm: "int", t0: t0s });
  const off: V3 = [randInt(rng, 2, 10), randInt(rng, 2, 10), randInt(rng, 14, 30)];
  const A = addV(pl.P, off), u = pl.u, R = addV(pl.R, off), F = addV(pl.F, off);
  const AB = mulV(u, c), B = addV(A, AB);
  if (!shiftOk([A, B, R, F])) return null;
  if (ctx.ob === "Lampe" && Math.abs(AB[2]) * 3 > Math.sqrt(n2V(AB))) return null;
  const tt = cl(pl.t0 / c), d = Math.sqrt(pl.d2);
  const AR = subV(R, A), dd = dotV(AB, AR), n2 = n2V(AB);
  ensure(Math.abs(dd / n2 - tt) < 1e-9, "sach L1");
  const pts0 = [{ at: A, label: "A" }, { at: B, label: "B" }, { at: R, label: "R" }];
  const intro: Content[] = [{ t: "text", parts: [ctx.intro(A, B, R) + " Koordinaten in m."] }, ...taskFigNote(flightTidy(pts0, [{ from: A, to: B, color: "coral" }], ""), "Skizze, Höhen nicht maßstäblich; die graue Fläche ist der Boden.")];
  const s1 = numStep({
    instr: "Für welchen Wert von t ist F = A + t · AB der Punkt der Geraden AB, der R am nächsten liegt?", lead: "t=", answer: tt,
    mistakes: [...feIf(dd, tt, "Hier fehlt noch die Division durch AB · AB.", "Teile durch das Skalarprodukt AB · AB.", 2,
      "Der Faktor vor t ist AB·AB; ohne Division bleibt AR·AB stehen.", `Richtig: t = ${tt}.`, "Division durch AB·AB", "t = (AR·AB) : (AB·AB)."), ...feIf(-tt, tt, "Beim Auflösen hat sich das Vorzeichen verdreht.", "Das Skalarprodukt wird durch AB · AB geteilt, mit dem Vorzeichen.", 2,
      "Beim Umstellen von AR·AB + t·(AB·AB) = 0 kippt das Vorzeichen.", `Richtig: t = ${tt}.`, "Vorzeichen beim Umstellen", "t = (AR·AB) : (AB·AB).")],
    hint: `A$\\left(${A.map(tn).join("\\mid")}\\right)$ und R$\\left(${R.map(tn).join("\\mid")}\\right)$: Welche Gleichung muss der Pfeil von R zum nächsten Punkt F erfüllen?`,
    expl: "Der nächste Punkt ist der Lotfußpunkt F = A + t · AB: Es gilt (R − F) · AB = 0.",
    worked: [
      W("Pfeil AB", "Spitze minus Fuß (in m).", diffRow("A", "B", A, B, "m")),
      W("Pfeil AR", "Spitze minus Fuß (in m).", diffRow("A", "R", A, R, "m")),
      W("Skalarprodukte", "t = (AR · AB) : (AB · AB); die Einheit m² kürzt sich.", al([dotRows("\\overrightarrow{AR}\\cdot\\overrightarrow{AB}", AR, AB, { unitA: "m", unitB: "m", unitOut: "m²" }).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), `\\overrightarrow{AB}\\cdot\\overrightarrow{AB}&=${tn(n2)}\\,\\text{m}^{2}`, `t&=\\frac{${tn(dd)}\\,\\text{m}^{2}}{${tn(n2)}\\,\\text{m}^{2}}=${tn(tt)}`])),
    ],
  });
  const RF = subV(F, R);
  const s2 = numStep({
    instr: `Wie groß ist der kleinste Abstand zwischen ${ctx.item === "die Seilbahn" ? "der Seilbahn" : ctx.item === "das Förderband" ? "dem Förderband" : "der Rohrleitung"} und ${ctx.obD}?`, lead: "d=", unit: "m", answer: d,
    mistakes: [...feIf(pl.d2, d, "Das ist d², die Länge zum Quadrat in m². Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
      "d² ist das Quadrat des Abstands; erst die Wurzel liefert die Länge in m.", `Richtig: d = ${fm(d)} m.`, "Wurzel vergessen", "d = √(RF₁²+RF₂²+RF₃²)."), ...feIf(RF.reduce((s, x) => s + Math.abs(x), 0), d, "Die Beträge der Komponenten dürfen nicht einfach addiert werden: erst quadrieren, addieren, dann die Wurzel.", "Betrag = Wurzel aus der Summe der Quadrate.", 1,
      "Der Betrag ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: d = ${fm(d)} m.`, "Summe der Beträge", "d = √(RF₁²+RF₂²+RF₃²).")],
    hint: `Setze dein t in F = A + t · AB ein und ziehe R$\\left(${R.map(tn).join("\\mid")}\\right)$ von F ab. Welche Komponenten hat RF?`,
    expl: "Der kleinste Abstand ist die Länge des Pfeils von R zum Lotfußpunkt F.",
    worked: [
      W("Lotfußpunkt", "F = A + t · AB (in m).", `F=${texVec(A, { unit: "m" })}+${tn(tt)}\\cdot ${texVec(AB, { unit: "m" })}=${texVec(F, { unit: "m" })}`),
      W("Pfeil RF", "Spitze minus Fuß (in m).", diffRow("R", "F", R, F, "m")),
      W("Länge", "Betrag des Vektors.", lenRows("d=\\left|\\overrightarrow{RF}\\right|", RF, "m")),
      ...workedFig("Bild", "Ausschnitt ohne Achsen, maßstäblich: F ist der Punkt der Strecke AB, der R am nächsten liegt; das Lot RF ist der kleinste Abstand d. Das Bild lässt sich drehen.", pointLineFig(R, { p: A, u: AB }, { gName: "", foot: "F", dist: "d", pts: [{ at: A, label: "A" }, { at: B, label: "B" }], ts: [0, 1], zoom: true }) ?? (flightFig([...pts0, { at: F, label: "F", hot: true }], [{ from: A, to: F, color: "coral" }, { from: F, to: B, color: "coral" }, { from: R, to: F, dashed: true, color: "g3", label: "d" }]) ?? flightFig([...pts0, { at: F, label: "F", hot: true }], [{ from: A, to: F, color: "coral" }, { from: F, to: B, color: "coral" }, { from: R, to: F, dashed: true, color: "g3" }]))),
    ],
  });
  s1.hintRetry = `Der Nenner ist AB · AB = ${tn(n2)} m². Teile AR · AB durch ${tn(n2)}.`;
  s2.hintRetry = `Setze dein t in F = A + t · AB ein. Bilde dann RF = F − R.`;
  return { intro, steps: [s1, s2], context: `sach1-${ctx.ob}` };
}

interface Fly { text: (P: V3, v: V3, R: V3) => string; what: string; thing: string; goesTo: string; hereAt: string; gen: string }
const FLYS: Fly[] = [
  { text: (P, v, R) => `Eine Drohne startet in ${ptText("P", P)} und fliegt mit der Geschwindigkeit v = ${vecT(v)} m/s geradlinig. In ${ptText("R", R)} steht die Spitze eines Funkmastes.`, what: "die Drohne", thing: "dem Funkmast", goesTo: "der Drohne", hereAt: "Die Drohne", gen: "der Drohne" },
  { text: (P, v, R) => `Ein Ballon steigt in ${ptText("P", P)} auf und treibt mit der Geschwindigkeit v = ${vecT(v)} m/s geradlinig. In ${ptText("R", R)} steht die Spitze eines Sendemastes.`, what: "der Ballon", thing: "dem Sendemast", goesTo: "dem Ballon", hereAt: "Der Ballon", gen: "des Ballons" },
  { text: (P, v, R) => `Ein Tauchroboter startet in ${ptText("P", P)} und fährt mit der Geschwindigkeit v = ${vecT(v)} m/s geradlinig. In ${ptText("R", R)} hängt ein Messgerät (x₃ ist die Höhe über dem Meeresboden).`, what: "der Tauchroboter", thing: "dem Messgerät", goesTo: "dem Tauchroboter", hereAt: "Der Tauchroboter", gen: "des Tauchroboters" },
];
const vecT = (v: readonly number[]) => `(${v.map(fm).join(" | ")})ᵀ`;

function flyData(rng: () => number, o: { surd: boolean; tMax: number }) {
  const norm = pick(rng, o.surd ? [3, 5, 7] : [3, 5, 7]);
  const pl = retry(() => {
    const x = makePointLine(rng, { uNorm: norm, wNorm: o.surd ? "surd" : "int", t0: [2, 3, 4, 5, 6, 7].filter((t) => t <= o.tMax), maxCoord: 60, wMax: 6 });
    return x;
  });
  const off: V3 = [randInt(rng, 5, 25), randInt(rng, 5, 25), randInt(rng, 20, 45)];
  const P = addV(pl.P, off), R = addV(pl.R, off), F = addV(pl.F, off);
  if (!shiftOk([P, R, F])) return null;
  return { pl, P, R, F, v: pl.u, norm };
}

/** Sachskizze Bewegung: Start P mit Bahn (10 s, Pfeil) und Punkt R; solved: nächster Punkt F und Strecke RF */
function flyFig(P: V3, v: V3, R: V3, fl: Fly, F: V3 | null) {
  const ground = fl.what === "der Tauchroboter" ? "Meeresboden" : "Boden";
  const pts = [{ at: P, label: "P" }, { at: R, label: "R" }, ...(F ? [{ at: F, label: "F", hot: true }] : [])];
  // Bahn am Punkt F teilen (kein Punkt mitten auf einer Strecke)
  const end = addV(P, mulV(v, 10));
  // Lösungsweg: Ausschnitt ohne Achsen (maßstäblich) um P, F und R – im Sachbild mit Achsen läge das Lot auf wenigen Pixeln
  if (F) { const z = pointLineFig(R, { p: P, u: v }, { gName: "", foot: "F", dist: "d", pts: [{ at: P, label: "P" }], zoom: true }); if (z) return z; }
  const path = F ? [{ from: P, to: F, color: "coral" as const }, { from: F, to: end, arrow: true, color: "coral" as const }] : [{ from: P, to: end, arrow: true, color: "coral" as const }];
  return flightFig(pts, [...path, ...(F ? [{ from: R, to: F, dashed: true, color: "g3" as const, label: "d" }] : [])], ground)
    ?? (F ? flightFig(pts, [...path, { from: R, to: F, dashed: true, color: "g3" as const }], ground) : flightFig(pts, path, ""));
}
function sachLv2(rng: () => number) {
  const fl = pick(rng, FLYS);
  const dta = flyData(rng, { surd: false, tMax: 7 });
  if (!dta) return null;
  const { pl, P, R, F, v, norm } = dta;
  const t0 = pl.t0, d = Math.sqrt(pl.d2);
  const PR = subV(R, P);
  const dd = dotV(PR, v), n2 = n2V(v);
  const intro: Content[] = [{ t: "text", parts: [fl.text(P, v, R) + " Koordinaten in m, die Zeit t in s."] }, ...taskFig(flyFig(P, v, R, fl, null))];
  const s1 = numStep({
    instr: `Wie groß ist die Geschwindigkeit ${fl.gen}?`, lead: "\\left|\\vec{v}\\right|=", unit: "m/s", answer: norm,
    mistakes: feIf(n2, norm, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
      "Die Geschwindigkeit ist der Betrag des Vektors: erst die Wurzel aus der Quadratsumme.", `Richtig: |v| = ${norm} m/s.`, "Wurzel vergessen", "|v| = √(v₁²+v₂²+v₃²)."),
    hint: `v$\\left(${v.map(tn).join("\\mid")}\\right)$: Wie lang ist dieser Geschwindigkeitsvektor?`,
    expl: "Die Geschwindigkeit ist der Betrag des Vektors v.",
    worked: [W("Betrag", "Wurzel aus der Summe der Quadrate; Einheit m/s.", lenRows("\\left|\\vec{v}\\right|", v, "m/s"))],
  });
  const s2 = numStep({
    instr: `Zu welchem Zeitpunkt ist ${fl.what} ${fl.thing} am nächsten?`, lead: "t_0=", unit: "s", answer: t0,
    mistakes: [...feIf(dd, t0, "Hier fehlt noch die Division durch v · v.", "Teile durch das Skalarprodukt v · v.", 2,
      "Der Nenner ist v·v = |v|², nicht 1.", `Richtig: t₀ = ${t0} s.`, "Division durch v·v", "t₀ = (PR·v) : (v·v)."), ...feIf(cl(dd / norm), t0, "Es wurde durch den Betrag von v geteilt statt durch v · v.", "Im Nenner steht v · v = |v|².", 2,
      "Im Nenner steht v·v = |v|², nicht |v|.", `Richtig: t₀ = ${t0} s.`, "|v| statt v·v", "t₀ = (PR·v) : (v·v).")],
    hint: `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welche Gleichung legt den Zeitpunkt t₀ fest?`,
    expl: "Der kleinste Abstand liegt im Lotfußpunkt F = P + t · v: Es gilt (R − F) · v = 0.",
    worked: [
      W("Pfeil PR", "Spitze minus Fuß (in m).", diffRow("P", "R", P, R, "m")),
      W("Ansatz", "t = (PR · v) : (v · v).", `t_0=\\frac{\\overrightarrow{PR}\\cdot\\vec{v}}{\\vec{v}\\cdot\\vec{v}}`),
      W("Skalarprodukte", "Einheiten: m · m/s = m²/s und m²/s² ergeben s.", al([dotRows("\\overrightarrow{PR}\\cdot\\vec{v}", PR, v, { unitA: "m", unitB: "m/s", unitOut: "m²/s" }).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), `\\vec{v}\\cdot\\vec{v}&=${tn(n2)}\\,\\text{m}^{2}/\\text{s}^{2}`, `t_0&=\\frac{${tn(dd)}\\,\\text{m}^{2}/\\text{s}}{${tn(n2)}\\,\\text{m}^{2}/\\text{s}^{2}}=${tn(t0)}\\,\\text{s}`])),
    ],
  });
  const RF = subV(F, R);
  const s3 = numStep({
    instr: `Wie groß ist der kleinste Abstand zwischen ${fl.goesTo} und ${fl.thing}?`, lead: "d=", unit: "m", answer: d,
    mistakes: [...feIf(pl.d2, d, "Das ist d², die Länge zum Quadrat in m². Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
      "d² ist das Quadrat des Abstands; erst die Wurzel liefert die Länge in m.", `Richtig: d = ${fm(d)} m.`, "Wurzel vergessen", "d = √(RF₁²+RF₂²+RF₃²).")],
    hint: `R$\\left(${R.map(tn).join("\\mid")}\\right)$: Wie lang ist der Pfeil zum Lotfußpunkt F in Metern?`,
    expl: "Der kleinste Abstand ist die Länge des Pfeils von R zum Lotfußpunkt F.",
    worked: [
      W("Lotfußpunkt", "F = P + t₀ · v (in m).", `F=${texVec(P, { unit: "m" })}+${tn(t0)}\\,\\text{s}\\cdot ${texVec(v, { unit: "m/s" })}=${texVec(F, { unit: "m" })}`),
      W("Pfeil RF", "Spitze minus Fuß (in m).", diffRow("R", "F", R, F, "m")),
      W("Länge", "Betrag des Vektors.", lenRows("d=\\left|\\overrightarrow{RF}\\right|", RF, "m")),
      ...workedFig("Bild", "Ausschnitt ohne Achsen: Im Punkt F ist die Bahn R am nächsten; das Lot RF ist der kleinste Abstand d. Das Bild lässt sich drehen.", flyFig(P, v, R, fl, F)),
    ],
  });
  const iMax = [0, 1, 2].reduce((best, i) => (Math.abs(v[i]) > Math.abs(v[best]) ? i : best), 0);
  s1.hintRetry = `Die Komponente ${tn(v[iMax])} ergibt das Quadrat ${tn(v[iMax] * v[iMax])}. Quadriere auch die beiden anderen Komponenten und addiere.`;
  s2.hintRetry = `Der Nenner ist v · v = ${tn(n2)} m²/s². Teile PR · v durch ${tn(n2)}.`;
  s3.hintRetry = `Setze deinen Wert für t₀ in F = P + t₀ · v ein. Bilde dann RF = F − R.`;
  return { intro, steps: [s1, s2, s3], context: `sach2-${fl.what}` };
}

function sachLv3(rng: () => number) {
  const fl = pick(rng, FLYS);
  const dta = flyData(rng, { surd: true, tMax: 6 });
  if (!dta) return null;
  const { pl, P, R, F, v } = dta;
  if (pl.d2 > 90 || pl.d2 < 18) return null;
  const t0 = pl.t0;
  const PR = subV(R, P);
  const dd = dotV(PR, v), n2 = n2V(v);
  const form = distFromD2(pl.d2);
  const keep = coin(rng);
  const sSafe = retry(() => { const x = randInt(rng, 3, 10); return keep ? (x * x <= pl.d2 - 4 ? x : null) : (x * x >= pl.d2 + 4 ? x : null); });
  const intro2: Content[] = [{ t: "text", parts: [fl.text(P, v, R) + ` Koordinaten in m, die Zeit t in s. Der Sicherheitsabstand beträgt ${sSafe} m.`] }, ...taskFig(flyFig(P, v, R, fl, null))];
  const s1 = numStep({
    instr: `Zu welchem Zeitpunkt ist ${fl.what} ${fl.thing} am nächsten?`, lead: "t_0=", unit: "s", answer: t0,
    mistakes: [...feIf(dd, t0, "Hier fehlt noch die Division durch v · v.", "Teile durch das Skalarprodukt v · v.", 2,
      "Der Nenner ist v·v = |v|², nicht 1.", `Richtig: t₀ = ${t0} s.`, "Division durch v·v", "t₀ = (PR·v) : (v·v)."), ...feIf(cl(dd / Math.sqrt(n2)), t0, "Es wurde durch den Betrag von v geteilt statt durch v · v.", "Im Nenner steht v · v = |v|².", 2,
      "Im Nenner steht v·v = |v|², nicht |v|.", `Richtig: t₀ = ${t0} s.`, "|v| statt v·v", "t₀ = (PR·v) : (v·v).")],
    hint: `P$\\left(${P.map(tn).join("\\mid")}\\right)$ und v$\\left(${v.map(tn).join("\\mid")}\\right)$: Welche Gleichung legt den Zeitpunkt t₀ fest?`,
    expl: "Der kleinste Abstand liegt im Lotfußpunkt F = P + t · v: Es gilt (R − F) · v = 0.",
    worked: [
      W("Pfeil PR", "Spitze minus Fuß (in m).", diffRow("P", "R", P, R, "m")),
      W("Skalarprodukte", "t₀ = (PR · v) : (v · v); Einheiten ergeben s.", al([dotRows("\\overrightarrow{PR}\\cdot\\vec{v}", PR, v, { unitA: "m", unitB: "m/s", unitOut: "m²/s" }).replace(/\\begin\{aligned\}|\\end\{aligned\}/g, ""), `\\vec{v}\\cdot\\vec{v}&=${tn(n2)}\\,\\text{m}^{2}/\\text{s}^{2}`, `t_0&=\\frac{${tn(dd)}\\,\\text{m}^{2}/\\text{s}}{${tn(n2)}\\,\\text{m}^{2}/\\text{s}^{2}}=${tn(t0)}\\,\\text{s}`])),
    ],
  });
  const RF = subV(F, R);
  const s2 = formStep({
    instr: `Wie groß ist der kleinste Abstand zwischen ${fl.goesTo} und ${fl.thing}? Gib ihn mit Wurzel an.`, lead: "d=", form, unit: "m",
    hint: `R$\\left(${R.map(tn).join("\\mid")}\\right)$: Was steht unter der Wurzel, wenn du die Komponenten des Pfeils zum Lotfußpunkt quadrierst?`,
    expl: "Der kleinste Abstand ist die Länge des Pfeils von R zum Lotfußpunkt F; die Wurzel bleibt stehen.",
    worked: [
      W("Lotfußpunkt", "F = P + t₀ · v (in m).", `F=${texVec(P, { unit: "m" })}+${tn(t0)}\\,\\text{s}\\cdot ${texVec(v, { unit: "m/s" })}=${texVec(F, { unit: "m" })}`),
      W("Pfeil RF", "Spitze minus Fuß (in m).", diffRow("R", "F", R, F, "m")),
      W("Länge", "Betrag des Vektors; die Wurzel wird (soweit möglich) vereinfacht.", lenRows("d=\\left|\\overrightarrow{RF}\\right|", RF, "m")),
      ...workedFig("Bild", "Ausschnitt ohne Achsen: Im Punkt F ist die Bahn R am nächsten; das Lot RF ist der kleinste Abstand d. Das Bild lässt sich drehen.", flyFig(P, v, R, fl, F)),
    ],
  });
  const s3 = step(`Wird der Sicherheitsabstand von ${sSafe} m eingehalten?`, [yesNo(rng, "Ja, der Abstand ist groß genug.", "Nein, der Abstand ist zu klein.", keep ? "yes" : "no", keep
    ? { message: `d² = ${tn(pl.d2)} m² ist mindestens so groß wie ${sSafe}² m² = ${sSafe * sSafe} m²: Der Abstand ist groß genug.`, next: "Vergleiche d² mit dem Quadrat des Sicherheitsabstands.", why: "Eingehalten heißt: d² ist mindestens so groß wie das Quadrat des Sicherheitsabstands.", short: "Richtig: Der Sicherheitsabstand wird eingehalten." }
    : { message: `d² = ${tn(pl.d2)} m² ist kleiner als ${sSafe}² m² = ${sSafe * sSafe} m²: Der Abstand ist zu klein.`, next: "Vergleiche d² mit dem Quadrat des Sicherheitsabstands.", why: "Unterschritten heißt: d² ist kleiner als das Quadrat des Sicherheitsabstands.", short: "Richtig: Der Sicherheitsabstand wird unterschritten." })], `Vergleiche d² mit dem Quadrat von ${sSafe} m. Welche Zahl ist größer?`, keep ? "ja" : "nein", [
    W("Quadrate vergleichen", "Beide Seiten sind positiv: Es genügt, die Quadrate zu vergleichen.", `d^{2}=${tn(pl.d2)}\\,\\text{m}^{2}${keep ? "\\geq" : "<"}${tn(sSafe * sSafe)}\\,\\text{m}^{2}=\\left(${tn(sSafe)}\\,\\text{m}\\right)^{2}`),
  ]);
  s1.hintRetry = `Der Nenner ist v · v = ${tn(n2)} m²/s². Teile PR · v durch ${tn(n2)}.`;
  s2.hintRetry = `Setze deinen Wert für t₀ in F = P + t₀ · v ein. Bilde dann RF = F − R.`;
  return { intro: intro2, steps: [s1, s2, s3], context: `sach3-${fl.what}-${keep ? "ja" : "nein"}` };
}
reg("abstand-pg-sachkontext", sachLv1, sachLv2, sachLv3);

// ===========================================================================
// 8. abstand-pg-verfahren

const RIGHT_AP: Opt5[] = [
  { text: "Ebene durch R senkrecht zu g mit g schneiden, dann die Länge von RF bestimmen", message: "Dieser Ansatz führt zum Ziel: Die Hilfsebene durch R senkrecht zu g liefert den Lotfußpunkt F, und |RF| ist der Abstand." },
  { text: "Die Funktion d²(t) = |R − g(t)|² aufstellen und ihren kleinsten Wert bestimmen", message: "Dieser Ansatz führt zum Ziel: Der kleinste Abstand ist die Wurzel aus dem kleinsten Wert von d²(t)." },
  { text: "Den Punkt F auf g mit (R − F) · u = 0 suchen und |RF| als Abstand berechnen", message: "Dieser Ansatz führt zum Ziel: Aus (R − F) · u = 0 folgt der Lotfußpunkt F, und |RF| ist der Abstand." },
  { text: "Den Betrag |PR × u| berechnen und durch |u| teilen (P Stützpunkt von g)", message: "Dieser Ansatz führt zum Ziel: |PR × u| ist die Fläche des Parallelogramms aus PR und u, geteilt durch die Grundseite |u| ergibt sich die Höhe." },
  { text: "Lotfußpunkt F durch senkrechtes Projizieren von R auf g bestimmen, dann |RF| berechnen", message: "Dieser Ansatz führt zum Ziel: Das senkrechte Projizieren liefert den Lotfußpunkt, |RF| ist der Abstand." },
];
const WRONG_AP: Opt5[] = [
  { text: "Die Länge von RP bestimmen, wobei P der Stützpunkt von g ist, und sie als Abstand angeben", message: "|RP| ist der Abstand zu einem Punkt von g, nicht der kleinste Abstand." },
  { text: "Das Skalarprodukt RP · u mit dem Richtungsvektor berechnen und als Abstand angeben", message: "RP · u ist ein Skalarprodukt, keine Länge einer Strecke." },
  { text: "Eine Ebene durch R parallel zu g mit der Geraden g schneiden und |RF| bestimmen", message: "Ist die Ebene parallel zu g, hat sie mit g keinen einzelnen Schnittpunkt: Es entsteht kein Lotfußpunkt." },
  { text: "Den Punkt F auf g suchen, für den RF parallel zu u ist, und |RF| berechnen", message: "Beim Lotfußpunkt steht RF senkrecht auf u, nicht parallel dazu." },
  { text: "Den Mittelpunkt der Strecke RP als Lotfußpunkt verwenden und |RF| berechnen", message: "Der Mittelpunkt von RP liegt im Allgemeinen nicht auf g." },
];
const RIGHT_L3 = { text: "Länge von RF mit √(|RP|² − (RP · u₀)²) bestimmen (u₀ = u : |u|, P Stützpunkt)", message: "Dieser Ansatz führt zum Ziel: Im rechtwinkligen Dreieck R, P, F ist |RF| die Kathete: Pythagoras." };

const STATE_R = [
  "F liegt auf g, und der Pfeil RF steht senkrecht auf g.",
  "F ist ein Punkt von g, und RF ist senkrecht zu g.",
  "F ist der Punkt von g, bei dem RF auf g senkrecht steht.",
];
const STATE_W: Opt5[] = [
  { text: "F liegt auf g, und der Pfeil RF ist parallel zu g.", message: "Der Pfeil vom Lotfußpunkt steht senkrecht auf g, nicht parallel." },
  { text: "F liegt auf der Hilfsebene, aber nicht auf g.", message: "F ist der Schnittpunkt von Hilfsebene und g, liegt also auf beiden." },
  { text: "F ist der Stützpunkt P von g.", message: "Der Stützpunkt P ist im Allgemeinen nicht der Lotfußpunkt." },
  { text: "F ist der Punkt von g, der von R am weitesten entfernt ist.", message: "Auf einer Geraden gibt es keinen am weitesten entfernten Punkt; F ist der nächste." },
];

/** Bildunterschrift: P und u (in den Antwortoptionen verwendet) benennen */
const PU_NOTE = "Skizze ohne Achsen. P ist der Stützpunkt von g, u ihr Richtungsvektor.";
function verfBase(rng: () => number) {
  const pl = makePointLine(rng, { uNorm: 3, wNorm: "int", t0: [-2, -1, 1, 2, 3] });
  return pl;
}
function verLv1(rng: () => number) {
  const pl = verfBase(rng);
  const r = pick(rng, RIGHT_AP), ws2 = shuffle(rng, WRONG_AP).sort((a, b) => Math.abs(a.text.length - r.text.length) - Math.abs(b.text.length - r.text.length) + (rng() - 0.5) * 24).slice(0, 2);
  const w = ws2[0];
  const intro: Content[] = [{ t: "text", parts: ["Gesucht ist der Abstand des Punktes R von der Geraden g:"] }, givenLines([gTex("g", pl.P, pl.u), pt("R", pl.R)]), ...taskFigNote(pointLineFig(pl.R, { p: pl.P, u: pl.u }, { pts: [{ at: pl.P, label: "P" }], zoom: true, uName: "$\\vec{u}$" }), PU_NOTE)];
  const opts = shuffle(rng, [{ ...r, ok: true }, ...ws2.map((x) => ({ ...x, ok: false }))]);
  const right = opts.findIndex((o) => o.ok);
  const s1 = step("Welcher Ansatz führt zum Abstand?", [singleFixed(opts.map((o) => (o.ok ? { text: o.text } : { text: o.text, message: o.message, why: "Der Abstand ist die kürzeste Entfernung: Der Lotfußpunkt liegt auf g und RF steht senkrecht auf g.", next: "Der Abstand ist die kleinste Entfernung von R zu den Punkten von g.", short: `Richtig: ${r.text}` })), right, 0)], `R$\\left(${pl.R.map(tn).join("\\mid")}\\right)$ liegt neben g: Prüfe bei jedem Ansatz, ob er einen Punkt F auf g mit senkrechtem Pfeil RF liefert.`, r.text, [
    W("Richtiger Ansatz", "Der Abstand ist die Länge des Lots von R auf g.", `d\\left(R;g\\right)=\\left|\\overrightarrow{RF}\\right|`),
    W("Warum der andere nicht passt", w.message ?? "", "\\text{kürzeste Strecke von }R\\text{ zu }g"),
  ]);
  addFig(s1, "Bild", "Das Lot von R auf g endet im Lotfußpunkt F; seine Länge ist der Abstand. Das Bild lässt sich drehen.", pointLineFig(pl.R, { p: pl.P, u: pl.u }, { foot: "F", dist: "d", pts: [{ at: pl.P, label: "P" }], zoom: true }));
  return { intro, steps: [s1], context: "verfahren1" };
}
function verLv2(rng: () => number) {
  const pl = verfBase(rng);
  const nr = pick(rng, [1, 2, 2, 3]);
  const rs = shuffle(rng, RIGHT_AP).slice(0, nr), ws = shuffle(rng, WRONG_AP).slice(0, 4 - nr);
  const all = shuffle(rng, [...rs.map((o) => ({ o, r: true })), ...ws.map((o) => ({ o, r: false }))]);
  const intro: Content[] = [{ t: "text", parts: ["Gesucht ist der Abstand des Punktes R von der Geraden g:"] }, givenLines([gTex("g", pl.P, pl.u), pt("R", pl.R)]), ...taskFigNote(pointLineFig(pl.R, { p: pl.P, u: pl.u }, { pts: [{ at: pl.P, label: "P" }], zoom: true, uName: "$\\vec{u}$" }), PU_NOTE)];
  const s1 = step("Welche Ansätze führen zum Abstand von R zu g?", [multiFixed(all.map((x) => ({ text: x.o.text, message: x.o.message })), all.map((x, i) => (x.r ? i : -1)).filter((i) => i >= 0), 0)], `R$\\left(${pl.R.map(tn).join("\\mid")}\\right)$ liegt neben g. Prüfe jeden Ansatz: Liefert er die Länge des Lots von R auf g, also die kürzeste Entfernung zu g?`, all.filter((x) => x.r).map((x) => x.o.text).join("; "), [
    W("Richtige Ansätze", "Diese Ansätze führen auf den Lotfußpunkt oder direkt auf die kleinste Entfernung.", `\\text{${nr} von 4 Ansätzen führen zum Abstand}`),
  ]);
  const rightS = pick(rng, STATE_R);
  const wrongS = shuffle(rng, STATE_W).slice(0, 2);
  const opts = shuffle(rng, [{ text: rightS, r: true, message: "" }, ...wrongS.map((w) => ({ text: w.text, r: false, message: w.message ?? "" }))]);
  const s2 = step("Welche Aussage über den Lotfußpunkt F von R auf g stimmt?", [singleFixed(opts.map((o) => (o.r ? { text: o.text } : { text: o.text, message: o.message, why: "Der Lotfußpunkt liegt auf g, und der Pfeil von R zu F steht senkrecht auf g.", next: "F ist der Schnittpunkt von g und der Hilfsebene durch R senkrecht zu g.", short: `Richtig: ${rightS}` })), opts.findIndex((o) => o.r), 0)], `F liegt auf g. Welche Richtung muss der Pfeil von R$\\left(${pl.R.map(tn).join("\\mid")}\\right)$ zu F haben?`, rightS, [
    W("Lotfußpunkt", "F ist der Fußpunkt des Lots von R auf g.", "F\\in g\\ \\text{und}\\ \\overrightarrow{RF}\\perp\\vec{u}"),
  ]);
  addFig(s2, "Bild", "F liegt auf g, und der Pfeil RF steht senkrecht auf g. Das Bild lässt sich drehen.", pointLineFig(pl.R, { p: pl.P, u: pl.u }, { foot: "F", dist: "d", pts: [{ at: pl.P, label: "P" }], zoom: true }));
  return { intro, steps: [s1, s2], context: `verfahren2-${nr}` };
}
function verLv3(rng: () => number) {
  const pl = verfBase(rng);
  const { P, u, R, d2 } = pl;
  const d = Math.sqrt(d2);
  const nr = pick(rng, [1, 2, 2, 3]);
  const rs = shuffle(rng, [...RIGHT_AP, RIGHT_L3]).slice(0, nr), ws = shuffle(rng, WRONG_AP).slice(0, 4 - nr);
  const all = shuffle(rng, [...rs.map((o) => ({ o, r: true })), ...ws.map((o) => ({ o, r: false }))]);
  const intro: Content[] = [{ t: "text", parts: ["Gesucht ist der Abstand des Punktes R von der Geraden g:"] }, givenLines([gTex("g", P, u), pt("R", R)]), ...taskFigNote(pointLineFig(R, { p: P, u }, { pts: [{ at: P, label: "P" }], zoom: true, uName: "$\\vec{u}$" }), PU_NOTE)];
  const s1 = step("Welche Ansätze führen zum Abstand von R zu g?", [multiFixed(all.map((x) => ({ text: x.o.text, message: x.o.message })), all.map((x, i) => (x.r ? i : -1)).filter((i) => i >= 0), 0)], `R$\\left(${pl.R.map(tn).join("\\mid")}\\right)$ liegt neben g. Prüfe jeden Ansatz: Liefert er die Länge des Lots von R auf g, also die kürzeste Entfernung zu g?`, all.filter((x) => x.r).map((x) => x.o.text).join("; "), [
    W("Richtige Ansätze", "Diese Ansätze führen auf den Lotfußpunkt oder direkt auf die kleinste Entfernung.", `\\text{${nr} von 4 Ansätzen führen zum Abstand}`),
  ]);
  const PR = subV(R, P);
  const un = Math.sqrt(n2V(u));
  const proj = dotV(PR, u) / un; // RP · u0 bis auf Vorzeichen
  const rp2 = n2V(PR);
  const vals = {
    ok: Math.sqrt(rp2 - proj * proj),
    plus: Math.sqrt(rp2 + proj * proj),
    proj: Math.abs(proj),
    diff: Math.sqrt(rp2) - Math.abs(proj),
    cross: norm3(crossV(PR, u)),
  };
  if ([vals.plus, vals.proj, vals.diff, vals.cross, Math.sqrt(rp2), Math.abs(dotV(PR, u))].some((x) => Math.abs(x - d) < 0.05) || Math.abs(vals.ok - d) > 1e-9 || Math.abs(norm3(crossV(PR, u)) / un - d) > 1e-9) return null;
  const s2 = numStep({
    instr: "Berechne den Abstand von R zu g auf einem Weg deiner Wahl.", lead: "d\\left(R;g\\right)=", unit: "LE", answer: d,
    mistakes: [...feIf(d2, d, "Das ist d², die Länge zum Quadrat. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 1,
      "d² ist das Quadrat des Abstands; erst die Wurzel liefert die Länge.", `Richtig: d = ${fm(d)} LE.`, "Wurzel vergessen", "d = √(RF₁²+RF₂²+RF₃²)."), ...feIf(cl(Math.sqrt(rp2)), d, "Das ist der Abstand von R zum Stützpunkt P, nicht der kleinste Abstand.", "Gesucht ist die Länge des Lots auf g.", 1,
      "|RP| ist der Abstand zum Stützpunkt, nicht der kleinste Abstand zur Geraden.", `Richtig: d = ${fm(d)} LE.`, "Stützpunkt statt Lot", "Der Abstand ist die Länge des Lotes.")].filter((m) => Math.abs(m.value * 1000 - Math.round(m.value * 1000)) < 1e-6),
    hint: `R$\\left(${R.map(tn).join("\\mid")}\\right)$ und P$\\left(${P.map(tn).join("\\mid")}\\right)$: Welcher Punkt F von g liegt R am nächsten?`,
    expl: "Lotfußpunkt über die Hilfsebene durch R senkrecht zu g bestimmen, dann die Länge von RF berechnen.",
    worked: [
      W("Lotfußpunkt", "F = P + t · u mit t aus (R − F) · u = 0.", `t=\\frac{\\overrightarrow{PR}\\cdot\\vec{u}}{\\vec{u}\\cdot\\vec{u}}=\\frac{${tn(dotV(PR, u))}}{${tn(n2V(u))}}=${tn(pl.t0)}`),
      W("Pfeil RF", "Spitze minus Fuß.", diffRow("R", "F", R, pl.F)),
      W("Länge", "Betrag des Vektors.", lenRows("d\\left(R;g\\right)=\\left|\\overrightarrow{RF}\\right|", subV(pl.F, R), "LE")),
    ],
  });
  const n2u = n2V(u);
  s2.hintRetry = n2u === d
    ? `Bilde zuerst PR · u und u · u. Teile dann PR · u durch u · u und setze t in F = P + t · u ein.`
    : `Der Nenner ist u · u = ${tn(n2u)}. Teile PR · u durch ${tn(n2u)}.`;
  const variant = coin(rng) ? "pyth" : "kreuz";
  const OP = "\\overrightarrow{RP}", U0 = "\\vec{u}_0";
  const fopts: { text: string; ok: boolean; v?: number }[] = variant === "pyth"
    ? [
      { text: `$d=\\sqrt{|${OP}|^{2}-(${OP}\\cdot ${U0})^{2}}$`, ok: true },
      { text: `$d=\\sqrt{|${OP}|^{2}+(${OP}\\cdot ${U0})^{2}}$`, ok: false, v: vals.plus },
      { text: `$d=|${OP}\\cdot ${U0}|$`, ok: false, v: vals.proj },
      { text: `$d=|${OP}|-|${OP}\\cdot ${U0}|$`, ok: false, v: vals.diff },
    ]
    : [
      { text: `$d=|${OP}\\times ${U0}|$`, ok: true },
      { text: `$d=|${OP}\\times\\vec{u}|$`, ok: false, v: vals.cross },
      { text: `$d=|${OP}|\\cdot|${U0}|$`, ok: false, v: Math.sqrt(rp2) },
      { text: `$d=|${OP}\\cdot\\vec{u}|$`, ok: false, v: Math.abs(dotV(PR, u)) },
    ];
  const sh = shuffle(rng, fopts);
  const fmv = (x: number) => fm(Math.round(x * 10) / 10);
  const s3 = step("Mit u₀ = u : |u| (Einheitsvektor) und dem Stützpunkt P: Welche Formel liefert mit den Zahlen der Aufgabe den Abstand d?", [singleFixed(sh.map((o) => (o.ok ? { text: o.text } : { text: o.text, message: `Mit den Zahlen der Aufgabe ergibt diese Formel etwa ${fmv(o.v!)} LE, nicht ${fm(d)} LE.`, why: "Im Dreieck R, P, F gilt: |RP|² = |PF|² + |RF|², und |RF| ist die Höhe zur Seite PF.", next: "Rechne die benötigten Werte aus und setze ein.", short: `Richtig: ${variant === "pyth" ? "d = √(|RP|² − (RP · u₀)²)" : "d = |RP × u₀|"}` })), sh.findIndex((o) => o.ok), 0)], `Setze P$\\left(${P.map(tn).join("\\mid")}\\right)$, R$\\left(${R.map(tn).join("\\mid")}\\right)$ und u$\\left(${u.map(tn).join("\\mid")}\\right)$ in die Formeln ein. Welche passt zum Lot?`, variant === "pyth" ? "d = √(|RP|² − (RP · u₀)²)" : "d = |RP × u₀|", [
    W("Werte bestimmen", "Die Rechnung mit den Zahlen der Aufgabe.", al([`\\left|${OP}\\right|^{2}&=${tn(rp2)}`, `${OP}\\cdot ${U0}&=\\frac{${tn(dotV(subV(P, R), u))}}{${tn(un)}}=${tn(cl(dotV(subV(P, R), u) / un))}`, `\\left|${OP}\\times ${U0}\\right|&=${tn(d)}`])),
    W("Formel prüfen", variant === "pyth" ? "Pythagoras im Dreieck R, P, F." : "|RP × u₀| ist die Höhe im Parallelogramm aus RP und u₀.", variant === "pyth" ? `d=\\sqrt{${tn(rp2)}-${tp(cl(proj * proj))}}=\\sqrt{${tn(d2)}}=${tn(d)}\\text{ LE}` : `d=\\left|${OP}\\times ${U0}\\right|=${tn(d)}\\text{ LE}`),
  ]);
  addFig(s2, "Bild", "Das Lot von R auf g endet im Lotfußpunkt F; im rechtwinkligen Dreieck R, P, F ist |RF| der Abstand. Das Bild lässt sich drehen.", pointLineFig(R, { p: P, u }, { foot: "F", dist: "d", pts: [{ at: P, label: "P" }], zoom: true }));
  return { intro, steps: [s1, s2, s3], context: `verfahren3-${nr}` };
}
reg("abstand-pg-verfahren", verLv1, verLv2, verLv3);
