// Klasse 9 · Kapitel 4 Ähnlichkeit (4.1–4.3, Streifzug Zentrische Streckung)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md. Helfer in util-k9-k4.ts (Zahlenlücken, Ähnlichkeitsprüfung,
// Strahlensatzfigur in beliebiger Lage).
// aehnlich-gitter-zeichnen: vorerst mit vorgegebenem Bildpunkt A′ (Lage fest), bis es die Ähnlichkeitsprüfung „Lage frei“ gibt.
import type { BlockDef, ConstrContent, ConstrElem, Content, FigureItem, Inline, Level, Mistake, Pt, Rng, WorkedLine } from "../types";
import { m, texNum } from "@schule/luecken/src/content/math";
import { block, type Draft, fit, insidePoly, pick, randInt, rp, sample, shuffle, st, W } from "./util-k8-k2";
import { nudge, normalize, ORTHO, polyH, polyW, randomPoly, scaled } from "./util-f7-k45";
import {
  angleAt, anglesABC, bbox, deg, degOf, fmt, interFig, lerp, namesAt, ng, nice, polar, randomLayout, scalePts, selm, shiftPts,
  figureCrowded, figuresOf, rad, retry, similarPoly, similarTri, toFig, triAnglesOf, transform, triFromAngles, triFromSides, u,
} from "./util-k9-k4";
import { texFixBlocks } from "./util-texfix";
import { constrCards } from "@schule/luecken/src/content/constr";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";

type Fig = Extract<Content, { t: "figure" }>;
type Choice = Extract<Content, { t: "choice" }>;
const tx = (...parts: Inline[]): Content => ({ t: "text", parts });
const LETTERS = ["A", "B", "C", "D", "E", "F"];
const mk = (value: number, message: string): Mistake => ({ value, message });

/** Einfachauswahl: richtige Option + falsche mit Hinweis, gemischt */
function one(rng: Rng, correct: string, wrong: { o: string; msg: string }[]): Choice {
  const options = shuffle(rng, [correct, ...wrong.map((w) => w.o)]);
  return { t: "choice", options, answer: [options.indexOf(correct)], mistakes: wrong.map((w) => ({ option: options.indexOf(w.o), message: w.msg })) };
}

/** Mehrfachauswahl mit Hinweisen (falsch gewählt bzw. richtige vergessen) */
function many(rng: Rng, items: { o: string; ok: boolean; msg?: string; card?: Content }[]): Choice {
  const list = shuffle(rng, items);
  const node: Choice = { t: "choice", options: list.map((i) => i.o), answer: list.flatMap((i, k) => (i.ok ? [k] : [])), multiple: true };
  const mistakes = list.flatMap((i, k) => (i.msg ? [{ option: k, message: i.msg }] : []));
  if (mistakes.length) node.mistakes = mistakes;
  if (list.every((i) => i.card)) node.cards = list.map((i) => i.card!);
  return node;
}

/** zufälliges Dreieck (Winkel ganzzahlig, deutlich verschieden, keiner nahe 90°) */
function triAngles(rng: Rng, min = 32, max = 100): [number, number, number] {
  return retry(() => {
    const al = randInt(rng, min, 85), be = randInt(rng, min, 85);
    return [al, be, 180 - al - be] as [number, number, number];
  }, (w) => w[2] >= min && w[2] <= max && Math.abs(w[0] - w[1]) >= 9 && Math.abs(w[1] - w[2]) >= 9 && Math.abs(w[0] - w[2]) >= 9 && w.every((x) => Math.abs(x - 90) >= 8));
}

/** ganzzahlige Seiten eines „ordentlichen“ Dreiecks (alle verschieden, Winkel 28°–112°) */
function intTriangle(rng: Rng, lo = 3, hi = 9): { s: [number, number, number]; P: [Pt, Pt, Pt] } {
  const s = retry(() => [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)] as [number, number, number], (v) => {
    if (new Set(v).size < 3) return false;
    const P = triFromSides(v[0], v[1], v[2]);
    if (!P) return false;
    const w = anglesABC(P);
    return w.every((x) => x >= 28 && x <= 112);
  });
  return { s, P: triFromSides(s[0], s[1], s[2])! };
}

/** Kästchenpapier-Karte für ein Vieleck, alle Karten gleich groß */
function cardGrid(P: Pt[], cols: number, rows: number): Content {
  const w = polyW(P), h = polyH(P);
  const N = normalize(P);
  const dx = Math.floor((cols - w) / 2), dy = Math.floor((rows - h) / 2);
  return { t: "grid", cols, rows, polygons: [{ points: N.map(([x, y]) => [x + dx, y + dy] as Pt) }] };
}

const keyOf = (P: Pt[]) => normalize(P).map((p) => p.join(",")).sort().join(" ");

// ===========================================================================
// 4.1 Ähnliche Figuren

// aehnlich-erkennen ----------------------------------------------------------

function aehnlichErkennen(level: Level, rng: Rng): Draft {
  type Cand = { P: Pt[]; ok: boolean; msg: string };
  let F: Pt[];
  let base: Pt[];
  const cands: Cand[] = [];
  const nOpt = level === 1 ? 4 : 5;
  const nOk = level === 1 ? randInt(rng, 1, 2) : 2;
  const seen = new Set<string>();
  const push = (c: Cand) => {
    if (polyW(c.P) > 9 || polyH(c.P) > 9 || polyW(c.P) < 1 || polyH(c.P) < 1) return false;
    const k = keyOf(c.P);
    if (seen.has(k)) return false;
    if (c.ok !== similarPoly(base, c.P)) return false;
    seen.add(k);
    cands.push(c);
    return true;
  };
  if (level < 3) {
    base = randomPoly(rng, pick(rng, [3, 4, 4]), 3, 3, 2);
    const s0 = polyW(base) <= 2 && polyH(base) <= 2 ? pick(rng, [1, 2]) : 1;
    F = scaled(base, s0);
    seen.add(keyOf(F));
    const turn = (P: Pt[]) => (level === 1 ? P : normalize(P.map(ORTHO[randInt(rng, 1, 7)])));
    const sizes = shuffle(rng, [1, 2, 3].filter((s) => s !== s0));
    for (let i = 0; i < 20 && cands.filter((c) => c.ok).length < nOk; i++) {
      push({ P: turn(scaled(base, sizes[i % sizes.length])), ok: true, msg: level === 1 ? "Du hast eine ähnliche Figur übersehen: Alle Seiten sind mit demselben Faktor vergrößert oder verkleinert." : "Du hast eine ähnliche Figur übersehen – auch gedrehte oder gespiegelte Figuren können ähnlich sein." });
    }
    for (let i = 0; i < 80 && cands.length < nOpt; i++) {
      const r = rng();
      if (r < 0.4) {
        const [sx, sy] = shuffle(rng, [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]])[0];
        push({ P: turn(base.map(([x, y]) => [x * sx, y * sy] as Pt)), ok: false, msg: "Diese Figur ist nur in einer Richtung gestreckt – dadurch ändern sich die Winkel und die Seitenverhältnisse." });
      } else if (r < 0.8) {
        push({ P: turn(nudge(rng, scaled(base, pick(rng, [1, 2, 3])))), ok: false, msg: "Hier ist eine Ecke verschoben – vergleiche Winkel und Seitenverhältnisse mit denen von F." });
      } else {
        push({ P: turn(scaled(randomPoly(rng, base.length, 3, 3, 2), pick(rng, [1, 2]))), ok: false, msg: "Diese Figur hat eine andere Form: Winkel oder Seitenverhältnisse stimmen nicht mit F überein." });
      }
    }
  } else {
    // Rechtecke: gleiche Winkel, aber nicht jedes Seitenverhältnis passt
    // Grundrechteck a × b und Faktoren, mit denen ähnliche Rechtecke aufs Karo passen (mindestens einer ≠ s0)
    const okKs = (a0: number, b0: number, s: number) => [0.5, 1, 1.5, 2, 2.5, 3].filter((k) => k !== s && Number.isInteger(a0 * k) && Number.isInteger(b0 * k) && b0 * k <= 9 && a0 * k >= 1);
    const { a, b, s0 } = retry(() => {
      const [a0, b0] = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [2, 4], [3, 5], [4, 6]]);
      return { a: a0, b: b0, s0: pick(rng, [1, 1, 2].filter((x) => b0 * x <= 8)) ?? 1 };
    }, (v) => v.s0 !== undefined && okKs(v.a, v.b, v.s0).length >= 1);
    const rect = (w: number, h: number): Pt[] => [[0, 0], [w, 0], [w, h], [0, h]];
    base = rect(a, b);
    F = rng() < 0.5 ? rect(a * s0, b * s0) : rect(b * s0, a * s0);
    seen.add(keyOf(F));
    for (const k of shuffle(rng, okKs(a, b, s0))) {
      if (cands.filter((c) => c.ok).length >= nOk) break;
      push({ P: rng() < 0.5 ? rect(a * k, b * k) : rect(b * k, a * k), ok: true, msg: "Du hast ein ähnliches Rechteck übersehen: Prüfe das Verhältnis von kurzer zu langer Seite." });
    }
    for (let i = 0; i < 200 && cands.length < nOpt; i++) {
      const r = rng();
      let w: number, h: number, msg: string;
      if (r < 0.45) {
        // beide Seiten um gleich viel verlängert
        const d = randInt(rng, 1, 3), s = s0;
        w = a * s + d; h = b * s + d;
        msg = `Hier sind beide Seiten um ${d} Kästchen verlängert, nicht mit demselben Faktor multipliziert – das Seitenverhältnis ändert sich.`;
      } else {
        w = randInt(rng, 1, 8); h = randInt(rng, 1, 9);
        msg = "Alle Winkel sind rechte Winkel, aber das Verhältnis von kurzer zu langer Seite ist ein anderes als bei F.";
      }
      if (w === h && rng() < 0.7) continue;
      if (w === h) msg = "Ein Quadrat hat das Seitenverhältnis 1 : 1 – bei F sind die Seiten verschieden lang.";
      push({ P: rng() < 0.5 ? rect(w, h) : rect(h, w), ok: false, msg });
    }
  }
  const all = shuffle(rng, cands);
  const cols = Math.max(...all.map((c) => polyW(c.P))) + 2, rows = Math.max(...all.map((c) => polyH(c.P))) + 2;
  const names = LETTERS.slice(0, all.length);
  const node: Choice = {
    t: "choice", options: names, multiple: true,
    answer: all.flatMap((c, i) => (c.ok ? [i] : [])),
    cards: all.map((c) => cardGrid(c.P, cols, rows)),
    mistakes: all.map((c, i) => ({ option: i, message: c.msg })),
  };
  const okNames = names.filter((_, i) => all[i].ok);
  const fGrid: Content = { t: "grid", cols: polyW(F) + 2, rows: polyH(F) + 2, polygons: [{ points: shiftPts(normalize(F), 1, 1), label: "F" }] };
  const worked: WorkedLine[] = [
    W("Idee", "Ähnlich heißt: gleiche Winkel und alle Seiten mit demselben Faktor k vergrößert oder verkleinert. Drehen und Spiegeln ändern die Form nicht."),
    W("Ergebnis", `Ähnlich zu F ${okNames.length === 1 ? "ist" : "sind"} ${okNames.join(" und ")}.`),
  ];
  const sd = (v: number) => fmt(Math.round(v * 10) / 10);
  return {
    steps: [{ ...st(
      "Welche Figuren sind zur Figur F ähnlich? Wähle alle aus.",
      [fGrid, node],
      level === 3 ? "Alle Rechtecke haben rechte Winkel. Vergleiche das Verhältnis von kurzer zu langer Seite." : "Sind alle Seiten mit demselben Faktor vergrößert oder verkleinert? Zähle die Kästchen.",
      `Ähnlich zu F: ${okNames.join(", ")}.`,
      worked,
    ), hintRetry: level === 3
      ? `F hat die Seitenlängen ${sd(Math.min(polyW(F), polyH(F)))} und ${sd(Math.max(polyW(F), polyH(F)))} Kästchen. Prüfe bei einer anderen Figur, ob das Verhältnis von kurzer zu langer Seite gleich bleibt.`
      : `Zähle bei F, wie viele Kästchen jede Seite waagerecht und senkrecht überspannt, und prüfe bei einer anderen Figur, ob dieselben Verhältnisse entstehen.` }],
  };
}

// aehnlich-faktor -------------------------------------------------------------

/** zwei Dreiecke nebeneinander: Original (links) und Bild (rechts); Punkte in math-Koordinaten */
function pairFigure(P: Pt[], Q: Pt[], o: { namesP: string[]; namesQ: string[]; labelsP?: (string | null)[]; labelsQ?: (string | null)[]; markP?: number; markQ?: number; anglesP?: [number, string][]; anglesQ?: [number, string][]; tagP?: string; tagQ?: string; gap?: number; ticksP?: (1 | 2 | 3)[]; ticksQ?: (1 | 2 | 3)[] }): Fig {
  const bp = bbox(P);
  const gap = o.gap ?? 3.2;
  const P2 = shiftPts(P, -bp.x0, -bp.y0);
  const bq = bbox(Q);
  const Q2 = shiftPts(Q, -bq.x0 + (bp.x1 - bp.x0) + gap, -bq.y0);
  const pf = P2.map(toFig), qf = Q2.map(toFig);
  const items: FigureItem[] = [];
  const tri = (pts: Pt[], labels: (string | null)[] | undefined, mark: number | undefined, names: string[], angles: [number, string][] | undefined, ticks?: (1 | 2 | 3)[]) => {
    const poly: FigureItem = { k: "polygon", points: pts };
    if (labels) poly.sideLabels = labels;
    items.push(poly);
    // Striche bei etwa einem Viertel der Seite (die Maße stehen in der Mitte)
    // Striche nahe der ersten Ecke (bei 0,17 der Seite), weit weg von der Maßbeschriftung in der Seitenmitte
    ticks?.forEach((n, i) => { const a = pts[i], b = pts[(i + 1) % pts.length]; items.push({ k: "segment", from: rp([a[0] + (b[0] - a[0]) * 0.07, a[1] + (b[1] - a[1]) * 0.07]), to: rp([a[0] + (b[0] - a[0]) * 0.27, a[1] + (b[1] - a[1]) * 0.27]), ticks: n }); });
    if (mark !== undefined) items.push({ k: "segment", from: pts[mark], to: pts[(mark + 1) % pts.length], color: "accent" });
    for (const [i, label] of angles ?? []) items.push(angleAt(pts, i, label, undefined, 0.9));
    items.push(...namesAt(pts, names));
  };
  tri(pf, o.labelsP, o.markP, o.namesP, o.anglesP, o.ticksP);
  tri(qf, o.labelsQ, o.markQ, o.namesQ, o.anglesQ, o.ticksQ);
  if (o.tagP) items.push({ k: "text", at: rp([(bp.x1 - bp.x0) / 2, 1.6]), text: o.tagP });
  if (o.tagQ) items.push({ k: "text", at: rp([(bp.x1 - bp.x0) + gap + (bq.x1 - bq.x0) / 2, 1.6]), text: o.tagQ });
  return fit(items, { margin: 1 });
}

const FRACS: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]];

type Noun = { von: string; zu: string; bei: string };
const nM = (w: string): Noun => ({ von: `vom ${w}`, zu: `zum ${w}`, bei: `beim ${w}` });
const nF = (w: string): Noun => ({ von: `von der ${w}`, zu: `zur ${w}`, bei: `bei der ${w}` });
const FAKTOR_CTX: { id: string; a: Noun; b: Noun; text: (x: string, y: string) => string; unit: string; range: [number, number]; ks: number[] }[] = [
  { id: "foto", a: nM("Foto"), b: nM("Poster"), unit: "cm", range: [8, 20], ks: [2.5, 4, 5, 1.5, 2, 1.25, 3.5], text: (x, y) => `Ein Motiv ist auf einem Foto ${x} breit, auf dem Poster ${y}.` },
  { id: "kopie", a: nM("Original"), b: nF("Kopie"), unit: "cm", range: [6, 24], ks: [0.5, 0.8, 0.75, 1.25, 1.5, 0.6], text: (x, y) => `Ein Arbeitsblatt wird kopiert. Eine Linie ist im Original ${x} lang, auf der Kopie ${y}.` },
  { id: "beamer", a: nM("Laptop-Bild"), b: nM("Wandbild"), unit: "cm", range: [10, 30], ks: [4, 5, 2.5, 6, 7.5], text: (x, y) => `Ein Diagramm ist auf dem Laptop ${x} breit, an der Wand (Beamer) ${y}.` },
  { id: "puppenhaus", a: nM("echten Stuhl"), b: nM("Puppenhaus-Stuhl"), unit: "cm", range: [40, 100], ks: [0.1, 0.125, 0.2, 0.25], text: (x, y) => `Ein Stuhl ist ${x} hoch. Der Stuhl im Puppenhaus ist ihm ähnlich und ${y} hoch.` },
  { id: "modell", a: nM("Boot"), b: nM("Modell"), unit: "cm", range: [200, 600], ks: [0.1, 0.05, 0.2, 0.125, 0.04], text: (x, y) => `Ein Ruderboot ist ${x} lang, sein Modell ${y}.` },
  { id: "zoom", a: nF("ursprünglichen Karte"), b: nF("gezoomten Karte"), unit: "mm", range: [10, 60], ks: [1.5, 2, 2.5, 4, 1.25], text: (x, y) => `Auf dem Tablet ist ein Weg auf der Karte ${x} lang. Nach dem Zoomen ist er ${y} lang.` },
  { id: "logo", a: nM("Heft-Logo"), b: nM("Banner-Logo"), unit: "cm", range: [4, 12], ks: [4, 5, 2.5, 6, 7.5, 8], text: (x, y) => `Das Schullogo ist auf dem Heft ${x} hoch, auf dem Banner ${y}.` },
];

function aehnlichFaktor(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const [al, be] = triAngles(rng);
    const T = transform(triFromAngles(al, be, 1), randInt(rng, -12, 12));
    let L: number, Lb: number, kNum: number, kDen: number;
    if (level === 1) { kNum = randInt(rng, 2, 5); kDen = 1; L = randInt(rng, 2, 6); Lb = L * kNum; }
    else { [kNum, kDen] = pick(rng, FRACS); const f = randInt(rng, 1, kDen <= 3 ? 4 : 2); L = kDen * f; Lb = kNum * f; }
    const side = randInt(rng, 0, 2);
    const sLen = Math.hypot(T[(side + 1) % 3][0] - T[side][0], T[(side + 1) % 3][1] - T[side][1]);
    const Tn = scalePts(T, 1 / sLen); // markierte Seite hat Länge 1
    const rel = Math.max(1 / sLen, ...[0, 1, 2].map((i) => Math.hypot(T[(i + 1) % 3][0] - T[i][0], T[(i + 1) % 3][1] - T[i][1]) / sLen));
    const g = Math.min(8 / (Math.max(L, Lb) * rel), 2.5); // Kästchen je cm
    const P = scalePts(Tn, L * g);
    const Q = scalePts(Tn, Lb * g);
    const lab = (v: number) => [0, 1, 2].map((i) => (i === side ? u(v, "cm") : null));
    const fig = pairFigure(P, Q, { namesP: ["A", "B", "C"], namesQ: ["A′", "B′", "C′"], labelsP: lab(L), labelsQ: lab(Lb), markP: side, markQ: side, tagP: "F", tagQ: "F′" });
    if (level === 1) {
      const worked = [W("Formel", "Der Ähnlichkeitsfaktor ist Bildseite : Originalseite."), W("Rechnen", `k = ${fmt(Lb)} cm : ${fmt(L)} cm = ${kNum}`)];
      return {
        steps: [{ ...st("F′ ist eine Vergrößerung von F. Gib den Ähnlichkeitsfaktor k an.", [fig, tx("k = ", ng(kNum, { mistakes: [mk(Lb - L, `Du hast die Differenz berechnet. Der Faktor sagt, wie oft ${fmt(L)} cm in ${fmt(Lb)} cm passt.`), mk(L / Lb, "Andersherum: Bildseite durch Originalseite."), mk(Math.round((100 * L) / Lb) / 100, "Andersherum: Bildseite durch Originalseite.")] }))],
          "Wie oft passt die Seite von F in die entsprechende Seite von F′?", `k = ${fmt(Lb)} : ${fmt(L)} = ${kNum}`, worked),
          hintRetry: `Die markierte Seite ist in F ${fmt(L)} cm und in F′ ${fmt(Lb)} cm lang. Teile die Bildseite ${fmt(Lb)} cm durch die Originalseite ${fmt(L)} cm.` }],
      };
    }
    const worked = [W("Formel", "Der Ähnlichkeitsfaktor ist Bildseite : Originalseite – bei einer Verkleinerung ist er kleiner als 1."), W("Rechnen", Lb === kNum ? `k = ${fmt(Lb)} : ${fmt(L)} = ${kNum}/${kDen} (schon gekürzt)` : `k = ${fmt(Lb)} : ${fmt(L)} = ${fmt(Lb)}/${fmt(L)} = ${kNum}/${kDen}`)];
    const teiler = [2, 3, 4].find((d) => Lb % d === 0 && L % d === 0);
    return {
      steps: [{ ...st("F′ ist eine Verkleinerung von F. Gib k als vollständig gekürzten Bruch an.",
        [fig, { t: "math", tex: "k = \\frac{\\slot{0}}{\\slot{1}}", slots: [ng(kNum, { decimal: false, mistakes: [mk(kDen, "Andersherum: Bildseite durch Originalseite.")] }), ng(kDen, { decimal: false, mistakes: [mk(kNum, "Andersherum: Bildseite durch Originalseite.")] })], groups: [{ kind: "frac", num: 0, den: 1, value: [kNum, kDen], reduce: "remark" }] }],
        `Teile die Bildseite (${fmt(Lb)} cm) durch die Originalseite (${fmt(L)} cm) und kürze den Bruch danach.`, Lb === kNum ? `k = ${kNum}/${kDen}` : `k = ${fmt(Lb)}/${fmt(L)} = ${kNum}/${kDen}`, worked),
        hintRetry: `Bild und Original sind ${fmt(Lb)} cm und ${fmt(L)} cm lang. ${teiler ? `Beide Zahlen lassen sich durch ${teiler} teilen; kürze den Bruch damit.` : "Schreibe den Bruch auf; er ist schon vollständig gekürzt."}` }],
    };
  }
  // Stufe 3: Sachkontext, Richtung beachten, Dezimalfaktor
  const c = pick(rng, FAKTOR_CTX);
  const back = rng() < 0.5;
  const { x, y, k } = retry(() => {
    const kk = pick(rng, c.ks);
    const xx = randInt(rng, c.range[0], c.range[1]);
    return { x: xx, y: xx * kk, k: kk };
  }, (v) => nice(v.y, 1) && v.y >= 1 && v.x !== v.y && nice(back ? v.x / v.y : v.k, 3));
  const ans = back ? x / y : k;
  const from = back ? c.b : c.a, to = back ? c.a : c.b;
  const mistakes = [
    mk(back ? k : 1 / k, `Andersherum: Gesucht ist der Faktor ${from.von} ${to.zu} – teile die Länge ${to.bei} durch die Länge ${from.bei}.`),
    mk(Math.round((back ? k : 1 / k) * 100) / 100, `Andersherum: Gesucht ist der Faktor ${from.von} ${to.zu} – teile die Länge ${to.bei} durch die Länge ${from.bei}.`),
    mk(Math.abs(y - x), "Du hast die Differenz berechnet. Der Faktor ist ein Quotient."),
  ];
  const fromNum = back ? y : x, toNum = back ? x : y;
  return {
    context: `faktor: ${c.id}`,
    intro: [tx(c.text(u(x, c.unit), u(y, c.unit)))],
    steps: [{ ...st(`Gib den Ähnlichkeitsfaktor k an, mit dem man ${from.von} ${to.zu} kommt.`,
      [tx("k = ", ng(ans, { mistakes }))],
      `Welche Länge ist ${from.bei} angegeben, welche ${to.bei}? Teile dann ${u(toNum, c.unit)} durch ${u(fromNum, c.unit)}.`,
      `k = ${fmt(toNum)} : ${fmt(fromNum)} = ${fmt(ans)}`,
      [W("Richtung", `${cap(from.von)} ${to.zu}: Die Bildlänge ist die Länge ${to.bei}.`), W("Rechnen", `k = ${u(toNum, c.unit)} : ${u(fromNum, c.unit)} = ${fmt(ans)}`)]),
      hintRetry: `Die Länge ${to.bei} gehört zum Bild; sie ist ${ans < 1 ? "kleiner" : "größer"} als die Länge ${from.bei}. Deshalb steht sie im Bruch oben.` }],
  };
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

// aehnlich-seiten-berechnen ----------------------------------------------------

function aehnlichSeiten(level: Level, rng: Rng): Draft {
  const { s, P } = intTriangle(rng);
  // Seiten im Polygon: 0 = AB (c), 1 = BC (a), 2 = CA (b)
  const sideVal = [s[2], s[0], s[1]];
  const k = level === 1 ? pick(rng, [2, 3, 1.5, 0.5, 2.5]) : level === 2 ? pick(rng, [2, 3, 1.5, 2.5, 0.5]) : pick(rng, [2, 1.5, 2.5, 0.5]);
  const reverse = level === 2 && rng() < 0.4; // Bildseiten bekannt, Original gesucht
  const maxS = Math.max(...s);
  // das kleinere Dreieck bekommt mindestens 6,5 Kästchen als längste Seite (Winkelbeschriftungen lesbar)
  const sc = 6.5 / (maxS * Math.min(1, k));
  const rot0 = randInt(rng, -10, 10);
  const Pd = scalePts(transform(P, rot0), sc);
  const rot1 = level === 3 ? pick(rng, [70, 100, 130, 160, 200, 230, 260, 290]) : rot0;
  const mirror = level === 3 && rng() < 0.5;
  const Qd = scalePts(transform(P, rot1, mirror), sc * k);
  const [known, gx, gy] = shuffle(rng, [0, 1, 2]);
  const bildVal = sideVal.map((v) => v * k);
  const lbl = (vals: number[], which: number[]) => [0, 1, 2].map((i) => (which.includes(i) ? u(vals[i], "cm") : null));
  let labelsP: (string | null)[], labelsQ: (string | null)[];
  let namesQ = ["A′", "B′", "C′"];
  const xy = (i: number) => (i === gx ? "x" : "y");
  if (!reverse) {
    labelsP = lbl(sideVal, [0, 1, 2]);
    labelsQ = [0, 1, 2].map((i) => (i === known && level > 1 ? u(bildVal[i], "cm") : i === gx || i === gy ? xy(i) : null));
  } else {
    labelsQ = lbl(bildVal, [0, 1, 2]);
    labelsP = [0, 1, 2].map((i) => (i === known ? u(sideVal[i], "cm") : i === gx || i === gy ? xy(i) : null));
  }
  let anglesP: [number, string][] | undefined, anglesQ: [number, string][] | undefined;
  if (level === 3) {
    // gedrehtes/gespiegeltes Bild mit neuen Namen; gleiche Winkel sind beschriftet
    const perm = shuffle(rng, ["D", "E", "F"]);
    namesQ = perm;
    const w = anglesABC(P).map((x) => Math.round(x));
    const [i1, i2] = sample(rng, [0, 1, 2], 2);
    anglesP = [[i1, deg(w[i1])], [i2, deg(w[i2])]];
    anglesQ = anglesP;
  }
  const fig = pairFigure(Pd, Qd, { namesP: ["A", "B", "C"], namesQ, labelsP, labelsQ, anglesP, anglesQ });
  const ans = (i: number) => (reverse ? sideVal[i] : bildVal[i]);
  const base = (i: number) => (reverse ? bildVal[i] : sideVal[i]);
  const kk = reverse ? 1 / k : k;
  const knownFrom = reverse ? bildVal[known] : sideVal[known], knownTo = reverse ? sideVal[known] : bildVal[known];
  const mist = (i: number): Mistake[] => {
    const out: Mistake[] = [
      mk(base(i) + (knownTo - knownFrom), "Du hast eine Differenz addiert. Bei ähnlichen Figuren werden alle Seiten mit demselben Faktor multipliziert."),
      mk(base(i) / kk, reverse ? "Du hast mit k multipliziert. Gesucht sind Seiten von ABC: Teile durch k." : "Du hast durch k geteilt statt mit k multipliziert – überlege, ob die gesuchte Figur größer oder kleiner ist."),
      mk(base(i), "Die Seite ändert sich bei der Vergrößerung bzw. Verkleinerung auch."),
    ];
    if (level === 3) for (const j of [0, 1, 2]) if (j !== i) out.push(mk(sideVal[j] * k, "Achte darauf, welche Seiten einander entsprechen: Sie liegen gleich großen Winkeln gegenüber."));
    if (level === 3) for (const j of [0, 1, 2]) if (j !== known) { const kw = bildVal[known] / sideVal[j]; out.push(mk(sideVal[i] * kw, "Die beschriftete Seite im Dreieck DEF entspricht einer anderen Seite von ABC – schau auf die Winkel.")); }
    return out;
  };
  const kText = level === 1 ? `mit ¤k = ${texNum(k)}¤ ` : "";
  const instruction = level === 1
    ? `Das Dreieck A′B′C′ ist ähnlich zu ABC ${kText}(von ABC nach A′B′C′). Berechne x und y.`
    : level === 2 ? "Die beiden Dreiecke sind ähnlich. Berechne x und y."
      : "Die Dreiecke ABC und DEF sind ähnlich; gleich große Winkel sind beschriftet. Berechne x und y.";
  const kLine = level === 1 ? `k = ${fmt(k)}` : reverse ? `k = ${u(bildVal[known], "cm")} : ${u(sideVal[known], "cm")} = ${fmt(k)} (von ABC nach A′B′C′)` : `k = ${u(knownTo, "cm")} : ${u(knownFrom, "cm")} = ${fmt(kk)}`;
  const nm = (i: number, names: string[]) => names[i] + names[(i + 1) % 3];
  const corr = level === 3 ? [W("Zuordnen", `Die Seite ${nm(known, namesQ)} liegt demselben Winkel gegenüber wie ${nm(known, ["A", "B", "C"])}, also entsprechen sie einander.`)] : [];
  const calc = (i: number, v: string) => (reverse ? `${v} = ${fmt(base(i))} cm : ${fmt(k)} = ${u(ans(i), "cm")}` : `${v} = ${fmt(kk)} · ${fmt(base(i))} cm = ${u(ans(i), "cm")}`);
  const worked = [
    ...corr,
    W("Faktor", level === 1 ? `Der Faktor ist gegeben: k = ${fmt(k)}.` : "Aus einem Paar entsprechender Seiten:", level === 1 ? undefined : [kLine]),
    W("Rechnen", reverse ? "Gesucht sind Seiten von ABC: Teile die Seiten von A′B′C′ durch k." : "Jede Seite mit k multiplizieren:", [calc(gx, "x"), calc(gy, "y")]),
  ];
  const retry =
    level === 1
      ? `x gehört zur Seite ${fmt(sideVal[gx])} cm von ABC. Multipliziere sie mit ${fmt(k)}.`
      : level === 2
        ? `Die beschrifteten Seiten ${fmt(knownFrom)} cm ${reverse ? "im Bild" : "in ABC"} und ${fmt(knownTo)} cm ${reverse ? "in ABC" : "im Bild"} gehören zusammen. Bilde den Quotienten ${fmt(knownTo)} : ${fmt(knownFrom)}${reverse ? " (Faktor von A′B′C′ nach ABC)" : " (Bild : Original)"}.`
        : `Die Seiten ${fmt(knownFrom)} cm in ABC und ${fmt(knownTo)} cm in DEF gehören zusammen. Bilde ${fmt(knownTo)} : ${fmt(knownFrom)} und suche damit die Seite zu x.`;
  return {
    steps: [{ ...st(instruction, [fig, tx("x = ", ng(ans(gx), { unit: "cm", mistakes: mist(gx) }), "     y = ", ng(ans(gy), { unit: "cm", mistakes: mist(gy) })), ...(level === 2 ? [tx(" Von A′B′C′ nach ABC kommst du mit dem Faktor ", selm(["k", "1 : k", "k²"], 1, { 0: "Andersherum: Von A′B′C′ nach ABC wird geteilt, nicht multipliziert.", 2: "k² gilt für Flächen, nicht für Längen." }), ".")] : [])],
      level === 1 ? `Der Faktor k steht in der Anweisung. Multipliziere damit jede Seite von ABC, zum Beispiel ${fmt(sideVal[0])} cm.` : level === 2 ? `Eine Seite ist in beiden Dreiecken beschriftet: ${fmt(reverse ? knownFrom : knownTo)} cm im Bild, ${fmt(reverse ? knownTo : knownFrom)} cm in ABC. Teile die Bildseite durch die Originalseite.` : `Zu ${fmt(knownTo)} cm im Bild gehört die Seite ${fmt(knownFrom)} cm in ABC. Welcher Winkel liegt beiden gegenüber?`,
      `${kLine}; x = ${u(ans(gx), "cm")}, y = ${u(ans(gy), "cm")}`, worked),
      hintRetry: retry }],
  };
}

