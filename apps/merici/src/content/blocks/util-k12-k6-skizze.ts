// Jahrgang 12/13 · Kapitel 6 (Ebenen): Schrägbild-Helfer für Aufgaben und Lösungswege (Phase 2, Paket P11).
// Ebenenstück einer Koordinatengleichung im Quader, Geradenstück im Quader, Achsenrahmen. Skizzen in der Aufgabe zählen nicht
// zum Fingerabdruck (keyless); Skizzen im Lösungsweg sowieso nicht.

import type { Content, Coord3Content, Coord3Plane, Solid3Color } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { space } from "./util-k12-k5";
import { axisClashes, clearView, W_NARROW } from "./util-k12-k5r3d";
import { cleanFig, Wfig } from "./util-k12-k5s";

export type P3 = [number, number, number];
const EPS = 1e-9;
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: readonly number[], b: readonly number[]): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: readonly number[], b: readonly number[]): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;

/** Schnitt der Ebene n · x = d mit dem Quader [lo; hi]: Ecken des Vielecks (geordnet) oder null */
export function planeInBox(n: readonly number[], d: number, lo: readonly number[], hi: readonly number[]): P3[] | null {
  const corner = (m: number): P3 => [m & 1 ? hi[0] : lo[0], m & 2 ? hi[1] : lo[1], m & 4 ? hi[2] : lo[2]];
  const out: P3[] = [];
  const add = (p: P3) => { if (!out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6)) out.push(p.map(r6) as P3); };
  for (let m = 0; m < 8; m++) for (const bit of [1, 2, 4]) {
    if (m & bit) continue;
    const a = corner(m), b = corner(m | bit);
    const fa = dot(n, a) - d, fb = dot(n, b) - d;
    if (Math.abs(fa) < EPS) add(a);
    if (Math.abs(fb) < EPS) add(b);
    if (fa * fb < -EPS * EPS) { const t = fa / (fa - fb); add([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]); }
  }
  if (out.length < 3) return null;
  const c = out.reduce((s, p) => [s[0] + p[0] / out.length, s[1] + p[1] / out.length, s[2] + p[2] / out.length] as P3, [0, 0, 0] as P3);
  const e1 = sub(out[0], c), e2 = cross(n, e1);
  return out.sort((p, q) => Math.atan2(dot(sub(p, c), e2), dot(sub(p, c), e1)) - Math.atan2(dot(sub(q, c), e2), dot(sub(q, c), e1)));
}

/** Parameterbereich [t0; t1] der Geraden p + t·u im Quader [lo; hi] oder null */
export function lineInBox(p: readonly number[], u: readonly number[], lo: readonly number[], hi: readonly number[]): [number, number] | null {
  let t0 = -Infinity, t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(u[k]) < EPS) { if (p[k] < lo[k] - EPS || p[k] > hi[k] + EPS) return null; continue; }
    const a = (lo[k] - p[k]) / u[k], b = (hi[k] - p[k]) / u[k];
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 - t0 > 1e-6 ? [r6(t0), r6(t1)] : null;
}

/** Quader, der alle Punkte enthält (mit Rand pad, Ursprung immer dabei); jede Kante mindestens minFrac der längsten (Ebenenstücke werden keine Splitter) */
export function boxOf(pts: readonly (readonly number[])[], pad = 1, minFrac = 0.6): { lo: P3; hi: P3 } {
  const lo: P3 = [0, 0, 0], hi: P3 = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const L: P3 = lo.map((x) => (x < 0 ? Math.floor(x - pad) : 0)) as P3, H: P3 = hi.map((x) => Math.max(2, Math.ceil(x + pad))) as P3;
  const want = Math.ceil(Math.max(...[0, 1, 2].map((k) => H[k] - L[k])) * minFrac);
  for (let k = 0; k < 3; k++) {
    const miss = want - (H[k] - L[k]);
    if (miss <= 0) continue;
    if (L[k] < 0 && H[k] > 0) { L[k] -= Math.floor(miss / 2); H[k] += Math.ceil(miss / 2); } else if (L[k] < 0) L[k] -= miss; else H[k] += miss;
  }
  return { lo: L, hi: H };
}

