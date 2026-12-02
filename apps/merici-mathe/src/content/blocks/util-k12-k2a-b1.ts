// Jahrgang 12/13 · Kapitel 2.1 Die natürliche Exponentialfunktion und ihre Ableitung (Agent A).
// Blöcke: efkt-ableitung-vermuten, efkt-graph-eigenschaften, efkt-ableiten-summe, efkt-tangente.
// Alle Funktionen entstehen aus Fx-Objekten (util-k12-k2): Anzeige, Lösung und Lösungsweg stimmen überein.

import type { BlockDef, Content, Inline, Level, Rng } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import {
  absInp, coin, coord, dFx, eConst, exNum, exSum, fx, fxFn, fxFnOf, fxInp, fxTex, fxVal, M, mcq, mcqMulti, mk, mn, num, pick, qInp, qTex, randInt, retry, sample, shuffle,
  step, t, text, tExp, tPoly, tPolyOf, windowFor, wl, type Draft, type Exact, type Fx, type Opt,
} from "./util-k12-k2";
import { clampRows, dSlot, ddSlot, fLine, fname, KEY_E, mathLine, slotMath, tf, tmis, workedDeriv, dText } from "./util-k12-k2a";

const ALL: Level[] = [1, 2, 3];
const EX = "\\mathrm{e}";

// ===========================================================================
// efkt-ableitung-vermuten

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** f′(x) = ln(a)·a^x auf drei Stellen (so steht es in der Tabelle) */
const dVal = (a: number, x: number) => r3(Math.log(a) * a ** x);
const dec = (v: number, n = 3) => t(Math.round(v * 10 ** n) / 10 ** n);

function vermuten(level: Level, rng: Rng): Draft {
  if (level === 1) return vermutenL1(rng);
  if (level === 2) return vermutenL2(rng);
  return vermutenL3(rng);
}

