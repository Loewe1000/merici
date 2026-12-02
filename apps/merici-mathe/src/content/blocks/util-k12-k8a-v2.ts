// Jahrgang 12/13 · Kapitel 8.1 (Agent a): zgroesse-verteilung-aufstellen, zgroesse-verteilung-saeulen.
// Siehe scratchpad q/DESIGN-KAP8.md (8.1). Bausteine: util-k12-k8.ts.

import type { BlockDef, Content, Inline, Rng, TreeBranch } from "../types";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import {
  type Dist, type MOpt, type Rat, type WrongFrac,
  aligned, asc, bf, blk, choiceOpts, compose, distBars, distOfCounts, iText, nTex, nf, pCell, pick, pm, randInt, range, rSum, rTex, rVal, rat, rText,
  sample, shuffle, step, tabAuto, tabV, text, until, wheelOf, wl, rSub, num2, joinSum, rEq, } from "./util-k12-k8";

type Draft = ReturnType<BlockDef["generate"]>;
/** \frac{a}{N} bzw. \frac{a}{N}=\frac{a'}{N'} */
const fracChain = (a: number, N: number): string => {
  const r = rat(a, N);
  if (r.d === N) return `\\frac{${a}}{${N}}`;
  return r.d === 1 ? `\\frac{${a}}{${N}}=${r.n}` : `\\frac{${a}}{${N}}=\\frac{${r.n}}{${r.d}}`;
};
const countWords = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal"];

// ===========================================================================
// zgroesse-verteilung-aufstellen

interface Setup { intro: string; show: Content[]; xs: number[]; counts: number[]; N: number; help: string; kind: string; explain: (k: number, a: number) => string }

/** Baum der Münzwürfe (W/Z je Stufe, Ergebnis am Pfadende), ohne Wahrscheinlichkeiten an den Ästen */
function coinTree(n: number): Content {
  const grow = (d: number, pre: string): TreeBranch[] => ["W", "Z"].map((l) => (d === 1 ? { label: [l], end: [pre + l] } : { label: [l], children: grow(d - 1, pre + l) }));
  return keyless({ t: "tree", children: grow(n, ""), endHead: "Ergebnis" });
}

function coinsSetup(rng: Rng): Setup {
  const n = pick(rng, [2, 3]);
  const outs = range(0, 2 ** n - 1).map((m) => range(0, n - 1).map((i) => ((m >> (n - 1 - i)) & 1 ? "Z" : "W")).join(""));
  const xs = range(0, n);
  const counts = xs.map((k) => outs.filter((o) => o.split("W").length - 1 === k).length);
  return {
    kind: "münzen", xs, counts, N: 2 ** n,
    intro: `Eine Münze wird ${countWords[n]} geworfen. X ist die Anzahl der Wappen.`,
    help: `Ergebnisse: ${outs.join(", ")} (W: Wappen, Z: Zahl).`,
    show: [coinTree(n)], explain: (k) => { const hit = outs.filter((o) => o.split("W").length - 1 === k); return `X = ${k} bei ${hit.join(", ")} (${hit.length} von ${outs.length} Ergebnissen)`; },
  };
}
function urnSetup(rng: Rng, wheel: boolean): Setup {
  const dv = pick(rng, [2, 3, 3, 4]);
  const xs = asc(sample(rng, range(1, 6), dv));
  const total = wheel ? pick(rng, [6, 8]) : randInt(rng, Math.max(4, dv + 1), 8);
  const counts = compose(rng, total, dv, 1);
  const balls = xs.flatMap((x, i) => Array.from({ length: counts[i] }, () => x));
  const listed = asc(balls);
  const noun = wheel ? "Felder" : "Kugeln";
  return {
    kind: wheel ? "rad" : "urne", xs, counts, N: total,
    intro: wheel
      ? `Ein Glücksrad hat ${total} gleich große Felder mit den Zahlen ${listed.map(iText).join(", ")}. X ist die Zahl, bei der der Zeiger stehen bleibt.`
      : `In einer Urne liegen ${total} Kugeln mit den Zahlen ${listed.map(iText).join(", ")}. Eine Kugel wird gezogen, X ist ihre Zahl.`,
    help: "",
    show: wheel ? [wheelOf(listed.map(() => 1), listed.map(iText))] : [],
    explain: (k, a) => `${a} von ${total} ${noun} ${a === 1 ? "zeigt" : "zeigen"} die ${k}`,
  };
}
function diceSetup(rng: Rng): Setup {
  const ev = pick(rng, [
    { text: "eine gerade Zahl", a: 3 }, { text: "eine Zahl größer als 4", a: 2 }, { text: "eine Sechs", a: 1 }, { text: "eine Zahl kleiner als 3", a: 2 }, { text: "eine Primzahl", a: 3 },
  ]);
  const a = ev.a;
  const counts = [(6 - a) ** 2, 2 * a * (6 - a), a * a];
  return {
    kind: "würfel", xs: [0, 1, 2], counts, N: 36,
    intro: `Ein Würfel wird zweimal geworfen. X ist die Anzahl der Würfe, bei denen ${ev.text} fällt.`,
    help: "Denke an das Quadrat aller 36 Paare (1. Wurf | 2. Wurf).",
    show: [],
    explain: (k) => (k === 0 ? `beide Würfe ohne Treffer: ${6 - a}·${6 - a} Paare` : k === 1 ? `genau ein Treffer: ${a}·${6 - a} + ${6 - a}·${a} Paare` : `beide Würfe Treffer: ${a}·${a} Paare`),
  };
}

