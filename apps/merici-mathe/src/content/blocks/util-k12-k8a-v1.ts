// Jahrgang 12/13 · Kapitel 8.1 (Agent a): zgroesse-verteilung-pruefen, zgroesse-verteilung-aufstellen, zgroesse-verteilung-saeulen.
// Siehe scratchpad q/DESIGN-KAP8.md (8.1). Bausteine: util-k12-k8.ts.

import type { BlockDef, Content, Inline, Level, Mistake, Rng } from "../types";
import {
  R1, type Dist, type Rat, type Sty, type MOpt,
  bf, blk, choiceOpts, compose, iText, joinAnd, joinSum, mcqMulti, nTex, nf, pCell, pick, pm, randInt, range, rDec, rEq, rSub, rSum, rTex, rText, rVal, rat, aligned,
  sample, shuffle, step, tabAuto, tabV, text, until, wl, rMul, type WrongFrac, } from "./util-k12-k8";

type Draft = ReturnType<BlockDef["generate"]>;
const cell = (a: Inline | Inline[]): Inline[] => (Array.isArray(a) ? a : [a]);
const LETTERS = ["A", "B", "C"];

// ===========================================================================
// zgroesse-verteilung-pruefen

interface Ctx1 { id: string; ns: number[]; xs: (n: number) => number[]; text: (xs: number[]) => string }
const consecutive = (a: number) => (n: number) => range(a, a + n - 1);
const CTX1: Ctx1[] = [
  { id: "rad", ns: [3, 4, 5], xs: consecutive(1), text: (xs) => `Ein Glücksrad hat Felder mit den Zahlen ${joinAnd(xs.map(iText))}. X ist die Zahl, auf der der Zeiger stehen bleibt.` },
  { id: "rad2", ns: [3, 4], xs: (n) => range(1, n).map((i) => 2 * i), text: (xs) => `Ein Glücksrad hat Felder mit den Zahlen ${joinAnd(xs.map(iText))}. X ist die Zahl, auf der der Zeiger stehen bleibt.` },
  { id: "urne", ns: [3, 4, 5], xs: consecutive(1), text: (xs) => `In einer Urne liegen Kugeln mit den Zahlen ${joinAnd(xs.map(iText))}. Eine Kugel wird gezogen, X ist ihre Zahl.` },
  { id: "baeckerei", ns: [4, 5], xs: consecutive(1), text: () => "Eine Bäckerei hat gezählt, wie viele Brötchen Kunden auf einmal kaufen. X ist die Anzahl der Brötchen pro Einkauf." },
  { id: "schalter", ns: [4, 5], xs: consecutive(0), text: () => "An einem Schalter wird gezählt, wie viele Personen pro Minute ankommen. X ist die Anzahl der Personen pro Minute." },
  { id: "wuerfel", ns: [6], xs: consecutive(1), text: () => "Ein Würfel ist unfair gebaut. X ist die gewürfelte Augenzahl." },
  { id: "spiel", ns: [4, 5], xs: consecutive(0), text: () => "Bei einem Spiel gibt es in jeder Runde einige Punkte. X ist die Punktzahl einer Runde." },
];

