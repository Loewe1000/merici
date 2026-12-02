// „Piratenkarte“ (Kl. 8, Kap. 5 Lineare Gleichungssysteme): Zwei Hinweise sind Gleichungen mit x und y, der Schatz liegt auf
// beiden Linien. Das Kind lässt die Linien zeichnen oder rechnet und gräbt den Schatz aus. In Stufe 3 gibt es auch Karten
// ohne Schatz (parallele Linien) oder mit unendlich vielen Stellen (dieselbe Linie zweimal).
// Rein rechnerisch, Oberfläche: ui/Piratenkarte.tsx. Test: piraten.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Q = [number, number]; // Bruch n/d, d > 0, gekürzt
export const KARTE = 10; // Koordinaten 0 bis 10

const ggt = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ggt(b, a % b));
export const q = (n: number, d = 1): Q => {
  const g = ggt(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
};
const mal = (a: Q, b: Q): Q => q(a[0] * b[0], a[1] * b[1]);
const plus = (a: Q, b: Q): Q => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const minus = (a: Q, b: Q): Q => plus(a, [-b[0], b[1]]);

/** Gerade a·x + b·y = c mit ganzen Zahlen (Grundform) */
export interface Gerade { a: number; b: number; c: number }
/** So steht der Hinweis im Text: Steigungsform y = m·x + t oder Allgemeinform a·x + b·y = c */
export type Form = { art: "steigung"; m: Q; t: Q } | { art: "allgemein"; a: number; b: number; c: number };

export interface Hinweis { form: Form; gerade: Gerade; text: string }
export type Fall = "eindeutig" | "keine" | "unendlich";

export interface PiratenRunde {
  fall: Fall;
  hinweise: [Hinweis, Hinweis];
  /** nur bei Fall „eindeutig“ */
  schatz: [number, number] | null;
}

export const PIRATEN_SPEZ: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 3 },
  2: { runden: 4, fehler: 3 },
  3: { runden: 4, fehler: 4 },
};

/** Zahl im LaTeX-Text: Bruch als \frac */
const latexQ = (a: Q): string => (a[1] === 1 ? String(Math.abs(a[0])) : `\\frac{${Math.abs(a[0])}}{${a[1]}}`);

export function steigungsText(m: Q, t: Q): string {
  const mTeil = m[0] === 0 ? "" : (m[0] === m[1] ? "x" : m[0] === -m[1] ? "-x" : (m[0] < 0 ? "-" : "") + latexQ(m) + "x");
  const tTeil = t[0] === 0 ? "" : (mTeil ? (t[0] < 0 ? " - " : " + ") : (t[0] < 0 ? "-" : "")) + latexQ(t);
  return `y = ${mTeil}${tTeil}`;
}

export function allgemeinText(a: number, b: number, c: number): string {
  const teil = (k: number, v: string, erst: boolean) => {
    if (k === 0) return "";
    const betrag = Math.abs(k) === 1 ? v : `${Math.abs(k)}${v}`;
    return erst ? (k < 0 ? "-" : "") + betrag : (k < 0 ? " - " : " + ") + betrag;
  };
  const links = teil(a, "x", true) + teil(b, "y", a === 0);
  return `${links} = ${c}`;
}

export function geradeAus(f: Form): Gerade {
  if (f.art === "allgemein") return { a: f.a, b: f.b, c: f.c };
  // y = (n/d)x + (p/r): mit dem Hauptnenner multiplizieren
  const nenner = (f.m[1] * f.t[1]) / ggt(f.m[1], f.t[1]);
  return { a: -(f.m[0] * (nenner / f.m[1])), b: nenner, c: f.t[0] * (nenner / f.t[1]) };
}

const formText = (f: Form) => (f.art === "steigung" ? steigungsText(f.m, f.t) : allgemeinText(f.a, f.b, f.c));
const hinweis = (f: Form): Hinweis => ({ form: f, gerade: geradeAus(f), text: `$${formText(f)}$` });

/** Liegt der Punkt (x|y) auf der Geraden? */
export const liegtAuf = (g: Gerade, x: number, y: number) => Math.abs(g.a * x + g.b * y - g.c) < 1e-9;

/** Gitterpunkte der Geraden auf der Karte (Karte 0 bis KARTE) */
function sichtbar(g: Gerade): number {
  let k = 0;
  for (let x = 0; x <= KARTE; x++) for (let y = 0; y <= KARTE; y++) if (liegtAuf(g, x, y)) k++;
  return k;
}

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const parallel = (g1: Gerade, g2: Gerade) => g1.a * g2.b - g2.a * g1.b === 0;

