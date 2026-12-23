// Dezimal-Domino (Klasse 6, Kapitel 2 „Brüche und Dezimalzahlen addieren und subtrahieren“): Aufgaben und Ergebnisse
// gehören zusammen (3,4 + 1,25 und 4,65), auch zwei Aufgaben mit demselben Ergebnis. Baustein: domino.ts.
//   Stufe 1: offene Kette, Zehntel plus oder minus Zehntel.
//   Stufe 2: Kreis, Zehntel und Hundertstel gemischt (Komma unter Komma), Ablenker mit typischen Rechenfehlern.
//   Stufe 3: Kreis aus 10 Steinen, Runden dazu, Nullen beim Subtrahieren (10 − 3,47), drei Nachkommastellen.
// Alle Zahlen werden als ganze Tausendstel gerechnet (keine Gleitkommafehler); der Schlüssel ist „d:<Tausendstel>“.
import { dezText, ganz, waehle, type DominoSpiel, type Haelfte, type Paar } from "./domino";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

/** Tausendstel → Text mit so wenig Nachkommastellen wie möglich */
export function zahlText(t: number): string {
  let stellen = 3, w = t;
  while (stellen > 0 && w % 10 === 0) { w /= 10; stellen--; }
  return dezText(w, stellen);
}
/** Tausendstel mit genau so vielen Nachkommastellen, wie der Operand haben soll */
const mitStellen = (t: number, stellen: number) => dezText(t / 10 ** (3 - stellen), stellen);

const wert = (t: number) => `d:${t}`;
const halb = (t: number): Haelfte => ({ text: zahlText(t), wert: wert(t) });

/** Operand mit `stellen` Nachkommastellen (letzte Ziffer nie 0), in Tausendsteln */
function operand(rnd: () => number, stellen: number, maxGanz: number, minGanz = 0): number {
  const einheit = 10 ** (3 - stellen);
  const nach = stellen === 0 ? 0 : ganz(rnd, 1, 10 ** stellen - 1);
  const n = stellen > 0 && nach % 10 === 0 ? nach + 1 : nach;
  return (ganz(rnd, minGanz, maxGanz) * 10 ** stellen + n) * einheit;
}
const stellenVon = (t: number) => (t % 1000 === 0 ? 0 : t % 100 === 0 ? 1 : t % 10 === 0 ? 2 : 3);

interface Aufgabe { text: string; t: number; ablenker: Haelfte[]; /** feste Zahl der Nachkommastellen im Ergebnis (beim Runden: 2,0 statt 2) */ stellen?: number }

const MINUS = "−";
/** Ablenker-Hälfte aus Tausendsteln; null, wenn kein ganzzahliger positiver Wert herauskommt */
const slip = (t: number, grund?: string): Haelfte | null => (Number.isInteger(t) && t > 0 ? { ...halb(t), grund } : null);
const KOMMA = "Schätze zuerst: Wie groß muss das Ergebnis ungefähr sein?";
const UNTEREINANDER = "Hast du Komma unter Komma geschrieben? Zehntel stehen unter Zehnteln.";
const ohneNull = (xs: (Haelfte | null)[]): Haelfte[] => xs.filter((x): x is Haelfte => x !== null);

/** Ein verrutschtes Komma erkennt man durch Schätzen: nur als Ersatz, wenn es kaum andere Fehler gibt */
function mitKomma(xs: (Haelfte | null)[], t: number): Haelfte[] {
  const echte = ohneNull(xs).filter((h) => h.wert !== wert(t));
  return echte.length >= 2 ? echte : [...echte, ...ohneNull([slip(t * 10, KOMMA), slip(t / 10, KOMMA)])];
}

