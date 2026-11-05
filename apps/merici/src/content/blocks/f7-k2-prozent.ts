// Klasse 7 · Kapitel 2 Prozent- und Zinsrechnung
// 2.1 Grundbegriffe · 2.2 Prozentwert · 2.3 Grundwert · 2.4 Prozentsatz · Streifzug Prozentuale Veränderungen
// 2.5 Zinsrechnung · Streifzug Zinseszins. Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Intern ganzzahlig: Geld in Cent, Prozentsätze in Zehnteln (pt = p · 10) bzw. als ganze Zahl.
// Zinsen werden wie im Buch nie aufgerundet (auf Cent abgerundet). Jahreszinsen, keine Monats-/Tageszinsen (Buch S. 59–62).

import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { choice, pick, randInt, sel, shuffle, text } from "./util-k1b";
import { fgap, fr, gcd, m, reduce } from "./util-k7b";
import { NAMES, dreisatz, egap, eur, eur2, fmt, mc, mkStep as step, nf, ngap, pc, pc1, pgap, powCents, roundDiv, type DsRow } from "./util-f7-k2";

type Draft = Omit<Task, "blockId" | "level" | "key">;
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

/** Wiederholen, bis eine Bedingung erfüllt ist (mit Notbremse) */
function draw<T>(make: () => T, ok: (x: T) => boolean, tries = 2000): T {
  for (let i = 0; i < tries; i++) {
    const x = make();
    if (ok(x)) return x;
  }
  throw new Error("draw: keine passende Zufallsauswahl gefunden");
}

/** Auswahl wie choice (gleicher Zufallsverbrauch), dazu gezielte Rückmeldung je falscher Option */
function choiceM(rng: Rng, correct: string, wrong: [string, string][]): Content {
  const node = choice(rng, [correct], wrong.map(([w]) => w));
  if (node.t !== "choice") return node;
  const mistakes = node.options.flatMap((option, i) => {
    const hit = wrong.find(([w]) => w === option);
    return hit && option !== correct ? [{ option: i, message: hit[1] }] : [];
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Auswahl-Lücke mit gezielter Rückmeldung je falscher Option (msg(i) = Meldung für Option i) */
function selM(options: string[], answer: number, msg: (i: number) => string | null): SelectGap {
  const mistakes = options.flatMap((_, i) => {
    const text0 = i === answer ? null : msg(i);
    return text0 ? [{ option: i, message: text0 }] : [];
  });
  return { ...sel(options, answer), ...(mistakes.length ? { mistakes } : {}) };
}

/** Verständnis-Item auf Stufe 3: Warum-Frage mit gezielter Rückmeldung */
function whyItem(rng: Rng, question: string, correct: string, wrong: [string, string][]): Content[] {
  return [text(question), choiceM(rng, correct, wrong)];
}

/** Zuordnen: gezielte Rückmeldung je falscher Paarung, abhängig vom richtigen Begriff des linken Eintrags */
function matchM(left: string[], right: string[], answer: number[], why: (term: number) => string, row?: (term: number) => number): Content {
  const mistakes = answer.flatMap((a, i) => right.flatMap((_, j) => (j === a ? [] : [{ left: i, right: j, message: why(a), ...(row ? { row: row(a) } : {}) }])));
  return { t: "match", left, right, answer, mistakes };
}

/** Richtig gerechnet, aber nicht (richtig) gerundet: Anmerkung ohne Versuchsverlust (exakt, 2 und 3 Stellen, abgeschnitten) */
function roundRemarks(x: number, shown: number, text0 = "Richtig gerechnet – runde noch auf Zehntel."): Mistake[] {
  const vals = [r6(x), roundTo(x, 2), roundTo(x, 3), Math.floor(x * 100) / 100, Math.floor(x * 1000) / 1000].map(r6);
  return [...new Set(vals)].filter((v) => Math.abs(v - shown) > 1e-9 && !maxDec(v, 1)).map((value) => ({ value, message: text0, remark: true }));
}

/** Geld in Cent als Text; auch Bruchteile von Cent (für Zwischenschritte wie 1 % ≙ 0,1495 €) */
const eurAny = (c: number) => (isInt(c) ? eur2(Math.round(c)) : nf(c / 100) + " €");

const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
/** hat x höchstens d Nachkommastellen? */
const maxDec = (x: number, d: number) => isInt(x * 10 ** d);
/** exaktes Runden auf d Stellen (für Anzeigen) */
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
/** kaufmännisch auf d Nachkommastellen */
const roundTo = (x: number, d: number) => Math.round(r6(x) * 10 ** d + 1e-7) / 10 ** d;

// ===========================================================================
// Sachkontexte für Grundwert G, Prozentwert W, Prozentsatz p %
// ===========================================================================

interface PCtx {
  key: string;
  /** Einheit an den Lücken („Kinder“, „€“, „km“) */
  u: string;
  /** Anzahl → nur ganze Zahlen */
  count: boolean;
  /** Bereich für G: min, max, Schritt */
  G: [number, number, number];
  /** größter sinnvoller Prozentsatz */
  pMax: number;
  /** Situation, W gesucht */
  w: (G: string, P: string, N: string) => string;
  qW: (N: string) => string;
  aW: (N: string) => [string, string];
  /** Situation, G gesucht */
  g: (W: string, P: string, N: string) => string;
  qG: string;
  aG: [string, string];
  /** Situation, p gesucht */
  p: (G: string, W: string, N: string) => string;
  qP: (N: string) => string;
  aP: (N: string) => [string, string];
}

const PCTX: PCtx[] = [
  {
    key: "bus", u: "Kinder", count: true, G: [20, 32, 1], pMax: 80,
    w: (G, P) => `In der Klasse 7b sind ${G} Kinder. ${P} % davon fahren mit dem Bus zur Schule.`,
    qW: () => "Wie viele Kinder fahren mit dem Bus?", aW: () => ["Mit dem Bus fahren ", "."],
    g: (W, P) => `${W} Kinder der Klasse 7b fahren mit dem Bus zur Schule. Das sind ${P} % der Klasse.`,
    qG: "Wie viele Kinder hat die Klasse?", aG: ["Die Klasse hat ", "."],
    p: (G, W) => `In der Klasse 7b sind ${G} Kinder. ${W} davon fahren mit dem Bus zur Schule.`,
    qP: () => "Wie viel Prozent der Klasse fahren mit dem Bus?", aP: () => ["Mit dem Bus fahren ", " der Kinder."],
  },
  {
    key: "rad", u: "Kinder", count: true, G: [400, 1200, 20], pMax: 60,
    w: (G, P) => `Eine Schule hat ${G} Schülerinnen und Schüler. ${P} % davon kommen mit dem Fahrrad.`,
    qW: () => "Wie viele kommen mit dem Fahrrad?", aW: () => ["Mit dem Fahrrad kommen ", "."],
    g: (W, P) => `${W} Schülerinnen und Schüler einer Schule kommen mit dem Fahrrad. Das sind ${P} % aller Schülerinnen und Schüler.`,
    qG: "Wie viele Schülerinnen und Schüler hat die Schule?", aG: ["Die Schule hat ", "."],
    p: (G, W) => `Eine Schule hat ${G} Schülerinnen und Schüler. ${W} davon kommen mit dem Fahrrad.`,
    qP: () => "Wie viel Prozent kommen mit dem Fahrrad?", aP: () => ["Mit dem Fahrrad kommen ", "."],
  },
  {
    key: "sparen", u: "€", count: false, G: [100, 400, 10], pMax: 40,
    w: (G, P, N) => `${N} hat ${G} € gespart. ${N} gibt ${P} % davon für eine Konzertkarte aus.`,
    qW: () => "Wie viel kostet die Konzertkarte?", aW: () => ["Die Karte kostet ", "."],
    g: (W, P, N) => `${N} kauft eine Konzertkarte für ${W} €. Das sind ${P} % des Ersparten.`,
    qG: "Wie viel Geld war gespart?", aG: ["Gespart waren ", "."],
    p: (G, W, N) => `${N} hat ${G} € gespart. Eine Konzertkarte kostet ${W} €.`,
    qP: () => "Wie viel Prozent des Ersparten kostet die Karte?", aP: () => ["Die Karte kostet ", " des Ersparten."],
  },
  {
    key: "daten", u: "GB", count: false, G: [5, 50, 1], pMax: 95,
    w: (G, P, N) => `${N}s Handyvertrag hat ${G} GB Datenvolumen im Monat. ${N} hat schon ${P} % davon verbraucht.`,
    qW: (N) => `Wie viel GB hat ${N} verbraucht?`, aW: (N) => [`${N} hat `, " verbraucht."],
    g: (W, P, N) => `${N} hat in diesem Monat schon ${W} GB verbraucht. Das sind ${P} % des Datenvolumens im Handyvertrag.`,
    qG: "Wie viel Datenvolumen hat der Vertrag?", aG: ["Der Vertrag hat ", " im Monat."],
    p: (G, W, N) => `${N}s Handyvertrag hat ${G} GB Datenvolumen im Monat. ${N} hat schon ${W} GB verbraucht.`,
    qP: () => "Wie viel Prozent sind schon verbraucht?", aP: () => ["Verbraucht sind ", "."],
  },
  {
    key: "radtour", u: "km", count: false, G: [20, 90, 5], pMax: 90,
    w: (G, P) => `Die Radtour an der Weser ist ${G} km lang. Bis zur Mittagspause schafft die Klasse ${P} % der Strecke.`,
    qW: () => "Wie viele Kilometer sind das?", aW: () => ["Bis zur Pause fährt die Klasse ", "."],
    g: (W, P) => `Bis zur Mittagspause fährt die Klasse ${W} km der Radtour. Das sind ${P} % der ganzen Strecke.`,
    qG: "Wie lang ist die ganze Radtour?", aG: ["Die Radtour ist ", " lang."],
    p: (G, W) => `Die Radtour an der Weser ist ${G} km lang. Bis zur Mittagspause fährt die Klasse ${W} km.`,
    qP: () => "Wie viel Prozent der Strecke sind das?", aP: () => ["Das sind ", " der Strecke."],
  },
  {
    key: "buch", u: "Seiten", count: true, G: [120, 480, 20], pMax: 95,
    w: (G, P, N) => `${N}s Buch hat ${G} Seiten. ${N} hat schon ${P} % davon gelesen.`,
    qW: (N) => `Wie viele Seiten hat ${N} schon gelesen?`, aW: (N) => [`${N} hat `, " gelesen."],
    g: (W, P, N) => `${N} hat schon ${W} Seiten eines Buches gelesen. Das sind ${P} % des Buches.`,
    qG: "Wie viele Seiten hat das Buch?", aG: ["Das Buch hat ", "."],
    p: (G, W, N) => `${N}s Buch hat ${G} Seiten. ${N} hat schon ${W} Seiten gelesen.`,
    qP: () => "Wie viel Prozent des Buches sind das?", aP: (N) => [`${N} hat `, " des Buches gelesen."],
  },
  {
    key: "test", u: "Punkte", count: true, G: [20, 80, 2], pMax: 100,
    w: (G, P, N) => `Im Mathetest gibt es ${G} Punkte. ${N} erreicht ${P} % der Punkte.`,
    qW: (N) => `Wie viele Punkte hat ${N}?`, aW: (N) => [`${N} hat `, "."],
    g: (W, P, N) => `${N} hat im Mathetest ${W} Punkte. Das sind ${P} % der möglichen Punkte.`,
    qG: "Wie viele Punkte gab es insgesamt?", aG: ["Insgesamt gab es ", "."],
    p: (G, W, N) => `Im Mathetest gibt es ${G} Punkte. ${N} erreicht ${W} Punkte.`,
    qP: () => "Wie viel Prozent der Punkte sind das?", aP: (N) => [`${N} hat `, " der Punkte."],
  },
  {
    key: "verein", u: "Mitglieder", count: true, G: [100, 600, 20], pMax: 70,
    w: (G, P) => `Ein Sportverein hat ${G} Mitglieder. ${P} % davon spielen Handball.`,
    qW: () => "Wie viele Mitglieder spielen Handball?", aW: () => ["Handball spielen ", "."],
    g: (W, P) => `In einem Sportverein spielen ${W} Mitglieder Handball. Das sind ${P} % aller Mitglieder.`,
    qG: "Wie viele Mitglieder hat der Verein?", aG: ["Der Verein hat ", "."],
    p: (G, W) => `Ein Sportverein hat ${G} Mitglieder. ${W} davon spielen Handball.`,
    qP: () => "Wie viel Prozent der Mitglieder spielen Handball?", aP: () => ["Handball spielen ", " der Mitglieder."],
  },
  {
    key: "schorle", u: "ml", count: false, G: [250, 1500, 50], pMax: 60,
    w: (G, P) => `Eine Flasche Apfelschorle enthält ${G} ml. ${P} % davon sind Apfelsaft, der Rest ist Wasser.`,
    qW: () => "Wie viel ml Apfelsaft sind in der Flasche?", aW: () => ["In der Flasche sind ", " Apfelsaft."],
    g: (W, P) => `In einer Flasche Apfelschorle sind ${W} ml Apfelsaft. Das sind ${P} % des Inhalts.`,
    qG: "Wie viel ml enthält die Flasche?", aG: ["Die Flasche enthält ", "."],
    p: (G, W) => `Eine Flasche Apfelschorle enthält ${G} ml, davon ${W} ml Apfelsaft.`,
    qP: () => "Wie viel Prozent Apfelsaft enthält die Schorle?", aP: () => ["Die Schorle enthält ", " Apfelsaft."],
  },
  {
    key: "umfrage", u: "Jugendliche", count: true, G: [50, 400, 10], pMax: 60,
    w: (G, P) => `An einer Umfrage nehmen ${G} Jugendliche teil. ${P} % nennen Schwimmen als Lieblingssport.`,
    qW: () => "Wie viele Jugendliche nennen Schwimmen?", aW: () => ["Schwimmen nennen ", "."],
    g: (W, P) => `Bei einer Umfrage nennen ${W} Jugendliche Schwimmen als Lieblingssport. Das sind ${P} % aller Befragten.`,
    qG: "Wie viele Jugendliche wurden befragt?", aG: ["Befragt wurden ", "."],
    p: (G, W) => `An einer Umfrage nehmen ${G} Jugendliche teil. ${W} nennen Schwimmen als Lieblingssport.`,
    qP: () => "Wie viel Prozent der Befragten sind das?", aP: () => ["Schwimmen nennen ", " der Befragten."],
  },
  {
    key: "muesli", u: "g", count: false, G: [250, 1000, 50], pMax: 30,
    w: (G, P) => `Eine Packung Müsli enthält ${G} g. ${P} % davon sind Zucker.`,
    qW: () => "Wie viel Gramm Zucker sind in der Packung?", aW: () => ["In der Packung sind ", " Zucker."],
    g: (W, P) => `In einer Packung Müsli sind ${W} g Zucker. Das sind ${P} % des Inhalts.`,
    qG: "Wie viel Gramm Müsli enthält die Packung?", aG: ["Die Packung enthält ", "."],
    p: (G, W) => `Eine Packung Müsli enthält ${G} g, davon ${W} g Zucker.`,
    qP: () => "Wie viel Prozent Zucker enthält das Müsli?", aP: () => ["Das Müsli enthält ", " Zucker."],
  },
  {
    key: "schulweg", u: "min", count: false, G: [10, 60, 5], pMax: 90,
    w: (G, P, N) => `${N}s Schulweg dauert ${G} Minuten. ${P} % der Zeit sitzt ${N} im Bus.`,
    qW: (N) => `Wie viele Minuten sitzt ${N} im Bus?`, aW: (N) => [`${N} sitzt `, " im Bus."],
    g: (W, P, N) => `${N} sitzt auf dem Schulweg ${W} Minuten im Bus. Das sind ${P} % des ganzen Schulwegs.`,
    qG: "Wie lange dauert der ganze Schulweg?", aG: ["Der Schulweg dauert ", "."],
    p: (G, W, N) => `${N}s Schulweg dauert ${G} Minuten. Davon sitzt ${N} ${W} Minuten im Bus.`,
    qP: () => "Wie viel Prozent der Zeit sind das?", aP: () => ["Das sind ", " der Zeit."],
  },
  {
    key: "rabatt", u: "€", count: false, G: [20, 300, 5], pMax: 50,
    w: (G, P) => `Eine Jacke kostet ${G} €. Im Schlussverkauf gibt es ${P} % Rabatt.`,
    qW: () => "Wie viel Euro spart man?", aW: () => ["Man spart ", "."],
    g: (W, P) => `Im Schlussverkauf spart man bei einer Jacke ${W} €. Das sind ${P} % des alten Preises.`,
    qG: "Wie viel hat die Jacke vorher gekostet?", aG: ["Die Jacke hat vorher ", " gekostet."],
    p: (G, W) => `Eine Jacke kostet ${G} €. Im Schlussverkauf spart man ${W} €.`,
    qP: () => "Wie viel Prozent Rabatt gibt es?", aP: () => ["Es gibt ", " Rabatt."],
  },
];

/** G aus dem Bereich des Kontexts, sodass W = G · p / 100 passt (ganzzahlig bzw. höchstens dW Nachkommastellen) */
function pickG(rng: Rng, ctx: PCtx, p: number, dW = 1): number | null {
  const [min, max, stepG] = ctx.G;
  const n = Math.floor((max - min) / stepG);
  const options: number[] = [];
  for (let i = 0; i <= n; i++) {
    const G = min + i * stepG;
    const W = r6((G * p) / 100);
    if (ctx.count ? isInt(W) : maxDec(W, ctx.u === "€" ? 2 : dW)) options.push(G);
  }
  return options.length ? pick(rng, options) : null;
}

/** Kontext + p + G zufällig, sodass alles passt */
function pickPGW(rng: Rng, ps: number[], dW = 1, ctxs: PCtx[] = PCTX) {
  for (let t = 0; t < 200; t++) {
    const ctx = pick(rng, ctxs);
    const p = pick(rng, ps);
    if (p > ctx.pMax) continue;
    const G = pickG(rng, ctx, p, dW);
    if (G === null) continue;
    const W = r6((G * p) / 100);
    if (ctx.count && W === 1) continue;
    return { ctx, p, G, W, N: pick(rng, NAMES) };
  }
  const ctx = PCTX[6];
  return { ctx, p: 50, G: 40, W: 20, N: "Lea" };
}

/** Zahl für Kontexttexte (€: ggf. mit zwei Nachkommastellen, ohne Zeichen) */
const qn = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)).replace(" €", "") : nf(x));

/** Dativ der Einheit („von 30 Kindern“) */
const DAT: Record<string, string> = { Kinder: "Kindern", Punkte: "Punkten", Jugendliche: "Jugendlichen", Mitglieder: "Mitgliedern", Stimmen: "Stimmen", Seiten: "Seiten", Einwohner: "Einwohnern" };
/** Größe mit Einheit im Dativ („von 480 Kindern“, „von 12,50 €“) */
const qd = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)) : `${nf(x)} ${DAT[u] ?? u}`);

/** Fehlerwert auch gerundet (1 und 2 Nachkommastellen), damit periodische Werte wie 16,666… erkannt werden */
function mr(value: number, message: string): Mistake[] {
  const out = [m(r6(value), message)];
  if (!maxDec(value, 2)) out.push(m(roundTo(value, 1), message), m(roundTo(value, 2), message), m(Math.floor(value * 10) / 10, message));
  return out;
}

/** typische Fehler, wenn W gesucht ist */
function wMistakes(G: number, p: number, W: number): Mistake[] {
  return [
    m(r6(G - W), `Das ist der Rest. Gesucht sind die ${pc(p)}.`),
    m(r6(G / p), `Du hast durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`),
    m(r6(G * p), `Vergiss nicht: ${pc(p)} sind ${nf(p)} Hundertstel – teile durch 100.`),
  ];
}

/** typische Fehler, wenn G gesucht ist */
function gMistakes(W: number, p: number, _G: number): Mistake[] {
  return [
    m(r6((W * p) / 100), `Du hast ${pc(p)} von ${nf(W)} berechnet. Aber ${nf(W)} ist schon der Prozentwert – gesucht ist das Ganze (100 %).`),
    m(r6(W + p), "Prozentsatz und Prozentwert kann man nicht addieren. Rechne mit dem Dreisatz: erst 1 %, dann 100 %."),
    m(r6(W * p), `Rechne erst 1 %: ${nf(W)} geteilt durch ${nf(p)}.`),
    m(r6(W / p), "Das ist erst 1 %. Nimm den Wert noch mal 100."),
  ];
}

/** typische Fehler, wenn p gesucht ist */
function pMistakes(G: number, W: number, p: number): Mistake[] {
  return [
    ...mr((G / W) * 100, "Du hast Grundwert und Prozentwert vertauscht. Teile den Teil durch das Ganze (100 %)."),
    m(r6(100 - p), "Das ist der Anteil des Rests. Gesucht ist der Anteil der genannten Größe."),
    m(r6(W), `${nf(W)} ist der Prozentwert. Wie viel Prozent vom Ganzen ist das?`),
  ];
}

// ===========================================================================
// 2.1 Grundbegriffe der Prozentrechnung
// ===========================================================================

const BEGRIFFE = ["Grundwert G", "Prozentwert W", "Prozentsatz p %"];
/** Rückmeldung beim Zuordnen, je nach richtigem Begriff (Index in BEGRIFFE) */
const BEG_WHY = [
  "Das Ganze (100 %) ist der Grundwert – auch wenn dort x steht.",
  "Der Teil vom Ganzen ist der Prozentwert.",
  "Die Angabe mit % ist der Prozentsatz.",
];

// pgrund-begriffe --------------------------------------------------------

interface BegCtx { key: string; u: string; uOne: string; ud: string; verb: string; verbOne: string; where: string; at: string; G: [number, number, number] }

const BEG_CTX: BegCtx[] = [
  { key: "bus", at: "In der Klasse 7b", u: "Kinder", uOne: "Kind", ud: "Kindern", verb: "fahren mit dem Bus", verbOne: "fährt mit dem Bus", where: "der Klasse 7b", G: [20, 32, 1] },
  { key: "verein", at: "Im Sportverein", u: "Mitglieder", uOne: "Mitglied", ud: "Mitgliedern", verb: "spielen Handball", verbOne: "spielt Handball", where: "des Sportvereins", G: [100, 600, 20] },
  { key: "umfrage", at: "Bei einer Umfrage", u: "Befragte", uOne: "Befragter", ud: "Befragten", verb: "nennen Schwimmen als Lieblingssport", verbOne: "nennt Schwimmen als Lieblingssport", where: "einer Umfrage", G: [50, 400, 10] },
  { key: "tombola", at: "Bei der Tombola", u: "Lose", uOne: "Los", ud: "Losen", verb: "sind Gewinne", verbOne: "ist ein Gewinn", where: "der Tombola", G: [100, 500, 50] },
  { key: "fahrrad", at: "Beim Fahrradcheck", u: "Fahrräder", uOne: "Fahrrad", ud: "Fahrrädern", verb: "haben eine kaputte Lampe", verbOne: "hat eine kaputte Lampe", where: "beim Fahrradcheck", G: [40, 200, 10] },
  { key: "aepfel", at: "In der Kiste", u: "Äpfel", uOne: "Apfel", ud: "Äpfeln", verb: "haben braune Stellen", verbOne: "hat braune Stellen", where: "der Kiste", G: [40, 120, 10] },
  { key: "schule", at: "An der Schule", u: "Kinder", uOne: "Kind", ud: "Kindern", verb: "kommen mit dem Fahrrad", verbOne: "kommt mit dem Fahrrad", where: "der Schule", G: [400, 1000, 50] },
  { key: "aufgaben", at: "Im Test", u: "Aufgaben", uOne: "Aufgabe", ud: "Aufgaben", verb: "löst Ole richtig", verbOne: "löst Ole richtig", where: "im Test", G: [20, 40, 2] },
];

interface Beg3 { key: string; make: (rng: Rng) => { sentence: string; G: string; W: string; P: string } }

