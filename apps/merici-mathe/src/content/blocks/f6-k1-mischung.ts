// Klasse 6 · Kapitel 1, Streifzug Mischungsverhältnisse
// Mischungen in Teilen (a : b bzw. a : b : c), Anteile als Brüche, Mengen der Zutaten, Mischungen vergleichen.
// Bilder: Messbecher/Streifen aus gleich großen Teilen – gefärbt, schraffiert, weiß (Legende im Text darunter).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, NumberGap, Rng, WorkedLine } from "../types";
import { fs, gcd, mistake, num, pick, reduce, sample, shuffle } from "./util-k7a";
import { matchNode, sortNode } from "./util-k1b";
import { fig, stripsFigure, step, text, textR, type Draft, type Paint } from "./util-f6-k2";
import { completeF6Blocks } from "./util-f6-explain";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { PartColor, ShareBrace } from "../types";

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

function mixMistake(
  value: number,
  message: string,
  why: string,
  tag: string,
  rule: string,
  next: string,
  row: number,
  short: string,
): Mistake {
  return { value, message, why, tag, rule, next, row, short };
}

function withWorked(stepValue: ReturnType<typeof step>, worked: WorkedLine[]) {
  return { ...stepValue, worked };
}

const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben"];

// ---------------------------------------------------------------------------
// Kontexte

interface Mix2 {
  key: string;
  /** „eine Apfelschorle“ */
  what: string;
  /** Kurzform im Plural/Sammelbegriff für Überschriften: „Apfelschorlen“ */
  whatPl: string;
  a: string;
  b: string;
  /** Flüssigkeit → Messbecher (senkrecht), sonst Streifen */
  liquid: boolean;
  /** Maß beim Abmessen (Plural) */
  vessel: string;
  /** Einheit für Mengen (Stufe 1 und 3) */
  unit: "l" | "kg" | "g";
  ratios: [number, number][];
}

const MIX2: Mix2[] = [
  { key: "schorle", what: "Apfelschorle", whatPl: "Apfelschorlen", a: "Apfelsaft", b: "Wasser", liquid: true, vessel: "Gläser", unit: "l", ratios: [[1, 1], [1, 2], [1, 3], [2, 3], [3, 2], [2, 1], [3, 1], [1, 4], [3, 4], [3, 5], [2, 5]] },
  { key: "sirup", what: "Holunderschorle", whatPl: "Holunderschorlen", a: "Holundersirup", b: "Wasser", liquid: true, vessel: "Becher", unit: "l", ratios: [[1, 4], [1, 5], [1, 6], [1, 7], [2, 5], [1, 3], [2, 7]] },
  { key: "gruen", what: "grüne Farbe", whatPl: "Grüntöne", a: "Gelb", b: "Blau", liquid: false, vessel: "Eimer", unit: "l", ratios: [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [3, 4], [4, 3], [1, 4], [5, 3], [2, 5], [1, 1]] },
  { key: "orange", what: "orange Farbe", whatPl: "Orangetöne", a: "Rot", b: "Gelb", liquid: false, vessel: "Eimer", unit: "l", ratios: [[1, 1], [1, 2], [2, 1], [1, 3], [2, 3], [3, 2], [3, 4], [1, 4], [2, 5]] },
  { key: "lila", what: "lila Farbe", whatPl: "Lilatöne", a: "Rot", b: "Blau", liquid: false, vessel: "Eimer", unit: "l", ratios: [[1, 1], [1, 2], [2, 1], [3, 2], [2, 3], [3, 1], [1, 3], [4, 3]] },
  { key: "rosa", what: "rosa Farbe", whatPl: "Rosatöne", a: "Rot", b: "Weiß", liquid: false, vessel: "Eimer", unit: "l", ratios: [[1, 3], [1, 4], [1, 5], [2, 5], [1, 2], [1, 6], [3, 5], [2, 3]] },
  { key: "moertel", what: "Mörtel", whatPl: "Mörtelmischungen", a: "Zement", b: "Sand", liquid: false, vessel: "Schaufeln", unit: "kg", ratios: [[1, 3], [1, 4], [1, 5], [2, 5], [2, 7]] },
  { key: "salzteig", what: "Salzteig", whatPl: "Salzteige", a: "Mehl", b: "Salz", liquid: false, vessel: "Tassen", unit: "g", ratios: [[2, 1], [3, 1], [3, 2], [4, 1], [5, 2]] },
  { key: "punsch", what: "Kinderpunsch", whatPl: "Punschmischungen", a: "Früchtetee", b: "Traubensaft", liquid: true, vessel: "Becher", unit: "l", ratios: [[1, 1], [2, 1], [3, 1], [3, 2], [2, 3], [1, 2], [4, 3]] },
  { key: "erde", what: "Pflanzerde", whatPl: "Erdmischungen", a: "Blumenerde", b: "Sand", liquid: false, vessel: "Schaufeln", unit: "kg", ratios: [[2, 1], [3, 1], [3, 2], [4, 1], [5, 2], [5, 3]] },
  { key: "vogelfutter", what: "Vogelfutter", whatPl: "Futtermischungen", a: "Sonnenblumenkerne", b: "Hirse", liquid: false, vessel: "Becher", unit: "g", ratios: [[1, 1], [1, 2], [2, 1], [2, 3], [3, 2], [3, 1]] },
];

interface Mix3 {
  key: string;
  what: string;
  names: [string, string, string];
  liquid: boolean;
  vessel: string;
  unit: "l" | "kg" | "g";
  ratios: [number, number, number][];
}

const MIX3: Mix3[] = [
  { key: "lassi", what: "Mango-Lassi", names: ["Mangopüree", "Joghurt", "Wasser"], liquid: true, vessel: "Becher", unit: "l", ratios: [[2, 3, 1], [1, 2, 1], [2, 2, 1], [3, 4, 1], [1, 3, 1], [3, 2, 1], [2, 3, 2]] },
  { key: "beton", what: "Beton", names: ["Zement", "Sand", "Kies"], liquid: false, vessel: "Schaufeln", unit: "kg", ratios: [[1, 2, 3], [1, 2, 4], [1, 3, 3], [1, 2, 5], [1, 3, 4]] },
  { key: "muesli", what: "Müsli", names: ["Haferflocken", "Nüsse", "Rosinen"], liquid: false, vessel: "Becher", unit: "g", ratios: [[3, 1, 1], [4, 1, 1], [5, 2, 1], [4, 2, 1], [6, 2, 1], [5, 1, 2]] },
  { key: "bowle", what: "Saftbowle", names: ["Apfelsaft", "Orangensaft", "Sprudel"], liquid: true, vessel: "Gläser", unit: "l", ratios: [[2, 1, 3], [1, 1, 2], [2, 1, 2], [3, 1, 4], [1, 2, 3], [2, 2, 3]] },
  { key: "orange", what: "hellorange Farbe", names: ["Rot", "Gelb", "Weiß"], liquid: false, vessel: "Eimer", unit: "l", ratios: [[1, 2, 3], [1, 3, 2], [2, 3, 4], [1, 1, 3], [1, 2, 5], [2, 3, 5]] },
  { key: "pflanzerde", what: "Kräutererde", names: ["Erde", "Kompost", "Sand"], liquid: false, vessel: "Schaufeln", unit: "kg", ratios: [[3, 2, 1], [4, 2, 1], [2, 1, 1], [5, 3, 2], [4, 3, 1]] },
  { key: "vogel3", what: "Vogelfutter", names: ["Sonnenblumenkerne", "Hirse", "Haferflocken"], liquid: false, vessel: "Becher", unit: "g", ratios: [[2, 1, 1], [3, 2, 1], [1, 1, 1], [3, 1, 2], [2, 3, 1]] },
];

const VESSEL_SG: Record<string, string> = { Gläser: "Glas", Becher: "Becher", Eimer: "Eimer", Schaufeln: "Schaufel", Tassen: "Tasse" };

// Keine Farbwörter in der Legende: Die Zutaten heißen oft selbst „Rot“, „Blau“ oder „Weiß“.
const PAINT_WORD: Record<"fill" | "hatch" | "white", string> = { fill: "gefärbt", hatch: "schraffiert", white: "leer" };

/** Messbecher (senkrecht, von unten gefüllt) bzw. Streifen aus gleich großen Teilen; Gruppen nacheinander. */
function mixFigure(counts: number[], liquid: boolean): { node: Content; legend: (names: string[]) => Content } {
  const kinds: ("fill" | "hatch" | "white")[] = counts.length === 2 ? ["fill", "hatch"] : ["fill", "hatch", "white"];
  const paints: Paint[] = [];
  counts.forEach((c, g) => { for (let i = 0; i < c; i++) paints.push(kinds[g] === "white" ? null : kinds[g]); });
  const n = paints.length;
  let items: FigureItem[];
  let w: number;
  let h: number;
  if (liquid) {
    const size = Math.min(0.8, 8 / n);
    // Becher: Teile von unten nach oben → Streifen von oben gezählt umkehren
    items = stripsFigure(n, [...paints].reverse(), 0.5, 0.5, 3, size * n, "h");
    // Rand des Bechers etwas höher als die Füllung
    items.push({ k: "segment", from: [0.5, 0.5], to: [0.5, -0.3] }, { k: "segment", from: [3.5, 0.5], to: [3.5, -0.3] });
    w = 4;
    h = size * n + 1;
  } else {
    const size = Math.min(1.2, 12 / n);
    items = stripsFigure(n, paints, 0.5, 0.5, size * n, 2, "v");
    w = size * n + 1;
    h = 3;
  }
  return {
    node: fig(w, h, items),
    legend: (names) => text(names.map((name, i) => `${PAINT_WORD[kinds[i]]}: ${name}`).join(" · ")),
  };
}