function aufstellenStufe1(rng: Rng): Draft {
  const f = pick(rng, ["münzen", "urne", "rad", "würfel"]);
  const s = f === "münzen" ? coinsSetup(rng) : f === "urne" ? urnSetup(rng, false) : f === "rad" ? urnSetup(rng, true) : diceSetup(rng);
  const d: Dist = distOfCounts(s.xs, s.counts);
  const m = s.xs.length;
  // S1: mögliche Werte
  const possible = s.xs;
  const impossible = until(() => sample(rng, range(Math.min(...possible) - 1, Math.max(...possible) + 2).filter((v) => !possible.includes(v)), 2), (a) => a.length === 2);
  const cand = asc([...possible, ...impossible]);
  const s1: Content = { t: "choice", multiple: true, options: cand.map(iText), answer: cand.flatMap((v, i) => (possible.includes(v) ? [i] : [])), mistakes: cand.map((v, i) => ({ option: i, message: possible.includes(v) ? "Dieser Wert kann vorkommen." : "Dieser Wert kann nicht vorkommen." })) };
  const stepValues = step(
    "Welche Werte kann X annehmen?",
    [...(s.show.length ? s.show : []), s1],
    `Das Zufallsexperiment ergibt ${possible.length} verschiedene Werte für X. Welche der angebotenen Zahlen gehören dazu?`,
    `Mögliche Werte: ${possible.map(iText).join(", ")}`,
    [wl("Mögliche Werte", `X kann nur ${possible.length === 1 ? "diesen Wert" : "diese Werte"} annehmen.`, `X\\in\\{${possible.map(nTex).join(";\\ ")}\\}`)],
  );
  // S2: Verteilung als Tabelle
  const wrongFor = (i: number): WrongFrac[] => {
    const w: WrongFrac[] = [[rat(1, m), "Die Werte von X sind nicht alle gleich wahrscheinlich. Zähle für jeden Wert einzeln."]];
    if (s.counts[i] < m) w.push([rat(s.counts[i], m), "Teile durch die Anzahl aller Ergebnisse, nicht durch die Anzahl der Werte von X."]);
    return w;
  };
  const cells: Inline[][] = d.ps.map((p, i) => [bf(p, wrongFor(i))]);
  const table = tabAuto(d, { pCells: cells });
  const lines = d.ps.map((_, i) => `P(X=${nTex(s.xs[i])})&=${fracChain(s.counts[i], s.N)}`);
  const stepTable = step(
    "Stelle die Wahrscheinlichkeitsverteilung von X auf. Gib jede Wahrscheinlichkeit als Bruch an.",
    // Einleitung und Bild stehen schon über Schritt 1: hier nur Hilfe und Tabelle (zählt wie die frühere Fassung mit allem)
    s.help ? [keyLike(text(s.help), [text(s.intro + " " + s.help), ...s.show]), table] : [keyLike(table, [text(s.intro), ...s.show, table])],
    `Wie viele Ergebnisse ergeben X = ${iText(s.xs[0])}?`,
    "Anzahl der günstigen Ergebnisse geteilt durch die Anzahl aller Ergebnisse.",
    [
      // erst die Zuordnung Ergebnis → Wert, dann die Wahrscheinlichkeiten
      ...s.xs.map((k, i) => wl(`Wert ${iText(k)}`, s.explain(k, s.counts[i]) + ".")),
      wl("Wahrscheinlichkeiten", `Günstige Ergebnisse geteilt durch alle ${s.N} Ergebnisse.`, aligned(lines)),
    ],
  );
  stepTable.hintRetry = `Zähle zuerst die Ergebnisse für X = ${iText(s.xs[0])}. Teile diese Zahl dann durch die Gesamtzahl der Ergebnisse.`;
  return { intro: [text(s.intro)], steps: [stepValues, stepTable], context: s.kind };
}

// --- Stufe 2: Gewinn mit Einsatz am Glücksrad -------------------------------