// aehnlich-gitter-zeichnen (A′ vorgegeben) ---------------------------------------

function gitterZeichnen(level: Level, rng: Rng): Draft {
  const k = level === 1 ? 2 : level === 2 ? pick(rng, [1.5, 0.5]) : pick(rng, [2, 1.5, 0.5]);
  const turn = level === 3; // um 90° gegen den Uhrzeigersinn gedreht
  const n = pick(rng, [3, 4, 4]);
  const { P, Q, A2 } = retry(() => {
    const base = randomPoly(rng, n, 3, 3, 2);
    const s = k === 2 ? 1 : 2; // bei halben Faktoren gerade Koordinaten
    const P0 = scaled(base, s);
    const A = P0[0];
    // Bild relativ zu A: k · (P − A), bei Stufe 3 gedreht (Kästchen, y nach unten: (x, y) → (y, −x))
    const rel = P0.map(([x, y]) => { const dx = (x - A[0]) * k, dy = (y - A[1]) * k; return (turn ? [dy, -dx] : [dx, dy]) as Pt; });
    const w0 = polyW(P0);
    const minX = Math.min(...rel.map((r) => r[0])), minY = Math.min(...rel.map((r) => r[1]));
    const maxY = Math.max(...rel.map((r) => r[1]));
    const off: Pt = [w0 + 3 - minX, Math.max(1, 1 - minY)];
    const Pq = P0.map(([x, y]) => [x + 1, y + 1] as Pt);
    const Qq = rel.map(([x, y]) => [x + off[0], y + off[1]] as Pt);
    return { P: Pq, Q: Qq, A2: Qq[0], ok: rel.every((r) => Number.isInteger(r[0]) && Number.isInteger(r[1])) && Math.max(...Qq.map((q) => q[0])) <= 22 && maxY - minY <= 12 };
  }, (v) => v.ok);
  const names = LETTERS.slice(0, n);
  const cols = Math.max(...Q.map((q) => q[0]), ...P.map((p) => p[0])) + 1;
  const rows = Math.max(...Q.map((q) => q[1]), ...P.map((p) => p[1])) + 1;
  const A = P[0];
  const place = Q.slice(1).map((q, j) => {
    const i = j + 1;
    const d: Pt = [P[i][0] - A[0], P[i][1] - A[1]];
    const cands: { at: Pt; message: string }[] = [
      { at: [A2[0] + (turn ? d[1] : d[0]), A2[1] + (turn ? -d[0] : d[1])], message: "Du hast die Strecke nicht mit k multipliziert – sie ist so lang wie im Original." },
    ];
    if (turn) cands.push({ at: [A2[0] + d[0] * k, A2[1] + d[1] * k], message: "Die Bildfigur soll um 90° gegen den Uhrzeigersinn gedreht sein." }, { at: [A2[0] - d[1] * k, A2[1] + d[0] * k], message: "Falsche Drehrichtung: gegen den Uhrzeigersinn drehen." });
    if (k === 0.5) cands.push({ at: [A2[0] + (turn ? d[1] : d[0]) * 2, A2[1] + (turn ? -d[0] : d[1]) * 2], message: "Du hast verdoppelt statt halbiert." });
    const mistakes = cands.filter((c) => !eqP(c.at, q) && c.at[0] >= 0 && c.at[1] >= 0 && c.at[0] <= cols && c.at[1] <= rows).filter((c, idx, arr) => arr.findIndex((o) => eqP(o.at, c.at)) === idx);
    return { gap: "gridpoint" as const, label: names[i] + "′", answer: q, ...(mistakes.length ? { mistakes } : {}) };
  });
  const node: Content = {
    t: "grid", cols, rows,
    polygons: [{ points: P, label: "F" }],
    points: [...P.map((p, i) => ({ at: p, label: names[i] })), { at: A2, label: "A′" }],
    place,
  };
  const dir = (d: Pt) => vecWords([d[0], -d[1]]);
  return {
    steps: [{ ...st(`Zeichne die zu F ähnliche Figur mit ¤k = ${texNum(k)}¤${turn ? ", um 90° gegen den Uhrzeigersinn gedreht" : " in gleicher Lage (nicht gedreht, nicht gespiegelt)"}. A′ ist vorgegeben; setze die übrigen Bildpunkte.`, [node],
      turn ? "Nimm den Weg von A zu einer Ecke mal k, drehe ihn 90° nach links und setze ihn von A′ aus an." : "Zähle von A zu jeder Ecke die Kästchen waagerecht und senkrecht. Diesen Weg mal k, von A′ aus gerechnet.",
      names.slice(1).map((nm, i) => `A′ → ${nm}′: ${dir([Q[i + 1][0] - A2[0], Q[i + 1][1] - A2[1]])}`).join("; "),
      [W("Wege von A", names.slice(1).map((nm, i) => `A → ${nm}: ${dir([P[i + 1][0] - A[0], P[i + 1][1] - A[1]])}`).join("; ") + "."),
        W("Mal k" + (turn ? " und drehen" : ""), names.slice(1).map((nm, i) => `A′ → ${nm}′: ${dir([Q[i + 1][0] - A2[0], Q[i + 1][1] - A2[1]])}`).join("; ") + ".")]),
      hintRetry: `Der Weg von A zu ${names[1]} ist ${dir([P[1][0] - A[0], P[1][1] - A[1]])}. Nimm den Weg mal ${fmt(k)}${turn ? " und dreh ihn 90° nach links" : ""}.` }],
  };
}

// aehnlich-flaeche -------------------------------------------------------------

const FL_CTX: { id: string; what: string; unit: string; a: [number, number]; ks: number[] }[] = [
  { id: "foto", what: "Ein Foto", unit: "cm²", a: [60, 180], ks: [2, 3, 1.5, 2.5, 0.5] },
  { id: "beet", what: "Ein Gemüsebeet", unit: "m²", a: [3, 12], ks: [2, 1.5, 3] },
  { id: "poster", what: "Ein Plakat für das Schulfest", unit: "dm²", a: [8, 30], ks: [2, 3, 1.5, 0.5] },
  { id: "logo", what: "Ein Logo auf dem T-Shirt", unit: "cm²", a: [20, 80], ks: [2, 1.5, 0.5, 3] },
  { id: "fenster", what: "Ein Fenster im Modellhaus", unit: "cm²", a: [4, 20], ks: [2, 1.5, 3] },
  { id: "flagge", what: "Eine Fahne", unit: "m²", a: [2, 6], ks: [2, 1.5, 0.5] },
  { id: "grundriss", what: "Ein Zimmer auf dem Bauplan", unit: "cm²", a: [12, 40], ks: [2, 1.5, 0.5, 2.5] },
  { id: "wand", what: "Ein Wandbild", unit: "m²", a: [2, 8], ks: [1.5, 2, 0.5] },
  { id: "handy", what: "Ein Bild auf dem Handy", unit: "cm²", a: [20, 60], ks: [2, 3, 4, 5, 2.5] },
];

const VOL_CTX: { id: string; big: string; text: (k: number, v: string) => string; unit: string; v: [number, number]; ks: number[] }[] = [
  { id: "hase", big: "der großen Figur", text: (k, v) => `Eine massive Schokoladenfigur wiegt ${v}. Eine zweite massive Figur hat dieselbe Form, ist aber in jeder Richtung ${k}-mal so groß.`, unit: "g", v: [50, 150], ks: [2, 3] },
  { id: "kerze", big: "der großen Kerze", text: (k, v) => `Eine Kerze enthält ${v} Wachs. Eine ähnliche Kerze ist in allen Maßen ${k}-mal so groß.`, unit: "g", v: [60, 200], ks: [2, 3] },
  { id: "tank", big: "des echten Tanks", text: (k, v) => `Das Modell eines Wassertanks fasst ${v}. Der echte Tank ist in allen Maßen ${k}-mal so groß.`, unit: "l", v: [2, 8], ks: [5, 10] },
  { id: "karton", big: "des großen Kartons", text: (k, v) => `Ein Karton hat ${v} Volumen. Ein ähnlicher Karton hat ${k}-mal so lange Kanten.`, unit: "dm³", v: [3, 12], ks: [2, 3] },
  { id: "aquarium", big: "des großen Aquariums", text: (k, v) => `Ein kleines Aquarium fasst ${v} Wasser. Ein ähnliches Aquarium ist in jeder Richtung ${k}-mal so groß.`, unit: "l", v: [8, 25], ks: [2, 3] },
  { id: "eis", big: "des großen Eiswürfels", text: (k, v) => `Ein Eiswürfel wiegt ${v}. Ein ähnlicher Eiswürfel hat ${k}-mal so lange Kanten.`, unit: "g", v: [8, 25], ks: [2, 3] },
];

function aehnlichFlaeche(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, FL_CTX);
    const k = pick(rng, c.ks);
    const A = retry(() => randInt(rng, c.a[0], c.a[1]), (a) => nice(a * k * k, 2));
    const A2 = A * k * k;
    const verb = k > 1 ? "vergrößert" : "verkleinert";
    return {
      context: `flaeche: ${c.id}`,
      intro: [tx(`${c.what} (${u(A, c.unit)}) wird ähnlich ${verb}, alle Längen mit dem Faktor ¤k = ${texNum(k)}¤.`)],
      steps: [{ ...st("Berechne den neuen Flächeninhalt.", [tx("A′ = ", ng(A2, { unit: c.unit, mistakes: [mk(A * k, `Du hast nur mit k multipliziert. Länge und Breite werden beide mit ${fmt(k)} multipliziert – die Fläche also mit k².`), mk(A + k, "Du hast k addiert. Der Flächeninhalt ändert sich mit dem Faktor k²."), mk(A * 2 * k, "Die Fläche ändert sich mit k · k, nicht mit 2 · k.")] }))],
        `Länge und Breite werden beide mit ${fmt(k)} multipliziert. Was wird dann aus dem Flächeninhalt ${u(A, c.unit)}?`, `A′ = k² · A = ${fmt(k * k)} · ${u(A, c.unit)} = ${u(A2, c.unit)}`,
        [W("Regel", "Bei ähnlichen Figuren ändert sich der Flächeninhalt mit k²."), W("Rechnen", `k² = ${fmt(k)}² = ${fmt(k * k)}`, [`A′ = ${fmt(k * k)} · ${u(A, c.unit)} = ${u(A2, c.unit)}`])]),
        hintRetry: `Länge und Breite werden beide mit ${fmt(k)} multipliziert. Die Fläche wird deshalb mit ${fmt(k)} · ${fmt(k)} multipliziert.` }],
    };
  }
  if (level === 2) {
    const c = pick(rng, FL_CTX);
    const k = pick(rng, c.ks);
    const A = retry(() => randInt(rng, c.a[0], c.a[1]), (a) => nice(a * k * k, 2) && a * k * k >= 0.5);
    const A2 = A * k * k;
    return {
      context: `flaeche-k: ${c.id}`,
      intro: [tx(`${c.what} (${u(A, c.unit)}) wird ähnlich ${k > 1 ? "vergrößert" : "verkleinert"}. Danach ist der Flächeninhalt ${u(A2, c.unit)}.`)],
      steps: [{ ...st("Bestimme den Ähnlichkeitsfaktor k.", [tx("k = ", ng(k, { mistakes: [mk(A2 / A, `${fmt(A2 / A)} ist das Verhältnis der Flächen, also k². Zieh noch die Wurzel.`), mk(A / A2, "Das ist das Flächenverhältnis andersherum – und du brauchst noch die Wurzel."), mk(Math.sqrt(A / A2), "Andersherum: Neue Fläche durch alte Fläche, dann die Wurzel.")] }))],
        `Teile den neuen Flächeninhalt ${fmt(A2)} durch den alten ${fmt(A)}. Welche Zahl zum Quadrat ergibt dieses Verhältnis?`, `k² = ${fmt(A2)} : ${fmt(A)} = ${fmt(k * k)}, also k = ${fmt(k)}`,
        [W("Flächenverhältnis", `A′ : A = ${fmt(A2)} : ${fmt(A)} = ${fmt(k * k)} = k²`), W("Wurzel", `k = √${fmt(k * k)} = ${fmt(k)}`)]),
        hintRetry: `Das Flächenverhältnis ist ${fmt(A2)} : ${fmt(A)}. Dieses Verhältnis ist k².` }],
    };
  }
  // Stufe 3: Stolperstelle „doppelte Seiten, doppelte Fläche“ oder Volumen mit k³
  if (rng() < 0.45) {
    const kk = pick(rng, [2, 2, 3]);
    const w = kk === 2 ? "doppelt" : "dreimal";
    const ctx = pick(rng, [
      { id: "farbe", t: (v: string) => `Für eine rechteckige Wand braucht man ${v} Farbe. Eine zweite Wand ist ähnlich, aber ${w} so hoch und ${w} so breit.`, unit: "l", v: [2, 6] },
      { id: "rasen", t: (v: string) => `Für einen Rasen braucht man ${v} Grassamen. Ein ähnlicher Rasen ist in jeder Richtung ${w} so lang.`, unit: "kg", v: [1, 5] },
      { id: "fliesen", t: (v: string) => `Für einen Flur braucht man ${v} Fliesen. Ein ähnlicher Flur ist in jeder Richtung ${w} so lang.`, unit: "m²", v: [4, 12] },
      { id: "folie", t: (v: string) => `Für ein Fensterbild braucht man ${v} Folie. Ein ähnliches Bild ist ${w} so hoch und ${w} so breit.`, unit: "dm²", v: [3, 12] },
      { id: "stoff", t: (v: string) => `Für eine Fahne braucht man ${v} Stoff. Eine ähnliche Fahne ist ${w} so lang und ${w} so breit.`, unit: "m²", v: [1, 4] },
      { id: "kreide", t: (v: string) => `Ein Kreidebild auf dem Schulhof bedeckt eine Fläche von ${v}. Ein ähnliches Bild ist in jeder Richtung ${w} so groß.`, unit: "m²", v: [3, 9] },
    ]);
    const v = randInt(rng, ctx.v[0], ctx.v[1]);
    const frage = ctx.id === "kreide" ? "Wie groß ist die Fläche des zweiten Bildes?" : "Wie viel braucht man für die zweite Fläche?";
    return {
      context: `flaeche-trap: ${ctx.id}`,
      intro: [tx(ctx.t(u(v, ctx.unit)))],
      steps: [{ ...st(frage, [tx("", ng(v * kk * kk, { unit: ctx.unit, mistakes: [mk(v * kk, `${cap(w)} so lange Seiten heißt nicht ${w} so große Fläche: Länge UND Breite wachsen, die Fläche wird ${kk} · ${kk} = ${kk * kk}-mal so groß.`)] }))],
        `Zeichne ein Rechteck und daneben eines mit ${w} so langen Seiten. Wie oft passt das kleine hinein?`, `k = ${kk}, Fläche · ${kk * kk}: ${fmt(v)} · ${kk * kk} = ${u(v * kk * kk, ctx.unit)}`,
        [W("Faktor", `k = ${kk}, also Flächenfaktor k² = ${kk * kk}.`), W("Rechnen", `${u(v, ctx.unit)} · ${kk * kk} = ${u(v * kk * kk, ctx.unit)}`)]),
        hintRetry: `Die ${u(v, ctx.unit)} gehören zur ersten Fläche. Länge und Breite wachsen beide mit dem Faktor ${kk}.` }],
    };
  }
  const c = pick(rng, VOL_CTX);
  const k = pick(rng, c.ks);
  const v = randInt(rng, c.v[0], c.v[1]);
  const V2 = v * k ** 3;
  // zwei ähnliche Quader bzw. Würfel (Kanten mal k, ohne Volumen im Bild) – nur bei Kartons, Aquarien, Eiswürfeln (k ≤ 3)
  const boxes = c.id === "eis"
    ? [{ shape: "cube" as const, a: 1.4, labels: { a: "a" }, name: "klein" }, { shape: "cube" as const, a: 1.4 * k, labels: { a: `${k}a` }, name: "groß" }]
    : c.id === "karton" || c.id === "aquarium"
      ? [{ shape: "cuboid" as const, a: 2.4, b: 1.6, c: 1.5, labels: { a: "a", b: "b", c: "c" }, name: "klein" }, { shape: "cuboid" as const, a: 2.4 * k, b: 1.6 * k, c: 1.5 * k, labels: { a: `${k}a`, b: `${k}b`, c: `${k}c` }, name: "groß" }]
      : null;
  return {
    context: `volumen: ${c.id}`,
    // breiterer Abstand als üblich: sonst steht die Höhe „kc“ des großen Körpers dicht am kleinen und wirkt wie dessen Maß
    intro: [tx(c.text(k, u(v, c.unit))), ...(boxes ? [keyless({ t: "solid3d", parts: boxes, spread: (c.id === "eis" ? 1.4 : 2.4) * k * 0.75 } as Content)] : [])],
    steps: [{ ...st(c.unit === "l" || c.unit === "dm³" ? `Berechne das Volumen ${c.big}.` : `Berechne die Masse ${c.big}.`, [tx("", ng(V2, { unit: c.unit, mistakes: [mk(v * k, `Das Volumen wächst nicht nur mit k: Länge, Breite und Höhe werden je ${k}-mal so groß.`), mk(v * k * k, "k² gilt für Flächen. Beim Volumen kommt noch die dritte Richtung dazu: k³.")] })), keyLike(tx(" Das Volumen wächst mit k³, weil ", selm(["Länge, Breite und Höhe je mit k wachsen", "nur Länge und Breite wachsen", "k³ größer als k² ist"], 0, { 1: "Beim Volumen kommt die dritte Richtung Höhe dazu.", 2: "Das ist kein Grund – entscheidend sind die drei Richtungen." }), "."), tx(" Das Volumen wächst mit k³, weil ", selm(["Länge, Breite und Höhe je mit k wachsen.", "nur Länge und Breite wachsen.", "k³ größer als k² ist."], 0, { 1: "Beim Volumen kommt die dritte Richtung Höhe dazu.", 2: "Das ist kein Grund – entscheidend sind die drei Richtungen." }), "."))],
      `Der Körper wird in allen drei Richtungen ${k}-mal so groß. Was folgt daraus für das Volumen?`, `k³ = ${k}³ = ${k ** 3}; ${fmt(v)} · ${k ** 3} = ${u(V2, c.unit)}`,
      [W("Regel", "Bei ähnlichen Körpern ändert sich das Volumen (und damit die Masse) mit k³."), W("Rechnen", `${k}³ = ${k ** 3}`, [`${u(v, c.unit)} · ${k ** 3} = ${u(V2, c.unit)}`])]),
      hintRetry: `Länge, Breite und Höhe wachsen je mit dem Faktor ${k}. Wie viele Faktoren ${k} hat das Volumen dann?` }],
  };
}

// aehnlich-aussagen --------------------------------------------------------------

/** Aussage mit Urteil: richtige Begründung, Ablenker mit richtigem Urteil und falscher Begründung, Ablenker mit falschem Urteil */
interface Statement { s: string; t: boolean; right: string; badR: [string, string]; badV: [string, string] }

function aussagenPool(level: Level, rng: Rng): Statement[] {
  const a = randInt(rng, 2, 5), b = a + randInt(rng, 1, 4), c = randInt(rng, 2, 6);
  const trip = pick(rng, [[3, 4, 5], [5, 12, 13], [4, 5, 6], [2, 3, 4], [5, 6, 8]]);
  const kf = pick(rng, [2, 3, 1.5]);
  const w = pick(rng, [50, 60, 70, 40, 80]);
  const ab = `${a} cm × ${b} cm`;
  if (level === 1) return [
    { s: "Alle Quadrate sind zueinander ähnlich.", t: true, right: "Alle Winkel sind 90°, alle Seitenverhältnisse 1 : 1.",
      badR: ["Alle Quadrate haben vier Ecken.", "Vier Ecken hat jedes Viereck – das reicht nicht. Entscheidend sind gleiche Winkel und gleiche Seitenverhältnisse."],
      badV: [`Quadrate mit ${a} cm und ${b} cm Seitenlänge sind nicht ähnlich.`, `Das Quadrat mit ${a} cm lässt sich mit ¤k = \\frac{${texNum(b)}}{${texNum(a)}}¤ auf das andere vergrößern.`] },
    { s: "Alle Kreise sind zueinander ähnlich.", t: true, right: "Jeder Kreis lässt sich auf jeden anderen vergrößern.",
      badR: ["Alle Kreise sind rund, deshalb haben sie dieselbe Form.", "„Rund“ ist keine Begründung. Entscheidend ist: Man kann jeden Kreis auf jeden anderen vergrößern."],
      badV: [`Kreise mit ¤r = ${a}\\,\\text{cm}¤ und ¤r = ${b}\\,\\text{cm}¤ haben verschiedene Formen.`, `Den kleinen Kreis kannst du mit ¤k = \\frac{${texNum(b)}}{${texNum(a)}}¤ auf den großen vergrößern – die Form ist gleich.`] },
    { s: "Alle gleichseitigen Dreiecke sind zueinander ähnlich.", t: true, right: "Alle ihre Winkel sind 60°.",
      badR: ["Sie haben alle denselben Umfang.", "Der Umfang kann verschieden sein. Entscheidend sind die Winkel: immer 60°."],
      badV: ["Die Seiten können verschieden lang sein.", "Verschieden groß ist erlaubt – wichtig sind die gleichen Winkel."] },
    { s: `Ein Quadrat mit ${a} cm Seitenlänge und ein Rechteck mit ${ab} sind ähnlich.`, t: false, right: `Seitenverhältnis 1 : 1 gegen ${a} : ${b}.`,
      badR: ["Das Rechteck hat einen größeren Flächeninhalt als das Quadrat.", "Die Größe spielt für Ähnlichkeit keine Rolle – entscheidend ist das Seitenverhältnis."],
      badV: ["Beide haben nur rechte Winkel und eine gleich lange Seite.", "Gleiche Winkel reichen bei Vierecken nicht – auch die Seitenverhältnisse müssen gleich sein."] },
    { s: `Ein Dreieck mit den Seiten ${trip.join(" cm, ")} cm und eines mit ${trip.map((x) => fmt(x * kf)).join(" cm, ")} cm sind ähnlich.`, t: true, right: `Alle Seiten sind mit ${fmt(kf)} multipliziert.`,
      badR: ["Beide sind Dreiecke.", "Nicht alle Dreiecke sind ähnlich. Entscheidend: Alle Seiten sind mit demselben Faktor multipliziert."],
      badV: ["Die Seiten sind verschieden lang.", "Ähnliche Figuren dürfen verschieden groß sein. Prüfe, ob alle Seiten mit demselben Faktor multipliziert sind."] },
    { s: `Ein Rechteck mit ${ab} und eines mit ${a + c} cm × ${b + c} cm sind ähnlich.`, t: false, right: `Es wurde ${c} cm addiert, nicht mit einem Faktor multipliziert.`,
      badR: ["Das zweite Rechteck ist größer, also hat es eine andere Form.", "Verschieden groß dürfen ähnliche Figuren sein. Der Grund: Es wurde addiert statt multipliziert."],
      badV: ["Beide Seiten sind um gleich viel gewachsen, also bleibt die Form.", "Bei ähnlichen Figuren wird multipliziert, nicht addiert. Vergleiche die Seitenverhältnisse."] },
    { s: "Alle Dreiecke sind zueinander ähnlich.", t: false, right: "Ein gleichseitiges Dreieck hat andere Winkel als ein rechtwinkliges.",
      badR: ["Dreiecke können verschieden groß sein, dann sind sie nicht ähnlich.", "Verschieden groß ist erlaubt. Der Grund sind die verschiedenen Winkel."],
      badV: ["Die Winkelsumme ist in jedem Dreieck 180°, also sind die Winkel gleich.", "Die Summe ist gleich, aber die einzelnen Winkel können verschieden sein."] },
    { s: `Eine Raute mit Winkeln von ${w}° und ${180 - w}° und ein Quadrat mit gleicher Seitenlänge sind ähnlich.`, t: false, right: `Die Winkel sind verschieden: ${w}° und ${180 - w}° gegen 90°.`,
      badR: ["Die Raute hat einen kleineren Flächeninhalt.", "Die Größe entscheidet nicht. Der Grund sind die verschiedenen Winkel."],
      badV: ["Alle Seiten sind gleich lang, also stimmen auch die Verhältnisse.", "Gleiche Seiten reichen bei Vierecken nicht – auch die Winkel müssen gleich sein."] },
    { s: `Ein Rechteck mit ${ab} und eines mit ${2 * a} cm × ${2 * b} cm sind ähnlich.`, t: true, right: "Beide Seiten sind mit 2 multipliziert.",
      badR: ["Beide haben nur rechte Winkel.", "Rechte Winkel haben alle Rechtecke. Entscheidend ist, dass beide Seiten mit demselben Faktor 2 multipliziert sind."],
      badV: ["Das zweite Rechteck hat den vierfachen Flächeninhalt.", "Das stimmt, spricht aber nicht gegen Ähnlichkeit: Die Fläche wächst mit k² = 4."] },
    { s: "Zwei Kreise sind nur dann ähnlich, wenn sie denselben Radius haben.", t: false, right: "Alle Kreise sind ähnlich, auch mit verschiedenem Radius.",
      badR: ["Kreise sind nie ähnlich, weil man keine Winkel vergleichen kann.", "Doch: Jeder Kreis ist eine Vergrößerung eines anderen."],
      badV: ["Mit verschiedenen Radien sind sie verschieden groß, also nicht ähnlich.", "Verschieden groß ist bei ähnlichen Figuren erlaubt."] },
  ];
  if (level === 2) {
    const bw1 = pick(rng, [30, 40, 50]), bw2 = bw1 + pick(rng, [10, 15, 20].filter((d) => bw1 + d !== 90 - bw1));
    const n = randInt(rng, 2, 4);
    const d = randInt(rng, 1, Math.max(1, b - 1));
    const list: Statement[] = [
      { s: "Alle Rechtecke sind zueinander ähnlich.", t: false, right: `${ab} und ${a} cm × ${b + c} cm haben verschiedene Seitenverhältnisse.`,
        badR: [`${ab} und ${2 * a} cm × ${2 * b} cm sind nicht ähnlich.`, "Diese beiden sind ähnlich (k = 2) – das ist kein Gegenbeispiel."],
        badV: ["Alle Winkel sind 90°, also haben alle Rechtecke dieselbe Form.", "Gleiche Winkel reichen bei Rechtecken nicht – das Seitenverhältnis muss auch gleich sein."] },
      { s: "Alle Rauten sind zueinander ähnlich.", t: false, right: `Quadrat (90°) und Raute (${w}° und ${180 - w}°) haben verschiedene Winkel.`,
        badR: [`Rauten mit ${a} cm und ${b} cm Seitenlänge und gleichen Winkeln sind nicht ähnlich.`, "Diese beiden sind ähnlich – das ist kein Gegenbeispiel."],
        badV: ["Bei allen Rauten sind alle Seiten gleich lang, also stimmen alle Seitenverhältnisse überein.", "Gleiche Seitenverhältnisse reichen bei Vierecken nicht – auch die Winkel müssen gleich sein."] },
      { s: "Alle gleichschenkligen Dreiecke sind zueinander ähnlich.", t: false, right: `Basiswinkel von ${bw1}° und von ${bw2}° ergeben verschiedene Formen.`,
        badR: ["Die Schenkel können verschieden lang sein, deshalb passt die Form nicht.", "Verschieden lang ist erlaubt – der Grund sind die verschiedenen Winkel."],
        badV: ["Sie haben immer zwei gleich lange Seiten und zwei gleich große Basiswinkel.", "Zwei gleich lange Seiten legen die Form nicht fest – die Winkel können verschieden sein."] },
      { s: "Alle rechtwinkligen Dreiecke sind zueinander ähnlich.", t: false, right: `Die Winkel 90°, ${bw1}°, ${90 - bw1}° und 90°, ${bw2}°, ${90 - bw2}° passen nicht zusammen.`,
        badR: ["Die Hypotenusen können verschieden lang sein, darum sind sie nicht ähnlich.", "Verschieden groß ist erlaubt. Der Grund sind die verschiedenen spitzen Winkel."],
        badV: ["Sie haben alle einen 90°-Winkel, und die beiden anderen ergeben zusammen immer 90°.", "Ein gleicher Winkel reicht nicht – für ähnliche Dreiecke brauchst du zwei gleiche Winkel."] },
      { s: "Alle gleichschenklig-rechtwinkligen Dreiecke sind zueinander ähnlich.", t: true, right: "Ihre Winkel sind immer 90°, 45° und 45°.",
        badR: ["Sie haben alle einen rechten Winkel.", "Ein rechter Winkel allein reicht nicht. Entscheidend: Die anderen beiden sind immer 45°."],
        badV: ["Die Schenkel können verschieden lang sein.", "Verschieden groß ist erlaubt – die Winkel liegen fest: 90°, 45°, 45°."] },
      { s: "Alle regelmäßigen Sechsecke sind zueinander ähnlich.", t: true, right: "Alle Winkel sind 120°, alle Seiten gleich lang.",
        badR: ["Sie haben alle sechs Ecken.", "Sechs Ecken hat jedes Sechseck. Entscheidend: gleiche Winkel (120°) und gleich lange Seiten."],
        badV: [`Sechsecke mit ${a} cm und ${b} cm Seitenlänge sind nicht ähnlich.`, `Diese beiden sind ähnlich mit ¤k = \\frac{${texNum(b)}}{${texNum(a)}}¤.`] },
      { s: `Alle Rechtecke, deren lange Seite ${n}-mal so lang ist wie die kurze, sind zueinander ähnlich.`, t: true, right: `Rechte Winkel und immer das Seitenverhältnis 1 : ${n}.`,
        badR: ["Alle Rechtecke sind ähnlich.", "Nicht alle Rechtecke sind ähnlich – hier liegt es am gleichen Seitenverhältnis."],
        badV: [`${a} cm × ${n * a} cm und ${b} cm × ${n * b} cm sind nicht ähnlich.`, `Diese beiden sind ähnlich (Verhältnis 1 : ${n}).`] },
      { s: "Alle Parallelogramme sind zueinander ähnlich.", t: false, right: "Ein Rechteck und ein schiefes Parallelogramm haben verschiedene Winkel.",
        badR: ["Parallelogramme können verschieden groß sein, dann sind sie nicht ähnlich.", "Verschieden groß ist erlaubt. Der Grund sind verschiedene Winkel oder Seitenverhältnisse."],
        badV: ["Gegenüberliegende Seiten sind immer parallel und gleich lang, also ist die Form gleich.", "Das legt die Form nicht fest: Winkel und Seitenverhältnisse können verschieden sein."] },
      { s: `Alle gleichschenkligen Dreiecke mit einem Basiswinkel von ${bw1}° sind zueinander ähnlich.`, t: true, right: `Alle Winkel liegen fest: ${bw1}°, ${bw1}° und ${180 - 2 * bw1}°.`,
        badR: ["Sie haben zwei gleich lange Seiten.", "Zwei gleiche Seiten allein reichen nicht. Entscheidend: Alle Winkel liegen fest."],
        badV: ["Die Basis kann verschieden lang sein.", "Verschieden groß ist erlaubt – die Winkel sind gleich."] },
      { s: `Zwei Rechtecke mit gleichem Umfang sind ähnlich.`, t: false, right: `${ab} und ${a + d} cm × ${b - d} cm haben gleichen Umfang, aber verschiedene Seitenverhältnisse.`,
        badR: ["Rechtecke mit gleichem Umfang haben verschiedene Flächeninhalte.", "Die Fläche ist nicht der Grund – entscheidend sind die verschiedenen Seitenverhältnisse."],
        badV: ["Bei gleichem Umfang sind die Seiten zusammen gleich lang, also ist die Form gleich.", "Viele verschiedene Rechtecke haben denselben Umfang."] },
      { s: `Zwei rechtwinklige Dreiecke, die beide auch einen Winkel von ${bw2}° haben, sind ähnlich.`, t: true, right: `Sie stimmen in zwei Winkeln überein (90° und ${bw2}°).`,
        badR: ["Alle rechtwinkligen Dreiecke sind zueinander ähnlich.", "Nein – hier liegt es daran, dass noch ein zweiter Winkel gleich ist."],
        badV: ["Die Seiten können verschieden lang sein, deshalb sind sie nicht ähnlich.", "Verschieden groß ist erlaubt – zwei gleiche Winkel reichen für Ähnlichkeit."] },
    ];
    return list.filter((x) => !(x.s.startsWith("Zwei Rechtecke mit gleichem Umfang") && (b - d <= 0 || a + d === b - d || a + d === b)));
  }
  const A = a * b;
  const divs = [1, 2, 3, 4, 6].filter((x) => A % x === 0 && x !== a && x !== b && A / x !== a && A / x !== b && x !== A / x);
  const dd = divs.length ? pick(rng, divs) : 1;
  const P = pick(rng, [12, 15, 18, 24, 30]);
  return [
    { s: "Kongruente Figuren sind immer ähnlich.", t: true, right: "Sie sind ähnlich mit ¤k = 1¤.",
      badR: ["Sie haben gleich viele Ecken.", "Gleich viele Ecken reichen nicht. Entscheidend: Kongruenz ist Ähnlichkeit mit ¤k = 1¤."],
      badV: ["Ähnliche Figuren müssen verschieden groß sein.", "Der Faktor darf auch 1 sein – dann sind die Figuren gleich groß."] },
    { s: "Ähnliche Figuren sind immer kongruent.", t: false, right: `Quadrate mit ${a} cm und ${b} cm Seitenlänge sind ähnlich, aber nicht kongruent.`,
      badR: [`Quadrate mit ${a} cm und ${a} cm Seitenlänge sind ähnlich, aber nicht kongruent.`, "Diese beiden sind gleich groß – also kongruent. Kein Gegenbeispiel."],
      badV: ["Sie haben dieselben Winkel.", "Gleiche Winkel legen die Form fest, aber nicht die Größe."] },
    { s: "Zwei ähnliche Dreiecke, bei denen ein Paar entsprechender Seiten gleich lang ist, sind kongruent.", t: true, right: "Dann ist der Faktor ¤k = 1¤.",
      badR: ["Eine gleich lange Seite reicht immer für Kongruenz.", "Eine Seite allein reicht nicht – hier kommt die Ähnlichkeit dazu: k = 1."],
      badV: ["Die anderen Seiten können trotzdem verschieden lang sein.", "Bei ähnlichen Dreiecken haben alle Seitenpaare dasselbe Verhältnis. Ist eines 1 : 1, dann alle."] },
    { s: "Zwei Dreiecke, die in allen drei Winkeln übereinstimmen, sind kongruent.", t: false, right: `Seiten ${trip.join(" cm, ")} cm und ${trip.map((x) => fmt(x * 2)).join(" cm, ")} cm: gleiche Winkel, verschieden groß.`,
      badR: ["Für Kongruenz bräuchte man zusätzlich einen vierten gleichen Winkel.", "Ein Dreieck hat nur drei Winkel. Der Grund: Gleiche Winkel legen nur die Form fest, nicht die Größe."],
      badV: ["Drei gleiche Winkel reichen – das ist der Kongruenzsatz www für Dreiecke.", "Einen Kongruenzsatz „www“ gibt es nicht: Drei Winkel ergeben nur Ähnlichkeit."] },
    { s: "Zwei ähnliche Figuren mit gleichem Flächeninhalt sind kongruent.", t: true, right: "Aus ¤k^2 = 1¤ folgt ¤k = 1¤.",
      badR: ["Gleicher Flächeninhalt heißt immer gleiche Form.", "Allgemein falsch – hier gilt es nur, weil die Figuren schon ähnlich sind."],
      badV: ["Man muss auch den Umfang vergleichen.", "Der Flächeninhalt wächst mit k². Gleicher Flächeninhalt bedeutet k = 1."] },
    ...(dd !== 1 ? [{ s: "Zwei Rechtecke mit gleichem Flächeninhalt sind ähnlich.", t: false, right: `${ab} und ${dd} cm × ${A / dd} cm haben beide ${A} cm², aber verschiedene Seitenverhältnisse.`,
      badR: [`${ab} und ${b} cm × ${a} cm sind nicht ähnlich.`, "Diese beiden Rechtecke sind gleich – nur gedreht. Kein Gegenbeispiel."] as [string, string],
      badV: ["Bei gleichem Flächeninhalt passen die Rechtecke genau aufeinander.", "Viele verschiedene Rechtecke haben denselben Flächeninhalt."] as [string, string] }] : []),
    { s: "Zwei Kreise sind immer kongruent.", t: false, right: `Kreise mit ¤r = ${a}\\,\\text{cm}¤ und ¤r = ${b}\\,\\text{cm}¤ sind ähnlich, aber nicht kongruent.`,
      badR: ["Kreise sind nie ähnlich, weil sie keine Ecken haben.", "Doch, alle Kreise sind ähnlich. Der Grund: Sie können verschieden groß sein."],
      badV: ["Alle Kreise haben dieselbe Form, deshalb sind sie auch deckungsgleich.", "Ähnlich heißt nur gleiche Form. Kongruent verlangt zusätzlich k = 1."] },
    { s: "Zwei Quadrate mit gleichem Umfang sind kongruent.", t: true, right: "Gleicher Umfang heißt gleiche Seitenlänge, also ¤k = 1¤.",
      badR: ["Alle Quadrate sind zueinander kongruent, egal wie groß.", "Alle Quadrate sind ähnlich, aber nicht kongruent. Hier liegt es am gleichen Umfang."],
      badV: ["Quadrate können nur ähnlich sein, aber nie deckungsgleich.", "Zwei gleich große Quadrate sind kongruent – ähnlich mit ¤k = 1¤."] },
    { s: `Eine Figur und ihre Vergrößerung mit ¤k = ${texNum(kf)}¤ sind ähnlich, aber nicht kongruent.`, t: true, right: `Die Form bleibt, die Längen werden ${fmt(kf)}-mal so groß.`,
      badR: ["Bei einer Vergrößerung ändern sich die Winkel.", "Die Winkel bleiben gleich. Der Grund: Die Längen ändern sich."],
      badV: ["Sie sind auch kongruent, weil die Form gleich bleibt.", `Kongruent heißt deckungsgleich – dafür müsste k = 1 sein, hier ist k = ${fmt(kf)}.`] },
    { s: `Zwei ähnliche Dreiecke mit gleichem Umfang (${P} cm) sind kongruent.`, t: true, right: "Gleicher Umfang bei gleicher Form heißt ¤k = 1¤.",
      badR: ["Dreiecke mit gleichem Umfang sind immer kongruent.", "Allgemein falsch – hier gilt es nur wegen der Ähnlichkeit."],
      badV: ["Man bräuchte zusätzlich gleiche Flächeninhalte.", "Bei ähnlichen Figuren folgt aus gleichem Umfang schon k = 1."] },
    { s: "Zwei Rechtecke mit gleichem Seitenverhältnis sind kongruent.", t: false, right: `${ab} und ${2 * a} cm × ${2 * b} cm: ähnlich, aber verschieden groß.`,
      badR: ["Rechtecke mit gleichem Seitenverhältnis haben verschiedene Winkel.", "Alle Rechtecke haben rechte Winkel. Der Grund: Sie können verschieden groß sein."],
      badV: ["Gleiches Seitenverhältnis heißt, dass die Seiten gleich lang sind.", "Gleiches Seitenverhältnis heißt nur gleiche Form (ähnlich)."] },
    { s: "Zwei Figuren mit ¤k = 1¤ sind ähnlich, aber nicht kongruent.", t: false, right: "Bei ¤k = 1¤ sind sie sogar kongruent.",
      badR: ["Bei k = 1 sind sie verschieden groß.", "Bei k = 1 bleiben alle Längen gleich. Der Grund: Sie sind kongruent."],
      badV: ["Kongruent und ähnlich schließen sich aus.", "Kongruenz ist der Sonderfall der Ähnlichkeit mit ¤k = 1¤."] },
  ];
}

