// Gauß-Werkstatt (Q Kapitel 1): ein 3×3-System als Zahlenschema, das Kind wählt Zeilenoperationen und bringt es in Stufenform.
// Reine Logik ohne React (Oberfläche: ui/Gauss.tsx), damit sie sich testen lässt.
//
// Zug = „Zeile i wird ersetzt durch a · Zeile i + b · Zeile j“ (a ≠ 0, ganze Zahlen) oder zwei Zeilen tauschen.
// So bleiben alle Einträge ganze Zahlen. Das Zugziel ist die Zahl der Züge des einfachen Gauß-Wegs plus etwas Luft.

const ganzZufall = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export type GStufe = 1 | 2 | 3;
export type Zeile = number[];
export type Matrix = Zeile[];
export type Art = "eindeutig" | "keine" | "unendlich";
export type Rnd = () => number;

export interface GaussRunde {
  stufe: GStufe;
  start: Matrix;
  art: Art;
  /** nur bei „eindeutig“ */
  loesung: [number, number, number] | null;
  /** Züge des einfachen Gauß-Wegs */
  par: number;
  /** erlaubte Züge */
  budget: number;
}

export const GAUSS_STUFEN: Record<GStufe, { runden: number; fehler: number; luft: number }> = {
  1: { runden: 4, fehler: 2, luft: 3 },
  2: { runden: 4, fehler: 2, luft: 2 },
  3: { runden: 4, fehler: 2, luft: 1 },
};

export const MAX_FAKTOR = 9;

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const kopie = (m: Matrix): Matrix => m.map((z) => [...z]);

/** Zeile i := a · Zeile i + b · Zeile j */
export function wende(m: Matrix, i: number, a: number, j: number, b: number): Matrix {
  const n = kopie(m);
  n[i] = m[i].map((x, k) => a * x + b * m[j][k]);
  return n;
}

export function tausche(m: Matrix, i: number, j: number): Matrix {
  const n = kopie(m);
  [n[i], n[j]] = [n[j], n[i]];
  return n;
}

/** Spalte des ersten Eintrags ≠ 0 im Koeffiziententeil (3, wenn keiner) */
export function fuehrend(z: Zeile): number {
  for (let k = 0; k < 3; k++) if (z[k] !== 0) return k;
  return 3;
}

/** Stufenform: der erste Eintrag jeder Zeile steht weiter rechts als in der Zeile darüber; Nullzeilen stehen unten */
export function istStufenform(m: Matrix): boolean {
  for (let i = 1; i < m.length; i++) {
    const a = fuehrend(m[i - 1]), b = fuehrend(m[i]);
    if (!(a < b || (a === 3 && b === 3))) return false;
  }
  return true;
}

/** Rang des Koeffiziententeils und des erweiterten Schemas (ganzzahlig eliminiert) */
function raenge(m: Matrix): { rk: number; rkErw: number } {
  const a = kopie(m);
  let r = 0;
  for (let c = 0; c < 3 && r < a.length; c++) {
    const p = a.findIndex((z, i) => i >= r && z[c] !== 0);
    if (p < 0) continue;
    [a[r], a[p]] = [a[p], a[r]];
    for (let i = r + 1; i < a.length; i++) {
      if (a[i][c] === 0) continue;
      const x = a[r][c], y = a[i][c];
      a[i] = a[i].map((v, k) => x * v - y * a[r][k]);
    }
    r++;
  }
  const rk = a.filter((z) => fuehrend(z) < 3).length;
  const rkErw = a.filter((z) => z.some((v) => v !== 0)).length;
  return { rk, rkErw };
}

export function artVon(m: Matrix): Art {
  const { rk, rkErw } = raenge(m);
  if (rk < rkErw) return "keine";
  return rk === 3 ? "eindeutig" : "unendlich";
}

/** Einfacher Gauß-Weg: Zahl der Züge und größter nötiger Faktor (nach Kürzen) */
export function gaussWeg(m0: Matrix): { zuege: number; maxFaktor: number; ende: Matrix } {
  let m = kopie(m0);
  let zuege = 0, maxF = 0;
  let r = 0;
  for (let c = 0; c < 3 && r < 3; c++) {
    const p = m.findIndex((z, i) => i >= r && z[c] !== 0);
    if (p < 0) continue;
    if (p !== r) { m = tausche(m, r, p); zuege++; }
    for (let i = r + 1; i < 3; i++) {
      if (m[i][c] === 0) continue;
      const g = gcd(m[r][c], m[i][c]);
      const a = m[r][c] / g, b = -m[i][c] / g;
      maxF = Math.max(maxF, Math.abs(a), Math.abs(b));
      m = wende(m, i, a, r, b);
      zuege++;
    }
    r++;
  }
  return { zuege, maxFaktor: maxF, ende: m };
}

const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const ohneNull = (rnd: Rnd, von: number, bis: number): number => {
  let x = 0;
  while (x === 0) x = ganzZufall(rnd, von, bis);
  return x;
};