function vermutenL1(rng: Rng): Draft {
  const small = coin(rng);
  const a = pick(rng, small ? [1.5, 2, 2.5] : [3, 4, 5]);
  const ratioOk = (xs: number[]) => xs.every((x) => Math.round(100 * (dVal(a, x) / a ** x)) === Math.round(100 * Math.log(a)));
  const xs = retry(() => {
    const pool = a === 1.5 || a === 3 ? [0, 1, 2, 3] : [-1, 0, 1, 2, 3];
    const pick4 = [...pool].sort(() => rng() - 0.5).slice(0, 4).sort((p, q) => p - q);
    return ratioOk(pick4) ? pick4 : null;
  });
  const x0 = pick(rng, [-3, 4, 5, 6, 8]);
  const q = Math.log(a);
  const rows = xs.map((x) => ({ x, f: a ** x, d: dVal(a, x) }));
  const tab: Content = {
    t: "table",
    head: [["x"], [`f`], [`f′ ≈`], [`f′ : f`]],
    rows: rows.map((r) => [[t(r.x)], [dec(r.f)], [dec(r.d)], [num(r.d / r.f, { round: 2, roundLabel: "0,01", decimal: true, signed: false, width: 4, mistakes: [mk(r.d, "Das ist f′(x). Gefragt ist f′ geteilt durch f.", "Du hast die dritte Spalte abgeschrieben, statt sie durch die zweite zu teilen.", "vermuten.ableitung-statt-quotient", { tag: "f′ statt Quotient", row: 0 }), mk(r.f / r.d, "Umgekehrt: f′ wird durch f geteilt.", "Du hast f durch f′ geteilt.", "vermuten.kehrwert", { tag: "Kehrwert", row: 0 })] })]]),
  };
  const aTex = M(`f(x)=${qTex(a, "dec")}^{x}`);
  // Rückmeldung 26.10.: „f′ auf drei Stellen“ und „Quotient auf zwei Stellen“ standen dicht beieinander und wurden verwechselt –
  // jetzt eindeutig: f′ ist schon gegeben (gerundet), runden muss man nur das eigene Ergebnis. Schlüssel wie vorher (keyLike/keyInstruction).
  const s1 = step("Teile in jeder Zeile f′(x) durch f(x). Runde dein Ergebnis auf zwei Nachkommastellen.", [keyLike(text("Die Tabelle zeigt für ", aTex, " die Werte von f und f′ an vier Stellen. Die Werte von f′ sind schon gerundet."), text("Die Tabelle zeigt für ", aTex, " die Ableitung an vier Stellen (f′ auf drei Stellen gerundet).")), tab], `In der Zeile x = ${t(rows[0].x)} stehen ${dec(rows[0].d)} und ${dec(rows[0].f)}: Welche Zahl gehört in den Zähler?`, `Der Quotient ist in allen Zeilen ≈ ${t(Math.round(q * 100) / 100)}.`, [
    wl("Quotient bilden", "In jeder Zeile wird f′(x) durch f(x) geteilt.", `\\begin{aligned}${rows.map((r) => `\\frac{f'(${r.x})}{f(${r.x})}&=\\frac{${tx3(r.d)}}{${tx3(r.f)}}\\approx ${tx2(r.d / r.f)}`).join("\\\\")}\\end{aligned}`),
    wl("Beobachtung", "Der Quotient hat in jeder Zeile fast denselben Wert."),
  ]);
  s1.keyInstruction = "Berechne in jeder Zeile den Quotienten f′(x) : f(x), auf zwei Stellen gerundet.";
  s1.hintRetry = `In der Zeile x = ${t(rows[0].x)} ist f′ = ${dec(rows[0].d)} der Zähler und f = ${dec(rows[0].f)} der Nenner. Rechne ${dec(rows[0].d)} : ${dec(rows[0].f)}.`;
  const s2 = step(`Schätze: Wie groß ist f′(x) : f(x) an der Stelle x = ${t(x0)}? Auf zwei Stellen gerundet.`, [text(aTex)], `Vergleiche die Zeilen x = ${t(rows[0].x)} und x = ${t(rows[rows.length - 1].x)}: Ist der Quotient für ${aTex} überall gleich?`, `An jeder Stelle ≈ ${t(Math.round(q * 100) / 100)}.`, [
    wl("Muster nutzen", "Der Quotient war in allen Zeilen derselbe. Er hängt also nicht von der Stelle ab.", `\\frac{f'(${x0})}{f(${x0})}\\approx ${tx2(q)}`),
  ]);
  s2.content = [text(aTex), { t: "text", parts: ["f′(x) : f(x) ≈ ", num(q, { round: 2, decimal: true, signed: false, width: 4, mistakes: [mk(a, "Das ist die Basis. Gefragt ist das Verhältnis f′ : f.", "Du hast die Basis eingetragen. Das Verhältnis ist der Wert aus der letzten Spalte.", "vermuten.basis", { tag: "Basis", row: 0 })] })] }];
  const s3 = step("Ist dieser Quotient kleiner als 1, gleich 1 oder größer als 1?", [text(aTex), { t: "text", parts: ["Für diese Basis ist f′(x) : f(x) ", { gap: "select", options: ["kleiner als 1", "gleich 1", "größer als 1"], answer: q < 1 ? 0 : 2 }, "."] }],
    `Vergleiche für ${aTex} den Wert aus der letzten Spalte mit 1.`, `${t(Math.round(q * 100) / 100)} ${q < 1 ? "<" : ">"} 1.`, [wl("Vergleichen", `${tx2(q)} ${q < 1 ? "<" : ">"} 1, also ist der Quotient ${q < 1 ? "kleiner" : "größer"} als 1.`)]);
  return { context: `vermuten1 a=${a}`, steps: [s1, s2, s3] };
}
const tx2 = (v: number) => t(Math.round(v * 100) / 100).replace(",", "{,}");
const tx3 = (v: number) => t(Math.round(v * 1000) / 1000).replace(",", "{,}");

const BASES = [2, 2.2, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3.2];
function vermutenL2(rng: Rng): Draft {
  const set = retry(() => {
    const s = sample(rng, BASES, 5).sort((p, q) => p - q);
    const lo = s.filter((b) => Math.log(b) < 1).length;
    if (lo < 1 || lo > 4) return null;
    const dist = s.map((b) => Math.abs(Math.log(b) - 1)).sort((p, q) => p - q);
    return dist[1] - dist[0] > 0.012 ? s : null;
  });
  const near = set.reduce((best, b) => (Math.abs(Math.log(b) - 1) < Math.abs(Math.log(best) - 1) ? b : best), set[0]);
  const tab: Content = { t: "table", head: [["Basis a"], ["f′(0) ≈"]], rows: set.map((b) => [[t(b)], [dec(Math.log(b))]]) };
  const intro: Content[] = [text("Für f(x) = aˣ gilt f(0) = 1. Die Tabelle zeigt f′(0) für fünf Basen (auf drei Stellen gerundet).")];
  const s1 = step("Für welche Basis liegt f′(0) am nächsten an 1?", [tab, mcq(rng, { text: t(near) }, set.filter((b) => b !== near).map((b): Opt => ({ text: t(b), message: "Vergleiche den Abstand: Wie weit liegt f′(0) von 1 entfernt?", why: `Der Abstand |f′(0) − 1| ist bei der Basis ${t(b)} nicht der kleinste.`, tag: "Abstand nicht verglichen", short: "Den Abstand zu 1 vergleichen.", row: 0 })), 5)],
    `Rechne für jede Zeile den Abstand zwischen f′(0) und 1 aus; beginne bei ${t(set[0])}.`, `Der Abstand ist bei der Basis ${t(near)} am kleinsten.`, [
      wl("Abstände", "Für jede Basis wird |f′(0) − 1| bestimmt.", `\\begin{aligned}${set.map((b) => `|${tx3(Math.log(b))}-1|&=${tx3(Math.abs(Math.round(Math.log(b) * 1000) / 1000 - 1))}`).join("\\\\")}\\end{aligned}`),
      wl("Ergebnis", `Am kleinsten ist der Abstand bei der Basis ${t(near)}.`),
    ]);
  s1.content.unshift(...intro);
  s1.hintRetry = `Für die Basis ${t(set[0])} stehen f′(0) ≈ ${dec(Math.log(set[0]))} und 1. Bilde den Abstand |${dec(Math.log(set[0]))} − 1|.`;
  const b2 = pick(rng, set);
  const lt = Math.log(b2) < 1;
  const s2 = step(`Wie liegt f′(0) für die Basis ${t(b2)} zu 1?`, [tab, { t: "text", parts: [`Für a = ${t(b2)} ist f′(0) `, { gap: "select", options: ["kleiner als 1", "genau 1", "größer als 1"], answer: lt ? 0 : 2 }, "."] }],
    `Für die Basis ${t(b2)} steht f′(0) ≈ ${dec(Math.log(b2))} in der Tabelle: Liegt das über oder unter 1?`, `${dec(Math.log(b2))} ${lt ? "<" : ">"} 1.`, [wl("Vergleichen", `Aus der Tabelle: f′(0) ≈ ${dec(Math.log(b2))}, das ist ${lt ? "kleiner" : "größer"} als 1.`)]);
  // Schritt 3: Zwischen welchen Basen liegt e?
  const pairs = set.slice(0, -1).map((b, i) => ({ lo: b, hi: set[i + 1] }));
  const right = pairs.find((p) => Math.log(p.lo) < 1 && Math.log(p.hi) > 1)!;
  const optText = (p: { lo: number; hi: number }) => `zwischen ${t(p.lo)} und ${t(p.hi)}`;
  const s3 = step("e ist die Basis, für die f′(0) = 1 gilt. Zwischen welchen Basen aus der Tabelle liegt e?", [tab, mcq(rng, { text: optText(right) }, pairs.filter((p) => p !== right).map((p): Opt => ({ text: optText(p), message: Math.log(p.hi) < 1 ? "Bei beiden Basen ist f′(0) kleiner als 1." : "Bei beiden Basen ist f′(0) größer als 1.", why: "e liegt dort, wo f′(0) von unter 1 auf über 1 wechselt.", tag: "falsches Paar", short: "Suche den Wechsel von unter 1 auf über 1.", row: 0 })), pairs.length)],
    `Vergleiche die Zeilen ${t(set[0])} bis ${t(set[set.length - 1])}: Wo wechselt f′(0) von unter 1 auf über 1?`, `e liegt ${optText(right)}.`, [wl("Wechsel suchen", `Bei ${t(right.lo)} ist f′(0) ≈ ${dec(Math.log(right.lo))} < 1, bei ${t(right.hi)} ist f′(0) ≈ ${dec(Math.log(right.hi))} > 1.`), wl("Ergebnis", `e liegt ${optText(right)}.`)]);
  s3.hintRetry = `Beginne bei ${t(set[0])}: dort ist f′(0) ≈ ${dec(Math.log(set[0]))}. Vergleiche diesen Wert mit 1.`;
  return { context: `vermuten2 near=${near}`, steps: [s1, s2, s3] };
}

function vermutenL3(rng: Rng): Draft {
  const set = retry(() => {
    const s = sample(rng, BASES, 4).sort((p, q) => p - q);
    const lo = s.filter((b) => Math.log(b) < 1).length;
    return lo >= 1 && lo <= 3 ? s : null;
  });
  const below = set.filter((b) => Math.log(b) < 1);
  const above = set.filter((b) => Math.log(b) > 1);
  const tab: Content = { t: "table", head: [["Basis a"], ["f′(0) ≈"]], rows: set.map((b) => [[t(b)], [dec(Math.log(b))]]) };
  const A = pick(rng, set);
  const B = pick(rng, set.filter((b) => b !== A));
  const lowB = pick(rng, below), highB = pick(rng, above);
  const rights: Opt[] = [
    { text: "Mit wachsender Basis wächst auch f′(0)." },
    { text: `Für die Basis ${t(lowB)} gilt f′(x) < f(x) für alle x.`, message: "Aus f′(0) < 1 folgt: f′ ist überall kleiner als f." },
    { text: `Für die Basis ${t(highB)} gilt f′(x) > f(x) für alle x.`, message: "Das Verhältnis f′ : f ist konstant und größer als 1." },
    { text: `e liegt zwischen ${t(below[below.length - 1])} und ${t(above[0])}.` },
    { text: `Für die Basis ${t(Math.max(A, B))} ist f′(0) größer als für die Basis ${t(Math.min(A, B))}.` },
  ];
  const wrongs: Opt[] = [
    { text: `Für die Basis ${t(highB)} gilt f′ = f.`, message: "f′ = f gilt nur, wenn f′(0) genau 1 ist.", why: `Bei der Basis ${t(highB)} ist f′(0) größer als 1, also nicht gleich f(0).`, tag: "f′ = f behauptet", short: "f′ = f verlangt f′(0) = 1." },
    { text: `Für die Basis ${t(lowB)} gilt f′(x) > f(x) für alle x.`, message: "Hier ist f′(0) kleiner als 1, also f′ kleiner als f.", why: "Das Verhältnis f′ : f ist konstant und kleiner als 1.", tag: "falscher Vergleich", short: "f′(0) < 1 heißt f′ < f." },
    { text: `e ist kleiner als ${t(below[0])}.`, message: "Bei dieser Basis ist f′(0) schon kleiner als 1: e liegt weiter rechts.", why: "Für a < e ist f′(0) < 1.", tag: "e zu klein", short: "e liegt dort, wo f′(0) = 1 ist." },
    { text: `Für die Basis ${t(Math.min(A, B))} ist f′(0) größer als für die Basis ${t(Math.max(A, B))}.`, message: "Je größer die Basis, desto größer f′(0).", why: "Die Tabelle wächst von oben nach unten.", tag: "Reihenfolge vertauscht", short: "Mit wachsender Basis wächst f′(0)." },
    { text: `e liegt zwischen ${t(above[0])} und ${t(above[above.length - 1])}.`, message: "Bei beiden Basen ist f′(0) größer als 1: e liegt links davon.", why: "e liegt dort, wo f′(0) von unter 1 auf über 1 wechselt.", tag: "e zu groß", short: "Suche den Wechsel von unter 1 auf über 1." },
  ].filter((w) => !(above.length === 1 && w.text.includes(t(above[0]) + " und " + t(above[above.length - 1]))));
  const mc = mcqMulti(rng, rights, wrongs, 4, 1, 3)!;
  const s1 = step("Welche Aussagen stimmen? Für f(x) = aˣ gilt f(0) = 1.", [tab, mc], `Vergleiche in der Tabelle die Zeilen zu ${t(set[0])} und ${t(set[set.length - 1])}: Wie wächst f′(0)?`, "Das Verhältnis f′ : f entscheidet über alle Vergleiche.", [
    wl("Verhältnis nutzen", "Für aˣ ist f′(x) : f(x) überall gleich f′(0). Ist f′(0) < 1, so ist f′ < f; ist f′(0) > 1, so ist f′ > f.", `\\frac{f'(x)}{f(x)}=f'(0)`),
    wl("Tabelle", `Unter 1 liegt f′(0) bei ${below.map(t).join("; ")}, über 1 bei ${above.map(t).join("; ")}.`),
  ]);
  s1.hintRetry = `In der Tabelle steht bei ${t(set[0])} der Wert f′(0) ≈ ${dec(Math.log(set[0]))}, bei ${t(set[set.length - 1])} der Wert ≈ ${dec(Math.log(set[set.length - 1]))}.`;
  const big = above.length;
  const s2 = step("Wie viele der Basen in der Tabelle sind größer als e?", [tab, { t: "text", parts: ["Anzahl: ", num(big, { decimal: false, signed: false, width: 2 })] }], `Vergleiche die Zeilen ${t(set[0])} bis ${t(set[set.length - 1])} mit 1: Wie viele Basen haben f′(0) > 1?`, `${big} Basen haben f′(0) > 1.`, [wl("Zählen", `f′(0) > 1 gilt bei ${above.map(t).join("; ")}: ${big} Basen.`)]);
  s2.hintRetry = `Bei ${t(set[0])} steht f′(0) ≈ ${dec(Math.log(set[0]))}. Prüfe zuerst, ob dieser Wert größer als 1 ist.`;
  return { context: "vermuten3", steps: [s1, s2] };
}

// ===========================================================================
// efkt-graph-eigenschaften

const PROPS_TRUE: Opt[] = [
  { text: "Der Graph hat die Asymptote $y=0$.", message: "Für x → −∞ nähert sich e^x der x-Achse." },
  { text: "Die Wertemenge ist $]0;\\infty[$.", message: "e^x ist immer positiv und nimmt jeden positiven Wert an." },
  { text: "Der Graph schneidet die y-Achse im Punkt $(0\\mid 1)$." },
  { text: "$f(x)>0$ für alle $x$.", message: "e^x ist nie null und nie negativ." },
  { text: "$f$ ist streng monoton wachsend.", message: "Wegen f′(x) = e^x > 0." },
  { text: "Der Graph ist überall linksgekrümmt.", message: "Wegen f″(x) = e^x > 0." },
];
const PROPS_FALSE: Opt[] = [
  { text: "$f$ hat einen Hochpunkt.", message: "Ein Hochpunkt braucht f′(x) = 0; e^x ist nie null.", why: "f′(x) = e^x ist für jedes x positiv.", tag: "Hochpunkt", short: "f′ = e^x ist nie null: keine Extrempunkte." },
  { text: "$f$ hat eine Nullstelle.", message: "e^x ist für jedes x positiv.", why: "Der Graph liegt komplett oberhalb der x-Achse.", tag: "Nullstelle", short: "e^x > 0 für alle x." },
  { text: "Die Wertemenge ist $\\mathbb{R}$.", message: "e^x wird nie negativ.", why: "Alle Funktionswerte sind positiv.", tag: "Wertemenge ℝ", short: "Wertemenge ]0; ∞[." },
  { text: "Der Graph ist überall rechtsgekrümmt.", message: "f″(x) = e^x ist positiv: linksgekrümmt.", why: "Das Vorzeichen von f″ entscheidet über die Krümmung.", tag: "Krümmung", short: "f″ > 0: linksgekrümmt." },
  { text: "Der Graph hat einen Wendepunkt.", message: "f″(x) = e^x ist nie null.", why: "Ein Wendepunkt braucht f″(x) = 0.", tag: "Wendepunkt", short: "f″ = e^x ist nie null." },
  { text: "$f(x)$ wird für $x\\to-\\infty$ beliebig groß.", message: "Für x → −∞ geht e^x gegen 0.", why: "Links nähert sich der Graph der x-Achse.", tag: "Grenzverhalten", short: "e^x → 0 für x → −∞." },
  { text: "Der Graph schneidet die x-Achse im Punkt $(1\\mid 0)$.", message: "Bei x = 1 ist e^1 = e, nicht 0.", why: "Der Graph schneidet die x-Achse nie.", tag: "Schnittpunkt", short: "Keine Nullstelle." },
];
const REASONS: { q: string; right: string; why: string; wrong: string[] }[] = [
  { q: "Warum hat der Graph von f(x) = eˣ keinen Hoch- oder Tiefpunkt?", right: "f′(x) = eˣ ist nie null.", why: "Notwendig für einen Extrempunkt ist f′(x) = 0.", wrong: ["f′(x) = eˣ ist für x < 0 negativ.", "f″(x) = eˣ ist für x < 0 negativ.", "f′(x) = 0 hat die Lösung x = 0.", "Der Graph von eˣ hat keine Asymptote."] },
  { q: "Warum hat f(x) = eˣ keine Nullstelle?", right: "eˣ ist für jedes x positiv.", why: "Ein Funktionswert 0 kommt nie vor.", wrong: ["Die Gleichung eˣ = 0 hat die Lösung x = −1.", "eˣ ist für x < 0 negativ.", "f′(x) = eˣ ist nie null.", "Der Graph von eˣ liegt für x < 0 unter der x-Achse."] },
  { q: "Warum ist der Graph von f(x) = eˣ überall linksgekrümmt?", right: "f″(x) = eˣ ist für jedes x positiv.", why: "f″ > 0 bedeutet Linkskrümmung.", wrong: ["f″(x) = eˣ ist für x < 0 negativ.", "f′(x) = eˣ ist für x < 0 negativ.", "f″(x) = 0 hat die Lösung x = 0.", "f(x) = eˣ hat keine Nullstelle."] },
  { q: "Warum nähert sich der Graph von f(x) = eˣ links der x-Achse an?", right: "eˣ wird für x → −∞ beliebig klein, bleibt aber positiv.", why: "Das ist das Grenzverhalten nach links.", wrong: ["eˣ wird für x → −∞ beliebig groß.", "eˣ wird für x → −∞ negativ.", "e⁰ ist gleich 0.", "f′(x) = eˣ ist nie null."] },
];

function graphEigL1(rng: Rng): Draft {
  const mc = mcqMulti(rng, PROPS_TRUE, PROPS_FALSE, 4, 1, 3)!;
  const s1 = step("Welche Aussagen gelten für f(x) = eˣ?", [mc], "Bei jedem x gilt f = f′ = f″ = eˣ: Welche Aussagen folgen aus eˣ > 0?", "Aussagen aus f = f′ = f″ = eˣ ableiten.", [
    wl("Ableitungen", "Für eˣ ist jede Ableitung wieder eˣ – und eˣ > 0 für alle x.", `f(x)=f'(x)=f''(x)=${EX}^{x}>0`),
    wl("Folgerungen", "Positive Funktionswerte, positive Steigung und positive Krümmung. Der Graph steigt immer, ist linksgekrümmt und hat keine Extrem- und Wendepunkte."),
  ]);
  s1.hintRetry = `Prüfe jede Aussage an zwei Stellen, zum Beispiel x = 0 mit eˣ = 1 und x = −1 mit eˣ ≈ 0,368.`;
  const R = pick(rng, REASONS);
  const s2 = step(R.q, [mcq(rng, R.right, R.wrong, 4)], "Welche Eigenschaft von eˣ braucht diese Aussage: den Funktionswert, die Steigung oder die Krümmung?", R.right, [wl("Begründung", R.why), wl("Ergebnis", R.right)]);
  return { context: `eig1 ${R.q.slice(0, 20)}`, steps: [s1, s2] };
}

type Fam = { kind: "add" | "mul" | "shift"; p: number };
const famFx = (f: Fam): Fx => (f.kind === "add" ? fx(tExp(1), tPolyOf(1, [f.p])) : f.kind === "mul" ? fx(tExp(f.p)) : fx(tExp(1, 1, f.p)));
const famPool = (): Fam[] => [
  ...[-4, -3, -2, -1, 1, 2, 3, 4].map((p): Fam => ({ kind: "add", p })),
  ...[-2, -1, 2, 3, 4].map((p): Fam => ({ kind: "mul", p })),
  ...[-2, -1, 1, 2].map((p): Fam => ({ kind: "shift", p })),
];
const apart = (a: Fam, b: Fam) => [-1.5, 0, 1.2, 2].every((x) => Math.abs(fxVal(famFx(a), x) - fxVal(famFx(b), x)) >= 0.9) || [-1.5, 0, 1.2, 2].filter((x) => Math.abs(fxVal(famFx(a), x) - fxVal(famFx(b), x)) >= 0.9).length >= 3;
const famMsg = (k: Fam["kind"]) =>
  k === "add" ? "Hier steht eine Zahl hinter eˣ: Das verschiebt den Graphen nach oben bzw. unten, und die Asymptote wandert mit."
    : k === "mul" ? "Ein Faktor vor eˣ streckt den Graphen in y-Richtung; die Asymptote bleibt y = 0."
      : "Eine Zahl im Exponenten verschiebt den Graphen in x-Richtung; die Asymptote bleibt y = 0.";

function graphEigL2(rng: Rng): Draft {
  const pool = famPool();
  const right = pick(rng, pool);
  const wrongs = retry(() => {
    const w = sample(rng, pool.filter((p) => !(p.kind === right.kind && p.p === right.p)), 3);
    return w.every((x) => apart(right, x)) && w.every((x, i) => w.every((y, j) => i === j || apart(x, y))) ? w : null;
  });
  const all = shuffle(rng, [{ f: right, ok: true }, ...wrongs.map((f) => ({ f, ok: false }))]);
  const win = windowFor({ xMin: -3, xMax: 3, fns: all.map((o) => fxFnOf(famFx(o.f))), cap: 8, ys: all.flatMap((o) => [0, o.f.kind === "add" ? o.f.p : 0, fxVal(famFx(o.f), 0)]) });
  const cards: Content[] = all.map((o) => coord({ ...win, xStep: win.xStep, yStep: win.yStep }, { graphs: [{ fn: fxFn(famFx(o.f)) }] }));
  const fTex = fxTex(famFx(right));
  const letters = ["A", "B", "C", "D"];
  const ch: Content = {
    t: "choice", options: letters, answer: [all.findIndex((o) => o.ok)], cards,
    mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: famMsg(o.f.kind), why: "Vergleiche den y-Achsenabschnitt und die Asymptote des Graphen mit der Funktionsgleichung.", tag: "Parameter verwechselt", short: "y-Achsenabschnitt und Asymptote prüfen.", row: 0 }])),
  };
  const f0 = fxVal(famFx(right), 0);
  const worked1 = [wl("Merkmale bestimmen", "Aus dem Term folgen y-Achsenabschnitt und Asymptote.", `\\begin{aligned}f(x)&=${fTex}\\\\f(0)&=${right.kind === "shift" ? `${EX}^{${right.p}}` : qTex(f0, "dec")}\\\\ \\text{Asymptote: }y&=${right.kind === "add" ? qTex(right.p) : "0"}\\end{aligned}`), wl("Graph wählen", "Passe y-Achsenabschnitt und Asymptote an die Graphen an.")];
  const s1 = step(`Welcher Graph gehört zu ${M(`f(x)=${fTex}`)}?`, [ch], `Welchen Wert hat ${M(`f(x)=${fTex}`)} bei x = 0, und wo liegt die Asymptote?`, `Passend ist Graph ${letters[all.findIndex((o) => o.ok)]}.`, worked1);
  s1.hintRetry = `Bei x = 0 hat der Term den Wert ${t(f0)}. Vergleiche diesen y-Wert mit den Graphen.`;
  // Schritt 2: je nach Familie eine Rechenfrage (die Antwort steht nicht schon im Term)
  let s2;
  if (right.kind === "add") {
    const y0 = 1 + right.p;
    s2 = step("Wo schneidet der Graph die y-Achse?", [text(`$f(x)=${fTex}$`), { t: "text", parts: ["Schnittpunkt mit der y-Achse: (0 | ", num(y0, { decimal: false, signed: true, width: 3, mistakes: [mk(right.p, "Setze x = 0 ein: e⁰ = 1, und dann kommt die Zahl dazu.", "Du hast e⁰ = 1 vergessen.", "efkt.y-achse-ohne-eins", { tag: "e⁰ vergessen", row: 0 })] }), ")"] }], `In ${M(`f(x)=${fTex}`)} steht bei x = 0 der e-Teil 1: Welcher y-Wert folgt?`, `f(0) = ${t(y0)}.`, [wl("y-Achsenabschnitt", "e⁰ = 1, dann die Zahl hinter eˣ addieren.", `f(0)=${EX}^{0}${right.p < 0 ? "" : "+"}${qTex(right.p)}=${qTex(y0)}`)]);
  } else if (right.kind === "mul") {
    s2 = step("Wohin nähert sich der Graph für x → −∞? Gib die Gleichung der Asymptote an.", [text(`$f(x)=${fTex}$`), { t: "text", parts: ["Asymptote: y = ", num(0, { decimal: false, signed: true, width: 3, mistakes: [mk(right.p, "Der Faktor streckt den Graphen, verschiebt aber die Asymptote nicht.", "Ein Faktor vor eˣ ändert die Lage der x-Achse nicht.", "efkt.asymptote-faktor", { tag: "Faktor verwechselt", row: 0 })] })] }], `In ${M(`f(x)=${fTex}`)}: Wohin geht eˣ für x → −∞, und was macht der Faktor davor?`, "y = 0.", [wl("Asymptote", "eˣ → 0 für x → −∞, also auch c · eˣ → 0.", `f(x)\\to 0\\quad(x\\to-\\infty)`)]);
  } else {
    s2 = step("Wohin nähert sich der Graph für x → −∞? Gib die Gleichung der Asymptote an.", [text(`$f(x)=${fTex}$`), { t: "text", parts: ["Asymptote: y = ", num(0, { decimal: false, signed: true, width: 3, mistakes: [mk(right.p, "Die Zahl im Exponenten verschiebt nur nach links bzw. rechts.", "Eine Verschiebung in x-Richtung ändert die Asymptote y = 0 nicht.", "efkt.asymptote-shift", { tag: "Verschiebung verwechselt", row: 0 })] })] }], `In ${M(`f(x)=${fTex}`)}: Wohin geht der e-Teil für x → −∞?`, "y = 0.", [wl("Asymptote", "Beim Verschieben nach links oder rechts bleibt die Asymptote y = 0.", `f(x)\\to 0\\quad(x\\to-\\infty)`)]);
  }
  return clampRows({ context: `eig2 ${right.kind}`, steps: [s1, s2] });
}