function aehnlichAussagen(level: Level, rng: Rng): Draft {
  const pool = aussagenPool(level, rng);
  // Richtig/Falsch ungefähr ausgeglichen
  const wantTrue = rng() < 0.5;
  const st0 = pick(rng, pool.filter((x) => x.t === wantTrue));
  const V = st0.t ? "Stimmt" : "Stimmt nicht", NV = st0.t ? "Stimmt nicht" : "Stimmt";
  const correct = `${V}: ${st0.right}`;
  // Ablenker: richtiges Urteil mit falscher Begründung, falsches Urteil, falsches Urteil mit falscher Begründung –
  // in wechselnder Auswahl, damit weder Präfix noch Begründung die Lösung verraten
  const oV = { o: `${V}: ${st0.badR[0]}`, msg: st0.badR[1] };
  const oN = { o: `${NV}: ${st0.badV[0]}`, msg: st0.badV[1] };
  const oNR = { o: `${NV}: ${st0.badR[0]}`, msg: st0.t ? "Die Aussage stimmt – und diese Begründung passt auch nicht." : "Die Aussage stimmt nicht – und diese Begründung passt auch nicht." };
  // richtige Begründung mit falschem Urteil: Die Begründung passt, zeigt aber das Gegenteil
  const oNC = { o: `${NV}: ${st0.right}`, msg: st0.t ? "Die Begründung stimmt – aber sie zeigt, dass die Aussage stimmt." : "Die Begründung stimmt – aber sie zeigt, dass die Aussage nicht stimmt." };
  // wechselnde Zusammenstellung: Weder „wortgleiche Begründungen streichen“ noch die Länge führen verlässlich zur Lösung
  // „Stimmt: …, darum nicht ähnlich“ wäre in sich widersprüchlich – oNR nur, wenn die falsche Begründung zum Urteil passen könnte
  const neg = /nicht|nie |keine/.test(st0.badR[0]);
  const nrOk = !(NV === "Stimmt" && neg) && !(NV === "Stimmt nicht" && !neg && /ähnlich|kongruent|gleiche Form/.test(st0.badR[0]));
  // „Stimmt: … nicht ähnlich“ (oV bei wahrer Aussage mit verneinender Begründung) wäre ebenfalls widersprüchlich
  const vOk = !(V === "Stimmt" && neg);
  const sets = [[oV, oN], [oN, oNC], [oV, oN, oNR], [oV, oN, oNC]].filter((set) => (nrOk || !set.includes(oNR)) && (vOk || !set.includes(oV)));
  const wrong = pick(rng, sets);
  const node = one(rng, correct, wrong);
  return {
    steps: [{ ...st(`Beurteile die Aussage und wähle die passende Begründung: „${st0.s}“`, [node],
      level === 3 ? `„${st0.s}“: Prüfe daran, was Form und Größe für ähnlich und kongruent bedeuten.` : "Ähnlich heißt: gleiche Winkel und alle Seiten mit demselben Faktor vergrößert oder verkleinert. Findest du ein Gegenbeispiel?",
      correct,
      [W("Prüfen", st0.t ? "Für alle Figuren dieser Art liegen Winkel und Seitenverhältnisse fest." : "Ein einziges Gegenbeispiel reicht, um die Aussage zu widerlegen."), W("Ergebnis", correct)]),
      hintRetry: level === 3
        ? (st0.t
          ? "Überlege, welcher Faktor k zwischen den beiden Figuren liegt. Was folgt aus diesem k für Winkel und Seitenlängen?"
          : "Suche ein Gegenbeispiel: zwei Figuren, auf die der erste Teil der Aussage zutrifft, der zweite aber nicht. Vergleiche Winkel, Seitenverhältnis und Größe.")
        : `Zeichne zwei passende Figuren zur Aussage, am besten verschieden groß. Vergleiche ihre Form, wo es sie gibt auch Winkel und Seitenverhältnisse, bei Kreisen die Radien, und entscheide dann.` }],
  };
}

// ===========================================================================
// Streifzug: Zentrische Streckung (Koordinatensystem, Achsenwerte, y nach oben)

type Coord = Extract<Content, { t: "coord" }>;
const addV = (p: Pt, v: Pt, f = 1): Pt => [p[0] + v[0] * f, p[1] + v[1] * f];
const eqP = (p: Pt, q: Pt) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
const inBox = (p: Pt, X: number, Y: number) => p[0] >= 0 && p[1] >= 0 && p[0] <= X && p[1] <= Y && Number.isInteger(p[0]) && Number.isInteger(p[1]);
const distinctPts = (ps: Pt[]) => ps.every((p, i) => ps.every((q, j) => i === j || !eqP(p, q)));
const pt2 = (p: Pt) => `(${fmt(p[0])} | ${fmt(p[1])})`;
/** negative Zahl in Klammern: 0,5 · (−4) */
const par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

/** „3 nach rechts und 2 nach oben“ */
function vecWords(v: Pt): string {
  const parts: string[] = [];
  if (v[0]) parts.push(`${fmt(Math.abs(v[0]))} nach ${v[0] > 0 ? "rechts" : "links"}`);
  if (v[1]) parts.push(`${fmt(Math.abs(v[1]))} nach ${v[1] > 0 ? "oben" : "unten"}`);
  return parts.join(" und ") || "0";
}

/** Relativvektor, bei dem k · v ganzzahlig ist (bei halben Faktoren gerade Komponenten) */
function relVec(rng: Rng, k: number, max: number): Pt {
  const even = !Number.isInteger(k);
  return retry(() => {
    const r = () => (even ? 2 * randInt(rng, -Math.floor(max / 2), Math.floor(max / 2)) : randInt(rng, -max, max));
    return [r(), r()] as Pt;
  }, (v) => Math.abs(v[0]) + Math.abs(v[1]) >= 2);
}

/** typische falsche Bildpunkte */
function streckMistakes(Z: Pt, P: Pt, k: number, name: string): { at: Pt; message: string }[] {
  const v: Pt = [P[0] - Z[0], P[1] - Z[1]];
  const ans = addV(Z, v, k);
  const ak = Math.abs(k);
  const out: { at: Pt; message: string }[] = [];
  const add = (at: Pt, message: string) => { if (!eqP(at, ans) && !out.some((o) => eqP(o.at, at))) out.push({ at, message }); };
  if (k < 0) {
    add(addV(Z, v, ak), "Bei negativem k liegt der Bildpunkt auf der anderen Seite von Z.");
    add(addV(P, v, ak), `Du bist von ${name} aus weitergegangen. Bei negativem k geht es von Z aus in die Gegenrichtung.`);
  } else {
    add(addV(P, v, k), `Du hast die ${fmt(k)}-fache Strecke an ${name} angehängt. Zähle von Z aus: Der Bildpunkt ist ${fmt(k)}-mal so weit von Z entfernt.`);
  }
  if (ak === 0.5) add(addV(Z, v, 2 * Math.sign(k)), "Du hast verdoppelt statt halbiert.");
  if (ak === 2) add(addV(Z, v, 0.5 * Math.sign(k)), "Du hast halbiert statt verdoppelt.");
  if (v[0] !== 0 && v[1] !== 0) {
    add([Z[0] + v[0] * k, Z[1] + v[1]], "Du hast nur den Weg nach rechts bzw. links mit k multipliziert. Der Weg nach oben bzw. unten wird auch mit k multipliziert.");
    add([Z[0] + v[0], Z[1] + v[1] * k], "Du hast nur den Weg nach oben bzw. unten mit k multipliziert. Der Weg nach rechts bzw. links wird auch mit k multipliziert.");
  }
  add([P[0] * k, P[1] * k], "Du hast vom Ursprung aus gestreckt. Das Zentrum ist aber Z.");
  return out;
}

function streckBildpunkt(level: Level, rng: Rng): Draft {
  const k = level === 1 ? 2 : level === 2 ? pick(rng, [0.5, 1.5]) : pick(rng, [-1, -2, -0.5, -1.5]);
  const X = 14, Y = 10;
  const { Z, P, Q } = retry(() => {
    const z: Pt = [randInt(rng, 1, X - 1), randInt(rng, 1, Y - 1)];
    return { Z: z, P: addV(z, relVec(rng, k, 4)), Q: addV(z, relVec(rng, k, 4)) };
  }, ({ Z, P, Q }) => {
    const P2 = addV(Z, [P[0] - Z[0], P[1] - Z[1]], k), Q2 = addV(Z, [Q[0] - Z[0], Q[1] - Z[1]], k);
    const pts = [Z, P, Q, P2, Q2];
    return pts.every((p) => inBox(p, X, Y)) && pts.every((p, i) => pts.every((q, j) => i === j || !eqP(p, q)))
      // P, Q und Z nicht auf einer Geraden (sonst überdecken sich die Hilfslinien)
      && Math.abs((P[0] - Z[0]) * (Q[1] - Z[1]) - (P[1] - Z[1]) * (Q[0] - Z[0])) > 1e-9;
  });
  const img = (p: Pt) => addV(Z, [p[0] - Z[0], p[1] - Z[1]], k);
  const node: Coord = {
    t: "coord", xMax: X, yMax: Y,
    points: [{ at: Z, label: "Z" }, { at: P, label: "P" }, { at: Q, label: "Q" }],
    place: [
      { gap: "gridpoint", label: "P′", answer: img(P), mistakes: streckMistakes(Z, P, k, "P") },
      { gap: "gridpoint", label: "Q′", answer: img(Q), mistakes: streckMistakes(Z, Q, k, "Q") },
    ],
  };
  const vP: Pt = [P[0] - Z[0], P[1] - Z[1]], vQ: Pt = [Q[0] - Z[0], Q[1] - Z[1]];
  const kv = (v: Pt): Pt => [v[0] * k, v[1] * k];
  return {
    steps: [{ ...st(`Strecke die Punkte P und Q zentrisch mit dem Zentrum Z und dem Faktor ¤k = ${texNum(k)}¤. Setze P′ und Q′.`, [node],
      k < 0 ? `Geh von Z nach P: ${vecWords(vP)}. Bei negativem k gehst du diesen Weg ${Math.abs(k) === 0.5 ? "halb so weit" : Math.abs(k) === 1.5 ? "eineinhalb-mal so weit" : `${fmt(Math.abs(k))}-mal so weit`} in die Gegenrichtung.` : `Geh von Z nach P: ${vecWords(vP)}. Diesen Weg gehst du von Z aus ${k === 0.5 ? "nur halb so weit" : k === 1.5 ? "eineinhalb-mal so weit" : `${fmt(k)}-mal`}.`,
      `P′${pt2(img(P))}, Q′${pt2(img(Q))}`,
      [
        W("Weg von Z", `Von Z nach P: ${vecWords(vP)}. Von Z nach Q: ${vecWords(vQ)}.`),
        W("Mal k", `Mit k = ${fmt(k)}: nach P′ ${vecWords(kv(vP))}, nach Q′ ${vecWords(kv(vQ))} – jeweils von Z aus.`, [`P′${pt2(img(P))}`, `Q′${pt2(img(Q))}`]),
      ]),
      hintRetry: `Der Weg von Z nach P ist ${vecWords(vP)}. Multipliziere jede Richtung mit ${fmt(k)}, von Z aus.` }],
  };
}

/** zufälliges Vieleck um Z (Relativvektoren), einfach und konvex genug */
function polyAround(rng: Rng, n: number, k: number, max: number, zInside: boolean): Pt[] {
  return retry(() => {
    const vs: Pt[] = [];
    for (let i = 0; i < 40 && vs.length < n; i++) {
      const v = relVec(rng, k, max);
      if (!zInside) { v[0] = Math.abs(v[0]) + (Number.isInteger(k) ? 1 : 2); }
      if (!vs.some((w) => eqP(w, v))) vs.push(v);
    }
    const cx = vs.reduce((s, p) => s + p[0], 0) / vs.length, cy = vs.reduce((s, p) => s + p[1], 0) / vs.length;
    return vs.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  }, (vs) => {
    if (vs.length < n) return false;
    let area = 0;
    for (let i = 0; i < n; i++) { const a = vs[i], b = vs[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(area) / 2 < (n === 3 ? 3 : 5)) return false;
    // konvex (alle Kreuzprodukte gleiches Vorzeichen) und keine sehr kurzen Seiten
    const cr = vs.map((a, i) => { const b = vs[(i + 1) % n], c = vs[(i + 2) % n]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); });
    if (!(cr.every((x) => x > 0) || cr.every((x) => x < 0))) return false;
    if (vs.some((a, i) => Math.hypot(vs[(i + 1) % n][0] - a[0], vs[(i + 1) % n][1] - a[1]) < 2)) return false;
    const inside = insidePoly(vs, [0, 0]);
    if (zInside !== inside) return false;
    if (zInside && vs.some((a, i) => { const b = vs[(i + 1) % n]; return Math.abs(a[0] * b[1] - a[1] * b[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]) < 1; })) return false;
    return true;
  }, 400);
}

function streckFigur(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? 4 : pick(rng, [3, 4]);
  const k = level === 1 ? pick(rng, [2, 2, 3]) : level === 2 ? pick(rng, [0.5, 0.5, 1.5]) : pick(rng, [-1.5, -1.5, -2]);
  const X = 16, Y = level === 3 ? 14 : 12;
  const { Z, V } = retry(() => {
    const vs = polyAround(rng, n, k, level === 2 ? 8 : level === 3 ? 4 : 4, level === 3);
    const flip = rng() < 0.5 ? -1 : 1;
    const V0 = vs.map(([x, y]) => [x * flip, y] as Pt);
    const V1 = flip < 0 ? [...V0].reverse() : V0;
    const z: Pt = [randInt(rng, 0, X), randInt(rng, 0, Y)];
    return { Z: z, V: V1 };
  }, ({ Z, V }) => V.every((v) => inBox(addV(Z, v), X, Y) && inBox(addV(Z, v, k), X, Y)) && inBox(Z, X, Y) && distinctPts([Z, ...V.map((v) => addV(Z, v)), ...V.map((v) => addV(Z, v, k))]));
  const names = LETTERS.slice(0, n);
  const P = V.map((v) => addV(Z, v));
  const Pb = V.map((v) => addV(Z, v, k));
  const node: Coord = {
    t: "coord", xMax: X, yMax: Y,
    polygons: [{ points: P }],
    points: [{ at: Z, label: "Z" }, ...P.map((p, i) => ({ at: p, label: names[i] }))],
    place: Pb.map((p, i) => ({ gap: "gridpoint" as const, label: names[i] + "′", answer: p, mistakes: streckMistakes(Z, P[i], k, names[i]) })),
    connect: "closed",
  };
  const fig = n === 3 ? "Dreieck" : "Viereck";
  return {
    steps: [{ ...st(`Strecke das ${fig} ${names.join("")} zentrisch mit dem Zentrum Z und ¤k = ${texNum(k)}¤. Setze die Bildpunkte.`, [node],
      k < 0 ? `Bei negativem k liegt der Bildpunkt auf der anderen Seite von Z. Geh von Z zum Eckpunkt und dann ${Math.abs(k) === 1.5 ? "eineinhalb-mal so weit" : `${fmt(Math.abs(k))}-mal so weit`} in die Gegenrichtung.` : `Nimm einen Eckpunkt, zum Beispiel ${names[0]}, und gehe von Z aus zu ihm. Diesen Weg nimm ${k === 0.5 ? "halb so weit" : k === 1.5 ? "eineinhalb-mal" : `${fmt(k)}-mal`}.`,
      names.map((nm, i) => `${nm}′${pt2(Pb[i])}`).join(", "),
      [
        W("Eckpunkte einzeln", `Jeder Eckpunkt wird von Z aus mit k = ${fmt(k)} gestreckt.`, names.map((nm, i) => `Z → ${nm}: ${vecWords(V[i])}  ⇒  Z → ${nm}′: ${vecWords([V[i][0] * k, V[i][1] * k])}`)),
        W("Verbinden", `Die Bildpunkte ergeben das Bild-${fig} ${names.map((x) => x + "′").join("")}.`),
      ]),
      hintRetry: `Der Weg von Z nach ${names[0]} ist ${vecWords(V[0])}. Multipliziere jede Richtung mit ${fmt(k)}, von Z aus.` }],
  };
}

function streckZentrumFaktor(level: Level, rng: Rng): Draft {
  const k = level === 1 ? pick(rng, [2, 3, 0.5, 1.5, 2.5]) : level === 2 ? pick(rng, [2, 3, 0.5, 1.5]) : pick(rng, [-1, -2, -0.5, -1.5, -1.5, -2.5]);
  const X = 16, Y = 12;
  const { Z, V } = retry(() => {
    const vs = polyAround(rng, 3, k, Math.abs(k) >= 2 ? 3 : 4, false);
    const flip = rng() < 0.5 ? -1 : 1;
    const V1 = vs.map(([x, y]) => [x * flip, y] as Pt);
    return { Z: [randInt(rng, 0, X), randInt(rng, 0, Y)] as Pt, V: flip < 0 ? [...V1].reverse() : V1 };
  }, ({ Z, V }) => V.every((v) => inBox(addV(Z, v), X, Y) && inBox(addV(Z, v, k), X, Y)) && inBox(Z, X, Y)
    && (level > 1 || V.some((v, i) => v[0] === V[(i + 1) % 3][0] || v[1] === V[(i + 1) % 3][1]))
    && (level !== 3 || [0, 1, 2].every((i) => [0, 1, 2].every((j) => i === j || V[i][0] * V[j][1] - V[i][1] * V[j][0] !== 0)))
    && distinctPts([Z, ...V.map((v) => addV(Z, v)), ...V.map((v) => addV(Z, v, k))]));
  const P = V.map((v) => addV(Z, v)), Pb = V.map((v) => addV(Z, v, k));
  const names = ["A", "B", "C"];
  const base: Coord = {
    t: "coord", xMax: X, yMax: Y,
    polygons: [{ points: P }, { points: Pb }],
    points: [...P.map((p, i) => ({ at: p, label: names[i] })), ...Pb.map((p, i) => ({ at: p, label: names[i] + "′" }))],
  };
  const kMist: Mistake[] = [mk(1 / k, "Andersherum: k = Bildstrecke : Originalstrecke."), mk(Math.round(100 / k) / 100, "Andersherum: k = Bildstrecke : Originalstrecke.")];
  if (level === 1) {
    base.points!.push({ at: Z, label: "Z" });
    base.lines = Pb.map((p, i) => ({ points: [Z, Math.abs(k) >= 1 ? p : P[i]], dashed: true, color: "muted" as const }));
    // eine Seite, deren Länge man gut abzählen kann (waagerecht oder senkrecht)
    const si = [0, 1, 2].find((i) => P[i][0] === P[(i + 1) % 3][0] || P[i][1] === P[(i + 1) % 3][1]) ?? 0;
    const a = [names[si], names[(si + 1) % 3]].sort().join("");
    const len0 = Math.hypot(P[(si + 1) % 3][0] - P[si][0], P[(si + 1) % 3][1] - P[si][1]);
    return {
      steps: [{ ...st("Das Dreieck A′B′C′ ist das Bild von ABC bei einer zentrischen Streckung mit Zentrum Z. Bestimme k.", [base, tx("k = ", ng(k, { mistakes: [...kMist, mk(len0 * k - len0, "Du hast die Differenz der Längen berechnet. Der Faktor ist ein Quotient.")] }))],
        `Nimm die Seite ${a} und ihre Bildseite ${a.split("").map((x) => x + "′").join("")}. Wie viele Kästchen hat die Bildseite im Vergleich zur Originalseite?`,
        `k = ${fmt(len0 * k)} : ${fmt(len0)} = ${fmt(k)}`,
        [W("Vergleichen", `${a} ist ${fmt(len0)} Kästchen lang, ${a.split("").map((x) => x + "′").join("")} ist ${fmt(len0 * k)} Kästchen lang.`),
          W("Faktor", `k = Bildstrecke : Originalstrecke = ${fmt(len0 * k)} : ${fmt(len0)} = ${fmt(k)}`)]),
        hintRetry: `Die Bildseite ${a.split("").map((x) => x + "′").join("")} ist ${fmt(len0 * k)} Kästchen lang. Zähle die Originalseite ${a} genauso aus.` }],
    };
  }
  const mids = [0, 1, 2].map((i) => [(P[i][0] + Pb[i][0]) / 2, (P[i][1] + Pb[i][1]) / 2] as Pt)
    .filter((m0, i, arr) => Number.isInteger(m0[0]) && Number.isInteger(m0[1]) && !eqP(m0, Z) && arr.findIndex((o) => eqP(o, m0)) === i);
  const zGap = { gap: "gridpoint" as const, label: "Z", answer: Z, ...(mids.length ? { mistakes: mids.map((at) => ({ at, message: "Z liegt nicht einfach in der Mitte zwischen einem Punkt und seinem Bildpunkt. Zeichne die Geraden AA′, BB′ und CC′ – Z ist ihr Schnittpunkt." })) } : {}) };
  const node: Coord = { ...base, place: [zGap] };
  if (level === 2) {
    return {
      steps: [{ ...st("A′B′C′ ist das Bild von ABC bei einer zentrischen Streckung. Setze das Zentrum Z.", [node],
        "Verbinde A mit A′ und B mit B′. Wo schneiden sich die beiden Geraden?",
        `Z${pt2(Z)}: Schnittpunkt der Geraden AA′, BB′ und CC′.`,
        [W("Geraden", "Zeichne (gedanklich) die Geraden durch A und A′, durch B und B′, durch C und C′."), W("Schnittpunkt", `Sie schneiden sich in Z${pt2(Z)}.`)]),
        hintRetry: `Von A${pt2(P[0])} nach A′${pt2(Pb[0])} sind es ${vecWords([Pb[0][0] - P[0][0], Pb[0][1] - P[0][1]])}. Zeichne die Gerade AA′.` }],
    };
  }
  return {
    steps: [{ ...st("A′B′C′ ist das Bild von ABC bei einer zentrischen Streckung. Setze das Zentrum Z und gib k an.", [node, tx("k = ", ng(k, { signed: true, mistakes: [...kMist, mk(-k, k < 0 ? "Achte auf das Vorzeichen: Liegt das Bild auf der anderen Seite von Z, ist k negativ." : "Achte auf das Vorzeichen: Liegen Punkt und Bildpunkt auf derselben Seite von Z, ist k positiv.")] }))],
      "Wo schneiden sich AA′ und BB′? Liegen A und A′ auf verschiedenen Seiten dieses Punktes, welches Vorzeichen hat dann k?",
      `Z${pt2(Z)}, k = ${fmt(k)}`,
      [W("Zentrum", `Die Geraden AA′, BB′ und CC′ schneiden sich in Z${pt2(Z)}.`),
        W("Faktor", `Z → A: ${vecWords(V[0])}; Z → A′: ${vecWords([V[0][0] * k, V[0][1] * k])} – ${fmt(Math.abs(k))}-mal so weit, ${k < 0 ? "in Gegenrichtung" : "in dieselbe Richtung"}.`, [`k = ${fmt(k)}`])]),
      hintRetry: `Von A${pt2(P[0])} nach A′${pt2(Pb[0])} sind es ${vecWords([Pb[0][0] - P[0][0], Pb[0][1] - P[0][1]])}. Verlängere die Gerade AA′.` }],
  };
}

