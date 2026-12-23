// Qualifikationsphase · Kapitel 6 (Ebenen und ihre Lagebeziehungen, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen:
// Koordinatengleichung mit Regeln (coordEq), Gerade mit Lage zur Ebene (lageGE), Vektoren mit Regel (vec).
// Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Rng, SelectGap } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, blk, mt, mx, text, tn, texPl, texPt, texVec, texLine, texDotBr, vecInput, ptInput, pick, coin, randInt, randV, retry, shuffle,
  addV, subV, mulV, dotV, n2V, isZeroV, isCollinear, primitiveVec, primitivePl, plFromNormal, anyPoint, spannPair, onPl, N, selGap, type Pl, type V3,
} from "./util-k12-k6";
import { randPl6 } from "./util-k12-k6a";
import { kgInput2, lgeInput } from "./util-k12-k6c";
import { S, wl, choiceOf, mr, poolChoice, type PO } from "./util-knobel-k12b";

const sub = (i: number) => "₁₂₃"[i];

/** Wie poolChoice, aber immer mit einem „Unendlich viele“-Ablenker: sonst wäre die richtige Option an ihrem Anfang erkennbar */
function countChoice(rng: Rng, rights: string[], twins: PO[], wrongs: PO[]) {
  const right = pick(rng, rights);
  return choiceOf(rng, right, [pick(rng, twins), ...shuffle(rng, wrongs).slice(0, 2)]);
}

// ===========================================================================
// knobel-ebene-bauen: Ebene nach Vorgaben bauen

const ICPT = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6];

/** Ebene mit den Achsenabschnitten a, b, c (Koordinatenform, gekürzt) */
function axisPlane(rng: Rng, not?: [number, number, number]): { a: number; b: number; c: number; E: Pl } {
  return retry(() => {
    const a = pick(rng, ICPT), b = pick(rng, ICPT), c = pick(rng, ICPT);
    if (new Set([a, b, c]).size < 3) return null;
    if (not && not[0] === a && not[1] === b && not[2] === c) return null;
    const E = primitivePl({ n: [b * c, a * c, a * b] as V3, d: a * b * c });
    return E.n.some((x) => Math.abs(x) > 12) ? null : { a, b, c, E };
  });
}