function graphEigL3(rng: Rng): Draft {
  const nm = fname(rng);
  const r = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  const c = coin(rng, 0.5) ? pick(rng, [2, 3, -1, 4, 0.5, -2]) : 1;
  const f = fx(tExp(c, 1, r));
  const left = r > 0;
  const ex = eConst(c, r);
  const dir = (l: boolean) => (l ? `nach links` : "nach rechts");
  const optT = [`Verschiebung um ${Math.abs(r)} ${dir(left)}`, `Verschiebung um ${Math.abs(r)} ${dir(!left)}`, "Streckung in y-Richtung", "Spiegelung an der y-Achse"];
  const dirOpt = (o: string, i: number): Opt => ({ text: o, message: i === 0 ? "Ein positives r im Exponenten verschiebt nach links, ein negatives nach rechts." : "Der Exponent x + r bedeutet eine Verschiebung in x-Richtung.", why: "Setze einen Punkt ein: e^(x + r) hat bei x = −r den Wert e⁰ = 1.", tag: "Richtung verwechselt", short: "x + r im Exponenten: Verschiebung um r nach links.", row: 0 });
  const s1 = step(`Der Graph von ${M(`${nm}(x)=${fxTex(f)}`)} entsteht aus dem Graphen von ${M(`${c !== 1 ? qTex(c) : ""}${EX}^{x}`)} durch …`, [mcq(rng, optT[0], optT.slice(1).map(dirOpt), 4)], `In ${M(`${nm}(x)=${fxTex(f)}`)}: Bei welchem x hat der e-Teil den Wert 1?`, `Verschiebung um ${Math.abs(r)} ${dir(left)}.`, [
    wl("Verschiebung", "e^(x + r) hat bei x = −r denselben Wert wie eˣ bei 0: Der Graph ist um r nach links verschoben (bei negativem r nach rechts).", `${EX}^{x${r < 0 ? r : "+" + r}}`),
  ]);
  const ans = ex;
  const s2 = step("Dieselbe Verschiebung lässt sich als Streckung in y-Richtung schreiben. Welcher Faktor steht dann vor eˣ?", [mathLine(`${fxTex(f)}=\\text{Faktor}\\cdot ${EX}^{x}`), { t: "text", parts: ["Faktor: ", tf(ans.inp, KEY_E, [{ term: eConst(c, -r).inp, message: "Prüfe das Vorzeichen im Exponenten.", why: "e^(x + r) = e^x · e^r: Der Exponent des Faktors ist r, nicht −r.", tag: "Vorzeichen", short: "e^(x + r) = e^x · e^r.", row: 0 }, ...(c !== 1 ? [{ term: eConst(1, r).inp, message: "Der Faktor c vor eˣ gehört auch zum Gesamtfaktor.", why: "Der gegebene Faktor und e^r werden multipliziert.", tag: "Faktor c vergessen", short: "Gesamtfaktor = c · e^r.", row: 0 }] : [])], { exact: true })] }], `Im Exponenten steht x ${r < 0 ? "−" : "+"} ${Math.abs(r)}: Welcher Teil gehört zu e^x, welcher wird zum Faktor?`, `Faktor ${mn(ans.inp)}.`, [
    wl("Potenzgesetz", "eᵃ⁺ᵇ = eᵃ · eᵇ.", `${EX}^{x${r < 0 ? r : "+" + r}}=${EX}^{x}\\cdot ${EX}^{${r}}`),
    wl("Faktor", c !== 1 ? "Der gegebene Faktor und e^r werden multipliziert." : "Der Faktor ist e^r.", `${ans.tex}`),
  ]);
  return { context: `eig3 r=${r}`, steps: [s1, s2] };
}

