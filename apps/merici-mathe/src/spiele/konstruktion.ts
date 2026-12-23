// „Konstruktions-Werkstatt“ (Kl. 7, Kap. 5 Geometrische Konstruktionen, dazu Kap. 4 sss): Konstruieren nur mit Zirkel und
// Lineal auf einer freien Zeichenfläche. Jede Aufgabe hat zufällige Ausgangspunkte; die App prüft, ob das Ziel (Punkt,
// Gerade oder Kreis) konstruiert ist. Wer eine Grundkonstruktion geschafft hat, bekommt sie als eigenes Werkzeug
// (z. B. „Mittelsenkrechte“ mit einem Tipp) für die späteren Aufgaben. Gezählt werden die Schritte mit Zirkel, Lineal
// und eigenen Werkzeugen; Punkte setzen ist frei.
// Rein, ohne React: Oberfläche in ui/Konstruktion.tsx, Tests in konstruktion.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Pt = [number, number];

/** Zeichenfläche in Einheiten (x nach rechts, y nach oben) */
export const BREITE = 12;
export const HOEHE = 10;

export type Obj =
  | { typ: "punkt"; p: Pt; name?: string; gegeben?: boolean }
  /** Gerade durch a und b; strecke = nur zwischen a und b zeichnen (gegebene Seiten), geschnitten wird trotzdem die ganze Gerade */
  | { typ: "gerade"; a: Pt; b: Pt; strecke?: boolean; name?: string; gegeben?: boolean }
  | { typ: "kreis"; m: Pt; r: number; name?: string; gegeben?: boolean; /** Mittelpunkt nicht zeigen (Aufgabe „Mittelpunkt finden“) */ ohneMitte?: boolean };

export type Linie = Extract<Obj, { typ: "gerade" }>;
export type Kreis = Extract<Obj, { typ: "kreis" }>;

/** Werkzeuge: Grundwerkzeuge und freischaltbare (eigene) Werkzeuge */
export type Werkzeug = "punkt" | "gerade" | "kreis" | "abgreifen" | "mittelsenkrechte" | "mittelpunkt" | "senkrechte" | "winkelhalbierende" | "parallele";

export const GRUND: Werkzeug[] = ["punkt", "gerade", "kreis", "abgreifen"];

export const WERKZEUG_INFO: Record<Werkzeug, { name: string; anleitung: string; schritte: 0 | 1 }> = {
  punkt: { name: "Punkt", anleitung: "Tippe auf einen Schnittpunkt oder auf eine Linie, um dort einen Punkt zu setzen.", schritte: 0 },
  gerade: { name: "Lineal", anleitung: "Tippe auf zwei Punkte. Das Lineal zeichnet die Gerade durch beide.", schritte: 1 },
  kreis: { name: "Zirkel", anleitung: "Tippe zuerst auf den Mittelpunkt. Dann tippe auf einen Punkt des Kreises oder irgendwohin für einen freien Radius.", schritte: 1 },
  abgreifen: { name: "Zirkel abgreifen", anleitung: "Tippe auf zwei Punkte, um den Abstand in den Zirkel zu nehmen. Dann tippe auf den Mittelpunkt.", schritte: 1 },
  mittelsenkrechte: { name: "Mittelsenkrechte", anleitung: "Tippe auf zwei Punkte.", schritte: 1 },
  mittelpunkt: { name: "Mittelpunkt", anleitung: "Tippe auf zwei Punkte.", schritte: 1 },
  senkrechte: { name: "Senkrechte", anleitung: "Tippe auf einen Punkt, dann auf eine Gerade.", schritte: 1 },
  winkelhalbierende: { name: "Winkelhalbierende", anleitung: "Tippe auf den ersten Schenkel, den Scheitel und den zweiten Schenkel.", schritte: 1 },
  parallele: { name: "Parallele", anleitung: "Tippe auf einen Punkt, dann auf eine Gerade.", schritte: 1 },
};

/** was als Nächstes anzutippen ist, je nach Zahl der schon gewählten Punkte */
export const WERKZEUG_SCHRITTE: Record<Werkzeug, string[]> = {
  punkt: ["Tippe auf einen Schnittpunkt oder auf eine Linie."],
  gerade: ["Tippe auf den ersten Punkt.", "Tippe auf den zweiten Punkt."],
  kreis: ["Tippe auf den Mittelpunkt.", "Tippe auf einen Punkt des Kreises oder ins Freie."],
  abgreifen: ["Tippe auf den ersten Punkt des Abstands.", "Tippe auf den zweiten Punkt des Abstands.", "Tippe auf den Mittelpunkt des Kreises."],
  mittelsenkrechte: ["Tippe auf den ersten Punkt.", "Tippe auf den zweiten Punkt."],
  mittelpunkt: ["Tippe auf den ersten Punkt.", "Tippe auf den zweiten Punkt."],
  senkrechte: ["Tippe auf einen Punkt.", "Tippe jetzt auf eine Gerade."],
  parallele: ["Tippe auf einen Punkt.", "Tippe jetzt auf eine Gerade."],
  winkelhalbierende: ["Tippe auf einen Punkt des ersten Schenkels.", "Tippe auf den Scheitel.", "Tippe auf einen Punkt des zweiten Schenkels."],
};

