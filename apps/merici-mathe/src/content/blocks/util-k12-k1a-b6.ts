// Jahrgang 12/13 · Kapitel 1.2 (Teil 2): loesbar-lgs-konstruieren, loesbar-sachkontext-unterbestimmt, loesbar-zwei-parameter,
// loesbar-parameter-faelle [eA]. Siehe scratchpad q/DESIGN-KAP1.md.

import type { BlockDef, Content, Inline, Mistake, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import { elimStep, lgsShow } from "./util-k12-k1a-b2";
import { paramComps, substSum, termProse } from "./util-k12-k1a-b5";
import {
  ANZ, ROWN, VX, vielfach, blk, byLevel, classify, coin, comb, fmt, lenChoice, mis, nTex, nn, nonzero, pick, pickSol, polyStr, polyTex, randInt, retry, rowSlots, sel, shuffle, step,
  sysShow, termTex, tgv, tx, wl, X, type Elim, type Row, type Sys,
} from "./util-k12-k1a";

export const gaussB6: BlockDef[] = [];
const XYZ = ["x", "y", "z"];
/** Zahl für Tipps: negatives Vorzeichen als Bindestrich, damit es zur Anzeige im Aufgabentext passt */
const pnum = (v: number) => fmt(v).replace(/−/g, "-");
/** Zahl in einer Rechnung: negative Werte in Klammern */
const pf = (v: number) => (v < 0 ? `(${pnum(v)})` : pnum(v));
const dedupeTerms = <T extends { term: string }>(list: T[]): T[] => list.filter((x, i, arr) => arr.findIndex((y) => y.term === x.term) === i);

// ===========================================================================
// 5. loesbar-lgs-konstruieren

type Kind = "none" | "one" | "inf";
const kIdx = (k: Kind) => (k === "none" ? 0 : k === "one" ? 1 : 2);
function anzahlChoice(kind: Kind, msgs: Partial<Record<Kind, string>>): Content {
  return { t: "choice", options: ANZ, answer: [kIdx(kind)], mistakes: (["none", "one", "inf"] as Kind[]).filter((k) => k !== kind).map((k) => ({ option: kIdx(k), message: msgs[k] ?? "Prüfe noch einmal, was nach dem Umformen in der letzten Zeile steht.", why: "Die Anzahl der Lösungen hängt von der letzten Zeile nach dem Umformen ab.", next: "Bilde III − (Kombination aus I und II) und lies das Ergebnis.", row: 0, short: "Die letzte Zeile entscheidet." })) };
}

function konstruierenL1(rng: Rng) {
  const sol = pickSol(rng, 3, 1, 4, { distinct: false });
  const rows: Sys = retry(() => {
    const r: Sys = [0, 1, 2].map(() => { const a = [0, 0, 0].map(() => (rng() < 0.15 ? 0 : nonzero(rng, -3, 3))); return { a, c: a.reduce((q, v, j) => q + v * sol[j], 0) }; });
    if (r.some((x) => x.a.filter((v) => v !== 0).length < 2)) return null;
    return classify(r).kind === "one" ? r : null;
  });
  const mist = (r: Row): Mistake[] => {
    const abs = r.a.reduce((q, v, j) => q + Math.abs(v) * Math.abs(sol[j]), 0);
    return abs !== r.c ? [mis(abs, "Die Vorzeichen der Koeffizienten gehören mit zur Rechnung.", "Du hast mit den Beträgen der Koeffizienten gerechnet.", "Setze (1 | 2 | 3) in die linke Seite ein und beachte jedes Vorzeichen.", 0, "Minus-Koeffizienten verringern die Summe.")] : [];
  };
  const shown = rows.map((r) => ({ l: termTex(r.a, VX), r: nn(r.c, mist(r)) }));
  const k0 = rows[0].a.findIndex((v, j) => v !== 0 && !rows.some((r) => r.c === v * sol[j]));
  const s = { ...step(`Ergänze die rechten Seiten so, dass $(${sol.map(nTex).join(" \\mid ")})$ eine Lösung des Systems ist.`, [sysShow(shown)],
    `Setze x = ${fmt(sol[0])}, y = ${fmt(sol[1])}, z = ${fmt(sol[2])} in die linke Seite von I ein. Was gehört nach rechts?`, rows.map((r) => fmt(r.c)).join(", "),
    [wl("Lösung einsetzen", `x = ${fmt(sol[0])}, y = ${fmt(sol[1])}, z = ${fmt(sol[2])} kommen in jede linke Seite.`, rows.map((r) => `${termTex(r.a, VX)} = ${r.a.map((c, j) => (c === 0 ? "" : `${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c) + "\\cdot "}${sol[j] < 0 ? `(${nTex(sol[j])})` : nTex(sol[j])}`)).filter(Boolean).join(" ").replace(/^\+ /, "")}`.replace(" = ", " &= ")).join(" \\\\ ").replace(/^/, "\\begin{aligned}").concat("\\end{aligned}")), wl("Ergebnisse", "Die Ergebnisse sind die rechten Seiten.", rows.map((r) => nTex(r.c)).join(",\\;\\; "))]), ...(k0 >= 0 ? { hintRetry: `In Zeile I ergibt ${pnum(rows[0].a[k0])} · ${pnum(sol[k0])} den Wert ${pnum(rows[0].a[k0] * sol[k0])}. Rechne danach die übrigen Glieder dazu.` } : {}) };
  return { steps: [s], context: "rechte-seiten" };
}

function konstruierenL2(rng: Rng) {
  const out = retry(() => {
    const sol = pickSol(rng, 3, -2, 4, { distinct: false });
    const I: Row = { a: [1, nonzero(rng, -3, 3), nonzero(rng, -3, 3)], c: 0 };
    I.c = I.a.reduce((q, v, j) => q + v * sol[j], 0);
    const II: Row = { a: [nonzero(rng, -3, 3), nonzero(rng, -3, 3), nonzero(rng, -3, 3)], c: 0 };
    II.c = II.a.reduce((q, v, j) => q + v * sol[j], 0);
    const al = pick(rng, [2, 3, 1, -1]), be = pick(rng, [-1, 1, 2, -2]);
    const III = comb(I, al, II, be);
    if (III.a.some((v) => Math.abs(v) > 9) || Math.abs(III.c) > 30 || III.a.filter((v) => v !== 0).length < 2) return null;
    return { I, II, III, al, be };
  });
  const { I, II, III, al, be } = out;
  const comb2 = `${al === 1 ? "" : al === -1 ? "−" : al < 0 ? "−" + -al + " · " : al + " · "}I ${be < 0 ? "−" : "+"} ${Math.abs(be) === 1 ? "" : Math.abs(be) + " · "}II`;
  const slots = rowSlots(III, VX, { mist: (c) => { const v = c === 3 ? III.c : III.a[c]; const other = c === 3 ? al * I.c - be * II.c : al * I.a[c] - be * II.a[c]; return other !== v ? [mis(other, `Das Vorzeichen von ${be < 0 ? "II" : "II"} in der Kombination beachten.`, "Du hast die zweite Zeile mit dem falschen Vorzeichen verrechnet.", "Rechne Stelle für Stelle: Faktor mal Zahl in I, dann das Vorzeichen von II beachten.", 1, "Das Vorzeichen vor II gilt für jede Stelle.")] : []; } });
  const k1 = [0, 1, 2].find((c) => ![al * I.a[c], be * II.a[c]].some((v) => [III.a[0], III.a[1], III.a[2], III.c].includes(v)));
  const s1 = { ...step(`Bilde die Zeile III als ${comb2}.`, [sysShow([I, II, { l: slots.l, r: slots.r }], { names: ["I", "II", "III"] })],
    `Beginne bei der Stelle vor x: ${fmt(al)} · ${fmt(I.a[0])} und ${fmt(be)} · ${fmt(II.a[0])} verrechnen. Was steht dann dort?`, X(`III: ${termTex(III.a, VX, true)} = ${fmt(III.c)}`),
    [wl("Vielfache bilden", `Jede Zahl von I mit ${fmt(al)} und jede Zahl von II mit ${Math.abs(be)} multiplizieren.`, `${al}\\cdot\\text{I}: ${termTex(I.a.map((v) => al * v), VX, true)} = ${nTex(al * I.c)} \\\\ ${be < 0 ? "-" : "+"}${Math.abs(be)}\\cdot\\text{II}: ${termTex(II.a.map((v) => be * v), VX, true)} = ${nTex(be * II.c)}`.replace(/^/, "\\begin{aligned}").replace(/\\\\ /, "\\\\ ") + "\\end{aligned}"), wl("Zeilen verrechnen", "Stellenweise addieren, auch rechts.", `\\text{III}: ${termTex(III.a, VX, true)} = ${nTex(III.c)}`)]), ...(k1 !== undefined ? { hintRetry: `Vor ${XYZ[k1]} ergibt ${pf(al)} · ${pf(I.a[k1])} = ${pnum(al * I.a[k1])} und ${pf(be)} · ${pf(II.a[k1])} = ${pnum(be * II.a[k1])}. Addiere die beiden Werte.` } : {}) };
  // Zusatzfrage: dieselbe linke Seite, rechte Seite r′ (gleich oder verschieden)
  const same = coin(rng);
  const r2 = same ? III.c : III.c + pick(rng, [1, 2, 3, -1, -2]);
  const kind: Kind = same ? "inf" : "none";
  const s2 = step("Wie viele Lösungen hat dieses System?", [sysShow([I, II, { l: termTex(III.a, VX, true), r: nTex(r2) }], { names: ["I", "II", "III"] }), anzahlChoice(kind, { one: "Zeile III ist eine Kombination von I und II: Die drei Gleichungen sind nicht unabhängig.", inf: same ? "" : "Die rechte Seite von III passt nicht zur Kombination: Es entsteht 0 = c mit c ≠ 0.", none: same ? "Die rechte Seite stimmt mit der Kombination überein: Es entsteht 0 = 0." : "" })],
    `In Zeile III steht rechts ${pnum(r2)}. Bilde III − (${comb2}) und lies das Ergebnis.`, ANZ[kIdx(kind)],
    [wl("Kombination prüfen", `Die Kombination ${comb2} hat die rechte Seite ${fmt(III.c)}; in III steht ${fmt(r2)}.`), wl("Fall", same ? "0 = 0: unendlich viele Lösungen." : `0 = ${fmt(r2 - III.c)}: keine Lösung.`)]);
  return { steps: [s1, s2], context: same ? "inf" : "none" };
}

