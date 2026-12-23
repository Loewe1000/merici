// Bruch-Bingo (Klasse 6, Kapitel 2): Brüche addieren und subtrahieren. Die Ablenker sind die Ergebnisse der typischen
// Fehler (Nenner mitaddiert, Zähler nicht erweitert, Ganze vergessen, falsches Rechenzeichen).
import { karteAusPool, wertVon, type AufgabeRoh, type BingoFeld, type BingoKarte, type KartenForm } from "./bingo";
import { ganzZufall, mischen } from "./ui/runden";

export type Stufe = 1 | 2 | 3;

interface Bruch { n: number; d: number }
const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
const kgv = (a: number, b: number) => (a / ggt(a, b)) * b;
const kuerze = (n: number, d: number): Bruch => { const g = ggt(Math.abs(n), d); return { n: n / g, d: d / g }; };

/** Schlüssel des Wertes (gekürzt) */
const bid = (b: Bruch) => `${b.n}/${b.d}`;
/** Schreibweise auf dem Feld: ganze Zahl, echter Bruch oder gemischte Zahl („1 1/2“) */
export function bruchText(b: Bruch): string {
  if (b.d === 1) return String(b.n);
  const w = Math.floor(b.n / b.d), r = b.n - w * b.d;
  return w > 0 ? `${w} ${r}/${b.d}` : `${b.n}/${b.d}`;
}
const feld = (b: Bruch): BingoFeld => ({ id: bid(b), anzeige: bruchText(b) });
const gueltig = (n: number, d: number) => Number.isFinite(n) && Number.isFinite(d) && n > 0 && d > 0;

/** dasselbe Ergebnis anders geschrieben: erweitert („6/8“) oder statt der gemischten Zahl als unechter Bruch („5/4“) */
export function zwillingVon(b: Bruch, rnd: () => number): BingoFeld | null {
  if (b.d === 1) return null;
  const k = mischen(rnd, [2, 3, 4]).find((x) => b.d * x <= 24);
  const anzeige = b.n > b.d ? `${b.n}/${b.d}` : k ? `${b.n * k}/${b.d * k}` : null;
  return anzeige ? { id: `${bid(b)}~${anzeige}`, anzeige } : null;
}

interface Fehler { b: Bruch; hinweis: string; roh: string }