function graphEig(level: Level, rng: Rng): Draft {
  return level === 1 ? graphEigL1(rng) : level === 2 ? graphEigL2(rng) : graphEigL3(rng);
}

// ===========================================================================
// efkt-ableiten-summe

const F_RULES: Opt[] = [{ text: "Summenregel" }, { text: "Faktorregel" }, { text: "Potenzregel" }, { text: "(eˣ)′ = eˣ" }, { text: "Ableitung einer Konstanten" }];
const F_DIST: Opt[] = [
  { text: "Produktregel", message: "Hier wird nichts multipliziert: Die Summanden werden einzeln abgeleitet.", why: "Die Produktregel braucht zwei Faktoren mit x.", tag: "Produktregel", short: "Keine Produkte aus x-Funktionen." },
  { text: "Kettenregel", message: "Hier gibt es keine verschachtelte Funktion.", why: "Im Exponenten und in der Potenz steht nur x.", tag: "Kettenregel", short: "Keine innere Funktion." },
  { text: "Quotientenregel", message: "Hier steht kein Bruch mit x im Nenner.", why: "Die Quotientenregel braucht einen Quotienten aus x-Funktionen.", tag: "Quotientenregel", short: "Kein Quotient." },
];

function summeFn(rng: Rng, level: Level): { f: Fx; rules: string[] } {
  const a = pick(rng, level === 1 ? [1, 2, 3, 4, 5, -1, -2] : [1, 2, 3, 4, -1, -2, -3, 0.5, 1 / 3, -0.5]);
  const n = pick(rng, [2, 3]);
  const b = pick(rng, [1, 2, 3, -1, -2, 0.5]);
  const c = pick(rng, [-4, -3, -2, 2, 3, 5]);
  const d = pick(rng, [-5, -3, -1, 2, 4, 6]);
  const shape = randInt(rng, 0, 3);
  const parts = [tExp(a)];
  const rules = ["Summenregel", "(eˣ)′ = eˣ"];
  if (a !== 1) rules.push("Faktorregel");
  if (shape === 0) { parts.push(tPoly(b, n)); rules.push("Potenzregel"); if (b !== 1) { if (!rules.includes("Faktorregel")) rules.push("Faktorregel"); } }
  else if (shape === 1) { parts.push(tPolyOf(1, [d])); rules.push("Ableitung einer Konstanten"); }
  else if (shape === 2) { parts.push(tPoly(b, n), tPoly(c, 1)); rules.push("Potenzregel"); if (b !== 1 || c !== 1) { if (!rules.includes("Faktorregel")) rules.push("Faktorregel"); } }
  else { parts.push(tPoly(c, 1)); rules.push("Potenzregel"); if (!rules.includes("Faktorregel")) rules.push("Faktorregel"); }
  return { f: fx(...parts), rules };
}

