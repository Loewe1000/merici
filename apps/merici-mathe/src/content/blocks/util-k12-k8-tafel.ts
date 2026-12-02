// Jahrgang 12/13 · Kapitel 8 · Tafel-Bausteine (Vierfeldertafel, bedingte Wahrscheinlichkeit, Tests).
// Eigentümer: Agent k12-k8b. Teil C (8.5 Unabhängigkeit, Streifzug Bayes) nutzt diese Datei nur lesend (importieren, nicht ändern).
//
// Alles exakt über Brüche (Q aus util-k12-k8b). Konventionen:
//   Zeilen = Ereignis E bzw. Ē (Zeile 0/1), Spalten = Ereignis F bzw. F̄ (Spalte 0/1), Zeile/Spalte 2 = Summen.
//   FF = { a: E∩F, b: E∩F̄, c: Ē∩F, d: Ē∩F̄ } als Anzahlen oder Wahrscheinlichkeiten (Q).
//   Köpfe sind Text mit $…$ erlaubt (RichText): ffHead("E", false) = „$E$“, ffHead("E", true) = „$\overline{E}$“.

import type { Content, Inline, Mistake, NumberGap, Rng } from "../types";
import { formatNumber } from "../check";
import { choose, fgq, fh, mq, ng, pcell, pick, q, qadd, qcmp, qdiv, qeq, qint, qmul, qsub, qsum, qText, qTex, qv, retry, tex, type Q, type Sty } from "./util-k12-k8b";

export { retry };

// ===========================================================================
// §1 Tafel und Ereignisse

export interface FF { a: Q; b: Q; c: Q; d: Q }
/** Ereignis: Seite (E = Zeilenmerkmal, F = Spaltenmerkmal) und ob es das Gegenereignis ist */
export interface Ev { side: "E" | "F"; neg: boolean }
export const E1: Ev = { side: "E", neg: false }, E0: Ev = { side: "E", neg: true }, F1: Ev = { side: "F", neg: false }, F0: Ev = { side: "F", neg: true };
export const opp = (e: Ev): Ev => ({ side: e.side, neg: !e.neg });
export const ffTotal = (f: FF): Q => qsum([f.a, f.b, f.c, f.d]);
export const ffRows = (f: FF): [Q, Q] => [qadd(f.a, f.b), qadd(f.c, f.d)];
export const ffCols = (f: FF): [Q, Q] => [qadd(f.a, f.c), qadd(f.b, f.d)];
/** 3 × 3 mit Summen: [[a, b, a+b], [c, d, c+d], [a+c, b+d, Summe]] */
export function ffGrid(f: FF): Q[][] {
  const r = ffRows(f), c = ffCols(f);
  return [[f.a, f.b, r[0]], [f.c, f.d, r[1]], [c[0], c[1], ffTotal(f)]];
}
/** Feld, in dem E-Literal und F-Literal zusammentreffen */
export function ffCell(f: FF, e: Ev, g: Ev): Q {
  if (e.side === g.side) throw new Error("ffCell: gleiche Seite");
  const [ee, ff] = e.side === "E" ? [e, g] : [g, e];
  return !ee.neg ? (!ff.neg ? f.a : f.b) : !ff.neg ? f.c : f.d;
}
/** Wahrscheinlichkeit (bzw. Anzahl) des Ereignisses = Zeilen- bzw. Spaltensumme */
export function ffMarg(f: FF, e: Ev): Q {
  const r = ffRows(f), c = ffCols(f);
  return e.side === "E" ? r[e.neg ? 1 : 0] : c[e.neg ? 1 : 0];
}
/** P_given(target) = Feld : Summe des bedingenden Ereignisses (given und target auf verschiedenen Seiten) */
export function cond(f: FF, given: Ev, target: Ev): Q {
  if (given.side === target.side) return given.neg === target.neg ? q(1) : q(0);
  return qdiv(ffCell(f, given, target), ffMarg(f, given));
}
/** alle sechs „echten“ bedingten Wahrscheinlichkeiten [given, target] */
export const ALL_CONDS: [Ev, Ev][] = [[E1, F1], [E1, F0], [E0, F1], [E0, F0], [F1, E1], [F1, E0], [F0, E1], [F0, E0]];
/** Anteile der Tafel (Summe 1) */
export const ffProb = (f: FF): FF => { const t = ffTotal(f); return { a: qdiv(f.a, t), b: qdiv(f.b, t), c: qdiv(f.c, t), d: qdiv(f.d, t) }; };
/** stochastisch unabhängig? P(E ∩ F) = P(E) · P(F) – exakt, nie mit Dezimalzahlen */
export function independent(f: FF): boolean {
  const p = ffProb(f), r = ffRows(p), c = ffCols(p);
  return qeq(p.a, qmul(r[0], c[0]));
}
/** Differenz P(E ∩ F) − P(E) · P(F) (0 = unabhängig) */
export function dependence(f: FF): Q {
  const p = ffProb(f), r = ffRows(p), c = ffCols(p);
  return qsub(p.a, qmul(r[0], c[0]));
}

