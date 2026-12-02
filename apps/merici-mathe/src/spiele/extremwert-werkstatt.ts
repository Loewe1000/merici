// Extremwert-Werkstatt (Kl. 11 · Kap. 5; Spiel-ID „extremwert-werkstatt“): Ein Extremwertproblem in drei Schritten, ohne Regler zum Probieren.
//   1. Zielfunktion aufstellen: aus vier Karten die richtige wählen (die falschen stehen für typische Fehler)
//   2. Extremstelle aus A′(x) = 0 berechnen und eintippen
//   3. (Stufe 3) Randbedingung: Liegt die Stelle im erlaubten Bereich? Sonst entscheidet der Rand.
// Danach zeigt die App Graph und Ableitung mit den Zahlen der Aufgabe; ein Regler dient nur der Anschauung.
//   Stufe 1: Gehege an der Hauswand (Zaun an drei Seiten)    A(x) = x · (L − 2x)
//   Stufe 2: Norman-Fenster (Rechteck mit Halbkreis, Rahmenlänge U)   A(r) = U·r − (2 + π/2)·r²
//   Stufe 3: Rechteck unter der Parabel y = c − x², mit Randbedingung x ≤ x_max (Rand oder Innenpunkt)
// Reine Logik ohne React (Oberfläche: ui/ExtremwertWerkstatt.tsx).

export type Stufe = 1 | 2 | 3;
export type Szenario = "gehege" | "fenster" | "parabel";

export interface Karte { tex: string; ok: boolean; warum: string }

export interface DRunde {
  stufe: Stufe;
  szenario: Szenario;
  /** Parameter: Zaunlänge L, Rahmenlänge U, Höhe der Parabel c */
  p: number;
  /** Variablenname der Zielfunktion */
  v: "x" | "r";
  /** Randbedingung 0 < v ≤ xmax (nur Stufe 3) */
  xmax: number | null;
  karten: Karte[];
  /** Aufgabentext (mit $…$) */
  aufgabe: string;
  zielTex: string;
  ableitungTex: string;
  /** Stelle mit A′ = 0 */
  xStern: number;
  /** Ende des Definitionsbereichs (Höhe oder Breite wird null) */
  xEnde: number;
  /** erlaubte Abweichung der eingetippten Stelle */
  tol: number;
  /** Einheit der Länge */
  einheit: string;
}

export const RUNDEN = 3;
export const FEHLER: Record<Stufe, number> = { 1: 5, 2: 4, 3: 5 };

const z = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−").replace(".", "{,}");
const zahlText = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−").replace(".", ",");

export function A(r: DRunde, x: number): number {
  if (r.szenario === "gehege") return x * (r.p - 2 * x);
  if (r.szenario === "fenster") return r.p * x - (2 + Math.PI / 2) * x * x;
  return 2 * x * (r.p - x * x);
}
export function dA(r: DRunde, x: number): number {
  if (r.szenario === "gehege") return r.p - 4 * x;
  if (r.szenario === "fenster") return r.p - (4 + Math.PI) * x;
  return 2 * r.p - 6 * x * x;
}

/** Stelle, an der die Fläche am größten ist (mit Randbedingung) */
export const optimum = (r: DRunde): number => (r.xmax !== null ? Math.min(r.xStern, r.xmax) : r.xStern);
export const randFall = (r: DRunde): boolean => r.xmax !== null && r.xmax < r.xStern;

export interface Urteil { ok: boolean; text: string }

/** Schritt 1: Karte gewählt */
export function urteilKarte(k: Karte): Urteil {
  return k.ok ? { ok: true, text: "Richtig. Das ist die Zielfunktion." } : { ok: false, text: k.warum };
}

/** Schritt 2: eingetippte Stelle mit A′ = 0 */
export function urteilStelle(r: DRunde, x: number, versuch = 0): Urteil {
  if (Math.abs(x - r.xStern) <= r.tol + 1e-9) return { ok: true, text: "" };
  const v = r.v;
  if (x <= 0) return { ok: false, text: `Eine Länge ist positiv. Löse $A'(${v}) = 0$ und prüfe, welche Lösung zur Aufgabe passt.` };
  if (Math.abs(x - r.xStern) < 0.1 && r.szenario === "fenster") return { ok: false, text: "Fast. Gib die Stelle auf zwei Nachkommastellen genau an." };
  // Das Vorzeichen von A′ nennt erst der zweite Fehlversuch, sonst ließe sich die Stelle durch Halbieren finden.
  if (versuch === 0) return { ok: false, text: `Das ist nicht die Stelle. Leite $${r.zielTex}$ ab, setze $A'(${v}) = 0$ und löse nach $${v}$ auf.` };
  const d = dA(r, x);
  return { ok: false, text: d > 0
    ? `An der Stelle $${v} = ${zahlText(x)}$ ist $A'(${v})$ positiv. Dort wächst die Fläche noch, die Ableitung ist nicht null.`
    : `An der Stelle $${v} = ${zahlText(x)}$ ist $A'(${v})$ negativ. Dort fällt die Fläche schon, die Ableitung ist nicht null.` };
}

