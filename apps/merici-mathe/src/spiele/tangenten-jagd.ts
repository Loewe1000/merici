// Tangenten-Jagd (Kl. 11 · Kap. 4): Auf einem Graphen liegen drei Zielpunkte. Das Kind legt je Punkt eine Tangente an, indem es
// die Steigung einstellt. Der Lichtpfeil trifft, wenn die Steigung auf die Toleranz genau passt.
//   Stufe 1: Graph und Punkte, mit Live-Vorschau der Geraden (Steigung aus dem Bild ablesen)
//   Stufe 2: nur der Funktionsterm, ohne Graph (Ableitung berechnen)
//   Stufe 3: nur eine Wertetabelle (Steigung aus dem Differenzenquotienten schätzen)
// Reine Logik ohne React (Oberfläche: ui/TangentenJagd.tsx).

export type Stufe = 1 | 2 | 3;
export type Modus = "graph" | "term" | "tabelle";

/** Koeffizienten aufsteigend: a[k] ist der Koeffizient von x^k (Grad höchstens 3) */
export type Koeff = [number, number, number, number];

export interface Ziel { x: number; y: number; steigung: number }

export interface TRunde {
  stufe: Stufe;
  modus: Modus;
  koeff: Koeff;
  ziele: Ziel[];
  /** Beschriftung der Ziele: A, B, C */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** erlaubte Abweichung der Steigung */
  tol: number;
  /** Abstand h der Tabelle (Stufe 3) */
  h: number;
}

export const TOLERANZ: Record<Stufe, number> = { 1: 0.3, 2: 0.05, 3: 0.3 };
export const RUNDEN: Record<Stufe, number> = { 1: 2, 2: 2, 3: 2 };
export const FEHLER: Record<Stufe, number> = { 1: 4, 2: 4, 3: 4 };
export const SCHRITT = 0.5;
export const STEIGUNG_MAX = 8;

const rund = (v: number) => Math.round(v * 1e9) / 1e9;
export const f = (k: Koeff, x: number) => rund(k[0] + x * (k[1] + x * (k[2] + x * k[3])));
export const f1 = (k: Koeff, x: number) => rund(k[1] + x * (2 * k[2] + x * 3 * k[3]));
export const f2 = (k: Koeff, x: number) => rund(2 * k[2] + 6 * k[3] * x);

/** Funktionsterm als TeX, z. B. x^3 − 3x */
export function termTex(k: Koeff): string {
  let s = "";
  for (let e = 3; e >= 0; e--) {
    const a = k[e];
    if (a === 0) continue;
    const betrag = Math.abs(a);
    const zahl = (betrag === 1 && e > 0 ? "" : String(betrag).replace(".", "{,}"));
    const x = e === 0 ? "" : e === 1 ? "x" : `x^{${e}}`;
    s += s === "" ? (a < 0 ? "−" : "") + zahl + x : ` ${a < 0 ? "−" : "+"} ${zahl}${x}`;
  }
  return s === "" ? "0" : s;
}

/** Wertetabelle der Stufe 3: x0 − h, x0, x0 + h */
export function tabellenX(z: Ziel, h: number): number[] { return [rund(z.x - h), z.x, rund(z.x + h)]; }

/** Punkte für einen Treffer: je genauer, desto mehr (50 bis 100), jeder Fehlschuss davor kostet 20 (mindestens 10) */
export function trefferPunkte(diff: number, tol: number, fehlschuesse: number): number {
  const genau = Math.round((100 - 50 * Math.min(1, Math.abs(diff) / tol)) / 5) * 5;
  return Math.max(10, genau - 20 * fehlschuesse);
}

export interface Urteil { ok: boolean; diff: number; text: string }