function summe(rnd: () => number, sa: number, sb: number, maxGanz: number): Aufgabe {
  const a = operand(rnd, sa, maxGanz), b = operand(rnd, sb, maxGanz);
  const t = a + b;
  const text = `${mitStellen(a, sa)} + ${mitStellen(b, sb)}`;
  const m = Math.max(sa, sb);
  const ab: (Haelfte | null)[] = [];
  if (sa !== sb) {
    // Ziffern rechts ausgerichtet statt Komma unter Komma (3,4 + 1,25 = 1,59)
    ab.push(slip((a / 10 ** (3 - sa) + b / 10 ** (3 - sb)) * 10 ** (3 - m), UNTEREINANDER));
    // Vor- und Nachkommastellen getrennt gerechnet (3,4 + 1,25 = 4,29)
    if (sa > 0 && sb > 0) {
      const g = Math.floor(a / 1000) + Math.floor(b / 1000);
      const n = (a % 1000) / 10 ** (3 - sa) + (b % 1000) / 10 ** (3 - sb);
      // die Summe der Nachkommazahlen wird hinter das Komma geschrieben, auch wenn sie eine Ziffer mehr hat
      ab.push(slip(g * 1000 + n * 10 ** (3 - Math.max(m, String(n).length)), "Zehntel und Hundertstel sind verschiedene Stellen. Nach dem Komma darfst du die Zahlen nicht einfach als ganze Zahlen addieren."));
    }
  }
  const ta = a % 1000, tb = b % 1000;
  if (ta + tb >= 1000) {
    ab.push(slip(t - 1000, "Denk an den Übertrag."));
    if (sa === 1 && sb === 1) ab.push(slip(t - (ta + tb) + (ta + tb) / 10, "Zehn Zehntel sind ein Ganzes. Nach dem Komma steht nur eine Ziffer je Stelle."));
  }
  ab.push(slip(Math.abs(a - b), "Achte auf das Rechenzeichen."));
  return { text, t, ablenker: mitKomma(ab, t) };
}

function differenz(rnd: () => number, sa: number, sb: number, maxGanz: number, nullen = false): Aufgabe {
  let a: number, b: number;
  if (nullen) {
    // ganze Zahl minus Dezimalzahl: Nullen beim Subtrahieren (10 − 3,47)
    a = ganz(rnd, 2, maxGanz) * 1000;
    b = operand(rnd, Math.max(1, sb), a / 1000 - 1);
  } else {
    a = operand(rnd, sa, maxGanz, 1); b = operand(rnd, sb, maxGanz);
    if (b > a) [a, b] = [b, a];
  }
  if (b >= a) return differenz(rnd, sa, sb, maxGanz, nullen);
  const sA = stellenVon(a), sB = stellenVon(b), t = a - b;
  const text = `${mitStellen(a, sA)} ${MINUS} ${mitStellen(b, sB)}`;
  const m = Math.max(sA, sB);
  const x = a / 10 ** (3 - m), y = b / 10 ** (3 - m);
  const laenge = Math.max(String(x).length, String(y).length);
  const s1 = String(x).padStart(laenge, "0"), s2 = String(y).padStart(laenge, "0");
  const ab: (Haelfte | null)[] = [];
  // Ziffernweise „kleinere minus größere“ (7,50 − 2,85 = 5,35)
  ab.push(slip(Number([...s1].map((c, i) => Math.abs(Number(c) - Number(s2[i]))).join("")) * 10 ** (3 - m), "Beim Minus steht oben immer die größere Zahl. Wenn eine Ziffer zu klein ist, musst du entbündeln."));
  // Ziffern rechts ausgerichtet statt Komma unter Komma
  if (sA !== sB) { const u = a / 10 ** (3 - sA), v = b / 10 ** (3 - sB); if (u > v) ab.push(slip((u - v) * 10 ** (3 - m), UNTEREINANDER)); }
  if (a % 1000 < b % 1000) ab.push(slip(t + 1000, "Beim Entbündeln wird ein Einer weniger. Hast du daran gedacht?"));
  ab.push(slip(a + b, "Achte auf das Rechenzeichen."));
  return { text, t, ablenker: mitKomma(ab, t) };
}

const ORTE = [{ name: "Zehntel", f: 100 }, { name: "Hundertstel", f: 10 }];

/** „4,654 auf Hundertstel gerundet“; falsche Rundungen als Ablenker */
function runden(rnd: () => number): Aufgabe {
  for (;;) {
    const x = ganz(rnd, 1, 19) * 1000 + ganz(rnd, 1, 999);
    const ort = waehle(rnd, [ORTE[0], ORTE[1], ORTE[1]]);
    if (x % ort.f === 0) continue;
    const ziel = Math.round(x / ort.f) * ort.f;
    const andere = ORTE[1 - ORTE.indexOf(ort)];
    const ab = [
      slip(Math.floor(x / ort.f) * ort.f, "Schau auf die Ziffer rechts von der Rundungsstelle. Ab 5 wird aufgerundet."), // immer abgerundet
      slip(Math.round(x / andere.f) * andere.f, "Auf welche Stelle soll gerundet werden? Zehntel und Hundertstel sind verschieden."), // an der falschen Stelle gerundet
      slip(Math.round(x / 1000) * 1000, "Hier wurde auf ganze Zahlen gerundet. Das ist zu grob."), // auf Einer
    ].filter((h) => h && h.wert !== wert(ziel));
    return { text: `${zahlText(x)} auf ${ort.name} gerundet`, t: ziel, ablenker: ohneNull(ab), stellen: ort.f === 100 ? 1 : 2 };
  }
}