function summeL1(rng: Rng): Draft {
  const nm = fname(rng);
  const { f, rules } = summeFn(rng, 1);
  const d = dFx(f);
  const mist = tmis(f, 3, ["exp-power-rule", "p-exp", "p-factor"], {});
  const g = tf(fxInp(d), KEY_E, mist);
  const s1 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(g, nm)], `In ${M(fxTex(f))} steht der Faktor ${t(fxVal(fx(f[0]), 0))} vor eˣ: Welche Ableitung hat jeder Summand?`, dText(f, nm), workedDeriv(f, nm));
  s1.hintRetry = `Der Summand ${M(fxTex(fx(f[0])))} hat die Ableitung ${M(fxTex(dFx(fx(f[0]))))}. Leite danach den zweiten Summanden ab.`;
  const unique = [...new Set(rules)];
  const wrongN = pick(rng, [1, 2]);
  const s2 = step("Welche Regeln hast du benutzt? Wähle alle aus.", [mcqAll(rng, unique.map((text) => ({ text })), shuffle(rng, F_DIST).slice(0, wrongN).concat(F_RULES.filter((r) => !unique.includes(r.text)))), ], `In ${M(fxTex(f))}: Welche Regel brauchst du für eˣ, welche für die übrigen Glieder?`, `Benutzt: ${unique.join(", ")}.`, [wl("Regeln", `Für diese Funktion: ${unique.join(", ")}.`)]);
  return clampRows({ context: "summe1", steps: [s1, s2] });
}

/** Mehrfachauswahl: ALLE passenden Regeln sind richtig, dazu Distraktoren (insgesamt 5 bis 6 Optionen) */
function mcqAll(rng: Rng, rights: Opt[], wrongs: Opt[]): Content {
  const R = rights.slice(0, 4);
  const total = pickTotal(rng, R.length);
  const W = wrongs.filter((w) => !R.some((r) => r.text === w.text)).slice(0, Math.max(1, total - R.length));
  const opts = shuffle(rng, [...R.map((o) => ({ ...o, ok: true })), ...W.map((o) => ({ ...o, ok: false }))]);
  return {
    t: "choice", multiple: true, options: opts.map((o) => o.text), answer: opts.flatMap((o, i) => (o.ok ? [i] : [])),
    mistakes: opts.flatMap((o, i) => (!o.ok && o.message ? [{ option: i, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.tag ? { tag: o.tag } : {}), ...(o.short ? { short: o.short } : {}) }] : [])),
  };
}
const pickTotal = (rng: Rng, nRight: number) => Math.min(6, Math.max(nRight + 1, 4 + Math.floor(rng() * 3)));

/** Verständnisfrage: Warum bleibt eˣ beim Ableiten unverändert? */
function expRuleStep(rng: Rng, f: Fx): ReturnType<typeof step> {
  const right = "eˣ ist seine eigene Ableitung: (eˣ)′ = eˣ.";
  const wrongs: Opt[] = [
    { text: "eˣ wird nach der Potenzregel abgeleitet: Der Exponent kommt als Faktor nach vorn.", message: "Bei eˣ steht die Variable im Exponenten, nicht in der Basis.", why: "Die Potenzregel gilt für xⁿ; eˣ leitet sich selbst ab.", tag: "Potenzregel auf eˣ", short: "(eˣ)′ = eˣ." },
    { text: "eˣ wird zu ln(x).", message: "ln ist die Umkehrfunktion, nicht die Ableitung.", why: "(eˣ)′ = eˣ.", tag: "ln statt e", short: "(eˣ)′ = eˣ." },
    { text: "eˣ fällt beim Ableiten weg, weil e eine Konstante ist.", message: "e ist die Basis; der Exponent x hängt von x ab.", why: "eˣ ist nicht konstant: Der Exponent enthält die Variable.", tag: "e als Konstante", short: "eˣ ist nicht konstant." },
  ];
  return step("Warum bleibt eˣ beim Ableiten unverändert?", [mcq(rng, right, wrongs, 4)], `Vergleiche in ${M(fxTex(f))} den e-Teil mit seiner Ableitung: Was fällt auf?`, right, [wl("e-Regel", "(eˣ)′ = eˣ.", "(\\mathrm{e}^{x})'=\\mathrm{e}^{x}")]);
}