export function urteil(r: TRunde, i: number, m: number, versuch = 0): Urteil {
  const z = r.ziele[i];
  const diff = rund(m - z.steigung);
  if (Math.abs(diff) <= r.tol + 1e-9) return { ok: true, diff, text: "" };
  const was = diff > 0 ? "zu groß" : "zu klein";
  // Die Richtung nennt nur der erste Fehlversuch je Ziel, sonst ließe sich die Steigung durch Halbieren finden.
  const kopf = versuch === 0 ? `Die Steigung ${zahlTex2(m)} ist ${was}.` : `Die Steigung ${zahlTex2(m)} passt noch nicht.`;
  const anstoss = r.modus === "graph"
    ? "Die Gerade soll den Graphen im Punkt nur berühren und dort dieselbe Richtung haben."
    : r.modus === "term"
      ? `Leite f ab und setze $x = ${zahlTex(z.x)}$ ein.`
      : versuch === 0
        ? `Wie groß ist die Änderung von f zwischen $x = ${zahlTex(z.x)}$ und $x = ${zahlTex(z.x + r.h)}$?`
        : `Rechne $\\dfrac{f(${zahlTex(z.x + r.h)}) - f(${zahlTex(z.x)})}{${zahlTex(r.h)}}$ mit den Werten der Tabelle.`;
  return { ok: false, diff, text: `${kopf} ${anstoss}` };
}

function zahlTex(v: number): string { return String(rund(v)).replace("-", "−").replace(".", "{,}"); }
function zahlTex2(v: number): string { return String(rund(v)).replace("-", "−").replace(".", ","); }

// ---------- Erzeugen ----------

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const wahl = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function wertebereich(k: Koeff, x0: number, x1: number): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= 200; i++) { const y = f(k, x0 + ((x1 - x0) * i) / 200); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return [lo, hi];
}

/** drei Zielstellen: verschiedene x, deutlich verschiedene Steigungen, Randbedingungen der Stufe */
function zieleWaehlen(rnd: () => number, k: Koeff, kandidaten: number[], gueltig: (x: number) => boolean): Ziel[] | null {
  const ok = kandidaten.filter(gueltig);
  if (ok.length < 3) return null;
  for (let v = 0; v < 40; v++) {
    const xs = mischen(rnd, ok).slice(0, 3).sort((a, b) => a - b);
    const m = xs.map((x) => f1(k, x));
    if (Math.abs(m[0] - m[1]) < 0.75 || Math.abs(m[1] - m[2]) < 0.75 || Math.abs(m[0] - m[2]) < 0.75) continue;
    if (xs[2] - xs[0] < 3) continue;
    return xs.map((x) => ({ x, y: f(k, x), steigung: f1(k, x) }));
  }
  return null;
}

/** Fenster der Auflösung (Stufe 2 und 3): eng um die Ziele, sonst ist die Kurve so gestaucht, dass man kein Berühren sieht */
function fenster(k: Koeff, ziele: Ziel[]): { x0: number; x1: number; y0: number; y1: number } {
  const x0 = ziele[0].x - 1, x1 = ziele[ziele.length - 1].x + 1;
  const [lo, hi] = wertebereich(k, x0, x1);
  return { x0, x1, y0: Math.floor(lo - 1), y1: Math.ceil(hi + 1) };
}

