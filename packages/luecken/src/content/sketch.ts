// Sachskizze (t:"sketch"): reine Hilfen ohne React – Kurven, Gefäß-Profile, Ausdehnung, Prüfung auf ungültige Daten und die
// Beschreibung (Vorlesen, Textausgabe für Gutachter/MCP). Gezeichnet wird in src/ui/content/sketch.tsx.
// Koordinaten: Skizzen-Einheiten, Ursprung links unten, y nach OBEN; Winkel in Grad gegen den Uhrzeigersinn.
import { compileFn } from "./fn";
import { SCALE_PIC_NAMES, isScalePic } from "./scalePics";
import type { Pt, SketchContent, SketchIconName, SketchItem, VesselShape } from "./types";

type Item<K extends SketchItem["k"]> = Extract<SketchItem, { k: K }>;

export const SKETCH_ICONS: readonly SketchIconName[] = ["person", "tree", "car", "boat", "sun", "bird", "flag", "wreck", "candle", "weight", "sign", "ball", "tower", "mountain", "stone"];
export const VESSEL_SHAPES: readonly VesselShape[] = ["cylinder", "funnel", "taper", "flask", "vase", "stack-wide", "stack-narrow", "cone", "cone-up", "bowl"];
/** Piktogramm-Namen für Vorlesen/Textausgabe */
export const ICON_DE: Record<SketchIconName, string> = { person: "Person", tree: "Baum", car: "Auto", boat: "Boot", sun: "Sonne", bird: "Möwe", flag: "Fahne", wreck: "Schiffswrack", candle: "Kerze", weight: "Gewichtsstück", sign: "Verkehrsschild", ball: "Ball", tower: "Turm", mountain: "Berg", stone: "Stein" };
export const VESSEL_DE: Record<VesselShape, string> = { cylinder: "Zylinder", funnel: "Trichter", taper: "Kegelstumpf (unten breit)", flask: "Kolben", vase: "bauchige Vase", "stack-wide": "zwei Zylinder (unten breit)", "stack-narrow": "zwei Zylinder (unten schmal)", cone: "Kegel (Spitze unten)", "cone-up": "Kegel (Spitze oben)", bowl: "Schale" };

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isPt = (p: unknown): p is Pt => Array.isArray(p) && p.length === 2 && finite(p[0]) && finite(p[1]);

// ---------------------------------------------------------------------------
// Gefäß-Profile

interface ProfileDef { pts: [number, number][]; smooth: boolean }
const PROFILES: Record<VesselShape, ProfileDef> = {
  cylinder: { pts: [[0, 1], [1, 1]], smooth: false },
  funnel: { pts: [[0, 0.25], [1, 1]], smooth: false },
  taper: { pts: [[0, 1], [1, 0.3]], smooth: false },
  flask: { pts: [[0, 0.55], [0.1, 0.9], [0.3, 1], [0.5, 0.9], [0.68, 0.45], [0.8, 0.3], [1, 0.3]], smooth: true },
  vase: { pts: [[0, 0.45], [0.25, 0.85], [0.5, 1], [0.75, 0.85], [1, 0.45]], smooth: true },
  "stack-wide": { pts: [[0, 1], [0.5, 1], [0.5, 0.5], [1, 0.5]], smooth: false },
  "stack-narrow": { pts: [[0, 0.5], [0.5, 0.5], [0.5, 1], [1, 1]], smooth: false },
  cone: { pts: [[0, 0], [1, 1]], smooth: false },
  "cone-up": { pts: [[0, 1], [1, 0]], smooth: false },
  bowl: { pts: [[0, 0.3], [0.15, 0.7], [0.4, 0.93], [1, 1]], smooth: true },
};

/** Catmull-Rom durch die Punkte (Zahl der Zwischenpunkte je Abschnitt: per) */
function spline(pts: readonly Pt[], per = 10): Pt[] {
  if (pts.length < 3) return pts.map((p) => [p[0], p[1]] as Pt);
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  return out;
}

