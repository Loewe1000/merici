// Qualifikationsphase · Kapitel 6 (Ebenen und ihre Lagebeziehungen, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen:
// Koordinatengleichung mit Regeln (coordEq), Gerade mit Lage zur Ebene (lageGE), Vektoren mit Regel (vec).
// Muster: erst vermuten (Auswahl ohne Wertung), dann prüfen. Bilder: Schrägbild (coord3), Skizze, 3D-Körper.

import type { BlockDef, Content, Rng, Step } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, blk, mt, text, tn, texPl, texPt, texVec, texLine, texDotBr, vecInput, ptInput, pick, randInt, randV, retry, shuffle,
  addV, subV, mulV, dotV, crossV, fmt, n2V, isZeroV, isCollinear, primitiveVec, primitivePl, anyPoint, spannPair, onPl, traces, planePiece, spurMarks,
  N, selGap, type Pl, type V3,
} from "./util-k12-k6";
import { randPl6 } from "./util-k12-k6a";
import { kgInput2, lgeInput } from "./util-k12-k6c";
import { S, wl, mr } from "./util-knobel-k12b";
import { box3 } from "@schule/luecken/src/content/vec";
import { coord3Lint } from "@schule/luecken/src/ui/content/coord3Layout";

const sub = (i: number) => "₁₂₃"[i];

/** Schrägbild ohne Überdeckungen, Kantenansichten oder winzige Zeichnung */
const clean = (...cs: Content[]): boolean => cs.every((c) => c.t !== "coord3" || coord3Lint(c).every((m) => m.startsWith("Hinweis")));

/** Vermutung ohne Wertung: jede Wahl gilt, der nächste Schritt zeigt, was stimmt */
function guess(question: string, content: Content[], options: string[], richtig: number): Step {
  const s = S(`Vermute zuerst: ${question}`, [...content, { t: "choice", options, answer: [richtig], free: true }],
    "Hier gibt es keine falsche Antwort. Stell dir die Lage im Raum vor.", "Wähle das, was dir am wahrscheinlichsten scheint.", [
      wl("Vermutung", "Jede Vermutung ist erlaubt. Im nächsten Schritt prüfst du sie."),
    ]);
  return s;
}

type CoordRules = Parameters<typeof kgInput2>[1];
/** Koordinatengleichung mit Bezeichnung (Dativ) für die Rückmeldung „passt nicht zu …“ */
function kg(sol: Pl, rule: CoordRules, name: string, gapName = "E") {
  const out = kgInput2(sol, rule, { name: gapName });
  const g = out.groups?.[0];
  if (g && g.kind === "coordEq") g.name = name;
  return out;
}

