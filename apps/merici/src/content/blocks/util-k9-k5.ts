// Helfer für Klasse 9, Kapitel 5 (Trigonometrie): Winkelfunktionen im Gradmaß, Rundungsfelder mit gerundeten
// Fehlerwerten, rechtwinklige Dreiecke (über rightTriangle aus helpers.ts, maßstäblich skaliert) und allgemeine Dreiecke
// als Figur. Die Kinder rechnen mit dem eigenen Taschenrechner (Gradmaß) – die Felder prüfen mit Rundungsvorgabe.

import { formatNumber } from "../check";
import { roundTo } from "@schule/luecken/src/content/formats";
import { rightTriangle, type RightTriangleSpec } from "@schule/luecken/src/content/helpers";
import type { Content, FigureItem, Level, Mistake, MistakeDetail, NumberGap, Pt, Rng, SelectGap, Task } from "../types";
import { besideLabel, fit, rotatePt, vertexNames } from "./util-k8-k2";
import { figureFrame, figureLabelBoxes, figureLines, figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";

export { besideLabel, fit, rotatePt, vertexNames };
export { choiceWith, multiWith, retry, st, W } from "./util-k8-k2";
export { chance, pick, randInt, sample, shuffle, text } from "./util-k4";
export { roundTo };

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export type Gen = (level: Level, rng: Rng) => Draft;
export type Fig = Extract<Content, { t: "figure" }>;

// ---------------------------------------------------------------------------
// Winkelfunktionen im Gradmaß

const RAD = Math.PI / 180;
export const sinD = (x: number) => Math.sin(x * RAD);
export const cosD = (x: number) => Math.cos(x * RAD);
export const tanD = (x: number) => Math.tan(x * RAD);
export const asinD = (v: number) => Math.asin(v) / RAD;
export const acosD = (v: number) => Math.acos(v) / RAD;
export const atanD = (v: number) => Math.atan(v) / RAD;

/** Zahl deutsch, auf d Stellen gerundet (ohne Gleitkomma-Reste) */
export const fmt = (v: number, d = 6) => formatNumber(roundTo(v, d) + 0);
/** „7,5 cm“ */
export const u = (v: number, unit: string, d = 6) => `${fmt(v, d)} ${unit}`;
/** gegebene ganze Winkel „38°“, berechnete mit fester Stellenzahl „38,0°“ */
export const deg = (v: number, d = 1) => (Number.isInteger(roundTo(v, 9)) ? `${roundTo(v, 0)}°` : `${fix(v, d)}°`).replace("-", "−");
/** gerundetes Ergebnis mit Endnullen: „7,0 cm“ */
export const ur = (v: number, d: number, unit: string) => `${fix(v, d)} ${unit}`;
/** gerundete Zahl mit fester Stellenzahl (Endnullen), z. B. für Taschenrechner-Werte „0,600“ */
export const fix = (v: number, d: number) => roundTo(v, d).toFixed(Math.max(0, d)).replace(".", ",").replace("-", "−");

/**
 * Folgewege mit gerundeten Zwischenwerten: compute rechnet mit r(x) für jeden Zwischenwert; r rundet auf 1, 2 bzw. 3
 * Stellen. Ergebnisse werden als Anmerkung („ungerundet weiterrechnen“) hinterlegt.
 */
export function nears(compute: (r: (x: number) => number) => number, places: number[] = [1, 2, 3]): Wrong[] {
  return places.map((d) => ({ v: compute((x) => roundTo(x, d)), msg: "Fast – rechne mit dem ungerundeten Zwischenergebnis weiter (Speicher des Taschenrechners).", remark: true }));
}

/** Name der Rundungsstelle für Anweisungen */
export const ROUND_NAME: Record<number, string> = { 0: "ganze Zahlen", 1: "Zehntel", 2: "Hundertstel", 3: "Tausendstel", 4: "Zehntausendstel" };
export const roundWord = (d: number, what: "Grad" | "Länge" | "Zahl" = "Zahl") =>
  what === "Grad" ? (d === 0 ? "auf ganze Grad" : "auf Zehntelgrad") : `auf ${ROUND_NAME[d]}`;

/** möglicher Fehler: roher (ungerundeter) falscher Wert, Rückmeldung, optional Details */
export interface Wrong { v: number; msg: string; why?: string; code?: string; tag?: string; /** nur Anmerkung (kostet keinen Versuch), z. B. mit gerundetem Zwischenergebnis weitergerechnet */ remark?: boolean; /** Wert nicht auf die Rundungsstelle runden (z. B. Dezimalzahl statt Prozent, anders genau getippt) */ exact?: boolean }

/**
 * Zahlenlücke mit Rundungsvorgabe: answer ungerundet, Fehlerwerte werden wie die Lösung gerundet (so tippt sie das Kind),
 * Dubletten, Werte gleich der Lösung, nicht endliche und (ohne signed) negative Werte fallen weg.
 */
export function rnum(answer: number, d: number, opts: { unit?: string; wrong?: Wrong[]; signed?: boolean; slack?: number; label?: string } = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: roundTo(answer, 9) + 0, round: d };
  if (d > 0 || !Number.isInteger(gap.answer)) gap.decimal = true;
  if (opts.unit) gap.unit = opts.unit;
  if (opts.signed) gap.signed = true;
  if (opts.slack) gap.roundSlack = opts.slack;
  if (opts.label) gap.roundLabel = opts.label;
  const want = roundTo(answer, d);
  const seen = new Set<number>([Math.round(want * 10 ** d)]);
  const ms: Mistake[] = [];
  // Anmerkungen (gerundete Zwischenwerte) zuerst: fällt ein Fehlerwert zufällig mit einem plausiblen Rechenweg zusammen, gilt die Anmerkung
  const ordered = [...(opts.wrong ?? []).filter((w) => w.remark), ...(opts.wrong ?? []).filter((w) => !w.remark)];
  for (const w of ordered) {
    if (!Number.isFinite(w.v)) continue;
    const value = roundTo(w.v, w.exact ? 9 : d) + 0;
    if (!opts.signed && value < 0) continue;
    if (value === 0 && want !== 0) continue;
    // innerhalb der Rundungs-Toleranz (slack) wäre der Fehler nie erreichbar bzw. widersprüchlich
    if (Math.abs(value - want) <= (opts.slack ?? 0) * 10 ** -d + 1e-9) continue;
    const key = Math.round(value * 10 ** (w.exact ? 9 : d));
    if (seen.has(key)) continue;
    seen.add(key);
    const m: Mistake = { value, message: w.msg };
    if (w.why) m.why = w.why;
    if (w.code) m.code = w.code;
    if (w.tag) m.tag = w.tag;
    if (w.remark) m.remark = true;
    ms.push(m);
  }
  if (ms.length) gap.mistakes = ms;
  return gap;
}

