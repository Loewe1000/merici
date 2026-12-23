// Term-Domino (Klasse 8, Kapitel 3 „Terme“): Terme, die dasselbe bedeuten, gehören zusammen (3(x + 4) und 3x + 12,
// (x + 3)² und x² + 6x + 9). Baustein: domino.ts. Gleichwertigkeit wird nicht behauptet, sondern durch Ausmultiplizieren
// der Polynome (Koeffizientenlisten) berechnet; der Schlüssel ist „<Variable>:<Koeffizienten>“.
//   Stufe 1: offene Kette, eine Klammer ausmultiplizieren und ausklammern.
//   Stufe 2: Kreis, zwei Klammern, Ablenker mit vergessenem Mischglied und Vorzeichenfehlern.
//   Stufe 3: Kreis aus 10 Steinen, binomische Formeln mit Fallen („fast gleich“: (x + 3)² und x² + 9).
import { ganz, waehle, type DominoSpiel, type Haelfte, type Paar } from "./domino";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

/** Polynom: Index = Hochzahl */
type Poly = number[];
const mal = (p: Poly, q: Poly): Poly => { const r = new Array<number>(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { r[i + j] += a * b; })); return r; };
const trim = (p: Poly): Poly => { const r = [...p]; while (r.length > 1 && r[r.length - 1] === 0) r.pop(); return r; };
const gleich = (p: Poly, q: Poly) => { const a = trim(p), b = trim(q); return a.length === b.length && a.every((x, i) => x === b[i]); };
const auswerten = (p: Poly, x: number) => p.reduce((s, c, i) => s + c * x ** i, 0);

/** Term als TeX (ohne $) plus Polynom */
interface Term { tex: string; p: Poly }

const glied = (c: number, v: string, hoch: number, erster: boolean): string => {
  const abs = Math.abs(c);
  const vor = c < 0 ? "-" : erster ? "" : "+";
  if (hoch === 0) return `${vor}${abs}`;
  return `${vor}${abs === 1 ? "" : abs}${v}${hoch === 1 ? "" : `^${hoch}`}`;
};
/** ausmultiplizierte Form, höchste Hochzahl zuerst */
function ausgeschrieben(p: Poly, v: string): Term {
  const q = trim(p);
  let tex = "";
  for (let i = q.length - 1; i >= 0; i--) if (q[i] !== 0) tex += glied(q[i], v, i, tex === "");
  return { tex: tex || "0", p: q };
}
const lin = (a: number, b: number): Poly => [b, a];
const linTex = (a: number, b: number, v: string): string => ausgeschrieben(lin(a, b), v).tex;

const klammer = (a: number, b: number, v: string): Term => ({ tex: `(${linTex(a, b, v)})`, p: lin(a, b) });
const produkt = (f: Term[]): Term => ({ tex: f.map((t) => t.tex).join(""), p: f.reduce((s, t) => mal(s, t.p), [1]) });
const quadrat = (a: number, b: number, v: string): Term => ({ tex: `(${linTex(a, b, v)})^2`, p: mal(lin(a, b), lin(a, b)) });

const wertSchluessel = (v: string, p: Poly) => `${v}:${trim(p).join(",")}`;
const text = (t: Term) => `$${t.tex}$`;

interface Entwurf { a: Term; b: Term; falsch: Term[]; leicht?: boolean }

const nichtNull = (rnd: () => number, von: number, bis: number): number => { let n = 0; while (n === 0) n = ganz(rnd, von, bis); return n; };

