// Jahrgang 12/13 · Kapitel 7.1 (Datei k12-k7a): abstand-pe-begriffe, abstand-koordinatenebenen-achsen, abstand-pe-lotgerade.
// Siehe scratchpad q/DESIGN-KAP7.md (7.1).

import { cleanFig } from "./util-k12-k5s";
import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import {
  W, cl, fm, mx, mt, step, tn, tp, pt, eqn, ab, givenLines, fe, numStep, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, normalForm,
  mergeSteps, type V3, type Pl,
} from "./util-k12-k7a";
import { regIn, glInput, planeGiven, type Wrong } from "./util-k12-k6";
import { space, planePiece, crossV, randV, isZeroV, ptText, multiFixed, singleFixed } from "./util-k12-k6";
import { permSign } from "./util-k12-k7";
import { splitRoot } from "./util-k9-k1";
import { fig, taskFig, taskFigNote, workedFig, square, rightAt, halfFor, zoomFig, type P3 } from "./util-k12-k7-skizze";
import { project3 } from "@schule/luecken/src/ui/content/coord3Layout";

export const pe1Blocks: BlockDef[] = [];
const reg = regIn(pe1Blocks);
const sub = (i: number) => ["₁", "₂", "₃"][i];
const dl = (tex: string) => `$${tex}$`;
/** Zahl für Fließtexte, negative Werte in Klammern */
const pnum = (x: number): string => (x < 0 ? `(${x})` : `${x}`);

// ===========================================================================
// 1. abstand-pe-begriffe

interface Fig { E: Pl; n: V3; R: V3; F: V3; k: number; A: V3; B: V3; C: V3 }
/** Ebene mit ganzzahligen Spurpunkten (n positiv, |n| = 3), Lotfußpunkt F, R = F + k·n */
function figData(rng: Rng): Fig | null {
  const n = shuffle(rng, [1, 2, 2]) as V3;
  const F = randV(rng, 1, 4);
  const d = dotV(n, F);
  if (n.some((c) => d % c !== 0) || d > 12) return null;
  const k = pick(rng, [1, 1, 2]);
  const R = addV(F, mulV(n, k));
  if (R.some((x) => x > 8)) return null;
  const A: V3 = [d / n[0], 0, 0], B: V3 = [0, d / n[1], 0], C: V3 = [0, 0, d / n[2]];
  if (Math.max(...A, ...B, ...C) > 9) return null;
  return { E: { n, d }, n, R, F, k, A, B, C };
}
function figLoten(f: Fig, rng: Rng): Coord3Content | null {
  const plane = planePiece(f.E, { label: "E" });
  if (!plane) return null;
  const c = space({
    planes: [plane],
    points: [{ at: f.R, label: "R" }, { at: f.F, label: "F" }],
    segments: [{ from: f.R, to: f.F, color: "coral" }],
    lines: [{ p: f.F, u: f.n, range: [-0.5, f.k + 0.5], dashed: true, color: "muted" }],
  });
  void rng;
  return cleanFig(c);
}

const LOT_BEGRIFFE = ["Lot", "Lotgerade", "Lotfußpunkt", "Abstand von R zu E"];
const LOT_SCHILDER = ["Strecke RF", "Gerade durch R und F", "Punkt F", "Länge der Strecke RF"];
const LOT_DISTRACT = ["Normalenvektor von E", "Spannvektor von E", "Gerade in der Ebene E", "Ortsvektor von R", "Ebene E"];

function begriffeLv1(rng: Rng): { intro: Content[]; steps: ReturnType<typeof step>[]; context: string } | null {
  const f = figData(rng);
  if (!f) return null;
  const fig = figLoten(f, rng);
  if (!fig) return null;
  const dist = shuffle(rng, LOT_DISTRACT).slice(0, 2);
  const right = shuffle(rng, [...LOT_SCHILDER, ...dist]);
  const left = shuffle(rng, LOT_BEGRIFFE);
  const answer = left.map((b) => right.indexOf(LOT_SCHILDER[LOT_BEGRIFFE.indexOf(b)]));
  const msgs: { left: number; right: number; message: string; why: string; next: string; row: number; short: string }[] = [];
  const add = (b: string, wrongSchild: string, message: string, why: string, next: string, row: number, short: string) => {
    const l = left.indexOf(b), r = right.indexOf(wrongSchild);
    if (l >= 0 && r >= 0) msgs.push({ left: l, right: r, message, why, next, row, short });
  };
  add("Lot", "Gerade durch R und F", "Das Lot ist nur die Strecke von R bis F; die Lotgerade geht darüber hinaus.", "Das Lot ist die kürzeste Strecke von R zu E.", "Ist es eine Strecke oder die ganze Gerade?", 0, "Richtig: Lot = Strecke RF.");
  add("Lotgerade", "Strecke RF", "Die Lotgerade ist unbegrenzt: Sie geht über R und F hinaus.", "Die Lotgerade ist die unbegrenzte Gerade durch R und F.", "Eine Gerade hat keine Endpunkte.", 0, "Richtig: Lotgerade = Gerade durch R und F.");
  add("Abstand von R zu E", "Strecke RF", "Die Strecke ist das Lot. Der Abstand ist ihre Länge, also eine Zahl.", "Der Abstand ist eine Länge (Zahl), nicht die Strecke selbst.", "Ist der Abstand eine Figur oder eine Länge?", 0, "Richtig: Abstand = Länge der Strecke RF.");
  add("Lotfußpunkt", "Strecke RF", "Der Lotfußpunkt ist ein einzelner Punkt, nicht die ganze Strecke.", "Der Lotfußpunkt ist der Punkt F, in dem das Lot E trifft.", "Welcher Punkt liegt in der Ebene E?", 0, "Richtig: Lotfußpunkt = F.");
  add("Lot", "Länge der Strecke RF", "Das Lot ist die Strecke selbst. Ihre Länge ist der Abstand.", "Das Lot ist die Strecke selbst; ihre Länge ist der Abstand.", "Strecke und Länge der Strecke sind verschieden.", 0, "Richtig: Lot = Strecke RF.");
  const m = { t: "match", left, right, answer, mistakes: msgs.map((x) => ({ left: x.left, right: x.right, message: x.message, why: x.why, next: x.next, row: x.row, short: x.short })) } as Content;
  const s = step("Ordne jedem Begriff das passende Schild aus der Skizze zu.", [fig, m], `Sieh dir R(${f.R.join("|")}) und F(${f.F.join("|")}) an: Welches Schild meint die Strecke, welches die ganze Gerade?`, "Lot = Strecke RF, Lotgerade = Gerade durch R und F, Lotfußpunkt = F, Abstand = Länge der Strecke RF", [
    W("Lot und Lotfußpunkt", "Das Lot ist die Strecke von R senkrecht zur Ebene E. Der Lotfußpunkt F ist der Punkt, in dem das Lot E trifft.", "\\overline{RF}\\perp E,\\quad F\\in E"),
    W("Lotgerade und Abstand", "Die Lotgerade ist die ganze Gerade durch R und F. Der Abstand von R zu E ist die Länge des Lotes.", "d\\left(R;E\\right)=\\left|\\overrightarrow{RF}\\right|"),
  ]);
  return { intro: [], steps: [s], context: `begriffe1-${dist.join("|").length % 5}` };
}

