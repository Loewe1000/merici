// Qualifikationsphase · Kapitel 7 (Abstände und Winkel, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen:
// Zahlenlücken mit accept und distinct, Vektoren mit Winkelregel (vec angle), Koordinatengleichung mit Regel (coordEq).
// Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, MathContent, NumberGap, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, blk, mt, mx, text, tn, texPl, texPt, texVec, texLine, vecInput, ptInput, pick, randInt, randV, retry, shuffle,
  addV, subV, mulV, dotV, normV, n2V, isZeroV, gcdV, primitivePl, plFromNormal, permSign, N, type Pl, type V3,
} from "./util-k12-k6";
import { kgInput2 } from "./util-k12-k6c";
import { S, wl, choiceOf, mr, poolChoice } from "./util-knobel-k12b";

const sub = (i: number) => "₁₂₃"[i];
const rnd1 = (x: number) => Math.round(x * 10) / 10;

/** Punkt mit einer Lücke an der Stelle axis und Nullen sonst: P(☐ | 0 | 0) */
function axisPt(name: string, axis: number, g: NumberGap): MathContent {
  const f = mx().t(`${name}\\left(`);
  for (let i = 0; i < 3; i++) { if (i) f.t("\\,|\\,"); if (i === axis) f.gap(g); else f.t("0"); }
  return f.t("\\right)").done("left");
}

/** Normalenvektor mit ganzzahligem Betrag (3 oder 7), gewählte Komponente axis mit Betrag 1 (nur Betrag 3) */
function intNormal(rng: Rng, big: boolean): V3 {
  return big ? permSign(rng, [2, 3, 6]) : permSign(rng, [1, 2, 2]);
}

// ===========================================================================
// knobel-abstand-seiten: Punkte und Ebenen mit vorgegebenem Abstand

function seitenL1(rng: Rng): Draft {
  const n = intNormal(rng, false);
  const axes = [0, 1, 2].filter((i) => Math.abs(n[i]) === 1);
  const axis = pick(rng, axes);
  const d = randInt(rng, -6, 9);
  const k = pick(rng, [2, 3, 4, 5]);
  const E: Pl = { n, d };
  const t1 = (d + 3 * k) / n[axis], t2 = (d - 3 * k) / n[axis];
  const cond = `x = ${t1} or x = ${t2}`;
  const foot = d / n[axis];
  const g = (v: number): NumberGap => N(v, [mr(foot, "Dieser Punkt liegt selbst in E. Sein Abstand von E ist 0.", 0)], { width: 3, accept: cond, distinct: "p", acceptMessage: `Der Abstand dieses Punktes von E ist nicht ${k}.` });
  const given = mt(`\\begin{aligned}&${texPl(E)}\\end{aligned}`);
  const s1 = S(`Gib zwei verschiedene Punkte auf der x${sub(axis)}-Achse an, die von E den Abstand ${k} haben.`,
    [given, axisPt("P_1", axis, g(t1)), axisPt("P_2", axis, g(t2))],
    "Ein Punkt der Achse hat zwei Nullkoordinaten. Wie berechnest du den Abstand eines solchen Punktes von E, und wie lautet der Betrag von n?",
    "Der Betrag eines Ausdrucks lässt zwei Fälle zu. Welche zwei Gleichungen für die fehlende Koordinate ergeben sich?", [
      W("Abstandsformel", "Der Abstand eines Punktes von E ist der Betrag der Punktprobe geteilt durch den Betrag von n.", `d(P,E)=\\frac{\\left|\\vec{n}\\cdot\\vec{p}-d\\right|}{\\left|\\vec{n}\\right|}`),
      W("Betrag von n", "Der Normalenvektor hat einen ganzzahligen Betrag.", `\\left|\\vec{n}\\right|=\\sqrt{${n.map((x) => x * x).join("+")}}=3`),
      wl("Gleichung", `Die Punktprobe liefert für P einen Ausdruck in t. Der Abstand ${k} bedeutet, dass sein Betrag ${3 * k} ist. Das ergibt zwei Gleichungen.`),
      wl("Lösungen", `Beide Fälle liefern eine Lösung: t = ${tn(t1)} und t = ${tn(t2)}.`),
    ]);
  const s2 = S(`Für welchen Abstand von E gibt es auf der x${sub(axis)}-Achse genau einen Punkt?`, [poolChoice(rng, ["Nur für den Abstand 0, dort liegt der Schnittpunkt mit E."], [
    { text: `Nur für den Abstand ${k}, den du gerade benutzt hast.`, message: "Zu einem Abstand größer als 0 gehören zwei Punkte, einer auf jeder Seite von E." },
    { text: "Nur für die Abstände, die kleiner sind als der Betrag von n.", message: "Der Betrag von n legt die Abstände nicht fest. Wie weit kann ein Punkt der Achse von E entfernt sein?" },
    { text: "Für keinen Abstand, denn zu jedem Abstand gehören immer zwei verschiedene Punkte auf der Achse.", message: "Es gibt einen Abstand, bei dem beide Punkte zusammenfallen. Wo schneidet die Achse die Ebene E?" },
    { text: "Für jeden Abstand größer als 0.", message: "Prüfe an deinem Ergebnis: Wie viele Punkte hatten den Abstand aus Schritt 1?" },
    { text: "Nur für den Abstand 1.", message: "Der Abstand 1 ist nicht besonders. Auch dort liegt je ein Punkt auf jeder Seite von E." },
    { text: "Für keinen Abstand, denn es gibt immer zwei Punkte.", message: "Es gibt einen Abstand, bei dem beide Punkte zusammenfallen. Wo schneidet die Achse die Ebene E?" },
  ])], "Auf welchen Seiten von E kann ein Punkt mit einem bestimmten Abstand liegen? Wann fallen beide Seiten zusammen?", "Wo schneidet die Achse die Ebene E? Welchen Abstand hat dieser Punkt von E?", [
    wl("Zwei Seiten", "Zu jedem Abstand größer als 0 gehört je ein Punkt auf jeder Seite von E. Nur beim Schnittpunkt mit E (Abstand 0) fallen beide zusammen."),
  ]);
  return { steps: [s1, s2] };
}

