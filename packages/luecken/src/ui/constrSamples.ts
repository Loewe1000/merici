// Handgebaute Beispiele für „Konstruktion als Bildfolge“ (t: "constr") – Entwickler-Vorschau (#/dev, Abschnitt „Konstruktionen“)
// und Selbsttest. Eigene Aufgaben nach den Funden zu Zirkel und Lineal. Alle Punkte entstehen aus Schnitten (constr.ts), nichts ist
// von Hand geschätzt. Reine Daten.
import { constrCards } from "../content/constr";
import { type Content, type ConstrContent, type ConstrElem, type NumberGap, type Step } from "../content/types";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

type Def = Pick<ConstrContent, "steps" | "given" | "axes">;
const B = (id: string, at: [number, number], label?: string, extra: Partial<Extract<ConstrElem, { k: "pt" }>> = {}): ConstrElem => ({ k: "pt", id, at, label, ...extra });
const hidden = (id: string, at: [number, number]): ConstrElem => ({ k: "pt", id, at, dot: false });

/**
 * Sortieraufgabe mit Bildkarten: perm[i] = Schritt, den die i-te Karte (in der gemischten Anzeige) zeigt; names = kurze Namen je Schritt.
 * Jede Karte zeigt nur ihren Schritt (constrCards) – nie die fertige Konstruktion.
 */
