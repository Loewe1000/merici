// Klasse 7 · Kapitel 4 Kongruente Figuren (4.1–4.7 und Streifzug DGS).
// Siehe docs/AUFGABEN-LEITFADEN.md.
// Konstruktionen: Das Kind trägt Winkel selbst an (AngleGap, auch im Uhrzeigersinn), schlägt Kreise mit dem Zirkel
// (CircleGap), setzt Schnittpunkte (place) und misst danach im exakten Bild mit dem Geodreieck (1 cm = 2 Kästchen,
// Toleranz 1 mm bzw. 2°). Konstruktionsschritte ordnen (sort mit gleichrangigen Gruppen), Beschreibung mit Lücken.
// Rechnen an Skizzen: Planfiguren sind Skizzen (nicht maßstäblich, Winkelart stimmt).
// Weggelassen (fehlender Eingabetyp): kongruenz-zerlegen (Färben in mehreren Farben mit Formprüfung).

import type { BlockDef, CircleGap, ConstrContent, ConstrElem, Content, FigureItem, GridPointGap, Inline, Level, Pt, Rng, SelectGap, Step } from "../types";
import {
  arcMark, dist, figure, mistake, num, pick, polar, pt, randInt, rightMark, sample, seg, sel, shuffle, single,
  step, text, truthTable, txt, type Draft,
} from "./util-f6-k3";
import {
  ABC, area, cm, wmark, congruent, DEF, dn, fmt, KPC, makeKonstr, nudge, normalize, ORTHO, perimeter, PLAN_STEP, planItems,
  polyH, polyW, properlyCongruent, randomPoly, S, SAETZE, scaled, shiftPoly, solvePieces, sortSteps, triAngles, triCongruent, triItems,
  triSides, triSSS, triWSW, W, type Konstr, type KonstrKind, type Names, type Piece, type Poly, type Satz, type Tri,
} from "./util-f7-k45";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { ABBR } from "@schule/luecken/src/content/nameRegeln";
import { constrCards, constrResolve } from "@schule/luecken/src/content/constr";
import { multiChoice } from "./util-common";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });
/** Zweiter Tipp nach dem ersten Fehler: erweitert einen Schritt nur um hintRetry. */
const retry = (s: Step, text: string): Step => ({ ...s, hintRetry: text });
const LETTERS = ["B", "C", "D", "E", "F", "G"];

function truthTableWhy(rows: { text: string; ok: boolean; why: string }[]): Content {
  const node = truthTable(rows) as Extract<Content, { t: "table" }>;
  node.rows.forEach((row, i) => {
    const cell = row[1]?.[0];
    if (cell && typeof cell === "object" && "gap" in cell && cell.gap === "select") {
      (cell as SelectGap).mistakes = [{ option: rows[i].ok ? 1 : 0, message: rows[i].why, why: rows[i].why }];
    }
  });
  return node;
}

// ===========================================================================
// Bilder (Phase 2): Zirkel-Skizzen je Konstruktionsschritt, Planfiguren mit den gegebenen Stücken, Stäbe
// Alle Bilder ohne Zufall (rng bleibt unberührt) und so eingebaut, dass der Fingerabdruck gleich bleibt (keyless/keyLike).
// ===========================================================================

type CDef = Pick<ConstrContent, "steps" | "given">;
type SortNode = Extract<Content, { t: "sort" }>;

/** Rollen der Grundkonstruktion (wie makeKonstr): Startseite P[u]P[v], P[start] entsteht zuletzt */
function konstrRoles(k: Konstr, n: Names): { start: number; u: number; v: number } {
  const seg0 = k.steps[0].match(/Strecke (\S+)/)![1];
  const start = n.P.findIndex((q) => !seg0.includes(q));
  const u = n.P.indexOf(k.steps[1].match(/um (\S) |in (\S) /)!.slice(1).find(Boolean)!);
  return { start, u, v: 3 - start - u };
}

/**
 * Zirkel-Skizzen zu den Schritten von makeKonstr (sss, sws, wsw), Schritt für Schritt wie k.steps: P[u] links, P[v] rechts,
 * P[start] oben. Kurze Beschriftungen (Namen, „r = b“), die Maße stehen in der Aufgabe.
 */
function konstrDef(k: Konstr, n: Names): CDef {
  const { start, u, v } = konstrRoles(k, n);
  const S3 = triSides(k.tri), W3 = triAngles(k.tri);
  const base = { text: `Strecke ${n.P[u]}${n.P[v]}`, add: [
    { k: "pt", id: "U", at: [0, 0], label: n.P[u] }, { k: "pt", id: "V", at: [S3[start], 0], label: n.P[v] },
    { k: "seg", from: "U", to: "V", label: n.s[start] },
  ] as ConstrElem[] };
  const angU: ConstrElem = { k: "angle", at: "U", from: "V", to: W3[u], label: n.w[u] };
  if (k.kind === "sss") {
    return { steps: [base,
      { text: `Kreis um ${n.P[u]}`, add: [{ k: "circle", id: "ku", center: "U", r: S3[v], arc: { around: "T", span: 60 }, label: `r = ${n.s[v]}`, labelAt: "nw" }] },
      { text: `Kreis um ${n.P[v]}`, add: [{ k: "circle", id: "kv", center: "V", r: S3[u], arc: { around: "T", span: 50 }, label: `r = ${n.s[u]}`, labelAt: "ne" }] },
      { text: `Schnittpunkt ${n.P[start]}`, add: [{ k: "pt", id: "T", cut: ["ku", "kv"], pick: "up", label: n.P[start] }] },
      { text: "Verbinden", add: [{ k: "seg", from: "T", to: "U" }, { k: "seg", from: "T", to: "V" }] },
    ] };
  }
  if (k.kind === "sws") {
    return { steps: [base,
      { text: `Winkel ${n.w[u]}`, add: [{ k: "ray", id: "s", from: "U", angle: W3[u], len: S3[v] + 1.2 }, angU] },
      { text: `${n.s[v]} abtragen`, add: [{ k: "circle", id: "kc", center: "U", r: S3[v], arc: { around: "T", span: 30 }, label: `r = ${n.s[v]}`, labelAt: "se" }, { k: "pt", id: "T", cut: ["kc", "s"], label: n.P[start] }] },
      { text: "Verbinden", add: [{ k: "seg", from: "T", to: "V" }] },
    ] };
  }
  // wsw: Schenkel nur bis kurz hinter den Schnittpunkt, sonst sieht er wie eine Kreuzung zweier Geraden aus
  return { steps: [base,
    { text: `Winkel ${n.w[u]}`, add: [{ k: "ray", id: "ru", from: "U", angle: W3[u], len: S3[v] * 1.25 }, angU] },
    { text: `Winkel ${n.w[v]}`, add: [{ k: "ray", id: "rv", from: "V", angle: 180 - W3[v], len: S3[u] * 1.25 }, { k: "angle", at: "V", from: "U", to: 180 - W3[v], label: n.w[v] }] },
    { text: `Schnittpunkt ${n.P[start]}`, add: [{ k: "pt", id: "T", cut: ["ru", "rv"], label: n.P[start] }] },
    { text: `Winkel ${n.w[start]} messen`, add: [{ k: "angle", at: "T", from: "U", to: "V", label: n.w[start] }] },
  ] };
}

/** kurze Kartennamen der ersten vier Schritte (unter dem Bild) */
function konstrNames(k: Konstr, n: Names): string[] {
  const { start, u, v } = konstrRoles(k, n);
  const seg0 = k.steps[0].match(/Strecke (\S+)/)![1];
  if (k.kind === "sss") return [`Strecke ${seg0}`, `Kreis um ${n.P[u]}`, `Kreis um ${n.P[v]}`, `Punkt ${n.P[start]}`];
  if (k.kind === "sws") return [`Strecke ${seg0}`, `Winkel ${n.w[u]}`, `${n.s[v]} abtragen`, "Verbinden"];
  return [`Strecke ${seg0}`, `Winkel ${n.w[u]}`, `Winkel ${n.w[v]}`, `Punkt ${n.P[start]}`];
}

/**
 * Sortierkarten mit Zirkel-Skizze: Karte i zeigt nur den Schritt, der auf ihr steht (constrCards, frühere Schritte nicht) – nie
 * die fertige Konstruktion. names = kurze Kartennamen statt der Sätze. Fingerabdruck wie die Textfassung (keyLike).
 */
function stepCards(node: SortNode, list: string[], def: CDef, names?: string[]): Content {
  const order = node.items.map((item) => list.indexOf(item));
  const cards = constrCards(fixedCuts({ ...def, steps: def.steps.slice(0, list.length) }), order);
  return keyLike({ ...node, ...(names ? { items: order.map((i) => names[i]) } : {}), cards }, node);
}

/**
 * Für Sortierkarten: Schnittpunkte als feste Punkte. Sonst zeigt eine Karte, die einen Schnittpunkt benutzt (Verbinden, Winkel
 * messen) oder setzt, auch die Linien, auf denen er liegt – mit der Grundseite ergäbe das schon das fertige Dreieck und verriete
 * den letzten Schritt.
 */
function fixedCuts(def: CDef): CDef {
  const at = new Map<string, Pt>();
  for (const item of constrResolve(def)) if (item.kind === "pt" && item.id !== undefined) at.set(item.id, item.p);
  return {
    ...def,
    steps: def.steps.map((st) => ({ ...st, add: st.add.map((e): ConstrElem => (e.k === "pt" && (e.cut || e.mid)
      ? { k: "pt", id: e.id, at: at.get(e.id)!, ...(e.label ? { label: e.label } : {}), ...(e.labelAt ? { labelAt: e.labelAt } : {}), ...(e.dot === false ? { dot: false } : {}) }
      : e)) })),
  };
}

/** Ecken eines Dreiecks nach seinen Maßen (A links, B rechts, C oben; Bild-y nach unten), auf höchstens w × h Kästchen */
function triPts(t: Tri, w = 9, h = 6.5): [Pt, Pt, Pt] {
  const C = polar([0, 0], t.b, t.al);
  const xs = [0, t.c, C[0]];
  const k = Math.min(w / (Math.max(...xs) - Math.min(...xs)), h / Math.max(0.5, -C[1]));
  return [[0, 0], [t.c * k, 0], [C[0] * k, C[1] * k]];
}

/** Planfigur-Form (nicht maßstäblich, alle Winkel spitz) für Skizzen, die nur die Lage der Stücke zeigen */
const PLAN_TRI: [Pt, Pt, Pt] = [[0, 0], [9, 0], [3.5, -6]];

/**
 * Dreieck mit den gegebenen Stücken: Seiten farbig (wie in der Planfigur) mit Namen bzw. Wert, Winkelbögen nur an den gegebenen
 * Winkeln. Leere Namen (Strecken über Eckpunkte benannt) bleiben unbeschriftet.
 */
function piecesFig(P: [Pt, Pt, Pt], n: Names, sides: number[], angles: number[], o: { sideText?: (i: number) => string; angleText?: (i: number) => string; margin?: number; /** Zusatz (z. B. zweites Dreieck gestrichelt); Winkelangabe dann innen am Bogen */ extra?: FigureItem[] } = {}): Content {
  const sideLabels = [0, 1, 2].map((i) => (sides.includes(i) ? (o.sideText ? o.sideText(i) : n.s[i]) || null : null));
  const ang = angles.map((i) => ({ i, label: (o.angleText ? o.angleText(i) : n.w[i]) || undefined, color: "accent" as const }));
  // Winkel mit Wert („α = 35°“): Bogen gut sichtbar, die Angabe dicht außen am Scheitel (wmark setzt sie für lange Texte weit weg)
  const valued = ang.filter((a) => a.label?.includes("="));
  const marks = valued.flatMap((a): FigureItem[] => {
    const V = P[a.i], p = P[(a.i + 1) % 3], q = P[(a.i + 2) % 3];
    const u = (Q: Pt): Pt => { const L = Math.hypot(Q[0] - V[0], Q[1] - V[1]) || 1; return [(Q[0] - V[0]) / L, (Q[1] - V[1]) / L]; };
    const m: Pt = [u(p)[0] + u(q)[0], u(p)[1] + u(q)[1]], L = Math.hypot(m[0], m[1]) || 1;
    const R = 0.9 + (0.55 + a.label!.length * 0.22) * 0.35;
    // Angabe innen am (größeren) Bogen, damit sie sichtbar zum Winkel gehört; nur bei sehr spitzem Winkel ist dort kein Platz –
    // dann dicht außen am Scheitel
    const open = Math.acos(Math.max(-1, Math.min(1, u(p)[0] * u(q)[0] + u(p)[1] * u(q)[1]))) * 180 / Math.PI;
    if (o.extra?.length || open >= 28) return [arcMark(V, p, q, a.label, { color: "accent", r: 1.8 })];
    return [arcMark(V, p, q, undefined, { color: "accent", r: 1.3 }), { k: "text", at: [V[0] - (R * m[0]) / L, V[1] - (R * m[1]) / L], text: a.label! }];
  });
  // spitze Winkel (< 55°) mit Namen: der Name säße sonst flach auf der Seite (Unterlänge von „β“ schneidet die Linie) –
  // deshalb auf der Winkelhalbierenden so weit hinaus, dass er etwa 0,8 Kästchen über bzw. neben den Schenkeln steht
  const narrow = ang.filter((a) => !valued.includes(a) && a.label && !o.extra?.length).filter((a) => {
    const V = P[a.i], p = P[(a.i + 1) % 3], q = P[(a.i + 2) % 3];
    const d1 = Math.atan2(p[1] - V[1], p[0] - V[0]), d2 = Math.atan2(q[1] - V[1], q[0] - V[0]);
    let open = Math.abs(d1 - d2) * 180 / Math.PI;
    if (open > 180) open = 360 - open;
    return open < 55;
  });
  const narrowMarks = narrow.flatMap((a): FigureItem[] => {
    const V = P[a.i], p = P[(a.i + 1) % 3], q = P[(a.i + 2) % 3];
    const u = (Q: Pt): Pt => { const L = Math.hypot(Q[0] - V[0], Q[1] - V[1]) || 1; return [(Q[0] - V[0]) / L, (Q[1] - V[1]) / L]; };
    const m: Pt = [u(p)[0] + u(q)[0], u(p)[1] + u(q)[1]], L = Math.hypot(m[0], m[1]) || 1;
    const half = Math.acos(Math.max(-1, Math.min(1, u(p)[0] * u(q)[0] + u(p)[1] * u(q)[1]))) / 2;
    const d = Math.min(3.4, Math.max(2.2, 1.1 / Math.sin(half)));
    return [arcMark(V, p, q, undefined, { color: "accent", r: 1.3 }), { k: "text", at: [V[0] + (d * m[0]) / L, V[1] + (d * m[1]) / L], text: a.label! }];
  });
  return figure([...triItems(P, { names: n, sideLabels, mark: sides, angles: ang.filter((a) => !valued.includes(a) && !narrow.includes(a)) }), ...marks, ...narrowMarks, ...(o.extra ?? [])], { margin: o.margin ?? 1.8 });
}

/**
 * Skizzen je Tabellenzeile als Tipp (nicht in der Aufgabe): an der Skizze mit den markierten gegebenen Stücken ist das fehlende
 * Stück schon abzulesen – die Aufgabe soll es aus den Namen erschließen lassen.
 */
function figHint(figs: Content[]): Content[] {
  return [text("Skizzen (nicht maßstäblich), markiert sind die gegebenen Stücke:"), { t: "figrow", items: figs.map((content, k) => ({ content, label: `Zeile ${k + 1}` })) }];
}

/** Text (z. B. Winkelname) innen in jeder Ecke, ohne Bogen: auf der Winkelhalbierenden im Abstand d vom Scheitel */
function cornerTexts(P: [Pt, Pt, Pt], texts: readonly string[], d = 1.25): FigureItem[] {
  return P.map((V, i) => {
    const u = (Q: Pt): Pt => { const L = Math.hypot(Q[0] - V[0], Q[1] - V[1]); return [(Q[0] - V[0]) / L, (Q[1] - V[1]) / L]; };
    const a = u(P[(i + 1) % 3]), b = u(P[(i + 2) % 3]);
    const m: Pt = [a[0] + b[0], a[1] + b[1]], L = Math.hypot(m[0], m[1]);
    return { k: "text", at: [V[0] + (d * m[0]) / L, V[1] + (d * m[1]) / L], text: texts[i] } as FigureItem;
  });
}

/** Namen nur für die Ecken (Strecken und Winkel über die Eckpunkte benannt) */
const cornerNames = (L: string[]): Names => ({ P: [L[0], L[1], L[2]], s: ["", "", ""], w: ["", "", ""] });

// ===========================================================================
// 4.1 Kongruenz
// ===========================================================================

type GridNode = Extract<Content, { t: "grid" }>;

/** Figuren in Fächern nebeneinander (cols je Zeile) auf Kästchenpapier, zufällig im Fach verschoben */
function layoutGrid(rng: Rng, figs: { poly: Poly; label: string }[], cols: number): GridNode {
  const slotW = Math.max(...figs.map((f) => polyW(f.poly))) + 2;
  const slotH = Math.max(...figs.map((f) => polyH(f.poly))) + 2;
  const rows = Math.ceil(figs.length / cols);
  const polygons = figs.map((f, i) => {
    const P = normalize(f.poly);
    const col = i % cols, row = Math.floor(i / cols);
    const dx = col * slotW + 1 + randInt(rng, 0, slotW - 2 - polyW(P));
    const dy = row * slotH + 1 + randInt(rng, 0, slotH - 2 - polyH(P));
    return { points: shiftPoly(P, dx, dy), label: f.label };
  });
  return { t: "grid", cols: cols * slotW + 1, rows: rows * slotH + 1, polygons };
}

// kongruenz-figuren-erkennen ----------------------------------------------------

function figurenErkennen(level: Level, rng: Rng): Draft {
  const n = pick(rng, level === 1 ? [3, 4, 4] : [3, 4, 4, 5]);
  const base = randomPoly(rng, n, level === 3 ? 3 : 4, 3, 3);
  const nCorrect = randInt(rng, 1, 3);
  // erlaubte Lagen: 1 = nur verschoben, 2 = auch gedreht, 3 = auch gespiegelt
  const moves = level === 1 ? [0] : level === 2 ? [1, 2, 3] : [4, 5, 6, 7];
  const cands: { poly: Poly; ok: boolean; why: string }[] = [];
  for (let i = 0; i < nCorrect; i++) {
    const f = level === 3 && i > 0 && rng() < 0.5 ? pick(rng, [1, 2, 3]) : pick(rng, moves);
    cands.push({ poly: base.map(ORTHO[f]), ok: true, why: f === 0 ? "verschoben" : f < 4 ? "gedreht" : "gespiegelt" });
  }
  let wrongIndex = 0;
  const withScaled = level === 3 || rng() < 0.65;
  while (cands.length < 4) {
    const f = pick(rng, level === 1 ? [0] : level === 2 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7]);
    if (level === 3 && wrongIndex === 0 && withScaled) {
      cands.push({ poly: scaled(base, 2).map(ORTHO[f]), ok: false, why: "gleiche Form, aber doppelt so groß" });
    } else {
      cands.push({ poly: nudge(rng, base).map(ORTHO[f]), ok: false, why: "eine Ecke liegt anders" });
    }
    wrongIndex++;
  }
  const shown = shuffle(rng, cands);
  // Sicherheit: Ablenker wirklich nicht kongruent, richtige wirklich kongruent
  for (const c of shown) if (congruent(base, c.poly) !== c.ok) throw new Error("figurenErkennen: Kongruenz falsch berechnet");
  const labels = LETTERS.slice(0, 4);
  const grid = layoutGrid(rng, [{ poly: base, label: "A" }, ...shown.map((c, i) => ({ poly: c.poly, label: labels[i] }))], 3);
  const answer = shown.map((c, i) => (c.ok ? i : -1)).filter((i) => i >= 0);
  const okList = shown.map((c, i) => (c.ok ? `${labels[i]} (${c.why})` : "")).filter(Boolean).join(", ");
  const noList = shown.map((c, i) => (!c.ok ? `${labels[i]} (${c.why})` : "")).filter(Boolean).join(", ");
  return {
    steps: [step(
      "Welche Figuren sind zur Figur A kongruent? Wähle alle passenden.",
      [grid, { t: "choice", options: labels, answer, multiple: true }],
      level === 1 ? `A hat ${n} Ecken. Geh die ${n} Kanten bei jeder Figur im Karo ab: gleich lang und gleiche Richtung?`
        : level === 2 ? `A hat ${n} Ecken. Dreh jede Figur im Kopf in 90°-Schritten und vergleiche die ${n} Kanten mit A.`
          : `A hat ${n} Ecken. Dreh oder klapp jede Figur im Kopf: Passen die ${n} Kanten dann auf A?`,
      `Kongruent zu A: ${okList}. Nicht kongruent: ${noList}.`,
    )],
  };
}

// kongruenz-abbildung-benennen ----------------------------------------------------

/** Bild von P unter einer „reinen“ Abbildung des Karos: Drehung um einen Gitterpunkt oder Spiegelung an einer Achse */
function placePair(rng: Rng, base: Poly, map: (P: Poly) => Poly, cols: number, rows: number): { F: Poly; G: Poly } | null {
  for (let attempt = 0; attempt < 300; attempt++) {
    const F = shiftPoly(base, randInt(rng, 1, cols - 1 - polyW(base)), randInt(rng, 1, rows - 1 - polyH(base)));
    const G = map(F);
    const inside = G.every(([x, y]) => x >= 1 && y >= 1 && x <= cols - 1 && y <= rows - 1);
    if (!inside) continue;
    // Abstand: Umrisse dürfen sich nicht berühren
    const fx0 = Math.min(...F.map((p) => p[0])), fx1 = Math.max(...F.map((p) => p[0])), fy0 = Math.min(...F.map((p) => p[1])), fy1 = Math.max(...F.map((p) => p[1]));
    const gx0 = Math.min(...G.map((p) => p[0])), gx1 = Math.max(...G.map((p) => p[0])), gy0 = Math.min(...G.map((p) => p[1])), gy1 = Math.max(...G.map((p) => p[1]));
    if (!(gx0 > fx1 + 1 || gx1 < fx0 - 1 || gy0 > fy1 + 1 || gy1 < fy0 - 1)) continue;
    return { F, G };
  }
  return null;
}

type Pure = { kind: "shift" | "rot" | "mirror"; map: (P: Poly) => Poly; axis?: { from: Pt; to: Pt } };

function pureMove(rng: Rng, kind: "shift" | "rot" | "mirror", cols: number, rows: number): Pure {
  if (kind === "shift") {
    let dx = 0, dy = 0;
    while (dx === 0 || dy === 0) { dx = randInt(rng, -8, 8); dy = randInt(rng, -4, 4); }
    return { kind, map: (P) => shiftPoly(P, dx, dy) };
  }
  if (kind === "rot") {
    const f = ORTHO[pick(rng, [1, 3])]; // nur ±90° (180° wäre auch eine Punktspiegelung)
    const Z: Pt = [randInt(rng, 4, cols - 4), randInt(rng, 3, rows - 3)];
    return { kind, map: (P) => P.map(([x, y]) => { const [u, v] = f([x - Z[0], y - Z[1]]); return [u + Z[0], v + Z[1]] as Pt; }) };
  }
  const type = pick(rng, ["v", "v", "h", "d", "a"]);
  if (type === "v") { const m = randInt(rng, 8, cols * 2 - 8) / 2; return { kind, map: (P) => P.map(([x, y]) => [2 * m - x, y] as Pt), axis: { from: [m, 0], to: [m, rows] } }; }
  if (type === "h") { const m = randInt(rng, 6, rows * 2 - 6) / 2; return { kind, map: (P) => P.map(([x, y]) => [x, 2 * m - y] as Pt), axis: { from: [0, m], to: [cols, m] } }; }
  if (type === "d") { const k = randInt(rng, -4, 4); return { kind, map: (P) => P.map(([x, y]) => [y - k, x + k] as Pt), axis: { from: [0, k], to: [rows - k, rows] } }; }
  const k = randInt(rng, rows, cols); // y = -x + k
  return { kind, map: (P) => P.map(([x, y]) => [k - y, k - x] as Pt), axis: { from: [k, 0], to: [k - rows, rows] } };
}

function abbildungBenennen(level: Level, rng: Rng): Draft {
  const cols = 20, rows = 12;
  const base = randomPoly(rng, pick(rng, [3, 4, 4, 5]), 4, 3, 3);
  if (level === 1) {
    for (;;) {
      const mv = pureMove(rng, "shift", cols, rows);
      const pair = placePair(rng, base, mv.map, cols, rows);
      if (!pair) continue;
      const dx = pair.G[0][0] - pair.F[0][0], dy = pair.G[0][1] - pair.F[0][1];
      return {
        steps: [step(
          "Beschreibe die Verschiebung, die F auf G abbildet.",
          [
            { t: "grid", cols, rows, polygons: [{ points: pair.F, label: "F" }, { points: pair.G, label: "G" }] },
            text("F wird um ", num(Math.abs(dx), { unit: "Kästchen", mistakes: [mistake(Math.abs(dy), "Das ist die Verschiebung nach oben oder unten. Zähle zuerst waagerecht.")] }),
              " nach ", sel(["rechts", "links"], dx > 0 ? 0 : 1),
              " und um ", num(Math.abs(dy), { unit: "Kästchen", mistakes: [mistake(Math.abs(dx), "Das ist die Verschiebung nach rechts oder links. Zähle jetzt senkrecht.")] }),
              " nach ", sel(["oben", "unten"], dy < 0 ? 0 : 1), " verschoben."),
          ],
          `F hat ${base.length} Ecken. Wähle eine Ecke von F, suche ihre Bild-Ecke in G und zähle erst waagerecht, dann senkrecht.`,
          `Jede Ecke wandert ${Math.abs(dx)} Kästchen nach ${dx > 0 ? "rechts" : "links"} und ${Math.abs(dy)} Kästchen nach ${dy < 0 ? "oben" : "unten"}.`,
        )],
      };
    }
  }
  if (level === 2) {
    const OPTIONS = ["Verschiebung", "Drehung", "Achsenspiegelung"];
    const kind = pick(rng, ["rot", "rot", "mirror", "mirror", "shift"] as const);
    for (;;) {
      const mv = pureMove(rng, kind, cols, rows);
      const pair = placePair(rng, base, mv.map, cols, rows);
      if (!pair) continue;
      const ans = kind === "shift" ? 0 : kind === "rot" ? 1 : 2;
      return {
        steps: [step(
          "Durch welche Abbildung kommt F genau auf G?",
          [{ t: "grid", cols, rows, polygons: [{ points: pair.F, label: "F" }, { points: pair.G, label: "G" }] }, { t: "choice", options: OPTIONS, answer: [ans] }],
          `Bleibt der Umlaufsinn der ${base.length} Ecken gleich? Dann prüfe, ob F nur verschoben oder auch gedreht ist.`,
          kind === "shift" ? "G liegt genauso wie F, nur an einer anderen Stelle: Verschiebung."
            : kind === "rot" ? "G ist gegenüber F gedreht, aber nicht spiegelverkehrt: Drehung."
              : "G ist spiegelverkehrt zu F. Die Figuren liegen symmetrisch zu einer Achse: Achsenspiegelung.",
        )],
      };
    }
  }
  const OPTIONS = ["Verschieben allein reicht.", "Man muss drehen, aber nicht umklappen.", "Man muss F umklappen."];
  const kind = pick(rng, ["rot", "rot", "mirror", "mirror", "shift"] as const);
  for (;;) {
    const f = kind === "shift" ? 0 : kind === "rot" ? pick(rng, [1, 3]) : pick(rng, [4, 5, 6, 7]);
    const img = normalize(base.map(ORTHO[f]));
    const F = shiftPoly(base, randInt(rng, 1, 7), randInt(rng, 1, rows - 1 - polyH(base)));
    const G = shiftPoly(img, randInt(rng, 11, cols - 1 - polyW(img)), randInt(rng, 1, rows - 1 - polyH(img)));
    // Stolperstelle: Spiegelbild, das auch noch gedreht ist, und keine einfache Spiegelachse
    const ans = kind === "shift" ? 0 : kind === "rot" ? 1 : 2;
    if (properlyCongruent(F, G) !== (ans < 2)) throw new Error("abbildungBenennen: Orientierung falsch");
    return {
      steps: [step(
        "Wie kann man F auf G legen?",
        [{ t: "grid", cols, rows, polygons: [{ points: F, label: "F" }, { points: G, label: "G" }] }, { t: "choice", options: OPTIONS, answer: [ans] }],
        `F und G haben je ${base.length} Ecken. Geh beide Figuren in derselben Richtung ab: Bleibt die Reihenfolge gleich?`,
        ans === 0 ? "G liegt genauso wie F. Verschieben reicht."
          : ans === 1 ? "G hat denselben Umlaufsinn wie F, ist aber um 90° gedreht: Man muss drehen, aber nicht umklappen."
            : "G ist spiegelverkehrt: Der Umlaufsinn der Ecken ist umgekehrt. Ohne Umklappen geht es nicht.",
      )],
    };
  }
}

// kongruenz-figur-ergaenzen ---------------------------------------------------------

/** Weg im Karo als Text: „3 nach rechts, 2 nach oben“ */
function walk(P: Pt, Q: Pt, yUp = false): string {
  const dx = Q[0] - P[0], dy = Q[1] - P[1];
  const parts: string[] = [];
  if (dx) parts.push(`${Math.abs(dx)} nach ${dx > 0 ? "rechts" : "links"}`);
  if (dy) parts.push(`${Math.abs(dy)} nach ${(yUp ? dy > 0 : dy < 0) ? "oben" : "unten"}`);
  return parts.join(", ");
}

/** Teilstrecken eines Wegs im Karo, waagerecht zuerst */
function walkLegs(P: Pt, Q: Pt): string[] {
  const dx = Q[0] - P[0], dy = Q[1] - P[1];
  const parts: string[] = [];
  if (dx) parts.push(`${Math.abs(dx)} nach ${dx > 0 ? "rechts" : "links"}`);
  if (dy) parts.push(`${Math.abs(dy)} nach ${dy < 0 ? "oben" : "unten"}`);
  return parts;
}

/** Spiegelpunkt von P an der Geraden durch A und B */
function reflectPt(P: Pt, A: Pt, B: Pt): Pt {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / (dx * dx + dy * dy);
  const F: Pt = [A[0] + t * dx, A[1] + t * dy];
  return [Math.round((2 * F[0] - P[0]) * 1000) / 1000, Math.round((2 * F[1] - P[1]) * 1000) / 1000];
}

function figurErgaenzen(level: Level, rng: Rng): Draft {
  const cols = 16, rows = 10;
  const n = level === 3 ? 4 : 3;
  const names = n === 3 ? ["A", "B", "C"] : ["A", "B", "C", "D"];
  for (;;) {
    const base = randomPoly(rng, n, 5, 4, 4);
    const f = level === 1 ? 0 : level === 2 ? pick(rng, [1, 3]) : pick(rng, [4, 5, 6, 7]);
    const img = normalize(base.map(ORTHO[f]));
    const F = shiftPoly(base, randInt(rng, 1, 2), randInt(rng, 1, rows - 1 - polyH(base)));
    const G = shiftPoly(img, randInt(rng, 9, cols - 1 - polyW(img)), randInt(rng, 1, rows - 1 - polyH(img)));
    const Gi = G; // G entsteht aus F mit gleicher Eckenreihenfolge
    const lines: GridNode["lines"] = [{ from: Gi[0], to: Gi[1] }];
    const legsAC = walkLegs(F[0], F[2]);
    const legsBC = walkLegs(Gi[1], Gi[2]);
    const points = [...F.map((p, i) => ({ at: p, label: names[i] })), { at: Gi[0], label: "A′" }, { at: Gi[1], label: "B′" }];
    if (level < 3) {
      const answer = Gi[2];
      const other = reflectPt(answer, Gi[0], Gi[1]);
      const okOther = Number.isInteger(other[0]) && Number.isInteger(other[1]) && other[0] >= 0 && other[1] >= 0 && other[0] <= cols && other[1] <= rows;
      const s = step(
        level === 1 ? "Die Seite A′B′ ist die verschobene Seite AB. Setze C′ so, dass A′B′C′ zu ABC kongruent ist."
          : "Die Seite A′B′ ist die um 90° gedrehte Seite AB. Setze C′ so, dass A′B′C′ zu ABC kongruent ist.",
        [{ t: "grid", cols, rows, polygons: [{ points: F }], lines, points, place: [{ gap: "gridpoint", label: "C′", answer, ...(okOther ? { accept: [other] } : {}) }] }],
        level === 1 ? "Wie viele Kästchen gehst du von A nach C? Gehe denselben Weg von A′ aus."
          : "Die Seite AB wurde um 90° gedreht. Drehe den Weg von A nach C genauso und gehe von A′ aus.",
        `Von A nach C: ${walk(F[0], F[2])}. ` + (level === 1 ? "Von A′ aus genauso." : `Gedreht wird daraus der Weg von A′ nach C′: ${walk(Gi[0], Gi[2])}.`) +
          (okOther ? " Auch der Punkt auf der anderen Seite von A′B′ (gespiegelt) ergibt ein kongruentes Dreieck." : ""),
      );
      return {
        steps: [level === 1 && legsAC.length < 2 ? s : retry(s,
          level === 1
            ? `Der Weg von A nach C beginnt mit ${legsAC[0]}. Gehe von A′ aus genauso und danach den zweiten Teil weiter.`
            : legsAC.length > 1
              ? `Der Weg von A nach C beginnt mit ${legsAC[0]}. Drehe ihn wie AB und gehe von A′ aus.`
              : `Der Weg von A nach C geht in eine Richtung. Drehe ihn wie AB und gehe von A′ aus.`)],
      };
    }
    const s4 = step(
      "A′B′C′D′ ist zu ABCD kongruent, aber umgeklappt (spiegelverkehrt). Setze C′ und D′.",
      [{ t: "grid", cols, rows, polygons: [{ points: F }], lines, points, place: [{ gap: "gridpoint", label: "C′", answer: Gi[2] }, { gap: "gridpoint", label: "D′", answer: Gi[3] }] }],
      `ABCD hat ${n} Ecken. Beim Umklappen kehrt sich der Umlaufsinn um: Geh die ${n} Kanten von A′ aus spiegelverkehrt ab.`,
      `Von B′ nach C′: ${walk(Gi[1], Gi[2])}. Von C′ nach D′: ${walk(Gi[2], Gi[3])}. Jede Seite ist so lang wie in ABCD, nur spiegelverkehrt. Die andere Seite von A′B′ ergäbe nur eine gedrehte, nicht umgeklappte Figur und ist deshalb nicht gemeint.`,
    );
    return {
      steps: [legsBC.length < 2 ? s4 : retry(s4, `Der Weg von B′ nach C′ beginnt mit ${legsBC[0]}. Den zweiten Teil gehst du danach von dort aus weiter.`)],
    };
  }
}

// kongruenz-begruenden ------------------------------------------------------------

const R_FORM = "Sie haben die gleiche Form, sind aber verschieden groß (vergrößert).";
const R_AREA = "Sie haben den gleichen Flächeninhalt, aber nicht die gleiche Form.";
const R_ROT = "Beim Drehen verändert sich die Größe der Figur.";
const R_SIDES = "Die Seiten sind gleich lang, nur die Winkel sind verschieden.";
const R_PLACE = "Nur Figuren, die genau übereinander liegen, sind kongruent.";

function pairGrid(rng: Rng, F: Poly, G: Poly, caption?: string): GridNode {
  const node = layoutGrid(rng, [{ poly: F, label: "F" }, { poly: G, label: "G" }], 2);
  if (caption) node.caption = caption;
  return node;
}

const rect = (w: number, h: number): Poly => [[0, 0], [w, 0], [w, h], [0, h]];
/** Rechteck w × h, oben rechts ein Rechteck cx × cy herausgeschnitten */
const lShape = (w: number, h: number, cx: number, cy: number): Poly => [[0, 0], [w - cx, 0], [w - cx, cy], [w, cy], [w, h], [0, h]];

/** Rechteckige Figuren (Rechtecke, L-Formen) – Kanten auf Kästchenlinien, Flächen zählbar */
function rectilinear(rng: Rng): Poly {
  const w = randInt(rng, 2, 6), h = randInt(rng, 2, 5);
  if (rng() < 0.4) return rect(w, h);
  if (w < 3 && h < 3) return rect(w, h);
  return lShape(w, h, randInt(rng, 1, w - 1), randInt(rng, 1, h - 1));
}

function sameAreaPair(rng: Rng): [Poly, Poly] {
  for (let i = 0; ; i++) {
    const F = rectilinear(rng), G = rectilinear(rng);
    if (area(F) !== area(G) || congruent(F, G)) continue;
    return [F, G];
  }
}

function begruenden(level: Level, rng: Rng): Draft {
  const CAPTION = "1 Kästchen = 1 cm²";
  if (level <= 2) {
    const kind = pick(rng, level === 1 ? ["form", "form", "form", "area", "area"] : ["form", "area", "area"]);
    let F: Poly, G: Poly;
    if (kind === "form") {
      F = level === 1 ? rectilinear(rng) : randomPoly(rng, pick(rng, [3, 4, 4]), 3, 3, 2);
      if (polyW(F) > 4 || polyH(F) > 4) F = randomPoly(rng, 4, 3, 3, 2);
      G = scaled(F, 2).map(ORTHO[randInt(rng, 0, 3)]);
      if (rng() < 0.5) [F, G] = [G, F];
    } else {
      [F, G] = sameAreaPair(rng);
      G = G.map(ORTHO[randInt(rng, 0, 3)]);
    }
    const correct = kind === "form" ? R_FORM : R_AREA;
    const wrong = level === 1 ? [R_ROT, R_SIDES, kind === "form" ? R_AREA : R_FORM] : [kind === "form" ? R_AREA : R_FORM, R_ROT, R_PLACE];
    return {
      steps: [retry(step(
        "F und G sind nicht kongruent. Welche Begründung stimmt?",
        [pairGrid(rng, F, G, CAPTION), single(rng, correct, wrong)],
        "Ein Kästchen ist 1 cm². Zähle bei F und G erst die Kästchen innen, dann die Kästchen einer Seite.",
        kind === "form"
          ? `${area(F) > area(G) ? "Jede Seite von F ist doppelt so lang wie die passende Seite von G" : "Jede Seite von G ist doppelt so lang wie die passende Seite von F"}. Gleiche Form, andere Größe.`
          : `F und G haben beide ${fmt(area(F))} cm² Flächeninhalt, aber sie passen nicht aufeinander. Gleicher Flächeninhalt, andere Form.`,
      ), `F hat innen ${fmt(area(F))} cm². Zähle bei G genauso und vergleiche die 2 Zahlen.`)],
    };
  }
  // Stufe 3: Umfang und Flächeninhalt vergleichen
  let F: Poly = rect(1, 1), G: Poly = rect(1, 1);
  const kind = pick(rng, ["umfang", "beides", "flaeche"]);
  for (let i = 0; i < 500; i++) {
    const w = randInt(rng, 3, 6), h = randInt(rng, 2, 5);
    if (kind === "umfang") {
      F = rect(w, h);
      G = rng() < 0.5 ? lShape(w, h, randInt(rng, 1, w - 1), randInt(rng, 1, h - 1)) : rect(w + 1, h - 1);
    } else if (kind === "beides") {
      const cx = randInt(rng, 1, w - 1), cy = randInt(rng, 1, h - 1);
      if (cx === cy || cy > w - 1 || cx > h - 1) continue;
      F = lShape(w, h, cx, cy); G = lShape(w, h, cy, cx);
    } else {
      [F, G] = sameAreaPair(rng);
      if (Math.abs(perimeter(F) - perimeter(G)) < 1e-9) continue;
    }
    if (polyH(G) < 1 || congruent(F, G) || polyW(G) > 7) continue;
    break;
  }
  if (rng() < 0.5) [F, G] = [G, F];
  G = G.map(ORTHO[randInt(rng, 0, 3)]);
  const sameArea = area(F) === area(G), samePer = Math.abs(perimeter(F) - perimeter(G)) < 1e-9;
  const statements = shuffle(rng, [
    { text: "F und G haben den gleichen Umfang.", ok: samePer },
    { text: "F und G haben den gleichen Flächeninhalt.", ok: sameArea },
    ...sample(rng, [
      { text: "Figuren mit gleichem Umfang sind immer kongruent.", ok: false },
      { text: "Kongruente Figuren haben immer den gleichen Umfang.", ok: true },
      { text: "Kongruente Figuren haben immer den gleichen Flächeninhalt.", ok: true },
      { text: "Figuren mit gleichem Flächeninhalt sind immer kongruent.", ok: false },
      { text: "Haben zwei Figuren verschiedene Umfänge, sind sie nicht kongruent.", ok: true },
      { text: "Stimmen Umfang und Flächeninhalt überein, sind die Figuren kongruent.", ok: false },
    ], 2),
  ]);
  return {
    steps: [retry(step(
      "Stimmt die Aussage? Entscheide für jede Zeile.",
      [pairGrid(rng, F, G, "1 Kästchen = 1 cm²"), truthTable(statements)],
      "Ein Kästchen ist 1 cm². Zähle am Rand von F und G die Kästchenlängen, dann die Kästchen innen.",
      `Umfang: F ${fmt(perimeter(F))} cm, G ${fmt(perimeter(G))} cm. Flächeninhalt: F ${fmt(area(F))} cm², G ${fmt(area(G))} cm². F und G sind trotzdem nicht kongruent: Umfang und Flächeninhalt allein legen die Form nicht fest.`,
    ), `F hat ${fmt(perimeter(F))} cm Umfang. Zähle bei G die Kästchen am Rand genauso.`)],
  };
}

