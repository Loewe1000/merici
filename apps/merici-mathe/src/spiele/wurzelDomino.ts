// Wurzel-Domino (Klasse 9, Kapitel 1 „Quadratwurzeln“): Wurzelterme und ihre Werte oder anderen Schreibweisen gehören
// zusammen (√49 und 7, √2 · √8 und 4, √50 und 5√2). Baustein: domino.ts. Werte werden exakt als z/n · √m gerechnet
// (m ohne Quadratfaktor); der Schlüssel ist „w:<z>/<n>r<m>“.
//   Stufe 1: offene Kette, Wurzeln aus Quadratzahlen, Dezimalzahlen und Brüchen.
//   Stufe 2: Kreis, Produkte und Quotienten (√a · √b = √(a·b)), Ablenker mit typischen Fehlern.
//   Stufe 3: Kreis aus 10 Steinen, Teilwurzeln (√50 = 5√2) und Summen, „fast gleiche“ Ablenker.
import { dezText, ganz, ggT, waehle, type DominoSpiel, type Haelfte, type Paar } from "./domino";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

/** z/n · √m mit n > 0, ggT(z, n) = 1 und m ohne Quadratfaktor */
interface Wert { z: number; n: number; m: number }

/** größtes s mit s² | k, und der Rest */
function zerlege(k: number): { s: number; m: number } {
  let s = 1, m = k;
  for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; s *= p; }
  return { s, m };
}
function norm(z: number, n: number, m: number): Wert {
  const { s, m: m2 } = zerlege(m);
  const zz = z * s, g = ggT(zz, n) || 1;
  return { z: zz / g, n: n / g, m: m2 };
}
/** √(p/q) */
const wurzel = (p: number, q = 1): Wert => { const { s, m } = zerlege(p * q); return norm(s, q, m); };
const ganzW = (k: number): Wert => ({ z: k, n: 1, m: 1 });
const malW = (a: Wert, b: Wert): Wert => norm(a.z * b.z, a.n * b.n, a.m * b.m);
const geteiltW = (a: Wert, b: Wert): Wert => {
  // (z1/n1 √m1) / (z2/n2 √m2) = z1 n2 / (n1 z2) · √(m1/m2) = z1 n2 / (n1 z2 m2) · √(m1 m2)
  const z = a.z * b.n, n = a.n * b.z * b.m;
  const v = norm(z, Math.abs(n), a.m * b.m);
  return n < 0 ? { ...v, z: -v.z } : v;
};
const plusW = (a: Wert, b: Wert): Wert | null => (a.m === b.m ? norm(a.z * b.n + b.z * a.n, a.n * b.n, a.m) : null);
const schluessel = (w: Wert) => `w:${w.z}/${w.n}r${w.m}`;
const naeherung = (w: Wert) => (w.z / w.n) * Math.sqrt(w.m);
const gleichW = (a: Wert, b: Wert) => a.z === b.z && a.n === b.n && a.m === b.m;

/** Text mit TeX; Dezimalzahlen mit Komma */
const tx = (t: string) => `$${t}$`;
const dezTex = (t: number, stellen: number) => dezText(t, stellen).replace(",", "{,}");
const rad = (r: string) => `\\sqrt{${r}}`;
/** k√m als TeX (k ganz) */
const kRad = (k: number, m: number) => (m === 1 ? String(k) : `${k === 1 ? "" : k}${rad(String(m))}`);

interface Ausdruck { tex: string; w: Wert }
const A = (tex: string, w: Wert): Ausdruck => ({ tex, w });
const ausW = (a: Ausdruck): Haelfte => ({ text: tx(a.tex), wert: schluessel(a.w) });

/** Wert als einfachste Darstellung (k√m, Bruch, Dezimalzahl) */
function einfachTex(w: Wert): string {
  if (w.n === 1) return kRad(w.z, w.m);
  if (w.m === 1) {
    if ([2, 4, 5, 10, 20, 25, 50, 100].includes(w.n) && w.z > 0) {
      const stellen = w.n === 2 || w.n === 5 || w.n === 10 ? 1 : 2;
      return dezTex((w.z * 10 ** stellen) / w.n, stellen);
    }
    return `\\frac{${w.z}}{${w.n}}`;
  }
  return `\\frac{${w.z === 1 ? "" : w.z}${rad(String(w.m))}}{${w.n}}`;
}