function summeL2(rng: Rng): Draft {
  const nm = fname(rng);
  if (coin(rng)) {
    const { f } = summeFn(rng, 2);
    const mi = (g: Fx) => tmis(g, 3, ["exp-power-rule", "p-exp", "p-factor"], {});
    const eTerm = fx(f[0]);
    const g = tf(fxInp(dFx(f)), KEY_E, mi(f));
    const s1 = step("Bilde die Ableitung des ersten Summanden.", [fLine(f, nm), slotMath(`\\left(${fxTex(eTerm)}\\right)'=\\slot{0}`, [tf(fxInp(dFx(eTerm)), KEY_E, tmis(eTerm, 3, ["exp-power-rule"], {}))])], `Der Faktor ${t(fxVal(eTerm, 0))} steht vor eˣ: Bleibt er in der Ableitung stehen?`, `(${mn(fxInp(eTerm))})′ = ${mn(fxInp(dFx(eTerm)))}.`, [wl("Erster Summand", "(c · eˣ)′ = c · eˣ.", `\\left(${fxTex(eTerm)}\\right)'=${fxTex(dFx(eTerm))}`)]);
    const s2 = step("Bilde die Ableitung der ganzen Funktion.", [fLine(f, nm), dSlot(g, nm)], `Nimm die Summanden von ${M(fxTex(f))} getrennt: Welche Ableitung hat der e-Teil, welche der Rest?`, dText(f, nm), workedDeriv(f, nm));
    s2.hintRetry = `Der e-Teil bleibt ${M(fxTex(eTerm))}. Leite jetzt den zweiten Summanden ab.`;
    return clampRows({ context: "summe2a", steps: [s1, s2, expRuleStep(rng, f)] });
  }
  const r = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const c = pick(rng, [1, 1, 2, 3, -1, 0.5]);
  const f = fx(tExp(c, 1, r));
  const ec = eConst(c, r);
  const s1 = step(`Schreibe ${M(`${EX}^{x${r > 0 ? "+" + r : r}}`)} als Produkt ${M(`\\text{Faktor}\\cdot ${EX}^{x}`)}${c !== 1 ? ` (mit dem gegebenen Faktor ${t(c)})` : ""}.`, [fLine(f, nm), { t: "text", parts: [`${nm}(x) = `, tf(ec.inp, KEY_E, [{ term: eConst(c, -r).inp, message: "Prüfe das Vorzeichen im Exponenten.", why: "e^(x + r) = e^r · e^x.", tag: "Vorzeichen", short: "Der Faktor ist e^r.", row: 0 }], { exact: true }), " · eˣ"] }], `Zerlege ${M(fxTex(f))} mit e^(x+r) = e^x · e^r: Welcher Faktor bleibt?`, `${nm}(x) = ${mn(ec.inp)} · eˣ.`, [wl("Potenzgesetz", "e^(x + r) = e^r · e^x. Die Zahl e^r ist ein konstanter Faktor.", `${nm}(x)=${fxTex(f)}=${ec.tex}\\cdot ${EX}^{x}`)]);
  const s2 = step("Bilde die Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(dFx(f)), KEY_E, [{ term: `(x+${r})e^(x+${r - 1})`.replace("+-", "-"), message: "Hier ist keine Potenz: Die Hochzahl bleibt beim Ableiten stehen.", why: "Die Potenzregel gilt nicht für e^(x + r): Die Variable steht im Exponenten.", tag: "Potenzregel auf e^(…)", short: "(e^(x+r))′ = e^(x+r).", row: 0 }]), nm)], `In ${M(fxTex(f))}: Welcher Teil bleibt beim Ableiten stehen, und welcher Faktor kommt dazu?`, dText(f, nm), workedDeriv(f, nm, {}, [wl("Probe", "Die Ableitung hat denselben Term wie f: e^(x + r) wird beim Ableiten nicht verändert.")]));
  return clampRows({ context: `summe2b r=${r}`, steps: [s1, s2, expRuleStep(rng, f)] });
}

function summeL3(rng: Rng): Draft {
  const nm = fname(rng);
  // Vorzeichen von f″ = a·eˣ + 2b: überall positiv, wechselnd oder überall negativ
  const kind = pick(rng, ["pos", "pos", "mix", "mix", "neg"] as const);
  const mag = (list: number[]) => pick(rng, list);
  const [a, b] = kind === "pos" ? [mag([1, 2, 3, 0.5]), mag([1, 2, 0.5])] : kind === "neg" ? [mag([-1, -2, -3]), mag([-1, -2, -0.5])] : coin(rng) ? [mag([1, 2, 3]), mag([-1, -2, -0.5])] : [mag([-1, -2, -3]), mag([1, 2, 0.5])];
  const c = pick(rng, [-4, -3, -2, 2, 3]);
  const f = fx(tExp(a), tPoly(b, 2), ...(coin(rng, 0.7) ? [tPoly(c, 1)] : []));
  const d = dFx(f), dd = dFx(f, 2);
  const mi = (g: Fx) => tmis(g, 3, ["exp-power-rule", "p-exp", "p-factor"], {});
  const s1 = step("Bilde die erste Ableitung.", [fLine(f, nm), dSlot(tf(fxInp(d), KEY_E, mi(f)), nm)], `Welche Glieder hat ${M(fxTex(f))}, und welche Ableitung hat jedes?`, dText(f, nm), workedDeriv(f, nm));
  s1.hintRetry = `Der e-Teil ${M(fxTex(fx(f[0])))} hat die Ableitung ${M(fxTex(dFx(fx(f[0]))))}. Leite danach die weiteren Glieder ab.`;
  const s2 = step("Bilde die zweite Ableitung.", [fLine(f, nm), ddSlot(tf(fxInp(dd), KEY_E, mi(d)), nm)], `In ${M(`${nm}′(x)=${fxTex(d)}`)}: Welche Ableitung hat jeder Summand?`, `${nm}″(x) = ${mn(fxInp(dd))}.`, [
    wl("Zweite Ableitung", `${nm}″ ist die Ableitung von ${nm}′.`, `\\begin{aligned}${nm}'(x)&=${fxTex(d)}\\\\${nm}''(x)&=${fxTex(dd)}\\end{aligned}`),
  ]);
  s2.hintRetry = `In ${M(`${nm}′(x)=${fxTex(d)}`)} bleibt der e-Teil ${M(fxTex(fx(d[0])))} beim Ableiten gleich. Leite danach die weiteren Glieder ab.`;
  const O = [`${nm}″(x) > 0 für alle x: überall linksgekrümmt`, `${nm}″(x) < 0 für alle x: überall rechtsgekrümmt`, `${nm}″ wechselt das Vorzeichen`];
  const right = kind === "pos" ? 0 : kind === "neg" ? 1 : 2;
  const why = ["eˣ ist positiv und die Konstante ist nicht negativ: f″ ist immer positiv.", "eˣ ist positiv, aber mit negativem Faktor und negativer Konstante bleibt f″ immer negativ.", "eˣ wird für x → −∞ beliebig klein und für x → ∞ beliebig groß, die Konstante bleibt: f″ wechselt das Vorzeichen."];
  const s3 = step(`Wie verhält sich das Vorzeichen von ${nm}″?`, [mathLine(`${nm}''(x)=${fxTex(dd)}`), mcq(rng, O[right], O.filter((_, i) => i !== right).map((text): Opt => ({ text, message: "Prüfe, wie sich der Summand mit eˣ und die Konstante zueinander verhalten.", why: "eˣ nimmt alle positiven Werte an, auch beliebig kleine und beliebig große.", tag: "Vorzeichen von f″", short: "Wie klein und wie groß kann eˣ werden?", row: 0 })), 3)], `Setze in ${M(`${nm}″(x)=${fxTex(dd)}`)} große und kleine x ein: Wohin wandert der e-Teil?`, O[right] + ".", [wl("Vorzeichen prüfen", why[right])]);
  s3.hintRetry = `Setze x = −10 ein: e⁻¹⁰ ist fast 0. Setze x = 10 ein: e¹⁰ ist sehr groß.`;
  return clampRows({ context: `summe3 ${kind}`, steps: [s1, s2, s3] });
}

function summe(level: Level, rng: Rng): Draft {
  return level === 1 ? summeL1(rng) : level === 2 ? summeL2(rng) : summeL3(rng);
}

// ===========================================================================
// efkt-tangente

/** Gerade m·x + b mit exakten Werten */
function lineExact(m: Exact, b: Exact): Exact {
  const simple = /^-?\d*(,\d+)?e?$/.test(m.inp.replace("1/", "")) && !m.inp.includes("/");
  const mx = m.inp === "1" ? "x" : m.inp === "-1" ? "-x" : m.inp === "0" ? "" : simple ? `${m.inp}x` : `(${m.inp})x`;
  const mxTex = m.tex === "1" ? "x" : m.tex === "-1" ? "-x" : m.tex === "0" ? "" : m.tex.startsWith("\\frac") || m.tex.includes("+") || (m.tex.includes("-") && m.tex.lastIndexOf("-") > 0) ? `\\left(${m.tex}\\right)x` : `${m.tex}x`;
  const bI = b.tex === "0" ? "" : (b.inp.startsWith("-") || !mx ? "" : "+") + b.inp;
  const bT = b.tex === "0" ? "" : (b.tex.startsWith("-") || !mxTex ? "" : "+") + b.tex;
  return { tex: (mxTex + bT) || "0", inp: (mx + bI) || "0", val: m.val * 0 };
}
const lineVal = (m: Exact, b: Exact, x: number) => m.val * x + b.val;

function tangenteL12(rng: Rng, level: Level): Draft {
  const nm = fname(rng);
  const c = level === 1 ? 1 : pick(rng, [2, 3, 0.5, -1, -2, 4, 1 / 3]);
  const x0 = pick(rng, level === 1 ? [-3, -2, -1, 0, 1, 2, 3] : [-2, -1, 0, 1, 2]);
  const f = fx(tExp(c));
  const fv = eConst(c, x0);
  const m = fv;
  const b = eConst(c * (1 - x0), x0);
  const line = lineExact(m, b);
  const tfk = (ans: string, mis: NonNullable<ReturnType<typeof tf>["mistakes"]> = []) => tf(ans, KEY_E, mis, { exact: true });
  const wrongB = lineExact(m, fv);
  const wrongNoB = lineExact(m, exNum(0));
  const s1 = step(`Bestimme ${nm}(${t(x0)}) als exakten Wert.`, [fLine(f, nm), { t: "text", parts: [`${nm}(${t(x0)}) = `, tfk(fv.inp, [{ term: eConst(c, -x0).inp, message: `Prüfe das Vorzeichen im Exponenten: e hoch ${t(x0)}.`, why: `Eingesetzt wird x = ${t(x0)}, also steht ${t(x0)} im Exponenten.`, tag: "Vorzeichen im Exponenten", short: "Hochzahl = eingesetztes x.", row: 0 }])] }], level === 1 ? `In ${M(`f(x)=${fxTex(f)}`)} steht x₀ = ${t(x0)} im Exponenten: Welcher Funktionswert folgt?` : `Setze x₀ = ${t(x0)} in ${M(`f(x)=${fxTex(f)}`)} ein: Welcher e-Teil bleibt?`, `${nm}(${t(x0)}) = ${mn(fv.inp)}.`, [wl("Einsetzen", "Die Stelle kommt in den Exponenten.", `${nm}(${qTex(x0)})=${fxTex(f).replace("x", `(${qTex(x0)})`).replace(`(${qTex(x0)})`, qTex(x0) < "0" ? `(${qTex(x0)})` : qTex(x0))}=${fv.tex}`)]);
  const s2 = step(`Bestimme die Steigung ${nm}′(${t(x0)}).`, [fLine(f, nm), { t: "text", parts: [`${nm}′(${t(x0)}) = `, tfk(m.inp, [{ term: eConst(c, -x0).inp, message: "Die Ableitung von eˣ ist eˣ; eingesetzt wird x = " + t(x0) + ".", why: "Du hast das Vorzeichen der Hochzahl verändert.", tag: "Vorzeichen im Exponenten", short: "f′(x₀) mit x₀ im Exponenten.", row: 0 }])] }], c === 1 ? `Bleibt eˣ beim Ableiten stehen? Welcher Wert folgt bei x₀ = ${t(x0)}?` : `Was wird aus dem Faktor ${qInp(c)} vor eˣ, wenn du an der Stelle ${t(x0)} ableitest?`, `${nm}′(${t(x0)}) = ${mn(m.inp)}.`, [wl("Ableitung", "f′(x) = c · eˣ, an der Stelle x₀ eingesetzt.", `${nm}'(x)=${fxTex(dFx(f))}\\quad\\Rightarrow\\quad ${nm}'(${qTex(x0)})=${m.tex}`)]);
  s2.hintRetry = `Die Ableitung ist ${M(`${nm}′(x)=${fxTex(dFx(f))}`)}. Setze dort x = ${t(x0)} ein.`;
  const variant = level === 1 ? pick(rng, ["line", "line", "yaxis", "xaxis"] as const) : "line";
  const s3line = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`Tangente an der Stelle x₀ = ${t(x0)}: y = `, tf(line.inp, KEY_E, [...(x0 !== 0 ? [{ term: wrongB.inp, message: "Der y-Achsenabschnitt ist f(x₀) − m · x₀, nicht f(x₀).", why: "Du hast den y-Wert des Berührpunkts als Achsenabschnitt benutzt.", tag: "Achsenabschnitt falsch", short: "b = f(x₀) − m · x₀.", row: 0 }, { term: wrongNoB.inp, message: "Die Gerade geht nicht durch den Ursprung.", why: "Hier fehlt das absolute Glied b.", tag: "Absolutglied fehlt", short: "b ausrechnen.", row: 0 }] : [])], { exact: false })] }], `Durch (${t(x0)} | ${M(fv.tex)}) mit Steigung ${M(m.tex)}: Wie lautet die Gerade?`, `y = ${mn(line.inp)}.`, [
    wl("Punkt-Steigungs-Form", "y = f(x₀) + f′(x₀) · (x − x₀).", `y=${fv.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(x${x0 === 0 ? "" : x0 < 0 ? `+${-x0}` : `-${x0}`}\\right)`),
    wl("Vereinfachen", "Ausmultiplizieren und zusammenfassen.", `y=${line.tex}`),
  ]);
  if (x0 !== 0) s3line.hintRetry = `Rechne zuerst ${M(m.tex)} · ${t(x0)} und ziehe das Ergebnis von ${M(fv.tex)} ab.`;
  const s3y = step("Wo schneidet die Tangente die y-Achse?", [fLine(f, nm), { t: "text", parts: [`Tangente an der Stelle x₀ = ${t(x0)}. y-Achsenabschnitt: `, tf(b.inp, KEY_E, [{ term: fv.inp, message: "Der y-Achsenabschnitt ist f(x₀) − m · x₀, nicht f(x₀).", why: "Du hast den y-Wert des Berührpunkts genommen.", tag: "Achsenabschnitt falsch", short: "b = f(x₀) − m · x₀.", row: 0 }].filter(() => x0 !== 0), { exact: true })] }], `In y = ${M(fv.tex)} + ${M(m.tex)}·(x − ${t(x0)}): Welcher y-Wert folgt bei x = 0?`, `b = ${mn(b.inp)}.`, [wl("y-Achsenabschnitt", "Wert der Tangente bei x = 0.", `y(0)=${fv.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(0-${qTex(x0) < "0" ? `(${qTex(x0)})` : qTex(x0)}\\right)=${b.tex}`)]);
  if (x0 > 0) s3y.hintRetry = `Rechne ${M(m.tex)} · ${t(x0)} und ziehe das Ergebnis von ${M(fv.tex)} ab.`;
  else if (x0 < 0) s3y.hintRetry = `Rechne ${M(m.tex)} · ${t(Math.abs(x0))} und addiere das Ergebnis zu ${M(fv.tex)}.`;
  const xN = x0 - 1;
  const s3x = step("Wo schneidet die Tangente die x-Achse?", [fLine(f, nm), { t: "text", parts: [`Tangente an der Stelle x₀ = ${t(x0)}. Schnittstelle mit der x-Achse: x = `, num(xN, { signed: true, decimal: true, width: 4, mistakes: [mk(x0, "Das ist die Berührstelle der Tangente, nicht ihre Nullstelle.", "Die Tangente schneidet die x-Achse an einer anderen Stelle.", "tang.beruehrstelle", { tag: "Berührstelle", row: 0 }), mk(x0 + 1, "Prüfe das Vorzeichen: Die Nullstelle liegt links von x₀.", "Du hast nach der falschen Seite gerechnet.", "tang.richtung", { tag: "falsche Richtung", row: 0 })] })] }], `In 0 = ${M(fv.tex)} + ${M(m.tex)}·(x${x0 === 0 ? "" : x0 < 0 ? ` + ${-x0}` : ` − ${x0}`}): Welche Schnittstelle folgt?`, `x = ${t(xN)}.`, [
    wl("Ansatz", "y = 0 in y = f(x₀) + m · (x − x₀) setzen.", `0=${fv.tex}+${m.tex.startsWith("-") ? `\\left(${m.tex}\\right)` : m.tex}\\cdot\\left(x-${qTex(x0) < "0" ? `(${qTex(x0)})` : qTex(x0)}\\right)`),
    wl("Auflösen", "Durch f(x₀) = m teilen (f(x₀) ≠ 0).", `0=1+(x-${qTex(x0) < "0" ? `(${qTex(x0)})` : qTex(x0)})\\ \\Rightarrow\\ x=${qTex(xN)}`),
  ]);
  s3x.hintRetry = `Teile ${M(fv.tex)} durch ${M(m.tex)}: Das ergibt 1. Löse dann nach x auf.`;
  const s3 = variant === "line" ? s3line : variant === "yaxis" ? s3y : s3x;
  void lineVal;
  return clampRows({ context: `tang${level} x0=${x0}`, steps: [s1, s2, s3] });
}

