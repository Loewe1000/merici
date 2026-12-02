// Klasse 10 · Kapitel 1 Vierfeldertafeln (inkl. Streifzug Glücksräder mit Winkeln)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md.
//
// Streifzug „Glücksräder mit Winkeln“: Glücksrad mit Winkeln als Feldbeschriftung (wheel mit weight + label „120°“), Glücksrad
// gestalten mit „Kreisdiagramm einstellen“ (pie.draw). Nicht gebaut: kreisel-versuchsreihe (braucht den Zufallsgenerator).
// Tafeln: t "fourfold" (auch 2 × 3), Baumdiagramme: t "tree". Merkmale beschriften: Tabelle mit Auswahl-Lücken in den Köpfen
// (die Köpfe der fourfold-Tafel sind reiner Text).

import { startParts } from "../check";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, PartColor, Rng, SelectGap, Step, WorkedLine } from "../types";
import { COLOR_NOUN, F, P, WHEEL_COLORS, binom, gcd, mistake, pick, randInt, range, reduce, sample, sel, shuffle, spread, type Draft } from "./util-f7-k6";
import { fgap, fx as fxr, wf, wfs, type Fr } from "./util-k8-k6";
const fx = (n: number, d: number) => fxr([n, d]);
import {
  CTX, COMPARE_KEYS, TEST_CTX, addedInstead, askCol, askRow, cap, cardAnd, cardCol, cardColCond, cardRow, cardRowCond, cellName, colMain, colSub, ctxByKey,
  ctxTable, decS, derivText, fracChain, randomOne, BIG_CTX, pickRates, unitsTable, plausible, andCol, PREV, evAnd, evCol, evRow, ffC, ffShow, fmt, fracS, full, groupAll, groupCol, groupRow, ngap, pctGap, pctS, r9, randInner, roundSafe, roundTo,
  sCol, sDavon, sInner, sRow, sUnter, solve, tree2, uniformKeys, type Ctx, type Derivation,
} from "./util-k10-k1";

/** Schritt mit optionalem ausführlichem Lösungsweg (worked) */
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step =>
  (worked ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation });
/** Zeile des Lösungswegs */
const L = (title: string, text: string, calc?: string[], show?: Content[]): WorkedLine => ({ title, text, ...(calc ? { calc } : {}), ...(show ? { show } : {}) });

const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate: (level, rng) => uniformKeys(generate(level, rng)) });

/** Wiederholen, bis ok (Notbremse) */
function retry<T>(make: () => T | null, tries = 20000): T {
  for (let i = 0; i < tries; i++) { const x = make(); if (x !== null) return x; }
  throw new Error("retry: keine passende Zufallsauswahl");
}

const pctOf = (k: number, n: number) => r9((100 * k) / n);
/** Tafel-Köpfe eines Kontexts */
const heads = (x: Ctx) => ({ rh: [...x.row.heads], ch: [...x.col.heads] });
/** Einleitung: Kontext + „eine Person wird zufällig ausgewählt“ */
const sgLow = (x: Ctx) => x.who.Sg.charAt(0).toLowerCase() + x.who.Sg.slice(1);
const pickLine = (x: Ctx) => `Aus allen ${x.who.dat} wird ${x.who.one} zufällig ausgewählt.`;
/** absolute Zufallstafel mit Gesamtzahl n */
/** Kontext ohne „zwei Klassen“, der zur Gesamtzahl n passt */
const bigCtx = (rng: Rng, n = 0) => pick(rng, BIG_CTX.filter((c) => (c.maxN ?? Infinity) >= n));
/** „= 37,5 %“ bei exaktem Wert, sonst „≈ 13,9 %“ (Prozent auf Zehntel) */
const apx = (v: number) => (Math.abs(roundTo(v, 1) - r9(v)) < 1e-9 ? `= ${pctS(r9(v))}` : `≈ ${roundTo(v, 1).toFixed(1).replace(".", ",")} %`);
const eqSign = (v: number) => (Math.abs(roundTo(v, 1) - r9(v)) < 1e-9 ? "  =  " : "  ≈  ");
/** Kontext ohne feste Anteilsbereiche (für frei gewählte Prozentangaben im Text) */
const freeCtx = (rng: Rng) => pick(rng, BIG_CTX.filter((c) => c.key !== "schrauben"));
const transpose = (m: number[][]) => m[0].map((_, j) => m.map((row) => row[j]));

// ===========================================================================
// Streifzug: Glücksräder mit Winkeln
// ===========================================================================

const WHEEL_CTX: [string, string][] = [
  ["schulfest", "Beim Schulfest steht ein Glücksrad mit verschieden großen Feldern."],
  ["spieleabend", "Für einen Spieleabend hat eine Klasse ein Glücksrad gebastelt."],
  ["kirmes", "Auf der Kirmes kann man an einem Glücksrad kleine Preise gewinnen."],
  ["eröffnung", "Ein Sportgeschäft lässt bei der Eröffnung an einem Glücksrad drehen."],
  ["sommerfest", "Beim Sommerfest im Verein gibt es ein Glücksrad."],
  ["brettspiel", "In einem selbst entworfenen Brettspiel entscheidet ein Glücksrad, wie es weitergeht."],
  ["tombola", "Bei der Tombola der Theater-AG wird an einem Glücksrad gedreht."],
];

/** k Winkel (Vielfache von unit, mindestens minDeg), Summe 360 */
function angles(rng: Rng, k: number, unit: number, minDeg: number, ok: (a: number[]) => boolean): number[] {
  return retry(() => {
    const u = randInner(rng, 360, 1, k, minDeg, 360 - (k - 1) * minDeg, { step: unit })[0];
    return ok(u) ? u : null;
  });
}

const winkelWkt = block("kreisel-winkel-wkt", (level, rng) => {
  const [ctx, text] = pick(rng, WHEEL_CTX);
  const k = level === 3 ? randInt(rng, 4, 5) : level === 1 ? randInt(rng, 3, 5) : randInt(rng, 3, 4);
  const deg = level === 1
    ? angles(rng, k, 30, 30, (a) => new Set(a).size > 1)
    : angles(rng, k, 5, 30, (a) => a.filter((v) => v % 30 !== 0).length >= 2 && a.every((v) => v <= 200));
  if (level <= 2) {
    const colors = sample(rng, WHEEL_COLORS, k);
    const sectors = spread(rng, colors.map((c, i) => ({ color: c, label: `${deg[i]}°`, weight: deg[i] })), (s) => s.color);
    const choices = range(0, k - 1).filter((i) => deg[i] * k !== 360); // 1/k verwerfen: Felder zählen wäre sonst zufällig richtig
    const t = pick(rng, choices.length ? choices : range(0, k - 1));
    const a = deg[t], name = COLOR_NOUN[colors[t]];
    const hint = `Das Feld ${name} hat ${a}°. Welcher Anteil des ganzen Rads von 360° ist das?`;
    const m = wfs(wf([1, k], "Die Felder sind verschieden groß – es zählt der Winkel, nicht die Anzahl der Felder."), { num: [], den: [mistake(100, "Ein Vollwinkel hat 360°, nicht 100°.")] });
    const parts: Inline[] = [`P(${name}) = `, fgap([a, 360], m)];
    if (level === 2) parts.push(eqSign(pctOf(a, 360)), pctGap(pctOf(a, 360), 1, [mistake(a, "Das ist der Winkel. Teile ihn durch 360° und rechne in Prozent um.")]));
    const worked1 = [
      L("Feld und Winkel", `Gesucht ist das Feld ${name}. Sein Winkel steht auf dem Rad.`, [`Winkel von ${name}: ${a}°`], [{ t: "wheel", pointer: true, sectors }]),
      L("Das Ganze", "Die Felder sind verschieden groß. Darum zählt nicht, wie viele Felder es gibt, sondern wie viel Winkel sie haben. Das ganze Rad ist ein Vollwinkel: 360°.", ["Ganzes: 360°"]),
      L("Anteil als Bruch", "Die Wahrscheinlichkeit ist der Anteil des Feldes am ganzen Rad: Winkel des Feldes durch 360°.", [`P(${name}) = ${a}/360`]),
      ...(gcd(a, 360) > 1 ? [L("Kürzen", "Kürze den Bruch mit der größten Zahl, die in Zähler und Nenner passt.", [`${a}/360 = ${fracS(a, 360)}`])] : []),
      ...(level === 2 ? [L("In Prozent", "Teile den Zähler durch den Nenner. Das Ergebnis schreibst du als Prozent.", [`${a} : 360 ${apx(pctOf(a, 360))}`])] : []),
      L("Ergebnis", `Die Wahrscheinlichkeit für ${name} ist ${fracS(a, 360)}${level === 2 ? ` ${apx(pctOf(a, 360))}` : ""}.`),
    ];
    return {
      context: ctx,
      intro: [P(text), { t: "wheel", pointer: true, sectors }],
      steps: [{ ...step(level === 1 ? `Gib die Wahrscheinlichkeit für ${name} als gekürzten Bruch an.` : `Gib die Wahrscheinlichkeit für ${name} als gekürzten Bruch und in Prozent an.`, [P(...parts)], hint,
        `Das Feld ${name} hat ${a}°: ${a}/360 = ${fracS(a, 360)}${level === 2 ? ` ${apx(pctOf(a, 360))}` : ""}.`, worked1),
        hintRetry: level === 2
          ? `Setze den Winkel des Feldes, ${a}°, in den Zähler und 360° in den Nenner.`
          : `Setze den Winkel des Feldes, ${a}°, in den Zähler und 360° in den Nenner. Kürze danach.` }],
    };
  }
  // Stufe 3: Ereignis aus mehreren Feldern bzw. Gegenereignis
  const kind = pick(rng, ["twice", "or", "not"] as const);
  const pal = sample(rng, WHEEL_COLORS, 3);
  let colors: PartColor[];
  if (kind === "twice") colors = [pal[0], pal[0], ...Array.from({ length: k - 2 }, (_, i) => pal[1 + (i % 2)])];
  else colors = Array.from({ length: k }, (_, i) => pal[i % 3]);
  const sectors = spread(rng, colors.map((c, i) => ({ color: c, label: `${deg[i]}°`, weight: deg[i] })), (s) => s.color);
  const sumOf = (c: PartColor) => deg.filter((_, i) => colors[i] === c).reduce((a, b) => a + b, 0);
  let event: string, fav: number, why: string;
  const extra: { num: Mistake[]; den: Mistake[] }[] = [];
  if (kind === "twice") {
    fav = sumOf(pal[0]); event = COLOR_NOUN[pal[0]];
    const one = deg[colors.indexOf(pal[0])];
    extra.push(wf([one, 360], "Es gibt mehrere Felder mit dieser Farbe – addiere ihre Winkel."));
    why = `${COLOR_NOUN[pal[0]]}: ${deg.filter((_, i) => colors[i] === pal[0]).join("° + ")}° = ${fav}°`;
  } else if (kind === "or") {
    fav = sumOf(pal[0]) + sumOf(pal[1]); event = `${COLOR_NOUN[pal[0]]} oder ${COLOR_NOUN[pal[1]]}`;
    extra.push(wf([sumOf(pal[0]), 360], `Das ist nur ${COLOR_NOUN[pal[0]]}. Bei „oder“ zählen beide Farben.`));
    why = `${COLOR_NOUN[pal[0]]} und ${COLOR_NOUN[pal[1]]}: ${deg.filter((_, i) => colors[i] === pal[0] || colors[i] === pal[1]).join("° + ")}° = ${fav}°`;
  } else {
    const c = sumOf(pal[2]);
    fav = 360 - c; event = `nicht ${COLOR_NOUN[pal[2]]}`;
    extra.push(wf([c, 360], `Das ist die Wahrscheinlichkeit für ${COLOR_NOUN[pal[2]]}. Gesucht ist das Gegenereignis.`));
    why = `${COLOR_NOUN[pal[2]]} hat ${c}°, also bleiben 360° − ${c}° = ${fav}°`;
  }
  const parts3 = deg.filter((_, i) => (kind === "twice" ? colors[i] === pal[0] : kind === "or" ? colors[i] === pal[0] || colors[i] === pal[1] : colors[i] === pal[2]));
  const worked3 = [
    ...(kind === "not"
      ? [
        L("Gegenereignis", `Statt alle Felder außer ${COLOR_NOUN[pal[2]]} zu sammeln, rechnest du leichter: Zuerst den Winkel von ${COLOR_NOUN[pal[2]]} bestimmen.`, [parts3.length > 1 ? `${COLOR_NOUN[pal[2]]}: ${parts3.join("° + ")}° = ${sumOf(pal[2])}°` : `${COLOR_NOUN[pal[2]]}: ${sumOf(pal[2])}°`], [{ t: "wheel", pointer: true, sectors }]),
        L("Vom Vollwinkel abziehen", "Alles, was nicht zu dieser Farbe gehört, bleibt vom Vollwinkel übrig.", [`360° − ${sumOf(pal[2])}° = ${fav}°`]),
      ]
      : [
        L("Passende Felder", kind === "twice" ? `Mehrere Felder haben diese Farbe. Alle gehören zum Ereignis „${event}“.` : `Bei „oder“ gehören die Felder beider Farben zum Ereignis.`, [`Felder: ${parts3.map((z) => `${z}°`).join(", ")}`], [{ t: "wheel", pointer: true, sectors }]),
        L("Winkel addieren", "Zähle nicht die Felder, sondern addiere ihre Winkel.", [`${parts3.join("° + ")}° = ${fav}°`]),
      ]),
    L("Anteil als Bruch", "Winkel des Ereignisses durch den Vollwinkel 360°.", [`P(${event}) = ${fav}/360`]),
    L("Kürzen", "Kürze den Bruch.", [`${fav}/360 = ${fracS(fav, 360)}`]),
    L("Ergebnis", `Die Wahrscheinlichkeit für „${event}“ ist ${fracS(fav, 360)}.`),
  ];
  return {
    context: ctx,
    intro: [P(text), { t: "wheel", pointer: true, sectors }],
    steps: [{ ...step(`Gib die Wahrscheinlichkeit für „${event}“ als gekürzten Bruch an.`, [P(`P(${event}) = `, fgap([fav, 360], wfs(...extra, wf([1, 2], "Zähle nicht die Farben, sondern die Winkel."))))],
      kind === "not"
        ? `Beim Gegenereignis zählt nur ${COLOR_NOUN[pal[2]]} mit ${sumOf(pal[2])}°. Wie viel Grad bleiben von 360° übrig?`
        : kind === "twice"
        ? `${parts3.length} Felder haben die Farbe ${COLOR_NOUN[pal[0]]}. Welche Winkel dieser Felder zählst du zusammen?`
        : `Zu „${event}“ gehören ${parts3.length} Felder. Welche Winkel zählst du zusammen?`,
      `${why}; ${fav}/360 = ${fracS(fav, 360)}.`, worked3),
      hintRetry: kind === "not"
        ? `Ziehe zuerst ${360 - fav}° von 360° ab: 360° − ${360 - fav}° = ${fav}°. Teile danach durch 360°.`
        : kind === "twice"
        ? `Zähle zuerst die Winkel der Felder dieser Farbe: ${parts3.join("° + ")}° = ${fav}°. Teile die Summe danach durch 360°.`
        : `Zähle zuerst die Winkel beider Farben: ${parts3.join("° + ")}° = ${fav}°. Teile die Summe danach durch 360°.` }],
  };
});

const GESTALT_CTX: [string, string][] = [
  ["schulfest", "Für das Schulfest"], ["spieleabend", "Für einen Spieleabend"], ["tombola", "Für die Tombola der Theater-AG"],
  ["kirmes", "Für einen Stand auf der Kirmes"], ["brettspiel", "Für ein selbst entworfenes Brettspiel"], ["sommerfest", "Für das Sommerfest im Verein"],
];
const LABELS2 = [["Gewinn", "Niete"], ["Freilos", "Niete"], ["Preis", "kein Preis"], ["rot", "blau"], ["Joker", "Aussetzen"]];
const LABELS3 = [["Hauptpreis", "Trostpreis", "Niete"], ["Buch", "Stift", "Niete"], ["Gutschein", "Süßigkeit", "Niete"], ["vor", "zurück", "Aussetzen"], ["rot", "blau", "gelb"]];

const gestalten = block("kreisel-gestalten", (level, rng) => {
  for (;;) {
    const d = gestaltenTry(level, rng);
    if (d) return d;
  }
});
function gestaltenTry(level: Level, rng: Rng): Draft | null {
  const [ctx, forWhat] = pick(rng, GESTALT_CTX);
  let labels: string[], parts: number[], d: number, shown: Inline[];
  let asDec = false;
  if (level === 1) {
    labels = pick(rng, LABELS2);
    d = pick(rng, [3, 4, 5, 6, 8, 10, 12]);
    const p = pick(rng, range(1, d - 1).filter((x) => gcd(x, d) === 1 && 2 * x !== d));
    parts = [p, d - p];
    shown = labels.flatMap((l, i): Inline[] => [...(i ? ["   "] : []), `P(${l}) = `, F(...reduce(parts[i], d))]);
  } else if (level === 2) {
    labels = pick(rng, LABELS3);
    d = pick(rng, [6, 8, 10, 12]);
    parts = retry(() => { const u = randInner(rng, d, 1, 3, 1, d - 2)[0]; return u.every((x) => x === u[0]) ? null : u; });
    shown = labels.flatMap((l, i): Inline[] => [...(i ? ["   "] : []), `P(${l}) = `, F(...reduce(parts[i], d))]);
  } else {
    labels = pick(rng, LABELS3);
    d = 20;
    parts = retry(() => { const u = randInner(rng, 20, 1, 3, 1, 16)[0]; return new Set(u).size < 2 ? null : u; });
    asDec = rng() < 0.5;
    shown = labels.flatMap((l, i): Inline[] => [...(i ? ["   "] : []), `P(${l}) = ${asDec ? decS(parts[i] / 20) : pctS(parts[i] * 5)}`]);
  }
  const unit = 360 / d;
  const answer = parts.map((x) => x * unit);
  if (startParts(answer.length, 360, unit).join() === answer.join()) return null;
  const perc = level === 3;
  const worked = [
    L("Vollwinkel", "Das ganze Rad ist ein Vollwinkel. Jede Wahrscheinlichkeit sagt, welcher Teil davon dem Feld gehört.", ["Vollwinkel: 360°"]),
    L(perc ? "Ein Teil" : "Ein Teil", perc ? "Die Hilfslinien teilen den Kreis in 20 gleiche Teile. Jeder Teil ist 5 % des Rades." : `Die Hilfslinien teilen den Kreis in ${d} gleiche Teile. Wie groß ist ein Teil?`, perc ? ["5 % von 360° = 360° : 20 = 18°"] : [`360° : ${d} = ${unit}°`]),
    L("Teile je Feld", perc ? `Rechne jede Angabe in Teile um: ein Teil sind 5 % bzw. ${decS(0.05)}.` : "Schreibe jede Wahrscheinlichkeit mit dem Nenner " + d + ", dann siehst du die Zahl der Teile.",
      labels.map((l, i) => perc ? (asDec ? `${l}: ${decS(parts[i] / 20)} = ${pctS(parts[i] * 5)}, also ${pctS(parts[i] * 5)} : 5 % = ${parts[i]} Teile` : `${l}: ${pctS(parts[i] * 5)} : 5 % = ${parts[i]} Teile`) : (gcd(parts[i], d) > 1 ? `${l}: ${fracS(parts[i], d)} = ${parts[i]}/${d}, also ${parts[i]} Teile` : `${l}: ${parts[i]}/${d}, also ${parts[i]} Teile`))),
    L("Winkel berechnen", "Teile mal Winkel eines Teils ergibt den Winkel des Feldes.", labels.map((l, i) => `${l}: ${parts[i]} · ${unit}° = ${answer[i]}°`)),
    L("Probe", "Alle Winkel zusammen müssen den Vollwinkel ergeben.", [`${answer.join("° + ")}° = 360°`], [{ t: "pie", labels, values: answer, showValues: true, guides: d }]),
  ];
  return {
    context: ctx,
    intro: [P(`${forWhat} soll ein Glücksrad mit diesen Wahrscheinlichkeiten gebaut werden:`), P(...shown)],
    steps: [{ ...step("Stelle die Felder so ein, dass die Wahrscheinlichkeiten stimmen.",
      [{ t: "pie", labels, guides: d, draw: { gap: "pie", answer, snap: unit } }],
      perc ? `Für „${labels[0]}“ stehen ${asDec ? decS(parts[0] / 20) : pctS(parts[0] * 5)} im Rad. Wie viel Grad sind das von den 360°?` : `Die Hilfslinien teilen den Kreis in ${d} gleiche Teile. Wie viele Teile gehören zu jedem Feld?`,
      labels.map((l, i) => `${l}: ${perc ? `${parts[i] * 5} % von 360°` : `${fracS(parts[i], d)} von 360°`} = ${answer[i]}°`).join(" · "), worked),
      hintRetry: perc
        ? `Jeder der 20 Teile ist 5 % des Rades. Rechne die Prozentangabe in Grad um und stelle so viele Teile ein.`
        : `Der Kreis hat 360°, geteilt durch ${d} gleiche Teile. Rechne zuerst aus, wie viele Grad ein Teil hat, und stelle dann die Teile ein.` }],
  };
}

// ===========================================================================
// 1.1 Vierfeldertafeln
// ===========================================================================

// --- vierfeld-merkmale-erkennen ---------------------------------------------

const merkmale = block("vierfeld-merkmale-erkennen", (level, rng) => {
  const { x, n, inner } = ctxTable(rng, CTX, 40, 200, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const altCount = () => retry(() => { const k = randInt(rng, 2, n - 2); return v.flat().includes(k) ? null : k; });
  const [a, b] = inner[0], [c, d] = inner[1];
  let statements: string[];
  const options = [x.row.heads[0], x.row.heads[1], x.col.heads[0], x.col.heads[1]];
  if (level === 1) statements = shuffle(rng, [sInner(x, 0, 0, a), sInner(x, 0, 1, b), sInner(x, 1, 0, c), sInner(x, 1, 1, d)]);
  else if (level === 2) {
    statements = [`${cap(x.who.verb)} wurden ${fmt(v[0][2])} ${x.row.cnt[0]} und ${fmt(v[1][2])} ${x.row.cnt[1]}.`, `${fmt(a)} der ${x.row.gen[0]} und ${fmt(c)} der ${x.row.gen[1]} ${colMain(x.col, 0)}.`, `${fmt(altCount())} der ${x.who.pl} ${colMain(x.alt, 0)}.`];
    options.push(x.alt.heads[0]);
  } else {
    const m = altCount();
    statements = shuffle(rng, [x.who.total(fmt(n)), sRow(x, 0, v[0][2]), sCol(x, 0, v[2][0]), sInner(x, 0, 0, a), `${fmt(m)} der ${x.who.pl} ${colMain(x.alt, 0)}.`]);
    options.push(x.alt.heads[0], x.alt.heads[1], "Summe");
  }
  const opts = shuffle(rng, options);
  const rowSet = [x.row.heads[0], x.row.heads[1]], colSet = [x.col.heads[0], x.col.heads[1]];
  const S = (label: string, where: "row" | "col" | "sum"): SelectGap => {
    const g = sel(opts, opts.indexOf(label));
    const ms: { option: number; message: string }[] = [];
    opts.forEach((o, idx) => {
      if (o === label) return;
      let message: string;
      if (o === "Summe") message = "Die Summe steht ganz unten bzw. ganz rechts: Dort werden die anderen Zahlen addiert.";
      else if (x.alt.heads.includes(o)) message = "Dieses Merkmal gehört nicht in die Tafel – die Zahlen passen nicht dazu.";
      else if (where === "sum") message = "Prüfe: Ist diese Zahl die Summe der anderen in ihrer Zeile bzw. Spalte?";
      else if ((where === "row" ? rowSet : colSet).includes(o)) message = "Richtiges Merkmal, aber vertauscht – vergleiche mit einer Zahl aus dem Text.";
      else message = where === "row" ? "Das ist eine Ausprägung des anderen Merkmals – sie gehört in die Kopfzeile." : "Das ist eine Ausprägung des anderen Merkmals – sie gehört in die Kopfspalte.";
      ms.push({ option: idx, message });
    });
    g.mistakes = ms;
    return g;
  };
  const numCell = (val: number): Inline[] => [fmt(val)];
  const table: Content = {
    t: "table",
    head: [[""], [S(x.col.heads[0], "col")], [S(x.col.heads[1], "col")], [level === 3 ? S("Summe", "sum") : "Summe"]],
    rows: [
      [[S(x.row.heads[0], "row")], numCell(v[0][0]), numCell(v[0][1]), numCell(v[0][2])],
      [[S(x.row.heads[1], "row")], numCell(v[1][0]), numCell(v[1][1]), numCell(v[1][2])],
      [[level === 3 ? S("Summe", "sum") : "Summe"], numCell(v[2][0]), numCell(v[2][1]), numCell(v[2][2])],
    ],
    rowHeads: true,
  };
  const workedM = [
    L("Zwei Merkmale", `Im Text wird alles nach zwei Merkmalen sortiert. Jedes Merkmal hat zwei Ausprägungen. Sie stehen jeweils zusammen: eine Ausprägung pro Zeile bzw. pro Spalte.`, [`Zeilen: ${x.row.heads.join(" / ")}`, `Spalten: ${x.col.heads.join(" / ")}`]),
    L("Eine Zahl suchen", `Nimm eine Zahl aus dem Text und suche sie in der Tafel. „${sInner(x, 0, 0, a)}“ Die ${fmt(a)} steht in der ersten Zeile und der ersten Spalte der Tafel. Diese Zeile heißt also „${x.row.heads[0]}“, diese Spalte „${x.col.heads[0]}“.`, [`${fmt(a)} → ${x.row.heads[0]} / ${x.col.heads[0]}`]),
    L("Übrige Köpfe", `Die zweite Zeile gehört zur anderen Ausprägung desselben Merkmals: „${x.row.heads[1]}“. Genauso heißt die zweite Spalte „${x.col.heads[1]}“.${level === 1 ? ` Prüfe das mit einer weiteren Zahl: „${sInner(x, 1, 1, d)}“ Die ${fmt(d)} steht in der zweiten Zeile und der zweiten Spalte.` : level === 2 ? ` Prüfe das mit einer weiteren Zahl: ${fmt(c)} gehört zu „${x.row.heads[1]}“ und „${x.col.heads[0]}“. Sie steht in der zweiten Zeile und der ersten Spalte.` : ""}`,
      level === 1 ? [`${fmt(d)} → ${x.row.heads[1]} / ${x.col.heads[1]}`] : level === 2 ? [`${fmt(c)} → ${x.row.heads[1]} / ${x.col.heads[0]}`] : [`Zeile 2: ${x.row.heads[1]}`, `Spalte 2: ${x.col.heads[1]}`]),
    ...(level === 3
      ? [
        L("Summen", `Die Zeile ganz unten und die Spalte ganz rechts heißen „Summe“. Dort steht, wie viele es insgesamt sind. Zur Probe: Die Zahlen in der Zeile „${x.row.heads[0]}“ ergeben zusammen die Summe.`, [`${fmt(a)} + ${fmt(b)} = ${fmt(v[0][2])}`]),
        L("Fremdes Merkmal", `„${x.alt.heads[0]}“ gehört nicht in die Tafel. Keine Zahl der Tafel passt dazu, und es ist keine Ausprägung der beiden Merkmale.`),
      ]
      : level === 2
      ? [L("Summen erkennen", `Wenn der Text sagt, wie viele „${x.row.heads[0]}“ es gibt, ist das eine Summe: Sie steht am rechten Rand der Zeile. Das passt: ${fmt(a)} + ${fmt(b)} = ${fmt(v[0][2])}.`, [`${fmt(a)} + ${fmt(b)} = ${fmt(v[0][2])}`])]
      : []),
    L("Beschriftete Tafel", "So sieht die Tafel mit allen Köpfen aus.", undefined, [ffShow(rh, ch, v)]),
  ];
  return {
    context: x.key,
    intro: [P(x.intro), P(statements.join(" "))],
    steps: [{ ...step(level === 3 ? "Beschrifte die Tafel vollständig – auch die Summenzeile und die Summenspalte." : "Beschrifte die Kopfzeile und die Kopfspalte der Tafel.",
      [table],
      level === 3
        ? `Die Randsumme ${fmt(v[0][2])} steht rechts neben der ersten Zeile. Welche Ausprägung des Textes passt dazu?`
        : `Die ${fmt(a)} steht in der ersten Zeile und ersten Spalte. Welche Ausprägungen aus dem Text passen dazu?`,
      `Merkmale: ${x.row.heads.join(" / ")} und ${x.col.heads.join(" / ")}. Zum Beispiel steht ${fmt(a)} bei ${x.row.heads[0]} / ${x.col.heads[0]}.${level === 3 ? ` „${x.alt.heads[0]}“ gehört nicht in die Tafel.` : ""}`, workedM),
      hintRetry: level === 3
        ? `Die Randsumme ${fmt(v[0][2])} ist ${fmt(a)} + ${fmt(b)}. Suche im Text die Aussage mit dieser Summe und ordne sie der ersten Zeile zu.`
        : `Suche im Text den Satz mit ${fmt(a)}; seine beiden Merkmale sind die Überschrift von Zeile und Spalte.` }],
  };
});

// --- vierfeld-absolut-eintragen ---------------------------------------------

const eintragen = block("vierfeld-absolut-eintragen", (level, rng) => retry(() => eintragenTry(level, rng)));

function eintragenTry(level: Level, rng: Rng): Draft | null {
  const { x, n, inner } = ctxTable(rng, CTX, level === 1 ? 40 : 60, level === 1 ? 200 : 400, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const asked: [number, number, string][] = [];
  if (level === 1) {
    if (v[0][0] < 2 || v[0][1] < 2 || v[1][0] < 2 || v[1][1] < 2) return null;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) asked.push([i, j, sInner(x, i, j, v[i][j])]);
  } else if (level === 2) {
    const i0 = randInt(rng, 0, 1), j0 = randInt(rng, 0, 1);
    asked.push([i0, 2, sRow(x, i0, v[i0][2])], [2, j0, sCol(x, j0, v[2][j0])]);
    const cells = sample(rng, [[0, 0], [0, 1], [1, 0], [1, 1]].filter(([i, j]) => v[i][j] >= 2), 2);
    if (cells.length < 2) return null;
    for (const [i, j] of cells) asked.push([i, j, sInner(x, i, j, v[i][j])]);
  } else {
    const i = randInt(rng, 0, 1);
    const candJ = [0, 1].filter((c) => v[i][c] >= 2);
    const candJ2 = [0, 1].filter((c) => v[1 - i][c] >= 2);
    if (!candJ.length || !candJ2.length) return null;
    const j = pick(rng, candJ), j2 = pick(rng, candJ2), j3 = randInt(rng, 0, 1);
    asked.push([2, 2, x.who.total(fmt(n))]);
    asked.push([i, j, sDavon(x, i, j, v[i][j], v[i][2])], [i, 2, ""]);
    asked.push([1 - i, j2, sUnter(x, 1 - i, j2, v[1 - i][j2])]);
    asked.push([2, j3, sCol(x, j3, v[2][j3])]);
  }
  const texts = shuffle(rng, asked.filter((q) => q[2]).map((q) => q[2]));
  const isAsked = (i: number, j: number) => asked.some((q) => q[0] === i && q[1] === j);
  const mentioned = asked.map(([i, j]) => v[i][j]);
  const cell = (i: number, j: number): Inline[] => {
    if (!isAsked(i, j)) return [{ gap: "number", answer: 0, blank: true, width: 5, blankMessage: "Diese Zahl steht nicht im Text – das Feld bleibt leer." }];
    const val = v[i][j];
    const ms = mentioned.filter((m) => m !== val).map((m) => mistake(m, "Diese Zahl steht im Text, gehört aber in ein anderes Feld."));
    if (level === 3 && i < 2 && j < 2 && isAsked(i, 2) && v[i][2] !== val) ms.unshift(mistake(v[i][2], `${fmt(v[i][2])} ist die Größe der ganzen Gruppe – ins innere Feld gehört nur der Teil davon.`));
    return [ngap(val, { mistakes: ms })];
  };
  const list = asked.map(([i, j]) => `${cellName(rh, ch, i, j)}: ${fmt(v[i][j])}`).join(" · ");
  const sentences = asked.filter((q) => q[2]);
  const oneSentence = asked.find(([i, j, text]) => text && i < 2 && j < 2)!;
  const workedE: WorkedLine[] = [
    ...sentences.map(([i, j, text], idx) => (level === 3 && idx === 1
      ? L(`Satz ${idx + 1}`, `„${text}“ Hier stehen zwei Zahlen: ${fmt(v[i][2])} ist die ganze Gruppe (die Summe), ${fmt(v[i][j])} ist nur der Teil davon (das innere Feld).`, [`${fmt(v[i][2])} → ${cellName(rh, ch, i, 2)}`, `${fmt(v[i][j])} → ${cellName(rh, ch, i, j)}`])
      : L(`Satz ${idx + 1}`, `„${text}“ ${i === 2 && j === 2 ? "Das ist die Gesamtzahl." : i === 2 || j === 2 ? "Das ist eine Summe: Sie gehört an den Rand." : "Das ist nur ein Teil: Er gehört in ein inneres Feld."} Die Zahl ${fmt(v[i][j])} kommt ins Feld „${cellName(rh, ch, i, j)}“.`, [`${fmt(v[i][j])} → ${cellName(rh, ch, i, j)}`]))),
    L("Leere Felder", "Alle Felder, deren Zahl nicht im Text vorkommt, bleiben leer. Du rechnest hier noch nichts aus.", ALL_CELLS.concat(MARGINS, [[2, 2]]).filter(([i, j]) => !isAsked(i, j)).map(([i, j]) => `${cellName(rh, ch, i, j)}: leer`)),
    L("Eingetragene Tafel", "So sieht die Tafel aus, wenn nur die Zahlen aus dem Text eingetragen sind.", undefined, [ffC(rh, ch, (r, c) => (isAsked(r, c) ? [fmt(v[r][c])] : [""]))]),
  ];
  return {
    context: x.key,
    intro: [P(x.intro), P(texts.join(" "))],
    steps: [{ ...step("Trage die Zahlen aus dem Text in die passenden Felder ein. Felder, deren Zahl nicht im Text steht, bleiben leer.", [ffC(rh, ch, cell)],
      level === 3
        ? `In einem Satz stehen ${fmt(v[oneSentence[0]][2])} und ${fmt(v[oneSentence[0]][oneSentence[1]])}: Welche Zahl ist die ganze Gruppe?`
        : `Nimm den Satz „${oneSentence[2]}“. Welche Zeile und welche Spalte der Tafel beschreibt er?`,
      list, workedE),
      hintRetry: level === 3
        ? `Im Satz „${oneSentence[2]}“ ist die größere Zahl die ganze Gruppe, die kleinere ein Teil.`
        : `Im Satz „${oneSentence[2]}“ gehört die Zahl ${fmt(v[oneSentence[0]][oneSentence[1]])} zu beiden Merkmalen. Suche dann die beiden Überschriften.` }],
  };
}

// --- vierfeld-absolut-ergaenzen -------------------------------------------

const ALL_CELLS: [number, number][] = [[0, 0], [0, 1], [1, 0], [1, 1]];
const MARGINS: [number, number][] = [[0, 2], [1, 2], [2, 0], [2, 1]];

/** gegebene Felder wählen (lösbar), Lücken + Lösungsweg */
function pickGiven(rng: Rng, level: Level, R = 2, C = 2): boolean[][] {
  const inner: [number, number][] = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) inner.push([i, j]);
  const margins: [number, number][] = [...range(0, R - 1).map((i) => [i, C] as [number, number]), ...range(0, C - 1).map((j) => [R, j] as [number, number])];
  return retry(() => {
    const known = Array.from({ length: R + 1 }, () => Array(C + 1).fill(false));
    let chosen: [number, number][];
    if (level === 1) chosen = inner;
    else if (level === 2) chosen = [...sample(rng, inner, 2), ...sample(rng, margins, 2)];
    else chosen = [...sample(rng, inner, 1), ...sample(rng, margins, 2), [R, C]];
    for (const [i, j] of chosen) known[i][j] = true;
    const s = solve(R, C, known);
    if (!s.ok) return null;
    if (level === 3) {
      const noCorner = known.map((row) => [...row]); noCorner[R][C] = false;
      if (solve(R, C, noCorner).ok) return null; // Gesamtzahl muss gebraucht werden
    }
    return known;
  });
}

