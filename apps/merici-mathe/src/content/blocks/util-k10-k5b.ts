// Helfer für Klasse 10, Kapitel 5.5–5.9 (Kegel, Kugel, zusammengesetzte Körper): Rundungsfelder mit gerundeten
// Fehlerwerten, Toleranz für Zwischenrundung, Körper-Zeichnungen (Kegel, Kugel, Kegelnetz, Bohrungen, Rinnen,
// liegende Halbzylinder) und Maßlinien. Schrägbild wie src/content/solids.ts bzw. util-k8-k2.ts (Karo-Regel).

import { formatNumber } from "../check";
import type { Content, FigureItem, Mistake, NumberGap, Pt, SolidItem } from "../types";
import { clean, itemPts, num, prismSolid, rp, type SolidOut } from "./util-k8-k2";

export type Fig = Extract<Content, { t: "figure" }>;

export const PI = Math.PI;

/** auf d Nachkommastellen runden (d = 0 Einer, −1 Zehner) */
export const roundTo = (v: number, d: number) => clean(Math.round(clean(v * 10 ** d)) / 10 ** d);
/** gerundet und deutsch formatiert */
export const fr = (v: number, d: number) => {
  const t = formatNumber(roundTo(v, d));
  if (d <= 0) return t;
  const [i, dec = ""] = t.split(",");
  return `${i},${dec.padEnd(d, "0")}`;
};
/** Zahl deutsch */
export const f = (v: number) => formatNumber(clean(v));
/** „3,5 cm“ */
export const fu = (v: number, unit: string) => `${f(v)} ${unit}`;

export const PLACE: Record<number, string> = { [-1]: "Zehner", 0: "Einer", 1: "Zehntel", 2: "Hundertstel", 3: "Tausendstel" };
/** „Runde auf Zehntel.“ */
export const roundHint = (d: number) => `Runde auf ${PLACE[d]}.`;

/**
 * Zahlenfeld mit Rundungsvorgabe (streng): answer ungerundet; wrong = typische falsche (ungerundete) Werte mit Meldung –
 * sie werden auf dieselbe Stelle gerundet (so tippt das Kind sie ein). alts = Ergebnisse mit gerundeten
 * Zwischenwerten → nur Anmerkung. pi = Ergebnis ist proportional zu π → Wert mit π ≈ 3,14 gibt eine Anmerkung.
 * Wie rgap in util-k10-k4.ts.
 */
/**
 * wrongAnyPlace: Fehlerwerte, die das Kind mit beliebig vielen Stellen tippt (z. B. cm³ statt ℓ: „1103“, „1103,4“) –
 * werden ganzzahlig, auf Zehntel und auf Hundertstel hinterlegt.
 */
export function rg(answer: number, d: number, opts: { unit?: string; wrong?: [number, string][]; wrongAnyPlace?: [number, string][]; alts?: number[]; pi?: boolean } = {}): NumberGap {
  const gap = num(clean(answer), opts.unit ? { unit: opts.unit } : {});
  gap.round = d;
  // gleiche Tasten für alle Felder: Komma immer anbieten
  gap.decimal = true;
  const want = roundTo(answer, d);
  const unit = 10 ** -d;
  const seen = new Set<number>();
  const ms: Mistake[] = [];
  const push = (v: number, m: Omit<Mistake, "value">, minDist: number, place = d) => {
    const w = roundTo(v, place);
    if (!Number.isFinite(w) || w <= 0 || Math.abs(w - want) < minDist) return;
    const key = Math.round(w * 1e6);
    if (seen.has(key)) return;
    seen.add(key);
    ms.push({ value: w, ...m });
  };
  // Fehler: nicht nur eine Stelle neben der Lösung (sonst träfe der Hinweis Rundungsfehler)
  for (const [v, message] of opts.wrong ?? []) push(v, { message }, unit + 1e-9);
  for (const [v, message] of opts.wrongAnyPlace ?? []) for (const place of [0, 1, 2]) push(v, { message }, unit + 1e-9, place);
  if (opts.pi) push((answer * 3.14) / PI, { message: "Fast – rechne mit der π-Taste statt mit 3,14.", remark: true, tag: "π ≈ 3,14" }, unit / 2);
  for (const a of opts.alts ?? []) push(a, { message: "Fast – rechne mit dem ungerundeten Zwischenergebnis weiter und runde erst am Ende.", remark: true, tag: "Zwischenergebnis gerundet" }, unit / 2);
  if (ms.length) gap.mistakes = ms;
  return gap;
}