/** exakte Zahlenlücke (ganzzahlig oder endlicher Dezimalbruch) */
export function xnum(answer: number, opts: { unit?: string; wrong?: Wrong[]; signed?: boolean; tolerance?: number } = {}): NumberGap {
  const a = roundTo(answer, 9) + 0;
  const gap: NumberGap = { gap: "number", answer: a };
  if (!Number.isInteger(a)) gap.decimal = true;
  if (opts.unit) gap.unit = opts.unit;
  if (opts.signed) gap.signed = true;
  if (opts.tolerance !== undefined) gap.tolerance = opts.tolerance;
  const seen = new Set<number>([Math.round(a * 1e6)]);
  const ms: Mistake[] = [];
  for (const w of opts.wrong ?? []) {
    const value = roundTo(w.v, 6) + 0;
    if (!Number.isFinite(value) || (!opts.signed && value < 0)) continue;
    if (opts.tolerance !== undefined && Math.abs(value - a) <= opts.tolerance + 1e-9) continue;
    const key = Math.round(value * 1e6);
    if (seen.has(key)) continue;
    seen.add(key);
    const m: Mistake = { value, message: w.msg };
    if (w.why) m.why = w.why;
    if (w.code) m.code = w.code;
    if (w.tag) m.tag = w.tag;
    ms.push(m);
  }
  if (ms.length) gap.mistakes = ms;
  return gap;
}