/** Name der Zeile oder Spalte, zu der ein Löser-Schritt gehört */
function lineNameOf(rh: string[], ch: string[], d: Derivation): string {
  return d.from[0][0] === d.from[1][0]
    ? (d.line[0] === rh.length ? "Summenzeile" : `Zeile „${rh[d.line[0]]}“`)
    : (d.line[1] === ch.length ? "Summenspalte" : `Spalte „${ch[d.line[1]]}“`);
}

/** Lösungsweg „Tafel ergänzen“: Summen bilden bzw. fehlende Teile als Rest bestimmen, am Ende die fertige Tafel */
function tableWorked(v: number[][], known: boolean[][], show: (x: number) => string, rh: string[], ch: string[]): WorkedLine[] {
  const R = rh.length, C = ch.length;
  const { steps } = solve(R, C, known);
  const lineName = (d: Derivation) => lineNameOf(rh, ch, d);
  const lines: WorkedLine[] = [];
  let k = 0;
  while (k < steps.length) {
    const d = steps[k];
    if (d.how === "sum") {
      let e = k;
      while (e < steps.length && steps[e].how === "sum") e++;
      const grp = steps.slice(k, e);
      k = e;
      lines.push(L(grp.length > 1 ? "Summen bilden" : "Summe bilden",
        grp.length > 1 ? "Sind in einer Zeile oder Spalte alle Teile bekannt, addierst du sie. Das ergibt die Summe am Rand. So geht es mit jeder fertigen Zeile und Spalte." : `Sind in der ${lineName(grp[0])} alle Teile bekannt, addierst du sie. Das ergibt die Summe am Rand.`,
        grp.map((g) => `${cellName(rh, ch, g.i, g.j)}: ${derivText(g, v, show)}`)));
    } else {
      k++;
      lines.push(L(cellName(rh, ch, d.i, d.j),
        `In der ${lineName(d)} fehlt nur noch ein Wert. Ihre Summe ist schon bekannt (${show(v[d.line[0]][d.line[1]])}): Sie ist das Ganze, die bekannten Werte sind Teile davon. Der fehlende Wert ist der Rest, also Summe minus bekannte Werte.`,
        [derivText(d, v, show)]));
    }
  }
  lines.push(L("Fertige Tafel", "Kontrolle: In jeder Zeile und jeder Spalte ergeben die Teile zusammen die Summe.", undefined, [ffShow(rh, ch, v, show)]));
  return lines;
}

function fillTask(v: number[][], known: boolean[][], show: (x: number) => string, gap: (x: number, ms: Mistake[]) => NumberGap, rh: string[], ch: string[]) {
  const R = rh.length, C = ch.length;
  const { steps } = solve(R, C, known);
  const byCell = new Map(steps.map((d) => [`${d.i},${d.j}`, d]));
  const cell = (i: number, j: number): Inline[] => {
    if (known[i][j]) return [show(v[i][j])];
    const d = byCell.get(`${i},${j}`)!;
    const wrong = addedInstead(d, v);
    return [gap(v[i][j], wrong !== null ? [mistake(wrong, "Das Summenfeld enthält das bekannte Feld schon – hier musst du subtrahieren.")] : [])];
  };
  const explanation = steps.map((d) => `${cellName(rh, ch, d.i, d.j)}: ${derivText(d, v, show)}`).join("; ");
  return { content: ffC(rh, ch, cell), explanation, worked: tableWorked(v, known, show, rh, ch) };
}

/** Erster Rechenschritt einer Tafel-Lücke als zweiter Tipp. Ohne Ergebnis, denn das wäre die Lösung. */
function retryFill(first: Derivation, v: number[][], show: (x: number) => string, rh: string[], ch: string[]): string {
  const vals = first.from.map(([i, j]) => show(v[i][j]));
  if (first.how === "sum") return `In der ${lineNameOf(rh, ch, first)} stehen ${vals.join(" und ")}. Addiere sie zuerst.`;
  const sum = show(v[first.line[0]][first.line[1]]);
  const parts = first.from.filter(([i, j]) => !(i === first.line[0] && j === first.line[1])).map(([i, j]) => show(v[i][j]));
  return parts.length > 1
    ? `In der ${lineNameOf(rh, ch, first)} ist ${sum} das Ganze; ${parts.join(" und ")} sind Teile. Ziehe beide ab.`
    : `In der ${lineNameOf(rh, ch, first)} ist ${sum} das Ganze und ${parts[0]} ein Teil. Ziehe den bekannten Teil ab.`;
}

const ergaenzen = block("vierfeld-absolut-ergaenzen", (level, rng) => {
  const { x, inner } = ctxTable(rng, CTX, level === 1 ? 40 : level === 2 ? 60 : 100, level === 1 ? 200 : level === 2 ? 400 : 600);
  const { rh, ch } = heads(x);
  const v = full(inner);
  const known = pickGiven(rng, level);
  const first = solve(2, 2, known).steps[0];
  const warumLine = /\d/.test(rh[0]) ? `Spalte „${ch[0]}“` : `Zeile „${rh[0]}“`;
  const { content, explanation, worked } = fillTask(v, known, fmt, (val, ms) => ngap(val, { mistakes: ms }), rh, ch);
  // Niveau 1: alle inneren Felder gegeben, nur Summen fehlen – die Warum-Frage fragt daher nach dem Addieren
  if (level === 1) {
    const ok = "Weil die Randsumme das Ganze ist und die inneren Felder seine Teile.";
    const allg = "Weil man beim Ergänzen einer Tafel grundsätzlich addiert.";
    const gross = "Weil die Randsumme immer die größte Zahl der Zeile ist.";
    const opts = shuffle(rng, [ok, allg, gross]);
    const addWorked = [
      L("Teile und Ganzes", `Die Zeile „${rh[0]}“ besteht aus den beiden inneren Feldern. Sie sind die Teile, die Summe am Rand ist das Ganze.`, [`${fmt(v[0][0])} + ${fmt(v[0][1])} = ${fmt(v[0][2])}`]),
      L("Antwort", "Darum wird addiert: Randsumme = Teil + Teil. Fehlt dagegen ein inneres Feld (ein Teil), rechnest du Randsumme minus bekannter Teil."),
    ];
    return {
      context: x.key,
      intro: [P(x.intro)],
      steps: [{ ...step("Ergänze die fehlenden Einträge der Vierfeldertafel.", [content],
        `In der Zeile „${rh[0]}“ kennst du ${fmt(v[0][0])} und ${fmt(v[0][1])}. Was musst du mit den beiden Zahlen tun, damit die Zeile vollständig ist?`, explanation, worked),
        hintRetry: retryFill(first, v, fmt, rh, ch) },
        step("Warum addierst du die inneren Felder, um eine Randsumme zu erhalten?",
          [{ t: "choice", options: opts, answer: [opts.indexOf(ok)], mistakes: [{ option: opts.indexOf(allg), message: "Nicht grundsätzlich: Fehlt ein Teil, wird subtrahiert; nur wenn die Summe fehlt, wird addiert." }, { option: opts.indexOf(gross), message: "Das stimmt zwar, ist aber nicht der Grund: Die Randsumme ist das Ganze, die inneren Felder sind seine Teile." }] }],
          `Vergleiche in der Zeile „${rh[0]}“ die 2 inneren Felder mit der Randsumme. Was stellst du fest, wenn du ${fmt(v[0][0])} + ${fmt(v[0][1])} rechnest?`,
          "Die inneren Felder sind die Teile, die Randsumme ist das Ganze: Randsumme = Teil + Teil.", addWorked)],
    };
  }
  const warumWorked = [
    L("Teile und Ganzes", `Die Zeile „${rh[0]}“ hat die Summe ${fmt(v[0][2])}. Das ist das Ganze. Die beiden inneren Felder sind Teile davon.`, [`${fmt(v[0][0])} + ${fmt(v[0][1])} = ${fmt(v[0][2])}`]),
    L("Ein Teil fehlt", "Kennst du das Ganze und einen Teil, ist der andere Teil der Rest. Den Rest findest du mit Minus.", [`${fmt(v[0][2])} − ${fmt(v[0][1])} = ${fmt(v[0][0])}`]),
    L("Antwort", "Darum wird subtrahiert: fehlender Teil = Zeilensumme − bekannter Teil. Fehlt dagegen die Summe, addierst du die Teile. Es kommt also darauf an, ob das Ganze oder ein Teil fehlt."),
  ];
  const warumOpts = shuffle(rng, ["Weil das innere Feld ein Teil der Zeile ist und die Zeilensumme das Ganze.", "Weil man beim Ergänzen einer Tafel grundsätzlich subtrahiert.", "Weil innere Felder immer kleiner als die Randsummen sind."]);
  const firstPart = first.from.find(([i, j]) => !(i === first.line[0] && j === first.line[1]));
  const firstHint = first.how === "diff" && firstPart
    ? `In der ${lineNameOf(rh, ch, first)} ist die Summe ${fmt(v[first.line[0]][first.line[1]])} das Ganze, ${fmt(v[firstPart[0]][firstPart[1]])} ein Teil. Wie kommst du an den anderen Teil?`
    : first.from[0][0] === rh.length
      ? `In der Summenzeile sind die Spaltensummen ${first.from.map(([i, j]) => fmt(v[i][j])).join(" und ")} bekannt. Wie entsteht daraus die Gesamtzahl?`
      : `In der ${lineNameOf(rh, ch, first)} sind die inneren Felder ${first.from.map(([i, j]) => fmt(v[i][j])).join(" und ")} bekannt. Wie entsteht daraus die Randsumme?`;
  return {
    context: x.key,
    intro: [P(x.intro)],
    steps: [{ ...step("Ergänze die fehlenden Einträge der Vierfeldertafel.", [content],
      firstHint,
      explanation, worked),
      hintRetry: retryFill(first, v, fmt, rh, ch) },
      step("Warum wird bei einem fehlenden inneren Feld subtrahiert?",
        [{ t: "choice", options: warumOpts, answer: [warumOpts.indexOf("Weil das innere Feld ein Teil der Zeile ist und die Zeilensumme das Ganze.")], mistakes: [{ option: warumOpts.indexOf("Weil man beim Ergänzen einer Tafel grundsätzlich subtrahiert."), message: "Nicht grundsätzlich: Fehlt die Summe, wird addiert; fehlt ein Teil, wird subtrahiert." }, { option: warumOpts.indexOf("Weil innere Felder immer kleiner als die Randsummen sind."), message: "Das ist meistens richtig, aber nicht der Grund: Die Zeilensumme ist das Ganze, das innere Feld ein Teil davon." }] }],
        `Zerlege die ${warumLine} in ihre 2 inneren Felder und die Randsumme. Welche Rolle hat die Randsumme?`,
        "Fehlt ein innerer Wert, sind das Ganze (die Zeilensumme) und ein Teil bekannt: fehlender Teil = Zeilensumme − bekannter Teil.", warumWorked)],
  };
});

// --- vierfeld-relativ-umrechnen -------------------------------------------

const umrechnen = block("vierfeld-relativ-umrechnen", (level, rng) => {
  const x = bigCtx(rng, level === 1 ? 200 : level === 2 ? 250 : 1600);
  const { rh, ch } = heads(x);
  if (level === 1) {
    const n = pick(rng, [50, 100, 200]);
    const v = full(ctxTable(rng, [x], n, n).inner);
    const right = ffC(rh, ch, (i, j) => (i === 2 && j === 2 ? ["100 %"] : [pctGap(pctOf(v[i][j], n), undefined, n !== 100 ? [mistake(v[i][j], `Das ist die Anzahl. Teile sie durch ${n}.`)] : [])]));
    const pctT = v.map((row) => row.map((val) => pctOf(val, n)));
    const w1 = [
      L("Das Ganze", `Eine relative Häufigkeit sagt, welcher Anteil der Gesamtzahl eine Anzahl ist. Die Gesamtzahl steht unten rechts: ${n}. Sie ist 100 %.`, [`Ganzes: ${n} = 100 %`]),
      L("Eine Anzahl umrechnen", n === 100 ? "Bei 100 Personen ist die Anzahl schon die Prozentzahl: Von 100 sind das so viele Prozent." : n === 50 ? "Bei 50 ist ein Fünfzigstel 2 %. Du kannst also die Anzahl verdoppeln – oder durch 50 teilen." : "Bei 200 ist ein Zweihundertstel 0,5 %. Du kannst also die Anzahl halbieren – oder durch 200 teilen.", [`${fmt(v[0][0])} : ${n} = ${pctS(pctT[0][0])}`]),
      L("Alle Felder", "Rechne jedes Feld genauso, auch die Summen am Rand.", [`${fmt(v[0][1])} : ${n} = ${pctS(pctT[0][1])}`, `${fmt(v[1][0])} : ${n} = ${pctS(pctT[1][0])}`, `${fmt(v[1][1])} : ${n} = ${pctS(pctT[1][1])}`, `${fmt(v[0][2])} : ${n} = ${pctS(pctT[0][2])}`, `${fmt(v[1][2])} : ${n} = ${pctS(pctT[1][2])}`, `${fmt(v[2][0])} : ${n} = ${pctS(pctT[2][0])}`, `${fmt(v[2][1])} : ${n} = ${pctS(pctT[2][1])}`]),
      L("Kontrolle", "Die vier inneren Felder ergeben zusammen 100 %.", [`${pctS(pctT[0][0])} + ${pctS(pctT[0][1])} + ${pctS(pctT[1][0])} + ${pctS(pctT[1][1])} = 100 %`], [ffShow(rh, ch, pctT, pctS)]),
    ];
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v)],
      steps: [{ ...step("Trage die relativen Häufigkeiten in Prozent ein.", [right],
        `Nimm das Feld mit ${fmt(v[0][0])} von ${fmt(n)}. Wie viel Prozent sind das?`,
        `Jede Anzahl durch ${n}: z. B. ${fmt(v[0][0])} : ${n} = ${pctS(pctOf(v[0][0], n))}`, w1),
        hintRetry: `Bei ${fmt(n)} Fällen ist die Gesamtzahl 100 %. Rechne zuerst ${fmt(v[0][0])} : ${fmt(n)}.` }],
    };
  }
  if (level === 2) {
    const [n, stepN] = pick(rng, ([[400, 2], [250, 1], [500, 1], [800, 4]] as [number, number][]).filter(([nn]) => nn <= (x.maxN ?? Infinity)));
    const v = full(ctxTable(rng, [x], n, n, { step: stepN }).inner);
    if (rng() < 0.5) {
      const right = ffC(rh, ch, (i, j) => (i === 2 && j === 2 ? ["1"] : [ngap(v[i][j] / n, { decimal: true })]), { total: n });
      const decT = v.map((row) => row.map((val) => r9(val / n)));
      const w2 = [
        L("Das Ganze", `Die Gesamtzahl steht unten rechts: ${fmt(n)}. Sie entspricht dem Anteil 1.`, [`Ganzes: ${fmt(n)} = 1`]),
        L("Anzahl durch Gesamtzahl", "Die relative Häufigkeit ist der Anteil einer Anzahl an der Gesamtzahl: Anzahl geteilt durch Gesamtzahl. Das Ergebnis schreibst du als Dezimalzahl.", [`${fmt(v[0][0])} : ${fmt(n)} = ${decS(decT[0][0])}`, `${fmt(v[0][1])} : ${fmt(n)} = ${decS(decT[0][1])}`]),
        L("Übrige Felder", "Genauso rechnest du die anderen inneren Felder und die Summen am Rand.", [`${fmt(v[1][0])} : ${fmt(n)} = ${decS(decT[1][0])}`, `${fmt(v[1][1])} : ${fmt(n)} = ${decS(decT[1][1])}`, `${fmt(v[0][2])} : ${fmt(n)} = ${decS(decT[0][2])}`, `${fmt(v[1][2])} : ${fmt(n)} = ${decS(decT[1][2])}`, `${fmt(v[2][0])} : ${fmt(n)} = ${decS(decT[2][0])}`, `${fmt(v[2][1])} : ${fmt(n)} = ${decS(decT[2][1])}`]),
        L("Kontrolle", "Die vier inneren Felder ergeben zusammen 1.", [`${decS(decT[0][0])} + ${decS(decT[0][1])} + ${decS(decT[1][0])} + ${decS(decT[1][1])} = 1`], [ffShow(rh, ch, decT, decS)]),
      ];
      return {
        context: x.key,
        intro: [P(x.intro), ffShow(rh, ch, v)],
        steps: [{ ...step("Trage die relativen Häufigkeiten als Dezimalzahl ein.", [right], `Das Feld zeigt ${fmt(v[0][0])} von ${fmt(n)}. Durch welche Zahl teilst du, damit der Anteil zwischen 0 und 1 liegt?`,
          `z. B. ${fmt(v[0][0])} : ${fmt(n)} = ${decS(v[0][0] / n)}; ${fmt(v[1][2])} : ${fmt(n)} = ${decS(v[1][2] / n)}`, w2),
          hintRetry: `Die Gesamtzahl ist ${fmt(n)}. Rechne zuerst ${fmt(v[0][0])} : ${fmt(n)}; das Ergebnis liegt zwischen 0 und 1.` }],
      };
    }
    const right = ffC(rh, ch, (i, j) => (i === 2 && j === 2 ? [fmt(n)] : [ngap(v[i][j], { mistakes: [mistake(pctOf(v[i][j], n), `Das ist der Prozentwert. Rechne ihn in eine Anzahl von ${fmt(n)} um.`)] })]));
    const one = r9(n / 100);
    const w3 = [
      L("Das Ganze", `Die Gesamtzahl ist ${fmt(n)}. Sie ist 100 %. Die Anzahlen sind Teile davon.`, [`100 % = ${fmt(n)}`]),
      L("Ein Prozent", `Teile durch 100, dann weißt du, wie viel 1 % ist.`, [`1 % von ${fmt(n)} = ${fmt(n)} : 100 = ${fmt(one)}`]),
      L("Anzahlen berechnen", "Multipliziere den Prozentsatz jedes Feldes mit diesem Wert.", [`${pctS(pctOf(v[0][0], n))} von ${fmt(n)} = ${fmt(pctOf(v[0][0], n))} · ${fmt(one)} = ${fmt(v[0][0])}`, `${pctS(pctOf(v[0][1], n))} von ${fmt(n)} = ${fmt(pctOf(v[0][1], n))} · ${fmt(one)} = ${fmt(v[0][1])}`, `${pctS(pctOf(v[1][0], n))} von ${fmt(n)} = ${fmt(pctOf(v[1][0], n))} · ${fmt(one)} = ${fmt(v[1][0])}`, `${pctS(pctOf(v[1][1], n))} von ${fmt(n)} = ${fmt(pctOf(v[1][1], n))} · ${fmt(one)} = ${fmt(v[1][1])}`]),
      L("Kontrolle und Tafel", `Die Randsummen entstehen durch Addieren. Probe: Die vier inneren Anzahlen ergeben ${fmt(n)}.`, [`${fmt(v[0][0])} + ${fmt(v[0][1])} + ${fmt(v[1][0])} + ${fmt(v[1][1])} = ${fmt(n)}`], [ffShow(rh, ch, v)]),
    ];
    return {
      context: x.key,
      intro: [P(`${x.intro} Die Tafel zeigt die Anteile in Prozent. ${x.who.total(fmt(n))}`), ffShow(rh, ch, v.map((row) => row.map((val) => pctOf(val, n))), pctS)],
      steps: [{ ...step("Bestimme die Anzahlen.", [right], `Wie viel sind 1 % von ${fmt(n)}?`, `z. B. ${pctS(pctOf(v[0][0], n))} von ${fmt(n)} = ${fmt(v[0][0])}`, w3),
        hintRetry: `1 % von ${fmt(n)} ist ${fmt(n)} : 100. Multipliziere diesen Wert mit dem Prozentsatz des Feldes.` }],
    };
  }
  const { n, v } = retry(() => {
    const n = randInt(rng, 700, 1600);
    if (n % 10 === 0) return null;
    const v = full(ctxTable(rng, [x], n, n).inner);
    return v.flat().every((val) => roundSafe(pctOf(val, n), 1)) ? { n, v } : null;
  });
  const rounded = v.map((row) => row.map((val) => roundTo(pctOf(val, n), 1)));
  const innerSum = r9(rounded[0][0] + rounded[0][1] + rounded[1][0] + rounded[1][1]);
  const right = ffC(rh, ch, (i, j) => {
    if (i === 2 && j === 2) return ["100 %"];
    const g = pctGap(pctOf(v[i][j], n), 1);
    g.mistakes = [mistake(roundTo(v[i][j] / n, 3), "Das ist die Dezimalzahl. Gib den Anteil in Prozent an."), mistake(v[i][j], `Das ist die Anzahl. Teile sie durch ${fmt(n)}.`)];
    return [g];
  });
  const kind = Math.abs(innerSum - 100) < 1e-9 ? 0 : 1;
  const w4 = [
    L("Das Ganze", `Die Gesamtzahl steht unten rechts: ${fmt(n)}. Sie ist 100 %.`, [`Ganzes: ${fmt(n)} = 100 %`]),
    L("Teilen und runden", `Teile jede Anzahl durch ${fmt(n)}. Der Taschenrechner liefert eine lange Dezimalzahl. Rechne mal 100 und runde auf Zehntel-Prozent (eine Stelle nach dem Komma).`,
      ([[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [1, 2], [2, 0], [2, 1]] as [number, number][]).map(([i, j]) => `${fmt(v[i][j])} : ${fmt(n)} ≈ ${pctS(rounded[i][j])}`)),
    L("Tafel eintragen", "Die Summe unten rechts bleibt genau 100 %.", undefined, [ffShow(rh, ch, rounded, pctS)]),
  ];
  const w5 = [
    L("Vier Werte addieren", "Addiere die vier gerundeten Prozentwerte in der Mitte der Tafel.", [`${[rounded[0][0], rounded[0][1], rounded[1][0], rounded[1][1]].map((r) => r.toFixed(1).replace(".", ",")).join(" + ")} = ${pctS(innerSum)}`]),
    L("Deuten", kind ? "Die Summe ist nicht genau 100 %. Das ist kein Rechenfehler: Jeder Wert wurde einzeln gerundet, und die kleinen Rundungsfehler gleichen sich nicht immer aus." : "Die Summe ist genau 100 %. Die Rundungsfehler haben sich hier ausgeglichen."),
  ];
  return {
    context: x.key,
    intro: [P(x.intro), ffShow(rh, ch, v)],
    steps: [
      { ...step("Trage die relativen Häufigkeiten in Prozent ein.", [right], `Nimm das Feld mit ${fmt(v[0][0])} von ${fmt(n)}. Wie viel Prozent sind das auf Zehntel gerundet?`,
        `z. B. ${fmt(v[0][0])} : ${fmt(n)} ≈ ${pctS(rounded[0][0])}; ${fmt(v[0][2])} : ${fmt(n)} ≈ ${pctS(rounded[0][2])}`, w4),
        hintRetry: `Die Gesamtzahl ist ${fmt(n)} und damit 100 %. Rechne zuerst ${fmt(v[0][0])} : ${fmt(n)}.` },
      { ...step("Kontrolliere: Addiere die vier gerundeten inneren Prozentwerte.", [
        P("Summe: ", ngap(innerSum, { decimal: true, unit: "%" })),
        P("Das ist ", sel(["genau 100 %", "wegen der Rundung nicht genau 100 %", "wegen eines Rechenfehlers nicht 100 %"], kind), "."),
      ], `Bei ${fmt(n)} Fällen und 4 einzeln gerundeten Prozentwerten: Woran liegt es, wenn die Summe nicht genau 100 % ergibt?`,
      `${[rounded[0][0], rounded[0][1], rounded[1][0], rounded[1][1]].map((r) => r.toFixed(1).replace(".", ",")).join(" + ")} = ${pctS(innerSum)}${kind ? " – die Abweichung von 100 % kommt vom Runden." : "."}`, w5),
        hintRetry: `Addiere zuerst zwei Werte: ${fmt(rounded[0][0])} + ${fmt(rounded[0][1])} = ${fmt(r9(rounded[0][0] + rounded[0][1]))}. Addiere dann die anderen beiden dazu.` },
    ],
  };
});

// --- vierfeld-relativ-ergaenzen -------------------------------------------

const relErgaenzen = block("vierfeld-relativ-ergaenzen", (level, rng) => {
  const x = bigCtx(rng);
  const { rh, ch } = heads(x);
  const ganzOpts = shuffle(rng, ["Weil sie zusammen die ganze Gruppe beschreiben – jeder Fall gehört in genau eines der vier Felder.", "Weil jede Zeile einer Vierfeldertafel für sich 100 % ergibt.", "Weil Prozentwerte immer kleiner als 100 % sind."]);
  const ganzStep = (v: number[][], show: (z: number) => string) => step("Warum ergeben die vier inneren Prozentwerte zusammen immer 100 %?",
    [{ t: "choice", options: ganzOpts, answer: [ganzOpts.indexOf("Weil sie zusammen die ganze Gruppe beschreiben – jeder Fall gehört in genau eines der vier Felder.")], mistakes: [{ option: ganzOpts.indexOf("Weil jede Zeile einer Vierfeldertafel für sich 100 % ergibt."), message: "Eine Zeile ergibt nur den Anteil dieser Gruppe, nicht 100 %." }, { option: ganzOpts.indexOf("Weil Prozentwerte immer kleiner als 100 % sind."), message: "Kleine Werte sind kein Grund: Die vier Felder zusammen sind die ganze Gruppe." }] }],
    `Die 4 inneren Felder teilen die ${x.who.pl} auf. Überlappt ein Fall zwei Felder oder fehlt einer?`,
    "Die vier inneren Felder teilen die ganze Gruppe ohne Lücke und ohne Überschneidung auf – deshalb ergibt ihre Summe 100 %.", [
      L("Die ganze Gruppe", `Alle ${x.who.pl} zusammen sind das Ganze: ${level === 2 ? "1" : "100 %"}.`, [`Ganzes: ${level === 2 ? "1" : "100 %"}`]),
      L("Vier Felder", `Jeder Fall gehört zu genau einem der vier inneren Felder: „${rh[0]} / ${ch[0]}“, „${rh[0]} / ${ch[1]}“, „${rh[1]} / ${ch[0]}“ oder „${rh[1]} / ${ch[1]}“. Keine fehlt, keine zählt doppelt.`),
      L("Addieren", "Die Anteile der vier Felder ergeben zusammen den Anteil der ganzen Gruppe.", [`${show(v[0][0])} + ${show(v[0][1])} + ${show(v[1][0])} + ${show(v[1][1])} = ${show(v[2][2])}`]),
      L("Antwort", "Darum ergeben die vier inneren Prozentwerte immer 100 %. Jede einzelne Zeile ergibt aber nur den Anteil dieser Gruppe."),
    ]);
  if (level === 2) {
    const v = full(unitsTable(rng, x, 100, 5, 50).map((row) => row.map((u) => r9(u / 100))));
    const known = pickGiven(rng, 2);
    known[2][2] = true;
    const first = solve(2, 2, known).steps[0];
    const { content, explanation, worked } = fillTask(v, known, decS, (val, ms) => ngap(val, { decimal: true, mistakes: [...ms, mistake(r9(val * 100), "Das ist der Prozentwert. Hier sind Dezimalzahlen gefragt.")] }), rh, ch);
    return {
      context: x.key,
      intro: [P(`${x.intro} Die Tafel zeigt relative Häufigkeiten.`)],
      steps: [{ ...step("Ergänze die fehlenden relativen Häufigkeiten als Dezimalzahl.", [content],
        `In der ${lineNameOf(rh, ch, first)} kennst du ${decS(v[first.from[0][0]][first.from[0][1]])} und ${decS(v[first.from[1][0]][first.from[1][1]])}. Welcher Wert fehlt dort noch?`,
        explanation, worked), hintRetry: retryFill(first, v, decS, rh, ch) }, ganzStep(v, decS)],
    };
  }
  const v = full(level === 3 ? unitsTable(rng, x, 200, 10, 100).map((row) => row.map((u) => u / 2)) : unitsTable(rng, x, 100, 5, 50));
  let known: boolean[][];
  if (level === 1) {
    known = [[true, true, false], [true, true, false], [false, false, true]];
    const [i, j] = pick(rng, ALL_CELLS);
    known[i][j] = false;
  } else known = pickGiven(rng, 3);
  const first = solve(2, 2, known).steps[0];
  const { content, explanation, worked } = fillTask(v, known, pctS, (val, ms) => pctGap(val, undefined, ms), rh, ch);
  return {
    context: x.key,
    intro: [P(`${x.intro} Die Tafel zeigt die Anteile in Prozent.`)],
    steps: [{ ...step("Ergänze die fehlenden Prozentwerte.", [content],
      `In der ${lineNameOf(rh, ch, first)} kennst du ${pctS(v[first.from[0][0]][first.from[0][1]])} und ${pctS(v[first.from[1][0]][first.from[1][1]])}. Welcher Wert fehlt dort noch?`,
      explanation, worked), hintRetry: retryFill(first, v, pctS, rh, ch) }, ganzStep(v, pctS)],
  };
});

// --- vierfeld-anteile-bezug -----------------------------------------------