/** vier Strecken von R zu den Spurpunkten A, B, C und zum Lotfußpunkt F, Buchstaben a–d gemischt */
function begriffeLv2(rng: Rng): { intro: Content[]; steps: ReturnType<typeof step>[]; context: string } | null {
  const f = figData(rng);
  if (!f) return null;
  const letters = shuffle(rng, ["a", "b", "c", "d"]);
  const ends: { name: string; p: V3 }[] = [{ name: "A", p: f.A }, { name: "B", p: f.B }, { name: "C", p: f.C }, { name: "F", p: f.F }];
  const plane = planePiece(f.E, { label: "E" });
  if (!plane) return null;
  const len2 = ends.map((e) => n2V(subV(e.p, f.R)));
  const iF = 3;
  if (len2.some((x, i) => i !== iF && x <= len2[iF])) return null;
  if (new Set(len2.slice(0, 3)).size < 2) { /* Gleichheit der Längen ist erlaubt, hier nur die kürzeste muss eindeutig sein */ }
  const fig0 = space({
    planes: [plane],
    points: [{ at: f.R, label: "R" }, ...ends.map((e) => ({ at: e.p, label: e.name }))],
    segments: ends.map((e, i) => ({ from: f.R, to: e.p, label: letters[i] })),
  });
  const fig = cleanFig(fig0);
  if (!fig) return null;
  const withLen = coin(rng);
  const head = [["Strecke"], ["von R zu"], ...(withLen ? [["Länge² in LE²"]] : [])];
  const order = [0, 1, 2, 3].sort((a, b) => letters[a].localeCompare(letters[b]));
  const rows = order.map((i) => [[`Strecke ${letters[i]}`], [ptText(ends[i].name, ends[i].p)], ...(withLen ? [[fm(len2[i])]] : [])]);
  const table: Content = { t: "table", head, rows } as Content;
  const rightLetter = letters[iF];
  const opts = ["a", "b", "c", "d"];
  const optList = opts.map((x) => {
    const i = letters.indexOf(x);
    return x === rightLetter
      ? { text: `Strecke ${x}` }
      : { text: `Strecke ${x}`, message: `Strecke ${x} ist nicht die kürzeste: ihre Länge² ist ${fm(len2[i])} LE².`, why: "Der Abstand ist die kleinste Entfernung von R zu E.", next: "Vergleiche alle vier Strecken: Welche ist am kürzesten?", short: `Richtig: Strecke ${rightLetter}.` };
  });
  const s1 = step("Welche Strecke gibt den Abstand von R zu E an?", [fig, table, singleFixed(optList, opts.indexOf(rightLetter), 0)], withLen ? `Vergleiche die vier Längen² in der Tabelle: Welche Strecke von R(${f.R.join("|")}) hat den kleinsten Wert?` : `Vergleiche die vier Strecken in der Tabelle: Welche ist von R(${f.R.join("|")}) aus am kürzesten?`, `Strecke ${rightLetter}`, [
    W("Längen vergleichen", "Zu jedem Endpunkt gehört ein Vektor von R aus; seine Länge zum Quadrat ist die Summe der Koordinatenquadrate.", `\\left|\\overrightarrow{RF}\\right|^{2}=${subV(f.F, f.R).map((x) => `${tp(x)}^{2}`).join("+")}=${tn(len2[iF])}\\text{ LE}^{2}`),
    W("Kürzeste Strecke", "Die kürzeste Strecke ist das Lot; sie steht senkrecht auf E.", `\\left|\\overrightarrow{RF}\\right|^{2}=${tn(len2[iF])}<${tn(Math.min(...len2.slice(0, 3)))}`),
  ]);
  const R1 = [
    "Sie steht senkrecht auf E; jede andere Strecke von R zu E ist länger.",
    "Sie ist die Kathete eines rechtwinkligen Dreiecks, dessen Hypotenuse jede andere Strecke von R zu E ist.",
    "Sie steht senkrecht auf E und ist deshalb die kürzeste.",
  ];
  const W1 = [
    { text: "Sie ist die längste Strecke von R nach E, weil sie am weitesten ausholt.", message: "Sie ist nicht die längste, sondern die kürzeste der Strecken." },
    { text: "Sie verläuft parallel zu E und trifft die Ebene deshalb nie.", message: "Eine Strecke von R aus kann nicht parallel zu E sein: Sie trifft E in einem Punkt." },
    { text: "Sie endet auf einer Koordinatenachse, deshalb ist sie kürzer als die anderen.", message: "Dass ein Endpunkt auf einer Achse liegt, sagt nichts über die Länge." },
    { text: "Sie beginnt im Ursprung des Koordinatensystems.", message: "Alle Strecken beginnen in R, nicht im Ursprung." },
    { text: "Ihre Koordinaten sind die kleinsten Zahlen im Vergleich.", message: "Kleine Koordinaten machen eine Strecke nicht kürzer." },
    { text: "Sie ist kürzer, weil ihr Endpunkt dem Ursprung am nächsten liegt.", message: "Der Abstand zum Ursprung spielt für die Länge der Strecke keine Rolle." },
    { text: "Sie verläuft parallel zu E; deshalb ist sie kürzer als jede Strecke, die E trifft.", message: "Jede Strecke von R zu einem Punkt von E trifft E; keine verläuft parallel dazu." },
  ];
  const rightTxt = pick(rng, R1);
  const wrongTxt = shuffle(rng, W1).slice(0, 2);
  const s2 = step("Warum ist das die kürzeste Strecke?", [choiceOf(rng, rightTxt, wrongTxt.map((t) => ({ text: t.text, message: t.message, why: "Entscheidend ist der rechte Winkel zwischen Strecke und Ebene.", next: "Denke an das rechtwinklige Dreieck mit R, F und einem anderen Punkt von E.", short: `Richtig: ${rightTxt}` })), 0)], `Welchen Winkel bildet die Strecke von R(${f.R.join("|")}) mit E? Denk an das Dreieck mit F und einem weiteren Punkt von E.`, rightTxt, [
    W("Rechtwinkliges Dreieck", "R, F und ein weiterer Punkt X von E bilden ein Dreieck mit rechtem Winkel bei F.", "\\left|\\overrightarrow{RX}\\right|^{2}=\\left|\\overrightarrow{RF}\\right|^{2}+\\left|\\overrightarrow{FX}\\right|^{2}"),
    W("Folgerung", "Die Hypotenuse RX ist länger als die Kathete RF. Das Lot ist die kürzeste Verbindung.", "\\left|\\overrightarrow{RX}\\right|>\\left|\\overrightarrow{RF}\\right|"),
  ]);
  return { intro: [givenLines([eqn(f.E), pt("R", f.R)])], steps: [s1, s2], context: `begriffe2-${withLen ? "tab" : "ohne"}` };
}