function bauenL1(rng: Rng): Draft {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const P = retry(() => { const p = randV(rng, -3, 4); return onPl(E, p) ? null : p; });
  const F = plFromNormal(E.n, P);
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("P", P)}\\end{aligned}`);
  const s1 = S("Gib die Koordinatengleichung einer Ebene F an, die durch P geht und zu E parallel, aber nicht dieselbe Ebene ist.",
    [given, kgInput2(F, [{ is: "parallelTo", n: [...E.n], d: E.d }, { is: "contains", point: [...P] }], { name: "F" })],
    "Was haben die Gleichungen paralleler Ebenen gemeinsam? Was muss sich ändern, damit P auf der Ebene liegt?",
    "Behalte die Zahlen vor x₁, x₂ und x₃. Setze die Koordinaten von P links ein und rechne aus, welche Zahl dann rechts stehen muss.", [
      W("Normalenvektor", "Parallele Ebenen haben denselben Normalenvektor. Nur die rechte Seite der Gleichung ist anders.", `\\vec{n}=${texVec(E.n)}`),
      W("Rechte Seite", "Die Punktprobe mit P liefert die rechte Seite von F.", `\\begin{aligned}d&=\\vec{n}\\cdot\\vec{P}=${texDotBr(E.n, P)}\\\\&=${tn(F.d)}\\end{aligned}`),
      W("Gleichung", "Jedes Vielfache dieser Gleichung beschreibt dieselbe Ebene F.", texPl(F, "F")),
    ]);
  const s2 = S("Welche Angaben reichen aus, um die Ebene F eindeutig festzulegen?", [poolChoice(rng, ["Ein Normalenvektor und ein Punkt der Ebene."], [
    { text: "Nur ein Normalenvektor.", message: "Der Normalenvektor gibt nur die Richtung vor. Alle parallelen Ebenen haben ihn. Was fehlt noch?" },
    { text: "Nur ein Punkt, der in der Ebene liegt.", message: "Durch einen Punkt gehen viele Ebenen mit verschiedener Richtung. Was fehlt noch?" },
    { text: "Nur die rechte Seite d der Koordinatengleichung.", message: "Mit d allein kennst du die Richtung nicht. Zu jedem Normalenvektor gibt es Ebenen mit diesem d." },
    { text: "Ein Punkt und die Richtung einer einzigen Geraden in der Ebene.", message: "Durch eine Gerade gehen viele Ebenen, sie lassen sich um die Gerade drehen." },
    { text: "Die Länge des Normalenvektors und sein Anfangspunkt.", message: "Die Länge des Normalenvektors sagt nichts über die Lage. Die Richtung des Normalenvektors zählt." },
  ])], "Was legt der Normalenvektor fest, und was legt ein Punkt der Ebene fest?", "Welche Eigenschaft der Ebene bestimmt der Normalenvektor, welche der Punkt?", [
    wl("Eindeutig", "Der Normalenvektor legt die Richtung der Ebene fest, ein Punkt ihre Lage. Beides zusammen bestimmt genau eine Ebene."),
  ]);
  return { steps: [s1, s2] };
}

function bauenL2(rng: Rng): Draft {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const P = randV(rng, -3, 4);
  const [a] = spannPair(E, rng, { max: 2 });
  const F = plFromNormal(a, P);
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("P", P)}\\end{aligned}`);
  const s1 = S("Gib die Koordinatengleichung einer Ebene F an, die durch P geht und senkrecht auf E steht.",
    [given, kgInput2(F, [{ is: "orthogonalTo", n: [...E.n] }, { is: "contains", point: [...P] }], { name: "F" })],
    `Zwei Ebenen stehen senkrecht aufeinander, wenn ihre Normalenvektoren es tun. Der Normalenvektor von E ist $\\vec{n}=${texVec(E.n)}$. Wie prüfst du, ob ein Vektor darauf senkrecht steht?`,
    "Wähle einen Vektor n′ mit n · n′ = 0 für den Normalenvektor von F. Setze dann die Koordinaten von P ein, um die rechte Seite zu finden.", [
      W("Normalenvektor", "F steht senkrecht auf E, wenn n′ senkrecht auf n steht. Dann ist das Skalarprodukt null.", `\\begin{aligned}\\vec{n}'\\cdot\\vec{n}&=${texDotBr(a, E.n)}\\\\&=0\\end{aligned}`),
      W("Rechte Seite", "Die Punktprobe mit P liefert die rechte Seite von F.", `\\begin{aligned}d&=\\vec{n}'\\cdot\\vec{P}=${texDotBr(a, P)}\\\\&=${tn(F.d)}\\end{aligned}`),
      W("Gleichung", "Dies ist ein mögliches F. Es gibt viele andere.", texPl(F, "F")),
    ]);
  const s2 = S("Wie viele Ebenen stehen senkrecht auf E und enthalten den Punkt P?", [countChoice(rng, ["Unendlich viele, denn viele Vektoren n′ stehen senkrecht auf n.", "Unendlich viele, denn n′ hat viele Richtungen."], [
    { text: "Unendlich viele, denn jede Ebene durch P steht senkrecht auf E.", message: "Nicht jede Ebene durch P steht senkrecht auf E, die zu E parallele zum Beispiel nicht. Welche Bedingung muss n′ erfüllen?" },
    { text: "Unendlich viele, denn die Länge von n′ ist frei wählbar.", message: "Ein längerer Normalenvektor mit gleicher Richtung gibt dieselbe Ebene. Worauf kommt es bei n′ an?" },
  ], [
    { text: "Genau eine, denn die Normalenrichtung n′ muss gleich n sein.", message: "Senkrechte Ebenen haben senkrechte Normalenvektoren, nicht gleiche. Wie viele Vektoren stehen senkrecht auf n?" },
    { text: "Genau zwei, eine auf jeder Seite von E.", message: "Seiten von E spielen hier keine Rolle. Zähle die möglichen Richtungen von n′." },
    { text: "Genau eine, weil sie durch die Lotgerade von P auf E und die Richtung von n bestimmt wird.", message: "Die Lotgerade liegt in jeder solchen Ebene, bestimmt sie aber nicht. Die Ebene lässt sich um sie drehen." },
    { text: "Keine, denn senkrechte Ebenen schneiden sich nie in P.", message: "Zwei senkrechte Ebenen schneiden sich in einer Geraden. P kann auf ihr liegen." },
    { text: "Genau drei, eine je Koordinatenebene.", message: "Die Koordinatenebenen haben mit der Aufgabe nichts zu tun. n′ hängt nur von n ab." },
    { text: "Genau eine, denn die Ebene muss durch P und senkrecht zu E zugleich gehen.", message: "Beide Bedingungen lassen noch viel Spielraum: Wie viele Richtungen n′ stehen senkrecht auf n?" },
  ])], "Gibt es nur einen Vektor, der auf n senkrecht steht?", "Stell dir vor, du drehst eine Tür um eine senkrechte Angel. Bleibt sie dabei senkrecht zum Boden?", [
    wl("Unendlich viele", "Viele Vektoren stehen senkrecht auf n. Jeder davon gibt mit P eine eigene Ebene, die senkrecht auf E steht."),
  ]);
  const s3 = S("Eine Gerade liegt in jeder dieser Ebenen F. Gib einen Richtungsvektor dieser Geraden an.",
    [given, vecInput(E.n, { lead: "\\vec{u}=", rule: { is: "collinear", to: [...E.n] } })],
    "Welche Punkte haben alle Ebenen F gemeinsam?", "Wähle zwei verschiedene Ebenen F aus Schritt 1 und überlege, wo sie sich schneiden.", [
      W("Lotgerade", "Jede Ebene, die senkrecht auf E steht, enthält die Gerade durch P, die senkrecht auf E steht. Ihre Richtung ist der Normalenvektor von E.", `\\vec{u}=\\vec{n}=${texVec(E.n)}`),
    ]);
  return { steps: [s1, s2, s3] };
}

