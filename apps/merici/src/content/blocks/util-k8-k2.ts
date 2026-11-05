// Helfer für Klasse 8, Kapitel 2 (Flächen und Volumen): Bausteine, Figuren (Dreiecke, Vierecke, Höhen), Figuren
// verschieben/drehen/einpassen, Kästchenpapier, Prismen im Schrägbild (auch nicht konvexe Grundflächen: L-Form, Nut),
// konvexe Körper (Pyramidenstumpf) und Prismennetze.
// Schrägbild wie src/content/solids.ts: Tiefe unter 45°, halbe Länge (1 Kästchen Tiefe = halbe Kästchendiagonale).
// Verdeckte Kanten werden hier je Kantenstück über einen Sichtstrahl bestimmt – so stimmen sie auch bei L-förmigen
// Grundflächen, bei denen die Flächennormalen allein nicht reichen.

import { formatNumber } from "../check";
import { solidPoints } from "@schule/luecken/src/content/solids";
import type { BlockDef, Content, DrawColor, FigureItem, Level, Pt, Rng, Step, Task, WorkedLine } from "../types";
import { chance, choice, clean, matchNode, mk, multiChoice, num, pick, randInt, sample, sel, shuffle, text } from "./util-k4";

export { chance, choice, clean, matchNode, mk, multiChoice, num, pick, randInt, sample, sel, shuffle, text };

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export type Gen = (level: Level, rng: Rng) => Draft;

export const ALL: Level[] = [1, 2, 3];
export const block = (id: string, generate: Gen, levels: Level[] = ALL): BlockDef => ({ id, levels, generate });

/** Zahl deutsch (Komma, schmales Leerzeichen ab 10 000), ohne Gleitkomma-Reste */
export const fmt = (v: number) => formatNumber(clean(v));
/** „3,5 cm“ */
export const u = (v: number, unit: string) => `${fmt(v)} ${unit}`;
/** Geldbetrag „12,50 €“ */
export const euro = (v: number) => `${(Math.round(v * 100) / 100).toFixed(2).replace(".", ",")} €`;

export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Aylin", "Noah", "Greta", "Mats", "Yusuf", "Lina", "Ben", "Karla", "Levi", "Nele"];

/** Zeile im ausführlichen Lösungsweg */
export const W = (title: string, textLine: string, calc?: string[]): WorkedLine => (calc ? { title, text: textLine, calc } : { title, text: textLine });

/** Schritt mit optionalem ausführlichem Lösungsweg */
export function st(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step {
  return worked && worked.length >= 2 ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation };
}

/** zufällige Dezimalzahl mit `digits` Nachkommastellen in [lo, hi], nicht ganzzahlig (sofern möglich) */
export function dec(rng: Rng, lo: number, hi: number, digits = 1): number {
  const f = 10 ** digits;
  for (let i = 0; i < 20; i++) {
    const v = randInt(rng, Math.round(lo * f), Math.round(hi * f)) / f;
    if (!Number.isInteger(v)) return clean(v);
  }
  return clean(randInt(rng, Math.round(lo * f), Math.round(hi * f)) / f);
}

/** ganze Zahl ≠ ausgeschlossene Werte */
export function intNot(rng: Rng, lo: number, hi: number, not: number[]): number {
  for (let i = 0; i < 50; i++) { const v = randInt(rng, lo, hi); if (!not.includes(v)) return v; }
  return lo;
}

/** wiederholt einen Generator, bis die Bedingung gilt */
export function retry<T>(make: () => T, ok: (value: T) => boolean, tries = 200): T {
  let value = make();
  for (let i = 0; i < tries && !ok(value); i++) value = make();
  return value;
}

/** Einfachauswahl mit fester Optionsliste und gezielten Hinweisen je falscher Option (Reihenfolge gemischt) */
export function choiceWith(rng: Rng, correct: string, wrong: { option: string; message: string }[], cardsFor?: (option: string) => Content): Content {
  const options = shuffle(rng, [correct, ...wrong.map((w) => w.option)]);
  const node: Extract<Content, { t: "choice" }> = {
    t: "choice",
    options,
    answer: [options.indexOf(correct)],
    mistakes: wrong.map((w) => ({ option: options.indexOf(w.option), message: w.message })),
  };
  if (cardsFor) node.cards = options.map(cardsFor);
  return node;
}

/** Mehrfachauswahl mit Hinweisen: falsch gewählte (message) bzw. vergessene richtige (forgot) Optionen */
export function multiWith(rng: Rng, items: { option: string; correct: boolean; message?: string; card?: Content }[], keepOrder = false): Content {
  const list = keepOrder ? items : shuffle(rng, items);
  const node: Extract<Content, { t: "choice" }> = {
    t: "choice",
    options: list.map((i) => i.option),
    answer: list.flatMap((i, index) => (i.correct ? [index] : [])),
    multiple: true,
  };
  const mistakes = list.flatMap((i, index) => (i.message ? [{ option: index, message: i.message }] : []));
  if (mistakes.length) node.mistakes = mistakes;
  if (list.every((i) => i.card)) node.cards = list.map((i) => i.card!);
  return node;
}

// ---------------------------------------------------------------------------
// Ebene Geometrie (Kästchen-Koordinaten, y nach UNTEN wie figure)

export const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
export const subP = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
export const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
export const dist = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const centroid = (ps: readonly Pt[]): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
const r3 = (v: number) => Math.round(v * 1000) / 1000;
export const rp = (p: Pt): Pt => [r3(p[0]), r3(p[1])];

/** Lotfußpunkt von p auf die Gerade durch a und b; t = Lage (0 = a, 1 = b) */
export function foot(p: Pt, a: Pt, b: Pt): { at: Pt; t: number } {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return { at: [a[0] + t * dx, a[1] + t * dy], t };
}

export function shoelace(points: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}

/** Punkt echt innerhalb des Vielecks (Strahlverfahren) */
export function insidePoly(points: readonly Pt[], [px, py]: Pt): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Abstand eines Punkts zum Rand des Vielecks */
function distToBoundary(points: readonly Pt[], p: Pt): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const f = foot(p, a, b);
    const t = Math.max(0, Math.min(1, f.t));
    best = Math.min(best, dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]));
  }
  return best;
}

// ---------------------------------------------------------------------------
// Figuren-Elemente verschieben, drehen, einpassen