/** Schritt 3: Stelle der größten Fläche mit Randbedingung */
export function urteilRand(r: DRunde, x: number): Urteil {
  const opt = optimum(r);
  if (Math.abs(x - opt) <= r.tol + 1e-9) return { ok: true, text: "" };
  if (r.xmax !== null && x > r.xmax + 1e-9) return { ok: false, text: `Die Stelle $${r.v} = ${zahlText(x)}$ liegt außerhalb des erlaubten Bereichs $0 < ${r.v} \\le ${zahlText(r.xmax)}$.` };
  if (randFall(r) && Math.abs(x - r.xStern) <= r.tol + 1e-9) return { ok: false, text: "Die Stelle mit $A' = 0$ liegt nicht im erlaubten Bereich. Wo ist $A$ dann am größten? Denk an den Rand." };
  if (!randFall(r) && r.xmax !== null && Math.abs(x - r.xmax) <= r.tol + 1e-9) return { ok: false, text: "Vergleiche $A$ am Rand mit $A$ an der Stelle mit $A' = 0$. Welche ist größer? Liegt die Stelle im erlaubten Bereich?" };
  return { ok: false, text: "Das ist nicht die Stelle der größten Fläche. Prüfe, ob die Stelle mit $A' = 0$ im erlaubten Bereich liegt." };
}

// ---------- Erzeugen ----------

const GEHEGE = [24, 32, 40, 48, 60];
const FENSTER = [4, 6, 8, 10, 12];
const PARABEL = [3, 12, 27, 48];

function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function bauen(stufe: Stufe, p: number, rand: boolean, rnd: () => number): DRunde {
  let r: DRunde;
  if (stufe === 1) {
    const karten: Karte[] = [
      { tex: `A(x) = x \\cdot (${p} - 2x)`, ok: true, warum: "" },
      { tex: `A(x) = x \\cdot (${p} - x)`, ok: false, warum: "Es gibt zwei Seiten der Breite $x$. Beide brauchen Zaun." },
      { tex: `A(x) = x \\cdot (${p / 2} - x)`, ok: false, warum: "Das gilt für Zaun an allen vier Seiten. Hier ist eine Seite die Hauswand." },
      { tex: `A(x) = x + (${p} - 2x)`, ok: false, warum: "Das addiert zwei Längen. Eine Fläche ist ein Produkt." },
    ];
    r = {
      stufe, szenario: "gehege", p, v: "x", xmax: null, karten: mischen(rnd, karten), einheit: "m",
      aufgabe: `Du hast $${p}$ m Zaun. Ein Gehege liegt an einer Hauswand, die keinen Zaun braucht. Wie breit ($x$) muss das Gehege sein, damit die Fläche am größten wird?`,
      zielTex: `A(x) = x \\cdot (${p} - 2x)`, ableitungTex: `A'(x) = ${p} - 4x`,
      xStern: p / 4, xEnde: p / 2, tol: 0.01,
    };
  } else if (stufe === 2) {
    const karten: Karte[] = [
      { tex: `A(r) = ${p}r - \\left(2 + \\frac{\\pi}{2}\\right) r^2`, ok: true, warum: "" },
      { tex: `A(r) = ${p}r - (2 + \\pi) r^2`, ok: false, warum: "Hier fehlt die Fläche des Halbkreises." },
      { tex: `A(r) = ${p}r - 2r^2`, ok: false, warum: "Der Halbkreisbogen gehört zur Rahmenlänge und der Halbkreis zur Fläche. Beides fehlt hier." },
      { tex: `A(r) = ${p}r - \\left(1 + \\frac{\\pi}{2}\\right) r^2`, ok: false, warum: "Die Unterseite des Rechtecks ist $2r$ lang, nicht $r$. Prüfe, was alles zur Rahmenlänge gehört." },
    ];
    r = {
      stufe, szenario: "fenster", p, v: "r", xmax: null, karten: mischen(rnd, karten), einheit: "m",
      aufgabe: `Ein Norman-Fenster besteht aus einem Rechteck mit einem Halbkreis darauf. Der Rahmen ist $${p}$ m lang. Der Halbkreis hat den Radius $r$. Wie groß muss $r$ sein, damit die Glasfläche am größten wird?`,
      zielTex: `A(r) = ${p}r - \\left(2 + \\frac{\\pi}{2}\\right) r^2`, ableitungTex: `A'(r) = ${p} - (4 + \\pi) r`,
      xStern: p / (4 + Math.PI), xEnde: p / (2 + Math.PI), tol: 0.02,
    };
  } else {
    const xs = Math.sqrt(p / 3);
    const xmax = rand ? Math.round((xs - (xs >= 2 ? 1 : 0.5)) * 10) / 10 : Math.round((xs + 0.5) * 10) / 10;
    const karten: Karte[] = [
      { tex: `A(x) = 2x \\cdot (${p} - x^2)`, ok: true, warum: "" },
      { tex: `A(x) = x \\cdot (${p} - x^2)`, ok: false, warum: "Das Rechteck reicht von $-x$ bis $x$. Seine Breite ist $2x$." },
      { tex: `A(x) = 2x \\cdot (${p} - x)`, ok: false, warum: `Die Höhe ist der Funktionswert $${p} - x^2$ der Parabel, nicht $${p} - x$.` },
      { tex: `A(x) = 2x + (${p} - x^2)`, ok: false, warum: "Das addiert Breite und Höhe. Eine Fläche ist Breite mal Höhe." },
    ];
    r = {
      stufe, szenario: "parabel", p, v: "x", xmax, karten: mischen(rnd, karten), einheit: "",
      aufgabe: `Unter der Parabel $y = ${p} - x^2$ liegt ein Rechteck. Es steht symmetrisch zur y-Achse, unten auf der x-Achse, oben auf der Parabel. Es gilt $0 < x \\le ${z(xmax)}$. Wo ist die Fläche am größten?`,
      zielTex: `A(x) = 2x \\cdot (${p} - x^2)`, ableitungTex: `A'(x) = ${2 * p} - 6x^2`,
      xStern: xs, xEnde: Math.sqrt(p), tol: 0.01,
    };
  }
  return r;
}