const BEG3: Beg3[] = [
  {
    key: "pilze", make: (rng) => {
      const p = pick(rng, [10, 20]);
      const G = pick(rng, [500, 1000, 1500, 2000, 2500, 3000]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x g" : `${fmt(G)} g`;
      const Ws = unknown === "W" ? "x g" : `${fmt((G * p) / 100)} g`;
      return { sentence: `Aus ${Gs} frischen Pilzen werden ${Ws} Trockenpilze. Trockenpilze haben nur noch ${p} % der ursprünglichen Masse.`, G: `${Gs} frische Pilze`, W: `${Ws} Trockenpilze`, P: `${p} %` };
    },
  },
  {
    key: "rosinen", make: (rng) => {
      const G = pick(rng, [2, 4, 6, 8, 10, 12]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x kg" : `${G} kg`;
      const Ws = unknown === "W" ? "x g" : `${fmt(G * 250)} g`;
      const Ps = unknown === "P" ? "x %" : "25 %";
      return { sentence: `Beim Trocknen von ${Gs} Weintrauben entstehen ${Ws} Rosinen. Die Rosinen wiegen nur noch ${Ps} der Trauben.`, G: `${Gs} Weintrauben`, W: `${Ws} Rosinen`, P: Ps };
    },
  },
  {
    key: "taschengeld", make: (rng) => {
      const [a, b] = shuffle(rng, NAMES).slice(0, 2);
      const p = pick(rng, [120, 125, 150, 200]);
      const G = pick(rng, [12, 16, 20, 24, 28, 32, 40]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x €" : `${G} €`;
      const Ws = unknown === "W" ? "x €" : `${fmt((G * p) / 100)} €`;
      const Ps = unknown === "P" ? "x %" : `${p} %`;
      return { sentence: `${a} bekommt ${Ws} Taschengeld im Monat. Das sind ${Ps} von ${b}s Taschengeld, das ${Gs} beträgt.`, G: `${Gs} (${b})`, W: `${Ws} (${a})`, P: Ps };
    },
  },
  {
    key: "dorf", make: (rng) => {
      const p = pick(rng, [110, 120, 125, 150]);
      const G = pick(rng, [800, 1200, 1600, 2000, 2400, 3200]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x" : fmt(G);
      const Ws = unknown === "W" ? "x" : fmt((G * p) / 100);
      return { sentence: `Ein Dorf in der Heide hat heute ${Ws} Einwohner. Das sind ${p} % der Einwohnerzahl von vor 20 Jahren. Damals waren es ${Gs} Einwohner.`, G: `${Gs} Einwohner (früher)`, W: `${Ws} Einwohner (heute)`, P: `${p} %` };
    },
  },
  {
    key: "holz", make: (rng) => {
      const p = pick(rng, [60, 70, 80]);
      const G = pick(rng, [50, 100, 150, 200, 250]);
      const unknown = pick(rng, ["G", "W"]);
      const Gs = unknown === "G" ? "x kg" : `${G} kg`;
      const Ws = unknown === "W" ? "x kg" : `${fmt((G * p) / 100)} kg`;
      return { sentence: `Frisch geschlagenes Brennholz wiegt ${Gs}. Nach zwei Jahren Trocknen wiegt es nur noch ${Ws}, das sind ${p} % des Frischgewichts.`, G: `${Gs} (frisch)`, W: `${Ws} (getrocknet)`, P: `${p} %` };
    },
  },
  {
    key: "welpe", make: (rng) => {
      const p = pick(rng, [200, 300, 400, 250]);
      const G = pick(rng, [200, 300, 400, 500, 600]);
      const unknown = pick(rng, ["G", "W", "P"]);
      const Gs = unknown === "G" ? "x g" : `${G} g`;
      const Ws = unknown === "W" ? "x g" : `${fmt((G * p) / 100)} g`;
      const Ps = unknown === "P" ? "x %" : `${p} %`;
      return { sentence: `Ein Hundewelpe wog bei der Geburt ${Gs}. Nach drei Wochen wiegt er ${Ws}, das sind ${Ps} seines Geburtsgewichts.`, G: `${Gs} (Geburt)`, W: `${Ws} (nach drei Wochen)`, P: Ps };
    },
  },
];

function begriffe(level: Level, rng: Rng): Draft {
  let sentence: string;
  let items: { label: string; term: number }[];
  let context: string;
  let hidden = "";
  let strip: Content | null = null;
  if (level === 3) {
    const c = pick(rng, BEG3);
    hidden = c.key;
    const x = c.make(rng);
    sentence = x.sentence;
    items = [{ label: x.G, term: 0 }, { label: x.W, term: 1 }, { label: x.P, term: 2 }];
    context = "versteckt: " + c.key;
  } else {
    const c = pick(rng, BEG_CTX);
    const p = pick(rng, level === 1 ? [10, 20, 25, 50, 30, 40, 60, 75] : [15, 35, 45, 12, 8, 65, 70, 80, 5]);
    const opts: number[] = [];
    for (let G = c.G[0]; G <= c.G[1]; G += c.G[2]) if (isInt((G * p) / 100)) opts.push(G);
    const G = opts.length ? pick(rng, opts) : 100;
    const W = (G * p) / 100;
    const unknown = pick(rng, ["G", "W", "P"]);
    const Gs = unknown === "G" ? "x" : fmt(G);
    const Ws = unknown === "W" ? "x" : fmt(W);
    const Ps = unknown === "P" ? "x %" : `${p} %`;
    const one = W === 1 && unknown !== "W";
    const uTxt = one ? c.uOne : c.u;
    const verbTxt = one ? c.verbOne : c.verb;
    if (level === 1) {
      sentence = `${Ps} von ${Gs} ${c.ud} ${c.where} ${verbTxt}. ${one ? "Das ist" : "Das sind"} ${Ws} ${uTxt}.`;
    } else {
      sentence = pick(rng, [
        `${Ws} ${uTxt} ${c.where} ${verbTxt}. Das sind ${Ps} von allen ${Gs} ${c.ud}.`,
        `${c.at}: ${Ws} von ${Gs} ${c.ud} ${verbTxt}. Das sind ${Ps}.`,
      ]);
    }
    items = [{ label: `${Gs} ${c.u}`, term: 0 }, { label: `${Ws} ${uTxt}`, term: 1 }, { label: Ps, term: 2 }];
    context = "begriffe: " + c.key;
    if (unknown !== "P") strip = { t: "strip", labels: [Ps, `${100 - p} %`], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true };
  }
  const shown = shuffle(rng, items);
  const gIdx = items[0].label;
  return {
    context,
    intro: [text(sentence)],
    steps: [step(
      "Ordne jeder Angabe den passenden Begriff zu.",
      [matchM(shown.map((i) => i.label), BEGRIFFE, shown.map((i) => i.term), (term) => BEG_WHY[term]), ...(strip ? [strip] : [])],
      level !== 3 ? "Der Grundwert ist das Ganze (100 %). Der Prozentwert ist ein Teil davon."
        : hidden === "taschengeld" || hidden === "dorf" || hidden === "welpe" ? "Welche Größe ist das Ganze, also 100 %? Das ist der Grundwert – auch wenn er kleiner ist als der Prozentwert."
          : "Welche Größe ist das Ganze, also 100 %? Das ist der Grundwert – auch wenn er im Text versteckt ist (die ursprüngliche Masse).",
      `Das Ganze (100 %): ${gIdx} → Grundwert. Der Anteil davon ist der Prozentwert, die Angabe mit % der Prozentsatz. x steht für die gesuchte Größe.`,
    )],
  };
}


// pgrund-anteil-figur --------------------------------------------------------

const rowwise = (cols: number, rows: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out.push([x, y]);
  return out;
};

/** k zufällige Kästchen (nicht zusammenhängend, damit man zählen muss) */
const scattered = (rng: Rng, cols: number, rows: number, k: number) => shuffle(rng, rowwise(cols, rows)).slice(0, k);

function anteilFigur(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const k = draw(() => randInt(rng, 3, 97), (x) => x % 10 !== 0);
    const cells = rowwise(10, 10);
    if (rng() < 0.5) {
      const filled = rng() < 0.5 ? cells.slice(0, k) : cells.map(([x, y]) => [y, x] as [number, number]).slice(0, k);
      return {
        steps: [step(
          "Gib den gefärbten Anteil des Hunderterfeldes als Bruch mit dem Nenner 100 und in Prozent an.",
          [
            { t: "grid", cols: 10, rows: 10, filled },
            text(fr(fgap(k, [m(100 - k, "Das sind die weißen Kästchen. Gesucht ist der gefärbte Anteil.")]), 100), " = ", pgap(k, [m(100 - k, "Das ist der weiße Anteil. Gesucht ist der gefärbte.")])),
          ],
          "Eine volle Reihe hat 10 Kästchen. Wie viele von 100 Kästchen sind gefärbt?",
          `${k} von 100 Kästchen: ${k}/100 = ${k} %.`,
        )],
      };
    }
    const fullRows = Math.floor(k / 10);
    const singles = k % 10;
    const rowsTxt = fullRows === 1 ? "1 volle Reihe" : `${fullRows} volle Reihen`;
    const singlesTxt = singles === 1 ? "1 einzelnes Kästchen" : `${singles} einzelne`;
    return {
      steps: [step(
        `Färbe ${k} % des Hunderterfeldes.`,
        [{ t: "grid", cols: 10, rows: 10, shade: { gap: "shade", answer: k, cells } }],
        "Das Hunderterfeld hat 100 Kästchen. Wie viele Kästchen sind 1 %?",
        `1 % = 1 Kästchen, also ${k} % = ${k} Kästchen (${rowsTxt} und ${singlesTxt}).`,
      )],
    };
  }
  if (level === 2) {
    const [cols, rows] = pick(rng, [[5, 4], [4, 5], [10, 2], [5, 5], [8, 5], [10, 4], [5, 8]] as [number, number][]);
    const n = cols * rows;
    const e = 100 / n;
    const k = draw(() => randInt(rng, 1, n - 1), (x) => x * 2 !== n && x * 4 !== n);
    const p = r6(k * e);
    if (rng() < 0.55) {
      const red = reduce({ num: k, den: n });
      return {
        steps: [step(
          "Gib den gefärbten Anteil als vollständig gekürzten Bruch und in Prozent an.",
          [
            { t: "grid", cols, rows, filled: scattered(rng, cols, rows, k) },
            text("gefärbt: ", { frac: { num: fgap(red.num, [m(n - k, "Das sind die weißen Teile.")]), den: fgap(red.den, [m(100, "Die Figur hat keine 100 Teile. Zähle alle Teile.")]), reduce: "error" } }, " = ", pgap(p, [m(k, `${k} ist die Anzahl der gefärbten Teile. Wie viel Prozent sind das von ${n} Teilen?`), m(r6(100 - p), "Das ist der weiße Anteil.")])),
          ],
          `Zähle alle Teile und die gefärbten. Für die Prozent: Erweitere den Bruch auf den Nenner 100.`,
          `${k} von ${n} Teilen: ${k}/${n}${red.den !== n ? ` = ${red.num}/${red.den}` : ""} = ${nf(p)}/100 = ${pc(p)} (1 Teil = ${nf(e)} %).`,
        )],
      };
    }
    return {
      steps: [step(
        `Färbe ${pc(p)} der Figur.`,
        [{ t: "grid", cols, rows, shade: { gap: "shade", answer: k, cells: rowwise(cols, rows) } }],
        `Die Figur hat ${n} Teile. Wie viel Prozent ist ein Teil?`,
        `1 Teil = 100 % : ${n} = ${nf(e)} %. ${pc(p)} : ${nf(e)} % = ${k} Teile.`,
      )],
    };
  }
  const p = pick(rng, [25, 20, 50, 40, 75, 10, 120, 150, 125, 60, 30, 80]);
  const k = draw(() => pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24]), (x) => isInt((x * 100) / p) && (x * 100) / p <= 60 && (x * 100) / p >= 4);
  const whole = (k * 100) / p;
  const widths = [6, 5, 4, 3, 2].filter((w) => k % w === 0 && k / w <= 4);
  const w = widths.length ? widths[0] : k;
  return {
    context: "figur-ganzes",
    steps: [step(
      `Die gefärbte Figur ist ${pc(p)} eines Ganzen. Aus wie vielen Kästchen besteht das Ganze?`,
      [
        { t: "grid", cols: w, rows: k / w, filled: rowwise(w, k / w) },
        text("Das Ganze hat ", ngap(whole, "Kästchen", [
          m(r6((k * p) / 100), `Du hast ${pc(p)} von ${k} berechnet. Die ${k} Kästchen sind aber schon die ${pc(p)} – gesucht sind 100 %.`),
          m(k, `Die Figur zeigt ${pc(p)}, nicht das Ganze.`),
          m(r6(whole - k), "Das ist nur der Teil, der noch fehlt. Gesucht ist die ganze Figur (100 %)."),
        ]), "."),
      ],
      isInt(100 / p) ? `Wie oft passen ${pc(p)} in 100 %? So oft passt die Figur in das Ganze.` : `Rechne erst aus, wie viele Kästchen ${pc(gcd(p, 100))} sind. Wie oft passt das in 100 %?`,
      `${k} Kästchen ≙ ${pc(p)}. ${pc(gcd(p, 100))} ≙ ${nf((k * gcd(p, 100)) / p)} Kästchen, 100 % ≙ ${nf(whole)} Kästchen.`,
    )],
  };
}

// pgrund-bequeme-saetze ------------------------------------------------------

interface Bequem { p: number; label: Inline[]; text: string; num: number; den: number; dec?: number }

const BEQ: Record<string, Bequem> = {
  "50": { p: 50, label: ["50 %"], text: "50 %", num: 1, den: 2, dec: 0.5 },
  "25": { p: 25, label: ["25 %"], text: "25 %", num: 1, den: 4, dec: 0.25 },
  "10": { p: 10, label: ["10 %"], text: "10 %", num: 1, den: 10, dec: 0.1 },
  "20": { p: 20, label: ["20 %"], text: "20 %", num: 1, den: 5, dec: 0.2 },
  "75": { p: 75, label: ["75 %"], text: "75 %", num: 3, den: 4, dec: 0.75 },
  "1": { p: 1, label: ["1 %"], text: "1 %", num: 1, den: 100, dec: 0.01 },
  "5": { p: 5, label: ["5 %"], text: "5 %", num: 1, den: 20, dec: 0.05 },
  "33": { p: 100 / 3, label: [fr(1, 3, 33), " %"], text: "33⅓ %", num: 1, den: 3 },
  "66": { p: 200 / 3, label: [fr(2, 3, 66), " %"], text: "66⅔ %", num: 2, den: 3 },
  "12": { p: 12.5, label: ["12,5 %"], text: "12,5 %", num: 1, den: 8 },
  "37": { p: 37.5, label: ["37,5 %"], text: "37,5 %", num: 3, den: 8 },
};

const BEQ_UNITS: { u: string; key: string; base: number[] }[] = [
  { u: "€", key: "geld", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30] },
  { u: "kg", key: "masse", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "m", key: "laenge", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
  { u: "min", key: "zeit", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "km", key: "strecke", base: [1, 2, 3, 4, 5, 6, 8, 10, 12] },
  { u: "ml", key: "volumen", base: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
];

function bequemeSaetze(level: Level, rng: Rng): Draft {
  const rowsP = level === 1
    ? shuffle(rng, ["50", "25", "10"])
    : level === 2
      ? shuffle(rng, ["20", "75", "1"])
      : shuffle(rng, ["33", "66", "12"]);
  const decCol = level < 3;
  const rows: Inline[][][] = rowsP.map((key) => {
    const b = BEQ[key];
    const given = level === 3 ? (key === "33" || key === "66" ? 0 : pick(rng, [0, 1])) : pick(rng, [0, 1, 2]);
    const unreduced = level === 3 ? [] : [{ ...m(b.p, "Du hast nicht vollständig gekürzt. Teile Zähler und Nenner durch dieselbe Zahl."), row: 1 }];
    const percentCell: Inline[] = given === 0 ? b.label : [pgap(b.p, [{ ...m(b.num, "Der Zähler allein ist nicht der Prozentsatz. Erweitere den Bruch auf den Nenner 100."), row: 1 }])];
    const fracCell: Inline[] = given === 1 ? [fr(b.num, b.den)] : [fr(fgap(b.num, unreduced), fgap(b.den, level === 3 ? [] : [{ ...m(100, "Kürze vollständig."), row: 1 }]))];
    const row: Inline[][] = [level === 3 && given === 0 ? b.label : percentCell, fracCell];
    if (decCol) row.push(given === 2 ? [nf(b.dec!)] : [ngap(b.dec!, undefined, [{ ...m(b.p, "Als Dezimalzahl: Prozent heißt Hundertstel, also durch 100 teilen."), row: 1 }])]);
    return row;
  });
  const tableStep = step(
    level === 3 ? "Fülle die Tabelle aus. Kürze die Brüche vollständig." : "Fülle die Tabelle aus. Kürze die Brüche vollständig.",
    [{ t: "table", head: decCol ? [["Prozentsatz"], ["Bruch"], ["Dezimalzahl"]] : [["Prozentsatz"], ["Bruch"]], rows }],
    level === 3 ? "33⅓ % ist ein Drittel von 100 %. 12,5 % ist die Hälfte von 25 %. Vom Bruch zum Prozentsatz: Erweitere auf den Nenner 100 (oder 1000)." : "Vom Prozentsatz zum Bruch: Schreib $\\displaystyle \\frac{p}{100}$ und kürze. Vom Bruch zum Prozentsatz: Erweitere auf den Nenner 100.",
    `Bequeme Prozentsätze sind Brüche mit kleinem Nenner; ${rowsP.map((k) => `${BEQ[k].text} = ${BEQ[k].num}/${BEQ[k].den}${decCol ? ` = ${nf(BEQ[k].dec!)}` : ""}`).join(" | ")}`,
  );
  const key = pick(rng, rowsP);
  const b = BEQ[key];
  const unit = pick(rng, BEQ_UNITS);
  const G = level === 3
    ? b.den * pick(rng, [4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40]) * pick(rng, [1, 1, 10])
    : b.den * pick(rng, unit.base) * (b.den >= 20 ? 1 : pick(rng, [1, 1, 10]));
  const W = (G / b.den) * b.num;
  const calcStep = step(
    "Berechne im Kopf mit dem Bruch.",
    [text(...b.label, ` von ${fmt(G)} ${unit.u} = `, ngap(W, unit.u, [
      { ...m(r6(G / b.den), `Das ist erst 1/${b.den}. Du brauchst ${b.num}/${b.den}.`), row: 1 },
      { ...m(r6(G - W), `Das ist der Rest. Gesucht sind die ${b.text}.`), row: 1 },
    ]))],
    `${b.text} = ${b.num}/${b.den}. Teile durch ${b.den}${b.num > 1 ? ` und nimm mal ${b.num}` : ""}.`,
    b.num > 1
      ? `${b.text} = ${b.num}/${b.den}. ${fmt(G)} ${unit.u} : ${b.den} = ${nf(r6(G / b.den))} ${unit.u}, ${nf(r6(G / b.den))} ${unit.u} mal ${b.num} = ${nf(W)} ${unit.u}.`
      : `${b.text} von ${fmt(G)} ${unit.u} = ${fmt(G)} ${unit.u} : ${b.den} = ${nf(W)} ${unit.u}`,
  );
  return { context: "bequem: " + unit.key, steps: [tableStep, calcStep] };
}

// pgrund-ueberschlag ---------------------------------------------------------

const UEB_UNITS = ["€", "kg", "km", "m", "ha", "Punkte", "Einwohner", "ml"];

/** 4 Auswahlwerte: richtig + 3 verschiedene Ablenker (mit gezielter Rückmeldung) */
function estimateChoiceM(rng: Rng, correct: string, wrong: [string, string][]): Content {
  const seen = new Set<string>([correct]);
  const uniq = wrong.filter(([w]) => (seen.has(w) ? false : (seen.add(w), true))).slice(0, 3);
  return choiceM(rng, correct, uniq);
}

/** leicht verschobene „krumme“ Zahl in der Nähe von x (±1 … ±4 %) */
function wobble(rng: Rng, x: number, decimals: number): number {
  const f = 1 + (rng() < 0.5 ? -1 : 1) * (0.01 + rng() * 0.03);
  const y = x * f;
  const scaled = Math.round(y * 10 ** decimals);
  const r = scaled / 10 ** decimals;
  return r === x ? r + 1 / 10 ** Math.max(decimals, 0) * (x >= 10 ? 3 : 1) : r;
}

function ueberschlag(level: Level, rng: Rng): Draft {
  const u = pick(rng, UEB_UNITS);
  const q = (x: number) => (u === "€" ? `${nf(x)} €` : `${nf(x)} ${x === 1 && u === "Punkte" ? "Punkt" : u}`);
  const qD = (x: number) => (u === "€" ? `${nf(x)} €` : `${nf(x)} ${DAT[u] ?? u}`);
  /** Nachbar-Prozentsatz als typischer Rundungsfehler */
  const other = (p0: number) => pick(rng, [5, 10, 20, 25, 50, 75].filter((x) => x !== p0 && Math.abs(x - p0) <= 30));
  if (level === 1) {
    const p0 = pick(rng, [10, 20, 25, 50, 1, 5, 75]);
    const G0 = pick(rng, [200, 300, 400, 500, 600, 800, 1000, 1200, 2000, 4000]);
    const est = (G0 * p0) / 100;
    const p = p0 === 1 ? wobble(rng, 1, 2) : wobble(rng, p0, pick(rng, [1, 2]));
    const G = wobble(rng, G0, 0);
    // nur EIN Stellenwert-Ablenker (sonst ist die Lösung die Mitte einer ×10-Kette)
    // Stellenwert-Ablenker: in der Hälfte der Aufgaben zur Lösung, sonst zum falschen Prozentsatz – der ×10-Partner verrät nichts
    const big = rng() < 0.5;
    const onSol = rng() < 0.5;
    const oth = r6((G0 * other(p0)) / 100);
    const tenX = (v: number): string => q(big ? r6(v * 10) : r6(v / 10));
    const tenMsg = big ? "Stellenwert: Das ist 10-mal zu groß." : "Stellenwert: Das ist 10-mal zu klein.";
    const wrong: [string, string][] = [
      [q(oth), `Welcher bequeme Prozentsatz liegt am nächsten an ${pc(p)}?`],
      onSol ? [tenX(est), tenMsg] : [tenX(oth), "Prüfe zwei Dinge: den bequemen Prozentsatz und den Stellenwert."],
      [q(G0 - est), "Das ist ungefähr der Rest bis 100 %, nicht der gesuchte Anteil."],
      [q(est * 2), "Das ist doppelt so viel wie der gesuchte Anteil."],
      // Notnagel, falls oben Werte zusammenfallen
      [tenX(est), tenMsg],
    ];
    return {
      steps: [step(
        `Überschlage: ${pc(p)} von ${qD(G)} sind ungefähr …`,
        [estimateChoiceM(rng, q(est), wrong)],
        `Runde auf bequeme Werte: Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}, welche runde Zahl nahe bei ${q(G)}?`,
        `${pc(p)} ≈ ${p0} %, ${q(G)} ≈ ${q(G0)}. ${p0} % von ${qD(G0)} = ${q(est)}.`,
      )],
    };
  }
  if (level === 2) {
    const { p0, G0 } = draw(() => ({ p0: pick(rng, [10, 20, 25, 50, 75, 5, 40]), G0: pick(rng, [200, 400, 500, 600, 800, 1000, 2000]) }), (x) => (x.G0 * x.p0) / 100 >= 20);
    const W0 = (G0 * p0) / 100;
    const G = wobble(rng, G0, 0);
    const W = wobble(rng, W0, 0);
    const big0 = rng() < 0.5;
    const onSol = rng() < 0.5;
    const oth = other(p0);
    const tenP = (v: number): [string, string] => (big0 && v * 10 <= 100 ? [pc(v * 10), "Stellenwert: Das ist 10-mal zu groß."] : [pc(r6(v / 10)), "Stellenwert: Das ist 10-mal zu klein."]);
    const big = big0 && p0 * 10 <= 100;
    const wrong: [string, string][] = [
      [pc(oth), "Runde beide Werte und bilde den Bruch Teil durch Ganzes. Welcher bequeme Prozentsatz passt dazu?"],
      onSol ? tenP(p0) : [tenP(oth)[0], "Prüfe zwei Dinge: den bequemen Prozentsatz und den Stellenwert."],
      [pc(100 - p0), "Das ist ungefähr der Anteil des Rests."],
      [pc(Math.round(G0 / W0)), "Du hast das Ganze durch den Teil geteilt. Rechne Teil durch Ganzes."],
      [pc(p0 * 2), "Das ist doppelt so viel. Prüfe den Bruch Teil durch Ganzes."],
      big ? [pc(r6(p0 / 10)), "Stellenwert: Das ist 10-mal zu klein."] : [pc(p0 * 10), "Stellenwert: Das ist 10-mal zu groß."],
    ];
    return {
      steps: [step(
        `Überschlage: Wie viel Prozent sind ${q(W)} von ${qD(G)} ungefähr?`,
        [estimateChoiceM(rng, pc(p0), wrong)],
        `Runde beide Werte. Welcher bequeme Bruch passt zu ${q(W)} von ${qD(G)}?`,
        `${q(W)} ≈ ${q(W0)}, ${q(G)} ≈ ${q(G0)}. ${nf(W0)} von ${nf(G0)} = ${reduce({ num: W0, den: G0 }).num}/${reduce({ num: W0, den: G0 }).den} = ${p0} %.`,
      )],
    };
  }
  if (rng() < 0.3) {
    if (rng() < 0.5) {
      const p0 = pick(rng, [150, 125]);
      const G0 = p0 === 150 ? pick(rng, [200, 400, 600, 800, 1000]) : pick(rng, [400, 800, 1200]);
      const W0 = (G0 * p0) / 100;
      const p = wobble(rng, p0, 1);
      const W = wobble(rng, W0, 0);
      const wrong: [string, string][] = [
        [q(r6(W0)), "Das ist der gegebene Prozentwert. Bei mehr als 100 % ist der Grundwert kleiner als er."],
        [q(r6(W0 - G0)), "Das ist nur der Teil über 100 %. Gesucht ist der ganze Grundwert (100 %)."],
        [q(r6(W0 + G0)), "Du hast den Grundwert zum Prozentwert addiert."],
        [q(r6(G0 / 10)), "Stellenwert: Das ist 10-mal zu klein."],
        [q(r6(G0 * 10)), "Stellenwert: Das ist 10-mal zu groß."],
      ];
      return {
        steps: [step(
          `Überschlage: ${q(W)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
          [estimateChoiceM(rng, q(G0), wrong)],
          `Über 100 %: Der Prozentwert ist größer als der Grundwert. Zerlege ${pc(p0)} in 100 % und den Rest.`,
          p0 === 150
            ? `${pc(p)} ≈ 150 %, ${q(W)} ≈ ${q(W0)}. 150 % = 100 % + 50 %: 50 % ≙ ${q(W0 / 3)}, also 100 % ≙ ${q(G0)}.`
            : `${pc(p)} ≈ 125 %, ${q(W)} ≈ ${q(W0)}. 125 % = 100 % + 25 %: 25 % ≙ ${q(W0 / 5)}, also 100 % ≙ ${q(G0)}.`,
        )],
      };
    }
    const G0 = pick(rng, [400, 800, 1200, 2000]);
    const W0 = G0 / 200;
    const p = wobble(rng, 0.5, 2);
    const wrong: [string, string][] = [
      [q(r6(W0 * 100)), "0,5 % ist ein Zweihundertstel; 1 % wäre doppelt so viel."],
      [q(r6(W0 * 10)), "Das ist der zwanzigste Teil des Grundwerts."],
      [q(r6(G0 / 10)), "Stellenwert: Das ist 10-mal zu klein."],
      [q(r6(G0 * 10)), "Stellenwert: Das ist 10-mal zu groß."],
    ];
    return {
      steps: [step(
        `Überschlage: ${q(W0)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
        [estimateChoiceM(rng, q(G0), wrong)],
        `0,5 % ist ein Zweihundertstel: Wie oft passt 0,5 % in 100 %?`,
        `${pc(p)} ≈ 0,5 %, ${q(W0)}. 0,5 % passt zweihundertmal in 100 %, also 100 % ≙ ${q(G0)}.`,
      )],
    };
  }
  const { p0, G0 } = draw(() => ({ p0: pick(rng, [10, 20, 25, 50, 5, 75]), G0: pick(rng, [200, 300, 400, 500, 600, 800, 1000, 1200]) }), (x) => (x.G0 * x.p0) / 100 >= 20 && isInt((x.G0 * x.p0) / 100));
  const W0 = (G0 * p0) / 100;
  const p = wobble(rng, p0, pick(rng, [1, 2]));
  const W = wobble(rng, W0, 0);
  const big = rng() < 0.5;
  const onSol = rng() < 0.5;
  const tiny = rng() < 0.5; // „p % vom Prozentwert“ ist immer die kleinste Option – nur in der Hälfte der Aufgaben
  const oth = r6((W0 * 100) / other(p0));
  const okDec = (x: number) => maxDec(x, 1);
  // Partner des Stellenwert-Ablenkers: Lösung oder ein (darstellbarer) falscher Wert
  const base = onSol ? G0 : okDec(oth) ? oth : G0 + W0;
  const tenX = (v: number): string => q(big ? r6(v * 10) : r6(v / 10));
  const tenMsg = big ? "Stellenwert: Das ist 10-mal zu groß." : "Stellenwert: Das ist 10-mal zu klein.";
  const wrong: [string, string][] = ([
    [q(oth), `Welcher bequeme Prozentsatz liegt am nächsten an ${pc(p)}?`],
    tiny
      ? [q(r6((W0 * p0) / 100)), `Du hast den Prozentsatz vom Prozentwert berechnet. ${q(W)} sind schon der Teil – gesucht ist das Ganze (100 %).`]
      : [q(G0 + W0), `Du hast die ${pc(p0)} noch dazugezählt. ${q(W)} sind schon ein Teil des Grundwerts.`],
    [tenX(base), onSol ? tenMsg : "Prüfe zwei Dinge: den Rechenweg und den Stellenwert."],
    [q(r6(W0 * 2)), "Prüfe, wie oft der bequeme Prozentsatz in 100 % passt."],
    [q(r6((W0 * 100) / (p0 === 50 ? 25 : 50))), `Welcher bequeme Prozentsatz liegt am nächsten an ${pc(p)}?`],
    big ? [q(r6(G0 / 10)), "Stellenwert: Das ist 10-mal zu klein."] : [q(G0 * 10), "Stellenwert: Das ist 10-mal zu groß."],
  ] as [string, string][]).filter(([x]) => !x.includes(",") || x.split(",")[1].replace(/\D/g, "").length <= 1);
  return {
    steps: [step(
      `Überschlage: ${q(W)} sind ${pc(p)} des Grundwerts. Der Grundwert ist ungefähr …`,
      [estimateChoiceM(rng, q(G0), wrong)],
      p0 === 75 ? `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Drei Viertel: erst durch 3, dann mal 4.` : `Welcher bequeme Prozentsatz liegt nahe bei ${pc(p)}? Wie oft passt er in 100 %?`,
      p0 === 75
        ? `${pc(p)} ≈ 75 %, ${q(W)} ≈ ${q(W0)}. 75 % ≙ ${q(W0)}, also 25 % ≙ ${q(W0)} : 3 = ${q(W0 / 3)}. 100 % ≙ ${q(W0 / 3)} mal 4 = ${q(G0)}.`
        : `${pc(p)} ≈ ${p0} %, ${q(W)} ≈ ${q(W0)}. ${p0} % passen ${100 / p0}-mal in 100 %, also 100 % ≙ ${q(W0)} mal ${100 / p0} = ${q(G0)}.`,
    )],
  };
}

// pgrund-plausibel -----------------------------------------------------------

const PLAUS = ["könnte stimmen", "könnte nicht stimmen"];
const STIMMT = ["stimmt", "stimmt nicht"];

interface Stmt { s: string; ok: boolean; why: string }

const BEQ_P = [10, 20, 25, 50, 75];

function plausibel(level: Level, rng: Rng): Draft {
  const u = pick(rng, ["", " €", " kg", " m", " km", " l"]);
  const q = (x: number) => nf(x) + u;
  const krumm = () => draw(() => randInt(rng, 12, 88), (x) => x % 5 !== 0);
  /** richtig, bequemer Prozentsatz */
  const trueEasy = (): Stmt => {
    const p = pick(rng, BEQ_P);
    const G = pick(rng, [40, 60, 80, 120, 160, 200, 240, 360, 400]) * pick(rng, [1, 1, 10]);
    return { s: `${p} % von ${q(G)} sind ${q((G * p) / 100)}.`, ok: true, why: `${p} % von ${q(G)} = ${q((G * p) / 100)}` };
  };
  /** richtig, krummer Prozentsatz (genau berechnet) */
  const trueHard = (): Stmt => {
    const p = krumm();
    const G = draw(() => randInt(rng, 3, 90) * 10, (g) => isInt((g * p) / 100));
    const p0 = [10, 20, 25, 50, 75].reduce((best, x) => (Math.abs(x - p) < Math.abs(best - p) ? x : best), 10);
    return { s: `${p} % von ${q(G)} sind ${q((G * p) / 100)}.`, ok: true, why: level === 1 ? `${q((G * p) / 100)} ist kleiner als ${q(G)} – das passt zu ${p} %` : `Überschlag: ${p0} % von ${q(G)} = ${q((G * p0) / 100)} – ${q((G * p) / 100)} passt dazu` };
  };
  /** falsch: Prozentwert größer als Grundwert bei p < 100 % (krummer oder bequemer Prozentsatz) */
  const bigger = (easy: boolean): Stmt => {
    const p = easy ? pick(rng, BEQ_P) : krumm();
    const G = easy ? pick(rng, [40, 60, 80, 120, 160, 200, 240, 360, 400]) : randInt(rng, 120, 900);
    const W = randInt(rng, G + 10, Math.round(G * 1.4));
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, why: `${p} % sind weniger als 100 % – der Prozentwert muss kleiner als ${q(G)} sein` };
  };
  const offByEstimate = (): Stmt => {
    const p0 = pick(rng, [10, 25, 50, 75, 20]);
    const p = p0 + pick(rng, [-2, -1, 1, 2]);
    const G = randInt(rng, 20, 90) * 10;
    const exact = (G * p) / 100;
    const W = Math.round(exact * pick(rng, [0.4, 0.5, 1.8, 2.2, 2.5]));
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, why: `Überschlag: ${p0} % von ${q(G)} = ${q((G * p0) / 100)} – ${q(W)} liegt weit daneben` };
  };
  const over100True = (): Stmt => {
    const p = pick(rng, [110, 120, 125, 150, 200]);
    const G = pick(rng, [20, 40, 60, 80, 100, 120, 160]);
    const W = (G * p) / 100;
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: true, why: `${p} % = 100 % + ${p - 100} %: ${q(G)} + ${q(W - G)} = ${q(W)}` };
  };
  const over100False = (): Stmt => {
    const p = pick(rng, [110, 120, 150, 200]);
    const G = pick(rng, [20, 40, 50, 60, 80, 120]);
    if (rng() < 0.5) {
      const W = G - pick(rng, [2, 5, 10]);
      return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, why: `Bei mehr als 100 % muss der Prozentwert größer als ${q(G)} sein` };
    }
    const exact = (G * p) / 100;
    const W = exact + pick(rng, [-2, -1, 1, 2]);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, why: `${p} % = 100 % + ${p - 100} %: ${q(G)} + ${q(exact - G)} = ${q(exact)}, nicht ${q(W)}` };
  };
  const nearMiss = (): Stmt => {
    const p = pick(rng, [10, 25, 50, 20]);
    const G = draw(() => randInt(rng, 11, 99) * (p === 10 ? 1 : 4), (g) => isInt((g * p) / 100) || p === 10);
    const exact = r6((G * p) / 100);
    const W = exact + pick(rng, [-1, 1]);
    return { s: `${p} % von ${q(G)} sind ${q(W)}.`, ok: false, why: `${p} % von ${q(G)} sind genau ${q(exact)}` };
  };
  let makers: (() => Stmt)[];
  if (level === 1) {
    // Bequem und krumm kommen bei beiden Urteilen vor: Entscheidend ist nur „W größer als G?“
    const pool = [() => bigger(true), () => bigger(false), trueEasy, trueHard];
    makers = shuffle(rng, [...pool, pick(rng, pool)]).slice(0, 4);
  } else if (level === 2) makers = shuffle(rng, [offByEstimate, offByEstimate, trueHard, trueHard, pick(rng, [() => bigger(false), trueHard, offByEstimate])]).slice(0, 4);
  else makers = shuffle(rng, [over100True, over100False, nearMiss, pick(rng, [over100True, trueEasy, nearMiss, over100False])]);
  const stmts = makers.map((f) => f());
  if (new Set(stmts.map((s) => s.s)).size < stmts.length) return plausibel(level, rng);
  const opts = level === 3 ? STIMMT : PLAUS;
  return {
    steps: [step(
      level === 1 ? "Könnte die Aussage stimmen? Entscheide ohne genaues Rechnen." : level === 2 ? "Könnte die Aussage stimmen? Überschlage mit einem bequemen Prozentsatz." : "Stimmt die Aussage genau? Rechne mit bequemen Prozentsätzen nach.",
      [{ t: "table", head: [["Aussage"], ["Urteil"]], rows: stmts.map((s) => [[s.s], [selM(opts, s.ok ? 0 : 1, () => capitalize(s.why) + ".")]]) }],
      level === 1 ? "Ist der Prozentsatz kleiner als 100 %, dann ist der Prozentwert kleiner als der Grundwert." : level === 2 ? "Runde auf einen bequemen Prozentsatz (10 %, 25 %, 50 % …) und überschlage." : "Über 100 %: erst das Ganze, dann den Rest dazu (150 % = 100 % + 50 %). Bequeme Prozentsätze kannst du genau im Kopf ausrechnen.",
      stmts.map((s) => `${s.s} → ${s.ok ? opts[0] : opts[1]} (${s.why}).`).join(" | "),
    )],
  };
}

// pgrund-je-desto -------------------------------------------------------------

const GK = ["größer", "kleiner"];

function jeDesto(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = pick(rng, ["pW", "GW", "Gp"]);
    const dirWord = pick(rng, ["größer", "kleiner"]);
    const G = pick(rng, [100, 200, 300, 400, 500, 600, 800]);
    const p = pick(rng, [10, 20, 25, 50]);
    const u = pick(rng, ["€", "kg", "m", "Punkte"]);
    const q = (x: number) => `${nf(x)} ${u}`;
    const calc = (pp: number, gg: number) => `${pp} % von ${nf(gg)} ${DAT[u] ?? u} = ${q((pp * gg) / 100)}`;
    const p2 = p * 2;
    const G2 = G * 2;
    // Beispiele: gleiches G, verschiedene p · gleiches p, verschiedene G · gleiches W · alles verschieden
    const exPW = `${calc(p, G)}; ${calc(p2, G)}`;
    const exGW = `${calc(p, G)}; ${calc(p, G2)}`;
    const exGp = `${calc(p2, G)}; ${calc(p, G2)}`;
    const exMix = `${calc(p, G)}; ${calc(p2, G + 100)}`;
    let statement: string;
    let correct: string;
    if (kind === "pW") {
      statement = `Bei gleichem Grundwert gilt: Je ${dirWord} der Prozentsatz, desto ${dirWord} der Prozentwert.`;
      correct = exPW;
    } else if (kind === "GW") {
      statement = `Bei gleichem Prozentsatz gilt: Je ${dirWord} der Grundwert, desto ${dirWord} der Prozentwert.`;
      correct = exGW;
    } else {
      statement = `Bei gleichem Prozentwert gilt: Je ${dirWord} der Grundwert, desto ${dirWord === "größer" ? "kleiner" : "größer"} der Prozentsatz.`;
      correct = exGp;
    }
    const exWhy: [string, string][] = [
      [exPW, "In diesem Beispiel ist der Grundwert in beiden Rechnungen gleich."],
      [exGW, "In diesem Beispiel ist der Prozentsatz in beiden Rechnungen gleich."],
      [exGp, "In diesem Beispiel ist der Prozentwert in beiden Rechnungen gleich."],
      [exMix, "In diesem Beispiel ist keine Größe in beiden Rechnungen gleich."],
    ];
    const wrong = exWhy.filter(([e]) => e !== correct);
    return {
      steps: [step(
        "Welches Zahlenbeispiel passt zu der Aussage?",
        [text({ bold: statement }), choiceM(rng, correct, wrong)],
        "Welche Größe bleibt in der Aussage gleich? Suche das Beispiel, in dem genau diese Größe in beiden Rechnungen gleich ist.",
        `${kind === "pW" ? "Gleicher Grundwert" : kind === "GW" ? "Gleicher Prozentsatz" : "Gleicher Prozentwert"}: ${correct}.`,
      )],
    };
  }
  if (level === 1 || rng() < 0.3) {
    // gleicher Grundwert, verschiedene Prozentsätze (Stufe 2 gelegentlich: gleicher Prozentsatz, verschiedene Grundwerte)
    const variant = level === 1 ? "pW" : "GW";
    if (variant === "pW") {
      const item = pick(rng, [
        { key: "jacke", t: (G: number, a: number, b: number) => `Eine Jacke kostet in zwei Läden ${G} €. Laden A gibt ${a} % Rabatt, Laden B gibt ${b} % Rabatt.`, u: "€", what: "Rabatt in Euro" },
        { key: "tablet", t: (G: number, a: number, b: number) => `Ein Tablet kostet ${G} €. Im Onlineshop gibt es ${a} % Rabatt, im Laden ${b} %.`, u: "€", what: "Rabatt in Euro" },
        { key: "test", t: (G: number, a: number, b: number) => `Im Test gibt es ${G} Punkte. Mia erreicht ${a} %, Ole ${b} %.`, u: "Punkte", what: "Punktzahl" },
        { key: "saft", t: (G: number, a: number, b: number) => `Zwei Getränke haben je ${G} ml. Getränk A besteht zu ${a} % aus Saft, Getränk B zu ${b} %.`, u: "ml", what: "Saftmenge" },
      ]);
      const [a, b] = draw(() => [pick(rng, [10, 20, 25, 30, 40, 50]), pick(rng, [10, 20, 25, 30, 40, 50])], ([x, y]) => x !== y);
      const G = pick(rng, item.u === "ml" ? [200, 300, 400, 500, 1000] : item.u === "Punkte" ? [20, 40, 60, 80] : [80, 120, 160, 200, 240, 400, 600]);
      const wa = (G * a) / 100;
      const wb = (G * b) / 100;
      const dir = pick(rng, [0, 1]);
      const bigP = dir === 0 ? "größer" : "kleiner";
      return {
        context: "je-desto: " + item.key,
        intro: [text(item.t(G, a, b))],
        steps: [step(
          "Berechne beide Prozentwerte und vervollständige den Satz.",
          [
            text(`${a} % von ${nf(G)} ${item.u} = `, ngap(wa, item.u)),
            text(`${b} % von ${nf(G)} ${item.u} = `, ngap(wb, item.u)),
            text(`Bei gleichem Grundwert gilt: Je ${bigP} der Prozentsatz, desto `, selM(GK, dir, () => "Vergleiche deine beiden Ergebnisse: Gehört zum größeren Prozentsatz der größere oder der kleinere Prozentwert?"), " der Prozentwert."),
          ],
          "Beide Rechnungen haben denselben Grundwert. Vergleiche: größerer Prozentsatz – größerer oder kleinerer Prozentwert?",
          `${a} % → ${nf(wa)} ${item.u}, ${b} % → ${nf(wb)} ${item.u}. Mehr Prozent vom selben Ganzen sind mehr: je ${bigP} p %, desto ${bigP} W.`,
        )],
      };
    }
    const p = pick(rng, [10, 20, 25, 50]);
    const [G1, G2] = draw(() => [pick(rng, [40, 80, 120, 160, 200, 240, 400]), pick(rng, [40, 80, 120, 160, 200, 240, 400])], ([x, y]) => x !== y);
    const dir = pick(rng, [0, 1]);
    const word = dir === 0 ? "größer" : "kleiner";
    return {
      context: "je-desto: gleicher-p",
      intro: [text(`Zwei Fahrräder werden beide um ${p} % billiger. Fahrrad A kostet vorher ${G1} €, Fahrrad B ${G2} €.`)],
      steps: [step(
        "Berechne beide Prozentwerte und vervollständige den Satz.",
        [
          text(`${p} % von ${G1} € = `, ngap((G1 * p) / 100, "€")),
          text(`${p} % von ${G2} € = `, ngap((G2 * p) / 100, "€")),
          text(`Bei gleichem Prozentsatz gilt: Je ${word} der Grundwert, desto `, selM(GK, dir, () => "Vergleiche deine beiden Ergebnisse: Gehört zum größeren Grundwert der größere oder der kleinere Prozentwert?"), " der Prozentwert."),
        ],
        "Derselbe Prozentsatz von einem größeren Ganzen – ist das mehr oder weniger?",
        `${p} % von ${G1} € = ${nf((G1 * p) / 100)} €, von ${G2} € = ${nf((G2 * p) / 100)} €: je ${word} G, desto ${word} W.`,
      )],
    };
  }
  // Stufe 2: gleicher Prozentwert, verschiedene Grundwerte → umgekehrt
  const item = pick(rng, [
    { key: "klassen", u: "Kinder", t: (W: number, G1: number, G2: number) => `In der 7a (${G1} Kinder) und in der 7b (${G2} Kinder) spielen je ${W} Kinder ein Instrument.`, a: "7a", b: "7b" },
    { key: "vereine", u: "Mitglieder", t: (W: number, G1: number, G2: number) => `Der Schachverein hat ${G1} Mitglieder, der Tennisverein ${G2}. In beiden Vereinen sind ${W} Mitglieder jünger als 14.`, a: "Schachverein", b: "Tennisverein" },
    { key: "tests", u: "Punkte", t: (W: number, G1: number, G2: number) => `Tim hat im Mathetest (${G1} Punkte) und im Englischtest (${G2} Punkte) jeweils ${W} Punkte.`, a: "Mathetest", b: "Englischtest" },
    { key: "beete", u: "m²", t: (W: number, G1: number, G2: number) => `Der Schulgarten A ist ${G1} m² groß, Garten B ${G2} m². In beiden wachsen auf ${W} m² Kartoffeln.`, a: "Garten A", b: "Garten B" },
  ]);
  const opts: [number, number, number][] = [];
  const sizes = item.key === "klassen" ? [20, 24, 25, 28, 30, 32] : [10, 20, 25, 40, 50];
  for (const W of [2, 3, 4, 5, 6, 7, 8, 10, 12]) for (const G1 of sizes) for (const G2 of sizes) {
    if (G1 !== G2 && W < Math.min(G1, G2) && maxDec((W * 100) / G1, 1) && maxDec((W * 100) / G2, 1)) opts.push([W, G1, G2]);
  }
  const [W, G1, G2] = pick(rng, opts);
  const scale = item.key === "beete" ? 10 : item.key === "vereine" ? pick(rng, [2, 4]) : 1;
  const w = W * scale, g1 = G1 * scale, g2 = G2 * scale;
  const dir = pick(rng, [0, 1]);
  const word = dir === 0 ? "größer" : "kleiner";
  return {
    context: "je-desto: " + item.key,
    intro: [text(item.t(w, g1, g2))],
    steps: [step(
      "Berechne beide Prozentsätze, vervollständige den Satz und begründe ihn.",
      [
        text(`${item.a}: ${w} von ${g1} = `, pgap((w * 100) / g1)),
        text(`${item.b}: ${w} von ${g2} = `, pgap((w * 100) / g2)),
        text(`Bei gleichem Prozentwert gilt: Je ${word} der Grundwert, desto `, selM(GK, 1 - dir, () => "Vergleiche deine beiden Prozentsätze: Gehört zum größeren Grundwert der größere oder der kleinere Prozentsatz?"), " der Prozentsatz."),
        text("Warum?"),
        choiceM(rng, "Weil derselbe Teil in einem größeren Ganzen ein kleinerer Anteil ist.", [
          ["Weil mit dem Grundwert auch der Prozentwert wächst.", "Der Prozentwert ist in beiden Rechnungen derselbe."],
          ["Weil größere Zahlen immer größere Anteile ergeben.", "Der Anteil hängt davon ab, wie groß das Ganze ist."],
        ]),
      ],
      "Derselbe Teil von einem größeren Ganzen – ist das ein größerer oder kleinerer Anteil?",
      `${w} von ${g1} = ${nf((w * 100) / g1)} %, ${w} von ${g2} = ${nf((w * 100) / g2)} %. Je ${word} G, desto ${word === "größer" ? "kleiner" : "größer"} p %: Derselbe Teil ist in einem größeren Ganzen ein kleinerer Anteil.`,
    )],
  };
}