const bezug = block("vierfeld-anteile-bezug", (level, rng) => {
  const n1 = pick(rng, [50, 100, 200, 250, 500]);
  const { x, n, inner } = level === 1 ? (() => { const c0 = bigCtx(rng, n1); const c = c0.key === "schrauben" && n1 < 200 ? freeCtx(rng) : c0; return { x: c, n: n1, inner: ctxTable(rng, [c], n1, n1, { distinct: true }).inner }; })() : ctxTable(rng, CTX, 60, 400, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
  const a = v[i][j], ri = v[i][2], sj = v[2][j];
  const qAll = `Welcher Anteil aller ${x.who.pl} ist ${x.row.sg[i]} und ${andCol(x.col, j, false)}?`;
  const qRow = `Welcher Anteil der ${x.row.gen[i]} ${colMain(x.col, j, false)}?`;
  const qCol = `Wie groß ist unter den ${x.who.dat}, die ${colSub(x.col, j)}, der Anteil derer, die ${x.row.pl[i]} sind?`;
  const intro = [P(x.intro), ffShow(rh, ch, v)];
  const pv = (z: number) => pctS(roundTo(z, 1));
  if (level === 1) {
    const w1 = [
      L("Teil und Ganzes", `Gefragt ist der Anteil aller ${x.who.pl}. Das Ganze sind deshalb alle: die Gesamtzahl ${fmt(n)} unten rechts. Der Teil ist das Feld „${rh[i]} / ${ch[j]}“.`, [`Teil: ${fmt(a)}`, `Ganzes: ${fmt(n)}`], [ffC(rh, ch, (r, c) => (r === i && c === j ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
      L("Als Bruch", "Teile den Teil durch das Ganze und kürze den Bruch.", [`${fracChain(a, n)}`]),
      L("In Prozent", "Rechne den Bruch in Prozent um: Zähler durch Nenner.", [`${fmt(a)} : ${fmt(n)} ${apx(pctOf(a, n))}`]),
      L("Nicht verwechseln", `Die Summe der Zeile (${fmt(ri)}) oder der Spalte (${fmt(sj)}) wäre nur dann das Ganze, wenn die Frage mit „der …“ eine Gruppe nennt. Hier steht aber „aller“.`),
    ];
    return {
      context: x.key, intro,
      steps: [{ ...step("Gib den Anteil als gekürzten Bruch und in Prozent an.", [P(qAll), P("Bruch: ", fgap([a, n], wfs(wf([a, ri], `Gefragt ist der Anteil an allen ${n} – nicht nur an einer Gruppe.`), wf([a, sj], `Gefragt ist der Anteil an allen ${n} – nicht nur an einer Gruppe.`))), "   Prozent: ", pctGap(pctOf(a, n), 1, [mistake(pctOf(a, ri), "Das ist der Anteil innerhalb einer Gruppe. Gesucht ist der Anteil an allen."), mistake(pctOf(a, sj), "Das ist der Anteil innerhalb einer Gruppe. Gesucht ist der Anteil an allen.")]))],
        `Alle ${fmt(n)} ${x.who.pl} sind das Ganze. Welches Feld der Tafel gehört als Teil dazu?`,
        `${fmt(a)} von ${fmt(n)}: ${fracChain(a, n)} = ${pctS(pctOf(a, n))}`, w1),
        hintRetry: `Der Teil ist ${fmt(a)}, das Ganze alle ${fmt(n)} ${x.who.pl}. Teile ${fmt(a)} durch ${fmt(n)}.` }],
    };
  }
  if (level === 2) {
    const w2a = [
      L("Der Zähler", `In allen drei Fragen ist das Feld „${rh[i]} / ${ch[j]}“ gemeint. Darum steht in jedem Bruch dieselbe Zahl oben.`, [`Zähler: ${fmt(a)}`]),
      L("Frage nach der Zeile", `Die Frage nennt die Gruppe der ${x.row.gen[i]} mit „der …“. Diese Gruppe ist das Ganze: die Summe der Zeile „${rh[i]}“.`, [`${a}/${ri}`]),
      L("Frage nach der Spalte", `Die Frage nennt die ${x.who.pl}, die ${colSub(x.col, j)}. Diese Gruppe ist das Ganze: die Summe der Spalte „${ch[j]}“.`, [`${a}/${sj}`]),
      L("Frage nach allen", `Hier ist das Ganze die Gesamtzahl unten rechts.`, [`${a}/${n}`]),
    ];
    const w2b = [
      L("Bezugsgruppe", `Die Frage nennt die ${x.row.gen[i]}. Ihre Anzahl ist das Ganze. Der Teil ist das Feld „${rh[i]} / ${ch[j]}“.`, [`Teil: ${fmt(a)}`, `Ganzes: ${fmt(ri)}`]),
      L("Teilen", "Teile den Teil durch das Ganze. Das Ergebnis schreibst du in Prozent.", [`${fmt(a)} : ${fmt(ri)} ${apx(pctOf(a, ri))}`]),
      L("Nicht durch alle teilen", `Teilst du durch alle ${fmt(n)}, bekommst du ${pv(pctOf(a, n))}. Das ist der Anteil an allen und beantwortet eine andere Frage.`),
    ];
    const right = shuffle(rng, [`${a}/${n}`, `${a}/${ri}`, `${a}/${sj}`]);
    return {
      context: x.key, intro,
      steps: [
        step("Ordne jeder Frage den passenden Bruch zu.", [{ t: "match", left: [qRow, qCol, qAll], right, answer: [right.indexOf(`${a}/${ri}`), right.indexOf(`${a}/${sj}`), right.indexOf(`${a}/${n}`)] }],
          `Achte in den 3 Fragen auf den Bezug: „aller“, „der ${x.row.gen[i]}“ oder „unter den …“. Welche Gruppe ist jeweils das Ganze?`,
          `${qRow} → ${a}/${ri}; ${qCol} → ${a}/${sj}; ${qAll} → ${a}/${n}`, w2a),
        { ...step("Berechne den Anteil in Prozent.", [P(qRow), P(pctGap(pctOf(a, ri), 1, [mistake(pctOf(a, n), `Das ist der Anteil an allen ${n}. Gefragt ist nur nach den ${x.row.dat[i]}.`), mistake(pctOf(a, sj), "Falscher Nenner: Die Frage bezieht sich auf eine Zeile, nicht auf eine Spalte.")]))],
          `In der Frage steht „der ${x.row.gen[i]}“. Nennt sie eine Teilgruppe oder alle ${fmt(n)} ${x.who.pl}?`, `${fmt(a)} : ${fmt(ri)} ${apx(pctOf(a, ri))}`, w2b),
          hintRetry: `Das Ganze ist die Gruppe mit ${fmt(ri)}, der Teil ${fmt(a)}. Teile ${fmt(a)} durch ${fmt(ri)}.` },
      ],
    };
  }
  const w3 = [
    L("Frage 1: Bezug", `Die Frage nennt die ${x.row.gen[i]}. Sie sind das Ganze: ${fmt(ri)}. Der Teil ist das Feld „${rh[i]} / ${ch[j]}“: ${fmt(a)}.`, [`Teil: ${fmt(a)}`, `Ganzes: ${fmt(ri)}`]),
    L("Frage 1: rechnen", "Bruch bilden, kürzen und in Prozent umrechnen.", [fracChain(a, ri), `${fmt(a)} : ${fmt(ri)} ${apx(pctOf(a, ri))}`]),
    L("Frage 2: Bezug", `Die Frage nennt die ${x.who.pl}, die ${colSub(x.col, j)}. Sie sind das Ganze: ${fmt(sj)}. Der Teil ist dasselbe Feld: ${fmt(a)}.`, [`Teil: ${fmt(a)}`, `Ganzes: ${fmt(sj)}`]),
    L("Frage 2: rechnen", "Bruch bilden, kürzen und in Prozent umrechnen.", [fracChain(a, sj), `${fmt(a)} : ${fmt(sj)} ${apx(pctOf(a, sj))}`]),
    L("Vergleich", "Der Zähler ist beide Male gleich. Der Nenner ist verschieden, weil sich die Fragen auf verschiedene Gruppen beziehen. Darum kommen verschiedene Ergebnisse heraus."),
  ];
  const ms = (good: number) => [mistake(pctOf(a, good === ri ? sj : ri), "Du hast den Bezug vertauscht – auf welche Gruppe bezieht sich die Frage?"), mistake(pctOf(a, n), "Das ist der Anteil an allen. Gefragt ist ein Anteil innerhalb einer Gruppe.")];
  return {
    context: x.key, intro,
    steps: [{ ...step("Beantworte beide Fragen als gekürzten Bruch und in Prozent.", [
      P(`1. ${qRow}`), P("Bruch: ", fgap([a, ri], wf([a, sj], "Vertauschter Bezug: Die Frage bezieht sich auf eine Zeile."))), P("Prozent: ", pctGap(pctOf(a, ri), 1, ms(ri))),
      P(`2. ${qCol}`), P("Bruch: ", fgap([a, sj], wf([a, ri], "Vertauschter Bezug: Die Frage bezieht sich auf eine Spalte."))), P("Prozent: ", pctGap(pctOf(a, sj), 1, ms(sj))),
    ], `In den 2 Fragen steht derselbe Zähler ${fmt(a)}. Welche Gruppe nennt jede Frage nach „der …“?`,
    `1. ${fmt(a)}/${fmt(ri)} ${apx(pctOf(a, ri))} (Bezug: ${x.row.heads[i]}) · 2. ${fmt(a)}/${fmt(sj)} ${apx(pctOf(a, sj))} (Bezug: ${x.col.heads[j]})`, w3),
      hintRetry: `Nimm zuerst das Feld „${rh[i]} / ${ch[j]}“ mit ${fmt(a)}. Teile ${fmt(a)} in der ersten Frage durch ${fmt(ri)} und in der zweiten durch ${fmt(sj)}.` }],
  };
});

// --- vierfeld-text-prozente -----------------------------------------------

const textProzente = block("vierfeld-text-prozente", (level, rng) => {
  const x = freeCtx(rng);
  const { rh, ch } = heads(x);
  const pRow = (p: number) => `${p} % der ${x.who.pl} sind ${x.row.pl[0]}.`;
  const pIn = (q: number, i: number) => `${fmt(q)} % der ${x.row.gen[i]} ${colMain(x.col, 0)}.`;
  const r3 = level === 3 ? randInt(rng, 0, 1) : 0, cj3 = level === 3 ? randInt(rng, 0, 1) : 0;
  const { p, inner, lines, q0, q1, info } = retry(() => { const res = ((): { p: number; inner: number[][]; lines: string[]; q0: number; q1: number; info?: { cell: boolean; val: number; c2: number } } | null => {
    const p = HALF.includes(x.key) ? randInt(rng, 4, 6) * 10 : randInt(rng, 2, 8) * 10;
    if (level === 1) {
      const q = pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 80]);
      const a = (p * q) / 100;
      if (!Number.isInteger(a)) return null;
      const t = randInt(rng, 2, 18) * 5, cc = t - a;
      if (cc < 5 || cc > 100 - p - 5) return null;
      return { p, q0: q, q1: 0, inner: [[a, p - a], [cc, 100 - p - cc]], lines: [pRow(p), pIn(q, 0), `${t} % aller ${x.who.pl} ${colMain(x.col, 0)}.`] };
    }
    if (level === 2) {
      const q0 = randInt(rng, 1, 9) * 10, q1 = randInt(rng, 1, 9) * 10;
      const a = (p * q0) / 100, cc = ((100 - p) * q1) / 100;
      if (q0 === q1 || !Number.isInteger(cc) || !Number.isInteger(a)) return null;
      return { p, q0, q1, inner: [[a, p - a], [cc, 100 - p - cc]], lines: [pRow(p), pIn(q0, 0), pIn(q1, 1)] };
    }
    // Stufe 3: Zeile r mit Anteil p3, davon q0 % in Spalte cj; dritte Angabe mal Spaltensumme, mal Feld der anderen Zeile an allen
    const p3 = HALF.includes(x.key) ? randInt(rng, 40, 60) : randInt(rng, 25, 75);
    const q0 = randInt(rng, 2, 18) * 5;
    if ((p3 * q0) % 10 !== 0) return null;
    const a = (p3 * q0) / 100;
    if (Math.abs(q0 - a) < 3) return null;
    const m: number[][] = [[0, 0], [0, 0]];
    m[r3][cj3] = a; m[r3][1 - cj3] = r9(p3 - a);
    let third: string;
    let info: { cell: boolean; val: number; c2: number };
    if (rng() < 0.5) {
      const t = randInt(rng, 3, 19) * 5, cOther = r9(t - a);
      if (cOther < 3 || cOther > 100 - p3 - 3) return null;
      m[1 - r3][cj3] = cOther; m[1 - r3][1 - cj3] = r9(100 - p3 - cOther);
      third = `${t} % aller ${x.who.pl} ${colMain(x.col, cj3)}.`;
      info = { cell: false, val: t, c2: cj3 };
    } else {
      const c2 = randInt(rng, 0, 1), w = randInt(rng, 5, 100 - p3 - 5);
      m[1 - r3][c2] = w; m[1 - r3][1 - c2] = 100 - p3 - w;
      third = `${w} % aller ${x.who.pl} sind ${x.row.pl[1 - r3]} und ${andCol(x.col, c2)}.`;
      info = { cell: true, val: w, c2 };
    }
    return { p: p3, q0, q1: 0, inner: m, lines: shuffle(rng, [`${p3} % der ${x.who.pl} sind ${x.row.pl[r3]}.`, pIn(q0, r3).replace(colMain(x.col, 0), colMain(x.col, cj3)), third]), info };
  })();
    return res && res.inner.flat().every((z) => z > 0) && plausible(x, res.inner) ? res : null;
  });
  const v = full(inner);
  const qSentence = pIn(q0, r3).replace(colMain(x.col, 0), colMain(x.col, cj3));
  const round = level === 3 ? 1 : undefined;
  const tafel = ffC(rh, ch, (i, j) => {
    if (i === 2 && j === 2) return ["100 %"];
    const ms: Mistake[] = [];
    if (i === r3 && j === cj3) ms.push(mistake(q0, `${fmt(q0)} % beziehen sich nur auf die ${x.row.gen[r3]}. Rechne ${fmt(q0)} % von ${p} %.`));
    if (i === 1 && j === 0 && level === 2) ms.push(mistake(q1, `${fmt(q1)} % beziehen sich nur auf die ${x.row.gen[1]}. Rechne ${fmt(q1)} % von ${100 - p} %.`));
    return [pctGap(v[i][j], round, ms)];
  });
  const expl = `${fmt(q0)} % von ${p} % = ${pctS(v[r3][cj3])}${level === 2 ? `; ${fmt(q1)} % von ${100 - p} % = ${pctS(v[1][0])}` : ""}; der Rest über die Summen (100 % unten rechts).`;
  // Lösungsweg der Tafel: Angaben einsetzen, dann ergänzen
  const kn: boolean[][] = Array.from({ length: 3 }, () => Array(3).fill(false));
  kn[2][2] = true;
  const rw = level === 3 ? r3 : 0, cw = level === 3 ? cj3 : 0;
  const base: WorkedLine[] = [];
  base.push(L("Das Ganze", `Alle ${x.who.pl} zusammen sind 100 %.${level === 1 ? ` ${p} % davon sind ${x.row.pl[0]}.` : ` ${p} % davon sind ${x.row.pl[rw]}, die übrigen sind ${x.row.pl[1 - rw]}.`}`,
    level === 1 ? ["Gesamt: 100 %", `Summe ${rh[0]}: ${p} %`] : ["Gesamt: 100 %", `Summe ${rh[rw]}: ${p} %`, `Summe ${rh[1 - rw]}: 100 % − ${p} % = ${pctS(100 - p)}`]));
  kn[rw][2] = true;
  if (level !== 1) kn[1 - rw][2] = true;
  if (level === 1) {
    kn[0][0] = true; kn[2][0] = true;
    base.push(L("Feld aus Schritt 1", `Eben hast du berechnet: ${pctS(v[0][0])} aller ${x.who.pl} sind ${x.row.pl[0]} und ${andCol(x.col, 0)}.`, [`${rh[0]} / ${ch[0]}: ${pctS(v[0][0])}`]));
    base.push(L("Spaltensumme", `„${v[2][0]} % aller ${x.who.pl} ${colMain(x.col, 0)}“ ist die Summe der ganzen Spalte „${ch[0]}“.`, [`Summe ${ch[0]}: ${pctS(v[2][0])}`]));
  } else if (level === 2) {
    kn[0][0] = true; kn[1][0] = true;
    base.push(L("Teil von einer Gruppe", `„${fmt(q0)} % der ${x.row.gen[0]} ${colMain(x.col, 0)}“ gilt nur für die ${x.row.gen[0]}. Diese machen ${p} % aller aus. Rechne also ${fmt(q0)} % von ${p} %.`, [`${rh[0]} / ${ch[0]}: ${decS(q0 / 100)} · ${p} % = ${pctS(v[0][0])}`]));
    base.push(L("Teil von der anderen Gruppe", `„${fmt(q1)} % der ${x.row.gen[1]} ${colMain(x.col, 0)}“ gilt nur für die ${x.row.gen[1]}. Diese machen ${pctS(100 - p)} aller aus. Rechne also ${fmt(q1)} % von ${pctS(100 - p)}.`, [`${rh[1]} / ${ch[0]}: ${decS(q1 / 100)} · ${pctS(100 - p)} = ${pctS(v[1][0])}`]));
  } else {
    kn[r3][cj3] = true;
    base.push(L("Teil von einer Gruppe", `„${fmt(q0)} % der ${x.row.gen[r3]} …“ gilt nur für die ${x.row.gen[r3]}. Sie machen ${p} % aller aus. Rechne also ${fmt(q0)} % von ${p} %.`, [`${rh[r3]} / ${ch[cj3]}: ${decS(q0 / 100)} · ${p} % = ${pctS(v[r3][cj3])}`]));
    if (info!.cell) {
      kn[1 - r3][info!.c2] = true;
      base.push(L("Angabe für alle", `„${fmt(info!.val)} % aller ${x.who.pl} sind ${x.row.pl[1 - r3]} und …“ gilt für alle. Sie steht ohne Umrechnen im Feld.`, [`${rh[1 - r3]} / ${ch[info!.c2]}: ${pctS(info!.val)}`]));
    } else {
      kn[2][cj3] = true;
      base.push(L("Angabe für alle", `„${fmt(info!.val)} % aller ${x.who.pl} …“ ist die Summe der ganzen Spalte „${ch[cj3]}“. Sie steht ohne Umrechnen am Rand.`, [`Summe ${ch[cj3]}: ${pctS(info!.val)}`]));
    }
  }
  void cw;
  const tafelWorked = [...base, ...tableWorked(v, kn, pctS, rh, ch)];
  const steps = [];
  if (level === 1) {
    steps.push({ ...step(`Berechne den Anteil aller ${x.who.pl}, die ${x.row.pl[0]} sind und ${colSub(x.col, 0)}.`,
      [{ t: "math" as const, tex: `${q0}\\,\\% \\text{ von } ${p}\\,\\% = \\slot{0}\\,\\%`, slots: [ngap(v[0][0], { mistakes: [mistake(q0, `${q0} % gelten nur für die ${x.row.gen[0]}, nicht für alle.`), mistake(p * q0, `Rechne mit dem Anteil: ${q0} % = ${decS(q0 / 100)}, also ${decS(q0 / 100)} · ${p} %.`), mistake(p + q0, "Anteile von Anteilen werden multipliziert, nicht addiert.")] })] }],
      `Im Satz steht ${q0} % von ${p} %. Was bedeutet „von“ hier für die beiden Prozentzahlen?`, `${decS(q0 / 100)} · ${p} % = ${pctS(v[0][0])}`, [
        L("Anteil von einem Anteil", `„${q0} % der ${x.row.gen[0]} ${colMain(x.col, 0)}“ gilt nur für die ${x.row.gen[0]}. Sie machen ${p} % aller aus. Von diesen ${p} % sind ${q0} % gemeint: ein Teil von einem Teil.`, [`${q0} % von ${p} %`]),
        L("Prozent als Dezimalzahl", `„von“ heißt hier: multiplizieren. Dazu schreibst du ${q0} % als Dezimalzahl.`, [`${q0} % = ${decS(q0 / 100)}`]),
        L("Multiplizieren", "Multipliziere die Dezimalzahl mit dem Anteil der Gruppe.", [`${decS(q0 / 100)} · ${p} % = ${pctS(v[0][0])}`]),
        L("Ergebnis", `${pctS(v[0][0])} aller ${x.who.pl} sind ${x.row.pl[0]} und ${andCol(x.col, 0)}.`),
      ]),
      hintRetry: `Schreibe zuerst ${fmt(q0)} % als Dezimalzahl: ${decS(q0 / 100)}. Multipliziere sie dann mit ${fmt(p)} %.` });
  }
  steps.push({ ...step("Vervollständige die Vierfeldertafel mit Prozentwerten.", [tafel],
    level === 3
      ? `Prüfe die 3 Angaben: Welche bezieht sich auf alle ${x.who.pl}, welche nur auf eine Gruppe?`
      : level === 1
        ? `Im Satz stehen ${fmt(p)} % und ${fmt(q0)} %. Wie verknüpfst du die beiden Anteile?`
        : `Die Sätze nennen ${fmt(q0)} % und ${fmt(q1)} % innerhalb der Gruppen. Wie kommst du damit auf Anteile an allen?`,
    expl, tafelWorked),
    hintRetry: level === 3
      ? `Im Satz „${qSentence}“ gilt die Angabe nur für diese Gruppe. Rechne ${decS(q0 / 100)} · ${fmt(p)} %.`
      : level === 1
        ? `Schreibe zuerst ${fmt(q0)} % als ${decS(q0 / 100)}. Multipliziere mit ${fmt(p)} %, das ergibt das Feld „${rh[0]} / ${ch[0]}“.`
        : `Im Satz „${lines[1]}“ gilt die Angabe nur für diese Gruppe. Rechne ${decS(q0 / 100)} · ${fmt(p)} %.` });
  if (level === 1) {
    const opts = shuffle(rng, lines);
    const right = lines[1];
    steps.push(step("Welche Angabe bezieht sich nur auf eine Gruppe?", [{ t: "choice", options: opts, answer: [opts.indexOf(right)], mistakes: opts.flatMap((o, idx) => (o === right ? [] : [{ option: idx, message: "Diese Angabe bezieht sich auf alle – gesucht ist die Angabe mit „der …“." }])) }],
      `Prüfe die 3 Sätze zu den ${x.who.dat}: Welcher nennt mit „der …“ nur eine Gruppe, welcher spricht von allen?`,
      `„${right}“ bezieht sich nur auf die ${x.row.gen[0]}; die anderen beiden Angaben gelten für alle ${x.who.pl}.`, [
        L("Auf die Wörter achten", "Eine Angabe mit „aller“ gilt für alle. Eine Angabe mit „der …“ nennt eine Gruppe: Der Prozentsatz bezieht sich nur auf sie."),
        L("Angaben prüfen", `Die Sätze sind: „${lines[0]}“ – „${lines[1]}“ – „${lines[2]}“`),
        L("Ergebnis", `„${right}“ nennt mit „der ${x.row.gen[0]}“ eine Gruppe. Diese Angabe gilt nur für sie. Die beiden anderen Sätze sprechen von allen ${x.who.pl}.`),
      ]));
  } else if (level === 2) {
    const opts = shuffle(rng, lines);
    const right = lines[0];
    steps.push(step("Welche Angabe bezieht sich auf alle?", [{ t: "choice", options: opts, answer: [opts.indexOf(right)], mistakes: opts.flatMap((o, idx) => (o === right ? [] : [{ option: idx, message: "Diese Angabe steht mit „der …“ – sie gilt nur für diese Gruppe." }])) }],
      `Prüfe die 3 Sätze: Bezieht sich der Prozentwert auf alle ${x.who.pl} oder auf eine kleinere Gruppe?`,
      `„${right}“ gilt für alle ${x.who.pl}; die anderen Angaben beziehen sich nur auf eine Gruppe.`, [
        L("Auf die Wörter achten", "Eine Angabe mit „der …“ nennt eine Gruppe: Der Prozentsatz bezieht sich nur auf sie. Eine Angabe ohne solche Gruppe gilt für alle."),
        L("Angaben prüfen", `Die Sätze sind: „${lines[0]}“ – „${lines[1]}“ – „${lines[2]}“`),
        L("Ergebnis", `„${right}“ nennt keine Gruppe: Sie gilt für alle ${x.who.pl}. In den anderen beiden Sätzen steht „der ${x.row.gen[0]}“ bzw. „der ${x.row.gen[1]}“.`),
      ]));
  }
  return { context: x.key, intro: [P(x.intro), P(lines.join(" "))], steps };
});

// --- vierfeld-fehler-finden ------------------------------------------------

const fehlerFinden = block("vierfeld-fehler-finden", (level, rng) => {
  const ct = level === 1 ? ctxTable(rng, CTX, 60, 400) : null;
  const x = ct ? ct.x : level === 3 ? freeCtx(rng) : bigCtx(rng);
  const { rh, ch } = heads(x);
  const allCells: [number, number][] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) allCells.push([i, j]);
  const options = (wi: number, wj: number) => shuffle(rng, [cellName(rh, ch, wi, wj), ...sample(rng, allCells.filter(([i, j]) => !(i === wi && j === wj)), 3).map(([i, j]) => cellName(rh, ch, i, j))]);
  if (level <= 2) {
    const v = full(ct ? ct.inner : unitsTable(rng, x, 100, 5, 50));
    const [wi, wj] = level === 1 ? pick(rng, [...MARGINS, [2, 2] as [number, number]]) : pick(rng, ALL_CELLS);
    const truth = v[wi][wj];
    const wrong = retry(() => { const w = truth + pick(rng, level === 1 ? [-10, 10, -20, 20, -1, 1] : x.rate ? [-3, 3, -4, 4, 5, -5] : [-10, 10, -5, 5, 9, -9]); return w > 0 && w !== truth ? w : null; });
    const shown = v.map((row) => [...row]);
    shown[wi][wj] = wrong;
    const show = level === 1 ? fmt : pctS;
    const opts = options(wi, wj);
    const name = cellName(rh, ch, wi, wj);
    const rowFails = (i: number) => shown[i][0] + shown[i][1] !== shown[i][2];
    const colFails = (j: number) => shown[0][j] + shown[1][j] !== shown[2][j];
    const lineWhy = (i: number, j: number): string => {
      if (i < 2 && j < 2) {
        if (rowFails(i)) return `In der Zeile „${rh[i]}“ geht die Summe nicht auf: ${show(shown[i][0])} + ${show(shown[i][1])} ≠ ${show(shown[i][2])}.`;
        if (colFails(j)) return `In der Spalte „${ch[j]}“ geht die Summe nicht auf: ${show(shown[0][j])} + ${show(shown[1][j])} ≠ ${show(shown[2][j])}.`;
        return `Hier gehen Zeile und Spalte auf: ${show(shown[i][0])} + ${show(shown[i][1])} = ${show(shown[i][2])}.`;
      }
      if (j === 2 && i < 2) return rowFails(i) ? `Die Zeile „${rh[i]}“ geht nicht auf: ${show(shown[i][0])} + ${show(shown[i][1])} ≠ ${show(shown[i][2])}.` : `Die Zeile „${rh[i]}“ geht auf: ${show(shown[i][0])} + ${show(shown[i][1])} = ${show(shown[i][2])}.`;
      if (i === 2 && j < 2) return colFails(j) ? `Die Spalte „${ch[j]}“ geht nicht auf: ${show(shown[0][j])} + ${show(shown[1][j])} ≠ ${show(shown[2][j])}.` : `Die Spalte „${ch[j]}“ geht auf: ${show(shown[0][j])} + ${show(shown[1][j])} = ${show(shown[2][j])}.`;
      return shown[0][2] + shown[1][2] === shown[2][2] ? `Die Gesamtsumme geht auf: ${show(shown[0][2])} + ${show(shown[1][2])} = ${show(shown[2][2])}.` : `Die Gesamtsumme geht nicht auf: ${show(shown[0][2])} + ${show(shown[1][2])} ≠ ${show(shown[2][2])}.`;
    };
    const cellOf = new Map<string, [number, number]>();
    for (const [i, j] of allCells) cellOf.set(cellName(rh, ch, i, j), [i, j]);
    const choiceMistakes = opts.flatMap((o, idx) => {
      if (o === name) return [];
      const [i, j] = cellOf.get(o)!;
      return [{ option: idx, message: lineWhy(i, j) }];
    });
    const stepOneWhy = level === 1
      ? (wj === 2 && wi < 2
        ? `Die Zeile „${rh[wi]}“ passt nicht: ${show(v[wi][0])} + ${show(v[wi][1])} ergibt nicht ${show(wrong)}. Die Spalten und die andere Zeile gehen auf.`
        : wi === 2 && wj < 2
        ? `Die Spalte „${ch[wj]}“ passt nicht: ${show(v[0][wj])} + ${show(v[1][wj])} ergibt nicht ${show(wrong)}. Die Zeilen und die andere Spalte gehen auf.`
        : `Die Summenzeile passt nicht zur Summenspalte: ${show(v[0][2])} + ${show(v[1][2])} ergibt nicht ${show(wrong)}. Die Zeilen und die Spalten selbst gehen auf.`)
      : `Die Zeile „${rh[wi]}“ und die Spalte „${ch[wj]}“ gehen nicht auf: ${show(v[wi][1 - wj])} + ? = ${show(v[wi][2])} und ${show(v[1 - wi][wj])} + ? = ${show(v[2][wj])}; in der Tafel steht ${show(wrong)}.`;
    const stepTwoWhy = level === 1
      ? (wj === 2 && wi < 2
        ? `Die Zeile „${rh[wi]}“: ${show(v[wi][0])} + ${show(v[wi][1])} = ${show(truth)}. In der Tafel stand ${show(wrong)}.`
        : wi === 2 && wj < 2
        ? `Die Spalte „${ch[wj]}“: ${show(v[0][wj])} + ${show(v[1][wj])} = ${show(truth)}. In der Tafel stand ${show(wrong)}.`
        : `Die Zeilensummen: ${show(v[0][2])} + ${show(v[1][2])} = ${show(truth)}. In der Tafel stand ${show(wrong)}.`)
      : `Zeile „${rh[wi]}“: ${show(v[wi][2])} − ${show(v[wi][1 - wj])} = ${show(truth)}; zur Kontrolle Spalte „${ch[wj]}“: ${show(v[2][wj])} − ${show(v[1 - wi][wj])} = ${show(truth)}. In der Tafel stand ${show(wrong)}.`;
    const eqS = (p1: number, p2: number, p3: number) => (Math.abs(r9(p1 + p2 - p3)) < 1e-9 ? "=" : "≠");
    const rowCalc = [0, 1].map((i) => `${rh[i]}: ${show(shown[i][0])} + ${show(shown[i][1])} ${eqS(shown[i][0], shown[i][1], shown[i][2])} ${show(shown[i][2])}`);
    rowCalc.push(`Summenzeile: ${show(shown[2][0])} + ${show(shown[2][1])} ${eqS(shown[2][0], shown[2][1], shown[2][2])} ${show(shown[2][2])}`);
    const colCalc = [0, 1].map((j) => `${ch[j]}: ${show(shown[0][j])} + ${show(shown[1][j])} ${eqS(shown[0][j], shown[1][j], shown[2][j])} ${show(shown[2][j])}`);
    colCalc.push(`Summenspalte: ${show(shown[0][2])} + ${show(shown[1][2])} ${eqS(shown[0][2], shown[1][2], shown[2][2])} ${show(shown[2][2])}`);
    const w1 = [
      L("Zeilen prüfen", "In jeder Zeile müssen die beiden inneren Felder zusammen die Summe ergeben. Rechne das nach. Ein Zeichen ≠ heißt: Hier geht es nicht auf.", rowCalc),
      L("Spalten prüfen", "Dasselbe gilt für jede Spalte. Rechne auch hier nach.", colCalc),
      ...(level === 2 ? [L("Vier innere Felder", "Die vier inneren Prozentwerte müssen zusammen 100 % ergeben.", [`${show(shown[0][0])} + ${show(shown[0][1])} + ${show(shown[1][0])} + ${show(shown[1][1])} ≠ 100 %`])] : []),
      L("Falsches Feld finden", stepOneWhy),
      L("Ergebnis", `Falsch ist das Feld „${name}“.`),
    ];
    const w2 = [
      L("Passende Zeile oder Spalte", level === 1 ? "Das falsche Feld ist eine Summe. Du berechnest es neu, indem du die Teile addierst, aus denen es besteht." : `Das falsche Feld ist ein inneres Feld. Es ist ein Teil von der Zeile „${rh[wi]}“ und von der Spalte „${ch[wj]}“. Die beiden Summen und das andere innere Feld stimmen.`),
      L("Neu berechnen", level === 1 ? "Addiere die Teile." : "Der Teil ist der Rest: Summe minus der andere Teil.",
        level === 1
          ? [wj === 2 && wi < 2 ? `${show(v[wi][0])} + ${show(v[wi][1])} = ${show(truth)}` : wi === 2 && wj < 2 ? `${show(v[0][wj])} + ${show(v[1][wj])} = ${show(truth)}` : `${show(v[0][2])} + ${show(v[1][2])} = ${show(truth)}`]
          : [`${show(v[wi][2])} − ${show(v[wi][1 - wj])} = ${show(truth)}`]),
      L("Probe", level === 1 ? "Rechne auf dem anderen Weg nach: Es muss dasselbe herauskommen." : "Mit der Spalte muss dasselbe herauskommen.",
        level === 1
          ? [wj === 2 && wi < 2 ? `${show(v[0][2])} + ${show(v[1][2])} = ${show(v[2][2])}` : wi === 2 && wj < 2 ? `${show(v[2][0])} + ${show(v[2][1])} = ${show(v[2][2])}` : `${show(v[2][0])} + ${show(v[2][1])} = ${show(truth)}`]
          : [`${show(v[2][wj])} − ${show(v[1 - wi][wj])} = ${show(truth)}`]),
      L("Ergebnis", `Im Feld „${name}“ muss ${show(truth)} stehen, nicht ${show(wrong)}.`),
    ];
    return {
      context: x.key,
      intro: [P(`${x.intro} In dieser Vierfeldertafel${level === 2 ? " mit Prozentwerten" : ""} steckt genau ein Fehler.`), ffShow(rh, ch, shown, show)],
      steps: [
        step("Welches Feld ist falsch?", [{ t: "choice", options: opts, answer: [opts.indexOf(name)], mistakes: choiceMistakes }],
          level === 1 ? `Prüfe die 2 Zeilen „${rh[0]}“ und „${rh[1]}“, die 2 Spalten „${ch[0]}“ und „${ch[1]}“ sowie Summenzeile und Summenspalte. Wo passt eine Summe nicht?` : "Die 4 inneren Felder müssen zusammen 100 % ergeben. Welche Zeile und Spalte gehen nicht auf?",
          stepOneWhy, w1),
        { ...step("Gib den richtigen Wert an.", [P(`${name}: `, level === 1 ? ngap(truth, { mistakes: [mistake(wrong, "Das ist der falsche Wert aus der Tafel.")] }) : pctGap(truth, undefined, [mistake(wrong, "Das ist der falsche Wert aus der Tafel.")]))],
          level === 1 ? `Addiere die 2 inneren Felder, aus denen das Feld „${name}“ besteht. Welche Zahl ergibt sich?` : `Im Feld „${name}“ fehlt der Wert. Welche 2 Zahlen der Zeile oder Spalte führen dich darauf?`, stepTwoWhy, w2),
          hintRetry: level === 1
            ? `Das Feld „${name}“ ist eine Summe. Addiere die beiden Teile: ${wj === 2 && wi < 2 ? `${show(v[wi][0])} + ${show(v[wi][1])}` : wi === 2 && wj < 2 ? `${show(v[0][wj])} + ${show(v[1][wj])}` : `${show(v[0][2])} + ${show(v[1][2])}`}.`
            : `Das Feld „${name}“ ist ein Teil der Zeile „${rh[wi]}“. Ziehe den anderen Teil ab: ${show(v[wi][2])} − ${show(v[wi][1 - wj])}.` },
      ],
    };
  }
  // Stufe 3: Anteil innerhalb einer Gruppe als Anteil an allen eingetragen
  const { p, q, t, ri, cj } = retry(() => {
    const ri = randInt(rng, 0, 1), cj = randInt(rng, 0, 1);
    const p = randInt(rng, 5, 15) * 5, q = randInt(rng, 2, 16) * 5, t = randInt(rng, 5, 15) * 5;
    if ((p * q) % 100 !== 0 || q >= p || t <= q || t - q >= 100 - p || (p * q) / 100 === q || Math.abs(t - (p * q) / 100) < 5 || t >= 100) return null;
    const a = (p * q) / 100, ti: number[][] = [[0, 0], [0, 0]];
    ti[ri][cj] = a; ti[ri][1 - cj] = p - a; ti[1 - ri][cj] = t - a; ti[1 - ri][1 - cj] = 100 - p - (t - a);
    // plausibel ist die richtige Tafel (Spalte 0 innerhalb jeder Zeile)
    if (ti.flat().some((z) => z <= 0) || !plausible(x, ti)) return null;
    return { p, q, t, ri, cj };
  });
  const wrongInner: number[][] = [[0, 0], [0, 0]];
  wrongInner[ri][cj] = q; wrongInner[ri][1 - cj] = p - q; wrongInner[1 - ri][cj] = t - q; wrongInner[1 - ri][1 - cj] = 100 - p - (t - q);
  const shown = full(wrongInner);
  const truth = (p * q) / 100;
  const name = cellName(rh, ch, ri, cj);
  const opts = options(ri, cj);
  const reasons = shuffle(rng, [
    `${q} % bezieht sich nur auf die ${x.row.gen[ri]}, nicht auf alle ${x.who.pl}.`,
    `Die Zeile „${rh[ri]}“ geht nicht auf.`,
    `Die inneren Felder der Spalte „${ch[cj]}“ ergeben nicht ${t} %.`,
    `Die ${q} % gehören in die Summenspalte bei „${rh[ri]}“.`,
  ]);
  const wrongRow = wrongInner[ri], wrongOther = wrongInner[1 - ri];
  const f1 = [
    L("Text und Tafel vergleichen", `Im Text steht: ${p} % aller ${x.who.pl} sind ${x.row.pl[ri]}, und ${q} % der ${x.row.gen[ri]} ${colMain(x.col, cj)}. Prüfe, welche Zahl in welches Feld eingetragen wurde.`),
    L("Das erste falsche Feld", `Im Feld „${name}“ steht ${pctS(q)}. Das ist die Zahl aus dem zweiten Satz. Sie gilt aber nur innerhalb der ${x.row.gen[ri]}, nicht für alle ${x.who.pl}.`, [`${name}: ${pctS(q)}`]),
    L("Die Folgefehler", `Die übrigen drei Felder wurden aus diesem Wert berechnet. Darum stimmen auch sie nicht mehr. Der erste Fehler ist aber ${name}.`, [
      `${cellName(rh, ch, ri, 1 - cj)}: ${pctS(p)} − ${pctS(q)} = ${pctS(wrongRow[1 - cj])}`,
      `${cellName(rh, ch, 1 - ri, cj)}: ${pctS(t)} − ${pctS(q)} = ${pctS(wrongOther[cj])}`,
      `${cellName(rh, ch, 1 - ri, 1 - cj)}: 100 % − ${pctS(p)} − ${pctS(wrongOther[cj])} = ${pctS(wrongOther[1 - cj])}`,
    ]),
  ];
  const f2 = [
    L("Zeilen und Spalten prüfen", `Die Tafel geht auf: Zeile „${rh[ri]}“ ergibt ${pctS(p)}, Spalte „${ch[cj]}“ ergibt ${pctS(t)}, alle vier Felder zusammen ergeben 100 %. Der Fehler steckt also nicht im Addieren.`, [`${pctS(wrongRow[0])} + ${pctS(wrongRow[1])} = ${pctS(p)}`, `${pctS(wrongInner[0][cj])} + ${pctS(wrongInner[1][cj])} = ${pctS(t)}`]),
    L("Auf den Bezug schauen", `${pctS(q)} stehen im Text bei „der ${x.row.gen[ri]}“. Das ist ein Anteil innerhalb einer Gruppe, nicht an allen.`),
    L("Antwort", "In die Tafel gehören aber Anteile an allen. Darum ist der Eintrag falsch: Der Bezug ist verwechselt worden."),
  ];
  const f3 = [
    L("Anteil von einem Anteil", `Gesucht ist der Anteil an allen: ${pctS(q)} von ${pctS(p)}.`, [`${pctS(q)} von ${pctS(p)}`]),
    L("Rechnen", "Schreibe den Prozentsatz als Dezimalzahl und multipliziere.", [`${pctS(q)} = ${decS(q / 100)}`, `${decS(q / 100)} · ${pctS(p)} = ${pctS(truth)}`]),
    L("Ergebnis", `Im Feld „${name}“ gehört ${pctS(truth)} hin, nicht ${pctS(q)}.`),
  ];
  return {
    context: x.key,
    intro: [P(`${x.intro} ${p} % der ${x.who.pl} sind ${x.row.pl[ri]}. ${q} % der ${x.row.gen[ri]} ${colMain(x.col, cj)}. Insgesamt ${t} % der ${x.who.pl} ${colMain(x.col, cj)}.`),
      P("Jemand hat daraus diese Tafel gemacht. Sie wirkt stimmig, enthält aber einen Fehler:"), ffShow(rh, ch, shown, pctS)],
    steps: [
      step("Welches Feld wurde zuerst falsch eingetragen?", [{ t: "choice", options: opts, answer: [opts.indexOf(name)] }],
        `Vergleiche die ${p} % und ${q} % aus dem Text mit der Tafel. Welche Zahl steht im falschen Feld?`, `Im Feld ${name} steht ${q} % – das ist ein Anteil innerhalb der ${x.row.gen[ri]}. Weil die anderen Felder daraus berechnet wurden, stimmen danach auch ${cellName(rh, ch, ri, 1 - cj)}, ${cellName(rh, ch, 1 - ri, cj)} und ${cellName(rh, ch, 1 - ri, 1 - cj)} nicht mehr.`, f1),
      step("Warum ist der Eintrag falsch?", [{ t: "choice", options: reasons, answer: [reasons.indexOf(reasons.find((r) => r.startsWith(`${q} % bezieht`))!)] }],
        `Prüfe die 2 Zeilen und 2 Spalten: Gehen alle Summen auf? Worin unterscheidet sich der Bezug der Angabe?`, `${q} % gelten für die ${x.row.gen[ri]}; in die Tafel gehört der Anteil an allen.`, f2),
      { ...step("Gib den richtigen Wert für dieses Feld an.", [P(`${name}: `, pctGap(truth, undefined, [mistake(q, "Das ist wieder der Anteil innerhalb der Gruppe.")]))],
        `Im Text stehen ${q} % der ${x.row.gen[ri]}, und diese Gruppe macht ${p} % aller aus. Wie verknüpfst du die beiden Anteile?`, `${decS(q / 100)} · ${p} % = ${pctS(truth)}`, f3),
        hintRetry: `Schreibe zuerst ${fmt(q)} % als ${decS(q / 100)}. Multipliziere mit ${fmt(p)} %; das ist der Anteil an allen.` },
    ],
  };
});

// --- vierfeld-sechsfeld ----------------------------------------------------

interface Ctx3 { key: string; intro: string; who: Ctx["who"]; row: Ctx["row"]; heads: [string, string, string]; sub: [string, string, string]; small?: boolean }
const C3: Ctx3[] = [
  { key: "verkehr", intro: "Jugendliche wurden gefragt, wie sie meistens zur Schule kommen.", who: ctxByKey("schulweg").who, row: ctxByKey("schulweg").row, heads: ["Bus", "Fahrrad", "zu Fuß"], sub: ["mit dem Bus kommen", "mit dem Fahrrad kommen", "zu Fuß kommen"] },
  { key: "ferien", intro: "Im Sportverein wurde gefragt, wo die Mitglieder die Sommerferien verbringen.", who: ctxByKey("brille").who, row: ctxByKey("brille").row, heads: ["Nordsee", "Harz", "zu Hause"], sub: ["die Ferien an der Nordsee verbringen", "die Ferien im Harz verbringen", "die Ferien zu Hause verbringen"] },
  { key: "haustier", small: true, intro: "In der 10a und der 10b wurde nach Haustieren gefragt.", who: ctxByKey("mensa").who, row: ctxByKey("mensa").row, heads: ["Hund", "Katze", "kein Haustier"], sub: ["einen Hund haben", "eine Katze haben", "kein Haustier haben"] },
  { key: "pause", intro: "Am Pausenkiosk wurde notiert, was Jugendliche aus zwei Jahrgängen kaufen.", who: ctxByKey("frühstück").who, row: ctxByKey("frühstück").row, heads: ["Brötchen", "Obst", "nichts"], sub: ["ein Brötchen kaufen", "Obst kaufen", "nichts kaufen"] },
  { key: "ag", intro: "Für die AG-Planung wurde gefragt, wer in welcher AG ist.", who: ctxByKey("instrument").who, row: ctxByKey("instrument").row, heads: ["Sport-AG", "Musik-AG", "keine AG"], sub: ["in der Sport-AG sind", "in der Musik-AG sind", "in keiner AG sind"] },
  { key: "mensa3", small: true, intro: "In der Mensa wurde an einem Tag notiert, welches Gericht die Jugendlichen der 10a und 10b wählen.", who: ctxByKey("mensa").who, row: ctxByKey("mensa").row, heads: ["Nudeln", "Reis", "Salat"], sub: ["Nudeln wählen", "Reis wählen", "Salat wählen"] },
];

const sechsfeld = block("vierfeld-sechsfeld", (level, rng) => {
  const x = pick(rng, C3);
  const rh = [...x.row.heads], ch = [...x.heads];
  const n = randInt(rng, 60, 300);
  const table3 = (lo: number) => (x.small ? [randInt(rng, 22, 32), randInt(rng, 22, 32)].map((r) => randInner(rng, r, 1, 3, lo, r - 2 * lo)[0]) : randInner(rng, n, 2, 3, Math.max(lo, Math.round(n * 0.05)), Math.round(n * 0.3)));
  if (level <= 2) {
    const v = full(table3(2));
    const known = retry(() => {
      const k = Array.from({ length: 3 }, () => Array(4).fill(false));
      const inner: [number, number][] = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) inner.push([i, j]);
      if (level === 1) {
        for (const [i, j] of sample(rng, inner, 5)) k[i][j] = true;
        const [mi, mj] = inner.find(([i, j]) => !k[i][j])!;
        if (rng() < 0.5) k[mi][3] = true; else k[2][mj] = true;
      }
      else {
        for (const [i, j] of sample(rng, inner, 3)) k[i][j] = true;
        const margins: [number, number][] = [[0, 3], [1, 3], [2, 0], [2, 1], [2, 2], [2, 3]];
        for (const [i, j] of sample(rng, margins, randInt(rng, 2, 3))) k[i][j] = true;
      }
      return solve(2, 3, k).ok ? k : null;
    });
    const first = solve(2, 3, known).steps[0];
    const { content, explanation, worked } = fillTask(v, known, fmt, (val, ms) => ngap(val, { mistakes: ms }), rh, ch);
    return {
      context: x.key, intro: [P(x.intro)],
      steps: [{ ...step("Ergänze die fehlenden Einträge der Tafel.", [content],
        `In der ${lineNameOf(rh, ch, first)} kennst du ${first.from.map(([i, j]) => fmt(v[i][j])).join(", ")}. Welcher Wert fehlt dort noch?`, explanation, worked),
        hintRetry: retryFill(first, v, fmt, rh, ch) }],
    };
  }
  const { v, j1, j2 } = retry(() => {
    const v = full(table3(4));
    const [j1, j2] = sample(rng, [0, 1, 2], 2);
    const s1 = v[0][j1] / v[2][j1], s2 = v[0][j2] / v[2][j2];
    if (Math.abs(s1 - s2) < 0.05) return null;
    if (![v[0][j1], v[0][j2]].every((k) => roundSafe(pctOf(k, v[2][j1]), 1) && roundSafe(pctOf(k, v[2][j2]), 1))) return null;
    return { v, j1, j2 };
  });
  const share = (j: number) => pctOf(v[0][j], v[2][j]);
  const q = (j: number) => `Wie viel Prozent der ${x.who.pl}, die ${x.sub[j]}, sind ${x.row.pl[0]}?`;
  const gap = (j: number) => pctGap(share(j), 1, [mistake(pctOf(v[0][j], v[2][3]), "Das ist der Anteil an allen. Gefragt ist nur nach einer Spalte."), mistake(pctOf(v[0][j], v[0][3]), "Das ist der Anteil innerhalb der Zeile. Bezugsgruppe ist die Spalte.")]);
  const bigger = share(j1) > share(j2) ? 0 : 1;
  const opts = [`bei „${ch[j1]}“`, `bei „${ch[j2]}“`];
  const absTrap = (v[0][j1] > v[0][j2] ? 0 : 1) !== bigger;
  const w6 = [j1, j2].map((j) => [
    L(`Bezug: ${ch[j]}`, `Gefragt ist der Anteil unter den ${x.who.pl}, die ${x.sub[j]}. Das Ganze ist deshalb die Summe der Spalte „${ch[j]}“: ${fmt(v[2][j])}. Der Teil ist das Feld „${rh[0]} / ${ch[j]}“: ${fmt(v[0][j])}.`, [`Teil: ${fmt(v[0][j])}`, `Ganzes: ${fmt(v[2][j])}`]),
    L(`Anteil: ${ch[j]}`, "Teile den Teil durch das Ganze und schreibe das Ergebnis in Prozent (gerundet auf Zehntel).", [`${fmt(v[0][j])} : ${fmt(v[2][j])} ${apx(share(j))}`]),
  ]).flat();
  w6.push(L("Nicht durch alle teilen", `Die Gesamtzahl ${fmt(v[2][3])} ist hier nicht das Ganze. Sonst würdest du den Anteil an allen berechnen und nicht den Anteil innerhalb der Spalte.`, undefined, [ffShow(rh, ch, v)]));
  const w7 = [
    L("Prozentwerte nebeneinander", "Vergleiche die beiden Anteile aus dem ersten Schritt.", [`„${ch[j1]}“: ${pctS(roundTo(share(j1), 1))}`, `„${ch[j2]}“: ${pctS(roundTo(share(j2), 1))}`]),
    L("Nicht die Anzahlen", `Die Spalten sind verschieden groß. Darum sagen die Anzahlen (${fmt(v[0][j1])} und ${fmt(v[0][j2])}) allein nichts darüber, wo der Anteil größer ist. Es zählen die Prozentwerte.`),
    L("Ergebnis", `${pctS(roundTo(share(j1), 1))} gegen ${pctS(roundTo(share(j2), 1))}: Der Anteil der ${x.row.gen[0]} ist größer ${opts[bigger]}.`),
  ];
  return {
    context: x.key, intro: [P(x.intro), ffShow(rh, ch, v)],
    steps: [
      { ...step("Berechne die Anteile innerhalb der beiden Spalten.", [P(q(j1)), P(gap(j1)), P(q(j2)), P(gap(j2))],
        `Beide Fragen meinen nur eine Spalte, nicht alle ${fmt(v[2][3])}. Welche Randsumme ist für die erste Frage das Ganze?`,
        `${fmt(v[0][j1])} : ${fmt(v[2][j1])} ${apx(share(j1))}; ${fmt(v[0][j2])} : ${fmt(v[2][j2])} ${apx(share(j2))}`, w6),
        hintRetry: `Bei der ersten Frage ist die Spalte „${ch[j1]}“ das Ganze: ${fmt(v[2][j1])} Fälle. Teile den Teil ${fmt(v[0][j1])} durch diese Summe.` },
      step(`Wo ist der Anteil der ${x.row.gen[0]} größer?`, [{ t: "choice", options: opts, answer: [bigger], mistakes: absTrap ? [{ option: 1 - bigger, message: "Dort sind es zwar mehr, aber die Spalte ist auch größer. Vergleiche die Anteile." }] : [] }],
        `Die Spalten sind verschieden groß. Warum sagen die Anzahlen ${fmt(v[0][j1])} und ${fmt(v[0][j2])} allein noch nichts?`, `${pctS(roundTo(share(j1), 1))} gegen ${pctS(roundTo(share(j2), 1))}: größer ${opts[bigger]}.`, w7),
    ],
  };
});

// ===========================================================================
// 1.2 Vierfeldertafeln und Wahrscheinlichkeit
// ===========================================================================

/** Bruch + Prozent als Antwortzeile */
const probLine = (lead: string, k: number, n: number, round: number | undefined, fm: { num: Mistake[]; den: Mistake[] }, pm: Mistake[] = []): Content =>
  P(lead, fgap([k, n], fm), round === undefined ? "  =  " : eqSign(pctOf(k, n)), pctGap(pctOf(k, n), round, pm));

// --- vierfeld-wkt-merkmal -----------------------------------------------------

const wktMerkmal = block("vierfeld-wkt-merkmal", (level, rng) => {
  const n1 = pick(rng, [20, 25, 50]);
  const ct = level === 2 ? ctxTable(rng, CTX, 60, 300, { distinct: true }) : null;
  const x = ct ? ct.x : level === 1 ? freeCtx(rng) : bigCtx(rng);
  const { rh, ch } = heads(x);
  const byRow = rng() < 0.5;
  const idx = randInt(rng, 0, 1);
  const event = byRow ? evRow(x, idx) : evCol(x, idx);
  if (level === 3) {
    const v = full(unitsTable(rng, x, 100, 5, 50));
    const val = byRow ? v[idx][2] : v[2][idx];
    const inner = byRow ? v[idx][0] : v[0][idx];
    const reasons = shuffle(rng, [
      `Bei zufälliger Auswahl hat ${x.who.one.replace(/^eine /, "jede ").replace(/^ein /, "jedes ")} dieselbe Chance; der Anteil ist dann die Laplace-Wahrscheinlichkeit.`,
      "Die Anteile der Tafel ergeben zusammen 100 %; deshalb sind sie auch ohne Zufallsauswahl Wahrscheinlichkeiten.",
      "Randsummen einer Tafel sind immer Wahrscheinlichkeiten, egal wie ausgewählt wird.",
      "Die Tafel beschreibt sehr viele Fälle; nach dem Gesetz der großen Zahlen ist jeder Anteil eine Wahrscheinlichkeit.",
    ]);
    const grp = byRow ? `Zeile „${rh[idx]}“` : `Spalte „${ch[idx]}“`;
    const wA = [
      L("Ereignis übersetzen", `${event} Das betrifft nur ein Merkmal: „${byRow ? rh[idx] : ch[idx]}“. Gesucht ist also der Anteil der ganzen ${byRow ? "Zeile" : "Spalte"}.`),
      L("Randsumme ablesen", `Die Summe der ${grp} steht ${byRow ? "ganz rechts in der Zeile" : "ganz unten in der Spalte"}. Sie gibt an, welcher Anteil aller zu dieser Gruppe gehört.`, [`P = ${pctS(val)}`], [ffC(rh, ch, (r, c) => ((byRow ? r === idx && c === 2 : r === 2 && c === idx) ? [{ bold: pctS(v[r][c]) }] : [pctS(v[r][c])]))]),
      L("Inneres Feld ausschließen", `Das innere Feld (${pctS(inner)}) gilt für zwei Merkmale zugleich. Gesucht ist aber nur eins – darum nimmst du die Summe.`),
    ];
    const wB = [
      L("Zufällige Auswahl", `„Zufällig ausgewählt“ heißt: Jeder einzelne Fall hat dieselbe Chance, ausgewählt zu werden.`),
      L("Anteil und Wahrscheinlichkeit", `Dann ist die Wahrscheinlichkeit gleich dem Anteil: günstige Fälle durch alle Fälle. Der Anteil ${pctS(val)} wird zur Wahrscheinlichkeit ${pctS(val)}.`, [`P = ${pctS(val)}`]),
      L("Was nicht reicht", "Dass die Anteile zusammen 100 % ergeben oder dass es viele Fälle sind, macht sie allein noch nicht zur Wahrscheinlichkeit. Entscheidend ist die zufällige Auswahl mit gleichen Chancen."),
    ];
    return {
      context: x.key,
      intro: [P(`${x.intro} Die Tafel zeigt die Anteile in Prozent.`), ffShow(rh, ch, v, pctS), P(pickLine(x))],
      steps: [
        { ...step("Lies die Wahrscheinlichkeit aus der Tafel ab.", [P(event), P("P = ", pctGap(val, undefined, [mistake(inner, "Das ist ein inneres Feld. Das Ereignis betrifft nur ein Merkmal – nimm die Randsumme."), mistake(r9(val / 100), "Gib die Wahrscheinlichkeit in Prozent an.")]))],
          `Die Gruppe „${byRow ? rh[idx] : ch[idx]}“ hat 2 innere Felder. Welche Summe am Rand zählt die ganze Gruppe?`, `Randsumme ${byRow ? rh[idx] : ch[idx]}: ${pctS(val)}`, wA),
          hintRetry: `In der ${grp} stehen ${pctS(inner)} und ${pctS(byRow ? v[idx][1] : v[1][idx])}. Addiere beide inneren Felder.` },
        step("Warum darf man den Wert direkt als Wahrscheinlichkeit nehmen?", [{ t: "choice", options: reasons, answer: [reasons.findIndex((r) => r.includes("dieselbe Chance"))] }],
          `Was bedeutet „zufällig ausgewählt“ für die ${x.who.pl}? Warum ist der Anteil von ${pctS(val)} dann die Wahrscheinlichkeit?`, `Bei zufälliger Auswahl hat ${x.who.one.replace(/^eine /, "jede ").replace(/^ein /, "jedes ")} dieselbe Chance – der Anteil ist dann die Laplace-Wahrscheinlichkeit.`, wB),
      ],
    };
  }
  const n = ct ? ct.n : n1;
  const v = full(ct ? ct.inner : ctxTable(rng, [x], n, n, { distinct: true }).inner);
  const k = byRow ? v[idx][2] : v[2][idx];
  const inner = byRow ? v[idx][0] : v[0][idx];
  const fm = wfs(wf([inner, n], "Das ist nur ein inneres Feld. Das Ereignis betrifft die ganze Zeile bzw. Spalte."), wf([k, byRow ? v[1 - idx][2] : v[2][1 - idx]], "Im Nenner stehen alle – nicht die andere Gruppe."));
  const answer = probLine("P = ", k, n, level === 2 ? 1 : undefined, fm);
  const expl = `${byRow ? rh[idx] : ch[idx]}: ${fmt(k)} von ${fmt(n)}, also ${fracChain(k, n)} ${apx(pctOf(k, n))}`;
  const wP = [
    L("Ereignis übersetzen", `${event} Das betrifft nur ein Merkmal: „${byRow ? rh[idx] : ch[idx]}“. Es zählt die ganze ${byRow ? "Zeile" : "Spalte"}, nicht nur ein inneres Feld.`),
    L("Günstige Fälle", `Günstig sind alle, die zu „${byRow ? rh[idx] : ch[idx]}“ gehören: die Summe der ${byRow ? "Zeile" : "Spalte"}.`, [`Günstige: ${fmt(k)}`], [ffC(rh, ch, (r, c) => ((byRow ? r === idx && c === 2 : r === 2 && c === idx) ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
    L("Alle Fälle", `Ausgewählt wird unter allen. Ihre Anzahl steht unten rechts.`, [`Alle: ${fmt(n)}`]),
    L("Bruch bilden", "Wahrscheinlichkeit = günstige Fälle durch alle Fälle. Danach wird gekürzt.", [`P = ${fracChain(k, n)}`]),
    L("In Prozent", "Teile Zähler durch Nenner und schreibe das Ergebnis in Prozent.", [`${fmt(k)} : ${fmt(n)} ${apx(pctOf(k, n))}`]),
  ];
  if (level === 1) {
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v), P(pickLine(x))],
      steps: [{ ...step("Gib die Wahrscheinlichkeit als gekürzten Bruch und in Prozent an.", [P(event), answer],
        byRow
          ? `Günstig sind alle bei den ${x.row.dat[idx]}, ausgewählt wird unter allen ${fmt(n)}. Welche Summe am Rand zählt die Gruppe?`
          : `Günstig sind alle mit „${ch[idx]}“, ausgewählt wird unter allen ${fmt(n)}. Welche Summe am Rand zählt die Gruppe?`, expl, wP),
        hintRetry: `Günstig sind alle in der ${byRow ? "Zeile" : "Spalte"} mit ${fmt(k)}. Teile diese Zahl durch alle ${fmt(n)}.` }],
    };
  }
  // Stufe 2: Tafel muss erst vervollständigt werden (die gesuchte Randsumme fehlt)
  const target: [number, number] = byRow ? [idx, 2] : [2, idx];
  const known = retry(() => { const kn = pickGiven(rng, 2); return kn[target[0]][target[1]] ? null : kn; });
  const first = solve(2, 2, known).steps[0];
  const { content, explanation, worked } = fillTask(v, known, fmt, (val, ms) => ngap(val, { mistakes: ms }), rh, ch);
  return {
    context: x.key,
    intro: [P(x.intro), P(pickLine(x))],
    steps: [
      { ...step("Vervollständige zuerst die Tafel.", [content],
        `In der ${lineNameOf(rh, ch, first)} kennst du ${first.from.map(([i, j]) => fmt(v[i][j])).join(", ")}. Welcher Wert fehlt dort noch?`, explanation, worked),
        hintRetry: retryFill(first, v, fmt, rh, ch) },
      { ...step("Gib die Wahrscheinlichkeit als gekürzten Bruch und in Prozent an.", [P(event), answer],
        `Die Gruppe „${byRow ? rh[idx] : ch[idx]}“ steht als Randsumme in der Tafel. Welche 2 Zahlen bilden den Bruch?`, expl, wP),
        hintRetry: `Im Zähler steht die Randsumme der ${byRow ? "Zeile" : "Spalte"} „${byRow ? rh[idx] : ch[idx]}“, im Nenner die Gesamtzahl unten rechts. Ein inneres Feld zählt hier nicht.` },
    ],
  };
});

// --- vierfeld-wkt-und --------------------------------------------------------

const wktUnd = block("vierfeld-wkt-und", (level, rng) => {
  const { x, n, inner } = ctxTable(rng, CTX, 60, 400, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
  const a = v[i][j];
  const baseM = wfs(wf([v[i][2], n], "Das ist die ganze Zeile. Beide Merkmale zugleich: ein inneres Feld."), wf([v[2][j], n], "Das ist die ganze Spalte. Beide Merkmale zugleich: ein inneres Feld."), wf([a, v[i][2]], "Im Nenner stehen alle, nicht nur eine Gruppe."), wf([a, v[2][j]], "Im Nenner stehen alle, nicht nur eine Gruppe."));
  const wU = [
    L("Beide Merkmale zugleich", `Gesucht ist, dass beides auf dieselbe Person zutrifft: „${rh[i]}“ und „${ch[j]}“. Dafür gibt es genau ein inneres Feld in der Tafel.`, [`Günstige: ${rh[i]} / ${ch[j]} = ${fmt(a)}`], [ffC(rh, ch, (r, c) => (r === i && c === j ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
    L("Alle Fälle", "Ausgewählt wird unter allen. Ihre Anzahl steht unten rechts.", [`Alle: ${fmt(n)}`]),
    L("Bruch bilden", "Wahrscheinlichkeit = günstige Fälle durch alle Fälle. Danach wird gekürzt.", [`P = ${fracChain(a, n)}`]),
    L("In Prozent", "Teile Zähler durch Nenner und schreibe das Ergebnis in Prozent.", [`${fmt(a)} : ${fmt(n)} ${apx(pctOf(a, n))}`]),
    L("Nicht die ganze Zeile", `Die Summe der Zeile „${rh[i]}“ (${fmt(v[i][2])}) oder der Spalte „${ch[j]}“ (${fmt(v[2][j])}) wäre zu viel: Dort steckt jeweils nur eins der beiden Merkmale.`),
  ];
  if (level <= 2) {
    const tafel = level === 1 ? ffC(rh, ch, (r, c) => (r === i && c === j ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])])) : ffShow(rh, ch, v);
    return {
      context: x.key,
      intro: [P(x.intro), tafel, P(pickLine(x))],
      steps: [{ ...step(level === 1 ? "Gib die Wahrscheinlichkeit für das fett markierte Feld als gekürzten Bruch und in Prozent an." : "Gib die Wahrscheinlichkeit als gekürzten Bruch und in Prozent an.",
        [P(level === 1 ? `Das Feld bedeutet: ${evAnd(x, i, j)}` : evAnd(x, i, j)), probLine("P = ", a, n, 1, baseM, [mistake(pctOf(v[i][2], n), "Das ist die ganze Zeile – gesucht ist ein inneres Feld.")])],
        level === 1
          ? `Das fette Feld zählt ${fmt(a)} Fälle mit 2 Merkmalen zugleich. Welche Zahl unten rechts steht für alle Fälle?`
          : `Gesucht sind Fälle mit „${rh[i]}“ und „${ch[j]}“ zugleich. In welchem der 4 inneren Felder stehen sie?`,
        `${rh[i]} / ${ch[j]}: ${fracChain(a, n)} ${apx(pctOf(a, n))}`, wU),
        hintRetry: `Beides zugleich trifft nur im Feld „${rh[i]} / ${ch[j]}“ zu: ${fmt(a)}. Teile diese Zahl durch alle ${fmt(n)}.` }],
    };
  }
  const orKind = rng() < 0.5;
  let text: string, k: number, expl: string;
  const extra: { num: Mistake[]; den: Mistake[] }[] = [];
  if (orKind) {
    const b = v[1 - i][1 - j];
    k = a + b;
    text = `${x.who.Sg} ist ${x.row.sg[i]} und ${andCol(x.col, j, false)} – oder ${x.who.pron} ist ${x.row.sg[1 - i]} und ${andCol(x.col, 1 - j, false)}.`;
    extra.push(wf([a, n], "Das ist nur einer der beiden Fälle. Bei „oder“ zählen beide Felder."), wf([b, n], "Das ist nur einer der beiden Fälle. Bei „oder“ zählen beide Felder."));
    expl = `${fmt(a)} + ${fmt(b)} = ${fmt(k)}; ${fracChain(k, n)} ${apx(pctOf(k, n))}`;
  } else {
    k = n - a;
    text = `Gesucht ist das Gegenteil von: ${evAnd(x, i, j)}`;
    extra.push(wf([a, n], "Das ist die Wahrscheinlichkeit für beides zugleich. Gesucht ist das Gegenereignis."), wf([n - v[i][2], n], "Es reicht nicht, eine ganze Zeile wegzulassen – nur das eine innere Feld fällt weg."), wf([n - v[2][j], n], "Es reicht nicht, eine ganze Spalte wegzulassen – nur das eine innere Feld fällt weg."));
    expl = `Gegenereignis (beides zugleich): ${fmt(a)}. Also ${fmt(n)} − ${fmt(a)} = ${fmt(k)}; ${fracChain(k, n)} ${apx(pctOf(k, n))}`;
  }
  const b2 = v[1 - i][1 - j];
  const wU3 = [
    ...(orKind
      ? [
        L("Zwei Fälle", `Das Ereignis hat zwei Fälle: „${rh[i]} / ${ch[j]}“ (${fmt(a)}) oder „${rh[1 - i]} / ${ch[1 - j]}“ (${fmt(b2)}). Bei „oder“ gehören beide Felder dazu.`, [`Fall 1: ${fmt(a)}`, `Fall 2: ${fmt(b2)}`], [ffC(rh, ch, (r, c) => ((r === i && c === j) || (r === 1 - i && c === 1 - j) ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
        L("Addieren", "Die Felder überschneiden sich nicht. Darum addierst du die Anzahlen.", [`${fmt(a)} + ${fmt(b2)} = ${fmt(k)}`]),
      ]
      : [
        L("Gegenereignis", `Das Gegenteil von „beides zugleich“ sind alle übrigen Fälle. Beides zugleich trifft nur im Feld „${rh[i]} / ${ch[j]}“ zu: ${fmt(a)}.`, [`Beides zugleich: ${fmt(a)}`], [ffC(rh, ch, (r, c) => (r === i && c === j ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
        L("Abziehen", "Von allen Fällen nimmst du die Fälle weg, auf die beides zutrifft.", [`${fmt(n)} − ${fmt(a)} = ${fmt(k)}`]),
      ]),
    L("Alle Fälle", "Ausgewählt wird unter allen. Ihre Anzahl steht unten rechts.", [`Alle: ${fmt(n)}`]),
    L("Bruch und Prozent", "Wahrscheinlichkeit = günstige Fälle durch alle Fälle. Danach kürzt du und rechnest in Prozent um.", [`P = ${fracChain(k, n)}`, `${fmt(k)} : ${fmt(n)} ${apx(pctOf(k, n))}`]),
  ];
  return {
    context: x.key,
    intro: [P(x.intro), ffShow(rh, ch, v), P(pickLine(x))],
    steps: [{ ...step("Gib die Wahrscheinlichkeit als gekürzten Bruch und in Prozent an.", [P(text), probLine("P = ", k, n, 1, wfs(...extra), orKind
      ? [mistake(pctOf(a, n), "Das ist nur einer der beiden Fälle. Bei „oder“ zählen beide Felder."), mistake(pctOf(v[1 - i][1 - j], n), "Das ist nur einer der beiden Fälle. Bei „oder“ zählen beide Felder.")]
      : [mistake(pctOf(a, n), "Das ist die Wahrscheinlichkeit für beides zugleich. Gesucht ist das Gegenereignis."), mistake(pctOf(n - v[i][2], n), "Es reicht nicht, eine ganze Zeile wegzulassen – nur das eine innere Feld fällt weg."), mistake(pctOf(n - v[2][j], n), "Es reicht nicht, eine ganze Spalte wegzulassen – nur das eine innere Feld fällt weg.")])],
      orKind
        ? `Die Tafel zeigt ${fmt(n)} Fälle. Das Ereignis hat 2 Fälle: Welche 2 Zahlen gehören in den Zähler, und was steht im Nenner?`
        : `Gesucht ist das Gegenteil von „${rh[i]} / ${ch[j]}“. Welche 3 inneren Felder bleiben dann übrig?`, expl, wU3),
      hintRetry: orKind
        ? `Bei „oder“ zählen beide Felder: ${fmt(a)} und ${fmt(b2)}. Addiere sie zuerst.`
        : `Beides zugleich trifft nur im Feld „${rh[i]} / ${ch[j]}“ zu: ${fmt(a)}. Ziehe diese Zahl von allen ${fmt(n)} ab.` }],
  };
});

// --- vierfeld-wkt-bedingt -------------------------------------------------

const wktBedingt = block("vierfeld-wkt-bedingt", (level, rng) => {
  const { x, n, inner } = ctxTable(rng, CTX, 60, 400, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
  const a = v[i][j], ri = v[i][2], sj = v[2][j];
  const intro = [P(x.intro), ffShow(rh, ch, v), P(pickLine(x))];
  const condRow = { known: evRow(x, i), ask: askCol(x, j), den: ri, other: sj, name: rh[i] };
  const condCol = { known: evCol(x, j), ask: askRow(x, i), den: sj, other: ri, name: ch[j] };
  const frac = (c: typeof condRow) => P("P = ", fgap([a, c.den], wfs(wf([a, n], `Man weiß schon mehr: Nicht mehr alle ${fmt(n)} zählen, nur die Gruppe „${c.name}“.`), wf([a, c.other], "Das ist die falsche Gruppe im Nenner – welche Gruppe ist bekannt?"), wf([c.den, a], "Zähler und Nenner vertauscht."))));
  const expl = (c: typeof condRow) => `Bezugsgruppe „${c.name}“ (${fmt(c.den)}), davon ${fmt(a)}: ${fracChain(a, c.den)}`;
  const wFrac = (c: typeof condRow, pre = ""): WorkedLine[] => [
    L(`${pre}Neues Ganzes`, `Man weiß schon: ${c.known} Damit kommen nur noch die ${fmt(c.den)} aus der Gruppe „${c.name}“ in Frage. Sie sind jetzt das Ganze – nicht mehr alle ${fmt(n)}.`, [`Ganzes: ${fmt(c.den)}`]),
    L(`${pre}Günstige Fälle`, `Von diesen ${fmt(c.den)} suchst du die, auf die auch das Gefragte zutrifft. Das ist das innere Feld „${rh[i]} / ${ch[j]}“.`, [`Günstige: ${fmt(a)}`], [ffC(rh, ch, (r, cc) => (r === i && cc === j ? [{ bold: fmt(v[r][cc]) }] : [fmt(v[r][cc])]))]),
    L(`${pre}Bruch bilden`, "Wahrscheinlichkeit = günstige Fälle durch das neue Ganze. Danach wird gekürzt.", [`P = ${fracChain(a, c.den)}`]),
  ];
  if (level <= 2) {
    const c = rng() < 0.5 ? condRow : condCol;
    const question = [P(`Man weiß schon: ${c.known}`), P(c.ask)];
    if (level === 2) {
      return { context: x.key, intro, steps: [{ ...step("Gib die Wahrscheinlichkeit als gekürzten Bruch an.", [...question, frac(c)],
        `Du weißt schon: ${c.known} Welche Randsumme ist dann das Ganze, wenn nicht mehr alle ${fmt(n)} in Frage kommen?`, expl(c), wFrac(c)),
        hintRetry: `Das neue Ganze ist die Randsumme der ${c === condRow ? "Zeile" : "Spalte"} „${c.name}“, nicht mehr alle ${fmt(n)}. Im Zähler steht das innere Feld „${rh[i]} / ${ch[j]}“.` }] };
    }
    const groups = [groupRow(x, 0), groupRow(x, 1), groupCol(x, 0), groupCol(x, 1), groupAll(x)].map(cap);
    const right = c === condRow ? groups[i] : groups[2 + j];
    const opts = shuffle(rng, groups);
    const asked = c === condRow ? groups[2 + j] : groups[i];
    const gm = opts.filter((o) => o !== right).map((o) => ({
      option: opts.indexOf(o),
      message: o === cap(groupAll(x)) ? `Man weiß schon etwas über ${sgLow(x)} – es kommen nicht mehr alle in Frage.` : o === asked ? "Danach wird gefragt. Die Bezugsgruppe ist das, was man schon weiß." : `Das weiß man nicht über ${sgLow(x)}.`,
    }));
    return {
      context: x.key, intro,
      steps: [
        step("Wähle die Bezugsgruppe: Wer kommt jetzt noch in Frage?", [...question, { t: "choice", options: opts, answer: [opts.indexOf(right)], mistakes: gm }],
          `Du weißt schon: ${c.known} Welche der 4 Gruppen am Rand kommt damit noch in Frage?`, `Bezugsgruppe: ${right}`, [
            L("Was man schon weiß", `Man weiß schon: ${c.known} Das ist die Bedingung.`),
            L("Wer kommt noch in Frage?", `Nur die Gruppe, auf die die Bedingung zutrifft, kommt noch in Frage. Alle anderen scheiden aus. Das sind ${right.charAt(0).toLowerCase() + right.slice(1)}: ${fmt(c.den)}.`, [`Neues Ganzes: ${fmt(c.den)}`]),
            L("Nicht die Frage", `Das Gefragte (${asked.charAt(0).toLowerCase() + asked.slice(1)}) ist nicht die Bezugsgruppe. Es bestimmt nur den Zähler. Auch „alle“ ist falsch, denn man weiß schon mehr.`),
          ]),
        { ...step("Gib die Wahrscheinlichkeit als gekürzten Bruch an.", [P(c.ask), frac(c)],
          `Im Nenner steht das neue Ganze, nicht alle ${fmt(n)}. Welches 1 innere Feld gehört in den Zähler?`, expl(c), wFrac(c)),
          hintRetry: `Das neue Ganze ist die Randsumme der ${c === condRow ? "Zeile" : "Spalte"} „${c.name}“, nicht mehr alle ${fmt(n)}. Im Zähler steht das innere Feld „${rh[i]} / ${ch[j]}“.` },
      ],
    };
  }
  return {
    context: x.key, intro,
    steps: [{ ...step("Beantworte beide Fragen als gekürzten Bruch.", [
      P(`1. Man weiß schon: ${condRow.known} ${condRow.ask}`), frac(condRow),
      P(`2. Man weiß schon: ${condCol.known} ${condCol.ask}`), frac(condCol),
    ], `Beide Fragen treffen dasselbe innere Feld, aber nicht alle ${fmt(n)} sind jeweils das Ganze. Welche 2 Gruppen sind es?`, `1. ${expl(condRow)} · 2. ${expl(condCol)}`, [
      ...wFrac(condRow, "Frage 1: "),
      ...wFrac(condCol, "Frage 2: "),
      L("Vergleich", `Beide Male steht ${fmt(a)} im Zähler. Der Nenner ist verschieden (${fmt(condRow.den)} bzw. ${fmt(condCol.den)}), weil das, was man schon weiß, verschieden ist. Darum unterscheiden sich die Ergebnisse.`),
    ]),
      hintRetry: `In Frage 1 ist die Randsumme der Zeile „${condRow.name}“ das Ganze. Im Zähler steht das innere Feld „${rh[i]} / ${ch[j]}“.` }],
  };
});

// --- vierfeld-wkt-ereignis-zuordnen -------------------------------------------

const zuordnen = block("vierfeld-wkt-ereignis-zuordnen", (level, rng) => {
  return retry(() => {
    const { x, n, inner } = ctxTable(rng, CTX, 40, level === 3 ? 240 : 300, { distinct: true });
    const { rh, ch } = heads(x);
    const v = full(inner);
    const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
    const a = v[i][j], ri = v[i][2], sj = v[2][j];
    const items: [number, number, string][] = level === 1
      ? [[a, n, cardAnd(x, i, j)], [ri, n, cardRow(x, i)], [v[2][1 - j], n, cardCol(x, 1 - j)]]
      : [[a, n, cardAnd(x, i, j)], [a, ri, cardRowCond(x, i, j)], [a, sj, cardColCond(x, i, j)], [ri, n, cardRow(x, i)]];
    const extra = level === 1 ? cardAnd(x, 1 - i, 1 - j) : cardRowCond(x, 1 - i, j);
    const label = ([k, d]: [number, number, string]) => (level === 3 ? fracS(k, d) : `${k}/${d}`);
    const labels = items.map(label);
    if (new Set(labels).size !== labels.length) return null;
    if (level === 3 && items.filter(([k, d]) => gcd(k, d) > 1).length < 2) return null;
    const desc = (kind: "in" | "row" | "col", den: "alle" | "row" | "col") => ({
      num: kind === "in" ? `das innere Feld „${rh[i]} / ${ch[j]}“` : kind === "row" ? `die Summe der Zeile „${rh[i]}“` : `die Summe der Spalte „${ch[1 - j]}“`,
      den: den === "alle" ? `alle ${fmt(n)}` : den === "row" ? `die Zeile „${rh[i]}“` : `die Spalte „${ch[j]}“`,
    });
    const descs = level === 1 ? [desc("in", "alle"), desc("row", "alle"), desc("col", "alle")] : [desc("in", "alle"), desc("in", "row"), desc("in", "col"), desc("row", "alle")];
    const workedZ: WorkedLine[] = [
      ...items.map((it, idx) => L(`Bruch ${labels[idx]}`, `${level === 3 && labels[idx] !== `${it[0]}/${it[1]}` ? `Der Bruch ist gekürzt. Erweitere ihn zurück, bis Zahlen aus der Tafel entstehen: ${labels[idx]} = ${it[0]}/${it[1]}. ` : ""}Zähler ${it[0]}: ${descs[idx].num}. Nenner ${it[1]}: ${descs[idx].den}. Das passt zu: „${it[2]}“`,
        level === 3 && labels[idx] !== `${it[0]}/${it[1]}` ? [`${labels[idx]} = ${it[0]}/${it[1]}`] : undefined)),
      L("Übrig bleibt", `„${extra}“ gehört zu keinem der Brüche. Dafür gäbe es einen anderen Zähler oder Nenner.`),
    ];
    const left = shuffle(rng, labels);
    const right = shuffle(rng, [...items.map((it) => it[2]), extra]);
    const answer = left.map((l) => right.indexOf(items[labels.indexOf(l)][2]));
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v)],
      steps: [step("Ordne jedem Bruch das passende Ereignis zu. Ein Ereignis bleibt übrig.", [{ t: "match", left, right, answer }],
        level === 3
          ? `Die Brüche sind gekürzt. Erweitere sie: Mit welcher Zahl kommst du im Nenner auf ${fmt(n)} oder eine Randsumme?`
          : `Beginne beim Nenner: Steht dort eine Zeilensumme, eine Spaltensumme oder alle ${fmt(n)} Fälle?`,
        items.map((it) => `${label(it)}${level === 3 && label(it) !== `${it[0]}/${it[1]}` ? ` = ${it[0]}/${it[1]}` : ""}: ${it[2]}`).join(" · "), workedZ)],
    } as Draft;
  });
});

// --- vierfeld-wkt-vergleichen ---------------------------------------------------

const CLAIM: Record<string, { text: string; x: number; y: number }> = {
  grippe: { text: "„Die Impfung halbiert das Risiko, an Grippe zu erkranken.“", x: 1, y: 0 },
  schrauben: { text: "„Maschine B halbiert den Anteil fehlerhafter Schrauben.“", x: 0, y: 1 },
  sportfest: { text: "„Das Zusatztraining verdoppelt die Chance auf eine Urkunde.“", x: 0, y: 1 },
  lernapp: { text: "„Mit der App ist die Chance zu bestehen doppelt so groß.“", x: 0, y: 1 },
  tomaten: { text: "„Der Dünger verdoppelt die Chance auf Früchte.“", x: 0, y: 1 },
};

/** plausible Anteile (in %) für Spalte 0 je Gruppe; cap = größter noch plausibler Anteil */
const RATE: Record<string, { r: [[number, number], [number, number]]; cap: number; half: [number, number] }> = {
  grippe: { r: [[4, 15], [12, 30]], cap: 35, half: [5, 15] },
  schrauben: { r: [[2, 10], [2, 10]], cap: 15, half: [2, 6] },
  sportfest: { r: [[35, 70], [15, 45]], cap: 90, half: [15, 35] },
  lernapp: { r: [[45, 85], [45, 85]], cap: 95, half: [30, 45] },
  tomaten: { r: [[60, 95], [40, 75]], cap: 95, half: [30, 45] },
  tablet: { r: [[35, 70], [60, 95]], cap: 95, half: [50, 70] },
  frühstück: { r: [[55, 90], [55, 90]], cap: 95, half: [55, 75] },
};

const COMPARE_POOL = [...COMPARE_KEYS, "tablet", "frühstück"];

const vergleichen = block("vierfeld-wkt-vergleichen", (level, rng) => {
  const x = ctxByKey(pick(rng, level === 3 ? ["sportfest", "lernapp", "tomaten"] : COMPARE_POOL));
  const rate = RATE[x.key];
  const { rh, ch } = heads(x);
  const shareLine = (i: number, k: number, n: number, others: number[]) =>
    P(`Anteil unter den ${x.row.dat[i]}: `, pctGap(pctOf(k, n), 1, [mistake(k, "Das ist die Anzahl. Teile durch die Größe der Gruppe."), ...others.map((o) => mistake(pctOf(k, o), "Teile durch die Größe dieser Gruppe, nicht durch alle."))]));
  const what = `Anteil derer, die ${colSub(x.col, 0)}`;
  if (level <= 2) {
    const claim = level === 2 && rng() < 0.5 ? CLAIM[x.key] : null;
    const { n0, n1, k0, k1 } = retry(() => {
      if (claim) {
        const ry = randInt(rng, rate.half[0], rate.half[1]);
        const truth = rng() < 0.5;
        const ns = [randInt(rng, 2, 16) * 25, randInt(rng, 2, 16) * 25];
        if (ns[0] === ns[1]) return null;
        const k: number[] = [0, 0];
        if (truth) { k[claim.x] = (2 * ry * ns[claim.x]) / 100; k[claim.y] = (ry * ns[claim.y]) / 100; }
        else { k[claim.y] = (ry * ns[claim.y]) / 100; k[claim.x] = 2 * k[claim.y]; }
        if (!k.every((z, idx) => Number.isInteger(z) && z > 0 && z < ns[idx] && (100 * z) / ns[idx] <= rate.cap)) return null;
        const r = [k[0] / ns[0], k[1] / ns[1]];
        if (!truth && Math.abs(r[claim.x] - 2 * r[claim.y]) < 0.02) return null;
        if (!(r[claim.x] > r[claim.y])) return null;
        if (![0, 1].every((idx) => roundSafe(pctOf(k[idx], ns[idx]), 1))) return null;
        return { n0: ns[0], n1: ns[1], k0: k[0], k1: k[1] };
      }
      const n0 = level === 1 ? pick(rng, [40, 50, 60, 80, 100, 120, 150, 200]) : randInt(rng, 6, 30) * 10;
      const n1 = level === 1 ? n0 : randInt(rng, 3, 30) * 10;
      if (level === 2 && Math.max(n0, n1) < 2 * Math.min(n0, n1)) return null;
      const kr = (nn: number, [lo, hi]: [number, number]) => randInt(rng, Math.max(1, Math.ceil((nn * lo) / 100)), Math.floor((nn * hi) / 100));
      const k0 = kr(n0, rate.r[0]), k1 = kr(n1, rate.r[1]);
      const d = k0 / n0 - k1 / n1;
      if (Math.abs(d) < 0.03 || k0 < 1 || k1 < 1) return null;
      if (level === 2 && (k0 > k1) === (d > 0)) return null; // absolute Zahlen täuschen
      if (!roundSafe(pctOf(k0, n0), 1) || !roundSafe(pctOf(k1, n1), 1)) return null;
      return { n0, n1, k0, k1 };
    });
    const inner = [[k0, n0 - k0], [k1, n1 - k1]];
    const v = full(inner);
    const n = v[2][2];
    const intro = [P(x.intro), ffShow(rh, ch, v)];
    const r0 = pctOf(k0, n0), r1 = pctOf(k1, n1);
    const wS1 = [
      L("Eigene Gruppe", `Verglichen werden zwei Gruppen. Jeder Anteil bezieht sich auf die Größe der eigenen Gruppe: ${fmt(n0)} bei „${rh[0]}“ und ${fmt(n1)} bei „${rh[1]}“. Teile also nicht durch alle ${fmt(n)}.`, [`${rh[0]}: ${fmt(k0)} von ${fmt(n0)}`, `${rh[1]}: ${fmt(k1)} von ${fmt(n1)}`]),
      L("Anteile berechnen", `Teile die Anzahl durch die Größe der eigenen Gruppe. Das Ergebnis schreibst du in Prozent (gerundet auf Zehntel).`, [`${fmt(k0)} : ${fmt(n0)} ${apx(r0)}`, `${fmt(k1)} : ${fmt(n1)} ${apx(r1)}`]),
      L("Tafel", "Die beiden Zeilen der Tafel noch einmal zum Vergleichen.", undefined, [ffShow(rh, ch, v)]),
    ];
    const step1 = { ...step(`Berechne in beiden Gruppen den ${what}.`, [shareLine(0, k0, n0, [n]), shareLine(1, k1, n1, [n])],
      `Die Gruppe „${rh[0]}“ hat ${fmt(n0)} Fälle, „${rh[1]}“ hat ${fmt(n1)}. Warum darfst du nicht durch alle ${fmt(n)} teilen?`, `${fmt(k0)} : ${fmt(n0)} ${apx(pctOf(k0, n0))}; ${fmt(k1)} : ${fmt(n1)} ${apx(pctOf(k1, n1))}`, wS1),
      hintRetry: `In der Gruppe „${rh[0]}“ teilst du ${fmt(k0)} durch ${fmt(n0)}. Bei „${rh[1]}“ teilst du ${fmt(k1)} durch ${fmt(n1)}.` };
    if (claim) {
      const r = [k0 / n0, k1 / n1];
      const truth = Math.abs(r[claim.x] - 2 * r[claim.y]) < 1e-9;
      const opts = ["Die Aussage stimmt: Der eine Anteil ist genau doppelt so groß wie der andere.", "Die Aussage stimmt nicht: Nur die Anzahlen stehen im Verhältnis 2 : 1, die Anteile nicht."];
      return {
        context: x.key, intro: [...intro, P(`Eine Werbung behauptet: ${claim.text}`)],
        steps: [step1, step("Prüfe die Aussage mit den Anteilen.", [{ t: "choice", options: opts, answer: [truth ? 0 : 1], mistakes: truth ? [] : [{ option: 0, message: "Vergleiche die Anteile, nicht die Anzahlen – die Gruppen sind verschieden groß." }] }],
          `Die Gruppen sind verschieden groß (${fmt(n0)} und ${fmt(n1)}). Reicht der Vergleich der Anzahlen ${fmt(k0)} und ${fmt(k1)} für die Aussage?`, `${pctS(roundTo(pctOf(k0, n0), 1))} und ${pctS(roundTo(pctOf(k1, n1), 1))}: ${truth ? "genau das Doppelte" : "nicht das Doppelte"}.`, [
            L("Behauptung prüfen", `Die Werbung behauptet: ${claim.text} Das bedeutet: Der eine Anteil ist genau doppelt so groß wie der andere.`),
            L("Verdoppeln und vergleichen", `Verdopple den kleineren Anteil und vergleiche mit dem größeren.`, [`2 · ${pctS(roundTo(Math.min(r0, r1), 1))} = ${pctS(roundTo(2 * Math.min(r0, r1), 1))}`, `Größerer Anteil: ${pctS(roundTo(Math.max(r0, r1), 1))} ${truth ? "=" : "≠"} ${pctS(roundTo(2 * Math.min(r0, r1), 1))}`]),
            L("Anzahlen täuschen", `Die Gruppen sind verschieden groß. Vergleichst du nur die Anzahlen (${fmt(k0)} und ${fmt(k1)}), kann das Verhältnis 2 : 1 sein, ohne dass es die Anteile sind. Entscheidend sind die Anteile.`),
            L("Ergebnis", truth ? "Die Aussage stimmt: Der eine Anteil ist genau doppelt so groß wie der andere." : "Die Aussage stimmt nicht: Die Anteile stehen nicht im Verhältnis 2 : 1."),
          ])],
      };
    }
    const big = k0 / n0 > k1 / n1 ? 0 : 1;
    const opts = level === 1
      ? [`Unter den ${x.row.dat[0]}`, `Unter den ${x.row.dat[1]}`, "In beiden Gruppen gleich"]
      : [`Unter den ${x.row.dat[big]}, weil der Anteil dort größer ist.`, `Unter den ${x.row.dat[1 - big]}, weil es dort mehr sind.`, "Man kann es nicht vergleichen, weil die Gruppen verschieden groß sind."];
    const answer = level === 1 ? big : 0;
    const shuffled = level === 1 ? opts : shuffle(rng, opts);
    return {
      context: x.key, intro,
      steps: [step1, step(`In welcher Gruppe ist der ${what}, größer?`, [{ t: "choice", options: shuffled, answer: [shuffled.indexOf(opts[answer])], mistakes: level === 2 ? [{ option: shuffled.indexOf(opts[1]), message: "Die Anzahl ist größer, aber die Gruppe auch. Vergleiche die Anteile." }, { option: shuffled.indexOf(opts[2]), message: "Gerade dafür gibt es Anteile: Sie machen verschieden große Gruppen vergleichbar." }] : [] }],
        `Die Prozentwerte aus dem ersten Schritt entscheiden, nicht die Anzahlen ${fmt(k0)} und ${fmt(k1)}. Welcher ist größer?`, `Größer ist der Anteil unter den ${x.row.dat[big]}.`, [
          L("Anteile nebeneinander", "Schreibe die beiden Anteile aus dem ersten Schritt untereinander.", [`${rh[0]}: ${pctS(roundTo(r0, 1))}`, `${rh[1]}: ${pctS(roundTo(r1, 1))}`]),
          ...(level === 2 ? [L("Anzahl ist nicht Anteil", `Bei „${rh[k0 > k1 ? 0 : 1]}“ sind es zwar mehr (${fmt(Math.max(k0, k1))} gegen ${fmt(Math.min(k0, k1))}), aber die Gruppe ist auch ${(k0 > k1 ? n0 > n1 : n1 > n0) ? "größer" : "anders groß"}: ${fmt(k0 > k1 ? n0 : n1)} gegen ${fmt(k0 > k1 ? n1 : n0)}. Vergleichbar sind nur die Anteile.`)] : []),
          L("Größeren wählen", `Der größere Prozentwert gehört zu „${rh[big]}“.`, [`${pctS(roundTo(Math.max(r0, r1), 1))} > ${pctS(roundTo(Math.min(r0, r1), 1))}`]),
          L("Ergebnis", `Der ${what}, ist unter den ${x.row.dat[big]} größer.`),
        ])],
    };
  }
  // Stufe 3: Simpson-Effekt – in jeder Teilgruppe hat Gruppe 0 den größeren Anteil, insgesamt Gruppe 1
  const sub = x.alt.heads;
  const d = retry(() => {
    const eB = randInt(rng, 11, 17) * 5, eA = eB + randInt(rng, 1, 2) * 5;
    const hB = randInt(rng, 3, 8) * 5, hA = hB + randInt(rng, 1, 2) * 5;
    if (eA > 95) return null;
    const nAe = pick(rng, [20, 40]), nAh = randInt(rng, 4, 8) * 20, nBe = randInt(rng, 4, 8) * 20, nBh = pick(rng, [20, 40]);
    const k = { Ae: (eA * nAe) / 100, Ah: (hA * nAh) / 100, Be: (eB * nBe) / 100, Bh: (hB * nBh) / 100 };
    const totA = (k.Ae + k.Ah) / (nAe + nAh), totB = (k.Be + k.Bh) / (nBe + nBh);
    if (totB - totA < 0.08) return null;
    if (![pctOf(k.Ae + k.Ah, nAe + nAh), pctOf(k.Be + k.Bh, nBe + nBh)].every((p) => roundSafe(p, 1))) return null;
    return { nAe, nAh, nBe, nBh, k };
  });
  const easyFirst = rng() < 0.5;
  const tabs = [
    { name: sub[0], inner: [[d.k.Ae, d.nAe - d.k.Ae], [d.k.Be, d.nBe - d.k.Be]] },
    { name: sub[1], inner: [[d.k.Ah, d.nAh - d.k.Ah], [d.k.Bh, d.nBh - d.k.Bh]] },
  ];
  if (!easyFirst) tabs.reverse();
  const tot = full([[d.k.Ae + d.k.Ah, d.nAe + d.nAh - d.k.Ae - d.k.Ah], [d.k.Be + d.k.Bh, d.nBe + d.nBh - d.k.Be - d.k.Bh]]);
  const simpsonRight = `Die ${x.row.gen[0]} kommen vor allem in der Teilgruppe mit dem kleinen Anteil vor, die ${x.row.gen[1]} vor allem in der mit dem großen.`;
  const opts = shuffle(rng, [
    simpsonRight,
    `In beiden Teilgruppen haben die ${x.row.gen[1]} den kleineren Anteil – insgesamt muss also falsch gezählt worden sein.`,
    "Beim Zusammenfassen werden die Prozentwerte beider Teilgruppen addiert; dadurch dreht sich der Vergleich um.",
    `Die ${x.row.gen[0]} sind insgesamt mehr, deshalb wird ihr Anteil beim Zusammenfassen automatisch kleiner.`,
  ]);
  const rt = (kk: number, nn: number) => pctOf(kk, nn);
  const wV1 = [
    L(`Teilgruppe „${sub[0]}“`, "Teile in jeder Zeile die Anzahl durch die Größe der Zeile (die Summe der Zeile).", [`${rh[0]}: ${fmt(d.k.Ae)} : ${fmt(d.nAe)} ${apx(rt(d.k.Ae, d.nAe))}`, `${rh[1]}: ${fmt(d.k.Be)} : ${fmt(d.nBe)} ${apx(rt(d.k.Be, d.nBe))}`]),
    L(`Teilgruppe „${sub[1]}“`, "Genauso in der zweiten Tafel.", [`${rh[0]}: ${fmt(d.k.Ah)} : ${fmt(d.nAh)} ${apx(rt(d.k.Ah, d.nAh))}`, `${rh[1]}: ${fmt(d.k.Bh)} : ${fmt(d.nBh)} ${apx(rt(d.k.Bh, d.nBh))}`]),
    L("Vergleich", `In beiden Teilgruppen ist der Anteil bei „${rh[0]}“ größer als bei „${rh[1]}“.`),
  ];
  const wV2 = [
    L("Anzahlen addieren", "Zusammenfassen heißt: Die Anzahlen der beiden Tafeln werden addiert – nicht die Prozentwerte.", [
      `${rh[0]}, ${what.replace("Anteil derer, ", "")}: ${fmt(d.k.Ae)} + ${fmt(d.k.Ah)} = ${fmt(tot[0][0])}`, `${rh[0]}, alle: ${fmt(d.nAe)} + ${fmt(d.nAh)} = ${fmt(tot[0][2])}`,
      `${rh[1]}, ${what.replace("Anteil derer, ", "")}: ${fmt(d.k.Be)} + ${fmt(d.k.Bh)} = ${fmt(tot[1][0])}`, `${rh[1]}, alle: ${fmt(d.nBe)} + ${fmt(d.nBh)} = ${fmt(tot[1][2])}`]),
    L("Anteile berechnen", "Teile wieder durch die Größe der Gruppe.", [`${rh[0]}: ${fmt(tot[0][0])} : ${fmt(tot[0][2])} ${apx(pctOf(tot[0][0], tot[0][2]))}`, `${rh[1]}: ${fmt(tot[1][0])} : ${fmt(tot[1][2])} ${apx(pctOf(tot[1][0], tot[1][2]))}`]),
    L("Ergebnis", `Insgesamt ist der Anteil bei „${rh[1]}“ größer – obwohl er in jeder Teilgruppe kleiner war.`),
  ];
  const wV3 = [
    L("Wo liegen die Gruppen?", "Schau, wie sich die beiden Gruppen auf die Teilgruppen verteilen.", [`${rh[0]}: ${fmt(d.nAe)} in „${sub[0]}“, ${fmt(d.nAh)} in „${sub[1]}“`, `${rh[1]}: ${fmt(d.nBe)} in „${sub[0]}“, ${fmt(d.nBh)} in „${sub[1]}“`]),
    L("Hohe und niedrige Anteile", `In der Teilgruppe „${sub[0]}“ sind die Anteile bei beiden Gruppen hoch, in „${sub[1]}“ niedrig. Die ${x.row.gen[0]} liegen überwiegend in der Teilgruppe mit den niedrigen Anteilen, die ${x.row.gen[1]} überwiegend in der mit den hohen.`),
    L("Folge", "Beim Zusammenfassen zählt jede Teilgruppe so oft, wie sie Fälle hat. Darum bestimmt die ungleiche Verteilung das Gesamtergebnis und kehrt den Vergleich um."),
  ];
  const shareRow = (i: number, k: number, nn: number) => P(`${x.row.heads[i]}: `, pctGap(pctOf(k, nn), 1, [mistake(k, "Das ist die Anzahl – teile durch die Größe der Gruppe.")]));
  return {
    context: x.key,
    intro: [P(`${x.intro} Die Daten wurden nach „${sub[0]}“ und „${sub[1]}“ getrennt ausgewertet.`), ...tabs.flatMap((t) => [P({ bold: t.name }), ffShow(rh, ch, full(t.inner))])],
    steps: [
      { ...step(`Berechne in beiden Teilgruppen für ${rh[0]} und ${rh[1]} den ${what}.`, tabs.flatMap((t) => [P({ bold: t.name }), shareRow(0, t.inner[0][0], t.inner[0][0] + t.inner[0][1]), shareRow(1, t.inner[1][0], t.inner[1][0] + t.inner[1][1])]),
        `Was ist in jeder der 2 Zeilen das Ganze? Welchen Anteil hat „${rh[0]}“ in der Tafel „${tabs[0].name}“?`, tabs.map((t) => `${t.name}: ${pctS(pctOf(t.inner[0][0], t.inner[0][0] + t.inner[0][1]))} gegen ${pctS(pctOf(t.inner[1][0], t.inner[1][0] + t.inner[1][1]))}`).join("; "), wV1),
        hintRetry: `In der Tafel „${tabs[0].name}“ teilst du für „${rh[0]}“ ${fmt(tabs[0].inner[0][0])} durch ${fmt(tabs[0].inner[0][0] + tabs[0].inner[0][1])}. Bei „${rh[1]}“ teilst du ${fmt(tabs[0].inner[1][0])} durch ${fmt(tabs[0].inner[1][0] + tabs[0].inner[1][1])}.` },
      { ...step(`Fasse beide Teilgruppen zusammen und berechne insgesamt den ${what}.`, [shareRow(0, tot[0][0], tot[0][2]), shareRow(1, tot[1][0], tot[1][2])],
        `Fasse die 2 Tafeln zusammen. Welche Anzahlen der Gruppe „${rh[0]}“ addierst du?`, `${rh[0]}: ${fmt(tot[0][0])} von ${fmt(tot[0][2])} ${apx(pctOf(tot[0][0], tot[0][2]))}; ${rh[1]}: ${fmt(tot[1][0])} von ${fmt(tot[1][2])} ${apx(pctOf(tot[1][0], tot[1][2]))}`, wV2),
        hintRetry: `Addiere zuerst die Anzahlen der Gruppe „${rh[0]}“: ${fmt(d.k.Ae)} + ${fmt(d.k.Ah)} = ${fmt(tot[0][0])}. Teile die Summe dann durch alle ${fmt(tot[0][2])}.` },
      step("In jeder Teilgruppe ist der Anteil bei der ersten Gruppe größer, insgesamt bei der zweiten. Wie kommt das?", [{ t: "choice", options: opts, answer: [opts.indexOf(simpsonRight)] }],
        `Die 2 Gruppen sind sehr ungleich auf die Teilgruppen verteilt. Wo stecken die meisten Fälle der ${x.row.gen[0]}?`, "Die Gruppen sind sehr ungleich auf die Teilgruppen verteilt – das kehrt den Vergleich insgesamt um.", wV3),
    ],
  };
});

// --- vierfeld-wkt-stolperstelle ------------------------------------------------

const stolper = block("vierfeld-wkt-stolperstelle", (level, rng) => {
  const { x, n, inner } = ctxTable(rng, CTX, 60, 300, { distinct: true });
  const { rh, ch } = heads(x);
  const v = full(inner);
  const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
  const a = v[i][j], ri = v[i][2], sj = v[2][j];
  const correct = rng() < 0.4;
  type Err = "denTotal" | "denDir" | "numOther" | "numMargin" | "denMargin";
  const condKinds: Err[] = level === 1 ? ["denTotal", "numOther"] : level === 2 ? ["denTotal", "denDir", "numOther"] : ["denDir", "numOther"];
  const andKinds: Err[] = level === 1 ? ["denMargin"] : ["numMargin", "denMargin"];
  const isCond = rng() < (level === 3 ? 0.5 : 0.65);
  const err = pick(rng, isCond ? condKinds : andKinds);
  let question: string, right: Fr, wrong: Fr, why: string;
  let denName = "";
  if (isCond) {
    const byRow = rng() < 0.5;
    question = byRow ? `Man weiß schon: ${evRow(x, i)} ${askCol(x, j)}` : `Man weiß schon: ${evCol(x, j)} ${askRow(x, i)}`;
    const den = byRow ? ri : sj;
    denName = byRow ? rh[i] : ch[j];
    right = [a, den];
    if (err === "denTotal") { wrong = [a, n]; why = "Im Nenner steht die Gesamtzahl – bekannt ist aber schon die Gruppe."; }
    else if (err === "denDir") { wrong = [a, byRow ? sj : ri]; why = "Im Nenner steht die Randsumme der falschen Richtung."; }
    else { wrong = [byRow ? v[i][1 - j] : v[1 - i][j], den]; why = "Der Nenner stimmt, aber im Zähler steht das falsche Feld der Gruppe."; }
  } else {
    question = `Mit welcher Wahrscheinlichkeit gilt: ${evAnd(x, i, j)}`;
    right = [a, n];
    if (err === "numMargin") { wrong = pick(rng, [[ri, n], [sj, n]] as Fr[]); why = "Im Zähler steht eine Randsumme – gesucht ist ein inneres Feld."; }
    else { wrong = pick(rng, [[a, ri], [a, sj]] as Fr[]); why = "Beide Merkmale zugleich unter allen: Im Nenner steht die Gesamtzahl, nicht eine Gruppe."; }
  }
  const shown = correct ? right : wrong;
  const kind = correct ? 0 : shown[0] !== right[0] ? 1 : 2;
  const opts = ["Die Rechnung stimmt.", "Der Zähler ist falsch.", "Der Nenner ist falsch."];
  const wSt1 = [
    L("Was wird gefragt?", isCond ? `${question} Weil man schon etwas weiß, ist das neue Ganze nur die Gruppe „${denName}“.` : `${question} Ausgewählt wird unter allen. Beide Merkmale sollen zugleich zutreffen: ein inneres Feld.`),
    L("Richtig rechnen", isCond ? `Im Nenner steht die Gruppe „${denName}“ (${fmt(right[1])}). Im Zähler steht das innere Feld „${rh[i]} / ${ch[j]}“ (${fmt(right[0])}).` : `Im Nenner steht die Gesamtzahl (${fmt(n)}). Im Zähler steht das innere Feld „${rh[i]} / ${ch[j]}“ (${fmt(a)}).`, [`P = ${fracChain(right[0], right[1])}`]),
    L("Heft vergleichen", `Im Heft steht ${fmt(shown[0])}/${fmt(shown[1])}. Vergleiche Zähler und Nenner mit der richtigen Rechnung.`, [`Zähler: ${fmt(shown[0])} ${shown[0] === right[0] ? "=" : "≠"} ${fmt(right[0])}`, `Nenner: ${fmt(shown[1])} ${shown[1] === right[1] ? "=" : "≠"} ${fmt(right[1])}`]),
    L("Urteil", correct ? "Zähler und Nenner passen. Die Rechnung im Heft stimmt." : `${why} Darum ist ${kind === 1 ? "der Zähler" : "der Nenner"} falsch.`),
  ];
  const wSt2 = [
    L("Nenner bestimmen", isCond ? `Der Nenner ist die Gruppe, die man schon kennt: „${denName}“ mit ${fmt(right[1])}.` : `Der Nenner ist die Gesamtzahl, denn ausgewählt wird unter allen: ${fmt(n)}.`, [`Nenner: ${fmt(right[1])}`]),
    L("Zähler bestimmen", `Der Zähler ist das passende innere Feld „${rh[i]} / ${ch[j]}“: ${fmt(right[0])}.`, [`Zähler: ${fmt(right[0])}`]),
    L("Kürzen", "Setze beide Zahlen zu einem Bruch zusammen und kürze.", [`P = ${fracChain(right[0], right[1])}`]),
  ];
  const steps = [step("Prüfe die Rechnung.", [{ t: "choice", options: opts, answer: [kind], mistakes: kind === 0 ? [{ option: 1, message: "Der Zähler passt: Es ist genau das Feld, nach dem gefragt ist." }, { option: 2, message: "Der Nenner passt: Er ist die Gruppe, aus der ausgewählt wird." }] : [{ option: 0, message: isCond ? "Schau genau hin: Passt der Nenner zu dem, was man schon weiß, und der Zähler zu einem Feld?" : "Schau genau hin: Wählst du aus allen aus – und steht im Zähler ein inneres Feld?" }] }],
    `Die Tafel zeigt ${fmt(n)} Fälle. Beginne beim Nenner: Welche Fälle kommen als Auswahl in Frage?`, correct ? `Die Rechnung stimmt: ${fracChain(right[0], right[1])}.` : why, wSt1)];
  // Korrekturschritt immer mit, aber nur nach „Zähler/Nenner falsch“ (showIf) – sonst verrät die Schrittzahl das Urteil
  steps.push({ ...step("Gib die richtige Wahrscheinlichkeit als gekürzten Bruch an.", [P("P = ", fgap(right, correct ? {} : wf(wrong, "Das ist wieder die Rechnung aus dem Heft.")))],
    `Überlege, ob aus allen ${fmt(n)} ausgewählt wird oder nur aus der Gruppe, die man schon kennt. Welches innere Feld gehört dann in den Zähler?`, fracChain(right[0], right[1]), wSt2),
    hintRetry: `Beginne beim Nenner: ${isCond ? `die bekannte Gruppe „${denName}“ hat ${fmt(right[1])} Fälle` : `ausgewählt wird unter allen ${fmt(n)}`}. Der Zähler ist das innere Feld „${rh[i]} / ${ch[j]}“.`, showIf: { step: 0, equals: [1, 2] } });
  return {
    context: x.key,
    intro: [P(x.intro), ffShow(rh, ch, v), P(pickLine(x)), P(question), P("Im Heft steht: P = ", F(shown[0], shown[1]))],
    steps,
  };
});

// --- vierfeld-erwartung-variabilitaet ------------------------------------------

/** Kontexte mit großer Grundgesamtheit (eigene Einleitung) */
const ERW_INTRO: Record<string, string> = {
  bibliothek: "Die Stadtbibliothek hat alle Besucherinnen und Besucher eines Jahres gefragt, ob sie E-Books lesen.",
  tablet: "In einer Großstadt wurden sehr viele Kinder und Jugendliche gefragt, ob sie ein eigenes Tablet besitzen.",
  frühstück: "In ganz Niedersachsen wurden sehr viele Jugendliche der Jahrgänge 8 und 10 gefragt, ob sie morgens frühstücken.",
  instrument: "Eine bundesweite Studie hat sehr viele Jugendliche gefragt, ob sie ein Instrument spielen.",
  lernapp: "In einer großen Vergleichsstudie haben sehr viele Jugendliche mit einer Lern-App oder mit Karteikarten für eine Prüfung gelernt.",
  tomaten: "In einer großen Gärtnerei wurden sehr viele Tomatenpflanzen mit und ohne Dünger beobachtet.",
};

/** Histogramm der simulierten Anzahlen (eine Säule je Anzahl) mit Markierung der echten Stichprobe mitten in ihrer Säule; nichts eingefärbt */
function simHist(sims: number[], obs: number): Content {
  const lo = Math.min(...sims, obs) - 1, hi = Math.max(...sims, obs) + 2;
  const edges = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const heights = edges.slice(0, -1).map((v) => sims.filter((x) => x === v).length);
  const yMax = Math.max(...heights) + 1;
  return keyless({ t: "hist", edges, heights, yMax, yStep: 1, yLabel: "Anzahl der Stichproben", xLabel: "Anzahl im Feld", discrete: true, marks: [{ x: obs + 0.5, label: `echt: ${fmt(obs)}` }] });
}

const erwartung = block("vierfeld-erwartung-variabilitaet", (level, rng) => {
  const x = ctxByKey(pick(rng, Object.keys(ERW_INTRO)));
  const xIntro = ERW_INTRO[x.key];
  const { rh, ch } = heads(x);
  if (level <= 2) {
    const sampleN = level === 1 ? pick(rng, [100, 1000]) : 400;
    const pv = full(sampleN === 1000 ? unitsTable(rng, x, 1000, 50, 500).map((row) => row.map((u) => r9(u / 10))) : unitsTable(rng, x, 100, 5, 50));
    const ev = pv.map((row) => row.map((p) => r9((p * sampleN) / 100)));
    const tafel = ffC(rh, ch, (i, j) => (i === 2 && j === 2 ? [fmt(sampleN)] : [ngap(ev[i][j], { mistakes: sampleN !== 100 ? [mistake(pv[i][j], `Das ist der Prozentwert. Wie viel sind ${pctS(pv[i][j])} von ${fmt(sampleN)}?`)] : [] })]));
    const one = r9(sampleN / 100);
    const eLine = (i: number, j: number) => `${pctS(pv[i][j])} von ${fmt(sampleN)} = ${fmt(pv[i][j])} · ${fmt(one)} = ${fmt(ev[i][j])}`;
    const w1 = [
      L("Erwartung", `Wenn die Anteile der Tafel gelten, erwartet man in einer Stichprobe von ${fmt(sampleN)} genau diese Anteile. Erwartete Anzahl = Anteil von der Stichprobengröße.`),
      L("Ein Prozent", `Die Stichprobe hat ${fmt(sampleN)} Fälle. Das sind 100 %. Teile durch 100, dann weißt du, wie viel 1 % ist.`, [`1 % von ${fmt(sampleN)} = ${fmt(sampleN)} : 100 = ${fmt(one)}`]),
      L("Innere Felder", "Multipliziere den Prozentsatz jedes Feldes mit dem Wert für 1 %.", [eLine(0, 0), eLine(0, 1), eLine(1, 0), eLine(1, 1)]),
      L("Summen und Tafel", "Genauso rechnest du die Randsummen. Die Gesamtzahl ist die Größe der Stichprobe.", [eLine(0, 2), eLine(1, 2), eLine(2, 0), eLine(2, 1)], [ffShow(rh, ch, ev)]),
    ];
    const step1 = { ...step(`Welche Anzahlen erwartet man in einer Stichprobe von ${fmt(sampleN)}?`, [tafel],
      `Oben links in der Tafel stehen ${pctS(pv[0][0])}. Wie viel ist 1 % von ${fmt(sampleN)}?`, `z. B. ${pctS(pv[0][0])} von ${fmt(sampleN)} = ${fmt(ev[0][0])}; ${pctS(pv[0][2])} von ${fmt(sampleN)} = ${fmt(ev[0][2])}`, w1),
      hintRetry: `1 % von ${fmt(sampleN)} ist ${fmt(sampleN)} : 100 = ${fmt(one)}. Multipliziere diesen Wert mit dem Prozentsatz des Feldes.` };
    const intro = [P(`${xIntro} Dabei ergaben sich diese Anteile:`), ffShow(rh, ch, pv, pctS)];
    if (level === 1) return { context: x.key, intro, steps: [step1] };
    const odd2 = rng() < 0.5;
    const obsInner = retry(() => {
      const sign = () => (rng() < 0.5 ? -1 : 1);
      const big = (e: number) => (e >= 35 ? sign() : 1) * randInt(rng, 28, 45);
      const small = (e = 100) => sign() * randInt(rng, 3, e < 30 ? 5 : 10);
      let d: number[];
      if (odd2) {
        const d0 = big(ev[0][0]);
        // zweite große Abweichung mit Gegen-Vorzeichen (sonst wird das vierte Feld zu groß); geht das nicht, klein
        const d2 = d0 > 0 && ev[1][0] >= 35 ? -randInt(rng, 28, 45) : d0 < 0 ? randInt(rng, 28, 45) : small();
        d = [d0, small(ev[0][1]), d2];
      } else d = [small(ev[0][0]), small(ev[0][1]), small(ev[1][0])];
      const o = [[ev[0][0] + d[0], ev[0][1] + d[1]], [ev[1][0] + d[2], 0]];
      o[1][1] = sampleN - o[0][0] - o[0][1] - o[1][0];
      const d4 = Math.abs(o[1][1] - ev[1][1]);
      if (o.flat().some((z) => z <= 0) || d4 === 0 || (odd2 ? d4 > 45 : d4 > (ev[1][1] < 30 ? 5 : 10) || d4 < 3)) return null;
      return o;
    });
    const devs = obsInner.flatMap((row, i) => row.map((z, j) => Math.abs(z - ev[i][j])));
    const maxDev = Math.max(...devs);
    const zufall = "Zufall: In einer Stichprobe schwanken die Anzahlen etwas um die erwarteten Werte.";
    const auff = "Die Abweichungen sind so groß, dass die Stichprobe vermutlich nicht zufällig ausgewählt wurde.";
    const opts = shuffle(rng, [zufall, auff,
      "Erwartete Anzahlen treten immer genau ein – also wurde falsch gezählt.",
      "Die Stichprobe ist zu groß, deshalb weicht sie ab.",
    ]);
    const w2 = [
      L("Abweichungen berechnen", "Vergleiche jedes innere Feld der echten Stichprobe mit der erwarteten Anzahl aus dem ersten Schritt. Die Abweichung ist der Unterschied der beiden Zahlen.",
        ([[0, 0], [0, 1], [1, 0], [1, 1]] as [number, number][]).map(([i, j]) => `${cellName(rh, ch, i, j)}: |${fmt(obsInner[i][j])} − ${fmt(ev[i][j])}| = ${fmt(Math.abs(obsInner[i][j] - ev[i][j]))}`), [ffShow(rh, ch, full(obsInner))]),
      L("Einordnen", odd2 ? `Die größte Abweichung beträgt ${maxDev}. Bei einer Stichprobe von 400 und den erwarteten Anzahlen ist das sehr viel.` : `Die größte Abweichung beträgt nur ${maxDev}. Bei einer Stichprobe von 400 ist das wenig im Vergleich zu den erwarteten Anzahlen.`),
      L("Deuten", odd2 ? "So große Abweichungen sind durch Zufall kaum zu erklären. Vermutlich wurde die Stichprobe nicht zufällig ausgewählt." : "Kleine Abweichungen sind bei Zufallsstichproben normal. Die Anzahlen schwanken um die erwarteten Werte. Ein Fehler beim Zählen ist nicht nötig, um sie zu erklären."),
    ];
    return {
      context: x.key, intro,
      steps: [step1, step("In einer echten Stichprobe von 400 ergab sich diese Tafel. Wie erklärst du die Abweichung von den erwarteten Anzahlen?", [ffShow(rh, ch, full(obsInner)), { t: "choice", options: opts, answer: [opts.indexOf(odd2 ? auff : zufall)], mistakes: [{ option: opts.indexOf(odd2 ? zufall : auff), message: odd2 ? "Vergleiche die Größe der Abweichungen mit den erwarteten Anzahlen – so viel schwankt der Zufall selten." : "Die Abweichungen sind klein – das ist bei Zufallsstichproben normal." }] }],
        "Vergleiche die 4 inneren Felder der echten Tafel mit den erwarteten Anzahlen. Bleiben die Unterschiede klein?", odd2 ? `Einige Felder weichen um bis zu ${maxDev} von den erwarteten Anzahlen ab – das ist für eine Zufallsstichprobe von 400 sehr viel.` : `Die Abweichungen betragen höchstens ${maxDev} – so etwas entsteht allein durch den Zufall bei der Auswahl.`, w2)],
    };
  }
  // Stufe 3: 20 simulierte Stichproben (Anzeige) und eine beobachtete Anzahl
  const pv = full(retry(() => { const u = unitsTable(rng, x, 100, 10, 45); return u.flat().every((z) => z >= 8) ? u : null; }));
  const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
  const p = pv[i][j] / 100;
  const sampleN = 200;
  const expected = r9(p * sampleN);
  const sims = Array.from({ length: 20 }, () => binom(rng, sampleN, p));
  const lo = Math.min(...sims), hi = Math.max(...sims);
  const odd = rng() < 0.5;
  const up = rng() < 0.5;
  let obs: number;
  if (odd) obs = up ? hi + randInt(rng, 4, 9) : Math.max(0, lo - randInt(rng, 4, 9));
  else { const sorted = [...sims].sort((u, w) => u - w); obs = sorted[randInt(rng, 6, 13)]; }
  const above = odd ? up : obs >= expected;
  const count = sims.filter((s) => (above ? s >= obs : s <= obs)).length;
  const sortedSims = [...sims].sort((u, w) => u - w);
  const rows: Inline[][][] = [0, 1, 2, 3].map((r) => sortedSims.slice(r * 5, r * 5 + 5).map((s) => [fmt(s)]));
  const field = `${rh[i]} / ${ch[j]}`;
  const opts = ["Der beobachtete Wert ist auffällig.", "Der beobachtete Wert liegt im Rahmen des Zufalls."];
  const matching = sortedSims.filter((s) => (above ? s >= obs : s <= obs));
  const wE1 = [
    L("Erwartung und Beobachtung", `Erwartet werden etwa ${fmt(expected)}. Beobachtet wurden ${fmt(obs)}. Gefragt ist, wie oft die Simulation einen ${above ? "mindestens so hohen" : "höchstens so niedrigen"} Wert liefert.`),
    L("Passende Werte suchen", `Gehe die 20 geordneten Werte durch. Behalte nur die, die ${above ? "größer oder gleich" : "kleiner oder gleich"} ${fmt(obs)} sind.`, [matching.length ? `Passende Werte: ${matching.map((s) => fmt(s)).join(", ")}` : "Passende Werte: keine"]),
    L("Zählen", "Zähle die behaltenen Werte.", [`Anzahl: ${count} von 20`]),
  ];
  const wE2 = [
    L("Anteil der Simulationen", `${count} von 20 Simulationen liefern einen mindestens so extremen Wert wie die echte Stichprobe.`, [`${count} : 20 = ${pctS(count * 5)}`]),
    L("Einordnen", odd ? "Kein einziger simulierter Wert reicht an den beobachteten heran. Ein solcher Wert kommt bei zufälliger Auswahl praktisch nicht vor." : "Ein so extremer Wert kommt in den Simulationen mehrfach vor. Er passt gut zum Zufall."),
    L("Ergebnis", odd ? "Der beobachtete Wert ist auffällig." : "Der beobachtete Wert liegt im Rahmen des Zufalls."),
  ];
  return {
    context: x.key,
    intro: [P(`${xIntro} Der Anteil im Feld „${field}“ lag bei ${pctS(pv[i][j])}. Man erwartet also in einer Stichprobe von ${sampleN} etwa ${fmt(expected)}.`),
      P(`Ein Computer hat 20 Stichproben von je ${sampleN} simuliert. So oft kam „${field}“ vor (der Größe nach geordnet):`), { t: "table", rows }, simHist(sims, obs), P(`In einer echten Stichprobe von ${sampleN} waren es ${fmt(obs)}.`)],
    steps: [
      { ...step(`Wie viele der 20 simulierten Stichproben haben ${above ? "mindestens" : "höchstens"} ${fmt(obs)}?`, [P("Anzahl: ", ngap(count, { mistakes: [mistake(20 - count, above ? "Du hast die kleineren Werte gezählt." : "Du hast die größeren Werte gezählt.")] }))],
        `Gehe die 20 Werte durch und zähle alle, die ${above ? "größer oder gleich" : "kleiner oder gleich"} ${fmt(obs)} sind.`, `${count} von 20 Stichproben`, wE1),
        hintRetry: count === 0
          ? (above ? `Die Werte sind der Größe nach geordnet. Schau den größten Wert ${fmt(hi)} am Ende der Tabelle an: reicht schon er an ${fmt(obs)} heran?` : `Die Werte sind der Größe nach geordnet. Schau den kleinsten Wert ${fmt(lo)} am Anfang der Tabelle an: reicht schon er an ${fmt(obs)} heran?`)
          : above ? `Die Werte sind der Größe nach geordnet. Suche den ersten Wert, der mindestens ${fmt(obs)} ist, und zähle von dort bis zum letzten Wert.` : `Die Werte sind der Größe nach geordnet. Suche den letzten Wert, der höchstens ${fmt(obs)} ist, und zähle von vorn bis dorthin.` },
      step("Wie beurteilst du die echte Stichprobe?", [{ t: "choice", options: opts, answer: [odd ? 0 : 1], mistakes: [{ option: odd ? 1 : 0, message: odd ? "Keine einzige Simulation kommt so weit – das ist kaum noch Zufall." : "Viele Simulationen liefern ähnliche Werte – das kann gut Zufall sein." }] }],
        `Vergleiche ${fmt(obs)} mit den 20 simulierten Werten. Kommt dieser Wert dort mehrfach vor?`, odd ? `Kein simulierter Wert reicht an ${fmt(obs)} heran: auffällig.` : `${count} von 20 Simulationen sind mindestens so extrem: im Rahmen des Zufalls.`, wE2),
    ],
  };
});

// ===========================================================================
// 1.3 Vierfeldertafeln und Baumdiagramme
// ===========================================================================

/**
 * Lösungsweg „Baum aus Anzahlen“: erste Stufe = Summe der Gruppe durch Gesamtzahl, zweite Stufe = inneres Feld durch die Summe der Gruppe.
 * M[i][j] = Anzahl mit erster Stufe i und zweiter Stufe j; mode "frac" = gekürzte Brüche, "dec3" = Dezimalzahlen auf drei Stellen.
 */
function treeWorked(fH: string[], sH: string[], M: number[][], n: number, mode: "frac" | "dec3", opts: { firstGiven?: boolean; lead?: WorkedLine[] } = {}): WorkedLine[] {
  const m = M.map((row) => row[0] + row[1]);
  const val = (k: number, d: number) => (mode === "frac" ? fracChain(k, d) : `${k}/${d} ≈ ${decS(roundTo(k / d, 3))}`);
  const sh = (k: number, d: number) => (mode === "frac" ? fracS(k, d) : decS(roundTo(k / d, 3)));
  const shown = tree2(fH, sH, (i) => [sh(m[i], n)], (i, j) => [sh(M[i][j], m[i])]);
  return [
    ...(opts.lead ?? []),
    L("Erste Stufe", opts.firstGiven ? `Die erste Stufe (${fH.join(" und ")}) steht schon im Baum: die Summe der Gruppe durch die Gesamtzahl ${n}.` : `Die erste Stufe sind ${fH.join(" und ")}. Ihr Anteil ist die Summe der Gruppe (am Rand der Tafel) geteilt durch die Gesamtzahl ${n}.`, fH.map((h, i) => `${h}: ${val(m[i], n)}`)),
    L("Zweite Stufe", `An den zweiten Ästen steht der Anteil innerhalb der Gruppe der ersten Stufe: das innere Feld geteilt durch die Summe dieser Gruppe – nicht durch alle ${n}.`, fH.flatMap((h, i) => sH.map((s, j) => `${h} → ${s}: ${val(M[i][j], m[i])}`))),
    L("Kontrolle", mode === "frac" ? "An jeder Verzweigung müssen die beiden Äste zusammen 1 ergeben." : "An jeder Verzweigung müssen die beiden Äste zusammen 1 ergeben. Kleine Abweichungen kommen vom Runden.",
      fH.map((h, i) => `${h}: ${sh(M[i][0], m[i])} + ${sh(M[i][1], m[i])} = ${mode === "frac" ? "1" : decS(r9(roundTo(M[i][0] / m[i], 3) + roundTo(M[i][1] / m[i], 3)))}`), [shown]),
  ];
}

/** zweistufiges Modell: p[i] = 1. Stufe, q[i][j] = 2. Stufe (Dezimalzahlen, Vielfache von qStep) */
function model(rng: Rng, pSet: number[], qStep: number, x?: Ctx): { p: number[]; q: number[][]; c: number[][] } {
  // Mädchen/Jungen bzw. Jahrgänge: erste Stufe nahe 50 %
  const half = x && HALF.includes(x.key) ? pSet.filter((v) => v >= 0.4 - 1e-9 && v <= 0.6 + 1e-9) : [];
  const p0 = pick(rng, half.length ? half : pSet);
  const p = [p0, r9(1 - p0)];
  const qs = () => { const k = randInt(rng, 1, Math.round(1 / qStep) - 1); const v = r9(k * qStep); return [v, r9(1 - v)]; };
  // Kontext mit plausiblen Anteilen: zweite Stufe (Spalte 0 innerhalb der Zeile) aus dem Bereich, feineres Raster bei engen Bereichen
  const g = x?.rate && x.rate.every(([a, b]) => b - a >= 2 * qStep * 100) ? qStep * 100 : 1;
  const q = retry(() => {
    if (x?.rate) { const r = pickRates(rng, x, g); return r && r[0] !== r[1] ? r.map((z) => [r9(z / 100), r9(1 - z / 100)]) : null; }
    const a = qs(), b = qs(); return Math.abs(a[0] - b[0]) < 1e-9 ? null : [a, b];
  });
  const c = p.map((pi, i) => q[i].map((qij) => r9(pi * qij)));
  return { p, q, c };
}
/** Tafel (Zeilen = Zeilenmerkmal) aus Modell mit erster Stufe = Zeilen (swap = erste Stufe Spalten) */
/** Kontexte, deren Zeilenmerkmal ungefähr halbe-halbe verteilt ist */
const HALF = ["schulweg", "instrument", "frühstück"];
const tableOf = (c: number[][], swap: boolean) => full(swap ? transpose(c) : c);

// --- vierfeld-baum-aus-tafel ------------------------------------------------------

const baumAusTafel = block("vierfeld-baum-aus-tafel", (level, rng) => {
  const x = bigCtx(rng, level === 3 ? 300 : 200);
  const { rh, ch } = heads(x);
  const swap = !x.rate && rng() < 0.5;
  const fH = swap ? ch : rh, sH = swap ? rh : ch;
  if (level === 2) {
    const { p, q, c } = model(rng, [0.2, 0.4, 0.5, 0.6, 0.8], 0.1, swap ? undefined : x);
    const v = tableOf(c, swap);
    const tree = tree2(fH, sH, (i) => [ngap(p[i], { decimal: true })], (i, j) => [ngap(q[i][j], { decimal: true, mistakes: [mistake(c[i][j], `Das ist der Wert aus der Tafel (der ganze Pfad). Am zweiten Ast steht der Anteil innerhalb von „${fH[i]}“: teile durch ${decS(p[i])}.`)] })]);
    const wT2 = [
      L("Erste Stufe", `Die erste Stufe sind ${fH.join(" und ")}. Ihre Anteile stehen am Rand der Tafel.`, fH.map((h, i) => `${h}: ${decS(p[i])}`)),
      L("Zweite Stufe", "An den zweiten Ästen steht der Anteil innerhalb der Gruppe der ersten Stufe. Teile dazu das innere Feld durch den Randwert dieser Gruppe.", fH.flatMap((h, i) => sH.map((sh, j) => `${h} → ${sh}: ${decS(c[i][j])} : ${decS(p[i])} = ${decS(q[i][j])}`))),
      L("Kontrolle", "An jeder Verzweigung müssen die beiden Äste zusammen 1 ergeben.", fH.map((h, i) => `${h}: ${decS(q[i][0])} + ${decS(q[i][1])} = 1`), [tree2(fH, sH, (i) => [decS(p[i])], (i, j) => [decS(q[i][j])])]),
    ];
    return {
      context: x.key,
      intro: [P(`${x.intro} Die Tafel zeigt relative Häufigkeiten.`), ffShow(rh, ch, v, decS)],
      steps: [{ ...step(`Stelle das Baumdiagramm auf (erste Stufe: ${fH.join(" / ")}).`, [tree],
        `In einer Zeile stehen ${decS(v[0][0])} und ${decS(v[0][1])}. Wie kommst du daraus auf den ersten Ast und die 2 zweiten Äste?`,
        fH.map((h, i) => `${h}: ${decS(p[i])}; ${sH.map((sh, j) => `${sh}: ${decS(c[i][j])} : ${decS(p[i])} = ${decS(q[i][j])}`).join(", ")}`).join(" · "), wT2),
        hintRetry: `Addiere zuerst ${decS(v[0][0])} + ${decS(v[0][1])}; das ist der erste Ast von „${fH[0]}“. Teile danach ${decS(v[0][0])} durch diese Summe.` }],
    };
  }
  const { n, inner } = retry(() => {
    const n = level === 1 ? randInt(rng, 40, 200) : randInt(rng, 150, Math.min(900, x.maxN ?? 900));
    const t = ctxTable(rng, [x], n, n).inner;
    const M = swap ? transpose(t) : t;
    if (level === 3) {
      const m = M.map((row) => row[0] + row[1]);
      const ok = m.every((mi) => roundSafe(mi / n, 3)) && M.every((row, i) => row.every((z) => roundSafe(z / m[i], 3)));
      if (!ok) return null;
    }
    return { n, inner: t };
  });
  const v = full(inner);
  const M = swap ? transpose(inner) : inner;
  const m = M.map((row) => row[0] + row[1]);
  const tree = level === 1
    ? tree2(fH, sH, (i) => [fgap([m[i], n])], (i, j) => [fgap([M[i][j], m[i]], wf([M[i][j], n], `Am zweiten Ast teilst du durch die Gruppe „${fH[i]}“, nicht durch alle.`))])
    : tree2(fH, sH, (i) => [ngap(m[i] / n, { decimal: true, round: 3 })], (i, j) => [ngap(M[i][j] / m[i], { decimal: true, round: 3, mistakes: [mistake(roundTo(M[i][j] / n, 3), `Am zweiten Ast teilst du durch die Gruppe „${fH[i]}“ (${m[i]}), nicht durch alle.`)] })]);
  return {
    context: x.key,
    intro: [P(x.intro), ffShow(rh, ch, v)],
    steps: [{ ...step(`Stelle das Baumdiagramm auf (erste Stufe: ${fH.join(" / ")})${level === 3 ? " und runde auf drei Nachkommastellen" : ". Gib die Brüche gekürzt an"}.`, [tree],
      level === 1
        ? `Die Tafel hat 4 innere Felder. Wo steht die Summe der Zeile „${rh[0]}“?`
        : `Die Tafel zeigt ${fmt(n)} Fälle. Welche 2 Werte am Rand brauchst du für den ersten Ast, und ergeben die Äste am Ende je etwa 1?`,
      fH.map((h, i) => `${h}: ${m[i]}/${n}${level === 3 ? ` ≈ ${decS(roundTo(m[i] / n, 3))}` : ""}; ${sH.map((sh, j) => `${sh}: ${M[i][j]}/${m[i]}${level === 3 ? ` ≈ ${decS(roundTo(M[i][j] / m[i], 3))}` : ""}`).join(", ")}`).join(" · "), treeWorked(fH, sH, M, n, level === 3 ? "dec3" : "frac")),
      hintRetry: level === 1
        ? `Am ersten Ast steht die Summe der Zeile „${fH[0]}“ geteilt durch alle ${fmt(n)}. Die Zeile hat ${fmt(M[0][0])} und ${fmt(M[0][1])} Fälle.`
        : `Addiere zuerst die Zeile „${fH[0]}“: ${fmt(M[0][0])} + ${fmt(M[0][1])} = ${fmt(m[0])}. Teile die Summe dann durch alle ${fmt(n)}.` }],
  };
});

// --- vierfeld-baum-reihenfolge -----------------------------------------------------

const FRAC_WORDS: Record<string, string> = { "1/2": "Die Hälfte", "1/3": "Ein Drittel", "2/3": "Zwei Drittel", "1/4": "Ein Viertel", "3/4": "Drei Viertel", "1/5": "Ein Fünftel", "2/5": "Zwei Fünftel", "3/5": "Drei Fünftel", "4/5": "Vier Fünftel" };

const reihenfolge = block("vierfeld-baum-reihenfolge", (level, rng) => {
  const ct = ctxTable(rng, CTX, level === 2 ? 20 : 40, level === 2 ? 60 : 300);
  const x = ct.x;
  const { rh, ch } = heads(x);
  const skel = (f: string[], sc: string[]) => tree2(f, sc, () => null, () => null);
  const trees = [P({ bold: "Baum A" }), skel(rh, ch), P({ bold: "Baum B" }), skel(ch, rh)];
  if (level === 3) {
    const { v, i, j, f, truth } = retry(() => {
      const [fn, fd] = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]] as [number, number][]);
      const { inner } = ctxTable(rng, [x], 80, 300);
      const i = randInt(rng, 0, 1), j = randInt(rng, 0, 1);
      const mode = pick(rng, ["row", "row", "col", "col", "none"] as const);
      // Zeile i (bzw. Spalte j) so anpassen, dass genau der Anteil fn/fd herauskommt
      const t = inner.map((row) => [...row]);
      if (mode === "row") { const r = t[i][0] + t[i][1]; if (r % fd) return null; t[i][j] = (r / fd) * fn; t[i][1 - j] = r - t[i][j]; }
      else if (mode === "col") { const s2 = t[0][j] + t[1][j]; if (s2 % fd) return null; t[i][j] = (s2 / fd) * fn; t[1 - i][j] = s2 - t[i][j]; }
      if (t.flat().some((z) => z < 3) || !plausible(x, t)) return null;
      const rows = t.map((row) => row[0] + row[1]), share = rows[0] / (rows[0] + rows[1]);
      if (x.half && (share < 0.4 || share > 0.6)) return null;
      if (x.small && rows.some((r) => r < 20 || r > 34)) return null;
      const v = full(t);
      const rowShare = t[i][j] / v[i][2], colShare = t[i][j] / v[2][j];
      const truth = [Math.abs(rowShare - fn / fd) < 1e-9, Math.abs(colShare - fn / fd) < 1e-9];
      const near = (z: number) => Math.abs(z - fn / fd) < 0.08;
      if (mode === "row" && (truth[1] || near(colShare))) return null;
      if (mode === "col" && (truth[0] || near(rowShare))) return null;
      if (mode === "none" && (near(rowShare) || near(colShare))) return null;
      return { v, i, j, f: `${fn}/${fd}`, truth };
    });
    const word = FRAC_WORDS[f];
    const single = /^(Die Hälfte|Ein )/.test(word);
    const s1 = `„${word} der ${x.row.gen[i]} ${colMain(x.col, j, !single)}.“`;
    const s2 = `„${word} der ${x.who.pl}, die ${colSub(x.col, j)}, ${single ? "ist" : "sind"} ${x.row.pl[i]}.“`;
    const yn = ["stimmt", "stimmt nicht"];
    const k = randInt(rng, 0, 1);
    const sBr = fracS(v[i][j], v[i][2]), sBc = fracS(v[i][j], v[2][j]);
    const w31 = [
      L("Satz 1: Bezugsgruppe", `In Satz 1 ist von den ${x.row.gen[i]} die Rede: Sie sind das Ganze, also die Summe der Zeile „${rh[i]}“ (${fmt(v[i][2])}). Der Teil ist das innere Feld „${rh[i]} / ${ch[j]}“ (${fmt(v[i][j])}).`, [fracChain(v[i][j], v[i][2]), `behauptet: ${f}`]),
      L("Satz 1: Urteil", truth[0] ? `Der Bruch stimmt mit der Behauptung überein: Satz 1 stimmt.` : `Der Bruch ist ${sBr}, behauptet wird ${f}. Satz 1 stimmt nicht.`),
      L("Satz 2: Bezugsgruppe", `In Satz 2 geht es um die ${x.who.pl}, die ${colSub(x.col, j)}. Sie sind das Ganze, also die Summe der Spalte „${ch[j]}“ (${fmt(v[2][j])}). Der Teil ist dasselbe innere Feld (${fmt(v[i][j])}).`, [fracChain(v[i][j], v[2][j]), `behauptet: ${f}`]),
      L("Satz 2: Urteil", truth[1] ? `Der Bruch stimmt mit der Behauptung überein: Satz 2 stimmt.` : `Der Bruch ist ${sBc}, behauptet wird ${f}. Satz 2 stimmt nicht.`),
    ];
    const w32 = [
      L("Bezugsgruppe der Aussage", `Aussage ${k + 1} nennt als Bezugsgruppe ${k === 0 ? `die ${x.row.gen[i]}` : `die ${x.who.pl}, die ${colSub(x.col, j)}`}. Das ist die Gruppe „${k === 0 ? rh[i] : ch[j]}“.`),
      L("Erste Stufe", "Die Bezugsgruppe ist das neue Ganze. Im Baum steht sie auf der ersten Stufe, denn dort hat jeder Ast den Anteil an allen und die zweite Stufe gilt innerhalb dieser Gruppe."),
      L("Baum wählen", `Baum A beginnt mit ${rh.join(" / ")}, Baum B mit ${ch.join(" / ")}. „${k === 0 ? rh[i] : ch[j]}“ steht in Baum ${k === 0 ? "A" : "B"} vorn. Dort liest du den Anteil direkt am Ast der zweiten Stufe ab.`, [`Aussage ${k + 1} → Baum ${k === 0 ? "A" : "B"}`]),
    ];
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v), ...trees, P("Im Gespräch fallen zwei Sätze:")],
      steps: [
        { ...step("Prüfe beide Aussagen mit der Tafel.", [P("1. ", s1, " ", sel(yn, truth[0] ? 0 : 1)), P("2. ", s2, " ", sel(yn, truth[1] ? 0 : 1))],
          `Prüfe bei jedem der 2 Sätze die Bezugsgruppe nach „der …“. Welche Zeilen- oder Spaltensumme ist dann das Ganze?`,
          `1. ${fmt(v[i][j])} von ${fmt(v[i][2])}: ${fracChain(v[i][j], v[i][2])} · 2. ${fmt(v[i][j])} von ${fmt(v[2][j])}: ${fracChain(v[i][j], v[2][j])} · behauptet: ${f}`, w31),
          hintRetry: `Vergleiche zuerst Satz 1: Teile ${fmt(v[i][j])} durch ${fmt(v[i][2])}. Ist das ${f}?` },
        step(`An welchem Baumdiagramm kann man Aussage ${k + 1} direkt an einem Ast der zweiten Stufe prüfen?`, [{ t: "choice", options: ["Baum A", "Baum B"], answer: [k] }],
          `In Aussage ${k + 1} ist eine Gruppe das Ganze. In welchem der 2 Bäume steht sie auf der ersten Stufe?`, `Bezugsgruppe „${k === 0 ? rh[i] : ch[j]}“ steht in Baum ${k === 0 ? "A" : "B"} auf der ersten Stufe.`, w32),
      ],
    };
  }
  const n = ct.n;
  const v = full(ct.inner);
  if (level === 1) {
    const byRow = rng() < 0.5;
    const k = randInt(rng, 0, 1);
    const q = byRow ? `Welcher Anteil aller ${x.who.pl} ist ${x.row.sg[k]}?` : `Welcher Anteil aller ${x.who.pl} ${colMain(x.col, k, false)}?`;
    const marg = byRow ? v[k][2] : v[2][k];
    const head = byRow ? rh[k] : ch[k];
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v), ...trees, P(q)],
      steps: [
        step("Mit welchem Baumdiagramm kannst du diesen Anteil direkt am ersten Ast ablesen?", [{ t: "choice", options: ["Baum A", "Baum B"], answer: [byRow ? 0 : 1] }],
          `In der Frage geht es um „${head}“. In welchem der 2 Bäume steht dieses Merkmal auf der ersten Stufe?`, `„${head}“ steht in Baum ${byRow ? "A" : "B"} auf der ersten Stufe.`, [
            L("Merkmal in der Frage", `Gefragt ist der Anteil aller ${x.who.pl}, bei denen „${head}“ zutrifft. Das Merkmal ist also „${head}“.`),
            L("Erste Stufe", "Am ersten Ast eines Baums steht immer der Anteil an allen. Darum muss „" + head + "“ auf der ersten Stufe stehen."),
            L("Bäume ansehen", `Baum A beginnt mit ${rh.join(" / ")}, Baum B mit ${ch.join(" / ")}. Dort, wo „${head}“ am Anfang steht, liest du den Anteil direkt ab.`, [`„${head}“ → Baum ${byRow ? "A" : "B"}`]),
          ]),
        { ...step(`Gib den Wert am ersten Ast „${head}“ als gekürzten Bruch an.`, [P(`${head}: `, fgap([marg, n]))],
          `Der Ast „${head}“ gilt für alle ${fmt(n)} Fälle. Wie viele davon gehören zu „${head}“?`, fracChain(marg, n), [
          L("Randsumme", `Der erste Ast „${head}“ gehört zur ${byRow ? "Zeile" : "Spalte"} „${head}“. Ihre Summe steht am Rand der Tafel.`, [`Summe ${head}: ${fmt(marg)}`], [ffC(rh, ch, (r, c) => ((byRow ? r === k && c === 2 : r === 2 && c === k) ? [{ bold: fmt(v[r][c]) }] : [fmt(v[r][c])]))]),
          L("Durch die Gesamtzahl", `Der Anteil an allen ist die Randsumme geteilt durch die Gesamtzahl ${fmt(n)}.`, [`${fmt(marg)}/${fmt(n)}`]),
          L("Kürzen", gcd(marg, n) > 1 ? "Kürze den Bruch." : "Der Bruch lässt sich nicht weiter kürzen.", [fracChain(marg, n)]),
        ]),
          hintRetry: `Zähle die Fälle der ${byRow ? "Zeile" : "Spalte"} „${head}“: ${fmt(marg)}. Teile diese Zahl durch alle ${fmt(n)} und kürze am Ende.` },
      ],
    };
  }
  const fill = (swap: boolean) => {
    const M = swap ? transpose([[v[0][0], v[0][1]], [v[1][0], v[1][1]]]) : [[v[0][0], v[0][1]], [v[1][0], v[1][1]]];
    const m = M.map((row) => row[0] + row[1]);
    return tree2(swap ? ch : rh, swap ? rh : ch, (i) => (swap ? [fx(m[i], n)] : [fgap([m[i], n])]), (i, j) => [fgap([M[i][j], m[i]], wf([M[i][j], swap ? v[j][2] : v[2][j]], "Das ist der Anteil in der anderen Richtung – teile durch die Gruppe auf der ersten Stufe."))]);
  };
  const countsOf = (swap: boolean) => (swap ? transpose([[v[0][0], v[0][1]], [v[1][0], v[1][1]]]) : [[v[0][0], v[0][1]], [v[1][0], v[1][1]]]);
  const expl = (swap: boolean) => {
    const f = swap ? ch : rh, sc = swap ? rh : ch;
    return f.map((h, i) => `${h}: ${fracChain(swap ? v[2][i] : v[i][2], n)}; ${sc.map((s2, j) => `${s2}: ${fracChain(swap ? v[j][i] : v[i][j], swap ? v[2][i] : v[i][2])}`).join(", ")}`).join(" · ");
  };
  return {
    context: x.key,
    intro: [P(x.intro), ffShow(rh, ch, v)],
    steps: [
      { ...step(`Fülle Baum A aus (erste Stufe: ${rh.join(" / ")}). Gib die Brüche gekürzt an.`, [fill(false)],
        `Die Tafel zeigt ${fmt(n)} Fälle. Welcher Randwert gehört zur Zeile „${rh[0]}“, welcher zur Zeile „${rh[1]}“?`, expl(false), treeWorked(rh, ch, countsOf(false), n, "frac")),
        hintRetry: `Am ersten Ast von Baum A steht die Summe der Zeile „${rh[0]}“ geteilt durch alle ${fmt(n)}. Die Zeile hat ${fmt(v[0][0])} und ${fmt(v[0][1])} Fälle.` },
      { ...step(`Ergänze in Baum B (erste Stufe: ${ch.join(" / ")}) die zweite Stufe, gekürzt.`, [fill(true)],
        `Die Tafel zeigt ${fmt(n)} Fälle. Welche Summe gehört zur Spalte „${ch[0]}“ in Baum B?`, expl(true), treeWorked(ch, rh, countsOf(true), n, "frac", { firstGiven: true })),
        hintRetry: `Baum B beginnt mit der Spalte „${ch[0]}“. Teile das obere innere Feld dieser Spalte durch die Summe der Spalte.` },
    ],
  };
});

// --- vierfeld-tafel-aus-baum -------------------------------------------------------

const tafelAusBaum = block("vierfeld-tafel-aus-baum", (level, rng) => {
  const x = bigCtx(rng);
  const { rh, ch } = heads(x);
  const swap = !x.rate && rng() < 0.5;
  const fH = swap ? ch : rh, sH = swap ? rh : ch;
  const { p, q, c } = model(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], level === 3 ? 0.05 : 0.1, swap ? undefined : x);
  const v = tableOf(c, swap);
  const tree = tree2(fH, sH, (i) => [decS(p[i])], (i, j) => [decS(q[i][j])], level === 1 ? (i, j) => [decS(c[i][j])] : undefined, level === 1 ? { endHead: "Pfad" } : {});
  const at = (r: number, cc: number) => (swap ? [cc, r] : [r, cc]); // Tafelfeld → (Stufe 1, Stufe 2)
  const tafel = ffC(rh, ch, (r, cc) => {
    if (r === 2 && cc === 2) return ["1"];
    const ms: Mistake[] = [];
    if (r < 2 && cc < 2) {
      const [i, j] = at(r, cc);
      ms.push(mistake(q[i][j], "Das ist nur der Wert am zweiten Ast. Multipliziere entlang des Pfades."), mistake(r9(p[i] + q[i][j]), "Entlang eines Pfades wird multipliziert, nicht addiert."));
    } else {
      const secondIsRow = swap;
      const isSecondMargin = (secondIsRow && cc === 2) || (!secondIsRow && r === 2);
      if (isSecondMargin) { const j = secondIsRow ? r : cc; ms.push(mistake(r9(q[0][j] + q[1][j]), "Du hast die Äste addiert. Addiere die beiden Pfadwerte.")); }
    }
    return [ngap(v[r][cc], { decimal: true, mistakes: ms })];
  });
  const expl = `${fH.map((h, i) => sH.map((sh, j) => `${h} / ${sh}: ${decS(p[i])} · ${decS(q[i][j])} = ${decS(c[i][j])}`).join("; ")).join("; ")}; der Rand über die Summen.`;
  const wTb = [
    L("Pfade und Felder", level === 1 ? "Jeder Pfad endet bei einem inneren Feld der Tafel: Erste und zweite Stufe zusammen ergeben genau ein Feld. Der Pfadwert steht schon am Ende des Pfades." : "Jeder Pfad im Baum gehört zu genau einem inneren Feld der Tafel: Die erste und die zweite Stufe zusammen legen das Feld fest."),
    L(level === 1 ? "Pfadwerte kontrollieren" : "Entlang der Pfade multiplizieren", level === 1 ? "Zur Kontrolle: Der Pfadwert ist das Produkt der beiden Äste. Du trägst die Pfadwerte in die inneren Felder ein." : "Der zweite Anteil gilt nur innerhalb der Gruppe der ersten Stufe. Darum multiplizierst du die Äste entlang des Pfades.", fH.flatMap((h, i) => sH.map((s, j) => `${h} / ${s}: ${decS(p[i])} · ${decS(q[i][j])} = ${decS(c[i][j])}`))),
    L("Ränder durch Addieren", "Die Summen am Rand entstehen durch Addieren der inneren Felder. Unten rechts steht 1.", [
      ...fH.map((h, i) => `Summe ${h}: ${decS(c[i][0])} + ${decS(c[i][1])} = ${decS(p[i])}`),
      ...sH.map((s, j) => `Summe ${s}: ${decS(c[0][j])} + ${decS(c[1][j])} = ${decS(r9(c[0][j] + c[1][j]))}`),
    ]),
    L("Fertige Tafel", "So sieht die vollständige Tafel aus.", undefined, [ffShow(rh, ch, v, decS)]),
  ];
  const tafelStep = { ...step("Trage die Wahrscheinlichkeiten in die Vierfeldertafel ein.", [tafel],
    level === 1
      ? `Der Pfad „${fH[0]} → ${sH[0]}“ ist einer der 4 Pfade. Welcher Wert steht am Pfadende, und in welches Feld kommt er?`
      : `Jeder der 4 Pfade ergibt ein inneres Feld. Welche 2 Astwerte multiplizierst du für „${fH[0]} → ${sH[0]}“?`, expl, wTb),
    hintRetry: level === 1
      ? `Der erste Pfad ist „${fH[0]} → ${sH[0]}“. Sein Ende gehört in die Zeile „${rh[0]}“ und die Spalte „${ch[0]}“.`
      : `Multipliziere für den ersten Pfad „${fH[0]} → ${sH[0]}“ die Astwerte ${decS(p[0])} · ${decS(q[0][0])}.` };
  const intro = [P(`${x.intro} Das Baumdiagramm beschreibt die Wahrscheinlichkeiten für ${randomOne(x)}.`), tree];
  const multOpts = shuffle(rng, ["Weil zwei Bedingungen nacheinander gelten: erst der Anteil der ersten Stufe, dann der Anteil der zweiten.", "Weil man Pfade grundsätzlich multipliziert und Summen addiert.", "Weil die beiden Astwerte an einer Verzweigung zusammen 1 ergeben müssen."]);
  const multStep = step("Warum multipliziert man entlang eines Pfades?",
    [{ t: "choice", options: multOpts, answer: [multOpts.indexOf("Weil zwei Bedingungen nacheinander gelten: erst der Anteil der ersten Stufe, dann der Anteil der zweiten.")], mistakes: [{ option: multOpts.indexOf("Weil man Pfade grundsätzlich multipliziert und Summen addiert."), message: "Das ist die Regel – der Grund: Der zweite Anteil gilt nur innerhalb der Gruppe der ersten Stufe." }, { option: multOpts.indexOf("Weil die beiden Astwerte an einer Verzweigung zusammen 1 ergeben müssen."), message: "Die beiden Äste an einer Verzweigung ergänzen sich zu 1; entlang des Pfades werden sie multipliziert." }] }],
    `Im Pfad „${fH[0]} → ${sH[0]}“ gelten 2 Bedingungen nacheinander. Gilt der zweite Ast für alle oder nur für diese Gruppe?`,
    `Der zweite Anteil gilt nur innerhalb der Gruppe: ${decS(p[0])} · ${decS(q[0][0])} = ${decS(c[0][0])}.`, [
      L("Zwei Bedingungen", `Im Pfad „${fH[0]} → ${sH[0]}“ müssen zwei Dinge nacheinander zutreffen: erst ${fH[0]} (Anteil ${decS(p[0])}), dann innerhalb dieser Gruppe ${sH[0]} (Anteil ${decS(q[0][0])}).`),
      L("Anteil vom Anteil", `Der zweite Anteil bezieht sich nicht auf alle, sondern nur auf die Gruppe „${fH[0]}“. Gesucht ist also ein Anteil von einem Anteil – und der wird mit „mal“ berechnet.`, [`${decS(q[0][0])} von ${decS(p[0])} = ${decS(q[0][0])} · ${decS(p[0])} = ${decS(c[0][0])}`]),
      L("Antwort", "Darum multipliziert man entlang des Pfades. Die Summe der Äste an einer Verzweigung ist dagegen immer 1 und hat mit dem Pfad nichts zu tun."),
    ]);
  if (level < 3) return { context: x.key, intro, steps: [tafelStep, multStep] };
  const j0 = randInt(rng, 0, 1);
  const pj = r9(c[0][j0] + c[1][j0]);
  return {
    context: x.key, intro,
    steps: [
      { ...step(`Wie groß ist die Wahrscheinlichkeit für „${sH[j0]}“?`, [P(`P(${sH[j0]}) = `, ngap(pj, { decimal: true, mistakes: [mistake(r9(q[0][j0] + q[1][j0]), "Du hast die Äste addiert. Addiere die Pfadwerte."), mistake(c[0][j0], "Das ist nur ein Pfad. Es gibt zwei Pfade mit diesem Ergebnis."), mistake(c[1][j0], "Das ist nur ein Pfad. Es gibt zwei Pfade mit diesem Ergebnis.")] }))],
        `2 Pfade enden bei „${sH[j0]}“. Welche 2 Werte addierst du dafür?`, `${decS(p[0])} · ${decS(q[0][j0])} + ${decS(p[1])} · ${decS(q[1][j0])} = ${decS(c[0][j0])} + ${decS(c[1][j0])} = ${decS(pj)}`, [
        L("Pfade zum Ergebnis", `„${sH[j0]}“ kann auf zwei Wegen entstehen: über „${fH[0]}“ und über „${fH[1]}“. Beide Pfade gehören zum Ereignis.`),
        L("Pfadwerte", "Multipliziere entlang jedes der beiden Pfade.", [`${fH[0]} → ${sH[j0]}: ${decS(p[0])} · ${decS(q[0][j0])} = ${decS(c[0][j0])}`, `${fH[1]} → ${sH[j0]}: ${decS(p[1])} · ${decS(q[1][j0])} = ${decS(c[1][j0])}`]),
        L("Addieren", "Die Pfade schließen sich gegenseitig aus. Darum addierst du ihre Wahrscheinlichkeiten.", [`${decS(c[0][j0])} + ${decS(c[1][j0])} = ${decS(pj)}`]),
      ]),
        hintRetry: `Für „${sH[j0]}“ multiplizierst du zuerst den ersten Pfad: ${decS(p[0])} · ${decS(q[0][j0])} = ${decS(c[0][j0])}. Den zweiten Pfad rechnest du genauso.` },
      { ...tafelStep, hint: `Die Summe der 2 Pfade von eben steht am Rand bei „${sH[j0]}“. Wie trägst du sie in die Tafel ein?` },
    ],
  };
});