const ANGLES = [180, 120, 90, 60, 45, 30, 15];
function anglesFor(rng: Rng): number[] {
  return until(() => {
    const n = pick(rng, [4, 4, 5]);
    const a = Array.from({ length: n }, () => pick(rng, ANGLES));
    return a;
  }, (a) => a.reduce((x, y) => x + y, 0) === 360 && Math.max(...a) <= 180 && new Set(a).size >= 3);
}

function aufstellenStufe2(rng: Rng): Draft {
  const angles = anglesFor(rng);
  const n = angles.length;
  const e = pick(rng, [1, 2, 3]);
  const payouts = asc(sample(rng, range(0, 8), n));
  const order = shuffle(rng, range(0, n - 1));
  const ang = order.map((i) => angles[i]);
  const pays = payouts; // aufsteigend sortiert, Winkel zufällig zugeordnet
  const gains = pays.map((a) => a - e);
  const ps = ang.map((a) => rat(a, 360));
  const colorsText = "Die Zahl auf dem Feld ist die Auszahlung in Euro.";
  const wheel = wheelOf(ang, pays.map((a) => `${a} €`));
  const intro = [text(`Bei einem Glücksrad zahlst du ${e} € Einsatz. ${colorsText} Der Gewinn G ist Auszahlung minus Einsatz (in €).`), wheel];
  const fieldS1 = pays.map((a, i) => nf(gains[i], {
    unit: "€",
    mistakes: [
      pm(a, "Das ist die Auszahlung. Der Einsatz ist weg, egal ob du gewinnst.", "Der Gewinn ist das, was am Ende mehr (oder weniger) in der Tasche ist als vorher.", "Ziehe den Einsatz von der Auszahlung ab."),
      pm(e - a, "Prüfe das Vorzeichen.", "Du hast Einsatz minus Auszahlung gerechnet.", "Rechne Auszahlung minus Einsatz."),
    ].filter((m) => m.value !== gains[i]),
  }));
  const t1 = tabV({ xs: pays, ps }, { xHead: "Auszahlung", pHead: "Gewinn G", xCells: pays.map((a) => [`${a} €`]), pCells: fieldS1.map((f) => [f]) });
  const s1 = step(
    "Bestimme zu jedem Feld den Gewinn G.",
    [...intro, t1],
    `Der Einsatz beträgt ${e} €. Welchen Gewinn ergibt eine Auszahlung von ${pays[pays.length - 1]} €?`,
    "G = Auszahlung − Einsatz.",
    [wl("Gewinn", "Vom Auszahlungsbetrag wird der Einsatz abgezogen.", aligned(pays.map((a, i) => `G&=${a}\\,\\text{€}-${e}\\,\\text{€}=${gains[i] < 0 ? "-" : ""}${Math.abs(gains[i])}\\,\\text{€}`)))],
  );
  const d: Dist = { xs: gains, ps };
  const fieldS2 = ps.map((p, i) => bf(p, [
    [rat(ang[i], 100), "360° sind der ganze Kreis, nicht 100."],
    [rat(1, n), "Die Felder sind verschieden groß. Rechne mit dem Winkel des Feldes."],
  ]));
  const t2 = tabV(d, {
    xHead: "Gewinn G", pHead: "P(G = g)", xCells: gains.map((g) => [`${iText(g)} €`]),
    pCells: fieldS2.map((f) => [f]),
    extra: [{ head: "Winkel", cells: ang.map((a) => [`${a}°`]) }],
  });
  const s2 = step(
    "Bestimme zu jedem Gewinn die Wahrscheinlichkeit aus dem Winkel des Feldes (voller Kreis: 360°).",
    [t2],
    `Ein Feld hat ${ang[0]}°. Welcher Bruchteil von 360° ist das?`,
    "Winkel geteilt durch 360°.",
    [wl("Anteil am Kreis", "Die Wahrscheinlichkeit ist der Anteil des Feldes am vollen Kreis.", aligned(ps.map((p, i) => `P(G=${iText(gains[i]).replace("−", "-")}\\,\\text{€})&=\\frac{${ang[i]}^\\circ}{360^\\circ}${p.d === 360 ? "" : `=\\frac{${p.n}}{${p.d}}`}`)))],
  );
  return { steps: [s1, s2], context: "rad einsatz" };
}

// --- Stufe 3: zwei Würfel / Räder, Wert aus beiden Zahlen ----------------------