// ---- Schreibweisen ----

/** Überstrich-Gegenereignis als TeX: ev("E", true) = \overline{E} */
export const evTex = (sym: string, neg: boolean): string => (neg ? `\\overline{${sym}}` : sym);
/** Kopf der Tafel (RichText): „$E$“ bzw. „$\overline{E}$“ – die EINE Stelle für diese Schreibweise */
export const ffHead = (sym: string, neg: boolean): string => `$${evTex(sym, neg)}$`;
/** P_given(target) als TeX */
export const pCondTex = (gSym: string, gNeg: boolean, tSym: string, tNeg: boolean): string => `P_{${evTex(gSym, gNeg)}}(${evTex(tSym, tNeg)})`;
/** P(E ∩ F) als TeX */
export const pAndTex = (aSym: string, aNeg: boolean, bSym: string, bNeg: boolean): string => `P(${evTex(aSym, aNeg)}\\cap ${evTex(bSym, bNeg)})`;
/** P(E) als TeX */
export const pTex = (sym: string, neg: boolean): string => `P(${evTex(sym, neg)})`;

/** Ereignissymbole einer Aufgabe: Zeilenereignis und Spaltenereignis (Buchstaben frei wählbar) */
export interface Syms { e: string; f: string }
export const symOf = (s: Syms, ev: Ev): string => (ev.side === "E" ? s.e : s.f);
export const tCond = (s: Syms, given: Ev, target: Ev): string => pCondTex(symOf(s, given), given.neg, symOf(s, target), target.neg);
export const tProb = (s: Syms, ev: Ev): string => pTex(symOf(s, ev), ev.neg);
export const tAnd = (s: Syms, a: Ev, b: Ev): string => { const [x, y] = a.side === "E" ? [a, b] : [b, a]; return pAndTex(symOf(s, x), x.neg, symOf(s, y), y.neg); };

// ===========================================================================
// §2 Tafel als Inhalt

export interface FFShow {
  /** Kopf-Texte (mit $…$) der Zeilen/Spalten: [Ereignis, Gegenereignis] */
  rows: [string, string];
  cols: [string, string];
  corner?: string;
  sumLabel?: string;
  total?: number;
  /** Zelle (i, j) 0…2 aus dem Wert v */
  cell: (i: number, j: number, v: Q) => Inline[];
}
export function ffContent(f: FF, o: FFShow): Content {
  const g = ffGrid(f);
  const c: Content = { t: "fourfold", rowHeads: [...o.rows], colHeads: [...o.cols], cells: g.map((row, i) => row.map((v, j) => o.cell(i, j, v))) };
  if (o.corner) c.corner = o.corner;
  if (o.sumLabel) c.sumLabel = o.sumLabel;
  if (o.total) c.total = o.total;
  return c;
}
/** Zelle als Zahlentext (Anzahl oder Dezimalzahl) */
export const cellNum = (v: Q, sty: Sty = "auto"): Inline[] => [qText(v, sty)];
/** Zelle als Prozent (Wahrscheinlichkeit v), Text „12 %“ */
export const cellPct = (v: Q): Inline[] => [pctText(v)];
export const pctText = (v: Q): string => qText(qmul(v, q(100)), "dec") + " %";