/** Zwei Darstellungen (die Werte werden getrennt berechnet und später verglichen) und Ablenker */
interface Entwurf { a: Ausdruck; b: Ausdruck; falsch: Ausdruck[]; leicht?: boolean }
type Erzeuger = (rnd: () => number) => Entwurf | null;
const sq = (k: number) => rad(String(k));

// ---- Stufe 1: Wurzeln aus Quadratzahlen ------------------------------------------------------------------------

const wurzelQuadrat: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 25);
  const falsch = [A(String(2 * k), ganzW(2 * k)), A(String(k * k), ganzW(k * k)), A(String(k + 1), ganzW(k + 1))];
  if ((k * k) % 2 === 0) falsch.push(A(String((k * k) / 2), ganzW((k * k) / 2))); // halbiert statt Wurzel
  return { a: A(rad(String(k * k)), wurzel(k * k)), b: A(String(k), ganzW(k)), falsch };
};
const wurzelDezimal: Erzeuger = (rnd) => {
  // √(k²/100) = k/10, z. B. √0,25 = 0,5
  const k = ganz(rnd, 2, 19);
  if (k % 10 === 0) return null;
  return {
    a: A(rad(dezTex(k * k, 2)), wurzel(k * k, 100)), b: A(dezTex(k, 1), norm(k, 10, 1)),
    falsch: [
      A(dezTex(k, 2), norm(k, 100, 1)), // Komma um eine Stelle zu weit
      A(dezTex(k * k, 2), norm(k * k, 100, 1)), // Wurzel gar nicht gezogen
      A(String(k), ganzW(k)), // Komma vergessen
    ],
  };
};
const wurzelBruch: Erzeuger = (rnd) => {
  const p = ganz(rnd, 1, 9), q = ganz(rnd, 2, 12);
  if (ggT(p, q) !== 1) return null;
  return {
    a: A(rad(`\\frac{${p * p}}{${q * q}}`), wurzel(p * p, q * q)), b: A(`\\frac{${p}}{${q}}`, norm(p, q, 1)),
    falsch: [
      A(`\\frac{${p * p}}{${q}}`, norm(p * p, q, 1)), // Nenner nicht gewurzelt
      A(`\\frac{${p}}{${q * q}}`, norm(p, q * q, 1)), // Nenner nicht gewurzelt, Zähler schon
    ],
  };
};
const quadratProdukt: Erzeuger = (rnd) => {
  const k = waehle(rnd, [2, 3, 5, 6, 7, 10, 11, 13]);
  return { leicht: true, a: A(`${sq(k)}\\cdot${sq(k)}`, malW(wurzel(k), wurzel(k))), b: A(`(${sq(k)})^2`, ganzW(k)), falsch: [A(sq(k), wurzel(k)), A(String(2 * k), ganzW(2 * k))] };
};
const quadratGlatt: Erzeuger = (rnd) => {
  const k = waehle(rnd, [2, 3, 5, 6, 7, 10, 11]);
  return { leicht: true, a: A(`(${sq(k)})^2`, malW(wurzel(k), wurzel(k))), b: A(String(k), ganzW(k)), falsch: [A(sq(k), wurzel(k)), A(String(k * k), ganzW(k * k))] };
};
const wurzelNegativ: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 12);
  return { a: A(rad(`(-${k})^2`), wurzel(k * k)), b: A(String(k), ganzW(k)), falsch: [A(`-${k}`, ganzW(-k)), A(String(k * k), ganzW(k * k))] };
};

// ---- Stufe 2: Produkte und Quotienten ------------------------------------------------------------------------