function streckKoordinaten(level: Level, rng: Rng): Draft {
  const signed = level > 1;
  const fmtP = (p: Pt) => `(${fmt(p[0])} | ${fmt(p[1])})`;
  if (level <= 2) {
    const k = level === 1 ? pick(rng, [2, 3]) : pick(rng, [0.5, 0.5, 1.5]);
    const names = pick(rng, [["A", "B", "C"], ["P", "Q", "R"], ["D", "E", "F"]]);
    const pts: Pt[] = [];
    while (pts.length < 3) {
      const p: Pt = level === 1 ? [randInt(rng, 0, 6), randInt(rng, 0, 6)] : [2 * randInt(rng, -5, 5), 2 * randInt(rng, -5, 5)];
      if ((p[0] || p[1]) && !pts.some((q) => eqP(p, q)) && (level === 1 || p[0] < 0 || p[1] < 0 || pts.some((q) => q[0] < 0 || q[1] < 0) || pts.length < 2)) pts.push(p);
    }
    const coordMist = (v: number): Mistake[] => [
      mk(v + k, `Du hast ${fmt(k)} addiert. Bei der Streckung am Ursprung wird jede Koordinate mit k multipliziert.`),
      ...(k === 0.5 ? [mk(v * 2, "Du hast verdoppelt statt halbiert.")] : [mk(v / k, `Du hast durch ${fmt(k)} geteilt. Jede Koordinate wird mit k multipliziert.`)]),
      mk(v, "Du hast die Koordinate nicht verändert. Beide Koordinaten werden mit k multipliziert."),
      ...(signed ? [mk(-v * k, "Achte auf das Vorzeichen: Bei positivem k bleibt es gleich.")] : []),
    ];
    const lines: Content[] = pts.map((p, i) => tx(`${names[i]}${fmtP(p)}  →  ${names[i]}′(`, ng(p[0] * k, { signed, mistakes: coordMist(p[0]) }), " | ", ng(p[1] * k, { signed, mistakes: coordMist(p[1]) }), ")"));
    const lage = k < 0 ? `auf der anderen Seite von O als ${names[0]}` : k > 1 ? `auf demselben Strahl wie ${names[0]}, nur weiter außen` : `auf demselben Strahl wie ${names[0]}, nur näher an O`;
    return {
      steps: [{ ...st(`Bilde die Punkte durch die zentrische Streckung mit dem Zentrum O(0 | 0) und ¤k = ${texNum(k)}¤ ab.`, lines,
        `Multipliziere beide Koordinaten von ${names[0]}${fmtP(pts[0])} mit ${fmt(k)}.`,
        pts.map((p, i) => `${names[i]}′${fmtP([p[0] * k, p[1] * k])}`).join(", "),
        [W("Regel", "Streckung am Ursprung: (x | y) → (k · x | k · y)."), W("Rechnen", `Jede Koordinate mal ${fmt(k)}:`, pts.map((p, i) => `${names[i]}′(${fmt(k)} · ${par(p[0])} | ${fmt(k)} · ${par(p[1])}) = ${names[i]}′${fmtP([p[0] * k, p[1] * k])}`))]),
        hintRetry: `Bei k = ${fmt(k)} liegt ${names[0]}′ ${lage}. Rechne dann zuerst die x-Koordinate und danach die y-Koordinate aus.` }],
    };
  }
  const k = pick(rng, [-0.5, 2, -2, 1.5, -1.5, 0.5, 3, -1, 2.5, -3]);
  const even = !Number.isInteger(k);
  const r = () => (even ? 2 : 1) * randInt(rng, -4, 4);
  const P = retry(() => [r(), r()] as Pt, (p) => p[0] !== 0 && p[1] !== 0 && Math.abs(p[0]) !== Math.abs(p[1]));
  const Q = retry(() => [r(), r()] as Pt, (p) => (p[0] !== 0 || p[1] !== 0) && !eqP(p, P));
  const Pb: Pt = [P[0] * k, P[1] * k], Qb: Pt = [Q[0] * k, Q[1] * k];
  const kMist = [mk(1 / k, "Andersherum: k = Bildkoordinate : Originalkoordinate."), mk(Pb[0] - P[0], "Du hast die Differenz berechnet. k ist der Quotient aus Bild- und Originalkoordinate.")];
  return {
    steps: [{ ...st("Bei einer zentrischen Streckung mit Zentrum O(0 | 0) wird P auf P′ abgebildet. Bestimme k und das Bild von Q.", [
      tx(`P${fmtP(P)}  →  P′${fmtP(Pb)}`),
      tx("k = ", ng(k, { signed: true, mistakes: kMist })),
      tx(`Q${fmtP(Q)}  →  Q′(`, ng(Qb[0], { signed: true, mistakes: [mk(Q[0] / k, "Du hast durch k geteilt statt mit k multipliziert."), mk(-Qb[0], "Achte auf das Vorzeichen.")] }), " | ", ng(Qb[1], { signed: true, mistakes: [mk(Q[1] / k, "Du hast durch k geteilt statt mit k multipliziert."), mk(-Qb[1], "Achte auf das Vorzeichen.")] }), ")"),
    ], `Teile die x-Koordinate von P′${fmtP(Pb)} durch die x-Koordinate von P${fmtP(P)}. Prüfe das Ergebnis an der y-Koordinate.`,
    `k = ${fmt(Pb[0])} : ${par(P[0])} = ${fmt(k)}; Q′${fmtP(Qb)}`,
    [W("Faktor", "k = Bildkoordinate : Originalkoordinate", [`k = ${fmt(Pb[0])} : ${par(P[0])} = ${fmt(k)}`, `Probe: ${fmt(k)} · ${par(P[1])} = ${fmt(Pb[1])}`]),
      W("Bild von Q", `Q′(${fmt(k)} · ${par(Q[0])} | ${fmt(k)} · ${par(Q[1])}) = Q′${fmtP(Qb)}`)]),
      hintRetry: `Hast du k bestimmt, multipliziere beide Koordinaten von Q${fmtP(Q)} damit, zuerst ${par(Q[0])} · k. Bei negativem k wechselt das Vorzeichen.` }],
  };
}

function streckEigenschaften(level: Level, rng: Rng): Draft {
  const k = pick(rng, [2, 3, 4]), h = pick(rng, [0.5, 0.25]);
  const kn = pick(rng, [-2, -3, -0.5]), knB = pick(rng, [-2, -3]);
  const [a, b] = pick(rng, [[2, 3], [3, 0.5], [2, -1], [-2, 1.5], [0.5, 4], [-1, -2], [3, 2]]);
  const kq = pick(rng, [2, 4, 5, 0.5, 0.25]);
  // g = Gruppe: Aussagen derselben Gruppe verraten sich gegenseitig und kommen nie zusammen vor
  type S = { g: string; s: string; ok: boolean; msg: string };
  const pool: S[] = level === 1 ? [
    { g: "winkel", s: `Bei einer zentrischen Streckung mit ¤k = ${k}¤ bleiben alle Winkel gleich groß.`, ok: true, msg: "Die Streckung ändert nur die Größe, nicht die Form – Winkel bleiben erhalten." },
    { g: "winkel", s: `Bei ¤k = ${k}¤ werden alle Winkel ${k}-mal so groß.`, ok: false, msg: "Winkel ändern sich bei einer zentrischen Streckung nicht, nur die Längen." },
    { g: "zentrum", s: "Das Zentrum Z bleibt bei der Streckung an seinem Platz.", ok: true, msg: "Z hat von sich selbst den Abstand 0, und k · 0 = 0 – Z bleibt, wo es ist." },
    { g: "zentrum", s: `Bei ¤k = ${k}¤ wird auch das Zentrum Z verschoben.`, ok: false, msg: "Z hat von sich selbst den Abstand 0, und k · 0 = 0 – Z bleibt, wo es ist." },
    { g: "laenge", s: `Bei ¤k = ${k}¤ ist jede Bildstrecke ${k}-mal so lang wie die Originalstrecke.`, ok: true, msg: "Alle Längen werden mit k multipliziert." },
    { g: "laenge", s: `Bei ¤k = ${k}¤ ist jede Bildstrecke ${k} cm länger als die Originalstrecke.`, ok: false, msg: "Die Längen werden mit k multipliziert, nicht um k verlängert." },
    { g: "aehnlich", s: "Bildfigur und Originalfigur sind ähnlich.", ok: true, msg: "Gleiche Winkel, alle Längen mit demselben Faktor: Das ist Ähnlichkeit." },
    { g: "aehnlich", s: `Bei ¤k = ${k}¤ sind Bildfigur und Originalfigur kongruent.`, ok: false, msg: `Kongruent wären sie nur bei k = 1. Bei k = ${k} sind sie ähnlich, aber verschieden groß.` },
    { g: "klein", s: `Bei ¤k = ${texNum(h)}¤ wird die Figur vergrößert.`, ok: false, msg: "Für 0 < k < 1 wird die Figur verkleinert." },
    { g: "klein", s: `Bei ¤k = ${texNum(h)}¤ wird die Figur verkleinert.`, ok: true, msg: "Für 0 < k < 1 werden alle Längen kürzer." },
    { g: "gerade", s: "Ein Punkt P, sein Bildpunkt P′ und das Zentrum Z liegen auf einer Geraden.", ok: true, msg: "P′ liegt auf der Geraden ZP – das ist die Idee der zentrischen Streckung." },
    { g: "pp", s: `Bei ¤k = ${k}¤ ist die Strecke PP′ ${k}-mal so lang wie ZP.`, ok: false, msg: `ZP′ ist ${k}-mal so lang wie ZP, also ist PP′ ${k === 2 ? "nur so lang wie ZP" : `nur ${k - 1}-mal so lang wie ZP`}.` },
  ] : level === 2 ? [
    { g: "par", s: "Jede Bildstrecke ist parallel zu ihrer Originalstrecke.", ok: true, msg: "A′ und B′ entstehen mit demselben Faktor – die Bildstrecke hat dieselbe Richtung wie AB." },
    { g: "par", s: "Eine Bildstrecke steht senkrecht auf ihrer Originalstrecke.", ok: false, msg: "Bild- und Originalstrecke sind parallel, nicht senkrecht." },
    { g: "flaeche", s: `Bei ¤k = ${k}¤ wird der Flächeninhalt ${k}-mal so groß.`, ok: false, msg: `Länge und Breite werden je ${k}-mal so groß – der Flächeninhalt also k² = ${k * k}-mal.` },
    { g: "flaeche", s: `Bei ¤k = ${k}¤ wird der Flächeninhalt ${k * k}-mal so groß.`, ok: true, msg: "Der Flächeninhalt ändert sich mit k²." },
    { g: "seite", s: `Bei ¤k = ${texNum(kn)}¤ liegt jeder Bildpunkt auf der anderen Seite von Z.`, ok: true, msg: "Negatives k heißt: von Z aus in Gegenrichtung." },
    { g: "seite", s: `Bei ¤k = ${texNum(kn)}¤ liegt jeder Bildpunkt auf derselben Seite von Z wie sein Punkt.`, ok: false, msg: "Negatives k heißt: von Z aus in Gegenrichtung, also auf der anderen Seite." },
    { g: "laenge", s: `Bei ¤k = ${texNum(knB)}¤ werden alle Strecken kürzer, weil k negativ ist.`, ok: false, msg: `Das Vorzeichen sagt nur, auf welcher Seite von Z das Bild liegt. Die Strecken werden ${-knB}-mal so lang.` },
    { g: "laenge", s: `Bei ¤k = ${texNum(knB)}¤ wird jede Strecke ${-knB}-mal so lang.`, ok: true, msg: `Für die Länge zählt nur die Zahl ohne Vorzeichen: ${-knB}.` },
    { g: "eins", s: "Bei ¤k = 1¤ ist die Bildfigur deckungsgleich mit der Originalfigur und liegt genau auf ihr.", ok: true, msg: "Mit k = 1 bleibt jeder Punkt an seinem Platz." },
    { g: "eins", s: "Bei ¤k = 1¤ wird die Figur an Z gespiegelt.", ok: false, msg: "Bei k = 1 bleibt jeder Punkt an seinem Platz. Die Spiegelung an Z ist k = −1." },
    { g: "gerade", s: "Eine Gerade durch Z wird auf sich selbst abgebildet.", ok: true, msg: "Alle Bildpunkte liegen auf derselben Geraden durch Z." },
    { g: "umfang", s: `Bei ¤k = ${k}¤ wird der Umfang ${k * k}-mal so groß.`, ok: false, msg: `Der Umfang ist eine Länge und wird ${k}-mal so groß. Nur Flächen wachsen mit k².` },
  ] : [
    { g: "nach", s: `Streckt man erst mit ¤k_1 = ${texNum(a)}¤ und dann mit ¤k_2 = ${texNum(b)}¤ (gleiches Zentrum), ergibt das eine Streckung mit ¤k = ${texNum(a * b)}¤.`, ok: true, msg: "Die Faktoren werden multipliziert: k = k₁ · k₂." },
    { g: "nach", s: `Streckt man erst mit ¤k_1 = ${texNum(a)}¤ und dann mit ¤k_2 = ${texNum(b)}¤ (gleiches Zentrum), ergibt das eine Streckung mit ¤k = ${texNum(a + b)}¤.`, ok: false, msg: "Die Faktoren werden multipliziert, nicht addiert: Erst wird jede Länge mal k₁ genommen, dann das Ergebnis mal k₂." },
    { g: "umkehr", s: `Die Streckung mit ¤k = ${texNum(kq)}¤ wird durch die Streckung mit ¤k = ${texNum(1 / kq)}¤ (gleiches Zentrum) rückgängig gemacht.`, ok: true, msg: `${fmt(kq)} · ${fmt(1 / kq)} = 1 – danach ist alles wieder am alten Platz.` },
    { g: "umkehr", s: `Die Streckung mit ¤k = ${texNum(kq)}¤ wird durch die Streckung mit ¤k = ${texNum(-kq)}¤ (gleiches Zentrum) rückgängig gemacht.`, ok: false, msg: `${fmt(kq)} · (${fmt(-kq)}) ist nicht 1. Rückgängig macht man sie mit dem Kehrwert.` },
    { g: "minus1", s: "Zweimal hintereinander mit ¤k = -1¤ strecken (gleiches Zentrum) ergibt wieder die Originalfigur.", ok: true, msg: "(−1) · (−1) = 1." },
    { g: "minus1", s: "Zweimal hintereinander mit ¤k = -1¤ strecken (gleiches Zentrum) ergibt eine Streckung mit ¤k = -2¤.", ok: false, msg: "Die Faktoren werden multipliziert: (−1) · (−1) = 1." },
    { g: "spiegel", s: "Die Streckung mit ¤k = -1¤ ist eine Punktspiegelung an Z.", ok: true, msg: "Jeder Punkt geht gleich weit durch Z auf die andere Seite – genau wie bei der Punktspiegelung." },
    { g: "spiegel", s: "Die Streckung mit ¤k = -1¤ ist eine Achsenspiegelung.", ok: false, msg: "Jeder Punkt geht durch Z auf die andere Seite – das ist eine Punktspiegelung an Z." },
    { g: "flaeche", s: `Zwei Streckungen mit ¤k_1 = ${texNum(a)}¤ und ¤k_2 = ${texNum(b)}¤ nacheinander ändern den Flächeninhalt mit dem Faktor ${fmt((a * b) ** 2)}.`, ok: true, msg: `k = ${fmt(a * b)}, der Flächeninhalt ändert sich mit k² = ${fmt((a * b) ** 2)}.` },
    { g: "flaeche", s: `Zwei Streckungen mit ¤k_1 = ${texNum(a)}¤ und ¤k_2 = ${texNum(b)}¤ nacheinander ändern den Flächeninhalt mit dem Faktor ${fmt(Math.abs(a * b))}.`, ok: false, msg: `Der Gesamtfaktor ist k = ${fmt(a * b)}; für den Flächeninhalt brauchst du k².` },
    { g: "umkehr", s: "Streckt man erst mit ¤k = 2¤ und dann mit ¤k = 0{,}5¤ (gleiches Zentrum), bleibt die Figur, wo sie war.", ok: true, msg: "2 · 0,5 = 1." },
    { g: "nach", s: `Zwei Streckungen nacheinander mit ¤k_1 = ${texNum(a)}¤ und ¤k_2 = ${texNum(b)}¤ vergrößern alle Strecken mit dem Faktor ${fmt(Math.abs(a) + Math.abs(b))}.`, ok: false, msg: `Die Faktoren werden multipliziert: Die Strecken werden ${fmt(Math.abs(a * b))}-mal so lang.` },
  ];
  const nTrue = randInt(rng, 1, 3);
  const chosen = retry(() => shuffle(rng, pool).filter((x, i, arr) => arr.findIndex((y) => y.g === x.g) === i).slice(0, 4),
    (list) => list.length === 4 && list.filter((x) => x.ok).length === nTrue && new Set(list.map((x) => x.s)).size === 4);
  const rows: Inline[][][] = chosen.map((x) => [[x.s], [selm(["stimmt", "stimmt nicht"], x.ok ? 0 : 1, { [x.ok ? 1 : 0]: x.msg })]]);
  return {
    steps: [{ ...st("Stimmt die Aussage über die zentrische Streckung? Entscheide für jede Zeile.", [{ t: "table", head: [["Aussage"], [""]], rows }],
      level === 3 ? `Strecke erst mit ${fmt(a)}, dann mit ${fmt(b)}. Welcher Gesamtfaktor ergibt sich, und auf welcher Seite liegt die Bildstrecke?` : "Zeichne ein kleines Dreieck und Z. Nennt die Aussage einen Faktor k, rechne mit den Längen; bei Parallelität oder einer Geraden durch Z prüfe, ob Bild und Original dieselbe Richtung haben bzw. die Gerade durch Z geht.",
      chosen.map((x, i) => `(${i + 1}) ${x.ok ? "stimmt" : "stimmt nicht"}`).join(", "),
      chosen.map((x, i) => W(`Aussage ${i + 1}`, `${x.ok ? "Stimmt" : "Stimmt nicht"}: ${x.msg}`))),
      hintRetry: level === 3
        ? `Eine Seite der Länge 2 wird mit ${fmt(a)} gestreckt und ist danach ${fmt(Math.abs(2 * a))} lang${a < 0 ? " und liegt auf der anderen Seite" : ""}. Dann wirkt ${fmt(b)} noch einmal.`
        : `Aus der Seite 2 wird mit ${fmt(k)} die Seite ${fmt(2 * k)}. Bei einer Seite 3 ergibt sich ${fmt(3 * k)}.` }],
  };
}

// ===========================================================================
// 4.2 Ähnlichkeitssätze bei Dreiecken

const GR1 = ["α", "β", "γ"], GR2 = ["δ", "ε", "φ"];

// Planfiguren für Dreieckspaare (Mathe-Koordinaten): zwei verschieden geformte Dreiecke, damit das Bild keine Ähnlichkeit vortäuscht
// oder verrät; die Stücke stehen nur als Namen bzw. als gegebene Werte daran.
const PLAN_P: Pt[] = [[0, 0], [5.4, 0], [1.7, 3.3]];
const PLAN_Q: Pt[] = [[0, 0], [4.6, 0], [3.1, 2.8]];
/**
 * Planfigur aus Winkeln, nur in der Rangfolge treu: der kleinste gegebene Winkel wird mit tmpl[0], der mittlere mit tmpl[1], der
 * größte mit tmpl[2] gezeichnet (Grundseite AB waagerecht, C oben). So passen die Bögen zu den Zahlen (gleich große Winkel sehen
 * ähnlich groß aus), die Formen bleiben aber verschieden und nicht maßstäblich – die Ähnlichkeit ist nicht ablesbar.
 */
function rankTri(w: number[], tmpl: [number, number, number], base: number): Pt[] {
  const order = [0, 1, 2].sort((i, j) => w[i] - w[j] || i - j);
  const t: number[] = [];
  order.forEach((idx, rank) => { t[idx] = tmpl[rank]; });
  const ac = (base * Math.sin(rad(t[1]))) / Math.sin(rad(t[0] + t[1]));
  return [[0, 0], [base, 0], [ac * Math.cos(rad(t[0])), ac * Math.sin(rad(t[0]))]];
}
const RANK_P: [number, number, number] = [40, 62, 78];
const RANK_Q: [number, number, number] = [44, 56, 80];

/** Seite a, b, c (gegenüber A, B, C) → Kante des Polygons (Kante i von Ecke i zu i + 1) */
const EDGE_OF_SIDE = [1, 2, 0];
const AEHNLICH = ["ähnlich", "nicht ähnlich"];

function thirdAngleMistakes(x: number, y: number): Mistake[] {
  return [mk(x + y, "Das ist die Summe der beiden bekannten Winkel. Die Winkelsumme im Dreieck ist 180°."), mk(360 - x - y, "Die Winkelsumme im Dreieck ist 180°, nicht 360°.")];
}

// aehnlichkeitssatz-ww ------------------------------------------------------------

function wwSatz(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const w1 = triAngles(rng, 30, 110);
    const similar = rng() < 0.55;
    let w2: number[];
    if (similar) w2 = retry(() => shuffle(rng, [...w1]), (x) => x.some((v, i) => v !== w1[i]));
    else {
      // gleiche Winkel-Multimenge ausschließen (sonst wären die Dreiecke doch ähnlich)
      const key = (w: number[]) => [...w].sort((x, y) => x - y).join(",");
      w2 = retry(() => {
        const d = pick(rng, [-12, -8, -6, 6, 8, 12]);
        const keep = randInt(rng, 0, 2);
        const others = [0, 1, 2].filter((i) => i !== keep);
        const x = [...w1];
        x[others[0]] += d; x[others[1]] -= d;
        return shuffle(rng, x);
      }, (x) => key(x) !== key(w1) && x.every((v) => v >= 20));
    }
    // gegeben: ABC α, β; DEF zwei Winkel (Stufe 1: δ, ε; Stufe 2: eine andere Auswahl)
    const miss2 = level === 1 ? 2 : pick(rng, [0, 1]);
    const known2 = [0, 1, 2].filter((i) => i !== miss2);
    const same = similar;
    const sel = selm(AEHNLICH, same ? 0 : 1, same ? { 1: "Vergleiche die Größen der Winkel, nicht ihre Namen: Kommen in beiden Dreiecken dieselben drei Winkel vor?" } : { 0: "Nicht alle Winkel stimmen überein. Für ähnliche Dreiecke müssen zwei (und damit alle drei) Winkel gleich sein." });
    const line1 = tx(`Dreieck ABC:  α = ${deg(w1[0])},  β = ${deg(w1[1])},  γ = `, ng(w1[2], { unit: "°", decimal: false, mistakes: thirdAngleMistakes(w1[0], w1[1]) }));
    const parts2: Inline[] = ["Dreieck DEF:  "];
    known2.forEach((i) => parts2.push(`${GR2[i]} = ${deg(w2[i])},  `));
    parts2.push(`${GR2[miss2]} = `, ng(w2[miss2], { unit: "°", decimal: false, mistakes: thirdAngleMistakes(w2[known2[0]], w2[known2[1]]) }));
    const sorted = (w: number[]) => [...w].sort((x, y) => x - y).map(deg).join(", ");
    // Planfigur: Ecken und Winkel nur mit Namen (keine Gradzahlen), Formen bewusst verschieden – sonst wäre die Ähnlichkeit ablesbar
    const plan = pairFigure(rankTri(w1, RANK_P, 5.4), rankTri(w2, RANK_Q, 4.6), { namesP: ["A", "B", "C"], namesQ: ["D", "E", "F"], anglesP: [[0, GR1[0]], [1, GR1[1]], [2, GR1[2]]], anglesQ: [[0, GR2[0]], [1, GR2[1]], [2, GR2[2]]] });
    return {
      steps: [{ ...st("Berechne die fehlenden Winkel und entscheide, ob die Dreiecke ähnlich sind.", [keyless(plan), keyless(tx("Skizze, nicht maßstäblich")), line1, tx(...parts2), tx("Die Dreiecke sind ", sel, ".")],
        "Die Winkelsumme im Dreieck ist 180°. Danach vergleichst du die Winkelgrößen.",
        `γ = ${deg(w1[2])}, ${GR2[miss2]} = ${deg(w2[miss2])}; ${same ? "ähnlich" : "nicht ähnlich"}`,
        [W("Winkelsumme", `γ = 180° − ${deg(w1[0])} − ${deg(w1[1])} = ${deg(w1[2])}`, [`${GR2[miss2]} = 180° − ${deg(w2[known2[0]])} − ${deg(w2[known2[1]])} = ${deg(w2[miss2])}`]),
          W("Vergleichen", `ABC: ${sorted(w1)} · DEF: ${sorted(w2)}`, [same ? "Dieselben Winkel → ähnlich (WW-Satz)." : "Die Winkel sind verschieden → nicht ähnlich."])]),
        hintRetry: `Rechne bei ABC zuerst 180° − ${deg(w1[0])} − ${deg(w1[1])}. Prüfe dann, ob derselbe Winkel bei DEF vorkommt.` }],
    };
  }
  // Stufe 3: Figur mit Parallelen (V: Stufenwinkel, X: Wechsel- und Scheitelwinkel). Die Figurart wird einmal gewählt
  // und nur innerhalb derselben Art neu gewürfelt, falls sich Beschriftungen überdecken (sonst verschwindet die X-Figur).
  const kind: "V" | "X" = rng() < 0.5 ? "V" : "X";
  let d3 = wwFigur(kind, rng);
  for (let i = 0; i < 120 && figuresOf(d3).some(figureCrowded); i++) d3 = wwFigur(kind, rng);
  return d3;
}

function wwFigur(kind: "V" | "X", rng: Rng): Draft {
  const s = randInt(rng, 35, 60), al = retry(() => randInt(rng, 45, 95), (a) => 180 - s - a >= 35 && Math.abs(180 - s - a - a) >= 8);
  const be = 180 - s - al;
  const ka = kind === "V" ? pick(rng, [1.7, 1.9, 2.1]) : pick(rng, [1.2, 1.4, 1.6]);
  const a1 = 4, b1 = (a1 * Math.sin(rad(al))) / Math.sin(rad(be));
  const lay = randomLayout(rng, kind);
  const d1 = kind === "V" ? [a1, a1 * ka] : [a1, -a1 * ka], d2 = kind === "V" ? [b1, b1 * ka] : [b1, -b1 * ka];
  const q1 = "δ", q2 = "ε";
  const neben = kind === "V" && rng() < 0.35; // ε als Nebenwinkel außen an D
  const fig = interFig({
    kind, d1, d2, z: "S", n1: ["A", "C"], n2: ["B", "D"], scale: kind === "V" ? 1.1 : 1.15, rot: lay.rot, spread: s, mirror: lay.mirror,
    extra: (p) => kind === "V"
      ? [{ k: "angle", at: p.A, a: p.S, b: p.B, label: deg(al) }, { k: "angle", at: p.B, a: p.S, b: p.A, label: deg(be) }, { k: "angle", at: p.C, a: p.S, b: p.D, label: q1, color: "coral" }, neben ? { k: "angle", at: p.D, a: [2 * p.D[0] - p.S[0], 2 * p.D[1] - p.S[1]] as Pt, b: p.C, label: q2, color: "coral" } : { k: "angle", at: p.D, a: p.S, b: p.C, label: q2, color: "coral" }]
      : [{ k: "angle", at: p.A, a: p.S, b: p.B, label: deg(al) }, { k: "angle", at: p.S, a: p.A, b: p.B, label: deg(s) }, { k: "angle", at: p.C, a: p.S, b: p.D, label: q1, color: "coral" }, { k: "angle", at: p.S, a: p.C, b: p.D, label: q2, color: "coral" }],
  });
  const REASONS = ["Stufenwinkel", "Wechselwinkel", "Scheitelwinkel", "Nebenwinkel"];
  const r1 = kind === "V" ? 0 : 1, r2 = neben ? 3 : kind === "V" ? 0 : 2;
  const v2 = neben ? 180 - be : kind === "V" ? be : s;
  const reasonMsg = (r: number) => ({
    0: "Stufenwinkel liegen auf derselben Seite der schneidenden Geraden und auf derselben Seite der Parallelen.",
    1: "Wechselwinkel liegen auf verschiedenen Seiten der schneidenden Geraden – wie ein Z.",
    2: "Scheitelwinkel liegen sich an einem Schnittpunkt gegenüber.",
    3: neben ? "" : "Nebenwinkel ergänzen sich zu 180° – hier sind die Winkel aber gleich groß.",
  } as Record<number, string>)[r];
  const msgs = (ans: number) => Object.fromEntries([0, 1, 2, 3].filter((i) => i !== ans).map((i) => [i, reasonMsg(i) || "Nebenwinkel ergänzen sich zu 180° – hier sind die Winkel gleich groß."]));
  return {
    steps: [{ ...st("AB und CD sind parallel. Gib die markierten Winkel an und begründe.", [
      fig,
      tx(`${q1} = `, ng(al, { unit: "°", decimal: false, mistakes: [mk(180 - al, "Das ist der Nebenwinkel. Die Winkel an den Parallelen sind hier gleich groß."), mk(kind === "V" ? be : s, `Das ist der andere gegebene Winkel. Welcher Winkel liegt an derselben Geraden wie ${q1}?`), mk(kind === "V" ? s : be, "Das ist der dritte Winkel im Dreieck. Gesucht ist der Winkel, der dem Winkel bei A entspricht.")] }), " (", selm(REASONS, r1, msgs(r1)), ")"),
      tx(`${q2} = `, ng(v2, { unit: "°", decimal: false, mistakes: [mk(180 - v2, neben ? `${q2} liegt außen: Er ergänzt den Winkel im Dreieck SCD zu 180°.` : "Das ist der Nebenwinkel. Die beiden Winkel sind gleich groß."), mk(al, `Das ist der Winkel bei A. Welcher gegebene Winkel entspricht ${q2}?`)] }), " (", selm(REASONS, r2, neben ? { 0: "Der Stufenwinkel zum Winkel bei B liegt innen im Dreieck SCD. ε liegt daneben.", 1: "ε liegt neben dem Winkel im Dreieck SCD – sie ergänzen sich zu 180°.", 2: "Scheitelwinkel liegen sich an einem Schnittpunkt gegenüber. ε liegt daneben." } : msgs(r2)), ")"),
    ], kind === "V" ? "Die Gerade durch S, A und C schneidet beide Parallelen. Welche Winkel liegen dann an derselben Stelle?" : "Die Parallelen AB und CD werden von zwei Geraden durch S geschnitten. Wo liegen δ und ε, bezogen auf die Parallelen und auf S?",
    `${q1} = ${deg(al)} (${REASONS[r1]}), ${q2} = ${deg(v2)} (${REASONS[r2]}) – die Dreiecke SAB und SCD sind ähnlich (WW).`,
    [W(q1, `${q1} und der Winkel bei A sind ${REASONS[r1]} an den Parallelen AB und CD, also ${q1} = ${deg(al)}.`),
      W(q2, neben ? `Der Winkel SDC ist Stufenwinkel zum Winkel bei B (${deg(be)}). ${q2} ist sein Nebenwinkel: 180° − ${deg(be)} = ${deg(v2)}.` : kind === "V" ? `${q2} und der Winkel bei B sind ${REASONS[r2]}, also ${q2} = ${deg(v2)}.` : `${q2} und der Winkel ASB sind Scheitelwinkel, also ${q2} = ${deg(v2)}.`),
      W("Folgerung", "Die Dreiecke SAB und SCD stimmen in zwei Winkeln überein, sind also ähnlich.")]),
      hintRetry: kind === "V"
        ? `Der Winkel bei A ist ${deg(al)}, der bei B ${deg(be)}. Suche diese Größen an den Parallelen wieder.`
        : `Der Winkel bei A ist ${deg(al)}, der bei S ${deg(s)}. Suche diese Größen an den Parallelen wieder.` }],
  };
}

// aehnlichkeitssatz-sss --------------------------------------------------------------

// Planfiguren für aehnlichkeitssatz-sss: RANK[i] = Rang (0 kürzeste, 1 mittlere, 2 längste) der Kante i
const SSS_P: Pt[] = [[0, 0], [6, 0], [4.6, 3]];        // Kanten 6 · 3,3 · 5,5
const SSS_P_RANK = [2, 0, 1];
const SSS_Q: Pt[] = [[0, 0], [5.2, 0], [0.9, 3.4]];    // Kanten 5,2 · 5,5 · 3,5
const SSS_Q_RANK = [1, 2, 0];
const SSS_EQ: Pt[] = [[0, 0], [5, 0], [2.6, 4.2]];     // fast gleichseitig: die Lage verrät keine Reihenfolge