// ---------------------------------------------------------------------------
// Balkenmodell (t: "share"): Zutaten als Abschnitte eines Balkens, Farben je Stoff in allen Mischungen gleich

const STUFF_COLOR: Record<string, PartColor> = {
  Wasser: "blue", Sprudel: "blue", Apfelsaft: "yellow", Holundersirup: "purple", Traubensaft: "purple", Rosinen: "purple",
  Gelb: "yellow", Blau: "blue", Rot: "coral", Weiß: "white", Früchtetee: "coral", Orangensaft: "cat1", Mangopüree: "yellow",
  Joghurt: "white", Milch: "white", Mehl: "white", Haferflocken: "white", Salz: "gray", Zement: "gray", Sonnenblumenkerne: "gray",
  Sand: "yellow", Hirse: "yellow", Kies: "cat1", Nüsse: "cat1", Blumenerde: "cat1", Erde: "cat1", Kompost: "cat5",
};
const FALLBACK: PartColor[] = ["cat2", "cat1", "cat5"];

/**
 * Balken aus den Zutaten (counts Teile je Zutat). Ohne parts bleibt der Balken ungeteilt (die Teilezahl ist dann nicht
 * abzählbar); parts = Teilstriche, unitText = Text in jedem Teil („3 l“), braces = Klammern (Gesamtmenge, Zutat).
 */