export function baueRunden(stufe: Stufe, anzahl: number, rnd: () => number): DRunde[] {
  const liste = mischen(rnd, stufe === 1 ? GEHEGE : stufe === 2 ? FENSTER : PARABEL).slice(0, anzahl);
  // Stufe 3: mindestens ein Randfall und ein Innenfall
  const arten = mischen(rnd, [true, false, rnd() < 0.5]);
  return liste.map((p, i) => bauen(stufe, p, arten[i], rnd));
}

/** Selbstprüfung (für Tests): null = in Ordnung */
export function rundeFehler(r: DRunde): string | null {
  if (r.karten.length !== 4 || r.karten.filter((k) => k.ok).length !== 1) return "Karten";
  if (new Set(r.karten.map((k) => k.tex)).size !== 4) return "Karten doppelt";
  if (r.karten.some((k) => !k.ok && k.warum.length < 10)) return "Begründung fehlt";
  if (!r.karten.find((k) => k.ok)!.tex.startsWith(r.zielTex.slice(0, r.zielTex.indexOf("=")))) return "Zielfunktion";
  if (Math.abs(dA(r, r.xStern)) > 1e-9) return "A′ an xStern nicht 0";
  if (!(r.xStern > 0 && r.xStern < r.xEnde)) return "xStern außerhalb";
  // numerisches Maximum im erlaubten Bereich stimmt mit optimum() überein
  const bis = r.xmax !== null ? Math.min(r.xmax, r.xEnde) : r.xEnde;
  let best = 0, bx = 0;
  for (let i = 1; i <= 20000; i++) { const x = (bis * i) / 20000; const a = A(r, x); if (a > best) { best = a; bx = x; } }
  if (Math.abs(bx - optimum(r)) > 0.002) return `Optimum stimmt nicht (${bx} gegen ${optimum(r)})`;
  if (r.stufe === 3) {
    if (!(r.xmax! > 0 && r.xmax! < r.xEnde)) return "xmax außerhalb";
    if (randFall(r) && Math.abs(r.xmax! - r.xStern) < 0.4) return "Rand zu nah";
    if (!randFall(r) && r.xmax! - r.xStern < 0.4) return "Innenfall zu knapp";
  }
  // eine eingetippte, gerundete Lösung wird akzeptiert
  if (r.stufe === 2 && !urteilStelle(r, Math.round(r.xStern * 100) / 100).ok) return "zwei Stellen werden nicht akzeptiert";
  if (r.tol > 0.05) return "Toleranz";
  return null;
}