// ===========================================================================
// 4.2 Kongruenzsatz sss
// ===========================================================================

// kongruenz-dreiecksungleichung --------------------------------------------------------

const STICKS = [
  { ctx: "stäbe", intro: (n: string) => `${n} legt aus drei Holzstäben ein Dreieck.` },
  { ctx: "strohhalme", intro: (n: string) => `${n} legt aus drei Strohhalmstücken ein Dreieck.` },
  { ctx: "segel", intro: (n: string) => `${n} zeichnet ein dreieckiges Segel für ein Modellboot.` },
  { ctx: "wimpel", intro: (n: string) => `${n} schneidet dreieckige Wimpel für das Klassenfest zu.` },
  { ctx: "rahmen", intro: (n: string) => `${n} klebt drei Holzleisten zu einem kleinen dreieckigen Bilderrahmen zusammen.` },
  { ctx: "mobile", intro: (n: string) => `${n} schneidet für ein Mobile ein Dreieck aus Karton aus.` },
  { ctx: "pfeifenputzer", intro: (n: string) => `${n} biegt einen Pfeifenputzer zu einem Dreieck.` },
];
const KIDS = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Aylin", "Milan", "Sophie", "Can"];

/** Stäbe maßstäblich als Strecken untereinander (linksbündig, gleicher Maßstab in allen Zeilen) – kein Dreieck gezeichnet */
function sticksFig(lens: number[], maxLen: number, labels = false): Content {
  const k = 0.5, h = 0.5, gap = labels ? 1.5 : 0.4;
  const items: FigureItem[] = lens.flatMap((L, i): FigureItem[] => {
    const y = i * (h + gap);
    return [{ k: "polygon", points: [[0, y], [L * k, y], [L * k, y + h], [0, y + h]], fill: true },
      ...(labels ? [{ k: "text", at: [L * k + 1.4, y + h / 2], text: cm(L) } as FigureItem] : [])];
  });
  return figure(items, { margin: 0.4, minW: Math.ceil(maxLen * k + (labels ? 3 : 0.8)) });
}

/** Lösungsweg: die zwei kürzeren Stäbe hintereinander unter dem längsten – man sieht, ob sie überstehen, genau passen oder fehlen */
function sticksLaid(lens: number[], maxLen: number): Content {
  const [a, b, c] = [...lens].sort((x, y) => x - y);
  // doppelt so groß wie die Tabellen-Stäbe: im Lösungsweg füllen die Stäbe die Breite, kein hoher leerer Rahmen
  const k = 1, h = 0.9;
  const bar = (x0: number, L: number, y: number, fill: "muted" | "accent" | "g2"): FigureItem => ({ k: "polygon", points: [[x0, y], [x0 + L * k, y], [x0 + L * k, y + h], [x0, y + h]], fill });
  // Strichlinie oben bei y = 0: so verschiebt figure() nicht um ein ganzes Kästchen (kein hoher leerer Rahmen)
  // Höhe genau 3 Kästchen (ganzzahlig, ohne Rand): kein leerer Streifen über und unter den Stäben
  const items: FigureItem[] = [bar(0, c, 0.25, "muted"), bar(0, a, 1.85, "accent"), bar(a * k, b, 1.85, "g2"),
    { k: "segment", from: [c * k, 0], to: [c * k, 3], dashed: true }];
  return figure(items, { margin: 0, minW: Math.ceil(Math.max(maxLen, a + b) * k + 0.4) });
}

function dreiecksungleichung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: { l: number[]; ok: boolean }[] = [];
    const kinds = shuffle(rng, ["ok", pick(rng, ["eq", "no"]), pick(rng, ["ok", "eq", "no"])]);
    for (const k of kinds) {
      for (;;) {
        const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9);
        const c = k === "eq" ? a + b : k === "no" ? a + b + randInt(rng, 1, 4) : randInt(rng, Math.abs(a - b) + 1, a + b - 1);
        if (c > 15 || c < 2) continue;
        const l = shuffle(rng, [a, b, c]);
        if (rows.some((r) => r.l.join() === l.join())) continue;
        rows.push({ l, ok: k === "ok" });
        break;
      }
    }
    const maxL = Math.max(...rows.flatMap((x) => x.l.concat([[...x.l].sort((p, q) => p - q).slice(0, 2).reduce((p, q) => p + q, 0)])));
    const first = [...rows[0].l].sort((p, q) => p - q);
    return {
      steps: [{ ...step(
        "Kann man aus drei Stäben mit diesen Längen ein Dreieck legen?",
        [{ t: "table", head: [["Längen"], ["Dreieck?"]], figs: rows.map((r) => sticksFig(r.l, Math.max(...rows.flatMap((x) => x.l)))), rows: rows.map((r) => [[r.l.map((v) => cm(v)).join(", ")], [sel(["ja", "nein"], r.ok ? 0 : 1)]]) }],
        `Nimm die kürzesten 2 Stäbe aus Zeile 1: ${first[0]} cm und ${first[1]} cm. Ist ihre Summe größer als ${first[2]} cm?`,
        rows.map((r) => { const s = [...r.l].sort((x, y) => x - y); const sum = s[0] + s[1]; return `${s[0]} cm + ${s[1]} cm = ${sum} cm, ${sum > s[2] ? "länger als" : "nicht länger als"} ${s[2]} cm: ${r.ok ? "ja" : "nein"}`; }).join(" · "),
      ), worked: rows.map((r, i) => {
        const s = [...r.l].sort((x, y) => x - y), sum = s[0] + s[1];
        return { title: `Zeile ${i + 1}: ${s[0]} cm, ${s[1]} cm und ${s[2]} cm`,
          text: `Die zwei kürzeren Stäbe hintereinander unter den längsten gelegt: ${sum > s[2] ? "Sie stehen über – die Enden treffen sich oben, es gibt ein Dreieck." : sum === s[2] ? "Sie sind genau so lang wie der längste – das Dreieck klappt flach zusammen." : "Sie reichen nicht bis zum Ende des längsten – es gibt kein Dreieck."}`,
          calc: [`${s[0]} cm + ${s[1]} cm = ${sum} cm ${sum > s[2] ? ">" : sum === s[2] ? "=" : "<"} ${s[2]} cm`], show: [sticksLaid(r.l, maxL)] };
      }) }],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, STICKS);
    const a = randInt(rng, 3, 12);
    let b = a;
    while (b === a || Math.abs(a - b) < 2) b = randInt(rng, 3, 12);
    const lo = Math.abs(a - b) + 1, hi = a + b - 1;
    return {
      intro: [text(ctx.intro(pick(rng, KIDS)) + ` Zwei Seiten sind ${cm(a)} und ${cm(b)} lang. Die dritte Seite soll eine ganze Zentimeterzahl haben.`), keyless(sticksFig([a, b], Math.max(a, b), true))],
      steps: [retry(step(
        "Gib die kürzeste und die längste mögliche Länge der dritten Seite an.",
        [text("Die dritte Seite ist mindestens ", num(lo, { unit: "cm", mistakes: [mistake(lo - 1, `Bei ${cm(lo - 1)} sind die beiden kürzeren Seiten zusammen genau so lang wie die längste. Das Dreieck klappt flach zusammen.`)] }),
          " und höchstens ", num(hi, { unit: "cm", mistakes: [mistake(hi + 1, `Bei ${cm(hi + 1)} = ${a} cm + ${b} cm liegen die beiden anderen Seiten flach auf der dritten. Das ist kein Dreieck.`)] }), " lang.")],
        `Prüfe mit ${cm(a)} und ${cm(b)}: Wann klappt das Dreieck flach zusammen?`,
        `Die dritte Seite muss länger als ${b > a ? b : a} cm − ${b > a ? a : b} cm = ${Math.abs(a - b)} cm und kürzer als ${a} cm + ${b} cm = ${a + b} cm sein, also ${lo} cm bis ${hi} cm.`,
      ), `Rechne zuerst ${cm(Math.max(a, b))} − ${cm(Math.min(a, b))} = ${cm(Math.abs(a - b))}. Wie viel muss die dritte Seite darüber bleiben?`)],
      context: "sachlich: " + ctx.ctx,
    };
  }
  const a = randInt(rng, 25, 90) / 10;
  let b = a;
  while (b === a || Math.abs(a - b) < 1) b = randInt(rng, 15, 80) / 10;
  const lo = Math.round(Math.abs(a - b) * 10) / 10, hi = Math.round((a + b) * 10) / 10;
  const n = pick(rng, [ABC, DEF]);
  return {
    steps: [retry(step(
      `Im Dreieck ${n.P.join("")} ist ${n.s[0]} = ${cm(a)} und ${n.s[1]} = ${cm(b)}. Gib den Bereich für ${n.s[2]} an.`,
      [text(num(lo, { decimal: true, unit: "cm", mistakes: [mistake(hi, "Links steht die untere Grenze – die Differenz der beiden Seiten.")] }), ` < ${n.s[2]} < `,
        num(hi, { decimal: true, unit: "cm", mistakes: [mistake(lo, "Rechts steht die obere Grenze – die Summe der beiden Seiten.")] }))],
      `Wie lang kann ${n.s[2]} höchstens sein, wenn ${n.s[0]} und ${n.s[1]} flach hintereinanderliegen? Und wie kurz mindestens, wenn sie aufeinander zurückgeklappt sind?`,
      `${n.s[2]} < ${dn(a)} cm + ${dn(b)} cm = ${cm(hi)} und ${n.s[2]} > ${dn(Math.max(a, b))} cm − ${dn(Math.min(a, b))} cm = ${cm(lo)}.`,
    ), `Für die obere Grenze rechnest du ${dn(a)} cm + ${dn(b)} cm, für die untere ${dn(Math.max(a, b))} cm − ${dn(Math.min(a, b))} cm.`)],
  };
}

// konstr-sss/sws/wsw-schritte ---------------------------------------------------------------

function schritte(kind: KonstrKind) {
  return (level: Level, rng: Rng): Draft => {
    const n = pick(rng, [ABC, ABC, DEF]);
    const k = makeKonstr(rng, kind, n);
    const intro: Content[] = [text(`Gegeben: ${k.given}.`)];
    const seg0 = k.steps[0].match(/Strecke (\S+)/)![1];
    const hint = kind === "sss" ? `Beginne mit der Strecke ${seg0}. Um welche 2 Endpunkte schlägst du die Kreise, und mit welchen Radien?`
      : kind === "sws" ? `Beginne mit der Strecke ${seg0}. Welcher Winkel wird an welchem Endpunkt angetragen, welche Seite danach auf dem Schenkel?`
        : `Beginne mit der Strecke ${seg0}. An welchen 2 Endpunkten trägst du je einen Winkel an, und auf welcher Seite der Strecke?`;
    // Stufe 2/3: Die Planfigur ist die erste Karte, erst danach kommt die Strecke
    const hintSort = level === 1 ? hint
      : `Frage dich bei jeder Karte: Brauche ich dafür schon etwas, das vorher da sein muss? Welche Karte kann ganz am Anfang stehen?`;
    // Zweiter Tipp (Stufe 2/3): Die Planfigur ist die erste Karte, danach beginnt die Zeichnung mit der ersten Strecke
    const hintSortRetry = `Zuerst kommt die Skizze, danach die Zeichnung. Sie beginnt mit der Strecke ${seg0}.`;
    const hintWrong = kind === "sss"
      ? `Prüfe zuerst, ob das Kärtchen zur Strecke ${seg0} passt, dann, ob der Radius zum richtigen Kreis gehört.`
      : kind === "sws"
        ? `Prüfe zuerst, ob das Kärtchen zur Strecke ${seg0} passt, dann, ob Winkel und Seite an der richtigen Ecke liegen.`
        : `Prüfe zuerst, ob das Kärtchen zur Strecke ${seg0} passt, dann, ob beide Winkel auf derselben Seite liegen.`;
    const expl = (list: string[]) => list.map((s, i) => `${i + 1}. ${s}`).join(" ") + (k.groups.length ? " Gleichrangige Schritte dürfen auch vertauscht stehen." : "");
    const shiftG = (d: number) => k.groups.map((g) => g.map((i) => i + d));
    const roles = konstrRoles(k, n);
    // Lösungsweg: je Schritt eine eigene Zeile (statt eines langen Absatzes „1. … 2. …“, in dem Namen am Satzende vor der
    // nächsten Nummer nicht als Namen erkannt wurden)
    const workedList = (list: string[]) => [
      { title: "Vorgehen", text: hint },
      // „Der Endpunkt ist A.“: mit „Punkt“ davor wird A sicher als Name erkannt (kursiv, auch in „Verbinde A mit C.“)
      ...list.map((s, i) => ({ title: `Schritt ${i + 1}`, text: s.replace(/Der Endpunkt ist ([A-Z])\./, "Der Endpunkt ist der Punkt $1.") })),
      ...(k.groups.length ? [{ title: "Hinweis", text: "Gleichrangige Schritte dürfen auch vertauscht stehen." }] : []),
    ];
    if (level === 1) {
      const list = k.steps.slice(0, 4);
      return { intro, steps: [{ ...step("Bringe die Konstruktionsschritte in die richtige Reihenfolge.", [stepCards(sortSteps(rng, list, k.groups), list, konstrDef(k, n), konstrNames(k, n))], hint, expl(list)), worked: workedList(list) }] };
    }
    if (level === 2) {
      const list = [PLAN_STEP, ...k.steps.slice(0, 4)];
      const reflect = kind === "sss"
        ? step("Warum darf man die beiden Kreise in beliebiger Reihenfolge zeichnen?",
          [single(rng, "Die beiden Kreise legen nur die möglichen Lagen des dritten Punktes fest; erst ihr Schnittpunkt ist der Eckpunkt.", ["Weil beide Kreise den gleichen Radius haben.", "Weil ein Kreis keine Ecken hat.", "Weil der Zirkel beliebig oft angesetzt werden darf."])],
          `Die Kreise um ${n.P[roles.u]} und ${n.P[roles.v]} schneiden sich in 2 Punkten. Welcher ist der Eckpunkt ${n.P[roles.start]}?`,
          "Die Reihenfolge der beiden Kreise ändert den Schnittpunkt nicht. Erst der Schnittpunkt ist der dritte Eckpunkt.")
        : kind === "sws"
          ? step("Warum muss der Winkel zwischen den beiden gegebenen Seiten liegen?",
            [single(rng, "Nur der eingeschlossene Winkel legt fest, auf welcher Seite die zweite Strecke angetragen wird.", ["Weil Winkel immer zwischen zwei Strecken liegen.", "Weil der Winkelscheitel sonst nicht auf der Strecke liegt.", "Weil man den Winkel sonst nicht mit dem Geodreieck antragen kann."])],
            `Die Strecke ${seg0} liegt schon fest. Warum muss der Winkel ${n.w[roles.u]} zwischen den 2 Seiten liegen?`,
            "Der eingeschlossene Winkel bestimmt die Lage der zweiten Seite. Ohne ihn gäbe es mehrere Dreiecke.")
          : step("Warum müssen beide Winkel auf derselben Seite der Strecke angetragen werden?",
            [single(rng, "Nur dann schneiden sich die beiden freien Schenkel in einem Punkt.", ["Weil die Winkel sonst zusammen 180° ergeben.", "Weil der dritte Winkel sonst zu groß wird.", "Weil man sonst die Strecke nicht mehr sieht."])],
            `Beide Winkel stehen auf derselben Seite von ${seg0}. Was passiert bei 2 verschiedenen Seiten?`,
            "Nur auf derselben Seite der Strecke treffen sich die beiden freien Schenkel in einem Punkt.");
      return {
        intro: [...intro, figure(planItems(rng, k.pieces, { names: n, shape: k.tri }), { margin: 1.6 }), text("Planfigur (Skizze, nicht maßstäblich)")],
        steps: [{ ...step("Bringe die Konstruktionsschritte in die richtige Reihenfolge.", [sortSteps(rng, list, shiftG(1))], hintSort, expl(list)), hintRetry: hintSortRetry, worked: workedList(list) }, reflect],
      };
    }
    const list = [PLAN_STEP, ...k.steps];
    const wrong = pick(rng, k.wrong);
    const cards = shuffle(rng, [...list, wrong.text]);
    return {
      intro,
      steps: [
        step("Ein Kärtchen gehört nicht zu dieser Konstruktion. Welches?", [{ t: "choice", options: cards, answer: [cards.indexOf(wrong.text)] }],
          hintWrong, wrong.why),
        { ...step("Bringe die übrigen Schritte in die richtige Reihenfolge.", [sortSteps(rng, list, shiftG(1))], hintSort, expl(list)), hintRetry: hintSortRetry, worked: workedList(list) },
      ],
    };
  };
}

// konstr-sss-baukasten ------------------------------------------------------------------------

function sssBaukasten(level: Level, rng: Rng): Draft {
  const n = level === 1 ? ABC : pick(rng, [ABC, DEF]);
  for (;;) {
    // Startseite: Stufe 1/2 immer die Seite gegenüber der dritten Ecke (Standard c), Stufe 3 eine andere Seite
    const s0 = level === 3 ? pick(rng, [0, 1]) : 2;
    const u = (s0 + 1) % 3, v = (s0 + 2) % 3; // u links, v rechts, s0 = gesuchte Ecke
    const L = [0, 0, 0];
    if (level === 1) {
      const kind = pick(rng, ["gleichseitig", "gleichschenklig", "gleichschenklig"]);
      const base = randInt(rng, 7, 12) / 2;
      L[s0] = base;
      if (kind === "gleichseitig") { L[u] = base; L[v] = base; }
      else { const leg = randInt(rng, Math.ceil(base) + 1, 12) / 2; if (leg <= base / 2 + 0.5 || leg === base) continue; L[u] = leg; L[v] = leg; }
    } else {
      for (let i = 0; i < 3; i++) L[i] = randInt(rng, 6, 12) / 2;
      if (new Set(L).size < 3) continue;
    }
    const t = triSSS(L[0], L[1], L[2]);
    if (!t || Math.min(t.al, t.be, t.ga) < 25) continue;
    const ang = triAngles(t);
    // U = [0,0], V = [L[s0], 0], X über UV: Abstand zu U = L[v] (Seite v verbindet U und X), Winkel bei U = ang[u]
    const U: Pt = [0, 0], V: Pt = [L[s0] * KPC, 0];
    const X = polar(U, L[v] * KPC, ang[u]);
    const Xm: Pt = [X[0], -X[1]];
    const intro = [text(`Konstruiere das Dreieck ${n.P.join("")} mit ${n.s[0]} = ${cm(L[0])}, ${n.s[1]} = ${cm(L[1])} und ${n.s[2]} = ${cm(L[2])}. Die Strecke ${n.s[s0]} ist schon gezeichnet.`)];
    const baseItems: FigureItem[] = [seg(U, V, { label: `${n.s[s0]} = ${cm(L[s0])}` }), pt(U, n.P[u]), pt(V, n.P[v])];
    const circles = [circleGap(U, L[v], `Kreis um ${n.P[u]}`), circleGap(V, L[u], `Kreis um ${n.P[v]}`)];
    const circleExpl = `Um ${n.P[u]} der Kreis mit ${n.s[v]} = ${cm(L[v])} (die Seite ${n.P[u]}${n.P[s0]}), um ${n.P[v]} der Kreis mit ${n.s[u]} = ${cm(L[u])} (die Seite ${n.P[v]}${n.P[s0]}).`;
    const hint = `Von ${n.P[u]} geht ${n.s[v]} = ${cm(L[v])} aus, von ${n.P[v]} ${n.s[u]} = ${cm(L[u])}. Stich den Zirkel dort ein.`;
    if (level < 3) {
      const wU = Math.round(ang[u]);
      if (Math.abs(ang[u] - wU) > 0.3 && level === 2) continue;
      return {
        intro,
        steps: [
          step(`Zeichne die beiden Kreise und setze ${n.P[s0]} in einen ihrer Schnittpunkte.`,
            [figC(baseItems, { tool: true, margin: 2.2 }, circles, [pointGap(n.P[s0], X, [Xm])])],
            hint, circleExpl + ` Beide Schnittpunkte ergeben kongruente Dreiecke.`),
          step(`Das Dreieck ist fertig. Miss den Winkel ${n.w[u]}.`,
            [figure([{ k: "polygon", points: [U, V, X], sideLabels: [`${n.s[s0]} = ${cm(L[s0])}`, `${n.s[u]} = ${cm(L[u])}`, `${n.s[v]} = ${cm(L[v])}`] }, pt(U, n.P[u]), pt(V, n.P[v]), pt(X, n.P[s0])], { tool: true, margin: 2.2 }),
              text(`${n.w[u]} = `, num(wU, { unit: "°", tolerance: 2, mistakes: Math.abs(90 - wU) > 2 ? [mistake(180 - wU, `Du hast an der falschen Skala abgelesen. Der Winkel ist ${wU < 90 ? "spitz" : "stumpf"}.`)] : [] }))],
            `Lege die Mitte auf ${n.P[u]}, die Grundlinie auf ${n.P[u]}${n.P[v]}. Lies an der Skala mit 0 ab.`,
            `Gemessen: ${n.w[u]} ≈ ${wU}°.` + (level === 1 && L[u] === L[v] && L[u] === L[s0] ? " Im gleichseitigen Dreieck sind alle Winkel 60° groß." : ""),
          ),
        ],
      };
    }
    const P1 = `${n.P[s0]}₁`, P2 = `${n.P[s0]}₂`;
    return {
      intro,
      steps: [
        step(`Zeichne die beiden Kreise. Setze ${P1} in den Schnittpunkt oberhalb und ${P2} in den Schnittpunkt unterhalb von ${n.P[u]}${n.P[v]}.`,
          [figC(baseItems, { tool: true, margin: 2.2 }, circles, [pointGap(P1, X), pointGap(P2, Xm)])],
          hint, circleExpl + ` Die Kreise schneiden sich in ${P1} und ${P2}.`),
        ...(() => {
          const both = `Beide Dreiecke haben die Seiten ${cm(L[0])}, ${cm(L[1])} und ${cm(L[2])}. Sie sind Spiegelbilder an ${n.P[u]}${n.P[v]} und nach sss kongruent. Das Dreieck ist also eindeutig.`;
          const variant = randInt(rng, 0, 2);
          if (variant === 1) {
            return [step(`Wie viele Dreiecke, die nicht kongruent zueinander sind, gibt es mit ${n.s[0]} = ${cm(L[0])}, ${n.s[1]} = ${cm(L[1])} und ${n.s[2]} = ${cm(L[2])}?`,
              [single(rng, "genau eins", ["genau zwei", "unendlich viele", "keins"])],
              "Beide Dreiecke nutzen dieselben 3 Seitenlängen. Welcher Kongruenzsatz gilt dann?", both)];
          }
          if (variant === 2) {
            return [step(`Wie liegen die Dreiecke ${n.P[u]}${n.P[v]}${P1} und ${n.P[u]}${n.P[v]}${P2} zueinander?`,
              [single(rng, `Sie sind Spiegelbilder an ${n.P[u]}${n.P[v]} und sonst gleich.`, ["Das eine ist größer als das andere.", "Sie haben verschieden lange Seiten.", "Sie haben verschieden große Winkel."])],
              `Vergleiche die 3 Seiten von ${n.P[u]}${n.P[v]}${P1} und ${n.P[u]}${n.P[v]}${P2}. Wie liegen die Dreiecke dann zueinander?`, both)];
          }
          return [step(`Sind die Dreiecke ${n.P[u]}${n.P[v]}${P1} und ${n.P[u]}${n.P[v]}${P2} kongruent?`,
            [single(rng, "Ja, nach sss: Sie stimmen in allen drei Seiten überein.", ["Nein, sie liegen auf verschiedenen Seiten.", "Nein, denn es gibt zwei verschiedene Lösungen.", "Ja, nach wsw."])],
            `Beide Dreiecke haben die Seiten ${cm(L[0])}, ${cm(L[1])} und ${cm(L[2])}. Was heißt das nach sss?`, both)];
        })(),
      ],
    };
  }
}

// konstr-hoehe-baukasten ---------------------------------------------------------------------

function hoeheBaukasten(level: Level, rng: Rng): Draft {
  for (;;) {
    const c = randInt(rng, 9, 14) / 2, h = randInt(rng, 5, 10) / 2;
    const A: Pt = [0, 0], B: Pt = [c * KPC, 0];
    const hK = h * KPC;
    const PA: Pt = [0, -hK], QB: Pt = [c * KPC, -hK];
    const parallelStep = step(
      `Zeichne die Parallele zu AB im Abstand h_c = ${cm(h)}: Setze P senkrecht über A und Q senkrecht über B, jeweils im Abstand ${cm(h)}.`,
      [figC([seg(A, B, { label: `c = ${cm(c)}` }), pt(A, "A"), pt(B, "B")], { tool: true, margin: 2.2, extra: [[0, -hK - 2]] }, [], [pointGap("P", PA), pointGap("Q", QB)])],
      `Lege die Mittellinie des Geodreiecks auf AB. Miss ${cm(h)} senkrecht über A und über B.`,
      `P und Q liegen ${cm(h)} über AB. Die Gerade PQ ist die Parallele, auf der C liegen muss.`,
    );
    const par = seg([-3, -hK], [c * KPC + 3, -hK], { extend: "line", dashed: true, color: "accent" });
    const base: FigureItem[] = [seg(A, B, { label: `c = ${cm(c)}` }), par, pt(A, "A"), pt(B, "B")];
    if (level === 1) {
      const al = randInt(rng, 7, 24) * 5;
      const x = h / Math.tan((al * Math.PI) / 180);
      const b = h / Math.sin((al * Math.PI) / 180);
      if (x < -2.5 || x > c + 2 || !niceMm(b) || b > 9) continue;
      const C: Pt = [x * KPC, -hK];
      const ans = round1(b);
      const aCm = round1(dist(B, C) / KPC);
      return {
        intro: [text(`Konstruiere das Dreieck ABC mit c = ${cm(c)}, h_c = ${cm(h)} und α = ${al}°. Die Strecke c ist schon gezeichnet.`)],
        steps: [
          parallelStep,
          step(`Trage in A den Winkel α = ${al}° an.`,
            [figure(base, { tool: true, angle: { gap: "angle", at: A, from: B, answer: al, length: dist(A, C) + 2, label: "α" }, extra: [polar(A, dist(A, C) + 2, al)], margin: 2.2 })],
            `Lege die Mitte auf A und die Grundlinie auf AB. Lies ${al}° an der Skala mit 0 ab.`, `Der freie Schenkel bildet mit AB einen Winkel von ${al}°.`),
          step("Setze C in den Schnittpunkt von Schenkel und Parallele und miss die Seite b.",
            [figC([...base, seg(A, polar(A, dist(A, C) + 2, al)), ...wmark(A, B, C, `α = ${al}°`, al)], { tool: true, margin: 2.2 }, [], [pointGap("C", C)]),
              text("b = ", num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: [mistake(h, "Das ist die Höhe. Gesucht ist b = AC."), mistake(aCm, "Das ist die Seite a = BC. Gesucht ist b = AC.")].filter((m) => Math.abs(m.value - ans) > TOL_CM + 1e-9) }))],
            `b ist die Strecke von A bis C. Lies die Länge bei C ab, nicht die Höhe ${cm(h)}.`, `C liegt auf dem Schenkel und auf der Parallelen. Gemessen: b ≈ ${cm(ans)}.`),
          step("Was wäre, wenn die Seite b kürzer als die Höhe h_c wäre?",
            [single(rng, "Dann gäbe es kein Dreieck: Der Kreis um A würde die Parallele nicht erreichen.", ["Dann gäbe es zwei Dreiecke.", "Dann läge C auf der Strecke c.", "Dann wäre das Dreieck gleichseitig."])],
            `Vergleiche b mit h_c = ${cm(h)}. Wie weit ist A von der Parallelen entfernt?`,
            `C muss auf dem Kreis um A mit dem Radius b und auf der Parallelen im Abstand h_c liegen. Wäre b < h_c, gäbe es keinen Schnittpunkt.`),
        ],
      };
    }
    const b = level === 2 ? randInt(rng, 2 * h + 1, 2 * h + 6) / 2 : pick(rng, [h, randInt(rng, 2, 2 * h - 1) / 2, randInt(rng, 2 * h + 1, 2 * h + 6) / 2]);
    if (b < 1.5) continue;
    const count = b > h ? 2 : b === h ? 1 : 0;
    const dx = Math.sqrt(Math.max(0, b * b - h * h));
    const C1: Pt = [-dx * KPC, -hK], C2: Pt = [dx * KPC, -hK];
    if (count === 2 && (dx < 0.8 || dx > c + 1.5)) continue;
    const intro = [text(`Konstruiere das Dreieck ABC mit c = ${cm(c)}, h_c = ${cm(h)} und b = ${cm(b)}. Die Strecke c ist schon gezeichnet.`)];
    const circle = [circleGap(A, b, "Kreis um A")];
    const circleExpl = `Der Kreis um A mit dem Radius b = ${cm(b)} ` + (count === 2 ? "schneidet die Parallele zweimal." : count === 1 ? "berührt die Parallele genau einmal." : "erreicht die Parallele nicht.");
    if (level === 2) {
      return {
        intro,
        steps: [
          parallelStep,
          step(`C liegt ${cm(b)} von A entfernt. Zeichne den passenden Kreis und setze C₁ (links) und C₂ (rechts) auf die Parallele.`,
            [figC(base, { tool: true, margin: 2.2 }, circle, [pointGap("C₁", C1), pointGap("C₂", C2)])],
            `Alle Punkte mit Abstand b = ${cm(b)} von A liegen auf einem Kreis um A. Stich den Zirkel in A ein.`,
            circleExpl + " Es gibt zwei Punkte C₁ und C₂."),
          ...(rng() < 0.5 ? [(() => {
            const ch = multiChoice(rng,
              [`Beide Dreiecke haben die Seite c = ${cm(c)}.`, `Beide Dreiecke haben die Höhe h_c = ${cm(h)}.`, `In beiden Dreiecken ist b = ${cm(b)}.`],
              ["Die Dreiecke sind kongruent.", "Die Seite a ist in beiden Dreiecken gleich lang.", "Beide Dreiecke haben denselben Umfang."], 3, { min: 1, max: 2 })!;
            return step("Welche Aussagen über die Dreiecke ABC₁ und ABC₂ stimmen?",
              [ch],
              "Vergleiche die Seiten a in beiden Dreiecken: Wie weit sind C₁ und C₂ von B entfernt?",
              `Gegeben sind c, h_c und b: Das gilt für beide Dreiecke. C₁ und C₂ sind aber verschieden weit von B entfernt, also ist a verschieden, der Umfang verschieden und die Dreiecke sind nicht kongruent.`);
          })()] : (() => {
            const a1 = round1(Math.sqrt((c + dx) ** 2 + h * h)), a2 = round1(Math.sqrt((c - dx) ** 2 + h * h));
            return [step("Beide Dreiecke sind fertig. Miss die Seite a = BC in ABC₁ und in ABC₂.",
              [figure([...base, seg(A, C1), seg(B, C1), seg(A, C2, { color: "accent" }), seg(B, C2, { color: "accent" }), pt(C1, "C₁"), pt(C2, "C₂")], { tool: true, margin: 2.2 }),
                text("In ABC₁ ist a = ", num(a1, { decimal: true, unit: "cm", tolerance: TOL_CM }), ", in ABC₂ ist a = ", num(a2, { decimal: true, unit: "cm", tolerance: TOL_CM }), ".")],
              "a ist die Strecke von B nach C₁ und von B nach C₂. Miss beide getrennt.",
              `Gemessen: a ≈ ${cm(a1)} in ABC₁ und a ≈ ${cm(a2)} in ABC₂. Die Seiten sind verschieden lang, die Dreiecke sind nicht kongruent.`)];
          })()),
        ],
      };
    }
    return {
      intro,
      steps: [
        step("Wie viele Dreiecke ABC gibt es mit diesen Angaben? Überlege, bevor du konstruierst.",
          [{ t: "choice", options: ["keins", "genau eins", "zwei"], answer: [count] }],
          `Vergleiche b = ${cm(b)} mit h_c = ${cm(h)}. Wie oft schneidet der Kreis um A die Parallele?`,
          count === 2 ? `b = ${cm(b)} ist länger als h_c = ${cm(h)}: Der Kreis schneidet die Parallele zweimal.` : count === 1 ? `b = h_c = ${cm(h)}: Der Kreis berührt die Parallele nur, C liegt senkrecht über A.` : `b = ${cm(b)} ist kürzer als h_c = ${cm(h)}: Der Kreis erreicht die Parallele nicht.`),
        parallelStep,
        step("Zeichne jetzt den Kreis um A mit dem Radius b und prüfe deine Vorhersage.",
          [figC(base, { tool: true, margin: 2.2 }, circle, [])],
          `Stich den Zirkel in A ein und stelle den Radius auf b = ${cm(b)}.`, circleExpl),
      ],
    };
  }
}

// kongruenz-sss-pruefen --------------------------------------------------------------------

function unitText(v: number, u: "mm" | "cm" | "dm"): string {
  return u === "mm" ? `${fmt(Math.round(v * 10))} mm` : u === "dm" ? `${dn(v / 10)} dm` : cm(v);
}

function sssPruefen(level: Level, rng: Rng): Draft {
  // drei verschiedene Seiten (halbe cm), Dreieck möglich
  let s: number[] = [];
  for (;;) {
    s = [randInt(rng, 6, 20) / 2, randInt(rng, 6, 20) / 2, randInt(rng, 6, 20) / 2];
    if (new Set(s).size === 3 && triSSS(s[0], s[1], s[2])) break;
  }
  const same = rng() < 0.5;
  const samePer = rng() < 0.6;
  let t = [...s];
  if (!same) {
    for (;;) {
      t = [...s];
      if (level === 3 && samePer) {
        // gleicher Umfang, andere Seiten (Stolperstelle)
        const i = randInt(rng, 0, 2), j = (i + randInt(rng, 1, 2)) % 3;
        const d = pick(rng, [0.5, 1]);
        t[i] += d; t[j] -= d;
      } else {
        t[randInt(rng, 0, 2)] += pick(rng, [-1, -0.5, 0.5, 1]);
      }
      const unmatched = t.filter((v) => !s.includes(v)).length;
      if (triSSS(t[0], t[1], t[2]) && new Set(t).size === 3 && [...t].sort().join() !== [...s].sort().join() && (level !== 2 || unmatched === 1)) break;
    }
  }
  const verdict = (ok: boolean) => ok ? `Die Seiten stimmen paarweise überein (${[...s].sort((x, y) => x - y).map((v) => dn(v)).join(" cm, ")} cm): kongruent nach sss.` : "Nicht alle Seitenlängen stimmen überein: nicht kongruent.";
  const OPT = ["kongruent", "nicht kongruent"];
  if (level === 1) {
    const pair = [0, 1, 2].find((i) => s[i] !== t[i]);
    const pairVerdict = pair === undefined ? verdict(true) : `Nicht kongruent: ${ABC.s[pair]} = ${cm(s[pair])}, aber ${DEF.s[pair]} = ${cm(t[pair])}. Die Seiten stimmen nicht paarweise überein.`;
    return {
      steps: [retry(step(
        "Sind die Dreiecke kongruent?",
        [{ t: "table", head: [["Dreieck ABC"], ["Dreieck DEF"]], rows: [0, 1, 2].map((i) => [[`${ABC.s[i]} = ${cm(s[i])}`], [`${DEF.s[i]} = ${cm(t[i])}`]]) },
          text("Die Dreiecke sind ", sel(OPT, same ? 0 : 1), ".")],
        "Vergleiche a mit d, b mit e und c mit f. Welche Paare sind gleich lang?",
        pairVerdict,
      ), `Sortiere beide Dreiecke: ABC ${[...s].sort((x, y) => x - y).map((v) => cm(v)).join(", ")}; DEF ${[...t].sort((x, y) => x - y).map((v) => cm(v)).join(", ")}. Vergleiche die 2 Listen.`)],
    };
  }
  // vertauschte Bezeichnungen: DEF bekommt die Seiten in anderer Reihenfolge
  let perm = [0, 1, 2];
  while (perm.every((v, i) => v === i)) perm = shuffle(rng, [0, 1, 2]);
  const tShown = perm.map((i) => t[i]); // Seite d, e, f
  const units: ("mm" | "cm" | "dm")[] = level === 3 ? shuffle(rng, ["mm", "dm", "cm"] as const) : ["cm", "cm", "cm"];
  const conv = [0, 1, 2].find((i) => units[i] !== "cm") ?? 0;
  const table: Content = { t: "table", head: [["Dreieck ABC"], ["Dreieck DEF"]], rows: [0, 1, 2].map((i) => [[`${ABC.s[i]} = ${cm(s[i])}`], [`${DEF.s[i]} = ${unitText(tShown[i], units[i])}`]]) };
  const steps = [retry(step(
    "Sind die Dreiecke kongruent?",
    [table, text("Die Dreiecke sind ", sel(OPT, same ? 0 : 1), ".")],
    level === 3 ? "Rechne d, e und f zuerst in cm um. Vergleiche dann die 3 Längen mit a, b und c." : "Sortiere a, b, c und d, e, f je der Größe nach. Welche 3 Längen kommen in beiden Dreiecken vor?",
    (level === 3 ? `In cm: d = ${cm(tShown[0])}, e = ${cm(tShown[1])}, f = ${cm(tShown[2])}. ` : "") + verdict(same),
  ), level === 3 ? `Rechne zuerst ${DEF.s[conv]} = ${unitText(tShown[conv], units[conv])} in cm um: ${cm(tShown[conv])}. Dann folgen die anderen 2 Seiten.` : `Sortiere ABC: ${[...s].sort((x, y) => x - y).map((v) => cm(v)).join(", ")}. Sortiere DEF genauso.`)];
  if (same && level === 2) {
    // a ↔ Seite von DEF mit gleicher Länge
    const right = ["d", "e", "f"];
    steps.push(retry(step(
      "Welche Seite von DEF entspricht welcher Seite von ABC?",
      [{ t: "match", left: ["a", "b", "c"], right, answer: [0, 1, 2].map((i) => tShown.findIndex((v) => v === s[i])) }],
      "Zu jeder Seite von ABC gibt es genau 1 gleich lange Seite in DEF. Ordne sie zu.",
      [0, 1, 2].map((i) => `${ABC.s[i]} ↔ ${right[tShown.findIndex((v) => v === s[i])]} (${cm(s[i])})`).join(", "),
    ), `Beginne mit der kürzesten Seite von ABC: ${cm(Math.min(...s))}. Sie passt nur zu einer Seite von DEF.`));
  } else if (level === 2) {
    const j = tShown.findIndex((v) => !s.includes(v));
    steps.push(retry(step(
      "Welche Seite von DEF passt zu keiner Seite von ABC?",
      [{ t: "choice", options: ["d", "e", "f"], answer: [j] }],
      "Vergleiche die 3 Seiten von DEF mit ABC. Welche hat dort keine gleich lange Partnerin?",
      `${DEF.s[j]} = ${cm(tShown[j])} kommt bei ABC nicht vor. Deshalb sind die Dreiecke nicht kongruent.`,
    ), `Beginne mit ${DEF.s[0]} = ${cm(tShown[0])}. Suche diese Länge bei a, b und c.`));
  }
  if (level === 3) {
    const sumS = s.reduce((x, y) => x + y, 0), sumT = t.reduce((x, y) => x + y, 0);
    const rows = shuffle(rng, [
      { text: "Die beiden Dreiecke haben den gleichen Umfang.", ok: Math.abs(sumS - sumT) < 1e-9 },
      pick(rng, [{ text: "Dreiecke mit gleichem Umfang sind immer kongruent.", ok: false }, { text: "Aus gleichem Umfang allein folgt noch keine Kongruenz.", ok: true }]),
      pick(rng, [{ text: "Kongruente Dreiecke haben immer den gleichen Umfang.", ok: true }, { text: "Kongruente Dreiecke können verschiedene Umfänge haben.", ok: false }]),
    ]);
    steps.push(retry(step(
      "Stimmt die Aussage? Entscheide für jede Zeile.",
      [truthTable(rows)],
      "Addiere die 3 Seiten von ABC und von DEF. Prüfe, ob gleicher Umfang schon Kongruenz bedeutet.",
      `Umfang ABC: ${cm(sumS)}, Umfang DEF: ${cm(sumT)}. Gleicher Umfang reicht nicht: Es kommt auf die einzelnen Seiten an.`,
    ), `Addiere zuerst die Seiten von ABC: ${cm(s[0])} + ${cm(s[1])} + ${cm(s[2])} = ${cm(sumS)}. Vergleiche mit DEF.`));
  }
  return { steps };
}