function sssSatz(level: Level, rng: Rng): Draft {
  const { t1, t2, similar } = retry(() => {
    const { s } = intTriangle(rng, 3, 9);
    const a = [...s].sort((x, y) => x - y);
    const k = pick(rng, [1.5, 2, 2.5, 0.5, 1.25, 3, 1.2, 0.8, 1.4, 0.6]);
    const b = a.map((x) => x * k);
    const sim = rng() < 0.5;
    if (!sim) {
      const i = randInt(rng, 0, 2);
      const d = level === 3 ? pick(rng, [-0.05, 0.05, -0.04, 0.04]) * k : pick(rng, [-0.3, -0.2, 0.2, 0.3, 0.25, -0.25]);
      b[i] = a[i] * (k + d);
    }
    return { t1: a, t2: b, similar: sim };
  }, (v) => v.t2.every((x) => nice(x, 1) && x >= 1.5) && v.t2.every((x, i) => i === 0 || x > v.t2[i - 1]) && v.t2.every((x, i) => nice(x / v.t1[i], 3))
    && v.t2[0] + v.t2[1] > v.t2[2] * 1.1);
  const ratios = t2.map((x, i) => x / t1[i]);
  const mm = level === 3;
  const shown2 = retry(() => shuffle(rng, t2), (x) => x.some((v, i) => v !== t2[i]));
  const rMist = (i: number): Mistake[] => [mk(t1[i] / t2[i], "Andersherum: Teile die Seite von Dreieck 2 durch die entsprechende Seite von Dreieck 1."), mk(Math.round((100 * t1[i]) / t2[i]) / 100, "Andersherum: Teile die Seite von Dreieck 2 durch die entsprechende Seite von Dreieck 1."), ...(mm ? [mk((t2[i] * 10) / t1[i], "Rechne die Seite von Dreieck 2 zuerst in cm um.")] : [])];
  const head: Inline[][] = [[""], ["kürzeste Seite"], ["mittlere Seite"], ["längste Seite"]];
  const headTicks: Inline[][] = [[""], ["kürzeste Seite (|)"], ["mittlere Seite (||)"], ["längste Seite (|||)"]];
  const row1: Inline[][] = [["Dreieck 1"], ...t1.map((x) => [u(x, "cm")] as Inline[])];
  const row2: Inline[][] = level === 1
    ? [["Dreieck 2"], ...t2.map((x) => [u(x, "cm")] as Inline[])]
    : [[mm ? "Dreieck 2 in cm" : "Dreieck 2"], ...t2.map((x, i) => [ng(x, { unit: "cm", mistakes: [mk(shown2[i], "Ordne die Seiten zuerst der Größe nach."), ...(mm ? [mk(x * 10, "Rechne noch in cm um: 10 mm = 1 cm.")] : [])] })] as Inline[])];
  const row3: Inline[][] = [["Dreieck 2 : Dreieck 1"], ...ratios.map((r, i) => [ng(r, { mistakes: rMist(i) })] as Inline[])];
  // am Handy kürzer (bricht sonst in vier Zeilen um); Fingerabdruck wie die frühere Fassung
  const row3short: Inline[][] = [["Verhältnis 2 : 1"], ...row3.slice(1)];
  const intro = level === 1 ? [] : [tx(`Dreieck 2 hat die Seiten ${shown2.map((x) => (mm ? u(x * 10, "mm") : u(x, "cm"))).join(", ")}.`)];
  // Planfiguren, nicht maßstäblich (sonst wären die Verhältnisse ablesbar). Dreieck 1 und (Stufe 1) Dreieck 2 mit den Seiten an der
  // kürzesten, mittleren, längsten Kante; ab Stufe 2 stehen die Seiten von Dreieck 2 ungeordnet an einem fast gleichseitigen Dreieck.
  const lab = (vals: number[], edges: number[], unit = "cm", f = 1) => edges.map((r) => u(vals[r] * f, unit));
  const plan = pairFigure(SSS_P, level === 1 ? SSS_Q : SSS_EQ, {
    namesP: ["", "", ""], namesQ: ["", "", ""], tagP: "Dreieck 1", tagQ: "Dreieck 2", gap: 5.5,
    labelsP: lab(t1, SSS_P_RANK), labelsQ: level === 1 ? lab(t2, SSS_Q_RANK) : mm ? lab(shown2, [0, 1, 2], "mm", 10) : lab(shown2, [0, 1, 2]),
    // Rang der Seite als Striche (1 kürzeste, 2 mittlere, 3 längste) wie in den Spaltenköpfen; Dreieck 2 ab Stufe 2 nicht (dort ist Ordnen gefragt)
    ticksP: SSS_P_RANK.map((r) => (r + 1) as 1 | 2 | 3), ...(level === 1 ? { ticksQ: SSS_Q_RANK.map((r) => (r + 1) as 1 | 2 | 3) } : {}),
  });
  const sel = selm(AEHNLICH, similar ? 0 : 1, similar ? { 1: "Alle drei Verhältnisse sind gleich – dann sind die Dreiecke ähnlich (SSS)." } : { 0: "Nicht alle drei Verhältnisse sind gleich. Schon ein abweichendes Verhältnis reicht: nicht ähnlich." });
  const retryText = mm
    ? `Teile zuerst die Millimeterzahl ${fmt(shown2[0] * 10)} durch 10 und ordne dann die drei Seiten der Größe nach.`
    : level === 1
      ? `Rechne der Reihe nach ${fmt(t2[0])} : ${fmt(t1[0])}, ${fmt(t2[1])} : ${fmt(t1[1])} und ${fmt(t2[2])} : ${fmt(t1[2])}. Vergleiche dann die drei Ergebnisse.`
      : `Vergleiche ${u(shown2[0], "cm")} und ${u(shown2[1], "cm")}; die größere der beiden gehört weiter nach hinten.`;
  return {
    steps: [{ ...st(level === 1 ? "Berechne die Seitenverhältnisse und entscheide, ob die Dreiecke ähnlich sind." : "Ordne die Seiten von Dreieck 2, berechne die Verhältnisse und entscheide.", [
      // Striche zeigen hier die Rangfolge der Seiten (nicht „gleich lang“) – im Hinweis erklärt
      ...intro, keyless(plan), keyless(tx("Skizzen, nicht maßstäblich. Striche: | kürzeste, || mittlere, ||| längste Seite")), keyLike({ t: "table", head: headTicks, rows: [row1, row2, row3short] } as Content, { t: "table", head, rows: [row1, row2, row3] } as Content), tx("Die Dreiecke sind ", sel, "."),
    ], level === 1 ? `Teile die kürzeste Seite von Dreieck 2, ${u(t2[0], "cm")}, durch die kürzeste von Dreieck 1, ${u(t1[0], "cm")}. Sind alle drei Verhältnisse gleich?` : mm ? `Schreibe ${shown2.map((x) => u(x * 10, "mm")).join(", ")} in Zentimeter um. Ordne dann beide Dreiecke der Größe nach.` : `Ordne zuerst ${shown2.map((x) => u(x, "cm")).join(", ")} der Größe nach. Teile dann die kürzeste Seite durch die kürzeste von Dreieck 1.`,
    `Verhältnisse ${ratios.map(fmt).join("; ")} – ${similar ? "alle gleich, ähnlich" : "nicht alle gleich, nicht ähnlich"}.`,
    [...(level > 1 ? [W("Ordnen", `Dreieck 2 der Größe nach${mm ? " (in cm)" : ""}: ${t2.map((x) => u(x, "cm")).join(" < ")}`)] : []),
      W("Verhältnisse", "Seite von Dreieck 2 : entsprechende Seite von Dreieck 1", t2.map((x, i) => `${fmt(x)} : ${fmt(t1[i])} = ${fmt(ratios[i])}`)),
      W("Entscheiden", similar ? "Alle drei Verhältnisse sind gleich → ähnlich (SSS-Satz)." : "Die Verhältnisse sind nicht alle gleich → nicht ähnlich.")]),
      hintRetry: retryText }],
  };
}

// aehnlichkeitssatz-waehlen -----------------------------------------------------------

const O_WW = "WW-Satz: zwei Winkel stimmen überein";
const O_SSS = "SSS-Satz: alle drei Seitenverhältnisse sind gleich";
const O_SWS = "SWS-Satz: zwei Seitenverhältnisse und der eingeschlossene Winkel";
const O_NONE = "Kein Satz – die Ähnlichkeit folgt nicht";

function waehlenSatz(level: Level, rng: Rng): Draft {
  const kinds = level === 1 ? ["ww", "sss", "one", "ww", "sss", "one"] : level === 2 ? ["ww", "sss", "sws", "sws", "one", "ratio"] : ["ww", "sss", "sws", "sws", "ssw", "ssw", "ratio", "one", "ww", "sss"];
  const kind = pick(rng, kinds);
  const k = pick(rng, [1.5, 2, 2.5, 3, 0.5]);
  const S1 = ["a", "b", "c"], S2 = ["d", "e", "f"];
  let l1: string, l2: string, ans: string, stueck: string;
  let retryHint = "";
  const planPieces: { sides: number[]; anglesP: number[]; anglesQ: number[]; triP?: Pt[]; triQ?: Pt[] } = { sides: [], anglesP: [], anglesQ: [] };
  if (kind === "ww" || kind === "one") {
    const w = triAngles(rng, 30, 110);
    const w2 = [...w];
    if (kind === "one") {
      const key = (x: number[]) => [...x].sort((p, q) => p - q).join(",");
      const d = retry(() => pick(rng, [-10, -6, 6, 10]), (dd) => key([w[0], w[1] + dd, w[2] - dd]) !== key(w));
      w2[1] += d; w2[2] -= d;
    }
    const g1 = [0, 1];
    const g2 = level === 1 ? [0, 1] : kind === "one" ? pick(rng, [[0, 1], [0, 2]]) : sample(rng, [0, 1, 2], 2).sort();
    l1 = g1.map((i) => `${GR1[i]} = ${deg(w[i])}`).join(", ");
    l2 = g2.map((i) => `${GR2[i]} = ${deg(w2[i])}`).join(", ");
    planPieces.anglesP = g1; planPieces.anglesQ = g2;
    planPieces.triP = rankTri(w, RANK_P, 5.4); planPieces.triQ = rankTri(w2, RANK_Q, 4.6);
    ans = kind === "ww" ? O_WW : O_NONE;
    stueck = kind === "ww" ? "Beide Dreiecke haben zwei gleich große Winkel – nach dem WW-Satz sind sie ähnlich." : "Die Dreiecke haben nur einen gemeinsamen Winkel – das reicht nicht für Ähnlichkeit.";
    retryHint = `Rechne in ABC zuerst 180° − ${deg(w[0])} − ${deg(w[1])} = ${deg(w[2])}. Vergleiche dann die drei Winkelgrößen mit denen von DEF.`;
  } else if (kind === "sss" || kind === "ratio") {
    const { s } = intTriangle(rng, 3, 9);
    const s2 = s.map((x) => x * k);
    if (kind === "ratio") s2[randInt(rng, 0, 2)] += pick(rng, [1, -1, 0.5]);
    const srt = [...s2].sort((x, y) => x - y);
    if (!s2.every((x) => nice(x, 1) && x > 0) || srt[0] + srt[1] <= srt[2] * 1.05) return waehlenSatz(level, rng);
    const order = level === 1 ? [0, 1, 2] : shuffle(rng, [0, 1, 2]);
    l1 = [0, 1, 2].map((i) => `${S1[i]} = ${u(s[i], "cm")}`).join(", ");
    l2 = order.map((i) => `${S2[i]} = ${u(s2[i], "cm")}`).join(", ");
    planPieces.sides = [0, 1, 2];
    ans = kind === "sss" ? O_SSS : O_NONE;
    stueck = kind === "sss" ? "Alle drei Seitenverhältnisse sind gleich – SSS-Satz." : "Ein Verhältnis weicht ab – keine Ähnlichkeit.";
    retryHint = `Bilde zuerst das Verhältnis ${u(s2[0], "cm")} : ${u(s[0], "cm")}. Prüfe dann die beiden anderen Seitenpaare.`;
  } else {
    // zwei Seiten und ein Winkel. sws: der Winkel liegt zwischen den Seiten. ssw: der Winkel liegt der KLEINEREN Seite
    // gegenüber und es gibt zwei verschiedene Dreiecke (l · sin w / s in [0,5; 0,95]) – die Ähnlichkeit folgt nicht.
    const pair = pick(rng, [[1, 2], [0, 2], [0, 1]]);
    const between = [0, 1, 2].find((i) => !pair.includes(i))!;
    const v = retry(() => {
      const x = randInt(rng, 3, 8), y = randInt(rng, 3, 9), w = kind === "sws" ? randInt(rng, 35, 110) : randInt(rng, 25, 70);
      return { x, y, w };
    }, (o) => {
      if (o.x === o.y || !nice(o.x * k, 1) || !nice(o.y * k, 1)) return false;
      if (kind === "sws") return true;
      const sm = Math.min(o.x, o.y), lg = Math.max(o.x, o.y), r = (lg * Math.sin(rad(o.w))) / sm;
      return r >= 0.5 && r <= 0.95;
    });
    const sides: Record<number, number> = { [pair[0]]: v.x, [pair[1]]: v.y };
    // Winkel: sws → zwischen den Seiten (gegenüber der dritten Seite); ssw → gegenüber der kleineren Seite
    const wi = kind === "sws" ? between : (v.x < v.y ? pair[0] : pair[1]);
    l1 = `${S1[pair[0]]} = ${u(sides[pair[0]], "cm")}, ${S1[pair[1]]} = ${u(sides[pair[1]], "cm")}, ${GR1[wi]} = ${deg(v.w)}`;
    l2 = `${S2[pair[0]]} = ${u(sides[pair[0]] * k, "cm")}, ${S2[pair[1]]} = ${u(sides[pair[1]] * k, "cm")}, ${GR2[wi]} = ${deg(v.w)}`;
    planPieces.sides = pair; planPieces.anglesP = [wi]; planPieces.anglesQ = [wi];
    ans = kind === "sws" ? O_SWS : O_NONE;
    stueck = kind === "sws"
      ? `Der Winkel ${GR1[wi]} liegt zwischen den Seiten ${S1[pair[0]]} und ${S1[pair[1]]} – SWS-Satz.`
      : `Der Winkel ${GR1[wi]} liegt der kleineren Seite gegenüber, nicht zwischen den Seiten – keine Ähnlichkeit.`;
    retryHint = `Vergleiche die Seiten ${u(sides[pair[0]], "cm")} und ${u(sides[pair[1]], "cm")} mit ${S2[pair[0]]} und ${S2[pair[1]]} in DEF. Prüfe dann, wo der Winkel ${deg(v.w)} liegt.`;
  }
  const opts = [O_WW, O_SSS, O_SWS, O_NONE];
  const why: Record<string, string> = {
    ww: "Gegeben sind zwei Winkel je Dreieck. Stimmen sie überein, sind die Dreiecke nach dem WW-Satz ähnlich.",
    one: "Die Dreiecke stimmen nur in einem Winkel überein – der zweite ist verschieden. Dann sind sie nicht ähnlich.",
    sss: "Alle drei Seiten sind gegeben, und alle drei Verhältnisse sind gleich: SSS-Satz.",
    ratio: "Rechne alle drei Verhältnisse aus: Eines weicht ab. Dann sind die Dreiecke nicht ähnlich.",
    sws: "Zwei Seiten mit gleichem Verhältnis und der Winkel dazwischen stimmen überein: SWS-Satz.",
    ssw: "Der gegebene Winkel liegt nicht zwischen den beiden Seiten, sondern der kleineren gegenüber. Dazu passen zwei verschieden geformte Dreiecke – die Ähnlichkeit folgt nicht.",
  };
  const angles = kind === "ww" || kind === "one", sides3 = kind === "sss" || kind === "ratio";
  const wrongMsg: Record<string, string> = {
    [O_WW]: angles ? "Für den WW-Satz müssen zwei Winkel übereinstimmen. Vergleiche die Winkelgrößen – rechne den dritten Winkel aus." : "Hier ist höchstens ein Winkel gegeben – für den WW-Satz brauchst du zwei gleiche Winkel.",
    [O_SSS]: sides3 ? "Rechne alle drei Verhältnisse aus – sind sie wirklich gleich?" : "Für den SSS-Satz brauchst du alle drei Seiten beider Dreiecke.",
    [O_SWS]: angles || sides3 ? "Für den SWS-Satz brauchst du zwei Seiten und den Winkel dazwischen." : "Beim SWS-Satz muss der Winkel zwischen den beiden Seiten liegen. Wo liegt der gegebene Winkel?",
    [O_NONE]: "Prüfe noch einmal: Passen die gegebenen Stücke zu einem der Sätze?",
  };
  const node: Choice = { t: "choice", options: opts, answer: [opts.indexOf(ans)], mistakes: opts.filter((o) => o !== ans).map((o) => ({ option: opts.indexOf(o), message: wrongMsg[o] })) };
  // Planfigur: nur die gegebenen Stücke mit Namen (Seiten a, b, c gegenüber A, B, C), damit man sieht, wo ein Winkel liegt
  const sideLabels = (given: number[], names: string[]) => [0, 1, 2].map((e) => { const j = EDGE_OF_SIDE.indexOf(e); return given.includes(j) ? names[j] : null; });
  const plan = pairFigure(planPieces.triP ?? PLAN_P, planPieces.triQ ?? PLAN_Q, {
    namesP: ["A", "B", "C"], namesQ: ["D", "E", "F"],
    labelsP: sideLabels(planPieces.sides, S1), labelsQ: sideLabels(planPieces.sides, S2),
    anglesP: planPieces.anglesP.map((i): [number, string] => [i, GR1[i]]), anglesQ: planPieces.anglesQ.map((i): [number, string] => [i, GR2[i]]),
  });
  return {
    steps: [{ ...st("Folgt aus den Angaben, dass die Dreiecke ABC und DEF ähnlich sind? Wähle den passenden Satz oder „Kein Satz“.", [
      keyless(plan), keyless(tx("Skizze, nicht maßstäblich")), tx(`Dreieck ABC: ${l1}`), tx(`Dreieck DEF: ${l2}`), node,
    ], angles ? `Gegeben sind ${l1} und ${l2}. Welcher Winkel fehlt noch, und stimmen dann zwei Winkel überein?`
      : sides3 ? "Gegeben sind alle drei Seiten. Teile jede Seite von DEF durch die entsprechende Seite von ABC."
        : "Gegeben sind zwei Seiten und ein Winkel. Liegt der Winkel zwischen den beiden Seiten?",
    `${ans}. ${why[kind]}`,
    [W("Stücke", stueck), W("Ergebnis", `${ans}. ${why[kind]}`)]),
      hintRetry: retryHint }],
  };
}

// aehnlichkeitssatz-seiten-zuordnen ------------------------------------------------------

function seitenZuordnen(level: Level, rng: Rng): Draft {
  const pairName = (x: string, y: string) => [x, y].sort().join("");
  if (level <= 2) {
    const w = triAngles(rng, 35, 105);
    const T = triFromAngles(w[0], w[1], 1);
    const kk = pick(rng, [1.4, 1.6, 1.8, 0.6]);
    const rot0 = randInt(rng, -10, 10);
    const s0 = 6 / Math.min(1, kk); // kleineres Dreieck: Grundseite mindestens 6 Kästchen
    const P = scalePts(transform(T, rot0), s0);
    const Q = scalePts(transform(T, level === 1 ? rot0 : pick(rng, [80, 120, 160, 200, 240, 280]), level === 2 && rng() < 0.5), s0 * kk);
    const set = pick(rng, [["D", "E", "F"], ["P", "Q", "R"], ["K", "L", "M"], ["X", "Y", "Z"], ["R", "S", "T"]]);
    const namesQ = retry(() => shuffle(rng, set), (n) => n.join("") !== set.join(""));
    const [i1, i2] = sample(rng, [0, 1, 2], 2);
    const angs: [number, string][] = [[i1, deg(w[i1])], [i2, deg(w[i2])]];
    const fig = pairFigure(P, Q, { namesP: ["A", "B", "C"], namesQ, anglesP: angs, anglesQ: angs });
    const sidesP = shuffle(rng, [[0, 1], [1, 2], [0, 2]] as [number, number][]);
    const opts = [pairName(set[0], set[1]), pairName(set[0], set[2]), pairName(set[1], set[2])];
    const gaps = sidesP.map(([x, y]) => {
      const corr = pairName(namesQ[x], namesQ[y]);
      const naive = pairName(set[x], set[y]);
      const msgs: Record<number, string> = {};
      for (const o of opts) if (o !== corr) msgs[opts.indexOf(o)] = o === naive ? "Die Buchstaben stehen nicht in derselben Reihenfolge. Entsprechende Seiten liegen gleich großen Winkeln gegenüber." : "Diese Seite liegt einem anderen Winkel gegenüber.";
      return selm(opts, opts.indexOf(corr), msgs);
    });
    const sName = ([x, y]: [number, number]) => "ABC"[x] + "ABC"[y];
    const corrText = sidesP.map((sd) => `${sName(sd)} ↔ ${pairName(namesQ[sd[0]], namesQ[sd[1]])}`).join(", ");
    const other = [...set].sort().join("");
    const sideOpp2 = [0, 1, 2].filter((i) => i !== i2) as [number, number];
    return {
      steps: [{ ...st(`Die Dreiecke ABC und ${other} sind ähnlich; gleich große Winkel sind beschriftet. Ergänze die Verhältnisgleichung.`, [
        fig, tx(`${sName(sidesP[0])} : `, gaps[0], `  =  ${sName(sidesP[1])} : `, gaps[1], `  =  ${sName(sidesP[2])} : `, gaps[2]),
      ], `Der Winkel bei ${"ABC"[i1]} ist ${deg(w[i1])}. Welche Seite von ${other} liegt ihm gegenüber?`,
      corrText,
      [W("Ecken zuordnen", `Gleiche Winkel: A ↔ ${namesQ[0]}, B ↔ ${namesQ[1]}, C ↔ ${namesQ[2]}.`), W("Seiten", corrText)]),
      hintRetry: `Der Winkel bei ${"ABC"[i2]} ist ${deg(w[i2])}. Die Seite ${sName(sideOpp2)} liegt ihm gegenüber; suche in ${other} die Seite gegenüber dem gleich großen Winkel.` }],
    };
  }
  // Stufe 3: Teildreieck mit gemeinsamem Winkel bei A – „umgeklappt“ (∠AE?D = ∠ABC) oder parallel (DE ∥ BC)
  const w = retry(() => triAngles(rng, 40, 100), (x) => Math.abs(x[1] - x[2]) >= 15);
  const T = triFromAngles(w[0], w[1], 1); // A, B, C
  const c = 1, b = Math.hypot(T[2][0], T[2][1]);
  const flipped = rng() < 0.7;
  const sK = flipped ? 0.55 * Math.min(c / b, b / c) : pick(rng, [0.45, 0.55, 0.6]);
  // D auf AB, E auf AC
  const D = lerp(T[0], T[1], flipped ? (sK * b) / c : sK), E = lerp(T[0], T[2], flipped ? (sK * c) / b : sK);
  const [nD, nE] = pick(rng, [["D", "E"], ["P", "Q"], ["M", "N"], ["E", "D"], ["S", "T"]]);
  const rot = randInt(rng, -15, 15), mir = rng() < 0.5;
  const all = transform([T[0], T[1], T[2], D, E], rot, mir).map((p) => toFig(scalePts([p], 11)[0]));
  const [A, B, C, Dd, Ee] = all;
  const items: FigureItem[] = [
    { k: "polygon", points: [A, B, C] },
    { k: "segment", from: Dd, to: Ee, color: "accent" },
    angleAt([A, B, C], 1, deg(w[1])),
    flipped ? { k: "angle", at: Ee, a: A, b: Dd, label: deg(w[1]) } : { k: "angle", at: Dd, a: A, b: Ee, label: deg(w[1]) },
    angleAt([A, B, C], 0, deg(w[0])),
    ...namesAt([A, B, C], ["A", "B", "C"]),
    { k: "point", at: Dd }, { k: "point", at: Ee },
  ];
  const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
  const outside = (p: Pt): Pt => { const dx = p[0] - cx, dy = p[1] - cy; const l = Math.hypot(dx, dy) || 1; return rp([p[0] + (dx / l) * 0.8, p[1] + (dy / l) * 0.8]); };
  items.push({ k: "text", at: outside(Dd), text: nD }, { k: "text", at: outside(Ee), text: nE });
  const fig = fit(items, { margin: 1 });
  const opts = ["AB", "AC", "BC"];
  const sAD = "A" + nD, sAE = "A" + nE, sDE = [nD, nE].sort().join("");
  // Zuordnung: umgeklappt AD ↔ AC, AE ↔ AB; parallel AD ↔ AB, AE ↔ AC; DE ↔ BC
  const corr: Record<string, string> = flipped ? { [sAD]: "AC", [sAE]: "AB", [sDE]: "BC" } : { [sAD]: "AB", [sAE]: "AC", [sDE]: "BC" };
  const naive: Record<string, string> = { [sAD]: "AB", [sAE]: "AC", [sDE]: "BC" };
  const left = shuffle(rng, [sAD, sAE, sDE]);
  const g = (sd: string) => selm(opts, opts.indexOf(corr[sd]), Object.fromEntries(opts.filter((o) => o !== corr[sd]).map((o) => [opts.indexOf(o), flipped && o === naive[sd] ? `${sDE} ist hier nicht parallel zu BC – das kleine Dreieck liegt „umgeklappt“. Achte auf die gleich großen Winkel.` : "Diese Seite liegt einem anderen Winkel gegenüber."])));
  const small = ["A", nD, nE].sort().join("");
  const text = left.map((sd) => `${sd} ↔ ${corr[sd]}`).join(", ");
  return {
    steps: [{ ...st(`Die Dreiecke ABC und ${small} sind ähnlich; gleich große Winkel sind beschriftet. Ergänze die Verhältnisgleichung.`, [
      fig, tx(`${left[0]} : `, g(left[0]), `  =  ${left[1]} : `, g(left[1]), `  =  ${left[2]} : `, g(left[2])),
    ], `Der Winkel bei B ist ${deg(w[1])}. Welche Ecke des kleinen Dreiecks hat denselben Winkel?`,
    text,
    [W("Ecken zuordnen", flipped ? `A ↔ A (gemeinsamer Winkel), ${nE} ↔ B (gleich große Winkel), also ${nD} ↔ C.` : `A ↔ A (gemeinsamer Winkel), ${nD} ↔ B (gleich große Winkel), also ${nE} ↔ C.`),
      W("Seiten", flipped ? `${text} – das Teildreieck ist umgeklappt, deshalb nicht ${sAD} ↔ AB.` : `${text} – hier ist ${sDE} parallel zu BC.`)]),
      hintRetry: `Beide Dreiecke haben den Winkel bei A gemeinsam, er ist ${deg(w[0])}. Ordne von A aus die beiden anderen Ecken zu.` }],
  };
}

// aehnlichkeitssatz-teildreiecke ----------------------------------------------------------

function teildreiecke(level: Level, rng: Rng): Draft {
  type Tri = { name: string; pts: Pt[] };
  const triName = (names: string[]) => "△" + [...names].sort().join("");
  const pairText = (a: Tri, b: Tri) => `${a.name} und ${b.name}`;
  let retryText = "";
  let items: FigureItem[] = [];
  let tris: Tri[] = [];
  let desc = "";
  const rot = randInt(rng, -20, 20), mir = rng() < 0.5;
  const place = (pts: Pt[], sc: number) => transform(pts, rot, mir).map((p) => toFig(scalePts([p], sc)[0]));
  if (level === 1) {
    const variant = pick(rng, ["hoehe-recht", "hoehe-recht", "hoehe-spitz", "median", "winkel", "winkel"]);
    let A: Pt, B: Pt, C: Pt;
    let wv = [0, 0, 0];
    if (variant === "winkel") {
      // D auf AB mit ∠ACD = ∠ABC: nur △ACD und △ABC sind ähnlich
      wv = retry(() => triAngles(rng, 35, 100), (x) => x[1] + 12 <= x[2]);
      [A, B, C] = triFromAngles(wv[0], wv[1], 1);
    } else if (variant === "hoehe-spitz") {
      const w = retry(() => triAngles(rng, 40, 85), (x) => x[0] < 85 && x[1] < 85 && Math.abs(x[2] - 90) >= 12);
      [A, B, C] = triFromAngles(w[0], w[1], 1);
    } else {
      const al = retry(() => randInt(rng, 28, 62), (x) => Math.abs(x - 45) >= 8);
      A = [0, 0]; B = [1, 0]; C = polar(A, Math.cos(rad(al)), al);
    }
    const bb = Math.hypot(C[0], C[1]);
    const D: Pt = variant === "median" ? lerp(A, B, 0.5) : variant === "winkel" ? [bb * bb, 0] : [C[0], 0];
    const [a, b, c, d] = place([A, B, C, D], 10);
    items = [{ k: "polygon", points: [a, b, c] }, { k: "segment", from: c, to: d }, ...namesAt([a, b, c], ["A", "B", "C"])];
    items.push({ k: "point", at: d }, { k: "text", at: rp([d[0] + (d[0] - c[0]) / Math.hypot(d[0] - c[0], d[1] - c[1]) * 0.8, d[1] + (d[1] - c[1]) / Math.hypot(d[0] - c[0], d[1] - c[1]) * 0.8]), text: "D" });
    if (variant === "winkel") items.push({ k: "angle", at: b, a, b: c, label: deg(wv[1]) }, { k: "angle", at: c, a, b: d, label: deg(wv[1]) });
    else {
      if (variant !== "hoehe-spitz") items.push({ k: "right-angle", at: c, a, b });
      if (variant !== "median") items.push({ k: "right-angle", at: d, a: c, b });
      else items.push({ k: "segment", from: a, to: d, ticks: 1 }, { k: "segment", from: d, to: b, ticks: 1 });
    }
    tris = [{ name: "△ABC", pts: [a, b, c] }, { name: "△ACD", pts: [a, c, d] }, { name: "△BCD", pts: [b, c, d] }];
    desc = variant === "median" ? "D ist die Mitte von AB." : variant === "winkel" ? "Gleich große Winkel sind beschriftet." : "CD ist die Höhe auf AB.";
    retryText = variant === "median"
      ? `D ist die Mitte von AB, also sind AD und BD gleich lang. Prüfe, ob ein zweiter Winkel übereinstimmt.`
      : variant === "winkel"
        ? `Der Winkel bei A gehört zu △ABC und zu △ACD. Vergleiche den Winkel bei B mit ∠ACD bei C.`
        : `Beide Teildreiecke haben bei D einen rechten Winkel. Prüfe, ob noch ein zweiter Winkel übereinstimmt.`;
    const pairs: [number, number][] = [[0, 1], [0, 2], [1, 2]];
    const sim = pairs.map(([i, j]) => similarTri(tris[i].pts, tris[j].pts));
    const NONE = "Keine zwei dieser Dreiecke sind ähnlich.";
    const none = sim.every((x) => !x);
    const opts = [...pairs.map(([i, j]) => pairText(tris[i], tris[j])), NONE];
    const answer = none ? [3] : pairs.flatMap((_, i) => (sim[i] ? [i] : []));
    const node: Choice = {
      t: "choice", options: opts, answer, multiple: true,
      mistakes: [
        ...pairs.map(([i, j], o) => ({ option: o, message: sim[o] ? `${tris[i].name} und ${tris[j].name} sind ähnlich – such zwei gleich große Winkel.` : `${tris[i].name} und ${tris[j].name} stimmen nicht in zwei Winkeln überein.` })),
        ...(none ? [] : [{ option: 3, message: "Es gibt ähnliche Dreiecke: Suche Paare mit zwei gleich großen Winkeln." }]),
      ],
    };
    const fig = fit(items, { margin: 1 });
    return {
      steps: [{ ...st(`${desc} Welche Dreiecke sind zueinander ähnlich? Wähle alle aus.`, [fig, node],
        "Vergleiche die Winkel: Welche Winkel hat jedes Teildreieck mit ABC gemeinsam, welche sind gleich groß?",
        none ? NONE : `${answer.map((i) => opts[i]).join("; ")}`,
        [W("Winkel", none
          ? variant === "median" ? "D ist die Mitte von AB: △ACD und △BCD haben zwar die Seite CD gemeinsam, aber verschiedene Winkel an D – kein Paar stimmt in zwei Winkeln überein."
            : variant === "hoehe-spitz" ? "△ACD und △BCD haben beide einen rechten Winkel bei D, aber die spitzen Winkel bei A und B sind verschieden; auch △ABC hat andere Winkel."
              : "Die Teildreiecke haben andere Winkel als ABC – es gibt kein Paar mit zwei gleichen Winkeln."
          : variant === "winkel" ? `△ACD und △ABC haben den Winkel bei A gemeinsam, und ∠ACD = ∠ABC = ${deg(wv[1])}. △BCD hat andere Winkel.`
            : "△ACD hat den Winkel bei A mit △ABC gemeinsam, △BCD den Winkel bei B – und alle drei haben einen rechten Winkel."),
          W("Ergebnis", none ? NONE : answer.map((i) => opts[i]).join("; ") + " (WW-Satz).")]),
        hintRetry: retryText }],
    };
  }
  let sims: [Tri, Tri][] = [], non: [Tri, Tri][] = [];
  // Eckennamen rotieren (A → B → C → D), damit das Lösungsmuster nicht immer gleich heißt
  const rN = randInt(rng, 0, 3);
  const nm = (t: string) => t.replace(/[ABCD]/g, (x) => "ABCD"[("ABCD".indexOf(x) + rN) % 4]);
  if (level === 2) {
    // Trapez ABCD (AB ∥ CD), Diagonalen schneiden sich in S
    const { A, B, C, D } = retry(() => {
      const a = 1, h = pick(rng, [0.45, 0.55, 0.65]), c1 = pick(rng, [0.1, 0.2, 0.3, -0.1]), cw = pick(rng, [0.35, 0.45, 0.55]);
      return { A: [0, 0] as Pt, B: [a, 0] as Pt, C: [c1 + cw, h] as Pt, D: [c1, h] as Pt };
    }, (q) => Math.abs((q.D[0] - 0) - (1 - q.C[0])) > 0.08);
    // S = Schnitt AC mit BD
    const den = (C[0] - A[0]) * (D[1] - B[1]) - (C[1] - A[1]) * (D[0] - B[0]);
    const u1 = ((B[0] - A[0]) * (D[1] - B[1]) - (B[1] - A[1]) * (D[0] - B[0])) / den;
    const S = lerp(A, C, u1);
    const [a, b, c, d, s] = place([A, B, C, D, S], 11);
    items = [{ k: "polygon", points: [a, b, c, d] }, { k: "segment", from: a, to: c }, { k: "segment", from: b, to: d },
      { k: "segment", from: a, to: b, parallel: 1 }, { k: "segment", from: d, to: c, parallel: 1 },
      ...namesAt([a, b, c, d], ["A", "B", "C", "D"].map(nm)), { k: "point", at: s }];
    // S in den Winkelraum zur Seite BC (dort liegt keine Diagonale)
    const mbc: Pt = [(b[0] + c[0]) / 2 - s[0], (b[1] + c[1]) / 2 - s[1]], lb = Math.hypot(mbc[0], mbc[1]) || 1;
    items.push({ k: "text", at: rp([s[0] + (mbc[0] / lb) * 0.9, s[1] + (mbc[1] / lb) * 0.9]), text: "S" });
    const P: Record<string, Pt> = { A: a, B: b, C: c, D: d, S: s };
    const T = (n: string) => ({ name: triName(nm(n).split("")), pts: n.split("").map((x) => P[x]) });
    tris = ["ABS", "CDS", "ADS", "BCS", "ABC", "ABD", "ACD", "BCD"].map(T);
    desc = `Im Trapez ${nm("ABCD")} ist ${[nm("A"), nm("B")].sort().join("")} parallel zu ${[nm("C"), nm("D")].sort().join("")}; die Diagonalen schneiden sich in S.`;
  } else {
    // Rechteck/Quadrat mit Diagonale AC und Strecke DM (M auf AB), Schnittpunkt S
    const { w, tM } = retry(() => ({ w: pick(rng, [1, 1, 1.4, 1.6]), tM: pick(rng, [0.5, 1 / 3, 2 / 3, 0.25, 0.75]) }), (v) => Math.abs(v.w * v.w * v.tM - 1) > 0.2 && Math.abs(v.w * v.tM - 1) > 0.2);
    const h = 1;
    const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w, h], D: Pt = [0, h], M: Pt = [w * tM, 0];
    const den = (C[0] - A[0]) * (M[1] - D[1]) - (C[1] - A[1]) * (M[0] - D[0]);
    const u1 = ((D[0] - A[0]) * (M[1] - D[1]) - (D[1] - A[1]) * (M[0] - D[0])) / den;
    const S = lerp(A, C, u1);
    const [a, b, c, d, mm, s] = place([A, B, C, D, M, S], w > 1 ? 7 : 9);
    items = [{ k: "polygon", points: [a, b, c, d] }, { k: "segment", from: a, to: c }, { k: "segment", from: d, to: mm },
      { k: "right-angle", at: a, a: b, b: d }, { k: "right-angle", at: b, a: c, b: a }, { k: "right-angle", at: c, a: d, b }, { k: "right-angle", at: d, a, b: c },
      ...namesAt([a, b, c, d], ["A", "B", "C", "D"].map(nm)), { k: "point", at: mm }, { k: "point", at: s }];
    const out = (p: Pt, from: Pt, dd = 0.8): Pt => { const dx = p[0] - from[0], dy = p[1] - from[1]; const l = Math.hypot(dx, dy) || 1; return rp([p[0] + (dx / l) * dd, p[1] + (dy / l) * dd]); };
    items.push({ k: "text", at: out(mm, c), text: "M" }, { k: "text", at: (() => { const g: Pt = [(a[0] + d[0] + s[0]) / 3 - s[0], (a[1] + d[1] + s[1]) / 3 - s[1]]; const l = Math.hypot(g[0], g[1]) || 1; return rp([s[0] + (g[0] / l) * 0.9, s[1] + (g[1] / l) * 0.9]); })(), text: "S" });
    const P: Record<string, Pt> = { A: a, B: b, C: c, D: d, M: mm, S: s };
    const T = (n: string) => ({ name: triName(nm(n).split("")), pts: n.split("").map((x) => P[x]) });
    tris = ["ABC", "ACD", "AMS", "CDS", "ADS", "ADM"].map(T);
    const two = (x: string) => nm(x).split("").sort().join("");
    desc = `Im ${w === 1 ? "Quadrat" : "Rechteck"} ${nm("ABCD")} liegt M auf ${two("AB")}; ${two("AC")} und ${nm("D")}M schneiden sich in S.`;
  }
  retryText = level === 2
    ? `Bei S sind die Winkel ∠${nm("A")}S${nm("B")} und ∠${nm("C")}S${nm("D")} Scheitelwinkel. Suche dann die Wechselwinkel an den Parallelen ${[nm("A"), nm("B")].sort().join("")} und ${[nm("C"), nm("D")].sort().join("")}.`
    : `Bei S sind die Winkel ∠${nm("A")}S${nm("M")} und ∠${nm("C")}S${nm("D")} Scheitelwinkel. Suche dann die Wechselwinkel an den Parallelen ${[nm("A"), nm("B")].sort().join("")} und ${[nm("C"), nm("D")].sort().join("")}.`;
  // Ablenker nur, wenn sich die Winkel deutlich unterscheiden (mindestens 5°)
  const far = (P: Pt[], Q: Pt[]) => { const a = triAnglesOf(P), b = triAnglesOf(Q); return a.some((w, i) => Math.abs(w - b[i]) >= 5); };
  for (let i = 0; i < tris.length; i++) for (let j = i + 1; j < tris.length; j++) {
    if (similarTri(tris[i].pts, tris[j].pts)) sims.push([tris[i], tris[j]]);
    else if (far(tris[i].pts, tris[j].pts)) non.push([tris[i], tris[j]]);
  }
  sims = shuffle(rng, sims).slice(0, 2);
  const dis = shuffle(rng, non).slice(0, 5 - sims.length);
  const node = many(rng, [
    ...sims.map(([x, y]) => ({ o: pairText(x, y), ok: true, msg: "Dieses Paar ist auch ähnlich – such zwei gleich große Winkel (Wechselwinkel, Scheitelwinkel, rechte Winkel)." })),
    ...dis.map(([x, y]) => ({ o: pairText(x, y), ok: false, msg: `${x.name} und ${y.name} stimmen nicht in zwei Winkeln überein.` })),
  ]);
  const fig = fit(items, { margin: 1 });
  const expl = level === 2
    ? `${triName(nm("ABS").split(""))} und ${triName(nm("CDS").split(""))}: Wechselwinkel an den Parallelen und Scheitelwinkel bei S.`
    : `${triName(nm("AMS").split(""))} und ${triName(nm("CDS").split(""))}: Wechselwinkel an den Parallelen und Scheitelwinkel bei S. ${triName(nm("ABC").split(""))} und ${triName(nm("ACD").split(""))} sind sogar kongruent (k = 1).`;
  return {
    steps: [{ ...st(`${desc} Welche Dreieckspaare sind ähnlich? Wähle alle aus.`, [fig, node],
      "Suche Paare mit zwei gleich großen Winkeln: Wechselwinkel an Parallelen, Scheitelwinkel, rechte Winkel.",
      `Ähnlich: ${sims.map(([x, y]) => pairText(x, y)).join("; ")}`,
      [W("Winkel", expl), W("Ergebnis", `Ähnlich: ${sims.map(([x, y]) => pairText(x, y)).join("; ")}. Die anderen Paare haben verschiedene Winkel.`)]),
      hintRetry: retryText }],
  };
}