/** Auswahl-Lücke mit Hinweisen je falscher Option (Optionstext → Nachricht) */
export function sgap(options: string[], correct: string, msgs: Record<string, string> = {}, details: Record<string, MistakeDetail> = {}): SelectGap {
  const answer = options.indexOf(correct);
  if (answer < 0) throw new Error(`sgap: ${correct} fehlt in ${options.join("|")}`);
  const mistakes = options.flatMap((o, i) => (i !== answer && msgs[o] ? [{ option: i, message: msgs[o], ...(details[o] ?? {}) }] : []));
  return mistakes.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer };
}

// ---------------------------------------------------------------------------
// Bezeichnungen

/** Dreiecks-Namen: Ecken, Winkel (griechisch), Seiten (klein, gegenüber der Ecke) */
export interface Names { P: [string, string, string]; G: [string, string, string]; s: [string, string, string] }
const GREEK: Record<string, string> = { A: "α", B: "β", C: "γ", D: "δ", E: "ε", F: "φ", K: "κ", L: "λ", M: "μ", R: "ρ", S: "σ", T: "τ" };
export const STD: Names = names(["A", "B", "C"]);
export function names(p: [string, string, string]): Names {
  return { P: p, G: p.map((x) => GREEK[x]) as [string, string, string], s: p.map((x) => x.toLowerCase()) as [string, string, string] };
}
export const OTHER_SETS: [string, string, string][] = [["D", "E", "F"], ["K", "L", "M"], ["R", "S", "T"]];

// ---------------------------------------------------------------------------
// Rechtwinklige Dreiecke (maßstäblich)

/**
 * Rechtwinkliges Dreieck über rightTriangle: Katheten a (gegenüber der ersten Ecke) und b (gegenüber der zweiten) in
 * echten Längen, skaliert auf eine längere Kathete von `size` Kästchen. Der rechte Winkel liegt an der dritten Ecke.
 */
export function rtFig(a: number, b: number, spec: Omit<RightTriangleSpec, "a" | "b"> & { size?: number } = {}): Fig {
  const k = (spec.size ?? 8) / Math.max(a, b);
  const { size: _size, ...rest } = spec;
  return fixAngleLabels(rightTriangle({ ...rest, a: Math.round(a * k * 100) / 100, b: Math.round(b * k * 100) / 100 }));
}

/**
 * Winkelbeschriftungen einer fertigen Zeichnung nachbessern, wenn die Figuren-Prüfung (wie im Selbsttest) etwas meldet:
 * zuerst andere Bogenradien, dann die Angabe als Text auf der Winkelhalbierenden (weiter außen im Winkelfeld).
 * Ecken, Seiten und Maße bleiben unverändert; ohne Hinweise bleibt die Zeichnung, wie sie ist.
 */