function tangenteL3(rng: Rng): Draft {
  const nm = fname(rng);
  if (coin(rng)) {
    // Typ A: f = c e^x + d x
    const c = pick(rng, [1, 2, 3, 0.5]);
    const d = pick(rng, [-2, -1, 1, 2]);
    const x0 = pick(rng, [-2, -1, 0, 2, 3]);
    const f = fx(tExp(c), tPoly(d, 1));
    const m = exSum(eConst(c, x0), exNum(d));
    const b = eConst(c * (1 - x0), x0);
    const line = lineExact(m, b);
    const kt = (a: string, mis: NonNullable<ReturnType<typeof tf>["mistakes"]> = []) => tf(a, KEY_E, mis, { exact: true });
    const s1 = step(`Bestimme die Steigung der Tangente an der Stelle x₀ = ${t(x0)} (exakt).`, [fLine(f, nm), { t: "text", parts: [`m = ${nm}′(${t(x0)}) = `, kt(m.inp, [{ term: eConst(c, x0).inp, message: "Der Summand " + (d > 0 ? "" : "−") + absInp(d) + "x hat auch eine Ableitung.", why: "Du hast nur eˣ abgeleitet; die Ableitung von " + qInp(d) + "x ist " + qInp(d) + ".", tag: "Summand vergessen", short: "Jeden Summanden ableiten.", row: 0 }])] }], `In ${M(fxTex(f))}: Welche Ableitung hat jeder Summand bei x₀ = ${t(x0)}?`, `m = ${mn(m.inp)}.`, [wl("Ableitung", "Summenregel: jeder Summand einzeln.", `${nm}'(x)=${fxTex(dFx(f))}\\quad\\Rightarrow\\quad ${nm}'(${qTex(x0)})=${m.tex}`)]);
    s1.hintRetry = `Der e-Teil ${M(fxTex(fx(tExp(c))))} hat an der Stelle ${t(x0)} die Steigung ${M(eConst(c, x0).tex)}. Addiere danach die Ableitung des zweiten Summanden.`;
    const s2 = step("Gib die Gleichung der Tangente an.", [fLine(f, nm), { t: "text", parts: [`y = `, tf(line.inp, KEY_E, [{ term: lineExact(m, eConst(c, x0)).inp, message: "Der Achsenabschnitt ist f(x₀) − m · x₀.", why: "Du hast f(x₀) ohne den Anteil m · x₀ benutzt.", tag: "Achsenabschnitt falsch", short: "b = f(x₀) − m · x₀.", row: 0 }])] }], `In ${M(fxTex(f))}: Welche Gerade durch x₀ = ${t(x0)} hat die Steigung ${M(m.tex)}?`, `y = ${mn(line.inp)}.`, [
      wl("f(x₀)", "Funktionswert am Berührpunkt.", `${nm}(${qTex(x0)})=${exSum(eConst(c, x0), exNum(d * x0)).tex}`),
      wl("Tangente", "y = f(x₀) + m · (x − x₀), dann zusammenfassen.", `y=${line.tex}`),
    ]);
    s2.hintRetry = `Der y-Wert im Berührpunkt ist ${M(exSum(eConst(c, x0), exNum(d * x0)).tex)}. Ziehe dann das Produkt aus Steigung und ${t(x0)} davon ab.`;
    const s3 = step("Wo schneidet die Tangente die y-Achse?", [fLine(f, nm), { t: "text", parts: ["y-Achsenabschnitt: ", kt(b.inp, [])] }], "Setze x = 0 in die Tangentengleichung ein.", `b = ${mn(b.inp)}.`, [wl("Achsenabschnitt", "Wert der Tangente bei x = 0.", `y(0)=${b.tex}`)]);
    return clampRows({ context: `tang3A x0=${x0}`, steps: [s1, s2, s3] });
  }
  // Typ B: Tangente an e^x durch (p | 0)
  const c = pick(rng, [1, 2, 0.5, 3]);
  const p = pick(rng, [-3, -2, -1, 0, 1, 2, 3]);
  const f = fx(tExp(c));
  const x0 = p + 1;
  const yv = eConst(c, x0);
  const s1 = step(`Die Tangente an den Graphen von ${nm} im Punkt B soll durch den Punkt (${t(p)} | 0) auf der x-Achse gehen. Bestimme die Stelle x₀ von B.`, [fLine(f, nm), { t: "text", parts: ["x₀ = ", num(x0, { decimal: false, signed: true, width: 3, mistakes: [mk(p, "Das ist die Stelle, an der die Tangente die x-Achse schneidet, nicht die Berührstelle.", "Setze (p | 0) in y = f(x₀) + f′(x₀)(x − x₀) ein und löse nach x₀.", "tang.p-statt-x0", { tag: "Nullstelle der Tangente", row: 0 }), mk(-x0, "Prüfe das Vorzeichen.", "Aus 1 + p − x₀ = 0 folgt x₀ = p + 1.", "tang.vorzeichen", { tag: "Vorzeichen", row: 0 })] })] }], `Setze den Punkt (${t(p)} | 0) in die Tangentengleichung y = f(x₀) + f′(x₀)(x − x₀) ein.`, `x₀ = ${t(x0)}.`, [
    wl("Ansatz", "Die Tangente in B hat die Gleichung y = f(x₀) + f′(x₀) · (x − x₀). Der Punkt (p | 0) liegt auf ihr.", `0=${c === 1 ? "" : qTex(c)}${EX}^{x_0}+${c === 1 ? "" : qTex(c)}${EX}^{x_0}\\cdot(${qTex(p)}-x_0)`),
    wl("Ausklammern", `e^(x₀) ist nie 0, also muss die Klammer 0 sein.`, `0=${c === 1 ? "" : qTex(c)}${EX}^{x_0}\\,(1+${p < 0 ? "(" + p + ")" : p}-x_0)\\ \\Rightarrow\\ x_0=${qTex(x0)}`),
  ]);
  s1.hintRetry = `In 0 = f(x₀) + f′(x₀) · (${t(p)} − x₀) ist f(x₀) nie 0. Teile deshalb durch f(x₀).`;
  const s2 = step("Bestimme den y-Wert des Berührpunkts B (exakt).", [fLine(f, nm), { t: "text", parts: [`y_B = ${nm}(${t(x0)}) = `, tf(yv.inp, KEY_E, [{ term: eConst(c, -x0).inp, message: "Prüfe das Vorzeichen im Exponenten.", why: `Eingesetzt wird x₀ = ${t(x0)}.`, tag: "Vorzeichen im Exponenten", short: "Hochzahl = x₀.", row: 0 }], { exact: true })] }], `In ${M(fxTex(f))} steht x₀ = ${t(x0)}: Welcher y-Wert gehört zum Berührpunkt?`, `y_B = ${mn(yv.inp)}.`, [wl("Einsetzen", "Funktionswert an der Berührstelle.", `${nm}(${qTex(x0)})=${yv.tex}`)]);
  const mB = eConst(c, x0);
  const bB = eConst(-c * p, x0);
  const lineB = lineExact(mB, bB);
  const wrongLine = lineExact(mB, yv);
  const s3 = step("Gib die Gleichung der Tangente in B an.", [fLine(f, nm), { t: "text", parts: [`Tangente in B: y = `, tf(lineB.inp, KEY_E, [{ term: wrongLine.inp, message: "Der Achsenabschnitt ist y_B − m · x₀, nicht y_B.", why: "Du hast den y-Wert des Berührpunkts als Achsenabschnitt benutzt.", tag: "Achsenabschnitt falsch", short: "b = y_B − m · x₀.", row: 0 }].filter(() => x0 !== 0 || true))] }], `Durch (${t(x0)} | ${M(yv.tex)}) mit Steigung ${M(mB.tex)}: Wie lautet die Gerade?`, `y = ${mn(lineB.inp)}.`, [
    wl("Steigung", "f′(x₀) = c · e^(x₀).", `m=${mB.tex}`),
    wl("Tangente durch (p | 0)", "Die Gerade geht durch den Punkt (p | 0): y = m · (x − p).", `y=${mB.tex.startsWith("-") ? `\\left(${mB.tex}\\right)` : mB.tex}\\cdot\\left(x${p === 0 ? "" : p < 0 ? `+${-p}` : `-${p}`}\\right)=${lineB.tex}`),
  ]);
  if (p !== 0) s3.hintRetry = `Setze m = ${M(mB.tex)} und (${t(p)} | 0) ein: y = ${M(`${mB.tex.startsWith("-") ? `\\left(${mB.tex}\\right)` : mB.tex}\\cdot\\left(x${p < 0 ? `+${-p}` : `-${p}`}\\right)`)}.`;
  return clampRows({ context: `tang3B p=${p}`, steps: [s1, s2, s3] });
}

function tangente(level: Level, rng: Rng): Draft {
  return level === 3 ? tangenteL3(rng) : tangenteL12(rng, level);
}

export const k12Efkt: BlockDef[] = [
  { id: "efkt-ableitung-vermuten", levels: ALL, generate: vermuten },
  { id: "efkt-graph-eigenschaften", levels: ALL, generate: graphEig },
  { id: "efkt-ableiten-summe", levels: ALL, generate: summe },
  { id: "efkt-tangente", levels: ALL, generate: tangente },
];

void qInp; void (null as unknown as Inline);