/** Zahlenfeld für Zelle (Anzahl oder Dezimalzahl); Prozentfelder mit unit */
export function cellGap(v: Q, extra: Partial<NumberGap> = {}): Inline[] {
  return [ng(qv(v), { width: 4, ...extra })];
}
/** Prozentfeld: v ist Wahrscheinlichkeit (z. B. 3/25), Eingabe 12 (Prozent) */
export function cellPctGap(v: Q, mistakes: Mistake[] = []): Inline[] {
  return [ng(qv(qmul(v, q(100))), { unit: "%", width: 4, ...(mistakes.length ? { mistakes } : {}) })];
}

// ===========================================================================
// §3 Zufallstafeln

export interface NiceOpts {
  /** Gesamtzahl der Tafel (Anzahlen); Standard aus der Liste */
  n?: number | number[];
  /** größter Nenner (gekürzt) aller bedingten Wahrscheinlichkeiten und Randwahrscheinlichkeiten */
  maxDen?: number;
  /** kleinster Wert eines Feldes (Anzahl) */
  min?: number;
  /** verlangt: alle vier bedingten Wahrscheinlichkeiten nach E bzw. Ē sind verschieden (nicht unabhängig) */
  dependent?: boolean;
  /** verlangt unabhängige Tafel (Produktkriterium) */
  indep?: boolean;
  ok?: (f: FF) => boolean;
}
/**
 * Tafel (Anzahlen, ganzzahlig) mit „schönen“ bedingten Wahrscheinlichkeiten: Zufallswahl der vier Felder, geprüft werden
 * Nenner ≤ maxDen aller bedingten Wahrscheinlichkeiten (alle 8 Richtungen) und aller Randanteile.
 */
export function nicePair(rng: Rng, o: NiceOpts = {}): FF {
  const ns = Array.isArray(o.n) ? o.n : [o.n ?? 20];
  const maxDen = o.maxDen ?? 8, min = o.min ?? 1;
  return retryMax(() => {
    const n = pick(rng, ns);
    const cells: number[] = [];
    let rest = n;
    for (let i = 0; i < 3; i++) { const v = min + Math.floor(rng() * Math.max(1, rest - min * (4 - i) + 1)); cells.push(v); rest -= v; }
    if (rest < min) return null;
    const f: FF = { a: q(cells[0]), b: q(cells[1]), c: q(cells[2]), d: q(rest) };
    const dens = ALL_CONDS.map(([g, t]) => cond(f, g, t)[1]);
    if (dens.some((d) => d > maxDen)) return null;
    const marg = [ffMarg(f, E1), ffMarg(f, F1)].map((m) => qdiv(m, ffTotal(f))[1]);
    if (marg.some((d) => d > Math.max(maxDen, 10))) return null;
    if (o.dependent && independent(f)) return null;
    if (o.indep && !independent(f)) return null;
    if (o.ok && !o.ok(f)) return null;
    return f;
  }, 30000);
}
/** Wiederholen bis ok (höchstens n Versuche) */
export function retryMax<T>(fn: () => T | null, n = 30000): T {
  for (let i = 0; i < n; i++) { const out = fn(); if (out !== null) return out; }
  throw new Error("retryMax: keine passende Zufallswahl");
}

/**
 * Tafel eines Tests aus Prävalenz, Sensitivität, Spezifität und Gesamtzahl n (Anzahlen):
 * Zeilen K / K̄ (krank / gesund), Spalten + / − (positiv / negativ); null, wenn nicht alle Anzahlen ganz sind.
 */
