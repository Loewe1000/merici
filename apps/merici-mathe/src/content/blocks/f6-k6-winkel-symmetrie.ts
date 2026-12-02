// Klasse 6 · Kapitel 6 Winkel- und Symmetriebetrachtungen (6.1 Neben- und Scheitelwinkel · 6.2 Stufen- und
// Wechselwinkel · Streifzug Definition und Satz · 6.3 Winkelsumme im Dreieck · 6.4 Winkelsumme im Viereck ·
// 6.5 Symmetrische Dreiecke · 6.6 Symmetrische Vierecke). Siehe docs/AUFGABEN-LEITFADEN.md.
// Rechen-Skizzen sind leicht verzerrt und als „nicht maßstäblich“ gekennzeichnet – gerechnet wird, nicht gemessen.
// „Elemente in der Figur antippen“ gibt es noch nicht: Winkelpaare und Achsen werden über Zuordnen/Auswahl geübt.

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, MistakeDetail, Pt, Rng, WorkedLine } from "../types";
import { formatNumber } from "../check";
import {
  angGap, angleAt, arcMark, keepsType, multi, choiceOf, deg, dirOf, dist, figure, GREEK, intersect, jitter, matchNode, mid, mistake, mod360, NOT_TO_SCALE, num, pick,
  polar, poly, pt, txt, randInt, randStep, range, rightMark, sample, seg, shuffle, single, sortNode, step, text, triangleFromAngles,
  unit, type Draft,
} from "./util-f6-k3";
import { completeF6Blocks } from "./util-f6-explain";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";

// ---------------------------------------------------------------------------
// Figuren-Prüfung: dieselbe Regel wie der Selbsttest. Hat ein Entwurf Beschriftungs-Hinweise (Überdeckung, auf einer
// Linie …), wird er verworfen und weitergewürfelt – Aufgaben ohne Hinweise bleiben unverändert.

type FigNode = Extract<Content, { t: "figure" }>;

function figureIssues(d: Draft): number {
  let n = 0;
  const seen = new Set<object>();
  const walk = (value: unknown, card: number): void => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) { value.forEach((v) => walk(v, card)); return; }
    const node = value as { t?: string };
    if (node.t === "figure") { n += figureLint(node as FigNode, card || 560, !!card).length; return; }
    for (const [key, child] of Object.entries(node)) walk(child, key === "cards" ? 240 : key === "rightCards" ? 150 : card);
  };
  walk(d.intro, 0);
  d.steps.forEach((st) => walk(st.content, 0));
  return n;
}

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id,
  levels: [1, 2, 3],
  generate: (level, rng) => {
    let best: Draft | null = null, bestN = Infinity;
    for (let i = 0; i < 40; i++) {
      const d = generate(level, rng);
      const n = figureIssues(d);
      if (n === 0) return d;
      if (n < bestN) { best = d; bestN = n; }
    }
    return best!;
  },
});

// ---------------------------------------------------------------------------
// Gezielte Rückmeldungen für Auswahl, Zuordnung und Auswahl-Lücken (sie nennen nie die richtige Antwort)

/** Fehlerkarte mit gezielter Ursache (Warum/Regel/Weiter) – Fehlerkarten und Lösungswege zählen nicht zum Aufgabenschlüssel */
const card = (value: number, message: string, detail: MistakeDetail = {}): Mistake => ({ ...mistake(value, message), ...detail });

/** Auswahlkarte: msg(option) = Meldung, wenn genau diese falsche Option gewählt wurde; omit(option) = Meldung, wenn eine richtige fehlt */
function withCards(node: Content, msg: (option: string) => string | undefined, omit?: (option: string) => string | undefined): Content {
  if (node.t !== "choice") return node;
  const mistakes: { option: number; message: string; next?: string }[] = [];
  node.options.forEach((option, i) => {
    const omitted = node.answer.includes(i);
    const m = omitted ? (node.multiple ? omit?.(option) : undefined) : msg(option);
    // „So kommst du weiter“ bei einer vergessenen Option: bewusst neutral (der Tipp der Aufgabe könnte die Option bestätigen)
    if (m) mistakes.push({ option: i, message: m, ...(omitted ? { next: "Lies jede Antwort, die du nicht angekreuzt hast, noch einmal genau." } : {}) });
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Zuordnung: msg(links, gewählt rechts, richtig rechts) = Meldung für die falsche Paarung */
function withPairCards(node: Content, msg: (left: string, chosen: string, correct: string) => string | undefined): Content {
  if (node.t !== "match") return node;
  const mistakes: { left: number; right: number; message: string }[] = [];
  node.left.forEach((left, l) => node.right.forEach((right, r) => {
    if (node.answer[l] === r) return;
    const m = msg(left, right, node.right[node.answer[l]]);
    if (m) mistakes.push({ left: l, right: r, message: m });
  }));
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Auswahl-Lücke mit gemischten Optionen (die richtige steht nicht immer an derselben Stelle); cards(option) = Meldung zur falschen Option */
function selS(rng: Rng, correct: string, wrong: string[], cards: (option: string) => string | undefined): Inline {
  const options = shuffle(rng, [correct, ...wrong.filter((w) => w !== correct)]);
  const answer = options.indexOf(correct);
  const msgs: Record<number, string> = {};
  options.forEach((o, i) => { const m = i === answer ? undefined : cards(o); if (m) msgs[i] = m; });
  return selM(options, answer, msgs);
}

/** Auswahl-Lücke mit gezielten Meldungen je falscher Option (Index → Meldung) */
function selM(options: string[], answer: number, msgs: Record<number, string>, row?: number): Inline {
  const mistakes = options.flatMap((_, option) => (option !== answer && msgs[option] ? [{ option, message: msgs[option], ...(row === undefined ? {} : { row }) }] : []));
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}
const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Aylin", "Milan"];
const SUB1 = ["α₁", "β₁", "γ₁", "δ₁"];
const SUB2 = ["α₂", "β₂", "γ₂", "δ₂"];
const SIX = ["α", "β", "γ", "δ", "ε", "φ"];
const NEBEN_180 = "Nebenwinkel ergänzen sich zu 180°.";
const SCHEITEL_EQ = "Scheitelwinkel sind gleich groß.";
const TRI_180 = "Im Dreieck ergeben die Winkel zusammen 180°, nicht 360°.";
const QUAD_360 = "Im Viereck ergeben die Winkel zusammen 360°.";

// ===========================================================================
// Figuren-Helfer
// ===========================================================================

type ArcColor = "accent" | "coral" | "muted" | undefined;

/** Winkelbögen rund um einen Scheitel; benachbarte Bögen mit verschiedenem Radius, damit sie nicht zu einem Kreis verschmelzen */
function arcsAround(V: Pt, dirs: number[], labels: (string | null)[], colors: ArcColor[] = []): FigureItem[] {
  const n = dirs.length;
  const items: FigureItem[] = [];
  labels.forEach((label, i) => {
    if (label === null) return;
    items.push(arcMark(V, polar(V, 3, dirs[i]), polar(V, 3, dirs[(i + 1) % n]), label, { color: colors[i] ?? (i % 2 ? "muted" : undefined), r: i % 2 ? 1.6 : 1.05 }));
  });
  return items;
}

/** Geradenkreuzung bei S: Richtungen d1 < d2 < d1 + 180; Positionen 0–3 gegen den Uhrzeigersinn ab d1 */
function crossingFig(S: Pt, d1: number, d2: number, len: number, labels: (string | null)[], colors: ArcColor[] = [], names?: [string, string]): FigureItem[] {
  const dirs = [d1, d2, d1 + 180, d2 + 180];
  return [
    seg(polar(S, len, d1 + 180), polar(S, len, d1), names ? { label: names[0] } : {}),
    seg(polar(S, len, d2 + 180), polar(S, len, d2), names ? { label: names[1] } : {}),
    ...arcsAround(S, dirs, labels, colors),
  ];
}

/** Winkelgrößen an einer Kreuzung (Position 0 = x) */
const crossSizes = (x: number) => [x, 180 - x, x, 180 - x];

/**
 * Zwei Parallelen g, h (Richtung dp) und eine Schneidende t (Richtung dp + x). S = g ∩ t, T = h ∩ t.
 * labelsS/labelsT je Position 0–3 (gegen den Uhrzeigersinn ab der Richtung von g).
 */
function parallelFig(dp: number, x: number, labelsS: (string | null)[], labelsT: (string | null)[], colorsS: ArcColor[] = [], colorsT: ArcColor[] = [], hDir?: number, names = false): FigureItem[] {
  const dt = dp + x;
  const S: Pt = [0, 0];
  const L = 6 / Math.max(0.45, Math.sin((x * Math.PI) / 180));
  const T = polar(S, L, dt);
  const dh = hDir ?? dp;
  const par = hDir === undefined ? { parallel: 1 as const } : {};
  const items: FigureItem[] = [
    seg(polar(S, 3.5, dp + 180), polar(S, 11, dp), { label: "g", ...par }),
    seg(polar(T, 3.5, dh + 180), polar(T, 11, dh), { label: "h", ...par }),
    seg(polar(S, 4.5, dt + 180), polar(T, 4.5, dt), { label: "t" }),
  ];
  items.push(...arcsAround(S, [dp, dp + x, dp + 180, dp + x + 180], labelsS, colorsS));
  items.push(...arcsAround(T, [dh, dt, dh + 180, dt + 180], labelsT, colorsT));
  if (names) items.push(pt(S, "S"), pt(T, "T"));
  return items;
}

/** Innenwinkel eines einfachen Vielecks (egal welcher Umlaufsinn) */
function interiorAngles(P: Pt[]): number[] {
  const n = P.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * -b[1] - b[0] * -a[1]; }
  const ccw = area > 0;
  return P.map((V, i) => {
    const prev = P[(i + n - 1) % n], next = P[(i + 1) % n];
    return ccw ? mod360(dirOf(V, prev) - dirOf(V, next)) : mod360(dirOf(V, next) - dirOf(V, prev));
  });
}

/** Bogen für den Innenwinkel an Ecke i */
function innerArc(P: Pt[], i: number, label?: string, color?: "accent" | "coral" | "muted"): FigureItem {
  const n = P.length;
  const inner = interiorAngles(P)[i];
  return arcMark(P[i], P[(i + 1) % n], P[(i + n - 1) % n], label, { reflex: inner > 180, color });
}

/**
 * Vieleck aus Innenwinkeln (alle < 180°, Summe (n − 2) · 180°): Ecke k bekommt angles[k].
 * Die ersten n − 2 Seiten sind zufällig, die letzten zwei schließen die Figur. null, wenn es so nicht geht.
 */
function polyFromAngles(rng: Rng, angles: number[]): Pt[] | null {
  const n = angles.length;
  for (let attempt = 0; attempt < 300; attempt++) {
    const h: number[] = [0];
    for (let k = 1; k < n; k++) h.push(h[k - 1] + 180 - angles[k]);
    const len = range(0, n - 3).map(() => randInt(rng, 2, 12));
    let sx = 0, sy = 0;
    len.forEach((l, i) => { const u = unit(h[i]); sx += l * u[0]; sy += l * u[1]; });
    const hit = intersect([sx, sy], unit(h[n - 2]), [0, 0], [-unit(h[n - 1])[0], -unit(h[n - 1])[1]]);
    if (!hit) continue;
    const lA = hit.s, lB = hit.t;
    const all0 = [...len, lA, lB];
    if (Math.min(...all0) < 0.25 * Math.max(...all0)) continue;
    const k = 10 / Math.max(...all0); // auf eine gut lesbare Größe bringen
    const all = all0.map((l) => l * k);
    const P: Pt[] = [[0, 0]];
    for (let i = 0; i < n - 1; i++) { const u = unit(h[i]); P.push([P[i][0] + all[i] * u[0], P[i][1] + all[i] * u[1]]); }
    const check = interiorAngles(P);
    if (check.some((v, i) => Math.abs(v - angles[i]) > 0.01)) continue;
    return P;
  }
  return null;
}

/** leicht verzerrte Winkel mit gleicher Summe, jede Winkelart bleibt erhalten */
function jitterAll(rng: Rng, angles: number[], keepExact: boolean[] = []): number[] | null {
  const total = angles.reduce((p, q) => p + q, 0);
  for (let attempt = 0; attempt < 60; attempt++) {
    const free = angles.map((_, i) => i).filter((i) => !keepExact[i] && angles[i] !== 90);
    if (free.length < 2) return angles;
    const out = [...angles];
    free.slice(0, -1).forEach((i) => { out[i] = angles[i] + (rng() < 0.5 ? -1 : 1) * randInt(rng, 3, 8); });
    const last = free[free.length - 1];
    out[last] = total - out.reduce((p, q, i) => (i === last ? p : p + q), 0);
    if (out.every((v, i) => keepsType(angles[i], v))) return out;
  }
  return null;
}

/** Dreieck-Skizze aus Winkeln (nicht maßstäblich: leicht verzerrt). labels je Ecke A, B, C */
function triSketch(rng: Rng, angles: [number, number, number], labels: (string | null)[], names = ["A", "B", "C"], exact = false, base = 9): { items: FigureItem[]; P: Pt[] } {
  const d = exact ? angles : jitterAll(rng, angles) ?? angles;
  const P = triangleFromAngles(d[0], d[1], base);
  const items: FigureItem[] = [poly(P)];
  P.forEach((V, i) => {
    if (labels[i] !== null) items.push(innerArc(P, i, labels[i] ?? undefined, labels[i]?.includes("°") ? "muted" : undefined));
    items.push(pt(V, names[i]));
  });
  return { items, P };
}

/** Viereck-Skizze aus vier Innenwinkeln (konvex, nicht maßstäblich) – ohne Ersatzfigur */
function quadSketch(rng: Rng, angles: number[], labels: (string | null)[], rights: boolean[] = [], exact = false): { items: FigureItem[]; P: Pt[] } {
  let P: Pt[] | null = null;
  for (let attempt = 0; attempt < 40 && !P; attempt++) {
    const d = exact ? angles : jitterAll(rng, angles, rights);
    if (d) P = polyFromAngles(rng, d);
  }
  if (!P) P = polyFromAngles(rng, angles);
  if (!P) throw new Error("Viereck nicht konstruierbar: " + angles.join(", "));
  const items: FigureItem[] = [poly(P)];
  const names = ["A", "B", "C", "D"];
  P.forEach((V, i) => {
    if (rights[i]) items.push(rightMark(V, P![(i + 1) % 4], P![(i + 3) % 4]));
    else if (labels[i] !== null) items.push(innerArc(P!, i, labels[i] ?? undefined, labels[i]?.includes("°") ? "muted" : undefined));
    items.push(pt(V, names[i]));
  });
  return { items, P };
}

/** lineare Beziehungen: Winkel = p·x + q; Beschreibung relativ zum Basiswinkel */
interface Rel { p: number; q: number }
const TIMES: Record<number, string> = { 2: "doppelt so groß wie", 3: "dreimal so groß wie", 4: "viermal so groß wie", 5: "fünfmal so groß wie", 8: "achtmal so groß wie", 9: "neunmal so groß wie" };
function relText(r: Rel, base: string): string {
  if (r.q === 0) return `${TIMES[r.p]} ${base}`;
  if (r.p === 1) return r.q > 0 ? `${r.q}° größer als ${base}` : `${-r.q}° kleiner als ${base}`;
  return `${r.q > 0 ? r.q + "° größer" : -r.q + "° kleiner"} als das ${r.p === 2 ? "Doppelte" : "Dreifache"} von ${base}`;
}
/** Lösungsweg in Teile-Sprache (ohne Gleichungsumformung): name = 1 Teil, alle Winkel zusammen = parts Teile plus extra Grad; Summe = total */
function teileWeg(name: string, parts: number, extra: number, total: number, x: number): string {
  const rest = total - extra;
  const lead = extra === 0 ? `Alle Winkel zusammen sind ${parts} Teile (${name} ist 1 Teil): ${parts} Teile = ${total}°.`
    : extra > 0 ? `Alle Winkel zusammen sind ${parts} Teile und ${extra}° extra (${name} ist 1 Teil). Ohne die ${extra}° bleiben ${total}° − ${extra}° = ${rest}° für ${parts} Teile.`
      : `Alle Winkel zusammen sind ${parts} Teile, von denen ${-extra}° fehlen (${name} ist 1 Teil). Legt man die ${-extra}° dazu, sind es ${total}° + ${-extra}° = ${rest}° für ${parts} Teile.`;
  return `${lead} 1 Teil = ${rest}° : ${parts} = ${x}°, also ${name} = ${x}°.`;
}

/** Erster Teilschritt einer Subtraktion total − v; nennt das Teilergebnis, aber nicht den Rest. */
function subRetry(total: number, v: number): string {
  if (v % 10 === 0) return `${total}° − ${v - 10}° = ${total - v + 10}°. Danach noch 10° abziehen.`;
  const tens = Math.floor(v / 10) * 10;
  return `${total}° − ${tens}° = ${total - tens}°. Danach noch ${v % 10}° abziehen.`;
}

/**
 * Erster Teilschritt einer Summe bekannter Winkel; nennt die Summe, aber nie den gesuchten Rest.
 * Ist die Summe selbst schon die gesuchte Zahl, wird stattdessen zuerst einer der Winkel abgezogen.
 */
function sumRetry(vals: number[], answer: number, total = 180): string {
  const s = vals.reduce((a, b) => a + b, 0);
  if (s === answer) return `${total}° − ${vals[0]}° = ${total - vals[0]}°. Ziehe danach die anderen Winkel ab.`;
  return `${vals.map((v) => `${v}°`).join(" + ")} = ${s}°. Ziehe die Summe von ${total}° ab.`;
}

// ===========================================================================
// 6.1 Nebenwinkel und Scheitelwinkel
// ===========================================================================

/** Kreuzung mit zufälliger Lage */
function randomCrossing(rng: Rng, minX = 35, maxX = 145) {
  const x = randInt(rng, minX, maxX);
  const d1 = randInt(rng, -30, 30);
  return { x, d1, d2: d1 + x };
}

// kreuzung-winkelpaare --------------------------------------------------------

type PairKind = "Nebenwinkel" | "Scheitelwinkel" | "keins";

/** Rückmeldung für eine falsche Zuordnung bei „Nebenwinkel / Scheitelwinkel / keins von beiden“ – erklärt nur die gewählte Bezeichnung */
const pairCard3 = (_left: string, chosen: string): string =>
  chosen === "Nebenwinkel" ? "Nebenwinkel liegen an derselben Kreuzung nebeneinander, und ihre äußeren Schenkel bilden eine Gerade. Trifft das hier zu?"
    : chosen === "Scheitelwinkel" ? "Scheitelwinkel gehören zur selben Kreuzung und liegen sich gegenüber. Trifft das hier zu?"
      : "Prüfe, ob die beiden Winkel zur selben Kreuzung gehören und ob sie nebeneinander (mit einer Geraden) oder gegenüber liegen.";

function kreuzungWinkelpaare(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const { d1, d2 } = randomCrossing(rng);
    const perm = shuffle(rng, ["α", "β", "γ", "δ"]);
    const kindOf = (i: number, j: number): PairKind => ((i - j + 4) % 4 === 2 ? "Scheitelwinkel" : "Nebenwinkel");
    if (level === 1) {
      const target = randInt(rng, 0, 3);
      const colors: ("accent" | undefined)[] = [0, 1, 2, 3].map((i) => (i === target ? "accent" : undefined));
      const items = crossingFig([0, 0], d1, d2, 6, perm, colors);
      const askScheitel = rng() < 0.5;
      const others = [0, 1, 2, 3].filter((i) => i !== target);
      const correct = others.filter((i) => (kindOf(i, target) === "Scheitelwinkel") === askScheitel).map((i) => perm[i]);
      const wrong = others.filter((i) => !correct.includes(perm[i])).map((i) => perm[i]);
      return {
        steps: [{ ...step(
          askScheitel ? `Welcher Winkel ist Scheitelwinkel zu ${perm[target]}?` : `Welche Winkel sind Nebenwinkel zu ${perm[target]}? Wähle beide aus.`,
          [figure(items, { margin: 2 }), withCards(choiceOf(rng, correct, wrong),
            (o) => (askScheitel ? `${o} liegt direkt neben ${perm[target]}. Scheitelwinkel liegen sich am Kreuzungspunkt gegenüber.` : `${o} liegt ${perm[target]} gegenüber. Nebenwinkel liegen direkt daneben.`),
            () => `Ein Winkel hat an der Kreuzung zwei Nebenwinkel – einer fehlt noch.`)],
          askScheitel ? `Welcher Winkel liegt ${perm[target]} am Kreuzungspunkt genau gegenüber?` : `Suche die beiden Winkel, die mit ${perm[target]} einen Schenkel teilen.`,
          `${askScheitel ? "Scheitelwinkel" : "Nebenwinkel"} zu ${perm[target]}: ${correct.join(" und ")}`,
        ), hintRetry: askScheitel
          ? `${perm[target]} hat am Kreuzungspunkt genau einen gegenüberliegenden Winkel. Gehe von ${perm[target]} zwei Winkel weiter.`
          : `Neben ${perm[target]} liegen zwei Winkel, auf jeder Seite einer. Zusammen mit ${perm[target]} bilden sie je eine Gerade.` }],
      };
    }
    const items = crossingFig([0, 0], d1, d2, 6, perm);
    const pairs: { left: string; right: string }[] = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const [a, b] = [perm[i], perm[j]].sort();
      pairs.push({ left: `${a} und ${b}`, right: kindOf(i, j) });
    }
    const shown = sample(rng, pairs, randInt(rng, 4, 6)).sort((p, q) => p.left.localeCompare(q.left));
    return {
      steps: [{ ...step(
        "Sind die beiden Winkel Nebenwinkel oder Scheitelwinkel? Ordne zu.",
        [figure(items, { margin: 2 }), withPairCards(matchNode(rng, shown), (_l, chosen) => (chosen === "Nebenwinkel"
          ? "Nebenwinkel liegen direkt nebeneinander und haben einen Schenkel gemeinsam. Liegen die beiden Winkel nebeneinander?"
          : "Scheitelwinkel liegen sich am Kreuzungspunkt gegenüber, dazwischen liegt noch ein Winkel. Liegen die beiden Winkel gegenüber?"))],
        `Nimm das Paar ${shown[0].left}: Liegen die beiden Winkel nebeneinander oder gegenüber?`,
        shown.map((p) => `${p.left}: ${p.right}`).join(" · "),
      ), hintRetry: `Prüfe beim Paar ${shown[0].left}, ob beide Winkel einen Schenkel gemeinsam haben. Dann sind sie Nebenwinkel, sonst liegen sie sich gegenüber.` }],
    };
  }
  // Stufe 3
  const RIGHT = ["Nebenwinkel", "Scheitelwinkel", "keins von beiden"];
  if (rng() < 0.5) {
    // drei Geraden durch einen Punkt: nebeneinanderliegende Winkel sind keine Nebenwinkel
    const gaps = pickGaps3(rng);
    const d0 = randInt(rng, 0, 59);
    const dirs = [d0, d0 + gaps[0], d0 + gaps[0] + gaps[1]];
    const S: Pt = [0, 0];
    const items: FigureItem[] = dirs.map((d) => seg(polar(S, 6, d + 180), polar(S, 6, d)));
    const all = [...dirs, ...dirs.map((d) => d + 180)];
    const lab = shuffle(rng, SIX);
    items.push(...arcsAround(S, all, lab));
    const pairs: { left: string; right: string }[] = [];
    const pairName = (i: number, j: number) => [lab[i], lab[j]].sort((x, y) => SIX.indexOf(x) - SIX.indexOf(y)).join(" und ");
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const diff = j - i;
      if (diff === 3) pairs.push({ left: pairName(i, j), right: RIGHT[1] });
      else if (diff === 1 || diff === 5) pairs.push({ left: pairName(i, j), right: RIGHT[2] });
    }
    const shown = [...sample(rng, pairs.filter((p) => p.right === RIGHT[1]), randInt(rng, 1, 2)), ...sample(rng, pairs.filter((p) => p.right === RIGHT[2]), randInt(rng, 2, 3))];
    return {
      intro: [text("Drei Geraden schneiden sich in einem Punkt.")],
      steps: [{ ...step(
        "Ordne jedem Winkelpaar zu, ob es Nebenwinkel, Scheitelwinkel oder keins von beiden ist.",
        [figure(items, { margin: 2 }), withPairCards(matchNode(rng, shuffle(rng, shown), RIGHT), pairCard3)],
        `Nimm das Paar ${shown[0].left}: Bilden die äußeren Schenkel zusammen eine Gerade?`,
        shown.map((p) => `${p.left}: ${p.right}`).join(" · ") + ". Nebeneinander liegende Winkel sind hier keine Nebenwinkel, weil ihre äußeren Schenkel keine Gerade bilden.",
      ), hintRetry: `Verfolge bei ${shown[0].left} den einen Schenkel über den Kreuzungspunkt hinaus. Liegt der andere Schenkel auf derselben Verlängerung?` }],
    };
  }
  // zwei Kreuzungen auf einer Geraden
  const dg = randInt(rng, -10, 10);
  const x1 = randInt(rng, 45, 80), x2 = randInt(rng, 100, 135);
  const S: Pt = [0, 0];
  const T = polar(S, 9, dg);
  const items: FigureItem[] = [seg(polar(S, 4, dg + 180), polar(T, 4, dg), { label: "g" })];
  // Winkel fortlaufend nummeriert (1–8), gemischt über beide Kreuzungen – die Nummer verrät nichts
  const nums = shuffle(rng, ["1", "2", "3", "4", "5", "6", "7", "8"]);
  const permS = nums.slice(0, 4), permT = nums.slice(4);
  const drawAt = (V: Pt, x: number, labels: string[]) => {
    items.push(seg(polar(V, 4.5, dg + x + 180), polar(V, 4.5, dg + x)));
    items.push(...arcsAround(V, [dg, dg + x, dg + 180, dg + x + 180], labels));
  };
  drawAt(S, x1, permS);
  drawAt(T, x2, permT);
  const pn = (a: string, b: string) => `Winkel ${[a, b].sort().join(" und ")}`;
  const pairs: { left: string; right: string }[] = [];
  const within = (perm: string[]) => {
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push({ left: pn(perm[i], perm[j]), right: j - i === 2 ? RIGHT[1] : RIGHT[0] });
  };
  within(permS); within(permT);
  const cross: { left: string; right: string }[] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) cross.push({ left: pn(permS[i], permT[j]), right: RIGHT[2] });
  const shown = shuffle(rng, [...sample(rng, pairs.filter((p) => p.right === RIGHT[0]), 2), ...sample(rng, pairs.filter((p) => p.right === RIGHT[1]), 1), ...sample(rng, cross, 2)]);
  return {
    intro: [text("Die Gerade g wird von zwei Geraden geschnitten, die nicht parallel sind.")],
    steps: [{ ...step(
      "Ordne jedem Winkelpaar zu, ob es Nebenwinkel, Scheitelwinkel oder keins von beiden ist.",
      [figure(items, { margin: 2 }), withPairCards(matchNode(rng, shown, RIGHT), pairCard3)],
      `Nimm das Paar ${shown[0].left}: Liegen beide Winkel an derselben Kreuzung?`,
      shown.map((p) => `${p.left}: ${p.right}`).join(" · "),
    ), hintRetry: `Prüfe bei ${shown[0].left} zuerst, ob beide Winkel am selben Schnittpunkt liegen. Nur dann kann das Paar ein Neben- oder Scheitelwinkelpaar sein.` }],
  };
}

/** drei Winkel zwischen drei Geraden (Summe 180), jeder mindestens 35° */
function pickGaps3(rng: Rng, step5 = false): [number, number, number] {
  for (;;) {
    const a = step5 ? randStep(rng, 35, 105, 5) : randInt(rng, 35, 105);
    const b = step5 ? randStep(rng, 35, 105, 5) : randInt(rng, 35, 105);
    const c = 180 - a - b;
    if (c >= 35 && new Set([a, b, c]).size === 3) return [a, b, c];
  }
}

// kreuzung-winkel-berechnen ---------------------------------------------------

function kreuzungBerechnen(level: Level, rng: Rng): Draft {
  const perm = shuffle(rng, ["α", "β", "γ", "δ"]);
  if (level <= 2) {
    const x = randInt(rng, 25, 155);
    if (x === 90) return kreuzungBerechnen(level, rng);
    const d1 = randInt(rng, -25, 25);
    const given = randInt(rng, 0, 3);
    const sizes = crossSizes(x);
    const v = sizes[given];
    const labels = perm.map((l, i) => (i === given ? `${v}°` : l));
    const xs = jitter(rng, x, 20, 160);
    const colors = [0, 1, 2, 3].map((i) => (i === given ? "muted" : "accent")) as ArcColor[];
    const items = crossingFig([0, 0], d1, d1 + xs, 6, labels, colors);
    if (level === 1) {
      const nb = (given + (rng() < 0.5 ? 1 : 3)) % 4;
      const lab = labels.map((l, i) => (i === given || i === nb ? l : null));
      return {
        steps: [{ ...step(
          `Berechne den Nebenwinkel ${perm[nb]}.`,
          [figure(crossingFig([0, 0], d1, d1 + xs, 6, lab, colors), { margin: 2 }), NOT_TO_SCALE, text(`${perm[nb]} = `, angGap(180 - v, [card(360 - v, NEBEN_180, { tag: "Winkelpaar" }), card(v, NEBEN_180, { tag: "Winkelpaar" })]))],
          `Der gegebene Winkel ist ${v}° groß. Welcher Winkel ergänzt ihn zu 180°?`,
          `${perm[nb]} = 180° − ${v}° = ${180 - v}°`,
        ), hintRetry: subRetry(180, v) }],
      };
    }
    const others = [0, 1, 2, 3].filter((i) => i !== given);
    return {
      steps: [{ ...step(
        "Berechne die drei anderen Winkel.",
        [figure(items, { margin: 2 }), NOT_TO_SCALE, text(...others.flatMap((i, k) => [k ? "   " : "", `${perm[i]} = `, angGap(sizes[i], [sizes[i] === v
          ? card(180 - v, `${180 - v}° ist der Nebenwinkel von ${perm[given]} (${v}°); ${perm[i]} liegt ${perm[given]} gegenüber und ist genauso groß.`, { why: `Du hast den Nebenwinkel von ${perm[given]} genommen. ${perm[i]} ist sein Scheitelwinkel.`, rule: SCHEITEL_EQ, tag: "Nebenwinkel statt Scheitelwinkel" })
          : card(v, `${v}° ist der gegebene Winkel ${perm[given]}; sein Nebenwinkel ergänzt ihn zu 180°.`, { why: `Du hast den gegebenen Winkel noch einmal genommen. ${perm[i]} liegt neben ${perm[given]}, die beiden ergänzen sich zu 180°.`, rule: NEBEN_180, tag: "Scheitelwinkel statt Nebenwinkel" })])]))],
        `Der gegebene Winkel ist ${v}°. Welche der anderen liegen daneben, welche gegenüber?`,
        others.map((i) => (sizes[i] === v ? `${perm[i]} = ${v}° (Scheitelwinkel)` : `${perm[i]} = 180° − ${v}° = ${sizes[i]}° (Nebenwinkel)`)).join(", "),
      ), hintRetry: `Der Winkel gegenüber von ${v}° ist genauso groß. Prüfe, welche beiden Winkel daneben liegen.` }],
    };
  }
  // Stufe 3: Bedingungen
  const kind = randInt(rng, 0, 2);
  let x = 0, cond = "", expl = "", retryCalc = "";
  const i0 = randInt(rng, 0, 3);
  const nb = (i0 + 1) % 4;
  if (kind === 0) {
    const k = pick(rng, [2, 3, 4, 5, 8, 9]);
    const small = 180 / (k + 1);
    x = i0 % 2 === 0 ? k * small : small; // Größe an Position i0
    cond = `${perm[i0]} ist ${TIMES[k]} ${perm[nb]}.`;
    expl = `${perm[nb]} ist 1 Teil, ${perm[i0]} sind ${k} Teile: zusammen ${k + 1} Teile = 180°. 1 Teil = 180° : ${k + 1} = ${small}°, also ${perm[nb]} = ${small}° und ${perm[i0]} = ${k} · ${small}° = ${k * small}°`;
    retryCalc = `Zusammen ergeben die beiden Winkel 180°, also ${k + 1} gleiche Teile.`;
  } else if (kind === 1) {
    const d = randStep(rng, 10, 80, 2);
    const big = (180 + d) / 2;
    x = i0 % 2 === 0 ? 180 - big : big; // Position i0 ist der kleinere
    cond = `${perm[i0]} ist ${d}° kleiner als ${perm[nb]}.`;
    expl = `Wäre ${perm[i0]} um ${d}° größer, wären beide Winkel gleich groß und zusammen 180° + ${d}° = ${180 + d}° – jeder wäre dann ${big}°. Das ist ${perm[nb]}. ${perm[i0]} = ${big}° − ${d}° = ${big - d}°`;
    retryCalc = `Zusammen ergeben beide 180°, die Mitte liegt bei 90°.`;
  } else {
    const s = randStep(rng, 60, 300, 2);
    if (s === 180) return kreuzungBerechnen(level, rng);
    const half = s / 2;
    x = i0 % 2 === 0 ? half : 180 - half;
    cond = `${perm[i0]} und ${perm[(i0 + 2) % 4]} sind zusammen ${s}° groß.`;
    expl = `${perm[i0]} und ${perm[(i0 + 2) % 4]} sind Scheitelwinkel, also je ${s}° : 2 = ${half}°`;
    retryCalc = `Die beiden genannten Winkel sind Scheitelwinkel, also gleich groß. Zusammen sind sie ${s}°.`;
  }
  const sizes = crossSizes(x);
  const d1 = randInt(rng, -25, 25);
  const xs = jitter(rng, x, 20, 160);
  const items = crossingFig([0, 0], d1, d1 + xs, 6, perm);
  return {
    intro: [text(cond)],
    steps: [{ ...step(
      "Berechne alle vier Winkel.",
      [figure(items, { margin: 2 }), NOT_TO_SCALE, text(...[0, 1, 2, 3].flatMap((i, k) => [k ? "   " : "", `${perm[i]} = `, angGap(sizes[i], [mistake(180 - sizes[i], "Das ist der Nebenwinkel. Prüfe mit der Bedingung, welcher der beiden Winkel der größere ist.")])]))],
      `${cond} Welche Summe ergeben diese beiden Winkel zusammen?`,
      `${expl}. Die übrigen Winkel über Neben- und Scheitelwinkel.`,
    ), hintRetry: retryCalc }, step(
      `Warum ist ${perm[(i0 + 2) % 4]} genauso groß wie ${perm[i0]}?`,
      [text(selM([
        "Weil sie Scheitelwinkel sind und Scheitelwinkel gleich groß sind.",
        "Weil sie Nebenwinkel sind und zusammen 180° ergeben.",
        "Weil ihre Schenkel auf derselben Geraden liegen.",
      ], 0, {
        1: "Nebenwinkel ergänzen sich zu 180°. Gleich groß sind nur Winkel, die sich gegenüberliegen.",
        2: "Auf einer Geraden liegen die Schenkel. Der Scheitelwinkel liegt zwischen denselben zwei Geraden wie der Ausgangswinkel.",
      }))],
      `Wo liegen ${perm[i0]} und ${perm[(i0 + 2) % 4]} am Kreuzungspunkt: nebeneinander oder gegenüber?`,
      `${perm[i0]} und ${perm[(i0 + 2) % 4]} liegen sich am Kreuzungspunkt gegenüber, sind also Scheitelwinkel und gleich groß.`,
    )],
  };
}