interface Statement { text: string; ok: boolean; why?: string; wrong?: string[]; msg?: string }
const BANK: Statement[] = [
  { text: "Die Lotgerade von R auf E hat einen Normalenvektor von E als Richtungsvektor.", ok: true },
  { text: "Zu jedem Punkt R gibt es genau eine Gerade durch R, die E senkrecht schneidet.", ok: true },
  { text: "Liegt R in E, so ist der Abstand von R zu E gleich 0.", ok: true },
  { text: "Die Lotgerade ist zu jedem Spannvektor von E orthogonal.", ok: true },
  { text: "Zwei Punkte derselben Lotgeraden haben denselben Lotfußpunkt.", ok: true },
  { text: "Der Abstand zweier paralleler Ebenen ist der Abstand eines beliebigen Punktes der einen zur anderen.", ok: true },
  { text: "Der Lotfußpunkt ist der von R am weitesten entfernte Punkt von E.", ok: false, msg: "Das Lot ist die kürzeste Verbindung.", why: "Das Lot ist die kürzeste Verbindung: F hat die kleinste Entfernung zu R.", wrong: ["Der Lotfußpunkt liegt nicht in E, sondern auf der Lotgeraden von R.", "R hat zu allen Punkten von E dieselbe Entfernung, auch zu F aus dem Lot."] },
  { text: "Die Strecke von R zu einem beliebigen Punkt von E ist so lang wie das Lot.", ok: false, msg: "Nur eine Strecke ist das Lot.", why: "Nur zum Lotfußpunkt ist die Entfernung am kleinsten, sonst ist sie länger.", wrong: ["Das Lot ist länger als jede andere Strecke von R zu einem Punkt von E.", "Jede Strecke von R zu einem Punkt von E steht senkrecht auf der Ebene E."] },
  { text: "Der Abstand von R zu E hängt von der Wahl des Normalenvektors ab.", ok: false, msg: "Ein anderer Normalenvektor ändert nur die Rechnung.", why: "Der Abstand ist eine Länge in der Figur; ein anderes n ändert sie nicht.", wrong: ["Mit einem längeren Normalenvektor wird auch der Abstand entsprechend größer.", "Der Abstand ist immer gleich dem Betrag des Normalenvektors von E."] },
  { text: "Die Lotgerade von R auf E verläuft parallel zu E.", ok: false, msg: "Die Lotgerade steht senkrecht auf E.", why: "Sie hat die Richtung von n und trifft E senkrecht in einem Punkt.", wrong: ["Eine Gerade, die E schneidet, liegt immer in E selbst und ist parallel dazu.", "Sie liegt in E und hat dieselbe Richtung wie die Ebene selbst."] },
  { text: "Jede Gerade durch R schneidet E senkrecht.", ok: false, msg: "Nur eine Gerade durch R ist die Lotgerade.", why: "Nur eine Gerade durch R, die Lotgerade, steht senkrecht auf der Ebene.", wrong: ["Durch R verläuft keine Gerade, die E überhaupt schneiden könnte.", "Alle Geraden durch R haben denselben Richtungsvektor wie die Lotgerade."] },
  { text: "Der Abstand von R zu E ist größer als die Entfernung von R zu jedem Punkt von E.", ok: false, msg: "Der Abstand ist die kleinste Entfernung.", why: "Er ist die kleinste Entfernung, also höchstens so groß wie jede andere.", wrong: ["Er ist die größte Entfernung von R zu allen Punkten der Ebene E.", "Alle Entfernungen von R zu Punkten der Ebene E sind genau gleich groß."] },
];
/** Beispielskizze (ohne Zufall): Ebene E, Punkt R, Lot RF mit Lotfußpunkt F und zwei weitere Strecken von R zu E – ohne Längen */
const BEGRIFFE_VIEW = { az: 30, el: 22 };
const sub3 = (a: readonly number[], b: readonly number[]): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function begriffeSketch(): Content | null {
  // schräger Blick: E erscheint als Parallelogramm; rechter Winkel zwischen dem Lot und der Strecke F–A, die in E liegt
  const R: P3 = [0, 0, 4], F: P3 = [0, 0, 0], A: P3 = [2.5, 1, 0], B: P3 = [-1.5, 2, 0];
  return zoomFig({
    planes: [square([0.3, 0.6, 0], [0, 0, 1], 3.4, "E")],
    points: [{ at: R, label: "R" }, { at: F, label: "F", color: "g3" }, { at: A }, { at: B }],
    segments: [
      { from: R, to: F, color: "coral" },
      { from: R, to: A, dashed: true, color: "muted" }, { from: R, to: B, dashed: true, color: "muted" },
      { from: F, to: A, color: "muted" },
    ],
    rights: [rightAt(F, R, sub3(A, F))],
  }, BEGRIFFE_VIEW);
}
function begriffeLv3(rng: Rng): { intro: Content[]; steps: ReturnType<typeof step>[]; context: string } | null {
  const nTrue = pick(rng, [1, 2, 2, 3]);
  const trues = shuffle(rng, BANK.filter((b) => b.ok)).slice(0, nTrue);
  const falses = shuffle(rng, BANK.filter((b) => !b.ok)).slice(0, 4 - nTrue);
  const items = shuffle(rng, [...trues, ...falses]);
  const opts = items.map((s) => ({ text: s.text, message: s.ok ? undefined : s.msg, ...(s.ok ? {} : { why: "Die Aussage widerspricht der Definition von Lot, Lotgerade, Lotfußpunkt oder Abstand.", next: "Prüfe die Aussage an einer Skizze von E, R und F.", short: "Diese Aussage ist falsch." }) }));
  const c = multiFixed(opts, items.map((s, i) => (s.ok ? i : -1)).filter((i) => i >= 0));
  const probe = [...items].sort((a, b) => a.text.length - b.text.length)[0].text;
  const s1 = step("Welche Aussagen sind wahr?", [c], `Nimm „${probe}“: Gilt sie immer, oder findest du ein Gegenbeispiel? Stell dir dazu $E$, $R$ und $F$ vor.`, `${nTrue} Aussage${nTrue === 1 ? "" : "n"} wahr`, [
    W("Lot und Abstand", "Das Lot von R auf E ist die kürzeste Verbindung zu E. Der Abstand ist seine Länge.", "d\\left(R;E\\right)=\\left|\\overrightarrow{RF}\\right|"),
    W("Lotgerade", "Die Lotgerade hat einen Normalenvektor von E als Richtungsvektor und steht senkrecht auf jedem Spannvektor.", "\\vec{n}\\cdot\\vec{u}=0\\quad\\text{für jeden Spannvektor }\\vec{u}"),
  ]);
  const firstFalse = items.find((s) => !s.ok)!;
  const why = firstFalse.why!;
  const s2 = step("Warum ist die erste falsche Aussage falsch?", [choiceOf(rng, why, firstFalse.wrong!.map((t) => ({ text: t, message: "Das ist kein Grund für die Aussage.", why: "Prüfe die Aussage an einer Skizze.", next: "Wie liegen Lot, Lotgerade und Ebene zueinander?" })), 0)], "Nimm die falsche Aussage und prüfe sie: Gilt sie für jede Gerade oder Strecke durch $R$, oder nur für das Lot?", why, [
    W("Aussage prüfen", `Die Aussage „${firstFalse.text}“ stimmt nicht.`),
    W("Begründung", why),
  ]);
  // Tipp-Bild „Skizze“ (zuschaltbar): zeigt Lot und Vergleichsstrecken ohne Längen
  const sk = begriffeSketch();
  if (sk) { s1.hintShow = [sk]; s2.hintShow = [sk]; }
  // auch im Lösungsweg (nach der Antwort): Lot RF und zwei längere Vergleichsstrecken
  s1.worked = [...(s1.worked ?? []), ...workedFig("Skizze", "Das Lot RF trifft E senkrecht; jede andere Strecke von R zu E (gestrichelt) ist länger. Das Bild lässt sich drehen.", sk)];
  return { intro: [{ t: "text", parts: ["Gegeben sind eine Ebene E, ein Punkt R außerhalb von E und der Lotfußpunkt F von R auf E."] }], steps: [s1, s2], context: `begriffe3-${nTrue}` };
}
reg("abstand-pe-begriffe", begriffeLv1, begriffeLv2, begriffeLv3);

// ===========================================================================
// 2. abstand-koordinatenebenen-achsen