/** exaktes Zahlenfeld (ohne Rundung) mit Fehlerwerten */
export function ex(answer: number, opts: { unit?: string; wrong?: [number, string][] } = {}): NumberGap {
  const a = clean(answer);
  // nicht abbrechende Fehlerwerte tippt man gerundet ein: auf Hundertstel runden
  const tidy = (v: number) => { const c = clean(v); return Math.abs(c * 1000 - Math.round(c * 1000)) > 1e-6 ? roundTo(c, 2) : c; };
  const ms = (opts.wrong ?? []).map(([v, message]) => ({ value: tidy(v), message }))
    .filter((m, i, all) => Number.isFinite(m.value) && m.value > 0 && Math.abs(m.value - a) > 1e-9 && all.findIndex((o) => Math.abs(o.value - m.value) < 1e-9) === i);
  return num(a, { decimal: true, ...(opts.unit ? { unit: opts.unit } : {}), ...(ms.length ? { mistakes: ms } : {}) });
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Bruch p/q gekürzt */
export function reduce(p: number, q: number): [number, number] {
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
}

// ---------------------------------------------------------------------------
// Zeichnungen

/** Maßstab: größte Ausdehnung → etwa target Kästchen */
export const scaleFor = (maxDim: number, target = 7) => target / maxDim;

/** Zeichnung einpassen: links/rechts mx Kästchen Rand (für Beschriftungen), oben/unten my */
export function solidFig(items: FigureItem[], mx = 2.6, my = 1.3): Fig {
  const pts = items.flatMap(itemPts);
  const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
  const maxX = Math.max(...pts.map((p) => p[0])), maxY = Math.max(...pts.map((p) => p[1]));
  const dx = mx - minX, dy = my - minY;
  const moved = items.map((item) => shiftItem(item, dx, dy));
  return { t: "figure", width: clean(Math.ceil((maxX + dx + mx) * 10) / 10), height: clean(Math.ceil((maxY + dy + my) * 10) / 10), items: moved };
}

export function shiftItem(item: FigureItem, dx: number, dy: number): FigureItem {
  const s = (p: Pt): Pt => rp([p[0] + dx, p[1] + dy]);
  switch (item.k) {
    case "segment": return { ...item, from: s(item.from), to: s(item.to) };
    case "circle": return { ...item, center: s(item.center) };
    case "arc": return { ...item, center: s(item.center) };
    case "angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "polygon": return { ...item, points: item.points.map(s) };
    case "point": return { ...item, at: s(item.at) };
    case "right-angle": return { ...item, at: s(item.at), a: s(item.a), b: s(item.b) };
    case "text": return { ...item, at: s(item.at) };
    case "solid": return { ...item, at: s(item.at) } as SolidItem;
    case "cuboid": return { ...item, at: s(item.at) };
    default: return item;
  }
}

/** Breite eines Beschriftungstexts in Kästchen (grob) */
const textHalf = (label: string) => 0.16 * label.length + 0.3;

/**
 * Senkrechte Maßlinie von y0 bis y1 (Kästchen, y nach unten) bei x, mit kleinen Endstrichen und Beschriftung
 * links (side −1) oder rechts (side 1).
 */
export function vDim(x: number, y0: number, y1: number, label: string, side: -1 | 1 = -1): FigureItem[] {
  const t = 0.3;
  return [
    { k: "segment", from: [x, y0], to: [x, y1], color: "muted" },
    { k: "segment", from: [x - t, y0], to: [x + t, y0], color: "muted" },
    { k: "segment", from: [x - t, y1], to: [x + t, y1], color: "muted" },
    { k: "text", at: [x + side * (textHalf(label) + 0.35), (y0 + y1) / 2], text: label },
  ];
}

/** Waagerechte Maßlinie von x0 bis x1 bei y, Beschriftung darunter (side 1) oder darüber (−1) */
export function hDim(y: number, x0: number, x1: number, label: string, side: -1 | 1 = 1): FigureItem[] {
  const t = 0.3;
  return [
    { k: "segment", from: [x0, y], to: [x1, y], color: "muted" },
    { k: "segment", from: [x0, y - t], to: [x0, y + t], color: "muted" },
    { k: "segment", from: [x1, y - t], to: [x1, y + t], color: "muted" },
    { k: "text", at: [(x0 + x1) / 2, y + side * 0.75], text: label },
  ];
}

/** Text neben einem Punkt: rechts (anker ungefähr am linken Rand des Texts) */
export const textRight = (p: Pt, label: string, gap = 0.3): FigureItem => ({ k: "text", at: [p[0] + gap + textHalf(label), p[1]], text: label });
export const textLeft = (p: Pt, label: string, gap = 0.3): FigureItem => ({ k: "text", at: [p[0] - gap - textHalf(label), p[1]], text: label });

/**
 * Kegelnetz: Kreisausschnitt (Radius R, Mittelpunktswinkel alpha in Grad, nach unten geöffnet um die Spitze M) und
 * Grundkreis (Radius r) unten am Bogen. Zeichen-Einheiten = Kästchen. Beschriftungen optional.
 */
export function coneNet(R: number, alpha: number, r: number, opts: { sLabel?: string; rLabel?: string; alphaLabel?: string; bLabel?: string; rGap?: number } = {}): FigureItem[] {
  const M: Pt = [0, 0];
  const a0 = 270 - alpha / 2, a1 = 270 + alpha / 2;
  const P = (deg: number, rad: number, c: Pt = M): Pt => rp([c[0] + rad * Math.cos((deg * PI) / 180), c[1] - rad * Math.sin((deg * PI) / 180)]);
  const A = P(a0, R), B = P(a1, R);
  const gapR = opts.rGap ?? 0;
  const C: Pt = [0, R + r + gapR];
  const items: FigureItem[] = [
    { k: "segment", from: M, to: A },
    { k: "segment", from: M, to: B, ...(opts.sLabel ? {} : {}) },
    { k: "arc", center: M, r: R, from: a0, to: a1 },
    { k: "circle", center: C, r },
  ];
  if (opts.sLabel) {
    // Beschriftung außen an der rechten Radiusstrecke
    const mid: Pt = [(M[0] + B[0]) / 2, (M[1] + B[1]) / 2];
    const dir = (a1 * PI) / 180;
    // Normale nach außen (weg vom Ausschnitt, gegen den Uhrzeigersinn gedreht), in Bildkoordinaten (y nach unten)
    const n: Pt = [-Math.sin(dir), -Math.cos(dir)];
    const off = 0.5 + textHalf(opts.sLabel) * Math.abs(n[0]) + 0.2;
    items.push({ k: "text", at: rp([mid[0] + n[0] * off, mid[1] + n[1] * off]), text: opts.sLabel });
  }
  if (opts.alphaLabel) items.push({ k: "angle", at: M, a: A, b: B, label: opts.alphaLabel, reflex: alpha > 180, r: Math.min(1.4, R * 0.3) });
  if (opts.rLabel) {
    items.push({ k: "segment", from: C, to: [C[0] + r, C[1]], color: "coral", dashed: true });
    items.push({ k: "point", at: C });
    items.push({ k: "text", at: [C[0] + r / 2, C[1] - 0.55], text: opts.rLabel });
  }
  if (opts.bLabel) {
    const Q = P(270 - alpha / 4, R + 0.7);
    items.push({ k: "text", at: [Q[0] - textHalf(opts.bLabel), Q[1]], text: opts.bLabel });
  }
  return items;
}

/** Punkte eines Kreisbogens (Mathe-Winkel, y nach unten), für Grundflächen mit Rundungen */
export function arcPts(c: Pt, r: number, from: number, to: number, n: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / n) * PI) / 180;
    return [clean(c[0] + r * Math.cos(t)), clean(c[1] + r * Math.sin(t))] as Pt;
  });
}