// ===========================================================================
// 4.3 Kongruenzsatz sws
// ===========================================================================

// kongruenz-eingeschlossen -------------------------------------------------------------

function eingeschlossen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, [ABC, ABC, DEF]);
    const w = randInt(rng, 0, 2); // eingeschlossener Winkel
    const sides = [0, 1, 2].filter((i) => i !== w);
    const shape = planItems(rng, [], { names: n });
    // Seiten farbig markieren, alle Winkel mit Bogen und Namen
    const P = (shape[0] as Extract<FigureItem, { k: "polygon" }>).points as [Pt, Pt, Pt];
    const items = triItems(P, { names: n, sideLabels: n.s, mark: sides, markColor: "coral", angles: [0, 1, 2].map((i) => ({ i, label: n.w[i] })) });
    return {
      steps: [step(
        `Welchen Winkel schließen die farbig markierten Seiten ${n.s[sides[0]]} und ${n.s[sides[1]]} ein?`,
        [figure(items, { margin: 1.8 }), { t: "choice", options: [...n.w], answer: [w] }],
        `Welche Ecke gehört zu den 2 Seiten ${n.s[sides[0]]} und ${n.s[sides[1]]}? Dort liegt der gesuchte Winkel.`,
        `${n.s[sides[0]]} und ${n.s[sides[1]]} treffen sich im Punkt ${n.P[w]}. Dort liegt ${n.w[w]}.`,
      )],
    };
  }
  if (level === 2) {
    const n = pick(rng, [ABC, DEF]);
    const order = threeRows(rng); // eine Antwort kann auch zweimal vorkommen
    const seen = new Set<number>();
    const firstSides = n.s.filter((_, i) => i !== order[0]);
    // Lösungsweg je Zeile ein ganzer Satz (Namen werden so sicher kursiv gesetzt)
    const workedRows = [
      { title: "Vorgehen", text: `Die Seite ${n.s[0]} liegt dem Punkt ${n.P[0]} gegenüber. Wo treffen sich zwei Seiten?` },
      ...order.map((w, k) => ({ title: `Zeile ${k + 1}`, text: `Die Seiten ${n.s.filter((_, i) => i !== w).join(" und ")} treffen sich in der Ecke ${n.P[w]}. Dort liegt der Winkel ${n.w[w]}.` })),
    ];
    return {
      steps: [{ ...step(
        "Welcher Winkel wird von den beiden Seiten eingeschlossen?",
        // Dreieck mit benannten Ecken und Seiten, ohne Winkelbögen (sonst wäre die Zuordnung schon abgelesen)
        // Winkelnamen ohne Bogen in den Ecken: so weiß man, welcher Name zu welcher Ecke gehört – die Frage bleibt, wo die Seiten zusammenstoßen
        [keyless(figure([...triItems(PLAN_TRI, { names: n, sideLabels: n.s }), ...cornerTexts(PLAN_TRI, n.w)], { margin: 1.2 })), { t: "table", head: [["Seiten"], ["eingeschlossener Winkel"]], rows: order.map((w) => {
          const [x, y] = shuffle(rng, [0, 1, 2].filter((i) => i !== w));
          const again = seen.has(w);
          seen.add(w);
          const [first, second] = again ? [y, x] : [x, y];
          return [[`${n.s[first]} und ${n.s[second]}`], [sel([...n.w], w)]];
        }) }],
        `Bei ${firstSides[0]} und ${firstSides[1]}: Welcher Punkt gehört zu beiden Strecken?`,
        order.map((w) => `${n.s.filter((_, i) => i !== w).join(" und ")} → ${n.w[w]} (bei ${n.P[w]})`).join(" · "),
      ), worked: workedRows }],
    };
  }
  const SETS = [["G", "H", "I"], ["P", "Q", "R"], ["K", "L", "M"], ["R", "S", "T"], ["U", "V", "W"], ["X", "Y", "Z"], ["E", "F", "G"], ["L", "M", "N"]];
  const sets = sample(rng, SETS, 3); // je Zeile ein anderes Dreieck, damit keine Zeile durch Ausschluss entsteht
  const vertices = shuffle(rng, [0, 1, 2]);
  const angleName = (L: string[], v: number) => `∢${L[(v + 2) % 3]}${L[v]}${L[(v + 1) % 3]}`;
  const segName = (L: string[], i: number, j: number) => (rng() < 0.5 ? L[i] + L[j] : L[j] + L[i]);
  return {
    steps: [step(
      "Welcher Winkel wird von den beiden Strecken eingeschlossen?",
      [{ t: "table", head: [["Strecken"], ["eingeschlossener Winkel"]], figs: sets.map((L) => figure(triItems(PLAN_TRI, { names: cornerNames(L) }), { margin: 1.4 })), rows: sets.map((L, k) => {
        const v = vertices[k];
        const [x, y] = [0, 1, 2].filter((i) => i !== v);
        const s1 = segName(L, v, x), s2 = segName(L, v, y);
        const opts = [0, 1, 2].map((q) => angleName(L, q));
        return [[rng() < 0.5 ? `${s1} und ${s2}` : `${s2} und ${s1}`], [sel(opts, v)]];
      }) }],
      "Lies bei jeder Zeile die 2 Strecken: Welcher Buchstabe kommt in beiden vor? Er steht im Winkelnamen in der Mitte.",
      sets.map((L, k) => `gemeinsamer Punkt ${L[vertices[k]]} → ${angleName(L, vertices[k])}`).join(" · "),
    )],
  };
}

/** drei Zeilen: Winkel zufällig, auch doppelt, aber nicht alle gleich – die letzte Zeile ergibt sich nicht durch Ausschluss */
function threeRows(rng: Rng): number[] {
  for (;;) {
    const o = [randInt(rng, 0, 2), randInt(rng, 0, 2), randInt(rng, 0, 2)];
    if (new Set(o).size >= 2) return o;
  }
}

// konstr-sws-baukasten ---------------------------------------------------------------------

/** gemessene Länge: auf 1 mm genau, echte Länge liegt höchstens 0,02 cm daneben */
const niceMm = (v: number) => Math.abs(v * 10 - Math.round(v * 10)) < 0.3;
const round1 = (v: number) => Math.round(v * 10) / 10;
const TOL_CM = 0.1;

/**
 * Zeichnung mit Zirkel (compass) und Punkten (place): wie figure(), verschiebt aber auch Kreis-Mittelpunkte und Lösungspunkte.
 */
function figC(items: FigureItem[], opts: Parameters<typeof figure>[1], compass: CircleGap[], place: GridPointGap[]): Content {
  const extra = [...(opts?.extra ?? []), ...compass.flatMap((c) => [[c.center[0] - c.r, c.center[1] - c.r], [c.center[0] + c.r, c.center[1] + c.r]] as Pt[]), ...place.map((p) => p.answer)];
  const probe = pt([0, 0]);
  const node = figure([probe, ...items], { ...opts, extra }) as Extract<Content, { t: "figure" }>;
  const shifted = node.items.shift() as Extract<FigureItem, { k: "point" }>;
  const [dx, dy] = shifted.at;
  const sh = (p: Pt): Pt => [Math.round((p[0] + dx) * 1000) / 1000, Math.round((p[1] + dy) * 1000) / 1000];
  node.compass = compass.map((c) => ({ ...c, center: sh(c.center) }));
  node.place = place.map((p) => ({ ...p, answer: sh(p.answer), ...(p.accept ? { accept: p.accept.map(sh) } : {}), ...(p.onLine ? { onLine: [sh(p.onLine[0]), sh(p.onLine[1])] as [Pt, Pt] } : {}) }));
  return node;
}

const circleGap = (center: Pt, rCm: number, label: string): CircleGap => ({ gap: "circle", center, r: Math.round(rCm * KPC * 1000) / 1000, label });
const pointGap = (label: string, answer: Pt, accept?: Pt[]): GridPointGap => ({ gap: "gridpoint", label, answer: [Math.round(answer[0] * 1000) / 1000, Math.round(answer[1] * 1000) / 1000], tolerance: 0.3, ...(accept ? { accept: accept.map((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000] as Pt) } : {}) });
function swsBaukasten(level: Level, rng: Rng): Draft {
  const n = pick(rng, [ABC, ABC, DEF]);
  for (;;) {
    const w = level === 1 ? 90 : level === 2 ? pick(rng, [45, 60]) : randInt(rng, 20, 26) * 5;
    const v = level === 3 ? pick(rng, [1, 2]) : randInt(rng, 0, 2); // Scheitel: 0 = A, 1 = B, 2 = C
    const L1 = randInt(rng, 8, 13) / 2, L2 = randInt(rng, 6, 11) / 2;
    const third = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos((w * Math.PI) / 180));
    if (!niceMm(third) || L1 === L2 || third > 11) continue;
    if (w >= 130 && L2 < 3.5) continue; // kurze Seite und breite Winkelschrift würden sich überdecken
    // Namen: Scheitel V = Ecke v, U = Ecke v+1 (erste Seite VU), X = Ecke v+2 (Endpunkt der abgetragenen Seite)
    const V = n.P[v], U = n.P[(v + 1) % 3], X = n.P[(v + 2) % 3];
    const sVU = n.s[(v + 2) % 3], sVX = n.s[(v + 1) % 3], sUX = n.s[v];
    const Vp: Pt = [0, 0], Up: Pt = [L1 * KPC, 0];
    const Xp = polar(Vp, L2 * KPC, w);
    const legEnd = polar(Vp, (L2 + 2) * KPC, w);
    const angleGap = { gap: "angle" as const, at: Vp, from: Up, answer: w, length: (L2 + 2) * KPC, label: n.w[v] };
    const fig1 = figure([seg(Vp, Up, { label: `${sVU} = ${cm(L1)}` }), pt(Vp, V), pt(Up, U)], { tool: true, angle: angleGap, extra: [legEnd, polar(Vp, L2 * KPC, 90), [0, -L2 * KPC]], margin: 2.2 });
    const fig2 = figC([seg(Vp, Up, { label: `${sVU} = ${cm(L1)}` }), seg(Vp, legEnd), ...wmark(Vp, Up, legEnd, `${n.w[v]} = ${w}°`, w), pt(Vp, V), pt(Up, U)], { tool: true, margin: 2.2 },
      [circleGap(Vp, L2, `Kreis um ${V}`)], [pointGap(X, Xp)]);
    const tri: FigureItem[] = [
      { k: "polygon", points: [Vp, Up, Xp], sideLabels: [`${sVU} = ${cm(L1)}`, null, `${sVX} = ${cm(L2)}`] },
      ...wmark(Vp, Up, Xp, `${n.w[v]} = ${w}°`, w),
      pt(Vp, V), pt(Up, U), pt(Xp, X),
    ];
    const fig3 = figure(tri, { tool: true, margin: 2.2 });
    const ans = round1(third);
    const intro = [text(`Konstruiere das Dreieck ${n.P.join("")} mit ${sVU} = ${cm(L1)}, ${n.w[v]} = ${w}° und ${sVX} = ${cm(L2)}. Die Strecke ${sVU} ist schon gezeichnet.`)];
    const steps = [
      step(
        `Trage in ${V} den Winkel ${n.w[v]} = ${w}° an. Der freie Schenkel soll nach oben zeigen.`,
        [fig1],
        `Lege die Mitte auf ${V} und die Grundlinie auf ${V}${U}. Lies ${w}° an der Skala mit 0 ab.`,
        `Der freie Schenkel bildet mit ${V}${U} einen Winkel von ${w}°.`,
      ),
      step(
        `Trage ${sVX} = ${cm(L2)} auf dem freien Schenkel ab: Zeichne den Kreis um ${V} und setze ${X} in den Schnittpunkt.`,
        [fig2],
        `Stich den Zirkel in ${V} ein und stelle den Radius auf ${cm(L2)}.`,
        `Der Kreis um ${V} mit dem Radius ${cm(L2)} schneidet den freien Schenkel in ${X}.`,
      ),
      step(
        `Das Dreieck ist fertig. Miss die Seite ${sUX} mit dem Geodreieck.`,
        [fig3, text(`${sUX} = `, num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: [L1, L2].filter((x) => Math.abs(x - ans) > 0.15).map((x) => mistake(x, `Das ist eine der gegebenen Seiten. Gesucht ist ${sUX} = ${U}${X}.`)) }))],
        `Lege die 0 auf ${U} und die Kante auf ${U}${X}. Lies die Länge bei ${X} ab.`,
        `Gemessen: ${sUX} ≈ ${cm(ans)}.`,
      ),
    ];
    return { intro, steps };
  }
}

// kongruenz-sws-ergaenzen -----------------------------------------------------------------

function swsErgaenzen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const n = pick(rng, [ABC, DEF]);
    const rows: Inline[][][] = [];
    const expl: string[] = [];
    // Skizze je Zeile: nur die gegebenen Stücke markiert (das fehlende nicht – sonst wäre es schon abgelesen)
    const figs: Content[] = [];
    const ws = sample(rng, [0, 1, 2], 2);
    for (const w of ws) {
      const adj = [0, 1, 2].filter((i) => i !== w);
      const L = () => cm(randInt(rng, 6, 18) / 2);
      if (level === 1) {
        rows.push([[`${n.s[adj[0]]} = ${L()}, ${n.s[adj[1]]} = ${L()}`], [sel([...n.w], w)]]);
        expl.push(`Die Seiten ${n.s[adj[0]]} und ${n.s[adj[1]]} schließen den Winkel ${n.w[w]} ein.`);
        figs.push(piecesFig(PLAN_TRI, n, adj, []));
      } else {
        const [given, missing] = shuffle(rng, adj);
        const opts = [...n.s];
        rows.push([[`${n.s[given]} = ${L()}, ${n.w[w]} = ${randInt(rng, 5, 30) * 5}°`], [sel(opts, opts.indexOf(n.s[missing]))]]);
        expl.push(`Der Winkel ${n.w[w]} liegt zwischen den Seiten ${n.s[given]} und ${n.s[missing]}. Also fehlt ${n.s[missing]}.`);
        figs.push(piecesFig(PLAN_TRI, n, [given], [w]));
      }
    }
    const firstAdj = [0, 1, 2].filter((i) => i !== ws[0]).map((i) => n.s[i]);
    return {
      steps: [{ ...step(
        level === 1 ? "Jede Zeile gehört zu einem anderen Dreieck. Welcher Winkel muss noch gegeben sein, damit es nach sws eindeutig ist?" : "Jede Zeile gehört zu einem anderen Dreieck. Welche Seite muss noch gegeben sein, damit es nach sws eindeutig ist?",
        [{ t: "table", head: [["gegeben"], [level === 1 ? "fehlender Winkel" : "fehlende Seite"]], rows }],
        level === 1 ? `Bei ${firstAdj[0]} und ${firstAdj[1]}: Welcher Punkt gehört zu beiden Seiten?` : "Welche 2 Seiten schließen den gegebenen Winkel ein? Eine davon steht schon in der Zeile, die andere fehlt.",
        expl.join(" "),
      ), hintShow: figHint(figs), worked: expl.map((text, k) => ({ title: `Zeile ${k + 1}`, text })) }],
    };
  }
  const SETS = [["R", "S", "T"], ["K", "L", "M"], ["P", "Q", "R"], ["U", "V", "W"], ["D", "E", "F"], ["G", "H", "I"], ["X", "Y", "Z"]];
  const L = pick(rng, SETS);
  const angleName = (v: number) => `∢${L[(v + 2) % 3]}${L[v]}${L[(v + 1) % 3]}`;
  const segOf = (v: number, x: number) => (rng() < 0.5 ? L[v] + L[x] : L[x] + L[v]);
  // „FE“, „UV“ wären als Abkürzung (Flächeneinheit, UV) aufrecht gesetzt → Buchstaben tauschen („EF“), dann kursiv als Name
  const abbrFix = (s: string) => (ABBR.has(s) ? s[1] + s[0] : s);
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const figs: Content[] = [];
  let retry1 = "";
  for (const v of sample(rng, [0, 1, 2], 2)) {
    const [x, y] = shuffle(rng, [0, 1, 2].filter((i) => i !== v));
    if (rng() < 0.5) {
      const s1 = segOf(v, x), s2 = segOf(v, y);
      rows.push([[`${s1} = ${cm(randInt(rng, 6, 18) / 2)}, ${s2} = ${cm(randInt(rng, 6, 18) / 2)}`], [sel([0, 1, 2].map(angleName), v)]]);
      expl.push(`Die Strecken ${abbrFix(s1)} und ${abbrFix(s2)} treffen sich im Punkt ${L[v]}. Also fehlt der Winkel ${angleName(v)}.`);
      figs.push(piecesFig(PLAN_TRI, cornerNames(L), [x, y], []));
      if (!retry1) retry1 = `Zeile 1: Die Strecken ${abbrFix(s1)} und ${abbrFix(s2)} haben den Punkt ${L[v]} gemeinsam. Welcher Winkel hat ${L[v]} als Scheitel?`;
    } else {
      const sy = segOf(v, y);
      const opts = [sy, segOf(x, y)];
      const sg = segOf(v, x);
      if (!retry1) retry1 = `Zeile 1: Der Winkel ${angleName(v)} hat den Scheitel ${L[v]}, die Strecke ${abbrFix(sg)} geht von ${L[v]} aus. Welche andere Strecke geht von ${L[v]} aus?`;
      rows.push([[`${sg} = ${cm(randInt(rng, 6, 18) / 2)}, ${angleName(v)} = ${randInt(rng, 5, 30) * 5}°`], [sel(opts, 0)]]);
      expl.push(`Der Winkel ${angleName(v)} hat den Scheitel ${L[v]}. Also fehlt die Strecke ${abbrFix(sy)}.`);
      // gegeben: Strecke von v nach x (Seite gegenüber y) und der Winkel bei v
      figs.push(piecesFig(PLAN_TRI, cornerNames(L), [y], [v]));
    }
  }
  // Auswahl-Reihenfolge mischen (Antwortindex anpassen)
  for (const row of rows) {
    const g = row[1][0] as { gap: "select"; options: string[]; answer: number };
    const correct = g.options[g.answer];
    g.options = shuffle(rng, g.options);
    g.answer = g.options.indexOf(correct);
  }
  return {
    steps: [{ ...step(
      `Jede Zeile gehört zu einem anderen Dreieck ${L.join("")}. Welches Stück fehlt, damit es nach sws eindeutig ist?`,
      [keyLike({ t: "table", head: [["gegeben"], ["fehlendes Stück"]], rows: rows.map((row) => row.map((cell) => cell.map((inl): Inline =>
        typeof inl === "string" ? inl.replace(/(?<![A-Z])[A-Z]{2}(?![A-Z])/g, abbrFix)
          : "options" in inl && Array.isArray(inl.options) ? { ...inl, options: inl.options.map((o) => abbrFix(String(o))) } as Inline : inl))) }, { t: "table", head: [["gegeben"], ["fehlendes Stück"]], rows })],
      "Bei sws liegt der Winkel zwischen den beiden Strecken. Welche Ecke ist in jeder Zeile der Scheitel, und welche Strecken gehen von dort aus?",
      expl.join(" "),
    ), hintRetry: retry1, hintShow: figHint(figs), worked: expl.map((text, k) => ({ title: `Zeile ${k + 1}`, text })) }],
  };
}

// kongruenz-sws-figur ----------------------------------------------------------------------

interface SwsFig { items: FigureItem[]; t1: string; t2: string; correct: string; wrong: string[]; expl: string; intro?: string }

function swsFigure(rng: Rng, level: Level): SwsFig {
  const kind = pick(rng, level === 3 ? ["kreis", "rechteck", "gleichschenklig", "quadrat"] : ["fliege", "gemeinsam", "rechteck", "halbierende"]);
  const undecided = level === 2 && kind !== "rechteck" && rng() < 0.25;
  if (kind === "fliege" || kind === "kreis") {
    // zwei Strecken AC und BD schneiden sich in S (bzw. zwei Durchmesser im Mittelpunkt M)
    const S: Pt = [0, 0];
    const d1 = randInt(rng, 10, 40), d2 = d1 + randInt(rng, 70, 110);
    const r1 = kind === "kreis" ? 5 : randInt(rng, 3, 6);
    let r2 = kind === "kreis" ? 5 : randInt(rng, 3, 6);
    while (kind !== "kreis" && r2 === r1) r2 = randInt(rng, 3, 6);
    const r3 = kind === "kreis" ? 5 : r1, r4 = kind === "kreis" ? 5 : (undecided ? r2 + pick(rng, [-1, 1]) : r2);
    const A = polar(S, r1, d1 + 180), C = polar(S, r3, d1), B = polar(S, r2, d2 + 180), D = polar(S, r4, d2);
    const m = kind === "kreis" ? "M" : "S";
    const items: FigureItem[] = [];
    if (kind === "kreis") items.push({ k: "circle", center: S, r: 5 });
    items.push(
      seg(A, C), seg(B, D),
      seg(A, B), seg(C, D),
      pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), pt(S, m),
    );
    if (level === 2) {
      items.push(seg(A, S, { ticks: 1 }), seg(S, C, { ticks: 1 }));
      if (!undecided) items.push(seg(B, S, { ticks: 2 }), seg(S, D, { ticks: 2 }));
      items.push(arcMark(S, A, B, undefined, { color: "accent" }), arcMark(S, C, D, undefined, { color: "accent" }));
    }
    const t1 = `AB${m}`, t2 = `CD${m}`;
    if (undecided) {
      return {
        items, t1, t2, correct: "Mit den markierten Stücken lässt sich das nicht begründen.",
        wrong: [`Kongruent nach sws: A${m} = C${m}, B${m} = D${m} und ∢A${m}B = ∢C${m}D.`, `Kongruent nach sss: A${m} = C${m}, B${m} = D${m} und AB = CD.`, `Kongruent nach wsw: A${m} = C${m}, ∢A${m}B = ∢C${m}D und ∢${m}AB = ∢${m}CD.`],
        expl: `Markiert sind nur A${m} = C${m} und die Scheitelwinkel bei ${m}. B${m} und D${m} sind nicht als gleich lang markiert.`,
      };
    }
    const why = kind === "kreis" ? " (Radien)" : "";
    return {
      items, t1, t2,
      intro: kind === "kreis" ? "AC und BD sind Durchmesser des Kreises mit dem Mittelpunkt M." : undefined,
      correct: `Kongruent nach sws: A${m} = C${m}, B${m} = D${m} und ∢A${m}B = ∢C${m}D.`,
      wrong: [
        `Kongruent nach sss: A${m} = C${m}, B${m} = D${m} und AB = CD.`,
        kind === "kreis" ? `Kongruent nach wsw: A${m} = C${m}, ∢A${m}B = ∢C${m}D und B${m} = D${m}.` : `Kongruent nach sws: A${m} = B${m}, C${m} = D${m} und ∢A${m}B = ∢C${m}D.`,
        `Nicht kongruent, weil die Dreiecke verschieden groß sind.`,
      ],
      expl: `A${m} = C${m} und B${m} = D${m}${why}. Die Winkel bei ${m} sind gleich groß (Scheitelwinkel). Das sind zwei Seiten und der eingeschlossene Winkel: sws. AB = CD ist erst das Ergebnis.`,
    };
  }
  if (kind === "gemeinsam" || kind === "halbierende" || kind === "gleichschenklig") {
    // Dreiecke ABD und CBD mit gemeinsamer Seite BD, AB = CB, ∢ABD = ∢CBD
    const B: Pt = [0, 0];
    const dir = randInt(rng, 250, 290), half = randInt(rng, 20, 40);
    const r = randInt(rng, 6, 8);
    const A = polar(B, r, dir - half), C = polar(B, undecided ? r + pick(rng, [-1.2, 1.2]) : r, dir + half);
    // D auf der Winkelhalbierenden: frei (gemeinsame Seite) oder auf AC (Winkelhalbierende im Dreieck)
    let D = polar(B, randInt(rng, 5, 9), dir);
    if (kind !== "gemeinsam") {
      const u = polar([0, 0], 1, dir), ac: Pt = [C[0] - A[0], C[1] - A[1]];
      const det = u[0] * -ac[1] - u[1] * -ac[0];
      const t = ((A[0] - B[0]) * -ac[1] - (A[1] - B[1]) * -ac[0]) / det;
      D = [B[0] + t * u[0], B[1] + t * u[1]];
    }
    const items: FigureItem[] = [seg(B, A), seg(B, C), seg(B, D), seg(A, D), seg(C, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D")];
    if (kind === "halbierende" || kind === "gleichschenklig") items.splice(3, 2, seg(A, C));
    const pieceMarks = level === 2;
    if (pieceMarks) {
      if (!undecided) items.push(seg(B, A, { ticks: 1 }), seg(B, C, { ticks: 1 }));
      items.push(arcMark(B, A, D, undefined, { color: "accent" }), arcMark(B, D, C, undefined, { color: "accent" }));
    }
    if (undecided) {
      return {
        items, t1: "ABD", t2: "CBD", correct: "Mit den markierten Stücken lässt sich das nicht begründen.",
        wrong: ["Kongruent nach sws: AB = CB, BD = BD und ∢ABD = ∢DBC.", "Kongruent nach sss: AB = CB, AD = CD und BD = BD.", "Kongruent nach wsw: BD = BD, ∢ABD = ∢DBC und ∢BDA = ∢BDC."],
        expl: "AB und CB sind nicht als gleich lang markiert. Bekannt sind nur die gemeinsame Seite BD und die gleichen Winkel bei B.",
      };
    }
    const intro = level === 3 ? "Das Dreieck ABC ist gleichschenklig mit AB = CB. Die Strecke BD halbiert den Winkel bei B." : undefined;
    return {
      items, t1: "ABD", t2: "CBD", intro,
      correct: "Kongruent nach sws: AB = CB, BD gemeinsam und ∢ABD = ∢DBC.",
      wrong: ["Kongruent nach sss: AB = CB, AD = CD und BD gemeinsam.", "Kongruent nach sws: AB = CB, AD = CD und ∢ABD = ∢DBC.", "Kongruent nach wsw: BD gemeinsam, ∢ABD = ∢DBC und AB = CB."],
      expl: (level === 3 ? "AB = CB (Schenkel), ∢ABD = ∢DBC (BD halbiert den Winkel). " : "") + "AB = CB und BD gehört zu beiden Dreiecken. Der Winkel bei B liegt zwischen diesen beiden Seiten: sws. AD = CD ist erst das Ergebnis.",
    };
  }
  // Rechteck bzw. Quadrat ABCD mit Diagonale AC: Dreiecke ABC und CDA
  const w = randInt(rng, 7, 11), h = kind === "quadrat" ? w : randInt(rng, 4, 6);
  const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w, -h], D: Pt = [0, -h];
  const items: FigureItem[] = [{ k: "polygon", points: [A, B, C, D] }, seg(A, C), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D")];
  const name = kind === "quadrat" ? "Quadrat" : "Rechteck";
  if (level === 2) {
    items.push(seg(A, B, { ticks: 1 }), seg(C, D, { ticks: 1 }), seg(B, C, { ticks: 2 }));
    if (!undecided) items.push(seg(D, A, { ticks: 2 }));
    items.push(rightMark(B, A, C), rightMark(D, C, A));
  }
  if (undecided) {
    return {
      items, t1: "ABC", t2: "CDA", correct: "Das lässt sich so nicht begründen: DA ist nicht als gleich lang zu BC markiert.",
      wrong: ["Kongruent nach sws: AB = CD, BC = DA und ∢ABC = ∢CDA = 90°.", "Kongruent nach sss: AB = CD, BC = DA und AC gemeinsam.", "Kongruent nach wsw: AB = CD, ∢ABC = ∢CDA und ∢BAC = ∢DCA."],
      expl: "Markiert sind AB = CD und die rechten Winkel bei B und D. Dass BC = DA ist, zeigt die Figur nicht.",
    };
  }
  return {
    items, t1: "ABC", t2: "CDA", intro: level === 3 ? `ABCD ist ein ${name}.` : undefined,
    correct: "Kongruent nach sws: AB = CD, BC = DA und ∢ABC = ∢CDA = 90°.",
    wrong: [
      kind === "quadrat" ? "Kongruent nach wsw: AB = CD, ∢ABC = ∢CDA und BC = DA." : "Kongruent nach sws: AB = BC, CD = DA und ∢ABC = ∢CDA = 90°.",
      kind === "quadrat" ? "Kongruent nach sss: AB = CD, BC = DA und ∢ABC = ∢CDA." : "Kongruent nach wsw: AB = CD, ∢ABC = ∢CDA und ∢BCA = ∢DCA.",
      "Nicht kongruent, weil AB und BC verschieden lang sind.",
    ],
    expl: `Im ${name} sind gegenüberliegende Seiten gleich lang und alle Winkel rechte Winkel. AB = CD, BC = DA und der rechte Winkel dazwischen: sws.`,
  };
}

function swsFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = pick(rng, ["ok", "ok", "nicht", "wert"]);
    let L1 = randInt(rng, 6, 16) / 2, L2 = randInt(rng, 6, 16) / 2;
    let w = randInt(rng, 6, 26) * 5;
    if (kind === "nicht") {
      // Winkel gegenüber der kürzeren Seite, zwei mögliche Dreiecke (keine Kongruenz erzwungen)
      for (;;) {
        w = randInt(rng, 6, 12) * 5; L1 = randInt(rng, 10, 18) / 2;
        const h = L1 * Math.sin((w * Math.PI) / 180);
        L2 = randInt(rng, Math.ceil((h + 0.3) * 2), Math.floor((L1 - 0.3) * 2)) / 2;
        if (L2 > h + 0.25 && L2 < L1 - 0.25) break;
      }
    }
    const L2b = kind === "wert" ? L2 + pick(rng, [-0.5, 0.5, 1]) : L2;
    const [p, q, r] = shuffle(rng, [0, 1, 2]); // Scheitel p, Seiten zu q und r
    const P = ["A", "B", "C"], Q = ["D", "E", "F"];
    const angleAt = kind === "nicht" ? q : p;
    const ang = (N: string[], v: number) => `∢${N[(v + 2) % 3]}${N[v]}${N[(v + 1) % 3]}`;
    const facts = [
      `${P[p]}${P[q]} = ${Q[p]}${Q[q]} = ${cm(L1)}`,
      kind === "wert" ? `${P[p]}${P[r]} = ${cm(L2)}, ${Q[p]}${Q[r]} = ${cm(L2b)}` : `${P[p]}${P[r]} = ${Q[p]}${Q[r]} = ${cm(L2)}`,
      `${ang(P, angleAt)} = ${ang(Q, angleAt)} = ${w}°`,
    ];
    const OPT = ["Ja, nach sws.", "Nein, sws passt nicht: Der Winkel liegt nicht zwischen den beiden Seiten.", `Nein, die Seiten ${P[p]}${P[r]} und ${Q[p]}${Q[r]} sind verschieden lang.`];
    const ans = kind === "ok" ? 0 : kind === "nicht" ? 1 : 2;
    // Lösungsweg-Bild (die Lage des Winkels ist die Frage – deshalb nicht in der Aufgabe): beide Dreiecke maßstäblich verkleinert
    const k = 6 / Math.max(L1, L2, L2b);
    const drawTri = (N: string[], l2: number, small = false): FigureItem[] => {
      const V: Pt[] = [[0, 0], [0, 0], [0, 0]];
      if (kind === "nicht") {
        // Winkel bei q, Seite q–p = L1, Ecke r auf dem freien Schenkel mit |pr| = l2 (links die größere, rechts die kleinere
        // Lösung – so zeigt das Bild die zwei verschiedenen Dreiecke, von denen der Text spricht)
        const wr = (w * Math.PI) / 180;
        const t = L1 * Math.cos(wr) + (small ? -1 : 1) * Math.sqrt(Math.max(0, l2 * l2 - (L1 * Math.sin(wr)) ** 2));
        V[q] = [0, 0]; V[p] = [L1 * k, 0]; V[r] = polar([0, 0], t * k, w);
      } else {
        V[p] = [0, 0]; V[q] = [L1 * k, 0]; V[r] = polar([0, 0], l2 * k, w);
      }
      const lab = [null, null, null] as (string | null)[];
      lab[r] = cm(L1); lab[q] = cm(l2);
      const names = { P: [N[0], N[1], N[2]] as [string, string, string], s: ["", "", ""] as [string, string, string], w: ["", "", ""] as [string, string, string] };
      if (kind !== "nicht") return triItems(V as [Pt, Pt, Pt], { names, sideLabels: lab, mark: [q, r], angles: [{ i: angleAt, label: `${w}°`, color: "accent" }] });
      // zwei Lösungen: freier Schenkel grau gestrichelt bis zur größeren Lösung, Bogen größer als die kurze Seite –
      // so steht die Gradzahl sichtbar am Winkel und nicht an der Nachbarecke
      const wr = (w * Math.PI) / 180;
      const tBig = L1 * Math.cos(wr) + Math.sqrt(Math.max(0, l2 * l2 - (L1 * Math.sin(wr)) ** 2));
      const far = polar([0, 0], (tBig + 1) * k, w);
      const xsT = V.map((v) => v[0]);
      return [
        seg([0, 0], far, { dashed: true, color: "muted" }),
        ...triItems(V as [Pt, Pt, Pt], { names, sideLabels: lab, mark: [q, r] }),
        { k: "angle", at: V[q], a: V[p], b: far, label: `${w}°`, color: "accent", r: small ? 2.4 : 1.6 },
        { k: "text", at: [(Math.min(...xsT) + Math.max(...xsT)) / 2, 1.9], text: small ? "2. Möglichkeit" : "1. Möglichkeit" },
      ];
    };
    const left = drawTri(P, L2), right = drawTri(Q, L2b, true);
    const xs = left.flatMap((it) => (it.k === "polygon" ? it.points.map((q2) => q2[0]) : []));
    const xr = right.flatMap((it) => (it.k === "polygon" ? it.points.map((q2) => q2[0]) : []));
    const dx = Math.max(...xs) - Math.min(...xr) + 4;
    // knapper Rand unten (die Unterschriften „1./2. Möglichkeit“ stehen dicht unter den Dreiecken)
    const pair = figure([...left, ...right.map((it) => shiftItemX(it, dx))], { margin: 0.1 });
    return {
      intro: [text("Für die Dreiecke ABC und DEF gilt:"), { t: "table", rows: facts.map((f) => [[f]]) }],
      steps: [{ ...step(
        "Sind die Dreiecke nach sws kongruent?",
        [{ t: "choice", options: OPT, answer: [ans] }],
        "Vergleiche die 2 Seiten und den Winkel dazwischen. Liegt der Winkel wirklich zwischen den gleichen Seiten?",
        ans === 0 ? `Die Seiten ${P[p]}${P[q]} und ${P[p]}${P[r]} treffen sich in ${P[p]}. Dort liegt der Winkel, also gilt sws.`
          : ans === 1 ? `Die Seiten treffen sich in ${P[p]}, der Winkel liegt aber bei ${P[q]}. Das ist nicht der eingeschlossene Winkel. Mit diesen Angaben gibt es sogar zwei verschiedene Dreiecke.`
            : `${P[p]}${P[r]} und ${Q[p]}${Q[r]} sind verschieden lang.`,
      ), worked: [
        { title: "Lage des Winkels", text: ans === 0 ? `Die Seiten ${P[p]}${P[q]} und ${P[p]}${P[r]} treffen sich in ${P[p]}. Dort liegt der Winkel, also gilt sws.`
          : ans === 1 ? `Die Seiten treffen sich in ${P[p]}, der Winkel liegt aber bei ${P[q]}. Das ist nicht der eingeschlossene Winkel. Mit diesen Angaben gibt es sogar zwei verschiedene Dreiecke.`
            : `${P[p]}${P[r]} und ${Q[p]}${Q[r]} sind verschieden lang.`, show: [pair] },
      ] }],
    };
  }
  const f = swsFigure(rng, level);
  const opts = shuffle(rng, [f.correct, ...f.wrong.slice(0, 3)]);
  return {
    intro: f.intro ? [text(f.intro)] : undefined,
    steps: [step(
      `Sind die Dreiecke ${f.t1} und ${f.t2} kongruent? Wähle die richtige Begründung.`,
      [figure(f.items, { margin: 1.6 }), { t: "choice", options: opts, answer: [opts.indexOf(f.correct)] }],
      level === 2 ? "Gleiche Striche: gleich lange Strecken, gleiche Bogenfarbe: gleich große Winkel. Welche 2 Seiten schließen den Winkel ein?" : "Welche 2 Strecken sind nach der Beschreibung gleich lang? Wo liegen Scheitelwinkel oder eine gemeinsame Seite?",
      f.expl,
    )],
  };
}