// ===========================================================================
// 2.2 Prozentwert
// ===========================================================================

/** Einheiten ohne Dativ-Problem („von 80 kg“) */
const PLAIN_UNITS = ["kg", "€", "m", "km", "g", "ml", "min", "t", "ha", "l"];

interface Conv { big: string; small: string; f: number; key: string }
const CONV: Conv[] = [
  { big: "h", small: "min", f: 60, key: "zeit" },
  { big: "kg", small: "g", f: 1000, key: "masse" },
  { big: "km", small: "m", f: 1000, key: "laenge" },
  { big: "m", small: "cm", f: 100, key: "laenge2" },
  { big: "€", small: "ct", f: 100, key: "geld" },
  { big: "t", small: "kg", f: 1000, key: "masse2" },
  { big: "l", small: "ml", f: 1000, key: "volumen" },
];

/** Größe mit Einheit (Geld mit zwei Nachkommastellen, falls nötig) */
const qu = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)) : `${nf(x)} ${u}`);

// prozentwert-dreisatz -------------------------------------------------------

function prozentwertDreisatz(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.4) {
    const c = pick(rng, CONV);
    const { G, p, Gs } = draw(() => {
      const Gb = pick(rng, [1, 2, 3, 4, 5, 6, 8]);
      const pp = pick(rng, [1.5, 2.5, 12.5, 7.5, 0.5, 4, 15, 25, 35, 45]);
      return { G: Gb, p: pp, Gs: Gb * c.f };
    }, (x) => maxDec((x.Gs * x.p) / 100, 2) && maxDec(x.Gs / 100, 2));
    const one = r6(Gs / 100);
    const W = r6((Gs * p) / 100);
    const convMsg = c.f === 60 ? "Eine Stunde hat sechzig Minuten." : c.f === 100 ? (c.small === "ct" ? "Ein Euro hat einhundert Cent." : "Zwischen diesen Längeneinheiten stehen zwei Nullen.") : "Zwischen diesen Einheiten stehen drei Nullen.";
    return {
      steps: [step(
        `Berechne ${pc(p)} von ${G} ${c.big} in ${c.small} mit dem Dreisatz.`,
        [dreisatz(["Prozent", "Wert"], [
          { left: ["100 %"], right: [`${G} ${c.big} = `, ngap(Gs, c.small, [m(G * (c.f === 60 ? 100 : c.f === 1000 ? 100 : 1000), convMsg)])] },
          { left: ["1 %"], right: [ngap(one, c.small)], op: [": 100"] },
          { left: [pc(p)], right: [ngap(W, c.small, [m(r6((G * p) / 100), `Das Ergebnis soll in ${c.small} sein, nicht in ${c.big}.`), m(r6(Gs / p), `Du hast den Grundwert durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`)])], op: [`· ${nf(p)}`] },
        ])],
        `Rechne zuerst ${G} ${c.big} in ${c.small} um. Wie viele ${c.small} hat 1 ${c.big}? Dann wie immer: durch 100, mal ${nf(p)}.`,
        `${G} ${c.big} = ${fmt(Gs)} ${c.small}; 1 % ≙ ${nf(one)} ${c.small}; ${pc(p)} ≙ ${nf(one)} ${c.small} · ${nf(p)} = ${nf(W)} ${c.small}`,
      )],
    };
  }
  const u = pick(rng, PLAIN_UNITS);
  let G: number;
  let p: number;
  if (level === 1) {
    G = pick(rng, [100, 200, 300]);
    p = draw(() => randInt(rng, 2, 98), (x) => x !== 50);
  } else if (level === 2) {
    ({ G, p } = draw(() => ({ G: pick(rng, [120, 150, 160, 180, 240, 250, 320, 360, 450, 480, 520, 640, 750, 850, 1200, 1500]), p: randInt(rng, 3, 95) }), (x) => x.p % 10 !== 0 && maxDec((x.G * x.p) / 100, 2)));
  } else {
    ({ G, p } = draw(() => ({ G: pick(rng, [20, 40, 60, 80, 120, 200, 240, 300, 400, 600, 800, 1200]), p: pick(rng, [1.5, 2.5, 11.5, 12.5, 0.5, 4.5, 7.5, 3.5, 0.8, 1.2]) }), (x) => maxDec((x.G * x.p) / 100, 2)));
  }
  const one = r6(G / 100);
  const W = r6((G * p) / 100);
  const Gtxt = qu(G, u);
  const oneMist = [m(G, "Teile den Grundwert durch 100: 1 % ist der hundertste Teil."), m(r6(G / 10), "Das ist der zehnte Teil. Für 1 % teilst du durch 100.")];
  const wMist = [m(r6(G / p), `Rechne den 1-%-Wert mal ${nf(p)}, nicht ${fmt(G)} geteilt durch ${nf(p)}.`), m(r6(G - W), `Das ist der Rest. Gesucht sind ${pc(p)}.`), m(one, "Das ist erst 1 %.")];
  const r0: DsRow = { left: ["100 %"], right: [Gtxt] };
  const expl = `100 % ≙ ${Gtxt}; 1 % ≙ ${Gtxt} : 100 = ${qu(one, u)}; ${pc(p)} ≙ ${qu(one, u)} · ${nf(p)} = ${qu(W, u)}`;
  if (level === 1) {
    return {
      steps: [
        step(
          `Berechne ${pc(p)} von ${Gtxt} mit dem Dreisatz. Beginne mit 1 %.`,
          [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist)], op: [": ", ngap(100, undefined, [m(p, "Um von 100 % auf 1 % zu kommen, teilst du durch 100.")], 3)] }])],
          "Von 100 % auf 1 %: Durch welche Zahl teilst du? Dasselbe machst du auf der rechten Seite.",
          `100 % ≙ ${Gtxt}; 1 % ≙ ${Gtxt} : 100 = ${qu(one, u)}.`,
        ),
        step(
          `Rechne jetzt von 1 % auf ${pc(p)}.`,
          [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [qu(one, u)], op: [": 100"] }, { left: [pc(p)], right: [ngap(W, u, wMist)], op: ["· ", ngap(p, undefined, [m(100, `Von 1 % auf ${pc(p)} nimmst du mal ${p}.`)], 3)] }])],
          `Von 1 % auf ${pc(p)}: Mit welcher Zahl multiplizierst du?`,
          expl,
        ),
      ],
    };
  }
  return {
    steps: [step(
      `Berechne ${pc(p)} von ${Gtxt} mit dem Dreisatz.`,
      [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist)], op: [": 100"] }, { left: [pc(p)], right: [ngap(W, u, wMist)], op: [`· ${nf(p)}`] }]), ...(level === 3 ? whyItem(rng, "Warum ist der Zwischenschritt über 1 % hier geschickt? ", "Weil 1 % der hundertste Teil des Grundwerts ist und man daraus mit dem Prozentsatz den Prozentwert erhält.", [
        ["Weil 1 % immer schon der gesuchte Prozentwert ist.", "1 % ist nur der Zwischenschritt; gesucht ist ein anderer Prozentsatz."],
        ["Weil man dann nicht runden muss.", "Gerundet wird erst am Ende; der Zwischenschritt bleibt derselbe."],
      ]) : [])],
      level === 3 ? `Auch mit Komma: erst 1 % (durch 100), dann mal ${nf(p)}.` : "Erst 1 % (durch 100), dann mal den Prozentsatz.",
      expl,
    )],
  };
}

// prozentwert-kopf -----------------------------------------------------------

interface KopfP { p: number; label: Inline[]; div: number; tip: string; how: (G: number, u: string) => string; extra?: (G: number) => Mistake[] }

const KOPF: Record<number, KopfP> = {
  10: { p: 10, label: ["10 %"], div: 10, tip: "10 % = ein Zehntel.", how: (G, u) => `10 % = ein Zehntel: ${qu(G, u)} : 10`, extra: (G) => [m(G / 20, "Das ist der zwanzigste Teil. 10 % ist doppelt so viel.")] },
  25: { p: 25, label: ["25 %"], div: 4, tip: "25 % = ein Viertel.", how: (G, u) => `25 % = ein Viertel: ${qu(G, u)} : 4`, extra: (G) => [m(G / 2, "Das ist die Hälfte. 25 % ist ein Viertel.")] },
  50: { p: 50, label: ["50 %"], div: 2, tip: "50 % = die Hälfte.", how: (G, u) => `50 % = die Hälfte: ${qu(G, u)} : 2`, extra: (G) => [m(G / 4, "Das ist ein Viertel. 50 % ist die Hälfte.")] },
  5: { p: 5, label: ["5 %"], div: 20, tip: "5 % = die Hälfte von 10 %.", how: (G, u) => `5 % = die Hälfte von 10 %: ${qu(G / 10, u)} : 2`, extra: (G) => [m(G / 10, "Das ist der zehnte Teil. 5 % ist die Hälfte davon.")] },
  15: { p: 15, label: ["15 %"], div: 20, tip: "15 % = 10 % + 5 %.", how: (G, u) => `15 % = 10 % + 5 %: ${qu(G / 10, u)} + ${qu(G / 20, u)}`, extra: (G) => [m(G / 10, "Das sind erst 10 %. Es fehlen noch 5 %."), m(G / 20, "Das sind nur 5 %. Nimm noch 10 % dazu.")] },
  30: { p: 30, label: ["30 %"], div: 10, tip: "30 % = 3 · 10 %.", how: (G, u) => `30 % = 3 · 10 %: 3 · ${qu(G / 10, u)}`, extra: (G) => [m(G / 10, "Das sind erst 10 %. 30 % sind dreimal so viel."), m(G / 3, "30 % ist nicht dasselbe wie ein Drittel.")] },
  75: { p: 75, label: ["75 %"], div: 4, tip: "75 % = 50 % + 25 %.", how: (G, u) => `75 % = 50 % + 25 %: ${qu(G / 2, u)} + ${qu(G / 4, u)}`, extra: (G) => [m(G / 4, "Das ist ein Viertel des Ganzen. 75 % sind drei Viertel.")] },
  1: { p: 1, label: ["1 %"], div: 100, tip: "1 % = ein Hundertstel.", how: (G, u) => `1 % = ein Hundertstel: ${qu(G, u)} : 100`, extra: (G) => [m(G / 10, "Das ist der zehnte Teil, nicht der hundertste.")] },
  2.5: { p: 2.5, label: ["2,5 %"], div: 40, tip: "2,5 % = ein Viertel von 10 %.", how: (G, u) => `2,5 % = 10 % : 4: ${qu(G / 10, u)} : 4`, extra: (G) => [m(G / 4, "Das ist ein Viertel des Ganzen. 2,5 % ist ein Viertel von 10 %."), m(G / 10, "Das ist der zehnte Teil. 2,5 % ist ein Viertel davon.")] },
  110: { p: 110, label: ["110 %"], div: 10, tip: "110 % = 100 % + 10 %.", how: (G, u) => `110 % = 100 % + 10 %: ${qu(G, u)} + ${qu(G / 10, u)}`, extra: (G) => [m(G / 10, "Das sind nur die 10 % zusätzlich. 110 % = 100 % + 10 %."), m(G - G / 10, "110 % ist mehr als das Ganze – das Ergebnis muss größer als der Grundwert sein.")] },
  150: { p: 150, label: ["150 %"], div: 2, tip: "150 % = 100 % + 50 %.", how: (G, u) => `150 % = 100 % + 50 %: ${qu(G, u)} + ${qu(G / 2, u)}`, extra: (G) => [m(G / 2, "Das sind nur 50 %. 150 % = 100 % + 50 %."), m(G + 50, "Du hast 50 addiert. 50 % von G ist die Hälfte von G.")] },
};

function prozentwertKopf(level: Level, rng: Rng): Draft {
  const set = level === 1 ? [10, 25, 50] : level === 2 ? [5, 15, 30, 75] : [1, 2.5, 110, 150];
  const [p1, p2] = shuffle(rng, set);
  const items = [p1, p2].map((p) => {
    const k = KOPF[p];
    const u = pick(rng, PLAIN_UNITS.filter((x) => x !== "t"));
    const G = draw(() => k.div * randInt(rng, 1, level === 3 ? 30 : 20) * pick(rng, [1, 1, 10]), (g) => g >= 20 && maxDec((g * p) / 100, level === 3 ? 1 : 0) && (u !== "€" || maxDec((g * p) / 100, 2)));
    const W = r6((G * p) / 100);
    return { k, u, G, W };
  });
  return {
    steps: [step(
      "Berechne im Kopf.",
      [...items.map(({ k, u, G, W }) => text(...k.label, ` von ${qu(G, u)} = `, ngap(W, u, [...(k.extra?.(G) ?? []).map((x) => ({ ...m(r6(x.value), x.message), row: 1 })), { ...m(r6(G - W), `Das ist der Rest. Gesucht sind ${pc(k.p)}.`), row: 1 }]))),
      ...(level === 3 ? whyItem(rng, "Warum ist das Zerlegen in bequeme Prozentsätze geschickt? ", "Weil man bequeme Brüche wie 10 % im Kopf teilen kann und den gesuchten Anteil daraus zusammensetzt.", [
        ["Weil man dann jeden Prozentsatz ohne Zwischenschritt ausrechnen kann.", "Zerlegt wird gerade deshalb, weil man die Teile leicht im Kopf rechnen kann."],
        ["Weil dabei gerundet werden muss.", "Beim Zerlegen in bequeme Brüche muss nicht gerundet werden."],
      ]) : [])],
      items.map(({ k }) => k.tip).join(" "),
      `Bequeme Prozentsätze kann man aus Zehnerbrüchen zusammensetzen; ${items.map(({ k, u, G, W }) => `${k.how(G, u)} = ${qu(W, u)}`).join(" | ")}`,
    )],
  };
}

// prozentwert-sachaufgabe ----------------------------------------------------

interface RestCtx { key: string; u: string; G: number[]; t: (G: string, a: number, b: number) => string; q: string; a: [string, string]; others: string }

const REST_CTX: RestCtx[] = [
  { key: "schulweg", u: "Kinder", G: [80, 100, 120, 140, 160, 180, 200], t: (G, a, b) => `Von den ${G} Kindern des 7. Jahrgangs kommen ${a} % mit dem Bus und ${b} % mit dem Fahrrad. Der Rest geht zu Fuß.`, q: "Wie viele Kinder gehen zu Fuß?", a: ["Zu Fuß gehen ", "."], others: "Bus und Fahrrad" },
  { key: "lieblingsfach", u: "Jugendliche", G: [60, 80, 120, 150, 200, 240, 300], t: (G, a, b) => `Bei einer Umfrage unter ${G} Jugendlichen nennen ${a} % Sport und ${b} % Kunst als Lieblingsfach. Alle anderen nennen Mathe.`, q: "Wie viele nennen Mathe?", a: ["Mathe nennen ", "."], others: "Sport und Kunst" },
  { key: "taschengeld", u: "€", G: [20, 25, 30, 40, 50, 60], t: (G, a, b) => `Ida bekommt ${G} € Taschengeld im Monat. Sie gibt ${a} % für Kino und ${b} % für Snacks aus. Den Rest spart sie.`, q: "Wie viel Euro spart Ida?", a: ["Ida spart ", "."], others: "Kino und Snacks" },
  { key: "garten", u: "m²", G: [200, 250, 300, 400, 500, 600, 800], t: (G, a, b) => `Ein Garten ist ${G} m² groß. ${b} % davon sind eine Terrasse, ${a} % sind Beete. Der Rest ist Rasen.`, q: "Wie groß ist die Rasenfläche?", a: ["Der Rasen ist ", " groß."], others: "Terrasse und Beete" },
  { key: "speicher", u: "GB", G: [64, 128, 256], t: (G, a, b) => `Emils Handy hat ${G} GB Speicher. Fotos belegen ${a} %, Apps ${b} %. Der Rest ist frei.`, q: "Wie viel Speicher ist noch frei?", a: ["Frei sind noch ", "."], others: "Fotos und Apps" },
  { key: "test", u: "Punkte", G: [40, 50, 60, 80, 100], t: (G, a, b) => `Im Englischtest gibt es ${G} Punkte: ${a} % für den Hörteil, ${b} % für den Leseteil, den Rest für das Schreiben.`, q: "Wie viele Punkte gibt es für das Schreiben?", a: ["Für das Schreiben gibt es ", "."], others: "Hören und Lesen" },
];

interface RoundCtx { key: string; u: string; G: [number, number]; pt: [number, number]; t: (G: string, p: string) => string; q: string; a: [string, string] }

const ROUND_CTX: RoundCtx[] = [
  { key: "stadt", pt: [120, 250], u: "Einwohner", G: [18000, 95000], t: (G, p) => `Eine Stadt im Emsland hat ${G} Einwohner. ${p} davon sind jünger als 18 Jahre.`, q: "Wie viele Einwohner sind jünger als 18?", a: ["Jünger als 18 sind etwa ", "."] },
  { key: "wald", pt: [150, 400], u: "km²", G: [900, 3200], t: (G, p) => `Ein Landkreis ist ${G} km² groß. ${p} der Fläche sind Wald.`, q: "Wie viel km² Wald sind das?", a: ["Wald wächst auf etwa ", "."] },
  { key: "stadion", pt: [250, 480], u: "Plätze", G: [15000, 50000], t: (G, p) => `Ein Stadion hat ${G} Plätze. Beim letzten Spiel waren ${p} der Plätze besetzt.`, q: "Wie viele Plätze waren besetzt?", a: ["Besetzt waren etwa ", "."] },
  { key: "radweg", pt: [50, 400], u: "km", G: [180, 950], t: (G, p) => `Ein Radfernweg ist ${G} km lang. ${p} der Strecke führen durch Wald.`, q: "Wie viele Kilometer führen durch Wald?", a: ["Durch Wald führen etwa ", "."] },
  { key: "strom", pt: [50, 150], u: "kWh", G: [2100, 4800], t: (G, p) => `Familie Krüger verbraucht im Jahr ${G} kWh Strom. Auf den Kühlschrank entfallen ${p}.`, q: "Wie viele kWh verbraucht der Kühlschrank?", a: ["Der Kühlschrank verbraucht etwa ", "."] },
  { key: "schule", pt: [100, 480], u: "Kinder", G: [650, 1600], t: (G, p) => `Eine Gesamtschule hat ${G} Schülerinnen und Schüler. ${p} davon kommen mit dem Bus.`, q: "Wie viele kommen mit dem Bus?", a: ["Mit dem Bus kommen etwa ", "."] },
];

function prozentwertSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, ROUND_CTX);
    const G = draw(() => randInt(rng, c.G[0], c.G[1]), (g) => g % 10 !== 0);
    const pt = draw(() => randInt(rng, 3, 480), (x) => x % 10 !== 0 && x % 5 !== 0 && x >= c.pt[0] && x <= c.pt[1]);
    const p = pt / 10;
    const exact = (G * pt) / 1000;
    const W = roundDiv(G * pt, 1000);
    const fl = Math.floor(exact);
    return {
      context: "runden: " + c.key,
      intro: [text(c.t(fmt(G), pc(p)))],
      steps: [step(
        `${c.q} Runde auf eine ganze Zahl.`,
        [text(c.a[0], ngap(W, c.u, [
          { value: r6(exact), message: "Richtig gerechnet – jetzt noch auf eine ganze Zahl runden.", remark: true },
          ...(fl !== W ? [m(fl, "Schau auf die erste Stelle nach dem Komma: Ab 5 wird aufgerundet.")] : []),
          m(r6((G / p)), `Rechne ${fmt(G)} : 100 · ${nf(p)}, nicht durch ${nf(p)}.`),
          m(G - W, `Das ist der Rest. Gesucht sind die ${pc(p)}.`),
        ], 6), c.a[1])],
        "Was ist das Ganze (100 %)? Rechne 1 % und dann den Prozentsatz. Runde erst am Schluss.",
        `${fmt(G)} : 100 · ${nf(p)} = ${nf(exact)} ≈ ${fmt(W)} ${c.u}`,
      )],
    };
  }
  if (level === 2 && rng() < 0.5) {
    const c = pick(rng, REST_CTX);
    const { G, a, b } = draw(() => {
      const a0 = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45]);
      const b0 = pick(rng, [5, 10, 15, 20, 25, 30]);
      return { G: pick(rng, c.G), a: a0, b: b0 };
    }, (x) => x.a + x.b <= 85 && x.a !== x.b && (["Kinder", "Jugendliche", "Punkte"].includes(c.u) ? isInt((x.G * x.a) / 100) && isInt((x.G * x.b) / 100) : maxDec((x.G * x.a) / 100, 2) && maxDec((x.G * x.b) / 100, 2)));
    const rest = 100 - a - b;
    const W = r6((G * rest) / 100);
    const Wa = r6((G * a) / 100);
    const Wb = r6((G * b) / 100);
    return {
      context: "rest: " + c.key,
      intro: [text(c.t(qn(G, c.u), a, b))],
      steps: [step(
        c.q,
        [text(c.a[0], ngap(W, c.u, [
          m(r6(Wa + Wb), `Das sind ${c.others} zusammen. Gesucht ist der Rest.`),
          m(rest, `${rest} % ist der Prozentsatz des Rests. Berechne noch ${rest} % von ${qd(G, c.u)}.`),
          m(G - a - b, "Du hast Prozentsätze von einer Anzahl abgezogen. Rechne erst den Prozentsatz des Rests aus."),
        ]), c.a[1]), { t: "strip", labels: [`${a} %`, `${b} %`, `${rest} %`], values: [a, b, rest], colors: ["blue", "coral", "green"], showValues: false, scale: true }],
        `Welcher Prozentsatz bleibt für den Rest? Alle zusammen sind 100 %.`,
        `Rest: 100 % − ${a} % − ${b} % = ${rest} %; ${rest} % von ${qd(G, c.u)} = ${qu(W, c.u)}`,
      )],
    };
  }
  const ps = level === 1 ? [10, 20, 25, 50, 5, 30, 40, 60, 75] : [12, 15, 35, 45, 65, 8, 16, 24, 36, 85, 64, 18];
  const { ctx, p, G, W, N } = pickPGW(rng, ps, 1);
  const Gtxt = qn(G, ctx.u);
  const answer = text(ctx.aW(N)[0], ngap(W, ctx.u, wMistakes(G, p, W)), ctx.aW(N)[1]);
  const expl = `G = ${qu(G, ctx.u)}, p % = ${pc(p)}: ${nf(G)} : 100 · ${nf(p)} = ${qu(W, ctx.u)}`;
  if (level === 1) {
    return {
      context: "prozentwert: " + ctx.key,
      intro: [text(ctx.w(Gtxt, nf(p), N))],
      steps: [
        step(
          "Gib den Grundwert und den Prozentsatz an.",
          [text("Grundwert G = ", ngap(G, ctx.u, [m(W, "Das ist der gesuchte Teil. Der Grundwert ist das Ganze.")])), text("Prozentsatz p % = ", pgap(p))],
          "Der Grundwert ist das Ganze, also 100 %. Der Prozentsatz steht mit dem %-Zeichen im Text.",
          `Das Ganze ist ${qu(G, ctx.u)} (100 %), davon ${pc(p)}.`,
        ),
        step(ctx.qW(N), [answer, { t: "strip", labels: [pc(p), pc(100 - p)], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true }], "Rechne erst 1 % (durch 100), dann mal den Prozentsatz – oder nutze einen bequemen Bruch.", expl),
      ],
    };
  }
  return {
    context: "prozentwert: " + ctx.key,
    intro: [text(ctx.w(Gtxt, nf(p), N))],
    steps: [step(ctx.qW(N), [answer, { t: "strip", labels: [pc(p), pc(100 - p)], values: [p, 100 - p], colors: ["green", "gray"], showValues: false, scale: true }], "Was ist das Ganze (100 %)? Rechne 1 % und dann den Prozentsatz.", expl)],
  };
}

// prozentwert-mehrere --------------------------------------------------------

interface MehrCtx { key: string; u: string; G: number[]; groups: string[]; t: (G: string) => string; head: string }

const MEHR_CTX: MehrCtx[] = [
  { key: "schulweg", u: "Kinder", G: [80, 100, 120, 140, 160, 180, 200, 240], groups: ["Bus", "Fahrrad", "zu Fuß", "Auto"], t: (G) => `Die ${G} Kinder des 7. Jahrgangs wurden gefragt, wie sie zur Schule kommen.`, head: "Anzahl" },
  { key: "sport", u: "Jugendliche", G: [60, 80, 120, 150, 200, 240, 300, 400], groups: ["Fußball", "Schwimmen", "Tanzen", "Basketball"], t: (G) => `${G} Jugendliche haben ihren Lieblingssport genannt (jeder genau einen).`, head: "Anzahl" },
  { key: "wahl", u: "Stimmen", G: [200, 300, 400, 500, 600, 800], groups: ["Aylin", "Jonte", "Maja", "Luca"], t: (G) => `Bei der Wahl zur Schülersprecherin oder zum Schülersprecher wurden ${G} gültige Stimmen abgegeben.`, head: "Stimmen" },
  { key: "pause", u: "Stück", G: [200, 240, 300, 400, 500, 600], groups: ["Brötchen", "Brezeln", "Obstbecher", "Müsliriegel"], t: (G) => `Beim Pausenverkauf wurden in einer Woche ${G} Snacks verkauft.`, head: "Stück" },
  { key: "taschengeld", u: "€", G: [20, 24, 30, 36, 40, 50, 60], groups: ["Kino", "Snacks", "Sparen", "Handy"], t: (G) => `Noah bekommt ${G} € Taschengeld im Monat und teilt es so auf:`, head: "Betrag" },
  { key: "hausaufgaben", u: "min", G: [120, 150, 180, 240, 300], groups: ["Mathe", "Deutsch", "Englisch", "Biologie"], t: (G) => `Lina hat diese Woche ${G} Minuten Hausaufgaben gemacht. So verteilt sich die Zeit:`, head: "Zeit" },
];

const AG_NAMES = ["Chor", "Robotik", "Schach", "Theater", "Fußball", "Schulgarten"];

function prozentwertMehrere(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const G = pick(rng, [40, 60, 80, 100, 120, 140, 160, 200]);
    const ags = shuffle(rng, AG_NAMES).slice(0, 4);
    const multi = rng() < 0.65;
    const ps = draw(() => ags.map(() => pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50])), (xs) => {
      const sum = xs.reduce((a, x) => a + x, 0);
      return (multi ? sum > 105 : sum === 100) && xs.every((x) => isInt((G * x) / 100)) && new Set(xs).size >= 3;
    });
    const sum = ps.reduce((s, x) => s + x, 0);
    const reasons = ["Manche Kinder besuchen mehr als eine AG und werden mehrfach gezählt.", "Jedes Kind wurde genau einmal gezählt.", "Bei der Umfrage wurde falsch gerechnet.", "Einige Kinder besuchen gar keine AG."];
    return {
      context: "ag: " + (multi ? "mehrfach" : "einfach"),
      intro: [text(multi ? `An einer Umfrage zu den AGs nehmen ${G} Kinder teil. Jedes Kind nennt alle AGs, die es besucht.` : `An einer Umfrage zur Lieblings-AG nehmen ${G} Kinder teil. Jedes Kind nennt genau eine AG.`)],
      steps: [
        step(
          "Berechne die Anzahl der Kinder je AG und die Summe der Prozentsätze.",
          [{
            t: "table", head: [["AG"], ["Anteil"], ["Anzahl"]],
            rows: [...ags.map((a, i) => [[a], [pc(ps[i])], [ngap((G * ps[i]) / 100, undefined, [m(r6(G / ps[i]), `Rechne ${G} : 100 · ${ps[i]}.`)])]]), [["zusammen"], [pgap(sum, multi ? [m(100, "Addiere die Prozentsätze wirklich – hier kommt nicht 100 % heraus.")] : [])], [""]]],
          }],
          "Rechne jeweils 1 % (durch 100) und dann mal den Prozentsatz. Addiere am Ende die Prozentsätze.",
          ags.map((a, i) => `${a}: ${ps[i]} % von ${G} = ${(G * ps[i]) / 100}`).join(" | ") + ` | zusammen ${sum} %`,
        ),
        step(
          `Die Anteile ergeben zusammen ${sum} %. Welche Begründung passt?`,
          [multi
            ? choiceM(rng, reasons[0], [
              [reasons[1], "Dann ergäben die Anteile zusammen genau 100 %."],
              [reasons[2], "Rechne nach: Die Anteile stimmen. Wie oft darf ein Kind bei dieser Umfrage genannt werden?"],
              [reasons[3], "Kinder ohne AG machen die Summe kleiner als 100 %, nicht größer."],
            ])
            : choiceM(rng, reasons[1], [
              [reasons[0], "Mehrfach gezählt passt nur, wenn die Summe über 100 % liegt."],
              [reasons[2], "Die Summe ist genau 100 % – hier wurde nichts falsch gerechnet."],
              [reasons[3], "Dann läge die Summe unter 100 %."],
            ])],
          "Wie oft darf ein Kind bei dieser Umfrage gezählt werden?",
          multi ? `Ein Kind kann in mehreren AGs sein und wird dann mehrfach gezählt. Deshalb ergeben die Anteile ${sum} %.` : "Jedes Kind nennt genau eine AG – alle Anteile zusammen sind das Ganze, also 100 %.",
        ),
      ],
    };
  }
  const c = pick(rng, MEHR_CTX);
  const n = level === 1 ? 3 : pick(rng, [3, 4]);
  const groups = c.groups.slice(0, n);
  const { G, ps } = draw(() => {
    const g = pick(rng, c.G);
    const xs: number[] = [];
    let left = 100;
    for (let i = 0; i < n - 1; i++) {
      const x = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter((v) => v <= left - 5 * (n - 1 - i)));
      xs.push(x);
      left -= x;
    }
    xs.push(left);
    return { G: g, ps: xs };
  }, (x) => x.ps.every((pp) => pp >= 5 && (c.u === "€" ? maxDec((x.G * pp) / 100, 2) : isInt((x.G * pp) / 100))) && new Set(x.ps).size === n);
  const restIdx = level === 2 ? n - 1 : -1;
  const counts = ps.map((pp) => r6((G * pp) / 100));
  const rows: Inline[][][] = groups.map((g, i) => [
    [g],
    i === restIdx ? [pgap(ps[i], [m(100, "Das ist das Ganze. Wie viel Prozent bleiben für den Rest?")])] : [pc(ps[i])],
    [ngap(counts[i], c.u === "€" ? "€" : c.u === "min" ? "min" : undefined, [m(r6(G / ps[i]), `Rechne ${qu(G, c.u)} : 100 · ${ps[i]}.`), m(ps[i], `${ps[i]} ist der Prozentsatz. Berechne ${ps[i]} % von ${qd(G, c.u)}.`)])],
  ]);
  rows.push([["zusammen"], ["100 %"], [ngap(G, c.u === "€" ? "€" : c.u === "min" ? "min" : undefined)]]);
  return {
    context: "mehrere: " + c.key,
    intro: [text(c.t(qn(G, c.u)))],
    steps: [step(
      level === 1 ? "Berechne die Werte für jede Gruppe und prüfe mit der Summe." : "Berechne den fehlenden Prozentsatz und alle Werte.",
      [{ t: "table", head: [[""], ["Anteil"], [c.head]], rows }],
      level === 1 ? "Rechne jeweils 1 % (durch 100) und dann mal den Prozentsatz. Alle Werte zusammen ergeben das Ganze." : "Alle Anteile zusammen sind 100 %. Rechne den fehlenden Prozentsatz aus, dann die Werte.",
      (restIdx >= 0 ? `${groups[restIdx]}: 100 % − ${ps.slice(0, -1).join(" % − ")} % = ${ps[restIdx]} %. ` : "") + groups.map((g, i) => `${g}: ${ps[i]} % von ${qd(G, c.u)} = ${qu(counts[i], c.u)}`).join(" | "),
    )],
  };
}