type PairOp = { id: string; name: string; f: (a: number, b: number) => number; word: string };
const PAIR_OPS: PairOp[] = [
  { id: "diff", name: "Betrag der Differenz", f: (a, b) => Math.abs(a - b), word: "der Betrag der Differenz der beiden Zahlen" },
  { id: "max", name: "größere Zahl", f: (a, b) => Math.max(a, b), word: "die größere der beiden Zahlen" },
  { id: "min", name: "kleinere Zahl", f: (a, b) => Math.min(a, b), word: "die kleinere der beiden Zahlen" },
  { id: "sum", name: "Summe", f: (a, b) => a + b, word: "die Summe der beiden Zahlen" },
];
function aufstellenStufe3(rng: Rng): Draft {
  const wheels = rng() < 0.3;
  const op = pick(rng, PAIR_OPS);
  let A: number[], B: number[], dev: string;
  if (wheels) {
    A = [1, 2, 3]; B = [0, 1, 2];
    dev = "Zwei Glücksräder mit je drei gleich großen Feldern werden gedreht: Rad 1 hat die Zahlen 1, 2 und 3, Rad 2 die Zahlen 0, 1 und 2.";
  } else {
    const m1 = pick(rng, [4, 5, 6]), m2 = op.id === "sum" ? pick(rng, [4, 5]) : pick(rng, [4, 5, 6]);
    A = range(1, m1); B = range(1, m2);
    dev = m1 === 6 && m2 === 6 ? "Zwei Würfel werden gleichzeitig geworfen." : m1 === m2 ? `Zwei ${m1}-seitige Würfel (Zahlen ab 1) werden gleichzeitig geworfen.` : `Ein ${m1}-seitiger und ein ${m2}-seitiger Würfel (Zahlen ab 1) werden gleichzeitig geworfen.`;
  }
  const op2 = wheels && op.id !== "sum" ? PAIR_OPS[3] : op;
  const pairs = A.flatMap((a) => B.map((b) => [a, b] as [number, number]));
  const xs = asc([...new Set(pairs.map(([a, b]) => op2.f(a, b)))]);
  const counts = xs.map((x) => pairs.filter(([a, b]) => op2.f(a, b) === x).length);
  const N = pairs.length;
  const d = distOfCounts(xs, counts);
  const m = xs.length;
  const introText = `${dev} X ist ${op2.word}.`;
  const half = (c: number, x: number) => (op2.id === "diff" && x > 0 && c % 2 === 0 ? [pm(c / 2, "Die Paare (1|3) und (3|1) sind verschiedene Ergebnisse. Beide zählen.", "Du hast jedes Paar nur einmal gezählt, aber die Reihenfolge der beiden Zahlen unterscheidet die Ergebnisse.", "Zähle auch die vertauschten Paare mit.")] : []);
  const cntFields = counts.map((c, i) => nf(c, { mistakes: [...half(c, xs[i]), ...(m * 1 === c ? [] : [pm(Math.round(N / m), "Nicht jeder Wert kommt gleich oft vor.", "Du hast alle Ergebnisse gleichmäßig auf die Werte verteilt.", "Schreibe die Paare auf und zähle für jeden Wert einzeln.")])].filter((x) => x.value !== c) }));
  const t1 = tabV(d, { xHead: "k", pHead: "Anzahl der Ergebnisse", pCells: cntFields.map((f) => [f]) });
  // Ergebnisraster aller Paare: in der Aufgabe nur die Paare, im Lösungsweg der Wert je Feld und gleiche Werte gleich gefärbt
  const devName = wheels ? ["Rad 1", "Rad 2"] : ["Würfel 1", "Würfel 2"];
  const grid = (solved: boolean): Content => ({ t: "chance", devices: [{ k: "outcomes", rows: A.map(String), cols: B.map(String), rowName: devName[0], colName: devName[1], cells: solved ? op2.id as "diff" | "max" | "min" | "sum" : "pairs", ...(solved ? { tint: op2.id as "diff" | "max" | "min" | "sum" } : {}) }] });
  const s1 = step(
    `Wie viele der ${N} Ergebnisse (Paare) gehören zu jedem Wert von X?`,
    [text(introText), keyless(grid(false)), t1],
    `Zähle zuerst die Paare mit X = ${iText(xs[0])}: Welche Paare aus ${iText(A[0])} bis ${iText(A[A.length - 1])} und ${iText(B[0])} bis ${iText(B[B.length - 1])} passen?`,
    `Anzahlen: ${counts.join(", ")}`,
    [{ ...wl("Paare zählen", `Es gibt ${A.length} · ${B.length} = ${N} Paare. Zu jedem Wert zählst du die passenden Paare; gleiche Werte haben im Raster die gleiche Farbe.`, aligned(xs.map((x, i) => `X=${nTex(x)}:&\\,${counts[i]}\\text{ ${counts[i] === 1 ? "Paar" : "Paare"}}`))), show: [grid(true)] }],
  );
  s1.hintRetry = `Das Raster hat ${A.length} Zeilen und ${B.length} Spalten, also ${A.length} · ${B.length} = ${N} Paare. Zähle darin die Paare für X = ${iText(xs[0])}.`;
  // S2: zwei Wahrscheinlichkeiten
  const ks = sample(rng, range(0, m - 1), 2).sort((a, b) => a - b);
  const frField = (i: number) => bf(d.ps[i], [[rat(1, m), "Nicht jeder Wert kommt gleich oft vor."], [rat(counts[i], m), `Teile durch die Anzahl aller Ergebnisse (${N}), nicht durch die Anzahl der Werte.`]]);
  const pairText = (x: number) => pairs.filter(([a, b]) => op2.f(a, b) === x).slice(0, 12).map(([a, b]) => `(${a}|${b})`).join(", ");
  const s2 = step(
    "Gib zwei Wahrscheinlichkeiten als gekürzten Bruch an.",
    [text(introText), tabV(d, { xHead: "k", pHead: "Anzahl der Ergebnisse", pCells: counts.map((c) => [String(c)]) }), text(`P(X = ${iText(xs[ks[0]])}) = `, frField(ks[0]), `  und  P(X = ${iText(xs[ks[1]])}) = `, frField(ks[1]))],
    `Die Wahrscheinlichkeit ist die Anzahl der Ergebnisse zu k geteilt durch ${N}.`,
    "Anzahl geteilt durch alle Ergebnisse, gekürzt.",
    ks.map((i) => wl(`X = ${iText(xs[i])}`, `Günstige Paare: ${pairText(xs[i])}${counts[i] > 12 ? ", …" : ""}.`, `P(X=${nTex(xs[i])})=${fracChain(counts[i], N)}`)),
  );
  s2.hintRetry = `Zähle zuerst die passenden Paare für X = ${iText(xs[ks[0]])}. Teile diese Zahl dann durch die Gesamtzahl der Paare.`;
  return { steps: [s1, s2], context: `paare ${op2.id}` };
}