/** Querschnitt eines Gefäßes in Skizzen-Einheiten: linke und rechte Wand von unten nach oben, Wasserfläche bei fill */
export function vesselOutline(item: Item<"vessel">): { left: Pt[]; right: Pt[]; closedTop: boolean; closedBottom: boolean; water?: Pt[]; layers?: Pt[][]; widest: { y: number; x0: number; x1: number }; top: { x0: number; x1: number } } {
  const def = item.profile?.length ? { pts: item.profile, smooth: !!item.smooth } : PROFILES[item.shape ?? "cylinder"] ?? PROFILES.cylinder;
  const smooth = item.profile?.length ? !!item.smooth : def.smooth;
  const w = item.w ?? item.h * 0.6;
  const mono = def.pts.every((p, i) => i === 0 || p[0] > def.pts[i - 1][0]);
  const dense: [number, number][] = smooth && mono ? spline(def.pts.map((p) => [p[0], p[1]] as Pt), 12) as [number, number][] : def.pts.map((p) => [p[0], p[1]] as [number, number]);
  const side = (sign: 1 | -1, pts: readonly [number, number][]): Pt[] => pts.map(([u, hw]) => [item.at[0] + sign * hw * (w / 2), item.at[1] + u * item.h] as Pt);
  const left = side(-1, dense);
  const right = side(1, dense);
  // Füllung zwischen den Höhenanteilen f0 und f1 (0–1): Wandpunkte dazwischen, an beiden Kanten auf die Wand interpoliert
  const halfAt = (f: number): number => {
    for (let i = 1; i < dense.length; i++) {
      const [pu, pw] = dense[i - 1], [u, hw] = dense[i];
      if (f <= u + 1e-9) return u > pu ? pw + ((hw - pw) * (f - pu)) / (u - pu) : hw;
    }
    return dense[dense.length - 1][1];
  };
  const band = (f0: number, f1: number): Pt[] | undefined => {
    const a = Math.max(0, f0), b = Math.min(1, f1);
    if (!(b > a)) return undefined;
    const part: [number, number][] = [[a, halfAt(a)], ...dense.filter(([u]) => u > a + 1e-9 && u < b - 1e-9), [b, halfAt(b)]];
    const l = side(-1, part), r = side(1, part);
    return [...l, ...r.reverse()];
  };
  let water: Pt[] | undefined;
  if (!item.layers?.length && item.fill !== undefined && item.fill > 0) water = band(0, item.fill);
  // Schichten (Saftmischung): je Schicht von der Oberkante der vorigen bis zur eigenen
  const layers = item.layers?.length ? item.layers.map((layer, i) => band(i ? item.layers![i - 1].to : 0, layer.to) ?? []) : undefined;
  let widest = dense[0];
  for (const p of dense) if (p[1] > widest[1] + 1e-9) widest = p;
  const hw = widest[1] * (w / 2);
  const last = dense[dense.length - 1];
  return {
    left, right,
    closedTop: last[1] < 0.02,
    closedBottom: dense[0][1] < 0.02,
    water,
    layers,
    widest: { y: item.at[1] + widest[0] * item.h, x0: item.at[0] - hw, x1: item.at[0] + hw },
    top: { x0: item.at[0] - last[1] * (w / 2), x1: item.at[0] + last[1] * (w / 2) },
  };
}

// ---------------------------------------------------------------------------
// Kurven

/** Punkte der Kurve in Skizzen-Einheiten (leer, wenn ungültig) */
export function curvePoints(item: Item<"curve">, canvasWidth: number): Pt[] {
  if (item.fn) {
    const f = compileFn(item.fn);
    if (!f) return [];
    const [a, b] = item.domain ?? [0, canvasWidth];
    const out: Pt[] = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      const y = f(x);
      if (Number.isFinite(y)) out.push([x, y]);
    }
    return out;
  }
  const pts = (item.through ?? []).filter(isPt);
  if (pts.length < 2) return [];
  if (item.parabola && pts.length === 3) {
    const [p0, p1, p2] = pts;
    const d0 = (p0[0] - p1[0]) * (p0[0] - p2[0]), d1 = (p1[0] - p0[0]) * (p1[0] - p2[0]), d2 = (p2[0] - p0[0]) * (p2[0] - p1[0]);
    if (Math.abs(d0) < 1e-9 || Math.abs(d1) < 1e-9 || Math.abs(d2) < 1e-9) return pts;
    const out: Pt[] = [];
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const x = p0[0] + ((p2[0] - p0[0]) * i) / n;
      out.push([x, p0[1] * ((x - p1[0]) * (x - p2[0])) / d0 + p1[1] * ((x - p0[0]) * (x - p2[0])) / d1 + p2[1] * ((x - p0[0]) * (x - p1[0])) / d2]);
    }
    return out;
  }
  return spline(pts, 10);
}