// kreuzung-mehrere-geraden ----------------------------------------------------

/** Straßenplan: zwei Querstraßen (nicht parallel) kreuzen dieselbe Hauptstraße g an zwei Kreuzungen */
function zweiKreuzungen(rng: Rng): Draft {
  let x1 = 0, x2 = 0;
  do { x1 = randInt(rng, 30, 150); x2 = randInt(rng, 30, 150); } while (Math.abs(x1 - 90) < 8 || Math.abs(x2 - 90) < 8 || Math.abs(x1 - x2) < 12);
  const dg = randInt(rng, -10, 10);
  const S: Pt = [0, 0];
  const T = polar(S, 9, dg);
  const items: FigureItem[] = [seg(polar(S, 4, dg + 180), polar(T, 4, dg), { label: "g" })];
  const [nS, nT] = ["α", "β"];
  const posS = randInt(rng, 0, 3), posT = randInt(rng, 0, 3);
  const givS = (posS + pick(rng, [1, 2, 3])) % 4, givT = (posT + pick(rng, [1, 2, 3])) % 4;
  const szS = crossSizes(x1), szT = crossSizes(x2);
  const xsS = jitter(rng, x1, 25, 155), xsT = jitter(rng, x2, 25, 155);
  const draw = (V: Pt, xd: number, pos: number, giv: number, sz: number[], name: string) => {
    items.push(seg(polar(V, 4.5, dg + xd + 180), polar(V, 4.5, dg + xd)));
    const labels = [0, 1, 2, 3].map((i) => (i === pos ? name : i === giv ? `${sz[giv]}°` : null));
    const colors = [0, 1, 2, 3].map((i) => (i === giv ? "muted" : "accent")) as ArcColor[];
    items.push(...arcsAround(V, [dg, dg + xd, dg + 180, dg + xd + 180], labels, colors));
  };
  draw(S, xsS, posS, givS, szS, nS);
  draw(T, xsT, posT, givT, szT, nT);
  const kindOf = (pos: number, giv: number) => ((pos - giv + 4) % 4 === 2 ? "Scheitelwinkel" : "Nebenwinkel");
  const ansS = szS[posS], ansT = szT[posT];
  const mist = (pos: number, giv: number, sz: number[], other: number, ans: number): Mistake[] => {
    const v = sz[giv];
    const list: Mistake[] = [mistake(kindOf(pos, giv) === "Nebenwinkel" ? v : 180 - v, kindOf(pos, giv) === "Nebenwinkel" ? "Nebenwinkel sind nicht gleich groß, sie ergänzen sich zu 180°." : SCHEITEL_EQ)];
    if (other !== ans && other !== v && other !== 180 - v) list.push(mistake(other, "Diese Angabe gehört zur anderen Kreuzung. Neben- und Scheitelwinkel gehören zur selben Kreuzung."));
    return list;
  };
  return {
    intro: [text("Zwei Querstraßen kreuzen die Hauptstraße g. Die beiden Querstraßen sind nicht parallel.")],
    steps: [{ ...step(
      `Berechne ${nS} und ${nT}.`,
      [figure(items, { margin: 2 }), NOT_TO_SCALE, text(`${nS} = `, angGap(ansS, mist(posS, givS, szS, szT[givT], ansS)), `   ${nT} = `, angGap(ansT, mist(posT, givT, szT, szS[givS], ansT)))],
      `An der Kreuzung von ${nS} steht ${szS[givS]}°, an der von ${nT} steht ${szT[givT]}°. Welcher liegt daneben, welcher gegenüber?`,
      `${nS} = ${kindOf(posS, givS) === "Nebenwinkel" ? `180° − ${szS[givS]}° = ${ansS}° (Nebenwinkel)` : `${ansS}° (Scheitelwinkel)`}, ${nT} = ${kindOf(posT, givT) === "Nebenwinkel" ? `180° − ${szT[givT]}° = ${ansT}° (Nebenwinkel)` : `${ansT}° (Scheitelwinkel)`}`,
    ), hintRetry: `Bei ${nS} liegt ${szS[givS]}° ${kindOf(posS, givS) === "Nebenwinkel" ? "daneben, beide ergeben zusammen 180°" : `gegenüber, ${nS} ist also genauso groß`}. Prüfe bei ${nT} genauso, ob ${szT[givT]}° daneben oder gegenüber liegt.` }],
    context: "zwei kreuzungen",
  };
}

function mehrereGeraden(level: Level, rng: Rng): Draft {
  if (level === 2 && rng() < 0.5) return zweiKreuzungen(rng);
  if (level === 2) {
    // vier Geraden durch einen Punkt
    let g: number[] = [];
    for (;;) {
      g = [randInt(rng, 25, 70), randInt(rng, 25, 70), randInt(rng, 25, 70)];
      const last = 180 - g[0] - g[1] - g[2];
      if (last >= 25 && last <= 70) { g.push(last); break; }
    }
    const d0 = randInt(rng, 0, 44);
    const gd = jitterAll(rng, g) ?? g; // nicht maßstäblich
    const all: number[] = [];
    let d = d0;
    for (let i = 0; i < 8; i++) { all.push(d); d += gd[i % 4]; }
    const S: Pt = [0, 0];
    const items: FigureItem[] = range(0, 3).map((i) => seg(polar(S, 6.5, all[i] + 180), polar(S, 6.5, all[i])));
    const unknown = randInt(rng, 0, 3);
    const [nameA, nameB] = shuffle(rng, ["α", "β"]);
    const L: string[] = [];
    L[unknown] = nameA; L[unknown + 4] = nameB;
    for (let i = 0; i < 8; i++) {
      if (i >= 4 && i !== unknown + 4) continue;
      const known = i < 4 && i !== unknown;
      items.push(arcMark(S, polar(S, 3, all[i]), polar(S, 3, all[(i + 1) % 8]), known ? `${g[i]}°` : L[i], { color: known ? (i % 2 ? "muted" : undefined) : "accent", r: i % 2 ? 1.9 : 1.2 }));
    }
    const known = g.filter((_, i) => i !== unknown);
    return {
      intro: [text("An einem Platz treffen sich vier gerade Straßen in einem Punkt.")],
      steps: [{ ...step(
        `Berechne ${L[unknown]} und ${L[unknown + 4]}.`,
        [figure(items, { margin: 2.2 }), NOT_TO_SCALE, text(`${L[unknown]} = `, angGap(g[unknown], [mistake(360 - known.reduce((a, b) => a + b, 0), "Die vier Winkel auf einer Seite einer Geraden ergeben zusammen 180°, nicht 360°.")]), `   ${L[unknown + 4]} = `, angGap(g[unknown]))],
        `Auf einer Seite liegen ${known.map(deg).join(", ")}. Wie viel bleibt bis 180°?`,
        `${L[unknown]} = 180° − ${known.map(deg).join(" − ")} = ${g[unknown]}°, ${L[unknown + 4]} = ${L[unknown]} (Scheitelwinkel)`,
      ), hintRetry: sumRetry(known, g[unknown]) }],
      context: "platz",
    };
  }
  const gaps = pickGaps3(rng, level === 1);
  const d0 = randInt(rng, 0, 59);
  const all = [d0, d0 + gaps[0], d0 + gaps[0] + gaps[1], d0 + 180, d0 + 180 + gaps[0], d0 + 180 + gaps[0] + gaps[1]];
  const sizes = [...gaps, ...gaps];
  const S: Pt = [0, 0];
  const gd = jitterAll(rng, gaps) ?? gaps; // nicht maßstäblich
  const allD = [d0, d0 + gd[0], d0 + gd[0] + gd[1], d0 + 180, d0 + 180 + gd[0], d0 + 180 + gd[0] + gd[1]];
  all.splice(0, 6, ...allD);
  const items: FigureItem[] = range(0, 2).map((i) => seg(polar(S, 6.5, all[i] + 180), polar(S, 6.5, all[i])));
  const rot = randInt(rng, 0, 5);
  const L = range(0, 5).map((i) => SIX[(i - rot + 6) % 6]);
  const arcs = (labels: (string | null)[]) => labels.forEach((l, i) => { if (l !== null) items.push(arcMark(S, polar(S, 3, all[i]), polar(S, 3, all[(i + 1) % 6]), l, { color: l.includes("°") ? "muted" : "accent", r: i % 2 ? 1.8 : 1.15 })); });
  const CTX = ["Drei gerade Wege kreuzen sich in einem Punkt.", "Drei Geraden schneiden sich in einem Punkt.", "Drei gerade Straßen treffen sich an einer Kreuzung.", "Drei Holzlatten eines Zauns kreuzen sich in einem Punkt."];
  if (level === 1) {
    // zwei benachbarte Winkel gegeben
    const i = randInt(rng, 0, 5);
    const j = (i + 1) % 6, k = (i + 2) % 6;
    const kOpp = (k + 3) % 6;
    const labels = range(0, 5).map((p) => (p === i || p === j ? `${sizes[p]}°` : p === k || p === kOpp ? L[p] : null));
    arcs(labels);
    return {
      intro: [text(pick(rng, CTX))],
      steps: [{ ...step(
        `Berechne ${L[k]} und ${L[kOpp]}.`,
        [figure(items, { margin: 2.2 }), NOT_TO_SCALE, text(`${L[k]} = `, angGap(sizes[k], [mistake(360 - sizes[i] - sizes[j], "Drei nebeneinander liegende Winkel auf einer Seite ergeben 180°.")]), `   ${L[kOpp]} = `, angGap(sizes[k], [card(180 - sizes[k], `${180 - sizes[k]}° ist der Nebenwinkel von ${L[k]}; ${L[kOpp]} liegt ${L[k]} gegenüber und ist genauso groß.`, { why: `Du hast den Nebenwinkel genommen. ${L[kOpp]} ist der Scheitelwinkel von ${L[k]}.`, rule: SCHEITEL_EQ, tag: "Nebenwinkel statt Scheitelwinkel" })]))],
        `Neben ${L[k]} liegen ${sizes[i]}° und ${sizes[j]}°. Wie viel bleibt bis 180° übrig?`,
        `${L[k]} = 180° − ${sizes[i]}° − ${sizes[j]}° = ${sizes[k]}°, ${L[kOpp]} = ${L[k]} (Scheitelwinkel)`,
      ), hintRetry: sumRetry([sizes[i], sizes[j]], sizes[k]) }],
      context: "drei geraden",
    };
  }
  // Stufe 3: gegeben sind ein Winkel und der Scheitelwinkel seines Nachbarn
  const i = randInt(rng, 0, 5);
  const j = (i + 1) % 6, k = (i + 2) % 6;
  const jOpp = (j + 3) % 6;
  const labels = range(0, 5).map((p) => (p === i || p === jOpp ? `${sizes[p]}°` : p === k ? L[p] : null));
  arcs(labels);
  return {
    intro: [text(pick(rng, CTX))],
    steps: [{ ...step(
      `Berechne ${L[k]}, ohne zu messen.`,
      [figure(items, { margin: 2.2 }), NOT_TO_SCALE, text(`${L[k]} = `, angGap(sizes[k], [mistake(180 - sizes[i], "Zwischen den beiden Winkeln liegt noch ein weiterer Winkel."), mistake(180 - sizes[i] - sizes[jOpp] === sizes[k] ? -1 : 360 - sizes[i] - sizes[jOpp], "Drei nebeneinanderliegende Winkel ergeben 180°.")]))],
      `Zwischen ${sizes[i]}° und ${L[k]} liegt ein weiterer Winkel. Welchen Scheitelwinkel hat er?`,
      `Der Winkel zwischen ${sizes[i]}° und ${L[k]} ist Scheitelwinkel zu ${sizes[jOpp]}°. Also ${L[k]} = 180° − ${sizes[i]}° − ${sizes[jOpp]}° = ${sizes[k]}°`,
    ), hintRetry: sumRetry([sizes[i], sizes[jOpp]], sizes[k]) }, step(
      `Warum hilft dir der gegebene Winkel ${L[jOpp]} beim Berechnen von ${L[k]}?`,
      [text(selM([
        `${L[jOpp]} ist der Scheitelwinkel des mittleren Winkels zwischen ${L[i]} und ${L[k]}. Deshalb ist der mittlere Winkel genauso groß und ergänzt die beiden anderen auf 180°.`,
        `${L[jOpp]} liegt direkt neben ${L[k]} und ergänzt ihn auf 180°.`,
        `${L[jOpp]} und ${L[k]} sind Stufenwinkel und deshalb gleich groß.`,
      ], 0, {
        1: `Zwischen ${L[jOpp]} und ${L[k]} liegt noch der gegebene Winkel ${L[i]}. Prüfe die Lage am Kreuzungspunkt.`,
        2: "Stufenwinkel gibt es nur an geschnittenen Parallelen. Hier schneiden sich alle Geraden in einem Punkt.",
      }))],
      `Zwischen ${sizes[i]}° und ${L[k]} liegt der mittlere Winkel. Wer ist sein Scheitelwinkel?`,
      `${L[jOpp]} ist Scheitelwinkel des mittleren Winkels. Deshalb ist der mittlere Winkel ${sizes[jOpp]}°, und es gilt ${L[k]} = 180° − ${sizes[i]}° − ${sizes[jOpp]}° = ${sizes[k]}°.`,
    )],
    context: "drei geraden 3",
  };
}

// ===========================================================================
// 6.2 Stufenwinkel und Wechselwinkel
// ===========================================================================

type PKind = "Stufenwinkel" | "Wechselwinkel" | "Nebenwinkel" | "Scheitelwinkel" | "keins davon";

/** Rückmeldung zur gewählten (falschen) Bezeichnung: erklärt nur, was diese Bezeichnung verlangt */
const KIND_CARD: Record<string, string> = {
  "Stufenwinkel": "Stufenwinkel liegen an beiden Kreuzungen an derselben Stelle. Vergleiche die Lage der beiden Winkel.",
  "Wechselwinkel": "Wechselwinkel liegen an beiden Kreuzungen gegenüber (andere Seite von t, andere Seite der Parallele). Vergleiche die Lage der beiden Winkel.",
  "Nebenwinkel": "Nebenwinkel liegen an derselben Kreuzung nebeneinander. Gehören die beiden Winkel zur selben Kreuzung?",
  "Scheitelwinkel": "Scheitelwinkel liegen an derselben Kreuzung gegenüber. Gehören die beiden Winkel zur selben Kreuzung?",
  "keins davon": "Prüfe, ob die beiden Winkel an derselben Kreuzung liegen und ob sie an gleicher oder gegenüberliegender Stelle liegen.",
};

function parallelSetup(rng: Rng, minX = 40, maxX = 140) {
  let x = 0;
  do x = randInt(rng, minX, maxX); while (Math.abs(x - 90) < 8);
  return { x, dp: randInt(rng, -12, 12) };
}

function stufenWechselErkennen(level: Level, rng: Rng): Draft {
  const { x, dp } = parallelSetup(rng);
  const CTX = ["Die Geraden g und h sind parallel.", "Zwei parallele Schienen werden von einer Straße geschnitten.", "Zwei parallele Balken eines Fachwerks werden von einer Strebe geschnitten.", "Zwei parallele Linien auf dem Sportplatz werden von einer dritten Linie geschnitten."];
  if (level <= 2) {
    const pS = randInt(rng, 0, 3);
    const letters = shuffle(rng, ["β", "γ", "δ", "ε"]);
    const labelsS = [0, 1, 2, 3].map((i) => (i === pS ? "α" : null));
    const colorsS = [0, 1, 2, 3].map((i) => (i === pS ? "accent" : undefined)) as ("accent" | undefined)[];
    const items = parallelFig(dp, x, labelsS, letters, colorsS);
    const want = level === 1 ? pS : (pS + 2) % 4;
    const name = level === 1 ? "Stufenwinkel" : "Wechselwinkel";
    const scene = pick(rng, CTX);
    return {
      intro: [text(scene)],
      steps: [step(
        `Welcher Winkel ist ${name} zu α?`,
        [figure(items, { margin: 1.8 }), withCards(single(rng, letters[want], letters.filter((_, i) => i !== want)), (o) => {
          const pos = letters.indexOf(o);
          return level === 1
            ? (pos === (pS + 2) % 4
              ? `${o} liegt an der anderen Kreuzung gegenüber von α. Stufenwinkel liegen an derselben Stelle wie α.`
              : `${o} liegt neben der Stelle von α. Stufenwinkel liegen an derselben Stelle wie α: auf derselben Seite von t und derselben Seite der Parallele.`)
            : (pos === pS
              ? `${o} liegt an der anderen Kreuzung an derselben Stelle wie α. Wechselwinkel liegen auf der anderen Seite von t und auf der anderen Seite der Parallele.`
              : `${o} liegt nur neben dem gesuchten Winkel. Wechselwinkel liegen auf der anderen Seite von t und auf der anderen Seite der Parallele.`);
        })],
        level === 1 ? "Suche an der anderen Kreuzung die Stelle, an der α liegt. Welcher Winkel steht dort?" : "Vergleiche mit α: Welcher Winkel liegt an der anderen Kreuzung auf der anderen Seite von t?",
        `${name} zu α ist ${letters[want]}.`,
      )],
      context: "par " + CTX.indexOf(scene),
    };
  }
  // gleiche Buchstaben = gleiche Lage (Schulbuch-Konvention): α₁ und α₂ liegen an beiden Kreuzungen an derselben Stelle
  const permS = shuffle(rng, SUB1), permT = permS.map((l) => SUB2[SUB1.indexOf(l)]);
  const items = parallelFig(dp, x, permS, permT);
  const all: { left: string; right: PKind }[] = [];
  for (let i = 0; i < 4; i++) {
    all.push({ left: `${permS[i]} und ${permT[i]}`, right: "Stufenwinkel" });
    all.push({ left: `${permS[i]} und ${permT[(i + 2) % 4]}`, right: "Wechselwinkel" });
    all.push({ left: `${permS[i]} und ${permT[(i + 1) % 4]}`, right: "keins davon" }, { left: `${permS[i]} und ${permT[(i + 3) % 4]}`, right: "keins davon" });
    for (let j = i + 1; j < 4; j++) {
      const kind: PKind = j - i === 2 ? "Scheitelwinkel" : "Nebenwinkel";
      all.push({ left: `${permS[i]} und ${permS[j]}`, right: kind }, { left: `${permT[i]} und ${permT[j]}`, right: kind });
    }
  }
  const kinds: PKind[] = ["Stufenwinkel", "Wechselwinkel", "Nebenwinkel", "Scheitelwinkel", "keins davon"];
  const extraKind: PKind = pick(rng, ["Stufenwinkel", "Wechselwinkel", "keins davon"]);
  const shown = shuffle(rng, [...kinds.map((k) => pick(rng, all.filter((p) => p.right === k))), pick(rng, all.filter((p) => p.right === extraKind))]);
  const uniq = shown.filter((p, i) => shown.findIndex((q) => q.left === p.left) === i);
  const first = uniq[0];
  const retryPairs = `Prüfe bei ${first.left} zuerst, ob beide Winkel an derselben Kreuzung liegen. Erst danach entscheidest du zwischen Neben-, Scheitel-, Stufen- und Wechselwinkeln.`;
  const scene = pick(rng, CTX);
  return {
    intro: [text(scene)],
    steps: [{ ...step(
      "Ordne jedem Winkelpaar die richtige Bezeichnung zu.",
      [figure(items, { margin: 1.8 }), withPairCards(matchNode(rng, uniq, kinds), (_l, chosen) => KIND_CARD[chosen])],
      `Nimm das Paar ${uniq[0].left}: Gleiche Kreuzung oder verschiedene?`,
      uniq.map((p) => `${p.left}: ${p.right}`).join(" · "),
    ), hintRetry: retryPairs }],
    context: "par3 " + CTX.indexOf(scene),
  };
}

// stufen-wechsel-berechnen ----------------------------------------------------

function stufenWechselBerechnen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const { x, dp } = parallelSetup(rng, 30, 150);
    const sizes = crossSizes(x);
    const pS = randInt(rng, 0, 3);
    const v = sizes[pS];
    const xs = jitter(rng, x, 25, 155);
    if (level === 1) {
      const stufe = rng() < 0.5;
      const pT = stufe ? pS : (pS + 2) % 4;
      const labelsS = [0, 1, 2, 3].map((i) => (i === pS ? `${v}°` : null));
      const labelsT = [0, 1, 2, 3].map((i) => (i === pT ? "β" : null));
      const items = parallelFig(dp, xs, labelsS, labelsT, [], ["accent", "accent", "accent", "accent"]);
      const why = ["Stufenwinkel", "Wechselwinkel", "Nebenwinkel"];
      return {
        intro: [text("Die Geraden g und h sind parallel.")],
        steps: [
          step("Wie liegen β und der gegebene Winkel zueinander?", [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text("Sie sind ", selM(why, stufe ? 0 : 1, stufe
            ? { 1: "Wechselwinkel liegen auf der anderen Seite von t und auf der anderen Seite der Parallele. Vergleiche die Lage von β mit der des gegebenen Winkels.", 2: "Nebenwinkel liegen an derselben Kreuzung. Hier liegen die beiden Winkel an verschiedenen Kreuzungen." }
            : { 0: "Stufenwinkel liegen an beiden Kreuzungen an derselben Stelle. Vergleiche die Lage von β mit der des gegebenen Winkels.", 2: "Nebenwinkel liegen an derselben Kreuzung. Hier liegen die beiden Winkel an verschiedenen Kreuzungen." }), ".")], `Vergleiche β mit dem Winkel ${v}° an der anderen Kreuzung: gleiche Lage oder gegenüber?`, `Es sind ${why[stufe ? 0 : 1]}.`),
          step("Wie groß ist β?", [figure(items, { margin: 1.8 }), text("β = ", angGap(v, [card(180 - v, `${stufe ? "Stufenwinkel" : "Wechselwinkel"} an Parallelen sind gleich groß.`, { tag: "Winkelpaar" })]))], `Wie groß ist β im Vergleich zu den ${v}°?`, `β = ${v}°`),
        ],
      };
    }
    // gegeben ein Winkel bei S; gefragt 1–2 weitere bei S und 2 bei T
    const [nS1, nS2, nT1, nT2] = shuffle(rng, ["α", "β", "γ", "δ"]);
    const askS = shuffle(rng, [0, 1, 2, 3].filter((i) => i !== pS)).slice(0, randInt(rng, 1, 2));
    const askT = sample(rng, [0, 1, 2, 3], 2).sort();
    const labelsS: (string | null)[] = [0, 1, 2, 3].map((i) => (i === pS ? `${v}°` : null));
    askS.forEach((i, k) => { labelsS[i] = k === 0 ? nS1 : nS2; });
    const labelsT: (string | null)[] = [0, 1, 2, 3].map(() => null);
    askT.forEach((i, k) => { labelsT[i] = k === 0 ? nT1 : nT2; });
    const colS = [0, 1, 2, 3].map((i) => (i === pS ? "muted" : "accent")) as ArcColor[];
    const items = parallelFig(dp, xs, labelsS, labelsT, colS, ["accent", "accent", "accent", "accent"]);
    const whyS = (i: number) => ((i - pS + 4) % 4 === 2 ? "Scheitelwinkel" : "Nebenwinkel");
    const whyT = (j: number) => (j === pS ? `Stufenwinkel zu ${v}°` : (j - pS + 4) % 4 === 2 ? `Wechselwinkel zu ${v}°` : labelsS[j] ? `Stufenwinkel zu ${labelsS[j]}` : `Stufenwinkel zu einem Nebenwinkel von ${v}°`);
    const asked = [...askS.map((i) => ({ l: labelsS[i]!, v: sizes[i], why: `${whyS(i)} von ${v}°` })), ...askT.map((j) => ({ l: labelsT[j]!, v: sizes[j], why: whyT(j) }))];
    const retryAll = `Suche an der Kreuzung des gegebenen Winkels ${v}° die markierten Winkel. Prüfe bei jedem, ob er daneben oder gegenüber liegt.`;
    return {
      intro: [text("Die Geraden g und h sind parallel.")],
      steps: [{ ...step(
        "Berechne die markierten Winkel.",
        [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(...asked.flatMap((a, k) => [k ? "   " : "", `${a.l} = `, angGap(a.v, [card(180 - a.v, "Prüfe die Lage: Ist der Winkel gleich groß wie der gegebene oder ergänzt er ihn zu 180°?", { tag: "Winkelpaar" })])]))],
        `Beginne beim gegebenen Winkel ${v}°. Welcher markierte Winkel liegt an derselben Kreuzung?`,
        asked.map((a) => `${a.l} = ${a.v}° (${a.why})`).join(" · "),
      ), hintRetry: retryAll }],
    };
  }
  // Stufe 3: zwei Paare paralleler Geraden
  const a = randInt(rng, 40, 140);
  if (Math.abs(a - 90) < 8) return stufenWechselBerechnen(level, rng);
  const as = jitter(rng, a, 30, 150);
  const dp = randInt(rng, -8, 8), dq = dp + as;
  const P0: Pt = [0, 0];
  const w = 8, h = 6;
  const P1 = polar(P0, w, dp), P3 = polar(P0, h, dq), P2: Pt = [P1[0] + P3[0], P1[1] + P3[1]];
  const ext = 3.5;
  const items: FigureItem[] = [
    seg(polar(P0, ext, dp + 180), polar(P1, ext, dp), { label: "g", parallel: 1 }),
    seg(polar(P3, ext, dp + 180), polar(P2, ext, dp), { label: "h", parallel: 1 }),
    seg(polar(P0, ext, dq + 180), polar(P3, ext, dq), { label: "k", parallel: 2 }),
    seg(polar(P1, ext, dq + 180), polar(P2, ext, dq), { label: "l", parallel: 2 }),
  ];
  const corners = [P0, P1, P2, P3];
  const sizes = crossSizes(a);
  const dirs = [dp, dq, dp + 180, dq + 180];
  const given = { c: 0, p: randInt(rng, 0, 3) };
  const targets = [{ c: 2, p: randInt(rng, 0, 3), l: "β" }, { c: pick(rng, [1, 3]), p: randInt(rng, 0, 3), l: "γ" }];
  const mark = (c: number, p: number, label: string, color?: "accent") => items.push(arcMark(corners[c], polar(corners[c], 3, dirs[p]), polar(corners[c], 3, dirs[(p + 1) % 4]), label, { color }));
  mark(given.c, given.p, `${sizes[given.p]}°`);
  targets.forEach((t) => mark(t.c, t.p, t.l, "accent"));
  const CTX = pick(rng, ["Zwei Paare paralleler Gleise kreuzen sich.", "Die vier Geraden bilden ein Parallelogramm.", "Zwei Paare paralleler Wege kreuzen sich im Park."]);
  return {
    intro: [text(`${CTX} Es gilt g ∥ h und k ∥ l.`)],
    steps: [{ ...step(
      "Berechne β und γ.",
      [figure(items, { margin: 1.5 }), NOT_TO_SCALE, text(...targets.flatMap((t, k) => [k ? "   " : "", `${t.l} = `, angGap(sizes[t.p], [card(180 - sizes[t.p], "Vergleiche die Lage des Winkels mit der Lage des gegebenen Winkels.", { tag: "Winkelpaar" })])]))],
      `Gehe vom gegebenen ${sizes[given.p]}° mit Stufen- oder Wechselwinkeln zu β. Dann weiter zu γ: Welche Winkel sind gleich groß?`,
      targets.map((t) => `${t.l} = ${sizes[t.p]}°`).join(", ") + `. An jeder der vier Kreuzungen treffen dieselben zwei Richtungen aufeinander, darum ist jeder Winkel ${a}° oder ${180 - a}°. Vom gegebenen Winkel geht man mit Stufen- oder Wechselwinkeln an g ∥ h zur nächsten Kreuzung und mit denselben Winkeln an k ∥ l weiter zur übernächsten.`,
    ), hintRetry: `Vom gegebenen ${sizes[given.p]}° aus: Daneben liegt 180° − ${sizes[given.p]}° = ${180 - sizes[given.p]}°, gegenüber ${sizes[given.p]}°. Trage beide mit Stufen- und Wechselwinkeln weiter.` }],
    context: "zwei paare",
  };
}

// parallel-pruefen-winkel -----------------------------------------------------

