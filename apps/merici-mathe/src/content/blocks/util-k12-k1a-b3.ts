// Jahrgang 12/13 · Kapitel 1.1 (Teil 3): gauss-matrix-schreibweise, gauss-werkzeug-loesen. Siehe scratchpad q/DESIGN-KAP1.md.

import type { BlockDef, Content, EquationGap, Inline, Mistake, NumberGap, Rng } from "../types";
import { join, m, texNum, type TexArg } from "@schule/luecken/src/content/math";
import { Q, div as qdiv, mul as qmul, sub as qsub, val as qval } from "./util-f7-k3b";
import { X, classify, ANZ, blk, byLevel, coin, fmt, mis, nTex, nn, nonzero, pick, pickSol, randInt, retry, sample, shuffle, step, sysRandom, sysShow, termTex, tx, vnames, wl, type Row, type Sys, toQ } from "./util-k12-k1a";

export const gaussB3: BlockDef[] = [];
/** Zahl für Tipps: negatives Vorzeichen als Bindestrich, damit es zur Anzeige im Aufgabentext passt */
const pnum = (v: number) => fmt(v).replace(/−/g, "-");
/** Zahl in einer Rechnung: negative Werte in Klammern */
const pf = (v: number) => (v < 0 ? `(${pnum(v)})` : pnum(v));
/** Zeile als Prosa: „3x − 2y + z = 5“ (Koeffizient 1 weggelassen, Vorzeichen im Trennzeichen) */
function rowProse(a: readonly number[], vars: readonly string[], c: number): string {
  let out = "";
  a.forEach((v, i) => {
    if (v === 0) return;
    const body = `${Math.abs(v) === 1 ? "" : pnum(Math.abs(v))}${vars[i]}`;
    out += out === "" ? (v < 0 ? "−" : "") + body : `${v < 0 ? " − " : " + "}${body}`;
  });
  return `${out || "0"} = ${pnum(c)}`;
}
/** erster Produktterm einer eingesetzten Summe mit Koeffizient und Wert ≠ 0 */
function firstProd(a: readonly number[], vals: readonly number[]) {
  const terms = a.flatMap((c, i) => (c !== 0 && vals[i] !== 0 ? [{ c, i }] : []));
  if (terms.length < 2) return undefined;
  const tm = terms[0];
  return { tm, prod: tm.c * vals[tm.i], atStart: a.findIndex((c) => c !== 0) === tm.i };
}

// ===========================================================================
// 9. gauss-matrix-schreibweise

/** Zahlenschema: ( a b c | d ), Zellen dürfen Lücken sein */
export function schemaTex(cells: TexArg[][]): ReturnType<typeof join> {
  const nv = cells[0].length - 1;
  const parts: TexArg[] = [`\\left(\\begin{array}{${"c".repeat(nv)}|c}`];
  cells.forEach((row, i) => {
    row.forEach((c, j) => { parts.push(typeof c === "number" ? nTex(c) : c); if (j < row.length - 1) parts.push(" & "); });
    if (i < cells.length - 1) parts.push(" \\\\ ");
  });
  parts.push("\\end{array}\\right)");
  return join(parts, "");
}
const schemaOf = (sys: Sys): ReturnType<typeof join> => schemaTex(sys.map((r) => [...r.a, r.c]));

/** Gleichung in Eingabe-Schreibweise: „x+2z=3“, „-y+z=4“ */
function eqInput(r: Row, vars: readonly string[]): string {
  let l = "";
  r.a.forEach((c, i) => {
    if (c === 0) return;
    const mag = Math.abs(c);
    const body = mag === 1 ? vars[i] : `${mag}${vars[i]}`;
    l += l === "" ? (c < 0 ? "-" : "") + body : (c < 0 ? "-" : "+") + body;
  });
  return `${l || "0"}=${r.c}`;
}