/** alle Punkte eines Elements (für die Ausdehnung) */
export function itemPts(item: FigureItem): Pt[] {
  switch (item.k) {
    case "segment": return [item.from, item.to];
    case "circle": return [[item.center[0] - item.r, item.center[1] - item.r], [item.center[0] + item.r, item.center[1] + item.r]];
    case "arc": return [item.center];
    case "angle": return [item.at];
    case "polygon": return item.points;
    case "point": return [item.at];
    case "right-angle": return [item.at];
    case "text": return [[item.at[0] - 0.4, item.at[1] - 0.4], [item.at[0] + 0.4, item.at[1] + 0.4]];
    case "solid": return solidPoints(item);
    case "cuboid": return [item.at, [item.at[0] + item.a + item.b / 2, item.at[1] - item.c - item.b / 2]];
    default: return [];
  }
}

/** Element mit einer Punktabbildung (Drehung/Verschiebung) abbilden; Körper nur verschieben */
export function mapItem(item: FigureItem, f: (p: Pt) => Pt): FigureItem {
  switch (item.k) {
    case "segment": return { ...item, from: rp(f(item.from)), to: rp(f(item.to)) };
    case "circle": return { ...item, center: rp(f(item.center)) };
    case "arc": return { ...item, center: rp(f(item.center)) };
    case "angle": return { ...item, at: rp(f(item.at)), a: rp(f(item.a)), b: rp(f(item.b)) };
    case "polygon": return { ...item, points: item.points.map((p) => rp(f(p))) };
    case "point": return { ...item, at: rp(f(item.at)) };
    case "right-angle": return { ...item, at: rp(f(item.at)), a: rp(f(item.a)), b: rp(f(item.b)) };
    case "text": return { ...item, at: rp(f(item.at)) };
    case "solid": return { ...item, at: rp(f(item.at)) } as FigureItem;
    case "cuboid": return { ...item, at: rp(f(item.at)) };
    default: return item;
  }
}

export const rotatePt = (p: Pt, deg: number, c: Pt = [0, 0]): Pt => {
  const a = (deg * Math.PI) / 180;
  const x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
};

/** Zeichnung einpassen: verschieben auf Rand `margin`; bei grid ganzzahlig (Gitterpunkte bleiben Gitterpunkte).
 *  Alle Beschriftungen (Text-Elemente, Seiten- und Streckenbeschriftungen) werden dabei neu gesetzt: pixelgenau für die
 *  Darstellung (560 px Breite, Schrift 18 px), ohne Überdeckung mit anderen Beschriftungen und Linien und näher an der
 *  eigenen Strecke als an jeder anderen; der Rahmen wird so groß, dass keine Beschriftung abgeschnitten wird. */