function parallelPruefen(level: Level, rng: Rng): Draft {
  let x = 0;
  do x = randInt(rng, 40, 140); while (Math.abs(x - 90) < 6);
  const dp = randInt(rng, -8, 8);
  let pS = randInt(rng, 0, 3);
  const sizes = crossSizes(x);
  if (level <= 2) {
    const parallel = rng() < 0.5;
    const off = parallel ? 0 : (rng() < 0.5 ? -1 : 1) * randInt(rng, 1, 5);
    let pT = pS, rel = "Stufenwinkel";
    if (level === 2) {
      if (rng() < 0.5) { pT = (pS + 2) % 4; rel = "Wechselwinkel"; }
      else { pS = randInt(rng, 0, 1); pT = pS === 0 ? 3 : 2; rel = "Nachbarwinkel"; } // beide zwischen g und h, auf derselben Seite von t
    }
    const vS = sizes[pS];
    // Winkel bei T: bei Parallelität wie berechnet, sonst verstellt
    const needT = rel === "Nachbarwinkel" ? 180 - vS : vS;
    const vT = needT + off;
    // Richtung von h so, dass der Winkel bei T stimmt: Positionsgröße bei T = vT
    const xT = pT % 2 === 0 ? vT : 180 - vT; // Größe an Position 0 bei T
    const hDir = dp + x - xT;
    const labelsS = [0, 1, 2, 3].map((i) => (i === pS ? `${vS}°` : null));
    const labelsT = [0, 1, 2, 3].map((i) => (i === pT ? `${vT}°` : null));
    const items = parallelFig(dp, x, labelsS, labelsT, [], [], hDir);
    return {
      intro: [text("Die Winkelangaben sind genau, nicht gemessen.")],
      steps: [step(
        "Sind die Geraden g und h parallel?",
        [figure(items, { margin: 1.8 }), text("g und h sind ", selM(["parallel", "nicht parallel"], parallel ? 0 : 1, {
          [parallel ? 1 : 0]: parallel
            ? (rel === "Nachbarwinkel" ? "Zusammen ergeben die beiden Winkel genau 180°. Was folgt daraus für die Geraden?" : "Die beiden Winkel sind gleich groß. Was folgt daraus für die Geraden?")
            : (rel === "Nachbarwinkel" ? `Vergleiche genau: ${vS}° und ${vT}° ergeben zusammen nicht 180°.` : `Vergleiche genau: ${vS}° und ${vT}° sind nicht gleich groß.`),
        }), ".")],
        rel === "Nachbarwinkel"
          ? `Prüfe die Lage: Sind ${vS}° und ${vT}° Nachbarwinkel? Ergeben sie zusammen 180°, sind die Geraden parallel.`
          : `Prüfe die Lage: Sind ${vS}° und ${vT}° ${rel}? Gleich große ${rel} bedeuten parallele Geraden, verschiedene nicht.`,
        rel === "Nachbarwinkel"
          ? `Die Nachbarwinkel ergeben ${vS}° + ${vT}° = ${vS + vT}°${parallel ? " – genau 180°, also parallel." : " – nicht 180°, also nicht parallel."}`
          : `Die ${rel} sind ${parallel ? "gleich groß, also sind g und h parallel" : `verschieden groß (${vS}° und ${vT}°), also nicht parallel`}.`,
      )],
    };
  }
  // Stufe 3: welcher Winkel wäre nötig?
  const vS = sizes[pS];
  const partner = pS === 0 ? 3 : pS === 1 ? 2 : -1; // Nachbarwinkel nur zwischen g und h
  const pT = pick(rng, [pS, (pS + 2) % 4, ...(partner >= 0 ? [partner] : [])]);
  const same = pT === pS || pT === (pS + 2) % 4;
  const need = same ? vS : 180 - vS;
  const off = (rng() < 0.5 ? -1 : 1) * randInt(rng, 2, 9);
  const vT = need + off;
  const xT = pT % 2 === 0 ? vT : 180 - vT;
  const hDir = dp + x - xT;
  const labelsS = [0, 1, 2, 3].map((i) => (i === pS ? `${vS}°` : null));
  const labelsT = [0, 1, 2, 3].map((i) => (i === pT ? `${vT}°` : null));
  const items = parallelFig(dp, x, labelsS, labelsT, [], ["accent", "accent", "accent", "accent"], hDir, true);
  const relName = pT === pS ? "Stufenwinkel" : pT === (pS + 2) % 4 ? "Wechselwinkel" : "Nachbarwinkel";
  return {
    intro: [text(`Die Gerade h soll um T gedreht werden, bis sie parallel zu g ist.`)],
    steps: [{ ...step(
      `Wie groß muss dann der Winkel bei T sein, der jetzt ${vT}° groß ist?`,
      [figure(items, { margin: 1.8 }), text("Er muss ", angGap(need, [mistake(180 - need, "Prüfe die Lage: Stufen- und Wechselwinkel sind gleich groß, Nachbarwinkel ergänzen sich zu 180°."), mistake(vT, "Der Winkel muss sich ändern.")]), " groß sein.")],
      `Der Winkel bei T ist jetzt ${vT}° groß. Vergleiche seine Lage mit dem Winkel ${vS}° bei S.`,
      same ? `Der Winkel bei T und der Winkel bei S sind ${relName}, also muss er ${vS}° groß sein.` : `Der Winkel bei T liegt auf derselben Seite von t wie ${vS}° (Nachbarwinkel), also 180° − ${vS}° = ${need}°.`,
    ), hintRetry: same ? `Der gesuchte Winkel und ${vS}° sind ${relName}. Prüfe, was diese Lage für ihre Größen bedeutet.` : `Der gesuchte Winkel und ${vS}° sind Nachbarwinkel, sie liegen zwischen g und h auf derselben Seite von t. Prüfe, was das für ihre Größen bedeutet.` }],
  };
}

// ===========================================================================
// Streifzug: Definition und Satz
// ===========================================================================

function definitionSatz(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    // Definitionen und Sätze in gemischter Form – das Wort „heißt“ ist kein sicheres Erkennungszeichen
    const D1 = [
      "Nebenwinkel nennt man zwei Winkel an einer Geradenkreuzung, die einen Schenkel gemeinsam haben und deren andere Schenkel eine Gerade bilden.",
      "Zwei Winkel, die sich an einer Geradenkreuzung gegenüberliegen, sind Scheitelwinkel.",
      "Ein rechter Winkel ist ein Winkel von 90°.",
      "Stufenwinkel sind Winkel in gleicher Lage an zwei Geraden, die von einer dritten Geraden geschnitten werden.",
      "Ein überstumpfer Winkel ist ein Winkel, der größer als 180° und kleiner als 360° ist.",
      "Zwei Geraden heißen parallel, wenn sie überall denselben Abstand haben.",
      "Ein Winkel von 180° heißt gestreckter Winkel.",
    ];
    const S1 = [
      "Nebenwinkel ergänzen sich zu 180°.",
      "Scheitelwinkel sind gleich groß.",
      "An geschnittenen Parallelen sind Stufenwinkel gleich groß.",
      "Wechselwinkel an geschnittenen Parallelen sind gleich groß.",
      "Sind zwei Stufenwinkel gleich groß, heißt das: Die beiden Geraden sind parallel.",
      "Zwei Nebenwinkel können nicht beide stumpf sein.",
      "Ist an einer Geradenkreuzung ein Winkel ein rechter Winkel, so sind alle vier Winkel rechte Winkel.",
    ];
    const D2 = [
      "Ein Rechteck ist ein Viereck mit vier rechten Winkeln.",
      "Ein Viereck mit vier gleich langen Seiten heißt Raute.",
      "Ein Parallelogramm ist ein Viereck, in dem gegenüberliegende Seiten parallel sind.",
      "Eine natürliche Zahl mit genau zwei Teilern heißt Primzahl.",
      "Gerade Zahlen sind die Zahlen, die durch 2 teilbar sind.",
      "Ein Trapez ist ein Viereck mit mindestens einem Paar paralleler Seiten.",
      "Ein Quadrat ist ein Rechteck mit vier gleich langen Seiten.",
    ];
    const S2 = [
      "In jedem Rechteck sind die Diagonalen gleich lang.",
      "In jeder Raute stehen die Diagonalen senkrecht aufeinander.",
      "Im Parallelogramm sind gegenüberliegende Winkel gleich groß.",
      "Jede durch 6 teilbare Zahl ist auch durch 3 teilbar.",
      "Eine Zahl ist durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.",
      "Die Summe zweier gerader Zahlen ist gerade.",
      "Ist eine Zahl durch 4 teilbar, heißt das, dass sie auch gerade ist.",
    ];
    const [D, S] = level === 1 ? [D1, S1] : [D2, S2];
    const nD = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, D, nD).map((t) => ({ t, d: true })), ...sample(rng, S, 4 - nD).map((t) => ({ t, d: false }))]);
    return {
      steps: [step(
        "Ist die Aussage eine Definition oder ein Satz?",
        [{ t: "table", head: [["Aussage"], ["Art"]], rows: rows.map((r) => [[r.t], [selM(["Definition", "Satz"], r.d ? 0 : 1, {
          [r.d ? 1 : 0]: r.d ? "Hier wird ein Begriff festgelegt, wie man etwas nennt – dafür gibt es nichts zu beweisen."
            : /heißt das/.test(r.t) ? "„heißt das“ leitet hier eine Folgerung ein – es wird kein neuer Begriff festgelegt, sondern etwas behauptet."
              : "Hier wird nichts festgelegt, sondern etwas behauptet, das man begründen muss.",
        })]]) }],
        "Prüfe die erste Aussage. Wird dort ein Begriff festgelegt wie bei „nennt man“ oder etwas behauptet?",
        rows.map((r) => `${r.d ? "Definition" : "Satz"}: ${r.t}`).join(" · "),
      )],
    };
  }
  const who = pick(rng, NAMES);
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const pairs = [
      () => { const a = randInt(rng, 35, 80); return [`zwei Scheitelwinkel: ${a}° und ${a + pick(rng, [-2, -1, 1, 2])}°`, "Scheitelwinkel sind also nicht immer gleich groß."]; },
      () => { const a = randInt(rng, 40, 130); return [`zwei Nebenwinkel: ${a}° und ${180 - a + pick(rng, [-2, -1, 1, 2])}°`, "Nebenwinkel ergeben also nicht immer 180°."]; },
      () => { const a = randInt(rng, 40, 130); return [`an zwei geschnittenen Parallelen zwei Stufenwinkel: ${a}° und ${a + pick(rng, [-2, -1, 1, 2])}°`, "Der Stufenwinkelsatz stimmt nicht."]; },
    ];
    const [what, claim] = pick(rng, pairs)();
    const correct = pick(rng, ["Nein: Die Abweichung ist ein Messfehler. Der Satz ist begründet.", "Nein: Kleine Abweichungen kommen beim Messen immer vor.", "Nein: Ein Satz gilt, weil er begründet ist – nicht wegen Messungen."]);
    return {
      intro: [text(`${who} misst ${what}. ${who} sagt: „${claim}“`)],
      steps: [step("Hat die Messung den Satz widerlegt?", [withCards(single(rng, correct, ["Ja: Schon eine Abweichung von 1° widerlegt den Satz.", "Ja: Der Satz gilt nur, wenn man ganz genau zeichnet.", "Nein: Man muss so lange messen, bis beide Werte gleich sind."]), (o) => ({
      "Ja: Schon eine Abweichung von 1° widerlegt den Satz.": "Messungen sind nie ganz genau. Ein Satz gilt, weil er begründet ist – eine kleine Abweichung widerlegt ihn nicht.",
      "Ja: Der Satz gilt nur, wenn man ganz genau zeichnet.": "Ein Satz gilt unabhängig davon, wie genau man zeichnet: Er ist begründet, nicht gemessen.",
      "Nein: Man muss so lange messen, bis beide Werte gleich sind.": "Man misst nicht so lange, bis es passt. Der Satz ist durch Begründung sicher, Abweichungen sind Messfehler.",
    } as Record<string, string>)[o])], `Die Messung ergab ${what}. Sind die wenigen Grad Unterschied ein Messfehler oder ein Gegenbeweis?`, "Ein Satz wird mit bekannten Sätzen begründet, nicht durch Messen. Kleine Abweichungen sind Messfehler.")],
      context: "messung klein",
    };
  }
  if (kind === 1) {
    const a = randInt(rng, 40, 80), b = a + randInt(rng, 20, 40);
    return {
      intro: [text(`${who} zeichnet zwei Geraden g und h und eine dritte Gerade, die beide schneidet. ${who} misst zwei Stufenwinkel: ${a}° und ${b}°. ${who} sagt: „Der Stufenwinkelsatz stimmt nicht.“`)],
      steps: [step("Was ist hier los?", [withCards(single(rng, "Die Geraden sind nicht parallel – dann gilt der Satz gar nicht.", ["Das ist ein Messfehler, der Satz gilt trotzdem hier.", "Der Stufenwinkelsatz ist damit widerlegt worden.", "Stufenwinkel sind nie gleich groß, das ist normal so."]), (o) => ({
      "Das ist ein Messfehler, der Satz gilt trotzdem hier.": `Ein Unterschied von ${b - a}° ist zu groß für einen Messfehler.`,
      "Der Stufenwinkelsatz ist damit widerlegt worden.": "Der Satz gilt nur für Parallelen – prüfe, ob g ∥ h gilt.",
      "Stufenwinkel sind nie gleich groß, das ist normal so.": "An Parallelen sind Stufenwinkel gleich groß – das sagt der Satz. Prüfe, ob seine Voraussetzung hier erfüllt ist.",
    } as Record<string, string>)[o])], `Die Winkel sind ${a}° und ${b}° groß. Prüfe zuerst: Sind g und h parallel?`, `Bei ${b - a}° Unterschied ist das kein Messfehler: g und h sind nicht parallel. Der Satz gilt nur für geschnittene Parallelen.`)],
      context: "voraussetzung",
    };
  }
  const n = randInt(rng, 3, 5);
  const CLAIMS = [
    [`In ${n} Dreiecken, die ${who} gezeichnet hat, ist jeweils ein Winkel stumpf.`, "Jedes Dreieck hat einen stumpfen Winkel."],
    [`${who} hat ${n} Vierecke mit vier rechten Winkeln gezeichnet. Bei allen waren die vier Seiten gleich lang.`, "Jedes Viereck mit vier rechten Winkeln hat vier gleich lange Seiten."],
    [`${who} hat ${n} Geradenkreuzungen gezeichnet. Überall war ein Winkel kleiner als 60°.`, "An jeder Geradenkreuzung gibt es einen Winkel unter 60°."],
  ];
  const [what, claim] = pick(rng, CLAIMS);
  return {
    intro: [text(`${what} ${who} sagt: „${claim}“`)],
    steps: [step(`Hat ${who} damit bewiesen, dass die Aussage immer stimmt?`, [withCards(single(rng, "Nein: Beispiele beweisen nichts – ein Gegenbeispiel reicht.", ["Ja: Wenn es in mehreren Beispielen klappt, gilt es.", "Ja: Mit mehr als drei Beispielen ist es bewiesen.", "Nein: Man hätte die Winkel genauer messen müssen."]), (o) => ({
      "Ja: Wenn es in mehreren Beispielen klappt, gilt es.": "Mehrere Beispiele zeigen nur, dass es dort klappt. Ein Gegenbeispiel genügt, um eine Aussage zu widerlegen.",
      "Ja: Mit mehr als drei Beispielen ist es bewiesen.": "Auch viele Beispiele sind kein Beweis – es könnte noch ein Gegenbeispiel geben.",
      "Nein: Man hätte die Winkel genauer messen müssen.": "Genaueres Messen ändert nichts: Beispiele beweisen keine Aussage für alle Fälle.",
    } as Record<string, string>)[o])], `Gibt es zu den ${n} Beispielen noch einen Fall, der anders ausgeht?`, "Ein paar Beispiele beweisen keinen Satz. Hier gibt es sogar Gegenbeispiele, also ist die Aussage falsch.")],
    context: "beispiele",
  };
}

function begruendungOrdnen(level: Level, rng: Rng): Draft {
  const REASONS = ["Nebenwinkel", "Scheitelwinkel", "Stufenwinkel", "Wechselwinkel"];
  /** Rückmeldung zur gewählten (falschen) Winkelart: erklärt nur, was diese Art verlangt */
  const REASON_CARD: Record<string, string> = {
    "Nebenwinkel": "Nebenwinkel liegen an derselben Kreuzung direkt nebeneinander. Prüfe, ob das hier zutrifft.",
    "Scheitelwinkel": "Scheitelwinkel liegen sich an derselben Kreuzung gegenüber. Prüfe, ob das hier zutrifft.",
    "Stufenwinkel": "Stufenwinkel liegen an zwei verschiedenen Kreuzungen an gleicher Stelle. Prüfe, ob das hier zutrifft.",
    "Wechselwinkel": "Wechselwinkel liegen an zwei verschiedenen Kreuzungen gegenüber. Prüfe, ob das hier zutrifft.",
  };
  const reason = (rng2: Rng, k: number): Inline => selS(rng2, REASONS[k], REASONS, (o) => REASON_CARD[o]);
  const SORT_HINT = (n: number) => `Beginne mit der Zeile, die nur Gegebenes nennt. Welche der ${n} Zeilen ist das?`;
  const SORT_HINT3 = (n: number) => `Welche der ${n} Zeilen beschreibt zuerst die Hilfslinie?`;
  const sorter = (cards: string[]) => sortNode(rng, cards.map((t, k) => ({ text: t, key: k })), true, "erster Schritt zuerst");
  if (level === 1) {
    const perm = shuffle(rng, ["α", "β", "γ", "δ"]);
    const { d1, d2 } = randomCrossing(rng);
    const items = crossingFig([0, 0], d1, d2, 6, perm);
    const i = randInt(rng, 0, 3);
    const a = perm[i], c = perm[(i + 2) % 4], b = perm[(i + pick(rng, [1, 3])) % 4];
    const variant = randInt(rng, 0, 2);
    const second = variant === 0
      ? step("Warum gilt der zweite Schritt?", [text(`${a} + ${b} = 180°, weil ${a} und ${b} `, reason(rng, 0), " sind.")], `Wie liegen ${a} und ${b} an der Kreuzung zueinander: nebeneinander oder gegenüber?`, `${a} und ${b} sind Nebenwinkel, sie ergänzen sich zu 180°.`)
      : variant === 1
        ? step("Warum gilt der dritte Schritt?", [text(`${a} + ${b} = ${b} + ${c}, weil beide Summen `, selS(rng, "180° ergeben", ["360° ergeben", "90° ergeben"], () => "Zwei Nebenwinkel bilden zusammen einen gestreckten Winkel. Was steht im zweiten Schritt?"), ".")], `Im zweiten Schritt stehen ${a} + ${b} und ${b} + ${c}. Was haben beide Summen gemeinsam?`, `Beide Summen sind 180°: ${a} + ${b} = 180° und ${b} + ${c} = 180°. Also sind sie gleich.`)
        : step(`Warum darf man im letzten Schritt ${b} weglassen?`, [text(`${b} darf weggelassen werden, weil ${b} `, selS(rng, "auf beiden Seiten als Summand steht", ["genau 90° groß ist", "kleiner als die anderen Winkel ist"], () => `Wie groß ${b} ist, spielt hier keine Rolle. Entscheidend ist, wo ${b} in der Gleichung steht.`), ".")], `Wo steht ${b} in den beiden Summen ${a} + ${b} und ${b} + ${c}?`, `${b} steht links und rechts als Summand. Nimmt man auf beiden Seiten dasselbe weg, bleibt die Gleichheit: ${a} = ${c}.`);
    const cards = [
      `Gegeben: ${a} und ${c} sind Scheitelwinkel.`,
      `${a} + ${b} = 180° und ${b} + ${c} = 180°.`,
      `Also ${a} + ${b} = ${b} + ${c}.`,
      `Auf beiden Seiten ${b} weglassen: ${a} = ${c}.`,
    ];
    return {
      intro: [text(`Begründe den Scheitelwinkelsatz: ${a} = ${c}.`)],
      steps: [
        { ...step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [figure(items, { margin: 2 }), sorter(cards)], "Womit beginnt jede Begründung: mit dem, was gegeben ist, oder mit dem, was man zeigen will?", cards.join(" ")), hintRetry: `Das Ergebnis ${a} = ${c} steht ganz am Schluss. Welche Zeile sagt nur, was schon bekannt ist, und braucht keine andere?` },
        second,
      ],
    };
  }
  if (level === 2) {
    const { x, dp } = parallelSetup(rng);
    const p = randInt(rng, 0, 3);
    const flipped = rng() < 0.5; // Reihenfolge der beiden Begründungen (die Aufgabe fragt nicht immer zuerst nach den Stufenwinkeln)
    const swap2 = <T,>(list: T[]): T[] => (flipped ? [...list].reverse() : list);
    if (rng() < 0.5) {
      // über Stufen- und Scheitelwinkel
      const labelsS = [0, 1, 2, 3].map((i) => (i === p ? "α" : null));
      const labelsT = [0, 1, 2, 3].map((i) => (i === p ? "α′" : i === (p + 2) % 4 ? "γ′" : null));
      const items = parallelFig(dp, x, labelsS, labelsT);
      const cards = ["Gegeben: g ∥ h.", "α′ = α.", "Also γ′ = α, denn γ′ = α′."];
      return {
        intro: [text("Begründe den Wechselwinkelsatz: γ′ = α.")],
        steps: [
          { ...step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [figure(items, { margin: 1.8 }), sorter(cards)], SORT_HINT(cards.length), cards.join(" ")), hintRetry: "Die erste Zeile darf keine andere Zeile voraussetzen. Prüfe, welche Zeile ohne Vorbedingung auskommt." },
          step("Ergänze die Begründungen.", swap2([text("α′ = α, weil α und α′ ", reason(rng, 2), " an Parallelen sind."), text("γ′ = α′, weil γ′ und α′ ", reason(rng, 1), " sind.")]), "Wo liegt α′ im Vergleich zu α? Wo liegt γ′ im Vergleich zu α′?", "α und α′ sind Stufenwinkel, α′ und γ′ sind Scheitelwinkel."),
        ],
        context: "wechsel über stufen",
      };
    }
    // über Nebenwinkel und Stufenwinkel
    const q = (p + 1) % 4;
    const labelsS = [0, 1, 2, 3].map((i) => (i === p ? "α" : i === q ? "β" : null));
    const labelsT = [0, 1, 2, 3].map((i) => (i === q ? "β′" : i === (p + 2) % 4 ? "γ′" : null));
    const items = parallelFig(dp, x, labelsS, labelsT);
    const cards = ["Gegeben: g ∥ h.", "α + β = 180°.", "Also α + β′ = 180°, denn β′ = β.", "Also γ′ = α, denn auch γ′ + β′ = 180°."];
    return {
      intro: [text("Begründe den Wechselwinkelsatz: γ′ = α.")],
      steps: [
        { ...step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [figure(items, { margin: 1.8 }), sorter(cards)], SORT_HINT(cards.length), cards.join(" ")), hintRetry: "Die erste Zeile darf keine andere Zeile voraussetzen. Prüfe, welche Zeile ohne Vorbedingung auskommt." },
        step("Ergänze die Begründungen.", swap2([text("β′ = β, weil β und β′ ", reason(rng, 2), " an Parallelen sind."), text("γ′ + β′ = 180°, weil γ′ und β′ ", reason(rng, 0), " sind.")]), "Wo liegt β′ im Vergleich zu β? Wie liegen γ′ und β′ zueinander?", "β und β′ sind Stufenwinkel, γ′ und β′ sind Nebenwinkel."),
      ],
      context: "wechsel über neben",
    };
  }
  // Stufe 3: Winkelsumme im Dreieck – Parallele durch C (Wechselwinkel) oder durch B (Stufen- und Wechselwinkel)
  let a = 0, b = 0;
  do { a = randInt(rng, 40, 80); b = randInt(rng, 40, 80); } while (a + b > 150);
  const P = triangleFromAngles(a, b, 10);
  const [A, B, C] = P;
  if (rng() < 0.5) {
    const L = polar(C, 6, 180), R = polar(C, 6, 0);
    const items: FigureItem[] = [
      poly(P), pt(A, "A"), pt(B, "B"), pt(C, "C"),
      seg(L, R, { color: "accent" }), txt(polar(R, 0.8, 0), "p"),
      arcMark(A, B, C, "α"), arcMark(B, C, A, "β"), arcMark(C, A, B, "γ", { r: 1.1 }),
      arcMark(C, L, A, "α′", { color: "accent", r: 1.8 }), arcMark(C, B, R, "β′", { color: "coral", r: 1.8 }),
    ];
    const cards = [
      "Zeichne durch C die Parallele p zu AB.",
      "An p liegen bei C die Winkel α′, γ und β′: α′ + γ + β′ = 180°.",
      "Ersetze in dieser Gleichung α′ durch α und β′ durch β.",
      "Also ist α + β + γ = 180°.",
    ];
    return {
      intro: [text("Begründe: In jedem Dreieck ist α + β + γ = 180°.")],
      steps: [
        { ...step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [figure(items, { margin: 1.8 }), sorter(cards)], SORT_HINT3(cards.length), cards.join(" ")), hintRetry: "Die erste Zeile darf keine andere Zeile voraussetzen. Prüfe, welche Zeile ohne Vorbedingung auskommt." },
        step("Ergänze die Begründungen.", [text("α′ = α, weil sie ", reason(rng, 3), " an Parallelen sind."), text("α′ + γ + β′ = 180°, weil die drei Winkel einen ", selS(rng, "gestreckten Winkel", ["rechten Winkel", "Vollwinkel"], (o) => (o === "rechten Winkel" ? "Ein rechter Winkel misst 90°. Die drei Winkel liegen alle auf einer Seite der Geraden p." : "Ein Vollwinkel geht ganz um einen Punkt herum. Die drei Winkel liegen nur auf einer Seite der Geraden p.")), " bilden.")], "Wo liegt α′ im Vergleich zu α? Was bilden die drei Winkel bei C zusammen?", "α und α′ sind Wechselwinkel. Die drei Winkel bei C liegen an der Geraden p: gestreckter Winkel."),
      ],
      context: "summe über C",
    };
  }
  const E = polar(B, 5, 0);
  const up: Pt = [C[0] - A[0], C[1] - A[1]];
  const len = Math.hypot(up[0], up[1]);
  const Pp: Pt = [B[0] + (up[0] / len) * 6, B[1] + (up[1] / len) * 6];
  const items: FigureItem[] = [
    poly(P), pt(A, "A"), pt(B, "B"), pt(C, "C"),
    seg(B, E, { dashed: true }), seg(B, Pp, { color: "accent" }), txt(polar(Pp, 0.8, dirOf(B, Pp)), "p"),
    arcMark(A, B, C, "α"), arcMark(B, C, A, "β", { r: 1.1 }), arcMark(C, A, B, "γ"),
    arcMark(B, E, Pp, "α′", { color: "accent", r: 1.8 }), arcMark(B, Pp, C, "γ′", { color: "coral", r: 2.3 }),
  ];
  const cards = [
    "Verlängere AB über B hinaus und zeichne durch B die Parallele p zu AC.",
    "Bei B liegen an der Verlängerung die Winkel β, γ′ und α′: β + γ′ + α′ = 180°.",
    "Ersetze in dieser Gleichung α′ durch α und γ′ durch γ.",
    "Also ist α + β + γ = 180°.",
  ];
  return {
    intro: [text("Begründe: In jedem Dreieck ist α + β + γ = 180°.")],
    steps: [
      { ...step("Bringe die Schritte der Begründung in die richtige Reihenfolge.", [figure(items, { margin: 1.8 }), sorter(cards)], SORT_HINT3(cards.length), cards.join(" ")), hintRetry: "Die erste Zeile darf keine andere Zeile voraussetzen. Prüfe, welche Zeile ohne Vorbedingung auskommt." },
      step("Ergänze die Begründungen.", [text("α′ = α, weil sie ", reason(rng, 2), " an Parallelen sind."), text("γ′ = γ, weil sie ", reason(rng, 3), " an Parallelen sind.")], "Wo liegt α′ im Vergleich zu α, wo γ′ im Vergleich zu γ?", "α und α′ sind Stufenwinkel (an AB), γ und γ′ sind Wechselwinkel (an BC)."),
    ],
    context: "summe über B",
  };
}

// ===========================================================================
// 6.3 Winkelsumme im Dreieck
// ===========================================================================

function randTriangle(rng: Rng, stepSize: number, min = 20): [number, number, number] {
  for (;;) {
    const a = randStep(rng, min, 130, stepSize), b = randStep(rng, min, 130, stepSize);
    const c = 180 - a - b;
    if (c >= min) return [a, b, c];
  }
}

