// Helfer für Generatoren Klasse 8–10 (keine neuen Formate, nur Bausteine): LGS-Anzeige und LGS-Umformungskette,
// rechtwinklige Dreiecke nach Rolle (Hypotenuse, An-/Gegenkathete, Höhe, Hypotenusenabschnitte, Quadrate über den
// Seiten) in beliebiger Lage, Strahlensatzfigur (V- und X-Figur).

import { chainTex, type ChainLine, type TexArg } from "./math";
import type { Content, DrawColor, FigureItem, MathContent, Pt } from "@app/src/content/types";

// ---------------------------------------------------------------------------
// Lineare Gleichungssysteme

/**
 * Gleichungssystem bzw. LGS-Umformungskette: Zeilen mit Namen (I, II, III …) links, ausgerichtetem „=“ und optional der
 * Herkunft rechts („I · 2“, „I + II“, „y aus I in II“). l/r dürfen Lücken sein (wie chainTex).
 *   lgsTex([{ name: "I", l: m`2x + y`, r: 7 }, { name: "II", l: m`x - y`, r: 2 }, { name: "III", l: m`3x`, r: 9, how: "I + II" }])
 */
export function lgsTex(rows: { name?: string; l: TexArg; r: TexArg; how?: string | TexArg }[], opts: { align?: "center" | "left" } = {}): MathContent {
  // Term-/Gleichungslücken ohne eigene Variablen-Tasten bekommen die Variablen ALLER Zeilen – sonst verrät das
  // Tastenfeld, welche Variable wegfällt (nur x-Taste in „I + II“)
  const letters = new Set<string>();
  const scan = (value: TexArg) => {
    if (typeof value === "string") for (const ch of value.replace(/\\[a-zA-Z]+/g, "").match(/[a-z]/g) ?? []) letters.add(ch);
    else if (typeof value === "object" && "gap" in value && (value.gap === "term") ) for (const ch of value.answer.match(/[a-z]/g) ?? []) letters.add(ch);
    else if (typeof value === "object" && "tex" in value) scan(value.tex);
  };
  for (const row of rows) { scan(row.l); scan(row.r); }
  const vars = [...letters].sort().slice(0, 4);
  for (const row of rows) for (const value of [row.l, row.r]) {
    if (typeof value === "object" && "gap" in value && value.gap === "term" && !value.vars?.length && vars.length) value.vars = vars;
  }
  const lines: ChainLine[] = rows.map((row) => ({
    l: row.l,
    r: row.r,
    label: row.name ?? "",
    ...(row.how === undefined ? {} : { cmd: typeof row.how === "string" ? `\\cmd{}{\\text{${row.how.replace(/[\\{}$&#^_%~]/g, "")}}}` : row.how }),
  }));
  return chainTex(lines, opts);
}

// ---------------------------------------------------------------------------
// Rechtwinkliges Dreieck nach Rolle

export interface RightTriangleSpec {
  /** Katheten a = BC (gegenüber A) und b = AC (gegenüber B), in Kästchen */
  a: number;
  b: number;
  /** Drehung in Grad (gegen den Uhrzeigersinn), damit die Lage wechselt; Standard 0 (C unten links) */
  rotate?: number;
  /** Spiegeln (C rechts statt links) */
  mirror?: boolean;
  /** Eckennamen (Standard A, B, C – rechter Winkel bei C) */
  names?: [string, string, string];
  /** Seitenbeschriftung: a, b, c direkt oder nach Rolle zum Winkel bei „at“ */
  sides?: { a?: string; b?: string; c?: string };
  /** Rollen-Beschriftung zum Winkel bei A oder B: Hypotenuse, Ankathete, Gegenkathete (überschreibt sides) */
  roles?: { at: "A" | "B"; hyp?: string; adj?: string; opp?: string };
  /** Winkelbogen bei A oder B (z. B. "α") */
  angle?: { at: "A" | "B"; label: string };
  /** Höhe h auf die Hypotenuse mit Abschnitten p (bei B) und q (bei A) */
  altitude?: { h?: string; p?: string; q?: string };
  /** Quadrate über den Seiten (Satz des Pythagoras), mit Beschriftung */
  squares?: { a?: string; b?: string; c?: string };
  /** Welches Quadrat koralle gefärbt wird (Standard: das Quadrat über c) */
  seek?: "a" | "b" | "c";
  /** Farbe einer hervorgehobenen Seite */
  highlight?: { side: "a" | "b" | "c"; color?: DrawColor };
}