/** Achsenlängen zum Quader: positive Länge mindestens 2, negative nur, wenn der Quader dorthin reicht */
export const axesOf = (lo: readonly number[], hi: readonly number[]) => ({ pos: hi.map((x) => Math.max(2, Math.ceil(x) + 1)) as P3, neg: lo.map((x) => (x < 0 ? Math.ceil(-x) + 0.5 : 0)) as P3 });

/** Ebenenstück der Ebene n · x = d im Quader (null, wenn die Ebene den Quader verfehlt) */
export function planePiece(n: readonly number[], d: number, lo: readonly number[], hi: readonly number[], extra: Omit<Coord3Plane, "points" | "p" | "u" | "v" | "r" | "s"> = {}): Coord3Plane | null {
  const pts = planeInBox(n, d, lo, hi);
  return pts ? { points: pts, ...extra } : null;
}

/** Geradenstück p + t·u im Quader (als coord3-lines-Eintrag) oder null */
export function lineInFig(p: readonly number[], u: readonly number[], lo: readonly number[], hi: readonly number[], extra: { label?: string; color?: Solid3Color; dashed?: boolean; arrow?: boolean } = {}) {
  const r = lineInBox(p, u, lo, hi);
  return r ? { p: [...p] as P3, u: [...u] as P3, range: r, ...extra } : null;
}

/** alle Koordinaten der Zeichnung durch k teilen (große Werte: Bild bleibt ähnlich, eine Einheit im Bild = k Einheiten) */
function shrink(c: Omit<Coord3Content, "t">, k: number): Omit<Coord3Content, "t"> {
  if (k === 1) return c;
  const q = (p: readonly number[]) => p.map((x) => r6(x / k)) as P3;
  return {
    ...c,
    ...(c.axes ? { axes: { ...(c.axes.pos ? { pos: c.axes.pos.map((x) => Math.max(2, Math.ceil(x / k))) as P3 } : {}), ...(c.axes.neg ? { neg: c.axes.neg.map((x) => (x > 0 ? Math.ceil(x / k) + 0.5 : 0)) as P3 } : {}) } } : {}),
    ...(c.points ? { points: c.points.map((p) => ({ ...p, at: q(p.at) })) } : {}),
    ...(c.segments ? { segments: c.segments.map((s) => ({ ...s, from: q(s.from), to: q(s.to) })) } : {}),
    ...(c.vectors ? { vectors: c.vectors.map((v) => ({ ...v, ...(v.at ? { at: q(v.at) } : {}), v: q(v.v) })) } : {}),
    ...(c.lines ? { lines: c.lines.map((l) => ({ ...l, p: q(l.p), u: q(l.u) })) } : {}),
    ...(c.planes ? { planes: c.planes.map((pl) => (pl.points ? { ...pl, points: pl.points.map(q) } : { ...pl, p: q(pl.p!), u: q(pl.u!), v: q(pl.v!) })) } : {}),
    ...(c.rights ? { rights: c.rights.map((r) => ({ at: q(r.at), a: q(r.a), b: q(r.b) })) } : {}),
    ...(c.angles ? { angles: c.angles.map((r) => ({ ...r, at: q(r.at), a: q(r.a), b: q(r.b) })) } : {}),
  };
}

/**
 * Schrägbild prüfen (Lint, nicht entartet, sonst anderer Achsenwinkel) – drehbar, ohne Achsenzahlen. Zu große Werte: alle
 * Koordinaten durch k = 2, 3, … teilen (Bild ähnlich, Achsen ohne Zahlen). Ergebnis mit k oder null, wenn es nicht sauber geht.
 */