function dritterWinkel(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const g = ["α", "β", "γ"];
    const rightTurn = level === 2 && rng() < 0.5;
    let angles: [number, number, number];
    let u: number;
    let rightIdx = -1;
    if (rightTurn) {
      const a = randStep(rng, 15, 65, 5);
      angles = shuffle(rng, [90, a, 90 - a]) as [number, number, number];
      rightIdx = angles.indexOf(90);
      u = pick(rng, [0, 1, 2].filter((i) => i !== rightIdx));
    } else {
      angles = randTriangle(rng, level === 1 ? 10 : 1);
      u = randInt(rng, 0, 2);
    }
    const labels = angles.map((v, i) => (i === u ? g[i] : i === rightIdx ? null : `${v}°`));
    const { items, P } = triSketch(rng, angles, labels, ["A", "B", "C"], rightIdx >= 0);
    if (rightIdx >= 0) items.push(rightMark(P[rightIdx], P[(rightIdx + 1) % 3], P[(rightIdx + 2) % 3]));
    const known = angles.filter((_, i) => i !== u);
    return {
      steps: [{ ...step(
        `Berechne ${g[u]}.`,
        [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[u]} = `, angGap(angles[u], [card(360 - known[0] - known[1], TRI_180, { tag: "Winkelsumme" }), card(known[0] + known[1], "Das ist die Summe der beiden gegebenen Winkel. Wie viel fehlt noch bis 180°?", { tag: "Winkelsumme" }), card(180 - known[0], "Ziehe beide gegebenen Winkel ab.", { tag: "Winkelsumme" }), card(180 - known[1], "Ziehe beide gegebenen Winkel ab.", { tag: "Winkelsumme" })]))],
        `Bekannt sind ${known[0]}° und ${known[1]}°. Wie viel fehlt bis zur Winkelsumme 180°?`,
        `${g[u]} = 180° − ${known[0]}° − ${known[1]}° = ${angles[u]}°`,
      ), hintRetry: sumRetry(known, angles[u]) }],
    };
  }
  // Stufe 3: Dreieck mit Teilstrecke CD
  for (let attempt = 0; attempt < 200; attempt++) {
    const [a, b, c] = randTriangle(rng, 1, 30);
    if (c < 60) continue;
    const c1 = randInt(rng, 15, c - 15);
    const c2 = c - c1;
    const P = triangleFromAngles(jitter(rng, a, 25, 120), jitter(rng, b, 25, 120), 10);
    const [A, B, C] = P;
    // D auf AB: Richtung von C mit Winkel c1 von CA aus
    const dA = dirOf(C, A), dB = dirOf(C, B);
    const cc = mod360(dB - dA) <= 180 ? 1 : -1;
    const sweep = angleAt(C, A, B) * (c1 / c);
    const hit = intersect(C, unit(dA + cc * sweep), A, [B[0] - A[0], B[1] - A[1]]);
    if (!hit) continue;
    const D = hit.at;
    const items: FigureItem[] = [poly(P), seg(C, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), arcMark(A, B, C, `${a}°`, { color: "muted" }), arcMark(B, C, A, `${b}°`, { color: "muted" }), arcMark(C, A, D, `${c1}°`, { color: "muted", r: 1.6 }), arcMark(C, D, B, "ε", { color: "accent", r: 1.6 })];
    return {
      steps: [
        { ...step("Wie groß ist der ganze Winkel γ bei C im Dreieck ABC?", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("γ = ", angGap(c, [card(360 - a - b, TRI_180, { tag: "Winkelsumme" })]))], `Im Dreieck ABC sind ${a}° und ${b}° bekannt. Wie viel bleibt für γ?`, `γ = 180° − ${a}° − ${b}° = ${c}°`), hintRetry: sumRetry([a, b], c) },
        { ...step("Berechne ε.", [figure(items, { margin: 1.6 }), text("ε = ", angGap(c2, [card(c1, "ε ist der andere Teil von γ.", { tag: "Winkelteile" })]))], `γ ist in zwei Teile geteilt, einer ist ${c1}° groß. Wie groß ist der andere?`, `ε = ${c}° − ${c1}° = ${c2}°`), hintRetry: `Der ganze Winkel γ ist ${c}° groß, davon kennst du ${c1}°. Ziehe ${c1}° von ${c}° ab.` },
        step(
          "Warum kann man γ aus α und β berechnen?",
          [text(selM([
            "Weil die drei Innenwinkel im Dreieck ABC zusammen 180° ergeben.",
            "Weil die drei Innenwinkel im Dreieck ABC zusammen 360° ergeben.",
            "Weil die Winkel α und β zusammen immer 90° ergeben.",
          ], 0, {
            1: "Die Winkelsumme im Dreieck ist 180°, nicht 360°. Prüfe, was dann für γ übrig bleibt.",
            2: "α und β ergeben nicht immer 90°. Nutze die feste Summe 180° der drei Innenwinkel.",
          }))],
          `Im Dreieck ABC sind ${a}° und ${b}° bekannt. Welche Summe ergeben α, β und γ zusammen?`,
          "Im Dreieck ABC gilt α + β + γ = 180°, deshalb ist γ = 180° − α − β.",
        ),
      ],
    };
  }
  return dritterWinkel(2, rng);
}

// dreieck-winkel-moeglich -----------------------------------------------------

const EXISTS = ["Es gibt ein solches Dreieck.", "Es gibt kein solches Dreieck."];

function winkelMoeglich(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ok = rng() < 0.5;
    let v: number[] = [];
    if (ok) v = randTriangle(rng, 5);
    else { for (;;) { v = [randStep(rng, 20, 120, 5), randStep(rng, 20, 120, 5), randStep(rng, 20, 120, 5)]; const s = v[0] + v[1] + v[2]; if (s !== 180 && Math.abs(s - 180) <= 40) break; } }
    const s = v[0] + v[1] + v[2];
    return {
      intro: [text(`Gegeben sind die Winkel α = ${v[0]}°, β = ${v[1]}° und γ = ${v[2]}°.`)],
      steps: [
        { ...step("Wie groß sind die drei Winkel zusammen?", [text("α + β + γ = ", angGap(s))], `Wie viel ergeben ${v[0]}°, ${v[1]}° und ${v[2]}° zusammen?`, `${v[0]}° + ${v[1]}° + ${v[2]}° = ${s}°`), hintRetry: `${v[0]}° + ${v[1]}° = ${v[0] + v[1]}°. Addiere dazu noch ${v[2]}°.` },
        step("Gibt es ein Dreieck mit diesen Winkeln?", [text(selM(EXISTS, ok ? 0 : 1, { [ok ? 1 : 0]: ok ? "Die drei Winkel ergeben zusammen genau 180°. Vergleiche das mit der Winkelsumme im Dreieck." : `Die drei Winkel ergeben zusammen ${s}°, nicht 180°. Vergleiche das mit der Winkelsumme im Dreieck.` }))], `Vergleiche ${v[0]}° + ${v[1]}° + ${v[2]}° mit 180°.`, ok ? "Die Summe ist 180°, also gibt es ein solches Dreieck." : `Die Summe ist ${s}°, nicht 180°. Es gibt kein solches Dreieck.`),
      ],
    };
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 3000; attempt++) {
      const tris = [randTriangle(rng, 5), randTriangle(rng, 5), randTriangle(rng, 5)];
      const all = tris.flat();
      if (new Set(all).size !== 9) continue;
      const anchors = tris.map((t) => t[0]);
      const loose = shuffle(rng, tris.flatMap((t) => t.slice(1)));
      // eindeutig? alle Zuordnungen der 6 Winkel zu den 3 Dreiecken (je 2) prüfen
      let solutions = 0;
      const assign = (i: number, used: number[][]) => {
        if (i === loose.length) { if (used.every((u, k) => u.length === 2 && anchors[k] + u[0] + u[1] === 180)) solutions++; return; }
        for (let k = 0; k < 3; k++) if (used[k].length < 2) { used[k].push(loose[i]); assign(i + 1, used); used[k].pop(); }
      };
      assign(0, [[], [], []]);
      if (solutions !== 1) continue; // genau eine Aufteilung
      const names = ["Dreieck 1", "Dreieck 2", "Dreieck 3"];
      const pairs = loose.map((v) => ({ left: deg(v), right: names[tris.findIndex((t) => t.slice(1).includes(v))] }));
      return {
        intro: [text(`Dreieck 1 hat einen Winkel von ${anchors[0]}°, Dreieck 2 einen von ${anchors[1]}° und Dreieck 3 einen von ${anchors[2]}°.`)],
        steps: [{ ...step(
          "Ordne jedem Winkel sein Dreieck zu. Jedes Dreieck bekommt zwei Winkel.",
          [withPairCards(matchNode(rng, pairs), (left, chosen) => { const anchor = anchors[names.indexOf(chosen)]; return `In ${chosen} ist schon ${anchor}° vergeben. Rechne, wie viel von 180° − ${anchor}° für die anderen beiden Winkel bleibt: Passt ${left} dazu?`; })],
          `In Dreieck 1 sind ${anchors[0]}° vergeben. Wie viel bleibt für die anderen beiden Winkel?`,
          tris.map((t, k) => `${names[k]}: ${t[0]}° + ${t[1]}° + ${t[2]}° = 180°`).join(" · "),
        ), hintRetry: `In Dreieck 1 sind ${anchors[0]}° vergeben, also bleiben ${180 - anchors[0]}° für die beiden anderen Winkel. Suche ein Paar, das zusammen diese Summe ergibt.` }],
      };
    }
  }
  // Stufe 3: Bedingungen – bei „ja“ und „nein“ gleich aufgebaut (immer zwei Schritte)
  const yes = rng() < 0.5;
  type Case = { cond: string; ask?: string; ans?: number; why: string; reason?: string; hint?: string; retry: string; retryAns?: string };
  const cases: Case[] = [];
  if (yes) {
    const a = randInt(rng, 30, 120), b = randInt(rng, 20, 150 - a);
    cases.push({ cond: `α = ${a}° und β = ${b}°`, ask: "γ", ans: 180 - a - b, why: `γ = 180° − ${a}° − ${b}° = ${180 - a - b}°`, retry: `${a}° + ${b}° = ${a + b}°. Vergleiche die Summe mit 180°.`, retryAns: sumRetry([a, b], 180 - a - b) });
    const a2 = randStep(rng, 20, 140, 2);
    cases.push({ cond: `α = ${a2}° und β = γ`, ask: "β", ans: (180 - a2) / 2, why: `β = γ = (180° − ${a2}°) : 2 = ${(180 - a2) / 2}°`, retry: `β und γ sind gleich groß. Zusammen sind sie 180° − ${a2}° = ${180 - a2}°.`, retryAns: `180° − ${a2}° = ${180 - a2}°. Halbiere diesen Rest, dann hast du β.` });
    const k = pick(rng, [2, 3, 4]); const c = randStep(rng, 30, 120, 5); const bb = (180 - c) / (k + 1);
    if (Number.isInteger(bb)) cases.push({ cond: `γ = ${c}° und α ist ${TIMES[k]} β`, ask: "β", ans: bb, why: `β ist 1 Teil, α sind ${k} Teile: zusammen ${k + 1} Teile = ${180 - c}°. 1 Teil = ${180 - c}° : ${k + 1} = ${bb}°, also β = ${bb}°.`, retry: `β ist 1 Teil, α sind ${k} Teile, zusammen ${k + 1} Teile. Von 180° bleiben nach Abzug von ${c}° noch ${180 - c}° für diese Teile.`, retryAns: `180° − ${c}° = ${180 - c}° bleiben für α und β zusammen. Teile diesen Rest durch ${k + 1}.` });
    if (rng() < 0.15) cases.push({ cond: "α = β = γ", ask: "α", ans: 60, why: "Alle drei Winkel sind gleich groß: 3 Teile = 180°, 1 Teil = 180° : 3 = 60°.", retry: "Alle drei Winkel sind gleich groß. Zusammen ergeben sie 180°, das sind drei gleiche Teile." });
  } else {
    const a = randInt(rng, 80, 100);
    cases.push({ cond: `α = ${a}° und β = ${180 - a}°`, why: "α + β = 180°: Für γ bliebe 0° übrig.", reason: "Für den dritten Winkel bliebe 0° übrig.", hint: `Addiere ${a}° und ${180 - a}°. Wie viel bleibt bis 180° übrig?`, retry: `${a}° + ${180 - a}° = 180°. Prüfe, was dann für den dritten Winkel übrig bleibt.` });
    const a3 = randInt(rng, 60, 130), b3 = randInt(rng, 181 - a3, 150);
    cases.push({ cond: `α = ${a3}° und β = ${b3}°`, why: `α + β = ${a3 + b3}° ist schon mehr als 180°.`, reason: "Zwei der Winkel sind zusammen schon größer als 180°.", hint: `Addiere ${a3}° und ${b3}°. Vergleiche die Summe mit 180°.`, retry: `${a3}° + ${b3}° = ${a3 + b3}°. Bleibt für γ dann noch etwas zwischen 0° und 180° übrig?` });
    const e = randInt(rng, 91, 110);
    cases.push({ cond: `β = γ = ${e}°`, why: `β + γ = ${2 * e}° ist schon mehr als 180°.`, reason: "Zwei stumpfe Winkel sind zusammen schon größer als 180°.", hint: `Addiere ${e}° und ${e}°. Vergleiche die Summe mit 180°.`, retry: `${e}° + ${e}° = ${2 * e}°. Bleibt für α dann noch etwas zwischen 0° und 180° übrig?` });
    const k = pick(rng, [2, 3]); const bnn = randInt(rng, Math.ceil(180 / (k + 1)), 80);
    cases.push({ cond: `β = ${bnn}° und α ist ${TIMES[k]} β`, why: `α = ${k * bnn}°, also α + β = ${(k + 1) * bnn}° – das ist nicht weniger als 180°.`, reason: "Zwei der Winkel sind zusammen schon 180° oder mehr.", hint: `α ist ${k}-mal so groß wie β = ${bnn}°. Wie groß ist α + β?`, retry: `${k} · ${bnn}° = ${k * bnn}° für α. Mit β sind α und β zusammen ${(k + 1) * bnn}°.` });
  }
  const c = pick(rng, cases);
  // Begründung: in etwa jedem zweiten Fall passend zum gezeigten Fall (mit ernsthaften Ablenkern), sonst wie bisher
  // Begründung passend zum gezeigten Fall (die richtige Antwort wechselt), Ablenker sind typische, aber falsche Ideen
  const WRONG_NO: Record<string, string> = {
    "Die drei Winkel müssten zusammen 360° ergeben.": "Die Winkelsumme im Dreieck ist 180°, nicht 360°. Prüfe, was von 180° für den dritten Winkel übrig bleibt.",
    "Ein Dreieck darf keinen Winkel über 90° haben.": "Ein Dreieck darf einen stumpfen Winkel haben, aber höchstens einen. Prüfe die Summe der gegebenen Winkel.",
    "Zwei Winkel eines Dreiecks dürfen nie gleich groß sein.": "Zwei gleich große Winkel sind erlaubt (gleichschenkliges Dreieck). Prüfe die Summe der gegebenen Winkel.",
    "Für den dritten Winkel bliebe mehr als 180° übrig.": "Der dritte Winkel ergibt sich aus 180° minus den gegebenen Winkeln. Wie viel bleibt übrig?",
  };
  const REASONS_NO = [c.reason ?? "Zwei der Winkel sind zusammen schon 180° oder mehr.", ...sample(rng, Object.keys(WRONG_NO), 3)];
  return {
    steps: [
      { ...step("Gibt es ein Dreieck, für das gilt: " + c.cond + "?", [text(selM(EXISTS, yes ? 0 : 1, { [yes ? 1 : 0]: "Rechne die gegebenen Winkel zusammen und prüfe, ob für den dritten Winkel noch etwas übrig bleibt: Jeder Winkel muss größer als 0° sein." }))], `${c.cond}: Wie viel bliebe für den dritten Winkel übrig?`, yes ? `Ja: ${c.why}` : `Nein: ${c.why}`), hintRetry: c.retry },
      yes
        ? { ...step(`Wie groß ist ${c.ask}?`, [text(`${c.ask} = `, angGap(c.ans!, [mistake(180 - c.ans!, "Das ist der Rest für die anderen Winkel, nicht " + c.ask + ".")]))], `Wie viel bleibt von 180° für ${c.ask} übrig?`, c.why), hintRetry: c.retryAns }
        : step("Warum gibt es kein solches Dreieck?", [withCards(single(rng, REASONS_NO[0], REASONS_NO.slice(1)), (o) => WRONG_NO[o])], c.hint ?? "Addiere die bekannten Winkel. Ist die Summe kleiner, gleich oder größer als 180°?", c.why),
    ],
  };
}

// dreieck-winkel-figur --------------------------------------------------------

function winkelFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b, c] = randTriangle(rng, 1, 25);
    const eps = 180 - b;
    const { items, P } = triSketch(rng, [a, b, c], [`${a}°`, null, "γ"]);
    const [A, B] = P;
    const E = polar(B, 3.5, dirOf(A, B));
    items.push(seg(B, E, { dashed: true }), arcMark(B, E, P[2], `${eps}°`, { color: "muted" }));
    return {
      steps: [
        step("Berechne zuerst den Innenwinkel β bei B.", [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text("β = ", angGap(b, [mistake(eps, "β ist der Nebenwinkel des gegebenen Winkels.")]))], `Bei B ist der Außenwinkel ${eps}° gegeben. Wie viel bleibt bis 180° für β?`, `β = 180° − ${eps}° = ${b}°`),
        { ...step("Berechne γ.", [figure(items, { margin: 1.8 }), text("γ = ", angGap(c, [mistake(360 - a - b, TRI_180), mistake(180 - a - eps < 0 ? -1 : 180 - a - eps, "Rechne mit dem Innenwinkel β, nicht mit dem Winkel außen.")]))], `Im Dreieck kennst du ${a}° und den Innenwinkel bei B. Wie viel bleibt für γ?`, `γ = 180° − ${a}° − ${b}° = ${c}°`), hintRetry: `180° − ${a}° = ${180 - a}°, das bleibt für β und γ zusammen. Ziehe davon den Innenwinkel bei B ab.` },
      ],
    };
  }
  if (level === 2) {
    // zwei Dreiecke mit gemeinsamem Punkt S (Scheitelwinkel)
    const x = randInt(rng, 35, 100);
    const p = randInt(rng, 25, 180 - x - 25), q = 180 - x - p;
    const r = randInt(rng, 25, 180 - x - 25), s = 180 - x - r;
    const d1 = randInt(rng, -15, 15);
    const S: Pt = [0, 0];
    // nicht maßstäblich: gezeichnete Winkel leicht verzerrt, Winkelarten bleiben
    let xd = x, pd = p, rd = r;
    for (let t = 0; t < 40; t++) {
      const cx = jitter(rng, x, 20, 150), cp = jitter(rng, p, 15, 150), cr = jitter(rng, r, 15, 150);
      if (keepsType(q, 180 - cx - cp) && keepsType(s, 180 - cx - cr) && keepsType(x, cx)) { xd = cx; pd = cp; rd = cr; break; }
    }
    const qd = 180 - xd - pd, sd = 180 - xd - rd;
    const l1 = 5, l2 = randInt(rng, 35, 55) / 10;
    const A = polar(S, l1, d1 + 180 + xd);
    const B = polar(S, (l1 * Math.sin((pd * Math.PI) / 180)) / Math.sin((qd * Math.PI) / 180), d1 + 180);
    const C = polar(S, l2, d1 + xd);
    const D = polar(S, (l2 * Math.sin((rd * Math.PI) / 180)) / Math.sin((sd * Math.PI) / 180), d1);
    const items: FigureItem[] = [seg(A, C), seg(B, D), seg(A, B), seg(C, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), pt(S, "S"),
      arcMark(A, B, S, `${p}°`, { color: "muted" }), arcMark(B, S, A, `${q}°`, { color: "muted" }), arcMark(C, D, S, `${r}°`, { color: "muted" }), arcMark(D, S, C, "δ", { color: "accent" })];
    return {
      steps: [
        { ...step("Berechne den Winkel bei S im Dreieck ABS.", [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text("∢ASB = ", angGap(x, [mistake(360 - p - q, TRI_180)]))], `Im Dreieck ABS sind ${p}° und ${q}° bekannt. Wie viel bleibt für den Winkel bei S?`, `∢ASB = 180° − ${p}° − ${q}° = ${x}°`), hintRetry: sumRetry([p, q], x) },
        { ...step("Berechne δ.", [figure(items, { margin: 1.8 }), text("∢CSD = ", angGap(x, [card(180 - x, "Das ist der Nebenwinkel von ∢ASB. ∢CSD liegt ∢ASB gegenüber.", { why: "Du hast den Winkel neben ∢ASB genommen. ∢ASB und ∢CSD liegen sich am Punkt S gegenüber, sie sind Scheitelwinkel.", rule: SCHEITEL_EQ, tag: "Nebenwinkel statt Scheitelwinkel" })]), "   δ = ", angGap(s, [card(180 - r, "Das ist der Nebenwinkel von δ. Im Dreieck CDS ergänzt er δ auf 180°.", { why: "Du hast den Außenwinkel statt des Innenwinkels δ genommen. Im Dreieck CDS ergeben die drei Innenwinkel zusammen 180°.", rule: "Im Dreieck ergeben die Innenwinkel zusammen 180°.", tag: "Nebenwinkel statt Innenwinkel" })]))], `Welcher Winkel liegt ∢ASB bei S gegenüber? Im Dreieck CDS ist ${r}° bekannt.`, `∢CSD = ${x}° (Scheitelwinkel), δ = 180° − ${x}° − ${r}° = ${s}°`), hintRetry: `∢CSD liegt ∢ASB gegenüber, ist also genauso groß. Zusammen mit ${r}° ergänzt er δ auf 180°.` },
      ],
    };
  }
  // Stufe 3: Parallele durch C
  const [a, b, c] = randTriangle(rng, 1, 30);
  const dd = jitterAll(rng, [a, b, c]) ?? [a, b, c];
  const P = triangleFromAngles(dd[0], dd[1], 14);
  const [A, B, C] = P;
  const L = polar(C, 8, 180), R = polar(C, 5, 0);
  const gL = polar(A, 3, 180), gR = polar(B, 3, 0);
  const items: FigureItem[] = [
    seg(gL, gR, { parallel: 1 }), txt(polar(gL, 0.8, 180), "g"), seg(L, R, { parallel: 1 }), txt(polar(L, 0.8, 180), "h"),
    poly(P), pt(A, "A"), pt(B, "B"), pt(C, "C"),
    arcMark(C, L, A, `${a}°`, { color: "muted" }), arcMark(B, C, A, `${b}°`, { color: "muted" }),
    arcMark(A, B, C, "α", { color: "accent" }), arcMark(C, A, B, "γ", { color: "accent", r: 1.1 }), arcMark(C, B, R, "φ", { color: "coral", r: 1.7 }),
  ];
  return {
    intro: [text("Die Geraden g und h sind parallel.")],
    steps: [
      step("Berechne α.", [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text("α = ", angGap(a, [mistake(180 - a, "α und der gegebene Winkel bei C sind Wechselwinkel an Parallelen.")]))], `Der gegebene Winkel bei C ist ${a}° groß. Welche Lage hat α dazu an den Parallelen?`, `α = ${a}° (Wechselwinkel an g ∥ h)`),
      step("Berechne φ.", [figure(items, { margin: 1.8 }), text("φ = ", angGap(b, [mistake(180 - b, "φ und der Winkel bei B sind Wechselwinkel.")]))], `Bei B sind ${b}° gegeben. Wie liegt φ dazu an den parallelen Geraden?`, `φ = ${b}° (Wechselwinkel zum Winkel bei B)`),
      { ...step("Berechne γ.", [figure(items, { margin: 1.8 }), text("γ = ", angGap(c, [mistake(360 - a - b, TRI_180)]))], `Bei C liegen α = ${a}° und φ = ${b}° neben γ. Wie viel bleibt bis 180°?`, `γ = 180° − ${a}° − ${b}° = ${c}°`), hintRetry: sumRetry([a, b], c) },
    ],
  };
}

// dreieck-winkel-bedingungen --------------------------------------------------

/** Werte in der Reihenfolge der Namen g[] → Winkel an A, B, C (α bei A, β bei B, γ bei C) */
function place3(g: string[], vals: number[]): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  g.forEach((name, i) => { out[["α", "β", "γ"].indexOf(name)] = vals[i]; });
  return out;
}
const ABC_LABELS = ["α", "β", "γ"];

function winkelBedingungen(level: Level, rng: Rng): Draft {
  const g = shuffle(rng, ["α", "β", "γ"]);
  if (level === 1) {
    const twoGiven = rng() < 0.5;
    if (twoGiven) {
      const e = randInt(rng, 20, 85);
      const t = 180 - 2 * e;
      const { items } = triSketch(rng, place3(g, [e, e, t]), ABC_LABELS);
      return {
        intro: [text(`Im Dreieck ist ${g[0]} = ${g[1]} = ${e}°.`)],
        steps: [{ ...step(`Berechne ${g[2]}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[2]} = `, angGap(t, [mistake(180 - e, `Es gibt zwei Winkel mit ${e}°.`), mistake(360 - 2 * e, TRI_180)]))], `Zwei Winkel sind je ${e}° groß. Wie viel bleibt von 180° für ${g[2]}?`, `${g[2]} = 180° − 2 · ${e}° = ${t}°`), hintRetry: `Zwei Winkel sind je ${e}° groß, zusammen ${2 * e}°. Ziehe das von 180° ab.` }],
      };
    }
    const t = randStep(rng, 20, 140, 2);
    const e = (180 - t) / 2;
    const { items } = triSketch(rng, place3(g, [e, e, t]), ABC_LABELS);
    return {
      intro: [text(`Im Dreieck sind ${g[0]} und ${g[1]} gleich groß, ${g[2]} = ${t}°.`)],
      steps: [{ ...step(`Berechne ${g[0]} und ${g[1]}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[0]} = `, angGap(e, [mistake(180 - t, "Die beiden Winkel teilen sich den Rest."), mistake(e * 2 === t ? -1 : 360 - t, TRI_180)]), `   ${g[1]} = `, angGap(e))], `${g[2]} ist ${t}° groß. Wie viel bleibt für die beiden gleich großen Winkel zusammen?`, `(180° − ${t}°) : 2 = ${e}°`), hintRetry: `180° − ${t}° = ${180 - t}°, das ist der Rest für beide gleiche Winkel. Teile ihn durch 2.` }],
    };
  }
  if (level === 2) {
    for (;;) {
      const k = pick(rng, [2, 3, 4]);
      const c = randStep(rng, 20, 120, 1);
      const b = (180 - c) / (k + 1);
      if (!Number.isInteger(b) || b < 10) continue;
      const a = k * b;
      const { items } = triSketch(rng, place3(g, [a, b, c]), ABC_LABELS);
      return {
        intro: [text(`Im Dreieck ist ${g[0]} ${TIMES[k]} ${g[1]}, und ${g[2]} = ${c}°.`)],
        steps: [
          { ...step(`Berechne ${g[1]}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[1]} = `, angGap(b, [
            ...([(180 - c) / 2, (180 - c) / k].filter((w, i, all) => Number.isInteger(w) && all.indexOf(w) === i && w !== b).map((w) => mistake(w, w === (180 - c) / 2 && w !== (180 - c) / k ? `${g[0]} ist ${TIMES[k]} ${g[1]}: Die beiden Winkel sind nicht gleich groß, zusammen sind es ${k + 1} gleiche Teile.` : `${g[1]} ist 1 Teil und ${g[0]} sind ${k} Teile – zusammen sind es ${k + 1} Teile.`))),
            mistake(180 - c, "Das ist der Rest für beide Winkel zusammen."),
          ]))], `${g[0]} + ${g[1]} = 180° − ${c}°. Wie viele gleich große Teile sind das zusammen?`, `${g[1]} ist 1 Teil, ${g[0]} sind ${k} Teile: zusammen ${k + 1} Teile = 180° − ${c}° = ${180 - c}°. 1 Teil = ${180 - c}° : ${k + 1} = ${b}°, also ${g[1]} = ${b}°`), hintRetry: `${g[0]} + ${g[1]} = 180° − ${c}° = ${180 - c}°, das sind ${k + 1} gleiche Teile. Teile diesen Rest durch ${k + 1}.` },
          step(`Berechne ${g[0]}.`, [figure(items, { margin: 1.6 }), text(`${g[0]} = `, angGap(a, [mistake(b, `Das ist ${g[1]}. ${g[0]} ist ${TIMES[k]} ${g[1]}.`)]))], `${g[0]} ist ${TIMES[k]} ${g[1]}. Setze den Wert von ${g[1]} ein.`, `${g[0]} = ${k} · ${b}° = ${a}°`),
        ],
      };
    }
  }
  // Stufe 3: allgemeine Beziehungen
  for (let attempt = 0; attempt < 1000; attempt++) {
    const chain = rng() < 0.4;
    const rels: Rel[] = [
      { p: pick(rng, [1, 2, 3, 4]), q: pick(rng, [0, 0, 10, 15, 20, 30, -10, -20]) },
      { p: pick(rng, [1, 2, 3, 4]), q: pick(rng, [0, 0, 10, 20, 25, -5, -15]) },
    ];
    if (rels.some((r) => r.p === 1 && r.q === 0) || rels.some((r) => r.p > 1 && r.q !== 0)) continue;
    let total: Rel;
    let values: number[];
    const [x0, y0, z0] = g; // x0 = Basiswinkel
    let desc: string;
    if (!chain) {
      total = { p: 1 + rels[0].p + rels[1].p, q: rels[0].q + rels[1].q };
      const x = (180 - total.q) / total.p;
      if (!Number.isInteger(x)) continue;
      values = [x, rels[0].p * x + rels[0].q, rels[1].p * x + rels[1].q];
      desc = `${y0} ist ${relText(rels[0], x0)}, ${z0} ist ${relText(rels[1], x0)}.`;
    } else {
      // z0 relativ zu y0, y0 relativ zu x0 (nur Vielfache)
      if (rels[0].q !== 0 || rels[1].q !== 0) continue;
      total = { p: 1 + rels[0].p + rels[0].p * rels[1].p, q: 0 };
      const x = 180 / total.p;
      if (!Number.isInteger(x)) continue;
      values = [x, rels[0].p * x, rels[0].p * rels[1].p * x];
      desc = `${y0} ist ${relText(rels[0], x0)}, ${z0} ist ${relText(rels[1], y0)}.`;
    }
    if (values.some((v) => v < 8 || v > 165) || new Set(values).size < 3) continue;
    const order = [0, 1, 2].map((i) => ["α", "β", "γ"].indexOf(g[i]));
    const tri: [number, number, number] = [0, 0, 0];
    order.forEach((pos, i) => { tri[pos] = values[i]; });
    const { items } = triSketch(rng, tri, ["α", "β", "γ"]);
    return {
      intro: [text(`Im Dreieck gilt: ${desc}`)],
      steps: [
        { ...step(`Berechne ${x0}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${x0} = `, angGap(values[0], [mistake(60, "Die Winkel sind nicht gleich groß."), mistake(180 / total.p === values[0] ? -1 : Math.round(180 / total.p), "Denke an die Gradzahlen, die dazukommen oder fehlen.")]))], `Stell dir ${x0} als einen Teil vor. Wie viele solche Teile und wie viele Grad extra ergeben zusammen 180°?`, teileWeg(x0, total.p, total.q, 180, values[0])), hintRetry: total.q === 0 ? undefined : total.q > 0 ? `Zusammen sind es ${total.p} gleiche Teile, dazu kommen ${total.q}° extra. ${180 - total.q}° bleiben für diese ${total.p} Teile.` : `Zusammen sind es ${total.p} gleiche Teile, zusammen ${-total.q}° mehr als 180°. Also ergeben die ${total.p} Teile 180° + ${-total.q}° = ${180 - total.q}°.` },
        step(`Berechne ${y0} und ${z0}.`, [figure(items, { margin: 1.6 }), text(`${y0} = `, angGap(values[1]), `   ${z0} = `, angGap(values[2]))], `Setze den Wert für ${x0} in die Beziehungen für ${y0} und ${z0} ein.`, `${y0} = ${values[1]}°, ${z0} = ${values[2]}° (Probe: ${values.join("° + ")}° = 180°)`),
      ],
    };
  }
  return winkelBedingungen(2, rng);
}

// dreieck-aussenwinkel --------------------------------------------------------

function aussenwinkel(level: Level, rng: Rng): Draft {
  const vals = randTriangle(rng, level === 1 && rng() < 0.5 ? 5 : 1, 25);
  const dd = jitterAll(rng, vals) ?? vals;
  const P = triangleFromAngles(dd[0], dd[1], 10);
  const V = ["A", "B", "C"], G = ["α", "β", "γ"];
  const names: FigureItem[] = [poly(P), ...P.map((p, i) => pt(p, V[i]))];
  /** Verlängerung der Seite (i−1 → i) über Ecke i hinaus; Außenwinkel zwischen Verlängerung und Seite zu i+1 */
  const ext = (i: number, label: string, color: "accent" | "muted"): FigureItem[] => {
    const prev = P[(i + 2) % 3], next = P[(i + 1) % 3];
    const E = polar(P[i], 3.5, dirOf(prev, P[i]));
    return [seg(P[i], E, { dashed: true }), arcMark(P[i], next, E, label, { color })];
  };
  const i = randInt(rng, 0, 2);
  const others = [0, 1, 2].filter((k) => k !== i);
  const g = G[i], gx = g + "′";
  if (level === 1) {
    const items = [...names, ...ext(i, gx, "accent"), innerArc(P, i, `${vals[i]}°`, "muted")];
    return {
      steps: [{ ...step(`Berechne den Außenwinkel ${gx}.`, [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(`${gx} = `, angGap(180 - vals[i], [mistake(vals[i], `${gx} liegt außen, er ist der Nebenwinkel des Innenwinkels.`), mistake(360 - vals[i], NEBEN_180)]))], `Der Innenwinkel bei ${V[i]} ist ${vals[i]}° groß. Wie viel bleibt bis 180° für ${gx}?`, `${gx} = 180° − ${vals[i]}° = ${180 - vals[i]}°`), hintRetry: subRetry(180, vals[i]) }],
    };
  }
  if (level === 2) {
    const items = [...names, ...ext(i, gx, "accent"), ...others.map((k) => innerArc(P, k, `${vals[k]}°`, "muted"))];
    const [k1, k2] = others;
    return {
      steps: [step(
        `Berechne den Außenwinkel ${gx}, ohne zuerst ${g} auszurechnen.`,
        [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(`${gx} = `, angGap(vals[k1] + vals[k2], [mistake(vals[i], `Das ist der Innenwinkel ${g}. Der Außenwinkel ist sein Nebenwinkel.`), mistake(180 - vals[k1], `Das ist der Außenwinkel bei ${V[k1]}. Gesucht ist der Außenwinkel bei ${V[i]}.`), mistake(180 - vals[k2], `Das ist der Außenwinkel bei ${V[k2]}. Gesucht ist der Außenwinkel bei ${V[i]}.`)]))],
        `Die Innenwinkel bei ${V[k1]} und ${V[k2]} sind ${vals[k1]}° und ${vals[k2]}° groß. Welche Summe ergeben sie?`,
        `${gx} = ${vals[k1]}° + ${vals[k2]}° = ${vals[k1] + vals[k2]}° (Außenwinkelsatz: der Außenwinkel ist so groß wie die beiden nicht anliegenden Innenwinkel zusammen)`,
      ), step(
        "Warum ist der Außenwinkel so groß wie die beiden nicht anliegenden Innenwinkel zusammen?",
        [text(selM([
          `Weil ${gx} mit ${g} zusammen 180° ergibt und die drei Innenwinkel ebenfalls zusammen 180° ergeben.`,
          `Weil der Außenwinkel ${gx} und der anliegende Innenwinkel ${g} gleich groß sind.`,
          "Weil alle Außenwinkel eines Dreiecks zusammen 180° ergeben.",
        ], 0, {
          1: `Außen- und anliegender Innenwinkel liegen nebeneinander an einer Geraden: Sie ergänzen sich, sie sind nicht gleich groß.`,
          2: "Die drei Außenwinkel eines Dreiecks ergeben zusammen 360°. Hier geht es um einen einzelnen Außenwinkel.",
        }))],
        `Vergleiche ${gx} mit ${vals[k1]}° + ${vals[k2]}°. Sind sie gleich groß?`,
        `Der anliegende Innenwinkel ${g} und ${gx} ergeben zusammen 180°, und die drei Innenwinkel ergeben ebenfalls 180°. Also ist ${gx} genauso groß wie die beiden nicht anliegenden Innenwinkel zusammen.`,
      )],
    };
  }
  // Stufe 3: Innenwinkel aus zwei Außenwinkeln
  const [k1, k2] = others;
  const items = [...names, ...ext(k1, `${180 - vals[k1]}°`, "muted"), ...ext(k2, `${180 - vals[k2]}°`, "muted"), innerArc(P, i, g, "accent")];
  return {
    steps: [
      step(`Berechne die Innenwinkel ${G[k1]} und ${G[k2]}.`, [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(`${G[k1]} = `, angGap(vals[k1], [mistake(180 - vals[k1], `Das ist der Außenwinkel. ${G[k1]} ist sein Nebenwinkel.`)]), `   ${G[k2]} = `, angGap(vals[k2], [mistake(180 - vals[k2], `Das ist der Außenwinkel. ${G[k2]} ist sein Nebenwinkel.`)]))], `Die Außenwinkel sind ${180 - vals[k1]}° und ${180 - vals[k2]}°. Wie groß sind die Innenwinkel daneben?`, `${G[k1]} = 180° − ${180 - vals[k1]}° = ${vals[k1]}°, ${G[k2]} = 180° − ${180 - vals[k2]}° = ${vals[k2]}°`),
      { ...step(`Berechne ${g}.`, [figure(items, { margin: 1.8 }), text(`${g} = `, angGap(vals[i], [mistake(360 - vals[k1] - vals[k2], TRI_180)]))], `Zwei Innenwinkel sind jetzt bekannt. Wie viel bleibt von 180° für ${g}?`, `${g} = 180° − ${vals[k1]}° − ${vals[k2]}° = ${vals[i]}°`), hintRetry: sumRetry([vals[k1], vals[k2]], vals[i]) },
    ],
  };
}

// ===========================================================================
// 6.4 Winkelsumme im Viereck
// ===========================================================================

function randQuad(rng: Rng, stepSize: number, min = 45, max = 150): number[] {
  for (;;) {
    const v = [randStep(rng, min, max, stepSize), randStep(rng, min, max, stepSize), randStep(rng, min, max, stepSize)];
    const d = 360 - v[0] - v[1] - v[2];
    if (d >= min && d <= max) return [...v, d];
  }
}

function vierterWinkel(level: Level, rng: Rng): Draft {
  const g = ["α", "β", "γ", "δ"];
  if (level <= 2) {
    let v: number[];
    const rights = [false, false, false, false];
    if (level === 1) v = randQuad(rng, 10);
    else {
      const nR = randInt(rng, 0, 2);
      for (;;) {
        v = randQuad(rng, 1);
        const idx = sample(rng, [0, 1, 2, 3], nR);
        idx.forEach((i) => { rights[i] = true; });
        const rest = [0, 1, 2, 3].filter((i) => !rights[i]);
        const sumR = 90 * nR;
        const free = rest.slice(0, rest.length - 1).map(() => randInt(rng, 50, 140));
        const last = 360 - sumR - free.reduce((a, b) => a + b, 0);
        if (last < 45 || last > 150) { rights.fill(false); continue; }
        v = [0, 0, 0, 0];
        idx.forEach((i) => { v[i] = 90; });
        rest.forEach((i, k) => { v[i] = k < free.length ? free[k] : last; });
        break;
      }
    }
    const candidates = [0, 1, 2, 3].filter((i) => !rights[i]);
    const u = pick(rng, candidates);
    const labels = v.map((x, i) => (i === u ? g[i] : `${x}°`));
    const { items, P } = quadSketch(rng, v, labels, rights);
    if (level === 1) items.push(seg(P[0], P[2], { dashed: true, color: "accent" }));
    const known = v.filter((_, i) => i !== u);
    const s = known.reduce((a, b) => a + b, 0);
    const compute = { ...step(
      `Berechne ${g[u]}.`,
      [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[u]} = `, angGap(v[u], [mistake(720 - s, "Du hast mit 4 · 180° gerechnet. Ein Viereck besteht aus zwei Dreiecken: 360°."), mistake(Math.abs(180 - s), QUAD_360)]))],
      level === 1
        ? `Die Diagonale ergibt zwei Dreiecke mit je 180°. Bekannt sind ${known.map(deg).join(", ")}: Wie viel bleibt für ${g[u]}?`
        : `Bekannt sind ${known.map(deg).join(", ")}. Wie viel bleibt bis zur Winkelsumme 360°?`,
      `${g[u]} = 360° − ${known.map(deg).join(" − ")} = ${v[u]}°`,
    ), hintRetry: sumRetry(known, v[u], 360) };
    if (level === 1) return { steps: [compute] };
    return {
      steps: [compute, step(
        "Warum ist die Winkelsumme im Viereck 360°?",
        [text(selM([
          "Weil jede Diagonale das Viereck in zwei Dreiecke teilt und jedes Dreieck 180° hat.",
          "Weil ein Viereck doppelt so viele Ecken hat wie ein Dreieck.",
          "Weil gegenüberliegende Winkel im Viereck gleich groß sind.",
        ], 0, {
          1: "Die Zahl der Ecken legt die Winkelsumme nicht fest: Ein Fünfeck hat 540°.",
          2: "Gegenüberliegende Winkel sind nur in besonderen Vierecken gleich groß – und auch dort nicht immer.",
        }))],
        "Ziehe eine Diagonale von einer Ecke zur gegenüberliegenden. Welche zwei Figuren entstehen?",
        "Eine Diagonale zerlegt das Viereck in zwei Dreiecke: 2 · 180° = 360°.",
      )],
    };
  }
  // Stufe 3: nicht konvexes Viereck mit überstumpfem Innenwinkel
  for (let attempt = 0; attempt < 300; attempt++) {
    const w = randInt(rng, 8, 12), h = randInt(rng, 5, 8);
    const dent = randInt(rng, 2, h - 2);
    const dx = randInt(rng, 3, w - 3);
    const P0: Pt[] = [[0, h], [dx, h - dent], [w, h], [randInt(rng, 2, w - 2), 0]];
    const shift = randInt(rng, 0, 3); // die eingedellte Ecke liegt nicht immer bei B
    const P = [...P0.slice(shift), ...P0.slice(0, shift)];
    const exact = interiorAngles(P);
    if (Math.abs(exact.reduce((x, y) => x + y, 0) - 360) > 0.01) continue; // Delle muss im Dreieck ACD liegen
    const ang = exact.map((x) => Math.round(x));
    if (ang.some((x) => x < 15)) continue;
    const u = randInt(rng, 0, 3);
    const known = ang.filter((_, i) => i !== u);
    const val = 360 - known.reduce((a, b) => a + b, 0);
    if (val < 15) continue;
    const vals = ang.map((x, i) => (i === u ? val : x));
    const di = vals.findIndex((x) => x > 180);
    const names = ["A", "B", "C", "D"];
    const items: FigureItem[] = [poly(P), ...P.map((p, i) => pt(p, names[i])), ...P.map((_, i) => innerArc(P, i, i === u ? g[i] : `${vals[i]}°`, i === u ? "accent" : "muted"))];
    return {
      intro: [text("Das Viereck hat eine eingedellte Ecke mit einem überstumpfen Innenwinkel.")],
      steps: [{ ...step(
        `Berechne ${g[u]}.`,
        [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(`${g[u]} = `, angGap(val, [mistake(720 - (360 - val), "Du hast mit 4 · 180° gerechnet."), mistake(val > 180 ? 360 - val : -1, "Gesucht ist der Innenwinkel – hier der überstumpfe."), mistake(di >= 0 && di !== u ? val + 2 * vals[di] - 360 : -1, `Der Innenwinkel bei ${names[di]} ist der überstumpfe Winkel (${vals[di]}°), nicht sein Ergänzungswinkel.`)]))],
        `Bekannt sind ${known.map(deg).join(", ")}. Wie viel bleibt bis 360°?`,
        `${g[u]} = 360° − ${known.map(deg).join(" − ")} = ${val}°`,
      ), hintRetry: sumRetry(known, val, 360) }],
    };
  }
  return vierterWinkel(2, rng);
}