// ---------------------------------------------------------------------------
// Geometrie

export const EPS = 1e-6;
/** Toleranz beim Vergleich mit dem Ziel (Einheiten); Konstruktionen sind exakt, freie Radien zählen nicht für Ziele */
export const ZIEL_TOL = 0.04;

export const abst = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const mul = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];
const dot = (p: Pt, q: Pt) => p[0] * q[0] + p[1] * q[1];
const mitte = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const normal = (d: Pt): Pt => [-d[1], d[0]];

/** Abstand eines Punktes von einer Geraden */
export function abstGerade(p: Pt, g: { a: Pt; b: Pt }): number {
  const d = sub(g.b, g.a);
  const l = Math.hypot(d[0], d[1]);
  return Math.abs((p[0] - g.a[0]) * d[1] - (p[1] - g.a[1]) * d[0]) / l;
}

/** Lotfußpunkt von p auf g */
export function fusspunkt(p: Pt, g: { a: Pt; b: Pt }): Pt {
  const d = sub(g.b, g.a);
  const t = dot(sub(p, g.a), d) / dot(d, d);
  return add(g.a, mul(d, t));
}

/** Schnittpunkte zweier Objekte (Geraden unendlich lang) */
export function schnitt(o1: Obj, o2: Obj): Pt[] {
  if (o1.typ === "punkt" || o2.typ === "punkt") return [];
  if (o1.typ === "gerade" && o2.typ === "gerade") {
    const d1 = sub(o1.b, o1.a), d2 = sub(o2.b, o2.a);
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < EPS) return [];
    const t = ((o2.a[0] - o1.a[0]) * d2[1] - (o2.a[1] - o1.a[1]) * d2[0]) / den;
    return [add(o1.a, mul(d1, t))];
  }
  if (o1.typ === "kreis" && o2.typ === "kreis") {
    const d = abst(o1.m, o2.m);
    if (d < EPS || d > o1.r + o2.r + EPS || d < Math.abs(o1.r - o2.r) - EPS) return [];
    const a = (o1.r * o1.r - o2.r * o2.r + d * d) / (2 * d);
    const h2 = o1.r * o1.r - a * a;
    const h = h2 < 0 ? 0 : Math.sqrt(h2);
    const u = mul(sub(o2.m, o1.m), 1 / d);
    const p = add(o1.m, mul(u, a));
    if (h < EPS) return [p];
    const n = normal(u);
    return [add(p, mul(n, h)), add(p, mul(n, -h))];
  }
  const g = (o1.typ === "gerade" ? o1 : o2) as Linie;
  const k = (o1.typ === "kreis" ? o1 : o2) as Kreis;
  const f = fusspunkt(k.m, g);
  const dd = abst(f, k.m);
  if (dd > k.r + EPS) return [];
  const d = sub(g.b, g.a);
  const u = mul(d, 1 / Math.hypot(d[0], d[1]));
  const h = Math.sqrt(Math.max(0, k.r * k.r - dd * dd));
  if (h < EPS) return [f];
  return [add(f, mul(u, h)), add(f, mul(u, -h))];
}

export const imFeld = (p: Pt, rand = 0) => p[0] >= -rand && p[0] <= BREITE + rand && p[1] >= -rand && p[1] <= HOEHE + rand;

/** liegt p (auf der Geraden) innerhalb einer gezeichneten Strecke? Geraden ohne „strecke“ sind unendlich lang */
function aufGezeichnetem(p: Pt, o: Obj): boolean {
  if (o.typ !== "gerade" || !o.strecke) return true;
  const d = sub(o.b, o.a);
  const t = dot(sub(p, o.a), d) / dot(d, d);
  return t >= -0.01 && t <= 1.01;
}

/** alle Schnittpunkte der Linien und Kreise (im Feld, bei Strecken nur auf der Strecke, ohne Doppelte) */
export function alleSchnitte(objs: readonly Obj[]): Pt[] {
  const out: Pt[] = [];
  const linien = objs.filter((o) => o.typ !== "punkt");
  for (let i = 0; i < linien.length; i++) for (let j = i + 1; j < linien.length; j++) {
    for (const p of schnitt(linien[i], linien[j])) {
      if (imFeld(p, 0.3) && aufGezeichnetem(p, linien[i]) && aufGezeichnetem(p, linien[j]) && !out.some((q) => abst(p, q) < 1e-4)) out.push(p);
    }
  }
  return out;
}