// ===========================================================================
// 4.4 Kongruenzsatz wsw
// ===========================================================================

/** Winkel an der linken Ecke (Grundseite waagerecht, Dreieck oben): Ecken L, R, T */
function triOnBase(base: number, wL: number, wR: number): [Pt, Pt, Pt] {
  const L: Pt = [0, 0], R: Pt = [base * KPC, 0];
  const lt = (base * Math.sin((wR * Math.PI) / 180)) / Math.sin(((wL + wR) * Math.PI) / 180);
  return [L, R, polar(L, lt * KPC, wL)];
}

function wswBaukasten(level: Level, rng: Rng): Draft {
  const n = level === 1 ? ABC : pick(rng, [ABC, ABC, DEF]);
  for (;;) {
    const s0 = level === 1 ? 2 : level === 2 ? pick(rng, [0, 1]) : randInt(rng, 0, 2); // Grundseite
    const [u, v] = shuffle(rng, [(s0 + 1) % 3, (s0 + 2) % 3]); // u links (Kind trägt an), v rechts
    const wL = randInt(rng, 6, 16) * 5, wR = randInt(rng, 6, 16) * 5;
    if (wL + wR > 140 || wL === wR) continue;
    const base = randInt(rng, 9, 14) / 2;
    const [Lp, Rp, Tp] = triOnBase(base, wL, wR);
    const measure = pick(rng, [u, v]); // gemessene Seite liegt der Ecke gegenüber
    const lenM = dist(measure === u ? Rp : Lp, Tp) / KPC;
    if (!niceMm(lenM) || Tp[1] < -14) continue;
    const wT = 180 - wL - wR;
    const sBase = n.s[s0], PL = n.P[u], PR = n.P[v], PT = n.P[s0];
    const given = level === 3
      ? `${sBase} = ${cm(base)}, ${n.w[v]} = ${wR}° und ${n.w[s0]} = ${wT}°`
      : `${sBase} = ${cm(base)}, ${n.w[u]} = ${wL}° und ${n.w[v]} = ${wR}°`;
    const intro = [text(`Konstruiere das Dreieck ${n.P.join("")} mit ${given}. Die Strecke ${sBase} ist schon gezeichnet.`)];
    const angleGap = { gap: "angle" as const, at: Lp, from: Rp, answer: wL, length: dist(Lp, Tp) + 1, label: n.w[u] };
    const drawStep = step(
      `Trage in ${PL} den Winkel ${n.w[u]} = ${wL}° an. Der freie Schenkel soll nach oben zeigen.`,
      [figure([seg(Lp, Rp, { label: `${sBase} = ${cm(base)}` }), pt(Lp, PL), pt(Rp, PR)], { tool: true, angle: angleGap, extra: [Tp, [0, Tp[1] - 1]], margin: 1.6 })],
      `Lege die Mitte auf ${PL} und die Grundlinie auf ${PL}${PR}. Lies ${wL}° an der Skala mit 0 ab.`,
      `Der freie Schenkel bildet mit ${PL}${PR} einen Winkel von ${wL}°.`,
    );
    const legL = polar(Lp, dist(Lp, Tp) + 3, wL);
    const legR = polar(Rp, dist(Rp, Tp) + 3, 180 - wR);
    const angleGap2 = { gap: "angle" as const, at: Rp, from: Lp, answer: wR, clockwise: true, length: dist(Rp, Tp) + 3, label: n.w[v] };
    const drawStep2 = step(
      `Trage jetzt in ${PR} den Winkel ${n.w[v]} = ${wR}° an, auf derselben Seite wie ${n.w[u]}.`,
      [figure([seg(Lp, Rp, { label: `${sBase} = ${cm(base)}` }), seg(Lp, legL), ...wmark(Lp, Rp, legL, `${n.w[u]} = ${wL}°`, wL), pt(Lp, PL), pt(Rp, PR)], { tool: true, angle: angleGap2, extra: [legR, [0, Tp[1] - 1]], margin: 2.2 })],
      `Lege die Mitte auf ${PR}, die Grundlinie auf ${PR}${PL}. Lies ${wR}° im Uhrzeigersinn an der Skala mit 0 ab.`,
      `Der freie Schenkel in ${PR} bildet mit ${PR}${PL} einen Winkel von ${wR}°.`,
    );
    const mName = n.s[measure];
    const other = dist(measure === u ? Lp : Rp, Tp) / KPC;
    const ans = round1(lenM);
    const measureStep = step(
      `Setze ${PT} in den Schnittpunkt der freien Schenkel und miss die Seite ${mName}.`,
      [figC([seg(Lp, Rp, { label: `${sBase} = ${cm(base)}` }), seg(Lp, legL), seg(Rp, legR), ...wmark(Lp, Rp, legL, `${n.w[u]}`, wL), ...wmark(Rp, legR, Lp, `${n.w[v]}`, wR), pt(Lp, PL), pt(Rp, PR)], { tool: true, margin: 2.2 }, [], [pointGap(PT, Tp)]),
        text(`${mName} = `, num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: Math.abs(other - ans) > 0.2 ? [mistake(round1(other), `Das ist die andere Seite. ${mName} ist die Strecke gegenüber von ${n.P[measure]}.`)] : [] }))],
      `Die Seite ${mName} liegt ${n.P[measure]} gegenüber. Lege die 0 auf einen ihrer Endpunkte und lies die Länge ab.`,
      `Die Schenkel schneiden sich in ${PT}. Gemessen: ${mName} ≈ ${cm(ans)}.`,
    );
    if (level < 3) return { intro, steps: [drawStep, drawStep2, measureStep] };
    const calc = step(
      `Berechne zuerst den Winkel ${n.w[u]} an der Strecke ${sBase}.`,
      [text(`${n.w[u]} = `, num(wL, { unit: "°", mistakes: [mistake(wT + wR, "Die Winkelsumme ist 180°. Ziehe die beiden bekannten Winkel von 180° ab."), mistake(180 - wT, `180° − ${wT}° ist zu wenig gerechnet: Auch ${n.w[v]} = ${wR}° muss abgezogen werden.`), mistake(180 - wR, `Auch ${n.w[s0]} = ${wT}° muss abgezogen werden.`), mistake(wT + wR, "Die Winkelsumme ist 180°. Ziehe die beiden bekannten Winkel von 180° ab.")] }))],
      `Gegeben sind ${n.w[v]} = ${wR}° und ${n.w[s0]} = ${wT}°. Mit ${n.w[u]} müssen sie zusammen 180° ergeben.`,
      `${n.w[u]} = 180° − ${wR}° − ${wT}° = ${wL}°.`,
    );
    return { intro, steps: [calc, drawStep, drawStep2, measureStep] };
  }
}

// kongruenz-wsw-pruefen -------------------------------------------------------------------

function wswPruefen(level: Level, rng: Rng): Draft {
  const OPT = ["kongruent", "nicht kongruent", "nicht entscheidbar"];
  if (level === 2) {
    // Koordinatensystem: gemeinsame Seite AB (waagerecht), C oben, D unten
    for (;;) {
      const y0 = randInt(rng, 4, 6);
      const ax = randInt(rng, 1, 3), bx = ax + randInt(rng, 4, 7);
      const cx = randInt(rng, 0, 10), cy = y0 + randInt(rng, 2, 4);
      const kind = pick(rng, ["ok", "ok", "no"]);
      let dx = cx, dy = y0 - (cy - y0);
      if (kind === "no") { if (rng() < 0.5) dx += pick(rng, [-2, -1, 1, 2]); else dy += pick(rng, [-1, 1]); }
      if (dx < 0 || dx > 10 || dy < 0 || dy >= y0 - 1) continue;
      const A: Pt = [ax, y0], B: Pt = [bx, y0], C: Pt = [cx, cy], D: Pt = [dx, dy];
      if (cx === ax || cx === bx || dx === ax || dx === bx) continue;
      const t1 = triSSS(dist(B, C), dist(A, C), dist(A, B)), t2 = triSSS(dist(B, D), dist(A, D), dist(A, B));
      if (!t1 || !t2) continue;
      const same = kind === "ok";
      if (!same && triCongruent(t1, t2)) continue;
      return {
        steps: [step(
          "Sind die Dreiecke ABC und ABD kongruent?",
          [{ t: "coord", xMax: 11, yMax: 11, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }], polygons: [{ points: [A, B, C] }, { points: [A, B, D] }] },
            text("Die Dreiecke sind ", sel(OPT.slice(0, 2), same ? 0 : 1), ".")],
          "AB gehört zu beiden Dreiecken. Vergleiche die 2 Winkel an A und B: Zähle die Kästchen der Schenkel.",
          same ? `D liegt spiegelbildlich zu C bezüglich AB. Die Winkel an A und B sind in beiden Dreiecken gleich, AB ist gemeinsam: kongruent nach wsw.`
            : `Von A nach C geht es ${Math.abs(cx - ax)} Kästchen waagerecht und ${cy - y0} senkrecht, von A nach D ${Math.abs(dx - ax)} waagerecht und ${y0 - dy} senkrecht. Die Winkel sind verschieden: nicht kongruent.`,
        )],
      };
    }
  }
  const kind = pick(rng, level === 1 ? ["ok", "ok", "no", "undec"] : ["ok", "ok", "no"]);
  const c = randInt(rng, 8, 16) / 2;
  const al = randInt(rng, 6, 16) * 5, be = randInt(rng, 6, 16) * 5;
  const ga = 180 - al - be;
  if (ga < 20 || al === be) return wswPruefen(level, rng);
  let f = c, de = al, ep = be;
  if (kind === "no") { if (rng() < 0.5) f = c + pick(rng, [-0.5, 0.5, 1]); else ep = be + pick(rng, [-10, -5, 5, 10]); }
  if (level === 1) {
    const rowsA = [`c = ${cm(c)}`, `α = ${al}°`, kind === "undec" ? "β nicht angegeben" : `β = ${be}°`];
    const rowsD = [`f = ${cm(f)}`, `δ = ${de}°`, kind === "undec" ? "ε nicht angegeben" : `ε = ${ep}°`];
    const ans = kind === "ok" ? 0 : kind === "no" ? 1 : 2;
    return {
      steps: [step(
        "Sind die Dreiecke ABC und DEF kongruent?",
        [{ t: "table", head: [["Dreieck ABC"], ["Dreieck DEF"]], rows: rowsA.map((r, i) => [[r], [rowsD[i]]]) }, text("Die Dreiecke sind ", sel(OPT, ans), ".")],
        "Suche in ABC die 2 Winkel an der Seite c und in DEF an f. Fehlt einer davon?",
        ans === 0 ? "c = f, α = δ und β = ε: Die Seite und beide anliegenden Winkel stimmen überein, also kongruent nach wsw."
          : ans === 1 ? "Ein Stück ist verschieden. Dann sind die Dreiecke nicht kongruent."
            : "Nur die Seite und ein anliegender Winkel sind bekannt, der zweite anliegende Winkel fehlt. Ohne ihn kann man es nicht entscheiden.",
      )],
    };
  }
  // Stufe 3: bei beiden Dreiecken fehlt ein anliegender Winkel (γ bzw. φ gegeben statt β bzw. ε)
  const ph = 180 - de - ep;
  const rowsA = [`c = ${cm(c)}`, `α = ${al}°`, `γ = ${ga}°`];
  const rowsD = [`f = ${cm(f)}`, `δ = ${de}°`, `φ = ${ph}°`];
  return {
    steps: [
      step(
        "Berechne in beiden Dreiecken den Winkel, der an der Seite anliegt: β in ABC und ε in DEF.",
        [{ t: "table", head: [["Dreieck ABC"], ["Dreieck DEF"]], rows: rowsA.map((r, i) => [[r], [rowsD[i]]]) },
          text("β = ", num(be, { unit: "°", mistakes: [mistake(180 - al, "Auch γ muss von 180° abgezogen werden."), mistake(180 - ga, "Auch α muss von 180° abgezogen werden.")] }), " und ε = ", num(ep, { unit: "°", mistakes: [mistake(180 - de, "Auch φ muss von 180° abgezogen werden."), mistake(180 - ph, "Auch δ muss von 180° abgezogen werden.")] }))],
        "Welche 2 Winkel sind in ABC bekannt? Was fehlt bis 180°?",
        `β = 180° − ${al}° − ${ga}° = ${be}° und ε = 180° − ${de}° − ${ph}° = ${ep}°.`,
      ),
      step(
        "Sind die Dreiecke ABC und DEF kongruent?",
        [text("Die Dreiecke sind ", sel(OPT, kind === "ok" ? 0 : 1), ".")],
        `Vergleiche zuerst c = ${cm(c)} mit f = ${cm(f)}, dann die 2 anliegenden Winkel.`,
        kind === "ok" ? `c = f = ${cm(c)}, α = δ = ${al}°, β = ε = ${be}°: kongruent nach wsw.` : `Die Seite und die anliegenden Winkel stimmen nicht alle überein (c = ${cm(c)}, f = ${cm(f)}, β = ${be}°, ε = ${ep}°): nicht kongruent.`,
      ),
    ],
  };
}

// kongruenz-drei-winkel ------------------------------------------------------------------

function dreiWinkel(level: Level, rng: Rng): Draft {
  const lo = level === 1 ? 9 : 7, hi = level === 1 ? 13 : 15; // Stufe 1: keine sehr flachen Dreiecke (Winkelschrift bleibt lesbar)
  const al = randInt(rng, lo, hi) * 5, be = randInt(rng, lo, hi) * 5;
  const ga = 180 - al - be;
  if (ga < 25 || al === be || ga === al || ga === be) return dreiWinkel(level, rng);
  if (level === 1) {
    const b1 = pick(rng, [5, 5.5]), k = b1 === 5.5 ? 2 : pick(rng, [1.5, 2]);
    const [A, B, C] = triOnBase(b1, al, be);
    const [D, E, F] = triOnBase(b1 * k, al, be);
    const mk = (P: [Pt, Pt, Pt], names: string[]): FigureItem[] => [
      { k: "polygon", points: P }, ...P.map((p, i) => pt(p, names[i])),
      ...wmark(P[0], P[1], P[2], `${al}°`, al), ...wmark(P[1], P[2], P[0], `${be}°`, be), ...wmark(P[2], P[0], P[1], `${ga}°`, ga),
    ];
    const g1 = [...mk([A, B, C], ["A", "B", "C"]), seg(A, B, { label: cm(b1) })];
    const g2 = [...mk([D, E, F], ["D", "E", "F"]), seg(D, E, { label: cm(b1 * k) })].map((it) => shiftItemX(it, b1 * KPC + 5));
    return {
      steps: [
        step(
          "Die Dreiecke ABC und DEF haben die gleichen Winkel. Sind sie kongruent? Wähle die passende Begründung.",
          [figure([...g1, ...g2], { margin: 1.8 }), single(rng, "Nein, sie haben gleiche Winkel, aber verschieden lange Seiten.", ["Ja, weil alle drei Winkel übereinstimmen.", "Ja, weil beide Dreiecke gleich aussehen.", "Nein, weil DEF nicht an derselben Stelle liegt."])],
          "Beide Dreiecke haben dieselben 3 Winkel. Vergleiche trotzdem die Seiten AB und DE.",
          `DEF ist größer als ABC: DE ist ${cm(b1 * k)} lang, AB nur ${cm(b1)}. Gleiche Winkel allein machen Dreiecke nicht deckungsgleich.`,
        ),
        rng() < 0.5
          ? retry(step(
            `Wie viele verschieden große Dreiecke gibt es mit α = ${al}°, β = ${be}° und γ = ${ga}°?`,
            [single(rng, "unendlich viele", ["genau eins", "genau zwei"])],
            "Kann man das Dreieck mit denselben 3 Winkeln größer oder kleiner zeichnen?",
            "Man kann das Dreieck beliebig vergrößern oder verkleinern: Die Winkel bleiben gleich. Es gibt unendlich viele.",
          ), `${al}° + ${be}° + ${ga}° = 180°. Prüfe, ob eine Seitenlänge dazukommt.`)
          : retry(step(
            `Wie viele Dreiecke gibt es mit α = ${al}°, β = ${be}° und zusätzlich c = ${cm(b1)}?`,
            [single(rng, "genau eins", ["unendlich viele", "genau zwei"])],
            `Die Seite c = ${cm(b1)} liegt zwischen den 2 Winkeln α und β. Kannst du das Dreieck noch größer zeichnen?`,
            `Die Seite c = ${cm(b1)} und die beiden anliegenden Winkel α und β legen das Dreieck fest (wsw). Es gibt genau eins.`,
          ), `${al}° + ${be}° + ${ga}° = 180°. Prüfe, ob eine Seitenlänge dazukommt.`),
      ],
    };
  }
  if (level === 2) {
    const TRUE = [
      { text: "Dreiecke mit drei gleichen Winkeln können verschieden groß sein.", why: "Zu denselben Winkeln gibt es beliebig große Dreiecke: Man kann ein Dreieck vergrößern, ohne die Winkel zu ändern." },
      { text: "Stimmen zwei Dreiecke in allen drei Winkeln überein, haben sie die gleiche Form.", why: "Gleiche Winkel bedeuten gleiche Form; die Seitenverhältnisse sind dann gleich." },
      { text: "Zu drei Winkeln mit der Summe 180° gibt es unendlich viele Dreiecke.", why: "Die Winkel legen nur die Form fest; jede Seitenlänge ergibt eine andere Größe." },
      { text: `Ein Dreieck mit α = ${al}°, β = ${be}° und c = 5 cm ist eindeutig bestimmt.`, why: "Die Seite c liegt zwischen den Winkeln α und β: Seite und zwei anliegende Winkel, also wsw." },
      { text: "Kennt man zwei Winkel eines Dreiecks, kennt man auch den dritten.", why: "Die Winkelsumme ist 180°; der dritte Winkel ist 180° minus die beiden bekannten Winkel." },
      { text: "Ein vergrößertes Dreieck hat dieselben Winkel wie das Original.", why: "Beim Vergrößern werden nur die Seiten länger; die Winkel bleiben gleich." },
    ];
    const FALSE = [
      { text: "Dreiecke, die in allen drei Winkeln übereinstimmen, sind kongruent.", why: "Gleiche Winkel sichern nur die Form. Erst eine Seitenlänge legt die Größe fest." },
      { text: `Es gibt genau ein Dreieck mit α = ${al}°, β = ${be}° und γ = ${ga}°.`, why: "Zu diesen drei Winkeln gibt es unendlich viele verschieden große Dreiecke." },
      { text: "Wenn man ein Dreieck vergrößert, werden auch seine Winkel größer.", why: "Beim Vergrößern bleiben die Winkel gleich; nur die Seiten werden länger." },
      { text: "www ist ein Kongruenzsatz.", why: "Für drei Winkel gibt es keinen Kongruenzsatz, weil die Größe fehlt." },
      { text: "Zwei gleichseitige Dreiecke sind immer kongruent.", why: "Gleichseitig heißt nur, dass alle Winkel 60° groß sind; die Seitenlänge kann verschieden sein." },
    ];
    const nTrue = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, TRUE, nTrue).map((t) => ({ ...t, ok: true })), ...sample(rng, FALSE, 4 - nTrue).map((t) => ({ ...t, ok: false }))]);
    return {
      steps: [step("Stimmt die Aussage? Entscheide für jede Zeile.", [truthTableWhy(rows)],
        "Nimm 2 Dreiecke mit denselben 3 Winkeln, eins mit c = 1 cm, eins mit c = 2 cm. Sind sie kongruent?",
        "Drei Winkel legen nur die Form fest, nicht die Größe: Ein Dreieck lässt sich vergrößern, ohne die Winkel zu ändern. Erst eine Seitenlänge legt die Größe fest.")],
    };
  }
  const side = randInt(rng, 0, 2);
  const len = randInt(rng, 6, 16) / 2;
  const sideText = `${ABC.s[side]} = ${cm(len)}`;
  const correct = `Eine Seitenlänge, z. B. ${sideText}`;
  const other = shuffle(rng, [0, 1, 2].filter((i) => i !== side)).slice(0, 2);
  return {
    steps: [
      step(
        `Von einem Dreieck ABC kennt man α = ${al}°, β = ${be}° und γ = ${ga}°. Die Winkel legen nur die Form fest. Welche zusätzliche Angabe legt auch die Größe fest?`,
        [single(rng, correct, [`α + β = ${al + be}°`, `Das Dreieck ist ${Math.max(al, be, ga) > 90 ? "stumpfwinklig" : Math.max(al, be, ga) === 90 ? "rechtwinklig" : "spitzwinklig"}.`, `Die Seiten ${ABC.s[other[0]]} und ${ABC.s[other[1]]} sind verschieden lang.`])],
        `α = ${al}°, β = ${be}° und γ = ${ga}° legen nur die Form fest. Welche 1 Angabe fehlt für die Größe?`,
        `Erst eine Längenangabe legt die Größe fest, z. B. ${sideText}.`,
      ),
      rng() < 0.5
        ? step(
          `Mit ${sideText} und den Winkeln: Welcher Kongruenzsatz passt?`,
          [text("Das Dreieck ist eindeutig nach ", sel(["sss", "sws", "wsw", "SsW"], 2), ".")],
          `An der Seite ${ABC.s[side]} liegen zwei der Winkel an.`,
          `${ABC.s[side]} und die beiden anliegenden Winkel ${ABC.w.filter((_, i) => i !== side).join(" und ")}: wsw.`,
        )
        : (() => {
          const pairs = [0, 1, 2].map((i) => ABC.w.filter((_, j) => j !== i).join(" und "));
          return step(
            `Welche beiden Winkel liegen an der Seite ${ABC.s[side]} an?`,
            [{ t: "choice", options: pairs, answer: [side] }],
            `Die Seite ${ABC.s[side]} verbindet die 2 Ecken neben ${ABC.w[side]}. Welche 2 Winkel liegen dort an?`,
            `${ABC.s[side]} verbindet die Ecken ${ABC.P.filter((_, i) => i !== side).join(" und ")}. Dort liegen ${pairs[side]}. Seite und diese beiden Winkel: wsw.`,
          );
        })(),
    ],
  };
}

function shiftItemX(item: FigureItem, dx: number): FigureItem {
  const s = (p: Pt): Pt => [p[0] + dx, p[1]];
  switch (item.k) {
    case "polygon": return { ...item, points: item.points.map(s) };
    case "angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "point": case "text": return { ...item, at: s(item.at) };
    case "segment": return { ...item, from: s(item.from), to: s(item.to) };
    default: return item;
  }
}

// ===========================================================================
// 4.5 Kongruenzsatz SsW
// ===========================================================================

type SswCase = "ok" | "short" | "incl" | "eq";
const SSW_OPT = ["SsW erfüllt", "nicht erfüllt", "Winkel liegt zwischen den Seiten"];
const sswAns = (kind: SswCase) => (kind === "ok" || kind === "eq" ? 0 : kind === "short" ? 1 : 2);

/**
 * zwei Seiten und ein Winkel an Ecke v: ok = Winkel gegenüber der längeren Seite, short = gegenüber der kürzeren
 * (spitz, zwei mögliche Dreiecke), incl = eingeschlossen, eq = beide Seiten gleich lang (spitzer Winkel, gleichschenklig).
 * Alle Angaben beschreiben ein existierendes Dreieck; shape = eines davon (für die Planfigur).
 */
function sswData(rng: Rng, kind: SswCase): { v: number; sides: [number, number][]; w: number; shape: Tri } {
  for (;;) {
    const v = randInt(rng, 0, 2);
    const adj = pick(rng, [(v + 1) % 3, (v + 2) % 3]);
    const other = [(v + 1) % 3, (v + 2) % 3].find((i) => i !== adj)!;
    let L1 = randInt(rng, 6, 16) / 2, L2 = randInt(rng, 6, 16) / 2;
    if (kind === "eq") L2 = L1;
    else if (Math.abs(L1 - L2) < 0.5) continue;
    const [long, short] = L1 > L2 ? [L1, L2] : [L2, L1];
    const w = kind === "short" ? randInt(rng, 6, 12) * 5 : kind === "eq" ? randInt(rng, 6, 15) * 5 : randInt(rng, 5, 25) * 5;
    if (kind === "short" && !(short > long * Math.sin((w * Math.PI) / 180) + 0.3)) continue;
    const sides: [number, number][] = kind === "incl" ? [[adj, L1], [other, L2]] : kind === "ok" ? [[v, long], [adj, short]] : kind === "short" ? [[v, short], [adj, long]] : [[v, L1], [adj, L1]];
    let shape: Tri | null;
    if (kind === "incl") shape = solvePieces([{ p: S(adj), v: L1 }, { p: S(other), v: L2 }, { p: W(v), v: w }]);
    else {
      const Lo = sides[0][1], La = sides[1][1];
      const angA = (Math.asin(Math.min(1, (La * Math.sin((w * Math.PI) / 180)) / Lo)) * 180) / Math.PI;
      const full = [0, 0, 0];
      full[v] = w; full[adj] = kind === "short" && rng() < 0.5 ? 180 - angA : angA; full[other] = 180 - w - full[adj];
      if (full[other] <= 5 || full[adj] <= 5) continue;
      const k = Lo / Math.sin((w * Math.PI) / 180);
      const sd = full.map((x) => k * Math.sin((x * Math.PI) / 180));
      shape = { a: sd[0], b: sd[1], c: sd[2], al: full[0], be: full[1], ga: full[2] };
    }
    if (!shape) continue;
    return { v, sides, w, shape };
  }
}

function sswBedingung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = pick(rng, ["ok", "ok", "short", "short", "incl"] as SswCase[]);
    const d = sswData(rng, kind);
    const t: Tri = { a: 0, b: 0, c: 0, al: 0, be: 0, ga: 0 };
    const vals = [0, 0, 0];
    for (const [i, L] of d.sides) vals[i] = L;
    t.a = vals[0]; t.b = vals[1]; t.c = vals[2];
    const ws = [0, 0, 0]; ws[d.v] = d.w; t.al = ws[0]; t.be = ws[1]; t.ga = ws[2];
    const pieces = [...d.sides.map(([i]) => ({ kind: "s" as const, i })), { kind: "w" as const, i: d.v }];
    const base = planItems(rng, pieces, { values: t, showValues: true, shape: d.shape });
    const P = (base[0] as Extract<FigureItem, { k: "polygon" }>).points as [Pt, Pt, Pt];
    const sideEnds: [Pt, Pt][] = [[P[1], P[2]], [P[2], P[0]], [P[0], P[1]]];
    const legIdx = [0, 1, 2].filter((i) => i !== d.v);
    const legs = legIdx.map((i) => seg(sideEnds[i][0], sideEnds[i][1], { color: "coral" }));
    return {
      steps: [step(
        "In der Planfigur sind zwei Seiten und ein Winkel gegeben. Die beiden Schenkel des Winkels sind farbig hervorgehoben. Ist die Bedingung von SsW erfüllt?",
        [figure([...base, ...legs], { margin: 2 }), text("Skizze, nicht maßstäblich"), { t: "choice", options: SSW_OPT, answer: [sswAns(kind)] }],
        "Vergleiche die 2 Seiten: Liegt der Winkel der längeren gegenüber?",
        sswExplain(ABC, d, kind),
      )],
    };
  }
  const kinds = shuffle(rng, ["ok", "short", pick(rng, level === 3 ? ["eq", "eq", "incl", "ok", "short"] : ["ok", "short", "incl"])] as SswCase[]);
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const LET = pick(rng, [["P", "Q", "R"], ["K", "L", "M"], ["R", "S", "T"], ["U", "V", "W"], ["E", "F", "G"]]);
  const datas: ReturnType<typeof sswData>[] = [];
  for (const kind of kinds) {
    const d = sswData(rng, kind);
    datas.push(d);
    if (level === 2) {
      const gap = sel(SSW_OPT, sswAns(kind));
      gap.mistakes = SSW_OPT.map((_, q) => q).filter((q) => q !== gap.answer).map((q) => ({ option: q, message: "Prüfe diese Einordnung.", why: sswWrongWhy(kind, q) }));
      rows.push([[[...d.sides].sort((x, y) => x[0] - y[0]).map(([i, L]) => `${ABC.s[i]} = ${cm(L)}`).join(", ") + `, ${ABC.w[d.v]} = ${d.w}°`], [gap]]);
      expl.push(sswExplain(ABC, d, kind));
    } else {
      // Streckennamen und gemischte Einheiten
      const seg2 = (i: number) => LET[(i + 1) % 3] + LET[(i + 2) % 3];
      const ang = `∢${LET[(d.v + 2) % 3]}${LET[d.v]}${LET[(d.v + 1) % 3]}`;
      const unitShow = (L: number) => (rng() < 0.5 ? `${fmt(L * 10)} mm` : cm(L));
      const gap = sel(SSW_OPT, sswAns(kind));
      gap.mistakes = SSW_OPT.map((_, q) => q).filter((q) => q !== gap.answer).map((q) => ({ option: q, message: "Prüfe diese Einordnung.", why: sswWrongWhy(kind, q) }));
      rows.push([[d.sides.map(([i, L]) => `${seg2(i)} = ${unitShow(L)}`).join(", ") + `, ${ang} = ${d.w}°`], [gap]]);
      const [[i1], [i2]] = d.sides;
      expl.push(kind === "incl" ? `${ang} liegt zwischen ${seg2(i1)} und ${seg2(i2)}; das ist ein sws-Fall.`
        : kind === "eq" ? `${seg2(i1)} und ${seg2(i2)} sind gleich lang; das Dreieck ist gleichschenklig und mit dem spitzen Winkel ${ang} eindeutig.`
        : `${ang} liegt ${seg2(d.v)} gegenüber (${cm(d.sides.find(([i]) => i === d.v)![1])}); die andere Seite ist ${cm(d.sides.find(([i]) => i !== d.v)![1])}: ${kind === "ok" ? "erfüllt" : "nicht erfüllt"}.`);
    }
  }
  // Skizzen mit den gegebenen Stücken nur im Lösungsweg: in der Aufgabe zeigte die Lage des Winkels schon die Antwort
  const names = level === 2 ? ABC : cornerNames(LET);
  const worked = datas.map((d, i) => {
    const P = triPts(d.shape);
    return {
      title: `Zeile ${i + 1}`, text: expl[i],
      show: [piecesFig(P, names, d.sides.map(([j]) => j), [d.v], {
        sideText: (j) => (level === 2 ? `${ABC.s[j]} = ` : "") + cm(d.sides.find(([q]) => q === j)![1]),
        angleText: () => (level === 2 ? `${ABC.w[d.v]} = ` : "") + `${d.w}°`,
        extra: kinds[i] === "short" ? sswSecond(P, d) : undefined,
      })],
    };
  });
  return {
    steps: [{ ...step(
      "Jede Zeile gehört zu einem anderen Dreieck. Ist die Bedingung von SsW erfüllt?",
      [{ t: "table", head: [["gegeben"], ["SsW?"]], rows }],
      level === 3 ? "Liegt der Winkel zwischen den 2 Seiten oder einer von ihnen gegenüber? Nur im zweiten Fall vergleichst du die Längen, am besten beide in cm." : "Zu jeder Zeile: Suche die Strecke gegenüber dem Winkel und vergleiche die 2 Längen.",
      expl.join(" · "),
    ), worked, ...(level === 3 ? { hintRetry: "Schreibe bei jeder Zeile beide Längen in cm auf. Welche Seiten gehen von der Ecke mit dem Winkel aus?" } : {}) }],
  };
}

/**
 * SsW nicht erfüllt: das zweite Dreieck grau gestrichelt. Die Ecke am freien Schenkel (gegenüber der anliegenden gegebenen Seite)
 * hat auf demselben Schenkel eine zweite Lage im gleichen Abstand von der festen Ecke.
 */
function sswSecond(P: [Pt, Pt, Pt], d: ReturnType<typeof sswData>): FigureItem[] {
  const adj = d.sides.find(([i]) => i !== d.v)![0];
  const other = 3 - d.v - adj;
  const V = P[d.v], X = P[adj], F = P[other];
  const t = dist(V, X), u: Pt = [(X[0] - V[0]) / t, (X[1] - V[1]) / t];
  const proj = (F[0] - V[0]) * u[0] + (F[1] - V[1]) * u[1];
  const t2 = 2 * proj - t;
  if (t2 <= 0.3 || Math.abs(t2 - t) < 0.3) return [];
  const X2: Pt = [V[0] + u[0] * t2, V[1] + u[1] * t2];
  const out = [seg(F, X2, { dashed: true, color: "muted" })];
  if (t2 > t) out.unshift(seg(X, X2, { dashed: true, color: "muted" }));
  return out;
}

function sswExplain(n: Names, d: ReturnType<typeof sswData>, kind: SswCase): string {
  if (kind === "incl") return `${n.w[d.v]} liegt zwischen ${n.s[d.sides[0][0]]} und ${n.s[d.sides[1][0]]}: Das ist ein sws-Fall.`;
  const o = d.sides.find(([i]) => i === d.v)!, a = d.sides.find(([i]) => i !== d.v)!;
  if (kind === "eq") return `${n.s[o[0]]} und ${n.s[a[0]]} sind gleich lang: Das Dreieck ist gleichschenklig und mit dem spitzen Winkel eindeutig.`;
  return `${n.w[d.v]} liegt ${n.s[o[0]]} = ${cm(o[1])} gegenüber, die andere Seite ist ${n.s[a[0]]} = ${cm(a[1])}. ${kind === "ok" ? `${n.s[o[0]]} ist die längere Seite: SsW erfüllt.` : `${n.s[o[0]]} ist die kürzere Seite: SsW nicht erfüllt – es gibt zwei verschiedene Dreiecke.`}`;
}

function sswWrongWhy(kind: SswCase, option: number): string {
  if (option === 2) return "Der Winkel liegt einer Seite gegenüber und ist kein eingeschlossener Winkel.";
  if (kind === "ok") return option === 1 ? "Der Winkel liegt der längeren Seite gegenüber: SsW ist erfüllt." : "Der Winkel liegt nicht zwischen den beiden Seiten.";
  if (kind === "short") return option === 0 ? "Der Winkel liegt der kürzeren Seite gegenüber: Es gibt zwei Dreiecke, SsW ist nicht erfüllt." : "Der Winkel liegt nicht zwischen den beiden Seiten.";
  if (kind === "incl") return option === 0 ? "Der Winkel liegt zwischen den beiden Seiten: Das ist ein sws-Fall, nicht SsW." : "Weil der Winkel zwischen den Seiten liegt, greift SsW gar nicht: Es ist sws.";
  return option === 1 ? "Die beiden Seiten sind gleich lang und der Winkel ist spitz: Das Dreieck ist eindeutig, SsW ist erfüllt." : "Der Winkel liegt einer Seite gegenüber und ist kein eingeschlossener Winkel.";
}

/**
 * figure() mit knappem Rahmen um Kreisbögen: figure() rechnet für einen Bogen den ganzen Kreis ein (großer leerer Rand);
 * hier zählen nur die Punkte des Bogens selbst. Das erste Element muss eine Strecke sein (daran wird die Verschiebung abgelesen).
 */
/** Hilfskreis um O (Radius r) nur als Bogen beim Scheitel links von O (180°) – der volle Kreis machte das Bild riesig */
function arcNearVertex(O: Pt, r: number): FigureItem {
  const half = Math.min(40, Math.round((Math.asin(Math.min(1, 2.5 / r)) * 180) / Math.PI));
  return { k: "arc", center: O, r, from: 180 - half, to: 180 + half, dashed: true, color: "aux" };
}

function figureArcTight(items: FigureItem[], margin: number): Content {
  const arcPts = items.flatMap((it): Pt[] => it.k !== "arc" ? [] : Array.from({ length: 25 }, (_, t) => {
    const d = ((it.from + ((it.to - it.from) * t) / 24) * Math.PI) / 180;
    return [it.center[0] + it.r * Math.cos(d), it.center[1] - it.r * Math.sin(d)];
  }));
  const rest = items.filter((it) => it.k !== "arc");
  const node = figure(rest, { margin, extra: arcPts }) as Extract<Content, { t: "figure" }>;
  const first = rest[0], moved = node.items[0];
  if (first?.k !== "segment" || moved?.k !== "segment") return figure(items, { margin });
  const dx = moved.from[0] - first.from[0], dy = moved.from[1] - first.from[1];
  let k = 0;
  return { ...node, items: items.map((it) => (it.k === "arc" ? { ...it, center: [it.center[0] + dx, it.center[1] + dy] as Pt } : node.items[k++])) };
}

// SsW-Zeichnungen: A links, B rechts, freier Schenkel in A unter α, Kreis(bogen) um B mit Radius a

/** Schenkellänge (cm), damit alle Schnittpunkte und etwas Rand sichtbar sind */
function sswRay(c: number, al: number, a: number): number {
  const hits = sswHits(c, al, a);
  const foot = Math.max(0, c * Math.cos((al * Math.PI) / 180));
  return Math.max(...hits, foot, 2) + 1.8;
}

function sswFigure(c: number, al: number, a: number, o: { labels?: boolean; C?: Pt | null; noArc?: boolean; /** Winkelangabe innen am Bogen (stumpfer Winkel: dort ist Platz) */ inside?: boolean } = {}): FigureItem[] {
  const A: Pt = [0, 0], B: Pt = [c * KPC, 0];
  // Lösungsbild mit C: der freie Schenkel endet kurz hinter C (sonst läuft er weit über C hinaus)
  const rayLen = o.C && o.inside ? Math.hypot(o.C[0] - A[0], o.C[1] - A[1]) + 1.4 : sswRay(c, al, a) * KPC;
  const far = polar(A, rayLen, al);
  const label = o.labels ? `α = ${al}°` : "α";
  // inside (Lösungsbild mit C): nur „α“ dicht am Bogen und „c = …“ unter AB – die Seite BC liefe sonst durch die Angaben
  const items: FigureItem[] = o.inside
    ? [seg(A, B), ...(o.labels ? [txt([B[0] / 2, 1], `c = ${cm(c)}`)] : []), seg(A, far), arcMark(A, B, far, "α", { r: 1.3 })]
    : [seg(A, B, o.labels ? { label: `c = ${cm(c)}` } : {}), seg(A, far), ...wmark(A, B, far, label, al)];
  if (!o.noArc) {
    // Bogen um B über alle Richtungen von B zum Schenkel, ± 10° (im Lösungsbild mit C nur um C herum, damit der Name C frei steht)
    const dirs: number[] = [];
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const P = o.C && o.inside ? o.C : polar(A, rayLen * t, al);
      dirs.push(((Math.atan2(-(P[1] - B[1]), P[0] - B[0]) * 180) / Math.PI + 360) % 360);
    }
    const pad = o.C && o.inside ? 3 : 10;
    items.push({ k: "arc", center: B, r: Math.round(a * KPC * 1000) / 1000, from: Math.round(Math.min(...dirs) - pad), to: Math.round(Math.max(...dirs) + pad), color: "accent" });
  }
  items.push(pt(A, "A"), pt(B, "B"));
  if (o.C && o.inside) {
    // Name C in die größte Lücke zwischen CA, CB und dem weiterlaufenden Schenkel – frei von Bogen und Linien
    const Cp = o.C, dirs = [A, B, far].map((Q) => Math.atan2(Q[1] - Cp[1], Q[0] - Cp[0])).sort((x, y) => x - y);
    let best = 0, mid = 0;
    dirs.forEach((d, i) => { const e = i === dirs.length - 1 ? dirs[0] + 2 * Math.PI : dirs[i + 1]; if (e - d > best) { best = e - d; mid = (d + e) / 2; } });
    items.push(pt(Cp), txt([Cp[0] + 0.9 * Math.cos(mid), Cp[1] + 0.9 * Math.sin(mid)], "C"), seg(B, Cp));
  } else if (o.C) items.push(pt(o.C, "C"), seg(B, o.C));
  return items;
}