function matrixL1(rng: Rng) {
  const sol = pickSol(rng, 3, -3, 4);
  const { sys } = sysRandom(rng, { sol, cmax: 4, zero: 0, mid: 999, rhsMax: 25 });
  const mist = (v: number, rowIdx: number): Mistake[] => (v < 0 ? [mis(-v, "Das Vorzeichen gehört zur Zahl und kommt mit ins Schema.", "Du hast nur den Betrag der Zahl übertragen.", "Übertrage jede Zahl samt ihrem Vorzeichen.", 0, `In Zeile ${["I", "II", "III"][rowIdx]} steht hier ein Minus.`)] : []);
  const cells = sys.map((r, i) => [...r.a.map((v) => nn(v, mist(v, i))), nn(r.c, mist(r.c, i))]);
  const s = { ...step("Schreibe das Gleichungssystem als Zahlenschema: links die Zahlen vor x, y, z, rechts vom Strich die rechten Seiten.", [schemaTex(cells)],
    `Gehe Zeile I von links nach rechts durch: Welche 3 Zahlen stehen vor x, y und z, und welche hinter dem Strich?`,
    sys.map((r) => `(${[...r.a, r.c].map(fmt).join(" ")})`).join(" "),
    [wl("Zeile für Zeile übertragen", "Jede Zeile ergibt eine Zeile im Schema: erst die Zahlen vor x, y und z, dann die rechte Seite.", schemaOf(sys).tex), wl("Vorzeichen beachten", "Die Vorzeichen gehören zu den Zahlen; fehlt eine Zahl vor einer Variablen, ist sie 1.")]), hintRetry: `Beginne mit Zeile I: Vor x steht ${pnum(sys[0].a[0])}. Trage die Zahlen in der Reihenfolge x, y, z ein, die rechte Seite hinter den Strich.` };
  return { intro: [sysShow(sys)], steps: [s], context: "3x3→Schema" };
}