export const punkte = (objs: readonly Obj[]): Pt[] => objs.flatMap((o) => (o.typ === "punkt" ? [o.p] : []));

// ---------------------------------------------------------------------------
// Werkzeuge (exakt). Die Oberfläche ruft sie mit eingerasteten Punkten auf.

export const gerade = (p: Pt, q: Pt): Linie => ({ typ: "gerade", a: p, b: q });
export const kreis = (m: Pt, r: number): Kreis => ({ typ: "kreis", m, r });
export const kreisDurch = (m: Pt, p: Pt): Kreis => kreis(m, abst(m, p));
export function mittelsenkrechte(p: Pt, q: Pt): Linie { const m = mitte(p, q); return gerade(m, add(m, normal(sub(q, p)))); }
export const mittelpunkt = (p: Pt, q: Pt): Obj => ({ typ: "punkt", p: mitte(p, q) });
export function senkrechte(p: Pt, g: { a: Pt; b: Pt }): Linie { return gerade(p, add(p, normal(sub(g.b, g.a)))); }
export function parallele(p: Pt, g: { a: Pt; b: Pt }): Linie { return gerade(p, add(p, sub(g.b, g.a))); }
export function winkelhalbierende(a: Pt, s: Pt, b: Pt): Linie {
  const u = sub(a, s), v = sub(b, s);
  const w = add(mul(u, 1 / Math.hypot(u[0], u[1])), mul(v, 1 / Math.hypot(v[0], v[1])));
  return gerade(s, add(s, Math.hypot(w[0], w[1]) < EPS ? normal(u) : w));
}

// ---------------------------------------------------------------------------
// Ziele

export type Ziel = { art: "punkt"; p: Pt } | { art: "gerade"; a: Pt; b: Pt } | { art: "kreis"; m: Pt; r: number };

/** passt ein Objekt zu einem Ziel? */
export function trifft(o: Obj, z: Ziel): boolean {
  if (z.art === "punkt") return o.typ === "punkt" && abst(o.p, z.p) < ZIEL_TOL;
  if (z.art === "gerade") return o.typ === "gerade" && abstGerade(z.a, o) < ZIEL_TOL && abstGerade(z.b, o) < ZIEL_TOL;
  return o.typ === "kreis" && abst(o.m, z.m) < ZIEL_TOL && Math.abs(o.r - z.r) < ZIEL_TOL;
}

/** Ziel erfüllt: jede Anforderung (äußere Liste) durch eines der eigenen Objekte in einer ihrer Möglichkeiten (innere Liste) */
export function erfuellt(objs: readonly Obj[], ziel: readonly (readonly Ziel[])[]): boolean {
  const eigene = objs.filter((o) => !o.gegeben);
  return ziel.every((moeglich) => moeglich.some((z) => eigene.some((o) => trifft(o, z))));
}

// ---------------------------------------------------------------------------
// Aufgaben

export interface Start {
  objs: Obj[];
  ziel: Ziel[][];
}

export interface Aufgabe {
  id: string;
  titel: string;
  /** Auftrag mit den Namen der gegebenen Punkte */
  auftrag: string;
  /** Tipp: der erste Denkschritt, nicht die ganze Konstruktion */
  tipp: string;
  /** Schritte mit den Werkzeugen, die in dieser Aufgabe zur Verfügung stehen (bestmöglich) */
  meister: number;
  /** nach dem Lösen neues eigenes Werkzeug */
  frei?: Werkzeug;
  /** Abschlusssatz: was die Konstruktion zeigt */
  merke: string;
  start: (rnd: () => number) => Start;
}

const P = (p: Pt, name: string): Obj => ({ typ: "punkt", p, name, gegeben: true });
const S = (a: Pt, b: Pt, name?: string): Obj => ({ typ: "gerade", a, b, strecke: true, gegeben: true, ...(name ? { name } : {}) });
const G = (a: Pt, b: Pt, name?: string): Obj => ({ typ: "gerade", a, b, gegeben: true, ...(name ? { name } : {}) });
const zz = (rnd: () => number, von: number, bis: number) => Math.round((von + rnd() * (bis - von)) * 10) / 10;
const rpt = (rnd: () => number, x0: number, x1: number, y0: number, y1: number): Pt => [zz(rnd, x0, x1), zz(rnd, y0, y1)];

