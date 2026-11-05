// Körper im Schrägbild (figure-Element k: "solid"): Prisma (stehend/liegend), Pyramide, Zylinder, Kegel, Kugel,
// Halbkugel. Liefert reine Zeichen-Grundelemente in Kästchen-Koordinaten (x nach rechts, y nach UNTEN wie figure):
// Flächen (zum leichten Färben), Kanten (sichtbar/verdeckt = gestrichelt), Hilfslinien (h, r, s) und Beschriftungen.
// Eckige Körper: Schrägbild nach der Karo-Regel (Tiefe unter 45°, halbe Länge), verdeckte Kanten über Flächen-Normalen.
// Runde Körper: Grund- und Deckkreis als flache Ellipse (Schulzeichnung), hintere Hälfte gestrichelt.

import type { Pt, SolidItem } from "@app/src/content/types";

export interface SolidDrawing {
  faces: Pt[][];
  edges: { points: Pt[]; hidden: boolean }[];
  /** Hilfslinien (Höhe, Radius, Mantellinie): Koralle, gestrichelt */
  aux: { points: Pt[] }[];
  /** rechter Winkel an einer Hilfslinie (Ecke, Richtung 1, Richtung 2) */
  right: { at: Pt; a: Pt; b: Pt }[];
  /** alts: Ausweich-Orte entlang der eigenen Linie (Kästchen) – die Darstellung nimmt den ersten freien, wenn der
   *  Standardort eine Kante oder eine andere Beschriftung trifft (nur Darstellung, Aufgabe unverändert) */
  labels: { at: Pt; text: string; anchor: "start" | "middle" | "end"; alts?: SolidLabelAlt[] }[];
}
export type SolidLabelAlt = { at: Pt; anchor: "start" | "middle" | "end" };

/** Ausweich-Orte neben einer Strecke p–q: bei den Anteilen ts, auf der Seite side (±1 in x) mit Abstand d, dann die Gegenseite */
function along(p: Pt, q: Pt, ts: number[], side: 1 | -1, d: number, both = true): SolidLabelAlt[] {
  const at = (t: number, sd: number, dd: number): SolidLabelAlt => ({ at: [p[0] + (q[0] - p[0]) * t + sd * dd, p[1] + (q[1] - p[1]) * t], anchor: sd > 0 ? "start" : "end" });
  return [...ts.map((t) => at(t, side, d)), ...ts.map((t) => at(t, side, d + 0.6)), ...(both ? ts.map((t) => at(t, -side as 1 | -1, d)) : [])];
}
/** Ausweich-Orte unter/über einem Punkt (waagerechte Beschriftung, z. B. a, r) */
function around(c: Pt, dx: number, dy: number): SolidLabelAlt[] {
  return [[-dx, 0], [dx, 0], [0, dy * 0.6], [-dx, dy * 0.6], [dx, dy * 0.6], [0, dy]].map(([x, y]) => ({ at: [c[0] + x, c[1] + y] as Pt, anchor: "middle" as const }));
}
const TS = [0.35, 0.65, 0.25, 0.75, 0.5, 0.15, 0.85];

type V3 = [number, number, number];

/** Karo-Schrägbild: x rechts, y hoch, z nach hinten → Kästchen (y nach unten) */
const project = (at: Pt, [x, y, z]: V3): Pt => [at[0] + x + z / 2, at[1] - y - z / 2];

/** Blickrichtung zum Betrachter (Flächen, deren Normale dorthin zeigt, sind sichtbar) */
const VIEW: V3 = [0.5, 0.5, -1];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mean = (ps: V3[]): V3 => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length) as V3;