function matrixL2(rng: Rng) {
  const four = coin(rng);
  const nv = four ? 4 : 3;
  const sys: Sys = retry(() => {
    const rows: Sys = Array.from({ length: 3 }, () => {
      const a = Array.from({ length: nv }, () => (rng() < 0.35 ? 0 : nonzero(rng, -4, 4)));
      return { a, c: randInt(rng, -6, 9) };
    });
    if (rows.some((r) => r.a.filter((v) => v !== 0).length < 2)) return null;
    if (rows.every((r) => r.a.every((v) => v !== 0))) return null;
    return new Set(rows.map((r) => r.a.join())).size === 3 ? rows : null;
  });
  const vars = vnames(nv);
  const plain = ["x", "y", "z"];
  const steps = sys.map((r, i) => {
    if (!four) {
      const mistakes = [
        ...r.a.flatMap((v, k) => {
          const alt = r.a.map((c, j) => (j === k ? (v === 0 ? 1 : -v) : c));
          return [{ equation: eqInput({ a: alt, c: r.c }, plain), message: v === 0 ? "Eine 0 im Schema bedeutet: Die Variable kommt in dieser Gleichung nicht vor." : "Das Vorzeichen der Zahl im Schema gilt für die Variable.", why: v === 0 ? `Die ${plain[k]}-Spalte hat in dieser Zeile die Zahl 0.` : "Das Vorzeichen wurde beim Übertragen vergessen.", next: "Lies die Zeile des Schemas Zahl für Zahl von links nach rechts.", row: 0, short: v === 0 ? "Eine 0 bedeutet: kein Glied." : "Das Vorzeichen gehört zur Zahl." }];
        }).slice(0, 5),
        { equation: eqInput({ a: r.a, c: -r.c }, plain), message: "Die Zahl rechts vom Strich ist die rechte Seite, mit ihrem Vorzeichen.", why: "Das Vorzeichen der rechten Seite wurde geändert.", next: "Die Zahl hinter dem Strich kommt ohne Änderung hinter das Gleichheitszeichen.", row: 0, short: "Die rechte Seite behält ihr Vorzeichen." },
      ].filter((x) => r.c !== 0 || x.equation !== eqInput({ a: r.a, c: -r.c }, plain));
      const eqGap: EquationGap = { gap: "equation", answer: eqInput(r, plain), vars: plain, width: 12, mistakes };
      return { ...step(`Schreibe Zeile ${["I", "II", "III"][i]} des Schemas als Gleichung.`, [schemaOf(sys), tx(`Gleichung ${["I", "II", "III"][i]}: `, eqGap)],
        `Ordne die Spalten von Zeile ${["I", "II", "III"][i]}: vor x steht ${pnum(r.a[0])}, vor y ${pnum(r.a[1])}. Was steht vor z?`, eqInput(r, plain).replace("=", " = ").replace(/-/g, "−"),
        [wl("Spalten zuordnen", "Die Spalten gehören der Reihe nach zu x, y und z; die letzte Zahl steht hinter dem Gleichheitszeichen.", `${termTex(r.a, plain, true)} = ${nTex(r.c)}`), wl("Nullen weglassen", "Glieder mit dem Koeffizienten 0 schreibt man nicht hin.", `${termTex(r.a, plain)} = ${nTex(r.c)}`)]), hintRetry: `Vor z steht in Zeile ${["I", "II", "III"][i]} die ${pnum(r.a[2])}, hinter dem Strich die ${pnum(r.c)}.` };
    }
    // vier Variablen: Zahlfelder je Koeffizient
    const mist = (v: number): Mistake[] => (v === 0 ? [mis(1, "Eine 0 im Schema heißt: Die Variable kommt nicht vor, der Koeffizient ist 0.", "Du hast den Koeffizienten der fehlenden Variablen als 1 gelesen.", "Bei einer 0 im Schema trägst du 0 ein.", 0, "Die 0 steht für einen fehlenden Summanden.")] : v < 0 ? [mis(-v, "Das Vorzeichen gehört zur Zahl im Schema.", "Du hast nur den Betrag übertragen.", "Übertrage jede Zahl samt Vorzeichen.", 0, "Hier steht eine negative Zahl.")] : []);
    const parts: TexArg[] = [];
    r.a.forEach((v, k) => { if (k > 0) parts.push(" + "); parts.push(nn(v, mist(v)), vars[k]); });
    parts.push(" = ", nn(r.c));
    return { ...step(`Gib die Koeffizienten der Gleichung ${["I", "II", "III"][i]} an.`, [schemaOf(sys), join(parts, "")],
      `Ordne die Spalten von Zeile ${["I", "II", "III"][i]}: vor $${vars[0]}$ steht ${pnum(r.a[0])}. Welche Zahl gehört zu $${vars[1]}$?`, X(`${termTex(r.a, vars, true)} = ${nTex(r.c)}`),
      [wl("Spalten zuordnen", "Die vier Spalten gehören der Reihe nach zu x₁ bis x₄.", `${termTex(r.a, vars, true)} = ${nTex(r.c)}`), wl("Rechte Seite", "Die Zahl hinter dem Strich ist die rechte Seite.")]), hintRetry: `Vor $${vars[1]}$ steht in Zeile ${["I", "II", "III"][i]} die ${pnum(r.a[1])} und vor $${vars[2]}$ die ${pnum(r.a[2])}.` };
  });
  return { steps, context: four ? "Schema→4 Variablen" : "Schema→3 Variablen" };
}