export const aufstellenBlock: BlockDef = blk("zgroesse-verteilung-aufstellen", (level, rng) => (level === 1 ? aufstellenStufe1(rng) : level === 2 ? aufstellenStufe2(rng) : aufstellenStufe3(rng)));

// ===========================================================================
// zgroesse-verteilung-saeulen

/** Zehntel-Zähler mit k Säulen (Summe 10), eindeutiges Maximum und Minimum */
function tenths(rng: Rng, n: number): Rat[] {
  const c = until(() => compose(rng, 10, n, 1), (v) => v.filter((x) => x === Math.max(...v)).length === 1 && v.filter((x) => x === Math.min(...v)).length === 1);
  return c.map((x) => rat(x, 10));
}
const startOf = (rng: Rng) => pick(rng, [0, 1, 1, 2]);

function saeulenStufe1(rng: Rng): Draft {
  const n = pick(rng, [3, 4, 4, 5]);
  const s = startOf(rng);
  const d: Dist = { xs: range(s, s + n - 1), ps: tenths(rng, n) };
  const bars = distBars(rng, d, { axisStep: 0.1 });
  const fields = d.ps.map((p) => nf(rVal(p)));
  const tab = tabAuto(d, { pCells: fields.map((f) => [f]) });
  const s1 = step(
    "Lies die Wahrscheinlichkeiten an der senkrechten Achse ab und trage sie ein.",
    [bars, tab],
    `Lies die Höhe der Säule über k = ${iText(d.xs[0])} an der senkrechten Achse ab. Wo endet sie?`,
    `Werte: ${d.ps.map((p) => rText(p, "dec")).join("; ")}`,
    [wl("Ablesen", "Die Höhe der Säule über k ist die Wahrscheinlichkeit P(X = k).", aligned(d.xs.map((x, i) => `P(X=${nTex(x)})&=${rTex(d.ps[i], "dec")}`)))],
  );
  s1.hintRetry = `Die senkrechte Achse steigt in Schritten von 0,1. Zähle die Schritte bis zur Spitze der Säule über k = ${iText(d.xs[0])}.`;
  // S2: P(X op k)
  const ops: ("<=" | ">=" | "<" | ">")[] = ["<=", ">=", "<", ">"];
  const [op, k] = until((): ["<=" | ">=" | "<" | ">", number] => [pick(rng, ops), pick(rng, d.xs.slice(1, -1).length ? d.xs.slice(1, -1) : d.xs)], ([o, kk]) => {
    const ev = d.xs.filter((x) => (o === "<=" ? x <= kk : o === ">=" ? x >= kk : o === "<" ? x < kk : x > kk));
    return ev.length >= 2 && ev.length < d.xs.length;
  });
  const hold = (x: number) => (op === "<=" ? x <= k : op === ">=" ? x >= k : op === "<" ? x < k : x > k);
  const evx = d.xs.filter(hold);
  const val = rSum(d.ps.filter((_, i) => hold(d.xs[i])));
  const pk = d.ps[d.xs.indexOf(k)];
  const strictOther = rSum(d.ps.filter((_, i) => (op === "<=" ? d.xs[i] < k : op === ">=" ? d.xs[i] > k : op === "<" ? d.xs[i] <= k : d.xs[i] >= k)));
  const sym = { "<=": "\\le ", ">=": "\\ge ", "<": "<", ">": ">" }[op];
  const symT = { "<=": "≤", ">=": "≥", "<": "<", ">": ">" }[op];
  const s2 = step(
    `Bestimme P(X ${symT} ${iText(k)}) aus dem Diagramm.`,
    [bars, text(`P(X ${symT} ${iText(k)}) = `, nf(rVal(val), { mistakes: [
      pm(rVal(pk), `Du hast nur die Säule bei k = ${iText(k)} gelesen.`, "Zu diesem Ereignis gehören mehrere Werte von X.", "Notiere zuerst alle Werte von X, die zum Ereignis gehören."),
      pm(rVal(strictOther), "Prüfe, ob der Wert k selbst zum Ereignis gehört.", "Bei „≤“ und „≥“ gehört k dazu, bei „<“ und „>“ nicht.", "Lies das Ungleichheitszeichen noch einmal genau."),
      pm(rVal(rSub(rat(1), val)), "Das ist die Wahrscheinlichkeit des Gegenteils.", "Du hast die Werte addiert, die nicht zum Ereignis gehören.", "Welche Werte gehören zum Ereignis?"),
    ].filter((m) => Math.abs(m.value - rVal(val)) > 1e-9) }))],
    `Das Ereignis X ${symT} ${iText(k)} umfasst mehrere Werte. Welche Säulen gehören dazu, und wie addierst du sie?`,
    `Summe der Säulen zum Ereignis: ${rText(val, "dec")}`,
    [wl("Werte bestimmen", `Zum Ereignis gehören die Werte ${evx.map(iText).join(", ")}.`),
      wl("Addieren", "Die Wahrscheinlichkeiten dieser Werte werden addiert.", `P(X${sym}${nTex(k)})=${evx.map((x) => rTex(d.ps[d.xs.indexOf(x)], "dec")).join("+")}=${rTex(val, "dec")}`)],
  );
  s2.hintRetry = `Zum Ereignis gehören die Werte ${evx.map(iText).join(", ")}. Addiere dann ihre Wahrscheinlichkeiten aus dem Diagramm.`;
  // S3: höchster/kleinster Wert
  const hi = rng() < 0.5;
  const target = hi ? Math.max(...d.ps.map(rVal)) : Math.min(...d.ps.map(rVal));
  const ti = d.ps.findIndex((p) => rVal(p) === target);
  const s3 = step(
    hi ? "Bei welchem Wert von X ist die Wahrscheinlichkeit am größten?" : "Bei welchem Wert von X ist die Wahrscheinlichkeit am kleinsten?",
    [bars, choiceOpts(rng, d.xs.map((x, i) => ({ text: `k = ${iText(x)}`, ok: i === ti, msg: `Bei k = ${iText(x)} ist die Säule nicht ${hi ? "die höchste" : "die niedrigste"}.` })), false, true)],
    `Lies die ${d.xs.length} Säulenhöhen an der senkrechten Achse ab: Welche reicht am weitesten nach ${hi ? "oben" : "unten"}?`,
    `k = ${iText(d.xs[ti])}`,
    [wl("Vergleichen", `Die ${hi ? "höchste" : "niedrigste"} Säule steht bei k = ${iText(d.xs[ti])}.`, `P(X=${nTex(d.xs[ti])})=${rTex(d.ps[ti], "dec")}`)],
  );
  return { steps: [s1, s2, s3], context: "säulen lesen" };
}