/** Eine Runde. `art` legt fest, welche Lösbarkeit das System hat (Stufe 1 immer „eindeutig“). */
export function gaussRunde(stufe: GStufe, rnd: Rnd, art: Art = "eindeutig"): GaussRunde {
  if (stufe === 1) art = "eindeutig";
  const cfg = GAUSS_STUFEN[stufe];
  for (let versuch = 0; versuch < 500; versuch++) {
    const lead = stufe === 1 ? [1] : stufe === 2 ? [1, -1, 2] : [2, -2, 3, -3];
    const sol: [number, number, number] = [ganzZufall(rnd, -3, 5), ganzZufall(rnd, -3, 5), ganzZufall(rnd, -3, 5)];
    const u1 = [pick(rnd, lead), ganzZufall(rnd, -3, 3), ganzZufall(rnd, -3, 3), 0];
    const u2 = [0, pick(rnd, lead), ganzZufall(rnd, -3, 3), 0];
    const u3 = [0, 0, art === "eindeutig" ? pick(rnd, lead) : 0, 0];
    for (const u of [u1, u2, u3]) u[3] = u[0] * sol[0] + u[1] * sol[1] + u[2] * sol[2];
    if (art === "keine") u3[3] = ohneNull(rnd, -6, 6);
    const lmax = stufe === 1 ? 2 : stufe === 2 ? 3 : 4;
    const tauschNoetig = stufe === 3;
    const l21 = tauschNoetig ? 0 : ohneNull(rnd, -lmax, lmax), l31 = ohneNull(rnd, -lmax, lmax);
    const l32 = stufe === 1 ? ganzZufall(rnd, -lmax, lmax) : ohneNull(rnd, -lmax, lmax);
    const z1 = u1;
    const z2 = u2.map((x, k) => x + l21 * u1[k]);
    const z3 = u3.map((x, k) => x + l31 * u1[k] + l32 * u2[k]);
    let start: Matrix = [z1, z2, z3];
    if (tauschNoetig) start = tausche(start, 0, 1);
    if (start.flat().some((x) => Math.abs(x) > 40)) continue;
    if (istStufenform(start)) continue;
    if (artVon(start) !== art) continue;
    const weg = gaussWeg(start);
    if (weg.maxFaktor > MAX_FAKTOR || !istStufenform(weg.ende)) continue;
    if (weg.zuege < 2) continue;
    return { stufe, start, art, loesung: art === "eindeutig" ? sol : null, par: weg.zuege, budget: weg.zuege + cfg.luft };
  }
  throw new Error("Gauß-Runde nicht erzeugt");
}

/** Arten der vier Runden: Stufe 1 nur eindeutig, sonst gemischt mit mindestens je einer unlösbaren und unterbestimmten */
export function gaussArten(stufe: GStufe, rnd: Rnd): Art[] {
  if (stufe === 1) return ["eindeutig", "eindeutig", "eindeutig", "eindeutig"];
  return mischen(rnd, ["eindeutig", "keine", "unendlich", rnd() < 0.5 ? "eindeutig" : pick(rnd, ["keine", "unendlich"] as Art[])]);
}

export const ARTEN: Record<Art, string> = {
  eindeutig: "Genau eine Lösung",
  keine: "Keine Lösung",
  unendlich: "Unendlich viele Lösungen",
};

/** Denkanstoß, wenn die Lösbarkeit falsch gewählt wurde (nennt die Lösung nicht) */
export function artHinweis(runde: GaussRunde, gewaehlt: Art, ende: Matrix): string {
  const nullzeilen = ende.filter((z) => fuehrend(z) === 3);
  if (runde.art === "keine" || gewaehlt === "keine") {
    return nullzeilen.length === 0
      ? "Lies die letzte Zeile als Gleichung. Welche Zahl steht dort für z? Gibt es einen Widerspruch?"
      : "Lies die Zeile, in der links nur Nullen stehen, als Gleichung. Kann sie stimmen?";
  }
  if (runde.art === "unendlich" || gewaehlt === "unendlich") {
    return nullzeilen.length === 0
      ? "In jeder Zeile kommt eine neue Unbekannte dazu. Reicht das, um alle drei festzulegen?"
      : "Eine Zeile lautet 0 = 0. Wie viele Gleichungen bleiben dann wirklich für drei Unbekannte?";
  }
  return "Zähle die Zeilen, in denen noch eine Unbekannte steht, und vergleiche mit der Zahl der Unbekannten.";
}

/** Spalten der neuen Zeile, die das Kind selbst ausrechnet (3 = rechte Seite): Stufe 1 die Zahl, die null werden soll, und
 *  die rechte Seite, Stufe 2 dazu die Nachbarspalte, Stufe 3 die ganze Zeile */
export function prognoseSpalten(stufe: GStufe, alt: Matrix, neu: Matrix, ziel: number, marke: number | null): number[] {
  if (stufe === 3) return [0, 1, 2, 3];
  let k = marke;
  if (k == null) {
    const geaendert = [0, 1, 2].filter((j) => neu[ziel][j] !== alt[ziel][j]);
    k = geaendert.find((j) => neu[ziel][j] === 0) ?? geaendert[0] ?? 0;
  }
  return stufe === 1 ? [k, 3] : [...new Set([k, Math.min(2, k + 1), 3])];
}

export const zeilenName = (i: number) => ["I", "II", "III"][i];

/** Zeile als Gleichung, wie man sie aufschreibt: „−2x − 3y − 3z = −8“, ohne Glieder mit 0 */
export function gleichungText(z: Zeile): string {
  const minus = (n: number) => String(n).replace("-", "−");
  let links = "";
  z.slice(0, 3).forEach((c, i) => {
    if (c === 0) return;
    const betrag = Math.abs(c) === 1 ? "" : String(Math.abs(c));
    links += (links ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : "") + betrag + "xyz"[i];
  });
  return `${links || "0"} = ${minus(z[3])}`;
}