function bauenL3(rng: Rng): Draft {
  const a = pick(rng, ICPT);
  const { u, nn } = retry(() => {
    const u = randV(rng, -2, 2);
    if (isZeroV(u)) return null;
    const [n1] = spannPair({ n: u, d: 0 }, rng, { max: 3 });
    return n1[0] !== 0 ? { u, nn: primitiveVec(n1) } : null;
  });
  const F = { n: nn, d: nn[0] * a };
  const s1 = S("Gib die Koordinatengleichung einer Ebene E an, die durch den Punkt S₁ auf der x₁-Achse geht und zur Geraden g parallel ist.",
    [mt(`\\begin{aligned}&${texPt("S_1", [a, 0, 0])}\\\\&${texLine("g", [0, 0, 0], u)}\\end{aligned}`), kgInput2(F, [{ is: "parallelToLine", u: [...u] }, { is: "contains", point: [a, 0, 0] }])],
    "Eine Ebene ist zu g parallel, wenn ihr Normalenvektor senkrecht auf dem Richtungsvektor von g steht. Wie findest du dann d?",
    "Wähle n mit n · u = 0 und setze die Koordinaten von S₁ ein, um die rechte Seite zu finden.", [
      W("Normalenvektor", "E ist parallel zu g, wenn n senkrecht auf u steht.", `\\vec{n}\\cdot\\vec{u}=${tn(dotV(nn, u))}`),
      W("Rechte Seite", "Die Punktprobe mit S₁ liefert d.", `d=\\vec{n}\\cdot\\vec{S_1}=${tn(F.d)}`),
      W("Gleichung", "Dies ist ein mögliches E. Es gibt viele andere.", texPl(F)),
    ]);
  const two = axisPlane(rng);
  const row = (name: string, tex: [string, string], v: number, miss: number, idx: number) => mx().t(`${name}\\left(${tex[0]}`).num(v, v !== miss ? [mr(miss, `Das ist die Zahl vor ${"x"}${sub(idx)}, nicht die Stelle auf der Achse. Setze die beiden anderen Variablen null und löse nach x${sub(idx)} auf.`, idx)] : [], { width: 3 }).t(`${tex[1]}\\right)`).done("left");
  const s2 = S("Eine andere Ebene ist durch ihre Gleichung gegeben. Wo schneidet sie die drei Koordinatenachsen?",
    [mt(texPl(two.E)), row("S_1", ["", "\\,|\\,0\\,|\\,0"], two.a, two.E.n[0], 0), row("S_2", ["0\\,|\\,", "\\,|\\,0"], two.b, two.E.n[1], 1), row("S_3", ["0\\,|\\,0\\,|\\,", ""], two.c, two.E.n[2], 2)],
    "Ein Punkt auf der x₁-Achse hat die Form (x₁ | 0 | 0). Was wird aus der Gleichung, wenn du x₂ = 0 und x₃ = 0 einsetzt?",
    "Löse die übrig gebliebene Gleichung mit einer Unbekannten nach dieser Unbekannten auf. Mache dasselbe für die beiden anderen Achsen.", [
      W("x₁-Achse", "Auf der x₁-Achse sind x₂ und x₃ null.", `\\begin{aligned}${tn(two.E.n[0])}\\cdot x_1&=${tn(two.E.d)}\\\\x_1&=${tn(two.a)}\\end{aligned}`),
      W("x₂-Achse", "Auf der x₂-Achse sind x₁ und x₃ null.", `\\begin{aligned}${tn(two.E.n[1])}\\cdot x_2&=${tn(two.E.d)}\\\\x_2&=${tn(two.b)}\\end{aligned}`),
      W("x₃-Achse", "Auf der x₃-Achse sind x₁ und x₂ null.", `\\begin{aligned}${tn(two.E.n[2])}\\cdot x_3&=${tn(two.E.d)}\\\\x_3&=${tn(two.c)}\\end{aligned}`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-ebene-gerade: Gerade nach Lage zur Ebene bauen

const slantDir = (rng: Rng, n: V3): V3 => retry(() => { const u = randV(rng, -2, 2); return !isZeroV(u) && dotV(u, n) !== 0 && !isCollinear(u, n) ? u : null; });
const parDir = (rng: Rng, E: Pl): V3 => { const [a, b] = spannPair(E, rng, { max: 2 }); return addV(mulV(a, pick(rng, [1, 2, -1])), mulV(b, pick(rng, [0, 1, -1]))); };

function geradeL1(rng: Rng): Draft {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const u1 = slantDir(rng, E.n), p1 = randV(rng, -3, 4);
  const u2 = retry(() => { const u = parDir(rng, E); return isZeroV(u) ? null : u; });
  const p2 = retry(() => { const p = randV(rng, -3, 4); return onPl(E, p) ? null : p; });
  const given = mt(texPl(E));
  const s1 = S("Gib eine Gerade g an, die E in genau einem Punkt schneidet, aber nicht senkrecht auf E steht.", [given, lgeInput("g", p1, u1, E, "intersectSlant")],
    `Eine Gerade schneidet E, wenn ihr Richtungsvektor nicht senkrecht auf $\\vec{n}=${texVec(E.n)}$ steht. Wann steht sie zusätzlich senkrecht auf E?`,
    "Bilde das Skalarprodukt aus deinem Richtungsvektor u und n. Es darf nicht 0 sein. Außerdem darf u kein Vielfaches von n sein.", [
      W("Richtungsvektor", "Das Skalarprodukt u · n ist ungleich 0, also schneidet die Gerade E. Weil u kein Vielfaches von n ist, steht sie nicht senkrecht auf E.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u1, E.n)}\\\\&=${tn(dotV(u1, E.n))}\\neq 0\\end{aligned}`),
      W("Gerade", "Als Stützvektor passt jeder Punkt.", texLine("g", p1, u1)),
    ]);
  const s2 = S("Gib eine Gerade h an, die E nicht schneidet.", [given, lgeInput("h", p2, u2, E, "parallel")],
    "Wie muss der Richtungsvektor von h zum Normalenvektor von E liegen, damit h die Ebene nie trifft? Was gilt außerdem für den Stützpunkt?",
    "Wähle zuerst u mit u · n = 0. Mache dann eine Punktprobe mit deinem Stützpunkt: Er darf nicht in E liegen.", [
      W("Richtungsvektor", "h verläuft parallel zu E, wenn u senkrecht auf n steht.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u2, E.n)}\\\\&=0\\end{aligned}`),
      W("Stützpunkt", "Läge der Stützpunkt in E, läge die ganze Gerade in E. Darum muss die Punktprobe misslingen.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(p2, E.n)}\\\\&=${tn(dotV(p2, E.n))}\\neq ${tn(E.d)}\\end{aligned}`),
    ]);
  return { steps: [s1, s2] };
}

function geradeL2(rng: Rng): Draft {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const S0 = retry(() => anyPoint(E, rng, -3, 4));
  const u1 = slantDir(rng, E.n), u2 = retry(() => { const u = parDir(rng, E); return isZeroV(u) ? null : u; });
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("S", S0)}\\end{aligned}`);
  const s1 = S("Gib eine Gerade g an, die E im Punkt S schneidet, aber nicht senkrecht auf E steht.", [given, lgeInput("g", S0, u1, E, "intersectSlant", S0)],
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
  const s3 = S("Welche Aussage gilt für den Richtungsvektor u jeder Geraden, die E in genau einem Punkt schneidet?", [poolChoice(rng, ["Das Skalarprodukt von u und n ist ungleich 0.", "Das Skalarprodukt u · n ist nicht 0."], [
    { text: "Das Skalarprodukt u · n ist gleich 0, denn die Gerade soll E treffen.", message: "Bei u · n = 0 läuft die Gerade parallel zu E oder liegt in E. Sie träfe E nicht in genau einem Punkt." },
    { text: "Der Vektor u ist ein Vielfaches von n.", message: "Das gilt nur für Geraden, die senkrecht auf E stehen. Auch schräge Geraden schneiden E." },
    { text: "Der Vektor u steht senkrecht auf einem Spannvektor von E.", message: "Das gilt für viele Geraden, auch für solche, die E nicht schneiden. Entscheidend ist das Skalarprodukt mit n." },
    { text: "Das Skalarprodukt u · n ist größer als 0.", message: "Auch ein negatives Skalarprodukt führt zu einem Schnittpunkt. Es kommt nur darauf an, ob es null ist." },
    { text: "Der Vektor u hat dieselbe Länge wie n.", message: "Die Länge von u spielt für die Lage keine Rolle, nur seine Richtung." },
  ])], "Vergleiche das Ergebnis deiner Probe aus Schritt 1 mit dem aus Schritt 2.", "Bei welchem Skalarprodukt verlässt die Gerade die Ebene, bei welchem nicht?", [
    wl("Schneiden", "Die Gerade verlässt die Ebene genau dann, wenn u nicht senkrecht auf n steht. Dann ist u · n ungleich 0."),
  ]);
  return { steps: [s1, s2, s3] };
}

function geradeL3(rng: Rng): Draft {
  const E = randPl6(rng, { nMax: 2, zeros: 1, primitive: true, dLo: -10, dHi: 10 });
  const { S0, Q, k } = retry(() => {
    const S0 = anyPoint(E, rng, -3, 3);
    if (!S0) return null;
    const k = pick(rng, [-2, -1, 1, 2]);
    const Q = addV(S0, mulV(E.n, k)) as V3;
    return Q.every((x) => Math.abs(x) <= 7) ? { S0, Q, k } : null;
  });
  const Qs = subV(S0, mulV(E.n, k)) as V3; // Spiegelpunkt
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("Q", Q)}\\end{aligned}`);
  const s1 = S("Gib eine Gerade g an, die durch Q geht und E rechtwinklig schneidet.", [given, lgeInput("g", Q, E.n, E, "intersectOrthogonal", S0)],
    `Wie muss der Richtungsvektor von g zum Normalenvektor $\\vec{n}=${texVec(E.n)}$ von E liegen, damit g senkrecht auf E steht?`,
    "Welche Richtung hat die kürzeste Verbindung von Q zur Ebene E?", [
      W("Richtungsvektor", "g steht senkrecht auf E, wenn die Richtung der Normalenvektor ist.", `\\vec{u}=\\vec{n}=${texVec(E.n)}`),
      W("Gerade", "Stützvektor ist der Ortsvektor von Q.", texLine("g", Q, E.n)),
    ]);
  const s2 = S("Wo durchstößt g die Ebene E? Gib den Punkt S an.", [given, ptInput(S0, { name: "S", wrongs: [{ v: Q, message: "Das ist der Punkt Q, von dem aus du startest. Gesucht ist der Punkt, an dem die Gerade E trifft." }] })],
    "Setze die Koordinaten eines Geradenpunktes in die Ebenengleichung ein. Welchen Wert muss der Parameter t haben?",
    "Schreibe jede Koordinate als Ausdruck in t. Setze sie in die Ebenengleichung ein und löse nach t auf. Setze dann t in die Gerade ein.", [
      W("Ansatz", "Jeder Punkt von g hat die Form Q + t · n. Er liegt in E, wenn die Gleichung von E erfüllt ist.", `\\begin{aligned}\\vec{n}\\cdot\\left(\\vec{Q}+t\\cdot\\vec{n}\\right)&=d\\\\${tn(dotV(E.n, Q))}+t\\cdot ${tn(n2V(E.n))}&=${tn(E.d)}\\end{aligned}`),
      W("Parameter", "Die Gleichung hat genau eine Lösung t.", `t=${tn(-k)}`),
      W("Punkt", "Setze t in die Geradengleichung ein.", texPt("S", S0)),
    ]);
  const s3 = S("Spiegle Q an der Ebene E. Gib den Spiegelpunkt Q′ an.", [given, ptInput(Qs, { name: "Q'", wrongs: [{ v: S0, message: "Das ist der Durchstoßpunkt S, der in der Mitte zwischen Q und Q′ liegt. Gesucht ist der Punkt auf der anderen Seite." }, { v: addV(Q, mulV(E.n, 2 * k)) as V3, message: "Dieser Punkt liegt auf derselben Seite von E wie Q. Der Spiegelpunkt liegt auf der anderen Seite." }] })],
    "Der Spiegelpunkt liegt auf g, auf der anderen Seite von E, so weit von E entfernt wie Q. Welcher Parameter t gehört zu Q, welcher zu S?",
    "Q und S liegen auf g. Wie viele Schritte in Richtung n führen von Q nach S? Wie viele führen dann von S bis zum Spiegelpunkt?", [
      W("Mitte", "S liegt in der Mitte zwischen Q und Q′. Darum gilt Q′ = 2 · S − Q.", `\\vec{Q'}=2\\cdot ${texVec(S0)}-${texVec(Q)}`),
      W("Spiegelpunkt", "Rechne komponentenweise.", texPt("Q'", Qs)),
    ]);
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-ebene-dach: Dachflächen und Dachkante

function dachL1(rng: Rng): Draft {
  const dirs: V3[] = [[1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 2, 0], [2, 1, 0], [1, -1, 0], [2, -1, 0], [1, -2, 0], [3, 1, 0]];
  // p₃ > 0: die Dachkante liegt über dem Boden
  const u = pick(rng, dirs), p: V3 = [randInt(rng, -3, 4), randInt(rng, -3, 4), randInt(rng, 2, 5)];
  const F1 = primitivePl(plFromNormal([u[1], -u[0], 1], p));
  const F2 = primitivePl(plFromNormal([u[1], -u[0], -1], p));
  const level = { n: [0, 0, 1], d: p[2] }; // die waagerechte Ebene durch g
  const g = mt(texLine("g", p, u));
  const rule1 = { is: "containsLine" as const, p: [...p], u: [...u], differ: level };
  const s1 = S("Die Gerade g ist eine Dachkante über dem Boden x₃ = 0. Gib die Koordinatengleichung einer Ebene F₁ an, die g enthält und nicht waagerecht ist. Das kann eine schräge Dachfläche oder eine senkrechte Wand sein.", [g, kgInput2(F1, rule1, { name: "F_1" })],
    "Der Normalenvektor der Ebene muss senkrecht auf dem Richtungsvektor von g stehen. Welche Ebene durch g ist waagerecht und zählt darum nicht?",
    "Wähle n mit n · u = 0 so, dass n nicht nur nach oben zeigt. Die rechte Seite findest du mit dem Stützpunkt von g.", [
      W("Normalenvektor", "F₁ enthält g, wenn der Normalenvektor senkrecht auf dem Richtungsvektor steht.", `\\begin{aligned}\\vec{n}\\cdot\\vec{u}&=${texDotBr([u[1], -u[0], 1], u)}\\\\&=0\\end{aligned}`),
      W("Rechte Seite", "Die Punktprobe mit dem Stützpunkt von g liefert d.", `\\begin{aligned}d&=\\vec{n}\\cdot\\vec{p}=${texDotBr([u[1], -u[0], 1], p)}\\\\&=${tn(dotV([u[1], -u[0], 1], p))}\\end{aligned}`),
    ]);
  const s2 = S("Gib eine zweite Ebene F₂ an, die ebenfalls g enthält. Sie soll nicht F₁ und nicht waagerecht sein.", [g, mt(texPl(F1, "F_1")), kgInput2(F2, [rule1, { is: "containsLine", p: [...p], u: [...u], differ: { n: [...F1.n], d: F1.d } }], { name: "F_2" })],
    "Ändere den Normalenvektor von F₁ so, dass er weiter senkrecht auf dem Richtungsvektor von g steht. Welche Komponente kannst du frei wählen?",
    "Die Komponente von n in Richtung x₃ darf sich ändern, weil u dort eine 0 hat. Danach brauchst du wieder die Punktprobe.", [
      W("Anderer Normalenvektor", "Weil u₃ = 0 ist, darfst du n₃ ändern und n · u bleibt 0.", `\\vec{n}_2=${texVec([u[1], -u[0], -1])}`),
      W("Gleichung", "Die Punktprobe mit dem Stützpunkt liefert die rechte Seite.", texPl(F2, "F_2")),
    ]);
  const s3 = S("Wie viele Ebenen enthalten die Gerade g?", [countChoice(rng, ["Unendlich viele, denn man kann jede Ebene um g drehen.", "Unendlich viele, denn man kann um g drehen."], [
    { text: "Unendlich viele, weil zu jedem Punkt von g eine eigene Ebene gehört.", message: "Jede Ebene, die g enthält, enthält alle Punkte von g. Ein einzelner Punkt legt keine eigene Ebene fest. Was unterscheidet die Ebenen?" },
  ], [
    { text: "Genau drei, F₁, F₂ und die waagerechte Ebene.", message: "Dreh eine Ebene um g, bis sie in eine neue Lage kommt. Das geht in jeder Stellung, nicht nur dreimal." },
    { text: "Genau drei, F₁, F₂ und die waagerechte Ebene, denn mehr Ebenen enthalten g nicht.", message: "Dreh eine Ebene um g, bis sie in eine neue Lage kommt. Das geht in jeder Stellung." },
    { text: "Genau eine, denn zwei Punkte von g legen sie fest.", message: "Eine Gerade legt keine Ebene fest, erst ein weiterer Punkt außerhalb von g tut es." },
    { text: "Genau zwei, die beiden Flächen eines Daches.", message: "Dreh eine Ebene um g, bis sie in eine neue Lage kommt. Das geht in jeder Stellung." },
    { text: "Keine, denn eine Gerade hat keine Fläche.", message: "Eine Ebene darf eine Gerade enthalten. Denke an ein aufgeschlagenes Buch mit g als Rücken." },
    { text: "Genau drei, je eine für jede Koordinatenebene.", message: "Die Koordinatenebenen enthalten g meist gar nicht. Wie viele Stellungen hat das Buch?" },
  ])], "Denke an ein aufgeschlagenes Buch: Der Rücken ist g. Wie viele Stellungen sind möglich?", "Welche Zahl im Normalenvektor kannst du verändern, ohne dass g die Ebene verlässt?", [
    wl("Ebenenbüschel", "Alle Ebenen, die g enthalten, bilden ein Büschel. Jede Drehung um g gibt eine neue Ebene."),
  ]);
  return { steps: [s1, s2, s3] };
}

/** Zwei Dachflächen mit gemeinsamer Kante: Kante p + t·u, Normalenvektoren senkrecht zu u */
function roofPair(rng: Rng, flat: boolean): { p: V3; u: V3; E1: Pl; E2: Pl } {
  return retry(() => {
    const u = flat ? (pick(rng, [[1, 0, 0], [0, 1, 0], [1, 1, 0], [1, -1, 0], [2, 1, 0], [1, 2, 0]]) as V3) : randV(rng, -2, 2, { maxZeros: 1 });
    if (isZeroV(u) || (!flat && u[2] === 0)) return null;
    const p = randV(rng, -2, 3);
    if (flat && p[2] < 1) return null;
    const [a, b] = spannPair({ n: u, d: 0 }, rng, { max: 3 });
    const n1 = primitiveVec(a), n2 = primitiveVec(addV(b, mulV(a, pick(rng, [0, 1, -1]))));
    if (isZeroV(n2) || isCollinear(n1, n2) || n1.some((x) => Math.abs(x) > 4) || n2.some((x) => Math.abs(x) > 4)) return null;
    return { p, u, E1: { n: n1, d: dotV(n1, p) }, E2: { n: n2, d: dotV(n2, p) } };
  });
}

function dachL2(rng: Rng): Draft {
  const horizontal = coin(rng);
  const { p, u, E1, E2 } = roofPair(rng, horizontal);
  const given = mt(`\\begin{aligned}&${texPl(E1, "F_1")}\\\\&${texPl(E2, "F_2")}\\end{aligned}`);
  const s1 = S("Zwei Dachflächen F₁ und F₂ treffen sich an der Dachkante. Gib einen Richtungsvektor der Dachkante an.", [given, vecInput(u, { lead: "\\vec{u}=", rule: { is: "orthogonal", to: [[...E1.n], [...E2.n]] } })],
    "Die Dachkante liegt in beiden Flächen. Wie muss ihr Richtungsvektor zu beiden Normalenvektoren liegen?",
    "Der Richtungsvektor steht auf beiden Normalenvektoren senkrecht. Mit dem Vektorprodukt der Normalenvektoren findest du einen solchen Vektor.", [
      W("Bedingung", "Die Kante liegt in F₁ und in F₂. Darum steht u senkrecht auf n₁ und auf n₂.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}_1&=0\\\\\\vec{u}\\cdot\\vec{n}_2&=0\\end{aligned}`),
      W("Ergebnis", "Das Vektorprodukt der Normalenvektoren erfüllt beides. Ein Vielfaches davon ist ebenfalls richtig.", `\\vec{u}=${texVec(u)}`),
    ]);
  const s2 = S("Gib den Ortsvektor eines Punktes an, der auf der Dachkante liegt.", [given, vecInput(p, { lead: "\\vec{x}=", rule: { is: "onLine", p: [...p], u: [...u] } })],
    "Ein Punkt der Dachkante liegt in beiden Flächen. Welche Gleichungen muss er erfüllen?",
    "Setze für eine Koordinate eine einfache Zahl ein und löse das Gleichungssystem aus F₁ und F₂ nach den anderen beiden.", [
      W("Gleichungssystem", "Ein Punkt der Dachkante erfüllt beide Ebenengleichungen.", `\\begin{aligned}${texPl(E1, "F_1")}\\\\${texPl(E2, "F_2")}\\end{aligned}`),
      W("Punkt", "Wähle eine Koordinate frei und berechne die beiden anderen. Dies ist ein möglicher Punkt.", texPt("P", p)),
    ]);
  const kanteRight = horizontal ? "Sie verläuft waagerecht, parallel zum Boden." : "Sie steigt oder fällt und schneidet den Boden in einem Punkt.";
  const s3 = S("Wie verläuft die Dachkante gegenüber der Bodenebene x₃ = 0?", [choiceOf(rng, kanteRight, [
    { text: horizontal ? "Sie steigt oder fällt und schneidet den Boden in einem Punkt." : "Sie verläuft waagerecht, parallel zum Boden.", message: horizontal ? "Prüfe die dritte Komponente deines Richtungsvektors. Ändert sich die Höhe?" : "Prüfe die dritte Komponente deines Richtungsvektors. Ist sie 0?" },
    { text: "Sie steht senkrecht auf dem Boden.", message: "Dann wäre u ein Vielfaches von (0 | 0 | 1). Vergleiche mit deinem Richtungsvektor." },
    { text: "Sie liegt ganz im Boden.", message: "Dann müsste ein Punkt der Kante die Höhe 0 haben und u₃ = 0 sein. Prüfe die dritte Koordinate deines Punktes." },
  ])], "Welche Komponente des Richtungsvektors gibt an, wie sich die Höhe beim Entlanggehen ändert?", "Vergleiche die dritte Komponente von u mit 0 und prüfe, ob u ein Vielfaches von (0 | 0 | 1) ist.", [
    wl("Höhe", horizontal ? "Die dritte Komponente von u ist gleich 0, die Höhe ändert sich nicht. Die Kante verläuft waagerecht." : "Die dritte Komponente von u ist ungleich 0, die Höhe ändert sich. Die Kante schneidet die Bodenebene."),
  ]);
  return { steps: [s1, s2, s3] };
}

function dachL3(rng: Rng): Draft {
  // Paar mit Kante, Paar parallel, Paar identisch
  const mk = (kind: "kante" | "parallel" | "gleich"): { E1: Pl; E2: Pl } => retry(() => {
    const E1 = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -10, dHi: 10 });
    if (kind === "kante") {
      const [a] = spannPair(E1, rng, { max: 2 });
      const n2 = primitiveVec(addV(a, mulV(E1.n, pick(rng, [0, 1]))));
      if (isZeroV(n2) || isCollinear(n2, E1.n)) return null;
      return { E1, E2: { n: n2, d: randInt(rng, -8, 8) } };
    }
    const k = pick(rng, [-2, 2, 3, -3]);
    const d2 = kind === "gleich" ? k * E1.d : k * E1.d + pick(rng, [-4, -2, 2, 4]);
    return { E1, E2: { n: mulV(E1.n, k) as V3, d: d2 } };
  });
  const order = shuffle(rng, ["kante", "parallel", "gleich"] as const);
  const pairs = order.map((k) => ({ k, ...mk(k) }));
  const names = ["1", "2", "3"];
  const rowsT = pairs.map((p, i) => [[`Paar ${names[i]}`], [`$${texPl(p.E1, "F_1")}$`], [`$${texPl(p.E2, "F_2")}$`]]);
  const table: Content = { t: "table", head: [[""], ["Fläche 1"], ["Fläche 2"]], rows: rowsT };
  const win = pairs.findIndex((p) => p.k === "kante");
  const msgFor = (k: string) => (k === "parallel" ? "Der Normalenvektor der zweiten Fläche ist ein Vielfaches des ersten, aber die rechten Seiten passen nicht dazu. Die Flächen sind parallel und treffen sich nie." : "Die zweite Gleichung ist ein Vielfaches der ersten. Beide beschreiben dieselbe Fläche, es gibt keine Kante.");
  const s1 = S("Drei Paare von Dachflächen. Bei welchem Paar gibt es eine Dachkante, an der sich die Flächen treffen?", [table, choiceOf(rng, `Paar ${names[win]}`,
    pairs.flatMap((p, i) => (p.k === "kante" ? [] : [{ text: `Paar ${names[i]}`, message: msgFor(p.k) }])), 0)],
    "Zwei Ebenen schneiden sich in einer Gerade, wenn ihre Normalenvektoren nicht in dieselbe Richtung zeigen. Vergleiche die Normalenvektoren.",
    "Ist ein Normalenvektor ein Vielfaches des anderen, sind die Flächen parallel oder gleich. Prüfe dann, ob die rechte Seite dasselbe Vielfache ist.", [
      ...pairs.map((p, j) => W(`Paar ${names[j]}`, j === 0 ? "Nur wenn die Normalenvektoren verschiedene Richtungen haben, schneiden sich die Ebenen. Hier die Normalenvektoren der Paare." : "Normalenvektoren dieses Paars.", `\\vec{n}_1=${texVec(p.E1.n)},\\ \\vec{n}_2=${texVec(p.E2.n)}`)),
      wl("Parallel oder gleich", "Bei einem Vielfachen entscheidet die rechte Seite: Dasselbe Vielfache bedeutet gleiche Ebene, sonst echt parallel."),
    ]);
  const w = pairs[win];
  const s2 = S(`Gib für Paar ${names[win]} einen Richtungsvektor der Dachkante an.`, [mt(`\\begin{aligned}&${texPl(w.E1, "F_1")}\\\\&${texPl(w.E2, "F_2")}\\end{aligned}`),
    vecInput(primitiveVec([w.E1.n[1] * w.E2.n[2] - w.E1.n[2] * w.E2.n[1], w.E1.n[2] * w.E2.n[0] - w.E1.n[0] * w.E2.n[2], w.E1.n[0] * w.E2.n[1] - w.E1.n[1] * w.E2.n[0]]), { lead: "\\vec{u}=", rule: { is: "orthogonal", to: [[...w.E1.n], [...w.E2.n]] } })],
    "Die Kante liegt in beiden Flächen. Wie muss u zu beiden Normalenvektoren liegen?", "Bilde das Vektorprodukt der beiden Normalenvektoren.", [
      W("Richtung", "Die Richtung der Kante steht senkrecht auf beiden Normalenvektoren.", "\\vec{u}=\\vec{n}_1\\times\\vec{n}_2"),
    ]);
  // Parameter: F1: n·x = d, F2: (a, k n2, k n3) · x = d2 mit d2 ≠ k d
  const base = retry(() => { const E = randPl6(rng, { nMax: 3, zeros: 0, primitive: true, dLo: -9, dHi: 9 }); return E.n[0] !== 0 ? E : null; });
  const k = pick(rng, [2, 3, -2]);
  const aVal = k * base.n[0];
  const d2 = k * base.d + pick(rng, [-3, 3, 5]);
  const s3 = S("Für welchen Wert von a haben die Flächen F₁ und F₂ keine Dachkante?", [mt(`\\begin{aligned}&${texPl(base, "F_1")}\\\\&F_2\\colon\\ a\\,x_1${k * base.n[1] < 0 ? "-" : "+"}${Math.abs(k * base.n[1]) === 1 ? "" : Math.abs(k * base.n[1])}x_2${k * base.n[2] < 0 ? "-" : "+"}${Math.abs(k * base.n[2]) === 1 ? "" : Math.abs(k * base.n[2])}x_3=${tn(d2)}\\end{aligned}`), text("a = ", N(aVal, base.n[0] !== aVal ? [mr(base.n[0], "So bleibt die erste Zahl gleich, aber x₂ und x₃ haben sich verändert. Alle drei Zahlen müssen mit demselben Faktor wachsen.", 0)] : [], { width: 3 }))],
    "Keine Kante gibt es nur, wenn die Flächen parallel sind. Welchen Faktor haben die Zahlen vor x₂ und x₃ gegenüber F₁?",
    "Muss die Zahl vor x₁ ebenfalls mit dem Faktor wachsen, damit die Normalenvektoren Vielfache sind?", [
      W("Faktor", "Die Zahlen vor x₂ und x₃ in F₂ sind der gleiche Faktor mal die Zahlen in F₁.", `k=${tn(k)}`),
      W("Wert für a", "Für parallele Flächen muss auch die Zahl vor x₁ mit diesem Faktor wachsen.", `a=${tn(k)}\\cdot ${tp0(base.n[0])}=${tn(aVal)}`),
      wl("Probe", "Die rechte Seite von F₂ ist nicht das k-fache der rechten Seite von F₁. Darum sind die Flächen parallel, aber nicht gleich."),
    ]);
  return { steps: [s1, s2, s3] };
}
const tp0 = (x: number) => (x < 0 ? `(${tn(x)})` : tn(x));

// ===========================================================================
// knobel-ebene-zuordnen: Gleichung und Lage der Ebene

type PType = { kind: "par-axis" | "cont-axis" | "par-plane" | "all" | "origin"; k: number };
const coef = (rng: Rng) => pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);

function makeEq(rng: Rng, t: PType): Pl {
  const nz = (): number => coef(rng);
  const dd = (): number => pick(rng, [-12, -8, -6, -4, -3, 3, 4, 6, 8, 12]);
  const n: V3 = [nz(), nz(), nz()];
  if (t.kind === "par-axis" || t.kind === "cont-axis") n[t.k] = 0;
  if (t.kind === "par-plane") { const keep = pick(rng, [1, 2, 3, -1, -2, -3]); n[0] = 0; n[1] = 0; n[2] = 0; n[t.k] = keep; }
  const d = t.kind === "cont-axis" || t.kind === "origin" ? 0 : t.kind === "par-plane" ? n[t.k] * pick(rng, [-3, -2, 2, 3, 4]) : dd();
  return { n, d };
}
const axisName = (k: number) => `$x_${k + 1}$-Achse`;
function describe(t: PType): string {
  switch (t.kind) {
    case "par-axis": return `Sie ist parallel zur $x_${t.k + 1}$-Achse, aber zu keiner Koordinatenebene.`;
    case "cont-axis": return `Sie enthält die $x_${t.k + 1}$-Achse.`;
    case "par-plane": return `Sie ist parallel zur $${["x_2x_3", "x_1x_3", "x_1x_2"][t.k]}$-Ebene.`;
    case "all": return "Sie schneidet alle drei Achsen, aber nicht im Ursprung.";
    default: return "Sie geht durch den Ursprung und enthält keine Achse.";
  }
}
function wrongMsg(E: Pl, chosen: PType): string {
  const zeros = E.n.map((x, i) => (x === 0 ? sub(i) : "")).filter(Boolean);
  switch (chosen.kind) {
    case "par-axis": case "cont-axis": {
      const k = chosen.k;
      if (zeros.length === 2) return chosen.kind === "par-axis" ? "In der Gleichung fehlen zwei Variablen. Dann ist die Ebene sogar zu einer Koordinatenebene parallel. Das schließt diese Beschreibung aus." : "Prüfe die rechte Seite. Geht die Ebene durch den Ursprung?";
      if (E.n[k] !== 0) return `In der Gleichung kommt $x_${k + 1}$ vor. Dann kann die Ebene nicht parallel zur ${axisName(k)} sein und sie nicht enthalten.`;
      return E.d === 0 ? `$x_${k + 1}$ fehlt in der Gleichung, das passt zu einer Richtung der Ebene entlang der ${axisName(k)}. Schau auf die rechte Seite: Geht die Ebene durch den Ursprung?` : `$x_${k + 1}$ fehlt in der Gleichung. Schau auf die rechte Seite: Geht die Ebene durch den Ursprung?`;
    }
    case "par-plane": return zeros.length === 2 ? "Bei einer Ebene parallel zu einer Koordinatenebene fehlen zwei Variablen. Prüfe, welche das sind." : `${zeros.length === 1 ? "In der Gleichung fehlt nur eine Variable." : "In der Gleichung kommen alle drei Variablen vor."} Bei einer Ebene parallel zu einer Koordinatenebene fehlen zwei.`;
    case "all": return E.d === 0 ? "Die rechte Seite ist 0. Dann geht die Ebene durch den Ursprung und die Achsen werden nicht in drei verschiedenen Punkten geschnitten." : `${zeros.length ? "Eine Variable fehlt in der Gleichung." : "Prüfe die rechte Seite."} Für drei verschiedene Schnittpunkte mit den Achsen müssen alle drei Variablen vorkommen und die rechte Seite darf nicht 0 sein.`;
    default: return E.d !== 0 ? "Prüfe die rechte Seite. Geht die Ebene durch den Ursprung, wenn dort keine 0 steht?" : "Prüfe, welche Variablen in der Gleichung fehlen. Enthält die Ebene vielleicht eine Achse?";
  }
}

function zuordnenGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const ks = shuffle(rng, [0, 1, 2]);
    const kinds: PType[] = level === 1
      ? [{ kind: "par-axis", k: ks[0] }, { kind: "par-plane", k: ks[1] }, { kind: "all", k: 0 }]
      : level === 2
        ? [{ kind: "par-axis", k: ks[0] }, { kind: "cont-axis", k: ks[1] }, { kind: "par-plane", k: ks[2] }, { kind: "all", k: 0 }]
        : [{ kind: "par-axis", k: ks[0] }, { kind: "cont-axis", k: ks[0] === ks[1] ? ks[2] : ks[1] }, { kind: "par-plane", k: ks[2] }, { kind: "all", k: 0 }, { kind: "origin", k: 0 }];
    const rows = shuffle(rng, kinds.map((t) => ({ t, E: makeEq(rng, t) })));
    const options = shuffle(rng, kinds.map(describe));
    const rowCells = rows.map((r, i) => {
      const msgs: Record<number, string> = {};
      options.forEach((o, j) => { const ct = kinds.find((t) => describe(t) === o)!; if (o !== describe(r.t)) msgs[j] = wrongMsg(r.E, ct); });
      const gap: SelectGap = selGap(options, options.indexOf(describe(r.t)), msgs);
      const row = r.t.kind === "par-plane" ? 1 : r.t.kind === "all" || r.t.kind === "origin" ? 2 : 0;
      gap.mistakes = gap.mistakes?.map((m) => ({ ...m, row }));
      return [[`$${texPl(r.E, `E_${i + 1}`)}$`], [gap]];
    });
    const table: Content = { t: "table", head: [["Gleichung"], ["Lage"]], rows: rowCells as Content extends { rows: infer R } ? R : never };
    return {
      steps: [S("Ordne jeder Ebene die passende Lage zu.", [text("Jede Beschreibung passt zu genau einer Ebene."), table],
        "Schau auf die Gleichung: Welche der drei Variablen kommen vor? Und was steht auf der rechten Seite?",
        "Fehlt eine Variable, ist die Ebene parallel zu der zugehörigen Achse oder enthält sie. Die rechte Seite entscheidet zwischen diesen beiden Fällen.", [
          wl("Variable fehlt", "Fehlt x₁, x₂ oder x₃, ist die Ebene parallel zur zugehörigen Achse. Steht rechts 0, enthält sie die Achse."),
          wl("Zwei Variablen fehlen", "Dann ist die Ebene parallel zu der Koordinatenebene, in der die fehlenden Variablen liegen."),
          wl("Alle Variablen", "Kommen alle drei vor, schneidet die Ebene jede Achse. Mit rechter Seite 0 geschieht das im Ursprung."),
        ])],
    };
  };
}

export const knobelK12EbenenBlocks: BlockDef[] = [
  blk("knobel-ebene-bauen", (l, r) => (l === 1 ? bauenL1(r) : l === 2 ? bauenL2(r) : bauenL3(r))),
  blk("knobel-ebene-gerade", (l, r) => (l === 1 ? geradeL1(r) : l === 2 ? geradeL2(r) : geradeL3(r))),
  blk("knobel-ebene-dach", (l, r) => (l === 1 ? dachL1(r) : l === 2 ? dachL2(r) : dachL3(r))),
  blk("knobel-ebene-zuordnen", (l, r) => zuordnenGen(l as 1 | 2 | 3)(r)),
];