function eindeutig(stufe: GegnerStufe, rnd: () => number): PiratenRunde {
  for (let versuch = 0; versuch < 10000; versuch++) {
    let px = ganz(rnd, 1, 9);
    const py = ganz(rnd, 1, 9);
    let f1: Form, f2: Form;
    if (stufe === 1) {
      const m = waehle(rnd, [-3, -2, -1, 1, 2, 3]);
      f1 = { art: "steigung", m: q(m), t: q(py - m * px) };
      const m2 = waehle(rnd, [-3, -2, -1, 1, 2, 3]);
      f2 = { art: "steigung", m: q(m2), t: q(py - m2 * px) };
    } else {
      const nenner = waehle(rnd, [2, 2, 3]);
      const zaehler = waehle(rnd, [-3, -1, 1, 1, 2, 3, 5]);
      if (zaehler % nenner === 0) continue;
      // der y-Achsenabschnitt soll ganzzahlig sein: x ist ein Vielfaches des Nenners
      px = nenner * ganz(rnd, 1, Math.floor(9 / nenner));
      const m = q(zaehler, nenner);
      f1 = { art: "steigung", m, t: minus(q(py), mal(m, q(px))) };
      const b = waehle(rnd, [2, 3]);
      const a = waehle(rnd, [-1, 1, 2, 3]);
      f2 = { art: "allgemein", a, b, c: a * px + b * py };
    }
    const g1 = geradeAus(f1), g2 = geradeAus(f2);
    if (parallel(g1, g2) || sichtbar(g1) < 2 || sichtbar(g2) < 2) continue;
    return { fall: "eindeutig", hinweise: [hinweis(f1), hinweis(f2)], schatz: [px, py] };
  }
  throw new Error("Keine passende Piratenkarte gefunden");
}

/** Paar paralleler bzw. gleicher Linien: y = m x + t und die Allgemeinform derselben (oder einer verschobenen) Geraden */
function sonderfall(fall: "keine" | "unendlich", rnd: () => number): PiratenRunde {
  for (let versuch = 0; versuch < 10000; versuch++) {
    const m = waehle(rnd, [-2, -1, 1, 2, 3]);
    const t = ganz(rnd, 1, 8);
    const f1: Form = { art: "steigung", m: q(m), t: q(t) };
    const k = waehle(rnd, [2, 3]);
    const verschiebung = fall === "keine" ? waehle(rnd, [-3, -2, 2, 3]) : 0;
    // k·(m·x − y) = −k·t, bei „keine“ mit verschobenem t
    const f2: Form = { art: "allgemein", a: k * m, b: -k, c: -k * (t + verschiebung) };
    if (sichtbar(geradeAus(f1)) < 3 || sichtbar(geradeAus(f2)) < 3) continue;
    return { fall, hinweise: [hinweis(f1), hinweis(f2)], schatz: null };
  }
  throw new Error("Keine passende Piratenkarte gefunden");
}

export function erzeugePiratenRunde(stufe: GegnerStufe, rnd: () => number, fall: Fall = "eindeutig"): PiratenRunde {
  return fall === "eindeutig" ? eindeutig(stufe, rnd) : sonderfall(fall, rnd);
}

/** Die Fälle der vier Runden einer Stufe */
export function faelle(stufe: GegnerStufe, rnd: () => number): Fall[] {
  if (stufe < 3) return ["eindeutig", "eindeutig", "eindeutig", "eindeutig"];
  const a: Fall[] = ["eindeutig", "eindeutig", "keine", "unendlich"];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Löst das System (Kontrolle für Tests) */
export function loese(g1: Gerade, g2: Gerade): Fall | [number, number] {
  const det = g1.a * g2.b - g2.a * g1.b;
  if (det === 0) {
    const gleich = g1.a * g2.c - g2.a * g1.c === 0 && g1.b * g2.c - g2.b * g1.c === 0;
    return gleich ? "unendlich" : "keine";
  }
  return [(g1.c * g2.b - g2.c * g1.b) / det, (g1.a * g2.c - g2.a * g1.c) / det];
}

/** Zwei Gitterpunkte der Geraden auf der Karte, mindestens 3 Einheiten in x auseinander, für die Wertetabelle des Kindes */
export function stuetzpunkte(g: Gerade, rnd: () => number): [number, number][] {
  const pts: [number, number][] = [];
  for (let x = 0; x <= KARTE; x++) for (let y = 0; y <= KARTE; y++) if (liegtAuf(g, x, y)) pts.push([x, y]);
  const weit = [] as [[number, number], [number, number]][];
  for (const a of pts) for (const b of pts) if (b[0] - a[0] >= 3) weit.push([a, b]);
  const paar = weit.length ? weit[Math.floor(rnd() * weit.length)] : [pts[0], pts[pts.length - 1]];
  return [paar[0], paar[1]];
}