type Kind = "one" | "none" | "inf";
function matrixL3(rng: Rng) {
  const kind: Kind = pick(rng, ["one", "none", "inf"] as Kind[]);
  const form = coin(rng);
  let rows: Sys;
  let sol: number[] = [];
  if (kind === "one") {
    sol = pickSol(rng, 3, -3, 5, { distinct: false });
    if (form) rows = [0, 1, 2].map((i) => ({ a: [0, 1, 2].map((j) => (i === j ? 1 : 0)), c: sol[i] }));
    else {
      const b = nonzero(rng, -3, 3), c = nonzero(rng, -3, 3), e = nonzero(rng, -3, 3);
      rows = [{ a: [1, b, c], c: sol[0] + b * sol[1] + c * sol[2] }, { a: [0, 1, e], c: sol[1] + e * sol[2] }, { a: [0, 0, 1], c: sol[2] }];
    }
  } else {
    const b = nonzero(rng, -3, 3), e = nonzero(rng, -3, 3);
    const c = kind === "none" ? nonzero(rng, -4, 6) : 0;
    rows = form
      ? [{ a: [1, 0, b], c: randInt(rng, -4, 6) }, { a: [0, 1, e], c: randInt(rng, -4, 6) }, { a: [0, 0, 0], c }]
      : [{ a: [1, nonzero(rng, -3, 3), b], c: randInt(rng, -4, 6) }, { a: [0, 1, e], c: randInt(rng, -4, 6) }, { a: [0, 0, 0], c }];
  }
  const cl = classify(rows);
  if ((kind === "one") !== (cl.kind === "one")) return matrixL3(rng);
  const choiceGap: Content = { t: "choice", options: ANZ.slice().reverse().map((x) => x), answer: [], };
  void choiceGap;
  // Reihenfolge der Optionen: eindeutig / keine / unendlich viele (fest)
  const opts = ["genau eine Lösung", "keine Lösung", "unendlich viele Lösungen"];
  const ansIdx = kind === "one" ? 0 : kind === "none" ? 1 : 2;
  const msg: Record<number, { message: string; why: string; next: string }> = {
    0: { message: "Die letzte Zeile entscheidet: Steht dort 0 0 0 | c, gibt es keine eindeutige Lösung.", why: "Eine Zeile ohne Variablen legt keine Variable fest.", next: "Lies die letzte Zeile als Gleichung: 0 = ?" },
    1: { message: kind === "inf" ? "Die letzte Zeile 0 = 0 ist immer wahr: Es gibt keinen Widerspruch." : "Die Zeilen sind in Ordnung, ein Wert für jede Variable lässt sich ablesen.", why: kind === "inf" ? "Aus 0 = 0 entsteht kein Widerspruch." : "Jede Variable hat eine Zeile, in der sie festgelegt wird.", next: "Lies die letzte Zeile als Gleichung." },
    2: { message: kind === "none" ? "Die letzte Zeile lautet 0 = c mit c ≠ 0 – das ist nie erfüllt." : "Jede Variable ist durch eine Zeile festgelegt: Es gibt genau eine Lösung.", why: kind === "none" ? "Eine Gleichung 0 = c mit c ≠ 0 ist nicht erfüllbar." : "Es bleibt keine Variable frei.", next: "Lies die letzte Zeile als Gleichung und frage dich, ob sie erfüllbar ist." },
  };
  const mistakes = [0, 1, 2].filter((i) => i !== ansIdx).map((i) => ({ option: i, message: msg[i].message, why: msg[i].why, next: msg[i].next, row: 0, short: "Die letzte Zeile entscheidet." }));
  const s1 = step("Ein Rechner hat das System umgeformt und dieses Schema ausgegeben. Wie viele Lösungen hat das System?", [schemaOf(rows), { t: "choice", options: opts, answer: [ansIdx], mistakes }],
    `Die letzte Zeile hat ${rows[2].a.filter((v) => v !== 0).length} Variablen, rechts steht ${fmt(rows[2].c)}. Welche Gleichung liest du daraus?`, opts[ansIdx],
    [wl("Letzte Zeile lesen", X(`Die letzte Zeile lautet ${termTex(rows[2].a, ["x", "y", "z"], true)} = ${nTex(rows[2].c)}.`), schemaOf(rows).tex), wl("Fall entscheiden", kind === "one" ? "In jeder Zeile wird eine Variable festgelegt: genau eine Lösung." : kind === "none" ? "0 = c mit c ≠ 0 ist nie erfüllt: keine Lösung." : "0 = 0 ist immer wahr, eine Variable bleibt frei: unendlich viele Lösungen.")]);
  if (kind === "one" && cl.kind === "one") {
    const sol3 = cl.sol;
    const s2: ReturnType<typeof step> = step("Lies die Lösung ab.", [tx("$x =$ ", nn(sol3[0]), "  $y =$ ", nn(sol3[1]), "  $z =$ ", nn(sol3[2]))],
      "Welche Gleichung steht in der letzten Zeile? Setze von unten nach oben ein.", `(${sol3.map(fmt).join(" | ")})`,
      [wl("Letzte Zeile", `z = ${fmt(sol3[2])}`), wl("Zurück einsetzen", `y = ${fmt(sol3[1])}, x = ${fmt(sol3[0])}`)]);
    s2.showIf = { step: 0, equals: [0] };
    return { steps: [s1, s2], context: kind };
  }
  return { steps: [s1], context: kind };
}
gaussB3.push(blk("gauss-matrix-schreibweise", byLevel((_l, r) => matrixL1(r), (_l, r) => matrixL2(r), (_l, r) => matrixL3(r))));