export function fit(items: FigureItem[], opts: { margin?: number; grid?: boolean; tool?: "geodreieck"; keepLabels?: boolean; relabel?: boolean; /** Name für ausweichende Höhenmaße (Standard „h“; bei Prismen z. B. „Dreieckshöhe“, weil h dort die Prismenhöhe ist) */ hName?: string } = {}): Extract<Content, { t: "figure" }> {
  // Standard: altes Verhalten (nur verschieben, Beschriftungen unverändert) – das Neusetzen nur auf Wunsch (relabel)
  if (!opts.relabel || opts.keepLabels) return fitPlain(items, opts);
  const m = opts.margin ?? 1.2;
  const plain: FigureItem[] = [];
  const texts: { text: string; at: Pt }[] = [];
  const sides: { text: string; p: Pt; q: Pt; away: Pt | null; aux?: boolean }[] = [];
  for (const it of items) {
    if (opts.keepLabels) { plain.push(it); continue; }
    if (it.k === "text") { texts.push({ text: it.text, at: it.at }); continue; }
    if (it.k === "polygon" && (it.sideLabels?.some(Boolean) || it.label)) {
      const c = centroid(it.points);
      if (it.label) texts.push({ text: it.label, at: c });
      (it.sideLabels ?? []).forEach((t, i) => { if (t) sides.push({ text: t, p: it.points[i], q: it.points[(i + 1) % it.points.length], away: c }); });
      const { sideLabels: _s, label: _pl, ...rest } = it;
      void _s; void _pl;
      plain.push(rest as FigureItem);
      continue;
    }
    if (it.k === "segment" && it.label && !it.extend) {
      // Hilfslinien-Maß (Höhe mit Zahl und Einheit) – gehört in die Fläche
      sides.push({ text: it.label, p: it.from, q: it.to, away: null, aux: it.color === "accent" && /^(h\S* = )?[\d,]+ \S+$/.test(it.label) });
      const { label: _l, ...rest } = it;
      void _l;
      plain.push(rest as FigureItem);
      continue;
    }
    plain.push(it);
  }
  const pts = plain.flatMap(itemPts);
  const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
  const maxX = Math.max(...pts.map((p) => p[0])), maxY = Math.max(...pts.map((p) => p[1]));
  // Maßstab wie in der Darstellung (figureFrame): Pixel je Kästchen
  const uOf = (w: number, h: number) => Math.max(8, Math.min(44, Math.min(508 / Math.max(1, w), 408 / Math.max(1, h))));
  let u = uOf(maxX - minX + 2 * m + 1, maxY - minY + 2 * m + 1) * 0.95;
  const FS = 18;
  const size = (t: string): Pt => [(t.length * FS * 0.6 + 6) / u, (FS + 4) / u];
  // Hindernisse: Linien (auch Karolinien) und schon gesetzte Beschriftungen
  const segs: [Pt, Pt][] = [];
  const dashedSegs: [Pt, Pt][] = [];
  for (const it of plain) {
    if (it.k === "segment") (it.dashed ? dashedSegs : segs).push([it.from, it.to]);
    if (it.k === "polygon") it.points.forEach((p, i) => segs.push([p, it.points[(i + 1) % it.points.length]]));
  }
  if (opts.grid) {
    for (let x = Math.floor(minX) - 1; x <= Math.ceil(maxX) + 1; x++) segs.push([[x, minY - 2], [x, maxY + 2]]);
    for (let y = Math.floor(minY) - 1; y <= Math.ceil(maxY) + 1; y++) segs.push([[minX - 2, y], [maxX + 2, y]]);
  }
  const boxAt = (c: Pt, t: string) => { const [w, h] = size(t); return { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 }; };
  const placed: ReturnType<typeof boxAt>[] = [];
  const out: FigureItem[] = [];
  // Beschriftungen dürfen auf keiner Linie liegen – gestrichelte (verdeckte) Kanten zählen wie sichtbare
  const hitsLine = (b: ReturnType<typeof boxAt>) => segs.filter(([p, q]) => segHitsBox(p, q, b)).length + dashedSegs.filter(([p, q]) => segHitsBox(p, q, b)).length;
  const hitsText = (b: ReturnType<typeof boxAt>) => placed.filter((o) => boxesHit(o, b)).length;
  // sichtbare (durchgezogene) Linien: Seiten der Vielecke und nicht gestrichelte Strecken – mit ihnen darf ein Maß
  // nicht verwechselt werden
  const visLines: [Pt, Pt][] = [];
  for (const it of plain) {
    if (it.k === "segment" && !it.dashed) visLines.push([it.from, it.to]);
    if (it.k === "polygon") it.points.forEach((p, i) => visLines.push([p, it.points[(i + 1) % it.points.length]]));
  }
  const choose = (text: string, cands: Pt[], own?: [Pt, Pt], inPoly?: Pt[], dry = false) => {
    let best = cands[0], bestScore = Infinity, bestInside = true;
    cands.forEach((c, i) => {
      const b = boxAt(c, text);
      let score = hitsText(b) * 100 + hitsLine(b) * 25 + i * 0.01;
      let inside = true;
      if (inPoly) {
        // Hilfslinien-Maß (Höhe) gehört IN die Fläche, nicht außen an eine Seite
        const corners: Pt[] = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1], c];
        inside = corners.every((q) => insidePoly(inPoly, q));
        if (!inside) score += 30;
      }
      if (own) {
        // näher an der eigenen Strecke als an jeder anderen Linie
        const dOwn = segDist(c, own[0], own[1]);
        // verwechselbar sind andere beschriftete Strecken und alle sichtbaren Kanten
        // im Inneren der eigenen Fläche genügen die beschrifteten Strecken (Schenkel ohne Maß sind nicht verwechselbar)
        // Hilfslinien-Maße (inPoly): an JEDER anderen Linie messen, auch an gestrichelten und unbeschrifteten
        const other = [...sides.map((o) => [o.p, o.q] as [Pt, Pt]), ...(inPoly ? [...visLines, ...dashedSegs] : visLines)].filter(([p, q]) => !(samePt(p, own[0]) && samePt(q, own[1])) && !(samePt(p, own[1]) && samePt(q, own[0])));
        const dOther = Math.min(Infinity, ...other.map(([p, q]) => segDist(c, p, q)));
        // eindeutig zuzuordnen: deutlich näher an der eigenen Strecke
        if (dOther < dOwn - 1e-6) score += 40;
        else if (dOther < dOwn + 0.4) score += 12;
        // kurze Namen (Liniennummern, Buchstaben) brauchen deutlich Abstand zu fremden Linien
        if (text.length <= 2 && dOther < dOwn + 0.7) score += 15;
        // nah an der eigenen Strecke bleiben
        score += Math.min(5, Math.max(0, dOwn * u - 30) / 30);
      }
      if (score < bestScore) { bestScore = score; best = c; bestInside = inside; }
    });
    if (dry) return bestInside && bestScore < 20;
    if (inPoly) { const st = ((globalThis as { __k8AuxStat?: Record<string, number> }).__k8AuxStat ??= {}); const key = bestInside ? "innen" : /=/.test(text) ? "h =" : "aussen"; st[key] = (st[key] ?? 0) + 1; }
    placed.push(boxAt(best, text));
    out.push({ k: "text", at: rp(best), text });
    return true;
  };
  const ring = (at: Pt, t: string): Pt[] => {
    const [w, h] = size(t);
    const dirs: Pt[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7], [0.9, 0.4], [-0.9, 0.4], [0.9, -0.4], [-0.9, -0.4]];
    return [at, ...[6, 12, 20, 30, 42, 58, 76].map((r) => r / u).flatMap((r) => dirs.map(([dx, dy]) => [at[0] + dx * (r + (Math.abs(dx) * w) / 3), at[1] + dy * (r + (Math.abs(dy) * h) / 3)] as Pt))];
  };
  for (const t of texts) choose(t.text, ring(t.at, t.text));
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  // Hilfslinien-Maße zuerst (sie haben den wenigsten Platz)
  const ordered = [...sides.filter((x) => x.aux), ...sides.filter((x) => !x.aux)];
  const polys = plain.filter((it): it is Extract<FigureItem, { k: "polygon" }> => it.k === "polygon" && it.points.length >= 3);
  for (const sd of ordered) {
    const [w, h] = size(sd.text);
    const dx = sd.q[0] - sd.p[0], dy = sd.q[1] - sd.p[1];
    const L = Math.hypot(dx, dy) || 1;
    let nx = -dy / L, ny = dx / L;
    const away = sd.away ?? [cx, cy];
    const m0 = mid(sd.p, sd.q);
    if ((away[0] - m0[0]) * nx + (away[1] - m0[1]) * ny > 0) { nx = -nx; ny = -ny; }
    // Abstand so, dass die Box die Strecke gerade nicht berührt
    const ext = (Math.abs(nx) * w) / 2 + (Math.abs(ny) * h) / 2 + 5 / u;
    const cands: Pt[] = [];
    // kurze Namen (Liniennummern) zuerst hinter dem Linienende – dort sind sie am eindeutigsten
    if (sd.text.length <= 2 && !sd.away) {
      const along = (Math.abs(dx / L) * w) / 2 + (Math.abs(dy / L) * h) / 2 + 5 / u;
      cands.push([sd.q[0] + (dx / L) * along, sd.q[1] + (dy / L) * along], [sd.p[0] - (dx / L) * along, sd.p[1] - (dy / L) * along]);
    }
    // Maße mittig an der Seite (nicht an den Ecken, sonst wirken sie wie Maße der Nachbarseite)
    const offs = sd.aux ? [ext - 2 / u, ext + 3 / u, ext + 10 / u] : [ext, ext + 8 / u, ext + 20 / u, ext + 36 / u];
    const ts = sd.aux ? [0.5, 0.4, 0.6, 0.45, 0.55, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.82, 0.88] : [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78];
    for (const e of offs) for (const k of [1, -1]) for (const t of ts) {
      const at: Pt = [sd.p[0] + dx * t, sd.p[1] + dy * t];
      cands.push([at[0] + nx * k * e, at[1] + ny * k * e]);
    }
    // Fläche, in der die Hilfslinie liegt (kleinste, die ihre Mitte enthält)
    const inPoly = sd.aux ? polys.filter((pg) => insidePoly(pg.points, m0)).sort((a, b) => shoelace(a.points) - shoelace(b.points))[0]?.points : undefined;
    // passt das Höhenmaß nicht sauber in die Fläche (spitze Dreiecke), wird es als „h = …“ geschrieben – dann ist es
    // auch außerhalb eindeutig
    if (inPoly && !/=/.test(sd.text) && !choose(sd.text, cands, [sd.p, sd.q], inPoly, true)) {
      const hn = opts.hName ?? "h";
      const t2 = hn.length > 3 ? `${hn} ${sd.text}` : `${hn} = ${sd.text}`;
      // Generatoren können bei einem Ausweichen neu würfeln (Zähler)
      const g = globalThis as { __k8Fallback?: number };
      g.__k8Fallback = (g.__k8Fallback ?? 0) + 1;
      const [w2, h2] = size(t2);
      const ext2 = (Math.abs(nx) * w2) / 2 + (Math.abs(ny) * h2) / 2 + 5 / u;
      const c2: Pt[] = [];
      for (const e of [ext2, ext2 + 8 / u, ext2 + 20 / u, ext2 + 36 / u, ext2 + 56 / u]) for (const k of [1, -1]) for (const t of ts) { const at: Pt = [sd.p[0] + dx * t, sd.p[1] + dy * t]; c2.push([at[0] + nx * k * e, at[1] + ny * k * e]); }
      // „h = …“ ist durch den Namen eindeutig – hier zählt nur, dass nichts überdeckt wird (nah an der Höhe zuerst)
      choose(t2, c2);
      const st = ((globalThis as { __k8AuxStat?: Record<string, number> }).__k8AuxStat ??= {}); st["h ="] = (st["h ="] ?? 0) + 1;
    } else choose(sd.text, cands, [sd.p, sd.q], inPoly);
  }
  const all = [...plain, ...out];
  // Rahmen inklusive Textboxen
  let x0 = minX, y0 = minY, x1 = maxX, y1 = maxY;
  for (const it of out) if (it.k === "text") { const b = boxAt(it.at, it.text); x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1); }
  let dxs = m - x0, dys = m - y0;
  if (opts.grid) { dxs = Math.ceil(dxs); dys = Math.ceil(dys); }
  const moved = all.map((item) => mapItem(item, (p) => [p[0] + dxs, p[1] + dys]));
  let width = r3(x1 + dxs + m), height = r3(y1 + dys + m);
  if (opts.grid) { width = Math.ceil(width); height = Math.ceil(height); }
  void u;
  const res: Extract<Content, { t: "figure" }> = { t: "figure", width, height, items: moved };
  if (opts.grid) res.grid = true;
  if (opts.tool) res.tool = opts.tool;
  return res;
}