// aehnlichkeitssatz-begruenden -----------------------------------------------------------

function sortSteps(rng: Rng, steps: string[], groups: number[][] = []): Extract<Content, { t: "sort" }> {
  let order = shuffle(rng, steps.map((_, i) => i));
  const groupOf = (i: number) => { const g = groups.findIndex((x) => x.includes(i)); return g >= 0 ? "g" + g : "i" + i; };
  const solved = (o: number[]) => o.every((v, j) => groupOf(v) === groupOf(j));
  for (let i = 0; i < 30 && solved(order); i++) order = shuffle(rng, order);
  if (solved(order)) order = [...order].reverse();
  const node: Extract<Content, { t: "sort" }> = { t: "sort", items: order.map((i) => steps[i]), answer: steps.map((_, i) => order.indexOf(i)), direction: "erster Schritt zuerst" };
  if (groups.length) node.groups = groups.map((g) => g.map((i) => order.indexOf(i)));
  return node;
}

function begruenden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const w = triAngles(rng, 30, 110);
    const perm = pick(rng, [[0, 2, 1], [1, 0, 2], [2, 1, 0], [0, 1, 2]]); // DEF-Winkel δ, ε, φ = w[perm]
    const w2 = perm.map((i) => w[i]);
    // der berechnete Winkel muss für den Vergleich gebraucht werden (er entspricht α oder β)
    const miss = pick(rng, [perm.indexOf(0), perm.indexOf(1)]);
    const known = [0, 1, 2].filter((i) => i !== miss);
    const pairs = [0, 1].map((i) => `${GR1[i]} = ${GR2[perm.indexOf(i)]}`);
    const steps = [
      `${GR2[miss]} = 180° − ${deg(w2[known[0]])} − ${deg(w2[known[1]])} = ${deg(w2[miss])}`,
      `Also gilt ${pairs[0]} und ${pairs[1]}.`,
      "Nach dem WW-Satz sind die Dreiecke ABC und DEF ähnlich.",
    ];
    return {
      steps: [{ ...st("Bring die Begründung in die richtige Reihenfolge.", [
        tx(`Dreieck ABC: α = ${deg(w[0])}, β = ${deg(w[1])}.  Dreieck DEF: ${known.map((i) => `${GR2[i]} = ${deg(w2[i])}`).join(", ")}.`),
        sortWithHint(rng, steps, [], "Erst den fehlenden Winkel ausrechnen, dann vergleichen – die Folgerung steht am Schluss."),
      ], `Im Dreieck DEF sind ${GR2[known[0]]} = ${deg(w2[known[0]])} und ${GR2[known[1]]} = ${deg(w2[known[1]])} gegeben. Welcher Winkel fehlt für den Vergleich mit ABC?`, steps.join(" → "),
      steps.map((x, i) => W(`Schritt ${i + 1}`, x))),
      hintRetry: `Beginne mit dem fehlenden Winkel bei DEF: 180° − ${deg(w2[known[0]])} − ${deg(w2[known[1]])} = ${deg(w2[miss])}. Vergleiche danach die Winkel von ABC und DEF.` }],
    };
  }
  if (level === 2) {
    const kind: "V" | "X" = rng() < 0.5 ? "V" : "X";
    const s = randInt(rng, 35, 55), al = randInt(rng, 55, 85), be = 180 - s - al;
    const a1 = 4, b1 = (a1 * Math.sin(rad(al))) / Math.sin(rad(be));
    const ka = kind === "V" ? 1.9 : 1.4;
    const lay = randomLayout(rng, kind);
    const [Z, A, B, C, D] = pick(rng, [["S", "A", "B", "C", "D"], ["Z", "P", "Q", "R", "T"], ["S", "E", "F", "G", "H"], ["Z", "K", "L", "M", "N"], ["M", "A", "B", "C", "D"]]);
    const fig = interFig({ kind, d1: kind === "V" ? [a1, a1 * ka] : [a1, -a1 * ka], d2: kind === "V" ? [b1, b1 * ka] : [b1, -b1 * ka], z: Z, n1: [A, C], n2: [B, D], scale: 1.1, rot: lay.rot, spread: s, mirror: lay.mirror });
    const concl = pick(rng, [`${Z}${A} : ${Z}${C} = ${A}${B} : ${C}${D}`, `${Z}${B} : ${Z}${D} = ${A}${B} : ${C}${D}`, `${Z}${A} : ${Z}${C} = ${Z}${B} : ${Z}${D}`]);
    const byB = rng() < 0.5; // Stufen-/Wechselwinkel bei A bzw. bei B
    const [P1, P2] = byB ? [B, D] : [A, C], [Q1, Q2] = byB ? [A, C] : [B, D];
    const steps = kind === "V" ? [
      `∠${Z}${P1}${Q1} = ∠${Z}${P2}${Q2}, denn es sind Stufenwinkel an den Parallelen ${A}${B} und ${C}${D}.`,
      `Der Winkel bei ${Z} gehört zu beiden Dreiecken.`,
      `Nach dem WW-Satz sind die Dreiecke ${Z}${A}${B} und ${Z}${C}${D} ähnlich.`,
      `Also gilt ${concl}.`,
    ] : [
      `∠${Z}${P1}${Q1} = ∠${Z}${P2}${Q2}, denn es sind Wechselwinkel an den Parallelen ${A}${B} und ${C}${D}.`,
      `∠${A}${Z}${B} = ∠${C}${Z}${D}, denn es sind Scheitelwinkel.`,
      `Nach dem WW-Satz sind die Dreiecke ${Z}${A}${B} und ${Z}${C}${D} ähnlich.`,
      `Also gilt ${concl}.`,
    ];
    const node = sortWithHint(rng, steps, [[0, 1]], "Die Ähnlichkeit folgt erst aus den gleichen Winkeln – und das Verhältnis erst aus der Ähnlichkeit.");
    const retryText = `Beginne mit: ${steps[0].replace(/, denn.*$/, "").replace(/\.$/, "")}. Die Ähnlichkeit steht erst danach.`;
    return {
      steps: [{ ...st(`${A}${B} ist parallel zu ${C}${D}. Bring die Begründung in die richtige Reihenfolge.`, [fig, node],
        `Welche Winkel an den Parallelen ${A}${B} und ${C}${D} sind gleich groß?`, steps.join(" → "),
        steps.map((x, i) => W(`Schritt ${i + 1}`, x))),
        hintRetry: retryText }],
    };
  }
  const which = pick(rng, ["a", "b", "h"]);
  const fig = rightTriangleFig(rng);
  const steps = which === "a" ? [
    "Die Dreiecke ABC und CBD haben den Winkel β gemeinsam.",
    "Beide Dreiecke haben einen rechten Winkel (bei C bzw. bei D).",
    "Nach dem WW-Satz sind die Dreiecke ABC und CBD ähnlich.",
    "Entsprechende Seiten stehen im gleichen Verhältnis: ¤c \\mathbin{:} a = a \\mathbin{:} p¤.",
    "Multiplizieren mit ¤a \\cdot p¤ ergibt ¤a^2 = c \\cdot p¤.",
  ] : which === "b" ? [
    "Die Dreiecke ABC und ACD haben den Winkel α gemeinsam.",
    "Beide Dreiecke haben einen rechten Winkel (bei C bzw. bei D).",
    "Nach dem WW-Satz sind die Dreiecke ABC und ACD ähnlich.",
    "Entsprechende Seiten stehen im gleichen Verhältnis: ¤c \\mathbin{:} b = b \\mathbin{:} q¤.",
    "Multiplizieren mit ¤b \\cdot q¤ ergibt ¤b^2 = c \\cdot q¤.",
  ] : [
    "Die Teildreiecke ADC und CDB haben bei D beide einen rechten Winkel.",
    "Im Dreieck ADC ist ∠ACD = 90° − α = β, also so groß wie der Winkel bei B.",
    "Nach dem WW-Satz sind die Dreiecke ADC und CDB ähnlich.",
    "Entsprechende Seiten stehen im gleichen Verhältnis: ¤h \\mathbin{:} q = p \\mathbin{:} h¤.",
    "Multiplizieren mit ¤q \\cdot h¤ ergibt ¤h^2 = p \\cdot q¤.",
  ];
  const node = sortWithHint(rng, steps, [[0, 1]], "Die Seitenverhältnisse darfst du erst benutzen, wenn die Ähnlichkeit gezeigt ist.");
  const satz = which === "a" ? "den Kathetensatz ¤a^2 = c \\cdot p¤" : which === "b" ? "den Kathetensatz ¤b^2 = c \\cdot q¤" : "den Höhensatz ¤h^2 = p \\cdot q¤";
  const retryText = `Beginne mit: ${steps[0].replace(/, denn.*$/, "").replace(/\.$/, "")}. Die Ähnlichkeit steht erst danach.`;
  return {
    steps: [{ ...st(`Beweise ${satz}: Bring die Schritte in die richtige Reihenfolge.`, [fig, node],
      "Zuerst die gleichen Winkel, dann die Ähnlichkeit, dann die Verhältnisgleichung.", steps.join(" → "),
      steps.map((x, i) => W(`Schritt ${i + 1}`, x))),
      hintRetry: retryText }],
  };
}

/** Sortieren mit Hinweis, wenn die Folgerung vor den Begründungen liegt (letztes Kärtchen zuerst) */
function sortWithHint(rng: Rng, steps: string[], groups: number[][], message: string): Extract<Content, { t: "sort" }> {
  const node = sortSteps(rng, steps, groups);
  const n = steps.length;
  // Kärtchen-Reihenfolge, wie das Kind sie legt: Schluss vorn, sonst richtig
  const wrong = [n - 1, ...Array.from({ length: n - 1 }, (_, i) => i)].map((i) => node.answer[i]);
  node.mistakes = [{ order: wrong, message }];
  return node;
}

/** rechtwinkliges Dreieck ABC (rechter Winkel bei C) mit Höhe CD und Abschnitten p (bei B), q (bei A) */
function rightTriangleFig(rng: Rng): Fig {
  const al = retry(() => randInt(rng, 30, 60), (x) => Math.abs(x - 45) >= 6);
  const A: Pt = [0, 0], B: Pt = [1, 0], C = polar(A, Math.cos(rad(al)), al), D: Pt = [C[0], 0];
  const rot = pick(rng, [0, 0, 180, 8, -8]);
  const [a, b, c, d] = transform([A, B, C, D], rot, rng() < 0.5).map((p) => toFig(scalePts([p], 11)[0]));
  const lab = (p: Pt, q: Pt, away: Pt, t: string): FigureItem => {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; const dx = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1;
    let nx = -dy / l, ny = dx / l; if ((away[0] - mx) * nx + (away[1] - my) * ny > 0) { nx = -nx; ny = -ny; }
    return { k: "text", at: rp([mx + nx * 0.6, my + ny * 0.6]), text: t };
  };
  const items: FigureItem[] = [
    { k: "polygon", points: [a, b, c] }, { k: "segment", from: c, to: d, dashed: true },
    { k: "right-angle", at: c, a, b }, { k: "right-angle", at: d, a: c, b },
    ...namesAt([a, b, c], ["A", "B", "C"]),
    { k: "point", at: d }, lab(d, d, c, "D"),
    lab(b, c, a, "a"), lab(a, c, b, "b"), lab(a, d, c, "q"), lab(d, b, c, "p"), lab(c, d, a, "h"),
  ];
  // D unter die Grundseite
  const dl = items.find((x) => x.k === "text" && x.text === "D") as Extract<FigureItem, { k: "text" }>;
  const dx = d[0] - c[0], dy = d[1] - c[1], l = Math.hypot(dx, dy) || 1;
  dl.at = rp([d[0] + (dx / l) * 0.8, d[1] + (dy / l) * 0.8]);
  return fit(items, { margin: 1 });
}

// ===========================================================================
// 4.3 Anwenden der Ähnlichkeitssätze (Strahlensatzfiguren: Zentrum Z, Strahl 1 mit A, A′, Strahl 2 mit B, B′)

const P1 = "A′", P2 = "B′";

/** Strahlensatzfigur mit den Standardnamen; d = Abstände von Z (X: zweiter Wert auf der anderen Seite) */
function ssFig(rng: Rng, kind: "V" | "X", za: number, zaa: number, zb: number, zbb: number, labels: { from: string; to: string; text: string }[] = [], o: { marks?: boolean; par?: "ink"; target?: number; spread?: number } = {}): Fig {
  const lay = randomLayout(rng, kind);
  if (o.spread !== undefined) { const mid = lay.rot + (lay.mirror ? -lay.spread / 2 : lay.spread / 2); lay.spread = o.spread; lay.rot = mid - (lay.mirror ? -o.spread / 2 : o.spread / 2); }
  const far = kind === "V" ? Math.max(zaa, zbb, za, zb) : Math.max(za, zb) + Math.max(zaa, zbb);
  const scale = (o.target ?? (kind === "V" ? 11 : 12)) / far;
  const spec = {
    kind, z: "Z", n1: ["A", P1], n2: ["B", P2], scale, rot: lay.rot, spread: lay.spread, mirror: lay.mirror, labels,
    d1: kind === "V" ? [za, zaa] : [za, -zaa], d2: kind === "V" ? [zb, zbb] : [zb, -zbb], marks: o.marks, parColor: o.par,
  };
  return interFig(spec);
}

/** Längen: ganze Zahlen za < zaa (V) bzw. beliebig (X), zb ganz; zbb = zb · zaa/za mit höchstens einer Nachkommastelle */
function ssLengths(rng: Rng, kind: "V" | "X", maxFar = 20): { za: number; zaa: number; zb: number; zbb: number } {
  return retry(() => {
    const za = randInt(rng, 2, 8);
    const zaa = kind === "V" ? za + randInt(rng, 2, 9) : randInt(rng, 2, 10);
    const zb = randInt(rng, 2, 9);
    return { za, zaa, zb, zbb: (zb * zaa) / za };
  }, (v) => {
    const all = [v.za, v.zaa, v.zb, v.zbb];
    return nice(v.zbb, 1) && v.zbb <= maxFar && v.zaa !== v.za && Math.abs(v.zbb - v.zb) >= 1 && v.zb !== v.za && v.zbb !== v.zaa && v.zaa / v.za !== 2
      && Math.min(...all) >= 2 && Math.max(...all) / Math.min(...all) <= 5;
  });
}

// strahlensatz-figur-erkennen ------------------------------------------------------------

function cardFig(rng: Rng, kind: string): Content {
  const rot = randInt(rng, 0, 359), mir = rng() < 0.5;
  const T = (pts: Pt[]) => transform(pts, rot, mir).map((p) => toFig(scalePts([p], 6)[0]));
  const items: FigureItem[] = [];
  if (kind === "tri-par" || kind === "tri-nonpar") {
    const P0: Pt = [0, 0], Pa: Pt = [1, 0], Pb = polar(P0, pick(rng, [0.8, 0.9, 1.1]), pick(rng, [40, 50, 60]));
    const t = pick(rng, [0.45, 0.55, 0.6]);
    const Q1 = lerp(P0, Pa, t), Q2 = lerp(P0, Pb, kind === "tri-par" ? t : t + pick(rng, [0.25, -0.2]));
    const [a, b, c, d, e] = T([P0, Pa, Pb, Q1, Q2]);
    items.push({ k: "polygon", points: [a, b, c] }, { k: "segment", from: d, to: e, ...(kind === "tri-par" ? { parallel: 1 as const } : {}) });
    if (kind === "tri-par") items.push({ k: "segment", from: b, to: c, parallel: 1 });
  } else if (kind === "trap" || kind === "quad") {
    const A: Pt = [0, 0], B: Pt = [1, 0], C: Pt = kind === "trap" ? [0.75, 0.55] : [0.9, 0.6], D: Pt = kind === "trap" ? [0.2, 0.55] : [0.05, 0.35];
    const [a, b, c, d] = T([A, B, C, D]);
    items.push({ k: "polygon", points: [a, b, c, d] }, { k: "segment", from: a, to: c }, { k: "segment", from: b, to: d });
    if (kind === "trap") items.push({ k: "segment", from: a, to: b, parallel: 1 }, { k: "segment", from: d, to: c, parallel: 1 });
  } else if (kind === "x-par" || kind === "x-nonpar") {
    const s = pick(rng, [40, 50, 60]);
    const A = polar([0, 0], 0.5, 0), B = polar([0, 0], 0.45, s), C = polar([0, 0], -0.7, 0), D = polar([0, 0], kind === "x-par" ? -0.63 : -0.35, s);
    const [z, a, b, c, d] = T([[0, 0], A, B, C, D]);
    void z;
    items.push({ k: "segment", from: a, to: c }, { k: "segment", from: b, to: d }, { k: "segment", from: a, to: b, ...(kind === "x-par" ? { parallel: 1 as const } : {}) }, { k: "segment", from: c, to: d, ...(kind === "x-par" ? { parallel: 1 as const } : {}) });
  } else {
    // Parallelogramm: zwei Paare paralleler Geraden – kein Zentrum
    const A: Pt = [0, 0], B: Pt = [1, 0], D: Pt = [0.3, 0.55], C: Pt = [1.3, 0.55];
    const [a, b, c, d] = T([A, B, C, D]);
    items.push({ k: "segment", from: a, to: b, parallel: 1 }, { k: "segment", from: d, to: c, parallel: 1 }, { k: "segment", from: a, to: d, parallel: 2 }, { k: "segment", from: b, to: c, parallel: 2 });
  }
  return fit(items, { margin: 0.8 });
}

function figurErkennen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const good = ["tri-par", "trap", "x-par"], bad = ["tri-nonpar", "quad", "x-nonpar", "para"];
    const nGood = randInt(rng, 1, 3);
    const kinds = [...sample(rng, good, nGood), ...sample(rng, bad, 4 - nGood)];
    const msg: Record<string, string> = {
      "tri-par": "Hier ist eine Strahlensatzfigur versteckt: Die markierte Strecke ist parallel zu einer Dreiecksseite (V-Figur).",
      trap: "Im Trapez mit Diagonalen steckt eine X-Figur: Die Diagonalen schneiden sich, die Grundseiten sind parallel.",
      "x-par": "Zwei sich schneidende Geraden mit zwei markierten Parallelen – das ist eine X-Figur.",
      "tri-nonpar": "Die Strecke im Dreieck ist nicht als parallel markiert – und sie ist es auch nicht.",
      quad: "Hier sind keine Seiten als parallel markiert. Ohne Parallelen gibt es keine Strahlensatzfigur.",
      "x-nonpar": "Die beiden Strecken sind nicht parallel. Ohne Parallelen gilt der Strahlensatz nicht.",
      para: "Hier schneiden sich die Geraden nicht – es gibt kein Zentrum.",
    };
    const node = many(rng, kinds.map((kd) => ({ o: kd, ok: good.includes(kd), msg: msg[kd], card: cardFig(rng, kd) })));
    const labels = LETTERS.slice(0, 4);
    const keys = node.options;
    node.options = labels;
    const okL = labels.filter((_, i) => good.includes(keys[i]));
    return {
      steps: [{ ...st("In welchen Zeichnungen steckt eine Strahlensatzfigur? Wähle alle aus.", [node],
        "Du brauchst zwei Geraden (Strahlen), die sich in einem Punkt schneiden, und zwei als parallel markierte Strecken dazwischen.",
        `Strahlensatzfigur: ${okL.join(", ")}`,
        [W("Merkmale", "Zwei sich schneidende Geraden bzw. Strahlen mit Zentrum und zwei Parallelen, die beide schneiden."), W("Ergebnis", `Strahlensatzfiguren: ${okL.join(", ")}. ${keys.map((kd, i) => `${labels[i]}: ${msg[kd]}`).join(" ")}`)]),
        hintRetry: `Ohne zwei Strecken mit Pfeilspitzen gibt es keine Strahlensatzfigur, auch wenn sich Geraden schneiden. Prüfe die Pfeilspitzen zuerst.` }],
    };
  }
  const kind: "V" | "X" = level === 1 ? "V" : "X";
  // neutrale Namen: das Zentrum heißt nicht immer Z oder S
  const [z, x1, x2, y1, y2] = sample(rng, ["A", "B", "C", "D", "E", "F", "G", "H", "K", "L", "M", "N", "P", "Q", "R", "S", "T", "Z"], 5);
  const { za, zaa, zb, zbb } = ssLengths(rng, kind);
  const lay = randomLayout(rng, kind);
  const far = kind === "V" ? Math.max(zaa, zbb) : Math.max(za, zb) + Math.max(zaa, zbb);
  const fig = interFig({ kind, d1: kind === "V" ? [za, zaa] : [za, -zaa], d2: kind === "V" ? [zb, zbb] : [zb, -zbb], z, n1: [x1, x2], n2: [y1, y2], scale: 11 / far, rot: lay.rot, spread: lay.spread, mirror: lay.mirror });
  const q = pick(rng, ["zentrum", "parallel", "dreieck"]);
  let node: Choice, instr: string, hint: string, sol: string, retry: string;
  if (q === "zentrum") {
    instr = "Welcher Punkt ist das Zentrum der Strahlensatzfigur?";
    node = one(rng, z, [x1, x2, y1, y2].map((n) => ({ o: n, msg: `Das Zentrum ist der Punkt, in dem sich die beiden ${kind === "V" ? "Strahlen" : "Geraden"} schneiden.` })));
    hint = `Die beiden ${kind === "V" ? "Strahlen" : "Geraden"} treffen sich in einem Punkt. Welcher beschriftete Punkt ist das?`;
    retry = `Verfolge beide ${kind === "V" ? "Strahlen" : "Geraden"} bis zu ihrem Treffpunkt. Nur dort liegt ein beschrifteter Punkt auf beiden Linien.`;
    sol = `Zentrum: ${z}`;
  } else if (q === "parallel") {
    instr = "Welche beiden Strecken sind parallel?";
    node = one(rng, `${x1}${y1} und ${x2}${y2}`, [
      { o: `${x1}${x2} und ${y1}${y2}`, msg: `${x1}${x2} und ${y1}${y2} liegen auf den ${kind === "V" ? "Strahlen" : "Geraden"} durch ${z} – die schneiden sich.` },
      { o: `${z}${x1} und ${z}${y1}`, msg: `Diese Strecken beginnen beide in ${z} – sie können nicht parallel sein.` },
      { o: `${x1}${y2} und ${x2}${y1}`, msg: "Diese Strecken sind in der Zeichnung nicht vorhanden. Achte auf die Pfeilmarkierungen." },
    ]);
    hint = "Parallele Strecken sind mit Pfeilspitzen markiert.";
    retry = `Achte auf die Pfeilspitzen: Sie stehen an den beiden Strecken, die sich nie schneiden.`;
    sol = `${x1}${y1} ∥ ${x2}${y2}`;
  } else {
    instr = `Welches Dreieck ist zum Dreieck ${z}${x1}${y1} ähnlich?`;
    node = one(rng, `${z}${x2}${y2}`, [
      { o: `${z}${x1}${y2}`, msg: `Im Dreieck ${z}${x1}${y2} liegt keine der Parallelen – es entsteht nicht durch Vergrößern von ${z}${x1}${y1}.` },
      { o: `${z}${x2}${y1}`, msg: `Im Dreieck ${z}${x2}${y1} liegt keine der Parallelen – es entsteht nicht durch Vergrößern von ${z}${x1}${y1}.` },
      { o: `${x1}${x2}${y2}`, msg: `Das ähnliche Dreieck hat auch eine Ecke im Zentrum ${z}.` },
    ]);
    hint = `Das ähnliche Dreieck hat eine Ecke in ${z} und die andere Parallele als Seite.`;
    retry = `Die erste Parallele wird vom Zentrum ${z} aus zur zweiten vergrößert. Welches Dreieck entsteht dabei?`;
    sol = `△${z}${x1}${y1} ~ △${z}${x2}${y2}`;
  }
  return {
    steps: [{ ...st(instr, [fig, node], hint, sol,
      [W("Figur", `${kind === "V" ? "V-Figur: zwei Strahlen" : "X-Figur: zwei Geraden"} mit dem Zentrum ${z}, geschnitten von den Parallelen ${x1}${y1} und ${x2}${y2}.`),
        W("Ergebnis", `${sol}. Die Dreiecke ${z}${x1}${y1} und ${z}${x2}${y2} sind ähnlich.`)]),
      hintRetry: retry }],
  };
}

// strahlensatz-gleichung-waehlen ------------------------------------------------------------