function saeulenStufe2(rng: Rng): Draft {
  const n = pick(rng, [4, 5]);
  const s = startOf(rng);
  const c = until(() => compose(rng, 20, n, 1), (v) => v.filter((x) => x === Math.max(...v)).length === 1 && Math.max(...v) <= 10);
  const g = randInt(rng, 0, n - 1);
  const d: Dist = { xs: range(s, s + n - 1), ps: c.map((x) => rat(x, 20)) };
  const given = d.ps.filter((_, i) => i !== g);
  const miss = d.ps[g];
  const cells = d.ps.map((p, i) => (i === g ? [nf(rVal(p), { mistakes: [pm(rVal(rSum(given)), "Das ist die Wahrscheinlichkeit der anderen zusammen. Es fehlt der Rest bis 1.", "Alle Wahrscheinlichkeiten zusammen ergeben 1.", "Ziehe die Summe der gegebenen Werte von 1 ab.")].filter((m) => m.value !== rVal(p)) })] : pCell(p, "dec")));
  const t1 = tabAuto(d, { pCells: cells });
  const s1 = step(
    "Ergänze die fehlende Wahrscheinlichkeit.",
    [t1],
    `In der Tabelle fehlt die Säule zu k = ${iText(d.xs[g])}. Welchen Rest lassen die anderen bis 1?`,
    `Rest bis 1: ${rText(miss, "dec")}`,
    [wl("Rest bis 1", "Die fehlende Wahrscheinlichkeit ist der Rest bis 1.", `P(X=${nTex(d.xs[g])})=1-\\left(${joinSum(given.map((p) => rTex(p, "dec")))}\\right)=1-${rTex(rSum(given), "dec")}=${rTex(miss, "dec")}`)],
  );
  const firstTwoGiven = given.slice(0, 2);
  const firstTwoGivenSum = rSum(firstTwoGiven);
  s1.hintRetry = rEq(firstTwoGivenSum, miss)
    ? `Addiere zuerst die gegebenen Wahrscheinlichkeiten. Ziehe ihre Summe dann von 1 ab.`
    : `Addiere zuerst ${firstTwoGiven.map((p) => rText(p, "dec")).join(" + ")} = ${rText(firstTwoGivenSum, "dec")}. Addiere dann die übrigen Werte.`;
  const bars = distBars(rng, d, { draw: true, axisStep: 0.05 });
  const t2 = tabAuto(d, { sty: "dec" });
  const s2 = step(
    "Zeichne das Säulendiagramm der Verteilung: Ziehe jede Säule auf die richtige Höhe.",
    [t2, bars],
    `Die Tabelle gibt zu jedem k einen P-Wert. Wo trägst du den Wert für k = ${iText(d.xs[0])} ein?`,
    "Jede Säule hat die Höhe P(X = k).",
    [wl("Säulenhöhen", "Die Höhe der Säule über k ist P(X = k). Die Achse zeigt Schritte von 0,05.", aligned(d.xs.map((x, i) => `P(X=${nTex(x)})&=${rTex(d.ps[i], "dec")}`)))],
  );
  return { steps: [s1, s2], context: "säulen zeichnen" };
}