// --- vierfeld-baum-ergaenzen -------------------------------------------------------

const baumErgaenzen = block("vierfeld-baum-ergaenzen", (level, rng) => {
  const x = bigCtx(rng);
  const swap = !x.rate && rng() < 0.5;
  const fH = swap ? [...x.col.heads] : [...x.row.heads], sH = swap ? [...x.row.heads] : [...x.col.heads];
  const { p, q, c } = model(rng, level === 1 ? [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9] : [0.2, 0.4, 0.5, 0.6, 0.8], 0.1, swap ? undefined : x);
  const dg = (val: number, ms: Mistake[] = []) => ngap(val, { decimal: true, mistakes: ms });
  let tree: Content, hint: string, expl: string;
  let g1fix = 0, kfix = 0, g2fix: number[] = [0, 0];
  if (level === 1) {
    const g1 = randInt(rng, 0, 1), g2 = [randInt(rng, 0, 1), randInt(rng, 0, 1)];
    g1fix = g1; g2fix = g2;
    tree = tree2(fH, sH, (i) => (i === g1 ? [dg(p[i])] : [decS(p[i])]), (i, j) => (j === g2[i] ? [dg(q[i][j])] : [decS(q[i][j])]));
    hint = `Am ersten Ast steht ${decS(p[1 - g1])}. Was gilt an einer Verzweigung für beide Äste zusammen?`;
    expl = `1 − ${decS(p[1 - g1])} = ${decS(p[g1])}; ${[0, 1].map((i) => `1 − ${decS(q[i][1 - g2[i]])} = ${decS(q[i][g2[i]])}`).join("; ")}`;
  } else if (level === 2) {
    const k = randInt(rng, 0, 1);
    kfix = k;
    tree = tree2(fH, sH, (i) => (i === 1 ? [dg(p[1])] : [decS(p[0])]), (i, j) => (i === k ? [dg(q[i][j], j === 0 ? [mistake(c[i][0], `Das ist die Pfadwahrscheinlichkeit. Gesucht ist der Wert am Ast: Was muss man mit ${decS(p[k])} multiplizieren?`), mistake(r9(c[i][0] * p[i]), "Rückwärts wird geteilt, nicht multipliziert.")] : [])] : j === 0 ? [decS(q[i][j])] : [dg(q[i][j])]),
      (i, j) => (i === k && j === 0 ? [decS(c[i][j])] : null), { endHead: "Pfad" });
    hint = `Vom Pfadwert ${decS(c[k][0])} zurück zum Ast: Teile durch den Wert am ersten Ast.`;
    expl = `${decS(c[k][0])} : ${decS(p[k])} = ${decS(q[k][0])}; die übrigen Äste mit 1 − …`;
  } else {
    tree = tree2(fH, sH, (i) => (i === 0 ? [decS(p[0])] : [dg(p[1])]),
      (i, j) => [dg(q[i][j], (i === 0 && j === 0) || (i === 1 && j === 1) ? [mistake(c[i][j], "Das ist der Pfadwert. Am Ast steht der Pfadwert geteilt durch den ersten Ast.")] : [])],
      (i, j) => ((i === 0 && j === 0) || (i === 1 && j === 1) ? [decS(c[i][j])] : [dg(c[i][j], [mistake(q[i][j], "Das ist der Ast. Am Pfadende steht das Produkt entlang des Pfades.")])]), { endHead: "Pfad" });
    hint = `Die 4 Pfadwerte gehören zu den inneren Feldern der Tafel, am ersten Ast steht ${decS(p[0])}. Welche Pfadwerte stehen schon fest?`;
    expl = `${fH[1]}: 1 − ${decS(p[0])} = ${decS(p[1])}; ${decS(c[0][0])} : ${decS(p[0])} = ${decS(q[0][0])}, 1 − ${decS(q[0][0])} = ${decS(q[0][1])}; ${decS(c[1][1])} : ${decS(p[1])} = ${decS(q[1][1])}, 1 − ${decS(q[1][1])} = ${decS(q[1][0])}; Pfade: ${decS(p[0])} · ${decS(q[0][1])} = ${decS(c[0][1])}, ${decS(p[1])} · ${decS(q[1][0])} = ${decS(c[1][0])}`;
  }
  const full2 = tree2(fH, sH, (i) => [decS(p[i])], (i, j) => [decS(q[i][j])], level > 1 ? (i, j) => [decS(c[i][j])] : undefined, level > 1 ? { endHead: "Pfad" } : {});
  let wE: WorkedLine[];
  if (level === 1) {
    const missing = (i: number, j: number) => j === g2fix[i];
    wE = [
      L("Regel", "An jeder Verzweigung ergeben die beiden Äste zusammen 1. Fehlt einer, ist er der Rest bis 1."),
      L("Erste Stufe", `Hier fehlt der Ast „${fH[g1fix]}“.`, [`1 − ${decS(p[1 - g1fix])} = ${decS(p[g1fix])}`]),
      L("Zweite Stufe", "Auch in jeder der zwei Verzweigungen der zweiten Stufe fehlt ein Ast.", [0, 1].map((i) => `${fH[i]} → ${sH[g2fix[i]]}: 1 − ${decS(q[i][1 - g2fix[i]])} = ${decS(q[i][g2fix[i]])}`)),
      L("Fertiger Baum", "Kontrolle: An jeder Verzweigung ergeben die Äste zusammen 1.", undefined, [full2]),
    ];
    void missing;
  } else if (level === 2) {
    wE = [
      L("Erste Stufe", `Der Ast „${fH[1]}“ ergänzt „${fH[0]}“ zu 1.`, [`1 − ${decS(p[0])} = ${decS(p[1])}`]),
      L("Rückwärts vom Pfadwert", `Der Pfadwert ist das Produkt der Äste entlang des Pfades. Im Pfad „${fH[kfix]} → ${sH[0]}“ kennst du den Pfadwert und den ersten Ast. Der zweite Ast ist also der Pfadwert geteilt durch den ersten Ast.`, [`${decS(p[kfix])} · ? = ${decS(c[kfix][0])}`, `${decS(c[kfix][0])} : ${decS(p[kfix])} = ${decS(q[kfix][0])}`]),
      L("Rest bis 1", "Die übrigen Äste ergänzen ihre Verzweigung zu 1.", [`${fH[kfix]} → ${sH[1]}: 1 − ${decS(q[kfix][0])} = ${decS(q[kfix][1])}`, `${fH[1 - kfix]} → ${sH[1]}: 1 − ${decS(q[1 - kfix][0])} = ${decS(q[1 - kfix][1])}`]),
      L("Fertiger Baum", "Kontrolle: Der Pfadwert stimmt mit dem Produkt überein.", [`${decS(p[kfix])} · ${decS(q[kfix][0])} = ${decS(c[kfix][0])}`], [full2]),
    ];
  } else {
    wE = [
      L("Erste Stufe", `Der Ast „${fH[1]}“ ergänzt „${fH[0]}“ zu 1.`, [`1 − ${decS(p[0])} = ${decS(p[1])}`]),
      L("Zweite Stufe aus Pfadwerten", "Die Pfadwerte (inneren Felder) sind Produkte. Teile deshalb den Pfadwert durch den ersten Ast, um den zweiten Ast zu bekommen.", [`${fH[0]} → ${sH[0]}: ${decS(c[0][0])} : ${decS(p[0])} = ${decS(q[0][0])}`, `${fH[1]} → ${sH[1]}: ${decS(c[1][1])} : ${decS(p[1])} = ${decS(q[1][1])}`]),
      L("Rest bis 1", "Die jeweils anderen Äste ergänzen ihre Verzweigung zu 1.", [`${fH[0]} → ${sH[1]}: 1 − ${decS(q[0][0])} = ${decS(q[0][1])}`, `${fH[1]} → ${sH[0]}: 1 − ${decS(q[1][1])} = ${decS(q[1][0])}`]),
      L("Übrige Pfadwerte", "Für die zwei fehlenden Pfadwerte multiplizierst du entlang des Pfades.", [`${fH[0]} → ${sH[1]}: ${decS(p[0])} · ${decS(q[0][1])} = ${decS(c[0][1])}`, `${fH[1]} → ${sH[0]}: ${decS(p[1])} · ${decS(q[1][0])} = ${decS(c[1][0])}`], [full2]),
    ];
  }
  const astOpts = shuffle(rng, ["Astwerte stehen an den Verzweigungen, Pfadwerte am Ende eines Pfades; das Produkt der Astwerte ist der Pfadwert.", "Pfadwerte stehen an den Verzweigungen, Astwerte am Ende eines Pfades.", "Ein Pfadwert ist die Summe der Astwerte entlang des Pfades."]);
  return {
    context: x.key,
    intro: [P(x.intro)],
    steps: [{ ...step("Ergänze die fehlenden Wahrscheinlichkeiten im Baumdiagramm.", [tree], hint, expl, wE),
        hintRetry: level === 1
          ? `Der andere Ast ergänzt ${decS(p[1 - g1fix])} zu 1: 1 − ${decS(p[1 - g1fix])}.`
          : level === 2
            ? `Der Ast „${fH[1]}“ ergänzt „${fH[0]}“ zu 1: 1 − ${decS(p[0])}. Aus dem Pfadwert ${decS(c[kfix][0])} bekommst du den zweiten Ast durch Teilen.`
            : `Der Ast „${fH[1]}“ ergänzt „${fH[0]}“ zu 1: 1 − ${decS(p[0])}. Aus dem Pfadwert ${decS(c[0][0])} bekommst du den zweiten Ast durch Teilen.` },
      step("Woran erkennt man Ast- und Pfadwert im Baum?",
        [{ t: "choice", options: astOpts, answer: [astOpts.indexOf("Astwerte stehen an den Verzweigungen, Pfadwerte am Ende eines Pfades; das Produkt der Astwerte ist der Pfadwert.")], mistakes: [{ option: astOpts.indexOf("Pfadwerte stehen an den Verzweigungen, Astwerte am Ende eines Pfades."), message: "Umgekehrt: An den Verzweigungen stehen die Anteile (Astwerte), am Pfadende das Produkt." }, { option: astOpts.indexOf("Ein Pfadwert ist die Summe der Astwerte entlang des Pfades."), message: "Entlang eines Pfades wird multipliziert. Addiert werden nur Pfade mit demselben Ergebnis." }] }],
        level === 1
          ? "Im Baum stehen Werte an den Verzweigungen und am Ende der 4 Pfade. Welche Werte sind Anteile, welche Produkte?"
          : level === 2
            ? "Im Baum gibt es 2 Verzweigungen und 4 Pfadenden. Was ist der Unterschied zwischen den Werten dort?"
            : "Im Baum gibt es 2 Stufen und 4 Pfadenden. Woran erkennst du einen Astwert, und wie entsteht daraus ein Pfadwert?",
        "Astwert: Anteil auf dieser Stufe. Pfadwert: Produkt der Astwerte entlang des Pfades.", [
          L("Astwert", `Ein Astwert steht an einer Verzweigung. Er sagt, welcher Anteil auf dieser Stufe zu diesem Ast gehört, zum Beispiel ${decS(p[0])} bei „${fH[0]}“.`),
          L("Pfadwert", "Ein Pfadwert steht am Ende eines Pfades. Er gehört zu allen Ästen dieses Pfades zusammen und ist ihr Produkt.", [`${decS(p[0])} · ${decS(q[0][0])} = ${decS(c[0][0])}`]),
          L("Antwort", "Astwerte stehen an den Verzweigungen, Pfadwerte am Pfadende. Das Produkt der Astwerte entlang des Pfades ist der Pfadwert."),
        ])],
  };
});