/** Zeichnung einpassen ohne Neusetzen der Beschriftungen (bisheriges Verhalten) */
function fitPlain(items: FigureItem[], opts: { margin?: number; grid?: boolean; tool?: "geodreieck" }): Extract<Content, { t: "figure" }> {
  const m = opts.margin ?? 1.2;
  const pts = items.flatMap(itemPts);
  const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
  const maxX = Math.max(...pts.map((p) => p[0])), maxY = Math.max(...pts.map((p) => p[1]));
  let dx = m - minX, dy = m - minY;
  if (opts.grid) { dx = Math.round(dx); dy = Math.round(dy); }
  const moved = items.map((item) => mapItem(item, (p) => [p[0] + dx, p[1] + dy]));
  let width = r3(maxX + dx + m), height = r3(maxY + dy + m);
  if (opts.grid) { width = Math.ceil(width); height = Math.ceil(height); }
  const out: Extract<Content, { t: "figure" }> = { t: "figure", width, height, items: moved };
  if (opts.grid) out.grid = true;
  if (opts.tool) out.tool = opts.tool;
  return out;
}

const samePt = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/** Eckennamen außen an die Ecken (weg vom Schwerpunkt) */
export function vertexNames(points: readonly Pt[], names: readonly string[], d = 0.75): FigureItem[] {
  const c = centroid(points);
  return points.map((p, i) => {
    const v = subP(p, c);
    const l = Math.hypot(v[0], v[1]) || 1;
    return { k: "text", at: rp([p[0] + (v[0] / l) * d, p[1] + (v[1] / l) * d]), text: names[i] } as FigureItem;
  });
}

/** Text neben einer Strecke pq, auf der von `away` abgewandten Seite */
export function besideLabel(p: Pt, q: Pt, away: Pt, label: string, d = 0.7): FigureItem {
  const m = mid(p, q);
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((away[0] - m[0]) * nx + (away[1] - m[1]) * ny > 0) { nx = -nx; ny = -ny; }
  const extra = Math.abs(nx) * label.length * 0.12;
  return { k: "text", at: rp([m[0] + nx * (d + extra), m[1] + ny * (d + 0.05)]), text: label };
}

/**
 * Höhe von `apex` auf die Gerade durch p und q: gestrichelt, rechter Winkel am Fußpunkt; liegt der Fußpunkt außerhalb
 * der Strecke, wird die Grundseite gestrichelt verlängert.
 */
export function heightItems(apex: Pt, p: Pt, q: Pt, opts: { label?: string; color?: DrawColor; mark?: boolean; solid?: boolean } = {}): FigureItem[] {
  const f = foot(apex, p, q);
  const items: FigureItem[] = [];
  // Verlängerung der Grundseite: dünn grau (nicht gestrichelt – sonst liest sie sich als Fortsetzung einer Hilfslinie)
  if (f.t < -1e-6) items.push({ k: "segment", from: rp(p), to: rp(f.at), color: "muted" });
  if (f.t > 1 + 1e-6) items.push({ k: "segment", from: rp(q), to: rp(f.at), color: "muted" });
  // Hilfslinie: Akzentfarbe (in Schrägbildern durchgezogen, damit sie nicht wie eine verdeckte Kante aussieht)
  const seg: FigureItem = { k: "segment", from: rp(apex), to: rp(f.at), color: opts.color ?? "accent" };
  if (!opts.solid) seg.dashed = true;
  if (opts.label) seg.label = opts.label;
  items.push(seg);
  if (opts.mark !== false) {
    const other = dist(f.at, p) > dist(f.at, q) ? p : q;
    items.push({ k: "right-angle", at: rp(f.at), a: rp(apex), b: rp(other) });
  }
  return items;
}

/** Höhe als eigene Beschriftung (Text) neben der Höhenstrecke – links bzw. rechts, je nachdem wo Platz ist */
export function heightLabel(apex: Pt, p: Pt, q: Pt, label: string, away?: Pt): FigureItem {
  const f = foot(apex, p, q).at;
  return besideLabel(apex, f, away ?? mid(p, q), label, 0.6);
}

// ---------------------------------------------------------------------------
// Kästchenpapier