// ===========================================================================
// 10. gauss-werkzeug-loesen (TR: ja; eigener Rechner bzw. GeoGebra, keine Befehle)

const toolHint = (n: number, question: string, extra = "") => `Übertrage die ${n} Gleichungen samt rechten Seiten in dein Werkzeug${extra}. ${question}`;

interface PriceCtx { name: string; intro: string; items: string[]; unit: string; priceUnit: string; qtyUnit: string }
const RANGES: Record<string, [number, number][]> = {
  obst: [[1.8, 3.5], [2, 4], [3, 7]], gemuese: [[1, 2], [1.2, 2.5], [1.5, 3]], farbe: [[4, 7], [8, 14], [8, 14]], nuesse: [[10, 16], [9, 14], [8, 13]],
  saft: [[1, 2], [1.5, 2.5], [2, 3.5]], kaese: [[8, 12], [10, 15], [14, 22]],
  obstkorb: [[2, 3.5], [2.5, 4], [3, 5], [4, 7]], gemuesekiste: [[1.2, 2], [1, 1.8], [1.5, 2.5], [3, 6]], muesli: [[1, 2.5], [8, 16], [4, 8], [4, 9]], farben4: [[4, 7], [5, 9], [8, 14], [8, 14]],
};
const PRICE3: PriceCtx[] = [
  { name: "obst", intro: "Auf dem Wochenmarkt werden an drei Tagen Äpfel, Birnen und Trauben gekauft.", items: ["Äpfel", "Birnen", "Trauben"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "gemuese", intro: "Ein Hofladen verkauft Kartoffeln, Möhren und Zwiebeln nach Gewicht.", items: ["Kartoffeln", "Möhren", "Zwiebeln"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "farbe", intro: "Ein Malerbetrieb bestellt an drei Tagen Dispersionsfarbe in drei Farbtönen.", items: ["Weiß", "Blau", "Gelb"], unit: "l", priceUnit: "€ je l", qtyUnit: "l" },
  { name: "nuesse", intro: "Ein Bioladen verkauft Mandeln, Walnüsse und Haselnüsse nach Gewicht.", items: ["Mandeln", "Walnüsse", "Haselnüsse"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "saft", intro: "Eine Saftkelterei liefert an drei Kunden Apfelsaft, Birnensaft und Traubensaft.", items: ["Apfelsaft", "Birnensaft", "Traubensaft"], unit: "l", priceUnit: "€ je l", qtyUnit: "l" },
  { name: "kaese", intro: "Ein Käsestand verkauft Gouda, Emmentaler und Bergkäse nach Gewicht.", items: ["Gouda", "Emmentaler", "Bergkäse"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
];
const PRICE4: PriceCtx[] = [
  { name: "obstkorb", intro: "Eine Kantine kauft an vier Tagen Äpfel, Birnen, Pflaumen und Trauben.", items: ["Äpfel", "Birnen", "Pflaumen", "Trauben"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "gemuesekiste", intro: "Ein Lieferdienst packt an vier Tagen Gemüsekisten aus Möhren, Kartoffeln, Zwiebeln und Paprika.", items: ["Möhren", "Kartoffeln", "Zwiebeln", "Paprika"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "muesli", intro: "Ein Bioladen mischt an vier Tagen Müsli aus Haferflocken, Nüssen, Rosinen und Saaten.", items: ["Hafer", "Nüsse", "Rosinen", "Saaten"], unit: "kg", priceUnit: "€ je kg", qtyUnit: "kg" },
  { name: "farben4", intro: "Eine Schule bestellt an vier Tagen Wandfarbe in vier Farbtönen.", items: ["Weiß", "Grau", "Grün", "Gelb"], unit: "l", priceUnit: "€ je l", qtyUnit: "l" },
];
const money = (v: number) => v.toFixed(2).replace(".", ",");
const dec = (v: number) => texNum(Math.round(v * 1e6) / 1e6);

/** Preise je Einheit (Vielfache von 5 Cent im Bereich des Kontexts), Mengen (1 Nachkommastelle), Gesamtpreise auf Cent gerundet; die Lösung wird exakt gerechnet */
function priceSystem(rng: Rng, n: 3 | 4, ranges: [number, number][]) {
  return retry(() => {
    const prices = ranges.map((r) => Math.round((r[0] + rng() * (r[1] - r[0])) * 20) / 20);
    if (new Set(prices).size < n) return null;
    const rows: Sys = Array.from({ length: n }, () => {
      const a = Array.from({ length: n }, () => Math.round((0.3 + rng() * 2.7) * 10) / 10);
      const eps = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]) / 100;
      return { a, c: Math.round((a.reduce((sum, v, j) => sum + v * prices[j], 0) + eps) * 100) / 100 };
    });
    if (rows.some((r) => r.c > 120)) return null;
    const cl = classify(rows);
    if (cl.kind !== "one") return null;
    const sol = cl.sol;
    if (sol.filter((v) => Math.abs(v * 100 - Math.round(v * 100)) > 1e-6).length < 2) return null;
    if (sol.some((v, k) => v < ranges[k][0] * 0.9 || v > ranges[k][1] * 1.1)) return null;
    // Rundung auf Hundertstel darf nicht an der Halb-Cent-Grenze liegen
    if (sol.some((v) => Math.abs(((v * 100) % 1) - 0.5) < 0.03)) return null;
    return { rows, sol };
  });
}

const round2 = (v: number) => Math.round(v * 100) / 100;

function toolL1(rng: Rng) {
  const sol = pickSol(rng, 3, -5, 9, { distinct: true });
  const { sys } = sysRandom(rng, { sol, cmax: 12, mid: 1e9, rhsMax: 400, zero: 0.05 });
  const names = ["x", "y", "z"];
  const mk = (v: number, k: number): NumberGap => nn(v, sol.flatMap((o, j) => (j !== k && o !== v ? [mis(o, `Das ist der Wert von ${names[j]}. Prüfe die Reihenfolge der Variablen.`, "Du hast die Werte in der falschen Reihenfolge eingetragen.", "Die Spalten deiner Eingabe müssen zu x, y und z passen.", 0, `Dieser Wert gehört zu ${names[j]}.`)] : [])), { paste: true, role: names[k] });
  const j = randInt(rng, 0, 2);
  const s1 = { ...step("Löse das System und trage die Lösung ein.", [tx("$x =$ ", mk(sol[0], 0), "  $y =$ ", mk(sol[1], 1), "  $z =$ ", mk(sol[2], 2))],
    `Trage Zeile I in dein Werkzeug ein: Vor x steht die ${fmt(sys[0].a[0])}. Welche Zahl gehört vor y?`, `(${sol.map(fmt).join(" | ")})`,
    [wl("Werkzeug benutzen", "Die Koeffizienten (und rechten Seiten) in dein Werkzeug übertragen und lösen lassen.", sysShow(sys).tex), wl("Ergebnis", `Es ergibt sich x = ${fmt(sol[0])}, y = ${fmt(sol[1])}, z = ${fmt(sol[2])}.`)]), hintRetry: `Zeile I lautet ${rowProse(sys[0].a, names, sys[0].c)}. Übertrage die drei Zeilen in dieser Reihenfolge.` };
  const val = sys[j].a.reduce((q, v, i) => q + v * sol[i], 0);
  const begin = firstProd(sys[j].a, sol);
  const s2 = { ...step(`Probe: Setze deine Werte in Gleichung ${["I", "II", "III"][j]} ein. Welche Zahl steht links?`, [m`${termTex(sys[j].a, names)} = ${nn(val, [mis(sys[j].c + 1, "Prüfe die Vorzeichen beim Einsetzen.", "Beim Einsetzen negativer Werte fehlt eine Klammer.", "Setze negative Werte in Klammern ein.", 0, "Minus mal Minus ergibt Plus.")])}`],
    `Setze deine Werte in Zeile ${["I", "II", "III"][j]} ein. Rechts steht ${pnum(sys[j].c)}: Kommt links dieselbe Zahl heraus?`, fmt(val),
    [wl("Einsetzen", "Die drei Werte kommen in die Gleichung.", `${termTex(sys[j].a, names)} \\quad\\Rightarrow\\quad ${sys[j].a.map((c, i) => (c === 0 ? "" : `${c < 0 ? "-" : "+"} ${Math.abs(c)}\\cdot ${sol[i] < 0 ? `(${nTex(sol[i])})` : nTex(sol[i])}`)).join(" ").replace(/^\+ /, "")}`), wl("Ausrechnen", `Links entsteht ${fmt(val)}, genau die rechte Seite.`)]), ...(begin ? { hintRetry: `${begin.atStart ? "Beginne mit" : "Rechne zuerst"} ${pf(begin.tm.c)} · ${pf(sol[begin.tm.i])} = ${pnum(begin.prod)}. Addiere danach die übrigen Glieder.` } : {}) };
  return { intro: [sysShow(sys)], steps: [s1, s2], context: "ganz" };
}

function toolPrice(rng: Rng, n: 3 | 4) {
  const ctx = pick(rng, n === 3 ? PRICE3 : PRICE4);
  const { rows, sol } = priceSystem(rng, n, RANGES[ctx.name]);
  const names = ctx.items;
  const mk = (k: number): NumberGap => ({
    gap: "number", answer: sol[k], decimal: true, signed: true, round: 2, unit: "€", width: 5, paste: true, ...(n === 3 ? { role: ["x", "y", "z"][k] } : {}),
    mistakes: sol.flatMap((o, j) => (j !== k && round2(o) !== round2(sol[k]) ? [mis(round2(o), `Das ist der Preis für ${names[j]}. Prüfe die Reihenfolge.`, "Du hast die Werte in der falschen Reihenfolge eingetragen.", "Die Reihenfolge der Spalten in deinem Werkzeug muss zur Tabelle passen.", 0, `Dieser Preis gehört zu ${names[j]}.`)] : [])),
  });
  const head: Inline[][] = [...names.map((_nm, k) => ["ABCD"[k]] as Inline[]), ["Preis"]];
  const table: Content = { t: "table", head, rows: rows.map((r) => [...r.a.map((v) => [fmt(v)] as Inline[]), [money(r.c)] as Inline[]]) };
  const fields: Inline[] = [];
  names.forEach((nm, k) => { if (k > 0) fields.push("   "); fields.push(`${nm}: `, mk(k)); });
  const vn = n === 3 ? ["x", "y", "z"] : ["x₁", "x₂", "x₃", "x₄"];
  const eq1 = `${rows[0].a.map((v, k) => `${pnum(v)}·${vn[k]}`).join(" + ")} = ${money(rows[0].c)} €`;
  const s1 = { ...step(`Berechne mit deinem Werkzeug den Preis (${ctx.priceUnit}) für jede Sorte, auf Hundertstel gerundet.`, [{ t: "text", parts: fields }],
    toolHint(n, `Welche Spalte gehört zu ${names[0]}?`, " und runde erst am Ende"), sol.map((v, k) => `${names[k]}: ${money(round2(v))} €`).join("; "),
    [wl("Gleichungen aufstellen", `Die Tabelle ergibt ${n} Gleichungen: Menge · Preis, summiert, ergibt den Gesamtpreis.`, sysShow(rows.map((r) => ({ a: r.a, c: r.c })), { names: ["I", "II", "III", "IV"], num: dec, vars: names.map((_, k) => (n === 3 ? ["x", "y", "z"][k] : `x_{${k + 1}}`)) }).tex), wl("Lösen und runden", "Das Werkzeug liefert die Lösung; sie wird auf Hundertstel gerundet.")]), hintRetry: `Aus Zeile 1 wird ${eq1}. Übertrage die übrigen Zeilen genauso.` };
  const j = randInt(rng, 0, n - 1);
  const r2 = sol.map(round2);
  const val = rows[j].a.reduce((q, v, i) => q + v * r2[i], 0);
  const begin = firstProd(rows[j].a, r2);
  const s2 = { ...step(`Probe in Zeile ${j + 1} der Tabelle: Rechne mit deinen gerundeten Preisen. Wie viel Euro kommen heraus (auf Hundertstel gerundet)? Durch die Rundung kann eine kleine Abweichung zur Tabelle bleiben.`, [tx("Gesamtpreis: ", { gap: "number", answer: Math.round(val * 1e6) / 1e6, decimal: true, signed: true, round: 2, unit: "€", width: 5 })],
    `Multipliziere die ${n} Mengen der Zeile ${j + 1} mit deinen gerundeten Preisen. Wie nah kommst du an ${money(rows[j].c)} € heran?`, `${money(round2(val))} €`,
    [wl("Einsetzen", "Mengen mal gerundete Preise, die Produkte werden addiert.", rows[j].a.map((q, i) => `${dec(q)}\\cdot ${dec(r2[i])}`).join(" + ")), wl("Vergleichen", round2(val) === rows[j].c ? `Es ergeben sich ${money(round2(val))} €: genau der Gesamtpreis in der Tabelle.` : `Es ergeben sich ${money(round2(val))} €; in der Tabelle steht ${money(rows[j].c)} €. Die kleine Abweichung kommt von der Rundung.`)]), ...(begin ? { hintRetry: `${begin.atStart ? "Beginne mit" : "Rechne zuerst"} ${pnum(begin.tm.c)} · ${money(r2[begin.tm.i])} = ${money(begin.prod)} €. Addiere danach die übrigen Produkte.` } : {}) };
  return { intro: [{ t: "text", parts: [`${ctx.intro} Mengen in ${ctx.qtyUnit}, Preis in €.${` ${names.map((nm, k) => `${"ABCD"[k]}: ${nm}`).join(", ")}.`}`] } as Content, table], steps: [s1, s2], context: ctx.name };
}
gaussB3.push(blk("gauss-werkzeug-loesen", byLevel((_l, r) => toolL1(r), (_l, r) => toolPrice(r, 3), (_l, r) => toolPrice(r, 4))));
void sample; void shuffle; void qdiv; void qmul; void qsub; void qval; void Q; void toQ; void coin;