const RIGHT_STATEMENTS = [
  { text: "Jede Wahrscheinlichkeit liegt zwischen 0 und 1.", msg: "Diese Aussage gilt immer: Eine Wahrscheinlichkeit ist nie negativ und nie größer als 1." },
  { text: "Alle Wahrscheinlichkeiten zusammen ergeben 1.", msg: "Diese Aussage gilt immer: Eines der möglichen Ergebnisse tritt sicher ein." },
  { text: "Zu jedem Wert von X gehört genau eine Wahrscheinlichkeit.", msg: "Diese Aussage gilt immer: Jedem Wert von X wird genau eine Wahrscheinlichkeit zugeordnet." },
];
const WRONG_STATEMENTS = [
  { text: "Alle Wahrscheinlichkeiten sind gleich groß.", msg: "Bei einem unfairen Würfel sind sie verschieden groß. Gleich groß müssen sie nicht sein." },
  { text: "Die Werte von X sind aufeinanderfolgende ganze Zahlen.", msg: "X kann auch Werte wie 2, 5 und 10 annehmen." },
  { text: "Die größte Wahrscheinlichkeit steht links in der Tabelle.", msg: "Die Reihenfolge der Werte sagt nichts darüber, wo die größte Wahrscheinlichkeit steht." },
  { text: "Die Wahrscheinlichkeiten werden von links nach rechts größer.", msg: "Die Wahrscheinlichkeiten dürfen in jeder Reihenfolge stehen." },
  { text: "Mindestens eine Wahrscheinlichkeit ist größer als 0,5.", msg: "Das muss nicht sein: Beim fairen Würfel ist jede Wahrscheinlichkeit nur 1/6." },
  { text: "Jede Wahrscheinlichkeit hat im Zähler eine 1.", msg: "Zähler und Nenner dürfen beliebig sein, solange der Bruch zwischen 0 und 1 liegt." },
];

/** Zähler zu Wahrscheinlichkeiten c/T; Lücke an Position g */
function gapTable(xs: number[], ps: Rat[], g: number, sty: Sty, gap: Inline | null, xHead = "k"): Content {
  const d: Dist = { xs, ps };
  const cells = ps.map((p, i) => (i === g ? cell(gap ?? "?") : pCell(p, sty)));
  return tabAuto(d, { sty, pCells: cells, xHead });
}

function gapField(ans: Rat, given: Rat[], sty: Sty, invalid: boolean): Inline {
  const sumG = rSum(given);
  const abs = rat(Math.abs(ans.n), ans.d);
  if (sty === "frac") {
    const wrong: WrongFrac[] = [[sumG, "Das ist die Wahrscheinlichkeit der anderen zusammen. Es fehlt der Rest bis 1."]];
    if (invalid) wrong.push([abs, "Prüfe das Vorzeichen: Die gegebenen Werte ergeben zusammen schon mehr als 1."]);
    return bf(ans, wrong);
  }
  const f = sty === "pct" ? 100 : 1;
  const mis: Mistake[] = [pm(rVal(sumG) * f, "Das ist die Wahrscheinlichkeit der anderen zusammen. Es fehlt der Rest bis 1.", sty === "pct" ? "Alle Möglichkeiten zusammen ergeben 100 %." : "Alle Möglichkeiten zusammen ergeben 1.", "Ziehe die Summe der gegebenen Werte von 1 (bzw. 100 %) ab.")];
  if (invalid) mis.push(pm(rVal(abs) * f, "Prüfe das Vorzeichen.", "Die Summe der gegebenen Werte ist größer als 1: Der Rest bis 1 ist dann kleiner als 0.", "Rechne 1 minus die Summe und achte auf das Vorzeichen."));
  return nf(rVal(ans) * f, { mistakes: mis.filter((m) => Math.abs(m.value - rVal(ans) * f) > 1e-9), ...(sty === "pct" ? { unit: "%" } : {}) });
}

const sumTexOf = (ps: Rat[], sty: Sty) => joinSum(ps.map((p) => rTex(p, sty)));
const styWord: Record<Sty, string> = { dec: "als Dezimalzahl", frac: "als Bruch", pct: "in Prozent", auto: "" };