export function bauen(stufe: Stufe, rnd: () => number): TRunde {
  for (let versuch = 0; versuch < 5000; versuch++) {
    if (stufe === 1) {
      const k: Koeff = [wahl(rnd, [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]), wahl(rnd, [-1, -0.5, 0, 0.5, 1]), wahl(rnd, [-0.25, -0.125, 0, 0.125, 0.25]), wahl(rnd, [-0.0625, 0, 0.0625])];
      if (k[2] === 0 && k[3] === 0) continue;
      const [lo, hi] = wertebereich(k, -4, 4);
      if (lo < -3.8 || hi > 3.8 || hi - lo < 2.5) continue;
      const ziele = zieleWaehlen(rnd, k, [-3, -2, -1, 0, 1, 2, 3], (x) => Math.abs(f(k, x)) <= 3.4 && Math.abs(f1(k, x)) <= 3.2);
      if (!ziele) continue;
      return { stufe, modus: "graph", koeff: k, ziele, x0: -4, x1: 4, y0: -4, y1: 4, tol: TOLERANZ[1], h: 0.1 };
    }
    // Stufen 2 und 3: ganzzahlige Koeffizienten
    const kubisch = rnd() < 0.5;
    const k: Koeff = kubisch
      ? [ganz(rnd, -3, 3), ganz(rnd, -4, 4), wahl(rnd, [-1, 0, 1]), wahl(rnd, [-1, 1])]
      : [ganz(rnd, -3, 3), ganz(rnd, -4, 4), wahl(rnd, [-2, -1, 1, 2]), 0];
    if (stufe === 2) {
      const ziele = zieleWaehlen(rnd, k, [-2, -1, 0, 1, 2, 3], (x) => Math.abs(f1(k, x)) <= 7);
      if (!ziele) continue;
      return { stufe, modus: "term", koeff: k, ziele, ...fenster(k, ziele), tol: TOLERANZ[2], h: 0.1 };
    }
    // Stufe 3: Tabelle, der Fehler des einseitigen Differenzenquotienten bleibt klein
    const ziele = zieleWaehlen(rnd, k, [-2, -1, 0, 1, 2], (x) => Math.abs(f2(k, x)) <= 4 && Math.abs(f1(k, x)) <= 7);
    if (!ziele) continue;
    const r: TRunde = { stufe, modus: "tabelle", koeff: k, ziele, ...fenster(k, ziele), tol: TOLERANZ[3], h: 0.1 };
    if (rundeFehler(r) === null) return r;
  }
  throw new Error("Tangenten-Jagd: keine Runde gefunden");
}

export function baueRunden(stufe: Stufe, anzahl: number, rnd: () => number): TRunde[] {
  const alle: TRunde[] = [];
  let versuche = 0;
  while (alle.length < anzahl && versuche++ < 100) {
    const r = bauen(stufe, rnd);
    if (alle.some((x) => x.koeff.join() === r.koeff.join())) continue;
    alle.push(r);
  }
  return alle;
}

/** Selbstprüfung (für Tests): null = in Ordnung */
export function rundeFehler(r: TRunde): string | null {
  if (r.ziele.length !== 3) return "nicht drei Ziele";
  if (new Set(r.ziele.map((z) => z.x)).size !== 3) return "Ziele doppelt";
  const grenze = STEIGUNG_MAX - 0.5;
  for (let i = 0; i < r.ziele.length; i++) {
    const z = r.ziele[i];
    if (Math.abs(z.steigung) > grenze) return "Steigung außerhalb der Regler";
    // Es gibt immer einen Reglerwert (Schritt 0,5) im Treffbereich
    let treffer = 0;
    for (let m = -STEIGUNG_MAX; m <= STEIGUNG_MAX + 1e-9; m += SCHRITT) if (urteil(r, i, m).ok) treffer++;
    if (treffer < 1) return "kein Reglerwert trifft";
    if (r.stufe === 2 && !Number.isInteger(z.steigung)) return "Stufe 2: Steigung nicht ganzzahlig";
    if (r.modus === "tabelle") {
      // Die beiden Wege (einseitig und symmetrisch) liegen im Treffbereich
      const einseitig = (f(r.koeff, z.x + r.h) - f(r.koeff, z.x)) / r.h;
      const symmetrisch = (f(r.koeff, z.x + r.h) - f(r.koeff, z.x - r.h)) / (2 * r.h);
      if (Math.abs(einseitig - z.steigung) > r.tol - 0.05) return "einseitiger Differenzenquotient zu ungenau";
      if (Math.abs(symmetrisch - z.steigung) > r.tol - 0.05) return "symmetrischer Differenzenquotient zu ungenau";
    }
  }
  const steigungen = r.ziele.map((z) => z.steigung);
  if (new Set(steigungen.map((s) => Math.round(s))).size < 2) return "Steigungen zu ähnlich";
  return null;
}