/** k(ax + b) ↔ kax + kb */
function einfacheKlammer(rnd: () => number, v: string): Entwurf {
  const k = waehle(rnd, [2, 3, 4, 5, 6, 7, -2, -3, -4]);
  const a = waehle(rnd, [1, 1, 1, 2, 3]), b = nichtNull(rnd, -9, 9);
  const p = mal([k], lin(a, b));
  const A: Term = { tex: `${k}(${linTex(a, b, v)})`, p };
  const falsch = [
    ausgeschrieben([b, k * a], v), // nur den ersten Summanden multipliziert
    ausgeschrieben([-k * b, k * a], v), // Vorzeichen der zweiten Zahl umgedreht
    ausgeschrieben([k + b, a], v), // Faktor addiert statt multipliziert
    ausgeschrieben([k * b, a], v), // erster Summand vergessen
  ];
  return { a: A, b: ausgeschrieben(p, v), falsch };
}
/** x(x + b) ↔ x² + bx, auch mit Vorfaktor */
function xKlammer(rnd: () => number, v: string): Entwurf {
  const b = nichtNull(rnd, -9, 9), c = waehle(rnd, [1, 2, 3]);
  const A = produkt([{ tex: c === 1 ? v : `${c}${v}`, p: [0, c] }, klammer(1, b, v)]);
  return { a: A, b: ausgeschrieben(A.p, v), falsch: [ausgeschrieben([b, c], v), ausgeschrieben([0, c * b, c], v), ausgeschrieben([b, 0, c], v)] };
}

/** (x + p)(x + q) ↔ x² + (p + q)x + pq */
function zweiKlammern(rnd: () => number, v: string): Entwurf {
  const p = nichtNull(rnd, -8, 8), q = nichtNull(rnd, -8, 8);
  const A = produkt([klammer(1, p, v), klammer(1, q, v)]);
  const falsch = [
    ausgeschrieben([p * q, 0, 1], v), // Mischglied vergessen
    ausgeschrieben([-p * q, p + q, 1], v), // Vorzeichen des Produkts
    ausgeschrieben([p + q, p * q, 1], v), // Summe und Produkt vertauscht
    ausgeschrieben([p * q, p - q, 1], v),
  ];
  return { a: A, b: ausgeschrieben(A.p, v), falsch };
}
/** (ax + b)(cx + d) */
function gemischteKlammern(rnd: () => number, v: string): Entwurf {
  const a = waehle(rnd, [2, 3]), b = nichtNull(rnd, -5, 5), c = waehle(rnd, [1, 2]), d = nichtNull(rnd, -5, 5);
  const A = produkt([klammer(a, b, v), klammer(c, d, v)]);
  const falsch = [
    ausgeschrieben([b * d, 0, a * c], v),
    ausgeschrieben([b * d, a * d + b * c, 0], v),
    ausgeschrieben([-b * d, a * d + b * c, a * c], v),
  ];
  return { a: A, b: ausgeschrieben(A.p, v), falsch };
}

/** Binomische Formeln: (x ± a)², (x + a)(x − a), (bx ± a)² mit „fast gleichen“ Fallen */
function binomisch(rnd: () => number, v: string): Entwurf {
  const art = waehle(rnd, ["plus", "minus", "dritte", "plus", "minus", "dritte", "faktor"]);
  const a = ganz(rnd, 2, 9);
  if (art === "dritte") {
    const A = produkt([klammer(1, a, v), klammer(1, -a, v)]);
    const falsch = [ausgeschrieben([a * a, 0, 1], v), ausgeschrieben([-2 * a, 0, 1], v), ausgeschrieben([-a * a, a, 1], v), ausgeschrieben([-a * a, 0, 2], v)];
    return { a: A, b: ausgeschrieben(A.p, v), falsch };
  }
  const b = art === "faktor" ? ganz(rnd, 2, 4) : 1;
  const s = art === "minus" ? -1 : art === "faktor" && rnd() < 0.5 ? -1 : 1;
  const A = quadrat(b, s * a, v);
  const falsch = [
    ausgeschrieben([a * a, 0, b * b], v), // Mischglied vergessen
    ausgeschrieben([a * a, s * a * b, b * b], v), // Mischglied ohne Faktor 2
    ausgeschrieben([a * a, -2 * s * a * b, b * b], v), // Vorzeichen des Mischglieds falsch
    ausgeschrieben([s * a * a, 2 * s * a * b, b * b], v),
    ausgeschrieben([a * a, 2 * s * a * b, b], v), // Quadrat des Vorfaktors vergessen
  ];
  return { a: A, b: ausgeschrieben(A.p, v), falsch };
}