function mixBar(names: readonly string[], counts: readonly number[], o: { parts?: boolean; unitText?: string; texts?: string[]; braces?: ShareBrace[] } = {}): Content {
  const used = new Set<PartColor>();
  const colors = names.map((name, i) => {
    let color = STUFF_COLOR[name] ?? FALLBACK[i];
    if (used.has(color)) color = FALLBACK.find((c) => !used.has(c)) ?? FALLBACK[i];
    used.add(color);
    return color;
  });
  const total = counts.reduce((a, b) => a + b, 0);
  return {
    t: "share", shape: "bar", wholes: [{
      ...(o.parts ? { parts: total } : {}),
      segs: counts.map((n, i) => ({ n, color: colors[i], label: names[i], ...(o.unitText ? { unitText: o.unitText } : {}), ...(o.texts?.[i] ? { text: o.texts[i] } : {}) })),
      ...(o.braces ? { braces: o.braces } : {}),
    }],
  };
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** „1 Teil“ / „3 Teile“ */
const teile = (k: number) => `${k} ${k === 1 ? "Teil" : "Teile"}`;
/** Deutung eines Verhältnisses: „Auf 3 Teile Mangopüree kommen 1 Teil Wasser und 4 Teile Joghurt.“ */
function deutung(names: string[], values: number[]): string {
  const rest = names.slice(1).map((nm, i) => `${teile(values[i + 1]!)} ${nm}`);
  const verb = values.length === 2 && values[1] === 1 ? "kommt" : "kommen";
  return `Auf ${teile(values[0]!)} ${names[0]} ${verb} ${rest.join(" und ")}.`;
}
const gcd3 = (a: number, b: number, c: number) => gcd(gcd(a, b), c);

/** Verhältnis-Lücken a : b (: c) mit gezielten Fehlerhinweisen */
function ratioGaps(values: number[], names: string[], extra: Mistake[][] = [], row = 1): Inline[] {
  const total = values.reduce((s, v) => s + v, 0);
  const parts: Inline[] = [];
  values.forEach((v, i) => {
    const others = values.filter((_, j) => j !== i);
    const orderCards: Mistake[] = others.map((o) => ({
      value: o,
      message: `Achte auf die Reihenfolge: An dieser Stelle steht ${names[i]}.`,
      why: `An dieser Stelle steht ${names[i]}; dort wurden die Teile der anderen Zutat eingetragen.`,
      tag: "Reihenfolge",
      rule: "Im Mischungsverhältnis steht jede Zutat an ihrer festen Stelle; ihre Teilezahl gehört genau dorthin.",
      next: `Zähle die Teile jeder Zutat und trage sie in der vorgegebenen Reihenfolge ein; zuerst ${names[0]}.`,
      row,
      short: `Prüfe die Reihenfolge: An dieser Stelle steht ${names[i]}.`,
    }));
    const totalCard: Mistake = {
      value: total,
      message: "Das sind alle Teile zusammen. Zähle nur die Teile dieser Zutat.",
      why: "Das ist die Summe aller Teile; gefragt ist nur die Teilezahl dieser Zutat.",
      tag: "Alle Teile gezählt",
      rule: "Ein Mischungsverhältnis nennt die Teile der einzelnen Zutaten, nicht ihre Summe.",
      next: "Trage nur die Teile dieser einen Zutat ein.",
      row,
      short: "Zähle nur die Teile dieser Zutat.",
    };
    const mistakes: Mistake[] = [
      ...(extra[i] ?? []).map((item) => ({ ...item, row: item.row ?? row })),
      ...orderCards,
      totalCard,
    ];
    if (i > 0) parts.push(" : ");
    parts.push(num(v, { width: 2, mistakes }));
  });
  return parts;
}

// ---------------------------------------------------------------------------
// mischung-verhaeltnis-angeben

function verhaeltnisAngeben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, MIX2);
    const [a, b] = pick(rng, c.ratios);
    const f = mixFigure([a, b], c.liquid);
    const reverse = rng() < 0.35;
    const names = reverse ? [c.b, c.a] : [c.a, c.b];
    const values = reverse ? [b, a] : [a, b];
    return {
      context: "mix2: " + c.key,
      intro: [text(`Das Bild zeigt die Zutaten für ${c.what} in gleich großen Teilen.`)],
      steps: [withWorked(step(
        "Gib das Mischungsverhältnis an.",
        [f.node, f.legend([c.a, c.b]), text(`${names[0]} : ${names[1]} = `, ...ratioGaps(values, names))],
        `Zusammen sind es ${values.reduce((sum, v) => sum + v, 0)} Teile. Zähle die Teile von ${names[0]} und ${names[1]} getrennt.`,
        `${values[0]} Teile ${names[0]}, ${values[1]} Teile ${names[1]} → ${names[0]} : ${names[1]} = ${values[0]} : ${values[1]}`.replace(/\b1 Teile/g, "1 Teil"),
      ), [
        { title: "Teile zählen", text: `Im Bild sind es ${teile(values[0]!)} ${names[0]} und ${teile(values[1]!)} ${names[1]}.` },
        { title: "Verhältnis aufschreiben", text: `In der vorgegebenen Reihenfolge: zuerst ${names[0]}, dann ${names[1]}. ${deutung(names, values)}`, calc: [`${names[0]} : ${names[1]} = ${values[0]} : ${values[1]}`] },
      ])],
    };
  }
  if (level === 2) {
    const c = pick(rng, MIX3);
    const r = pick(rng, c.ratios);
    const order = shuffle(rng, [0, 1, 2]);
    const names = order.map((i) => c.names[i]);
    const values = order.map((i) => r[i]);
    const asPicture = rng() < 0.5;
    const name = pick(rng, NAMES);
    const vessel = (k: number) => `${k} ${k === 1 ? VESSEL_SG[c.vessel] : c.vessel}`;
    const listed = [0, 1, 2].map((i) => `${vessel(r[i])} ${c.names[i]}`);
    const content: Content[] = [];
    if (asPicture) {
      const f = mixFigure([...r], c.liquid);
      content.push(f.node, f.legend([...c.names]));
    }
    content.push(text(`${names.join(" : ")} = `, ...ratioGaps(values, names)));
    return {
      context: "mix3: " + c.key,
      intro: [text(asPicture
        ? `Das Bild zeigt die Zutaten für ${c.what} in gleich großen Teilen.`
        : `Für ${c.what} nimmt ${name} ${listed[0]}, ${listed[1]} und ${listed[2]}.`)],
      steps: [withWorked(step(
        "Gib das Mischungsverhältnis in der vorgegebenen Reihenfolge an.",
        content,
        `Zusammen sind es ${values.reduce((sum, v) => sum + v, 0)} Teile. Zähle die Teile von ${names[0]}, ${names[1]} und ${names[2]} getrennt.`,
        `${names.join(" : ")} = ${values.join(" : ")}`,
      ), [
        { title: "Teile zählen", text: `${asPicture ? "Im Bild sind es" : "Jedes Maß ist ein Teil. Es sind"} ${names.map((nm, i) => `${teile(values[i]!)} ${nm}`).join(", ").replace(/, ([^,]*)$/, " und $1")}.` },
        { title: "Verhältnis in der Reihenfolge aufschreiben", text: `Zuerst ${names[0]}, dann ${names[1]}, dann ${names[2]}. ${deutung(names, values)}`, calc: [`${names.join(" : ")} = ${values.join(" : ")}`] },
      ])],
    };
  }
  // Stufe 3: aus Mengen oder „…-mal so viel … wie …“, gekürzt
  const kind = pick(rng, ["mengen", "mengen", "mal", "drei"]);
  const name = pick(rng, NAMES);
  if (kind === "mal") {
    const c = pick(rng, MIX2.filter((m) => m.key !== "salzteig" && m.key !== "vogelfutter"));
    const k = pick(rng, [2, 3, 4, 5]);
    const word = k === 2 ? "doppelt so viel" : `${["", "", "", "dreimal", "viermal", "fünfmal"][k]} so viel`;
    const bMore = c.ratios.filter(([x, y]) => y > x).length >= c.ratios.filter(([x, y]) => x > y).length;
    const bigIsB = bMore ? rng() < 0.85 : rng() < 0.15;
    const big = bigIsB ? c.b : c.a;
    const small = bigIsB ? c.a : c.b;
    const askSmallFirst = rng() < 0.6;
    const names = askSmallFirst ? [small, big] : [big, small];
    const values = askSmallFirst ? [1, k] : [k, 1];
    return {
      context: "mal: " + c.key,
      intro: [text(`Für ${c.what} nimmt man ${word} ${big} wie ${small}.`)],
      steps: [withWorked(step(
        "Gib das Mischungsverhältnis an.",
        // Balken ohne Teilstriche: das große Stück ist k-mal so lang wie das kleine (Teilezahl erst im Lösungsweg)
        [keyless(mixBar([small, big], [1, k])), text(`${names[0]} : ${names[1]} = `, ...ratioGaps(values, names))],
        `Auf 1 Teil ${small} kommen wie viele Teile ${big}?`,
        `${word} ${big} wie ${small}: auf 1 Teil ${small} kommen ${k} Teile ${big} → ${names[0]} : ${names[1]} = ${values[0]} : ${values[1]}`,
      ), [
        { title: "Angabe deuten", text: `„${word} ${big} wie ${small}“ heißt: Auf 1 Teil ${small} kommen ${k} Teile ${big}.`, show: [mixBar([small, big], [1, k], { parts: true, unitText: "1", braces: [{ from: 1, to: 1 + k, label: `${k} Teile`, side: "bottom" }] })] },
        { title: "Reihenfolge beachten", text: `Gefragt ist zuerst ${names[0]}, dann ${names[1]}.`, calc: [`${names[0]} : ${names[1]} = ${values[0]} : ${values[1]}`] },
      ])],
    };
  }
  if (kind === "drei") {
    const recipes = [
      { key: "muerbeteig", what: "Mürbeteig", names: ["Mehl", "Butter", "Zucker"], unit: "g", base: [3, 2, 1], k: [50, 100] },
      { key: "streusel", what: "Streusel", names: ["Mehl", "Zucker", "Butter"], unit: "g", base: [3, 2, 2], k: [50, 100] },
      { key: "beton", what: "Beton", names: ["Zement", "Sand", "Kies"], unit: "kg", base: [1, 2, 3], k: [5, 10, 20] },
      { key: "bowle", what: "Saftbowle", names: ["Apfelsaft", "Orangensaft", "Sprudel"], unit: "ml", base: [2, 1, 3], k: [100, 250] },
      { key: "lassi", what: "Mango-Lassi", names: ["Mangopüree", "Joghurt", "Milch"], unit: "ml", base: [2, 3, 1], k: [50, 100] },
      { key: "erde", what: "Kräutererde", names: ["Erde", "Kompost", "Sand"], unit: "kg", base: [3, 2, 1], k: [2, 5] },
    ];
    const rc = pick(rng, recipes);
    const k = pick(rng, rc.k);
    const amounts = rc.base.map((v) => v * k);
    const g = gcd3(amounts[0], amounts[1], amounts[2]);
    const reduced = amounts.map((v) => v / g);
    const unreducedMsg = "Das Verhältnis lässt sich noch kürzen: Teile alle drei Zahlen durch dieselbe Zahl.";
    const unreducedCard = (value: number): Mistake => ({
      value,
      message: unreducedMsg,
      why: "Alle drei Zahlen haben noch einen gemeinsamen Teiler; gekürzt werden sie kleiner, das Verhältnis bleibt gleich.",
      tag: "Nicht vollständig gekürzt",
      rule: "Ein Verhältnis ist vollständig gekürzt, wenn alle drei Zahlen keinen gemeinsamen Teiler mehr haben.",
      next: "Suche den größten gemeinsamen Teiler aller drei Zahlen und teile alle damit.",
      row: 2,
      short: "Kürze alle drei Zahlen vollständig.",
    });
    return {
      context: "drei: " + rc.key,
      intro: [text(`${name} nimmt für ${rc.what} ${amounts.map((v, i) => `${v} ${rc.unit} ${rc.names[i]}`).join(", ").replace(/, ([^,]*)$/, " und $1")}.`)],
      steps: [{ ...step(
        "Gib das Mischungsverhältnis vollständig gekürzt an.",
        [text(`${rc.names.join(" : ")} = `, ...ratioGaps(reduced, rc.names, amounts.map((v) => [unreducedCard(v), ...[2, 5, 10].filter((t) => g % t === 0 && t < g).map((t) => unreducedCard(v / t))]), 2))],
        `In ${amounts.map((v) => `${v} ${rc.unit}`).join(", ").replace(/, ([^,]*)$/, " und $1")} steckt eine gemeinsame Zahl. Welche ist die größte?`,
        `${amounts.join(" : ")} = ${reduced.join(" : ")} (alle durch ${g} geteilt)`,
      ), hintRetry: `Schreibe zuerst das Verhältnis der drei Mengen: ${amounts.join(" : ")}. Suche dann die größte Zahl, durch die alle drei teilbar sind.` }].map((stepValue) => withWorked(stepValue, [
        { title: "Mengen als Verhältnis schreiben", text: `Alle Mengen sind in ${rc.unit} angegeben.`, calc: [`${rc.names.join(" : ")} = ${amounts.join(" : ")}`] },
        { title: "Kürzen", text: `${g} ist die größte Zahl, durch die alle drei Mengen teilbar sind.`, calc: [`${amounts.map((v) => `${v} : ${g} = ${v / g}`).join("; ")}`] },
        { title: "Gekürztes Verhältnis", text: deutung(rc.names, reduced), calc: [`${rc.names.join(" : ")} = ${reduced.join(" : ")}`] },
      ])),
    };
  }
  const c = pick(rng, MIX2);
  const [a, b] = pick(rng, c.ratios);
  let unitA: string;
  let unitB: string;
  let va: number;
  let vb: number;
  let note = "";
  if (c.liquid) {
    const k = pick(rng, [50, 100, 125, 150, 200, 250]);
    va = a * k;
    vb = b * k;
    unitA = unitB = "ml";
    if (va % 1000 === 0 && rng() < 0.8) { unitA = "l"; note = ` (${va / 1000} l = ${va} ml)`; }
    else if (vb % 1000 === 0 && rng() < 0.8) { unitB = "l"; note = ` (${vb / 1000} l = ${vb} ml)`; }
  } else {
    const k = pick(rng, c.unit === "g" ? [100, 150, 200, 250] : [2, 3, 5, 10]);
    va = a * k;
    vb = b * k;
    unitA = unitB = c.unit;
  }
  const showA = unitA === "l" ? `${va / 1000} l` : `${va} ${unitA}`;
  const showB = unitB === "l" ? `${vb / 1000} l` : `${vb} ${unitB}`;
  const g = gcd(va, vb);
  const reverse = rng() < 0.3;
  const names = reverse ? [c.b, c.a] : [c.a, c.b];
  const values = reverse ? [b, a] : [a, b];
  const raw = reverse ? [vb, va] : [va, vb];
  const finalRow = note ? 3 : 2;
  const unreducedMsg = "Das Verhältnis lässt sich noch kürzen: Teile beide Zahlen durch dieselbe Zahl.";
  const unitMsg = "Rechne zuerst beide Mengen in dieselbe Einheit um.";
  const unreducedCard = (value: number): Mistake => ({
    value,
    message: unreducedMsg,
    why: "Beide Zahlen haben noch einen gemeinsamen Teiler; gekürzt werden sie kleiner, das Verhältnis bleibt gleich.",
    tag: "Nicht vollständig gekürzt",
    rule: "Ein Verhältnis ist vollständig gekürzt, wenn beide Zahlen keinen gemeinsamen Teiler mehr haben.",
    next: "Suche den größten gemeinsamen Teiler beider Zahlen und teile beide damit.",
    row: finalRow,
    short: "Kürze beide Zahlen vollständig.",
  });
  const unitCard = (value: number): Mistake => ({
    value,
    message: unitMsg,
    why: "Links und rechts vom Verhältniszeichen müssen dieselbe Einheit stehen.",
    tag: "Einheit umrechnen",
    rule: "Vor dem Kürzen werden beide Mengen in dieselbe Einheit umgerechnet.",
    next: "Forme die größere Einheit in die kleinere um: 1 l = 1000 ml.",
    row: 0,
    short: "Rechne beide Mengen in dieselbe Einheit um.",
  });
  const extra: Mistake[][] = raw.map((v) => [unreducedCard(v), ...[2, 5, 10, 25, 50].filter((t) => g % t === 0 && t < g).map((t) => unreducedCard(v / t))]);
  if (note) {
    // Einheit nicht umgerechnet: 1 l : 250 ml → 1 : 250
    if (unitA === "l") extra[reverse ? 1 : 0].push(unitCard(va / 1000));
    if (unitB === "l") extra[reverse ? 0 : 1].push(unitCard(vb / 1000));
  }
  const verb = c.liquid ? "mischt" : "mischt";
  return {
    context: "mengen: " + c.key,
    intro: [text(`${name} ${verb} für ${c.what} ${showA} ${c.a} mit ${showB} ${c.b}.`)],
    steps: [{ ...step(
      "Gib das Mischungsverhältnis vollständig gekürzt an.",
      [text(`${names[0]} : ${names[1]} = `, ...ratioGaps(values, names, extra, finalRow))],
      note
        ? `Schreibe ${showA.replace(/\./g, ",")} und ${showB.replace(/\./g, ",")} in derselben Einheit. Welche gemeinsame Zahl steckt dann in beiden?`
        : showA.includes(".") || showB.includes(".")
          ? `Rechne ${showA.replace(/\./g, ",")} und ${showB.replace(/\./g, ",")} in Milliliter um. Welche gemeinsame Zahl steckt dann in den beiden Zahlen?`
          : `In ${showA} und ${showB} steckt eine gemeinsame Zahl. Welche ist die größte?`,
      `${raw[0]} : ${raw[1]}${note ? note.replace(/^ \(/, " (Umrechnung: ").replace(/\)$/, ")") : ""} = ${values[0]} : ${values[1]} (beide durch ${g} geteilt)`,
    ), hintRetry: note
      ? `Rechne zuerst in Milliliter um: ${va} ml und ${vb} ml. Teile beide Zahlen dann durch dieselbe Zahl.`
      : `Schreibe zuerst das Verhältnis der Mengen: ${raw[0]} : ${raw[1]}. Teile beide Zahlen dann durch dieselbe Zahl.` }].map((stepValue) => withWorked(stepValue, [
      ...(note ? [{ title: "In dieselbe Einheit umrechnen", text: "Beide Mengen müssen dieselbe Einheit haben.", calc: [note.replace(/^ \(|\)$/g, "")] }] : []),
      { title: "Mengen als Verhältnis schreiben", text: `In der gefragten Reihenfolge: zuerst ${names[0]}, dann ${names[1]}.`, calc: [`${names[0]} : ${names[1]} = ${raw[0]} : ${raw[1]}`] },
      { title: "Kürzen", text: `${g} ist die größte Zahl, durch die beide Mengen teilbar sind.`, calc: [`${raw[0]} : ${g} = ${values[0]}; ${raw[1]} : ${g} = ${values[1]}`] },
      { title: "Gekürztes Verhältnis", text: deutung(names, values), calc: [`${names[0]} : ${names[1]} = ${values[0]} : ${values[1]}`] },
    ])),
  };
}