const CP = [
  { name: "x₁x₂-Ebene", tex: "x_1x_2", k: 2 },
  { name: "x₁x₃-Ebene", tex: "x_1x_3", k: 1 },
  { name: "x₂x₃-Ebene", tex: "x_2x_3", k: 0 },
];
const dName = (nm: string) => `d\\left(P;\\ \\text{${nm}}\\right)`;
function ebenenStep(P: V3, plane: (typeof CP)[number]) {
  const c = P[plane.k];
  const other = [0, 1, 2].filter((i) => i !== plane.k);
  const wrongs = other.map((i) => fe(Math.abs(P[i]), `Zur ${plane.name} gehört die Koordinate x${sub(plane.k)}, nicht x${sub(i)}.`, `Die ${plane.name} besteht aus allen Punkten mit x${sub(plane.k)} = 0.`, 0,
    `Für den Abstand zur ${plane.name} zählt nur die Koordinate x${sub(plane.k)}.`, `Richtig: d = |x${sub(plane.k)}| = ${Math.abs(c)} LE.`, "falsche Koordinate", `Abstand zur ${plane.name}: Betrag von x${sub(plane.k)}.`));
  if (c < 0) wrongs.push(fe(c, "Ein Abstand ist nie negativ: Setze Betragsstriche.", "Wie viele Einheiten ist P von der Ebene entfernt – ohne Vorzeichen?", 1,
    "Ein Abstand ist eine Länge und nie negativ.", `Richtig: d = ${Math.abs(c)} LE.`, "Betrag vergessen", "Abstand = |Koordinate|."));
  return numStep({
    instr: `Wie weit ist P von der ${plane.name} entfernt?`,
    lead: `${dName(plane.name)}=`, answer: Math.abs(c), unit: "LE", mistakes: wrongs,
    hint: `Die ${plane.name} besteht aus allen Punkten mit x${sub(plane.k)} = 0. Um wie viele Einheiten ist P davon entfernt?`,
    expl: `${Math.abs(c)} LE`,
    worked: [
      W("Koordinate wählen", `Die ${plane.name} ist die Menge aller Punkte mit x${sub(plane.k)} = 0; der Abstand ist der Betrag der Koordinate x${sub(plane.k)}.`, `${dName(plane.name)}=\\left|x_${plane.k + 1}\\right|`),
      W("Einsetzen", "Der Betrag macht den Abstand nichtnegativ.", `${dName(plane.name)}=${ab(tn(c))}=${tn(Math.abs(c))}\\text{ LE}`),
    ],
  });
}
function koordLv1(rng: Rng) {
  const P = retry(() => { const v = randV(rng, -9, 9, { noZero: true }); return new Set(v.map(Math.abs)).size === 3 ? v : null; });
  const order = shuffle(rng, CP);
  // drei unabhängige Abstände (je |Koordinate|) in einem Schritt
  const s = mergeSteps("Wie weit ist P von den drei Koordinatenebenen entfernt?", order.map((pl) => ebenenStep(P, pl)), { hint: `Bei P(${P.join(" | ")}): Welche Koordinate gehört zur x₂x₃-Ebene, welche zur x₁x₃-Ebene und welche zur x₁x₂-Ebene?`, expl: order.map((pl) => `${Math.abs(P[pl.k])} LE`).join(", ") });
  s.hintRetry = `Welche Koordinate steht quer zu welcher Ebene? Bilde dann von jeder dieser Koordinaten den Betrag.`;
  // Bild: P mit Koordinatenquader – die gestrichelten Kanten an P sind die Lote auf die drei Koordinatenebenen (ohne Längen)
  const f = fig({ points: [{ at: P, label: "P", guides: "box" }] });
  return { intro: [mt(pt("P", P)), ...taskFig(f)], steps: [s], context: "koord1" };
}
const AX = [{ name: "x₁-Achse", tex: "x_1", i: 0 }, { name: "x₂-Achse", tex: "x_2", i: 1 }, { name: "x₃-Achse", tex: "x_3", i: 2 }];
function koordLv2(rng: Rng) {
  const ax = pick(rng, AX);
  const rest = [0, 1, 2].filter((i) => i !== ax.i);
  const P = retry(() => {
    const v = randV(rng, -9, 9, { noZero: true });
    const n = v[rest[0]] ** 2 + v[rest[1]] ** 2;
    const [kk, b] = splitRoot(n);
    return b > 1 && kk > 1 && n <= 200 && v[ax.i] !== 0 && Math.abs(v[rest[0]]) !== Math.abs(v[rest[1]]) ? v : null;
  });
  const n = P[rest[0]] ** 2 + P[rest[1]] ** 2;
  const [a, b] = splitRoot(n);
  const coordNames = (idx: number[]) => idx.map((i) => `x${sub(i)}`).join(" und ");
  const rightTxt = coordNames(rest);
  const pairs = [[0, 1], [0, 2], [1, 2]].filter((p) => coordNames(p) !== rightTxt);
  const wrongs = [...pairs.map((p) => ({ text: coordNames(p), message: `Die Koordinate x${sub(ax.i)} liegt auf der ${ax.name}: ${p.includes(ax.i) ? "Sie spielt für den Abstand zu dieser Achse keine Rolle." : "Es fehlt eine der beiden Koordinaten quer zur Achse."}`, why: "Für den Abstand zur Achse zählen nur die beiden Koordinaten quer zur Achse.", next: "Welche Koordinate ändert sich entlang der Achse?", short: `Richtig: ${rightTxt}.` })), { text: "alle drei Koordinaten", message: `Die Koordinate entlang der ${ax.name} bleibt außen vor.`, why: "Entlang der Achse verändert sich der Abstand nicht.", next: "Zeichne das rechtwinklige Dreieck von P zur Achse.", short: `Richtig: ${rightTxt}.` }];
  const s1 = step(`Welche Koordinaten bestimmen den Abstand von P zur ${ax.name}?`, [choiceOf(rng, rightTxt, wrongs, 0)], `Bei P(${P.join(" | ")}): Welche Koordinate ändert sich, wenn du auf der ${ax.name} entlanggehst?`, rightTxt, [
    W("Quer zur Achse", `Entlang der ${ax.name} verändert sich nur x${sub(ax.i)}. Der Abstand von der Achse hängt von den beiden anderen Koordinaten ab.`, `d\\left(P;\\ \\text{${ax.name}}\\right)=\\sqrt{x_${rest[0] + 1}^{2}+x_${rest[1] + 1}^{2}}`),
    W("Rechtwinkliges Dreieck", "Die Katheten sind die Beträge dieser beiden Koordinaten; die Hypotenuse ist der Abstand (Pythagoras).", "d^{2}=x_i^{2}+x_j^{2}"),
  ]);
  const rootField = mx().t(`${dName(ax.name)}=`);
  rootField.num(a, [], { width: 3 }).t("\\sqrt{").num(b, [], { width: 3 }).t("}\\,\\text{LE}");
  const rf = rootField.done("left");
  rf.groups = [{ kind: "root", coef: 0, rad: 1, value: [a, b], simplify: "remark" }];
  const s2 = step(`Berechne den Abstand von P zur ${ax.name}. Vereinfache die Wurzel.`, [rf], `Welche beiden Koordinaten von P(${P.join(" | ")}) liegen quer zur ${ax.name}? Was ergeben ihre Quadrate?`, `${a}√${b} LE`, [
    W("Quadrate addieren", "Pythagoras mit den beiden Koordinaten quer zur Achse.", `d^{2}=${tp(P[rest[0]])}^{2}+${tp(P[rest[1]])}^{2}=${tn(P[rest[0]] ** 2)}+${tn(P[rest[1]] ** 2)}=${tn(n)}`),
    W("Teilwurzel", `${n} = ${a * a} · ${b}`, `d=\\sqrt{${tn(n)}}=\\sqrt{${tn(a * a)}\\cdot ${tn(b)}}=${tn(a)}\\sqrt{${tn(b)}}\\text{ LE}`),
  ]);
  s2.hintRetry = `Quadriere die beiden Koordinaten quer zur ${ax.name}. Aus ${P[rest[0]] ** 2} + ${P[rest[1]] ** 2} = ${n} ziehst du die Wurzel und vereinfachst sie.`;
  // Bild: Lot von P auf die Achse (ohne Länge), rechter Winkel am Fußpunkt (Zeichen größer als der Punkt F, gut zu sehen)
  const A: P3 = [0, 0, 0]; A[ax.i] = P[ax.i];
  const e: P3 = [0, 0, 0]; e[ax.i] = 1;
  const f = fig({ points: [{ at: P, label: "P" }, { at: A, label: "F", color: "g3" }], segments: [{ from: P, to: A, dashed: true, color: "aux" }], rights: [{ ...rightAt(A, P, e), r: Math.round(Math.hypot(P[0] - A[0], P[1] - A[1], P[2] - A[2]) * 22) / 100 }] });
  return { intro: [mt(pt("P", P)), ...taskFig(f)], steps: [s1, s2], context: `koord2-${ax.i}` };
}
/** Parameterbereiche der beiden Geradenstücke, deren Bilder (Schrägbild) sich nicht kreuzen – sonst sähe es nach einem Schnittpunkt aus */
function apartTs(g: { p: V3; u: V3 }, h: { p: V3; u: V3 }): { tg: [number, number]; th: [number, number] } {
  const pr = (p: readonly number[]) => project3(p);
  const seg = (l: { p: V3; u: V3 }, c: number) => { const ext = Math.max(0.6, 1 / Math.sqrt(n2V(l.u))); return [pr(addV(l.p, mulV(l.u, c - 1 - ext))), pr(addV(l.p, mulV(l.u, c + 1 + ext)))]; };
  const cross2 = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const meet = (a: number[][], b: number[][]) => cross2(a[0], a[1], b[0]) * cross2(a[0], a[1], b[1]) < 0 && cross2(b[0], b[1], a[0]) * cross2(b[0], b[1], a[1]) < 0;
  const gap = (a: number[][], b: number[][]) => Math.min(...[0, 0.25, 0.5, 0.75, 1].flatMap((s) => [0, 0.25, 0.5, 0.75, 1].map((t) => Math.hypot(a[0][0] + s * (a[1][0] - a[0][0]) - b[0][0] - t * (b[1][0] - b[0][0]), a[0][1] + s * (a[1][1] - a[0][1]) - b[0][1] - t * (b[1][1] - b[0][1])))));
  let best: { tg: [number, number]; th: [number, number]; sc: number } = { tg: [-1, 1], th: [-1, 1], sc: -Infinity };
  for (const cg of [0, -1, 1, -2, 2]) for (const ch of [0, -1, 1, -2, 2]) {
    const a = seg(g, cg), b = seg(h, ch);
    if (meet(a, b)) continue;
    const sc = Math.min(gap(a, b), 1.5) - 0.1 * (Math.abs(cg) + Math.abs(ch));
    if (sc > best.sc) best = { tg: [cg - 1, cg + 1], th: [ch - 1, ch + 1], sc };
  }
  return best;
}
const PYT: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]];
function koordLv3(rng: Rng) {
  if (coin(rng)) {
    if (coin(rng)) {
      // gleicher Abstand von zwei Koordinatenebenen
      const [i, j] = shuffle(rng, [0, 1, 2]).slice(0, 2); // i: unbekannte Koordinate a, j: Vergleichskoordinate
      const k = 3 - i - j;
      const cj = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
      const ck = retry(() => { const x = randInt(rng, -9, 9); return x !== 0 && Math.abs(x) !== cj ? x : null; });
      const P: (number | string)[] = [0, 0, 0];
      P[i] = "a"; P[j] = coin(rng) ? cj : -cj; P[k] = ck;
      const planeOf = (idx: number) => CP.find((p) => p.k === idx)!;
      const ptTex = `P\\left(${P.map((x) => (typeof x === "string" ? x : tn(x))).join("\\,|\\,")}\\right)`;
      const wrongs = [
        { text: dl(`a=${cj}`), message: "Betragsstriche fehlen: Auch ein negatives a hat den Abstand |a| von der Ebene.", why: "Der Abstand von der Ebene ist der Betrag der Koordinate.", next: "Schreibe beide Abstände mit Betragsstrichen.", short: `Richtig: |a| = ${cj}.` },
        { text: dl(`\\left|a\\right|=${Math.abs(ck)}`), message: "Hier steht die Koordinate, die zu keiner der beiden Ebenen gehört.", why: `Zu den beiden Ebenen gehören die Koordinaten x${sub(i)} und x${sub(j)}.`, next: "Welche Koordinate gehört zu welcher Ebene?", short: `Richtig: |a| = ${cj}.` },
        { text: dl(`\\left|a\\right|=${cj + Math.abs(ck)}`), message: "Die Abstände werden gleichgesetzt, nicht addiert.", why: "Gleicher Abstand heißt: die beiden Beträge sind gleich.", next: "Setze die beiden Abstände gleich.", short: `Richtig: |a| = ${cj}.` },
      ];
      const right = dl(`\\left|a\\right|=${cj}`);
      const s1 = step(`P hat von der ${planeOf(i).name} und von der ${planeOf(j).name} denselben Abstand. Welche Gleichung beschreibt das?`, [choiceOf(rng, right, wrongs, 0)], `P(${P.map((x) => (typeof x === "string" ? x : tn(x))).join(" | ")}) hat zu beiden Ebenen denselben Abstand. Welche Koordinate gehört zu welcher Ebene?`, `|a| = ${cj}`, [
        W("Abstände aufschreiben", `Von der ${planeOf(i).name}: Betrag von x${sub(i)}. Von der ${planeOf(j).name}: Betrag von x${sub(j)}.`, `d_1=\\left|a\\right|,\\quad d_2=\\left|${tn(P[j] as number)}\\right|=${tn(cj)}`),
        W("Gleichsetzen", "Gleicher Abstand bedeutet d₁ = d₂.", `\\left|a\\right|=${tn(cj)}`),
      ]);
      const s2 = numStep({ instr: "Bestimme die kleinere Lösung a₁.", lead: "a_1=", answer: -cj, hint: `Welche zwei Zahlen haben den Betrag ${cj}? Welche davon ist die kleinere?`, expl: "Der Betrag eines Zahlenwerts ist 5 für zwei Zahlen: eine positive und eine negative.", worked: [
        W("Betragsgleichung", "Zwei Zahlen haben denselben Betrag: eine positive und ihre Gegenzahl.", `\\left|a\\right|=${tn(cj)}\\ \\Rightarrow\\ a=-${tn(cj)}\\text{ oder }a=${tn(cj)}`),
        W("Kleinere Lösung", "Die kleinere der beiden Lösungen ist die negative.", `a_1=-${tn(cj)}`),
      ], mistakes: [fe(cj, "Das ist die größere Lösung. Hier ist die kleinere gefragt.", "Es gibt zwei Lösungen: Die kleinere ist negativ.", 1,
        "Die Betragsgleichung |a| = c hat zwei Lösungen: a = c und a = −c.", `Richtig: a₁ = −${cj}.`, "andere Lösung", "|a| = c ⇒ a = ±c.")] });
      const s3 = numStep({ instr: "Bestimme die größere Lösung a₂.", lead: "a_2=", answer: cj, hint: `Welche der beiden Zahlen mit Betrag ${cj} ist die größere?`, expl: "Die Betragsgleichung hat zwei Lösungen.", worked: [
        W("Betragsgleichung", "Beide Vorzeichen sind möglich.", `\\left|a\\right|=${tn(cj)}\\ \\Rightarrow\\ a=-${tn(cj)}\\text{ oder }a=${tn(cj)}`),
        W("Größere Lösung", "Die größere der beiden Lösungen ist die positive.", `a_2=${tn(cj)}`),
      ], mistakes: [fe(-cj, "Das ist die kleinere Lösung. Hier ist die größere gefragt.", "Es gibt zwei Lösungen: Die größere ist positiv.", 1,
        "Die Betragsgleichung |a| = c hat zwei Lösungen: a = c und a = −c.", `Richtig: a₂ = ${cj}.`, "andere Lösung", "|a| = c ⇒ a = ±c.")] });
      const s23 = mergeSteps("Bestimme beide Lösungen: die kleinere a₁ und die größere a₂.", [s2, s3], { line: true, sep: "\\quad\\text{und}\\quad ", hint: `Welche zwei Zahlen haben den Betrag ${cj}? Ordne dann a₁ und a₂ zu.`, expl: `a₁ = ${-cj}, a₂ = ${cj}` });
      s23.hintRetry = `Quadriere ${cj}; die Wurzel daraus hat ein positives und ein negatives Vorzeichen.`;
      return { intro: [mt(ptTex)], steps: [s1, s23], context: "koord3-ebenen" };
    }
    // Abstand von einer Achse gegeben
    const [pa, pb, pc] = pick(rng, PYT);
    const ax = pick(rng, AX);
    const rest = [0, 1, 2].filter((i) => i !== ax.i);
    const swap = coin(rng);
    const leg = swap ? pb : pa; // bekannte Kathete
    const unk = swap ? pa : pb; // a = ±unk
    const P: (number | string)[] = [0, 0, 0];
    P[rest[0]] = "a"; P[rest[1]] = coin(rng) ? leg : -leg; P[ax.i] = randInt(rng, 1, 9) * (coin(rng) ? 1 : -1);
    const ptTex = `P\\left(${P.map((x) => (typeof x === "string" ? x : tn(x))).join("\\,|\\,")}\\right)`;
    const right = dl(`\\sqrt{a^{2}+${leg}^{2}}=${pc}`);
    const wrongs = [
      { text: dl(`a+${leg}=${pc}`), message: "Der Abstand von einer Achse ist eine Wurzel aus der Quadratsumme, keine Summe der Koordinaten.", why: "Pythagoras: Der Abstand ist die Hypotenuse.", next: "Quadriere die Koordinaten und ziehe die Wurzel.", short: `Richtig: √(a² + ${leg}²) = ${pc}.` },
      { text: dl(`a^{2}+${leg}^{2}=${pc}`), message: "Die Wurzel fehlt: Die Quadratsumme ist erst d².", why: "Der Abstand ist die Wurzel aus der Quadratsumme.", next: "Setze d = √(…) an.", short: `Richtig: √(a² + ${leg}²) = ${pc}.` },
      { text: dl(`\\sqrt{a^{2}+${Math.abs(P[ax.i] as number)}^{2}}=${pc}`), message: `Die Koordinate x${sub(ax.i)} liegt auf der ${ax.name} und zählt nicht.`, why: "Es zählen die beiden Koordinaten quer zur Achse.", next: "Welche beiden Koordinaten stehen quer zur Achse?", short: `Richtig: √(a² + ${leg}²) = ${pc}.` },
    ];
    const s1 = step(`P hat von der ${ax.name} den Abstand ${pc}. Welche Gleichung beschreibt das?`, [choiceOf(rng, right, wrongs, 0)], `Bei P(${P.map((x) => (typeof x === "string" ? x : tn(x))).join(" | ")}): Welche beiden Koordinaten stehen quer zur ${ax.name}?`, `√(a² + ${leg}²) = ${pc}`, [
      W("Abstand von der Achse", "Pythagoras mit den beiden Koordinaten quer zur Achse.", `d=\\sqrt{x_${rest[0] + 1}^{2}+x_${rest[1] + 1}^{2}}`),
      W("Einsetzen", "Der Abstand ist gegeben.", `\\sqrt{a^{2}+${tn(leg)}^{2}}=${tn(pc)}`),
    ]);
    const mk2 = (lo: boolean) => numStep({ instr: `Bestimme die ${lo ? "kleinere" : "größere"} Lösung a${lo ? "₁" : "₂"}.`, lead: `a_${lo ? 1 : 2}=`, answer: lo ? -unk : unk, hint: `Setze beide Seiten von √(a² + ${leg}²) = ${pc} ins Quadrat: Welchen Wert hat a²?`, expl: "Quadriere beide Seiten und löse nach a² auf; dann gibt es zwei Lösungen.", mistakes: [fe(lo ? unk : -unk, `Das ist die ${lo ? "größere" : "kleinere"} Lösung.`, "Beide Vorzeichen sind möglich.", 1,
      "Nach dem Wurzelziehen gibt es eine positive und eine negative Lösung.", `Richtig: a${lo ? "₁" : "₂"} = ${lo ? -unk : unk}.`, "andere Lösung", "a² = c ⇒ a = ±√c."), fe(pc * pc - leg * leg, "Das ist a². Ziehe noch die Wurzel.", "Aus a² folgt a mit zwei Vorzeichen.", 0,
      "a² ist die Quadratsumme-Differenz; erst die Wurzel liefert a.", `Richtig: a${lo ? "₁" : "₂"} = ${lo ? -unk : unk}.`, "Wurzel vergessen", "a² = c ⇒ a = ±√c.")], worked: [
      W("Quadrieren", "Beide Seiten quadrieren.", `a^{2}+${tn(leg)}^{2}=${tn(pc)}^{2}\\ \\Rightarrow\\ a^{2}=${tn(pc * pc)}-${tn(leg * leg)}=${tn(unk * unk)}`),
      W("Wurzel", "Zwei Lösungen: positiv und negativ.", `a=-${tn(unk)}\\text{ oder }a=${tn(unk)}`),
    ] });
    const s23 = mergeSteps("Bestimme beide Lösungen: die kleinere a₁ und die größere a₂.", [mk2(true), mk2(false)], { line: true, sep: "\\quad\\text{und}\\quad ", hint: `In P(${P.map((x) => (typeof x === "string" ? x : tn(x))).join(" | ")}) steht die bekannte Kathete ${leg}. Welche zwei Werte für a ergeben sich aus dem Abstand?`, expl: `a₁ = ${-unk}, a₂ = ${unk}` });
    s23.hintRetry = `Quadriere beide Seiten: ${pc}² − ${leg}² = ${pc * pc - leg * leg}; das ist a². Welche zwei Werte hat a?`;
    return { intro: [mt(ptTex)], steps: [s1, s23], context: "koord3-achse" };
  }
  // zwei Geraden parallel zu einer Koordinatenebene
  const k = pick(rng, [0, 1, 2]);
  const plane = CP.find((p) => p.k === k)!;
  const others = [0, 1, 2].filter((i) => i !== k);
  const c1 = randInt(rng, -4, 4), diff = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
  const c2 = c1 + diff * (coin(rng) ? 1 : -1);
  const lineFor = (c: number) => {
    const p: V3 = [randInt(rng, -4, 4), randInt(rng, -4, 4), randInt(rng, -4, 4)];
    p[k] = c;
    const u: V3 = [0, 0, 0];
    u[others[0]] = pick(rng, [-3, -2, -1, 1, 2, 3]); u[others[1]] = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
    return { p, u };
  };
  const g = lineFor(c1);
  const h = retry(() => { const l = lineFor(c2); return isZeroV(crossV(g.u, l.u)) ? null : l; });
  const gl = (nm: string, l: { p: V3; u: V3 }, par: string) => mt(`${nm}\\colon\\ \\vec{x}=${texVec(l.p)}+${par}\\cdot ${texVec(l.u)}`);
  const kopts = ["x₁", "x₂", "x₃"];
  const korder = shuffle(rng, [0, 1, 2]);
  const kopts2 = korder.map((i) => kopts[i]);
  const s1 = step(`Beide Geraden verlaufen parallel zur ${plane.name}. Welche Koordinate ist auf jeder der Geraden konstant?`, [{ t: "choice", options: kopts2, answer: [korder.indexOf(k)], mistakes: kopts2.map((_, j) => { const i = korder[j]; return (i === k ? null : { option: j, message: `Auf der Geraden ändert sich x${sub(i)} mit dem Parameter: In der Richtung steht bei x${sub(i)} eine Zahl ungleich 0.`, why: `Parallel zur ${plane.name} bedeutet: die Koordinate x${sub(k)} bleibt gleich.`, next: "Welche Koordinate hat im Richtungsvektor die Zahl 0?", row: 0, short: "Diese Koordinate ändert sich." }); }).filter((x): x is NonNullable<typeof x> => !!x) } as Content], `Schau auf die Richtungsvektoren (${g.u.map(fm).join("|")}) von g und (${h.u.map(fm).join("|")}) von h: Was bedeutet eine 0 an einer Stelle für den Parameter?`, kopts[k], [
    W("Richtungsvektor", `In den Richtungsvektoren steht an der Stelle x${sub(k)} eine 0: Diese Koordinate bleibt konstant.`, `u_${k + 1}=0,\\quad v_${k + 1}=0`),
    W("Konstante Koordinate", `Beide Geraden verlaufen parallel zur ${plane.name}.`, `x_${k + 1}=\\text{konstant}`),
  ]);
  const f2 = mx().t(`\\begin{aligned}g\\colon\\ x_${k + 1}&=`).num(c1, [], { width: 3 }).t(`\\\\h\\colon\\ x_${k + 1}&=`).num(c2, [], { width: 3 }).t("\\end{aligned}");
  const s2 = step("Lies die konstanten Werte aus den Stützvektoren ab.", [f2.done("left")], `Vergleiche die Stützvektoren (${g.p.join("|")}) und (${h.p.join("|")}): Welche Koordinate steht dort ohne Parameter?`, `${c1} und ${c2}`, [
    W("Konstante Koordinate ablesen", "Die konstante Koordinate steht im Stützvektor.", `g:\\ x_${k + 1}=${tn(c1)},\\quad h:\\ x_${k + 1}=${tn(c2)}`),
    W("Lage", `Beide Geraden liegen in zueinander parallelen Ebenen x${"₁₂₃"[k]} = konstant.`, `E_g\\colon\\ x_${k + 1}=${tn(c1)},\\quad E_h\\colon\\ x_${k + 1}=${tn(c2)}`),
  ]);
  const dd = Math.abs(c2 - c1);
  const s3 = numStep({ instr: "Wie weit sind die beiden Geraden voneinander entfernt?", lead: "d\\left(g;h\\right)=", unit: "LE", answer: dd, hint: `Die Geraden liegen in den Ebenen x${sub(k)} = ${fm(c1)} und x${sub(k)} = ${fm(c2)}. Liegen beide auf derselben Seite der ${plane.name}?`, expl: "Die Geraden liegen in zwei parallelen Ebenen. Wie weit sind diese Ebenen voneinander entfernt?", mistakes: [fe(Math.abs(c1) + Math.abs(c2) === dd ? dd + 1 : Math.abs(c1) + Math.abs(c2), "Hier wurden die Beträge addiert. Bei parallelen Ebenen zählt der Unterschied der Werte.", "Wie weit liegen die beiden Werte auf der Zahlengeraden auseinander?", 1,
    "Parallele Ebenen x = c₁ und x = c₂ haben den Abstand |c₂ − c₁|.", `Richtig: d = ${dd} LE.`, "Beträge addiert", "d = |c₂ − c₁|.")], worked: [
    W("Abstand der Ebenen", "Der Abstand paralleler Ebenen x = c₁ und x = c₂ ist der Unterschied der Werte.", `d=\\left|c_2-c_1\\right|=${ab(`${tn(c2)}-${tp(c1)}`)}`),
    W("Ergebnis", "Der Abstand ist der Betrag der Differenz.", `d=${tn(dd)}\\text{ LE}`),
  ] });
  s3.hintRetry = `Die Geraden liegen in den Ebenen x${sub(k)} = ${fm(c1)} und x${sub(k)} = ${fm(c2)}. Nimm den Betrag ihrer Differenz, nicht die Summe der Beträge.`;
  // Bild: g und h im Raum (Aufgabe); im Lösungsweg zusätzlich die beiden parallelen Ebenen und der Abstand
  const ek: P3 = [0, 0, 0]; ek[k] = 1;
  const { tg, th } = apartTs(g, h);
  // Lösungsbild: Lot d als gemeinsames Lot (parallel zur x_k-Achse) zwischen den Punkten von g und h mit gleichen übrigen
  // Koordinaten; die Geradenstücke reichen bis dorthin
  const [i0, j0] = others;
  const det = g.u[i0] * -h.u[j0] - g.u[j0] * -h.u[i0];
  const rx = h.p[i0] - g.p[i0], ry = h.p[j0] - g.p[j0];
  const sg = Math.abs(det) > 1e-9 ? (rx * -h.u[j0] - ry * -h.u[i0]) / det : (tg[0] + tg[1]) / 2;
  const sh = Math.abs(det) > 1e-9 ? (g.u[i0] * ry - g.u[j0] * rx) / det : (th[0] + th[1]) / 2;
  const tg2: [number, number] = [Math.min(tg[0], sg - 0.6), Math.max(tg[1], sg + 0.6)], th2: [number, number] = [Math.min(th[0], sh - 0.6), Math.max(th[1], sh + 0.6)];
  const endsOf = (l: { p: V3; u: V3 }, ts: [number, number]): P3[] => { const ext = Math.max(0.6, 1 / Math.sqrt(n2V(l.u))); return [addV(l.p, mulV(l.u, ts[0] - ext)) as P3, addV(l.p, mulV(l.u, ts[1] + ext)) as P3]; };
  const ends = [...endsOf(g, tg2), ...endsOf(h, th2)];
  // beide Ebenenstücke deckungsgleich hintereinander (gleiche Mitte quer zu x_k), groß genug für beide Geradenstücke
  const ctr = (c: number): P3 => { const q = ends.reduce((a, e) => addV(a, mulV(e, 1 / ends.length)), [0, 0, 0] as V3) as P3; q[k] = c; return q; };
  const half = halfFor(ctr(c1), ek, ends, 3);
  const gm = addV(g.p, mulV(g.u, sg)) as P3, hm = addV(h.p, mulV(h.u, sh)) as P3;
  // Lösungsbild: Ausschnitt OHNE Achsen (d läuft parallel zur x_k-Achse und läge im Schrägbild sonst stets auf deren
  // Richtung), Blick so, dass d kaum verkürzt quer zu g und h läuft; kleines Winkelzeichen an h
  const lines = (a2: [number, number], b2: [number, number]) => [{ p: g.p, u: g.u, ts: a2, label: "g", color: "g1" as const }, { p: h.p, u: h.u, ts: b2, label: "h", color: "g2" as const }];
  const gh = (o: { planes?: boolean } = {}) => (o.planes ? zoomFig({
    lines: lines(tg2, th2),
    planes: [square(ctr(c1), ek, half, `x${sub(k)} = ${fm(c1)}`, "accent"), square(ctr(c2), ek, half, `x${sub(k)} = ${fm(c2)}`, "coral")],
    points: [{ at: gm }, { at: hm }],
    segments: [{ from: gm, to: hm, color: "g3" as const, label: "d" }],
    rights: [{ ...rightAt(hm, gm, mulV(h.u, 1 / Math.sqrt(n2V(h.u)))), r: Math.round(Math.min(0.6, 0.12 * dd) * 100) / 100 }],
  }) ?? fig({ lines: lines(tg, th) }) : fig({ lines: lines(tg, th) }));
  s3.worked = [...(s3.worked ?? []), ...workedFig("Bild", `g und h liegen in zwei parallelen Ebenen x${sub(k)} = konstant; ihr Abstand ist der Abstand der Geraden. Das Bild lässt sich drehen.`, gh({ planes: true }))];
  return { intro: [gl("g", g, "s"), gl("h", h, "t"), ...taskFigNote(gh(), "Schrägbild: Wo sich Linien im Bild kreuzen, schneiden sie sich im Raum nicht unbedingt.")], steps: [s1, s2, s3], context: "koord3-geraden" };
}
reg("abstand-koordinatenebenen-achsen", koordLv1, koordLv2, koordLv3);