/** Winkel bei q im Dreieck p-q-r (Grad) */
export function winkel(p: Pt, q: Pt, r: Pt): number {
  const u = sub(p, q), v = sub(r, q);
  return (Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))))) * 180) / Math.PI;
}

/** Dreieck mit Winkeln zwischen min und max und Seiten mindestens laenge, ganz im Feld (Rand rand) */
function dreieck(rnd: () => number, min = 35, max = 100, laenge = 4.5, rand = 1.5): [Pt, Pt, Pt] {
  for (let i = 0; i < 5000; i++) {
    const a = rpt(rnd, rand, BREITE - rand, rand, HOEHE - rand);
    const b = rpt(rnd, rand, BREITE - rand, rand, HOEHE - rand);
    const c = rpt(rnd, rand, BREITE - rand, rand, HOEHE - rand);
    const w = [winkel(b, a, c), winkel(a, b, c), winkel(a, c, b)];
    if (w.every((x) => x >= min && x <= max) && abst(a, b) >= laenge && abst(b, c) >= laenge && abst(a, c) >= laenge) {
      // gegen den Uhrzeigersinn benennen (C oben links von AB gedacht), damit Beschriftungen außen stehen
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      return cross > 0 ? [a, b, c] : [a, c, b];
    }
  }
  return [[2, 2], [10, 2], [5, 8]];
}

/** waagerechte-ish Strecke AB in der unteren Hälfte, Länge zwischen lmin und lmax */
function strecke(rnd: () => number, lmin: number, lmax: number, yMin = 2, yMax = 4.5): [Pt, Pt] {
  for (let i = 0; i < 2000; i++) {
    const l = zz(rnd, lmin, lmax);
    const w = ((zz(rnd, -20, 20)) * Math.PI) / 180;
    const a = rpt(rnd, 1.5, BREITE - 1.5 - l, yMin, yMax);
    const b: Pt = [Math.round((a[0] + l * Math.cos(w)) * 10) / 10, Math.round((a[1] + l * Math.sin(w)) * 10) / 10];
    if (imFeld(b, -1.2)) return [a, b];
  }
  return [[3, 3], [9, 3]];
}

/** Strecke für das gleichseitige Dreieck: beide Kreise mit Radius AB liegen ganz auf der Zeichenfläche */
function gleichseitStrecke(rnd: () => number): [Pt, Pt] {
  for (let i = 0; i < 2000; i++) {
    const [a, b] = strecke(rnd, 3, 3.8, 3.5, 6.5);
    const l = abst(a, b);
    if ([a, b].every((p) => p[0] >= l && p[0] <= BREITE - l && p[1] >= l && p[1] <= HOEHE - l)) return [a, b];
  }
  return [[4.2, 5], [7.8, 5]];
}

/** Strecke, bei der die Kreise mit Radius AB sich noch auf dem Blatt schneiden (oben und unten antippbar) */
function halbierStrecke(rnd: () => number, lmin: number, lmax: number, yMin: number, yMax: number): [Pt, Pt] {
  for (let i = 0; i < 2000; i++) {
    const [a, b] = strecke(rnd, lmin, lmax, yMin, yMax);
    const m = mitte(a, b), n = mul(normal(sub(b, a)), Math.sqrt(3) / 2);
    if (imFeld(add(m, n), -0.4) && imFeld(sub(m, n), -0.4)) return [a, b];
  }
  return [[4, 5], [8, 5]];
}

const zielPunkt = (p: Pt): Ziel => ({ art: "punkt", p });
const zielGerade = (g: { a: Pt; b: Pt }): Ziel => ({ art: "gerade", a: g.a, b: g.b });
const zielKreis = (m: Pt, r: number): Ziel => ({ art: "kreis", m, r });

/** Umkreismittelpunkt */
export function umkreismitte(a: Pt, b: Pt, c: Pt): Pt { return schnitt(mittelsenkrechte(a, b), mittelsenkrechte(b, c))[0]; }
/** Inkreismittelpunkt */
export function inkreismitte(a: Pt, b: Pt, c: Pt): Pt { return schnitt(winkelhalbierende(b, a, c), winkelhalbierende(a, b, c))[0]; }