/** Schnittpunkte des Kreises um B (Radius a) mit dem Strahl ab A unter α (Abstände t von A in cm) */
function sswHits(c: number, al: number, a: number): number[] {
  const r = (al * Math.PI) / 180;
  const p = c * Math.cos(r), h = c * Math.sin(r);
  if (a < h - 1e-9) return [];
  const q = Math.sqrt(Math.max(0, a * a - h * h));
  return [p - q, p + q].filter((t, i, arr) => t > 1e-6 && (i === 0 || Math.abs(t - arr[0]) > 1e-6));
}

function sswBaukasten(level: Level, rng: Rng): Draft {
  for (;;) {
    const kind = level < 3 ? "one" : pick(rng, ["two", "two", "none", "touch"] as const);
    const al = level === 1 ? pick(rng, [90, 95, 100, 105, 110, 115, 120, 125, 130]) : kind === "touch" ? 30 : randInt(rng, 6, 14) * 5;
    const c = kind === "touch" ? randInt(rng, 5, 8) : randInt(rng, level === 1 ? 10 : 7, 13) / 2; // Stufe 1: c ≥ 5 cm, damit die Beschriftung neben dem Winkel Platz hat
    const h = c * Math.sin((al * Math.PI) / 180);
    let a: number;
    if (level < 3) a = randInt(rng, 2 * c + 2, 2 * c + 7) / 2;
    else if (kind === "touch") a = c / 2;
    else if (kind === "two") a = randInt(rng, Math.ceil((h + 0.4) * 2), Math.floor((c - 0.4) * 2)) / 2;
    else a = randInt(rng, 3, Math.floor((h - 0.5) * 2)) / 2;
    if (!(a > 1.4) || a > 8.5) continue;
    const hits = sswHits(c, al, a);
    const count = kind === "touch" ? 1 : hits.length;
    if (level === 3 && (kind === "two" ? count !== 2 : kind === "none" ? count !== 0 : false)) continue;
    const b = hits[0];
    if (level < 3 && (hits.length !== 1 || !niceMm(b) || b > 9 || b < 2)) continue;
    const A: Pt = [0, 0], B: Pt = [c * KPC, 0];
    const intro = [text(`Konstruiere das Dreieck ABC mit c = ${cm(c)}, α = ${al}° und a = ${cm(a)}. Die Strecke c ist schon gezeichnet.`)];
    const ray = sswRay(c, al, a) * KPC;
    const far = polar(A, ray, al);
    const drawStep = step(
      `Trage in A den Winkel α = ${al}° an. Der freie Schenkel soll nach oben zeigen.`,
      [figure([seg(A, B, { label: `c = ${cm(c)}` }), pt(A, "A"), pt(B, "B")], { tool: true, angle: { gap: "angle", at: A, from: B, answer: al, length: ray, label: "α" }, extra: [far], margin: 2.2 })],
      `Lege die Mitte auf A und die Grundlinie auf AB. Lies ${al}° an der Skala mit 0 ab.`,
      `Der freie Schenkel bildet mit AB einen Winkel von ${al}°.`,
    );
    const base: FigureItem[] = [seg(A, B, { label: `c = ${cm(c)}` }), seg(A, far), ...wmark(A, B, far, level === 1 ? "α" : `α = ${al}°`, al), pt(A, "A"), pt(B, "B")];
    const circle = [circleGap(B, a, "Kreis mit Radius a")];
    const circleHint = `a = BC liegt α gegenüber, also Kreis um B. Stich den Zirkel in B ein und stelle den Radius auf ${cm(a)}.`;
    if (level < 3) {
      const C = polar(A, b * KPC, al);
      const ans = round1(b);
      return {
        intro,
        steps: [
          drawStep,
          step(`Zeichne den Kreis mit dem Radius a = ${cm(a)}, auf dem C liegen muss. Setze C in den Schnittpunkt mit dem freien Schenkel.`,
            [figC(base, { tool: true, margin: 2.2 }, circle, [pointGap("C", C)])],
            circleHint,
            `a = BC geht von B aus. Der Kreis um B mit dem Radius ${cm(a)} schneidet den freien Schenkel in C.`),
          step("Das Dreieck ist fertig. Miss die Seite b.",
            [figure(sswFigure(c, al, a, { labels: true, C }), { tool: true, margin: 2.2 }), text("b = ", num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: Math.abs(a - ans) > 0.2 ? [mistake(a, "Das ist a. Gesucht ist b = AC.")] : [] }))],
            "Lege die 0 auf A und miss bis C.",
            `Gemessen: b ≈ ${cm(ans)}.`),
        ],
      };
    }
    return {
      intro,
      steps: [
        drawStep,
        step(`Zeichne den Kreis mit dem Radius a = ${cm(a)}, auf dem C liegen muss.`,
          [figC(base, { tool: true, margin: 2.2 }, circle, [])],
          circleHint,
          `a = BC geht von B aus: Kreis um B mit dem Radius ${cm(a)}.`),
        step("Wie viele Punkte C gibt es auf dem freien Schenkel?",
          [figure(sswFigure(c, al, a, { labels: true }), { tool: true, margin: 2.2 }), { t: "choice", options: ["keinen", "genau einen", "zwei"], answer: [count] }],
          "Wie viele Punkte C gibt es: 0, 1 oder 2? Prüfe, wo der Kreis den freien Schenkel trifft.",
          count === 0 ? `Der Kreis ist zu klein (a = ${cm(a)}): Er erreicht den Schenkel nicht. Es gibt kein Dreieck.`
            : count === 1 ? `Der Kreis berührt den Schenkel genau in einem Punkt: a = ${cm(a)} ist genau der Abstand von B zum Schenkel. Es gibt genau ein Dreieck, es hat bei C einen rechten Winkel.`
              : "Der Kreis schneidet den Schenkel zweimal: C₁ und C₂. Es gibt zwei verschiedene Dreiecke, weil α der kürzeren Seite gegenüberliegt."),
      ],
    };
  }
}

// kongruenz-ssw-loesungen -----------------------------------------------------------------

const COUNT_OPT = ["kein Dreieck", "genau ein Dreieck", "zwei verschiedene Dreiecke"];

function sswLoesungen(level: Level, rng: Rng): Draft {
  for (;;) {
    const kind3 = pick(rng, ["touch", "two", "none"] as const);
    const al = level === 1 ? randInt(rng, 19, 28) * 5 : level === 3 ? (kind3 === "touch" ? 30 : randInt(rng, 6, 12) * 5) : randInt(rng, 6, 12) * 5;
    const c = level === 3 ? (kind3 === "touch" ? randInt(rng, 4, 8) : randInt(rng, 8, 16) / 2) : randInt(rng, 7, 13) / 2;
    const h = c * Math.sin((al * Math.PI) / 180);
    let a: number;
    if (level === 1) a = c + pick(rng, [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
    else if (level === 2) a = pick(rng, ["2", "2", "0", "1"]) === "1" ? c + randInt(rng, 1, 4) / 2 : randInt(rng, 3, 2 * c - 1) / 2;
    else if (kind3 === "touch") a = c / 2;
    else if (kind3 === "two") a = randInt(rng, Math.ceil((h + 0.4) * 2), Math.floor((c - 0.4) * 2)) / 2;
    else a = randInt(rng, 3, Math.floor((h - 0.4) * 2)) / 2;
    if (!(a > 1.4) || (level === 3 && kind3 !== "touch" && (a >= c || Math.abs(a - h) < 0.4))) continue;
    if (level === 2 && a < c && Math.abs(a - h) < 0.4) continue;
    const hits = sswHits(c, al, a);
    const n = Math.abs(a - h) < 1e-9 ? 1 : hits.length;
    const ansIdx = n === 0 ? 0 : n === 1 ? 1 : 2;
    const data = `α = ${al}°, c = ${cm(c)}, a = ${cm(a)}`;
    if (level === 1) {
      // Aufgabe: Winkel α mit freiem Schenkel (feste Länge a + 1 cm, verrät nichts), ohne Kreis; Lösungsweg mit dem Kreis um B
      // Schenkel kurz und immer gleich lang (verrät nichts über a); Winkelname dicht innen am Bogen, der Wert steht in der Frage
      const A: Pt = [0, 0], B: Pt = [c * KPC, 0], far = polar(A, 3.2 * KPC, al);
      const angleFig = figure([seg(A, B, { label: `c = ${cm(c)}` }), seg(A, far), arcMark(A, B, far, undefined, { r: 1.6 }), txt(polar(A, 2.7, al / 2 - 12), "α"), pt(A, "A"), pt(B, "B")], { margin: 0.6 });
      const why = a > c ? `a liegt dem stumpfen Winkel gegenüber und ist länger als c: genau ein Dreieck.` : `Gegenüber dem stumpfen Winkel muss die längste Seite liegen. a = ${cm(a)} ist aber nicht länger als c = ${cm(c)}: kein Dreieck.`;
      return {
        steps: [{ ...step(
          `Wie viele Dreiecke ABC gibt es mit ${data}?`,
          [keyless(angleFig), { t: "choice", options: COUNT_OPT, answer: [ansIdx] }],
          `α = ${al}° ist stumpf. Welche Seite muss dann die längste sein?`,
          why,
        ), hintRetry: `α = ${al}° ist der größte Winkel. Die Seite gegenüber ist die längste, hier muss a länger als c sein.`, worked: [
          { title: "Kreis um B mit dem Radius a", text: why, show: [figureArcTight(sswFigure(c, al, a, { labels: true, inside: true, C: hits.length ? polar(A, hits[0] * KPC, al) : null }), 0.6)] },
        ] }],
      };
    }
    const fig = figure(sswFigure(c, al, a, { labels: true, noArc: level === 3 }), { tool: level === 3, margin: 2.2 });
    return {
      steps: [step(
        level === 3 ? `Wie viele Dreiecke ABC gibt es mit ${data}? Der Kreis um B ist nicht eingezeichnet.` : `Der Kreis um B hat den Radius a. Wie viele Dreiecke ABC gibt es mit ${data}?`,
        [fig, { t: "choice", options: COUNT_OPT, answer: [ansIdx] }],
        level === 3 ? `Miss den senkrechten Abstand von B zum freien Schenkel. Vergleiche ihn mit a = ${cm(a)} und c = ${cm(c)}.` : "Zähle höchstens 2 Schnittpunkte des Kreises mit dem freien Schenkel. Die Verlängerung hinter A zählt nicht.",
        n === 0 ? "Der Kreis erreicht den freien Schenkel nicht: kein Dreieck."
          : n === 1 ? (Math.abs(a - h) < 1e-9 ? `a ist genau so lang wie der Abstand von B zum Schenkel (${cm(h)}). Der Kreis berührt den Schenkel nur: genau ein (rechtwinkliges) Dreieck.` : "a ist länger als c, der Kreis trifft den freien Schenkel nur einmal: genau ein Dreieck.")
            : "Der Kreis schneidet den freien Schenkel zweimal (C₁ und C₂): zwei verschiedene Dreiecke.",
      )],
    };
  }
}

// kongruenz-ssw-mindestlaenge --------------------------------------------------------------

const REL = ["<", ">", "≥"];

function sswMindestlaenge(level: Level, rng: Rng): Draft {
  if (level <= 2 || rng() < 0.3) {
    const n = pick(rng, [ABC, DEF]);
    const v = randInt(rng, 0, 2);
    const w = level === 2 ? 90 : randInt(rng, 19, 30) * 5;
    const art = w === 90 ? "rechten" : "stumpfen";
    const adj = pick(rng, [(v + 1) % 3, (v + 2) % 3]);
    const L = randInt(rng, 6, 18) / 2;
    const o = 3 - v - adj; // n.s[adj] verbindet n.P[v] und n.P[o]
    const V: Pt = [0, 0];
    if (rng() < 0.5) {
      // Winkel in P[v] mit der bekannten Seite P[v]P[o] und dem freien Schenkel (wie Stufe 3), ohne Maß für die gesuchte Seite;
      // im Lösungsweg dazu der Kreis um P[o] mit dem Radius L: er geht genau durch den Scheitel (Grenzfall, kein Dreieck)
      // Schenkel nur so lang wie nötig (kein Strahl bis zum Rand), Winkelangabe innen am Bogen – der Hilfskreis im Lösungsweg
      // geht durch den Scheitel und lief sonst durch die Angabe außen
      // Winkelname dicht innen am Bogen, rechts der Winkelhalbierenden (der Wert steht in der Frage): dort läuft der Hilfskreis
      // durch den Scheitel nicht hindurch
      const O: Pt = [L * KPC, 0], far = polar(V, Math.min(Math.max(L * 0.4, 2.5), 3.5) * KPC, w);
      const nameAt = polar(V, 2.7, w / 2 - 12);
      const base: FigureItem[] = [seg(V, O, { label: `${n.s[adj]} = ${cm(L)}` }), seg(V, far), arcMark(V, O, far, undefined, { r: 1.6 }), txt(nameAt, n.w[v]), pt(V, n.P[v]), pt(O, n.P[o])];
      const expl = `Gegenüber dem ${art} Winkel liegt die längste Seite. Also ${n.s[v]} > ${cm(L)}. Bei ${n.s[v]} = ${cm(L)} trifft der Kreis den Schenkel nur im Scheitel ${n.P[v]} – das ist kein Dreieck.`;
      return {
        steps: [{ ...step(
          `Von einem Dreieck ${n.P.join("")} kennt man ${n.w[v]} = ${w}° und ${n.s[adj]} = ${cm(L)}. Wie lang muss ${n.s[v]} sein, damit es ein Dreieck gibt?`,
          [keyless(figure(base, { margin: 0.6 })), text(`${n.s[v]} `, sel(REL, 1), ` ${cm(L)}`)],
          `Der Winkel ${n.w[v]} = ${w}° ist ${w === 90 ? "ein rechter" : "ein stumpfer"}. Welche Seite liegt ihm gegenüber, und wie lang muss sie sein?`,
          expl,
        ), hintRetry: `Der Winkel ${n.w[v]} = ${w}° und ${n.s[adj]} = ${cm(L)} sind gegeben. ${n.s[v]} liegt dem Winkel gegenüber.`, worked: [{ title: `Kreis um ${n.P[o]} mit dem Radius ${cm(L)}`, text: expl, show: [figureArcTight([...base, arcNearVertex(O, L * KPC)], 0.6)] }] }],
      };
    }
    // Lösungsweg-Skizze: gleichschenkliges Dreieck mit dem Winkel in P[v]; die gegenüberliegende Seite ist sichtbar die längste
    const m = L / (2 * Math.sin((w * Math.PI) / 360)), Pa: Pt = [m * KPC, 0], Pb = polar(V, m * KPC, w);
    const P3: Pt[] = [V, V, V];
    P3[v] = V; P3[o] = Pa; P3[adj] = Pb;
    const lab = [null, null, null] as (string | null)[];
    lab[v] = `${n.s[v]} = ${cm(L)}`; lab[adj] = n.s[adj];
    const expl2 = `Gegenüber dem ${art} Winkel liegt die längste Seite, also ${n.s[v]}. ${n.s[adj]} muss kürzer sein: ${n.s[adj]} < ${cm(L)}.`;
    return {
      steps: [{ ...step(
        `Von einem Dreieck ${n.P.join("")} kennt man ${n.w[v]} = ${w}° und ${n.s[v]} = ${cm(L)}. Wie lang darf ${n.s[adj]} sein, damit es ein Dreieck gibt?`,
        [text(`${n.s[adj]} `, sel(REL, 0), ` ${cm(L)}`)],
        `Der Winkel ${n.w[v]} = ${w}° ist der größte. Welche Seite ist damit länger: ${n.s[v]} oder ${n.s[adj]}?`,
        expl2,
      ), hintRetry: `${n.w[v]} = ${w}° ist gegeben, dazu die gegenüberliegende Seite ${n.s[v]} = ${cm(L)}. Welche der beiden Seiten ${n.s[v]} und ${n.s[adj]} liegt am Winkel an?`, worked: [{ title: "Skizze", text: expl2, show: [figure(triItems(P3 as [Pt, Pt, Pt], { names: n, sideLabels: lab, mark: [v], angles: [{ i: v, label: `${n.w[v]} = ${w}°`, color: "accent" }] }), { margin: 1.8 })] }] }],
    };
  }
  for (;;) {
    const al = randInt(rng, 4, 13) * 5;
    const c = randInt(rng, 7, 16) / 2;
    const h = c * Math.sin((al * Math.PI) / 180);
    if (h < 2 || h > 7) continue;
    const A: Pt = [0, 0], B: Pt = [c * KPC, 0];
    const far = polar(A, c * KPC * 1.5, al);
    const ans = round1(h);
    return {
      steps: [step(
        `Gegeben sind c = ${cm(c)} und α = ${al}°. Miss, wie lang a mindestens sein muss, damit es ein Dreieck ABC gibt.`,
        [figure([seg(A, B, { label: `c = ${cm(c)}` }), seg(A, far, { extend: "ray" }), ...wmark(A, B, far, `α = ${al}°`, al), pt(A, "A"), pt(B, "B")], { tool: true, margin: 2.2 }),
          text("a ", sel(REL, 2), " ", num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: Math.abs(c - ans) > 0.2 ? [mistake(c, "Mit a = c gibt es schon ein Dreieck. Es geht aber noch kürzer: Wie weit ist B vom Schenkel entfernt?")] : [] }))],
        "Der Kreis um B muss den Schenkel mindestens berühren, also 1 Schnittpunkt haben. Miss den senkrechten Abstand von B.",
        `Der Abstand von B zum freien Schenkel ist etwa ${cm(ans)}. Ist a genau so lang, berührt der Kreis den Schenkel: ein rechtwinkliges Dreieck. Also a ≥ ${cm(ans)}.`,
      )],
    };
  }
}

// ===========================================================================
// 4.6 Anwendung der Kongruenzsätze
// ===========================================================================

/** zufälliges Dreieck mit „schönen“ Winkeln (Vielfache von 5°) und einer Seite in halben cm; alle Seiten ≥ 2,5 cm */
function niceTri(rng: Rng): Tri {
  for (;;) {
    const al = randInt(rng, 7, 22) * 5, be = randInt(rng, 7, 22) * 5;
    const t = triWSW(randInt(rng, 8, 16) / 2, al, be);
    if (!t || t.ga < 30 || Math.min(t.a, t.b, t.c) < 2.5 || Math.max(t.a, t.b, t.c) > 10) continue;
    if (new Set([al, be, Math.round(t.ga)]).size < 3) continue;
    return t;
  }
}
const r1 = (v: number) => Math.round(v * 10) / 10;

type SatzCase = "sss" | "sws" | "wsw" | "wsw2" | "SsW" | "ssw-kurz" | "www";

/** Stücke eines Dreiecks nach Fall; Winkel/Seiten gerundet (Seiten 0,1 cm) */
function casePieces(rng: Rng, t: Tri, kind: SatzCase): Piece[] {
  const v = randInt(rng, 0, 2);
  const others = shuffle(rng, [0, 1, 2].filter((i) => i !== v));
  const sides = triSides(t);
  switch (kind) {
    case "sss": return [S(0), S(1), S(2)];
    case "sws": return [S(others[0]), W(v), S(others[1])];
    case "wsw": return [W(others[0]), S(v), W(others[1])];
    case "wsw2": return [S(v), W(v), W(others[0])];
    case "www": return [W(0), W(1), W(2)];
    default: {
      // SsW: Winkel an v, gegenüberliegende Seite v und eine anliegende Seite
      const j = others[0];
      const longer = sides[v] > sides[j];
      if ((kind === "SsW") !== longer) {
        // Rollen so wählen, dass es passt: nimm die andere anliegende Seite, sonst anderen Scheitel
        for (const vv of [0, 1, 2]) for (const jj of [0, 1, 2]) {
          if (vv === jj) continue;
          if ((sides[vv] > sides[jj] + 0.3) === (kind === "SsW") && Math.abs(sides[vv] - sides[jj]) > 0.3) return [S(jj), W(vv), S(vv)];
        }
      }
      return [S(j), W(v), S(v)];
    }
  }
}

function sswRoundedOk(t: Tri, pieces: Piece[]): boolean {
  const w = pieces.find((p) => p.kind === "w")!;
  const opp = r1(triSides(t)[w.i]);
  const adj = pieces.find((p) => p.kind === "s" && p.i !== w.i);
  if (!adj) return false;
  const la = r1(triSides(t)[adj.i]);
  return opp < la - 0.2 && opp >= la * Math.sin((Math.round(triAngles(t)[w.i]) * Math.PI) / 180) + 0.3;
}

function pieceStr(n: Names, t: Tri, p: Piece): string {
  return p.kind === "s" ? `${n.s[p.i]} = ${cm(r1(triSides(t)[p.i]))}` : `${n.w[p.i]} = ${Math.round(triAngles(t)[p.i])}°`;
}

function caseSatz(kind: SatzCase): Satz {
  return kind === "wsw2" ? "wsw" : kind === "ssw-kurz" || kind === "www" ? "keiner" : (kind as Satz);
}

const SATZ_WHY: Record<SatzCase, string> = {
  sss: "drei Seiten: sss",
  sws: "zwei Seiten und der eingeschlossene Winkel: sws",
  wsw: "eine Seite und die beiden anliegenden Winkel: wsw",
  wsw2: "zwei Winkel und eine Seite – den dritten Winkel liefert die Winkelsumme, dann wsw",
  SsW: "zwei Seiten und der Winkel gegenüber der längeren Seite: SsW",
  "ssw-kurz": "der Winkel liegt der kürzeren Seite gegenüber: kein Kongruenzsatz",
  www: "drei Winkel legen die Größe nicht fest: kein Kongruenzsatz",
};

function satzWrongWhy(kind: SatzCase, wrong: Satz): string {
  if (kind === "ssw-kurz") return wrong === "SsW"
    ? "SsW verlangt den Winkel gegenüber der längeren Seite; hier liegt er der kürzeren gegenüber – es gibt zwei Dreiecke."
    : wrong === "sws" ? "Der Winkel liegt nicht zwischen den beiden Seiten." : wrong === "sss" ? "Es sind nicht drei Seiten gegeben." : "Es sind nicht zwei Winkel gegeben.";
  if (kind === "www") return wrong === "keiner"
    ? "Drei Winkel legen das Dreieck nicht fest (kein Kongruenzsatz)."
    : wrong === "sss" ? "Es ist keine Seite gegeben." : wrong === "sws" ? "Es ist kein eingeschlossener Winkel zwischen zwei Seiten gegeben." : wrong === "wsw" ? "Es ist keine Seite mit zwei anliegenden Winkeln gegeben." : "Es sind keine zwei Seiten mit einem Winkel gegeben.";
  if (kind === "sss") return wrong === "sss" ? "" : wrong === "keiner"
    ? "Drei Seiten erfüllen die Dreiecksungleichung und legen das Dreieck fest (sss)."
    : `${wrong} verlangt andere Stücke; hier sind drei Seiten gegeben.`;
  if (kind === "sws") return wrong === "SsW"
    ? "Der Winkel liegt zwischen den beiden Seiten, nicht gegenüber der längeren Seite – es ist sws."
    : wrong === "keiner" ? "Zwei Seiten und der eingeschlossene Winkel legen das Dreieck fest (sws)."
      : `${wrong} verlangt andere Stücke; hier sind zwei Seiten mit dem eingeschlossenen Winkel gegeben.`;
  if (kind === "SsW") return wrong === "sws"
    ? "Der Winkel liegt nicht zwischen den beiden Seiten – es ist SsW."
    : wrong === "keiner" ? "Der Winkel liegt der längeren Seite gegenüber und legt das Dreieck fest (SsW)."
      : `${wrong} verlangt andere Stücke; hier sind zwei Seiten und der Winkel gegenüber der längeren Seite gegeben.`;
  if (kind === "wsw2") return wrong === "keiner"
    ? "Zwei Winkel und eine Seite: Der dritte Winkel folgt aus der Winkelsumme, dann wsw."
    : `${wrong} verlangt andere Stücke; hier sind zwei Winkel und eine Seite gegeben, der dritte Winkel folgt aus der Winkelsumme.`;
  return wrong === "keiner" ? "Eine Seite und ihre beiden anliegenden Winkel legen das Dreieck fest (wsw)."
    : `${wrong} verlangt andere Stücke; hier sind eine Seite und ihre beiden anliegenden Winkel gegeben.`;
}

function satzWaehlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = pick(rng, ["sss", "sws", "wsw", "SsW"] as SatzCase[]);
    const t = niceTri(rng);
    const pieces = casePieces(rng, t, kind);
    const vals: Tri = { a: r1(t.a), b: r1(t.b), c: r1(t.c), al: Math.round(t.al), be: Math.round(t.be), ga: Math.round(t.ga) };
    const ns = pieces.filter((p) => p.kind === "s").length, nw = pieces.length - ns;
    return {
      steps: [retry(step(
        "Welcher Kongruenzsatz passt zu den farbig markierten Stücken?",
        [figure(planItems(rng, pieces, { values: vals, showValues: true }), { margin: 2 }), text("Skizze, nicht maßstäblich"), { t: "choice", options: SAETZE.slice(0, 4), answer: [SAETZE.indexOf(caseSatz(kind))] }],
        "Zähle die markierten Stücke: Wie viele Seiten, wie viele Winkel? Liegt der Winkel zwischen 2 Seiten?",
        `Markiert sind ${SATZ_WHY[kind]}.`,
      ), ns === 3 ? "Markiert sind 3 Seiten." : `Markiert sind ${ns} Seiten und ${nw} Winkel. Prüfe, wie die Stücke zueinander liegen.`)],
    };
  }
  const pool: SatzCase[] = level === 2 ? ["sss", "sws", "wsw", "SsW", "sss", "sws", "wsw", "SsW", "www", "ssw-kurz"] : ["wsw2", "wsw2", "ssw-kurz", "ssw-kurz", "SsW", "sws"];
  const kinds = sample(rng, pool, 3);
  const n = pick(rng, [ABC, DEF]);
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  let firstGiven = "";
  for (const kind of kinds) {
    let t = niceTri(rng);
    let pieces = shuffle(rng, casePieces(rng, t, kind));
    // SsW-Fälle: Mit den gerundeten Werten muss es das Dreieck auch geben (Seite gegenüber ≥ Abstand + 0,3 cm)
    while (kind === "ssw-kurz" && !sswRoundedOk(t, pieces)) { t = niceTri(rng); pieces = shuffle(rng, casePieces(rng, t, kind)); }
    const gap = sel(SAETZE, SAETZE.indexOf(caseSatz(kind)));
    gap.mistakes = SAETZE.map((_, q) => q).filter((q) => q !== gap.answer).map((q) => ({ option: q, message: "Dieser Satz passt hier nicht.", why: satzWrongWhy(kind, SAETZE[q]) }));
    const givenText = pieces.map((p) => pieceStr(n, t, p)).join(", ");
    if (!firstGiven) firstGiven = givenText;
    rows.push([[givenText], [gap]]);
    expl.push(SATZ_WHY[kind]);
  }
  return {
    steps: [step(
      "Welcher Kongruenzsatz passt? Wähle „keiner“, wenn das Dreieck so nicht eindeutig bestimmt ist.",
      [{ t: "table", head: [["gegeben"], ["Satz"]], rows }],
      level === 2 ? `Nimm Zeile 1: ${firstGiven}. Liegt ein Winkel zwischen 2 Seiten oder an einer Seite?`
        : `Nimm Zeile 1: ${firstGiven}. Prüfe die Lage der 3 Stücke: sws, wsw oder SsW?`,
      expl.map((e, i) => `${i + 1}. Zeile: ${e}`).join(" · ") + ".",
    )],
  };
}

// kongruenz-dreiecke-paaren -----------------------------------------------------------------

function describe(rng: Rng, t: Tri, n: Names, pieces: Piece[], units: boolean): { text: string; tri: Tri | null } {
  return describeVals(rng, pieces.map((p) => ({ p, v: p.kind === "s" ? r1(triSides(t)[p.i]) : Math.round(triAngles(t)[p.i]) })), n, units);
}

function describeVals(rng: Rng, given: { p: Piece; v: number }[], n: Names, units: boolean): { text: string; tri: Tri | null } {
  const vals = shuffle(rng, given);
  const tri = solvePieces(vals);
  const str = vals.map(({ p, v }) => {
    if (p.kind === "w") return `${n.w[p.i]} = ${v}°`;
    const chosen = units ? pick(rng, ["mm", "cm", "cm", "dm", "m"]) : "cm";
    const u = chosen === "m" && Math.abs(v - Math.round(v)) > 1e-9 ? "cm" : chosen;
    return `${n.s[p.i]} = ${u === "mm" ? `${fmt(Math.round(v * 10))} mm` : u === "dm" ? `${dn(v / 10)} dm` : u === "m" ? `${dn(v / 100)} m` : cm(v)}`;
  }).join(", ");
  return { text: str, tri };
}

/** Rollen tauschen: Rolle k des neuen Dreiecks bekommt die Werte der Rolle perm[k] */
const permTri = (t: Tri, perm: number[]): Tri => ({ a: triSides(t)[perm[0]], b: triSides(t)[perm[1]], c: triSides(t)[perm[2]], al: triAngles(t)[perm[0]], be: triAngles(t)[perm[1]], ga: triAngles(t)[perm[2]] });
const permPiece = (p: Piece, perm: number[]): Piece => ({ kind: p.kind, i: perm.indexOf(p.i) });

function dreieckePaaren(level: Level, rng: Rng): Draft {
  const kindsL: SatzCase[] = ["sss", "sws", "wsw", "SsW"];
  for (let attempt = 0; ; attempt++) {
    const raw = [niceTri(rng), niceTri(rng), niceTri(rng)];
    const base = level === 3 ? raw.map((t) => triSSS(t.a * 10, t.b * 10, t.c * 10)!) : raw;
    const left: { text: string; tri: Tri | null }[] = [];
    const right: { text: string; tri: Tri | null }[] = [];
    const leftInfo: { t: Tri; kind: SatzCase; pieces: Piece[] }[] = [];
    const rightPieces: Piece[][] = [];
    for (const t of base) {
      const kind = pick(rng, kindsL);
      const pieces = casePieces(rng, t, kind);
      leftInfo.push({ t, kind, pieces });
      left.push(describe(rng, t, ABC, pieces, false));
      // Partner: dieselben Stücke; Stufe 1 mit gleichen Bezeichnungen, ab Stufe 2 umbenannt
      const perm = level === 1 ? [0, 1, 2] : shuffle(rng, [0, 1, 2]);
      const tt = permTri(t, perm);
      let pp = pieces.map((p) => permPiece(p, perm));
      if (level === 3 && kind === "wsw" && rng() < 0.7) {
        // statt eines anliegenden Winkels den gegenüberliegenden angeben → erst Winkelsumme
        const side = pp.find((p) => p.kind === "s")!.i;
        const drop = pp.filter((p) => p.kind === "w")[randInt(rng, 0, 1)];
        pp = [...pp.filter((p) => p !== drop), W(side)];
      }
      right.push(describe(rng, tt, level === 1 ? ABC : DEF, pp, level === 3));
      rightPieces.push(pp);
    }
    // Ablenker: ein Dreieck wie links, aber ein Wert anders
    const src = randInt(rng, 0, 2);
    const kindD = pick(rng, ["sss", "sws", "wsw"] as SatzCase[]);
    const piecesD = casePieces(rng, base[src], kindD);
    const changed = { ...base[src] };
    const pd = pick(rng, piecesD);
    if (pd.kind === "s") (changed as unknown as Record<string, number>)[["a", "b", "c"][pd.i]] += pick(rng, [-0.5, 0.5]);
    else (changed as unknown as Record<string, number>)[["al", "be", "ga"][pd.i]] += pick(rng, [-10, 10]);
    const permD = level === 1 ? [0, 1, 2] : shuffle(rng, [0, 1, 2]);
    let distractor = describe(rng, permTri(changed, permD), level === 1 ? ABC : DEF, piecesD.map((p) => permPiece(p, permD)), level === 3);
    let distPieces = piecesD.map((p) => permPiece(p, permD));
    // meist: dieselben Zahlen wie links, aber in anderer Lage (Winkel nicht mehr eingeschlossen bzw. nicht mehr anliegend)
    const cand = leftInfo.filter((x) => x.kind === "sws" || x.kind === "wsw");
    if (cand.length && rng() < 0.7) {
      const li = pick(rng, cand);
      const val = (p: Piece) => (p.kind === "s" ? r1(triSides(li.t)[p.i]) : Math.round(triAngles(li.t)[p.i]));
      let moved: { p: Piece; v: number }[];
      if (li.kind === "sws") {
        const w = li.pieces.find((p) => p.kind === "w")!;
        const [x, y] = li.pieces.filter((p) => p.kind === "s");
        const [big, small] = val(x) > val(y) ? [x, y] : [y, x];
        moved = [{ p: big, v: val(big) }, { p: small, v: val(small) }, { p: W(big.i), v: val(w) }];
      } else {
        const sd = li.pieces.find((p) => p.kind === "s")!;
        const [wa, wb] = li.pieces.filter((p) => p.kind === "w");
        moved = [{ p: sd, v: val(sd) }, { p: W(sd.i), v: val(wa) }, { p: wa, v: val(wb) }];
      }
      distractor = describeVals(rng, moved.map((m) => ({ p: permPiece(m.p, permD), v: m.v })), level === 1 ? ABC : DEF, level === 3);
      distPieces = moved.map((m) => permPiece(m.p, permD));
    }
    const all = [...left, ...right, distractor];
    if (all.some((x) => !x.tri)) continue;
    const ok = left.every((l, i) => right.every((r, j) => triCongruent(l.tri!, r.tri!) === (i === j)) && !triCongruent(l.tri!, distractor.tri!));
    if (!ok) continue;
    const rightTexts = [...right.map((r) => r.text), distractor.text];
    if (new Set(rightTexts).size !== 4 || new Set(left.map((l) => l.text)).size !== 3) continue;
    const shown = shuffle(rng, rightTexts);
    // Bildkarten rechts: jedes Dreieck in seiner Form (verkleinert), gegebene Stücke markiert und benannt – ohne Maßzahlen im Bild
    const rn = level === 1 ? ABC : DEF;
    const rightCards = shown.map((txt) => {
      const i = rightTexts.indexOf(txt);
      const tri = i < 3 ? right[i].tri! : distractor.tri!, pcs = i < 3 ? rightPieces[i] : distPieces;
      // größer angelegt (11 × 7,5 Kästchen): Bögen und Winkelnamen sitzen dann dichter an ihrer Ecke und stoßen nicht aneinander
      return piecesFig(triPts(tri, 11, 7.5), rn, pcs.filter((q) => q.kind === "s").map((q) => q.i), pcs.filter((q) => q.kind === "w").map((q) => q.i), { margin: 1.6 });
    });
    const matchNode: Content = { t: "match", left: left.map((l) => l.text), right: shown, answer: right.map((r) => shown.indexOf(r.text)) };
    // Anzeige: „b = 4 cm“ bleibt beim Umbruch zusammen (nur nach dem Komma); Fingerabdruck wie bisher (keyLike)
    const glue = (t: string) => t.split(", ").map((part) => part.replace(/ /g, "\u00a0")).join(", ");
    const hintPair = level === 3 ? "Prüfe bei jedem Paar, welche 3 Stücke übereinstimmen. Rechne die Längen in cm um; fehlende Winkel ergeben sich aus 180°."
      : level === 2 ? "Prüfe bei jedem Paar, welche 3 Stücke übereinstimmen: sws, wsw oder ssw."
        : "Vergleiche die 3 Stücke jedes Paars. Liegen die Winkel genauso zwischen den Seiten?";
    // Lösungsweg: je Paar eine Zeile (statt eines Absatzes mit „·“, der mitten in den Angaben umbricht)
    const workedPairs = [
      { title: "Vorgehen", text: hintPair },
      ...left.map((l, i) => ({ title: `Paar ${i + 1}`, text: `${l.text} ↔ ${right[i].text}` })),
      { title: "übrig", text: distractor.text },
    ];
    return {
      steps: [{ ...step(
        level === 1 ? "Welches Dreieck rechts ist zu dem Dreieck links kongruent? Ein Dreieck rechts bleibt übrig."
          : "Ordne jedem Dreieck ABC das kongruente Dreieck DEF zu. Ein Dreieck bleibt übrig.",
        [keyLike({ ...matchNode, left: matchNode.left.map(glue), right: matchNode.right.map(glue), rightCards } as Content, matchNode)],
        level === 3 ? "Prüfe bei jedem Paar, welche 3 Stücke übereinstimmen. Rechne die Längen in cm um; fehlende Winkel ergeben sich aus 180°."
          : level === 2 ? "Prüfe bei jedem Paar, welche 3 Stücke übereinstimmen: sws, wsw oder ssw."
            : "Vergleiche die 3 Stücke jedes Paars. Liegen die Winkel genauso zwischen den Seiten?",
        left.map((l, i) => `${l.text} ↔ ${right[i].text}`).join(" · ") + ` · übrig: ${distractor.text}`,
      ), hintRetry: `Zeile 1 links: ${left[0].text}. Vergleiche rechts die Längen und Winkel mit diesen 3 Werten.`, worked: workedPairs }],
    };
  }
}

// kongruenz-figur-dreiecke --------------------------------------------------------------------

interface FigTri { items: FigureItem[]; intro: string; target: string; options: string[]; answer: number[]; correct: string; wrong: string[]; expl1: string; expl2: string }