// ===========================================================================
// 3. abstand-pe-lotgerade

const wGrp = (v: readonly number[], msg: string, next: string, why?: string, short?: string, tag?: string): Wrong => ({ v, message: msg, next, ...(why ? { why } : {}), ...(short ? { short } : {}), ...(tag ? { tag } : {}) });
function lotEbene(rng: Rng, o: { maxZeros: number; minZeros?: number; nMax?: number; rMax?: number }): { n: V3; R: V3; d: number } {
  return retry(() => {
    const n = randV(rng, -(o.nMax ?? 5), o.nMax ?? 5, { maxZeros: o.maxZeros, minZeros: o.minZeros });
    if (isZeroV(n)) return null;
    const R = randV(rng, -(o.rMax ?? 5), o.rMax ?? 5);
    if (isZeroV(R)) return null;
    return { n, R, d: dotV(n, R) - pick(rng, [-3, -2, -1, 1, 2, 3, 4]) * randInt(rng, 1, 3) };
  });
}
const lotSteps = (n: V3, R: V3, ebene: string) => [
  W("Normalenvektor", ebene, `\\vec{n}=${texVec(n)}`),
  W("Lotgerade", "Die Lotgerade geht durch R und hat den Normalenvektor als Richtung.", `g\\colon\\ \\vec{x}=${texVec(R)}+t\\cdot ${texVec(n)}`),
];
function lotWrongs(R: V3, _n: V3): { pW: Wrong[]; uW: Wrong[] } {
  return {
    pW: [wGrp(mulV(R, -1), "Die Gerade soll durch R gehen: Der Stützvektor ist der Ortsvektor von R.", "Setze die Koordinaten von R ein, ohne Vorzeichenwechsel.", "Die Gerade geht durch R: Der Stützvektor ist der Ortsvektor von R.", "Richtig: Stützvektor = Ortsvektor von R.", "Stützvektor")],
    uW: [wGrp(R, "Die Lotgerade verläuft in Richtung des Normalenvektors, nicht in Richtung des Ortsvektors von R.", "Welcher Vektor steht senkrecht auf der Ebene?", "Die Lotgerade steht senkrecht auf E; ihre Richtung ist der Normalenvektor.", "Richtig: Richtungsvektor = n⃗.", "Richtungsvektor")],
  };
}
function lotLv1(rng: Rng) {
  const { n, R, d } = lotEbene(rng, { maxZeros: 1 });
  const E: Pl = { n, d };
  const zeroAt = n.indexOf(0);
  const wr = lotWrongs(R, n);
  const uW: Wrong[] = [...wr.uW, wGrp([n[0], n[1], d], "Die Zahl rechts vom Gleichheitszeichen gehört nicht zum Normalenvektor.", "Der Normalenvektor besteht aus den Koeffizienten vor x₁, x₂, x₃.", "Der Normalenvektor besteht nur aus den drei Koeffizienten vor x₁, x₂, x₃.", "Richtig: Richtungsvektor = Koeffizienten von E.", "falscher Vektor")];
  const gl = glInput("g", R, n, { pWrongs: wr.pW, uWrongs: uW, line: { of: { p: R, u: n } } });
  const s = step("Stelle die Gleichung der Lotgeraden g durch R auf.", [gl], `In E steht rechts ${fm(d)}. Welche drei Zahlen vor x₁, x₂, x₃ bilden einen Vektor senkrecht zu E${zeroAt >= 0 ? ` (das fehlende x${"₁₂₃"[zeroAt]} zählt mit 0)` : ""}?`, `g: x = (${R.map(fm).join(" | ")})ᵀ + t · (${n.map(fm).join(" | ")})ᵀ`, lotSteps(n, R, "Die Koeffizienten vor x₁, x₂, x₃ bilden einen Normalenvektor von E."));
  s.hintRetry = zeroAt >= 0
    ? `Der Stützvektor ist der Ortsvektor von R(${R.join("|")}). In E fehlt x${"₁₂₃"[zeroAt]}, sein Koeffizient ist 0: Welche drei Zahlen bilden die Richtung?`
    : `Der Stützvektor ist der Ortsvektor von R(${R.join("|")}); als Richtung dienen die drei Koeffizienten vor x₁, x₂, x₃ in E. Welche Geradengleichung entsteht?`;
  return { intro: [givenLines([eqn(E), pt("R", R)])], steps: [s], context: "lotgerade1" };
}
function lotLv2(rng: Rng) {
  const n = retry(() => { const v = randV(rng, -5, 5, { minZeros: 1, maxZeros: 1 }); return isZeroV(v) ? null : v; });
  const R = retry(() => { const v = randV(rng, -4, 5); return isZeroV(v) ? null : v; });
  const p = randV(rng, -3, 3);
  const wr = lotWrongs(R, n);
  const uW: Wrong[] = [...wr.uW, wGrp(p, "Das ist der Aufpunkt der Ebene, nicht ihr Normalenvektor.", "Der Normalenvektor steht rechts vom Malpunkt.", "In der Normalengleichung steht der Normalenvektor hinter dem Malpunkt.", "Richtig: Richtungsvektor = n⃗.", "Aufpunkt statt Normalenvektor")];
  const gl = glInput("g", R, n, { pWrongs: wr.pW, uWrongs: uW, line: { of: { p: R, u: n } } });
  const s = step("Stelle die Gleichung der Lotgeraden g durch R auf.", [gl], `Der Aufpunkt p(${p.join("|")}) liegt in E. Welcher Vektor hinter dem Malpunkt gibt die Richtung der Lotgeraden?`, `g: x = (${R.map(fm).join(" | ")})ᵀ + t · (${n.map(fm).join(" | ")})ᵀ`, lotSteps(n, R, "In der Normalengleichung steht der Normalenvektor n direkt hinter dem Malpunkt."));
  s.hintRetry = `Setze den Ortsvektor von R(${R.join("|")}) als Stützvektor ein. Als Richtungsvektor dient der Normalenvektor hinter dem Malpunkt der Normalengleichung.`;
  return { intro: [givenLines([normalForm(p, n), pt("R", R)])], steps: [s], context: "lotgerade2" };
}
function lotLv3(rng: Rng) {
  const u = retry(() => { const v = randV(rng, -3, 3, { maxZeros: 1 }); return isZeroV(v) ? null : v; });
  const w = retry(() => { const v = randV(rng, -3, 3, { maxZeros: 1 }); return isZeroV(v) || isZeroV(crossV(u, v)) ? null : v; });
  const n = crossV(u, w);
  if (n.some((x) => Math.abs(x) > 9) || n.every((x) => x === 0)) return null;
  const p = randV(rng, -3, 4);
  const R = retry(() => { const v = randV(rng, -4, 4); return v.some((x) => x < 0) && !isZeroV(v) ? v : null; });
  const sampleN = mulV(n, 1);
  const nf = mx().t("\\vec{n}=").col(sampleN, { rule: { is: "orthogonal", to: [u, w] }, name: "Normalenvektor", wrongs: [{ v: u, message: "Das ist ein Spannvektor der Ebene, kein Normalenvektor.", next: "Der Normalenvektor steht senkrecht auf beiden Spannvektoren.", why: "Die Ebene wird von u und w aufgespannt; n steht auf beiden senkrecht.", short: "Richtig: n⃗ = u⃗ × w⃗.", tag: "Spannvektor" }] }).done("left");
  const s1 = step("Bestimme einen Normalenvektor der Ebene.", [nf], `Welcher Vektor steht senkrecht auf u(${u.join("|")}) und w(${w.join("|")})?`, `n = (${n.map(fm).join(" | ")})ᵀ`, [
    W("Vektorprodukt", "Der Normalenvektor ist das Vektorprodukt der Spannvektoren.", `\\vec{n}=\\vec{u}\\times\\vec{w}=${texVec(u)}\\times ${texVec(w)}`),
    W("Ergebnis", "Jedes Vielfache davon ist auch ein Normalenvektor.", `\\vec{n}=${texVec(n)}`),
  ]);
  const wr = lotWrongs(R, n);
  const gl = glInput("g", R, n, { pWrongs: wr.pW, uWrongs: [...wr.uW, wGrp(u, "Das ist ein Spannvektor der Ebene: Die Lotgerade steht senkrecht dazu.", "Verwende den Normalenvektor aus dem ersten Schritt.", "Die Lotgerade steht senkrecht auf E: Ihre Richtung ist der Normalenvektor.", "Richtig: Richtungsvektor = n⃗.", "Spannvektor")], line: { of: { p: R, u: n } } });
  const s2 = step("Stelle die Gleichung der Lotgeraden g durch R auf.", [gl], `Vergleiche u(${u.join("|")}) und w(${w.join("|")}): Welcher Vektor aus dem ersten Schritt steht senkrecht auf E?`, `g: x = (${R.map(fm).join(" | ")})ᵀ + t · (${n.map(fm).join(" | ")})ᵀ`, lotSteps(n, R, "Der Normalenvektor aus dem ersten Schritt ist die Richtung der Lotgeraden."));
  s1.hintRetry = `Rechne u × w komponentenweise: Die erste Komponente ist ${pnum(u[1])}·${pnum(w[2])} − ${pnum(u[2])}·${pnum(w[1])}. Die anderen beiden entstehen genauso.`;
  s2.hintRetry = `Der Stützvektor ist der Ortsvektor von R(${R.join("|")}); als Richtung dient der Normalenvektor aus dem ersten Schritt. Welche Geradengleichung entsteht?`;
  return { intro: [planeGiven("E", p, u, w), mt(pt("R", R))], steps: [s1, s2], context: "lotgerade3" };
}
reg("abstand-pe-lotgerade", lotLv1, lotLv2, lotLv3);

void addV; void coin; void permSign; void cl; void mulV;