/**
 * Liegendes Prisma mit gerundeter Grundfläche (Punkte in u = rechts, v = oben): Längskanten nur an den Ecken `keep`
 * (Indizes in base) – die übrigen Bogenpunkte bekommen keine Längskante (sonst viele Striche auf der Rundung).
 */
export function roundPrism(base: Pt[], len: number, keep: number[]): SolidOut {
  const s = prismSolid(base, len, true);
  const n = base.length;
  const keepSet = new Set(keep);
  // Kanten in prismSolid: je Ecke i drei Kanten (vorn, hinten, längs) in dieser Reihenfolge
  const edges = s.edges.filter((_, idx) => idx % 3 !== 2 || keepSet.has(Math.floor(idx / 3) % n));
  const items: FigureItem[] = [];
  for (const e of edges) for (const piece of e.pieces) {
    const seg: FigureItem = { k: "segment", from: piece.from, to: piece.to };
    if (piece.hidden) seg.dashed = true;
    items.push(seg);
  }
  return { ...s, items, edges };
}

/** Index des Bogenpunkts, dessen Tangente parallel zur Tiefenrichtung (45°) liegt – Umrisslinie liegender Zylinder */
export function silhouetteIndex(pts: Pt[], c: Pt, angleDeg: number): number {
  let best = 0, bestD = Infinity;
  pts.forEach((p, i) => {
    const a = (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / PI;
    const d = Math.abs(((a - angleDeg + 540) % 360) - 180);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/** Kegel-Element (at = Mittelpunkt der Grundfläche) */
export const coneItem = (r: number, h: number, labels: SolidItem["labels"] = {}, show: SolidItem["show"] = [], flip = false): SolidItem =>
  ({ k: "solid", shape: "cone", at: [0, 0], r: clean(r), h: clean(h), labels, show, ...(flip ? { flip: true } : {}) });
export const sphereItem = (r: number, labels: SolidItem["labels"] = {}, show: SolidItem["show"] = []): SolidItem =>
  ({ k: "solid", shape: "sphere", at: [0, 0], r: clean(r), labels, show });
export const hemiItem = (r: number, labels: SolidItem["labels"] = {}, show: SolidItem["show"] = [], flip = false): SolidItem =>
  ({ k: "solid", shape: "hemisphere", at: [0, 0], r: clean(r), labels, show, ...(flip ? { flip: true } : {}) });
export const cylItem = (r: number, h: number, labels: SolidItem["labels"] = {}, show: SolidItem["show"] = [], topHidden = false): SolidItem =>
  ({ k: "solid", shape: "cylinder", at: [0, 0], r: clean(r), h: clean(h), labels, show, ...(topHidden ? { top: "hidden" } : {}) });

/** Element an Position */
export const at = <T extends FigureItem>(item: T, p: Pt): T => ({ ...(item as object), at: rp(p) }) as T;

/** Pythagoras-Tripel (Katheten a < b, Hypotenuse c) für glatte Kegelmaße */
export const TRIPLES: [number, number, number][] = [
  [3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [6, 8, 10], [9, 12, 15], [12, 16, 20], [15, 20, 25], [10, 24, 26], [15, 36, 39], [16, 30, 34],
];