function konstruierenL3(rng: Rng) {
  const variant = coin(rng) ? "c" : "a";
  const out = retry(() => {
    const sol = pickSol(rng, 3, -2, 4, { distinct: false });
    const I: Row = { a: [1, nonzero(rng, -3, 3), nonzero(rng, -3, 3)], c: 0 };
    const II: Row = { a: [nonzero(rng, -3, 3), nonzero(rng, -3, 3), nonzero(rng, -3, 3)], c: 0 };
    I.c = I.a.reduce((q, v, j) => q + v * sol[j], 0); II.c = II.a.reduce((q, v, j) => q + v * sol[j], 0);
    const III = comb(I, 1, II, 1);
    const j = randInt(rng, 0, 2);
    if (III.a.some((v) => Math.abs(v) > 8) || III.a[j] === 0 || III.a.filter((v) => v !== 0).length < 2 || Math.abs(III.c) > 25) return null;
    // Richtung der Lösungsgeraden von I und II: Komponente j ≠ 0 (sonst gäbe es mit falschem Koeffizienten keine Lösung statt genau einer)
    const dir = [I.a[1] * II.a[2] - I.a[2] * II.a[1], I.a[2] * II.a[0] - I.a[0] * II.a[2], I.a[0] * II.a[1] - I.a[1] * II.a[0]];
    if (dir[j] === 0 || dir.every((v) => v === 0)) return null;
    // Probe: bei falschem Koeffizienten genau eine Lösung
    return { I, II, III, j };
  });
  const { I, II, III, j } = out;
  const right = variant === "c" ? III.c : III.a[j];
  const s1: Step = variant === "c"
    ? step("Bestimme c so, dass das System lösbar ist (unendlich viele Lösungen).", [sysShow([I, II, { l: termTex(III.a, VX, true), r: "c" }], { names: ["I", "II", "III"] }), tx("$c =$ ", nn(right, [mis(right + 1, "Mit diesem c entsteht nach dem Umformen 0 = 1, nicht 0 = 0.", "Du hast die Summe der rechten Seiten von I und II falsch gerechnet.", "III muss die Summe von I und II sein: Addiere auch die rechten Seiten.", 0, "Die rechte Seite von III ist die Summe der rechten Seiten von I und II.")]))],
      `In Zeile I steht rechts ${fmt(I.c)}, in II ${fmt(II.c)}. Was muss dann rechts in III stehen?`, `c = ${fmt(right)}`,
      [wl("III als Summe", "III muss I + II sein, damit nach dem Umformen 0 = 0 entsteht.", `\\text{I}+\\text{II}: ${termTex(III.a, VX, true)} = ${nTex(I.c)} + ${I.c < 0 && II.c < 0 ? "" : ""}${II.c < 0 ? `(${nTex(II.c)})` : nTex(II.c)}`), wl("Ergebnis", `c = ${fmt(right)}.`)])
    : step("Bestimme a so, dass das System unendlich viele Lösungen hat.", [sysShow([I, II, { l: termTex(III.a.map((v, i) => (i === j ? 0 : v)), VX, true).replace(new RegExp(`0${XYZ[j]}`), `a${XYZ[j]}`), r: nTex(III.c) }], { names: ["I", "II", "III"] }), tx("$a =$ ", nn(right, [mis(right + 1, "Mit diesem a bleibt nach dem Umformen noch ein Glied stehen.", "Du hast die Koeffizienten von I und II falsch addiert.", "III muss die Summe von I und II sein: Addiere auch den Koeffizienten.", 0, "Die Zahl vor " + XYZ[j] + " in III ist die Summe der Zahlen in I und II.")]))],
      `Welche Beziehung muss zwischen III, I und II gelten, damit unendlich viele Lösungen entstehen?`, `a = ${fmt(right)}`,
      [wl("III als Summe", "III muss I + II sein.", `\\text{I}+\\text{II}: ${termTex(III.a, VX, true)} = ${nTex(III.c)}`), wl("Ergebnis", `a = ${fmt(III.a[j])}.`)]);
  // Zweite Frage: konkreter Wert (richtig oder falsch)
  const good = coin(rng);
  const given = good ? right : right + pick(rng, [1, 2, -1, -2]);
  const III2: Row = variant === "c" ? { a: III.a, c: given } : { a: III.a.map((v, i) => (i === j ? given : v)), c: III.c };
  const kind: Kind = classify([I, II, III2]).kind as Kind;
  const s2 = step(`Setze ${variant === "c" ? "c" : "a"} = ${fmt(given)}. Wie viele Lösungen hat das System?`, [sysShow([I, II, III2], { names: ["I", "II", "III"] }), anzahlChoice(kind, {
    none: variant === "c" ? "Mit c = " + fmt(given) + " ist III die Summe von I und II: 0 = 0 entsteht." : "Mit diesem a bleibt eine Gleichung für x, y oder z übrig.",
    one: "III − I − II liefert ein Glied mit Variable: Dann ist die Lösung eindeutig.",
    inf: variant === "c" ? "III − I − II ergibt 0 = c′ mit c′ ≠ 0: kein Lösung." : "III − I − II enthält noch eine Variable: genau eine Lösung.",
  })], `In Zeile III steht rechts ${fmt(given)}. Bilde III − I − II: Was bleibt rechts?`, ANZ[kIdx(kind)],
  [wl("III − I − II", variant === "c" ? `Links entsteht 0, rechts ${fmt(given - III.c)}.` : `Links bleibt ${X(termTex(XYZ.map((_, i) => (i === j ? given - III.a[j] : 0)), XYZ))} übrig, rechts 0.`, variant === "c" ? `0 = ${nTex(given - III.c)}` : `${termTex(XYZ.map((_, i) => (i === j ? given - III.a[j] : 0)), XYZ)} = 0`), wl("Fall", good ? "0 = 0: unendlich viele Lösungen." : variant === "c" ? "0 = c′ mit c′ ≠ 0: keine Lösung." : "Eine Variable ist festgelegt, dann sind alle festgelegt: genau eine Lösung.")]);
  return { steps: [s1, s2], context: `${variant}-${good ? "ok" : "falsch"}` };
}
gaussB6.push(blk("loesbar-lgs-konstruieren", byLevel((_l, r) => konstruierenL1(r), (_l, r) => konstruierenL2(r), (_l, r) => konstruierenL3(r))));