export function testTable(prev: Q, sens: Q, spez: Q, n: number): FF | null {
  const K = qmul(prev, q(n)), G = qsub(q(n), K);
  const a = qmul(K, sens), b = qsub(K, a);
  const dd = qmul(G, spez), c = qsub(G, dd);
  const all = [K, G, a, b, c, dd];
  if (all.some((x) => !qint(x) || x[0] < 0)) return null;
  return { a, b, c, d: dd };
}
/** Tafel als Wahrscheinlichkeiten (Summe 1) */
export const testProb = (prev: Q, sens: Q, spez: Q): FF => ({
  a: qmul(prev, sens), b: qmul(prev, qsub(q(1), sens)), c: qmul(qsub(q(1), prev), qsub(q(1), spez)), d: qmul(qsub(q(1), prev), spez),
});

// ===========================================================================
// §4 Tafel ausfüllen: Lösbarkeit und Ableitungsschritte

export interface Deriv { i: number; j: number; how: "sum" | "diff"; from: [number, number][]; /** Summenfeld der Zeile bzw. Spalte, aus der abgeleitet wird */ sum: [number, number] }
/**
 * Welche Zellen (3 × 3) lassen sich aus den bekannten ableiten? Liefert die Ableitungsreihenfolge (jede Zeile/Spalte mit genau einer
 * Unbekannten) und ob alles lösbar ist.
 */
export function solveGrid(known: boolean[][]): { ok: boolean; steps: Deriv[] } {
  const k = known.map((r) => [...r]);
  const lines: { cells: [number, number][]; sum: [number, number] }[] = [
    { cells: [[0, 0], [0, 1]], sum: [0, 2] }, { cells: [[1, 0], [1, 1]], sum: [1, 2] }, { cells: [[2, 0], [2, 1]], sum: [2, 2] },
    { cells: [[0, 0], [1, 0]], sum: [2, 0] }, { cells: [[0, 1], [1, 1]], sum: [2, 1] }, { cells: [[0, 2], [1, 2]], sum: [2, 2] },
  ];
  const steps: Deriv[] = [];
  for (let changed = true; changed;) {
    changed = false;
    for (const line of lines) {
      const all = [...line.cells, line.sum];
      const unknown = all.filter(([i, j]) => !k[i][j]);
      if (unknown.length !== 1) continue;
      const [ui, uj] = unknown[0];
      const isSum = ui === line.sum[0] && uj === line.sum[1];
      steps.push({ i: ui, j: uj, how: isSum ? "sum" : "diff", from: all.filter(([i, j]) => !(i === ui && j === uj)), sum: line.sum });
      k[ui][uj] = true;
      changed = true;
    }
  }
  return { ok: k.every((r) => r.every(Boolean)), steps };
}

// ===========================================================================
// §5 Kontexte (Ereignispaare) mit Genus und Satzbau aus dem Kontext