/** Rechtwinkliges Dreieck als figure (Kästchen, y nach unten) – Lage durch rotate/mirror frei wählbar */
export function rightTriangle(spec: RightTriangleSpec): Extract<Content, { t: "figure" }> {
  const [nA, nB, nC] = spec.names ?? ["A", "B", "C"];
  // mathematische Lage: C = (0,0), A = (b,0), B = (0,a) – dann drehen/spiegeln
  const rot = ((spec.rotate ?? 0) * Math.PI) / 180;
  const raw: Pt[] = [[spec.b, 0], [0, spec.a], [0, 0]];
  const turned = raw.map(([x, y]) => {
    const mx = spec.mirror ? -x : x;
    return [mx * Math.cos(rot) - y * Math.sin(rot), mx * Math.sin(rot) + y * Math.cos(rot)] as Pt;
  });
  const foot = footOf(turned[2], turned[0], turned[1]);
  const extra: Pt[] = [];
  const squareOn = (p: Pt, q: Pt, away: Pt): Pt[] => {
    // Quadrat über pq, auf der Seite gegenüber von „away“
    const dx = q[0] - p[0], dy = q[1] - p[1];
    let nx = -dy, ny = dx;
    const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if ((away[0] - mid[0]) * nx + (away[1] - mid[1]) * ny > 0) { nx = -nx; ny = -ny; }
    return [p, q, [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
  };
  const [A, B, C] = turned;
  const squares = spec.squares ? {
    a: squareOn(B, C, A), b: squareOn(C, A, B), c: squareOn(A, B, C),
  } : null;
  if (squares) extra.push(...squares.a, ...squares.b, ...squares.c);
  // in positive Kästchen-Koordinaten mit Rand verschieben, y nach unten
  const all = [...turned, ...extra];
  const minX = Math.min(...all.map((p) => p[0])), maxY = Math.max(...all.map((p) => p[1]));
  const margin = 1.5;
  const map = (p: Pt): Pt => [round(p[0] - minX + margin), round(maxY - p[1] + margin)];
  const width = round(Math.max(...all.map((p) => p[0])) - minX + 2 * margin);
  const height = round(maxY - Math.min(...all.map((p) => p[1])) + 2 * margin);
  const [a, b, c, f] = [map(A), map(B), map(C), map(foot)];

  // Seitenbeschriftung (Seite i von Punkt i zu i+1 im Polygon [A, B, C]: c, a, b)
  const sides = { a: spec.sides?.a, b: spec.sides?.b, c: spec.sides?.c };
  if (spec.roles) {
    const atA = spec.roles.at === "A";
    sides.c = spec.roles.hyp ?? sides.c;
    // Ankathete liegt am Winkel, Gegenkathete gegenüber
    if (atA) { sides.b = spec.roles.adj ?? sides.b; sides.a = spec.roles.opp ?? sides.a; }
    else { sides.a = spec.roles.adj ?? sides.a; sides.b = spec.roles.opp ?? sides.b; }
  }
  const items: FigureItem[] = [];
  if (squares) {
    for (const key of ["a", "b", "c"] as const) {
      const pts = squares[key].map(map);
      items.push({ k: "polygon", points: pts, fill: key === (spec.seek ?? "c") ? "coral" : true, label: spec.squares?.[key] });
    }
  }
  items.push({ k: "polygon", points: [a, b, c], sideLabels: [sides.c ?? null, sides.a ?? null, sides.b ?? null] });
  if (spec.highlight) {
    const seg = { a: [b, c], b: [c, a], c: [a, b] }[spec.highlight.side] as [Pt, Pt];
    items.push({ k: "segment", from: seg[0], to: seg[1], color: spec.highlight.color ?? "coral" });
  }
  items.push({ k: "right-angle", at: c, a, b });
  if (spec.angle) {
    const at = spec.angle.at === "A" ? a : b;
    items.push({ k: "angle", at, a: c, b: spec.angle.at === "A" ? b : a, label: spec.angle.label });
  }
  if (spec.altitude) {
    items.push({ k: "segment", from: c, to: f, dashed: true, label: spec.altitude.h });
    items.push({ k: "right-angle", at: f, a: c, b: a });
    if (spec.altitude.q) items.push({ k: "text", at: labelBeside(a, f, c), text: spec.altitude.q });
    if (spec.altitude.p) items.push({ k: "text", at: labelBeside(f, b, c), text: spec.altitude.p });
  }
  const off = (p: Pt, away: Pt): Pt => { const dx = p[0] - away[0], dy = p[1] - away[1]; const l = Math.hypot(dx, dy) || 1; return [round(p[0] + (dx / l) * 0.8), round(p[1] + (dy / l) * 0.8)]; };
  const center: Pt = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
  items.push({ k: "text", at: off(a, center), text: nA }, { k: "text", at: off(b, center), text: nB }, { k: "text", at: off(c, center), text: nC });
  return { t: "figure", width, height, items };
}

const round = (v: number) => Math.round(v * 100) / 100;

/** Lotfußpunkt von p auf die Gerade durch a und b */
function footOf(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [a[0] + t * dx, a[1] + t * dy];
}

/** Beschriftung einer Strecke pq auf der Seite, die von „away“ abgewandt ist */
function labelBeside(p: Pt, q: Pt, away: Pt): Pt {
  const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((away[0] - mid[0]) * nx + (away[1] - mid[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return [round(mid[0] + nx * 0.7), round(mid[1] + ny * 0.7)];
}

// ---------------------------------------------------------------------------
// Strahlensatzfigur

export interface InterceptSpec {
  /** "V": beide Parallelen auf derselben Seite von Z · "X": die zweite Parallele auf der anderen Seite */
  kind: "V" | "X";
  /** Abstände von Z auf Strahl 1 bis A und A′ bzw. auf Strahl 2 bis B und B′ (Kästchen); B-Werte ergeben sich sonst aus k */
  za: number;
  zaa: number;
  zb: number;
  /** Winkel zwischen den Strahlen in Grad (Standard 35) */
  spread?: number;
  /** Punktnamen (Standard Z, A, A′, B, B′) */
  names?: { z?: string; a?: string; a2?: string; b?: string; b2?: string };
  /** Beschriftung der Abschnitte (Text; der gesuchte bleibt leer oder „x“) */
  labels?: { za?: string; aa?: string; zaa?: string; zb?: string; bb?: string; zbb?: string; ab?: string; aabb?: string };
}

/** Strahlensatzfigur als figure: zwei Strahlen von Z, zwei Parallelen AB und A′B′ (markiert als parallel) */
export function interceptFigure(spec: InterceptSpec): Extract<Content, { t: "figure" }> {
  const n = { z: "Z", a: "A", a2: "A′", b: "B", b2: "B′", ...spec.names };
  const L = spec.labels ?? {};
  const spread = ((spec.spread ?? 35) * Math.PI) / 180;
  const k = spec.zaa / spec.za;
  const zbb = spec.zb * k * (spec.kind === "X" ? -1 : 1);
  const s1 = spec.kind === "X" ? -1 : 1;
  const dir1: Pt = [1, 0], dir2: Pt = [Math.cos(spread), Math.sin(spread)];
  const at = (d: Pt, t: number): Pt => [d[0] * t, d[1] * t];
  const Z: Pt = [0, 0], A = at(dir1, spec.za), A2 = at(dir1, s1 * spec.zaa), B = at(dir2, spec.zb), B2 = at(dir2, zbb);
  const pts = [Z, A, A2, B, B2];
  const minX = Math.min(...pts.map((p) => p[0])), maxY = Math.max(...pts.map((p) => p[1]));
  const m = 1.5;
  const map = (p: Pt): Pt => [round(p[0] - minX + m), round(maxY - p[1] + m)];
  const [z, a, a2, b, b2] = pts.map(map);
  const width = round(Math.max(...pts.map((p) => p[0])) - minX + 2 * m + 1);
  const height = round(maxY - Math.min(...pts.map((p) => p[1])) + 2 * m);
  const far1 = spec.kind === "X" ? a : a2, far2 = spec.kind === "X" ? b : b2;
  const items: FigureItem[] = [
    // Strahlen (bei der X-Figur Geraden durch Z)
    { k: "segment", from: spec.kind === "X" ? a2 : z, to: far1, extend: "ray" },
    { k: "segment", from: spec.kind === "X" ? b2 : z, to: far2, extend: "ray" },
    { k: "segment", from: a, to: b, parallel: 1, label: L.ab, color: "accent" },
    { k: "segment", from: a2, to: b2, parallel: 1, label: L.aabb, color: "accent" },
  ];
  const text = (p: Pt, q: Pt, label: string | undefined, side: number) => {
    if (!label) return;
    const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const l = Math.hypot(dx, dy) || 1;
    items.push({ k: "text", at: [round(mid[0] - (dy / l) * 0.8 * side), round(mid[1] + (dx / l) * 0.8 * side)], text: label });
  };
  text(z, a, L.za, 1);
  if (spec.kind === "V") text(a, a2, L.aa, 1); else text(z, a2, L.zaa, 1);
  if (spec.kind === "V" && L.zaa) text(z, a2, L.zaa, 2.2);
  text(z, b, L.zb, -1);
  if (spec.kind === "V") text(b, b2, L.bb, -1); else text(z, b2, L.zbb, -1);
  if (spec.kind === "V" && L.zbb) text(z, b2, L.zbb, -2.2);
  // Z: bei der V-Figur gegen die Winkelhalbierende, bei der X-Figur senkrecht dazu (sonst läge Z auf der Geraden)
  const bis: Pt = [dir1[0] + dir2[0], -(dir1[1] + dir2[1])];
  const bl = Math.hypot(bis[0], bis[1]) || 1;
  const zOff: Pt = spec.kind === "X" ? [bis[1] / bl, -bis[0] / bl] : [-bis[0] / bl, -bis[1] / bl];
  items.push({ k: "point", at: z }, { k: "text", at: [round(z[0] + zOff[0] * 0.9), round(z[1] + Math.abs(zOff[1]) * 0.9)], text: n.z });
  for (const [p, name, away] of [[a, n.a, b], [a2, n.a2, b2], [b, n.b, a], [b2, n.b2, a2]] as [Pt, string, Pt][]) {
    const dx = p[0] - away[0], dy = p[1] - away[1];
    const l = Math.hypot(dx, dy) || 1;
    items.push({ k: "point", at: p }, { k: "text", at: [round(p[0] + (dx / l) * 0.8), round(p[1] + (dy / l) * 0.8)], text: name });
  }
  return { t: "figure", width, height, items };
}

// ---------------------------------------------------------------------------
// Fingerabdruck (taskKey) beim Hinzufügen von Bildern – siehe ContentKey in types.ts

/**
 * Bild als reiner Zusatz: zählt nicht zum Fingerabdruck (keyAs: []), die Statistik der Aufgabe bleibt erhalten.
 *   content: [keyless(sketchScene(…)), { t: "text", parts: [...] }]
 * Nur für Bilder ohne Lücken, die die Aufgabe nicht unterscheiden (die Zahlen stehen ohnehin im Text).
 */
export function keyless<T extends Content>(node: T): T {
  return { ...node, keyAs: [] };
}

/**
 * Ergänzte oder ersetzte Darstellung: zählt wie die frühere (before), z. B. coord mit neuem Winkelbogen oder sketch statt figure.
 *   keyLike({ ...coord, angles: [...] }, coord)
 */
export function keyLike<T extends Content>(node: T, before: Content | readonly Content[]): T {
  const old = (Array.isArray(before) ? before : [before]) as Content[];
  return { ...node, keyAs: old.flatMap((item) => (item.keyAs ? item.keyAs : [item])) };
}