// ===========================================================================
// 6. loesbar-sachkontext-unterbestimmt

interface UCtx { name: string; intro: string; pools: [number[], number[], number[]]; item: (p: number, i: number) => string; extra?: (p: number[]) => string; count: string; value: string; valueWord: string; verb: string }
const UCTX: UCtx[] = [
  { name: "scheine", intro: "Ein Geldautomat zahlt einen Betrag in Geldscheinen von drei verschiedenen Werten aus.", pools: [[5, 10], [10, 20], [20, 50]], item: (p) => `${p}-€-Scheine`, count: "Scheine", value: "€", valueWord: "Betrag", verb: "ausgegeben" },
  { name: "muenzen", intro: "In einem Sparschwein liegen nur Münzen von drei Sorten.", pools: [[10, 20], [20, 50], [50, 100]], item: (p) => (p >= 100 ? `${p / 100}-€-Münzen` : `${p}-Cent-Münzen`), count: "Münzen", value: "Cent", valueWord: "Gesamtwert", verb: "enthalten" },
  { name: "kiosk", intro: "Ein Schulkiosk verkauft Brezeln, Brötchen und Kuchenstücke zu festen ganzzahligen Preisen.", pools: [[1, 2], [2, 3], [3, 4, 5]], item: (_p, i) => ["Brezeln", "Brötchen", "Kuchenstücke"][i], extra: (p) => `Eine Brezel kostet ${p[0]} €, ein Brötchen ${p[1]} € und ein Kuchenstück ${p[2]} €.`, count: "Stück", value: "€", valueWord: "Einnahmen", verb: "verkauft" },
  { name: "wanderbus", intro: "Ein Verein mietet Fahrzeuge mit verschieden vielen Sitzplätzen für einen Ausflug.", pools: [[8, 9], [16, 18], [24, 27, 32]], item: (p) => `Fahrzeuge mit ${p} Plätzen`, count: "Fahrzeuge", value: "Plätze", valueWord: "Sitzplätze", verb: "gemietet" },
  { name: "futter", intro: "Ein Tierpark bestellt Futtersäcke in drei Größen.", pools: [[5, 10], [10, 20, 25], [20, 30, 40, 50]], item: (p) => `${p}-kg-Säcke`, count: "Säcke", value: "kg", valueWord: "Gesamtmasse", verb: "bestellt" },
  { name: "basteln", intro: "Ein Bastelladen packt Perlen in drei Setgrößen zusammen.", pools: [[20, 25], [40, 50], [60, 75, 100]], item: (p) => `Sets mit ${p} Perlen`, count: "Sets", value: "Perlen", valueWord: "Gesamtzahl der Perlen", verb: "gepackt" },
];

interface UFam { ctx: UCtx; p: number[]; a: number; b: number; x0: number; y0: number; N: number; W: number; kmax: number; D: 0 | 1; names: string[] }
function ufam(rng: Rng, K: number[]): UFam {
  const ctx = pick(rng, UCTX);
  return retry(() => {
    const p = ctx.pools.map((pool) => pick(rng, pool));
    if (new Set(p).size < 3) return null;
    // Richtung (a, b, 1) mit a + b + 1 = 0 und p·v = 0
    const [p1, p2, p3] = p;
    if (p1 === p2) return null;
    const a = (p2 - p3) / (p1 - p2);
    if (!Number.isInteger(a) || a === 0 || a === -1 || Math.abs(a) > 5) return null;
    const b = -1 - a;
    // fallende Variable D
    const D: 0 | 1 = a < 0 ? 0 : 1;
    const slope = Math.abs(D === 0 ? a : b);
    const k = pick(rng, K);
    const d0 = slope * (k - 1) + randInt(rng, 0, slope - 1);
    const other = randInt(rng, 0, 4);
    const x0 = D === 0 ? d0 : other, y0 = D === 0 ? other : d0;
    const N = x0 + y0;
    if (N < 4 || N > 40) return null;
    const W = p1 * x0 + p2 * y0;
    return { ctx, p, a, b, x0, y0, N, W, kmax: Math.floor(d0 / slope), D, names: p.map((v, i) => ctx.item(v, i)) };
  });
}
const uEq = (f: UFam): { l: string; r: string }[] => [
  { l: "x + y + z", r: `${f.N}` },
  { l: termTex(f.p, XYZ), r: `${f.W}` },
];
const uIntro = (f: UFam): Content[] => [
  tx(f.ctx.intro + (f.ctx.extra ? " " + f.ctx.extra(f.p) : "")),
  tx(`$x$, $y$, $z$ sind die Anzahlen der ${f.names[0]}, ${f.names[1]} und ${f.names[2]}. ${f.ctx.name === "muenzen" ? `Insgesamt sind es ${f.N} Münzen` : `Es werden insgesamt ${f.N} ${f.ctx.count} ${f.ctx.verb}`}; ${f.ctx.valueWord}: ${f.W} ${f.ctx.value}.`),
  sysShow(uEq(f)),
];
const famTex = (f: UFam) => `\\begin{aligned}x &= ${polyTex(f.x0, [f.a], ["t"])} \\\\ y &= ${polyTex(f.y0, [f.b], ["t"])} \\\\ z &= t\\end{aligned}`;
const xyMist = (f: UFam): [{ term: string; message: string }[], { term: string; message: string }[]] => [
  dedupeTerms([{ term: polyStr(f.x0, [-f.a], ["t"]), message: "Prüfe das Vorzeichen des t-Gliedes." }, { term: polyStr(f.x0, [f.a + 1], ["t"]), message: "Setze z = t in beide Gleichungen ein, bevor du x bestimmst." }]),
  dedupeTerms([{ term: polyStr(f.y0, [-f.b], ["t"]), message: "Prüfe das Vorzeichen des t-Gliedes." }, { term: polyStr(f.y0, [f.b - 1], ["t"]), message: "Setze z = t in beide Gleichungen ein, bevor du y bestimmst." }]),
];