/** Kästchenpapier mit Vielecken (Gitterpunkte), Rand 1 Kästchen */
export function gridOf(polys: { points: Pt[]; label?: string }[], opts: { caption?: string; lines?: { from: Pt; to: Pt; dashed?: boolean; color?: DrawColor; label?: string }[]; margin?: number } = {}): Content {
  const m = opts.margin ?? 1;
  const pts = [...polys.flatMap((p) => p.points), ...(opts.lines ?? []).flatMap((l) => [l.from, l.to])];
  const minX = Math.floor(Math.min(...pts.map((p) => p[0]))), minY = Math.floor(Math.min(...pts.map((p) => p[1])));
  const maxX = Math.ceil(Math.max(...pts.map((p) => p[0]))), maxY = Math.ceil(Math.max(...pts.map((p) => p[1])));
  const sh = (p: Pt): Pt => rp([p[0] - minX + m, p[1] - minY + m]);
  const node: Extract<Content, { t: "grid" }> = {
    t: "grid",
    cols: maxX - minX + 2 * m,
    rows: maxY - minY + 2 * m,
    polygons: polys.map((p) => (p.label ? { points: p.points.map(sh), label: p.label } : { points: p.points.map(sh) })),
  };
  if (opts.lines?.length) node.lines = opts.lines.map((l) => ({ ...l, from: sh(l.from), to: sh(l.to) }));
  if (opts.caption) node.caption = opts.caption;
  return node;
}

// ---------------------------------------------------------------------------
// Körper im Schrägbild

export type V3 = [number, number, number];

/** Schrägbild-Projektion: x rechts, y hoch, z nach hinten → Kästchen (y nach unten); dx/dy = Versatz je Tiefeneinheit */
export interface Projection { dx: number; dy: number }
export const KARO: Projection = { dx: 0.5, dy: 0.5 };
export const proj = (pr: Projection, [x, y, z]: V3, at: Pt = [0, 0]): Pt => rp([at[0] + x + pr.dx * z, at[1] - y - pr.dy * z]);

export interface SolidOpts {
  at?: Pt;
  projection?: Projection;
  /** Grundflächen leicht färben (sichtbare) */
  fillBase?: boolean | DrawColor;
  /** alle sichtbaren Flächen leicht färben */
  fillFaces?: boolean;
  /** Farbe der Kanten */
  color?: DrawColor;
  /** Fehler-Zeichnung: verdeckte Kanten durchgezogen zeichnen (Index der Kante in hiddenEdges oder "all") */
  solidHidden?: "all" | number;
}

export interface SolidOut {
  items: FigureItem[];
  /** 3D → Kästchen */
  P: (v: V3) => Pt;
  /** Mittelpunkt der Zeichnung (für Beschriftungen nach außen) */
  center: Pt;
  /** Kanten mit Sichtbarkeit (3D-Endpunkte) */
  edges: { a: V3; b: V3; pieces: { from: Pt; to: Pt; hidden: boolean }[] }[];
}

/** Schnittparameter der Strecke p + t·d (t ∈ [0, 1]) mit den Kanten des Vielecks */
function crossings(poly: readonly Pt[], p: Pt, d: Pt): number[] {
  const out: number[] = [0, 1];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const e: Pt = [b[0] - a[0], b[1] - a[1]];
    const den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-12) continue;
    const w: Pt = [a[0] - p[0], a[1] - p[1]];
    const t = (w[0] * e[1] - w[1] * e[0]) / den;
    const s = (w[0] * d[1] - w[1] * d[0]) / den;
    if (t > 1e-9 && t < 1 && s >= -1e-9 && s <= 1 + 1e-9) out.push(t);
  }
  return [...new Set(out.map((t) => Math.round(t * 1e9) / 1e9))].sort((x, y) => x - y);
}

/**
 * Gerades Prisma als Schrägbild. base = Ecken der Grundfläche (einfaches Vieleck, auch nicht konvex);
 * lying: Grundfläche vorn in der Bildebene (x rechts, y hoch), Länge `len` nach hinten;
 * sonst stehend: Grundfläche unten (x rechts, z nach hinten), Höhe `len` nach oben.
 */
export function prismSolid(base: Pt[], len: number, lying: boolean, opts: SolidOpts = {}): SolidOut {
  const pr = opts.projection ?? KARO;
  const at = opts.at ?? [0, 0];
  const P = (v: V3) => proj(pr, v, at);
  const n = base.length;
  // (u, v, w) = Grundflächen-Koordinaten + Richtung der Prismenhöhe
  const to3 = ([a, b]: Pt, w: number): V3 => (lying ? [a, b, w] : [a, w, b]);
  // Sichtstrahl (zum Betrachter) in (u, v, w)
  const V: V3 = lying ? [pr.dx, pr.dy, -1] : [pr.dx, -1, pr.dy];
  const visible = (uvw: V3): boolean => {
    const [pu, pv, pw] = uvw;
    let tmax: number;
    if (V[2] < 0) tmax = pw / -V[2];
    else tmax = (len - pw) / V[2];
    if (tmax <= 1e-9) return true;
    const d: Pt = [V[0] * tmax, V[1] * tmax];
    const ts = crossings(base, [pu, pv], d);
    for (let i = 0; i + 1 < ts.length; i++) {
      const tm = (ts[i] + ts[i + 1]) / 2;
      const q: Pt = [pu + d[0] * tm, pv + d[1] * tm];
      if (insidePoly(base, q) && distToBoundary(base, q) > 1e-7) return false;
    }
    return true;
  };
  const edges3: [V3, V3][] = [];
  const uvwEdges: [V3, V3][] = [];
  for (let i = 0; i < n; i++) {
    const a = base[i], b = base[(i + 1) % n];
    uvwEdges.push([[a[0], a[1], 0], [b[0], b[1], 0]], [[a[0], a[1], len], [b[0], b[1], len]], [[a[0], a[1], 0], [a[0], a[1], len]]);
  }
  const edges: SolidOut["edges"] = [];
  for (const [A, B] of uvwEdges) {
    const at3 = (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
    const N = 24;
    const vis = Array.from({ length: N }, (_, i) => visible(at3((i + 0.5) / N)));
    const pieces: { t0: number; t1: number; hidden: boolean }[] = [];
    let start = 0;
    for (let i = 1; i <= N; i++) {
      if (i === N || vis[i] !== vis[start]) {
        pieces.push({ t0: start / N, t1: i / N, hidden: !vis[start] });
        start = i;
      }
    }
    // Grenzen genauer bestimmen (Bisektion)
    for (let i = 0; i + 1 < pieces.length; i++) {
      let lo = pieces[i].t1 - 1 / N, hi = pieces[i].t1 + 1 / N;
      const vLo = !pieces[i].hidden;
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (visible(at3(m)) === vLo) lo = m; else hi = m; }
      pieces[i].t1 = pieces[i + 1].t0 = (lo + hi) / 2;
    }
    const a3 = to3([A[0], A[1]], A[2]), b3 = to3([B[0], B[1]], B[2]);
    const lerp = (t: number): V3 => [a3[0] + (b3[0] - a3[0]) * t, a3[1] + (b3[1] - a3[1]) * t, a3[2] + (b3[2] - a3[2]) * t];
    edges.push({ a: a3, b: b3, pieces: pieces.filter((p) => p.t1 - p.t0 > 1e-6).map((p) => ({ from: P(lerp(p.t0)), to: P(lerp(p.t1)), hidden: p.hidden })) });
    edges3.push([a3, b3]);
  }
  const items: FigureItem[] = [];
  // Flächen: sichtbare Grundfläche (vorn bzw. oben)
  const baseFace = base.map((p) => P(to3(p, lying ? 0 : len)));
  if (opts.fillFaces) {
    // Seitenflächen, deren Mitte sichtbar ist
    for (let i = 0; i < n; i++) {
      const a = base[i], b = base[(i + 1) % n];
      const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len / 2];
      if (visible(m)) items.push({ k: "polygon", points: [P(to3(a, 0)), P(to3(b, 0)), P(to3(b, len)), P(to3(a, len))], fill: true, color: "muted" });
    }
  }
  if (opts.fillBase || opts.fillFaces) items.push({ k: "polygon", points: baseFace, fill: typeof opts.fillBase === "string" ? opts.fillBase : true, color: opts.color ?? "muted" });
  let hiddenIndex = 0;
  for (const e of edges) for (const piece of e.pieces) {
    const seg: FigureItem = { k: "segment", from: piece.from, to: piece.to };
    if (piece.hidden) {
      const drawSolid = opts.solidHidden === "all" || opts.solidHidden === hiddenIndex;
      hiddenIndex++;
      if (!drawSolid) seg.dashed = true;
    }
    if (opts.color) seg.color = opts.color;
    items.push(seg);
  }
  const allPts = edges.flatMap((e) => e.pieces.flatMap((p) => [p.from, p.to]));
  return { items, P, center: centroid(allPts), edges };
}