function sortSteps(def: Def, names: string[], perm: number[], groups?: number[][]): Content {
  return {
    t: "sort",
    items: perm.map((s) => names[s]),
    answer: names.map((_, s) => perm.indexOf(s)),
    direction: "vom ersten bis zum letzten Schritt",
    cards: constrCards(def, perm),
    ...(groups ? { groups: groups.map((g) => g.map((s) => perm.indexOf(s))) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Dreieck SSS: a = 3,5 cm, b = 4,5 cm, c = 6,5 cm

const SSS: Def = {
  steps: [
    { text: "Strecke BC", add: [B("B", [0, 0], "B"), B("C", [3.5, 0], "C"), { k: "seg", from: "B", to: "C", label: "a" }] },
    { text: "Kreis um C, r = b", add: [{ k: "circle", id: "kc", center: "C", r: 4.5, arc: { around: "A", span: 60 }, label: "r = b", labelAt: "ne" }] },
    { text: "Kreis um B, r = c", add: [{ k: "circle", id: "kb", center: "B", r: 6.5, arc: { around: "A", span: 40 }, label: "r = c", labelAt: "nw" }] },
    { text: "Schnittpunkt A", add: [{ k: "pt", id: "A", cut: ["kc", "kb"], pick: "up", label: "A" }] },
    { text: "Dreieck verbinden", add: [{ k: "seg", from: "A", to: "B" }, { k: "seg", from: "A", to: "C" }] },
  ],
};

const SSS_SORT: SampleSpec = {
  name: "Konstruktion: Dreieck SSS ordnen (Bildkarten)",
  steps: [step(
    "Konstruiere das Dreieck ABC mit a = 3,5 cm, b = 4,5 cm, c = 6,5 cm. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(SSS, ["Strecke BC", "Kreis um C", "Kreis um B", "Punkt A", "Verbinden"], [3, 0, 2, 4, 1], [[1, 2]])],
    "Zuerst eine Seite, dann die zwei Kreise um ihre Endpunkte.",
    "Strecke BC, dann Kreise um C (b) und um B (c) in beliebiger Reihenfolge, dann der Schnittpunkt A, dann A mit B und C verbinden.",
  )],
};

// ---------------------------------------------------------------------------
// Dreieck SWS: a = 4,5 cm, β = 35°, c = 6,5 cm

const SWS: Def = {
  steps: [
    { text: "Strecke BC", add: [B("B", [0, 0], "B"), B("C", [4.5, 0], "C"), { k: "seg", from: "B", to: "C", label: "a" }] },
    { text: "Winkel β in B", add: [{ k: "ray", id: "s", from: "B", angle: 35, len: 7.3 }, { k: "angle", at: "B", from: "C", to: 35, label: "β" }] },
    { text: "c auf dem Schenkel", add: [{ k: "circle", id: "kc", center: "B", r: 6.5, arc: { around: "A", span: 30 }, label: "r = c", labelAt: "se" }, { k: "pt", id: "A", cut: ["kc", "s"], label: "A" }] },
    { text: "Dreieck verbinden", add: [{ k: "seg", from: "A", to: "B" }, { k: "seg", from: "A", to: "C" }] },
  ],
};

const SWS_SORT: SampleSpec = {
  name: "Konstruktion: Dreieck SWS ordnen (Bildkarten)",
  steps: [step(
    "Konstruiere das Dreieck mit a = 4,5 cm, β = 35° und c = 6,5 cm. Beginne mit der Seite a. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(SWS, ["Strecke a", "Winkel β", "Strecke c", "Verbinden"], [2, 0, 3, 1])],
    "Der Winkel liegt zwischen den beiden gegebenen Seiten.",
    "Strecke a, Winkel β in B, c auf dem freien Schenkel von B abtragen (Punkt A), dann A mit B und mit C verbinden.",
  )],
};

// ---------------------------------------------------------------------------
// Dreieck WSW: a = 3,5 cm, β = 45°, γ = 65°

const WSW: Def = {
  steps: [
    { text: "Strecke BC", add: [B("B", [0, 0], "B"), B("C", [3.5, 0], "C", { labelAt: "se" }), { k: "seg", from: "B", to: "C", label: "a" }] },
    // Schenkel nur bis kurz hinter A (|BA| ≈ 3,38, |CA| ≈ 2,64), sonst sieht A wie eine Kreuzung zweier Geraden aus
    { text: "Winkel β in B", add: [{ k: "ray", id: "sb", from: "B", angle: 45, len: 4.2 }, { k: "angle", at: "B", from: "C", to: 45, label: "β" }] },
    { text: "Winkel γ in C", add: [{ k: "ray", id: "sc", from: "C", angle: 180 - 65, len: 3.5 }, { k: "angle", at: "C", from: "B", to: 180 - 65, label: "γ" }] },
    { text: "Schnittpunkt A", add: [{ k: "pt", id: "A", cut: ["sb", "sc"], label: "A" }] },
  ],
};

const WSW_SORT: SampleSpec = {
  name: "Konstruktion: Dreieck WSW ordnen (Bildkarten)",
  steps: [step(
    "Konstruiere das Dreieck mit a = 3,5 cm, β = 45° und γ = 65°. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(WSW, ["Strecke a", "Winkel β", "Winkel γ", "Punkt A"], [1, 3, 0, 2], [[1, 2]])],
    "Beide Winkel liegen an der Strecke a.",
    "Strecke BC, die beiden Winkel in B und C (Reihenfolge egal), der Schnittpunkt der Schenkel ist A.",
  )],
};

// ---------------------------------------------------------------------------
// Mittelsenkrechte, Winkelhalbierende, Lot

const MITTEL: Def = {
  steps: [
    { text: "Strecke AB", add: [B("A", [0, 0], "A"), B("B", [5, 0], "B"), { k: "seg", id: "AB", from: "A", to: "B" }] },
    { text: "Bogen um A", add: [{ k: "circle", id: "ka", center: "A", r: 3.4, arc: { around: ["P", "Q"] } }] },
    { text: "Bogen um B, gleicher Radius", add: [{ k: "circle", id: "kb", center: "B", r: 3.4, arc: { around: ["P", "Q"] } }] },
    { text: "Schnittpunkte P und Q", add: [{ k: "pt", id: "P", cut: ["ka", "kb"], pick: "up", label: "P" }, { k: "pt", id: "Q", cut: ["ka", "kb"], pick: "down", label: "Q" }] },
    { text: "Gerade durch P und Q", add: [{ k: "line", id: "m", through: ["P", "Q"] }, { k: "pt", id: "M", cut: ["m", "AB"], label: "M", labelAt: "sw" }, { k: "angle", at: "M", from: "B", to: "P", right: true }] },
  ],
};

const MITTEL_SORT: SampleSpec = {
  name: "Konstruktion: Mittelsenkrechte ordnen (Bildkarten)",
  steps: [step(
    "Konstruiere die Mittelsenkrechte der Strecke AB. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(MITTEL, ["Strecke AB", "Bogen um A", "Bogen um B", "P und Q", "Gerade PQ"], [3, 0, 4, 2, 1], [[1, 2]])],
    "Beide Bögen haben denselben Radius, der größer ist als die halbe Strecke.",
    "Strecke AB, zwei gleich große Bögen um A und B (Radius größer als die halbe Strecke), die Schnittpunkte P und Q, die Gerade durch P und Q steht senkrecht auf AB und geht durch die Mitte M.",
  )],
};

const WINKELH: Def = {
  given: [
    B("S", [0, 0], "S"), hidden("U", [5.2, 0]), hidden("V", [5.2 * Math.cos(Math.PI * 70 / 180), 5.2 * Math.sin(Math.PI * 70 / 180)]),
    { k: "seg", id: "s1", from: "S", to: "U" }, { k: "seg", id: "s2", from: "S", to: "V" },
  ],
  steps: [
    { text: "Bogen um S", add: [{ k: "circle", id: "k0", center: "S", r: 3, arc: { from: -4, to: 74 } }] },
    { text: "Schnittpunkte P₁ und P₂", add: [{ k: "pt", id: "P1", cut: ["k0", "s1"], label: "P₁", labelAt: "s" }, { k: "pt", id: "P2", cut: ["k0", "s2"], label: "P₂", labelAt: "nw" }] },
    { text: "Bögen um P₁ und P₂, gleicher Radius", add: [{ k: "circle", id: "k1", center: "P1", r: 2.4, arc: { around: "X", span: 44 } }, { k: "circle", id: "k2", center: "P2", r: 2.4, arc: { around: "X", span: 44 } }] },
    { text: "Schnittpunkt X und Strahl SX", add: [{ k: "pt", id: "X", cut: ["k1", "k2"], pick: "right", label: "X", labelAt: "se" }, { k: "ray", from: "S", to: "X", len: 4.45 }] },
  ],
};

const WINKELH_STRIP: SampleSpec = {
  name: "Konstruktion: Winkelhalbierende als Bildfolge",
  intro: [{ t: "constr", ...WINKELH, show: "strip" }],
  steps: [step(
    "Die Bildfolge zeigt, wie der Winkel bei S halbiert wird. Der Winkel misst 70°, der Bogen um S hat den Radius 3 cm.",
    [{ t: "text", parts: ["SP₁ = 3 cm, also SP₂ = ", num(3, { unit: "cm" })] }, { t: "text", parts: ["Winkel zwischen SX und SP₁: ", num(35, { unit: "°" })] }],
    "P₁ und P₂ liegen auf demselben Bogen um S. Die Winkelhalbierende teilt den Winkel in zwei gleich große Teile.",
    "P₁ und P₂ liegen beide auf dem Bogen um S, also SP₂ = SP₁ = 3 cm. SX halbiert den Winkel: 70° : 2 = 35°.",
  )],
};

const LOT: Def = {
  given: [B("P", [2, 3], "P"), hidden("G1", [-1, 0]), hidden("G2", [6, 0]), { k: "line", id: "g", through: ["G1", "G2"], label: "g" }],
  steps: [
    { text: "Kreis um P schneidet g in A und B", add: [{ k: "circle", id: "k0", center: "P", r: 3.6, arc: { from: 222, to: 318 } }, { k: "pt", id: "A", cut: ["k0", "g"], pick: "left", label: "A", labelAt: "sw" }, { k: "pt", id: "B", cut: ["k0", "g"], pick: "right", label: "B", labelAt: "se" }] },
    { text: "Gleiche Bögen um A und B, Schnittpunkt Q", add: [{ k: "circle", id: "ka", center: "A", r: 2.6, arc: { around: "Q", span: 50 } }, { k: "circle", id: "kb", center: "B", r: 2.6, arc: { around: "Q", span: 50 } }, { k: "pt", id: "Q", cut: ["ka", "kb"], pick: "down", label: "Q" }] },
    { text: "Gerade PQ ist das Lot", add: [{ k: "line", id: "lot", through: ["P", "Q"] }, { k: "pt", id: "F", cut: ["lot", "g"], label: "F", labelAt: "se" }, { k: "angle", at: "F", from: "B", to: "P", right: true }] },
  ],
};

const LOT_SORT: SampleSpec = {
  name: "Konstruktion: Lot fällen ordnen (Bildkarten)",
  steps: [step(
    "Fälle das Lot vom Punkt P auf die Gerade g. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(LOT, ["Kreis um P", "Bögen um A\u00a0und\u00a0B", "Gerade PQ"], [1, 2, 0])],
    "Zuerst zwei Punkte auf g, dann die Mittelsenkrechte dieser Punkte.",
    "Ein Kreis um P schneidet g in A und B. Gleiche Bögen um A und B schneiden sich in Q. Die Gerade PQ steht senkrecht auf g.",
  )],
};

// ---------------------------------------------------------------------------
// Ortslinie (Klasse 9): Parabelpunkte aus Brennpunkt F und Leitlinie l

// F(0 | −1), l: y = −3; Punkte im Abstand 5 von F und von l: P₁(−4 | 2), P₂(4 | 2) (Parabel y = x²/4 − 2)
const ORT: Def = {
  axes: true,
  given: [B("F", [0, -1], "F", { labelAt: "ne" }), hidden("L1", [-5, -3]), hidden("L2", [5, -3]), { k: "line", id: "l", through: ["L1", "L2"], label: "l", dashed: true }],
  steps: [
    { text: "Kreis um F, r = 5", add: [{ k: "circle", id: "k", center: "F", r: 5, arc: { around: ["P1", "P2"] } }] },
    { text: "Parallele zu l, 5 darüber", add: [hidden("H", [0, 2]), { k: "line", id: "p", at: "H", parallelTo: "l" }] },
    { text: "Schnittpunkte P₁, P₂", add: [{ k: "pt", id: "P1", cut: ["k", "p"], pick: "left", label: "P₁", labelAt: "nw" }, { k: "pt", id: "P2", cut: ["k", "p"], pick: "right", label: "P₂", labelAt: "ne" }] },
  ],
};

const ORT_SORT: SampleSpec = {
  name: "Konstruktion: Parabelpunkte (Brennpunkt, Leitlinie) ordnen (Bildkarten)",
  steps: [step(
    "Gegeben sind F(0 | −1) und die Leitlinie l: y = −3. Konstruiere die Punkte, die von F und von l jeweils 5 Einheiten entfernt sind. Bringe die Schritte in die richtige Reihenfolge.",
    [sortSteps(ORT, ["Kreis um F", "Parallele zu l", "Schnittpunkte"], [2, 0, 1], [[0, 1]])],
    "Ein Punkt der Parabel hat zu F und zu l denselben Abstand.",
    "Kreis um F mit r = 5 und die Parallele zu l oberhalb im Abstand 5 (y = 2) zeichnen, Reihenfolge egal; ihre Schnittpunkte sind P₁(−4 | 2) und P₂(4 | 2).",
  )],
};

// ---------------------------------------------------------------------------
// Höhensatz: Rechteck 4 cm × 5,5 cm in ein flächengleiches Quadrat verwandeln

// p = 3 cm, q = 6 cm: h = √18 ≈ 4,24 cm, E bei 7,24 – klar von B (9) abgesetzt
const HOEHEN: Def = {
  // gegeben: das Rechteck mit den Seiten q (oben, = DB) und p (links), unter AB gezeichnet – darüber entsteht das flächengleiche Quadrat
  given: [
    hidden("R1", [3, 0]), hidden("R2", [9, 0]), B("R3", [9, -3]), B("R4", [3, -3]),
    { k: "poly", pts: ["R1", "R2", "R3", "R4"], fill: true },
    { k: "seg", from: "R4", to: "R1", label: "p" }, { k: "seg", from: "R4", to: "R3", label: "q" }, { k: "seg", from: "R2", to: "R3" },
  ],
  steps: [
    { text: "Strecke AB = p + q, D bei AD = p", add: [B("A", [0, 0], "A"), B("B", [9, 0], "B"), B("D", [3, 0], "D", { labelAt: "s" }), { k: "seg", id: "AD", from: "A", to: "D", label: "p" }, { k: "seg", id: "DB", from: "D", to: "B", label: "q" }] },
    { text: "Thaleskreis über AB", add: [{ k: "pt", id: "M", mid: ["A", "B"], dot: false }, { k: "circle", id: "th", center: "M", through: "A", arc: { from: 0, to: 180 } }] },
    { text: "Senkrechte in D", add: [{ k: "ray", id: "sk", from: "D", angle: 90, dashed: true }, { k: "pt", id: "C", cut: ["sk", "th"], label: "C", labelAt: "nw" }, { k: "angle", at: "D", from: "B", to: "C", right: true }] },
    // Viertelbogen um D von C (90°) bis E (0°): die Höhe wird auf AB umgeklappt
    { text: "Höhe DC auf AB abtragen", add: [{ k: "seg", from: "D", to: "C", label: "h" }, { k: "circle", id: "kh", center: "D", through: "C", arc: { from: 0, to: 90 }, dashed: true }, { k: "pt", id: "E", cut: ["kh", "DB"], label: "E", labelAt: "ne" }] },
    { text: "Quadrat DEFC", add: [{ k: "ray", id: "pe", from: "E", angle: 90, len: Math.sqrt(18), dashed: true }, { k: "ray", id: "pc", from: "C", angle: 0, len: Math.sqrt(18), dashed: true }, { k: "pt", id: "F", cut: ["pe", "pc"], label: "F", labelAt: "ne" }, { k: "poly", pts: ["D", "E", "F", "C"], fill: true }] },
  ],
};

// Thaleskreis mit dem rechtwinkligen Dreieck ABC und der Höhe h (für den Lösungsweg „Dreieck ABC ist rechtwinklig …“) –
// ohne Quadrat und Umklappbogen, damit die Seiten AC und BC frei liegen
const HOEHEN_TRI: Def = { ...HOEHEN, steps: [...HOEHEN.steps.slice(0, 3), { text: "Rechtwinkliges Dreieck ABC mit der Höhe h", add: [{ k: "seg", from: "A", to: "C" }, { k: "seg", from: "C", to: "B" }, { k: "seg", from: "D", to: "C", label: "h" }] }] };

const HOEHEN_SORT: SampleSpec = {
  name: "Konstruktion: Rechteck in Quadrat verwandeln ordnen (Bildkarten)",
  steps: [step(
    "Ein Rechteck mit den Seiten p\u00a0=\u00a03\u00a0cm und q\u00a0=\u00a06\u00a0cm soll in ein flächengleiches Quadrat verwandelt werden. Bringe die Konstruktionsschritte in die richtige Reihenfolge.",
    [sortSteps(HOEHEN, ["Strecke AB", "Thaleskreis", "Senkrechte in D", "Höhe abtragen", "Quadrat"], [3, 0, 4, 2, 1])],
    "Nach dem Höhensatz ist h² = p · q.",
    "AB = p + q mit D, Thaleskreis über AB, Senkrechte in D bis C, DC = h auf AB abtragen (E), Quadrat DEFC mit der Seite h.",
  )],
};

const HOEHEN_END: SampleSpec = {
  name: "Konstruktion: Höhensatz – fertige Konstruktion und Bildfolge",
  intro: [{ t: "constr", ...HOEHEN, show: "end" }],
  steps: [{
    instruction: "Die Konstruktion verwandelt das Rechteck unten (Seiten p\u00a0=\u00a03\u00a0cm und q\u00a0=\u00a06\u00a0cm) in das Quadrat DEFC oben. Wie groß ist der Flächeninhalt des Quadrats?",
    content: [{ t: "text", parts: ["Flächeninhalt: ", num(18, { unit: "cm²" })] }],
    hint: "Das Quadrat hat denselben Flächeninhalt wie das Rechteck – das sagt der Höhensatz.",
    explanation: "h² = p · q = 3 cm · 6 cm = 18 cm²",
    worked: [
      { title: "Konstruktion", text: "So entsteht das Quadrat Schritt für Schritt.", show: [{ t: "constr", ...HOEHEN, show: "strip" }] },
      { title: "Höhensatz", text: "C liegt auf dem Thaleskreis, also ist das Dreieck ABC rechtwinklig. Darin gilt h² = p · q: Das Quadrat über h ist so groß wie das Rechteck.", calc: ["h² = 3 cm · 6 cm = 18 cm²"], show: [{ t: "constr", ...HOEHEN_TRI, show: "end" }] },
    ],
  }],
};

// ---------------------------------------------------------------------------
// Strahlensatz: Strecke PQ im Verhältnis 1 : 3 teilen

const TEIL: Def = {
  given: [B("P", [0, 0], "P"), B("Q", [6, 0], "Q"), { k: "seg", id: "PQ", from: "P", to: "Q" }],
  steps: [
    { text: "Hilfsstrahl von P", add: [{ k: "ray", id: "h", from: "P", angle: 40, len: 5.6 }] },
    { text: "4 gleiche Abschnitte abtragen", add: [
      { k: "circle", id: "c0", center: "P", r: 1.2, arc: { from: 0, to: 80 } }, { k: "pt", id: "T1", cut: ["c0", "h"], label: "1", labelAt: "e" },
      { k: "circle", id: "c1", center: "T1", r: 1.2, arc: { from: 0, to: 80 } }, { k: "pt", id: "T2", cut: ["c1", "h"], pick: "up", label: "2", labelAt: "e" },
      { k: "circle", id: "c2", center: "T2", r: 1.2, arc: { from: 0, to: 80 } }, { k: "pt", id: "T3", cut: ["c2", "h"], pick: "up", label: "3", labelAt: "e" },
      { k: "circle", id: "c3", center: "T3", r: 1.2, arc: { from: 0, to: 80 } }, { k: "pt", id: "T4", cut: ["c3", "h"], pick: "up", label: "4", labelAt: "e" },
    ] },
    { text: "Verbindung von 4 mit Q", add: [{ k: "seg", id: "t4q", from: "T4", to: "Q" }] },
    { text: "Parallele durch 1, Teilpunkt X", add: [{ k: "line", id: "par", at: "T1", parallelTo: "t4q", dashed: true }, { k: "pt", id: "X", cut: ["par", "PQ"], label: "X" }] },
  ],
};

const TEIL_SORT: SampleSpec = {
  name: "Konstruktion: Strecke im Verhältnis 1\u00a0:\u00a03 teilen ordnen (Bildkarten)",
  steps: [step(
    "Die Strecke PQ soll im Verhältnis 1\u00a0:\u00a03 geteilt werden. Bringe die Konstruktionsschritte in die richtige Reihenfolge.",
    [sortSteps(TEIL, ["Hilfsstrahl", "Gleiche Abschnitte", "Verbindung 4–Q", "Parallele"], [1, 3, 0, 2])],
    "Wie viele gleich lange Abschnitte brauchst du für das Verhältnis 1\u00a0:\u00a03?",
    "Hilfsstrahl von P, vier gleiche Abschnitte, Verbindung des vierten Punkts mit Q, die Parallele dazu durch den ersten Punkt trifft PQ im Teilpunkt X.",
  )],
};

export const CONSTR_SAMPLE_SPECS: SampleSpec[] = [SSS_SORT, SWS_SORT, WSW_SORT, MITTEL_SORT, WINKELH_STRIP, LOT_SORT, ORT_SORT, HOEHEN_SORT, HOEHEN_END, TEIL_SORT];
