// Klasse 7 · Kapitel 5 Geometrische Konstruktionen
// (5.1 Mittelsenkrechte und Winkelhalbierende · 5.2 Linien am Kreis · 5.3 Umkreis und Inkreis · 5.4 Seitenhalbierende und Höhen ·
//  5.5 Satz des Thales · Streifzug Beweise). Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Konstruieren mit Zirkel und Lineal geht digital nicht. Geprüft wird das Ergebnis einer Konstruktion (Punkt im
// Koordinatensystem setzen), die zugehörige Eigenschaft (Auswahl, Zahl) oder die Reihenfolge der Konstruktionsschritte.
// Die vier *-konstruieren-Blöcke nutzen den Konstruktions-Baukasten (Zirkel, Schnittpunkte); Punkte müssen auf den vom Kind
// gezeichneten Kreisen liegen (GridPointGap.onCircles), verschiedene Schnittpunkte verschieden sein (distinctFrom).
// Rechnen: Skizzen leicht verzerrt und als „nicht maßstäblich“ gekennzeichnet.

import type { AngleGap, BlockDef, CircleGap, Content, FigureItem, GridPointGap, Inline, Level, Mistake, Pt, Rng, SelectGap, Step, WorkedLine } from "../types";
import { formatNumber } from "../check";
import {
  angGap, angleAt, arc, arcMark, arrange, bounds, circle, dirOf, dist, figure, intersect, jitter, matchNode, mid, mistake, moveItems,
  mod360, NOT_TO_SCALE, num, pick, polar, poly, pt, r3, randInt, range, rightMark, rp, sample, seg, sel, shuffle, single, sortNode, step, text,
  triangleFromAngles, truthTable, txt, type Draft,
} from "./util-f6-k3";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });
const fmt = formatNumber;
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Aylin", "Milan", "Sophie", "Can", "Nele", "Luca"];

type CoordNode = Extract<Content, { t: "coord" }>;
interface Box { x0: number; x1: number; y0: number; y1: number }

// ---------------------------------------------------------------------------
// Rechnen mit Gitterpunkten (Koordinatensystem: y nach oben)

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
const sq = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const same = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
const inBox = (p: Pt, b: Box) => p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.y0 && p[1] <= b.y1;
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const prim = (v: Pt): Pt => { const g = gcd(v[0], v[1]) || 1; return [v[0] / g, v[1] / g]; };
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
const co = (p: Pt) => `(${fmt(p[0])} | ${fmt(p[1])})`;
const nm = (name: string, p: Pt) => name + co(p);
const listDe = (items: string[]) => (items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " und " + items[items.length - 1]);

function latticeIn(b: Box): Pt[] {
  const out: Pt[] = [];
  for (let x = b.x0; x <= b.x1; x++) for (let y = b.y0; y <= b.y1; y++) out.push([x, y]);
  return out;
}

const gp = (label: string, answer: Pt, accept: Pt[] = [], extra: Partial<GridPointGap> = {}): GridPointGap => {
  const rest = accept.filter((p) => !same(p, answer));
  return { gap: "gridpoint", label, answer, ...(rest.length ? { accept: rest } : {}), ...extra };
};

const workedStep = (s: Step, lines: WorkedLine[]): Step => ({ ...s, worked: lines });

function singleM(rng: Rng, correct: string, wrong: { text: string; message: string }[]): Content {
  const options = shuffle(rng, [correct, ...wrong.map((w) => w.text)]);
  return { t: "choice", options, answer: [options.indexOf(correct)], mistakes: wrong.map((w) => ({ option: options.indexOf(w.text), message: w.message })) };
}

const selM = (options: string[], answer: number, messages: Record<number, string>): SelectGap => ({
  gap: "select", options, answer, mistakes: Object.entries(messages).filter(([option]) => Number(option) !== answer).map(([option, message]) => ({ option: Number(option), message })),
});

function coordNode(b: Box, extra: Partial<CoordNode>): Content {
  const node: CoordNode = { t: "coord", xMax: b.x1, yMax: b.y1, ...extra };
  if (b.x0 !== 0) node.xMin = b.x0;
  if (b.y0 !== 0) node.yMin = b.y0;
  return node;
}

/** Parameterbereich der Geraden p + t·d im Kasten */
function tRange(p: Pt, d: Pt, b: Box): [number, number] {
  let lo = -Infinity, hi = Infinity;
  const axes: [number, number, number, number][] = [[p[0], d[0], b.x0, b.x1], [p[1], d[1], b.y0, b.y1]];
  for (const [p0, d0, min, max] of axes) {
    if (Math.abs(d0) < 1e-12) continue;
    const t1 = (min - p0) / d0, t2 = (max - p0) / d0;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
  }
  return [lo, hi];
}
const clipLine = (p: Pt, d: Pt, b: Box): Pt[] => { const [lo, hi] = tRange(p, d, b); return [add(p, mul(d, lo)), add(p, mul(d, hi))].map((q) => [r3(q[0]), r3(q[1])] as Pt); };
const clipRay = (p: Pt, d: Pt, b: Box): Pt[] => { const [, hi] = tRange(p, d, b); const q = add(p, mul(d, hi)); return [p, [r3(q[0]), r3(q[1])]]; };

/** Gitterpunkte p + t·d (d primitiv) im Kasten, t ≠ 0, optional nur mit keep(t) */
function linePoints(p: Pt, d: Pt, b: Box, keep: (t: number) => boolean = () => true): Pt[] {
  const out: Pt[] = [];
  for (let t = -60; t <= 60; t++) if (t !== 0 && keep(t)) { const q = add(p, mul(d, t)); if (inBox(q, b)) out.push(q); }
  return out;
}

/** Punkte nach Abstand zu p sortiert (der nächste zuerst, als Beispiel-Lösung) */
const nearestFirst = (pts: Pt[], p: Pt): Pt[] => [...pts].sort((a, b) => sq(a, p) - sq(b, p));

/** „3 nach rechts und 4 nach oben“ (Koordinatensystem) */
function moveWords(v: Pt): string {
  const parts: string[] = [];
  if (v[0]) parts.push(`${Math.abs(v[0])} nach ${v[0] > 0 ? "rechts" : "links"}`);
  if (v[1]) parts.push(`${Math.abs(v[1])} nach ${v[1] > 0 ? "oben" : "unten"}`);
  return parts.join(" und ") || "0";
}

/** Mehrfachauswahl unter Punktnamen (alphabetisch) */
function pointChoice(labels: string[], correct: string[]): Content {
  const options = [...labels].sort();
  return { t: "choice", options, answer: correct.map((c) => options.indexOf(c)).sort((a, b) => a - b), multiple: true };
}

/** Punkte mit Mindestabstand auswählen */
function pickSpaced(rng: Rng, pool: Pt[], count: number, taken: Pt[], minDist: number): Pt[] | null {
  const out: Pt[] = [];
  for (const p of shuffle(rng, pool)) {
    if (out.length === count) break;
    if ([...taken, ...out].every((q) => dist(p, q) >= minDist)) out.push(p);
  }
  return out.length === count ? out : null;
}

/** Gitterpunkte auf Kreisen: r² → Vektoren */
function circleVectors(r2: number): Pt[] {
  const out: Pt[] = [];
  const r = Math.ceil(Math.sqrt(r2));
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (x * x + y * y === r2) out.push([x, y]);
  return out;
}

// ---------------------------------------------------------------------------
// Zeichnungen (Kästchen, y nach unten)

/** Punkt p um c drehen (Grad, gegen den Uhrzeigersinn) */
const rot = (p: Pt, c: Pt, deg: number): Pt => polar(c, dist(c, p), dirOf(c, p) + deg);
const centroid3 = (pts: Pt[]): Pt => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
/** Fußpunkt des Lots von p auf die Gerade durch a, b */
function foot(p: Pt, a: Pt, b: Pt): Pt {
  const d = sub(b, a);
  const t = dot(sub(p, a), d) / dot(d, d);
  return add(a, mul(d, t));
}
/** Dreieck aus drei Innenwinkeln (bei A, B, C), Grundseite base, zufällig leicht gedreht */
function triangleShape(rng: Rng, angles: [number, number, number], base = 8, spin = 20): Pt[] {
  const tri = triangleFromAngles(angles[0], angles[1], base);
  const c = centroid3(tri);
  const d = randInt(rng, -spin, spin);
  return tri.map((p) => rot(p, c, d));
}
/** Richtung der Winkelhalbierenden bei V zwischen den Schenkeln zu P und Q */
function bisDir(V: Pt, P: Pt, Q: Pt): Pt {
  const u = sub(P, V), v = sub(Q, V);
  const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
  return [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv];
}
const GREEK_OF: Record<string, string> = { A: "α", B: "β", C: "γ" };

// ===========================================================================
// 5.1 Mittelsenkrechte und Winkelhalbierende
// ===========================================================================

// mittelsenkrechte-abstand --------------------------------------------------------

const MARKS = ["P", "Q", "R", "S", "T", "U"];
const SLANTS: Pt[] = [[4, 2], [2, 4], [4, -2], [2, -4], [6, 2], [2, 6], [6, -2], [2, -6], [4, 4], [4, -4], [6, 4], [4, 6], [6, -4], [4, -6], [2, 2], [2, -2]];

function msAbstand(level: Level, rng: Rng): Draft {
  if (level === 3) return msBereich(rng);
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 10 };
  for (let attempt = 0; attempt < 500; attempt++) {
    let A: Pt, B: Pt;
    if (level === 1) {
      const k = randInt(rng, 2, 4);
      const y = randInt(rng, 2, 8);
      const x = randInt(rng, 0, 12 - 2 * k);
      A = [x, y]; B = [x + 2 * k, y];
    } else {
      A = [randInt(rng, 0, 12), randInt(rng, 0, 10)];
      B = add(A, pick(rng, SLANTS));
      if (!inBox(B, box)) continue;
    }
    if (rng() < 0.5) [A, B] = [B, A];
    const M = mid(A, B);
    const v = sub(B, A);
    const offBis = (p: Pt) => Math.abs(dot(sub(p, M), v)) / Math.hypot(v[0], v[1]);
    const onAB = (p: Pt) => cross(sub(p, A), v) === 0;
    const pts = latticeIn(box).filter((p) => !same(p, A) && !same(p, B) && (level === 2 || !onAB(p)));
    const good = pts.filter((p) => sq(p, A) === sq(p, B));
    const near = pts.filter((p) => sq(p, A) !== sq(p, B) && offBis(p) <= 1.6);
    const total = level === 1 ? 5 : 6;
    const nGood = randInt(rng, 2, 3);
    const g = pickSpaced(rng, good, nGood, [A, B], 2);
    if (!g) continue;
    const bad = pickSpaced(rng, near, total - nGood, [A, B, ...g], 2);
    if (!bad) continue;
    const shown = shuffle(rng, [...g, ...bad]);
    const labels = MARKS.slice(0, total);
    const correct = labels.filter((_, i) => g.some((p) => same(p, shown[i])));
    const w = prim([-v[1], v[0]]);
    const marked = shown.map((p, i) => ({ at: p, label: labels[i] }));
    const node = coordNode(box, { points: [{ at: A, label: "A" }, { at: B, label: "B" }, ...(level === 1 ? [{ at: M, label: "M" }] : []), ...marked], lines: [{ points: [A, B] }] });
    const where = level === 1 ? `die senkrechte Gerade durch die Mitte M${co(M)}` : `die Gerade durch M${co(M)}, die von dort in Schritten „${moveWords(w)}“ weitergeht`;
    const main = {
      ...step(
        "Welche der markierten Punkte sind von A und B gleich weit entfernt? Wähle alle aus.",
        [node, pointChoice(labels, correct)],
        level === 1 ? `Zeichne durch M${co(M)} eine Senkrechte zu AB. Welche markierten Punkte liegen auf dieser Geraden?` : `AB führt von A${co(A)} nach B${co(B)}. Wie verläuft die Senkrechte durch die Mitte dieser Strecke?`,
        `Gleich weit von A und B entfernt sind genau die Punkte auf der Mittelsenkrechten von AB. Sie ist ${where}. Darauf liegen ${listDe(correct)}.`,
      ),
      hintRetry: level === 1
        ? `A und B liegen beide auf y = ${fmt(A[1])}, M also auch. Welche markierten Punkte liegen senkrecht über oder unter M?`
        : `Von M${co(M)} aus läuft die Mittelsenkrechte ${moveWords(w)}. Welche Punkte liegen darauf?`,
    };
    if (level === 2) return { steps: [main] };
    return {
      steps: [
        {
          ...step(
            "Setze die Mitte M der Strecke AB.",
            [coordNode(box, { points: [{ at: A, label: "A" }, { at: B, label: "B" }, ...marked], lines: [{ points: [A, B] }], place: [gp("M", M)] })],
            `Zähle die Kästchen zwischen A${co(A)} und B${co(B)}. Bei welcher x-Koordinate liegt die Mitte?`,
            `AB ist ${Math.abs(v[0])} Kästchen lang. Die Mitte liegt ${Math.abs(v[0]) / 2} Kästchen neben A: ${nm("M", M)}.`,
          ),
          hintRetry: `A und B liegen beide auf y = ${fmt(A[1])}, M also auch. Halbiere den Abstand der x-Werte ${fmt(A[0])} und ${fmt(B[0])}.`,
        },
        main,
      ],
    };
  }
  throw new Error("mittelsenkrechte-abstand: keine Aufgabe");
}

const REGION_CTX = [
  { ctx: "wlan", intro: "In einer Schule hängen zwei WLAN-Router A und B. Ein Tablet verbindet sich immer mit dem näheren Router." },
  { ctx: "feuerwehr", intro: "Für den umrandeten Stadtteil gibt es zwei Feuerwachen A und B. Es rückt immer die nähere Wache aus." },
  { ctx: "strand", intro: "Am Nordseestrand stehen zwei Rettungstürme A und B. Bei einem Notfall läuft die Besatzung des näheren Turms los." },
  { ctx: "zeltplatz", intro: "Auf einem Zeltplatz im Harz gibt es zwei Wasserstellen A und B. Alle holen ihr Wasser an der näheren Stelle." },
  { ctx: "eiswagen", intro: "Auf einem Stadtfest stehen zwei Eiswagen A und B. Alle gehen zum näheren Eiswagen." },
  { ctx: "bus", intro: "In einem Wohngebiet gibt es zwei Bushaltestellen A und B. Alle gehen zur näheren Haltestelle." },
  { ctx: "funkmast", intro: "Zwei Handymasten A und B versorgen ein Dorf. Ein Handy verbindet sich mit dem näheren Mast." },
  { ctx: "schulhof", intro: "Auf dem Schulhof gibt es zwei Aufsichtspunkte A und B. Wer Hilfe braucht, geht zur näheren Aufsicht." },
];

function msBereich(rng: Rng): Draft {
  const cols = 12, rows = 9;
  for (let attempt = 0; attempt < 800; attempt++) {
    const w = randInt(rng, 5, 8), h = randInt(rng, 4, 5);
    const x0 = randInt(rng, 0, cols - w), y0 = randInt(rng, 0, rows - h);
    const A: Pt = [randInt(rng, Math.max(0, x0 - 1), Math.min(cols, x0 + w + 1)), randInt(rng, Math.max(0, y0 - 1), Math.min(rows, y0 + h + 1))];
    const B: Pt = [randInt(rng, Math.max(0, x0 - 1), Math.min(cols, x0 + w + 1)), randInt(rng, Math.max(0, y0 - 1), Math.min(rows, y0 + h + 1))];
    if (sq(A, B) < 9) continue;
    const cells: Pt[] = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) cells.push([x, y]);
    const f = (c: Pt) => { const m: Pt = [2 * c[0] + 1, 2 * c[1] + 1]; return sq(m, mul(A, 2)) - sq(m, mul(B, 2)); };
    // Abstand der Kästchenmitte zur Mittelsenkrechten: |f| / (8 · |AB|) – mindestens 0,3 Kästchen, sonst nicht entscheidbar
    if (cells.some((c) => Math.abs(f(c)) / (8 * Math.sqrt(sq(A, B))) < 0.3)) continue;
    const exact = cells.filter((c) => f(c) < 0);
    if (exact.length < 0.3 * cells.length || exact.length > 0.7 * cells.length) continue;
    const c = pick(rng, REGION_CTX);
    const rect: Pt[] = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
    return {
      intro: [text(c.intro)],
      steps: [{
        ...step(
          "Färbe im umrandeten Gebiet alle Kästchen, deren Mitte näher an A als an B liegt.",
          [{ t: "grid", cols, rows, polygons: [{ points: rect }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: mid(A, B), label: "M" }], shade: { gap: "shade", cells, answer: exact.length, exact } }],
          `Durch M geht die Mittelsenkrechte senkrecht zu AB. Welche Kästchen liegen auf der Seite von A${co(A)}?`,
          `Die Mittelsenkrechte von AB trennt die Punkte, die näher an A liegen, von denen, die näher an B liegen. Auf der Seite von A liegen ${exact.length} Kästchen.`,
        ),
        hintRetry: `Von A${co(A)} nach B${co(B)} sind es ${moveWords(sub(B, A))}. Färbe die Kästchen auf der Seite von A${co(A)}.`,
      }],
      context: "bereich: " + c.ctx,
    };
  }
  throw new Error("mittelsenkrechte-abstand L3: keine Aufgabe");
}

// winkelhalbierende-winkelberechnung ----------------------------------------------

function whBerechnung(level: Level, rng: Rng): Draft {
  const S: Pt = [0, 0];
  const flip = rng() < 0.5;
  const m = (d: number) => (flip ? 180 - d : d);
  if (level === 1) {
    let a = 0;
    do a = randInt(rng, 20, 160); while (Math.abs(a - 90) < 15);
    const drawn = jitter(rng, a, 15, 165);
    // liegt h nahe an w, würden die Namen „h“ und „w“ auf denselben Punkt fallen: h dann länger zeichnen
    const H = polar(S, Math.abs(drawn - 90) < 32 ? 8.5 : 6, m(drawn)), R = polar(S, 6, m(0)), W = polar(S, 5.5, 90);
    const base: FigureItem[] = [
      seg(polar(S, 6, m(180)), R, { label: "g" }), seg(S, W, { label: "w", color: "accent" }), seg(S, H, { label: "h" }),
      arcMark(S, R, H, "α", { r: 1.2 }), pt(S, "S"),
    ];
    const eps = Math.abs(90 - a);
    return {
      intro: [text("Die Gerade w halbiert den gestreckten Winkel bei S.")],
      steps: [step(
        `Es ist α = ${a}°. Berechne zuerst den Winkel zwischen g und w, dann ε.`,
        [figure([...base, arcMark(S, W, H, "ε", { r: 2.4, color: "coral" })], { margin: 1.6 }), NOT_TO_SCALE,
          text("∢(g, w) = ", angGap(90, [mistake(180, "Das ist der ganze gestreckte Winkel. w halbiert ihn."), mistake(45, "w halbiert 180°, nicht 90°.")]), "   ε = ", angGap(eps, [
            mistake(180 - a, "w steht senkrecht auf g. Rechne mit 90°, nicht mit 180°."),
            mistake(a / 2, "w halbiert nicht α, sondern den gestreckten Winkel."),
            ...(90 + a <= 180 ? [mistake(90 + a, "ε liegt zwischen w und h. Ziehe den kleineren vom größeren Winkel ab.")] : []),
          ]))],
        `g ist eine Gerade, w halbiert den gestreckten Winkel. Welchen Anteil von 180° hat bei α = ${a}° der Winkel zwischen g und w?`,
        `∢(g, w) = 180° : 2 = 90°. ` + (a < 90 ? `ε = 90° − ${a}° = ${eps}°` : `ε = ${a}° − 90° = ${eps}°`),
      )],
    };
  }
  if (level === 2) {
    let a = 0;
    do a = 2 * randInt(rng, 16, 74); while (Math.abs(a - 90) < 12);
    const drawn = jitter(rng, a, 25, 155);
    const R = polar(S, 6.5, m(0)), L = polar(S, 6.5, m(180)), H = polar(S, 6.5, m(drawn));
    const W1 = polar(S, 6, m(drawn / 2)), W2 = polar(S, 6, m((drawn + 180) / 2));
    const items: FigureItem[] = [
      seg(L, R, { label: "g" }), seg(S, H, { label: "h" }), seg(S, W1, { label: "w₁", color: "accent" }), seg(S, W2, { label: "w₂", color: "accent" }),
      arcMark(S, R, H, undefined, { r: 1.0 }), txt(polar(S, 1.5, m(drawn * 0.28)), "α"), arcMark(S, R, W1, "φ", { r: 2.3 }), arcMark(S, W2, L, "ψ", { r: 2.3 }), arcMark(S, W1, W2, "ε", { r: 3.4, color: "coral" }), pt(S, "S"),
    ];
    const b = 180 - a;
    return {
      intro: [text(`h bildet mit g die Nebenwinkel α = ${a}° und β = ${b}°. w₁ halbiert α, w₂ halbiert β.`)],
      steps: [step(
        "Berechne φ, ψ und ε.",
        [figure(items, { margin: 1.8 }), NOT_TO_SCALE,
          text("φ = ", angGap(a / 2, [mistake(a, "w₁ halbiert α."), mistake(b / 2, "φ gehört zu α, nicht zu β.")]), "   ψ = ", angGap(b / 2, [mistake(b, "w₂ halbiert β."), mistake(a / 2, "ψ gehört zu β, nicht zu α.")]),
            "   ε = ", angGap(90, [mistake(180, "ε besteht nur aus den beiden Hälften, nicht aus α und β."), mistake(a, "ε ist nicht α."), mistake(b, "ε ist nicht β.")]))],
        `Zwischen w₁ und w₂ liegen Teile von α = ${a}° und β = ${b}°. Welche Teile sind das?`,
        `φ = ${a}° : 2 = ${a / 2}°, ψ = ${b}° : 2 = ${b / 2}°, ε = ${a / 2}° + ${b / 2}° = 90°.`,
      )],
    };
  }
  // Stufe 3: Winkelhalbierende im Dreieck oder Rechteck
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    let a = 0, b = 0;
    do { a = 2 * randInt(rng, 15, 50); b = 2 * randInt(rng, 15, 50); } while (a + b > 150 || a === b);
    const da = jitter(rng, a, 20, 110), db = jitter(rng, b, 20, 110);
    const tri = triangleShape(rng, [da, db, 180 - da - db], 9, 0);
    const [A, B, C] = tri;
    const hit = intersect(A, bisDir(A, B, C), B, bisDir(B, A, C));
    const W = hit ? hit.at : C;
    const eps = 180 - a / 2 - b / 2;
    const items: FigureItem[] = [poly(tri), seg(A, W, { color: "accent" }), seg(B, W, { color: "accent" }), arcMark(A, B, C, "α", { r: 1.6 }), arcMark(B, C, A, "β", { r: 1.6 }), arcMark(W, A, B, undefined, { color: "coral" }), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(W, "W")];
    return {
      intro: [text(`Im Dreieck ABC ist α = ${a}° und β = ${b}°. Die Winkelhalbierenden von α und β schneiden sich in W.`)],
      steps: [{
        ...step(
          "Berechne den Winkel ε = ∢AWB.",
          [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("ε = ", angGap(eps, [
            mistake(180 - a - b, "Das ist γ. ε liegt im Dreieck ABW."),
            mistake((a + b) / 2, "Das sind die beiden Winkel bei A und B im Dreieck ABW. Wie groß ist dann der dritte?"),
            mistake(180 - a / 2 - b, "Nur β wird halbiert? Beide Winkelhalbierenden halbieren."),
            mistake(180 - a - b / 2, "Nur α wird halbiert? Beide Winkelhalbierenden halbieren."),
          ]))],
          `Im Dreieck ABW ist der Winkel bei A halb so groß wie α = ${a}°. Wie groß ist der bei B?`,
          `Im Dreieck ABW: ∢WAB = ${a / 2}°, ∢ABW = ${b / 2}°, also ε = 180° − ${a / 2}° − ${b / 2}° = ${eps}°.`,
        ),
        hintRetry: `α = ${a}° wird halbiert, im Dreieck ABW liegen bei A also ${a / 2}°. Wie groß ist der Winkel bei B, und was bleibt für ε?`,
      }],
    };
  }
  if (kind === 1) {
    let a = 0, g = 0;
    do { a = randInt(rng, 30, 85); g = 2 * randInt(rng, 15, 50); } while (180 - a - g < 25 || a === g || Math.abs(180 - a - g - a) < 4);
    const da = jitter(rng, a, 20, 110), dg = jitter(rng, g, 25, 110);
    const tri = triangleShape(rng, [da, 180 - da - dg, dg], 9, 0);
    const [A, B, C] = tri;
    const hit = intersect(C, bisDir(C, A, B), A, sub(B, A));
    const D = hit ? hit.at : mid(A, B);
    const delta = 180 - a - g / 2;
    const items: FigureItem[] = [poly(tri), seg(C, D, { color: "accent" }), arcMark(A, B, C, "α", { r: 1.0 }), arcMark(C, A, B, "γ", { r: 1.4 }), arcMark(D, A, C, "δ", { color: "coral" }), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D")];
    return {
      intro: [text(`Im Dreieck ABC ist α = ${a}° und γ = ${g}°. Die Winkelhalbierende von γ trifft AB im Punkt D.`)],
      steps: [{
        ...step(
          "Berechne den Winkel δ = ∢ADC.",
          [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("δ = ", angGap(delta, [
            mistake(180 - a - g, "Das ist β. δ liegt im Dreieck ADC."),
            mistake(180 - a / 2 - g / 2, "α wird nicht halbiert, nur γ."),
            mistake(a + g / 2, "Das ist der Nebenwinkel von δ."),
          ]))],
          `Im Dreieck ADC ist der Winkel bei C halb so groß wie γ = ${g}°. Welchen Winkel kennst du außerdem?`,
          `Im Dreieck ADC: ∢ACD = ${g}° : 2 = ${g / 2}°, also δ = 180° − ${a}° − ${g / 2}° = ${delta}°.`,
        ),
        hintRetry: `γ = ${g}° wird halbiert, bei C im Dreieck ADC sind es ${g / 2}°. Bei A kennst du α = ${a}°, wie groß bleibt für δ?`,
      }],
    };
  }
  let d = 0;
  do d = randInt(rng, 15, 75); while (Math.abs(d - 45) < 8);
  const dd = Math.min(78, Math.max(12, d + Math.sign(d - 45) * randInt(rng, 3, 6)));
  const wid = r3(10 * Math.cos((dd * Math.PI) / 180)), hei = r3(10 * Math.sin((dd * Math.PI) / 180));
  const A: Pt = [0, 0], B: Pt = [wid, 0], C: Pt = [wid, -hei], D: Pt = [0, -hei];
  const hitW = hei < wid ? ([hei, -hei] as Pt) : ([wid, -wid] as Pt);
  const eps = Math.abs(45 - d);
  const items: FigureItem[] = [
    poly([A, B, C, D]), seg(A, C), seg(A, hitW, { color: "accent", label: "w" }),
    // bei großem δ läge der Name auf der Linie w: dann daneben, nahe AB
    arcMark(A, B, C, d > 55 ? undefined : "δ", { r: 1.4 }), ...(d > 55 ? [txt(polar(A, 1.85, d / 6), "δ")] : []), arcMark(A, hitW, C, "ε", { r: 3.2, color: "coral" }),
    pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"),
  ];
  return {
    intro: [text(`ABCD ist ein Rechteck. Die Diagonale AC bildet mit AB den Winkel δ = ${d}°. w halbiert den Winkel bei A.`)],
    steps: [{
      ...step(
        "Berechne den Winkel ε zwischen w und der Diagonalen AC.",
        [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("ε = ", angGap(eps, [
          mistake(90 - d, "Das ist der Winkel zwischen AC und AD."),
          mistake(Math.round(d / 2), "w halbiert den rechten Winkel bei A, nicht δ."),
          mistake(45 + d, "Ziehe den kleineren vom größeren Winkel ab."),
        ]))],
        `Der Winkel bei A ist 90° groß, δ = ${d}° liegt daneben. Welchen Winkel bildet w mit AB?`,
        `w bildet mit AB den Winkel 90° : 2 = 45°. ε = ${d < 45 ? `45° − ${d}°` : `${d}° − 45°`} = ${eps}°.`,
      ),
      hintRetry: `w halbiert den rechten Winkel bei A, 90° : 2 = 45°. δ = ${d}° liegt zwischen AC und AB, wie groß ist der Unterschied?`,
    }],
  };
}

// winkelhalbierende-koordinaten -----------------------------------------------------

const AXIS_PAIRS: [Pt, Pt][] = [[[1, 0], [0, 1]], [[0, 1], [-1, 0]], [[-1, 0], [0, -1]], [[0, -1], [1, 0]]];
const DIAG_PAIRS: [Pt, Pt][] = [[[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]], [[1, -1], [1, 1]]];
const LEG_DIRS: Pt[] = [[1, 0], [1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]];

function reflectAcross(p: Pt, S: Pt, b: Pt): Pt {
  const d = sub(p, S);
  const k = (2 * dot(d, b)) / dot(b, b);
  const q = add(S, sub(mul(b, k), d));
  return [Math.round(q[0]), Math.round(q[1])];
}

function whKoordinaten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const box: Box = { x0: -6, x1: 6, y0: -6, y1: 6 };
    for (let attempt = 0; attempt < 300; attempt++) {
      const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
      const b: Pt = [sx, sy];
      const good = range(1, 6).map((t) => mul(b, t));
      const bad: Pt[] = [];
      for (let t = 1; t <= 6; t++) {
        bad.push([-sx * t, sy * t], [sx * t, -sy * t]);
        for (const e of [-1, 1]) { bad.push([sx * t, sy * (t + e)], [sx * (t + e), sy * t]); }
      }
      const onBis = (p: Pt) => Math.sign(p[0]) === sx && Math.sign(p[1]) === sy && Math.abs(p[0]) === Math.abs(p[1]);
      const badOk = bad.filter((p) => inBox(p, box) && p[0] !== 0 && p[1] !== 0 && !onBis(p));
      const g = pickSpaced(rng, good, randInt(rng, 2, 3), [[0, 0]], 2);
      if (!g) continue;
      const bd = pickSpaced(rng, badOk, 5 - g.length, [[0, 0], ...g], 2);
      if (!bd) continue;
      const shown = shuffle(rng, [...g, ...bd]);
      const labels = MARKS.slice(0, 5);
      const correct = labels.filter((_, i) => g.some((p) => same(p, shown[i])));
      const legs = [{ points: [[0, 0], [6 * sx, 0]] as Pt[], color: "accent" as const }, { points: [[0, 0], [0, 6 * sy]] as Pt[], color: "accent" as const }];
      const which = `zwischen der ${sx > 0 ? "positiven" : "negativen"} x-Achse und der ${sy > 0 ? "positiven" : "negativen"} y-Achse`;
      const free = range(2, 6).filter((t) => !g.some((p) => Math.abs(p[0]) === t));
      const k = pick(rng, free.length ? free : [2, 3, 4, 5, 6]);
      const fromX = rng() < 0.5;
      const K: Pt = [k * sx, k * sy];
      return {
        intro: [text(`Die grünen Schenkel bilden den rechten Winkel ${which}.`)],
        steps: [
          {
            ...step(
              "Welche der markierten Punkte liegen auf der Winkelhalbierenden dieses Winkels? Wähle alle aus.",
              [coordNode(box, { lines: legs, points: shown.map((p, i) => ({ at: p, label: labels[i] })) }), pointChoice(labels, correct)],
              `Die Schenkel liegen auf der ${sx > 0 ? "positiven" : "negativen"} x-Achse und der ${sy > 0 ? "positiven" : "negativen"} y-Achse. Bei welchen markierten Punkten sind beide Koordinaten gleich weit von 0 entfernt?`,
              `Auf der Winkelhalbierenden sind x- und y-Koordinate gleich weit von 0 entfernt, mit den Vorzeichen ${sx > 0 ? "+" : "−"} und ${sy > 0 ? "+" : "−"}. Das gilt für ${listDe(correct)}.`,
            ),
            hintRetry: `Die Schenkel zeigen nach ${sx > 0 ? "rechts" : "links"} und nach ${sy > 0 ? "oben" : "unten"}. Auf der Winkelhalbierenden sind beide Koordinaten gleich weit von 0 entfernt, zum Beispiel ${co([sx, sy])}.`,
          },
          workedStep({
            ...step(
              `Setze den Punkt K auf der Winkelhalbierenden, der von der ${fromX ? "x-Achse" : "y-Achse"} den Abstand ${k} hat.`,
              [coordNode(box, { lines: legs, place: [gp("K", K, [], { mistakes: [
                { at: [k * sx, 0], message: "Dieser Punkt liegt auf der x-Achse, nicht auf der Winkelhalbierenden." },
                { at: [0, k * sy], message: "Dieser Punkt liegt auf der y-Achse, nicht auf der Winkelhalbierenden." },
                { at: [k * sx, -k * sy], message: "Hier ist ein Vorzeichen vertauscht." },
              ] })] })],
              `K ist von der ${fromX ? "x-Achse" : "y-Achse"} ${k} entfernt. Wie weit ist er dann von der ${fromX ? "y-Achse" : "x-Achse"} entfernt, und in welchem Quadranten liegt er?`,
              `K ist von beiden Achsen ${k} entfernt: ${nm("K", K)}.`,
            ),
            hintRetry: `Der Abstand zur ${fromX ? "x" : "y"}-Achse ist ${k}, die ${fromX ? "y" : "x"}-Koordinate ist also ${fromX ? fmt(k * sy) : fmt(k * sx)}. Auf der Winkelhalbierenden hat die andere Koordinate denselben Betrag.`,
          }, [
            { title: "Winkelhalbierende", text: "Die Winkelhalbierende besteht aus den Punkten, die von beiden Achsen gleich weit entfernt sind.", calc: [`Richtung: ${moveWords([sx, sy])}`] },
            { title: "Abstand abtragen", text: `K ist ${k} von beiden Achsen entfernt.`, calc: [`K = ${co(rp(K))}`] },
          ]),
        ],
      };
    }
    throw new Error("winkelhalbierende-koordinaten L1");
  }
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 12 };
  if (level === 2) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const diag = rng() < 0.5;
      const [e1, e2] = pick(rng, diag ? DIAG_PAIRS : AXIS_PAIRS);
      const S: Pt = [randInt(rng, 1, 11), randInt(rng, 1, 11)];
      const t1 = Math.floor(tRange(S, e1, box)[1] + 1e-9), t2 = Math.floor(tRange(S, e2, box)[1] + 1e-9);
      if (t1 < 3 || t2 < 3) continue;
      const b = prim(add(e1, e2));
      const acc = linePoints(S, b, box, (t) => t > 0);
      if (acc.length < 2) continue;
      const legs = [{ points: [S, add(S, mul(e1, t1))] }, { points: [S, add(S, mul(e2, t2))] }];
      const ex = acc[Math.min(1, acc.length - 1)];
      return {
        steps: [workedStep({
          ...step(
            "Die beiden Schenkel bilden bei S einen rechten Winkel. Setze einen Punkt P auf der Winkelhalbierenden.",
            [coordNode(box, { lines: legs, points: [{ at: S, label: "S" }], place: [gp("P", ex, acc, { mistakes: [
              { at: S, message: "S ist der Scheitel des Winkels, nicht auf der Winkelhalbierenden." },
              { at: add(S, mul(e1, 3)), message: "Das ist auf einem Schenkel, nicht auf der Winkelhalbierenden." },
              { at: add(S, mul(e2, 3)), message: "Das ist auf einem Schenkel, nicht auf der Winkelhalbierenden." },
            ] })] })],
            `Der eine Schenkel zeigt ${moveWords(e1)}, der andere ${moveWords(e2)}. Welche Richtung liegt dazwischen?`,
            `Die Winkelhalbierende geht von S aus in Schritten „${moveWords(b)}“, z. B. ${nm("P", ex)}. Jeder solche Punkt ist von beiden Schenkeln gleich weit entfernt.`,
          ),
          hintRetry: `Addiere die Schrittrichtungen der beiden Schenkel. Die Summe zeigt die Richtung der Winkelhalbierenden.`,
        }, [
          { title: "Richtung der Winkelhalbierenden", text: "Teile den rechten Winkel in zwei 45°-Winkel: Die Richtung liegt genau zwischen den Schenkeln.", calc: [`Richtung: ${moveWords(b)}`] },
          { title: "Punkt setzen", text: "Jeder Punkt auf dieser Richtung ist von beiden Schenkeln gleich weit entfernt.", calc: [`P = ${co(rp(ex))}`] },
        ])],
      };
    }
    throw new Error("winkelhalbierende-koordinaten L2");
  }
  for (let attempt = 0; attempt < 500; attempt++) {
    const b: Pt = pick(rng, [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as Pt[]);
    const base = pick(rng, LEG_DIRS);
    const u: Pt = [base[0] * (rng() < 0.5 ? 1 : -1), base[1] * (rng() < 0.5 ? 1 : -1)];
    const ang = (Math.acos(dot(u, b) / Math.hypot(u[0], u[1]) / Math.hypot(b[0], b[1])) * 180) / Math.PI;
    if (ang < 20 || ang > 70) continue;
    const S: Pt = [randInt(rng, 1, 11), randInt(rng, 1, 11)];
    const A = add(S, mul(u, randInt(rng, 1, 2)));
    if (!inBox(A, box) || dist(A, S) < 2.2) continue;
    const B = reflectAcross(A, S, b);
    if (!inBox(B, box) || same(A, B)) continue;
    const tT = b[0] && b[1] ? 2 : 3;
    const T = add(S, mul(b, tT));
    if (!inBox(T, box)) continue;
    if (tRange(S, b, box)[1] < tT + 1) continue;
    return {
      steps: [workedStep({
        ...step(
          "Die Gerade ST halbiert den Winkel ∢ASB. Setze B auf den zweiten Schenkel, sodass SB genauso lang ist wie SA.",
          [coordNode(box, { lines: [{ points: clipRay(S, b, box), dashed: true, color: "coral", label: "w" }, { points: clipRay(S, u, box) }], points: [{ at: S, label: "S" }, { at: T, label: "T" }, { at: A, label: "A" }], place: [gp("B", B, [], { mistakes: [
            { at: A, message: "A ist der gegebene Punkt. B ist das Spiegelbild an ST." },
            { at: sub(mul(S, 2), A), message: "Das ist die Punktspiegelung an S, nicht die Spiegelung an der Geraden ST." },
          ] })] })],
          `ST ist die Symmetrieachse des Winkels. Spiegle A${co(A)} an ihr.`,
          `B ist das Spiegelbild von A an der Geraden ST: Von S aus geht es zu A „${moveWords(sub(A, S))}“, zu B „${moveWords(sub(B, S))}“. Also ${nm("B", B)}.`,
        ),
        hintRetry: `Von S${co(S)} nach A${co(A)} geht es ${moveWords(sub(A, S))}. Spiegle diese Richtung an ST für B.`,
      }, [
        { title: "Spiegeln", text: "Die Winkelhalbierende ist die Symmetrieachse des Winkels: B ist das Spiegelbild von A an ST.", calc: [] },
        { title: "Vektorweg", text: "Von S aus geht es zu A so weit wie zu B, nur auf der anderen Seite der Geraden.", calc: [`B = ${co(rp(B))}`] },
      ])],
    };
  }
  throw new Error("winkelhalbierende-koordinaten L3");
}

// ===========================================================================
// 5.2 Linien am Kreis
// ===========================================================================

type CircleLine = "Sehne" | "Sekante" | "Tangente" | "Radius" | "Durchmesser";

/** Linie einer Art am Kreis um M (Radius R) in Richtung th (Grad); f = halber Mittelpunktswinkel bei Sehne/Sekante.
 *  Alle Punkte auf der Kreislinie werden gleich markiert, Sekante und Tangente reichen über den Kreis hinaus. */
function circleLine(kind: CircleLine, M: Pt, R: number, th: number, label: string, f = 40): { items: FigureItem[]; ends: number[] } {
  switch (kind) {
    case "Sehne": {
      const P = polar(M, R, th - f), Q = polar(M, R, th + f);
      return { items: [seg(P, Q, { label }), pt(P), pt(Q)], ends: [th - f, th + f] };
    }
    case "Sekante": {
      const P = polar(M, R, th - f), Q = polar(M, R, th + f);
      const d = sub(Q, P), l = Math.hypot(d[0], d[1]);
      const e: Pt = [d[0] / l, d[1] / l];
      return { items: [seg(sub(P, mul(e, 2.4)), add(Q, mul(e, 2.4)), { label }), pt(P), pt(Q)], ends: [th - f, th + f] };
    }
    case "Tangente": {
      const T = polar(M, R, th);
      return { items: [seg(polar(T, 3.6, th - 90), polar(T, 3.6, th + 90), { label }), pt(T)], ends: [th] };
    }
    case "Radius": {
      const P = polar(M, R, th);
      return { items: [seg(M, P, { label }), pt(P)], ends: [th] };
    }
    case "Durchmesser": {
      const P = polar(M, R, th), Q = polar(M, R, th + 180);
      // Beschriftung neben der Strecke (nicht in der Mitte, dort steht M)
      return { items: [seg(P, Q), pt(P), pt(Q), txt(add(polar(M, R * 0.55, th), polar([0, 0], 0.8, th + 90)), label)], ends: [th, th + 180] };
    }
  }
}

// kreislinie-begriffe ---------------------------------------------------------------

/** Name der Sehne je Sachkontext (kreislinie-sehnen, Stufe 2) */
const CHORD_NAME: Record<string, string> = { pizza: "Schnitt", teich: "Steg", tisch: "Stab", trampolin: "Strecke", kreisverkehr: "Weg", torte: "Schnitt", knopf: "Sehne", zirkel: "Sehne", "zirkel-cm": "Sehne" };

/**
 * Sachskizze zur längsten Sehne: Kreis mit Mittelpunkt M und beschriftetem Radius, dazu eine gerade Sehne (Steg, Schnitt …),
 * die NICHT durch M geht – sonst wäre die Antwort (Durchmesser) schon gezeichnet.
 */
function sehnenSkizze(rLabel: string, chord: string): Content {
  const M: Pt = [0, 0], R = 4;
  return figure([
    circle(M, R, { fill: true }),
    seg(M, polar(M, R, 155), { label: rLabel }),
    seg(polar(M, R, 215), polar(M, R, 325), { label: chord, color: "coral" }),
    pt(polar(M, R, 215)), pt(polar(M, R, 325)), pt(M, "M"),
  ], { margin: 1.4 });
}

const LINE_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h"];

function kreisBegriffe(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const TRUE = [
      "Die längste Sehne eines Kreises ist ein Durchmesser.",
      "Eine Sekante enthält immer eine Sehne.",
      "Eine Tangente hat mit dem Kreis genau einen Punkt gemeinsam.",
      "Die Tangente steht senkrecht auf dem Radius zum Berührpunkt.",
      "Jeder Durchmesser ist eine Sehne.",
      "Eine Sekante schneidet den Kreis in zwei Punkten.",
      "Eine Passante hat keinen Punkt mit dem Kreis gemeinsam.",
      "Durch jeden Punkt der Kreislinie gibt es genau eine Tangente.",
      "Jede Gerade durch den Mittelpunkt ist eine Sekante.",
      "Die Tangenten an den beiden Enden eines Durchmessers sind parallel.",
    ];
    const FALSE = [
      "Eine Tangente schneidet den Kreis in zwei Punkten.",
      "Jede Sehne geht durch den Mittelpunkt.",
      "Eine Sehne ist eine Gerade.",
      "Eine Sekante endet an der Kreislinie.",
      "Eine Tangente kann durch den Mittelpunkt gehen.",
      "Zwei Tangenten eines Kreises schneiden sich immer.",
      "Eine Sekante hat mit dem Kreis genau einen Punkt gemeinsam.",
      "Jede Sehne ist ein Durchmesser.",
      "Eine Passante berührt den Kreis in einem Punkt.",
      "Eine Sehne kann länger sein als der Durchmesser.",
    ];
    const nTrue = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, TRUE, nTrue).map((t) => ({ text: t, ok: true })), ...sample(rng, FALSE, 4 - nTrue).map((t) => ({ text: t, ok: false }))]);
    return {
      steps: [step(
        "Stimmt die Aussage? Entscheide für jede Zeile.",
        [truthTable(rows)],
        "Skizziere einen Kreis mit einer Sehne, einer Sekante und einer Tangente. Prüfe jede Aussage an der Skizze.",
        rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}.`).join(" ").replace(/\. – /g, " – "),
      )],
    };
  }
  const M: Pt = [0, 0], R = 5;
  const angDiff = (x: number, y: number) => { const d = Math.abs(mod360(x - y)); return Math.min(d, 360 - d); };
  for (let attempt = 0; attempt < 400; attempt++) {
    const kinds: CircleLine[] = [];
    const dirs: number[] = [];
    if (level === 1) {
      const t0 = randInt(rng, 0, 35) * 10;
      kinds.push(...shuffle(rng, ["Sehne", "Sekante", "Tangente"] as CircleLine[]));
      dirs.push(...[0, 120, 240].map((d) => t0 + d + randInt(rng, -12, 12)));
    } else {
      const outer = shuffle(rng, ["Sehne", "Sekante", "Tangente"] as CircleLine[]);
      const td = randInt(rng, 0, 17) * 10;
      kinds.push("Durchmesser", "Radius", ...outer);
      dirs.push(td, td + 90 + randInt(rng, -12, 12), td + 45 + randInt(rng, -6, 6), td + 135 + randInt(rng, -6, 6), td + 270 + randInt(rng, -25, 25));
    }
    const halves = kinds.map((k) => (k === "Sehne" ? randInt(rng, 22, 36) : k === "Sekante" ? randInt(rng, 34, 44) : 0));
    const letters = sample(rng, LINE_LETTERS, kinds.length).sort();
    const order = shuffle(rng, range(0, kinds.length - 1));
    const items: FigureItem[] = [circle(M, R)];
    const pairs: { left: string; right: string }[] = [];
    const ends: number[] = [];
    order.forEach((k, i) => {
      const drawn = circleLine(kinds[k], M, R, dirs[k], letters[i], halves[k]);
      items.push(...drawn.items);
      ends.push(...drawn.ends);
      pairs.push({ left: `Linie ${letters[i]}`, right: kinds[k] });
    });
    // alle Kreispunkte deutlich getrennt (kein Punkt gehört zu zwei Linien)
    if (ends.some((e, i) => ends.some((f, j) => j > i && angDiff(e, f) < 14))) continue;
    items.push(pt(M, "M"));
    pairs.sort((p, q) => p.left.localeCompare(q.left));
    const extra = level === 1 ? ["Durchmesser"] : ["Passante"];
    return {
      steps: [step(
        "Ordne jeder Linie den genauesten Fachbegriff zu.",
        [figure(items, { margin: 1.6 }), matchNode(rng, pairs, extra)],
        "Hat die Linie zwei, einen oder keinen Punkt mit dem Kreis gemeinsam? Geht sie durch M?",
        pairs.map((p) => `${p.left}: ${p.right}`).join(" · ") + (level === 2 ? ". Ein Durchmesser ist auch eine Sehne, aber „Durchmesser“ ist genauer." : ""),
      )],
    };
  }
  throw new Error("kreislinie-begriffe");
}

// kreislinie-sehnen -------------------------------------------------------------------

const cmStr = (v: number) => `${fmt(v)} cm`;

function kreisSehnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const r = randInt(rng, 4, 12) / 2;
    const d = 2 * r;
    const deltas = shuffle(rng, [-3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3]);
    let lens: number[] = [];
    for (let i = 0; i < 50; i++) {
      lens = sample(rng, deltas, 3).map((x) => d + x).filter((x) => x >= 1);
      if (lens.length === 3 && lens.some((x) => x <= d) && lens.some((x) => x > d)) break;
    }
    lens = shuffle(rng, lens);
    const rows: Inline[][][] = lens.map((x) => [[`Sehne mit ${cmStr(x)}`], [sel(["möglich", "nicht möglich"], x <= d ? 0 : 1)]]);
    return {
      intro: [text(`Ein Kreis hat den Radius r = ${cmStr(r)}.`)],
      steps: [
        {
          ...step(
            "Wie lang ist die längste Sehne in diesem Kreis?",
            [text("längste Sehne: ", num(d, { unit: "cm", decimal: true, mistakes: [mistake(r, "Das ist der Radius. Die längste Sehne geht durch den Mittelpunkt.")] }))],
            `Die längste Sehne ist der Durchmesser. Wie hängt er mit dem Radius ${cmStr(r)} zusammen?`,
            `Die längste Sehne ist der Durchmesser: d = 2 · ${cmStr(r)} = ${cmStr(d)}.`,
          ),
          hintRetry: `Der Durchmesser geht durch den Mittelpunkt und ist doppelt so lang wie der Radius. Rechne 2 · ${cmStr(r)}.`,
        },
        {
          ...step(
            "Entscheide für jede Sehne, ob es sie in diesem Kreis geben kann.",
            [{ t: "table", head: [["Sehne"], ["möglich?"]], rows }],
            `Verdopple den Radius ${cmStr(r)}. Welche der drei Längen liegt darüber?`,
            `Möglich sind alle Längen bis ${cmStr(d)} (Durchmesser). ${lens.map((x) => `${cmStr(x)}: ${x <= d ? "möglich" : "nicht möglich"}`).join(", ")}.`,
          ),
          hintRetry: `Der Durchmesser ist 2 · ${cmStr(r)} = ${cmStr(d)}. Vergleiche die drei Längen damit.`,
        },
      ],
    };
  }
  if (level === 2) {
    const CTX: { ctx: string; make: () => { q: string; given: string; r: number; from: string; to: string } }[] = [
      { ctx: "pizza", make: () => { const r = randInt(rng, 13, 20); return { q: `Eine runde Pizza hat den Radius ${r} cm. Wie lang ist ein gerader Schnitt durch die Pizza höchstens?`, given: `r = ${r} cm`, r, from: "cm", to: "cm" }; } },
      { ctx: "teich", make: () => { const r = randInt(rng, 6, 18) / 2; return { q: `Über einen runden Teich mit dem Radius ${fmt(r)} m soll ein gerader Steg von Ufer zu Ufer führen. Wie lang kann der Steg höchstens sein?`, given: `r = ${fmt(r3(r))} m`, r, from: "m", to: "m" }; } },
      { ctx: "tisch", make: () => { const r = 5 * randInt(rng, 8, 15); return { q: `Ein runder Tisch hat den Radius ${r} cm. Wie lang darf ein gerader Stab höchstens sein, damit er ganz auf der Tischplatte liegt? Gib in m an.`, given: `r = ${r} cm`, r, from: "cm", to: "m" }; } },
      { ctx: "trampolin", make: () => { const r = randInt(rng, 10, 25) / 10; return { q: `Ein rundes Trampolin hat den Radius ${fmt(r)} m. Wie lang ist die längste gerade Strecke von Rand zu Rand? Gib in cm an.`, given: `r = ${fmt(r3(r))} m`, r, from: "m", to: "cm" }; } },
      { ctx: "kreisverkehr", make: () => { const r = randInt(rng, 9, 20); return { q: `Die Mittelinsel eines Kreisverkehrs hat den Radius ${r} m. Ein gerader Pflasterweg soll quer über die Insel führen. Wie lang kann er höchstens sein?`, given: `r = ${r} m`, r, from: "m", to: "m" }; } },
      { ctx: "torte", make: () => { const r = randInt(rng, 10, 15); return { q: `Eine runde Torte hat den Radius ${r} cm. Wie lang ist ein gerader Schnitt höchstens? Gib in mm an.`, given: `r = ${r} cm`, r, from: "cm", to: "mm" }; } },
      { ctx: "knopf", make: () => { const r = randInt(rng, 5, 14); return { q: `Ein runder Knopf hat den Radius ${r} mm. Wie lang ist die längste Sehne? Gib in cm an.`, given: `r = ${r} mm`, r, from: "mm", to: "cm" }; } },
      { ctx: "zirkel", make: () => { const r = randInt(rng, 12, 75); return { q: `Ein Kreis hat den Radius ${r} mm. Wie lang kann eine Sehne höchstens sein? Gib in cm an.`, given: `r = ${r} mm`, r, from: "mm", to: "cm" }; } },
      { ctx: "zirkel-cm", make: () => { const r = randInt(rng, 15, 80) / 10; return { q: `Ein Kreis hat den Radius ${fmt(r)} cm. Wie lang kann eine Sehne höchstens sein? Gib in mm an.`, given: `r = ${fmt(r3(r))} cm`, r, from: "cm", to: "mm" }; } },
    ];
    const F: Record<string, number> = { mm: 1, cm: 10, m: 1000 };
    const c = pick(rng, CTX);
    const s = c.make();
    const f = F[s.from] / F[s.to];
    const ans = Math.round(2 * s.r * f * 1000) / 1000;
    const rIn = Math.round(s.r * f * 1000) / 1000;
    const wrong: Mistake[] = [mistake(rIn, "Das ist der Radius. Die längste Sehne ist der Durchmesser.")];
    if (s.from !== s.to) wrong.push(mistake(2 * s.r, `Das ist die Länge in ${s.from}. Rechne noch in ${s.to} um.`), mistake(s.r, `Das ist der Radius in ${s.from}.`));
    const retry = s.from === s.to
      ? `Der Durchmesser ist doppelt so lang wie der Radius ${s.given}. Rechne 2 · ${fmt(s.r)} ${s.from}.`
      : `Der Durchmesser ist 2 · ${s.given.slice(4)} = ${fmt(2 * s.r)} ${s.from}. Rechne diesen Wert in ${s.to} um.`;
    return {
      steps: [{
        ...step(
          s.q,
          [keyless(sehnenSkizze(s.given, CHORD_NAME[c.ctx])), text("längste Sehne: ", num(ans, { unit: s.to, decimal: true, mistakes: wrong }))],
          s.from === s.to ? `Die längste Sehne ist der Durchmesser. Wie hängt er mit dem Radius ${s.given} zusammen?` : `Die längste Sehne ist der Durchmesser. Wie hängt er mit dem Radius ${s.given} zusammen, und in welcher Einheit brauchst du das Ergebnis?`,
          `Die längste Sehne ist der Durchmesser: d = 2 · ${s.given.slice(4)} = ${fmt(2 * s.r)} ${s.from}${s.from === s.to ? "" : ` = ${fmt(ans)} ${s.to}`}.`,
        ),
        hintRetry: retry,
      }],
      context: "sehne: " + c.ctx,
    };
  }
  // Stufe 3: je näher am Mittelpunkt, desto länger; gleicher Abstand ↔ gleiche Länge
  if (rng() < 0.5) {
    const r = randInt(rng, 5, 9);
    const names = sample(rng, ["s", "t", "u", "v", "w"], 3);
    const ds = sample(rng, range(0, 2 * r - 1).map((k) => k / 2), 3);
    const order = [...ds.keys()].sort((i, j) => ds[i] - ds[j]);
    return {
      intro: [text(`Ein Kreis hat den Radius ${r} cm. Die Sehnen haben vom Mittelpunkt diese Abstände: ${names.map((n, i) => `Sehne ${n}: ${cmStr(ds[i])}`).join(", ")}.`)],
      steps: [step(
        "Ordne die Sehnen nach ihrer Länge.",
        [sortNode(rng, names.map((n, i) => ({ text: `Sehne ${n}`, key: -ds[i] })), false, "die längste zuerst")],
        `Sehne ${names[0]} liegt ${cmStr(ds[0])} vom Mittelpunkt entfernt. Welche Sehne liegt noch näher?`,
        `Je näher eine Sehne am Mittelpunkt liegt, desto länger ist sie: ${order.map((i) => `${names[i]} (${cmStr(ds[i])})`).join(", ")}.` + (ds.includes(0) ? " Die Sehne mit dem Abstand 0 cm ist ein Durchmesser." : ""),
      )],
    };
  }
  const r = randInt(rng, 4, 9);
  const stmts: { text: string; ok: boolean }[] = [];
  const [d1, d2] = sample(rng, range(1, r - 1), 2).sort((a, b) => a - b);
  const pool: { text: string; ok: boolean }[] = [
    { text: `Im Kreis mit r = ${r} cm hat s den Abstand ${d1} cm und t den Abstand ${d2} cm vom Mittelpunkt. Dann ist s länger als t.`, ok: true },
    { text: `Im Kreis mit r = ${r} cm hat s den Abstand ${d1} cm und t den Abstand ${d2} cm vom Mittelpunkt. Dann ist t länger als s.`, ok: false },
    { text: `Zwei Sehnen haben beide den Abstand ${d1} cm vom Mittelpunkt. Dann sind sie gleich lang.`, ok: true },
    { text: `Zwei gleich lange Sehnen können verschiedene Abstände vom Mittelpunkt haben.`, ok: false },
    { text: `Eine Sehne mit dem Abstand 0 cm vom Mittelpunkt ist ein Durchmesser.`, ok: true },
    { text: `Im Kreis mit r = ${r} cm kann eine Sehne den Abstand ${r + randInt(rng, 1, 3)} cm vom Mittelpunkt haben.`, ok: false },
    { text: `Je näher eine Sehne am Mittelpunkt liegt, desto länger ist sie.`, ok: true },
    { text: `Je weiter eine Sehne vom Mittelpunkt entfernt ist, desto länger ist sie.`, ok: false },
    { text: `Im Kreis mit r = ${r} cm ist jede Sehne höchstens ${2 * r} cm lang.`, ok: true },
    { text: `Im Kreis mit r = ${r} cm gibt es eine Sehne mit ${2 * r + randInt(rng, 1, 4)} cm Länge.`, ok: false },
  ];
  for (let i = 0; i < 50; i++) {
    stmts.length = 0;
    stmts.push(...sample(rng, pool, 4));
    const n = stmts.filter((s) => s.ok).length;
    if (n >= 1 && n <= 3 && !(stmts.some((s) => s.text.includes("Dann ist s länger")) && stmts.some((s) => s.text.includes("Dann ist t länger")))) break;
  }
  return {
    steps: [step(
      "Stimmt die Aussage? Entscheide für jede Zeile.",
      [truthTable(stmts)],
      "Vergleiche bei jeder Zeile den Abstand der Sehnen vom Mittelpunkt. Was folgt daraus für ihre Länge?",
      "Gleicher Abstand vom Mittelpunkt bedeutet gleiche Länge. Je näher am Mittelpunkt, desto länger; die längste Sehne ist der Durchmesser. " + stmts.map((s) => `${s.text} – ${s.ok ? "stimmt" : "stimmt nicht"}`).join(" · ") + ".",
    )],
  };
}

// kreislinie-gerade-lage -------------------------------------------------------------

const LAGE = ["Sekante", "Tangente", "Passante"];

/**
 * Kreis (Radius r) mit waagerechter Gerade im Abstand d von M; Abstand gestrichelt, Schnitt- bzw. Berührpunkte markiert.
 * Nicht maßstäblich: Sekante deutlich innen, Passante deutlich außen, damit die drei Fälle unterscheidbar sind.
 */
function lageSkizze(r: number, d: number): Content {
  // kleine Einheiten: die Skizze steht in der Bildreihe verkleinert, so bleiben d, r und M gut lesbar
  const M: Pt = [0, 0], R = 1.7;
  const k = d < r ? 0 : d === r ? 1 : 2;
  const D = k === 0 ? R * Math.min(0.6, d / r) : k === 1 ? R : R * Math.max(1.35, d / r);
  const F: Pt = [0, -D];
  const hits: Pt[] = k === 0 ? [[-Math.sqrt(R * R - D * D), -D], [Math.sqrt(R * R - D * D), -D]] : k === 1 ? [F] : [];
  return figure([
    circle(M, R),
    seg([-R - 0.5, -D], [R + 0.5, -D], { color: "coral" }),
    seg(M, F, { dashed: true, label: "d" }),
    seg(M, polar(M, R, 210), { label: "r", color: "accent" }),
    // rechter Winkel unterhalb der Geraden, rechts neben d (links steht die Beschriftung d)
    ...(D > 0.3 ? [rightMark(F, M, [1, -D])] : []),
    ...hits.map((h) => pt(h)),
    pt(M, "M"),
  ], { margin: 0.3 });
}

function kreisGeradeLage(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const M: Pt = [0, 0], R = 4;
    const kinds = shuffle(rng, [0, 1, 2]);
    const t0 = randInt(rng, 0, 8) * 10;
    const names = ["g", "h", "k", "l"];
    const items: FigureItem[] = [circle(M, R)];
    const pairs: { left: string; right: string }[] = [];
    kinds.forEach((kind, i) => {
      const th = t0 + 90 * i + randInt(rng, -12, 12);
      const d = kind === 0 ? R * randInt(rng, 2, 7) / 10 : kind === 1 ? R : R + randInt(rng, 8, 16) / 10;
      const F = polar(M, d, th);
      items.push(seg(polar(F, 5.2, th - 90), polar(F, 5.2, th + 90), { label: names[i] }));
      pairs.push({ left: `Gerade ${names[i]}`, right: LAGE[kind] });
    });
    items.push(pt(M, "M"));
    return {
      steps: [step(
        "Ordne jeder Geraden ihre Lage zum Kreis zu.",
        [figure(items, { margin: 1.2 }), matchNode(rng, pairs)],
        "Zähle die gemeinsamen Punkte von Gerade und Kreis: 0, 1 oder 2?",
        "Sekante: zwei gemeinsame Punkte · Tangente: genau einer · Passante: keiner. " + pairs.map((p) => `${p.left}: ${p.right}`).join(" · "),
      )],
    };
  }
  if (level === 2) {
    const rows: Inline[][][] = [];
    const expl: string[] = [];
    const sketches: { content: Content; label: string }[] = [];
    const kinds = shuffle(rng, [0, 1, 2, randInt(rng, 0, 2)]);
    for (const kind of kinds) {
      const r = randInt(rng, 4, 18) / 2;
      const delta = randInt(rng, 2, 15) / 10 * (kind === 0 ? -1 : 1);
      const dd = kind === 1 ? r : Math.round((r + delta) * 10) / 10;
      const u = randInt(rng, 0, 4);
      const rText = u === 2 ? `r = ${fmt(Math.round(r * 10))} mm` : `r = ${cmStr(r)}`;
      const dText = u === 1 ? `d = ${fmt(Math.round(dd * 10))} mm` : `d = ${cmStr(dd)}`;
      const k = dd < r ? 0 : dd === r ? 1 : 2;
      rows.push([[rText], [dText], [sel(LAGE, k)]]);
      expl.push(`${cmStr(dd)} ${k === 0 ? "<" : k === 1 ? "=" : ">"} ${cmStr(r)}: ${LAGE[k]}`);
      sketches.push({ content: lageSkizze(r, dd), label: `${sketches.length + 1}. ${LAGE[k]}` });
    }
    return {
      intro: [keyLike(text("Gegeben sind der Abstand d der Geraden vom Mittelpunkt und der Radius r des Kreises."), text("d ist der Abstand der Geraden vom Mittelpunkt, r der Radius des Kreises."))],
      steps: [workedStep(step(
        "Bestimme die Lage der Geraden zum Kreis.",
        [{ t: "table", head: [["Radius"], ["Abstand"], ["Lage"]], rows }],
        `Vergleiche zum Beispiel ${rows[0][1][0]} mit ${rows[0][0][0]}. Ist d kleiner, gleich oder größer als r?`,
        "d < r: Sekante · d = r: Tangente · d > r: Passante. " + expl.join(" · "),
      ), [
        { title: "Gleiche Einheit", text: "Rechne r und d in dieselbe Einheit um und vergleiche: d < r: Sekante · d = r: Tangente · d > r: Passante.", calc: expl },
        // maßstäbliche Skizzen erst im Lösungsweg – in der Aufgabe würden sie die Lage verraten
        { title: "Skizzen", text: "Je Zeile der Tabelle: Kreis mit Radius r und Gerade im Abstand d vom Mittelpunkt (nicht maßstäblich), mit den gemeinsamen Punkten.", show: [{ t: "figrow", cols: 2, items: sketches }] },
      ])],
    };
  }
  const box: Box = { x0: 0, x1: 10, y0: 0, y1: 10 };
  for (let attempt = 0; attempt < 300; attempt++) {
    const r = randInt(rng, 2, 4);
    const M: Pt = [randInt(rng, 3, 7), randInt(rng, 3, 7)];
    const n = rng() < 0.5 ? 3 : 4;
    const names = ["g", "h", "k", "l"];
    const lines: { vertical: boolean; c: number; kind: number }[] = [];
    const want = shuffle(rng, [0, 1, 2, randInt(rng, 0, 2)]).slice(0, n);
    let ok = true;
    for (const kind of want) {
      const vertical = rng() < 0.5;
      const m0 = vertical ? M[0] : M[1];
      const dist0 = kind === 0 ? randInt(rng, 0, r - 1) : kind === 1 ? r : r + randInt(rng, 1, 3);
      const c = m0 + (rng() < 0.5 ? -1 : 1) * dist0;
      const c2 = m0 - (c - m0);
      const pickC = c >= 1 && c <= 9 ? c : c2;
      if (pickC < 1 || pickC > 9 || lines.some((l) => l.vertical === vertical && l.c === pickC)) { ok = false; break; }
      lines.push({ vertical, c: pickC, kind });
    }
    if (!ok || new Set(lines.map((l) => l.kind)).size < 2) continue;
    const rows: Inline[][][] = lines.map((l, i) => [[`Gerade ${names[i]}`], [sel(LAGE, l.kind)]]);
    return {
      steps: [{
        ...step(
          `Ein Kreis hat den Mittelpunkt ${nm("M", M)} und den Radius ${r}. Bestimme die Lage der Geraden zum Kreis.`,
          [coordNode(box, { points: [{ at: M, label: "M" }], lines: lines.map((l, i) => ({ points: (l.vertical ? [[l.c, 0], [l.c, 10]] : [[0, l.c], [10, l.c]]) as Pt[], label: names[i] })) }),
            { t: "table", head: [["Gerade"], ["Lage"]], rows }],
          `Wie weit ist jede Gerade von M entfernt? Zähle senkrecht zur Geraden und vergleiche mit dem Radius ${r}.`,
          lines.map((l, i) => { const d = Math.abs(l.c - (l.vertical ? M[0] : M[1])); return `${names[i]}: Abstand ${d} ${d < r ? "<" : d === r ? "=" : ">"} ${r} → ${LAGE[l.kind]}`; }).join(" · "),
        ),
        hintRetry: `Die Gerade ${names[0]} liegt ${Math.abs(lines[0].c - (lines[0].vertical ? M[0] : M[1]))} Kästchen von M entfernt. Vergleiche diesen Abstand mit dem Radius ${r}.`,
      }],
    };
  }
  throw new Error("kreislinie-gerade-lage L3");
}

// kreislinie-tangente -------------------------------------------------------------------

function kreisTangente(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const box: Box = { x0: 0, x1: 12, y0: 0, y1: 10 };
    for (let attempt = 0; attempt < 300; attempt++) {
      const r = randInt(rng, 2, 4);
      const M: Pt = [randInt(rng, r, 12 - r), randInt(rng, r, 10 - r)];
      const e = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Pt[]);
      const B = add(M, mul(e, r));
      if (B[0] < 1 || B[0] > 11 || B[1] < 1 || B[1] > 9) continue;
      const t: Pt = [-e[1], e[0]];
      const vertical = t[0] === 0;
      const side1 = linePoints(B, vertical ? [0, 1] : [1, 0], box, (k) => k < 0);
      const side2 = linePoints(B, vertical ? [0, 1] : [1, 0], box, (k) => k > 0);
      if (!side1.length || !side2.length) continue;
      const [n1, n2] = vertical ? ["unterhalb", "oberhalb"] : ["links", "rechts"];
      const node = (place?: GridPointGap[]) => coordNode(box, { circles: [{ center: M, r: r }], lines: [{ points: [M, B] }], points: [{ at: M, label: "M" }, { at: B, label: "B" }], ...(place ? { place } : {}) });
      return {
        steps: [workedStep({
          ...step(
            `Setze P ${n1} von B und Q ${n2} von B auf die Tangente in B.`,
            [node([
              gp("P", side1[side1.length - 1], side1, { mistakes: [
                { at: B, message: `B ist der Berührpunkt. P soll ${n1} von B auf der Tangente liegen.` },
                { at: M, message: "M ist der Kreismittelpunkt, er liegt nicht auf der Tangente." },
              ] }),
              gp("Q", side2[0], side2, { mistakes: [
                { at: B, message: `B ist der Berührpunkt. Q soll ${n2} von B auf der Tangente liegen.` },
                { at: M, message: "M ist der Kreismittelpunkt, er liegt nicht auf der Tangente." },
              ] }),
            ])],
            `Die Tangente steht senkrecht auf MB. Wie verläuft MB von M${co(M)} nach B${co(B)}?`,
            `MB ist ${vertical ? "waagerecht" : "senkrecht"}, also ist die Tangente in B ${vertical ? "senkrecht" : "waagerecht"}, z. B. ${nm("P", side1[side1.length - 1])} und ${nm("Q", side2[0])}.`,
          ),
          hintRetry: `M${co(M)} und B${co(B)} liegen ${vertical ? "waagerecht" : "senkrecht"} nebeneinander, also verläuft die Tangente in B ${vertical ? "senkrecht" : "waagerecht"}. Setze P und Q darauf.`,
        }, [
          { title: "Berührradius", text: "MB steht senkrecht auf der Tangente in B.", calc: [`MB ist ${vertical ? "waagerecht" : "senkrecht"}`] },
          { title: "Tangente zeichnen", text: `Die Tangente durch B verläuft dann ${vertical ? "senkrecht" : "waagerecht"}.`, calc: [] },
          { title: "Punkte setzen", text: `${n1} und ${n2} von B liegen passende Punkte auf der Tangente.`, calc: [`P = ${co(rp(side1[side1.length - 1]))}`, `Q = ${co(rp(side2[0]))}`] },
        ])],
      };
    }
    throw new Error("kreislinie-tangente L1");
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const box: Box = { x0: 0, x1: 14, y0: 0, y1: 12 };
      for (let attempt = 0; attempt < 300; attempt++) {
        const diag = rng() < 0.4;
        const r = diag ? 5 : randInt(rng, 2, 4);
        const v: Pt = diag ? pick(rng, [[3, 4], [4, 3], [-3, 4], [-4, 3]] as Pt[]) : pick(rng, [[r, 0], [0, r]] as Pt[]);
        const M: Pt = [randInt(rng, r, 14 - r), randInt(rng, r, 12 - r)];
        const B1 = add(M, v), B2 = sub(M, v);
        const t = prim([-v[1], v[0]]);
        const acc1 = nearestFirst(linePoints(B1, t, box), B1), acc2 = nearestFirst(linePoints(B2, t, box), B2);
        if (!acc1.length || !acc2.length || ![B1, B2].every((b) => b[0] > 0 && b[0] < 14 && b[1] > 0 && b[1] < 12)) continue;
        const node = coordNode(box, { circles: [{ center: M, r: r }], lines: [{ points: [B1, B2] }], points: [{ at: M, label: "M" }, { at: B1, label: "B₁" }, { at: B2, label: "B₂" }], place: [
          gp("P", acc1[0], acc1, { mistakes: [
            { at: B1, message: "B₁ ist der Berührpunkt. P liegt noch auf der Tangente außerhalb von B₁." },
            { at: M, message: "M ist der Kreismittelpunkt, er liegt nicht auf der Tangente." },
          ] }),
          gp("Q", acc2[0], acc2, { mistakes: [
            { at: B2, message: "B₂ ist der Berührpunkt. Q liegt noch auf der Tangente außerhalb von B₂." },
            { at: M, message: "M ist der Kreismittelpunkt, er liegt nicht auf der Tangente." },
          ] }),
        ] });
        return {
          steps: [
            workedStep({
              ...step(
                "B₁B₂ ist ein Durchmesser. Setze einen weiteren Punkt P (nicht B₁) auf die Tangente in B₁ und einen weiteren Punkt Q (nicht B₂) auf die Tangente in B₂.",
                [node],
                `Jede Tangente steht senkrecht auf dem Radius zu ihrem Berührpunkt. Wie muss sie dann zu B₁B₂ liegen?`,
                `Beide Tangenten stehen senkrecht auf B₁B₂. Von B₁ aus geht es z. B. ${moveWords(sub(acc1[0], B1))} zu ${nm("P", acc1[0])}, von B₂ aus ${moveWords(sub(acc2[0], B2))} zu ${nm("Q", acc2[0])}.`,
              ),
              hintRetry: "B₁B₂ ist ein Durchmesser. Die Tangenten in B₁ und B₂ stehen deshalb beide senkrecht auf B₁B₂.",
            }, [
              { title: "Tangentenrichtung", text: "Jede Tangente steht senkrecht auf dem Radius zu ihrem Berührpunkt.", calc: [`P = ${co(rp(acc1[0]))}`, `Q = ${co(rp(acc2[0]))}`] },
              { title: "Punkte ablesen", text: "Zähle von B₁ bzw. B₂ entlang der Tangentenrichtung.", calc: [`von B₁: ${moveWords(sub(acc1[0], B1))}`, `von B₂: ${moveWords(sub(acc2[0], B2))}`] },
            ]),
            workedStep(step(
              "Wie liegen die beiden Tangenten zueinander?",
              [coordNode(box, { circles: [{ center: M, r: r }], lines: [{ points: [B1, B2] }, { points: clipLine(B1, t, box), color: "accent" }, { points: clipLine(B2, t, box), color: "accent" }], points: [{ at: M, label: "M" }, { at: B1, label: "B₁" }, { at: B2, label: "B₂" }] }),
                singleM(rng, "Sie sind parallel.", [
                  { text: "Sie stehen senkrecht aufeinander.", message: "Beide stehen senkrecht auf B₁B₂, also nicht aufeinander." },
                  { text: "Sie schneiden sich im Mittelpunkt M.", message: "M liegt zwischen den Tangenten, keine Tangente geht durch M." },
                  { text: "Sie schneiden sich außerhalb des Kreises.", message: "Beide Tangenten haben dieselbe Richtung; sie schneiden sich nicht." },
                ])],
              "Beide Tangenten stehen senkrecht auf B₁B₂. Was folgt daraus für ihre Richtung zueinander?",
              "Zwei Geraden, die senkrecht auf derselben Geraden stehen, sind parallel.",
            ), [
              { title: "Tangenten ansehen", text: "Beide Tangenten stehen senkrecht auf derselben Geraden B₁B₂.", calc: [] },
              { title: "Folgerung", text: "Zwei Geraden, die senkrecht auf derselben Geraden stehen, sind parallel.", calc: [] },
            ]),
          ],
        };
      }
      throw new Error("kreislinie-tangente L2a");
    }
    // Winkel am Berührradius
    const x = randInt(rng, 18, 72);
    const givenP = rng() < 0.5;
    const M: Pt = [0, 0], R = 4;
    const th = randInt(rng, 0, 35) * 10;
    const B = polar(M, R, th);
    const xd = jitter(rng, x, 15, 78);
    const s = rng() < 0.5 ? 1 : -1;
    const P = polar(B, R / Math.tan((xd * Math.PI) / 180), th + 90 * s);
    const items: FigureItem[] = [circle(M, R), seg(polar(B, 2, th - 90 * s), polar(B, dist(B, P) + 2, th + 90 * s), { label: "t" }), seg(M, B), seg(M, P),
      arcMark(P, B, M, undefined, { r: 0.8 }), arcMark(M, B, P, undefined, { r: 0.8, color: "coral" }), pt(M, "M"), pt(B, "B"), pt(P, "P")];
    const ans = givenP ? 90 - x : x;
    const given = givenP ? x : 90 - x;
    return {
      intro: [text("Die Gerade t berührt den Kreis um M im Punkt B."), text(givenP ? `Es ist ∢MPB = ${x}°.` : `Es ist ∢BMP = ${90 - x}°.`)],
      steps: [workedStep({
        ...step(
          givenP ? "Berechne den Winkel μ = ∢BMP." : "Berechne den Winkel φ = ∢MPB.",
          [figure(items, { margin: 1.4 }), NOT_TO_SCALE, text(givenP ? "μ = " : "φ = ", angGap(ans, [mistake(180 - given, "Im Dreieck MBP ist bei B schon ein rechter Winkel."), mistake(given, "Die beiden Winkel sind nur zusammen 90° groß."), mistake(90 + given, "Du hast addiert. Die drei Winkel im Dreieck MBP ergeben zusammen 180°.")]))],
          "Welchen Winkel bilden die Tangente t und der Radius MB im Berührpunkt B?",
          `Bei B ist ein rechter Winkel (Tangente ⟂ Berührradius). ${givenP ? "μ" : "φ"} = 180° − 90° − ${given}° = ${ans}°.`,
        ),
        hintRetry: "Die Tangente steht bei B senkrecht auf MB, dort sind es 90°. Im Dreieck MBP bleiben für die beiden anderen Winkel zusammen 90°.",
      }, [
        { title: "Rechter Winkel bei B", text: "Die Tangente steht senkrecht auf dem Berührradius MB.", calc: [`∢MBP = 90°`] },
        { title: "Winkelsumme im Dreieck", text: "Im Dreieck MBP ergibt die Winkelsumme 180°.", calc: [`${givenP ? "μ" : "φ"} = 180° − 90° − ${given}° = ${ans}°`] },
      ])],
    };
  }
  // Stufe 3: Tangentenviereck aus zwei senkrechten Durchmessern
  for (let attempt = 0; attempt < 300; attempt++) {
    const diag = rng() < 0.4;
    const r = diag ? 5 : randInt(rng, 2, 4);
    const v1: Pt = diag ? pick(rng, [[3, 4], [4, 3], [-3, 4], [-4, 3]] as Pt[]) : pick(rng, [[r, 0], [0, r], [-r, 0], [0, -r]] as Pt[]);
    const v2: Pt = [-v1[1], v1[0]];
    const size = diag ? 16 : 12;
    const box: Box = { x0: 0, x1: size, y0: 0, y1: size };
    const M: Pt = diag ? [randInt(rng, 7, 9), randInt(rng, 7, 9)] : [randInt(rng, r, size - r), randInt(rng, r, size - r)];
    const T = [add(M, v1), add(M, v2), sub(M, v1), sub(M, v2)];
    const E = add(M, add(v1, v2));
    if (![...T, E].every((p) => inBox(p, box))) continue;
    const node = (place?: GridPointGap[]) => coordNode(box, { circles: [{ center: M, r: r }], lines: [{ points: [T[0], T[2]] }, { points: [T[1], T[3]] }], points: [{ at: M, label: "M" }, ...T.map((p, i) => ({ at: p, label: `T${"₁₂₃₄"[i]}` }))], ...(place ? { place } : {}) });
    const nicole = pick(rng, [
      { claim: "Das Tangentenviereck ist ein Rechteck, aber kein Quadrat.", ok: false },
      { claim: "Das Tangentenviereck ist ein Quadrat.", ok: true },
      { claim: "Das Tangentenviereck ist nur dann ein Quadrat, wenn die Durchmesser waagerecht und senkrecht liegen.", ok: false },
      { claim: "Das Tangentenviereck ist eine Raute, aber kein Quadrat.", ok: false },
      { claim: "Das Tangentenviereck hat vier rechte Winkel.", ok: true },
    ]);
    return {
      intro: [text("T₁T₃ und T₂T₄ sind zwei Durchmesser, die senkrecht aufeinander stehen. Die Tangenten in T₁, T₂, T₃ und T₄ bilden ein Viereck.")],
      steps: [
        workedStep({
          ...step(
            "Die Tangenten in T₁ und T₂ schneiden sich in E. Setze E.",
            [node([gp("E", E, [], { mistakes: [
              { at: M, message: "M ist der Kreismittelpunkt, nicht die Ecke des Tangentenvierecks." },
              { at: T[0], message: "T₁ ist ein Berührpunkt. E liegt darüber hinaus." },
            ] })])],
            "Die Tangente in T₁ steht senkrecht auf MT₁. Welche Richtung hat sie dadurch im Vergleich zu MT₂?",
            `Von T₁ aus geht man so weit wie von M nach T₂: ${nm("E", E)}.`,
          ),
          hintRetry: `Von M${co(M)} nach T₂${co(T[1])} geht es ${moveWords(v2)}. Die Tangente in T₁ verläuft parallel dazu.`,
        }, [
          { title: "Tangentenrichtung", text: "Die Tangente in T₁ steht senkrecht auf MT₁ und ist daher parallel zu MT₂.", calc: [] },
          { title: "Ecke bestimmen", text: "Von T₁ aus geht es so weit wie von M nach T₂.", calc: [`E = ${co(rp(E))}`] },
        ]),
        workedStep({
          ...step(
            "Wie lang ist eine Seite des Tangentenvierecks?",
            [node(), text("Seitenlänge: ", num(2 * r, { mistakes: [mistake(r, "Das ist der Radius. Die Seite reicht von einer Seite des Kreises bis zur anderen."), mistake(4 * r, "Das ist der doppelte Durchmesser.")] }), " Einheiten")],
            `Gegenüberliegende Tangenten sind parallel. Wie weit liegen sie bei Radius ${r} auseinander?`,
            `Jede Seite ist so lang wie der Durchmesser: 2 · ${r} = ${2 * r}.`,
          ),
          hintRetry: `Der Abstand zweier gegenüberliegender Tangenten ist der Durchmesser, also doppelt so groß wie der Radius ${r}.`,
        }, [
          { title: "Abstand der Tangenten", text: "Gegenüberliegende Tangenten sind parallel; ihr Abstand ist der Durchmesser.", calc: [`2 · ${r} = ${2 * r}`] },
          { title: "Seitenlänge", text: "Die Ecken liegen je einen Durchmesser auseinander.", calc: [`Seite = ${2 * r}`] },
        ]),
        workedStep(step(
          `Nicole sagt: „${nicole.claim}“ Hat sie recht?`,
          [singleM(rng, nicole.ok ? "Ja, das stimmt." : "Nein, das stimmt nicht.", [{ text: nicole.ok ? "Nein, das stimmt nicht." : "Ja, das stimmt.", message: nicole.ok ? "Die Seiten sind je ein Durchmesser lang und stehen senkrecht aufeinander." : "Prüfe Seitenlängen und Winkel an einer Skizze des Tangentenvierecks." }])],
          "Welche Winkel hat das Viereck? Wie lang sind seine Seiten im Vergleich zueinander?",
          "Das Tangentenviereck hat vier rechte Winkel und vier gleich lange Seiten (je ein Durchmesser). Es ist immer ein Quadrat – egal, wie die Durchmesser liegen.",
        ), [
          { title: "Winkel prüfen", text: "Die Tangenten in den Enden senkrechter Durchmesser stehen aufeinander senkrecht; das Viereck hat vier rechte Winkel.", calc: [] },
          { title: "Seiten prüfen", text: "Jede Seite ist ein Durchmesser lang, also sind alle vier Seiten gleich lang.", calc: [`Seite = ${2 * r}`] },
        ]),
      ],
    };
  }
  throw new Error("kreislinie-tangente L3");
}

// kreislinie-mittelpunkt-finden -----------------------------------------------------------

function kreisMittelpunkt(level: Level, rng: Rng): Draft {
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 12 };
  if (level === 1) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const a = randInt(rng, 1, 5), b = randInt(rng, 1, 5);
      const r = Math.hypot(a, b);
      if (a + b < 4 || 2 * Math.ceil(r) > 12) continue;
      const M: Pt = [randInt(rng, Math.ceil(r), 12 - Math.ceil(r)), randInt(rng, Math.ceil(r), 12 - Math.ceil(r))];
      const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
      const B = add(M, [sx * a, sy * b]), A = add(M, [-sx * a, sy * b]), C = add(M, [sx * a, -sy * b]);
      const M1 = mid(A, B), M2 = mid(B, C);
      const base = { lines: [{ points: [A, B] }, { points: [B, C] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }] };
      return {
        intro: [text("A, B und C liegen auf einem Kreis, der nicht gezeichnet ist. AB und BC sind Sehnen.")],
        steps: [
          workedStep(step(
            "Setze die Mitte M₁ der Sehne AB und die Mitte M₂ der Sehne BC.",
            [coordNode(box, { ...base, place: [
              gp("M₁", M1, [], { mistakes: [{ at: B, message: "B ist eine Ecke der Sehne, nicht ihre Mitte." }] }),
              gp("M₂", M2, [], { mistakes: [{ at: C, message: "C ist eine Ecke. Die Mitte liegt zwischen B und C." }] }),
            ] })],
            "Zähle die Kästchen der Sehne und halbiere.",
            `${nm("M₁", M1)}, ${nm("M₂", M2)}`,
          ), [
            { title: "Sehnenmitten", text: "Halbiere jede Sehne durch Abzählen.", calc: [`M₁ = ${co(rp(M1))}`, `M₂ = ${co(rp(M2))}`] },
            { title: "Senkrecht durch die Mitte", text: "Die Mittelsenkrechte einer Sehne geht durch ihre Mitte und steht senkrecht auf der Sehne.", calc: [] },
          ]),
          workedStep({
            ...step(
              "Setze den Mittelpunkt M des Kreises.",
              [coordNode(box, { ...base, points: [...base.points, { at: M1, label: "M₁" }, { at: M2, label: "M₂" }], place: [gp("M", M, [], { mistakes: [
                { at: mid(A, B), message: "Das ist die Mitte der Sehne AB, nicht der Kreismittelpunkt." },
                { at: mid(B, C), message: "Das ist die Mitte der Sehne BC, nicht der Kreismittelpunkt." },
              ] })] })],
              "Errichte in M₁ die Senkrechte zu AB und in M₂ die Senkrechte zu BC. Wo treffen sie sich?",
              `Die Mittelsenkrechte von AB ist senkrecht durch M₁, die von BC waagerecht durch M₂. Sie schneiden sich in ${nm("M", M)}.`,
            ),
            hintRetry: `M₂ liegt bei ${co(M2)}. BC verläuft senkrecht, also ist die Mittelsenkrechte von BC waagerecht durch M₂.`,
          }, [
            { title: "Mittelsenkrechten", text: "Errichte in M₁ und M₂ die Senkrechten zu den Sehnen.", calc: [] },
            { title: "Schnittpunkt", text: "Der Schnittpunkt ist der Kreismittelpunkt.", calc: [`M = ${co(rp(M))}`] },
            { title: "Abstand prüfen", text: "M ist von A, B und C gleich weit entfernt.", calc: [] },
          ]),
        ],
      };
    }
    throw new Error("kreislinie-mittelpunkt L1");
  }
  const R2S = [25, 25, 10, 13, 17, 20];
  for (let attempt = 0; attempt < 800; attempt++) {
    const r2 = pick(rng, R2S);
    const r = Math.sqrt(r2);
    const vs = circleVectors(r2);
    const M: Pt = [randInt(rng, Math.ceil(r), 12 - Math.ceil(r)), randInt(rng, Math.ceil(r), 12 - Math.ceil(r))];
    const [u, w, z] = sample(rng, vs, 3);
    const P = [add(M, u), add(M, w), add(M, z)];
    const area = Math.abs(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    if (area < r2 * 0.9) continue;
    if (same(add(u, w), [0, 0]) || same(add(w, z), [0, 0]) || same(add(u, z), [0, 0])) continue;
    if (level === 2) {
      const d1 = sub(w, u), d2 = sub(z, w);
      const slanted = d1[0] !== 0 && d1[1] !== 0 && d1[0] % 2 === 0 && d1[1] % 2 === 0;
      const axis = d2[0] === 0 || d2[1] === 0;
      if (!slanted || !axis) continue;
      return {
        intro: [text("A, B und C liegen auf einem Kreis, der nicht gezeichnet ist. AB und BC sind Sehnen.")],
        steps: [workedStep({
          ...step(
            "Setze den Mittelpunkt M des Kreises.",
            [coordNode(box, { lines: [{ points: [P[0], P[1]] }, { points: [P[1], P[2]] }], points: P.map((p, i) => ({ at: p, label: "ABC"[i] })), place: [gp("M", M, [], { mistakes: [
              { at: mid(P[0], P[1]), message: "Das ist die Mitte der Sehne AB, nicht der Kreismittelpunkt." },
              { at: mid(P[1], P[2]), message: "Das ist die Mitte der Sehne BC, nicht der Kreismittelpunkt." },
            ] })] })],
            "Halbiere AB und BC durch Abzählen. Welche Richtung hat die Senkrechte auf jede Sehne?",
            `Mitte von AB: ${co(mid(P[0], P[1]))}, Mitte von BC: ${co(mid(P[1], P[2]))}. Die Mittelsenkrechten schneiden sich in ${nm("M", M)}.`,
          ),
          hintRetry: `Die Mitte von AB ist ${co(mid(P[0], P[1]))}, und von A nach B gehst du ${moveWords(d1)}. Wie läuft die Gerade, die senkrecht dazu durch die Mitte geht?`,
        }, [
          { title: "Sehnenmitten", text: "Bestimme die Mitten von AB und BC.", calc: [`Mitte AB: ${co(mid(P[0], P[1]))}`, `Mitte BC: ${co(mid(P[1], P[2]))}`] },
          { title: "Mittelsenkrechten", text: "Errichte in den Mitten die Senkrechten.", calc: [] },
          { title: "Mittelpunkt", text: "Der Schnittpunkt der Mittelsenkrechten ist der Kreismittelpunkt.", calc: [`M = ${co(rp(M))}`] },
        ])],
      };
    }
    return {
      intro: [text("Die Punkte A, B und C liegen auf einem Kreis. Der Kreis ist nicht gezeichnet.")],
      steps: [workedStep(step(
        "Setze den Mittelpunkt M des Kreises.",
        [coordNode(box, { points: P.map((p, i) => ({ at: p, label: "ABC"[i] })), place: [gp("M", M, [], { mistakes: [
          { at: mid(P[0], P[1]), message: "Das ist die Mitte der Sehne AB, nicht der Kreismittelpunkt." },
          { at: mid(P[1], P[2]), message: "Das ist die Mitte der Sehne BC, nicht der Kreismittelpunkt." },
        ] })] })],
        "Suche den Punkt, der von A, B und C gleich weit entfernt ist. Welche zwei Sehnen halbierst du dafür?",
        `Die Mittelsenkrechte von AB geht durch ${co(mid(P[0], P[1]))}, die von BC durch ${co(mid(P[1], P[2]))}. Beide stehen senkrecht auf ihrer Sehne und schneiden sich in ${nm("M", M)}.`,
      ), [
        { title: "Sehnenmitten", text: "Bestimme die Mitten von AB und BC.", calc: [`Mitte AB: ${co(mid(P[0], P[1]))}`, `Mitte BC: ${co(mid(P[1], P[2]))}`] },
        { title: "Mittelsenkrechten", text: "Errichte in den Mitten die Senkrechten.", calc: [] },
        { title: "Mittelpunkt", text: "Der Schnittpunkt der Mittelsenkrechten ist der Kreismittelpunkt.", calc: [`M = ${co(rp(M))}`] },
      ])],
    };
  }
  throw new Error("kreislinie-mittelpunkt: keine Aufgabe");
}

// ===========================================================================
// 5.3 Umkreis und Inkreis
// ===========================================================================

const ABC = ["A", "B", "C"];

/** Winkel eines Dreiecks einer Art: 0 spitz, 1 recht, 2 stumpf; der besondere Winkel an zufälliger Ecke */
function triAngles(rng: Rng, kind: number, special = randInt(rng, 0, 2)): [number, number, number] {
  let out: number[] = [];
  if (kind === 0) {
    for (;;) { const a = randInt(rng, 45, 80), b = randInt(rng, 45, 80), c = 180 - a - b; if (c >= 45 && c <= 80) { out = [a, b, c]; break; } }
  } else {
    const big = kind === 1 ? 90 : randInt(rng, 110, 140);
    const x = randInt(rng, 18, 180 - big - 18);
    out = [x, 180 - big - x];
    out.splice(special, 0, big);
  }
  return out as [number, number, number];
}

function triFigure(rng: Rng, angles: [number, number, number], extra: (tri: Pt[]) => FigureItem[] = () => []): { items: FigureItem[]; tri: Pt[] } {
  const tri = triangleShape(rng, angles, 8, 25);
  const items: FigureItem[] = [poly(tri)];
  angles.forEach((a, i) => { if (a === 90) items.push(rightMark(tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3])); });
  items.push(...extra(tri), ...tri.map((p, i) => pt(p, ABC[i])));
  return { items, tri };
}

const KIND_NAMES = ["spitzwinklig", "rechtwinklig", "stumpfwinklig"];

// umkreis-mittelpunkt -----------------------------------------------------------------

function umkreisMittelpunkt(level: Level, rng: Rng): Draft {
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 12 };
  const rMistakes = (r: number) => [mistake(2 * r, "Das ist der Durchmesser. Gesucht ist der Abstand von U zu einer Ecke.")];
  if (level === 1) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const a = randInt(rng, 1, 5), b = randInt(rng, 1, 5);
      const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
      const C: Pt = [randInt(rng, 0, 12), randInt(rng, 0, 12)];
      const A = add(C, [2 * a * sx, 0]), B = add(C, [0, 2 * b * sy]);
      if (!inBox(A, box) || !inBox(B, box) || a + b < 3) continue;
      const U = add(C, [a * sx, b * sy]);
      const node = (place: GridPointGap[], extraPts: { at: Pt; label: string }[] = []) => coordNode(box, { polygons: [{ points: [A, B, C] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, ...extraPts], ...(place.length ? { place } : {}) });
      return {
        steps: [workedStep({
          ...step(
            "Das Dreieck ABC hat bei C einen rechten Winkel. Setze seinen Umkreismittelpunkt U.",
            [node([gp("U", U, [], { mistakes: [
              { at: C, message: "C ist die Ecke mit dem rechten Winkel, nicht der Umkreismittelpunkt." },
              { at: mid(A, C), message: "Das ist die Mitte der Kathete AC. U liegt auf der Hypotenuse AB." },
            ] })])],
            "Die Mittelsenkrechten der beiden Katheten sind hier waagerecht und senkrecht. Wo schneiden sie sich?",
            `Die Mittelsenkrechten der Katheten gehen durch die Mitten von AC und BC. Sie schneiden sich in der Mitte der Hypotenuse AB: ${nm("U", U)}.`,
          ),
          hintRetry: `Die Mitte von AC ist ${co(mid(A, C))}, und AC verläuft ${A[1] === C[1] ? "waagerecht" : "senkrecht"}. Wie läuft die Mittelsenkrechte von AC durch diesen Punkt?`,
        }, [
          { title: "Kathetenmitten", text: "Die Mittelsenkrechten der beiden Katheten gehen durch die Mitten von AC und BC.", calc: [`Mitte AC: ${co(mid(A, C))}`, `Mitte BC: ${co(mid(B, C))}`] },
          { title: "Schnittpunkt", text: "Die beiden Mittelsenkrechten schneiden sich in der Mitte der Hypotenuse AB.", calc: [`U = ${co(rp(U))}`] },
          { title: "Eigenschaft prüfen", text: "U ist von A, B und C gleich weit entfernt; das ist der Radius des Umkreises.", calc: [`UA = ${fmt(r3(dist(U, A)))}`, `UB = ${fmt(dist(U, B))}`] },
        ])],
      };
    }
    throw new Error("umkreis-mittelpunkt L1");
  }
  for (let attempt = 0; attempt < 2000; attempt++) {
    const r2 = pick(rng, [25, 25, 100, 100, 10, 13, 17, 20]);
    const r = Math.sqrt(r2);
    const vs = circleVectors(r2);
    const size = r2 === 100 ? 20 : 12;
    const box: Box = { x0: 0, x1: size, y0: 0, y1: size };
    const U: Pt = [randInt(rng, Math.ceil(r), size - Math.ceil(r)), randInt(rng, Math.ceil(r), size - Math.ceil(r))];
    const axisV = vs.filter((v) => v[0] === 0 || v[1] === 0);
    const chosen = isInt(r) && rng() < 0.7 ? [pick(rng, axisV), ...sample(rng, vs.filter((v) => v[0] !== 0 && v[1] !== 0), 2)] : sample(rng, vs, 3);
    const P = shuffle(rng, chosen).map((v) => add(U, v));
    const axisVertex = P.find((p) => p[0] === U[0] || p[1] === U[1]);
    const ang = P.map((p, i) => angleAt(p, P[(i + 1) % 3], P[(i + 2) % 3]));
    if (Math.min(...ang) < 22) continue;
    if (level === 2 && Math.max(...ang) > 80) continue;
    if (level === 3 && Math.max(...ang) < 105) continue;
    const node = (place: GridPointGap[], extraPts: { at: Pt; label: string }[] = []) => coordNode(box, { polygons: [{ points: P }], points: [...P.map((p, i) => ({ at: p, label: ABC[i] })), ...extraPts], ...(place.length ? { place } : {}) });
    const uMistakes: NonNullable<GridPointGap["mistakes"]> = [];
    const m01 = mid(P[0], P[1]);
    if (!same(m01, U) && dist(m01, U) > 0.5) uMistakes.push({ at: m01, message: "Das ist die Mitte einer Seite. U hat zu allen drei Ecken denselben Abstand." });
    const cen = centroid3(P);
    if (isInt(cen[0]) && isInt(cen[1]) && !same(cen, U) && !same(cen, m01) && dist(cen, U) > 0.5) uMistakes.push({ at: cen, message: "Das ist der Schwerpunkt. U liegt auf den Mittelsenkrechten." });
    const inHit = intersect(P[0], bisDir(P[0], P[1], P[2]), P[1], bisDir(P[1], P[0], P[2]));
    if (inHit && isInt(inHit.at[0]) && isInt(inHit.at[1]) && !same(inHit.at, U) && !same(inHit.at, m01) && !same(inHit.at, cen) && dist(inHit.at, U) > 0.5) {
      uMistakes.push({ at: inHit.at, message: "Das ist der Inkreismittelpunkt: gleicher Abstand zu den Seiten, nicht zu den Ecken." });
    }
    const steps = [workedStep({
      ...step(
        "Setze den Umkreismittelpunkt U des Dreiecks ABC.",
        [node([gp("U", U, [], uMistakes.length ? { mistakes: uMistakes } : {})])],
        level === 3 ? "Schneide die Mittelsenkrechten von zwei Seiten und verlängere sie, wenn nötig. Wo liegt U dann?" : "Errichte die Mittelsenkrechten von zwei Seiten des Dreiecks. Wo schneiden sie sich?",
        `Von ${nm("U", U)} aus: A liegt ${moveWords(sub(P[0], U))}, B ${moveWords(sub(P[1], U))}, C ${moveWords(sub(P[2], U))}. Alle drei Ecken sind gleich weit von U entfernt.`,
      ),
      hintRetry: `Die Mitte von AB ist ${co(m01)}, und von A nach B gehst du ${moveWords(sub(P[1], P[0]))}. Wie läuft die Gerade, die senkrecht dazu durch die Mitte geht?`,
    }, [
      { title: "Mittelsenkrechten", text: "Errichte die Mittelsenkrechten von zwei Seiten, am einfachsten von AB und BC.", calc: [`Mitte AB: ${co(m01)}`, `Mitte BC: ${co(mid(P[1], P[2]))}`] },
      { title: "Schnittpunkt", text: "Die Mittelsenkrechten schneiden sich im Umkreismittelpunkt.", calc: [`U = ${co(rp(U))}`] },
      { title: "Eigenschaft prüfen", text: "U ist von allen drei Ecken gleich weit entfernt; das ist der Radius des Umkreises.", calc: [`UA = ${fmt(r3(dist(U, P[0])))}`, `UB = ${fmt(r3(dist(U, P[1])))}`] },
    ])];
    if (isInt(r) && axisVertex) {
      steps.push(workedStep(step(
        "Wie groß ist der Umkreisradius?",
        [node([], [{ at: U, label: "U" }]), text("r = ", num(r, { mistakes: rMistakes(r) }), " Einheiten")],
        "Der Radius ist der Abstand von U zu einer Ecke. Welche Ecke liegt genau waagerecht oder senkrecht neben U?",
        `Eine Ecke erreicht man von U aus mit ${moveWords(sub(axisVertex, U))}. Also r = ${r}.`,
      ), [
        { title: "Radius ablesen", text: "Der Radius ist der Abstand von U bis zu einer Ecke. Eine Ecke liegt waagerecht oder senkrecht neben U.", calc: [`von U aus: ${moveWords(sub(axisVertex, U))}`] },
        { title: "Radius angeben", text: "Der Abstand in Kästchen ist der Umkreisradius.", calc: [`r = ${r}`] },
      ]));
    }
    return { steps };
  }
  throw new Error("umkreis-mittelpunkt L2/3");
}

// umkreis-lage ---------------------------------------------------------------------------

const U_LAGE = ["im Innern des Dreiecks", "auf einer Seite des Dreiecks", "außerhalb des Dreiecks"];
const H_LAGE = ["im Innern des Dreiecks", "in einer Ecke des Dreiecks", "außerhalb des Dreiecks"];

/** zwei gegebene Winkel als Text, der dritte gesucht */
function givenAngles(rng: Rng, angles: [number, number, number]) {
  const miss = randInt(rng, 0, 2);
  const given = [0, 1, 2].filter((i) => i !== miss);
  return { miss, given, text: given.map((i) => `${GREEK_OF[ABC[i]]} = ${angles[i]}°`).join(" und ") };
}

/**
 * Planfigur für umkreis-lage/hoehenschnittpunkt-lage: Ecken A, B, C, gegebene Winkel mit Name und Größe, der gesuchte mit Namen.
 * Nur wenn ein gegebener Winkel 90° oder größer ist (die Dreiecksart steht also schon im Text), wird das Dreieck in echter
 * Form gezeichnet (rechter Winkel als Quadrat) – dieselbe Form wie im Lösungsweg. Sonst zeigt die Aufgabe eine offene
 * Planfigur: die Seite zwischen den beiden gegebenen Winkeln und zwei kurze Schenkel, die sich nicht treffen. Die dritte Ecke
 * fehlt, damit weder ein spitzer noch ein stumpfer dritter Winkel nahegelegt wird – er muss erst ausgerechnet werden.
 */
function lagePlan(angles: number[], given: number[]): Content {
  const trueShape = given.some((i) => angles[i] >= 90);
  if (!trueShape) {
    const miss = [0, 1, 2].find((i) => !given.includes(i))!;
    const [L, R] = given; // links die erste, rechts die zweite gegebene Ecke (A vor B vor C)
    const PL: Pt = [0, 0], PR: Pt = [9, 0], apex: Pt = [4.5, -6.4];
    const rayL: Pt = [PL[0] + 0.55 * (apex[0] - PL[0]), PL[1] + 0.55 * (apex[1] - PL[1])];
    const rayR: Pt = [PR[0] + 0.55 * (apex[0] - PR[0]), PR[1] + 0.55 * (apex[1] - PR[1])];
    const lab = (i: number) => `${GREEK_OF[ABC[i]]} = ${angles[i]}°`;
    return figure([
      seg(PL, PR), seg(PL, rayL), seg(PR, rayR),
      arcMark(PL, PR, rayL, lab(L), { color: "accent" }), arcMark(PR, rayR, PL, lab(R), { color: "accent" }),
      txt([4.5, -5.3], ABC[miss]), txt([4.5, -4.4], `${GREEK_OF[ABC[miss]]} = ?`),
      pt(PL, ABC[L]), pt(PR, ABC[R]),
    ], { margin: 0.8 });
  }
  const P = triangleFromAngles(angles[0], angles[1], 8);
  return figure([
    poly(P),
    ...P.map((p, i) => angles[i] === 90 ? rightMark(p, P[(i + 1) % 3], P[(i + 2) % 3])
      : arcMark(p, P[(i + 1) % 3], P[(i + 2) % 3], given.includes(i) ? (angles[i] < 30 ? `${angles[i]}°` : `${GREEK_OF[ABC[i]]} = ${angles[i]}°`) : GREEK_OF[ABC[i]], {
        color: given.includes(i) ? "accent" : "coral",
        // spitze Winkel in echter Form: größerer Bogen, damit die lange Beschriftung zwischen die Schenkel passt
        ...(angles[i] < 30 ? { r: 2.8 } : angles[i] < 50 ? { r: 1.9 } : {}),
      })),
    ...P.map((p, i) => pt(p, ABC[i])),
  ], { margin: 0.8 });
}

/** Dreieck in echter Form mit Umkreis und U bzw. den Höhen (bis zum Höhenschnittpunkt verlängert) und H */
function lageTrue(angles: number[], which: "U" | "H", given?: number[]): Content {
  // Ecken wie in der Aufgabenskizze (lagePlan): erste gegebene Ecke links, zweite rechts, gesuchte oben
  let P = triangleFromAngles(angles[0], angles[1], 8);
  if (given && !given.some((i) => angles[i] >= 90)) {
    const [L, R] = given, miss = [0, 1, 2].find((i) => !given.includes(i))!;
    const T = triangleFromAngles(angles[L], angles[R], 8);
    const Q: Pt[] = [];
    Q[L] = T[0]; Q[R] = T[1]; Q[miss] = T[2];
    P = Q as [Pt, Pt, Pt];
  }
  const U = circumcenter(P);
  const items: FigureItem[] = [poly(P)];
  const rightIdx = angles.indexOf(90);
  angles.forEach((a, i) => { if (a === 90) items.push(rightMark(P[i], P[(i + 1) % 3], P[(i + 2) % 3])); });
  // rechtwinklig (Höhen): die beiden Katheten sind selbst Höhen – in der Höhenfarbe nachziehen
  if (which === "H" && rightIdx >= 0) items.push(seg(P[rightIdx], P[(rightIdx + 1) % 3], { color: "coral" }), seg(P[rightIdx], P[(rightIdx + 2) % 3], { color: "coral" }));
  if (which === "U") items.push(circle(U, dist(U, P[0]), { color: "coral" }), pt(U, "U"));
  else {
    const H: Pt = [P[0][0] + P[1][0] + P[2][0] - 2 * U[0], P[0][1] + P[1][1] + P[2][1] - 2 * U[1]];
    P.forEach((V, i) => {
      const F = foot(V, P[(i + 1) % 3], P[(i + 2) % 3]);
      // rechtwinklig: die Höhen auf die Katheten sind die Katheten selbst – nicht doppelt zeichnen
      if (P.some((Q) => dist(Q, F) < 0.05)) return;
      const cand: [Pt, Pt][] = [[V, F], [V, H], [F, H]];
      const [a, b] = cand.reduce((x, y) => (dist(y[0], y[1]) > dist(x[0], x[1]) ? y : x));
      if (dist(a, b) > 0.05) items.push(seg(a, b, { dashed: true, color: "coral" }));
      // Seite verlängern, wenn der Fußpunkt außerhalb liegt (stumpfwinklig)
      const S1 = P[(i + 1) % 3], S2 = P[(i + 2) % 3];
      const t = dot(sub(F, S1), sub(S2, S1)) / dot(sub(S2, S1), sub(S2, S1));
      if (t < -0.02) items.push(seg(S1, F, { dashed: true, color: "muted" }));
      if (t > 1.02) items.push(seg(S2, F, { dashed: true, color: "muted" }));
    });
    if (rightIdx < 0) items.push(pt(H, "H"));
  }
  // rechtwinklig: H fällt mit der Ecke des rechten Winkels zusammen – eine Beschriftung „C = H“ statt zwei übereinander
  items.push(...P.map((p, i) => pt(p, which === "H" && i === rightIdx ? `${ABC[i]} = H` : ABC[i])));
  return figure(items, { margin: 0.8 });
}

function lageBlock(level: Level, rng: Rng, which: "U" | "H"): Draft {
  if (which === "H") { rng(); rng(); } // andere Dreiecke als bei umkreis-lage
  const what = which === "U" ? "der Umkreismittelpunkt" : "der Höhenschnittpunkt";
  const What = which === "U" ? "Der Umkreismittelpunkt" : "Der Höhenschnittpunkt";
  if (level === 1) {
    const kind = randInt(rng, 0, 2);
    const angles = triAngles(rng, kind);
    const { items } = triFigure(rng, angles);
    const lage = which === "U" ? U_LAGE : H_LAGE;
    return {
      steps: [
        step("Welche Art von Dreieck ist das?", [figure(items, { margin: 1.6 }), single(rng, KIND_NAMES[kind], KIND_NAMES.filter((_, i) => i !== kind))],
          "Gibt es einen rechten Winkel oder einen Winkel, der größer als 90° ist?", `Das Dreieck ist ${KIND_NAMES[kind]}.`),
        step(`Wo liegt ${what}?`, [figure(items, { margin: 1.6 }), singleM(rng, lage[kind], lage.filter((_, i) => i !== kind).map((text) => ({ text, message: which === "U"
          ? text === "außerhalb des Dreiecks" ? "Außerhalb liegt U nur bei einem stumpfwinkligen Dreieck." : text === "auf einer Seite des Dreiecks" ? "Auf einer Seite liegt U nur beim rechtwinkligen Dreieck." : "Im Innern liegt U nur, wenn alle Winkel kleiner als 90° sind."
          : text === "außerhalb des Dreiecks" ? "Außerhalb liegt H nur bei einem stumpfwinkligen Dreieck." : text === "in einer Ecke des Dreiecks" ? "In einer Ecke liegt H nur beim rechtwinkligen Dreieck." : "Im Innern liegt H nur, wenn alle Winkel kleiner als 90° sind." })))],
          which === "U" ? "Wie groß ist der größte Winkel des Dreiecks? Was folgt daraus für die Lage von U?" : "Wie groß ist der größte Winkel des Dreiecks? Was folgt daraus für die Lage von H?",
          `Das Dreieck ist ${KIND_NAMES[kind]}, also liegt ${what} ${lage[kind]}.`),
      ],
    };
  }
  if (level === 2) {
    const kind = randInt(rng, 0, 2);
    const angles = triAngles(rng, kind);
    const g = givenAngles(rng, angles);
    const missName = GREEK_OF[ABC[g.miss]];
    const sum = angles[g.given[0]] + angles[g.given[1]];
    const bigIdx = angles.findIndex((a) => a >= 90);
    const opts = which === "U"
      ? ["im Innern des Dreiecks", "auf der Seite a", "auf der Seite b", "auf der Seite c", "außerhalb des Dreiecks"]
      : ["im Innern des Dreiecks", "in der Ecke A", "in der Ecke B", "in der Ecke C", "außerhalb des Dreiecks"];
    const right = kind === 0 ? opts[0] : kind === 2 ? opts[4] : opts[1 + bigIdx];
    const reason = kind === 0 ? "Alle Winkel sind kleiner als 90°: spitzwinklig." : kind === 1 ? `${GREEK_OF[ABC[bigIdx]]} = 90°: rechtwinklig.` : `${GREEK_OF[ABC[bigIdx]]} = ${angles[bigIdx]}° > 90°: stumpfwinklig.`;
    return {
      intro: [text(`Im Dreieck ABC ist ${g.text}.`), keyless(lagePlan(angles, g.given)), keyless(NOT_TO_SCALE)],
      steps: [
        step(`Berechne ${missName}.`, [text(`${missName} = `, angGap(angles[g.miss], [mistake(sum, "Rechne 180° minus die beiden gegebenen Winkel."), mistake(360 - sum, "Die Winkelsumme im Dreieck ist 180°.")]))],
          which === "U" ? `Die drei Innenwinkel ergeben zusammen 180°. Welche zwei Winkel sind mit ${angles[g.given[0]]}° und ${angles[g.given[1]]}° gegeben?` : `Ziehe die beiden gegebenen Winkel von 180° ab. Wie groß bleibt für ${missName}?`, `${missName} = 180° − ${angles[g.given[0]]}° − ${angles[g.given[1]]}° = ${angles[g.miss]}°`),
        workedStep(step(`Wo liegt ${what}?`, [singleM(rng, right, opts.filter((o) => o !== right).map((text) => ({ text, message: text === "im Innern des Dreiecks" ? "Prüfe den größten Winkel: Ist er 90° oder größer, liegt der Punkt nicht innen." : text === "außerhalb des Dreiecks" ? "Außerhalb liegt der Punkt nur bei einem stumpfwinkligen Dreieck." : which === "U" ? "Auf einer Seite liegt U nur, wenn ein Winkel genau 90° groß ist." : "In einer Ecke liegt H nur, wenn dort der rechte Winkel ist." })))],
          "Welcher der drei Winkel ist der größte? Ist er größer, gleich oder kleiner als 90°?",
          `${reason} ${What} liegt ${right}.`), [
          { title: "Dreiecksart", text: reason },
          // das Dreieck in seiner echten Form (mit rechtem Winkel) und der gesuchte Punkt erst im Lösungsweg
          { title: which === "U" ? "Umkreis" : "Höhen", text: `${What} liegt ${right}.` + (which === "H" && kind === 1 ? " Die beiden Katheten sind selbst Höhen." : ""), show: [lageTrue(angles, which, g.given)] },
        ]),
      ],
    };
  }
  // Stufe 3: Aussagen prüfen
  const a = randInt(rng, 20, 50), b = randInt(rng, 20, 50);
  const c = 180 - a - b;
  const k = c < 90 ? 0 : c === 90 ? 1 : 2;
  const poolU = [
    { text: "Der Umkreismittelpunkt liegt immer im Innern des Dreiecks.", ok: false },
    { text: "Bei einem stumpfwinkligen Dreieck liegt der Umkreismittelpunkt außerhalb.", ok: true },
    { text: "Bei einem rechtwinkligen Dreieck ist der Umkreismittelpunkt die Mitte der Hypotenuse.", ok: true },
    { text: "Liegt der Umkreismittelpunkt auf einer Seite, dann ist das Dreieck rechtwinklig.", ok: true },
    { text: "Bei einem rechtwinkligen Dreieck liegt der Umkreismittelpunkt in der Ecke mit dem rechten Winkel.", ok: false },
    { text: "Beim gleichseitigen Dreieck liegt der Umkreismittelpunkt im Innern.", ok: true },
    { text: "Liegt der Umkreismittelpunkt außerhalb, dann ist das Dreieck spitzwinklig.", ok: false },
    { text: `Lars sagt: „Weil der Umkreis durch alle Ecken geht, liegt sein Mittelpunkt immer im Dreieck.“`, ok: false },
    { text: `Im Dreieck mit α = ${a}° und β = ${b}° liegt der Umkreismittelpunkt ${U_LAGE[k]}.`, ok: true },
    { text: `Im Dreieck mit α = ${a}° und β = ${b}° liegt der Umkreismittelpunkt ${U_LAGE[(k + 1 + randInt(rng, 0, 1)) % 3]}.`, ok: false },
  ];
  const poolH = [
    pick(rng, [
      { text: "Ina sagt: „Der Schwerpunkt liegt immer im Innern des Dreiecks.“", ok: true },
      { text: "Ina sagt: „Der Schwerpunkt liegt immer im Innern, also auch der Höhenschnittpunkt.“", ok: false },
      { text: "Ina sagt: „Beim stumpfwinkligen Dreieck liegt der Schwerpunkt außerhalb.“", ok: false },
    ]),
    { text: "Der Höhenschnittpunkt liegt immer im Innern des Dreiecks.", ok: false },
    { text: "Bei einem stumpfwinkligen Dreieck liegt der Höhenschnittpunkt außerhalb.", ok: true },
    { text: "Bei einem rechtwinkligen Dreieck ist der Höhenschnittpunkt die Ecke mit dem rechten Winkel.", ok: true },
    { text: "Bei einem stumpfwinkligen Dreieck liegt auch der Schwerpunkt außerhalb.", ok: false },
    { text: "Bei einem rechtwinkligen Dreieck liegt der Schwerpunkt auf der Hypotenuse.", ok: false },
    { text: "Die Seitenhalbierenden schneiden sich immer im Innern des Dreiecks.", ok: true },
    { text: "Bei einem spitzwinkligen Dreieck liegt der Höhenschnittpunkt außerhalb.", ok: false },
    { text: `Im Dreieck mit α = ${a}° und β = ${b}° liegt der Höhenschnittpunkt ${H_LAGE[k]}.`, ok: true },
    { text: `Im Dreieck mit α = ${a}° und β = ${b}° liegt der Höhenschnittpunkt ${H_LAGE[(k + 1 + randInt(rng, 0, 1)) % 3]}.`, ok: false },
  ];
  const pool = which === "U" ? poolU : poolH;
  let rows: { text: string; ok: boolean }[] = [];
  for (let i = 0; i < 60; i++) {
    rows = sample(rng, pool, 4);
    const n = rows.filter((r) => r.ok).length;
    const numeric = rows.filter((r) => r.text.startsWith("Im Dreieck mit")).length;
    if (n >= 1 && n <= 3 && numeric <= 1) break;
  }
  return {
    steps: [step(
      "Stimmt die Aussage? Entscheide für jede Zeile.",
      [truthTable(rows)],
      which === "U" ? "Skizziere ein spitzwinkliges, ein rechtwinkliges und ein stumpfwinkliges Dreieck mit ihren Umkreisen." : "Skizziere ein spitzwinkliges, ein rechtwinkliges und ein stumpfwinkliges Dreieck mit Höhen und Seitenhalbierenden. Wo liegen Höhenschnittpunkt und Schwerpunkt jeweils?",
      (which === "U" ? "Umkreismittelpunkt: spitzwinklig innen, rechtwinklig auf der Hypotenuse, stumpfwinklig außen." : "Höhenschnittpunkt: spitzwinklig innen, rechtwinklig in der Ecke mit dem rechten Winkel, stumpfwinklig außen. Der Schwerpunkt liegt immer innen.")
        + (rows.some((r) => r.text.startsWith("Im Dreieck mit")) ? ` (α = ${a}°, β = ${b}° → γ = ${c}°.)` : "") + " " + rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" · ") + ".",
    )],
  };
}

// inkreis-mittelpunkt ---------------------------------------------------------------------

function inkreisMittelpunkt(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const s = randInt(rng, 6, 10);
    const tri = triangleShape(rng, [60, 60, 60], s, 180);
    const I = centroid3(tri);
    const rIn = s / (2 * Math.sqrt(3)), rUm = s / Math.sqrt(3);
    const names = shuffle(rng, ABC);
    const items: FigureItem[] = [poly(tri), circle(I, rIn, { color: "accent" }), circle(I, rUm, { dashed: true }), pt(I, "M"), ...tri.map((p, i) => pt(p, names[i]))];
    const cm1 = (boxes: number) => Math.round(boxes * 5) / 10; // Kästchen → cm, auf 1 mm gerundet
    const R = randInt(rng, 3, 9) * 2;
    const pool = [
      { text: "In jedem gleichschenkligen Dreieck fallen Inkreis- und Umkreismittelpunkt zusammen.", ok: false, general: true },
      { text: "Im gleichseitigen Dreieck ist jede Winkelhalbierende auch eine Mittelsenkrechte.", ok: true },
      { text: "Der Inkreis eines gleichseitigen Dreiecks berührt die Seiten in ihren Mitten.", ok: true },
      { text: "Im gleichseitigen Dreieck sind Inkreis und Umkreis gleich groß.", ok: false },
      { text: "In jedem rechtwinkligen Dreieck fallen Inkreis- und Umkreismittelpunkt zusammen.", ok: false, general: true },
      { text: "Der Inkreismittelpunkt liegt in jedem Dreieck im Innern.", ok: true },
      { text: "In jedem Dreieck ist der Inkreismittelpunkt von allen drei Ecken gleich weit entfernt.", ok: false, general: true },
      { text: `Hat der Umkreis eines gleichseitigen Dreiecks den Radius ${R} cm, dann hat der Inkreis den Radius ${R / 2} cm.`, ok: true },
      { text: `Hat der Umkreis eines gleichseitigen Dreiecks den Radius ${R} cm, dann hat der Inkreis den Radius ${R} cm.`, ok: false },
      { text: `Hat der Inkreis eines gleichseitigen Dreiecks den Radius ${R / 2} cm, dann hat der Umkreis den Radius ${R * 2} cm.`, ok: false },
    ];
    let rows: { text: string; ok: boolean; general?: boolean }[] = [];
    for (let i = 0; i < 60; i++) {
      rows = sample(rng, pool, 3);
      const n = rows.filter((r) => r.ok).length;
      if (n >= 1 && n <= 2 && rows.filter((r) => r.text.startsWith("Hat")).length <= 1) break;
    }
    return {
      intro: [text("Das Dreieck ist gleichseitig. Eingezeichnet sind der Inkreis (grün) und der Umkreis (gestrichelt).")],
      steps: [
        step("Miss mit dem Geodreieck den Inkreisradius r und den Umkreisradius R.", [figure(items, { margin: 1.4, tool: true }),
          text("r = ", num(cm1(rIn), { unit: "cm", decimal: true, tolerance: 0.1 }), "   R = ", num(cm1(rUm), { unit: "cm", decimal: true, tolerance: 0.1, mistakes: [mistake(cm1(2 * rUm), "Das ist der Durchmesser des Umkreises.")] }))],
          "Beide Kreise haben denselben Mittelpunkt M. Miss von M bis zu einer Seite und von M bis zu einer Ecke.",
          `r ≈ ${fmt(cm1(rIn))} cm, R ≈ ${fmt(cm1(rUm))} cm. Der Umkreisradius ist doppelt so groß wie der Inkreisradius.`),
        step("Stimmt die Aussage? Entscheide für jede Zeile.", [figure(items, { margin: 1.4, tool: true }), truthTable(rows)],
          "Miss in der Zeichnung mit dem Geodreieck: Wie groß sind der Inkreisradius und der Umkreisradius im Vergleich?",
          "Im gleichseitigen Dreieck fallen alle besonderen Linien zusammen; der Umkreisradius ist doppelt so groß wie der Inkreisradius. "
            + (rows.some((r) => r.general && !r.ok) ? "Achtung: Das gezeichnete gleichseitige Dreieck ist ein Sonderfall. Nur dort fallen Inkreis- und Umkreismittelpunkt zusammen und M ist von allen Ecken gleich weit entfernt. Eine Aussage über „jedes“ Dreieck stimmt nicht, sobald es ein Gegenbeispiel gibt – etwa ein rechtwinkliges oder ein gleichschenkliges, aber nicht gleichseitiges Dreieck. " : "")
            + rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" · ") + "."),
      ],
    };
  }
  const box: Box = { x0: 0, x1: level === 1 ? 10 : 16, y0: 0, y1: level === 1 ? 10 : 16 };
  const LEGS: [number, number, number][] = level === 1 ? [[3, 4, 1], [4, 3, 1]] : [[6, 8, 2], [8, 6, 2], [5, 12, 2], [12, 5, 2], [9, 12, 3], [12, 9, 3], [8, 15, 3], [15, 8, 3], [12, 16, 4], [16, 12, 4]];
  for (let attempt = 0; attempt < 300; attempt++) {
    const [p, q, r] = pick(rng, LEGS);
    const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
    const C: Pt = [randInt(rng, 0, box.x1), randInt(rng, 0, box.y1)];
    const A = add(C, [p * sx, 0]), B = add(C, [0, q * sy]);
    if (!inBox(A, box) || !inBox(B, box)) continue;
    const I = add(C, [r * sx, r * sy]);
    const hyp = Math.hypot(p, q);
    const node = (place: GridPointGap[], extraPts: { at: Pt; label: string }[] = []) => coordNode(box, { polygons: [{ points: [A, B, C] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, ...extraPts], ...(place.length ? { place } : {}) });
    const rGap = num(r, { mistakes: [mistake(hyp / 2, "Das ist der Umkreisradius (halbe Hypotenuse)."), mistake(2 * r, "Das ist der Durchmesser des Inkreises.")] });
    const placeExpl = `I ist von allen drei Seiten gleich weit entfernt: ${r} von CA, ${r} von CB und ${r} von AB. Also ${nm("I", I)}.`;
    const iMistakes: NonNullable<GridPointGap["mistakes"]> = [];
    const hypMid = mid(A, B);
    if (!same(hypMid, I)) iMistakes.push({ at: hypMid, message: "Das ist die Mitte der Hypotenuse und der Umkreismittelpunkt. I hat den gleichen Abstand zu den Seiten." });
    if (!same(C, I)) iMistakes.push({ at: C, message: "C ist die Ecke mit dem rechten Winkel. I liegt auf der Winkelhalbierenden, aber nicht in der Ecke." });
    const caMid = mid(A, C);
    if (!same(caMid, I) && !same(caMid, hypMid) && !same(caMid, C)) iMistakes.push({ at: caMid, message: "Das ist die Mitte der Kathete AC. I hat den gleichen Abstand zu allen drei Seiten." });
    const iWorked: WorkedLine[] = [
      { title: "Winkelhalbierende", text: "Zeichne die Winkelhalbierende des rechten Winkels bei C und eine weitere Winkelhalbierende.", calc: [`Schnittpunkt: ${nm("I", I)}`] },
      { title: "Abstand zu den Seiten", text: "I ist von allen drei Seiten gleich weit entfernt; dieser Abstand ist der Inkreisradius.", calc: [`r = ${r}`] },
    ];
    if (level === 2) {
      return {
        steps: [workedStep({
          ...step(
            "Setze den Inkreismittelpunkt I und gib den Inkreisradius an.",
            [node([gp("I", I, [], iMistakes.length ? { mistakes: iMistakes } : {})]), text("r = ", rGap, " Einheiten")],
            "I ist von allen drei Seiten gleich weit entfernt. Probiere Punkte auf der Winkelhalbierenden bei C aus.",
            placeExpl,
          ),
          hintRetry: "Der rechte Winkel bei C wird halbiert, also 45°. Auf dieser Winkelhalbierenden liegen die Punkte mit gleichem Abstand zu CA und CB.",
        }, iWorked)],
      };
    }
    return {
      steps: [
        workedStep({
          ...step("Setze den Inkreismittelpunkt I.", [node([gp("I", I, [], iMistakes.length ? { mistakes: iMistakes } : {})])],
            "Zeichne die Winkelhalbierende des rechten Winkels bei C und eine der beiden anderen. Wo schneiden sie sich?",
            placeExpl),
          hintRetry: "Der rechte Winkel bei C wird halbiert, also 45°. Auf dieser Winkelhalbierenden liegen die Punkte mit gleichem Abstand zu CA und CB.",
        }, iWorked),
        workedStep(step("Wie groß ist der Inkreisradius?", [node([], [{ at: I, label: "I" }]), text("r = ", rGap, " Einheiten")],
          "Der Radius ist der Abstand von I zu einer Seite. Zähle zur Seite CA oder CB.",
          `Der Abstand von I zur Seite CA beträgt ${r} ${r === 1 ? "Kästchenlänge" : "Kästchenlängen"}: r = ${r}.`), [
            { title: "Abstand ablesen", text: "Zähle von I senkrecht zur Seite CA oder CB.", calc: [`Abstand: ${r}`] },
            { title: "Radius angeben", text: "Der Abstand von I zu jeder Seite ist der Inkreisradius.", calc: [`r = ${r}`] },
          ]),
      ],
    };
  }
  throw new Error("inkreis-mittelpunkt");
}

// umkreis-inkreis-anwenden -------------------------------------------------------------------

const PT_OPTS = ["Umkreismittelpunkt", "Inkreismittelpunkt"];
const LINE_OPTS = ["Mittelsenkrechten", "Winkelhalbierenden", "Seitenhalbierenden", "Höhen"];
const ORTE = [["Bissendorf", "Belm", "Wallenhorst"], ["Hagen", "Hasbergen", "Georgsmarienhütte"], ["Melle", "Bad Essen", "Ostercappeln"], ["Bramsche", "Neuenkirchen", "Rieste"], ["Dissen", "Bad Laer", "Hilter"], ["Goslar", "Bad Harzburg", "Seesen"]];

// Sachskizze für umkreis-inkreis-anwenden: festes, unregelmäßiges spitzwinkliges Dreieck (Holzplatte, Beet, Orte …).
// In der Aufgabe nur das Dreieck; der passende Kreis erscheint erst im Lösungsweg (sonst wäre die Wahl schon gezeigt).
const ANW_TRI: Pt[] = [[0, 0], [8.4, 0], [3, -5.6]];

function incircle([A, B, C]: Pt[]): { I: Pt; r: number } {
  const a = dist(B, C), b = dist(A, C), c = dist(A, B), s = a + b + c;
  const I: Pt = [(a * A[0] + b * B[0] + c * C[0]) / s, (a * A[1] + b * B[1] + c * C[1]) / s];
  return { I, r: dist(I, foot(I, A, B)) };
}

/** Name der Dreiecksseiten im Sachkontext (Wege, Straßen am Rand), sonst keiner */
const ANW_SIDE: Record<string, string> = { baum: "Weg", laterne: "Straße", sandkasten: "Weg" };

/** Dreieck allein (Aufgabe): Ecken A, B, C; bei Rand-Kontexten die Seiten als Weg bzw. Straße */
const anwTriangle = (ctx?: string): Content => {
  const side = ctx ? ANW_SIDE[ctx] : undefined;
  return figure([poly(ANW_TRI, { fill: true, ...(side ? { sideLabels: [side, side, side] } : {}) }), ...ANW_TRI.map((p, i) => pt(p, ABC[i]))], { margin: 0.8 });
};

/**
 * Dreieck mit Umkreis (um) bzw. Inkreis und Radius r (Lösungsweg). extra: "minus" = Kreis mit Rand (innen gestrichelt, Rand
 * beschriftet), "plus" = Reichweite über die Ecken hinaus (außen gestrichelt). lab: Maße aus der Aufgabe (Radius, Rand) und
 * der Name des gestrichelten Kreises (z. B. Sandkasten).
 */
function anwCircle(um: boolean, extra?: "minus" | "plus", edge = "Rand", lab?: { r: string; m: string; name?: string }): Content {
  const [A, B] = ANW_TRI;
  const { I, r } = um ? { I: circumcenter(ANW_TRI), r: dist(circumcenter(ANW_TRI), A) } : incircle(ANW_TRI);
  const toward = um ? A : foot(I, A, B);
  const dir = dirOf(I, toward);
  const items: FigureItem[] = [poly(ANW_TRI), circle(I, r, { color: "coral" })];
  if (extra === "minus") {
    // Rand innen: gestrichelter Kreis (das Ausgesägte, mit Namen) bei 0,75 r – nicht maßstäblich, aber nicht übertrieben.
    // Radius des Inkreises bis zur Seite mit seinem Maß (ohne „r =“: in der Rechnung ist r der kleinere Kreis); der Rand als
    // kurzes Stück schräg nach unten rechts, sein Maß frei in der Ecke bei B (dort ist Platz zwischen Kreis und Seiten).
    const k = 0.75;
    items.push(seg(I, toward, { color: "coral" }), txt(polar(polar(I, r * 0.32, dir), 0.62, dir + 90), lab ? lab.r : "r"));
    items.push(circle(I, r * k, { dashed: true }), seg(polar(I, r * k, dir + 60), polar(I, r, dir + 60)));
    items.push(txt(polar(I, r + 1.25, dir + 60), lab ? `${edge} ${lab.m}` : edge));
    if (lab?.name) items.push(txt(polar(I, r * 0.4, dir + 180), lab.name));
  } else if (lab) {
    // Umkreis mit Maß: die lange Beschriftung frei über der Radiusstrecke (die Strecken-Beschriftung säße auf der Linie)
    items.push(seg(I, toward, { color: "coral" }), txt(polar(polar(I, r * 0.38, dir), 0.9, dir - 90), `r = ${lab.r}`));
  } else items.push(seg(I, toward, { label: "r", color: "coral" }));
  // Reichweite über die Ecken hinaus übertrieben breit (Skizze, nicht maßstäblich), Beschriftung als Text daneben
  // Strich und Maß oben im Ring, wo er waagerecht verläuft (die Beschriftung kreuzt dort keine Kreislinie)
  if (extra === "plus") items.push(circle(I, r * 1.3, { dashed: true }), seg(polar(I, r, 58), polar(I, r * 1.3, 58)), txt(polar(I, r * 1.15, 76), lab ? `+ ${lab.m}` : edge));
  items.push(...ANW_TRI.map((p, i) => pt(p, ABC[i])), pt(I, um ? "U" : "I"), ...(um ? [] : [pt(toward)]));
  return figure(items, { margin: 1 });
}

function umkreisInkreisAnwenden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const slots = [
      { right: "Umkreis", left: ["Kreis durch alle drei Ecken", "Kreis, auf dem alle Ecken des Dreiecks liegen", "der einzige Kreis durch alle drei Ecken"] },
      { right: "Inkreis", left: ["Kreis, der alle drei Seiten berührt", "größter Kreis, der ganz in das Dreieck passt", "Kreis im Dreieck, der jede Seite in einem Punkt berührt"] },
      { right: "Umkreismittelpunkt", left: ["Schnittpunkt der Mittelsenkrechten", "Punkt, der von allen Ecken gleich weit entfernt ist", "Mittelpunkt des Kreises durch die Ecken"] },
      { right: "Inkreismittelpunkt", left: ["Schnittpunkt der Winkelhalbierenden", "Punkt, der von allen Seiten gleich weit entfernt ist", "Mittelpunkt des Kreises, der die Seiten berührt"] },
    ];
    const pairs = slots.map((s) => ({ left: pick(rng, s.left), right: s.right }));
    const extra = rng() < 0.5 ? ["Schwerpunkt"] : ["Höhenschnittpunkt"];
    return {
      steps: [step("Ordne jeder Beschreibung den passenden Begriff zu.", [matchNode(rng, shuffle(rng, pairs), extra)],
        "Prüfe bei jeder Beschreibung: Geht es um die Ecken oder um die Seiten?",
        pairs.map((p) => `${p.left}: ${p.right}`).join(" · "))],
    };
  }
  const who = pick(rng, NAMES);
  const orte = pick(rng, ORTE);
  const CTX: { ctx: string; um: boolean; intro: string; L3?: { ask: string; unit: string; R: number; m: number; op: "plus" | "minus2" | "twice" | "plus2" } }[] = [
    { ctx: "sendemast", um: true, intro: `Ein Sendemast soll von ${listDe(orte)} gleich weit entfernt stehen.` },
    { ctx: "feuerwache", um: true, intro: `Für ${listDe(orte)} wird eine gemeinsame Feuerwache gebaut. Sie soll von allen drei Orten gleich weit entfernt sein.` },
    { ctx: "treffpunkt", um: true, intro: `${who} und zwei Freunde wohnen an drei Ecken eines Dreiecks. Sie suchen einen Treffpunkt, der von allen drei Häusern gleich weit entfernt ist.` },
    { ctx: "rasensprenger", um: true, intro: "Ein Rasensprenger soll in einem dreieckigen Beet so stehen, dass sein Wasserstrahl alle drei Ecken genau erreicht." },
    { ctx: "tisch", um: false, intro: `Aus einer dreieckigen Holzplatte will ${who} eine möglichst große runde Tischplatte aussägen.` },
    { ctx: "sandkasten", um: false, intro: "In einer dreieckigen Rasenecke soll ein möglichst großer runder Sandkasten entstehen." },
    { ctx: "laterne", um: false, intro: "Ein dreieckiger Platz ist von drei geraden Straßen umgeben. Eine Laterne soll von allen drei Straßen gleich weit entfernt stehen." },
    { ctx: "keks", um: false, intro: `${who} will aus einem dreieckigen Teigstück einen möglichst großen runden Keks ausstechen.` },
    { ctx: "brunnen", um: true, intro: "Ein Trinkbrunnen auf dem Schulgelände soll von drei Eingängen gleich weit entfernt sein." },
    { ctx: "baum", um: false, intro: "In einem dreieckigen Park soll ein Baum gepflanzt werden, der von allen drei Wegen am Rand gleich weit entfernt ist." },
    { ctx: "rettungswache", um: true, intro: `Eine Rettungswache soll von den Ferienlagern in ${listDe(orte)} gleich weit entfernt sein.` },
    { ctx: "funkmast-hoefe", um: true, intro: `${who} wohnt auf einem von drei Bauernhöfen. Ein Funkmast für das WLAN soll von allen drei Höfen gleich weit entfernt stehen.` },
    { ctx: "insel", um: false, intro: "In einem dreieckigen Teich soll eine möglichst große runde Insel aufgeschüttet werden." },
    { ctx: "teppich", um: false, intro: `${who} hat ein dreieckiges Zimmer unter dem Dach und will einen möglichst großen runden Teppich hineinlegen.` },
    { ctx: "blumenbeet", um: false, intro: `Auf einer dreieckigen Verkehrsinsel in ${orte[0]} soll ein möglichst großes rundes Blumenbeet angelegt werden.` },
    { ctx: "spielgeraet", um: true, intro: `Auf dem Spielplatz stehen Schaukel, Rutsche und Klettergerüst. ${who} sucht die Stelle, die von allen drei Geräten gleich weit entfernt ist.` },
  ];
  if (level === 2) {
    const c = pick(rng, CTX);
    return {
      intro: [text(c.intro), keyless(anwTriangle(c.ctx)), keyless(NOT_TO_SCALE)],
      steps: [workedStep(step("Welchen besonderen Punkt des Dreiecks braucht man?", [text("Man braucht den ",
        selM(PT_OPTS, c.um ? 0 : 1, c.um ? { 1: "Es geht um gleiche Abstände zu den Ecken, nicht zu den Seiten." } : { 0: "Es geht um gleiche Abstände zu den Seiten bzw. den größten Kreis innen, nicht um die Ecken." }), ", also den Schnittpunkt der ",
        selM(LINE_OPTS, c.um ? 0 : 1, c.um
          ? { 1: "Winkelhalbierende gehören zum Inkreismittelpunkt.", 2: "Seitenhalbierende liefern den Schwerpunkt.", 3: "Höhen liefern den Höhenschnittpunkt." }
          : { 0: "Mittelsenkrechte gehören zum Umkreismittelpunkt.", 2: "Seitenhalbierende liefern den Schwerpunkt.", 3: "Höhen liefern den Höhenschnittpunkt." }), ".")],
        "Geht es um den gleichen Abstand zu den Ecken oder zu den Seiten?",
        c.um ? "Gleicher Abstand zu den drei Ecken: Umkreismittelpunkt, Schnittpunkt der Mittelsenkrechten." : "Größter Kreis im Dreieck bzw. gleicher Abstand zu den drei Seiten: Inkreismittelpunkt, Schnittpunkt der Winkelhalbierenden."), [
        { title: "Ecken oder Seiten?", text: c.um ? "Gesucht ist der gleiche Abstand zu den Ecken." : "Gesucht ist der gleiche Abstand zu den Seiten bzw. der größte Kreis im Dreieck.", calc: [] },
        { title: "Besondere Linien", text: c.um ? "Der Umkreismittelpunkt ist der Schnittpunkt der Mittelsenkrechten." : "Der Inkreismittelpunkt ist der Schnittpunkt der Winkelhalbierenden.", calc: [], show: [anwCircle(c.um)] },
      ])],
      context: "anwenden: " + c.ctx,
    };
  }
  // Stufe 3: mit Sicherheitsabstand rechnen
  const L3 = [
    () => { const R = randInt(rng, 30, 55), m = pick(rng, [5, 8, 10]); return { ctx: "tisch", lab: { r: `${R} cm`, m: `${m} cm`, name: "Tischplatte" }, um: false, intro: `Aus einer dreieckigen Holzplatte soll eine möglichst große runde Tischplatte gesägt werden. Der größte Kreis, der ganz in das Dreieck passt, hat den Radius ${R} cm. Ringsum sollen ${m} cm Rand bleiben.`, ask: "Welchen Durchmesser hat die Tischplatte?", label: "d = ", ans: 2 * (R - m), unit: "cm", expl: `r = ${R} cm − ${m} cm = ${R - m} cm, d = 2 · ${R - m} cm = ${2 * (R - m)} cm`, wrong: [mistake(R - m, "Das ist der Radius. Gefragt ist der Durchmesser."), mistake(2 * R, "Denk an den Rand."), mistake(2 * R - m, "Der Rand fehlt auf beiden Seiten.")] }; },
    () => { const R = randInt(rng, 7, 12), m = pick(rng, [2, 3]); return { ctx: "riegel", lab: { r: `${R} mm`, m: `${m} mm`, name: "Füllung" }, um: false, intro: `Ein Schokoriegel hat einen dreieckigen Querschnitt. In der Mitte steckt eine runde Karamellfüllung. Der größte Kreis, der in den Querschnitt passt, hat den Radius ${R} mm. Die Schokolade soll ringsum mindestens ${m} mm dick sein.`, ask: "Welchen Durchmesser hat die Füllung höchstens?", label: "d = ", ans: 2 * (R - m), unit: "mm", expl: `r = ${R} mm − ${m} mm = ${R - m} mm, d = ${2 * (R - m)} mm`, wrong: [mistake(R - m, "Das ist der Radius. Gefragt ist der Durchmesser."), mistake(2 * R, "Denk an die Schokoladenschicht."), mistake(2 * R - m, "Die Schokolade liegt auf beiden Seiten.")] }; },
    () => { const R = randInt(rng, 6, 14), m = pick(rng, [1, 2, 3]); return { ctx: "sendemast", lab: { r: `${R} km`, m: `${m} km` }, um: true, intro: `Ein Sendemast steht so, dass er von ${listDe(orte)} jeweils ${R} km entfernt ist. Das Signal soll noch ${m} km über die Orte hinaus reichen.`, ask: "Welche Reichweite braucht der Sender?", label: "Reichweite: ", ans: R + m, unit: "km", expl: `${R} km + ${m} km = ${R + m} km`, wrong: [mistake(R - m, "Das Signal soll weiter reichen, nicht weniger weit."), mistake(2 * R + m, "Die Reichweite wird vom Mast aus gemessen, also mit dem Radius.")] }; },
    () => { const R = randInt(rng, 3, 8) + pick(rng, [0, 0.5]), m = 0.5; return { ctx: "sandkasten", lab: { r: `${fmt(R)} m`, m: `${fmt(m)} m`, name: "Sandkasten" }, um: false, intro: `In einer dreieckigen Rasenecke soll ein möglichst großer runder Sandkasten entstehen. Der größte Kreis, der hineinpasst, hat den Radius ${fmt(R)} m. Zu den Wegen am Rand sollen ${fmt(m)} m Abstand bleiben.`, ask: "Welchen Durchmesser hat der Sandkasten?", label: "d = ", ans: 2 * (R - m), unit: "m", expl: `r = ${fmt(R)} m − ${fmt(m)} m = ${fmt(R - m)} m, d = ${fmt(2 * (R - m))} m`, wrong: [mistake(R - m, "Das ist der Radius. Gefragt ist der Durchmesser."), mistake(2 * R, "Denk an den Abstand zu den Wegen.")] }; },
    () => { const R = pick(rng, [0.8, 1.2, 1.5, 1.8, 2.4]); return { ctx: "treffpunkt", um: true, intro: `${who} und zwei Freunde treffen sich an einem Punkt, der von ihren drei Häusern gleich weit entfernt ist, nämlich ${fmt(R)} km.`, ask: `Wie weit läuft ${who} hin und zurück?`, label: "Weg: ", ans: 2 * R, unit: "km", expl: `Hinweg = Umkreisradius = ${fmt(R)} km, hin und zurück ${fmt(2 * R)} km`, wrong: [mistake(R, "Das ist nur der Hinweg."), mistake(4 * R, "Das ist der doppelte Hin- und Rückweg. Gefragt ist der Weg hin und zurück zusammen.")] }; },
    () => { const R = randInt(rng, 3, 6), m = 0.5; return { ctx: "rasensprenger", lab: { r: `${R} m`, m: `${fmt(m)} m` }, um: true, intro: `Ein Rasensprenger steht in einem dreieckigen Beet ${R} m von jeder Ecke entfernt. Der Strahl soll ${fmt(m)} m über die Ecken hinaus reichen.`, ask: "Wie weit muss der Strahl reichen?", label: "Reichweite: ", ans: R + m, unit: "m", expl: `${R} m + ${fmt(m)} m = ${fmt(R + m)} m`, wrong: [mistake(R - m, "Der Strahl soll weiter reichen, nicht weniger weit."), mistake(2 * R + m, "Gemessen wird vom Sprenger aus, also mit dem Radius.")] }; },
    () => { const R = randInt(rng, 12, 20), m = pick(rng, [2, 3, 4]); return { ctx: "pool", lab: { r: `${fmt(R / 10)} m`, m: `${m * 10} cm`, name: "Pool" }, um: false, intro: `Auf einer dreieckigen Terrasse soll ein runder Pool stehen. Der größte Kreis, der auf die Terrasse passt, hat den Radius ${fmt(R / 10)} m. Ringsum sollen ${m * 10} cm frei bleiben.`, ask: "Welchen Durchmesser darf der Pool höchstens haben? Gib in cm an.", label: "d = ", ans: 2 * (R * 10 - m * 10), unit: "cm", expl: `r = ${R * 10} cm − ${m * 10} cm = ${(R - m) * 10} cm, d = ${2 * (R - m) * 10} cm`, wrong: [mistake((R - m) * 10, "Das ist der Radius. Gefragt ist der Durchmesser."), mistake(2 * R * 10, "Denk an den freien Rand."), mistake(2 * R * 10 - m * 10, "Der Rand liegt auf beiden Seiten des Pools.")] }; },
  ];
  const s = pick(rng, L3)();
  // Rand innen (Tischplatte, Füllung, Sandkasten, Pool) bzw. Reichweite über die Ecken hinaus (Sender, Sprenger); Treffpunkt ohne
  const extra = ["tisch", "riegel", "sandkasten", "pool"].includes(s.ctx) ? "minus" as const : ["sendemast", "rasensprenger"].includes(s.ctx) ? "plus" as const : undefined;
  const edge = extra === "plus" ? "darüber hinaus" : "Rand";
  const lab = (s as { lab?: { r: string; m: string } }).lab;
  const retry = extra === "minus" && s.ctx !== "pool" && lab
    ? (() => {
        const rv = Number(lab.r.split(" ")[0].replace(",", "."));
        const mv = Number(lab.m.split(" ")[0].replace(",", "."));
        const unit = lab.r.split(" ").slice(1).join(" ");
        return `Der Rand liegt auf beiden Seiten, also bleibt für den Radius ${lab.r} − ${lab.m} = ${fmt(rv - mv)} ${unit}. Verdopple diesen Radius für den Durchmesser.`;
      })()
    : undefined;
  return {
    intro: [text(s.intro), keyless(anwTriangle(s.ctx)), keyless(NOT_TO_SCALE)],
    steps: [
      workedStep(step("Welcher Kreis ist hier gemeint?", [singleM(rng, s.um ? "der Umkreis" : "der Inkreis", [{ text: s.um ? "der Inkreis" : "der Umkreis", message: s.um ? "Gleicher Abstand zu den Ecken: Umkreis." : "Gleicher Abstand zu den Seiten und größter Kreis innen: Inkreis." }])],
        "Geht es um die Ecken oder um die Seiten des Dreiecks?", s.um ? "Gleicher Abstand zu den Ecken: Umkreis." : "Größter Kreis im Dreieck, der die Seiten berührt: Inkreis."), [
        { title: "Kreis einordnen", text: s.um ? "Gleicher Abstand zu den Ecken: Umkreis." : "Größter Kreis innen, der die Seiten berührt: Inkreis.", calc: [], show: [anwCircle(s.um)] },
        { title: "Radius", text: s.um ? "Der Radius reicht vom Mittelpunkt bis zu einer Ecke." : "Der Radius reicht vom Mittelpunkt bis zu einer Seite.", calc: [] },
      ]),
      workedStep({
        ...step(s.ask, [text(s.label, num(s.ans, { unit: s.unit, decimal: true, mistakes: s.wrong }))],
          s.um ? "Der Radius reicht vom Mittelpunkt bis zu einer Ecke." : `Der größte Kreis hat den Radius ${(s as unknown as { lab: { r: string } }).lab.r}, der Rand ist ${(s as unknown as { lab: { m: string } }).lab.m} breit. Wie groß ist der Radius dann noch?`, s.expl),
        hintRetry: retry,
      }, [
        { title: "Ansatz", text: s.um ? "Der Radius reicht vom Mittelpunkt bis zu einer Ecke." : "Der Radius reicht vom Mittelpunkt bis zu einer Seite; der Rand kommt auf beiden Seiten weg.", calc: [], ...(extra ? { show: [anwCircle(s.um, extra, edge, (s as { lab?: { r: string; m: string; name?: string } }).lab)] } : {}) },
        { title: "Rechnung", text: "Mit dem Radius rechnen.", calc: [s.expl] },
      ]),
    ],
    context: "anwenden3: " + s.ctx,
  };
}

// ===========================================================================
// 5.4 Seitenhalbierende und Höhen
// ===========================================================================

type TriLine = "Seitenhalbierende" | "Höhe" | "Mittelsenkrechte" | "Winkelhalbierende";

/** besondere Linie im Dreieck tri durch die Ecke i (bzw. zur Seite gegenüber i) */
function triLine(kind: TriLine, tri: Pt[], i: number, label?: string, color: "coral" | "accent" = "coral"): FigureItem[] {
  const V = tri[i], P = tri[(i + 1) % 3], Q = tri[(i + 2) % 3];
  const Mpq = mid(P, Q);
  const extra = label ? { label, color } : { color };
  switch (kind) {
    case "Seitenhalbierende": return [seg(P, Mpq, { ticks: 1 }), seg(Mpq, Q, { ticks: 1 }), seg(V, Mpq, extra)];
    case "Höhe": { const F = foot(V, P, Q); return [seg(V, F, extra), rightMark(F, V, P)]; }
    case "Mittelsenkrechte": {
      const d = sub(Q, P), l = Math.hypot(d[0], d[1]);
      let n: Pt = [-d[1] / l, d[0] / l];
      if (dot(n, sub(V, Mpq)) < 0) n = mul(n, -1);
      const h = Math.abs(dot(sub(V, Mpq), n));
      return [seg(P, Mpq, { ticks: 1 }), seg(Mpq, Q, { ticks: 1 }), seg(add(Mpq, mul(n, -1.5)), add(Mpq, mul(n, h * 0.85)), extra), rightMark(Mpq, P, add(Mpq, n))];
    }
    case "Winkelhalbierende": {
      const hit = intersect(V, bisDir(V, P, Q), P, sub(Q, P));
      const D = hit ? hit.at : Mpq;
      return [seg(V, D, extra), arcMark(V, P, D, "ε", { r: 1.6 }), arcMark(V, D, Q, "ε", { r: 1.6 })];
    }
  }
}

/** spitzwinkliges, deutlich ungleichseitiges Dreieck */
function scaleneAcute(rng: Rng, base = 8): Pt[] {
  for (;;) {
    const a = randInt(rng, 48, 80), b = randInt(rng, 48, 80), c = 180 - a - b;
    if (c < 45 || c > 80 || Math.abs(a - b) < 9 || Math.abs(b - c) < 9 || Math.abs(a - c) < 9) continue;
    return triangleShape(rng, [a, b, c], base, 15);
  }
}

// dreieckslinien-erkennen ---------------------------------------------------------------------

const TRI_LINES: TriLine[] = ["Seitenhalbierende", "Höhe", "Mittelsenkrechte", "Winkelhalbierende"];
const SIDE_OF: Record<string, string> = { A: "a", B: "b", C: "c" };

function dreieckslinien(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const tri = scaleneAcute(rng, 9);
    const [i, j] = sample(rng, [0, 1, 2], 2);
    const [l1, l2] = shuffle(rng, ["d", "e"]);
    const items: FigureItem[] = [poly(tri), ...triLine("Seitenhalbierende", tri, i, l1), ...triLine("Höhe", tri, j, l2, "accent"), ...tri.map((p, k) => pt(p, ABC[k]))];
    const pairs = [{ left: `Linie ${l1}`, right: "Seitenhalbierende" }, { left: `Linie ${l2}`, right: "Höhe" }].sort((p, q) => p.left.localeCompare(q.left));
    return {
      steps: [step("Wie heißen die beiden Linien? Ordne zu.", [figure(items, { margin: 1.6 }), matchNode(rng, pairs, ["Winkelhalbierende"])],
        "Welche Linie trifft die Mitte einer Seite, welche steht senkrecht auf einer Seite?",
        `Linie ${l1} geht von ${ABC[i]} zur Mitte der Gegenseite: Seitenhalbierende. Linie ${l2} steht senkrecht auf der Gegenseite von ${ABC[j]}: Höhe.`)],
    };
  }
  if (level === 2) {
    const kinds = shuffle(rng, TRI_LINES);
    const groups: FigureItem[][] = kinds.map((kind, n) => {
      const tri = scaleneAcute(rng, 7);
      const i = randInt(rng, 0, 2);
      const lo = Math.max(...tri.map((p) => p[1]));
      const cx = (Math.min(...tri.map((p) => p[0])) + Math.max(...tri.map((p) => p[0]))) / 2;
      return [poly(tri), ...triLine(kind, tri, i), txt([cx, lo + 1.6], `Figur ${n + 1}`)];
    });
    const pairs = kinds.map((kind, n) => ({ left: `Figur ${n + 1}`, right: kind }));
    return {
      steps: [step("Welche besondere Linie ist jeweils farbig eingezeichnet? Ordne zu.", [figure(arrange(groups, 2, 2), { margin: 1.2 }), matchNode(rng, pairs)],
        "Geht die Linie durch eine Ecke oder durch eine Seitenmitte? Steht sie senkrecht auf der Seite?",
        "Seitenhalbierende: Ecke → Mitte der Gegenseite · Höhe: Ecke, senkrecht zur Gegenseite · Mittelsenkrechte: senkrecht durch die Seitenmitte · Winkelhalbierende: teilt den Winkel. " + pairs.map((p) => `${p.left}: ${p.right}`).join(" · "))],
    };
  }
  // Stufe 3: gleichschenklig/gleichseitig – Linien durch die Spitze fallen zusammen, andere nicht
  const equi = rng() < 0.3;
  const legVariant = !equi && rng() < 0.35;
  const apex = randInt(rng, 0, 2);
  const top = equi ? 60 : legVariant ? randInt(rng, 36, 80) : pick(rng, [randInt(rng, 30, 50), randInt(rng, 70, 110)]);
  const baseAng = (180 - top) / 2;
  const angles = [0, 0, 0] as [number, number, number];
  angles[apex] = top; angles[(apex + 1) % 3] = baseAng; angles[(apex + 2) % 3] = baseAng;
  const tri = triangleShape(rng, angles, 8, 180);
  const A = ABC[apex], B1 = ABC[(apex + 1) % 3], B2 = ABC[(apex + 2) % 3];
  const items: FigureItem[] = [poly(tri)];
  if (!equi) items.push(seg(tri[apex], tri[(apex + 1) % 3], { ticks: 2 }), seg(tri[apex], tri[(apex + 2) % 3], { ticks: 2 }));
  const MARK_WORD: Record<TriLine, string> = { Seitenhalbierende: "geht zur Mitte der Seite", Höhe: "steht senkrecht auf der Seite", Mittelsenkrechte: "steht senkrecht in der Mitte der Seite", Winkelhalbierende: "halbiert den Winkel" };
  let correct: string[], wrong: string[], expl: string;
  if (legVariant) {
    const i1 = (apex + 1) % 3;
    items.push(...triLine("Höhe", tri, i1, "s"));
    const leg = SIDE_OF[B1];
    correct = [`Höhe auf ${leg}`];
    wrong = shuffle(rng, [`Seitenhalbierende von ${leg}`, `Mittelsenkrechte von ${leg}`, `Winkelhalbierende von ${GREEK_OF[B1]}`, `Höhe auf ${SIDE_OF[A]}`]).slice(0, 3);
    expl = `s geht von ${B1} aus und steht senkrecht auf der Seite ${leg}: Höhe auf ${leg}. Sie trifft ${leg} nicht in der Mitte und halbiert den Winkel bei ${B1} nicht, denn s ist keine Symmetrieachse.`;
  } else {
    const mark = pick(rng, TRI_LINES);
    if (mark === "Mittelsenkrechte") {
      // Mittelsenkrechte bis über die Spitze hinaus zeichnen
      const V = tri[apex], P = tri[(apex + 1) % 3], Q = tri[(apex + 2) % 3], Mpq = mid(P, Q);
      const d = sub(V, Mpq), l = Math.hypot(d[0], d[1]);
      const n: Pt = [d[0] / l, d[1] / l];
      items.push(seg(P, Mpq, { ticks: 1 }), seg(Mpq, Q, { ticks: 1 }), seg(add(Mpq, mul(n, -1.5)), add(V, mul(n, 1.5)), { label: "s", color: "coral" }), rightMark(Mpq, P, V));
    } else items.push(...triLine(mark, tri, apex, "s"));
    const side = SIDE_OF[A];
    correct = [`Seitenhalbierende von ${side}`, `Höhe auf ${side}`, `Mittelsenkrechte von ${side}`, `Winkelhalbierende von ${GREEK_OF[A]}`];
    wrong = sample(rng, [`Höhe auf ${SIDE_OF[B1]}`, `Seitenhalbierende von ${SIDE_OF[B2]}`, `Winkelhalbierende von ${GREEK_OF[B1]}`, `Mittelsenkrechte von ${SIDE_OF[B2]}`], 2);
    const markPhrase = mark === "Winkelhalbierende" ? `halbiert den Winkel ${GREEK_OF[A]}` : `${MARK_WORD[mark]} ${side}`;
    expl = `s ${markPhrase} und geht durch die Spitze ${A}. Damit ist s eine Symmetrieachse des Dreiecks und zugleich ${listDe(correct)}.`;
  }
  items.push(...tri.map((p, k) => pt(p, ABC[k])));
  const options = shuffle(rng, [...correct, ...wrong]);
  return {
    intro: [text(equi ? "Das Dreieck ist gleichseitig." : `Das Dreieck ist gleichschenklig mit der Spitze ${A}.`)],
    steps: [step("Welche Namen passen zur Linie s? Wähle alle aus.", [figure(items, { margin: 1.6 }), { t: "choice", options, answer: correct.map((c) => options.indexOf(c)).sort((x, y) => x - y), multiple: true }],
      "Prüfe die Linie s Schritt für Schritt: Ecke, Seitenmitte, rechter Winkel. Welche Namen passen dazu?",
      expl)],
  };
}

// schwerpunkt-koordinaten -----------------------------------------------------------------------

function schwerpunkt(level: Level, rng: Rng): Draft {
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 12 };
  const even = () => 2 * randInt(rng, -3, 3);
  for (let attempt = 0; attempt < 3000; attempt++) {
    let P: Pt[];
    if (level === 3) {
      const S0: Pt = [randInt(rng, 2, 10), randInt(rng, 2, 10)];
      const A0: Pt = [randInt(rng, 0, 12), randInt(rng, 0, 12)];
      const B0 = add(A0, [even(), even()]);
      P = [A0, B0, sub(mul(S0, 3), add(A0, B0))];
    } else if (level === 2) {
      const S0: Pt = [randInt(rng, 2, 10), randInt(rng, 2, 10)];
      const u: Pt = [even(), even()], v: Pt = [even(), even()];
      P = [add(S0, u), add(S0, v), sub(S0, add(u, v))];
    } else {
      const A0: Pt = [randInt(rng, 0, 12), randInt(rng, 0, 12)];
      P = [A0, add(A0, [even(), even()]), add(A0, [even(), even()])];
    }
    if (!P.every((p) => inBox(p, box))) continue;
    const area = Math.abs(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    if (area < 30) continue;
    const ang = P.map((p, i) => angleAt(p, P[(i + 1) % 3], P[(i + 2) % 3]));
    if (Math.min(...ang) < 25) continue;
    const S: Pt = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    const mids = [mid(P[1], P[2]), mid(P[2], P[0]), mid(P[0], P[1])];
    const [A, B, C] = P;
    const pts = [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }];
    if (level === 1) {
      if (!mids.every((m) => isInt(m[0]) && isInt(m[1]))) continue;
      return {
        steps: [workedStep(step("Setze die Seitenmitten: D auf BC, E auf CA und F auf AB.",
          [coordNode(box, { polygons: [{ points: P }], points: pts, place: [
            gp("D", mids[0], [], { mistakes: [{ at: B, message: "B ist eine Ecke. Die Mitte liegt genau zwischen B und C." }] }),
            gp("E", mids[1], [], { mistakes: [{ at: C, message: "C ist eine Ecke. Die Mitte liegt genau zwischen C und A." }] }),
            gp("F", mids[2], [], { mistakes: [{ at: A, message: "A ist eine Ecke. Die Mitte liegt genau zwischen A und B." }] }),
          ] })],
          "Zähle, wie viele Kästchen es von einer Ecke zur anderen nach rechts und nach oben sind, und halbiere.",
          `${nm("D", mids[0])}, ${nm("E", mids[1])}, ${nm("F", mids[2])}`), [
            { title: "Seitenmitten finden", text: "Zähle von einer Ecke zur anderen und halbiere jede Richtung.", calc: [`D = Mitte von BC = ${co(mids[0])}`, `E = Mitte von CA = ${co(mids[1])}`, `F = Mitte von AB = ${co(mids[2])}`] },
            { title: "Seitenmitten setzen", text: "Die Seitenmitte liegt genau zwischen den beiden Ecken der Seite.", calc: [] },
          ])],
      };
    }
    if (!isInt(S[0]) || !isInt(S[1])) continue;
    if (level === 2) {
      if (!mids.every((m) => isInt(m[0]) && isInt(m[1]))) continue;
      return {
        steps: [workedStep(step("Setze den Schwerpunkt S des Dreiecks ABC.",
          [coordNode(box, { polygons: [{ points: P }], points: pts, place: [gp("S", S, [], { mistakes: [
            ...(dist(mids[0], S) > 0.5 ? [{ at: mids[0], message: "Das ist die Mitte einer Seite, nicht der Schwerpunkt." }] : []),
            ...(dist(A, S) > 0.5 ? [{ at: A, message: "A ist eine Ecke. S liegt im Innern auf den Seitenhalbierenden." }] : []),
          ] })] })],
          "Der Schwerpunkt ist der Schnittpunkt der Seitenhalbierenden. Bestimme zuerst zwei Seitenmitten.",
          `Seitenmitten: ${co(mids[0])} auf BC, ${co(mids[1])} auf CA. Die Seitenhalbierenden schneiden sich in ${nm("S", S)}. S teilt jede Seitenhalbierende im Verhältnis 2 : 1.`), [
            { title: "Seitenmitten bestimmen", text: "Bestimme zwei Seitenmitten.", calc: [`Mitte von BC: ${co(mids[0])}`, `Mitte von CA: ${co(mids[1])}`] },
            { title: "Seitenhalbierende zeichnen", text: "Verbinde jede Ecke mit der Mitte der Gegenseite.", calc: [`S = ${co(rp(S))}`] },
            { title: "Verhältnis prüfen", text: "Der Schwerpunkt teilt jede Seitenhalbierende im Verhältnis 2 : 1.", calc: [] },
          ])],
      };
    }
    const F = mids[2];
    if (!isInt(F[0]) || !isInt(F[1])) continue;
    return {
      steps: [workedStep(step("A und B sind Ecken des Dreiecks ABC, S ist sein Schwerpunkt. Setze die Ecke C.",
        [coordNode(box, { lines: [{ points: [A, B] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: S, label: "S" }], place: [gp("C", C, [], { mistakes: [
          { at: F, message: "F ist die Mitte von AB, nicht die Ecke C." },
          { at: sub(mul(S, 2), F), message: "Dann wäre S die Mitte von FC, nicht der Schwerpunkt." },
        ] })] })],
        "Die Seitenhalbierende von C läuft durch die Mitte F von AB und durch S. Wie oft passt die Strecke FS von S aus in Richtung C?",
        `F${co(F)} ist die Mitte von AB. Von F nach S geht es ${moveWords(sub(S, F))}. C liegt doppelt so weit hinter S: ${nm("C", C)}.`), [
          { title: "Mitte F von AB", text: "Bestimme die Mitte F der Strecke AB.", calc: [`F = ${co(F)}`] },
          { title: "Von F über S", text: "Die Seitenhalbierende von C geht durch F und S. Von C bis S ist sie doppelt so lang wie von S bis F.", calc: [`von F nach S: ${moveWords(sub(S, F))}`] },
          { title: "C bestimmen", text: "Gehe von S aus noch einmal so weit in dieselbe Richtung.", calc: [`C = ${co(rp(C))}`] },
        ])],
    };
  }
  throw new Error("schwerpunkt-koordinaten");
}

// hoehe-fusspunkt -------------------------------------------------------------------------------

function hoeheFusspunkt(level: Level, rng: Rng): Draft {
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 10 };
  if (level === 1) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const y0 = randInt(rng, 0, 10);
      const x1 = randInt(rng, 0, 6), x2 = randInt(rng, x1 + 5, 12);
      const cx = randInt(rng, x1 + 1, x2 - 1);
      const cy = randInt(rng, 0, 10);
      if (Math.abs(cy - y0) < 3 || cx * 2 === x1 + x2) continue;
      const [A, B]: Pt[] = rng() < 0.5 ? [[x1, y0], [x2, y0]] : [[x2, y0], [x1, y0]];
      const C: Pt = [cx, cy];
      const F: Pt = [cx, y0];
      const h = Math.abs(cy - y0);
      const node = (place: GridPointGap[], extraPts: { at: Pt; label: string }[] = []) => coordNode(box, { polygons: [{ points: [A, B, C] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, ...extraPts], ...(place.length ? { place } : {}) });
      return {
        steps: [
          workedStep(step("Setze den Fußpunkt F der Höhe von C auf die Seite AB.", [node([gp("F", F, [], { mistakes: [
            { at: mid(A, B), message: "Das ist die Mitte von AB, nicht der Höhenfußpunkt." },
            { at: C, message: "C liegt über AB. Der Fußpunkt liegt auf AB." },
          ] })])],
            "Die Höhe steht senkrecht auf AB. AB verläuft waagerecht, wie verläuft dann die Höhe?",
            `Die Höhe ist senkrecht und geht durch C. Sie trifft AB in ${nm("F", F)}.`), [
            { title: "Höhe einzeichnen", text: "Die Höhe von C steht senkrecht auf AB. AB ist waagerecht, also verläuft die Höhe senkrecht durch C.", calc: [`C hat die x-Koordinate ${C[0]}`] },
            { title: "Fußpunkt setzen", text: "Der Fußpunkt liegt auf AB genau unter C.", calc: [`F = ${co(F)}`] },
          ]),
          workedStep(step("Wie lang ist die Höhe CF?", [node([], [{ at: F, label: "F" }]), text("h = ", num(h, { mistakes: [mistake(cy, "Das ist die y-Koordinate von C. Zähle von F bis C."), mistake(dist(A, C) === Math.round(dist(A, C)) ? dist(A, C) : -1, "Das ist AC, nicht die Höhe.")] }), " Einheiten")],
            "Zähle die Kästchen von F senkrecht bis C.", `Von F bis C sind es ${h} Kästchen: h = ${h}.`), [
            { title: "Höhe ablesen", text: "Zähle die Kästchen von F senkrecht bis C.", calc: [`h = ${h}`] },
            { title: "Ergebnis notieren", text: "Die Höhe ist der senkrechte Abstand von C zur Seite AB.", calc: [`h = ${h}`] },
          ]),
        ],
      };
    }
    throw new Error("hoehe-fusspunkt L1");
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const vertical = rng() < 0.4;
      const len = randInt(rng, 3, 6);
      const out = randInt(rng, 2, 4);
      const hgt = randInt(rng, 3, 7) * (rng() < 0.5 ? 1 : -1);
      const s0 = randInt(rng, 0, 12), t0 = randInt(rng, 0, 10);
      // Seite XY auf einer achsenparallelen Geraden, Z außerhalb über der Verlängerung
      const dir = rng() < 0.5 ? 1 : -1;
      let X: Pt, Y: Pt, Z: Pt, F: Pt;
      if (!vertical) { X = [s0, t0]; Y = [s0 + dir * len, t0]; F = [s0 + dir * (len + out), t0]; Z = [F[0], t0 + hgt]; }
      else { X = [s0, t0]; Y = [s0, t0 + dir * len]; F = [s0, t0 + dir * (len + out)]; Z = [s0 + hgt, F[1]]; }
      if (![X, Y, Z, F].every((p) => inBox(p, box))) continue;
      const names = shuffle(rng, ABC);
      const [nX, nY, nZ] = names;
      const P = [X, Y, Z];
      return {
        steps: [workedStep(step(`Setze den Fußpunkt F der Höhe von ${nZ} auf die Gerade ${[nX, nY].sort().join("")}.`,
          [coordNode(box, { polygons: [{ points: P }], lines: [{ points: clipLine(X, prim(sub(Y, X)), box), dashed: true, color: "muted" }], points: P.map((p, i) => ({ at: p, label: names[i] })), place: [gp("F", F, [], { mistakes: [
            { at: Y, message: "Y ist eine Ecke. Die Höhe trifft die Verlängerung der Seite außerhalb." },
            { at: mid(X, Y), message: "Das ist die Mitte der Seite. Der Fußpunkt liegt außerhalb auf der Verlängerung." },
          ] })] })],
          `Das Dreieck ist stumpfwinklig. Verlängere die Gerade ${[nX, nY].sort().join("")} und fälle das Lot von ${nZ}.`,
          `Die Höhe von ${nZ} steht senkrecht auf ${[nX, nY].sort().join("")} und trifft die Verlängerung in ${nm("F", F)}. F liegt außerhalb des Dreiecks.`), [
            { title: "Verlängerung nutzen", text: "Das Dreieck ist stumpfwinklig. Die Höhe von Z trifft die Verlängerung der Seite.", calc: [] },
            { title: "Fußpunkt setzen", text: "Die Höhe steht senkrecht auf der Geraden und geht durch Z.", calc: [`F = ${co(rp(F))}`] },
          ])],
      };
    }
    throw new Error("hoehe-fusspunkt L2");
  }
  for (let attempt = 0; attempt < 5000; attempt++) {
    const y0 = randInt(rng, 0, 10);
    const x1 = randInt(rng, 0, 8), x2 = randInt(rng, x1 + 4, 12);
    const C: Pt = [randInt(rng, 0, 12), randInt(rng, 0, 10)];
    if (Math.abs(C[1] - y0) < 3) continue;
    let [A, B]: Pt[] = [[x1, y0], [x2, y0]];
    if (C[0] === x1 || C[0] === x2) continue;
    // Höhe von C: x = C[0]; Höhe von A: senkrecht zu BC
    const bc = sub(C, B);
    if (bc[1] === 0) continue;
    const yH = A[1] - (bc[0] * (C[0] - A[0])) / bc[1];
    if (!isInt(yH)) continue;
    const H: Pt = [C[0], Math.round(yH)];
    if (!inBox(H, box) || same(H, C) || same(H, A) || same(H, B)) continue;
    const ang = [A, B, C].map((p, i, arr) => angleAt(p, arr[(i + 1) % 3], arr[(i + 2) % 3]));
    if (Math.min(...ang) < 20 || ang.some((a) => Math.abs(a - 90) < 3)) continue;
    if (dist(H, C) < 1.5 && dist(H, [C[0], y0]) < 1.5) continue;
    if (rng() < 0.5) [A, B] = [B, A];
    const P = [A, B, C];
    const outside = Math.max(...ang) > 90;
    const hMistakes: NonNullable<GridPointGap["mistakes"]> = [];
    const footC: Pt = [C[0], y0];
    if (!same(footC, H) && dist(footC, H) > 0.5) hMistakes.push({ at: footC, message: "Das ist der Höhenfußpunkt von C. Der Höhenschnittpunkt liegt auf der Höhe von C." });
    const cen = centroid3(P);
    if (isInt(cen[0]) && isInt(cen[1]) && !same(cen, H) && !same(cen, footC) && dist(cen, H) > 0.5) hMistakes.push({ at: cen, message: "Das ist der Schwerpunkt, nicht der Höhenschnittpunkt." });
    const mAB = mid(A, B);
    if (isInt(mAB[0]) && isInt(mAB[1]) && !same(mAB, H) && !same(mAB, footC) && !same(mAB, cen) && dist(mAB, H) > 0.5) hMistakes.push({ at: mAB, message: "Das ist die Mitte von AB, nicht der Höhenschnittpunkt." });
    return {
      steps: [workedStep({
        ...step("Setze den Höhenschnittpunkt H des Dreiecks ABC.",
          [coordNode(box, { polygons: [{ points: P }], points: P.map((p, i) => ({ at: p, label: ABC[i] })), place: [gp("H", H, [], hMistakes.length ? { mistakes: hMistakes } : {})] })],
          "Die Höhe von C auf AB ist leicht zu finden, weil AB waagerecht ist. Suche dann eine zweite Höhe.",
          `Die Höhe von C ist senkrecht durch C. Die Höhe von A steht senkrecht auf BC. Beide schneiden sich in ${nm("H", H)}${outside ? " – außerhalb, denn das Dreieck ist stumpfwinklig" : ""}.`),
        hintRetry: `Der Fußpunkt der Höhe von C auf AB ist ${co(footC)}, denn AB verläuft waagerecht. Suche danach eine zweite Höhe.`,
      }, [
          { title: "Höhe von C", text: "Die Höhe von C steht senkrecht auf AB.", calc: [`Höhe durch C: x = ${C[0]}`] },
          { title: "Höhe von A", text: "Die Höhe von A steht senkrecht auf BC.", calc: [] },
          { title: "Schnittpunkt", text: `Beide Höhen schneiden sich im Höhenschnittpunkt${outside ? "; das Dreieck ist stumpfwinklig, er liegt außerhalb" : ""}.`, calc: [`H = ${co(rp(H))}`] },
        ])],
    };
  }
  throw new Error("hoehe-fusspunkt L3");
}

// ===========================================================================
// 5.5 Satz des Thales
// ===========================================================================

/** Halbkreis über AB (Radius 5) mit C auf dem Kreis; alphaDraw = gezeichneter Winkel bei A */
function thalesItems(alphaDraw: number, labels: { a?: string; b?: string; c?: string }, extra: (A: Pt, B: Pt, C: Pt, M: Pt) => FigureItem[] = () => []): FigureItem[] {
  const M: Pt = [0, 0], R = 5;
  const A: Pt = [-R, 0], B: Pt = [R, 0], C = polar(M, R, 2 * alphaDraw);
  const items: FigureItem[] = [arc(M, R, 0, 180, { dashed: true, color: "muted" }), poly([A, B, C])];
  if (labels.a) items.push(arcMark(A, B, C, labels.a, { r: 1.6 }));
  if (labels.b) items.push(arcMark(B, C, A, labels.b, { r: 1.6 }));
  if (labels.c) items.push(arcMark(C, A, B, labels.c, { r: 1.2 }));
  items.push(...extra(A, B, C, M), pt(A, "A"), pt(B, "B"), pt(C, "C"));
  return items;
}

// thales-winkel ------------------------------------------------------------------------

/** Gezeichneter Winkel bei A in der Skizze: nicht maßstäblich, aber C weder nahe an A noch nahe an B (Beschriftungen bleiben lesbar); Seite von 45° bleibt erhalten */
const thalesDraw = (v: number): number => (v < 45 ? Math.max(26, Math.min(43, v)) : Math.max(47, Math.min(64, v)));

function thalesWinkel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let a = 0;
    do a = randInt(rng, 15, 75); while (Math.abs(a - 45) < 4);
    const giveA = rng() < 0.5;
    const [gName, qName] = giveA ? ["α", "β"] : ["β", "α"];
    const drawnA = jitter(rng, giveA ? a : 90 - a, 12, 78);
    const items = thalesItems(drawnA, { a: "α", b: "β", c: "γ" });
    return {
      intro: [text(`C liegt auf dem Halbkreis über AB. Es ist ${gName} = ${a}°.`)],
      steps: [step(`Berechne γ und ${qName}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE,
        text("γ = ", angGap(90, [mistake(180 - a, "C liegt auf dem Halbkreis über AB. Was sagt der Satz des Thales über γ?"), mistake(180, "γ ist ein Innenwinkel des Dreiecks.")]),
          `   ${qName} = `, angGap(90 - a, [mistake(180 - a, "Du hast γ nicht abgezogen."), mistake(90 + a, "Du hast addiert statt subtrahiert.")]))],
        `C liegt auf dem Kreis über AB, und ${gName} = ${a}°. Wie groß ist der Winkel γ nach dem Satz des Thales?`, `Nach dem Satz des Thales ist γ = 90°. ${qName} = 180° − 90° − ${a}° = ${90 - a}°`)],
    };
  }
  if (level === 2) {
    const ratio = rng() < 0.5;
    const swap = rng() < 0.5;
    const [big, small] = swap ? ["β", "α"] : ["α", "β"];
    let s = 0, b = 0, rel = "", expl = "", retry = "", wrongS: Mistake[] = [];
    if (ratio) {
      const k = pick(rng, [2, 3, 4]);
      s = 90 / (k + 1); b = k * s;
      rel = `${big} ist ${k === 2 ? "doppelt" : k === 3 ? "dreimal" : `${k}-mal`} so groß wie ${small}.`;
      expl = `${small} + ${k} · ${small} = 90°, also ${k + 1} · ${small} = 90° und ${small} = ${fmt(s)}°, ${big} = ${fmt(b)}°.`;
      retry = `${small} und ${big} sind zusammen 90°. ${big} ist ${k === 2 ? "doppelt" : k === 3 ? "dreimal" : `${k}-mal`} so groß wie ${small}, das sind ${k + 1} gleiche Teile, rechne 90° : ${k + 1}.`;
      wrongS = [mistake(180 / (k + 1), "α und β ergeben zusammen nur 90°, denn γ = 90°."), mistake(90 / k, `Es sind ${k + 1} gleiche Teile: ${small} und ${k} · ${small}.`)];
    } else {
      const d = 2 * randInt(rng, 5, 35);
      s = (90 - d) / 2; b = s + d;
      rel = `${big} ist um ${d}° größer als ${small}.`;
      expl = `${small} + ${small} + ${d}° = 90°, also 2 · ${small} = ${90 - d}° und ${small} = ${fmt(s)}°, ${big} = ${fmt(b)}°.`;
      retry = `${small} und ${big} sind zusammen 90°. ${big} ist um ${d}° größer, also bleiben für 2 · ${small} ${90 - d}°.`;
      wrongS = [mistake((180 - d) / 2, "α und β ergeben zusammen nur 90°, denn γ = 90°."), mistake(90 - d, `Das ist 2 · ${small}. Halbiere noch.`)];
    }
    const alpha = swap ? s : b;
    const drawnA = thalesDraw(jitter(rng, Math.round(alpha), 8, 82));
    const vals: Record<string, number> = { α: alpha, β: 90 - alpha };
    return {
      intro: [text(`C liegt auf dem Halbkreis über AB. ${rel}`)],
      steps: [{
        ...step("Berechne α und β.", [figure(thalesItems(drawnA, { a: "α", b: "β", c: "γ" }), { margin: 1.6 }), NOT_TO_SCALE,
          text("α = ", { ...angGap(vals["α"], small === "α" ? wrongS : []), decimal: true }, "   β = ", { ...angGap(vals["β"], small === "β" ? wrongS : []), decimal: true })],
        "Nach Thales ist γ = 90°. Wie teilst du die restlichen 90° nach der Angabe auf?", `γ = 90°, also α + β = 90°. ${expl}`),
        hintRetry: retry,
      }],
    };
  }
  // Stufe 3: Radius MC teilt das Dreieck in zwei gleichschenklige Dreiecke
  const byCenter = rng() < 0.5;
  if (byCenter) {
    let mu = 0;
    do mu = 2 * randInt(rng, 20, 70); while (Math.abs(mu - 90) < 8);
    const alpha = (180 - mu) / 2, beta = mu / 2;
    const items = thalesItems(thalesDraw(jitter(rng, alpha, 12, 78)), {}, (A, B, C, M) => [seg(M, C, { ticks: 1 }), seg(A, M, { ticks: 1 }), seg(M, B, { ticks: 1 }),
      arcMark(M, C, A, "μ", { r: 1.1 }), arcMark(M, B, C, "ν", { r: 1.7, color: "coral" }), arcMark(C, A, M, "ε", { r: 1.4 }), arcMark(C, M, B, "δ", { r: 2.1, color: "coral" }), pt(M, "M")]);
    return {
      intro: [text(`C liegt auf dem Kreis mit dem Mittelpunkt M und dem Durchmesser AB. Es ist μ = ${mu}°.`)],
      steps: [step("Berechne ν, ε und δ.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE,
        text("ν = ", angGap(180 - mu, [mistake(mu, "ν und μ sind Nebenwinkel."), mistake(360 - mu, "ν und μ ergeben zusammen 180°.")]),
          "   ε = ", angGap(alpha, [mistake(180 - mu, "Im Dreieck AMC ist MA = MC. Die Basiswinkel bei A und C sind gleich groß."), mistake(mu / 2, "Das wäre der Winkel im anderen Teildreieck.")]),
          "   δ = ", angGap(beta, [mistake(alpha, "δ gehört zum Dreieck MBC, nicht zu AMC."), mistake(mu, "Im Dreieck MBC ist MB = MC. δ ist ein Basiswinkel, nicht der Winkel an der Spitze.")]))],
      "MA, MB und MC sind Radien, also gleich lang. Die Teildreiecke AMC und MBC sind gleichschenklig.",
      `ν = 180° − ${mu}° = ${180 - mu}°. Im Dreieck AMC: ε = (180° − ${mu}°) : 2 = ${alpha}°. Im Dreieck MBC: δ = (180° − ${180 - mu}°) : 2 = ${beta}°. Probe: ε + δ = 90°.`)],
    };
  }
  let x = 0;
  do x = randInt(rng, 20, 70); while (Math.abs(x - 45) < 4);
  const items = thalesItems(thalesDraw(jitter(rng, x, 12, 78)), {}, (A, B, C, M) => [seg(M, C, { ticks: 1 }), seg(A, M, { ticks: 1 }), seg(M, B, { ticks: 1 }),
    arcMark(C, A, M, `${x}°`, { r: 1.5 }), arcMark(M, C, A, "μ", { r: 1.2 }), arcMark(B, C, A, "β", { r: 1.6 }), pt(M, "M")]);
  return {
    intro: [text(`C liegt auf dem Kreis mit dem Mittelpunkt M und dem Durchmesser AB. Es ist ∢ACM = ${x}°.`)],
    steps: [{
      ...step("Berechne μ und β.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE,
        text("μ = ", angGap(180 - 2 * x, [mistake(180 - x, "Im Dreieck AMC ist MA = MC. Auch der Winkel bei A ist so groß wie ∢ACM."), mistake(90 - x, "μ ist ein Winkel im Dreieck AMC, nicht im Dreieck MBC.")]),
          "   β = ", angGap(90 - x, [mistake(x, "Das ist α. Nach Thales ist γ = 90°."), mistake(180 - 2 * x, "Das ist μ.")]))],
      "MA = MC: Das Dreieck AMC ist gleichschenklig. Außerdem ist γ = 90°.",
      `Im Dreieck AMC ist α = ∢ACM = ${x}°, also μ = 180° − 2 · ${x}° = ${180 - 2 * x}°. Mit γ = 90° folgt β = 90° − ${x}° = ${90 - x}°.`),
      hintRetry: `Im Dreieck AMC sind die Winkel bei A und C gleich groß, also beide ${x}°. Zusammen ergeben sie das Doppelte, der Rest gehört zu μ.`,
    }],
  };
}

// thales-erkennen ------------------------------------------------------------------------

function thalesErkennen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const a = randInt(rng, 15, 75);
    const pool = [
      { text: "Liegt C auf dem Kreis mit dem Durchmesser AB, dann ist α + β = 90°.", ok: true },
      { text: "Alle Dreiecke ABC mit C auf dem Thaleskreis über AB haben den gleichen Flächeninhalt.", ok: false },
      { text: "Peggy sagt: „Liegt C außerhalb des Thaleskreises, ist der Winkel bei C stumpf.“", ok: false },
      { text: "Liegt C innerhalb des Thaleskreises über AB, dann ist der Winkel bei C stumpf.", ok: true },
      { text: "Der Mittelpunkt des Thaleskreises ist die Mitte der Hypotenuse.", ok: true },
      { text: "Unter allen Dreiecken ABC mit C auf dem Thaleskreis über AB hat das Dreieck mit C genau über M den größten Flächeninhalt.", ok: true },
      { text: "Hat ein Dreieck ABC bei C einen rechten Winkel, dann liegt C auf dem Kreis mit dem Durchmesser AB.", ok: true },
      { text: "Liegt C auf dem Thaleskreis über AB, dann sind die Seiten AC und BC gleich lang.", ok: false },
      { text: `Liegt C auf dem Thaleskreis über AB und ist α = ${a}°, dann ist β = ${90 - a}°.`, ok: true },
      { text: `Liegt C auf dem Thaleskreis über AB und ist α = ${a}°, dann ist β = ${180 - a}°.`, ok: false },
      { text: "Auf dem Thaleskreis über AB gibt es genau zwei Punkte C mit einem rechten Winkel bei C.", ok: false },
    ];
    let rows: { text: string; ok: boolean }[] = [];
    for (let i = 0; i < 60; i++) {
      rows = sample(rng, pool, 4);
      const n = rows.filter((r) => r.ok).length;
      if (n >= 1 && n <= 3 && rows.filter((r) => r.text.includes(`α = ${a}°`)).length <= 1) break;
    }
    return {
      steps: [step("Stimmt die Aussage? Entscheide für jede Zeile.", [truthTable(rows)],
        "Skizziere den Thaleskreis über AB und mehrere Punkte C: auf dem Kreis, innen und außen.",
        "C auf dem Kreis: rechter Winkel bei C, α + β = 90°. C innen: stumpf. C außen: spitz."
          + (rows.some((r) => r.text.includes("Flächeninhalt")) ? " Auf dem Thaleskreis ist die Höhe über AB am größten, wenn C genau über M liegt; die Flächeninhalte sind verschieden." : "") + " " + rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" · ") + ".")],
    };
  }
  const M: Pt = [0, 0], R = 5;
  const A: Pt = [-R, 0], B: Pt = [R, 0];
  for (let attempt = 0; attempt < 300; attempt++) {
    const kinds = level === 1 ? shuffle(rng, [0, 0, 1, 2, randInt(rng, 0, 2)]) : shuffle(rng, [0, 1, 2]).map((k, i) => (i === 2 && rng() < 0.3 ? randInt(rng, 0, 2) : k));
    const pts: Pt[] = [];
    for (const k of kinds) {
      const th = randInt(rng, 25, 155) * (level === 1 && rng() < 0.3 ? -1 : 1);
      const rr = k === 0 ? R : k === 1 ? R * randInt(rng, 35, 72) / 100 : R * randInt(rng, 128, 150) / 100;
      pts.push(polar(M, rr, th));
    }
    if (!pts.every((p, i) => [A, B, ...pts.slice(0, i)].every((q) => dist(p, q) >= 2.2))) continue;
    if (pts.some((p) => Math.abs(p[1]) < 1.2)) continue;
    if (level === 2 && new Set(kinds).size < 2) continue;
    const labels = level === 1 ? ["P", "Q", "R", "S", "T"] : ["P", "Q", "R"];
    const items: FigureItem[] = [circle(M, R, { dashed: true }), seg(A, B), pt(M, "M"), pt(A, "A"), pt(B, "B"), ...pts.map((p, i) => pt(p, labels[i]))];
    if (level === 1) {
      const correct = labels.filter((_, i) => kinds[i] === 0);
      if (!correct.length) continue;
      return {
        intro: [text("Der gestrichelte Kreis hat den Durchmesser AB.")],
        steps: [step("Für welche Punkte X hat das Dreieck ABX bei X einen rechten Winkel? Wähle alle aus.", [figure(items, { margin: 1.4 }), pointChoice(labels, correct)],
          "Satz des Thales: Welche Punkte liegen genau auf dem Kreis?", `Genau die Punkte auf dem Kreis mit dem Durchmesser AB: ${listDe(correct)}.`)],
      };
    }
    const ART = ["recht", "spitz", "stumpf"];
    const artOf = (k: number) => (k === 0 ? 0 : k === 1 ? 2 : 1);
    const selArt = (k: number) => selM(["spitz", "recht", "stumpf"], [1, 0, 2][artOf(k)], {
      0: "Spitz ist der Winkel nur, wenn der Punkt außerhalb des Kreises liegt.",
      1: "Ein rechter Winkel entsteht nur auf dem Thaleskreis.",
      2: "Stumpf ist der Winkel nur, wenn der Punkt innerhalb des Kreises liegt.",
    });
    const rows: Inline[][][] = labels.map((l, i) => [[`Dreieck AB${l}`], [selArt(kinds[i])]]);
    return {
      intro: [text("Der gestrichelte Kreis hat den Durchmesser AB.")],
      steps: [step("Ist der Winkel beim dritten Eckpunkt spitz, recht oder stumpf?", [figure(items, { margin: 1.4 }), { t: "table", head: [["Dreieck"], ["Winkel bei P, Q bzw. R"]], rows }],
        "Liegt der Punkt auf dem Kreis, innerhalb oder außerhalb?",
        "Auf dem Kreis: rechter Winkel · innerhalb: stumpfer Winkel · außerhalb: spitzer Winkel. " + labels.map((l, i) => `${l}: ${ART[artOf(kinds[i])]}`).join(", ") + ".")],
    };
  }
  throw new Error("thales-erkennen");
}

// thales-koordinaten ----------------------------------------------------------------------

function thalesKoordinaten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const r = 5;
    const Mx: Pt = [randInt(rng, -3, 3), pick(rng, [0, 0, 0, -1, 1, -2, 2])];
    const box2: Box = { x0: -8, x1: 8, y0: -7, y1: 7 };
    const A = sub(Mx, [r, 0]), B = add(Mx, [r, 0]);
    const all = circleVectors(r * r).map((v) => add(Mx, v)).filter((p) => !same(p, A) && !same(p, B));
    const ab = Mx[1] === 0 ? "der x-Achse" : "AB";
    const CONDS: { text: string; ok: (p: Pt) => boolean }[] = [
      { text: `oberhalb von ${ab}`, ok: (p) => p[1] > Mx[1] }, { text: `unterhalb von ${ab}`, ok: (p) => p[1] < Mx[1] },
      { text: `rechts oberhalb von M`, ok: (p) => p[0] > Mx[0] && p[1] > Mx[1] }, { text: `links oberhalb von M`, ok: (p) => p[0] < Mx[0] && p[1] > Mx[1] },
      { text: `links unterhalb von M`, ok: (p) => p[0] < Mx[0] && p[1] < Mx[1] }, { text: `rechts unterhalb von M`, ok: (p) => p[0] > Mx[0] && p[1] < Mx[1] },
    ];
    const cond = pick(rng, CONDS);
    const acc = all.filter(cond.ok);
    return {
      intro: [text(`AB ${Mx[1] === 0 ? "liegt auf der x-Achse. " : "ist eine Strecke. "}M ist die Mitte von AB. Der gestrichelte Kreis um M geht durch A und B.`)],
      steps: [workedStep({
        ...step(`Setze einen Punkt C ${cond.text}, sodass das Dreieck ABC bei C einen rechten Winkel hat.`,
          [coordNode(box2, { circles: [{ center: Mx, r, dashed: true, color: "muted" }], lines: [{ points: [A, B] }], points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: Mx, label: "M" }], place: [gp("C", acc[0], acc, { mistakes: [
            { at: Mx, message: "M ist der Mittelpunkt. C muss auf dem Kreis liegen." },
            { at: [Mx[0] + 2, Mx[1] + 2], message: "Dieser Punkt liegt innerhalb des Kreises. Der rechte Winkel entsteht nur auf dem Kreis." },
          ] })] })],
          `C muss auf dem Kreis um M liegen. Welcher Gitterpunkt ${cond.text} hat von M den Abstand ${r}?`,
          `Jeder Gitterpunkt ${cond.text} auf dem Kreis ist richtig, z. B. ${nm("C", acc[0])}: von M aus ${moveWords(sub(acc[0], Mx))}. Wie bei B (5 nach rechts) ist C 5 Einheiten von M entfernt.`),
        hintRetry: `Der Kreis um M${co(Mx)} hat den Radius ${r}. Auf ihm liegen Gitterpunkte ${r} Kästchen gerade oder 3 und 4 Kästchen versetzt von M.`,
      }, [
          { title: "Thaleskreis nutzen", text: "Der Winkel bei C ist genau dann ein rechter Winkel, wenn C auf dem Kreis mit dem Durchmesser AB liegt.", calc: [`Kreis um M = ${co(Mx)} mit r = ${r}`] },
          { title: "Punkt ablesen", text: `Wähle einen Gitterpunkt auf dem Kreis ${cond.text}.`, calc: [`C = ${co(rp(acc[0]))}`] },
          { title: "Radius prüfen", text: "C liegt genauso weit von M entfernt wie A und B.", calc: [`von M aus: ${moveWords(sub(acc[0], Mx))}`] },
        ])],
    };
  }
  const box: Box = { x0: 0, x1: 12, y0: 0, y1: 12 };
  for (let attempt = 0; attempt < 800; attempt++) {
    const r2 = pick(rng, [25, 25, 10, 13, 17, 20]);
    const vs = circleVectors(r2);
    const r = Math.sqrt(r2);
    const M: Pt = [randInt(rng, Math.ceil(r), 12 - Math.ceil(r)), randInt(rng, Math.ceil(r), 12 - Math.ceil(r))];
    const v = pick(rng, vs);
    const A = sub(M, v), B = add(M, v);
    const others = vs.map((w) => add(M, w)).filter((p) => !same(p, A) && !same(p, B));
    if (level === 2) {
      if (others.length < 3) continue;
      return {
        steps: [workedStep(step("Setze einen Punkt C, sodass das Dreieck ABC bei C einen rechten Winkel hat.",
          [coordNode(box, { points: [{ at: A, label: "A" }, { at: B, label: "B" }], lines: [{ points: [A, B] }], place: [gp("C", others[0], others, { mistakes: [
            { at: M, message: "M liegt im Kreis. C muss auf der Kreislinie liegen." },
            { at: A, message: "A ist ein Ende des Durchmessers; C ist ein anderer Punkt auf dem Kreis." },
          ] })] })],
          `C liegt auf dem Kreis mit dem Durchmesser AB. Wo ist die Mitte von A${co(A)} und B${co(B)}?`,
          `M${co(M)} ist die Mitte von AB. Von M nach B geht es ${moveWords(v)}. C muss genauso weit von M entfernt sein, z. B. ${nm("C", others[0])}. Es gibt ${others.length} passende Gitterpunkte.`), [
            { title: "Thaleskreis finden", text: "C muss auf dem Kreis um M durch A und B liegen.", calc: [`M = ${co(M)}`, `r = MB = ${fmt(r3(dist(M, B)))}`] },
            { title: "Punkt setzen", text: "Jeder Gitterpunkt auf diesem Kreis ist möglich.", calc: [`C = ${co(rp(others[0]))}`] },
          ])],
      };
    }
    const slanted = others.filter((c) => c[0] !== A[0] && c[1] !== A[1] && c[0] !== B[0] && c[1] !== B[1]);
    if (!slanted.length) continue;
    const C = pick(rng, slanted);
    const D = sub(add(A, B), C);
    if (dist(C, A) < 2 || dist(C, B) < 2) continue;
    return {
      steps: [workedStep(step("AB ist ein Durchmesser eines Kreises, C liegt auf dem Kreis. Setze D so, dass ACBD ein Rechteck ist.",
        [coordNode(box, { points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }], lines: [{ points: [A, C, B] }], place: [gp("D", D, [], { mistakes: [
          { at: C, message: "C ist schon eine Ecke des Rechtecks. D ist der vierte Punkt." },
          { at: M, message: "M ist die Mitte der Diagonalen, nicht eine Ecke." },
        ] })] }), ],
        "Im Rechteck halbieren sich die Diagonalen, AB hat ihre Mitte in M. Wo muss dann die Diagonale CD enden?",
        `M${co(M)} ist die Mitte von AB. D liegt M gegenüber von C: von C nach M geht es ${moveWords(sub(M, C))}, genauso weiter bis ${nm("D", D)}. Nach Thales sind die Winkel bei C und D rechte Winkel.`), [
          { title: "Mitte M", text: "Im Rechteck halbieren sich die Diagonalen. AB ist eine Diagonale.", calc: [`M = Mitte von AB = ${co(M)}`] },
          { title: "Gegenüber von C", text: "D liegt M gegenüber von C, also genauso weit hinter M wie C davor.", calc: [`von C nach M: ${moveWords(sub(M, C))}`] },
          { title: "Punkt setzen", text: "Damit sind die Winkel bei C und D rechte Winkel (Satz des Thales).", calc: [`D = ${co(rp(D))}`] },
        ])],
    };
  }
  throw new Error("thales-koordinaten");
}

// thales-tangenten-schritte ------------------------------------------------------------------

const TAN_LETTERS = [
  { M: "M", P: "P", H: "H", k: "k", T: ["B₁", "B₂"] },
  { M: "M", P: "Q", H: "N", k: "k", T: ["T₁", "T₂"] },
  { M: "O", P: "P", H: "H", k: "k", T: ["B₁", "B₂"] },
  { M: "M", P: "A", H: "H", k: "k", T: ["S₁", "S₂"] },
  { M: "Z", P: "P", H: "N", k: "k", T: ["T₁", "T₂"] },
  { M: "M", P: "S", H: "H", k: "k", T: ["B₁", "B₂"] },
];

function tangentSteps(rng: Rng, L: (typeof TAN_LETTERS)[number]) {
  const { M, P, H, k, T } = L;
  return {
    mp: pick(rng, [`Zeichne die Strecke ${M}${P}.`, `Verbinde ${M} mit ${P}.`]),
    mid: pick(rng, [`Bestimme die Mitte ${H} der Strecke ${M}${P}.`, `Konstruiere die Mittelsenkrechte von ${M}${P}. Sie schneidet ${M}${P} in ${H}.`]),
    thales: pick(rng, [`Zeichne den Kreis um ${H} durch ${M} und ${P} (Thaleskreis über ${M}${P}).`, `Zeichne den Thaleskreis über ${M}${P}: Kreis um ${H} mit dem Radius ${H}${M}.`]),
    cut: pick(rng, [`Markiere die Schnittpunkte ${T[0]} und ${T[1]} des Thaleskreises mit ${k}.`, `Der Thaleskreis schneidet ${k} in ${T[0]} und ${T[1]}. Markiere sie.`]),
    tan: pick(rng, [`Zeichne die Geraden ${P}${T[0]} und ${P}${T[1]}. Das sind die Tangenten.`, `Verbinde ${P} mit ${T[0]} und mit ${T[1]}: Das sind die Tangenten.`]),
    wrong: [
      `Zeichne einen Kreis um ${P} mit dem Radius ${P}${M}.`,
      `Zeichne die Geraden ${M}${T[0]} und ${M}${T[1]}. Das sind die Tangenten.`,
      `Zeichne die Senkrechte zu ${M}${P} durch ${P}.`,
      `Zeichne den Kreis um ${M} mit dem Radius ${M}${P}.`,
      `Zeichne den Kreis um ${P} durch ${H}.`,
    ],
  };
}

function thalesTangenten(level: Level, rng: Rng): Draft {
  const L = pick(rng, TAN_LETTERS);
  const s = tangentSteps(rng, L);
  const who = pick(rng, NAMES);
  const r = randInt(rng, 2, 4), d = r + randInt(rng, 3, 6);
  const intro = text(`${who} will von einem Punkt ${L.P} die Tangenten an den Kreis ${L.k} um ${L.M} konstruieren. ${L.k} hat den Radius ${r} cm, ${L.P} ist ${d} cm von ${L.M} entfernt.`);
  // Skizze: Kreis k, Punkt P, bei Stufe 1 die fertige Konstruktion
  const Mz: Pt = [0, 0], R = 2.2, Pp: Pt = [2.2 * d / r, 0];
  const Hm = mid(Mz, Pp), rh = dist(Mz, Pp) / 2;
  const phi = (Math.acos(R / dist(Mz, Pp)) * 180) / Math.PI;
  const T1 = polar(Mz, R, phi), T2 = polar(Mz, R, -phi);
  const sketch: FigureItem[] = [circle(Mz, R, { label: L.k }), pt(Mz, L.M), pt(Pp, L.P)];
  const done: FigureItem[] = [...sketch, seg(Mz, Pp), circle(Hm, rh, { dashed: true, color: "muted" }), seg(Pp, polar(Pp, dist(Pp, T1) + 1.5, dirOf(Pp, T1)), { color: "accent" }), seg(Pp, polar(Pp, dist(Pp, T2) + 1.5, dirOf(Pp, T2)), { color: "accent" }), pt(Hm, L.H), pt(T1, L.T[0]), pt(T2, L.T[1])];
  if (level === 1) {
    const items = [s.mid, s.thales, pick(rng, [`Zeichne die Geraden von ${L.P} durch die beiden Schnittpunkte des Thaleskreises mit ${L.k}.`, `Verbinde ${L.P} mit den Schnittpunkten von Thaleskreis und ${L.k}.`])];
    return {
      intro: [intro, figure(done, { margin: 1.2 })],
      steps: [step("Bringe die Schritte in die richtige Reihenfolge.", [sortNode(rng, items.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
        "Für den Thaleskreis braucht man zuerst seinen Mittelpunkt.",
        `Mitte ${L.H} von ${L.M}${L.P} → Thaleskreis um ${L.H} → Geraden von ${L.P} durch die Schnittpunkte.`)],
    };
  }
  const five = [s.mp, s.mid, s.thales, s.cut, s.tan];
  if (level === 2) {
    const why = `Nach Thales ist der Winkel bei ${L.T[0]} ein rechter Winkel, also ${L.P}${L.T[0]} ⟂ ${L.M}${L.T[0]}.`;
    return {
      intro: [intro, figure(sketch, { margin: 1.2 })],
      steps: [
        step("Bringe die Schritte in die richtige Reihenfolge.", [sortNode(rng, five.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
          "Welcher Schritt braucht einen Punkt, der erst in einem anderen Schritt entsteht?",
          `Strecke ${L.M}${L.P} → Mitte ${L.H} → Thaleskreis → Schnittpunkte ${L.T[0]}, ${L.T[1]} → Tangenten.`),
        workedStep(step(`Warum ist ${L.P}${L.T[0]} eine Tangente an ${L.k}?`, [figure(done, { margin: 1.2 }), singleM(rng, why, [
          { text: `Nach Thales ist der Winkel bei ${L.P} ein rechter Winkel, also ${L.P}${L.T[0]} ⟂ ${L.M}${L.P}.`, message: `Der rechte Winkel des Thaleskreises liegt bei ${L.T[0]}, nicht bei ${L.P}.` },
          { text: `${L.T[0]} liegt auf dem Thaleskreis, also ist ${L.P}${L.T[0]} so lang wie ${L.H}${L.M}.`, message: "Entscheidend ist der rechte Winkel bei T₁, nicht ein Längenvergleich." },
          { text: `${L.H} ist die Mitte von ${L.M}${L.P}, also halbiert ${L.P}${L.T[0]} den Winkel bei ${L.P}.`, message: "Nicht die Winkelhalbierende, sondern der rechte Winkel macht die Gerade zur Tangente." },
        ])],
        "Eine Tangente steht senkrecht auf dem Berührradius. Welcher Winkel entsteht bei " + L.T[0] + "?", why), [
          { title: "Thaleskreis", text: `${L.T[0]} liegt auf dem Thaleskreis über ${L.M}${L.P}; der Winkel bei ${L.T[0]} ist ein rechter Winkel.`, calc: [] },
          { title: "Tangente", text: `Damit steht ${L.P}${L.T[0]} senkrecht auf dem Radius ${L.M}${L.T[0]} und ist die Tangente in ${L.T[0]}.`, calc: [] },
        ]),
      ],
    };
  }
  const wrong = pick(rng, s.wrong);
  return {
    intro: [intro, figure(sketch, { margin: 1.2 }), text("Die Schritte sind durcheinandergeraten, und einer gehört nicht dazu.")],
    steps: [
      step("Welcher Schritt gehört nicht zur Konstruktion?", [single(rng, wrong, five)],
        "Prüfe jeden Schritt: Welche Punkte entstehen erst durch den Thaleskreis über " + L.M + L.P + "?",
        `„${wrong}“ gehört nicht dazu.`),
      step("Bringe die übrigen Schritte in die richtige Reihenfolge.", [sortNode(rng, five.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
        "Der Thaleskreis braucht seinen Mittelpunkt, die Tangenten brauchen die Schnittpunkte.",
        `Strecke ${L.M}${L.P} → Mitte ${L.H} → Thaleskreis → Schnittpunkte ${L.T[0]}, ${L.T[1]} → Tangenten.`),
    ],
  };
}

// ===========================================================================
// Streifzug: Beweise in der Geometrie
// ===========================================================================

const TRI_SETS = [["A", "B", "C"], ["P", "Q", "R"], ["D", "E", "F"], ["K", "L", "M"], ["R", "S", "T"], ["U", "V", "W"], ["X", "Y", "Z"]];
const QUAD_SETS = [["A", "B", "C", "D"], ["E", "F", "G", "H"], ["K", "L", "M", "N"], ["P", "Q", "R", "S"], ["R", "S", "T", "U"]];
const ANGLE_NAMES = ["α", "β", "γ", "δ", "ε", "φ"];

// beweis-voraussetzung-behauptung ------------------------------------------------------------

const VB = ["Voraussetzung", "Behauptung"];
const VB3 = ["Voraussetzung", "Behauptung", "gehört nicht dazu"];

interface Theorem { sentence: string; v: string[]; b: string[]; off: string }

function theoremL2(rng: Rng): Theorem {
  const [X, Y, Z] = pick(rng, TRI_SETS);
  const [A, B, P] = pick(rng, [["A", "B", "P"], ["C", "D", "Q"], ["E", "F", "S"], ["K", "L", "R"]]);
  const M = pick(rng, ["M", "O"]);
  const list: Theorem[] = [
    { sentence: `In einem gleichschenkligen Dreieck ${X}${Y}${Z} mit ${X}${Z} = ${Y}${Z} sind die Basiswinkel bei ${X} und ${Y} gleich groß.`, v: [`${X}${Y}${Z} ist ein Dreieck mit ${X}${Z} = ${Y}${Z}.`], b: [`Die Winkel bei ${X} und ${Y} sind gleich groß.`], off: `Der Winkel bei ${Z} ist 90° groß.` },
    { sentence: `Sind im Dreieck ${X}${Y}${Z} die Winkel bei ${X} und ${Y} gleich groß, so sind die Seiten ${X}${Z} und ${Y}${Z} gleich lang.`, v: [`${X}${Y}${Z} ist ein Dreieck.`, `Die Winkel bei ${X} und ${Y} sind gleich groß.`], b: [`${X}${Z} und ${Y}${Z} sind gleich lang.`], off: `Das Dreieck ${X}${Y}${Z} ist gleichseitig.` },
    { sentence: `Jeder Punkt ${P} auf der Mittelsenkrechten von ${A}${B} ist von ${A} und ${B} gleich weit entfernt.`, v: [`${P} liegt auf der Mittelsenkrechten von ${A}${B}.`], b: [`${P} ist von ${A} und ${B} gleich weit entfernt.`], off: `${P} ist die Mitte von ${A}${B}.` },
    { sentence: `Jeder Punkt ${P} auf der Winkelhalbierenden eines Winkels hat von beiden Schenkeln denselben Abstand.`, v: [`${P} liegt auf der Winkelhalbierenden des Winkels.`], b: [`${P} hat von beiden Schenkeln denselben Abstand.`], off: `${P} ist der Scheitel des Winkels.` },
    { sentence: `Die Tangente t an einen Kreis um ${M} im Punkt ${B} steht senkrecht auf dem Radius ${M}${B}.`, v: [`t ist die Tangente an den Kreis um ${M} im Punkt ${B}.`], b: [`t steht senkrecht auf ${M}${B}.`], off: `t geht durch den Mittelpunkt ${M}.` },
    { sentence: `Sind die Geraden g und h parallel, dann sind die Stufenwinkel an g und h gleich groß.`, v: ["g und h sind parallel."], b: ["Die Stufenwinkel an g und h sind gleich groß."], off: "g und h schneiden sich." },
    { sentence: `Im Dreieck ${X}${Y}${Z} mit einem rechten Winkel bei ${Z} liegt der Umkreismittelpunkt auf der Seite ${X}${Y}.`, v: [`${X}${Y}${Z} ist ein Dreieck.`, `Der Winkel bei ${Z} ist ein rechter Winkel.`], b: [`Der Umkreismittelpunkt liegt auf ${X}${Y}.`], off: `Der Umkreismittelpunkt ist die Ecke ${Z}.` },
    { sentence: `In jedem Dreieck ${X}${Y}${Z} schneiden sich die drei Winkelhalbierenden in einem Punkt.`, v: [`${X}${Y}${Z} ist ein Dreieck.`], b: ["Die drei Winkelhalbierenden schneiden sich in einem Punkt."], off: "Die drei Winkelhalbierenden sind gleich lang." },
  ];
  return pick(rng, list);
}

interface ConvItem { orig: string; conv: string; w1: string; w2: string; ok: boolean; why: string }

function converseItem(rng: Rng): ConvItem {
  const [X, Y, Z] = pick(rng, TRI_SETS);
  const [Q1, Q2, Q3, Q4] = pick(rng, QUAD_SETS);
  const V = `${Q1}${Q2}${Q3}${Q4}`;
  const [A, B, P] = pick(rng, [["A", "B", "P"], ["C", "D", "Q"], ["E", "F", "S"], ["K", "L", "R"]]);
  const M = pick(rng, ["M", "O"]);
  const list: ConvItem[] = [
    { orig: `Wenn ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y} liegt, dann ist der Winkel bei ${Z} im Dreieck ${X}${Y}${Z} ein rechter Winkel.`,
      conv: `Wenn der Winkel bei ${Z} im Dreieck ${X}${Y}${Z} ein rechter Winkel ist, dann liegt ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y}.`,
      w1: `Wenn ${Z} nicht auf dem Kreis mit dem Durchmesser ${X}${Y} liegt, dann ist der Winkel bei ${Z} kein rechter Winkel.`,
      w2: `Wenn ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y} liegt, dann ist das Dreieck ${X}${Y}${Z} gleichschenklig.`,
      ok: true, why: "Das ist die Umkehrung des Satzes von Thales. Sie gilt." },
    { orig: `Wenn im Dreieck ${X}${Y}${Z} die Seiten ${X}${Z} und ${Y}${Z} gleich lang sind, dann sind die Winkel bei ${X} und ${Y} gleich groß.`,
      conv: `Wenn im Dreieck ${X}${Y}${Z} die Winkel bei ${X} und ${Y} gleich groß sind, dann sind die Seiten ${X}${Z} und ${Y}${Z} gleich lang.`,
      w1: `Wenn im Dreieck ${X}${Y}${Z} die Seiten ${X}${Z} und ${Y}${Z} verschieden lang sind, dann sind die Winkel bei ${X} und ${Y} verschieden groß.`,
      w2: `Wenn im Dreieck ${X}${Y}${Z} die Winkel bei ${X} und ${Y} gleich groß sind, dann ist das Dreieck gleichseitig.`,
      ok: true, why: "Die Umkehrung des Basiswinkelsatzes gilt: gleiche Basiswinkel bedeuten gleich lange Schenkel." },
    { orig: `Wenn das Viereck ${V} ein Quadrat ist, dann hat es vier rechte Winkel.`,
      conv: `Wenn das Viereck ${V} vier rechte Winkel hat, dann ist es ein Quadrat.`,
      w1: `Wenn das Viereck ${V} kein Quadrat ist, dann hat es keine vier rechten Winkel.`,
      w2: `Wenn das Viereck ${V} ein Quadrat ist, dann hat es vier gleich lange Seiten.`,
      ok: false, why: "Gegenbeispiel: Ein Rechteck, das kein Quadrat ist, hat auch vier rechte Winkel." },
    { orig: "Wenn zwei Winkel Scheitelwinkel sind, dann sind sie gleich groß.",
      conv: "Wenn zwei Winkel gleich groß sind, dann sind sie Scheitelwinkel.",
      w1: "Wenn zwei Winkel keine Scheitelwinkel sind, dann sind sie verschieden groß.",
      w2: "Wenn zwei Winkel Scheitelwinkel sind, dann ergeben sie zusammen 180°.",
      ok: false, why: "Gegenbeispiel: Die beiden Basiswinkel eines gleichschenkligen Dreiecks sind gleich groß, aber keine Scheitelwinkel." },
    { orig: `Wenn ${P} auf der Mittelsenkrechten von ${A}${B} liegt, dann ist ${P} von ${A} und ${B} gleich weit entfernt.`,
      conv: `Wenn ${P} von ${A} und ${B} gleich weit entfernt ist, dann liegt ${P} auf der Mittelsenkrechten von ${A}${B}.`,
      w1: `Wenn ${P} nicht auf der Mittelsenkrechten von ${A}${B} liegt, dann ist ${P} nicht von ${A} und ${B} gleich weit entfernt.`,
      w2: `Wenn ${P} auf der Mittelsenkrechten von ${A}${B} liegt, dann ist ${P} die Mitte von ${A}${B}.`,
      ok: true, why: "Die Mittelsenkrechte besteht genau aus den Punkten, die von A und B gleich weit entfernt sind." },
    { orig: `Wenn die Dreiecke ${X}${Y}${Z} und ${X}′${Y}′${Z}′ kongruent sind, dann haben sie den gleichen Flächeninhalt.`,
      conv: `Wenn die Dreiecke ${X}${Y}${Z} und ${X}′${Y}′${Z}′ den gleichen Flächeninhalt haben, dann sind sie kongruent.`,
      w1: `Wenn die Dreiecke ${X}${Y}${Z} und ${X}′${Y}′${Z}′ nicht kongruent sind, dann haben sie verschiedene Flächeninhalte.`,
      w2: `Wenn die Dreiecke ${X}${Y}${Z} und ${X}′${Y}′${Z}′ kongruent sind, dann sind sie gleichschenklig.`,
      ok: false, why: "Gegenbeispiel: Ein Dreieck mit Grundseite 4 cm und Höhe 3 cm und eines mit Grundseite 6 cm und Höhe 2 cm haben beide 6 cm², sind aber nicht kongruent." },
    { orig: `Wenn das Viereck ${V} ein Rechteck ist, dann sind seine Diagonalen gleich lang.`,
      conv: `Wenn die Diagonalen des Vierecks ${V} gleich lang sind, dann ist es ein Rechteck.`,
      w1: `Wenn das Viereck ${V} kein Rechteck ist, dann sind seine Diagonalen verschieden lang.`,
      w2: `Wenn das Viereck ${V} ein Rechteck ist, dann stehen seine Diagonalen senkrecht aufeinander.`,
      ok: false, why: "Gegenbeispiel: Ein gleichschenkliges Trapez hat gleich lange Diagonalen, ist aber kein Rechteck." },
    { orig: `Wenn das Viereck ${V} eine Raute ist, dann stehen seine Diagonalen senkrecht aufeinander.`,
      conv: `Wenn die Diagonalen des Vierecks ${V} senkrecht aufeinander stehen, dann ist es eine Raute.`,
      w1: `Wenn das Viereck ${V} keine Raute ist, dann stehen seine Diagonalen nicht senkrecht aufeinander.`,
      w2: `Wenn das Viereck ${V} eine Raute ist, dann sind seine Diagonalen gleich lang.`,
      ok: false, why: "Gegenbeispiel: Ein Drachenviereck hat senkrechte Diagonalen, ist aber im Allgemeinen keine Raute." },
    { orig: "Wenn zwei Winkel Nebenwinkel sind, dann ergeben sie zusammen 180°.",
      conv: "Wenn zwei Winkel zusammen 180° ergeben, dann sind sie Nebenwinkel.",
      w1: "Wenn zwei Winkel keine Nebenwinkel sind, dann ergeben sie zusammen nicht 180°.",
      w2: "Wenn zwei Winkel Nebenwinkel sind, dann sind sie gleich groß.",
      ok: false, why: "Gegenbeispiel: In einem Parallelogramm ergeben zwei benachbarte Winkel zusammen 180°, sind aber keine Nebenwinkel." },
    { orig: `Wenn das Dreieck ${X}${Y}${Z} gleichseitig ist, dann sind alle seine Innenwinkel 60° groß.`,
      conv: `Wenn alle Innenwinkel des Dreiecks ${X}${Y}${Z} 60° groß sind, dann ist es gleichseitig.`,
      w1: `Wenn das Dreieck ${X}${Y}${Z} nicht gleichseitig ist, dann ist keiner seiner Innenwinkel 60° groß.`,
      w2: `Wenn das Dreieck ${X}${Y}${Z} gleichseitig ist, dann ist es rechtwinklig.`,
      ok: true, why: "Drei gleich große Winkel bedeuten nach dem Basiswinkelsatz drei gleich lange Seiten." },
    { orig: "Wenn die Geraden g und h parallel sind, dann sind die Stufenwinkel an g und h gleich groß.",
      conv: "Wenn die Stufenwinkel an g und h gleich groß sind, dann sind die Geraden g und h parallel.",
      w1: "Wenn die Geraden g und h nicht parallel sind, dann sind die Wechselwinkel an g und h gleich groß.",
      w2: "Wenn die Geraden g und h parallel sind, dann sind die Stufenwinkel an g und h rechte Winkel.",
      ok: true, why: "Gleich große Stufenwinkel bedeuten, dass g und h parallel sind." },
    { orig: `Wenn das Dreieck ${X}${Y}${Z} rechtwinklig ist, dann liegt sein Umkreismittelpunkt auf einer Seite.`,
      conv: `Wenn der Umkreismittelpunkt des Dreiecks ${X}${Y}${Z} auf einer Seite liegt, dann ist das Dreieck rechtwinklig.`,
      w1: `Wenn das Dreieck ${X}${Y}${Z} nicht rechtwinklig ist, dann liegt sein Umkreismittelpunkt außerhalb.`,
      w2: `Wenn das Dreieck ${X}${Y}${Z} rechtwinklig ist, dann liegt sein Umkreismittelpunkt in einer Ecke.`,
      ok: true, why: "Liegt der Umkreismittelpunkt auf einer Seite, ist diese Seite ein Durchmesser. Nach Thales ist das Dreieck rechtwinklig." },
    { orig: `Wenn das Viereck ${V} ein Parallelogramm ist, dann halbieren sich seine Diagonalen.`,
      conv: `Wenn sich die Diagonalen des Vierecks ${V} halbieren, dann ist es ein Parallelogramm.`,
      w1: `Wenn das Viereck ${V} kein Parallelogramm ist, dann halbieren sich seine Diagonalen nicht.`,
      w2: `Wenn das Viereck ${V} ein Parallelogramm ist, dann sind seine Diagonalen gleich lang.`,
      ok: true, why: "Halbieren sich die Diagonalen, sind gegenüberliegende Seiten parallel (Punktsymmetrie am Schnittpunkt)." },
    { orig: `Wenn die Gerade t den Kreis um ${M} im Punkt ${B} berührt, dann steht t senkrecht auf dem Radius ${M}${B}.`,
      conv: `Wenn die Gerade t durch ${B} senkrecht auf dem Radius ${M}${B} steht, dann berührt t den Kreis um ${M} im Punkt ${B}.`,
      w1: `Wenn die Gerade t den Kreis um ${M} nicht berührt, dann steht t nicht senkrecht auf ${M}${B}.`,
      w2: `Wenn die Gerade t den Kreis um ${M} im Punkt ${B} berührt, dann geht t durch ${M}.`,
      ok: true, why: "Die Senkrechte zum Radius im Kreispunkt ist genau die Tangente." },
  ];
  return pick(rng, list);
}

function beweisVB(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const set = pick(rng, TRI_SETS);
    const zi = randInt(rng, 0, 2);
    const Z = set[zi];
    const [X, Y] = set.filter((_, i) => i !== zi);
    const T = set.join("");
    const onCircle = `${Z} liegt auf dem Kreis mit dem Durchmesser ${X}${Y}.`;
    const rightAt = `Der Winkel bei ${Z} ist ein rechter Winkel.`;
    const sum90 = `Die Winkel bei ${X} und ${Y} ergeben zusammen 90°.`;
    const variants = [
      { name: "Satz des Thales", s: `Wenn im Dreieck ${T} der Punkt ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y} liegt, dann hat das Dreieck bei ${Z} einen rechten Winkel.`, v: [onCircle], b: [rightAt] },
      { name: "Satz des Thales", s: `Liegt im Dreieck ${T} die Ecke ${Z} auf dem Halbkreis über ${X}${Y}, so ist der Winkel bei ${Z} ein rechter Winkel.`, v: [onCircle], b: [rightAt] },
      { name: "Satz des Thales", s: `Liegt ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y}, dann ist das Dreieck ${T} bei ${Z} rechtwinklig, und die Winkel bei ${X} und ${Y} ergeben zusammen 90°.`, v: [onCircle], b: [rightAt, sum90] },
      { name: "Umkehrung des Satzes von Thales", s: `Wenn das Dreieck ${T} bei ${Z} einen rechten Winkel hat, dann liegt ${Z} auf dem Kreis mit dem Durchmesser ${X}${Y}.`, v: [rightAt], b: [onCircle] },
      { name: "Umkehrung des Satzes von Thales", s: `Jedes Dreieck ${T} mit einem rechten Winkel bei ${Z} hat seine Ecke ${Z} auf dem Halbkreis über ${X}${Y}.`, v: [rightAt], b: [onCircle] },
    ];
    const vt = pick(rng, variants);
    const rows = shuffle(rng, [...vt.v.map((t) => ({ t, k: 0 })), ...vt.b.map((t) => ({ t, k: 1 }))]);
    return {
      intro: [text(`${vt.name}: `, { bold: vt.s })],
      steps: [step("Ist der Satzteil Voraussetzung oder Behauptung?", [{ t: "table", head: [["Satzteil"], ["Rolle"]], rows: rows.map((r) => [[r.t], [sel(VB, r.k)]]) }],
        "Die Voraussetzung sagt, was gegeben ist (Wenn …). Die Behauptung sagt, was daraus folgt (dann …).",
        `Voraussetzung: ${vt.v.join(" ")} Behauptung: ${vt.b.join(" ")}`)],
    };
  }
  if (level === 2) {
    const th = theoremL2(rng);
    const rows = shuffle(rng, [...th.v.map((t) => ({ t, k: 0 })), ...th.b.map((t) => ({ t, k: 1 })), { t: th.off, k: 2 }]);
    return {
      intro: [text({ bold: th.sentence })],
      steps: [step("Ist der Satzteil Voraussetzung, Behauptung oder gehört er nicht zum Satz?", [{ t: "table", head: [["Satzteil"], ["Rolle"]], rows: rows.map((r) => [[r.t], [sel(VB3, r.k)]]) }],
        "Schreibe den Satz oben als „Wenn …, dann …“: Was ist gegeben, was soll folgen? Ein Satzteil, der in keinem der beiden Teile vorkommt, gehört nicht zum Satz.",
        `Voraussetzung: ${th.v.join(" ")} Behauptung: ${th.b.join(" ")} Nicht im Satz: ${th.off}`)],
    };
  }
  const c = converseItem(rng);
  return {
    intro: [text({ bold: c.orig })],
    steps: [
      workedStep(step("Welcher Satz ist die Umkehrung?", [singleM(rng, c.conv, [
        { text: c.orig, message: "Das ist der Ausgangssatz: Voraussetzung und Behauptung sind noch nicht getauscht." },
        { text: c.w1, message: "Hier wurden beide Teile verneint, nicht getauscht. Das ist nicht die Umkehrung." },
        { text: c.w2, message: "Das ist eine andere Aussage. Die Umkehrung tauscht nur Voraussetzung und Behauptung." },
      ])],
        "Bei der Umkehrung tauschen Voraussetzung und Behauptung ihre Plätze.",
        `Umkehrung: ${c.conv}`), [
        { title: "Ausgangssatz", text: "Zerlege den Satz in Voraussetzung (Wenn …) und Behauptung (dann …).", calc: [] },
        { title: "Tauschen", text: "Die Umkehrung vertauscht beide Teile.", calc: [`Umkehrung: ${c.conv}`] },
      ]),
      step("Ist die Umkehrung wahr?", [text({ bold: c.conv }), text("Die Umkehrung ist ", sel(["wahr", "falsch"], c.ok ? 0 : 1), ".")],
        "Suche ein Gegenbeispiel. Findest du keines, überlege, warum die Aussage immer gilt.",
        c.why),
    ],
  };
}

// beweis-schritte ----------------------------------------------------------------------------

/** Beweis: cards = Ränge in logischer Reihenfolge; ein Rang mit mehreren Kärtchen = gleichrangige Aussagen (beliebige
 *  Reihenfolge untereinander, sort.groups). pairs = Einzelaussagen mit ihrer Begründung (zum Zuordnen) */
interface Proof { claim: string; figure: FigureItem[]; cards: (string | string[])[]; pairs: { stmt: string; reason: string }[] }

/** Sortieren nach Rängen: Kärtchen desselben Rangs sind gleichrangig (groups) */
function rankedSort(rng: Rng, ranks: (string | string[])[], direction: string): Content {
  const flat = ranks.flatMap((r, k) => (Array.isArray(r) ? r : [r]).map((text) => ({ text, rank: k })));
  const valid = (order: typeof flat) => order.every((c, i) => i === 0 || order[i - 1].rank <= c.rank);
  let shown = shuffle(rng, flat);
  for (let i = 0; i < 30 && valid(shown); i++) shown = shuffle(rng, flat);
  if (valid(shown)) shown = [...shown].reverse();
  const answer = [...shown.keys()].sort((a, b) => shown[a].rank - shown[b].rank || a - b);
  const groups = ranks.map((_, k) => shown.flatMap((c, i) => (c.rank === k ? [i] : []))).filter((g) => g.length > 1);
  const node: Extract<Content, { t: "sort" }> = { t: "sort", items: shown.map((c) => c.text), answer, direction };
  if (groups.length) node.groups = groups;
  return node;
}

const REASON_POOL = ["Nebenwinkel", "Scheitelwinkel", "Stufenwinkel an Parallelen", "Wechselwinkel an Parallelen", "Winkelsumme im Dreieck", "Basiswinkel im gleichschenkligen Dreieck",
  "Voraussetzung", "Kongruenzsatz sws", "Kongruenzsatz wsw", "Kongruenzsatz sss", "entsprechende Seiten kongruenter Dreiecke", "gestreckter Winkel"];

function proofL1(rng: Rng): Proof {
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const [x, y, z] = sample(rng, ANGLE_NAMES, 3);
    const d1 = randInt(rng, 0, 40), d2 = d1 + randInt(rng, 55, 125);
    const S: Pt = [0, 0];
    const items: FigureItem[] = [seg(polar(S, 5, d1 + 180), polar(S, 5, d1)), seg(polar(S, 5, d2 + 180), polar(S, 5, d2)),
      arcMark(S, polar(S, 3, d1), polar(S, 3, d2), x, { r: 1.2 }), arcMark(S, polar(S, 3, d2), polar(S, 3, d1 + 180), y, { r: 1.8, color: "coral" }),
      arcMark(S, polar(S, 3, d1 + 180), polar(S, 3, d2 + 180), z, { r: 1.2 }), pt(S, "S")];
    return {
      claim: `Zwei Geraden schneiden sich in S. Behauptung: Die Scheitelwinkel ${x} und ${z} sind gleich groß.`, figure: items,
      cards: [[`${x} + ${y} = 180°`, `${y} + ${z} = 180°`], `${x} = 180° − ${y} und ${z} = 180° − ${y}`, `${x} = ${z}`],
      pairs: [
        { stmt: `${x} + ${y} = 180° und ${y} + ${z} = 180°`, reason: "Nebenwinkel" },
        { stmt: `${x} = ${z}`, reason: "beide sind 180° − " + y },
      ],
    };
  }
  if (kind === 1) {
    const [P, Q, R] = pick(rng, TRI_SETS);
    const a = randInt(rng, 45, 75), b = randInt(rng, 40, 70);
    const [A, B, C] = triangleShape(rng, [a, b, 180 - a - b], 7, 10);
    const E = add(A, mul(sub(A, B), 3 / dist(A, B)));
    const items: FigureItem[] = [poly([A, B, C]), seg(A, E, { dashed: true }), arcMark(A, B, C, "α", { r: 1.2 }), arcMark(A, C, E, "α′", { r: 1.7, color: "coral" }), arcMark(B, C, A, "β", { r: 1.3 }), arcMark(C, A, B, "γ", { r: 1.1 }), pt(A, P), pt(B, Q), pt(C, R)];
    return {
      claim: `Behauptung: Der Außenwinkel α′ des Dreiecks ${P}${Q}${R} ist so groß wie β + γ.`, figure: items,
      cards: [["α + α′ = 180°", "α + β + γ = 180°"], "α′ = 180° − α und β + γ = 180° − α", "α′ = β + γ"],
      pairs: [
        { stmt: "α + α′ = 180°", reason: "Nebenwinkel" },
        { stmt: "α + β + γ = 180°", reason: "Winkelsumme im Dreieck" },
        { stmt: "α′ = β + γ", reason: "beide sind 180° − α" },
      ],
    };
  }
  const [x, y] = sample(rng, ["φ", "ψ", "ε", "δ", "μ"], 2);
  const a = randInt(rng, 40, 140);
  const S: Pt = [0, 0];
  const items: FigureItem[] = [seg(polar(S, 6, 180), polar(S, 6, 0), { label: "g" }), seg(S, polar(S, 6, a)), seg(S, polar(S, 5.5, a / 2), { color: "accent" }), seg(S, polar(S, 5.5, (a + 180) / 2), { color: "accent" }),
    arcMark(S, polar(S, 3, 0), polar(S, 3, a / 2), x, { r: 2.4 }), arcMark(S, polar(S, 3, (a + 180) / 2), polar(S, 3, 180), y, { r: 2.4 }), arcMark(S, polar(S, 3, 0), polar(S, 3, a), "α", { r: 1.2 }), pt(S, "S")];
  return {
    claim: `α und β sind Nebenwinkel. Ihre Winkelhalbierenden bilden mit g die Winkel ${x} und ${y}. Behauptung: Die Winkelhalbierenden stehen senkrecht aufeinander, also ${x} + ${y} = 90°.`, figure: items,
    cards: [["α + β = 180°", `${x} = α : 2 und ${y} = β : 2`], `${x} + ${y} = (α + β) : 2`, `${x} + ${y} = 90°`],
    pairs: [
      { stmt: "α + β = 180°", reason: "Nebenwinkel" },
      { stmt: `${x} = α : 2 und ${y} = β : 2`, reason: "Winkelhalbierende halbiert den Winkel" },
      { stmt: `${x} + ${y} = 90°`, reason: "180° : 2 einsetzen" },
    ],
  };
}

function proofL2(rng: Rng): Proof {
  const kind = randInt(rng, 0, 2);
  const [P, Q, R] = pick(rng, TRI_SETS);
  if (kind === 0) {
    const a = randInt(rng, 45, 75), b = randInt(rng, 40, 70);
    const [A, B, C] = triangleShape(rng, [a, b, 180 - a - b], 8, 0);
    const u = sub(B, A), l = Math.hypot(u[0], u[1]);
    const e: Pt = [u[0] / l, u[1] / l];
    const L = sub(C, mul(e, 3.5)), Rr = add(C, mul(e, 3.5));
    const items: FigureItem[] = [poly([A, B, C]), seg(L, Rr, { label: "p", parallel: 1 }), seg(A, B, { parallel: 1 }),
      arcMark(A, B, C, "α", { r: 1.3 }), arcMark(B, C, A, "β", { r: 1.3 }), arcMark(C, A, B, "γ", { r: 1.0 }), arcMark(C, L, A, "δ", { r: 1.6, color: "coral" }), arcMark(C, B, Rr, "ε", { r: 1.6, color: "coral" }),
      pt(A, P), pt(B, Q), pt(C, R)];
    return {
      claim: `Behauptung: Im Dreieck ${P}${Q}${R} gilt α + β + γ = 180°.`, figure: items,
      cards: [`Zeichne durch ${R} die Parallele p zu ${P}${Q}.`, ["δ = α und ε = β", "δ + γ + ε = 180°"], "α + β + γ = 180°"],
      pairs: [
        { stmt: `p ∥ ${P}${Q} durch ${R}`, reason: "Hilfslinie" },
        { stmt: "δ = α und ε = β", reason: "Wechselwinkel an Parallelen" },
        { stmt: "δ + γ + ε = 180°", reason: "gestreckter Winkel" },
        { stmt: "α + β + γ = 180°", reason: "Einsetzen" },
      ],
    };
  }
  if (kind === 1) {
    const M = pick(rng, ["M", "O"].filter((n) => ![P, Q, R].includes(n)));
    const al = randInt(rng, 25, 65);
    const Mz: Pt = [0, 0], Rd = 5;
    const A: Pt = [-Rd, 0], B: Pt = [Rd, 0], C = polar(Mz, Rd, 2 * al);
    const items: FigureItem[] = [arc(Mz, Rd, 0, 180, { dashed: true, color: "muted" }), poly([A, B, C]), seg(Mz, C, { ticks: 1 }), seg(A, Mz, { ticks: 1 }), seg(Mz, B, { ticks: 1 }),
      arcMark(A, B, C, "α", { r: 1.5 }), arcMark(B, C, A, "β", { r: 1.5 }), pt(A, P), pt(B, Q), pt(C, R), pt(Mz, M)];
    return {
      claim: `${R} liegt auf dem Kreis um ${M} mit dem Durchmesser ${P}${Q}. Behauptung: Der Winkel γ bei ${R} ist ein rechter Winkel.`, figure: items,
      cards: [`${M}${P} = ${M}${Q} = ${M}${R}`, `∢${M}${R}${P} = α und ∢${M}${R}${Q} = β`, "γ = α + β", "2 · γ = 180°", "γ = 90°"],
      pairs: [
        { stmt: `${M}${P} = ${M}${Q} = ${M}${R}`, reason: "Radien eines Kreises" },
        { stmt: `∢${M}${R}${P} = α und ∢${M}${R}${Q} = β`, reason: "Basiswinkel im gleichschenkligen Dreieck" },
        { stmt: "γ = α + β", reason: "γ besteht aus zwei Teilwinkeln" },
        { stmt: "2 · γ = 180°", reason: "Winkelsumme im Dreieck" },
      ],
    };
  }
  const [A, B, C, D] = pick(rng, QUAD_SETS);
  const S = pick(rng, ["S", "Z", "O"].filter((n) => ![A, B, C, D].includes(n)));
  const w = randInt(rng, 7, 10), h = randInt(rng, 4, 6);
  const pA: Pt = [0, 0], pB: Pt = [w, 0], pC: Pt = [w, -h], pD: Pt = [0, -h], pS: Pt = [w / 2, -h / 2];
  const items: FigureItem[] = [poly([pA, pB, pC, pD]), seg(pA, pC), seg(pB, pD), rightMark(pA, pB, pD), pt(pA, A), pt(pB, B), pt(pC, C), pt(pD, D), pt(pS, S)];
  return {
    claim: `${A}${B}${C}${D} ist ein Rechteck, ${S} der Schnittpunkt der Diagonalen. Behauptung: Die Diagonalen halbieren sich.`, figure: items,
    cards: [[`${A}${B} = ${C}${D}`, `∢${B}${A}${S} = ∢${D}${C}${S} und ∢${A}${B}${S} = ∢${C}${D}${S}`], `Dreieck ${A}${B}${S} ≅ Dreieck ${C}${D}${S}`, `${A}${S} = ${C}${S} und ${B}${S} = ${D}${S}`],
    pairs: [
      { stmt: `${A}${B} = ${C}${D}`, reason: "Gegenseiten im Rechteck sind gleich lang" },
      { stmt: `∢${B}${A}${S} = ∢${D}${C}${S} und ∢${A}${B}${S} = ∢${C}${D}${S}`, reason: "Wechselwinkel an Parallelen" },
      { stmt: `Dreieck ${A}${B}${S} ≅ Dreieck ${C}${D}${S}`, reason: "Kongruenzsatz wsw" },
      { stmt: `${A}${S} = ${C}${S} und ${B}${S} = ${D}${S}`, reason: "entsprechende Seiten kongruenter Dreiecke" },
    ],
  };
}

function proofL3(rng: Rng): Proof {
  const kind = pick(rng, [0, 0, 1, 2]);
  if (kind === 0) {
    const [A, B, C] = pick(rng, TRI_SETS);
    const [D, E, F] = pick(rng, [["D", "E", "F"], ["P", "Q", "R"], ["U", "V", "W"], ["K", "L", "N"]].filter((s) => !s.some((n) => [A, B, C].includes(n))));
    const t = randInt(rng, 25, 40) / 100;
    const side = 9;
    const pA: Pt = [0, 0], pB: Pt = [side, 0], pC = polar(pA, side, 60);
    const pD = add(pA, mul(sub(pB, pA), t)), pE = add(pB, mul(sub(pC, pB), t)), pF = add(pC, mul(sub(pA, pC), t));
    const items: FigureItem[] = [poly([pA, pB, pC]), poly([pD, pE, pF], { color: "accent" }), seg(pA, pD, { ticks: 1 }), seg(pB, pE, { ticks: 1 }), seg(pC, pF, { ticks: 1 }),
      pt(pA, A), pt(pB, B), pt(pC, C), pt(pD, D), pt(pE, E), pt(pF, F)];
    return {
      claim: `${A}${B}${C} ist gleichseitig, ${A}${D} = ${B}${E} = ${C}${F}. Behauptung: Das Dreieck ${D}${E}${F} ist gleichseitig.`, figure: items,
      cards: [`${A}${D} = ${B}${E} = ${C}${F} und die Winkel bei ${A}, ${B}, ${C} sind je 60°`, `${D}${B} = ${E}${C} = ${F}${A}`, `${A}${D}${F} ≅ ${B}${E}${D} ≅ ${C}${F}${E}`, `${D}${F} = ${E}${D} = ${F}${E}`, `${D}${E}${F} ist gleichseitig`],
      pairs: [
        { stmt: `${A}${D} = ${B}${E} = ${C}${F}`, reason: "Voraussetzung" },
        { stmt: `Winkel bei ${A}, ${B}, ${C} je 60°`, reason: "Winkel im gleichseitigen Dreieck" },
        { stmt: `${D}${B} = ${E}${C} = ${F}${A}`, reason: "gleich lange Seiten minus gleich lange Stücke" },
        { stmt: `${A}${D}${F} ≅ ${B}${E}${D} ≅ ${C}${F}${E}`, reason: "Kongruenzsatz sws" },
        { stmt: `${D}${F} = ${E}${D} = ${F}${E}`, reason: "entsprechende Seiten kongruenter Dreiecke" },
      ],
    };
  }
  if (kind === 1) {
    const [X, Y, Z] = pick(rng, TRI_SETS);
    const M = pick(rng, ["M", "H", "N"].filter((n) => ![X, Y, Z].includes(n)));
    const top = randInt(rng, 35, 100);
    const base = 8;
    const pX: Pt = [0, 0], pY: Pt = [base, 0], pM: Pt = [base / 2, 0];
    const pZ: Pt = [base / 2, -(base / 2) / Math.tan(((top / 2) * Math.PI) / 180)];
    const items: FigureItem[] = [poly([pX, pY, pZ]), seg(pX, pZ, { ticks: 2 }), seg(pY, pZ, { ticks: 2 }), seg(pX, pM, { ticks: 1 }), seg(pM, pY, { ticks: 1 }), seg(pZ, pM, { color: "accent" }),
      pt(pX, X), pt(pY, Y), pt(pZ, Z), pt(pM, M)];
    return {
      claim: `Im Dreieck ${X}${Y}${Z} ist ${X}${Z} = ${Y}${Z}, ${M} ist die Mitte von ${X}${Y}. Behauptung: Die Basiswinkel bei ${X} und ${Y} sind gleich groß.`, figure: items,
      cards: [[`${X}${Z} = ${Y}${Z}`, `${X}${M} = ${Y}${M}`, `${Z}${M} gehört zu beiden Dreiecken`], `${X}${M}${Z} ≅ ${Y}${M}${Z}`, `Winkel bei ${X} = Winkel bei ${Y}`],
      pairs: [
        { stmt: `${X}${Z} = ${Y}${Z}`, reason: "Voraussetzung" },
        { stmt: `${X}${M} = ${Y}${M}`, reason: `${M} ist die Mitte` },
        { stmt: `${Z}${M} = ${Z}${M}`, reason: "gemeinsame Seite" },
        { stmt: `${X}${M}${Z} ≅ ${Y}${M}${Z}`, reason: "Kongruenzsatz sss" },
        { stmt: `Winkel bei ${X} = Winkel bei ${Y}`, reason: "entsprechende Winkel kongruenter Dreiecke" },
      ],
    };
  }
  const [A, B, P] = pick(rng, [["A", "B", "P"], ["C", "D", "Q"], ["E", "F", "S"], ["K", "L", "R"]]);
  const M = pick(rng, ["M", "N", "H"]);
  const w = randInt(rng, 7, 10), hP = randInt(rng, 3, 6);
  const pA: Pt = [0, 0], pB: Pt = [w, 0], pM: Pt = [w / 2, 0], pP: Pt = [w / 2, -hP];
  const items: FigureItem[] = [seg(pA, pM, { ticks: 1 }), seg(pM, pB, { ticks: 1 }), seg(polar(pM, 1.5, -90), polar(pM, hP + 1.5, 90), { color: "accent", label: "m" }), rightMark(pM, pB, pP),
    seg(pA, pP, { dashed: true }), seg(pB, pP, { dashed: true }), pt(pA, A), pt(pB, B), pt(pM, M), pt(pP, P)];
  return {
    claim: `m ist die Mittelsenkrechte von ${A}${B}, ${M} die Mitte von ${A}${B} und ${P} ein Punkt auf m. Behauptung: ${P} ist von ${A} und ${B} gleich weit entfernt.`, figure: items,
    cards: [[`${A}${M} = ${B}${M}`, `∢${A}${M}${P} = ∢${B}${M}${P} = 90°`, `${P}${M} gehört zu beiden Dreiecken`], `${A}${M}${P} ≅ ${B}${M}${P}`, `${P}${A} = ${P}${B}`],
    pairs: [
      { stmt: `${A}${M} = ${B}${M}`, reason: `${M} ist die Mitte` },
      { stmt: `∢${A}${M}${P} = ∢${B}${M}${P} = 90°`, reason: "m steht senkrecht auf der Strecke" },
      { stmt: `${P}${M} = ${P}${M}`, reason: "gemeinsame Seite" },
      { stmt: `${A}${M}${P} ≅ ${B}${M}${P}`, reason: "Kongruenzsatz sws" },
      { stmt: `${P}${A} = ${P}${B}`, reason: "entsprechende Seiten kongruenter Dreiecke" },
    ],
  };
}

function beweisSchritte(level: Level, rng: Rng): Draft {
  const proof = level === 1 ? proofL1(rng) : level === 2 ? proofL2(rng) : proofL3(rng);
  const used = [...new Set(proof.pairs.map((l) => l.reason))];
  const extra = sample(rng, REASON_POOL.filter((r) => !used.includes(r)), level === 1 ? 2 : 3);
  return {
    intro: [text(proof.claim), figure(proof.figure, { margin: 1.4 })],
    steps: [
      step("Bringe die Beweisschritte in die richtige Reihenfolge.", [rankedSort(rng, proof.cards, "der erste Schritt zuerst")],
        "Ein Schritt darf nur benutzen, was vorher schon feststeht. Aussagen, die voneinander unabhängig sind, dürfen in beliebiger Reihenfolge stehen.",
        proof.cards.map((c, i) => `${i + 1}. ${Array.isArray(c) ? c.join(" und ") + " (beliebige Reihenfolge)" : c}`).join(" · ")),
      step("Ordne jeder Aussage die passende Begründung zu.", [matchNode(rng, proof.pairs.map((p) => ({ left: p.stmt, right: p.reason })), extra)],
        "Welche Regel über Winkel, Seiten oder kongruente Dreiecke steckt hinter jeder Aussage?",
        proof.pairs.map((p) => `${p.stmt}: ${p.reason}`).join(" · ")),
    ],
  };
}

// beweis-gegenbeispiel ----------------------------------------------------------------------

interface ShapeProps { [key: string]: boolean }
interface Shape { name: string; pts: Pt[]; props: ShapeProps; marks?: FigureItem[] }

function quadShape(rng: Rng, name: string): Shape {
  let pts: Pt[] = [];
  const p: ShapeProps = { sides: false, right: false, twoPar: false, perp: false, eqDiag: false, axis: false, onePar: false, square: false, rect: false, rhombus: false, kite: false, para: false };
  switch (name) {
    case "Quadrat": { const s = pick(rng, [3, 3.5, 4]); pts = [[0, 0], [s, 0], [s, -s], [0, -s]]; Object.assign(p, { sides: true, right: true, twoPar: true, perp: true, eqDiag: true, axis: true, onePar: true, square: true, rect: true, rhombus: true, kite: true, para: true }); break; }
    case "Rechteck": { const w = pick(rng, [4.5, 5]), h = pick(rng, [2, 2.5, 3]); pts = [[0, 0], [w, 0], [w, -h], [0, -h]]; Object.assign(p, { right: true, twoPar: true, eqDiag: true, axis: true, onePar: true, rect: true, para: true }); break; }
    case "Raute": { const s = 3.5, a = randInt(rng, 55, 70); const D = polar([0, 0], s, a); pts = [[0, 0], [s, 0], add([s, 0], D), D]; Object.assign(p, { sides: true, twoPar: true, perp: true, axis: true, onePar: true, rhombus: true, kite: true, para: true }); break; }
    case "Parallelogramm": { const w = 4.5, s = pick(rng, [2.5, 3]), a = randInt(rng, 55, 70); const D = polar([0, 0], s, a); pts = [[0, 0], [w, 0], add([w, 0], D), D]; Object.assign(p, { twoPar: true, onePar: true, para: true }); break; }
    case "Drachenviereck": { const a = pick(rng, [1.2, 1.5]), c = pick(rng, [3.5, 4]), b = 2; pts = [[0, -a], [-b, 0], [0, c], [b, 0]]; Object.assign(p, { perp: true, axis: true, kite: true }); break; }
    case "gleichschenkliges Trapez": { const w = 5, t = pick(rng, [2, 2.5]), h = pick(rng, [2.5, 3]); pts = [[0, 0], [w, 0], [(w + t) / 2, -h], [(w - t) / 2, -h]]; Object.assign(p, { eqDiag: true, axis: true, onePar: true }); break; }
    case "Trapez": { const w = 5, t = pick(rng, [2, 2.5]), h = pick(rng, [2.5, 3]), o = pick(rng, [0.6, 1]); pts = [[0, 0], [w, 0], [o + t, -h], [o, -h]]; Object.assign(p, { onePar: true }); break; }
  }
  return { name, pts, props: p };
}

/** Markierungen am Viereck: gleich lange Seiten, rechte Winkel, parallele Seiten; Diagonalen, wenn die Behauptung sie betrifft */
function quadMarks(sh: Shape, diagonals: boolean): FigureItem[] {
  const P = sh.pts;
  const side = (i: number, extra: Partial<Extract<FigureItem, { k: "segment" }>>) => seg(P[i], P[(i + 1) % 4], extra);
  const rights = () => [0, 1, 2, 3].map((i) => rightMark(P[i], P[(i + 1) % 4], P[(i + 3) % 4]));
  const out: FigureItem[] = [];
  switch (sh.name) {
    case "Quadrat": out.push(...[0, 1, 2, 3].map((i) => side(i, { ticks: 1 })), ...rights()); break;
    case "Rechteck": out.push(side(0, { ticks: 1 }), side(2, { ticks: 1 }), side(1, { ticks: 2 }), side(3, { ticks: 2 }), ...rights()); break;
    case "Raute": out.push(...[0, 1, 2, 3].map((i) => side(i, { ticks: 1 }))); break;
    case "Parallelogramm": out.push(side(0, { parallel: 1 }), side(2, { parallel: 1 }), side(1, { parallel: 2 }), side(3, { parallel: 2 })); break;
    case "Drachenviereck": out.push(side(0, { ticks: 1 }), side(3, { ticks: 1 }), side(1, { ticks: 2 }), side(2, { ticks: 2 })); break;
    case "gleichschenkliges Trapez": out.push(side(0, { parallel: 1 }), side(2, { parallel: 1 }), side(1, { ticks: 1 }), side(3, { ticks: 1 })); break;
    case "Trapez": out.push(side(0, { parallel: 1 }), side(2, { parallel: 1 })); break;
  }
  if (diagonals) {
    const eq = !!sh.props.eqDiag;
    out.push(seg(P[0], P[2], { dashed: true, ...(eq ? { ticks: 3 as const } : {}) }), seg(P[1], P[3], { dashed: true, ...(eq ? { ticks: 3 as const } : {}) }));
    if (sh.props.perp) {
      const hit = intersect(P[0], sub(P[2], P[0]), P[1], sub(P[3], P[1]));
      if (hit) out.push(rightMark(hit.at, P[0], P[1]));
    }
  }
  return out;
}

function triShape(rng: Rng, name: string): Shape {
  const p: ShapeProps = { isoc: false, eqlat: false, right: false, obtuse: false, acute: false, axis: false, all: true };
  let angles: [number, number, number] = [60, 60, 60];
  let legs: [number, number] | null = null;
  switch (name) {
    case "gleichseitiges Dreieck": angles = [60, 60, 60]; Object.assign(p, { isoc: true, eqlat: true, acute: true, axis: true }); break;
    case "gleichschenklig-spitzwinkliges Dreieck": { const t = pick(rng, [randInt(rng, 36, 50), randInt(rng, 70, 80)]); angles = [(180 - t) / 2, (180 - t) / 2, t]; Object.assign(p, { isoc: true, acute: true, axis: true }); legs = [1, 2]; break; }
    case "gleichschenklig-rechtwinkliges Dreieck": angles = [45, 45, 90]; Object.assign(p, { isoc: true, right: true, axis: true }); legs = [1, 2]; break;
    case "gleichschenklig-stumpfwinkliges Dreieck": { const t = randInt(rng, 110, 130); angles = [(180 - t) / 2, (180 - t) / 2, t]; Object.assign(p, { isoc: true, obtuse: true, axis: true }); legs = [1, 2]; break; }
    case "rechtwinkliges Dreieck": { const x = randInt(rng, 28, 36); angles = [x, 90 - x, 90]; Object.assign(p, { right: true }); break; }
    case "stumpfwinkliges Dreieck": { const t = randInt(rng, 110, 125), x = randInt(rng, 18, 24); angles = [x, 180 - t - x, t]; Object.assign(p, { obtuse: true }); break; }
    case "spitzwinkliges Dreieck": angles = pick(rng, [[50, 60, 70], [48, 75, 57], [65, 52, 63]] as [number, number, number][]); Object.assign(p, { acute: true }); break;
  }
  const pts = triangleFromAngles(angles[0], angles[1], 5);
  const marks: FigureItem[] = [];
  if (name === "gleichseitiges Dreieck") marks.push(seg(pts[0], pts[1], { ticks: 1 }), seg(pts[1], pts[2], { ticks: 1 }), seg(pts[2], pts[0], { ticks: 1 }));
  else if (legs) marks.push(seg(pts[0], pts[2], { ticks: 1 }), seg(pts[1], pts[2], { ticks: 1 }));
  if (angles[2] === 90) marks.push(rightMark(pts[2], pts[0], pts[1]));
  return { name, pts, props: p, marks };
}

const QUAD_NAMES = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachenviereck", "gleichschenkliges Trapez", "Trapez"];
const TRI_NAMES = ["gleichseitiges Dreieck", "gleichschenklig-spitzwinkliges Dreieck", "gleichschenklig-rechtwinkliges Dreieck", "gleichschenklig-stumpfwinkliges Dreieck", "rechtwinkliges Dreieck", "stumpfwinkliges Dreieck", "spitzwinkliges Dreieck"];

interface Claim { text: string; P: string; Q: string; notQ?: boolean; pWord: string; qWord: string }
const QUAD_CLAIMS: Claim[] = [
  { text: "Jedes Viereck mit vier gleich langen Seiten ist ein Quadrat.", P: "sides", Q: "square", pWord: "hat vier gleich lange Seiten", qWord: "ist aber kein Quadrat" },
  { text: "Jedes Viereck mit vier rechten Winkeln ist ein Quadrat.", P: "right", Q: "square", pWord: "hat vier rechte Winkel", qWord: "ist aber kein Quadrat" },
  { text: "Jedes Viereck mit zwei Paaren paralleler Seiten ist ein Rechteck.", P: "twoPar", Q: "rect", pWord: "hat zwei Paare paralleler Seiten", qWord: "ist aber kein Rechteck" },
  { text: "Jedes Viereck, dessen Diagonalen senkrecht aufeinander stehen, ist eine Raute.", P: "perp", Q: "rhombus", pWord: "hat senkrechte Diagonalen", qWord: "ist aber keine Raute" },
  { text: "Jedes Viereck mit gleich langen Diagonalen ist ein Rechteck.", P: "eqDiag", Q: "rect", pWord: "hat gleich lange Diagonalen", qWord: "ist aber kein Rechteck" },
  { text: "Jedes Viereck mit einer Symmetrieachse ist ein Drachenviereck.", P: "axis", Q: "kite", pWord: "hat eine Symmetrieachse", qWord: "ist aber kein Drachenviereck (die Achse geht durch keine Ecke)" },
  { text: "Jedes Viereck mit einem Paar paralleler Seiten ist ein Parallelogramm.", P: "onePar", Q: "para", pWord: "hat parallele Seiten", qWord: "ist aber kein Parallelogramm" },
  { text: "Jedes Parallelogramm hat eine Symmetrieachse.", P: "para", Q: "axis", pWord: "ist ein Parallelogramm", qWord: "hat aber keine Symmetrieachse" },
];
const TRI_CLAIMS: Claim[] = [
  { text: "Jedes gleichschenklige Dreieck ist gleichseitig.", P: "isoc", Q: "eqlat", pWord: "ist gleichschenklig", qWord: "aber nicht gleichseitig" },
  { text: "Jedes Dreieck mit einer Symmetrieachse ist gleichseitig.", P: "axis", Q: "eqlat", pWord: "hat eine Symmetrieachse", qWord: "ist aber nicht gleichseitig" },
  { text: "Kein rechtwinkliges Dreieck hat eine Symmetrieachse.", P: "right", Q: "axis", notQ: true, pWord: "ist rechtwinklig", qWord: "hat aber eine Symmetrieachse" },
  { text: "Jedes gleichschenklige Dreieck ist spitzwinklig.", P: "isoc", Q: "acute", pWord: "ist gleichschenklig", qWord: "aber nicht spitzwinklig" },
  { text: "Kein stumpfwinkliges Dreieck ist achsensymmetrisch.", P: "obtuse", Q: "axis", notQ: true, pWord: "ist stumpfwinklig", qWord: "aber achsensymmetrisch" },
  { text: "Bei jedem Dreieck liegt der Umkreismittelpunkt im Innern.", P: "all", Q: "acute", pWord: "", qWord: "ist nicht spitzwinklig, sein Umkreismittelpunkt liegt also nicht im Innern" },
  { text: "Jedes rechtwinklige Dreieck ist gleichschenklig.", P: "right", Q: "isoc", pWord: "ist rechtwinklig", qWord: "aber nicht gleichschenklig" },
  { text: "Jedes spitzwinklige Dreieck ist gleichschenklig.", P: "acute", Q: "isoc", pWord: "ist spitzwinklig", qWord: "aber nicht gleichschenklig" },
  { text: "Ein gleichschenkliges Dreieck hat nie einen rechten Winkel.", P: "isoc", Q: "right", notQ: true, pWord: "ist gleichschenklig", qWord: "hat aber einen rechten Winkel" },
];

/** Zwei kongruente Dreiecke zusammengelegt (Stufe 3) */
function composite(rng: Rng, kind: string): Shape {
  const props: ShapeProps = { sym: false, para: false, quad: true, rect: false };
  let outline: Pt[] = [], glue: [Pt, Pt] = [[0, 0], [0, 0]];
  const rights: FigureItem[] = [];
  if (kind === "kiteAcute" || kind === "paraAcute") {
    const [P, Q, R] = triangleFromAngles(pick(rng, [52, 58]), pick(rng, [70, 76]), 4.5);
    glue = [P, Q];
    if (kind === "kiteAcute") { const F = foot(R, P, Q); const R2 = sub(mul(F, 2), R); outline = [P, R, Q, R2]; props.sym = true; }
    else { const R2 = sub(add(P, Q), R); outline = [P, R, Q, R2]; props.para = true; }
  } else {
    const a = pick(rng, [3, 3.5]), b = pick(rng, [4.5, 5]);
    const O: Pt = [0, 0], X: Pt = [b, 0], Y: Pt = [0, -a];
    if (kind === "triRight") { const X2: Pt = [-b, 0]; outline = [X2, X, Y]; glue = [O, Y]; props.sym = true; props.quad = false; rights.push(rightMark(O, X, Y)); }
    else if (kind === "rectRight") { const O2 = sub(add(X, Y), O); outline = [O, X, O2, Y]; glue = [X, Y]; Object.assign(props, { sym: true, para: true, rect: true }); rights.push(rightMark(O, X, Y), rightMark(O2, X, Y)); }
    else if (kind === "kiteRight") { const F = foot(O, X, Y); const O2 = sub(mul(F, 2), O); outline = [O, X, O2, Y]; glue = [X, Y]; props.sym = true; rights.push(rightMark(O, X, Y), rightMark(O2, X, Y)); }
    else { const X2 = sub(add(O, Y), X); outline = [O, X, Y, X2]; glue = [O, Y]; props.para = true; rights.push(rightMark(O, X, Y), rightMark(Y, X2, O)); }
  }
  return { name: kind, pts: outline, props, marks: [seg(glue[0], glue[1], { dashed: true }), ...rights] };
}

const COMP_KINDS = ["kiteAcute", "paraAcute", "triRight", "rectRight", "kiteRight", "paraRight"];
const COMP_CLAIMS: Claim[] = [
  { text: "Legt man zwei kongruente Dreiecke an einer Seite zusammen, entsteht immer eine achsensymmetrische Figur.", P: "all", Q: "sym", pWord: "", qWord: "ist nicht achsensymmetrisch" },
  { text: "Legt man zwei kongruente Dreiecke an einer Seite zusammen, entsteht immer ein Parallelogramm.", P: "all", Q: "para", pWord: "", qWord: "ist kein Parallelogramm" },
  { text: "Legt man zwei kongruente Dreiecke an einer Seite zusammen, entsteht immer ein Viereck.", P: "all", Q: "quad", pWord: "", qWord: "ist ein Dreieck, kein Viereck" },
  { text: "Legt man zwei kongruente Dreiecke an einer Seite zusammen, entsteht nie ein Rechteck.", P: "all", Q: "rect", notQ: true, pWord: "", qWord: "ist ein Rechteck" },
];

function beweisGegenbeispiel(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    const claims = level === 1 ? QUAD_CLAIMS : level === 2 ? TRI_CLAIMS : COMP_CLAIMS;
    const names = level === 1 ? QUAD_NAMES : level === 2 ? TRI_NAMES : COMP_KINDS;
    const claim = pick(rng, claims);
    const make = (n: string) => (level === 1 ? quadShape(rng, n) : level === 2 ? triShape(rng, n) : composite(rng, n));
    const shapes = names.map(make);
    if (level === 1) { const diag = ["perp", "eqDiag"].includes(claim.P) || ["perp", "eqDiag"].includes(claim.Q); shapes.forEach((sh) => { sh.marks = quadMarks(sh, diag); }); }
    if (claim.P === "axis") for (const sh of shapes) {
      if (!sh.props.axis) continue;
      const pts = sh.pts;
      let axis: [Pt, Pt];
      if (sh.name === "Raute") axis = [pts[0], pts[2]];
      else if (sh.name.startsWith("gleichseitiges") || sh.name.startsWith("gleichschenklig-")) axis = [pts[2], mid(pts[0], pts[1])];
      else { const c = centroid3(pts); axis = [[c[0], Math.min(...pts.map((q) => q[1])) - 1], [c[0], Math.max(...pts.map((q) => q[1])) + 1]]; }
      sh.marks = [...(sh.marks ?? []), seg(axis[0], axis[1], { dashed: true, color: "muted", extend: "line" })];
    }
    const isP = (s: Shape) => claim.P === "all" || !!s.props[claim.P];
    const isCE = (s: Shape) => isP(s) && (claim.notQ ? !!s.props[claim.Q] : !s.props[claim.Q]);
    const ce = shapes.filter(isCE);
    const non = shapes.filter((s) => !isCE(s));
    if (!ce.length || non.length < 3) continue;
    const chosenCE = pick(rng, ce);
    const confirm = non.filter(isP);
    const others = confirm.length && rng() < 0.8 ? [pick(rng, confirm), ...sample(rng, non, 5)] : sample(rng, non, 3);
    const three = [...new Set(others)].slice(0, 3);
    if (three.length < 3) continue;
    const shown = shuffle(rng, [chosenCE, ...three]);
    const labels = shown.map((_, i) => `Figur ${i + 1}`);
    const groups = shown.map((s, i) => {
      const c = centroid3(s.pts);
      const spin = level === 3 ? randInt(rng, 0, 3) * 90 + randInt(rng, -15, 15) : randInt(rng, -12, 12);
      const r = (q: Pt) => rot(q, c, spin);
      const moved = (items: FigureItem[]) => items.map((it) => {
        if (it.k === "segment") return { ...it, from: r(it.from), to: r(it.to) };
        if (it.k === "right-angle") return { ...it, at: r(it.at), a: r(it.a), b: r(it.b) };
        return it;
      });
      const pts = s.pts.map(r);
      const low = Math.max(...pts.map((q) => q[1]));
      const cx = (Math.min(...pts.map((q) => q[0])) + Math.max(...pts.map((q) => q[0]))) / 2;
      return [poly(pts), ...moved(s.marks ?? []), txt([cx, low + 1.4], `Figur ${i + 1}`)] as FigureItem[];
    });
    const right = labels[shown.indexOf(chosenCE)];
    const optionLabels = labels;
    const rightOpt = optionLabels[shown.indexOf(chosenCE)];
    const n = shown.indexOf(chosenCE) + 1;
    const why = level === 3
      ? `${right} besteht aus zwei kongruenten Dreiecken und ${claim.qWord}. Also ist die Behauptung falsch.`
      : `Figur ${n} (${chosenCE.name}) ${claim.pWord ? claim.pWord + ", " : ""}${claim.qWord}. Also ist die Behauptung falsch.`;
    return {
      intro: [text("Behauptung: ", { bold: claim.text })],
      steps: [step("Welche Figur ist ein Gegenbeispiel zu dieser Behauptung?", [figure(arrange(groups, 2, 2), { margin: 1.2 }), { t: "choice", options: optionLabels, answer: [optionLabels.indexOf(rightOpt)] }],
        level === 3 ? "Ein Gegenbeispiel erfüllt die Voraussetzung, aber nicht die Behauptung." : "Ein Gegenbeispiel erfüllt die Voraussetzung, aber nicht die Behauptung. Prüfe bei jeder Figur zuerst die Markierungen, dann die Behauptung.",
        why)],
    };
  }
  throw new Error("beweis-gegenbeispiel");
}

// ===========================================================================
// Konstruieren mit dem Zirkel (CircleGap) und Schnittpunkte setzen (place in figure)
// Kästchen = 5 mm, y nach unten. Das Kind schlägt die Kreise selbst; Punkte rasten auf Schnittpunkte.
// ===========================================================================

const unitV = (v: Pt): Pt => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; };
const perpV = (v: Pt): Pt => [-v[1], v[0]];
/** Kästchen → „3,5 cm“ */
const cmB = (boxes: number) => `${fmt(Math.round(boxes * 5) / 10)} cm`;
/** Länge in Kästchen auf eine Nachkommastelle, für Tipps */
const boxLen = (boxes: number) => fmt(Math.round(boxes * 10) / 10);
/** auf das Radius-Raster (0,2 Kästchen = 1 mm) aufrunden */
const up02 = (x: number) => Math.ceil(x * 5 - 1e-9) / 5;
/** Schnittpunkte zweier Kreise */
function circleX(c1: Pt, r1: number, c2: Pt, r2: number): Pt[] {
  const d = dist(c1, c2);
  if (d < 1e-9 || d > r1 + r2 || d < Math.abs(r1 - r2)) return [];
  const x = (d * d + r1 * r1 - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - x * x));
  const u = unitV(sub(c2, c1)), n = perpV(u);
  const base = add(c1, mul(u, x));
  return [add(base, mul(n, h)), add(base, mul(n, -h))];
}
/** Gerade durch P und Q (als lange Strecke, zählt für die Rastung als unendliche Gerade) */
const lineItem = (P: Pt, Q: Pt, extra: Partial<Extract<FigureItem, { k: "segment" }>> = {}): FigureItem => seg(P, Q, { extend: "line", color: "accent", ...extra });
const circleGap = (center: Pt, r: number, label: string, extra: Partial<CircleGap> = {}): CircleGap => ({ gap: "circle", center: rp(center), r: r3(r), label, ...extra });
const ptGap = (label: string, answer: Pt, extra: Partial<GridPointGap> = {}): GridPointGap => ({ gap: "gridpoint", label, answer: rp(answer), ...extra });
/** Seite eines Punkts relativ zur Strecke AB in Worten (oberhalb/unterhalb bzw. links/rechts) */
function sideWords(A: Pt, B: Pt): [string, string] {
  const d = sub(B, A);
  return Math.abs(d[0]) >= Math.abs(d[1]) ? ["oberhalb", "unterhalb"] : ["links", "rechts"];
}
/** Ordnet zwei Punkte nach sideWords: zuerst oberhalb bzw. links */
function bySide(A: Pt, B: Pt, p: Pt, q: Pt): [Pt, Pt] {
  const d = sub(B, A);
  const firstIsP = Math.abs(d[0]) >= Math.abs(d[1]) ? p[1] < q[1] : p[0] < q[0];
  return firstIsP ? [p, q] : [q, p];
}

interface CFig { items: FigureItem[]; compass?: CircleGap[]; place?: GridPointGap[]; angle?: AngleGap; tool?: boolean; extra?: Pt[]; /** fester Ausschnitt für alle Schritte eines Blocks */ frame?: Pt[] }

/** Konstruktions-Zeichnung: verschiebt alles (auch Zirkel, Punkte, Winkel) um ganze Kästchen, damit Gitterpunkte bleiben */
function cfig(f: CFig, margin = 1.5): Content {
  const [bx0, by0, bx1, by1] = bounds(f.items);
  const pts: Pt[] = f.frame ?? [[bx0, by0], [bx1, by1], ...(f.extra ?? []), ...(f.place ?? []).map((g) => g.answer), ...(f.angle ? [f.angle.at, f.angle.from] : [])];
  const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
  const x1 = Math.max(...pts.map((p) => p[0])), y1 = Math.max(...pts.map((p) => p[1]));
  const dx = Math.round(margin - x0), dy = Math.round(margin - y0);
  const sh = (p: Pt): Pt => rp([p[0] + dx, p[1] + dy]);
  const node: Extract<Content, { t: "figure" }> = { t: "figure", width: Math.ceil(x1 + dx + margin), height: Math.ceil(y1 + dy + margin), grid: true, items: moveItems(f.items, dx, dy) };
  if (f.tool) node.tool = "geodreieck";
  if (f.compass?.length) node.compass = f.compass.map((c) => ({ ...c, center: sh(c.center) }));
  // frei wählbarer Radius (okRange, zwei gleich große Kreise): obere Grenze so, dass beide Schnittpunkte im Bild (antippbar) bleiben
  if (node.compass?.length === 2 && node.compass.every((c) => c.okRange)) {
    const [c0, c1] = node.compass;
    const half = dist(c0.center, c1.center) / 2, m = mid(c0.center, c1.center), n = perpV(unitV(sub(c1.center, c0.center)));
    let hi = c0.okRange![0];
    for (let r = Math.ceil(c0.okRange![0] * 5) / 5; r <= c0.okRange![1] + 1e-9; r = Math.round((r + 0.2) * 100) / 100) {
      const h = Math.sqrt(Math.max(r * r - half * half, 0));
      const inside = [1, -1].every((sg) => { const q = add(m, mul(n, sg * h)); return q[0] >= 0.2 && q[1] >= 0.2 && q[0] <= node.width! - 0.2 && q[1] <= node.height! - 0.2; });
      if (!inside) break;
      hi = r;
    }
    node.compass.forEach((c) => { c.okRange = [c.okRange![0], hi]; });
  }
  if (f.place?.length) node.place = f.place.map((g) => {
    const out: GridPointGap = { ...g, answer: sh(g.answer) };
    if (g.accept) out.accept = g.accept.map(sh);
    if (g.onLine) out.onLine = [sh(g.onLine[0]), sh(g.onLine[1])];
    if (g.awayFrom) out.awayFrom = g.awayFrom.map(sh);
    if (g.rayFrom) out.rayFrom = [sh(g.rayFrom[0]), sh(g.rayFrom[1])];
    if (g.mistakes) out.mistakes = g.mistakes.map((m) => ({ ...m, at: sh(m.at) }));
    return out;
  });
  if (f.angle) node.angle = { ...f.angle, at: sh(f.angle.at), from: sh(f.angle.from) };
  return node;
}

/** Strecke AB mit Gitter-Endpunkten */
const SEG_VECS: Pt[] = [[8, 0], [10, 0], [0, 8], [0, 10], [6, 4], [4, 6], [8, 2], [2, 8], [6, -4], [8, -2], [7, 3], [3, 7], [6, -6], [6, 6], [8, 4], [4, -8], [9, 2], [2, -9]];
const SEG_VECS_INT: Pt[] = [[8, 0], [0, 8], [12, 0], [0, 12], [8, 6], [6, 8], [8, -6], [6, -8], [10, 0], [0, 10], [6, 0], [0, 6], [14, 0], [0, 14], [16, 0], [0, 16]];

/** Schritt „Mittelsenkrechte mit frei gewähltem Radius konstruieren“: Kreise um X und Y, Schnittpunkte n1, n2 */
/** Schnittpunkte der größten erlaubten Kreise (für den Bildausschnitt) */
const bisectorFar = (X: Pt, Y: Pt): Pt[] => { const r = up02(dist(X, Y) / 2 + 3.5); return circleX(X, r, Y, r); };
/**
 * Erlaubter Radius bei frei gewählten gleich großen Kreisen um zwei Punkte mit halbem Abstand `half`: jeder Radius mit zwei Schnittpunkten
 * (ab half + 0,2), nach oben so weit, dass beide Schnittpunkte noch im Bild liegen (Rahmen richtet sich nach rFrame). Der sichtbare
 * rMin/rMax bleibt unverändert (Fingerabdruck), die Prüfung nutzt okRange.
 */
function radiusRange(half: number, rFrame: number): Pick<CircleGap, "okRange" | "radiusLow" | "radiusHigh"> {
  const hFrame = Math.sqrt(Math.max(rFrame * rFrame - half * half, 0));
  return {
    okRange: [half + 0.2, Math.max(rFrame, Math.floor(Math.sqrt((hFrame + 2) ** 2 + half * half) * 5) / 5)],
    radiusLow: "Der Radius ist zu klein: die beiden Kreise schneiden sich kaum. Wähle ihn größer als die halbe Strecke.",
    radiusHigh: "Der Radius ist zu groß: die Schnittpunkte liegen außerhalb des Bildes. Wähle einen kleineren Radius.",
  };
}
/** Rahmen: Punkte plus Rand für Kreise mit Radius r um c */
const around = (c: Pt, r: number): Pt[] => [add(c, [-r, -r]), add(c, [r, r])];

function bisectorStep(items: FigureItem[], X: Pt, Y: Pt, nX: string, nY: string, n1: string, n2: string, instruction: string, frame?: Pt[], errors: { p?: GridPointGap["mistakes"]; q?: GridPointGap["mistakes"] } = {}) {
  const len = dist(X, Y);
  const rMin = up02(len / 2 + 0.6), rMax = up02(len / 2 + 3.5);
  const rm = up02(len / 2 + 1.8);
  const [I1, I2] = circleX(X, rm, Y, rm);
  const Mxy = mid(X, Y), n = perpV(unitV(sub(Y, X)));
  const onLine: [Pt, Pt] = [rp(add(Mxy, mul(n, -10))), rp(add(Mxy, mul(n, 10)))];
  const content = cfig({
    items, frame, extra: circleX(X, rMax, Y, rMax),
    compass: [circleGap(X, rm, `Kreis um ${nX}`, { rMin, rMax, ...radiusRange(len / 2, rMax) }), circleGap(Y, rm, `Kreis um ${nY}`, { rMin, rMax, ...radiusRange(len / 2, rMax), sameRadiusAs: 0 })],
    place: [
      ptGap(n1, I1, { onLine, onCircles: [0, 1], distinctFrom: [1], ...(errors.p ? { mistakes: errors.p } : {}) }),
      ptGap(n2, I2, { onLine, onCircles: [0, 1], distinctFrom: [0], ...(errors.q ? { mistakes: errors.q } : {}) }),
    ],
  });
  return {
    step: step(instruction, [content],
      `Öffne den Zirkel weiter als die halbe Strecke ${nX}${nY}. Bei ${nX} und ${nY} bleibt die Einstellung gleich.`,
      `Die Kreise um ${nX} und ${nY} mit gleichem Radius schneiden sich in zwei Punkten. Beide sind von ${nX} und ${nY} gleich weit entfernt, liegen also auf der Mittelsenkrechten von ${nX}${nY}. Die App zeichnet die Gerade durch die beiden Schnittpunkte ein.`),
    I1, I2,
  };
}

// mittelsenkrechte-konstruieren -----------------------------------------------------------

function msKonstruieren(level: Level, rng: Rng): Draft {
  const turn = (v: Pt): Pt => pick(rng, [v, [-v[1], v[0]], [-v[0], -v[1]], [v[1], -v[0]]] as Pt[]);
  const [nA, nB] = pick(rng, [["A", "B"], ["C", "D"], ["D", "E"], ["E", "F"], ["G", "H"], ["K", "L"], ["S", "T"], ["X", "Y"]]);
  const AB = nA + nB;
  const A: Pt = [0, 0];
  if (level === 1) {
    const v = turn(pick(rng, SEG_VECS));
    const B = add(A, v);
    const len = dist(A, B);
    const rb = Math.ceil(len / 2) + randInt(rng, 1, 3);
    const [I1, I2] = circleX(A, rb, B, rb);
    const [P, Q] = bySide(A, B, I1, I2);
    const [w1, w2] = sideWords(A, B);
    const items: FigureItem[] = [seg(A, B), pt(A, nA), pt(B, nB)];
    return {
      steps: [workedStep(step(
        `Zeichne um ${nA} und um ${nB} je einen Kreis mit dem Radius ${cmB(rb)}. Setze dann die Schnittpunkte P (${w1} von ${AB}) und Q (${w2} von ${AB}).`,
        [cfig({ items, tool: true, extra: [P, Q, add(A, [-rb, 0]), add(B, [rb, 0])], compass: [circleGap(A, rb, `Kreis um ${nA}`), circleGap(B, rb, `Kreis um ${nB}`, { sameRadiusAs: 0 })], place: [
          ptGap("P", P, { tolerance: 0.35, mistakes: [{ at: Q, message: `Das ist der andere Schnittpunkt. Richtig konstruiert – aber P liegt ${w1} von ${AB}.` }] }),
          ptGap("Q", Q, { tolerance: 0.35, mistakes: [{ at: P, message: `Das ist der andere Schnittpunkt. Richtig konstruiert – aber Q liegt ${w2} von ${AB}.` }] }),
        ] })],
        `Rechne ${cmB(rb)} in Kästchen um: 1 cm sind 2 Kästchen. Stelle den Zirkel auf dieses Maß ein und zeichne den Kreis um ${nA}.`,
        `Beide Kreise haben den Radius ${cmB(rb)} (${rb} Kästchen). Die Gerade durch ihre Schnittpunkte P und Q ist die Mittelsenkrechte von ${AB}.`,
      ), [
        { title: "Radius abzählen", text: `${cmB(rb)} sind ${rb} Kästchen.`, calc: [`1 cm = 2 Kästchen`] },
        { title: "Kreise schlagen", text: `Zeichne gleiche Kreise um ${nA} und ${nB}.`, calc: [] },
        { title: "Schnittpunkte", text: `Die Schnittpunkte P und Q liegen auf der Mittelsenkrechten von ${AB}.`, calc: [] },
      ])],
    };
  }
  if (level === 2) {
    const v = turn(pick(rng, SEG_VECS));
    const B = add(A, v);
    const b = bisectorStep([seg(A, B), pt(A, nA), pt(B, nB)], A, B, nA, nB, "P", "Q",
      `Konstruiere die Mittelsenkrechte von ${AB}: Zeichne um ${nA} und um ${nB} Kreise mit gleichem Radius, den du selbst wählst. Setze die beiden Schnittpunkte P und Q.`, undefined, {
        p: [{ at: A, message: `${nA} ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise.` }],
        q: [{ at: B, message: `${nB} ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise.` }],
      });
    return { steps: [workedStep({ ...b.step, hint: `Halbiere ${AB} im Kopf. Wähle dann um ${nA} und ${nB} denselben Radius, der größer als diese Hälfte ist.`, hintRetry: `${AB} ist etwa ${boxLen(dist(A, B))} Kästchen lang, die Hälfte ist ${boxLen(dist(A, B) / 2)}. Wähle einen Radius darüber und stelle ihn um ${nA} und ${nB} gleich ein.` }, [
      { title: "Radius wählen", text: `Wähle einen Radius größer als die halbe Strecke ${AB}. Um ${nA} und ${nB} derselbe Radius.`, calc: [] },
      { title: "Schnittpunkte", text: "Die beiden Kreise schneiden sich in P und Q.", calc: [] },
      { title: "Mittelsenkrechte", text: "Die Gerade durch P und Q ist die Mittelsenkrechte von AB: gleiche Abstände zu A und B.", calc: [] },
    ])] };
  }
  // Stufe 3: Strecke vierteln (zweimal Mittelsenkrechte)
  const v = turn(pick(rng, SEG_VECS_INT));
  const B = add(A, v);
  const len = dist(A, B);
  const base: FigureItem[] = [seg(A, B), pt(A, nA), pt(B, nB)];
  const M = mid(A, B);
  const frame = [A, B, ...bisectorFar(A, B), ...bisectorFar(A, M)];
  const s1 = bisectorStep(base, A, B, nA, nB, "P", "Q", `Zeichne um ${nA} und um ${nB} Kreise mit gleichem Radius und setze ihre Schnittpunkte P und Q.`, frame, {
    p: [{ at: A, message: `${nA} ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise.` }],
    q: [{ at: B, message: `${nB} ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise.` }],
  });
  const withPQ: FigureItem[] = [...base, lineItem(s1.I1, s1.I2), pt(s1.I1, "P"), pt(s1.I2, "Q")];
  const s3 = bisectorStep([...withPQ, pt(M, "M")], A, M, nA, "M", "R", "S", `Zeichne um ${nA} und um M Kreise mit gleichem Radius und setze ihre Schnittpunkte R und S.`, frame, {
    q: [{ at: M, message: "M ist ein gegebener Punkt, kein Schnittpunkt der Kreise." }],
  });
  const V = mid(A, M);
  const quarter = Math.round((len / 8) * 100) / 100;
  return {
    intro: [text(`Die Strecke ${AB} ist ${cmB(len)} lang. Sie soll nur mit Zirkel und Lineal geviertelt werden.`)],
    steps: [
      workedStep({ ...s1.step, hintRetry: `${AB} ist ${cmB(len)} lang, die Hälfte ist ${cmB(len / 2)}. Wähle einen Radius darüber und stelle ihn um ${nA} und ${nB} gleich ein.` }, [
        { title: "Kreise schlagen", text: `Gleiche Kreise um ${nA} und ${nB} schneiden sich in P und Q.`, calc: [] },
        { title: "Mittelsenkrechte", text: `Die Gerade PQ steht senkrecht auf ${AB} und geht durch die Mitte von ${AB}.`, calc: [] },
      ]),
      workedStep(step(`Die Gerade PQ ist die Mittelsenkrechte von ${AB}. Setze ihren Schnittpunkt M mit ${AB}.`, [cfig({ items: withPQ, frame, place: [ptGap("M", M, { tolerance: 0.15, mistakes: [
        { at: A, message: `${nA} ist eine Ecke der Strecke, nicht ihre Mitte.` },
        { at: B, message: `${nB} ist eine Ecke der Strecke, nicht ihre Mitte.` },
      ] })] })],
        `Tippe auf die Stelle, an der sich PQ und ${AB} kreuzen.`, `M ist die Mitte von ${AB}. ${nA}M ist halb so lang wie ${AB}.`), [
        { title: "Schnittpunkt", text: `PQ kreuzt ${AB} in M.`, calc: [`M = ${co(rp(M))}`] },
        { title: "Hälfte", text: `${nA}M ist halb so lang wie ${AB}.`, calc: [`${nA}M = ${fmt(len / 2)} cm`] },
      ]),
      workedStep({ ...s3.step, hintRetry: `${nA}M ist ${cmB(len / 2)} lang, die Hälfte ist ${cmB(len / 4)}. Wähle einen Radius darüber und stelle ihn um ${nA} und M gleich ein.` }, [
        { title: "Noch einmal halbieren", text: `Gleiche Kreise um ${nA} und M schneiden sich in R und S.`, calc: [] },
        { title: "Mittelsenkrechte", text: `RS steht senkrecht auf ${nA}M und geht durch dessen Mitte.`, calc: [] },
      ]),
      workedStep({ ...step(`Die Gerade RS schneidet ${AB} in V. Setze V und gib die Länge von ${nA}V an.`, [cfig({ items: [...withPQ, pt(M, "M"), lineItem(s3.I1, s3.I2), pt(s3.I1, "R"), pt(s3.I2, "S")], frame, place: [ptGap("V", V, { tolerance: 0.15, mistakes: [
        { at: M, message: "M ist die Mitte von AB. V halbiert die Strecke AM noch einmal." },
        { at: A, message: `${nA} ist eine Ecke der Strecke.` },
      ] })] }),
        text(`${nA}V = `, num(quarter, { unit: "cm", decimal: true, mistakes: [mistake(Math.round((len / 4) * 100) / 100, `Das ist ${nA}M, die Hälfte von ${AB}. V halbiert ${nA}M noch einmal.`)] }))],
        `RS ist die Mittelsenkrechte von ${nA}M. Welcher Teil von ${AB} ist dann ${nA}V?`,
        `V ist die Mitte von ${nA}M, also ist ${nA}V ein Viertel von ${AB}: ${cmB(len)} : 4 = ${fmt(quarter)} cm.`),
        hintRetry: `${nA}M ist halb so lang wie ${AB}, also ${cmB(len / 2)}. RS halbiert ${nA}M noch einmal, wie lang ist ${nA}V?`,
      }, [
        { title: "Vierteln", text: `RS ist die Mittelsenkrechte von ${nA}M; V ist die Mitte von ${nA}M.`, calc: [] },
        { title: "Länge angeben", text: `${nA}V ist ein Viertel von ${AB}.`, calc: [`${cmB(len)} : 4 = ${fmt(quarter)} cm`] },
      ]),
    ],
  };
}

// winkelhalbierende-konstruieren -----------------------------------------------------------

function whKonstruieren(level: Level, rng: Rng): Draft {
  const S: Pt = [0, 0];
  const a = level === 1 ? randInt(rng, 35, 80) : level === 2 ? randInt(rng, 100, 150) : randInt(rng, 60, 140);
  const d0 = randInt(rng, -20, 30);
  const Lg = 10;
  const E1 = polar(S, Lg, d0), E2 = polar(S, Lg, d0 + a);
  const base: FigureItem[] = [seg(S, E1), seg(S, E2), arcMark(S, E1, E2, "α", { r: 1.3 }), pt(S, "S")];
  const r1 = level === 1 ? randInt(rng, 4, 6) : 5;
  const P = polar(S, r1, d0), Q = polar(S, r1, d0 + a);
  const bis = unitV(add(unitV(sub(E1, S)), unitV(sub(E2, S))));
  const onBis: [Pt, Pt] = [rp(add(S, mul(bis, -12))), rp(add(S, mul(bis, 12)))];
  const pq = dist(P, Q);
  const farOf = (X: Pt, Y: Pt) => { const r = up02(dist(X, Y) / 2 + 4); return circleX(X, r, Y, r).sort((x, y) => dist(y, S) - dist(x, S))[0]; };
  const Wq = polar(S, r1, d0 + a / 2);
  const frame = [S, E1, E2, farOf(P, Q), farOf(P, Wq), polar(S, r1 + 0.5, d0 - 90), polar(S, r1 + 0.5, d0 + a + 90)];
  // Schritt 1: Kreis um S, Schnittpunkte mit den Schenkeln
  const step1 = level === 1
    ? step(`Zeichne um S einen Kreis mit dem Radius ${cmB(r1)}. Setze seine Schnittpunkte P und Q mit den Schenkeln.`,
      [cfig({ items: base, tool: true, compass: [circleGap(S, r1, "Kreis um S")], place: [ptGap("P", P, { tolerance: 0.3 }), ptGap("Q", Q, { tolerance: 0.3 })], frame })],
      `Rechne ${cmB(r1)} in Kästchen um: 1 cm sind 2 Kästchen. Stich in S ein und zeichne den Kreis mit diesem Radius.`,
      `Der Kreis um S schneidet die Schenkel in P und Q. SP und SQ sind gleich lang.`)
    : step(`Zeichne um S einen Kreis mit dem Radius ${cmB(r1)}. Setze seine Schnittpunkte P und Q mit den Schenkeln.`,
      [cfig({ items: base, compass: [circleGap(S, r1, "Kreis um S")], place: [ptGap("P", P, { onLine: [rp(S), rp(E1)], onCircles: [0], awayFrom: [rp(S)], rayFrom: [rp(S), rp(E1)], distinctFrom: [1] }), ptGap("Q", Q, { onLine: [rp(S), rp(E2)], onCircles: [0], awayFrom: [rp(S)], rayFrom: [rp(S), rp(E2)], distinctFrom: [0] })], frame })],
      `Rechne ${cmB(r1)} in Kästchen um: 1 cm sind 2 Kästchen. Zieh den Radius dann von S aus ab.`, "Der Kreis um S schneidet die Schenkel in P und Q. SP und SQ sind gleich lang.");
  // Schritt 2: gleich große Kreise um P und Q
  const withPQ: FigureItem[] = [...base, pt(P, "P"), pt(Q, "Q")];
  let step2;
  let T: Pt;
  let notInside2: Pt[] = [rp(S)];
  if (level === 1) {
    const r2 = Math.max(r1 - 1, Math.ceil(pq / 2) + 1);
    const cand = circleX(P, r2, Q, r2);
    const [far, near] = cand.sort((x, y) => dist(y, S) - dist(x, S));
    T = far;
    // S selbst (bei r₂ = r₁) und ein Schnittpunkt hinter dem Scheitel gelten nicht als „im Innern des Winkels“
    const bisDirL = unitV(add(unitV(sub(E1, S)), unitV(sub(E2, S))));
    const notInside: Pt[] = [rp(S)];
    if (dot(sub(near, S), bisDirL) <= 0.5) notInside.push(rp(near));
    step2 = {
      ...step(`Zeichne um P und um Q je einen Kreis mit dem Radius ${cmB(r2)}. Setze den Schnittpunkt T im Innern des Winkels.`,
        [cfig({ items: withPQ, tool: true, compass: [circleGap(P, r2, "Kreis um P"), circleGap(Q, r2, "Kreis um Q", { sameRadiusAs: 0 })], place: [ptGap("T", T, { tolerance: 0.35, accept: [rp(near)], onCircles: [0, 1], awayFrom: notInside, rayFrom: [rp(S), rp(add(S, bis))] })], frame })],
        `Zieh ${r2} Kästchen auf und zeichne den Kreis um P. Stich dann mit demselben Radius in Q ein.`,
        "T ist von P und Q gleich weit entfernt. Der Strahl von S durch T ist die Winkelhalbierende von α. Die App zeichnet den Strahl durch T ein."),
      hintRetry: `P und Q liegen etwa ${boxLen(pq)} Kästchen auseinander, die Hälfte ist ${boxLen(pq / 2)}. Der Radius ${r2} Kästchen ist größer, nimm ihn für beide Kreise.`,
    };
  } else {
    const rMin = up02(pq / 2 + 0.6), rMax = up02(pq / 2 + 4);
    const rm = up02(pq / 2 + 2);
    const cands = circleX(P, rm, Q, rm).sort((x, y) => dist(y, S) - dist(x, S));
    T = cands[0];
    notInside2 = [rp(S), ...cands.filter((c) => dot(sub(c, S), bis) <= 0.5).map(rp)];
    step2 = {
      ...step("Zeichne um P und um Q Kreise mit gleichem Radius, die sich im Innern des Winkels schneiden. Setze den Schnittpunkt T.",
        [cfig({ items: withPQ, compass: [circleGap(P, rm, "Kreis um P", { rMin, rMax, ...radiusRange(pq / 2, rMax) }), circleGap(Q, rm, "Kreis um Q", { rMin, rMax, ...radiusRange(pq / 2, rMax), sameRadiusAs: 0 })], place: [ptGap("T", T, { onLine: onBis, tolerance: 0.15, onCircles: [0, 1], awayFrom: notInside2, rayFrom: [rp(S), rp(add(S, bis))] })], frame })],
        "Der Radius muss größer als die halbe Strecke PQ sein. Um Q brauchst du denselben Radius wie um P.",
        "T ist von P und Q gleich weit entfernt. Der Strahl von S durch T ist die Winkelhalbierende von α. Die App zeichnet den Strahl durch T ein."),
      hintRetry: `P und Q liegen etwa ${boxLen(pq)} Kästchen auseinander, die Hälfte ist ${boxLen(pq / 2)}. Wähle einen Radius darüber und stelle ihn um P und Q gleich ein.`,
    };
  }
  const intro = [text(`Konstruiere die Winkelhalbierende des Winkels α bei S${level === 3 ? " und viertele α dann" : ""}.`)];
  if (level < 3) return { intro, steps: [step1, step2] };
  // Stufe 3: Winkel vierteln – die Hälfte noch einmal halbieren
  const W = polar(S, r1, d0 + a / 2);
  const pw = dist(P, W);
  const rMin = up02(pw / 2 + 0.6), rMax = up02(pw / 2 + 4), rm = up02(pw / 2 + 2);
  const candV = circleX(P, rm, W, rm).sort((x, y) => dist(y, S) - dist(x, S));
  const V = candV[0];
  const qd = unitV(add(unitV(sub(E1, S)), bis));
  const notInsideV = [rp(S), ...candV.filter((c) => dot(sub(c, S), qd) <= 0.5).map(rp)];
  const withBis: FigureItem[] = [...base, lineItem(S, polar(S, Lg, d0 + a / 2), { extend: "ray" }), pt(P, "P"), pt(T, "T"), pt(W, "W")];
  return {
    intro,
    steps: [
      step1, step2,
      {
        ...step("Der Strahl ST halbiert α, der Kreis um S schneidet ihn in W. Halbiere jetzt den Winkel zwischen SP und SW: Zeichne gleich große Kreise um P und W und setze ihren Schnittpunkt V.",
          [cfig({ items: withBis, compass: [circleGap(P, rm, "Kreis um P", { rMin, rMax, ...radiusRange(pw / 2, rMax) }), circleGap(W, rm, "Kreis um W", { rMin, rMax, ...radiusRange(pw / 2, rMax), sameRadiusAs: 0 })], place: [ptGap("V", V, { onLine: [rp(add(S, mul(qd, -12))), rp(add(S, mul(qd, 12)))], tolerance: 0.15, onCircles: [0, 1], awayFrom: notInsideV, rayFrom: [rp(S), rp(add(S, qd))] })], frame })],
          "Das ist dieselbe Konstruktion wie eben, nur mit P und W statt P und Q.",
          `Der Strahl SV halbiert den halben Winkel. Er schließt mit SP ein Viertel von α ein.`),
        hintRetry: `P und W liegen etwa ${boxLen(pw)} Kästchen auseinander, die Hälfte ist ${boxLen(pw / 2)}. Wähle einen Radius darüber und stelle ihn um P und W gleich ein.`,
      },
      monaStep(rng, S, P, Q, base, frame),
    ],
  };
}

/** Stolperstelle: fertige Konstruktion mit ungleichen Radien um P und Q – was ist falsch? */
function monaStep(rng: Rng, S: Pt, P: Pt, Q: Pt, base: FigureItem[], frame: Pt[]) {
  const pq = dist(P, Q);
  const rP = up02(pq / 2 + 1.4), rQ = up02(pq / 2 + 3.2);
  const [Tm] = circleX(P, rP, Q, rQ).sort((x, y) => dist(y, S) - dist(x, S));
  const items: FigureItem[] = [...base, pt(P, "P"), pt(Q, "Q"), circle(P, rP, { color: "coral" }), circle(Q, rQ, { color: "coral" }), lineItem(S, Tm, { extend: "ray", color: "coral" }), pt(Tm, "T")];
  const fr = [...frame, Tm, ...around(P, rP), ...around(Q, rQ)];
  const name = pick(rng, ["Mona", "Lena", "Jonas", "Emil"]);
  return workedStep(step(`${name} wollte α halbieren und hat den Strahl ST gezeichnet. Das Ergebnis stimmt nicht. Was hat ${name} falsch gemacht?`,
    [cfig({ items, frame: fr }), singleM(rng, "Die Kreise um P und Q haben verschiedene Radien.", [
      { text: "Der Kreis um S war zu groß.", message: "Der Kreis um S liefert nur die Punkte P und Q; entscheidend sind die Kreise um P und Q." },
      { text: "Die Kreise um P und Q waren zu klein, sie schneiden sich nicht.", message: "Sie schneiden sich hier. Vergleiche stattdessen ihre Radien." },
      { text: `${name} hat P und Q falsch auf den Schenkeln gesetzt.`, message: "P und Q liegen auf den Schenkeln; prüfe die Radien der Kreise um sie." },
    ])],
    "Vergleiche die beiden Kreise um P und Q. Welche Eigenschaft muss ein Punkt T haben, damit ST den Winkel halbiert?",
    "T muss von P und Q gleich weit entfernt sein. Das klappt nur, wenn die Kreise um P und Q denselben Radius haben; hier ist der Kreis um Q größer."), [
    { title: "Eigenschaft von T", text: "Damit ST den Winkel halbiert, muss T von P und Q gleich weit entfernt sein.", calc: [] },
    { title: "Kreise vergleichen", text: "Gleich weit entfernt ist T nur bei gleich großen Kreisen um P und Q.", calc: [`Kreis um Q ist größer als der Kreis um P`] },
  ]);
}

// umkreis-konstruieren ------------------------------------------------------------------------

/** Dreieck mit Gitterecken (Figur: y nach unten), Winkel mindestens minAng */
function latticeTriangle(rng: Rng, kind: "right" | "acute" | "obtuse" | "any"): Pt[] {
  for (;;) {
    let P: Pt[];
    if (kind === "right") {
      const u = rng() < 0.6 ? pick(rng, [[1, 0], [0, 1]] as Pt[]) : pick(rng, [[2, 1], [1, 2], [-1, 2], [2, -1], [3, 1], [1, 3], [-1, 3], [3, -1]] as Pt[]);
      const slant = u[0] && u[1], steep = slant && Math.abs(u[0] * u[1]) === 3;
      const p = steep ? randInt(rng, 2, 3) : slant ? randInt(rng, 2, 4) : randInt(rng, 4, 9), q = steep ? randInt(rng, 2, 3) : slant ? randInt(rng, 2, 4) : randInt(rng, 4, 9);
      const C: Pt = [0, 0];
      const side = rng() < 0.5 ? 1 : -1;
      P = [add(C, mul(u, p)), add(C, mul([-u[1], u[0]], q * side)), C];
      if (rng() < 0.5) P = [P[1], P[0], P[2]];
    } else P = range(0, 2).map(() => [randInt(rng, 0, 11), randInt(rng, 0, 9)] as Pt);
    const ang = P.map((p, i) => angleAt(p, P[(i + 1) % 3], P[(i + 2) % 3]));
    const sides = P.map((p, i) => dist(p, P[(i + 1) % 3]));
    if (Math.min(...sides) < (kind === "right" ? 4 : 5) || Math.max(...sides) > 12 || Math.min(...ang) < 25) continue;
    if (kind === "acute" && Math.max(...ang) > 80) continue;
    if (kind === "obtuse" && (Math.max(...ang) < 100 || Math.max(...ang) > 130)) continue;
    if (kind === "any" && Math.max(...ang) > 100) continue;
    return P;
  }
}
/** Umkreismittelpunkt */
function circumcenter([A, B, C]: Pt[]): Pt {
  const hit = intersect(mid(A, B), perpV(sub(B, A)), mid(B, C), perpV(sub(C, B)));
  return hit ? hit.at : A;
}

function umkreisKonstruieren(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const tri = latticeTriangle(rng, level === 1 ? "right" : rng() < 0.5 ? "acute" : "obtuse");
    const [A, B, C] = tri;
    const U = circumcenter(tri);
    const R = dist(U, A);
    const base: FigureItem[] = [poly(tri), pt(A, "A"), pt(B, "B"), pt(C, "C")];
    const circleExtra = [A, B, C, ...around(U, R), ...bisectorFar(A, B), ...bisectorFar(B, C)];
    const s1 = bisectorStep(base, A, B, "A", "B", "P", "Q", level === 1
      ? "Konstruiere die Mittelsenkrechte der Hypotenuse AB: Zeichne um A und um B gleich große Kreise und setze ihre Schnittpunkte P und Q."
      : "Konstruiere die Mittelsenkrechte von AB: Zeichne um A und um B gleich große Kreise und setze ihre Schnittpunkte P und Q.", circleExtra, {
      p: [{ at: A, message: "A ist eine Ecke des Dreiecks, kein Schnittpunkt der Kreise." }],
      q: [{ at: B, message: "B ist eine Ecke des Dreiecks, kein Schnittpunkt der Kreise." }],
    });
    const lPQ = lineItem(s1.I1, s1.I2);
    const finalStep = (items: FigureItem[]) => workedStep(step("Zeichne den Umkreis des Dreiecks ABC.",
      [cfig({ items: [...items, pt(U, "U")], compass: [circleGap(U, R, "Umkreis")], frame: circleExtra })],
      "Stich in U ein und zieh den Radius bis zu einer Ecke auf.",
      "Der Umkreis hat den Mittelpunkt U und geht durch A, B und C."), [
      { title: "Radius ablesen", text: "Der Umkreisradius ist der Abstand von U zu einer Ecke.", calc: [`r = UA = ${fmt(r3(R))}`] },
      { title: "Kreis zeichnen", text: "Stich in U ein und ziehe den Radius bis zu einer Ecke auf.", calc: [] },
    ]);
    if (level === 1) {
      return {
        intro: [text("Das Dreieck ABC hat bei C einen rechten Winkel. Konstruiere seinen Umkreis.")],
        steps: [
          { ...s1.step, hintRetry: `AB ist etwa ${boxLen(dist(A, B))} Kästchen lang, die Hälfte ist ${boxLen(dist(A, B) / 2)}. Wähle einen größeren Radius und stelle ihn um A und B gleich ein.` },
          workedStep(step("Setze den Umkreismittelpunkt U: den Schnittpunkt der Mittelsenkrechten PQ mit der Hypotenuse AB.", [cfig({ items: [...base, lPQ], place: [ptGap("U", U, { tolerance: 0.15, mistakes: [
            { at: C, message: "C ist die Ecke mit dem rechten Winkel, nicht der Umkreismittelpunkt." },
            { at: A, message: "A ist eine Ecke des Dreiecks." },
          ] })], frame: circleExtra })],
            "Beim rechtwinkligen Dreieck liegt U auf der Hypotenuse.", "U ist die Mitte der Hypotenuse AB. Von dort sind A, B und C gleich weit entfernt. Die App zeichnet die Mittelsenkrechte PQ ein."), [
            { title: "Mittelsenkrechte", text: "PQ steht senkrecht auf der Hypotenuse AB und geht durch ihre Mitte.", calc: [] },
            { title: "Mittelpunkt", text: "Beim rechtwinkligen Dreieck liegt U auf der Mitte der Hypotenuse AB." },
          ]),
          finalStep([...base, lPQ]),
        ],
      };
    }
    const s2 = bisectorStep([...base, lPQ], B, C, "B", "C", "R", "S", "Konstruiere auch die Mittelsenkrechte von BC: Zeichne um B und um C gleich große Kreise und setze ihre Schnittpunkte R und S.", circleExtra, {
      p: [{ at: B, message: "B ist eine Ecke des Dreiecks, kein Schnittpunkt der Kreise." }],
      q: [{ at: C, message: "C ist eine Ecke des Dreiecks, kein Schnittpunkt der Kreise." }],
    });
    const lRS = lineItem(s2.I1, s2.I2);
    const uMistakesL2: NonNullable<GridPointGap["mistakes"]> = [];
    if (dist(A, U) > 0.5) uMistakesL2.push({ at: A, message: "A ist eine Ecke des Dreiecks, nicht der Umkreismittelpunkt." });
    const cenL2 = centroid3(tri);
    if (isInt(cenL2[0]) && isInt(cenL2[1]) && !same(cenL2, U) && !same(cenL2, A) && dist(cenL2, U) > 0.5) uMistakesL2.push({ at: cenL2, message: "Das ist der Schwerpunkt des Dreiecks, nicht der Umkreismittelpunkt." });
    return {
      intro: [text("Konstruiere den Umkreis des Dreiecks ABC.")],
      steps: [
        { ...s1.step, hintRetry: `AB ist etwa ${boxLen(dist(A, B))} Kästchen lang, die Hälfte ist ${boxLen(dist(A, B) / 2)}. Wähle einen größeren Radius und stelle ihn um A und B gleich ein.` },
        { ...s2.step, hintRetry: `BC ist etwa ${boxLen(dist(B, C))} Kästchen lang, die Hälfte ist ${boxLen(dist(B, C) / 2)}. Wähle einen größeren Radius und stelle ihn um B und C gleich ein.` },
        workedStep(step("Setze den Umkreismittelpunkt U.", [cfig({ items: [...base, lPQ, lRS], place: [ptGap("U", U, { tolerance: 0.15, mistakes: uMistakesL2 })], frame: circleExtra })],
          "U ist der Schnittpunkt der beiden Mittelsenkrechten.", `U ist von A, B und C gleich weit entfernt.${angleAt(C, A, B) > 90 || angleAt(A, B, C) > 90 || angleAt(B, C, A) > 90 ? " Das Dreieck ist stumpfwinklig, deshalb liegt U außerhalb." : ""} Die App zeichnet die Mittelsenkrechten PQ und RS ein.`), [
          { title: "Schnittpunkt", text: "U ist der Schnittpunkt der beiden Mittelsenkrechten." },
          { title: "Abstand prüfen", text: "U ist von A, B und C gleich weit entfernt.", calc: [`UA = ${fmt(r3(dist(U, A)))}`] },
        ]),
        finalStep([...base, lPQ, lRS]),
      ],
    };
  }
  // Stufe 3: Inkreis mit Lot
  for (;;) {
    const tri = latticeTriangle(rng, "any");
    const [A, B, C] = tri;
    const hit = intersect(A, bisDir(A, B, C), B, bisDir(B, A, C));
    if (!hit) continue;
    const I = hit.at;
    const F = foot(I, A, B);
    const r = dist(I, F);
    const rMin = up02(r + 0.6), rMax = Math.floor(Math.min(dist(I, A), dist(I, B)) * 5 - 1) / 5;
    if (r < 1.6 || rMax - rMin < 1) continue;
    const rm = up02(Math.min(rMax, r + 1.6));
    const hX = Math.sqrt(rm * rm - r * r), uAB = unitV(sub(B, A));
    const X = sub(F, mul(uAB, hX)), Y = add(F, mul(uAB, hX));
    const hitA = intersect(A, bisDir(A, B, C), B, sub(C, B)), hitB = intersect(B, bisDir(B, A, C), A, sub(C, A));
    if (!hitA || !hitB) continue;
    const base: FigureItem[] = [poly(tri), pt(A, "A"), pt(B, "B"), pt(C, "C")];
    const bisectors: FigureItem[] = [seg(A, hitA.at, { color: "accent" }), seg(B, hitB.at, { color: "accent" })];
    const frame = [A, B, C, ...around(I, rMax)];
    const cards = ["Konstruiere die Winkelhalbierenden von α und β.", "Ihr Schnittpunkt ist der Inkreismittelpunkt I.", "Fälle das Lot von I auf die Seite c. Der Fußpunkt heißt F.", "Zeichne den Kreis um I durch F."];
    return {
      intro: [text("Konstruiere den Inkreis des Dreiecks ABC.")],
      steps: [
        step("Bringe die Konstruktionsbeschreibung in die richtige Reihenfolge.", [cfig({ items: base, frame }), sortNode(rng, cards.map((t, i) => ({ text: t, key: i })), true, "der erste Schritt zuerst")],
          "Für das Lot braucht man zuerst den Punkt I.", cards.map((c, i) => `${i + 1}. ${c}`).join(" ")),
        workedStep(step("Die Winkelhalbierenden von α und β sind eingezeichnet. Setze den Inkreismittelpunkt I.", [cfig({ items: [...base, ...bisectors], frame, place: [ptGap("I", I, { tolerance: 0.15, mistakes: [
          { at: A, message: "A ist eine Ecke. I ist der Schnittpunkt der Winkelhalbierenden." },
          { at: B, message: "B ist eine Ecke. I ist der Schnittpunkt der Winkelhalbierenden." },
          { at: F, message: "F ist der Lotfußpunkt auf der Seite c, nicht der Inkreismittelpunkt." },
        ] })] })],
          "I ist der Schnittpunkt der Winkelhalbierenden.", "I ist von allen drei Seiten gleich weit entfernt."), [
          { title: "Winkelhalbierende", text: "I ist der Schnittpunkt der Winkelhalbierenden von α und β." },
          { title: "Abstand prüfen", text: "I ist von allen drei Seiten gleich weit entfernt.", calc: [] },
        ]),
        workedStep(step("Beginne das Lot von I auf c: Zeichne um I einen Kreis, der die Seite c zweimal schneidet, und setze die Schnittpunkte X und Y.",
          [cfig({ items: [...base, ...bisectors, pt(I, "I")], frame, compass: [circleGap(I, rm, "Kreis um I", { rMin, rMax, okRange: [r + 0.2, rMax], radiusLow: "Der Radius ist zu klein: der Kreis schneidet die Seite c nicht zweimal. Er muss größer sein als der Abstand von I zu c.", radiusHigh: "Der Radius ist zu groß: die Schnittpunkte liegen nicht mehr auf der Seite c." })], place: [
            ptGap("X", X, { onLine: [rp(A), rp(B)], onCircles: [0], distinctFrom: [1], mistakes: [
              { at: I, message: "I ist der Mittelpunkt des Kreises. X liegt auf der Kreislinie und auf der Seite c." },
              { at: C, message: "C ist eine Ecke. X liegt auf der Seite c." },
            ] }),
            ptGap("Y", Y, { onLine: [rp(A), rp(B)], onCircles: [0], distinctFrom: [0], mistakes: [
              { at: I, message: "I ist der Mittelpunkt des Kreises. Y liegt auf der Kreislinie und auf der Seite c." },
              { at: C, message: "C ist eine Ecke. Y liegt auf der Seite c." },
            ] }),
          ] })],
          "Wähle den Radius größer als den Abstand von I zu c. Die Schnittpunkte müssen auf der Seite c zwischen A und B liegen.",
          "Die Mittelsenkrechte von XY geht durch I und steht senkrecht auf c: Sie ist das Lot von I auf c."), [
          { title: "Kreis um I", text: "Der Kreis um I muss die Seite c in zwei Punkten schneiden.", calc: [`r > Abstand von I zu c`] },
          { title: "Schnittpunkte setzen", text: "X und Y liegen auf der Kreislinie und auf der Seite c.", calc: [`X = ${co(rp(X))}`, `Y = ${co(rp(Y))}`] },
        ]),
        workedStep(step("Die Mittelsenkrechte von XY ist das Lot. Es trifft c im Fußpunkt F. Zeichne den Inkreis.",
          [cfig({ items: [...base, ...bisectors, pt(I, "I"), pt(X, "X"), pt(Y, "Y"), lineItem(I, F, { dashed: true }), rightMark(F, I, B), pt(F, "F")], compass: [circleGap(I, r, "Inkreis")], frame })],
          "Stich in I ein und zieh den Radius bis F auf.", "Der Inkreis hat den Mittelpunkt I und den Radius IF. Er berührt alle drei Seiten."), [
          { title: "Lot", text: "Die Mittelsenkrechte von XY geht durch I und steht senkrecht auf c.", calc: [] },
          { title: "Inkreis zeichnen", text: "Der Inkreis hat den Mittelpunkt I und den Radius IF.", calc: [`r = ${fmt(r3(r))}`] },
        ]),
      ],
    };
  }
}

// thales-konstruieren ---------------------------------------------------------------------------

function thalesKonstruieren(level: Level, rng: Rng): Draft {
  const A: Pt = [0, 0];
  const cb = randInt(rng, 6, 15); // Hypotenuse in Kästchen (bei ungerader Zahl liegt M auf einem halben Kästchen)
  // B auf einem Gitterpunkt, damit man Radien um B abzählen kann
  const dirs: Pt[] = [[cb, 0], [0, -cb], [-cb, 0], [0, cb], ...(({ 10: [[8, -6], [6, -8], [8, 6], [-6, -8]], 13: [[12, 5], [5, -12], [-12, 5], [-5, -12]], 15: [[12, 9], [9, -12], [-12, 9], [-9, -12]] } as Record<number, Pt[]>)[cb] ?? [])];
  const B = add(A, pick(rng, dirs));
  const spin = dirOf(A, B);
  const nB = level === 3 ? "C" : "B";
  const M = mid(A, B);
  const base: FigureItem[] = [seg(A, B), pt(A, "A"), pt(B, nB)];
  const top = [A, B, ...around(M, cb / 2 + 0.5), polar(A, cb + 1, spin + 20), polar(A, cb + 1, spin + 70), ...(level > 1 ? bisectorFar(A, B) : [])];
  if (level === 1) {
    const al = randInt(rng, 20, 70);
    const C = polar(A, cb * Math.cos((al * Math.PI) / 180), spin + al);
    const aLen = cb * Math.sin((al * Math.PI) / 180);
    const bLen = cb * Math.cos((al * Math.PI) / 180);
    const ray = polar(A, cb + 1, spin + al);
    const items1: FigureItem[] = [...base, pt(M, "M")];
    return {
      intro: [text(`Konstruiere ein rechtwinkliges Dreieck ABC mit der Hypotenuse c = AB = ${cmB(cb)} und α = ${al}°. M ist die Mitte von AB.`)],
      steps: [
        workedStep(step(`Trage bei A den Winkel α = ${al}° an.`, [cfig({ items: items1, tool: true, angle: { gap: "angle", at: A, from: B, answer: al, label: "α", length: cb + 1 }, frame: top })],
          `Lege die Null in A an und die Kante auf AB. Suche die ${al}°-Marke und ziehe den Schenkel dorthin.`, `Der zweite Schenkel bildet mit AB den Winkel ${al}°.`), [
          { title: "Geodreieck anlegen", text: "Lege die Null an A und die Kante auf AB.", calc: [] },
          { title: "Winkel antragen", text: `Drehe den Schenkel gegen den Uhrzeigersinn bis ${al}°.`, calc: [] },
        ]),
        workedStep({
          ...step("Zeichne den Thaleskreis über AB und setze den Schnittpunkt C mit dem Schenkel.", [cfig({ items: [...items1, seg(A, ray)], compass: [circleGap(M, cb / 2, "Thaleskreis")], place: [ptGap("C", C, { tolerance: 0.3, onCircles: [0], rayFrom: [rp(A), rp(ray)], mistakes: [
            { at: M, message: "M ist der Mittelpunkt des Thaleskreises, nicht der Schnittpunkt mit dem Schenkel." },
            { at: A, message: "A ist ein Endpunkt des Durchmessers und der Scheitel des Winkels." },
          ] })], frame: top })],
            "Der Thaleskreis hat den Mittelpunkt M und geht durch A und B.", "C liegt auf dem Thaleskreis, also ist der Winkel bei C ein rechter Winkel."),
          hintRetry: `Die Hypotenuse AB ist ${cmB(cb)} lang, der Thaleskreis hat also den Radius ${cmB(cb / 2)}. Zeichne ihn um M.`,
        }, [
          { title: "Thaleskreis", text: "Der Thaleskreis hat den Mittelpunkt M und den Radius MA.", calc: [`r = ${cmB(cb / 2)}`] },
          { title: "Schnittpunkt", text: "Der Schnittpunkt von Schenkel und Thaleskreis ist C.", calc: [`C = ${co(rp(C))}`] },
        ]),
        workedStep(step("Miss die Seite a = BC.", [cfig({ items: [poly([A, B, C]), pt(A, "A"), pt(B, "B"), pt(C, "C"), circle(M, cb / 2, { dashed: true, color: "muted" })], tool: true, frame: top }),
          text("a = ", num(Math.round(aLen * 5) / 10, { unit: "cm", decimal: true, tolerance: 0.1, mistakes: Math.abs(aLen - bLen) > 0.6 ? [mistake(Math.round(bLen * 5) / 10, "Das ist b = AC. Gesucht ist BC.")] : [] }))],
          `Bei α = ${al}° liegt C auf dem Schenkel. Lege das Geodreieck an B an und miss bis C.`, `a ≈ ${fmt(Math.round(aLen * 5) / 10)} cm`), [
          { title: "Seite messen", text: "Lege das Geodreieck an B an und miss bis C. 1 Kästchen = 0,5 cm.", calc: [] },
          { title: "Ergebnis", text: "Die gemessene Länge ist die Seite a.", calc: [`a ≈ ${fmt(Math.round(aLen * 5) / 10)} cm`] },
        ]),
      ],
    };
  }
  // Stufe 2 und 3: M erst konstruieren
  const s1 = bisectorStep(base, A, B, "A", nB, "P", "Q", `Konstruiere zuerst die Mitte von A${nB}: Zeichne um A und um ${nB} gleich große Kreise und setze ihre Schnittpunkte P und Q.`, top, {
    p: [{ at: A, message: "A ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise." }],
    q: [{ at: B, message: `${nB} ist ein Endpunkt der Strecke, kein Schnittpunkt der Kreise.` }],
  });
  const lPQ = lineItem(s1.I1, s1.I2);
  const s2 = workedStep(step(`Die Gerade PQ ist die Mittelsenkrechte von A${nB}. Setze ihren Schnittpunkt M mit A${nB}.`, [cfig({ items: [...base, lPQ], place: [ptGap("M", M, { tolerance: 0.15, mistakes: [
    { at: A, message: "A ist ein Endpunkt der Strecke, nicht ihre Mitte." },
    { at: B, message: `${nB} ist ein Endpunkt der Strecke, nicht seine Mitte.` },
  ] })], frame: top })],
    `Tippe auf die Stelle, an der sich PQ und A${nB} kreuzen.`, `M ist die Mitte von A${nB} und der Mittelpunkt des Thaleskreises. Die App zeichnet die Mittelsenkrechte PQ ein.`), [
    { title: "Mittelsenkrechte", text: `PQ steht senkrecht auf A${nB} und geht durch dessen Mitte.`, calc: [] },
    { title: "Mittelpunkt", text: `M ist die Mitte von A${nB} und der Mittelpunkt des Thaleskreises.`, calc: [`M = ${co(rp(M))}`] },
  ]);
  const withM: FigureItem[] = [...base, lPQ, pt(M, "M")];
  const ab = randInt(rng, Math.ceil(cb * 0.35), Math.floor(cb * 0.8));
  const hs = circleX(M, cb / 2, level === 2 ? B : A, ab);
  const Cs = hs.sort((p, q) => p[1] - q[1]);
  if (level === 2) {
    return {
      intro: [text(`Konstruiere ein rechtwinkliges Dreieck ABC mit der Hypotenuse c = AB = ${cmB(cb)} und a = BC = ${cmB(ab)}.`)],
      steps: [
        { ...s1.step, hintRetry: `AB ist ${cmB(cb)} lang, die Hälfte ist ${cmB(cb / 2)}. Wähle einen Radius darüber und stelle ihn um A und B gleich ein.` }, s2,
        workedStep(step(`Zeichne den Thaleskreis über AB und den Kreis um B mit dem Radius ${cmB(ab)}. Setze ihre Schnittpunkte C₁ und C₂.`,
          [cfig({ items: withM, tool: true, compass: [circleGap(M, cb / 2, "Thaleskreis"), circleGap(B, ab, "Kreis um B")], place: [
            ptGap("C₁", Cs[0], { tolerance: 0.3, accept: [rp(Cs[1])], onCircles: [0, 1], distinctFrom: [1], mistakes: [
              { at: A, message: "A ist ein Endpunkt der Hypotenuse, kein Schnittpunkt der Kreise." },
              { at: M, message: "M ist der Mittelpunkt des Thaleskreises, kein Schnittpunkt." },
            ] }),
            ptGap("C₂", Cs[1], { tolerance: 0.3, accept: [rp(Cs[0])], onCircles: [0, 1], distinctFrom: [0], mistakes: [
              { at: A, message: "A ist ein Endpunkt der Hypotenuse, kein Schnittpunkt der Kreise." },
              { at: M, message: "M ist der Mittelpunkt des Thaleskreises, kein Schnittpunkt." },
            ] }),
          ], frame: top })],
          `Der Thaleskreis hat den Radius MA, der Kreis um B den Radius ${ab} Kästchen. Wo schneiden sie sich?`,
          "C₁ und C₂ liegen auf dem Thaleskreis und sind von B genau a entfernt. Beide Dreiecke ABC₁ und ABC₂ sind rechtwinklig und kongruent (Spiegelbilder an AB)."), [
          { title: "Thaleskreis", text: "C muss auf dem Thaleskreis über AB liegen (rechter Winkel).", calc: [`r = ${cmB(cb / 2)}`] },
          { title: "Kreis um B", text: `C muss von B den Abstand ${cmB(ab)} haben.`, calc: [`Kreis um B mit r = ${cmB(ab)}`] },
          { title: "Schnittpunkte", text: "Die beiden Schnittpunkte sind die Ecken C₁ und C₂.", calc: [] },
        ]),
      ],
    };
  }
  // Stufe 3: Drachenviereck ABCD mit rechten Winkeln bei B und D; Diagonale AC = Hypotenuse
  const [Bk, Dk] = Cs;
  const bd = dist(Bk, Dk);
  return {
    intro: [text(`Konstruiere ein Drachenviereck ABCD mit rechten Winkeln bei B und D. Die Diagonale AC ist ${cmB(cb)} lang, die Seite AB ist ${cmB(ab)} lang.`)],
    steps: [
      { ...s1.step, hintRetry: `A${nB} ist ${cmB(cb)} lang, die Hälfte ist ${cmB(cb / 2)}. Wähle einen Radius darüber und stelle ihn um A und ${nB} gleich ein.` }, s2,
      workedStep(step(`Zeichne den Thaleskreis über AC und den Kreis um A mit dem Radius ${cmB(ab)}. Setze ihre Schnittpunkte B und D.`,
        [cfig({ items: withM, tool: true, compass: [circleGap(M, cb / 2, "Thaleskreis"), circleGap(A, ab, "Kreis um A")], place: [
          ptGap("B", Bk, { tolerance: 0.3, accept: [rp(Dk)], onCircles: [0, 1], distinctFrom: [1], mistakes: [
            { at: A, message: "A ist der Mittelpunkt des zweiten Kreises, kein Schnittpunkt." },
            { at: M, message: "M ist der Mittelpunkt des Thaleskreises, kein Schnittpunkt." },
          ] }),
          ptGap("D", Dk, { tolerance: 0.3, accept: [rp(Bk)], onCircles: [0, 1], distinctFrom: [0], mistakes: [
            { at: A, message: "A ist der Mittelpunkt des zweiten Kreises, kein Schnittpunkt." },
            { at: M, message: "M ist der Mittelpunkt des Thaleskreises, kein Schnittpunkt." },
          ] }),
        ], frame: top })],
        `Der Thaleskreis über AC liefert die rechten Winkel. Welcher Kreis um A liefert die Seitenlänge ${cmB(ab)}?`,
        "B und D liegen spiegelbildlich zu AC. ABCD ist ein Drachenviereck mit rechten Winkeln bei B und D."), [
        { title: "Thaleskreis über AC", text: "B und D müssen auf dem Thaleskreis über AC liegen.", calc: [`r = ${cmB(cb / 2)}`] },
        { title: "Kreis um A", text: `B und D haben von A den Abstand ${cmB(ab)}.`, calc: [] },
        { title: "Schnittpunkte", text: "Die beiden Schnittpunkte sind B und D.", calc: [] },
      ]),
      workedStep(step("Miss die Diagonale BD.", [cfig({ items: [poly([A, Bk, B, Dk]), seg(A, B, { dashed: true }), seg(Bk, Dk, { dashed: true }), pt(A, "A"), pt(Bk, "B"), pt(B, "C"), pt(Dk, "D"), circle(M, cb / 2, { dashed: true, color: "muted" })], tool: true, frame: top }),
        text("BD = ", num(Math.round(bd * 5) / 10, { unit: "cm", decimal: true, tolerance: 0.1, mistakes: Math.abs(bd - cb) > 0.6 ? [mistake(Math.round(cb * 5) / 10, "Das ist AC. Miss die andere Diagonale.")] : [] }))],
        `B und D sind die Schnittpunkte der beiden Kreise. Setze die Null an B an und lies bei D ab.`, `BD ≈ ${fmt(Math.round(bd * 5) / 10)} cm`), [
        { title: "Diagonale messen", text: "Lege das Geodreieck an B an und miss bis D.", calc: [] },
        { title: "Ergebnis", text: "Die gemessene Länge ist die Diagonale BD.", calc: [`BD ≈ ${fmt(Math.round(bd * 5) / 10)} cm`] },
      ]),
    ],
  };
}

// ===========================================================================

export const f7KonstruktionenBlocks: BlockDef[] = [
  block("mittelsenkrechte-abstand", msAbstand),
  block("mittelsenkrechte-konstruieren", msKonstruieren),
  block("winkelhalbierende-winkelberechnung", whBerechnung),
  block("winkelhalbierende-koordinaten", whKoordinaten),
  block("winkelhalbierende-konstruieren", whKonstruieren),
  block("kreislinie-begriffe", kreisBegriffe),
  block("kreislinie-sehnen", kreisSehnen),
  block("kreislinie-gerade-lage", kreisGeradeLage),
  block("kreislinie-tangente", kreisTangente),
  block("kreislinie-mittelpunkt-finden", kreisMittelpunkt),
  block("umkreis-mittelpunkt", umkreisMittelpunkt),
  block("umkreis-lage", (level, rng) => lageBlock(level, rng, "U")),
  block("inkreis-mittelpunkt", inkreisMittelpunkt),
  block("umkreis-inkreis-anwenden", umkreisInkreisAnwenden),
  block("umkreis-konstruieren", umkreisKonstruieren),
  block("dreieckslinien-erkennen", dreieckslinien),
  block("schwerpunkt-koordinaten", schwerpunkt),
  block("hoehe-fusspunkt", hoeheFusspunkt),
  block("hoehenschnittpunkt-lage", (level, rng) => lageBlock(level, rng, "H")),
  block("thales-winkel", thalesWinkel),
  block("thales-erkennen", thalesErkennen),
  block("thales-konstruieren", thalesKonstruieren),
  block("thales-koordinaten", thalesKoordinaten),
  block("thales-tangenten-schritte", thalesTangenten),
  block("beweis-voraussetzung-behauptung", beweisVB),
  block("beweis-schritte", beweisSchritte),
  block("beweis-gegenbeispiel", beweisGegenbeispiel),
];