// --- vierfeld-baum-absolut ---------------------------------------------------------

const baumAbsolut = block("vierfeld-baum-absolut", (level, rng) => {
  const everyday = (level === 1 ? ["schulweg", "brille", "frühstück", "instrument", "tablet", "bibliothek"] : ["brille", "instrument", "tablet", "bibliothek"]).map(ctxByKey);
  const isTest = level > 1 && rng() < 0.7;
  const x = isTest ? pick(rng, TEST_CTX) : pick(rng, everyday);
  const N = level === 1 ? 1000 : 10000;
  const halfHalf = ["schulweg", "instrument", "frühstück"].includes(x.key);
  const { p, q } = retry(() => {
    let p: number, q0: number, q1: number;
    if (isTest) { p = pick(rng, PREV[x.key]); q0 = pick(rng, [80, 85, 90, 95, 98]); q1 = pick(rng, [2, 3, 5, 10, 15, 20]); }
    else {
      p = halfHalf ? randInt(rng, 4, 6) * 10 : randInt(rng, 2, 8) * 10;
      const r = pickRates(rng, x, level === 1 ? 10 : 1);
      if (r) [q0, q1] = r; else { q0 = randInt(rng, 1, 9) * 10; q1 = randInt(rng, 1, 9) * 10; }
    }
    if (q0 === q1) return null;
    const cnt = [N * p / 100, N * (100 - p) / 100];
    if (![cnt[0] * q0 / 100, cnt[1] * q1 / 100].every(Number.isInteger)) return null;
    return { p, q: [q0, q1] };
  });
  const n1 = [(N * p) / 100, (N * (100 - p)) / 100];
  const n2 = [[(n1[0] * q[0]) / 100, (n1[0] * (100 - q[0])) / 100], [(n1[1] * q[1]) / 100, (n1[1] * (100 - q[1])) / 100]];
  const pp = [p, r9(100 - p)], qq = [[q[0], r9(100 - q[0])], [q[1], r9(100 - q[1])]];
  const tree: Content = {
    t: "tree", root: fmt(N),
    children: [0, 1].map((i) => ({
      label: [`${x.row.heads[i]}: `, ngap(n1[i], { mistakes: [mistake(pp[i], "Das ist der Prozentsatz – gesucht ist die Anzahl.")] })], p: [pctS(pp[i])],
      children: [0, 1].map((j) => ({ label: [`${x.col.heads[j]}: `, ngap(n2[i][j], { mistakes: [mistake((N * qq[i][j]) / 100, `Die ${pctS(qq[i][j])} beziehen sich nur auf „${x.row.heads[i]}“ (${fmt(n1[i])}), nicht auf alle ${fmt(N)}.`)] })], p: [pctS(qq[i][j])] })),
    })),
  };
  const lines = `${pctS(pp[0])} der ${x.who.pl} sind ${x.row.pl[0]}. ${pctS(q[0])} der ${x.row.gen[0]} und ${pctS(q[1])} der ${x.row.gen[1]} ${colMain(x.col, 0)}.`;
  const col0 = n2[0][0] + n2[1][0];
  const treeShow: Content = {
    t: "tree", root: fmt(N),
    children: [0, 1].map((i) => ({
      label: [`${x.row.heads[i]}: ${fmt(n1[i])}`], p: [pctS(pp[i])],
      children: [0, 1].map((j) => ({ label: [`${x.col.heads[j]}: ${fmt(n2[i][j])}`], p: [pctS(qq[i][j])] })),
    })),
  };
  const w1 = [
    L("Gedachte Gruppe", `Rechne mit einer Gruppe von ${fmt(N)}. Das ist das Ganze – 100 %. Die Prozentangaben sagen dir dann, wie viele davon in welchem Ast landen.`, [`Ganzes: ${fmt(N)}`]),
    L("Erste Stufe", "Berechne den Prozentsatz der ganzen Gruppe.", [0, 1].map((i) => `${x.row.heads[i]}: ${pctS(pp[i])} von ${fmt(N)} = ${fmt(n1[i])}`)),
    L("Zweite Stufe", "Der zweite Prozentsatz gilt nur für die Teilgruppe der ersten Stufe, nicht für alle. Rechne darum mit der Teilgruppe.", [0, 1].map((i) => `${x.row.heads[i]} → ${x.col.heads[0]}: ${pctS(qq[i][0])} von ${fmt(n1[i])} = ${fmt(n2[i][0])}`)),
    L("Rest durch Subtrahieren", "Der Rest der Teilgruppe landet im anderen Ast.", [0, 1].map((i) => `${x.row.heads[i]} → ${x.col.heads[1]}: ${fmt(n1[i])} − ${fmt(n2[i][0])} = ${fmt(n2[i][1])}`), [treeShow]),
  ];
  const step1 = { ...step(`Trage die erwarteten Anzahlen für eine gedachte Gruppe von ${fmt(N)} ein.`, [tree],
    level === 1
      ? `Die gedachte Gruppe hat ${fmt(N)} Personen. Wie viele gehören zu den ${x.row.dat[0]}?`
      : level === 2
        ? `Die gedachte Gruppe hat ${fmt(N)} ${x.who.pl}, ${pctS(pp[0])} davon sind ${x.row.pl[0]}. Welche 2 Anzahlen stehen an der ersten Stufe?`
        : `Die gedachte Gruppe hat ${fmt(N)} Personen, ${fmt(pp[0])} % davon sind ${x.row.pl[0]}. Welche 2 Teilgruppen entstehen an der ersten Stufe?`,
    `${pp.map((pi, i) => `${pctS(pi)} von ${fmt(N)} = ${fmt(n1[i])}`).join("; ")}; ${[0, 1].map((i) => `${pctS(qq[i][0])} von ${fmt(n1[i])} = ${fmt(n2[i][0])}`).join("; ")}; der Rest durch Subtrahieren.`, w1),
    hintRetry: level === 1
      ? `Beginne bei der ersten Stufe: ${pctS(pp[0])} von ${fmt(N)}. Danach rechnest du die zweite Stufe von dieser Teilgruppe aus.`
      : `An der ersten Stufe rechnest du ${pctS(pp[0])} und ${pctS(pp[1])} von ${fmt(N)}. Die zweite Stufe gilt nur für die jeweilige Teilgruppe.` };
  const onePath = "Das ist nur ein Pfad. Addiere beide Anzahlen mit diesem Ergebnis.";
  const step2 = level === 1
    ? { ...step(`Welcher Anteil aller ${x.who.pl} ${colMain(x.col, 0, false)}? Gib ihn als gekürzten Bruch an.`, [P("Anteil: ", fgap([col0, N], wfs(wf([n2[0][0], N], onePath), wf([n2[1][0], N], onePath))))],
      `„${x.col.heads[0]}“ kommt an 2 Knoten vor. Welche 2 Anzahlen addierst du?`, `${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}; ${fracChain(col0, N)}`, [
        L("Knoten sammeln", `„${x.col.heads[0]}“ kommt an zwei Knoten vor: bei „${x.row.heads[0]}“ (${fmt(n2[0][0])}) und bei „${x.row.heads[1]}“ (${fmt(n2[1][0])}). Beide gehören zum Ereignis.`),
        L("Addieren", "Zähle die Anzahlen beider Knoten zusammen.", [`${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}`]),
        L("Anteil als Bruch", `Teile durch die Gruppengröße ${fmt(N)} und kürze.`, [fracChain(col0, N)]),
      ]),
      hintRetry: `Zähle zuerst die beiden Knoten mit „${x.col.heads[0]}“: ${fmt(n2[0][0])} + ${fmt(n2[1][0])}. Beide gehören zum Ereignis.` }
    : level === 2
    ? { ...step(`Wie viel Prozent aller ${x.who.pl} ${colMain(x.col, 0)}?`, [P("Anteil: ", pctGap(pctOf(col0, N), undefined, [mistake(pctOf(n2[0][0], N), onePath), mistake(pctOf(n2[1][0], N), onePath), mistake(col0, `Das ist die Anzahl. Teile durch ${fmt(N)}.`)]))],
      `Addiere die Anzahlen aller Knoten „${x.col.heads[0]}“ und teile durch ${fmt(N)}; runde dabei nicht, sondern gib den genauen Prozentwert an.`, `${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}; ${fmt(col0)} : ${fmt(N)} = ${pctS(pctOf(col0, N))}`, [
        L("Knoten sammeln", `„${x.col.heads[0]}“ kommt an zwei Knoten vor: bei „${x.row.heads[0]}“ (${fmt(n2[0][0])}) und bei „${x.row.heads[1]}“ (${fmt(n2[1][0])}). Beide gehören zum Ereignis.`),
        L("Addieren", "Zähle die Anzahlen beider Knoten zusammen.", [`${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}`]),
        L("In Prozent", `Teile durch die Gruppengröße ${fmt(N)}. Das Ergebnis ist genau, du musst nicht runden.`, [`${fmt(col0)} : ${fmt(N)} = ${pctS(pctOf(col0, N))}`]),
      ]),
      hintRetry: `Beginne mit den beiden Knoten „${x.col.heads[0]}“: ${fmt(n2[0][0])} + ${fmt(n2[1][0])}. Beide zählen zum Ereignis.` }
    : { ...step(`Welcher Anteil der ${x.who.pl}, die ${colSub(x.col, 0)}, ist ${x.row.sg[0]}? Gib ihn als gekürzten Bruch an.`,
      [P("Anteil: ", fgap([n2[0][0], col0], wfs(wf([n2[0][0], N], `Bezugsgruppe sind nur die ${fmt(col0)} mit „${x.col.heads[0]}“, nicht alle.`), wf([n2[0][0], n1[0]], "Das ist der Anteil in der anderen Richtung."))))],
      `„${x.col.heads[0]}“ steht an 2 Knoten. Wie viele sind es zusammen, wie viele davon bei „${x.row.heads[0]}“?`, `${x.col.heads[0]} insgesamt: ${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}; davon ${x.row.heads[0]}: ${fmt(n2[0][0])}; ${fracChain(n2[0][0], col0)}`, [
        L("Neues Ganzes", `Man weiß schon: „${x.col.heads[0]}“. Das Ganze sind darum alle Knoten „${x.col.heads[0]}“: bei „${x.row.heads[0]}“ ${fmt(n2[0][0])} und bei „${x.row.heads[1]}“ ${fmt(n2[1][0])}.`, [`${fmt(n2[0][0])} + ${fmt(n2[1][0])} = ${fmt(col0)}`]),
        L("Günstige Fälle", `Davon sind „${x.row.heads[0]}“: ${fmt(n2[0][0])}.`, [`Günstige: ${fmt(n2[0][0])}`]),
        L("Bruch bilden", `Teile die günstigen Fälle durch das neue Ganze – nicht durch alle ${fmt(N)}.`, [fracChain(n2[0][0], col0)]),
      ]),
      hintRetry: `Die Bezugsgruppe sind beide Knoten „${x.col.heads[0]}“, unten sind es ${fmt(n2[1][0])}. Im Zähler steht nur der obere Knoten bei „${x.row.heads[0]}“.` };
  return { context: x.key, intro: [P(x.intro), P(lines)], steps: [step1, step2] };
});