// viereck-winkel-bedingungen --------------------------------------------------

function viereckBedingungen(level: Level, rng: Rng): Draft {
  const g = ["α", "β", "γ", "δ"];
  if (level === 1) {
    for (;;) {
      const c = randInt(rng, 50, 140), d = randInt(rng, 50, 140);
      const e = (360 - c - d) / 2;
      if (!Number.isInteger(e) || e < 45 || e > 150) continue;
      const [i, j] = sample(rng, [0, 1, 2, 3], 2).sort();
      const others = [0, 1, 2, 3].filter((k) => k !== i && k !== j);
      const v = [0, 0, 0, 0];
      v[i] = e; v[j] = e; v[others[0]] = c; v[others[1]] = d;
      const labels = v.map((x, k) => (k === i || k === j ? g[k] : `${x}°`));
      const { items } = quadSketch(rng, v, labels);
      return {
        intro: [text(`Im Viereck ABCD ist ${g[i]} = ${g[j]}.`)],
        steps: [{ ...step(`Berechne ${g[i]} und ${g[j]}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[i]} = `, angGap(e, [mistake(360 - c - d, "Die beiden gleichen Winkel teilen sich den Rest."), mistake((180 - c - d) / 2 > 0 ? (180 - c - d) / 2 : -1, QUAD_360)]), `   ${g[j]} = `, angGap(e))], `Bekannt sind ${c}° und ${d}°. Wie viel bleibt für die beiden gleich großen Winkel zusammen?`, `(360° − ${c}° − ${d}°) : 2 = ${e}°`), hintRetry: `Von 360° ziehst du ${c}° und ${d}° ab, dann bleiben ${360 - c - d}° für die beiden gleichen Winkel. Teile diesen Rest durch 2.` }],
      };
    }
  }
  if (level === 2) {
    const a = randInt(rng, 40, 140);
    if (a === 90) return viereckBedingungen(level, rng);
    const b = 180 - a;
    const v = [a, b, a, b];
    const giv = randInt(rng, 0, 3);
    const labels = v.map((x, k) => (k === giv ? `${x}°` : g[k]));
    const { items } = quadSketch(rng, v, labels);
    const others = [0, 1, 2, 3].filter((k) => k !== giv);
    return {
      intro: [text("Im Viereck ABCD sind gegenüberliegende Winkel gleich groß: α = γ und β = δ.")],
      steps: [{ ...step(
        "Berechne die anderen drei Winkel.",
        [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(...others.flatMap((k, n) => [n ? "   " : "", `${g[k]} = `, angGap(v[k], [mistake(v[k] === a ? b : a, "Welche Winkel liegen sich gegenüber?"), mistake(360 - 3 * v[giv] > 0 ? 360 - 3 * v[giv] : -1, "Nur gegenüberliegende Winkel sind gleich groß.")])]))],
        `Der gegebene Winkel ist ${v[giv]}° groß. Welcher Winkel liegt ihm gegenüber?`,
        `${g[(giv + 2) % 4]} = ${v[giv]}°, die anderen: (360° − 2 · ${v[giv]}°) : 2 = ${180 - v[giv]}°`,
      ), hintRetry: "Der gegenüberliegende Winkel ist genauso groß wie der gegebene. Welcher ist das, und wie viel bleibt für die beiden anderen zusammen?" }],
    };
  }
  for (let attempt = 0; attempt < 1000; attempt++) {
    const base = randInt(rng, 0, 3);
    const rels: (Rel | null)[] = [0, 1, 2, 3].map((k) => (k === base ? null : { p: pick(rng, [1, 1, 2, 3]), q: pick(rng, [0, 0, 10, 20, 30, -10, -20]) }));
    const fixed = pick(rng, [0, 1, 2, 3].filter((k) => k !== base));
    const fixVal = randStep(rng, 50, 130, 5);
    let p = 1, q = fixVal;
    let bad = false;
    rels.forEach((r, k) => { if (!r || k === fixed) return; if (r.p === 1 && r.q === 0) bad = true; if (r.p > 1 && r.q !== 0) bad = true; p += r.p; q += r.q; });
    if (bad) continue;
    const x = (360 - q) / p;
    if (!Number.isInteger(x)) continue;
    const vals = [0, 1, 2, 3].map((k) => (k === base ? x : k === fixed ? fixVal : rels[k]!.p * x + rels[k]!.q));
    if (vals.some((v) => v < 30 || v > 160) || new Set(vals).size < 3) continue;
    const desc = [0, 1, 2, 3].filter((k) => k !== base).map((k) => (k === fixed ? `${g[k]} = ${fixVal}°` : `${g[k]} ist ${relText(rels[k]!, g[base])}`)).join(", ");
    const { items } = quadSketch(rng, vals, g);
    const others = [0, 1, 2, 3].filter((k) => k !== base && k !== fixed);
    return {
      intro: [text(`Im Viereck ABCD gilt: ${desc}.`)],
      steps: [
        { ...step(`Berechne ${g[base]}.`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[base]} = `, angGap(x, [mistake(Number.isInteger((180 - q) / p) ? (180 - q) / p : -1, QUAD_360)]))], `Zähle die Teile von ${g[base]} und die Gradzahlen, die dazukommen. Wie viel ergibt zusammen 360°?`, teileWeg(g[base], p, q, 360, x)), hintRetry: q === x || -q === x ? `Zusammen sind es ${p} gleiche Teile, dazu kommt ein Extra-Betrag. Ziehe ihn von 360° ab, dann bleiben die ${p} Teile.` : `Zusammen sind es ${p} gleiche Teile${q >= 0 ? `, dazu kommen ${q}° extra` : `, es fehlen ${-q}°`}. ${360 - q}° bleiben für diese ${p} Teile.` },
        step("Berechne die übrigen Winkel.", [figure(items, { margin: 1.6 }), text(...others.flatMap((k, n) => [n ? "   " : "", `${g[k]} = `, angGap(vals[k])]))], `Setze den Wert für ${g[base]} in die Beziehungen für die anderen Winkel ein.`, `${others.map((k) => `${g[k]} = ${vals[k]}°`).join(", ")} (Probe: ${vals.join("° + ")}° = 360°)`),
      ],
    };
  }
  return viereckBedingungen(2, rng);
}

// vieleck-winkelsumme ---------------------------------------------------------

const fmtDeg = (v: number) => formatNumber(v) + "°";
const NECK: Record<number, string> = { 5: "Fünfeck", 6: "Sechseck", 7: "Siebeneck", 8: "Achteck", 9: "Neuneck", 10: "Zehneck", 11: "Elfeck", 12: "Zwölfeck" };

function vieleckPoints(rng: Rng, n: number, regular = false): Pt[] {
  const rot = randInt(rng, 0, 359);
  return range(0, n - 1).map((i) => polar([0, 0], regular ? 5 : randInt(rng, 42, 55) / 10, rot + (360 / n) * i + (regular ? 0 : randInt(rng, -8, 8))));
}

function vieleckSumme(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [5, 5, 6, 6, 7, 8]);
    const P = vieleckPoints(rng, n);
    const names = "ABCDEFGH".split("");
    const items: FigureItem[] = [poly(P), ...range(2, n - 2).map((i) => seg(P[0], P[i], { dashed: true, color: "accent" })), ...P.map((p, i) => pt(p, names[i]))];
    return {
      intro: [text(`Das ${NECK[n]} ist von A aus in Dreiecke zerlegt.`)],
      steps: [
        step("Wie viele Dreiecke sind es?", [figure(items, { margin: 1.8 }), text(num(n - 2, { mistakes: [mistake(n, "Zähle die Dreiecke in der Zeichnung, nicht die Ecken."), mistake(n - 3, "Das ist die Zahl der Diagonalen. Zähle die Dreiecke.")] }), " Dreiecke")], "Von A aus gehen die gestrichelten Diagonalen. Wie viele Dreiecke zählen sie?", `${n - 2} Dreiecke`),
        step(`Wie groß ist die Winkelsumme im ${NECK[n]}?`, [text(`${n - 2} · 180° = `, angGap((n - 2) * 180, [mistake(n * 180, `Es sind ${n - 2} Dreiecke, nicht ${n}.`)]))], "Wie viele Dreiecke hast du gezählt? Was ergibt diese Zahl mal 180°?", `${n - 2} · 180° = ${(n - 2) * 180}°`),
      ],
    };
  }
  if (level === 2) {
    const n = randInt(rng, 5, 20);
    const name = NECK[n] ?? `${n}-Eck`;
    const CTX: Record<number, string> = { 5: "Die Fliese hat die Form eines Fünfecks.", 6: "Eine Zelle einer Bienenwabe ist ein Sechseck.", 8: "Ein Stoppschild ist ein Achteck.", 12: "Der Grundriss eines Pavillons ist ein Zwölfeck." };
    if (rng() < 0.4) {
      return {
        intro: [text(`Die Innenwinkel eines Vielecks ergeben zusammen ${fmtDeg((n - 2) * 180)}.`)],
        steps: [step(
          "Wie viele Ecken hat das Vieleck?",
          [text("Anzahl der Dreiecke: ", num(n - 2, { mistakes: [mistake(n, "Teile zuerst durch 180°: So viele Dreiecke sind es. Es gibt 2 Ecken mehr als Dreiecke.")] })), text("Anzahl der Ecken: ", num(n, { mistakes: [mistake(n - 2, "Das ist die Zahl der Dreiecke. Ein Vieleck hat 2 Ecken mehr.")] }))],
          `Teile ${fmtDeg((n - 2) * 180)} durch 180°, dann kommen 2 Ecken dazu.`,
          `${fmtDeg((n - 2) * 180)} : 180° = ${n - 2} Dreiecke, also ${n} Ecken`,
        )],
      };
    }
    return {
      ...(CTX[n] && rng() < 0.7 ? { intro: [text(CTX[n])] } : {}),
      steps: [{ ...step(
        `Bestimme die Winkelsumme im ${name}.`,
        [text("Anzahl der Dreiecke (von einer Ecke aus): ", num(n - 2, { mistakes: [mistake(n, "Von einer Ecke aus entstehen zwei Dreiecke weniger, als es Ecken gibt."), mistake(n - 1, "Von einer Ecke aus entstehen zwei Dreiecke weniger, als es Ecken gibt.")] })), text("Winkelsumme: ", angGap((n - 2) * 180, [mistake(n * 180, "Rechne mit der Zahl der Dreiecke, nicht mit der Zahl der Ecken."), mistake((n - 1) * 180, "Rechne mit der Zahl der Dreiecke, nicht mit der Zahl der Ecken minus 1. Von einer Ecke aus sind es zwei Dreiecke weniger als Ecken.")]))],
        `Zerlege das ${name} von einer Ecke aus. Wie viele Dreiecke entstehen?`,
        `${n}-Eck: ${n - 2} Dreiecke, (${n} − 2) · 180° = ${fmtDeg((n - 2) * 180)}`,
      ), hintRetry: "Von einer Ecke aus entstehen zwei Dreiecke weniger als das Vieleck Ecken hat. Multipliziere diese Zahl mit 180°." }],
    };
  }
  if (rng() < 0.5) {
    const n = pick(rng, [5, 6, 8, 9, 10, 12]);
    const each = ((n - 2) * 180) / n;
    const P = vieleckPoints(rng, n, true);
    const items: FigureItem[] = [poly(P), innerArc(P, 0, "α", "accent")];
    return {
      intro: [text(`In einem regelmäßigen ${NECK[n]} sind alle Seiten gleich lang und alle Innenwinkel gleich groß.`)],
      steps: [{ ...step(
        "Wie groß ist ein Innenwinkel α?",
        [figure(items, { margin: 1.8 }), text("Winkelsumme: ", angGap((n - 2) * 180, [mistake(n * 180, `Es sind ${n - 2} Dreiecke.`)])), text("α = ", angGap(each, [mistake(360 / n, "Das ist der Winkel an der Mitte. Gesucht ist der Innenwinkel an einer Ecke.")]))],
        "Berechne zuerst die Winkelsumme. Wie viel bekommt jede Ecke davon?",
        `(${n} − 2) · 180° = ${(n - 2) * 180}°, ${(n - 2) * 180}° : ${n} = ${each}°`,
      ), hintRetry: `Ein ${NECK[n]} zerfällt von einer Ecke aus in ${n - 2} Dreiecke. Multipliziere diese Zahl mit 180°.` }],
    };
  }
  for (;;) {
    const v = range(1, 4).map(() => randInt(rng, 65, 150));
    const last = 540 - v.reduce((a, b) => a + b, 0);
    if (last < 65 || last > 160) continue;
    const vals = shuffle(rng, [...v, last]);
    const u = randInt(rng, 0, 4);
    // Fünfeck aus den Winkeln gebaut (leicht verzerrt): spitz/stumpf und Größenordnung stimmen
    const P = polyFromAngles(rng, jitterAll(rng, vals) ?? vals);
    if (!P) continue;
    const names = ["A", "B", "C", "D", "E"];
    const g = ["α", "β", "γ", "δ", "ε"];
    const items: FigureItem[] = [poly(P), ...P.map((p, i) => pt(p, names[i])), ...P.map((_, i) => innerArc(P, i, i === u ? g[i] : `${vals[i]}°`, i === u ? "accent" : "muted"))];
    const known = vals.filter((_, i) => i !== u);
    return {
      steps: [{ ...step(
        `Berechne ${g[u]} im Fünfeck.`,
        [figure(items, { margin: 1.8 }), NOT_TO_SCALE, text(`${g[u]} = `, angGap(vals[u], [mistake(Math.max(-1, 360 - known.reduce((a, b) => a + b, 0)), "Die Winkelsumme im Fünfeck ist nicht 360°."), mistake(900 - known.reduce((a, b) => a + b, 0), "Ein Fünfeck zerfällt in 3 Dreiecke, nicht in 5.")]))],
        `Bekannt sind ${known.map(deg).join(", ")}. Wie viel bleibt bis zur Winkelsumme von 3 · 180°?`,
        `3 · 180° = 540°, ${g[u]} = 540° − ${known.map(deg).join(" − ")} = ${vals[u]}°`,
      ), hintRetry: sumRetry(known, vals[u], 540) }],
    };
  }
}

// ===========================================================================
// 6.5 Symmetrische Dreiecke
// ===========================================================================

const SIDE_TYPES = ["gleichseitig", "gleichschenklig", "allgemein"];

function dreieckSeiten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const make = (kind: number): number[] => {
      for (;;) {
        const a = randInt(rng, 3, 12), b = randInt(rng, 3, 12), c = randInt(rng, 3, 12);
        const s = kind === 0 ? [a, a, a] : kind === 1 ? shuffle(rng, [a, a, b]) : [a, b, c];
        if (kind === 1 && a === b) continue;
        if (kind === 2 && new Set(s).size < 3) continue;
        const [x, y, z] = [...s].sort((p, q) => p - q);
        if (x + y <= z) continue;
        return s;
      }
    };
    const kinds = shuffle(rng, [0, 1, 2, pick(rng, [1, 2])]).slice(0, randInt(rng, 3, 4));
    const seen = new Set<string>();
    const pairs = kinds.map((k, i) => {
      let sides = make(k);
      for (let t = 0; t < 50 && seen.has([...sides].sort((x, y) => x - y).join()); t++) sides = make(k);
      seen.add([...sides].sort((x, y) => x - y).join());
      return { left: `Dreieck ${i + 1}: ${sides.map((v) => v + " cm").join(", ")}`, right: SIDE_TYPES[k] };
    });
    return {
      steps: [{ ...step(
        "Ordne jedem Dreieck die genaueste Bezeichnung zu.",
        [withPairCards(matchNode(rng, pairs, SIDE_TYPES), (_l, chosen, correct) => (chosen === "gleichseitig" ? "Gleichseitig heißt: alle drei Seiten sind gleich lang. Prüfe die drei Seitenlängen."
          : chosen === "gleichschenklig" ? (correct === "gleichseitig" ? "Zwei gleich lange Seiten gibt es hier. Wie lang ist die dritte Seite?" : "Gleichschenklig heißt: mindestens zwei Seiten sind gleich lang. Prüfe die drei Seitenlängen.")
            : "Allgemein heißt: alle drei Seiten sind verschieden lang. Vergleiche die drei Seitenlängen."))],
        `Dreieck 1 hat die Seiten ${pairs[0].left.split(": ")[1]}. Welche sind gleich lang?`,
        pairs.map((p) => `${p.left.split(":")[0]}: ${p.right}`).join(" · "),
      ), hintRetry: "Vergleiche bei Dreieck 1 zuerst die drei Seitenlängen: alle gleich, zwei gleich oder alle verschieden?" }],
    };
  }
  if (level === 2) {
    const tris: { P: Pt[]; iso: boolean }[] = [];
    const isoOf = (P: Pt[]) => { const d = [0, 1, 2].map((i) => { const a = P[i], b = P[(i + 1) % 3]; return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; }); return new Set(d).size < 3; };
    const nIso = randInt(rng, 1, 2);
    for (let k = 0; k < 3; k++) {
      const x0 = k * 7;
      for (let attempt = 0; attempt < 200; attempt++) {
        let P: Pt[];
        if (k < nIso) {
          const kind = randInt(rng, 0, 3);
          const w = randInt(rng, 2, 3), h = randInt(rng, 2, 6);
          if (kind === 0) P = [[x0, 7], [x0 + 2 * w, 7], [x0 + w, 7 - h]];
          else if (kind === 1) P = [[x0, 1], [x0, 1 + 2 * w], [x0 + randInt(rng, 2, 5), 1 + w]];
          else if (kind === 2) { const a = randInt(rng, 3, 5); P = [[x0, 7], [x0 + a, 7], [x0, 7 - a]]; }
          else { const [u, v] = pick(rng, [[1, 3], [1, 4], [2, 4], [2, 5], [1, 5], [3, 5]] as [number, number][]); P = [[x0, 7], [x0 + u, 7 - v], [x0 + v, 7 - u]]; } // Schenkel schräg, Achse ist eine Diagonale
        } else P = [[x0 + randInt(rng, 0, 1), randInt(rng, 5, 7)], [x0 + randInt(rng, 4, 6), randInt(rng, 5, 7)], [x0 + randInt(rng, 0, 5), randInt(rng, 0, 2)]];
        if (isoOf(P) !== k < nIso) continue;
        const area = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]));
        if (area < 6) continue;
        tris.push({ P, iso: k < nIso });
        break;
      }
    }
    const order = shuffle(rng, [0, 1, 2]);
    const labels = ["D₁", "D₂", "D₃"];
    const items: FigureItem[] = [];
    order.forEach((ti, pos) => {
      const t = tris[ti];
      const P = t.P.map((p) => [p[0] - Math.floor(ti * 7) + pos * 7, p[1]] as Pt);
      items.push(poly(P, { label: labels[pos] }));
      t.P = P;
    });
    const correct = order.map((ti, pos) => (tris[ti].iso ? labels[pos] : "")).filter(Boolean);
    const wrong = order.map((ti, pos) => (!tris[ti].iso ? labels[pos] : "")).filter(Boolean);
    const detail = order.map((ti, pos) => {
      const P = tris[ti].P;
      const v = [0, 1, 2].map((i) => [Math.abs(P[(i + 1) % 3][0] - P[i][0]), Math.abs(P[(i + 1) % 3][1] - P[i][1])]);
      const sq = v.map(([x, y]) => x * x + y * y);
      const same = sq[0] === sq[1] || sq[1] === sq[2] || sq[0] === sq[2];
      return `${labels[pos]}: (${v[0][0]}|${v[0][1]}), (${v[1][0]}|${v[1][1]}), (${v[2][0]}|${v[2][1]}) Kästchen – ${same ? "zwei Seiten sind gleich lang" : "keine zwei Seiten sind gleich lang"}`;
    }).join("; ");
    return {
      steps: [{ ...step(
        "Welche Dreiecke sind gleichschenklig? Wähle alle aus.",
        [figure(items, { margin: 1, grid: true }), withCards(multi(rng, correct, wrong), () => "Bei diesem Dreieck sind keine zwei Seiten gleich lang. Fällt beim Falten alles aufeinander?", () => (correct.length > 1 ? "Es gibt noch ein weiteres gleichschenkliges Dreieck. Prüfe die Dreiecke, die du nicht angekreuzt hast, genauso." : "Mindestens ein Dreieck ist gleichschenklig und noch nicht angekreuzt. Prüfe die Dreiecke, die du nicht angekreuzt hast."))],
        "Vergleiche bei D₁ die drei Seiten. Haben zwei dieselben Kästchenzahlen?",
        `Gleichschenklig: ${correct.join(", ")}`,
      ), hintRetry: "Vergleiche bei D₁ zuerst die drei Seitenlängen: alle gleich, zwei gleich oder alle verschieden?", worked: [
        {
          title: "Seiten im Gitter ablesen",
          text: "Gehe jede Seite ab und notiere, wie viele Kästchen sie waagerecht und senkrecht verläuft.",
          show: [figure(items, { margin: 1, grid: true })],
        },
        {
          title: "Seitenlängen vergleichen",
          text: `${detail}. Gleich lang sind zwei Seiten, wenn beim Abzählen dieselben Kästchenzahlen herauskommen – die Reihenfolge darf vertauscht sein.`,
          show: [figure(items, { margin: 1, grid: true })],
        },
      ] }],
    };
  }
  // Stufe 3a: gleichseitiges Dreieck mit Seitenmitten – gleichseitige Dreiecke zählen auch als gleichschenklig
  if (rng() < 0.45) {
    const sLen = 8;
    const rot = pick(rng, [0, 0, 60, 120, 180, 240, 300]);
    const Z: Pt = [0, 0];
    const [A, B, C] = [0, 1, 2].map((i) => polar(Z, sLen / Math.sqrt(3), 210 + rot + 120 * i)) as [Pt, Pt, Pt];
    const D = mid(A, B), E = mid(A, C);
    const pts: Record<string, Pt> = { A, B, C, D, E };
    const TRI: [string, boolean][] = [["ABC", true], ["ADE", true], ["DEC", true], ["ADC", false], ["DBC", false]];
    const chosen = sample(rng, TRI, randInt(rng, 4, 5));
    if (!chosen.some((t) => t[1]) || !chosen.some((t) => !t[1])) return dreieckSeiten(3, rng);
    const items: FigureItem[] = [poly([A, B, C]), seg(C, D), seg(D, E), ...Object.entries(pts).map(([n, p]) => pt(p, n))];
    const correct = chosen.filter((t) => t[1]).map((t) => `Dreieck ${t[0]}`);
    const wrong = chosen.filter((t) => !t[1]).map((t) => `Dreieck ${t[0]}`);
    return {
      intro: [text("Das Dreieck ABC ist gleichseitig. D ist die Mitte von AB, E ist die Mitte von AC.")],
      steps: [{ ...step(
        "Welche Dreiecke sind gleichschenklig? Wähle alle aus.",
        [figure(items, { margin: 1.4 }), withCards(multi(rng, correct, wrong), () => "In diesem Dreieck sind keine zwei Seiten gleich lang. Vergleiche die Seiten mit den Seiten des großen Dreiecks.", () => "Prüfe die Dreiecke, die du nicht angekreuzt hast: Ein gleichseitiges Dreieck hat drei gleich lange Seiten, also mindestens zwei. Welche Strecken sind halbe Seiten?")],
        "Ein gleichseitiges Dreieck hat 3 gleich lange Seiten. Ist es damit auch gleichschenklig?",
        `Gleichschenklig: ${correct.join(", ")}. Gleichseitige Dreiecke sind auch gleichschenklig. DE ist so lang wie eine halbe Seite.`,
      ), hintRetry: `Vergleiche bei Dreieck ${chosen[0][0]} zuerst die drei Seitenlängen: alle gleich, zwei gleich oder alle verschieden?` }],
      context: "gleichseitig",
    };
  }
  // Stufe 3b: Drachenfigur, Dreiecke finden
  for (let attempt = 0; attempt < 300; attempt++) {
    const w = randInt(rng, 2, 5), b = randInt(rng, 2, 5), c = randInt(rng, b + 2, 10);
    const m = 6;
    const A: Pt = [m, 0], B: Pt = [m - w, b], C: Pt = [m, c], D: Pt = [m + w, b], M: Pt = [m, b];
    const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const AB = d2(A, B), BC = d2(B, C), AC = d2(A, C);
    if (AB === AC || BC === AC || (AB === BC && b * 2 !== c)) continue;
    const pts: Record<string, Pt> = { A, B, C, D, M };
    const cands = ["ABD", "CBD", "ABC", "ACD", "ABM", "ADM", "BCM", "CDM"];
    const iso = (t: string) => { const [p, q, r] = [...t].map((ch) => pts[ch]); const s = [d2(p, q), d2(q, r), d2(r, p)]; return new Set(s).size < 3; };
    const chosen = sample(rng, cands, 5);
    const correct = chosen.filter(iso).map((t) => `Dreieck ${t}`);
    const wrong = chosen.filter((t) => !iso(t)).map((t) => `Dreieck ${t}`);
    if (!correct.length || !wrong.length) continue;
    const items: FigureItem[] = [poly([A, B, C, D]), seg(A, C), seg(B, D), ...Object.entries(pts).map(([n, p]) => pt(p, n))];
    return {
      intro: [text("Das Viereck ABCD ist symmetrisch zur Diagonalen AC. M ist der Schnittpunkt der Diagonalen.")],
      steps: [{ ...step(
        "Welche Dreiecke sind gleichschenklig? Wähle alle aus.",
        [figure(items, { margin: 1.2, grid: true }), withCards(multi(rng, correct, wrong), () => "In diesem Dreieck sind keine zwei Seiten gleich lang. Welche Strecken werden beim Spiegeln an AC aufeinander abgebildet?", () => (correct.length > 1 ? "Es gibt noch ein weiteres gleichschenkliges Dreieck. Prüfe die Dreiecke, die du nicht angekreuzt hast, mit der Symmetrie an AC." : "Mindestens ein Dreieck ist gleichschenklig und noch nicht angekreuzt. Prüfe die Dreiecke, die du nicht angekreuzt hast, mit der Symmetrie an AC."))],
        "Spiegle die Strecken an der Diagonalen AC. Welche liegen dabei aufeinander?",
        `Gleichschenklig: ${correct.join(", ")}`,
      ), hintRetry: `Vergleiche bei Dreieck ${chosen[0]} zuerst die drei Seitenlängen: alle gleich, zwei gleich oder alle verschieden?` }],
    };
  }
  return dreieckSeiten(2, rng);
}

const ANGLE_TYPES = ["spitzwinklig", "rechtwinklig", "stumpfwinklig"];
/** Rückmeldung zur gewählten (falschen) Art nach Winkeln: erklärt nur, was diese Art verlangt */
const ANGLE_CARD: Record<string, string> = {
  "spitzwinklig": "Spitzwinklig heißt: alle drei Winkel sind kleiner als 90°. Prüfe den größten Winkel.",
  "rechtwinklig": "Rechtwinklig heißt: ein Winkel ist genau 90°. Prüfe den größten Winkel.",
  "stumpfwinklig": "Stumpfwinklig heißt: ein Winkel ist größer als 90°. Prüfe den größten Winkel.",
};
const angleType = (v: number[]) => (v.some((x) => x > 90) ? 2 : v.includes(90) ? 1 : 0);

function dreieckWinkelArten(level: Level, rng: Rng): Draft {
  const mk = (kind: number): number[] => {
    for (;;) {
      const t = randTriangle(rng, 1, 15);
      if (kind === 1) { const a = randInt(rng, 15, 75); return shuffle(rng, [90, a, 90 - a]); }
      if (angleType(t) === kind && !t.includes(90) && t.every((x) => Math.abs(x - 90) > 3)) return t;
    }
  };
  if (level === 1) {
    const kinds = shuffle(rng, [0, 1, 2, pick(rng, [0, 2])]).slice(0, randInt(rng, 3, 4));
    const pairs = kinds.map((k, i) => ({ left: `Dreieck ${i + 1}: ${mk(k).map(deg).join(", ")}`, right: ANGLE_TYPES[k] }));
    return {
      steps: [{ ...step("Ordne jedem Dreieck seine Art zu.", [withPairCards(matchNode(rng, pairs, ANGLE_TYPES), (_l, chosen) => ANGLE_CARD[chosen])], `Nimm Dreieck 1 mit ${pairs[0].left.split(": ")[1]}. Ist der größte Winkel kleiner, gleich oder größer als 90°?`, pairs.map((p) => `${p.left.split(":")[0]}: ${p.right}`).join(" · ")), hintRetry: "Bei Dreieck 1 entscheidet der größte Winkel: kleiner als 90° heißt spitzwinklig, genau 90° rechtwinklig, größer als 90° stumpfwinklig." }],
    };
  }
  if (level === 2) {
    const kind = randInt(rng, 0, 2);
    const v = mk(kind);
    const u = randInt(rng, 0, 2);
    const g = ["α", "β", "γ"];
    const known = v.filter((_, i) => i !== u);
    return {
      intro: [text(`Von einem Dreieck kennt man ${g[(u + 1) % 3]} = ${v[(u + 1) % 3]}° und ${g[(u + 2) % 3]} = ${v[(u + 2) % 3]}°.`)],
      steps: [
        { ...step(`Berechne ${g[u]}.`, [text(`${g[u]} = `, angGap(v[u], [mistake(360 - known[0] - known[1], TRI_180)]))], `Bekannt sind ${known[0]}° und ${known[1]}°. Wie viel fehlt bis 180°?`, `${g[u]} = 180° − ${known[0]}° − ${known[1]}° = ${v[u]}°`), hintRetry: sumRetry(known, v[u]) },
        step("Welche Art von Dreieck ist es?", [text("Das Dreieck ist ", selM(ANGLE_TYPES, kind, Object.fromEntries(ANGLE_TYPES.map((_, i) => [i, "Vergleiche den größten Winkel mit 90°: Ist er kleiner, genau 90° oder größer?"]))), ".")], "Vergleiche den größten Winkel mit 90°. Ist er kleiner, gleich oder größer?", `Der größte Winkel ist ${Math.max(...v)}°: ${ANGLE_TYPES[kind]}.`),
      ],
    };
  }
  // Stufe 3: Winkel- und Seitenart zusammen
  const SPECIAL: number[][] = [[60, 60, 60], [45, 45, 90]];
  const rows: { v: number[]; a: number; s: number }[] = [];
  const pool = shuffle(rng, [rng() < 0.4 ? pick(rng, [0, 1]) : 3, 2, 4]);
  for (const kind of pool) {
    let v: number[];
    if (kind === 0) v = SPECIAL[0];
    else if (kind === 1) v = SPECIAL[1];
    else if (kind === 2) { const e = randInt(rng, 20, 80); v = [e, e, 180 - 2 * e]; if (e === 60 || e === 45) v = [50, 50, 80]; }
    else if (kind === 3) { const a = randInt(rng, 20, 70); v = [90, a, 90 - a]; if (a === 45) v = [90, 30, 60]; }
    else v = mk(pick(rng, [0, 2]));
    v = shuffle(rng, v);
    const s = new Set(v).size === 1 ? 0 : new Set(v).size === 2 ? 1 : 2;
    rows.push({ v, a: angleType(v), s });
  }
  return {
    steps: [{ ...step(
      "Bestimme für jedes Dreieck die Art nach Winkeln und nach Seiten. Wähle jeweils die genaueste Bezeichnung.",
      [{ t: "table", head: [["Winkel des Dreiecks"], ["nach Winkeln"], ["nach Seiten"]], rows: rows.map((r) => [[r.v.map(deg).join(", ")],
        [selM(ANGLE_TYPES, r.a, Object.fromEntries(ANGLE_TYPES.map((_, i) => [i, "Vergleiche den größten Winkel mit 90°: Ist er kleiner, genau 90° oder größer?"])))],
        [selM(SIDE_TYPES, r.s, { 0: "Prüfe die Winkel: Sind alle drei gleich groß? Gleich große Winkel gehören zu gleich langen Seiten.", 1: "Prüfe, welche Winkel gleich groß sind: Zwei gleich große Winkel gehören zu zwei gleich langen Seiten. Sind es zwei oder alle drei?", 2: "Prüfe, ob zwei Winkel gleich groß sind – dann sind auch zwei Seiten gleich lang." })]]) }],
      `Nimm die erste Zeile: ${rows[0].v.map(deg).join(", ")}. Welcher Winkel ist am größten?`,
      rows.map((r) => `${r.v.map(deg).join(", ")}: ${ANGLE_TYPES[r.a]}, ${SIDE_TYPES[r.s]}`).join(" · "),
    ), hintRetry: "Suche in der ersten Zeile den größten Winkel und vergleiche ihn mit 90°. Für die Seitenart zählst du, wie viele Winkel gleich groß sind." }],
  };
}

// dreieck-symmetrieachsen -----------------------------------------------------

function dreieckAchsen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = randInt(rng, 0, 3);
    const rot = randInt(rng, 0, 359);
    let P: Pt[];
    const ticks: (1 | 2 | 3 | undefined)[] = [undefined, undefined, undefined];
    if (kind === 0) { P = [0, 1, 2].map((i) => polar([0, 0], 4, rot + 120 * i)); ticks.fill(1); }
    else if (kind === 1) { const apex = randInt(rng, 30, 140); const h = 5; const half = h * Math.tan((apex / 2) * Math.PI / 180); P = [polar([0, 0], h, rot), polar(polar([0, 0], half, rot + 90), 0, 0), polar([0, 0], half, rot - 90)]; ticks[0] = 1; ticks[2] = 1; if (Math.abs(apex - 60) < 6) return dreieckAchsen(level, rng); }
    else if (kind === 2) { P = [[0, 0], [5, 0], [0, -5]].map((p) => polar([0, 0], Math.hypot(p[0], p[1]), dirOf([0, 0], p as Pt) + rot)); ticks[2] = 1; ticks[0] = 1; }
    else { const [a, b] = [randInt(rng, 30, 70), randInt(rng, 40, 80)]; if (Math.abs(a - b) < 10 || a + b > 150 || Math.abs(180 - a - b - a) < 10 || Math.abs(180 - a - b - b) < 10) return dreieckAchsen(level, rng); P = triangleFromAngles(a, b, 9); }
    const answer = kind === 0 ? 3 : kind === 3 ? 0 : 1;
    const segs: FigureItem[] = P.map((p, i) => seg(p, P[(i + 1) % 3], ticks[i] ? { ticks: ticks[i] } : {}));
    if (kind === 2) segs.push(rightMark(P[0], P[1], P[2]));
    const axes: FigureItem[] = kind === 0
      ? [0, 1, 2].map((i) => seg(P[i], mid(P[(i + 1) % 3], P[(i + 2) % 3]), { dashed: true, color: "coral" }))
      : kind === 3 ? [] : [seg(P[0], mid(P[1], P[2]), { dashed: true, color: "coral" })];
    return {
      intro: [text("Gleich lange Seiten sind mit gleich vielen Strichen markiert. Seiten ohne Strich sind verschieden lang.")],
      steps: [{ ...step(
        "Wie viele Symmetrieachsen hat das Dreieck?",
        [figure(segs, { margin: 1.2 }), text("Anzahl der Symmetrieachsen: ", num(answer, { mistakes: kind === 0
          ? [
            card(0, "Jede Ecke liefert beim gleichseitigen Dreieck eine Faltlinie – es gibt also welche.", { why: "Gleich lange Seiten liegen an jeder Ecke an, deshalb lässt sich das Dreieck an jeder Ecke falten.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "Achse übersehen" }),
            card(1, "Eine Achse geht durch jede Ecke – hier gibt es mehr als eine.", { why: "Gleich lange Seiten liegen an jeder Ecke an, deshalb liefert jede Ecke eine Faltlinie.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "zu wenige Achsen" }),
            card(2, "Zähle auch die dritte Ecke: Jede Ecke liefert eine Faltlinie.", { why: "Beim gleichseitigen Dreieck lässt sich das Dreieck an jeder der drei Ecken auf sich falten.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "zu wenige Achsen" }),
          ]
          : kind === 3
            ? [
              card(1, "Prüfe genau: Bei drei verschiedenen Seitenlängen fällt beim Falten nichts aufeinander.", { why: "Eine Symmetrieachse verlangt zwei gleich lange anliegende Seiten. Hier sind alle drei Seiten verschieden lang.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "Achse erfunden" }),
              card(2, "Es gibt keine Faltlinie, die beide Hälften genau aufeinanderlegt.", { why: "Ein allgemeines Dreieck hat weder gleiche Seiten noch gleiche Winkel – keine Ecke passt beim Falten auf eine andere.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "Achse erfunden" }),
            ]
            : [
              card(0, "Ein gleichschenkliges Dreieck lässt sich an der Achse durch die Spitze falten.", { why: "Dort liegen die beiden gleich langen Seiten an – die Faltlinie halbiert den Winkel an der Spitze.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "Achse übersehen" }),
              card(3, "Drei Achsen hat nur das gleichseitige Dreieck; hier sind nur zwei Seiten gleich lang.", { why: "Mit zwei gleich langen Seiten gibt es genau eine Ecke mit zwei gleich langen Nachbarseiten.", rule: "Eine Symmetrieachse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite.", tag: "zu viele Achsen" }),
            ] }))],
        "Welche Ecken haben zwei gleich lange Nachbarseiten (gleiche Striche)? Zähle sie.",
        ["Gleichseitig: 3 Achsen, eine durch jede Ecke.", "Gleichschenklig: 1 Achse durch die Spitze.", "Rechtwinklig-gleichschenklig: 1 Achse durch den rechten Winkel.", "Allgemeines Dreieck: keine Achse."][kind],
      ), worked: [
        {
          title: "Striche lesen",
          text: "Gleich viele Striche an zwei Seiten bedeuten: Diese Seiten sind gleich lang. Die Seiten ohne Strich sind verschieden lang.",
          show: [figure(segs, { margin: 1.2 })],
        },
        {
          title: "Faltlinien prüfen",
          text: kind === 0
            ? "Durch jede Ecke geht eine Faltlinie zur Mitte der Gegenseite: Beim Falten fallen die Hälften genau aufeinander."
            : kind === 3
              ? "Bei drei verschiedenen Seitenlängen gibt es keine Ecke mit zwei gleich langen Nachbarseiten – keine Faltlinie passt."
              : "Durch die Ecke zwischen den beiden Strichen geht eine Faltlinie zur Mitte der Gegenseite: Beim Falten fallen die Hälften genau aufeinander. Weitere Faltlinien gibt es nicht.",
          show: [figure(kind === 3 ? segs : [...segs, ...axes], { margin: 1.2 })],
        },
      ] }],
    };
  }
  // gleichschenkliges Dreieck mit Spitze C (oder anderer Ecke)
  const apex = randInt(rng, 30, 130);
  if (Math.abs(apex - 60) < 8) return dreieckAchsen(level, rng);
  const rot = randInt(rng, 0, 359);
  const t2 = Math.tan((apex / 2) * Math.PI / 180);
  const h = apex < 70 ? 7 : 5.5 / t2;
  const half = h * t2;
  const S: Pt = [0, 0];
  const foot = polar(S, h, rot);
  const L = polar(foot, half, rot + 90), R = polar(foot, half, rot - 90);
  const names = shuffle(rng, ["A", "B", "C"]);
  const [nS, nL, nR] = names;
  const P = [S, L, R];
  const segs: FigureItem[] = [seg(S, L, { ticks: 1 }), seg(L, R), seg(R, S, { ticks: 1 }), pt(S, nS), pt(L, nL), pt(R, nR)];
  // Kandidatenlinien: echte Achse und typische Nicht-Achsen (auch eine durch die Spitze)
  const centroid: Pt = [(S[0] + L[0] + R[0]) / 3, (S[1] + L[1] + R[1]) / 3];
  const Fb: Pt = [L[0] + 0.3 * (R[0] - L[0]), L[1] + 0.3 * (R[1] - L[1])];
  const uLS = unit(dirOf(L, S)), uLR = unit(dirOf(L, R));
  const bis = intersect(L, [uLS[0] + uLR[0], uLS[1] + uLR[1]], S, [R[0] - S[0], R[1] - S[1]]);
  const mLS = mid(L, S);
  const CAND: { kind: "achse" | "spitze" | "wh" | "ms"; a: Pt; b: Pt }[] = [
    { kind: "achse", a: S, b: foot },
    { kind: "spitze", a: S, b: Fb },
    { kind: "wh", a: L, b: bis ? bis.at : R },
    { kind: "ms", a: polar(mLS, 3, dirOf(L, S) + 90), b: polar(mLS, 3, dirOf(L, S) - 90) },
  ];
  /** Linie etwas über die Endpunkte hinaus, Name am Ende, das weiter vom Dreieck weg liegt */
  const drawLine = (c: { a: Pt; b: Pt }, name: string): FigureItem[] => {
    const d = dirOf(c.a, c.b);
    const e1 = polar(c.a, 1.4, d + 180), e2 = polar(c.b, 1.4, d);
    const far = dist(e1, centroid) > dist(e2, centroid) ? polar(e1, 0.8, d + 180) : polar(e2, 0.8, d);
    return [seg(e1, e2, { dashed: true, color: "coral" }), txt(far, name)];
  };
  if (level === 2) {
    // Kandidatenlinien mit mindestens 12° Unterschied in der Richtung (sonst liegen sie fast aufeinander und die Namen überdecken sich)
    const turn = (l: { a: Pt; b: Pt }, m: { a: Pt; b: Pt }) => { const d = Math.abs(dirOf(l.a, l.b) - dirOf(m.a, m.b)) % 180; return Math.min(d, 180 - d); };
    let lines = [CAND[0], ...sample(rng, CAND.slice(1), 2)];
    for (let t = 0; t < 20 && lines.some((l, i) => lines.some((m, j) => j > i && turn(l, m) < 12)); t++) lines = [CAND[0], ...sample(rng, CAND.slice(1), 2)];
    const labels = shuffle(rng, ["g", "h", "k"]);
    lines.forEach((l, i) => segs.push(...drawLine(l, labels[i])));
    const opts = [...labels].sort();
    const LINE_CARD: Record<string, string> = {
      spitze: "Diese Linie geht durch die Spitze, steht aber nicht senkrecht auf der Gegenseite und trifft sie nicht in der Mitte.",
      wh: "Diese Linie geht nicht durch die Ecke zwischen den beiden Strichen.",
      ms: "Diese Linie geht durch keine Ecke. Die Achse muss durch die Ecke zwischen den beiden Strichen gehen.",
    };
    const lineMsgs: Record<number, string> = {};
    lines.forEach((l, i) => { if (l.kind !== "achse") lineMsgs[opts.indexOf(labels[i])] = LINE_CARD[l.kind]; });
    return {
      intro: [text("Zwei Seiten des Dreiecks sind gleich lang (Striche). Drei Linien sind gestrichelt eingezeichnet.")],
      steps: [step(
        "Welche Linie ist die Symmetrieachse?",
        [figure(segs, { margin: 1.8 }), text("Die Symmetrieachse ist ", selM(opts, opts.indexOf(labels[0]), lineMsgs), ".")],
        "Die gleich langen Seiten sind die mit den Strichen. Welche Linie geht durch ihre gemeinsame Ecke?",
        `Linie ${labels[0]} geht durch ${nS} und die Mitte von ${nL}${nR} und steht senkrecht darauf.`,
      )],
    };
  }
  if (rng() < 0.4) {
    // Ist die gezeigte Linie Winkelhalbierende, Mittelsenkrechte, beides – und ist sie eine Symmetrieachse?
    const c = pick(rng, CAND);
    segs.push(...drawLine(c, "s"));
    const TYPES = ["nur Winkelhalbierende", "nur Mittelsenkrechte", "Winkelhalbierende und Mittelsenkrechte", "weder noch"];
    const t = { achse: 2, wh: 0, ms: 1, spitze: 3 }[c.kind];
    const why = {
      achse: `s geht durch ${nS} und die Mitte von ${nL}${nR}, halbiert den Winkel bei ${nS} und steht senkrecht auf ${nL}${nR}.`,
      wh: `s halbiert den Winkel bei ${nL}, geht aber nicht durch die Mitte der Gegenseite.`,
      ms: `s steht senkrecht auf der Mitte von ${nS}${nL}, geht aber durch keine Ecke.`,
      spitze: `s geht durch ${nS}, halbiert den Winkel dort aber nicht und trifft ${nL}${nR} nicht in der Mitte.`,
    }[c.kind];
    return {
      intro: [text("Das Dreieck ist gleichschenklig (gleich lange Seiten mit Strichen).")],
      steps: [
        step("Was ist die Linie s?", [figure(segs, { margin: 1.8 }), text("s ist ", selM(TYPES, t, {
          0: "Prüfe, ob s auch senkrecht auf der Mitte einer Seite steht.",
          1: "Prüfe, ob s durch eine Ecke geht und den Winkel dort halbiert.",
          2: "Prüfe beide Eigenschaften einzeln: Halbiert s einen Winkel? Steht s senkrecht auf der Mitte einer Seite?",
          3: "Prüfe, ob s einen Winkel halbiert oder senkrecht auf der Mitte einer Seite steht: Mindestens eine der beiden Eigenschaften hat s.",
        }), ".")], "Halbiert s einen Winkel? Steht s senkrecht auf der Mitte einer Seite?", why),
        // immer gezeigt (Antwort aus Schritt 1 ist egal); showIf nur, damit der Player keine feste Schrittzahl anzeigt
        { ...step("Ist s eine Symmetrieachse des Dreiecks?", [figure(segs, { margin: 1.8 }), text("s ist ", selM(["eine Symmetrieachse", "keine Symmetrieachse"], c.kind === "achse" ? 0 : 1, { [c.kind === "achse" ? 1 : 0]: "Falte in Gedanken an s: Fallen beide Hälften genau aufeinander? Eine Achse des gleichschenkligen Dreiecks ist Winkelhalbierende und Mittelsenkrechte zugleich." }), ".")], "Würde beim Falten an s das Dreieck genau auf sich selbst fallen?", c.kind === "achse" ? "Ja: Die Achse ist Winkelhalbierende und Mittelsenkrechte zugleich." : "Nein: Eine Achse des gleichschenkligen Dreiecks muss Winkelhalbierende und Mittelsenkrechte zugleich sein."), showIf: { step: 0, equals: [0, 1, 2, 3] } },
      ],
      context: "linie " + c.kind,
    };
  }
  const sides = [`${nL}${nR}`, `${nR}${nS}`, `${nS}${nL}`].map((s) => [...s].sort().join(""));
  const sortedSides = [...sides].sort();
  const base = sides[0];
  void P;
  if (rng() < 0.3) {
    return {
      steps: [step(
        "Ergänze den Satz über das gleichseitige Dreieck.",
        [text("Jede der drei Symmetrieachsen eines gleichseitigen Dreiecks ist ", selM(["nur Winkelhalbierende", "nur Mittelsenkrechte", "Winkelhalbierende und Mittelsenkrechte zugleich"], 2, { 0: "Prüfe auch, ob die Achse senkrecht auf der Mitte der Gegenseite steht.", 1: "Prüfe auch, ob die Achse durch eine Ecke geht und den Winkel dort halbiert." }), ".")],
        "Jede Achse geht durch eine Ecke. Was ist sie für die gegenüberliegende Seite?",
        "Jede Achse halbiert einen Winkel und ist zugleich Mittelsenkrechte der gegenüberliegenden Seite.",
      )],
    };
  }
  segs.push(seg(polar(S, -1.5, rot), polar(foot, 1.5, rot), { dashed: true, color: "coral", label: "s" }));
  return {
    intro: [text("Das Dreieck ist gleichschenklig, s ist seine Symmetrieachse.")],
    steps: [{ ...step(
      "Ergänze den Satz.",
      [figure(segs, { margin: 1.8 }), text("s ist die Winkelhalbierende des Winkels bei ", selM(["A", "B", "C"], ["A", "B", "C"].indexOf(nS), { 0: "Die Achse geht durch die Spitze – die Ecke zwischen den beiden Strichen.", 1: "Die Achse geht durch die Spitze – die Ecke zwischen den beiden Strichen.", 2: "Die Achse geht durch die Spitze – die Ecke zwischen den beiden Strichen." }), " und die Mittelsenkrechte der Seite ", selM(sortedSides, sortedSides.indexOf(base), Object.fromEntries(sortedSides.map((_, i) => [i, "Die Achse steht senkrecht auf der Basis – der Seite ohne Strich."]))), ".")],
      `Die Striche liegen an ${nS}${nL} und ${nS}${nR}. Welche Ecke ist die Spitze?`,
      `s halbiert den Winkel bei ${nS} (Spitze) und steht senkrecht auf der Mitte der Basis ${base}.`,
    ), hintRetry: `Die Spitze ist die Ecke, an der die beiden Seiten mit Strich zusammenstoßen, also ${nS}.` }],
  };
}

// basiswinkel-berechnen -------------------------------------------------------

function basiswinkel(level: Level, rng: Rng): Draft {
  // Lage der Basis wechselt: Positionen 0/1 = Basisecken, 2 = Spitze; Namen rotiert (α bei A, β bei B, γ bei C)
  const r = randInt(rng, 0, 2);
  const N = [0, 1, 2].map((i) => "ABC"[(i + r) % 3]);
  const G = [0, 1, 2].map((i) => "αβγ"[(i + r) % 3]);
  const baseName = [N[0], N[1]].sort().join("");
  const sketch = (base: number, labels: [string, string, string], colors: ("muted" | "accent")[]) => {
    const bj = jitterAll(rng, [base, base, 180 - 2 * base]) ?? [base, base, 180 - 2 * base];
    const Q = triangleFromAngles(bj[0], bj[1], Math.min(10, 22 / Math.tan((bj[0] * Math.PI) / 180)));
    return [seg(Q[0], Q[1]), seg(Q[1], Q[2], { ticks: 1 }), seg(Q[2], Q[0], { ticks: 1 }), ...Q.map((p, i) => pt(p, N[i])),
      arcMark(Q[0], Q[1], Q[2], labels[0], { color: colors[0] }), arcMark(Q[1], Q[2], Q[0], labels[1], { color: colors[1] }), arcMark(Q[2], Q[0], Q[1], labels[2], { color: colors[2] })] as FigureItem[];
  };
  if (level === 1) {
    const e = randInt(rng, 20, 85);
    const top = 180 - 2 * e;
    const given = rng() < 0.5 ? 0 : 1, other = 1 - given;
    const labels: [string, string, string] = ["", "", G[2]];
    labels[given] = `${e}°`; labels[other] = G[other];
    const items = sketch(e, labels, [given === 0 ? "muted" : "accent", given === 1 ? "muted" : "accent", "accent"]);
    return {
      intro: [text(`Das Dreieck ABC ist gleichschenklig mit der Basis ${baseName}.`)],
      steps: [
        step(`Wie groß ist ${G[other]}?`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${G[other]} = `, angGap(e, [card(top, "Das wäre der Winkel an der Spitze.", { tag: "Basiswinkel" }), card(180 - e, "Die Basiswinkel sind gleich groß.", { tag: "Basiswinkel" })]))], `Einer der Basiswinkel ist ${e}° groß. Welche zwei Winkel liegen an der Basis, und wie hängen sie zusammen?`, `${G[other]} = ${G[given]} = ${e}° (Basiswinkel)`),
        { ...step(`Wie groß ist ${G[2]}?`, [figure(items, { margin: 1.6 }), text(`${G[2]} = `, angGap(top, [card(180 - e, "Es gibt zwei Basiswinkel mit je " + e + "°.", { tag: "Basiswinkel" }), card(360 - 2 * e, TRI_180, { tag: "Winkelsumme" })]))], `Die beiden Basiswinkel sind je ${e}° groß. Wie viel bleibt für die Spitze?`, `${G[2]} = 180° − 2 · ${e}° = ${top}°`), hintRetry: 2 * e === top ? `180° − ${e}° = ${180 - e}°. Ziehe danach noch einmal ${e}° ab.` : `2 · ${e}° = ${2 * e}°. Ziehe das von 180° ab.` },
      ],
    };
  }
  if (level === 2) {
    const top = randStep(rng, 20, 150, 2);
    const base = (180 - top) / 2;
    const items = sketch(base, [G[0], G[1], `${top}°`], ["accent", "accent", "muted"]);
    return {
      intro: [text(`Das Dreieck ABC ist gleichschenklig mit der Basis ${baseName}.`)],
      steps: [{ ...step(
        `Berechne die Basiswinkel ${G[0]} und ${G[1]}.`,
        [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${G[0]} = `, angGap(base, [card(180 - top, "Die beiden Basiswinkel teilen sich den Rest.", { tag: "Basiswinkel" }), card(top, "Die Basiswinkel sind nicht so groß wie der Winkel an der Spitze.", { tag: "Basiswinkel" })]), `   ${G[1]} = `, angGap(base))],
        `Der Winkel an der Spitze ist ${top}° groß. Wie viel bleibt für beide Basiswinkel zusammen?`,
        `${G[0]} = ${G[1]} = (180° − ${top}°) : 2 = ${base}°`,
      ), hintRetry: `180° − ${top}° = ${180 - top}°. Halbiere diesen Rest, dann hast du einen Basiswinkel.` }],
    };
  }
  // Stufe 3: Sachsituationen mit Skizze
  const kind = pick(rng, ["dach", "dach", "zelt", "leiter", "buegel", "giebel", "geodreieck"]);
  if (kind === "dach") {
    const n = randInt(rng, 25, 55);
    const items: FigureItem[] = [...sketch(n, [`${n}°`, "", "γ"], ["muted", "muted", "accent"])];
    const Q = (items[0] as Extract<FigureItem, { k: "segment" }>);
    const E = polar(Q.to, 3, 0);
    items.push(seg(Q.to, E, { dashed: true }), arcMark(Q.to, E, (items[1] as Extract<FigureItem, { k: "segment" }>).to, "ε", { color: "coral" }));
    return {
      intro: [text(`Ein Satteldach mit zwei gleich langen Dachflächen hat die Dachneigung ${n}° (Winkel zwischen Dachfläche und Dachboden).`)],
      steps: [
        { ...step("Wie groß ist der Winkel γ oben in der Giebelspitze?", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("γ = ", angGap(180 - 2 * n, [mistake(180 - n, "Es gibt zwei gleich große Neigungswinkel.")]))], `Die Dachneigung ist ${n}° und links genauso groß. Wie viel bleibt für γ?`, `γ = 180° − 2 · ${n}° = ${180 - 2 * n}°`), hintRetry: 2 * n === 180 - 2 * n ? `180° − ${n}° = ${180 - n}°. Ziehe danach noch einmal ${n}° ab.` : `2 · ${n}° = ${2 * n}°. Ziehe das von 180° ab.` },
        { ...step("Der Dachboden wird nach außen verlängert. Wie groß ist ε?", [figure(items, { margin: 1.6 }), text("ε = ", angGap(180 - n, [mistake(n, "ε ist der Nebenwinkel der Dachneigung.")]))], `ε liegt neben der ${n}° großen Dachneigung an einer Geraden. Wie viel bleibt bis 180°?`, `ε = 180° − ${n}° = ${180 - n}° (Nebenwinkel)`), hintRetry: subRetry(180, n) },
      ],
      context: kind,
    };
  }
  if (kind === "geodreieck") {
    const Q: Pt[] = [[0, 5], [10, 5], [5, 0]];
    const items: FigureItem[] = [poly(Q), rightMark(Q[2], Q[0], Q[1]), arcMark(Q[0], Q[1], Q[2], "α", { color: "accent" }), arcMark(Q[1], Q[2], Q[0], "β", { color: "accent" })];
    return {
      intro: [text("Ein Geodreieck ist rechtwinklig und gleichschenklig: Die beiden kurzen Seiten sind gleich lang.")],
      steps: [{ ...step("Wie groß sind die beiden anderen Winkel?", [figure(items, { margin: 1.6 }), text("α = ", angGap(45, [mistake(90, "Der rechte Winkel ist schon 90°. Die anderen beiden teilen sich den Rest.")]), "   β = ", angGap(45))], "Ein Winkel ist 90°, die anderen beiden sind gleich groß. Wie viel bleibt für jeden?", "(180° − 90°) : 2 = 45°"), hintRetry: "180° − 90° = 90°. Teile das durch 2, dann hast du einen der beiden Winkel." }],
      context: kind,
    };
  }
  const CTX: Record<string, () => { t: string; q: string; base: number; askTop: boolean }> = {
    zelt: () => { const top = randStep(rng, 50, 110, 2); return { t: `Die Vorderseite eines Zelts ist ein gleichschenkliges Dreieck. Der Winkel oben an der Zeltspitze beträgt ${top}°.`, q: "Unter welchem Winkel treffen die Zeltwände auf den Boden?", base: (180 - top) / 2, askTop: false }; },
    leiter: () => { const top = randStep(rng, 24, 50, 2); return { t: `Eine aufgeklappte Stehleiter hat zwei gleich lange Beine. Oben schließen sie einen Winkel von ${top}° ein.`, q: "Welchen Winkel bildet ein Bein mit dem Boden?", base: (180 - top) / 2, askTop: false }; },
    buegel: () => { const b = randInt(rng, 18, 30); return { t: `Ein Kleiderbügel hat die Form eines gleichschenkligen Dreiecks. Die Winkel an der Stange unten sind je ${b}° groß.`, q: "Wie groß ist der Winkel oben am Haken?", base: b, askTop: true }; },
    giebel: () => { const top = randStep(rng, 70, 120, 2); return { t: `Der Giebel eines Hauses ist ein gleichschenkliges Dreieck mit dem Winkel ${top}° in der Spitze.`, q: "Wie groß ist die Dachneigung (der Winkel unten zwischen Dach und Dachboden)?", base: (180 - top) / 2, askTop: false }; },
  };
  const c = CTX[kind]();
  const top = 180 - 2 * c.base;
  const items = sketch(c.base, c.askTop ? [`${c.base}°`, `${c.base}°`, "?"] : ["?", "", `${top}°`], c.askTop ? ["muted", "muted", "accent"] : ["accent", "muted", "muted"]);
  const ans = c.askTop ? top : c.base;
  return {
    intro: [text(c.t)],
    steps: [{ ...step(c.q, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("Antwort: ", angGap(ans, [mistake(c.askTop ? 180 - c.base : 180 - top, c.askTop ? "Es gibt zwei gleich große Winkel unten." : "Die beiden Winkel unten teilen sich den Rest.")]))], c.askTop ? `Die beiden Winkel an der Stange sind je ${c.base}° groß. Wie viel bleibt für den Winkel oben?` : `Der Winkel oben ist ${top}° groß. Wie viel bleibt für jeden der beiden gleichen Winkel?`, c.askTop ? `180° − 2 · ${c.base}° = ${top}°` : `(180° − ${top}°) : 2 = ${c.base}°`), hintRetry: c.askTop ? (2 * c.base === top ? `180° − ${c.base}° = ${180 - c.base}°. Ziehe danach noch einmal ${c.base}° ab.` : `2 · ${c.base}° = ${2 * c.base}°. Ziehe das von 180° ab.`) : `180° − ${top}° = ${180 - top}°. Teile das durch 2, dann hast du einen Winkel unten.` }],
    context: kind,
  };
}

/** Aussagen mit Urteil und Begründung bzw. Gegenbeispiel (Text der Begründung nennt das Urteil nicht) */
type Claim = [text: string, ok: boolean, reason: string];

/** Tabelle „stimmt?“ mit gezielter Rückmeldung je Zeile: bei falscher Wahl erscheint die Begründung bzw. das Gegenbeispiel */
function truthTableM(rows: { text: string; ok: boolean; reason: string }[]): Content {
  return {
    t: "table",
    head: [["Aussage"], ["stimmt?"]],
    rows: rows.map((r, i) => [[r.text], [selM(["stimmt", "stimmt nicht"], r.ok ? 0 : 1, { [r.ok ? 1 : 0]: r.reason }, i)]]),
  };
}

/** Lösungsweg zu einer Aussagen-Tabelle: je Zeile Urteil und Begründung in eigener Zeile */
const claimWorked = (rows: { text: string; ok: boolean; reason: string }[], noun: string): WorkedLine[] =>
  rows.map((r, i) => {
    const prefix = /^(?:Gegenbeispiel|Begründung):/.test(r.reason) ? "" : r.ok ? "Begründung: " : "Gegenbeispiel: ";
    return { title: `${noun} ${i + 1}: ${r.ok ? "stimmt" : "stimmt nicht"}`, text: r.text, calc: [prefix + r.reason] };
  });

function dreieckAussagen(level: Level, rng: Rng): Draft {
  const POOLS: Claim[][] = [
    [
      ["Jedes gleichseitige Dreieck ist gleichschenklig.", true, "Ein gleichseitiges Dreieck hat drei gleich lange Seiten, also auch zwei."],
      ["Jedes gleichschenklige Dreieck ist gleichseitig.", false, "Die Seiten 5 cm, 5 cm und 8 cm gehören zu einem gleichschenkligen, aber nicht gleichseitigen Dreieck."],
      ["In einem gleichseitigen Dreieck sind alle Winkel 60° groß.", true, "Alle drei Winkel sind gleich groß und ergeben zusammen 180°: 180° : 3 = 60°."],
      ["Ein Dreieck kann zwei rechte Winkel haben.", false, "Zwei rechte Winkel ergeben schon 90° + 90° = 180°. Für den dritten Winkel bliebe nichts übrig."],
      ["In einem gleichschenkligen Dreieck sind die Basiswinkel gleich groß.", true, "Beim Falten an der Symmetrieachse liegen die beiden Basiswinkel genau aufeinander."],
      ["Ein spitzwinkliges Dreieck hat nur spitze Winkel.", true, "Spitzwinklig bedeutet: alle drei Winkel sind kleiner als 90°."],
      ["Ein stumpfwinkliges Dreieck hat zwei stumpfe Winkel.", false, "Zwei stumpfe Winkel wären zusammen größer als 180°. Ein stumpfwinkliges Dreieck hat genau einen."],
      ["Jedes gleichschenklige Dreieck hat mindestens eine Symmetrieachse.", true, "Die Achse geht durch die Spitze und die Mitte der Basis."],
      ["Ein rechtwinkliges Dreieck hat drei rechte Winkel.", false, "Drei rechte Winkel ergäben 270°. Ein rechtwinkliges Dreieck hat genau einen rechten Winkel."],
      ["Jedes Dreieck hat mindestens zwei spitze Winkel.", true, "Wären zwei Winkel nicht spitz, wären sie zusammen mindestens 180° – zu viel für die Winkelsumme."],
      ["Ein Dreieck kann zwei stumpfe Winkel haben.", false, "Zwei stumpfe Winkel wären zusammen größer als 180°."],
      ["In einem gleichseitigen Dreieck sind alle Seiten gleich lang.", true, "So ist „gleichseitig“ festgelegt: alle drei Seiten sind gleich lang."],
      ["Jedes gleichschenklige Dreieck hat drei gleich lange Seiten.", false, "Gegenbeispiel: Die Seiten 5 cm, 5 cm und 8 cm. Nur zwei Seiten sind gleich lang."],
      ["Die Winkel eines Dreiecks ergeben zusammen 180°.", true, "Das ist die Winkelsumme im Dreieck."],
      ["Ein Dreieck kann einen Winkel von 180° haben.", false, "Dann blieben für die anderen beiden Winkel zusammen 0°. Das wäre kein Dreieck."],
      ["Ein gleichseitiges Dreieck hat drei Symmetrieachsen.", true, "Je eine Achse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite."],
    ],
    [
      ["Ein stumpfwinkliges Dreieck kann gleichseitig sein.", false, "Ein gleichseitiges Dreieck hat drei Winkel von 60°, also keinen stumpfen Winkel."],
      ["Ein stumpfwinkliges Dreieck kann gleichschenklig sein.", true, "Beispiel: 30°, 30° und 120° – zwei Winkel gleich groß, einer stumpf."],
      ["Ein rechtwinkliges Dreieck kann gleichschenklig sein.", true, "Beispiel: 90°, 45° und 45° (ein halbes Quadrat)."],
      ["Ein spitzwinkliges Dreieck ist immer gleichschenklig.", false, "Gegenbeispiel: 50°, 60° und 70° – alle spitz, aber alle verschieden."],
      ["Ein gleichschenkliges Dreieck kann einen Winkel von 100° haben.", true, "Beispiel: 100° an der Spitze und je 40° an der Basis."],
      ["Jedes gleichseitige Dreieck ist spitzwinklig.", true, "Alle Winkel sind 60°, also kleiner als 90°."],
      ["In einem gleichschenkligen Dreieck kann ein Basiswinkel 90° groß sein.", false, "Beide Basiswinkel wären 90°, zusammen 180°. Für die Spitze bliebe nichts übrig."],
      ["Ein gleichschenkliges Dreieck mit einem Winkel von 60° ist gleichseitig.", true, "Ist die Spitze 60°, sind die Basiswinkel je (180° − 60°) : 2 = 60°. Ist ein Basiswinkel 60°, dann auch der andere – und die Spitze wieder 60°."],
      ["Ein rechtwinkliges Dreieck kann gleichseitig sein.", false, "Ein gleichseitiges Dreieck hat nur Winkel von 60°, keinen rechten."],
      ["Ein Dreieck mit zwei 45°-Winkeln ist gleichschenklig.", true, "Zwei gleich große Winkel gehören zu zwei gleich langen Seiten."],
      ["Ein gleichschenkliges Dreieck ist immer spitzwinklig.", false, "Gegenbeispiel: 30°, 30° und 120° hat einen stumpfen Winkel."],
      ["In einem rechtwinkligen Dreieck sind die beiden anderen Winkel zusammen 90°.", true, "Die Winkelsumme ist 180°: 180° − 90° = 90°."],
      ["Ein Dreieck mit den Winkeln 50°, 60° und 70° ist gleichschenklig.", false, "Die drei Winkel sind verschieden, also sind auch die drei Seiten verschieden lang."],
      ["Ein stumpfwinkliges Dreieck hat genau einen stumpfen Winkel.", true, "Zwei stumpfe Winkel wären zusammen größer als 180°."],
      ["In einem gleichschenkligen Dreieck ist der Winkel an der Spitze immer der größte.", false, "Gegenbeispiel: Spitze 40°, Basiswinkel je 70°."],
      ["Ein gleichschenkliges Dreieck kann rechtwinklig sein.", true, "Beispiel: 90°, 45° und 45°."],
    ],
    [
      ["Es gibt ein rechtwinkliges und gleichseitiges Dreieck.", false, "Ein gleichseitiges Dreieck hat nur Winkel von 60°, also keinen rechten."],
      ["Ein Dreieck kann höchstens eine Symmetrieachse haben.", false, "Das gleichseitige Dreieck hat drei Symmetrieachsen."],
      ["Ein Dreieck kann genau zwei Symmetrieachsen haben.", false, "Mit zwei Achsen wären drei Seiten gleich lang – das Dreieck hat dann sogar drei Achsen."],
      ["Wenn ein Dreieck zwei gleich große Winkel hat, ist es gleichschenklig.", true, "Gleich große Winkel liegen gleich langen Seiten gegenüber."],
      ["Ein rechtwinklig-gleichschenkliges Dreieck hat zwei Winkel von 45°.", true, "Die Basiswinkel teilen sich den Rest: (180° − 90°) : 2 = 45°."],
      ["Die Basiswinkel eines gleichschenkligen Dreiecks sind immer spitz.", true, "Zwei gleich große Winkel ergeben zusammen weniger als 180°, jeder ist also kleiner als 90°."],
      ["Ein Dreieck mit den Winkeln 30°, 60° und 90° hat eine Symmetrieachse.", false, "Alle drei Winkel sind verschieden, also sind alle Seiten verschieden lang. Dann gibt es keine Achse."],
      ["Jedes Dreieck mit einer Symmetrieachse ist gleichschenklig.", true, "Beim Falten liegen zwei Seiten genau aufeinander, sie sind gleich lang."],
      ["Ein stumpfwinkliges Dreieck hat nie eine Symmetrieachse.", false, "Gegenbeispiel: 30°, 30° und 120° ist gleichschenklig und hat eine Achse."],
      ["Hat ein Dreieck zwei Symmetrieachsen, so hat es sogar drei.", true, "Zwei Achsen bedeuten drei gleich lange Seiten. Ein gleichseitiges Dreieck hat drei Achsen."],
      ["Ein gleichschenkliges Dreieck kann gleichzeitig rechtwinklig und stumpfwinklig sein.", false, "Ein rechter und ein stumpfer Winkel wären zusammen größer als 180°."],
      ["In einem gleichschenkligen Dreieck mit einem Winkel von 100° liegt dieser Winkel an der Spitze.", true, "Zwei Basiswinkel von 100° ergäben 200° – das ist zu viel."],
      ["Ein Dreieck mit einem Winkel von 60° ist immer gleichseitig.", false, "Gegenbeispiel: 60°, 50° und 70°."],
      ["Die Symmetrieachse eines gleichschenkligen Dreiecks halbiert den Winkel an der Spitze.", true, "Beim Falten liegen die beiden Hälften des Spitzenwinkels genau aufeinander."],
      ["Ein allgemeines Dreieck kann eine Symmetrieachse haben.", false, "Allgemein heißt: alle Seiten verschieden lang. Dann fällt nichts beim Falten aufeinander."],
      ["Jedes rechtwinklig-gleichschenklige Dreieck hat genau eine Symmetrieachse.", true, "Es ist gleichschenklig, aber nicht gleichseitig – also genau eine Achse."],
    ],
  ];
  const pool = POOLS[level - 1];
  let rows = sample(rng, pool, 4);
  while (rows.every((r) => r[1]) || rows.every((r) => !r[1])) rows = sample(rng, pool, 4);
  const items = rows.map(([text, ok, reason]) => ({ text, ok, reason }));
  const kann = / kann /.test(rows[0][0]) && !/höchstens/.test(rows[0][0]);
  return {
    steps: [{
      ...step(
        "Stimmt die Aussage? Entscheide für jede Zeile.",
        [truthTableM(items)],
        kann ? "Nimm die erste Aussage: Gibt es ein Dreieck, auf das sie zutrifft?" : level === 1 ? "Nimm die erste Aussage: Stimmt sie immer oder gibt es ein Gegenbeispiel?" : "Nimm die erste Aussage und prüfe, ob sie für alle Fälle gilt. Findest du ein Gegenbeispiel?",
        rows.map(([t, ok]) => `${t} – ${ok ? "stimmt" : "stimmt nicht"}`).join(" · "),
      ),
      hintRetry: kann ? "Versuche, ein solches Dreieck zu zeichnen oder seine Winkel anzugeben. Gelingt es, stimmt die Aussage; geht es nie, stimmt sie nicht." : "Suche ein Dreieck, bei dem die Aussage nicht zutrifft. Findest du eines, stimmt sie nicht.",
      worked: claimWorked(items, "Aussage"),
    }],
  };
}

// ===========================================================================
// 6.6 Symmetrische Vierecke
// ===========================================================================

/** name = Vierecksart; label = allgemeiner Fall ohne Sonderfälle (sonst widerspräche „Parallelogramm: 0 Achsen“ dem Haus der Vierecke) */
interface Quad { name: string; label: string; axes: number; point: boolean; diag: number; midp: number }
const QUADS: Quad[] = [
  { name: "Quadrat", label: "Quadrat", axes: 4, point: true, diag: 2, midp: 2 },
  { name: "Rechteck", label: "Rechteck (kein Quadrat)", axes: 2, point: true, diag: 0, midp: 2 },
  { name: "Raute", label: "Raute (kein Quadrat)", axes: 2, point: true, diag: 2, midp: 0 },
  { name: "Parallelogramm", label: "Parallelogramm (allgemein)", axes: 0, point: true, diag: 0, midp: 0 },
  { name: "Drachenviereck", label: "Drachenviereck (allgemein)", axes: 1, point: false, diag: 1, midp: 0 },
  { name: "gleichschenkliges Trapez", label: "gleichschenkliges Trapez (allgemein)", axes: 1, point: false, diag: 0, midp: 1 },
];
const ALLG_TRAPEZ: Quad = { name: "Trapez", label: "Trapez (allgemein)", axes: 0, point: false, diag: 0, midp: 0 };
/**
 * Kleine Zeichnung je Vierecksart (ohne Symmetrieachsen, ohne Maße) – für Bildkarten und die Bildspalte der Tabellen.
 * Allgemeine Fälle ohne Sonderfall: Parallelogramm mit verschieden langen Seiten und schiefen Winkeln, Trapez mit verschieden
 * schrägen Schenkeln, Drachenviereck mit verschieden langen Seitenpaaren.
 */
const QUAD_SHAPES: Record<string, Pt[]> = {
  "Quadrat": [[1.7, 0.7], [5.3, 0.7], [5.3, 4.3], [1.7, 4.3]],
  "Rechteck": [[0.8, 1.2], [6.2, 1.2], [6.2, 3.8], [0.8, 3.8]],
  "Raute": [[3.5, 0.4], [6.3, 2.5], [3.5, 4.6], [0.7, 2.5]],
  "Parallelogramm": [[0.6, 4], [4.8, 4], [6.4, 1], [2.2, 1]],
  "Drachenviereck": [[3.5, 0.2], [5.3, 1.4], [3.5, 4.8], [1.7, 1.4]],
  "gleichschenkliges Trapez": [[0.6, 4], [6.4, 4], [4.8, 1.2], [2.2, 1.2]],
  "Trapez": [[0.6, 4], [6.4, 4], [4.2, 1.2], [1.4, 1.2]],
};
const quadFig = (name: string): Content => ({ t: "figure", width: 7, height: 5, items: [poly(QUAD_SHAPES[name])] });
/** Symmetrieachsen der Zeichnungen (für den Lösungsweg): je Achse zwei Punkte etwas außerhalb der Figur */
const QUAD_AXES: Record<string, [Pt, Pt][]> = {
  "Quadrat": [[[3.5, 0.2], [3.5, 4.8]], [[1.2, 2.5], [5.8, 2.5]], [[1.35, 0.35], [5.65, 4.65]], [[1.35, 4.65], [5.65, 0.35]]],
  "Rechteck": [[[3.5, 0.6], [3.5, 4.4]], [[0.3, 2.5], [6.7, 2.5]]],
  "Raute": [[[3.5, 0], [3.5, 5]], [[0.2, 2.5], [6.8, 2.5]]],
  "Drachenviereck": [[[3.5, -0.2], [3.5, 5.2]]],
  "gleichschenkliges Trapez": [[[3.5, 0.7], [3.5, 4.5]]],
  "Parallelogramm": [],
  "Trapez": [],
};
const quadAxesFig = (name: string): Content => ({ t: "figure", width: 7, height: 5, items: [poly(QUAD_SHAPES[name]), ...QUAD_AXES[name].map(([a, b]): FigureItem => ({ k: "segment", from: a, to: b, dashed: true, color: "muted" }))] });
const quadFigByLabel = (label: string): Content => quadFig([...QUADS, ALLG_TRAPEZ].find((q) => q.label === label)!.name);
const QUAD_NOTE = "„allgemein“ bzw. „kein Quadrat“ heißt: ohne Sonderfall, also z. B. ein Parallelogramm, das kein Rechteck und keine Raute ist.";

function viereckSymmetrie(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const qs = sample(rng, QUADS, 3);
    return {
      steps: [{ ...step(
        "Wie viele Symmetrieachsen hat jedes Viereck?",
        [text(QUAD_NOTE), { t: "table", figHead: "Form", head: [["Viereck"], ["Symmetrieachsen"]], figs: qs.map((q) => quadFig(q.name)), rows: qs.map((q) => [[q.label], [num(q.axes, { mistakes: q.name === "Rechteck" || q.name === "Raute" ? [card(4, "Prüfe jede mögliche Faltlinie – die Diagonalen und die Mittellinien – einzeln: Passen die Hälften wirklich genau aufeinander?", { tag: "Symmetrie" })] : q.name === "Parallelogramm" ? [card(2, "Faltet man ein allgemeines Parallelogramm an einer Diagonalen oder Mittellinie, passen die Hälften nicht aufeinander.", { tag: "Symmetrie" })] : [] })]]) }],
        `Nimm ${GENDER[qs[0].name] === "f" ? "die" : "das"} ${qs[0].label.replace("gleichschenkliges", "gleichschenklige")}: Welche Faltlinien legen die Hälften genau aufeinander?`,
        qs.map((q) => `${q.label}: ${q.axes}`).join(" · "),
      ), keyInstruction: "Wie viele Symmetrieachsen hat das Viereck?" }],
    };
  }
  if (level === 2) {
    const qs = sample(rng, [...QUADS, ALLG_TRAPEZ], 4);
    return {
      steps: [{ ...step(
        "Entscheide für jedes Viereck: Ist es punktsymmetrisch?",
        [text(QUAD_NOTE), { t: "table", figHead: "Form", head: [["Viereck"], ["punktsymmetrisch?"]], figs: qs.map((q) => quadFig(q.name)), rows: qs.map((q) => [[q.label], [selM(["ja", "nein"], q.point ? 0 : 1, { [q.point ? 1 : 0]: q.point
          ? "Bei einer 180°-Drehung um den Diagonalenschnittpunkt liegt jede Ecke auf der gegenüberliegenden – das Viereck ist punktsymmetrisch."
          : "Bei einer 180°-Drehung um den Diagonalenschnittpunkt liegt keine Ecke auf der gegenüberliegenden." })]]) }],
        `Nimm ${GENDER[qs[0].name] === "f" ? "die" : "das"} ${qs[0].label.replace("gleichschenkliges", "gleichschenklige")}: Wo landet jede Ecke bei einer Drehung um 180°?`,
        qs.map((q) => `${q.label}: ${q.point ? "ja" : "nein"}`).join(" · ") + ". Punktsymmetrisch sind genau die Parallelogramme (auch Rechteck, Raute, Quadrat).",
      ), hintRetry: "Drehe das erste Viereck um 180° um den Schnittpunkt der Diagonalen: Landet jede Ecke auf der gegenüberliegenden?", keyInstruction: "Ist das Viereck punktsymmetrisch?" }],
    };
  }
  const qs = sample(rng, QUADS.filter((q) => q.axes > 0), 3);
  return {
    steps: [step(
      "Wie viele Symmetrieachsen gehen durch Ecken, wie viele durch Seitenmitten?",
      [text(QUAD_NOTE), { t: "table", figHead: "Form", head: [["Viereck"], ["durch zwei Ecken (Winkelhalbierende)"], ["durch zwei Seitenmitten (Mittelsenkrechte)"]], figs: qs.map((q) => quadFig(q.name)), rows: qs.map((q) => [[q.label],
        [num(q.diag, { mistakes: [
          ...(q.midp !== q.diag ? [card(q.midp, `Das ist die Zahl der Achsen durch Seitenmitten; gefragt sind die Achsen durch zwei Ecken.`, { tag: "Achsenlage vertauscht" })] : []),
          ...(q.name === "Quadrat" ? [card(4, `Das sind alle vier Achsen zusammen; zähle nur die durch zwei Ecken.`, { why: "Zwei der vier Achsen des Quadrats sind seine Diagonalen. Die anderen zwei gehen durch Seitenmitten.", rule: "Achsen durch zwei Ecken liegen auf den Diagonalen.", tag: "alle Achsen gezählt" })] : []),
        ] })],
        [num(q.midp, { mistakes: [
          ...(q.diag !== q.midp ? [card(q.diag, `Das ist die Zahl der Achsen durch Ecken; gefragt sind die Achsen durch zwei Seitenmitten.`, { tag: "Achsenlage vertauscht" })] : []),
          ...(q.name === "Quadrat" ? [card(4, `Das sind alle vier Achsen zusammen; zähle nur die durch zwei Seitenmitten.`, { why: "Zwei der vier Achsen des Quadrats sind seine Mittellinien. Die anderen zwei gehen durch Ecken.", rule: "Achsen durch zwei Seitenmitten stehen senkrecht auf den Seiten.", tag: "alle Achsen gezählt" })] : []),
        ] })]] ) }],
      `Nimm ${GENDER[qs[0].name] === "f" ? "die" : "das"} ${qs[0].label.replace("gleichschenkliges", "gleichschenklige")}: Gehen seine Achsen durch Ecken oder durch Seitenmitten?`,
      qs.map((q) => `${q.label}: ${q.diag} durch Ecken, ${q.midp} durch Seitenmitten`).join(" · "),
    )],
  };
}

// viereck-aus-eigenschaften ---------------------------------------------------

/** Haus der Vierecke: X ⊆ Y */
const IS_A: Record<string, string[]> = {
  "Quadrat": ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachenviereck", "gleichschenkliges Trapez", "Trapez"],
  "Rechteck": ["Rechteck", "Parallelogramm", "gleichschenkliges Trapez", "Trapez"],
  "Raute": ["Raute", "Parallelogramm", "Drachenviereck", "Trapez"],
  "Parallelogramm": ["Parallelogramm", "Trapez"],
  "Drachenviereck": ["Drachenviereck"],
  "gleichschenkliges Trapez": ["gleichschenkliges Trapez", "Trapez"],
  "Trapez": ["Trapez"],
};
const GENDER: Record<string, "n" | "f"> = { "Quadrat": "n", "Rechteck": "n", "Raute": "f", "Parallelogramm": "n", "Drachenviereck": "n", "gleichschenkliges Trapez": "n", "Trapez": "n" };
const jede = (x: string) => (GENDER[x] === "f" ? "Jede " : "Jedes ") + x.replace("gleichschenkliges", "gleichschenklige");
const eine = (x: string) => (GENDER[x] === "f" ? "eine " : "ein ") + x;

/** Was ein Viereck der Art y ausmacht (Eigenschaft, die jede Vierecksart darunter haben muss) */
const QUAD_PROP: Record<string, string> = {
  "Quadrat": "vier gleich lange Seiten und vier rechte Winkel",
  "Rechteck": "vier rechte Winkel",
  "Raute": "vier gleich lange Seiten",
  "Parallelogramm": "zwei Paare paralleler Seiten",
  "Drachenviereck": "zwei Paare gleich langer Nachbarseiten",
  "gleichschenkliges Trapez": "eine Symmetrieachse durch die Mitten der beiden parallelen Seiten",
  "Trapez": "mindestens ein Paar paralleler Seiten",
};
/** Begründung bzw. Gegenbeispiel zu „Jede X ist ein Y“ (nennt das Urteil nicht) */
function quadReason(x: string, y: string, ok: boolean): string {
  const Eine = (n: string) => (GENDER[n] === "f" ? "Eine " : "Ein ") + n;
  if (ok) return x === y ? `${Eine(x)} ist genau die Vierecksart, die gemeint ist.` : `${Eine(x)} erfüllt alles, was ${eine(y)} ausmacht: ${QUAD_PROP[y]}.`;
  if (x === "Raute" && y === "gleichschenkliges Trapez") return "Die Symmetrieachsen einer Raute sind ihre Diagonalen. Eine Achse durch die Mitten zweier Seiten hat sie nicht.";
  return `${Eine(x)} hat nicht immer ${QUAD_PROP[y]}.`;
}

/** Symmetrie-Steckbrief zu einer Viereck-Beschriftung (für die Rückmeldung bei falscher Wahl) */
function quadFacts(label: string): string | undefined {
  const q = [...QUADS, ALLG_TRAPEZ].find((x) => x.label === label);
  if (!q) return undefined;
  const parts = [q.diag ? `${q.diag} durch Ecken` : "", q.midp ? `${q.midp} durch Seitenmitten` : ""].filter(Boolean).join(", ");
  const axes = q.axes === 0 ? "keine Symmetrieachse" : `${q.axes} Symmetrieachse${q.axes === 1 ? "" : "n"} (${parts})`;
  return `${label}: ${axes}, ${q.point ? "punktsymmetrisch" : "nicht punktsymmetrisch"}. Passt das zur gesuchten Eigenschaft?`;
}

/** Bildkarten: je Option eine Zeichnung des Vierecks ohne Symmetrieachsen; der Name bleibt darunter (Fingerabdruck wie ohne Bilder) */
function withQuadCards(node: Content): Content {
  if (node.t !== "choice") return node;
  return keyLike({ ...node, cards: node.options.map(quadFigByLabel) }, node);
}

function viereckAusEigenschaften(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const PROPS: { t: string; test: (q: Quad) => boolean }[] = level === 1
      ? [
        { t: "mindestens zwei Symmetrieachsen", test: (q) => q.axes >= 2 },
        { t: "genau eine Symmetrieachse", test: (q) => q.axes === 1 },
        { t: "keine Symmetrieachse", test: (q) => q.axes === 0 },
        { t: "mindestens eine Symmetrieachse", test: (q) => q.axes >= 1 },
        { t: "genau zwei Symmetrieachsen", test: (q) => q.axes === 2 },
        { t: "vier Symmetrieachsen", test: (q) => q.axes === 4 },
        { t: "höchstens eine Symmetrieachse", test: (q) => q.axes <= 1 },
        { t: "mehr als zwei Symmetrieachsen", test: (q) => q.axes > 2 },
      ]
      : [
        { t: "genau eine Symmetrieachse, und diese geht durch zwei Ecken", test: (q) => q.axes === 1 && q.diag === 1 },
        { t: "genau eine Symmetrieachse, und diese geht durch zwei Seitenmitten", test: (q) => q.axes === 1 && q.midp === 1 },
        { t: "punktsymmetrisch, aber nicht achsensymmetrisch", test: (q) => q.point && q.axes === 0 },
        { t: "punktsymmetrisch und achsensymmetrisch", test: (q) => q.point && q.axes > 0 },
        { t: "achsensymmetrisch, aber nicht punktsymmetrisch", test: (q) => !q.point && q.axes > 0 },
        { t: "Symmetrieachsen nur durch Ecken", test: (q) => q.diag > 0 && q.midp === 0 },
        { t: "Symmetrieachsen nur durch Seitenmitten", test: (q) => q.midp > 0 && q.diag === 0 },
      ];
    for (;;) {
      const prop = pick(rng, PROPS);
      const shown = sample(rng, [...QUADS, ALLG_TRAPEZ], randInt(rng, 4, 7));
      const correct = shown.filter(prop.test).map((q) => q.label);
      const wrong = shown.filter((q) => !prop.test(q)).map((q) => q.label);
      if (!correct.length || !wrong.length) continue;
      return {
        intro: [text(QUAD_NOTE)],
        steps: [{ ...step(
          `Welche dieser Vierecke haben diese Eigenschaft: ${prop.t}? Wähle alle aus.`,
          [withQuadCards(withCards(multi(rng, correct, wrong), (o) => quadFacts(o), () => "Es fehlt noch ein Viereck mit dieser Eigenschaft. Prüfe die Vierecke, die du nicht angekreuzt hast, Symmetrie für Symmetrie."))],
          `Nimm zuerst ${GENDER[shown[0].name] === "f" ? "die" : "das"} ${shown[0].label.replace("gleichschenkliges", "gleichschenklige")}: Wie viele Achsen und welche Lage hat es?`,
          `${prop.t}: ${correct.join(", ")}`,
        ), hintRetry: `Zähle ${GENDER[shown[0].name] === "f" ? "bei der" : "beim"} ${shown[0].label.replace("gleichschenkliges", "gleichschenkligen")} die Achsen und prüfe, ob sie durch Ecken oder durch Seitenmitten gehen. Passt das zu „${prop.t}“?`, worked: [
          { title: "Vorgehen", text: "Denke an die Symmetrien jeder Vierecksart: Achsen durch Ecken (Diagonalen), Achsen durch Seitenmitten, Drehung um 180°." },
          // Achsen eingezeichnet: so wird „durch Ecken / durch Seitenmitten“ sichtbar
          { title: "Symmetrieachsen", text: `${prop.t}: ${correct.join(", ")}`, show: [{ t: "figrow", items: shown.map((q) => ({ content: quadAxesFig(q.name), label: `${q.label.replace(/\((\S+) /, "($1\u00a0")}\n${q.axes === 1 ? "1\u00a0Achse" : `${q.axes}\u00a0Achsen`}` })) } as Content] },
        ] }],
      };
    }
  }
  const names = Object.keys(IS_A);
  const rows: { text: string; ok: boolean; reason: string }[] = [];
  const used = new Set<string>();
  const nTrue = pick(rng, [1, 2, 2, 3]); // im Mittel gleich viele „stimmt“ und „stimmt nicht“
  while (rows.length < 4) {
    const [x, y] = sample(rng, names, 2);
    const key = x + "|" + y;
    if (used.has(key)) continue;
    const ok = IS_A[x].includes(y);
    if (rows.filter((r) => r.ok === ok).length >= (ok ? nTrue : 4 - nTrue)) continue;
    used.add(key);
    rows.push({ text: `${jede(x)} ist ${eine(y)}.`, ok, reason: quadReason(x, y, ok) });
  }
  return {
    steps: [{
      ...step(
        "Stimmt die Aussage? Entscheide für jede Zeile.",
        [truthTableM(rows)],
        `Nimm die erste Zeile: ${rows[0].text} Prüfe sie am Haus der Vierecke.`,
        rows.map((r) => `${r.text} – ${r.ok ? "stimmt" : "stimmt nicht"}`).join(" · "),
      ),
      hintRetry: "Prüfe die erste Aussage zuerst an einer Vierecksart, für die du die Symmetrieachsen kennst. Gilt sie dann für jede Vierecksart?",
      worked: claimWorked(rows, "Aussage"),
    }],
  };
}

// viereck-durch-spiegeln ------------------------------------------------------

const QUAD_NAMES = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachenviereck", "Trapez"];

/** Einordnung eines Vierecks PQRS (Ecken der Reihe nach): genaueste Vierecksart oder null (nicht konvex/entartet) */
function classifyQuad(Q: Pt[]): string | null {
  const ang = interiorAngles(Q);
  if (ang.some((v) => v < 1 || v > 179)) return null;
  const eq = (x: number, y: number) => Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(x));
  const sq = [0, 1, 2, 3].map((i) => (Q[i][0] - Q[(i + 1) % 4][0]) ** 2 + (Q[i][1] - Q[(i + 1) % 4][1]) ** 2);
  const allEq = sq.every((v) => eq(v, sq[0]));
  const right = ang.every((v) => Math.abs(v - 90) < 1e-6);
  const par = (i: number) => { const u = [Q[(i + 1) % 4][0] - Q[i][0], Q[(i + 1) % 4][1] - Q[i][1]], w = [Q[(i + 3) % 4][0] - Q[(i + 2) % 4][0], Q[(i + 3) % 4][1] - Q[(i + 2) % 4][1]]; return Math.abs(u[0] * w[1] - u[1] * w[0]) < 1e-6; };
  if (allEq && right) return "Quadrat";
  if (right) return "Rechteck";
  if (allEq) return "Raute";
  if (par(0) && par(1)) return "Parallelogramm";
  if ((eq(sq[0], sq[1]) && eq(sq[2], sq[3])) || (eq(sq[1], sq[2]) && eq(sq[3], sq[0]))) return "Drachenviereck";
  if (par(0) || par(1)) return "Trapez";
  return "allgemeines Viereck";
}

function viereckSpiegeln(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    for (let attempt = 0; attempt < 300; attempt++) {
      let P: Pt[] = [];
      let kind = "";
      const ox = randInt(rng, 1, 3), oy = randInt(rng, 1, 3);
      const t = level === 1 ? pick(rng, [0, 0, 0, 1, 1, 1, 2]) : randInt(rng, 0, 4);
      if (level === 1) {
        const w = randInt(rng, 2, 4), h = randInt(rng, 2, 6);
        if (t === 0 || t === 1) { P = [[ox, oy + h], [ox + 2 * w, oy + h], [ox + w, oy]]; kind = t === 0 ? "iso-base" : "iso-leg"; if (w * w + h * h === 4 * w * w) continue; }
        else { const a = randInt(rng, 3, 6); P = [[ox, oy + a], [ox + a, oy + a], [ox, oy]]; kind = "riso-hyp"; }
      } else {
        if (t <= 1) { const a = randInt(rng, 3, 7), b = randInt(rng, 2, 6); if (a === b) continue; P = [[ox, oy + b], [ox + a, oy + b], [ox, oy]]; kind = t === 0 ? "right-hyp" : "right-mid"; }
        else if (t === 2) { const w = randInt(rng, 2, 4), h = randInt(rng, 2, 6); P = [[ox, oy + h], [ox + 2 * w, oy + h], [ox + w, oy]]; kind = "iso-mid"; if (w * w + h * h === 4 * w * w) continue; }
        else { P = [[ox + randInt(rng, 0, 2), oy + randInt(rng, 4, 6)], [ox + randInt(rng, 6, 9), oy + randInt(rng, 4, 6)], [ox + randInt(rng, 2, 6), oy + randInt(rng, 0, 1)]]; kind = t === 3 ? "gen-long" : "gen-mid"; }
      }
      // zufällige Lage: spiegeln bzw. vertauschen (Längen und Winkel bleiben gleich)
      const swap = rng() < 0.4, fx = rng() < 0.5, fy = rng() < 0.3;
      P = P.map(([x, y]) => { let q: Pt = swap ? [y, x] : [x, y]; if (fx) q = [14 - q[0], q[1]]; if (fy) q = [q[0], 12 - q[1]]; return q; });
      const sides = [d2(P[0], P[1]), d2(P[1], P[2]), d2(P[2], P[0])];
      if (kind.startsWith("gen")) {
        if (new Set(sides).size < 3) continue;
        const ang = interiorAngles(P);
        if (ang.some((a) => a > 88 || a < 25)) continue;
      }
      // Spiegelseite bestimmen (Index i: Seite von P[i] nach P[i+1])
      let side = 0, answer = "", how = "";
      const longest = sides.indexOf(Math.max(...sides));
      if (kind === "iso-base") { side = 0; answer = "Raute"; how = "an der Basis gespiegelt"; }
      if (kind === "iso-leg") { side = 1; answer = "Drachenviereck"; how = "an einem Schenkel gespiegelt"; }
      if (kind === "riso-hyp") { side = 1; answer = "Quadrat"; how = "an der längsten Seite gespiegelt"; }
      if (kind === "right-hyp") { side = 1; answer = "Drachenviereck"; how = "an der längsten Seite gespiegelt"; }
      if (kind === "gen-long") { side = longest; answer = "Drachenviereck"; how = "an der längsten Seite gespiegelt"; }
      const pointMirror = kind.endsWith("mid");
      if (kind === "right-mid") { side = 1; answer = "Rechteck"; how = "am Mittelpunkt der längsten Seite gespiegelt"; }
      if (kind === "iso-mid") { side = 0; answer = "Raute"; how = "am Mittelpunkt der Basis gespiegelt"; }
      if (kind === "gen-mid") { side = randInt(rng, 0, 2); answer = "Parallelogramm"; how = "am Mittelpunkt einer Seite gespiegelt"; }
      const a = P[side], b = P[(side + 1) % 3], c3 = P[(side + 2) % 3];
      // Bildpunkt berechnen und das entstehende Viereck selbst einordnen (keine festen Annahmen)
      let img: Pt;
      if (pointMirror) img = [a[0] + b[0] - c3[0], a[1] + b[1] - c3[1]];
      else {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const t = ((c3[0] - a[0]) * dx + (c3[1] - a[1]) * dy) / (dx * dx + dy * dy);
        const f: Pt = [a[0] + t * dx, a[1] + t * dy];
        img = [2 * f[0] - c3[0], 2 * f[1] - c3[1]];
      }
      const cls = classifyQuad([a, c3, b, img]);
      if (!cls || cls !== answer) continue;
      // gleich lange Seiten und rechte Winkel im Dreieck kennzeichnen (die Aufgabe hängt davon ab)
      const sl = [0, 1, 2].map((i) => d2(P[i], P[(i + 1) % 3]));
      const tickOf = (i: number) => (sl.filter((v) => v === sl[i]).length > 1 ? 1 : undefined);
      const items: FigureItem[] = [poly(P), ...[0, 1, 2].map((i) => seg(P[i], P[(i + 1) % 3], tickOf(i) ? { ticks: 1 } : {})), ...P.map((p, i) => pt(p, "ABC"[i]))];
      const ang = interiorAngles(P);
      ang.forEach((v, i) => { if (Math.abs(v - 90) < 1e-6) items.push(rightMark(P[i], P[(i + 1) % 3], P[(i + 2) % 3])); });
      if (pointMirror) items.push(seg(a, b, { color: "coral" }), pt(mid(a, b), "M"));
      else items.push(seg(a, b, { color: "coral", extend: "line", dashed: true }));
      const names = "ABC";
      const sideName = names[side] + names[(side + 1) % 3];
      const isoT = new Set(sl).size < 3, rightT = ang.some((v) => Math.abs(v - 90) < 1e-6);
      const triName = `Das ${[isoT ? "gleichschenklige" : "", rightT ? "rechtwinklige" : ""].filter(Boolean).join(", ") || ""} Dreieck ABC`.replace("Das  ", "Das ");
      const intro = pointMirror
        ? `${triName} wird am Mittelpunkt M der Seite ${sideName} gespiegelt (Punktspiegelung).`
        : `${triName} wird an der Geraden durch ${sideName} gespiegelt.`;
      const reasons: Record<string, string> = {
        Raute: "Alle vier Seiten sind gleich lang.",
        Drachenviereck: "Je zwei benachbarte Seiten sind gleich lang, die Spiegelachse ist eine Diagonale.",
        Quadrat: "Alle Seiten gleich lang und rechte Winkel.",
        Rechteck: "Gegenüberliegende Seiten sind parallel und gleich lang, dazu rechte Winkel.",
        Parallelogramm: "Gegenüberliegende Seiten sind parallel und gleich lang.",
      };
      const mir = names[(side + 2) % 3];
      const imageSides: FigureItem[] = pointMirror
        ? [seg(a, img, { color: "accent" }), seg(img, b, { color: "accent" })]
        : [seg(a, img, { color: "accent", dashed: true }), seg(img, b, { color: "accent", dashed: true })];
      const imgItems: FigureItem[] = [...items, ...imageSides];
      const quadItems: FigureItem[] = [...items, ...(pointMirror ? imageSides : [seg(a, img, { color: "accent" }), seg(img, b, { color: "accent" })])];
      return {
        intro: [text(intro)],
        steps: [{ ...step(
          "Welches Viereck entsteht aus Dreieck und Bilddreieck? Wähle die genaueste Bezeichnung.",
          [figure(items, { margin: 1, grid: true, extra: [[P[0][0] + 10, P[0][1] + 8]] }), withCards(single(rng, answer, QUAD_NAMES.filter((q) => q !== answer)), (o) => (IS_A[answer]?.includes(o)
            ? `Ein${GENDER[o] === "f" ? "e" : ""} ${o} ist das auch, aber es geht genauer: Vergleiche alle vier Seiten und alle Winkel.`
            : `Ein${GENDER[o] === "f" ? "e" : ""} ${o} hat ${QUAD_PROP[o]}. Trifft das hier zu? Vergleiche die Seiten und Winkel der Figur.`))],
          `Spiegle ${mir} an ${pointMirror ? "M" : `der Geraden durch ${sideName}`}. Wo liegt der Bildpunkt?`,
          `${how}: ${answer}. ${reasons[answer]}`,
        ), worked: [
          {
            title: "Bildpunkt bestimmen",
            text: pointMirror ? `Beim Spiegeln am Mittelpunkt M der Seite ${sideName} liegt der Bildpunkt von ${mir} auf der anderen Seite von M – genauso weit wie ${mir}.` : `Beim Spiegeln an der Geraden durch ${sideName} liegt der Bildpunkt von ${mir} genauso weit hinter der Geraden wie ${mir} davor.`,
            show: [figure(imgItems, { margin: 1, grid: true, extra: [[P[0][0] + 10, P[0][1] + 8]] })],
          },
          {
            title: "Viereck einordnen",
            text: `${how}: ${answer}. ${reasons[answer]}`,
            show: [figure(quadItems, { margin: 1, grid: true, extra: [[P[0][0] + 10, P[0][1] + 8]] })],
          },
        ] }],
      };
    }
  }
  // Stufe 3: vierten Punkt setzen
  for (let attempt = 0; attempt < 500; attempt++) {
    const type = pick(rng, ["Parallelogramm", "Rechteck", "Raute", "Quadrat", "Drachenviereck"]);
    const B: Pt = [randInt(rng, 3, 6), randInt(rng, 2, 6)];
    let A: Pt, C: Pt;
    const u: Pt = [randInt(rng, -4, 4), randInt(rng, -4, 4)];
    if (u[0] === 0 && u[1] === 0) continue;
    if (type === "Parallelogramm") { A = [B[0] + u[0], B[1] + u[1]]; C = [B[0] + randInt(rng, -4, 4), B[1] + randInt(rng, -4, 4)]; }
    else if (type === "Rechteck") { const k = randInt(rng, 1, 2); A = [B[0] + u[0], B[1] + u[1]]; C = [B[0] - u[1] * k, B[1] + u[0] * k]; }
    else if (type === "Quadrat") { A = [B[0] + u[0], B[1] + u[1]]; C = [B[0] - u[1], B[1] + u[0]]; }
    else if (type === "Raute") { A = [B[0] + u[0], B[1] + u[1]]; const v: Pt = pick(rng, [[u[1], u[0]], [-u[1], -u[0]], [u[0], -u[1]], [-u[0], u[1]]] as Pt[]); C = [B[0] + v[0], B[1] + v[1]]; }
    else { A = [B[0] + u[0], B[1] + u[1]]; C = [A[0] + (rng() < 0.5 ? randInt(rng, 5, 8) : 0), A[1] + (rng() < 0.5 ? 0 : 0)]; if (C[0] === A[0]) C = [A[0], A[1] + randInt(rng, 5, 7)]; }
    let D: Pt;
    if (type === "Drachenviereck") {
      // D = Spiegelbild von B an AC (AC waagerecht oder senkrecht)
      D = A[1] === C[1] ? [B[0], 2 * A[1] - B[1]] : [2 * A[0] - B[0], B[1]];
    } else D = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
    const pts = [A, B, C, D];
    if (pts.some((p) => p[0] < 0 || p[1] < 0 || p[0] > 12 || p[1] > 10)) continue;
    if (new Set(pts.map((p) => p.join(","))).size < 4) continue;
    // nicht entartet, konvex, und nicht versehentlich spezieller (für Parallelogramm/Rechteck/Raute/Drachen)
    const ang = interiorAngles(pts);
    if (ang.some((a) => a < 20 || a > 160)) continue;
    const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const sidesEq = d2(A, B) === d2(B, C);
    const right = Math.abs(ang[1] - 90) < 0.5;
    if (type === "Parallelogramm" && (sidesEq || right)) continue;
    if (type === "Rechteck" && sidesEq) continue;
    if (type === "Raute" && right) continue;
    if (type === "Drachenviereck" && (d2(A, B) === d2(B, C) || Math.abs(ang[1] - 90) < 0.5 || d2(B, D) === d2(A, C))) continue;
    if (type === "Drachenviereck" && ang.some((a) => a > 180)) continue;
    return {
      steps: [{ ...step(
        `Setze den Punkt D so, dass ABCD ${eine(type)} ist.`,
        [{ t: "coord", xMax: 12, yMax: 10, points: [{ at: flip(A), label: "A" }, { at: flip(B), label: "B" }, { at: flip(C), label: "C" }], lines: [{ points: [flip(A), flip(B), flip(C)] }], place: [{ gap: "gridpoint", label: "D", answer: flip(D) }] }],
        type === "Drachenviereck" ? "Spiegle B an der Diagonalen AC. Wo liegt der Bildpunkt D?" : "Gehe von B nach C: Wie viele Kästchen rechts, wie viele oben? Wie gehst du dann von A aus?",
        `D(${flip(D)[0]}|${flip(D)[1]})`,
      ), hintRetry: type === "Drachenviereck"
        ? "D liegt als Bildpunkt von B auf der anderen Seite der Diagonalen AC, gleich weit von ihr entfernt wie B."
        : `Von B nach C sind es ${Math.abs(C[0] - B[0])} Kästchen nach ${C[0] >= B[0] ? "rechts" : "links"} und ${Math.abs(C[1] - B[1])} Kästchen nach ${C[1] >= B[1] ? "unten" : "oben"}. Gehe von A aus genauso.` }],
    };
  }
  return viereckSpiegeln(2, rng);
}

/** Kästchen-Koordinaten (y nach unten) → Koordinatensystem (y nach oben), Höhe 10 */
const flip = (p: Pt): Pt => [p[0], 10 - p[1]];

// viereck-winkel-berechnen ----------------------------------------------------

function viereckWinkel(level: Level, rng: Rng): Draft {
  const g = ["α", "β", "γ", "δ"];
  const names = ["A", "B", "C", "D"];
  if (level <= 2) {
    const raute = level === 2 && rng() < 0.5;
    let a = 0;
    do a = randInt(rng, 35, 145); while (Math.abs(a - 90) < 6);
    const aj = jitter(rng, a, 30, 150);
    const A: Pt = [0, 0], B: Pt = [raute ? 6 : 9, 0];
    const D = polar(A, raute ? 6 : randInt(rng, 5, 6), aj);
    const C: Pt = [B[0] + D[0], B[1] + D[1]];
    const P = [A, B, C, D];
    const v = [a, 180 - a, a, 180 - a];
    const giv = randInt(rng, 0, 3);
    const segs: FigureItem[] = raute ? P.map((p, i) => seg(p, P[(i + 1) % 4], { ticks: 1 })) : [seg(A, B, { parallel: 1 }), seg(D, C, { parallel: 1 }), seg(B, C, { parallel: 2 }), seg(A, D, { parallel: 2 })];
    const kindName = raute ? "Raute" : "Parallelogramm";
    if (level === 1) {
      const opp = (giv + 2) % 4;
      const items: FigureItem[] = [...segs, ...P.map((p, i) => pt(p, names[i])), innerArc(P, giv, `${v[giv]}°`, "muted"), innerArc(P, opp, g[opp], "accent")];
      return {
        intro: [text(`ABCD ist ein ${kindName}.`)],
        steps: [step(`Wie groß ist ${g[opp]}?`, [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(`${g[opp]} = `, angGap(v[opp], [mistake(180 - v[giv], "Im Parallelogramm sind gegenüberliegende Winkel gleich groß.")]))], `Der gegebene Winkel ist ${v[giv]}° groß. Welcher Winkel liegt ihm gegenüber?`, `${g[opp]} = ${g[giv]} = ${v[giv]}° (gegenüberliegende Winkel)`)],
      };
    }
    const items: FigureItem[] = [...segs, ...P.map((p, i) => pt(p, names[i])), ...P.map((_, i) => innerArc(P, i, i === giv ? `${v[giv]}°` : g[i], i === giv ? "muted" : "accent"))];
    const others = [0, 1, 2, 3].filter((i) => i !== giv);
    return {
      intro: [text(`ABCD ist ${eine(kindName)}.`)],
      steps: [{ ...step("Berechne die anderen drei Winkel.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(...others.flatMap((i, k) => [k ? "   " : "", `${g[i]} = `, angGap(v[i], [i === (giv + 2) % 4
        ? card(180 - v[i], `Das ist der benachbarte Winkel (180° − ${v[giv]}° = ${180 - v[giv]}°); der gegenüberliegende ist gleich groß.`, { why: `${g[i]} liegt ${g[giv]} gegenüber. Du hast den benachbarten Winkel genommen.`, rule: "Gegenüberliegende Winkel sind gleich groß; benachbarte ergänzen sich zu 180°.", tag: "Nachbarwinkel statt Gegenwinkel" })
        : card(180 - v[i], `Das ist der gegebene Winkel ${g[giv]} (${v[giv]}°); benachbarte Winkel ergänzen sich zu 180°.`, { why: `${g[i]} liegt neben ${g[giv]}. Du hast den gegebenen Winkel noch einmal genommen.`, rule: "Gegenüberliegende Winkel sind gleich groß; benachbarte ergänzen sich zu 180°.", tag: "Gegenwinkel statt Nachbarwinkel" })])]))], `Der gegebene Winkel ist ${v[giv]}°. Welcher liegt gegenüber, welche liegen daneben?`, others.map((i) => (i === (giv + 2) % 4 ? `${g[i]} = ${v[giv]}° (gegenüberliegender Winkel)` : `${g[i]} = 180° − ${v[giv]}° = ${v[i]}° (benachbarter Winkel)`)).join(", ")), hintRetry: `Der Winkel gegenüber von ${v[giv]}° ist genauso groß. Prüfe, welche beiden Winkel daneben liegen.` }],
    };
  }
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    // Drachenviereck mit Achse AC
    for (;;) {
      const a = randInt(rng, 40, 130), c = randInt(rng, 40, 130);
      const b = (360 - a - c) / 2;
      if (!Number.isInteger(b) || b < 40 || b > 150 || a === c) continue;
      const aj = jitter(rng, a, 30, 150), cj = jitter(rng, c, 30, 150);
      const h = 3.5;
      const p = h / Math.tan((aj / 2) * Math.PI / 180);
      const q = h / Math.tan((cj / 2) * Math.PI / 180);
      const A: Pt = [0, 0], B: Pt = [p, h], C: Pt = [p + q, 0], D: Pt = [p, -h];
      const P = [A, B, C, D];
      const items: FigureItem[] = [seg(A, B, { ticks: 1 }), seg(A, D, { ticks: 1 }), seg(B, C, { ticks: 2 }), seg(C, D, { ticks: 2 }), seg(A, C, { dashed: true, color: "muted" }), ...P.map((pp, i) => pt(pp, names[i])), innerArc(P, 0, `${a}°`, "muted"), innerArc(P, 2, `${c}°`, "muted"), innerArc(P, 1, "β", "accent"), innerArc(P, 3, "δ", "accent")];
      return {
        intro: [text("ABCD ist ein Drachenviereck mit der Symmetrieachse AC.")],
        steps: [{ ...step("Berechne β und δ.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("β = ", angGap(b, [mistake(360 - a - c, "β und δ sind gleich groß und teilen sich den Rest."), mistake(180 - a, "Im Drachenviereck ergänzen sich benachbarte Winkel nicht zu 180°.")]), "   δ = ", angGap(b))], `Die Winkel bei A und C sind ${a}° und ${c}°. Wie viel bleibt für β und δ zusammen?`, `β = δ = (360° − ${a}° − ${c}°) : 2 = ${b}°`), hintRetry: `Von 360° ziehst du ${a}° und ${c}° ab, dann bleiben ${360 - a - c}° für β und δ zusammen. Teile diesen Rest durch 2.` }],
      };
    }
  }
  if (kind === 1) {
    // gleichschenkliges Trapez
    const a = randInt(rng, 45, 80);
    const aj = jitter(rng, a, 35, 85);
    const L = 10, s = 5;
    const A: Pt = [0, 0], B: Pt = [L, 0], D = polar(A, s, aj), C = polar(B, s, 180 - aj);
    const P = [A, B, C, D];
    const giv = randInt(rng, 0, 3);
    const v = [a, a, 180 - a, 180 - a];
    const items: FigureItem[] = [seg(A, B, { parallel: 1 }), seg(D, C, { parallel: 1 }), seg(B, C, { ticks: 1 }), seg(A, D, { ticks: 1 }), ...P.map((pp, i) => pt(pp, names[i])), ...P.map((_, i) => innerArc(P, i, i === giv ? `${v[giv]}°` : g[i], i === giv ? "muted" : "accent"))];
    const others = [0, 1, 2, 3].filter((i) => i !== giv);
    return {
      intro: [text("ABCD ist ein gleichschenkliges Trapez mit AB ∥ CD.")],
      steps: [{ ...step("Berechne die anderen drei Winkel.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text(...others.flatMap((i, k) => [k ? "   " : "", `${g[i]} = `, angGap(v[i], [mistake(180 - v[i], "Die beiden Winkel an einer Grundseite sind gleich groß; die an einem Schenkel ergänzen sich zu 180°.")])]))], `Der gegebene Winkel ${g[giv]} ist ${v[giv]}° groß. Welcher Winkel ist genauso groß?`, `α = β = ${a}°, γ = δ = 180° − ${a}° = ${180 - a}°`), hintRetry: `Der Winkel ${g[giv ^ 1]} ist genauso groß wie ${g[giv]}. Prüfe bei den beiden anderen, wie sie zu ${g[giv]} liegen.` }],
    };
  }
  // Raute mit Diagonalen
  const a = randStep(rng, 40, 140, 2);
  if (a === 90) return viereckWinkel(level, rng);
  const aj = jitter(rng, a, 30, 150);
  const A: Pt = [0, 0], B: Pt = [6, 0], D = polar(A, 6, aj), C: Pt = [B[0] + D[0], B[1] + D[1]];
  const M = mid(A, C);
  const P = [A, B, C, D];
  const items: FigureItem[] = [...P.map((p, i) => seg(p, P[(i + 1) % 4], { ticks: 1 })), seg(A, C, { dashed: true }), seg(B, D, { dashed: true }), ...P.map((p, i) => pt(p, names[i])), pt(M, "M"), innerArc(P, 0, `${a}°`, "muted"), arcMark(B, M, A, "ε", { color: "accent" }), arcMark(A, B, M, "φ", { color: "accent", r: 2 })];
  return {
    intro: [text("ABCD ist eine Raute, M ist der Schnittpunkt der Diagonalen.")],
    steps: [
      { ...step("Berechne φ = ∢BAM.", [figure(items, { margin: 1.6 }), NOT_TO_SCALE, text("φ = ", angGap(a / 2, [mistake(a, "Die Diagonale AC halbiert den Winkel bei A.")]))], `Der Winkel bei A ist ${a}° groß. Welchen Anteil davon bildet φ?`, `φ = ${a}° : 2 = ${a / 2}°`), hintRetry: "Die Diagonale AC ist eine Symmetrieachse der Raute. Was folgt daraus für die beiden Teile des Winkels bei A?" },
      { ...step("Berechne ε = ∢MBA.", [figure(items, { margin: 1.6 }), text("ε = ", angGap(90 - a / 2, [mistake(180 - a / 2, "Die Diagonalen einer Raute stehen senkrecht aufeinander: Bei M ist ein rechter Winkel.")]))], "Im Dreieck ABM ist die Winkelsumme 180°, bei M ein rechter Winkel. Wie viel bleibt für ε?", `ε = 180° − 90° − ${a / 2}° = ${90 - a / 2}°`), hintRetry: "Bei M liegt ein rechter Winkel, also 90°. Von den 180° bleiben nach Abzug der 90° noch 90°, davon ziehst du φ ab." },
    ],
  };
}

// viereck-falten --------------------------------------------------------------

const FOLD_RESULTS = ["Rechteck", "Quadrat", "gleichschenklig-rechtwinkliges Dreieck", "gleichschenkliges Dreieck", "rechtwinkliges Dreieck", "Dreieck ohne gleich lange Seiten", "Trapez mit zwei rechten Winkeln", "Raute", "Parallelogramm"];

/** Was eine gefaltete Figur der genannten Art ausmacht (für die Rückmeldung bei falscher Wahl) */
const FOLD_PROP: Record<string, string> = {
  "Rechteck": "vier rechte Winkel",
  "Quadrat": "vier rechte Winkel und vier gleich lange Seiten",
  "gleichschenklig-rechtwinkliges Dreieck": "einen rechten Winkel und zwei gleich lange Seiten",
  "gleichschenkliges Dreieck": "zwei gleich lange Seiten",
  "rechtwinkliges Dreieck": "einen rechten Winkel",
  "Dreieck ohne gleich lange Seiten": "drei verschieden lange Seiten",
  "Trapez mit zwei rechten Winkeln": "ein Paar paralleler Seiten und zwei rechte Winkel",
  "Raute": "vier gleich lange Seiten",
  "Parallelogramm": "zwei Paare paralleler Seiten",
};

function viereckFalten(level: Level, rng: Rng): Draft {
  type Fold = { shape: string; P: Pt[]; lines: [Pt, Pt][]; half: Pt[]; result: string; why: string };
  const folds: (() => Fold)[] = [];
  if (level === 1) {
    folds.push(() => { const w = randInt(rng, 6, 10), h = randInt(rng, 3, 6); if (w === 2 * h || w === h) return folds[0](); const vertical = rng() < 0.5; return { shape: "Rechteck", P: [[0, 0], [w, 0], [w, h], [0, h]], lines: [vertical ? [[w / 2, -1], [w / 2, h + 1]] : [[-1, h / 2], [w + 1, h / 2]]], half: vertical ? [[0, 0], [w / 2, 0], [w / 2, h], [0, h]] : [[0, 0], [w, 0], [w, h / 2], [0, h / 2]], result: "Rechteck", why: "Die Hälfte eines Rechtecks entlang einer Mittellinie ist wieder ein Rechteck." }; });
    folds.push(() => { const s = randInt(rng, 4, 8); const d = rng() < 0.5; return { shape: "Quadrat", P: [[0, 0], [s, 0], [s, s], [0, s]], lines: [d ? [[-0.8, -0.8], [s + 0.8, s + 0.8]] : [[s + 0.8, -0.8], [-0.8, s + 0.8]]], half: d ? [[0, 0], [s, 0], [s, s]] : [[0, 0], [s, 0], [0, s]], result: "gleichschenklig-rechtwinkliges Dreieck", why: "Faltet man ein Quadrat an einer Diagonalen, entsteht ein Dreieck mit zwei gleich langen Seiten und einem rechten Winkel." }; });
    folds.push(() => { const s = randInt(rng, 4, 8); const v = rng() < 0.5; return { shape: "Quadrat", P: [[0, 0], [s, 0], [s, s], [0, s]], lines: [v ? [[s / 2, -1], [s / 2, s + 1]] : [[-1, s / 2], [s + 1, s / 2]]], half: v ? [[0, 0], [s / 2, 0], [s / 2, s], [0, s]] : [[0, 0], [s, 0], [s, s / 2], [0, s / 2]], result: "Rechteck", why: "Die Hälfte eines Quadrats entlang einer Mittellinie ist ein Rechteck (doppelt so lang wie breit)." }; });
  } else if (level === 2) {
    folds.push(() => { const a = randInt(rng, 3, 5), b = randInt(rng, 2, 4); if (a === b) return folds[0](); const P: Pt[] = [[0, 0], [a, -b], [2 * a, 0], [a, b]]; const long = rng() < 0.5; return { shape: "Raute", P, lines: [long ? [[-1, 0], [2 * a + 1, 0]] : [[a, -b - 1], [a, b + 1]]], half: long ? [[0, 0], [a, -b], [2 * a, 0]] : [[0, 0], [a, -b], [a, b]], result: "gleichschenkliges Dreieck", why: "Die Hälfte einer Raute entlang einer Diagonalen hat zwei gleich lange Seiten (zwei Rautenseiten)." }; });
    folds.push(() => { const p = randInt(rng, 2, 3), q = randInt(rng, 4, 7), h = randInt(rng, 2, 4); const P: Pt[] = [[0, 0], [p, -h], [p + q, 0], [p, h]]; return { shape: "Drachenviereck", P, lines: [[[-1, 0], [p + q + 1, 0]]], half: [[0, 0], [p, -h], [p + q, 0]], result: "Dreieck ohne gleich lange Seiten", why: "Die Hälfte eines Drachenvierecks hat eine kurze Seite, eine lange Seite und die Diagonale – alle verschieden lang." }; });
  } else {
    folds.push(() => { const L = randInt(rng, 8, 12), top = randInt(rng, 3, L - 3), h = randInt(rng, 3, 5); if ((L - top) % 2) return folds[0](); const o = (L - top) / 2; const P: Pt[] = [[0, h], [L, h], [L - o, 0], [o, 0]]; return { shape: "gleichschenkliges Trapez", P, lines: [[[L / 2, -1], [L / 2, h + 1]]], half: [[L / 2, h], [L, h], [L - o, 0], [L / 2, 0]], result: "Trapez mit zwei rechten Winkeln", why: "Die Achse steht senkrecht auf beiden parallelen Seiten – dort entstehen rechte Winkel." }; });
    folds.push(() => { const w = randInt(rng, 6, 10), h = randInt(rng, 3, 6); if (w === 2 * h || w === h) return folds[0](); return { shape: "Rechteck", P: [[0, 0], [w, 0], [w, h], [0, h]], lines: [[[w / 2, -1], [w / 2, h + 1]], [[-1, h / 2], [w + 1, h / 2]]], half: [[0, 0], [w / 2, 0], [w / 2, h / 2], [0, h / 2]], result: "Rechteck", why: "Nach zweimal Falten bleibt ein Viertel des Rechtecks übrig – wieder ein Rechteck." }; });
    folds.push(() => { const s = randInt(rng, 4, 8); return { shape: "Quadrat", P: [[0, 0], [s, 0], [s, s], [0, s]], lines: [[[s / 2, -1], [s / 2, s + 1]], [[-1, s / 2], [s + 1, s / 2]]], half: [[0, 0], [s / 2, 0], [s / 2, s / 2], [0, s / 2]], result: "Quadrat", why: "Nach dem Falten an beiden Mittellinien bleibt ein kleines Quadrat übrig." }; });
    folds.push(() => { const s = randInt(rng, 4, 8); return { shape: "Quadrat", P: [[0, 0], [s, 0], [s, s], [0, s]], lines: [[[-0.8, -0.8], [s + 0.8, s + 0.8]], [[s + 0.8, -0.8], [-0.8, s + 0.8]]], half: [[0, 0], [s, 0], [s / 2, s / 2]], result: "gleichschenklig-rechtwinkliges Dreieck", why: "Nach dem Falten an beiden Diagonalen bleibt ein Viertel: ein Dreieck mit rechtem Winkel an der Mitte und zwei gleich langen Seiten." }; });
    folds.push(() => { const a = randInt(rng, 3, 5), b = randInt(rng, 2, 4); if (a === b) return folds[0](); return { shape: "Raute", P: [[0, 0], [a, -b], [2 * a, 0], [a, b]], lines: [[[-1, 0], [2 * a + 1, 0]], [[a, -b - 1], [a, b + 1]]], half: [[0, 0], [a, -b], [a, 0]], result: "rechtwinkliges Dreieck", why: "Die Diagonalen einer Raute stehen senkrecht aufeinander. Übrig bleibt ein Viertel mit rechtem Winkel." }; });
  }
  const f = pick(rng, folds)();
  const two = f.lines.length > 1;
  const items: FigureItem[] = [poly(f.P), ...f.lines.map((l) => seg(l[0], l[1], { dashed: true, color: "coral" }))];
  // Ablenker: keine Bezeichnungen, die ebenfalls stimmen (Oberbegriffe)
  const ALSO_TRUE: Record<string, string[]> = {
    "Rechteck": ["Parallelogramm", "Trapez mit zwei rechten Winkeln"],
    "Quadrat": ["Rechteck", "Raute", "Parallelogramm", "Trapez mit zwei rechten Winkeln"],
    "gleichschenklig-rechtwinkliges Dreieck": ["gleichschenkliges Dreieck", "rechtwinkliges Dreieck"],
    "rechtwinkliges Dreieck": ["Dreieck ohne gleich lange Seiten"],
  };
  const pool = FOLD_RESULTS.filter((r) => r !== f.result && !(ALSO_TRUE[f.result] ?? []).includes(r));
  const Eine = eine(f.shape).replace(/^e/, "E");
  const halfItems: FigureItem[] = [poly(f.half), ...f.lines.map((l) => seg(l[0], l[1], { dashed: true, color: "coral" }))];
  return {
    intro: [text(two ? `${Eine} wird nacheinander entlang beider gestrichelter Symmetrieachsen gefaltet.` : `${Eine} wird entlang der gestrichelten Symmetrieachse gefaltet.`)],
    steps: [{ ...step(
      "Welche Figur entsteht? Wähle die genaueste Bezeichnung.",
      [figure(items, { margin: 1.4 }), withCards(single(rng, f.result, sample(rng, pool, 3)), (o) => `Hat die entstandene Figur wirklich ${FOLD_PROP[o] ?? "diese Eigenschaften"}? Prüfe, welche Hälfte an der Faltlinie übrig bleibt.`)],
      `${two ? "Falte an den beiden gestrichelten Achsen nacheinander." : "Falte an der gestrichelten Achse."} Welche Eigenschaften hat die übrige Figur?`,
      f.why,
    ), worked: [
      {
        title: "Faltlinien erkennen",
        text: two ? "Die beiden gestrichelten Linien sind Symmetrieachsen. Beim Falten liegt jeweils eine Hälfte genau auf der anderen." : "Die gestrichelte Linie ist eine Symmetrieachse. Beim Falten liegt eine Hälfte genau auf der anderen.",
        show: [figure(items, { margin: 1.4 })],
      },
      {
        title: "Übrige Figur bestimmen",
        text: f.why,
        show: [figure(halfItems, { margin: 1.4 })],
      },
    ] }],
    context: f.shape + (two ? " zweifach" : ""),
  };
}

// ===========================================================================

export const f6WinkelSymBlocks: BlockDef[] = completeF6Blocks([
  block("kreuzung-winkelpaare", kreuzungWinkelpaare),
  block("kreuzung-winkel-berechnen", kreuzungBerechnen),
  block("kreuzung-mehrere-geraden", mehrereGeraden),
  block("stufen-wechsel-erkennen", stufenWechselErkennen),
  block("stufen-wechsel-berechnen", stufenWechselBerechnen),
  block("parallel-pruefen-winkel", parallelPruefen),
  block("definition-satz-unterscheiden", definitionSatz),
  block("begruendung-ordnen", begruendungOrdnen),
  block("dreieck-dritter-winkel", dritterWinkel),
  block("dreieck-winkel-moeglich", winkelMoeglich),
  block("dreieck-winkel-figur", winkelFigur),
  block("dreieck-winkel-bedingungen", winkelBedingungen),
  block("dreieck-aussenwinkel", aussenwinkel),
  block("viereck-vierter-winkel", vierterWinkel),
  block("viereck-winkel-bedingungen", viereckBedingungen),
  block("vieleck-winkelsumme", vieleckSumme),
  block("dreieck-arten-seiten", dreieckSeiten),
  block("dreieck-arten-winkel", dreieckWinkelArten),
  block("dreieck-symmetrieachsen", dreieckAchsen),
  block("basiswinkel-berechnen", basiswinkel),
  block("dreieck-aussagen", dreieckAussagen),
  block("viereck-symmetrie-eigenschaften", viereckSymmetrie),
  block("viereck-aus-eigenschaften", viereckAusEigenschaften),
  block("viereck-durch-spiegeln", viereckSpiegeln),
  block("viereck-winkel-berechnen", viereckWinkel),
  block("viereck-falten", viereckFalten),
]);

// Typ-Hilfen, die nur hier gebraucht werden
export type { Content, Inline, Mistake };
void dist;
void GREEK;