// ===========================================================================
// 2.3 Grundwert
// ===========================================================================

// grundwert-dreisatz ---------------------------------------------------------

function grundwertDreisatz(level: Level, rng: Rng): Draft {
  const u = pick(rng, [...PLAIN_UNITS, "s"]);
  let p: number;
  let one: number;
  if (level === 1) {
    p = pick(rng, [10, 20, 25, 50]);
    one = randInt(rng, 2, 25) * pick(rng, [1, 1, 10]);
  } else if (level === 2) {
    p = pick(rng, [12, 16, 30, 60, 15, 40, 35, 8, 24, 45, 6, 18]);
    one = draw(() => randInt(rng, 2, 40) * pick(rng, [1, 1, 5]) / pick(rng, [1, 1, 2]), (x) => x < 400);
  } else {
    p = pick(rng, [110, 120, 140, 125, 150, 12.5, 0.25, 2.5, 0.5, 1.5, 7.5]);
    one = draw(() => randInt(rng, 1, 40) * pick(rng, [1, 2, 4]) / pick(rng, [1, 2]), (x) => maxDec(x * p, 2));
  }
  const W = r6(one * p);
  const G = r6(one * 100);
  const Wtxt = qu(W, u);
  const oneMist = [m(r6((W * p) / 100), `Du hast ${pc(p)} von ${Wtxt} berechnet. Hier ist ${Wtxt} schon der Anteil – teile durch ${nf(p)}.`), m(r6(W / 100), `Links stehen ${pc(p)}, nicht 100 %. Teile durch ${nf(p)}.`)];
  const gMist = gMistakes(W, p, G);
  const r0: DsRow = { left: [pc(p)], right: [Wtxt] };
  const expl = `${pc(p)} ≙ ${Wtxt}; 1 % ≙ ${Wtxt} : ${nf(p)} = ${qu(one, u)}; 100 % ≙ ${qu(one, u)} · 100 = ${qu(G, u)}`;
  if (level === 1) {
    return {
      steps: [
        step(
          `${Wtxt} sind ${pc(p)} des Grundwerts. Berechne mit dem Dreisatz zuerst 1 %.`,
          [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist.map((x) => ({ ...x, row: 1 })))], op: [": ", ngap(p, undefined, [{ ...m(100, `Links stehen ${pc(p)}. Um auf 1 % zu kommen, teilst du durch den Prozentsatz.`), row: 1 }], 3)] }])],
          `Von ${pc(p)} auf 1 %: Durch welche Zahl teilst du? Dasselbe rechts.`,
          `${pc(p)} ≙ ${Wtxt}; 1 % ≙ ${Wtxt} : ${p} = ${qu(one, u)}.`,
        ),
        step(
          "Rechne jetzt von 1 % auf 100 %.",
          [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [qu(one, u)], op: [`: ${p}`] }, { left: ["100 %"], right: [ngap(G, u, gMist.map((x) => ({ ...x, row: 2 })))], op: ["· ", ngap(100, undefined, [{ ...m(p, "Von 1 % auf 100 % nimmst du mal 100."), row: 2 }], 3)] }])],
          "Von 1 % auf 100 %: Mit welcher Zahl multiplizierst du?",
          expl,
        ),
      ],
    };
  }
  return {
    steps: [step(
      `${Wtxt} sind ${pc(p)} des Grundwerts. Berechne den Grundwert mit dem Dreisatz.`,
      [dreisatz(["Prozent", "Wert"], [r0, { left: ["1 %"], right: [ngap(one, u, oneMist.map((x) => ({ ...x, row: 1 })))], op: [`: ${nf(p)}`] }, { left: ["100 %"], right: [ngap(G, u, gMist.map((x) => ({ ...x, row: 2 })))], op: ["· 100"] }]), ...(level === 3 ? whyItem(rng, "Warum rechnet man zuerst 1 % aus? ", "Weil man von 1 % mit dem Prozentsatz auf den gegebenen Prozentwert und mit 100 auf den Grundwert kommt.", [
        ["Weil 1 % bereits der gesuchte Grundwert ist.", "1 % ist nur der Zwischenschritt; gesucht sind 100 %."],
        ["Weil man dann nicht teilen muss.", "Der Weg führt über das Teilen auf 1 % und das Vervielfachen auf 100 %."],
      ]) : [])],
      level === 3 ? (p > 100 ? "Über 100 %: Der Grundwert ist kleiner als der gegebene Wert. Rechne trotzdem erst 1 %." : "Auch mit Komma: erst durch den Prozentsatz teilen (1 %), dann mal 100.") : "Erst durch den Prozentsatz teilen (1 %), dann mal 100.",
      expl,
    )],
  };
}

// grundwert-kopf -------------------------------------------------------------

interface GKopf { key: string; label: Inline[]; text: string; toG: (W: number) => number; okW: (W: number) => boolean; how: string; mist: (W: number) => Mistake[] }

const GKOPF: Record<string, GKopf> = {
  "50": { key: "50", label: ["50 %"], text: "50 %", toG: (W) => W * 2, okW: () => true, how: "50 % ist die Hälfte – das Ganze ist doppelt so viel", mist: (W) => [m(W / 2, "Du hast halbiert. Die 50 % sind schon die Hälfte – das Ganze ist das Doppelte.")] },
  "10": { key: "10", label: ["10 %"], text: "10 %", toG: (W) => W * 10, okW: () => true, how: "10 % ist ein Zehntel – das Ganze ist 10-mal so viel", mist: (W) => [m(W / 10, "Du hast durch 10 geteilt. 10 % sind schon ein Zehntel – das Ganze ist 10-mal so viel.")] },
  "25": { key: "25", label: ["25 %"], text: "25 %", toG: (W) => W * 4, okW: () => true, how: "25 % ist ein Viertel – das Ganze ist 4-mal so viel", mist: (W) => [m(W / 4, "Du hast durch 4 geteilt. Die 25 % sind schon ein Viertel – das Ganze ist 4-mal so viel."), m(W * 2, "Das wären 50 %. 25 % passen viermal in 100 %.")] },
  "20": { key: "20", label: ["20 %"], text: "20 %", toG: (W) => W * 5, okW: () => true, how: "20 % ist ein Fünftel – das Ganze ist 5-mal so viel", mist: (W) => [m(W / 5, "Die 20 % sind schon ein Fünftel – das Ganze ist 5-mal so viel."), m(W * 2, "20 % passen fünfmal in 100 %, nicht zweimal.")] },
  "75": { key: "75", label: ["75 %"], text: "75 %", toG: (W) => (W / 3) * 4, okW: (W) => W % 3 === 0, how: "75 % sind drei Viertel: erst durch 3 (ein Viertel), dann mal 4", mist: (W) => [m(W * 4, "75 % sind drei Viertel, nicht ein Viertel. Teile erst durch 3."), m(W / 3, "Das ist erst ein Viertel (25 %). Nimm es mal 4.")] },
  "33": { key: "33", label: [fr(1, 3, 33), " %"], text: "33⅓ %", toG: (W) => W * 3, okW: () => true, how: "33⅓ % ist ein Drittel – das Ganze ist 3-mal so viel", mist: (W) => mr(W / 3, "33⅓ % sind schon ein Drittel – das Ganze ist 3-mal so viel.") },
  "66": { key: "66", label: [fr(2, 3, 66), " %"], text: "66⅔ %", toG: (W) => (W / 2) * 3, okW: (W) => W % 2 === 0, how: "66⅔ % sind zwei Drittel: erst durch 2 (ein Drittel), dann mal 3", mist: (W) => [m(W * 3, "66⅔ % sind zwei Drittel. Teile erst durch 2, dann mal 3."), m(W / 2, "Das ist erst ein Drittel. Nimm es mal 3.")] },
  "200": { key: "200", label: ["200 %"], text: "200 %", toG: (W) => W / 2, okW: (W) => W % 2 === 0, how: "200 % ist das Doppelte – das Ganze ist die Hälfte", mist: (W) => [m(W * 2, "200 % sind schon doppelt so viel wie das Ganze. Das Ganze ist also kleiner: die Hälfte.")] },
};

const HINT_G: Record<string, string> = {
  "50": "50 % sind die Hälfte des Ganzen.", "10": "10 % sind ein Zehntel des Ganzen.", "25": "25 % sind ein Viertel des Ganzen.",
  "20": "20 % sind ein Fünftel des Ganzen.", "75": "75 % sind drei Viertel: Wie viel ist dann ein Viertel?", "33": "33⅓ % sind ein Drittel des Ganzen.",
  "66": "66⅔ % sind zwei Drittel: Wie viel ist dann ein Drittel?", "200": "200 % sind das Doppelte des Ganzen.",
};

function grundwertKopf(level: Level, rng: Rng): Draft {
  const set = level === 1 ? ["50", "10"] : level === 2 ? shuffle(rng, ["25", "20", "75"]).slice(0, 2) : shuffle(rng, ["33", "66", "200"]).slice(0, 2);
  const items = shuffle(rng, set).map((key) => {
    const k = GKOPF[key];
    const u = pick(rng, PLAIN_UNITS.filter((x) => x !== "t"));
    const W = draw(() => randInt(rng, 2, 60) * pick(rng, [1, 1, 1, 5]), (w) => k.okW(w));
    return { k, u, W, G: k.toG(W) };
  });
  return {
    steps: [step(
      "Bestimme den Grundwert (100 %) im Kopf.",
      [...items.map(({ k, u, W, G }) => text(...k.label, ` ≙ ${qu(W, u)}  →  100 % ≙ `, ngap(G, u, [...k.mist(W).map((x) => ({ ...x, row: 1 })), { ...m(r6((W * (Number(k.key) || 33)) / 100), "Du hast den Prozentwert berechnet. Gesucht ist das Ganze."), row: 1 }]))), ...(level === 3 ? whyItem(rng, "Warum hilft der Blick auf die bequemen Brüche hier? ", "Weil man aus einem bekannten Bruch des Ganzen durch Vervielfachen auf 100 % schließt.", [
        ["Weil der Prozentwert schon das Ganze ist.", "Der Prozentwert ist nur ein Teil; gesucht sind 100 %."],
        ["Weil man dann nur addieren muss.", "Der Weg führt über das Vervielfachen des bekannten Teils."],
      ]) : [])],
      items.map(({ k }) => HINT_G[k.key]).join(" "),
      `Bequeme Prozentsätze sind Brüche des Ganzen; ${items.map(({ k, u, W, G }) => `${k.text} ≙ ${qu(W, u)}: ${k.how} → ${qu(G, u)}`).join(" | ")}`,
    )],
  };
}

// grundwert-sachaufgabe ------------------------------------------------------

interface ChangeItem { key: string; name: string; nom: string; pr: string; min: number; max: number }

const SALE_ITEMS: ChangeItem[] = [
  { key: "rucksack", name: "Ein Rucksack", nom: "der Rucksack", pr: "er", min: 30, max: 90 },
  { key: "sneaker", name: "Ein Paar Sneaker", nom: "das Paar Sneaker", pr: "es", min: 50, max: 140 },
  { key: "fahrrad", name: "Ein Fahrrad", nom: "das Fahrrad", pr: "es", min: 250, max: 900 },
  { key: "kopfhoerer", name: "Ein Kopfhörer", nom: "der Kopfhörer", pr: "er", min: 40, max: 200 },
  { key: "jacke", name: "Eine Winterjacke", nom: "die Winterjacke", pr: "sie", min: 60, max: 220 },
  { key: "zelt", name: "Ein Zelt", nom: "das Zelt", pr: "es", min: 80, max: 300 },
  { key: "gitarre", name: "Eine Gitarre", nom: "die Gitarre", pr: "sie", min: 90, max: 400 },
];

const RISE_ITEMS: { key: string; t: (p: string, w: string) => string; q: string; a: [string, string]; min: number; max: number }[] = [
  { key: "handy", t: (p, w) => `Der Handyvertrag wird um ${p} teurer. Das sind ${w} mehr im Monat.`, q: "Wie viel hat der Vertrag bisher im Monat gekostet?", a: ["Bisher kostete der Vertrag ", " im Monat."], min: 8, max: 30 },
  { key: "streaming", t: (p, w) => `Ein Musik-Abo wird um ${p} teurer. Das sind ${w} mehr im Monat.`, q: "Wie viel hat das Abo bisher gekostet?", a: ["Bisher kostete das Abo ", " im Monat."], min: 8, max: 18 },
  { key: "verein", t: (p, w) => `Der Jahresbeitrag im Turnverein steigt um ${p}. Das sind ${w} mehr.`, q: "Wie hoch war der Beitrag bisher?", a: ["Bisher betrug der Beitrag ", "."], min: 60, max: 240 },
  { key: "busticket", t: (p, w) => `Die Schülermonatskarte wird um ${p} teurer. Sie kostet jetzt ${w} mehr.`, q: "Wie viel hat die Karte bisher gekostet?", a: ["Bisher kostete die Karte ", "."], min: 25, max: 60 },
  { key: "kino", t: (p, w) => `Der Eintritt ins Kino steigt um ${p}. Das sind ${w} mehr.`, q: "Wie viel hat der Eintritt bisher gekostet?", a: ["Bisher kostete der Eintritt ", "."], min: 7, max: 14 },
];

/** Preis in Cent, sodass p % davon ganze Cent sind */
function priceFor(rng: Rng, minEur: number, maxEur: number, p: number, cents = true): number {
  return draw(() => {
    const base = randInt(rng, minEur, maxEur) * 100;
    return cents && rng() < 0.5 ? base + pick(rng, [50, 90, 95, 99, 20, 40, 60, 80]) : base;
  }, (c) => isInt((c * p) / 100));
}

function grundwertSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = pick(rng, ["noch", "um", "rise"]);
    if (kind === "rise") {
      const c = pick(rng, RISE_ITEMS);
      const p = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15]);
      const G = priceFor(rng, c.min, c.max, p);
      const W = (G * p) / 100;
      return {
        context: "erhoehung: " + c.key,
        intro: [text(c.t(pc(p), eur2(W)))],
        steps: [step(c.q, [text(c.a[0], egap(G, [mc(G + W, "Das ist schon der neue Preis. Gesucht ist der alte Preis."), mc((W * p) / 100, `${eur2(W)} ist schon der Prozentwert (die ${pc(p)}). Gesucht ist das Ganze.`), mc(W * p, `Rechne ${eur2(W)} : ${p} · 100.`)]), c.a[1])],
          `Die Erhöhung (${eur2(W)}) sind ${pc(p)} vom alten Preis. Was sind dann 100 %?`,
          `${pc(p)} ≙ ${eur2(W)}; 1 % ≙ ${eurAny(W / p)}; 100 % ≙ ${eur2(G)}`)],
      };
    }
    const it = pick(rng, SALE_ITEMS);
    const off = pick(rng, [20, 25, 30, 40, 50, 55, 60, 65, 70]);
    const keep = 100 - off;
    const G = priceFor(rng, it.min, it.max, keep, false);
    const W = (G * keep) / 100;
    const intro = kind === "noch"
      ? `${it.name} kostet im Schlussverkauf nur noch ${keep} % des alten Preises, also ${eur2(W)}.`
      : `${it.name} wird im Schlussverkauf um ${off} % reduziert und kostet jetzt ${eur2(W)}.`;
    return {
      context: "rabatt: " + it.key,
      intro: [text(intro)],
      steps: [step(
        `Wie viel hat ${it.nom} vorher gekostet?`,
        [text("Alter Preis: ", egap(G, [
          mc(Math.round(W + (W * off) / 100), `Du hast ${off} % vom neuen Preis addiert. Der Rabatt wurde aber vom alten Preis berechnet.`),
          mc(Math.round((W * 100) / off), `Der neue Preis entspricht nicht ${off} %, sondern ${keep} % des alten Preises.`),
          mc(Math.round((W * keep) / 100), `${eur2(W)} sind schon ${keep} %. Gesucht ist der ganze alte Preis.`),
        ]))],
        kind === "noch" ? `${eur2(W)} ≙ ${keep} %. Rechne 1 % und dann 100 %.` : `Wie viel Prozent des alten Preises zahlt man noch? 100 % − ${off} % …`,
        `${kind === "um" ? `100 % − ${off} % = ${keep} %; ` : ""}${keep} % ≙ ${eur2(W)}; 1 % ≙ ${eurAny(W / keep)}; 100 % ≙ ${eur2(G)}`,
      )],
    };
  }
  const ps = level === 1 ? [10, 20, 25, 50] : [12, 15, 30, 35, 40, 60, 75, 8, 16, 45, 5, 64];
  const { ctx, p, G, W, N } = pickPGW(rng, ps, level === 2 ? 0 : 1);
  const Wtxt = qn(W, ctx.u);
  const answer = text(ctx.aG[0], ngap(G, ctx.u, gMistakes(W, p, G)), ctx.aG[1]);
  const expl = ctx.count || !maxDec(W / p, 2)
    ? `${qu(W, ctx.u)} ≙ ${pc(p)}; 100 % ≙ ${nf(W)} : ${nf(p)} · 100 = ${qu(G, ctx.u)}`
    : `${qu(W, ctx.u)} ≙ ${pc(p)}; 1 % ≙ ${qu(r6(W / p), ctx.u)}; 100 % ≙ ${qu(G, ctx.u)}`;
  if (level === 1) {
    return {
      context: "grundwert: " + ctx.key,
      intro: [text(ctx.g(Wtxt, nf(p), N))],
      steps: [
        (() => {
          const items = shuffle(rng, [{ l: qu(W, ctx.u), r: 1 }, { l: pc(p), r: 2 }, { l: "gesuchte Zahl x", r: 0 }]);
          return step(
            "Ordne die Angaben den Begriffen zu.",
            [matchM(items.map((i) => i.l), BEGRIFFE, items.map((i) => i.r), (term) => BEG_WHY[term])],
            "Der Grundwert ist das Ganze (100 %), der Prozentwert ein Teil davon.",
            `${qu(W, ctx.u)} sind ${pc(p)} – ein Teil, also der Prozentwert. Gesucht ist das Ganze (100 %), der Grundwert x.`,
          );
        })(),
        step(ctx.qG, [answer], `${pc(p)} passen ${nf(100 / p)}-mal in 100 %.`, expl),
      ],
    };
  }
  return {
    context: "grundwert: " + ctx.key,
    intro: [text(ctx.g(Wtxt, nf(p), N))],
    steps: [step(ctx.qG, [answer], "Der gegebene Wert ist ein Teil. Rechne erst 1 % (durch den Prozentsatz), dann 100 %.", expl)],
  };
}

// grundwert-fehler -----------------------------------------------------------

const RF = ["richtig", "falsch"];

function grundwertFehler(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  const right = rng() < 0.42;
  let intro: string;
  let claim: string;
  let correct: string;
  let hint: string;
  let expl: string;
  let context: string;
  let target = "";
  let fixCorrect = "";
  let fixOthers: [string, string][] = [];
  if (level === 1) {
    const up = rng() < 0.5;
    const it = pick(rng, up
      ? [{ n: "Ein Fahrradschloss", g: [20, 25, 30, 40] }, { n: "Eine Schülermonatskarte", g: [30, 40, 50, 60] }, { n: "Ein Jahresbeitrag im Verein", g: [60, 80, 120, 150] }, { n: "Eine Jahreskarte fürs Freibad", g: [40, 50, 60, 80] }, { n: "Ein Schulrucksack", g: [40, 50, 60, 80] }]
      : [{ n: "Ein Pulli", g: [30, 40, 50, 60] }, { n: "Eine Jeans", g: [50, 60, 80] }, { n: "Ein Skateboard", g: [60, 80, 120] }, { n: "Ein Rucksack", g: [40, 50, 60, 80] }, { n: "Ein Fußball", g: [20, 25, 30, 40] }]);
    const item = it.n;
    const p = pick(rng, up ? [5, 10, 19, 20, 7, 15] : [10, 20, 25, 30, 40, 50]);
    const Gc = draw(() => pick(rng, it.g) * 100, (g) => isInt((g * p) / 100));
    const W = (Gc * p) / 100;
    const res = up ? Gc + W : Gc - W;
    const sign = up ? "+" : "−";
    const wrongA = `${eur2(Gc)} ${sign} ${p} % = ${eur2(up ? Gc + p : Gc - p)}`;
    const wrongB = up || Gc - p * 100 >= 500 ? `${eur2(Gc)} ${sign} ${p} % = ${eur2(up ? Gc + p * 100 : Gc - p * 100)}` : "";
    correct = `${eur2(Gc)} ${sign} ${p} % von ${eur2(Gc)} = ${eur2(Gc)} ${sign} ${eur2(W)} = ${eur2(res)}`;
    claim = right ? correct : pick(rng, [wrongA, wrongB].filter((x) => x));
    // Korrektur-Optionen alle gleich gebaut: Preis ± Betrag = Ergebnis (die richtige ist nicht länger als die anderen)
    const opt = (d: number, s0 = sign) => `${eur2(Gc)} ${s0} ${eur2(d)} = ${eur2(s0 === "+" ? Gc + d : Gc - d)}`;
    fixCorrect = opt(W);
    const tenth = up ? W * 10 : W / 10;
    fixOthers = ([
      [opt(p), `Hier wurden ${p} % wie ${p} Cent ${up ? "addiert" : "abgezogen"}. Wie viel Euro sind ${p} % von ${eur2(Gc)}?`],
      [wrongB ? opt(p * 100) : "", `Hier wurden ${p} % wie ${p} € ${up ? "addiert" : "abgezogen"}. Wie viel Euro sind ${p} % von ${eur2(Gc)}?`],
      [opt(W, up ? "−" : "+"), up ? "Der Preis wird erhöht – die Änderung kommt dazu." : "Der Preis wird gesenkt – die Änderung wird abgezogen."],
      [isInt(tenth) && (up || tenth < Gc) ? opt(tenth) : "", `Stellenwert: Die Änderung ist 10-mal zu ${up ? "groß" : "klein"}. Wie viel Euro sind ${p} % von ${eur2(Gc)}?`],
    ] as [string, string][]).filter(([x]) => x && x !== fixCorrect);
    target = "den neuen Preis";
    intro = `${item} kostet ${eur2(Gc)}. Der Preis wird um ${p} % ${up ? "erhöht" : "gesenkt"}. ${N} rechnet den neuen Preis so aus: ${claim}`;
    hint = `${p} % sind nicht ${p} € und auch nicht 0,${String(p).padStart(2, "0")} €. Wie viel Euro sind ${p} % von ${eur2(Gc)}?`;
    expl = `${p} % von ${eur2(Gc)} = ${eur2(W)}. Neuer Preis: ${eur2(Gc)} ${sign} ${eur2(W)} = ${eur2(res)}.`;
    context = "fehler: " + item;
  } else if (level === 2) {
    const c = pick(rng, [
      { key: "fussball", u: "Kinder", t: (W: number, p: number) => `${W} Kinder der 7c spielen im Verein Fußball. Das sind ${p} % der Klasse.`, q: "Wie viele Kinder hat die Klasse?", tg: "die Anzahl der Kinder in der Klasse" },
      { key: "chor", u: "Kinder", t: (W: number, p: number) => `Im Schulchor singen ${W} Kinder aus dem 7. Jahrgang. Das sind ${p} % des Jahrgangs.`, q: "Wie viele Kinder hat der Jahrgang?", tg: "die Anzahl der Kinder im Jahrgang" },
      { key: "sparen", u: "€", t: (W: number, p: number) => `${N} hat schon ${W} € für ein Fahrrad gespart. Das sind ${p} % des Preises.`, q: "Wie viel kostet das Fahrrad?", tg: "den Preis des Fahrrads" },
      { key: "strecke", u: "km", t: (W: number, p: number) => `Bei einer Wanderung im Harz sind nach der Pause ${W} km geschafft. Das sind ${p} % der Strecke.`, q: "Wie lang ist die ganze Strecke?", tg: "die Länge der ganzen Strecke" },
    ]);
    const p = c.key === "chor" ? pick(rng, [5, 10, 15, 20]) : pick(rng, [20, 25, 30, 40, 60, 75, 80]);
    const G = c.key === "chor"
      ? draw(() => randInt(rng, 4, 9) * 20, (g) => isInt((g * p) / 100))
      : draw(() => randInt(rng, 2, 40) * (c.key === "sparen" ? 10 : 1), (g) => isInt((g * p) / 100) && g >= 8 && (c.key !== "fussball" || (g >= 20 && g <= 32)));
    const W = (G * p) / 100;
    const swapped = r6((W * p) / 100);
    const q = (x: number) => (c.u === "€" ? `${nf(x)} €` : c.u === "Kinder" ? (x === 1 ? "1 Kind" : `${nf(x)} Kinder`) : `${nf(x)} ${c.u}`);
    const qv = (x: number) => (c.u === "Kinder" ? (x === 1 ? "1 Kind" : `${nf(x)} Kindern`) : q(x));
    correct = `${pc(p)} ≙ ${q(W)}, also 100 % ≙ ${nf(W)} : ${p} · 100 = ${q(G)}`;
    const wrong = `${pc(p)} von ${qv(W)} = ${q(swapped)}`;
    claim = right ? correct : wrong;
    // Korrektur-Optionen alle gleich gebaut: W : a · b = Ergebnis
    const big = rng() < 0.5;
    const opt = (a: number, b: number) => `${nf(W)} : ${a} · ${b} = ${q(r6((W / a) * b))}`;
    fixCorrect = opt(p, 100);
    fixOthers = ([
      [opt(100, p), `Hier wurden ${pc(p)} vom Teil berechnet. ${q(W)} sind aber schon die ${pc(p)} – gesucht ist das Ganze.`],
      [opt(p, 100 - p), `Das sind die übrigen ${100 - p} %, nicht das Ganze (100 %).`],
      big ? [opt(p, 1000), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 1000."] : [opt(p, 10), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 10."],
    ] as [string, string][]).filter(([x]) => x !== fixCorrect);
    intro = `${c.t(W, p)} ${c.q} ${N} rechnet: ${claim}`;
    hint = `Ist ${q(W)} das Ganze oder ein Teil? Welche Größe ist gesucht?`;
    expl = `${q(W)} ist der Prozentwert (${pc(p)}), gesucht ist der Grundwert: ${correct}.`;
    context = "fehler: vertauscht-" + c.key;
    target = c.tg;
  } else {
    const up = rng() < 0.4;
    const item = pick(rng, up ? ["das Streaming-Abo", "die Monatskarte", "der Eintritt ins Freibad", "der Vereinsbeitrag"] : ["die Jacke", "das Skateboard", "der Kopfhörer", "der Rucksack", "das Fahrrad"]);
    const p = pick(rng, up ? [10, 20, 25, 50] : [10, 20, 25, 30, 40, 50]);
    const factor = up ? 100 + p : 100 - p;
    const G = draw(() => randInt(rng, up ? 5 : 20, up ? 60 : 150) * 100, (g) => isInt((g * factor) / 100) && isInt((g * factor * p) / 10000));
    const now = (G * factor) / 100;
    const wrongRes = up ? now - (now * p) / 100 : now + (now * p) / 100;
    const wrong = `${eur2(now)} ${up ? "−" : "+"} ${p} % von ${eur2(now)} = ${eur2(wrongRes)}`;
    correct = `${eur2(now)} ≙ ${factor} %, 1 % ≙ ${eurAny(now / factor)}, 100 % ≙ ${eur2(G)}`;
    claim = right ? correct : wrong;
    // Korrektur-Optionen alle gleich gebaut: neuer Preis : a · b = Ergebnis
    const opt = (a: number, b: number) => `${eur2(now)} : ${a} · ${b} = ${eur2(Math.round((now / a) * b))}`;
    fixCorrect = opt(factor, 100);
    fixOthers = ([
      [opt(100, up ? 100 - p : 100 + p), `Hier wurden ${p} % vom neuen Preis ${up ? "abgezogen" : "addiert"}. Die ${p} % gehören aber zum alten Preis; der neue Preis ist ${factor} % davon.`],
      [opt(p, 100), `Der neue Preis ist nicht ${p} %, sondern ${factor} % des alten Preises.`],
      [opt(factor, 10), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 10."],
    ] as [string, string][]).filter(([x]) => x !== fixCorrect);
    intro = `Nach einer ${up ? "Preiserhöhung" : "Preissenkung"} um ${p} % kostet ${item} ${eur2(now)}. ${N} berechnet den alten Preis so: ${claim}`;
    hint = `Von welchem Preis wurden die ${p} % berechnet – vom alten oder vom neuen?`;
    expl = `Die ${p} % beziehen sich auf den alten Preis (100 %). Der neue Preis ist ${factor} %: ${correct}.`;
    context = "fehler: " + item;
    target = "den alten Preis";
  }
  const judge = step(`Ist die Rechnung von ${N} richtig?`, [text(`Die Rechnung ist `, selM(RF, right ? 0 : 1, (i) => (i === 0 ? `Rechne selbst nach und vergleiche mit dem Ergebnis von ${N}.` : `Rechne selbst nach: Kommst du auf dasselbe Ergebnis wie ${N}?`)), ".")], hint, right ? `Die Rechnung stimmt: ${correct}.` : expl);
  // Korrekturschritt immer vorhanden, aber nur nach „falsch“ gezeigt – die Schrittzahl verrät das Urteil nicht
  const fix: Step = { ...step(`Mit welcher Rechnung erhält man ${target}?`, [choiceM(rng, fixCorrect, fixOthers)], hint, expl), showIf: { step: 0, equals: [1] } };
  return { context, intro: [text(intro)], steps: [judge, fix] };
}

// ===========================================================================
// 2.4 Prozentsatz
// ===========================================================================

/** Einheit mit Einzahl und Dativ („1 Kind“, „von 20 Kindern“) */
interface SU { u: string; one: string; dat: string }
const SATZ_UNITS: SU[] = [
  { u: "Kinder", one: "1 Kind", dat: "Kindern" },
  { u: "Punkte", one: "1 Punkt", dat: "Punkten" },
  { u: "Aufgaben", one: "1 Aufgabe", dat: "Aufgaben" },
  { u: "kg", one: "1 kg", dat: "kg" },
  { u: "€", one: "1 €", dat: "€" },
  { u: "km", one: "1 km", dat: "km" },
  { u: "Stimmen", one: "1 Stimme", dat: "Stimmen" },
  { u: "m²", one: "1 m²", dat: "m²" },
  { u: "Seiten", one: "1 Seite", dat: "Seiten" },
];

// prozentsatz-dreisatz --------------------------------------------------------

function prozentsatzDreisatz(level: Level, rng: Rng): Draft {
  const su = pick(rng, SATZ_UNITS);
  const q = (x: number) => `${fmt(x)} ${su.u}`;
  let G: number;
  let W: number;
  if (level === 1) {
    G = pick(rng, [20, 25, 50]);
    W = randInt(rng, 1, G - 1);
  } else if (level === 2) {
    ({ G, W } = draw(() => {
      const g = pick(rng, [120, 280, 750, 150, 240, 400, 360, 600, 80, 160, 125, 300, 450, 640]);
      return { G: g, W: randInt(rng, 2, g - 1) };
    }, (x) => isInt((x.W * 100) / x.G) && ((x.W * 100) / x.G) % 5 !== 0 || (isInt((x.W * 100) / x.G) && rng() < 0.2)));
  } else {
    ({ G, W } = draw(() => {
      const g = randInt(rng, 30, 900);
      return { G: g, W: randInt(rng, Math.ceil(g * 0.05), Math.floor(g * 0.95)) };
    }, (x) => !maxDec((x.W * 100) / x.G, 1)));
  }
  const p = r6((W * 100) / G);
  const qW = (x: number) => (x === 1 ? su.one : q(x));
  const r0: DsRow = { left: [q(G)], right: ["100 %"] };
  const pMist = pMistakes(G, W, p);
  if (level === 1) {
    const one = 100 / G;
    return {
      steps: [
        step(
          `Wie viel Prozent sind ${qW(W)} von ${fmt(G)} ${su.dat}? Berechne mit dem Dreisatz zuerst, wie viel Prozent ${su.one} ist.`,
          [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [pgap(one, [{ ...m(G, `${su.one} ist ein kleiner Teil – teile 100 % durch ${G}.`), row: 2 }])], op: [": ", ngap(G, undefined, [{ ...m(100, `Links stehen ${q(G)}. Um auf ${su.one} zu kommen, teilst du durch ${G}.`), row: 2 }], 3)] }])],
          `Von ${fmt(G)} ${su.dat} auf ${su.one}: Durch welche Zahl teilst du? Dasselbe auf der rechten Seite.`,
          `${q(G)} ≙ 100 %; ${su.one} ≙ 100 % : ${G} = ${pc(one)}.`,
        ),
        step(
          `Rechne jetzt auf ${qW(W)} hoch.`,
          [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [pc(one)], op: [`: ${G}`] }, { left: [qW(W)], right: [pgap(p, pMist)], op: ["· ", ngap(W, undefined, [], 3)] }])],
          `Von ${su.one} auf ${qW(W)}: Mit welcher Zahl multiplizierst du?`,
          `${su.one} ≙ ${pc(one)}; ${qW(W)} ≙ ${pc(one)} · ${W} = ${pc(p)}`,
        ),
      ],
    };
  }
  const rounded = roundTo(p, 1);
  const lastRow: DsRow = { left: [q(W)], right: level === 3 ? ["≈ ", { ...pgap(rounded, [m(r6(Math.floor(p * 10) / 10), "Beim Runden auf Zehntel: Schau auf die Hundertstel – ab 5 wird aufgerundet."), ...pMist.map((x) => m(roundTo(x.value, 1), x.message)), ...roundRemarks(p, rounded)]), round: 1, roundLabel: "auf Zehntel" }] : [pgap(p, pMist)], op: ["· ", ngap(W, undefined, [m(G, "Jetzt geht es von 1 auf den Prozentwert.")], 3)] };
  return {
    steps: [step(
      level === 3 ? `Wie viel Prozent sind ${q(W)} von ${fmt(G)} ${su.dat}? Runde auf Zehntel.` : `Wie viel Prozent sind ${q(W)} von ${fmt(G)} ${su.dat}? Ergänze das Dreisatz-Schema.`,
      [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [`100 % : ${G}`], op: [`: ${G}`] }, lastRow]), ...(level === 3 ? whyItem(rng, "Warum hilft die Zeile mit dem 1-%-Wert hier? ", "Weil man den Prozentwert dann nur noch durch den 1-%-Wert teilen muss.", [
        ["Weil der 1-%-Wert bereits die gesuchte Prozentzahl ist.", "1 % ist nur der Zwischenschritt; gesucht ist der Anteil des ganzen Prozentwerts."],
        ["Weil man dann nicht mehr runden muss.", "Gerundet wird erst am Ende; der 1-%-Wert bleibt der Zwischenschritt."],
      ]) : [])],
      `${q(G)} sind 100 %. Teile durch ${G}, dann nimm mal ${W}.`,
      `${q(G)} ≙ 100 %; ${su.one} ≙ 100 % : ${G}; ${q(W)} ≙ 100 % : ${G} · ${W} = ${level === 3 ? `${nf(roundTo(p, 3))} … % ≈ ${pc1(rounded)}` : pc(p)}`,
    )],
  };
}