export const AUFGABEN: Record<GegnerStufe, Aufgabe[]> = {
  // Stufe 1: Grundkonstruktionen nur mit Zirkel und Lineal; jede geschaffte wird ein eigenes Werkzeug
  1: [
    {
      id: "gleichseitig", titel: "Gleichseitiges Dreieck",
      auftrag: "Konstruiere einen Punkt C, sodass das Dreieck ABC gleichseitig ist.",
      tipp: "Alle Seiten sind so lang wie AB. Welche Punkte sind von A genau so weit entfernt wie B?",
      meister: 2, merke: "Die beiden Kreise mit Radius AB schneiden sich in C. Es gibt zwei solche Punkte, oberhalb und unterhalb von AB.",
      start: (rnd) => {
        const [a, b] = gleichseitStrecke(rnd);
        const h = abst(a, b) * Math.sqrt(3) / 2, n = mul(normal(sub(b, a)), 1 / abst(a, b));
        const m = mitte(a, b);
        return { objs: [S(a, b), P(a, "A"), P(b, "B")], ziel: [[zielPunkt(add(m, mul(n, h))), zielPunkt(add(m, mul(n, -h)))]] };
      },
    },
    {
      id: "mittelsenkrechte", titel: "Mittelsenkrechte", frei: "mittelsenkrechte",
      auftrag: "Konstruiere die Mittelsenkrechte der Strecke AB.",
      tipp: "Zeichne um A und um B Kreise mit demselben Radius. Er muss größer sein als die halbe Strecke.",
      meister: 3, merke: "Jeder Punkt der Mittelsenkrechten ist von A und B gleich weit entfernt. Ab jetzt hast du das Werkzeug „Mittelsenkrechte“.",
      start: (rnd) => {
        const [a, b] = halbierStrecke(rnd, 3, 5, 3.5, 6.5);
        return { objs: [S(a, b), P(a, "A"), P(b, "B")], ziel: [[zielGerade(mittelsenkrechte(a, b))]] };
      },
    },
    {
      id: "mittelpunkt", titel: "Mittelpunkt einer Strecke", frei: "mittelpunkt",
      auftrag: "Konstruiere den Mittelpunkt M der Strecke AB.",
      tipp: "Die Mittelsenkrechte geht genau durch die Mitte von AB.",
      meister: 1, merke: "Die Mittelsenkrechte schneidet AB in der Mitte. Ab jetzt hast du das Werkzeug „Mittelpunkt“.",
      start: (rnd) => {
        const [a, b] = halbierStrecke(rnd, 3, 5, 3.5, 6.5);
        return { objs: [S(a, b), P(a, "A"), P(b, "B")], ziel: [[zielPunkt(mitte(a, b))]] };
      },
    },
    {
      id: "senkrechte-auf", titel: "Senkrechte in einem Punkt",
      auftrag: "Konstruiere die Senkrechte zur Geraden g, die durch den Punkt P auf g geht.",
      tipp: "Ein Kreis um P schneidet g in zwei Punkten. P liegt genau in deren Mitte.",
      meister: 2, merke: "Die Mittelsenkrechte der beiden Schnittpunkte geht durch P und steht senkrecht auf g.",
      start: (rnd) => {
        const [a, b] = strecke(rnd, 7, 9, 3, 5);
        const t = zz(rnd, 0.35, 0.65);
        const p: Pt = add(a, mul(sub(b, a), t));
        return { objs: [G(a, b, "g"), P(p, "P")], ziel: [[zielGerade(senkrechte(p, { a, b }))]] };
      },
    },
    {
      id: "lot", titel: "Lot fällen", frei: "senkrechte",
      auftrag: "Fälle das Lot vom Punkt P auf die Gerade g.",
      tipp: "Zeichne einen Kreis um P, der g zweimal schneidet. Was ist P für diese beiden Schnittpunkte?",
      meister: 2, merke: "P ist von beiden Schnittpunkten gleich weit entfernt, liegt also auf ihrer Mittelsenkrechten. Ab jetzt hast du das Werkzeug „Senkrechte“.",
      start: (rnd) => {
        const [a, b] = strecke(rnd, 7, 9, 2, 3.5);
        const f = add(a, mul(sub(b, a), zz(rnd, 0.3, 0.7)));
        const n = mul(normal(sub(b, a)), 1 / abst(a, b));
        const p = add(f, mul(n, zz(rnd, 3, 5)));
        return { objs: [G(a, b, "g"), P(p, "P")], ziel: [[zielGerade(senkrechte(p, { a, b }))]] };
      },
    },
    {
      id: "winkelhalbierende", titel: "Winkel halbieren", frei: "winkelhalbierende",
      auftrag: "Konstruiere die Winkelhalbierende des Winkels bei S.",
      tipp: "Ein Kreis um S schneidet beide Schenkel. Diese zwei Schnittpunkte sind gleich weit von S entfernt.",
      meister: 2, merke: "Die Mittelsenkrechte der beiden Schenkelpunkte halbiert den Winkel. Ab jetzt hast du das Werkzeug „Winkelhalbierende“.",
      start: (rnd) => {
        for (let i = 0; i < 1000; i++) {
          const s = rpt(rnd, 1.5, 4, 1.5, 3.5);
          const w1 = (zz(rnd, -10, 25) * Math.PI) / 180, w2 = w1 + (zz(rnd, 40, 110) * Math.PI) / 180;
          const a: Pt = add(s, [7 * Math.cos(w1), 7 * Math.sin(w1)]), b: Pt = add(s, [6 * Math.cos(w2), 6 * Math.sin(w2)]);
          if (!imFeld(a, -0.5) || !imFeld(b, -0.5)) continue;
          return { objs: [S(s, a), S(s, b), P(s, "S")], ziel: [[zielGerade(winkelhalbierende(a, s, b))]] };
        }
        return { objs: [], ziel: [] };
      },
    },
  ],
  // Stufe 2: mit den eigenen Werkzeugen anwenden (Parallele, Dreieck aus drei Seiten, Kreis, Tangente, 60°)
  2: [
    {
      id: "parallele", titel: "Parallele", frei: "parallele",
      auftrag: "Konstruiere die Parallele zu g durch den Punkt P.",
      tipp: "Zwei Senkrechte nacheinander ergeben eine Parallele.",
      meister: 2, merke: "Die Senkrechte zur Senkrechten ist parallel zu g. Ab jetzt hast du das Werkzeug „Parallele“.",
      start: (rnd) => {
        const [a, b] = strecke(rnd, 7, 9, 2, 3.5);
        const p = add(add(a, mul(sub(b, a), zz(rnd, 0.3, 0.7))), mul(normal(sub(b, a)), zz(rnd, 3, 5) / abst(a, b)));
        return { objs: [G(a, b, "g"), P(p, "P")], ziel: [[zielGerade(parallele(p, { a, b }))]] };
      },
    },
    {
      id: "sss", titel: "Dreieck aus drei Seiten",
      auftrag: "Die Seite c = AB ist gezeichnet. Konstruiere C so, dass BC = a und AC = b ist.",
      tipp: "Nimm die Länge von a in den Zirkel und zeichne einen Kreis um B.",
      meister: 2, merke: "C liegt auf beiden Kreisen. So konstruiert man ein Dreieck nach dem Kongruenzsatz sss.",
      start: (rnd) => {
        for (let i = 0; i < 2000; i++) {
          const c = zz(rnd, 4.5, 6), a = zz(rnd, 3, 5.5), b = zz(rnd, 3, 5.5);
          if (a + b < c + 1 || Math.abs(a - b) > c - 1) continue;
          const A: Pt = [zz(rnd, 1.5, 3), zz(rnd, 4.2, 5)], B: Pt = [A[0] + c, A[1]];
          const x = (b * b - a * a + c * c) / (2 * c), y = Math.sqrt(b * b - x * x);
          const C1: Pt = [A[0] + x, A[1] + y], C2: Pt = [A[0] + x, A[1] - y];
          if (!imFeld(C1, -0.5) || C2[1] < 2.4 || B[0] > BREITE - 1) continue;
          // die Strecken a und b liegen unten als Vorlage zum Abgreifen
          const a1: Pt = [1, 0.8], a2: Pt = [1 + a, 0.8];
          const b1: Pt = [BREITE - 1 - b, 0.8], b2: Pt = [BREITE - 1, 0.8];
          if (a2[0] > b1[0] - 0.6) continue;
          return {
            objs: [S(A, B, "c"), P(A, "A"), P(B, "B"), S(a1, a2, "a"), P(a1, ""), P(a2, ""), S(b1, b2, "b"), P(b1, ""), P(b2, "")],
            ziel: [[zielPunkt(C1), zielPunkt(C2)]],
          };
        }
        return { objs: [], ziel: [] };
      },
    },
    {
      id: "kreismitte", titel: "Mittelpunkt eines Kreises",
      auftrag: "Konstruiere den Mittelpunkt M des Kreises.",
      tipp: "Setze Punkte auf den Kreis. Wo liegen alle Punkte, die von zwei Kreispunkten gleich weit entfernt sind?",
      meister: 2, merke: "Die Mittelsenkrechten zweier Sehnen schneiden sich im Mittelpunkt.",
      start: (rnd) => {
        const m = rpt(rnd, 4.5, 7.5, 4, 6), r = zz(rnd, 2.6, 3.4);
        return { objs: [{ typ: "kreis", m, r, gegeben: true, ohneMitte: true }], ziel: [[zielPunkt(m)]] };
      },
    },
    {
      id: "tangente", titel: "Tangente in einem Kreispunkt",
      auftrag: "Konstruiere die Tangente an den Kreis um M im Punkt P.",
      tipp: "Die Tangente steht senkrecht auf dem Berührradius MP.",
      meister: 2, merke: "Die Tangente berührt den Kreis nur in P und steht senkrecht auf MP.",
      start: (rnd) => {
        const m = rpt(rnd, 4.5, 7.5, 4, 6), r = zz(rnd, 2.4, 3.2), w = (zz(rnd, 0, 360) * Math.PI) / 180;
        const p: Pt = add(m, [r * Math.cos(w), r * Math.sin(w)]);
        return { objs: [{ typ: "kreis", m, r, gegeben: true }, P(m, "M"), P(p, "P")], ziel: [[zielGerade(senkrechte(p, gerade(m, p)))]] };
      },
    },
    {
      id: "sechzig", titel: "Winkel von 60°",
      auftrag: "Konstruiere eine Gerade durch S, die mit dem Strahl SR einen Winkel von 60° bildet.",
      tipp: "Im gleichseitigen Dreieck sind alle Winkel 60°.",
      meister: 3, merke: "Das gleichseitige Dreieck über SR liefert den Winkel von 60°. Halbierst du ihn, bekommst du 30°.",
      start: (rnd) => {
        const s = rpt(rnd, 2, 4, 2, 3.5), w = (zz(rnd, -10, 20) * Math.PI) / 180, l = zz(rnd, 3.5, 5);
        const rr: Pt = add(s, [l * Math.cos(w), l * Math.sin(w)]);
        const rot = (ang: number): Pt => { const d = sub(rr, s); return add(s, [d[0] * Math.cos(ang) - d[1] * Math.sin(ang), d[0] * Math.sin(ang) + d[1] * Math.cos(ang)]); };
        return { objs: [S(s, add(s, mul(sub(rr, s), 7.5 / l))), P(s, "S"), P(rr, "R")], ziel: [[zielGerade(gerade(s, rot(Math.PI / 3))), zielGerade(gerade(s, rot(-Math.PI / 3)))]] };
      },
    },
  ],
  // Stufe 3: Dreieck und Kreis (Umkreis, Inkreis, Schwerpunkt, Höhenschnittpunkt, Thales, Tangente von außen)
  3: [
    {
      id: "umkreis", titel: "Umkreis",
      auftrag: "Konstruiere den Umkreis des Dreiecks ABC.",
      tipp: "Der Mittelpunkt ist von allen drei Ecken gleich weit entfernt.",
      meister: 3, merke: "Die Mittelsenkrechten schneiden sich im Umkreismittelpunkt. Der Kreis geht durch alle drei Ecken.",
      start: (rnd) => {
        for (let i = 0; i < 500; i++) {
          const [a, b, c] = dreieck(rnd, 35, 85, 4.5, 2.2);
          const u = umkreismitte(a, b, c);
          if (!imFeld(u, -2) || abst(u, a) > 4.6) continue;
          return { objs: [S(a, b), S(b, c), S(c, a), P(a, "A"), P(b, "B"), P(c, "C")], ziel: [[zielKreis(u, abst(u, a))]] };
        }
        return { objs: [], ziel: [] };
      },
    },
    {
      id: "inkreis", titel: "Inkreis",
      auftrag: "Konstruiere den Inkreis des Dreiecks ABC.",
      tipp: "Der Mittelpunkt ist von allen drei Seiten gleich weit entfernt. Den Radius findest du mit einem Lot auf eine Seite.",
      meister: 4, merke: "Die Winkelhalbierenden schneiden sich im Inkreismittelpunkt. Das Lot auf eine Seite liefert den Berührpunkt.",
      start: (rnd) => {
        const [a, b, c] = dreieck(rnd, 35, 110, 5.5, 1.2);
        const i = inkreismitte(a, b, c);
        return { objs: [S(a, b), S(b, c), S(c, a), P(a, "A"), P(b, "B"), P(c, "C")], ziel: [[zielKreis(i, abstGerade(i, { a, b }))]] };
      },
    },
    {
      id: "schwerpunkt", titel: "Schwerpunkt",
      auftrag: "Konstruiere den Schwerpunkt S des Dreiecks ABC.",
      tipp: "Eine Seitenhalbierende verbindet eine Ecke mit der Mitte der gegenüberliegenden Seite.",
      meister: 4, merke: "Die Seitenhalbierenden schneiden sich im Schwerpunkt.",
      start: (rnd) => {
        const [a, b, c] = dreieck(rnd, 35, 110, 5, 1.2);
        return { objs: [S(a, b), S(b, c), S(c, a), P(a, "A"), P(b, "B"), P(c, "C")], ziel: [[zielPunkt([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3])]] };
      },
    },
    {
      id: "hoehenschnitt", titel: "Höhenschnittpunkt",
      auftrag: "Konstruiere den Schnittpunkt H der Höhen des Dreiecks ABC.",
      tipp: "Eine Höhe geht durch eine Ecke und steht senkrecht auf der gegenüberliegenden Seite.",
      meister: 2, merke: "Die Höhen schneiden sich in einem Punkt. Bei einem stumpfen Winkel liegt er außerhalb des Dreiecks.",
      start: (rnd) => {
        for (let i = 0; i < 500; i++) {
          const [a, b, c] = dreieck(rnd, 35, 85, 5, 1.5);
          const h = schnitt(senkrechte(a, { a: b, b: c }), senkrechte(b, { a, b: c }))[0];
          if (!imFeld(h, -0.8)) continue;
          return { objs: [S(a, b), S(b, c), S(c, a), P(a, "A"), P(b, "B"), P(c, "C")], ziel: [[zielPunkt(h)]] };
        }
        return { objs: [], ziel: [] };
      },
    },
    {
      id: "thales", titel: "Rechtwinkliges Dreieck mit dem Thaleskreis",
      auftrag: "Die Hypotenuse AB ist gezeichnet. Konstruiere C mit rechtem Winkel bei C und AC = b.",
      tipp: "Alle Punkte mit rechtem Winkel über AB liegen auf dem Thaleskreis. Sein Mittelpunkt ist die Mitte von AB.",
      meister: 3, merke: "C liegt auf dem Thaleskreis und auf dem Kreis um A mit Radius b.",
      start: (rnd) => {
        for (let i = 0; i < 2000; i++) {
          const c = zz(rnd, 5.5, 7), b = zz(rnd, 2.5, c - 1.2);
          const A: Pt = [zz(rnd, 1.5, 3), zz(rnd, 4.3, 5.2)], B: Pt = [A[0] + c, A[1]];
          const x = (b * b) / c, y = Math.sqrt(b * b - x * x);
          const C1: Pt = [A[0] + x, A[1] + y], C2: Pt = [A[0] + x, A[1] - y];
          if (!imFeld(C1, -0.5) || C2[1] < 2.2 || B[0] > BREITE - 1) continue;
          const b1: Pt = [BREITE - 1 - b, 0.8], b2: Pt = [BREITE - 1, 0.8];
          return { objs: [S(A, B, "c"), P(A, "A"), P(B, "B"), S(b1, b2, "b"), P(b1, ""), P(b2, "")], ziel: [[zielPunkt(C1), zielPunkt(C2)]] };
        }
        return { objs: [], ziel: [] };
      },
    },
    {
      id: "tangente-aussen", titel: "Tangente von einem äußeren Punkt",
      auftrag: "Konstruiere eine Tangente vom Punkt P an den Kreis um M.",
      tipp: "Der Berührpunkt T bildet mit M und P einen rechten Winkel bei T. Denk an den Thaleskreis über MP.",
      meister: 3, merke: "Der Thaleskreis über MP schneidet den Kreis in den Berührpunkten. Es gibt zwei Tangenten.",
      start: (rnd) => {
        for (let i = 0; i < 1000; i++) {
          const m = rpt(rnd, 3, 5, 4, 6), r = zz(rnd, 1.8, 2.4);
          const w = (zz(rnd, -25, 25) * Math.PI) / 180, d = zz(rnd, 4.5, 6);
          const p: Pt = add(m, [d * Math.cos(w), d * Math.sin(w)]);
          if (!imFeld(p, -1)) continue;
          const t = schnitt(kreis(m, r), kreis(mitte(m, p), d / 2));
          if (t.length < 2) continue;
          return { objs: [{ typ: "kreis", m, r, gegeben: true }, P(m, "M"), P(p, "P")], ziel: [t.map((tp) => zielGerade(gerade(p, tp)))] };
        }
        return { objs: [], ziel: [] };
      },
    },
  ],
};

/** eigene Werkzeuge, die zu Beginn einer Stufe schon da sind (aus den Stufen davor) */
export function werkzeugeZuBeginn(stufe: GegnerStufe): Werkzeug[] {
  const frueher = ([1, 2, 3] as GegnerStufe[]).filter((s) => s < stufe).flatMap((s) => AUFGABEN[s].flatMap((a) => (a.frei ? [a.frei] : [])));
  return [...GRUND, ...frueher];
}

export const KONSTRUKTION_SPEZ: Record<GegnerStufe, { fehler: number; puffer: number }> = {
  1: { fehler: 3, puffer: 4 },
  2: { fehler: 3, puffer: 4 },
  3: { fehler: 3, puffer: 4 },
};

/** zu viele Schritte? (mehr als bestmöglich + Puffer) */
export const zuViele = (a: Aufgabe, schritte: number, stufe: GegnerStufe) => schritte > a.meister + KONSTRUKTION_SPEZ[stufe].puffer;