/** zweite Aufgabe mit demselben Ergebnis t */
function andereAufgabe(rnd: () => number, t: number): string | null {
  const einheit = 10 ** (3 - Math.max(1, stellenVon(t)));
  const n = t / einheit;
  if (n < 3) return null;
  const x = ganz(rnd, 1, n - 1) * einheit;
  return rnd() < 0.5 ? `${zahlText(x)} + ${zahlText(t - x)}` : `${zahlText(t + x)} ${MINUS} ${zahlText(x)}`;
}

function einPaar(rnd: () => number, stufe: GegnerStufe): Paar | null {
  let auf: Aufgabe;
  if (stufe === 1) auf = rnd() < 0.5 ? summe(rnd, 1, 1, 9) : differenz(rnd, 1, 1, 9);
  else if (stufe === 2) {
    const sa = waehle(rnd, [1, 2, 2]), sb = waehle(rnd, [1, 2, 2]);
    auf = rnd() < 0.5 ? summe(rnd, sa, sb, 9) : differenz(rnd, sa, sb, 9);
  } else {
    const z = rnd();
    if (z < 0.3) auf = runden(rnd);
    else if (z < 0.6) auf = differenz(rnd, 2, 2, 12, true);
    else if (z < 0.8) auf = summe(rnd, waehle(rnd, [1, 2, 3]), 3, 9);
    else auf = differenz(rnd, waehle(rnd, [2, 3]), 3, 9);
  }
  if (auf.t <= 0) return null;
  const ergebnis: Haelfte = auf.stellen ? { text: mitStellen(auf.t, auf.stellen), wert: wert(auf.t) } : halb(auf.t);
  const a: Haelfte = { text: auf.text, wert: wert(auf.t) };
  // Stufe 2 und 3: manchmal zwei Aufgaben mit demselben Ergebnis statt Aufgabe und Ergebnis
  let b: Haelfte = ergebnis;
  if (stufe >= 2 && rnd() < 0.35 && !auf.text.includes("gerundet")) {
    const zweite = andereAufgabe(rnd, auf.t);
    if (zweite && zweite !== auf.text) b = { text: zweite, wert: wert(auf.t) };
  }
  if (a.text === b.text) return null;
  return { a, b, ablenker: auf.ablenker, grundNurBeiA: true };
}

const lies = (h: Haelfte) => Number(h.wert.slice(2));

function warum(ende: Haelfte, versuch: Haelfte): string {
  const x = lies(ende), y = lies(versuch);
  const paar = `${ende.text} und ${versuch.text}`;
  const hoch = Math.max(x, y), tief = Math.min(x, y);
  if (tief > 0 && [10, 100].includes(hoch / tief)) return `Die Ergebnisse von ${paar} unterscheiden sich nur im Komma. Steht Zehntel unter Zehntel?`;
  // Rundungs-Hälften sind lang: nicht noch einmal abschreiben
  if (paar.includes("gerundet")) return "Diese beiden Hälften haben nicht dasselbe Ergebnis. Rechne und runde noch einmal genau.";
  return `${paar} haben nicht dasselbe Ergebnis. Rechne beide Hälften aus.`;
}

export const DEZIMAL_DOMINO: DominoSpiel = {
  id: "domino-dezimal",
  paare: (rnd, stufe) => {
    const out: Paar[] = [];
    for (let i = 0; i < 300 && out.length < 40; i++) { const p = einPaar(rnd, stufe); if (p) out.push(p); }
    return out;
  },
  spez: {
    1: { steine: 6, kreis: false, ablenker: 1, runden: 2, fehler: 3 },
    2: { steine: 8, kreis: true, ablenker: 2, runden: 2, fehler: 3 },
    3: { steine: 10, kreis: true, ablenker: 3, runden: 1, fehler: 4 },
  },
  warum,
};