function gleichungWaehlen(level: Level, rng: Rng): Draft {
  const kind: "V" | "X" = "V";
  // „krumme“ Längen, damit kein Verhältnis zufällig stimmt
  const k = 1.83, za = 3.17, zb = 2.41, ab = 2.07;
  const L: Record<string, number> = { ZA: za, [`Z${P1}`]: za * k, ZB: zb, [`Z${P2}`]: zb * k, AB: ab, [`${P1}${P2}`]: ab * k };
  if (kind === "V") { L[`A${P1}`] = za * (k - 1); L[`B${P2}`] = zb * (k - 1); }
  const rayA = kind === "V" ? ["ZA", `Z${P1}`, `A${P1}`] : ["ZA", `Z${P1}`];
  const rayB = kind === "V" ? ["ZB", `Z${P2}`, `B${P2}`] : ["ZB", `Z${P2}`];
  const par = ["AB", `${P1}${P2}`];
  const tex = (s: string) => s.replace(/′/g, "'");
  type Eq = { o: string; ok: boolean; kind: "teil" | "flip" | "mix" | "ok"; usesPar: boolean };
  const eqs: Eq[] = [];
  const add = (a: string, b: string, c: string, d: string) => {
    const lhs = L[a] / L[b], rhs = L[c] / L[d];
    const ok = Math.abs(lhs - rhs) < 1e-9;
    const usesPar = [a, b, c, d].some((x) => par.includes(x));
    const teil = usesPar && [a, b, c, d].some((x) => x === `A${P1}` || x === `B${P2}`);
    const flip = Math.abs(lhs * rhs - 1) < 1e-9;
    eqs.push({ o: `$\\frac{${tex(a)}}{${tex(b)}} = \\frac{${tex(c)}}{${tex(d)}}$`, ok, kind: ok ? "ok" : teil ? "teil" : flip ? "flip" : "mix", usesPar });
  };
  for (const a of rayA) for (const b of rayA) if (a !== b) for (const c of rayB) for (const d of rayB) if (c !== d) add(a, b, c, d);
  // über Kreuz: ZA/ZB = ZA′/ZB′
  add("ZA", "ZB", `Z${P1}`, `Z${P2}`); add("ZA", "ZB", `A${P1}` in L ? `A${P1}` : `Z${P1}`, `Z${P2}`);
  if (level >= 2) {
    for (const p of [["AB", `${P1}${P2}`], [`${P1}${P2}`, "AB"]]) for (const r of [rayA, rayB]) for (const a of r) for (const b of r) if (a !== b) add(p[0], p[1], a, b);
    add("AB", "ZA", `${P1}${P2}`, `Z${P1}`); add("AB", "ZA", `${P1}${P2}`, `A${P1}` in L ? `A${P1}` : "ZB");
  }
  const uniq = [...new Map(eqs.map((e) => [e.o, e])).values()];
  const teilSeg = (e: Eq) => e.o.includes("AA'") || e.o.includes("BB'");
  // Stufe 1: nur Strahlabschnitte; Stufe 2: Parallelen, ohne Teilstrecken; Stufe 3: Parallelen mit Teilstrecken-Stolperstellen
  const need = (e: Eq) => (level === 1 ? !e.usesPar : level === 2 ? e.usesPar && !teilSeg(e) : e.usesPar);
  const trues = shuffle(rng, uniq.filter((e) => e.ok && need(e)));
  const falses = shuffle(rng, uniq.filter((e) => !e.ok && need(e)));
  const nTrue = randInt(rng, 2, 3);
  const pickF = level === 3 ? [...falses.filter((e) => e.kind === "teil"), ...falses.filter((e) => e.kind !== "teil")] : falses;
  const chosen = [...trues.slice(0, nTrue), ...(level === 3 ? pickF.slice(0, 5 - nTrue) : falses.slice(0, 5 - nTrue))];
  const msg = (e: Eq) => e.ok ? "Diese Gleichung stimmt auch – sie ist nur anders aufgeschrieben."
    : e.kind === "teil" ? "Bei den Parallelenabschnitten brauchst du die Strecken ab Z. A A′ bzw. B B′ ist nur ein Teil davon.".replace("A A′", `A${P1}`).replace("B B′", `B${P2}`)
      : e.kind === "flip" ? "Ein Bruch steht auf dem Kopf: Links und rechts müssen die Strecken in derselben Reihenfolge stehen."
        : "Diese Strecken entsprechen einander nicht. Vergleiche Strecken, die in der Figur an derselben Stelle liegen.";
  const node = many(rng, chosen.map((e) => ({ o: e.o, ok: e.ok, msg: msg(e) })));
  const { rot, spread, mirror } = randomLayout(rng, kind);
  const fig = interFig({ kind, d1: kind === "V" ? [4, 4 * k] : [4, -4 * k * 0.8], d2: kind === "V" ? [3.2, 3.2 * k] : [3.2, -3.2 * k * 0.8], z: "Z", n1: ["A", P1], n2: ["B", P2], scale: kind === "V" ? 1.45 : 1.3, rot, spread, mirror });
  const okList = chosen.filter((e) => e.ok).map((e) => e.o);
  return {
    steps: [{ ...st(`AB ist parallel zu ${P1}${P2}. Welche Gleichungen passen zur Figur? Wähle alle aus.`, [fig, node],
      level === 1 ? "Links und rechts muss jedes Streckenpaar dieselbe Reihenfolge haben. Ob Teil oder Ganze, muss auf beiden Seiten gleich sein." : "Zu den Parallelenabschnitten passen nur Strecken, die in Z beginnen.",
      `Richtig: ${okList.join("  ")}`,
      [W("Regel", level === 1 ? "1. Strahlensatz: Die Abschnitte auf dem einen Strahl stehen im gleichen Verhältnis wie die entsprechenden Abschnitte auf dem anderen." : `2. Strahlensatz: AB : ${P1}${P2} = ZA : Z${P1} = ZB : Z${P2} – immer mit Strecken ab Z.`),
        W("Ergebnis", `Richtig sind: ${okList.join("  ")}`)]),
      hintRetry: level === 1
        ? `Schreibe zuerst die drei Strecken auf dem linken Strahl auf: ZA, A${P1}, Z${P1}. Ordne sie dann in zwei Brüchen mit derselben Reihenfolge an.`
        : `Schreibe zuerst die vier Strecken ab Z auf: ZA, Z${P1}, ZB, Z${P2}. Setze sie dann in zwei Brüchen mit derselben Reihenfolge ein.` }],
  };
}

// strahlensatz-strahlen ------------------------------------------------------------------

/** Verhältnis-Lücke „x / p = ☐ / ☐“ als Bruchgruppe (Wert zählt) */
function ratioMath(left: string, value: [number, number], teil?: number) {
  // teil = Länge der Teilstrecke zwischen den Parallelen (V-Figur): typischer Fehler statt der Strecke ab Z
  const msg = "Das ist die Teilstrecke zwischen den Parallelen. Nimm die ganze Strecke ab Z.";
  const tm = (i: 0 | 1) => (teil !== undefined && value[i] > value[1 - i] ? [mk(teil, msg)] : []);
  const node = m`${left} = \frac{${ng(value[0], { decimal: false, mistakes: tm(0) })}}{${ng(value[1], { decimal: false, mistakes: tm(1) })}}`;
  node.groups = [{ kind: "frac", num: 0, den: 1, value }];
  return node;
}

const cmq = (v: number) => u(v, "cm");

function strahlenBerechnen(level: Level, rng: Rng): Draft {
  const kind: "V" | "X" = level === 2 ? "X" : "V";
  const { za, zaa, zb, zbb } = ssLengths(rng, kind);
  // gesucht: eine Strecke auf Strahl 2 (oder – gespiegelt – auf Strahl 1)
  const swap = rng() < 0.5;
  const R = swap ? { n: ["B", P2], m: ["A", P1], a: zb, aa: zbb, b: za, bb: zaa } : { n: ["A", P1], m: ["B", P2], a: za, aa: zaa, b: zb, bb: zbb };
  // R.n = Strahl mit den bekannten Längen, R.m = Strahl mit der gesuchten Länge; bekannte Längen auf R.n ganzzahlig
  if (!Number.isInteger(R.a) || !Number.isInteger(R.aa) || !Number.isInteger(R.b)) return strahlenBerechnen(level, rng);
  const near = level === 3 ? false : rng() < 0.35; // gesucht die kurze Strecke Z–(m[0]) statt Z–(m[1])
  const Zx = near ? `Z${R.m[0]}` : `Z${R.m[1]}`, Zp = near ? `Z${R.m[1]}` : `Z${R.m[0]}`;
  const ansZ = near ? R.b : R.bb, partner = near ? R.bb : R.b;
  if (!Number.isInteger(partner) && level < 3) return strahlenBerechnen(level, rng);
  const ratio: [number, number] = near ? [R.a, R.aa] : [R.aa, R.a];
  const ratioText = near ? `Z${R.n[0]} : Z${R.n[1]}` : `Z${R.n[1]} : Z${R.n[0]}`;
  const tex = (s: string) => s.replace(/′/g, "'");
  if (level === 1) {
    const fig = ssFig(rng, "V", za, zaa, zb, zbb);
    const given = tx(`Z${R.n[0]} = ${u(R.a, "cm")},  Z${R.n[1]} = ${u(R.aa, "cm")},  ${Zp} = ${u(partner, "cm")},  ${Zx} = x`);
    const eq1 = ratioMath(`\\frac{x}{${fmt(partner).replace(",", "{,}")}}`, ratio, R.aa - R.a);
    const shown = m`\frac{x}{${partner}} = \frac{${ratio[0]}}{${ratio[1]}}`;
    return {
      steps: [
        { ...st("Stelle mit dem Strahlensatz eine Verhältnisgleichung für x auf.", [fig, given, eq1],
          `x und ${Zp} liegen auf demselben Strahl. Auf dem anderen Strahl stehen die entsprechenden Strecken, ebenfalls von Z aus gezählt.`,
          `x : ${cmq(partner)} = ${ratioText} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`,
          [W("Zuordnen", `x = ${Zx} gehört zu ${near ? "Z" + R.n[0] : "Z" + R.n[1]}, ${Zp} gehört zu ${near ? "Z" + R.n[1] : "Z" + R.n[0]}.`), W("Gleichung", `x : ${cmq(partner)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`)]),
          hintRetry: `Links steht x über ${cmq(partner)}, rechts brauchst du zwei Strecken von Z aus auf dem anderen Strahl. Welche gehört zu x, und welche zu ${cmq(partner)}?` },
        { ...st("Berechne x.", [shown, tx("x = ", ng(ansZ, { unit: "cm", mistakes: [mk(Math.round(((partner * ratio[1]) / ratio[0]) * 100) / 100, "Du hast einen Bruch umgedreht. Achte auf die Reihenfolge: gleich liegende Strecken oben bzw. unten."), mk(partner + ratio[0] - ratio[1], "Beim Strahlensatz wird multipliziert, nicht die Differenz addiert.")] }))],
          `Multipliziere beide Seiten mit ${cmq(partner)}.`,
          `x = ${cmq(partner)} · ${cmq(ratio[0])} : ${cmq(ratio[1])} = ${u(ansZ, "cm")}`,
          [W("Umformen", `x = ${cmq(partner)} · ${cmq(ratio[0])} : ${cmq(ratio[1])}`), W("Ergebnis", `x = ${u(ansZ, "cm")}`)]),
          hintRetry: `Rechne zuerst ${cmq(partner)} · ${cmq(ratio[0])} = ${u(partner * ratio[0], "cm²")}. Teile das Ergebnis durch ${cmq(ratio[1])}.` },
      ],
    };
  }
  if (level === 2) {
    const labels = [
      { from: "Z", to: R.n[0], text: fmt(R.a) }, { from: "Z", to: R.n[1], text: fmt(R.aa) },
      { from: "Z", to: near ? R.m[1] : R.m[0], text: fmt(partner) }, { from: "Z", to: near ? R.m[0] : R.m[1], text: "x" },
    ];
    const fig = ssFig(rng, "X", za, zaa, zb, zbb, labels);
    const eq = ratioMath(`\\frac{x}{${fmt(partner).replace(",", "{,}")}}`, ratio);
    return {
      steps: [{ ...st("Berechne x mit dem Strahlensatz (Längen in cm).", [fig, eq, tx("x = ", ng(ansZ, { unit: "cm", mistakes: [mk(Math.round(((partner * ratio[1]) / ratio[0]) * 100) / 100, "Du hast einen Bruch umgedreht. Achte auf die Reihenfolge: gleich liegende Strecken oben bzw. unten."), mk(partner + ratio[0] - ratio[1], "Beim Strahlensatz wird multipliziert, nicht addiert.")] })), tx(" Die Gleichung gilt, weil ", selm(["AB ∥ A′B′ und sich die Geraden in Z schneiden.", "die Dreiecke kongruent sind.", "A, B, A′ und B′ auf einer Geraden liegen."], 0, { 1: "Bei der Streckung sind die Dreiecke ähnlich, nicht kongruent.", 2: "A und A′ liegen auf einem Strahl, B und B′ auf dem anderen – nicht alle vier auf einer Geraden." }), ".")],
        `x gehört zur Strecke ${cmq(partner)} auf derselben Geraden. Alle Strecken werden von Z aus gemessen.`,
        `x : ${cmq(partner)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}, x = ${u(ansZ, "cm")}`,
        [W("Gleichung", `x : ${cmq(partner)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`), W("Ergebnis", `x = ${cmq(partner)} · ${cmq(ratio[0])} : ${cmq(ratio[1])} = ${u(ansZ, "cm")}`)]),
        hintRetry: `Rechne zuerst ${cmq(partner)} · ${cmq(ratio[0])} = ${u(partner * ratio[0], "cm²")}. Teile dann durch ${cmq(ratio[1])}.` }],
    };
  }
  // Stufe 3: Teilstrecke gesucht (Gesamtstrecke minus Abschnitt)
  const d = R.aa - R.a; // bekannte Teilstrecke auf R.n
  const x = R.bb - R.b;
  if (!nice(x, 1)) return strahlenBerechnen(level, rng);
  const labels = [
    { from: "Z", to: R.n[0], text: fmt(R.a) }, { from: R.n[0], to: R.n[1], text: fmt(d) },
    { from: "Z", to: R.m[0], text: fmt(R.b) }, { from: R.m[0], to: R.m[1], text: "x" },
  ];
  const fig = ssFig(rng, "V", za, zaa, zb, zbb, labels);
  const eq = ratioMath(`\\frac{Z${tex(R.m[1])}}{${fmt(R.b).replace(",", "{,}")}}`, [R.aa, R.a], d);
  return {
    steps: [{ ...st(`Berechne zuerst Z${R.m[1]} und dann die Teilstrecke x (Längen in cm).`, [fig, eq,
      tx(`Z${R.m[1]} = `, ng(R.bb, { unit: "cm", mistakes: [mk((R.b * d) / R.a, `Das ist schon die Teilstrecke ${R.m[0]}${R.m[1]}. Gesucht ist hier die ganze Strecke Z${R.m[1]}.`), mk((R.b * R.a) / R.aa, "Du hast einen Bruch umgedreht.")] }),
        "     x = ", ng(x, { unit: "cm", mistakes: [mk(R.bb, `Das ist Z${R.m[1]}. x ist nur das Stück von ${R.m[0]} bis ${R.m[1]}: Ziehe Z${R.m[0]} ab.`)] })),
    ], `Z${R.m[0]} = ${cmq(R.b)} ist bekannt. Welche ganze Strecke von Z bis ${R.m[1]} fehlt noch?`,
    `Z${R.n[1]} = ${cmq(R.aa)}; Z${R.m[1]} = ${cmq(R.b)} · ${cmq(R.aa)} : ${cmq(R.a)} = ${cmq(R.bb)}; x = ${cmq(R.bb)} − ${cmq(R.b)} = ${cmq(x)}`,
    [W("Ganze Strecke", `Z${R.n[1]} = ${cmq(R.a)} + ${cmq(d)} = ${cmq(R.aa)}`),
      W("Strahlensatz", `Z${R.m[1]} : ${cmq(R.b)} = ${cmq(R.aa)} : ${cmq(R.a)}`, [`Z${R.m[1]} = ${cmq(R.b)} · ${cmq(R.aa)} : ${cmq(R.a)} = ${u(R.bb, "cm")}`]),
      W("Teilstrecke", `x = ${cmq(R.bb)} − ${cmq(R.b)} = ${u(x, "cm")}`)]),
      hintRetry: `Die ganze Strecke von Z bis ${R.m[1]} entspricht ${cmq(R.aa)} auf dem anderen Strahl. ${cmq(R.b)} entspricht ${cmq(R.a)}.` }],
  };
}

// strahlensatz-parallelen -------------------------------------------------------------------

function parallelenBerechnen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const kind: "V" | "X" = level === 1 ? "V" : "X";
    const cosFor = (L: { za: number; zb: number }, v: number) => (L.za * L.za + L.zb * L.zb - v * v) / (2 * L.za * L.zb);
    const { za, zaa, zb, zbb, ab } = retry(() => ({ ...ssLengths(rng, kind), ab: randInt(rng, 2, 9) }), (v) => {
      const c = cosFor(v, v.ab);
      return nice((v.ab * v.zaa) / v.za, 1) && v.ab !== v.za && v.ab !== v.zb && Math.abs(c) < 1 && degOf(Math.acos(c)) >= 25 && degOf(Math.acos(c)) <= 70;
    });
    const spreadFor = (v: number) => degOf(Math.acos(cosFor({ za, zb }, v)));
    const aabb = (ab * zaa) / za;
    const useB = Number.isInteger(zbb) && rng() < 0.4;
    const r0 = useB ? { n: ["B", P2], a: zb, aa: zbb } : { n: ["A", P1], a: za, aa: zaa };
    const reverse = rng() < 0.35 && Number.isInteger(aabb); // gesucht AB, gegeben A′B′
    const known = reverse ? aabb : ab, ans = reverse ? ab : aabb;
    const knownName = reverse ? `${P1}${P2}` : "AB", xName = reverse ? "AB" : `${P1}${P2}`;
    const ratio: [number, number] = reverse ? [r0.a, r0.aa] : [r0.aa, r0.a];
    const eq = ratioMath(`\\frac{x}{${fmt(known).replace(",", "{,}")}}`, ratio, kind === "V" ? r0.aa - r0.a : undefined);
    const mist = [mk(Math.round(((known * ratio[1]) / ratio[0]) * 100) / 100, "Du hast einen Bruch umgedreht: Die längere Parallele gehört zur längeren Strecke ab Z."), ...(kind === "V" ? [mk((known * (r0.aa - r0.a)) / r0.a, `Du hast mit der Teilstrecke ${r0.n[0]}${r0.n[1]} gerechnet. Nimm die Strecken ab Z.`)] : []), mk(known + r0.aa - r0.a, "Beim Strahlensatz wird multipliziert, nicht addiert.")];
    if (level === 1) {
      const fig = ssFig(rng, "V", za, zaa, zb, zbb, [{ from: "A", to: "B", text: reverse ? "x" : fmt(ab) }, { from: P1, to: P2, text: reverse ? fmt(aabb) : "x" }], { spread: spreadFor(ab) });
      const given = tx(`Z${r0.n[0]} = ${u(r0.a, "cm")},  Z${r0.n[1]} = ${u(r0.aa, "cm")},  ${knownName} = ${u(known, "cm")},  ${xName} = x`);
      return {
        steps: [
          { ...st("Stelle mit dem Strahlensatz eine Verhältnisgleichung für x auf.", [fig, given, eq],
            `Vergleiche ${xName} mit ${cmq(known)}. Welche Strecken ab Z gehören zu den beiden Parallelen?`,
            `x : ${cmq(known)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`,
            [W("Zuordnen", `${xName} gehört zu Z${reverse ? r0.n[0] : r0.n[1]}, ${knownName} zu Z${reverse ? r0.n[1] : r0.n[0]}.`), W("Gleichung", `x : ${cmq(known)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`)]),
            hintRetry: `Links steht x über ${cmq(known)}, rechts stehen die Strecken von Z bis zu den beiden Parallelen. Welche gehört zu x, und welche zu ${cmq(known)}?` },
          { ...st("Berechne x.", [m`\frac{x}{${known}} = \frac{${ratio[0]}}{${ratio[1]}}`, tx("x = ", ng(ans, { unit: "cm", mistakes: mist }))],
            `Multipliziere beide Seiten mit ${cmq(known)}.`, `x = ${cmq(known)} · ${cmq(ratio[0])} : ${cmq(ratio[1])} = ${u(ans, "cm")}`,
            [W("Umformen", `x = ${cmq(known)} · ${cmq(ratio[0])} : ${cmq(ratio[1])}`), W("Ergebnis", `x = ${u(ans, "cm")}`)]),
            hintRetry: `Rechne zuerst ${cmq(known)} · ${cmq(ratio[0])} = ${u(known * ratio[0], "cm²")}. Teile dann durch ${cmq(ratio[1])}.` },
        ],
      };
    }
    const labels = [{ from: "Z", to: r0.n[0], text: fmt(r0.a) }, { from: "Z", to: r0.n[1], text: fmt(r0.aa) }, { from: "A", to: "B", text: reverse ? "x" : fmt(ab) }, { from: P1, to: P2, text: reverse ? fmt(aabb) : "x" }];
    const fig = ssFig(rng, "X", za, zaa, zb, zbb, labels, { spread: spreadFor(ab) });
    return {
      steps: [{ ...st("Berechne x mit dem Strahlensatz (Längen in cm).", [fig, eq, tx("x = ", ng(ans, { unit: "cm", mistakes: mist }))],
        `Vergleiche ${xName} mit ${cmq(known)}. Welche Strecken von Z aus gehören zu den beiden Parallelen?`,
        `x : ${cmq(known)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}, x = ${u(ans, "cm")}`,
        [W("Gleichung", `x : ${cmq(known)} = ${cmq(ratio[0])} : ${cmq(ratio[1])}`), W("Ergebnis", `x = ${cmq(known)} · ${cmq(ratio[0])} : ${cmq(ratio[1])} = ${u(ans, "cm")}`)]),
        hintRetry: `Rechne zuerst ${cmq(known)} · ${cmq(ratio[0])} = ${u(known * ratio[0], "cm²")}. Teile dann durch ${cmq(ratio[1])}.` }],
    };
  }
  // Stufe 3: drei Parallelen, Teilstrecken auf Strahl 1 beschriftet
  const f = pick(rng, [0.8, 0.9, 1.1]); // ein Faktor für alle Abstände auf Strahl 2 – sonst wären die Strecken nicht parallel
  const cosS = (a: number, v: number) => (a * a + (a * f) ** 2 - v * v) / (2 * a * a * f);
  const { a1, a2, a3, ab, target } = retry(() => {
    const v = { a1: randInt(rng, 2, 5), a2: randInt(rng, 2, 5), a3: randInt(rng, 2, 5), ab: randInt(rng, 2, 6), target: pick(rng, [1, 2]) };
    return v;
  }, (v) => {
    const z = v.target === 1 ? v.a1 + v.a2 : v.a1 + v.a2 + v.a3;
    const c = cosS(v.a1, v.ab);
    return nice((v.ab * z) / v.a1, 1) && new Set([v.a1, v.a2, v.a3]).size === 3 && v.ab !== v.a1 && Math.abs(c) < 1 && degOf(Math.acos(c)) >= 25 && degOf(Math.acos(c)) <= 65;
  });
  const zs = [a1, a1 + a2, a1 + a2 + a3];
  const zbs = zs.map((x) => x * f);
  const tName = target === 1 ? [P1, P2] : ["A″", "B″"];
  const zT = zs[target];
  const ans = (ab * zT) / a1;
  const lay = randomLayout(rng, "V");
  const fig = interFig({
    kind: "V", z: "Z", n1: ["A", P1, "A″"], n2: ["B", P2, "B″"], d1: zs, d2: zbs, scale: 12 / zs[2], rot: lay.rot, spread: degOf(Math.acos(cosS(a1, ab))), mirror: lay.mirror,
    labels: [{ from: "Z", to: "A", text: fmt(a1) }, { from: "A", to: P1, text: fmt(a2) }, { from: P1, to: "A″", text: fmt(a3) }, { from: "A", to: "B", text: fmt(ab) }, { from: tName[0], to: tName[1], text: "x" }],
  });
  const eq = ratioMath(`\\frac{x}{${ab}}`, [zT, a1], target === 1 ? a2 : a3);
  const teil = target === 1 ? a2 : a3;
  return {
    steps: [{ ...st(`Die drei Strecken AB, ${P1}${P2} und A″B″ sind parallel. Berechne x (Längen in cm).`, [fig, eq, tx("x = ", ng(ans, { unit: "cm", mistakes: [
      mk((ab * teil) / a1, `Du hast mit der Teilstrecke ${fmt(teil)} gerechnet. Für die Parallelen brauchst du die ganze Strecke ab Z.`),
      mk((ab * (zT - a1)) / a1, "Du hast mit einem Stück zwischen den Parallelen gerechnet. Nimm die Strecke ab Z."),
      mk((ab * a1) / zT, "Du hast einen Bruch umgedreht."),
    ] }))],
    `Wie lang ist die Strecke von Z bis ${tName[0]}? Addiere die Teilstrecken.`,
    `Z${tName[0]} = ${cmq(zT)}; x = ${cmq(ab)} · ${cmq(zT)} : ${cmq(a1)} = ${u(ans, "cm")}`,
    [W("Strecke ab Z", `Z${tName[0]} = ${target === 1 ? `${cmq(a1)} + ${cmq(a2)}` : `${cmq(a1)} + ${cmq(a2)} + ${cmq(a3)}`} = ${cmq(zT)}`),
      W("Strahlensatz", `x : ${cmq(ab)} = Z${tName[0]} : ZA = ${cmq(zT)} : ${cmq(a1)}`, [`x = ${cmq(ab)} · ${cmq(zT)} : ${cmq(a1)} = ${u(ans, "cm")}`])]),
      hintRetry: `Die Strecke von Z bis ${tName[0]} ist ${cmq(zT)} lang. Damit steht im Strahlensatz ${cmq(zT)} über ${cmq(a1)}.` }],
  };
}

// strahlensatz-umkehrung ----------------------------------------------------------------------

function umkehrung(level: Level, rng: Rng): Draft {
  const PAR = ["parallel", "nicht parallel"];
  if (level <= 2) {
    // Verhältnisse brechen nach höchstens zwei Stellen ab (kein Runden nötig, Fehlerhinweise greifen)
    const parallel = rng() < 0.5;
    const { za, zaa, zb, zbb } = retry(() => {
      const L = ssLengths(rng, "V");
      const z2 = parallel ? L.zbb : L.zbb + pick(rng, level === 1 ? [-1.5, -1, 1, 1.5] : [-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]);
      return { ...L, zbb: z2 };
    }, (v) => nice(v.zaa / v.za, 2) && nice(v.zbb / v.zb, 2) && nice(v.zbb, 1) && v.zbb > v.zb + 0.5
      && (parallel || Math.abs(v.zaa / v.za - v.zbb / v.zb) >= 0.02));
    const r1 = zaa / za, r2 = zbb / zb;
    const fig = ssFig(rng, "V", za, zaa, zb, zbb, [], { marks: false, par: "ink" });
    const ratioM = (r: number, a: number, b: number): Mistake[] => [mk(1 / r, "Andersherum: lange Strecke durch kurze Strecke, wie in der Vorgabe."), mk(Math.round(100 / r) / 100, "Andersherum: lange Strecke durch kurze Strecke, wie in der Vorgabe."), mk(a - b, "Du hast die Differenz berechnet. Gesucht ist der Quotient.")];
    return {
      steps: [{ ...st(`Prüfe mit den Verhältnissen, ob AB und ${P1}${P2} parallel sind.`, [
        fig,
        tx(`ZA = ${u(za, "cm")},  Z${P1} = ${u(zaa, "cm")},  ZB = ${u(zb, "cm")},  Z${P2} = ${u(zbb, "cm")}`),
        tx(`Z${P1} : ZA = `, ng(r1, { mistakes: ratioM(r1, zaa, za) }), `     Z${P2} : ZB = `, ng(r2, { mistakes: ratioM(r2, zbb, zb) })),
        tx(`AB und ${P1}${P2} sind `, selm(PAR, parallel ? 0 : 1, parallel ? { 1: "Die beiden Verhältnisse sind gleich – nach der Umkehrung des Strahlensatzes sind die Geraden parallel." } : { 0: "Die Verhältnisse sind verschieden, auch wenn es nur wenig ist. Dann sind die Geraden nicht parallel." }), "."),
      ], `Vergleiche die lange mit der kurzen Strecke auf jedem Strahl: ${cmq(zaa)} und ${cmq(za)}, dann ${cmq(zbb)} und ${cmq(zb)}.`,
      `${cmq(zaa)} : ${cmq(za)} = ${fmt(r1)}, ${cmq(zbb)} : ${cmq(zb)} = ${fmt(r2)} – ${parallel ? "gleich, also parallel" : "verschieden, also nicht parallel"}.`,
      [W("Verhältnisse", "Lange Strecke durch kurze Strecke auf jedem Strahl:", [`Z${P1} : ZA = ${cmq(zaa)} : ${cmq(za)} = ${fmt(r1)}`, `Z${P2} : ZB = ${cmq(zbb)} : ${cmq(zb)} = ${fmt(r2)}`]),
        W("Umkehrung", parallel ? "Gleiche Verhältnisse auf beiden Strahlen → AB ∥ A′B′." : "Verschiedene Verhältnisse → AB und A′B′ sind nicht parallel.")]),
        hintRetry: `Rechne zuerst ${fmt(zaa)} : ${fmt(za)}. Vergleiche das Ergebnis mit ${fmt(zbb)} : ${fmt(zb)}.` }],
    };
  }
  // Stufe 3: Reicht die Angabe? (Umkehrung gilt nur für Abschnitte auf den Strahlen)
  const variant = pick(rng, ["strahl", "teil", "par", "par", "ungleich"]);
  const r2t = (v: number) => (nice(v, 2) ? `= ${fmt(v)}` : `≈ ${fmt(Math.round(v * 100) / 100)}`);
  // Öffnungswinkel aus AB (Kosinussatz); bei „par“ muss der Kreis um A′ mit Radius A′B′ den zweiten Strahl zweimal treffen
  const { za, zaa, zb, zbb, ab } = retry(() => ({ ...ssLengths(rng, "V"), ab: randInt(rng, 2, 8) }), (v) => {
    const c = (v.za * v.za + v.zb * v.zb - v.ab * v.ab) / (2 * v.za * v.zb);
    if (!(Math.abs(c) < 1) || !nice((v.ab * v.zaa) / v.za, 1)) return false;
    const sp = degOf(Math.acos(c));
    if (sp < 25 || sp > 65) return false;
    const other = 2 * v.zaa * c - v.zbb; // zweiter Schnittpunkt auf Strahl 2
    return variant !== "par" || (v.ab < v.za && other > 1);
  }, 6000);
  const sp = degOf(Math.acos((za * za + zb * zb - ab * ab) / (2 * za * zb)));
  const aabb = (ab * zaa) / za;
  let given: string, ans: number, why: string, z2 = zbb;
  if (variant === "strahl") { given = `ZA = ${u(za, "cm")}, Z${P1} = ${u(zaa, "cm")}, ZB = ${u(zb, "cm")}, Z${P2} = ${u(zbb, "cm")}`; ans = 0; why = `Z${P1} : ZA = Z${P2} : ZB ${r2t(zaa / za)} – nach der Umkehrung des Strahlensatzes sind die Geraden parallel.`; }
  else if (variant === "teil") { given = `ZA = ${u(za, "cm")}, A${P1} = ${u(zaa - za, "cm")}, ZB = ${u(zb, "cm")}, B${P2} = ${u(zbb - zb, "cm")}`; ans = 0; why = `A${P1} : ZA = B${P2} : ZB ${r2t((zaa - za) / za)} – auch mit den Abschnitten auf den Strahlen gilt die Umkehrung.`; }
  else if (variant === "par") { given = `ZA = ${u(za, "cm")}, Z${P1} = ${u(zaa, "cm")}, AB = ${u(ab, "cm")}, ${P1}${P2} = ${u(aabb, "cm")}`; ans = 2; why = `Zwar gilt ${P1}${P2} : AB = Z${P1} : ZA, aber das reicht nicht: Eine Strecke der Länge ${u(aabb, "cm")} von ${P1} aus trifft den zweiten Strahl an zwei Stellen – nur eine davon ergibt eine Parallele.`; }
  else { z2 = zbb + pick(rng, [-2.5, -2, 2, 2.5]); given = `ZA = ${u(za, "cm")}, Z${P1} = ${u(zaa, "cm")}, ZB = ${u(zb, "cm")}, Z${P2} = ${u(z2, "cm")}`; ans = 1; why = `Z${P1} : ZA ${r2t(zaa / za)}, aber Z${P2} : ZB ${r2t(z2 / zb)} – verschieden, also nicht parallel.`; }
  const zbbAb = variant === "ungleich" ? z2 : zbb;
  const fig = ssFig(rng, "V", za, zaa, zb, zbbAb, [], { marks: false, par: "ink", spread: sp });
  const opts = [`Ja, AB und ${P1}${P2} sind parallel.`, "Nein, sie sind nicht parallel.", "Das lässt sich mit diesen Angaben nicht entscheiden."];
  const wrong: Record<number, string> = {
    0: variant === "par" ? "Die Umkehrung gilt nur für die Abschnitte auf den Strahlen, nicht für die Parallelenabschnitte." : "Berechne beide Verhältnisse auf den Strahlen und vergleiche genau.",
    1: variant === "par" ? "Die Angaben widersprechen einer Parallele nicht – sie beweisen sie aber auch nicht." : "Rechne die Verhältnisse auf beiden Strahlen aus: Sie sind gleich.",
    2: "Hier reichen die Angaben: Es sind Abschnitte auf beiden Strahlen gegeben.",
  };
  const node: Choice = { t: "choice", options: opts, answer: [ans], mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: wrong[i] })) };
  return {
    steps: [st(`Folgt aus den Angaben, dass AB und ${P1}${P2} parallel sind? (Skizze nicht maßstäblich)`, [fig, tx(given), node],
      variant === "par" ? "Die Umkehrung des Strahlensatzes: Welche Strecken müssen im gleichen Verhältnis stehen? Die Skizze zeigt eine von zwei möglichen Lagen." : "Die Umkehrung des Strahlensatzes: Welche Strecken müssen im gleichen Verhältnis stehen?", why,
      [W("Umkehrung", "Parallel folgt, wenn die Abschnitte auf den beiden Strahlen im gleichen Verhältnis stehen. Gleiche Verhältnisse mit Parallelenabschnitten reichen nicht."), W("Hier", why)])],
  };
}