function seitenL2(rng: Rng): Draft {
  const n = intNormal(rng, coinBig(rng));
  const len = n2V(n) === 9 ? 3 : 7;
  const d = randInt(rng, -8, 10);
  const k = pick(rng, [1, 2, 3]);
  const d1 = d + len * k, d2 = d - len * k;
  const cond = `x = ${d1} or x = ${d2}`;
  const eq = (v: number) => mx().t(`\\begin{aligned}F\\colon\\ &`).t(`${n.map((c, i) => (c === 0 ? "" : `${c < 0 ? "-" : i && n.slice(0, i).some((x) => x !== 0) ? "+" : ""}${Math.abs(c) === 1 ? "" : Math.abs(c)}x_${i + 1}`)).join("")}=`).gap(N(v, [mr(d, "Mit dieser Zahl ist F dieselbe Ebene wie E. Der Abstand der beiden Ebenen wäre 0.", 0)], { width: 3, accept: cond, distinct: "q", acceptMessage: `Der Abstand von F zu E ist ${k}? Prüfe: Der Abstand paralleler Ebenen ist der Unterschied der rechten Seiten geteilt durch den Betrag von n.` })).t("\\end{aligned}").done("left");
  const E: Pl = { n, d };
  const s1 = S(`Die Ebene F ist parallel zu E und hat von E den Abstand ${k}. Gib zwei verschiedene Möglichkeiten für die rechte Seite von F an.`,
    [mt(texPl(E)), eq(d1), eq(d2)],
    `Parallele Ebenen haben denselben Normalenvektor, nur die rechte Seite ist anders. Wie hängt der Abstand der beiden Ebenen mit dem Unterschied der rechten Seiten zusammen? Der Betrag von n ist ${len}.`,
    `Der Abstand ist der Unterschied der rechten Seiten geteilt durch den Betrag von n. Welche Unterschiede ergeben ${k}? Beachte, dass F auf beiden Seiten von E liegen kann.`, [
      W("Abstand paralleler Ebenen", "Der Abstand von F zu E ist der Betrag des Unterschieds der rechten Seiten geteilt durch den Betrag von n.", `d(E,F)=\\frac{\\left|d_F-d_E\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|d_F-${tn(d)}\\right|}{${len}}=${k}`),
      W("Beträge auflösen", `Der Betrag ist ${len * k} für zwei Zahlen. Das gibt zwei Möglichkeiten.`, `d_F-${tn(d)}=\\pm ${len * k}`),
      wl("Lösungen", `F liegt auf der einen oder auf der anderen Seite von E: ${tn(d1)} oder ${tn(d2)}.`),
    ]);
  const s2 = S("Zwei parallele Ebenen haben die Gleichungen n · x = d₁ und n · x = d₂. Wie lautet ihr Abstand?", [poolChoice(rng, ["$\\dfrac{|d_1-d_2|}{|\\vec{n}|}$"], [
    { text: "$\\dfrac{|d_1-d_2|}{|\\vec{n}|^{2}}$", message: "Prüfe mit n = (0 | 0 | 2): Die Ebenen 2x₃ = 2 und 2x₃ = 4 sind x₃ = 1 und x₃ = 2 mit Abstand 1. Was gibt diese Formel?" },
    { text: "$\\dfrac{|d_1-d_2|}{|\\vec{n}|+1}$", message: "Prüfe mit n = (0 | 0 | 1): Der Abstand von x₃ = 2 und x₃ = 5 ist 3. Was gibt diese Formel?" },
    { text: "$\\dfrac{|d_1+d_2|}{|\\vec{n}|}$", message: "Es kommt auf den Unterschied der rechten Seiten an, nicht auf die Summe. Gleiche Ebenen haben d₁ = d₂ und Abstand 0." },
    { text: "$\\dfrac{|d_1-d_2|}{2\\,|\\vec{n}|}$", message: "Prüfe mit n = (0 | 0 | 1): Der Abstand von x₃ = 2 und x₃ = 5 ist 3, nicht 1,5." },
    { text: "$\\dfrac{|d_1-d_2|}{\\vec{n}_1+\\vec{n}_2+\\vec{n}_3}$", message: "Im Nenner steht der Betrag des Normalenvektors, nicht die Summe seiner Komponenten." },
  ])], "Für n = (0 | 0 | 1) sind die Ebenen waagerecht. Wie groß ist der Abstand von x₃ = 2 und x₃ = 5?", "Was ändert sich, wenn du die Gleichung mit 2 multiplizierst? Der Abstand der Ebenen bleibt gleich.", [
    wl("Formel", "Der Unterschied der rechten Seiten gibt den Abstand nur, wenn n die Länge 1 hat. Sonst teilst du durch den Betrag von n."),
  ]);
  return { steps: [s1, s2] };
}
const coinBig = (rng: Rng) => rng() < 0.5;