export function fig3k(c: Omit<Coord3Content, "t">, opts: { numbers?: boolean; noShrink?: boolean; tidy?: boolean; arrows?: number } = {}): { fig: Coord3Content; k: number } | null {
  for (const k of opts.numbers || opts.noShrink ? [1] : [1, 2, 3, 4, 5, 6, 8, 10]) {
    const fig0 = cleanFig(space({ rotatable: true, numbers: opts.numbers ?? false, ...shrink(c, k) }), { tidy: opts.tidy });
    // tidy (P11, Runde 3): Namen und Achsen frei – keine Namen auf Achsen, Kanten oder anderen Namen, keine Ecken auf fremden Achsen
    // Runde 5: auch im schmalen Bild (Lösungsweg, Handy, etwa 300 px) prüfen; danach Namen in die freieste Lage
    const fig = fig0 && opts.tidy ? clearView(fig0, W_NARROW, { area: 40, ...(opts.arrows ? { arrows: opts.arrows } : {}) }) : fig0;
    if (fig) return { fig, k };
  }
  return null;
}
export const fig3 = (c: Omit<Coord3Content, "t">, opts: { numbers?: boolean; noShrink?: boolean } = {}): Coord3Content | null => fig3k(c, opts)?.fig ?? null;
/** Hinweis bei verkleinerter Zeichnung: ein Achsenstrich steht für k Einheiten */
const scaleNote = (k: number, unit: string) => `Ein Strich auf den Achsen steht für ${k} ${k === 1 && unit === "Einheiten" ? "Einheit" : unit}.`;
/**
 * Bild für die Aufgabe (zählt nicht zum Fingerabdruck): [Bild] oder, wenn verkleinert werden musste, [Bild, Hinweis zum Maßstab];
 * leer, wenn es kein sauberes Bild gibt.
 */
export function taskFigs(c: Omit<Coord3Content, "t">, unit = "Einheiten", o: { arrows?: number } = {}): Content[] {
  const r = fig3k(c, { tidy: true, ...o });
  if (!r) return [];
  // Achsen ohne Zahlen: der Maßstab steht immer darunter (auch 1 Strich = 1 Einheit), damit die Striche eindeutig sind
  return [keyless(r.fig), keyless<Content>({ t: "text", parts: [scaleNote(r.k, unit)] })];
}
/** Lösungsweg-Zeile mit Bild (Text um den Maßstab ergänzt, wenn verkleinert); leer, wenn es kein sauberes Bild gibt */
export function workedFig(title: string, txt: string, c: Omit<Coord3Content, "t"> | null, unit = "Einheiten", tidy = false) {
  const r = c && fig3k(c, { tidy });
  return r ? [Wfig(title, r.k === 1 ? txt : `${txt} ${scaleNote(r.k, unit)}`, r.fig)] : [];
}

/** workedFig mit der ruhigsten Ansicht (P11; P12 nutzt workedFig unverändert) */
export const workedFigT = (title: string, txt: string, c: Omit<Coord3Content, "t"> | null, unit = "Einheiten") => workedFig(title, txt, c, unit, true);

/** Drehpfeil um die x_(i+1)-Achse an der Stelle s: Kreisbogen (Radius r) als Streckenzug mit Pfeilspitze; Drehsinn mathematisch positiv (von der Achsenspitze aus gesehen gegen den Uhrzeigersinn), deg Grad */
export function turnArrow(i: number, s: number, r: number, deg: number, color: Solid3Color = "g3", long = false) {
  const [j, k] = [(i + 1) % 3, (i + 2) % 3];
  const at = (a: number): P3 => { const p: P3 = [0, 0, 0]; p[i] = s; p[j] = r6(r * Math.cos(a)); p[k] = r6(r * Math.sin(a)); return p; };
  const n = Math.max(6, Math.round(deg / 15));
  const a0 = Math.PI / 12;
  const arc = Array.from({ length: n }, (_, m) => ({ from: at(a0 + ((deg * Math.PI) / 180) * (m / n)), to: at(a0 + ((deg * Math.PI) / 180) * ((m + 1) / n)), color, ...(m === n - 1 ? { arrow: true } : {}) }));
  if (!long) return arc;
  // deutliche Spitze: das letzte Stück als längere Tangente (sonst ist die Pfeilspitze nur ein kurzer Ansatz)
  const e = a0 + (deg * Math.PI) / 180, last = arc[n - 1];
  const tg: P3 = [0, 0, 0]; tg[j] = r6(-Math.sin(e) * r * 0.55); tg[k] = r6(Math.cos(e) * r * 0.55);
  return [...arc.slice(0, -1), { ...last, arrow: undefined }, { from: last.to, to: [0, 1, 2].map((q) => r6(last.to[q] + tg[q])) as P3, color, arrow: true }].map(({ arrow, ...x }) => (arrow ? { ...x, arrow } : x));
}