/** Merkmal mit allen gebrauchten Sprachformen (Prädikat in Hauptsatz und Nebensatz, Kurzname für Tafelköpfe) */
export interface Prop {
  /** Hauptsatz positiv/negativ: „fährt mit dem Rad zur Schule“ / „fährt nicht mit dem Rad zur Schule“ */
  main: string; mainNeg: string;
  /** Nebensatz (Verb am Ende): „mit dem Rad zur Schule fährt“ / „nicht mit dem Rad zur Schule fährt“ */
  sub: string; subNeg: string;
  /** Tafelkopf: „Rad“ / „kein Rad“ */
  head: string; headNeg: string;
}
export interface EvCtx {
  id: string;
  /** Gesamtheit im Plural: „Personen“ (Anzahlen) */
  pl: string;
  /** Einzelnes Element, bestimmt, Nominativ: „die Person“ */
  one: string;
  /** Pronomen: „sie“ / „er“ / „es“ */
  pron: string;
  /** Satz, mit dem zufällig ausgewählt wird: „Eine Person wird zufällig ausgewählt.“ */
  draw: string;
  /** Beschreibung der Gesamtheit mit Platzhalter für die Zahl: (n) => „In einer Befragung unter 200 Personen“ */
  pop: (n: number) => string;
  E: Prop; F: Prop;
  /** plausibler Gesamtumfang */
  ns: number[];
  /** nur Tests: Adjektivformen für „alle … Personen“ (Plural, nach „alle“): infizierten / nicht infizierten / positiv getesteten / negativ getesteten */
  adj?: { E: string; En: string; F: string; Fn: string };
  /** nur Tests: Ereignissymbole (Zeilenereignis, Spaltenereignis), z. B. ["I", "P"] */
  syms?: [string, string];
  /** nur Tests: Name des Tests mit Artikel („der Schnelltest“) */
  test?: { name: string; art: "der" | "die" | "das" };
}
const fn = (n: number): string => formatNumber(n);
export const EVCTX: EvCtx[] = [
  {
    id: "rad-chor", pl: "Personen", one: "die Person", pron: "sie", draw: "Eine Person wird zufällig ausgewählt.", pop: (n) => `In einer Befragung unter ${fn(n)} Schülerinnen und Schülern`,
    E: { main: "fährt mit dem Rad zur Schule", mainNeg: "fährt nicht mit dem Rad zur Schule", sub: "mit dem Rad zur Schule fährt", subNeg: "nicht mit dem Rad zur Schule fährt", head: "Rad", headNeg: "kein Rad" },
    F: { main: "singt im Chor", mainNeg: "singt nicht im Chor", sub: "im Chor singt", subNeg: "nicht im Chor singt", head: "Chor", headNeg: "kein Chor" }, ns: [20, 24, 30, 36, 40, 50],
  },
  {
    id: "teile", pl: "Teile", one: "das Teil", pron: "es", draw: "Ein Teil wird zufällig ausgewählt.", pop: (n) => `In einer Fabrik wurden ${fn(n)} Teile geprüft`,
    E: { main: "stammt aus der Frühschicht", mainNeg: "stammt nicht aus der Frühschicht", sub: "aus der Frühschicht stammt", subNeg: "nicht aus der Frühschicht stammt", head: "Frühschicht", headNeg: "Spätschicht" },
    F: { main: "ist Ausschuss", mainNeg: "ist kein Ausschuss", sub: "Ausschuss ist", subNeg: "kein Ausschuss ist", head: "Ausschuss", headNeg: "in Ordnung" }, ns: [20, 24, 30, 40, 50],
  },
  {
    id: "tage", pl: "Tage", one: "der Tag", pron: "er", draw: "Ein Tag wird zufällig ausgewählt.", pop: (n) => `An ${fn(n)} Tagen wurde der Linienbus beobachtet`,
    E: { main: "ist ein Regentag", mainNeg: "ist kein Regentag", sub: "ein Regentag ist", subNeg: "kein Regentag ist", head: "Regen", headNeg: "trocken" },
    F: { main: "hat Verspätung", mainNeg: "hat keine Verspätung", sub: "Verspätung hat", subNeg: "keine Verspätung hat", head: "verspätet", headNeg: "pünktlich" }, ns: [20, 24, 30, 36, 40],
  },
  {
    id: "spiele", pl: "Spiele", one: "das Spiel", pron: "es", draw: "Ein Spiel wird zufällig ausgewählt.", pop: (n) => `In einer Saison hat eine Mannschaft ${fn(n)} Spiele bestritten`,
    E: { main: "ist ein Heimspiel", mainNeg: "ist kein Heimspiel", sub: "ein Heimspiel ist", subNeg: "kein Heimspiel ist", head: "Heimspiel", headNeg: "Auswärtsspiel" },
    F: { main: "wird gewonnen", mainNeg: "wird nicht gewonnen", sub: "gewonnen wird", subNeg: "nicht gewonnen wird", head: "Sieg", headNeg: "kein Sieg" }, ns: [20, 24, 30, 36, 40],
  },
  {
    id: "sprache", pl: "Personen", one: "die Person", pron: "sie", draw: "Eine Person wird zufällig ausgewählt.", pop: (n) => `In einer Jahrgangsstufe mit ${fn(n)} Schülerinnen und Schülern`,
    E: { main: "lernt Französisch", mainNeg: "lernt kein Französisch", sub: "Französisch lernt", subNeg: "kein Französisch lernt", head: "Französisch", headNeg: "kein Französisch" },
    F: { main: "nimmt am Austausch teil", mainNeg: "nimmt nicht am Austausch teil", sub: "am Austausch teilnimmt", subNeg: "nicht am Austausch teilnimmt", head: "Austausch", headNeg: "kein Austausch" }, ns: [20, 24, 30, 36, 40, 50],
  },
  {
    id: "verein", pl: "Mitglieder", one: "das Mitglied", pron: "es", draw: "Ein Mitglied wird zufällig ausgewählt.", pop: (n) => `In einem Sportverein mit ${fn(n)} Mitgliedern`,
    E: { main: "trainiert mehr als einmal pro Woche", mainNeg: "trainiert höchstens einmal pro Woche", sub: "mehr als einmal pro Woche trainiert", subNeg: "höchstens einmal pro Woche trainiert", head: "oft", headNeg: "selten" },
    F: { main: "nimmt an Wettkämpfen teil", mainNeg: "nimmt nicht an Wettkämpfen teil", sub: "an Wettkämpfen teilnimmt", subNeg: "nicht an Wettkämpfen teilnimmt", head: "Wettkampf", headNeg: "kein Wettkampf" }, ns: [20, 24, 30, 36, 40, 50],
  },
  {
    id: "kunden", pl: "Kunden", one: "der Kunde", pron: "er", draw: "Ein Kunde wird zufällig ausgewählt.", pop: (n) => `In einem Buchladen wurden ${fn(n)} Kunden befragt`,
    E: { main: "bestellt online", mainNeg: "bestellt nicht online", sub: "online bestellt", subNeg: "nicht online bestellt", head: "online", headNeg: "im Laden" },
    F: { main: "löst einen Gutschein ein", mainNeg: "löst keinen Gutschein ein", sub: "einen Gutschein einlöst", subNeg: "keinen Gutschein einlöst", head: "Gutschein", headNeg: "kein Gutschein" }, ns: [20, 24, 30, 40, 50],
  },
];
/** Tests: Zeilenereignis K (krank), Spaltenereignis + (positiv) */
export const TESTCTX: EvCtx[] = [
  {
    id: "schnelltest", pl: "Personen", one: "die Person", pron: "sie", draw: "Eine Person wird zufällig ausgewählt.", pop: (n) => `Ein Schnelltest wird bei ${fn(n)} Personen angewendet`,
    E: { main: "ist infiziert", mainNeg: "ist nicht infiziert", sub: "infiziert ist", subNeg: "nicht infiziert ist", head: "infiziert", headNeg: "nicht infiziert" },
    F: { main: "wird positiv getestet", mainNeg: "wird negativ getestet", sub: "positiv getestet wird", subNeg: "negativ getestet wird", head: "positiv", headNeg: "negativ" }, ns: [10000, 20000],
    adj: { E: "infizierten", En: "nicht infizierten", F: "positiv getesteten", Fn: "negativ getesteten" }, test: { name: "Schnelltest", art: "der" }, syms: ["I", "T"],
  },
  {
    id: "allergietest", pl: "Personen", one: "die Person", pron: "sie", draw: "Eine Person wird zufällig ausgewählt.", pop: (n) => `Ein Allergietest wird bei ${fn(n)} Personen angewendet`,
    E: { main: "ist allergisch", mainNeg: "ist nicht allergisch", sub: "allergisch ist", subNeg: "nicht allergisch ist", head: "allergisch", headNeg: "nicht allergisch" },
    F: { main: "wird positiv getestet", mainNeg: "wird negativ getestet", sub: "positiv getestet wird", subNeg: "negativ getestet wird", head: "positiv", headNeg: "negativ" }, ns: [10000, 20000],
    adj: { E: "allergischen", En: "nicht allergischen", F: "positiv getesteten", Fn: "negativ getesteten" }, test: { name: "Allergietest", art: "der" }, syms: ["A", "T"],
  },
  {
    id: "dopingtest", pl: "Personen", one: "die Person", pron: "sie", draw: "Eine Person wird zufällig ausgewählt.", pop: (n) => `Ein Dopingtest wird bei ${fn(n)} Sportlerinnen und Sportlern angewendet`,
    E: { main: "hat gedopt", mainNeg: "hat nicht gedopt", sub: "gedopt hat", subNeg: "nicht gedopt hat", head: "gedopt", headNeg: "nicht gedopt" },
    F: { main: "wird positiv getestet", mainNeg: "wird negativ getestet", sub: "positiv getestet wird", subNeg: "negativ getestet wird", head: "positiv", headNeg: "negativ" }, ns: [10000, 20000],
    adj: { E: "gedopten", En: "nicht gedopten", F: "positiv getesteten", Fn: "negativ getesteten" }, test: { name: "Dopingtest", art: "der" }, syms: ["D", "T"],
  },
  {
    id: "pruefgeraet", pl: "Bauteile", one: "das Bauteil", pron: "es", draw: "Ein Bauteil wird zufällig ausgewählt.", pop: (n) => `Ein Prüfgerät kontrolliert ${fn(n)} Bauteile`,
    E: { main: "ist fehlerhaft", mainNeg: "ist fehlerfrei", sub: "fehlerhaft ist", subNeg: "fehlerfrei ist", head: "fehlerhaft", headNeg: "fehlerfrei" },
    F: { main: "löst einen Alarm aus", mainNeg: "löst keinen Alarm aus", sub: "einen Alarm auslöst", subNeg: "keinen Alarm auslöst", head: "Alarm", headNeg: "kein Alarm" }, ns: [10000, 20000],
    adj: { E: "fehlerhaften", En: "fehlerfreien", F: "alarmierten", Fn: "nicht alarmierten" }, test: { name: "Prüfgerät", art: "das" }, syms: ["F", "A"],
  },
];