function figTriangles(rng: Rng, level: Level): FigTri {
  if (level === 1) {
    const para = rng() < 0.4;
    const w = randInt(rng, 8, 12), h = randInt(rng, 4, 6), sh = para ? randInt(rng, 2, 4) : 0;
    const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w + sh, -h], D: Pt = [sh, -h];
    const diagAC = rng() < 0.5;
    const name = para ? "Parallelogramm" : "Rechteck";
    const items: FigureItem[] = [{ k: "polygon", points: [A, B, C, D] }, diagAC ? seg(A, C) : seg(B, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D")];
    if (diagAC) {
      const correct = rng() < 0.5 ? "sss: AB = CD, BC = DA und AC gehört zu beiden Dreiecken." : para ? "wsw: AC gehört zu beiden Dreiecken, ∢BAC = ∢DCA und ∢BCA = ∢DAC." : "sws: AB = CD, ∢ABC = ∢CDA = 90° und BC = DA.";
      return {
        items, intro: `ABCD ist ein ${name}. Die Diagonale AC zerlegt es in die Dreiecke ABC und CDA.`, target: "ABC", options: [], answer: [],
        correct, wrong: ["sws: AB = CD, BC = DA und AC gehört zu beiden Dreiecken.", "sss: AB = BC, CD = DA und AC gehört zu beiden Dreiecken.", "Nicht kongruent, weil die Dreiecke verschieden groß sind."],
        expl1: "", expl2: correct.startsWith("sss") ? `Im ${name} sind gegenüberliegende Seiten gleich lang (AB = CD, BC = DA). Mit der gemeinsamen Seite AC sind alle drei Seiten gleich: sss.`
          : correct.startsWith("wsw") ? "AB ∥ CD und BC ∥ DA: Die Winkel an der Diagonale AC sind Wechselwinkel und deshalb gleich groß. Mit der gemeinsamen Seite AC: wsw."
            : `Im ${name} sind gegenüberliegende Seiten gleich lang. Dazwischen liegen die rechten Winkel bei B und D: sws.`,
      };
    }
    const correct = rng() < 0.5 ? "sss: AB = CD, DA = BC und BD gehört zu beiden Dreiecken." : para ? "wsw: BD gehört zu beiden Dreiecken, ∢ABD = ∢CDB und ∢ADB = ∢CBD." : "sws: AB = CD, ∢DAB = ∢BCD = 90° und DA = BC.";
    return {
      items, intro: `ABCD ist ein ${name}. Die Diagonale BD zerlegt es in die Dreiecke ABD und CDB.`, target: "ABD", options: [], answer: [],
      correct, wrong: ["sws: AB = CD, DA = BC und BD gehört zu beiden Dreiecken.", "sss: AB = DA, CD = BC und BD gehört zu beiden Dreiecken.", "wsw: BD gehört zu beiden Dreiecken und AB = CD."],
      expl1: "", expl2: correct.startsWith("sss") ? `Im ${name} sind gegenüberliegende Seiten gleich lang (AB = CD, DA = BC). Mit der gemeinsamen Seite BD stimmen alle drei Seiten überein: sss.`
        : correct.startsWith("wsw") ? "AB ∥ CD und DA ∥ BC: Die Winkel an der Diagonale BD sind Wechselwinkel und deshalb gleich groß. Mit der gemeinsamen Seite BD: wsw."
          : `Im ${name} sind gegenüberliegende Seiten gleich lang. Dazwischen liegen die rechten Winkel bei A und C: sws.`,
    };
  }
  if (level === 2) {
    const para = rng() < 0.4;
    const w = randInt(rng, 9, 12), h = randInt(rng, 5, 7), sh = para ? randInt(rng, 2, 4) : 0;
    if (!para && w === h) return figTriangles(rng, level);
    const A: Pt = [0, 0], B: Pt = [w, 0], C: Pt = [w + sh, -h], D: Pt = [sh, -h];
    const M: Pt = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
    const name = para ? "Parallelogramm" : "Rechteck";
    const items: FigureItem[] = [{ k: "polygon", points: [A, B, C, D] }, seg(A, C), seg(B, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), pt(M, "M")];
    const target = pick(rng, ["ABM", "BCM"]);
    const partner = target === "ABM" ? "CDM" : "DAM";
    const options = ["ABM", "BCM", "CDM", "DAM"].filter((x) => x !== target);
    const correct = target === "ABM"
      ? `sws: AM = CM, BM = DM und ∢AMB = ∢CMD.`
      : `sws: BM = DM, CM = AM und ∢BMC = ∢DMA.`;
    const wrong = target === "ABM"
      ? ["sss: AM = CM, BM = DM und ∢AMB = ∢CMD.", `sws: AB = BC, AM = CM und ∢AMB = ∢CMD.`, "wsw: AM = CM und ∢AMB = ∢CMD."]
      : ["sss: BM = DM, CM = AM und ∢BMC = ∢DMA.", `sws: BC = AB, BM = DM und ∢BMC = ∢DMA.`, "wsw: BM = DM und ∢BMC = ∢DMA."];
    return {
      items, intro: `ABCD ist ein ${name}. Die Diagonalen schneiden sich in M.`, target, options, answer: [options.indexOf(partner)],
      correct, wrong, expl1: `${target} und ${partner} liegen sich gegenüber (Scheitelwinkel bei M).`,
      expl2: `Im ${name} halbieren sich die Diagonalen. Die Winkel bei M sind Scheitelwinkel: zwei Seiten und der eingeschlossene Winkel, also sws.`,
    };
  }
  if (rng() < 0.5) {
    // Drachenviereck mit beiden Diagonalen
    const e = randInt(rng, 3, 5), a1 = randInt(rng, 2, 4), a2 = randInt(rng, 6, 9);
    const A: Pt = [0, -a1 - a2], M: Pt = [0, -a2], B: Pt = [-e, -a2], D: Pt = [e, -a2], C: Pt = [0, 0];
    const items: FigureItem[] = [{ k: "polygon", points: [A, B, C, D] }, seg(A, C), seg(B, D), pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), pt(M, "M")];
    const target = pick(rng, ["ABM", "CBM"]);
    const partner = target === "ABM" ? "ADM" : "CDM";
    const P = target[0];
    const options = shuffle(rng, ["ADM", "CBM", "CDM", "ABM"].filter((x) => x !== target));
    return {
      items, intro: `ABCD ist ein Drachenviereck mit AB = AD und CB = CD. Die Diagonalen schneiden sich in M.`, target, options, answer: [options.indexOf(partner)],
      correct: `SsW: ${P}B = ${P}D, ${P}M gehört zu beiden Dreiecken und ∢${P}MB = ∢${P}MD = 90°.`,
      wrong: [`sws: ${P}B = ${P}D, ${P}M gehört zu beiden Dreiecken und ∢${P}MB = ∢${P}MD = 90°.`, `sss: ${P}B = ${P}D, ${P}M gehört zu beiden Dreiecken und BM = ${P}M.`, `wsw: ${P}M gehört zu beiden Dreiecken, ∢${P}MB = ∢${P}MD und ${P}B = ${P}D.`],
      expl1: `${target} und ${partner} liegen spiegelbildlich zur Diagonale AC.`,
      expl2: `Im Drachenviereck stehen die Diagonalen senkrecht aufeinander. ${P}B = ${P}D, ${P}M gemeinsam und der rechte Winkel liegt der längeren Seite ${P}B gegenüber: SsW. Bei sws müsste der Winkel zwischen den beiden Seiten liegen.`,
    };
  }
  // Quadrat mit innen liegendem Quadrat
  const s = randInt(rng, 7, 10), x = randInt(rng, 2, s - 2);
  if (2 * x === s) return figTriangles(rng, level);
  const A: Pt = [0, 0], B: Pt = [s, 0], C: Pt = [s, -s], D: Pt = [0, -s];
  const E: Pt = [x, 0], F: Pt = [s, -x], G: Pt = [s - x, -s], H: Pt = [0, -(s - x)];
  const items: FigureItem[] = [{ k: "polygon", points: [A, B, C, D] }, { k: "polygon", points: [E, F, G, H] },
    pt(A, "A"), pt(B, "B"), pt(C, "C"), pt(D, "D"), pt(E, "E"), pt(F, "F"), pt(G, "G"), pt(H, "H")];
  const options = shuffle(rng, ["BFE", "CGF", "DHG", "EFH"]);
  return {
    items, intro: `ABCD ist ein Quadrat. E, F, G und H liegen so auf den Seiten, dass AE = BF = CG = DH ist.`, target: "AEH", options,
    answer: ["BFE", "CGF", "DHG"].map((t) => options.indexOf(t)).sort((p, q) => p - q),
    correct: "sws: AE = BF, AH = BE und der rechte Winkel bei A bzw. B liegt dazwischen.",
    wrong: ["sws: AE = BE, AH = BF und der rechte Winkel bei A bzw. B liegt dazwischen.", "sss: AE = BF, AH = BE und EH = FE.", "wsw: AE = BF und ∢EAH = ∢FBE = 90°."],
    expl1: "Die vier Eckdreiecke AEH, BFE, CGF und DHG sind kongruent. EFH ist die Hälfte des inneren Quadrats.",
    expl2: "AE = BF = CG = DH. Die anderen Katheten sind Quadratseite minus diese Länge, also auch gleich. Dazwischen liegt jeweils ein rechter Winkel: sws. EH = FE ist erst das Ergebnis.",
  };
}

function figurDreiecke(level: Level, rng: Rng): Draft {
  const f = figTriangles(rng, level);
  const cards = shuffle(rng, [f.correct, ...f.wrong]);
  const reason = step(
    `Begründe, dass die Dreiecke${f.options.length ? "" : ` ${f.target} und ${f.target === "ABC" ? "CDA" : "CDB"}`} kongruent sind. Welche Begründung ist richtig?`,
    [...(f.options.length ? [] : [figure(f.items, { margin: 1.6 })]), { t: "choice", options: cards, answer: [cards.indexOf(f.correct)] }],
    "Vergleiche die Gleichungen auf jeder der 4 Karten mit der Figur. Passt der Satz zur Lage der Stücke?",
    f.expl2,
  );
  if (!f.options.length) return { intro: [text(f.intro)], steps: [reason] };
  const multiple = f.answer.length > 1;
  return {
    intro: [text(f.intro), figure(f.items, { margin: 1.6 })],
    steps: [
      step(multiple ? `Welche Dreiecke sind zum Dreieck ${f.target} kongruent? Wähle alle passenden.` : `Welches Dreieck ist zum Dreieck ${f.target} kongruent?`,
        [{ t: "choice", options: f.options, answer: f.answer, ...(multiple ? { multiple: true } : {}) }],
        "Vergleiche 2 Dreiecke: Kannst du eins durch Drehen oder Spiegeln genau auf das andere legen?",
        f.expl1),
      reason,
    ],
  };
}

// kongruenz-koordinaten --------------------------------------------------------------------

function koordinaten(level: Level, rng: Rng): Draft {
  const N = 10;
  for (;;) {
    // Ausgangsdreieck ABC
    let T: Poly;
    if (level === 1) { const p = randInt(rng, 2, 4), q = randInt(rng, 1, 3); if (p === q) continue; T = pick(rng, [[[0, 0], [p, 0], [0, q]], [[0, 0], [p, 0], [p, q]]] as Poly[]); }
    else T = randomPoly(rng, 3, 3, 3, 2);
    const moves = level === 1 ? [1, 2, 3] : level === 2 ? [4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
    const img = (f: number) => normalize(T.map(ORTHO[f]));
    const A0 = shiftPoly(normalize(T), randInt(rng, 0, 2), randInt(rng, 6, N - polyH(T)));
    // richtige und abgewandelte Dreiecke in zufälligen Hälften, damit die Lage nichts verrät
    const [yGood, yBad] = rng() < 0.5 ? [[5, N - 3], [0, 3]] : [[0, 3], [5, N - 3]];
    let pts: Pt[];
    let names: string[];
    let cands: number[][];
    if (level === 3) {
      // Stufe 3: 7 zusätzliche Punkte D–J – zwei kongruente Dreiecke und ein Ablenkerpunkt
      const good1 = shiftPoly(img(pick(rng, moves)), randInt(rng, 4, N - 3), randInt(rng, yGood[0], yGood[1]));
      const good2 = shiftPoly(img(pick(rng, moves)), randInt(rng, 4, N - 3), randInt(rng, yGood[0], yGood[1]));
      const badPt: Pt = [randInt(rng, 0, N), randInt(rng, yBad[0], yBad[1])];
      pts = [...good1, ...good2, badPt];
      names = ["D", "E", "F", "G", "H", "I", "K"];
      cands = [[0, 1, 2], [3, 4, 5], [0, 1, 6], [0, 2, 6], [1, 2, 6], [3, 4, 6]];
    } else {
      const good1 = shiftPoly(img(pick(rng, moves)), randInt(rng, 4, N - 3), randInt(rng, yGood[0], yGood[1]));
      const bad = shiftPoly(nudge(rng, img(pick(rng, moves))), randInt(rng, 4, N - 4), randInt(rng, yBad[0], yBad[1]));
      pts = [...good1, ...bad];
      const good2 = rng() < 0.25 ? shiftPoly(img(pick(rng, moves)), randInt(rng, 0, 3), randInt(rng, 0, 3)) : null;
      if (good2) pts.push(...good2);
      names = ["D", "E", "F", "G", "H", "I", "K", "L", "M"].slice(0, pts.length);
      cands = [[0, 1, 2], [3, 4, 5], [0, 1, 5], [3, 4, 2], [1, 2, 3]];
      if (good2) cands.push([6, 7, 8], [6, 7, 0]);
    }
    const all = [...A0, ...pts];
    if (all.some(([x, y]) => x < 0 || y < 0 || x > N || y > N)) continue;
    if (new Set(all.map((p) => p.join(","))).size !== all.length) continue;
    // Namen zufällig verteilen
    const order = shuffle(rng, pts.map((_, i) => i));
    const nameOf = (i: number) => names[order.indexOf(i)];
    const tripleName = (idx: number[]) => idx.map(nameOf).sort().join("");
    const opts = cands.filter((idx) => area(idx.map((i) => pts[i])) > 0).map((idx) => ({ name: tripleName(idx), ok: congruent(A0, idx.map((i) => pts[i])) }));
    if (new Set(opts.map((o) => o.name)).size !== opts.length) continue;
    if (opts.filter((o) => o.ok).length < 1) continue;
    if (level === 3 && opts.filter((o) => o.ok).length !== 2) continue;
    if (opts.length < 4) continue;
    const shown = shuffle(rng, opts).slice(0, level === 3 ? 6 : pts.length > 6 ? 5 : 4);
    if (!shown.some((o) => o.ok)) continue;
    const letters = shown.map((o) => o.name);
    const firstSide = walk(A0[0], A0[1], true);
    return {
      steps: [retry(step(
        "Welche Dreiecke aus den Punkten sind zum Dreieck ABC kongruent? Wähle alle passenden.",
        [{ t: "coord", xMax: N, yMax: N, polygons: [{ points: A0 }], points: [{ at: A0[0], label: "A" }, { at: A0[1], label: "B" }, { at: A0[2], label: "C" }, ...pts.map((p, i) => ({ at: p, label: nameOf(i) }))] },
          { t: "choice", options: letters, answer: shown.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0), multiple: true }],
        level === 1 ? "ABC hat 2 Seiten entlang der Kästchenlinien. Suche Figuren mit gleich langen Wegen im Karo."
          : "Vergleiche die 3 Seitenlängen und die Winkel mit ABC; die Lage darf gedreht oder gespiegelt sein.",
        `Kongruent zu ABC: ${shown.filter((o) => o.ok).map((o) => o.name).join(", ")}. Die anderen Dreiecke haben mindestens eine andere Seitenlänge.`,
      ), `Von A nach B gehst du ${firstSide}. Vergleiche rechts diesen Weg.`)],
    };
  }
}

// kongruenz-aussagen -----------------------------------------------------------------------

/** Zweiter Tipp für die Aussagen-Tabellen: knüpft an Zeile 1 an und nennt zwei passende Beispiel-Figuren. */
function aussagenRetry(rowText: string): string {
  if (/Diagonalen/.test(rowText)) return "Zeile 1: Nimm zwei Rechtecke mit gleich langen Diagonalen, aber verschiedener Breite. Sind sie kongruent?";
  if (/Raute/.test(rowText)) return "Zeile 1: Nimm zwei Rauten mit gleicher Seitenlänge, aber verschiedenen Winkeln. Sind sie kongruent?";
  if (/Sechseck/.test(rowText)) return "Zeile 1: Nimm zwei regelmäßige Sechsecke mit gleicher Seitenlänge. Passen sie aufeinander?";
  if (/Kreis/.test(rowText)) return /Radius/.test(rowText)
    ? "Zeile 1: Nimm zwei Kreise mit demselben Radius. Passen sie aufeinander?"
    : "Zeile 1: Nimm zwei Kreise mit verschiedenen Radien. Sind sie kongruent?";
  if (/Quadrat/.test(rowText)) return /Seiten/.test(rowText)
    ? "Zeile 1: Nimm zwei Quadrate mit gleich langen Seiten. Passen sie aufeinander?"
    : "Zeile 1: Nimm zwei Quadrate mit der genannten Angabe. Folgt daraus dieselbe Seitenlänge?";
  if (/Rechteck/.test(rowText)) {
    if (/Umfang/.test(rowText)) return "Zeile 1: Nimm zwei Rechtecke mit gleichem Umfang, aber verschiedener Breite. Sind sie kongruent?";
    if (/Flächeninhalt/.test(rowText)) return "Zeile 1: Nimm zwei Rechtecke mit gleichem Flächeninhalt, aber verschiedener Breite. Sind sie kongruent?";
  }
  if (/gleichseitig/.test(rowText)) {
    if (/Umfang/.test(rowText)) return "Zeile 1: Nimm zwei gleichseitige Dreiecke mit dem genannten Umfang. Wie lang ist eine Seite?";
    if (/Seitenlänge/.test(rowText)) return "Zeile 1: Nimm zwei gleichseitige Dreiecke mit derselben Seitenlänge. Passen sie aufeinander?";
    return "Zeile 1: Nimm zwei gleichseitige Dreiecke mit verschiedener Seitenlänge. Sind sie kongruent?";
  }
  if (/gleichschenklig/.test(rowText)) return "Zeile 1: Nimm zwei gleichschenklige Dreiecke mit verschieden langen Schenkeln. Sind sie kongruent?";
  if (/Umfang/.test(rowText)) return "Zeile 1: Nimm zwei Dreiecke mit gleichem Umfang, aber verschieden langen Seiten. Sind sie kongruent?";
  if (/Flächeninhalt/.test(rowText)) return "Zeile 1: Nimm zwei Dreiecke mit gleichem Flächeninhalt, aber verschiedener Form. Sind sie kongruent?";
  if (/Spiegelbild/.test(rowText)) return "Zeile 1: Nimm ein Dreieck und sein Spiegelbild. Sind alle Seiten und Winkel gleich?";
  if (/drei Winkeln/.test(rowText)) return "Zeile 1: Nimm ein kleines und ein großes Dreieck mit denselben 3 Winkeln. Sind sie gleich groß?";
  if (/zwei Seiten/.test(rowText)) return /Winkel/.test(rowText)
    ? "Zeile 1: Nimm zwei Dreiecke mit den genannten Stücken. Kannst du sie verschieden zeichnen?"
    : "Zeile 1: Nimm zwei Dreiecke mit denselben 2 Seiten, aber verschiedener dritter Seite. Sind sie kongruent?";
  return "Zeile 1: Nimm zwei Dreiecke mit den genannten Stücken. Können sie verschieden sein?";
}

function aussagen(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const OK = [
      { text: "Zwei Dreiecke sind kongruent, wenn sie in allen drei Seiten übereinstimmen.", why: "Drei Seiten legen Form und Größe eindeutig fest (sss)." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in zwei Seiten und dem von diesen Seiten eingeschlossenen Winkel übereinstimmen.", why: "Zwei Seiten und der eingeschlossene Winkel legen das Dreieck eindeutig fest (sws)." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in einer Seite und den beiden an ihr anliegenden Winkeln übereinstimmen.", why: "Eine Seite und ihre beiden anliegenden Winkel legen das Dreieck eindeutig fest (wsw)." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in zwei Seiten und dem Winkel übereinstimmen, der der längeren Seite gegenüberliegt.", why: "Der Winkel gegenüber der längeren Seite legt das Dreieck eindeutig fest (SsW)." },
      { text: "Kongruente Dreiecke haben die gleiche Form und die gleiche Größe.", why: "Kongruent heißt deckungsgleich: Alle Seiten und Winkel stimmen überein." },
      { text: "Kongruente Dreiecke stimmen in allen Seiten und allen Winkeln überein.", why: "Das ist die Definition der Kongruenz." },
    ];
    const NO = [
      { text: "Zwei Dreiecke sind kongruent, wenn zwei Seiten gleich lang sind und der Winkel gegenüber der kürzeren der beiden Seiten gleich groß ist.", why: "Liegt der Winkel der kürzeren Seite gegenüber, gibt es zwei verschiedene Dreiecke; SsW greift dann nicht." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in zwei Seiten und irgendeinem Winkel übereinstimmen.", why: "Ohne die Lage des Winkels gibt es mehrere Dreiecke; nur der eingeschlossene Winkel oder der Winkel gegenüber der längeren Seite reicht." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in zwei Seiten und dem Winkel gegenüber der kürzeren Seite übereinstimmen.", why: "Dann gibt es zwei Dreiecke; SsW verlangt den Winkel gegenüber der längeren Seite." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in zwei Seiten übereinstimmen.", why: "Ohne den Winkel ist die Form nicht festgelegt: Es gibt viele Dreiecke mit denselben zwei Seiten." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in allen drei Winkeln übereinstimmen.", why: "Drei Winkel legen nur die Form fest; die Größe bleibt offen." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie den gleichen Umfang haben.", why: "Gleicher Umfang heißt nicht gleiche Seiten: 4 cm, 5 cm, 6 cm und 3 cm, 5 cm, 7 cm ergeben beide 15 cm." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie in einer Seite und einem anliegenden Winkel übereinstimmen.", why: "Eine Seite und ein anliegender Winkel legen das Dreieck noch nicht fest." },
      { text: "Zwei Dreiecke sind kongruent, wenn sie den gleichen Flächeninhalt haben.", why: "Gleicher Flächeninhalt heißt nicht gleiche Form: Ein 2 cm × 6 cm großes und ein 3 cm × 4 cm großes Rechteck sind verschieden." },
    ];
    const nTrue = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, OK, nTrue).map((t) => ({ ...t, ok: true })), ...sample(rng, NO, 4 - nTrue).map((t) => ({ ...t, ok: false }))]);
    return {
      steps: [retry(step(
        "Ist die Formulierung richtig? Entscheide für jede Zeile.",
        [truthTableWhy(rows)],
        "Prüfe jede Formulierung: Welche 3 Stücke nennt der Satz, und wie liegen sie?",
        rows.map((r) => `${r.ok ? "Richtig" : "Falsch"}: ${r.text} – ${r.why}`).join("; "),
      ), aussagenRetry(rows[0].text))],
    };
  }
  const L = randInt(rng, 3, 9);
  const pool = level === 1 ? [
    { text: "Zwei Dreiecke, die in allen drei Seiten übereinstimmen, sind kongruent.", ok: true, why: "Drei gleiche Seiten legen das Dreieck eindeutig fest (sss)." },
    { text: "Zwei Dreiecke, die in zwei Seiten übereinstimmen, sind kongruent.", ok: false, why: "Mit nur zwei Seiten gibt es viele verschiedene Dreiecke; der Winkel fehlt." },
    { text: "Kongruente Dreiecke stimmen in allen Seiten und Winkeln überein.", ok: true, why: "Kongruente Dreiecke passen genau aufeinander; alle Stücke stimmen überein." },
    { text: "Dreiecke mit gleichem Umfang sind kongruent.", ok: false, why: "Gleicher Umfang reicht nicht: Die Gesamtlänge kann anders auf die drei Seiten verteilt sein." },
    { text: "Dreiecke mit gleichem Flächeninhalt sind kongruent.", ok: false, why: "Gleicher Flächeninhalt reicht nicht: Form und Seitenlängen können verschieden sein." },
    { text: "Zwei gleichschenklige Dreiecke sind immer kongruent.", ok: false, why: "Gleichschenklig sagt nur, dass zwei Seiten gleich lang sind; die Längen können sich unterscheiden." },
    { text: `Zwei Dreiecke mit den Seiten 3 cm, 4 cm und ${Math.min(L, 6)} cm sind kongruent.`, ok: true, why: "Drei gleiche Seitenlängen legen das Dreieck eindeutig fest (sss)." },
    { text: "Zwei Dreiecke mit den Seiten 3 cm und 4 cm sind kongruent.", ok: false, why: "Mit nur zwei Seiten gibt es viele verschiedene Dreiecke; die dritte Seite fehlt." },
    { text: "Ein Dreieck und sein Spiegelbild sind kongruent.", ok: true, why: "Beim Spiegeln bleiben alle Seiten und Winkel gleich." },
    { text: "Zwei Dreiecke, die in allen drei Winkeln übereinstimmen, sind kongruent.", ok: false, why: "Drei Winkel legen nur die Form fest; die Größe kann verschieden sein." },
    { text: `Zwei gleichseitige Dreiecke mit der Seitenlänge ${L} cm sind kongruent.`, ok: true, why: "Alle drei Seiten sind L cm lang: sss." },
  ] : [
    { text: "Zwei Quadrate mit gleich langen Seiten sind kongruent.", ok: true, why: "Bei Quadraten legt die Seitenlänge alle vier Seiten und alle Winkel fest." },
    { text: `Zwei Quadrate mit dem Umfang ${4 * L} cm sind kongruent.`, ok: true, why: "Aus dem Umfang folgt die Seitenlänge; beide Quadrate passen aufeinander." },
    { text: `Zwei Rechtecke mit dem Umfang ${4 * L} cm sind kongruent.`, ok: false, why: "Rechtecke mit gleichem Umfang können verschieden breit und hoch sein, z. B. 4 cm × 2 cm und 5 cm × 1 cm." },
    { text: `Zwei Rechtecke mit dem Flächeninhalt ${L * 4} cm² sind kongruent.`, ok: false, why: "Gleicher Flächeninhalt reicht nicht: 2 cm × 6 cm und 3 cm × 4 cm sind verschieden." },
    { text: `Zwei Kreise mit dem Radius ${L} cm sind kongruent.`, ok: true, why: "Gleicher Radius bedeutet gleiche Größe und gleiche Form." },
    { text: "Zwei gleichseitige Dreiecke sind immer kongruent.", ok: false, why: "Gleichseitige Dreiecke können verschieden groß sein." },
    { text: `Zwei gleichseitige Dreiecke mit dem Umfang ${3 * L} cm sind kongruent.`, ok: true, why: "Aus dem Umfang folgt die Seitenlänge (Umfang : 3); dann gilt sss." },
    { text: `Zwei Rauten mit der Seitenlänge ${L} cm sind kongruent.`, ok: false, why: "Eine Raute mit gleicher Seitenlänge kann verschiedene Winkel haben." },
    { text: `Zwei regelmäßige Sechsecke mit der Seitenlänge ${L} cm sind kongruent.`, ok: true, why: "Ein regelmäßiges Sechseck ist durch die Seitenlänge vollständig festgelegt." },
    { text: "Zwei Kreise sind immer kongruent.", ok: false, why: "Kreise können verschieden große Radien haben." },
    { text: `Zwei Quadrate mit dem Flächeninhalt ${L * L} cm² sind kongruent.`, ok: true, why: "Aus dem Flächeninhalt folgt die Seitenlänge; beide Quadrate sind gleich." },
    { text: `Zwei Rechtecke mit ${L} cm langen Diagonalen sind kongruent.`, ok: false, why: "Gleich lange Diagonalen legen ein Rechteck nicht fest." },
  ];
  const trues = pool.filter((p) => p.ok), falses = pool.filter((p) => !p.ok);
  const nTrue = randInt(rng, 1, 3);
  const rows = shuffle(rng, [...sample(rng, trues, nTrue), ...sample(rng, falses, 4 - nTrue)]);
  return {
    steps: [retry(step(
      "Stimmt die Aussage? Entscheide für jede Zeile.",
      [truthTableWhy(rows)],
      level === 1 ? "Prüfe eine Aussage an einem selbst gewählten Beispiel. Passt es nicht, ist sie falsch." : "Prüfe, ob die Angabe Form und Größe festlegt. 1 Gegenbeispiel genügt.",
      rows.map((r) => `${r.ok ? "Stimmt" : "Stimmt nicht"}: ${r.text} – ${r.why}`).join("; "),
    ), aussagenRetry(rows[0].text))],
  };
}

// kongruenz-entfernung-zeichnen ------------------------------------------------------------

const DIST_CTX = [
  { ctx: "fluss", what: "die Breite des Flusses", label: "Breite des Flusses", obj: "ein Baum direkt am anderen Ufer", place: "am Flussufer", along: "am Ufer entlang", scales: [5, 10], breite: true },
  { ctx: "kanal", what: "die Breite des Kanals", label: "Breite des Kanals", obj: "ein Poller am anderen Ufer", place: "am Kanalufer", along: "am Ufer entlang", scales: [5, 10], breite: true },
  { ctx: "burggraben", what: "die Breite des Burggrabens", label: "Breite des Burggrabens", obj: "der Mauerfuß am anderen Grabenrand", place: "am Burggraben", along: "am Graben entlang", scales: [5], breite: true },
  { ctx: "schlucht", what: "die Breite der Schlucht", label: "Breite der Schlucht", obj: "ein Felsen an der anderen Kante", place: "am Rand der Schlucht", along: "am Rand entlang", scales: [10, 20], breite: true },
  { ctx: "hafen", what: "die Breite des Hafenbeckens", label: "Breite des Hafenbeckens", obj: "ein Poller auf der anderen Kaimauer", place: "auf der Kaimauer", along: "an der Kaimauer entlang", scales: [10, 20], breite: true },
  { ctx: "teich", what: "die Entfernung zur Insel im Teich", label: "Entfernung zur Insel", obj: "die Insel", place: "am Teichufer", along: "am Ufer entlang", scales: [5, 10], breite: false },
  { ctx: "baggersee", what: "die Entfernung zur Boje im Baggersee", label: "Entfernung zur Boje", obj: "die Boje", place: "am Strand des Baggersees", along: "am Strand entlang", scales: [5, 10, 20], breite: false },
  { ctx: "moor", what: "die Entfernung zu einer Birke im Moor", label: "Entfernung zur Birke", obj: "die Birke", place: "am Rand des Moores", along: "am Rand entlang", scales: [5, 10], breite: false },
];
const PAIR_CTX = [
  { ctx: "baggersee", pair: "zwei Bojen im Baggersee", from: "vom Strand aus", x: "Boje X", y: "Boje Y" },
  { ctx: "windrad", pair: "zwei Windräder auf einem Acker", from: "von einem Feldweg aus", x: "Windrad X", y: "Windrad Y" },
  { ctx: "hochsitz", pair: "zwei Hochsitze am Waldrand", from: "von einer Wiese aus", x: "Hochsitz X", y: "Hochsitz Y" },
  { ctx: "insel", pair: "zwei Bäume auf einer Insel im Teich", from: "vom Ufer aus", x: "Baum X", y: "Baum Y" },
  { ctx: "hafen", pair: "zwei Segelboote vor dem Hafen", from: "von der Kaimauer aus", x: "Boot X", y: "Boot Y" },
  { ctx: "heide", pair: "zwei Wacholderbüsche in der Heide", from: "von einem Wanderweg aus", x: "Busch X", y: "Busch Y" },
];

function entfernung(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, level === 3 ? DIST_CTX.filter((c) => c.breite) : DIST_CTX);
  const who = pick(rng, KIDS);
  const scale = level === 2 ? pick(rng, [5, 10, 10, 20]) : pick(rng, ctx.scales); // m je cm
  for (;;) {
    if (level === 1) {
      // rechter Winkel bei A, Standlinie BA (B links), Peilwinkel β in B
      const base = randInt(rng, 8, 14) / 2, be = pick(rng, [35, 40, 50, 55, 60, 65]);
      const B: Pt = [0, 0], A: Pt = [base * KPC, 0];
      const hCm = base * Math.tan((be * Math.PI) / 180);
      if (hCm > 7.5 || hCm < 2.5 || !niceMm(hCm)) continue;
      const C: Pt = [A[0], -hCm * KPC];
      const ansCm = round1(hCm), ansM = Math.round(ansCm * scale * 10) / 10;
      return {
        intro: [text(`${who} will ${ctx.what} bestimmen. ${who} steht ${ctx.place} in A genau gegenüber dem Ziel C (${ctx.obj}), geht ${fmt(base * scale)} m ${ctx.along} bis B und peilt dort C unter ${be}° an. Maßstab: 1 cm ≙ ${scale} m.`)],
        steps: [
          retry(step(`Trage in B den Winkel ${be}° an.`,
            [figure([seg(B, A, { label: `${fmt(base * scale)} m` }), seg(A, [A[0], -(hCm * KPC + 2.5)]), rightMark(A, B, [A[0], -2]), pt(B, "B"), pt(A, "A")], { tool: true, angle: { gap: "angle", at: B, from: A, answer: be, length: dist(B, C) + 1.5 }, extra: [C], margin: 1.6 })],
            `Lege die Mitte auf B, die Grundlinie auf BA. Lies ${be}° an der Skala mit 0 ab.`, `Der Schenkel in B bildet mit BA einen Winkel von ${be}°. Er schneidet die Senkrechte in A im Punkt C.`), `Die 0 liegt an B. Lies von B in Richtung A bis zum ${be}°-Strich.`),
          step("Miss in der Zeichnung die Strecke AC.",
            [figure([{ k: "polygon", points: [B, A, C] }, rightMark(A, B, C), arcMark(B, A, C, `${be}°`), pt(B, "B"), pt(A, "A"), pt(C, "C")], { tool: true, margin: 1.6 }), text("AC = ", num(ansCm, { decimal: true, unit: "cm", tolerance: TOL_CM }))],
            "Lege die 0 auf A und miss bis C.", `Gemessen: AC ≈ ${cm(ansCm)}.`),
          step("Rechne mit dem Maßstab in die Wirklichkeit um.",
            [text(`${ctx.label} ≈ `, num(ansM, { decimal: true, unit: "m", tolerance: scale * 0.1, mistakes: [mistake(ansCm, "Das ist die Länge in der Zeichnung. Multipliziere mit dem Maßstab.")] }))],
            `Die Zeichnung ist ${scale} m je cm. Rechne die gemessene Länge damit um.`, `${cm(ansCm)} · (${scale} m/cm) ≈ ${fmt(ansM)} m.`),
        ],
        context: "messen: " + ctx.ctx,
      };
    }
    if (level === 2) {
      // Standpunkt P, zwei Ziele X und Y: PX, PY und Winkel dazwischen (sws)
      const d1 = randInt(rng, 6, 14) / 2, d2 = randInt(rng, 6, 14) / 2, w = randInt(rng, 8, 24) * 5;
      if (d1 === d2) continue;
      const P: Pt = [0, 0], X: Pt = [d1 * KPC, 0];
      const Y = polar(P, d2 * KPC, w);
      const xy = dist(X, Y) / KPC;
      if (!niceMm(xy) || xy > 9) continue;
      const ansCm = round1(xy), ansM = Math.round(ansCm * scale * 10) / 10;
      const pc = pick(rng, PAIR_CTX);
      return {
        intro: [text(`${who} will wissen, wie weit ${pc.pair} voneinander entfernt sind. ${who} peilt sie ${pc.from} vom Standpunkt P an: ${fmt(d1 * scale)} m bis ${pc.x} und ${fmt(d2 * scale)} m bis ${pc.y}. Zwischen den beiden Blickrichtungen liegt ein Winkel von ${w}°. Maßstab: 1 cm ≙ ${scale} m.`)],
        steps: [
          retry(step(`Trage in P den Winkel ${w}° an. Y liegt auf dem freien Schenkel.`,
            [figure([seg(P, X, { label: `${fmt(d1 * scale)} m` }), pt(P, "P"), pt(X, "X")], { tool: true, angle: { gap: "angle", at: P, from: X, answer: w, length: d2 * KPC }, extra: [Y, [0, -d2 * KPC]], margin: 1.6 })],
            `Lege die Mitte auf P, die Grundlinie auf PX. Lies ${w}° an der Skala mit 0 ab.`, `Der freie Schenkel bildet mit PX einen Winkel von ${w}°. Y liegt ${fmt(d2 * scale)} m, also ${cm(d2)} von P entfernt.`), `Auf welchem Schenkel liegt Y? Und wie weit muss Y von P entfernt sein?`),
          step("Miss in der Zeichnung die Strecke XY.",
            [figure([seg(P, X), seg(P, Y), seg(X, Y), arcMark(P, X, Y, `${w}°`), pt(P, "P"), pt(X, "X"), pt(Y, "Y")], { tool: true, margin: 1.6 }), text("XY = ", num(ansCm, { decimal: true, unit: "cm", tolerance: TOL_CM }))],
            "Lege die 0 auf X und miss bis Y.", `Gemessen: XY ≈ ${cm(ansCm)}.`),
          step("Rechne mit dem Maßstab in die Wirklichkeit um.",
            [text(`Entfernung XY ≈ `, num(ansM, { decimal: true, unit: "m", tolerance: scale * 0.1, mistakes: [mistake(ansCm, "Das ist die Länge in der Zeichnung. Multipliziere mit dem Maßstab.")] }))],
            `Multipliziere die gemessene Länge mit ${scale} m je cm.`, `${cm(ansCm)} · (${scale} m/cm) ≈ ${fmt(ansM)} m.`),
        ],
        context: "messen: " + pc.ctx,
      };
    }
    // Stufe 3: Standlinie AB, Peilwinkel α und β, Abstand von C zur Standlinie
    const base = randInt(rng, 10, 16) / 2, al = randInt(rng, 8, 15) * 5, be = randInt(rng, 8, 15) * 5;
    if (al + be > 150 || al === be) continue;
    const [A, B, C] = triOnBase(base, al, be);
    const hCm = -C[1] / KPC;
    if (!niceMm(hCm) || hCm > 7 || hCm < 2.5) continue;
    const F: Pt = [C[0], 0];
    const ansCm = round1(hCm), ansM = Math.round(ansCm * scale * 10) / 10;
    return {
      intro: [text(`${who} will ${ctx.what} bestimmen. ${who} steckt ${ctx.place} eine Standlinie AB von ${fmt(base * scale)} m ab und peilt das Ziel C (${ctx.obj}) von A unter ${al}° und von B unter ${be}° an. Maßstab: 1 cm ≙ ${scale} m.`)],
      steps: [
        retry(step(`Trage in A den Winkel ${al}° an.`,
          [figure([seg(A, B, { label: `${fmt(base * scale)} m` }), pt(A, "A"), pt(B, "B")], { tool: true, angle: { gap: "angle", at: A, from: B, answer: al, length: dist(A, C) + 1.5 }, extra: [C], margin: 1.6 })],
          `Lege die Mitte auf A, die Grundlinie auf AB. Lies ${al}° an der Skala mit 0 ab.`, `Der Schenkel in A bildet mit AB einen Winkel von ${al}°.`), `Die 0 liegt an A. Lies von A in Richtung B bis zum ${al}°-Strich.`),
        step(`Auch der Winkel in B ist angetragen. Miss den Abstand von C zur Standlinie AB.`,
          [figure([{ k: "polygon", points: [A, B, C] }, arcMark(A, B, C, `${al}°`), arcMark(B, C, A, `${be}°`), seg(C, F, { dashed: true }), pt(A, "A"), pt(B, "B"), pt(C, "C")], { tool: true, margin: 1.6 }),
            text("Abstand = ", num(ansCm, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: [dist(A, C) / KPC, dist(B, C) / KPC].filter((x) => Math.abs(x - hCm) > 0.3).map((x) => mistake(round1(x), "Das ist eine Peillinie. Gesucht ist der senkrechte Abstand von C zu AB.")) }))],
          "Miss von C im 90°-Winkel auf AB: Das ist der kürzeste Abstand.", `Gemessen: Abstand ≈ ${cm(ansCm)}.`),
        step("Rechne mit dem Maßstab in die Wirklichkeit um.",
          [text(`${ctx.label} ≈ `, num(ansM, { decimal: true, unit: "m", tolerance: scale * 0.1, mistakes: [mistake(ansCm, "Das ist die Länge in der Zeichnung. Multipliziere mit dem Maßstab.")] }))],
          `Multipliziere die gemessene Länge mit ${scale} m je cm.`, `${cm(ansCm)} · (${scale} m/cm) ≈ ${fmt(ansM)} m.`),
      ],
      context: "messen: " + ctx.ctx,
    };
  }
}

// ===========================================================================
// 4.7 Eindeutige Konstruierbarkeit
// ===========================================================================

const EIND_OPT = ["nicht konstruierbar", "eindeutig konstruierbar", "nicht eindeutig"];
type EindCase = "sss-ok" | "sss-no" | "www-180" | "www-no" | "sws" | "wsw-ok" | "wsw-no" | "zwei" | "ssw-ok" | "ssw-no" | "ssw-zwei";

function lenText(v: number, units: boolean, rng: Rng): string {
  if (!units) return cm(v);
  const u = pick(rng, ["mm", "cm", "dm"]);
  return u === "mm" ? `${fmt(Math.round(v * 10))} mm` : u === "dm" ? `${dn(v / 10)} dm` : cm(v);
}

