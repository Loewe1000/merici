// Klasse 8 · Kapitel 2 Flächen und Volumen (2.1–2.6, Streifzug Vielecke)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-8.md. Helfer in util-k8-k2.ts (Figuren, Höhen, Schrägbilder, Netze).
// Nicht gebaut (fehlendes Format „Kanten-Baukasten“): prismaschraeg-ergaenzen, prismaschraeg-zeichnen.
import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, NumberGap, Pt, Rng } from "../types";
import {
  add, attach, insidePoly, degenerate, type LabelCand, placeLabels, prismSketch, sideCands, block, centroid, choiceWith, clean, dec, dist, type Draft, euro, fit as fitBase, flip, fmt, foot, frustum,
  gridOf, heightItems, houseBase, intNot, lBase, matchNode, mid, mk, multiWith, NAMES, num, nutBase, pick, prismNet, prismSolid, pyramid, randInt,
  retry, rotatePt, rp, sample, sel, shoelace, shuffle, type SolidOut, st, subP, text, trapBase, u, type V3, vertexNames, W,
} from "./util-k8-k2";
import { keyless } from "@schule/luecken/src/content/helpers";

// ===========================================================================
// Gemeinsame Bausteine

type Fig = Extract<Content, { t: "figure" }>;

/** in diesem Kapitel werden alle Beschriftungen beim Einpassen neu gesetzt (ohne Überdeckung, an der eigenen Kante) */
const fit = (items: FigureItem[], opts: Parameters<typeof fitBase>[1] = {}): Fig => fitBase(items, { ...opts, relabel: true });

const tbl = (head: Inline[][] | null, rows: Inline[][][]): Content => (head ? { t: "table", head, rows } : { t: "table", rows });

/** Zahlenlücke mit Einheit */
const nu = (answer: number, unit: string, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => {
  // Fehlerwerte mit mehr als drei Nachkommastellen tippt niemand – weglassen
  const ms = mistakes.map((m) => ({ ...m, value: clean(m.value) })).filter((m) => Math.abs(m.value * 1000 - Math.round(m.value * 1000)) < 1e-6 && Math.abs(m.value - answer) > (extra.tolerance ?? 0) + 1e-9);
  return num(clean(answer), { ...(unit ? { unit } : {}), mistakes: ms, ...extra });
};

/** Geldlücke */
const money = (answer: number, mistakes: Mistake[] = []): NumberGap => num(Math.round(answer * 100) / 100, { unit: "€", money: true, mistakes });

/** Maßstab für Skizzen: größte Ausdehnung ≈ target Kästchen */
const scaleFor = (maxDim: number, target = 10) => target / maxDim;

/** typische Fehler beim Dreieck: nicht halbiert, Summe statt Produkt, schräge Seite statt Höhe */
function triMistakes(g: number, h: number, side?: number): Mistake[] {
  const out: Mistake[] = [
    mk(clean(g * h), "Du hast g · h berechnet. Beim Dreieck musst du noch durch 2 teilen."),
    mk(clean(g + h), "Du hast g und h addiert. Der Flächeninhalt ist ein Produkt: g · h : 2."),
    mk(clean((g + h) / 2), "Du hast g und h addiert und halbiert. Multipliziere g und h und teile dann durch 2."),
  ];
  if (side !== undefined) out.push(mk(clean((g * side) / 2), "Du hast mit einer schrägen Seite statt mit der Höhe gerechnet. Die Höhe steht senkrecht auf der Grundseite."));
  return out;
}

/** Lösungsweg Dreiecksfläche */
const triWorked = (g: string, h: string, gh: number, a: number, unit: string) => [
  W("Formel", "Ein Dreieck ist halb so groß wie das Rechteck mit derselben Grundseite und Höhe.", ["A = g · h : 2"]),
  W("Einsetzen", "Grundseite und zugehörige Höhe einsetzen und rechnen.", [`A = ${g} · ${h} : 2 = ${u(gh, unit)} : 2 = ${u(a, unit)}`]),
];

/** Dreieck-Figur: Ecken (y nach unten), Seitenbeschriftung AB, BC, CA, Eckennamen */
function triItems(P: Pt[], sides: (string | null)[] = [null, null, null], names: string[] | null = ["A", "B", "C"]): FigureItem[] {
  const items: FigureItem[] = [{ k: "polygon", points: P.map(rp), sideLabels: sides }];
  if (names) items.push(...vertexNames(P, names));
  return items;
}

/** Beschriftung an die gezeichnete Strecke p–q hängen (fit setzt sie dann neben genau diese Strecke) */
function labelSeg(items: FigureItem[], p: Pt, q: Pt, text: string): FigureItem[] {
  const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03;
  const pr = rp(p), qr = rp(q);
  const seg = items.find((it) => it.k === "segment" && ((near(it.from, pr) && near(it.to, qr)) || (near(it.from, qr) && near(it.to, pr))));
  if (seg && seg.k === "segment") seg.label = text;
  else items.push({ k: "segment", from: pr, to: qr, color: "accent", label: text });
  return items;
}

/** Punkte drehen (um Schwerpunkt) */
const turn = (P: Pt[], deg: number): Pt[] => { const c = centroid(P); return P.map((p) => rotatePt(p, deg, c)); };

/** Schnittpunkt des Strahls p + t·d (t > 0) mit der Strecke a–b */
function rayHit(p: Pt, d: Pt, a: Pt, b: Pt): { t: number; at: Pt } | null {
  const e: Pt = [b[0] - a[0], b[1] - a[1]];
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-12) return null;
  const w: Pt = [a[0] - p[0], a[1] - p[1]];
  const t = (w[0] * e[1] - w[1] * e[0]) / den;
  const s = (w[0] * d[1] - w[1] * d[0]) / den;
  if (t > 1e-6 && s >= -1e-9 && s <= 1 + 1e-9) return { t, at: [p[0] + t * d[0], p[1] + t * d[1]] };
  return null;
}

// ===========================================================================
// 2.1 Flächeninhalt eines Dreiecks

// dreieckfl-hoehe-erkennen -------------------------------------------------------------------

const SIDE_OF = ["c", "a", "b"]; // Seite i = von Ecke i zu Ecke i+1: AB = c, BC = a, CA = b
const OPP = [2, 0, 1]; // gegenüberliegende Ecke der Seite i

function hoeheErkennen(level: Level, rng: Rng): Draft {
  // Dreieck (y nach unten)
  let P: Pt[];
  if (level === 3) {
    // stumpfer Winkel bei A oder B
    const g = randInt(rng, 6, 9), h = randInt(rng, 3, 5), over = randInt(rng, 2, 4);
    P = chance50(rng) ? [[0, 0], [g, 0], [-over, -h]] : [[0, 0], [g, 0], [g + over, -h]];
  } else {
    P = retry(() => {
      const g = randInt(rng, 7, 11), h = randInt(rng, 5, 8), x = randInt(rng, 2, g - 2);
      return [[0, 0], [g, 0], [x, -h]] as Pt[];
    }, (T) => Math.abs(T[2][0] - (T[1][0] / 2)) >= 1.4 && acute(T));
  }
  if (level === 2) P = turn(P, pick(rng, [25, 35, 50, 145, 160, 200, 215, 320, 330]));
  // Zielseite
  let target = 0;
  if (level === 2) target = pick(rng, [1, 2]);
  if (level === 1) {
    // Zielseite zufällig, aber waagerecht unten
    target = randInt(rng, 0, 2);
    const a0 = P[target], a1 = P[(target + 1) % 3];
    let ang = -Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) * 180 / Math.PI;
    let Q = turn(P, ang);
    if (Q[OPP[target]][1] > Q[target][1]) { ang += 180; Q = turn(P, ang); }
    P = Q.map(rp);
  }
  if (level === 3) {
    // Seite am stumpfen Winkel: Höhe fällt außerhalb
    const obtuseAtA = P[2][0] < 0;
    target = pick(rng, obtuseAtA ? [0, 2] : [0, 1]);
  }
  const [s0, s1] = [P[target], P[(target + 1) % 3]];
  const apex = P[OPP[target]];
  const f = foot(apex, s0, s1);
  const name = SIDE_OF[target];
  type Cand = { from: Pt; to: Pt; correct: boolean; message: string };
  const cands: Cand[] = [{ from: apex, to: f.at, correct: true, message: "" }];
  // Seitenhalbierende
  const M = mid(s0, s1);
  if (dist(M, f.at) >= 1.3) cands.push({ from: apex, to: M, correct: false, message: `Diese Linie geht zur Mitte von ${name}, steht aber nicht senkrecht auf ${name}.` });
  // Senkrechte auf der Zielseite, aber nicht durch die Ecke
  const inward = (() => { const n: Pt = [-(s1[1] - s0[1]), s1[0] - s0[0]]; const c = centroid(P); const m = mid(s0, s1); return (c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1] > 0 ? n : [-n[0], -n[1]] as Pt; })();
  for (const t of shuffle(rng, [0.3, 0.7, 0.25, 0.75])) {
    const q: Pt = [s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t];
    if (dist(q, f.at) < 1.3 || dist(q, M) < 1.3) continue;
    const hits = [0, 1, 2].filter((i) => i !== target).map((i) => rayHit(q, inward, P[i], P[(i + 1) % 3])).filter((x): x is { t: number; at: Pt } => !!x).sort((a, b) => a.t - b.t);
    if (hits.length && dist(q, hits[0].at) > 1.2) { cands.push({ from: q, to: hits[0].at, correct: false, message: `Diese Linie steht senkrecht auf ${name}, geht aber nicht durch die gegenüberliegende Ecke.` }); break; }
  }
  // Höhen zu den anderen Seiten
  for (const other of [0, 1, 2].filter((i) => i !== target)) {
    const ap = P[OPP[other]];
    const ff = foot(ap, P[other], P[(other + 1) % 3]);
    if (ff.t > 0.05 && ff.t < 0.95) cands.push({ from: ap, to: ff.at, correct: false, message: `Das ist eine Höhe – aber die zur Seite ${SIDE_OF[other]}. Die Höhe zu ${name} steht senkrecht auf ${name}.` });
  }
  // Stufe 3: Ablenker, die ebenfalls auf der Verlängerung enden (sonst verrät die Verlängerung die Lösung)
  const extCands: Cand[] = [];
  if (f.t < 0 || f.t > 1) {
    const near = f.t < 0 ? s0 : s1;
    const dir: Pt = [(f.at[0] - near[0]) / dist(f.at, near), (f.at[1] - near[1]) / dist(f.at, near)];
    const L0 = dist(f.at, near);
    // schräg durch die Ecke auf die Verlängerung (weiter außen als der Fußpunkt)
    const far: Pt = [near[0] + dir[0] * (L0 + 1.6), near[1] + dir[1] * (L0 + 1.6)];
    extCands.push({ from: apex, to: far, correct: false, message: `Diese Linie geht durch die Ecke und endet auf der Verlängerung – steht aber nicht senkrecht auf ${name}.` });
    // senkrecht auf die Verlängerung, aber von einem Punkt der Nachbarseite (nicht durch die Ecke)
    const q: Pt = mid(apex, near);
    const fq = foot(q, s0, s1);
    if (dist(fq.at, f.at) > 1 && dist(q, fq.at) > 1) extCands.push({ from: q, to: fq.at, correct: false, message: `Diese Linie steht senkrecht auf der Verlängerung von ${name}, geht aber nicht durch die gegenüberliegende Ecke.` });
  }
  const rest = shuffle(rng, cands.slice(1));
  const chosen = level === 3 && extCands.length ? [cands[0], pick(rng, extCands), ...rest.slice(0, 2)] : [cands[0], ...rest.slice(0, level === 1 ? 2 : 3)];
  const labels = shuffle(rng, chosen.map((_, i) => String(i + 1)));
  const items: FigureItem[] = triItems(P, [null, null, null]);
  // Verlängerung der Zielseite, wenn Fußpunkt oder Ablenker außerhalb liegen – so weit wie der äußerste Endpunkt
  const onLine = chosen.map((cd) => foot(cd.to, s0, s1)).filter((ff) => dist(ff.at, chosen[0].to) < 50 && (ff.t < -0.01 || ff.t > 1.01));
  const tMin = Math.min(0, ...onLine.map((ff) => ff.t)), tMax = Math.max(1, ...onLine.map((ff) => ff.t));
  const at = (t: number): Pt => rp([s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t]);
  if (tMin < 0) items.push({ k: "segment", from: rp(s0), to: at(tMin - 0.08), color: "muted" });
  if (tMax > 1) items.push({ k: "segment", from: rp(s1), to: at(tMax + 0.08), color: "muted" });
  // Liniennummern als Beschriftung der Linie selbst: fit setzt sie eindeutig näher an ihre Linie als an jede andere;
  // die Seitennamen an die Seiten
  items.push(...chosen.map((cand, i) => ({ k: "segment", from: rp(cand.from), to: rp(cand.to), dashed: true, color: "accent", label: labels[i] }) as FigureItem));
  const tri = items[0];
  if (tri.k === "polygon") tri.sideLabels = ["c", "a", "b"];
  const order = chosen.map((_, i) => i).sort((a, b) => Number(labels[a]) - Number(labels[b]));
  const options = order.map((i) => `Linie ${labels[i]}`);
  const answer = order.indexOf(0);
  const mistakes = order.flatMap((ci, oi) => (chosen[ci].correct ? [] : [{ option: oi, message: chosen[ci].message }]));
  const outside = f.t < 0 || f.t > 1;
  return {
    steps: [{ ...st(
      `Welche gestrichelte Linie ist die Höhe zur Seite ${name}?`,
      [fit(items), { t: "choice", options, answer: [answer], mistakes }],
      outside ? `Welche Ecke liegt ${name} gegenüber? Darf die Höhe auch die Verlängerung von ${name} treffen?` : `Welche Ecke liegt ${name} gegenüber? In welchem Winkel muss die Linie auf ${name} treffen?`,
      `Linie ${labels[0]} geht durch die Ecke gegenüber von ${name} und steht senkrecht auf ${name}${outside ? " (auf der Verlängerung von " + name + ")" : ""}.`,
      [
        W("Ecke finden", `Die Höhe zu ${name} beginnt in der Ecke, die ${name} gegenüberliegt.`),
        W("Senkrecht prüfen", `Sie trifft ${outside ? "die Verlängerung von " + name : name} im rechten Winkel: Linie ${labels[0]}.`),
      ],
    ), hintRetry: outside ? `Prüfe bei jeder Linie: Beginnt sie in der Ecke gegenüber von ${name} und trifft sie die Gerade von ${name} im rechten Winkel?` : `Prüfe bei jeder Linie: Beginnt sie in der Ecke gegenüber von ${name} und trifft sie ${name} im rechten Winkel?` }],
  };
}

function chance50(rng: Rng) { return rng() < 0.5; }

/** alle Winkel spitz (Fußpunkte der Höhen innen) */
function acute(P: Pt[]): boolean {
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3];
    const v1 = subP(b, a), v2 = subP(c, a);
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2));
    if (cos < 0.17) return false; // < 80°
  }
  return true;
}

// dreieckfl-berechnen ----------------------------------------------------------------------

/** Dreieck mit waagerechter Grundseite g (Maßzahl) und Höhe h, Spitze bei x (Anteil von g); Skizze im Maßstab */
function triSketch(g: number, h: number, xr: number, labels: { g: string; h: string; sides?: (string | null)[] }, rot = 0): Fig {
  const s = scaleFor(Math.max(g, h * 1.3));
  const P: Pt[] = [[0, 0], [g * s, 0], [xr * g * s, -h * s]];
  let items: FigureItem[] = [
    { k: "polygon", points: P, sideLabels: [labels.g, labels.sides?.[0] ?? null, labels.sides?.[1] ?? null] },
    ...heightItems(P[2], P[0], P[1]),
  ];
  labelSeg(items, P[2], foot(P[2], P[0], P[1]).at, labels.h);
  if (rot) items = items.map((it) => rotItem(it, rot));
  return fit(items);
}

function rotItem(item: FigureItem, deg: number): FigureItem {
  const f = (p: Pt) => rotatePt(p, deg);
  switch (item.k) {
    case "segment": return { ...item, from: rp(f(item.from)), to: rp(f(item.to)) };
    case "polygon": return { ...item, points: item.points.map((p) => rp(f(p))) };
    case "right-angle": return { ...item, at: rp(f(item.at)), a: rp(f(item.a)), b: rp(f(item.b)) };
    case "text": return { ...item, at: rp(f(item.at)) };
    default: return item;
  }
}

function dreieckBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [g, h] = retry(() => [randInt(rng, 4, 16), randInt(rng, 3, 12)], ([a, b]) => (a * b) % 2 === 0 && a !== b);
    const xr = pick(rng, [0.25, 0.3, 0.35, 0.65, 0.7, 0.75]);
    const s1 = clean(Math.round(Math.hypot(xr * g, h) * 10) / 10), s2 = clean(Math.round(Math.hypot((1 - xr) * g, h) * 10) / 10);
    const unit = pick(rng, ["cm", "cm", "m", "dm"]);
    const A = (g * h) / 2;
    return {
      steps: [
        st("Lies die Grundseite g und die zugehörige Höhe h ab.",
          [triSketch(g, h, xr, { g: u(g, unit), h: u(h, unit), sides: [u(s2, unit), u(s1, unit)] }),
            text("g = ", nu(g, unit, [mk(h, "Das ist die Höhe. Die Grundseite ist die Seite, auf der die Höhe senkrecht steht.")]), "      h = ", nu(h, unit, [mk(s1, "Das ist eine schräge Seite. Die Höhe ist die gestrichelte Linie mit dem rechten Winkel."), mk(s2, "Das ist eine schräge Seite. Die Höhe ist die gestrichelte Linie mit dem rechten Winkel."), mk(g, "Das ist die Grundseite.")]))],
          "Welche der 4 Strecken im Bild bildet mit der unteren Seite einen rechten Winkel?",
          `g = ${u(g, unit)}, h = ${u(h, unit)}`,
          [W("Höhe finden", "Die gestrichelte Linie mit dem rechten Winkel ist die Höhe.", [`h = ${u(h, unit)}`]), W("Grundseite", "Die Höhe steht senkrecht auf der Grundseite.", [`g = ${u(g, unit)}`])]),
        { ...st("Berechne den Flächeninhalt.",
          [text(`A = g · h : 2 = ${fmt(g)} · ${fmt(h)} : 2 = `, nu(A, unit + "²", triMistakes(g, h, s1)))],
          `Multipliziere die beiden Längen aus Schritt 1 in ${unit}. Was machst du mit dem Produkt, weil es ein Dreieck ist?`,
          `A = ${u(g, unit)} · ${u(h, unit)} : 2 = ${u(g * h, unit + "²")} : 2 = ${u(A, unit + "²")}`,
          triWorked(u(g, unit), u(h, unit), g * h, A, unit + "²")), hintRetry: `g · h = ${u(g, unit)} · ${u(h, unit)} = ${u(clean(g * h), unit + "²")}. Was machst du mit diesem Ergebnis, weil es ein Dreieck ist?` },
      ],
    };
  }
  if (level === 2) {
    // höchstens eine Kommazahl, damit A im Kopf bleibt
    const decG = chance50(rng);
    const g = decG ? dec(rng, 3.5, 12.5) : randInt(rng, 4, 13), h = decG ? randInt(rng, 3, 9) : dec(rng, 2.5, 8.5);
    const unit = pick(rng, ["cm", "m", "dm"]);
    const A = clean((g * h) / 2);
    const xr = pick(rng, [0.2, 0.35, 0.5, 0.65, 0.8]);
    const side = clean(Math.round(Math.hypot(xr * g, h) * 10) / 10);
    return {
      steps: [{ ...st("Berechne den Flächeninhalt des Dreiecks.",
        [triSketch(g, h, xr, { g: `g = ${u(g, unit)}`, h: `h = ${u(h, unit)}`, sides: [null, u(side, unit)] }, pick(rng, [0, 0, 20, -20, 180])),
          text("A = ", nu(A, unit + "²", triMistakes(g, h, side)))],
        `Welche Höhe gehört zur Seite g = ${u(g, unit)}? Was rechnest du mit g und dieser Höhe, weil es ein Dreieck ist?`,
        `A = ${u(g, unit)} · ${u(h, unit)} : 2 = ${u(g * h, unit + "²")} : 2 = ${u(A, unit + "²")}`,
        triWorked(u(g, unit), u(h, unit), clean(g * h), A, unit + "²")), hintRetry: `g · h = ${u(g, unit)} · ${u(h, unit)} = ${u(clean(g * h), unit + "²")}. Was fehlt noch, weil es ein Dreieck ist?` }],
    };
  }
  // Stufe 3: verschiedene Einheiten
  const kind = pick(rng, ["m-cm", "dm-cm", "m-dm", "cm-mm"] as const);
  const conf = {
    "m-cm": { big: "m", small: "cm", f: 100, g: () => pick(rng, [0.8, 1.2, 1.5, 1.6, 2.4, 1.8, 2.5, 3.2, 1.4]), h: () => randInt(rng, 6, 18) * 5 },
    "dm-cm": { big: "dm", small: "cm", f: 10, g: () => pick(rng, [2.4, 3.5, 4.2, 1.6, 2.8, 5.5, 6.4, 3]), h: () => randInt(rng, 8, 30) },
    "m-dm": { big: "m", small: "dm", f: 10, g: () => pick(rng, [1.2, 2.5, 3.4, 1.6, 4.8, 2]), h: () => randInt(rng, 6, 24) },
    "cm-mm": { big: "cm", small: "mm", f: 10, g: () => pick(rng, [4.2, 5.6, 3.8, 6.4, 7.5, 8]), h: () => randInt(rng, 18, 60) },
  }[kind];
  const gBig = conf.g(), hSmall = conf.h();
  const gSmall = clean(gBig * conf.f);
  const Asmall = clean((gSmall * hSmall) / 2);
  const inBig = chance50(rng) && Number.isFinite(Asmall);
  const target = inBig ? conf.big : conf.small;
  const A = inBig ? clean(Asmall / (conf.f * conf.f)) : Asmall;
  if (!Number.isInteger(clean(A * 100))) return dreieckBerechnen(level, rng);
  const swap = chance50(rng);
  const mistakes: Mistake[] = [
    mk(clean((gBig * hSmall) / 2), `Die Maße haben verschiedene Einheiten. Rechne zuerst beide in ${conf.small} um.`),
    mk(inBig ? clean(Asmall / conf.f) : clean(Asmall * conf.f), `Prüfe die Umrechnung der Flächeneinheit: 1 ${conf.big}² = ${fmt(conf.f * conf.f)} ${conf.small}².`),
    mk(inBig ? clean((gSmall * hSmall) / (conf.f * conf.f)) : clean(gSmall * hSmall), "Du hast vergessen, durch 2 zu teilen."),
  ];
  const gText = u(gBig, conf.big), hText = u(hSmall, conf.small);
  return {
    steps: [{ ...st(`Berechne den Flächeninhalt in ${target}².`,
      [triSketch(swap ? hSmall / conf.f : gBig, swap ? gBig : hSmall / conf.f, pick(rng, [0.3, 0.6, 0.75]), swap ? { g: `g = ${hText}`, h: `h = ${gText}` } : { g: `g = ${gText}`, h: `h = ${hText}` }),
        text("A = ", nu(A, target + "²", mistakes))],
      `Die Längen ${u(gBig, conf.big)} und ${u(hSmall, conf.small)} stehen in verschiedenen Einheiten. In welche Einheit bringst du beide?`,
      `${gText} = ${u(gSmall, conf.small)}; A = ${u(gSmall, conf.small)} · ${u(hSmall, conf.small)} : 2 = ${u(Asmall, conf.small + "²")}${inBig ? ` = ${u(A, conf.big + "²")}` : ""}`,
      [W("Gleiche Einheit", "Beide Längen müssen dieselbe Einheit haben.", [`${gText} = ${u(gSmall, conf.small)}`]),
        W("Rechnen", "Dann Grundseite mal Höhe durch 2.", [`A = ${u(gSmall, conf.small)} · ${u(hSmall, conf.small)} : 2 = ${u(Asmall, conf.small + "²")}`]),
        ...(inBig ? [W("Umrechnen", `1 ${conf.big}² = ${fmt(conf.f * conf.f)} ${conf.small}²`, [`${u(Asmall, conf.small + "²")} = ${u(A, conf.big + "²")}`])] : [])]),
      hintRetry: `${gText} = ${u(gSmall, conf.small)}. Rechne mit dieser Länge und ${hText} weiter.` },
      { ...st("Wo steckt der Fehler? Ayla rechnet bei g = 1,2 m und h = 45 cm: 1,2 · 45 : 2 = 27.",
        [choiceWith(rng, "Die Einheiten passen nicht zusammen.", [
          { option: "Sie hat nicht durch 2 geteilt.", message: "1,2 · 45 : 2 = 27 – halbiert hat sie." },
          { option: "Sie hat die falsche Höhe genommen.", message: "45 cm ist die Höhe. Der Fehler liegt bei den Einheiten." },
        ])],
        "Passen 1,2 m und 45 cm ohne Umrechnen in dieselbe Rechnung? Rechne danach in einer Einheit nach.",
        "1,2 m und 45 cm sind verschiedene Einheiten. Erst umrechnen, dann rechnen: 120 cm · 45 cm : 2 = 2700 cm² = 0,27 m².",
        [W("Einheiten prüfen", "Beide Längen in dieselbe Einheit bringen."), W("Rechnen", "120 cm · 45 cm : 2 = 2700 cm² = 0,27 m².")]), hintRetry: `1,2 m sind 120 cm. Was fällt auf, wenn du 120 und 45 in die Rechnung setzt?` }],
  };
}

// dreieckfl-auswaehlen ----------------------------------------------------------------------

/** Dreieck aus a = CB, b = CA und Winkel γ (sin/cos); C unten links, B rechts */
function triABG(a: number, b: number, cos: number) {
  const sin = Math.sqrt(1 - cos * cos);
  const C: Pt = [0, 0], B: Pt = [a, 0], A: Pt = [b * cos, -b * sin];
  return { A, B, C, ha: clean(b * sin), hb: clean(a * sin), c: Math.hypot(a - b * cos, b * sin), area: clean((a * b * sin) / 2) };
}

function dreieckAuswaehlen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "cm", "m", "dm"]);
  const sin = pick(rng, [0.6, 0.8]);
  const cosAbs = sin === 0.6 ? 0.8 : 0.6;
  const cos = level === 3 && chance50(rng) ? -cosAbs : cosAbs;
  // Fußpunkte nicht zu nah an den Ecken: die beiden Höhen liegen dann gut getrennt (Beschriftungen eindeutig)
  const [a, b] = retry(() => [randInt(rng, 4, 16), randInt(rng, 4, 15)], ([x, y]) => x !== y && (cos < 0 ? level === 3 : (y * cos < x * 0.95 && x * cos < y * 0.95)), 200);
  const t = triABG(a, b, cos);
  // kein Winkel nahe 90° (die Höhe fiele sonst fast auf eine Seite): höchstens 80° bzw. stumpf ab 100°
  {
    const P0 = [t.A, t.B, t.C];
    const nearRight = P0.some((p, i) => { const q = P0[(i + 1) % 3], r = P0[(i + 2) % 3]; const v1 = subP(q, p), v2 = subP(r, p); const cs = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2)); return Math.abs(cs) < 0.174; });
    if (nearRight) return dreieckAuswaehlen(level, rng);
  }
  const s = scaleFor(Math.max(a + Math.max(0, -b * cos), b), 10);
  const S = (p: Pt): Pt => [p[0] * s, p[1] * s];
  const [A, B, C] = [S(t.A), S(t.B), S(t.C)];
  const P = [A, B, C];
  const cLen = clean(Math.round(t.c * 10) / 10);
  const aT = u(a, unit), bT = u(b, unit), cT = u(cLen, unit);
  const areaU = unit + "²";
  if (level === 1) {
    const which = pick(rng, ["a", "b"] as const);
    const H = which === "a" ? t.ha : t.hb;
    const items: FigureItem[] = [...triItems(P, [null, `a = ${aT}`, `b = ${bT}`])];
    const hi = which === "a" ? heightItems(A, B, C) : heightItems(B, C, A);
    items.push(...hi);
    if (which === "a") labelSeg(items, A, foot(A, B, C).at, u(H, unit)); else labelSeg(items, B, foot(B, C, A).at, u(H, unit));
    const other = which === "a" ? "b" : "a";
    const side = which === "a" ? a : b;
    return {
      steps: [
        st("Wähle die beiden Maße, mit denen du den Flächeninhalt berechnen kannst.",
          [fit(items), multiWith(rng, [
            { option: `Seite a: ${aT}`, correct: which === "a", message: which === "a" ? undefined : `Die gestrichelte Höhe steht nicht senkrecht auf a.` },
            { option: `Seite b: ${bT}`, correct: which === "b", message: which === "b" ? undefined : `Die gestrichelte Höhe steht nicht senkrecht auf b.` },
            { option: `Höhe: ${u(H, unit)}`, correct: true },
          ])],
          `Auf welcher der beiden Seiten a = ${aT} und b = ${bT} steht die gestrichelte Höhe senkrecht?`,
          `Die Höhe steht senkrecht auf ${which}: ${which} = ${u(side, unit)} und h = ${u(H, unit)} gehören zusammen.`,
          [W("Höhe ansehen", `Die gestrichelte Höhe trifft die Seite ${which} im rechten Winkel.`), W("Paar", `Also: ${which} und die Höhe. Die Seite ${other} passt nicht dazu.`)]),
        { ...st("Berechne den Flächeninhalt.",
          [text("A = ", nu(t.area, areaU, [...triMistakes(side, H), mk(clean(((which === "a" ? b : a) * H) / 2), `Du hast mit der Seite ${other} gerechnet. Die Höhe gehört zu ${which}.`)]))],
          `Welche Höhe gehört zur Seite ${which}? Rechne mit diesem Paar weiter.`,
          `A = ${u(side, unit)} · ${u(H, unit)} : 2 = ${u(t.area, areaU)}`,
          triWorked(u(side, unit), u(H, unit), clean(side * H), t.area, areaU)), hintRetry: `Seite mal Höhe: ${u(side, unit)} · ${u(H, unit)} = ${u(clean(side * H), areaU)}. Was fehlt noch, weil es ein Dreieck ist?` },
      ],
    };
  }
  if (level === 2) {
    const items: FigureItem[] = [...triItems(P, [null, `a = ${aT}`, `b = ${bT}`]), ...heightItems(A, B, C), ...heightItems(B, C, A)];
    // Höhen mit kurzen Namen h₁/h₂ (zufällig verteilt) – die Werte stehen darunter; so ist die Zuordnung im Bild eindeutig
    const [nA, nB] = shuffle(rng, ["h₁", "h₂"]);
    labelSeg(items, A, foot(A, B, C).at, nA);
    labelSeg(items, B, foot(B, C, A).at, nB);
    const legend = [[nA, t.ha], [nB, t.hb]].sort((x, y) => String(x[0]).localeCompare(String(y[0]))).map(([n, v]) => `${n} = ${u(v as number, unit)}`).join(", ");
    const mn = matchNode(rng, [{ left: `Seite a (${aT})`, right: `${nA} (${u(t.ha, unit)})` }, { left: `Seite b (${bT})`, right: `${nB} (${u(t.hb, unit)})` }]);
    if (mn.t === "match") mn.mistakes = [
      { left: 0, right: mn.answer[1], message: `Das ist die Höhe zur Seite b (${bT}). Die Höhe zu a steht senkrecht auf a.` },
      { left: 1, right: mn.answer[0], message: `Das ist die Höhe zur Seite a (${aT}). Die Höhe zu b steht senkrecht auf b.` },
    ];
    return {
      steps: [
        st("Ordne jeder Seite die zugehörige Höhe zu.",
          [fit(items), text(legend), mn],
          `Welche gestrichelte Höhe trifft die Seite a = ${aT} im rechten Winkel, welche die Seite b = ${bT}?`,
          `Zu a gehört die Höhe ${u(t.ha, unit)}, zu b die Höhe ${u(t.hb, unit)}.`,
          [W("Seite a", "Welche gestrichelte Linie trifft a im rechten Winkel?", [`$h_a$ = ${u(t.ha, unit)}`]), W("Seite b", "Die andere Höhe trifft b im rechten Winkel.", [`$h_b$ = ${u(t.hb, unit)}`])]),
        { ...st("Berechne den Flächeninhalt auf zwei Wegen.",
          [tbl([["Paar"], ["Flächeninhalt"]], [
            [[`a · $h_a$ : 2`], ["A = ", nu(t.area, areaU, [...triMistakes(a, t.ha), mk(clean((a * t.hb) / 2), "a und diese Höhe gehören nicht zusammen.")])]],
            [[`b · $h_b$ : 2`], ["A = ", nu(t.area, areaU, [...triMistakes(b, t.hb), mk(clean((b * t.ha) / 2), "b und diese Höhe gehören nicht zusammen.")])]],
          ])],
          `Welche Höhe gehört zu a? Setze zuerst nur dieses Paar ein.`,
          `${u(a, unit)} · ${u(t.ha, unit)} : 2 = ${u(t.area, areaU)} und ${u(b, unit)} · ${u(t.hb, unit)} : 2 = ${u(t.area, areaU)}`,
          [W("Weg 1", "Seite a mit ihrer Höhe.", [`${u(a, unit)} · ${u(t.ha, unit)} : 2 = ${u(t.area, areaU)}`]), W("Weg 2", "Seite b mit ihrer Höhe – dasselbe Ergebnis.", [`${u(b, unit)} · ${u(t.hb, unit)} : 2 = ${u(t.area, areaU)}`])]), hintRetry: `a · $h_a$ = ${u(a, unit)} · ${u(t.ha, unit)} = ${u(clean(a * t.ha), areaU)}. Was machst du dann mit diesem Ergebnis?` },
      ],
    };
  }
  // Stufe 3: a, b, c beschriftet, nur eine Höhe (h_b bzw. h_a), Ablenker: Seite ohne ihre Höhe
  const which = pick(rng, ["a", "b"] as const);
  const H = which === "a" ? t.ha : t.hb;
  const side = which === "a" ? a : b;
  const items: FigureItem[] = [...triItems(P, [`c = ${cT}`, `a = ${aT}`, `b = ${bT}`])];
  if (which === "a") items.push(...heightItems(A, B, C, { label: u(H, unit) }));
  else items.push(...heightItems(B, C, A, { label: u(H, unit) }));
  const wrong = (x: string) => `Die gestrichelte Höhe steht nicht senkrecht auf ${x}. Grundseite und Höhe müssen zusammengehören.`;
  return {
    steps: [
      st("Wähle die beiden Maße, mit denen du den Flächeninhalt berechnen kannst.",
        [fit(items), multiWith(rng, [
          { option: `a = ${aT}`, correct: which === "a", message: which === "a" ? undefined : wrong("a") },
          { option: `b = ${bT}`, correct: which === "b", message: which === "b" ? undefined : wrong("b") },
          { option: `c = ${cT}`, correct: false, message: wrong("c") },
          { option: `h = ${u(H, unit)}`, correct: true },
        ])],
        `Steht die gestrichelte Höhe senkrecht auf a = ${aT}, b = ${bT} oder c = ${cT}${cos < 0 ? " oder auf einer Verlängerung" : ""}?`,
        `Die Höhe steht senkrecht auf ${which}${cos < 0 ? " (auf der Verlängerung)" : ""}: ${which} und h gehören zusammen.`,
        [W("Höhe ansehen", `Die gestrichelte Höhe trifft ${which}${cos < 0 ? " bzw. die Verlängerung von " + which : ""} im rechten Winkel.`), W("Paar", `${which} = ${u(side, unit)} und h = ${u(H, unit)}.`)]),
      { ...st("Berechne den Flächeninhalt.",
        [text("A = ", nu(t.area, areaU, [...triMistakes(side, H), mk(clean(((which === "a" ? b : a) * H) / 2), "Diese Seite gehört nicht zur gezeichneten Höhe."), mk(clean((cLen * H) / 2), "c gehört nicht zur gezeichneten Höhe.")]))],
        "Welche Seite gehört zur eingezeichneten Höhe? Rechne mit diesem Paar weiter.",
        `A = ${u(side, unit)} · ${u(H, unit)} : 2 = ${u(t.area, areaU)}`,
        triWorked(u(side, unit), u(H, unit), clean(side * H), t.area, areaU)), hintRetry: `Seite mal Höhe: ${u(side, unit)} · ${u(H, unit)} = ${u(clean(side * H), areaU)}. Was fehlt noch, weil es ein Dreieck ist?` },
    ],
  };
}

// dreieckfl-messen ------------------------------------------------------------------------

function dreieckMessen(level: Level, rng: Rng): Draft {
  // Figurkoordinaten in halben cm; Ecken auf ganzen Koordinaten
  const T = retry(() => {
    const g = randInt(rng, 8, 20), h = randInt(rng, 5, 14), x = randInt(rng, 1, g - 1);
    return [[0, 0], [g, 0], [x, -h]] as Pt[];
  }, (P) => (level < 3 || acute(P)) && Math.abs(P[2][0] - P[1][0] / 2) >= 1);
  const g = T[1][0] / 2, h = -T[2][1] / 2;
  const rot = level === 1 ? 0 : pick(rng, [20, 30, 40, 55, 125, 140, 150, 160, 200, 320, 335]);
  const P = rot ? turn(T, rot) : T;
  const tol = 0.15;
  // Wer g und h innerhalb von ±tol misst und richtig rechnet, liegt höchstens 0,075 · (g + h) + 0,012 neben A; dazu Rundungsspiel
  const areaTol = (gg: number, hh: number) => Math.ceil(Math.round((0.075 * (gg + hh) + 0.15) * 1e4) / 1e2) / 100;
  // Länge in mm statt cm abgelesen (Geodreieck hat beide Skalen)
  const mmMk = (v: number) => ({ ...mk(clean(v * 10), "Das sind Millimeter. Gib die Länge in cm an."), near: 1.5 });
  // g · h nicht halbiert: auch mit gemessenen Werten (g und h je ±tol) trifft das
  const halfMk = (gg: number, hh: number) => ({ ...mk(clean(gg * hh), "Teile g · h noch durch 2."), near: Math.ceil(areaTol(gg, hh) * 20) / 10 });
  const r1 = (v: number) => clean(Math.round(v * 10) / 10);
  if (level < 3) {
    const items: FigureItem[] = [...triItems(P, [null, null, null], null), ...heightItems(P[2], P[0], P[1])];
    const A = clean((g * h) / 2);
    return {
      steps: [{ ...st("Miss die Grundseite und die eingezeichnete Höhe mit dem Geodreieck und berechne den Flächeninhalt.",
        [fit(items, { tool: "geodreieck" }),
          text("g = ", nu(g, "cm", [mmMk(g)], { tolerance: tol, decimal: true }), "    h = ", nu(h, "cm", [mmMk(h)], { tolerance: tol, decimal: true })),
          text("A = ", nu(A, "cm²", [halfMk(g, h)], { tolerance: areaTol(g, h), decimal: true }))],
        "Welche Seite trifft die gestrichelte Höhe im rechten Winkel?",
        `g ≈ ${u(g, "cm")}, h ≈ ${u(h, "cm")}, A ≈ ${u(g, "cm")} · ${u(h, "cm")} : 2 ≈ ${u(A, "cm²")}`,
        [W("Messen", "Grundseite und Höhe mit dem Geodreieck messen (auf Millimeter genau).", [`g ≈ ${u(g, "cm")}`, `h ≈ ${u(h, "cm")}`]), W("Rechnen", "A = g · h : 2 mit deinen Messwerten.", [`A ≈ ${u(g, "cm")} · ${u(h, "cm")} : 2 ≈ ${u(A, "cm²")}`])]), hintRetry: `Lege die Null des Geodreiecks an eine Ecke der Grundseite und die Kante auf die Seite. Lies am anderen Ende die Länge ab. Die Höhe misst du von der Spitze bis zum Winkelzeichen.` }],
    };
  }
  // Stufe 3: alle drei Grundseiten mit ihren Höhen
  const items: FigureItem[] = [...triItems(P, ["c", "a", "b"]), ...heightItems(P[2], P[0], P[1]), ...heightItems(P[0], P[1], P[2]), ...heightItems(P[1], P[2], P[0])];
  const sides = [0, 1, 2].map((i) => r1(dist(P[i], P[(i + 1) % 3]) / 2));
  const hs = [0, 1, 2].map((i) => r1(dist(P[OPP[i]], foot(P[OPP[i]], P[i], P[(i + 1) % 3]).at) / 2));
  const Atrue = clean(Math.round(g * h * 50) / 100);
  const rowsIdx = [1, 2, 0];
  return {
    steps: [{ ...st("Miss jede Seite und die Höhe darauf. Berechne den Flächeninhalt dreimal.",
      [fit(items, { tool: "geodreieck" }),
        tbl([["Grundseite"], ["Höhe darauf"], ["A = g · h : 2"]], rowsIdx.map((i) => [
          [`${SIDE_OF[i]} = `, nu(sides[i], "cm", [], { tolerance: tol, decimal: true })],
          ["h = ", nu(hs[i], "cm", [], { tolerance: tol, decimal: true })],
          ["A ≈ ", nu(r1((sides[i] * hs[i]) / 2), "cm²", [halfMk(sides[i], hs[i])].map((m) => ({ ...m, value: r1(m.value) })), { tolerance: areaTol(sides[i], hs[i]), decimal: true })],
        ]))],
      "Zu jeder Seite a, b und c gehört eine Höhe von der gegenüberliegenden Ecke. Wo trifft sie die Seite?",
      `Alle drei Rechnungen ergeben etwa ${u(r1(Atrue), "cm²")}. Kleine Unterschiede kommen vom Messen.`,
      [W("Messen", "Jede Seite mit der Höhe darauf messen.", rowsIdx.map((i) => `${SIDE_OF[i]} ≈ ${u(sides[i], "cm")}, h ≈ ${u(hs[i], "cm")}`)), W("Vergleichen", "Es ist dasselbe Dreieck. Alle Ergebnisse liegen nah beieinander.", [`A ≈ ${u(r1(Atrue), "cm²")}`])]), hintRetry: `Beginne mit der Seite a. Lege die Null des Geodreiecks an eine Ecke und die Kante auf die Seite. Die Höhe misst du von der gegenüberliegenden Spitze bis zum Winkelzeichen.` }],
  };
}

// dreieckfl-gitter ---------------------------------------------------------------------------

function dreieckGitter(level: Level, rng: Rng): Draft {
  const cap = "1 Kästchenlänge = 1 Längeneinheit (LE), 1 Kästchen = 1 Flächeneinheit (FE)";
  if (level < 3) {
    const g = randInt(rng, 3, 9), h = intNot(rng, 2, 7, [g]);
    const x = level === 1 ? randInt(rng, 0, g) : pick(rng, [-randInt(rng, 1, 3), g + randInt(rng, 1, 3)]);
    let P: Pt[] = [[0, h], [g, h], [x, 0]];
    const vertical = chance50(rng);
    if (vertical) P = P.map(([px, py]) => [py, px] as Pt);
    if (chance50(rng)) P = P.map(([px, py]) => [px, -py] as Pt);
    const A = clean((g * h) / 2);
    const out = level === 2;
    return {
      steps: [
        st(out ? "Zähle die Grundseite und die Höhe (sie liegt außerhalb des Dreiecks)." : "Zähle die Grundseite und die Höhe in Kästchenlängen.",
          [gridOf([{ points: P }], { caption: cap }), text("g = ", nu(g, "LE", [mk(h, "Das ist die Höhe.")]), "    h = ", nu(h, "LE", [mk(g, "Das ist die Grundseite.")]))],
          `Welche Seite liegt auf einer Gitterlinie? Zähle den senkrechten Abstand der dritten Ecke${out ? ", auch wenn sie seitlich über die Grundseite hinausragt" : ""}.`,
          `g = ${u(g, "LE")}, h = ${u(h, "LE")}`,
          [W("Grundseite", "Die Seite auf der Gitterlinie zählen.", [`g = ${u(g, "LE")}`]), W("Höhe", "Senkrechten Abstand der dritten Ecke zählen.", [`h = ${u(h, "LE")}`])]),
        { ...st("Berechne den Flächeninhalt.", [text("A = ", nu(A, "FE", triMistakes(g, h), { decimal: true }))],
          `Du hast g und h in Kästchen. Was machst du mit ihrem Produkt, weil es ein Dreieck ist?`, `A = ${u(g, "LE")} · ${u(h, "LE")} : 2 = ${u(A, "FE")}`, triWorked(u(g, "LE"), u(h, "LE"), g * h, A, "FE")), hintRetry: clean(g) === A ? `Das Rechteck aus Grundseite und Höhe ist ${u(clean(g * h), "FE")} groß. Was machst du damit, weil es ein Dreieck ist?` : `Das Rechteck aus Grundseite und Höhe ist ${u(g, "LE")} · ${u(h, "LE")} = ${u(clean(g * h), "FE")} groß. Was machst du damit, weil es ein Dreieck ist?` },
      ],
    };
  }
  // Stufe 3: keine Seite auf einer Gitterlinie → umschreibendes Rechteck
  const [Wd, H] = [randInt(rng, 5, 9), randInt(rng, 4, 7)];
  const x2 = randInt(rng, 1, Wd - 1), y1 = randInt(rng, 1, H - 1);
  let P: Pt[] = [[0, y1], [x2, 0], [Wd, H]];
  const cut = clean((x2 * y1) / 2 + ((Wd - x2) * H) / 2 + (Wd * (H - y1)) / 2);
  const A = clean(Wd * H - cut);
  const trans = randInt(rng, 0, 3);
  P = P.map(([px, py]) => (trans === 1 ? [Wd - px, py] : trans === 2 ? [px, H - py] : trans === 3 ? [Wd - px, H - py] : [px, py]) as Pt);
  return {
    steps: [{ ...st("Bestimme den Flächeninhalt mit einem umschreibenden Rechteck.",
      [gridOf([{ points: P }], { caption: cap, lines: [{ from: [0, 0], to: [Wd, 0], dashed: true, color: "muted" }, { from: [Wd, 0], to: [Wd, H], dashed: true, color: "muted" }, { from: [Wd, H], to: [0, H], dashed: true, color: "muted" }, { from: [0, H], to: [0, 0], dashed: true, color: "muted" }] }),
        tbl(null, [
          [["Rechteck"], [nu(Wd * H, "FE")]],
          [["drei Dreiecke zusammen"], [nu(cut, "FE", [], { decimal: true })]],
          [["Dreieck"], [nu(A, "FE", [mk(Wd * H, "Das ist das ganze Rechteck. Ziehe die drei Dreiecke ab."), mk(cut, "Das sind die abgeschnittenen Dreiecke. Gesucht ist, was übrig bleibt.")], { decimal: true })]],
        ])],
      "Welche drei Dreiecke liegen zwischen dem Dreieck und dem gestrichelten Rechteck? Zähle bei jedem die beiden Seiten am rechten Winkel.",
      `Rechteck ${u(Wd, "LE")} · ${u(H, "LE")} = ${u(Wd * H, "FE")}; Dreiecke ${u(cut, "FE")}; ${u(Wd * H, "FE")} − ${u(cut, "FE")} = ${u(A, "FE")}`,
      [W("Rechteck", "Das gestrichelte Rechteck umschließt das Dreieck.", [`${u(Wd, "LE")} · ${u(H, "LE")} = ${u(Wd * H, "FE")}`]),
        W("Randdreiecke", "Jedes Randdreieck ist ein halbes Rechteck.", [`${u(x2, "LE")} · ${u(y1, "LE")} : 2 + ${u(Wd - x2, "LE")} · ${u(H, "LE")} : 2 + ${u(Wd, "LE")} · ${u(H - y1, "LE")} : 2 = ${u(cut, "FE")}`]),
        W("Abziehen", "Rechteck minus Randdreiecke.", [`${u(Wd * H, "FE")} − ${u(cut, "FE")} = ${u(A, "FE")}`])]), hintRetry: `Zähle Breite und Höhe des gestrichelten Rechtecks. Was rechnest du mit ihrem Produkt?` }],
  };
}

// dreieckfl-rueckwaerts -------------------------------------------------------------------------

function dreieckRueckwaerts(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const U2 = unit + "²";
  if (level === 1) {
    const g = randInt(rng, 3, 12), h = intNot(rng, 2, 12, [g]);
    const A = (g * h) / 2;
    if (!Number.isInteger(A)) return dreieckRueckwaerts(level, rng);
    const findH = chance50(rng);
    const [given, want, gName, wName] = findH ? [g, h, "g", "h"] : [h, g, "h", "g"];
    return {
      steps: [
        st(`Ein Dreieck hat den Flächeninhalt A = ${u(A, U2)} und ${gName} = ${u(given, unit)}. Rechne zuerst g · h aus.`,
          [text("g · h = ", nu(2 * A, U2, [mk(A / 2, "A = g · h : 2, also ist g · h doppelt so groß wie A – nicht halb so groß."), mk(A, "g · h ist das Rechteck: doppelt so groß wie das Dreieck.")]))],
          `A = ${u(A, U2)} ist die Hälfte des Rechtecks g · h. Wie groß ist das ganze Rechteck?`, `g · h = 2 · ${u(A, U2)} = ${u(2 * A, U2)}`,
          [W("Umkehren", "A = g · h : 2, also g · h = 2 · A.", [`g · h = 2 · ${u(A, U2)} = ${u(2 * A, U2)}`]), W("Nächster Schritt", `Dann durch ${gName} teilen.`)]),
        { ...st(`Berechne ${wName}.`,
          [text(`${wName} = `, nu(want, unit, [mk(clean(A / given), `Du hast A durch ${gName} geteilt. Teile g · h = ${2 * A} durch ${gName}.`), mk(clean(2 * A * given), "Teile durch die gegebene Länge – nicht mal.")]))],
          `Du kennst jetzt g · h. Mit welcher Rechnung bekommst du daraus ${wName}?`, `${wName} = ${u(2 * A, U2)} : ${u(given, unit)} = ${u(want, unit)}`,
          [W("Teilen", `g · h durch ${gName} teilen.`, [`${wName} = ${u(2 * A, U2)} : ${u(given, unit)} = ${u(want, unit)}`]), W("Probe", "Einsetzen in A = g · h : 2.", [`${u(g, unit)} · ${u(h, unit)} : 2 = ${u(A, U2)}`])]), hintRetry: clean(want) === clean(2 * A) ? `Verdopple A. Was machst du mit diesem Wert, um ${wName} zu erhalten?` : `g · h = ${u(clean(2 * A), U2)}. Was machst du mit diesem Wert, um ${wName} zu erhalten?` },
      ],
    };
  }
  if (level === 2) {
    const g = dec(rng, 2.5, 9.5), h = pick(rng, [dec(rng, 2, 8), randInt(rng, 3, 9)]);
    const A = clean((g * h) / 2);
    if (String(A).split(".")[1]?.length > 2) return dreieckRueckwaerts(level, rng);
    const findH = chance50(rng);
    const [given, want, gName, wName] = findH ? [g, h, "g", "h"] : [h, g, "h", "g"];
    return {
      steps: [{ ...st(`Ein Dreieck hat den Flächeninhalt A = ${u(A, U2)} und ${gName} = ${u(given, unit)}. Berechne ${wName}.`,
        [text(`${wName} = `, nu(want, unit, [mk(clean(A / given), "Du hast vergessen, A zuerst zu verdoppeln: g · h = 2 · A."), mk(clean(2 * A * given), "Teile durch die gegebene Länge.")]))],
        `A = ${u(A, U2)} ist die Hälfte des Rechtecks. Wie groß ist g · h, und was machst du dann mit ${u(given, unit)}?`, `${wName} = 2 · ${u(A, U2)} : ${u(given, unit)} = ${u(2 * A, U2)} : ${u(given, unit)} = ${u(want, unit)}`,
        [W("Verdoppeln", "g · h = 2 · A", [`g · h = 2 · ${u(A, U2)} = ${u(2 * A, U2)}`]), W("Teilen", `durch ${gName} = ${u(given, unit)}`, [`${wName} = ${u(want, unit)}`])]), hintRetry: clean(want) === clean(2 * A) ? `Verdopple A. Was ergibt dieser Wert geteilt durch ${u(given, unit)}?` : `Verdopple A: ${u(clean(2 * A), U2)}. Was ergibt dieser Wert geteilt durch ${u(given, unit)}?` }],
    };
  }
  // Stufe 3
  if (chance50(rng)) {
    // gleich groß wie ein Rechteck – Einheit und Größe passen zum Kontext
    const c3 = pick(rng, [
      { t: "ein Rechteck", unit, vals: [2, 3, 4, 5, 6, 7, 8, 9] },
      { t: "ein rechteckiges Beet", unit: "m", vals: [2, 3, 4, 5, 6, 8] },
      { t: "eine rechteckige Fliese", unit: "cm", vals: [10, 15, 20, 25, 30, 40] },
      { t: "ein rechteckiges Schild", unit: "cm", vals: [20, 30, 40, 50, 60, 80] },
      { t: "eine rechteckige Tischplatte", unit: "dm", vals: [6, 7, 8, 10, 12, 14, 16] },
    ]);
    const [l, b] = retry(() => sample(rng, c3.vals, 2).sort((x, y) => y - x), ([x, y]) => x > y);
    const R = l * b;
    const gs = [...new Set([...c3.vals, ...c3.vals.map((v) => v * 2)])].filter((x) => (2 * R) % x === 0 && x !== l && x !== b && (2 * R) / x <= 3 * l && (2 * R) / x >= b / 2);
    if (!gs.length) return dreieckRueckwaerts(level, rng);
    const g = pick(rng, gs);
    const h = (2 * R) / g;
    const ctx = c3.t;
    const unit3 = c3.unit, U23 = unit3 + "²";
    return {
      context: ctx,
      steps: [{ ...st(`${ctx.charAt(0).toUpperCase() + ctx.slice(1)} ist ${u(l, unit3)} lang und ${u(b, unit3)} breit. Ein Dreieck mit der Grundseite ${u(g, unit3)} ist genauso groß. Wie hoch ist das Dreieck?`,
        [text("A = ", nu(R, U23, [mk(2 * (l + b), "Das ist der Umfang des Rechtecks. Gesucht ist der Flächeninhalt.")]), "      h = ", nu(h, unit3, [mk(R / g, "Beim Dreieck gilt g · h = 2 · A. Verdopple zuerst.")]))],
        `Das Rechteck ist ${u(l, unit3)} lang und ${u(b, unit3)} breit. Wie groß ist seine Fläche, und was folgt daraus für g · h?`, `A = ${u(l, unit3)} · ${u(b, unit3)} = ${u(R, U23)}; h = 2 · ${u(R, U23)} : ${u(g, unit3)} = ${u(h, unit3)}`,
        [W("Rechteck", "Flächeninhalt des Rechtecks.", [`A = ${u(l, unit3)} · ${u(b, unit3)} = ${u(R, U23)}`]), W("Dreieck", "g · h = 2 · A, dann durch g teilen.", [`h = 2 · ${u(R, U23)} : ${u(g, unit3)} = ${u(2 * R, U23)} : ${u(g, unit3)} = ${u(h, unit3)}`])]), hintRetry: `Rechne zuerst ${u(l, unit3)} · ${u(b, unit3)}, das ist die Dreiecksfläche. g · h ist doppelt so groß, durch welche Länge teilst du dann?` }],
    };
  }
  // Einheit wechseln
  const gCm = pick(rng, [80, 120, 150, 160, 200, 240]);
  const hCm = pick(rng, [30, 40, 45, 50, 60, 75, 90].filter((x) => (gCm * x) % 200 === 0));
  const Am2 = clean((gCm * hCm) / 2 / 10000);
  const gM = clean(gCm / 100);
  return {
    context: "einheit",
    steps: [{ ...st(`Ein dreieckiges Schild hat den Flächeninhalt ${u(Am2, "m²")}. Die Grundseite ist ${u(gM, "m")} lang. Wie hoch ist das Schild in cm?`,
      [text("h = ", nu(hCm, "cm", [mk(clean(hCm / 100), "Das ist die Höhe in m. Gefragt ist cm."), mk(clean(hCm / 2), "Du hast A nicht verdoppelt: g · h = 2 · A."), mk(clean(Am2 / gM * 100), "Verdopple A zuerst: g · h = 2 · A.")]))],
      `A = ${u(Am2, "m²")} und g = ${u(gM, "m")} sind bekannt. Was rechnest du, um h zuerst in m zu erhalten?`, `h = 2 · ${u(Am2, "m²")} : ${u(gM, "m")} = ${u(clean(hCm / 100), "m")} = ${u(hCm, "cm")}`,
      [W("Rechnen in m", "h = 2 · A : g", [`h = 2 · ${u(Am2, "m²")} : ${u(gM, "m")} = ${u(2 * Am2, "m²")} : ${u(gM, "m")} = ${u(clean(hCm / 100), "m")}`]), W("Umrechnen", "1 m = 100 cm", [`${u(clean(hCm / 100), "m")} = ${u(hCm, "cm")}`])]), hintRetry: `2 · ${u(Am2, "m²")} = ${u(clean(2 * Am2), "m²")}. Teile diesen Wert durch ${u(gM, "m")}.` }],
  };
}

// dreieckfl-sachaufgabe --------------------------------------------------------------------------

const TRI_CONTEXTS = [
  { ctx: "beet", text: (g: string, h: string) => `Ein dreieckiges Beet hat eine ${g} lange Seite. Die Höhe darauf ist ${h}.`, q: "Wie groß ist das Beet?", unit: "m", g: [3, 9], h: [2, 6] },
  { ctx: "segel", text: (g: string, h: string) => `Ein Segel hat unten eine ${g} lange Kante. Es ist ${h} hoch.`, q: "Wie viel Segelstoff ist das?", unit: "m", g: [2, 5], h: [3, 7] },
  { ctx: "wimpel", text: (g: string, h: string) => `Ein Wimpel für das Schulfest ist oben ${g} breit und ${h} lang.`, q: "Wie groß ist ein Wimpel?", unit: "cm", g: [12, 30], h: [15, 40] },
  { ctx: "giebel", text: (g: string, h: string) => `Der Giebel eines Gartenhauses ist unten ${g} breit und ${h} hoch.`, q: "Wie groß ist die Giebelfläche?", unit: "m", g: [3, 7], h: [1, 3] },
  { ctx: "tuch", text: (g: string, h: string) => `Ein dreieckiges Halstuch ist an der langen Seite ${g} breit. Die Spitze liegt ${h} davon entfernt.`, q: "Wie viel Stoff hat das Tuch?", unit: "cm", g: [70, 110], h: [30, 50] },
  { ctx: "schild", text: (g: string, h: string) => `Ein dreieckiges Verkehrsschild hat die Seitenlänge ${g}. Seine Höhe ist ${h}.`, q: "Wie groß ist die Schildfläche?", unit: "cm", g: [60, 90], h: [52, 78] },
  { ctx: "grundstueck", text: (g: string, h: string) => `Eine dreieckige Wiese am Harzrand grenzt mit ${g} an einen Weg. Die gegenüberliegende Ecke ist ${h} vom Weg entfernt.`, q: "Wie groß ist die Wiese?", unit: "m", g: [30, 80], h: [20, 50] },
  { ctx: "rampe", text: (g: string, h: string) => `Die Seitenwand einer Skaterrampe ist ein Dreieck: unten ${g} lang, ${h} hoch.`, q: "Wie groß ist eine Seitenwand?", unit: "m", g: [2, 4], h: [1, 2] },
];

let sachTries = 0;
function dreieckSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, TRI_CONTEXTS);
    let g = randInt(rng, c.g[0], c.g[1]), h = randInt(rng, c.h[0], c.h[1]);
    if (c.ctx === "schild") { g = pick(rng, [60, 70, 80, 90]); h = { 60: 52, 70: 61, 80: 69, 90: 78 }[g]!; }
    if (c.unit === "m" && chance50(rng) && c.ctx !== "grundstueck") g = clean(g + 0.5);
    const A = clean((g * h) / 2);
    const U2 = c.unit + "²";
    return {
      context: c.ctx,
      steps: [{ ...st(`${c.text(u(g, c.unit), u(h, c.unit))} ${c.q}`,
        [triSketch(g, h, pick(rng, [0.3, 0.5, 0.7]), { g: u(g, c.unit), h: u(h, c.unit) }), text("A = ", nu(A, U2, triMistakes(g, h)))],
        `Die Seite ${u(g, c.unit)} und die Höhe ${u(h, c.unit)} gehören zusammen. Was rechnest du mit diesem Paar?`, `A = ${u(g, c.unit)} · ${u(h, c.unit)} : 2 = ${u(A, U2)}`, triWorked(u(g, c.unit), u(h, c.unit), clean(g * h), A, U2)), hintRetry: `g · h = ${u(g, c.unit)} · ${u(h, c.unit)} = ${u(clean(g * h), U2)}. Was fehlt noch, weil es ein Dreieck ist?` }],
    };
  }
  if (level === 2) {
    const kind = pick(rng, [
      { ctx: "giebel-fenster", intro: "Eine Giebelwand soll gestrichen werden, das Fenster nicht.", tri: "Giebelwand", rect: "Fenster", g: [5, 9], h: [3, 5], w: [0.8, 1.2], r: [0.6, 1.2] },
      { ctx: "zelt-tuer", intro: "Die Vorderwand eines Zelts ist ein Dreieck mit einer rechteckigen Tür.", tri: "Zeltwand", rect: "Tür", g: [2, 4], h: [2, 3], w: [0.6, 0.9], r: [1, 1.4] },
      { ctx: "wiese-sandkasten", intro: "Auf einer dreieckigen Wiese liegt ein rechteckiger Sandkasten. Der Rest wird Rasen.", tri: "Wiese", rect: "Sandkasten", g: [12, 20], h: [8, 14], w: [2, 4], r: [2, 3] },
      { ctx: "beet-teich", intro: "In einem dreieckigen Beet liegt ein rechteckiger Teich. Der Rest wird bepflanzt.", tri: "Beet", rect: "Teich", g: [6, 10], h: [4, 8], w: [1, 2], r: [1, 1.5] },
      { ctx: "segel-fenster", intro: "Ein dreieckiges Sonnensegel hat ein rechteckiges Netzfenster aus anderem Stoff.", tri: "Segel", rect: "Netzfenster", g: [4, 6], h: [3, 5], w: [0.6, 1], r: [0.5, 0.8] },
      { ctx: "dachgiebel-tuer", intro: "Die dreieckige Giebelwand einer Scheune hat ein rechteckiges Tor. Die Wand wird verkleidet, das Tor nicht.", tri: "Giebelwand", rect: "Tor", g: [7, 10], h: [4, 6], w: [1.5, 2.5], r: [1.8, 2.5] },
    ]);
    const g = randInt(rng, kind.g[0], kind.g[1]), h = randInt(rng, kind.h[0], kind.h[1]);
    const w = dec(rng, kind.w[0], kind.w[1]), r = pick(rng, [dec(rng, kind.r[0], kind.r[1]), kind.r[0]]);
    const At = clean((g * h) / 2), Ar = clean(w * r), rest = clean(At - Ar);
    const s = scaleFor(Math.max(g, h * 1.3));
    const P: Pt[] = [[0, 0], [g * s, 0], [(g * s) / 2, -h * s]];
    // Rechteck neben die Höhe legen (nicht darüber); seine Maße müssen im Dreieck stehen (am Rechteck, nicht an
    // einer Dreiecksseite) – sonst Lage wechseln
    const door = kind.ctx.includes("tuer");
    // Skizze: das kleine Rechteck vergrößert zeichnen, damit seine Maße daneben passen (die Maße stehen dran)
    const k0 = Math.max(1, 2.2 / (w * s), 1.5 / (r * s));
    const layouts = [1, 1.2, 0.85].flatMap((kf) => [0.12, 0.2, 0.06, 0.3].flatMap((fy) => [1, -1].map((side) => ({ k: Math.max(1, k0 * kf), fy, side }))));
    let fig: Fig | null = null, last: Fig | null = null;
    for (const { k, fy, side } of layouts) {
      const W0 = w * s * k, R0 = r * s * k;
      const rx = side === 1 ? (g * s) / 2 + 0.35 : (g * s) / 2 - 0.35 - W0, ry = door ? 0 : -h * s * fy;
      const rect: Pt[] = [[rx, ry], [rx + W0, ry], [rx + W0, ry - R0], [rx, ry - R0]];
      // Rechteck mit Rand ganz im Dreieck
      const shrink = (q: Pt): Pt => [q[0] + (q[0] < (g * s) / 2 ? -0.3 : 0.3), q[1] - 0.3];
      if (!rect.every((q) => insidePoly(P, shrink(q)))) continue;
      // Maße direkt an das Rechteck: Breite darunter, Höhe an der von der Höhenlinie abgewandten Seite
      const ue = Math.min(44, Math.max(8, Math.min(508 / (g * s + 2.4), 408 / (h * s + 2.4))));
      const lw = (t: string) => (t.length * 18 * 0.6 + 6) / ue;
      const wAt: Pt = [rx + W0 / 2, ry + 11 / ue + 5 / ue];
      const rAt: Pt = [side === 1 ? rx + W0 + lw(u(r, "m")) / 2 + 5 / ue : rx - lw(u(r, "m")) / 2 - 5 / ue, ry - R0 / 2];
      const items: FigureItem[] = [{ k: "polygon", points: P.map(rp), sideLabels: [u(g, "m"), null, null] }, ...heightItems(P[2], P[0], P[1], { label: u(h, "m") }),
        { k: "polygon", points: rect.map(rp), fill: "coral" }, { k: "text", at: rp(wAt), text: u(w, "m") }, { k: "text", at: rp(rAt), text: u(r, "m") }];
      const f = fit(items);
      last = f;
      const tri = f.items.find((it) => it.k === "polygon");
      // Maßkasten ganz im Dreieck und außen am Rechteck (nicht im Rechteck gestapelt)
      const uu = Math.min(44, Math.max(8, Math.min(508 / f.width, 408 / f.height)));
      const rp2 = f.items.filter((it) => it.k === "polygon")[1];
      const boxOk = (it: FigureItem) => {
        if (it.k !== "text" || !tri || tri.k !== "polygon" || !rp2 || rp2.k !== "polygon") return false;
        const bw = (it.text.length * 18 * 0.6 + 6) / uu / 2, bh = 11 / uu;
        const cs: Pt[] = [[it.at[0] - bw, it.at[1] - bh], [it.at[0] + bw, it.at[1] - bh], [it.at[0] - bw, it.at[1] + bh], [it.at[0] + bw, it.at[1] + bh]];
        return !insidePoly(rp2.points, it.at) && cs.every((q) => insidePoly(tri.points, q));
      };
      const ok = [u(w, "m"), u(r, "m")].every((lab) => f.items.some((it) => it.k === "text" && it.text === lab && ((door && lab === u(w, "m")) || boxOk(it))));
      if (ok) { fig = f; break; }
    }
    if (!fig && sachTries++ < 30) return dreieckSach(level, rng);
    sachTries = 0;
    fig ??= last;
    if (!fig) throw new Error("dreieckfl-sachaufgabe: keine Lage für das Rechteck");
    return {
      context: kind.ctx,
      intro: [text(kind.intro)],
      steps: [{ ...st("Berechne die Flächen.",
        [fig!, tbl(null, [
          [[kind.tri], [nu(At, "m²", triMistakes(g, h))]],
          [[kind.rect], [nu(Ar, "m²", [mk(clean(2 * (w + r)), "Das ist der Umfang. Gesucht ist die Fläche.")])]],
          [["übrig"], [nu(rest, "m²", [mk(clean(At + Ar), "Die Rechteckfläche wird abgezogen, nicht addiert."), mk(clean(g * h - Ar), "Die Dreiecksfläche ist g · h : 2.")])]],
        ])],
        `Das Dreieck hat die Maße ${u(g, "m")} und ${u(h, "m")}, das Rechteck ${u(w, "m")} und ${u(r, "m")}. Was ziehst du am Ende ab?`,
        `${u(g, "m")} · ${u(h, "m")} : 2 = ${u(At, "m²")}; ${u(w, "m")} · ${u(r, "m")} = ${u(Ar, "m²")}; ${u(At, "m²")} − ${u(Ar, "m²")} = ${u(rest, "m²")}`,
        [W("Dreieck", "A = g · h : 2", [`${u(g, "m")} · ${u(h, "m")} : 2 = ${u(At, "m²")}`]), W("Rechteck", "Länge · Breite", [`${u(w, "m")} · ${u(r, "m")} = ${u(Ar, "m²")}`]), W("Abziehen", "Dreieck minus Rechteck", [`${u(At, "m²")} − ${u(Ar, "m²")} = ${u(rest, "m²")}`])]), hintRetry: `g · h = ${u(g, "m")} · ${u(h, "m")} = ${u(clean(g * h), "m²")}. Was fehlt beim Dreieck noch?` }],
    };
  }
  // Stufe 3: Stoff und Saum (Umfang), Kosten
  // Größe passend zum Kontext (längste Seite in m)
  const kind = pick(rng, [
    { ctx: "segel-saum", what: "Ein rechtwinkliges Segel", item: "Segelstoff", max: [2, 5] },
    { ctx: "sonnensegel", what: "Ein rechtwinkliges Sonnensegel für den Schulhof", item: "Stoff", max: [3.5, 7] },
    { ctx: "wimpel-gross", what: "Eine große rechtwinklige Fahne für den Sportverein", item: "Fahnenstoff", max: [1, 2.5] },
    { ctx: "zeltplane", what: "Eine rechtwinklige Plane für den Zeltplatz", item: "Planenstoff", max: [2.5, 5] },
  ]);
  const [p, q, r] = retry(() => {
    const trip = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [4, 3, 5], [12, 5, 13]]);
    const k = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 1]);
    return trip.map((x) => clean(x * k));
  }, (t) => Math.max(...t) >= kind.max[0] && Math.max(...t) <= kind.max[1]);
  const pa = pick(rng, [8, 9, 12, 15]), pb = pick(rng, [1.5, 2, 2.5, 3]);
  const A = clean((p * q) / 2), U = clean(p + q + r);
  if (!Number.isInteger(clean(A * 100))) return dreieckSach(level, rng);
  const cost = clean(A * pa + U * pb);
  const s = scaleFor(Math.max(p, q));
  const P: Pt[] = [[0, 0], [p * s, 0], [0, -q * s]];
  const items: FigureItem[] = [{ k: "polygon", points: P.map(rp), sideLabels: [u(p, "m"), u(r, "m"), u(q, "m")] }, { k: "right-angle", at: [0, 0], a: rp(P[1]), b: rp(P[2]) }];
  return {
    context: kind.ctx,
    intro: [text(`${kind.what} hat die Seiten ${u(p, "m")}, ${u(q, "m")} und ${u(r, "m")}. ${kind.item} kostet ${euro(pa)} je m², Saumband für den ganzen Rand ${euro(pb)} je m.`)],
    steps: [{ ...st("Berechne Stoff, Saumband und die Kosten.",
      [fit(items), tbl(null, [
        [["Stoff"], [nu(A, "m²", [mk(clean(p * q), "Das Dreieck ist halb so groß wie das Rechteck aus den beiden kurzen Seiten."), mk(clean((p * r) / 2), "Die Höhe zur Seite " + u(p, "m") + " ist die andere kurze Seite, nicht die lange.")])]],
        [["Saumband"], [nu(U, "m", [mk(clean(p + q), "Der Saum geht um den ganzen Rand – auch an der langen Seite.")])]],
        [["Kosten"], [money(cost, [mk(clean(A * pa), "Das Saumband kostet auch Geld."), mk(clean(U * pb), "Der Stoff kostet auch Geld.")])]],
      ])],
      `Von den Seiten ${u(p, "m")}, ${u(q, "m")} und ${u(r, "m")}: Welche beiden bilden den rechten Winkel? Welche Länge umläuft die ganze Fläche?`,
      `A = ${u(p, "m")} · ${u(q, "m")} : 2 = ${u(A, "m²")}; u = ${u(p, "m")} + ${u(q, "m")} + ${u(r, "m")} = ${u(U, "m")}; ${u(A, "m²")} · ${euro(pa)}/m² + ${u(U, "m")} · ${euro(pb)}/m = ${euro(cost)}`,
      [W("Fläche", "Rechtwinkliges Dreieck: die kurzen Seiten sind g und h.", [`A = ${u(p, "m")} · ${u(q, "m")} : 2 = ${u(A, "m²")}`]), W("Umfang", "Alle drei Seiten addieren.", [`u = ${u(p, "m")} + ${u(q, "m")} + ${u(r, "m")} = ${u(U, "m")}`]), W("Kosten", "Stoff plus Saumband.", [`${euro(clean(A * pa))} + ${euro(clean(U * pb))} = ${euro(cost)}`])]), hintRetry: [U, cost].some((v) => clean(v) === clean(p * q)) ? `Nimm das Rechteck ${u(p, "m")} · ${u(q, "m")}. Halbiere es für den Stoff, dann addiere alle drei Seiten für den Saum.` : `Rechteck ${u(p, "m")} · ${u(q, "m")} = ${u(clean(p * q), "m²")}. Halbiere es für den Stoff, dann alle drei Seiten für den Saum.` }],
  };
}

// ===========================================================================
// 2.2 Flächeninhalt eines Parallelogramms

/** Parallelogramm ABCD (Grundseite AB waagerecht), Verschiebung off der oberen Seite, Skizze im Maßstab s */
function paraPts(g: number, h: number, off: number, s: number): Pt[] {
  return [[0, 0], [g * s, 0], [(g + off) * s, -h * s], [off * s, -h * s]].map((p) => rp(p as Pt));
}

/** Höhe zwischen AB und DC: senkrecht im Überlappungsbereich, sonst von D auf die Verlängerung */
function paraHeight(P: Pt[], label?: string): FigureItem[] {
  const [A, B, C, D] = P;
  const lo = Math.max(A[0], D[0]), hi = Math.min(B[0], C[0]);
  if (hi - lo > 0.6) {
    const x = D[0] >= A[0] && D[0] <= B[0] ? D[0] : C[0] >= A[0] && C[0] <= B[0] ? C[0] : (lo + hi) / 2;
    const top: Pt = rp([x, D[1]]), bot: Pt = rp([x, A[1]]);
    const items: FigureItem[] = [{ k: "segment", from: top, to: bot, color: "accent" }, { k: "right-angle", at: bot, a: top, b: Math.abs(bot[0] - A[0]) > Math.abs(bot[0] - B[0]) ? A : B }];
    if (label) (items[0] as Extract<FigureItem, { k: "segment" }>).label = label;
    return items;
  }
  return heightItems(D, A, B, label ? { label } : {});
}

const paraMistakes = (g: number, h: number, b?: number): Mistake[] => [
  mk(clean((g * h) / 2), "Beim Parallelogramm wird nicht durch 2 geteilt – das war beim Dreieck."),
  mk(clean(2 * (g + h)), "Du hast 2 · (g + h) gerechnet. Der Flächeninhalt ist g · h."),
  mk(clean(g + h), "Multipliziere g und h."),
  ...(b !== undefined ? [mk(clean(g * b), "Du hast mit der schrägen Seite gerechnet. Nimm die Höhe – sie steht senkrecht auf g.")] : []),
];

const paraWorked = (g: string, h: string, A: string) => [
  W("Formel", "Schneidet man ein Dreieck ab und legt es auf der anderen Seite an, entsteht ein Rechteck: A = g · h."),
  W("Einsetzen", "Grundseite mal zugehörige Höhe.", [`A = ${g} · ${h} = ${A}`]),
];

function paraFig(g: number, h: number, off: number, labels: { g?: string; h?: string; b?: string }, rot = 0): Fig {
  const s = scaleFor(Math.max(g + Math.abs(off), h * 1.4));
  const P = paraPts(g, h, off, s);
  let items: FigureItem[] = [{ k: "polygon", points: P, sideLabels: [labels.g ?? null, labels.b ?? null, null, null] }, ...paraHeight(P, labels.h)];
  if (rot) items = items.map((it) => rotItem(it, rot));
  return fit(items);
}

function paraBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const g = randInt(rng, 3, 12), h = intNot(rng, 2, 9, [g]), off = pick(rng, [1, 1.5, 2, 3, -1, -1.5, -2]);
    const b = clean(Math.round(Math.hypot(off, h) * 10) / 10);
    const unit = pick(rng, ["cm", "m", "dm"]);
    return {
      steps: [
        st("Lies die Grundseite g und die zugehörige Höhe h ab.",
          [paraFig(g, h, off, { g: u(g, unit), h: u(h, unit), b: u(b, unit) }),
            text("g = ", nu(g, unit, [mk(h, "Das ist die Höhe.")]), "      h = ", nu(h, unit, [mk(b, "Das ist die schräge Seite. Die Höhe ist gestrichelt und steht senkrecht auf g."), mk(g, "Das ist die Grundseite.")]))],
          `Die untere Seite ist g = ${u(g, unit)}. Welche beschriftete Strecke trifft sie im rechten Winkel?`, `g = ${u(g, unit)}, h = ${u(h, unit)}`,
          [W("Höhe", "Die gestrichelte Linie mit dem rechten Winkel.", [`h = ${u(h, unit)}`]), W("Grundseite", "Die Seite, auf der sie senkrecht steht.", [`g = ${u(g, unit)}`])]),
        st("Berechne den Flächeninhalt.", [text(`A = g · h = ${fmt(g)} · ${fmt(h)} = `, nu(g * h, unit + "²", paraMistakes(g, h, b)))],
          `Lies Grundseite und Höhe in ${unit} ab. Was ergibt ihr Produkt?`, `A = ${u(g, unit)} · ${u(h, unit)} = ${u(g * h, unit + "²")}`, paraWorked(u(g, unit), u(h, unit), u(g * h, unit + "²"))),
      ],
    };
  }
  if (level === 2) {
    const g = dec(rng, 2.5, 12.5), h = pick(rng, [dec(rng, 1.5, 8.5), randInt(rng, 2, 9)]), off = dec(rng, -3, 3.5);
    const unit = pick(rng, ["cm", "m", "dm"]);
    const b = clean(Math.round(Math.hypot(off, h) * 10) / 10);
    const A = clean(g * h);
    return {
      steps: [st("Berechne den Flächeninhalt des Parallelogramms.",
        [paraFig(g, h, off, { g: `g = ${u(g, unit)}`, h: `h = ${u(h, unit)}`, b: u(b, unit) }, pick(rng, [0, 0, 15, -15, 90])), text("A = ", nu(A, unit + "²", paraMistakes(g, h, b)))],
        `Welche Höhe steht senkrecht auf g = ${u(g, unit)}? Rechne mit diesem Paar.`, `A = ${u(g, unit)} · ${u(h, unit)} = ${u(A, unit + "²")}`, paraWorked(u(g, unit), u(h, unit), u(A, unit + "²")))],
    };
  }
  const conf = pick(rng, [
    { big: "m", small: "cm", f: 100, g: [1.2, 2.5, 1.8, 3.2, 2.4, 1.6, 0.8], h: [35, 40, 45, 55, 60, 75, 80] },
    { big: "dm", small: "cm", f: 10, g: [2.5, 3.6, 4.5, 1.8, 6.2], h: [8, 12, 14, 15, 22, 25] },
    { big: "m", small: "dm", f: 10, g: [1.5, 2.4, 3.5, 4.2], h: [6, 8, 9, 12, 15] },
  ]);
  const gBig = pick(rng, conf.g), hSmall = pick(rng, conf.h);
  const gSmall = clean(gBig * conf.f);
  const As = clean(gSmall * hSmall);
  const inBig = chance50(rng);
  const target = inBig ? conf.big : conf.small;
  const A = inBig ? clean(As / (conf.f * conf.f)) : As;
  return {
    steps: [{ ...st(`Berechne den Flächeninhalt in ${target}².`,
      [paraFig(gBig, hSmall / conf.f, pick(rng, [0.3, 0.5, -0.4]) * gBig, { g: `g = ${u(gBig, conf.big)}`, h: `h = ${u(hSmall, conf.small)}` }),
        text("A = ", nu(A, target + "²", [mk(clean(gBig * hSmall), `Die Maße haben verschiedene Einheiten. Rechne zuerst beide in ${conf.small} um.`), mk(inBig ? clean(As / conf.f) : clean(As * conf.f), `Prüfe die Flächeneinheit: 1 ${conf.big}² = ${fmt(conf.f * conf.f)} ${conf.small}².`), mk(inBig ? clean(As / 2 / (conf.f * conf.f)) : clean(As / 2), "Beim Parallelogramm wird nicht durch 2 geteilt.")]))],
      `g ist in ${conf.big} angegeben, h in ${conf.small}. Welche Länge musst du umrechnen?`,
      `${u(gBig, conf.big)} = ${u(gSmall, conf.small)}; A = ${u(gSmall, conf.small)} · ${u(hSmall, conf.small)} = ${u(As, conf.small + "²")}${inBig ? ` = ${u(A, target + "²")}` : ""}`,
      [W("Gleiche Einheit", "g umrechnen.", [`${u(gBig, conf.big)} = ${u(gSmall, conf.small)}`]), W("Rechnen", "A = g · h", [`A = ${u(gSmall, conf.small)} · ${u(hSmall, conf.small)} = ${u(As, conf.small + "²")}`]), ...(inBig ? [W("Umrechnen", `1 ${conf.big}² = ${fmt(conf.f * conf.f)} ${conf.small}²`, [u(A, target + "²")])] : [])]), hintRetry: `${u(gBig, conf.big)} = ${u(gSmall, conf.small)}. Rechne mit dieser Länge und ${u(hSmall, conf.small)} weiter.` },
      st("Warum gilt A = g · h?",
        [choiceWith(rng, "Schneidet man ein Dreieck ab und legt es auf der anderen Seite an, entsteht ein Rechteck.", [
          { option: "Das Parallelogramm ist halb so groß wie das Rechteck aus g und h.", message: "Halbieren gilt beim Dreieck. Das Parallelogramm ist so groß wie das Rechteck g · h." },
          { option: "Man muss g und h addieren.", message: "Der Flächeninhalt ist ein Produkt: A = g · h." },
        ])],
        "Zerschneide das Parallelogramm in Gedanken. Welche Figur entsteht, wenn du das Dreieck links anlegst?",
        "Ein abgeschnittenes Dreieck passt auf der anderen Seite genau an – so entsteht das Rechteck g · h.",
        [W("Zerlegen", "Ein Dreieck abtrennen und gegenüber anlegen."), W("Ergebnis", "Rechteck mit den Seiten g und h: A = g · h.")])],
  };
}

// parafl-zwei-hoehen --------------------------------------------------------------------------

function paraZweiHoehen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const sin = pick(rng, [0.6, 0.8]), cos = sin === 0.6 ? 0.8 : 0.6;
  const [a, b] = retry(() => [randInt(rng, 4, 16), randInt(rng, 4, 15)], ([x, y]) => x !== y && y * cos < x * 0.95 && x * cos < y * 0.95, 200);
  const ha = clean(b * sin), hb = clean(a * sin), A = clean(a * ha);
  const s = scaleFor(a + b * cos, 11);
  const Ap: Pt = [0, 0], Bp: Pt = [a * s, 0], Dp: Pt = rp([b * cos * s, -b * sin * s]), Cp: Pt = rp([Bp[0] + Dp[0], Dp[1]]);
  const P = [Ap, Bp, Cp, Dp];
  const U2 = unit + "²";
  const aT = u(a, unit), bT = u(b, unit);
  // Höhen mit Beschriftung an der eigenen Strecke (fit hält sie näher an ihrer Höhe als an jeder anderen Linie)
  const hs = (la: string, lb: string): FigureItem[] => [...heightItems(Dp, Ap, Bp, { label: la }), ...heightItems(Bp, Ap, Dp, { label: lb })];
  const [nA, nB] = shuffle(rng, ["h₁", "h₂"]);
  const legend = [[nA, ha], [nB, hb]].sort((x, y) => String(x[0]).localeCompare(String(y[0]))).map(([n, v]) => `${n} = ${u(v as number, unit)}`).join(", ");
  const base: FigureItem[] = [{ k: "polygon", points: P, sideLabels: [`a = ${aT}`, level === 3 ? `b = ${bT}` : `b = ${bT}`, null, null] }, ...vertexNames(P, ["A", "B", "C", "D"])];
  if (level === 1) {
    const mn = matchNode(rng, [{ left: `Seite a (${aT})`, right: `${nA} (${u(ha, unit)})` }, { left: `Seite b (${bT})`, right: `${nB} (${u(hb, unit)})` }]);
    if (mn.t === "match") mn.mistakes = [
      { left: 0, right: mn.answer[1], message: `Das ist die Höhe zur Seite b (${bT}). Die Höhe zu a steht senkrecht auf a.` },
      { left: 1, right: mn.answer[0], message: `Das ist die Höhe zur Seite a (${aT}). Die Höhe zu b steht senkrecht auf b.` },
    ];
    return {
      steps: [
        st("Ordne jeder Seite die zugehörige Höhe zu.",
          [fit([...base, ...hs(nA, nB)]), text(legend), mn],
          `Welche der beiden Höhen steht senkrecht auf a = ${aT}? Prüfe die rechten Winkel im Bild.`, `Zu a gehört ${u(ha, unit)}, zu b gehört ${u(hb, unit)}.`,
          [W("Seite a", "Welche Höhe trifft a im rechten Winkel?", [`$h_a$ = ${u(ha, unit)}`]), W("Seite b", "Die andere trifft b im rechten Winkel.", [`$h_b$ = ${u(hb, unit)}`])]),
        st("Berechne den Flächeninhalt mit Seite a.", [text(`A = a · $h_a$ = `, nu(A, U2, [...paraMistakes(a, ha), mk(clean(a * hb), "Diese Höhe gehört zu b, nicht zu a.")]))],
          "Welche Höhe gehört zur Seite a? Rechne mit diesem Paar.", `A = ${u(a, unit)} · ${u(ha, unit)} = ${u(A, U2)}`, paraWorked(aT, u(ha, unit), u(A, U2))),
      ],
    };
  }
  if (level === 2) {
    return {
      steps: [st("Berechne den Flächeninhalt auf zwei Wegen.",
        [fit([...base, ...hs(nA, nB)]), text(legend),
          tbl([["Weg"], ["Flächeninhalt"]], [
            [["a · $h_a$"], [nu(A, U2, [...paraMistakes(a, ha), mk(clean(a * hb), "Diese Höhe gehört zu b.")])]],
            [["b · $h_b$"], [nu(A, U2, [...paraMistakes(b, hb), mk(clean(b * ha), "Diese Höhe gehört zu a.")])]],
          ])],
        `Welche Höhe gehört zu a = ${aT}? Rechne zuerst diesen Weg.`, `${u(a, unit)} · ${u(ha, unit)} = ${u(A, U2)} und ${u(b, unit)} · ${u(hb, unit)} = ${u(A, U2)}`,
        [W("Weg 1", "a mit der Höhe auf a.", [`${u(a, unit)} · ${u(ha, unit)} = ${u(A, U2)}`]), W("Weg 2", "b mit der Höhe auf b – gleiches Ergebnis.", [`${u(b, unit)} · ${u(hb, unit)} = ${u(A, U2)}`])])],
    };
  }
  return {
    steps: [{ ...st("Berechne den Flächeninhalt und dann die Höhe $h_b$.",
      [fit([...base, ...hs("hₐ", "?")]), text(`$h_a$ = ${u(ha, unit)}`),
        text("A = ", nu(A, U2, paraMistakes(a, ha))), text("$h_b$ = ", nu(hb, unit, [mk(clean(A / a), "Teile A durch b – h_b gehört zur Seite b."), mk(clean(A * b), "Teile A durch b.")]))],
      `Du kennst a = ${aT} und die Höhe darauf. Mit welcher Rechnung bekommst du daraus zuerst A und dann $h_b$?`, `A = ${u(a, unit)} · ${u(ha, unit)} = ${u(A, U2)}; $h_b$ = ${u(A, U2)} : ${u(b, unit)} = ${u(hb, unit)}`,
      [W("Flächeninhalt", "Mit a und der Höhe auf a.", [`A = ${u(a, unit)} · ${u(ha, unit)} = ${u(A, U2)}`]), W("Umkehren", "Derselbe Flächeninhalt mit b.", [`$h_b$ = ${u(A, U2)} : ${u(b, unit)} = ${u(hb, unit)}`])]), hintRetry: `A = ${u(a, unit)} · ${u(ha, unit)}. Was ergibt das, und durch welche Länge teilst du dann?` }],
  };
}

// parafl-gitter ------------------------------------------------------------------------------

function paraGitter(level: Level, rng: Rng): Draft {
  const cap = "1 Kästchenlänge = 1 Längeneinheit (LE), 1 Kästchen = 1 Flächeneinheit (FE)";
  if (level < 3) {
    const g = randInt(rng, 2, 7), h = intNot(rng, 2, 6, [g]), off = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
    let P: Pt[] = [[0, h], [g, h], [g + off, 0], [off, 0]];
    if (level === 2) P = P.map(([x, y]) => [y, x] as Pt);
    if (chance50(rng)) P = P.map(([x, y]) => [-x, y] as Pt);
    return {
      steps: [st(level === 1 ? "Zähle g und h und berechne den Flächeninhalt." : "Die Grundseite steht senkrecht. Zähle g und h und berechne den Flächeninhalt.",
        [gridOf([{ points: P }], { caption: cap }),
          text("g = ", nu(g, "LE", [mk(h, "Das ist die Höhe.")]), "    h = ", nu(h, "LE", [mk(g, "Das ist die Grundseite.")]), "    A = ", nu(g * h, "FE", paraMistakes(g, h)))],
        level === 1 ? "Welche Seite liegt auf einer Gitterlinie? Zähle den Abstand bis zur gegenüberliegenden Seite." : "Welche Seite steht senkrecht im Gitter? Zähle waagerecht bis zur gegenüberliegenden Seite.",
        `g = ${u(g, "LE")}, h = ${u(h, "LE")}, A = ${u(g, "LE")} · ${u(h, "LE")} = ${u(g * h, "FE")}`,
        [W("Auszählen", "Grundseite und Abstand der Parallelen zählen.", [`g = ${u(g, "LE")}`, `h = ${u(h, "LE")}`]), W("Rechnen", "A = g · h", [`A = ${u(g, "LE")} · ${u(h, "LE")} = ${u(g * h, "FE")}`])])],
    };
  }
  // Stufe 3: flächengleiche Parallelogramme (Scherung)
  const g = randInt(rng, 2, 3), h = randInt(rng, 2, 4);
  const shapes: { g: number; h: number; off: number; same: boolean }[] = [{ g, h, off: pick(rng, [0, 1]), same: true }];
  const offs = shuffle(rng, [-2, -1, 2, 3, -3]);
  shapes.push({ g, h, off: offs[0], same: true });
  shapes.push({ g, h, off: offs[1], same: true });
  shapes.push({ g: g + 1, h, off: offs[2], same: false });
  shapes.push({ g, h: h + pick(rng, [1, -1]), off: offs[3], same: false });
  const [ref, ...rest] = shapes;
  const others = shuffle(rng, rest).slice(0, 3);
  const polys: { points: Pt[]; label: string }[] = [];
  const names = ["A", "B", "C", "D"];
  [ref, ...others].forEach((sh, i) => {
    const left = (i % 2) * 7 + Math.max(0, -sh.off);
    const base = i < 2 ? 5 : 11;
    const top = base - sh.h;
    polys.push({ points: [[left, base], [left + sh.g, base], [left + sh.g + sh.off, top], [left + sh.off, top]], label: names[i] });
  });
  const opts = others.map((sh, i) => ({ option: names[i + 1], correct: sh.same, message: sh.same ? undefined : `${names[i + 1]} hat eine andere ${sh.g !== g ? "Grundseite" : "Höhe"}.` }));
  return {
    steps: [{ ...st("Welche Parallelogramme haben denselben Flächeninhalt wie A?",
      [gridOf(polys, { caption: cap }), multiWith(rng, opts, true)],
      "Vergleiche bei A und den anderen Figuren Grundseite und Höhe. Warum ändert die Schräge nichts?",
      `A hat g = ${u(g, "LE")}, h = ${u(h, "LE")}, also ${u(g * h, "FE")}. Gleich groß sind alle mit derselben Grundseite und Höhe.`,
      [W("A", "Grundseite und Höhe auszählen.", [`A = ${u(g, "LE")} · ${u(h, "LE")} = ${u(g * h, "FE")}`]), W("Vergleichen", "Gleiche Grundseite und gleiche Höhe → gleicher Flächeninhalt, egal wie schräg.")]), hintRetry: `Bei A sind g = ${u(g, "LE")} und h = ${u(h, "LE")}, also ${u(clean(g * h), "FE")}. Zähle bei den anderen Figuren ebenso g und h.` }],
  };
}

// parafl-rueckwaerts --------------------------------------------------------------------------

/** Raute (Seite 5, Höhe 4 Kästchen) für parafl-rueckwaerts Stufe 3 */
const RAUTE: Pt[] = paraPts(5, 4, 3, 1);

function paraRueckwaerts(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const U2 = unit + "²";
  if (level < 3) {
    const g = level === 1 ? randInt(rng, 3, 12) : dec(rng, 2.5, 9.5), h = level === 1 ? intNot(rng, 2, 12, [g]) : pick(rng, [dec(rng, 1.5, 8.5), randInt(rng, 2, 9)]);
    const A = clean(g * h);
    const findH = chance50(rng);
    const [given, want, gN, wN] = findH ? [g, h, "g", "h"] : [h, g, "h", "g"];
    return {
      steps: [st(`Ein Parallelogramm hat den Flächeninhalt ${u(A, U2)} und ${gN} = ${u(given, unit)}. Berechne ${wN}.`,
        [text(`${wN} = `, nu(want, unit, [mk(clean((2 * A) / given), "Beim Parallelogramm gilt A = g · h – ohne : 2. Teile nur durch " + gN + "."), mk(clean(A * given), "Teile A durch " + gN + ".")]))],
        `A = ${u(A, U2)} und ${gN} = ${u(given, unit)} sind bekannt. Welche Rechnung führt zu ${wN}?`, `${wN} = ${u(A, U2)} : ${u(given, unit)} = ${u(want, unit)}`,
        [W("Umkehren", `A = g · h, also ${wN} = A : ${gN}.`), W("Rechnen", "Teilen.", [`${wN} = ${u(A, U2)} : ${u(given, unit)} = ${u(want, unit)}`])])],
    };
  }
  const a = randInt(rng, 4, 18), h = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].filter((x) => x < a && x >= a / 3));
  const Ur = 4 * a, A = a * h;
  return {
    context: "raute",
    steps: [st(`Eine Raute hat den Umfang ${u(Ur, unit)} und den Flächeninhalt ${u(A, U2)}. Berechne die Seitenlänge und die Höhe.`,
      // Raute mit fester Form: Seite a und Höhe h sind verschiedene Strecken – ohne Zahlen; Gleichheitsstriche an allen vier Seiten,
      // an der unteren Seite auf der linken Hälfte (Strich bei einem Viertel), damit er nicht am Winkelzeichen des Höhenfußpunkts klebt
      [keyless(fit([{ k: "polygon", points: RAUTE, sideLabels: ["a", null, null, null] }, ...RAUTE.map((p, i): FigureItem => ({ k: "segment", from: p, to: i === 0 ? rp([(p[0] + RAUTE[1][0]) / 2, (p[1] + RAUTE[1][1]) / 2]) : RAUTE[(i + 1) % 4], ticks: 1 })), ...paraHeight(RAUTE, "h")])), keyless(text("Skizze, nicht maßstäblich")), text("a = ", nu(a, unit, [mk(Ur / 2, "Eine Raute hat vier gleich lange Seiten: teile durch 4.")]), "      h = ", nu(h, unit, [mk(clean(A / Ur), "Teile A durch die Seitenlänge, nicht durch den Umfang."), mk(clean((2 * A) / a), "A = a · h – ohne : 2.")]))],
      `Der Umfang ${u(Ur, unit)} verteilt sich auf 4 gleich lange Seiten. Wie lang ist a?`, `a = ${u(Ur, unit)} : 4 = ${u(a, unit)}; h = ${u(A, U2)} : ${u(a, unit)} = ${u(h, unit)}`,
      [W("Seite", "Vier gleich lange Seiten.", [`a = ${u(Ur, unit)} : 4 = ${u(a, unit)}`]), W("Höhe", "A = a · h umkehren.", [`h = ${u(A, U2)} : ${u(a, unit)} = ${u(h, unit)}`])])],
  };
}

// parafl-umfang-vergleichen ---------------------------------------------------------------------

/** Höhe → mögliche Verschiebungen d mit ganzzahliger schräger Seite (pythagoreische Zahlen) */
const PY: Record<number, [number, number][]> = {
  3: [[0, 3], [4, 5]], 4: [[0, 4], [3, 5]], 5: [[0, 5], [12, 13]], 6: [[0, 6], [8, 10]], 8: [[0, 8], [6, 10], [15, 17]],
  9: [[0, 9], [12, 15]], 12: [[0, 12], [5, 13], [9, 15], [16, 20]], 15: [[0, 15], [8, 17], [20, 25]],
};

function paraFigSide(g: number, h: number, d: number, b: number, s: number, dx: number, name: string): FigureItem[] {
  const P = paraPts(g, h, d, s).map(([x, y]) => [x + dx, y] as Pt);
  return [{ k: "polygon", points: P.map(rp), sideLabels: [u(g, "cm"), d === 0 ? u(h, "cm") : u(b, "cm"), null, null] }, ...(d === 0 ? [] : paraHeight(P, u(h, "cm"))), ...(name ? [{ k: "text", at: rp([P[3][0] + 0.2, P[3][1] - 0.9]), text: name } as FigureItem] : [])];
}

function paraUmfang(level: Level, rng: Rng): Draft {
  const hs = Object.keys(PY).map(Number);
  if (level === 1) {
    const h = pick(rng, hs.filter((x) => PY[x].length > 1));
    const [d, b] = pick(rng, PY[h].filter(([x]) => x > 0));
    const g = intNot(rng, Math.max(3, d - 2), d + 10, [b, h]);
    const s = scaleFor(Math.max(g + d, h * 1.3), 11);
    return {
      steps: [st("Berechne Umfang und Flächeninhalt des Parallelogramms.",
        [fit(paraFigSide(g, h, d, b, s, 0, "")), text("u = ", nu(2 * (g + b), "cm", [mk(2 * (g + h), "Für den Umfang brauchst du die Seiten – die Höhe ist keine Seite."), mk(g + b, "Jede Seite kommt zweimal vor: u = 2 · (a + b).")]), "      A = ", nu(g * h, "cm²", paraMistakes(g, h, b)))],
        `Die Seiten sind ${u(g, "cm")} und ${u(b, "cm")} lang, die Höhe ${u(h, "cm")}. Was brauchst du für u, was für A?`, `u = 2 · (${u(g, "cm")} + ${u(b, "cm")}) = ${u(2 * (g + b), "cm")}; A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`,
        [W("Umfang", "Gegenüberliegende Seiten sind gleich lang.", [`u = 2 · (${u(g, "cm")} + ${u(b, "cm")}) = ${u(2 * (g + b), "cm")}`]), W("Flächeninhalt", "Grundseite mal Höhe.", [`A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`])])],
    };
  }
  if (level === 2) {
    const h = pick(rng, hs.filter((x) => PY[x].length > 1));
    // meist gleiche Höhe (flächengleich), manchmal hat Q eine andere Höhe – dann ist auch der Flächeninhalt verschieden
    const sameH = rng() < 0.7;
    const h2 = sameH ? h : pick(rng, hs.filter((x) => x !== h && PY[x].length > 1));
    let [[d1, b1], [d2, b2]] = shuffle(rng, PY[h]).slice(0, 2);
    if (!sameH) [d2, b2] = pick(rng, PY[h2]);
    const g = randInt(rng, 4, 12);
    const s = scaleFor(Math.max(g + Math.max(d1, d2), Math.max(h, h2) * 1.3), 7);
    const w1 = (g + d1) * s + 2;
    const cmp = (x: number, y: number) => (x === y ? 0 : x > y ? 1 : 2);
    const opts = ["gleich", "bei P größer", "bei Q größer"];
    const U1 = 2 * (g + b1), U2v = 2 * (g + b2);
    const A1 = g * h, A2 = g * h2;
    return {
      steps: [st("Vergleiche Flächeninhalt und Umfang der Parallelogramme P und Q.",
        [fit([...paraFigSide(g, h, d1, b1, s, 0, "P"), ...paraFigSide(g, h2, d2, b2, s, w1, "Q")]),
          tbl([[""], ["A"], ["u"]], [
            [["P"], [nu(A1, "cm²", paraMistakes(g, h, b1))], [nu(U1, "cm", [mk(2 * (g + h), "Die Höhe ist keine Seite.")])]],
            [["Q"], [nu(A2, "cm²", paraMistakes(g, h2, b2))], [nu(U2v, "cm", [mk(2 * (g + h2), "Die Höhe ist keine Seite.")])]],
          ]),
          text("Flächeninhalt: ", sel(opts, cmp(A1, A2)), "      Umfang: ", sel(opts, cmp(U1, U2v)))],
        `Beide haben die Grundseite ${u(g, "cm")}, lies bei P und Q Höhe und schräge Seite ab. Welche brauchst du für A, welche für u?`,
        `A(P) = ${u(g, "cm")} · ${u(h, "cm")} = ${u(A1, "cm²")}, A(Q) = ${u(g, "cm")} · ${u(h2, "cm")} = ${u(A2, "cm²")}; u(P) = ${u(U1, "cm")}, u(Q) = ${u(U2v, "cm")}`,
        [W("Flächeninhalt", sameH ? "Gleiche Grundseite, gleiche Höhe." : "Gleiche Grundseite, verschiedene Höhen.", [`P: ${u(g, "cm")} · ${u(h, "cm")} = ${u(A1, "cm²")}`, `Q: ${u(g, "cm")} · ${u(h2, "cm")} = ${u(A2, "cm²")}`]), W("Umfang", "Die schrägen Seiten sind verschieden lang.", [`P: 2 · (${u(g, "cm")} + ${u(b1, "cm")}) = ${u(U1, "cm")}`, `Q: 2 · (${u(g, "cm")} + ${u(b2, "cm")}) = ${u(U2v, "cm")}`])])],
    };
  }
  // Stufe 3: Behauptung widerlegen
  const name = pick(rng, NAMES);
  const h = pick(rng, hs.filter((x) => PY[x].length > 1));
  const [d, b] = pick(rng, PY[h].filter(([x]) => x > 0));
  const g = randInt(rng, 4, 12);
  const s = scaleFor(Math.max(g + d, h * 1.3), 7);
  const claimKind = pick(rng, ["area", "umfang", "true"] as const);
  if (claimKind === "true") {
    const [d2, b2] = pick(rng, PY[h].filter(([x]) => x !== d));
    return {
      context: "behauptung",
      intro: [text(`${name} behauptet: „Zwei Parallelogramme mit gleicher Grundseite und gleicher Höhe haben den gleichen Flächeninhalt – auch wenn sie verschieden schief sind.“`)],
      steps: [
        st("Stimmt die Behauptung?", [choiceWith(rng, "stimmt", [{ option: "stimmt nicht", message: "Denk an A = g · h: Die Schräge kommt in der Formel nicht vor." }])],
          `${name} behauptet, die Schräge sei egal. Was steht in der Formel A = g · h?`, "Die Behauptung stimmt: A = g · h hängt nur von Grundseite und Höhe ab.",
          [W("Formel", "A = g · h"), W("Folgerung", "Gleiche Grundseite und Höhe → gleicher Flächeninhalt, egal wie schief.")]),
        st("Prüfe an einem Beispiel: Berechne beide Flächeninhalte.",
          [fit([...paraFigSide(g, h, d, b, s, 0, "P"), ...paraFigSide(g, h, d2, b2, s, (g + d) * s + 2, "Q")]),
            tbl([[""], ["A"]], [[["P"], [nu(g * h, "cm²", paraMistakes(g, h, b))]], [["Q"], [nu(g * h, "cm²", paraMistakes(g, h, b2))]]])],
          `Welche Höhe gehört zur Grundseite ${u(g, "cm")} bei P, welche bei Q?`, `A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")} bei beiden.`,
          [W("P", "", [`A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`]), W("Q", "", [`A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`])]),
      ],
    };
  }
  const areaClaim = claimKind === "area";
  const claim = areaClaim ? "„Zwei Parallelogramme mit gleichem Flächeninhalt haben auch den gleichen Umfang.“" : "„Zwei Parallelogramme mit gleichem Umfang haben auch den gleichen Flächeninhalt.“";
  if (areaClaim) {
    return {
      context: "behauptung",
      intro: [text(`${name} behauptet: ${claim}`)],
      steps: [
        st("Stimmt die Behauptung?", [choiceWith(rng, "stimmt nicht", [{ option: "stimmt", message: "Prüfe es an einem Beispiel: Rechteck und schiefes Parallelogramm mit gleicher Grundseite und Höhe." }])],
          `Nimm ein Rechteck und ein schiefes Parallelogramm mit gleicher Grundseite und Höhe. Vergleiche ihre schrägen Seiten.`, "Die Behauptung stimmt nicht – das Gegenbeispiel unten zeigt es.",
          [W("Idee", "Gleiche Grundseite und Höhe → gleicher Flächeninhalt."), W("Aber", "Die schrägen Seiten sind länger als die Höhe – der Umfang wächst.")]),
        st("Prüfe das Gegenbeispiel: Berechne A und u.",
          [fit([...paraFigSide(g, h, 0, h, s, 0, "R"), ...paraFigSide(g, h, d, b, s, g * s + 2, "P")]),
            tbl([[""], ["A"], ["u"]], [
              [["R"], [nu(g * h, "cm²")], [nu(2 * (g + h), "cm")]],
              [["P"], [nu(g * h, "cm²", paraMistakes(g, h, b))], [nu(2 * (g + b), "cm", [mk(2 * (g + h), "Die Höhe ist keine Seite.")])]],
            ])],
          `Beide haben die Grundseite ${u(g, "cm")} und dieselbe Höhe. Warum ist der Umfang trotzdem verschieden?`, `A = ${u(g * h, "cm²")} bei beiden, aber u = ${u(2 * (g + h), "cm")} und ${u(2 * (g + b), "cm")}.`,
          [W("Flächeninhalt", "Bei beiden g · h.", [`A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`]), W("Umfang", "Verschieden.", [`R: u = 2 · (${u(g, "cm")} + ${u(h, "cm")}) = ${u(2 * (g + h), "cm")}`, `P: u = 2 · (${u(g, "cm")} + ${u(b, "cm")}) = ${u(2 * (g + b), "cm")}`])]),
      ],
    };
  }
  // gleicher Umfang, verschiedener Flächeninhalt: Rechteck g × b gegen Parallelogramm g, b mit Höhe h
  return {
    context: "behauptung",
    intro: [text(`${name} behauptet: ${claim}`)],
    steps: [
      st("Stimmt die Behauptung?", [choiceWith(rng, "stimmt nicht", [{ option: "stimmt", message: "Prüfe es: Drückt man ein Rechteck schief, bleiben die Seiten gleich, die Höhe wird kleiner." }])],
        `${name} behauptet gleichen Flächeninhalt bei gleichem Umfang. Drück ein Rechteck schief: Was bleibt, was ändert sich?`, "Die Behauptung stimmt nicht – das Gegenbeispiel unten zeigt es.",
        [W("Idee", "Schief drücken: Seiten bleiben, der Umfang auch."), W("Aber", "Die Höhe wird kleiner – der Flächeninhalt auch.")]),
      st("Prüfe das Gegenbeispiel: Berechne u und A.",
        [fit([...paraFigSide(g, b, 0, b, s, 0, "R"), ...paraFigSide(g, h, d, b, s, g * s + 2, "P")]),
          tbl([[""], ["u"], ["A"]], [
            [["R"], [nu(2 * (g + b), "cm")], [nu(g * b, "cm²")]],
            [["P"], [nu(2 * (g + b), "cm", [mk(2 * (g + h), "Die Höhe ist keine Seite.")])], [nu(g * h, "cm²", paraMistakes(g, h, b))]],
          ])],
        `Beide haben denselben Umfang. Warum ist die Höhe bei P kleiner als die Breite ${u(b, "cm")}?`, `u = ${u(2 * (g + b), "cm")} bei beiden, aber A = ${u(g * b, "cm²")} und ${u(g * h, "cm²")}.`,
        [W("Umfang", "Beide haben die Seiten " + g + " cm und " + b + " cm.", [`u = 2 · (${u(g, "cm")} + ${u(b, "cm")}) = ${u(2 * (g + b), "cm")}`]), W("Flächeninhalt", "Verschiedene Höhen.", [`R: A = ${u(g, "cm")} · ${u(b, "cm")} = ${u(g * b, "cm²")}`, `P: A = ${u(g, "cm")} · ${u(h, "cm")} = ${u(g * h, "cm²")}`])]),
    ],
  };
}

// parafl-sachaufgabe ---------------------------------------------------------------------------

const PARA_CONTEXTS = [
  { ctx: "parkbucht", t: (g: string, h: string) => `Eine schräge Parkbucht ist entlang der Bordsteinkante ${g} lang. Ihre Tiefe (senkrecht zur Straße) beträgt ${h}.`, q: "Wie groß ist die Parkbucht?", g: [4, 7], h: [2, 3] },
  { ctx: "fassade", t: (g: string, h: string) => `Eine schräge Glasscheibe an einer Fassade ist unten ${g} breit und ${h} hoch (senkrecht gemessen).`, q: "Wie groß ist die Scheibe?", g: [1, 3], h: [2, 4] },
  { ctx: "beet", t: (g: string, h: string) => `Ein Beet hat die Form eines Parallelogramms mit g = ${g} und h = ${h}.`, q: "Wie groß ist das Beet?", g: [3, 8], h: [2, 5] },
  { ctx: "fahrrad", t: (g: string, h: string) => `Ein schräger Fahrradstellplatz ist ${g} lang und senkrecht gemessen ${h} breit.`, q: "Wie groß ist der Stellplatz?", g: [5, 12], h: [2, 4] },
  { ctx: "rampe", t: (g: string, h: string) => `Die Seitenwand einer Treppe ist ein Parallelogramm: unten ${g} lang, senkrecht gemessen ${h} hoch.`, q: "Wie groß ist die Seitenwand?", g: [3, 5], h: [1, 2] },
  { ctx: "flagge", t: (g: string, h: string) => `Ein Streifen einer Fahne ist ein Parallelogramm mit der Grundseite ${g} und der Höhe ${h}.`, q: "Wie viel Stoff braucht der Streifen?", g: [1, 3], h: [1, 2] },
  { ctx: "platte", t: (g: string, h: string) => `Eine Holzplatte für ein Vogelhaus ist ein Parallelogramm: ${g} lang, ${h} hoch.`, q: "Wie groß ist die Platte?", g: [20, 40], h: [10, 25] },
];

function paraSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, PARA_CONTEXTS);
    const unit = c.ctx === "platte" ? "cm" : "m";
    const g = pick(rng, [randInt(rng, c.g[0], c.g[1]), clean(randInt(rng, c.g[0], c.g[1] - 1) + 0.5)]), h = pick(rng, [randInt(rng, c.h[0], c.h[1]), clean(randInt(rng, c.h[0], c.h[1]) + 0.5)]);
    const A = clean(g * h);
    return {
      context: c.ctx,
      steps: [st(`${c.t(u(g, unit), u(h, unit))} ${c.q}`, [paraFig(g, h, pick(rng, [0.5, 0.8, -0.6]) * h, { g: u(g, unit), h: u(h, unit) }), text("A = ", nu(A, unit + "²", paraMistakes(g, h)))],
        `Die Grundseite ist ${u(g, unit)}, die Höhe ${u(h, unit)}. Was rechnest du mit den beiden?`, `A = ${u(g, unit)} · ${u(h, unit)} = ${u(A, unit + "²")}`, paraWorked(u(g, unit), u(h, unit), u(A, unit + "²")))],
    };
  }
  if (level === 2) {
    const kind = pick(rng, [
      { ctx: "pflaster", what: "Eine Terrasse in Form eines Parallelogramms", item: "Pflastersteine", per: [36, 40, 50, 25] },
      { ctx: "fliesen", what: "Eine Fläche im Schwimmbad (Parallelogramm)", item: "Fliesen", per: [16, 25, 36] },
      { ctx: "rasen", what: "Ein Rasenstück in Form eines Parallelogramms", item: "Rollrasen-Rollen (je 0,5 m²)", per: [2] },
      { ctx: "platten", what: "Ein Weg in Form eines Parallelogramms", item: "Gehwegplatten", per: [4, 9, 16] },
      { ctx: "blumen", what: "Ein schräges Blumenbeet (Parallelogramm)", item: "Blumenzwiebeln", per: [20, 25, 40] },
      { ctx: "klinker", what: "Eine schräge Hauswand (Parallelogramm)", item: "Klinkersteine", per: [48, 50, 60] },
    ]);
    const per = pick(rng, kind.per);
    const g = randInt(rng, 3, 9), h = pick(rng, [2, 2.5, 3, 3.5, 4, 1.5]);
    const A = clean(g * h);
    const n = clean(A * per);
    if (!Number.isInteger(n)) return paraSach(level, rng);
    return {
      context: kind.ctx,
      steps: [st(`${kind.what} hat die Grundseite ${u(g, "m")} und die Höhe ${u(h, "m")}. Für 1 m² braucht man ${per} ${kind.item}. Wie viele sind es insgesamt?`,
        [paraFig(g, h, pick(rng, [1, 1.5, -1]), { g: u(g, "m"), h: u(h, "m") }), text("A = ", nu(A, "m²", paraMistakes(g, h)), "      Anzahl: ", nu(n, kind.item, [mk(clean(A / per), `Für jeden Quadratmeter braucht man ${per} Stück – multipliziere.`), mk(clean((A / 2) * per), "Beim Parallelogramm wird nicht halbiert.")]))],
        `Die Grundseite ist ${u(g, "m")}, die Höhe ${u(h, "m")}. Wie kommst du von der Fläche auf die Anzahl?`, `A = ${u(g, "m")} · ${u(h, "m")} = ${u(A, "m²")}; ${u(A, "m²")} · ${per} Stück/m² = ${fmt(n)} Stück`,
        [W("Fläche", "A = g · h", [`A = ${u(g, "m")} · ${u(h, "m")} = ${u(A, "m²")}`]), W("Anzahl", `Je m² ${per} Stück.`, [`${u(A, "m²")} · ${per} Stück/m² = ${fmt(n)} Stück`])])],
    };
  }
  // Stufe 3: Kreuzung zweier Straßen
  const w1 = randInt(rng, 5, 12), gx = randInt(rng, 6, 16);
  const off = randInt(rng, 2, 7) * (chance50(rng) ? 1 : -1);
  const w2 = clean(Math.round((gx * w1) / Math.hypot(off, w1) * 10) / 10);
  const A = gx * w1;
  const s = 10 / (gx + Math.abs(off) + 6);
  const L = Math.min(0, off) - 3, R = Math.max(gx, gx + off) + 3;
  const pts = { a: [0, 0] as Pt, b: [gx, 0] as Pt, c: [gx + off, -w1] as Pt, d: [off, -w1] as Pt };
  const S = (p: Pt): Pt => rp([p[0] * s, p[1] * s]);
  const hyp = Math.hypot(off, w1);
  const dir: Pt = [off / hyp, -w1 / hyp];
  const ext = Math.max(3, Math.max(1.2, 1.2 - gx * dir[0]) + Math.abs(gx * dir[0]) + 1.5);
  // Breite der geraden Straße: senkrecht am linken Rand; Breite der schrägen Straße: senkrecht zu ihr, oberhalb der Kreuzung
  const xv = L + 0.8;
  // beide Enden oberhalb der geraden Straße: erst den Punkt auf der rechten Linie, dann das Lot auf die linke
  const tOut = Math.max(1.2, 1.2 - gx * dir[0]);
  const F1: Pt = [pts.c[0] + dir[0] * tOut, pts.c[1] + dir[1] * tOut];
  const P1 = foot(F1, pts.d, [pts.d[0] + dir[0], pts.d[1] + dir[1]]).at;
  const items: FigureItem[] = [
    { k: "segment", from: S([L, 0]), to: S([R, 0]) }, { k: "segment", from: S([L, -w1]), to: S([R, -w1]) },
    { k: "segment", from: S([pts.a[0] - dir[0] * ext, pts.a[1] - dir[1] * ext]), to: S([pts.d[0] + dir[0] * ext, pts.d[1] + dir[1] * ext]) },
    { k: "segment", from: S([pts.b[0] - dir[0] * ext, pts.b[1] - dir[1] * ext]), to: S([pts.c[0] + dir[0] * ext, pts.c[1] + dir[1] * ext]) },
    { k: "polygon", points: [pts.a, pts.b, pts.c, pts.d].map(S), fill: true },
    { k: "segment", from: S([xv, 0]), to: S([xv, -w1]), color: "accent" }, { k: "right-angle", at: S([xv, 0]), a: S([xv, -w1]), b: S([xv + 1, 0]) },
    { k: "segment", from: S(P1), to: S(F1), color: "accent" }, { k: "right-angle", at: S(P1), a: S(F1), b: S([P1[0] + dir[0], P1[1] + dir[1]]) },
  ];
  items.push(...placeLabels([
    { text: u(gx, "m"), cands: sideCands(S(pts.a), S(pts.b), S(pts.d), u(gx, "m"), 0.5) },
    { text: u(w1, "m"), cands: sideCands(S([xv, 0]), S([xv, -w1]), S([xv + 3, -w1 / 2]), u(w1, "m"), 0.5) },
    { text: u(w2, "m"), cands: sideCands(S(P1), S(F1), S(pts.a), u(w2, "m"), 0.5) },
  ], items));
  return {
    context: "kreuzung",
    intro: [text("Zwei Straßen kreuzen sich schräg. Die Kreuzungsfläche (grün) bekommt neuen Asphalt.")],
    steps: [st("Berechne die Kreuzungsfläche.",
      [fit(items), text("A = ", nu(A, "m²", [mk(clean(gx * w2), `Die ${fmt(w2)} m sind die Breite der schrägen Straße – sie stehen nicht senkrecht auf der Seite mit ${gx} m.`), mk(clean((A) / 2), "Beim Parallelogramm wird nicht halbiert."), mk(clean(w1 * w2), "Nimm eine Seite der Kreuzungsfläche und die Höhe, die senkrecht darauf steht.")]))],
      `Die Seite mit ${u(gx, "m")} ist bekannt. Welche der beiden Straßenbreiten steht senkrecht darauf?`,
      `Grundseite ${gx} m, zugehörige Höhe = Breite der geraden Straße ${w1} m: A = ${u(gx, "m")} · ${u(w1, "m")} = ${u(A, "m²")}`,
      [W("Figur", "Die Kreuzungsfläche ist ein Parallelogramm."), W("Passendes Paar", `Auf der Seite mit ${gx} m steht die Breite ${w1} m senkrecht.`, [`A = ${u(gx, "m")} · ${u(w1, "m")} = ${u(A, "m²")}`])])],
  };
}

// ===========================================================================
// 2.3 Flächeninhalt eines Trapezes

const trapMistakes = (a: number, c: number, h: number, leg?: number): Mistake[] => [
  mk(clean((a + c) * h), "Du hast vergessen, durch 2 zu teilen."),
  mk(clean((a * c * h) / 2), "a und c werden addiert, nicht multipliziert."),
  mk(clean(a * h), "Du hast nur a genommen. Rechne mit a + c."),
  mk(clean(a + (c * h) / 2), "Setze Klammern: erst a + c, dann mal h."),
  ...(leg !== undefined ? [mk(clean(((a + c) * leg) / 2), "Du hast mit einer schrägen Seite statt mit der Höhe gerechnet.")] : []),
];

const trapWorked = (a: string, c: string, h: string, sum: string, A: string) => [
  W("Formel", "Zwei gleiche Trapeze ergeben ein Parallelogramm mit der Grundseite a + c. Das Trapez ist die Hälfte.", ["A = (a + c) · h : 2"]),
  W("Einsetzen", "Erst die parallelen Seiten addieren, dann mal h und durch 2.", [`A = (${a} + ${c}) · ${h} : 2 = ${sum} · ${h} : 2 = ${A}`]),
];

/** Trapez ABCD mit a = AB unten, c = DC oben, D um off eingerückt */
function trapPts(a: number, c: number, off: number, h: number, s: number): Pt[] {
  return [[0, 0], [a * s, 0], [(off + c) * s, -h * s], [off * s, -h * s]].map((p) => rp(p as Pt));
}

function trapFig(a: number, c: number, off: number, h: number, labels: { a?: string; c?: string; h?: string; b?: string; d?: string }, opts: { rot?: number; names?: boolean } = {}): Fig {
  const s = scaleFor(Math.max(a, off + c, h * 1.4) + Math.max(0, -off));
  const P = trapPts(a, c, off, h, s);
  let items: FigureItem[] = [{ k: "polygon", points: P, sideLabels: [labels.a ?? null, labels.b ?? null, labels.c ?? null, labels.d ?? null] }, ...paraHeight(P, labels.h)];
  if (opts.names) items.push(...vertexNames(P, ["A", "B", "C", "D"]));
  if (opts.rot) items = items.map((it) => rotItem(it, opts.rot!));
  return fit(items);
}

// trapezfl-erkennen ------------------------------------------------------------------------------

function trapErkennen(level: Level, rng: Rng): Draft {
  const LET = ["a", "b", "c", "d"];
  if (level === 3 && chance50(rng)) {
    // Parallelogramm als besonderes Trapez
    const g = randInt(rng, 6, 9), h = randInt(rng, 3, 5), off = pick(rng, [2, 3, -2]);
    const P = paraPts(g, h, off, 1);
    const items: FigureItem[] = [{ k: "polygon", points: P, sideLabels: LET }, ...vertexNames(P, ["A", "B", "C", "D"])];
    return {
      context: "parallelogramm",
      steps: [st("Ein Trapez hat (mindestens) ein Paar paralleler Seiten. Welche Seitenpaare dieses Parallelogramms sind parallel?",
        [fit(items), multiWith(rng, [
          { option: "a und c", correct: true, message: undefined }, { option: "b und d", correct: true, message: undefined },
          { option: "a und b", correct: false, message: "a und b treffen sich in einer Ecke – sie sind nicht parallel." },
          { option: "c und d", correct: false, message: "c und d treffen sich in einer Ecke – sie sind nicht parallel." },
        ])],
        "Welche gegenüberliegenden Seiten des Parallelogramms laufen parallel? Wie viele Paare sind es?",
        "a ∥ c und b ∥ d. Ein Parallelogramm ist also ein besonderes Trapez: Du kannst a und c oder b und d als parallele Seiten nehmen.",
        [W("Parallele Seiten", "Gegenüberliegende Seiten im Parallelogramm.", ["a ∥ c", "b ∥ d"]), W("Folgerung", "Die Trapezformel gilt auch hier – mit a = c ergibt sich A = a · h.")]),
        // zweiter Schritt wie beim rechtwinkligen Trapez: die Schrittzahl verrät die Figur nicht
        st("Ist dieses Parallelogramm auch ein Trapez?", [choiceWith(rng, "Ja – auch zwei Paare paralleler Seiten sind erlaubt.", [
          { option: "Nein – ein Trapez hat genau ein Paar paralleler Seiten.", message: "Für ein Trapez genügt mindestens ein Paar paralleler Seiten – zwei Paare sind auch erlaubt." },
          { option: "Nein – beim Trapez sind die parallelen Seiten verschieden lang.", message: "Das ist nicht verlangt. Entscheidend ist nur: mindestens ein Paar paralleler Seiten." },
        ])],
          "Wie viele Paare paralleler Seiten verlangt die Trapez-Beschreibung mindestens?", "Ja. Ein Trapez braucht mindestens ein Paar paralleler Seiten – das Parallelogramm hat sogar zwei.",
          [W("Bedingung", "Trapez: mindestens ein Paar paralleler Seiten."), W("Ergebnis", "Das Parallelogramm erfüllt sie – es ist ein besonderes Trapez.")]),
      ],
    };
  }
  // Trapez (bei Stufe 3 rechtwinklig)
  const right = level === 3;
  const [a, c, h] = [randInt(rng, 7, 11), randInt(rng, 3, 6), randInt(rng, 3, 5)];
  const off = right ? (chance50(rng) ? 0 : a - c) : randInt(rng, 1, a - c - 1);
  let Q: Pt[] = trapPts(a, c, off, h, 1);
  const start = randInt(rng, 0, 3);
  const rot = level === 2 ? pick(rng, [30, 60, 90, 120, 150, 210, 240, 300, 330]) : 0;
  if (rot) Q = turn(Q, rot);
  // Namen ab Ecke start: A = Q[start] …
  const P = [0, 1, 2, 3].map((i) => Q[(start + i) % 4]);
  const items: FigureItem[] = [{ k: "polygon", points: P, sideLabels: LET }, ...vertexNames(P, ["A", "B", "C", "D"])];
  // parallele Seiten: Q0Q1 ∥ Q2Q3 → in P-Namen
  const par = start % 2 === 0 ? ["a", "c"] : ["b", "d"];
  const nonPar = start % 2 === 0 ? ["b", "d"] : ["a", "c"];
  if (right) {
    // Welche Seite ist zugleich Höhe?
    const legIdx = off === 0 ? 3 : 1; // Q3Q0 bzw. Q1Q2 steht senkrecht
    const nameOf = (qi: number) => LET[(qi - start + 4) % 4];
    const legName = nameOf(legIdx);
    const otherLeg = nameOf(legIdx === 3 ? 1 : 3);
    const rightAt = off === 0 ? [Q[0], Q[3]] : [Q[1], Q[2]];
    items.push({ k: "right-angle", at: rightAt[0], a: rightAt[1], b: off === 0 ? Q[1] : Q[0] });
    return {
      context: "rechtwinklig",
      steps: [
        st("Welche Seiten sind parallel?", [fit(items), choiceWith(rng, `${par[0]} und ${par[1]}`, [{ option: `${nonPar[0]} und ${nonPar[1]}`, message: "Diese Seiten laufen aufeinander zu." }, { option: [par[0], nonPar[0]].sort().join(" und "), message: "Diese Seiten treffen sich in einer Ecke." }])],
          "Welche beiden Seiten haben überall denselben Abstand?", `${par[0]} ∥ ${par[1]}`,
          [W("Abstand", "Parallele Seiten laufen nicht aufeinander zu."), W("Ergebnis", `${par[0]} ∥ ${par[1]}`)]),
        st("Welche Seite ist zugleich die Höhe des Trapezes?", [choiceWith(rng, legName, [{ option: otherLeg, message: `${otherLeg} ist schräg – sie steht nicht senkrecht auf den parallelen Seiten.` }, { option: par[0], message: `${par[0]} ist eine der parallelen Seiten.` }, { option: par[1], message: `${par[1]} ist eine der parallelen Seiten.` }])],
          `Welche Seite bildet mit ${par[0]} und ${par[1]} einen rechten Winkel?`, `${legName} steht senkrecht auf ${par[0]} und ${par[1]} – sie ist die Höhe.`,
          [W("Rechter Winkel", `Der rechte Winkel liegt an der Seite ${legName}.`), W("Höhe", `${legName} verbindet die parallelen Seiten senkrecht: h = ${legName}.`)]),
      ],
    };
  }
  // Höhe unter Kandidaten wählen
  const top = [Q[3], Q[2]], bot = [Q[0], Q[1]];
  const fx = foot(Q[3], bot[0], bot[1]);
  const trueH = fx.t >= 0 && fx.t <= 1 ? { from: Q[3], to: fx.at } : { from: Q[2], to: foot(Q[2], bot[0], bot[1]).at };
  const tQ = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const slant = [[0.6, 0.9], [0.3, 0.05], [0.5, 0.95], [0.5, 0.1], [0.8, 0.4]].map(([t1, t2]) => ({ from: tQ(top[0], top[1], t1), to: tQ(bot[0], bot[1], t2) }))
    .find((cd) => dist(foot(cd.from, bot[0], bot[1]).at, cd.to) > 1.3) ?? { from: tQ(top[0], top[1], 0.5), to: bot[1] };
  const cands = [
    { ...trueH, correct: true, message: "" },
    { ...slant, correct: false, message: "Diese Linie verbindet die parallelen Seiten, steht aber nicht senkrecht auf ihnen." },
    { from: Q[0], to: Q[2], correct: false, message: "Das ist eine Diagonale. Die Höhe steht senkrecht auf den parallelen Seiten." },
  ];
  const labels = shuffle(rng, ["1", "2", "3"]);
  const c0 = centroid(Q);
  cands.forEach((cd, i) => {
    items.push({ k: "segment", from: rp(cd.from), to: rp(cd.to), dashed: true, color: "accent" });
    const m = mid(cd.from, cd.to);
    const v = subP(m, c0), l = Math.hypot(v[0], v[1]) || 1;
    const nrm: Pt = [-(cd.to[1] - cd.from[1]), cd.to[0] - cd.from[0]];
    const nl = Math.hypot(nrm[0], nrm[1]) || 1;
    const sgn = (nrm[0] * v[0] + nrm[1] * v[1]) >= 0 ? 1 : -1;
    void l;
    items.push({ k: "text", at: rp([m[0] + (sgn * nrm[0] / nl) * 0.55, m[1] + (sgn * nrm[1] / nl) * 0.55]), text: labels[i] });
  });
  const order = [0, 1, 2].sort((x, y) => Number(labels[x]) - Number(labels[y]));
  return {
    steps: [
      st("Welche Seiten sind parallel?", [fit(items), choiceWith(rng, `${par[0]} und ${par[1]}`, [{ option: `${nonPar[0]} und ${nonPar[1]}`, message: "Diese Seiten laufen aufeinander zu." }, { option: [par[0], nonPar[0]].sort().join(" und "), message: "Diese Seiten treffen sich in einer Ecke." }])],
        "Parallele Seiten haben überall denselben Abstand.", `${par[0]} ∥ ${par[1]}`,
        [W("Abstand", "Parallele Seiten laufen nicht aufeinander zu."), W("Ergebnis", `${par[0]} ∥ ${par[1]}`)]),
      st("Welche gestrichelte Linie ist die Höhe des Trapezes?",
        [{ t: "choice", options: order.map((i) => `Linie ${labels[i]}`), answer: [order.indexOf(0)], mistakes: order.flatMap((ci, oi) => (cands[ci].correct ? [] : [{ option: oi, message: cands[ci].message }])) }],
        `Welche der gestrichelten Linien trifft ${par[0]} und ${par[1]} im rechten Winkel?`, `Linie ${labels[0]} steht senkrecht auf ${par[0]} und ${par[1]}.`,
        [W("Senkrecht", "Die Höhe ist der Abstand der parallelen Seiten."), W("Ergebnis", `Linie ${labels[0]}.`)]),
    ],
  };
}

// trapezfl-berechnen ------------------------------------------------------------------------------

function trapBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 6, 14), c = randInt(rng, 2, a - 2), h = intNot(rng, 2, 8, [a, c]);
    if (((a + c) * h) % 2) return trapBerechnen(level, rng);
    const off = randInt(rng, 0, a - c);
    const leg = clean(Math.round(Math.hypot(off, h) * 10) / 10);
    const unit = pick(rng, ["cm", "m", "dm"]);
    const A = ((a + c) * h) / 2;
    return {
      steps: [
        st("Addiere die parallelen Seiten.", [trapFig(a, c, off, h, { a: `a = ${u(a, unit)}`, c: `c = ${u(c, unit)}`, h: `h = ${u(h, unit)}`, d: off ? u(leg, unit) : undefined }), text("a + c = ", nu(a + c, unit, [mk(a * c, "Addiere a und c."), mk(a - c, "Addiere a und c.")]))],
          `Welche der beschrifteten Seiten sind parallel? Woran erkennst du das bei a = ${u(a, unit)} und c = ${u(c, unit)}?`, `a + c = ${u(a, unit)} + ${u(c, unit)} = ${u(a + c, unit)}`, [W("Parallele Seiten", "a unten, c oben.", [`a + c = ${u(a, unit)} + ${u(c, unit)} = ${u(a + c, unit)}`]), W("Weiter", "Diese Summe ist die Grundseite des verdoppelten Parallelogramms.")]),
        { ...st("Berechne den Flächeninhalt.", [text(`A = (a + c) · h : 2 = ${a + c} · ${h} : 2 = `, nu(A, unit + "²", trapMistakes(a, c, h, off ? leg : undefined)))],
          `In der Rechnung steht ${a + c} · ${h} : 2. Welcher Schritt kommt vor dem Teilen?`, `A = ${u(a + c, unit)} · ${u(h, unit)} : 2 = ${u((a + c) * h, unit + "²")} : 2 = ${u(A, unit + "²")}`, trapWorked(u(a, unit), u(c, unit), u(h, unit), u(a + c, unit), u(A, unit + "²"))), hintRetry: `Multipliziere zuerst ${a + c} mit ${h}: ${a + c} · ${h} = ${(a + c) * h}. Was machst du mit diesem Ergebnis noch?` },
      ],
    };
  }
  if (level === 2) {
    const a = dec(rng, 5, 12), c = dec(rng, 2, a - 1.5), h = pick(rng, [dec(rng, 2, 7), randInt(rng, 2, 8)]);
    const off = clean(Math.round(rng() * (a - c) * 10) / 10);
    const unit = pick(rng, ["cm", "m", "dm"]);
    const A = clean(((a + c) * h) / 2);
    if (!Number.isInteger(clean(A * 100))) return trapBerechnen(level, rng);
    return {
      steps: [{ ...st("Berechne den Flächeninhalt des Trapezes.", [trapFig(a, c, off, h, { a: `a = ${u(a, unit)}`, c: `c = ${u(c, unit)}`, h: `h = ${u(h, unit)}` }, { rot: pick(rng, [0, 0, 180, 90, -90]) }), text("A = ", nu(A, unit + "²", trapMistakes(a, c, h)))],
        `Welche beiden Seiten sind parallel? Rechne mit ihrer Summe und der Höhe ${u(h, unit)}.`, `A = (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(A, unit + "²")}`, trapWorked(u(a, unit), u(c, unit), u(h, unit), u(clean(a + c), unit), u(A, unit + "²"))), hintRetry: clean(a + c) === A ? `Halbieren: ${u(h, unit)} : 2 = ${u(clean(h / 2), unit)}. Was rechnest du mit diesem Wert und der Summe der parallelen Seiten?` : `Addiere zuerst a und c: ${u(a, unit)} + ${u(c, unit)} = ${u(clean(a + c), unit)}. Was machst du mit dieser Summe und h = ${u(h, unit)}?` }],
    };
  }
  // Stufe 3: verschiedene Einheiten
  const aM = pick(rng, [1.2, 1.5, 2, 2.4, 1.8, 3]), cCm = pick(rng, [40, 60, 75, 80, 90, 50]), hDm = pick(rng, [4, 5, 6, 8, 12]);
  const aCm = clean(aM * 100), hCm = hDm * 10;
  if (cCm >= aCm) return trapBerechnen(level, rng);
  const Acm = clean(((aCm + cCm) * hCm) / 2);
  const target = pick(rng, ["cm²", "dm²", "m²"]);
  const A = target === "cm²" ? Acm : target === "dm²" ? clean(Acm / 100) : clean(Acm / 10000);
  const f = target === "cm²" ? 1 : target === "dm²" ? 100 : 10000;
  return {
    steps: [{ ...st(`Berechne den Flächeninhalt in ${target}.`, [trapFig(aM, cCm / 100, (aM - cCm / 100) / 2, hDm / 10, { a: `a = ${u(aM, "m")}`, c: `c = ${u(cCm, "cm")}`, h: `h = ${u(hDm, "dm")}` }),
      text("A = ", nu(A, target, [mk(clean(((aM + cCm) * hDm) / 2), "Rechne erst alle Längen in dieselbe Einheit um."), mk(clean(((aCm + cCm) * hCm) / f), "Du hast vergessen, durch 2 zu teilen."), mk(target === "cm²" ? clean(Acm / 100) : clean(A * 10), "Prüfe die Umrechnung der Flächeneinheit (Faktor 100 je Stufe).")]))],
      `a = ${u(aM, "m")}, c = ${u(cCm, "cm")} und h = ${u(hDm, "dm")}. In welche Einheit bringst du alle drei?`,
      `a = ${u(aCm, "cm")}, h = ${u(hCm, "cm")}; A = (${u(aCm, "cm")} + ${u(cCm, "cm")}) · ${u(hCm, "cm")} : 2 = ${u(Acm, "cm²")}${target !== "cm²" ? ` = ${u(A, target)}` : ""}`,
      [W("Einheiten", "Alle Längen in cm.", [`a = ${u(aM, "m")} = ${u(aCm, "cm")}`, `h = ${u(hDm, "dm")} = ${u(hCm, "cm")}`]), W("Rechnen", "Trapezformel.", [`A = (${u(aCm, "cm")} + ${u(cCm, "cm")}) · ${u(hCm, "cm")} : 2 = ${u(Acm, "cm²")}`]), ...(target !== "cm²" ? [W("Umrechnen", target === "dm²" ? "1 dm² = 100 cm²" : "1 m² = 10 000 cm²", [u(A, target)])] : [])]), hintRetry: [A, Acm].some((v) => clean(v) === clean(aCm) || clean(v) === clean(hCm)) ? `Bringe a und h zuerst in cm. Was setzt du dann in die Trapezformel ein?` : `${u(aM, "m")} sind ${u(aCm, "cm")}, ${u(hDm, "dm")} sind ${u(hCm, "cm")}. Was setzt du in die Formel ein?` }],
  };
}

// trapezfl-gitter ----------------------------------------------------------------------------------

function trapGitter(level: Level, rng: Rng): Draft {
  const cap = "1 Kästchenlänge = 1 Längeneinheit (LE), 1 Kästchen = 1 Flächeneinheit (FE)";
  const a = randInt(rng, 5, 10), h = randInt(rng, 2, 6);
  let c: number, off: number;
  if (level === 2) { c = a - 2 * randInt(rng, 1, Math.floor((a - 1) / 2)); off = (a - c) / 2; }
  else { c = randInt(rng, 2, a - 1); off = randInt(rng, -1, a - c + 1); }
  let P: Pt[] = [[0, h], [a, h], [off + c, 0], [off, 0]];
  if (level === 3) P = P.map(([x, y]) => [y, x] as Pt);
  if (chance50(rng)) P = P.map(([x, y]) => (level === 3 ? [-x, y] : [x, -y]) as Pt);
  const A = clean(((a + c) * h) / 2);
  const leg = Math.hypot(off, h);
  return {
    steps: [st(level === 3 ? "Die parallelen Seiten stehen senkrecht. Zähle a, c und h und berechne den Flächeninhalt." : "Zähle a, c und h und berechne den Flächeninhalt.",
      [gridOf([{ points: P }], { caption: cap }),
        text("a = ", nu(a, "LE", [mk(c, "Das ist die kürzere der parallelen Seiten (c).")]), "    c = ", nu(c, "LE", [mk(a, "Das ist die längere parallele Seite (a).")]), "    h = ", nu(h, "LE", Number.isInteger(leg) ? [mk(leg, "Das ist die schräge Seite. h ist der Abstand der parallelen Seiten.")] : [])),
        text("A = ", nu(A, "FE", trapMistakes(a, c, h), { decimal: true }))],
      level === 3 ? "Welche beiden Seiten liegen auf senkrechten Gitterlinien? Zähle waagerecht von einer zur anderen." : "Welche beiden Seiten liegen auf Gitterlinien? Zähle ihren senkrechten Abstand.",
      `a = ${u(a, "LE")}, c = ${u(c, "LE")}, h = ${u(h, "LE")}; A = (${u(a, "LE")} + ${u(c, "LE")}) · ${u(h, "LE")} : 2 = ${u(A, "FE")}`,
      [W("Auszählen", "Parallele Seiten und ihren Abstand zählen.", [`a = ${u(a, "LE")}, c = ${u(c, "LE")}, h = ${u(h, "LE")}`]), W("Rechnen", "Trapezformel.", [`A = (${u(a, "LE")} + ${u(c, "LE")}) · ${u(h, "LE")} : 2 = ${u(A, "FE")}`])])],
  };
}

// trapezfl-rueckwaerts -------------------------------------------------------------------------------

function trapRueckwaerts(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const U2 = unit + "²";
  if (level === 1) {
    const a = randInt(rng, 5, 14), c = randInt(rng, 2, a - 1), h = randInt(rng, 2, 10);
    const A = ((a + c) * h) / 2;
    return {
      steps: [
        st(`Ein Trapez hat den Flächeninhalt ${u(A, U2)} und die parallelen Seiten a = ${u(a, unit)} und c = ${u(c, unit)}. Rechne zuerst a + c aus.`,
          [text("a + c = ", nu(a + c, unit, [mk(a * c, "Addiere a und c.")]))], `Setze a = ${u(a, unit)} und c = ${u(c, unit)} in die Formel ein. Wie bildest du daraus die Summe?`, `a + c = ${u(a + c, unit)}`,
          [W("Summe", "a + c", [`a + c = ${u(a, unit)} + ${u(c, unit)} = ${u(a + c, unit)}`]), W("Weiter", "Dann A = (a + c) · h : 2 nach h umstellen.")]),
        { ...st("Berechne die Höhe h.", [text("h = ", nu(h, unit, [mk(clean(A / (a + c)), "Verdopple A zuerst: (a + c) · h = 2 · A."), mk(clean((2 * A) / a), "Teile durch a + c, nicht nur durch a.")]))],
          "Der Flächeninhalt und die Summe a + c aus Schritt 1 sind bekannt. Wie kommst du damit auf h?", `h = 2 · ${u(A, U2)} : ${u(a + c, unit)} = ${u(2 * A, U2)} : ${u(a + c, unit)} = ${u(h, unit)}`,
          [W("Verdoppeln", "(a + c) · h = 2 · A", [`(a + c) · h = 2 · ${u(A, U2)} = ${u(2 * A, U2)}`]), W("Teilen", "durch a + c", [`h = ${u(2 * A, U2)} : ${u(a + c, unit)} = ${u(h, unit)}`])]), hintRetry: clean(h) === clean(2 * A) ? `Verdopple A. Durch welche Länge teilst du diesen Wert?` : `(a + c) · h = ${u(clean(2 * A), U2)}. Durch welche Länge teilst du diesen Wert?` },
      ],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 5, 14), c = randInt(rng, 2, a - 1), h = pick(rng, [2, 3, 4, 5, 6, 8]);
    const A = clean(((a + c) * h) / 2);
    return {
      steps: [{ ...st(`Ein Trapez hat den Flächeninhalt ${u(A, U2)}, die Höhe h = ${u(h, unit)} und a = ${u(a, unit)}. Berechne c.`,
        [text("a + c = ", nu(a + c, unit, [mk(clean(A / h), "Verdopple A zuerst: (a + c) · h = 2 · A.")]), "      c = ", nu(c, unit, [mk(a + c, "Das ist a + c. Ziehe a noch ab."), mk(clean(A / h - a), "Verdopple A zuerst.")]))],
        `A = ${u(A, U2)}, h = ${u(h, unit)} und a = ${u(a, unit)} sind bekannt. Was berechnest du zuerst?`, `a + c = 2 · ${u(A, U2)} : ${u(h, unit)} = ${u(a + c, unit)}; c = ${u(a + c, unit)} − ${u(a, unit)} = ${u(c, unit)}`,
        [W("Summe", "a + c = 2 · A : h", [`a + c = 2 · ${u(A, U2)} : ${u(h, unit)} = ${u(2 * A, U2)} : ${u(h, unit)} = ${u(a + c, unit)}`]), W("Abziehen", "c = (a + c) − a", [`c = ${u(a + c, unit)} − ${u(a, unit)} = ${u(c, unit)}`])]), hintRetry: [a + c, c].some((v) => clean(v) === clean(2 * A)) ? `Verdopple A. Was ergibt dieser Wert geteilt durch ${u(h, unit)}?` : `Verdopple A: ${u(clean(2 * A), U2)}. Was ergibt dieser Wert geteilt durch ${u(h, unit)}?` }],
    };
  }
  const h = pick(rng, [2, 3, 4, 5, 6]), S = randInt(rng, 8, 16);
  const A = clean((S * h) / 2);
  const pairs = new Set<string>();
  const good: [number, number][] = [];
  while (good.length < 2) { const a = randInt(rng, Math.ceil(S / 2) + 1, S - 1); const k = `${a},${S - a}`; if (!pairs.has(k)) { pairs.add(k); good.push([a, S - a]); } }
  const bad: [number, number, string][] = [];
  const tries = shuffle(rng, [[S, 1, "sum"], [S - 1, 2, "sum"], [Math.floor((2 * A) / (2 * h)) + 1, 2, "x"], [S + 1, 1, "sum"], [h * 2, S - 2 * h, "x"]] as [number, number, string][]);
  for (const [a, c] of tries) {
    const k = `${a},${c}`;
    if (a > c && c > 0 && a + c !== S && !pairs.has(k) && bad.length < 3) { pairs.add(k); bad.push([a, c, ""]); }
  }
  return {
    context: "offen",
    steps: [
      st(`Trapeze mit der Höhe ${u(h, unit)} sollen den Flächeninhalt ${u(A, U2)} haben. Wie groß muss a + c sein?`,
        [text("a + c = ", nu(S, unit, [mk(clean(A / h), "Verdopple A zuerst: (a + c) · h = 2 · A.")]))], `Stelle (a + c) · h : 2 = ${u(A, U2)} nach a + c um. Was setzt du für h ein?`, `a + c = 2 · ${u(A, U2)} : ${u(h, unit)} = ${u(S, unit)}`,
        [W("Umstellen", "a + c = 2 · A : h"), W("Rechnen", "", [`a + c = 2 · ${u(A, U2)} : ${u(h, unit)} = ${u(2 * A, U2)} : ${u(h, unit)} = ${u(S, unit)}`])]),
      { ...st("Welche Trapeze haben diesen Flächeninhalt? Wähle alle passenden.",
        [multiWith(rng, [...good.map(([a, c]) => ({ option: `a = ${u(a, unit)}, c = ${u(c, unit)}`, correct: true })), ...bad.map(([a, c]) => ({ option: `a = ${u(a, unit)}, c = ${u(c, unit)}`, correct: false, message: `Hier ist a + c = ${u(a + c, unit)}. Probe: (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(((a + c) * h) / 2, U2)}.` }))])],
        "Nutze die Summe a + c aus Schritt 1. Welche Paare ergeben diese Summe?", `Passend sind alle Paare mit a + c = ${u(S, unit)}: ${good.map(([a, c]) => `${u(a, unit)} + ${u(c, unit)}`).join(", ")}.`,
        [W("Kriterium", `Gleiche Höhe → gleicher Flächeninhalt genau dann, wenn a + c = ${u(S, unit)}.`), W("Probe", "Einsetzen.", good.map(([a, c]) => `(${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(A, U2)}`))]), hintRetry: `Addiere bei jedem Paar a und c. Welche Paare ergeben zusammen ${u(S, unit)}?` },
    ],
  };
}

// trapezfl-begruenden -----------------------------------------------------------------------------------

function trapBegruenden(level: Level, rng: Rng): Draft {
  const unit = "cm";
  const a = randInt(rng, 6, 10), c = randInt(rng, 2, a - 3), h = randInt(rng, 2, 5);
  const off = randInt(rng, 1, a - c - 1);
  const s = 0.9;
  const T = trapPts(a, c, off, h, s);
  if (level === 1) {
    // zweites Trapez gedreht angelegt → Parallelogramm mit Grundseite a + c
    // Punkt-Spiegelung von T am Mittelpunkt der Seite BC
    const M = mid(T[1], T[2]);
    const T2b = [T[2], T[1], T[0], T[3]].map((p) => rp([2 * M[0] - p[0], 2 * M[1] - p[1]]));
    const items: FigureItem[] = [{ k: "polygon", points: T, fill: true, sideLabels: [u(a, unit), null, u(c, unit), null] }, { k: "polygon", points: T2b, hatch: true }, ...paraHeight(T, `h = ${u(h, unit)}`)];
    const A = ((a + c) * h) / 2;
    return {
      intro: [text("Zwei gleiche Trapeze (eins gedreht angelegt) ergeben ein Parallelogramm.")],
      steps: [st("Berechne Grundseite und Flächeninhalt des Parallelogramms und dann den Flächeninhalt des Trapezes.",
        [fit(items), tbl(null, [
          [["Grundseite des Parallelogramms"], [nu(a + c, unit, [mk(a, "Unten liegen a und c des gedrehten Trapezes hintereinander."), mk(a * c, "Die Seiten liegen hintereinander: addieren.")])]],
          [["Parallelogramm"], [nu((a + c) * h, unit + "²", [mk(A, "Das ist schon das Trapez. Das Parallelogramm ist doppelt so groß.")])]],
          [["ein Trapez"], [nu(A, unit + "²", [mk((a + c) * h, "Das ist das Parallelogramm aus zwei Trapezen. Halbiere.")], { decimal: true })]],
        ])],
        `Wie lang ist die Grundseite des Parallelogramms, wenn a = ${u(a, unit)} und c = ${u(c, unit)} nebeneinander liegen?`,
        `g = ${u(a, unit)} + ${u(c, unit)} = ${u(a + c, unit)}; Parallelogramm ${u(a + c, unit)} · ${u(h, unit)} = ${u((a + c) * h, unit + "²")}; Trapez ${u((a + c) * h, unit + "²")} : 2 = ${u(A, unit + "²")}`,
        [W("Grundseite", "a und c hintereinander.", [`g = ${u(a, unit)} + ${u(c, unit)} = ${u(a + c, unit)}`]), W("Parallelogramm", "g · h", [`${u(a + c, unit)} · ${u(h, unit)} = ${u((a + c) * h, unit + "²")}`]), W("Trapez", "die Hälfte: A = (a + c) · h : 2", [`${u((a + c) * h, unit + "²")} : 2 = ${u(A, unit + "²")}`])])],
    };
  }
  if (level === 2) {
    const x1 = off, x2 = a - c - off;
    const items: FigureItem[] = [{ k: "polygon", points: T, sideLabels: [u(a, unit), null, u(c, unit), null] },
      { k: "segment", from: T[3], to: rp([T[3][0], 0]), color: "accent" }, { k: "segment", from: T[2], to: rp([T[2][0], 0]), color: "accent" },
      { k: "polygon", points: [T[3], rp([T[3][0], 0]), rp([T[2][0], 0]), T[2]], fill: true },
      { k: "text", at: rp([(x1 * s) / 2, 0.6]), text: u(x1, unit) }, { k: "text", at: rp([(a - x2 / 2) * s, 0.6]), text: u(x2, unit) },
    ];
    labelSeg(items, T[3], [T[3][0], 0], `h = ${u(h, unit)}`);
    const R = c * h, D1 = (x1 * h) / 2, D2 = (x2 * h) / 2, A = R + D1 + D2, triSum = clean(((a - c) * h) / 2);
    return {
      intro: [text("Das Trapez wird in ein Rechteck und zwei rechtwinklige Dreiecke zerlegt.")],
      steps: [{ ...st("Berechne die Teilflächen und den Flächeninhalt des Trapezes.",
        [fit(items), tbl(null, [
          [["Rechteck"], [nu(R, unit + "²")]],
          [["Dreieck links"], [nu(D1, unit + "²", [mk(x1 * h, "Ein rechtwinkliges Dreieck ist ein halbes Rechteck.")], { decimal: true })]],
          [["Dreieck rechts"], [nu(D2, unit + "²", [mk(x2 * h, "Ein rechtwinkliges Dreieck ist ein halbes Rechteck.")], { decimal: true })]],
          [["Trapez"], [nu(A, unit + "²", [mk(R, "Addiere die beiden Dreiecke dazu.")], { decimal: true })]],
        ]), text("Probe mit der Formel: (a + c) · h : 2 = ", nu(A, unit + "²", trapMistakes(a, c, h), { decimal: true }))],
        `Die Dreiecke links und rechts haben die Grundseiten ${u(x1, unit)} und ${u(x2, unit)}. Welche Höhe gehört dazu?`,
        `${u(c, unit)} · ${u(h, unit)} = ${u(R, unit + "²")}; ${u(x1, unit)} · ${u(h, unit)} : 2 = ${u(D1, unit + "²")}; ${u(x2, unit)} · ${u(h, unit)} : 2 = ${u(D2, unit + "²")}; zusammen ${u(A, unit + "²")} = (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2`,
        [W("Rechteck", "c · h", [`${u(c, unit)} · ${u(h, unit)} = ${u(R, unit + "²")}`]), W("Dreiecke", "je Grundseite · h : 2", [`${u(x1, unit)} · ${u(h, unit)} : 2 + ${u(x2, unit)} · ${u(h, unit)} : 2 = ${u(D1, unit + "²")} + ${u(D2, unit + "²")} = ${u(D1 + D2, unit + "²")}`]), W("Formel", "Dasselbe liefert (a + c) · h : 2.", [`(${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(A, unit + "²")}`])]), hintRetry: [R, D1, D2, A].some((v) => clean(v) === triSum || clean(v) === clean(a - c)) ? `Die beiden Dreiecke haben zusammen die Grundseite ${u(clean(a - c), unit)} und die Höhe ${u(h, unit)}. Was kommt bei Grundseite mal Höhe : 2 heraus?` : `Die beiden Dreiecke haben zusammen die Grundseite ${u(clean(a - c), unit)}: ${u(clean(a - c), unit)} · ${u(h, unit)} : 2 = ${u(triSum, unit + "²")}. Welche Fläche fehlt dann noch?` }],
    };
  }
  // Stufe 3: Zerlegungsbilder den Termen zuordnen
  const M = mid(T[1], T[2]);
  const T2b = [T[2], T[1], T[0], T[3]].map((p) => rp([2 * M[0] - p[0], 2 * M[1] - p[1]]));
  const picDouble: Content = fit([{ k: "polygon", points: T, fill: true }, { k: "polygon", points: T2b, hatch: true }]);
  const picRect: Content = fit([{ k: "polygon", points: T }, { k: "polygon", points: [T[3], rp([T[3][0], 0]), rp([T[2][0], 0]), T[2]], fill: true }, { k: "segment", from: T[3], to: rp([T[3][0], 0]), color: "accent" }, { k: "segment", from: T[2], to: rp([T[2][0], 0]), color: "accent" }]);
  const mL: Pt = mid(T[0], T[3]), mR: Pt = mid(T[1], T[2]);
  const picMid: Content = fit([{ k: "polygon", points: T }, { k: "segment", from: mL, to: mR, color: "coral" }, { k: "polygon", points: [rp([mL[0], 0]), rp([mR[0], 0]), rp([mR[0], T[3][1]]), rp([mL[0], T[3][1]])], fill: true }]);
  const pairs = shuffle(rng, [
    { kind: "das Verdoppeln", term: "(a + c) · h : 2 – die Hälfte eines Parallelogramms", card: picDouble },
    { kind: "das Zerlegen", term: "c · h + (a − c) · h : 2 – Rechteck und zwei Dreiecke", card: picRect },
    { kind: "die Mittellinie", term: "m · h mit der Mittellinie m = (a + c) : 2", card: picMid },
  ]);
  const order = shuffle(rng, [0, 1, 2]);
  const mn: Extract<Content, { t: "match" }> = {
    t: "match",
    left: pairs.map((p) => p.term),
    right: order.map((i) => `Bild ${order.indexOf(i) + 1}`),
    answer: pairs.map((_, i) => order.indexOf(i)),
    rightCards: order.map((i) => pairs[i].card),
    mistakes: [0, 1, 2].flatMap((i) => [0, 1, 2].flatMap((j) => (j === order.indexOf(i) ? [] : [{
      left: i,
      right: j,
      message: `Bild ${j + 1} zeigt ${pairs[order[j]].kind} – diese Zeile beschreibt ${pairs[i].kind}.`,
    }]))),
  };
  return {
    intro: [text("Drei Wege, die Trapezformel zu begründen.")],
    steps: [st("Ordne jeder Begründung das passende Bild zu.",
      [mn],
      "Welches Bild zeigt zwei Trapeze, welches die Zerlegung in Rechteck und Dreiecke, welches die Mittellinie?",
      "Verdoppeln: Parallelogramm (schraffiert angelegt). Zerlegen: Rechteck c · h und zwei Dreiecke. Mittellinie: Die Ecken werden abgeschnitten und umgeklappt, es entsteht ein Rechteck m · h.",
      [W("Verdoppeln", "Das angelegte Trapez ergibt ein Parallelogramm mit g = a + c."), W("Zerlegen", "Rechteck in der Mitte, rechts und links Dreiecke."), W("Mittellinie", "Rechteck so breit wie die Mittellinie m.")]),
      { ...st(`Ein Trapez hat a = ${u(a, unit)}, c = ${u(c, unit)} und h = ${u(h, unit)}. Rechne mit der Mittellinie.`,
        [text("m = (a + c) : 2 = ", nu((a + c) / 2, unit, [mk(a + c, "Die Mittellinie ist der Mittelwert: noch durch 2 teilen."), mk((a - c) / 2, "Du hast die Differenz halbiert. Die Mittellinie ist der Mittelwert: m = (a + c) : 2.")], { decimal: true }), "      A = m · h = ", nu(((a + c) * h) / 2, unit + "²", [mk((a + c) * h, "Nimm m, nicht a + c."), mk(((a + c) * h) / 4, "m ist schon halbiert – nicht noch einmal durch 2 teilen.")], { decimal: true }))],
        `a = ${u(a, unit)} und c = ${u(c, unit)}. Welche Länge liegt genau in der Mitte zwischen beiden?`, `m = (${u(a, unit)} + ${u(c, unit)}) : 2 = ${u((a + c) / 2, unit)}; A = ${u((a + c) / 2, unit)} · ${u(h, unit)} = ${u(((a + c) * h) / 2, unit + "²")}`,
        [W("Mittellinie", "Mittelwert der parallelen Seiten.", [`m = (${u(a, unit)} + ${u(c, unit)}) : 2 = ${u((a + c) / 2, unit)}`]), W("Flächeninhalt", "Rechteck m · h.", [`A = ${u((a + c) / 2, unit)} · ${u(h, unit)} = ${u(((a + c) * h) / 2, unit + "²")}`])]), hintRetry: clean(a + c) === clean(((a + c) * h) / 2) ? `Addiere a = ${u(a, unit)} und c = ${u(c, unit)} und teile durch 2. Was rechnest du mit diesem Wert und der Höhe ${u(h, unit)}?` : `Addiere a und c: ${u(a, unit)} + ${u(c, unit)} = ${u(clean(a + c), unit)}. Was machst du mit dieser Summe, um m zu erhalten?` }],
  };
}

// trapezfl-sachaufgabe ------------------------------------------------------------------------------------

const TRAP_CONTEXTS = [
  { ctx: "graben", t: "Ein Wassergraben ist oben {a} breit, unten {c} breit und {h} tief.", q: "Wie groß ist die Querschnittsfläche?", a: [3, 5], c: [1, 2], h: [1, 1] },
  { ctx: "deich", t: "Ein Deich an der Nordsee ist unten {a} breit, oben {c} breit und {h} hoch.", q: "Wie groß ist die Querschnittsfläche?", a: [30, 50], c: [4, 8], h: [6, 9] },
  { ctx: "kanal", t: "Ein Kanal ist oben {a} breit, am Grund {c} breit und {h} tief.", q: "Wie groß ist der Querschnitt?", a: [20, 40], c: [10, 18], h: [3, 5] },
  { ctx: "tisch", t: "Eine trapezförmige Tischplatte hat die parallelen Seiten {a} und {c}; sie ist {h} tief.", q: "Wie groß ist die Tischplatte?", a: [12, 16], c: [6, 9], h: [5, 7], unit: "dm" },
  { ctx: "beet", t: "Ein Beet hat die parallelen Seiten {a} und {c}. Ihr Abstand ist {h}.", q: "Wie groß ist das Beet?", a: [5, 9], c: [2, 4], h: [2, 4] },
  { ctx: "fenster", t: "Ein trapezförmiges Kirchenfenster ist unten {a} und oben {c} breit und {h} hoch.", q: "Wie viel Glas braucht man?", a: [12, 18], c: [6, 10], h: [15, 25], unit: "dm" },
  { ctx: "rampe", t: "Die Seitenwand einer Rampe im Skatepark ist ein Trapez: oben {c}, unten {a}, Höhe {h}.", q: "Wie groß ist die Seitenwand?", a: [4, 6], c: [1, 2], h: [1, 2] },
];

function trapSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c0 = pick(rng, TRAP_CONTEXTS);
    const unit = c0.unit ?? "m";
    const a = randInt(rng, c0.a[0], c0.a[1]) + pick(rng, [0, 0.5]), c = randInt(rng, c0.c[0], c0.c[1]), h = randInt(rng, c0.h[0], c0.h[1]) + (unit === "m" ? pick(rng, [0, 0.5]) : 0);
    // leicht: höchstens zwei Nachkommastellen im Ergebnis
    if (c >= a || !Number.isInteger(clean((a + c) * h * 2))) return trapSach(level, rng);
    const A = clean(((a + c) * h) / 2);
    const fill = (s: string) => s.replace("{a}", u(a, unit)).replace("{c}", u(c, unit)).replace("{h}", u(h, unit));
    const flipIt = ["graben", "kanal"].includes(c0.ctx);
    return {
      context: c0.ctx,
      steps: [{ ...st(`${fill(c0.t)} ${c0.q}`, [trapFig(a, c, (a - c) / 2, h, { a: u(a, unit), c: u(c, unit), h: u(h, unit) }, { rot: flipIt ? 180 : 0 }), text("A = ", nu(A, unit + "²", trapMistakes(a, c, h)))],
        `Welche beiden Seiten sind parallel? Rechne mit ihrer Summe und der Höhe ${u(h, unit)}.`, `A = (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(A, unit + "²")}`, trapWorked(u(a, unit), u(c, unit), u(h, unit), u(clean(a + c), unit), u(A, unit + "²"))), hintRetry: clean(A) === clean(h / 2) || String(clean(A)).replace(".", "") === String(clean(h / 2)).replace(".", "") ? `Teile die Höhe ${u(h, unit)} durch 2. Was rechnest du mit diesem Wert und der Summe der parallelen Seiten?` : `Halbieren: ${u(h, unit)} : 2 = ${u(clean(h / 2), unit)}. Was rechnest du mit diesem Wert und der Summe der parallelen Seiten?` }],
    };
  }
  if (level === 2) {
    const kind = pick(rng, [
      { ctx: "dach", what: "Eine Dachseite", job: "wird neu gedeckt", price: [35, 40, 45, 48, 52] },
      { ctx: "wand", what: "Eine trapezförmige Wand im Dachgeschoss", job: "wird gestrichen", price: [4, 5, 6, 8] },
      { ctx: "terrasse", what: "Eine trapezförmige Terrasse", job: "bekommt einen Holzboden", price: [45, 60, 75] },
      { ctx: "rasen", what: "Eine trapezförmige Rasenfläche", job: "bekommt Rollrasen", price: [6, 8, 9] },
      { ctx: "fenster", what: "Ein trapezförmiges Schaufenster", job: "bekommt neues Glas", price: [60, 80, 95] },
      { ctx: "boden", what: "Ein trapezförmiger Raum im Jugendzentrum", job: "bekommt Teppichboden", price: [15, 18, 22] },
    ]);
    const a = randInt(rng, 6, 12), c = randInt(rng, 3, a - 2), h = pick(rng, [3, 4, 4.5, 5, 6, 3.5]);
    const A = clean(((a + c) * h) / 2), price = pick(rng, kind.price), cost = clean(A * price);
    return {
      context: kind.ctx,
      steps: [{ ...st(`${kind.what} ${kind.job}. Sie ist unten ${u(a, "m")} und oben ${u(c, "m")} breit und ${u(h, "m")} hoch. 1 m² kostet ${euro(price)}.`,
        [trapFig(a, c, (a - c) / 2, h, { a: u(a, "m"), c: u(c, "m"), h: u(h, "m") }), text("A = ", nu(A, "m²", trapMistakes(a, c, h)), "      Kosten: ", money(cost, [mk(clean((a + c) * h * price), "Der Flächeninhalt ist (a + c) · h : 2 – halbiere.")]))],
        `Die parallelen Seiten sind ${u(a, "m")} und ${u(c, "m")}, die Höhe ${u(h, "m")}. Was rechnest du mit dem Preis ${euro(price)}?`, `A = (${u(a, "m")} + ${u(c, "m")}) · ${u(h, "m")} : 2 = ${u(A, "m²")}; ${u(A, "m²")} · ${euro(price)}/m² = ${euro(cost)}`,
        [W("Fläche", "Trapezformel.", [`(${u(a, "m")} + ${u(c, "m")}) · ${u(h, "m")} : 2 = ${u(A, "m²")}`]), W("Kosten", "Fläche mal Preis.", [`${u(A, "m²")} · ${euro(price)}/m² = ${euro(cost)}`])]), hintRetry: `Addiere die parallelen Seiten: ${u(a, "m")} + ${u(c, "m")} = ${u(clean(a + c), "m")}. Was rechnest du damit und mit der Höhe ${u(h, "m")}?` }],
    };
  }
  // Stufe 3: Grundstück aus Trapez und Rechteck, Zaun
  const [d, h, sl] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [9, 12, 15], [12, 9, 15]]);
  const k = pick(rng, [1, 2]);
  const [dd, hh, ss] = [d * k, h * k, sl * k];
  const c = randInt(rng, 8, 20), a = c + dd, r = randInt(rng, 6, 15);
  const At = ((a + c) * hh) / 2, Ar = a * r, A = At + Ar;
  const U = c + ss + r + a + hh + r;
  const sc = scaleFor(Math.max(a, hh + r), 10);
  const P: Pt[] = [[0, -hh], [c, -hh], [a, 0], [a, r], [0, r]].map(([x, y]) => rp([x * sc, y * sc]));
  const items: FigureItem[] = [{ k: "polygon", points: P, sideLabels: [u(c, "m"), u(ss, "m"), u(r, "m"), u(a, "m"), u(hh + r, "m")] }, { k: "segment", from: rp([0, 0]), to: rp([a * sc, 0]), color: "accent" }, { k: "right-angle", at: P[4], a: P[3], b: P[0] }, { k: "right-angle", at: P[0], a: P[1], b: P[4] }];
  return {
    context: "grundstueck",
    intro: [text(`Ein Grundstück besteht aus einem Trapez (oben) und einem Rechteck (unten). Die gestrichelte Linie trennt die beiden Teile; das Trapez ist ${u(hh, "m")} hoch.`)],
    steps: [{ ...st("Berechne den Flächeninhalt und die Länge des Zauns rundherum.",
      [fit(items), tbl(null, [
        [["Trapez"], [nu(At, "m²", trapMistakes(a, c, hh, ss), { decimal: true })]],
        [["Rechteck"], [nu(Ar, "m²")]],
        [["Grundstück"], [nu(A, "m²", [], { decimal: true })]],
        [["Zaun"], [nu(U, "m", [mk(U - r, `Die linke Seite ist ${hh + r} m lang (Trapez und Rechteck zusammen).`), mk(U + a, "Die gestrichelte Linie liegt innen – dort steht kein Zaun."), mk(U - ss + hh, "Die schräge Seite ist länger als die Höhe.")])]],
      ])],
      `Das Trapez ist ${u(hh, "m")} hoch, das Rechteck ${u(r, "m")} tief. Welche Außenseiten zählst du für den Zaun?`,
      `Trapez (${u(a, "m")} + ${u(c, "m")}) · ${u(hh, "m")} : 2 = ${u(At, "m²")}; Rechteck ${u(a, "m")} · ${u(r, "m")} = ${u(Ar, "m²")}; zusammen ${u(A, "m²")}; Zaun ${u(c, "m")} + ${u(ss, "m")} + ${u(r, "m")} + ${u(a, "m")} + ${u(hh + r, "m")} = ${u(U, "m")}`,
      [W("Trapez", "Parallele Seiten " + a + " m und " + c + " m, Höhe " + hh + " m.", [`(${u(a, "m")} + ${u(c, "m")}) · ${u(hh, "m")} : 2 = ${u(At, "m²")}`]), W("Rechteck", "", [`${u(a, "m")} · ${u(r, "m")} = ${u(Ar, "m²")}`]), W("Zaun", "Alle Außenseiten.", [`${u(c, "m")} + ${u(ss, "m")} + ${u(r, "m")} + ${u(a, "m")} + ${u(hh + r, "m")} = ${u(U, "m")}`])]), hintRetry: `Addiere a und c: ${u(a, "m")} + ${u(c, "m")} = ${u(clean(a + c), "m")}. Was rechnest du mit dieser Summe und der Trapezhöhe ${u(hh, "m")}?` }],
  };
}

// ===========================================================================
// Streifzug: Flächeninhalt beliebiger Vielecke

const rectM = (w: number, h: number) => clean(w * h);

/** Vieleck (v nach oben) als Figur mit Seitenbeschriftung; Zusatzelemente in denselben Koordinaten */
function polyFig(base: Pt[], s: number, sides: (string | null)[], extra: (P: (p: Pt) => Pt) => FigureItem[] = () => [], mirror = false): Fig {
  const P = (p: Pt): Pt => rp([(mirror ? -p[0] : p[0]) * s, -p[1] * s]);
  const pts = base.map(P);
  // beim Spiegeln kehrt sich die Umlaufrichtung um – Beschriftungen bleiben an ihren Seiten
  return fit([{ k: "polygon", points: pts, sideLabels: sides }, ...extra(P)]);
}

function vieleckZerlegen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["m", "cm", "m"]);
  const U2 = unit + "²";
  if (level === 1) {
    const w = randInt(rng, 6, 12), h = randInt(rng, 5, 10), cw = randInt(rng, 2, w - 3), ch = randInt(rng, 2, h - 2);
    const base = lBase(w, h, cw, ch);
    const R1 = rectM(w - cw, h), R2 = rectM(cw, h - ch), A = R1 + R2;
    const s = scaleFor(Math.max(w, h), 9);
    const fig = polyFig(base, s, [u(w, unit), u(h - ch, unit), u(cw, unit), u(ch, unit), u(w - cw, unit), u(h, unit)], (P) => [{ k: "segment", from: P([w - cw, 0]), to: P([w - cw, h - ch]), color: "accent" }, { k: "text", at: P([(w - cw) / 2, h / 2]), text: "1" }, { k: "text", at: P([w - cw / 2, (h - ch) / 2]), text: "2" }], chance50(rng));
    return {
      steps: [st("Die Figur ist in zwei Rechtecke zerlegt. Berechne die Teilflächen und den Flächeninhalt.",
        [fig, tbl([["Teilfläche"], ["Flächeninhalt"]], [
          [["Rechteck 1"], [nu(R1, U2, [mk(w * h, `Rechteck 1 ist nur ${u(w - cw, unit)} breit.`)])]],
          [["Rechteck 2"], [nu(R2, U2, [mk(cw * h, `Rechteck 2 ist nur ${u(h - ch, unit)} hoch.`)])]],
          [["ganze Figur"], [nu(A, U2, [mk(w * h, "Das wäre das ganze umschließende Rechteck – die Ecke fehlt.")])]],
        ])],
        "Wie lang und wie breit ist Rechteck 1, wie lang und wie breit Rechteck 2?",
        `${u(w - cw, unit)} · ${u(h, unit)} = ${u(R1, U2)}; ${u(cw, unit)} · ${u(h - ch, unit)} = ${u(R2, U2)}; zusammen ${u(A, U2)}`,
        [W("Rechteck 1", "", [`${u(w - cw, unit)} · ${u(h, unit)} = ${u(R1, U2)}`]), W("Rechteck 2", "", [`${u(cw, unit)} · ${u(h - ch, unit)} = ${u(R2, U2)}`]), W("Addieren", "Teilflächen zusammen.", [`${u(R1, U2)} + ${u(R2, U2)} = ${u(A, U2)}`])])],
    };
  }
  if (level === 2) {
    const w = randInt(rng, 5, 10), h = randInt(rng, 3, 7), r = randInt(rng, 2, 5);
    const R = w * h, D = (w * r) / 2, A = R + D;
    const s = scaleFor(Math.max(w, h + r), 9);
    const fig = polyFig(houseBase(w, h, r), s, [u(w, unit), u(h, unit), null, null, u(h, unit)], (P) => [{ k: "segment", from: P([0, h]), to: P([w, h]), color: "accent" }, { k: "segment", from: P([w / 2, h + r]), to: P([w / 2, h]), color: "accent", label: u(r, unit) }, { k: "right-angle", at: P([w / 2, h]), a: P([w / 2, h + r]), b: P([w, h]) }]);
    return {
      context: "haus",
      steps: [st("Die Hausform besteht aus einem Rechteck und einem Dreieck. Berechne die Flächen.",
        [fig, tbl([["Teilfläche"], ["Flächeninhalt"]], [
          [["Rechteck"], [nu(R, U2)]],
          [["Dreieck"], [nu(D, U2, triMistakes(w, r), { decimal: true })]],
          [["Hausform"], [nu(A, U2, [mk(R + w * r, "Das Dreieck ist nur halb so groß wie w · r.")], { decimal: true })]],
        ])],
        `Das Rechteck ist ${u(w, unit)} breit, die Dachhöhe ${u(r, unit)}. Welche Grundseite hat das Dreieck?`, `${u(w, unit)} · ${u(h, unit)} = ${u(R, U2)}; ${u(w, unit)} · ${u(r, unit)} : 2 = ${u(D, U2)}; zusammen ${u(A, U2)}`,
        [W("Rechteck", "", [`${u(w, unit)} · ${u(h, unit)} = ${u(R, U2)}`]), W("Dreieck", "Grundseite = Rechteckbreite.", [`${u(w, unit)} · ${u(r, unit)} : 2 = ${u(D, U2)}`]), W("Addieren", "", [`${u(R, U2)} + ${u(D, U2)} = ${u(A, U2)}`])])],
    };
  }
  // Stufe 3: regelmäßiges Sechseck
  const sLen = randInt(rng, 3, 12);
  const hU = pick(rng, ["cm", "dm", "m"]);
  const what = pick(rng, hU === "m" ? ["Der Boden eines Pavillons", "Ein Sandkasten", "Ein Beet"] : hU === "dm" ? ["Eine Tischplatte", "Ein Spiegel", "Eine Bodenfliese"] : ["Eine Wabe aus Pappe", "Ein Untersetzer", "Eine Mutter (Schraube)"]);
  const ht = clean(Math.round(sLen * 0.866 * 10) / 10);
  const tri = clean((sLen * ht) / 2);
  const sc = 5 / sLen;
  const hex: Pt[] = [0, 60, 120, 180, 240, 300].map((d) => rp([Math.cos((d * Math.PI) / 180) * sLen * sc, -Math.sin((d * Math.PI) / 180) * sLen * sc]));
  const O: Pt = [0, 0];
  const intoTri = chance50(rng);
  if (intoTri) {
    const items: FigureItem[] = [{ k: "polygon", points: hex, sideLabels: [null, null, null, null, u(sLen, hU), null] }, ...hex.map((p) => ({ k: "segment", from: O, to: p, color: "accent" }) as FigureItem), ...heightItems(O, hex[4], hex[5], { label: u(ht, hU) })];
    return {
      context: "sechseck-dreiecke: " + what,
      intro: [text(`${what} ist ein regelmäßiges Sechseck mit der Seitenlänge ${u(sLen, hU)}. Es wird in sechs gleiche Dreiecke zerlegt. Die Höhe eines Dreiecks ist (gerundet) ${u(ht, hU)}.`)],
      steps: [{ ...st("Berechne ein Dreieck und dann das Sechseck.",
        [fit(items), text("ein Dreieck: ", nu(tri, hU + "²", triMistakes(sLen, ht), { decimal: true }), "      Sechseck: ", nu(clean(6 * tri), hU + "²", [mk(clean(3 * tri), "Es sind sechs Dreiecke."), mk(clean(6 * sLen * ht), "Ein Dreieck ist g · h : 2.")], { decimal: true }))],
        `Wie lang ist die Grundseite eines der sechs Dreiecke, wenn die Sechseckseite ${u(sLen, hU)} lang ist?`, `${u(sLen, hU)} · ${u(ht, hU)} : 2 = ${u(tri, hU + "²")}; 6 · ${u(tri, hU + "²")} = ${u(6 * tri, hU + "²")}`,
        [W("Ein Dreieck", "", [`${u(sLen, hU)} · ${u(ht, hU)} : 2 = ${u(tri, hU + "²")}`]), W("Sechs Dreiecke", "", [`6 · ${u(tri, hU + "²")} = ${u(6 * tri, hU + "²")}`])]), hintRetry: `Seite mal Höhe: ${u(sLen, hU)} · ${u(ht, hU)} = ${u(clean(sLen * ht), hU + "²")}. Was machst du damit, weil es ein Dreieck ist?` }],
    };
  }
  const trap = clean(((2 * sLen + sLen) * ht) / 2);
  const items: FigureItem[] = [{ k: "polygon", points: hex, sideLabels: [null, u(sLen, hU), null, null, null, null] }, { k: "segment", from: hex[3], to: hex[0], color: "accent", label: u(2 * sLen, hU) }, ...heightItems(hex[1], hex[3], hex[0], { label: u(ht, hU) })];
  return {
    context: "sechseck-trapeze: " + what,
    intro: [text(`${what} ist ein regelmäßiges Sechseck mit der Seitenlänge ${u(sLen, hU)}. Es wird in zwei gleiche Trapeze zerlegt. Die Höhe eines Trapezes ist (gerundet) ${u(ht, hU)}.`)],
    steps: [{ ...st("Berechne ein Trapez und dann das Sechseck.",
      [fit(items), text("ein Trapez: ", nu(trap, hU + "²", trapMistakes(2 * sLen, sLen, ht), { decimal: true }), "      Sechseck: ", nu(clean(2 * trap), hU + "²", [mk(clean(4 * trap), "Es sind nur zwei Trapeze.")], { decimal: true }))],
      "Welche beiden Seiten des Trapezes liegen parallel? Eine ist die lange Diagonale.", `(${u(2 * sLen, hU)} + ${u(sLen, hU)}) · ${u(ht, hU)} : 2 = ${u(trap, hU + "²")}; 2 · ${u(trap, hU + "²")} = ${u(2 * trap, hU + "²")}`,
      [W("Ein Trapez", "a = " + 2 * sLen + ` ${hU}, c = ` + sLen + ` ${hU}`, [`(${u(2 * sLen, hU)} + ${u(sLen, hU)}) · ${u(ht, hU)} : 2 = ${u(trap, hU + "²")}`]), W("Zwei Trapeze", "", [`2 · ${u(trap, hU + "²")} = ${u(2 * trap, hU + "²")}`])]), hintRetry: `Addiere die parallelen Seiten: ${u(2 * sLen, hU)} + ${u(sLen, hU)} = ${u(clean(3 * sLen), hU)}. Was rechnest du mit dieser Summe und der Trapezhöhe ${u(ht, hU)}?` }],
  };
}

// vieleckfl-ergaenzen --------------------------------------------------------------------------------

function vieleckErgaenzen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["m", "cm"]);
  const U2 = unit + "²";
  const W0 = randInt(rng, 7, 12), H0 = randInt(rng, 6, 9);
  const s = scaleFor(Math.max(W0, H0), 9);
  const P = (p: Pt): Pt => rp([p[0] * s, -p[1] * s]);
  const rectDash = (): FigureItem[] => [[[0, 0], [W0, 0]], [[W0, 0], [W0, H0]], [[W0, H0], [0, H0]], [[0, H0], [0, 0]]].map(([a, b]) => ({ k: "segment", from: P(a as Pt), to: P(b as Pt), dashed: true, color: "muted" }) as FigureItem);
  const R = W0 * H0;
  if (level === 1) {
    const cw = randInt(rng, 2, W0 - 3), ch = randInt(rng, 2, H0 - 2);
    const middle = chance50(rng);
    const x0 = middle ? randInt(rng, 1, W0 - cw - 1) : W0 - cw;
    const base: Pt[] = middle ? [[0, 0], [W0, 0], [W0, H0], [x0 + cw, H0], [x0 + cw, H0 - ch], [x0, H0 - ch], [x0, H0], [0, H0]] : lBase(W0, H0, cw, ch);
    const sides: (string | null)[] = middle ? [u(W0, unit), u(H0, unit), null, u(ch, unit), u(cw, unit), null, null, u(H0, unit)] : [u(W0, unit), null, u(cw, unit), u(ch, unit), null, u(H0, unit)];
    const A = R - cw * ch;
    return {
      steps: [st("Ergänze die Figur zum Rechteck (gestrichelt) und ziehe den Ausschnitt ab.",
        [fit([...rectDash(), { k: "polygon", points: base.map(P), sideLabels: sides, fill: true }]), tbl(null, [
          [["Rechteck"], [nu(R, U2)]],
          [["Ausschnitt"], [nu(cw * ch, U2)]],
          [["Figur"], [nu(A, U2, [mk(R, "Ziehe den Ausschnitt noch ab."), mk(R + cw * ch, "Der Ausschnitt fehlt – abziehen, nicht addieren.")])]],
        ])],
        "Welche Maße hat das große Rechteck? Welche Maße hat die ausgeschnittene Ecke?", `${u(W0, unit)} · ${u(H0, unit)} = ${u(R, U2)}; ${u(cw, unit)} · ${u(ch, unit)} = ${u(cw * ch, U2)}; ${u(R, U2)} − ${u(cw * ch, U2)} = ${u(A, U2)}`,
        [W("Ergänzen", "Das gestrichelte Rechteck.", [`${u(W0, unit)} · ${u(H0, unit)} = ${u(R, U2)}`]), W("Ausschnitt", "", [`${u(cw, unit)} · ${u(ch, unit)} = ${u(cw * ch, U2)}`]), W("Abziehen", "", [`${u(R, U2)} − ${u(cw * ch, U2)} = ${u(A, U2)}`])])],
    };
  }
  // Eckdreiecke: [Ecke, Kathete waagerecht, Kathete senkrecht]
  const corners = level === 2 ? sample(rng, [0, 1, 2, 3], 2).sort() : [0, 1, 2, 3];
  const cut = corners.map((c) => ({ c, p: randInt(rng, 2, Math.floor((W0 - 1) / 2)), q: randInt(rng, 2, Math.floor((H0 - 1) / 2)) }));
  // Ecken: 0 unten links (0,0), 1 unten rechts, 2 oben rechts, 3 oben links (v nach oben)
  const pts: Pt[] = [];
  const cornerPt: Pt[] = [[0, 0], [W0, 0], [W0, H0], [0, H0]];
  for (let i = 0; i < 4; i++) {
    const k = cut.find((x) => x.c === i);
    if (!k) { pts.push(cornerPt[i]); continue; }
    const [x, y] = cornerPt[i];
    const sx = x === 0 ? 1 : -1, sy = y === 0 ? 1 : -1;
    // Umlauf gegen den Uhrzeigersinn: erst senkrecht kommend, dann waagerecht (je nach Ecke)
    const onV: Pt = [x, y + sy * k.q], onH: Pt = [x + sx * k.p, y];
    if (i === 0 || i === 2) pts.push(onV, onH); else pts.push(onH, onV);
  }
  const tris = cut.map((k) => clean((k.p * k.q) / 2));
  const T = clean(tris.reduce((x, y) => x + y, 0));
  const A = clean(R - T);
  const labels: FigureItem[] = cut.flatMap((k) => {
    const [x, y] = cornerPt[k.c];
    const sx = x === 0 ? 1 : -1, sy = y === 0 ? 1 : -1;
    return [
      { k: "text", at: rp(add(P([x + (sx * k.p) / 2, y]), [0, y === 0 ? 0.55 : -0.55])), text: u(k.p, unit) } as FigureItem,
      { k: "text", at: rp(add(P([x, y + (sy * k.q) / 2]), [x === 0 ? -0.9 : 0.9, 0])), text: u(k.q, unit) } as FigureItem,
    ];
  });
  return {
    steps: [{ ...st(level === 2 ? "An zwei Ecken wurden Dreiecke abgeschnitten. Berechne den Flächeninhalt der Figur." : "An allen vier Ecken wurden Dreiecke abgeschnitten. Berechne den Flächeninhalt der Figur.",
      [fit([...rectDash(), { k: "polygon", points: pts.map(P), fill: true }, ...labels, { k: "text", at: rp(add(P([W0 / 2, 0]), [0, 1.2])), text: `Rechteck ${u(W0, unit)} × ${u(H0, unit)}` }]),
        tbl(null, [
          [["Rechteck"], [nu(R, U2)]],
          [["Dreiecke zusammen"], [nu(T, U2, [mk(clean(2 * T), "Jedes Eckdreieck ist ein halbes Rechteck: teile durch 2.")], { decimal: true })]],
          [["Figur"], [nu(A, U2, [mk(R, "Ziehe die Dreiecke noch ab."), mk(clean(R - 2 * T), "Die Eckdreiecke sind nur halb so groß wie die Rechtecke aus ihren Katheten.")], { decimal: true })]],
        ])],
      "Welche beiden Seiten bilden an jeder abgeschnittenen Ecke den rechten Winkel?",
      `${u(W0, unit)} · ${u(H0, unit)} = ${u(R, U2)}; Dreiecke ${cut.map((k) => `${u(k.p, unit)} · ${u(k.q, unit)} : 2`).join(" + ")} = ${u(T, U2)}; ${u(R, U2)} − ${u(T, U2)} = ${u(A, U2)}`,
      [W("Rechteck", "Ergänzen zum Rechteck.", [`${u(W0, unit)} · ${u(H0, unit)} = ${u(R, U2)}`]), W("Eckdreiecke", "Jedes ist ein halbes Rechteck.", [`${cut.map((k) => `${u(k.p, unit)} · ${u(k.q, unit)} : 2`).join(" + ")} = ${u(T, U2)}`]), W("Abziehen", "", [`${u(R, U2)} − ${u(T, U2)} = ${u(A, U2)}`])]), hintRetry: clean(tris[0]) === A ? `Zähle bei jedem Eckdreieck die beiden Katheten. Rechne dann Rechteck minus Dreiecke.` : `Ein Eckdreieck hat ${u(cut[0].p, unit)} · ${u(cut[0].q, unit)} : 2 = ${u(tris[0], U2)}. Rechne die anderen genauso.` }],
  };
}

// vieleckfl-gitter ---------------------------------------------------------------------------------------

function vieleckGitter(level: Level, rng: Rng): Draft {
  const cap = "1 Kästchen = 1 Flächeneinheit (FE)";
  if (level === 1) {
    // Viereck mit zwei achsenparallelen Seiten (unten waagerecht, links senkrecht)
    const w = randInt(rng, 4, 9), h = randInt(rng, 3, 7), x = randInt(rng, 1, w - 1);
    const P: Pt[] = [[0, h], [w, h], [x, 0], [0, 0]];
    const A = shoelace(P);
    const tr = randInt(rng, 0, 3);
    const Q = P.map(([a, b]) => (tr === 1 ? [w - a, b] : tr === 2 ? [a, h - b] : tr === 3 ? [w - a, h - b] : [a, b]) as Pt);
    return {
      steps: [{ ...st("Bestimme den Flächeninhalt des Vierecks.", [gridOf([{ points: Q }], { caption: cap }), text("A = ", nu(A, "FE", [mk(w * h, "Das ist das umschließende Rechteck. Ein Dreieck gehört nicht dazu.")], { decimal: true }))],
        "Welche senkrechte Linie teilt das Viereck in ein Rechteck und ein Dreieck?", `Rechteck ${u(x, "LE")} · ${u(h, "LE")} = ${u(x * h, "FE")}, Dreieck ${u(w - x, "LE")} · ${u(h, "LE")} : 2 = ${u(((w - x) * h) / 2, "FE")}; zusammen ${u(A, "FE")}`,
        [W("Zerlegen", "Rechteck und rechtwinkliges Dreieck.", [`${u(x, "LE")} · ${u(h, "LE")} = ${u(x * h, "FE")}`, `${u(w - x, "LE")} · ${u(h, "LE")} : 2 = ${u(((w - x) * h) / 2, "FE")}`]), W("Addieren", "", [`${u(x * h, "FE")} + ${u(((w - x) * h) / 2, "FE")} = ${u(A, "FE")}`])]), hintRetry: `Das Rechteck ist ${u(x, "LE")} · ${u(h, "LE")} = ${u(clean(x * h), "FE")} groß. Was rechnest du mit dem Dreieck daneben?` }],
    };
  }
  if (level === 2) {
    const Wd = randInt(rng, 5, 9), H = randInt(rng, 4, 8);
    const x1 = randInt(rng, 1, Wd - 1), y2 = randInt(rng, 1, H - 1), x3 = randInt(rng, 1, Wd - 1), y4 = randInt(rng, 1, H - 1);
    const P: Pt[] = [[x1, 0], [Wd, y2], [x3, H], [0, y4]];
    const A = shoelace(P), R = Wd * H, T = clean(R - A), tri = clean((x1 * y4) / 2), triKey = String(tri).replace(".", "");
    return {
      steps: [{ ...st("Bestimme den Flächeninhalt mit dem umschreibenden Rechteck.",
        [gridOf([{ points: P }], { caption: cap, lines: [{ from: [0, 0], to: [Wd, 0], dashed: true, color: "muted" }, { from: [Wd, 0], to: [Wd, H], dashed: true, color: "muted" }, { from: [Wd, H], to: [0, H], dashed: true, color: "muted" }, { from: [0, H], to: [0, 0], dashed: true, color: "muted" }] }),
          tbl(null, [[["Rechteck"], [nu(R, "FE")]], [["vier Eckdreiecke"], [nu(T, "FE", [mk(2 * T, "Jedes Eckdreieck ist ein halbes Rechteck.")], { decimal: true })]], [["Viereck"], [nu(A, "FE", [mk(R, "Ziehe die Eckdreiecke ab.")], { decimal: true })]]])],
        "Welche 4 Dreiecke liegen zwischen Viereck und Rechteck? Zähle bei jedem die beiden kurzen Seiten.",
        `${u(Wd, "LE")} · ${u(H, "LE")} = ${u(R, "FE")}; Dreiecke ${u(T, "FE")}; ${u(R, "FE")} − ${u(T, "FE")} = ${u(A, "FE")}`,
        [W("Rechteck", "", [`${u(Wd, "LE")} · ${u(H, "LE")} = ${u(R, "FE")}`]), W("Eckdreiecke", "", [`${u(x1, "LE")} · ${u(y4, "LE")} : 2 + ${u(Wd - x1, "LE")} · ${u(y2, "LE")} : 2 + ${u(Wd - x3, "LE")} · ${u(H - y2, "LE")} : 2 + ${u(x3, "LE")} · ${u(H - y4, "LE")} : 2 = ${u(T, "FE")}`]), W("Abziehen", "", [`${u(R, "FE")} − ${u(T, "FE")} = ${u(A, "FE")}`])]), hintRetry: [R, T, A].some((v) => clean(v) === tri || String(clean(v)) === triKey) ? `Das umschreibende Rechteck ist ${u(Wd, "LE")} · ${u(H, "LE")} groß. Ziehe die vier halben Rechtecke an den Ecken ab.` : `Das Eckdreieck unten links hat ${u(x1, "LE")} · ${u(y4, "LE")} : 2 = ${u(tri, "FE")}. Rechne die anderen drei ebenso.` }],
    };
  }
  // Stufe 3: Fünfeck mit einspringender Ecke
  const Wd = randInt(rng, 6, 10), H = randInt(rng, 5, 8);
  const t0 = randInt(rng, 0, 3), px = randInt(rng, 2, Wd - 2), py = randInt(rng, 2, H - 2);
  const P: Pt[] = [[0, t0], [Wd, 0], [Wd, H], [px, py], [0, H]];
  const A = shoelace(P);
  const mirror = chance50(rng);
  const Q = P.map(([x, y]) => (mirror ? [Wd - x, y] : [x, y]) as Pt);
  return {
    steps: [{ ...st("Bestimme den Flächeninhalt des Fünfecks.", [gridOf([{ points: Q }], { caption: cap }), text("A = ", nu(A, "FE", [mk(Wd * H, "Das ist das ganze Rechteck. Die Dreiecke am Rand gehören nicht dazu.")], { decimal: true }))],
      "Welche Dreiecke liegen außerhalb des Fünfecks? Achte auch auf die Einbuchtung.",
      `Rechteck ${u(Wd, "LE")} · ${u(H, "LE")} = ${u(Wd * H, "FE")}; abziehen ${t0 ? `${u(Wd, "LE")} · ${u(t0, "LE")} : 2 = ${u((Wd * t0) / 2, "FE")} und ` : ""}${u(Wd, "LE")} · ${u(H - py, "LE")} : 2 = ${u((Wd * (H - py)) / 2, "FE")}; A = ${u(A, "FE")}`,
      [W("Rechteck", "", [`${u(Wd, "LE")} · ${u(H, "LE")} = ${u(Wd * H, "FE")}`]), W("Abziehen", "Dreieck(e) außerhalb der Figur.", [...(t0 ? [`${u(Wd, "LE")} · ${u(t0, "LE")} : 2 = ${u((Wd * t0) / 2, "FE")}`] : []), `${u(Wd, "LE")} · ${u(H - py, "LE")} : 2 = ${u((Wd * (H - py)) / 2, "FE")}`]), W("Ergebnis", "", [`A = ${u(A, "FE")}`])]), hintRetry: `Das Rechteck ist ${u(Wd, "LE")} · ${u(H, "LE")} = ${u(clean(Wd * H), "FE")} groß. Welche Dreiecke musst du davon abziehen?` }],
  };
}

// vieleckfl-grundriss ---------------------------------------------------------------------------------------

const ROOMS = [["Wohnzimmer", "Küche"], ["Kinderzimmer", "Spielzimmer"], ["Schlafzimmer", "Flur"], ["Arbeitszimmer", "Abstellraum"], ["Wohnzimmer", "Esszimmer"], ["Klassenraum", "Gruppenraum"]];

function vieleckGrundriss(level: Level, rng: Rng): Draft {
  const [r1, r2] = pick(rng, ROOMS);
  const half = (lo: number, hi: number) => clean(randInt(rng, lo * 2, hi * 2) / 2);
  if (level === 1) {
    const school = r1 === "Klassenraum";
    const d = school ? half(6, 8) : half(3, 5.5), w1 = school ? half(7, 9) : half(3.5, 6), w2 = school ? half(3, 5) : half(2, 4);
    const A1 = clean(w1 * d), A2 = clean(w2 * d);
    const s = scaleFor(w1 + w2, 10);
    const P = (x: number, y: number): Pt => rp([x * s, y * s]);
    const items: FigureItem[] = [
      { k: "polygon", points: [P(0, 0), P(w1, 0), P(w1, d), P(0, d)], label: "A", sideLabels: [u(w1, "m"), null, null, u(d, "m")] },
      { k: "polygon", points: [P(w1, 0), P(w1 + w2, 0), P(w1 + w2, d), P(w1, d)], label: "B", sideLabels: [u(w2, "m"), u(d, "m"), null, null] },
    ];
    return {
      context: r1,
      steps: [st("Berechne die Flächen der beiden Räume und die Gesamtfläche.",
        [fit(items), tbl([["Raum"], ["Fläche"]], [[[`A: ${r1}`], [nu(A1, "m²")]], [[`B: ${r2}`], [nu(A2, "m²")]], [["zusammen"], [nu(clean(A1 + A2), "m²", [mk(clean((w1 + w2) * 2 * d), "Beide Räume sind gleich tief – rechne nicht doppelt.")])]]])],
        "Welche Länge und welche Breite hat Raum A, welche Raum B?", `${u(w1, "m")} · ${u(d, "m")} = ${u(A1, "m²")}; ${u(w2, "m")} · ${u(d, "m")} = ${u(A2, "m²")}; zusammen ${u(A1 + A2, "m²")}`,
        [W(r1, "", [`${u(w1, "m")} · ${u(d, "m")} = ${u(A1, "m²")}`]), W(r2, "", [`${u(w2, "m")} · ${u(d, "m")} = ${u(A2, "m²")}`]), W("Zusammen", "", [`${u(A1, "m²")} + ${u(A2, "m²")} = ${u(A1 + A2, "m²")}`])])],
    };
  }
  if (level === 2) {
    // Raum mit Schräge (Trapez) neben einem Rechteck
    const school = r1 === "Klassenraum";
    const d = school ? randInt(rng, 6, 8) : randInt(rng, 4, 6), w1 = school ? half(7, 9) : half(3, 5), a = school ? half(4, 6) : half(3, 5), c = clean(a - half(1, 2));
    const A1 = clean(w1 * d), A2 = clean(((a + c) * d) / 2);
    const s = scaleFor(w1 + a, 10);
    const P = (x: number, y: number): Pt => rp([x * s, y * s]);
    const items: FigureItem[] = [
      { k: "polygon", points: [P(0, 0), P(w1, 0), P(w1, d), P(0, d)], label: "A", sideLabels: [u(w1, "m"), null, null, u(d, "m")] },
      { k: "polygon", points: [P(w1, 0), P(w1 + c, 0), P(w1 + a, d), P(w1, d)], label: "B", sideLabels: [u(c, "m"), null, u(a, "m"), null] },
      { k: "right-angle", at: P(w1, 0), a: P(w1 + 1, 0), b: P(w1, 1) },
    ];
    return {
      context: r1,
      steps: [{ ...st(`Der Raum B („${r2}“) hat eine schräge Wand. Berechne die Flächen.`,
        [fit(items), tbl([["Raum"], ["Fläche"]], [[[`A: ${r1}`], [nu(A1, "m²")]], [[`B: ${r2}`], [nu(A2, "m²", trapMistakes(a, c, d), { decimal: true })]], [["zusammen"], [nu(clean(A1 + A2), "m²", [], { decimal: true })]]])],
        `Welche beiden Seiten von „${r2}“ sind parallel? Welchen Abstand haben sie?`,
        `${u(w1, "m")} · ${u(d, "m")} = ${u(A1, "m²")}; (${u(a, "m")} + ${u(c, "m")}) · ${u(d, "m")} : 2 = ${u(A2, "m²")}; zusammen ${u(A1 + A2, "m²")}`,
        [W(r1, "Rechteck.", [`${u(w1, "m")} · ${u(d, "m")} = ${u(A1, "m²")}`]), W(r2, "Trapez mit h = Raumtiefe.", [`(${u(a, "m")} + ${u(c, "m")}) · ${u(d, "m")} : 2 = ${u(A2, "m²")}`]), W("Zusammen", "", [`${u(A1, "m²")} + ${u(A2, "m²")} = ${u(A1 + A2, "m²")}`])]), hintRetry: `Addiere bei Raum B zuerst a und c: ${u(a, "m")} + ${u(c, "m")} = ${u(clean(a + c), "m")}. Was machst du dann mit der Raumtiefe ${u(d, "m")}?` }],
    };
  }
  // Stufe 3: fehlende Maße erschließen
  const Wt = half(7, 10), w1 = half(3.5, 5), H = half(5, 7), h2 = half(2.5, H - 1.5);
  const w2 = clean(Wt - w1), h3 = clean(H - h2);
  const [rA, rB, rC] = ["Wohnzimmer", pick(rng, ["Kinderzimmer", "Schlafzimmer", "Arbeitszimmer"]), pick(rng, w2 * h3 <= 10 ? ["Bad", "Küche", "Flur"] : ["Küche", "Esszimmer", "Gästezimmer"])];
  const s = scaleFor(Math.max(Wt, H), 10);
  const P = (x: number, y: number): Pt => rp([x * s, y * s]);
  const items: FigureItem[] = [
    { k: "polygon", points: [P(0, 0), P(w1, 0), P(w1, H), P(0, H)], label: "A", sideLabels: [null, null, u(w1, "m"), u(H, "m")] },
    { k: "polygon", points: [P(w1, 0), P(Wt, 0), P(Wt, h2), P(w1, h2)], label: "B", sideLabels: [null, u(h2, "m"), null, null] },
    { k: "polygon", points: [P(w1, h2), P(Wt, h2), P(Wt, H), P(w1, H)], label: "C" },
    { k: "segment", from: rp(add(P(0, 0), [0, -0.9])), to: rp(add(P(Wt, 0), [0, -0.9])), label: u(Wt, "m"), color: "muted" },
  ];
  const AC = clean(w2 * h3);
  return {
    context: "fehlende-masse",
    steps: [{ ...st(`Bestimme die fehlenden Maße, die Fläche von Raum C („${rC}“) und die Fläche der ganzen Wohnung.`,
      [fit(items), tbl(null, [
        [[`Breite von C`], [nu(w2, "m", [mk(Wt, `Das ist die ganze Breite. Ziehe die Breite von A (${rA}) ab.`)], { decimal: true })]],
        [[`Tiefe von C`], [nu(h3, "m", [mk(h2, `Das ist die Tiefe von „${rB}“.`)], { decimal: true })]],
        [[`Fläche von C`], [nu(AC, "m²", [], { decimal: true })]],
        [["ganze Wohnung"], [nu(clean(Wt * H), "m²", [], { decimal: true })]],
      ])],
      `Die ganze Wohnung ist ${u(Wt, "m")} breit und ${u(H, "m")} tief. Welche Breite und Tiefe fehlen für Raum C?`,
      `${u(Wt, "m")} − ${u(w1, "m")} = ${u(w2, "m")}; ${u(H, "m")} − ${u(h2, "m")} = ${u(h3, "m")}; ${u(w2, "m")} · ${u(h3, "m")} = ${u(AC, "m²")}; Wohnung ${u(Wt, "m")} · ${u(H, "m")} = ${u(Wt * H, "m²")}`,
      [W("Breite", "Gesamtbreite minus Wohnzimmer.", [`${u(Wt, "m")} − ${u(w1, "m")} = ${u(w2, "m")}`]), W("Tiefe", "Gesamttiefe minus " + rB + ".", [`${u(H, "m")} − ${u(h2, "m")} = ${u(h3, "m")}`]), W("Flächen", "", [`${u(w2, "m")} · ${u(h3, "m")} = ${u(AC, "m²")}`, `${u(Wt, "m")} · ${u(H, "m")} = ${u(Wt * H, "m²")}`])]), hintRetry: `Breite von C: ${u(Wt, "m")} − ${u(w1, "m")}. Tiefe von C: ${u(H, "m")} − ${u(h2, "m")}.` }],
  };
}

// vieleckfl-raute-drachen -------------------------------------------------------------------------------------

function rauteDrachen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const U2 = unit + "²";
  const kite = level === 2 || (level === 3 && chance50(rng));
  const e = randInt(rng, 5, 14), f = intNot(rng, 3, 12, [e]);
  if ((e * f) % 2 && level !== 2) return rauteDrachen(level, rng);
  const t = kite ? pick(rng, [0.25, 0.3, 0.35]) : 0.5; // Schnittpunkt auf e
  const s = scaleFor(Math.max(e, f), 9);
  const top: Pt = [0, 0], bot: Pt = [0, e * s], M: Pt = [0, e * s * t], L: Pt = [(-f * s) / 2, M[1]], R: Pt = [(f * s) / 2, M[1]];
  const P = [top, R, bot, L].map(rp);
  const A = clean((e * f) / 2);
  const name = kite ? "Drachenviereck" : "Raute";
  const fig = (eL: string, fL: string) => fit([{ k: "polygon", points: P, fill: true }, { k: "segment", from: rp(top), to: rp(bot), dashed: true, color: "accent", label: eL }, { k: "segment", from: rp(L), to: rp(R), dashed: true, color: "accent", label: fL }, { k: "right-angle", at: rp(M), a: rp(R), b: rp(bot) }]);
  const mistakes = [mk(e * f, "Das umschließende Rechteck ist doppelt so groß: teile durch 2."), mk(clean(e + f), "Multipliziere die Diagonalen."), mk(clean((e * f) / 4), "Nur einmal durch 2 teilen.")];
  if (level < 3) {
    return {
      context: name,
      steps: [{ ...st(`Berechne den Flächeninhalt der ${name === "Raute" ? "Raute" : "Drachenfigur"} aus den Diagonalen.`,
        [fig("e", "f"), text(`e = ${u(e, unit)}, f = ${u(f, unit)}`), text("A = e · f : 2 = ", nu(A, U2, mistakes, { decimal: true }))],
        `Welche Diagonalen haben die Längen ${u(e, unit)} und ${u(f, unit)}? Wie viele Dreiecke entstehen daraus?`, `A = ${u(e, unit)} · ${u(f, unit)} : 2 = ${u(A, U2)}`,
        [W("Idee", "Die Diagonalen zerlegen die Figur in Dreiecke; zusammen die Hälfte des Rechtecks e · f.", ["A = e · f : 2"]), W("Rechnen", "", [`A = ${u(e, unit)} · ${u(f, unit)} : 2 = ${u(A, U2)}`])]), hintRetry: `e · f = ${u(e, unit)} · ${u(f, unit)} = ${u(clean(e * f), U2)}. Was machst du mit diesem Ergebnis?` }],
    };
  }
  return {
    context: name,
    steps: [{ ...st(`${name === "Raute" ? "Eine Raute" : "Ein Drachenviereck"} hat den Flächeninhalt ${u(A, U2)} und die Diagonale e = ${u(e, unit)}. Berechne f.`,
      [fig("e", "f"), text(`e = ${u(e, unit)}`), text("f = ", nu(f, unit, [mk(clean(A / e), "Verdopple A zuerst: e · f = 2 · A."), mk(clean(2 * A * e), "Teile durch e.")]))],
      `A = ${u(A, U2)} ist die Hälfte von e · f. Wie groß ist e · f, und was folgt für f?`, `f = 2 · ${u(A, U2)} : ${u(e, unit)} = ${u(f, unit)}`,
      [W("Umstellen", "A = e · f : 2, also f = 2 · A : e."), W("Rechnen", "", [`f = 2 · ${u(A, U2)} : ${u(e, unit)} = ${u(2 * A, U2)} : ${u(e, unit)} = ${u(f, unit)}`])]), hintRetry: clean(f) === clean(2 * A) ? `Verdopple A. Durch welche Länge teilst du diesen Wert?` : `e · f = ${u(clean(2 * A), U2)}. Durch welche Länge teilst du diesen Wert?` }],
  };
}

// vieleckfl-annaehern -------------------------------------------------------------------------------------------

/** krummliniger Umriss (See, Blatt) auf Kästchenpapier: Vieleck mit vielen Ecken */
function blob(rng: Rng, cols: number, rows: number): Pt[] {
  const cx = cols / 2 + (rng() - 0.5), cy = rows / 2 + (rng() - 0.5);
  const R = Math.min(cols, rows) / 2 - 1.3;
  const a1 = 0.08 + rng() * 0.1, a2 = 0.05 + rng() * 0.08, a3 = rng() * 0.05, p1 = rng() * 6.28, p2 = rng() * 6.28, p3 = rng() * 6.28;
  const sx = 1 + (cols - rows) / Math.max(cols, rows) * 0.8;
  return Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * 2 * Math.PI;
    const r = R * (1 + a1 * Math.cos(t - p1) + a2 * Math.cos(2 * t - p2) + a3 * Math.cos(3 * t - p3));
    return rp([cx + r * Math.cos(t) * sx, cy + r * Math.sin(t)]);
  });
}

/** Kästchen-Anteile: Kästchen ohne Randdurchgang sind ganz innen/außen, sonst 12 × 12 Stichproben */
function cellCover(poly: Pt[], cols: number, rows: number): number[][] {
  const touched = new Set<string>();
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const steps = Math.ceil(dist(a, b) * 8) + 1;
    for (let k = 0; k <= steps; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / steps, y = a[1] + ((b[1] - a[1]) * k) / steps;
      touched.add(`${Math.floor(x)},${Math.floor(y)}`);
    }
  }
  const out: number[][] = [];
  for (let y = 0; y < rows; y++) {
    out.push([]);
    for (let x = 0; x < cols; x++) {
      if (!touched.has(`${x},${y}`)) { out[y].push(insideP(poly, [x + 0.5, y + 0.5]) ? 1 : 0); continue; }
      let n = 0;
      for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (insideP(poly, [x + (i + 0.5) / 12, y + (j + 0.5) / 12])) n++;
      out[y].push(n / 144);
    }
  }
  return out;
}

function insideP(points: readonly Pt[], [px, py]: Pt): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function vieleckAnnaehern(level: Level, rng: Rng): Draft {
  const cols = randInt(rng, 11, 14), rows = randInt(rng, 9, 11);
  let poly: Pt[] = [], cov: number[][] = [];
  for (let i = 0; i < 15; i++) {
    poly = blob(rng, cols, rows);
    cov = cellCover(poly, cols, rows);
    const bad = cov.flat().some((c) => (c > 0 && c < 0.03) || (c > 0.97 && c < 1));
    if (!bad) break;
  }
  const full = cov.flat().filter((c) => c >= 1).length;
  const part = cov.flat().filter((c) => c > 0 && c < 1).length;
  const area = shoelace(poly);
  const kind = pick(rng, [
    { ctx: "see", what: "einen See in der Lüneburger Heide", scales: [{ side: "50 m", per: 2500, unit: "m²", lin: 50 }, { side: "100 m", per: 1, unit: "ha", lin: 0 }, { side: "200 m", per: 4, unit: "ha", lin: 0 }] },
    { ctx: "blatt", what: "ein Blatt", scales: [{ side: "5 mm", per: 0.25, unit: "cm²", lin: 0.5 }, { side: "2 cm", per: 4, unit: "cm²", lin: 2 }] },
    { ctx: "teich", what: "einen Teich im Stadtpark", scales: [{ side: "2 m", per: 4, unit: "m²", lin: 2 }, { side: "5 m", per: 25, unit: "m²", lin: 5 }] },
    { ctx: "wald", what: "ein Waldstück im Harz", scales: [{ side: "100 m", per: 1, unit: "ha", lin: 0 }, { side: "200 m", per: 4, unit: "ha", lin: 0 }, { side: "50 m", per: 2500, unit: "m²", lin: 50 }] },
    { ctx: "insel", what: "eine kleine Nordseeinsel", scales: [{ side: "200 m", per: 4, unit: "ha", lin: 0 }, { side: "500 m", per: 25, unit: "ha", lin: 0 }] },
    { ctx: "pfuetze", what: "eine große Pfütze auf dem Schulhof", scales: [{ side: "10 cm", per: 100, unit: "cm²", lin: 10 }, { side: "20 cm", per: 400, unit: "cm²", lin: 20 }] },
  ]);
  const grid = (lines?: { from: Pt; to: Pt; dashed?: boolean; color?: "accent" | "muted" | "coral" }[]): Content => ({ t: "grid", cols, rows, polygons: [{ points: poly }], ...(lines ? { lines } : {}), caption: "1 Kästchen = 1 Flächeneinheit (FE)" });
  if (level === 1) {
    const est = clean(full + part / 2);
    const tol = Math.max(2, Math.round(est * 0.1));
    return {
      context: kind.ctx,
      steps: [st(`Die Figur zeigt ${kind.what}. Schätze den Flächeninhalt: Zähle volle Kästchen ganz und angeschnittene als halbe.`,
        [grid(), tbl(null, [
          [["volle Kästchen"], [nu(full, "", [], { tolerance: 2 })]],
          [["angeschnittene Kästchen"], [nu(part, "", [], { tolerance: 3 })]],
          [["Schätzwert"], [nu(est, "FE", [mk(full + part, "Angeschnittene Kästchen zählen nur halb."), mk(full, "Die angeschnittenen Kästchen gehören auch dazu – als halbe.")].filter((m) => Math.abs(m.value - est) > tol), { tolerance: tol, decimal: true })]],
        ])],
        "Volle Kästchen zählen ganz, angeschnittene halb: volle + angeschnittene : 2.",
        `etwa ${full} volle und ${part} angeschnittene Kästchen: ${u(full, "FE")} + ${u(part, "FE")} : 2 ≈ ${u(est, "FE")} (genauer Wert etwa ${fmt(Math.round(area))} FE)`,
        [W("Zählen", "Volle und angeschnittene Kästchen getrennt zählen.", [`${full} volle, ${part} angeschnittene`]), W("Schätzen", "Angeschnittene als halbe.", [`${u(full, "FE")} + ${u(part, "FE")} : 2 ≈ ${u(est, "FE")}`])])],
    };
  }
  if (level === 2) {
    // Vieleck mit Ecken auf Gitterpunkten, das den Umriss annähert
    const c = centroid(poly);
    const n = pick(rng, [6, 7, 8]);
    const start = rng() * 6.28;
    const verts: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const t = start + (i / n) * 2 * Math.PI;
      // Randpunkt in Richtung t: nächster Umrisspunkt
      const best = poly.reduce((b, p) => { const a = Math.atan2(p[1] - c[1], p[0] - c[0]); const d = Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))); return d < b.d ? { p, d } : b; }, { p: poly[0], d: 9 }).p;
      const g: Pt = [Math.round(best[0]), Math.round(best[1])];
      if (!verts.some((v) => v[0] === g[0] && v[1] === g[1])) verts.push(g);
    }
    const A = shoelace(verts);
    const scale = pick(rng, kind.scales);
    const real = clean(A * scale.per);
    return {
      context: kind.ctx,
      intro: [text(`${["blatt", "pfuetze"].includes(kind.ctx) ? "Die Zeichnung" : "Die Karte"} zeigt ${kind.what}. Das gestrichelte Vieleck nähert den Umriss an. Maßstab: 1 Kästchenlänge ≙ ${scale.side}${scale.unit === "ha" ? " (1 ha = 10 000 m²)" : ""}.`)],
      steps: [st(`Berechne den Flächeninhalt des Vielecks in Kästchen und dann in Wirklichkeit (in ${scale.unit}).`,
        [grid(verts.map((v, i) => ({ from: v, to: verts[(i + 1) % verts.length], dashed: true, color: "coral" as const }))),
          text("Vieleck: ", nu(A, "Kästchen", [], { decimal: true }), "      Wirklichkeit: ", nu(real, scale.unit, scale.lin ? [mk(clean(A * scale.lin), "Ein Kästchen ist ein Quadrat: Umrechnen mit Seite mal Seite.")] : [], { decimal: true }))],
        "Zerlege das Vieleck in Rechtecke und Dreiecke oder ergänze es zu einem Rechteck. Ein Kästchen ist in Wirklichkeit ein Quadrat mit der Seite " + scale.side + ".",
        `Vieleck ${fmt(A)} Kästchen; 1 Kästchen ≙ ${scale.side} · ${scale.side} = ${fmt(scale.per)} ${scale.unit}; ${fmt(A)} · ${u(scale.per, scale.unit)} = ${u(real, scale.unit)}`,
        [W("Vieleck", "Zerlegen oder ergänzen und abziehen.", [`${fmt(A)} Kästchen`]), W("Maßstab", "Ein Kästchen in Wirklichkeit.", [`${scale.side} · ${scale.side} = ${u(scale.per, scale.unit)}`]), W("Umrechnen", "", [`${fmt(A)} · ${u(scale.per, scale.unit)} = ${u(real, scale.unit)}`])])],
    };
  }
  return {
    context: kind.ctx,
    steps: [st(`Die Figur zeigt ${kind.what}. Gib eine untere und eine obere Schranke für den Flächeninhalt an.`,
      [grid(), tbl(null, [
        [["untere Schranke (nur volle Kästchen)"], [nu(full, "FE", [mk(full + part, "Das ist die obere Schranke: alle berührten Kästchen.")], { tolerance: 2 })]],
        [["obere Schranke (alle Kästchen, die etwas vom Umriss enthalten)"], [nu(full + part, "FE", [mk(full, "Das ist die untere Schranke. Nimm alle angeschnittenen dazu.")], { tolerance: 2 })]],
      ])],
      "Welche Kästchen liegen ganz im Umriss, welche berührt der Rand nur? Zähle beide getrennt.",
      `${full} FE < A < ${full + part} FE (genauer Wert etwa ${fmt(Math.round(area))} FE)`,
      [W("Untere Schranke", "Nur volle Kästchen – die Fläche ist sicher größer.", [u(full, "FE")]), W("Obere Schranke", "Alle berührten Kästchen – die Fläche ist sicher kleiner.", [u(full + part, "FE")])])],
  };
}

// ===========================================================================
// 2.4 Prisma – Netz und Oberflächeninhalt

interface PrismDrawOpts {
  baseLabels?: (string | null | undefined)[];
  lenLabel?: string;
  fill?: boolean | "coral" | "accent" | "muted";
  grid?: boolean;
  projection?: { dx: number; dy: number };
  solidHidden?: "all" | number;
  extra?: (so: SolidOut, S: (x: number) => number) => FigureItem[];
  margin?: number;
}

/** Prisma im Schrägbild mit Beschriftungen; base in Maßzahlen (liegend: v nach oben; stehend: (x, z)), Maßstab s */
function prismDraw(base: Pt[], len: number, lying: boolean, s0: number, o: PrismDrawOpts = {}): { fig: Fig; so: SolidOut; items: FigureItem[] } {
  // passt ein Höhenmaß nicht an seine Höhe, die Tiefe kürzer andeuten (die Grundfläche wird im Bild größer)
  const g = globalThis as { __k8Fallback?: number };
  const muls = o.grid ? [1] : [1, 0.7, 0.5];
  let res: ReturnType<typeof prismDrawOnce> | null = null;
  for (const [i, mul] of muls.entries()) {
    const before = g.__k8Fallback ?? 0;
    res = prismDrawOnce(base, len, lying, s0, o, mul);
    if ((g.__k8Fallback ?? 0) === before || i === muls.length - 1) break;
    g.__k8Fallback = before;
  }
  return res!;
}

function prismDrawOnce(base: Pt[], len: number, lying: boolean, s0: number, o: PrismDrawOpts, mul: number): { fig: Fig; so: SolidOut; items: FigureItem[] } {
  // Skizzen (ohne Karo): Grundfläche immer gut 6 Kästchen groß (Platz für Maße IN der Fläche), Tiefe nur angedeutet
  // (höchstens 1,3-mal so lang wie die Grundfläche); auf Karo bleibt es maßstäblich
  const ext = Math.max(...base.map((p) => p[0])) - Math.min(...base.map((p) => p[0])), ext2 = Math.max(...base.map((p) => p[1])) - Math.min(...base.map((p) => p[1]));
  const s = o.grid ? s0 : 6.5 / Math.max(ext, ext2 * 1.1);
  const lenDraw = o.grid ? clean(len * s) : clean(Math.min(8.5, Math.max(3, len * s)) * mul);
  const B = base.map(([x, y]) => [clean(x * s), clean(y * s)] as Pt);
  const solidOpts = { fillBase: o.fill ?? true, ...(o.projection ? { projection: o.projection } : {}), ...(o.solidHidden !== undefined ? { solidHidden: o.solidHidden } : {}) };
  // Tiefe notfalls strecken, damit keine Kanten zusammenfallen
  const { so, len: L } = o.grid ? { so: prismSolid(B, lenDraw, lying, solidOpts), len: lenDraw } : prismSketch(B, lenDraw, lying, solidOpts);
  const items = [...so.items];
  const n = B.length;
  const to3 = ([a, b]: Pt, w: number): V3 => (lying ? [a, b, w] : [a, w, b]);
  const faceC = centroid(B.map((p) => so.P(to3(p, 0))));
  const depthDir: Pt = [so.P([0, 0, 1])[0] - so.P([0, 0, 0])[0], so.P([0, 0, 1])[1] - so.P([0, 0, 0])[1]];
  const labels: LabelCand[] = [];
  // Maße an die gezeichnete Kante hängen: fit setzt sie dann neben genau diese Kante (näher an ihr als an jeder anderen)
  const near = (x: Pt, y: Pt) => Math.abs(x[0] - y[0]) < 1e-3 && Math.abs(x[1] - y[1]) < 1e-3;
  const attachTo = (p: Pt, q: Pt, text: string, away: Pt) => {
    const seg = items.find((it) => it.k === "segment" && !it.dashed && !it.label && ((near(it.from, p) && near(it.to, q)) || (near(it.from, q) && near(it.to, p))));
    if (seg && seg.k === "segment") seg.label = text;
    else labels.push({ text, cands: sideCands(p, q, away, text) });
  };
  if (o.lenLabel) {
    let k = 0;
    for (let i = 1; i < n; i++) {
      const [x, y] = B[i], [bx, by] = B[k];
      if (lying ? x - 0.01 * y > bx - 0.01 * by : y - 0.01 * x < by - 0.01 * bx) k = i;
    }
    attachTo(so.P(to3(B[k], 0)), so.P(to3(B[k], L)), o.lenLabel, so.center);
  }
  (o.baseLabels ?? []).forEach((lbl, i) => {
    if (!lbl) return;
    attachTo(so.P(to3(B[i], 0)), so.P(to3(B[(i + 1) % n], 0)), lbl, faceC);
  });
  void depthDir;
  if (o.extra) {
    for (const it of o.extra(so, (x) => clean(x * s))) {
      if (it.k === "text") { const a = it.at; labels.push({ text: it.text, cands: [a, [a[0] + 0.5, a[1]], [a[0] - 0.5, a[1]], [a[0], a[1] + 0.5], [a[0], a[1] - 0.5], [a[0] + 1, a[1]], [a[0] - 1, a[1]]] }); }
      else items.push(it);
    }
  }
  items.push(...placeLabels(labels, items));
  // h heißt im Prisma die Prismenhöhe – ein ausweichendes Grundflächen-Höhenmaß bekommt deshalb einen eigenen Namen
  const hName = base.length === 3 ? "Dreieckshöhe" : base.length === 4 ? "Trapezhöhe" : "Dachhöhe";
  const fig = fit(items, { margin: o.margin ?? 1.2, grid: o.grid, hName });
  return { fig, so, items };
}

/** Hilfslinie in der vorderen Grundfläche (liegendes Prisma): von (x, y) senkrecht auf y = 0, Akzentfarbe mit Winkel */
function auxDown(so: SolidOut, S: (x: number) => number, x: number, y: number, label: string, yBot = 0, side: 1 | -1 = 1): FigureItem[] {
  const top = so.P([S(x), S(y), 0]), bot = so.P([S(x), S(yBot), 0]);
  const other = so.P([S(x) + side, S(yBot), 0]);
  return [{ k: "segment", from: top, to: bot, color: "accent", label }, { k: "right-angle", at: bot, a: top, b: other }];
}

/** kleine Karte aus Figurelementen */
const card = (items: FigureItem[]): Content => fit(items, { margin: 0.6 });

/** Grundflächen-Formen (x, z bzw. v nach oben), ungefähr 4 Einheiten groß */
const SHAPES: Record<string, { name: string; n: number; make: (rng: Rng) => Pt[] }> = {
  tri: { name: "Dreieck", n: 3, make: (rng) => [[0, 0], [4, 0], [randInt(rng, 1, 3), randInt(rng, 2, 3)]] },
  rect: { name: "Viereck", n: 4, make: (rng) => { const w = randInt(rng, 3, 5), d = randInt(rng, 2, 3); return [[0, 0], [w, 0], [w, d], [0, d]]; } },
  trap: { name: "Viereck", n: 4, make: (rng) => { const a = randInt(rng, 4, 5), c = randInt(rng, 2, 3); const off = randInt(rng, 0, a - c); return [[0, 0], [a, 0], [off + c, 3], [off, 3]]; } },
  pent: { name: "Fünfeck", n: 5, make: (rng) => { const a0 = pick(rng, [-10, 0, 8, 15]); return [0, 72, 144, 216, 288].map((d) => rp([2 + 2 * Math.cos(((d + a0 - 90) * Math.PI) / 180), 1.9 + 1.9 * Math.sin(((d + a0 - 90) * Math.PI) / 180)])); } },
  hex: { name: "Sechseck", n: 6, make: (rng) => { const a0 = pick(rng, [10, 15, 20, 25]); return [0, 60, 120, 180, 240, 300].map((d) => rp([2 + 2 * Math.cos(((d + a0) * Math.PI) / 180), 1.8 + 1.8 * Math.sin(((d + a0) * Math.PI) / 180)])); } },
};
const SHAPE_NAMES = ["Dreieck", "Viereck", "Fünfeck", "Sechseck"];

/** Grundfläche, deren Prismen (Höhe/Lage je Eintrag) nicht entartet gezeichnet werden */
function goodBase(make: () => Pt[], views: [number, boolean][]): Pt[] {
  return retry(make, (b) => views.every(([h, lying]) => !degenerate(prismSolid(b, h, lying, {}))), 80);
}

// prisma-erkennen -------------------------------------------------------------------------------------------

type SolidCard = { card: Content; prism: boolean; msg: string; shape?: string; colored?: Content };

function prismCard(rng: Rng, key: keyof typeof SHAPES, lying: boolean): SolidCard {
  const sh = SHAPES[key];
  const base = sh.make(rng);
  const h = randInt(rng, 3, 5);
  // Schritt 1 ohne Färbung (sonst verrät das Grün die Prismen), Schritt 2 mit gefärbter Grundfläche
  const plain = prismSketch(base, h, lying, { fillBase: false });
  const colored = prismSketch(base, h, lying, { fillBase: true }).so;
  return { card: card(plain.so.items), prism: true, msg: "", shape: sh.name, colored: fit(colored.items) };
}

function otherCard(rng: Rng, kind: "pyr" | "cone" | "cyl" | "sphere" | "frustum" | "Lprism"): SolidCard {
  if (kind === "pyr") {
    const so = retry(() => pyramid(pick(rng, [SHAPES.rect.make(rng), SHAPES.tri.make(rng)]), randInt(rng, 4, 6), { fillFaces: false }), (x) => !degenerate(x), 80);
    return { card: card(so.items), prism: false, msg: "Eine Pyramide hat nur eine Grundfläche und eine Spitze – kein Prisma." };
  }
  if (kind === "cone") return { card: card([{ k: "solid", shape: "cone", at: [2.5, 6], r: 2, h: randInt(rng, 4, 5) }]), prism: false, msg: "Ein Kegel hat eine runde Grundfläche und eine Spitze – kein Prisma." };
  if (kind === "cyl") return { card: card([{ k: "solid", shape: "cylinder", at: [2.5, 6], r: 1.8, h: randInt(rng, 3, 5) }]), prism: false, msg: "Der Zylinder hat zwar zwei gleiche Grundflächen, aber sie sind Kreise, keine Vielecke. Er ist kein Prisma." };
  if (kind === "sphere") return { card: card([{ k: "solid", shape: "sphere", at: [2.5, 2.5], r: 2 }]), prism: false, msg: "Eine Kugel hat keine Grund- und Deckfläche." };
  if (kind === "frustum") return { card: card(retry(() => frustum(SHAPES.rect.make(rng).map(([x, z]) => [x * 1.2, z * 1.2] as Pt), pick(rng, [3, 3.5, 4]), pick(rng, [0.5, 0.6])), (x) => !degenerate(x), 80).items), prism: false, msg: "Grund- und Deckfläche sind verschieden groß, die Seitenkanten laufen zusammen – ein Pyramidenstumpf, kein Prisma." };
  const w = randInt(rng, 4, 5), h = randInt(rng, 3, 4);
  return { card: card(prismSketch(lBase(w, h, randInt(rng, 1, w - 2), randInt(rng, 1, h - 1)), randInt(rng, 3, 4), true, { fillBase: false }).so.items), prism: true, msg: "L" };
}

function prismaErkennen(level: Level, rng: Rng): Draft {
  const cards: SolidCard[] = [];
  const pKeys = shuffle(rng, ["tri", "rect", "trap", "pent", "hex"] as (keyof typeof SHAPES)[]);
  if (level === 1) {
    const nP = randInt(rng, 2, 3);
    for (let i = 0; i < nP; i++) cards.push(prismCard(rng, pKeys[i], false));
    for (const k of sample(rng, ["pyr", "cone", "pyr", "sphere"] as const, 5 - nP)) cards.push(otherCard(rng, k));
  } else if (level === 2) {
    const nP = randInt(rng, 2, 3);
    for (let i = 0; i < nP; i++) cards.push(prismCard(rng, pKeys[i], i === 0 || chance50(rng)));
    for (const k of sample(rng, ["cyl", "cone", "pyr", "cyl"] as const, 5 - nP)) cards.push(otherCard(rng, k));
  } else {
    cards.push(otherCard(rng, "Lprism"), otherCard(rng, "frustum"));
    cards.push(prismCard(rng, pKeys[0], chance50(rng)));
    for (const k of sample(rng, ["cyl", "pyr", "cone"] as const, 2)) cards.push(otherCard(rng, k));
  }
  const mixed = shuffle(rng, cards);
  const names = ["A", "B", "C", "D", "E"];
  const node: Content = { t: "choice", options: names, answer: mixed.flatMap((c, i) => (c.prism ? [i] : [])), multiple: true, cards: mixed.map((c) => c.card), mistakes: mixed.flatMap((c, i) => (c.prism ? [{ option: i, message: c.msg === "L" ? "Auch dieser Körper ist ein Prisma: zwei gleiche L-förmige Flächen, verbunden durch Rechtecke." : "Dieser Körper ist auch ein Prisma: zwei gleiche, parallele Vielecke und Rechtecke als Seitenflächen." }] : [{ option: i, message: c.msg }])) };
  const steps = [st("Welche Körper sind Prismen? Wähle alle.", [node],
    "Welche Körper haben zwei gleiche Vieleck-Flächen, die parallel zueinander liegen?",
    `Prismen: ${mixed.flatMap((c, i) => (c.prism ? [names[i]] : [])).join(", ")}.`,
    [W("Merkmale", "Zwei deckungsgleiche, parallele Vielecke und Rechtecke als Seitenflächen."), W("Prüfen", "Spitzen, runde Flächen oder verschieden große Grundflächen passen nicht.", [`Prismen: ${mixed.flatMap((c, i) => (c.prism ? [names[i]] : [])).join(", ")}`])])];
  const withShape = mixed.map((c, i) => ({ c, i })).filter(({ c }) => c.prism && c.shape);
  const target = pick(rng, withShape);
  steps.push(st(`Welche Form hat die Grundfläche von Körper ${names[target.i]}? Sie ist hier grün gefärbt.`, [target.c.colored!, choiceWith(rng, target.c.shape!, SHAPE_NAMES.filter((x) => x !== target.c.shape).map((x) => ({ option: x, message: "Zähle die Ecken der Grundfläche (grün)." })))],
    `Wie viele Ecken hat die grüne Fläche von Körper ${names[target.i]}?`, `Die Grundfläche von ${names[target.i]} ist ein ${target.c.shape}.`,
    [W("Grundfläche finden", "Die grün gefärbte Fläche (und die gegenüberliegende)."), W("Ecken zählen", "", [target.c.shape!])]));
  return { steps };
}

// prisma-eigenschaften -------------------------------------------------------------------------------------------

function prismaEigenschaften(level: Level, rng: Rng): Draft {
  const row = (n: number, name: string, gaps: boolean[]): Inline[][] => [[name], ...[2 * n, 3 * n, n + 2].map((v, i) => (gaps[i] ? [num(v, { mistakes: i === 0 ? [mk(n, "Ecken gibt es unten UND oben.")] : i === 1 ? [mk(2 * n, "Denk an die senkrechten Kanten: unten n, oben n und dazwischen n."), mk(n, "Unten, oben und senkrecht: dreimal so viele.")] : [mk(n, "Dazu kommen Grund- und Deckfläche."), mk(n + 1, "Grund- UND Deckfläche kommen dazu.")] })] : [String(v)]))];
  const head = [["Grundfläche"], ["Ecken"], ["Kanten"], ["Flächen"]];
  if (level < 3) {
    const kinds = level === 1 ? shuffle(rng, [{ n: 3, name: "Dreieck", key: "tri" }, { n: 4, name: "Viereck", key: pick(rng, ["rect", "trap"]) }]) : shuffle(rng, [{ n: 6, name: "Sechseck", key: "hex" }, pick(rng, [{ n: 5, name: "Fünfeck", key: "pent" }, { n: 4, name: "Viereck", key: "trap" }])]);
    const figItems: FigureItem[] = [];
    let x = 0;
    kinds.forEach((k) => {
      const H = randInt(rng, 3, 5), lying = chance50(rng) && level === 1;
      const so = prismSolid(goodBase(() => SHAPES[k.key].make(rng), [[H, lying]]), H, lying, { fillBase: true, at: [x, 0] });
      figItems.push(...so.items);
      x += 7;
    });
    const gapsFor = () => { const g = [0, 1, 2].map(() => chance50(rng)); if (!g.some(Boolean)) g[randInt(rng, 0, 2)] = true; return g; };
    return {
      steps: [st("Zähle Ecken, Kanten und Flächen der Prismen und ergänze die Tabelle.", [fit(figItems), tbl(head, kinds.map((k) => row(k.n, `${k.name}sprisma`, level === 2 && k.n === 6 ? [true, true, true] : gapsFor())))],
        "Zähle zuerst die Ecken unten und oben. Wie kommst du damit auf Kanten und Flächen?",
        kinds.map((k) => `${k.name}: ${2 * k.n} Ecken, ${3 * k.n} Kanten, ${k.n + 2} Flächen`).join("; "),
        [W("Ecken", "n unten und n oben.", kinds.map((k) => `${k.n} + ${k.n} = ${2 * k.n}`)), W("Kanten und Flächen", "n unten, n oben, n Seitenkanten; n Seitenflächen + 2.", kinds.map((k) => `${3 * k.n} Kanten, ${k.n + 2} Flächen`))])],
    };
  }
  // Stufe 3: allgemein für n-Eck als Term, dann Umkehrfrage
  const n = randInt(rng, 5, 40);
  const ask = pick(rng, ["kanten", "ecken", "flaechen"] as const);
  const given = ask === "kanten" ? { what: "Kanten", v: 3 * n } : ask === "ecken" ? { what: "Ecken", v: 2 * n } : { what: "Flächen", v: n + 2 };
  const other = ask === "kanten" ? { what: "Ecken", v: 2 * n } : { what: "Kanten", v: 3 * n };
  return {
    steps: [
      st("Gib für ein Prisma mit n-eckiger Grundfläche die Anzahlen als Term an.",
        [tbl(head, [[["n-Eck"], [{ gap: "term", answer: "2n", vars: ["n"], mistakes: [{ term: "n", message: "Die Ecken liegen unten und oben." }] }], [{ gap: "term", answer: "3n", vars: ["n"], mistakes: [{ term: "2n", message: "Die senkrechten Seitenkanten kommen noch dazu." }] }], [{ gap: "term", answer: "n + 2", vars: ["n"], mistakes: [{ term: "n", message: "Grund- und Deckfläche kommen dazu." }, { term: "n + 1", message: "Grund- UND Deckfläche kommen dazu." }] }]]])],
        "Setze für n zuerst 3 ein: Wie viele Ecken, Kanten und Flächen hat dann das Prisma?", "Ecken 2n, Kanten 3n, Flächen n + 2",
        [W("Ecken", "n unten, n oben.", ["2n"]), W("Kanten und Flächen", "n + n + n Kanten; n Seitenflächen und 2 Grundflächen.", ["3n", "n + 2"])]),
      st(`Ein Prisma hat ${given.v} ${given.what}. Wie viele Ecken hat seine Grundfläche und wie viele ${other.what} hat das Prisma?`,
        [text("Grundfläche: ", num(n, { unit: "Ecken", mistakes: [mk(given.v, "Das ist die gegebene Anzahl. Rechne rückwärts."), ...(ask === "kanten" ? [mk(given.v / 2, "Es gibt 3n Kanten – teile durch 3.")] : [])] }), "      ", num(other.v, { unit: other.what, mistakes: [] }))],
        `Welcher Term beschreibt die ${given.what}? Welche Gleichung entsteht mit ${given.v} ${given.what}?`,
        `n = ${n}; ${other.what}: ${other.v}`,
        [W("Rückwärts", "Term gleich der Anzahl setzen.", [`${ask === "kanten" ? "3n" : ask === "ecken" ? "2n" : "n + 2"} = ${given.v} → n = ${n}`]), W("Einsetzen", "", [`${other.what}: ${other.v}`])]),
    ],
  };
}

// prisma-netz-pruefen ---------------------------------------------------------------------------------------------

const samePt2 = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/** liegen zwei Strecken auf einer Geraden und berühren/überlappen sich? */
function collinearTouch(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = subP(b, a), d2 = subP(d, c);
  const L1 = Math.hypot(...d1), L2 = Math.hypot(...d2);
  if (L1 < 1e-9 || L2 < 1e-9) return false;
  if (Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) / (L1 * L2) > 0.05) return false;
  const off = (p: Pt) => Math.abs(d1[0] * (p[1] - a[1]) - d1[1] * (p[0] - a[0])) / L1;
  if (off(c) > 0.1 || off(d) > 0.1) return false;
  const t = (p: Pt) => ((p[0] - a[0]) * d1[0] + (p[1] - a[1]) * d1[1]) / (L1 * L1);
  const lo = Math.min(t(c), t(d)), hi = Math.max(t(c), t(d));
  return hi >= -0.02 && lo <= 1.02;
}

/** überdecken sich zwei Vielecke (echt, nicht nur an einer gemeinsamen Kante)? */
function polysOverlap(a: Pt[], b: Pt[]): boolean {
  const shrink = (P: Pt[]) => { const c = centroid(P); return P.map((p) => [c[0] + (p[0] - c[0]) * 0.97, c[1] + (p[1] - c[1]) * 0.97] as Pt); };
  const A = shrink(a), B = shrink(b);
  if (A.some((p) => insidePoly(B, p)) || B.some((p) => insidePoly(A, p))) return true;
  const cross = (o: Pt, p: Pt, q: Pt) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    const p1 = A[i], p2 = A[(i + 1) % A.length], q1 = B[j], q2 = B[(j + 1) % B.length];
    if (cross(p1, p2, q1) * cross(p1, p2, q2) < 0 && cross(q1, q2, p1) * cross(q1, q2, p2) < 0) return true;
  }
  return false;
}

/** zufälliges Dreieck mit ganzzahligen Seiten (ungleichseitig) */
function triSides(rng: Rng): [number, number, number] {
  return retry(() => [randInt(rng, 3, 6), randInt(rng, 3, 6), randInt(rng, 3, 6)] as [number, number, number], ([a, b, c]) => a + b > c + 0.9 && a + c > b + 0.9 && b + c > a + 0.9 && new Set([a, b, c]).size >= 2);
}

/** Dreieck mit den Seiten s0 (v0v1), s1 (v1v2), s2 (v2v0) */
function triFromSides([s0, s1, s2]: [number, number, number]): Pt[] {
  const x = (s2 * s2 - s1 * s1 + s0 * s0) / (2 * s0);
  return [[0, 0], [s0, 0], [x, Math.sqrt(Math.max(0.01, s2 * s2 - x * x))]].map((p) => rp(p as Pt));
}

/** Netzfigur; rect = Beschriftung je Rechteck (an einer freien Kante), baseSides = freie Dreiecksseiten beschriften (Maßstab s) */
function netFigure(net: { rects: Pt[][]; bases: Pt[][] }, labels: { rect?: (string | undefined)[]; faces?: string[]; baseSides?: number; plain?: boolean } = {}): Fig {
  const near = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const covered = (p: Pt, q: Pt) => net.bases.some((b) => b.some((v) => near(v, p)) && b.some((v) => near(v, q)));
  const items: FigureItem[] = [];
  const texts: LabelCand[] = [];
  const fixed: FigureItem[] = [];
  net.rects.forEach((r, i) => {
    items.push({ k: "polygon", points: r });
    const lbl = labels.rect?.[i];
    if (!lbl) return;
    const c = centroid(r);
    if (!covered(r[0], r[1])) texts.push({ text: lbl, cands: sideCands(r[0], r[1], c, lbl, 0.5) });
    else if (!covered(r[2], r[3])) texts.push({ text: lbl, cands: sideCands(r[2], r[3], c, lbl, 0.5) });
    else fixed.push({ k: "text", at: rp(c), text: lbl });
  });
  net.bases.forEach((b) => {
    items.push(labels.plain ? { k: "polygon", points: b } : { k: "polygon", points: b, fill: true });
    if (labels.baseSides) {
      const sc = labels.baseSides;
      const c = centroid(b);
      b.forEach((p, i) => {
        const q = b[(i + 1) % b.length];
        const onStrip = net.rects.some((r) => r.some((v) => near(v, p)) && r.some((v) => near(v, q)));
        if (!onStrip) { const t = u(clean(Math.round((dist(p, q) / sc) * 10) / 10), "cm"); texts.push({ text: t, cands: sideCands(p, q, c, t, 0.5) }); }
      });
    }
  });
  if (labels.faces) [...net.rects, ...net.bases].forEach((f, i) => fixed.push({ k: "text", at: rp(centroid(f)), text: labels.faces![i] }));
  const all = [...items, ...fixed];
  return fit([...all, ...placeLabels(texts, all)], { margin: 1 });
}

function prismaNetzPruefen(level: Level, rng: Rng): Draft {
  const sides = triSides(rng);
  const base = triFromSides(sides);
  const H = randInt(rng, 3, 6);
  const top = randInt(rng, 0, 2);
  const s = 0.9;
  if (level === 1) {
    const bottom = randInt(rng, 0, 2);
    const net = prismNet({ base, H, top, bottom, scale: s });
    // Nummern zufällig verteilen, Flächen ungefärbt (sonst verrät die Farbe die Grundflächen)
    const nums = shuffle(rng, ["1", "2", "3", "4", "5"]);
    const fig = netFigure(net, { faces: nums, plain: true });
    const baseNums = nums.slice(3).sort(), sideNums = nums.slice(0, 3).sort();
    return {
      steps: [st("Aus dem Netz entsteht ein Dreiecksprisma. Welche Flächen sind Grund- und Deckfläche?",
        [fig, multiWith(rng, ["1", "2", "3", "4", "5"].map((k) => ({ option: k, correct: baseNums.includes(k), message: baseNums.includes(k) ? undefined : "Das ist ein Rechteck – eine Seitenfläche." })), true)],
        "Welche zwei Flächen im Netz sind deckungsgleich? Welche Flächen sind Rechtecke?", `Die Dreiecke ${baseNums.join(" und ")} sind Grund- und Deckfläche; ${sideNums.join(", ")} sind Seitenflächen.`,
        [W("Rechtecke", "Die drei Rechtecke bilden den Mantel.", [sideNums.join(", ")]), W("Dreiecke", "Die beiden Dreiecke liegen beim Falten oben und unten.", [baseNums.join(", ")])])],
    };
  }
  const REASONS = {
    ok: "Die Dreiecke liegen an verschiedenen Seiten des Streifens, und alle Kanten passen aufeinander.",
    same: "Beide Dreiecke liegen an derselben Seite des Streifens; sie würden sich beim Falten überdecken.",
    short: "Ein Rechteck ist kürzer als die Dreiecksseite, an die es beim Falten stößt.",
    count: "Für ein Dreiecksprisma fehlt ein Rechteck; es braucht drei.",
  };
  // jede Aussage kommt als richtige Antwort vor (sonst wären Ablenker tot)
  const reason = pick(rng, level === 2 ? (["ok", "same", "count"] as const) : (["ok", "short", "same", "count"] as const));
  const valid = reason === "ok";
  let net: ReturnType<typeof prismNet>, fig: Fig;
  if (reason === "same") { const other = (top + randInt(rng, 1, 2)) % 3; net = prismNet({ base, H, top, top2: other, bottom: null, scale: s }); }
  else if (reason === "count") {
    const t0 = randInt(rng, 0, 1);
    const full = prismNet({ base, H, top: t0, bottom: 1 - t0, scale: s });
    net = { ...full, rects: full.rects.slice(0, 2), xs: full.xs.slice(0, 3) };
  } else if (reason === "short") {
    const bottom = randInt(rng, 0, 2);
    const k = pick(rng, [0, 1, 2].filter((i) => i !== top && i !== bottom).concat([(top + 1) % 3]));
    net = prismNet({ base, H, top, bottom, widths: sides.map((w, i) => (i === k ? w - 1 : w)), scale: s });
  } else net = prismNet({ base, H, top, bottom: randInt(rng, 0, 2), scale: s });
  if (level === 2) fig = netFigure(net);
  else {
    const widths = net.xs.slice(1).map((x, i) => (x - net.xs[i]) / s);
    fig = netFigure(net, { rect: widths.map((w) => u(clean(Math.round(w * 10) / 10), "cm")), baseSides: s });
  }
  const reasonsShown = level === 2 ? (["ok", "same", "count"] as const) : (["ok", "short", "same", "count"] as const);
  void valid;
  const wrongMsg = (r: string) => (r === "count" ? "Zähle die Rechtecke: Es sind drei – das reicht für ein Dreiecksprisma." : r === "ok" ? (reason === "same" ? "Falte in Gedanken: Wo landen die beiden Dreiecke?" : reason === "count" ? "Zähle die Rechtecke im Streifen." : "Vergleiche die Länge jedes Rechtecks mit der Dreiecksseite, an die es beim Falten stößt.") : r === "same" ? "Schau genau hin: Liegen die Dreiecke wirklich auf derselben Seite?" : "Vergleiche die Maße: Passen die Rechtecke zu den Dreiecksseiten?");
  return {
    intro: [text(level === 3 ? "Das Netz soll ein Dreiecksprisma ergeben. Die Maße stehen an den Kanten." : "Das Netz soll ein Dreiecksprisma ergeben.")],
    steps: [
      st("Lässt sich daraus ein Prisma falten? Wähle die Aussage, die stimmt.", [fig, choiceWith(rng, REASONS[reason], reasonsShown.filter((r) => r !== reason).map((r) => ({ option: REASONS[r], message: wrongMsg(r) })))],
        level === 3 ? "Vergleiche jede Dreiecksseite mit dem Rechteck, an das sie beim Falten stößt. Welche Maße passen?" : "Zähle die Flächen: Ein Dreiecksprisma hat 2 Dreiecke und 3 Rechtecke. Hat das Netz so viele, und an welchen Seiten des Streifens liegen die Dreiecke?",
        `${valid ? "Ja." : "Nein."} ${REASONS[reason]}`, [W("Falten", "Rechtecke zum Mantel rollen, Dreiecke hochklappen."), W("Ergebnis", `${valid ? "Es entsteht ein Prisma." : "Es entsteht kein Prisma."} ${REASONS[reason]}`)]),
    ],
  };
}

// prisma-netz-zuordnen ---------------------------------------------------------------------------------------------

function prismaNetzZuordnen(level: Level, rng: Rng): Draft {
  const names = ["A", "B", "C"];
  if (level < 3) {
    let specs: { base: Pt[]; H: number; shape?: string }[];
    if (level === 1) {
      const keys = shuffle(rng, ["tri", pick(rng, ["rect", "trap"]), pick(rng, ["pent", "hex"])] as (keyof typeof SHAPES)[]);
      specs = keys.map((k) => { const H = randInt(rng, 2, 4); return { base: goodBase(() => SHAPES[k].make(rng), [[H, false]]), H, shape: SHAPES[k].name }; });
    } else {
      const Hs = shuffle(rng, [1.5, 3, 4.5]);
      const base = goodBase(() => triFromSides(triSides(rng)).map(([x, y]) => [x * 0.8, y * 0.8] as Pt), Hs.map((h) => [h, false] as [number, boolean]));
      specs = Hs.map((H) => ({ base, H }));
    }
    const s = 0.7;
    const nets = specs.map((sp) => prismNet({ base: sp.base, H: sp.H, top: randInt(rng, 0, sp.base.length - 1), bottom: randInt(rng, 0, sp.base.length - 1), scale: s }));
    const netFigs: Content[] = nets.flatMap((net, i) => [text({ bold: `Netz ${i + 1}` }), netFigure(net)]);
    const order = shuffle(rng, [0, 1, 2]);
    const cards = order.map((i) => card(prismSolid(specs[i].base, specs[i].H, false, { fillBase: true }).items));
    const mn: Extract<Content, { t: "match" }> = {
      t: "match",
      left: ["Netz 1", "Netz 2", "Netz 3"],
      right: order.map((_, j) => names[j]),
      answer: [0, 1, 2].map((i) => order.indexOf(i)),
      rightCards: cards,
      mistakes: [0, 1, 2].flatMap((i) => [0, 1, 2].flatMap((j) => (j === order.indexOf(i) ? [] : [{
        left: i,
        right: j,
        message: level === 1
          ? `Prisma ${names[j]} hat ein ${specs[order[j]].shape} als Grundfläche, Netz ${i + 1} hat ${specs[i].base.length} Rechtecke.`
          : `Netz ${i + 1} gehört zur Höhe ${fmt(specs[i].H)}, Prisma ${names[j]} ist ${fmt(specs[order[j]].H)} hoch.`,
      }]))),
    };
    return {
      steps: [st(level === 1 ? "Ordne jedem Netz das passende Prisma zu." : "Die Prismen haben dieselbe Grundfläche. Ordne jedem Netz das passende Prisma zu.",
        [...netFigs, mn],
        level === 1 ? "Welche Form hat die Grundfläche von jedem Prisma? Wie viele Rechtecke hat dann sein Netz?" : "Welches Netz hat die höchsten Rechtecke? Zu welchem Prisma gehört es?",
        level === 1 ? "Die Anzahl der Rechtecke im Netz = Anzahl der Ecken der Grundfläche." : "Das Netz mit den höchsten Rechtecken gehört zum höchsten Prisma usw.",
        [W("Grundfläche", level === 1 ? "Form der farbigen Flächen vergleichen." : "Alle haben dasselbe Dreieck."), W("Höhe", "Die Rechteckhöhe ist die Höhe des Prismas.")])],
    };
  }
  // Stufe 3: fehlende Grundfläche an die richtige Stelle
  // Kandidaten dürfen sich weder gegenseitig noch mit dem vorhandenen Dreieck überdecken
  let sides: [number, number, number] = [3, 4, 5], net = prismNet({ base: triFromSides(sides), H: 3, top: 0, bottom: null, scale: 0.8 });
  let cands: { pts: Pt[]; ok: boolean; msg: string }[] = [];
  let H = 3, s = 0.8;
  for (let attempt = 0; attempt < 60; attempt++) {
    sides = triSides(rng);
    const base = triFromSides(sides);
    H = randInt(rng, 3, 5); s = 0.8;
    const top = randInt(rng, 0, 2);
    net = prismNet({ base, H, top, bottom: null, scale: s });
    const Bs = base.map(([x, y]) => [x * s, y * s] as Pt);
    cands = [];
    const good = randInt(rng, 0, 2);
    cands.push({ pts: attach(Bs, good, [net.xs[good], H * s], [net.xs[good + 1], H * s], 1), ok: true, msg: "" });
    const i2 = pick(rng, [0, 1, 2].filter((i) => i !== good));
    // gespiegelt angelegt: Seiten passen nicht an die Nachbarrechtecke
    const mir = attach(Bs, i2, [net.xs[i2], H * s], [net.xs[i2 + 1], H * s], 1, true);
    const mirrorWrong = Math.abs(sides[(i2 + 2) % 3] - sides[(i2 + 1) % 3]) > 0.5;
    cands.push(mirrorWrong ? { pts: mir, ok: false, msg: "Hier ist das Dreieck falsch herum angelegt: Seine Seiten treffen beim Falten nicht auf gleich lange Rechteckkanten." } : { pts: mir, ok: true, msg: "" });
    const t2 = pick(rng, [0, 1, 2].filter((i) => i !== top));
    cands.push({ pts: attach(Bs, t2, [net.xs[t2], 0], [net.xs[t2 + 1], 0], -1), ok: false, msg: "Oben liegt schon ein Dreieck. Beide würden beim Falten oben landen." });
    const polys = [...cands.map((c) => c.pts), ...net.bases, ...net.rects];
    // … und keine gestrichelte Kandidatenseite darf eine Netzkante in einer Flucht fortsetzen
    const netEdges = [...net.rects, ...net.bases].flatMap((P) => P.map((p, j) => [p, P[(j + 1) % P.length]] as [Pt, Pt]));
    const inLine = cands.some((c) => c.pts.some((p, j) => { const q = c.pts[(j + 1) % 3]; const onStrip = Math.abs(p[1] - q[1]) < 1e-6 && (Math.abs(p[1]) < 1e-6 || Math.abs(p[1] - H * s) < 1e-6); return !onStrip && netEdges.some(([e0, e1]) => !(samePt2(p, e0) && samePt2(q, e1)) && !(samePt2(p, e1) && samePt2(q, e0)) && collinearTouch(p, q, e0, e1)); }));
    const clash = inLine || polys.some((pa, i) => polys.some((pb, j) => j > i && (i < 4 || j < 4) && polysOverlap(pa, pb)));
    if (!clash) break;
  }
  const labels = shuffle(rng, ["1", "2", "3"]);
  const items: FigureItem[] = [...net.rects.map((r) => ({ k: "polygon", points: r }) as FigureItem), ...net.bases.map((b) => ({ k: "polygon", points: b, fill: true }) as FigureItem)];
  // nur die freien Seiten gestrichelt (die angelegte Seite ist schon die Rechteckkante)
  cands.forEach((c, i) => { items.push(...c.pts.flatMap((p, j) => { const q = c.pts[(j + 1) % 3]; const onStrip = Math.abs(p[1] - q[1]) < 1e-6 && (Math.abs(p[1]) < 1e-6 || Math.abs(p[1] - H * s) < 1e-6); return onStrip ? [] : [{ k: "segment", from: p, to: q, dashed: true, color: "coral" } as FigureItem]; }), { k: "text", at: rp(centroid(c.pts)), text: labels[i] }); });
  // Seitenlängen des Dreiecks zur Kontrolle
  const order = [0, 1, 2].sort((a, b) => Number(labels[a]) - Number(labels[b]));
  return {
    intro: [text(`Im Netz des Dreiecksprismas fehlt die zweite Grundfläche. Die Seiten des Dreiecks sind ${sides.map((v) => u(v, "cm")).join(", ")} lang.`)],
    steps: [st("An welchen gestrichelten Stellen kann das fehlende Dreieck angesetzt werden? Wähle alle passenden.",
      [fit(items, { margin: 1 }), multiWith(rng, order.map((ci) => ({ option: `Stelle ${labels[ci]}`, correct: cands[ci].ok, message: cands[ci].ok ? undefined : cands[ci].msg })), true)],
      "Wo liegt das vorhandene Dreieck? An welchen Stellen würde das fehlende mit gleich langen Kanten anstoßen?",
      `Passend: ${order.filter((ci) => cands[ci].ok).map((ci) => "Stelle " + labels[ci]).join(", ")}.`,
      [W("Seite", "Unten am Streifen, weil oben schon ein Dreieck liegt."), W("Lage", "Jede Dreiecksseite muss an die passende Rechteckkante stoßen.")])],
  };
}

// prisma-oberflaeche ---------------------------------------------------------------------------------------------

function oberflaecheTable(G: number, u0: number, M: number, O: number, U2: string, unit: string, mist: { G?: Mistake[]; M?: Mistake[]; u?: Mistake[] } = {}): Content {
  return tbl(null, [
    [["Grundfläche G"], [nu(G, U2, mist.G ?? [], { decimal: true })]],
    [["Umfang u der Grundfläche"], [nu(u0, unit, mist.u ?? [], { decimal: true })]],
    [["Mantel M = u · h"], [nu(M, U2, mist.M ?? [], { decimal: true })]],
    [["Oberfläche O = 2 · G + M"], [nu(O, U2, [mk(clean(G + M), "Es gibt zwei Grundflächen: Grund- und Deckfläche."), mk(clean(2 * G), "Der Mantel gehört auch zur Oberfläche.")], { decimal: true })]],
  ]);
}

function prismaOberflaeche(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm"]);
  const U2 = unit + "²";
  const Lh = randInt(rng, 4, 12);
  if (level === 1) {
    const [p0, q0, r0] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5], [9, 12, 15], [12, 5, 13], [8, 15, 17], [15, 8, 17], [12, 9, 15], [7, 24, 25], [12, 16, 20]]);
    const kf = pick(rng, [1, 1, 2, 0.5]);
    const [p, q, r] = [p0, q0, r0].map((v) => clean(v * kf));
    const G = (p * q) / 2, u0 = p + q + r, M = u0 * Lh, O = 2 * G + M;
    const s = scaleFor(Math.max(p, q, Lh * 0.7), 6);
    const { fig } = prismDraw([[0, 0], [p, 0], [0, q]], Lh, true, s, { baseLabels: [u(p, unit), u(r, unit), u(q, unit)], lenLabel: `h = ${u(Lh, unit)}`, extra: (so) => [{ k: "right-angle", at: so.P([0, 0, 0]), a: so.P([1, 0, 0]), b: so.P([0, 1, 0]) }] });
    return {
      steps: [{ ...st("Berechne Grundfläche, Mantel und Oberfläche des Prismas.", [fig, oberflaecheTable(G, u0, M, O, U2, unit, { G: [mk(p * q, "Das Dreieck ist rechtwinklig: halbes Rechteck, also : 2."), mk((p * r) / 2, "Die Höhe des Dreiecks ist die zweite kurze Seite.")], M: [mk(p * q * Lh, "Der Mantel ist u · h.")] })],
        `Die kurzen Seiten sind ${u(p, unit)} und ${u(q, unit)}. Was brauchst du für G, was für den Mantel?`,
        `G = ${u(p, unit)} · ${u(q, unit)} : 2 = ${u(G, U2)}; u = ${u(u0, unit)}; M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}; O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`,
        [W("Grundfläche", "Rechtwinkliges Dreieck.", [`G = ${u(p, unit)} · ${u(q, unit)} : 2 = ${u(G, U2)}`]), W("Mantel", "Umfang mal Höhe.", [`u = ${u(p, unit)} + ${u(q, unit)} + ${u(r, unit)} = ${u(u0, unit)}`, `M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}`]), W("Oberfläche", "Zwei Grundflächen plus Mantel.", [`O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`])]), hintRetry: [G, u0, M, O].some((v) => clean(v) === clean(p * q)) ? `Addiere die beiden kurzen Seiten ${u(p, unit)} + ${u(q, unit)} = ${u(clean(p + q), unit)}. Welche Seite fehlt noch für den Umfang?` : `Rechteck ${u(p, unit)} · ${u(q, unit)} = ${u(clean(p * q), U2)}. Was machst du damit, weil die Grundfläche ein Dreieck ist?` }],
    };
  }
  if (level === 2) {
    const [d, h, sl] = pick(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10]]);
    const c = intNot(rng, Math.max(2, d), Math.max(8, d + 4), [h]), a = c + 2 * d;
    if (Lh === h || a === Lh || c === Lh) return prismaOberflaeche(level, rng);
    const G = ((a + c) * h) / 2, u0 = a + c + 2 * sl, M = u0 * Lh, O = 2 * G + M;
    const s = scaleFor(Math.max(a, Lh * 0.7), 7);
    const { fig } = prismDraw(trapBase(a, c, d, h), Lh, true, s, { baseLabels: [u(a, unit), u(sl, unit), u(c, unit), u(sl, unit)], lenLabel: `h = ${u(Lh, unit)}`, extra: (so, S) => [...auxDown(so, S, d + c * 0.28, h, u(h, unit))] });
    return {
      steps: [{ ...st("Berechne Grundfläche, Mantel und Oberfläche des Trapezprismas.", [fig, oberflaecheTable(G, u0, M, O, U2, unit, { G: trapMistakes(a, c, h, sl), u: [mk(a + c + 2 * h, "Für den Umfang zählen die schrägen Seiten – nicht die Höhe des Trapezes."), mk(a + c, "Zum Umfang gehören alle vier Seiten.")], M: [mk((a + c + 2 * h) * Lh, "Für den Umfang zählen die schrägen Seiten, nicht die Höhe des Trapezes.")] })],
        `Welche vier Seiten bilden den Umfang des Trapezes? Was rechnest du mit diesem Umfang und der Prismenhöhe ${u(Lh, unit)}?`,
        `G = (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(G, U2)}; u = ${u(a, unit)} + ${u(c, unit)} + 2 · ${u(sl, unit)} = ${u(u0, unit)}; M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}; O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`,
        [W("Grundfläche", "Trapezformel.", [`G = (${u(a, unit)} + ${u(c, unit)}) · ${u(h, unit)} : 2 = ${u(G, U2)}`]), W("Mantel", "Umfang mal Prismenhöhe.", [`u = ${u(a, unit)} + ${u(c, unit)} + ${u(sl, unit)} + ${u(sl, unit)} = ${u(u0, unit)}`, `M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}`]), W("Oberfläche", "", [`O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`])]), hintRetry: `Addiere die parallelen Seiten ${u(a, unit)} + ${u(c, unit)} = ${u(clean(a + c), unit)}. Was rechnest du damit und mit der Höhe ${u(h, unit)}?` }],
    };
  }
  // Stufe 3: L-förmige Grundfläche, nur Teilmaße
  const w = randInt(rng, 6, 10), h = randInt(rng, 5, 9), cw = randInt(rng, 2, w - 3), ch = randInt(rng, 2, h - 2);
  const G = w * h - cw * ch, u0 = 2 * (w + h), M = u0 * Lh, O = 2 * G + M;
  const s = scaleFor(Math.max(w, h, Lh * 0.7), 6);
  const { fig } = prismDraw(lBase(w, h, cw, ch), Lh, true, s, { baseLabels: [u(w, unit), u(h - ch, unit), null, null, u(w - cw, unit), u(h, unit)], lenLabel: `h = ${u(Lh, unit)}` });
  return {
    intro: [text("Die Grundfläche des Prismas ist L-förmig. Nicht alle Maße stehen dran – erschließe die fehlenden.")],
    steps: [{ ...st("Berechne Grundfläche, Mantel und Oberfläche.", [fig, oberflaecheTable(G, u0, M, O, U2, unit, { G: [mk(w * h, "Die ausgesparte Ecke gehört nicht zur Grundfläche."), mk(w * h + cw * ch, "Die Ecke muss abgezogen werden.")], M: [mk((u0 - 2 * cw) * Lh, "Zähle beim Umfang alle sechs Seiten der L-Form.")] })],
      `Die Aussparung: Wie breit ist sie, wenn oben ${u(w, unit)} und darunter ${u(w - cw, unit)} stehen? Wie kommst du dann auf den Umfang der L-Form?`,
      `G = ${u(w, unit)} · ${u(h, unit)} − ${u(cw, unit)} · ${u(ch, unit)} = ${u(G, U2)}; u = 2 · (${u(w, unit)} + ${u(h, unit)}) = ${u(u0, unit)}; M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}; O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`,
      [W("Aussparung", "Aus den Unterschieden der Seiten.", [`${u(w, unit)} − ${u(w - cw, unit)} = ${u(cw, unit)}`, `${u(h, unit)} − ${u(h - ch, unit)} = ${u(ch, unit)}`]), W("Grundfläche", "Rechteck minus Aussparung.", [`G = ${u(w, unit)} · ${u(h, unit)} − ${u(cw, unit)} · ${u(ch, unit)} = ${u(G, U2)}`]), W("Umfang", "Fehlende Seiten erschließen und alle sechs addieren.", [`u = ${u(w, unit)} + ${u(h - ch, unit)} + ${u(cw, unit)} + ${u(ch, unit)} + ${u(w - cw, unit)} + ${u(h, unit)} = ${u(u0, unit)}`]), W("Mantel und Oberfläche", "", [`M = ${u(u0, unit)} · ${u(Lh, unit)} = ${u(M, U2)}`, `O = 2 · ${u(G, U2)} + ${u(M, U2)} = ${u(O, U2)}`])]), hintRetry: `Rechne zuerst das große Rechteck ${u(w, unit)} · ${u(h, unit)} = ${u(clean(w * h), U2)}. Was ziehst du für die L-Form davon ab?` },
      st("Warum steht in der Formel O = 2 · G + u · h und nicht 2 · G + 2 · u · h?",
        [choiceWith(rng, "Der abgerollte Mantel ist ein einziges Rechteck aus Umfang und Höhe.", [
          { option: "Weil es nur eine Grundfläche gibt.", message: "Es gibt zwei Grundflächen – dafür steht das 2 · G in der Formel." },
          { option: "Weil man den Umfang verdoppeln muss.", message: "Der Umfang kommt im Mantel nur einmal vor: M = u · h." },
        ])],
        "Der Mantel ist ein Rechteck. Welche Länge hat es, welche Höhe?",
        "Der Mantel ist ein Rechteck: Länge u, Höhe h. Deshalb M = u · h und O = 2 · G + M.",
        [W("Mantel", "Abgerollt ein Rechteck mit den Seiten u und h."), W("Oberfläche", "Zwei Grundflächen und einmal der Mantel.")])],
  };
}

// prisma-mantel ---------------------------------------------------------------------------------------------------

function prismaMantel(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = unit + "²";
  if (level === 1) {
    const u0 = randInt(rng, 8, 40), h = randInt(rng, 3, 15);
    return {
      steps: [st(`Ein Prisma hat eine Grundfläche mit dem Umfang ${u(u0, unit)}. Es ist ${u(h, unit)} hoch. Berechne den Mantel.`,
        [text("M = u · h = ", num(u0, { mistakes: [mk(h, "Zuerst kommt der Umfang u.")] }), " · ", num(h, { mistakes: [mk(u0, "Hier gehört die Höhe hin.")] }), " = ", nu(u0 * h, U2, [mk(u0 + h, "Multipliziere."), mk((u0 * h) / 2, "Der Mantel ist ein Rechteck: nicht halbieren.")]))],
        `Der Umfang ist ${u(u0, unit)}, die Höhe ${u(h, unit)}. Was ergibt das Rechteck aus beiden?`, `M = ${u(u0, unit)} · ${u(h, unit)} = ${u(u0 * h, U2)}`,
        [W("Abrollen", "Der Mantel ist ein Rechteck mit den Seiten u und h."), W("Rechnen", "", [`M = ${u(u0, unit)} · ${u(h, unit)} = ${u(u0 * h, U2)}`])])],
    };
  }
  if (level === 2) {
    const key = pick(rng, ["tri", "trap", "pent"]);
    const sides = key === "tri" ? triSides(rng) : key === "trap" ? [randInt(rng, 6, 9), 5, randInt(rng, 2, 4), 5] : [4, 4, 4, 4, 4].map(() => randInt(rng, 3, 5));
    const u0 = sides.reduce((a, b) => a + b, 0), h = randInt(rng, 3, 12);
    const name = key === "tri" ? "Dreieck" : key === "trap" ? "Trapez" : "Fünfeck";
    // Dreieck und Trapez maßstäblich aus den Seiten (das Trapez mit den parallelen Seiten unten und oben); beim Fünfeck gibt es
    // kein eindeutiges Bild – dort keine Skizze. Liegend: die Grundfläche ist die Vorderseite, alle Seiten sichtbar beschriftet,
    // die parallelen Seiten des Trapezes liegen waagerecht.
    const half = (sides[0] - sides[2]) / 2;
    const base: Pt[] | null = key === "tri" ? triFromSides(sides as [number, number, number])
      : key === "trap" ? [[0, 0], [sides[0], 0], [sides[0] - half, Math.sqrt(25 - half * half)], [half, Math.sqrt(25 - half * half)]].map((q) => rp(q as Pt)) : null;
    return {
      context: key,
      steps: [st(`Die Grundfläche eines Prismas ist ein ${name} mit den Seiten ${sides.map((v) => u(v, unit)).join(", ")}. Das Prisma ist ${u(h, unit)} hoch.`,
        [...(base ? [keyless({ t: "solid3d", parts: [{ shape: "prism", lying: true, base, h, baseLabels: sides.map((v) => u(v, unit)), labels: { l: u(h, unit) } }] } as Content)] : []), text("u = ", nu(u0, unit, [mk(u0 - sides[sides.length - 1], "Addiere alle Seiten.")]), "      M = ", nu(u0 * h, U2, [mk(u0 * h * 2, "Der Mantel ist u · h – ohne · 2.")]))],
        `Welche Seiten der Grundfläche zählen zum Umfang?${base ? " Woran erkennst du sie im Bild?" : " Welche sind in der Aufgabe genannt?"}`, `u = ${sides.map((v) => u(v, unit)).join(" + ")} = ${u(u0, unit)}; M = ${u(u0, unit)} · ${u(h, unit)} = ${u(u0 * h, U2)}`,
        [W("Umfang", "Alle Seiten der Grundfläche.", [`u = ${sides.map((v) => u(v, unit)).join(" + ")} = ${u(u0, unit)}`]), W("Mantel", "", [`M = ${u(u0, unit)} · ${u(h, unit)} = ${u(u0 * h, U2)}`])])],
    };
  }
  const u0 = randInt(rng, 8, 30), h = randInt(rng, 3, 15);
  const M = u0 * h;
  return {
    steps: [st(`Der Mantel eines Prismas ist ${u(M, U2)} groß. Der Umfang der Grundfläche beträgt ${u(u0, unit)}. Wie hoch ist das Prisma?`,
      [text("h = ", nu(h, unit, [mk(M * u0, "Teile M durch u."), mk(clean(M / u0 / 2), "M = u · h – nicht halbieren.")]))],
      `Der Mantel ist ${u(M, U2)} groß, der Umfang ${u(u0, unit)}. Welche Seite des Rechtecks fehlt?`, `h = ${u(M, U2)} : ${u(u0, unit)} = ${u(h, unit)}`,
      [W("Umstellen", "h = M : u"), W("Rechnen", "", [`h = ${u(M, U2)} : ${u(u0, unit)} = ${u(h, unit)}`])])],
  };
}

// prisma-sachaufgabe -----------------------------------------------------------------------------------------------

function prismaSach(level: Level, rng: Rng): Draft {
  const [d, h, sl] = pick(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [8, 15, 17]]);
  if (level === 1) {
    const kind = pick(rng, [
      { ctx: "geschenk", what: "Eine Geschenkschachtel", unit: "cm", k: 1, L: [15, 30] },
      { ctx: "schoko", what: "Eine Schokoladenverpackung", unit: "cm", k: 0.5, L: [18, 25] },
      { ctx: "pralinen", what: "Eine Pralinenschachtel", unit: "cm", k: 1, L: [16, 24] },
      { ctx: "stifte", what: "Ein Stifteköcher", unit: "cm", k: 1, L: [10, 16] },
      { ctx: "kerze", what: "Eine Kerzenverpackung", unit: "cm", k: 1, L: [12, 20] },
      { ctx: "keks", what: "Eine Keksdose", unit: "cm", k: 2, L: [8, 12] },
    ]);
    const g = 2 * d * kind.k, hh = h * kind.k, s = sl * kind.k, L = randInt(rng, kind.L[0], kind.L[1]);
    const G = clean((g * hh) / 2), M = clean((g + 2 * s) * L), O = clean(2 * G + M);
    const sc = scaleFor(Math.max(g, hh, L * 0.7), 7);
    const { fig } = prismDraw([[0, 0], [g, 0], [g / 2, hh]], L, true, sc, { baseLabels: [u(g, "cm"), u(s, "cm"), u(s, "cm")], lenLabel: u(L, "cm"), extra: (so, S) => [...auxDown(so, S, g / 2, hh, u(hh, "cm"))] });
    return {
      context: kind.ctx,
      steps: [{ ...st(`${kind.what} ist ein Dreiecksprisma. Wie viel Pappe braucht man (ohne Klebelaschen)?`,
        [fig, tbl(null, [[["zwei Dreiecke"], [nu(2 * G, "cm²", [mk(G, "Es sind zwei Dreiecke (vorn und hinten)."), mk(2 * g * hh, "Ein Dreieck ist g · h : 2.")], { decimal: true })]], [["drei Rechtecke"], [nu(M, "cm²", [mk(3 * g * L, "Die Rechtecke sind verschieden breit.")], { decimal: true })]], [["Pappe gesamt"], [nu(O, "cm²", [], { decimal: true })]]])],
        "Wie groß sind die beiden Dreiecke? Wie groß ist der Mantel aus den 3 Rechtecken?", `2 · ${u(g, "cm")} · ${u(hh, "cm")} : 2 = ${u(2 * G, "cm²")}; (${u(g, "cm")} + ${u(s, "cm")} + ${u(s, "cm")}) · ${u(L, "cm")} = ${u(M, "cm²")}; zusammen ${u(O, "cm²")}`,
        [W("Dreiecke", "Grund- und Deckfläche.", [`2 · ${u(g, "cm")} · ${u(hh, "cm")} : 2 = ${u(2 * G, "cm²")}`]), W("Mantel", "Umfang mal Länge.", [`(${u(g, "cm")} + ${u(s, "cm")} + ${u(s, "cm")}) · ${u(L, "cm")} = ${u(M, "cm²")}`]), W("Oberfläche", "", [`${u(2 * G, "cm²")} + ${u(M, "cm²")} = ${u(O, "cm²")}`])]), hintRetry: `Addiere die Grundseiten ${u(g, "cm")} + ${u(s, "cm")} + ${u(s, "cm")} = ${u(clean(g + 2 * s), "cm")}. Was ergibt das mal ${u(L, "cm")}?` }],
    };
  }
  if (level === 2) {
    const k = pick(rng, [0.15, 0.2, 0.25, 0.3, 0.35]);
    const g = clean(2 * d * k), hh = clean(h * k), s = clean(sl * k);
    if (Math.max(g, hh) > 3.5 || Math.min(g, hh) < 1) return prismaSach(level, rng);
    const L = pick(rng, [2, 2.2, 2.4, 2.5, 2.8, 3, 3.2, 3.5, 4]);
    const tri = clean((g * hh) / 2), roof = clean(s * L), mat = clean(2 * tri + 2 * roof);
    const sc = scaleFor(Math.max(g, hh, L * 0.7), 7);
    const { fig } = prismDraw([[0, 0], [g, 0], [g / 2, hh]], L, true, sc, { baseLabels: [u(g, "m"), u(s, "m"), null], lenLabel: u(L, "m"), extra: (so, S) => [...auxDown(so, S, g / 2, hh, u(hh, "m"))] });
    return {
      context: pick(rng, ["zelt", "zelt-klasse", "zelt-garten"]),
      intro: [text(`Ein Zelt hat die Form eines Dreiecksprismas. Es wird ohne Boden genäht: zwei Giebeldreiecke und zwei schräge Dachflächen.`)],
      steps: [{ ...st("Wie viel Zeltstoff braucht man?",
        [fig, tbl(null, [[["zwei Dreiecke"], [nu(2 * tri, "m²", [mk(tri, "Vorn und hinten: zwei Dreiecke.")], { decimal: true })]], [["zwei Dachflächen"], [nu(2 * roof, "m²", [mk(roof, "Es sind zwei Dachflächen.")], { decimal: true })]], [["Stoff gesamt"], [nu(mat, "m²", [mk(clean(mat + g * L), "Ohne Boden: Das Rechteck unten fällt weg.")], { decimal: true })]]])],
        "Ohne Boden: Welche Flächen des Zeltes werden vernäht? Welche fehlt?", `2 · ${u(g, "m")} · ${u(hh, "m")} : 2 = ${u(2 * tri, "m²")}; 2 · ${u(s, "m")} · ${u(L, "m")} = ${u(2 * roof, "m²")}; zusammen ${u(mat, "m²")}`,
        [W("Dreiecke", "", [`2 · ${u(g, "m")} · ${u(hh, "m")} : 2 = ${u(2 * tri, "m²")}`]), W("Dachflächen", "Schräge Seite mal Länge.", [`2 · ${u(s, "m")} · ${u(L, "m")} = ${u(2 * roof, "m²")}`]), W("Ohne Boden", "", [`${u(2 * tri, "m²")} + ${u(2 * roof, "m²")} = ${u(mat, "m²")}`])]), hintRetry: clean(tri) === clean(2 * roof) ? `Eine Dachfläche ${u(s, "m")} · ${u(L, "m")} = ${u(roof, "m²")}. Wie viele Dachflächen zählst du?` : `Ein Giebeldreieck ${u(g, "m")} · ${u(hh, "m")} : 2 = ${u(tri, "m²")}. Was machst du damit, weil es vorn und hinten steht?` }],
    };
  }
  // Stufe 3: Zuschlag und Farbdosen – Maße passend zum Gegenstand (cm)
  const ctx = pick(rng, [
    { c: "trog", t: "Ein Pflanztrog aus Holz", up: true, a: [60, 110], h: [30, 60], L: [100, 200] },
    { c: "bank", t: "Eine Sitzbank-Truhe", up: false, a: [45, 70], h: [40, 50], L: [100, 160] },
    { c: "kiste", t: "Eine Spielzeugkiste", up: true, a: [50, 80], h: [30, 50], L: [60, 100] },
    { c: "hindernis", t: "Ein Sprungkasten für den Sportverein", up: false, a: [80, 120], h: [60, 100], L: [120, 160] },
  ]);
  // Maße direkt aus den Bereichen des Gegenstands; die schrägen Seiten auf ganze cm gerundet angegeben
  // alle Maße verschieden (sonst verwechselbar)
  const [a, dd, c, hh, s] = retry(() => {
    const a0 = randInt(rng, ctx.a[0] / 5, ctx.a[1] / 5) * 5;
    const d0 = randInt(rng, 1, Math.floor((a0 - 20) / 10)) * 5;
    const h0 = randInt(rng, ctx.h[0] / 5, ctx.h[1] / 5) * 5;
    return [a0, d0, a0 - 2 * d0, h0, Math.round(Math.hypot(d0, h0))];
  }, ([a0, , c0, h0, s0]) => new Set([a0, c0, h0, s0]).size === 4, 100);
  const L = randInt(rng, ctx.L[0] / 10, ctx.L[1] / 10) * 10;
  const Gc = ((a + c) * hh) / 2, Mc = (a + c + 2 * s) * L;
  const O = clean((2 * Gc + Mc) / 10000);
  const Or = clean(Math.round(O * 100) / 100);
  const pct = pick(rng, [10, 15, 20]);
  const need = clean(Math.round(Or * (1 + pct / 100) * 100) / 100);
  const per = pick(rng, [1, 1.5, 2, 2.5]);
  const cans = Math.ceil(need / per - 1e-9);
  // Trog und Kiste sind oben breiter
  const tBase: Pt[] = ctx.up ? [[dd, 0], [dd + c, 0], [a, hh], [0, hh]] : trapBase(a, c, dd, hh);
  const tLabels = ctx.up ? [u(c, "cm"), u(s, "cm"), u(a, "cm"), u(s, "cm")] : [u(a, "cm"), u(s, "cm"), u(c, "cm"), u(s, "cm")];
  // Höhe durch die kurze Seite (nicht an der Ecke, nicht unter deren Maß in der Mitte): getrennt von den schrägen Seiten
  const hx = dd + c * 0.28;
  return {
    context: ctx.c,
    intro: [text(`${ctx.t} ist ein Trapezprisma (Maße in cm). Alle Flächen werden gestrichen. Weil Holz Farbe aufsaugt, rechnet man ${pct} % Farbe dazu. Eine Dose Farbe reicht für ${u(per, "m²")}.`)],
    steps: [{ ...st("Berechne die Oberfläche in m², den Bedarf mit Zuschlag und die Anzahl der Dosen.",
      [prismDraw(tBase, L, true, scaleFor(Math.max(a, L * 0.7), 8), { baseLabels: tLabels, lenLabel: u(L, "cm"), extra: (so, Sx) => [...auxDown(so, Sx, hx, hh, u(hh, "cm"))] }).fig,
        tbl(null, [
          [["Oberfläche"], [nu(O, "m²", [mk(clean(O * 10000), "Rechne cm² in m² um: 1 m² = 10 000 cm²."), mk(clean(Mc / 10000), "Grund- und Deckfläche gehören auch dazu.")], { round: 2 })]],
          [[`mit ${pct} % Zuschlag`], [nu(need, "m²", [mk(clean(O + pct), `Rechne ${pct} % der Oberfläche dazu – nicht ${pct} m².`)], { round: 2 })]],
          [["Dosen"], [num(cans, { mistakes: [mk(cans - 1, "Abrunden reicht nicht – die letzte Dose wird angebrochen, also aufrunden.")] })]],
        ])],
      `Wie groß ist die Oberfläche in m²? Wie rechnest du dann ${pct} % Zuschlag dazu?`,
      `G = (${u(a, "cm")} + ${u(c, "cm")}) · ${u(hh, "cm")} : 2 = ${u(Gc, "cm²")}; M = ${u(a + c + 2 * s, "cm")} · ${u(L, "cm")} = ${u(Mc, "cm²")}; O = ${u(2 * Gc + Mc, "cm²")} = ${u(Or, "m²")}; · ${fmt(1 + pct / 100)} = ${u(need, "m²")}; ${u(need, "m²")} : ${u(per, "m²")} ≈ ${fmt(Math.round((need / per) * 100) / 100)} → ${cans} ${cans === 1 ? "Dose" : "Dosen"}`,
      [W("Oberfläche", "Zwei Trapeze plus Mantel.", [`2 · ${u(Gc, "cm²")} + ${u(Mc, "cm²")} = ${u(2 * Gc + Mc, "cm²")} = ${u(Or, "m²")}`]), W("Zuschlag", `${pct} % dazu.`, [`${u(Or, "m²")} · ${fmt(1 + pct / 100)} = ${u(need, "m²")}`]), W("Dosen", "Aufrunden.", [`${u(need, "m²")} : ${u(per, "m²")} → ${cans} ${cans === 1 ? "Dose" : "Dosen"}`])]), hintRetry: `Rechne zuerst die Grundfläche (${fmt(a)} + ${fmt(c)}) · ${fmt(hh)} : 2 = ${fmt(clean(Gc))} cm². Was fehlt außer den zwei Grundflächen noch?` }],
  };
}

// ===========================================================================
// 2.5 Schrägbild eines Prismas
// prismaschraeg-ergaenzen und prismaschraeg-zeichnen fehlen: Sie brauchen den Kanten-Baukasten (Format noch offen).

/** Seitenflächen (Index der Grundkante), die zum Betrachter zeigen (konvexe Grundfläche) */
function visibleSides(base: Pt[], lying: boolean, pr = { dx: 0.5, dy: 0.5 }): number[] {
  const n = base.length;
  const area = base.reduce((s, p, i) => s + p[0] * base[(i + 1) % n][1] - base[(i + 1) % n][0] * p[1], 0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = base[i], b = base[(i + 1) % n];
    let nx = b[1] - a[1], nv = -(b[0] - a[0]);
    if (area < 0) { nx = -nx; nv = -nv; }
    const dot = lying ? nx * pr.dx + nv * pr.dy : nx * pr.dx - nv;
    if (dot > 1e-9) out.push(i);
  }
  return out;
}

/** Fläche eines Prismas im Bild (Grundfläche vorn/oben oder Seitenfläche i) als Vieleck */
function facePoly(so: SolidOut, base: Pt[], len: number, lying: boolean, face: "base" | number): Pt[] {
  const to3 = ([a, b]: Pt, w: number): V3 => (lying ? [a, b, w] : [a, w, b]);
  if (face === "base") return base.map((p) => so.P(to3(p, lying ? 0 : len)));
  const a = base[face], b = base[(face + 1) % base.length];
  return [so.P(to3(a, 0)), so.P(to3(b, 0)), so.P(to3(b, len)), so.P(to3(a, len))];
}

const SCHRAEG_ERR = {
  hidden: "Verdeckte Kanten sind durchgezogen",
  depth: "Die Tiefe ist nicht verkürzt",
  angle: "Die Tiefe ist nicht unter 45° gezeichnet",
  none: "Das Schrägbild ist richtig",
};

function schraegRegeln(level: Level, rng: Rng): Draft {
  const kind = level === 3 ? "trap" : pick(rng, ["quader", "tri", "quader"]);
  // alle Projektionen (richtig und fehlerhaft) dürfen nicht entarten: keine Kanten in einer Flucht
  const PROJ = [{ dx: 0.5, dy: 0.5 }, { dx: 1, dy: 1 }, { dx: 0.5, dy: 0.25 }, { dx: 1, dy: 0.5 }];
  const [w, h, d, base] = retry(() => {
    const w0 = randInt(rng, 3, 7), h0 = randInt(rng, 2, 5), d0 = 2 * randInt(rng, 1, 3);
    const b0: Pt[] = kind === "quader" ? [[0, 0], [w0, 0], [w0, h0], [0, h0]] : kind === "tri" ? [[0, 0], [w0, 0], [randInt(rng, 0, w0), h0]] : (() => { const c = randInt(rng, 1, Math.max(1, w0 - 2)); const off = randInt(rng, 1, Math.max(1, w0 - c - 1)); return [[0, 0], [w0, 0], [off + c, h0], [off, h0]] as Pt[]; })();
    return [w0, h0, d0, b0] as [number, number, number, Pt[]];
  }, ([, , d0, b0]) => PROJ.every((projection) => !degenerate(prismSolid(b0, d0, true, { projection }))), 100);
  const name = kind === "quader" ? "Der Quader" : kind === "tri" ? "Das Dreiecksprisma" : "Das Trapezprisma";
  let errs: (keyof typeof SCHRAEG_ERR)[];
  // Stufe 1 übt vor allem die verdeckten Kanten; die anderen Fehler kommen gelegentlich vor, damit Raten nicht lohnt
  if (level === 1) errs = [pick(rng, ["hidden", "hidden", "hidden", "none", "none", "depth", "angle"] as const)];
  else if (level === 2) errs = [pick(rng, ["depth", "angle", "hidden", "none"] as const)];
  else errs = pick(rng, [["depth", "hidden"], ["angle", "hidden"], ["depth", "angle"]] as (keyof typeof SCHRAEG_ERR)[][]);
  const projection = errs.includes("depth") && errs.includes("angle") ? { dx: 1, dy: 0.5 } : errs.includes("depth") ? { dx: 1, dy: 1 } : errs.includes("angle") ? { dx: 0.5, dy: 0.25 } : { dx: 0.5, dy: 0.5 };
  const so = prismSolid(base, d, true, { fillBase: true, projection, ...(errs.includes("hidden") ? { solidHidden: level === 1 ? "all" as const : 0 } : {}) });
  const fig = fit(so.items, { grid: true, margin: 1 });
  const intro = [text(`${name} ist vorn ${u(w, "cm")} breit, ${u(h, "cm")} hoch und ${u(d, "cm")} tief. Im Bild ist 1 Kästchen 1 cm.`)];
  const msgs: Record<keyof typeof SCHRAEG_ERR, string> = {
    hidden: "Schau dir die Kanten hinten unten an: Sieht man sie wirklich?",
    depth: `Zähle die Tiefe im Bild: ${u(d, "cm")} Tiefe werden auf die Hälfte verkürzt – das sind ${d / 2 === 1 ? "eine Kästchendiagonale" : `${d / 2} Kästchendiagonalen`}.`,
    angle: "Nach hinten laufende Kanten verlaufen im Karo-Schrägbild genau auf den Kästchendiagonalen (45°).",
    none: "Prüfe alle drei Regeln: 45°, halbe Tiefe, verdeckte Kanten gestrichelt.",
  };
  const rule = "Regeln: nach hinten laufende Kanten unter 45° (Kästchendiagonale) und auf die Hälfte verkürzt; verdeckte Kanten gestrichelt.";
  if (level < 3) {
    const correct = SCHRAEG_ERR[errs[0]];
    const opts = (["hidden", "depth", "angle", "none"] as const).filter((k) => k !== errs[0]);
    const upheld: Record<string, string> = {
      hidden: "Die verdeckten Kanten sind hier gestrichelt.",
      depth: `Zähle die Tiefe im Bild: ${u(d, "cm")} Tiefe werden auf die Hälfte verkürzt – das passt hier.`,
      angle: "Die nach hinten laufenden Kanten liegen hier genau auf den Kästchendiagonalen (45°).",
    };
    return {
      intro,
      steps: [st("Welcher Fehler steckt im Schrägbild?", [fig, choiceWith(rng, correct, opts.map((k) => ({ option: SCHRAEG_ERR[k], message: k === "none" ? msgs[errs[0]] : upheld[k] })))],
        `${name} ist ${u(w, "cm")} breit, ${u(h, "cm")} hoch und ${u(d, "cm")} tief. Vergleiche die Tiefenkanten mit den Kästchendiagonalen.`, `${correct}.`, [W("Regeln", rule), W("Prüfen", `${correct}.`)])],
    };
  }
  return {
    intro,
    steps: [st("Das Schrägbild hat zwei Fehler. Wähle beide.", [fig, multiWith(rng, (["hidden", "depth", "angle"] as const).map((k) => ({ option: SCHRAEG_ERR[k], correct: errs.includes(k), message: errs.includes(k) ? msgs[k] : "Diese Regel ist hier eingehalten." })))],
      `Wie viele Kästchendiagonalen hat eine Tiefenkante, und wie viele müssten es bei ${u(d, "cm")} Tiefe sein? Läuft sie unter 45°, und sind die verdeckten Kanten gestrichelt?`, errs.map((k) => SCHRAEG_ERR[k]).join("; ") + ".", [W("Regeln", rule), W("Fehler", errs.map((k) => SCHRAEG_ERR[k]).join("; "))])],
  };
}

// prismaschraeg-ansichten ----------------------------------------------------------------------------------------

function schraegAnsichten(level: Level, rng: Rng): Draft {
  const keys = shuffle(rng, ["tri", "trap", "pent", "rect"] as (keyof typeof SHAPES)[]);
  const names = ["A", "B", "C", "D"];
  if (level === 1) {
    const H = randInt(rng, 3, 5);
    const base = goodBase(() => SHAPES[keys[0]].make(rng), [[H, false]]);
    const so = prismSolid(base, H, false, { fillBase: true });
    const flatCard = (pts: Pt[]) => card([{ k: "polygon", points: pts, fill: true }]);
    const trueShape = flip(base, 1);
    const distorted = facePoly(so, base, H, false, "base");
    const other = flip(SHAPES[keys[1]].make(rng), 1);
    const side = flip([[0, 0], [dist(base[0], base[1]), 0], [dist(base[0], base[1]), H], [0, H]], 1);
    const opts = shuffle(rng, [
      { c: flatCard(trueShape), ok: true, msg: "" },
      { c: flatCard(distorted), ok: false, msg: "So sieht die Fläche im Schrägbild aus – in Wirklichkeit ist sie nicht verzerrt: Die Tiefe ist verkürzt und schräg gezeichnet." },
      { c: flatCard(other), ok: false, msg: "Zähle die Ecken der Grundfläche." },
      { c: flatCard(side), ok: false, msg: "Das ist eine Seitenfläche (Rechteck), keine Grundfläche." },
    ]);
    return {
      steps: [st("Welches Bild zeigt die Grundfläche des Prismas in wahrer Gestalt?", [fit(so.items), { t: "choice", options: names, answer: [opts.findIndex((o) => o.ok)], cards: opts.map((o) => o.c), mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.msg }])) }],
        "Die grüne Fläche ist die Grundfläche. Wie sähe sie aus, wenn die Tiefe nicht verkürzt wäre?",
        "Die Grundfläche in wahrer Gestalt: Tiefen doppelt so lang und rechtwinklig nach hinten gedacht.",
        [W("Grundfläche finden", "Die grüne Fläche oben (und unten)."), W("Entzerren", "Im Schrägbild sind Tiefen halbiert und um 45° gedreht – in Wirklichkeit nicht.")])],
    };
  }
  if (level === 2) {
    const H = randInt(rng, 3, 5);
    const H2 = H + pick(rng, [2, -2]);
    const base = goodBase(() => SHAPES[keys[0]].make(rng), [[H, true], [H, false], [H2, false]]);
    const lyingFig = fit(prismSolid(base, H, true, { fillBase: true }).items);
    const opts = shuffle(rng, [
      { c: card(prismSolid(base, H, false, { fillBase: true }).items), ok: true, msg: "" },
      { c: card(prismSolid(base, H2, false, { fillBase: true }).items), ok: false, msg: "Die Grundfläche passt, aber die Höhe nicht: Vergleiche die Länge der Seitenkanten." },
      { c: card(prismSolid(goodBase(() => SHAPES[keys[1]].make(rng), [[H, false]]), H, false, { fillBase: true }).items), ok: false, msg: "Die Grundfläche hat eine andere Form." },
      { c: card(prismSolid(goodBase(() => SHAPES[keys[2]].make(rng), [[H, false]]), H, false, { fillBase: true }).items), ok: false, msg: "Die Grundfläche hat eine andere Form." },
    ]);
    return {
      steps: [st("Das Prisma liegt. Welches Bild zeigt dasselbe Prisma stehend?", [lyingFig, { t: "choice", options: names, answer: [opts.findIndex((o) => o.ok)], cards: opts.map((o) => o.c), mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.msg }])) }],
        "Die grüne Fläche liegt vorn. Wo liegt sie, wenn das Prisma steht, und welche Strecke wird dann zur Höhe?",
        "Gleiche Grundfläche, und die Tiefe des liegenden Prismas ist die Höhe des stehenden.",
        [W("Grundfläche", "Form der grünen Fläche vergleichen."), W("Höhe", "Tiefe (liegend) = Höhe (stehend).")])],
    };
  }
  // Stufe 3: Netz zum Schrägbild
  const sides = triSides(rng);
  const base = triFromSides(sides);
  const L = randInt(rng, 3, 6);
  const { fig } = prismDraw(base, L, true, 1, { baseLabels: sides.map((v) => u(v, "cm")), lenLabel: u(L, "cm") });
  const s = 0.55;
  const netCard = (spec: Parameters<typeof prismNet>[0], hLabel: number) => { const net = prismNet({ ...spec, scale: s }); return fit([...net.rects.map((r, i) => ({ k: "polygon", points: r, ...(i === 0 ? { sideLabels: [null, null, null, u(hLabel, "cm")] } : {}) }) as FigureItem), ...net.bases.map((b) => ({ k: "polygon", points: b, fill: true }) as FigureItem)], { margin: 0.8 }); };
  const top = randInt(rng, 0, 2), bottom = randInt(rng, 0, 2);
  const L2 = L + pick(rng, [2, -1, 1]);
  const other = triSides(rng);
  const opts = shuffle(rng, [
    { c: netCard({ base, H: L, top, bottom }, L), ok: true, msg: "" },
    { c: netCard({ base, H: L2, top, bottom }, L2), ok: false, msg: "Die Rechtecke haben die falsche Länge: Sie müssen so lang sein wie das Prisma." },
    { c: netCard({ base, H: L, top, bottom: null, top2: (top + 1) % 3 }, L), ok: false, msg: "Beide Dreiecke liegen auf derselben Seite – daraus lässt sich kein Prisma falten." },
    { c: netCard({ base: triFromSides(other), H: L, top, bottom }, L), ok: false, msg: "Die Dreiecke haben andere Seitenlängen als die Grundfläche des Prismas." },
  ]);
  return {
    steps: [st("Welches Netz gehört zu dem Prisma?", [fig, { t: "choice", options: names, answer: [opts.findIndex((o) => o.ok)], cards: opts.map((o) => o.c), mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.msg }])) }],
      `Die Dreiecke müssen die Seiten ${sides.map((v) => u(v, "cm")).join(", ")} haben. Wie lang müssen die Rechtecke sein?`,
      "Das richtige Netz hat zwei passende Dreiecke an verschiedenen Seiten und Rechtecke der Länge " + u(L, "cm") + ".",
      [W("Dreiecke", "Grundfläche und Deckfläche passen zum Prisma."), W("Rechtecke", `Länge ${u(L, "cm")}, Dreiecke an verschiedenen Seiten.`)])],
  };
}

// prismaschraeg-masse ---------------------------------------------------------------------------------------------

function schraegMasse(level: Level, rng: Rng): Draft {
  const intro = [text("Im Schrägbild ist 1 Kästchen 1 cm. Nach hinten laufende Kanten sind auf die Hälfte verkürzt: 1 Kästchendiagonale steht für 2 cm.")];
  const nice = (base: Pt[], d: number) => !degenerate(prismSolid(base, d, true, {}));
  const diag = (d: number) => (d === 2 ? "1 Diagonale" : `${d / 2} Diagonalen`);
  const depthMs = (d: number) => [mk(d / 2, "Das ist die Zahl der Kästchendiagonalen. Die Tiefe ist verkürzt – verdoppeln."), mk(Math.round((d / 2) * 1.4 * 10) / 10, "Die schräge Kante im Bild ist nicht die wahre Länge. Zähle die Diagonalen und verdopple.")];
  if (level === 1) {
    const [w, h, d] = retry(() => [randInt(rng, 2, 8), randInt(rng, 2, 6), 2 * randInt(rng, 1, 5)], ([w0, h0, d0]) => nice([[0, 0], [w0, 0], [w0, h0], [0, h0]], d0) && !(w0 === h0 && h0 === d0));
    const so = prismSolid([[0, 0], [w, 0], [w, h], [0, h]], d, true, { fillBase: true });
    return {
      intro,
      steps: [st("Bestimme die wahren Kantenlängen des Quaders.", [fit(so.items, { grid: true, margin: 1 }), text("Breite: ", nu(w, "cm"), "   Höhe: ", nu(h, "cm"), "   Tiefe: ", nu(d, "cm", depthMs(d)))],
        "Breite und Höhe stehen vorn in wahrer Länge. Wie viele Kästchendiagonalen hat die Kante nach hinten?", `Breite ${w} cm, Höhe ${h} cm, Tiefe ${diag(d)} = ${d} cm`,
        [W("Vorn", "Breite und Höhe sind in wahrer Länge gezeichnet.", [`${w} cm, ${h} cm`]), W("Tiefe", "Diagonalen zählen und verdoppeln.", [`${d / 2} · 2 cm = ${u(d, "cm")}`])])],
    };
  }
  if (level === 2) {
    const [w, h, d, x] = retry(() => { const w0 = randInt(rng, 3, 8); return [w0, randInt(rng, 2, 6), 2 * randInt(rng, 1, 4), randInt(rng, 0, w0)]; }, ([w0, h0, d0, x0]) => nice([[0, 0], [w0, 0], [x0, h0]], d0));
    const so = prismSolid([[0, 0], [w, 0], [x, h]], d, true, { fillBase: true });
    return {
      intro,
      steps: [st("Bestimme die wahren Längen des Dreiecksprismas.", [fit(so.items, { grid: true, margin: 1 }), text("Grundseite des Dreiecks: ", nu(w, "cm"), "   Höhe des Dreiecks: ", nu(h, "cm"), "   Länge des Prismas: ", nu(d, "cm", depthMs(d)))],
        "Das Dreieck vorn ist unverzerrt. Wie viele Kästchendiagonalen zählst du bis hinten?", `Grundseite ${w} cm, Höhe ${h} cm, Länge ${diag(d)} = ${d} cm`,
        [W("Dreieck", "Vorn in wahrer Größe.", [`g = ${w} cm, h = ${h} cm`]), W("Länge", "Diagonalen verdoppeln.", [`${d / 2} · 2 cm = ${u(d, "cm")}`])])],
    };
  }
  // Stufe 3: welche Kanten sind in wahrer Länge? Buchstaben zufällig verteilt, ein oder zwei verkürzte Kanten markiert
  const [w, h, d, c, off] = retry(() => {
    const w0 = randInt(rng, 4, 8), c0 = randInt(rng, 1, w0 - 2), off0 = randInt(rng, 1, w0 - c0);
    return [w0, randInt(rng, 2, 5), 2 * randInt(rng, 1, 4), c0, off0];
  }, ([w0, h0, d0, c0, off0]) => nice([[0, 0], [w0, 0], [off0 + c0, h0], [off0, h0]], d0) && c0 !== d0 / 2 && h0 !== d0 / 2);
  const base: Pt[] = [[0, 0], [w, 0], [off + c, h], [off, h]];
  const so = prismSolid(base, d, true, { fillBase: true });
  // Kandidaten: vordere Kanten (wahr), hintere Deckkante (wahr), Tiefenkanten (verkürzt)
  const front = shuffle(rng, [[base[0], base[1]], [base[1], base[2]], [base[3], base[0]], [base[2], base[3]]] as [Pt, Pt][]).slice(0, 2);
  // hintere Deckkante (sichtbar) – die hintere Unterkante ist verdeckt
  const back: [Pt, Pt] = [base[2], base[3]];
  const depthVerts = shuffle(rng, [base[1], base[2], base[3]]).slice(0, chance50(rng) ? 2 : 1);
  const edges: { a: V3; b: V3; truth: boolean; kind: "front" | "back" | "depth" }[] = [
    ...front.map(([a, b]) => ({ a: [a[0], a[1], 0] as V3, b: [b[0], b[1], 0] as V3, truth: true, kind: "front" as const })),
    { a: [back[0][0], back[0][1], d], b: [back[1][0], back[1][1], d], truth: true, kind: "back" },
    ...depthVerts.map((v) => ({ a: [v[0], v[1], 0] as V3, b: [v[0], v[1], d] as V3, truth: false, kind: "depth" as const })),
  ];
  const letters = shuffle(rng, ["p", "q", "r", "s", "t"]).slice(0, edges.length);
  const labels: LabelCand[] = edges.map((e, i) => {
    const P1 = so.P(e.a), P2 = so.P(e.b);
    // vordere Kanten: Beschriftung zur Innenseite der Vorderfläche hin bzw. nach außen (so dass sie nicht zwischen zwei Kanten steht)
    const away: Pt = e.kind === "front" ? so.P([(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, d]) : so.center;
    return { text: letters[i], cands: sideCands(P1, P2, away, letters[i], 0.45) };
  });
  const items = [...so.items];
  // markierte Kanten in Akzentfarbe nachzeichnen, damit klar ist, welche gemeint ist
  edges.forEach((e) => items.push({ k: "segment", from: so.P(e.a), to: so.P(e.b), color: "coral" }));
  items.push(...placeLabels(labels, items));
  const trueL = edges.flatMap((e, i) => (e.truth ? [letters[i]] : []));
  const qIdx = edges.findIndex((e) => !e.truth);
  return {
    intro,
    steps: [
      st("Welche markierten Kanten sind im Bild in wahrer Länge gezeichnet? Wähle alle.", [fit(items, { grid: true, margin: 1 }), multiWith(rng, edges.map((e, i) => ({
        option: letters[i], correct: e.truth,
        message: e.kind === "depth" ? `${letters[i]} läuft nach hinten: Sie ist auf die Hälfte verkürzt.` : e.kind === "back" ? `${letters[i]} liegt in der hinteren Grundfläche – parallel zur vorderen, also nicht verkürzt.` : `${letters[i]} liegt in der vorderen Fläche – dort wird nichts verkürzt, auch wenn die Kante schräg ist.`,
      })).sort((x, y) => x.option.localeCompare(y.option)), true)],
      "Welche markierten Kanten laufen nach hinten? Welche liegen parallel zur vorderen Fläche?",
      `Wahre Länge: ${trueL.sort().join(", ")}. Nach hinten laufende Kanten sind verkürzt.`,
      [W("Vordere und hintere Fläche", "Unverzerrt – auch schräge Kanten.", [trueL.sort().join(", ")]), W("Nach hinten", "Verkürzt.", edges.flatMap((e, i) => (e.truth ? [] : [letters[i]])))]),
      st(`Wie lang ist die Kante ${letters[qIdx]} in Wirklichkeit?`, [text(`${letters[qIdx]} = `, nu(d, "cm", depthMs(d)))], `Die Kante ${letters[qIdx]} läuft nach hinten. Wie viele Kästchendiagonalen zählst du?`, `${diag(d)} → ${d} cm`,
        [W("Zählen", "Kästchendiagonalen entlang der Kante.", [`${d / 2} Diagonalen`]), W("Verdoppeln", "", [`${d / 2} · 2 cm = ${u(d, "cm")}`])]),
    ],
  };
}

// ===========================================================================
// 2.6 Volumen eines Prismas

function volGrundflaeche(level: Level, rng: Rng): Draft {
  const names = ["A", "B", "C"];
  if (level < 3) {
    const lying = level === 2;
    const L = randInt(rng, 3, 6);
    // mindestens zwei sichtbare Seitenflächen, keine entartete Zeichnung
    // beim liegenden Dreieck: die eingezeichnete Höhe darf nicht fast auf einem Schenkel liegen (≥ 10° Abstand)
    const heightOk = (b: Pt[]) => { if (!lying) return true; const apex = b.reduce((bi, p) => (p[1] > bi[1] ? p : bi), b[0]); const others = b.filter((p) => p !== apex); return others.every((p) => Math.abs(p[0] - apex[0]) > Math.tan((10 * Math.PI) / 180) * Math.abs(apex[1] - p[1])); };
    const base = retry(() => goodBase(() => (lying ? triFromSides(triSides(rng)) : SHAPES[pick(rng, ["tri", "trap", "pent"])].make(rng)), [[L, lying]]), (b) => visibleSides(b, lying).length >= 2 && heightOk(b), 80);
    const vis = visibleSides(base, lying);
    const faces: ("base" | number)[] = ["base", ...shuffle(rng, vis).slice(0, 2)];
    const draw = (face: "base" | number) => {
      const so = prismSolid(base, L, lying, { fillBase: false });
      return card([{ k: "polygon", points: facePoly(so, base, L, lying, face), fill: "coral" }, ...so.items]);
    };
    const opts = shuffle(rng, faces.map((f) => ({ f, c: draw(f) })));
    const so = prismSolid(base, L, lying, { fillBase: false });
    const to3 = ([a, b]: Pt, w: number): V3 => (lying ? [a, b, w] : [a, w, b]);
    const n = base.length;
    // Kanten: eine Seitenkante (Höhe des Prismas), Grundkanten, bei liegendem Prisma die Dreieckshöhe
    const lat = pick(rng, base.map((_, i) => i).filter((i) => { const pc = so.P(to3(base[i], 0)); return so.edges.some((e) => e.pieces.some((pc2) => !pc2.hidden && dist(pc2.from, pc) < 1e-3 || !pc2.hidden && dist(pc2.to, pc) < 1e-3)); }));
    const kk = lat ?? 0;
    const cand: { a: V3; b: V3; kind: "height" | "base" | "tri" }[] = [
      { a: to3(base[kk], 0), b: to3(base[kk], L), kind: "height" },
      { a: to3(base[0], lying ? 0 : L), b: to3(base[1], lying ? 0 : L), kind: "base" },
      { a: to3(base[1], lying ? 0 : L), b: to3(base[2 % n], lying ? 0 : L), kind: "base" },
    ];
    const items: FigureItem[] = [...so.items];
    if (lying) {
      const apexI = base.reduce((bi, p, i) => (p[1] > base[bi][1] ? i : bi), 0);
      const f0 = foot(base[apexI], base[0], base[1]).at;
      cand[2] = { a: [base[apexI][0], base[apexI][1], 0], b: [f0[0], f0[1], 0], kind: "tri" };
      items.push({ k: "segment", from: so.P(cand[2].a), to: so.P(cand[2].b), color: "accent" }, { k: "right-angle", at: so.P(cand[2].b), a: so.P(cand[2].a), b: so.P([base[1][0], base[1][1], 0]) });
    }
    const letters = shuffle(rng, ["p", "q", "r"]);
    items.push(...placeLabels(cand.map((e, i) => ({ text: letters[i], cands: sideCands(so.P(e.a), so.P(e.b), so.center, letters[i], 0.45) })), items));
    const msg = (kind: string) => (kind === "tri" ? "Das ist die Höhe des Dreiecks – also der Grundfläche, nicht des Prismas." : "Das ist eine Kante der Grundfläche.");
    return {
      steps: [
        st("In welchem Bild ist eine Grundfläche gefärbt?", [{ t: "choice", options: names.slice(0, opts.length), answer: [opts.findIndex((o) => o.f === "base")], cards: opts.map((o) => o.c), mistakes: opts.flatMap((o, i) => (o.f === "base" ? [] : [{ option: i, message: lying ? "Das ist ein Rechteck – eine Seitenfläche. Die Grundflächen sind die beiden gleichen Vielecke, auch wenn das Prisma liegt." : "Das ist eine Seitenfläche (Rechteck). Grundflächen sind die beiden gleichen Vielecke oben und unten." }])) }],
          lying ? "In welchem Bild ist eine Fläche gefärbt, die genauso aussieht wie die Fläche an der gegenüberliegenden Seite?" : "In welchem Bild ist eine Fläche gefärbt, zu der es eine zweite, gleich große Fläche gibt?",
          "Grundflächen sind die beiden deckungsgleichen Vielecke" + (lying ? " – hier vorn und hinten." : " – hier oben und unten."),
          [W("Merkmal", "Zwei gleiche, parallele Vielecke."), W("Hier", lying ? "Die Dreiecke vorn und hinten." : "Oben und unten.")]),
        st("Welche Linie gibt die Höhe des Prismas an?", [fit(items), choiceWith(rng, letters[0], cand.slice(1).map((e, i) => ({ option: letters[i + 1], message: msg(e.kind) })))],
          "Welche der markierten Kanten führt von der einen Grundfläche zur anderen?", `${letters[0]} verbindet Grund- und Deckfläche: Das ist die Höhe des Prismas${lying ? " (hier waagerecht nach hinten)" : ""}.`,
          [W("Höhe des Prismas", "Abstand der beiden Grundflächen."), W("Linie", letters[0])]),
      ],
    };
  }
  // Stufe 3: Höhe der Grundfläche und Höhe des Prismas unterscheiden
  const g = randInt(rng, 4, 9), hd = intNot(rng, 2, 6, [g]), L = intNot(rng, 3, 10, [g, hd]);
  const x = randInt(rng, 1, g - 1);
  const s = scaleFor(Math.max(g, L * 0.7), 6);
  const { fig } = prismDraw([[0, 0], [g, 0], [x, hd]], L, true, s, { baseLabels: [u(g, "cm"), null, null], lenLabel: u(L, "cm"), extra: (so, S) => [...auxDown(so, S, x, hd, u(hd, "cm"))] });
  const opts = shuffle(rng, [u(g, "cm"), u(hd, "cm"), u(L, "cm")]);
  return {
    steps: [st("Das Prisma liegt. Ordne die Maße zu.", [fig, text("Höhe der Grundfläche (Dreieck): ", sel(opts, opts.indexOf(u(hd, "cm")))), text("Höhe des Prismas: ", sel(opts, opts.indexOf(u(L, "cm")))), text("Grundseite des Dreiecks: ", sel(opts, opts.indexOf(u(g, "cm"))))],
      "Das Dreieck vorn hat die Grundseite g und die Höhe h. Welches der drei Maße bleibt für die Prismenhöhe?",
      `Dreieck: g = ${u(g, "cm")}, h = ${u(hd, "cm")}; Höhe des Prismas: ${u(L, "cm")}.`,
      [W("Grundfläche", "Das grüne Dreieck mit Grundseite und Höhe.", [`g = ${u(g, "cm")}, h = ${u(hd, "cm")}`]), W("Prisma", "Abstand der Grundflächen (nach hinten).", [u(L, "cm")])])],
  };
}

// prismavol-berechnen ----------------------------------------------------------------------------------------------

const volMistakes = (G: number, h: number): Mistake[] => [mk(clean(G + h), "Das Volumen ist ein Produkt: V = G · h."), mk(clean((G * h) / 2), "Beim Prisma wird nicht halbiert – V = G · h."), mk(clean((G * h) / 3), "Nicht durch 3 teilen: Das gilt erst bei Pyramiden. Beim Prisma ist V = G · h.")];

function volBerechnen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = unit + "²", U3 = unit + "³";
  if (level === 1) {
    const rows = [0, 1].map(() => ({ G: pick(rng, [randInt(rng, 4, 40), dec(rng, 2, 25)]), h: randInt(rng, 2, 12) }));
    return {
      steps: [st("Berechne das Volumen der Prismen: V = G · h.", [tbl([["G"], ["h"], ["V"]], rows.map((r) => [[u(r.G, U2)], [u(r.h, unit)], [nu(clean(r.G * r.h), U3, volMistakes(r.G, r.h), { decimal: true })]]))],
        "Lies in der ersten Zeile G und h ab. Was ergibt ihr Produkt?", rows.map((r) => `${u(r.G, U2)} · ${u(r.h, unit)} = ${u(clean(r.G * r.h), U3)}`).join("; "),
        [W("Formel", "Das Prisma besteht aus h Schichten, jede so groß wie G.", ["V = G · h"]), W("Rechnen", "", rows.map((r) => `V = ${u(r.G, U2)} · ${u(r.h, unit)} = ${u(clean(r.G * r.h), U3)}`))])],
    };
  }
  const L = randInt(rng, 3, 15);
  const tri = chance50(rng);
  if (level === 2) {
    let G: number, fig: Fig, gMs: Mistake[], gText: string, hBase: number;
    if (tri) {
      const g = randInt(rng, 3, 10), hd = intNot(rng, 2, 9, [g]), x = randInt(rng, 0, g);
      hBase = hd;
      G = clean((g * hd) / 2); gMs = triMistakes(g, hd); gText = `${u(g, unit)} · ${u(hd, unit)} : 2 = ${u(G, U2)}`;
      const s = scaleFor(Math.max(g, L * 0.6), 6);
      fig = prismDraw([[0, 0], [g, 0], [x, hd]], L, true, s, { baseLabels: [u(g, unit), null, null], lenLabel: `h = ${u(L, unit)}`, extra: (so, S) => [...auxDown(so, S, x, hd, u(hd, unit))] }).fig;
    } else {
      const a = randInt(rng, 5, 12), c = randInt(rng, 2, a - 2), hd = randInt(rng, 2, 7), off = randInt(rng, 0, a - c);
      hBase = hd;
      G = clean(((a + c) * hd) / 2); gMs = trapMistakes(a, c, hd); gText = `(${u(a, unit)} + ${u(c, unit)}) · ${u(hd, unit)} : 2 = ${u(G, U2)}`;
      const s = scaleFor(Math.max(a, L * 0.6), 6);
      fig = prismDraw(trapBase(a, c, off, hd), L, true, s, { baseLabels: [u(a, unit), null, u(c, unit), null], lenLabel: `h = ${u(L, unit)}`, extra: (so, S) => [...auxDown(so, S, off + c / 2, hd, u(hd, unit))] }).fig;
    }
    const V = clean(G * L);
    return {
      steps: [{ ...st(`Berechne die Grundfläche und das Volumen des ${tri ? "Dreiecks" : "Trapez"}prismas.`, [fig, text("G = ", nu(G, U2, gMs, { decimal: true }), "      V = ", nu(V, U3, [...volMistakes(G, L), ...(hBase !== L ? [mk(clean(G * hBase), `${hBase} ${unit} ist die Höhe des ${tri ? "Dreiecks" : "Trapezes"}. Für V = G · h brauchst du die Prismenhöhe ${u(L, unit)}.`)] : [])], { decimal: true }))],
        "Welche Maße im Bild gehören zur Grundfläche, welches ist die Länge des Prismas?", `G = ${gText}; V = ${u(G, U2)} · ${u(L, unit)} = ${u(V, U3)}`,
        [W("Grundfläche", tri ? "Dreieck: g · h : 2" : "Trapez: (a + c) · h : 2", [`G = ${gText}`]), W("Volumen", "G mal Prismenhöhe.", [`V = ${u(G, U2)} · ${u(L, unit)} = ${u(V, U3)}`])]), hintRetry: tri ? `Grundseite mal Höhe: ${u(clean(2 * G), U2)}. Was machst du damit, weil es ein Dreieck ist?` : `Beide parallelen Seiten zusammen mal Höhe: ${u(clean(2 * G), U2)}. Was machst du damit, weil es ein Trapez ist?` },
      st("Erkläre mit dem Schichtenbild: Warum gilt V = G · h und nicht V = G · h : 2?",
        [choiceWith(rng, "Das Prisma besteht aus h Schichten der Größe G.", [
          { option: "Jede Schicht ist halb so groß wie die Grundfläche.", message: "Jede Schicht ist genau so groß wie die Grundfläche G." },
          { option: "Man addiert Grundfläche und Höhe.", message: "Beim Volumen wird multipliziert: V = G · h." },
        ])],
        "Wie viele Schichten liegen übereinander, und wie groß ist jede einzelne davon?",
        "h Schichten der Größe G ergeben zusammen V = G · h – halbiert wird nur beim Dreieck.",
        [W("Schichten", "h Schichten, jede so groß wie G."), W("Volumen", "V = G · h.")])],
    };
  }
  // Stufe 3: verschiedene Einheiten, Ergebnis in Litern
  const g = randInt(rng, 2, 8) * 5, hd = randInt(rng, 2, 6) * 5, Ldm = randInt(rng, 2, 12);
  const Gc = (g * hd) / 2, Vc = Gc * Ldm * 10, Vl = clean(Vc / 1000);
  if (Vc % 10 !== 0) return volBerechnen(level, rng);
  const s = scaleFor(Math.max(g, Ldm * 10 * 0.6), 6);
  const { fig } = prismDraw([[0, 0], [g, 0], [g / 2, hd]], Ldm * 10, true, s, { baseLabels: [u(g, "cm"), null, null], lenLabel: u(Ldm, "dm"), extra: (so, S) => [...auxDown(so, S, g / 2, hd, u(hd, "cm"))] });
  return {
    context: "liter",
    steps: [{ ...st("Wie viele Liter passen in das Prisma?", [fig, tbl(null, [[["G"], [nu(Gc, "cm²", triMistakes(g, hd), { decimal: true })]], [["V"], [nu(Vc, "cm³", [mk(Gc * Ldm, `Die Länge ist in dm angegeben: ${Ldm} dm = ${Ldm * 10} cm.`), ...(hd !== Ldm * 10 ? [mk(Gc * hd, `${hd} cm ist die Höhe des Dreiecks. Für V = G · h brauchst du die Prismenhöhe: die Länge ${Ldm} dm = ${Ldm * 10} cm.`)] : [])], { decimal: true })]], [["in Litern"], [nu(Vl, "ℓ", [mk(clean(Vc / 100), "1 ℓ = 1 dm³ = 1000 cm³."), mk(Vc, "Rechne in Liter um: 1 ℓ = 1000 cm³.")], { decimal: true })]]])],
      `Die Länge ${u(Ldm, "dm")} steht in dm, Grundseite und Höhe in cm. In welcher Einheit rechnest du zuerst?`, `G = ${u(g, "cm")} · ${u(hd, "cm")} : 2 = ${u(Gc, "cm²")}; V = ${u(Gc, "cm²")} · ${u(Ldm * 10, "cm")} = ${u(Vc, "cm³")} = ${u(Vl, "ℓ")}`,
      [W("Einheiten", "Länge in cm.", [`${u(Ldm, "dm")} = ${u(Ldm * 10, "cm")}`]), W("Volumen", "", [`V = ${u(Gc, "cm²")} · ${u(Ldm * 10, "cm")} = ${u(Vc, "cm³")}`]), W("Liter", "1000 cm³ = 1 ℓ", [`${u(Vc, "cm³")} : 1000 cm³/ℓ = ${u(Vl, "ℓ")}`])]), hintRetry: `Grundseite mal Höhe: ${u(g, "cm")} · ${u(hd, "cm")} = ${u(clean(g * hd), "cm²")}. Was machst du damit, weil die Grundfläche ein Dreieck ist?` }],
  };
}

// prismavol-zusammengesetzt ---------------------------------------------------------------------------------------

function volZusammen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = unit + "²", U3 = unit + "³";
  const L = randInt(rng, 3, 12);
  if (level === 1) {
    const w = randInt(rng, 5, 10), h = randInt(rng, 4, 9), cw = randInt(rng, 2, w - 2), ch = randInt(rng, 2, h - 2);
    const G = w * h - cw * ch, V = G * L;
    const s = scaleFor(Math.max(w, h, L * 0.6), 6);
    const { fig } = prismDraw(lBase(w, h, cw, ch), L, true, s, { baseLabels: [u(w, unit), u(h - ch, unit), u(cw, unit), null, u(w - cw, unit), u(h, unit)], lenLabel: u(L, unit), extra: (so, S) => [{ k: "segment", from: so.P([S(w - cw), 0, 0]), to: so.P([S(w - cw), S(h - ch), 0]), color: "accent" }] });
    return {
      steps: [{ ...st("Berechne die L-förmige Grundfläche und das Volumen.", [fig, text("G = ", nu(G, U2, [mk(w * h, "Die ausgesparte Ecke gehört nicht dazu.")]), "      V = ", nu(V, U3, volMistakes(G, L)))],
        "Wo teilt die gestrichelte Linie die L-Form? Welche Maße haben die beiden Rechtecke?", `G = ${u(w - cw, unit)} · ${u(h, unit)} + ${u(cw, unit)} · ${u(h - ch, unit)} = ${u(G, U2)}; V = ${u(G, U2)} · ${u(L, unit)} = ${u(V, U3)}`,
        [W("Grundfläche", "Zwei Rechtecke.", [`G = ${u(w - cw, unit)} · ${u(h, unit)} + ${u(cw, unit)} · ${u(h - ch, unit)} = ${u(G, U2)}`]), W("Volumen", "", [`V = ${u(G, U2)} · ${u(L, unit)} = ${u(V, U3)}`])]), hintRetry: `Das große Rechteck ${u(w - cw, unit)} · ${u(h, unit)} = ${u(clean((w - cw) * h), U2)}. Welches Rechteck fehlt noch?` }],
    };
  }
  if (level === 2) {
    // die Dachhöhe (Hilfslinie in der Mitte) soll nicht auf eine verdeckte hintere Kante fallen; ihr Maß soll im
    // Dachdreieck neben der Höhe Platz haben (sonst neu würfeln)
    let w = 0, h = 0, r = 0, Ld = L, fig: Content | null = null;
    for (let i = 0; i < 100; i++) {
      [w, h, r] = retry(() => [2 * randInt(rng, 2, 5), randInt(rng, 3, 7), randInt(rng, 2, 5)], ([w0, , r0]) => r0 !== w0 / 2 && r0 <= 0.75 * w0, 100);
      Ld = i < 20 ? L : randInt(rng, 3, 12);
      if (Math.abs(Ld - w) < 2) continue;
      const s = scaleFor(Math.max(w, h + r, Ld * 0.6), 6);
      const f = prismDraw(houseBase(w, h, r), Ld, true, s, { baseLabels: [u(w, unit), null, null, null, u(h, unit)], lenLabel: u(Ld, unit), extra: (so, S) => [{ k: "segment", from: so.P([0, S(h), 0]), to: so.P([S(w), S(h), 0]), color: "accent" }, ...auxDown(so, S, w / 2, h + r, u(r, unit), h)] }).fig;
      fig = f;
      if (f.t === "figure" && !f.items.some((it) => it.k === "text" && /^h = /.test(it.text))) break;
    }
    const L2 = Ld;
    const G = w * h + (w * r) / 2, V = G * L2;
    return {
      context: pick(rng, ["haus", "stall", "huette"]),
      steps: [{ ...st("Das Prisma hat eine hausförmige Grundfläche. Berechne G und V.", [fig!, text("G = ", nu(G, U2, [mk(w * h + w * r, "Das Dachdreieck ist nur halb so groß wie w · r."), mk(w * h, "Das Dach gehört auch zur Grundfläche.")]), "      V = ", nu(V, U3, volMistakes(G, L2)))],
        "Welche Maße hat das Rechteck unten, welche das Dachdreieck darüber?", `G = ${u(w, unit)} · ${u(h, unit)} + ${u(w, unit)} · ${u(r, unit)} : 2 = ${u(G, U2)}; V = ${u(G, U2)} · ${u(L2, unit)} = ${u(V, U3)}`,
        [W("Grundfläche", "Rechteck und Dreieck.", [`G = ${u(w, unit)} · ${u(h, unit)} + ${u(w, unit)} · ${u(r, unit)} : 2 = ${u(G, U2)}`]), W("Volumen", "", [`V = ${u(G, U2)} · ${u(L2, unit)} = ${u(V, U3)}`])]), hintRetry: `Rechteck unten ${u(w, unit)} · ${u(h, unit)} = ${u(clean(w * h), U2)}. Was kommt für das Dachdreieck dazu?` }],
    };
  }
  const unitN = "cm", U3n = unitN + "³";
  // Nutkanten nicht unter 45° zur Außenkante (sonst liegen Tiefenkanten im Bild übereinander)
  const [w, h, nw, nd, nx] = retry(() => { const w0 = randInt(rng, 6, 10), h0 = randInt(rng, 3, 6), nw0 = randInt(rng, 2, w0 - 3), nd0 = randInt(rng, 1, h0 - 2); return [w0, h0, nw0, nd0, randInt(rng, 1, w0 - nw0 - 1)]; },
    ([w0, h0, nw0, nd0, nx0]) => Math.abs(nx0 - nd0) >= 1 && Math.abs(w0 - nx0 - nw0 - nd0) >= 1 && nd0 !== h0 / 2, 100);
  const Vq = w * h * L, Vn = nw * nd * L, V = Vq - Vn;
  const s = scaleFor(Math.max(w, L * 0.6), 6);
  const { fig } = prismDraw(nutBase(w, h, nx, nw, nd), L, true, s, { baseLabels: [null, null, u(nw, unitN), u(nd, unitN), null, null, u(w, unitN), u(h, unitN)], lenLabel: u(L, unitN) });
  return {
    context: "werkstueck",
    intro: [text("Aus einem quaderförmigen Werkstück wurde unten eine Nut (eine rechteckige Rinne) herausgefräst.")],
    steps: [{ ...st("Berechne das Volumen des Werkstücks.", [fig, tbl(null, [[["Quader ohne Nut"], [nu(Vq, U3n)]], [["Nut"], [nu(Vn, U3n)]], [["Werkstück"], [nu(V, U3n, [mk(Vq + Vn, "Die Nut fehlt – abziehen."), mk(Vq, "Ziehe die Nut noch ab.")])]]])],
      "Welche Maße hat der ganze Quader, welche die herausgefräste Nut? Was rechnest du am Ende?", `${u(w, unitN)} · ${u(h, unitN)} · ${u(L, unitN)} = ${u(Vq, U3n)}; ${u(nw, unitN)} · ${u(nd, unitN)} · ${u(L, unitN)} = ${u(Vn, U3n)}; ${u(Vq, U3n)} − ${u(Vn, U3n)} = ${u(V, U3n)}`,
      [W("Quader", "", [`${u(w, unitN)} · ${u(h, unitN)} · ${u(L, unitN)} = ${u(Vq, U3n)}`]), W("Nut", "", [`${u(nw, unitN)} · ${u(nd, unitN)} · ${u(L, unitN)} = ${u(Vn, U3n)}`]), W("Abziehen", "", [`${u(Vq, U3n)} − ${u(Vn, U3n)} = ${u(V, U3n)}`])]), hintRetry: [Vq, Vn, V].some((v) => clean(v) === clean(w * h)) ? `Nutfläche ${u(nw, unitN)} · ${u(nd, unitN)} = ${u(clean(nw * nd), unitN + "²")}. Was fehlt noch für das Volumen der Nut?` : `Rechne zuerst die Fläche des Quaders ${u(w, unitN)} · ${u(h, unitN)} = ${u(clean(w * h), unitN + "²")}. Was fehlt noch für sein Volumen?` }],
  };
}

// prismavol-rueckwaerts --------------------------------------------------------------------------------------------

function volRueckwaerts(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = unit + "²", U3 = unit + "³";
  if (level === 1) {
    const G = randInt(rng, 4, 40), h = randInt(rng, 2, 15), V = G * h;
    return {
      steps: [st(`Ein Prisma hat das Volumen ${u(V, U3)} und die Grundfläche ${u(G, U2)}. Wie hoch ist es?`, [text("h = ", nu(h, unit, [mk(V * G, "Teile V durch G."), mk(clean(V / G / 2), "V = G · h – nicht halbieren.")]))],
        `V = ${u(V, U3)} und G = ${u(G, U2)} sind bekannt. Welche Rechnung führt zu h?`, `h = ${u(V, U3)} : ${u(G, U2)} = ${u(h, unit)}`, [W("Umstellen", "h = V : G"), W("Rechnen", "", [`h = ${u(V, U3)} : ${u(G, U2)} = ${u(h, unit)}`])])],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9), h = randInt(rng, 2, 12);
    const G = a * b, V = G * h;
    return {
      steps: [st(`Ein Quader ist ${u(h, unit)} hoch und hat das Volumen ${u(V, U3)}. Die Grundfläche ist ein Rechteck mit einer Seite von ${u(a, unit)}.`,
        [text("G = ", nu(G, U2, [mk(V * h, "Teile V durch h.")])), text("andere Seite der Grundfläche: ", nu(b, unit, [mk(G, "Das ist G. Teile noch durch die bekannte Seite.")]))],
        `V = ${u(V, U3)} und h = ${u(h, unit)} sind bekannt. Wie groß ist G, und was machst du dann mit ${u(a, unit)}?`, `G = ${u(V, U3)} : ${u(h, unit)} = ${u(G, U2)}; ${u(G, U2)} : ${u(a, unit)} = ${u(b, unit)}`,
        [W("Grundfläche", "G = V : h", [`G = ${u(V, U3)} : ${u(h, unit)} = ${u(G, U2)}`]), W("Seite", "Rechteck: Seite = G : andere Seite.", [`${u(G, U2)} : ${u(a, unit)} = ${u(b, unit)}`])])],
    };
  }
  const g = randInt(rng, 2, 10), hd = randInt(rng, 2, 10), L = randInt(rng, 2, 12);
  const G = (g * hd) / 2, V = G * L;
  if (!Number.isInteger(V)) return volRueckwaerts(level, rng);
  const hl = Math.min(10, Math.max(2.4, (3.2 * L) / g)); // gezeichnete Länge (lange Prismen deutlich länger als die Grundseite)
  return {
    steps: [st(`Ein Dreiecksprisma ist ${u(L, unit)} lang und hat das Volumen ${u(V, U3)}. Die Grundseite des Dreiecks ist ${u(g, unit)} lang. Wie hoch ist das Dreieck?`,
      // liegendes Prisma (gleichschenkliges Dreieck, Länge ungefähr im Verhältnis zur Grundseite): Grundseite und Länge beschriftet,
      // die gesuchte Höhe nur als Frage angedeutet
      [keyless({ t: "solid3d", parts: [{ shape: "prism", lying: true, base: [[0, 0], [3.2, 0], [1.6, 2.3]], h: hl, baseLabels: [u(g, unit), null, null], labels: { l: u(L, unit) } }],
          // gesuchte Dreieckshöhe nur als Frage angedeutet: orange gestrichelt mit „?“ (gesucht), ohne Länge
          segments: [{ from: [0, -hl / 2, 0], to: [0, -hl / 2, 2.3], dashed: true, color: "coral", label: "?" }] } as Content), keyless(text("Skizze, nicht maßstäblich")),
        text("G = ", nu(G, U2, [mk(V * L, "Teile V durch die Länge.")], { decimal: true }), "      Höhe des Dreiecks: ", nu(hd, unit, [mk(clean(G / g), "Das Dreieck: G = g · h : 2, also h = 2 · G : g."), mk(clean(V / g), "Erst G = V : Länge berechnen.")]))],
      `V = ${u(V, U3)} und die Länge ${u(L, unit)} sind bekannt. Was berechnest du daraus zuerst?`, `G = ${u(V, U3)} : ${u(L, unit)} = ${u(G, U2)}; h = 2 · ${u(G, U2)} : ${u(g, unit)} = ${u(hd, unit)}`,
      [W("Grundfläche", "G = V : Länge", [`G = ${u(V, U3)} : ${u(L, unit)} = ${u(G, U2)}`]), W("Dreieckshöhe", "h = 2 · G : g", [`h = 2 · ${u(G, U2)} : ${u(g, unit)} = ${u(hd, unit)}`])])],
  };
}

// prismavol-einheiten ----------------------------------------------------------------------------------------------

function volEinheiten(level: Level, rng: Rng): Draft {
  // Fassungsvermögen in Litern passend zum Gegenstand
  const ctx = pick(rng, [{ c: "aquarium", t: "Ein Aquarium", l: [20, 200], pron: "es" }, { c: "blumenkasten", t: "Ein Blumenkasten", l: [5, 25], pron: "er" }, { c: "regentonne", t: "Ein Wassertank", l: [100, 300], pron: "er" }, { c: "trog", t: "Ein Futtertrog", l: [20, 80], pron: "er" }, { c: "vase", t: "Eine prismenförmige Vase", l: [1, 5], pron: "sie" }, { c: "becken", t: "Ein Planschbecken", l: [200, 800], pron: "es" }]);
  const liters = () => (ctx.l[1] <= 25 ? dec(rng, ctx.l[0], ctx.l[1]) : randInt(rng, ctx.l[0], ctx.l[1]));
  if (level === 1) {
    // Maße in dm: erst das Volumen in dm³, dann in Litern (die Antwort steht nicht schon in der Aufgabe)
    const dims = retry(() => [randInt(rng, 1, 12), randInt(rng, 1, 6), randInt(rng, 1, 6)], (d) => d[0] * d[1] * d[2] >= ctx.l[0] * 0.5 && d[0] * d[1] * d[2] <= ctx.l[1] * 1.5, 100);
    const V = dims[0] * dims[1] * dims[2];
    const big = Math.max(...dims);
    const drawn = dims.map((d) => Math.max(d, 0.4 * big));
    const scaled = drawn.some((d, i) => d !== dims[i]);
    return {
      context: ctx.c,
      steps: [st(`${ctx.t} ist innen ${u(dims[0], "dm")} lang, ${u(dims[1], "dm")} breit und ${u(dims[2], "dm")} hoch. Wie viele Liter fasst ${ctx.pron}?`,
        [
        // sehr ungleiche Kanten (z. B. 1 dm lang) sähen wie eine Platte aus: gezeichnet wird jede Kante mindestens 40 % der längsten,
        // dann mit Hinweis „nicht maßstäblich“
        keyless({ t: "solid3d", parts: [{ shape: "cuboid", a: drawn[0], b: drawn[1], c: drawn[2], labels: { a: u(dims[0], "dm"), b: u(dims[1], "dm"), c: u(dims[2], "dm") } }] }), ...(scaled ? [keyless(text("Skizze, nicht maßstäblich"))] : []), text("V = ", nu(V, "dm³", [mk(dims[0] + dims[1] + dims[2], "Multipliziere Länge, Breite und Höhe.")]), " = ", nu(V, "ℓ", [mk(V * 1000, "1 dm³ ist genau 1 ℓ."), mk(clean(V / 1000), "1 dm³ ist genau 1 ℓ.")]))],
        "Volumen in dm³ berechnen; 1 dm³ = 1 ℓ.", `${dims.map((d) => u(d, "dm")).join(" · ")} = ${u(V, "dm³")} = ${u(V, "ℓ")}`,
        [W("Volumen", "Länge mal Breite mal Höhe.", [`V = ${dims.map((d) => u(d, "dm")).join(" · ")} = ${u(V, "dm³")}`]), W("Liter", "Ein Würfel mit 1 dm Kantenlänge fasst genau 1 Liter.", [`${u(V, "dm³")} = ${u(V, "ℓ")}`])])],
    };
  }
  if (level === 2) {
    const fromCm = chance50(rng);
    if (fromCm) {
      const Vc = Math.round(liters() * 1000);
      if (Vc === 100000) return volEinheiten(level, rng);
      return {
        context: ctx.c,
        steps: [
          st(`Überlege zuerst: Passen in ${ctx.t.charAt(0).toLowerCase() + ctx.t.slice(1)} mehr oder weniger als 100 ℓ?`,
            [choiceWith(rng, Vc > 100000 ? "mehr als 100 ℓ" : "weniger als 100 ℓ", [
              { option: Vc > 100000 ? "weniger als 100 ℓ" : "mehr als 100 ℓ", message: `100 ℓ sind 100 000 cm³ – vergleiche damit die ${u(Vc, "cm³")}.` },
            ])],
            "Rechne 100 ℓ in cm³ um: Wie oft passt 1000 cm³ hinein?",
            Vc > 100000 ? "Mehr als 100 ℓ: Die Maßzahl in cm³ ist größer als 100 000." : "Weniger als 100 ℓ: Die Maßzahl in cm³ ist kleiner als 100 000.",
            [W("Grenze in cm³ umrechnen", "Um zu vergleichen, brauche ich dieselbe Einheit. 1 ℓ sind 1000 cm³, also sind 100 ℓ genau 100 000 cm³.", ["100 ℓ = 100 · 1000 cm³ = 100 000 cm³"]), W("Mit dem Volumen vergleichen", `Das Volumen ist ${u(Vc, "cm³")}. Das ist ${Vc > 100000 ? "mehr" : "weniger"} als 100 000 cm³, also ${Vc > 100000 ? "mehr" : "weniger"} als 100 ℓ.`, [`${u(Vc, "cm³")} ${Vc > 100000 ? ">" : "<"} 100 000 cm³`])]),
          st(`${ctx.t} hat das Volumen ${u(Vc, "cm³")}. Wie viele Liter sind das?`, [text(`${u(Vc, "cm³")} = `, nu(clean(Vc / 1000), "ℓ", [mk(clean(Vc / 100), "1 ℓ = 1000 cm³ – teile durch 1000."), mk(clean(Vc / 10), "1 ℓ = 1000 cm³ – teile durch 1000.")], { decimal: true }))],
            `Wie viele cm³ hat 1 ℓ? In welche Richtung rechnest du von cm³ zu ℓ?`, `${u(Vc, "cm³")} : 1000 cm³/ℓ = ${u(Vc / 1000, "ℓ")}`, [W("Umrechnungszahl", "Ein Liter ist ein Würfel mit 10 cm Kantenlänge: 10 · 10 · 10 = 1000 cm³.", ["1 ℓ = 1000 cm³"]), W("Durch 1000 teilen", "Aus kleinen Einheiten (cm³) werden große (ℓ). Darum teile ich durch die Umrechnungszahl.", [`${u(Vc, "cm³")} : 1000 cm³/ℓ = ${u(Vc / 1000, "ℓ")}`])])],
      };
    }
    const Vm = pick(rng, [dec(rng, 0.2, 4.5, 2), randInt(rng, 1, 30)]);
    if (Vm === 1) return volEinheiten(level, rng);
    return {
      context: ctx.c + "-m3",
      steps: [
        st("Überlege zuerst: Passen in das Becken mehr oder weniger als 1000 ℓ?",
          [choiceWith(rng, Vm > 1 ? "mehr als 1000 ℓ" : "weniger als 1000 ℓ", [
            { option: Vm > 1 ? "weniger als 1000 ℓ" : "mehr als 1000 ℓ", message: `1 m³ = 1000 ℓ – vergleiche mit ${u(Vm, "m³")}.` },
          ])],
          "Rechne 1 m³ in Liter um: Wie viele dm³ sind das?",
          Vm > 1 ? "Mehr als 1000 ℓ: Das Becken fasst mehr als 1 m³." : "Weniger als 1000 ℓ: Das Becken fasst weniger als 1 m³.",
          [W("Grenze in Litern", "1 m³ ist ein Würfel mit 1 m Kantenlänge. Er fasst 1000 ℓ.", ["1 m³ = 1000 ℓ"]), W("Mit dem Volumen vergleichen", `Das Becken fasst ${u(Vm, "m³")}. Das ist ${Vm > 1 ? "mehr" : "weniger"} als 1 m³, also ${Vm > 1 ? "mehr" : "weniger"} als 1000 ℓ.`, [`${u(Vm, "m³")} ${Vm > 1 ? ">" : "<"} 1 m³`])]),
        st(`Ein Becken fasst ${u(Vm, "m³")}. Wie viele Liter sind das?`, [text(`${u(Vm, "m³")} = `, nu(clean(Vm * 1000), "ℓ", [mk(clean(Vm * 100), "1 m³ = 1000 dm³ = 1000 ℓ."), mk(clean(Vm * 1000000), "1 m³ = 1000 ℓ (nicht 1 000 000).")], { decimal: true }))],
          `Wie viele Liter hat ein m³? Rechne damit die ${u(Vm, "m³")} um.`, `${u(Vm, "m³")} · 1000 ℓ/m³ = ${u(Vm * 1000, "ℓ")}`, [W("Umrechnungszahl", "1 m = 10 dm, also ist 1 m³ = 10 · 10 · 10 dm³ = 1000 dm³. Und 1 dm³ ist 1 ℓ.", ["1 m³ = 1000 dm³ = 1000 ℓ"]), W("Mit 1000 malnehmen", "Aus einer großen Einheit (m³) wird eine kleine (ℓ). Darum multipliziere ich mit der Umrechnungszahl.", [`${u(Vm, "m³")} · 1000 ℓ/m³ = ${u(Vm * 1000, "ℓ")}`])])],
    };
  }
  // Füllhöhe aus Litern und Grundfläche in dm²
  const ctx3 = pick(rng, [{ c: "aquarium", t: "Ein Aquarium", G: [6, 20], h: [15, 45] }, { c: "regentonne", t: "Ein Wassertank", G: [20, 60], h: [30, 90] }, { c: "trog", t: "Ein Futtertrog", G: [5, 15], h: [10, 30] }, { c: "becken", t: "Ein Planschbecken", G: [150, 400], h: [10, 30] }, { c: "teich", t: "Ein Gartenteich mit senkrechten Wänden", G: [60, 200], h: [20, 60] }]);
  const G = randInt(rng, ctx3.G[0], ctx3.G[1]), hcm = randInt(rng, ctx3.h[0], ctx3.h[1]);
  const Vl = clean((G * hcm) / 10);
  return {
    context: ctx3.c + "-hoehe",
    steps: [st(`${ctx3.t} hat eine Grundfläche von ${u(G, "dm²")}. Es werden ${u(Vl, "ℓ")} Wasser eingefüllt. Wie hoch steht das Wasser in cm?`,
      [text("Höhe in dm: ", nu(clean(hcm / 10), "dm", [mk(clean(Vl * G), "Teile das Volumen durch die Grundfläche.")], { decimal: true }), "      Höhe in cm: ", nu(hcm, "cm", [mk(clean(hcm / 10), "Das ist die Höhe in dm. Rechne in cm um."), mk(hcm * 10, "1 dm = 10 cm.")]))],
      `${u(Vl, "ℓ")} Wasser auf ${u(G, "dm²")} Grundfläche: In welcher Einheit erhältst du die Höhe?`, `${u(Vl, "ℓ")} = ${u(Vl, "dm³")}; h = ${u(Vl, "dm³")} : ${u(G, "dm²")} = ${u(hcm / 10, "dm")} = ${u(hcm, "cm")}`,
      [W("Liter in dm³", "Ein Liter ist 1 dm³. So haben Volumen (dm³) und Grundfläche (dm²) zueinander passende Einheiten.", [`${u(Vl, "ℓ")} = ${u(Vl, "dm³")}`]), W("Höhe aus Volumen und Grundfläche", "Beim Quader ist V = G · h. Also ist h = V : G. Das Ergebnis hat die Einheit dm.", [`h = ${u(Vl, "dm³")} : ${u(G, "dm²")} = ${u(hcm / 10, "dm")}`]), W("In cm umrechnen", "Gefragt ist die Höhe in cm. 1 dm sind 10 cm.", [`${u(hcm / 10, "dm")} = ${u(hcm, "cm")}`])])],
  };
}

// prismavol-sachaufgabe --------------------------------------------------------------------------------------------

function volSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Kontext mit Genus (Ihr/Sein, sie/er) und passenden Maßen
    const ctx = pick(rng, [
      { c: "dachrinne", t: "Eine Dachrinne", poss: "Ihr", pron: "sie", a: [8, 14], h: [5, 9], L: [4, 12] },
      { c: "rinne", t: "Eine Regenrinne am Schuppen", poss: "Ihr", pron: "sie", a: [8, 12], h: [5, 8], L: [3, 8] },
      { c: "futter", t: "Eine Futterrinne im Stall", poss: "Ihr", pron: "sie", a: [20, 35], h: [12, 20], L: [2, 6] },
      { c: "blumen", t: "Ein Pflanzkasten für den Balkon", poss: "Sein", pron: "er", a: [16, 24], h: [14, 20], L: [1, 2] },
      { c: "trog", t: "Ein Wassertrog auf der Weide", poss: "Sein", pron: "er", a: [40, 60], h: [30, 45], L: [2, 4] },
    ]);
    const a = randInt(rng, ctx.a[0], ctx.a[1]), c = randInt(rng, Math.round(a * 0.5), a - 2), h = randInt(rng, ctx.h[0], ctx.h[1]), Lm = randInt(rng, ctx.L[0], ctx.L[1]);
    const G = clean(((a + c) * h) / 2), Vc = clean(G * Lm * 100), Vl = clean(Vc / 1000);
    return {
      context: ctx.c,
      steps: [{ ...st(`${ctx.t} ist ${u(Lm, "m")} lang. ${ctx.poss} Querschnitt ist ein Trapez (oben ${u(a, "cm")}, unten ${u(c, "cm")}, ${u(h, "cm")} tief). Wie viele Liter fasst ${ctx.pron}?`,
        [trapFig(a, c, (a - c) / 2, h, { a: u(a, "cm"), c: u(c, "cm"), h: u(h, "cm") }, { rot: 180 }), tbl(null, [[["Querschnitt G"], [nu(G, "cm²", trapMistakes(a, c, h), { decimal: true })]], [["Volumen"], [nu(Vc, "cm³", [mk(G * Lm, `Rechne die Länge in cm um: ${Lm} m = ${Lm * 100} cm.`)], { decimal: true })]], [["in Litern"], [nu(Vl, "ℓ", [mk(clean(Vc / 100), "1 ℓ = 1000 cm³.")], { decimal: true })]]])],
        `Der Querschnitt ist ein Trapez. Welche Maße brauchst du für seine Fläche, und was machst du mit der Länge ${u(Lm, "m")}?`, `G = (${u(a, "cm")} + ${u(c, "cm")}) · ${u(h, "cm")} : 2 = ${u(G, "cm²")}; V = ${u(G, "cm²")} · ${u(Lm * 100, "cm")} = ${u(Vc, "cm³")} = ${u(Vl, "ℓ")}`,
        [W("Querschnitt", "Trapez.", [`G = (${u(a, "cm")} + ${u(c, "cm")}) · ${u(h, "cm")} : 2 = ${u(G, "cm²")}`]), W("Volumen", "Mal Länge in cm.", [`V = ${u(G, "cm²")} · ${u(Lm * 100, "cm")} = ${u(Vc, "cm³")}`]), W("Liter", "", [`${u(Vc, "cm³")} : 1000 cm³/ℓ = ${u(Vl, "ℓ")}`])]), hintRetry: `Addiere die parallelen Seiten ${u(a, "cm")} + ${u(c, "cm")} = ${u(clean(a + c), "cm")}. Was rechnest du mit dieser Summe und der Tiefe ${u(h, "cm")}?` }],
    };
  }
  const Lp = pick(rng, [20, 25, 30, 40, 50]), B = pick(rng, [8, 10, 12, 15, 20]), d1 = pick(rng, [0.8, 1, 1.2]), d2 = pick(rng, [1.8, 2, 2.5, 3, 3.5]);
  const G = clean(((d1 + d2) * Lp) / 2), V = clean(G * B);
  const s = 12 / Lp;
  const P: Pt[] = [[0, 0], [Lp * s, 0], [Lp * s, d2 * s * 2.5], [0, d1 * s * 2.5]].map((p) => rp(p as Pt));
  const fig = fit([{ k: "polygon", points: P, fill: true, sideLabels: [u(Lp, "m"), u(d2, "m"), null, u(d1, "m")] }, { k: "text", at: rp([Lp * s / 2, d2 * s * 2.5 + 0.8]), text: "Seitenansicht (Tiefen überhöht gezeichnet)" }]);
  if (level === 2) {
    return {
      context: "schwimmbad",
      intro: [text(`Ein Schwimmbecken ist ${u(Lp, "m")} lang und ${u(B, "m")} breit. Der Boden ist schräg: Das Wasser ist vorn ${u(d1, "m")} und hinten ${u(d2, "m")} tief.`)],
      steps: [{ ...st("Berechne den Querschnitt (Seitenfläche) und das Wasservolumen.", [fig, text("G = ", nu(G, "m²", trapMistakes(d1, d2, Lp), { decimal: true }), "      V = ", nu(V, "m³", [mk(clean(Lp * B * d2), "Das Becken ist nicht überall so tief: Der Querschnitt ist ein Trapez."), mk(clean(Lp * B * d1), "Das Becken wird hinten tiefer: Der Querschnitt ist ein Trapez.")], { decimal: true }))],
        "Die Seitenansicht zeigt das Trapez. Welche Strecke des Beckens ist dann die Höhe des Prismas?",
        `G = (${u(d1, "m")} + ${u(d2, "m")}) · ${u(Lp, "m")} : 2 = ${u(G, "m²")}; V = ${u(G, "m²")} · ${u(B, "m")} = ${u(V, "m³")}`,
        [W("Grundfläche", "Trapez mit den parallelen Seiten " + fmt(d1) + " m und " + fmt(d2) + " m, Abstand " + Lp + " m.", [`G = (${u(d1, "m")} + ${u(d2, "m")}) · ${u(Lp, "m")} : 2 = ${u(G, "m²")}`]), W("Volumen", "Mal Breite.", [`V = ${u(G, "m²")} · ${u(B, "m")} = ${u(V, "m³")}`])]), hintRetry: `Halbieren: ${u(Lp, "m")} : 2 = ${u(clean(Lp / 2), "m")}. Was rechnest du mit diesem Wert und der Summe der parallelen Seiten?` }],
    };
  }
  const rate = pick(rng, [300, 400, 500, 600, 750, 800]);
  const Vl = V * 1000, minutes = Vl / rate, hours = minutes / 60;
  return {
    context: "fuellzeit",
    intro: [text(`Ein Schwimmbecken ist ${u(Lp, "m")} lang und ${u(B, "m")} breit, vorn ${u(d1, "m")} und hinten ${u(d2, "m")} tief. Eine Pumpe füllt ${rate} Liter pro Minute.`)],
    steps: [{ ...st("Wie lange dauert es, das Becken zu füllen?", [fig, tbl(null, [[["Volumen"], [nu(V, "m³", trapMistakes(d1, d2, Lp).map((m2) => ({ ...m2, value: clean(m2.value * B) })), { decimal: true })]], [["in Litern"], [nu(Vl, "ℓ", [mk(clean(V * 100), "1 m³ = 1000 ℓ.")], { decimal: true })]], [["Füllzeit"], [nu(hours, "h", [mk(clean(Math.round(minutes * 10) / 10), "Das sind Minuten. Teile durch 60.")], { decimal: true, round: 1 })]]])],
      `Die Pumpe schafft ${rate} ℓ pro Minute. Was rechnest du mit dem Volumen in Litern, und wie kommst du auf Stunden?`,
      `V = (${u(d1, "m")} + ${u(d2, "m")}) · ${u(Lp, "m")} : 2 · ${u(B, "m")} = ${u(V, "m³")} = ${u(Vl, "ℓ")}; ${u(Vl, "ℓ")} : ${rate} ℓ/min ${Number.isInteger(minutes * 10) ? "=" : "≈"} ${fmt(Math.round(minutes * 10) / 10)} min ≈ ${fmt(Math.round(hours * 10) / 10)} h`,
      [W("Volumen", "Trapez-Querschnitt mal Breite.", [`${u(V, "m³")} = ${u(Vl, "ℓ")}`]), W("Minuten", "Durch die Pumpleistung.", [`${u(Vl, "ℓ")} : ${rate} ℓ/min ${Number.isInteger(minutes * 10) ? "=" : "≈"} ${fmt(Math.round(minutes * 10) / 10)} min`]), W("Stunden", "Durch 60, auf Zehntel runden.", [`≈ ${fmt(Math.round(hours * 10) / 10)} h`])]), hintRetry: [V, Vl, clean(hours)].some((v) => clean(v) === clean(d1 + d2) || String(clean(v)) === String(clean(d1 + d2)).replace(".", "")) ? `Addiere vorn und hinten die beiden Tiefen. Was rechnest du mit dieser Summe und der Länge ${u(Lp, "m")}?` : `Addiere vorn und hinten ${u(d1, "m")} + ${u(d2, "m")} = ${u(clean(d1 + d2), "m")}. Was rechnest du damit und mit der Länge ${u(Lp, "m")}?` }],
  };
}

// prismavol-veraendern ----------------------------------------------------------------------------------------------


function volVeraendern(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "dm", "m"]);
  const U2 = unit + "²", U3 = unit + "³";
  const MULT = ["halbiert sich", "bleibt gleich", "wird 2-mal so groß", "wird 3-mal so groß", "wird 4-mal so groß", "wird 8-mal so groß", "wird 9-mal so groß", "wird 27-mal so groß"];
  const multIdx = (f: number) => ({ 0.5: 0, 1: 1, 2: 2, 3: 3, 4: 4, 8: 5, 9: 6, 27: 7 } as Record<number, number>)[f];
  if (level === 1) {
    // Was ändert sich (Höhe oder Grundfläche) und um welchen Faktor – wechselnd
    const G = 2 * randInt(rng, 2, 15), h = 2 * randInt(rng, 1, 6);
    const what = pick(rng, ["h", "h", "G"] as const), k = pick(rng, [2, 3, 0.5]);
    const G2 = what === "G" ? clean(G * k) : G, h2 = what === "h" ? clean(h * k) : h;
    const verb = k === 2 ? "verdoppelt" : k === 3 ? "verdreifacht" : "halbiert";
    const V1 = G * h, V2 = clean(G2 * h2);
    return {
      steps: [st(`Ein Prisma hat G = ${u(G, U2)} und h = ${u(h, unit)}. ${what === "h" ? "Die Höhe" : "Die Grundfläche"} wird ${verb}.`,
        [tbl([[""], ["G"], ["h"], ["V"]], [[["vorher"], [u(G, U2)], [u(h, unit)], [nu(V1, U3)]], [["nachher"], [u(G2, U2)], [u(h2, unit)], [nu(V2, U3, [mk(clean(V1 * k * k), "Nur ein Faktor ändert sich, nicht beide.")], { decimal: true })]]]),
          text("Das Volumen ", sel(MULT, multIdx(k)))],
        `Vorher ist G = ${u(G, U2)} und h = ${u(h, unit)}. Was wird aus dem Produkt, wenn ${what === "h" ? "h" : "G"} ${verb} wird?`, `${u(G, U2)} · ${u(h, unit)} = ${u(V1, U3)}; ${u(G2, U2)} · ${u(h2, unit)} = ${u(V2, U3)} – ${k === 0.5 ? "halb so viel" : `${k}-mal so viel`}.`,
        [W("Vorher", "", [`${u(G, U2)} · ${u(h, unit)} = ${u(V1, U3)}`]), W("Nachher", "Ein Faktor ändert sich → das Produkt ändert sich im selben Verhältnis.", [`${u(G2, U2)} · ${u(h2, unit)} = ${u(V2, U3)}`])])],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 1, 6), b = randInt(rng, 1, 6), c = randInt(rng, 1, 6);
    const k = pick(rng, [2, 2, 3]);
    const V = a * b * c, O = 2 * (a * b + a * c + b * c);
    const verb = k === 2 ? "verdoppelt" : "verdreifacht";
    return {
      steps: [st(`Bei einem Quader (${a} ${unit} × ${b} ${unit} × ${c} ${unit}) werden alle Kanten ${verb}.`,
        [tbl([[""], ["V"], ["O"]], [[["vorher"], [nu(V, U3)], [nu(O, U2)]], [["nachher"], [nu(k ** 3 * V, U3, [mk(k * V, `Alle drei Kanten werden ${verb}: ${k} · ${k} · ${k}.`), mk(k * k * V, `Alle drei Kanten werden ${verb}: ${k} · ${k} · ${k}.`)])], [nu(k * k * O, U2, [mk(k * O, `Jede Fläche hat zwei veränderte Seiten: ${k} · ${k}.`), mk(k ** 3 * O, `Flächen haben nur zwei Seiten: Faktor ${k} · ${k}.`)])]]]),
          text("Das Volumen ", sel(MULT, multIdx(k ** 3)), ", die Oberfläche ", sel(MULT, multIdx(k * k)), ".")],
        `Die Kanten ${a}, ${b} und ${c} werden ${verb}. Was passiert mit V, was mit einer Seitenfläche?`, `V: ${u(V, U3)} → ${u(k ** 3 * V, U3)} (· ${k ** 3}); O: ${u(O, U2)} → ${u(k * k * O, U2)} (· ${k * k})`,
        [W("Volumen", `${k} · ${k} · ${k} = ${k ** 3}`, [`${u(V, U3)} · ${k ** 3} = ${u(k ** 3 * V, U3)}`]), W("Oberfläche", `${k} · ${k} = ${k * k}`, [`${u(O, U2)} · ${k * k} = ${u(k * k * O, U2)}`])])],
    };
  }
  const sets: Record<number, [number, number, number][]> = {
    64: [[4, 4, 4], [2, 4, 8], [2, 2, 16], [1, 8, 8]], 72: [[3, 4, 6], [2, 6, 6], [2, 4, 9], [3, 3, 8], [1, 8, 9]], 216: [[6, 6, 6], [3, 6, 12], [4, 6, 9], [2, 9, 12], [3, 8, 9]],
    48: [[3, 4, 4], [2, 4, 6], [2, 3, 8], [1, 6, 8]], 36: [[3, 3, 4], [2, 3, 6], [1, 6, 6], [2, 2, 9]], 120: [[4, 5, 6], [3, 5, 8], [2, 6, 10], [4, 3, 10]],
  };
  const Vv = pick(rng, Object.keys(sets).map(Number));
  const uu = unit === "m" ? "cm" : unit, UU2 = uu + "²", UU3 = uu + "³";
  const chosen = sample(rng, sets[Vv], 3);
  const Os = chosen.map(([a, b, c]) => 2 * (a * b + a * c + b * c));
  const best = Os.indexOf(Math.min(...Os));
  const names = ["A", "B", "C"];
  return {
    steps: [{ ...st(`Drei Schachteln haben alle das Volumen ${u(Vv, UU3)}. Berechne die Oberflächen. Welche braucht am wenigsten Material?`,
      [tbl([["Quader"], ["Maße"], ["O"]], chosen.map(([a, b, c], i) => [[names[i]], [`${a} × ${b} × ${c}`], [nu(Os[i], UU2, [mk(a * b * c, "Das ist das Volumen."), mk(a * b + a * c + b * c, "Jede Fläche kommt zweimal vor.")])]])),
        text("Am wenigsten Material braucht ", sel(names, best), ".")],
      `Ein Quader hat 3 Paare gleicher Flächen. Wie kommst du bei A (${chosen[0].join(" × ")}) mit ${chosen[0][0]} · ${chosen[0][1]}, ${chosen[0][0]} · ${chosen[0][2]} und ${chosen[0][1]} · ${chosen[0][2]} auf O?`, chosen.map(([a, b, c], i) => `${names[i]}: 2 · (${u(a * b, UU2)} + ${u(a * c, UU2)} + ${u(b * c, UU2)}) = ${u(Os[i], UU2)}`).join("; "),
      [W("Oberflächen", "", chosen.map(([a, b, c], i) => `${names[i]}: 2 · (${u(a * b, UU2)} + ${u(a * c, UU2)} + ${u(b * c, UU2)}) = ${u(Os[i], UU2)}`)), W("Vergleich", "Der würfelähnlichste Quader hat die kleinste Oberfläche.", [names[best]])]), hintRetry: `Bei A: ${chosen[0][0] * chosen[0][1]} + ${chosen[0][0] * chosen[0][2]} + ${chosen[0][1] * chosen[0][2]} = ${chosen[0][0] * chosen[0][1] + chosen[0][0] * chosen[0][2] + chosen[0][1] * chosen[0][2]}. Was machst du damit, weil jede Fläche zweimal vorkommt?` }],
  };
}

// @@SECTIONS@@

// ===========================================================================
// Export

/** Kanten bzw. Linien mit gemeinsamer Ecke, die fast in einer Flucht laufen (0,8° … 8°), machen eine Figur unlesbar */
function figureNearlyDegenerate(fig: Fig): boolean {
  const segs: [Pt, Pt][] = [];
  for (const it of fig.items) {
    if (it.k === "segment") segs.push([it.from, it.to]);
    if (it.k === "polygon") it.points.forEach((p, i) => segs.push([p, it.points[(i + 1) % it.points.length]]));
  }
  const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [a, b] = segs[i], [c, d] = segs[j];
    if (![[a, c], [a, d], [b, c], [b, d]].some(([p, q]) => near(p, q))) continue;
    const d1 = subP(b, a), d2 = subP(d, c);
    const L1 = Math.hypot(...d1), L2 = Math.hypot(...d2);
    if (L1 < 0.3 || L2 < 0.3) continue;
    const sin = Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) / (L1 * L2);
    if (sin > 0.014 && sin < 0.139) return true;
  }
  return false;
}

/** Block, dessen Aufgaben neu erzeugt werden, solange eine Figur fast entartet ist (höchstens 25 Versuche) */
const safeBlock = (id: string, gen: (level: Level, rng: Rng) => Draft): BlockDef => block(id, (level, rng) => {
  const g = globalThis as { __k8Fallback?: number };
  g.__k8Fallback = 0;
  let draft = gen(level, rng);
  for (let i = 0; i < 25; i++) {
    // Höhenmaß passte nicht an seine Höhe (Ausweichname): neu würfeln
    const fell = (g.__k8Fallback ?? 0) > 0;
    g.__k8Fallback = 0;
    const figs = [...(draft.intro ?? []), ...draft.steps.flatMap((s) => s.content)].flatMap((c) => (c.t === "figure" ? [c] : c.t === "choice" && c.cards ? c.cards.filter((k): k is Fig => k.t === "figure") : c.t === "match" && c.rightCards ? c.rightCards.filter((k): k is Fig => k.t === "figure") : []));
    if (!fell && !figs.some(figureNearlyDegenerate)) return draft;
    draft = gen(level, rng);
  }
  return draft;
});

export const k8FlaechenBlocks: BlockDef[] = [
  safeBlock("dreieckfl-hoehe-erkennen", hoeheErkennen),
  safeBlock("dreieckfl-berechnen", dreieckBerechnen),
  safeBlock("dreieckfl-auswaehlen", dreieckAuswaehlen),
  safeBlock("dreieckfl-messen", dreieckMessen),
  safeBlock("dreieckfl-gitter", dreieckGitter),
  safeBlock("dreieckfl-rueckwaerts", dreieckRueckwaerts),
  safeBlock("dreieckfl-sachaufgabe", dreieckSach),
  safeBlock("parafl-berechnen", paraBerechnen),
  safeBlock("parafl-zwei-hoehen", paraZweiHoehen),
  safeBlock("parafl-gitter", paraGitter),
  safeBlock("parafl-rueckwaerts", paraRueckwaerts),
  safeBlock("parafl-umfang-vergleichen", paraUmfang),
  safeBlock("parafl-sachaufgabe", paraSach),
  safeBlock("trapezfl-erkennen", trapErkennen),
  safeBlock("trapezfl-berechnen", trapBerechnen),
  safeBlock("trapezfl-gitter", trapGitter),
  safeBlock("trapezfl-rueckwaerts", trapRueckwaerts),
  safeBlock("trapezfl-begruenden", trapBegruenden),
  safeBlock("trapezfl-sachaufgabe", trapSach),
  safeBlock("vieleckfl-zerlegen", vieleckZerlegen),
  safeBlock("vieleckfl-ergaenzen", vieleckErgaenzen),
  safeBlock("vieleckfl-gitter", vieleckGitter),
  safeBlock("vieleckfl-grundriss", vieleckGrundriss),
  safeBlock("vieleckfl-raute-drachen", rauteDrachen),
  safeBlock("vieleckfl-annaehern", vieleckAnnaehern),
  safeBlock("prisma-erkennen", prismaErkennen),
  safeBlock("prisma-eigenschaften", prismaEigenschaften),
  safeBlock("prisma-netz-pruefen", prismaNetzPruefen),
  safeBlock("prisma-netz-zuordnen", prismaNetzZuordnen),
  safeBlock("prisma-oberflaeche", prismaOberflaeche),
  safeBlock("prisma-mantel", prismaMantel),
  safeBlock("prisma-sachaufgabe", prismaSach),
  safeBlock("prismaschraeg-regeln", schraegRegeln),
  safeBlock("prismaschraeg-ansichten", schraegAnsichten),
  safeBlock("prismaschraeg-masse", schraegMasse),
  safeBlock("prismavol-grundflaeche", volGrundflaeche),
  safeBlock("prismavol-berechnen", volBerechnen),
  safeBlock("prismavol-zusammengesetzt", volZusammen),
  safeBlock("prismavol-rueckwaerts", volRueckwaerts),
  safeBlock("prismavol-einheiten", volEinheiten),
  safeBlock("prismavol-sachaufgabe", volSach),
  safeBlock("prismavol-veraendern", volVeraendern),
  // @@EXPORTS@@
];