function pruefenStufe12(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, CTX1);
  const n = pick(rng, ctx.ns);
  const xs = ctx.xs(n);
  const sty: Sty = level === 1 ? "dec" : pick(rng, ["dec", "frac", "pct"] as Sty[]);
  const invalid = level === 2 && rng() < 0.4;
  const T = sty === "frac" ? pick(rng, [8, 12, 16, 20]) : sty === "pct" ? 20 : pick(rng, [10, 20]);
  const g = randInt(rng, 0, n - 1);
  let counts: number[];
  let gapRat: Rat;
  if (!invalid) {
    counts = compose(rng, T, n, 1);
    gapRat = rat(counts[g], T);
  } else {
    const k = randInt(rng, 1, Math.max(2, Math.floor(T / 4)));
    const given = until(() => compose(rng, T + k, n - 1, 1), (c) => c.every((v) => v < T));
    counts = [...given.slice(0, g), -k, ...given.slice(g)];
    gapRat = rat(-k, T);
  }
  const ps = counts.map((c) => rat(c, T));
  const given = ps.filter((_, i) => i !== g);
  const field = gapField(gapRat, given, sty, invalid);
  const intro = [text(ctx.text(xs) + " Eine Wahrscheinlichkeit der Tabelle fehlt.")];
  const ansTex = rTex(gapRat, sty);
  const sumG = sumTexOf(given, sty);
  const total = sty === "pct" ? "100\\,\\%" : "1";
  const sumVal = rTex(rSum(given), sty);
  const worked1 = [
    wl("Bedingung", "Alle Wahrscheinlichkeiten ergeben zusammen 1. Die fehlende ist der Rest bis 1.", `P(X=${nTex(xs[g])})=${total}-\\left(${sumG}\\right)`),
    wl("Summe bilden", "Zuerst die gegebenen Wahrscheinlichkeiten addieren.", `${total}-\\left(${sumG}\\right)=${total}-${sumVal}`),
    wl("Rest", invalid ? "Die Summe ist größer als 1, der Rest ist negativ." : "Der Rest bis 1 ist die gesuchte Wahrscheinlichkeit.", `${total}-${sumVal}=${ansTex}${invalid ? "<0" : ""}`),
  ];
  const fillStep = step(
    `Ergänze die fehlende Wahrscheinlichkeit ${styWord[sty]}.`,
    [gapTable(xs, ps, g, sty, field)],
    `Welche Summe ergeben die ${n - 1} Werte, die schon in der Tabelle stehen? Was fehlt bis ${sty === "pct" ? "100 %" : "1"}?`,
    `${sty === "pct" ? "Rest bis 100 %" : "Rest bis 1"}: ${rText(gapRat, sty)}`,
    worked1,
  );
  const firstGiven = given.slice(0, 2);
  const firstSum = rSum(firstGiven);
  const firstParts = firstGiven.map((p) => rText(p, sty)).join(" + ");
  const totalWord = sty === "pct" ? "100 %" : "1";
  const restCount = given.length - firstGiven.length;
  const restClause = restCount > 0 ? `, danach ${restCount === 1 ? "den übrigen Wert" : `die übrigen ${restCount} Werte`}` : "";
  fillStep.hintRetry = rEq(firstSum, gapRat)
    ? `Addiere zuerst die gegebenen Wahrscheinlichkeiten: ${firstParts}${restClause}. Ziehe ihre Summe dann von ${totalWord} ab.`
    : `Addiere zuerst ${firstParts} = ${rText(firstSum, sty)}${restClause}. ${invalid ? `Wie viel liegt dann über ${totalWord}?` : `Wie viel fehlt dann bis ${totalWord}?`}`;
  if (level === 1) {
    const sel = mcqMulti(rng, RIGHT_STATEMENTS.map((s) => ({ text: s.text, message: s.msg })), WRONG_STATEMENTS.map((s) => ({ text: s.text, message: s.msg })), 3, 1, 2)!;
    const rights = RIGHT_STATEMENTS.filter((s) => sel.options.includes(s.text));
    const selStep = step(
      "Wähle alle Aussagen, die für jede Wahrscheinlichkeitsverteilung gelten.",
      [gapTable(xs, ps, g, sty, null), sel],
      `Die Tabelle zeigt nur eine mögliche Verteilung (${rText(ps.filter((_, i) => i !== g)[0], sty)} und ${rText(ps.filter((_, i) => i !== g)[1], sty)}). Gilt jede Aussage für jede Verteilung, oder findest du eine andere Tabelle, bei der sie falsch ist?`,
      "Jede Wahrscheinlichkeit liegt zwischen 0 und 1, alle zusammen ergeben 1.",
      [
        wl("Eigenschaft 1", "Eine Wahrscheinlichkeit ist nie negativ und nie größer als 1.", "0\\le P(X=x_i)\\le 1"),
        wl("Eigenschaft 2", "Die Wahrscheinlichkeiten aller Werte ergeben zusammen 1.", "\\sum_{i=1}^{n} P(X=x_i)=1"),
        wl("Auswahl", rights.length ? `Richtig sind hier: ${rights.map((r) => `„${r.text}“`).join(" und ")}` : "Keine der Aussagen gilt immer."),
      ],
    );
    selStep.hintRetry = `Probiere zwei Verteilungen mit ${ps.length} Werten: lauter gleiche Werte (je 1/${ps.length}) und eine mit einem sehr großen Wert. Welche Aussagen stimmen bei beiden?`;
    return { intro, steps: [selStep, fillStep], context: `rad ${ctx.id}` };
  }
  // Stufe 2: S1 Lücke, S2 Auswahl „Verteilung?“
  const shownCells = ps.map((p) => pCell(p, sty));
  const full = tabAuto({ xs, ps }, { sty, pCells: shownCells });
  const opts: MOpt[] = invalid
    ? [
      { text: "Ja, alle Bedingungen einer Verteilung sind erfüllt.", ok: false, msg: "Eine Wahrscheinlichkeit darf nicht negativ sein. Prüfe die ergänzte Zeile." },
      { text: "Nein, die ergänzte Wahrscheinlichkeit ist negativ.", ok: true },
      { text: "Nein, die ergänzte Wahrscheinlichkeit ist größer als 1.", ok: false, msg: "Der ergänzte Wert ist kleiner als 0, nicht größer als 1." },
      { text: "Nein, die gegebenen Werte sind schon zu klein.", ok: false, msg: "Die gegebenen Werte ergeben zusammen mehr als 1, nicht weniger." },
    ]
    : [
      { text: "Ja, alle Bedingungen einer Verteilung sind erfüllt.", ok: true },
      { text: "Nein, die ergänzte Wahrscheinlichkeit ist negativ.", ok: false, msg: "Der ergänzte Wert liegt zwischen 0 und 1: 1 minus die Summe ist hier positiv." },
      { text: "Nein, die ergänzte Wahrscheinlichkeit ist größer als 1.", ok: false, msg: "Der ergänzte Wert ist kleiner als 1." },
      { text: "Nein, die gegebenen Werte sind schon größer als 1.", ok: false, msg: "Die gegebenen Werte ergeben zusammen weniger als 1." },
    ];
  const decideStep = step(
    "Ist das eine Wahrscheinlichkeitsverteilung?",
    [full, choiceOpts(rng, opts)],
    `Ergibt die Summe der ${n} Tabellenwerte genau ${sty === "pct" ? "100 %" : "1"}?`,
    invalid ? "Eine Wahrscheinlichkeit kann nicht negativ sein." : "Alle Bedingungen sind erfüllt.",
    [
      wl("Summe", "Mit der ergänzten Wahrscheinlichkeit müssen alle zusammen 1 ergeben, und jede liegt zwischen 0 und 1.", invalid ? `P(X=${nTex(xs[g])})=${total}-\\left(${sumG}\\right)=${ansTex}<0` : `P(X=${nTex(xs[g])})=${ansTex}\\,\\Rightarrow\\,0\\le ${ansTex}\\le 1`),
      wl("Urteil", invalid ? "Eine negative Wahrscheinlichkeit gibt es nicht: Das ist keine Verteilung." : "Alle Bedingungen sind erfüllt: Das ist eine Verteilung."),
    ],
  );
  return { intro, steps: [fillStep, decideStep], context: `${ctx.id} ${sty}` };
}