/** konvexes Polyeder: Flächen sichtbar/verdeckt, Kanten verdeckt nur, wenn beide Nachbarflächen verdeckt sind */
function polyhedron(at: Pt, vertices: V3[], faces: number[][]): Pick<SolidDrawing, "faces" | "edges"> {
  const center = mean(vertices);
  const visible = faces.map((face) => {
    const ps = face.map((i) => vertices[i]);
    let n = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
    if (dot(n, sub(mean(ps), center)) < 0) n = [-n[0], -n[1], -n[2]];
    return dot(n, VIEW) > 1e-9;
  });
  const edgeFaces = new Map<string, number[]>();
  faces.forEach((face, f) => face.forEach((a, i) => {
    const b = face[(i + 1) % face.length];
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    edgeFaces.set(key, [...(edgeFaces.get(key) ?? []), f]);
  }));
  const edges = [...edgeFaces.entries()].map(([key, fs]) => {
    const [a, b] = key.split("-").map(Number);
    return { points: [project(at, vertices[a]), project(at, vertices[b])], hidden: fs.every((f) => !visible[f]) };
  });
  return { faces: faces.filter((_, f) => visible[f]).map((face) => face.map((i) => project(at, vertices[i]))), edges };
}

/** Ellipse (Grund-/Deckkreis) als Punktliste; von → bis in Grad, 0° = rechts, 90° = vorn (unten im Bild) */
function ellipse(c: Pt, rx: number, ry: number, from: number, to: number, steps = 40): Pt[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)] as Pt;
  });
}

const FLAT = 0.35;