/** dieselbe Klammer als Quadrat und als Produkt: (x + 3)² ↔ (x + 3)(x + 3) */
function quadratProdukt(rnd: () => number, v: string): Entwurf {
  const a = nichtNull(rnd, -9, 9), b = waehle(rnd, [1, 2]);
  const k = klammer(b, a, v);
  return { leicht: true, a: quadrat(b, a, v), b: produkt([k, k]), falsch: [ausgeschrieben([a * a, 0, b * b], v), ausgeschrieben([a * a, a * b, b * b], v)] };
}

const VARIABLEN = ["x", "x", "x", "a", "y", "n", "z"];

function paarAus(e: Entwurf, v: string, mitAblenker: boolean): Paar {
  const wa = wertSchluessel(v, e.a.p), wb = wertSchluessel(v, e.b.p);
  if (wa !== wb) throw new Error(`Terme nicht gleichwertig: ${e.a.tex} und ${e.b.tex}`);
  const ablenker: Haelfte[] = mitAblenker ? e.falsch.filter((t) => !gleich(t.p, e.a.p)).map((t) => ({ text: text(t), wert: wertSchluessel(v, t.p) })) : [];
  return { a: { text: text(e.a), wert: wa }, b: { text: text(e.b), wert: wb }, ablenker, leicht: e.leicht };
}

function einPaar(rnd: () => number, stufe: GegnerStufe, v: string): Paar {
  let e: Entwurf;
  if (stufe === 1) e = rnd() < 0.75 ? einfacheKlammer(rnd, v) : xKlammer(rnd, v);
  else if (stufe === 2) { const z = rnd(); e = z < 0.15 ? einfacheKlammer(rnd, v) : z < 0.75 ? zweiKlammern(rnd, v) : gemischteKlammern(rnd, v); }
  else { const z = rnd(); e = z < 0.15 ? zweiKlammern(rnd, v) : z < 0.8 ? binomisch(rnd, v) : quadratProdukt(rnd, v); }
  return paarAus(e, v, true);
}

/** Aus dem Schlüssel wieder ein Polynom */
const lies = (h: Haelfte) => { const [v, k] = h.wert.split(":"); return { v, p: k.split(",").map(Number) }; };

function warum(ende: Haelfte, versuch: Haelfte): string {
  const e = lies(ende), t = lies(versuch);
  const probe = [2, 3, 1, 4, -1, 5].find((x) => auswerten(e.p, x) !== auswerten(t.p, x));
  if (probe === undefined) return `${ende.text} und ${versuch.text} sind nicht gleich. Multipliziere die Klammern Schritt für Schritt aus.`;
  const zt = (n: number) => String(n).replace("-", "−");
  const nach = `Setze ${e.v} = ${probe} ein. ${versuch.text} ergibt dann ${zt(auswerten(t.p, probe))}. Hat der Term an diesem Ende denselben Wert?`;
  return nach;
}

export const TERM_DOMINO: DominoSpiel = {
  id: "domino-term",
  paare: (rnd, stufe) => {
    const v = waehle(rnd, VARIABLEN);
    const out: Paar[] = [];
    for (let i = 0; i < 300 && out.length < 40; i++) out.push(einPaar(rnd, stufe, v));
    return out;
  },
  spez: {
    1: { steine: 6, kreis: false, ablenker: 1, runden: 2, fehler: 3 },
    2: { steine: 8, kreis: true, ablenker: 2, runden: 2, fehler: 3 },
    3: { steine: 10, kreis: true, ablenker: 3, runden: 2, fehler: 4 },
  },
  warum,
};