// prozentsatz-bruch -----------------------------------------------------------

const BRUCH_UNITS = [
  { u: "kg", one: "1 kg", dat: "kg" }, { u: "€", one: "1 €", dat: "€" }, { u: "m", one: "1 m", dat: "m" }, { u: "Kinder", one: "1 Kind", dat: "Kindern" },
  { u: "Punkte", one: "1 Punkt", dat: "Punkten" }, { u: "l", one: "1 l", dat: "l" }, { u: "Fragen", one: "1 Frage", dat: "Fragen" }, { u: "Lose", one: "1 Los", dat: "Losen" },
];

/** Ausgangsbruch W/G als Lücken (Stolperstelle: vertauscht) */
const startFrac = (W: number, G: number, rows: { num: number; den: number }) => fr(fgap(W, [{ ...m(G, "Oben steht der Teil (Prozentwert), unten das Ganze (Grundwert)."), row: rows.num }]), fgap(G, [{ ...m(W, "Unten steht das Ganze (Grundwert), oben der Teil."), row: rows.den }]));

function prozentsatzBruch(level: Level, rng: Rng): Draft {
  const bu = pick(rng, BRUCH_UNITS);
  const uW = (x: number) => (x === 1 ? bu.one : `${fmt(x)} ${bu.u}`);
  if (level === 1) {
    const G = pick(rng, [2, 4, 5, 10, 20, 25, 50]);
    const k = pick(rng, [1, 1, 1, 10, 100].filter((x) => G * x <= 1000));
    const g = G * k;
    const W = draw(() => randInt(rng, 1, G - 1), () => true) * k;
    const p = (W * 100) / g;
    const f = 100 / G;
    return {
      steps: [step(
        `Wie viel Prozent sind ${uW(W)} von ${fmt(g)} ${bu.dat}? Schreibe als Bruch mit dem Nenner 100.`,
        [text(fr(W, g), " = ", fr(fgap(p, [
          { ...m(W, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl."), row: 1 },
          { ...m(r6(W / g), "Das ist die Dezimalzahl. In Prozent: mal 100."), row: 1 },
        ]), 100), " = ", pgap(p, [
          { ...m(W, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl."), row: 1 },
          { ...m(r6(W / g), "Das ist die Dezimalzahl. In Prozent: mal 100."), row: 1 },
        ]))],
        k === 1 ? `Mit welcher Zahl musst du ${G} multiplizieren, um 100 zu erhalten?` : `Kürze oder erweitere so, dass im Nenner 100 steht.`,
        k === 1 ? `${W}/${G} = ${p}/100 (erweitert mit ${f}) = ${p} %` : `${fmt(W)}/${fmt(g)} = ${p}/100 = ${p} %`,
      )],
    };
  }
  if (level === 2) {
    const b = pick(rng, [2, 4, 5, 10, 20, 25, 50]);
    const a = randInt(rng, 1, b - 1);
    if (gcd(a, b) !== 1) return prozentsatzBruch(level, rng);
    const k = draw(() => pick(rng, [3, 6, 7, 9, 12, 14, 15, 18, 24, 30, 35, 40]), (x) => 100 % (b * x) !== 0 && b * x <= 1500);
    const W = a * k;
    const G = b * k;
    const p = (a * 100) / b;
    return {
      steps: [step(
        `Wie viel Prozent sind ${uW(W)} von ${fmt(G)} ${bu.dat}? Schreibe als Bruch und kürze vollständig.`,
        [text(startFrac(W, G, { num: 1, den: 1 }), " = ", { frac: { num: fgap(a, [{ ...m(W, "Du hast nur den Nenner gekürzt. Teile auch den Zähler durch dieselbe Zahl."), row: 1 }]), den: fgap(b, [{ ...m(G, "Du hast nur den Zähler gekürzt. Teile auch den Nenner durch dieselbe Zahl."), row: 1 }]), reduce: "error" } }, " = ", fr(fgap(p), 100), " = ", pgap(p, [{ ...m(a, `Erweitere ${a}/${b} auf Hundertstel.`), row: 1 }, ...mr((G * 100) / W, "Du hast Teil und Ganzes vertauscht.").map((x) => ({ ...x, row: 1 }))]))],
        `Durch welche Zahl kannst du ${fmt(W)} und ${fmt(G)} teilen? Danach auf den Nenner 100 erweitern.`,
        `${fmt(W)}/${fmt(G)} = ${a}/${b} (gekürzt mit ${k}) = ${p}/100 = ${p} %`,
      )],
    };
  }
  const b = pick(rng, [8, 16, 40]);
  const a = draw(() => randInt(rng, 1, b - 1), (x) => gcd(x, b) === 1);
  const k = pick(rng, [1, 1, 2, 3, 5]);
  const W = a * k;
  const G = b * k;
  const den = 1000 % b === 0 ? 1000 : 10000;
  const num = (a * den) / b;
  const p = r6((a * 100) / b);
  const parts: Inline[] = [startFrac(W, G, k > 1 ? { num: 0, den: 0 } : { num: 1, den: 1 }), " = "];
  if (k > 1) parts.push({ frac: { num: fgap(a, [{ ...m(W, "Kürze zuerst vollständig."), row: 0 }]), den: fgap(b, [{ ...m(G, "Kürze zuerst vollständig."), row: 0 }]), reduce: "error" } }, " = ");
  parts.push(fr(fgap(num, [], 5), den), " = ", pgap(p, [{ ...m(num, `Der Nenner ist ${fmt(den)}, nicht 100. Teile den Zähler durch ${fmt(den / 100)}.`), row: 1 }, { ...m(r6(p / 10), "Prozent heißt Hundertstel."), row: 1 }]));
  return {
    steps: [step(
      `Wie viel Prozent sind ${uW(W)} von ${fmt(G)} ${bu.dat}? Schreibe als Bruch.${k > 1 ? " Kürze, dann erweitere" : " Erweitere"} auf den Nenner ${fmt(den)}.`,
      [text(...parts)],
      `${b} ist kein Teiler von 100, aber von ${fmt(den)}. Mit welcher Zahl musst du ${b} multiplizieren?`,
      `${k > 1 ? `${fmt(W)}/${fmt(G)} = ${a}/${b}; ` : ""}${a}/${b} = ${fmt(num)}/${fmt(den)} = ${nf(p)}/100 = ${pc(p)}`,
    )],
  };
}

// prozentsatz-einheiten -------------------------------------------------------

interface UPair { big: string; small: string; f: number; bigName: string; key: string; ctx: (W: string, G: string) => string; pMax?: number; one?: boolean; gbs?: number[]; minW?: number }

const UPAIRS: Record<1 | 2 | 3, UPair[]> = {
  1: [
    { big: "h", small: "min", f: 60, bigName: "h", key: "zeit", ctx: (W, G) => `Von ${G} Training sind ${W} Aufwärmen.`, gbs: [1, 2, 3], pMax: 30 },
    { big: "h", small: "min", f: 60, bigName: "h", key: "film", ctx: (W, G) => `Ein Kinobesuch dauert ${G}. Davon sind ${W} Werbung.`, gbs: [2, 3], pMax: 15 },
    { big: "h", small: "min", f: 60, bigName: "h", key: "hausaufgaben", ctx: (W, G) => `Emil lernt ${G} für eine Klassenarbeit. ${W} davon übt er Vokabeln.`, gbs: [1, 2, 3], pMax: 60 },
    { big: "€", small: "ct", f: 100, bigName: "€", key: "geld", ctx: (W, G) => `Von ${G} Taschengeld gibt Ben ${W} für ein Brötchen aus.`, gbs: [2, 3, 4, 5, 10], pMax: 30 },
    { big: "€", small: "ct", f: 100, bigName: "€", key: "porto", ctx: (W, G) => `Eine Bestellung kostet ${G}. Davon sind ${W} Porto.`, gbs: [10, 12, 15, 20, 25, 30, 40, 50], pMax: 20, minW: 100 },
  ],
  2: [
    { big: "m", small: "cm", f: 100, bigName: "m", key: "band", ctx: (W, G) => `Von ${G} Geschenkband schneidet Mia ${W} ab.`, gbs: [1, 1.5, 2, 2.5, 3, 4, 5] },
    { big: "l", small: "ml", f: 1000, bigName: "l", key: "wasser", ctx: (W, G) => `Eine Trinkflasche fasst ${G}. Ole hat schon ${W} getrunken.`, gbs: [0.5, 0.75, 1, 1.5] },
    { big: "kg", small: "g", f: 1000, bigName: "kg", key: "mehl", ctx: (W, G) => `Von ${G} Mehl braucht Emma ${W} für einen Kuchen.`, gbs: [1, 2, 2.5, 5], pMax: 50 },
    { big: "km", small: "m", f: 1000, bigName: "km", key: "lauf", ctx: (W, G) => `Die Laufstrecke beim Schulfest ist ${G} lang. Nach ${W} steht ein Getränkestand.`, gbs: [1, 1.5, 2, 2.5, 3, 4, 5] },
  ],
  3: [
    { big: "dm²", small: "cm²", f: 100, bigName: "dm²", key: "flaeche", ctx: (W, G) => `Auf ein Stück Karton von ${G} klebt Mia ein Foto mit ${W}.`, pMax: 60 },
    { big: "m²", small: "dm²", f: 100, bigName: "m²", key: "beet", ctx: (W, G) => `Von einem Beet mit ${G} sind ${W} mit Kräutern bepflanzt.` },
    { big: "m³", small: "dm³", f: 1000, bigName: "m³", key: "volumen", ctx: (W, G) => `Ein Wassertank fasst ${G}. Darin sind ${W} Regenwasser.` },
    { big: "dm³", small: "cm³", f: 1000, bigName: "dm³", key: "wuerfel", ctx: (W, G) => `Ein Karton hat ${G} Volumen. Ein Päckchen darin hat ${W}.` },
    { big: "Wochen", small: "h", f: 168, bigName: "Woche", key: "woche", ctx: (W) => `Die Stadtbücherei ist ${W} pro Woche geöffnet.`, one: true, pMax: 30 },
    { big: "Wochen", small: "h", f: 168, bigName: "Woche", key: "woche2", ctx: (W) => `Das Jugendzentrum ist ${W} pro Woche geöffnet.`, one: true, pMax: 30 },
    { big: "Tage", small: "min", f: 1440, bigName: "Tag", key: "tag", ctx: (W) => `Tim ist an einem Tag ${W} mit dem Rad unterwegs.`, one: true, pMax: 10 },
    { big: "Tage", small: "min", f: 1440, bigName: "Tag", key: "handy", ctx: (W) => `Frieda nutzt ihr Handy an einem Tag ${W}.`, one: true, pMax: 12.5 },
    { big: "dm²", small: "cm²", f: 100, bigName: "dm²", key: "heft", ctx: (W, G) => `Eine Heftseite hat ${G}. Ein Aufkleber darauf bedeckt ${W}.`, pMax: 30 },
    { big: "m²", small: "dm²", f: 100, bigName: "m²", key: "wand", ctx: (W, G) => `Eine Pinnwand ist ${G} groß. Ein Plakat darauf bedeckt ${W}.`, pMax: 60 },
    { big: "m³", small: "dm³", f: 1000, bigName: "m³", key: "container", ctx: (W, G) => `Ein Container fasst ${G}. Darin liegen schon ${W} Laub.` },
    { big: "dm³", small: "cm³", f: 1000, bigName: "dm³", key: "aquarium", ctx: (W, G) => `Ein kleines Aquarium fasst ${G}. Eine Deko-Figur darin nimmt ${W} ein.`, pMax: 10 },
  ],
};

function prozentsatzEinheiten(level: Level, rng: Rng): Draft {
  const pair = pick(rng, UPAIRS[level]);
  const { Gb, W } = draw(() => {
    const gb = pair.one ? 1 : pair.gbs ? pick(rng, pair.gbs) : randInt(rng, 1, 5);
    const gs = r6(gb * pair.f);
    const ps = level === 3 ? [0.5, 1, 1.5, 2, 2.5, 3.5, 4, 5, 7.5, 10, 12.5, 25, 30] : [2, 4, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75];
    const pp = pick(rng, ps.filter((v) => v <= (pair.pMax ?? 100)));
    return { Gb: gb, W: r6((gs * pp) / 100) };
  }, (x) => isInt(x.W) && x.W >= (pair.minW ?? 1));
  const Gs = r6(Gb * pair.f);
  const p = r6((W * 100) / Gs);
  const bigTxt = pair.big === "Wochen" ? "1 Woche" : pair.big === "Tage" ? "1 Tag" : `${nf(Gb)} ${pair.big}`;
  const smallTxt = `${fmt(W)} ${pair.small}`;
  const noConv = r6((W * 100) / Gb);
  const convMist: Mistake[] = pair.f === 60
    ? [m(Gb * 100, "Eine Stunde hat sechzig Minuten, nicht einhundert – zähle in Sechzigern.")]
    : pair.small === "cm²" || pair.small === "dm²"
      ? [m(Gb * 10, "Bei Flächen stehen zwei Nullen hinter der Eins: Ein Quadratdezimeter hat einhundert Quadratzentimeter.")]
      : pair.small === "dm³" || pair.small === "cm³"
        ? [m(Gb * 10, "Bei Rauminhalten stehen drei Nullen hinter der Eins."), m(Gb * 100, "Bei Rauminhalten stehen drei Nullen hinter der Eins, nicht zwei.")]
        : pair.f === 168
          ? [m(24, "Eine Woche hat sieben Tage zu je vierundzwanzig Stunden.")]
          : pair.f === 1440
            ? [m(60, "Ein Tag hat vierundzwanzig Stunden zu je sechzig Minuten."), m(24 * 100, "Rechne zuerst in Stunden um und dann mal sechzig Minuten.")]
            : [m(Gb * (pair.f === 1000 ? 100 : 1000), pair.f === 1000 ? "Bei dieser Umrechnung stehen drei Nullen hinter der Eins." : "Bei dieser Umrechnung stehen zwei Nullen hinter der Eins.")];
  const pMist = [m(noConv, `Rechne zuerst beide Angaben in dieselbe Einheit um.`), m(r6((Gs / W) * 100), "Du hast Grundwert und Prozentwert vertauscht.")];
  const conv = text(`${bigTxt} = `, ngap(Gs, pair.small, convMist, 6));
  const intro = [text(pair.ctx(smallTxt, bigTxt))];
  const expl = `${bigTxt} = ${fmt(Gs)} ${pair.small}; ${smallTxt} von ${fmt(Gs)} ${pair.small} = ${fmt(W)}/${fmt(Gs)} = ${pc(p)}`;
  if (level === 1) {
    return {
      context: "einheiten: " + pair.key,
      intro,
      steps: [
        step(`Rechne ${bigTxt} in ${pair.small} um.`, [conv], Gb === 1 ? `Wie viele ${pair.small === "min" ? "Minuten" : pair.small === "ct" ? "Cent" : pair.small} hat 1 ${pair.bigName === "h" ? "Stunde" : pair.bigName}?` : `1 ${pair.bigName} = ${pair.f} ${pair.small}.`, `${bigTxt} = ${fmt(Gs)} ${pair.small}`),
        step("Wie viel Prozent sind das?", [text(`${smallTxt} von ${fmt(Gs)} ${pair.small} = `, pgap(p, pMist))], `Grundwert ist ${fmt(Gs)} ${pair.small}. Wie viel Prozent sind ${smallTxt}?`, expl),
      ],
    };
  }
  return {
    context: "einheiten: " + pair.key,
    intro,
    steps: [step(
      "Rechne in dieselbe Einheit um. Wie viel Prozent sind das?",
      [conv, text(`${smallTxt} von ${bigTxt} = `, pgap(p, pMist))],
      level === 3 ? (pair.f === 168 ? "Wie viele Stunden hat ein Tag, wie viele Tage hat eine Woche?" : pair.f === 1440 ? "Wie viele Stunden hat ein Tag, wie viele Minuten eine Stunde?" : `Achte auf die Umrechnungszahl bei ${pair.small === "cm³" || pair.small === "dm³" ? "Rauminhalten" : "Flächen"}.`) : "Rechne die größere Einheit in die kleinere um. Dann: Prozentwert durch Grundwert.",
      expl,
    )],
  };
}

// prozentsatz-sachaufgabe -----------------------------------------------------

interface BigCtx { key: string; t: (G: string, W: string) => string; q: string; G: [number, number]; f: [number, number] }

const BIG_CTX: BigCtx[] = [
  { key: "landkreis", t: (G, W) => `Ein Landkreis hat ${G} Einwohner. ${W} davon sind älter als 65 Jahre.`, q: "Wie viel Prozent der Einwohner sind älter als 65?", G: [120000, 380000], f: [0.18, 0.3] },
  { key: "stadion", t: (G, W) => `Ein Stadion hat ${G} Plätze. Beim Heimspiel kommen ${W} Zuschauer.`, q: "Wie viel Prozent der Plätze sind besetzt?", G: [18000, 52000], f: [0.45, 0.99] },
  { key: "zeitung", t: (G, W) => `Eine Zeitung hat ${G} Abonnenten. ${W} davon lesen sie nur noch online.`, q: "Wie viel Prozent lesen nur online?", G: [40000, 150000], f: [0.1, 0.6] },
  { key: "marathon", t: (G, W) => `Beim Stadtlauf melden sich ${G} Läuferinnen und Läufer an. ${W} kommen ins Ziel.`, q: "Wie viel Prozent kommen ins Ziel?", G: [2000, 9000], f: [0.82, 0.98] },
  { key: "wahl", t: (G, W) => `In einer Stadt dürfen ${G} Menschen wählen. ${W} gehen zur Wahl.`, q: "Wie hoch ist die Wahlbeteiligung in Prozent?", G: [60000, 240000], f: [0.42, 0.8] },
  { key: "schulen", t: (G, W) => `In einem Landkreis gibt es ${G} Schülerinnen und Schüler. ${W} davon fahren mit dem Bus.`, q: "Wie viel Prozent fahren mit dem Bus?", G: [15000, 48000], f: [0.2, 0.6] },
];

function prozentsatzSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (rng() < 0.3) {
      const k = pick(rng, [2, 4, 5, 10, 20]);
      const word = { 2: "zweite", 4: "vierte", 5: "fünfte", 10: "zehnte", 20: "zwanzigste" }[k as 2 | 4 | 5 | 10 | 20];
      const G = draw(() => pick(rng, [20, 24, 28, 30, 32, 40, 60, 80, 100, 120, 200, 400]), (g) => g % k === 0 && g / k >= 2);
      const c = pick(rng, [
        { key: "haustier", t: `Jedes ${word} der ${G} Kinder im Jahrgang hat eine Katze.`, u: "Kinder" },
        { key: "los", t: `Bei der Tombola ist jedes ${word} der ${G} Lose ein Gewinn.`, u: "Lose" },
        { key: "apfel", t: `In einer Kiste mit ${G} Äpfeln ist jeder ${word} Apfel angedrückt.`, u: "Äpfel" },
        { key: "schrauben", t: `Bei einem Test mit ${G} Taschenlampen ist jede ${word} defekt.`, u: "Taschenlampen" },
      ]);
      return {
        context: "jeder-x-te: " + c.key,
        intro: [text(c.t)],
        steps: [step(
          "Wie viele sind das, und wie viel Prozent?",
          [text("Anzahl: ", ngap(G / k, c.u, [{ ...m(k, `„Jede ${word}“ heißt: ${G} geteilt durch ${k}.`), row: 0 }])), text("Anteil: ", pgap(100 / k, [{ ...m(k, `Jede ${word} heißt 1 von ${k}, also 1/${k}. Wie viel Prozent sind das?`), row: 1 }, { ...m(G / k, "Das ist die Anzahl. Gesucht ist der Anteil in Prozent."), row: 1 }]))],
          `„Jede ${word}“ heißt: 1 von ${k}. Für die Anzahl teile ${G} durch ${k}; für den Anteil schreibe 1/${k} als Prozent.`,
          `${G} : ${k} = ${G / k}; 1/${k} = ${nf(100 / k)} %`,
        )],
      };
    }
    const c = pick(rng, BIG_CTX);
    const G = randInt(rng, c.G[0] / 10, c.G[1] / 10) * 10;
    const W = draw(() => randInt(rng, Math.round(G * c.f[0]), Math.round(G * c.f[1])), (w) => !maxDec((w * 100) / G, 1));
    const p = (W * 100) / G;
    const rounded = roundTo(p, 1);
    return {
      context: "gross: " + c.key,
      intro: [text(c.t(fmt(G), fmt(W)))],
      steps: [step(
        `${c.q} Runde auf Zehntel.`,
        [text("Anteil: ", pgap(rounded, [m(r6(Math.floor(p * 10) / 10), "Schau auf die Hundertstel: ab 5 wird aufgerundet."), m(roundTo((G * 100) / W, 1), "Du hast Grundwert und Prozentwert vertauscht."), m(roundTo(100 - p, 1), "Das ist der Anteil des Rests."), ...roundRemarks(p, rounded)]))],
        "Welche Zahl ist das Ganze (100 %)? Teile den Teil durch das Ganze und runde erst am Schluss.",
        `${fmt(W)} : ${fmt(G)} · 100 = ${nf(roundTo(p, 3))} … ≈ ${pc(rounded)}`,
      )],
    };
  }
  if (level === 2) {
    const c = pick(rng, MEHR_CTX.filter((x) => x.u !== "€" && x.u !== "min"));
    const n = pick(rng, [3, 4]);
    const groups = c.groups.slice(0, n);
    const { G, ps } = draw(() => {
      const g = pick(rng, c.G);
      const xs: number[] = [];
      let left = 100;
      for (let i = 0; i < n - 1; i++) {
        const x = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter((v) => v <= left - 5 * (n - 1 - i)));
        xs.push(x);
        left -= x;
      }
      xs.push(left);
      return { G: g, ps: xs };
    }, (x) => x.ps.every((pp) => pp >= 5 && isInt((x.G * pp) / 100)) && new Set(x.ps).size === n);
    const counts = ps.map((pp) => (G * pp) / 100);
    return {
      context: "umfrage: " + c.key,
      intro: [text(c.t(fmt(G)))],
      steps: [step(
        "Berechne die Anteile in Prozent.",
        [{ t: "table", head: [[""], [c.head], ["Anteil"]], rows: [...groups.map((g, i) => [[g], [fmt(counts[i])], [pgap(ps[i], pMistakes(G, counts[i], ps[i]))]]), [["zusammen"], [fmt(G)], ["100 %"]]] }],
        `Grundwert ist die Gesamtzahl ${fmt(G)}. Teile jede Anzahl durch ${fmt(G)} und nimm mal 100.`,
        groups.map((g, i) => `${g}: ${counts[i]} von ${fmt(G)} = ${ps[i]} %`).join(" | "),
      )],
    };
  }
  const { ctx, p, G, W, N } = pickPGW(rng, [5, 10, 20, 25, 50, 30, 40, 60, 75, 15, 80], 0, PCTX.filter((c) => c.key !== "daten"));
  return {
    context: "prozentsatz: " + ctx.key,
    intro: [text(ctx.p(qn(G, ctx.u), qn(W, ctx.u), N))],
    steps: [step(
      ctx.qP(N),
      [text(ctx.aP(N)[0], pgap(p, pMistakes(G, W, p)), ctx.aP(N)[1])],
      "Was ist das Ganze (Grundwert)? Schreibe den Anteil als Bruch, kürze oder erweitere auf Hundertstel.",
      `${qu(W, ctx.u)} von ${qd(G, ctx.u)} = ${nf(W)}/${nf(G)} = ${pc(p)}`,
    )],
  };
}

// prozentsatz-vergleichen -----------------------------------------------------

const CLASS_TOPICS = [
  { key: "instrument", t: "spielen ein Instrument" },
  { key: "haustier", t: "haben ein Haustier" },
  { key: "verein", t: "sind in einem Sportverein" },
  { key: "brille", t: "tragen eine Brille" },
  { key: "fahrrad", t: "kommen mit dem Fahrrad" },
  { key: "fruehstueck", t: "frühstücken vor der Schule nicht" },
];

/**
 * Sachskizze (F054): das erste Viereck maßstäblich mit seinen Maßen, das zweite daneben ohne Maße, im Verhältnis p % gezeichnet
 * (bei p < 20 % mit 20 % und dem Hinweis „nicht maßstäblich“). solved = Lösungsweg: das zweite mit seinen Seitenlängen.
 */
function twoRects(a: number, b: number, shape: string, p: number, solved?: { a2: number; b2: number }): Content {
  const k = Math.min(4.6 / a, 3.4 / b), w = a * k, h = b * k, x = 1.4, y = 1.1, x2 = x + w + 1.4;
  const f = Math.max(p, 20) / 100, w2 = w * f, h2 = h * f;
  const P = (u: number, v: number): [number, number] => [u, v];
  return keyless({ t: "sketch", width: x2 + Math.max(w2, 2.2) + 0.6, height: y + h + 0.6, items: [
    { k: "rect", at: [x, y], w, h, fill: "accent" },
    { k: "dim", from: [x, y], to: [x + w, y], offset: -0.6, label: `${a} cm` },
    ...(shape === "Rechteck" ? [{ k: "dim" as const, from: P(x, y), to: P(x, y + h), offset: 0.6, label: `${b} cm` }] : []),
    { k: "text", at: [x + w / 2, y + h + 0.15], text: `erstes ${shape}`, place: "n", bold: true },
    { k: "rect", at: [x2, y], w: w2, h: h2, dashed: !solved, color: solved ? "coral" : "muted", ...(solved ? { fill: "coral" as const } : {}) },
    { k: "text", at: [x2 + w2 / 2, y + h2 + 0.15], text: "zweites", place: "n", bold: true },
    ...(solved ? [
      { k: "dim" as const, from: P(x2, y), to: P(x2 + w2, y), offset: -0.6, label: `${nf(solved.a2)} cm`, color: "coral" as const },
      ...(shape === "Rechteck" ? [{ k: "dim" as const, from: P(x2 + w2, y), to: P(x2 + w2, y + h2), offset: -0.6, label: `${nf(solved.b2)} cm`, color: "coral" as const }] : []),
    ] : []),
    ...(p < 20 ? [{ k: "text" as const, at: P(x2 + w2 / 2, y - (solved ? 1.3 : 0.15)), text: "nicht maßstäblich", place: "s" as const, color: "muted" as const }] : []),
  ] });
}

/** w von n als Kette: Bruch aufstellen, (wenn n kein Teiler von 100 ist) kürzen, auf den Nenner 100 erweitern, Prozent */
function anteilKette(w: number, n: number): Inline[] {
  const g = gcd(w, n), a = w / g, b = n / g, p = (w * 100) / n;
  const halb = [m(w, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl.")];
  return [
    fr(fgap(w, [m(n, "Oben steht der Teil, unten das Ganze (die ganze Klasse).")]), fgap(n, [m(w, "Unten steht das Ganze (die ganze Klasse), oben der Teil.")])),
    " = ",
    ...(100 % n === 0 ? [] : [{ frac: { num: fgap(a), den: fgap(b), reduce: "remark" as const } }, " = "]),
    fr(fgap(p, halb), 100),
    " = ",
    pgap(p, pMistakes(n, w, p)),
  ];
}
const kettenText = (w: number, n: number) => {
  const g = gcd(w, n), p = (w * 100) / n;
  return `${w}/${n}${100 % n === 0 ? "" : ` = ${w / g}/${n / g}`} = ${p}/100 = ${p} %`;
};

function prozentsatzVergleichen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const shape = pick(rng, ["Quadrat", "Quadrat", "Rechteck"]);
    const p = pick(rng, [10, 20, 30, 40, 50, 60, 70, 80, 90]);
    const a = draw(() => pick(rng, [10, 20, 30, 40, 50, 60, 80, 100]), (x) => isInt((x * p) / 100));
    const b = shape === "Rechteck" ? draw(() => pick(rng, [10, 20, 30, 40, 50]), (x) => x !== a && isInt((x * p) / 100)) : a;
    const a2 = (a * p) / 100;
    const b2 = (b * p) / 100;
    const A = a * b;
    const A2 = a2 * b2;
    const q = r6((A2 * 100) / A);
    const sides = shape === "Quadrat" ? `die Seitenlänge ${a} cm` : `die Seiten ${a} cm und ${b} cm`;
    return {
      context: "flaeche: " + shape,
      intro: [text(`Ein ${shape} hat ${sides}. Ein zweites ${shape} hat ${shape === "Quadrat" ? "Seiten" : "Seiten"}, die nur ${p} % so lang sind.`), twoRects(a, b, shape, p)],
      steps: [
        {
          ...step(
          "Berechne die Seitenlängen und Flächeninhalte.",
          [
            text(`Seiten des zweiten ${shape}s: `, ngap(a2, "cm", [m(a, "Das ist noch die Seite des ersten " + shape + "s.")]), ...(shape === "Rechteck" ? [" und ", ngap(b2, "cm", [m(b, "Das ist noch die Seite des ersten " + shape + "s.")])] : [])),
            text("Fläche des ersten: ", ngap(A, "cm²")),
            text("Fläche des zweiten: ", ngap(A2, "cm²", [m(r6((A * p) / 100), `Du hast ${p} % der Fläche genommen. Rechne die Fläche aus den neuen Seitenlängen aus.`)])),
          ],
          shape === "Rechteck" ? `${p} % beider Seitenlängen: ${a} cm : 100 · ${p} und ${b} cm : 100 · ${p}. Fläche = Länge · Breite.` : `${p} % der Seitenlänge: ${a} cm : 100 · ${p}. Fläche = Länge · Breite.`,
          `Seiten: ${a2} cm${shape === "Rechteck" ? ` und ${b2} cm` : ""}. Flächen: ${a} · ${b} = ${fmt(A)} cm², ${a2} · ${b2} = ${nf(A2)} cm²`,
          ),
          worked: [
            { title: "Neue Seiten", text: `Jede Seite ist nur ${p} % so lang.`, calc: shape === "Rechteck" ? [`${a} cm : 100 · ${p} = ${nf(a2)} cm`, `${b} cm : 100 · ${p} = ${nf(b2)} cm`] : [`${a} cm : 100 · ${p} = ${nf(a2)} cm`], show: [twoRects(a, b, shape, p, { a2, b2 })] },
            { title: "Flächen", text: "Fläche = Länge · Breite.", calc: [`erstes: ${a} · ${b} = ${fmt(A)} cm²`, `zweites: ${nf(a2)} · ${nf(b2)} = ${nf(A2)} cm²`] },
          ],
        },
        step(
          "Wie viel Prozent der ersten Fläche hat das zweite?",
          [text(`${nf(A2)} cm² von ${fmt(A)} cm² = `, pgap(q, [m(p, `Die Seiten sind ${p} % so lang – die Fläche schrumpft aber stärker, weil beide Seiten kleiner werden.`), m(2 * p, "Die Fläche wird kleiner, nicht größer.")]))],
          "Teile die neue Fläche durch die alte und nimm mal 100.",
          `${nf(A2)} : ${fmt(A)} · 100 = ${pc(q)} – das ist ${p} % von ${p} %, nicht ${p} %.`,
        ),
      ],
    };
  }
  const topic = pick(rng, CLASS_TOPICS);
  if (level === 1) {
    // nur ganze Prozentsätze: der Bruch lässt sich (nach dem Kürzen) auf den Nenner 100 erweitern
    const valid = (n: number) => Array.from({ length: n - 2 }, (_, i) => i + 2).filter((w) => isInt((w * 100) / n));
    const conflict = rng() < 0.6;
    const [n1, n2, w1, w2] = draw(() => {
      const a = pick(rng, [20, 25, 30, 32, 24, 28]);
      const b = pick(rng, [20, 25, 30, 32, 24, 28]);
      return [a, b, pick(rng, valid(a)), pick(rng, valid(b))];
    }, ([a, b, x, y]) => a !== b && Math.abs((x * 100) / a - (y * 100) / b) >= 2 && x !== y && ((x > y) !== ((x * 100) / a > (y * 100) / b)) === conflict);
    const p1 = r6((w1 * 100) / n1);
    const p2 = r6((w2 * 100) / n2);
    return {
      context: "vergleich: " + topic.key,
      intro: [text(`In der 7a (${n1} Kinder) ${topic.t.split(" ")[0]} ${w1} Kinder ${topic.t.split(" ").slice(1).join(" ")}, in der 7b (${n2} Kinder) sind es ${w2}.`)],
      steps: [step(
        "Schreibe beide Anteile als Bruch, bringe sie auf den Nenner 100 und gib sie in Prozent an. In welcher Klasse ist der Anteil größer?",
        [
          text("7a: ", ...anteilKette(w1, n1)),
          text("7b: ", ...anteilKette(w2, n2)),
          text("Der Anteil ist größer in der ", selM(["7a", "7b"], p1 > p2 ? 0 : 1, () => `7a: ${nf(p1)} %, 7b: ${nf(p2)} % – vergleiche die beiden Anteile.`), "."),
        ],
        "Die Klassen sind verschieden groß. Vergleiche deshalb die Anteile, nicht die Anzahlen. Ist der Nenner kein Teiler von 100, kürze zuerst.",
        `7a: ${kettenText(w1, n1)}, 7b: ${kettenText(w2, n2)} → größer in der ${p1 > p2 ? "7a" : "7b"}.${(w1 > w2) !== (p1 > p2) ? " Die größere Anzahl allein entscheidet nicht." : ""}`,
      )],
    };
  }
  const { n1, n2, p1, p2 } = draw(() => ({
    n1: pick(rng, [20, 25, 24, 30, 28, 32, 16, 26, 22]),
    n2: pick(rng, [20, 25, 24, 30, 28, 32, 16, 26, 22]),
    p1: pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 12.5]),
    p2: pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 12.5]),
  }), (x) => x.n1 !== x.n2 && x.p1 !== x.p2 && isInt((x.n1 * x.p1) / 100) && isInt((x.n2 * x.p2) / 100) && maxDec((((x.n1 * x.p1) / 100 + (x.n2 * x.p2) / 100) * 100) / (x.n1 + x.n2), 1));
  const w1 = (n1 * p1) / 100;
  const w2 = (n2 * p2) / 100;
  const pAll = r6(((w1 + w2) * 100) / (n1 + n2));
  const otherValues = new Set([w1, w2, w1 + w2, n1, n2, n1 + n2, p1, p2]);
  const pAllMist = [
    m(r6(p1 + p2), "Prozentsätze verschieden großer Gruppen darf man nicht addieren. Rechne mit den Anzahlen."),
    m(r6((p1 + p2) / 2), "Der Mittelwert der Prozentsätze passt nur bei gleich großen Klassen. Rechne mit den Anzahlen."),
  ].filter((x) => !otherValues.has(x.value));
  return {
    context: "gemeinsam: " + topic.key,
    intro: [text(`In der 7a (${n1} Kinder) ${topic.t.split(" ")[0]} ${pc(p1)} der Kinder ${topic.t.split(" ").slice(1).join(" ")}, in der 7b (${n2} Kinder) ${pc(p2)}.`)],
    steps: [step(
      "Wie viel Prozent aller Kinder beider Klassen sind das?",
      [
        text("Anzahl 7a: ", ngap(w1, "Kinder"), "   Anzahl 7b: ", ngap(w2, "Kinder")),
        text("zusammen: ", ngap(w1 + w2, "Kinder"), " von ", ngap(n1 + n2, "Kindern")),
        text("Anteil: ", pgap(pAll, pAllMist)),
      ],
      "Rechne erst die Anzahlen aus. Der neue Grundwert sind alle Kinder beider Klassen.",
      `${pc(p1)} von ${n1} = ${w1}, ${pc(p2)} von ${n2} = ${w2}; ${w1 + w2} von ${n1 + n2} = ${pc(pAll)} (nicht ${pc(r6(p1 + p2))})`,
    )],
  };
}