// ---------------------------------------------------------------------------
// Ausdehnung

/** Punkte, die ein Element belegt (Skizzen-Einheiten) – für den Rahmen und die Prüfung */
export function itemExtent(item: SketchItem, canvasWidth: number): Pt[] {
  switch (item.k) {
    case "line": case "dim": return [item.from, item.to];
    case "poly": return item.points.filter(isPt);
    case "rect": return [item.at, [item.at[0] + item.w, item.at[1] + item.h]];
    case "circle": return [[item.center[0] - item.r, item.center[1] - item.r], [item.center[0] + item.r, item.center[1] + item.r]];
    case "arc": case "sector": {
      const sweep = (((item.to - item.from) % 360) + 360) % 360 || 360;
      const at = (d: number): Pt => [item.center[0] + item.r * Math.cos((d * Math.PI) / 180), item.center[1] + item.r * Math.sin((d * Math.PI) / 180)];
      const pts = [at(item.from), at(item.from + sweep), ...(item.k === "sector" ? [item.center] : [])];
      for (let d = Math.ceil(item.from / 90) * 90; d < item.from + sweep; d += 90) pts.push(at(d));
      return pts;
    }
    case "curve": {
      const pts = curvePoints(item, canvasWidth);
      return item.fillTo !== undefined && pts.length ? [...pts, [pts[0][0], item.fillTo], [pts[pts.length - 1][0], item.fillTo]] : pts;
    }
    case "ground": return [item.from, item.to];
    case "level": return [];
    case "angle": return [item.at];
    case "axes": { const at = item.at ?? [0, 0]; return [at, [at[0] + (item.x ?? 0), at[1] + (item.y ?? 0)]]; }
    case "mark": case "text": return [item.at];
    case "dots": return Array.isArray(item.points) ? item.points : [];
    case "ladder": return [item.foot, item.top];
    case "spring": return [item.from, item.to];
    case "house": return [[item.at[0] - item.w / 2, item.at[1]], [item.at[0] + item.w / 2, item.at[1] + item.h + (item.roof ?? 0)]];
    case "vessel": {
      const o = vesselOutline(item);
      return [...o.left, ...o.right];
    }
    case "icon": { const w = (item.w ?? item.h * 0.6) / 2; return [[item.at[0] - w, item.at[1]], [item.at[0] + w, item.at[1] + item.h]]; }
    case "pic": return [item.at, [item.at[0] + item.w, item.at[1] + item.h]];
    case "north": return [item.at, [item.at[0], item.at[1] + (item.len ?? 1)]];
  }
}

// ---------------------------------------------------------------------------
// Prüfung