// ---------------------------------------------------------------------------
// mischung-anteil-bruch

const coprimeRatios = (list: [number, number][]) => list.filter(([a, b]) => gcd(a, b) === 1);

function anteilBruch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, MIX2);
    const [a, b] = pick(rng, coprimeRatios(c.ratios));
    const t = a + b;
    const ratioMsg = (x: number, y: number) => `Das Verhältnis ${x} : ${y} ist nicht der Bruch ${x}/${y}. Im Nenner stehen alle Teile zusammen.`;
    const otherMsg = (other: string, self: string) => `Das sind die Teile ${other}. Gefragt ist der Anteil ${self}.`;
    const otherCard = (other: string, self: string, value: number): Mistake => ({
      value,
      message: otherMsg(other, self),
      why: `Im Zähler steht die Teilezahl der gefragten Zutat ${self}.`,
      tag: "Falsche Zutat",
      rule: "Anteil = Teile dieser Zutat : alle Teile.",
      next: `Trage im Zähler die Teile von ${self} ein.`,
      short: `Im Zähler stehen die Teile von ${self}.`,
    });
    const ratioCard = (x: number, y: number, value: number): Mistake => ({
      value,
      message: ratioMsg(x, y),
      why: "Im Nenner steht die Gesamtzahl aller Teile, nicht nur die Teile einer Zutat.",
      tag: "Nenner falsch",
      rule: "Anteil = Teile dieser Zutat : alle Teile.",
      next: "Zähle die Teile beider Zutaten zusammen und trage die Summe als Nenner ein.",
      short: "Der Nenner zählt alle Teile zusammen.",
    });
    return {
      context: "anteil: " + c.key,
      intro: [text(`${cap(c.what)} wird im Verhältnis ${c.a} : ${c.b} = ${a} : ${b} gemischt.`)],
      steps: [
        withWorked({ ...step(
          "Wie viele gleich große Teile hat die Mischung insgesamt?",
          // Balken ohne Teilstriche: die Teilezahl ist nicht abzählbar (Teilung erst im Lösungsweg)
          [keyless(mixBar([c.a, c.b], [a, b])), text(`${a} + ${b} = `, num(t, { width: 2, mistakes: [mistake(Math.abs(a - b), "Die Teile beider Zutaten werden zusammengezählt.")] }), " Teile")],
          `Im Verhältnis ${a} : ${b} stehen die Teile von ${c.a} und ${c.b}. Welche zwei Zahlen zählst du zusammen?`,
          `${a} Teil${a === 1 ? "" : "e"} + ${b} Teil${b === 1 ? "" : "e"} = ${t} Teile`,
        ), hintRetry: `Schreibe zuerst ${a} + ${b} auf. Die Summe ist die Gesamtzahl der Teile.` }, [
          { title: "Teile der Zutaten zählen", text: `Die Mischung besteht aus ${a} Teil${a === 1 ? "" : "en"} ${c.a} und ${b} Teil${b === 1 ? "" : "en"} ${c.b}.` },
          { title: "Gesamtzahl der Teile", text: "Addiere die Teile beider Zutaten; diese Summe ist der Nenner beider Anteile.", calc: [`${a} + ${b} = ${t} Teile`], show: [mixBar([c.a, c.b], [a, b], { parts: true, braces: [{ label: `${t} Teile` }] })] },
        ]),
        withWorked({ ...step(
          "Welcher Anteil der Mischung ist jeweils welche Zutat?",
          [
            text(`Anteil ${c.a}: `, fracRaw(a, t, [otherCard(c.b, c.a, b)], [ratioCard(a, b, b)], 0)),
            text(`Anteil ${c.b}: `, fracRaw(b, t, [otherCard(c.a, c.b, a)], [ratioCard(b, a, a)], 1)),
          ],
          `Oben steht die Teilezahl der Zutat, unten alle Teile zusammen. Welche der Zahlen aus ${a} : ${b} gehört bei ${c.a} nach oben?`,
          `${c.a}: ${a} von ${t} Teilen = ${fs(a, t)}; ${c.b}: ${b} von ${t} Teilen = ${fs(b, t)}`,
        ), hintRetry: `Rechne zuerst den Nenner aus: ${a} + ${b}. Schreibe in den Zähler die Teile der Zutat ${c.a}.` }, [
          { title: `Anteil ${c.a}`, text: `Von ${t} Teilen ${a === 1 ? "gehört 1 Teil" : `gehören ${a} Teile`} zu ${c.a}.`, calc: [`${c.a}: ${fs(a, t)}`] },
          { title: `Anteil ${c.b}`, text: `Von ${t} Teilen ${b === 1 ? "gehört 1 Teil" : `gehören ${b} Teile`} zu ${c.b}.`, calc: [`${c.b}: ${fs(b, t)}`], show: [mixBar([c.a, c.b], [a, b], { parts: true, braces: [{ from: 0, to: a, label: fs(a, t) }, { from: a, to: t, label: fs(b, t) }] })] },
        ]),
      ],
    };
  }
  if (level === 2) {
    const c = pick(rng, MIX2);
    if (rng() < 0.5) {
      // nicht gekürztes Verhältnis → gekürzte Anteile
      const [a0, b0] = pick(rng, coprimeRatios(c.ratios).filter(([x, y]) => x + y <= 6));
      const k = pick(rng, [2, 2, 3].filter((m) => (a0 + b0) * m <= 12));
      const a = a0 * k;
      const b = b0 * k;
      const t = a + b;
      const [na, da] = reduce(a, t);
      const [nb, db] = reduce(b, t);
      const wrongOther = (value: number, other: string, self: string): Mistake => ({
        value,
        message: `Das sind die Teile ${other}. Gefragt ist der Anteil ${self}.`,
        why: `Im Zähler steht die Teilezahl der gefragten Zutat ${self}.`,
        tag: "Falsche Zutat",
        rule: "Anteil = Teile dieser Zutat : alle Teile.",
        next: `Trage im Zähler die Teile von ${self} ein.`,
        short: `Im Zähler stehen die Teile von ${self}.`,
      });
      const wrongDen = (value: number): Mistake => ({
        value,
        message: "Im Nenner stehen alle Teile zusammen, nicht nur die der anderen Zutat.",
        why: "Der Nenner muss alle Teile der Mischung zählen.",
        tag: "Nenner falsch",
        rule: "Anteil = Teile dieser Zutat : alle Teile.",
        next: "Zähle beide Zutaten zusammen und trage die Gesamtzahl als Nenner ein.",
        short: "Der Nenner zählt alle Teile zusammen.",
      });
      return {
        context: "anteil: " + c.key,
        intro: [text(`${cap(c.what)} wird im Verhältnis ${c.a} : ${c.b} = ${a} : ${b} gemischt.`)],
        steps: [withWorked({ ...step(
          "Gib die Anteile als vollständig gekürzte Brüche an.",
          [
            keyless(mixBar([c.a, c.b], [a, b])),
            text(`Anteil ${c.a}: `, fracVal(na, da, [wrongOther(b0, c.b, c.a)], [wrongDen(b), wrongDen(b0)], 1)),
            text(`Anteil ${c.b}: `, fracVal(nb, db, [wrongOther(a0, c.a, c.b)], [wrongDen(a), wrongDen(a0)], 2)),
          ],
          `Im Verhältnis ${a} : ${b} stehen die Teile beider Zutaten. Wie viele Teile sind es zusammen?`,
          `${a} + ${b} = ${t} Teile; ${c.a}: ${fs(a, t)} = ${fs(na, da)}; ${c.b}: ${fs(b, t)} = ${fs(nb, db)}`,
        ), hintRetry: `${a} + ${b} = ${t} Teile. Schreibe ${c.a} zuerst als ${fs(a, t)} und kürze dann.` }, [
          { title: "Teile insgesamt", text: `Zähle beide Zutaten zusammen.`, calc: [`${a} + ${b} = ${t} Teile`], show: [mixBar([c.a, c.b], [a, b], { parts: true, braces: [{ from: 0, to: a, label: fs(a, t) }, { from: a, to: t, label: fs(b, t) }] })] },
          { title: `Anteil ${c.a}`, text: `Kürze ${fs(a, t)} vollständig.`, calc: [`${c.a}: ${fs(a, t)} = ${fs(na, da)}`] },
          { title: `Anteil ${c.b}`, text: `Kürze ${fs(b, t)} vollständig.`, calc: [`${c.b}: ${fs(b, t)} = ${fs(nb, db)}`] },
        ])],
      };
    }
    // aus dem Anteil das Verhältnis
    const [a, b] = pick(rng, coprimeRatios(c.ratios).filter(([x, y]) => x !== y));
    const t = a + b;
    const restCard: Mistake = {
      value: t,
      message: `${t} ist die Anzahl aller Teile. Für ${c.b} bleiben ${t} − ${a} Teile.`,
      why: `Der Nenner ${t} zählt alle Teile; für ${c.b} bleibt der Rest.`,
      tag: "Alle Teile statt Rest",
      rule: "Teile insgesamt − Teile der einen Zutat = Teile der anderen Zutat.",
      next: `Ziehe die Teile von ${c.a} von allen Teilen ab.`,
      row: 1,
      short: `Rechne ${t} − ${a}.`,
    };
    return {
      context: "rueck: " + c.key,
      intro: [textR(`Eine Mischung für ${c.what}: ${fs(a, t)} davon ${a === 1 ? "ist" : "sind"} ${c.a}, der Rest ist ${c.b}.`)],
      steps: [withWorked({ ...step(
        "Gib das Mischungsverhältnis an.",
        [text(`${c.a} : ${c.b} = `, ...ratioGaps([a, b], [c.a, c.b], [[], [restCard]], 2))],
        `${a} von ${t} Teilen ${a === 1 ? "ist" : "sind"} ${c.a}. Wie viele Teile bleiben für ${c.b}?`,
        `${a} von ${t} Teilen ${a === 1 ? "ist" : "sind"} ${c.a}, ${t} − ${a} = ${b} ${b === 1 ? "Teil ist" : "Teile sind"} ${c.b} → ${a} : ${b}`,
      ), hintRetry: `Ziehe die Teile der Zutat ${c.a} von allen Teilen ab: ${t} − ${a}. Die Differenz gehört zur Zutat ${c.b}.` }, [
        { title: "Anteil deuten", text: `${fs(a, t)} bedeutet: Das Ganze hat ${t} gleich große Teile, davon gehören ${a} Teile zu ${c.a}.` },
        { title: "Fehlende Teile berechnen", text: `Für ${c.b} bleiben die übrigen Teile.`, calc: [`${t} − ${a} = ${b}`], show: [mixBar([c.a, c.b], [a, b], { parts: true, braces: [{ label: `${t} Teile` }] })] },
        { title: "Verhältnis aufschreiben", text: `In der gefragten Reihenfolge: ${c.a} : ${c.b} = ${a} : ${b}.`, calc: [`${c.a} : ${c.b} = ${a} : ${b}`] },
      ])],
    };
  }
  // Stufe 3: Kärtchen zuordnen – Teilesumme, dann Anteil
  const c = pick(rng, MIX2);
  const vessel = (k: number) => `${k} ${k === 1 ? VESSEL_SG[c.vessel] : c.vessel}`;
  interface Card { label: string; a: number; b: number }
  const plausible = coprimeRatios(c.ratios);
  const bMore = plausible.filter(([x, y]) => y > x).length >= plausible.filter(([x, y]) => x > y).length;
  const makers: ((rng: Rng) => Card)[] = [
    (r) => { const [a, b] = pick(r, plausible); return { label: `${c.a} : ${c.b} = ${a} : ${b}`, a, b }; },
    (r) => { const [a, b] = pick(r, plausible.filter(([x, y]) => x !== y)); return { label: `${vessel(a)} ${c.a} und ${vessel(b)} ${c.b}`, a, b }; },
    (r) => { const k = pick(r, [2, 3, 4]); const word = k === 2 ? "doppelt" : k === 3 ? "dreimal" : "viermal"; return bMore ? { label: `${word} so viel ${c.b} wie ${c.a}`, a: 1, b: k } : { label: `${word} so viel ${c.a} wie ${c.b}`, a: k, b: 1 }; },
    (r) => (plausible.some(([x, y]) => x === y) ? { label: `gleich viel ${c.a} wie ${c.b}`, a: 1, b: 1 } : (() => { const [a, b] = pick(r, plausible); return { label: `${c.a} : ${c.b} = ${a} : ${b}`, a, b }; })()),
  ];
  let cards: Card[] = [];
  let valid = false;
  for (let attempt = 0; attempt < 300 && !valid; attempt++) {
    cards = makers.map((mk) => mk(rng));
    const shares = cards.map((cd) => cd.a / (cd.a + cd.b));
    const labelsOk = new Set(cards.map((cd) => cd.label)).size === 4;
    valid = labelsOk && new Set(shares.map((sh) => sh.toFixed(6))).size === 4;
  }
  if (!valid) return anteilBruch(level, rng);
  const shareText = (cd: Card) => fs(...reduce(cd.a, cd.a + cd.b));
  const distract = cards.map((cd) => fs(cd.a, cd.b)).find((s) => s.split("/")[0] !== s.split("/")[1] && !cards.some((cd) => shareText(cd) === s));
  const order = shuffle(rng, cards);
  const firstCard = order[0]!;
  const digitCard = order.find((cd) => /\d/.test(cd.label)) ?? order[0]!;
  const verbalCard = order.find((cd) => /(?:doppelt|dreimal|viermal) so viel/.test(cd.label)) ?? digitCard;
  const verbalParts = verbalCard.label.match(/^(\S+) so viel (.+) wie (.+)$/);
  const verbalWord = verbalParts?.[1] ?? "doppelt";
  const verbalBig = verbalParts?.[2] ?? c.a;
  const verbalSmall = verbalParts?.[3] ?? c.b;
  return {
    context: "karten: " + c.key,
    intro: [text(`Vier Mischungen für ${c.what}: Wie groß ist jeweils der Anteil ${c.a}?`)],
    steps: [
      withWorked({ ...step(
        "Wie viele gleich große Teile hat jede Mischung insgesamt?",
        [{ t: "table", head: [["Mischung"], ["Teile insgesamt"]], rows: order.map((cd, cardIndex) => [[cd.label], [num(cd.a + cd.b, { width: 2, mistakes: [mixMistake(Math.max(cd.a, cd.b), "Zähle die Teile beider Zutaten zusammen.", "Die Gesamtzahl ist die Summe der Teile beider Zutaten; gezählt wurde nur eine Zutat.", "Nur eine Zutat gezählt", "Teile insgesamt = Teile der ersten Zutat + Teile der zweiten Zutat.", "Addiere beide Teilezahlen.", cardIndex, `${cd.a} + ${cd.b} = ${cd.a + cd.b}`)] })]]) }],
        `Bei „${verbalWord} so viel“: Wie viele Teile ${verbalBig} auf 1 Teil ${verbalSmall}? Zähle beide zusammen.`,
        order.map((cd) => `${cd.label} → ${cd.a} + ${cd.b} = ${cd.a + cd.b} Teile`).join("; "),
      ), hintRetry: `Beginne bei „${firstCard.label}“: ${firstCard.a} + ${firstCard.b}. Rechne die Summe aus und schreibe sie in die Zeile.` }, order.map((cd) => ({ title: `${cd.label}`, text: `Zähle die Teile beider Zutaten zusammen.`, calc: [`${cd.a} + ${cd.b} = ${cd.a + cd.b} Teile`], show: [mixBar([c.a, c.b], [cd.a, cd.b], { parts: true })] }))),
      { ...step(
        `Ordne jeder Mischung den Anteil ${c.a} zu.`,
        [matchNode(rng, order.map((cd) => ({ left: cd.label, right: shareText(cd) })), distract ? [distract] : [])],
        `Rechne den Anteil ${c.a} für „${digitCard.label}“ als Bruch.`,
        order.map((cd) => `${cd.label} → ${fs(cd.a, cd.a + cd.b)}${gcd(cd.a, cd.a + cd.b) > 1 ? " = " + shareText(cd) : ""}`).join("; "),
      ), hintRetry: `Beim Kärtchen ${digitCard.a} : ${digitCard.b} ${digitCard.a === 1 ? "gehört" : "gehören"} ${digitCard.a} von ${digitCard.a + digitCard.b} Teilen zur Zutat ${c.a}. Vergleiche das mit den Brüchen rechts.` },
    ],
  };
}