// aehnlich-hoehe-messen ----------------------------------------------------------------------

const HOCH: { id: string; name: string; art: string; gen: string; H: [number, number] }[] = [
  { id: "baum", name: "Baum", art: "der", gen: "des Baums", H: [8, 24] },
  { id: "fahnenmast", name: "Fahnenmast", art: "der", gen: "des Fahnenmasts", H: [6, 12] },
  { id: "kirchturm", name: "Kirchturm", art: "der", gen: "des Kirchturms", H: [30, 60] },
  { id: "laterne", name: "Straßenlaterne", art: "die", gen: "der Straßenlaterne", H: [4, 8] },
  { id: "leuchtturm", name: "Leuchtturm", art: "der", gen: "des Leuchtturms", H: [20, 40] },
  { id: "kletterturm", name: "Kletterturm", art: "der", gen: "des Kletterturms", H: [8, 15] },
  { id: "sprungturm", name: "Sprungturm im Freibad", art: "der", gen: "des Sprungturms im Freibad", H: [5, 10] },
  { id: "pappel", name: "Pappel", art: "die", gen: "der Pappel", H: [15, 30] },
];
const KIDS = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Aylin", "Noah", "Greta", "Yusuf"];

const mq = (v: number) => u(v, "m");

function hoeheMessen(level: Level, rng: Rng): Draft {
  const lbl = (p: Pt, q: Pt, away: Pt, t: string): FigureItem => {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; const dx = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1;
    let nx = -dy / l, ny = dx / l; if ((away[0] - mx) * nx + (away[1] - my) * ny > 0) { nx = -nx; ny = -ny; }
    return { k: "text", at: rp([mx + nx * (0.6 + Math.abs(nx) * t.length * 0.12), my + ny * 0.6]), text: t };
  };
  if (level === 1) {
    const o = pick(rng, HOCH);
    const ref = pick(rng, [{ t: "Ein 1 m langer Stab", s: 1 }, { t: "Ein 1,5 m langer Stab", s: 1.5 }, { t: "Ein 2 m langer Stab", s: 2 }, { t: `${pick(rng, KIDS)} (1,60 m groß)`, s: 1.6 }, { t: `${pick(rng, KIDS)} (1,50 m groß)`, s: 1.5 }]);
    const { H, r } = retry(() => ({ H: randInt(rng, o.H[0], o.H[1]), r: pick(rng, [0.5, 0.75, 0.8, 1.25, 1.5, 2, 2.5, 0.6, 1.2]) }), (v) => nice(v.H * v.r, 1) && nice(ref.s * v.r, 2));
    const T = H * r, t = ref.s * r;
    // Skizze: zwei ähnliche Schattendreiecke (nicht maßstäblich)
    const hs = 2.6, ho = 6.5, ws = Math.min(5, hs * r), wo = ws * (ho / hs);
    const S0: Pt = [0, 0], S1: Pt = [0, -hs], S2: Pt = [ws, 0];
    const ox = ws + 3, O0: Pt = [ox, 0], O1: Pt = [ox, -ho], O2: Pt = [ox + wo, 0];
    const items: FigureItem[] = [
      { k: "segment", from: [-0.5, 0], to: [ox + wo + 0.8, 0], color: "muted" },
      { k: "segment", from: S0, to: S1 }, { k: "segment", from: S1, to: S2, dashed: true, color: "coral" }, { k: "right-angle", at: S0, a: S1, b: S2 },
      { k: "segment", from: O0, to: O1 }, { k: "segment", from: O1, to: O2, dashed: true, color: "coral" }, { k: "right-angle", at: O0, a: O1, b: O2 },
      lbl(S0, S1, S2, u(ref.s, "m")), lbl(S0, S2, S1, u(t, "m")), lbl(O0, O1, O2, "x"), lbl(O0, O2, O1, u(T, "m")),
    ];
    return {
      context: `schatten: ${o.id}`,
      intro: [tx(`${ref.t} wirft einen ${u(t, "m")} langen Schatten. Zur selben Zeit wirft ${o.art} ${o.name} einen ${u(T, "m")} langen Schatten.`)],
      steps: [{ ...st(`Berechne die Höhe x ${o.gen} (Skizze nicht maßstäblich).`, [fit(items, { margin: 1 }), tx("x = ", ng(H, { unit: "m", mistakes: [mk((T * t) / ref.s, "Du hast einen Bruch umgedreht: Höhe zu Schatten muss bei beiden Dreiecken gleich sein."), mk(T - t + ref.s, "Beim Schatten wird nicht addiert, sondern mit dem gleichen Faktor multipliziert."), mk(T * ref.s, "Du hast nur multipliziert. Teile noch durch die kurze Schattenlänge.")] }))],
        `Höhe zu Schattenlänge ist bei beiden gleich: ${mq(ref.s)} zu ${mq(t)}. Setze die Schattenlänge ${mq(T)} ins gleiche Verhältnis.`,
        `x : ${mq(T)} = ${mq(ref.s)} : ${mq(t)}, x = ${u(H, "m")}`,
        [W("Ähnliche Dreiecke", "Beide Dreiecke haben einen rechten Winkel und denselben Sonnenwinkel – sie sind ähnlich."),
          W("Verhältnis", `x : ${mq(T)} = ${mq(ref.s)} : ${mq(t)}`, [`x = ${mq(T)} · ${mq(ref.s)} : ${mq(t)} = ${u(H, "m")}`])]),
        hintRetry: t === 1
          ? `Der Stab ist ${mq(ref.s)} hoch und wirft ${mq(t)} Schatten, er ist also doppelt so hoch wie sein Schatten. Beim Objekt gilt dasselbe Verhältnis.`
          : `Multipliziere den Schatten ${mq(T)} mit der Stablänge ${mq(ref.s)}: ${u(T * ref.s, "m²")}. Teile dann durch ${mq(t)}.` }],
    };
  }
  if (level === 2) {
    const o = pick(rng, HOCH.filter((h) => h.H[1] <= 30));
    const name = pick(rng, KIDS);
    const v = retry(() => {
      const a = pick(rng, [1.5, 1.6]), s = pick(rng, [2, 2.5, 3]), e = pick(rng, [1, 1.5, 2, 2.5]);
      const d = e * randInt(rng, 5, 20);
      return { a, s, e, d, H: a + ((s - a) * d) / e };
    }, (x) => nice(x.H, 2) && x.H >= o.H[0] && x.H <= o.H[1] + 5 && x.d <= 45);
    const { a, s, e, d, H } = v;
    // Skizze: Auge E, Stab, Objekt (nicht maßstäblich)
    const gx = 13 / d, hy = 7 / H;
    const E0: Pt = [0, 0], E: Pt = [0, -Math.max(1.4, a * hy)], S0: Pt = [Math.max(2.5, e * gx), 0], S1: Pt = [S0[0], E[1] - Math.max(0.9, (s - a) * hy)];
    const O0: Pt = [13, 0];
    const slope = (S1[1] - E[1]) / (S1[0] - E[0]);
    const O1: Pt = [13, E[1] + slope * 13];
    const items: FigureItem[] = [
      { k: "segment", from: [-0.5, 0], to: [14, 0], color: "muted" },
      { k: "segment", from: E0, to: E }, { k: "point", at: E },
      { k: "segment", from: S0, to: S1 }, { k: "segment", from: O0, to: O1 },
      { k: "segment", from: E, to: O1, dashed: true, color: "coral" }, { k: "segment", from: E, to: [13, E[1]], dashed: true, color: "muted" },
      lbl(E0, E, S0, u(a, "m")), lbl(S0, S1, E, u(s, "m")), lbl(O0, O1, S0, "x"),
      { k: "text", at: rp([S0[0] / 2, 0.8]), text: u(e, "m") }, { k: "text", at: rp([6.5, 1.8]), text: u(d, "m") },
      { k: "segment", from: [0, 1.2], to: [13, 1.2], color: "muted" },
    ];
    return {
      context: `peilen: ${o.id}`,
      intro: [tx(`${name} peilt über die Spitze eines ${u(s, "m")} hohen Stabs zur Spitze ${o.gen}. Die Augen sind ${u(a, "m")} über dem Boden, der Stab steht ${u(e, "m")} von den Augen entfernt, ${o.art} ${o.name} ${u(d, "m")}.`)],
      steps: [{ ...st("Berechne die Höhe x (Skizze nicht maßstäblich).", [fit(items, { margin: 1 }), tx("x = ", ng(H, { unit: "m", mistakes: [
        mk(((s - a) * d) / e, `Das ist nur das Stück über Augenhöhe. Addiere noch die Augenhöhe ${u(a, "m")}.`),
        mk((s * d) / e, "Das Dreieck beginnt in Augenhöhe, nicht am Boden: Rechne mit dem Stabstück über Augenhöhe."),
        mk(a + ((s - a) * (d - e)) / e, `Die ${u(d, "m")} werden von den Augen aus gemessen, nicht vom Stab aus.`),
      ] }))],
      `Der Stab ist ${mq(s)} hoch, die Augen sind ${mq(a)} über dem Boden. Wie hoch ragt der Stab darüber?`,
      `(${mq(s)} − ${mq(a)}) · ${mq(d)} : ${mq(e)} + ${mq(a)} = ${u(H, "m")}`,
      [W("Über Augenhöhe", `Der Stab ragt ${mq(s)} − ${mq(a)} = ${u(s - a, "m")} über die Augenhöhe.`),
        W("Strahlensatz", `y : ${mq(d)} = ${mq(s - a)} : ${mq(e)}`, [`y = ${mq(s - a)} · ${mq(d)} : ${mq(e)} = ${u(((s - a) * d) / e, "m")}`]),
        W("Augenhöhe dazu", `x = ${mq(((s - a) * d) / e)} + ${mq(a)} = ${u(H, "m")}`)]),
        hintRetry: `Über der Augenhöhe ist der Stab ${mq(s)} − ${mq(a)} = ${u(s - a, "m")} hoch. Dieses Stück wächst im Verhältnis ${fmt(d)} : ${fmt(e)}.` }],
    };
  }
  const place = pick(rng, [
    { id: "fluss", t: "Um die Breite eines Flusses zu bestimmen,", obj: "einen Baum am anderen Ufer" },
    { id: "kanal", t: "Um die Breite eines Kanals zu bestimmen,", obj: "einen Pfahl am anderen Ufer" },
    { id: "baggersee", t: "Um die Breite eines Baggersees zu bestimmen,", obj: "eine Boje am anderen Ufer" },
    { id: "hafen", t: "Um die Breite eines Hafenbeckens zu bestimmen,", obj: "einen Poller auf der anderen Seite" },
    { id: "teich", t: "Um die Breite eines Teichs im Stadtpark zu bestimmen,", obj: "eine Laterne am anderen Ufer" },
    { id: "graben", t: "Um die Breite eines Wassergrabens an einer Burg zu bestimmen,", obj: "einen Stein an der Mauer" },
  ]);
  const lab = (at: Pt, text: string): FigureItem => ({ k: "text", at: rp(at), text });
  if (rng() < 0.5) {
    // Variante X: Scheitelwinkel bei B (ABT ~ CBD). Skizze mit festen Proportionen (nicht maßstäblich)
    const v = retry(() => {
      const w = randInt(rng, 12, 60), q = pick(rng, [4, 5, 6, 8, 10]), p = randInt(rng, 16, 50);
      return { w, q, p, r: (w * q) / p };
    }, (x) => nice(x.r, 1) && x.r >= 2 && x.r <= 20 && x.p !== x.w);
    const { w, p, q, r } = v;
    const Hh = 6, T: Pt = [0, -Hh], A: Pt = [0, 0], B: Pt = [8, 0], C: Pt = [12.5, 0], D: Pt = [12.5, Hh * (4.5 / 8)];
    const items: FigureItem[] = [
      { k: "segment", from: [-1.5, 0], to: [C[0] + 1.5, 0], color: "accent" }, { k: "segment", from: [-1.5, -Hh], to: [C[0] + 1.5, -Hh], color: "accent" },
      { k: "segment", from: A, to: T, dashed: true }, { k: "segment", from: A, to: C }, { k: "segment", from: C, to: D }, { k: "segment", from: T, to: D, dashed: true, color: "coral" },
      { k: "right-angle", at: A, a: T, b: B }, { k: "right-angle", at: C, a: B, b: D },
      { k: "point", at: T }, { k: "point", at: A }, { k: "point", at: B }, { k: "point", at: C }, { k: "point", at: D },
      lab([-0.8, -Hh - 0.7], "T"), lab([-0.8, 0.7], "A"), lab([B[0] - 0.3, 0.9], "B"), lab([C[0] + 0.8, -0.6], "C"), lab([D[0] + 0.8, D[1] + 0.3], "D"),
      lab([-1.2, -Hh / 2], "x"), lab([B[0] / 2, 0.9], u(p, "m")), lab([(B[0] + C[0]) / 2, -0.8], u(q, "m")), lab([C[0] + 1.6, D[1] / 2], u(r, "m")),
    ];
    return {
      context: `breite: ${place.id}`,
      intro: [tx(`${place.t} peilt eine Gruppe ${place.obj} (T) an. Am Ufer steht ein senkrechter Stab CD. Die Gruppe sucht die Stelle B, in der die Stabspitze D, der Punkt B und T auf einer Geraden liegen. Sie misst AB = ${u(p, "m")}, BC = ${u(q, "m")} und die Stabhöhe CD = ${u(r, "m")}.`)],
      steps: [{ ...st("Berechne die Breite x (Skizze nicht maßstäblich).", [fit(items, { margin: 1 }), tx("x = ", ng(w, { unit: "m", mistakes: [
        mk(Math.round(((p * q) / r) * 100) / 100, "Du hast einen Bruch umgedreht. x gehört zu CD, AB gehört zu BC."),
        mk((q * r) / p, "Ordne richtig zu: Im Dreieck ABT entspricht AB der Strecke BC im Dreieck CBD."),
        mk(p + r - q, "Hier wird nicht addiert: Die Dreiecke ABT und CBD sind ähnlich."),
      ] }))],
      "Die Dreiecke ABT und CBD haben rechte Winkel bei A und C und gleich große Scheitelwinkel bei B.",
      `x : ${mq(r)} = ${mq(p)} : ${mq(q)}, x = ${u(w, "m")}`,
      [W("Zuordnen", "Der rechte Winkel liegt in △ABT bei A, in △CBD bei C; der Scheitelwinkel bei B gehört zu beiden. Also entspricht AB der Strecke CB und AT der Strecke CD."),
        W("Ähnliche Dreiecke", "ABT und CBD: rechter Winkel bei A bzw. C, Scheitelwinkel bei B – ähnlich (WW)."),
        W("Verhältnis", `x : ${mq(r)} = ${mq(p)} : ${mq(q)}`, [`x = ${mq(r)} · ${mq(p)} : ${mq(q)} = ${u(w, "m")}`])]),
        hintRetry: `AB = ${mq(p)} gehört zu BC = ${mq(q)}. Teile ${fmt(p)} : ${fmt(q)} = ${fmt(p / q)} und wende das auf CD = ${mq(r)} an.` }],
    };
  }
  // Variante V: Zentrum T, Parallelen AB (am Ufer) und PQ (weiter vom Ufer weg); TAB ~ TPQ
  const v = retry(() => {
    const w = randInt(rng, 12, 60), p = randInt(rng, 3, 12), a = randInt(rng, 5, 20);
    return { w, p, a, sv: (a * (w + p)) / w };
  }, (x) => nice(x.sv, 1) && x.sv - x.a >= 1 && x.p !== x.a && x.p !== x.sv
    // typische Fehlerwerte gehen glatt auf (sonst greift der Hinweis nicht), Additionsfehler trifft nicht zufällig
    && nice((x.a * x.p) / x.sv, 1) && nice((x.sv * x.p) / x.a, 1) && Math.abs(x.sv - x.a + x.p - x.w) > 1e-9, 6000);
  const { w, p, a: aa, sv } = v;
  const Hh = 6, dp = 3, T: Pt = [0, -Hh], A: Pt = [0, 0], P: Pt = [0, dp], B: Pt = [5, 0], Q: Pt = [5 * (Hh + dp) / Hh, dp];
  const items: FigureItem[] = [
    { k: "segment", from: [-1.5, 0], to: [Q[0] + 2, 0], color: "accent" }, { k: "segment", from: [-1.5, -Hh], to: [Q[0] + 2, -Hh], color: "accent" },
    { k: "segment", from: T, to: P, dashed: true }, { k: "segment", from: A, to: B }, { k: "segment", from: P, to: Q }, { k: "segment", from: T, to: Q, dashed: true, color: "coral" },
    { k: "right-angle", at: A, a: T, b: B }, { k: "right-angle", at: P, a: A, b: Q },
    { k: "point", at: T }, { k: "point", at: A }, { k: "point", at: P }, { k: "point", at: B }, { k: "point", at: Q },
    lab([-0.8, -Hh - 0.7], "T"), lab([-0.8, -0.6], "A"), lab([-0.8, dp + 0.6], "P"), lab([B[0] + 0.7, -0.6], "B"), lab([Q[0] + 0.8, dp + 0.4], "Q"),
    lab([-1.2, -Hh / 2], "x"), lab([-1.6, dp / 2], u(p, "m")), lab([B[0] / 2, -0.8], u(aa, "m")), lab([Q[0] / 2, dp + 0.9], u(sv, "m")),
  ];
  return {
    context: `breite-v: ${place.id}`,
    intro: [tx(`${place.t} peilt eine Gruppe ${place.obj} (T) an. Die Gruppe misst AP = ${u(p, "m")}, AB = ${u(aa, "m")} und PQ = ${u(sv, "m")}; AB und PQ sind parallel, T, B und Q liegen auf einer Geraden.`)],
    steps: [{ ...st("Berechne die Breite x (Skizze nicht maßstäblich).", [fit(items, { margin: 1 }), tx("x = ", ng(w, { unit: "m", mistakes: [
      mk((aa * p) / sv, `Die Strecke von T bis P ist nicht ${fmt(p)} m, sondern x + ${fmt(p)} m.`),
      mk((sv * p) / aa, "Zwei Fehler: TP ist x + AP (nicht nur AP), und AB gehört zu x, PQ zu TP."),
      mk(w + p, `Das ist die Strecke TP. Gesucht ist nur x = TA – ziehe AP = ${fmt(p)} m ab.`),
      mk(sv - aa + p, "Hier wird nicht addiert: Die Dreiecke TAB und TPQ sind ähnlich."),
    ] }))],
    "Die Dreiecke TAB und TPQ sind ähnlich (Strahlensatz mit Zentrum T). Wie lang ist die Strecke TP?",
    `x : (x + ${fmt(p)}) = ${fmt(aa)} : ${fmt(sv)}, x = ${u(w, "m")}`,
    [W("Strahlensatz", `x : (x + ${mq(p)}) = ${mq(aa)} : ${mq(sv)}`),
      W("Umformen", `${mq(sv)} · x = ${mq(aa)} · (x + ${mq(p)})`, [`${mq(sv - aa)} · x = ${u(aa * p, "m²")}`, `x = ${u(aa * p, "m²")} : ${mq(sv - aa)} = ${u(w, "m")}`])]),
      hintRetry: `Die Strecke TP ist x + ${mq(p)} lang und entspricht PQ = ${mq(sv)}. Zu x gehört AB = ${mq(aa)}.` }],
  };
}

// strahlensatz-teilen -------------------------------------------------------------------------

/** Strecke PQ im Verhältnis m : n teilen – Konstruktionsschritte für die Bildkarten (Teilpunkte aus Zirkelschlägen berechnet) */
function teilDef(m: number, n: number, [P, Q, T]: string[]): Pick<ConstrContent, "steps" | "given"> {
  const N = m + n, step = Math.min(1.1, 5.4 / N);
  const ticks: ConstrElem[] = [];
  for (let j = 1; j <= N; j++) {
    const from = j === 1 ? "P" : `S${j - 1}`;
    // kurze Zirkelbögen (bei vielen Abschnitten sonst eine unruhige Schraffur); Nummern links vom Strahl, wo weder der Strahl
    // noch die spätere Parallele (Richtung links oben / rechts unten) verläuft
    ticks.push({ k: "circle", id: `c${j}`, center: from, r: step, arc: { from: 28, to: 48 } });
    ticks.push({ k: "pt", id: `S${j}`, cut: [`c${j}`, "h"], ...(j === 1 ? {} : { pick: "up" as const }), ...(N <= 6 || j === m || j === N ? { label: String(j), labelAt: "w" as const } : {}) });
  }
  return {
    given: [{ k: "pt", id: "P", at: [0, 0], label: P, labelAt: "sw" }, { k: "pt", id: "Q", at: [6, 0], label: Q, labelAt: "se" }, { k: "seg", id: "PQ", from: "P", to: "Q" }],
    steps: [
      { text: "Hilfsstrahl", add: [{ k: "ray", id: "h", from: "P", angle: 38, len: N * step + 0.6 }] },
      { text: `${N} gleich lange Abschnitte`, add: ticks },
      { text: `Verbindung ${N}–${Q}`, add: [{ k: "seg", id: "tq", from: `S${N}`, to: "Q" }] },
      { text: `Parallele durch ${m}`, add: [{ k: "line", id: "par", at: `S${m}`, parallelTo: "tq", dashed: true }] },
      { text: `Teilpunkt ${T}`, add: [{ k: "pt", id: "X", cut: ["par", "PQ"], label: T, labelAt: "ne" }] },
    ],
  };
}

function teilen(level: Level, rng: Rng): Draft {
  const pairs2: [number, number][] = [[1, 2], [2, 1], [1, 3], [3, 1]];
  const pairs3: [number, number][] = [[3, 4], [4, 3], [2, 5], [5, 2], [2, 3], [3, 2], [1, 4], [4, 1], [1, 5], [3, 5]];
  if (level === 1) {
    const [mm, nn] = pick(rng, [...pairs2, ...pairs3, [2, 7], [5, 3], [4, 5], [5, 4], [1, 6], [3, 7], [7, 2]]);
    const [P, Q, T] = pick(rng, [["A", "B", "T"], ["P", "Q", "T"], ["C", "D", "M"], ["E", "F", "T"], ["A", "B", "S"], ["R", "S", "T"]]);
    const steps = [
      `Zeichne von ${P} aus einen Hilfsstrahl, der nicht auf ${P}${Q} liegt.`,
      `Trage auf dem Hilfsstrahl von ${P} aus ${mm + nn} gleich lange Abschnitte ab.`,
      `Verbinde den ${mm + nn}. Teilpunkt mit ${Q}.`,
      `Zeichne durch den ${mm}. Teilpunkt die Parallele zu dieser Verbindungsstrecke.`,
      `Die Parallele schneidet ${P}${Q} im Punkt ${T} mit ${P}${T} : ${T}${Q} = ${mm} : ${nn}.`,
    ];
    const node = sortWithHint(rng, steps, [], "Erst Hilfsstrahl, dann Teilpunkte, dann die Verbindung zum Endpunkt, dann die Parallele – der Teilpunkt auf der Strecke ist das Ergebnis.");
    // Bildkarten: jede Karte zeigt nur ihren Schritt, nie die fertige Konstruktion (Fingerabdruck wie die Textfassung)
    const order = node.items.map((it) => steps.indexOf(it));
    // kurze Bildunterschriften (eine Zeile, gleich hohe Karten)
    const names = ["Hilfsstrahl", `${mm + nn} Abschnitte`, `Verbindung ${mm + nn}–${Q}`, "Parallele", `Teilpunkt ${T}`];
    const cards = constrCards(teilDef(mm, nn, [P, Q, T]), order);
    return {
      steps: [{ ...st(`Die Strecke ${P}${Q} soll im Verhältnis ${mm} : ${nn} geteilt werden. Bring die Schritte der Konstruktion in die richtige Reihenfolge.`, [keyLike({ ...node, items: order.map((i) => names[i]), cards }, node)],
        `Zeichne von ${P} aus einen Hilfsstrahl und trage ${mm + nn} gleich lange Abschnitte ab. Welchen Teilpunkt verbindest du mit ${Q}?`, steps.join(" → "),
        steps.map((x, i) => W(`Schritt ${i + 1}`, x))),
        hintRetry: `Von ${P} aus sind ${mm + nn} gleich lange Abschnitte abgetragen. Verbinde den letzten Teilpunkt mit ${Q}; wo muss die Parallele starten?` }],
    };
  }
  const [mm, nn] = pick(rng, level === 2 ? [...pairs2, [1, 4], [4, 1], [2, 3], [3, 2]] as [number, number][] : pairs3);
  const N = mm + nn;
  // Kästchenpapier: Hilfsstrahl mit N Teilpunkten und Verbindung zum Punkt B sind gezeichnet, die Parallele denkt sich das Kind.
  // T liegt auf einem Gitterpunkt (die Punkte rasten auf Gitterpunkte). Ein Konstruktionsbaukasten mit „Parallele“ fehlt noch.
  // Hilfsstrahl w = (w0, sgn · w1): Winkel zu AB zwischen 20° und 110° (nie auf AB, nicht „rückwärts“)
  const angleBetween = (p: Pt, q: Pt) => (Math.acos((p[0] * q[0] + p[1] * q[1]) / (Math.hypot(p[0], p[1]) * Math.hypot(q[0], q[1]))) * 180) / Math.PI;
  const { v, w, sgn } = retry(() => ({ v: pick(rng, [[2, 0], [1, 1], [2, 1], [1, -1], [2, -1], [1, 0], [3, 0], [3, 1]] as Pt[]), w: pick(rng, [[1, 2], [0, 2], [1, 1], [-1, 2], [2, 2], [1, 3], [0, 1], [-1, 1]] as Pt[]), sgn: rng() < 0.5 ? 1 : -1 }),
    (x) => {
      const ang = angleBetween(x.v, [x.w[0], x.sgn * x.w[1]]);
      return ang >= 20 && ang <= 110 && N * Math.abs(x.v[0]) >= 5 && N * Math.abs(x.v[0]) <= 16 && N * Math.abs(x.w[0]) <= 10 && N * (Math.abs(x.v[1]) + Math.abs(x.w[1])) <= 16;
    });
  const A: Pt = [0, 0], B: Pt = [N * v[0], N * v[1]];
  const marks = Array.from({ length: N }, (_, j) => [(j + 1) * w[0], sgn * (j + 1) * w[1]] as Pt);
  const f = (p: Pt): Pt => [p[0], -p[1]];
  const dAB: Pt = [B[0] - A[0], -(B[1] - A[1])], lAB = Math.hypot(dAB[0], dAB[1]);
  const items: FigureItem[] = [
    { k: "segment", from: f(A), to: f(B) },
    { k: "segment", from: f(A), to: f([marks[N - 1][0] + w[0] * 0.6, marks[N - 1][1] + sgn * w[1] * 0.6]), color: "muted" },
    { k: "segment", from: f(marks[N - 1]), to: f(B), color: "accent" },
    ...marks.map((p) => ({ k: "point" as const, at: f(p) })),
    { k: "point", at: f(A) }, { k: "point", at: f(B) },
    { k: "text", at: rp([f(A)[0] - (dAB[0] / lAB) * 0.8, f(A)[1] - (dAB[1] / lAB) * 0.8]), text: "A" },
    { k: "text", at: rp([f(B)[0] + (dAB[0] / lAB) * 0.8, f(B)[1] + (dAB[1] / lAB) * 0.8]), text: "B" },
  ];
  const fig = fit(items, { margin: 1, grid: true });
  const first = fig.items[0] as { from: Pt };
  const dx = first.from[0] - f(A)[0], dy = first.from[1] - f(A)[1];
  const at = (p: Pt): Pt => [f(p)[0] + dx, f(p)[1] + dy];
  const teile = (x: number) => (x === 1 ? "1 Teil" : `${x} Teile`);
  const mis: { at: Pt; message: string }[] = [];
  if (mm !== nn) mis.push({ at: at([nn * v[0], nn * v[1]]), message: `Du hast von B aus gezählt. AT : TB = ${mm} : ${nn} heißt: ${teile(mm)} von A bis T.` });
  for (const j of [mm - 1, mm + 1]) if (j >= 1 && j < N && j !== nn) mis.push({ at: at([j * v[0], j * v[1]]), message: `Du hast den ${j}. statt des ${mm}. Teilpunkts getroffen: Dann wäre AT : TB = ${j} : ${N - j}.` });
  fig.place = [{ gap: "gridpoint", label: "T", answer: at([mm * v[0], mm * v[1]]), ...(mis.length ? { mistakes: mis } : {}) }];
  return {
    steps: [{ ...st(`Auf dem Hilfsstrahl sind ${N} gleich lange Abschnitte abgetragen. Setze T auf AB so, dass AT : TB = ${mm} : ${nn}.`, [fig],
      `Denk dir durch den ${["", "ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten", "siebten"][mm]} Teilpunkt die Parallele zur grünen Strecke. Wo trifft sie AB?`,
      `T ist der Schnittpunkt von AB mit der Parallelen durch den ${mm}. Teilpunkt.`,
      [W("Parallele", `Durch den ${mm}. Teilpunkt verläuft die Parallele zur grünen Verbindung vom ${N}. Teilpunkt nach B.`), W("Teilpunkt", `Sie trifft AB so, dass AT : TB = ${mm} : ${nn} (Strahlensatz): ${teile(mm)} von A aus, ${teile(nn)} bis B.`)]),
      hintRetry: `AT : TB = ${mm} : ${nn} ergibt zusammen ${mm + nn} gleiche Abschnitte. Von A aus liegt T nach ${mm} davon.` }],
  };
}

// ===========================================================================

/** Block, dessen Figuren keine überdeckten Beschriftungen haben (sonst neu würfeln) */
const blk = (id: string, gen: (level: Level, rng: Rng) => Draft): BlockDef => block(id, (level, rng) => {
  let d = gen(level, rng);
  for (let i = 0; i < 80 && figuresOf(d).some(figureCrowded); i++) d = gen(level, rng);
  return d;
});

export const k9AehnlichkeitBlocks: BlockDef[] = texFixBlocks([
  blk("aehnlich-erkennen", aehnlichErkennen),
  blk("aehnlich-faktor", aehnlichFaktor),
  blk("aehnlich-seiten-berechnen", aehnlichSeiten),
  blk("aehnlich-gitter-zeichnen", gitterZeichnen),
  blk("aehnlich-flaeche", aehnlichFlaeche),
  blk("aehnlich-aussagen", aehnlichAussagen),
  blk("streckung-bildpunkt", streckBildpunkt),
  blk("streckung-figur", streckFigur),
  blk("streckung-zentrum-faktor", streckZentrumFaktor),
  blk("streckung-koordinaten", streckKoordinaten),
  blk("streckung-eigenschaften", streckEigenschaften),
  blk("aehnlichkeitssatz-ww", wwSatz),
  blk("aehnlichkeitssatz-sss", sssSatz),
  blk("aehnlichkeitssatz-waehlen", waehlenSatz),
  blk("aehnlichkeitssatz-seiten-zuordnen", seitenZuordnen),
  blk("aehnlichkeitssatz-teildreiecke", teildreiecke),
  blk("aehnlichkeitssatz-begruenden", begruenden),
  blk("strahlensatz-figur-erkennen", figurErkennen),
  blk("strahlensatz-gleichung-waehlen", gleichungWaehlen),
  blk("strahlensatz-strahlen", strahlenBerechnen),
  blk("strahlensatz-parallelen", parallelenBerechnen),
  blk("strahlensatz-umkehrung", umkehrung),
  blk("aehnlich-hoehe-messen", hoeheMessen),
  blk("strahlensatz-teilen", teilen),
], { units: true });