export function fixAngleLabels(fig: Fig, width = 560, card = false): Fig {
  const lint = (f: Fig) => figureLint(f, width, card).length;
  const base = lint(fig);
  if (!base) return fig;
  const idx = fig.items.map((it, i) => (it.k === "angle" && it.label ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return fig;
  let best = fig, bestN = base;
  // strict: Beschriftung berührt keine Linie (nicht nur der Kern) – sonst klebt sie zwischen den Schenkeln
  const tryFig = (items: FigureItem[], strict = false) => { const f = { ...fig, items }; const n = lint(f); if (n === 0 && strict && !figureClear(f, 3)) return false; if (n < bestN) { best = f; bestN = n; } return n === 0; };
  for (const r of [0.8, 1.6, 2.2]) if (tryFig(fig.items.map((it, i) => (idx.includes(i) ? { ...it, r } as FigureItem : it)), true)) return best;
  for (const i of idx) {
    const ang = best.items[i] as Extract<FigureItem, { k: "angle" }>;
    const label = ang.label!;
    const ua = [ang.a[0] - ang.at[0], ang.a[1] - ang.at[1]], ub = [ang.b[0] - ang.at[0], ang.b[1] - ang.at[1]];
    const la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
    const ea = [ua[0] / la, ua[1] / la], eb = [ub[0] / lb, ub[1] / lb];
    const m = [ea[0] + eb[0], ea[1] + eb[1]], lm = Math.hypot(m[0], m[1]) || 1;
    const sign = ang.reflex ? -1 : 1;
    const half = 0.25 + label.length * 0.17; // halbe Textbreite (Kästchen, großzügig)
    const cands: Pt[] = [];
    // im Winkelfeld auf der Winkelhalbierenden, nicht zu weit weg
    for (const d of [1.4, 1.8, 2.2]) cands.push([ang.at[0] + sign * (m[0] / lm) * d, ang.at[1] + sign * (m[1] / lm) * d]);
    // außen neben einem Schenkel, auf Höhe des Bogens (Normale weg vom anderen Schenkel)
    for (const [e, o] of [[ea, eb], [eb, ea]] as const) {
      let n = [-e[1], e[0]];
      if (n[0] * o[0] + n[1] * o[1] > 0) n = [-n[0], -n[1]];
      for (const t of [1, 1.4, 0.7]) cands.push([ang.at[0] + e[0] * t + n[0] * (0.35 + Math.abs(n[0]) * half + Math.abs(n[1]) * 0.35), ang.at[1] + e[1] * t + n[1] * (0.35 + Math.abs(n[0]) * half + Math.abs(n[1]) * 0.35)]);
    }
    for (const strict of [true, false])
      for (const at of cands) {
        const items = best.items.map((it, j): FigureItem => (j === i ? { ...ang, label: undefined } : it));
        items.push({ k: "text", at: [Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100], text: label });
        if (tryFig(items, strict)) return best;
      }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Allgemeine Dreiecke

export interface TriSpec {
  /** Innenwinkel bei der 1. und 2. Ecke (Grad) */
  alpha: number;
  beta: number;
  /** Figur ist eine Bildkarte dieser Breite (px) – für die Figuren-Prüfung */
  card?: number;
  names?: [string, string, string];
  /** Seitenbeschriftung gegenüber Ecke 1, 2, 3 (null = keine) */
  sides?: (string | null)[];
  /** Winkelbeschriftung an Ecke 1, 2, 3 (null = kein Bogen) */
  angles?: (string | null)[];
  rotate?: number;
  mirror?: boolean;
  /** größte Ausdehnung in Kästchen */
  size?: number;
  /** Höhe von Ecke 3 auf die Seite 12 einzeichnen (Beschriftung) */
  height?: string;
}

/** Eckpunkte (y nach oben): P1 = (0,0), P2 = (c,0), P3 über der Seite */
export function triPoints(alpha: number, beta: number, c = 1): [Pt, Pt, Pt] {
  const gamma = 180 - alpha - beta;
  const b = (c * sinD(beta)) / sinD(gamma);
  return [[0, 0], [c, 0], [b * cosD(alpha), b * sinD(alpha)]];
}

export function triFig(spec: TriSpec): Fig {
  // Figuren-Prüfung wie im Selbsttest: bei Hinweisen (stumpfer/spitzer Winkel, Beschriftung näher an fremder Seite)
  // zuerst kleinere bzw. größere Winkelbögen, dann eine etwas andere Drehung – Maße und Lage der Ecken bleiben gleich
  const lint = (fig: Fig) => figureLint(fig, spec.card ?? 560, !!spec.card).length;
  const first = triFigAt(spec);
  if (!lint(first)) return first;
  for (const rotate of [spec.rotate ?? 0, (spec.rotate ?? 0) + 20, (spec.rotate ?? 0) - 20])
    for (const r of [undefined, 0.8, 0.6, 1.6, 2.2]) {
      const fig = triFigAt({ ...spec, rotate }, r);
      if (!lint(fig)) return fig;
    }
  // sehr stumpfer Winkel in flachem Dreieck: Winkelangabe als Text dicht an die Ecke in den Bogen (Winkelhalbierende)
  for (const d of [0.9, 0.7, 1.1, 1.3, 0.55, 1.6]) {
    const fig = triFigAt(spec, 0.8, d);
    if (!lint(fig)) return fig;
  }
  return first;
}

function triFigAt(spec: TriSpec, r?: number, near?: number): Fig {
  const raw = triPoints(spec.alpha, spec.beta, 1);
  const span = Math.max(...raw.map((p) => p[0])) - Math.min(...raw.map((p) => p[0]));
  const k = (spec.size ?? 10) / Math.max(span, raw[2][1]);
  let pts = raw.map(([x, y]) => [x * k * (spec.mirror ? -1 : 1), -y * k] as Pt);
  if (spec.rotate) pts = pts.map((p) => rotatePt(p, spec.rotate!));
  const [p1, p2, p3] = pts;
  const s = spec.sides ?? [];
  const items: FigureItem[] = [{ k: "polygon", points: [p1, p2, p3], sideLabels: [s[2] ?? null, s[0] ?? null, s[1] ?? null] }];
  const ang = spec.angles ?? [];
  const rr = r ? { r } : {};
  const arcAt = (at: Pt, a: Pt, b: Pt, label: string) => {
    const deg = Math.acos(((a[0] - at[0]) * (b[0] - at[0]) + (a[1] - at[1]) * (b[1] - at[1])) / (Math.hypot(a[0] - at[0], a[1] - at[1]) * Math.hypot(b[0] - at[0], b[1] - at[1]))) * 180 / Math.PI;
    if (near === undefined || deg < 95) { items.push({ k: "angle", at, a, b, label, ...rr }); return; }
    // Text auf der Winkelhalbierenden, near Kästchen von der Ecke
    const ua = [a[0] - at[0], a[1] - at[1]], ub = [b[0] - at[0], b[1] - at[1]];
    const la = Math.hypot(ua[0], ua[1]), lb = Math.hypot(ub[0], ub[1]);
    const m = [ua[0] / la + ub[0] / lb, ua[1] / la + ub[1] / lb], lm = Math.hypot(m[0], m[1]) || 1;
    items.push({ k: "angle", at, a, b, ...rr }, { k: "text", at: [at[0] + (m[0] / lm) * (near + 0.5), at[1] + (m[1] / lm) * (near + 0.5)], text: label });
  };
  if (ang[0]) arcAt(p1, p2, p3, ang[0]);
  if (ang[1]) arcAt(p2, p3, p1, ang[1]);
  if (ang[2]) arcAt(p3, p1, p2, ang[2]);
  if (spec.height !== undefined) {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    const t = ((p3[0] - p1[0]) * dx + (p3[1] - p1[1]) * dy) / (dx * dx + dy * dy);
    const f: Pt = [p1[0] + t * dx, p1[1] + t * dy];
    items.push({ k: "segment", from: p3, to: f, dashed: true, label: spec.height || undefined });
    items.push({ k: "right-angle", at: f, a: p3, b: t > 0.5 ? p1 : p2 });
  }
  items.push(...vertexNames(pts, spec.names ?? ["A", "B", "C"], 0.8));
  return fit(items, { margin: 1.4 });
}

/** Seitenlängen zu den Winkeln bei gegebener Seite c (gegenüber Ecke 3) */
export function triSides(alpha: number, beta: number, c: number): [number, number, number] {
  const gamma = 180 - alpha - beta;
  const k = c / sinD(gamma);
  return [k * sinD(alpha), k * sinD(beta), c];
}

/** Winkel aus drei Seiten (gegenüber den Ecken 1, 2, 3) */
export function triAngles(a: number, b: number, c: number): [number, number, number] {
  const alpha = acosD((b * b + c * c - a * a) / (2 * b * c));
  const beta = acosD((a * a + c * c - b * b) / (2 * a * c));
  return [alpha, beta, 180 - alpha - beta];
}

/** Kosinussatz: dritte Seite aus zwei Seiten und eingeschlossenem Winkel */
export const lawCos = (x: number, y: number, ang: number) => Math.sqrt(x * x + y * y - 2 * x * y * cosD(ang));

/**
 * Folgewege im allgemeinen Dreieck: Größe `key` ("s0"–"s2" Seiten, "a0"–"a2" Winkel gegenüber Ecke 0–2) über alle
 * üblichen Wege (Kosinussatz, Sinussatz, Winkelsumme, Flächeninhalt) aus gegebenen (exakt) und berechneten Werten.
 * Berechnete Werte gehen gerundet ein – und zweistufig auch so, wie das Kind sie selbst über einen gerundeten
 * Zwischenwert erhalten hat (Anmerkungs-Werte des Nachbarn). Ergebnis: Anmerkung „ungerundet weiterrechnen“.
 * Nicht für den Flächeninhalt: dessen Anmerkungswerte kommen aus expliziten Rechenwegen (areaNears im Generator),
 * sonst entstehen Kreiswege mit zu breiter Toleranz.
 */
export function triNear(S: readonly number[], A: readonly number[], known: ReadonlySet<string>, key: string, d = 1): Wrong[] {
  const exact = (k: string) => (k[0] === "s" ? S[Number(k[1])] : A[Number(k[1])]);
  const idx = [0, 1, 2];
  /** eine Stufe: Werte für key aus den Eingangswerten val(k) (Listen) */
  const stage = (key2: string, val: (k: string) => number[]): number[] => {
    const out: number[] = [];
    const combos = (ks: string[], f: (...v: number[]) => number) => {
      const lists = ks.map(val);
      const rec = (i: number, acc: number[]) => { if (i === lists.length) { const r = f(...acc); if (Number.isFinite(r)) out.push(r); return; } for (const v of lists[i]) rec(i + 1, [...acc, v]); };
      rec(0, []);
    };
    const q = Number(key2[1]);
    const [o1, o2] = idx.filter((x) => x !== q);
    if (key2[0] === "a") {
      combos(["s" + o1, "s" + o2, "s" + q], (p, r, t) => { const c = (p * p + r * r - t * t) / (2 * p * r); return Math.abs(c) <= 1 ? acosD(c) : NaN; });
      combos(["a" + o1, "a" + o2], (p, r) => 180 - p - r);
      for (const o of [o1, o2]) combos(["s" + q, "a" + o, "s" + o], (p, g, r) => { const v = (p * sinD(g)) / r; return v <= 1 ? (A[q] > 90 ? 180 - asinD(v) : asinD(v)) : NaN; });
    } else {
      combos(["s" + o1, "s" + o2, "a" + q], (p, r, g) => Math.sqrt(Math.max(0, p * p + r * r - 2 * p * r * cosD(g))));
      for (const o of [o1, o2]) combos(["s" + o, "a" + q, "a" + o], (p, g, h) => (p * sinD(g)) / sinD(h));
    }
    return out;
  };
  // Stufe 1: berechnete Werte gerundet; Stufe 2: zusätzlich die gerundeten Stufe-1-Werte der Nachbarn
  const r = (v: number) => roundTo(v, d);
  const one = (k: string) => (known.has(k) ? [exact(k)] : [r(exact(k))]);
  const two = (k: string) => (known.has(k) || k === key ? [exact(k)] : [...new Set([r(exact(k)), ...stage(k, one).map(r)])]);
  const vals = [...stage(key, one), ...stage(key, (k) => (k === key ? [exact(k)] : two(k)))];
  const uniq = [...new Set(vals.map((v) => roundTo(v, 6)))];
  return uniq.map((v) => ({ v, msg: "Fast – rechne mit dem ungerundeten Zwischenergebnis weiter (Speicher des Taschenrechners).", remark: true }));
}

/** strenger als figureLint: keine Linie berührt die ganze Beschriftung (plus Rand), für die Wahl unter Ausweichorten */
export function figureClear(fig: Fig, pad = 2): boolean {
  if (figureLint(fig).length) return false;
  const lines = figureLines(fig, figureFrame(fig));
  const hits = (a: [number, number], b: [number, number], r: { x0: number; x1: number; y0: number; y1: number }) => {
    let t0 = 0, t1 = 1;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const clip = (p: number, q: number) => { if (Math.abs(p) < 1e-12) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
    return clip(-dx, a[0] - r.x0) && clip(dx, r.x1 - a[0]) && clip(-dy, a[1] - r.y0) && clip(dy, r.y1 - a[1]) && t0 <= t1;
  };
  return figureLabelBoxes(fig).every((r) => !lines.some((l) => hits(l.a, l.b, { x0: r.x0 - pad, x1: r.x1 + pad, y0: r.y0 - pad, y1: r.y1 + pad })));
}