export function drawSolid(item: SolidItem): SolidDrawing {
  const out: SolidDrawing = { faces: [], edges: [], aux: [], right: [], labels: [] };
  const show = new Set(item.show ?? []);
  if (show.has("triangle")) { show.add("h"); show.add("r"); show.add("s"); }
  const L = item.labels ?? {};
  const label = (at: Pt, text: string | undefined, anchor: "start" | "middle" | "end" = "middle", alts?: SolidLabelAlt[]) => { if (text) out.labels.push(alts?.length ? { at, text, anchor, alts } : { at, text, anchor }); };
  const at = item.at;

  if (item.shape === "prism" || item.shape === "pyramid") {
    const n = item.base.length;
    let vertices: V3[];
    let faces: number[][];
    if (item.shape === "prism") {
      const bottom: V3[] = item.lying ? item.base.map(([x, y]) => [x, y, 0] as V3) : item.base.map(([x, z]) => [x, 0, z] as V3);
      const top: V3[] = bottom.map(([x, y, z]) => (item.lying ? [x, y, z + item.h] : [x, y + item.h, z]) as V3);
      vertices = [...bottom, ...top];
      faces = [bottom.map((_, i) => i), top.map((_, i) => n + i), ...bottom.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])];
    } else {
      const bottom: V3[] = item.base.map(([x, z]) => [x, 0, z] as V3);
      const c = mean(bottom);
      const apex: V3 = item.apex ? [item.apex[0], item.h, item.apex[1]] : [c[0], item.h, c[2]];
      vertices = [...bottom, apex];
      faces = [bottom.map((_, i) => i), ...bottom.map((_, i) => [i, (i + 1) % n, n])];
      const foot: V3 = [apex[0], 0, apex[2]];
      if (show.has("h")) {
        out.aux.push({ points: [project(at, apex), project(at, foot)] });
        label([(project(at, apex)[0] + project(at, foot)[0]) / 2 - 0.3, (project(at, apex)[1] + project(at, foot)[1]) / 2], L.h, "end", along(project(at, apex), project(at, foot), TS, -1, 0.3));
      }
      if (show.has("r") || show.has("s")) {
        // Stützdreieck zur RECHTEN Grundkante (größtes x der Kantenmitte): Lotfußpunkt F der Spitze auf die Kante –
        // so stimmt die Seitenhöhe h_s auch bei schiefen Pyramiden, und das Dreieck fällt im Schrägbild nicht zusammen
        let best = 0;
        for (let i = 1; i < n; i++) if (bottom[i][0] + bottom[(i + 1) % n][0] > bottom[best][0] + bottom[(best + 1) % n][0]) best = i;
        const p = bottom[best], q = bottom[(best + 1) % n];
        const e = sub(q, p);
        const t = dot(sub(foot, p), e) / dot(e, e);
        const F: V3 = [p[0] + e[0] * t, 0, p[2] + e[2] * t];
        if (show.has("r")) out.aux.push({ points: [project(at, foot), project(at, F)] });
        if (show.has("s")) { out.aux.push({ points: [project(at, apex), project(at, F)] }); const m = project(at, mean([apex, F])); label([m[0] + 0.35, m[1]], L.hs ?? L.s, "start", along(project(at, apex), project(at, F), TS, 1, 0.35)); }
        // rechter Winkel nur, wenn beide Schenkel gezeichnet sind
        if (show.has("h") && show.has("r")) out.right.push({ at: project(at, foot), a: project(at, apex), b: project(at, F) });
      }
    }
    const drawn = polyhedron(at, vertices, faces);
    out.faces.push(...drawn.faces);
    out.edges.push(...drawn.edges);
    // Beschriftung: a an der vorderen Grundkante, h an einer vorderen Seitenkante (Prisma)
    const p0 = project(at, vertices[0]), p1 = project(at, vertices[1]);
    label([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 0.7], L.a, "middle", [0.35, 0.65, 0.25, 0.75].map((t): SolidLabelAlt => ({ at: [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + 0.7], anchor: "middle" })).concat(around([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 0.7], 0, 0.8).slice(2)));
    if (item.shape === "prism") {
      const q = project(at, vertices[n]);
      label([p0[0] - 0.4, (p0[1] + q[1]) / 2], L.h, "end", along(p0, q, TS, -1, 0.4, false));
    }
    return out;
  }

  const r = item.r;
  const ry = r * FLAT;
  if (item.shape === "cylinder") {
    const top: Pt = [at[0], at[1] - item.h];
    out.faces.push([...ellipse(at, r, ry, 0, 180), ...ellipse(top, r, ry, 180, 0)]);
    out.edges.push({ points: ellipse(at, r, ry, 0, 180), hidden: false }, { points: ellipse(at, r, ry, 180, 360), hidden: true });
    if (item.top === "hidden") out.edges.push({ points: ellipse(top, r, ry, 0, 180), hidden: false }, { points: ellipse(top, r, ry, 180, 360), hidden: true });
    else out.edges.push({ points: ellipse(top, r, ry, 0, 360, 60), hidden: false });
    out.edges.push({ points: [[at[0] - r, at[1]], [top[0] - r, top[1]]], hidden: false }, { points: [[at[0] + r, at[1]], [top[0] + r, top[1]]], hidden: false });
    if (show.has("h")) { out.aux.push({ points: [top, at] }); label([at[0] + 0.3, at[1] - item.h / 2], L.h, "start", along(at, top, TS, 1, 0.3)); }
    else label([at[0] + r + 0.3, at[1] - item.h / 2], L.h, "start", along([at[0] + r, at[1]], [top[0] + r, top[1]], TS, 1, 0.3, false));
    if (show.has("r")) out.aux.push({ points: [at, [at[0] + r, at[1]]] });
    label([at[0] + r * 0.55, at[1] + ry + 0.55], L.r, "middle", around([at[0] + r * 0.55, at[1] + ry + 0.55], r * 0.2, 0.7));
    if (L.d) { out.aux.push({ points: [[at[0] - r, at[1]], [at[0] + r, at[1]]] }); label([at[0], at[1] + ry + 0.7], L.d); }
    return out;
  }
  if (item.shape === "cone") {
    const dir = item.flip ? -1 : 1;
    const apex: Pt = [at[0], at[1] - dir * item.h];
    // Tangentenpunkte von der Spitze an die Grundellipse
    const p = -dir * item.h / ry;
    const tx = r * Math.sqrt(Math.max(0, 1 - 1 / (p * p))), ty = ry / p;
    const left: Pt = [at[0] - tx, at[1] + ty], right: Pt = [at[0] + tx, at[1] + ty];
    const tAngle = (Math.atan2(ty / ry, tx / r) * 180) / Math.PI; // Winkel des rechten Tangentenpunkts
    // sichtbar: bei Spitze oben der vordere Bogen zwischen den Tangentenpunkten, bei Spitze unten der ganze Grundkreis
    if (item.flip) out.edges.push({ points: ellipse(at, r, ry, 0, 360, 60), hidden: false });
    else {
      out.edges.push({ points: ellipse(at, r, ry, tAngle, 180 - tAngle), hidden: false });
      out.edges.push({ points: ellipse(at, r, ry, 180 - tAngle, 360 + tAngle), hidden: true });
    }
    out.faces.push([apex, ...ellipse(at, r, ry, tAngle, 180 - tAngle).reverse()]);
    out.edges.push({ points: [left, apex], hidden: false }, { points: [right, apex], hidden: false });
    if (show.has("h")) { out.aux.push({ points: [apex, at] }); label([at[0] - 0.3, (at[1] + apex[1]) / 2], L.h, "end", along(apex, at, TS, -1, 0.3)); }
    if (show.has("r")) out.aux.push({ points: [at, [at[0] + r, at[1]]] });
    if (show.has("s")) out.aux.push({ points: [apex, [at[0] + r, at[1]]] });
    if (show.has("h") && show.has("r")) out.right.push({ at, a: apex, b: [at[0] + r, at[1]] });
    const rAt: Pt = [at[0] + r * 0.55, at[1] + (item.flip ? -ry - 0.5 : ry + 0.55)];
    label(rAt, L.r, "middle", around(rAt, r * 0.2, item.flip ? -0.7 : 0.7));
    // Durchmesser: Hilfslinie quer durch die Grundfläche, Maß unter dem Grundkreis
    if (L.d) { out.aux.push({ points: [[at[0] - r, at[1]], [at[0] + r, at[1]]] }); label([at[0], at[1] + (item.flip ? -ry - 0.5 : ry + 0.7)], L.d); }
    label([(apex[0] + at[0] + r) / 2 + 0.4, (apex[1] + at[1]) / 2], L.s, "start", along(apex, [at[0] + r, at[1]], TS, 1, 0.4, false));
    // h ohne Hilfslinie: neben der linken Mantellinie
    if (!show.has("h")) label([(left[0] + apex[0]) / 2 - 0.5, (left[1] + apex[1]) / 2], L.h, "end", along(left, apex, TS, -1, 0.5, false));
    return out;
  }
  // Kugel / Halbkugel
  if (item.shape === "sphere") {
    out.faces.push(ellipse(at, r, r, 0, 360, 72));
    out.edges.push({ points: ellipse(at, r, r, 0, 360, 72), hidden: false });
    out.edges.push({ points: ellipse(at, r, ry, 0, 180), hidden: false }, { points: ellipse(at, r, ry, 180, 360), hidden: true });
  } else {
    const dir = item.flip ? 1 : -1; // Kuppel nach oben (Standard) bzw. unten
    const dome = ellipse(at, r, r, dir < 0 ? 180 : 0, dir < 0 ? 360 : 180, 48);
    out.faces.push([...dome, ...ellipse(at, r, ry, 0, 180)]);
    out.edges.push({ points: dome, hidden: false });
    if (item.flip) out.edges.push({ points: ellipse(at, r, ry, 0, 360, 60), hidden: false });
    else out.edges.push({ points: ellipse(at, r, ry, 0, 180), hidden: false }, { points: ellipse(at, r, ry, 180, 360), hidden: true });
  }
  if (show.has("r")) out.aux.push({ points: [at, [at[0] + r, at[1]]] });
  if (L.d) { out.aux.push({ points: [[at[0] - r, at[1]], [at[0] + r, at[1]]] }); label([at[0], at[1] + ry + 0.7], L.d); }
  // Ausweichorte: um den Standardort, dann rechts neben dem Körper auf Höhe des Radius (kleine Kugel/Halbkugel)
  label([at[0] + r * 0.55, at[1] - ry - 0.45], L.r, "middle", [...around([at[0] + r * 0.55, at[1] - ry - 0.45], r * 0.2, -0.6),
    { at: [at[0] + r + 0.3, at[1]], anchor: "start" }, { at: [at[0] + r + 0.3, at[1] + 0.4], anchor: "start" }, { at: [at[0] + r + 0.3, at[1] - 0.4], anchor: "start" }]);
  return out;
}

/** alle Punkte (für die Ausdehnung der Zeichnung) */
export function solidPoints(item: SolidItem): Pt[] {
  const d = drawSolid(item);
  return [...d.edges.flatMap((e) => e.points), ...d.labels.map((l) => l.at)];
}