// --- Stufe 3: Diagramm einem Zufallsexperiment zuordnen -----------------------

const nWords = ["", "", "zwei", "drei", "vier", "fünf"];
const optMsg = (k: "summe" | "muenzen" | "unfair" | "fair", n: number): string =>
  k === "summe" ? "Die Augensumme zweier Würfel hat elf mögliche Werte (2 bis 12) und ist in der Mitte am wahrscheinlichsten."
    : k === "muenzen" ? `Bei ${nWords[n]} Münzen gibt es ${n + 1} mögliche Werte, und die Säulen sind symmetrisch.`
    : k === "fair" ? "Bei einem fairen Würfel sind alle sechs Säulen gleich hoch."
    : "Bei einem unfairen Würfel gibt es sechs Werte, die Säulen sind verschieden hoch und meist nicht symmetrisch.";
function saeulenStufe3(rng: Rng): Draft {
  const kind = pick(rng, ["summe", "muenzen", "unfair", "fair"] as const);
  const nCoins = pick(rng, [3, 4, 5]);
  let d: Dist;
  if (kind === "summe") d = distOfCounts(range(2, 12), [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]);
  else if (kind === "muenzen") d = distOfCounts(range(0, nCoins), range(0, nCoins).map((k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (nCoins - k + i)) / i; return Math.round(r); }));
  else if (kind === "fair") d = distOfCounts(range(1, 6), [1, 1, 1, 1, 1, 1]);
  else {
    const c = until(() => compose(rng, 20, 6, 1), (v) => v.some((x, i) => x !== v[5 - i]) && Math.max(...v) - Math.min(...v) >= 3 && Math.max(...v) <= 7);
    d = distOfCounts(range(1, 6), c);
  }
  const names = {
    summe: "die Augensumme zweier Würfel",
    muenzen: `die Anzahl Wappen bei ${nWords[nCoins]} Münzen`,
    unfair: "die Augenzahl eines unfairen Würfels",
    fair: "die Augenzahl eines fairen Würfels",
  };
  const optCoins = kind === "muenzen" ? nCoins : pick(rng, [3, 4, 5]);
  const optNames: Record<string, string> = { ...names, muenzen: `die Anzahl Wappen bei ${nWords[optCoins]} Münzen` };
  const order: ("summe" | "muenzen" | "unfair" | "fair")[] = ["summe", "muenzen", "unfair", "fair"];
  const bars = distBars(rng, d, {});
  const s1 = step(
    "Zu welcher Zufallsgröße passt das Säulendiagramm?",
    [bars, choiceOpts(rng, order.map((k) => ({ text: optNames[k], ok: k === kind, msg: optMsg(k, optCoins) })))],
    `An der waagerechten Achse steht der kleinste Wert k = ${iText(d.xs[0])}. Wie viele Säulen hat das Diagramm insgesamt?`,
    `Passend: ${names[kind]}`,
    [wl("Werte und Form", kind === "summe" ? "Elf Säulen von 2 bis 12, in der Mitte am höchsten: Summe zweier Würfel." : kind === "muenzen" ? `Die Werte laufen von 0 bis ${nCoins}, die Säulen sind symmetrisch und in der Mitte am höchsten.` : kind === "fair" ? "Sechs gleich hohe Säulen: fairer Würfel." : "Sechs Säulen, aber unterschiedlich hoch und nicht symmetrisch: unfairer Würfel.")],
  );
  s1.hintRetry = `Das Diagramm hat ${d.xs.length} Säulen von ${iText(d.xs[0])} bis ${iText(d.xs[d.xs.length - 1])}. Prüfe dann, ob die Höhen symmetrisch sind.`;
  const reading = rng() < 0.5;
  let s2;
  if (reading) {
    const i = until(() => randInt(rng, 0, d.xs.length - 1), (j) => rVal(d.ps[j]) >= 0.06);
    s2 = step(
      `Lies ab: Wie groß ist P(X = ${iText(d.xs[i])})? Gib einen Wert auf zwei Stellen genau an.`,
      [bars, text(`P(X = ${iText(d.xs[i])}) ≈ `, nf(Math.round(rVal(d.ps[i]) * 100) / 100, { tolerance: 0.02 }), " (Abweichung bis 0,02 ist erlaubt)")],
      `Die Säule zu k = ${iText(d.xs[i])} endet zwischen zwei Marken. Welche Höhe liest du ab?`,
      `Etwa ${num2(rVal(d.ps[i]))}`,
      [wl("Ablesen", "Die Höhe der Säule über dem Wert ist die Wahrscheinlichkeit.", `P(X=${nTex(d.xs[i])})\\approx ${nTex(Math.round(rVal(d.ps[i]) * 100) / 100)}`)],
    );
  } else {
    s2 = step(
      "Warum ist die Summe der Säulenflächen (Säulenbreite 1) immer 1?",
      [choiceOpts(rng, [
        { text: pick(rng, [
          "Fläche = Breite · Höhe = Wahrscheinlichkeit der Säule; alle Wahrscheinlichkeiten ergeben zusammen genau 1.",
          "Bei Breite 1 ist die Fläche jeder Säule gleich ihrer Höhe, und diese Höhen ergeben zusammen genau 1.",
        ]), ok: true },
        ...sample(rng, [
          { text: "Die Fläche einer Säule ist Breite plus Höhe; alle diese Flächen ergeben zusammen aber immer genau 1.", ok: false, msg: "Die Fläche eines Rechtecks ist Breite mal Höhe, nicht Breite plus Höhe." },
          { text: "Die höchste Säule hat immer die Höhe 1, alle anderen Säulen sind niedriger; deshalb ist die Fläche genau 1.", ok: false, msg: "Die höchste Säule ist meist deutlich niedriger als 1." },
          { text: "Die Säulen sind alle gleich hoch, daher ergibt sich die Gesamtfläche 1 unabhängig von den Wahrscheinlichkeiten.", ok: false, msg: "Die Säulen sind meist verschieden hoch, ihre Höhen sind die Wahrscheinlichkeiten." },
          { text: "Die Breite der Säulen ist gleich der Anzahl der Werte von X, und deshalb ergibt die Gesamtfläche immer 1.", ok: false, msg: "Hier ist die Breite jeder Säule 1, nicht die Anzahl der Werte." },
        ] as MOpt[], 3),
      ])],
      `Die Säule zu k = ${iText(d.xs[0])} ist 1 breit. Welche Fläche ergibt Breite mal Höhe?`,
      "Fläche = Breite · Höhe = 1 · P(X = k).",
      [wl("Fläche einer Säule", "Breite mal Höhe.", "A=1\\cdot P(X=k)=P(X=k)"), wl("Summe der Flächen", "Alle Wahrscheinlichkeiten ergeben zusammen 1.", "\\sum_{i=1}^{n} P(X=x_i)=1")],
    );
  }
  return { steps: [s1, s2], context: `zuordnen ${kind}` };
}

export const saeulenBlock: BlockDef = blk("zgroesse-verteilung-saeulen", (level, rng) => (level === 1 ? saeulenStufe1(rng) : level === 2 ? saeulenStufe2(rng) : saeulenStufe3(rng)));