const produktQuadrat: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 8), a = waehle(rnd, [2, 3, 5, 6, 7]);
  // √a · √(a k²) = a k
  return {
    a: A(`${sq(a)}\\cdot${sq(a * k * k)}`, malW(wurzel(a), wurzel(a * k * k))), b: A(String(a * k), ganzW(a * k)),
    falsch: [A(sq(a + a * k * k), wurzel(a + a * k * k)), A(String(a * k * k), ganzW(a * k * k)), A(sq(a * k), wurzel(a * k))],
  };
};
const produktWurzel: Erzeuger = (rnd) => {
  const a = waehle(rnd, [2, 3, 5, 6, 7, 10]), b = waehle(rnd, [2, 3, 5, 6, 7, 10, 11]);
  if (a === b) return null;
  return {
    a: A(`${sq(a)}\\cdot${sq(b)}`, malW(wurzel(a), wurzel(b))), b: A(sq(a * b), wurzel(a * b)),
    falsch: [A(sq(a + b), wurzel(a + b)), A(String(a * b), ganzW(a * b)), A(`${a}${sq(b)}`, malW(ganzW(a), wurzel(b)))],
  };
};
const quotientWurzel: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 9), b = waehle(rnd, [2, 3, 5, 6, 7]);
  // √(b k²) / √b = k
  return {
    a: A(`\\frac{${sq(b * k * k)}}{${sq(b)}}`, geteiltW(wurzel(b * k * k), wurzel(b))), b: A(String(k), ganzW(k)),
    falsch: [A(String(k * k), ganzW(k * k)), A(sq(b * k * k - b), wurzel(b * k * k - b)), A(sq(k * k), ganzW(k))].filter((f) => f.w.z !== k || f.w.m !== 1),
  };
};
const malKonstante: Erzeuger = (rnd) => {
  const c = ganz(rnd, 2, 5), a = waehle(rnd, [2, 3, 5, 7]);
  return {
    a: A(`${c}\\cdot${sq(a)}\\cdot${sq(a)}`, malW(malW(ganzW(c), wurzel(a)), wurzel(a))), b: A(String(c * a), ganzW(c * a)),
    falsch: [A(`${c}${sq(a)}`, malW(ganzW(c), wurzel(a))), A(String(c * a * a), ganzW(c * a * a))],
  };
};

// ---- Stufe 3: Teilwurzeln und Summen ---------------------------------------------------------------------------

const teilwurzel: Erzeuger = (rnd) => {
  const k = waehle(rnd, [2, 3, 4, 5, 6, 7]), m = waehle(rnd, [2, 3, 5, 6, 7, 10]);
  const falsch = [A(kRad(k * k, m), malW(ganzW(k * k), wurzel(m))), A(kRad(k, k * m), malW(ganzW(k), wurzel(k * m)))]; // Quadratfaktor nicht gewurzelt
  if (zerlege(k).s === 1 && k !== 4) falsch.push(A(kRad(m, k), malW(ganzW(m), wurzel(k)))); // Zahlen vertauscht
  return { a: A(sq(k * k * m), wurzel(k * k * m)), b: A(kRad(k, m), malW(ganzW(k), wurzel(m))), falsch };
};
const kinWurzel: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 6), m = waehle(rnd, [2, 3, 5, 7]);
  return {
    a: A(kRad(k, m), malW(ganzW(k), wurzel(m))), b: A(sq(k * k * m), wurzel(k * k * m)),
    falsch: [A(sq(k * m), wurzel(k * m)), A(sq(k + m), wurzel(k + m)), A(sq(k * k + m), wurzel(k * k + m))],
  };
};
const summeQuadrate: Erzeuger = (rnd) => {
  const [a, b] = waehle(rnd, [[9, 16], [4, 9], [16, 25], [25, 36], [4, 25], [9, 25], [49, 64], [36, 64], [1, 4], [4, 16], [9, 49]]);
  const ra = Math.sqrt(a), rb = Math.sqrt(b);
  return {
    a: A(`${sq(a)}+${sq(b)}`, plusW(wurzel(a), wurzel(b))!), b: A(String(ra + rb), ganzW(ra + rb)),
    falsch: [A(sq(a + b), wurzel(a + b)), A(String(Math.abs(rb - ra)), ganzW(Math.abs(rb - ra))), A(String(a + b), ganzW(a + b))], // √(a+b) = √a + √b
  };
};
const gleichartigeSumme: Erzeuger = (rnd) => {
  const m = waehle(rnd, [2, 3, 5, 6]), k = ganz(rnd, 2, 6), l = ganz(rnd, 1, 5);
  return {
    a: A(`${kRad(k, m)}+${kRad(l, m)}`, plusW(malW(ganzW(k), wurzel(m)), malW(ganzW(l), wurzel(m)))!), b: A(kRad(k + l, m), malW(ganzW(k + l), wurzel(m))),
    falsch: [A(sq((k + l) * m), wurzel((k + l) * m)), A(kRad(k + l, m * m), malW(ganzW(k + l), wurzel(m * m))), A(kRad(k * l, m), malW(ganzW(k * l), wurzel(m)))],
  };
};
const produktTeil: Erzeuger = (rnd) => {
  const k = ganz(rnd, 2, 5), a = waehle(rnd, [2, 3, 5]), b = waehle(rnd, [2, 3, 5, 6, 7]);
  if (a === b) return null;
  // k√a · √b = k√(ab), vereinfacht
  const w = malW(malW(ganzW(k), wurzel(a)), wurzel(b));
  return {
    a: A(`${k}${sq(a)}\\cdot${sq(b)}`, w), b: A(einfachTex(w), norm(w.z, w.n, w.m)),
    falsch: [A(`${k}${sq(a + b)}`, malW(ganzW(k), wurzel(a + b))), A(sq(k * a * b), wurzel(k * a * b))],
  };
};

