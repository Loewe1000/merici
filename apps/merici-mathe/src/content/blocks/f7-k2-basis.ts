// Klasse 7 · Kapitel 2: gemeinsame Hilfen der Abschnittsdateien f7-k2-*.ts (siehe f7-k2-prozent.ts).

import type { BlockDef, Content, Level, Mistake, Rng, SelectGap, Task } from "../types";
import { choice, pick, sel, text } from "./util-k1b";
import { m } from "./util-k7b";
import { NAMES, eur, eur2, nf, pc } from "./util-f7-k2";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

/** Wiederholen, bis eine Bedingung erfüllt ist (mit Notbremse) */
export function draw<T>(make: () => T, ok: (x: T) => boolean, tries = 2000): T {
  for (let i = 0; i < tries; i++) {
    const x = make();
    if (ok(x)) return x;
  }
  throw new Error("draw: keine passende Zufallsauswahl gefunden");
}

/** Auswahl wie choice (gleicher Zufallsverbrauch), dazu gezielte Rückmeldung je falscher Option */
export function choiceM(rng: Rng, correct: string, wrong: [string, string][]): Content {
  const node = choice(rng, [correct], wrong.map(([w]) => w));
  if (node.t !== "choice") return node;
  const mistakes = node.options.flatMap((option, i) => {
    const hit = wrong.find(([w]) => w === option);
    return hit && option !== correct ? [{ option: i, message: hit[1] }] : [];
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Auswahl-Lücke mit gezielter Rückmeldung je falscher Option (msg(i) = Meldung für Option i) */
export function selM(options: string[], answer: number, msg: (i: number) => string | null): SelectGap {
  const mistakes = options.flatMap((_, i) => {
    const text0 = i === answer ? null : msg(i);
    return text0 ? [{ option: i, message: text0 }] : [];
  });
  return { ...sel(options, answer), ...(mistakes.length ? { mistakes } : {}) };
}

/** Verständnis-Item auf Stufe 3: Warum-Frage mit gezielter Rückmeldung */
export function whyItem(rng: Rng, question: string, correct: string, wrong: [string, string][]): Content[] {
  return [text(question), choiceM(rng, correct, wrong)];
}

/** Zuordnen: gezielte Rückmeldung je falscher Paarung, abhängig vom richtigen Begriff des linken Eintrags */
export function matchM(left: string[], right: string[], answer: number[], why: (term: number) => string, row?: (term: number) => number): Content {
  const mistakes = answer.flatMap((a, i) => right.flatMap((_, j) => (j === a ? [] : [{ left: i, right: j, message: why(a), ...(row ? { row: row(a) } : {}) }])));
  return { t: "match", left, right, answer, mistakes };
}

/** Richtig gerechnet, aber nicht (richtig) gerundet: Anmerkung ohne Versuchsverlust (exakt, 2 und 3 Stellen, abgeschnitten) */
export function roundRemarks(x: number, shown: number, text0 = "Richtig gerechnet. Runde noch auf Zehntel."): Mistake[] {
  const vals = [r6(x), roundTo(x, 2), roundTo(x, 3), Math.floor(x * 100) / 100, Math.floor(x * 1000) / 1000].map(r6);
  return [...new Set(vals)].filter((v) => Math.abs(v - shown) > 1e-9 && !maxDec(v, 1)).map((value) => ({ value, message: text0, remark: true }));
}

/** Geld in Cent als Text; auch Bruchteile von Cent (für Zwischenschritte wie 1 % ≙ 0,1495 €) */
export const eurAny = (c: number) => (isInt(c) ? eur2(Math.round(c)) : nf(c / 100) + " €");

export const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
/** hat x höchstens d Nachkommastellen? */
export const maxDec = (x: number, d: number) => isInt(x * 10 ** d);
/** exaktes Runden auf d Stellen (für Anzeigen) */
export const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
/** kaufmännisch auf d Nachkommastellen */
export const roundTo = (x: number, d: number) => Math.round(r6(x) * 10 ** d + 1e-7) / 10 ** d;

// ===========================================================================
// Sachkontexte für Grundwert G, Prozentwert W, Prozentsatz p %
// ===========================================================================

export interface PCtx {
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

export const PCTX: PCtx[] = [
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
    w: (G, P) => `An einer Schule lernen ${G} Kinder. ${P} % davon kommen mit dem Fahrrad.`,
    qW: () => "Wie viele Kinder kommen mit dem Fahrrad?", aW: () => ["Mit dem Fahrrad kommen ", "."],
    g: (W, P) => `${W} Kinder einer Schule kommen mit dem Fahrrad. Das sind ${P} % aller Kinder der Schule.`,
    qG: "Wie viele Kinder lernen an der Schule?", aG: ["An der Schule lernen ", "."],
    p: (G, W) => `An einer Schule lernen ${G} Kinder. ${W} davon kommen mit dem Fahrrad.`,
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
export function pickG(rng: Rng, ctx: PCtx, p: number, dW = 1): number | null {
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
export function pickPGW(rng: Rng, ps: number[], dW = 1, ctxs: PCtx[] = PCTX) {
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
export const qn = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)).replace(" €", "") : nf(x));

/** Dativ der Einheit („von 30 Kindern“) */
export const DAT: Record<string, string> = { Kinder: "Kindern", Punkte: "Punkten", Jugendliche: "Jugendlichen", Mitglieder: "Mitgliedern", Stimmen: "Stimmen", Seiten: "Seiten", Einwohner: "Einwohnern" };
/** Größe mit Einheit im Dativ („von 480 Kindern“, „von 12,50 €“) */
export const qd = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)) : `${nf(x)} ${DAT[u] ?? u}`);

/** Fehlerwert auch gerundet (1 und 2 Nachkommastellen), damit periodische Werte wie 16,666… erkannt werden */
export function mr(value: number, message: string): Mistake[] {
  const out = [m(r6(value), message)];
  if (!maxDec(value, 2)) out.push(m(roundTo(value, 1), message), m(roundTo(value, 2), message), m(Math.floor(value * 10) / 10, message));
  return out;
}

/** typische Fehler, wenn W gesucht ist */
export function wMistakes(G: number, p: number, W: number): Mistake[] {
  return [
    m(r6(G - W), `Das ist der Rest. Gesucht sind die ${pc(p)}.`),
    m(r6(G / p), `Du hast durch ${nf(p)} geteilt. Rechne erst 1 % (durch 100), dann mal ${nf(p)}.`),
    m(r6(G * p), `Vergiss nicht: ${pc(p)} sind ${nf(p)} Hundertstel. Teile durch 100.`),
  ];
}

/** typische Fehler, wenn G gesucht ist */
export function gMistakes(W: number, p: number, _G: number): Mistake[] {
  return [
    m(r6((W * p) / 100), `Du hast ${pc(p)} von ${nf(W)} berechnet. Aber ${nf(W)} ist schon der Prozentwert W. Gesucht ist das Ganze (100 %).`),
    m(r6(W + p), "Prozentsatz und Prozentwert kann man nicht addieren. Rechne mit dem Dreisatz: erst 1 %, dann 100 %."),
    m(r6(W * p), `Rechne erst 1 %: ${nf(W)} geteilt durch ${nf(p)}.`),
    m(r6(W / p), "Das ist erst 1 %. Nimm den Wert noch mal 100."),
  ];
}

/** typische Fehler, wenn p gesucht ist */
export function pMistakes(G: number, W: number, p: number): Mistake[] {
  return [
    ...mr((G / W) * 100, "Du hast Grundwert und Prozentwert vertauscht. Teile den Teil durch das Ganze (100 %)."),
    m(r6(100 - p), "Das ist der Anteil des Rests. Gesucht ist der Anteil der genannten Größe."),
    m(r6(W), `${nf(W)} ist der Prozentwert. Wie viel Prozent vom Ganzen ist das?`),
  ];
}


// ---- Gemeinsam genutzt von mehreren Abschnitten --------------------------------

export const BEGRIFFE = ["Grundwert G", "Prozentwert W", "Prozentsatz p %"];
/** Rückmeldung beim Zuordnen, je nach richtigem Begriff (Index in BEGRIFFE) */
export const BEG_WHY = [
  "Das Ganze (100 %) ist der Grundwert, auch wenn dort x steht.",
  "Der Teil vom Ganzen ist der Prozentwert.",
  "Die Angabe mit % ist der Prozentsatz.",
];

/** Einheiten ohne Dativ-Problem („von 80 kg“) */
export const PLAIN_UNITS = ["kg", "€", "m", "km", "g", "ml", "min", "t", "ha", "l"];

/** Größe mit Einheit (Geld mit zwei Nachkommastellen, falls nötig) */
export const qu = (x: number, u: string) => (u === "€" ? eur(Math.round(x * 100)) : `${nf(x)} ${u}`);

export interface MehrCtx { key: string; u: string; G: number[]; groups: string[]; t: (G: string) => string; head: string }

export const MEHR_CTX: MehrCtx[] = [
  { key: "schulweg", u: "Kinder", G: [80, 100, 120, 140, 160, 180, 200, 240], groups: ["Bus", "Fahrrad", "zu Fuß", "Auto"], t: (G) => `Die ${G} Kinder des 7. Jahrgangs wurden gefragt, wie sie zur Schule kommen.`, head: "Anzahl" },
  { key: "sport", u: "Jugendliche", G: [60, 80, 120, 150, 200, 240, 300, 400], groups: ["Fußball", "Schwimmen", "Tanzen", "Basketball"], t: (G) => `${G} Jugendliche haben ihren Lieblingssport genannt (jeder genau einen).`, head: "Anzahl" },
  { key: "wahl", u: "Stimmen", G: [200, 300, 400, 500, 600, 800], groups: ["Aylin", "Jonte", "Maja", "Luca"], t: (G) => `Bei der Wahl zur Schülersprecherin oder zum Schülersprecher wurden ${G} gültige Stimmen abgegeben.`, head: "Stimmen" },
  { key: "pause", u: "Stück", G: [200, 240, 300, 400, 500, 600], groups: ["Brötchen", "Brezeln", "Obstbecher", "Müsliriegel"], t: (G) => `Beim Pausenverkauf wurden in einer Woche ${G} Snacks verkauft.`, head: "Stück" },
  { key: "taschengeld", u: "€", G: [20, 24, 30, 36, 40, 50, 60], groups: ["Kino", "Snacks", "Sparen", "Handy"], t: (G) => `Noah bekommt ${G} € Taschengeld im Monat und teilt es so auf:`, head: "Betrag" },
  { key: "hausaufgaben", u: "min", G: [120, 150, 180, 240, 300], groups: ["Mathe", "Deutsch", "Englisch", "Biologie"], t: (G) => `Lina hat diese Woche ${G} Minuten Hausaufgaben gemacht. So verteilt sich die Zeit:`, head: "Zeit" },
];

export interface ChangeItem { key: string; name: string; nom: string; pr: string; min: number; max: number }

export const SALE_ITEMS: ChangeItem[] = [
  { key: "rucksack", name: "Ein Rucksack", nom: "der Rucksack", pr: "er", min: 30, max: 90 },
  { key: "sneaker", name: "Ein Paar Sneaker", nom: "das Paar Sneaker", pr: "es", min: 50, max: 140 },
  { key: "fahrrad", name: "Ein Fahrrad", nom: "das Fahrrad", pr: "es", min: 250, max: 900 },
  { key: "kopfhoerer", name: "Ein Kopfhörer", nom: "der Kopfhörer", pr: "er", min: 40, max: 200 },
  { key: "jacke", name: "Eine Winterjacke", nom: "die Winterjacke", pr: "sie", min: 60, max: 220 },
  { key: "zelt", name: "Ein Zelt", nom: "das Zelt", pr: "es", min: 80, max: 300 },
  { key: "gitarre", name: "Eine Gitarre", nom: "die Gitarre", pr: "sie", min: 90, max: 400 },
];

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Wer legt Geld an? (Subjekt im Singular) */
export function saver(rng: Rng, N: string): { key: string; who: string } {
  return pick(rng, [
    { key: "kind", who: N },
    { key: "opa", who: `Opa ${pick(rng, ["Heinz", "Klaus", "Jürgen", "Mehmet"])}` },
    { key: "familie", who: `Familie ${pick(rng, ["Kaya", "Schulz", "Meyer", "Nowak"])}` },
    { key: "foerderverein", who: "Der Förderverein der Schule" },
    { key: "tante", who: `Tante ${pick(rng, ["Birgit", "Anke", "Sevgi", "Maren"])}` },
    { key: "patin", who: `Patentante ${pick(rng, ["Julia", "Katrin", "Aylin", "Sabine"])}` },
  ]);
}