function seitenL3(rng: Rng): Draft {
  const n = intNormal(rng, false);
  const D = pick(rng, [6, 12]);
  const d1 = randInt(rng, -6, 6) * 1;
  const d2 = d1 + 3 * D;
  const E1: Pl = { n, d: d1 }, E2: Pl = { n, d: d2 };
  const mid = d1 + (3 * D) / 2;
  const third = d1 + 2 * D;
  const given = mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`);
  const s1 = S("Gib den Abstand der beiden Ebenen E₁ und E₂ an.", [given, text("Abstand = ", N(D, [mr(3 * D, "Das ist der Unterschied der rechten Seiten. Teile noch durch den Betrag von n.", 0)], { width: 3, signed: false }))],
    "Beide Ebenen haben denselben Normalenvektor. Wie groß ist sein Betrag, und wie unterscheiden sich die rechten Seiten?", "Teile den Unterschied der rechten Seiten durch den Betrag von n.", [
      W("Betrag von n", "Der Normalenvektor hat einen ganzzahligen Betrag.", `\\left|\\vec{n}\\right|=\\sqrt{${n.map((x) => x * x).join("+")}}=3`),
      W("Abstand", "Die Ebenen sind parallel. Ihr Abstand ist der Unterschied der rechten Seiten durch den Betrag von n.", `d=\\frac{\\left|${tn(d2)}-${d1 < 0 ? `(${tn(d1)})` : tn(d1)}\\right|}{3}=${D}`),
    ]);
  const rule = (dd: number) => [{ is: "sameAs" as const, n: [...n], d: dd }];
  const s2 = S("Gib die Koordinatengleichung der Ebene M an, die genau in der Mitte zwischen E₁ und E₂ liegt.", [given, kgInput2({ n, d: mid }, rule(mid), { name: "M" })],
    "Die Mitte hat von beiden Ebenen denselben Abstand. Welche rechte Seite liegt in der Mitte zwischen den rechten Seiten von E₁ und E₂?",
    "Die Ebene M ist parallel zu E₁ und E₂. Ändere nur die rechte Seite: Wie weit müssen die beiden Werte von ihr entfernt sein?", [
      W("Parallel", "M hat denselben Normalenvektor wie E₁ und E₂.", `\\vec{n}=${texVec(n)}`),
      W("Rechte Seite", "Die rechte Seite von M liegt in der Mitte der rechten Seiten von E₁ und E₂.", `d_M=\\frac{${tn(d1)}+${d2 < 0 ? `(${tn(d2)})` : tn(d2)}}{2}=${tn(mid)}`),
    ]);
  const s3 = S("Gib die Koordinatengleichung der Ebene T an, die zwischen E₁ und E₂ liegt und von E₁ doppelt so weit entfernt ist wie von E₂.", [given, kgInput2({ n, d: third }, rule(third), { name: "T" })],
    "Wie viele gleich große Teile hat der Abstand zwischen E₁ und E₂, wenn du ihn in der Entfernung von E₁ zu T und von T zu E₂ aufteilst?",
    "Der Abstand zu E₁ ist zwei Teile, der zu E₂ ein Teil. Wie viele Teile sind es zusammen, und welchen Anteil des Weges von E₁ nach E₂ legst du bis T zurück?", [
      W("Aufteilen", "T teilt den Abstand von E₁ nach E₂ im Verhältnis 2 : 1. Von E₁ aus legst du zwei Drittel des Weges zurück.", `\\frac{2}{3}\\cdot ${D}=${(2 * D) / 3}`),
      W("Rechte Seite", "Die rechte Seite ändert sich im gleichen Anteil, weil sich n nicht ändert.", `d_T=${tn(d1)}+\\frac{2}{3}\\cdot ${tn(d2 - d1)}=${tn(third)}`),
    ]);
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-lot-weg: der kürzeste Weg von einem Punkt zu einer Geraden

/** w ⟂ u mit ganzzahligem Betrag (integer) oder ganzzahligem Quadrat des Betrags (sonst), Betrag mindestens 3 */
function lotVecs(u: V3, integer: boolean): V3[] {
  const out: V3[] = [];
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) for (let c = -6; c <= 6; c++) {
    const w: V3 = [a, b, c];
    if (isZeroV(w) || dotV(w, u) !== 0 || w.filter((x) => x !== 0).length < 2) continue;
    const q = n2V(w), r = Math.round(Math.sqrt(q));
    if (integer ? r * r === q && r >= 3 : r * r !== q && q >= 5 && q <= 40) out.push(w);
  }
  return out;
}

interface Lot { A: V3; u: V3; F: V3; P: V3; tF: number; w: V3 }
function lotData(rng: Rng, level: 1 | 2 | 3): Lot {
  return retry(() => {
    const u: V3 = level === 1 ? (pick(rng, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) as V3) : randV(rng, -2, 2, { maxZeros: 1 });
    if (isZeroV(u) || gcdV(u) !== 1) return null;
    const A = randV(rng, -3, 3);
    const tF = pick(rng, [-2, -1, 1, 2]);
    const F = addV(A, mulV(u, tF)) as V3;
    const c = lotVecs(u, level < 3);
    if (!c.length) return null;
    const w = pick(rng, c);
    const P = addV(F, w) as V3;
    return P.every((x) => Math.abs(x) <= 9) ? { A, u, F, P, tF, w } : null;
  });
}

function lotGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { A, u, F, P, w, tF } = lotData(rng, level);
    const d2 = n2V(w);
    const given = mt(`\\begin{aligned}&${texLine("g", A, u)}\\\\&${texPt("P", P)}\\end{aligned}`);
    const PA = subV(A, P);
    const s1 = S("Der Lotfußpunkt F ist der Punkt von g, der P am nächsten liegt. Gib F an.",
      [given, ptInput(F, { name: "F", wrongs: [{ v: A, message: "Das ist der Stützpunkt der Geraden. Er muss nicht der Punkt sein, der P am nächsten liegt." }] })],
      "Der Weg von P zum nächsten Punkt von g steht senkrecht auf g. Was bedeutet das für das Skalarprodukt aus dem Verbindungsvektor und dem Richtungsvektor?",
      "Schreibe die Punkte von g mit t und bilde den Verbindungsvektor von P zu so einem Punkt. Sein Skalarprodukt mit u soll 0 sein.", [
        W("Ansatz", "Ein Punkt von g hat die Form A + t · u. Der Weg von P dorthin soll senkrecht auf u stehen.", `\\left(\\vec{A}+t\\cdot\\vec{u}-\\vec{P}\\right)\\cdot\\vec{u}=0`),
        W("Parameter", "Die Gleichung hat genau eine Lösung t. Mit ihr bekommst du den Fußpunkt.", `t=${tn(((P[0] - A[0]) * u[0] + (P[1] - A[1]) * u[1] + (P[2] - A[2]) * u[2]) / n2V(u))}`),
        W("Fußpunkt", "Setze t in die Geradengleichung ein.", texPt("F", F)),
      ]);
    const dist = Math.sqrt(d2);
    const steps = [s1];
    if (level < 3) {
      steps.push(S("Wie lang ist der kürzeste Weg von P zu g? Das ist der Abstand von P und F.", [given, text("Abstand = ", N(dist, Number.isInteger(Math.sqrt(n2V(PA))) && n2V(PA) !== d2 ? [mr(Math.sqrt(n2V(PA)), "Das ist der Abstand von P zum Stützpunkt A, nicht zum Fußpunkt. Gesucht ist der kürzeste Weg.", 0)] : [], { width: 3, signed: false }))],
        "Der Abstand ist die Länge des Verbindungsvektors von P zu F. Wie berechnest du die Länge eines Vektors im Raum?", "Bilde den Vektor von F nach P und berechne seine Länge mit dem Betrag.", [
          W("Verbindungsvektor", "Von F nach P führt dieser Vektor.", `\\overrightarrow{FP}=${texVec(w)}`),
          W("Länge", "Der Abstand ist der Betrag des Vektors.", `\\left|\\overrightarrow{FP}\\right|=\\sqrt{${w.map((x) => `${x < 0 ? `(${x})` : x}^{2}`).join("+")}}=${tn(dist)}`),
        ]));
    } else {
      steps.push(S("Berechne das Quadrat des Abstands von P und g.", [given, text("Abstand² = ", N(d2, [mr(Math.sqrt(d2), "Das ist die Wurzel. Gefragt ist das Quadrat des Abstands, also die Summe der Quadrate der Komponenten.", 0)], { width: 3, signed: false }))],
        "Der Abstand ist die Länge des Verbindungsvektors von F nach P. Wie hängt das Quadrat der Länge mit den Komponenten zusammen?", "Quadriere jede Komponente von FP und addiere. Die Wurzel brauchst du nicht zu ziehen.", [
          W("Verbindungsvektor", "Von F nach P führt dieser Vektor.", `\\overrightarrow{FP}=${texVec(w)}`),
          W("Quadrat der Länge", "Das Quadrat der Länge ist die Summe der Quadrate der Komponenten.", `\\left|\\overrightarrow{FP}\\right|^{2}=${w.map((x) => `${x < 0 ? `(${x})` : x}^{2}`).join("+")}=${d2}`),
        ]));
    }
    if (level >= 2) {
      const k = [level === 2 ? 1 : 2, 3].find((kk) => tF + kk !== 0)!;
      const Q = addV(F, mulV(u, k)) as V3;
      const pq2 = d2 + k * k * n2V(u);
      steps.push(S(`Q ist ein anderer Punkt von g. Wie groß ist das Quadrat des Abstands von P und Q?`, [given, mt(texPt("Q", Q)), text("|PQ|² = ", N(pq2, [mr(d2, "Das ist der Abstand² von P und F. Der Weg von P nach Q ist länger, weil er noch ein Stück an g entlangführt.", 0)], { width: 3, signed: false }))],
        "Berechne den Verbindungsvektor von P nach Q. Wie berechnest du das Quadrat seiner Länge?", "Quadriere jede Komponente von PQ und addiere sie.", [
          W("Verbindungsvektor", "Von P nach Q führt dieser Vektor.", `\\overrightarrow{PQ}=${texVec(subV(Q, P))}`),
          W("Quadrat der Länge", "Das Quadrat der Länge ist die Summe der Quadrate der Komponenten.", `\\left|\\overrightarrow{PQ}\\right|^{2}=${subV(Q, P).map((x) => `${x < 0 ? `(${x})` : x}^{2}`).join("+")}=${pq2}`),
        ]));
      // Ein Ablenker nennt ebenfalls den rechten Winkel, sonst verrät schon dieses Wort die richtige Option
      const right = pick(rng, ["$PF$ steht senkrecht auf g, und $PQ$ ist die Hypotenuse im Dreieck PFQ.", "$PF$ steht senkrecht auf g, $PQ$ ist die Hypotenuse."]);
      const angle = pick(rng, [
        { text: "$PF$ steht senkrecht auf g, und $PQ$ ist eine Kathete im Dreieck PFQ.", message: "Die Katheten liegen am rechten Winkel. Liegt PQ am Winkel bei F oder ihm gegenüber?" },
        { text: "$PQ$ steht senkrecht auf g, und $PF$ ist die Hypotenuse im Dreieck PFQ.", message: "Prüfe, wo der rechte Winkel liegt. Welche Strecke steht senkrecht auf g?" },
      ]);
      const others = shuffle(rng, [
        { text: "Q liegt weiter vom Stützpunkt A entfernt als F, darum ist der Weg länger.", message: "Der Stützpunkt spielt keine Rolle. Entscheidend ist der rechte Winkel bei F." },
        { text: "Der Weg zum Stützpunkt A ist immer der kürzeste Weg zu g.", message: "A ist nur ein beliebiger Punkt von g. Der kürzeste Weg führt zum Fußpunkt." },
        { text: "Q hat größere Koordinaten als F.", message: "Größere Koordinaten sagen nichts über den Abstand. Entscheidend ist die Lage zu P." },
        { text: "Je weiter ein Punkt von g vom Ursprung entfernt ist, desto länger der Weg zu P.", message: "Der Ursprung spielt keine Rolle. Es geht um die Entfernung zu P." },
        { text: "Das gilt nur für diesen einen Punkt Q, bei anderen kann es anders sein.", message: "Es gilt für jeden Punkt von g außer F. Überlege, was für jeden Punkt Q im Dreieck PFQ gleich ist." },
      ]).slice(0, 2);
      steps.push(S("Warum ist der Weg von P nach Q länger als der von P nach F?", [choiceOf(rng, right, [angle, ...others])], "Skizziere das Dreieck aus P, F und Q. Wie liegt die Strecke von P nach F zur Geraden g?", "Was sagt der Satz des Pythagoras über die Seiten dieses Dreiecks?", [
        wl("Hypotenuse", `Im Dreieck PFQ ist der Winkel bei F ein rechter. Die Hypotenuse PQ ist länger als die Kathete PF. Auch die Zahlen zeigen es: ${pq2} > ${d2}.`),
      ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-winkel-gerade-ebene: eine Gerade, die E unter dem Winkel φ schneidet

/** ganzzahlige Richtungsvektoren (Komponenten −3 … 3, teilerfremd, erste Komponente ≠ 0 positiv), die mit n den Winkel deg bilden */
function dirsWithAngle(n: V3, deg: number): V3[] {
  const c2 = Math.cos((deg * Math.PI) / 180) ** 2;
  const out: V3[] = [];
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) {
    const v: V3 = [a, b, c];
    if (isZeroV(v) || gcdV(v) !== 1) continue;
    const first = v.find((x) => x !== 0)!;
    if (first < 0) continue;
    if (Math.abs(dotV(v, n) ** 2 / (n2V(v) * n2V(n)) - c2) < 1e-9) out.push(v);
  }
  return out;
}

function winkelData(rng: Rng, level: 1 | 2 | 3): { E: Pl; phi: number; sols: V3[] } {
  return retry(() => {
    const n: V3 = level === 1 ? (pick(rng, [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) as V3) : randV(rng, -2, 2, { maxZeros: 1 });
    if (isZeroV(n) || gcdV(n) !== 1) return null;
    const phi = pick(rng, level === 1 ? [30, 45, 60] : [30, 45, 60]);
    const sols = dirsWithAngle(n, 90 - phi);
    if (sols.length < (level === 1 ? 2 : 3)) return null;
    const E = primitivePl(plFromNormal(n, randV(rng, -3, 4)));
    return { E, phi, sols };
  });
}

function winkelGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { E, phi, sols } = winkelData(rng, level);
    const n = E.n;
    const sol = pick(rng, sols);
    const given = mt(texPl(E));
    const rule = { is: "angle" as const, to: [...n], deg: 90 - phi, acute: true };
    const s1 = S(`Gib einen Richtungsvektor u einer Geraden an, die E unter dem Winkel ${phi}° schneidet.`, [given, vecInput(sol, { lead: "\\vec{u}=", rule })],
      "Der Winkel zwischen Gerade und Ebene und der spitze Winkel zwischen den Richtungen von u und n ergeben zusammen 90°. Welchen spitzen Winkel müssen u und n also einschließen?",
      `Suche kleine ganze Zahlen für u, sodass der Winkel zwischen u und $\\vec{n}=${texVec(n)}$ stimmt. Prüfe mit dem Skalarprodukt und den Beträgen.`, [
        W("Winkel zu n", `Die Gerade schneidet E unter ${phi}°. Also schließen die Richtungen von u und n den spitzen Winkel α = ${90 - phi}° ein.`, `\\alpha=90^\\circ-\\varphi=${90 - phi}^\\circ`),
        W("Probe", "Mit dem Skalarprodukt lässt sich der Winkel prüfen. Dies ist ein möglicher Vektor.", `\\sin\\varphi=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=\\frac{${Math.abs(dotV(sol, n))}}{\\sqrt{${n2V(sol)}}\\cdot\\sqrt{${n2V(n)}}}`),
      ]);
    const steps = [s1];
    if (level === 1) {
      const s2 = S("Welche Formel gilt für den Winkel φ zwischen einer Geraden mit Richtungsvektor u und einer Ebene mit Normalenvektor n?", [poolChoice(rng, ["$\\sin\\varphi=\\dfrac{|\\vec{u}\\cdot\\vec{n}|}{|\\vec{u}|\\cdot|\\vec{n}|}$", "$\\sin\\varphi=\\dfrac{|\\vec{u}\\cdot\\vec{n}|}{|\\vec{u}||\\vec{n}|}$", "$\\sin\\varphi=\\left|\\dfrac{\\vec{u}\\cdot\\vec{n}}{|\\vec{u}|\\cdot|\\vec{n}|}\\right|$"], [
        { text: "$\\cos\\varphi=\\dfrac{|\\vec{u}\\cdot\\vec{n}|}{|\\vec{u}|\\cdot|\\vec{n}|}$", message: "Prüfe diese Formel mit φ = 0° (Gerade parallel zur Ebene) und mit φ = 90° (Gerade senkrecht). Was ergibt sie?" },
        { text: "$\\sin\\varphi=\\dfrac{\\vec{u}\\cdot\\vec{n}}{|\\vec{u}|+|\\vec{n}|}$", message: "Im Nenner steht das Produkt der Beträge, nicht die Summe." },
        { text: "$\\tan\\varphi=|\\vec{u}\\cdot\\vec{n}|$", message: "Der Tangens kommt hier nicht vor. Beim Skalarprodukt teilst du durch die Beträge." },
        { text: "$\\cos\\varphi=\\dfrac{\\vec{u}\\cdot\\vec{n}}{|\\vec{u}|\\cdot|\\vec{n}|}$", message: "Setze φ = 0° ein: Die Gerade liegt parallel zur Ebene. Was müsste dann der Bruch ergeben?" },
      ])], "Steht u senkrecht auf n, liegt die Gerade parallel zur Ebene. Welchen Wert muss die Formel dann haben?", "Welchen Wert muss der Bruch haben, wenn die Gerade parallel zu E ist, und welchen, wenn sie senkrecht darauf steht?", [
        wl("Probe", "Parallel (φ = 0°) heißt u · n = 0, der Bruch ist 0. Senkrecht (φ = 90°) heißt u ein Vielfaches von n, der Bruch ist 1. Das passt zum Sinus."),
      ]);
      steps.unshift(s2);
    } else {
      const other = shuffle(rng, sols.filter((v) => !(v[0] === sol[0] && v[1] === sol[1] && v[2] === sol[2])))[0] ?? sol;
      const nots = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12].map((f) => mulV(sol, f) as number[]);
      if (sol.every((x) => x % 2 === 0)) nots.push(mulV(sol, 0.5) as number[], mulV(sol, -0.5) as number[]);
      steps.push(S("Gib eine weitere Gerade an, die E unter demselben Winkel schneidet. Ihr Richtungsvektor soll nicht nur ein Vielfaches von u sein.", [given, mt(`\\vec{u}=${texVec(sol)}`), vecInput(other, { lead: "\\vec{v}=", rule, not: nots })],
        "Drehst du u um die Gerade durch n, bleibt der Winkel zu n gleich. Welche Vektoren bilden ebenfalls diesen Winkel?", "Verändere die Komponenten von u so, dass u · n und die Länge von u dieselben Werte behalten.", [
          wl("Viele Lösungen", "Alle Geraden, die E unter dem gleichen Winkel schneiden, bilden einen Kegel um die Richtung von n. Es gibt unendlich viele davon."),
        ]));
    }
    if (level === 3) {
      const v: V3 = retry(() => { const vv = randV(rng, -3, 3); const s = Math.abs(dotV(vv, n)) / (normV(vv) * normV(n)); return !isZeroV(vv) && dotV(vv, n) !== 0 && s < 0.97 && !Number.isInteger(Math.asin(s) * 180 / Math.PI * 10) ? vv : null; });
      const s = Math.abs(dotV(v, n)) / (normV(v) * normV(n));
      const ang = rnd1((Math.asin(s) * 180) / Math.PI);
      steps.push(S("Eine Gerade hat den Richtungsvektor v. Unter welchem Winkel schneidet sie E? Runde auf eine Dezimale.", [given, mt(`\\vec{v}=${texVec(v)}`), text("φ = ", N(ang, [mr(rnd1(90 - ang), "Das ist der Winkel zwischen v und n. Der Winkel zur Ebene ist das Komplement.", 0)], { width: 4, tolerance: 0.1, decimal: true, signed: false, unit: "°" }))],
        "Wie lauten Skalarprodukt und Beträge von v und n? Welche Funktion liefert aus dem Bruch den Winkel zur Ebene?", "Berechne zuerst den Bruch aus Skalarprodukt und Beträgen. Wende dann die Umkehrfunktion von sin an.", [
          W("Bruch", "Skalarprodukt und Beträge einsetzen.", `\\sin\\varphi=\\frac{\\left|${dotV(v, n)}\\right|}{\\sqrt{${n2V(v)}}\\cdot\\sqrt{${n2V(n)}}}=${tn(Math.round(s * 1000) / 1000)}`),
          W("Winkel", "Mit der Umkehrfunktion von sin folgt der Winkel.", `\\varphi=\\sin^{-1}(${tn(Math.round(s * 1000) / 1000)})\\approx ${tn(ang)}^\\circ`),
        ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-kugel-beruehrt: Kugel berührt Ebene

function kugelData(rng: Rng, level: 1 | 2 | 3) {
  return retry(() => {
    const M = randV(rng, -3, 4);
    if (level === 1) {
      const axis = randInt(rng, 0, 2);
      const sgn = pick(rng, [-1, 1]);
      const r = randInt(rng, 2, 6);
      const n: V3 = [0, 0, 0]; n[axis] = 1;
      const c = M[axis] + sgn * r;
      return { M, n, d: c, s: sgn * r, r, len: 1 };
    }
    const n = level === 2 ? intNormal(rng, false) : permSign(rng, pick(rng, [[1, 2, 2], [2, 3, 6]]));
    const len = n2V(n) === 9 ? 3 : 7;
    const s = pick(rng, [-2, -1, 1, 2]);
    const d = dotV(n, M) + s * len * len;
    return Math.abs(d) <= 40 ? { M, n, d, s, r: Math.abs(s) * len, len } : null;
  });
}

function kugelGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { M, n, d, s, r, len } = kugelData(rng, level);
    const B = addV(M, mulV(n, s)) as V3;
    const E: Pl = { n, d };
    const mTex = texPt("M", M);
    if (level < 3) {
      const given = mt(`\\begin{aligned}&${mTex}\\\\&${texPl(E)}\\end{aligned}`);
      const s1 = S("Eine Kugel mit Mittelpunkt M berührt die Ebene E. Wie groß ist ihr Radius?", [given, text("r = ", N(r, [mr(Math.abs(dotV(n, M) - d), "Das ist der Betrag der Punktprobe. Für den Abstand fehlt noch ein Schritt, wenn der Normalenvektor nicht die Länge 1 hat.", 0)].filter((m) => m.value !== r), { width: 3, signed: false }))],
        "Die Kugel berührt E, wenn ihr Radius genau der Abstand des Mittelpunkts von E ist. Wie berechnest du diesen Abstand?", "Setze M in die Gleichung von E ein, bilde den Betrag des Unterschieds und teile durch den Betrag von n.", [
          W("Radius", "Der Radius ist der Abstand des Mittelpunkts von der Ebene.", `r=d(M,E)=\\frac{\\left|\\vec{n}\\cdot\\vec{M}-d\\right|}{\\left|\\vec{n}\\right|}=\\frac{\\left|${tn(dotV(n, M))}-${d < 0 ? `(${tn(d)})` : tn(d)}\\right|}{${len}}=${r}`),
        ]);
      const s2 = S("Wo berührt die Kugel die Ebene? Gib den Berührpunkt B an.", [given, ptInput(B, { name: "B", wrongs: [{ v: M, message: "Das ist der Mittelpunkt der Kugel. Er liegt nicht in E. Gesucht ist der Punkt, an dem die Kugel E berührt." }] })],
        "Der Radius zum Berührpunkt steht senkrecht auf der Ebene. Welche Richtung hat er also? Wie weit gehst du von M aus?", "Gehe von M aus in Richtung von n (oder gegen n) auf die Ebene zu. Wie viele Schritte brauchst du? Bei Schrittweite n sind es r : |n|.", [
          W("Lotgerade", "Der Berührpunkt liegt auf der Lotgeraden durch M. Ihre Richtung ist der Normalenvektor von E.", `\\vec{x}=${texVec(M)}+t\\cdot ${texVec(n)}`),
          W("Parameter", "Setzt du diese Geradenpunkte in E ein, bekommst du genau einen Wert für t.", `t=${tn(s)}`),
          W("Berührpunkt", "Setze t in die Geradengleichung ein.", texPt("B", B)),
        ]);
      return { steps: [s1, s2] };
    }
    // Stufe 3: Kugel gegeben, gesucht sind die Ebenen n·x = c, die sie berühren
    const R = r;
    const c1 = dotV(n, M) + R * len, c2 = dotV(n, M) - R * len;
    const cond = `x = ${c1} or x = ${c2}`;
    const eq = (v: number) => mx().t(`\\begin{aligned}E_c\\colon\\ &${n.map((x, i) => (x === 0 ? "" : `${x < 0 ? "-" : i && n.slice(0, i).some((y) => y !== 0) ? "+" : ""}${Math.abs(x) === 1 ? "" : Math.abs(x)}x_${i + 1}`)).join("")}=`).gap(N(v, [mr(dotV(n, M), "Diese Ebene geht durch den Mittelpunkt M. Sie schneidet die Kugel in einem Großkreis und berührt sie nicht.", 0)], { width: 3, accept: cond, distinct: "c", acceptMessage: `Der Abstand dieser Ebene von M ist nicht ${R}. Prüfe die Rechnung mit dem Betrag von n.` })).t("\\end{aligned}").done("left");
    const sphere = mt(`\\begin{aligned}K\\colon\\ &\\left|\\vec{x}-${texVec(M)}\\right|=${R}\\end{aligned}`);
    const s1 = S(`Die Kugel K hat den Radius ${R}. Für welche Zahlen c berührt die Ebene $E_c$ die Kugel? Gib beide Möglichkeiten an.`, [sphere, eq(c1), eq(c2)],
      `Die Ebene berührt die Kugel, wenn ihr Abstand von M genau ${R} ist. Wie lautet der Abstand von $M$ zu $E_c$ in Abhängigkeit von $c$?`,
      `Der Abstand ist der Betrag von (n · M − c) geteilt durch den Betrag von n. Welche Werte von c ergeben ${R}? Es gibt zwei, einen auf jeder Seite von M.`, [
        W("Abstand", "$E_c$ berührt K, wenn der Abstand von M zu $E_c$ gleich dem Radius ist.", `\\frac{\\left|${tn(dotV(n, M))}-c\\right|}{${len}}=${R}`),
        W("Betrag auflösen", "Der Betrag lässt zwei Fälle zu.", `${tn(dotV(n, M))}-c=\\pm ${R * len}`),
        wl("Lösungen", `Die Ebene kann auf beiden Seiten der Kugel liegen. Darum passen c = ${tn(c1)} und c = ${tn(c2)}.`),
      ]);
    s1.keyInstruction = `Die Kugel K hat den Radius ${R}. Für welche Zahlen c berührt die Ebene E_c die Kugel? Gib beide Möglichkeiten an.`;
    const s2 = S("Warum gibt es zwei solche Ebenen?", [poolChoice(rng, ["Die Ebenen sind parallel und liegen auf gegenüberliegenden Seiten der Kugel."], [
      { text: "Die beiden Ebenen entstehen durch Spiegelung der einen Ebene an der Kugel selbst und am Koordinatenursprung.", message: "Das gilt nur, wenn die Kugel um den Ursprung liegt. Hier liegt M woanders." },
      { text: "Eine Kugel hat zu jeder Richtung zwei Tangentialebenen, aber nur, wenn ihr Mittelpunkt auf einer Achse liegt.", message: "Die Lage von M auf einer Achse spielt keine Rolle. Entscheidend ist der vorgegebene Normalenvektor." },
      { text: "Die eine Ebene ist die Spiegelung der anderen am Koordinatenursprung.", message: "Das gilt nur, wenn die Kugel um den Ursprung liegt. Hier liegt M woanders." },
      { text: "Zu einer Kugel gibt es insgesamt genau zwei Tangentialebenen.", message: "Zu einer Kugel gibt es unendlich viele Tangentialebenen. Hier ist der Normalenvektor vorgegeben." },
      { text: "Die Kugel hat zwei Pole, an denen je eine Ebene anliegt.", message: "Eine Kugel hat keine ausgezeichneten Pole. Entscheidend ist der vorgegebene Normalenvektor." },
      { text: "Der Betrag im Abstand macht aus der Lösung nur eine, weil sich beide Ebenen aufheben.", message: "Der Betrag lässt zwei Fälle zu, und beide ergeben eine Ebene. Wie liegt M zu den Ebenen?" },
      { text: "Eine Ebene liegt über der Kugel, die andere darunter, aber nicht parallel.", message: "Beide haben denselben Normalenvektor. Wie liegen Ebenen mit gleichem n zueinander?" },
    ])], "Die Ebenen haben denselben Normalenvektor. Wie liegen sie zueinander? Wo liegt M?", "Stell dir die Kugel wie einen Ball zwischen zwei parallelen Wänden vor.", [
      wl("Zwei Seiten", "Mit festem Normalenvektor gibt es genau zwei Ebenen im Abstand des Radius von M, auf jeder Seite von M eine."),
    ]);
    return { steps: [s1, s2] };
  };
}

export const knobelK12AbstaendeBlocks: BlockDef[] = [
  blk("knobel-abstand-seiten", (l, r) => (l === 1 ? seitenL1(r) : l === 2 ? seitenL2(r) : seitenL3(r))),
  blk("knobel-lot-weg", (l, r) => lotGen(l as 1 | 2 | 3)(r)),
  blk("knobel-winkel-gerade-ebene", (l, r) => winkelGen(l as 1 | 2 | 3)(r)),
  blk("knobel-kugel-beruehrt", (l, r) => kugelGen(l as 1 | 2 | 3)(r)),
];