// --- vierfeld-baum-umkehren --------------------------------------------------------

const umkehren = block("vierfeld-baum-umkehren", (level, rng) => {
  const ct = level === 1 ? ctxTable(rng, CTX, 40, 200) : null;
  const x = ct ? ct.x : bigCtx(rng);
  const { rh, ch } = heads(x);
  if (ct) {
    const n = ct.n;
    const v = full(ct.inner);
    const first = tree2(rh, ch, (i) => [fx(v[i][2], n)], (i, j) => [fx(v[i][j], v[i][2])]);
    const rev = tree2(ch, rh, (j) => [fgap([v[2][j], n])], (j, i) => [fgap([v[i][j], v[2][j]], wf([v[i][j], v[i][2]], "Das ist der Wert aus dem ersten Baum. Im umgekehrten Baum teilst du durch die Spaltensumme."))]);
    return {
      context: x.key,
      intro: [P(x.intro), ffShow(rh, ch, v), P({ bold: "Baum mit erster Stufe " + rh.join(" / ") }), first],
      steps: [{ ...step(`Stelle den umgekehrten Baum auf (erste Stufe: ${ch.join(" / ")}). Gib die Brüche gekürzt an.`, [rev],
        `In der Tafel steht im Feld „${rh[0]} / ${ch[0]}“ die Zahl ${fmt(v[0][0])}. Welche 2 Spaltensummen bilden die erste Stufe des neuen Baums?`,
        ch.map((h, j) => `${h}: ${fracChain(v[2][j], n)}; ${rh.map((r, i) => `${r}: ${fracChain(v[i][j], v[2][j])}`).join(", ")}`).join(" · "),
        treeWorked(ch, rh, [[v[0][0], v[1][0]], [v[0][1], v[1][1]]], n, "frac", { lead: [
          L("Richtung wechseln", `Im ersten Baum kam zuerst ${rh.join(" / ")}, jetzt kommt zuerst ${ch.join(" / ")}. Darum brauchst du die Summen der Spalten als erste Stufe und teilst für die zweite Stufe durch die Spaltensumme.`),
        ] })),
        hintRetry: `Die erste Stufe sind die Spaltensummen. Für „${ch[0]}“ zählst du zuerst die beiden Felder dieser Spalte: ${fmt(v[0][0])} + ${fmt(v[1][0])}.` }],
    };
  }
  const { p, q, c } = retry(() => {
    const md = model(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], level === 3 ? 0.05 : 0.1, x);
    const v = full(md.c);
    const ok = [0, 1].every((j) => [0, 1].every((i) => roundSafe(md.c[i][j] / v[2][j], level === 3 ? 3 : 2) && roundSafe((100 * md.c[i][j]) / v[2][j], 1)));
    return ok ? md : null;
  });
  const v = full(c);
  const first = tree2(rh, ch, (i) => [decS(p[i])], (i, j) => [decS(q[i][j])]);
  const intro = [P(`${x.intro} Das Baumdiagramm beschreibt die Wahrscheinlichkeiten für ${randomOne(x)}.`), first];
  if (level === 2) {
    const wU1 = [
      L("Pfade multiplizieren", "Jeder Pfad des ersten Baums gehört zu einem inneren Feld. Der zweite Ast gilt nur innerhalb der Gruppe der ersten Stufe, darum multiplizierst du entlang des Pfades.", rh.flatMap((r, i) => ch.map((h, j) => `${r} / ${h}: ${decS(p[i])} · ${decS(q[i][j])} = ${decS(c[i][j])}`))),
      L("Ränder addieren", "Die Randsummen entstehen durch Addieren der inneren Felder. Unten rechts steht 1.", [...rh.map((r, i) => `Summe ${r}: ${decS(c[i][0])} + ${decS(c[i][1])} = ${decS(p[i])}`), ...ch.map((h, j) => `Summe ${h}: ${decS(c[0][j])} + ${decS(c[1][j])} = ${decS(v[2][j])}`)], [ffShow(rh, ch, v, decS)]),
    ];
    const wU2 = [
      L("Richtung wechseln", `Im umgekehrten Baum beginnt die erste Stufe mit ${ch.join(" / ")}. Ihre Anteile sind die Summen der Spalten aus der Tafel.`, ch.map((h, j) => `${h}: ${decS(v[2][j])}`)),
      L("Zweite Stufe", "Der zweite Ast ist das innere Feld geteilt durch die Summe der Spalte (das ist die erste Stufe des neuen Baums). Runde auf Hundertstel.", ch.flatMap((h, j) => rh.map((r, i) => `${h} → ${r}: ${decS(c[i][j])} : ${decS(v[2][j])} ≈ ${decS(roundTo(c[i][j] / v[2][j], 2))}`))),
      L("Kontrolle", "An jeder Verzweigung müssen die beiden Äste zusammen etwa 1 ergeben.", ch.map((h, j) => `${h}: ${decS(roundTo(c[0][j] / v[2][j], 2))} + ${decS(roundTo(c[1][j] / v[2][j], 2))} = ${decS(r9(roundTo(c[0][j] / v[2][j], 2) + roundTo(c[1][j] / v[2][j], 2)))}`), [tree2(ch, rh, (j) => [decS(v[2][j])], (j, i) => [decS(roundTo(c[i][j] / v[2][j], 2))])]),
    ];
    const tafel = ffC(rh, ch, (r, cc) => (r === 2 && cc === 2 ? ["1"] : [ngap(v[r][cc], { decimal: true, mistakes: r < 2 && cc < 2 ? [mistake(q[r][cc], "Das ist nur der Ast. Multipliziere entlang des Pfades.")] : [] })]));
    const rev = tree2(ch, rh, (j) => [ngap(v[2][j], { decimal: true })], (j, i) => [ngap(c[i][j] / v[2][j], { decimal: true, round: 2, mistakes: [mistake(q[i][j], "Das ist der Wert aus dem ersten Baum – dort ist die Richtung umgekehrt."), mistake(c[i][j], "Das ist der Pfadwert. Teile noch durch die Spaltensumme.")] })]);
    return {
      context: x.key, intro,
      steps: [
        { ...step("Berechne zuerst die Vierfeldertafel.", [tafel],
          `Im ersten Baum steht am ersten Ast ${decS(p[0])}. Wie kommst du mit den 2 Astwerten auf ein inneres Feld der Tafel?`,
          rh.map((r, i) => ch.map((h, j) => `${r} / ${h}: ${decS(p[i])} · ${decS(q[i][j])} = ${decS(c[i][j])}`).join("; ")).join("; "), wU1),
          hintRetry: `Jeder Pfad ergibt ein Feld: Multipliziere zuerst ${decS(p[0])} · ${decS(q[0][0])} für „${rh[0]} / ${ch[0]}“.` },
        { ...step(`Stelle den umgekehrten Baum auf (erste Stufe: ${ch.join(" / ")}). Runde die zweite Stufe auf Hundertstel.`, [rev],
          `Die Tafel hat 2 Spalten. Welche Summe gehört zur Spalte „${ch[0]}“ im neuen Baum?`,
          ch.map((h, j) => `${h}: ${decS(v[2][j])}; ${rh.map((r, i) => `${r}: ${decS(c[i][j])} : ${decS(v[2][j])} ≈ ${decS(roundTo(c[i][j] / v[2][j], 2))}`).join(", ")}`).join(" · "), wU2),
          hintRetry: `Für die erste Stufe „${ch[0]}“ addierst du zuerst die beiden Pfadwerte: ${decS(p[0])} · ${decS(q[0][0])} und ${decS(p[1])} · ${decS(q[1][0])}.` },
      ],
    };
  }
  const I = randInt(rng, 0, 1), J = randInt(rng, 0, 1);
  const target = r9((100 * c[I][J]) / v[2][J]);
  const rev = tree2(ch, rh, () => null, (j, i) => (j === J && i === I ? [pctGap(target, 1, [mistake(r9(q[I][J] * 100), "Das ist der Wert aus dem ersten Baum – dort ist die Richtung umgekehrt."), mistake(r9(c[I][J] * 100), `Das ist der Pfadwert. Teile noch durch P(${ch[J]}).`)])] : null));
  const wU3 = [
    L("Gesuchter Ast", `Man weiß schon: ${evCol(x, J)} Das ist die erste Stufe des umgekehrten Baums: „${ch[J]}“. Gesucht ist der Anteil von „${rh[I]}“ darunter – der Ast „${ch[J]}“ → „${rh[I]}“.`),
    L("Pfadwert", `Der Pfad „${rh[I]} / ${ch[J]}“ im ersten Baum: erster Ast mal zweiter Ast.`, [`${decS(p[I])} · ${decS(q[I][J])} = ${decS(c[I][J])}`]),
    L(`Erste Stufe: P(${ch[J]})`, `Der erste Ast des neuen Baums ist die Wahrscheinlichkeit für „${ch[J]}“. Dazu gehören beide Pfade, die bei „${ch[J]}“ enden. Addiere ihre Pfadwerte.`, [`${rh[0]} / ${ch[J]}: ${decS(p[0])} · ${decS(q[0][J])} = ${decS(c[0][J])}`, `${rh[1]} / ${ch[J]}: ${decS(p[1])} · ${decS(q[1][J])} = ${decS(c[1][J])}`, `P(${ch[J]}) = ${decS(c[0][J])} + ${decS(c[1][J])} = ${decS(v[2][J])}`]),
    L("Zweite Stufe", `Der gesuchte Ast ist der Pfadwert geteilt durch P(${ch[J]}). Das Ergebnis schreibst du in Prozent, gerundet auf Zehntel.`, [`${decS(c[I][J])} : ${decS(v[2][J])} ${apx(target)}`]),
  ];
  return {
    context: x.key, intro,
    steps: [{ ...step(`Man weiß: ${evCol(x, J)} ${askRow(x, I)} Trage den Wert in Prozent am passenden Ast des umgekehrten Baums ein.`, [rev],
      `Für den neuen Ast brauchst du P(${ch[J]}). Welche 2 Pfade enden bei „${ch[J]}“ und wie addierst du sie?`,
      `P(${ch[J]}) = ${decS(c[0][J])} + ${decS(c[1][J])} = ${decS(v[2][J])}; ${decS(c[I][J])} : ${decS(v[2][J])} ${apx(target)}`, wU3),
      hintRetry: `Berechne zuerst die beiden Pfade zu „${ch[J]}“: ${decS(p[0])} · ${decS(q[0][J])} und ${decS(p[1])} · ${decS(q[1][J])}.` }],
  };
});