function sachUL1(rng: Rng) {
  const f = ufam(rng, [1, 2, 3]);
  const ts = [0, 1, 2];
  const xs = ts.map((t) => f.x0 + f.a * t), ys = ts.map((t) => f.y0 + f.b * t);
  const sens = ts.filter((t) => xs[t] >= 0 && ys[t] >= 0);
  const head: Inline[][] = [["t"], ["x"], ["y"], ["z"]];
  const rowsT: Inline[][][] = ts.map((t) => [[String(t)], [nn(xs[t], [mis(f.x0 + t, "Setze t in die Gleichung für x ein und beachte das Vorzeichen des t-Gliedes.", "Du hast t mit dem falschen Vorzeichen oder ohne Faktor eingesetzt.", `Rechne ${f.x0} + (${f.a}) · ${t} Schritt für Schritt.`, 0, "Der Faktor vor t gehört zur Rechnung.")].filter((x) => x.value !== xs[t]), { decimal: false })], [nn(ys[t], [], { decimal: false })], [String(t)]]);
  const firstV = f.x0 !== 0 ? "x" : "y";
  const firstN = f.x0 !== 0 ? f.x0 : f.y0;
  const s1 = { ...step("Berechne x und y für t = 0, 1 und 2 (z = t).", [{ t: "text", parts: [`$${famTex(f)}$`] }, { t: "table", head, rows: rowsT }],
    `Beginne mit t = 0: Setze in x = ${polyStr(f.x0, [f.a], ["t"])} ein. Was kommt heraus?`, ts.map((t) => `t = ${t}: (${fmt(xs[t])} | ${fmt(ys[t])} | ${t})`).join("; "),
    [wl("t einsetzen", "Für jedes t werden x und y berechnet; z ist t.", `\\begin{aligned}${ts.map((t) => `x_{${t}} &= ${f.x0}${f.a < 0 ? " - " : " + "}${Math.abs(f.a)}\\cdot ${t}`).join(" \\\\ ")}\\end{aligned}`), wl("Ergebnisse", "Die berechneten Werte stehen in der Tabelle.", `\\begin{aligned}${ts.map((t) => `&(${xs[t]} \\mid ${ys[t]} \\mid ${t})`).join(" \\\\ ")}\\end{aligned}`)]), hintRetry: `Bei t = 0 fällt das t-Glied weg: ${firstV} = ${pnum(firstN)}. Berechne dann die andere Variable für t = 0.` };
  const names = ts.map((t) => `t = ${t}`);
  const s2 = step("Welche Zeilen der Tabelle geben eine sinnvolle Lösung? Negative Anzahlen gibt es nicht.", [{ t: "choice", options: names, answer: sens, multiple: true, mistakes: ts.flatMap((t) => (sens.includes(t) ? [{ option: t, message: "Prüfe, ob in der Zeile eine Anzahl negativ ist.", why: "Eine sinnvolle Lösung hat ganzzahlige Anzahlen, die nicht negativ sind.", next: "Sieh dir x, y und z in dieser Zeile an.", row: 1, short: "Hier sind alle Anzahlen nicht negativ." }] : [{ option: t, message: `In dieser Zeile ist eine Anzahl negativ (${xs[t] < 0 ? "x" : "y"} = ${fmt(xs[t] < 0 ? xs[t] : ys[t])}).`, why: "Negative Anzahlen gibt es nicht.", next: "Streiche alle Zeilen mit einer negativen Anzahl.", row: 1, short: "Eine Anzahl ist negativ." }])) }],
    `Prüfe die 3 Zeilen der Tabelle: Welche enthält eine negative Anzahl?`, `sinnvoll: ${sens.map((t) => `t = ${t}`).join(", ")}`,
    [wl("Tabelle prüfen", "Jede Zeile wird auf negative Zahlen geprüft.", ts.map((t) => `t = ${t}:\\;\\; (${xs[t]} \\mid ${ys[t]} \\mid ${t})`).join(" \\\\ ").replace(/^/, "\\begin{aligned}").replace(/$/, "\\end{aligned}").replace(/\\;\\; \(/g, "&& (")), wl("Ergebnis", `Sinnvoll ${sens.length === 1 ? "ist" : "sind"} ${sens.map((t) => `t = ${t}`).join(" und ")}.`)]);
  return { intro: uIntro(f), steps: [s1, s2], context: f.ctx.name };
}

function sachUTerms(f: UFam): Step {
  const [mx, my] = xyMist(f);
  const A = f.p[1] - f.p[0], B = f.p[2] - f.p[0], C = f.W - f.p[0] * f.N;
  return { ...step("Setze z = t und berechne x und y in Abhängigkeit von t.", [tx("$x =$ ", tgv(polyStr(f.x0, [f.a], ["t"]), ["t"], mx), "   $y =$ ", tgv(polyStr(f.y0, [f.b], ["t"]), ["t"], my))],
    `In Zeile II steht vor x die ${fmt(f.p[0])}. Rechne II − ${fmt(f.p[0])} · I: Was bleibt für y und z?`, X(`x = ${polyTex(f.x0, [f.a], ["t"])}, y = ${polyTex(f.y0, [f.b], ["t"])}`),
    [
      wl("Eliminieren", `Aus I und II wird x eliminiert: II − ${f.p[0]} · I ergibt eine Gleichung für y und z.`, `${A}\\,y + ${B}\\,z = ${C}`),
      wl("Nach y auflösen", "Setze z = t in die neue Gleichung ein und löse nach y auf.", `\\begin{aligned}${A}\\,y + ${B}\\,t &= ${C} \\\\ ${A === 1 ? "" : A + "\\,"}y &= ${C} - ${B}\\,t \\\\ y &= ${polyTex(f.y0, [f.b], ["t"])}\\end{aligned}`),
      wl("x bestimmen", "Setze y und z in I ein.", famTex(f)),
    ]), hintRetry: `In Zeile I steht vor x die 1, mit dem Faktor ${pnum(f.p[0])} wird daraus ${pnum(f.p[0])}, genau wie in Zeile II. Danach fällt x weg.` };
}

function sachUL2(rng: Rng) {
  const f = ufam(rng, [1, 2, 3]);
  const D = f.D === 0 ? "x" : "y";
  const bound = f.kmax;
  const cond = lenChoice(rng, [`t ist eine natürliche Zahl mit ${D} ≥ 0, also t ≤ ${bound}`, `t ∈ ℕ und ${D} ≥ 0, das heißt t ≤ ${bound}`], [
    { texts: ["t ist irgendeine reelle Zahl", "t ∈ ℝ, sonst keine Bedingung"], message: "Anzahlen sind ganze Zahlen, t darf nicht beliebig sein.", why: "t ist eine Anzahl (z = t).", next: "Welche Zahlen kommen für eine Anzahl in Frage?" },
    { texts: ["t ist eine natürliche Zahl, sonst keine Bedingung", "t ∈ ℕ, mehr ist nicht nötig"], message: `Auch ${D} = ${X(polyTex(D === "x" ? f.x0 : f.y0, [D === "x" ? f.a : f.b], ["t"]))} darf nicht negativ werden.`, why: "x und y sind ebenfalls Anzahlen.", next: `Setze ${D} ≥ 0 und löse nach t auf.` },
    { texts: [`t ist eine natürliche Zahl mit ${D} ≥ 0, also t ≥ ${bound}`, `t ∈ ℕ und ${D} ≥ 0, das heißt t ≥ ${bound}`], message: "Die Ungleichung dreht sich beim Umstellen: t darf nicht zu groß werden.", why: `Mit wachsendem t wird ${D} kleiner.`, next: `Löse ${D} ≥ 0 nach t auf und beachte das Vorzeichen des t-Gliedes.` },
  ]);
  const slopeVar = D === "x" ? f.a : f.b;
  const cstVar = D === "x" ? f.x0 : f.y0;
  const s2 = { ...step("Welche Bedingung muss t erfüllen, damit die Lösung im Sachzusammenhang sinnvoll ist?", [cond], `Alle 3 Anzahlen müssen ganz und nicht negativ sein. Ab welchem t wird ${D} negativ?`, `t ∈ ℕ mit ${D} ≥ 0, also t ≤ ${bound}`,
    [wl("Bedingungen sammeln", "z = t ist eine Anzahl, x und y ebenfalls.", `t \\in \\mathbb{N},\\quad x \\ge 0,\\quad y \\ge 0`), wl("Einschränken", `${D} ≥ 0 liefert die obere Grenze t ≤ ${bound}.`, `${D === "x" ? polyTex(f.x0, [f.a], ["t"]) : polyTex(f.y0, [f.b], ["t"])} \\ge 0 \\;\\Rightarrow\\; t \\le ${bound}`)]), hintRetry: `In ${D} = ${termProse([cstVar, slopeVar])} ist der Faktor vor t die ${pnum(slopeVar)}. Aus ${D} = 0 wird ${pnum(slopeVar)} · t = ${pnum(-cstVar)}.` };
  return { intro: uIntro(f), steps: [sachUTerms(f), s2], context: f.ctx.name };
}

function sachUL3(rng: Rng) {
  const f = ufam(rng, [2, 3, 4]);
  const cnt = f.kmax + 1;
  const s2 = step("Wie viele sinnvolle Lösungen hat die Aufgabe? Gesucht sind alle t, bei denen x, y und z ganz und nicht negativ sind.", [tx("Anzahl: ", nn(cnt, [mis(cnt - 1, "t = 0 gehört auch dazu.", "Du hast t = 0 nicht mitgezählt.", "Zähle alle ganzen t von 0 bis zur Grenze.", 1, "Von t = 0 bis zur oberen Grenze sind es eine Zahl mehr als die Grenze."), mis(cnt + 1, "Prüfe die obere Grenze für t noch einmal.", "Du hast zu viele Werte für t gezählt.", `Setze ${f.D === 0 ? "x" : "y"} ≥ 0 und löse nach t auf.`, 1, "Die Grenze kommt aus der Nichtnegativität.")], { decimal: false }))],
    `Welche t sind möglich? Bestimme die Grenze aus ${f.D === 0 ? "x" : "y"} ≥ 0 und zähle von t = 0 an.`, `${cnt}`,
    [wl("Grenze bestimmen", `${f.D === 0 ? "x" : "y"} ≥ 0 liefert t ≤ ${f.kmax}.`, `${f.D === 0 ? polyTex(f.x0, [f.a], ["t"]) : polyTex(f.y0, [f.b], ["t"])} \\ge 0 \\;\\Rightarrow\\; t \\le ${f.kmax}`), wl("Zählen", `t ∈ {${Array.from({ length: cnt }, (_, i) => i).join(", ")}}: ${cnt} Lösungen.`, Array.from({ length: cnt }, (_, t) => `(${f.x0 + f.a * t} \\mid ${f.y0 + f.b * t} \\mid ${t})`).join(",\\;\\; "))]);
  return { intro: uIntro(f), steps: [sachUTerms(f), s2], context: f.ctx.name };
}
gaussB6.push(blk("loesbar-sachkontext-unterbestimmt", byLevel((_l, r) => sachUL1(r), (_l, r) => sachUL2(r), (_l, r) => sachUL3(r))));

// ===========================================================================
// 7. loesbar-zwei-parameter

/** Gleichung u·a + v·b + w·c = d, nach der Variablen mit Koeffizient a aufgelöst; free = die beiden anderen (Parameter s, t) */
function planeSol(row: Row, u: number): { comps: { c0: number; k: number[] }[]; vars: string[] } {
  const others = [0, 1, 2].filter((i) => i !== u);
  const comps = [0, 1, 2].map(() => ({ c0: 0, k: [0, 0] }));
  comps[u] = { c0: row.c / row.a[u], k: others.map((o) => -row.a[o] / row.a[u]) };
  others.forEach((o, i) => { comps[o] = { c0: 0, k: i === 0 ? [1, 0] : [0, 1] }; });
  return { comps, vars: ["s", "t"] };
}
const compStr2 = (c: { c0: number; k: number[] }) => polyStr(c.c0, c.k, ["s", "t"]);
const compTex2 = (c: { c0: number; k: number[] }) => polyTex(c.c0, c.k, ["s", "t"]);
function lForm2(comps: { c0: number; k: number[] }[], mist: (i: number) => { term: string; message: string }[]) {
  const g = comps.map((c, i) => tgv(compStr2(c), ["s", "t"], dedupeTerms(mist(i))));
  return m`L = \{(${g[0]} \mid ${g[1]} \mid ${g[2]}) \}`;
}

function zweiL12(rng: Rng, level: 1 | 2) {
  const row = retry(() => {
    const u = randInt(rng, 0, 2);
    const a = level === 1 ? 1 : pick(rng, [2, 3, 2]);
    const A = [0, 0, 0];
    A[u] = a;
    [0, 1, 2].filter((i) => i !== u).forEach((i) => { A[i] = nonzero(rng, -3, 3); });
    const c = randInt(rng, -4, 9);
    // Stufe 2: mindestens eine echte Bruchzahl in der Lösung
    const comp = A.filter((_, i) => i !== u).map((v) => -v / a).concat([c / a]);
    if (level === 2 && comp.every((v) => Number.isInteger(v))) return null;
    if (level === 1 && !comp.every((v) => Number.isInteger(v))) return null;
    return { u, row: { a: A, c } as Row };
  });
  const { u, row: R } = row;
  const { comps } = planeSol(R, u);
  const others = [0, 1, 2].filter((i) => i !== u);
  const set = `${XYZ[others[0]]} = s und ${XYZ[others[1]]} = t`;
  const cu = comps[u];
  const right = compStr2(cu);
  const uMist = dedupeTerms([{ term: polyStr(cu.c0, cu.k.map((v) => -v), ["s", "t"]), message: "Beim Umstellen wechselt das Vorzeichen der Glieder mit s und t." }, { term: polyStr(-cu.c0, cu.k, ["s", "t"]), message: "Beim Umstellen wechselt auch die Zahl ihr Vorzeichen." }, { term: polyStr(cu.c0, [cu.k[1], cu.k[0]], ["s", "t"]), message: `Prüfe, welcher Parameter zu welcher Variablen gehört: ${XYZ[others[0]]} = s und ${XYZ[others[1]]} = t.` }].filter((x) => x.term !== right));
  const aS = R.a[others[0]];
  const s1 = { ...step(`Setze ${XYZ[others[0]]} = s und ${XYZ[others[1]]} = t. Löse die Gleichung nach ${XYZ[u]} auf.`, [sysShow([R]), tx(`$${XYZ[u]} =$ `, tgv(compStr2(cu), ["s", "t"], uMist))],
    `In der Gleichung steht vor ${XYZ[u]} die ${fmt(R.a[u])}. Bringe die anderen Glieder nach rechts${level === 2 ? " und teile durch diesen Faktor" : ""}.`, X(`${XYZ[u]} = ${compTex2(cu)}`),
    [wl("Parameter einführen", `Zwei Variablen sind frei: ${set}.`, `${termTex(R.a.map((v, i) => (i === u ? v : 0)), XYZ)} ${others.map((i, k) => `${R.a[i] < 0 ? "-" : "+"} ${Math.abs(R.a[i]) === 1 ? "" : Math.abs(R.a[i]) + "\\cdot "}${k === 0 ? "s" : "t"}`).join(" ")} = ${nTex(R.c)}`), wl("Nach " + XYZ[u] + " auflösen", level === 2 ? "Umstellen und durch den Faktor vor der Variablen teilen." : "Umstellen: Die Glieder wechseln auf der anderen Seite das Vorzeichen.", `${XYZ[u]} = ${compTex2(cu)}`)]), hintRetry: `Vor ${XYZ[others[0]]} steht der Faktor ${pnum(aS)}; auf der rechten Seite wird daraus ${pnum(-aS)} · s. ${level === 2 ? `Teile danach alle Glieder durch ${pnum(R.a[u])}.` : `Gehe mit ${XYZ[others[1]]} genauso vor.`}` };
  const s2 = step("Gib die Lösungsmenge an (s, t ∈ ℝ).", [lForm2(comps, (i) => (i === u ? uMist : []))], "Das Tripel hat 3 Stellen. Welche Terme gehören hinein?", X(`L = {(${comps.map(compTex2).join(" | ")}) | s, t ∈ ℝ}`),
    [wl("Komponenten sammeln", "Jede Variable steht als Term in s und t.", comps.map((c, i) => `${XYZ[i]} = ${compTex2(c)}`).join(",\\;\\; ")), wl("Lösungsmenge", "Alle (s, t) ergeben Lösungen.", `L = \\{(${comps.map(compTex2).join(" \\mid ")}) \\mid s, t \\in \\mathbb{R}\\}`)]);
  return { steps: [s1, s2], context: `frei-${XYZ[others[0]]}${XYZ[others[1]]}` };
}

function zweiL3(rng: Rng) {
  const p2 = coin(rng);
  const out = retry(() => {
    const A: Row = { a: [1, nonzero(rng, -3, 3), nonzero(rng, -3, 3)], c: randInt(rng, -3, 7) };
    const k = pick(rng, [2, 3, -1, 2]), k2 = pick(rng, [-1, 2, -2, 3]);
    const Bm: Row = { a: A.a.map((v) => k * v), c: k * A.c };
    if (p2) { const C: Row = { a: A.a.map((v) => k2 * v), c: k2 * A.c }; return { rows: [A, Bm, C] as Sys, comps: null as null | { c0: number; k: number[] }[] }; }
    // genau ein Parameter: dritte Gleichung unabhängig, ganze Koeffizienten
    const e = [nonzero(rng, -3, 3), nonzero(rng, -3, 3), 0];
    const Ct: Row = { a: e, c: randInt(rng, -4, 7) };
    const rows: Sys = [A, Bm, Ct];
    try { const cs = paramComps([A, Ct], 2); if (cs.some((c) => !Number.isInteger(c[0]) || !Number.isInteger(c[1]))) return null; if (cs.some((c) => Math.abs(c[0]) > 15)) return null; return { rows, comps: cs.map((c) => ({ c0: c[0], k: [c[1]] })) }; } catch { return null; }
  });
  const { rows, comps } = out;
  const nPar = p2 ? 2 : 1;
  const shuffled = shuffle(rng, rows);
  const opts = ["0", "1", "2", "3"];
  const s1 = step("Wie viele Parameter braucht die Lösungsmenge?", [sysShow(shuffled), { t: "choice", options: opts, answer: [nPar], mistakes: [0, 1, 2, 3].filter((i) => i !== nPar).map((i) => ({ option: i, message: nPar === 2 ? (i === 3 ? "Die drei Gleichungen sind Vielfache derselben Gleichung: Es bleibt eine Gleichung mit drei Variablen." : i === 1 ? "Aus einer Gleichung mit drei Variablen kannst du nur eine Variable bestimmen: Zwei bleiben frei." : "Die Gleichungen legen keine Variable einzeln fest.") : (i === 2 ? "Zwei der Gleichungen sind Vielfache voneinander; die dritte ist unabhängig. Dann bleibt nur eine Variable frei." : i === 0 ? "Mit nur zwei unabhängigen Gleichungen bleibt eine Variable frei." : "Zwei Gleichungen gehören zusammen, es gibt zwei unabhängige Gleichungen."), why: "Wie viele Gleichungen wirklich unabhängig sind, bestimmt die Zahl der freien Variablen.", next: "Prüfe, welche Gleichungen Vielfache voneinander sind, und zähle die unabhängigen.", row: 0, short: "Zähle die unabhängigen Gleichungen." })) }],
    `Im System steht vor y die ${fmt(rows[0].a[1])} und vor z die ${fmt(rows[0].a[2])}. Ist eine Gleichung ein Vielfaches einer anderen?`, `${nPar} Parameter`,
    [wl("Unabhängige Gleichungen zählen", p2 ? "Alle drei Gleichungen sind Vielfache derselben Gleichung." : "Zwei Gleichungen sind Vielfache voneinander, die dritte ist unabhängig.", sysShow(shuffled).tex), wl("Freie Variablen", `3 Variablen − ${3 - nPar} unabhängige ${3 - nPar === 1 ? "Gleichung" : "Gleichungen"} = ${nPar}.`)]);
  const [A] = rows;
  if (p2) {
    const { comps: cc } = planeSol(A, 0);
    const mistakes = (i: number) => (i === 0 ? [{ term: polyStr(cc[0].c0, cc[0].k.map((v) => -v), ["s", "t"]), message: "Beim Umstellen wechselt das Vorzeichen." }] : []);
    const s2 = { ...step("Setze y = s und z = t. Gib die Lösungsmenge an (s, t ∈ ℝ).", [lForm2(cc, mistakes)], "Alle 3 Gleichungen sind dieselbe. Löse sie nach x auf: Was setzt du für y und z ein?", X(`L = {(${cc.map(compTex2).join(" | ")}) | s, t ∈ ℝ}`),
      [wl("Eine Gleichung", "Alle drei Gleichungen sind dieselbe Gleichung; es bleibt die erste.", sysShow([A]).tex), wl("Lösungsmenge", "x ergibt sich aus y = s und z = t.", `L = \\{(${cc.map(compTex2).join(" \\mid ")}) \\mid s, t \\in \\mathbb{R}\\}`)]), hintRetry: `Mit y = s wird das y-Glied zu ${pnum(A.a[1])} · s. Stelle danach nach x um.` };
    return { steps: [s1, s2], context: "zwei-param" };
  }
  const cs = comps!;
  const full = cs.map((c) => ({ c0: c.c0, k: c.k }));
  const g = full.map((c) => tgv(polyStr(c.c0, c.k, ["t"]), ["t"], [{ term: polyStr(c.c0, c.k.map((v) => -v), ["t"]), message: "Prüfe das Vorzeichen des t-Gliedes." }].filter((x) => x.term !== polyStr(c.c0, c.k, ["t"]))));
  const s2 = { ...step("Setze z = t. Gib die Lösungsmenge an (t ∈ ℝ).", [m`L = \{(${g[0]} \mid ${g[1]} \mid ${g[2]})\}`], "Setze z = t in I ein: Welcher Zusammenhang zwischen x und y entsteht?", X(`L = {(${full.map((c) => polyTex(c.c0, c.k, ["t"])).join(" | ")}) | t ∈ ℝ}`),
    [wl("Unabhängige Gleichungen", "Die doppelte Gleichung wird weggelassen.", sysShow([rows[0], rows[2]]).tex), wl("Lösungsmenge", "Mit z = t folgen x und y.", `L = \\{(${full.map((c) => polyTex(c.c0, c.k, ["t"])).join(" \\mid ")}) \\mid t \\in \\mathbb{R}\\}`)]), hintRetry: `In Zeile I wird das z-Glied mit z = t zu ${pnum(rows[0].a[2])} · t. Stelle danach die beiden Gleichungen nach x und y um.` };
  return { steps: [s1, s2], context: "ein-param" };
}
gaussB6.push(blk("loesbar-zwei-parameter", byLevel((_l, r) => zweiL12(r, 1), (_l, r) => zweiL12(r, 2), (_l, r) => zweiL3(r))));

// ===========================================================================
// 8. loesbar-parameter-faelle [eA]

function faelleSys(rng: Rng, delta: number) {
  return retry(() => {
    const b = nonzero(rng, -3, 3), c = nonzero(rng, -3, 3);
    const k = nonzero(rng, -3, 3), e = nonzero(rng, -3, 3), f = nonzero(rng, -3, 3);
    const al = pick(rng, [1, 1, -1, 2]), be = pick(rng, [1, 2, -1]);
    const r1 = randInt(rng, -3, 6), r2 = randInt(rng, -3, 6);
    const I: Row = { a: [1, b, c], c: r1 }, II: Row = { a: [k, e, f], c: r2 };
    const mm = al + be * k, nn2 = al * b + be * e;
    const r0 = al * c + be * f;
    const r3 = al * r1 + be * r2 + delta;
    const ep = e - k * b;
    if (ep === 0 || Math.abs(ep) !== 1 || [mm, nn2].some((v) => Math.abs(v) > 8) || mm === 0 || Math.abs(r3) > 25) return null;
    if (Math.abs(r0) > 6 || r0 === 0) return null;
    return { I, II, III: { a: [mm, nn2, r0], c: r3 } as Row, r0, al, be, k, b, c, e, f, r1, r2, r3, delta };
  });
}

const rPlus = (c: number) => (c === 0 ? "r" : c > 0 ? `r + ${c}` : `r - ${-c}`);
const rmTex = (r0: number) => rPlus(-r0);
/** linke Seite „0x + y + (r − 3)z“ bzw. mit Zahl vor x: zTex ist der z-Koeffizient (TeX) */
const lhsR = (a0: number, a1: number, zTex: string) => `${termTex([a0, a1, 0], XYZ, true).replace(/ \+ 0z$/, "")} + (${zTex})z`;
const lhsRaw = (a0: number, a1: number) => `${termTex([a0, a1, 0], XYZ)} + rz`;

function faelleStufe(rng: Rng, level: 1 | 2) {
  const g = faelleSys(rng, (level === 1 ? rng() < 0.7 : rng() < 0.25) ? 0 : pick(rng, [1, 2, -1, -2, 3]));
  const { I, II, III, r0, be, k, b, c, delta } = g;
  // Schritt 1: II′ = II − k·I
  const IIp: Row = comb(II, 1, I, -k);
  const eFake: Elim = { t: 1, p: 0, ft: 1, fq: Math.abs(k), op: k > 0 ? "−" : "+", before: II, pivotRow: I, after: IIp, col: 0 };
  const s1 = elimStep(eFake, [I, II, III], 1);
  // Schritt 2: III′ = III − m·I mit Term-Feld für den z-Koeffizienten
  const mm = III.a[0];
  const fq2 = Math.abs(mm);
  const op2 = mm > 0 ? "-" : "+";
  const IIIp = { y: III.a[1] - mm * b, z0: -mm * c, c: III.c - mm * I.c };
  const zAns = polyStr(IIIp.z0, [1], ["r"]);
  const zTerm = tgv(zAns, ["r"], dedupeTerms([
    { term: polyStr(-IIIp.z0, [1], ["r"]), message: "Das Vielfache des z-Koeffizienten von I wird mit dem Zeichen der Operation verrechnet." },
    { term: "r", message: "Vergiss den z-Koeffizienten von I nicht: Er wird mit dem Faktor multipliziert und verrechnet." },
  ].filter((x) => x.term !== zAns)));
  const s2Math = lgsShow([{ l: termTex(I.a, XYZ, true), r: nTex(I.c) }, { l: lhsRaw(mm, III.a[1]), r: nTex(III.c) }], ["I", "III"], {
    l: m`0x + ${nn(IIIp.y)}y + ${zTerm}z`, r: m`${nn(IIIp.c)}`, name: "III′",
  });
  const prodZ = fq2 * c, prodY = fq2 * b;
  const clash2 = (v: number) => v === IIIp.y || v === IIIp.c;
  const retry2 = !clash2(prodZ)
    ? `In Zeile I steht vor z die ${pnum(c)}; ${fq2 === 1 ? "der Faktor 1 lässt diesen Wert stehen" : `mit dem Faktor ${pnum(fq2)} wird daraus ${pnum(prodZ)}`}. Verrechne das danach mit dem r aus III.`
    : !clash2(prodY)
      ? `In Zeile I steht vor y die ${pnum(b)}; ${fq2 === 1 ? "der Faktor 1 lässt diesen Wert stehen" : `mit dem Faktor ${pnum(fq2)} wird daraus ${pnum(prodY)}`}. Verrechne das danach mit der Zahl vor y in III.`
      : undefined;
  const s2 = { ...step(`Eliminiere x in Zeile III: III′ = III ${op2 === "-" ? "−" : "+"} ${fq2 === 1 ? "" : fq2 + " · "}I. Der Parameter r bleibt stehen.`, [s2Math], `In Zeile III steht vor x die ${fmt(III.a[0])}. Rechne III ${op2 === "-" ? "−" : "+"} ${fq2} · I: Was wird aus dem z-Glied?`, X(`III′: ${lhsR(0, IIIp.y, rPlus(IIIp.z0))} = ${nTex(IIIp.c)}`),
    [wl("Vielfaches bilden", `${vielfach(fq2, "I", op2)}.`, `\\text{III}' = \\text{III} ${op2} ${fq2 === 1 ? "" : fq2 + "\\cdot "}\\text{I}`), wl("Zeile bilden", "x fällt weg; der z-Koeffizient enthält r.", `${lhsR(0, IIIp.y, rPlus(IIIp.z0))} = ${nTex(IIIp.c)}`)]), ...(retry2 ? { hintRetry: retry2 } : {}) };
  // Schritt 3: III″ = III′ − be·II′
  const sB = be > 0 ? "-" : "+";
  const zr = polyStr(-r0, [1], ["r"]);
  const s3Math = lgsShow([{ l: termTex(IIp.a, XYZ, true), r: nTex(IIp.c) }, { l: lhsR(0, IIIp.y, rPlus(IIIp.z0)), r: nTex(IIIp.c) }], ["II′", "III′"], {
    l: m`0x + 0y + (${tgv(zr, ["r"], dedupeTerms([{ term: polyStr(r0, [1], ["r"]), message: "Prüfe das Vorzeichen: Von r wird die Zahl abgezogen." }, { term: polyStr(-r0, [-1], ["r"]), message: "Das r behält sein Vorzeichen." }].filter((x) => x.term !== zr)))})z`, r: m`${nn(delta)}`, name: "III″",
  });
  const prodR = Math.abs(be) * IIp.c;
  const retry3 = prodR === delta ? undefined : Math.abs(be) === 1
    ? `In II′ steht rechts ${pnum(IIp.c)}; der Faktor 1 lässt diesen Wert stehen. Verrechne das danach mit der rechten Seite von III′.`
    : `In II′ steht rechts ${pnum(IIp.c)}; multipliziert mit ${pnum(Math.abs(be))} ergibt das ${pnum(prodR)}. Verrechne das danach mit der rechten Seite von III′ (dort steht ${pnum(IIIp.c)}).`;
  const s3 = { ...step(`Eliminiere y in Zeile III′: III″ = III′ ${sB === "-" ? "−" : "+"} ${Math.abs(be) === 1 ? "" : Math.abs(be) + " · "}II′.`, [s3Math], `In III′ steht vor y die ${fmt(IIIp.y)}. Bilde III′ ${sB === "-" ? "−" : "+"} ${Math.abs(be)} · II′: Was bleibt für z?`, X(`III″: (${rmTex(r0)})z = ${nTex(delta)}`),
    [wl("Vielfaches bilden", `${vielfach(Math.abs(be), "II′", sB)}.`, `\\text{III}'' = \\text{III}' ${sB} ${Math.abs(be) === 1 ? "" : Math.abs(be) + "\\cdot "}\\text{II}'`), wl("Ergebnis", "y fällt weg, es bleibt eine Gleichung für z.", `(${rmTex(r0)})\\,z = ${nTex(delta)}`)]), ...(retry3 ? { hintRetry: retry3 } : {}) };
  const s4 = step("Für welchen Wert von r steht vor z die Zahl 0?", [tx("$r =$ ", nn(r0, [mis(-r0, "Setze den Faktor vor z gleich 0 und löse nach r auf.", "Du hast das Vorzeichen beim Umstellen vertauscht.", "r − Zahl = 0: Welche Zahl muss r sein?", 0, "Aus r − a = 0 folgt r = a.")].filter((x) => x.value !== r0)))],
    `In der letzten Zeile steht der Faktor ${rmTex(r0)} vor z. Wann wird er 0?`, `r = ${fmt(r0)}`,
    [wl("Faktor gleich 0", `Der Faktor vor z ist ${X(rmTex(r0))}.`, `${rmTex(r0)} = 0`), wl("Lösen", "Nach r umstellen.", `r = ${nTex(r0)}`)]);
  const fallR0: Kind = delta === 0 ? "inf" : "none";
  const rT = nTex(r0);
  const wrongKinds = (["none", "one", "inf"] as Kind[]).filter((kd) => kd !== fallR0);
  const ansR0 = sel(ANZ, kIdx(fallR0), wrongKinds.map((kd) => ({ option: kIdx(kd), message: kd === "one" ? "Für diesen Wert von r verschwindet das z-Glied: z ist nicht festgelegt." : fallR0 === "inf" ? "Die Zeile lautet 0 = 0 – das ist wahr, kein Widerspruch." : `Die Zeile lautet 0 = ${fmt(delta)} – das ist nie wahr.` })) as never);
  const ansOther = sel(ANZ, 1, [{ option: 0, message: "Für r ≠ r₀ steht vor z ein Faktor ≠ 0: z ist festgelegt." }, { option: 2, message: "Für r ≠ r₀ lässt sich die Gleichung nach z auflösen: Es bleibt keine Variable frei." }] as never);
  const s5 = step("Wie viele Lösungen hat das System?", [tx(`Für $r = ${rT}$: `, ansR0, `  Für $r \\ne ${rT}$: `, ansOther)], `Für r = ${fmt(r0)} wird der Faktor vor z 0. Was folgt daraus, und was für r ≠ ${fmt(r0)}?`,
    `r = ${fmt(r0)}: ${ANZ[kIdx(fallR0)]}; r ≠ ${fmt(r0)}: genau eine Lösung`,
    [wl("Fall r = r₀", delta === 0 ? "Es entsteht 0 = 0: eine Variable bleibt frei." : `Es entsteht 0 = ${fmt(delta)}: ein Widerspruch.`, delta === 0 ? "0 = 0" : `0 = ${nTex(delta)}`), wl("Fall r ≠ r₀", "Der Faktor vor z ist ≠ 0: z ist eindeutig bestimmt, dann alle Variablen.", delta === 0 ? "z = 0" : `z = \\frac{${nTex(delta)}}{${rmTex(r0)}}`)]);
  return { intro: [sysShow([I, II, { l: lhsRaw(III.a[0], III.a[1]), r: nTex(III.c) }])], steps: [s1, s2, s3, s4, s5], context: delta === 0 ? "nullzeile" : "widerspruch" };
}

/** a + b/(r − r0) als Term („3-3/(r-2)“) */
function rationalStr(c0: number, c1: number, r0: number): string {
  const den = r0 >= 0 ? `(r-${r0})` : `(r+${-r0})`;
  const num = (v: number) => String(Math.abs(v));
  let out = "";
  if (c0 !== 0) out += (c0 < 0 ? "-" : "") + num(c0);
  if (c1 !== 0) out += `${c1 < 0 ? "-" : out ? "+" : ""}${Math.abs(c1) === 1 ? "1" : num(c1)}/${den}`;
  return out || "0";
}
function rationalTex(c0: number, c1: number, r0: number): string {
  const den = rmTex(r0);
  let out = c0 !== 0 ? nTex(c0) : "";
  if (c1 !== 0) out += `${c1 < 0 ? (out ? " - " : "-") : out ? " + " : ""}\\frac{${Math.abs(c1)}}{${den}}`;
  return out || "0";
}

function faelleAllgemein(rng: Rng) {
  const g = faelleSys(rng, pick(rng, [1, 2, -1, -2, 3]));
  const { I, II, III, r0, delta, k, b, c, e, f, r1, r2 } = g;
  // II′: ep·y + f′·z = r2′ mit ep = ±1
  const ep = e - k * b, fp = f - k * c, r2p = r2 - k * r1;
  // z = delta/(r − r0); y = (r2′ − f′ z)/ep; x = r1 − b y − c z
  const zc: [number, number] = [0, delta];
  const yc: [number, number] = [r2p / ep, -fp * delta / ep];
  const xc: [number, number] = [r1 - b * yc[0], -b * yc[1] - c * delta];
  const rAns = (cc: [number, number]) => rationalStr(cc[0], cc[1], r0);
  const mistZ = dedupeTerms([{ term: polyStr(-r0, [1], ["r"]) === "r" ? "r" : `${delta}*(r-${r0})`, message: `z steht hinter ${X(rmTex(r0))}: Teile die rechte Seite durch diesen Faktor.` }, { term: `${delta}/(r+${r0})`, message: `Prüfe das Vorzeichen im Nenner: Der Faktor vor z lautet ${X(rmTex(r0))}.` }].filter((x) => x.term !== rationalStr(0, delta, r0)));
  const s1 = step(`Löse die letzte Zeile für r ≠ ${fmt(r0)} nach z auf.`, [sysShow([I, II, { l: `${termTex([III.a[0], III.a[1], 0], XYZ)} + rz`, r: nTex(III.c) }]), tx(`$(${rmTex(r0)})z = ${nTex(delta)}$  ⇒  $z =$ `, tgv(rAns(zc), ["r"], mistZ))],
    `In der letzten Zeile steht der Faktor ${rmTex(r0)} vor z. Was ergibt sich beim Teilen für r ≠ ${fmt(r0)}?`, X(`z = ${rationalTex(zc[0], zc[1], r0)}`),
    [wl("Letzte Zeile", "Nach den beiden Eliminationen bleibt eine Gleichung für z.", `(${rmTex(r0)})\\,z = ${nTex(delta)}`), wl("Durch den Faktor teilen", "Das geht, weil der Faktor für r ≠ r₀ nicht 0 ist.", `z = ${rationalTex(zc[0], zc[1], r0)}`)]);
  const plain = (s: string) => s.replace(/\s+/g, "");
  const zStr = rationalStr(zc[0], zc[1], r0);
  const zProd = rationalStr(0, fp * delta, r0);
  const retryYText = `In II′ steht vor z der Faktor ${pnum(fp)}; mit z = ${zStr} wird daraus ${zProd}. Stelle danach nach y um.`;
  const retryY = plain(retryYText).includes(plain(rAns(yc))) ? undefined : retryYText;
  const s2 = { ...step("Berechne y aus der Zeile II′.", [tx(`Zeile II′: $${termTex([0, ep, fp], XYZ)} = ${nTex(r2p)}$`), tx(`Bekannt: $z = ${rationalTex(zc[0], zc[1], r0)}$`), tx("$y =$ ", tgv(rAns(yc), ["r"], [{ term: rationalStr(yc[0], -yc[1], r0), message: "Prüfe das Vorzeichen des Bruchterms: z wird mit seinem Vorzeichen eingesetzt." }].filter((x) => x.term !== rAns(yc))))],
    `In Zeile II′ steht rechts ${fmt(r2p)}. Setze dein z ein: Was ergibt sich für y?`, X(`y = ${rationalTex(yc[0], yc[1], r0)}`),
    [wl("Einsetzen", "z kommt in Zeile II′.", substSum(ep === 1 ? "y" : ep === -1 ? "-y" : `${nTex(ep)}y`, [[fp, rationalTex(zc[0], zc[1], r0)]], nTex(r2p))), wl("Nach y auflösen", "Umstellen und gegebenenfalls durch den Faktor vor y teilen.", `y = ${rationalTex(yc[0], yc[1], r0)}`)]), ...(retryY ? { hintRetry: retryY } : {}) };
  const zPart = rationalStr(0, c * delta, r0);
  const retryXText = `Das z-Glied ${pnum(c)} · z wird mit z = ${zStr} zu ${zPart}. Setze danach y genauso ein.`;
  const retryX = plain(retryXText).includes(plain(rAns(xc))) ? undefined : retryXText;
  const s3 = { ...step("Berechne x aus der Zeile I.", [tx(`Bekannt: $y = ${rationalTex(yc[0], yc[1], r0)}$, $z = ${rationalTex(zc[0], zc[1], r0)}$`), tx("$x =$ ", tgv(rAns(xc), ["r"], [{ term: rationalStr(xc[0], -xc[1], r0), message: "Prüfe die Vorzeichen beim Einsetzen von y und z in Zeile I." }].filter((x) => x.term !== rAns(xc))))],
    `In Zeile I steht rechts ${fmt(r1)}. Was setzt du für y und z ein?`, X(`x = ${rationalTex(xc[0], xc[1], r0)}`),
    [wl("Einsetzen", "y und z kommen in Zeile I.", substSum("x", [[b, rationalTex(yc[0], yc[1], r0)], [c, rationalTex(zc[0], zc[1], r0)]], nTex(r1))), wl("Nach x auflösen", "Zusammenfassen und umstellen.", `x = ${rationalTex(xc[0], xc[1], r0)}`)]), ...(retryX ? { hintRetry: retryX } : {}) };
  const rs = pick(rng, [r0 + 1, r0 + 2, r0 - 1, r0 - 2, r0 + 4, r0 - 4]);
  const vz = delta / (rs - r0), vy = yc[0] + yc[1] / (rs - r0), vx = xc[0] + xc[1] / (rs - r0);
  const ask = pick(rng, ["x", "y", "z"] as const);
  const askVal = ask === "x" ? vx : ask === "y" ? vy : vz;
  const wrongVal = (ask === "x" ? xc : ask === "y" ? yc : zc)[0] + (ask === "x" ? xc : ask === "y" ? yc : zc)[1] / (rs + r0);
  const s4 = step(`Probe für r = ${fmt(rs)}: Berechne ${ask} mit deinen Termen. Gib eine Dezimalzahl an.`, [tx(`$${ask} =$ `, nn(Math.round(askVal * 1e6) / 1e6, Number.isFinite(wrongVal) && Math.abs(wrongVal - askVal) > 1e-9 ? [mis(Math.round(wrongVal * 100) / 100, `Setze ${X(rmTex(r0))} im Nenner richtig ein.`, "Beim Nenner wurde das Vorzeichen von r₀ falsch gesetzt.", `Rechne ${X(rmTex(r0))} mit r = ${fmt(rs)} aus.`, 0, `Im Nenner steht ${X(rmTex(r0))}.`)] : [], { decimal: true }))],
    `Setze r = ${fmt(rs)} in ${rmTex(r0)} ein. Welchen Wert hat der Nenner?`, `${ask} = ${fmt(askVal)}`,
    [wl("r einsetzen", `${X(rmTex(r0))} = ${fmt(rs - r0)}.`, `${nTex(rs)} - ${r0 < 0 ? `(${nTex(r0)})` : nTex(r0)} = ${nTex(rs - r0)}`), wl("Ausrechnen", `${ask} = ${fmt(askVal)}.`, `${ask} = ${nTex(askVal)}`)]);
  void II; void III;
  return { intro: [sysShow([I, II, { l: `${termTex([III.a[0], III.a[1], 0], XYZ)} + rz`, r: nTex(III.c) }])], steps: [s1, s2, s3, s4], context: "allgemein" };
}
gaussB6.push(blk("loesbar-parameter-faelle", byLevel((_l, r) => faelleStufe(r, 1), (_l, r) => faelleStufe(r, 2), (_l, r) => faelleAllgemein(r))));
void coin; void shuffle; void ROWN; void retry;