/** Meldungen zu ungültigen Daten einer Sachskizze (leer = in Ordnung) */
export function sketchProblems(node: SketchContent): string[] {
  const out: string[] = [];
  if (!(finite(node.width) && node.width > 0) || !(finite(node.height) && node.height > 0)) out.push("Sachskizze: width und height müssen Zahlen größer als 0 sein");
  if (!Array.isArray(node.items)) return [...out, "Sachskizze: items muss eine Liste sein"];
  node.items.forEach((item, i) => {
    const who = `Sachskizze, Element ${i + 1} (${(item as { k?: unknown })?.k})`;
    const pt = (name: string, p: unknown) => { if (!isPt(p)) out.push(`${who}: „${name}“ muss ein Punkt [x, y] sein`); };
    const pos = (name: string, v: unknown) => { if (!(finite(v) && v > 0)) out.push(`${who}: „${name}“ muss eine Zahl größer als 0 sein`); };
    if (!item || typeof item !== "object") { out.push(`${who}: kein Objekt`); return; }
    switch (item.k) {
      case "line": pt("from", item.from); pt("to", item.to); if (isPt(item.from) && isPt(item.to) && item.from[0] === item.to[0] && item.from[1] === item.to[1]) out.push(`${who}: Anfang und Ende sind derselbe Punkt`); break;
      case "dim": pt("from", item.from); pt("to", item.to); if (isPt(item.from) && isPt(item.to) && Math.hypot(item.to[0] - item.from[0], item.to[1] - item.from[1]) < 1e-6) out.push(`${who}: Anfang und Ende sind derselbe Punkt`); if (item.offset !== undefined && !finite(item.offset)) out.push(`${who}: „offset“ muss eine Zahl sein`); break;
      case "poly":
        if (!Array.isArray(item.points) || item.points.length < (item.open ? 2 : 3)) out.push(`${who}: braucht mindestens ${item.open ? 2 : 3} Punkte`);
        else item.points.forEach((p, n) => pt(`points[${n + 1}]`, p));
        if (item.sideLabels && item.sideLabels.length > (item.points?.length ?? 0)) out.push(`${who}: mehr sideLabels als Seiten`);
        break;
      case "rect": pt("at", item.at); pos("w", item.w); pos("h", item.h); if (item.sideLabels && item.sideLabels.length > 4) out.push(`${who}: höchstens 4 sideLabels (unten, rechts, oben, links)`); break;
      case "circle": pt("center", item.center); pos("r", item.r); break;
      case "arc": case "sector": pt("center", item.center); pos("r", item.r); if (!finite(item.from) || !finite(item.to)) out.push(`${who}: from und to müssen Winkel in Grad sein`); break;
      case "curve":
        if (item.fn !== undefined) { if (!compileFn(item.fn)) out.push(`${who}: Vorschrift „${item.fn}“ nicht lesbar`); if (item.domain && !(isPt(item.domain) && item.domain[0] < item.domain[1])) out.push(`${who}: domain muss [von, bis] mit von < bis sein`); }
        else if (!Array.isArray(item.through) || item.through.length < 2) out.push(`${who}: through braucht mindestens 2 Punkte (oder fn)`);
        else { item.through.forEach((p, n) => pt(`through[${n + 1}]`, p)); if (item.parabola && item.through.length !== 3) out.push(`${who}: parabola braucht genau 3 Punkte`); }
        break;
      case "ground": pt("from", item.from); pt("to", item.to); break;
      case "level": if (!finite(item.y)) out.push(`${who}: „y“ muss eine Zahl sein`); break;
      case "angle": pt("at", item.at); pt("a", item.a); pt("b", item.b); if (isPt(item.at) && isPt(item.a) && item.at[0] === item.a[0] && item.at[1] === item.a[1]) out.push(`${who}: Scheitel und Schenkelpunkt a fallen zusammen`); break;
      case "axes": if (item.at) pt("at", item.at); break;
      case "mark": pt("at", item.at); break;
      case "text": pt("at", item.at); if (typeof item.text !== "string" || !item.text.trim()) out.push(`${who}: „text“ fehlt`); break;
      case "dots":
        if (!Array.isArray(item.points) || !item.points.length || item.points.length > 1500) out.push(`${who}: braucht 1 bis 1500 Punkte`);
        else item.points.forEach((p, n) => pt(`points[${n + 1}]`, p));
        if (item.r !== undefined) pos("r", item.r);
        break;
      case "ladder": pt("foot", item.foot); pt("top", item.top); break;
      case "spring": pt("from", item.from); pt("to", item.to); break;
      case "house": pt("at", item.at); pos("w", item.w); pos("h", item.h); if (item.floors !== undefined && !(Number.isInteger(item.floors) && item.floors >= 1 && item.floors <= 12)) out.push(`${who}: floors = ganze Zahl von 1 bis 12`); break;
      case "vessel":
        pt("at", item.at); pos("h", item.h);
        if (item.shape !== undefined && !VESSEL_SHAPES.includes(item.shape)) out.push(`${who}: unbekannte Form „${item.shape}“ (erlaubt: ${VESSEL_SHAPES.join(", ")})`);
        if (item.shape === undefined && !item.profile) out.push(`${who}: shape oder profile angeben`);
        if (item.profile && (item.profile.length < 2 || item.profile.some((p) => !isPt(p) || p[0] < 0 || p[0] > 1 || p[1] < 0 || p[1] > 1) || item.profile.some((p, n) => n > 0 && p[0] < item.profile![n - 1][0]))) out.push(`${who}: profile = mindestens 2 Paare [Höhenanteil, halbe Breite] zwischen 0 und 1, von unten nach oben`);
        if (item.fill !== undefined && !(finite(item.fill) && item.fill >= 0 && item.fill <= 1)) out.push(`${who}: fill (Füllstand) muss zwischen 0 und 1 liegen`);
        if (item.layers !== undefined && (!Array.isArray(item.layers) || item.layers.some((layer, n) => !layer || !finite(layer.to) || layer.to <= 0 || layer.to > 1 || (n > 0 && layer.to <= item.layers![n - 1].to)))) out.push(`${who}: layers = Schichten von unten nach oben, je „to“ (Oberkante 0–1) aufsteigend`);
        if (item.layers?.length && item.fill !== undefined) out.push(`${who}: fill und layers nicht zusammen (layers ersetzt fill)`);
        if (item.w !== undefined) pos("w", item.w);
        break;
      case "icon": pt("at", item.at); pos("h", item.h); if (!SKETCH_ICONS.includes(item.name)) out.push(`${who}: unbekanntes Piktogramm „${item.name}“ (erlaubt: ${SKETCH_ICONS.join(", ")})`); break;
      case "pic": pt("at", item.at); pos("w", item.w); pos("h", item.h); if (!isScalePic(item.name)) out.push(`${who}: unbekanntes Bild „${item.name}“`); break;
      case "north": pt("at", item.at); break;
      default: out.push(`${who}: unbekannte Art`);
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// Beschreibung

const quote = (text: string) => `„${text}“`;

/** Beschreibung der sichtbaren Elemente – nennt nur, was im Bild steht (Beschriftungen, die fehlen, stehen auch hier nicht) */
export function describeSketch(node: SketchContent): string {
  if (node.alt) return node.alt;
  const labels = (text: string | undefined) => (text ? ` ${quote(text)}` : "");
  const parts: string[] = [];
  for (const item of node.items ?? []) {
    switch (item.k) {
      case "line": parts.push((item.arrow ? "Pfeil" : "Strecke") + labels(item.label)); break;
      case "poly": parts.push((item.open ? "Linienzug" : "Vieleck") + labels(item.label) + (item.sideLabels?.some(Boolean) ? ` mit Seitenmaßen ${item.sideLabels.filter(Boolean).map((l) => quote(l!)).join(", ")}` : "")); break;
      case "rect": parts.push("Rechteck" + labels(item.label) + (item.sideLabels?.some(Boolean) ? ` mit Seitenmaßen ${item.sideLabels.filter(Boolean).map((l) => quote(l!)).join(", ")}` : "")); break;
      case "circle": parts.push("Kreis" + labels(item.label) + (item.radius?.label ? ` mit Radius ${quote(item.radius.label)}` : item.radius ? " mit Radius" : "")); break;
      case "arc": parts.push((item.arrow ? "Bogenpfeil" : "Kreisbogen") + labels(item.label)); break;
      case "sector": parts.push("Kreisausschnitt" + labels(item.label)); break;
      case "curve": parts.push((item.parabola ? "Parabelbogen" : "Kurve") + labels(item.label)); break;
      case "ground": parts.push("Boden/Wand (schraffiert)" + labels(item.label)); break;
      case "level": parts.push((item.water ? "Wasserspiegel" : "Waagerechte") + labels(item.label)); break;
      case "dim": parts.push("Maßpfeil" + labels(item.label)); break;
      case "angle": parts.push(item.right ? "rechter Winkel" : "Winkel" + labels(item.label)); break;
      case "axes": parts.push("Achsenkreuz" + (item.xLabel || item.yLabel ? ` ${quote(item.xLabel ?? "")}/${quote(item.yLabel ?? "")}` : "")); break;
      case "mark": parts.push("Punkt" + labels(item.label)); break;
      case "text": parts.push("Text" + labels(item.text)); break;
      case "dots": parts.push(`Punktwolke aus ${item.points?.length ?? 0} Punkten`); break;
      case "ladder": parts.push("Leiter"); break;
      case "spring": parts.push("Feder"); break;
      case "house": parts.push((item.roof ? "Haus mit Satteldach" : "Haus") + (item.floors ? ` mit ${item.floors} Stockwerken` : "") + labels(item.label)); break;
      case "vessel": parts.push(`Gefäß (${item.shape ? VESSEL_DE[item.shape] : "eigenes Profil"}${item.fill !== undefined ? `, gefüllt bis ${Math.round(item.fill * 100)} %` : ""}${item.layers?.length ? `, gefüllt in ${item.layers.length} Schichten (${item.layers.map((l) => `${l.label ?? "Schicht"}`).join(", ")})` : ""})` + labels(item.label) + (item.labels?.h || item.labels?.d ? ` mit Maßen ${[item.labels?.h, item.labels?.d].filter(Boolean).map((l) => quote(l!)).join(", ")}` : "")); break;
      case "icon": parts.push(ICON_DE[item.name] + labels(item.label ?? item.text)); break;
      case "pic": parts.push(`Bild: ${SCALE_PIC_NAMES[item.name] ?? item.name}`); break;
      case "north": parts.push("Nordpfeil"); break;
    }
  }
  return "Skizze: " + (parts.length ? parts.join(", ") : "leer");
}

// ---------------------------------------------------------------------------
// Textausgabe (Gutachter, MCP, dump-tasks): jedes Element mit Lage und Beschriftung – „ohne Text“ heißt: im Bild steht dort nichts

const r1 = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
const at = (p: readonly number[]) => `(${r1(p[0])}|${r1(p[1])})`;
const nameOf = (text: string | undefined, none = "ohne Text") => (text ? `„${text}“` : none);

/** Alle Elemente der Skizze als Text, z. B. „Maßpfeil (1|0)–(6|4,9) „5,4 m““; Koordinaten in Skizzen-Einheiten (y nach oben, nicht maßstäblich) */
export function sketchText(node: SketchContent): string {
  const parts: string[] = [];
  for (const item of node.items ?? []) {
    switch (item.k) {
      case "line": parts.push(`${item.arrow ? "Pfeil" : "Strecke"} ${at(item.from)}–${at(item.to)}${item.label ? ` ${nameOf(item.label)}` : ""}${item.dashed ? " gestrichelt" : ""}`); break;
      case "poly": parts.push(`${item.open ? "Linienzug" : "Vieleck"} ${item.points.map(at).join("–")}${item.fill ? " gefüllt" : ""}${item.hatch ? " schraffiert" : ""}${item.label ? ` ${nameOf(item.label)}` : ""}${item.sideLabels?.some(Boolean) ? ` Seiten: ${item.sideLabels.map((l) => l ?? "–").join(" | ")}` : ""}`); break;
      case "rect": parts.push(`Rechteck ${at(item.at)} ${r1(item.w)}×${r1(item.h)}${item.fill ? " gefüllt" : ""}${item.hatch ? " schraffiert" : ""}${item.label ? ` ${nameOf(item.label)}` : ""}${item.sideLabels?.some(Boolean) ? ` Seiten (unten, rechts, oben, links): ${item.sideLabels.map((l) => l ?? "–").join(" | ")}` : ""}`); break;
      case "circle": parts.push(`Kreis M${at(item.center)} r=${r1(item.r)}${item.fill ? " gefüllt" : ""}${item.label ? ` ${nameOf(item.label)}` : ""}${item.radius ? ` Radiusstrecke ${nameOf(item.radius.label)}` : ""}`); break;
      case "sector": parts.push(`Kreisausschnitt M${at(item.center)} r=${r1(item.r)} ${r1(item.from)}°–${r1(item.to)}°${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "arc": parts.push(`${item.arrow ? "Bogenpfeil" : "Kreisbogen"} M${at(item.center)} r=${r1(item.r)} ${r1(item.from)}°–${r1(item.to)}°${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "curve": parts.push(`${item.fn ? `Kurve y = ${item.fn}` : `${item.parabola ? "Parabelbogen" : "Kurve"} durch ${(item.through ?? []).map(at).join("–")}`}${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "ground": parts.push(`Boden/Wand ${at(item.from)}–${at(item.to)} schraffiert (${{ below: "unten", above: "oben", left: "links", right: "rechts" }[item.side ?? "below"]})${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "level": parts.push(`${item.water ? "Wasserspiegel" : "Waagerechte"} y=${r1(item.y)}${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "dim": parts.push(`Maßpfeil ${at(item.from)}–${at(item.to)} ${nameOf(item.label)}`); break;
      case "angle": parts.push(`${item.right ? "rechter Winkel" : "Winkel"} bei ${at(item.at)} zwischen ${at(item.a)} und ${at(item.b)}${item.label ? ` ${nameOf(item.label)}` : item.right ? "" : " ohne Text"}`); break;
      case "axes": parts.push(`Achsenkreuz bei ${at(item.at ?? [0, 0])} (ohne Zahlen)${item.xLabel || item.yLabel ? ` ${nameOf(item.xLabel, "–")}/${nameOf(item.yLabel, "–")}` : ""}`); break;
      case "mark": parts.push(`Punkt ${at(item.at)}${item.hollow ? " offen" : ""} ${nameOf(item.label, "ohne Name")}`); break;
      case "text": parts.push(`Text ${at(item.at)} ${nameOf(item.text)}`); break;
      case "dots": parts.push(`Punktwolke (${item.points?.length ?? 0} Punkte)`); break;
      case "ladder": parts.push(`Leiter ${at(item.foot)}–${at(item.top)}`); break;
      case "spring": parts.push(`Feder ${at(item.from)}–${at(item.to)}`); break;
      case "house": parts.push(`Haus ${at(item.at)} ${r1(item.w)}×${r1(item.h)}${item.roof ? ` mit Dach (${r1(item.roof)} hoch)` : ""}${item.floors ? `, ${item.floors} Stockwerke` : ""}${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "vessel": parts.push(`Gefäß ${item.shape ? VESSEL_DE[item.shape] : "(eigenes Profil)"} ${at(item.at)} ${r1(item.h)} hoch${item.fill !== undefined ? `, gefüllt bis ${Math.round(item.fill * 100)} %` : ""}${item.layers?.length ? `, gefüllt in ${item.layers.length} Schichten (${item.layers.map((l) => `${l.label ? l.label + " " : ""}bis ${Math.round(l.to * 100)} %`).join(", ")})` : ""}${item.labels?.h ? ` Höhe ${nameOf(item.labels.h)}` : ""}${item.labels?.d ? ` Breite ${nameOf(item.labels.d)}` : ""}${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "icon": parts.push(`${ICON_DE[item.name]} ${at(item.at)}${item.text ? ` ${nameOf(item.text)}` : ""}${item.label ? ` ${nameOf(item.label)}` : ""}`); break;
      case "pic": parts.push(`Bild: ${SCALE_PIC_NAMES[item.name] ?? item.name} ${at(item.at)} ${r1(item.w)}×${r1(item.h)}`); break;
      case "north": parts.push(`Nordpfeil ${at(item.at)}`); break;
    }
  }
  return `Sachskizze ${r1(node.width)}×${r1(node.height)} (Skizzen-Einheiten, y nach oben, nicht maßstäblich): ${parts.join("; ") || "leer"}`;
}