// ===========================================================================
// Streifzug: Prozentuale Veränderungen
// ===========================================================================

// pveraend-um-auf -------------------------------------------------------------

interface UmAufCtx { key: string; up: boolean; aux?: string; t: (a: string, b: string) => string; u: string; what: string; verb: string; G: number[]; xs: number[] }

const UMAUF_CTX: UmAufCtx[] = [
  { key: "fahrrad", up: false, t: (a, b) => `Ein Fahrrad kostete ${a}. Im Schlussverkauf kostet es ${b}.`, u: "€", what: "Der Preis", verb: "gesenkt", G: [200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900], xs: [10, 15, 20, 25, 30, 40] },
  { key: "sneaker", up: false, t: (a, b) => `Ein Paar Sneaker kostete ${a}. Jetzt kostet es ${b}.`, u: "€", what: "Der Preis", verb: "gesenkt", G: [60, 70, 80, 90, 100, 110, 120, 140, 160], xs: [10, 20, 25, 30, 40, 50] },
  { key: "monatskarte", up: true, t: (a, b) => `Eine Monatskarte kostete ${a}. Jetzt kostet sie ${b}.`, u: "€", what: "Der Preis", verb: "erhöht", G: [20, 25, 30, 35, 40, 45, 50, 60], xs: [5, 10, 15, 20] },
  { key: "verein", up: true, t: (a, b) => `Ein Ruderverein hatte ${a} Mitglieder. Ein Jahr später sind es ${b}.`, u: "", what: "Die Mitgliederzahl", aux: "ist", verb: "gestiegen", G: [80, 100, 120, 140, 150, 160, 180, 200, 240, 300], xs: [5, 10, 15, 20, 25] },
  { key: "dorf", up: false, t: (a, b) => `Ein Dorf hatte ${a} Einwohner. Heute sind es ${b}.`, u: "", what: "Die Einwohnerzahl", aux: "ist", verb: "gesunken", G: [400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000], xs: [5, 10, 15, 20] },
  { key: "miete", up: true, t: (a, b) => `Die Miete für einen Proberaum betrug ${a}. Jetzt beträgt sie ${b}.`, u: "€", what: "Die Miete", verb: "erhöht", G: [100, 150, 200, 250, 300, 350, 400, 500], xs: [5, 10, 15, 20, 25] },
];

function umAuf(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, UMAUF_CTX);
    const { G, x } = draw(() => ({ G: pick(rng, c.G), x: pick(rng, c.xs) }), (v) => isInt((v.G * v.x) / 100) && (c.up || v.x <= 50));
    const W = (G * x) / 100;
    const nw = c.up ? G + W : G - W;
    const q = (v: number) => (c.u ? `${fmt(v)} ${c.u}` : fmt(v));
    // Rollen: 0 = von (alt), 1 = um (Änderung), 2 = auf (neu), 3 = falsche Richtung; je Feld neu gemischt
    const pctBase = [100, x, c.up ? 100 + x : 100 - x, c.up ? 100 - x : 100 + x].map((v) => `${v} %`);
    const valBase = [G, W, nw, c.up ? G - W : G + W].map((v) => q(v));
    const ROLE_MSG = [
      "Das ist der alte Wert – er gehört zu „von“.",
      "Das ist die Änderung – sie gehört zu „um“.",
      "Das ist der neue Wert – er gehört zu „auf“.",
      c.up ? "Der Wert ist gestiegen – der neue Wert muss größer sein als der alte." : "Der Wert ist gesunken – der neue Wert muss kleiner sein als der alte.",
    ];
    const roleSel = (base: string[], role: number) => {
      const order = shuffle(rng, [0, 1, 2, 3]);
      return selM(order.map((r) => base[r]), order.indexOf(role), (i) => ROLE_MSG[order[i]]);
    };
    return {
      context: "um-auf: " + c.key,
      intro: [text(c.t(q(G), q(nw)))],
      steps: [step(
        "Vervollständige die beiden Sätze.",
        [
          text(`${c.what} ${c.aux ?? "wurde"} von `, roleSel(pctBase, 0), " um ", roleSel(pctBase, 1), " auf ", roleSel(pctBase, 2), ` ${c.verb}.`),
          text(`${c.what} ${c.aux ?? "wurde"} von `, roleSel(valBase, 0), " um ", roleSel(valBase, 1), " auf ", roleSel(valBase, 2), ` ${c.verb}.`),
        ],
        "„von“ ist der alte Wert (100 %), „um“ die Änderung, „auf“ der neue Wert.",
        `Änderung: ${c.up ? `${q(nw)} − ${q(G)}` : `${q(G)} − ${q(nw)}`} = ${q(W)}. ${q(W)} von ${q(G)} sind ${x} %. Also von 100 % um ${x} % auf ${c.up ? 100 + x : 100 - x} %.`,
      )],
    };
  }
  const up = level === 2;
  const pool = up ? [2.9, 5, 8, 12, 15, 1.5, 3.2, 20, 25, 4.5, 0.8, 30, 50, 2.5, 6, 7.5] : [10, 15, 20, 25, 30, 35, 40, 45, 5, 12, 60, 8];
  const xs = shuffle(rng, pool).slice(0, 3);
  const rows: Inline[][][] = xs.map((x) => {
    const auf = r6(up ? 100 + x : 100 - x);
    const givenUm = rng() < 0.5;
    const umCell: Inline[] = givenUm ? [pc(x)] : [pgap(x, [m(auf, "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“)."), m(r6(up ? 100 - x : x + 100), "Achte auf die Richtung.")])];
    const aufCell: Inline[] = givenUm ? [pgap(auf, [m(x, "Das ist die Änderung („um“). Gefragt ist der neue Prozentsatz („auf“)."), m(r6(up ? 100 - x : 100 + x), up ? "Bei einer Steigerung kommt etwas zu den 100 % dazu." : "Bei einer Senkung wird von 100 % etwas abgezogen.")])] : [pc(auf)];
    return [umCell, aufCell];
  });
  return {
    context: up ? "steigerung" : "senkung",
    steps: [step(
      "Fülle die Tabelle aus.",
      [{ t: "table", head: [[up ? "Steigerung um" : "Senkung um"], [up ? "Steigerung auf" : "Senkung auf"]], rows }],
      up ? "Der alte Wert ist 100 %. Bei einer Steigerung um x % steigt er auf 100 % + x %." : "Der alte Wert ist 100 %. Bei einer Senkung um x % sinkt er auf 100 % − x %.",
      xs.map((x) => `um ${pc(x)} → auf ${pc(r6(up ? 100 + x : 100 - x))}`).join(" | "),
    )],
  };
}

// pveraend-neuer-wert ---------------------------------------------------------

const UP_ITEMS = [
  { key: "monatskarte", t: (G: string, p: string) => `Eine Schülermonatskarte kostet ${G}. Im neuen Jahr wird sie um ${p} teurer.`, q: "Wie viel kostet die Monatskarte jetzt?", min: 20, max: 60 },
  { key: "verein", t: (G: string, p: string) => `Der Jahresbeitrag im Schwimmverein beträgt ${G}. Er wird um ${p} erhöht.`, q: "Wie hoch ist der Beitrag jetzt?", min: 60, max: 300 },
  { key: "handy", t: (G: string, p: string) => `Ein Handyvertrag kostet ${G} im Monat. Der Preis steigt um ${p}.`, q: "Wie viel kostet der Vertrag jetzt im Monat?", min: 10, max: 40 },
  { key: "kino", t: (G: string, p: string) => `Eine Familienkarte fürs Kino kostet ${G}. Der Preis wird um ${p} erhöht.`, q: "Wie viel kostet die Familienkarte jetzt?", min: 20, max: 40 },
  { key: "freizeitpark", t: (G: string, p: string) => `Eine Jahreskarte für den Freizeitpark kostet ${G}. Sie wird um ${p} teurer.`, q: "Wie viel kostet die Jahreskarte jetzt?", min: 80, max: 200 },
];

function neuerWert(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const vat = pick(rng, [19, 19, 7]);
    const it = vat === 19
      ? pick(rng, [{ n: "eine Kamera", a: 80, b: 400 }, { n: "einen Fahrradhelm", a: 30, b: 120 }, { n: "ein Paar Inliner", a: 50, b: 150 }, { n: "einen Kopfhörer", a: 20, b: 200 }, { n: "eine Spielekonsole", a: 250, b: 450 }, { n: "einen Rucksack", a: 25, b: 90 }])
      : pick(rng, [{ n: "ein Kochbuch", a: 12, b: 30 }, { n: "einen Jugendroman", a: 8, b: 18 }, { n: "einen Atlas", a: 15, b: 40 }, { n: "ein Lexikon", a: 20, b: 50 }, { n: "einen Korb Obst", a: 8, b: 25 }]);
    const item = it.n;
    const net = draw(() => randInt(rng, it.a, it.b - 1) * 100 + pick(rng, [0, 50, 90, 95, 99, 20, 40, 75]), (c) => (c * vat) % 100 !== 0);
    const exact = (net * (100 + vat)) / 100;
    const gross = roundDiv(net * (100 + vat), 100);
    const tax = (net * vat) / 100;
    return {
      context: "mwst: " + item,
      intro: [text(`Ein Laden kauft ${item} beim Großhändler für ${eur2(net)} (Nettopreis). Auf der Rechnung kommen ${vat} % Mehrwertsteuer dazu.`)],
      steps: [step(
        "Wie hoch ist der Rechnungsbetrag mit Mehrwertsteuer? Runde auf Cent.",
        [text("Preis mit Mehrwertsteuer: ", egap(gross, [
          { value: exact, message: "Richtig gerechnet – jetzt noch auf Cent runden.", remark: true },
          mc(Math.round(tax), `Das ist nur die Mehrwertsteuer (Faktor 0,${vat < 10 ? "0" + vat : vat}). Der neue Preis ist ${vat === 19 ? "1,19" : "1,07"}-mal so groß wie der alte.`),
          mc(net + vat * 100, `Du hast ${vat} € addiert. Es sind ${vat} % vom Preis.`),
          mc(Math.floor(exact), "Runde kaufmännisch: Ab einer 5 an der dritten Stelle nach dem Komma wird aufgerundet."),
          mc(net - Math.round(tax), "Die Mehrwertsteuer kommt dazu – der Preis wird größer."),
        ]))],
        `Der Preis steigt auf ${100 + vat} %. Multipliziere mit ${vat === 19 ? "1,19" : "1,07"} und runde auf Cent.`,
        `${eur2(net)} · ${vat === 19 ? "1,19" : "1,07"} = ${nf(exact / 100)} € ≈ ${eur2(gross)}`,
      )],
    };
  }
  const down = rng() < 0.6;
  if (level === 2) {
    if (rng() < 0.4) {
      const c = pick(rng, [
        { key: "werkstatt", t: "Die Rechnung der Fahrradwerkstatt beträgt" },
        { key: "waschmaschine", t: "Familie Yilmaz kauft eine Waschmaschine für" },
        { key: "klassenfahrt", t: "Die Rechnung der Jugendherberge für die Klassenfahrt beträgt" },
        { key: "heizung", t: "Die Rechnung für die Heizungswartung beträgt" },
      ]);
      const s = pick(rng, [2, 3]);
      const G = randInt(rng, 80, 1200) * 100;
      const off = (G * s) / 100;
      return {
        context: "skonto: " + c.key,
        intro: [text(`${c.t} ${eur2(G)}. Wer innerhalb von 10 Tagen bezahlt, darf ${s} % Skonto abziehen.`)],
        steps: [step(
          "Wie viel muss man bei Zahlung mit Skonto überweisen?",
          [text("Zahlbetrag: ", egap(G - off, [mc(off, "Das ist das Skonto selbst. Zieh es vom Rechnungsbetrag ab."), mc(G - s * 100, `Du hast ${s} € abgezogen. Es sind ${s} % vom Rechnungsbetrag.`), mc(G + off, "Beim Skonto wird der Betrag kleiner.")]))],
          `Man zahlt nur noch ${100 - s} % – also mal 0,${100 - s}.`,
          `${s} % von ${eur2(G)} = ${eur2(off)}; ${eur2(G)} − ${eur2(off)} = ${eur2(G - off)} (oder ${eur2(G)} · 0,${100 - s})`,
        )],
      };
    }
  }
  const ps = level === 1 ? (down ? [10, 20, 25, 30] : [10, 20, 50, 25]) : [15, 30, 35, 12, 8, 40, 5, 45];
  const p = pick(rng, ps);
  const it = pick(rng, SALE_ITEMS);
  const up = pick(rng, UP_ITEMS);
  const [lo, hi] = down ? [it.min, it.max] : [up.min, up.max];
  const G = level === 1
    ? draw(() => randInt(rng, Math.ceil(lo / 10), Math.floor(hi / 10)) * 1000, (g) => isInt((g * p) / 100))
    : draw(() => randInt(rng, lo, hi) * 100 + pick(rng, [0, 90, 50, 95, 99, 40]), (g) => isInt((g * p) / 100));
  const W = (G * p) / 100;
  const nw = down ? G - W : G + W;
  const f = down ? 100 - p : 100 + p;
  const intro = down ? `${it.name} kostet ${eur(G)}. Im Schlussverkauf gibt es ${p} % Rabatt.` : up.t(eur(G), `${p} %`);
  const nwMist = [mc(W, `Das ist die Änderung. ${down ? "Zieh sie vom alten Preis ab." : "Addiere sie zum alten Preis."}`), mc(down ? G + W : G - W, down ? "Beim Rabatt wird der Preis kleiner." : "Bei einer Erhöhung wird der Preis größer."), mc(down ? G - p * 100 : G + p * 100, `Du hast ${p} € ${down ? "abgezogen" : "addiert"}. Es sind aber ${p} % vom Preis.`)];
  const fText = `${Math.floor(f / 100)},${String(f % 100).padStart(2, "0")}`.replace(/,?0+$/, "") || "0";
  const expl = `${p} % von ${eur2(G)} = ${eur2(W)}; ${eur2(G)} ${down ? "−" : "+"} ${eur2(W)} = ${eur2(nw)} (oder ${eur2(G)} · ${fText})`;
  if (level === 1) {
    return {
      context: (down ? "rabatt: " + it.key : "erhoehung: " + up.key),
      intro: [text(intro)],
      steps: [
        step(down ? "Um wie viel Euro wird der Preis gesenkt?" : "Um wie viel Euro steigt der Preis?", [text("Änderung: ", egap(W, [mc(G, "Das ist der alte Preis. Gefragt ist nur die Änderung in Euro."), mc(p * 100, `${p} % sind nicht ${p} €.`)]))], `${p} % von ${eur(G)}: erst 1 % oder einen bequemen Bruch nutzen.`, `${p} % von ${eur2(G)} = ${eur2(W)}`),
        step(down ? `Wie viel kostet ${it.nom} jetzt?` : up.q, [text("neuer Preis: ", egap(nw, nwMist)), { t: "strip", labels: down ? [`neuer Preis (${100 - p} %)`, `Rabatt (${p} %)`] : [`alter Preis (100 %)`, `Zuschlag (${p} %)`], values: down ? [100 - p, p] : [100, p], colors: ["green", "coral"], showValues: false, scale: true, scaleMax: down ? 100 : 100 + p }], down ? "Zieh die Änderung vom alten Preis ab." : "Addiere die Änderung zum alten Preis.", expl),
      ],
    };
  }
  return {
    context: (down ? "rabatt: " + it.key : "erhoehung: " + up.key),
    intro: [text(intro)],
    steps: [step(down ? `Wie viel kostet ${it.nom} jetzt?` : up.q, [text("neuer Preis: ", egap(nw, nwMist))], `Rechne die Änderung aus – oder rechne direkt mit dem Faktor ${fText}.`, expl)],
  };
}

// pveraend-prozentsatz --------------------------------------------------------

interface ChCtx { key: string; u: "€" | ""; t: (a: string, b: string, first: "alt" | "neu") => string; what: string; G: [number, number, number]; upOnly?: boolean; pMax: number }

const CH_CTX: ChCtx[] = [
  { key: "fahrschein", u: "€", t: (a, b, f) => (f === "alt" ? `Ein Busfahrschein kostete ${a}. Jetzt kostet er ${b}.` : `Ein Busfahrschein kostet jetzt ${b}. Vorher kostete er ${a}.`), what: "der Preis", G: [120, 400, 10], upOnly: true, pMax: 30 },
  { key: "eis", u: "€", t: (a, b, f) => (f === "alt" ? `Eine Kugel Eis kostete letzten Sommer ${a}, in diesem Sommer ${b}.` : `Eine Kugel Eis kostet in diesem Sommer ${b}, letzten Sommer waren es ${a}.`), what: "der Preis", G: [100, 200, 10], upOnly: true, pMax: 30 },
  { key: "verein", u: "", t: (a, b, f) => (f === "alt" ? `Ein Gartenverein hatte ${a} Mitglieder. Jetzt sind es ${b}.` : `Ein Gartenverein hat jetzt ${b} Mitglieder. Vor einem Jahr waren es ${a}.`), what: "die Mitgliederzahl", G: [80, 400, 4], pMax: 50 },
  { key: "freibad", u: "", t: (a, b, f) => (f === "alt" ? `Im Juni kamen ${a} Gäste ins Freibad, im Juli ${b}.` : `Im Juli kamen ${b} Gäste ins Freibad, im Juni waren es ${a}.`), what: "die Besucherzahl", G: [2000, 9000, 100], pMax: 60 },
  { key: "taschengeld", u: "€", t: (a, b, f) => (f === "alt" ? `Paul bekam ${a} Taschengeld im Monat. Jetzt bekommt er ${b}.` : `Paul bekommt jetzt ${b} Taschengeld im Monat. Vorher waren es ${a}.`), what: "das Taschengeld", G: [1000, 4000, 100], upOnly: true, pMax: 50 },
  { key: "schule", u: "", t: (a, b, f) => (f === "alt" ? `Eine Schule hatte ${a} Schülerinnen und Schüler. Im neuen Schuljahr sind es ${b}.` : `Eine Schule hat im neuen Schuljahr ${b} Schülerinnen und Schüler, im letzten Jahr waren es ${a}.`), what: "die Schülerzahl", G: [400, 1200, 20], pMax: 20 },
];

function veraendProzentsatz(level: Level, rng: Rng): Draft {
  const c = pick(rng, CH_CTX);
  const up = c.upOnly || rng() < 0.55;
  const pMaxHere = up ? c.pMax : Math.min(c.pMax, c.key === "freibad" ? 20 : c.pMax);
  let G: number;
  let nw: number;
  let p: number;
  if (level === 3) {
    ({ G, nw } = draw(() => {
      const g = c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2]));
      const d0 = randInt(rng, Math.max(1, Math.round(g * 0.03)), Math.round((g * pMaxHere) / 100));
      const d = c.u === "€" ? Math.max(10, Math.round(d0 / 10) * 10) : d0;
      return { G: g, nw: up ? g + d : g - d };
    }, (x) => !maxDec((Math.abs(x.nw - x.G) * 100) / x.G, 1) && (Math.abs(x.nw - x.G) * 100) / x.G <= pMaxHere + 1e-9));
    p = Math.abs(nw - G) * 100 / G;
  } else {
    const ps = (level === 1 ? [5, 10, 20, 25, 50] : [4, 6, 8, 12, 15, 30, 40, 60, 75, 35, 2]).filter((x) => x <= pMaxHere);
    ({ G, p } = draw(() => ({ G: c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2])), p: pick(rng, ps) }), (x) => isInt((x.G * x.p) / 100) && (level === 2 || x.G % 10 === 0) && (c.u !== "€" || ((x.G * x.p) / 100) % 5 === 0)));
    nw = up ? G + (G * p) / 100 : G - (G * p) / 100;
  }
  const d = Math.abs(nw - G);
  const q = (v: number) => (c.u === "€" ? eur(v) : fmt(v));
  const first = level === 1 ? "alt" : pick(rng, ["alt", "neu"] as const);
  const shown = level === 3 ? roundTo(p, 1) : r6(p);
  const wrongBase = r6((d * 100) / nw);
  const mist = [
    ...mr(wrongBase, "Du hast den neuen Wert als Grundwert genommen. Grundwert ist der alte Wert (vor der Änderung)."),
    m(r6((nw * 100) / G), "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“)."),
    m(level === 3 ? roundTo((nw * 100) / G, 1) : r6((nw * 100) / G), "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“)."),
    m(c.u === "€" ? d / 100 : d, c.u === "€" ? "Das ist die Änderung in Euro. Wie viel Prozent vom alten Preis ist das?" : "Das ist die Änderung als Anzahl. Wie viel Prozent vom alten Wert ist das?"),
    ...(level === 3 ? [m(r6(Math.floor(p * 10) / 10), "Beim Runden auf Zehntel: Schau auf die Hundertstel – ab 5 wird aufgerundet."), { value: r6(p), message: "Richtig gerechnet – runde noch auf Zehntel.", remark: true }, { value: roundTo(p, 2), message: "Richtig gerechnet – runde noch auf Zehntel.", remark: true }] : []),
  ];
  const vStr = up ? "gestiegen" : "gesunken";
  return {
    context: "aenderung: " + c.key,
    intro: [text(c.t(q(G), q(nw), first))],
    steps: [step(
      `Um wie viel Prozent ist ${c.what} ${vStr}?${level === 3 ? " Runde auf Zehntel." : ""}`,
      [text(`${capitalize(c.what)} ist um `, level === 3 ? "etwa " : "", pgap(shown, mist), ` ${vStr}.`)],
      "Grundwert ist immer der alte Wert. Wie groß ist die Änderung, und wie viel Prozent vom alten Wert ist sie?",
      `Änderung: ${q(d)}; ${q(d)} von ${q(G)} = ${level === 3 ? `${nf(roundTo(p, 3))} … % ≈ ${pc(shown)}` : pc(shown)}`,
    )],
  };
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// pveraend-ursprungswert ------------------------------------------------------