/** Merkmal zum Ereignis (Seite) */
export const propOf = (c: EvCtx, ev: Ev): { main: string; sub: string; head: string } => {
  const p = ev.side === "E" ? c.E : c.F;
  return ev.neg ? { main: p.mainNeg, sub: p.subNeg, head: p.headNeg } : { main: p.main, sub: p.sub, head: p.head };
};
/** Satz „Die Person fährt mit dem Rad zur Schule.“ */
export const evSentence = (c: EvCtx, ev: Ev): string => { const s = `${c.one} ${propOf(c, ev).main}`; return s.charAt(0).toUpperCase() + s.slice(1) + "."; };
/** Frage zu P_given(target): „Wie wahrscheinlich ist es, dass die Person im Chor singt, wenn sie mit dem Rad fährt?“ */
export const askCond = (c: EvCtx, given: Ev, target: Ev): string => `Wie wahrscheinlich ist es, dass ${c.one} ${propOf(c, target).sub}, wenn ${c.pron} ${propOf(c, given).sub}?`;
/** Gegebene Bedingung als Wenn-Satz-Teil */
export const wennSatz = (c: EvCtx, given: Ev): string => `${c.pron} ${propOf(c, given).sub}`;

/** Buchstabenpaare für Ereignisse (Zeilenereignis, Spaltenereignis) */
export const SYM_PAIRS: [string, string][] = [["E", "F"], ["A", "B"], ["K", "L"], ["M", "N"], ["G", "H"], ["U", "V"]];

/** Hilfen für Fehler: P-Wert-Meldungen */
export const wrongCond = (value: Q, message: string, why?: string, code?: string, tag?: string): Mistake => mq(value, message, why, code, tag ? { tag } : {});

/** Tafel-Nachweis: Summen einer Tafel in Zeilentext, z. B. „6 + 4 = 10“ */
export const sumLine = (xs: Q[], sty: Sty = "auto"): string => `${xs.map((x) => qTex(x, sty)).join("+")}=${qTex(qsum(xs), sty)}`;
void [fgq, fh, pcell, qcmp, choose, tex];