/** Anzahl verdeckter Kantenstücke (für Fehler-Zeichnungen) */
export const hiddenCount = (s: SolidOut) => s.edges.reduce((n, e) => n + e.pieces.filter((p) => p.hidden).length, 0);

/** Konvexer Körper aus Ecken und Flächen (Pyramidenstumpf u. Ä.): verdeckt = beide Nachbarflächen abgewandt */
export function convexSolid(vertices: V3[], faces: number[][], opts: SolidOpts = {}): SolidOut {
  const pr = opts.projection ?? KARO;
  const at = opts.at ?? [0, 0];
  const P = (v: V3) => proj(pr, v, at);
  const VIEW: V3 = [pr.dx, pr.dy, -1];
  const subV = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const meanV = (ps: V3[]): V3 => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length) as V3;
  const c = meanV(vertices);
  const vis = faces.map((face) => {
    const ps = face.map((i) => vertices[i]);
    let nrm = cross(subV(ps[1], ps[0]), subV(ps[2], ps[0]));
    if (dot(nrm, subV(meanV(ps), c)) < 0) nrm = [-nrm[0], -nrm[1], -nrm[2]];
    return dot(nrm, VIEW) > 1e-9;
  });
  const edgeFaces = new Map<string, number[]>();
  faces.forEach((face, f) => face.forEach((a, i) => {
    const b = face[(i + 1) % face.length];
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    edgeFaces.set(key, [...(edgeFaces.get(key) ?? []), f]);
  }));
  const items: FigureItem[] = [];
  if (opts.fillFaces) faces.forEach((face, f) => { if (vis[f]) items.push({ k: "polygon", points: face.map((i) => P(vertices[i])), fill: true, color: "muted" }); });
  const edges: SolidOut["edges"] = [];
  for (const [key, fs] of edgeFaces) {
    const [a, b] = key.split("-").map(Number);
    const hidden = fs.every((f) => !vis[f]);
    const seg: FigureItem = { k: "segment", from: P(vertices[a]), to: P(vertices[b]) };
    if (hidden) seg.dashed = true;
    if (opts.color) seg.color = opts.color;
    items.push(seg);
    edges.push({ a: vertices[a], b: vertices[b], pieces: [{ from: P(vertices[a]), to: P(vertices[b]), hidden }] });
  }
  return { items, P, center: centroid(vertices.map(P)), edges };
}

/** Pyramidenstumpf mit Grundfläche base (x, z) und verkleinerter Deckfläche (Faktor k) in Höhe h */
export function frustum(base: Pt[], h: number, k: number, opts: SolidOpts = {}): SolidOut {
  const c = centroid(base);
  const bottom: V3[] = base.map(([x, z]) => [x, 0, z]);
  const top: V3[] = base.map(([x, z]) => [c[0] + (x - c[0]) * k, h, c[1] + (z - c[1]) * k]);
  const n = base.length;
  const faces = [bottom.map((_, i) => i), top.map((_, i) => n + i), ...bottom.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])];
  return convexSolid([...bottom, ...top], faces, opts);
}

/** Pyramide mit Grundfläche base (x, z), Spitze über dem Schwerpunkt in Höhe h */
export function pyramid(base: Pt[], h: number, opts: SolidOpts = {}): SolidOut {
  const c = centroid(base);
  const n = base.length;
  const vertices: V3[] = [...base.map(([x, z]) => [x, 0, z] as V3), [c[0], h, c[1]]];
  const faces = [base.map((_, i) => i), ...base.map((_, i) => [i, (i + 1) % n, n])];
  return convexSolid(vertices, faces, opts);
}

/** Beschriftung an einer 3D-Kante, nach außen (weg vom Bildmittelpunkt) */
export function edgeLabel(s: SolidOut, a: V3, b: V3, label: string, d = 0.7): FigureItem {
  return besideLabel(s.P(a), s.P(b), s.center, label, d);
}

// ---------------------------------------------------------------------------
// Grundflächen

/** Dreieck mit Grundseite g (waagerecht, links bei 0) und Spitze bei (x, h) – Koordinaten (u, v) mit v nach oben */
export const triBase = (g: number, x: number, h: number): Pt[] => [[0, 0], [g, 0], [x, h]];
/** Trapez: a unten, c oben (links um `off` eingerückt), Höhe h */
export const trapBase = (a: number, c: number, off: number, h: number): Pt[] => [[0, 0], [a, 0], [off + c, h], [off, h]];
/** L-Form: Breite w, Höhe h, rechts oben ausgespart (Breite cw, Höhe ch) */
export const lBase = (w: number, h: number, cw: number, ch: number): Pt[] => [[0, 0], [w, 0], [w, h - ch], [w - cw, h - ch], [w - cw, h], [0, h]];
/** Haus: Rechteck w × h mit Dach der Höhe r (Spitze mittig) */
export const houseBase = (w: number, h: number, r: number): Pt[] => [[0, 0], [w, 0], [w, h], [w / 2, h + r], [0, h]];
/** Block mit Nut von unten (U-Form): Breite w, Höhe h, Nut mittig (Breite nw, Tiefe nd), von der Unterseite */
export const nutBase = (w: number, h: number, nx: number, nw: number, nd: number): Pt[] => [[0, 0], [nx, 0], [nx, nd], [nx + nw, nd], [nx + nw, 0], [w, 0], [w, h], [0, h]];