function ursprungswert(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (rng() < 0.6) {
      const vat = pick(rng, [19, 19, 7]);
      const item = vat === 19 ? pick(rng, ["ein Tablet", "eine Gitarre", "ein Fahrradhelm", "ein Smartwatch-Armband", "ein Schreibtischstuhl"]) : pick(rng, ["ein Buch", "ein Sack Kartoffeln", "eine Zeitschrift im Jahresabo", "ein Kinderbuch"]);
      const net = randInt(rng, vat === 19 ? 20 : 5, vat === 19 ? 400 : 60) * 100;
      const gross = (net * (100 + vat)) / 100;
      return {
        context: "netto: " + vat,
        intro: [text(`Im Laden kostet ${item} ${eur2(gross)}. Darin sind ${vat} % Mehrwertsteuer enthalten.`)],
        steps: [step(
          "Wie hoch ist der Preis ohne Mehrwertsteuer (Nettopreis)?",
          [text("Nettopreis: ", egap(net, [
            mc(roundDiv(gross * (100 - vat), 100), `Du hast ${vat} % vom Endpreis abgezogen. Die ${vat} % wurden aber auf den Nettopreis aufgeschlagen: Endpreis ≙ ${100 + vat} %.`),
            mc(Math.floor((gross * (100 - vat)) / 100), `Du hast ${vat} % vom Endpreis abgezogen. Endpreis ≙ ${100 + vat} %.`),
            mc(gross - vat * 100, `Du hast ${vat} € abgezogen. Es sind ${vat} % vom Nettopreis.`),
            mc(roundDiv(gross * vat, 100 + vat), "Das ist die Mehrwertsteuer. Gesucht ist der Preis ohne sie."),
          ]))],
          `Der Endpreis entspricht ${100 + vat} % des Nettopreises. Teile durch ${vat === 19 ? "1,19" : "1,07"}.`,
          `${100 + vat} % ≙ ${eur2(gross)}; 100 % ≙ ${eur2(gross)} : ${vat === 19 ? "1,19" : "1,07"} = ${eur2(net)}`,
        )],
      };
    }
    const c = pick(rng, [
      { key: "einwohner", t: (p: string, n: string) => `Die Einwohnerzahl einer Stadt ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Einwohner hatte die Stadt vorher?", a: "Vorher: " },
      { key: "besucher", t: (p: string, n: string) => `Die Zahl der Besucher im Zoo ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Besucher waren es vorher?", a: "Vorher: " },
      { key: "mitglieder", t: (p: string, n: string) => `Die Mitgliederzahl eines Sportvereins ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Mitglieder waren es vorher?", a: "Vorher: " },
    ]);
    const pt = pick(rng, [24, 16, 32, 48, 8, 12, 25, 36, 64]); // Zehntel-Prozent
    const { G } = draw(() => ({ G: randInt(rng, 4, 400) * 125 }), (x) => isInt((x.G * (1000 + pt)) / 1000) && x.G >= 1000);
    const nw = (G * (1000 + pt)) / 1000;
    const p = pt / 10;
    return {
      context: "steigerung: " + c.key,
      intro: [text(c.t(pc(p), fmt(nw)))],
      steps: [step(
        `${c.q}`,
        [text(c.a, ngap(G, undefined, [m(Math.round(nw - (nw * p) / 100), `Du hast ${pc(p)} vom neuen Wert abgezogen. Die ${pc(p)} beziehen sich aber auf den alten Wert: ${fmt(nw)} ≙ ${nf(100 + p)} %.`)], 6))],
        `Der neue Wert entspricht ${nf(100 + p)} % des alten Werts. Teile durch ${nf(1 + p / 100)}.`,
        `${nf(100 + p)} % ≙ ${fmt(nw)}; 100 % ≙ ${fmt(nw)} : ${nf(1 + p / 100)} = ${fmt(G)}`,
      )],
    };
  }
  const it = pick(rng, SALE_ITEMS);
  if (level === 1) {
    const keep = pick(rng, [50, 80, 90, 60, 40, 70]);
    const G = draw(() => randInt(rng, it.min, it.max) * 100, (g) => g % 1000 === 0 || isInt((g * keep) / 100 / (keep / 10)));
    const nw = (G * keep) / 100;
    const ten = nw / (keep / 10);
    return {
      context: "auf: " + it.key,
      intro: [text(`${it.name} wurde im Schlussverkauf auf ${keep} % des alten Preises gesenkt. Jetzt kostet ${it.pr} ${eur2(nw)}.`)],
      steps: [
        step("Wie viel Euro sind 10 % des alten Preises?", [text(`${keep} % ≙ ${eur2(nw)}  →  10 % ≙ `, egap(ten, [mc(nw / 10, `${eur2(nw)} sind nicht 100 %, sondern ${keep} %. Teile durch ${keep / 10}.`)]))], `${keep} % sind ${keep / 10}-mal 10 %.`, `${eur2(nw)} : ${keep / 10} = ${eur2(ten)}`),
        step(`Wie viel hat ${it.nom} vorher gekostet?`, [text("100 % ≙ ", egap(G, [mc(nw + (nw * (100 - keep)) / 100, `Du hast ${100 - keep} % vom neuen Preis addiert. Die Prozente beziehen sich auf den alten Preis.`)]))], "100 % sind 10-mal 10 %.", `10 % ≙ ${eur2(ten)} → 100 % ≙ ${eur2(G)}`),
      ],
    };
  }
  const down = rng() < 0.75;
  const p = pick(rng, down ? [10, 20, 25, 30, 35, 40, 15] : [10, 20, 25, 5, 15]);
  const f = down ? 100 - p : 100 + p;
  const G = draw(() => randInt(rng, it.min, it.max) * 100 + pick(rng, [0, 0, 50, 90]), (g) => isInt((g * f) / 100));
  const nw = (G * f) / 100;
  const intro = down ? `${it.name} wurde um ${p} % reduziert und kostet jetzt ${eur2(nw)}.` : `Der Hersteller hat den Preis um ${p} % erhöht. ${it.name} kostet jetzt ${eur2(nw)}.`;
  return {
    context: (down ? "um-gesenkt: " : "um-erhoeht: ") + it.key,
    intro: [text(intro)],
    steps: [step(
      "Berechne den ursprünglichen Preis.",
      [
        text("Der neue Preis entspricht ", pgap(f, [m(p, `Das ist die Änderung. Der neue Preis ist ${down ? "100 % − " : "100 % + "}${p} %.`)]), " des alten Preises."),
        text("Alter Preis: ", egap(G, [{ ...mc(roundDiv(nw * (down ? 100 + p : 100 - p), 100), `Du hast ${p} % vom neuen Preis ${down ? "addiert" : "abgezogen"}. Die ${p} % beziehen sich aber auf den alten Preis.`), row: 3 }, { ...mc(Math.round((nw * 100) / p), "Du hast den neuen Preis durch den Änderungsprozentsatz geteilt. Teile durch den Prozentsatz, der zum neuen Preis gehört."), row: 3 }])),
      ],
      down ? "Der alte Preis ist 100 %. Wie viel Prozent sind nach der Senkung übrig?" : "Der alte Preis ist 100 %. Auf wie viel Prozent ist der Preis gestiegen?",
      `${f} % ≙ ${eur2(nw)}; 1 % ≙ ${eurAny(nw / f)}; 100 % ≙ ${eur2(G)}`,
    )],
  };
}

// pveraend-nacheinander -------------------------------------------------------

const CHAIN_CTX = [
  { key: "konsole", t: (G: string) => `Eine Spielekonsole kostet ${G}.`, G: [200, 250, 300, 400, 500] },
  { key: "fahrrad", t: (G: string) => `Ein Fahrrad kostet ${G}.`, G: [300, 400, 500, 600, 800, 1000] },
  { key: "ebike", t: (G: string) => `Ein E-Bike kostet ${G}.`, G: [1000, 1200, 2000, 2500, 3000] },
  { key: "abo", t: (G: string) => `Ein Zeitschriften-Abo kostet ${G} im Jahr.`, G: [40, 50, 60, 80, 100, 120] },
  { key: "tablet", t: (G: string) => `Ein Tablet kostet ${G}.`, G: [200, 300, 400, 500, 600] },
  { key: "zelt", t: (G: string) => `Ein Zelt kostet ${G}.`, G: [80, 100, 120, 150, 200, 250] },
];

const pctWord = (x: number) => (x > 0 ? `um ${x} % erhöht` : `um ${-x} % gesenkt`);

function nacheinander(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c = pick(rng, [
      { key: "ebike", t: (G: string, p: number) => `Ein neues E-Bike kostet ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", per: "Jahren", G: [1500, 2000, 2400, 2500, 3000, 3200, 4000], u: "€", ps: [10, 20, 25, 30, 40] },
      { key: "handy", t: (G: string, p: number) => `Ein neues Smartphone kostet ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", per: "Jahren", G: [300, 400, 500, 600, 800, 1000], u: "€", ps: [20, 25, 30, 40, 50] },
      { key: "auto", t: (G: string, p: number) => `Ein Auto kostet neu ${G}. Es verliert jedes Jahr ${p} % seines Werts.`, dir: -1, q: "Wert", per: "Jahren", G: [12000, 16000, 20000, 24000, 30000], u: "€", ps: [10, 15, 20, 25] },
      { key: "pflanze", t: (G: string, p: number) => `Wasserlinsen bedecken ${G} eines Teichs. Die Fläche wächst jede Woche um ${p} %.`, dir: 1, q: "Fläche", per: "Wochen", G: [2, 4, 5, 8, 10, 20], u: "m²", ps: [10, 20, 30, 50] },
      { key: "podcast", t: (G: string, p: number) => `Ein Schulpodcast hat ${G} Abonnenten. Die Zahl steigt jeden Monat um ${p} %.`, dir: 1, q: "Abonnentenzahl", per: "Monaten", G: [100, 200, 300, 400, 500], u: "", ps: [10, 20, 30, 50] },
      { key: "miete", t: (G: string, p: number) => `Die Miete für einen Vereinsraum beträgt ${G} im Monat. Sie steigt zwei Jahre hintereinander um jeweils ${p} %.`, dir: 1, q: "Miete", per: "Jahren", G: [200, 300, 400, 500, 600], u: "€", ps: [5, 10, 20] },
    ]);
    const p = pick(rng, c.ps);
    const G = pick(rng, c.G);
    const f = 100 + c.dir * p;
    const total = (f * f) / 100; // in %
    const change = r6(Math.abs(total - 100));
    const end = r6((G * f * f) / 10000);
    const q = (x: number) => (c.u === "€" ? eur(Math.round(x * 100)) : c.u ? `${nf(x)} ${c.u}` : nf(x));
    return {
      context: "gesamt: " + c.key,
      intro: [text(c.t(q(G), p))],
      steps: [step(
        `Berechne den Wert nach zwei ${c.per} und die gesamte prozentuale Änderung.`,
        [
          text("Faktor für einen Zeitraum: ", ngap(f / 100, undefined, [m(p / 100, "Das ist nur der Änderungsanteil. Der Faktor enthält auch den ursprünglichen Anteil (100 %).")])),
          text(`nach zwei ${c.per}: `, ngap(end, c.u || undefined, [m(r6((G * (100 + 2 * c.dir * p)) / 100), "Die zweite Änderung bezieht sich auf den Wert nach dem ersten Zeitraum, nicht auf den Anfangswert.")], 6)),
          text(`Änderung insgesamt: ${c.dir < 0 ? "−" : "+"}`, pgap(change, [m(2 * p, "Prozentsätze darf man nicht einfach addieren: Im zweiten Zeitraum ist der Grundwert ein anderer."), m(r6(total), "Das ist der neue Prozentsatz („auf“). Gefragt ist die Änderung („um“).")])),
        ],
        `Nach einem Zeitraum sind es ${f} % – also Faktor ${nf(f / 100)}. Zweimal hintereinander: Faktor mal Faktor.`,
        `${q(G)} · ${nf(f / 100)} · ${nf(f / 100)} = ${q(end)}; ${nf(f / 100)} · ${nf(f / 100)} = ${nf(r6((f * f) / 10000))} → ${nf(r6(total))} %, also ${c.dir < 0 ? "−" : "+"}${nf(change)} % (nicht ${c.dir < 0 ? "−" : "+"}${2 * p} %).`,
      )],
    };
  }
  const c = pick(rng, CHAIN_CTX);
  let a: number;
  let b: number;
  if (level === 1) {
    const x = pick(rng, [10, 20, 5, 50]);
    const sgn = rng() < 0.7 ? 1 : -1;
    a = sgn * x;
    b = sgn * x;
  } else {
    const kind = rng();
    if (kind < 0.5) {
      const x = pick(rng, [10, 20, 25, 50, 30, 40]);
      a = rng() < 0.5 ? x : -x;
      b = -a;
    } else if (kind < 0.75) {
      // Endpreis gleich: +25 %/−20 %, +100 %/−50 % (und umgekehrt)
      [a, b] = pick(rng, [[25, -20], [-20, 25], [100, -50], [-50, 100]] as [number, number][]);
    } else {
      [a, b] = pick(rng, [[30, -20], [50, -20], [50, -30], [-20, 30], [-20, 50], [-10, 20], [40, -25]] as [number, number][]);
    }
  }
  const G = draw(() => pick(rng, c.G) * 100, (g) => isInt((g * (100 + a)) / 100) && isInt((((g * (100 + a)) / 100) * (100 + b)) / 100));
  const v1 = (G * (100 + a)) / 100;
  const v2 = (v1 * (100 + b)) / 100;
  const cmp = v2 < G ? 0 : v2 === G ? 1 : 2;
  const s1 = step(
    a === b ? `Der Preis wird zweimal nacheinander ${pctWord(a)}. Berechne die neuen Preise.` : `Der Preis wird zuerst ${pctWord(a)} und danach ${pctWord(b)}. Berechne die neuen Preise.`,
    [
      text("nach der ersten Änderung: ", egap(v1, [mc(Math.abs((G * a) / 100), "Das ist nur die Änderung.")])),
      text("nach der zweiten Änderung: ", egap(v2, [mc((G * (100 + a + b)) / 100, `Die zweite Änderung bezieht sich auf den Betrag nach der ersten Änderung, nicht auf den Anfangspreis.`), mc(Math.abs((v1 * b) / 100), "Das ist nur die zweite Änderung.")])),
    ],
    "Die zweite Änderung wird vom Preis nach der ersten Änderung aus berechnet.",
    `${eur2(G)} · ${nf((100 + a) / 100)} = ${eur2(v1)}; ${eur2(v1)} · ${nf((100 + b) / 100)} = ${eur2(v2)}`,
  );
  const steps = [s1];
  if (level === 2) {
    steps[0] = {
      ...s1,
      content: [...s1.content, text("Der Endpreis ist ", selM(["kleiner als", "gleich", "größer als"], cmp, () => `Vergleiche deinen Endpreis mit dem Anfangspreis ${eur(G)}.`), ` der Anfangspreis ${eur(G)}.`)],
      explanation: s1.explanation + (cmp === 0 ? `. Das ist weniger als ${eur2(G)}: Die zweite Änderung wird von einem anderen Grundwert berechnet.` : cmp === 1 ? `. Das ist genau der Anfangspreis: ${nf((100 + a) / 100)} · ${nf((100 + b) / 100)} = 1.` : `. Das ist mehr als ${eur2(G)}: ${nf((100 + a) / 100)} · ${nf((100 + b) / 100)} = ${nf(r6(((100 + a) * (100 + b)) / 10000))} > 1.`),
    };
  }
  return { context: "nacheinander: " + c.key, intro: [text(c.t(eur(G)))], steps };
}

// ===========================================================================
// 2.5 Zinsrechnung (Jahreszinsen; Zinsen werden nie aufgerundet)
// ===========================================================================

interface ZCtx { key: string; kredit: boolean; t: (K: string, p: string, N: string) => string; K: [number, number] }

const ZCTX: ZCtx[] = [
  { key: "sparbuch", kredit: false, t: (K, p, N) => `${N} zahlt ${K} auf ein Sparkonto ein. Die Bank zahlt ${p} Zinsen pro Jahr.`, K: [200, 5000] },
  { key: "konfirmation", kredit: false, t: (K, p, N) => `${N} legt ${K} Geldgeschenke für ein Jahr zu einem Zinssatz von ${p} an.`, K: [300, 3000] },
  { key: "opa", kredit: false, t: (K, p, N) => `Opa legt für ${N} ${K} auf einem Tagesgeldkonto an. Der Zinssatz beträgt ${p} p. a. (pro Jahr).`, K: [1000, 20000] },
  { key: "klassenkasse", kredit: false, t: (K, p) => `Die Klassenkasse der 7b (${K}) liegt ein Jahr lang auf einem Konto mit ${p} Zinsen.`, K: [150, 1200] },
  { key: "foerderverein", kredit: false, t: (K, p) => `Der Förderverein der Schule legt ${K} für ein Jahr fest an. Zinssatz: ${p} p. a. (pro Jahr).`, K: [1000, 20000] },
  { key: "kredit-familie", kredit: true, t: (K, p) => `Familie Schulz leiht sich ${K} für ein Jahr bei der Bank. Der Zinssatz beträgt ${p} p. a. (pro Jahr).`, K: [2000, 30000] },
  { key: "kredit-verein", kredit: true, t: (K, p) => `Ein Sportverein nimmt für neue Tore einen Kredit über ${K} für ein Jahr auf. Zinssatz: ${p} p. a. (pro Jahr).`, K: [5000, 40000] },
];

/** Wer legt Geld an? (Subjekt im Singular) */
function saver(rng: Rng, N: string): { key: string; who: string } {
  return pick(rng, [
    { key: "kind", who: N },
    { key: "opa", who: `Opa ${pick(rng, ["Heinz", "Klaus", "Jürgen", "Mehmet"])}` },
    { key: "familie", who: `Familie ${pick(rng, ["Kaya", "Schulz", "Meyer", "Nowak"])}` },
    { key: "foerderverein", who: "Der Förderverein der Schule" },
    { key: "tante", who: `Tante ${pick(rng, ["Birgit", "Anke", "Sevgi", "Maren"])}` },
    { key: "patin", who: `Patentante ${pick(rng, ["Julia", "Katrin", "Aylin", "Sabine"])}` },
  ]);
}

/** Kapital in Cent aus dem Bereich des Kontexts, Vielfaches von step Euro */
const kIn = (rng: Rng, c: ZCtx, stepEur: number) => randInt(rng, Math.ceil(c.K[0] / stepEur), Math.floor(c.K[1] / stepEur)) * stepEur * 100;

const zAnswer = (c: ZCtx) => (c.kredit ? "Zinsen, die zu zahlen sind: " : "Zinsen nach einem Jahr: ");

// zins-begriffe ---------------------------------------------------------------

const ZB_RIGHT = ["Kapital K", "Zinssatz p %", "Zinsen Z"];
/** Rückmeldung beim Zuordnen, je nach richtigem Begriff */
const ZB_WHY = [
  "Der angelegte oder geliehene Betrag ist das Kapital.",
  "Die Angabe mit % ist der Zinssatz.",
  "Die Zinsen sind der Betrag, der nach einem Jahr dazukommt.",
  "Kapital und Zinsen zusammen ergeben den Kontostand nach einem Jahr.",
];

function zinsBegriffe(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 1) {
    const K = randInt(rng, 2, 40) * 100 * pick(rng, [1, 1, 10]);
    const p = pick(rng, [1, 2, 3, 4, 5]);
    const Z = (K * p) / 100;
    const si = randInt(rng, 0, K <= 1500 ? 3 : 2);
    const s = [
      `${N} legt ${fmt(K)} € für ein Jahr zu ${p} % an und bekommt ${fmt(Z)} € Zinsen.`,
      `Die Bank zahlt ${N} für ${fmt(K)} € Guthaben nach einem Jahr ${fmt(Z)} € Zinsen. Der Zinssatz beträgt ${p} %.`,
      `Für einen Kredit über ${fmt(K)} € zahlt ein Verein nach einem Jahr ${fmt(Z)} € Zinsen, das sind ${p} %.`,
      `Die Klassenkasse (${fmt(K)} €) bringt bei ${p} % Zinsen nach einem Jahr ${fmt(Z)} €.`,
    ][si];
    const items = shuffle(rng, [{ l: "Kapital", r: 0 }, { l: "Zinssatz", r: 1 }, { l: "Zinsen", r: 2 }]);
    const vals = shuffle(rng, [{ l: `${fmt(K)} €`, r: 0 }, { l: `${p} %`, r: 1 }, { l: `${fmt(Z)} €`, r: 2 }]);
    return {
      context: "begriffe: satz" + si,
      steps: [
        step(
          "Welcher Begriff der Prozentrechnung passt zu welchem Begriff der Zinsrechnung?",
          [matchM(items.map((i) => i.l), ["Grundwert G", "Prozentsatz p %", "Prozentwert W"], items.map((i) => i.r), (t) => ["Das Kapital ist das Ganze, auf das sich die Zinsen beziehen – wie der Grundwert.", "Der Zinssatz ist die Angabe mit % – wie der Prozentsatz.", "Die Zinsen sind der Teil, der dazukommt – wie der Prozentwert."][t], () => 1)],
          "Das Kapital ist das Ganze, auf das sich die Zinsen beziehen.",
          "Kapital ↔ Grundwert, Zinssatz ↔ Prozentsatz, Zinsen ↔ Prozentwert.",
        ),
        step(
          "Ordne die Angaben zu.",
          [text(s), matchM(vals.map((v) => v.l), ZB_RIGHT, vals.map((v) => v.r), (t) => ZB_WHY[t], () => 1)],
          "Das Kapital ist der angelegte oder geliehene Betrag. Die Zinsen sind der Betrag, der dazukommt.",
          `Kapital ${fmt(K)} €, Zinssatz ${p} %, Zinsen ${fmt(Z)} €.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const K = randInt(rng, 2, 90) * pick(rng, [10, 50, 100]);
    const p = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5, 0.5]);
    const Z = Math.floor(K * p) ; // Cent
    const [a, b] = shuffle(rng, NAMES).slice(0, 2);
    const s = pick(rng, [
      { key: "geschwister", t: `${a} leiht ${b} ${eur(K * 100)} für ein Jahr. Nach einem Jahr gibt ${b} das Geld zurück und legt ${eur2(Z)} dazu. Das sind ${pc(p)} des geliehenen Betrags.` },
      { key: "guthaben", t: `Auf ${a}s Konto liegen ${eur(K * 100)}. Die Bank zahlt ${pc(p)} pro Jahr und schreibt nach einem Jahr ${eur2(Z)} gut.` },
      { key: "kredit", t: `${a}s Eltern leihen sich ${eur(K * 100)} von der Bank. Für das erste Jahr müssen sie ${eur2(Z)} extra bezahlen, das sind ${pc(p)}.` },
      { key: "anlage", t: `Der Schulverein legt ${eur(K * 100)} für ein Jahr fest an und bekommt danach ${eur2(Z)} dazu. Die Bank zahlt dafür ${pc(p)}.` },
    ]);
    const vals = shuffle(rng, [{ l: eur(K * 100), r: 0 }, { l: pc(p), r: 1 }, { l: eur2(Z), r: 2 }]);
    return {
      context: "begriffe: " + s.key,
      intro: [text(s.t)],
      steps: [step(
        "Ordne die Angaben den Begriffen zu.",
        [matchM(vals.map((v) => v.l), ZB_RIGHT, vals.map((v) => v.r), (t) => ZB_WHY[t], () => 1)],
        "Das Kapital ist der geliehene bzw. angelegte Betrag, die Zinsen sind der Betrag, der dafür bezahlt wird.",
        `Kapital: ${eur(K * 100)}, Zinssatz: ${pc(p)}, Zinsen: ${eur2(Z)}.`,
      )],
    };
  }
  const Kc = randInt(rng, 20, 600) * 1000 / pick(rng, [1, 2, 10]);
  const K = Math.round(Kc);
  const p = pick(rng, [1, 1.5, 2, 2.5, 3, 0.5, 1.2]);
  const Z = Math.floor((K * p) / 100);
  const E = K + Z;
  const s = pick(rng, [
    `${N} hatte ${eur2(K)} auf dem Sparkonto. Die Bank zahlt ${pc(p)} pro Jahr und schreibt nach einem Jahr ${eur2(Z)} gut. Jetzt hat ${N} ${eur2(E)}.`,
    `Nach einem Jahr zeigt ${N}s Konto ${eur2(E)}. Zu Beginn waren es ${eur2(K)}. Die Bank zahlt ${pc(p)} pro Jahr, das brachte ${eur2(Z)}.`,
  ]);
  const vals = shuffle(rng, [{ l: eur2(K), r: 0 }, { l: pc(p), r: 1 }, { l: eur2(Z), r: 2 }, { l: eur2(E), r: 3 }]);
  return {
    context: "begriffe: kontostand" + (s.startsWith("Nach") ? "2" : "1"),
    intro: [text(s)],
    steps: [step(
      "Ordne die Angaben zu.",
      [matchM(vals.map((v) => v.l), [...ZB_RIGHT, "Kontostand nach einem Jahr (K + Z)"], vals.map((v) => v.r), (t) => ZB_WHY[t], (t) => (t === 1 ? 1 : 0))],
      "Der Kontostand nach einem Jahr ist nicht dasselbe wie die Zinsen: Er enthält das Kapital und die Zinsen.",
      `Kapital ${eur2(K)} + Zinsen ${eur2(Z)} = Kontostand ${eur2(E)}; Zinssatz ${pc(p)}.`,
    )],
  };
}

// zins-jahreszinsen -----------------------------------------------------------

function jahreszinsen(level: Level, rng: Rng): Draft {
  const c = pick(rng, ZCTX);
  const N = pick(rng, NAMES);
  let K: number; // Cent
  let pt: number; // Zehntel-Prozent
  if (level === 1) {
    K = kIn(rng, c, 100);
    pt = pick(rng, [20, 20, 30, 40]); // kein 1 %: sonst entfiele Schritt 2 (Schrittzahl variiert)
  } else if (level === 2) {
    K = kIn(rng, c, 10);
    pt = pick(rng, [5, 15, 23, 12, 8, 25, 17, 9, 35]);
  } else {
    pt = pick(rng, [5, 9, 12, 15, 21, 18, 23, 7, 13]);
    const needFloor = rng() < 0.9;
    const kStep = 1000 / gcd(pt, 1000);
    K = needFloor ? draw(() => randInt(rng, c.K[0] * 100, c.K[1] * 100), (k) => (k * pt) % 1000 !== 0) : kStep * randInt(rng, Math.ceil((c.K[0] * 100) / kStep), Math.floor((c.K[1] * 100) / kStep));
  }
  const exact = (K * pt) / 1000; // Cent
  const Z = Math.floor(exact);
  const p = pt / 10;
  const zMist = [
    ...(Z !== Math.ceil(exact) ? [{ ...mc(Math.ceil(exact), "Hier sollst du auf Cent abrunden – Zinsen werden nie aufgerundet."), row: 1 }] : []),
    { ...mc(K + Z, "Das ist schon der Kontostand. Gefragt sind nur die Zinsen."), row: 1 },
    { ...mc(Math.floor((K * 10) / pt), `Du hast durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`), row: 1 },
  ];
  const expl = `Z = ${eur2(K)} : 100 · ${nf(p)} = ${Z !== exact ? `${nf(exact / 100)} € → abgerundet ${eur2(Z)}` : eur2(Z)}`;
  if (level === 1) {
    return {
      context: "zinsen: " + c.key,
      intro: [text(c.t(eur(K), pc(p), N))],
      steps: [
        step("Berechne zuerst 1 % des Kapitals.", [text(`1 % von ${eur(K)} = `, egap(K / 100, [{ ...mc(K / 10, "Das ist der zehnte Teil. 1 % ist der hundertste Teil."), row: 1 }]))], "1 % ist der hundertste Teil: Teile durch 100.", `${eur(K)} : 100 = ${eur2(K / 100)}`),
        ...(p === 1 ? [] : [step(`Wie viel Euro Zinsen ${c.kredit ? "fallen" : "gibt es"} nach einem Jahr${c.kredit ? " an" : ""}?`, [text(zAnswer(c), egap(Z, zMist))], `Nimm den 1-%-Wert mal ${nf(p)}.`, `${pc(p)} ≙ ${eur2(K / 100)} · ${nf(p)} = ${eur2(Z)}`)]),
      ],
    };
  }
  return {
    context: "zinsen: " + c.key,
    intro: [text(c.t(eur(K), pc(p), N))],
    steps: [step(
      `Berechne die Jahreszinsen.${level === 3 ? " Runde auf Cent ab." : ""}`,
      [text(zAnswer(c), egap(Z, level === 3 ? [...zMist, ...(Z !== exact ? [{ value: exact, message: "Richtig gerechnet – runde noch auf Cent ab.", remark: true }] : [])] : zMist))],
      "Zinsen = Kapital · Zinssatz. Rechne erst 1 % des Kapitals, dann mal den Zinssatz.",
      expl,
    )],
  };
}

// zins-zinssatz ---------------------------------------------------------------

function zinssatz(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const c = pick(rng, [
      { key: "auto", t: (K: string, R: string) => `Für den Kauf eines Autos leiht sich Frau Müller ${K} für ein Jahr. Nach einem Jahr zahlt sie ${R} zurück.` },
      { key: "kueche", t: (K: string, R: string) => `Familie Öztürk finanziert eine neue Küche mit einem Kredit über ${K}. Nach einem Jahr zahlt sie ${R} zurück.` },
      { key: "roller", t: (K: string, R: string) => `Herr Lange leiht sich ${K} für einen Motorroller. Nach einem Jahr sind ${R} zurückzuzahlen.` },
      { key: "geschwister", t: (K: string, R: string) => `${N} leiht der großen Schwester ${K} für ein Jahr. Nach einem Jahr bekommt ${N} ${R} zurück.` },
    ]);
    const pt = c.key === "geschwister" ? pick(rng, [10, 15, 20, 25, 30, 40, 50]) : pick(rng, [35, 42, 55, 69, 89, 75, 48, 62, 39, 25, 30, 20]);
    const K = c.key === "geschwister" ? randInt(rng, 2, 30) * 1000 : c.key === "roller" ? randInt(rng, 3, 8) * 50000 : randInt(rng, 4, 40) * 50000;
    const Z = (K * pt) / 1000;
    const R = K + Z;
    const p = pt / 10;
    return {
      context: "rueckzahlung: " + c.key,
      intro: [text(c.t(eur(K), eur2(R)))],
      steps: [step(
        "Berechne den Zinssatz.",
        [text("Zinsen: ", egap(Z, [{ ...mc(R, "Das ist der ganze Rückzahlungsbetrag. Die Zinsen sind nur der Teil, der dazukommt."), row: 1 }])), text("Zinssatz: ", pgap(p, [m(r6(100 + p), "Das ist der Anteil des Rückzahlungsbetrags („auf“). Der Zinssatz ist nur der Teil, der dazukommt."), ...mr((Z * 100) / R, "Grundwert ist der geliehene Betrag, nicht der Rückzahlungsbetrag."), m(Z / 100, "Das sind die Zinsen in Euro. Wie viel Prozent vom Kapital sind das?")]))],
        "Zinsen = Rückzahlung − geliehener Betrag. Dann: Zinsen durch Kapital, mal 100.",
        `Z = ${eur2(R)} − ${eur2(K)} = ${eur2(Z)}; p % = ${eur2(Z)} : ${eur2(K)} · 100 = ${pc(p)}`,
      )],
    };
  }
  const c = pick(rng, ZCTX);
  let K: number;
  let pt: number;
  if (level === 1) {
    K = randInt(rng, 2, 60) * 10000;
    pt = pick(rng, [10, 20, 30, 40, 50]);
  } else {
    K = draw(() => randInt(rng, 10, 800) * pick(rng, [1000, 100]), (k) => k >= 10000);
    pt = pick(rng, [5, 8, 12, 15, 25, 18, 7, 9, 13, 22]);
  }
  const Z = (K * pt) / 1000;
  if (!isInt(Z)) return zinssatz(level, rng);
  const p = pt / 10;
  const intro = c.kredit
    ? `${c.key === "kredit-verein" ? "Ein Sportverein" : "Familie Schulz"} leiht sich ${eur(K)} für ein Jahr und zahlt dafür ${eur2(Z)} Zinsen.`
    : pick(rng, [`${N} hat ${eur(K)} ein Jahr lang angelegt und ${eur2(Z)} Zinsen bekommen.`, `Für ein Guthaben von ${eur(K)} schreibt die Bank nach einem Jahr ${eur2(Z)} Zinsen gut.`]);
  return {
    context: "zinssatz: " + c.key,
    intro: [text(intro)],
    steps: [step(
      "Berechne den Zinssatz.",
      [text("Zinssatz: ", pgap(p, [...mr(K / Z, "Du hast Kapital und Zinsen vertauscht. Rechne Zinsen : Kapital · 100.").map((x) => ({ ...x, row: 1 })), { ...m(Z / 100, "Das sind die Zinsen in Euro. Wie viel Prozent vom Kapital sind das?"), row: 1 }]))],
      "Kapital ≙ 100 %. Wie viel Prozent sind die Zinsen? Rechne Zinsen : Kapital · 100.",
      `p % = ${eur2(Z)} : ${eur2(K)} · 100 = ${pc(p)}`,
    )],
  };
}

// zins-kapital ----------------------------------------------------------------

function zinsKapital(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const pt = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
    const K = randInt(rng, 2, 60) * 10000; // ganze Hunderter: 1 % ≙ glatter Eurobetrag
    const E = (K * (1000 + pt)) / 1000;
    const p = pt / 10;
    const s = pick(rng, [
      { key: "konto", t: `${N} hat Geld ein Jahr lang zu ${pc(p)} angelegt. Jetzt sind mit Zinsen ${eur2(E)} auf dem Konto.` },
      { key: "festgeld", t: `Nach einem Jahr Festgeld zu ${pc(p)} zahlt die Bank dem Schulverein ${eur2(E)} aus (Kapital und Zinsen).` },
      { key: "kredit", t: `Ein Kredit zu ${pc(p)} wird nach einem Jahr mit ${eur2(E)} zurückgezahlt (Kredit und Zinsen).` },
    ]);
    return {
      context: "endbetrag: " + s.key,
      intro: [text(s.t)],
      steps: [step(
        "Wie groß war das Kapital am Anfang?",
        [text("Kapital: ", egap(K, [
          { ...mc(Math.round(E - (E * pt) / 1000), `Du hast ${pc(p)} vom Endbetrag abgezogen. Die ${pc(p)} beziehen sich aber auf das Kapital am Anfang: Endbetrag ≙ ${nf(100 + p)} %.`), row: 3 },
          { ...mc(Math.floor(E - (E * pt) / 1000), `Du hast ${pc(p)} vom Endbetrag abgezogen. Endbetrag ≙ ${nf(100 + p)} %.`), row: 3 },
          { ...mc(Math.round((E * pt) / 1000), "Das sind ungefähr die Zinsen. Gesucht ist das Kapital."), row: 3 },
        ]))],
        `Der Endbetrag ist Kapital plus Zinsen. Wie viel Prozent des Kapitals sind das?`,
        `${nf(100 + p)} % ≙ ${eur2(E)}; 1 % ≙ ${eur2(E)} : ${nf(100 + p)} = ${eur2(K / 100)}; 100 % ≙ ${eur2(K)}`,
      )],
    };
  }
  const c = pick(rng, ZCTX.filter((x) => !x.kredit));
  let K: number;
  let pt: number;
  if (level === 1) {
    pt = pick(rng, [20, 20, 30, 40, 50]); // kein 1 %: sonst entfiele Schritt 1 (Schrittzahl variiert)
    K = draw(() => kIn(rng, c, 50), (k) => isInt((k * pt) / 1000 / (pt / 10)));
  } else {
    pt = pick(rng, [8, 15, 12, 25, 5]);
    K = draw(() => kIn(rng, c, 100), (k) => isInt((k * pt) / 1000));
  }
  const Z = (K * pt) / 1000;
  const p = pt / 10;
  const kMist = [mc(Math.round((Z * pt) / 1000), `Du hast ${pc(p)} von den Zinsen berechnet. Die Zinsen sind schon die ${pc(p)} – gesucht sind 100 %.`), mc(Math.round(Z * 100), `Teile erst durch ${nf(p)} (1 %), dann mal 100.`)].filter((x) => x.value >= 10);
  const intro = ({
    sparbuch: `${N} bekommt für das Sparguthaben bei ${pc(p)} Zinssatz nach einem Jahr ${eur2(Z)} Zinsen.`,
    konfirmation: `${N} hat Geldgeschenke zu ${pc(p)} angelegt und bekommt nach einem Jahr ${eur2(Z)} Zinsen.`,
    opa: `Opa hat für ${N} Geld zu ${pc(p)} angelegt. Nach einem Jahr gibt es ${eur2(Z)} Zinsen.`,
    klassenkasse: `Die Klassenkasse der 7b bringt bei ${pc(p)} Zinssatz nach einem Jahr ${eur2(Z)} Zinsen.`,
    foerderverein: `Der Förderverein erhält für sein Festgeld zu ${pc(p)} nach einem Jahr ${eur2(Z)} Zinsen.`,
  } as Record<string, string>)[c.key];
  if (level === 1) {
    return {
      context: "kapital: " + c.key,
      intro: [text(intro)],
      steps: [
        ...(p === 1 ? [] : [step("Wie viel Euro sind 1 % des Kapitals?", [text(`${pc(p)} ≙ ${eur2(Z)}  →  1 % ≙ `, egap(Z / p, [{ ...mc(Z * p, `Von ${pc(p)} auf 1 %: teilen, nicht multiplizieren.`), row: 1 }]))], `Von ${pc(p)} auf 1 %: Teile durch ${p}.`, `${eur2(Z)} : ${p} = ${eur2(Z / p)}`)]),
        step("Wie groß ist das Kapital?", [text("100 % ≙ ", egap(K, kMist.map((x) => ({ ...x, row: 1 }))))], "Von 1 % auf 100 %: mal 100.", `1 % ≙ ${eur2(Z / p)} → 100 % ≙ ${eur2(K)}`),
      ],
    };
  }
  return {
    context: "kapital: " + c.key,
    intro: [text(intro)],
    steps: [step(
      "Wie groß ist das Kapital?",
      [text("Kapital: ", egap(K, kMist.map((x) => ({ ...x, row: 2 }))))],
      `Die Zinsen entsprechen ${pc(p)} des Kapitals. Rechne 1 % und dann 100 %.`,
      `${pc(p)} ≙ ${eur2(Z)}; 1 % ≙ ${eurAny(Z / p)}; 100 % ≙ ${eur2(K)}`,
    )],
  };
}

// zins-kontostand -------------------------------------------------------------

function kontostand(level: Level, rng: Rng): Draft {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const K = randInt(rng, 20, 500) * 1000;
    const sv = saver(rng, N);
    const [p1, p2] = draw(() => [pick(rng, [10, 15, 20, 25, 30, 35, 40]), pick(rng, [10, 15, 20, 25, 30, 35, 40])], ([a, b]) => a !== b);
    const Z1 = Math.floor((K * p1) / 1000);
    const K1 = K + Z1;
    const Z2 = Math.floor((K1 * p2) / 1000);
    const K2 = K1 + Z2;
    return {
      context: "zwei-jahre: " + sv.key,
      intro: [text(`${sv.who} legt ${eur(K)} für zwei Jahre an. Im 1. Jahr gibt es ${pc(p1 / 10)} Zinsen, im 2. Jahr ${pc(p2 / 10)}. Die Zinsen bleiben auf dem Konto.`)],
      steps: [step(
        "Berechne den Kontostand nach jedem Jahr. Runde die Zinsen auf Cent ab.",
        [
          text("nach dem 1. Jahr: ", egap(K1, [{ ...mc(Z1, "Das sind nur die Zinsen. Addiere sie zum Kapital."), row: 0 }])),
          text("nach dem 2. Jahr: ", egap(K2, [{ ...mc(K1 + Math.floor((K * p2) / 1000), "Im 2. Jahr werden auch die Zinsen des 1. Jahres mitverzinst: Rechne die Zinsen vom Kontostand nach dem 1. Jahr."), row: 1 }, ...(Math.round((K1 * p2) / 1000) !== Z2 ? [{ ...mc(K1 + Math.round((K1 * p2) / 1000), "Die Zinsen werden auf Cent abgerundet, nicht aufgerundet."), row: 1 }] : []), { ...mc(K + Math.floor((K * (p1 + p2)) / 1000), "Im 2. Jahr werden auch die Zinsen des 1. Jahres mitverzinst: Rechne die Zinsen vom Kontostand nach dem 1. Jahr."), row: 1 }])),
        ],
        "Im 2. Jahr ist das Kapital der Kontostand nach dem 1. Jahr.",
        `1. Jahr: ${eur2(K)} + ${eur2(Z1)} = ${eur2(K1)}; 2. Jahr: ${eur2(K1)} + ${eur2(Z2)} = ${eur2(K2)}`,
      )],
    };
  }
  if (level === 2) {
    const [a, b] = shuffle(rng, NAMES).slice(0, 2);
    const K = randInt(rng, 10, 95) * 100;
    const pt = pick(rng, [10, 20, 30, 40, 50, 25, 15]);
    const Z = Math.floor((K * pt) / 1000);
    const thing = pick(rng, ["einen Rucksack", "ein Konzertticket", "eine Spielekonsole", "neue Fußballschuhe", "ein Skateboard", "einen Kopfhörer"]);
    return {
      context: "leihen: " + thing,
      intro: [text(`${a} möchte ${thing} kaufen und leiht sich dafür ${eur(K)} von ${b} für ein Jahr. ${b} verlangt ${pc(pt / 10)} Zinsen.`)],
      steps: [step(
        `Wie viel Euro muss ${a} nach einem Jahr insgesamt zurückzahlen?${isInt((K * pt) / 1000) ? "" : " Runde die Zinsen auf Cent ab."}`,
        [text("Rückzahlung: ", egap(K + Z, [{ ...mc(Z, "Das sind nur die Zinsen. Das geliehene Geld muss auch zurück."), row: 1 }, { ...mc(K + (pt / 10) * 100, `Du hast ${nf(pt / 10)} € addiert. Es sind ${pc(pt / 10)} von ${eur(K)}.`), row: 1 }, ...(isInt((K * pt) / 1000) ? [] : [{ ...mc(K + Math.ceil((K * pt) / 1000), "Zinsen werden nie aufgerundet."), row: 1 }])]))],
        `Rechne erst die Zinsen: ${pc(pt / 10)} von ${eur(K)}. Dann addieren.`,
        `Z = ${eur2(K)} · ${nf(pt / 10)} : 100 = ${eur2(Z)}; ${eur2(K)} + ${eur2(Z)} = ${eur2(K + Z)}`,
      )],
    };
  }
  const c = pick(rng, ZCTX);
  const K = kIn(rng, c, 50);
  const pt = pick(rng, [10, 20, 30, 40, 50]);
  const Z = (K * pt) / 1000;
  return {
    context: "kontostand: " + c.key,
    intro: [text(c.t(eur(K), pc(pt / 10), N))],
    steps: [
      step(`Wie viel Euro Zinsen ${c.kredit ? "fallen" : "gibt es"} nach einem Jahr${c.kredit ? " an" : ""}?`, [text("Zinsen: ", egap(Z, [{ ...mc(K + Z, "Das ist schon der neue Betrag. Gefragt sind erst die Zinsen."), row: 1 }]))], `${pc(pt / 10)} von ${eur(K)}: erst 1 %, dann mal ${pt / 10}.`, `${eur(K)} : 100 · ${pt / 10} = ${eur2(Z)}`),
      step(c.kredit ? "Wie viel muss nach einem Jahr zurückgezahlt werden?" : "Wie hoch ist das Guthaben nach einem Jahr?", [text(c.kredit ? "Rückzahlung: " : "Guthaben: ", egap(K + Z, [{ ...mc(K - Z, c.kredit ? "Die Zinsen kommen zum Kredit dazu." : "Die Zinsen kommen zum Guthaben dazu."), row: 1 }, { ...mc(Z, "Das sind nur die Zinsen."), row: 1 }]))], "Addiere Kapital und Zinsen.", `${eur2(K)} + ${eur2(Z)} = ${eur2(K + Z)}`),
    ],
  };
}