type Col = Solid3Color;
/**
 * Gerade g: x = p + t·u und Ebene E: n · x = d im Quader um die wichtigen Punkte (Stützpunkt, Schnittpunkt bzw. Lotfußpunkt).
 * hit = Name des Schnittpunkts (nur im Lösungsweg zeigen!), sonst bleibt er unmarkiert. Ergebnis: Zeichnung (ungeprüft) oder null.
 */
export function lineAndPlane(g: { p: readonly number[]; u: readonly number[] }, E: { n: readonly number[]; d: number }, o: { g?: string; E?: string; hit?: string; pts?: { at: P3; label?: string; color?: Col }[]; gColor?: Col; pad?: number; normal?: boolean; /** Ebenenstück reicht um den Schnittpunkt herum mindestens so weit (D nicht an der Kante) */ around?: number; /** Länge des Normalenvektors (Standard 2) */ nLen?: number; /** schmales Stück durch ein Quadrat ersetzen */ wide?: boolean } = {}): Omit<Coord3Content, "t"> | null {
  const un = dot(g.u, E.n), nn = dot(E.n, E.n);
  const keys: P3[] = [[...g.p] as P3, [g.p[0] + g.u[0], g.p[1] + g.u[1], g.p[2] + g.u[2]]];
  let D: P3 | null = null;
  let nVec: { at: P3; v: P3; label: string; color: Col } | null = null;
  if (Math.abs(un) > EPS) {
    const t = (E.d - dot(E.n, g.p)) / un;
    D = [g.p[0] + t * g.u[0], g.p[1] + t * g.u[1], g.p[2] + t * g.u[2]].map(r6) as P3;
    keys.push(D);
    if (o.around) for (let k = 0; k < 3; k++) for (const sg of [-1, 1]) { const q: P3 = [...D]; q[k] += sg * o.around; keys.push(q); }
  } else {
    const s = (E.d - dot(E.n, g.p)) / nn;
    const F: P3 = [g.p[0] + s * E.n[0], g.p[1] + s * E.n[1], g.p[2] + s * E.n[2]];
    keys.push(F, [F[0] + g.u[0], F[1] + g.u[1], F[2] + g.u[2]]);
    // normal: g über die ganze Ebene (längeres Stück) und Normalenvektor n an E – senkrecht zu u, so ist u · n = 0 zu sehen
    if (o.normal) {
      keys.push([g.p[0] - g.u[0], g.p[1] - g.u[1], g.p[2] - g.u[2]], [g.p[0] + 2 * g.u[0], g.p[1] + 2 * g.u[1], g.p[2] + 2 * g.u[2]]);
      // nLen (P11, Runde 3: 3): n ragt deutlich über das Ebenenstück hinaus, sein Name steht nicht neben dem Namen der Ebene
      const k = (o.nLen ?? 2) / Math.sqrt(nn);
      nVec = { at: F.map(r6) as P3, v: E.n.map((x) => r6(x * k)) as P3, label: "$\\vec{n}$", color: "g3" as const };
      keys.push([F[0] + nVec.v[0], F[1] + nVec.v[1], F[2] + nVec.v[2]]);
    }
  }
  for (const q of o.pts ?? []) keys.push(q.at);
  const { lo, hi } = boxOf(keys, o.pad ?? 1);
  const pl0 = planePiece(E.n, E.d, lo, hi, { label: o.E ?? "E", color: "accent" });
  const ln = lineInFig(g.p, g.u, lo, hi, { label: o.g ?? "g", color: o.gColor ?? "coral", ...(nVec ? { arrow: true } : {}) });
  if (!pl0 || !ln) return null;
  // wide (Runde 5): Ist das Stück im Quader nur ein schmaler Streifen (z. B. senkrechte Ebene x₁ − 3x₂ = d), stattdessen ein
  // Quadrat in E um seine Mitte – so ist die Ebene als Fläche zu sehen, eine Gerade in E liegt sichtbar darin
  const pl = o.wide ? widePiece(pl0, E.n) : pl0;
  const all = pl === pl0 ? { lo, hi } : boxOf([...keys, ...(pl.points ?? [])], o.pad ?? 1);
  const points = [...(o.pts ?? []), ...(o.hit && D ? [{ at: D, label: o.hit, color: "g3" as const }] : [])];
  return { axes: axesOf(all.lo, all.hi), planes: [pl], lines: [ln], ...(points.length ? { points } : {}), ...(nVec ? { vectors: [nVec] } : {}) };
}
/** Ebenenstück als Quadrat um die Mitte des Stücks pl, wenn pl in einer Richtung weniger als zwei Drittel so breit ist wie in der anderen */
function widePiece(pl: Coord3Plane, n: readonly number[]): Coord3Plane {
  if (!pl.points || pl.points.length < 3) return pl;
  const pts = pl.points;
  const c = [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
  const nl = Math.hypot(...n) || 1, nn = n.map((x) => x / nl);
  // Breite des Stücks in 12 Richtungen der Ebene: schmalste und breiteste Richtung (bei einem Rechteck ist die Diagonale
  // nicht die breiteste Richtung im Sinne der Breite quer zu ihr – darum Breiten statt Eckabstände)
  const cr = (a: readonly number[], b: readonly number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const t0 = Math.abs(nn[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u0 = cr(nn, t0), ul = Math.hypot(...u0); const ua = u0.map((x) => x / ul); const va = cr(nn, ua);
  const ext = (e: number[]) => { const v = pts.map((p) => [0, 1, 2].reduce((sum, k) => sum + (p[k] - c[k]) * e[k], 0)); return Math.max(...v) - Math.min(...v); };
  let w1 = -1, w2 = Infinity, e1 = ua;
  for (let i = 0; i < 12; i++) {
    const t = (Math.PI * i) / 12, e = [0, 1, 2].map((k) => Math.cos(t) * ua[k] + Math.sin(t) * va[k]);
    const w = ext(e);
    w1 = Math.max(w1, w);
    // Quadrat ausgerichtet an der schmalsten Richtung (bei senkrechten Ebenen: Kanten waagerecht und senkrecht)
    if (w < w2) { w2 = w; e1 = e; }
  }
  const e2 = cr(nn, e1);
  if (Math.min(w1, w2) >= 0.65 * Math.max(w1, w2)) return pl;
  const h = 0.32 * Math.max(w1, w2);
  const at = (a: number, b: number) => c.map((x, k) => r6(x + a * h * e1[k] + b * h * e2[k])) as P3;
  return { points: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], ...(pl.label ? { label: pl.label } : {}), ...(pl.color ? { color: pl.color } : {}) };
}

/** zwei zueinander senkrechte Einheitsvektoren in der Ebene mit Normalenvektor n (der erste möglichst waagerecht) */
export function inPlaneBasis(n: readonly number[]): [P3, P3] {
  const unit = (v: readonly number[]): P3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  let a = cross(n, [0, 0, 1]);
  if (Math.hypot(...a) < 1e-9) a = [1, 0, 0];
  const ua = unit(a);
  return [ua, unit(cross(n, ua))];
}
/** quadratisches Ebenenstück mit Mitte c, halber Seitenlänge h, in der Ebene mit Normalenvektor n (Ecken gerundet) */
export function squareAt(c: readonly number[], n: readonly number[], h: number, extra: Omit<Coord3Plane, "points" | "p" | "u" | "v" | "r" | "s"> = {}): Coord3Plane {
  const [a, b] = inPlaneBasis(n);
  const at = (r: number, s: number): P3 => [0, 1, 2].map((k) => Math.round((c[k] + h * (r * a[k] + s * b[k])) * 100) / 100) as P3;
  return { points: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], ...extra };
}
/** Achsen, die alle Punkte enthalten (für Zeichnungen mit freien Ebenenstücken) */
export function axesFor(pts: readonly (readonly number[])[]) {
  const lo: P3 = [0, 0, 0], hi: P3 = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  return axesOf(lo.map((x) => (x < 0 ? Math.floor(x) : 0)), hi.map((x) => Math.ceil(x)));
}

/**
 * Zwei Ebenen n₁ · x = d₁ und n₂ · x = d₂. Mit Schnittgerade (line: Stützpunkt p, Richtung u): „aufgeschlagenes Buch“ – je ein
 * Halbebenen-Stück an g (Seiten so gewählt, dass das Buch weit offen ist), g als Linie mit Namen. Ohne Schnittgerade (parallel,
 * identisch): Ebenenstücke im Quader um die Lotfußpunkte vom Ursprung; identische Ebenen als ein Stück „E₁ = E₂“.
 */
export function twoPlanes(E1: { n: readonly number[]; d: number }, E2: { n: readonly number[]; d: number }, o: { same?: boolean; line?: { p: readonly number[]; u: readonly number[]; label?: string }; names?: [string, string]; /** P11, Runde 3: Buch entlang g verschieben (keine scheinbaren Achsentreffer), parallele Stücke stärker versetzt */ tidy?: boolean } = {}): Omit<Coord3Content, "t"> | null {
  const [a, b] = o.names ?? ["E₁", "E₂"];
  const r2 = (x: number) => Math.round(x * 100) / 100;
  if (o.line) {
    const { p, u } = o.line;
    const lu = Math.hypot(u[0], u[1], u[2]);
    const uh = u.map((x) => x / lu);
    const side = (n: readonly number[]) => { const w = cross(n, uh); const l = Math.hypot(...w); return w.map((x) => x / l); };
    const w1 = side(E1.n);
    let w2 = side(E2.n);
    if (dot(w1, w2) > 0) w2 = w2.map((x) => -x);
    const at = (r: number, w: readonly number[], s: number): P3 => [0, 1, 2].map((k) => r2(p[k] + r * uh[k] + s * w[k])) as P3;
    // Runde 3: das „Buch“ entlang g so verschieben, dass g und die Ecken im Bild möglichst keine Achse scheinbar treffen
    const scene = (m: number) => {
      const half = (w: readonly number[]): P3[] => [at(m - 2, w, 0), at(m + 3, w, 0), at(m + 3, w, 3), at(m - 2, w, 3)];
      const q1 = half(w1), q2 = half(w2);
      const from = at(m - 2.6, w1, 0), to = at(m + 3.6, w1, 0);
      return {
        axes: axesFor([...q1, ...q2, from, to]),
        planes: [{ points: q1, label: a, color: "accent" as const }, { points: q2, label: b, color: "coral" as const }],
        segments: [{ from, to, label: o.line!.label, color: "g3" as const }],
      };
    };
    const scenes = (o.tidy ? [0, -1, 1, -2, 2] : [0]).map(scene);
    const clash = scenes.length > 1 ? scenes.map(axisClashes) : [0];
    return scenes[clash.indexOf(Math.min(...clash))];
  }
  const foot = (E: { n: readonly number[]; d: number }): P3 => { const k = E.d / dot(E.n, E.n); return [E.n[0] * k, E.n[1] * k, E.n[2] * k]; };
  const { lo, hi } = boxOf([foot(E1), foot(E2)], 1.5);
  const p1 = planePiece(E1.n, E1.d, lo, hi, { label: o.same ? `${a} = ${b}` : a, color: "accent" });
  // parallele Ebenen: das zweite Stück in seiner Ebene etwas versetzt, damit sich die Stücke im Bild nicht ganz decken
  const par = !o.same && Math.hypot(...cross(E1.n, E2.n)) < EPS;
  // Runde 3: stärker versetzt (0,6 statt 0,35 der Quaderkante), damit sich die Stücke im Bild kaum noch überdecken
  const sh = par ? inPlaneBasis(E2.n)[0].map((x) => r6(x * (o.tidy ? 0.6 : 0.35) * Math.max(...[0, 1, 2].map((k) => hi[k] - lo[k])))) : [0, 0, 0];
  const p2 = o.same ? null : planePiece(E2.n, E2.d, lo.map((x, k) => x + sh[k]), hi.map((x, k) => x + sh[k]), { label: b, color: "coral" });
  if (!p1 || (!o.same && !p2)) return null;
  return { axes: axesOf(lo.map((x, k) => Math.min(x, x + sh[k])), hi.map((x, k) => Math.max(x, x + sh[k]))), planes: p2 ? [p1, p2] : [p1] };
}