/** Vieleck mit v nach oben → Kästchen (y nach unten), skaliert */
export const flip = (ps: readonly Pt[], s = 1): Pt[] => ps.map(([x, y]) => rp([x * s, -y * s]));

// ---------------------------------------------------------------------------
// Netz eines beliebigen geraden Prismas: Streifen aus Rechtecken (Breiten = Seiten der Grundfläche), Grundflächen
// oben an Rechteck `top` bzw. unten an Rechteck `bottom`. Die Grundfläche wird so angelegt, dass Ecke i am linken Ende
// von Rechteck i liegt (so passt sie beim Falten); `flipTop`/`flipBottom` = falsch herum (gespiegelt) angelegt.

/** Vieleck so abbilden, dass Seite k (v_k → v_k+1) auf der Strecke p → q liegt, auf der Seite `side` (−1 = oben, 1 = unten) */
export function attach(base: Pt[], k: number, p: Pt, q: Pt, side: 1 | -1, mirror = false): Pt[] {
  const n = base.length;
  const a = base[k], b = base[(k + 1) % n];
  const ang0 = Math.atan2(b[1] - a[1], b[0] - a[0]), ang1 = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const rot = ang1 - ang0;
  let pts: Pt[] = base.map(([x, y]) => {
    const dx = x - a[0], dy = y - a[1];
    return [p[0] + dx * Math.cos(rot) - dy * Math.sin(rot), p[1] + dx * Math.sin(rot) + dy * Math.cos(rot)] as Pt;
  });
  // an der Kante spiegeln, falls auf der falschen Seite (bzw. absichtlich gespiegelt)
  const ex = q[0] - p[0], ey = q[1] - p[1];
  const L2 = ex * ex + ey * ey;
  const reflect = ([x, y]: Pt): Pt => { const t = ((x - p[0]) * ex + (y - p[1]) * ey) / L2; const fx = p[0] + t * ex, fy = p[1] + t * ey; return [2 * fx - x, 2 * fy - y]; };
  const c = centroid(pts);
  const onSide = (c[1] - p[1]) * side > 0;
  if (!onSide) pts = pts.map(reflect);
  if (mirror) {
    // gespiegelt anlegen: Ecke k+1 links statt k (Mittelsenkrechte der Kante)
    const m = mid(p, q);
    const ux = ex / Math.sqrt(L2), uy = ey / Math.sqrt(L2);
    pts = pts.map(([x, y]) => { const t = (x - m[0]) * ux + (y - m[1]) * uy; return [x - 2 * t * ux, y - 2 * t * uy] as Pt; });
  }
  return pts.map(rp);
}

export interface PrismNetSpec {
  base: Pt[];
  H: number;
  top: number | null;
  bottom: number | null;
  /** zweite Grundfläche ebenfalls oben (Fehler) */
  top2?: number | null;
  flipBottom?: boolean;
  /** Rechteckbreiten abweichend von den Seiten (Fehler „Rechteck zu kurz“) */
  widths?: number[];
  scale?: number;
}

export function prismNet(spec: PrismNetSpec): { rects: Pt[][]; bases: Pt[][]; xs: number[] } {
  const s = spec.scale ?? 1;
  const base = spec.base.map(([x, y]) => [x * s, y * s] as Pt);
  const n = base.length;
  const sides = base.map((p, i) => dist(p, base[(i + 1) % n]));
  const widths = (spec.widths ?? sides.map((v) => v / s)).map((w) => w * s);
  const xs: number[] = [0];
  for (const w of widths) xs.push(xs[xs.length - 1] + w);
  const H = spec.H * s;
  const rects = widths.map((_, i) => [[xs[i], 0], [xs[i + 1], 0], [xs[i + 1], H], [xs[i], H]].map((p) => rp(p as Pt)));
  const bases: Pt[][] = [];
  if (spec.top !== null) bases.push(attach(base, spec.top, [xs[spec.top], 0], [xs[spec.top + 1], 0], -1));
  if (spec.top2 !== null && spec.top2 !== undefined) bases.push(attach(base, spec.top2, [xs[spec.top2], 0], [xs[spec.top2 + 1], 0], -1));
  // unten ebenso: Ecke k am linken Ende von Rechteck k (dieselbe Faltkante wie oben)
  if (spec.bottom !== null) bases.push(attach(base, spec.bottom, [xs[spec.bottom], H], [xs[spec.bottom + 1], H], 1, spec.flipBottom));
  return { rects, bases, xs };
}


// ---------------------------------------------------------------------------
// Entartete Schrägbilder erkennen: zwei verschiedene Kanten liegen im Bild auf einer Geraden und berühren/überlappen sich
// (z. B. Grundseite unter 45° parallel zur Tiefenrichtung, Höhe = halbe Tiefe).

function segDist(p: Pt, a: Pt, b: Pt): number {
  const f = foot(p, a, b);
  const t = Math.max(0, Math.min(1, f.t));
  return dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
}

/** true, wenn zwei Kanten der Zeichnung auf einer Geraden liegen und sich berühren oder überlappen */
export function degenerate(so: SolidOut): boolean {
  const segs = so.edges.map((e) => [so.P(e.a), so.P(e.b)] as [Pt, Pt]).filter(([a, b]) => dist(a, b) > 1e-6);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const [a, b] = segs[i], [c, d] = segs[j];
      const cross = (u: Pt, v: Pt) => u[0] * v[1] - u[1] * v[0];
      const d1: Pt = subP(b, a), d2: Pt = subP(d, c);
      const sinAng = Math.abs(cross(d1, d2)) / (Math.hypot(...d1) * Math.hypot(...d2));
      // zwei Kanten mit gemeinsamer Ecke, die fast in einer Flucht laufen (< 8°): kaum zu unterscheiden
      const shared = [[a, c], [a, d], [b, c], [b, d]].some(([p, q]) => dist(p, q) < 1e-6);
      if (shared && sinAng < 0.14) return true;
      const par = sinAng < 0.12;
      if (!par) continue;
      // auf derselben Geraden bzw. so dicht nebeneinander, dass es wie eine Linie aussieht (Splitter)?
      const offC = Math.abs(cross(d1, subP(c, a))) / Math.hypot(...d1), offD = Math.abs(cross(d1, subP(d, a))) / Math.hypot(...d1);
      if (Math.max(offC, offD) > 0.25) continue;
      // berühren/überlappen (gemeinsamer Endpunkt nur dann, wenn sie in einer Flucht weiterlaufen)
      const L = Math.hypot(...d1);
      const tc = ((c[0] - a[0]) * d1[0] + (c[1] - a[1]) * d1[1]) / (L * L), td = ((d[0] - a[0]) * d1[0] + (d[1] - a[1]) * d1[1]) / (L * L);
      const lo = Math.min(tc, td), hi = Math.max(tc, td);
      if (hi >= -0.02 && lo <= 1.02) return true;
    }
  }
  return false;
}