/** Bruchlücke nach dem Wert: ungekürzt gibt nur eine Anmerkung (kostet keinen Versuch) */
function fracVal(n: number, d: number, numM: Mistake[], denM: Mistake[], row?: number): Inline {
  const f = fracRaw(n, d, numM, denM, row) as { frac: { num: NumberGap; den: NumberGap } };
  return { frac: { ...f.frac, reduce: "remark" } };
}

/** Bruchlücke mit eigenen Fehlerhinweisen für Zähler und Nenner (Vertauschen abgefangen) */
function fracRaw(n: number, d: number, numM: Mistake[], denM: Mistake[], row?: number): Inline {
  const withRow = (list: Mistake[]): Mistake[] => list.map((item) => (item.row === undefined && row !== undefined ? { ...item, row } : item));
  const swapNum: Mistake = {
    value: d,
    message: "Zähler und Nenner vertauscht? Der Zähler steht oben.",
    why: "Der Zähler steht oben und zählt die Teile der gefragten Zutat.",
    tag: "Zähler und Nenner vertauscht",
    rule: "Anteil = Teile dieser Zutat : alle Teile.",
    next: "Trage oben die Teile der gefragten Zutat ein.",
    short: "Der Zähler steht oben, der Nenner unten.",
  };
  const swapDen: Mistake = {
    value: n,
    message: "Zähler und Nenner vertauscht? Der Nenner steht unten.",
    why: "Der Nenner steht unten und zählt alle Teile der Mischung.",
    tag: "Zähler und Nenner vertauscht",
    rule: "Anteil = Teile dieser Zutat : alle Teile.",
    next: "Trage unten die Gesamtzahl aller Teile ein.",
    short: "Der Zähler steht oben, der Nenner unten.",
  };
  return {
    frac: {
      num: num(n, { mistakes: withRow([...numM, swapNum]) }),
      den: num(d, { mistakes: withRow([...denM, swapDen]) }),
    },
  };
}