// --- vierfeld-test-positiv ---------------------------------------------------------

const testPositiv = block("vierfeld-test-positiv", (level, rng) => {
  const x = pick(rng, TEST_CTX.filter((t) => (level === 3 ? ["krankheit", "akku", "allergie"] : ["krankheit", "akku", "allergie", "zecken", "pilze"]).includes(t.key)));
  const { rh, ch } = heads(x);
  const N = 100000;
  const make = (prev: number, sens: number, fpr: number) => {
    const sick = (N * prev) / 100, healthy = N - sick;
    const tp = (sick * sens) / 100, fp = (healthy * fpr) / 100;
    const inner = [[tp, sick - tp], [fp, healthy - fp]];
    return { v: full(inner), ppv: r9((100 * tp) / (tp + fp)) };
  };
  const { prev, sens, fpr, prev2 } = retry(() => {
    const prev = level === 3 ? pick(rng, x.key === "allergie" ? [1] : [0.1, 0.2]) : pick(rng, PREV[x.key]);
    const sens = pick(rng, [90, 95, 98, 99]), fpr = pick(rng, [1, 2, 3, 5]);
    const prev2 = r9(prev * 10);
    if (!roundSafe(make(prev, sens, fpr).ppv, 1) || (level === 3 && !roundSafe(make(prev2, sens, fpr).ppv, 1))) return null;
    return { prev, sens, fpr, prev2 };
  });
  const A = make(prev, sens, fpr);
  const facts = (pv: number) => `${fmt(pv)} % der ${x.who.pl} sind ${x.row.pl[0]}. ${sens} % der ${x.row.gen[0]} ${colMain(x.col, 0)}, aber auch ${fpr} % der ${x.row.gen[1]}.`;
  const question = `Wie viel Prozent der ${x.who.pl}, die ${colSub(x.col, 0)}, sind ${x.row.pl[0]}?`;
  const tafelGap = (v: number[][], givenMargins: boolean) => ffC(rh, ch, (r, cc) => {
    if (r === 2 && cc === 2) return [fmt(N)];
    if (givenMargins && cc === 2) return [fmt(v[r][cc])];
    return [ngap(v[r][cc], { width: 6, mistakes: r === 1 && cc === 0 ? [mistake((N * fpr) / 100, `Die ${fpr} % beziehen sich nur auf die ${fmt(v[1][2])} ${x.row.gen[1]}, nicht auf alle.`)] : r === 0 && cc === 0 ? [mistake((N * sens) / 100, `Die ${sens} % beziehen sich nur auf die ${fmt(v[0][2])} ${x.row.gen[0]}.`)] : [] })];
  });
  const ppvGap = (d: typeof A) => pctGap(d.ppv, 1, [mistake(sens, `Das ist der Anteil in der anderen Richtung: „${ch[0]}“ unter den ${x.row.dat[0]}.`), mistake(r9((100 * d.v[0][0]) / N), `Das ist der Anteil an allen. Bezugsgruppe sind nur die mit „${ch[0]}“.`)]);
  const tafelExpl = (d: typeof A, pv: number) => `${fmt(pv)} % von ${fmt(N)} = ${fmt(d.v[0][2])}; ${sens} % davon = ${fmt(d.v[0][0])}; ${fpr} % von ${fmt(d.v[1][2])} = ${fmt(d.v[1][0])}; der Rest über die Summen.`;
  const ppvExpl = (d: typeof A) => `${fmt(d.v[0][0])} von ${fmt(d.v[2][0])} mit „${ch[0]}“: ${fmt(d.v[0][0])} : ${fmt(d.v[2][0])} ${apx(d.ppv)}`;
  const intro = [P(`${x.intro} ${facts(prev)}`), P(`Rechne mit einer gedachten Gruppe von ${fmt(N)}.`)];
  const tafelW = (d: typeof A, pv: number, given: boolean): WorkedLine[] => {
    const sick = d.v[0][2], healthy = d.v[1][2];
    return [
      L("Gedachte Gruppe", `Rechne mit ${fmt(N)}. Das ist das Ganze – unten rechts in der Tafel.`, [`Gesamt: ${fmt(N)}`]),
      given
        ? L("Zeilensummen", `Die Zeilensummen stehen schon in der Tafel: ${fmt(sick)} ${x.row.cnt[0]} und ${fmt(healthy)} ${x.row.cnt[1]}.`, [`Summe ${rh[0]}: ${fmt(sick)}`, `Summe ${rh[1]}: ${fmt(healthy)}`])
        : L("Zeilensummen", `${fmt(pv)} % der Gruppe sind ${x.row.pl[0]}. Die übrigen sind ${x.row.pl[1]}.`, [`Summe ${rh[0]}: ${fmt(pv)} % von ${fmt(N)} = ${fmt(sick)}`, `Summe ${rh[1]}: ${fmt(N)} − ${fmt(sick)} = ${fmt(healthy)}`]),
      L(`Test bei „${rh[0]}“`, `Die Prozentangabe ${sens} % gilt nur für die ${x.row.gen[0]}, nicht für alle. Rechne darum mit ${fmt(sick)}.`, [`${rh[0]} / ${ch[0]}: ${sens} % von ${fmt(sick)} = ${fmt(d.v[0][0])}`]),
      L(`Test bei „${rh[1]}“`, `Auch unter den ${x.row.dat[1]} gibt es das Ergebnis „${ch[0]}“. Die ${fpr} % gelten nur für diese Gruppe.`, [`${rh[1]} / ${ch[0]}: ${fpr} % von ${fmt(healthy)} = ${fmt(d.v[1][0])}`]),
      L("Rest und Spaltensummen", "Der Rest einer Zeile steht jeweils in der zweiten Spalte. Die Summen der Spalten entstehen durch Addieren.", [
        `${rh[0]} / ${ch[1]}: ${fmt(sick)} − ${fmt(d.v[0][0])} = ${fmt(d.v[0][1])}`, `${rh[1]} / ${ch[1]}: ${fmt(healthy)} − ${fmt(d.v[1][0])} = ${fmt(d.v[1][1])}`,
        `Summe ${ch[0]}: ${fmt(d.v[0][0])} + ${fmt(d.v[1][0])} = ${fmt(d.v[2][0])}`, `Summe ${ch[1]}: ${fmt(d.v[0][1])} + ${fmt(d.v[1][1])} = ${fmt(d.v[2][1])}`], [ffShow(rh, ch, d.v)]),
    ];
  };
  const ppvW = (d: typeof A): WorkedLine[] => [
    L("Bezugsgruppe", `Gefragt ist der Anteil unter allen mit „${ch[0]}“. Das Ganze ist deshalb die Summe der Spalte „${ch[0]}“: ${fmt(d.v[2][0])} – nicht die Gesamtzahl und nicht die Zeile.`, [`Ganzes: ${fmt(d.v[2][0])}`], [ffC(rh, ch, (r, c) => (c === 0 ? [{ bold: fmt(d.v[r][c]) }] : [fmt(d.v[r][c])]))]),
    L("Günstige Fälle", `Davon sind ${x.row.pl[0]}: das Feld „${rh[0]} / ${ch[0]}“.`, [`Günstige: ${fmt(d.v[0][0])}`]),
    L("Teilen", "Teile die günstigen Fälle durch das Ganze und schreibe das Ergebnis in Prozent (gerundet auf Zehntel).", [`${fmt(d.v[0][0])} : ${fmt(d.v[2][0])} ${apx(d.ppv)}`]),
    L("Nicht verwechseln", `${sens} % ist etwas anderes: Das ist der Anteil „${ch[0]}“ unter den ${x.row.dat[0]} (Zeile). Hier ist aber die Spalte das Ganze.`),
  ];
  if (level <= 2) {
    const steps = [];
    if (level === 1) {
      const buckets = ["mehr als 90 %", "zwischen 50 % und 90 %", "weniger als 50 %"];
      const b = A.ppv > 90 ? 0 : A.ppv >= 50 ? 1 : 2;
      steps.push(step(`Schätze zuerst: ${question}`, [{ t: "choice", options: buckets, answer: [b], mistakes: b === 2 ? [{ option: 0, message: `Das denken viele. Die Tafel zeigt gleich, warum es anders ist: Es gibt sehr viel mehr ${x.row.cnt[1]} als ${x.row.cnt[0]}.` }, { option: 1, message: `Das denken viele. Die Tafel zeigt gleich, warum es anders ist: Es gibt sehr viel mehr ${x.row.cnt[1]} als ${x.row.cnt[0]}.` }] : [] }],
        `Nur ${fmt(prev)} % der ${x.who.pl} sind ${x.row.pl[0]}, aber der Test schlägt bei ${x.row.gen[1]} an. Was bedeutet das für den Anteil unter allen mit „${ch[0]}“?`, `Tatsächlich sind es etwa ${pctS(roundTo(A.ppv, 1))}.`, [
          L("Viele oder wenige?", `Von ${fmt(N)} sind ${fmt(A.v[0][2])} ${x.row.pl[0]} und ${fmt(A.v[1][2])} ${x.row.pl[1]}. Die ${x.row.gen[1]} sind also ${A.v[1][2] > A.v[0][2] ? "viel mehr" : "weniger"}.`, [`${rh[0]}: ${fmt(A.v[0][2])}`, `${rh[1]}: ${fmt(A.v[1][2])}`]),
          L("Treffer in beiden Gruppen", `Bei den ${x.row.dat[0]} gibt es ${fmt(A.v[0][0])} mit „${ch[0]}“. Aber auch unter den ${x.row.dat[1]} gibt es ${fmt(A.v[1][0])} mit „${ch[0]}“.`, [`${rh[0]}: ${fmt(A.v[0][0])}`, `${rh[1]}: ${fmt(A.v[1][0])}`]),
          L("Einschätzung", `Alle mit „${ch[0]}“ zusammen: ${fmt(A.v[2][0])}. Davon sind nur ${fmt(A.v[0][0])} wirklich ${x.row.pl[0]}. Das ist ein Anteil von etwa ${pctS(roundTo(A.ppv, 1))}. ${A.ppv < 50 ? "Das ist weniger, als viele denken." : "Das ist ein hoher Anteil."}`, [`Anteil: ${fmt(A.v[0][0])} von ${fmt(A.v[2][0])}`]),
        ]));
    }
    steps.push({ ...step("Vervollständige die Tafel mit Anzahlen.", [tafelGap(A.v, level === 1)],
      level === 1
        ? `Die gedachte Gruppe hat ${fmt(N)} Personen. ${fmt(prev)} % davon sind ${x.row.pl[0]}: Wie viele?`
        : `Die Tafel startet mit ${fmt(N)} in der Ecke. Wie viele sind es in der Zeile „${rh[0]}“?`, tafelExpl(A, prev), tafelW(A, prev, level === 1)),
      hintRetry: level === 1
        ? `Unter den ${x.row.gen[0]} stehen ${fmt(A.v[0][2])}. Rechne ${sens} % davon: ${decS(sens / 100)} · ${fmt(A.v[0][2])}.`
        : `Rechne zuerst ${decS(prev / 100)} · ${fmt(N)} für die Zeilensumme „${rh[0]}“. Danach gilt der Test-Prozentsatz nur für diese Gruppe.` });
    steps.push({ ...step(question, [P(ppvGap(A))],
      level === 1
        ? `Gefragt ist der Anteil unter allen mit „${ch[0]}“, nicht unter allen ${fmt(N)}. Welche 2 Zahlen bilden den Bruch?`
        : `Nur ${fmt(prev)} % der ${x.who.pl} sind ${x.row.pl[0]}, und gefragt ist nur die Spalte „${ch[0]}“. Welche 2 Zahlen bilden den Bruch?`, ppvExpl(A), ppvW(A)),
      hintRetry: `Zähle zuerst alle mit „${ch[0]}“: ${fmt(A.v[0][0])} + ${fmt(A.v[1][0])} = ${fmt(A.v[2][0])}. Im Zähler stehen nur die Treffer der ${x.row.dat[0]}.` });
    return { context: x.key, intro, steps };
  }
  const B = make(prev2, sens, fpr);
  const reliable = "Je häufiger das Merkmal ist, desto zuverlässiger ist ein positives Ergebnis.";
  const opts = shuffle(rng, [
    reliable,
    "Das Ergebnis ändert sich nicht, weil der Test derselbe ist.",
    "Je häufiger das Merkmal ist, desto unzuverlässiger ist ein positives Ergebnis.",
    "Der Anteil verzehnfacht sich genau, weil sich die Häufigkeit verzehnfacht.",
  ]);
  return {
    context: x.key,
    intro: [...intro, P(`Für ${fmt(prev)} % ergibt sich diese Tafel:`), ffShow(rh, ch, A.v)],
    steps: [
      { ...step(`Jetzt sind ${fmt(prev2)} % der ${x.who.pl} ${x.row.pl[0]}. Vervollständige die Tafel für diesen Fall.`, [tafelGap(B.v, false)],
        `Der Test bleibt derselbe, nur ${fmt(prev2)} % statt ${fmt(prev)} % sind ${x.row.pl[0]}. Welche Zeilensumme ändert sich dadurch?`, tafelExpl(B, prev2), tafelW(B, prev2, false)),
        hintRetry: `Schreibe ${fmt(prev2)} % als ${decS(prev2 / 100)}. Multipliziere mit ${fmt(N)}.` },
      { ...step(question, [P(`bei ${fmt(prev)} %: `, ppvGap(A)), P(`bei ${fmt(prev2)} %: `, ppvGap(B))],
        `Bei beiden Tafeln ist das Ganze die Summe der Spalte „${ch[0]}“. Welche 2 Zahlen teilst du jeweils?`, `${ppvExpl(A)} · ${ppvExpl(B)}`, [
        ...ppvW(A).slice(0, 3).map((l) => ({ ...l, title: `${fmt(prev)} %: ${l.title}` })),
        ...ppvW(B).slice(0, 3).map((l) => ({ ...l, title: `${fmt(prev2)} %: ${l.title}` })),
      ]),
        hintRetry: `In der ersten Tafel zählst du zuerst alle mit „${ch[0]}“: ${fmt(A.v[0][0])} + ${fmt(A.v[1][0])}.` },
      step("Was zeigt der Vergleich?", [{ t: "choice", options: opts, answer: [opts.indexOf(reliable)] }],
        `Vergleiche die beiden Anteile bei ${fmt(prev)} % und ${fmt(prev2)} %. Wie stark unterscheiden sie sich?`, `${pctS(roundTo(A.ppv, 1))} gegen ${pctS(roundTo(B.ppv, 1))}: Bei häufigerem Merkmal ist ein positives Ergebnis zuverlässiger – aber nicht genau zehnmal so zuverlässig.`, [
        L("Beide Werte", `Bei ${fmt(prev)} % ist ein positives Ergebnis nur zu etwa ${pctS(roundTo(A.ppv, 1))} richtig, bei ${fmt(prev2)} % zu etwa ${pctS(roundTo(B.ppv, 1))}.`, [`${fmt(prev)} %: ${pctS(roundTo(A.ppv, 1))}`, `${fmt(prev2)} %: ${pctS(roundTo(B.ppv, 1))}`]),
        L("Richtige und falsche Treffer", `Der Test erkennt immer ${sens} % der ${x.row.gen[0]} und meldet bei ${fpr} % der ${x.row.gen[1]} fälschlich „${ch[0]}“. Wenn es mehr ${x.row.pl[0]} gibt, wächst die Zahl der echten Treffer, die falschen bleiben ähnlich viele.`, [`${fmt(prev)} %: ${fmt(A.v[0][0])} echte, ${fmt(A.v[1][0])} falsche`, `${fmt(prev2)} %: ${fmt(B.v[0][0])} echte, ${fmt(B.v[1][0])} falsche`]),
        L("Antwort", "Je häufiger das Merkmal ist, desto zuverlässiger ist ein positives Ergebnis. Der Anteil verzehnfacht sich aber nicht, weil sich auch die Zahl der falschen Treffer auswirkt."),
      ]),
    ],
  };
});