/** Prisma, das nicht entartet gezeichnet wird: Tiefe der Zeichnung notfalls leicht strecken (nur für Skizzen mit Maßen) */
export function prismSketch(base: Pt[], len: number, lying: boolean, opts: SolidOpts = {}): { so: SolidOut; len: number } {
  const partial = (so: SolidOut) => so.edges.some((e) => e.pieces.length > 1);
  const tries: [number, number][] = [];
  for (const fx of [1, 1.4, 0.7, 1.2, 0.85, 1.7, 0.6]) for (const f of [1, 0.8, 1.25, 0.65, 1.5, 0.55, 1.8]) tries.push([f, fx]);
  let fallback: { so: SolidOut; len: number } | null = null;
  for (const [f, fx] of tries) {
    const b = fx === 1 ? base : base.map(([x, y]) => [x * fx, y] as Pt);
    const raw = prismSolid(b, len * f, lying, opts);
    if (degenerate(raw)) continue;
    // Beschriftungen arbeiten mit den ungestreckten Koordinaten: Projektion entsprechend umrechnen
    const so: SolidOut = fx === 1 ? raw : { ...raw, P: (v: V3) => raw.P([v[0] * fx, v[1], v[2]]) };
    if (!partial(raw)) return { so, len: len * f };
    fallback ??= { so, len: len * f };
  }
  return fallback ?? { so: prismSolid(base, len, lying, opts), len };
}

// ---------------------------------------------------------------------------
// Beschriftungen ohne Überlappung: je Beschriftung mehrere mögliche Orte; genommen wird der erste, der weder eine andere
// Beschriftung noch eine Linie der Zeichnung berührt (Box ≈ 0,3 Kästchen je Zeichen × 0,55 Kästchen).

export interface LabelCand { text: string; cands: Pt[] }

const boxOf = (c: Pt, text: string) => ({ x0: c[0] - (0.15 * text.length + 0.12), x1: c[0] + (0.15 * text.length + 0.12), y0: c[1] - 0.3, y1: c[1] + 0.3 });
type Box = ReturnType<typeof boxOf>;
const boxesHit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
function segHitsBox(p: Pt, q: Pt, b: Box): boolean {
  // Liang-Barsky
  let t0 = 0, t1 = 1;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const clip = (pp: number, qq: number) => { if (Math.abs(pp) < 1e-12) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
  return clip(-dx, p[0] - b.x0) && clip(dx, b.x1 - p[0]) && clip(-dy, p[1] - b.y0) && clip(dy, b.y1 - p[1]) && t0 <= t1;
}

/** Linien einer Zeichnung (Strecken und Vieleckseiten) */
export function segmentsOf(items: FigureItem[]): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  for (const it of items) {
    if (it.k === "segment") out.push([it.from, it.to]);
    if (it.k === "polygon") it.points.forEach((p, i) => out.push([p, it.points[(i + 1) % it.points.length]]));
  }
  return out;
}

/** Beschriftungen setzen; fixed = schon vorhandene Texte (Hindernisse) */
export function placeLabels(labels: LabelCand[], items: FigureItem[]): FigureItem[] {
  const segs = segmentsOf(items);
  const placed: Box[] = items.filter((it): it is Extract<FigureItem, { k: "text" }> => it.k === "text").map((it) => boxOf(it.at, it.text));
  const out: FigureItem[] = [];
  // Abstand Punkt–Strecke; die eigene Kante ist die, der der erste Kandidat am nächsten liegt
  const segDist = (c: Pt, [p, q]: [Pt, Pt]) => { const dx = q[0] - p[0], dy = q[1] - p[1]; const t = Math.max(0, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(c[0] - p[0] - t * dx, c[1] - p[1] - t * dy); };
  const nearest = (c: Pt) => segs.reduce((bi, sg, i) => (segDist(c, sg) < segDist(c, segs[bi]) - 1e-9 ? i : bi), 0);
  for (const l of labels) {
    let best = l.cands[0], bestScore = Infinity;
    const own = segs.length ? nearest(l.cands[0]) : -1;
    for (const [i, c] of l.cands.entries()) {
      const b = boxOf(c, l.text);
      // Beschriftung bleibt an ihrer Kante: Orte, die näher an einer fremden Kante liegen, nur im Notfall
      const foreign = own >= 0 && segDist(c, segs[nearest(c)]) < segDist(c, segs[own]) - 0.05 ? 8 : 0;
      const score = placed.filter((o) => boxesHit(o, b)).length * 10 + segs.filter(([p, q]) => segHitsBox(p, q, b)).length * 3 + foreign + i * 0.01;
      if (score < bestScore) { bestScore = score; best = c; }
      if (score < 1) break;
    }
    placed.push(boxOf(best, l.text));
    out.push({ k: "text", at: rp(best), text: l.text });
  }
  return out;
}

/** Kandidaten neben einer Strecke: erst auf der Seite weg von `away`, dann weiter weg, dann die andere Seite, dann verschoben */
export function sideCands(p: Pt, q: Pt, away: Pt, text: string, d = 0.6): Pt[] {
  const m = mid(p, q);
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l;
  if ((away[0] - m[0]) * nx + (away[1] - m[1]) * ny > 0) { nx = -nx; ny = -ny; }
  const ext = Math.abs(nx) * (0.15 * text.length + 0.1);
  const at = (s: number, k: number, along = 0): Pt => [m[0] + nx * s * (k + ext) + (dx / l) * along, m[1] + ny * s * (k + 0.05) + (dy / l) * along];
  return [at(1, d), at(-1, d), at(1, d + 0.5), at(1, d, l * 0.25), at(1, d, -l * 0.25), at(-1, d + 0.4), at(-1, d, l * 0.25), at(1, d + 1)];
}