// ---------------------------------------------------------------------------
// mischung-mengen-berechnen


function mengenBerechnen(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const c = pick(rng, MIX2);
    const [a, b] = pick(rng, c.ratios);
    const t = a + b;
    const scale = c.unit === "g" ? 100 : 1;
    const maxTotal = c.liquid ? 12 : scale > 1 ? 10 : 20;
    const perOpts = [2, 3, 4, 5].filter((p) => p * t <= maxTotal);
    if (!perOpts.length) return mengenBerechnen(level, rng);
    const per = scale * pick(rng, perOpts);
    const total = t * per;
    const u = c.unit;
    const totalPartMistakes = [t - 1, t + 1].map((value) => mixMistake(
      value,
      value < t ? "Es fehlt ein Verhältnisanteil in der Summe." : "Ein Verhältnisanteil wurde zu viel gezählt.",
      "Die Gesamtzahl entsteht durch Addieren der Teile beider Zutaten.",
      value < t ? "Zu wenig gezählt" : "Zu viel gezählt",
      "Die Gesamtzahl der Teile ist die Summe der beiden Verhältnisanteile.",
      "Addiere die Teilezahlen beider Zutaten.",
      0,
      `${a} + ${b} = ${t} Teile`,
    ));
    const perValues = [...new Set([total / a, total / b].filter((value) => Number.isInteger(value) && value !== per))];
    const perMistakes = perValues.map((value) => mixMistake(
      value,
      "Die Gesamtmenge muss auf alle Verhältnisanteile verteilt werden.",
      "Hier wurde offenbar nur durch die Teilezahl einer Zutat statt durch alle Teile geteilt.",
      "Durch alle Teile teilen",
      "Menge für einen Teil = Gesamtmenge ÷ Gesamtzahl der Verhältnisanteile.",
      "Addiere zuerst beide Teilezahlen und teile dann die Gesamtmenge durch diese Summe.",
      1,
      `${total} ${u} : ${t} Teile = ${per} ${u} pro Teil`,
    ));
    const firstStep = withWorked({ ...step(
      "Wie viele Teile sind es, und wie viel ist ein Teil?",
      [
        // Balken ohne Teilstriche, Gesamtmenge als Klammer (die Menge eines Teils steht erst im Lösungsweg)
        keyless(mixBar([c.a, c.b], [a, b], { braces: [{ label: `${total} ${u}` }] })),
        text("Teile insgesamt: ", num(t, { width: 2, mistakes: totalPartMistakes })),
        text("1 Teil: ", num(per, { width: 2, unit: u, mistakes: perMistakes })),
      ],
      `Im Verhältnis ${a} : ${b} stehen die Teile beider Zutaten. Welche zwei Zahlen zählst du zusammen?`,
      `${a} + ${b} = ${t} Teile; ${total} ${u} : ${t} = ${per} ${u}`,
    ), hintRetry: `Zähle zuerst ${a} + ${b}. Teile danach die ${total} ${u} durch diese Summe.` }, [
      {
        title: "Verhältnisanteile addieren",
        text: `Die Mischung hat ${teile(a)} ${c.a} und ${teile(b)} ${c.b}.`,
        calc: [`${a} + ${b} = ${t} Teile`],
      },
      {
        title: "Menge für einen Teil berechnen",
        text: `Die ${total} ${u} werden gleichmäßig auf alle ${t} Teile verteilt.`,
        calc: [`${total} ${u} : ${t} Teile = ${per} ${u} pro Teil`],
        show: [mixBar([c.a, c.b], [a, b], { parts: true, unitText: `${per} ${u}`, braces: [{ label: `${total} ${u}` }] })],
      },
    ]);
    const ingredientStep = withWorked(step(
      "Wie viel braucht man von jeder Zutat?",
      [
        text(`${c.a}: `, num(a * per, { width: 3, unit: u, mistakes: [mixMistake(a, "Das ist die Teilezahl, noch nicht die Menge der Zutat.", "Jeder Verhältnisanteil enthält die zuvor berechnete Menge pro Teil.", "Nur Teile gezählt", "Zutatenmenge = eigene Teilezahl · Menge pro Teil.", "Multipliziere die Teilezahl dieser Zutat mit der Menge eines Teils.", 0, `${a} · ${per} ${u} = ${a * per} ${u}`)] })),
        text(`${c.b}: `, num(b * per, { width: 3, unit: u, mistakes: [mixMistake(b, "Das ist die Teilezahl, noch nicht die Menge der Zutat.", "Jeder Verhältnisanteil enthält die zuvor berechnete Menge pro Teil.", "Nur Teile gezählt", "Zutatenmenge = eigene Teilezahl · Menge pro Teil.", "Multipliziere die Teilezahl dieser Zutat mit der Menge eines Teils.", 1, `${b} · ${per} ${u} = ${b * per} ${u}`)] })),
      ],
      `Ein Teil hat ${per} ${u}. Was rechnest du für ${teile(a)} ${c.a} und ${teile(b)} ${c.b}?`,
      `${c.a}: ${a} · ${per} ${u} = ${a * per} ${u}; ${c.b}: ${b} · ${per} ${u} = ${b * per} ${u}`,
    ), [
      { title: `${c.a} berechnen`, text: `${c.a} ${a === 1 ? "ist" : "sind"} ${teile(a)} zu je ${per} ${u}.`, calc: [`${a} · ${per} ${u} pro Teil = ${a * per} ${u}`] },
      { title: `${c.b} berechnen`, text: `${c.b} ${b === 1 ? "ist" : "sind"} ${teile(b)} zu je ${per} ${u}.`, calc: [`${b} · ${per} ${u} pro Teil = ${b * per} ${u}`],
        show: [mixBar([c.a, c.b], [a, b], { parts: true, unitText: `${per} ${u}`, braces: [{ label: `${total} ${u}` }, { from: 0, to: a, label: `${a * per} ${u}`, side: "bottom" }, { from: a, to: t, label: `${b * per} ${u}`, side: "bottom" }] })] },
    ]);
    return {
      context: "menge: " + c.key,
      intro: [text(`${name} möchte ${total} ${u} ${c.what} im Verhältnis ${c.a} : ${c.b} = ${a} : ${b} mischen.`)],
      steps: [firstStep, ingredientStep],
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      // drei Zutaten
      const c = pick(rng, MIX3);
      const r = pick(rng, c.ratios);
      const t = r[0] + r[1] + r[2];
      const scale = c.unit === "g" ? 100 : 1;
      const perOpts = [2, 3, 4, 5].filter((p) => t * p <= (scale > 1 ? 20 : 40));
      if (!perOpts.length) return mengenBerechnen(level, rng);
      const per = scale * pick(rng, perOpts);
      const total = t * per;
      const u = c.unit;
      const amounts = r.map((part) => part * per);
      return {
        context: "menge3: " + c.key,
        intro: [text(`${name} mischt ${total} ${u} ${c.what} im Verhältnis ${c.names.join(" : ")} = ${r.join(" : ")}.`)],
        steps: [{ ...step(
          "Wie viel braucht man von jeder Zutat?",
          [keyless(mixBar(c.names, r, { braces: [{ label: `${total} ${u}` }] })), ...c.names.map((nm, i) => text(`${nm}: `, num(r[i] * per, { width: 3, unit: u, mistakes: [
            mixMistake(r[i], "Das ist die Anzahl der Teile. Rechne sie in " + u + " um.", `Der Verhältnisanteil von ${nm} gibt die Teilezahl an; daraus wird erst die Menge.`, "Teile statt Menge", "Zutatenmenge = eigene Teilezahl · Menge pro Teil.", "Multipliziere die Teilezahl dieser Zutat mit der Menge eines Teils.", 2 + i, `${r[i]} · ${per} ${u} = ${r[i] * per} ${u}`),
            mixMistake(Number.isInteger(total / r[i]) ? total / r[i] : -1, "Teile die Gesamtmenge durch die Anzahl ALLER Teile – dann mal die Teile dieser Zutat.", "Die Gesamtmenge wird auf alle Teile verteilt, nicht nur auf die Teile dieser Zutat.", "Durch alle Teile teilen", "Menge für einen Teil = Gesamtmenge : Gesamtzahl aller Verhältnisanteile.", "Addiere zuerst alle Verhältnisanteile und teile dann.", 1, `${total} ${u} : ${t} = ${per} ${u}`),
          ] })))],
          `Im Verhältnis ${r.join(" : ")} stehen die Teile der drei Zutaten. Wie viele Teile sind es zusammen?`,
          `${r.join(" + ")} = ${t} Teile; 1 Teil = ${total} ${u} : ${t} = ${per} ${u}; ${c.names.map((nm, i) => `${nm}: ${r[i]} · ${per} ${u} = ${r[i] * per} ${u}`).join("; ")}`,
        ), hintRetry: `Zähle zuerst ${r.join(" + ")}${amounts.includes(t) ? "" : ` = ${t}`}. Teile dann die ${total} ${u} durch diese Summe.` }].map((stepValue) => withWorked(stepValue, [
          { title: "Teile zählen", text: "Alle Teile der drei Zutaten zusammen:", calc: [`${r.join(" + ")} = ${t} Teile`] },
          { title: "Ein Teil", text: `Die ${total} ${u} werden gleichmäßig auf ${t} Teile verteilt.`, calc: [`${total} ${u} : ${t} = ${per} ${u}`], show: [mixBar(c.names, r, { parts: true, unitText: `${per} ${u}`, braces: [{ label: `${total} ${u}` }] })] },
          ...c.names.map((nm, i) => ({ title: `${nm} berechnen`, text: `${nm} ${r[i]! === 1 ? "ist" : "sind"} ${teile(r[i]!)} zu je ${per} ${u}.`, calc: [`${r[i]} · ${per} ${u} = ${r[i]! * per} ${u}`] })),
        ])),
      };
    }
    const c = pick(rng, MIX2.filter((m) => m.liquid));
    const [a, b] = pick(rng, c.ratios);
    const t = a + b;
    const per = pick(rng, [50, 100, 125, 150, 200, 250].filter((p) => t * p <= 2000 && (t * p) % 50 === 0));
    const total = t * per;
    const totalText = total % 1000 === 0 ? `${total / 1000} l` : total > 1000 && total % 100 === 0 ? `${String(total / 1000).replace(".", ",")} l` : `${total} ml`;
    const einTeilRow = totalText.endsWith(" l") ? 2 : 1;
    const mlAmounts = [a * per, b * per];
    return {
      context: "menge-ml: " + c.key,
      intro: [text(`${name} möchte ${totalText} ${c.what} im Verhältnis ${c.a} : ${c.b} = ${a} : ${b} mischen.`)],
      steps: [{ ...step(
        "Wie viel Milliliter braucht man von jeder Zutat?",
        [
          keyless(mixBar([c.a, c.b], [a, b], { braces: [{ label: totalText }] })),
          text(`${c.a}: `, num(a * per, { width: 4, unit: "ml", mistakes: [mixMistake(Number.isInteger(total / a) ? total / a : -1, "Teile die Gesamtmenge durch die Anzahl ALLER Teile.", "Die Gesamtmenge wird auf alle Teile verteilt, nicht nur auf die Teile dieser Zutat.", "Durch alle Teile teilen", "Menge für einen Teil = Gesamtmenge : Gesamtzahl aller Verhältnisanteile.", "Addiere zuerst beide Teilezahlen und teile dann.", einTeilRow, `${total} ml : ${t} = ${per} ml`)] })),
          text(`${c.b}: `, num(b * per, { width: 4, unit: "ml", mistakes: [mixMistake(Number.isInteger(total / b) ? total / b : -1, "Teile die Gesamtmenge durch die Anzahl ALLER Teile.", "Die Gesamtmenge wird auf alle Teile verteilt, nicht nur auf die Teile dieser Zutat.", "Durch alle Teile teilen", "Menge für einen Teil = Gesamtmenge : Gesamtzahl aller Verhältnisanteile.", "Addiere zuerst beide Teilezahlen und teile dann.", einTeilRow, `${total} ml : ${t} = ${per} ml`)] })),
        ],
        totalText.endsWith(" l")
          ? `Die Gesamtmenge steht als ${totalText} da, gefragt sind Milliliter. Rechne zuerst um.`
          : `Im Verhältnis ${a} : ${b} stehen die Teile beider Zutaten. Wie viele Teile sind es zusammen?`,
        `${totalText.endsWith(" l") ? `${totalText} = ${total} ml; ` : ""}${a} + ${b} = ${t} Teile; 1 Teil = ${total} ml : ${t} = ${per} ml; ${c.a}: ${a} · ${per} ml = ${a * per} ml; ${c.b}: ${b} · ${per} ml = ${b * per} ml`,
      ), hintRetry: totalText.endsWith(" l")
        ? `${totalText} = ${total} ml. Teile dann ${total} ml durch die Summe aus ${a} und ${b}.`
        : `Zähle zuerst ${a} + ${b}${mlAmounts.includes(t) ? "" : ` = ${t}`}. Teile dann die ${total} ml durch diese Summe.` }].map((stepValue) => withWorked(stepValue, [
        ...(totalText.endsWith(" l") ? [{ title: "In ml umrechnen", text: "1 l = 1000 ml.", calc: [`${totalText} = ${total} ml`] }] : []),
        { title: "Teile zählen", text: `${teile(a)} ${c.a} und ${teile(b)} ${c.b}:`, calc: [`${a} + ${b} = ${t} Teile`] },
        { title: "Ein Teil", text: `Die ${total} ml werden gleichmäßig auf ${t} Teile verteilt.`, calc: [`${total} ml : ${t} = ${per} ml`], show: [mixBar([c.a, c.b], [a, b], { parts: true, unitText: `${per} ml`, braces: [{ label: totalText }] })] },
        { title: `${c.a} berechnen`, text: `${c.a} ${a === 1 ? "ist" : "sind"} ${teile(a)} zu je ${per} ml.`, calc: [`${a} · ${per} ml = ${a * per} ml`] },
        { title: `${c.b} berechnen`, text: `${c.b} ${b === 1 ? "ist" : "sind"} ${teile(b)} zu je ${per} ml.`, calc: [`${b} · ${per} ml = ${b * per} ml`] },
      ])),
    };
  }
  // Stufe 3: eine Zutatenmenge gegeben
  const c = pick(rng, MIX2);
  const [a, b] = pick(rng, c.ratios.filter(([x, y]) => x !== y));
  const liquid = c.liquid;
  const u = liquid ? "ml" : c.unit;
  const per = liquid || u === "g" ? pick(rng, [50, 100, 150, 200, 250]) : pick(rng, [2, 3, 4, 5, 6]);
  // die gegebene Zutat hat möglichst mindestens 2 Teile (sonst ist „1 Teil“ nur Abschreiben)
  const givenA = a >= 2 && b >= 2 ? rng() < 0.5 : a >= 2;
  const given = givenA ? a * per : b * per;
  const givenName = givenA ? c.a : c.b;
  const otherName = givenA ? c.b : c.a;
  const other = givenA ? b * per : a * per;
  const gParts = givenA ? a : b;
  const oParts = givenA ? b : a;
  const total = (a + b) * per;
  const wrongOther = Number.isInteger((given * gParts) / oParts) ? (given * gParts) / oParts : -1;
  return {
    context: "rueck: " + c.key,
    intro: [text(`${cap(c.what)} wird im Verhältnis ${c.a} : ${c.b} = ${a} : ${b} gemischt. ${name} hat ${given} ${u} ${givenName}.`)],
    steps: [withWorked({ ...step(
      `Wie viel ${otherName} braucht ${name}, und wie viel ergibt das insgesamt?`,
      [
        // Balken ohne Teilstriche: Klammer nur über der gegebenen Zutat, die andere mit „?“ (Gesamtmenge ist gesucht)
        keyless(mixBar([c.a, c.b], [a, b], { braces: givenA ? [{ from: 0, to: a, label: `${given} ${u}` }, { from: a, to: a + b, label: "?" }] : [{ from: 0, to: a, label: "?" }, { from: a, to: a + b, label: `${given} ${u}` }] })),
        text("1 Teil: ", num(per, { width: 3, unit: u, mistakes: [mixMistake(Number.isInteger(given / (a + b)) ? given / (a + b) : -1, `Die ${given} ${u} sind nicht die ganze Mischung, sondern nur ${gParts === 1 ? "1 Teil" : `die ${gParts} Teile`} ${givenName}.`, `Die gegebene Menge gehört zu den Teilen von ${givenName}, nicht zur ganzen Mischung.`, "Gegebene Menge fehlgedeutet", "Die gegebene Menge gehört zu den Teilen einer Zutat; daraus wird der Wert eines Teils bestimmt.", `Teile die gegebene Menge durch die Teilezahl von ${givenName}.`, 0, `${given} ${u} : ${gParts} = ${per} ${u}`)] })),
        text(`${otherName}: `, num(other, { width: 4, unit: u, mistakes: [
          mixMistake(wrongOther, "Verhältnis vertauscht? Rechne mit der Menge für einen Teil.", "Die Menge der anderen Zutat entsteht aus ihrer Teilezahl und dem Wert eines Teils.", "Verhältnis vertauscht", "Menge = Teilezahl der Zutat · Menge pro Teil.", `Multipliziere die Teilezahl von ${otherName} mit dem Wert eines Teils.`, 1, `${oParts} · ${per} ${u} = ${other} ${u}`),
          mixMistake(given, `Es sind nicht gleich viele Teile: ${gParts} ${gParts === 1 ? "Teil" : "Teile"} ${givenName}, ${oParts} ${oParts === 1 ? "Teil" : "Teile"} ${otherName}.`, `Beide Zutaten haben unterschiedlich viele Teile; die gegebene Menge gehört zu ${givenName}.`, "Gleiche Teile angenommen", "Jede Zutat wird mit ihrer eigenen Teilezahl berechnet.", `Verwende für ${otherName} die Teilezahl ${oParts}.`, 1, `${oParts} · ${per} ${u} = ${other} ${u}`),
        ] })),
        text("Mischung insgesamt: ", num(total, { width: 4, unit: u, mistakes: [mixMistake(other, `Zähle auch die ${given} ${u} ${givenName} dazu.`, "Die Gesamtmenge besteht aus beiden Zutaten.", "Zutat vergessen", "Gesamtmenge = Menge der ersten Zutat + Menge der zweiten Zutat.", "Addiere beide Zutatenmengen.", 2, `${given} ${u} + ${other} ${u} = ${total} ${u}`)] })),
      ],
      `${given} ${u} ${givenName} sind ${teile(gParts)}. Wie viel ist ein Teil?`,
      `1 Teil = ${given} ${u} : ${gParts} = ${per} ${u}; ${otherName}: ${oParts} · ${per} ${u} = ${other} ${u}; insgesamt ${given} ${u} + ${other} ${u} = ${total} ${u}`,
    ), hintRetry: `Teile die ${given} ${u} durch ${gParts}. Mit dem Wert eines Teils rechnest du dann ${otherName} aus.` }, [
      { title: "Menge für einen Teil", text: `${given} ${u} ${givenName} sind ${gParts} ${gParts === 1 ? "Teil" : "Teile"}; also ist ein Teil ${given} : ${gParts} = ${per} ${u}.`, calc: [`${given} ${u} : ${gParts} = ${per} ${u}`] },
      { title: `${otherName} berechnen`, text: `${oParts} ${oParts === 1 ? "Teil" : "Teile"} ${otherName} zu je ${per} ${u}.`, calc: [`${oParts} · ${per} ${u} = ${other} ${u}`] },
      { title: "Mischung insgesamt", text: "Zähle beide Zutatenmengen zusammen.", calc: [`${given} ${u} + ${other} ${u} = ${total} ${u}`],
        show: [mixBar([c.a, c.b], [a, b], { parts: true, unitText: `${per} ${u}`, braces: [{ label: `${total} ${u}` }, { from: 0, to: a, label: `${a * per} ${u}`, side: "bottom" }, { from: a, to: a + b, label: `${b * per} ${u}`, side: "bottom" }] })] },
    ])],
  };
}