function eindCase(rng: Rng, kind: EindCase, n: Names, units: boolean): { text: string; ans: number; why: string } {
  const L = () => randInt(rng, 6, 18) / 2;
  const ang = (lo = 4, hi = 26) => randInt(rng, lo, hi) * 5;
  const [i, j, k] = shuffle(rng, [0, 1, 2]);
  switch (kind) {
    case "sss-ok": case "sss-no": {
      for (;;) {
        const a = L(), b = L();
        const c = kind === "sss-ok" ? randInt(rng, Math.floor(Math.abs(a - b) * 2) + 1, Math.ceil((a + b) * 2) - 1) / 2 : pick(rng, [a + b, a + b + pick(rng, [0.5, 1, 2])]);
        if (kind === "sss-ok" && !(c > Math.abs(a - b) && c < a + b)) continue;
        const v = [a, b, c];
        const sorted = [...v].sort((x, y) => x - y);
        return {
          text: [0, 1, 2].map((q) => `${n.s[q]} = ${lenText(v[q], units, rng)}`).join(", "),
          ans: kind === "sss-ok" ? 1 : 0,
          why: kind === "sss-ok" ? `${dn(sorted[0])} + ${dn(sorted[1])} > ${dn(sorted[2])}: eindeutig (sss)` : `${dn(sorted[0])} + ${dn(sorted[1])} ist nicht größer als ${dn(sorted[2])}: nicht konstruierbar`,
        };
      }
    }
    case "www-180": case "www-no": {
      const a = ang(6, 18), b = ang(6, 18);
      let c = 180 - a - b;
      if (c < 15) return eindCase(rng, kind, n, units);
      if (kind === "www-no") c += pick(rng, [-10, -5, 5, 10]);
      return { text: `${n.w[0]} = ${a}°, ${n.w[1]} = ${b}°, ${n.w[2]} = ${c}°`, ans: kind === "www-180" ? 2 : 0, why: kind === "www-180" ? "Summe 180°, aber keine Seite: unendlich viele verschieden große Dreiecke" : `Winkelsumme ${a + b + c}° statt 180°: nicht konstruierbar` };
    }
    case "sws": return { text: `${n.s[j]} = ${lenText(L(), units, rng)}, ${n.w[i]} = ${ang(4, 30)}°, ${n.s[k]} = ${lenText(L(), units, rng)}`, ans: 1, why: "zwei Seiten mit eingeschlossenem Winkel: eindeutig (sws)" };
    case "wsw-ok": case "wsw-no": {
      let a = ang(6, 20), b = ang(6, 20);
      if (kind === "wsw-ok" && a + b >= 175) return eindCase(rng, kind, n, units);
      if (kind === "wsw-no" && a + b < 180) { a = 180 - b + pick(rng, [0, 5, 10, 20]); if (a >= 180) a = 175; }
      return { text: `${n.w[j]} = ${a}°, ${n.s[i]} = ${lenText(L(), units, rng)}, ${n.w[k]} = ${b}°`, ans: kind === "wsw-ok" ? 1 : 0, why: kind === "wsw-ok" ? `${a}° + ${b}° < 180°: eindeutig (wsw)` : `${a}° + ${b}° = ${a + b}°: Für den dritten Winkel bleibt nichts übrig, nicht konstruierbar` };
    }
    case "zwei": return { text: `${n.s[i]} = ${lenText(L(), units, rng)}, ${n.w[j]} = ${ang()}°`, ans: 2, why: "nur zwei Stücke: viele verschiedene Dreiecke" };
    case "ssw-zwei": {
      // spitzer Winkel gegenüber der kürzeren Seite, kürzere Seite länger als der Abstand → zwei Dreiecke
      for (;;) {
        const w = randInt(rng, 5, 12) * 5, long = randInt(rng, 10, 18) / 2;
        const h = long * Math.sin((w * Math.PI) / 180);
        const short = randInt(rng, Math.ceil((h + 0.4) * 2), Math.floor((long - 0.4) * 2)) / 2;
        if (!(short > h + 0.35 && short < long - 0.35)) continue;
        return {
          text: `${n.s[i]} = ${lenText(short, units, rng)}, ${n.s[j]} = ${lenText(long, units, rng)}, ${n.w[i]} = ${w}°`,
          ans: 2,
          why: `${n.w[i]} ist spitz und liegt der kürzeren Seite ${n.s[i]} gegenüber: Der Kreis schneidet den Schenkel zweimal, es gibt zwei Dreiecke – nicht eindeutig`,
        };
      }
    }
    case "ssw-ok": case "ssw-no": {
      let long = L(), short = L();
      while (Math.abs(long - short) < 0.5) short = L();
      if (long < short) [long, short] = [short, long];
      const w = kind === "ssw-ok" ? ang(4, 30) : ang(18, 30);
      const opp = kind === "ssw-ok" ? long : short, adj = kind === "ssw-ok" ? short : long;
      return {
        text: `${n.s[i]} = ${lenText(opp, units, rng)}, ${n.s[j]} = ${lenText(adj, units, rng)}, ${n.w[i]} = ${w}°`,
        ans: kind === "ssw-ok" ? 1 : 0,
        why: kind === "ssw-ok" ? `${n.w[i]} liegt der längeren Seite ${n.s[i]} gegenüber: eindeutig (SsW)` : `${n.w[i]} ist ${w === 90 ? "ein rechter" : "stumpf"}, liegt aber der kürzeren Seite gegenüber: nicht konstruierbar`,
      };
    }
  }
}

function konstrEindeutig(level: Level, rng: Rng): Draft {
  const pools: Record<number, EindCase[]> = {
    1: ["sss-ok", "sss-no", "www-180", "www-no"],
    2: ["sws", "wsw-ok", "wsw-no", "zwei", "sss-no"],
    3: ["ssw-ok", "ssw-no", "ssw-zwei", "ssw-zwei", "sss-no", "wsw-no", "sss-ok"],
  };
  for (;;) {
    const kinds = sample(rng, pools[level], 3);
    const n = pick(rng, [ABC, DEF]);
    const rows = kinds.map((kd) => eindCase(rng, kd, n, level === 3));
    if (new Set(rows.map((r) => r.ans)).size < 2) continue;
    const resultGaps = rows.map((r) => {
      const gap = sel(EIND_OPT, r.ans);
      gap.mistakes = EIND_OPT.map((_, q) => q).filter((q) => q !== r.ans).map((q) => ({ option: q, message: "Das passt für diese Zeile nicht.", why: r.why }));
      return gap;
    });
    return {
      steps: [step(
        "Lässt sich das Dreieck aus diesen Stücken konstruieren? Ist es eindeutig?",
        [{ t: "table", head: [["gegeben"], ["Ergebnis"]], rows: rows.map((r, i) => [[r.text], [resultGaps[i]]]) }],
        level === 1 ? "Bei 3 Seiten: Prüfe die Dreiecksungleichung. Bei 3 Winkeln: Ergibt die Summe 180°, und wie groß wird das Dreieck?"
          : level === 2 ? "Passt ein Kongruenzsatz? Bei 2 Winkeln: Bleibt für den dritten noch etwas übrig?"
            : "Rechne die Längen zuerst in cm um. Bei 2 Seiten und 1 Winkel: Liegt der Winkel der längeren Seite gegenüber?",
        rows.map((r, q) => `${q + 1}. ${r.why}`).join(" · ") + ".",
      )],
    };
  }
}

// konstr-drittes-stueck ------------------------------------------------------------------------

function drittesStueck(level: Level, rng: Rng): Draft {
  const n = pick(rng, [ABC, DEF]);
  if (level === 1) {
    const a = randInt(rng, 6, 16) / 2;
    let b = a;
    while (Math.abs(a - b) < 1.5) b = randInt(rng, 6, 16) / 2;
    const ok = randInt(rng, Math.floor(Math.abs(a - b) * 2) + 1, Math.ceil((a + b) * 2) - 1) / 2;
    const wrong = shuffle(rng, [a + b, a + b + pick(rng, [1, 2]), Math.abs(a - b), Math.max(0.5, Math.abs(a - b) - 0.5)]).slice(0, 2);
    const opts = shuffle(rng, [ok, ...wrong].map((v) => `${n.s[2]} = ${cm(v)}`));
    return {
      steps: [retry(step(
        `Gegeben sind ${n.s[0]} = ${cm(a)} und ${n.s[1]} = ${cm(b)}. Mit welcher dritten Seite ist das Dreieck eindeutig bestimmt?`,
        [{ t: "choice", options: opts, answer: [opts.indexOf(`${n.s[2]} = ${cm(ok)}`)] }],
        `Berechne die Summe und die Differenz der 2 Seiten ${n.s[0]} und ${n.s[1]}. Welche der dritten Seiten liegt echt zwischen diesen Grenzen?`,
        `${n.s[2]} muss zwischen ${cm(Math.abs(a - b))} und ${cm(a + b)} liegen (beide Grenzen ausgeschlossen): ${n.s[2]} = ${cm(ok)}. Dann ist das Dreieck nach sss eindeutig.`,
      ), `Rechne zuerst ${fmt(a)} cm + ${fmt(b)} cm = ${fmt(a + b)} cm. Welche zweite Grenze fehlt noch?`)],
    };
  }
  if (level === 2) {
    const v = randInt(rng, 0, 2);
    const other = pick(rng, [(v + 1) % 3, (v + 2) % 3]);
    const s = [0, 1, 2].find((q) => q !== v && q !== other)!; // Seite zwischen den Winkeln v und other
    const w = randInt(rng, 8, 26) * 5;
    const okW = randInt(rng, 3, Math.floor((175 - w) / 5)) * 5;
    const wrongs = [180 - w, 180 - w + pick(rng, [10, 20, 30])].filter((x) => x < 180);
    if (okW <= 0 || wrongs.length < 2) return drittesStueck(level, rng);
    const L = randInt(rng, 6, 16) / 2;
    const opts = shuffle(rng, [okW, ...wrongs].map((x) => `${n.w[other]} = ${x}°`));
    return {
      steps: [retry(step(
        `Gegeben sind ${n.s[s]} = ${cm(L)} und ${n.w[v]} = ${w}°. Mit welchem Winkel ist das Dreieck eindeutig bestimmt?`,
        [{ t: "choice", options: opts, answer: [opts.indexOf(`${n.w[other]} = ${okW}°`)] }],
        `Gegeben sind ${n.w[v]} = ${w}°. Wie viel bleibt von 180° für den zweiten Winkel an der Seite?`,
        `${w}° + ${okW}° = ${w + okW}° < 180°. Dann ist das Dreieck nach wsw eindeutig. Bei ${180 - w}° oder mehr bleibt für den dritten Winkel nichts übrig.`,
      ), `Rechne zuerst 180° − ${w}° = ${180 - w}°. Der zweite Winkel an derselben Seite muss kleiner als ${180 - w}° sein.`)],
    };
  }
  // Stufe 3: zwei Seiten gegeben, gemischte Vorschläge
  const i = randInt(rng, 0, 2), j = pick(rng, [(i + 1) % 3, (i + 2) % 3]);
  const k = 3 - i - j;
  let li = randInt(rng, 6, 16) / 2, lj = randInt(rng, 6, 16) / 2;
  while (Math.abs(li - lj) < 1) lj = randInt(rng, 6, 16) / 2;
  if (li < lj) [li, lj] = [lj, li]; // Seite i ist die längere
  const w = randInt(rng, 6, 16) * 5;
  const third = randInt(rng, Math.floor((li - lj) * 2) + 1, Math.ceil((li + lj) * 2) - 1) / 2;
  const good = pick(rng, [
    { t: `${n.w[i]} = ${w}°`, why: `${n.w[i]} liegt der längeren Seite ${n.s[i]} gegenüber: SsW` },
    { t: `${n.w[k]} = ${w}°`, why: `${n.w[k]} liegt zwischen ${n.s[i]} und ${n.s[j]}: sws` },
    { t: `${n.s[k]} = ${cm(third)}`, why: `${cm(third)} liegt zwischen ${cm(li - lj)} und ${cm(li + lj)}: sss` },
  ]);
  const bads = sample(rng, [
    { t: `${n.w[j]} = ${w}°`, why: `${n.w[j]} liegt der kürzeren Seite gegenüber` },
    { t: `${n.s[k]} = ${cm(li + lj)}`, why: `${n.s[k]} = ${n.s[i]} + ${n.s[j]} ergibt kein Dreieck` },
    { t: `${n.s[k]} = ${cm(li - lj)}`, why: `${n.s[k]} = ${n.s[i]} − ${n.s[j]} ergibt kein Dreieck` },
  ], 2);
  const opts = shuffle(rng, [good.t, ...bads.map((b) => b.t)]);
  return {
    steps: [retry(step(
      `Gegeben sind ${n.s[i]} = ${cm(li)} und ${n.s[j]} = ${cm(lj)}. Mit welchem dritten Stück ist das Dreieck eindeutig bestimmt?`,
      [{ t: "choice", options: opts, answer: [opts.indexOf(good.t)] }],
      "Prüfe die 3 Vorschläge mit einem Kongruenzsatz. Liegt der Winkel zwischen den Seiten oder gegenüber der längeren?",
      `${good.why}. Nicht: ${bads.map((b) => `${b.t} (${b.why})`).join(", ")}.`,
    ), `Sortiere die 2 Seiten: ${n.s[i]} = ${cm(li)} ist länger als ${n.s[j]} = ${cm(lj)}. Prüfe dann die Lage jedes Vorschlags.`)],
  };
}

// konstr-beschreibung ----------------------------------------------------------------------------

/** SsW-Konstruktion als Zirkel-Skizzen: Strecke P₀P₁ = c, Winkel α in P₀, Kreis um P₁ mit a (Schnittpunkte), Verbinden */
function sswDef(n: Names, c: number, al: number, a: number): CDef {
  const hits = sswHits(c, al, a);
  const ids = hits.map((_, i) => "T" + i);
  const names = hits.length === 1 ? [n.P[2]] : hits.map((_, i) => `${n.P[2]}${"₁₂"[i]}`);
  return { steps: [
    { text: `Strecke ${n.P[0]}${n.P[1]}`, add: [{ k: "pt", id: "P0", at: [0, 0], label: n.P[0] }, { k: "pt", id: "P1", at: [c, 0], label: n.P[1] }, { k: "seg", from: "P0", to: "P1", label: n.s[2] }] },
    { text: `Winkel ${n.w[0]}`, add: [{ k: "ray", id: "r", from: "P0", angle: al, len: Math.max(...hits) + 1.5 }, { k: "angle", at: "P0", from: "P1", to: al, label: n.w[0] }] },
    // Sortierkarten zeigen je nur ihren Schritt: der Kreis-Karte fehlen Schnittpunkte und Radius zum Schnittpunkt (sonst wäre
    // „Verbinden“ darin schon fast enthalten); der gestrichelte Radius zeigt neben den Schnittpunkt
    { text: `Kreis um ${n.P[1]}`, add: [{ k: "circle", id: "k", center: "P1", r: a, arc: sswArc(c, al, hits), label: `r = ${n.s[0]}`, labelAt: "ne" }] },
    { text: "Verbinden", add: [...ids.map((id, i): ConstrElem => ({ k: "pt", id, cut: ["k", "r"], pick: i, label: names[i] })), ...ids.map((id): ConstrElem => ({ k: "seg", from: id, to: "P1" }))] },
  ] };
}

/** Bogen um P₁ = (c, 0), der die Schnittpunkte mit dem Schenkel überdeckt; seine Mitte (dort endet der gestrichelte Radius)
 *  liegt neben einem einzelnen Schnittpunkt, nicht darauf */
function sswArc(c: number, al: number, hits: number[]): { from: number; to: number } {
  const deg = hits.map((h) => (Math.atan2(h * Math.sin((al * Math.PI) / 180), h * Math.cos((al * Math.PI) / 180) - c) * 180) / Math.PI);
  const lo = Math.min(...deg), hi = Math.max(...deg);
  return hits.length === 1 ? { from: lo - 10, to: lo + 60 } : { from: lo - 12, to: hi + 12 };
}

function beschreibung(level: Level, rng: Rng): Draft {
  const n = pick(rng, [ABC, ABC, DEF]);
  const P = [...n.P];
  const lenGap = (v: number, wrongs: number[] = [], msg = "") => num(v, { decimal: true, unit: "cm", mistakes: wrongs.filter((x) => Math.abs(x - v) > 1e-9).map((x) => mistake(x, msg)) });
  if (level === 1 || level === 2) {
    const kind: KonstrKind = level === 1 ? "sss" : pick(rng, ["sws", "wsw"]);
    const k = makeKonstr(rng, kind, n, false);
    const list = k.steps;
    const t = k.tri;
    const S3 = triSides(t), W3 = triAngles(t);
    const seg0 = list[0].match(/Strecke (\S+)/)![1];
    const startIdx = P.findIndex((p) => !seg0.includes(p));
    const u = P.indexOf(list[1].match(/um (\S) |in (\S) /)!.slice(1).find(Boolean)!);
    const v = 3 - startIdx - u;
    const lines: Inline[][] = [];
    let expl2: string;
    if (kind === "sss") {
      lines.push([`1. Zeichne die Strecke ${seg0} mit der Länge `, lenGap(S3[startIdx]), "."]);
      lines.push([`2. Zeichne um ${P[u]} einen Kreis mit dem Radius `, lenGap(S3[v], [S3[u]], `Um ${P[u]} gehört die Seite, die von ${P[u]} zum fehlenden Punkt geht.`),
        ` und um ${P[v]} einen Kreis mit dem Radius `, lenGap(S3[u], [S3[v]], `Um ${P[v]} gehört die Seite, die von ${P[v]} zum fehlenden Punkt geht.`), "."]);
      lines.push(["3. Bezeichne einen Schnittpunkt der beiden Kreise mit ", sel(P, startIdx), "."]);
      expl2 = `${seg0} = ${n.s[startIdx]} = ${cm(S3[startIdx])}; Kreis um ${P[u]} mit ${n.s[v]} = ${cm(S3[v])}, um ${P[v]} mit ${n.s[u]} = ${cm(S3[u])}; Schnittpunkt ${P[startIdx]}.`;
    } else if (kind === "sws") {
      lines.push([`1. Zeichne die Strecke ${seg0} mit der Länge `, lenGap(S3[startIdx]), "."]);
      lines.push([`2. Trage in ${P[u]} den Winkel `, num(Math.round(W3[u]), { unit: "°", mistakes: [mistake(Math.round(W3[v]), `Das ist der Winkel bei ${P[v]}.`), mistake(Math.round(W3[startIdx]), `Das ist der Winkel bei ${P[startIdx]}.`)] }), " an."]);
      lines.push([`3. Trage auf dem freien Schenkel von ${P[u]} aus `, lenGap(S3[v], [S3[startIdx]], "Diese Strecke ist schon gezeichnet."), " ab. Der Endpunkt ist ", sel(P, startIdx), "."]);
      expl2 = `${seg0} = ${cm(S3[startIdx])}; in ${P[u]} der Winkel ${n.w[u]} = ${Math.round(W3[u])}°; auf dem Schenkel ${n.s[v]} = ${cm(S3[v])} abtragen, Endpunkt ${P[startIdx]}.`;
    } else {
      lines.push([`1. Zeichne die Strecke ${seg0} mit der Länge `, lenGap(S3[startIdx]), "."]);
      lines.push([`2. Trage in ${P[u]} den Winkel `, num(Math.round(W3[u]), { unit: "°", mistakes: [mistake(Math.round(W3[v]), `Das ist der Winkel bei ${P[v]}.`)] }),
        ` und in ${P[v]} den Winkel `, num(Math.round(W3[v]), { unit: "°", mistakes: [mistake(Math.round(W3[u]), `Das ist der Winkel bei ${P[u]}.`)] }), " an."]);
      lines.push(["3. Der Schnittpunkt der freien Schenkel ist ", sel(P, startIdx), "."]);
      expl2 = `${seg0} = ${cm(S3[startIdx])}; in ${P[u]} ${Math.round(W3[u])}°, in ${P[v]} ${Math.round(W3[v])}°; Schnittpunkt ${P[startIdx]}.`;
    }
    return {
      intro: [text(`Gegeben: ${k.given}. Die Konstruktionsbeschreibung ist durcheinandergeraten.`)],
      steps: [
        retry(step("Bringe die Konstruktionsschritte in die richtige Reihenfolge.", [stepCards(sortSteps(rng, list, k.groups), list, konstrDef(k, n))],
          kind === "sss" ? `Welche der gegebenen Längen kannst du als Erstes als Strecke zeichnen? Was brauchen die nächsten Schritte von den Endpunkten dieser Strecke?` : `Welche der gegebenen Längen kannst du als Erstes als Strecke zeichnen, und an welchem Punkt setzt danach der Winkel an?`, list.map((x, q) => `${q + 1}. ${x}`).join(" ")), `Die Strecke ${seg0} kommt zuerst. Prüfe bei jeder weiteren Karte, ob sie an einem Endpunkt von ${seg0} ${kind === "sss" ? "einen Kreis" : "einen Winkel"} braucht.`),
        step("Setze jetzt die Maße und Punkte in die Konstruktionsbeschreibung ein.", lines.map((l) => text(...l)), kind === "sss"
          ? `Von ${seg0} gehen 2 Seiten aus. Welcher Radius gehört zu welchem Kreis um ${P[u]} und um ${P[v]}?`
          : `Von ${seg0} gehen 2 Stücke aus. Welches trägst du an welchem Endpunkt an?`, expl2),
        step("Warum zeichnet man zuerst die gegebene Strecke?",
          [single(rng, "Weil an ihren Endpunkten die Winkel angetragen oder die Kreise geschlagen werden.", ["Weil die Strecke immer die längste Seite ist.", "Weil man Strecken immer zuerst zeichnet.", "Weil sonst kein Platz auf dem Blatt bleibt."])],
          `Was brauchen die 2 Endpunkte von ${seg0}: Winkel oder Kreise?`,
          `An den Endpunkten von ${seg0} werden die Winkel angetragen bzw. die Kreise geschlagen; ohne die Strecke fehlt der Bezug.`),
      ],
    };
  }
  // Stufe 3: SsW, meist mit zwei Lösungen (Winkel gegenüber der kürzeren Seite), gelegentlich eindeutig (gegenüber der längeren)
  const unique = rng() < 0.3;
  for (;;) {
    const c = randInt(rng, 10, 16) / 2, al = randInt(rng, 6, 10) * 5;
    const h = c * Math.sin((al * Math.PI) / 180);
    const a = unique ? randInt(rng, Math.ceil((c + 0.5) * 2), Math.floor((c + 4) * 2)) / 2 : randInt(rng, Math.ceil((h + 0.4) * 2), Math.floor((c - 0.4) * 2)) / 2;
    if (unique ? !(a > c + 0.4) : !(a > h + 0.3 && a < c - 0.3)) continue;
    const list = [
      `Zeichne die Strecke ${P[0]}${P[1]} mit der Länge ${n.s[2]}.`,
      `Trage in ${P[0]} den Winkel ${n.w[0]} an.`,
      unique
        ? `Zeichne um ${P[1]} einen Kreis mit dem Radius ${n.s[0]} und bezeichne seinen Schnittpunkt mit dem freien Schenkel.`
        : `Zeichne um ${P[1]} einen Kreis mit dem Radius ${n.s[0]} und bezeichne seine Schnittpunkte mit dem freien Schenkel.`,
      unique
        ? `Verbinde den Schnittpunkt mit ${P[1]}.`
        : `Verbinde jeden Schnittpunkt mit ${P[1]}.`,
    ];
    return {
      intro: [text(`Gegeben: ${n.s[0]} = ${cm(a)}, ${n.s[2]} = ${cm(c)}, ${n.w[0]} = ${al}°. Die Konstruktionsbeschreibung ist durcheinandergeraten.`)],
      steps: [
        retry(step("Bringe die Konstruktionsschritte in die richtige Reihenfolge.", [stepCards(sortSteps(rng, list), list, sswDef(n, c, al, a))],
          `Mit welcher der gegebenen Längen fängst du an? Was brauchst du, bevor du den Kreis um ${P[1]} zeichnen kannst?`, list.map((x, q) => `${q + 1}. ${x}`).join(" ")),
          `Zuerst die Strecke ${P[0]}${P[1]}, dann der Winkel ${n.w[0]} in ${P[0]}. Der Kreis um ${P[1]} schneidet danach den freien Schenkel.`),
        step("Vervollständige die Aussagen über das Ergebnis.", [
          text(`Der Radius des Kreises um ${P[1]} ist `, lenGap(a, [c], `Das ist ${n.s[2]}. Der Kreis hat den Radius ${n.s[0]}.`), "."),
          text("Anzahl der Dreiecke: ", unique
            ? num(1, { mistakes: [mistake(2, `${n.w[0]} liegt der längeren Seite ${n.s[0]} gegenüber: Der Kreis schneidet den freien Schenkel nur einmal.`)] })
            : num(2, { mistakes: [mistake(1, `${n.w[0]} liegt der kürzeren Seite gegenüber: Der Kreis schneidet den freien Schenkel zweimal.`)] })),
          text("Die Konstruktion ist ", sel(["eindeutig", "nicht eindeutig"], unique ? 0 : 1), "."),
        ], `Vergleiche ${n.s[0]} = ${cm(a)} mit ${n.s[2]} = ${cm(c)}. Wie oft schneidet der Kreis um ${P[1]} den Schenkel?`,
        unique
          ? `${n.w[0]} liegt der längeren Seite ${n.s[0]} = ${cm(a)} gegenüber (${n.s[2]} = ${cm(c)}). Der Kreis um ${P[1]} schneidet den freien Schenkel in genau einem Punkt: Das Dreieck ist eindeutig.`
          : `Der Kreis um ${P[1]} mit ${n.s[0]} = ${cm(a)} schneidet den Schenkel in ${P[2]}₁ und ${P[2]}₂. Die beiden Dreiecke sind verschieden (nicht kongruent): Das Dreieck ist nicht eindeutig.`),
      ],
    };
  }
}

// konstr-ortslinie -----------------------------------------------------------------------------

function ortslinie(level: Level, rng: Rng): Draft {
  const [A, B, C] = pick(rng, [["A", "B", "C"], ["D", "E", "F"], ["P", "Q", "R"]]);
  const r = randInt(rng, 7, 14) / 2, w = randInt(rng, 6, 24) * 5, wAcute = randInt(rng, 6, 17) * 5;
  let h = randInt(rng, 4, 10) / 2;
  while (h > r - 0.5) h = randInt(rng, 4, 10) / 2;
  const O = {
    kreisA: `Kreis um ${A} mit dem Radius ${cm(r)}`,
    kreisB: `Kreis um ${B} mit dem Radius ${cm(r)}`,
    kreisC: `Kreis um ${A} mit dem Radius ${cm(h)}`,
    schenkel: `freier Schenkel des Winkels ${w}° in ${A}`,
    schenkelB: `freier Schenkel des Winkels ${w}° in ${B}`,
    parallele: `eine Parallele zu ${A}${B} im Abstand ${cm(h)}`,
    paraR: `eine Parallele zu ${A}${B} im Abstand ${cm(r)}`,
    schenkelAcute: `freier Schenkel des Winkels ${wAcute}° in ${A}`,
    schenkelBAcute: `freier Schenkel des Winkels ${wAcute}° in ${B}`,
    ms: `Mittelsenkrechte von ${A}${B}`,
    senk: `Senkrechte zu ${A}${B} durch ${A}`,
  };
  type T = { cond: string; ok: string[]; wrong: string[]; why: string };
  const cases: T[] = level === 1 ? [
    { cond: `${A}${C} = ${cm(r)}`, ok: [O.kreisA], wrong: [O.kreisB, O.paraR, O.ms], why: `Alle Punkte mit Abstand ${cm(r)} von ${A} liegen auf dem Kreis um ${A} mit diesem Radius.` },
    { cond: `${B}${C} = ${cm(r)}`, ok: [O.kreisB], wrong: [O.kreisA, O.paraR, O.ms], why: `Alle Punkte mit Abstand ${cm(r)} von ${B} liegen auf dem Kreis um ${B} mit diesem Radius.` },
  ] : level === 2 ? [
    { cond: `Der Winkel bei ${A} ist ${w}° groß.`, ok: [O.schenkel], wrong: [O.schenkelB, O.kreisA, O.parallele], why: `${C} liegt auf dem freien Schenkel des Winkels, den man in ${A} an ${A}${B} anträgt.` },
    { cond: `Die Höhe auf ${A}${B} ist ${cm(h)} lang.`, ok: [O.parallele], wrong: [O.kreisC, O.ms, O.schenkel], why: `Alle Punkte mit dem Abstand ${cm(h)} von ${A}${B} liegen auf einer der beiden Parallelen zu ${A}${B} in diesem Abstand.` },
  ] : [
    { cond: `${A}${C} = ${B}${C}`, ok: [O.ms], wrong: [O.senk, O.kreisA, O.parallele], why: `Punkte, die von ${A} und ${B} gleich weit entfernt sind, liegen auf der Mittelsenkrechten von ${A}${B}.` },
    { cond: `${A}${C} = ${cm(r)} und die Höhe auf ${A}${B} ist ${cm(h)} lang.`, ok: [O.kreisA, O.parallele], wrong: [O.kreisB, O.ms], why: `${C} liegt auf dem Kreis um ${A} (Radius ${cm(r)}) und auf der Parallelen im Abstand ${cm(h)}: in einem der Schnittpunkte.` },
    { cond: `${B}${C} = ${A}${C} und der Winkel bei ${A} ist ${wAcute}° groß.`, ok: [O.ms, O.schenkelAcute], wrong: [O.schenkelBAcute, O.kreisA], why: `${C} liegt auf der Mittelsenkrechten von ${A}${B} und auf dem freien Schenkel in ${A}.` },
  ];
  const cse = pick(rng, cases);
  const opts = shuffle(rng, [...cse.ok, ...cse.wrong]);
  const multiple = cse.ok.length > 1;
  const AB = randInt(rng, 5, 8);
  // Bildkarten: jede Ortslinie gleich gezeichnet über derselben Strecke AB (gleicher Bildausschnitt, damit keine auffällt)
  const ray = (from: "A" | "B", deg: number): ConstrElem[] => [
    { k: "ray", from, angle: from === "A" ? deg : 180 - deg }, { k: "angle", at: from, from: from === "A" ? "B" : "A", to: from === "A" ? deg : 180 - deg, label: `${deg}°` }];
  // Abstand von AB: beide Parallelen (oben und unten) gehören zur Ortslinie
  const par = (d: number): ConstrElem[] => [{ k: "pt", id: "H", at: [0, d], dot: false }, { k: "line", id: "p1", at: "H", parallelTo: "AB" },
    { k: "pt", id: "H2", at: [0, -d], dot: false }, { k: "line", id: "p2", at: "H2", parallelTo: "AB" }];
  const LOCUS: Record<string, ConstrElem[]> = {
    [O.kreisA]: [{ k: "circle", center: "A", r }], [O.kreisB]: [{ k: "circle", center: "B", r }], [O.kreisC]: [{ k: "circle", center: "A", r: h }],
    [O.schenkel]: ray("A", w), [O.schenkelB]: ray("B", w), [O.schenkelAcute]: ray("A", wAcute), [O.schenkelBAcute]: ray("B", wAcute),
    [O.parallele]: par(h), [O.paraR]: par(r),
    [O.ms]: [{ k: "pt", id: "M", mid: ["A", "B"], dot: false }, { k: "line", at: "M", perpTo: "AB" }],
    [O.senk]: [{ k: "line", at: "A", perpTo: "AB" }],
  };
  const given: ConstrElem[] = [{ k: "pt", id: "A", at: [0, 0], label: A }, { k: "pt", id: "B", at: [AB, 0], label: B }, { k: "seg", id: "AB", from: "A", to: "B" },
    { k: "pt", id: "F1", at: [-r - 0.3, -r - 0.3], dot: false }, { k: "pt", id: "F2", at: [AB + r + 0.3, r + 0.3], dot: false }];
  const choiceNode: Content = { t: "choice", options: opts, answer: cse.ok.map((o) => opts.indexOf(o)).sort((p, q) => p - q), ...(multiple ? { multiple: true } : {}) };
  // Namen unter den Bildkarten kürzer (am Handy höchstens drei Zeilen) und passend zum Bild (beide Parallelen); Fingerabdruck wie bisher
  const shortName = (o: string) => o.replace(/ mit dem Radius /, " mit r = ").replace(/^eine Parallele zu (\S+) im Abstand /, "Parallelen zu $1 im Abstand ");
  const cards: Content[] = opts.map((o) => ({ t: "constr", given, steps: [{ add: LOCUS[o], text: shortName(o) }], show: 0, prior: "none" }));
  // Lösungsweg bei zwei Bedingungen: beide Ortslinien zusammen, die Schnittpunkte sind die möglichen Lagen von C
  const sub = (k: number) => "₁₂₃₄"[k];
  const both: ConstrElem[] | null = cse.ok.includes(O.kreisA) && cse.ok.includes(O.parallele)
    ? [{ k: "circle", id: "k", center: "A", r }, ...par(h),
      ...(["p1", "p2"] as const).flatMap((p, i): ConstrElem[] => (["left", "right"] as const).map((side, j) => ({ k: "pt", id: `S${i}${j}`, cut: ["k", p], pick: side, label: C + sub(2 * i + j), labelAt: i === 0 ? "n" : "s" })))]
    : cse.ok.includes(O.ms) && cse.ok.includes(O.schenkelAcute)
      ? [{ k: "pt", id: "M", mid: ["A", "B"], dot: false }, { k: "line", id: "m", at: "M", perpTo: "AB" }, { k: "ray", id: "s", from: "A", angle: wAcute },
        { k: "pt", id: "S", cut: ["m", "s"], label: C, labelAt: "e" }]
      : null;
  const worked = both ? [{ title: "Vorgehen", text: "Welche Punkte haben genau diese Eigenschaft? Stelle dir vor, du probierst viele mögliche Punkte aus." }, { title: "Beide Ortslinien", text: cse.why, show: [{ t: "constr", given, steps: [{ add: both }], show: "end" } as Content] }] : undefined;
  return {
    steps: [{ ...step(
      `Die Strecke ${A}${B} ist gezeichnet. Für den Punkt ${C} gilt: ${cse.cond}${cse.cond.endsWith(".") ? "" : "."} Auf welcher Linie muss ${C} liegen?${multiple ? " Wähle beide." : ""}`,
      [keyLike(figure([seg([0, 0], [AB * KPC, 0]), pt([0, 0], A), pt([AB * KPC, 0], B)], { margin: 0.8 }), figure([seg([0, 0], [AB * KPC, 0]), pt([0, 0], A), pt([AB * KPC, 0], B)], { margin: 1.6, minH: 3 })), keyLike({ ...choiceNode, options: opts.map(shortName), cards } as Content, choiceNode),
        keyless(text("Bildkarten: Skizzen, nicht maßstäblich"))],
      `Welche Punkte erfüllen „${cse.cond}“? Probiere 3 Punkte und zeichne ihre Spur.`,
      cse.why,
    ), ...(worked ? { worked } : {}) }],
  };
}

// konstr-messen ------------------------------------------------------------------------------

const LADDER = [
  { ctx: "hauswand", text: "Eine Leiter lehnt an einer Hauswand.", len: [4, 6], scale: 50 },
  { ctx: "garage", text: "Eine Leiter lehnt an der Garagenwand.", len: [3, 4], scale: 50 },
  { ctx: "hochbett", text: "Die Leiter eines Hochbetts lehnt an der Bettkante.", len: [1.6, 2], scale: 20 },
  { ctx: "feuerwehr", text: "Eine Feuerwehrleiter wird an eine Hauswand gestellt.", len: [8, 12], scale: 200 },
  { ctx: "baumhaus", text: "Eine Leiter lehnt an der senkrechten Wand eines Baumhauses.", len: [2.5, 3.5], scale: 50 },
  { ctx: "scheune", text: "Eine Leiter lehnt an einer Scheunenwand.", len: [5, 7], scale: 100 },
];