// zins-angebote-vergleichen ---------------------------------------------------

const BANKS = ["Bank A", "Bank B"];

function angebote(level: Level, rng: Rng): Draft {
  const N0 = pick(rng, NAMES);
  const sv = saver(rng, N0);
  const N = sv.who;
  if (level === 3) {
    if (rng() < 0.65) {
      const K = randInt(rng, 5, 100) * 10000;
      // Varianten: vertauschte Sätze (gleich) · Mittelwert · verschiedene Summen – damit jede Antwort vorkommt
      const variant = pick(rng, ["swap", "mid", "free"]);
      const [a0, b0, c0, d0] = draw(() => {
        const x = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
        const y = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
        if (variant === "swap") return [x, y, y, x];
        if (variant === "mid") return [x, y, (x + y) / 2, (x + y) / 2];
        return [x, y, pick(rng, [10, 15, 20, 25, 30, 35, 40]), pick(rng, [10, 15, 20, 25, 30, 35, 40])];
      }, ([x, y, u, v]) => x !== y && isInt(u) && isInt(v) && !(x === u && y === v) && (variant !== "free" || (u !== v && x + y !== u + v)));
      // Angebote zufällig auf Bank A und B verteilen (sonst wäre beim Mittelwert-Angebot immer B besser)
      const [a, b, c, d] = variant !== "swap" && rng() < 0.5 ? [c0, d0, a0, b0] : [a0, b0, c0, d0];
      const end = (p1: number, p2: number) => {
        const k1 = K + Math.floor((K * p1) / 1000);
        return k1 + Math.floor((k1 * p2) / 1000);
      };
      const eA = end(a, b);
      const eB = end(c, d);
      const endR = (p1: number, p2: number) => {
        const k1 = K + Math.round((K * p1) / 1000);
        return k1 + Math.round((k1 * p2) / 1000);
      };
      const upMist = (e: number, p1: number, p2: number) => (endR(p1, p2) !== e ? [mc(endR(p1, p2), "Die Zinsen werden jedes Jahr auf Cent abgerundet, nicht aufgerundet.")] : []);
      const cmp = eA > eB ? 0 : eB > eA ? 1 : 2;
      return {
        context: "zwei-jahre: " + sv.key,
        intro: [text(`${N} will ${eur(K)} für zwei Jahre anlegen. Die Zinsen bleiben auf dem Konto. Bank A zahlt im 1. Jahr ${pc(a / 10)}, im 2. Jahr ${pc(b / 10)}. Bank B zahlt im 1. Jahr ${pc(c / 10)}, im 2. Jahr ${pc(d / 10)}.`)],
        steps: [step(
          "Berechne das Guthaben nach zwei Jahren. Runde die Zinsen jedes Jahr auf Cent ab. Welche Bank ist besser?",
          [
            text("Bank A: ", egap(eA, [{ ...mc(K + Math.floor((K * (a + b)) / 1000), "Im 2. Jahr werden die Zinsen des 1. Jahres mitverzinst."), row: 0 }, ...upMist(eA, a, b).map((x) => ({ ...x, row: 0 }))])),
            text("Bank B: ", egap(eB, [{ ...mc(K + Math.floor((K * (c + d)) / 1000), "Im 2. Jahr werden die Zinsen des 1. Jahres mitverzinst."), row: 1 }, ...upMist(eB, c, d).map((x) => ({ ...x, row: 1 }))])),
            text("Besser ist ", selM(["Bank A", "Bank B", "keine – beide gleich"], cmp, (i) => (i === 2 ? "Die beiden Endbeträge sind nicht gleich hoch." : "Vergleiche die beiden Endbeträge Jahr für Jahr."), ), "."),
          ],
          "Rechne Jahr für Jahr: Im 2. Jahr ist der Kontostand nach dem 1. Jahr das neue Kapital.",
          `A: ${eur2(K)} → ${eur2(K + Math.floor((K * a) / 1000))} → ${eur2(eA)}; B: ${eur2(K)} → ${eur2(K + Math.floor((K * c) / 1000))} → ${eur2(eB)}.${cmp === 2 ? " Die Reihenfolge der Zinssätze spielt keine Rolle (Faktoren vertauschen)." : ""}`,
        )],
      };
    }
    const general = rng() < 0.3;
    const aWins = !general && rng() < 0.6;
    const { K, fee, pA, pB } = draw(() => ({ K: randInt(rng, 3, 100) * 10000, fee: pick(rng, [5, 8, 10, 12, 15, 20]) * 100, pA: pick(rng, [20, 25, 30, 35]), pB: pick(rng, [8, 10, 12, 15]) }), (x) => {
      const a = Math.floor((x.K * x.pA) / 1000) - x.fee;
      const b = Math.floor((x.K * x.pB) / 1000);
      return a >= 100 && Math.abs(a - b) >= 50 && (a > b) === aWins && (!general || x.K <= 200000);
    });
    const eA = Math.floor((K * pA) / 1000) - fee;
    const eB = Math.floor((K * pB) / 1000);
    const claim = general ? "Ein hoher Zinssatz ist immer das bessere Angebot." : "Hier ist Bank A trotz Gebühr das bessere Angebot.";
    const claimOk = !general && aWins;
    return {
      context: "aussage: " + sv.key,
      intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. Bank A bietet ${pc(pA / 10)} Zinsen, verlangt aber ${eur(fee)} Kontogebühr. Bank B bietet ${pc(pB / 10)} ohne Gebühr. ${pick(rng, NAMES.filter((x) => x !== N0))} meint: „${claim}“`)],
      steps: [step(
        "Berechne den Ertrag bei beiden Banken und beurteile die Aussage.",
        [
          text("Ertrag Bank A: ", egap(eA, [mc(eA + fee, "Die Kontogebühr musst du noch abziehen.")])),
          text("Ertrag Bank B: ", egap(eB)),
          text("Die Aussage ", selM(["stimmt", "stimmt nicht"], claimOk ? 0 : 1, () => "Vergleiche die beiden Erträge: Zinsen minus Gebühr."), "."),
        ],
        "Ertrag = Zinsen minus Gebühren.",
        `A: ${eur2(Math.floor((K * pA) / 1000))} − ${eur2(fee)} = ${eur2(eA)}; B: ${eur2(eB)}. ${eA > eB ? "Hier gewinnt Bank A – bei großen Beträgen fällt die Gebühr kaum ins Gewicht." : "Bei kleinen Beträgen kann eine Gebühr den höheren Zinssatz auffressen."}`,
      )],
    };
  }
  const K = randInt(rng, 4, 100) * 10000;
  if (level === 1) {
    const [pA, pB] = draw(() => [pick(rng, [5, 8, 10, 12, 15, 18, 20, 25]), pick(rng, [5, 8, 10, 12, 15, 18, 20, 25])], ([x, y]) => x !== y);
    const zA = Math.floor((K * pA) / 1000);
    const zB = Math.floor((K * pB) / 1000);
    return {
      context: "zinsvergleich: " + sv.key,
      intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. Bank A bietet ${pc(pA / 10)} Zinsen, Bank B ${pc(pB / 10)}.`)],
      steps: [step(
        "Berechne die Zinsen bei beiden Banken. Welche Bank ist besser?",
        [text("Zinsen Bank A: ", egap(zA)), text("Zinsen Bank B: ", egap(zB)), text("Besser ist ", selM(BANKS, zA > zB ? 0 : 1, () => "Vergleiche die beiden Zinserträge: Bei gleichem Kapital bringt der höhere Zinssatz mehr."), ".")],
        "Zinsen = Kapital · Zinssatz. Beide Banken bekommen dasselbe Kapital.",
        `A: ${eur2(K)} · ${nf(pA / 10)} % = ${eur2(zA)}; B: ${eur2(K)} · ${nf(pB / 10)} % = ${eur2(zB)}`,
      )],
    };
  }
  const kind = pick(rng, ["Provision", "Kontogebühr"]);
  const aWins = rng() < 0.5;
  const { pA, pB, fee } = draw(() => ({ pA: pick(rng, [15, 18, 20, 22, 25, 30]), pB: pick(rng, [8, 10, 12, 14]), fee: pick(rng, [3, 5, 8, 10, 12, 15, 20, 25, 30, 40]) * 100 }), (x) => {
    const a = Math.floor((K * x.pA) / 1000) - x.fee;
    const b = Math.floor((K * x.pB) / 1000);
    return Math.abs(a - b) >= 50 && a >= 100 && (a > b) === aWins;
  });
  const eA = Math.floor((K * pA) / 1000) - fee;
  const eB = Math.floor((K * pB) / 1000);
  return {
    context: "gebuehr: " + sv.key,
    intro: [text(`${N} will ${eur(K)} für ein Jahr anlegen. Bank A bietet ${pc(pA / 10)} Zinsen, verlangt aber ${eur(fee)} ${kind}. Bank B bietet ${pc(pB / 10)} ohne Gebühren.`)],
    steps: [step(
      "Berechne den Ertrag (Zinsen minus Gebühr) bei beiden Banken. Welche Bank ist besser?",
      [text("Ertrag Bank A: ", egap(eA, [mc(eA + fee, `Zieh die ${kind} noch ab.`)])), text("Ertrag Bank B: ", egap(eB)), text("Besser ist ", selM(BANKS, eA > eB ? 0 : 1, () => "Ziehe bei Bank A die Gebühr ab und vergleiche dann die beiden Erträge."), ".")],
      `Die ${kind} vermindert den Ertrag. Vergleiche, was am Ende wirklich übrig bleibt.`,
      `A: ${eur2(Math.floor((K * pA) / 1000))} − ${eur2(fee)} = ${eur2(eA)}; B: ${eur2(eB)} → ${eA > eB ? "Bank A" : "Bank B"}`,
    )],
  };
}

// ===========================================================================
// Streifzug: Zinseszins
// ===========================================================================

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (n: number) => String(n).split("").map((d) => SUB[Number(d)]).join("");

// zinseszins-tabelle ----------------------------------------------------------

function zzTabelle(level: Level, rng: Rng): Draft {
  const sv = saver(rng, pick(rng, NAMES));
  const N = sv.who;
  const years = level === 1 ? 2 : level === 2 ? 3 : 5;
  const pt = level === 1 ? pick(rng, [50, 100]) : level === 2 ? pick(rng, [20, 30, 40]) : pick(rng, [15, 40, 25, 35, 12]);
  const K = level === 1 ? randInt(rng, 5, 50) * 10000 : level === 2 ? randInt(rng, 10, 100) * 10000 : randInt(rng, 20000, 200000);
  let k = K;
  const yearly: { year: number; start: number; interest: number; end: number; simpleInterest: number; roundedInterest: number }[] = [];
  let anyFloor = false;
  for (let y = 1; y <= years; y++) {
    const exact = (k * pt) / 1000;
    const z = Math.floor(exact);
    if (z !== exact) anyFloor = true;
    const zr = Math.round(exact);
    yearly.push({ year: y, start: k, interest: z, end: k + z, simpleInterest: Math.floor((K * pt) / 1000), roundedInterest: zr });
    k += z;
  }
  const correctValues = new Set(yearly.flatMap(({ interest, end }) => [interest, end]));
  const unusedWrongValue = (answer: number, preferred: number[]): number | undefined => {
    const candidates = [...preferred];
    for (let offset = 1; offset <= 100; offset++) candidates.push(answer + offset, answer - offset);
    return candidates.find((value) => value >= 0 && value !== answer && !correctValues.has(value));
  };
  const makeMistake = (values: Mistake[], answer: number, value: number, message: string) => {
    if (value !== answer && !correctValues.has(value) && !values.some((mistake) => mistake.value === value)) values.push(mc(value, message));
  };
  const rows: Inline[][][] = [[["Beginn"], [""], [eur2(K)]]];
  const worked: WorkedLine[] = [];
  for (const year of yearly) {
    const { year: y, start, interest: z, end, simpleInterest, roundedInterest } = year;
    const interestMistakes: Mistake[] = [];
    if (y > 1 && simpleInterest !== z && !interestMistakes.some((mistake) => mistake.value === simpleInterest)) {
      interestMistakes.push(mc(simpleInterest, "Du hast die Zinsen weiter vom Anfangskapital berechnet; bei Zinseszins wächst die Kapitalgrundlage mit."));
    }
    if (roundedInterest !== z) {
      makeMistake(interestMistakes, z, roundedInterest, "Die Zinsen werden auf Cent abgerundet, nicht aufgerundet.");
    }
    if (!interestMistakes.length && z !== (start * pt) / 1000) {
      const nearbyWrongValue = unusedWrongValue(z, [z + 1, z - 1]);
      if (nearbyWrongValue !== undefined) makeMistake(interestMistakes, z, nearbyWrongValue, "Prüfe die Zinsrechnung vom Kapital zu Jahresbeginn und die Rundung auf Cent.");
    }
    const capitalMistakes: Mistake[] = [];
    const forgottenAddition = unusedWrongValue(end, [z, start, end - 1, end + 1]);
    if (forgottenAddition !== undefined) {
      const message = forgottenAddition === start
        ? "Das Kapital am Jahresende besteht aus dem Kapital zu Jahresbeginn und den gutgeschriebenen Jahreszinsen."
        : "Prüfe die Addition von Kapital und Jahreszinsen bis auf den Cent genau.";
      makeMistake(capitalMistakes, end, forgottenAddition, message);
    }
    if (roundedInterest !== z) {
      const roundedCapital = unusedWrongValue(end, [start + roundedInterest, end + 1, end - 1]);
      if (roundedCapital !== undefined) makeMistake(capitalMistakes, end, roundedCapital, "Die Zinsen werden auf Cent abgerundet, bevor du sie zum Kapital addierst.");
    }
    rows.push([[`${y}. Jahr`], [egap(z, interestMistakes)], [egap(end, capitalMistakes)]]);
    worked.push({
      title: `${y}. Jahr`,
      text: "Berechne die Jahreszinsen vom Kapital zu Jahresbeginn und addiere sie. Der Betrag am Jahresende ist die Grundlage für das nächste Jahr.",
      calc: [
        `Zinsen: ${eur2(start)} · ${nf(pt / 10)} % = ${eur2(z)}`,
        `Kapital am Jahresende: ${eur2(start)} + ${eur2(z)} = ${eur2(end)}`,
      ],
    });
  }
  return {
    context: "zinseszins: " + sv.key,
    intro: [text(`${N} legt ${eur2(K)} zu ${pc(pt / 10)} p. a. (pro Jahr) an. Die Zinsen werden am Jahresende gutgeschrieben und im nächsten Jahr mitverzinst.`)],
    steps: [{ ...step(
      `Fülle die Tabelle aus.${anyFloor || level === 3 ? " Runde die Zinsen auf Cent ab." : ""}`,
      [{ t: "table", head: [["Jahr"], ["Zinsen"], ["Kapital am Jahresende"]], rows }],
      "Nimm für das erste Jahr das Anfangskapital. In jedem weiteren Jahr verwendest du das Kapital vom Ende des Vorjahres.",
      "Jahreszinsen = Kapital zu Jahresbeginn · Zinssatz. Addiere die Zinsen zum Kapital, um den Jahresendbetrag zu erhalten.",
    ), worked }],
  };
}

// zinseszins-faktor -----------------------------------------------------------

function zzFaktor(level: Level, rng: Rng): Draft {
  const sv = saver(rng, pick(rng, NAMES));
  const N = sv.who;
  const pt = pick(rng, level === 1 ? [10, 20, 30, 50, 15, 25, 40] : [10, 15, 20, 25, 30, 35, 40, 18, 12]);
  const n = randInt(rng, level === 1 ? 2 : 3, level === 3 ? 12 : 10);
  const K = level === 1 ? randInt(rng, 2, 100) * 5000 : randInt(rng, 20, 500) * 1000;
  const q = r6(1 + pt / 1000);
  const p = pt / 10;
  const intro = [text(`${N} legt ${eur(K)} für ${n} Jahre zu ${pc(p)} p. a. (pro Jahr) an. Die Zinsen werden mitverzinst.`)];
  const atWorkedRow = (mistake: Mistake, row: number): Mistake => ({ ...mistake, row });
  const qMist = [
    atWorkedRow(m(p, "Du hast den Prozentsatz als Faktor eingesetzt. Wandle den Prozentwert zuerst in eine Dezimalzahl um."), 0),
    atWorkedRow(m(p / 100, "Das ist nur der Zuwachsanteil. Der Wachstumsfaktor muss auch das ursprüngliche Kapital enthalten."), 0),
    atWorkedRow(m(r6(1 + p / 10), "Prüfe die Umwandlung: Teile den Prozentsatz durch 100 und addiere den Zuwachs zum ursprünglichen Kapitalanteil."), 0),
  ];
  if (level === 1) {
    const worked: WorkedLine[] = [
      {
        title: "Zinsfaktor bestimmen",
        text: "Der Prozentsatz wird in eine Dezimalzahl umgewandelt. Zum Zuwachs kommt der ursprüngliche Kapitalanteil dazu.",
        calc: [`${pc(p)} = ${nf(p / 100)}`, `q = 1 + ${nf(p / 100)} = ${nf(q)}`],
      },
      {
        title: "Jahre als Exponent verwenden",
        text: `Der Exponent ${n} zählt die Anlagejahre: In jedem Jahr wird das Kapital erneut mit dem Wachstumsfaktor multipliziert.`,
        calc: [`K${sub(n)} = ${eur(K)} · ${nf(q)}^${n}`],
      },
    ];
    return {
      context: "faktor: " + sv.key,
      intro,
      steps: [{ ...step(
        "Stelle die Formel für das Endkapital auf.",
        [text(`K${sub(n)} = ${eur(K)} · `, { pow: { base: ngap(q, undefined, qMist), exp: gap1(n) } })],
        "Wandle zuerst den Zinssatz in einen Zinsfaktor um. Die Anzahl der Jahre kommt als Exponent in die Formel.",
        `Der Zinsfaktor ist 1 plus der Zinssatz als Dezimalzahl. Die Potenz zählt, wie oft dieser Faktor angewendet wird.`,
      ), worked }],
    };
  }
  const Kn = powCents(K, 1000 + pt, 3, n, "round");
  const annualZ = Math.floor((K * pt) / 1000);
  const simple = K + n * annualZ;
  if (level === 2) {
    const repeatedFactor = Array.from({ length: n }, () => nf(q)).join(" · ");
    const mistakes = [
      atWorkedRow(mc(simple, "Das ist das Endkapital ohne Zinseszins. Verwende die Potenz, damit auch die Zinsen mitverzinst werden."), 1),
      atWorkedRow(mc(Math.round(K * q * n), "Die Potenz bedeutet, den Wachstumsfaktor für jedes Anlagejahr erneut anzuwenden."), 1),
      atWorkedRow(mc(powCents(K, 1000 + pt, 3, n - 1, "round"), "Der Exponent zählt alle Anlagejahre; hier fehlt ein Jahr."), 1),
    ];
    const worked: WorkedLine[] = [
      {
        title: "Zinsfaktor bestimmen",
        text: "Der Wachstumsfaktor enthält den Zuwachs und das ursprüngliche Kapital.",
        calc: [`q = 1 + ${nf(p / 100)} = ${nf(q)}`],
      },
      {
        title: "Kapital mit der Potenz berechnen",
        text: `Der Exponent ${n} bedeutet, dass der Wachstumsfaktor für jedes Anlagejahr einmal angewendet wird. Danach wird mit dem Anfangskapital multipliziert.`,
        calc: [`q^${n} = ${repeatedFactor}`, `K${sub(n)} = ${eur(K)} · ${nf(q)}^${n} = ${eur2(Kn)}`],
      },
    ];
    return {
      context: "endkapital: " + sv.key,
      intro,
      steps: [{ ...step(
        "Berechne das Endkapital mit dem Zinsfaktor. Runde auf Cent.",
        [text(`K${sub(n)} = ${eur(K)} · `, { pow: { base: q, exp: n } }, " = ", egap(Kn, mistakes))],
        `Tippe ${nf(q)} hoch ${n} und multipliziere mit ${eur(K)}.`,
        `${eur(K)} · ${nf(q)}^${n} ≈ ${eur2(Kn)}`,
      ), worked }],
    };
  }
  const wrongCompound = [
    powCents(K, 1000 + pt, 3, n - 1, "round"),
    Kn - 1,
    Kn + 1,
  ].find((value) => ![simple, Kn, Kn - simple].includes(value));
  const wrongDifference = [simple - K, simple - K + 1, simple - K - 1, Kn - simple + 1]
    .find((value) => value >= 0 && ![simple, Kn, Kn - simple].includes(value));
  const comparisonWorked: WorkedLine[] = [
    {
      title: "Jahreszins bestimmen",
      text: "Z ist der gleichbleibende Jahreszins ohne Zinseszins. Er wird jedes Jahr vom Anfangskapital berechnet.",
      calc: [`Z = ${eur(K)} · ${pc(p)} = ${eur2(annualZ)}`],
    },
    {
      title: "Endkapital ohne Zinseszins",
      text: `Ohne Zinseszins wird derselbe Jahreszins ${n}-mal addiert.`,
      calc: [`${eur(K)} + ${n} · ${eur2(annualZ)} = ${eur2(simple)}`],
    },
    {
      title: "Endkapital mit Zinseszins",
      text: `Mit Zinseszins wird der Wachstumsfaktor für alle ${n} Jahre angewendet; das Endkapital wird auf Cent gerundet.`,
        calc: [`q = 1 + ${nf(p / 100)} = ${nf(q)}`, `${eur(K)} · ${nf(q)}^${n} = ${eur2(Kn)}`],
    },
    {
      title: "Endkapitalien vergleichen",
      text: "Der Unterschied ist das Endkapital mit Zinseszins minus das Endkapital ohne Zinseszins.",
      calc: [`${eur2(Kn)} − ${eur2(simple)} = ${eur2(Kn - simple)}`],
    },
  ];
  const comparisonIntro = [...intro, text("Z bezeichnet den gleichbleibenden Jahreszins für die Rechnung ohne Zinseszins; er wird vom Anfangskapital berechnet.")];
  const comparisonMistakes = [
    atWorkedRow(mc(K + annualZ, "Das ist das Kapital nach nur einem Jahr. Addiere den Jahreszins für alle Anlagejahre."), 1),
  ];
  const differenceMistakes = wrongDifference === undefined ? [] : [atWorkedRow(
    mc(wrongDifference, wrongDifference === simple - K
      ? "Das ist die Summe der einfachen Jahreszinsen. Gesucht ist der Abstand zwischen den beiden Endkapitalien."
      : "Vergleiche die beiden Endkapitalien und ziehe das kleinere vom größeren ab."),
    3,
  )];
  return {
    context: "vergleich: " + sv.key,
    intro: comparisonIntro,
    steps: [{ ...step(
      "Vergleiche mit und ohne Zinseszins. Runde einfache Jahreszinsen auf Cent ab und das Zinseszins-Endkapital auf Cent.",
      [
        text(`ohne Zinseszins (Zinsen werden jedes Jahr ausgezahlt): K₀ + ${n} · Z = `, egap(simple, comparisonMistakes)),
        text("mit Zinseszins: ", egap(Kn, wrongCompound === undefined ? [] : [atWorkedRow(mc(wrongCompound, "Prüfe, ob der Zinsfaktor für jedes einzelne Anlagejahr angewendet wurde."), 2)])),
        text("Unterschied: ", egap(Kn - simple, differenceMistakes)),
      ],
      "Bestimme zuerst den Jahreszins vom Anfangskapital. Berechne damit das Endkapital ohne Zinseszins und dann das Endkapital mit dem Wachstumsfaktor; vergleiche die beiden Beträge erst zum Schluss.",
      "Ohne Zinseszins gilt K₀ + n · Z. Mit Zinseszins gilt K₀ · qⁿ. Für den Unterschied ziehst du das kleinere Endkapital vom größeren ab.",
    ), worked: comparisonWorked }],
  };
}

const gap1 = (n: number): NumberGap => ngap(n, undefined, [
  { ...m(n - 1, "Zähle die Anlagejahre. Jedes Jahr entspricht genau einem Faktor in der Potenz."), row: 1 },
  { ...m(n + 1, "Zähle die Anlagejahre. Jedes Jahr entspricht genau einem Faktor in der Potenz."), row: 1 },
], 2);

// zinseszins-verdopplung ------------------------------------------------------

function zzVerdopplung(level: Level, rng: Rng): Draft {
  const pt = pick(rng, level === 1 ? [100] : level === 2 ? [70, 50] : [30, 25]);
  let Nd = 1;
  while (powCents(1000000, 1000 + pt, 3, Nd, "floor") < 2000000) Nd++;
  // Startkapital so, dass die gerundeten Tabellenwerte die Verdopplung eindeutig zeigen
  const K = draw(() => pick(rng, [100, 200, 250, 400, 500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000]) * 100, (k) => powCents(k, 1000 + pt, 3, Nd - 1, "round") < 2 * k && powCents(k, 1000 + pt, 3, Nd, "round") >= 2 * k);
  const sv = saver(rng, pick(rng, NAMES));
  // Probierfenster zufällig verschoben; die entscheidenden Jahre Nd − 1 und Nd sind immer Lücken
  const count = level === 1 ? 4 : 5;
  const start = Math.max(1, Nd - 1 - randInt(rng, 0, count - 2));
  const yearsShown = Array.from({ length: count }, (_, i) => start + i);
  const others = shuffle(rng, yearsShown.filter((y) => y !== Nd && y !== Nd - 1));
  const gapsAt = new Set([Nd - 1, Nd, ...others.slice(0, level === 1 ? 1 : level === 2 ? 2 : others.length)]);
  const rows: Inline[][][] = yearsShown.map((y) => {
    const v = powCents(K, 1000 + pt, 3, y, "round");
    return [[`${y}`], gapsAt.has(y) ? [egap(v)] : [eur2(v)]];
  });
  const p = pt / 10;
  const q = r6(1 + pt / 1000);
  const steps = [
    step(
      "Fülle die Probiertabelle aus. Runde auf Cent.",
      [text(`Kapital nach n Jahren: ${eur(K)} · ${nf(q)}ⁿ`), { t: "table", head: [["Jahre n"], ["Kapital"]], rows } as Content],
      `Rechne ${eur(K)} · ${nf(q)} hoch n für jedes n in der Tabelle.`,
      yearsShown.map((y) => `n = ${y}: ${eur2(powCents(K, 1000 + pt, 3, y, "round"))}`).join(" | "),
    ),
    step(
      "Nach wie vielen Jahren hat sich das Kapital zum ersten Mal verdoppelt?",
      [text("nach ", ngap(Nd, "Jahren", [m(Nd - 1, `Nach ${Nd - 1} Jahren ist es noch weniger als ${eur(2 * K)}.`), m(Math.round(100 / p), `Ohne Zinseszins wären es ${Math.round(100 / p)} Jahre. Mit Zinseszins geht es schneller.`)], 3))],
      `Das doppelte Kapital sind ${eur(2 * K)}. Suche in der Tabelle den ersten Wert, der mindestens so groß ist.`,
      `Nach ${Nd} Jahren: ${eur2(powCents(K, 1000 + pt, 3, Nd, "round"))} ≥ ${eur(2 * K)}; nach ${Nd - 1} Jahren erst ${eur2(powCents(K, 1000 + pt, 3, Nd - 1, "round"))}.`,
    ),
  ];
  if (level === 3) {
    const kind = pick(rng, ["frist", "frist", "kapital", "halb", "start"]);
    let claim: string;
    let ok: boolean;
    let why: string;
    if (kind === "frist") {
      const T = Nd + pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
      ok = Nd < T;
      claim = `Bei ${pc(p)} verdoppelt sich ein Kapital mit Zinseszins in weniger als ${T} Jahren.`;
      why = `Die Verdopplung dauert ${Nd} Jahre – ${ok ? `das ist weniger als ${T}` : `das ist nicht weniger als ${T}`}.`;
    } else if (kind === "kapital") {
      ok = false;
      claim = "Wer mehr Geld anlegt, verdoppelt es schneller.";
      why = "Jedes Jahr wird mit demselben Faktor multipliziert – die Verdopplungszeit hängt nur vom Zinssatz ab, nicht vom Startkapital.";
    } else if (kind === "start") {
      ok = true;
      claim = `Auch 100 € verdoppeln sich bei ${pc(p)} nach ${Nd} Jahren.`;
      why = "Die Verdopplungszeit hängt nur vom Zinssatz ab, nicht vom Startkapital.";
    } else {
      ok = true;
      claim = `Bei ${pc(2 * p)} verdoppelt sich das Kapital ungefähr doppelt so schnell wie bei ${pc(p)}.`;
      why = `Bei ${pc(p)} dauert es ${Nd} Jahre, bei ${pc(2 * p)} etwa halb so lange. Faustregel: Verdopplungszeit ≈ 72 : Zinssatz.`;
    }
    steps.push(step(
      "Stimmt die Aussage?",
      [text(`„${claim}“ Die Aussage `, sel(["stimmt", "stimmt nicht"], ok ? 0 : 1), ".")],
      kind === "frist" ? "Vergleiche die Aussage mit deiner Verdopplungszeit aus der Tabelle."
        : kind === "halb" ? `Überschlage, wie lange die Verdopplung bei ${pc(2 * p)} ungefähr dauert. Faustregel: Verdopplungszeit ≈ 72 : Zinssatz.`
          : "Schau auf die Formel Kapital · qⁿ: Wovon hängt es ab, wann sich das Kapital verdoppelt?",
      why,
    ));
  }
  return {
    context: "verdopplung: " + sv.key,
    intro: [text(`${sv.who} legt ${eur(K)} zu ${pc(p)} p. a. (pro Jahr) an. Die Zinsen werden jedes Jahr mitverzinst.`)],
    steps,
  };
}

// ===========================================================================

export const f7ProzentBlocks: BlockDef[] = [
  block("pgrund-begriffe", begriffe),
  block("pgrund-anteil-figur", anteilFigur),
  block("pgrund-bequeme-saetze", bequemeSaetze),
  block("pgrund-ueberschlag", ueberschlag),
  block("pgrund-plausibel", plausibel),
  block("pgrund-je-desto", jeDesto),
  block("prozentwert-dreisatz", prozentwertDreisatz),
  block("prozentwert-kopf", prozentwertKopf),
  block("prozentwert-sachaufgabe", prozentwertSach),
  block("prozentwert-mehrere", prozentwertMehrere),
  block("grundwert-dreisatz", grundwertDreisatz),
  block("grundwert-kopf", grundwertKopf),
  block("grundwert-sachaufgabe", grundwertSach),
  block("grundwert-fehler", grundwertFehler),
  block("prozentsatz-dreisatz", prozentsatzDreisatz),
  block("prozentsatz-bruch", prozentsatzBruch),
  block("prozentsatz-einheiten", prozentsatzEinheiten),
  block("prozentsatz-sachaufgabe", prozentsatzSach),
  block("prozentsatz-vergleichen", prozentsatzVergleichen),
  block("pveraend-um-auf", umAuf),
  block("pveraend-neuer-wert", neuerWert),
  block("pveraend-prozentsatz", veraendProzentsatz),
  block("pveraend-ursprungswert", ursprungswert),
  block("pveraend-nacheinander", nacheinander),
  block("zins-begriffe", zinsBegriffe),
  block("zins-jahreszinsen", jahreszinsen),
  block("zins-zinssatz", zinssatz),
  block("zins-kapital", zinsKapital),
  block("zins-kontostand", kontostand),
  block("zins-angebote-vergleichen", angebote),
  block("zinseszins-tabelle", zzTabelle),
  block("zinseszins-faktor", zzFaktor),
  block("zinseszins-verdopplung", zzVerdopplung),
];