const ERZEUGER: Record<GegnerStufe, Erzeuger[]> = {
  1: [wurzelQuadrat, wurzelQuadrat, wurzelQuadrat, wurzelDezimal, wurzelDezimal, wurzelBruch, quadratProdukt, quadratGlatt, wurzelNegativ],
  2: [produktQuadrat, produktWurzel, produktWurzel, quotientWurzel, malKonstante, wurzelQuadrat, quadratProdukt, wurzelDezimal],
  3: [teilwurzel, teilwurzel, kinWurzel, summeQuadrate, gleichartigeSumme, produktTeil, produktWurzel],
};

function einPaar(rnd: () => number, stufe: GegnerStufe): Paar | null {
  const e = waehle(rnd, ERZEUGER[stufe])(rnd);
  if (!e) return null;
  if (!gleichW(e.a.w, e.b.w)) throw new Error(`Werte verschieden: ${e.a.tex} und ${e.b.tex}`);
  const a = ausW(e.a), b = ausW(e.b);
  if (a.text === b.text) return null;
  return { a, b, ablenker: e.falsch.filter((f) => !gleichW(f.w, e.a.w)).map(ausW), leicht: e.leicht };
}

const lies = (h: Haelfte): Wert => {
  const m = /^w:(-?\d+)\/(\d+)r(\d+)$/.exec(h.wert)!;
  return { z: Number(m[1]), n: Number(m[2]), m: Number(m[3]) };
};

function warum(ende: Haelfte, versuch: Haelfte): string {
  const e = lies(ende), v = lies(versuch);
  const x = naeherung(e), y = naeherung(v);
  const grob = (n: number) => dezText(Math.round(n * 100), 2).replace(/0+$/, "").replace(/,$/, "");
  const vergleich = y > x ? "größer" : "kleiner";
  const schlicht = /^\$-?[\d{},]+\$$/.test(versuch.text);
  if (schlicht) return `Die Zahl ${versuch.text} ist ${vergleich} als der Wert an diesem Ende.`;
  const exakt = v.m === 1 && 100 % v.n === 0;
  return `Der Term ${versuch.text} hat ${exakt ? "den Wert" : "ungefähr den Wert"} ${grob(y)}. Das ist ${vergleich} als der Wert an diesem Ende.`;
}

/** √50 = √25 · √2 = 5√2 (Teilwurzel), sonst nur die Gleichheit */
function erklaere(a: Haelfte, b: Haelfte): string {
  const nackt = (t: string) => t.slice(1, -1);
  for (const [x, y] of [[a, b], [b, a]]) {
    const w = /^\\sqrt\{(\d+)\}$/.exec(nackt(x.text)), k = /^(\d+)\\sqrt\{(\d+)\}$/.exec(nackt(y.text));
    if (w && k && Number(k[1]) ** 2 * Number(k[2]) === Number(w[1])) {
      return tx(`${sq(Number(w[1]))}=${sq(Number(k[1]) ** 2)}\\cdot${sq(Number(k[2]))}=${nackt(y.text)}`);
    }
  }
  return tx(`${nackt(a.text)}=${nackt(b.text)}`);
}

export const WURZEL_DOMINO: DominoSpiel = {
  id: "domino-wurzel",
  paare: (rnd, stufe) => {
    const out: Paar[] = [];
    for (let i = 0; i < 300 && out.length < 40; i++) { const p = einPaar(rnd, stufe); if (p) out.push(p); }
    return out;
  },
  spez: {
    1: { steine: 6, kreis: false, ablenker: 1, runden: 2, fehler: 3 },
    2: { steine: 8, kreis: true, ablenker: 2, runden: 2, fehler: 3 },
    3: { steine: 10, kreis: true, ablenker: 3, runden: 2, fehler: 4 },
  },
  warum,
  erklaere,
};