function konstrMessen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const n = pick(rng, [ABC, DEF]);
    for (;;) {
      const v = randInt(rng, 0, 2); // Ecke V links, U rechts, X oben
      const iU = (v + 1) % 3, iX = (v + 2) % 3;
      const L1 = randInt(rng, 7, 13) / 2, L2 = randInt(rng, 6, 12) / 2;
      const V: Pt = [0, 0], U: Pt = [L1 * KPC, 0];
      if (level === 1) {
        // rechter Winkel bei V ist gezeichnet; Kathete abtragen, Hypotenuse messen
        const X: Pt = [0, -L2 * KPC];
        const hyp = dist(U, X) / KPC;
        if (!niceMm(hyp) || L1 === L2) continue;
        const leg: Pt = [0, -(L2 + 2) * KPC];
        const ans = round1(hyp);
        return {
          intro: [text(`Konstruiere das rechtwinklige Dreieck ${n.P.join("")} mit ${n.s[iX]} = ${cm(L1)}, ${n.s[iU]} = ${cm(L2)} und ${n.w[v]} = 90°. Die Strecke ${n.s[iX]} und der rechte Winkel sind schon gezeichnet.`)],
          steps: [
            step(`Trage ${n.s[iU]} = ${cm(L2)} auf dem freien Schenkel ab: Zeichne den Kreis um ${n.P[v]} und setze ${n.P[iX]}.`,
              [figC([seg(V, U, { label: `${n.s[iX]} = ${cm(L1)}` }), seg(V, leg), rightMark(V, U, leg), pt(V, n.P[v]), pt(U, n.P[iU])], { tool: true, margin: 2.2 }, [circleGap(V, L2, `Kreis um ${n.P[v]}`)], [pointGap(n.P[iX], X)])],
              `Stich den Zirkel in ${n.P[v]} ein und stelle den Radius auf ${cm(L2)}.`, `Der Kreis um ${n.P[v]} mit dem Radius ${cm(L2)} schneidet den Schenkel in ${n.P[iX]}.`),
            step(`Miss die dritte Seite ${n.s[v]} mit dem Geodreieck.`,
              [figure([{ k: "polygon", points: [V, U, X], sideLabels: [`${n.s[iX]} = ${cm(L1)}`, null, `${n.s[iU]} = ${cm(L2)}`] }, rightMark(V, U, X), pt(V, n.P[v]), pt(U, n.P[iU]), pt(X, n.P[iX])], { tool: true, margin: 2.2 }),
                text(`${n.s[v]} = `, num(ans, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: [L1, L2].filter((x) => Math.abs(x - ans) > 0.2).map((x) => mistake(x, `Das ist eine der gegebenen Seiten. Gesucht ist ${n.s[v]} = ${n.P[iU]}${n.P[iX]}.`)) }))],
              `Lege die 0 auf ${n.P[iU]} und miss bis ${n.P[iX]}.`, `Gemessen: ${n.s[v]} ≈ ${cm(ans)}.`),
            step("Warum ist das Dreieck durch die beiden Katheten und den rechten Winkel eindeutig festgelegt?",
              [single(rng, "Die beiden Katheten liegen am rechten Winkel an: sws.", ["Weil ein rechter Winkel immer 90° groß ist.", "Weil die Hypotenuse die längste Seite ist.", "Weil zwei Seiten immer genügen."])],
              `Der rechte Winkel liegt zwischen den 2 Katheten. Welche 2 Seiten sind das?`,
              "Der rechte Winkel liegt zwischen den beiden Katheten: zwei Seiten und der eingeschlossene Winkel, also sws."),
          ],
        };
      }
      // Stufe 2: sss mit dem Zirkel, danach zwei Winkel messen
      const L3 = randInt(rng, 6, 12) / 2;
      const t = triSSS(L3, L2, L1); // Seiten: gegenüber V = UX = L3, gegenüber U = VX = L2, gegenüber X = VU = L1
      if (!t || new Set([L1, L2, L3]).size < 3 || Math.min(t.al, t.be, t.ga) < 30) continue;
      const aV = t.al, aU = t.be;
      const X = polar(V, L2 * KPC, aV);
      const wV = Math.round(aV), wU = Math.round(aU);
      if (Math.abs(aV - wV) > 0.3 || Math.abs(aU - wU) > 0.3) continue;
      const skala = (x: number) => (x < 88 ? [mistake(180 - x, "Du hast an der falschen Skala abgelesen. Der Winkel ist spitz.")] : x > 92 ? [mistake(180 - x, "Du hast an der falschen Skala abgelesen. Der Winkel ist stumpf.")] : []);
      return {
        intro: [text(`Konstruiere das Dreieck ${n.P.join("")} mit ${n.s[iX]} = ${cm(L1)}, ${n.s[iU]} = ${cm(L2)} und ${n.s[v]} = ${cm(L3)}. Die Strecke ${n.s[iX]} ist schon gezeichnet.`)],
        steps: [
          step(`Zeichne die beiden Kreise und setze ${n.P[iX]} in einen Schnittpunkt.`,
            [figC([seg(V, U, { label: `${n.s[iX]} = ${cm(L1)}` }), pt(V, n.P[v]), pt(U, n.P[iU])], { tool: true, margin: 2.2 },
              [circleGap(V, L2, `Kreis um ${n.P[v]}`), circleGap(U, L3, `Kreis um ${n.P[iU]}`)], [pointGap(n.P[iX], X, [[X[0], -X[1]]])])],
            `Der Kreis um ${n.P[v]} hat den Radius ${cm(L2)}, der um ${n.P[iU]} den Radius ${cm(L3)}. Stich den Zirkel dort ein.`,
            `Kreis um ${n.P[v]} mit ${cm(L2)}, Kreis um ${n.P[iU]} mit ${cm(L3)}. Beide Schnittpunkte ergeben kongruente Dreiecke.`),
          step(`Miss die Winkel ${n.w[v]} und ${n.w[iU]} mit dem Geodreieck.`,
            [figure([{ k: "polygon", points: [V, U, X], sideLabels: [`${n.s[iX]} = ${cm(L1)}`, `${n.s[v]} = ${cm(L3)}`, `${n.s[iU]} = ${cm(L2)}`] }, pt(V, n.P[v]), pt(U, n.P[iU]), pt(X, n.P[iX])], { tool: true, margin: 2.2 }),
              text(`${n.w[v]} = `, num(wV, { unit: "°", tolerance: 2, mistakes: skala(wV) })),
              text(`${n.w[iU]} = `, num(wU, { unit: "°", tolerance: 2, mistakes: skala(wU) }))],
            `Lege die Mitte auf ${n.P[v]}, die Grundlinie auf ${n.P[v]}${n.P[iU]}. Lies dort ${n.w[v]} an der Skala mit 0 ab, danach ${n.w[iU]} in ${n.P[iU]}.`,
            `Gemessen: ${n.w[v]} ≈ ${wV}°, ${n.w[iU]} ≈ ${wU}°. Kontrolle: Der dritte Winkel ist 180° − ${wV}° − ${wU}° = ${180 - wV - wU}°.`),
          step("Warum genügt es, zwei Winkel zu messen?",
            [single(rng, "Der dritte Winkel ergibt sich aus der Winkelsumme 180°.", ["Weil das Geodreieck nur für zwei Winkel reicht.", "Weil der dritte Winkel immer 90° ist.", "Weil sich die beiden anderen Winkel sonst widersprechen."])],
            "Die 3 Innenwinkel ergeben zusammen 180°. Was folgt daraus für den dritten?",
            "Die Innenwinkel ergeben zusammen 180°; deshalb ist der dritte Winkel durch die beiden gemessenen festgelegt."),
        ],
      };
    }
  }
  const ctx = pick(rng, LADDER);
  for (;;) {
    const len = Math.round(ctx.len[0] * 10 + randInt(rng, 0, Math.round((ctx.len[1] - ctx.len[0]) * 10))) / 10;
    const w = randInt(rng, 13, 15) * 5;
    const lenCm = (len * 100) / ctx.scale;
    if (lenCm > 10 || lenCm < 4 || !Number.isInteger(lenCm * 10)) continue;
    const hCm = lenCm * Math.sin((w * Math.PI) / 180);
    if (!niceMm(hCm)) continue;
    const F: Pt = [0, 0];
    const base = lenCm * Math.cos((w * Math.PI) / 180);
    const Wb: Pt = [base * KPC, 0], Wt: Pt = [base * KPC, -(lenCm + 1) * KPC];
    const T = polar(F, lenCm * KPC, w);
    const ansCm = round1(hCm);
    const scaleText = ctx.scale >= 100 ? `1 cm ≙ ${fmt(ctx.scale / 100)} m` : `1 cm ≙ ${ctx.scale} cm`;
    const ansM = Math.round(ansCm * ctx.scale) / 100;
    const wall: FigureItem[] = [seg([-1, 0], [base * KPC + 3, 0]), seg(Wb, Wt), pt(F, "F")];
    return {
      intro: [text(`${ctx.text} Sie ist ${fmt(len)} m lang, der Anstellwinkel am Boden beträgt ${w}°. Zeichne maßstäblich: ${scaleText}.`)],
      steps: [
        step(`Trage in F den Anstellwinkel ${w}° an. Die Leiter ist in der Zeichnung ${cm(lenCm)} lang.`,
          [figure(wall, { tool: true, angle: { gap: "angle", at: F, from: [2, 0], answer: w, length: lenCm * KPC, label: "α" }, extra: [T], margin: 1.6 })],
          `Lege die Mitte auf F und die Grundlinie auf den Boden. Lies ${w}° an der Skala mit 0 ab.`, `Die Leiter bildet mit dem Boden einen Winkel von ${w}°.`),
        step("Miss in der Zeichnung, wie hoch die Leiter an der Wand hinaufreicht.",
          [figure([...wall, seg(F, T), arcMark(F, [2, 0], T, `${w}°`), rightMark(Wb, F, T), pt(T, "T")], { tool: true, margin: 1.6 }), text("Höhe in der Zeichnung: ", num(ansCm, { decimal: true, unit: "cm", tolerance: TOL_CM, mistakes: Math.abs(lenCm - ansCm) > 0.25 ? [mistake(round1(lenCm), "Das ist die Länge der Leiter. Gesucht ist die Höhe von T über dem Boden.")] : [] }))],
          "Die Höhe steht im 90°-Winkel auf dem Boden. Miss von T senkrecht nach unten.", `Gemessen: etwa ${cm(ansCm)}.`),
        step("Wie hoch reicht die Leiter in Wirklichkeit?",
          [text("Höhe ≈ ", num(ansM, { decimal: true, unit: "m", tolerance: ctx.scale / 1000, mistakes: [mistake(ansCm, "Das ist die Länge in der Zeichnung. Rechne mit dem Maßstab um.")] }))],
          `${scaleText}: Multipliziere und rechne in Meter um.`, `${cm(ansCm)} · ${ctx.scale} = ${fmt(Math.round(ansCm * ctx.scale))} cm ≈ ${fmt(ansM)} m.`),
      ],
      context: "leiter: " + ctx.ctx,
    };
  }
}


// ===========================================================================
// Streifzug: Dynamische Geometrie-Software
// ===========================================================================

const TOOLS = [
  { name: "Strecke mit fester Länge", effect: "Du willst eine Seite zeichnen, die genau 5 cm lang ist." },
  { name: "Senkrechte Gerade", effect: "Du willst durch P eine Linie zeichnen, die mit g einen rechten Winkel bildet." },
  { name: "Parallele Gerade", effect: "Du willst durch P eine Linie zeichnen, die g nie trifft." },
  { name: "Spiegeln an Gerade", effect: "Du willst ein Dreieck an g umklappen." },
  { name: "Drehen um Punkt", effect: "Du willst ein Dreieck um Z um 60° weiterbewegen, ohne es umzuklappen." },
  { name: "Winkel", effect: "Du willst herausfinden, wie groß ∢ABC ist." },
  { name: "Winkel mit fester Größe", effect: "Du willst an die Strecke AB in A genau 40° antragen." },
  { name: "Mittelsenkrechte", effect: "Du willst alle Punkte finden, die von A und B gleich weit weg sind." },
  { name: "Winkelhalbierende", effect: "Du willst alle Punkte finden, die von beiden Schenkeln gleich weit weg sind." },
  { name: "Kreis mit Mittelpunkt und Radius", effect: "Du willst alle Punkte zeichnen, die von M genau 3 cm entfernt sind." },
  { name: "Schnittpunkt", effect: "Du willst den Punkt erzeugen, an dem sich zwei Linien treffen." },
  { name: "Mittelpunkt", effect: "Du willst den Punkt erzeugen, der AB in zwei gleich lange Hälften teilt." },
  { name: "Abstand oder Länge", effect: "Du willst herausfinden, wie lang die Seite AB ist." },
  { name: "Ziehen (Zugmodus)", effect: "Du willst einen Punkt an eine andere Stelle ziehen und prüfen, ob die Konstruktion stimmt." },
];

function dgsWerkzeuge(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const tools = sample(rng, TOOLS, level === 1 ? 4 : 6);
    return {
      steps: [step(
        "Welches Werkzeug brauchst du? Ordne jedem Vorhaben das passende Werkzeug zu.",
        [{ t: "match", left: tools.map((x) => x.effect), right: shuffle(rng, tools.map((x) => x.name)), answer: [] } as Content].map((node) => {
          const m = node as Extract<Content, { t: "match" }>;
          m.answer = tools.map((x) => m.right.indexOf(x.name));
          return m;
        }),
        "Es gibt 4 Arten von Ergebnissen: Linie, Punkt, Kreis oder Zahl. Ordne jedes Vorhaben zu.",
        tools.map((x) => `${x.effect} → ${x.name}`).join(" · "),
      )],
    };
  }
  const [P, Q, R] = pick(rng, [["P", "Q", "R"], ["A", "B", "C"], ["K", "L", "M"], ["D", "E", "F"], ["S", "T", "U"]]);
  const g = pick(rng, ["g", "h", "s"]);
  const w = randInt(rng, 4, 16) * 5;
  const TASKS = [
    { q: `Du willst mit dem Werkzeug „Winkel“ den Winkel ∢${P}${Q}${R} messen. In welcher Reihenfolge klickst du?`, ok: `${P}, dann ${Q}, dann ${R}`, wrong: [`${Q}, dann ${P}, dann ${R}`, `${P}, dann ${R}, dann ${Q}`], why: `Der Scheitel ${Q} wird als zweiter Punkt angeklickt, die Punkte auf den Schenkeln davor und danach.` },
    { q: `Du willst mit „Winkel mit fester Größe“ an der Strecke ${Q}${P} im Punkt ${Q} einen Winkel von ${w}° antragen. Wie gehst du vor?`, ok: `erst ${P} anklicken, dann ${Q}, dann ${w}° eingeben`, wrong: [`erst ${Q} anklicken, dann ${P}, dann ${w}° eingeben`, `erst ${w}° eingeben, dann ${Q} anklicken`], why: `Zuerst ein Punkt auf dem Schenkel (${P}), als Zweites der Scheitel ${Q}, dann die Größe.` },
    { q: `Du willst den Punkt ${P} an der Geraden ${g} spiegeln. Wie gehst du vor?`, ok: `erst ${P} anklicken, dann ${g}`, wrong: [`erst ${g} anklicken, dann ${P}`, `erst ${P} anklicken, dann einen zweiten Punkt`], why: `Erst das Objekt, das gespiegelt werden soll, dann die Spiegelachse.` },
    { q: `Du willst das Dreieck ${P}${Q}${R} um den Punkt Z um ${w}° drehen. Wie gehst du vor?`, ok: `erst das Dreieck anklicken, dann Z, dann ${w}° eingeben`, wrong: [`erst Z anklicken, dann das Dreieck, dann ${w}° eingeben`, `erst ${w}° eingeben, dann Z anklicken`], why: `Erst das Objekt, dann das Drehzentrum, dann den Drehwinkel.` },
  ];
  const ti = pick(rng, [0, 0, 1, 1, 2, 3]);
  const task = TASKS[ti];
  const opts = shuffle(rng, [task.ok, ...task.wrong]);
  const hints = [`Bei ∢${P}${Q}${R}: Welcher der 3 Punkte ist der Scheitel, welcher kommt als 2. im Namen?`, `Der Scheitel ${Q} wird als Punkt Nummer 2 angeklickt. Welcher Punkt liegt auf dem Schenkel davor?`, "Klicke zuerst das Objekt, dann die Spiegelachse. Welche 2 Dinge sind das hier?", "Was soll gedreht werden, und um welchen Punkt? Welche 2 Angaben brauchst du dafür?"];
  return {
    steps: [step(task.q, [{ t: "choice", options: opts, answer: [opts.indexOf(task.ok)] }], hints[ti], task.why)],
  };
}

type DgsScene = "seg2m" | "kreisDurch" | "kreisFest" | "dreieckM" | "senk" | "parallele" | "ms" | "wh" | "whD" | "segP";

/**
 * DGS-Bildschirmausschnitt (Standbild) einer Szene aus freien Punkten L = [A, B, C]; drag = dieser freie Punkt ist ein Stück
 * verschoben (Zugmodus), alles Abhängige wird neu berechnet. Punkte „auf“ einem Objekt behalten ihre Lage auf ihm.
 */
function dgsScene(scene: DgsScene, L: string[], drag?: string): ConstrContent {
  const [nA, nB, nC] = L;
  const at: Record<string, Pt> = { A: [0, 0], B: [4.6, 0.6], C: scene === "senk" || scene === "parallele" ? [1.6, 2.8] : [2.2, 3.2] };
  const key = drag === nA ? "A" : drag === nB ? "B" : drag === nC ? "C" : null;
  // deutlich ziehen, damit der Unterschied vorher/nachher auffällt (Kreis durch den gezogenen Punkt: weniger, sonst zu groß)
  const MOVE: Record<"A" | "B" | "C", Pt> = scene === "kreisDurch" ? { A: [1.3, 1.1], B: [1.3, 1.1], C: [1.3, -0.9] } : { A: [0.6, -2], B: [1.3, 1.7], C: [2, -1.3] };
  if (key) at[key] = [at[key][0] + MOVE[key][0], at[key][1] + MOVE[key][1]];
  const P = (id: "A" | "B" | "C", label: string): ConstrElem => ({ k: "pt", id, at: at[id], label });
  const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
  const e: ConstrElem[] = [];
  switch (scene) {
    case "seg2m": e.push(P("A", nA), P("B", nB), P("C", nC), { k: "seg", from: "A", to: "B" }, { k: "seg", from: "B", to: "C" }, { k: "pt", id: "M", mid: ["A", "B"], label: "M", labelAt: "s" }); break;
    case "kreisDurch": e.push(P("A", nA), P("B", nB), P("C", nC), { k: "circle", center: "A", through: "B" }, { k: "seg", from: "A", to: "C" }); break;
    case "kreisFest": e.push(P("A", nA), P("B", nB), { k: "seg", from: "A", to: "B" }, { k: "circle", center: "A", r: 3 }); break;
    case "dreieckM": e.push(P("A", nA), P("B", nB), P("C", nC), { k: "seg", from: "A", to: "B" }, { k: "seg", from: "B", to: "C" }, { k: "seg", from: "C", to: "A" }, { k: "pt", id: "M", mid: ["B", "C"], label: "M", labelAt: "e" }); break;
    case "senk": e.push(P("A", nA), P("B", nB), P("C", nC), { k: "line", id: "g", through: ["A", "B"], label: "g" }, { k: "line", id: "h", at: "C", perpTo: "g", label: "h" }, { k: "pt", id: "S", cut: ["g", "h"], label: "S", labelAt: "se" }); break;
    case "parallele": e.push(P("A", nA), P("B", nB), P("C", nC), { k: "line", id: "g", through: ["A", "B"], label: "g" }, { k: "line", at: "C", parallelTo: "g", label: "k" }); break;
    case "ms": {
      // m senkrecht durch die Mitte von AB (ohne Strecke AB), P sitzt fest auf m
      const d = sub(at.B, at.A), n = Math.hypot(d[0], d[1]), M: Pt = [(at.A[0] + at.B[0]) / 2, (at.A[1] + at.B[1]) / 2];
      e.push(P("A", nA), P("B", nB), { k: "pt", id: "C", at: [5.2, 3.4], label: nC }, { k: "pt", id: "M", at: M, dot: false },
        { k: "line", at: "M", dir: (Math.atan2(d[1], d[0]) * 180) / Math.PI + 90, label: "m" }, { k: "pt", id: "P", at: [M[0] - (d[1] / n) * 2, M[1] + (d[0] / n) * 2], label: "P" });
      break;
    }
    case "wh": case "whD": {
      // Schenkel von A durch B und durch C, w halbiert den Winkel
      const u = sub(at.B, at.A), v = sub(at.C, at.A), nu = Math.hypot(u[0], u[1]), nv = Math.hypot(v[0], v[1]);
      const dir = (Math.atan2(u[1] / nu + v[1] / nv, u[0] / nu + v[0] / nv) * 180) / Math.PI;
      e.push(P("A", nA), P("B", nB), P("C", nC), { k: "ray", from: "A", to: "B" }, { k: "ray", from: "A", to: "C" }, { k: "ray", from: "A", angle: dir, label: "w" });
      if (scene === "wh") e.push({ k: "seg", from: "B", to: "C" });
      else e.push({ k: "pt", id: "D", at: [5.4, 3.6], label: "D" });
      break;
    }
    case "segP": {
      const t = 0.3;
      e.push(P("A", nA), P("B", nB), { k: "seg", from: "A", to: "B" }, { k: "pt", id: "P", at: [at.A[0] + t * (at.B[0] - at.A[0]), at.A[1] + t * (at.B[1] - at.A[1])], label: nC, labelAt: "n" },
        { k: "pt", id: "M", mid: ["A", "B"], label: "M", labelAt: "s" });
      break;
    }
  }
  // fester Bildausschnitt, damit vorher und nachher gleich groß erscheinen
  const big = scene === "kreisDurch"; // Kreis durch den freien Punkt: Radius ändert sich, Ausschnitt deshalb größer
  e.push({ k: "pt", id: "F1", at: big ? [-6.4, -6.4] : [-3.4, -3.4], dot: false }, { k: "pt", id: "F2", at: big ? [7.6, 6.4] : [7.4, 4.8], dot: false });
  if (!key) return { t: "constr", steps: [{ add: e }], show: "end" };
  // nachher: die alte Lage grau gestrichelt dahinter (ohne Namen), die neue darüber
  const old = (dgsScene(scene, L).steps[0].add).filter((el) => !(el.k === "pt" && (el.id === "F1" || el.id === "F2"))).map(ghostElem);
  return { t: "constr", steps: [{ add: old }, { add: e }], show: 1 };
}

/** Kopie eines Konstruktionselements als „Geist“: eigene Ids (Präfix o), ohne Namen, Linien gestrichelt */
function ghostElem(el: ConstrElem): ConstrElem {
  const REF = new Set(["from", "to", "center", "through", "mid", "cut", "perpTo", "parallelTo", "pts"]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(el)) {
    if (k === "label" || k === "labelAt") continue;
    if (k === "id" && typeof v === "string") out[k] = "o" + v;
    else if (REF.has(k) || (k === "at" && typeof v === "string")) out[k] = typeof v === "string" ? "o" + v : Array.isArray(v) && v.every((x) => typeof x === "string") ? v.map((x) => "o" + x) : v;
    else out[k] = v;
  }
  if (el.k === "seg" || el.k === "line" || el.k === "ray" || el.k === "circle") out.dashed = true;
  return out as ConstrElem;
}

function dgsFreiAbhaengig(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const [A, B] = pick(rng, [["A", "B"], ["R", "S"], ["K", "L"], ["U", "V"], ["E", "F"], ["X", "Y"]]);
    const P = pick(rng, ["P", "Q", "T"]);
    const TRUE = [
      { text: `${P} bewegt sich mit, wenn man ${A} zieht, und bleibt dabei auf der Strecke ${A}${B}.`, why: `${P} wurde auf der Strecke ${A}${B} gesetzt und hängt deshalb von ihr ab.` },
      { text: `${P} kann man ziehen, aber nur entlang der Strecke ${A}${B}.`, why: `${P} ist an die Strecke ${A}${B} gebunden und bleibt beim Ziehen auf ihr.` },
      { text: `Den Mittelpunkt M von ${A}${B} kann man nicht direkt ziehen.`, why: "M wurde konstruiert und hängt nur von den Punkten A und B ab." },
      { text: `Zieht man ${B}, verändert sich die Strecke ${A}${B}.`, why: "B ist ein freier Eckpunkt der Strecke; wird er gezogen, ändert sich die Strecke." },
    ];
    const FALSE = [
      { text: `${P} bewegt sich nicht mit, wenn man ${A} zieht, weil ${P} ein eigener Punkt ist.`, why: `${P} ist kein freier Punkt, sondern liegt auf der Strecke ${A}${B} und bewegt sich deshalb mit.` },
      { text: `Zieht man ${P}, bewegen sich ${A} und ${B} mit.`, why: "Die freien Punkte A und B geben die Strecke vor; der Punkt P auf der Strecke bewegt sich nur entlang." },
      { text: `${P} kann man an jede beliebige Stelle ziehen.`, why: `P bleibt wegen seiner Bindung an die Strecke ${A}${B} immer auf dieser Strecke.` },
      { text: `Zieht man ${A}, bleibt der Mittelpunkt M von ${A}${B} liegen.`, why: "M ist der Mittelpunkt von AB und verschiebt sich mit, wenn sich A bewegt." },
    ];
    const nT = randInt(rng, 1, 3);
    const rows = shuffle(rng, [...sample(rng, TRUE, nT).map((t) => ({ ...t, ok: true })), ...sample(rng, FALSE, 4 - nT).map((t) => ({ ...t, ok: false }))]);
    return {
      intro: [text(`Mia hat die freien Punkte ${A} und ${B} gesetzt, die Strecke ${A}${B} gezeichnet, darauf den Punkt ${P} gesetzt und den Mittelpunkt M von ${A}${B} konstruiert.`)],
      steps: [{ ...step("Stimmt die Aussage? Entscheide für jede Zeile.", [truthTableWhy(rows)],
        `Es gibt 3 Arten von Punkten: frei, auf einem Objekt, konstruiert. Welche bewegen sich beim Ziehen mit?`,
        "Freie Punkte bleiben beim Ziehen anderer Punkte liegen; abhängige Objekte bewegen sich mit dem Objekt, von dem sie erzeugt wurden."),
      hintShow: [dgsScene("segP", [A, B, P])] }],
    };
  }
  type Sc = { scene: DgsScene; intro: string; drag: string; objects: { name: string; moves: boolean }[]; why: string };
  // keine Buchstaben, die in den Szenarien schon vergeben sind (M, P, S, D) oder wie Geraden heißen (g, h, k, m, w)
  const L = pick(rng, [["A", "B", "C"], ["Q", "R", "T"], ["X", "Y", "Z"], ["U", "V", "X"], ["L", "N", "R"], ["B", "C", "E"], ["R", "T", "U"], ["E", "F", "L"], ["N", "Q", "R"], ["A", "C", "E"]]);
  const [A, B, C] = L;
  const scen: Sc[] = level === 1 ? [
    { scene: "seg2m", intro: `Die Punkte ${A}, ${B} und ${C} sind frei gesetzt. Gezeichnet sind die Strecken ${A}${B} und ${B}${C} und der Mittelpunkt M von ${A}${B}.`, drag: A,
      objects: [{ name: `Strecke ${A}${B}`, moves: true }, { name: `Strecke ${B}${C}`, moves: false }, { name: "Mittelpunkt M", moves: true }, { name: `Punkt ${C}`, moves: false }],
      why: `${A}${B} und M hängen von ${A} ab. ${B}${C} und ${C} hängen nicht von ${A} ab.` },
    { scene: "seg2m", intro: `Die Punkte ${A}, ${B} und ${C} sind frei gesetzt. Gezeichnet sind die Strecken ${A}${B} und ${B}${C} und der Mittelpunkt M von ${A}${B}.`, drag: C,
      objects: [{ name: `Strecke ${A}${B}`, moves: false }, { name: `Strecke ${B}${C}`, moves: true }, { name: "Mittelpunkt M", moves: false }, { name: `Punkt ${A}`, moves: false }],
      why: `Nur ${B}${C} hängt von ${C} ab. M ist der Mittelpunkt von ${A}${B} und bleibt liegen.` },
    { scene: "kreisDurch", intro: `Die Punkte ${A}, ${B} und ${C} sind frei gesetzt. Gezeichnet sind der Kreis um ${A} durch ${B} und die Strecke ${A}${C}.`, drag: B,
      objects: [{ name: "der Kreis", moves: true }, { name: `Strecke ${A}${C}`, moves: false }, { name: `Punkt ${A}`, moves: false }, { name: `Punkt ${C}`, moves: false }],
      why: `Der Kreis geht durch ${B} und ändert seinen Radius. ${A}, ${C} und ${A}${C} hängen nicht von ${B} ab.` },
    { scene: "kreisDurch", intro: `Die Punkte ${A}, ${B} und ${C} sind frei gesetzt. Gezeichnet sind der Kreis um ${A} durch ${B} und die Strecke ${A}${C}.`, drag: A,
      objects: [{ name: "der Kreis", moves: true }, { name: `Strecke ${A}${C}`, moves: true }, { name: `Punkt ${B}`, moves: false }, { name: `Punkt ${C}`, moves: false }],
      why: `Kreis und ${A}${C} hängen von ${A} ab. Die freien Punkte ${B} und ${C} bleiben liegen.` },
    { scene: "kreisFest", intro: `${A} und ${B} sind freie Punkte. Gezeichnet sind die Strecke ${A}${B} und ein Kreis um ${A} mit dem festen Radius 3 cm.`, drag: B,
      objects: [{ name: `Strecke ${A}${B}`, moves: true }, { name: "der Kreis", moves: false }, { name: `Punkt ${A}`, moves: false }],
      why: `Der Kreis hängt nur von ${A} ab, sein Radius ist fest. Nur die Strecke ${A}${B} verändert sich.` },
    { scene: "kreisFest", intro: `${A} und ${B} sind freie Punkte. Gezeichnet sind die Strecke ${A}${B} und ein Kreis um ${A} mit dem festen Radius 3 cm.`, drag: A,
      objects: [{ name: `Strecke ${A}${B}`, moves: true }, { name: "der Kreis", moves: true }, { name: `Punkt ${B}`, moves: false }],
      why: `Strecke und Kreis hängen von ${A} ab. Der Kreis wandert mit, sein Radius bleibt 3 cm.` },
    { scene: "dreieckM", intro: `Das Dreieck ${A}${B}${C} ist aus drei freien Punkten gezeichnet. M ist der Mittelpunkt der Seite ${B}${C}.`, drag: B,
      objects: [{ name: `Seite ${A}${B}`, moves: true }, { name: `Seite ${B}${C}`, moves: true }, { name: "Mittelpunkt M", moves: true }, { name: `Seite ${A}${C}`, moves: false }],
      why: `${A}${B}, ${B}${C} und M hängen von ${B} ab. ${A}${C} nicht.` },
    { scene: "dreieckM", intro: `Das Dreieck ${A}${B}${C} ist aus drei freien Punkten gezeichnet. M ist der Mittelpunkt der Seite ${B}${C}.`, drag: A,
      objects: [{ name: `Seite ${A}${B}`, moves: true }, { name: `Seite ${B}${C}`, moves: false }, { name: "Mittelpunkt M", moves: false }, { name: `Seite ${A}${C}`, moves: true }],
      why: `Nur die Seiten an ${A} verändern sich. M hängt nur von ${B} und ${C} ab.` },
  ] : [
    { scene: "senk", intro: `${A} und ${B} sind freie Punkte, g ist die Gerade durch ${A} und ${B}. ${C} ist ein freier Punkt. h ist die Senkrechte zu g durch ${C}, S der Schnittpunkt von g und h.`, drag: B,
      objects: [{ name: "Gerade g", moves: true }, { name: "Senkrechte h", moves: true }, { name: "Schnittpunkt S", moves: true }, { name: `Punkt ${C}`, moves: false }],
      why: `g hängt von ${B} ab, h steht senkrecht auf g und dreht sich mit, S liegt auf beiden. ${C} ist frei.` },
    { scene: "senk", intro: `${A} und ${B} sind freie Punkte, g ist die Gerade durch ${A} und ${B}. ${C} ist ein freier Punkt. h ist die Senkrechte zu g durch ${C}, S der Schnittpunkt von g und h.`, drag: C,
      objects: [{ name: "Gerade g", moves: false }, { name: "Senkrechte h", moves: true }, { name: "Schnittpunkt S", moves: true }, { name: `Punkt ${A}`, moves: false }],
      why: `h geht durch ${C} und verschiebt sich, S wandert auf g mit. g hängt nur von ${A} und ${B} ab.` },
    { scene: "parallele", intro: `${A} und ${B} sind freie Punkte, g ist die Gerade durch ${A} und ${B}. ${C} ist ein freier Punkt, k ist die Parallele zu g durch ${C}.`, drag: A,
      objects: [{ name: "Gerade g", moves: true }, { name: "Parallele k", moves: true }, { name: `Punkt ${C}`, moves: false }, { name: `Punkt ${B}`, moves: false }],
      why: `g dreht sich mit ${A}, k bleibt parallel zu g und dreht sich mit, geht aber weiter durch ${C}.` },
    { scene: "parallele", intro: `${A} und ${B} sind freie Punkte, g ist die Gerade durch ${A} und ${B}. ${C} ist ein freier Punkt, k ist die Parallele zu g durch ${C}.`, drag: C,
      objects: [{ name: "Gerade g", moves: false }, { name: "Parallele k", moves: true }, { name: `Punkt ${A}`, moves: false }, { name: `Punkt ${B}`, moves: false }],
      why: `Nur k hängt von ${C} ab: Sie verschiebt sich und bleibt parallel zu g.` },
    { scene: "ms", intro: `${A} und ${B} sind freie Punkte. m ist die Mittelsenkrechte von ${A}${B}, der Punkt P wurde auf m gesetzt. ${C} ist ein freier Punkt.`, drag: A,
      objects: [{ name: "Mittelsenkrechte m", moves: true }, { name: "Punkt P", moves: true }, { name: `Punkt ${C}`, moves: false }, { name: `Punkt ${B}`, moves: false }],
      why: `m hängt von ${A} und ${B} ab. P sitzt auf m und wandert mit. ${B} und ${C} sind frei.` },
    { scene: "wh", intro: `${A}, ${B} und ${C} sind freie Punkte. w ist die Winkelhalbierende des Winkels ∢${B}${A}${C}. Außerdem ist die Strecke ${B}${C} gezeichnet.`, drag: C,
      objects: [{ name: "Winkelhalbierende w", moves: true }, { name: `Strecke ${B}${C}`, moves: true }, { name: `Punkt ${A}`, moves: false }, { name: `Punkt ${B}`, moves: false }],
      why: `Der Schenkel durch ${C} dreht sich, also auch w. ${B}${C} hängt von ${C} ab.` },
    { scene: "whD", intro: `${A}, ${B} und ${C} sind freie Punkte. w ist die Winkelhalbierende des Winkels ∢${B}${A}${C}. D ist ein weiterer freier Punkt.`, drag: A,
      objects: [{ name: "Winkelhalbierende w", moves: true }, { name: `Punkt D`, moves: false }, { name: `Punkt ${B}`, moves: false }, { name: `Punkt ${C}`, moves: false }],
      why: `Der Scheitel ${A} bewegt sich, w geht immer durch ${A}. Die freien Punkte bleiben liegen.` },
  ];
  const sc = pick(rng, scen);
  const objs = shuffle(rng, sc.objects);
  return {
    // Standbild der Zeichnung (nichts hervorgehoben, alle Objekte gleich gezeichnet); vorher/nachher erst im Lösungsweg
    intro: [text(sc.intro), keyless(dgsScene(sc.scene, L))],
    steps: [{ ...step(
      `Du ziehst im Zugmodus am Punkt ${sc.drag}. Welche Objekte verändern sich mit? Wähle alle passenden.`,
      [{ t: "choice", options: objs.map((o) => o.name), answer: objs.map((o, q) => (o.moves ? q : -1)).filter((q) => q >= 0), multiple: true }],
      `Prüfe bei jedem Objekt: Hängt es direkt an ${sc.drag} oder über 1 Zwischenschritt?`,
      sc.why,
    ),
    worked: [{ title: `${sc.drag} gezogen`, text: sc.why, show: [{ t: "figrow", cols: 2, items: [
      { content: dgsScene(sc.scene, L), label: "vorher" }, { content: dgsScene(sc.scene, L, sc.drag), label: "nachher (grau: vorher)" }] }] }] }],
  };
}

function dgsWerkzeugfolge(level: Level, rng: Rng): Draft {
  const L = randInt(rng, 3, 8);
  const [A, B, C, D] = pick(rng, [["A", "B", "C", "D"], ["P", "Q", "R", "S"], ["E", "F", "G", "H"], ["K", "L", "M", "N"], ["R", "S", "T", "U"], ["W", "X", "Y", "Z"]]);
  let list: string[];
  let goal: string;
  if (level === 1) {
    const t = pick(rng, [0, 1, 2]);
    if (t === 0) { goal = `Senkrechte zu ${A}${B} durch einen Punkt auf der Strecke`; list = [`Strecke: ${A}${B} mit ${L} cm zeichnen`, `Punkt: ${C} auf die Strecke ${A}${B} setzen`, `Senkrechte Gerade: durch ${C} senkrecht zu ${A}${B}`]; }
    else if (t === 1) { goal = `Mittelsenkrechte von ${A}${B} „von Hand“`; list = [`Strecke: ${A}${B} mit ${L} cm zeichnen`, `Mittelpunkt: M von ${A}${B} erzeugen`, `Senkrechte Gerade: durch M senkrecht zu ${A}${B}`]; }
    else { goal = `Parallele zu ${A}${B} durch einen Punkt der Senkrechten`; list = [`Strecke: ${A}${B} mit ${L} cm zeichnen`, `Senkrechte Gerade: durch ${A} senkrecht zu ${A}${B}`, `Punkt: ${C} auf die Senkrechte setzen`, `Parallele Gerade: durch ${C} parallel zu ${A}${B}`]; }
  } else if (level === 2) {
    const a = randInt(rng, 6, 14) * 5, b = randInt(rng, 6, 14) * 5;
    goal = `Dreieck ${A}${B}${C} aus ${A}${B} = ${L} cm und den Winkeln ${a}° bei ${A} und ${b}° bei ${B}`;
    list = [
      `Strecke mit fester Länge: ${A}${B} = ${L} cm`,
      `Winkel mit fester Größe: in ${A} ${a}° und in ${B} ${b}° antragen`,
      `Halbgerade: von ${A} und von ${B} durch die neuen Punkte`,
      `Schnittpunkt: der beiden Halbgeraden, benennen als ${C}`,
      `Vieleck: ${A}, ${B}, ${C} verbinden`,
    ];
  } else if (rng() < 0.4) {
    goal = `gleichseitiges Dreieck ${A}${B}${C} mit ${L} cm Seitenlänge durch Drehen`;
    list = [
      `Strecke mit fester Länge: ${A}${B} = ${L} cm`,
      `Drehen um Punkt: ${B} um ${A} um 60° drehen – es entsteht ${C}`,
      `Vieleck: ${A}, ${B}, ${C} verbinden`,
      `Winkel: im Vieleck ${A}${B}${C} die drei Innenwinkel messen (Vieleck anklicken) und prüfen, ob sie 60° groß sind`,
    ];
  } else {
    goal = `Quadrat ${A}${B}${C}${D} mit ${L} cm Seitenlänge durch Drehen`;
    list = [
      `Strecke mit fester Länge: ${A}${B} = ${L} cm`,
      `Drehen um Punkt: ${A}${B} um ${B} um 90° drehen – es entsteht ${B}${C}`,
      `Drehen um Punkt: ${B}${C} um ${C} um 90° drehen – es entsteht ${C}${D}`,
      `Drehen um Punkt: ${C}${D} um ${D} um 90° drehen – es entsteht ${D}${A}`,
      `Ziehen (Zugmodus): an ${A} ziehen und prüfen, ob ${A}${B}${C}${D} ein Quadrat bleibt`,
    ];
  }
  return {
    intro: [text(`Ziel: ${goal}.`)],
    steps: [retry(step("Bringe die Werkzeugkarten in die richtige Reihenfolge.", [sortSteps(rng, list)],
      level === 1 ? "Welche Karte braucht nichts, was erst entstehen muss? Welche Karte baut auf dem auf, was schon auf dem Bildschirm steht?"
        : level === 2 ? "Welche Karte erzeugt etwas, das die nächste braucht? Ein Winkel braucht eine Strecke, ein Schnittpunkt braucht zwei Linien."
          : "Welcher Punkt muss schon da sein, bevor du ihn drehen kannst? Wann prüfst du das Ergebnis, vor oder nach dem Zeichnen?",
      list.map((x, q) => `${q + 1}. ${x}`).join(" ")),
      level === 3 ? `Mit der Strecke ${A}${B} geht es los. Das Drehen kommt danach, das Prüfen steht ganz am Ende.`
        : `Die Strecke ${A}${B} steht ganz oben. Welche Karte braucht als Nächstes etwas, das nur diese Strecke liefert?`)],
  };
}

export const f7KongruenzBlocks: BlockDef[] = [
  block("kongruenz-figuren-erkennen", figurenErkennen),
  block("kongruenz-abbildung-benennen", abbildungBenennen),
  block("kongruenz-figur-ergaenzen", figurErgaenzen),
  block("kongruenz-begruenden", begruenden),
  block("kongruenz-dreiecksungleichung", dreiecksungleichung),
  block("konstr-sss-schritte", schritte("sss")),
  block("konstr-sss-baukasten", sssBaukasten),
  block("kongruenz-sss-pruefen", sssPruefen),
  block("kongruenz-eingeschlossen", eingeschlossen),
  block("konstr-sws-schritte", schritte("sws")),
  block("konstr-sws-baukasten", swsBaukasten),
  block("kongruenz-sws-ergaenzen", swsErgaenzen),
  block("kongruenz-sws-figur", swsFigur),
  block("konstr-wsw-schritte", schritte("wsw")),
  block("konstr-wsw-baukasten", wswBaukasten),
  block("kongruenz-wsw-pruefen", wswPruefen),
  block("kongruenz-drei-winkel", dreiWinkel),
  block("kongruenz-ssw-bedingung", sswBedingung),
  block("konstr-ssw-baukasten", sswBaukasten),
  block("kongruenz-ssw-loesungen", sswLoesungen),
  block("kongruenz-ssw-mindestlaenge", sswMindestlaenge),
  block("kongruenz-satz-waehlen", satzWaehlen),
  block("kongruenz-dreiecke-paaren", dreieckePaaren),
  block("kongruenz-figur-dreiecke", figurDreiecke),
  block("kongruenz-koordinaten", koordinaten),
  block("kongruenz-aussagen", aussagen),
  block("kongruenz-entfernung-zeichnen", entfernung),
  block("konstr-eindeutig", konstrEindeutig),
  block("konstr-drittes-stueck", drittesStueck),
  block("konstr-beschreibung", beschreibung),
  block("konstr-ortslinie", ortslinie),
  block("konstr-hoehe-baukasten", hoeheBaukasten),
  block("konstr-messen", konstrMessen),
  block("dgs-werkzeuge", dgsWerkzeuge),
  block("dgs-frei-abhaengig", dgsFreiAbhaengig),
  block("dgs-werkzeugfolge", dgsWerkzeugfolge),
];