/** Ebene als Schrägbild: Spurdreieck bzw. Ebenenstück; null, wenn nicht darstellbar */
function planePic(E: Pl, extra: Partial<Extract<Content, { t: "coord3" }>> = {}): Content[] {
  const piece = planePiece(E);
  return piece ? [{ t: "coord3", planes: [piece], ...extra }] : [];
}
/** d ≠ 0 und alle Achsenschnittpunkte höchstens 6 Einheiten vom Ursprung */
const drawable = (E: Pl): boolean => E.d !== 0 && !!planePiece(E) && traces(E).every((t) => !t || t.every((x) => Math.abs(x) <= 6));
const drawPl = (rng: Rng, nMax = 3): Pl => retry(() => {
  const E = randPl6(rng, { nMax, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  return drawable(E) && clean(...planePic(E)) ? E : null;
});

// ===========================================================================
// knobel-ebene-bauen: Ebene nach Vorgaben bauen

const picP = (P: V3, label = "P"): Content => ({ t: "coord3", points: [{ at: P, label, guides: "box" }] });

/** Stufe 1: gleiche Achsenabschnitte, dann: wie viele Ebenen treffen alle Achsen gleich weit weg? */
function bauenL1(rng: Rng): Draft {
  const P = retry(() => {
    const p: V3 = [pick(rng, [-3, -2, -1, 1, 2, 3, 4]), randInt(rng, 1, 4), randInt(rng, 1, 4)];
    const sums = [p[0] + p[1] + p[2], p[0] + p[1] - p[2], p[0] - p[1] + p[2], -p[0] + p[1] + p[2]];
    return sums.every((x) => x !== 0) && clean(picP(p)) ? p : null;
  });
  const sum = P[0] + P[1] + P[2];
  const F = { n: [1, 1, 1] as V3, d: sum };
  const s1 = S("Baue eine Ebene durch P, die alle drei Achsen bei derselben Zahl schneidet (nicht im Ursprung).",
    [mt(texPt("P", P)), picP(P), kg(F, [{ is: "contains", point: [...P] }, { is: "sameAs", n: [1, 1, 1], d: sum }], "den gleichen Achsenabschnitten")],
    "Die Ebene geht durch (s | 0 | 0), (0 | s | 0) und (0 | 0 | s). Wie sieht dann ihre Gleichung aus?",
    "Probiere aus, welche Zahlen vor x₁, x₂ und x₃ für diese drei Punkte dieselbe rechte Seite ergeben. Dann hilft P.", [
      W("Gleiche Abschnitte", "Alle drei Punkte erfüllen die Gleichung nur, wenn vor x₁, x₂ und x₃ dieselbe Zahl steht.", "x_1+x_2+x_3=s"),
      W("Punkt einsetzen", "P muss die Gleichung erfüllen. Daraus folgt s.", `\\begin{aligned}s&=${tn(P[0])}+${tn(P[1])}+${tn(P[2])}\\\\&=${tn(sum)}\\end{aligned}`),
    ]);
  const s2 = S("Jetzt darf die Ebene die Achsen auch bei negativen Zahlen schneiden. Wie viele Ebenen durch P treffen alle drei Achsen gleich weit vom Ursprung entfernt?",
    [mt(texPt("P", P)), text("Anzahl = ", N(4, [
      mr(1, "Eine hast du gerade gebaut. Die Ebene darf eine Achse auch auf der negativen Seite treffen.", 0),
      mr(8, "Acht Vorzeichenmuster gibt es. Aber n und −n beschreiben dieselbe Ebene.", 1),
    ], { width: 2 }))],
    "Gleich weit heißt: Die Beträge der Abschnitte sind gleich, die Vorzeichen sind frei. Welche linken Seiten kommen in Frage?",
    "Jede Variable kann ein Plus oder ein Minus bekommen. Welche dieser Gleichungen beschreiben dieselbe Ebene?", [
      W("Vorzeichen", "Jede Zahl vor x₁, x₂, x₃ ist 1 oder −1. Das sind acht Muster, je zwei davon beschreiben dieselbe Ebene.", "\\begin{aligned}x_1+x_2+x_3&=s\\\\x_1+x_2-x_3&=s\\\\x_1-x_2+x_3&=s\\\\-x_1+x_2+x_3&=s\\end{aligned}"),
      W("Anzahl", "Zu jedem der vier Muster gibt es genau ein s, sodass P auf der Ebene liegt. Es sind vier Ebenen.", "4"),
    ]);
  return { steps: [s1, s2] };
}

/** Stufe 2: parallel zu g und x₃-Abschnitt doppelt so groß wie x₁-Abschnitt */
function bauenL2(rng: Rng): Draft {
  const { u, n, P, d } = retry(() => {
    const u = randV(rng, -2, 2);
    if (u[1] === 0 || u[2] === -2 * u[0]) return null;
    const n = primitiveVec(crossV(u, [1, 0, -2]));
    if (n.some((x) => x === 0 || Math.abs(x) > 6)) return null;
    const P = randV(rng, -3, 4);
    const d = dotV(n, P);
    return d !== 0 && Math.abs(d) <= 24 ? { u, n, P, d } : null;
  });
  const F = { n, d };
  const given = mt(`\\begin{aligned}&${texLine("g", [0, 0, 0], u)}\\\\&${texPt("P", P)}\\end{aligned}`);
  const bed = "Sie geht durch P, ist parallel zu g, und ihr x₃-Achsenabschnitt ist doppelt so groß wie ihr x₁-Achsenabschnitt. Beide sind nicht 0.";
  const s0 = guess("Wie viele Ebenen erfüllen alle Bedingungen?", [text(bed), given], ["keine", "genau eine", "unendlich viele"], 1);
  const s1 = S(`Baue die Ebene. ${bed}`,
    [given, kg(F, [{ is: "contains", point: [...P] }, { is: "parallelToLine", u: [...u] }, { is: "sameAs", n: [...n], d }], "den verlangten Achsenabschnitten")],
    "Schreibe beide Achsenabschnitte mit den Zahlen der Gleichung. Was muss dann für diese Zahlen gelten?",
    "Wo schneidet n₁x₁ + n₂x₂ + n₃x₃ = d die x₁-Achse? Und wo die x₃-Achse?", [
      W("Abschnitte", "Auf der x₁-Achse ist x₁ = d : n₁, auf der x₃-Achse x₃ = d : n₃. Doppelt so groß heißt, dass n₁ doppelt so groß ist wie n₃.", `n_1=2\\cdot n_3`),
      W("Parallel", "g ist parallel zur Ebene, wenn n senkrecht auf dem Richtungsvektor von g steht.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${texDotBr(n, u)}\\\\&=0\\end{aligned}`),
      W("Punkt einsetzen", "Mit P folgt die rechte Seite.", texPl(F, "E")),
    ]);
  return { steps: [s0, s1] };
}

const RATIOS: V3[] = [[1, 3, 2], [1, 2, 3], [2, 1, 4], [1, 4, 2], [2, 3, 1], [3, 1, 2]];
const lcm3 = (r: V3): number => { const g = (a: number, b: number): number => (b ? g(b, a % b) : a); return r.reduce((l, x) => (l * x) / g(l, x), 1); };

/** Stufe 3: Abschnitte im Verhältnis, dann: für welches k gibt es keine solche Ebene? */
function bauenL3(rng: Rng): Draft {
  const r = pick(rng, RATIOS);
  const L = lcm3(r);
  const n: V3 = [L / r[0], L / r[1], L / r[2]];
  const P = retry(() => { const p = randV(rng, -2, 3); const s = dotV(n, p); return s !== 0 && Math.abs(s) <= 30 && clean(picP(p)) ? p : null; });
  const F = { n, d: dotV(n, P) };
  const { q1, q2, k } = retry(() => {
    const q1 = randInt(rng, -4, 4), q2 = randInt(rng, -4, 4);
    const k = -(n[0] * q1 + n[1] * q2) / n[2];
    return Number.isInteger(k) && k !== 0 && Math.abs(k) <= 12 ? { q1, q2, k } : null;
  });
  const names = ["x₁", "x₂", "x₃"];
  const base = r.indexOf(1);
  const rel = [0, 1, 2].filter((i) => i !== base).map((i) => `der ${names[i]}-Abschnitt ${r[i]}-mal so groß`).join(" und ");
  const bed = `Alle Achsenabschnitte sind ungleich 0, ${rel} wie der ${names[base]}-Abschnitt.`;
  const s1 = S(`Baue eine Ebene durch P. ${bed}`,
    [mt(texPt("P", P)), picP(P), kg(F, [{ is: "contains", point: [...P] }, { is: "sameAs", n: [...n], d: F.d }], "den verlangten Achsenabschnitten")],
    "Nenne den kleinsten Abschnitt a. Welche drei Achsenpunkte hat die Ebene dann?",
    "Die Gleichung heißt x₁ : (x₁-Abschnitt) + x₂ : (x₂-Abschnitt) + x₃ : (x₃-Abschnitt) = 1. Was wird daraus ohne Brüche?", [
      W("Achsenpunkte", `Die Abschnitte sind ${r.map((x) => (x === 1 ? "a" : `${x}a`)).join(", ")}.`, `\\frac{x_1}{${r[0] === 1 ? "" : r[0]}a}+\\frac{x_2}{${r[1] === 1 ? "" : r[1]}a}+\\frac{x_3}{${r[2] === 1 ? "" : r[2]}a}=1`),
      W("Ohne Brüche", "Multipliziere mit dem gemeinsamen Vielfachen. Die Zahlen vor den Variablen sind für jedes a dieselben.", `\\vec{n}=${texVec(n)}`),
      W("Punkt einsetzen", "Mit P folgt die rechte Seite.", texPl(F, "E")),
    ]);
  const s2 = S(`Vergiss P. Die Ebene soll nur die Bedingungen für die Achsenabschnitte erfüllen und durch $Q(${q1} \\mid ${q2} \\mid k)$ gehen. Für welche Zahl k gibt es keine solche Ebene?`,
    [text(bed), text("k = ", N(k, [mr(-k, "Prüfe das Vorzeichen: Setze Q mit deinem k in die linke Seite ein.", 1)], { width: 3 }))],
    "Alle solchen Ebenen haben dieselben Zahlen vor x₁, x₂, x₃. Was passiert mit der rechten Seite, wenn du Q einsetzt?",
    "Bei welcher rechten Seite schneidet die Ebene keine Achse außerhalb des Ursprungs?", [
      W("Ursprung", "Ist die rechte Seite 0, geht die Ebene durch den Ursprung. Alle Abschnitte sind dann 0, das ist verboten.", "d=0"),
      W("k berechnen", "Setze Q ein und löse nach k auf.", `\\begin{aligned}${n[0]}\\cdot ${q1 < 0 ? `(${tn(q1)})` : q1}+${n[1]}\\cdot ${q2 < 0 ? `(${tn(q2)})` : q2}+${n[2]}\\cdot k&=0\\\\k&=${tn(k)}\\end{aligned}`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-ebene-gerade: Gerade nach Lage zur Ebene bauen

const slantDir = (rng: Rng, n: V3): V3 => retry(() => { const u = randV(rng, -2, 2); return !isZeroV(u) && dotV(u, n) !== 0 && !isCollinear(u, n) ? u : null; });
const parDir = (rng: Rng, E: Pl): V3 => { const [a, b] = spannPair(E, rng, { max: 2 }); return addV(mulV(a, pick(rng, [1, 2, -1])), mulV(b, pick(rng, [0, 1, -1]))); };

/** Stufe 1: parallele Gerade, dann: eine Gerade, die weder E noch eine Koordinatenebene trifft */
function geradeL1(rng: Rng): Draft {
  const { E, k, w } = retry(() => {
    const E = drawPl(rng);
    const k = randInt(rng, 0, 2);
    const e: V3 = [0, 0, 0]; e[k] = 1;
    const w = primitiveVec(crossV(E.n, e));
    return !isZeroV(w) ? { E, k, w } : null;
  });
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const plane = `x${sub(i)}x${sub(j)}-Ebene`;
  const e: V3 = [0, 0, 0]; e[k] = 1;
  const u = retry(() => { const u = parDir(rng, E); return isZeroV(u) ? null : u; });
  const p = retry(() => { const p = randV(rng, -3, 4); return onPl(E, p) ? null : p; });
  const given = mt(texPl(E));
  const s1 = S("Gib eine Gerade h an, die E nicht schneidet.", [given, ...planePic(E), lgeInput("h", p, u, E, "parallel")],
    "Wie muss der Richtungsvektor von h zum Normalenvektor von E liegen, damit h die Ebene nie trifft? Was gilt außerdem für den Stützpunkt?",
    "Wähle zuerst u mit u · n = 0. Mache dann eine Punktprobe mit deinem Stützpunkt: Er darf nicht in E liegen.", [
      W("Richtungsvektor", "h verläuft parallel zu E, wenn u senkrecht auf n steht.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u, E.n)}\\\\&=0\\end{aligned}`),
      W("Stützpunkt", "Läge der Stützpunkt in E, läge die ganze Gerade in E. Darum muss die Punktprobe misslingen.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(p, E.n)}\\\\&=${tn(dotV(p, E.n))}\\neq ${tn(E.d)}\\end{aligned}`),
    ]);
  const s2 = guess(`Jetzt soll die Gerade weder E noch die ${plane} treffen. Wie viele Richtungen sind dann noch möglich?`, [given], ["keine", "genau eine", "unendlich viele"], 1);
  const s3 = S(`Gib den Richtungsvektor einer Geraden an, die weder E noch die ${plane} trifft.`,
    [given, ...planePic(E), vecInput(w, { lead: "\\vec{v}=", rule: { is: "orthogonal", to: [[...E.n], [...e]] } })],
    `Was muss für v gelten, damit die Gerade E nie trifft? Und was, damit sie die ${plane} nie trifft?`,
    `Parallel zur ${plane} heißt, dass eine Komponente von v fest ist. Die beiden anderen folgen aus v · n = 0.`, [
      W("Parallel zu E", "v steht senkrecht auf dem Normalenvektor von E.", "\\vec{v}\\cdot\\vec{n}=0"),
      W(`Parallel zur ${plane}`, `Die Gerade ändert ihre x${sub(k)}-Koordinate nie.`, `v_${k + 1}=0`),
      W("Ergebnis", "Es bleibt eine Richtung: die der Geraden, in der E diese Koordinatenebene schneidet.", `\\vec{v}=${texVec(w)}`),
    ]);
  return { steps: [s1, s2, s3] };
}

/** Stufe 2: schräge Gerade durch S, Gerade in E, dann die eine Richtung in E senkrecht zu g */
function geradeL2(rng: Rng): Draft {
  const { E, S0, u0, w } = retry(() => {
    const E = drawPl(rng);
    const S0 = anyPoint(E, rng, -3, 4);
    if (!S0 || !clean(...planePic(E, { points: [{ at: S0, label: "S" }] }))) return null;
    const u0 = slantDir(rng, E.n);
    const w = primitiveVec(crossV(E.n, u0));
    return !isZeroV(w) && w.every((x) => Math.abs(x) <= 9) ? { E, S0, u0, w } : null;
  });
  const u1 = slantDir(rng, E.n), u2 = retry(() => { const u = parDir(rng, E); return isZeroV(u) ? null : u; });
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("S", S0)}\\end{aligned}`);
  const s1 = S("Gib eine Gerade g an, die E im Punkt S schneidet, aber nicht senkrecht auf E steht.", [given, ...planePic(E, { points: [{ at: S0, label: "S" }] }), lgeInput("g", S0, u1, E, "intersectSlant", S0)],
    "Die Gerade muss durch S laufen. Welchen Stützvektor nimmst du? Und wie darf der Richtungsvektor zum Normalenvektor von E liegen?",
    `Als Stützvektor eignet sich der Ortsvektor von S. Der Richtungsvektor darf weder senkrecht auf $\\vec{n}=${texVec(E.n)}$ stehen noch ein Vielfaches davon sein.`, [
      W("Stützvektor", "Die Gerade soll durch S gehen. Darum ist der Ortsvektor von S ein guter Stützvektor.", `\\vec{p}=${texVec(S0)}`),
      W("Richtungsvektor", "u · n ist nicht null (die Gerade schneidet E) und u ist kein Vielfaches von n (nicht senkrecht).", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u1, E.n)}\\\\&=${tn(dotV(u1, E.n))}\\neq 0\\end{aligned}`),
    ]);
  const s2 = S("Gib eine Gerade h an, die ganz in E liegt.", [given, lgeInput("h", S0, u2, E, "inside")],
    "Eine Gerade liegt in E, wenn sie keinen Schritt aus der Ebene herausführt. Was heißt das für den Richtungsvektor? Und für den Stützpunkt?",
    "Der Richtungsvektor muss senkrecht auf n stehen. Als Stützpunkt nimmst du einen Punkt, der selbst in E liegt.", [
      W("Stützpunkt", "S liegt in E, also kann S der Stützpunkt sein.", `\\vec{p}=${texVec(S0)}`),
      W("Richtungsvektor", "u steht senkrecht auf n.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u2, E.n)}\\\\&=0\\end{aligned}`),
    ]);
  const gTex = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texLine("g", S0, u0)}\\end{aligned}`);
  const s3 = guess("Wie viele Geraden liegen in E, gehen durch S und stehen senkrecht auf g?", [gTex], ["keine", "genau eine", "unendlich viele"], 1);
  const s4 = S("Gib den Richtungsvektor einer Geraden an, die in E liegt, durch S geht und senkrecht auf g steht.",
    [gTex, vecInput(w, { lead: "\\vec{v}=", rule: { is: "orthogonal", to: [[...E.n], [...u0]] } })],
    "Zwei Bedingungen gelten für die Richtung. Eine kommt von E, eine von g. Welche?",
    "v muss senkrecht auf dem Normalenvektor von E und auf dem Richtungsvektor von g stehen. Welcher Vektor kann beides?", [
      W("In E", "Die Gerade liegt in E, also steht v senkrecht auf n.", "\\vec{v}\\cdot\\vec{n}=0"),
      W("Senkrecht zu g", "Außerdem steht v senkrecht auf der Richtung von g.", "\\vec{v}\\cdot\\vec{u}=0"),
      W("Ergebnis", "Beide Bedingungen lassen nur eine Richtung übrig, das Vektorprodukt liefert sie.", `\\vec{v}=${texVec(w)}`),
    ]);
  return { steps: [s1, s2, s3, s4] };
}

const MIRRORS: V3[] = [[0, 0, 1], [1, 2, 2], [2, 2, 1], [2, 1, 2], [1, 1, 0], [0, 1, 1]];

/** Spiegelstück um die Mitte der beiden Lotfußpunkte (verrät T nicht), dazu A und B */
function laserPic(n: V3, A: V3, B: V3, w: V3, i: number, j: number): Content {
  const [a, b] = [primitiveVec(w), primitiveVec(crossV(n, w))];
  const M = [0, 1, 2].map((k) => (A[k] - i * n[k] + B[k] - j * n[k]) / 2) as V3;
  const half = (Math.max(i, j) * Math.hypot(...w)) / Math.hypot(...a);
  const hb = Math.max(1.5, (half * Math.hypot(...a)) / Math.hypot(...b));
  const corner = (s: number, t: number) => [0, 1, 2].map((k) => Math.round((M[k] + s * half * a[k] + t * hb * b[k]) * 10) / 10) as V3;
  return { t: "coord3", numbers: false, planes: [{ points: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], label: "E" }], points: [{ at: A, label: "A" }, { at: B, label: "B" }] };
}

/** Stufe 3: Spiegelrätsel. Laser von A über den Spiegel E nach B: T und Länge des Weges */
function geradeL3(rng: Rng): Draft {
  const { n, T, A, B, w, i, j, pic } = retry(() => {
    const n = pick(rng, MIRRORS);
    const w = randV(rng, -3, 3);
    if (isZeroV(w) || dotV(w, n) !== 0) return null;
    const i = randInt(rng, 1, 3), j = randInt(rng, 1, 3);
    if (i === j) return null;
    const T = randV(rng, -2, 3);
    const A = addV(T, mulV(subV(n, w), i)) as V3, B = addV(T, mulV(addV(n, w), j)) as V3;
    if (![...A, ...B].every((x) => Math.abs(x) <= 8) || isCollinear(subV(A, T), subV(B, T))) return null;
    const pic = laserPic(n, A, B, w, i, j);
    return clean(pic) ? { n, T, A, B, w, i, j, pic } : null;
  });
  const E: Pl = { n, d: dotV(n, T) };
  const Aq = subV(A, mulV(n, 2 * i)) as V3; // Spiegelpunkt von A
  const FA = subV(A, mulV(n, i)) as V3, FB = subV(B, mulV(n, j)) as V3;
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("A", A)}\\\\&${texPt("B", B)}\\end{aligned}`);
  const len2 = (i + j) ** 2 * (n2V(n) + n2V(w));
  const s1 = S("Ein Laserstrahl startet in A, trifft den Spiegel E im Punkt T und kommt nach B. Es gilt Einfallswinkel = Ausfallswinkel. Wo liegt T?",
    [given, pic, ptInput(T, { name: "T", wrongs: [
      { v: FA, message: "Das ist der Lotfußpunkt von A. Dort fiele der Strahl senkrecht ein und käme nach A zurück." },
      { v: FB, message: "Das ist der Lotfußpunkt von B. Von dort liefe der Strahl senkrecht nach B, käme aber nicht schräg von A." },
    ] })],
    "Wie weit stehen A und B vom Spiegel ab? Was muss für die beiden Winkel in T dann gelten?",
    "Stell dir vor, du stehst hinter dem Spiegel. Aus welchem Punkt scheint der Strahl zu kommen, der in B ankommt?", [
      W("Spiegelbild", "Der reflektierte Strahl sieht aus, als käme er aus dem Spiegelpunkt A′ von A. A′ liegt gleich weit hinter E.", texPt("A'", Aq)),
      W("Gerade durch A′ und B", "T liegt auf der Geraden von A′ nach B und in E.", texLine("h", Aq, subV(B, Aq))),
      W("Schnittpunkt", "Setze die Geradenpunkte in E ein. Der Parameter gibt T.", texPt("T", T)),
    ]);
  const s2 = S("Wie lang ist der ganze Weg von A über T nach B? Gib das Quadrat der Länge an.",
    [given, text("Länge² = ", N(len2, [mr(n2V(subV(B, A)), "Das ist das Quadrat der Luftlinie von A nach B. Der Laser läuft aber über den Spiegel.", 0), mr(n2V(subV(A, T)) + n2V(subV(B, T)), "Du hast die Quadrate addiert. Addiere erst die beiden Längen und quadriere dann.", 1)], { width: 4, signed: false }))],
    "Wie lang sind die beiden Stücke AT und TB? Vergleiche sie mit dem Abstand von A′ und B.",
    "Der Weg A, T, B ist genauso lang wie die Strecke von A′ nach B.", [
      W("Gerade Strecke", "Spiegeln ändert keine Länge. Darum ist AT gleich A′T und der ganze Weg ist die Strecke A′B.", `\\overrightarrow{A'B}=${texVec(subV(B, Aq))}`),
      W("Quadrat der Länge", "Addiere die Quadrate der Komponenten.", `\\left|\\overrightarrow{A'B}\\right|^{2}=${len2}`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-ebene-dach: Dachflächen, First und Walm

type Items = Extract<Content, { t: "sketch" }>["items"];
/** Giebelansicht (schematisch, nicht maßstäblich): Wände, Boden und optional das symmetrische Dach */
function gable(B: number, hl: number, hr: number, roofH: number | null): Content {
  const yl = 5, yr = hl === hr ? 5 : hr > hl ? 7.5 : 2.8;
  const items: Items = [
    { k: "line", from: [1, 0], to: [19, 0], color: "muted" },
    { k: "line", from: [5, 0], to: [5, yl], thick: true, label: `${hl} m`, side: "left" },
    { k: "line", from: [15, 0], to: [15, yr], thick: true, label: `${hr} m`, side: "right" },
    { k: "line", from: [5, -1], to: [15, -1], arrow: "both", label: `${B} m` },
  ];
  if (roofH !== null) items.push(
    { k: "line", from: [5, yl], to: [10, 11], color: "coral", thick: true },
    { k: "line", from: [10, 11], to: [15, yr], color: "coral", thick: true },
    { k: "line", from: [10, 0], to: [10, 11], dashed: true, label: `${roofH} m`, side: "right" },
  );
  return { t: "sketch", width: 20, height: 14, alt: `Haus von der Giebelseite. Breite ${B} m, linke Wand ${hl} m, rechte Wand ${hr} m${roofH !== null ? `, First in ${roofH} m Höhe` : ""}.`, items: items.map((it) => shift(it)) };
}
/** Skizzenkoordinaten um 1,5 nach oben (Platz für die Breitenangabe) */
function shift(it: Items[number]): Items[number] {
  return it.k === "line" ? { ...it, from: [it.from[0] as number, (it.from[1] as number) + 1.5], to: [it.to[0] as number, (it.to[1] as number) + 1.5] } : it;
}

const half = (x: number) => tn(x);

/** Steigung a : b der linken Fläche, Balkenende im Abstand q; die rechte Fläche steht senkrecht darauf */
const ROOFS: { a: number; b: number; q: number; B: number }[] = [1, 2].flatMap((c) =>
  [[2, 1, 1], [1, 2, 2], [3, 1, 1], [1, 3, 3]].flatMap(([a, b, q0]) => [5, 10, 15]
    .map((B) => ({ a, b, q: c * q0, B }))
    .filter(({ a, b, q, B }) => q < (B * b * b) / (a * a + b * b))));

/** Stufe 1: Dach mit rechtem Winkel am First: Der First liegt nicht in der Mitte */
function dachL1(rng: Rng): Draft {
  const { a, b, q, B } = pick(rng, ROOFS);
  const h = randInt(rng, 2, 4), m = a / b;
  const zq = h + (a * q) / b, xq = randInt(rng, 1, 6);
  const F1 = primitivePl({ n: [0, -a, b], d: h * b });
  const F2 = primitivePl({ n: [0, b, a], d: h * a + B * b });
  const xF = (B * b * b) / (a * a + b * b), H = h + m * xF;
  const info = `Haus von x₂ = 0 bis x₂ = ${B}. Beide Traufen liegen in ${h} m Höhe, der First läuft parallel zur x₁-Achse. Ein Balken endet in Q(${xq} | ${q} | ${fmt(zq)}) auf der linken Dachfläche F₁. Am First treffen sich die Dachflächen im rechten Winkel.`;
  const pic = gable(B, h, h, null);
  const opts = ["näher an der linken Wand", "genau in der Mitte", "näher an der rechten Wand"];
  const s0 = guess("Wo liegt der First?", [text(info), pic], opts, m > 1 ? 0 : 2);
  const s1 = S("Gib die Koordinatengleichung der linken Dachfläche F₁ an.",
    [text(info), pic, kg(F1, [{ is: "sameAs", n: [...F1.n], d: F1.d }], "der Dachfläche F₁", "F_1")],
    "F₁ beginnt an der Wand x₂ = 0 an der Traufe und geht durch Q. Wie viel steigt sie je Meter?",
    "x₁ kommt in der Gleichung nicht vor. Vergleiche Traufe und Q: Wie weit geht es nach innen, wie weit nach oben?", [
      W("Steigung", "Von der Traufe bis Q.", `\\frac{${tn(zq)}-${h}}{${q}}=${tn(m)}`),
      W("Koordinatenform", "Schreibe x₃ abhängig von x₂ auf und sortiere.", texPl(F1, "F_1")),
    ]);
  const s2 = S("Gib die Koordinatengleichung der rechten Dachfläche F₂ an.",
    [text(info), pic, kg(F2, [{ is: "sameAs", n: [...F2.n], d: F2.d }], "der Dachfläche F₂", "F_2")],
    "Was gilt für die Normalenvektoren, wenn zwei Ebenen im rechten Winkel aufeinanderstehen?",
    `F₂ hat einen Normalenvektor mit erster Komponente 0, der senkrecht auf dem von F₁ steht. Sie geht durch die Traufe bei x₂ = ${B}.`, [
      W("Senkrecht", "Die Normalenvektoren haben das Skalarprodukt 0.", `\\vec{n_2}=${texVec([0, b, a])}`),
      W("Traufe einsetzen", `Der Punkt (0 | ${B} | ${h}) liegt auf F₂.`, texPl(F2, "F_2")),
    ]);
  const s3 = S("Wo liegt der First? Gib seinen Abstand x₂ von der linken Wand und seine Höhe x₃ an.",
    [text(info), text("x₂ = ", N(xF, [mr(B / 2, "In der Mitte läge der First nur, wenn beide Flächen gleich steil wären.", 0)], { width: 3 }), "   x₃ = ", N(H, [mr(h + B / 2, "So hoch wäre der First bei zwei gleich steilen Flächen im rechten Winkel. F₁ und F₂ sind aber verschieden steil.", 1)], { width: 3 }))],
    "Der First liegt in beiden Dachflächen. Was muss also für x₂ und x₃ gelten?",
    "Löse die beiden Gleichungen von F₁ und F₂ gemeinsam.", [
      W("Beide Flächen", "Am First ist die Höhe von F₁ gleich der Höhe von F₂.", `${h}+\\frac{${a}}{${b}}\\cdot x_2=${h}+\\frac{${b}}{${a}}\\cdot (${B}-x_2)`),
      W("Lösen", "Der First liegt näher an der Wand mit der steileren Fläche.", `\\begin{aligned}x_2&=${tn(xF)}\\\\x_3&=${tn(H)}\\end{aligned}`),
    ]);
  return { steps: [s0, s1, s2, s3] };
}

/** Stufe 2: ungleich hohe Wände, gleiche Steigung: Wo liegt der First? */
function dachL2(rng: Rng): Draft {
  const B = pick(rng, [8, 10, 12, 14]), m = pick(rng, [1, 0.5]), dh = pick(rng, [-2, 2]);
  const hl = randInt(rng, 3, 5), hr = hl + dh;
  const s = (B + dh / m) / 2, H = hl + m * s;
  const right: Pl = m === 1 ? { n: [0, 1, 1], d: hr + B } : { n: [0, 1, 2], d: 2 * hr + B };
  const info = `Die linke Wand (x₂ = 0) ist ${hl} m hoch, die rechte Wand (x₂ = ${B}) ${hr} m. Beide Dachflächen steigen um ${fmt(m)} m je Meter nach innen.`;
  const pic = gable(B, hl, hr, null);
  const higher = dh > 0 ? "näher an der rechten Wand" : "näher an der linken Wand";
  const opts = ["näher an der linken Wand", "genau in der Mitte", "näher an der rechten Wand"];
  const s0 = guess("Wo liegt der First?", [text(info), pic], opts, opts.indexOf(higher));
  const s1 = S("Wo liegt der First? Gib seinen Abstand x₂ von der linken Wand und seine Höhe x₃ an.",
    [text(info), pic, text("x₂ = ", N(s, [mr(B / 2, "In der Mitte sind beide Flächen gleich weit gestiegen. Haben sie dann die gleiche Höhe?", 0)], { width: 3 }), "   x₃ = ", N(H, [mr(hl + (m * B) / 2, "Das wäre die Höhe in der Mitte. Von der rechten Wand aus kommst du dort nicht auf dieselbe Höhe.", 1)], { width: 3 }))],
    "Beide Flächen müssen am First dieselbe Höhe haben. Wie hoch ist jede Fläche im Abstand x₂ von der linken Wand?",
    `Von rechts aus ist der Weg zum First ${B} − x₂ lang.`, [
      W("Gleiche Höhe", "Am First ist die linke Höhe gleich der rechten Höhe.", `${hl}+${half(m)}x_2=${hr}+${half(m)}\\cdot (${B}-x_2)`),
      W("Lösen", "Der First liegt näher an der höheren Wand, weil die niedrigere Fläche länger steigen muss.", `\\begin{aligned}x_2&=${tn(s)}\\\\x_3&=${tn(H)}\\end{aligned}`),
    ]);
  const s2 = S("Gib die Koordinatengleichung der rechten Dachfläche F₂ an.",
    [text(info), kg(right, [{ is: "sameAs", n: [...right.n], d: right.d }], "der rechten Dachfläche", "F_2")],
    `F₂ beginnt bei x₂ = ${B} in ${hr} m Höhe. Wie viel steigt sie je Meter in Richtung First?`,
    "Schreibe zuerst x₃ abhängig von x₂ auf. Bringe dann alle Variablen auf eine Seite.", [
      W("Höhe", "Von der rechten Wand aus steigt F₂ nach innen.", `x_3=${hr}+${half(m)}\\cdot (${B}-x_2)`),
      W("Koordinatenform", "Sortiere nach x₂ und x₃.", texPl(right, "F_2")),
    ]);
  return { steps: [s0, s1, s2] };
}

/** Schematisches Walmdach (immer gleiche Proportionen, Maße nur als Text) */
function hipPic(L: number, Wd: number, h: number): Content {
  const [x, y, z0, z1] = [12, 8, 4, 7];
  const c = (a: number, b: number, z: number): V3 => [a, b, z];
  const verts = [c(0, 0, 0), c(x, 0, 0), c(x, y, 0), c(0, y, 0), c(0, 0, z0), c(x, 0, z0), c(x, y, z0), c(0, y, z0), c(y / 2, y / 2, z1), c(x - y / 2, y / 2, z1)];
  const faces = [[0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 9, 8], [5, 6, 9], [6, 7, 8, 9], [7, 4, 8]];
  return { t: "solid3d", alt: `Walmdach über einem Rechteck: ${L} m lang, ${Wd} m breit, Traufe in ${h} m Höhe.`, parts: [{ shape: "polyhedron", verts, faces }],
    dims: [{ from: [0, 0, 0], to: [x, 0, 0], text: `${L} m` }, { from: [x, 0, 0], to: [x, y, 0], text: `${Wd} m` }, { from: [0, 0, 0], to: [0, 0, z0], text: `${h} m` }], view: { az: 30, el: 24 } };
}

/** Stufe 3: Walmdach, alle vier Flächen gleich steil: Firstlänge, Höhe und Walmfläche */
function dachL3(rng: Rng): Draft {
  const Wd = pick(rng, [6, 8, 10]), L = Wd + pick(rng, [3, 4, 5, 6, 7]), h = randInt(rng, 3, 5), m = pick(rng, [1, 0.5]);
  const H = h + (m * Wd) / 2;
  const walm: Pl = m === 1 ? { n: [-1, 0, 1], d: h } : { n: [-1, 0, 2], d: 2 * h };
  const info = `Das Haus ist ${L} m lang (x₁ von 0 bis ${L}) und ${Wd} m breit. Die Traufe läuft rundherum in ${h} m Höhe. Alle vier Dachflächen steigen um ${fmt(m)} m je Meter.`;
  const pic = hipPic(L, Wd, h);
  const s0 = guess("Das Dach wird steiler gemacht. Was passiert mit der Länge des Firsts?", [text(info), pic], ["Der First wird kürzer.", "Der First bleibt gleich lang.", "Der First wird länger."], 1);
  const s1 = S("Wie lang ist der First?", [text(info), pic, text("Länge = ", N(L - Wd, [mr(L, "So lang ist das Haus. Am Ende laufen die Dachflächen aber schräg nach innen.", 0), mr(L - Wd / 2, "Du hast nur an einem Ende etwas abgezogen. Das Haus hat zwei Walmflächen.", 1)], { width: 3, signed: false }))],
    "Wie weit ist jedes Ende des Firsts von der kurzen Wand entfernt? Vergleiche mit dem Abstand von der langen Wand.",
    "Alle Flächen sind gleich steil und steigen bis zum First gleich hoch. Welche waagerechten Wege sind dafür nötig?", [
      W("Gleiche Wege", "Gleich steile Flächen brauchen für dieselbe Höhe denselben waagerechten Weg. Von den langen Wänden ist es die halbe Breite.", `\\frac{${Wd}}{2}=${Wd / 2}`),
      W("First", "An beiden Enden fehlt dieser Weg. Die Neigung kommt nicht vor.", `${L}-2\\cdot ${Wd / 2}=${L - Wd}`),
    ]);
  const s2 = S("In welcher Höhe liegt der First?", [text(info), text("Höhe = ", N(H, [mr(h + m * Wd, "Die Fläche steigt nur bis zur Mitte, nicht über die ganze Breite.", 0)], { width: 3, signed: false }))],
    "Wie weit geht eine lange Dachfläche waagerecht, bis sie den First erreicht?",
    `Vom Rand aus steigt die Fläche um ${fmt(m)} m je Meter. Addiere das zur Traufhöhe.`, [
      W("Höhe", "Bis zum First sind es waagerecht die halbe Breite.", `${h}+${tn(m)}\\cdot ${Wd / 2}=${tn(H)}`),
    ]);
  const s3 = S("Gib die Koordinatengleichung der Walmfläche an der kurzen Wand x₁ = 0 an.",
    [text(info), kg(walm, [{ is: "sameAs", n: [...walm.n], d: walm.d }], "der Walmfläche", "W")],
    "Diese Fläche steigt nur in x₁-Richtung. Welche Höhe hat sie an der Wand, und wie ändert sie sich?",
    "Schreibe x₃ abhängig von x₁ auf. x₂ kommt nicht vor.", [
      W("Höhe", "An der Wand x₁ = 0 liegt die Traufe.", `x_3=${h}+${tn(m)}\\cdot x_1`),
      W("Koordinatenform", "Bringe die Variablen auf eine Seite.", texPl(walm, "W")),
    ]);
  return { steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-ebene-zuordnen: Gleichung zur Ebene im Bild bauen

const axisPic = (E: Pl, extra: Partial<Extract<Content, { t: "coord3" }>> = {}): Content[] => planePic(E, { points: spurMarks(E), ...extra });

/** Gleichung zu einem Bild: jede Gleichung derselben Ebene zählt */
function fromPicture(E: Pl, pic: Content[], task: string, hint: string, retryHint: string, worked: Parameters<typeof S>[4], name = "der Ebene im Bild"): Step {
  return S(task, [...pic, kg(E, [{ is: "sameAs", n: [...E.n], d: E.d }], name)], hint, retryHint, worked);
}

/** Ebene durch die Achsenpunkte (null = Achse wird nicht geschnitten) */
function plByIcpt(t: (number | null)[]): Pl {
  const have = t.filter((x): x is number => x !== null);
  const p = have.reduce((a, b) => a * b, 1);
  const n = t.map((x) => (x === null ? 0 : p / x)) as V3;
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const k = [...n, p].reduce((a, b) => g(a, b), 0);
  return { n: n.map((x) => x / k) as V3, d: p / k };
}

/** Stufe 1: Ebene aus dem Bild, dann die parallele Ebene durch Q */
function zuordnenL1(rng: Rng): Draft {
  const [a, b, c] = shuffle(rng, [2, 3, 4]);
  const E1 = plByIcpt([a, b, c]);
  const { f, Q } = retry(() => {
    const f = pick(rng, [2, 3]);
    const Q = randV(rng, -3, 7);
    return dotV(E1.n, Q) === f * E1.d && Q.filter((x) => x !== 0).length >= 2 ? { f, Q } : null;
  });
  const F: Pl = { n: E1.n, d: f * E1.d };
  const s1 = fromPicture(E1, axisPic(E1), "Welche Ebene ist das? Lies das Bild und gib eine Gleichung an.",
    "Wo schneidet die Ebene die drei Achsen? Schreibe die drei Punkte auf.", "Jeder dieser Punkte erfüllt die Gleichung. Welche Zahlen vor x₁, x₂, x₃ passen zu allen drei Punkten?", [
      W("Achsenpunkte", "Lies die Stellen an den Achsen ab.", `S_1(${a}|0|0),\\ S_2(0|${b}|0),\\ S_3(0|0|${c})`),
      W("Gleichung", "Teile jede Variable durch ihren Abschnitt und setze 1.", `\\frac{x_1}{${a}}+\\frac{x_2}{${b}}+\\frac{x_3}{${c}}=1`),
      W("Koordinatenform", "Multipliziere mit dem gemeinsamen Nenner.", texPl(E1)),
    ]);
  const s2 = guess("Die Ebene F ist parallel zu E und geht durch Q. Wie ändern sich die Achsenabschnitte von E zu F?",
    [mt(`\\begin{aligned}&${texPl(E1)}\\\\&${texPt("Q", Q)}\\end{aligned}`)],
    ["Alle werden um gleich viele Einheiten länger.", "Alle werden mit demselben Faktor länger.", "Nur ein Abschnitt ändert sich."], 1);
  const s3 = S("Gib die Gleichung von F an. Mit welchem Faktor wachsen die Achsenabschnitte?",
    [mt(`\\begin{aligned}&${texPl(E1)}\\\\&${texPt("Q", Q)}\\end{aligned}`),
      kg(F, [{ is: "sameAs", n: [...F.n], d: F.d }], "der parallelen Ebene durch Q", "F"),
      text("Faktor: ", N(f, [mr(f * E1.d - E1.d, "Das ist der Unterschied der rechten Seiten. Gefragt ist, mal wie viel ein Abschnitt wird.", 0)], { width: 2 }))],
    "Was haben parallele Ebenen in ihren Gleichungen gemeinsam? Was ist noch unbekannt?",
    "Übernimm die linke Seite von E und setze Q ein. Vergleiche dann die Schnittpunkte mit der x₁-Achse.", [
      W("Linke Seite", "Parallele Ebenen haben denselben Normalenvektor.", `\\vec{n}=${texVec(E1.n)}`),
      W("Q einsetzen", "Daraus folgt die rechte Seite.", texPl(F, "F")),
      W("Faktor", "Die rechte Seite ist vervielfacht, also auch jeder Achsenabschnitt.", `\\frac{${F.d}}{${E1.d}}=${f}`),
    ]);
  return { steps: [s1, s2, s3] };
}

/** Stufe 2: Ebene durch eine Achse (kein Spurdreieck), dann Steckbrief */
function zuordnenL2(rng: Rng): Draft {
  const k = randInt(rng, 0, 2);
  const [i, j] = [0, 1, 2].filter((x) => x !== k);
  const P: V3 = [0, 0, 0];
  [P[i], P[j]] = retry(() => { const a = randInt(rng, 1, 4), b = randInt(rng, 1, 4); return a !== b ? [a, b] : null; });
  const nn: V3 = [0, 0, 0]; nn[i] = P[j]; nn[j] = -P[i];
  const E1: Pl = { n: primitiveVec(nn), d: 0 };
  const ax: V3 = [0, 0, 0]; ax[k] = 4;
  const pic1: Content[] = [{ t: "coord3", planes: [{ points: [[0, 0, 0], mulV(P, 1.5) as V3, addV(mulV(P, 1.5), ax) as V3, ax] }], points: [{ at: P, label: "P", guides: "path" }] }];
  const s1 = fromPicture(E1, [mt(texPt("P", P)), ...pic1], "Diese Ebene enthält eine Koordinatenachse und den Punkt P. Sie hat kein Spurdreieck. Gib eine Gleichung an.",
    "Welche Achse liegt in der Ebene? Geht sie dann durch den Ursprung?", `x${sub(k)} kommt nicht vor, und rechts steht 0. Welche Zahlen passen zu P?`, [
      W("Achse in der Ebene", `Die x${sub(k)}-Achse liegt in der Ebene. Darum fehlt x${sub(k)} und rechts steht 0.`, `d=0`),
      W("Punkt P", "Setze P ein und wähle die Zahlen so, dass 0 herauskommt.", texPl(E1)),
    ]);
  const k2 = randInt(rng, 0, 2);
  const [a2, b2] = [0, 1, 2].filter((x) => x !== k2);
  const { A, B, E2 } = retry(() => {
    const A = randV(rng, -2, 4), B = randV(rng, -2, 4);
    const da = B[a2] - A[a2], db = B[b2] - A[b2];
    if (da === 0 || db === 0) return null;
    const n: V3 = [0, 0, 0]; n[a2] = db; n[b2] = -da;
    const pn = primitiveVec(n);
    const d = dotV(pn, A);
    return d !== 0 && Math.abs(d) <= 20 ? { A, B, E2: { n: pn, d } } : null;
  });
  const u: V3 = [0, 0, 0]; u[k2] = 1;
  const s2a = guess("Ein Steckbrief: Ich bin parallel zu einer Achse und gehe durch A und B. Wie viele Ebenen passen?",
    [text(`Parallel zur x${sub(k2)}-Achse.`), mt(`\\begin{aligned}&${texPt("A", A)}\\\\&${texPt("B", B)}\\end{aligned}`)], ["keine", "genau eine", "unendlich viele"], 1);
  // zweiter Steckbrief: AC parallel zu einer Achse, entweder zur verlangten (unendlich viele) oder zu einer anderen (genau eine)
  const gleich = rng() < 0.5;
  const j3 = gleich ? k2 : pick(rng, [a2, b2]);
  const C = [...A] as V3; C[j3] += pick(rng, [-3, -2, 2, 3]);
  const count = selGap(["keine", "genau eine", "unendlich viele"], gleich ? 2 : 1, {
    0: "A und C sind nur zwei Punkte. Durch sie und eine Richtung gibt es immer mindestens eine Ebene.",
    ...(gleich ? { 1: "Vergleiche die Richtung von A nach C mit der Achse. Bekommst du damit zwei verschiedene Richtungen in der Ebene?" } : { 2: "Vergleiche die Richtung von A nach C mit der Achse. Sind es zwei verschiedene Richtungen?" }),
  });
  const s3 = S("Neuer Steckbrief: Ich bin parallel zu einer Achse und gehe durch A und C. Wie viele Ebenen passen?",
    [text(`Parallel zur x${sub(k2)}-Achse.`), mt(`\\begin{aligned}&${texPt("A", A)}\\\\&${texPt("C", C)}\\end{aligned}`), text("Es passen: ", count)],
    "Welche Richtungen stecken in der Ebene? Schreibe den Vektor von A nach C auf.",
    "Zwei verschiedene Richtungen und ein Punkt legen eine Ebene fest. Sind hier die beiden Richtungen verschieden?", [
      W("Richtungen", "In der Ebene liegen die Richtung der Achse und die von A nach C.", `\\overrightarrow{AC}=${texVec(subV(C, A))}`),
      wl("Anzahl", gleich ? "Beide Richtungen sind parallel. Die Gerade durch A und C läuft parallel zur Achse, und um sie lässt sich die Ebene drehen. Es passen unendlich viele." : "Die beiden Richtungen sind verschieden. Mit A ist die Ebene festgelegt. Es passt genau eine."),
    ]);
  const s2 = S("Gib die Gleichung der Ebene durch A und B an, die zur Achse parallel ist.",
    [text(`Parallel zur x${sub(k2)}-Achse.`), mt(`\\begin{aligned}&${texPt("A", A)}\\\\&${texPt("B", B)}\\end{aligned}`),
      kg(E2, [{ is: "contains", point: [...A] }, { is: "contains", point: [...B] }, { is: "parallelToLine", u: [...u] }], "dem Steckbrief")],
    "Welche Variable kommt in der Gleichung nicht vor?", "Es bleiben zwei Zahlen und die rechte Seite. A und B müssen beide die Gleichung erfüllen.", [
      W("Parallel", `Parallel zur x${sub(k2)}-Achse heißt: x${sub(k2)} fehlt.`, `n_${k2 + 1}=0`),
      W("Zwei Punkte", "A und B liefern die beiden übrigen Zahlen.", texPl(E2)),
    ]);
  return { steps: [s1, s2a, s2, s3] };
}

/** Stufe 3: regelmäßiges Sechseck im Würfel */
function zuordnenL3(rng: Rng): Draft {
  const a = pick(rng, [2, 4, 6]);
  const flip = pick(rng, [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  const m = a / 2;
  const off = pick(rng, [0, 1, 2]); // der Würfel darf um off in x₂-Richtung verschoben stehen
  const base: V3[] = [[a, m, 0], [m, a, 0], [0, a, m], [0, m, a], [m, 0, a], [a, 0, m]];
  const pts = base.map((p) => p.map((x, i) => (flip[i] ? a - x : x) + (i === 1 ? off : 0)) as V3);
  const n = flip.map((f) => (f ? -1 : 1)) as V3;
  const E: Pl = { n, d: dotV(n, pts[0]) };
  const pic: Content[] = [{ t: "coord3", segments: box3([0, off, 0], [a, a + off, a]), planes: [{ points: pts }], points: pts.map((p) => ({ at: p })) }];
  const s1 = fromPicture(E, pic, `Ein Würfel mit der Kante ${a} wird durchgeschnitten. Die Ecken des Sechsecks liegen in Kantenmitten. Welche Ebene ist das?`,
    "Wähle drei Ecken des Sechsecks und lies ihre Koordinaten ab. Was haben alle sechs Ecken gemeinsam?", "Probiere aus, was beim Zusammenzählen der Koordinaten (mit passenden Vorzeichen) für jede Ecke herauskommt.", [
      W("Ecken", "Jede Ecke liegt auf einer Würfelkante in der Mitte. Lies drei Ecken ab.", `(${pts[0].join("|")}),\\ (${pts[1].join("|")}),\\ (${pts[2].join("|")})`),
      W("Gleiche Summe", "Alle sechs Ecken ergeben dieselbe Zahl. Darum liegen sie in einer Ebene.", texPl(E)),
    ]);
  const s2 = S("Wie viele Ebenen schneiden den Würfel so in einem regelmäßigen Sechseck durch Kantenmitten?",
    [text("Anzahl = ", N(4, [mr(1, "Du hast eine gesehen. Drehe den Würfel: Wohin kann das Sechseck noch liegen?", 0), mr(8, "Je zwei gegenüberliegende Ecken gehören zum selben Sechseck.", 1), mr(6, "Zähle die Raumdiagonalen des Würfels, nicht die Flächen.", 1)], { width: 2 }))],
    "Welche Richtung steht senkrecht auf der Sechseckebene? Wie viele solche Richtungen hat ein Würfel?",
    "Das Sechseck steht senkrecht auf einer Raumdiagonalen. Zähle die Raumdiagonalen.", [
      W("Raumdiagonalen", "Jede Sechseckebene steht senkrecht auf einer der Raumdiagonalen und geht durch die Würfelmitte.", "4"),
    ]);
  return { steps: [s1, s2] };
}

export const knobelK12EbenenBlocks: BlockDef[] = [
  blk("knobel-ebene-bauen", (l, r) => (l === 1 ? bauenL1(r) : l === 2 ? bauenL2(r) : bauenL3(r))),
  blk("knobel-ebene-gerade", (l, r) => (l === 1 ? geradeL1(r) : l === 2 ? geradeL2(r) : geradeL3(r))),
  blk("knobel-ebene-dach", (l, r) => (l === 1 ? dachL1(r) : l === 2 ? dachL2(r) : dachL3(r))),
  blk("knobel-ebene-zuordnen", (l, r) => retry(() => {
    const d = l === 1 ? zuordnenL1(r) : l === 2 ? zuordnenL2(r) : zuordnenL3(r);
    return clean(...d.steps.flatMap((st) => st.content)) ? d : null;
  })),
];