// ---------------------------------------------------------------------------
// mischung-vergleichen

function vergleichen(level: Level, rng: Rng): Draft {
  // nur Mischungen, bei denen viele Verhältnisse sinnvoll sind
  const c = pick(rng, MIX2.filter((mx) => ["gruen", "punsch", "vogelfutter", "schorle", "orange", "lila"].includes(mx.key)));
  const count = level === 3 ? 4 : 3;
  let pairs: [number, number][] = [];
  for (let attempt = 0; attempt < 200; attempt++) {
    if (level === 1) {
      const t = pick(rng, [4, 5, 6, 8]);
      const as = sample(rng, Array.from({ length: t - 1 }, (_, i) => i + 1), 3);
      pairs = as.map((x) => [x, t - x]);
    } else {
      const pool: [number, number][] = [];
      for (let x = 1; x <= 5; x++) for (let y = 1; y <= 5; y++) if (gcd(x, y) === 1) pool.push([x, y]);
      pairs = sample(rng, pool, count);
    }
    const shares = pairs.map(([x, y]) => x / (x + y));
    if (new Set(shares.map((s) => s.toFixed(6))).size !== count) continue;
    const sums = new Set(pairs.map(([x, y]) => x + y));
    if (level >= 2 && sums.size < 2) continue;
    if (level === 3) {
      // mindestens zwei Anteile nah beieinander (Unterschied höchstens 1/10), damit Gleichnamig-Machen nötig ist
      const sorted = [...shares].sort((p, q) => p - q);
      if (!sorted.some((s, i) => i > 0 && s - sorted[i - 1] <= 0.1)) continue;
      if (sums.size < 3) continue;
      // Falle „nur die Teile der Zutat zählen“: gleiche erste Zahl, andere Summe (2 : 3 gegen 2 : 5)
      if (!pairs.some(([x, y], i) => pairs.some(([u, v], j) => j !== i && u === x && v !== y))) continue;
    }
    break;
  }
  const ascending = rng() < 0.6;
  const items = pairs.map(([x, y]) => ({ text: `${x} : ${y}`, key: x / (x + y) }));
  const shareStr = ([x, y]: [number, number]) => `${fs(x, x + y)} (${x} : ${y}${level > 1 ? `, ≈ ${String(Math.round((100 * x) / (x + y)) / 100).replace(".", ",")}` : ""})`;
  const sameSum = level === 1;
  const midPair = [...pairs].sort((p, q) => p[0] / (p[0] + p[1]) - q[0] / (q[0] + q[1]))[Math.floor((pairs.length - 1) / 2)] ?? pairs[0]!;
  const dir = ascending ? `den kleinsten Anteil ${c.a} zuerst` : `den größten Anteil ${c.a} zuerst`;
  const firstPair = pairs[0]!;
  const secondPair = pairs[1]!;
  return {
    context: "vergleich: " + c.key,
    intro: [text(`Die Kärtchen zeigen verschiedene ${c.whatPl} im Verhältnis ${c.a} : ${c.b}.`)],
    steps: [{ ...step(
      `Ordne nach dem Anteil ${c.a}.`,
      [sortNode(rng, items, ascending, dir)],
      sameSum
        ? `Alle Mischungen haben gleich viele Teile. Vergleiche die ersten Zahlen, zum Beispiel ${midPair[0]} aus ${midPair[0]} : ${midPair[1]}.`
        : `Vergleiche ${pairs[0]![0]} : ${pairs[0]![1]} mit ${pairs[1]![0]} : ${pairs[1]![1]}. Bei welcher Mischung ist der Anteil ${c.a} größer?`,
      `Anteile ${c.a}: ${[...pairs].sort(([x1, y1], [x2, y2]) => (ascending ? 1 : -1) * (x1 / (x1 + y1) - x2 / (x2 + y2))).map(shareStr).join(ascending ? " < " : " > ")}`,
    ), hintRetry: `Schreibe den Anteil ${c.a} bei ${firstPair[0]} : ${firstPair[1]} als ${fs(firstPair[0], firstPair[0] + firstPair[1])} und bei ${secondPair[0]} : ${secondPair[1]} als ${fs(secondPair[0], secondPair[0] + secondPair[1])}. Vergleiche dann die beiden Brüche.` }],
  };
}