// --- vierfeld-baum-aussagen --------------------------------------------------------

const aussagen = block("vierfeld-baum-aussagen", (level, rng) => {
  const x = bigCtx(rng);
  const paper = ["grippe", "schrauben", "tablet", "bibliothek", "tomaten"].includes(x.key) ? "Zeitung" : "Schülerzeitung";
  const { rh, ch } = heads(x);
  const { p, q, c } = retry(() => {
    const md = model(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 0.1, x);
    const v = full(md.c);
    const bayes = [0, 1].map((i) => [0, 1].map((j) => md.c[i][j] / v[2][j]));
    if (level === 3 && [0, 1].some((i) => [0, 1].some((j) => Math.abs(bayes[i][j] - md.q[i][j]) < 0.06 || !roundSafe(100 * bayes[i][j], 0)))) return null;
    return md;
  });
  const v = full(c);
  const pc = (z: number) => `${fmt(roundTo(z * 100, 0))} %`;
  const tree = tree2(rh, ch, (i) => [decS(p[i])], (i, j) => [decS(q[i][j])]);
  type St = { text: string; ok: boolean; why: string };
  const branch = (i: number, j: number, ok: boolean): St => {
    const val = ok ? q[i][j] : pick(rng, [q[1 - i][j], q[i][1 - j], c[i][j]].filter((z) => Math.abs(z - q[i][j]) > 0.02));
    return { text: `${pc(val)} der ${x.row.gen[i]} ${colMain(x.col, j)}.`, ok, why: `Ast ${rh[i]} → ${ch[j]}: ${decS(q[i][j])}` };
  };
  const first = (i: number, ok: boolean): St => ({ text: `${pc(ok ? p[i] : p[1 - i])} der ${x.who.pl} sind ${x.row.pl[i]}.`, ok, why: `erster Ast ${rh[i]}: ${decS(p[i])}` });
  const total = (j: number, ok: boolean): St => {
    const val = ok ? v[2][j] : pick(rng, [r9(q[0][j] + q[1][j]), c[0][j], c[1][j]].filter((z) => z <= 1 && Math.abs(z - v[2][j]) > 0.02));
    return { text: `Insgesamt ${pc(val)} der ${x.who.pl} ${colMain(x.col, j)}.`, ok, why: `${decS(c[0][j])} + ${decS(c[1][j])} = ${decS(v[2][j])}` };
  };
  const path = (i: number, j: number, ok: boolean): St => ({ text: `${pc(ok ? c[i][j] : q[i][j])} der ${x.who.pl} sind ${x.row.pl[i]} und ${andCol(x.col, j)}.`, ok, why: `${decS(p[i])} · ${decS(q[i][j])} = ${decS(c[i][j])}` });
  const swapped = (i: number, j: number, ok: boolean): St => ({ text: `${paper}: „Etwa ${pc(ok ? c[i][j] / v[2][j] : q[i][j])} der ${x.who.pl}, die ${colSub(x.col, j)}, sind ${x.row.pl[i]}.“`, ok, why: `${decS(c[i][j])} : ${decS(v[2][j])} ≈ ${pc(c[i][j] / v[2][j])}` });
  const truth = retry(() => { const t = [rng() < 0.5, rng() < 0.5, rng() < 0.5]; return t.some(Boolean) && t.some((z) => !z) ? t : null; });
  const r = () => randInt(rng, 0, 1);
  let sts: St[];
  const [c1, c2] = sample(rng, ALL_CELLS, 2);
  const j0 = r();
  if (level === 1) sts = [branch(c1[0], c1[1], truth[0]), first(r(), truth[1]), branch(c2[0], c2[1], truth[2])];
  else if (level === 2) sts = [total(j0, truth[0]), path(r(), r(), truth[1]), total(1 - j0, truth[2])];
  else sts = [swapped(0, r(), truth[0]), swapped(1, r(), truth[1]), branch(r(), r(), truth[2])];
  if (new Set(sts.map((z) => z.text)).size < 3) sts[2] = level === 2 ? path(1, 1, sts[2].ok) : first(0, sts[2].ok);
  const yn = ["stimmt", "stimmt nicht"];
  const reason = level === 1
    ? (() => {
      const r1 = "Am passenden Ast der zweiten Stufe ablesen.", r2 = "Die beiden Pfadwahrscheinlichkeiten addieren.", r3 = "Den ersten Ast durch den zweiten teilen.";
      const opts = shuffle(rng, [r1, r2, r3]);
      return {
        q: "Wie prüfst du Aussage 1 am Baumdiagramm?",
        opts,
        answer: opts.indexOf(r1),
        ms: [{ option: opts.indexOf(r2), message: "Addiert wird, wenn nach „insgesamt“ gefragt ist – hier steht die Gruppe an einem Ast der zweiten Stufe." }, { option: opts.indexOf(r3), message: "Geteilt wird beim umgekehrten Baum. Der Wert an diesem Ast steht direkt am Baum." }],
        hint: `Aussage 1 nennt eine Gruppe mit „der …“. Steht sie an der ersten oder zweiten Stufe, wo der Baum mit ${decS(p[0])} beginnt?`,
        expl: "Aussage 1 nennt eine Gruppe mit „der …“: Der Anteil steht am passenden Ast der zweiten Stufe.",
      };
    })()
    : level === 2
    ? (() => {
      const r1 = "Die Pfadwahrscheinlichkeiten beider Pfade mit diesem Ergebnis addieren.", r2 = "Den passenden Ast der zweiten Stufe ablesen.", r3 = "Den ersten Ast durch den zweiten teilen.";
      const opts = shuffle(rng, [r1, r2, r3]);
      return {
        q: "Wie prüfst du Aussage 1 am Baumdiagramm?",
        opts,
        answer: opts.indexOf(r1),
        ms: [{ option: opts.indexOf(r2), message: "Ein Ast liefert nur einen Pfad – „insgesamt“ meint beide Pfade mit diesem Ergebnis." }, { option: opts.indexOf(r3), message: "Geteilt wird beim umgekehrten Baum. Hier werden die Pfadwerte addiert." }],
        hint: `Am ersten Ast steht ${decS(p[0])}. „Insgesamt“ meint nicht 1 Pfad: Wie viele Pfade mit diesem Ergebnis addierst du?`,
        expl: `„Insgesamt“ bedeutet beide Pfade mit diesem Ergebnis: ${decS(c[0][j0])} + ${decS(c[1][j0])} = ${decS(r9(c[0][j0] + c[1][j0]))}.`,
      };
    })()
    : (() => {
      const r1 = "Die Bezugsgruppe steht auf der zweiten Stufe – die Bedingung ist vertauscht.", r2 = "Am zweiten Ast der Verzweigung ablesen.", r3 = "Die beiden Pfadwahrscheinlichkeiten addieren.";
      const opts = shuffle(rng, [r1, r2, r3]);
      return {
        q: "Wie prüfst du Aussage 1?",
        opts,
        answer: opts.indexOf(r1),
        ms: [{ option: opts.indexOf(r2), message: "Der zweite Ast gehört zur zweiten Stufe des Baums – dort steht hier die andere Bedingung." }, { option: opts.indexOf(r3), message: "Addiert werden Pfade mit demselben Ergebnis. Hier ist die Bedingung vertauscht." }],
        hint: `In der ${paper} steht die Bedingung nach „der …“. Auf welcher der 2 Stufen steht diese Gruppe?`,
        expl: `Die Bezugsgruppe in der ${paper} steht auf der zweiten Stufe des Baums – dort ist die Bedingung vertauscht.`,
      };
    })();
  const wA1 = [
    L("Vorgehen", level === 1 ? "Suche zu jeder Aussage den passenden Ast des Baums. Die Gruppe nach „der …“ ist die Gruppe der ersten Stufe, das Gefragte steht am Ast der zweiten Stufe." : level === 2 ? "Für „insgesamt“ addierst du die Pfadwerte aller Pfade mit diesem Ergebnis. Für „… und …“ multiplizierst du entlang eines einzigen Pfades." : `Prüfe in jeder Aussage, welche Gruppe die Bezugsgruppe ist (nach „der …“). Im Baum steht auf der zweiten Stufe der Anteil innerhalb der Gruppe der ersten Stufe.`),
    ...sts.map((z, idx) => L(`Aussage ${idx + 1}`, `${z.text} ${z.ok ? "Das stimmt – im Baum:" : "Das stimmt nicht – im Baum steht:"}`, [z.why])),
  ];
  const wA2 = [
    L("Aussage 1 ansehen", `Aussage 1 lautet: ${sts[0].text}`),
    L("Weg zur Prüfung", reason.expl),
    L("Andere Wege", reason.ms.map((mm) => mm.message).join(" ")),
  ];
  return {
    context: x.key,
    intro: [P(`${x.intro} Das Baumdiagramm beschreibt die Anteile.`), tree],
    steps: [{ ...step("Stimmen die Aussagen?", sts.map((z, idx) => P(`${idx + 1}. ${z.text} `, sel(yn, z.ok ? 0 : 1))),
      level === 1
        ? `Der Baum beginnt mit ${decS(p[0])}. Steht die Gruppe in jeder der 3 Aussagen an der ersten oder an der zweiten Stufe?`
        : level === 2
          ? `Im Baum steht am ersten Ast ${decS(p[0])}, „insgesamt“ meint 2 Pfade und „und“ meint 1 Pfad. Welche Aussage meint was?`
          : `In der ${paper} nennt jede der 3 Aussagen eine Bezugsgruppe nach „der …“. Steht sie im Baum auf der ersten oder auf der zweiten Stufe?`,
      sts.map((z, idx) => `${idx + 1}. ${z.ok ? "stimmt" : "stimmt nicht"} (${z.why})`).join(" · "), wA1),
      hintRetry: level === 1
        ? `Lies zuerst den Ast „${rh[c1[0]]} → ${ch[c1[1]]}“ ab: Dort steht ${decS(q[c1[0]][c1[1]])}. Vergleiche ihn mit Aussage 1.`
        : level === 2
          ? `Für „insgesamt“ zählst du beide Pfade mit diesem Ergebnis. Addiere zuerst ${decS(c[0][j0])} + ${decS(c[1][j0])}.`
          : `Die Bezugsgruppe in Aussage 1 steht auf der zweiten Stufe, nicht am ersten Ast mit ${decS(p[0])}. Teile einen Pfadwert durch die Summe der Spalte.` },
      step(reason.q, [{ t: "choice", options: reason.opts, answer: [reason.answer], mistakes: reason.ms }], reason.hint, reason.expl, wA2)],
  };
});

export const k10VierfeldBlocks: BlockDef[] = [
  winkelWkt, gestalten,
  merkmale, eintragen, ergaenzen, umrechnen, relErgaenzen, bezug, textProzente, fehlerFinden, sechsfeld,
  wktMerkmal, wktUnd, wktBedingt, zuordnen, vergleichen, stolper, erwartung,
  baumAusTafel, reihenfolge, tafelAusBaum, baumErgaenzen, baumAbsolut, umkehren, testPositiv, aussagen,
];
