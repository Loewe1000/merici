// „Piratenkarte“ (Kl. 8, Kap. 5 Lineare Gleichungssysteme): Zwei Hinweise sind Gleichungen mit x und y, der Schatz liegt auf
// beiden Linien. Das Kind steckt selbst berechnete Punkte als Pflöcke ins Gitter
// (dann spannt sich das Seil) oder wettet und rechnet den Schatzpunkt direkt. In Stufe 3 gibt es auch Karten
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

/** Auf der Karte müssen zwei Pflöcke mit verschiedenem x Platz haben, auch ohne den Schatzpunkt */
export function genugPlatz(g: Gerade, ohne: readonly [number, number] | null): boolean {
  const xs: number[] = [];
  for (let x = 0; x <= KARTE; x++) for (let y = 0; y <= KARTE; y++) if (liegtAuf(g, x, y) && !(ohne && x === ohne[0] && y === ohne[1])) xs.push(x);
  return xs.length >= 2 && Math.max(...xs) - Math.min(...xs) >= 2;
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
    if (parallel(g1, g2) || !genugPlatz(g1, [px, py]) || !genugPlatz(g2, [px, py])) continue;
    return { fall: "eindeutig", hinweise: [hinweis(f1), hinweis(f2)], schatz: [px, py] };
  }
  throw new Error("Keine passende Piratenkarte gefunden");
}

/** Steigungen der Stufe 3: je zur Hälfte ganz und Bruch */
function steigung3(rnd: () => number): Q {
  if (rnd() < 0.5) return q(waehle(rnd, [-3, -2, -1, 1, 2, 3]));
  const [n, d] = waehle(rnd, [[1, 2], [3, 2], [5, 2], [1, 3], [2, 3]] as const);
  return q(waehle(rnd, [-1, 1]) * n, d);
}

/** y = m x + t (t ganz) als a·x + b·y = c. |b| ist immer 2 oder 3, das Vorzeichen zufällig. */
function alsAllgemein(m: Q, t: number, rnd: () => number): Form {
  const k = waehle(rnd, [-1, 1]) * (m[1] === 1 ? waehle(rnd, [2, 3]) : 1);
  return { art: "allgemein", a: -m[0] * k, b: m[1] * k, c: m[1] * t * k };
}

/** Stufe 3: Alle drei Fälle entstehen auf demselben Weg (Hinweis 1: y = m x + t, Hinweis 2: a x + b y = c). Nur so lässt
 *  sich die Zahl der Schatzplätze nicht am Aussehen ablesen (Bruch oder ganz, Vorzeichen), sondern nur durch Umstellen. */
function stufe3(fall: Fall, rnd: () => number): PiratenRunde {
  for (let versuch = 0; versuch < 20000; versuch++) {
    const m = steigung3(rnd);
    const px = m[1] * ganz(rnd, 1, Math.floor(9 / m[1]));
    const py = ganz(rnd, 1, 9);
    const t = py - (m[0] * px) / m[1];
    let m2 = m, t2 = t;
    if (fall === "eindeutig") {
      m2 = steigung3(rnd);
      if ((m2[0] === m[0] && m2[1] === m[1]) || px % m2[1] !== 0) continue;
      t2 = py - (m2[0] * px) / m2[1];
    } else if (fall === "keine") t2 = t + waehle(rnd, [-3, -2, 2, 3]);
    if (Math.abs(t) > 12 || Math.abs(t2) > 12) continue;
    const f1: Form = { art: "steigung", m, t: q(t) };
    const f2 = alsAllgemein(m2, t2, rnd);
    const schatz: [number, number] | null = fall === "eindeutig" ? [px, py] : null;
    if (!genugPlatz(geradeAus(f1), schatz) || !genugPlatz(geradeAus(f2), schatz)) continue;
    return { fall, hinweise: [hinweis(f1), hinweis(f2)], schatz };
  }
  throw new Error("Keine passende Piratenkarte gefunden");
}

export function erzeugePiratenRunde(stufe: GegnerStufe, rnd: () => number, fall: Fall = "eindeutig"): PiratenRunde {
  return stufe === 3 ? stufe3(fall, rnd) : eindeutig(stufe, rnd);
}

/** Die Fälle der vier Runden einer Stufe */
export function faelle(stufe: GegnerStufe, rnd: () => number): Fall[] {
  if (stufe < 3) return ["eindeutig", "eindeutig", "eindeutig", "eindeutig"];
  const a: Fall[] = ["eindeutig", "eindeutig", "keine", "unendlich"];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Nebelkarten: keine Wertetabelle und keine Linien, der Schnittpunkt wird gerechnet (Gleichsetzen oder Einsetzen).
 *  Es ist jede zweite Karte mit genau einem Schatz. */
export function nebelKarten(f: readonly Fall[]): boolean[] {
  let n = 0;
  return f.map((fall) => fall === "eindeutig" && ++n % 2 === 0);
}

/** Münzen: Karte mit Seilen, gewonnene Wette (ohne Seile), Nebelkarte, Karte ohne genau einen Platz; verlorene Wette kostet */
export const MUENZEN = { karte: 10, wette: 30, nebel: 20, sonder: 20, strafe: 10 };

const zahlText = (n: number) => (n < 0 ? "−" : "") + String(Math.round(Math.abs(n) * 100) / 100).replace(".", ",");

/** Setzt den Punkt in einen Hinweis ein und schreibt die Rechnung hin (für die Erklärung nach einer Fehlgrabung) */
export function einsetzProbe(f: Form, x: number, y: number): { rechnung: string; stimmt: boolean } {
  const g = geradeAus(f);
  const stimmt = liegtAuf(g, x, y);
  const k = (n: number) => (n < 0 ? `(${zahlText(n)})` : zahlText(n));
  if (f.art === "steigung") {
    const rechts = (f.m[0] / f.m[1]) * x + f.t[0] / f.t[1];
    return { stimmt, rechnung: `Rechts kommt ${zahlText(rechts)} heraus, y ist ${zahlText(y)}.` };
  }
  const links = f.a * x + f.b * y;
  return { stimmt, rechnung: `${zahlText(f.a)} · ${k(x)} ${f.b < 0 ? "−" : "+"} ${zahlText(Math.abs(f.b))} · ${k(y)} = ${zahlText(links)}, verlangt ist ${zahlText(f.c)}.` };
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