type MixDraft = ReturnType<BlockDef["generate"]>;

/** Nach der automatischen Ergänzung: Fehlerkarte und Lösungsweg des Sortier-Schritts auf den Vergleich beziehen. */
function refineVergleich(task: MixDraft): MixDraft {
  const intro = JSON.stringify(task.intro ?? []);
  const names = intro.match(/im Verhältnis (\p{L}+) : (\p{L}+)/u);
  const first = names?.[1] ?? "";
  const steps = task.steps.map((step) => {
    const sort = step.content.find((node) => node.t === "sort");
    if (!sort || sort.t !== "sort") return step;
    const hintCopy = step.worked?.[0]?.title === "Vorgehen" && step.worked[0].text.trim() === step.hint.trim();
    const worked = hintCopy && step.worked
      ? [
        { title: "Anteile als Brüche", text: first ? `Schreibe jeden Anteil ${first} als Bruch: Teile ${first} durch alle Teile der Mischung.` : "Schreibe jeden Anteil als Bruch: Teile der gefragten Zutat durch alle Teile." },
        ...step.worked.slice(1),
      ]
      : step.worked;
    const content = step.content.map((node) => {
      if (node.t !== "sort" || !Array.isArray(node.mistakes)) return node;
      return { ...node, mistakes: node.mistakes.map((raw) => raw && typeof raw === "object" ? {
        ...raw,
        message: "Die Reihenfolge stimmt noch nicht – was muss zuerst kommen?",
        why: "Die Reihenfolge ist genau vertauscht: Der größte Anteil steht dort, wo der kleinste stehen soll (oder umgekehrt).",
        tag: "Reihenfolge",
        rule: "Vergleiche die Anteile am selben Ganzen; bei gleicher Teilesumme entscheidet die Teilezahl, sonst machst du die Nenner gleichnamig.",
        next: "Schreibe jeden Anteil als Bruch, vergleiche die Brüche und ordne sie Schritt für Schritt.",
        row: 1,
        short: "Schreibe jeden Anteil als Bruch und vergleiche.",
      } : raw) };
    }) as Content[];
    return { ...step, content, ...(worked ? { worked } : {}) };
  });
  return { ...task, steps };
}

export const f6MischungBlocks: BlockDef[] = completeF6Blocks([
  block("mischung-verhaeltnis-angeben", verhaeltnisAngeben),
  block("mischung-anteil-bruch", anteilBruch),
  block("mischung-mengen-berechnen", mengenBerechnen),
  block("mischung-vergleichen", vergleichen),
]).map((def) => ({
  ...def,
  generate(level, rng) {
    const task = def.generate(level, rng);
    return def.id === "mischung-vergleichen" ? refineVergleich(task) : task;
  },
}));