// --- Stufe 3: drei Schätzungen zu einem unfairen Würfel ---------------------

function pruefenStufe3(rng: Rng): Draft {
  const xs = range(1, 6);
  const stys: Sty[] = shuffle(rng, ["dec", "frac", "pct"] as Sty[]);
  const nValid = pick(rng, [1, 2]);
  const validIdx = new Set(sample(rng, [0, 1, 2], nValid));
  const sets: { ps: Rat[]; sty: Sty; valid: boolean }[] = stys.map((sty, i) => {
    const valid = validIdx.has(i);
    if (sty === "dec") {
      const T = pick(rng, [10, 20]);
      const dlt = valid ? 0 : pick(rng, [-2, -1, 1, 2]);
      return { ps: compose(rng, T + dlt, 6, 1).map((c) => rat(c, T)), sty, valid };
    }
    if (sty === "frac") {
      const D = pick(rng, [8, 12, 16]);
      const dlt = valid ? 0 : pick(rng, [-2, -1, 1, 2]);
      return { ps: compose(rng, D + dlt, 6, 1).map((c) => rat(c, D)), sty, valid };
    }
    const base = compose(rng, 20, 6, 1).map((c) => 5 * c);
    if (valid) return { ps: base.map((c) => rDec(c / 100)), sty, valid };
    const i1 = randInt(rng, 0, 5);
    const dl = pick(rng, [-3, -2, -1, -0.5, 0.5, 1, 2, 3]);
    return { ps: base.map((c, i) => rDec((c + (i === i1 ? dl : 0)) / 100)).map((p) => (p.n <= 0 ? rDec(0.005) : p)), sty, valid: false };
  }).map((s) => ({ ...s, valid: rEq(rSum(s.ps), R1) }));
  const validNow = sets.map((s) => s.valid);
  if (!validNow.some(Boolean) || validNow.every(Boolean)) return pruefenStufe3(rng);
  const cellOf = (s: { ps: Rat[]; sty: Sty }, i: number): Inline[] => pCell(s.ps[i], s.sty);
  const table = tabV({ xs, ps: sets[0].ps }, {
    xHead: "Augenzahl", pHead: "Schätzung A", pCells: sets[0].ps.map((_, i) => cellOf(sets[0], i)),
    extra: [
      { head: "Schätzung B", cells: sets[1].ps.map((_, i) => cellOf(sets[1], i)) },
      { head: "Schätzung C", cells: sets[2].ps.map((_, i) => cellOf(sets[2], i)) },
    ],
  });
  const intro = [text("Drei Kinder haben für einen unfairen Würfel je eine Verteilung der Augenzahl X geschätzt.")];
  const sumLine = (k: number) => {
    const s = sets[k];
    const tot = s.sty === "pct" ? "100\\,\\%" : "1";
    return `\\text{Schätzung ${LETTERS[k]}:}&\\,${sumTexOf(s.ps, s.sty)}=${rTex(rSum(s.ps), s.sty)}${s.valid ? "" : `\\ne ${tot}`}`;
  };
  const s1opts: MOpt[] = sets.map((s, k) => ({ text: `Schätzung ${LETTERS[k]}`, ok: s.valid, msg: s.valid ? undefined : `Rechne die Summe der Werte in Schätzung ${LETTERS[k]} aus: Sie ergibt nicht ${s.sty === "pct" ? "100 %" : "1"}.` }));
  const s1 = step(
    "Welche Schätzungen können Wahrscheinlichkeitsverteilungen sein?",
    [table, choiceOpts(rng, s1opts, true, true)],
    `Rechne die ${xs.length} Werte von Schätzung A zusammen (${sets[0].sty === "dec" ? "als Dezimalzahl" : sets[0].sty === "frac" ? "als Bruch" : "in Prozent"}). Ergibt ihre Summe genau ${sets[0].sty === "pct" ? "100 %" : "1"}?`,
    "Eine Schätzung ist nur dann eine Verteilung, wenn die Summe genau 1 (100 %) ist.",
    [wl("Summen", "Jede Schätzung muss zusammen 1 ergeben.", aligned(sets.map((_, k) => sumLine(k)))),
      wl("Auswahl", `Verteilungen sind: ${sets.map((s, k) => (s.valid ? `Schätzung ${LETTERS[k]}` : null)).filter(Boolean).join(", ")}.`)],
  );
  const firstTwoA = sets[0].ps.slice(0, 2);
  const firstTwoASum = rSum(firstTwoA);
  s1.hintRetry = `Rechne zuerst die ersten beiden Werte von Schätzung A zusammen: ${firstTwoA.map((p) => rText(p, sets[0].sty)).join(" + ")} = ${rText(firstTwoASum, sets[0].sty)}. Addiere dann die übrigen Werte.`;
  // S2: Abweichung der Summe bei einer ungültigen Schätzung
  const invalidIdx = sets.map((s, k) => (s.valid ? -1 : k)).filter((k) => k >= 0);
  const k = pick(rng, invalidIdx);
  const sk = sets[k];
  const dev = rSub(rSum(sk.ps), R1);
  const sumR = rSum(sk.ps);
  const abs = rat(Math.abs(dev.n), dev.d);
  let field: Inline;
  if (sk.sty === "frac") {
    field = bf(dev, [[abs, "Prüfe das Vorzeichen: Die Summe ist " + (dev.n < 0 ? "kleiner" : "größer") + " als 1."], [sumR, "Das ist die Summe selbst. Gefragt ist ihr Unterschied zu 1."]]);
  } else {
    const f = sk.sty === "pct" ? 100 : 1;
    field = nf(rVal(dev) * f, {
      ...(sk.sty === "pct" ? { unit: "Prozentpunkte" } : {}),
      mistakes: [
        pm(rVal(abs) * f, "Prüfe das Vorzeichen.", `Die Summe ist ${dev.n < 0 ? "kleiner" : "größer"} als ${sk.sty === "pct" ? "100 %" : "1"}: Der Unterschied „Summe minus ${sk.sty === "pct" ? "100 %" : "1"}“ hat dann ein bestimmtes Vorzeichen.`, "Rechne Summe minus 1 (bzw. 100 %), nicht umgekehrt."),
        pm(rVal(sumR) * f, "Das ist die Summe selbst.", "Gefragt ist, um wie viel die Summe von 1 abweicht.", "Ziehe 1 (bzw. 100 %) von der Summe ab."),
      ].filter((m) => Math.abs(m.value - rVal(dev) * f) > 1e-9),
    });
  }
  const tot = sk.sty === "pct" ? "100\\,\\%" : "1";
  const s2 = step(
    `Um wie viel weicht die Summe von Schätzung ${LETTERS[k]} von ${sk.sty === "pct" ? "100 %" : "1"} ab? Rechne Summe minus ${sk.sty === "pct" ? "100 %" : "1"}; negativ heißt zu klein.`,
    [table, text(`Abweichung ${LETTERS[k]}: `, field, sk.sty === "pct" ? "" : "")],
    `Zähle die ${sk.ps.length} Werte von Schätzung ${LETTERS[k]} zusammen. Liegt das Ergebnis über oder unter ${sk.sty === "pct" ? "100 %" : "1"}?`,
    `Abweichung: ${sk.sty === "pct" ? rText(rMul(dev, rat(100)), "dec") + " Prozentpunkte" : rText(dev, sk.sty)}`,
    [wl("Summe", "Erst die Summe, dann den Unterschied zu 1.", `${sumTexOf(sk.ps, sk.sty)}=${rTex(sumR, sk.sty)}`),
      wl("Abweichung", "Summe minus Soll.", `${rTex(sumR, sk.sty)}-${tot}=${dev.n < 0 ? "" : ""}${rTex(sk.sty === "pct" ? rMul(dev, rat(100)) : dev, sk.sty === "pct" ? "dec" : sk.sty)}${sk.sty === "pct" ? "\\,\\text{Prozentpunkte}" : ""}`)],
  );
  const pairStart = k === 0 ? 2 : 0;
  const pairK = sk.ps.slice(pairStart, pairStart + 2);
  const pairKSum = rSum(pairK);
  const pairWords = pairStart === 2 ? "den dritten und vierten Wert" : "die ersten beiden Werte";
  s2.hintRetry = rEq(pairKSum, dev)
    ? `Addiere zuerst ${pairWords} von Schätzung ${LETTERS[k]}. Ziehe dann ${sk.sty === "pct" ? "100 %" : "1"} von der Gesamtsumme ab.`
    : `Addiere zuerst ${pairWords} von Schätzung ${LETTERS[k]}: ${pairK.map((p) => rText(p, sk.sty)).join(" + ")} = ${rText(pairKSum, sk.sty)}. Addiere dann die übrigen Werte.`;
  const bigger = dev.n > 0;
  const repairOpts: MOpt[] = [
    { text: pick(rng, ["Jeden Wert mit demselben Faktor malnehmen, bis die Summe stimmt.", "Jeden Wert durch die Summe teilen, bis die Summe stimmt."]), ok: true },
    { text: "Zu jedem Wert dieselbe Zahl dazuzählen, bis die Summe stimmt.", ok: false, msg: "Dann ändern sich die Verhältnisse der Werte zueinander." },
    { text: `Nur den größten Wert ${bigger ? "verkleinern" : "vergrößern"}, bis die Summe stimmt.`, ok: false, msg: "Dann bleiben die Verhältnisse der übrigen Werte nicht erhalten." },
    { text: "Nichts ändern: Eine Schätzung kann nicht falsch sein, nur ungenau.", ok: false, msg: "Eine Verteilung muss die Summe 1 haben, auch wenn sie nur geschätzt ist." },
  ];
  const s3 = step(
    `Schätzung ${LETTERS[k]} soll zu einer Verteilung werden. Die Verhältnisse der Werte zueinander sollen gleich bleiben. Was tust du?`,
    [choiceOpts(rng, repairOpts)],
    `Schätzung ${LETTERS[k]} hat ${sk.ps.length} Werte, ihre Summe passt noch nicht. Welche Rechenart ändert die Summe, ohne die Verhältnisse der Werte zu ändern?`,
    "Alle Werte mit demselben Faktor multiplizieren.",
    [wl("Faktor", `Die Summe ist ${rText(sumR, sk.sty === "pct" ? "pct" : sk.sty)} statt ${sk.sty === "pct" ? "100 %" : "1"}. Alle Werte werden mit demselben Faktor multipliziert, bis die Summe stimmt.`, sk.sty === "frac" ? `\\text{Faktor}=\\frac{1}{${rTex(sumR, "frac")}}=${rTex(rat(sumR.d, sumR.n), "frac")}` : sk.sty === "pct" ? `\\text{Faktor}=\\frac{100\\,\\%}{${rTex(sumR, "pct")}}` : `\\text{Faktor}=\\frac{1}{${rTex(sumR, "dec")}}`),
      wl("Warum", "Multiplizieren ändert jeden Wert im gleichen Verhältnis, die Verhältnisse bleiben.")],
  );
  return { intro, steps: [s1, s2, s3], context: "drei Schätzungen" };
}

export const pruefenBlock: BlockDef = blk("zgroesse-verteilung-pruefen", (level, rng) => (level === 3 ? pruefenStufe3(rng) : pruefenStufe12(level, rng)));