function neueAufgabe(stufe: Stufe, rnd: () => number): AufgabeRoh | null {
  const plus = rnd() < 0.55;
  let an: number, ad: number, bn: number, bd: number;
  if (stufe === 1) {
    ad = bd = ganzZufall(rnd, 5, 12);
    an = ganzZufall(rnd, 1, ad - 1); bn = ganzZufall(rnd, 1, ad - 1);
    if (plus && an + bn >= ad) return null;
  } else {
    const paare = stufe === 2
      ? [[2, 4], [2, 6], [3, 6], [4, 8], [3, 9], [2, 8], [5, 10], [4, 12], [6, 12], [3, 12], [2, 10]]
      : [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 7], [2, 7], [4, 7], [5, 8], [3, 8], [4, 9]];
    const p = mischen(rnd, paare)[0];
    [ad, bd] = rnd() < 0.5 ? [p[0], p[1]] : [p[1], p[0]];
    an = ganzZufall(rnd, 1, ad - 1); bn = ganzZufall(rnd, 1, bd - 1);
    // ungekürzte Operanden meiden, sonst wird die Aufgabe zu leicht zu verwechseln
    if (ggt(an, ad) !== 1 || ggt(bn, bd) !== 1) return null;
  }
  const kd = kgv(ad, bd);
  const wa = an * (kd / ad), wb = bn * (kd / bd);
  const zn = plus ? wa + wb : wa - wb;
  if (zn <= 0) return null;
  const erg = kuerze(zn, kd);
  if (stufe === 1 && erg.d === 1) return null;
  if (erg.d === 1 && stufe !== 3) return null;
  const text = `${an}/${ad} ${plus ? "+" : "−"} ${bn}/${bd}`;
  const fehler: Fehler[] = [];
  const f = (n: number, d: number, hinweis: string) => { if (gueltig(n, d)) fehler.push({ b: kuerze(n, d), hinweis, roh: `${n}/${d}` }); };
  const gleich = ad === bd;
  const op = plus ? "addiert" : "subtrahiert";
  // welcher Bruch beim Erweitern auf den gemeinsamen Nenner mitgerechnet werden muss
  const erweitern = ad !== kd && bd !== kd ? `Beim Erweitern müssen die Zähler beider Brüche mit erweitert werden.`
    : `Beim Erweitern muss auch der Zähler von ${ad !== kd ? `${an}/${ad}` : `${bn}/${bd}`} mit erweitert werden.`;
  const plusFalsch = `Hier steht ein Plus. Dieses Ergebnis passt zu einem Minus.`;
  const minusFalsch = `Hier steht ein Minus. Dieses Ergebnis passt zu einem Plus.`;
  if (gleich) {
    if (plus) {
      f(an + bn, ad + bd, `Bei gleichem Nenner bleibt der Nenner stehen, er wird nicht mitaddiert. Die Nenner zeigen nur die Größe der Teile.`);
      f(Math.abs(an - bn), ad, plusFalsch);
      f(an * bn, ad, `Die Zähler werden addiert, nicht multipliziert.`);
    } else {
      f(an + bn, ad, minusFalsch);
      f(an - bn, 2 * ad, `Bei gleichem Nenner bleibt der Nenner stehen, er wird nicht verändert.`);
      f(an * bn, ad, `Die Zähler werden subtrahiert, nicht multipliziert.`);
    }
  } else if (plus) {
    f(an + bn, ad + bd, `Nenner dürfen nicht einfach addiert werden. Erst gleichnamig machen, dann die Zähler addieren.`);
    f(an + bn, kd, `Der Nenner stimmt, aber die Zähler wurden nur ${op}. ${erweitern}`);
    if (ad * bd !== kd) f(an + bn, ad * bd, `Du hast die Nenner multipliziert, aber die Zähler nicht mit erweitert.`);
    f(Math.abs(wa - wb), kd, plusFalsch);
  } else {
    f(an - bn, ad - bd, `Nenner dürfen nicht einfach subtrahiert werden. Erst gleichnamig machen, dann die Zähler subtrahieren.`);
    f(an - bn, kd, `Der Nenner stimmt, aber die Zähler wurden nur ${op}. ${erweitern}`);
    f(an + bn, kd, `Hier wurden die Zähler addiert, obwohl ein Minus steht, und noch nicht erweitert.`);
    f(wa + wb, kd, minusFalsch);
  }
  if (erg.n > erg.d) f(erg.n - Math.floor(erg.n / erg.d) * erg.d, erg.d, `Das Ergebnis ist größer als 1. Hast du die Ganzen mitgezählt?`);
  const echte = fehler.filter((e, i) => bid(e.b) !== bid(erg) && fehler.findIndex((x) => bid(x.b) === bid(e.b)) === i);
  if (echte.length < 2) return null;
  const tex = (n: number, d: number) => (d === 1 ? `${n}` : `\\frac{${n}}{${d}}`);
  const zeichen = plus ? "+" : "-";
  const weg = [`${tex(an, ad)} ${zeichen} ${tex(bn, bd)}`];
  if (!gleich) weg.push(`${tex(wa, kd)} ${zeichen} ${tex(wb, kd)}`);
  weg.push(tex(zn, kd));
  if (erg.d !== kd) weg.push(tex(erg.n, erg.d));
  // größerer Bruch (bei Plus) bzw. erster Bruch (bei Minus): Grenze für den Überschlag
  const [gn, gd] = plus && bn * ad > an * bd ? [bn, bd] : [an, ad];
  const sonst = (f: BingoFeld) => {
    const [fn, fd = 1] = wertVon(f.id).split("/").map(Number);
    if (plus && fn * gd <= gn * fd) return `Bei Plus muss das Ergebnis größer als $${tex(gn, gd)}$ sein. Dieses Feld ist es nicht.`;
    if (!plus && fn * gd >= gn * fd) return `Bei Minus muss das Ergebnis kleiner als $${tex(gn, gd)}$ sein. Dieses Feld ist es nicht.`;
    return gleich ? `Der Nenner bleibt gleich. Rechne nur mit den Zählern und kürze dann.`
      : `Mache die Brüche zuerst gleichnamig. Prüfe dann beide neuen Zähler.`;
  };
  return {
    text,
    ergebnis: feld(erg),
    fehler: echte.map((e) => ({ feld: feld(e.b), hinweis: e.hinweis, roh: e.roh })),
    lob: `$${weg.join(" = ")}$`,
    sonst,
    streifen: { a: [an, ad], b: [bn, bd], plus, kd },
    zwilling: (z) => zwillingVon(erg, z),
  };
}

const FORM: Record<Stufe, KartenForm> = {
  1: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2, zwillinge: 1 },
  2: { groesse: 3, aufgaben: 5, reihen: 1, nieten: 2, zwillinge: 1 },
  3: { groesse: 4, aufgaben: 10, reihen: 2, nieten: 3, zwillinge: 2 },
};
export const BRUCH_KARTEN: Record<Stufe, number> = { 1: 2, 2: 2, 3: 1 };

export function bruchPool(stufe: Stufe, rnd: () => number): AufgabeRoh[] {
  const pool: AufgabeRoh[] = [];
  const texte = new Set<string>();
  for (let i = 0; i < 400 && pool.length < 40; i++) {
    const a = neueAufgabe(stufe, rnd);
    if (a && !texte.has(a.text)) { texte.add(a.text); pool.push(a); }
  }
  return pool;
}

export function bruchKarte(stufe: Stufe, rnd: () => number): BingoKarte {
  return karteAusPool(bruchPool(stufe, rnd), FORM[stufe], rnd);
}
