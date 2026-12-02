// Klasse 9 · Kapitel 3 Quadratische Funktionen, 3.1–3.5 und Streifzug Kurvenanpassung/Regression
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-9.md. Funktionsgleichungen als Formel (TeX), in Anweisungen
// und Texten als $…$; Graphen im Koordinatensystem (coord.graphs), Parabel ziehen (coord.draw), Grafik-Kärtchen,
// Termformen (vertex, linear-factors), Lösungsmengen-Feld, Regressionsergebnis mit Einfügen-Taste.

import { join, texNum, type TexArg } from "@schule/luecken/src/content/math";
import { evalStepFull } from "./util-evalsteps";
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Pt, Rng, SelectGap, Step, TermGap, WorkedLine } from "../types";
import {
  coin, type CoordC, drawPar, nzInt, genText, genTex, gcd, factAnswer, factRhsTex, factRhsText, fmt, fmtP, genAnswer, genRhsTex, genRhsText, type Gen, genFn, LETTERS, mk,
  NAMES, nf, num, par, type Par, parCard, pFn, pick, ptT, pVal, quadFit, r6, randInt, retry, sample, sel, shuffle, sse, termGap, text, toGen,
  type Draft, vertexAnswer, vertexRhsTex, vertexRhsText, vertexTex, vertexText, wl, zerosOf,
} from "./util-k9-k3";

/** Term im Klartext (a(x − 2)², 0,5x(x + 3)) als TeX für Lösungstexte */
const texOf = (s: string) => "$" + s.replace(/²/g, "^2").replace(/³/g, "^3").replace(/−/g, "-").replace(/x₁/g, "x_1").replace(/x₂/g, "x_2").replace(/(\d),(\d)/g, "$1{,}$2") + "$";
const fml = (s: string) => "$" + s + "$";

const ALL: Level[] = [1, 2, 3];
const FN = ["f", "g", "h", "p", "q"];
/** Formel aus Stücken (Text-TeX, Zahl → deutsch, Lücke → \slot) */
const mj = (...xs: TexArg[]) => join(xs, "");
/** Punkt mit Lücken bzw. Zahlen: S(☐ | ☐) */
const ptM = (name: string, x: TexArg, y: TexArg) => mj(`${name}\\left(`, x, " \\mid ", y, "\\right)");
const tbl = (head: Inline[][] | null, rows: Inline[][][], rowHeads = true): Content =>
  (head ? { t: "table", head, rows, rowHeads } : { t: "table", rows, rowHeads });
const cell = (v: number | string): Inline[] => [typeof v === "number" ? fmt(v) : v];
const RF = ["richtig", "falsch"];
/** je zwei richtige und zwei falsche Aussagen, gemischt */
const twoAndTwo = <T extends { ok: boolean }>(rng: Rng, pool: T[]): T[] => shuffle(rng, [...sample(rng, pool.filter((c) => c.ok), 2), ...sample(rng, pool.filter((c) => !c.ok), 2)]);
const OPEN = ["nach oben geöffnet", "nach unten geöffnet"];
function st(instruction: string, content: Content[], hint: string, explanation: string, worked: WorkedLine[], hintShow?: Content[]): Step {
  const s: Step = { instruction, content, hint, explanation, worked };
  if (hintShow?.length) s.hintShow = hintShow;
  return s;
}
/** Zweiter Tipp nach dem ersten Fehler: ergänzt nur das Feld hintRetry am Step. */
const wr = (step: Step, hintRetry: string): Step => (hintRetry ? { ...step, hintRetry } : step);
const selM = (options: string[], answer: number, ms: { option: number; message: string; why?: string; code?: string }[] = []): SelectGap =>
  sel(options, answer, ms.filter((m) => m.option !== answer));
const distinctPick = <T,>(rng: Rng, items: readonly T[], n: number, key: (t: T) => string = String): T[] =>
  retry(() => { const s = sample(rng, items, n); return new Set(s.map(key)).size === n ? s : null; });
/** „x − 4“, „x + 4“ bzw. „x“ */
const aTx = (a: number) => (a === 1 ? "" : a === -1 ? "-" : texNum(a));
const aTp = (a: number) => (a === 1 ? "" : a === -1 ? "−" : fmt(a));
const xm = (z: number) => (z === 0 ? "x" : `x ${z > 0 ? "−" : "+"} ${fmt(Math.abs(z))}`);
/** „{+|−} ☐“: Vorzeichen als Auswahl, Zahl ohne Vorzeichen (v ≠ 0); Fehlerwerte werden auf ihren Betrag abgebildet */
function sgnParts(v: number, signMsg: string, ms: Mistake[] = [], signWhy?: string): TexArg[] {
  const pm = ["+", "−"];
  return [" ", sel(pm, v > 0 ? 0 : 1, [{ option: v > 0 ? 1 : 0, message: signMsg, ...(signWhy ? { why: signWhy } : {}) }]), " ", nf(Math.abs(v), ms.map((m) => ({ ...m, value: Math.abs(m.value) })), { signed: false })];
}
/** Betragsfeld ohne Minus-Taste (hinter einer Vorzeichen-Auswahl) */
const nfU = (v: number, ms: Mistake[] = []) => nf(v, ms, { signed: false });
const E_SIGN = "Prüfe das Vorzeichen: Bei + e liegt der Scheitel oberhalb, bei − e unterhalb der x-Achse.";
/** gleiche y-Rastung für alle Kurven einer Aufgabe (verrät nicht, welches a gebrochen ist) */
const commonSnap = (ps: Par[]) => (ps.every((p) => Number.isInteger(p.a) && Number.isInteger(p.e)) ? {} : { snapY: ps.some((p) => !Number.isInteger(p.a * 2) || !Number.isInteger(p.e * 2)) ? 0.25 : 0.5 });
const shuffleInPlace = <T,>(rng: Rng, arr: T[]) => { const out = shuffle(rng, arr); arr.splice(0, arr.length, ...out); };
const einh = (n: number) => `${fmt(n)} ${n === 1 ? "Einheit" : "Einheiten"}`;
const parSketch = (graphs: { p: Par; label?: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }[], win: { xMin: number; xMax: number; yMin: number; yMax: number }, points: { at: Pt; label: string }[] = []): Content =>
  ({ t: "coord", ...win, graphs: graphs.map((g) => ({ fn: pFn(g.p), ...(g.label ? { label: g.label } : {}), ...(g.color ? { color: g.color } : {}), ...(g.dashed ? { dashed: true } : {}) })), ...(points.length ? { points } : {}) });
const parWin = (p: Par) => { const vs = [0, p.e, r6(p.e + p.a), r6(p.e + 4 * p.a)]; return { xMin: -7, xMax: 7, yMin: r6(Math.min(...vs) - 2), yMax: r6(Math.max(...vs) + 2) }; };

// ===========================================================================
// 3.1 Normalparabel – Strecken/Stauchen

// parabel-quadratisch-erkennen ---------------------------------------------------

type SKind = "prop" | "lin" | "quad" | "none";
interface Series { xs: number[]; ys: number[]; kind: SKind }
const diffs = (ys: number[]) => ys.slice(1).map((y, i) => r6(y - ys[i]));

function series(rng: Rng, kind: SKind, start: number): Series {
  const xs = [0, 1, 2, 3, 4].map((i) => start + i);
  if (kind === "prop") { const m = pick(rng, [2, 3, 4, -2, -3, 0.5, 1.5, 5]); return { xs, ys: xs.map((x) => r6(m * x)), kind }; }
  if (kind === "lin") { const m = pick(rng, [2, 3, -2, 4, -1, 0.5, 1.5]); const b = pick(rng, [-3, -2, -1, 1, 2, 3, 5]); return { xs, ys: xs.map((x) => r6(m * x + b)), kind }; }
  if (kind === "quad") {
    const a = pick(rng, [1, 2, -1, 0.5, 3, -2]); const b = randInt(rng, -2, 2); const c = randInt(rng, -3, 5);
    return { xs, ys: xs.map((x) => r6(a * x * x + b * x + c)), kind };
  }
  const t = randInt(rng, 0, 2);
  if (t === 0) { const s = [0, 1, 2, 3, 4]; const f = pick(rng, [1, 2, 3]); return { xs: s, ys: s.map((x) => f * 2 ** x), kind }; }
  if (t === 1) { const s = [-2, -1, 0, 1, 2]; const c = randInt(rng, -2, 2); return { xs: s, ys: s.map((x) => x ** 3 + c), kind }; }
  const s = [0, 1, 2, 3, 4]; return { xs: s, ys: s.map((x) => 3 ** x), kind };
}

const KIND3 = ["linear", "quadratisch", "weder linear noch quadratisch"];
const kind3 = (k: SKind) => (k === "quad" ? 1 : k === "none" ? 2 : 0);
function kindChoice(k: SKind): Content {
  const ans = kind3(k);
  const msgs: Record<number, string> = {
    0: "Linear heißt: Die ersten Differenzen sind alle gleich. Sind sie das hier?",
    1: k === "none" ? "Quadratisch heißt: Die zweiten Differenzen sind alle gleich. Prüfe sie noch einmal." : "Bei quadratischen Zusammenhängen ändern sich die ersten Differenzen – hier sind sie gleich.",
    2: "Prüfe die Differenzen: Sind die ersten oder die zweiten Differenzen alle gleich?",
  };
  return { t: "choice", options: KIND3, answer: [ans], mistakes: [0, 1, 2].filter((o) => o !== ans).map((o) => ({ option: o, message: msgs[o], why: "Linear: erste Differenzen konstant. Quadratisch: erste Differenzen ändern sich, die zweiten Differenzen sind konstant (und nicht 0).", code: "diff.art" })) };
}
const diffMistakes = (d: number): Mistake[] => (d !== 0 ? [mk(-d, "Rechne immer „rechter Wert minus linker Wert“.", "Die Differenz ist neuer Wert minus alter Wert – umgekehrt ändert sich das Vorzeichen.", "diff.vorzeichen")] : []);

function quadErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctxs = [
      { id: "quadrat-flaeche", intro: "Für Quadrate mit der Seitenlänge s wird der Flächeninhalt A berechnet.", xl: "s in cm", yl: "A in cm²", f: (s: number) => s * s, k: "quad" as SKind },
      { id: "quadrat-umfang", intro: "Für Quadrate mit der Seitenlänge s wird der Umfang u berechnet.", xl: "s in cm", yl: "u in cm", f: (s: number) => 4 * s, k: "prop" as SKind },
      { id: "wuerfel", intro: "Für Würfel mit der Kantenlänge k wird der Oberflächeninhalt O berechnet.", xl: "k in cm", yl: "O in cm²", f: (s: number) => 6 * s * s, k: "quad" as SKind },
      { id: "rechteck-s-s2", intro: "Ein Rechteck ist 2 cm länger als breit. Zur Breite b wird der Flächeninhalt A berechnet.", xl: "b in cm", yl: "A in cm²", f: (s: number) => s * (s + 2), k: "quad" as SKind },
      { id: "rechteck-3", intro: "Ein Rechteck ist 3 cm breit. Zur Länge l wird der Flächeninhalt A berechnet.", xl: "l in cm", yl: "A in cm²", f: (s: number) => 3 * s, k: "prop" as SKind },
      { id: "beet", intro: "Ein quadratisches Beet mit der Seitenlänge s m bekommt eine Kompostecke von 1 m² dazu.", xl: "s in m", yl: "Fläche in m²", f: (s: number) => s * s + 1, k: "quad" as SKind },
      { id: "geschenkband", intro: "Um ein quadratisches Geschenk mit der Seitenlänge s cm wird ein Band gelegt; für die Schleife kommen 20 cm dazu.", xl: "s in cm", yl: "Band in cm", f: (s: number) => 4 * s + 20, k: "lin" as SKind },
    ];
    const c = pick(rng, ctxs);
    const start = randInt(rng, 1, 5);
    const step = c.id === "wuerfel" ? 1 : pick(rng, [1, 1, 2]);
    const xs = [0, 1, 2, 3, 4].map((i) => start + i * step);
    const ys = xs.map(c.f);
    const d1 = diffs(ys), d2 = diffs(d1);
    const table = tbl([[c.xl], ...xs.map((x) => cell(x))], [
      [[c.yl], ...ys.map((y) => cell(y))],
      [["1. Differenz"], [""], ...d1.map((d) => [nf(d, diffMistakes(d))] as Inline[])],
      [["2. Differenz"], [""], [""], ...d2.map((d) => [nf(d, diffMistakes(d))] as Inline[])],
    ]);
    const plain = tbl([[c.xl], ...xs.map((x) => cell(x))], [
      [[c.yl], ...ys.map((y) => cell(y))],
      [["1. Differenz"], [""], ...d1.map((d) => cell(d))],
      [["2. Differenz"], [""], [""], ...d2.map((d) => cell(d))],
    ]);
    const verdict = c.k === "quad" ? `Die ersten Differenzen ${d1.map(fmt).join(", ")} ändern sich, die zweiten sind alle ${fmt(d2[0])}: quadratisch.` : `Die ersten Differenzen sind alle ${fmt(d1[0])}: linear.`;
    return {
      context: "geometrie: " + c.id,
      intro: [text(c.intro)],
      steps: [
        st("Berechne die Differenzen aufeinanderfolgender Werte.", [table], `Von ${fmt(ys[0])} zu ${fmt(ys[1])}: Wie viel kommt dazu?`,
          `1. Differenzen: ${d1.map(fmt).join("; ")}; 2. Differenzen: ${d2.map(fmt).join("; ")}`,
          [wl("Erste Differenzen", `Ich rechne jeweils rechter minus linker Wert: ${ys.slice(1).map((y, i) => `${fmt(y)} − ${fmtP(ys[i])} = ${fmt(d1[i])}`).join("; ")}.`),
            wl("Zweite Differenzen", `Dasselbe mit den ersten Differenzen: ${d1.slice(1).map((d, i) => `${fmt(d)} − ${fmtP(d1[i])} = ${fmt(d2[i])}`).join("; ")}.`)]),
        wr(st("Welcher Zusammenhang liegt vor?", [plain, kindChoice(c.k)], `Bleiben die Sprünge zwischen ${d1.map(fmt).join(", ")} gleich groß oder ändern sie sich?`, verdict,
          [wl("Differenzen ansehen", c.k === "quad" ? "Die ersten Differenzen sind verschieden, die zweiten Differenzen sind alle gleich." : "Schon die ersten Differenzen sind alle gleich (die zweiten sind 0)."), wl("Entscheiden", verdict)]),
        `Die ersten Differenzen ${d1.map(fmt).join(", ")} sind nicht alle gleich. Prüfe jetzt die Zeile der zweiten Differenzen.`),
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["quad", "quad", "lin"] as SKind[]);
    const s = series(rng, kind, randInt(rng, -3, 1));
    const d1 = diffs(s.ys), d2 = diffs(d1);
    const table = tbl([["x"], ...s.xs.map((x) => cell(x))], [
      [["y"], ...s.ys.map((y) => cell(y))],
      [["1. Differenz"], [""], ...d1.map((d) => [nf(d, diffMistakes(d))] as Inline[])],
    ]);
    const verdict = kind === "quad" ? `Die ersten Differenzen ändern sich gleichmäßig um ${fmt(d2[0])} (zweite Differenzen gleich): quadratisch.`
      : kind === "lin" ? `Die ersten Differenzen sind alle ${fmt(d1[0])}: linear.` : `Die ersten Differenzen ${d1.map(fmt).join(", ")} wachsen nicht gleichmäßig (zweite Differenzen ${d2.map(fmt).join(", ")}): weder linear noch quadratisch.`;
    return {
      steps: [st("Berechne die ersten Differenzen und entscheide, welcher Zusammenhang vorliegt.", [table, kindChoice(kind)],
        `Von ${fmt(s.ys[0])} zu ${fmt(s.ys[1])} und weiter: Werden die Sprünge größer, kleiner oder gleich groß?`, verdict,
        [wl("Erste Differenzen", `${s.ys.slice(1).map((y, i) => `${fmt(y)} − ${fmtP(s.ys[i])} = ${fmt(d1[i])}`).join("; ")}`),
          wl("Treppenmuster prüfen", `Die ersten Differenzen ändern sich um ${d2.map(fmt).join(", ")}.`), wl("Entscheiden", verdict)])],
    };
  }
  // Stufe 3: drei Tabellen einordnen, dann Graph zur quadratischen Tabelle
  const others = sample(rng, ["prop", "lin", "none"] as SKind[], 2);
  const kinds = shuffle(rng, ["quad", ...others] as SKind[]);
  const a = pick(rng, [1, -1, 0.5, -0.5]); const c0 = randInt(rng, -2, 2);
  const quad: Series = { xs: [-2, -1, 0, 1, 2], ys: [-2, -1, 0, 1, 2].map((x) => r6(a * x * x + c0)), kind: "quad" };
  const list = kinds.map((k) => (k === "quad" ? quad : series(rng, k, pick(rng, [0, 1, -2]))));
  const OPTS = ["proportional", "linear, aber nicht proportional", "quadratisch", "weder noch"];
  const idx = (k: SKind) => ({ prop: 0, lin: 1, quad: 2, none: 3 }[k]);
  const tables: Content[] = list.flatMap((s, i) => [text({ bold: `Tabelle ${LETTERS[i]}` }), tbl([["x"], ...s.xs.map((x) => cell(x))], [[["y"], ...s.ys.map((y) => cell(y))]])]);
  const selects: Content[] = list.map((s, i) => text(`Tabelle ${LETTERS[i]}: `, selM(OPTS, idx(s.kind), [
    { option: 0, message: "Proportional heißt: y ist immer dasselbe Vielfache von x (bei x = 0 ist y = 0)." },
    { option: 1, message: "Linear heißt: Die ersten Differenzen sind gleich. Ist das hier so?" },
    { option: 2, message: "Quadratisch heißt: erst die zweiten Differenzen sind gleich." },
    { option: 3, message: "Prüfe die ersten und zweiten Differenzen – eine der beiden Zeilen ist konstant." },
  ])));
  const qi = kinds.indexOf("quad");
  const shifted = c0 >= 0 ? c0 - 3 : c0 + 3;
  const cands: { p: Par; ok: boolean }[] = shuffle(rng, [
    { p: par(a, 0, c0), ok: true }, { p: par(-a, 0, c0), ok: false }, { p: par(a, 0, shifted), ok: false }, { p: par(a, 1, c0), ok: false },
  ]);
  const W = { xMin: -3, xMax: 3, yMin: -5, yMax: 5 };
  const expl = list.map((s, i) => `${LETTERS[i]}: ${OPTS[idx(s.kind)]}`).join(" · ");
  return {
    steps: [
      wr(st("Ordne jede Tabelle ein.", [...tables, ...selects], `Bei Tabelle A gehen die y-Werte ${list[0].ys.map(fmt).join(", ")}. Bleiben die Sprünge gleich oder ändern sie sich?`, expl,
        list.map((s, i) => wl(`Tabelle ${LETTERS[i]}`, `Erste Differenzen: ${diffs(s.ys).map(fmt).join("; ")}; zweite Differenzen: ${diffs(diffs(s.ys)).map(fmt).join("; ")} → ${OPTS[idx(s.kind)]}.`))),
      `In Tabelle A sind die ersten Differenzen ${diffs(list[0].ys).map(fmt).join(", ")}. Prüfe, ob die zweiten Differenzen alle gleich sind.`),
      wr(st(`Welcher Graph passt zu Tabelle ${LETTERS[qi]}?`, [tables[2 * qi], tables[2 * qi + 1], { t: "choice", options: LETTERS.slice(0, 4), answer: [cands.findIndex((x) => x.ok)], cards: cands.map((x) => parCard([x.p], W)) }],
        `In Tabelle ${LETTERS[qi]} gehört zu x = 0 der y-Wert ${fmt(c0)}. Welcher Graph enthält den Punkt (0 | ${fmt(c0)})?`, `Der Graph geht durch (0 | ${fmt(c0)}) und (1 | ${fmt(r6(a + c0))}) und ist ${a > 0 ? "nach oben" : "nach unten"} geöffnet.`,
        [wl("Punkte ablesen", `Aus der Tabelle: (0 | ${fmt(c0)}), (1 | ${fmt(r6(a + c0))}), (2 | ${fmt(r6(4 * a + c0))}).`), wl("Graph prüfen", `Nur Graph ${LETTERS[cands.findIndex((x) => x.ok)]} geht durch diese Punkte.`)]),
      `Lies in Tabelle ${LETTERS[qi]} zwei Punkte ab, zum Beispiel (0 | ${fmt(c0)}) und (1 | ${fmt(r6(a + c0))}). Prüfe, welcher Graph beide enthält.`),
    ],
  };
}

// parabel-punkt-pruefen -----------------------------------------------------------

function punktPruefen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const xs = retry(() => { const s = sample(rng, [-9, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12], 3); return s.some((x) => x < 0) && s.some((x) => x > 0) ? s : null; });
    const names = ["A", "B", "C"];
    const rows = xs.map((x, i) => ptM(names[i], x, nf(x * x, [
      mk(2 * x, `x² heißt x · x, nicht 2 · x.`, "Beim Quadrieren wird die Zahl mit sich selbst multipliziert – nicht verdoppelt.", "quadrat.verdoppelt"),
      ...(x < 0 ? [mk(-x * x, "Minus mal Minus ergibt Plus – das Quadrat ist nie negativ.", `(${fmt(x)})² = (${fmt(x)}) · (${fmt(x)}) – zwei negative Faktoren ergeben ein positives Produkt.`, "quadrat.vorzeichen")] : []),
    ])));
    return {
      steps: [st("Die Punkte liegen auf der Normalparabel $y = x^2$. Ergänze die fehlenden y-Koordinaten.", [mj("y = x^2"), ...rows],
        `Für A: Was ergibt ${fmtP(xs[0])} · ${fmtP(xs[0])}? ${xs[0] < 0 ? "Setz die negative Zahl dabei in Klammern." : "Rechne die Zahl mit sich selbst."}`, xs.map((x, i) => `${names[i]}: ${fmtP(x)}² = ${fmt(x * x)}`).join("; "),
        [wl("Einsetzen", "Für jeden Punkt quadriere ich die x-Koordinate: y = x · x."), wl("Ausrechnen", xs.map((x) => `${fmtP(x)}² = ${fmt(x * x)}`).join("; "))])],
    };
  }
  if (level === 2) {
    const k = randInt(rng, 2, 13);
    const y = k * k;
    const r = randInt(rng, 2, 9);
    const probe = coin(rng) ? pick(rng, [{ at: [r, r * r] as Pt, on: true }, { at: [-r, r * r] as Pt, on: true }])
      : pick(rng, [{ at: [r, -r * r] as Pt, on: false }, { at: [-r, -r * r] as Pt, on: false }, { at: [r, 2 * r] as Pt, on: false }, { at: [r, r * r + 1] as Pt, on: false }]);
    const ms = [mk(y / 2, "Gesucht ist die Zahl, die mit sich selbst multipliziert das Ergebnis gibt – nicht die Hälfte.", "x · x = y bedeutet nicht 2 · x = y.", "wurzel.halbiert"), mk(y, "Das ist die y-Koordinate. Gesucht ist x mit x² = y.", undefined, "punkt.y-statt-x")];
    const why = probe.on ? `${fmtP(probe.at[0])}² = ${fmt(probe.at[1])} – der Punkt liegt auf der Parabel.` : `${fmtP(probe.at[0])}² = ${fmt(probe.at[0] ** 2)} ≠ ${fmt(probe.at[1])} – der Punkt liegt nicht auf der Parabel.`;
    return {
      steps: [st("Die Punkte liegen auf der Normalparabel $y = x^2$. Ergänze die fehlenden x-Koordinaten und prüfe den Punkt R.", [
        mj("y = x^2"),
        text("P liegt links der y-Achse, Q rechts davon."),
        ptM("P", nf(-k, [...ms.map((m) => ({ ...m, value: -m.value })), mk(k, "P liegt links der y-Achse – die x-Koordinate ist negativ.", "Links der y-Achse sind die x-Werte negativ.", "punkt.seite")]), y),
        ptM("Q", nf(k, [...ms, mk(-k, "Q liegt rechts der y-Achse – die x-Koordinate ist positiv.", "Rechts der y-Achse sind die x-Werte positiv.", "punkt.seite")]), y),
        text(`R(${fmt(probe.at[0])} | ${fmt(probe.at[1])}) `, selM(["liegt auf der Parabel", "liegt nicht auf der Parabel"], probe.on ? 0 : 1, [{ option: 0, message: probe.at[1] < 0 ? "Ein Quadrat ist nie negativ." : "Rechne x² nach und vergleiche mit der y-Koordinate." }, { option: 1, message: "Rechne x² nach – passt es zur y-Koordinate?" }])),
      ], `Gesucht sind zwei Zahlen mit x · x = ${y}. Welche passen zu P links und Q rechts?`, `x² = ${y} → x = ${fmt(-k)} oder x = ${k}; ${why}`,
        [wl("Umkehren", `Gesucht sind die Zahlen mit x² = ${y}: ${k} · ${k} = ${y} und (${fmt(-k)}) · (${fmt(-k)}) = ${y}.`), wl("Zuordnen", `P liegt links: x = ${fmt(-k)}; Q liegt rechts: x = ${k}.`), wl("Punktprobe R", why)])],
    };
  }
  // Stufe 3: y = a·x² mit Dezimalzahlen
  const a = pick(rng, [0.5, 2, -0.5, 1.5, -2, 0.25, 3, -1.5]);
  const f = pick(rng, FN.slice(0, 3));
  const dec2 = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
  const x0 = retry(() => { const v = pick(rng, [1.5, -1.5, 2.5, -2.5, 0.5, 1.2, -0.4, 3.5, 0.3, -0.6]); return dec2(a * v * v) ? v : null; });
  const y0 = r6(a * x0 * x0);
  const onCount = randInt(rng, 1, 2);
  const pts = distinctPick(rng, [0.5, 1.5, 2, -2, 3, -3, 1.2, -0.8, 2.4, 4].filter((x) => dec2(a * x * x) && dec2((a * x) ** 2)), 3).map((x, i) => {
    const good = r6(a * x * x);
    const kind = i < onCount ? 0 : randInt(rng, 1, 3);
    const y = kind === 0 ? good : kind === 1 ? r6((a * x) ** 2) : kind === 2 ? r6(-good) : r6(2 * a * x);
    return { x, y: y === good && kind !== 0 ? r6(good + 1) : y, on: kind === 0 || false };
  }).map((p) => ({ ...p, on: Math.abs(p.y - r6(a * p.x * p.x)) < 1e-9 }));
  shuffleInPlace(rng, pts);
  const names = ["A", "B", "C"];
  return {
    steps: [wr(st(`Berechne den Funktionswert und prüfe, welche Punkte auf dem Graphen von ${f} liegen.`, [
      mj(`${f}(x) = ${vertexRhsTex(par(a))}`),
      mj(`${f}(${texNum(x0)}) = `, nf(y0, [mk(r6((a * x0) ** 2), `Erst quadrieren, dann mit ${fmt(a)} multiplizieren.`, "Potenz vor Punkt: Nur x wird quadriert, der Faktor a nicht.", "potenz.vor-punkt"), mk(r6(2 * a * x0), "x² heißt x · x, nicht 2 · x.", undefined, "quadrat.verdoppelt"), mk(r6(-y0), "Achte auf das Vorzeichen: Das Quadrat ist positiv, das Vorzeichen kommt nur von a.", undefined, "vorzeichen")])),
      ...pts.map((p, i) => text(`${names[i]}(${fmt(p.x)} | ${fmt(p.y)}) `, selM(["liegt auf dem Graphen", "liegt nicht auf dem Graphen"], p.on ? 0 : 1, [
        { option: 0, message: Math.abs(p.y - r6((a * p.x) ** 2)) < 1e-9 ? "Hier wurde (a · x)² gerechnet – richtig ist a · x²." : "Setze die x-Koordinate ein und vergleiche." },
        { option: 1, message: "Rechne a · x² genau nach." },
      ]))),
    ], `In ${fml(`${f}(x) = ${vertexRhsTex(par(a))}`)} setzt du x = ${fmt(x0)} ein. Was ergibt ${fmtP(x0)}², und was kommt mit dem Faktor ${fmt(a)} danach?`, `${f}(${fmt(x0)}) = ${fmt(a)} · ${fmtP(x0)}² = ${fmt(y0)}; ` + pts.map((p, i) => `${names[i]}: ${fmt(a)} · ${fmtP(p.x)}² = ${fmt(r6(a * p.x * p.x))}${p.on ? " (passt)" : ` ≠ ${fmt(p.y)}`}`).join("; "),
      [wl("Funktionswert", `${fmt(a)} · ${fmtP(x0)}² = ${fmt(a)} · ${fmt(r6(x0 * x0))} = ${fmt(y0)}.`), wl("Punktprobe", pts.map((p, i) => `${names[i]}: ${fmt(a)} · ${fmtP(p.x)}² = ${fmt(r6(a * p.x * p.x))}`).join("; "))]),
      `Zuerst quadrierst du ${fmtP(x0)}: ${fmtP(x0)}² = ${fmt(r6(x0 * x0))}. Multipliziere das jetzt mit ${fmt(a)}.`)],
  };
}

// parabel-wertetabelle ------------------------------------------------------------

function yWindow(ys: number[], step: number) {
  const lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
  return { yMin: r6(Math.floor(lo / step) * step - step), yMax: r6(Math.ceil(hi / step) * step + step), yStep: step };
}
function wertetabelle(level: Level, rng: Rng): Draft {
  const a = level === 1 ? 1 : level === 2 ? pick(rng, [2, -1, 0.5, -2, -0.5]) : pick(rng, [2, -2, -1, 3, -3]);
  const f = pick(rng, FN);
  const xs = level === 3
    ? (() => { const s0 = pick(rng, [-2.5, -2, -1.5, -1]); return [0, 1, 2, 3, 4].map((i) => s0 + i * 0.5); })()
    : retry(() => {
      const s = [0, ...sample(rng, level === 1 ? [-4, -3, -2, -1, 1, 2, 3, 4] : [-3, -2, -1, 1, 2, 3], level === 1 ? pick(rng, [4, 5]) : 4)].sort((p, q) => p - q);
      return s.filter((x) => x < 0).length >= 2 && s.filter((x) => x > 0).length >= 2 && s.every((x, i) => i === 0 || x - s[i - 1] <= 2) ? s : null;
    });
  const ys = xs.map((x) => r6(a * x * x));
  const row = xs.map((x, i) => [nf(ys[i], [
    ...(x < 0 ? [mk(-ys[i], "Eine negative Zahl zum Quadrat ist positiv.", "(−x)² = x² – das Vorzeichen von y kommt nur von a.", "quadrat.vorzeichen")] : []),
    mk(r6(2 * a * x), "x² heißt x · x, nicht 2 · x.", undefined, "quadrat.verdoppelt"),
    ...(a !== 1 && a !== -1 ? [mk(r6((a * x) ** 2), "Nur x wird quadriert, nicht a · x.", "Potenz vor Punkt: a · x² = a · (x · x).", "potenz.vor-punkt")] : []),
  ])] as Inline[]);
  const table = tbl([["x"], ...xs.map((x) => cell(x))], [[[`${f}(x)`], ...row]]);
  const plain = tbl([["x"], ...xs.map((x) => cell(x))], [[[`${f}(x)`], ...ys.map((y) => cell(y))]]);
  const px = level === 3 ? [-2, -1, 0, 1, 2] : xs;
  const py = px.map((x) => r6(a * x * x));
  const ystep = [1, 2, 0.5].find((s) => py.every((y) => Math.abs(y / s - Math.round(y / s)) < 1e-9) && (Math.max(0, ...py) - Math.min(0, ...py)) / s <= 30) ?? 1;
  const win = { xMin: -5, xMax: 5, ...yWindow(py, ystep), ...(ystep !== 1 ? { yLabelEvery: ystep * 2 } : {}) };
  const labels = ["A", "B", "C", "D", "E", "F", "G"];
  const place = px.map((x, i) => ({ gap: "gridpoint" as const, label: labels[i], answer: [x, py[i]] as Pt, ...(py[i] !== 0 && py[i] >= win.yMin && py[i] <= win.yMax && -py[i] >= win.yMin && -py[i] <= win.yMax ? { mistakes: [{ at: [x, -py[i]] as Pt, message: "Prüfe das Vorzeichen der y-Koordinate.", why: "Das Vorzeichen von y hängt nur von a ab, nicht vom Vorzeichen von x.", code: "punkt.vorzeichen" }] } : {}) }));
  const eq = mj(`${f}(x) = ${vertexRhsTex(par(a))}`);
  const show = a === 1 ? "x²" : a === -1 ? "−x²" : `${fmt(a)}x²`;
  return {
    steps: [
      // Stufe 1 (nur x², ganze Zahlen): die Tabelle; Stufe 2 und 3: Wert für Wert mit Termwert-Kette, die Tabelle wächst mit
      ...(level === 1 ? [st("Fülle die Wertetabelle aus.", [eq, table], `Für die Spalte mit x = ${fmt(xs[4])}: Was ergibt ${fmtP(xs[4])} · ${fmtP(xs[4])}?`,
        xs.map((x, i) => `${fmtP(x)}² = ${fmt(ys[i])}`).join("; "),
        [wl("Einsetzen", "Ich setze jeden x-Wert ein; negative Zahlen in Klammern."), wl("Quadrieren", xs.map((x) => `${fmtP(x)}² = ${fmt(r6(x * x))}`).join("; "))])]
        : xs.map((x, i) => {
          const cells = xs.map((_, j) => [j < i ? fmt(ys[j]) : j === i ? "?" : "…"] as Inline[]);
          const tableNode = { ...tbl(null, [[["x"], ...xs.map((v) => cell(v))], [[`${f}(x)`], ...cells]]), mark: [[0, i + 1], [1, i + 1]] } as Content;
          const step = evalStepFull(show, { x: fmt(x) }, {
            index: i,
            lead: i === 0 ? "Vervollständige die Wertetabelle Wert für Wert. " : "Weiter in der Wertetabelle. ",
            before: [eq, tableNode],
            hint: `Was ergibt ${fmtP(x)}², und was kommt danach mit dem Faktor ${fmt(a)}?`,
            explanation: `${a === 1 ? "" : fmt(a) + " · "}${fmtP(x)}² = ${fmt(ys[i])}`,
          });
          return a !== 1 && x !== 0
            ? { ...step, hintRetry: `Zuerst ${fmtP(x)}² = ${fmt(r6(x * x))}. Multipliziere das jetzt mit ${fmt(a)}.` }
            : step;
        })),
      st(level === 3 ? `Setze die Punkte des Graphen von ${f} bei x = −2, −1, 0, 1 und 2.` : "Setze die Punkte aus der Tabelle in das Koordinatensystem.", [eq, ...(level === 3 ? [] : [plain]), { t: "coord", ...win, place, connect: "open" }],
        level === 3 ? `Für x = ${fmt(px[0])} in ${f}(x) = ${show}: Was ergibt ${fmtP(px[0])}², und was kommt mit dem Faktor ${fmt(a)} danach?` : `Zur Spalte x = ${fmt(px[4])} gehört ein y-Wert aus der Tabelle. Welcher Punkt ist das?`,
        px.map((x, i) => ptT(labels[i], x, py[i])).join(", "),
        [wl("Punkte", px.map((x, i) => ptT(labels[i], x, py[i])).join(", ")), wl("Verbinden", `Die Punkte liegen auf einer ${a > 0 ? "nach oben" : "nach unten"} geöffneten Parabel, symmetrisch zur y-Achse.`)]),
    ],
  };
}

// parabel-streckfaktor-ablesen ----------------------------------------------------

function streckfaktor(level: Level, rng: Rng): Draft {
  const names = distinctPick(rng, FN, 2);
  const W = { xMin: -4, xMax: 4 };
  const aMs = (a: number, at: number): Mistake[] => [
    mk(r6(-a), "Ist die Parabel nach oben oder nach unten geöffnet?", "a > 0: nach oben geöffnet; a < 0: nach unten geöffnet.", "a.vorzeichen"),
    ...(at !== 1 ? [mk(r6(a * at * at), `Das ist der y-Wert bei x = ${at}. Teile noch durch x² = ${at * at}.`, "Bei y = a · x² gilt a = y : x².", "a.nicht-geteilt"), mk(r6(a * at), `Du hast nur durch ${at} geteilt – teile durch x² = ${at * at}.`, "a = y : x², nicht y : x.", "a.durch-x")] : []),
    ...(a !== 0 && Math.abs(1 / a) < 20 && Number.isInteger(r6(1 / a) * 100) ? [mk(r6(1 / a), "Das ist der Kehrwert von a. a ist der y-Wert bei x = 1, nicht der x-Wert.", undefined, "a.kehrwert")] : []),
  ];
  if (level <= 2) {
    const pool = level === 1 ? [2, 3, -2, -3, -1, 4] : [0.5, -0.5, -1, -2, 1.5, -1.5, 2.5, 0.25];
    const as = distinctPick(rng, pool, 2).sort((p, q) => p - q);
    const at = level === 1 ? 1 : pick(rng, [1, 2]);
    const ys = as.map((a) => r6(a * at * at));
    const ystep = ys.every((y) => Number.isInteger(y)) ? 1 : ys.every((y) => Number.isInteger(y * 2)) ? 0.5 : 0.25;
    const lim = Math.max(3, Math.ceil(Math.max(...ys.map(Math.abs)) + 1));
    const win = { ...W, yMin: -lim, yMax: lim, yStep: ystep, ...(ystep !== 1 ? { yLabelEvery: 1 } : {}) };
    if ((win.yMax - win.yMin) / ystep > 40) { win.yStep = 0.5; }
    const c: CoordC = { t: "coord", ...win, graphs: as.map((a, i) => ({ fn: pFn(par(a)), label: names[i] })), points: as.map((_, i) => ({ at: [at, ys[i]] as Pt, label: `P${i + 1}` })) };
    return {
      steps: [wr(st(`Die Graphen gehören zu Funktionen der Form $y = a \\cdot x^2$. Lies den Faktor a für ${names[0]} und ${names[1]} ab.`, [c,
        mj(`${names[0]}(x) = `, nf(as[0], aMs(as[0], at)), " \\cdot x^2"), mj(`${names[1]}(x) = `, nf(as[1], aMs(as[1], at)), " \\cdot x^2")],
        at === 1 ? `Bei x = 1 liest du für P1 den y-Wert von ${names[0]} ab. Welcher Wert von a steht dann vor x²?` : `Bei x = ${at} liegt P1. Teile seinen y-Wert durch ${at * at}: Was ergibt sich für a?`,
        as.map((a, i) => `${names[i]}: P${i + 1}(${at} | ${fmt(ys[i])}) → a = ${at !== 1 ? `${fmt(ys[i])} : ${at * at} = ` : ""}${fmt(a)}`).join("; "),
        [wl("Ablesen", as.map((_, i) => ptT(`P${i + 1}`, at, ys[i])).join(", ")), wl("a bestimmen", (at === 1 ? "Bei x = 1 ist y = a · 1² = a: " : `y = a · ${at}² = a · ${at * at}, also a = y : ${at * at}: `) + as.map((a, i) => `${names[i]}: a = ${fmt(a)}`).join("; "))]),
      at === 1 ? "" : `P1 liegt bei (${fmt(at)} | ${fmt(ys[0])}). Rechne zuerst ${fmt(at)}² = ${fmt(at * at)} und teile dann ${fmt(ys[0])} durch ${fmt(at * at)}.`)],
    };
  }
  // Stufe 3: nur ein Punkt bei x = 2 oder x = 3 ablesbar
  const opt = pick(rng, [...[0.25, -0.25, 0.75, -0.75, 1.25, -1.25].map((a) => ({ a, at: 2 })), ...[1.5, -1.5].map((a) => ({ a, at: 2 })), ...[0.5, -0.5].map((a) => ({ a, at: pick(rng, [2, 3]) }))]);
  const { a, at } = opt;
  const y = r6(a * at * at);
  const ystep = Number.isInteger(y) ? 1 : 0.5;
  const lim = Math.max(4, Math.ceil(Math.abs(y)) + 1);
  const side = coin(rng) ? 1 : -1;
  const c: CoordC = { t: "coord", xMin: -4, xMax: 4, yMin: -lim, yMax: lim, yStep: ystep, ...(ystep !== 1 ? { yLabelEvery: 1 } : {}), graphs: [{ fn: pFn(par(a)), label: names[0] }], points: [{ at: [side * at, y], label: "P" }] };
  return {
    steps: [wr(st(`Der Graph gehört zu einer Funktion der Form $y = a \\cdot x^2$. Bestimme a mithilfe des Punktes P.`, [c, mj(`${names[0]}(x) = `, nf(a, aMs(a, at)), " \\cdot x^2")],
      `P liegt bei (${fmt(side * at)} | ${fmt(y)}). Setz die Koordinaten in y = a · x² ein: Welche Zahl steht dann für x²?`, `P(${fmt(side * at)} | ${fmt(y)}): ${fmt(y)} = a · ${at * at} → a = ${fmt(y)} : ${at * at} = ${fmt(a)}`,
      [wl("Ablesen", ptT("P", side * at, y)), wl("Einsetzen", `${fmt(y)} = a · ${fmtP(side * at)}² = a · ${at * at}`), wl("Auflösen", `a = ${fmt(y)} : ${at * at} = ${fmt(a)}`)]),
      `P liegt bei (${fmt(side * at)} | ${fmt(y)}). Setz ein: ${fmt(y)} = a · ${fmt(at)}², also ${fmt(y)} = a · ${fmt(at * at)}.`)],
  };
}

// parabel-a-wirkung ------------------------------------------------------------------

const eqA = (a: number, f = "y") => fml(`${f} = ${vertexRhsTex(par(a))}`);
function aWirkung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const as = distinctPick(rng, [2, -2, 0.5, -0.5, 3, -3, 0.25, -0.25, 1.5, -1.5, -1, 0.8, -0.8, 5, -5], 4);
    if (as.every((a) => a > 0) || as.every((a) => a < 0)) as[0] = -as[0];
    return {
      steps: [wr(st("Ist die Parabel nach oben oder nach unten geöffnet?", as.map((a) => text(`${eqA(a)}: `, selM(OPEN, a > 0 ? 0 : 1, [
        { option: 0, message: "Achte auf das Vorzeichen von a.", why: "Ist a negativ, sind alle Funktionswerte ≤ 0 – die Parabel ist nach unten geöffnet." },
        { option: 1, message: "Ist a positiv, sind alle Funktionswerte ≥ 0.", why: "Positives a mal Quadrat (≥ 0) ergibt nie etwas Negatives." },
      ]))), `In ${eqA(as[0])}: Steht vor x² ein Plus oder ein Minus?`, as.map((a) => `${eqA(a)}: ${a > 0 ? "a > 0, nach oben" : "a < 0, nach unten"}`).join("; "),
        [wl("Vorzeichen von a", "Ist a > 0, sind alle y-Werte ≥ 0: nach oben geöffnet. Ist a < 0: nach unten geöffnet."), wl("Entscheiden", as.map((a) => `${fmt(a)}: ${a > 0 ? "oben" : "unten"}`).join("; "))]),
        `In ${eqA(as[0])} steht ${as[0] > 0 ? "die positive Zahl" : "die negative Zahl"} ${fmt(as[0])} vor x². Prüfe mit diesem Blick auch die anderen Gleichungen.`)],
    };
  }
  if (level === 2) {
    const as = distinctPick(rng, [2, -2, 0.5, -0.5, 3, -3, 0.25, -0.25, 1.5, -1.5, -1, 0.8, -0.4, 1.2, -2.5, 0.1], 4);
    if (!as.some((a) => Math.abs(a) < 1)) as[0] = pick(rng, [0.5, -0.25, 0.8]);
    const OPTS = ["gestreckt", "gestaucht", "weder gestreckt noch gestaucht"];
    const ans = (a: number) => (Math.abs(a) > 1 ? 0 : Math.abs(a) < 1 ? 1 : 2);
    const m0 = Math.abs(as[0]);
    return {
      steps: [wr(st("Ist die Parabel im Vergleich zur Normalparabel gestreckt oder gestaucht?", as.map((a) => text(`${eqA(a)}: `, selM(OPTS, ans(a), [
        { option: 0, message: a < 0 && Math.abs(a) < 1 ? "Das Minus spiegelt nur – für die Streckung zählt die Zahl ohne Vorzeichen." : "Gestreckt heißt: a > 1 oder a < −1. Ist das hier so?", why: "a > 1 oder a < −1: gestreckt (schmaler); a zwischen −1 und 1: gestaucht (breiter); a = 1 oder a = −1: Form der Normalparabel." },
        { option: 1, message: a < 0 && Math.abs(a) > 1 ? "Das Minus spiegelt nur – für die Streckung zählt die Zahl ohne Vorzeichen." : "Gestaucht heißt: a liegt zwischen −1 und 1. Ist das hier so?", why: "a > 1 oder a < −1: gestreckt (schmaler); a zwischen −1 und 1: gestaucht (breiter); a = 1 oder a = −1: Form der Normalparabel." },
        { option: 2, message: "Nur bei a = 1 oder a = −1 hat die Parabel die Form der Normalparabel." },
      ]))), `Nimm in ${eqA(as[0])} das Vorzeichen weg. Liegt die Zahl ohne Vorzeichen über oder unter 1?`, as.map((a) => `a = ${fmt(a)} → ${OPTS[ans(a)]}`).join("; "),
        [wl("Ohne Vorzeichen", as.map((a) => `${fmt(a)} → ${fmt(Math.abs(a))}`).join("; ")), wl("Mit 1 vergleichen", "a > 1 oder a < −1: gestreckt (schmaler); a zwischen −1 und 1: gestaucht (breiter); a = 1 oder a = −1: Form der Normalparabel.")]),
        m0 === 1 ? "" : `Ohne Vorzeichen ist ${fmt(m0)} ${m0 > 1 ? "größer" : "kleiner"} als 1. Vergleiche mit der 1 der Normalparabel: Wird der Graph dann schmaler oder breiter?`)],
    };
  }
  // Stufe 3: vier Graphen zu vier Gleichungen
  const as = retry(() => { const s = distinctPick(rng, [2, -2, 0.5, -0.5, 1, -1, 3, -3, 0.25, -0.25], 4); return s.some((a) => a > -1 && a < 0) && s.some((a) => a > 0) ? s : null; });
  const order = shuffle(rng, [0, 1, 2, 3]);
  const W = { xMin: -3, xMax: 3, yMin: -4, yMax: 4 };
  const right = LETTERS.slice(0, 4);
  const mistakes = as.flatMap((a, i) => as.map((b, j) => ({ i, j, a, b })).filter(({ i: ii, j }) => ii !== j && as[j] === -a).map(({ i: ii, j }) => ({ left: ii, right: order.indexOf(j), message: "Die Form passt – aber ist die Parabel nach oben oder unten geöffnet?" })));
  const negCount = as.filter((a) => a < 0).length;
  return {
    steps: [wr(st("Ordne jeder Gleichung ihren Graphen zu.", [{ t: "match", left: as.map((a) => eqA(a)), right, answer: as.map((_, i) => order.indexOf(i)), rightCards: order.map((i) => parCard([par(as[i])], W)), ...(mistakes.length ? { mistakes } : {}) }],
      `In ${eqA(as[0])}: Öffnet sie nach oben oder unten, und ist sie schmaler oder breiter als die Normalparabel?`, as.map((a, i) => `${eqA(a)} → ${right[order.indexOf(i)]}`).join("; "),
      [wl("Öffnung", "a > 0: nach oben, a < 0: nach unten."), wl("Streckung", "Bei x = 1 hat der Graph den Wert a – je weiter a von 0 entfernt ist, desto schmaler.")]),
      `${negCount} von 4 Gleichungen ${negCount === 1 ? "hat" : "haben"} ein Minus vor x². Sortiere die Graphen zuerst nach oben und unten.`)],
  };
}

// parabel-ziehen-a ---------------------------------------------------------------

function ziehenA(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const as = distinctPick(rng, level === 1 ? [2, -1, 1, -2, 3, -3, 4, -4] : [0.5, -2, -0.5, 1.5, -1.5, 2.5, -2.5], 2).sort((p, q) => p - q);
    const snapY = as.every(Number.isInteger) ? undefined : 0.5;
    const names = pick(rng, [["f", "g"], ["g", "h"], ["p", "q"], ["f", "h"]]);
    const eqs = as.map((a, i) => fml(`${names[i]}(x) = ${vertexRhsTex(par(a))}`));
    return {
      steps: [st(`Zeichne die Parabeln ${eqs.join(" und ")}.`, [{ t: "coord", xMin: -4, xMax: 4, yMin: -6, yMax: 6, draw: as.map((a, i) => drawPar(par(a), names[i], snapY ? { snapY } : {})) }],
        `In ${eqs[0]} steht der Scheitel im Ursprung. Wo liegt der Graph bei x = 1, über oder unter der x-Achse?`, as.map((a, i) => `${names[i]}: S(0 | 0), P(1 | ${fmt(a)})`).join("; "),
        [wl("Scheitel", "Bei y = a · x² liegt der Scheitel im Ursprung (0 | 0)."), wl("Formpunkt", as.map((a, i) => `${names[i]}: bei x = 1 ist y = ${fmt(a)}${Math.abs(a) < 1 ? ` (oder bei x = 2: y = ${fmt(4 * a)})` : ""}`).join("; "))])],
    };
  }
  const { a, x0 } = pick(rng, [...[-1.5, 1.5, -2, 2, -0.5, 0.5, 3, -3].map((v) => ({ a: v, x0: pick(rng, [2, -2]) })), ...[0.5, -0.5, -1, 1].map((v) => ({ a: v, x0: pick(rng, [3, -3]) })), ...[2.5, -2.5].map((v) => ({ a: v, x0: pick(rng, [2, -2]) }))]);
  const y0 = r6(a * x0 * x0);
  const lim = Math.max(5, Math.ceil(Math.abs(y0)) + 1);
  const f = pick(rng, FN.slice(0, 3));
  return {
    steps: [wr(st(`Die Parabel $${f}(x) = a \\cdot x^2$ geht durch den Punkt P(${fmt(x0)} | ${fmt(y0)}). Bestimme a und zeichne die Parabel.`, [
      mj("a = ", nf(a, [mk(y0, `Teile y noch durch x² = ${x0 * x0}.`, "Aus y = a · x² folgt a = y : x².", "a.nicht-geteilt"), mk(r6(y0 / x0), `Teile durch x² = ${x0 * x0}, nicht durch x.`, undefined, "a.durch-x"), mk(r6(-a), "Prüfe das Vorzeichen.", undefined, "a.vorzeichen")])),
      { t: "coord", xMin: -4, xMax: 4, yMin: -lim, yMax: lim, draw: [drawPar(par(a), f)] }],
      `P liegt bei (${fmt(x0)} | ${fmt(y0)}). Setz die Koordinaten in y = a · x² ein: Welche Zahl steht dann für x²?`,
      `${fmt(y0)} = a · ${x0 * x0} → a = ${fmt(a)}; Scheitel (0 | 0), Punkt (1 | ${fmt(a)})`,
      [wl("Einsetzen", `${fmt(y0)} = a · ${fmtP(x0)}² = a · ${x0 * x0}`), wl("Auflösen", `a = ${fmt(y0)} : ${x0 * x0} = ${fmt(a)}`), wl("Zeichnen", `Scheitel S(0 | 0), dann z. B. (1 | ${fmt(a)}) oder direkt P(${fmt(x0)} | ${fmt(y0)}).`)]),
      `P liegt bei (${fmt(x0)} | ${fmt(y0)}). Setz ein: ${fmt(y0)} = a · ${fmtP(x0)}² = a · ${x0 * x0}, teile dann durch ${x0 * x0}.`)],
  };
}

// parabel-eigenschaften ----------------------------------------------------------

interface Claim { text: string; ok: boolean; why: string }
function eigenschaften(level: Level, rng: Rng): Draft {
  let claims: Claim[] = [];
  let head: Content[] = [];
  let extra: Step[] = [];
  let probe = 2;
  if (level === 1) {
    const k = randInt(rng, 2, 9);
    probe = 2 + (k % 4);
    const pool: Claim[] = [
      { text: "Der Scheitel liegt im Ursprung.", ok: true, why: "0² = 0, alle anderen Werte sind größer." },
      { text: "Die Parabel ist symmetrisch zur y-Achse.", ok: true, why: "(−x)² = x²." },
      { text: "Die Parabel ist symmetrisch zur x-Achse.", ok: false, why: "Unterhalb der x-Achse liegt kein Punkt der Parabel." },
      { text: "Alle Funktionswerte sind größer oder gleich 0.", ok: true, why: "Ein Quadrat ist nie negativ." },
      { text: "Für ¤x < 0¤ fällt der Graph (von links nach rechts gelesen).", ok: true, why: "Links vom Scheitel werden die Werte zum Scheitel hin kleiner." },
      { text: "Für ¤x > 0¤ fällt der Graph (von links nach rechts gelesen).", ok: false, why: "Rechts vom Scheitel steigen die Werte." },
      { text: `Der Punkt (${fmt(-k)} | ${k * k}) liegt auf der Parabel.`, ok: true, why: `(${fmt(-k)})² = ${k * k}.` },
      { text: `Der Punkt (${fmt(-k)} | ${fmt(-k * k)}) liegt auf der Parabel.`, ok: false, why: `(${fmt(-k)})² = ${k * k}, nicht ${fmt(-k * k)}.` },
      { text: "Der kleinste Funktionswert ist 1.", ok: false, why: "Bei x = 0 ist der Wert 0." },
      { text: "Die Parabel hat einen höchsten Punkt.", ok: false, why: "Die Werte werden nach außen beliebig groß." },
      { text: `Zum ¤y¤-Wert ${k * k} gehören genau zwei x-Werte.`, ok: true, why: `x = ${k} und x = ${fmt(-k)}.` },
      { text: `Zum ¤y¤-Wert ${fmt(-k)} gehört ein ¤x¤-Wert.`, ok: false, why: "Negative y-Werte kommen nicht vor." },
    ];
    claims = twoAndTwo(rng, pool);
    head = [mj("f(x) = x^2"), { t: "coord", xMin: -4, xMax: 4, yMin: -2, yMax: 10, graphs: [{ fn: "x^2", label: "f" }] }];
  } else if (level === 2) {
    const a = pick(rng, [-1, -2, -0.5, -3, -0.25, -1.5]);
    const k = randInt(rng, 1, 3);
    probe = 2 + (k % 4);
    const pool: Claim[] = [
      { text: "Die Parabel ist nach unten geöffnet.", ok: true, why: "a ist negativ." },
      { text: "Der Scheitel ist der höchste Punkt.", ok: true, why: "Alle anderen Werte sind negativ." },
      { text: "Alle Funktionswerte sind kleiner oder gleich 0.", ok: true, why: "a < 0 mal Quadrat ≥ 0 ergibt ≤ 0." },
      { text: "Alle Funktionswerte sind negativ.", ok: false, why: "Bei x = 0 ist der Wert 0 – nicht negativ." },
      { text: "Für ¤x > 0¤ steigt der Graph (von links nach rechts gelesen).", ok: false, why: "Rechts vom Scheitel fällt der Graph." },
      { text: "Für ¤x < 0¤ steigt der Graph (von links nach rechts gelesen).", ok: true, why: "Links vom Scheitel steigen die Werte zum Scheitel hin." },
      { text: "Die Parabel ist gestreckt.", ok: Math.abs(a) > 1, why: `a = ${fmt(a)} ${Math.abs(a) > 1 ? "ist kleiner als −1: gestreckt" : a === -1 ? "hat die Form der Normalparabel" : "liegt zwischen −1 und 0: gestaucht"}.` },
      { text: "Die Parabel ist gestaucht.", ok: Math.abs(a) < 1, why: `a = ${fmt(a)} ${Math.abs(a) > 1 ? "ist kleiner als −1: gestreckt" : a === -1 ? "hat die Form der Normalparabel" : "liegt zwischen −1 und 0: gestaucht"}.` },
      { text: `Der Punkt (${fmt(k)} | ${fmt(r6(a * k * k))}) liegt auf der Parabel.`, ok: true, why: `${fmt(a)} · ${k}² = ${fmt(r6(a * k * k))}.` },
      { text: `Der Punkt (${fmt(-k)} | ${fmt(r6(-a * k * k))}) liegt auf der Parabel.`, ok: false, why: `${fmt(a)} · (${fmt(-k)})² = ${fmt(r6(a * k * k))}.` },
      { text: "Die Parabel ist symmetrisch zur y-Achse.", ok: true, why: "a · (−x)² = a · x²." },
    ];
    claims = twoAndTwo(rng, pool);
    head = [mj(`f(x) = ${vertexRhsTex(par(a))}`)];
  } else {
    const p = pick(rng, [[2, 1], [2, 3], [4, 4], [1, 5], [3, 2], [2, -2], [4, -2]]);
    probe = p[0];
    type W = { t: string; m: string };
    const pool: (Claim & { counter?: { right: string; wrong: W[] } })[] = [
      { text: "Für jedes $a \\neq 0$ liegt der Scheitel von $y = a \\cdot x^2$ im Ursprung.", ok: true, why: "Bei x = 0 ist y = 0, und 0 ist der kleinste bzw. größte Wert." },
      { text: "Jede Parabel $y = a \\cdot x^2$ ist symmetrisch zur y-Achse.", ok: true, why: "a · (−x)² = a · x²." },
      { text: `Es gibt ein $a$, sodass $y = a \\cdot x^2$ durch (${p[0]} | ${fmt(p[1])}) geht.`, ok: true, why: `a = ${fmt(p[1])} : ${p[0] * p[0]}.` },
      { text: "Es gibt ein $a$, sodass $y = a \\cdot x^2$ durch (0 | 3) geht.", ok: false, why: "Bei x = 0 ist y immer 0.", counter: { right: "Für jedes ¤a¤ ist ¤a \\cdot 0^2 = 0¤, also nie 3.", wrong: [
        { t: "Für ¤a = 3¤ geht die Parabel durch den Punkt (1 | 3).", m: "Das stimmt, sagt aber nichts über den Punkt (0 | 3)." },
        { t: "Für ¤a = 0{,}5¤ ist ¤0{,}5 \\cdot 3^2 = 4{,}5¤.", m: "Richtig gerechnet – aber das betrifft x = 3, nicht x = 0." }] } },
      { text: "Für $a < 0$ sind alle Funktionswerte von $y = a \\cdot x^2$ negativ.", ok: false, why: "Bei x = 0 ist y = 0.", counter: { right: "¤a = -1¤, ¤x = 0¤: ¤y = 0¤ ist nicht negativ.", wrong: [
        { t: "¤a = -1¤, ¤x = 2¤: ¤y = -4¤ ist negativ.", m: "Dieses Beispiel passt zur Aussage – es widerlegt sie nicht." },
        { t: "¤a = 1¤, ¤x = 2¤: ¤y = 4¤ ist positiv.", m: "Hier ist a = 1 – die Voraussetzung a < 0 ist gar nicht erfüllt." }] } },
      { text: "Ist ¤a > 1¤ oder ¤a < -1¤, so ist die Parabel schmaler als die Normalparabel.", ok: true, why: "Die Werte sind dann (ohne Vorzeichen) mehr als x² – die Parabel steigt bzw. fällt schneller." },
      { text: "Für jedes ¤a > 0¤ gilt: Je größer ¤x¤, desto größer ¤y¤.", ok: false, why: "Für x < 0 werden die Werte kleiner, wenn x wächst.", counter: { right: "¤a = 1¤: ¤x = -3¤ ergibt 9, das größere ¤x = -1¤ nur 1.", wrong: [
        { t: "¤a = 1¤: ¤x = 1¤ ergibt 1, das größere ¤x = 3¤ ergibt 9.", m: "Dieses Beispiel passt zur Aussage – es widerlegt sie nicht." },
        { t: "¤a = -1¤: ¤x = 1¤ ergibt ¤-1¤, das größere ¤x = 3¤ ergibt ¤-9¤.", m: "Hier ist a = −1 – die Voraussetzung a > 0 ist gar nicht erfüllt." }] } },
      { text: "Wird ¤a¤ verdoppelt, verdoppeln sich alle Funktionswerte.", ok: true, why: "2a · x² = 2 · (a · x²)." },
      { text: "Wird bei $y = a \\cdot x^2$ der x-Wert verdoppelt, verdoppelt sich der Funktionswert.", ok: false, why: "a · (2x)² = 4 · a · x² – er vervierfacht sich.", counter: { right: "¤y = x^2¤: ¤x = 1¤ ergibt 1, ¤x = 2¤ ergibt 4 – das Vierfache.", wrong: [
        { t: "¤y = 2x^2¤: Für ¤x = 1¤ ist ¤y = 2¤, also das Doppelte von ¤x¤.", m: "Richtig gerechnet – aber hier wird x gar nicht verdoppelt." },
        { t: "¤y = x^2¤: Für ¤x = 0¤ und für das Doppelte ¤2 \\cdot 0 = 0¤ ist ¤y¤ beide Male 0.", m: "Bei x = 0 ändert das Verdoppeln nichts – das widerlegt die Aussage nicht." }] } },
      { text: "Es gibt ein $a$, sodass $y = a \\cdot x^2$ durch (1 | 2) und durch (2 | 4) geht.", ok: false, why: "Aus (1 | 2) folgt a = 2, dann wäre der Wert bei 2 aber 8.", counter: { right: "Aus (1 | 2) folgt ¤a = 2¤; dann ist ¤2 \\cdot 2^2 = 8¤, nicht 4.", wrong: [
        { t: "Durch (1 | 2) geht die Parabel mit ¤a = 2¤, denn ¤2 \\cdot 1^2 = 2¤.", m: "Richtig – aber geht diese Parabel auch durch (2 | 4)? Das fehlt noch." },
        { t: "Durch (2 | 4) geht die Parabel mit ¤a = 1¤, denn ¤1 \\cdot 2^2 = 4¤.", m: "Richtig – aber geht diese Parabel auch durch (1 | 2)? Das fehlt noch." }] } },
    ];
    const falses = pool.filter((c) => c.counter);
    const f0 = pick(rng, falses);
    const t1 = pick(rng, pool.filter((c) => c.ok));
    const rest = [t1, pick(rng, pool.filter((c) => c !== f0 && c !== t1))];
    claims = shuffle(rng, [f0, ...rest]);
    head = [text(`Alle Aussagen handeln von Funktionen $y = a \\cdot x^2$ mit $a \\neq 0$.`)];
    const c = f0.counter!;
    const opts = shuffle(rng, [c.right, ...c.wrong.map((w) => w.t)]);
    extra = [st(`Die Aussage „${f0.text}“ ist falsch. Welche Begründung zeigt das?`, [{ t: "choice", options: opts, answer: [opts.indexOf(c.right)], mistakes: c.wrong.map((w) => ({ option: opts.indexOf(w.t), message: w.m })) }],
      `Jede der 3 Begründungen nennt ein Beispiel. Prüfe, ob es die Voraussetzung der Aussage erfüllt.`, c.right,
      [wl("Begründung", "Gesucht ist ein Fall bzw. eine Rechnung, die zeigt, dass die Behauptung nicht stimmen kann."), wl("Ergebnis", c.right)])];
  }
  return {
    steps: [st("Entscheide für jede Aussage: richtig oder falsch?", [...head, ...claims.map((c) => text(`${c.text} `, selM(RF, c.ok ? 0 : 1, [{ option: c.ok ? 1 : 0, message: c.ok ? "Prüfe die Aussage noch einmal an einem Beispiel." : "Suche ein Gegenbeispiel." }])))],
      level === 3 ? `Nimm für a eine Beispielzahl wie ${probe}. Welche der Aussagen hält sie stand?` : `Setz für x eine Beispielzahl wie ${probe} ein. Welche y-Werte ergeben sich?`,
      claims.map((c) => `${c.ok ? "richtig" : "falsch"}: ${c.why}`).join(" "),
      claims.map((c, i) => wl(`Aussage ${i + 1}`, `${c.ok ? "Richtig" : "Falsch"} – ${c.why}`))), ...extra],
  };
}

// ===========================================================================
// 3.2 Verschieben der Normalparabel in y-Richtung

const NZ6 = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const eMs = (e: number): Mistake[] => (e !== 0 ? [mk(-e, "Prüfe das Vorzeichen: Bei + e liegt der Scheitel oberhalb, bei − e unterhalb der x-Achse.", "Der Scheitel von y = a · x² + e ist S(0 | e) – mit genau dem Vorzeichen, das vor e steht.", "scheitel.vorzeichen-e")] : []);

function yScheitel(level: Level, rng: Rng): Draft {
  const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
  if (level <= 2) {
    const a = level === 1 ? 1 : -1;
    const [e1, e2] = distinctPick(rng, level === 1 ? NZ6.slice(1, 11) : [-6, -5, -4, -3, -2, -1, 1, 2, 3], 2);
    const p2 = par(a, 0, e2);
    const c: CoordC = { t: "coord", xMin: -4, xMax: 4, yMin: a > 0 ? Math.min(-2, e2 - 2) : Math.min(-8, e2 - 8), yMax: a > 0 ? Math.max(8, e2 + 8) : Math.max(3, e2 + 2), graphs: [{ fn: pFn(p2), label: g }] };
    const aField = level === 2 ? [nf(a, [mk(-a, "Nach oben oder nach unten geöffnet?", "a = −1 heißt: an der x-Achse gespiegelte Normalparabel, nach unten geöffnet.", "a.vorzeichen")]), "x^2"] : ["x^2"];
    return {
      steps: [st(`Gib den Scheitel von ${f} an und ergänze die Gleichung von ${g}.`, [
        mj(`${f}(x) = ${vertexRhsTex(par(a, 0, e1))}`),
        ptM("S", nf(0, [mk(e1, "Der Scheitel liegt auf der y-Achse – seine x-Koordinate ist 0.", "Bei y = a · x² + e wird nur in y-Richtung verschoben; der Scheitel bleibt auf der y-Achse.", "scheitel.xy-vertauscht")]), nf(e1, [...eMs(e1), mk(0, "Die Parabel ist verschoben – der Scheitel liegt nicht mehr im Ursprung.", undefined, "scheitel.ursprung")])),
        c,
        mj(`${g}(x) = `, ...aField, ...sgnParts(e2, E_SIGN)),
      ], `Bei ${f}(x) = ${vertexRhsText(par(a, 0, e1))} steht außen ${e1 < 0 ? "ein Minus" : "ein Plus"}. Wo liegt damit der Scheitel auf der y-Achse?`,
        `S(0 | ${fmt(e1)}); ${g}(x) = ${vertexRhsText(p2)}`,
        [wl("Scheitel ablesen", `${vertexText(par(a, 0, e1), `${f}(x)`)} ist die um ${fmt(Math.abs(e1))} nach ${e1 > 0 ? "oben" : "unten"} verschobene ${a > 0 ? "Normalparabel" : "gespiegelte Normalparabel"}: S(0 | ${fmt(e1)}).`),
          wl("Gleichung aufstellen", `Der Graph von ${g} ist ${a > 0 ? "nach oben" : "nach unten"} geöffnet (a = ${fmt(a)}) und hat den Scheitel (0 | ${fmt(e2)}): ${vertexText(p2, `${g}(x)`)}.`)])],
    };
  }
  const { a, x0, e } = retry(() => {
    const a0 = pick(rng, [0.5, -0.5, 2, -2, 3, -3, 1.5, -1.5, 0.25, -0.25]); const x = pick(rng, [1, -1, 2, -2, 3, -3]); const ee = pick(rng, NZ6);
    const y = a0 * x * x + ee; return Math.abs(y) <= 20 && (Math.abs(x) !== 1 || Math.abs(a0) >= 1) ? { a: a0, x0: x, e: ee } : null;
  });
  const y0 = r6(a * x0 * x0 + e);
  const aMs: Mistake[] = [
    mk(r6(y0 / (x0 * x0)), `Zieh erst e = ${fmt(e)} ab, bevor du durch x² teilst.`, "Der Punkt liegt auf y = a · x² + e: y − e = a · x².", "a.e-vergessen"),
    mk(r6((y0 - e) / x0), `Teile durch x² = ${x0 * x0}, nicht durch x.`, undefined, "a.durch-x"),
    mk(r6(-a), "Prüfe das Vorzeichen.", undefined, "a.vorzeichen"),
    mk(r6((y0 + e) / (x0 * x0)), "Beim Umstellen: e wird abgezogen, nicht addiert.", undefined, "a.e-vorzeichen"),
  ];
  return {
    steps: [wr(st(`Die Parabel ${f} hat den Scheitel S(0 | ${fmt(e)}) und geht durch P(${fmt(x0)} | ${fmt(y0)}). Gib ihre Gleichung an.`, [
      mj(`${f}(x) = `, nf(a, aMs), "x^2", ...sgnParts(e, E_SIGN))],
      `Der Scheitel S(0 | ${fmt(e)}) liefert e. Wie kommst du mit P(${fmt(x0)} | ${fmt(y0)}) auf a?`,
      `${fmt(y0)} = a · ${fmtP(x0)}² ${e < 0 ? "−" : "+"} ${fmt(Math.abs(e))} → a = ${fmt(a)}; ${vertexText(par(a, 0, e), `${f}(x)`)}`,
      [wl("e aus dem Scheitel", `S(0 | ${fmt(e)}) → e = ${fmt(e)}.`), wl("P einsetzen", `${fmt(y0)} = a · ${x0 * x0} ${e < 0 ? "−" : "+"} ${fmt(Math.abs(e))}, also a · ${x0 * x0} = ${fmt(r6(y0 - e))}.`), wl("a berechnen", `a = ${fmt(r6(y0 - e))} : ${x0 * x0} = ${fmt(a)}.`)]),
      Math.abs(x0) === 1 ? "" : `Aus dem Scheitel ist e = ${fmt(e)} bekannt. Rechne ${fmt(y0)} − ${fmtP(e)} = ${fmt(r6(y0 - e))} und teile das durch ${x0 * x0}.`)],
  };
}

// parabel-y-verschieben ------------------------------------------------------------

const UD = ["oben", "unten"];
function yVerschieben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [e, k] = [pick(rng, NZ6), randInt(rng, 1, 7)];
    const down = coin(rng);
    const ek = down ? -k : k;
    const p = par(1, 0, e), pk = par(1, 0, ek);
    const win = { xMin: -3, xMax: 3, yMin: Math.min(-1, e, ek) - 1, yMax: Math.max(1, e, ek) + 1 };
    const sketchGiven = parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p }], win, [{ at: [0, e], label: "S" }]);
    const sketchTarget = parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p: pk }], win, [{ at: [0, ek], label: "S" }]);
    return {
      steps: [wr(st("Beschreibe die Verschiebung und ergänze die Gleichung.", [
        text("Der Graph von ", fml(vertexTex(p, "y")), " entsteht aus der Normalparabel durch Verschieben um ", nf(Math.abs(e), [mk(e, "Gib hier nur die Länge der Verschiebung an – die Richtung wählst du dahinter.", undefined, "verschiebung.betrag")]), " nach ",
          selM(UD, e > 0 ? 0 : 1, [{ option: e > 0 ? 1 : 0, message: e > 0 ? "+ e schiebt nach oben." : "− e schiebt nach unten.", why: "Zu jedem Funktionswert wird e addiert: Ist e positiv, liegt jeder Punkt höher." }]), "."),
        sketchGiven,
        text(`Die Normalparabel wird um ${einh(k)} nach ${down ? "unten" : "oben"} verschoben:`),
        mj("y = x^2", ...sgnParts(ek, E_SIGN)),
      ], `In ${fml(vertexTex(p, "y"))} steht außen eine Zahl mit Vorzeichen. Was sagt die Zahl, was sagt das Vorzeichen über die Verschiebung?`,
        `${vertexText(p, "y")}: um ${fmt(Math.abs(e))} nach ${e > 0 ? "oben" : "unten"}; ${vertexText(pk, "y")}`,
        [{ title: "Gleichung lesen", text: `In ${vertexText(p, "y")} ist e = ${fmt(e)}: Jeder Punkt liegt ${fmt(Math.abs(e))} ${e > 0 ? "höher" : "tiefer"} als bei der Normalparabel.`, show: [sketchGiven] },
          { title: "Gleichung aufstellen", text: `Um ${k} nach ${down ? "unten" : "oben"} heißt e = ${fmt(ek)}: ${vertexText(pk, "y")}.`, show: [sketchTarget] }]),
        `In ${fml(vertexTex(p, "y"))} steht e = ${fmt(e)}. Der Betrag von e ist die Länge der Verschiebung, das Vorzeichen sagt die Richtung.`)],
    };
  }
  if (level === 2) {
    const a = pick(rng, [1, -1]);
    const [e0, p, q] = retry(() => { const e = pick(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4]), pp = randInt(rng, 1, 7), qq = randInt(rng, 1, 8); return pp !== qq && e + pp - qq !== 0 ? [e, pp, qq] : null; });
    const upFirst = coin(rng);
    const total = p - q;
    const e1 = e0 + total;
    const desc = upFirst ? `erst um ${p} nach oben und dann um ${q} nach unten` : `erst um ${q} nach unten und dann um ${p} nach oben`;
    const wrong = [e0 + p + q, e0 - p + q];
    const pStart = par(a, 0, e0), pMid = par(a, 0, upFirst ? e0 + p : e0 - q), pEnd = par(a, 0, e1);
    const mid = pMid.e;
    const showMid = mid !== e1 && mid !== Math.abs(total);
    const sketch = parSketch([{ p: pStart, label: "f", color: "muted" }, { p: pMid, dashed: true, color: "coral" }, { p: pEnd, label: "g" }],
      { xMin: -3, xMax: 3, yMin: Math.min(0, e0, pMid.e, e1) - 1, yMax: Math.max(0, e0, pMid.e, e1) + 1 });
    return {
      steps: [wr(st("Gib die Gleichung und die Verschiebung insgesamt an.", [
        text(`Der Graph von ${fml(vertexTex(pStart, "f(x)"))} wird ${desc} verschoben. So entsteht der Graph von g.`),
        mj(`g(x) = ${vertexRhsTex(par(a, 0, 0))}`, ...sgnParts(e1, "Liegt der Scheitel am Ende oberhalb oder unterhalb der x-Achse?", [mk(wrong[0], "Eine Verschiebung geht nach unten – die zählt mit Minus.", "Nach oben: Plus, nach unten: Minus.", "verschiebung.richtung"), mk(wrong[1], "Nach oben heißt plus, nach unten minus – hier ist es vertauscht.", undefined, "verschiebung.vertauscht"), ...(e0 !== 0 ? [mk(total, `Der Graph war schon um ${fmt(e0)} verschoben – rechne von dort weiter.`, undefined, "verschiebung.start-vergessen")] : [])])),
        text("Insgesamt ist der Graph von g gegenüber dem von f um ", nf(Math.abs(total), [mk(p + q, "Die beiden Verschiebungen gehen in entgegengesetzte Richtungen – sie heben sich teilweise auf.", undefined, "verschiebung.addiert")]), " nach ", selM(UD, total > 0 ? 0 : 1, [{ option: total > 0 ? 1 : 0, message: "Welche der beiden Verschiebungen ist größer?" }]), " verschoben."),
      ], `Der Graph startet bei e = ${fmt(e0)}. Wie verändert der Schritt ${upFirst ? `${p} nach oben` : `${q} nach unten`} diesen Wert?`,
        `e: ${fmt(e0)} ${upFirst ? `+ ${p} − ${q}` : `− ${q} + ${p}`} = ${fmt(e1)}; insgesamt um ${Math.abs(total)} nach ${total > 0 ? "oben" : "unten"}`,
        [wl("Erste Verschiebung", `${fmt(e0)} ${upFirst ? `+ ${p}` : `− ${q}`} = ${fmt(upFirst ? e0 + p : e0 - q)}`), wl("Zweite Verschiebung", `${fmt(upFirst ? e0 + p : e0 - q)} ${upFirst ? `− ${q}` : `+ ${p}`} = ${fmt(e1)}: ${vertexText(pEnd, "g(x)")}`),
          { title: "Insgesamt", text: `${p} − ${q} = ${fmt(p - q)}: um ${Math.abs(total)} nach ${total > 0 ? "oben" : "unten"}.`, show: [sketch] }]),
        showMid ? `Der Graph startet bei e = ${fmt(e0)}. Der erste Schritt führt auf ${fmt(mid)}, rechne von dort weiter.` : "")],
    };
  }
  const c = randInt(rng, 1, 3);
  const ps = [par(1, 0, c), par(1, 0, -c), par(-1, 0, c), par(-1, 0, -c)];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const lefts = shuffle(rng, [0, 1, 2, 3]);
  const W = { xMin: -3, xMax: 3, yMin: -5, yMax: 5 };
  const partner = (i: number) => (i ^ 1);
  return {
    steps: [st("Ordne jeder Gleichung ihren Graphen zu.", [{
      t: "match", left: lefts.map((i) => fml(vertexTex(ps[i], "y"))), right: LETTERS.slice(0, 4), answer: lefts.map((i) => order.indexOf(i)), rightCards: order.map((i) => parCard([ps[i]], W)),
      mistakes: lefts.map((i, li) => ({ left: li, right: order.indexOf(partner(i)), message: "Die Öffnung passt – aber liegt der Scheitel oberhalb oder unterhalb der x-Achse?", why: "+ c schiebt nach oben, − c nach unten – unabhängig von der Öffnung." })),
    }], `Bei e = ${c > 0 ? "+" : "−"}${fmt(c)}: Liegt der Scheitel über oder unter der x-Achse? Und öffnet die Parabel nach oben oder unten?`, lefts.map((i) => `${fml(vertexTex(ps[i], "y"))} → ${LETTERS[order.indexOf(i)]}`).join("; "),
      [wl("Öffnung", "−x²: nach unten geöffnet, x²: nach oben."), wl("Scheitel", `+ ${c}: Scheitel (0 | ${c}); − ${c}: Scheitel (0 | ${fmt(-c)}).`)])],
  };
}

// parabel-y-zeichnen ------------------------------------------------------------

function yZeichnen(level: Level, rng: Rng): Draft {
  const names = pick(rng, [["f", "g"], ["g", "h"], ["p", "q"], ["f", "h"]]);
  const count = level === 3 ? pick(rng, [1, 2]) : 2;
  const ps = retry(() => {
    const out = Array.from({ length: count }, () => par(level === 1 ? 1 : level === 2 ? -1 : pick(rng, [0.5, 2, -0.5, -2]), 0, pick(rng, level === 2 ? [-3, -2, -1, 1, 2, 3, 4, 5] : [-5, -4, -3, -2, -1, 1, 2, 3])));
    return new Set(out.map((p) => `${p.a},${p.e}`)).size === count ? out : null;
  });
  const eqs = ps.map((p, i) => fml(vertexTex(p, `${names[i]}(x)`)));
  return {
    steps: [wr(st(`Zeichne ${count === 2 ? "die Parabeln" : "die Parabel"} ${eqs.join(" und ")}.`, [{ t: "coord", xMin: -4, xMax: 4, yMin: -7, yMax: 7, draw: ps.map((p, i) => drawPar(p, names[i], commonSnap(ps))) }],
      `Bei ${fml(vertexTex(ps[0], `${names[0]}(x)`))} steht der Scheitel auf der y-Achse. Welchen y-Wert hat er?`,
      ps.map((p, i) => `${names[i]}: S(0 | ${fmt(p.e)}), P(1 | ${fmt(r6(p.e + p.a))})`).join("; "),
      [wl("Scheitel", ps.map((p, i) => `${names[i]}: S(0 | ${fmt(p.e)})`).join("; ")), wl("Formpunkt", ps.map((p, i) => `${names[i]}: eine Einheit rechts vom Scheitel ${p.a > 0 ? "hoch" : "runter"} um ${fmt(Math.abs(p.a))}`).join("; "))]),
      count === 2
        ? new Set(ps.map((p) => fmt(p.e))).size === 1
          ? `Beide Scheitel liegen bei (0 | ${fmt(ps[0].e)}). Setz ihn in beide Gleichungen ein und geh jeweils eine Einheit nach rechts.`
          : `Die Scheitel liegen bei ${ps.map((p) => `(0 | ${fmt(p.e)})`).join(" und ")}. Setz sie ein und geh jeweils eine Einheit nach rechts.`
        : `Der Scheitel liegt bei (0 | ${fmt(ps[0].e)}). Setz ihn ein und geh eine Einheit nach rechts.`)],
  };
}

// parabel-y-nullstellen ------------------------------------------------------------

const ZERO_OPTS = [
  "keine – Scheitel oberhalb der $x$-Achse, nach oben geöffnet",
  "keine – Scheitel unterhalb der $x$-Achse, nach unten geöffnet",
  "zwei – Scheitel unterhalb der $x$-Achse, nach oben geöffnet",
  "zwei – Scheitel oberhalb der $x$-Achse, nach unten geöffnet",
  "eine – Scheitel auf der $x$-Achse",
];
function zeroCase(p: Par): number { return p.e === 0 ? 4 : p.a > 0 ? (p.e > 0 ? 0 : 2) : (p.e < 0 ? 1 : 3); }
function yNullstellen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [k1, k2] = distinctPick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2);
    const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
    const lm = (k: number): Content => ({ t: "solset", answer: [-k, k], mistakes: [{ value: k * k, message: "Das ist x² – gesucht ist x.", why: "Aus x² = q folgt x = √q oder x = −√q." }, { value: k * k / 2, message: "x² heißt x · x – nicht 2 · x." }].filter((m) => m.value !== k && m.value !== -k) });
    return {
      steps: [st(`Bestimme die Nullstellen von ${f} und ${g}.`, [mj(`${f}(x) = x^2 - ${k1 * k1}`), lm(k1), mj(`${g}(x) = x^2 - ${k2 * k2}`), lm(k2)],
        `Setz x² − ${k1 * k1} = 0. Was steht dann für x², und welche beiden Vorzeichen hat x?`,
        `x² = ${k1 * k1} → x = ±${k1}; x² = ${k2 * k2} → x = ±${k2}`,
        [wl("Gleich 0 setzen", `x² − ${k1 * k1} = 0 → x² = ${k1 * k1}; x² − ${k2 * k2} = 0 → x² = ${k2 * k2}`), wl("Wurzel ziehen", `x = ${k1} oder x = ${fmt(-k1)}; x = ${k2} oder x = ${fmt(-k2)}`)])],
    };
  }
  const f = pick(rng, FN.slice(0, 3));
  if (level === 2) {
    const a = pick(rng, [1, -1, 1, -1, 2, -2, 0.5, -0.5]);
    const kind = pick(rng, [0, 1, 2, 3, 2, 3, 4]);
    const k = randInt(rng, 1, 6);
    const e = kind === 4 ? 0 : kind === 0 ? randInt(rng, 1, 9) * (a > 0 ? 1 : -1) * (Math.abs(a) === 0.5 ? 0.5 : 1)
      : kind === 1 ? randInt(rng, 1, 9) * (a > 0 ? 1 : -1)
      : r6(-a * k * k);
    const p = par(a, 0, e);
    const zs = zerosOf(p);
    const ans = zeroCase(p);
    const why = ["Der tiefste Punkt liegt über der x-Achse – die Parabel erreicht die x-Achse nie.", "Der höchste Punkt liegt unter der x-Achse – die Parabel erreicht die x-Achse nie.", "Der tiefste Punkt liegt unter der x-Achse, die Äste gehen nach oben – zwei Schnittpunkte.", "Der höchste Punkt liegt über der x-Achse, die Äste gehen nach unten – zwei Schnittpunkte.", "Der Scheitel berührt die x-Achse – genau eine Nullstelle."][ans];
    return {
      steps: [
        st("Wie viele Nullstellen hat die Funktion? Wähle die passende Begründung.", [mj(`${f}(x) = ${vertexRhsTex(p)}`), { t: "choice", options: ZERO_OPTS, answer: [ans], mistakes: ZERO_OPTS.map((_, i) => i).filter((i) => i !== ans).map((i) => ({ option: i, message: "Wo liegt der Scheitel, und wie ist die Parabel geöffnet? Prüfe beides." })) }],
          `In ${fml(vertexTex(p, `${f}(x)`))}: Wo liegt der Scheitel bei x = 0, und wohin zeigen die Äste?`, `S(0 | ${fmt(e)}), ${a > 0 ? "nach oben" : "nach unten"} geöffnet: ${ZERO_OPTS[ans]}`,
          [wl("Scheitel", `S(0 | ${fmt(e)}) liegt ${e > 0 ? "oberhalb" : e < 0 ? "unterhalb" : "auf"} der x-Achse.`), wl("Öffnung", `a = ${fmt(a)}: ${a > 0 ? "nach oben" : "nach unten"} geöffnet. ${why}`)]),
        wr(st("Gib die Nullstellen an.", [mj(`${f}(x) = ${vertexRhsTex(p)}`), { t: "solset", answer: zs, mistakes: zs.length === 2 ? [{ value: r6(zs[1] * zs[1]), message: "Das ist x² – gesucht ist x." }].filter((m) => m.value !== zs[1]) : [] }],
          `In ${fml(vertexTex(p, `${f}(x)`))} soll y = 0 werden. Was machst du zuerst mit der Zahl außen?`,
          zs.length ? `x² = ${fmt(r6(-e / a))} → L = {${zs.map(fmt).join("; ")}}` : `x² = ${fmt(r6(-e / a))} ist unmöglich (Quadrat negativ): $L = \\{\\,\\}$`,
          [wl("Gleich 0 setzen", `${vertexRhsText(p)} = 0 → x² = ${fmt(r6(-e / a))}`), wl("Lösen", zs.length === 2 ? `x = ${fmt(zs[1])} oder x = ${fmt(zs[0])}` : zs.length === 1 ? "x = 0" : "Ein Quadrat ist nie negativ – keine Lösung.")]),
          zs.length === 2 ? `Setz ${vertexRhsText(p)} = 0 und stell nach x² um: x² = ${fmt(r6(-e / a))}. Zieh daraus die Wurzel.` : ""),
      ],
    };
  }
  // Stufe 3: Dezimalzahlen, teils runden
  const roundIt = coin(rng);
  let p: Par, zs: number[];
  if (!roundIt) {
    const a = pick(rng, [0.5, 0.25, 2, -0.5, 1.5, -2, 0.2]);
    const k = retry(() => { const v = pick(rng, [2, 3, 4, 5, 6, 1.5, 2.5, 0.5]); return Math.abs(r6(a * v * v) * 100 - Math.round(r6(a * v * v) * 100)) < 1e-9 ? v : null; });
    p = par(a, 0, r6(-a * k * k)); zs = [-k, k];
  } else {
    const a = pick(rng, [1, 0.5, 2, -1, -0.5]);
    const q = retry(() => { const v = randInt(rng, 2, 40); return Number.isInteger(Math.sqrt(v)) ? null : v; });
    p = par(a, 0, r6(-a * q)); zs = [-Math.sqrt(q), Math.sqrt(q)];
    if (Math.abs(p.e) > 60) p = par(a > 0 ? 1 : -1, 0, a > 0 ? -q : q);
  }
  const x2 = r6(-p.e / p.a);
  return {
    steps: [wr(st(roundIt ? "Bestimme die Nullstellen. Runde auf Hundertstel." : "Bestimme die Nullstellen.", [mj(`${f}(x) = ${vertexRhsTex(p)}`),
      { t: "solset", answer: zs, decimal: true, ...(roundIt ? { round: 2 } : {}), mistakes: [{ value: r6(Math.abs(p.e)), message: "Teile noch durch a, bevor du die Wurzel ziehst." }, { value: x2, message: "Das ist x² – zieh noch die Wurzel." }].filter((m, i, arr) => Math.abs(Math.abs(m.value) - zs[1]) > 0.006 && arr.findIndex((o) => o.value === m.value) === i) }],
      `Bei ${fml(vertexTex(p, `${f}(x)`))} soll ${f}(x) = 0 gelten. Was machst du zuerst mit der Zahl außen?`,
      `${vertexRhsText(p)} = 0 → x² = ${fmt(x2)} → x = ±${roundIt ? fmt(r6(Math.round(zs[1] * 100) / 100)) : fmt(zs[1])}`,
      [wl("Umstellen", `${fmt(p.a)}x² = ${fmt(r6(-p.e))} → x² = ${fmt(r6(-p.e))} : ${fmtP(p.a)} = ${fmt(x2)}`), wl("Wurzel ziehen", roundIt ? `x = ±√${fmt(x2)} ≈ ±${fmt(r6(Math.round(zs[1] * 100) / 100))}` : `x = ±${fmt(zs[1])}`)]),
      Math.abs(p.a) === 1
        ? `Stell zuerst um: x² = ${fmt(x2)}. Zieh daraus die Wurzel.`
        : `Stell zuerst um: ${fmt(p.a)}x² = ${fmt(r6(-p.e))}. Teile jetzt durch ${fmtP(p.a)}.`)],
  };
}

// ===========================================================================
// 3.3 Verschieben der Normalparabel in x-Richtung

const dMs = (d: number): Mistake[] => (d !== 0 ? [mk(-d, "Bei (x − d)² liegt der Scheitel bei x = d – dort wird die Klammer 0.", "Setze den x-Wert ein, für den die Klammer 0 wird: Das ist die x-Koordinate des Scheitels.", "scheitel.vorzeichen-d")] : []);
const x0Ms = (d: number): Mistake[] => (d !== 0 ? [mk(d, "Der Scheitel liegt auf der x-Achse – seine y-Koordinate ist 0.", "y = (x − d)² verschiebt nur in x-Richtung.", "scheitel.xy-vertauscht")] : []);

/** (d − x)² als TeX */
const revTex = (a: number, d: number) => `${a === 1 ? "" : a === -1 ? "-" : texNum(a)}(${texNum(d)} - x)^2`;

function xScheitel(level: Level, rng: Rng): Draft {
  const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
  const pool = level === 1 ? NZ6.slice(0, 12) : level === 2 ? [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 1.5, -2.5];
  const [d1, d2] = level === 1 ? shuffle(rng, [randInt(rng, 1, 8), -randInt(rng, 1, 8)]) : distinctPick(rng, pool, 2);
  const a1 = level === 3 ? pick(rng, [2, -1, 0.5, -3, 3, -0.5]) : 1;
  const rev = level === 3;
  const texts = [`${f}(x) = ${vertexRhsTex(par(a1, d1))}`, rev ? `${g}(x) = ${revTex(1, d2)}` : `${g}(x) = ${vertexRhsTex(par(1, d2))}`];
  const row = (d: number, name: string, extra: Mistake[] = []) => ptM(name, nf(d, [...dMs(d), ...extra]), nf(0, x0Ms(d)));
  return {
    steps: [st("Gib die Scheitelpunkte an.", [mj(texts[0]), row(d1, "S_1"), mj(texts[1]), row(d2, "S_2", rev ? [] : [])],
      rev ? `Beim zweiten Term steht (${fmt(d2)} − x)². Liegt die x-Zahl, die ihn 0 macht, links oder rechts von x = 0?` : `In ${fml(texts[0])} steht eine Klammer. Liegt die x-Zahl, die sie 0 macht, links oder rechts von x = 0?`,
      `S₁(${fmt(d1)} | 0); S₂(${fmt(d2)} | 0)`,
      [wl("Klammer = 0", `Beim ersten Term wird die Klammer für x = ${fmt(d1)} null${a1 !== 1 ? ` (der Faktor ${fmt(a1)} ändert daran nichts)` : ""}; beim zweiten für x = ${fmt(d2)}${rev ? `, denn (${fmt(d2)} − x)² = (${xm(d2)})²` : ""}.`), wl("Scheitel", `Dort ist der Funktionswert 0: S₁(${fmt(d1)} | 0), S₂(${fmt(d2)} | 0).`)])],
  };
}

// parabel-x-gleichung ------------------------------------------------------------

const PM = ["+", "−"];
function shiftFields(d: number): TexArg[] {
  return ["(x ", selM(PM, d > 0 ? 1 : 0, [{ option: d > 0 ? 0 : 1, message: `Der Scheitel liegt bei x = ${fmt(d)}. Mit welchem Zeichen wird die Klammer dort 0?`, why: "Der Scheitel liegt da, wo die Klammer 0 wird. Bei (x − 3)² ist das x = 3, bei (x + 3)² ist es x = −3." }]), " ", nf(Math.abs(d), [mk(0, "Die Parabel ist verschoben – die Zahl in der Klammer ist nicht 0.", undefined, "verschiebung.null")], { signed: false }), ")^2"];
}
function xGleichung(level: Level, rng: Rng): Draft {
  const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
  if (level <= 2) {
    const [d1, d2] = retry(() => { const s2 = distinctPick(rng, level === 1 ? [-4, -3, -2, -1, 1, 2, 3, 4] : [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6], 2); return level === 1 || s2.some((v) => v < 0) ? s2 : null; });
    const c: CoordC = { t: "coord", xMin: -7, xMax: 7, yMin: -1, yMax: 8, graphs: [{ fn: pFn(par(1, d1)), label: f }] };
    return {
      steps: [st(`Gib die Gleichungen an.`, [
        text(`Der Graph von ${f} ist eine verschobene Normalparabel:`), c, mj(`${f}(x) = `, ...shiftFields(d1)),
        text(`Der Graph von ${g} entsteht, wenn man die Normalparabel um ${einh(Math.abs(d2))} nach ${d2 > 0 ? "rechts" : "links"} verschiebt:`), mj(`${g}(x) = `, ...shiftFields(d2)),
      ], `Am Graphen von ${f}: Liegt der Scheitel links oder rechts von x = 0?`, `${vertexText(par(1, d1), `${f}(x)`)}; ${vertexText(par(1, d2), `${g}(x)`)}`,
        [wl(`Scheitel von ${f}`, `Der Scheitel liegt bei (${fmt(d1)} | 0). Für x = ${fmt(d1)} muss die Klammer 0 werden: ${vertexText(par(1, d1), `${f}(x)`)}.`),
          wl(`Verschiebung von ${g}`, `Nach ${d2 > 0 ? "rechts" : "links"} um ${Math.abs(d2)} → Scheitel (${fmt(d2)} | 0) → ${vertexText(par(1, d2), `${g}(x)`)}.`)])],
    };
  }
  const d = pick(rng, [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, -3, 2, -1, 3]);
  const a = pick(rng, [2, -1, 0.5, -2, -0.5, 1]);
  const p = par(a, d);
  const c: CoordC = { t: "coord", xMin: -6, xMax: 6, xStep: 0.5, xLabelEvery: 1, yMin: a > 0 ? -1 : -8, yMax: a > 0 ? 8 : 1, graphs: [{ fn: pFn(p), label: f }] };
  return {
    steps: [st("Gib die Gleichung der Parabel an.", [c, mj(`${f}(x) = `, nf(a, [mk(-a, "Nach oben oder nach unten geöffnet?", undefined, "a.vorzeichen"), ...(Math.abs(a) !== 1 ? [mk(r6(1 / a), "Geh vom Scheitel 1 nach rechts: So viel steigt oder fällt die Parabel – das ist a.", undefined, "a.kehrwert")] : [])]), ...shiftFields(d))],
      `Liegt der Scheitel links oder rechts von 0? Geh von ihm 1 Einheit nach rechts: Um wie viel steigt oder fällt der Graph?`,
      `Scheitel (${fmt(d)} | 0), eine Einheit rechts: ${fmt(a)} → ${vertexText(p, `${f}(x)`)}`,
      [wl("Scheitel", `Der Scheitel liegt bei (${fmt(d)} | 0), also (x ${d > 0 ? "−" : "+"} ${fmt(Math.abs(d))})².`), wl("Faktor a", `Vom Scheitel 1 nach rechts ändert sich der Wert um ${fmt(a)}: a = ${fmt(a)}.`), wl("Gleichung", vertexText(p, `${f}(x)`))])],
  };
}

// parabel-x-zeichnen ---------------------------------------------------------------

function xZeichnen(level: Level, rng: Rng): Draft {
  const names = pick(rng, [["f", "g"], ["g", "h"], ["p", "q"], ["f", "h"]]);
  const count = level === 3 ? pick(rng, [1, 2]) : 2;
  const ps = retry(() => {
    const out = Array.from({ length: count }, () => par(level === 3 ? pick(rng, [2, -1, 0.5, -2, -0.5]) : 1, level === 1 ? pick(rng, [-3, -2, -1, 1, 2, 3]) : pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4])));
    return new Set(out.map((p) => `${p.d}`)).size === count && (count === 1 || level === 3 || (out[0].d > 0) !== (out[1].d > 0)) ? out : null;
  });
  const eqs = ps.map((p, i) => fml(vertexTex(p, `${names[i]}(x)`)));
  return {
    steps: [wr(st(`Zeichne ${count === 2 ? "die Parabeln" : "die Parabel"} ${eqs.join(" und ")}.`, [{ t: "coord", xMin: -6, xMax: 6, yMin: -6, yMax: 7, draw: ps.map((p, i) => drawPar(p, names[i], commonSnap(ps))) }],
      `Bei ${names[0]} steht in der Klammer ${fmt(Math.abs(ps[0].d))}. Welche x-Zahl macht sie 0?`,
      ps.map((p, i) => `${names[i]}: S(${fmt(p.d)} | 0), P(${fmt(p.d + 1)} | ${fmt(p.a)})`).join("; "),
      [wl("Scheitel", ps.map((p, i) => `${names[i]}: Klammer 0 für x = ${fmt(p.d)} → S(${fmt(p.d)} | 0)`).join("; ")), wl("Formpunkt", ps.map((p, i) => `${names[i]}: 1 nach rechts, ${p.a > 0 ? "hoch" : "runter"} um ${fmt(Math.abs(p.a))}`).join("; "))]),
      count === 2
        ? `Die Scheitel liegen bei (${fmt(ps[0].d)} | 0) und (${fmt(ps[1].d)} | 0). Setz sie auf die x-Achse und geh jeweils eine Einheit nach rechts.`
        : `Der Scheitel liegt bei (${fmt(ps[0].d)} | 0). Setz ihn auf die x-Achse und geh eine Einheit nach rechts.`)],
  };
}

// parabel-x-punktprobe -----------------------------------------------------------

function xPunktprobe(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  if (level === 1) {
    const [d1, d2] = distinctPick(rng, NZ6.concat([-2.5, 1.5, 3.5]), 2);
    const [f1, f2] = distinctPick(rng, FN.slice(0, 4), 2);
    const a2 = pick(rng, [1, 2, -1, 0.5]);
    return {
      steps: [st("Gib die Symmetrieachsen der Parabeln an.", [mj(`${f1}(x) = ${vertexRhsTex(par(1, d1))}`), text("Symmetrieachse: x = ", nf(d1, dMs(d1))), mj(`${f2}(x) = ${vertexRhsTex(par(a2, d2))}`), text("Symmetrieachse: x = ", nf(d2, dMs(d2)))],
        `In ${fml(vertexTex(par(1, d1), `${f1}(x)`))}: Liegt die Symmetrieachse links oder rechts von x = 0?`, `x = ${fmt(d1)}; x = ${fmt(d2)}`,
        [wl("Scheitel", `S₁(${fmt(d1)} | 0), S₂(${fmt(d2)} | 0) – dort wird die Klammer 0.`), wl("Symmetrieachse", `Senkrechte durch den Scheitel: x = ${fmt(d1)} bzw. x = ${fmt(d2)}.`)])],
    };
  }
  if (level === 2) {
    const d = pick(rng, NZ6.slice(1, 11)); const k = pick(rng, [1, 2, 3, 4, -1, -2, -3, -4]);
    const xP = d + k, yP = k * k;
    const xR = retry(() => { const v = d + randInt(rng, -5, 5); return v !== xP && v !== d - k ? v : null; });
    return {
      steps: [wr(st(`Der Punkt P liegt auf dem Graphen von ${f}. Gib den dazu symmetrischen Punkt Q und die fehlende Koordinate von R an.`, [
        mj(`${f}(x) = ${vertexRhsTex(par(1, d))}`), ptM("P", xP, yP),
        ptM("Q", nf(d - k, [mk(-xP, "An der y-Achse gespiegelt? Die Symmetrieachse ist hier x = d, nicht die y-Achse.", "Die Parabel ist symmetrisch zur Geraden durch den Scheitel.", "symmetrie.y-achse"), mk(xP, "Q ist ein anderer Punkt als P – er liegt auf der anderen Seite der Symmetrieachse.", undefined, "symmetrie.gleich")]), nf(yP, [mk(-yP, "Beim Spiegeln an einer senkrechten Achse bleibt die y-Koordinate gleich.", undefined, "symmetrie.y")])),
        ptM("R", xR, nf((xR - d) ** 2, [mk(r6(xR * xR - d * d), "Erst die Klammer ausrechnen, dann quadrieren.", "(x − d)² ist nicht x² − d².", "binom.falsch"), mk((xR + d) ** 2, "Achte auf das Vorzeichen in der Klammer.", undefined, "klammer.vorzeichen")])),
      ], `P liegt bei x = ${fmt(xP)}, die Symmetrieachse bei x = ${fmt(d)}. Wie weit ist Q dann von der Achse entfernt?`,
        `Symmetrieachse x = ${fmt(d)}; P liegt ${Math.abs(k)} ${k > 0 ? "rechts" : "links"} davon → Q(${fmt(d - k)} | ${yP}); R: (${fmt(xR)} − ${fmtP(d)})² = ${(xR - d) ** 2}`,
        [wl("Symmetrieachse", `x = ${fmt(d)}`), wl("Spiegeln", `P ist ${einh(Math.abs(k))} ${k > 0 ? "rechts" : "links"} von der Achse, Q genauso weit ${k > 0 ? "links" : "rechts"}: x = ${fmt(d - k)}, y bleibt ${yP}.`), wl("Einsetzen", `${f}(${fmt(xR)}) = (${fmt(xR)} − ${fmtP(d)})² = ${fmtP(xR - d)}² = ${(xR - d) ** 2}`)]),
        `Die Achse ist x = ${fmt(d)}. P liegt ${Math.abs(k)} ${k > 0 ? "rechts" : "links"} davon, spiegle diesen Abstand auf die andere Seite.`)],
    };
  }
  const d = pick(rng, NZ6.slice(1, 11));
  const kind = pick(rng, [0, 0, 0, 1, 2]);
  const k = randInt(rng, 1, 6);
  const y0 = kind === 0 ? k * k : kind === 1 ? 0 : -k;
  const ans = kind === 0 ? [d - k, d + k] : kind === 1 ? [d] : [];
  return {
    steps: [wr(st(`Für welche x hat ${f} den Funktionswert ${fmt(y0)}? Gib alle Lösungen an.`, [mj(`${f}(x) = ${vertexRhsTex(par(1, d))} = ${texNum(y0)}`),
      { t: "solset", answer: ans, mistakes: kind === 0 ? [{ value: -d + k, message: "Prüfe das Vorzeichen von d: Aus x − d = k folgt x = d + k." }, { value: k, message: `Das ist nur ${xm(d)} – rechne noch ${fmtP(d)} dazu.` }].filter((m) => !ans.includes(m.value)) : []}],
      kind === 2 ? `Kann das Quadrat einer Zahl ${fmt(y0)} ergeben?` : `In ${fml(vertexTex(par(1, d), `${f}(x)`))} = ${texNum(y0)}: Welche Zahl ergibt quadriert ${fmt(y0)}?`,
      kind === 0 ? `${xm(d)} = ${k} oder ${xm(d)} = ${fmt(-k)} → x = ${fmt(d + k)} oder x = ${fmt(d - k)}` : kind === 1 ? `(${xm(d)})² = 0 → x = ${fmt(d)}` : `Ein Quadrat ist nie negativ: $L = \\{\\,\\}$`,
      [wl("Wurzel ziehen", kind === 0 ? `${xm(d)} = ${k} oder ${xm(d)} = −${k}` : kind === 1 ? `${xm(d)} = 0` : `(${xm(d)})² = ${fmt(y0)} ist unmöglich.`), wl("Lösungen", kind === 2 ? "$L = \\{\\,\\}$" : `L = {${ans.map(fmt).join("; ")}}`)]),
      kind === 0 ? `Ziehe die Wurzel: ${xm(d)} = ${k} oder ${xm(d)} = ${fmt(-k)}. Addiere jetzt ${fmtP(d)}.` : "")],
  };
}

// parabel-x-fehler ------------------------------------------------------------------

/** Korrekturschritt nur nach „falsch“ (Schritt 0, erste Lücke = Richtig/Falsch-Auswahl) */
const onlyIfWrong = (step: Step): Step => ({ ...step, showIf: { step: 0, gap: 0, equals: [1] } });

function xFehler(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES);
  if (level === 1) {
    const d = pick(rng, NZ6);
    const ok = coin(rng, 0.45);
    const claimed = ok ? d : -d;
    const eq = mj(`f(x) = ${vertexRhsTex(par(1, d))}`);
    const sketch = parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p: par(1, d, 0), label: "f" }], parWin(par(1, d, 0)), [{ at: [d, 0], label: "S" }]);
    const verdict = `(${xm(d)})² ist 0 für x = ${fmt(d)}: S(${fmt(d)} | 0) – die Angabe ist ${ok ? "richtig" : "falsch"}.`;
    return {
      steps: [
        st(`${who} gibt den Scheitel an. Stimmt das?`, [eq, text(`${who}: „Der Scheitel ist S(${fmt(claimed)} | 0).“ `, selM(RF, ok ? 0 : 1, [{ option: ok ? 1 : 0, message: "Setze die angegebene x-Koordinate ein: Wird die Klammer dort 0?" }]))],
          `In ${fml(vertexTex(par(1, d), "f(x)"))} wird die Klammer für welche x-Zahl 0? Vergleiche mit der Angabe von ${who}.`, verdict,
          [{ title: "Klammer = 0", text: `${xm(d)} = 0 für x = ${fmt(d)}.`, show: [sketch] }, wl("Urteil", ok ? "Die Angabe stimmt." : "Das Vorzeichen ist vertauscht.")]),
        onlyIfWrong(st("Gib den Scheitel richtig an.", [eq, ptM("S", nf(d, dMs(d)), nf(0, x0Ms(d)))], `Welche x-Zahl macht in ${fml(vertexTex(par(1, d), "f(x)"))} die Klammer 0?`, `S(${fmt(d)} | 0)`,
          [wl("Klammer = 0", `${xm(d)} = 0 für x = ${fmt(d)}.`), wl("Scheitel", `S(${fmt(d)} | 0)`)])),
      ],
    };
  }
  if (level === 2) {
    const d = pick(rng, NZ6);
    const ok = coin(rng, 0.45);
    const dir = (v: number) => (v > 0 ? "rechts" : "links");
    const claimedDir = ok ? dir(d) : dir(-d);
    const claim = text(`${who}: „Der Graph von ${fml(vertexTex(par(1, d), "y"))} ist die um ${Math.abs(d)} nach ${claimedDir} verschobene Normalparabel.“`);
    const sketch = parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p: par(1, d, 0), label: "f" }], parWin(par(1, d, 0)), [{ at: [d, 0], label: "S" }]);
    return {
      steps: [
        st(`Prüfe die Aussage von ${who}.`, [claim, text("Die Aussage ist ", selM(RF, ok ? 0 : 1, [{ option: ok ? 1 : 0, message: "Wo liegt der Scheitel? Dort wird die Klammer 0." }]), ".")],
          `In ${fml(vertexTex(par(1, d), "y"))} wird die Klammer für welche x-Zahl 0? Vergleiche mit der Aussage von ${who}.`, `Scheitel (${fmt(d)} | 0): um ${Math.abs(d)} nach ${dir(d)}. Die Aussage ist ${ok ? "richtig" : "falsch"}.`,
          [{ title: "Scheitel", text: `Die Klammer wird 0 für x = ${fmt(d)}.`, show: [sketch] }, wl("Richtung", `x = ${fmt(d)} liegt ${d > 0 ? "rechts" : "links"} vom Ursprung: um ${Math.abs(d)} nach ${dir(d)}.`)]),
        onlyIfWrong(st("Beschreibe die Verschiebung richtig.", [claim, text("Richtig ist: um ", nf(Math.abs(d), [mk(d, "Gib nur die Länge an – die Richtung wählst du dahinter.", undefined, "verschiebung.betrag")]), " nach ", selM(["links", "rechts"], d > 0 ? 1 : 0, [{ option: d > 0 ? 0 : 1, message: `(${xm(d)})² wird 0 für x = ${fmt(d)} – liegt das links oder rechts?`, why: "Die Klammer wird 0, wo der Scheitel liegt: (x − 2)² bei x = 2 (rechts), (x + 2)² bei x = −2 (links)." }]), ".")],
          `Welche x-Zahl macht in ${fml(vertexTex(par(1, d), "y"))} die Klammer 0?`, `Um ${Math.abs(d)} nach ${dir(d)}.`,
          [wl("Scheitel", `(${fmt(d)} | 0)`), wl("Richtung", `um ${Math.abs(d)} nach ${dir(d)}`)])),
      ],
    };
  }
  // Stufe 3: Verschiebung in x- und y-Richtung verwechselt
  const [d, e] = distinctPick(rng, NZ6, 2);
  const kind = randInt(rng, 0, 2);
  const p = kind === 0 ? par(1, d, e) : kind === 1 ? par(1, 0, e) : par(1, d, 0);
  const wrongS: [number, number] = kind === 0 ? [e, d] : kind === 1 ? [e, 0] : [0, -d];
  const ok = coin(rng, 0.45);
  const claimed: [number, number] = ok ? [p.d, p.e] : wrongS;
  const eq = mj(`f(x) = ${vertexRhsTex(p)}`);
  const sketch = parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p, label: "f" }], parWin(p), [{ at: [p.d, p.e], label: "S" }]);
  return {
    steps: [
      wr(st(`Prüfe die Angabe von ${who}.`, [eq, text(`${who}: „Der Scheitel ist S(${fmt(claimed[0])} | ${fmt(claimed[1])}).“ `, selM(RF, ok ? 0 : 1, [{ option: ok ? 1 : 0, message: "Bestimme den Scheitel selbst und vergleiche." }]))],
        `In ${fml(vertexTex(p, "f(x)"))} stehen mehrere Zahlen. Welche davon verschiebt den Graphen nach links oder rechts?`,
        `S(${fmt(p.d)} | ${fmt(p.e)}) – die Angabe ist ${ok ? "richtig" : "falsch"}.`,
        [wl("x-Richtung", p.d === 0 ? "Keine Klammer mit Verschiebung: x-Koordinate 0." : `Klammer 0 für x = ${fmt(p.d)}.`), wl("y-Richtung", p.e === 0 ? "Keine Zahl außen: y-Koordinate 0." : `Die Zahl außen ist ${fmt(p.e)}.`), { title: "Scheitel", text: `S(${fmt(p.d)} | ${fmt(p.e)})`, show: [sketch] }]),
        p.d === 0
          ? `In ${fml(vertexTex(p, "f(x)"))} wird vor dem Quadrat nichts addiert oder subtrahiert, also gibt es keine Verschiebung nach links oder rechts. Wohin verschiebt dann die Zahl außen?`
          : p.e === 0
            ? `Die Klammer wird 0 für x = ${fmt(p.d)}. Hinter der Klammer steht keine Zahl: Was heißt das für die y-Koordinate?`
            : `Die Klammer wird 0 für x = ${fmt(p.d)}. Welche Zahl steht außen, und welche Koordinate bestimmt sie?`),
      onlyIfWrong(st("Gib den Scheitel richtig an.", [eq, ptM("S", nf(p.d, [...dMs(p.d), ...(p.e !== 0 && p.e !== -p.d ? [mk(p.e, "x- und y-Koordinate vertauscht: Die Zahl in der Klammer verschiebt in x-Richtung.", "In (x − d)² + e steckt d in der Klammer (x-Richtung), e steht außen (y-Richtung).", "scheitel.xy-vertauscht")] : [])]),
        nf(p.e, [...eMs(p.e), ...(p.d !== 0 && p.d !== -p.e ? [mk(p.d, "x- und y-Koordinate vertauscht: Die Zahl außen verschiebt in y-Richtung.", "In (x − d)² + e steckt d in der Klammer (x-Richtung), e steht außen (y-Richtung).", "scheitel.xy-vertauscht")] : [])]))],
        p.d === 0 ? `In ${fml(vertexTex(p, "f(x)"))} steht keine Klammer mit x. Die Zahl außen verschiebt nur nach oben oder unten, also welche Koordinate?` : `Für welche x-Zahl wird in ${fml(vertexTex(p, "f(x)"))} die Klammer 0? Welche y-Zahl steht außen?`, `S(${fmt(p.d)} | ${fmt(p.e)})`,
        [wl("x-Koordinate", p.d === 0 ? "0" : `Klammer 0 für x = ${fmt(p.d)}`), wl("y-Koordinate", fmt(p.e))])),
    ],
  };
}

// ===========================================================================
// 3.4 Parabeln in Scheitelpunktform

const swapMs = (v: number, axis: "x" | "y"): Mistake[] => (v !== 0 ? [mk(v, axis === "x" ? "x- und y-Koordinate vertauscht: Die Zahl in der Klammer gehört zur x-Koordinate." : "x- und y-Koordinate vertauscht: Die Zahl außen gehört zur y-Koordinate.", "In a(x − d)² + e steckt d in der Klammer (x-Richtung), e steht außen (y-Richtung).", "scheitel.xy-vertauscht")] : []);
const sFields = (p: Par, name = "S") => ptM(name, nf(p.d, [...dMs(p.d), ...swapMs(p.e, "x")]), nf(p.e, [...eMs(p.e), ...swapMs(p.d, "y")]));
const FORM3 = ["gestreckt", "gestaucht", "weder gestreckt noch gestaucht"];
const formIdx = (a: number) => (Math.abs(a) > 1 ? 0 : Math.abs(a) < 1 ? 1 : 2);
const openSel = (a: number) => selM(OPEN, a > 0 ? 0 : 1, [{ option: a > 0 ? 1 : 0, message: "Entscheidend ist das Vorzeichen des Faktors vor der Klammer.", why: "a > 0: nach oben geöffnet; a < 0: nach unten geöffnet – d und e ändern daran nichts." }]);
const formSel = (a: number) => selM(FORM3, formIdx(a), [0, 1, 2].map((o) => ({ option: o, message: "Lass das Vorzeichen von a weg und vergleiche mit 1." })));

function scheitelAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ps = retry(() => { const s = [par(1, pick(rng, NZ6), pick(rng, NZ6)), par(1, pick(rng, NZ6), pick(rng, NZ6))]; return s[0].d !== s[1].d ? s : null; });
    const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
    return {
      steps: [st("Gib die Scheitelpunkte an.", [mj(vertexTex(ps[0], `${f}(x)`)), sFields(ps[0], "S_1"), mj(vertexTex(ps[1], `${g}(x)`)), sFields(ps[1], "S_2")],
        `In ${fml(vertexTex(ps[0], `${f}(x)`))}: Welche x-Zahl macht die Klammer 0? Welche Zahl steht außen?`, ps.map((p, i) => `S${"₁₂"[i]}(${fmt(p.d)} | ${fmt(p.e)})`).join("; "),
        [wl("x-Koordinate", ps.map((p) => `(x ${p.d > 0 ? "−" : "+"} ${fmt(Math.abs(p.d))}) ist 0 für x = ${fmt(p.d)}`).join("; ")), wl("y-Koordinate", ps.map((p) => `außen steht ${fmt(p.e)}`).join("; "))])],
    };
  }
  const f = pick(rng, FN.slice(0, 3));
  if (level === 2) {
    const p = par(pick(rng, [-2, -1, 2, 0.5, -0.5, 3, -3, 0.25]), pick(rng, NZ6), pick(rng, NZ6));
    return {
      steps: [st("Gib den Scheitel an und beschreibe die Form.", [mj(vertexTex(p, `${f}(x)`)), sFields(p), text("Die Parabel ist ", openSel(p.a), " und im Vergleich zur Normalparabel ", formSel(p.a), ".")],
        `In ${fml(vertexTex(p, `${f}(x)`))}: Welche x-Zahl macht die Klammer 0? Ist der Faktor vor der Klammer ohne Vorzeichen größer als 1?`,
        `S(${fmt(p.d)} | ${fmt(p.e)}); a = ${fmt(p.a)}: ${OPEN[p.a > 0 ? 0 : 1]}, ${FORM3[formIdx(p.a)]}`,
        [wl("Scheitel", `Klammer 0 für x = ${fmt(p.d)}, außen ${fmt(p.e)}: S(${fmt(p.d)} | ${fmt(p.e)}).`), wl("Form", `a = ${fmt(p.a)}: ${p.a > 0 ? "positiv → nach oben" : "negativ → nach unten"}; ohne Vorzeichen ${fmt(Math.abs(p.a))} → ${FORM3[formIdx(p.a)]}.`)])],
    };
  }
  // Stufe 3: ungewohnte Schreibweisen
  const kind = randInt(rng, 0, 2);
  const a = kind === 2 ? pick(rng, [-1, -0.5, -2, -3, -1]) : pick(rng, [-1, 0.5, -0.5, 2, -2, 1, 3]);
  const d = kind === 0 ? randInt(rng, 1, 6) : pick(rng, NZ6), e = pick(rng, NZ6);
  const aT = a === 1 ? "" : a === -1 ? "-" : texNum(a);
  const tex = kind === 0 ? `${aT}(${texNum(d)} - x)^2 ${e < 0 ? "-" : "+"} ${texNum(Math.abs(e))}`
    : kind === 1 ? `${texNum(e)} ${a < 0 ? "-" : "+"} ${Math.abs(a) === 1 ? "" : texNum(Math.abs(a))}${vertexRhsTex(par(1, d))}`
    : `${aT}(x ${d > 0 ? "-" : "+"} ${texNum(Math.abs(d))})^2 ${e < 0 ? "-" : "+"} ${texNum(Math.abs(e))}`;
  const p = par(a, d, e);
  const note = kind === 0 ? `(${fmt(d)} − x)² = (${xm(d)})².` : kind === 1 ? "Die Zahl ohne x steht hier vorne – sie ist trotzdem e." : `Das Minus vor der Klammer gehört zu a: a = ${fmt(a)}.`;
  return {
    steps: [st("Gib den Scheitel an und entscheide, wie die Parabel geöffnet ist.", [mj(`${f}(x) = ${tex}`), sFields(p), text("Die Parabel ist ", openSel(a), ".")],
      kind === 0 ? `Für welche x-Zahl wird (${fmt(d)} − x)² gleich 0? Dreh die Klammer dafür um.` : kind === 1 ? `In ${fml(`${f}(x) = ${tex}`)}: Welche Zahl steht ohne x? Sie ist der y-Wert des Scheitels.` : `In ${f}(x) = ${vertexRhsText(p)}: Steht vor der Klammer ein Minus, und wie groß ist der Faktor ohne Vorzeichen?`,
      `${note} → S(${fmt(d)} | ${fmt(e)}); ${OPEN[a > 0 ? 0 : 1]}`,
      [wl("Umschreiben", `${note} Also ${vertexText(p, `${f}(x)`)}.`), wl("Ablesen", `S(${fmt(d)} | ${fmt(e)}), a = ${fmt(a)} → ${OPEN[a > 0 ? 0 : 1]}.`)])],
  };
}

// scheitel-gleichung-aufstellen ------------------------------------------------------

function scheitelGleichung(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  if (level <= 2) {
    const a = level === 1 ? 1 : pick(rng, [1, -1, 0.5, -0.5, 2, -2]);
    const p = par(a, pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]));
    const c: CoordC = { t: "coord", xMin: -7, xMax: 7, yMin: -7, yMax: 7, graphs: [{ fn: pFn(p), label: f }] };
    const aPart: TexArg[] = level === 1 ? [] : [nf(a, [mk(-a, "Nach oben oder nach unten geöffnet?", undefined, "a.vorzeichen"), ...(Math.abs(a) !== 1 ? [mk(r6(4 * a), `Du hast bei 2 Einheiten abgelesen: Dort ist die Änderung 4 · a = ${fmt(r6(4 * a))} – teile noch durch 4.`, "Vom Scheitel 2 nach rechts ist die Höhenänderung 4 · a.", "a.vier"), mk(r6(1 / a), "Das ist der Kehrwert von a – lies bei 1 Einheit rechts vom Scheitel ab.", "Geh vom Scheitel 1 nach rechts: Die Höhenänderung ist $a$.", "a.kehrwert")] : [])])];
    return {
      steps: [st("Gib die Gleichung der Parabel in Scheitelpunktform an.", [c, mj(`${f}(x) = `, ...aPart, ...shiftFields(p.d), ...sgnParts(p.e, E_SIGN, swapMs(p.d, "y")))],
        level === 1 ? "Welcher Punkt ist der Scheitel im Graphen? Welche x-Zahl macht die Klammer dann 0?" : "Vom Scheitel 1 Einheit nach rechts: Wie viel ändert sich der y-Wert, und was folgt für a?",
        `S(${fmt(p.d)} | ${fmt(p.e)})${level === 2 ? `, a = ${fmt(a)}` : ""} → ${vertexText(p, `${f}(x)`)}`,
        [wl("Scheitel", `S(${fmt(p.d)} | ${fmt(p.e)})`), ...(level === 2 ? [wl("Faktor a", `Vom Scheitel 1 nach rechts ändert sich der Wert um ${fmt(a)}${Math.abs(a) < 1 ? ` (2 nach rechts: um ${fmt(4 * a)})` : ""}.`)] : []), wl("Einsetzen", vertexText(p, `${f}(x)`))])],
    };
  }
  const p = par(pick(rng, [0.5, -0.5, 2, -2, 3, -3, 0.25, -0.25, 1.5, -1.5]), pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), pick(rng, NZ6));
  const k = pick(rng, p.a === 0.25 || p.a === -0.25 ? [2, -2, 4] : [2, -2, 3, 1, -3]);
  const xP = p.d + k, yP = r6(p.e + p.a * k * k);
  const wrongA = r6((yP - p.e) / k);
  const mistakes: TermGap["mistakes"] = [
    { term: vertexAnswer(par(p.a, -p.d, p.e)), message: "Prüfe das Vorzeichen in der Klammer: Für x = d muss sie 0 werden.", why: "Bei S(d | e) steht (x − d) in der Klammer – bei negativem d also ein Plus.", code: "scheitel.vorzeichen-d" },
    { term: vertexAnswer(par(1, p.d, p.e)), message: "Der Faktor a fehlt – bestimme ihn mit dem Punkt P.", why: "Mit dem Scheitel allein ist nur die Lage bekannt; P legt die Streckung a fest.", code: "a.vergessen" },
    ...(Math.abs(k) !== 1 && wrongA !== p.a ? [{ term: vertexAnswer(par(wrongA, p.d, p.e)), message: `Die Klammer wird quadriert: Teile durch ${k * k}, nicht durch ${fmt(k)}.`, code: "a.nicht-quadriert" }] : []),
    { term: vertexAnswer(par(p.a, p.d, -p.e)), message: "Prüfe das Vorzeichen der Zahl außen: Sie ist die y-Koordinate des Scheitels.", code: "scheitel.vorzeichen-e" },
    ...(Number.isInteger(r6(yP / (k * k)) * 100) && r6(yP / (k * k)) !== p.a ? [{ term: vertexAnswer(par(r6(yP / (k * k)), p.d, p.e)), message: `Zieh vor dem Teilen erst e = ${fmt(p.e)} ab.`, code: "a.e-vergessen" }] : []),
    { term: vertexAnswer(par(-p.a, p.d, p.e)), message: "Prüfe das Vorzeichen von a: Liegt P über oder unter dem Scheitel?", code: "a.vorzeichen" },
  ];
  return {
    steps: [wr(st(`Die Parabel ${f} hat den Scheitel ${fml(`S(${texNum(p.d)} \\mid ${texNum(p.e)})`)} und geht durch ${fml(`P(${texNum(xP)} \\mid ${texNum(yP)})`)}. Gib ihre Gleichung in Scheitelpunktform an.`, [mj(`${f}(x) = `, termGap(vertexAnswer(p), { form: "vertex", mistakes }))],
      `Setz S(${fmt(p.d)} | ${fmt(p.e)}) in a(x − d)² + e ein. Wie weit liegt P mit x = ${fmt(xP)} vom Scheitel entfernt?`,
      `${fmt(yP)} = a · (${fmt(xP)} − ${fmtP(p.d)})² ${p.e < 0 ? "−" : "+"} ${fmt(Math.abs(p.e))} → a = ${fmt(p.a)}; ${vertexText(p, `${f}(x)`)}`,
      [wl("Scheitel einsetzen", `${f}(x) = a${vertexRhsText(par(1, p.d, p.e))}`), wl("P einsetzen", `${fmt(yP)} = a · ${fmtP(k)}² ${p.e < 0 ? "−" : "+"} ${fmt(Math.abs(p.e))} → ${fmt(r6(yP - p.e))} = a · ${k * k}`), wl("a berechnen", `a = ${fmt(r6(yP - p.e))} : ${k * k} = ${fmt(p.a)} → ${vertexText(p, `${f}(x)`)}`)]),
      `P einsetzen ergibt ${fmt(yP)} = a · ${fmtP(k)}² ${p.e < 0 ? "−" : "+"} ${fmt(Math.abs(p.e))}. ${p.e < 0 ? `Addiere ${fmt(Math.abs(p.e))}` : `Ziehe ${fmt(p.e)} ab`} und teile dann durch ${k * k}.`)],
  };
}

// scheitel-verschiebung-beschreiben ---------------------------------------------------

const LR = ["links", "rechts"];
const shiftText = (p: Par) => `um ${einh(Math.abs(p.d))} nach ${p.d > 0 ? "rechts" : "links"} und um ${einh(Math.abs(p.e))} nach ${p.e > 0 ? "oben" : "unten"}`;
function verschiebungBeschreiben(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const d = pick(rng, NZ6), e = pick(rng, NZ6);
  const lrSel = selM(LR, d > 0 ? 1 : 0, [{ option: d > 0 ? 0 : 1, message: `(${xm(d)})² wird 0 für x = ${fmt(d)} – liegt diese Stelle links oder rechts vom Ursprung?`, why: "Die Klammer wird beim Scheitel 0. Bei (x − 2)² ist das x = 2 (rechts), bei (x + 2)² ist es x = −2 (links).", code: "verschiebung.richtung-x" }]);
  const udSel = selM(UD, e > 0 ? 0 : 1, [{ option: e > 0 ? 1 : 0, message: "Die Zahl außen: plus heißt nach oben, minus heißt nach unten.", code: "verschiebung.richtung-y" }]);
  const shiftParts: Inline[] = ["um ", nf(Math.abs(d), [mk(d, "Gib hier nur die Länge an – die Richtung wählst du dahinter.", undefined, "verschiebung.betrag"), ...(Math.abs(e) !== Math.abs(d) ? [mk(Math.abs(e), "Die Zahl in der Klammer gehört zur Verschiebung nach links/rechts.", undefined, "verschiebung.xy")] : [])]), " nach ", lrSel,
    " und um ", nf(Math.abs(e), [mk(e, "Gib hier nur die Länge an – die Richtung wählst du dahinter.", undefined, "verschiebung.betrag"), ...(Math.abs(e) !== Math.abs(d) ? [mk(Math.abs(d), "Die Zahl außen gehört zur Verschiebung nach oben/unten.", undefined, "verschiebung.xy")] : [])]), " nach ", udSel];
  const sketch = (p: Par): Content => parSketch([{ p: par(1, 0, 0), dashed: true, color: "muted" }, { p, label: f }], parWin(p), [{ at: [p.d, p.e], label: "S" }]);
  if (level === 1) {
    const p = par(1, d, e);
    return {
      steps: [st("Beschreibe, wie der Graph aus der Normalparabel entsteht.", [mj(vertexTex(p, `${f}(x)`)), text("Die Normalparabel wird ", ...shiftParts, " verschoben.")],
        `Der Scheitel liegt bei (${fmt(d)} | ${fmt(e)}). In welche Richtung und wie weit ist er vom Ursprung weg?`, `S(${fmt(d)} | ${fmt(e)}): ${shiftText(p)}`,
        [wl("Scheitel", `S(${fmt(d)} | ${fmt(e)})`), { title: "Verschiebung", text: `Vom Ursprung zum Scheitel: ${shiftText(p)}.`, show: [sketch(p)] }])],
    };
  }
  if (level === 2) {
    const a = pick(rng, [2, 3, 0.5, 0.25, -2, -3, -0.5, -0.25, 4, 1.5]);
    const p = par(a, d, e);
    const SG = ["gestreckt", "gestaucht"];
    const MIR = ["an der x-Achse gespiegelt", "nicht gespiegelt"];
    return {
      steps: [st("Beschreibe, wie der Graph aus der Normalparabel entsteht.", [mj(vertexTex(p, `${f}(x)`)),
        text("Die Normalparabel wird mit dem Faktor ", nf(Math.abs(a), [mk(a, "Gib den Streckfaktor ohne Vorzeichen an – die Spiegelung wählst du extra.", undefined, "faktor.betrag"), ...(Math.abs(a) < 1 ? [mk(r6(1 / Math.abs(a)), "Der Faktor ist die Zahl vor der Klammer – nicht ihr Kehrwert.", undefined, "faktor.kehrwert")] : [])]), " ",
          selM(SG, Math.abs(a) > 1 ? 0 : 1, [{ option: Math.abs(a) > 1 ? 1 : 0, message: "Ist a (ohne Vorzeichen) größer oder kleiner als 1?" }]), " und ", selM(MIR, a < 0 ? 0 : 1, [{ option: a < 0 ? 1 : 0, message: "Ein Minus vor der Klammer spiegelt an der x-Achse." }]), ","),
        text("dann ", ...shiftParts, " verschoben."),
      ], `In ${fml(vertexTex(p, `${f}(x)`))}: Faktor ohne Vorzeichen größer oder kleiner als 1? Und spiegelt das Minus?`,
        `Faktor ${fmt(Math.abs(a))}: ${Math.abs(a) > 1 ? "gestreckt" : "gestaucht"}, ${a < 0 ? "gespiegelt" : "nicht gespiegelt"}; ${shiftText(p)}`,
        [wl("Form", `a = ${fmt(a)}: ohne Vorzeichen ${fmt(Math.abs(a))} → ${Math.abs(a) > 1 ? "gestreckt" : "gestaucht"}; ${a < 0 ? "Minus → an der x-Achse gespiegelt" : "kein Minus → nicht gespiegelt"}.`), { title: "Lage", text: `S(${fmt(d)} | ${fmt(e)}): ${shiftText(p)}.`, show: [sketch(p)] }])],
    };
  }
  const a = pick(rng, [2, 3, 0.5, -2, -3, -0.5, -1, 4, 0.25]);
  const p = par(a, d, e);
  const desc = `Die Normalparabel wird ${Math.abs(a) === 1 ? "" : `mit dem Faktor ${fmt(Math.abs(a))} ${Math.abs(a) > 1 ? "gestreckt" : "gestaucht"}${a < 0 ? " und " : ", "}`}${a < 0 ? "an der x-Achse gespiegelt, " : ""}dann ${shiftText(p)} verschoben.`;
  return {
    steps: [st("Gib die Gleichung der Parabel in Scheitelpunktform an.", [text(desc), mj(`${f}(x) = `, termGap(vertexAnswer(p), { form: "vertex", mistakes: [
      { term: vertexAnswer(par(a, -d, e)), message: "Prüfe das Vorzeichen in der Klammer.", why: `Nach ${d > 0 ? "rechts" : "links"} verschoben: Der Scheitel liegt bei x = ${fmt(d)}; dort muss die Klammer 0 werden.`, code: "scheitel.vorzeichen-d" },
      { term: vertexAnswer(par(a, d, -e)), message: "Prüfe das Vorzeichen der Zahl außen.", code: "scheitel.vorzeichen-e" },
      ...(a < 0 ? [{ term: vertexAnswer(par(-a, d, e)), message: "Die Spiegelung an der x-Achse fehlt: Dann ist a negativ.", code: "a.spiegelung" }] : []),
      { term: vertexAnswer(par(a, e, d)), message: "x- und y-Verschiebung vertauscht.", code: "scheitel.xy-vertauscht" },
    ].filter((m) => m.term !== vertexAnswer(p)) })) ],
      `Der Text nennt ${Math.abs(a) === 1 ? "keinen Streckfaktor" : `den Faktor ${fmt(Math.abs(a))}`} und ${einh(Math.abs(d))} nach ${d > 0 ? "rechts" : "links"}. Welche x-Zahl macht die Klammer 0?`,
      `a = ${fmt(a)}, S(${fmt(d)} | ${fmt(e)}) → ${vertexText(p, `${f}(x)`)}`,
      [wl("Faktor a", `${Math.abs(a) === 1 ? "Keine Streckung" : `Faktor ${fmt(Math.abs(a))}`}${a < 0 ? ", gespiegelt" : ""} → a = ${fmt(a)}`), { title: "Scheitel", text: `${shiftText(p)} → S(${fmt(d)} | ${fmt(e)})`, show: [sketch(p)] }, wl("Gleichung", vertexText(p, `${f}(x)`))])],
  };
}

// scheitel-parabel-einstellen ------------------------------------------------------

function parabelEinstellen(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const a = level === 1 ? 1 : level === 2 ? pick(rng, [-1, 2, -2]) : pick(rng, [-0.5, 0.5, -0.5]);
  const half = level === 3;
  const d = half ? pick(rng, [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, -2, 1, 3]) : pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
  const eRange = a > 0 ? [-5, -4, -3, -2, -1, 1, 2, 3, 4] : [-4, -3, -2, -1, 1, 2, 3, 4, 5];
  const e = half && Number.isInteger(d) ? pick(rng, [-2.5, -1.5, 1.5, 2.5, 3.5]) : pick(rng, eRange);
  const p = par(a, d, e);
  return {
    steps: [wr(st(`Zeichne die Parabel ${fml(vertexTex(p, `${f}(x)`))}.`, [{ t: "coord", xMin: -6, xMax: 6, yMin: -7, yMax: 7, draw: [drawPar(p, f, half ? { snap: 0.5 } : {})] }],
      half ? `Achte auf halbe Einheiten: Wo liegt der Scheitel von ${fml(vertexTex(p, `${f}(x)`))}? Wie weit geht es 1 Einheit rechts?` : `Wo liegt der Scheitel von ${fml(vertexTex(p, `${f}(x)`))}? Wie weit geht es 1 Einheit rechts davon hoch oder runter?`,
      `S(${fmt(d)} | ${fmt(e)}), P(${fmt(d + 1)} | ${fmt(r6(e + a))})`,
      [wl("Scheitel", `Klammer 0 für x = ${fmt(d)}, außen ${fmt(e)}: S(${fmt(d)} | ${fmt(e)}).`), wl("Formpunkt", `1 nach rechts: ${a > 0 ? "hoch" : "runter"} um ${fmt(Math.abs(a))} → P(${fmt(d + 1)} | ${fmt(r6(e + a))}).`)]),
      `Der Scheitel liegt bei (${fmt(d)} | ${fmt(e)}). Setz ihn ein und geh eine Einheit nach rechts.`)],
  };
}

// scheitel-skizzieren -------------------------------------------------------------

function scheitelSkizzieren(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const a = level === 1 ? 1 : level === 2 ? -1 : pick(rng, [0.5, 2, -0.5, -2]);
  const d = nzInt(rng, -3, 3);
  const e = retry(() => { const v = randInt(rng, -7, 7); return v - 0 !== 0 || d !== 0 ? (a > 0 ? (v >= -7 && v + 4 * a <= 7 ? v : null) : (v <= 7 && v + 4 * a >= -7 ? v : null)) : null; });
  const p = par(a, d, e);
  const ystep = Number.isInteger(a) ? 1 : 0.5;
  const pts: [string, Pt][] = [["S", [d, e]], ["A", [d + 1, e + a]], ["A′", [d - 1, e + a]], ["B", [d + 2, e + 4 * a]], ["B′", [d - 2, e + 4 * a]]];
  const extra = (label: string, at: Pt): { at: Pt; message: string; why?: string; code?: string }[] => {
    if (label === "S") return [{ at: [-d, e] as Pt, message: "Prüfe das Vorzeichen: Die Klammer wird beim Scheitel 0.", code: "scheitel.vorzeichen-d" }, { at: [e, d] as Pt, message: "x und y vertauscht.", code: "scheitel.xy-vertauscht" }].filter((m) => !(m.at[0] === d && m.at[1] === e));
    const k = label.startsWith("A") ? 1 : 2;
    const out = [{ at: [at[0], e - (at[1] - e)] as Pt, message: "Falsche Richtung: Bei a " + (a > 0 ? "> 0 geht es nach oben." : "< 0 geht es nach unten."), code: "skizze.richtung" }];
    if (k === 2) out.push({ at: [at[0], e + 2 * a] as Pt, message: "2 Einheiten neben dem Scheitel ändert sich der Wert um 4 · a (2² = 4), nicht um 2 · a.", why: "Der Abstand zum Scheitel wird quadriert: 2² · a = 4a.", code: "skizze.nicht-quadriert" } as never);
    if (label.endsWith("′")) out.push({ at: [2 * d - at[0], at[1]] as Pt, message: `${label} ist der Spiegelpunkt – er liegt links vom Scheitel.`, code: "skizze.seite" });
    else out.push({ at: [2 * d - at[0], at[1]] as Pt, message: `${label} liegt rechts vom Scheitel, der Spiegelpunkt links.`, code: "skizze.seite" });
    return out.filter((m) => !(m.at[0] === at[0] && m.at[1] === at[1]));
  };
  return {
    steps: [wr(st(`Skizziere ${fml(vertexTex(p, `${f}(x)`))}: Setze den Scheitel S, die Punkte A und B (1 bzw. 2 Einheiten rechts vom Scheitel) und ihre Spiegelpunkte A′ und B′.`, [
      { t: "coord", xMin: -7, xMax: 7, yMin: -8, yMax: 8, ...(ystep !== 1 ? { yStep: ystep, yLabelEvery: 2 } : { yLabelEvery: 2 }), place: pts.map(([label, at]) => ({ gap: "gridpoint" as const, label, answer: at, mistakes: extra(label, at).filter((m) => Math.abs(m.at[1]) <= 8 && Math.abs(m.at[0]) <= 7) })) }],
      `Von S(${fmt(d)} | ${fmt(e)}) aus: Wie weit geht es 1 Einheit rechts hoch oder runter? Und 2 Einheiten?`,
      pts.map(([l, at]) => ptT(l, at[0], at[1])).join(", "),
      [wl("Scheitel", ptT("S", d, e)), wl("Schrittmuster", `1 nach rechts: ${a > 0 ? "+" : "−"}${fmt(Math.abs(a))}; 2 nach rechts: ${a > 0 ? "+" : "−"}${fmt(Math.abs(4 * a))} ($2^2 \\cdot ${fmtP(a).replace(/−/g, "-")}$)`), wl("Spiegeln", `A′(${fmt(d - 1)} | ${fmt(e + a)}) und B′(${fmt(d - 2)} | ${fmt(e + 4 * a)}) liegen symmetrisch zur Achse x = ${fmt(d)}.`)]),
      `Vom Scheitel eine Einheit nach rechts und ${a > 0 ? "hoch" : "runter"} um ${fmt(Math.abs(a))}. Welche Koordinaten hat A, und welche hat B nach zwei Einheiten rechts?`)],
  };
}

// scheitel-graph-zuordnen ----------------------------------------------------------

function graphZuordnen(level: Level, rng: Rng): Draft {
  let ps: Par[];
  if (level === 1) ps = retry(() => { const s = Array.from({ length: 3 }, () => par(1, randInt(rng, -3, 3), randInt(rng, -3, 3))); return new Set(s.map((p) => `${p.d},${p.e}`)).size === 3 && s.every((p) => p.d !== 0 || p.e !== 0) ? s : null; });
  else if (level === 2) { const d = randInt(rng, -2, 2), e = randInt(rng, -2, 2); ps = distinctPick(rng, [1, -1, 2, 0.5, -0.5, -2], 4).map((a) => par(a, d, e)); }
  else { const a = pick(rng, [1, -1, 0.5, 2]); const d = randInt(rng, 1, 3), e = randInt(rng, 1, 3); ps = [par(a, d, e), par(a, -d, e), par(a, d, -e), par(a, -d, -e)]; }
  const n = ps.length;
  const order = shuffle(rng, ps.map((_, i) => i));
  const lefts = shuffle(rng, ps.map((_, i) => i));
  const W = { xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
  const mistakes = level === 3 ? lefts.map((i, li) => ({ left: li, right: order.indexOf(i ^ 1), message: "Die y-Lage passt – aber liegt der Scheitel links oder rechts?", why: "(x − d)² hat den Scheitel bei x = d, (x + d)² bei x = −d." })) : [];
  return {
    steps: [st("Ordne jeder Gleichung ihren Graphen zu.", [{ t: "match", left: lefts.map((i) => fml(vertexTex(ps[i], "y"))), right: LETTERS.slice(0, n), answer: lefts.map((i) => order.indexOf(i)), rightCards: order.map((i) => parCard([ps[i]], W)), ...(mistakes.length ? { mistakes } : {}) }],
      level === 1 ? `Welchen Scheitel hat $${vertexTex(ps[0], "y")}$? Suche ihn unter den Graphen.` : level === 2 ? `Alle Graphen haben den Scheitel S(${fmt(ps[0].d)} | ${fmt(ps[0].e)}). Wo ist a negativ, und wo ist er größer als 1?` : `Alle Scheitel liegen bei x = ±${fmt(ps[0].d)} und y = ±${fmt(ps[0].e)}. Worin unterscheiden sich die Gleichungen?`,
      lefts.map((i) => `${fml(vertexTex(ps[i], "y"))} → ${LETTERS[order.indexOf(i)]}`).join("; "),
      [wl("Scheitel", lefts.map((i) => `S(${fmt(ps[i].d)} | ${fmt(ps[i].e)})`).join("; ")), wl("Form", "Vorzeichen von a: Öffnung; je weiter a von 0 entfernt, desto schmaler.")])],
  };
}

// scheitel-extremum-nullstellen ------------------------------------------------------

function extremumNullstellen(level: Level, rng: Rng): Draft {
  const [f, g, h] = distinctPick(rng, FN, 3);
  if (level === 1) {
    const ps = [par(pick(rng, [1, 2, 0.5, 3]), pick(rng, NZ6), pick(rng, NZ6)), par(pick(rng, [-1, -2, -0.5, -3]), pick(rng, NZ6), pick(rng, NZ6))];
    if (coin(rng)) ps.reverse();
    const MM = ["Minimum", "Maximum"];
    const row = (p: Par, name: string) => text(`${name} hat ein `, selM(MM, p.a > 0 ? 0 : 1, [{ option: p.a > 0 ? 1 : 0, message: "Nach oben geöffnet → tiefster Punkt (Minimum); nach unten → höchster Punkt (Maximum).", why: "Der Scheitel ist der tiefste bzw. höchste Punkt – je nach Öffnung." }]), " mit dem Wert ",
      nf(p.e, [...eMs(p.e), ...(p.e !== p.d ? [mk(p.d, "Das ist die x-Stelle des Scheitels – gesucht ist der Funktionswert dort.", "Der Extremwert ist die y-Koordinate des Scheitels.", "extremum.stelle")] : [])]), ".");
    return {
      steps: [wr(st("Gib an, ob die Funktion ein Minimum oder ein Maximum hat, und nenne den kleinsten bzw. größten Funktionswert.", [mj(vertexTex(ps[0], `${f}(x)`)), row(ps[0], f), mj(vertexTex(ps[1], `${g}(x)`)), row(ps[1], g)],
        `Welchen y-Wert hat der Scheitel von ${fml(vertexTex(ps[0], `${f}(x)`))}? Zeigt die Parabel nach oben oder unten?`,
        ps.map((p, i) => `${[f, g][i]}: ${p.a > 0 ? "Minimum" : "Maximum"} ${fmt(p.e)}`).join("; "),
        [wl("Öffnung", ps.map((p, i) => `${[f, g][i]}: a = ${fmt(p.a)} → ${p.a > 0 ? "nach oben, Minimum" : "nach unten, Maximum"}`).join("; ")), wl("Wert", ps.map((p, i) => `${[f, g][i]}: S(${fmt(p.d)} | ${fmt(p.e)}) → ${fmt(p.e)}`).join("; "))]),
        `Bei ${f} steht ${ps[0].a > 0 ? "eine positive" : "eine negative"} Zahl vor x², die Parabel öffnet nach ${ps[0].a > 0 ? "oben" : "unten"}. Liegt der Scheitel dann oben oder unten?`)],
    };
  }
  if (level === 2) {
    const ps = retry(() => { const s = Array.from({ length: 3 }, () => par(pick(rng, [1, -1, 2, -2, 0.5, -0.5]), pick(rng, NZ6), pick(rng, [...NZ6, 0]))); return new Set(s.map(zeroCase)).size >= 2 ? s : null; });
    const NZ = ["keine", "eine", "zwei"];
    const cnt = (p: Par) => zerosOf(p).length;
    return {
      steps: [wr(st("Wie viele Nullstellen haben die Funktionen?", ps.flatMap((p, i) => [mj(vertexTex(p, `${[f, g, h][i]}(x)`)), text(`Anzahl der Nullstellen von ${[f, g, h][i]}: `, selM(NZ, cnt(p), [0, 1, 2].map((o) => ({ option: o, message: o === 1 ? "Genau eine Nullstelle gibt es nur, wenn der Scheitel auf der x-Achse liegt." : "Liegt der Scheitel über oder unter der x-Achse? Und wohin zeigen die Äste?", why: "Scheitel oberhalb + nach oben geöffnet (oder unterhalb + nach unten): keine; Scheitel auf der x-Achse: eine; sonst zwei." }))))]),
        `Der Scheitel von ${f}(x) liegt bei y = ${fmt(ps[0].e)}. Trifft die x-Achse damit 0, 1 oder 2 mal?`,
        ps.map((p, i) => `${[f, g, h][i]}: S(${fmt(p.d)} | ${fmt(p.e)}), ${p.a > 0 ? "nach oben" : "nach unten"} → ${NZ[cnt(p)]}`).join("; "),
        ps.map((p, i) => wl(`${[f, g, h][i]}`, `Scheitel ${p.e > 0 ? "oberhalb" : p.e < 0 ? "unterhalb" : "auf"} der x-Achse, ${p.a > 0 ? "nach oben" : "nach unten"} geöffnet → ${NZ[cnt(p)]} Nullstelle${cnt(p) === 1 ? "" : "n"}.`))),
        `Der Scheitel von ${f} liegt bei y = ${fmt(ps[0].e)}, die Parabel öffnet nach ${ps[0].a > 0 ? "oben" : "unten"}. Schneidet sie die x-Achse dann?`)],
    };
  }
  const p = par(pick(rng, [1, -1, 2, -2, 0.5, -0.5, 3]), pick(rng, NZ6), pick(rng, NZ6));
  const GL = ["≥", "≤"];
  const want = pick(rng, ["keine", "zwei", "keine", "zwei", "genau eine"] as const);
  const cond = want === "genau eine" ? "" : (want === "keine") === (p.a > 0) ? "x > 0" : "x < 0";
  const example = want === "genau eine" ? 0 : cond === "x > 0" ? pick(rng, [1, 2, 3, 5]) : pick(rng, [-1, -2, -3, -5]);
  const side = cond === "x > 0" ? "oberhalb" : "unterhalb";
  const wrongSide: Mistake[] = cond ? [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map((v) => mk(cond === "x > 0" ? -v : v, "Mit diesem e liegt der Scheitel auf der falschen Seite der x-Achse.", "e ist die y-Koordinate des Scheitels; die Öffnung entscheidet, auf welcher Seite er liegen muss.", "e.seite")) : [];
  return {
    steps: [
      wr(st("Gib den Wertebereich an.", [mj(vertexTex(p, `${f}(x)`)), text("W = { y | y ", selM(GL, p.a > 0 ? 0 : 1, [{ option: p.a > 0 ? 1 : 0, message: "Nach oben geöffnet: Alle Werte liegen auf oder über der Höhe des Scheitels – nach unten: auf oder darunter." }]), " ", nf(p.e, [...eMs(p.e), mk(p.d, "Das ist die x-Stelle des Scheitels – der Wertebereich hängt vom y-Wert ab.", undefined, "extremum.stelle")]), " }")],
        `Der Scheitel von ${f}(x) liegt bei y = ${p.e < 0 ? "minus " : ""}${Math.abs(p.e)}. Liegen alle Werte darüber oder darunter?`, `S(${fmt(p.d)} | ${fmt(p.e)}), ${p.a > 0 ? "nach oben" : "nach unten"} geöffnet: W = { y | y ${p.a > 0 ? "≥" : "≤"} ${fmt(p.e)} }`,
        [wl("Scheitel", `S(${fmt(p.d)} | ${fmt(p.e)})`), wl("Wertebereich", `${p.a > 0 ? "Nach oben geöffnet: alle y ab" : "Nach unten geöffnet: alle y bis"} ${fmt(p.e)}.`)]),
        `Bei ${f} ist a = ${fmt(p.a)}, die Parabel öffnet nach ${p.a > 0 ? "oben" : "unten"}. Alle Werte liegen also ${p.a > 0 ? "auf oder über" : "auf oder unter"} dem Scheitelwert.`),
      wr(st(`Wähle einen Wert für ¤e¤, sodass ¤${g}(x) = ${vertexRhsTex(par(p.a, p.d, 0))} + e¤ ${want === "genau eine" ? "genau eine Nullstelle" : `${want} Nullstellen`} hat.`, [mj(`${g}(x) = ${vertexRhsTex(par(p.a, p.d, 0))} + e`), mj("e = ", cond ? nf(example, [mk(0, "Mit e = 0 liegt der Scheitel auf der x-Achse – dann gibt es genau eine Nullstelle.", "Die Zahl e ist die y-Koordinate des Scheitels.", "e.null"), ...wrongSide], { accept: cond }) : nf(0, [], {}))],
        `Der Scheitel liegt bei x = ${fmt(p.d)}, nur e verschiebt ihn senkrecht. Wo muss er für ${want === "genau eine" ? "genau eine Nullstelle" : `${want} Nullstellen`} liegen?`,
        want === "genau eine" ? "Genau eine Nullstelle gibt es, wenn der Scheitel auf der x-Achse liegt: e = 0." : `Die Parabel ist ${p.a > 0 ? "nach oben" : "nach unten"} geöffnet: Für ${want} Nullstellen muss der Scheitel ${side} der x-Achse liegen, also e ${cond === "x > 0" ? "> 0" : "< 0"} (z. B. e = ${fmt(example)}).`,
        [wl("Öffnung", `a = ${fmt(p.a)}: ${p.a > 0 ? "nach oben" : "nach unten"} geöffnet.`), wl("Lage des Scheitels", want === "genau eine" ? "Für genau eine Nullstelle: Scheitel auf der x-Achse, also e = 0." : `Für ${want} Nullstellen: Scheitel ${side} der x-Achse, also e ${cond === "x > 0" ? "> 0" : "< 0"}.`)]),
        want === "genau eine" ? "" : `Die Parabel öffnet nach ${p.a > 0 ? "oben" : "unten"}. Für ${want} Nullstellen muss der Scheitel ${side} der x-Achse liegen, also e ${cond === "x > 0" ? "> 0" : "< 0"}.`),
    ],
  };
}

// ===========================================================================
// 3.5 Parabeln in allgemeiner und faktorisierter Form

const FORMS = ["allgemeine Form", "Scheitelpunktform", "faktorisierte Form"];
const formSelect = (k: number) => selM(FORMS, k, [
  { option: 0, message: "Allgemeine Form heißt: $ax^2 + bx + c$, ganz ohne Klammern." },
  { option: 1, message: "Scheitelpunktform heißt: a(x − d)² + e – eine quadrierte Klammer plus eine Zahl." },
  { option: 2, message: "Faktorisierte Form heißt: ein Produkt aus a und Klammern (x − x₁)(x − x₂)." },
]);
/** Gleichung einer Form als Text (eindeutig: allgemein mit b ≠ 0, Scheitel mit d ≠ 0, e ≠ 0) */
function formExample(rng: Rng, k: number, tricky: boolean): string {
  const a = pick(rng, tricky ? [1, -1, 2, -3, 0.5] : [1, 2, -1, 3, -2]);
  if (k === 0) { const B = pick(rng, NZ6), C = tricky && coin(rng) ? 0 : pick(rng, NZ6); return genRhsText({ A: a, B, C }); }
  if (k === 1) return vertexRhsText(par(a, pick(rng, NZ6), pick(rng, NZ6)));
  const [x1, x2] = distinctPick(rng, tricky ? [0, 0, -4, -3, -2, 1, 2, 3, 5] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], 2);
  return factRhsText(a, x1, x2);
}
function formErkennen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const kinds = level === 1 ? shuffle(rng, [0, 1, 2]) : shuffle(rng, [0, 1, 2, pick(rng, [0, 2])]);
    const eqs = retry(() => { const e = kinds.map((k) => formExample(rng, k, level === 2)); return new Set(e).size === e.length ? e : null; });
    return {
      steps: [st("In welcher Form sind die Funktionsgleichungen angegeben?", eqs.map((eq, i) => text(`${texOf(`y = ${eq}`)}: `, formSelect(kinds[i]))),
        `In ${texOf(`y = ${eqs[0]}`)}: Sind Klammern da? Wenn ja, welche Art?`,
        eqs.map((eq, i) => `${texOf(`y = ${eq}`)}: ${FORMS[kinds[i]]}`).join("; "),
        [wl("Merkmale", "Allgemein: $ax^2 + bx + c$ ohne Klammern · Scheitelpunktform: $a(x - d)^2 + e$ · faktorisiert: $a(x - x_1)(x - x_2)$."), wl("Zuordnen", eqs.map((eq, i) => `${texOf(eq)} → ${FORMS[kinds[i]]}`).join("; "))])],
    };
  }
  const a = pick(rng, [1, -1, 2, -2]);
  const [x1, x2] = retry(() => { const s = distinctPick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], 2).sort((p, q) => p - q); return (s[0] + s[1]) % 2 === 0 ? s : null; });
  const d = (x1 + x2) / 2, e = -a * ((x2 - x1) / 2) ** 2;
  const p = par(a, d, e), g = toGen(p);
  const f = pick(rng, FN.slice(0, 3));
  const props = shuffle(rng, [["den Scheitel", 1], ["die Nullstellen", 2], ["den Schnittpunkt mit der y-Achse", 0]] as const);
  return {
    steps: [
      st("Welche Form zeigt die Eigenschaft direkt?", props.map(([what, k]) => text(`Wo liest man ${what} direkt ab? `, formSelect(k))),
        "Scheitel und Nullstellen stecken in Klammern, der y-Achsenabschnitt in der Zahl bei x = 0. Welche Form zeigt was direkt?", "Scheitel: Scheitelpunktform; Nullstellen: faktorisierte Form; y-Achsenabschnitt: allgemeine Form (c).",
        [wl("Scheitelpunktform", "$a(x - d)^2 + e$ → Scheitel S(d | e)"), wl("Faktorisierte Form", "$a(x - x_1)(x - x_2)$ → Nullstellen x₁, x₂"), wl("Allgemeine Form", "$ax^2 + bx + c$ → f(0) = c")]),
      st(`Dieselbe Funktion ${f} in drei Formen: Lies Scheitel, Nullstellen und y-Achsenabschnitt ab.`, [
        mj(`${f}(x) = ${genRhsTex(g)}`), mj(`${f}(x) = ${vertexRhsTex(p)}`), mj(`${f}(x) = ${factRhsTex(a, x1, x2)}`),
        sFields(p), text("Nullstellen:"), { t: "solset", answer: [x1, x2], allLabel: false, mistakes: [-x1, -x2].filter((v) => v !== x1 && v !== x2).map((v) => ({ value: v, message: "Die Klammer (x − x₁) wird 0 für x = x₁ – achte auf das Vorzeichen." })) },
        text("y-Achsenabschnitt: ", nf(g.C, [mk(e, "Das ist der y-Wert des Scheitels – der y-Achsenabschnitt ist f(0).", "f(0) = c aus der allgemeinen Form.", "c.scheitel")]))],
        `Wo berührt ${factRhsTex(a, x1, x2)} die x-Achse, und welche Zahl steht in ${vertexRhsTex(p)} außen?`, `S(${fmt(d)} | ${fmt(e)}); Nullstellen ${fmt(x1)} und ${fmt(x2)}; y-Achsenabschnitt ${fmt(g.C)}`,
        [wl("Scheitel", `aus ${vertexText(p, `${f}(x)`)}: S(${fmt(d)} | ${fmt(e)})`), wl("Nullstellen", `aus ${f}(x) = ${factRhsText(a, x1, x2)}: x = ${fmt(x1)}, x = ${fmt(x2)}`), wl("y-Achsenabschnitt", `aus ${genText(g, `${f}(x)`)}: c = ${fmt(g.C)}`)]),
    ],
  };
}

// qfkt-ausmultiplizieren ------------------------------------------------------------

function genFields(g: Gen, lhs: string, ms: { A?: Mistake[]; B?: Mistake[]; C?: Mistake[] } = {}) {
  return mj(`${lhs} = `, ...(g.A === 1 ? [] : [nf(g.A, ms.A ?? [])]), "x^2", ...sgnParts(g.B, "Prüfe das Vorzeichen des x-Glieds.", ms.B ?? []), "x", ...sgnParts(g.C, "Prüfe das Vorzeichen der Zahl ohne x.", ms.C ?? []));
}
function ausmultiplizieren(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const useVertex = level === 1 || coin(rng);
  if (useVertex) {
    const a = level === 1 ? 1 : level === 2 ? pick(rng, [2, -1, 3, -2]) : pick(rng, [-0.5, 0.5, 1.5, -1.5]);
    const p = retry(() => { const q = par(a, pick(rng, level === 3 ? [-4, -3, -2, 2, 3, 4, 1, -1] : NZ6), pick(rng, NZ6)); return toGen(q).C !== 0 ? q : null; });
    const g = toGen(p);
    const ms = {
      A: [mk(-a, "Prüfe das Vorzeichen von a.", undefined, "a.vorzeichen")],
      B: [mk(r6(-a * p.d), "Das doppelte Produkt: (x − d)² = x² − 2dx + d².", "Bei der binomischen Formel steht in der Mitte 2 · x · d – der Faktor 2 fehlt.", "binom.mitte-halb"), mk(r6(2 * a * p.d), "Prüfe das Vorzeichen des mittleren Glieds.", undefined, "binom.vorzeichen"), mk(0, "Das mittlere Glied fehlt: (x − d)² ist nicht x² − d².", "(x − d)² = (x − d)(x − d) = x² − 2dx + d².", "binom.mitte-fehlt")],
      C: [mk(r6(-a * p.d * p.d + p.e), "Auch d² bekommt ein Plus: (−d)² ist positiv.", "In (x − d)² = x² − 2dx + d² ist das letzte Glied immer positiv.", "binom.quadrat-minus"), mk(r6(a * p.d * p.d), `Vergiss die Zahl ${fmt(p.e)} hinter der Klammer nicht.`, undefined, "e.vergessen"), ...(a !== 1 ? [mk(r6(p.d * p.d + p.e), `Multipliziere auch d² mit a = ${fmt(a)}.`, "Der Faktor a gilt für die ganze Klammer, also auch für d².", "a.nicht-verteilt")] : [])],
    };
    const d2 = r6(p.d * p.d);
    const retryQuadrat = [g.A, -g.A, Math.abs(g.B), Math.abs(g.C)].some((v) => r6(v) === d2)
      ? ""
      : a === 1
        ? `Das letzte Glied ist ${fmt(Math.abs(p.d))}² = ${fmt(d2)}. Das doppelte Produkt gehört ins mittlere Glied.`
        : `Das letzte Glied ist ${fmt(Math.abs(p.d))}² = ${fmt(d2)}. Multipliziere es jetzt mit dem Faktor vor der Klammer.`;
    return {
      steps: [wr(st("Multipliziere aus und gib die allgemeine Form an.", [mj(vertexTex(p, `${f}(x)`)), genFields(g, `${f}(x)`, ms)],
        a === 1 ? `In (${xm(p.d)})²: Was ergibt das doppelte Produkt 2 · x · ${fmt(Math.abs(p.d))}, und welches Vorzeichen bekommt es?` : `In ${fml(vertexTex(p, `${f}(x)`))}: Erst die Klammer quadrieren, dann mit dem Faktor davor malnehmen. Was ergibt ${fmtP(p.d)}²?`,
        `${vertexText(p, `${f}(x)`)} = ${a === 1 ? "" : a === -1 ? "−" : `${fmt(a)} · `}(${genRhsText({ A: 1, B: -2 * p.d, C: p.d * p.d })}) ${p.e < 0 ? "−" : "+"} ${fmt(Math.abs(p.e))} = ${genRhsText(g)}`,
        [wl("Binomische Formel", `(${xm(p.d)})² = ${genRhsText({ A: 1, B: -2 * p.d, C: p.d * p.d })}`),
          ...(a !== 1 ? [wl(a === -1 ? "Minus vor der Klammer" : `Mal ${fmt(a)}`, genRhsText({ A: a, B: r6(-2 * a * p.d), C: r6(a * p.d * p.d) }))] : []),
          wl("Zusammenfassen", `${genRhsText(g)}`)]),
        retryQuadrat)],
    };
  }
  const a = level === 2 ? 1 : pick(rng, [2, -2, 3, -1, 0.5, -3]);
  const [x1, x2] = retry(() => { const s2 = distinctPick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2); return s2[0] !== -s2[1] ? s2 : null; });
  const g: Gen = { A: a, B: r6(-a * (x1 + x2)), C: r6(a * x1 * x2) };
  const ms = {
    B: [mk(r6(a * (x1 + x2)), "Prüfe das Vorzeichen beim mittleren Glied.", "(x − x₁)(x − x₂) = x² − (x₁ + x₂)x + x₁ · x₂.", "klammer.vorzeichen"), mk(r6(-(x1 + x2)), `Multipliziere auch das mittlere Glied mit ${fmt(a)}.`, undefined, "a.nicht-verteilt")],
    C: [mk(r6(-a * x1 * x2), "Minus mal Minus: Prüfe das Vorzeichen des letzten Glieds.", undefined, "klammer.vorzeichen-c"), mk(r6(x1 * x2), `Multipliziere auch das letzte Glied mit ${fmt(a)}.`, undefined, "a.nicht-verteilt")],
  };
  const inner: Gen = { A: 1, B: -(x1 + x2), C: x1 * x2 };
  const sumX = r6(x1 + x2);
  const retryFakt = a === 1 || a === -1 || sumX === 0 || sumX === g.B || sumX === g.C || -a === g.B || -a === g.C
    ? "" : `Addiere zuerst ${fmt(x1)} + ${fmtP(x2)} = ${fmt(sumX)}. Multipliziere die Summe jetzt mit ${fmt(-a)}.`;
  return {
    steps: [wr(st("Multipliziere aus und gib die allgemeine Form an.", [mj(`${f}(x) = ${factRhsTex(a, x1, x2)}`), genFields(g, `${f}(x)`, ms)],
      a === 1 ? `In ${fml(factRhsTex(a, x1, x2))}: Welches Vorzeichen hat das mittlere Glied?` : `In ${fml(factRhsTex(a, x1, x2))}: Was ergibt ${fmtP(-x1)} + ${fmtP(-x2)} für das mittlere Glied, und was ergibt ${fmtP(x1)} · ${fmtP(x2)} für das letzte?`,
      `${f}(x) = ${a !== 1 ? `${fmt(a)} · (${genRhsText(inner)})` : genRhsText(inner)}${a !== 1 ? ` = ${genRhsText(g)}` : ""}`,
      [wl("Klammern ausmultiplizieren", `${factRhsText(1, x1, x2)} = x² ${-x1 < 0 ? "−" : "+"} ${Math.abs(x1) === 1 ? "" : fmt(Math.abs(x1))}x ${-x2 < 0 ? "−" : "+"} ${Math.abs(x2) === 1 ? "" : fmt(Math.abs(x2))}x ${x1 * x2 < 0 ? "−" : "+"} ${fmt(Math.abs(x1 * x2))} = ${genRhsText(inner)}`),
        wl(a === 1 ? "Ergebnis" : a === -1 ? "Minus vor der Klammer" : `Mal ${fmt(a)}`, genRhsText(g))]),
      retryFakt)],
  };
}

// qfkt-quadratische-ergaenzung ---------------------------------------------------------

function quadErgaenzung(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  if (level <= 2) {
    const h = level === 1 ? pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]) : pick(rng, [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5]);
    const b = 2 * h, q = r6(h * h);
    const c = level === 1 ? nzInt(rng, -9, 12) : pick(rng, [-3, -2, -1, 1, 2, 3, 5, 0.25, -0.75, 4.25]);
    if (r6(c - q) === 0) return quadErgaenzung(level, rng);
    const e = r6(c - q);
    const g: Gen = { A: 1, B: b, C: c };
    const qMs = [mk(b * b, "Erst halbieren, dann quadrieren.", "Die quadratische Ergänzung ist (b/2)², nicht b².", "qe.nicht-halbiert"), mk(Math.abs(h), "Die Hälfte von b muss noch quadriert werden.", undefined, "qe.nicht-quadriert"), mk(r6(b * b / 2), "(b/2)² ist nicht b²/2 – erst halbieren, dann quadrieren.", undefined, "qe.reihenfolge")];
    const chain = chainTexLines([
      { l: `${f}(x)`, r: genRhsTex(g) },
      { l: "", r: mj(`x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : texNum(Math.abs(b))}x + `, nf(q, qMs), " - ", nf(q, qMs), ` ${c < 0 ? "-" : "+"} ${texNum(Math.abs(c))}`) },
      { l: "", r: mj("(x ", selM(PM, h > 0 ? 0 : 1, [{ option: h > 0 ? 1 : 0, message: "In der Klammer steht dasselbe Vorzeichen wie vor bx.", why: "x² + 2hx + h² = (x + h)² – das Vorzeichen von b bleibt in der Klammer." }]), " ", nfU(Math.abs(h), [mk(Math.abs(b), "In die Klammer kommt die Hälfte von b.", undefined, "qe.nicht-halbiert"), mk(q, "In die Klammer kommt b/2 – nicht (b/2)².", undefined, "qe.quadrat-in-klammer")]), ")^2", ...sgnParts(e, "Prüfe das Vorzeichen der Zahl hinter der Klammer.", [mk(r6(c + q), "Die Ergänzung wurde addiert – also muss sie auch wieder abgezogen werden.", "Man addiert (b/2)² und zieht es sofort wieder ab – so ändert sich der Term nicht.", "qe.vorzeichen"), mk(c, `Vergiss nicht, ${fmt(q)} wieder abzuziehen.`, undefined, "qe.vergessen")])) },
    ]);
    return {
      steps: [st("Bringe die Funktionsgleichung mit quadratischer Ergänzung in die Scheitelpunktform.", [chain],
        `Vor x steht ${fmt(b)}. Was ergibt die Hälfte davon, und was ergibt sie quadriert?`,
        `(${fmt(b)} : 2)² = ${fmt(q)}; ${genText(g, `${f}(x)`)} = (x ${h > 0 ? "+" : "−"} ${fmt(Math.abs(h))})² ${e < 0 ? "−" : "+"} ${fmt(Math.abs(e))}`,
        [wl("Ergänzung", `b = ${fmt(b)}, b : 2 = ${fmt(h)}, ${fmtP(h)}² = ${fmt(q)}`), wl("Binom bilden", `${genRhsText({ A: 1, B: b, C: q })} = (x ${h > 0 ? "+" : "−"} ${fmt(Math.abs(h))})²`), wl("Rest zusammenfassen", `−${fmt(q)} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(e)} → S(${fmt(-h)} | ${fmt(e)})`)])],
    };
  }
  // Stufe 3: a ≠ 1 ausklammern
  const a = pick(rng, [2, -2, 3, -1, -3, 0.5]);
  const d = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), e = pick(rng, NZ6);
  const p = par(a, d, e), g = toGen(p);
  const pp = -2 * d, q = d * d;
  return {
    steps: [
      st("Klammere a aus den Gliedern mit x aus.", [mj(`${f}(x) = ${genRhsTex(g)}`), mj(`${f}(x) = `, nf(a, [mk(-a, "Klammere a mit Vorzeichen aus.", undefined, "a.vorzeichen")]), "\\left(x^2", ...sgnParts(pp, "Prüfe das Vorzeichen des x-Glieds in der Klammer.", [mk(g.B, `Teile auch b durch a = ${fmt(a)}.`, "Beim Ausklammern wird jedes Glied in der Klammer durch a geteilt.", "ausklammern.b"), mk(-pp, "Prüfe das Vorzeichen.", undefined, "ausklammern.vorzeichen")]), `x\\right) ${g.C < 0 ? "-" : "+"} ${texNum(Math.abs(g.C))}`)],
        `In ${fml(genRhsTex(g))}: Teile die Glieder mit x durch den Faktor vor x² (das ist a). Was bleibt für x² und für x?`, `${genText(g, `${f}(x)`)} = ${aTp(a)}(x² ${pp < 0 ? "−" : "+"} ${fmt(Math.abs(pp))}x) ${g.C < 0 ? "−" : "+"} ${fmt(Math.abs(g.C))}`,
        [wl("Ausklammern", `${genRhsText({ A: g.A, B: 0, C: 0 })} : ${fmtP(a)} = x², ${genRhsText({ A: 0, B: g.B, C: 0 })} : ${fmtP(a)} = ${genRhsText({ A: 0, B: pp, C: 0 })}`), wl("Ergebnis", `${aTp(a)}(x² ${pp < 0 ? "−" : "+"} ${fmt(Math.abs(pp))}x) ${g.C < 0 ? "−" : "+"} ${fmt(Math.abs(g.C))}`)]),
      st("Ergänze quadratisch und gib die Scheitelpunktform an.", [chainTexLines([
        { l: `${f}(x)`, r: `${aTx(a)}\\left(x^2 ${pp < 0 ? "-" : "+"} ${texNum(Math.abs(pp))}x\\right) ${g.C < 0 ? "-" : "+"} ${texNum(Math.abs(g.C))}` },
        { l: "", r: mj(`${aTx(a)}\\left(x^2 ${pp < 0 ? "-" : "+"} ${texNum(Math.abs(pp))}x + `, nf(q, [mk(pp * pp, "Erst halbieren, dann quadrieren.", undefined, "qe.nicht-halbiert")]), " - ", nf(q, [mk(pp * pp, "Erst halbieren, dann quadrieren.", undefined, "qe.nicht-halbiert")]), `\\right) ${g.C < 0 ? "-" : "+"} ${texNum(Math.abs(g.C))}`) },
        { l: "", r: mj(nf(a, [mk(1, "Der Faktor a bleibt vor der Klammer stehen.", undefined, "a.vergessen")]), "(x ", selM(PM, d < 0 ? 0 : 1, [{ option: d < 0 ? 1 : 0, message: "In der Klammer steht dasselbe Vorzeichen wie vor dem x-Glied." }]), " ", nfU(Math.abs(d), [mk(Math.abs(pp), "In die Klammer kommt die Hälfte.", undefined, "qe.nicht-halbiert")]), ")^2", ...sgnParts(e, "Prüfe das Vorzeichen der Zahl hinter der Klammer.", [mk(r6(g.C - q), `Die abgezogene ${fmt(q)} steht noch in der Klammer – es wird mit ${fmt(a)} multipliziert.`, "a(… − q) + c = a(…) − a · q + c.", "qe.a-vergessen"), mk(r6(g.C + a * q), "Die Ergänzung wird abgezogen, nicht addiert.", undefined, "qe.vorzeichen")])) },
      ])],
        `In der Klammer steht ${fmt(pp)} vor x: Was ist die Hälfte davon? Zieh ihr Quadrat gleich wieder ab.`,
        `${aTp(a)}((x ${d < 0 ? "+" : "−"} ${fmt(Math.abs(d))})² − ${fmt(q)}) ${g.C < 0 ? "−" : "+"} ${fmt(Math.abs(g.C))} = ${vertexRhsText(p)}`,
        [wl("Ergänzung", `(${fmt(pp)} : 2)² = ${fmt(q)}`), wl("Binom", `x² ${pp < 0 ? "−" : "+"} ${fmt(Math.abs(pp))}x + ${fmt(q)} = (x ${d < 0 ? "+" : "−"} ${fmt(Math.abs(d))})²`), wl("Klammer auflösen", `${fmt(a)} · (−${fmt(q)}) ${g.C < 0 ? "−" : "+"} ${fmt(Math.abs(g.C))} = ${fmt(e)} → ${vertexText(p, `${f}(x)`)}`)]),
    ],
  };
}
/** Umformungskette mit Lücken (Zeilen: l = r) */
function chainTexLines(lines: { l: string; r: TexArg }[]): Content {
  const parts: TexArg[] = ["\\begin{aligned}"];
  lines.forEach((line, i) => { parts.push(`${i ? " \\\\ " : ""}${line.l} &= `, line.r); });
  parts.push("\\end{aligned}");
  return { ...mj(...parts), align: "left" };
}

// qfkt-nullstellen-faktorisiert ----------------------------------------------------------

function nullstellenFakt(level: Level, rng: Rng): Draft {
  const [f, g] = distinctPick(rng, FN.slice(0, 4), 2);
  const fac = (z: number) => (z === 0 ? "x" : `(${xm(z)})`);
  const ls = (zs: number[], extra: { value: number; message: string }[] = [], facs: [number, string][] = []): Content => ({ t: "solset", answer: [...new Set(zs)], decimal: level === 3, mistakes: [...extra, ...zs.filter((z) => z !== 0 && !zs.includes(-z)).map((z) => { const name = facs.find(([v]) => v === z)?.[1]; return { value: -z, message: name ? `${name} wird 0 für x = ${fmt(z)} – dreh das Vorzeichen um.` : `Achte auf das Vorzeichen: x = ${fmt(z)} ist eine Nullstelle, x = ${fmt(-z)} nicht.`, why: "Satz vom Nullprodukt: Ein Faktor wird 0 – setz den Kandidaten zur Probe ein." }; })].filter((m, i, arr) => !zs.includes(m.value as number) && arr.findIndex((o) => o.value === m.value) === i) });
  if (level === 1) {
    const [p1, q1] = distinctPick(rng, [-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 9], 2);
    const [p2, q2] = distinctPick(rng, [-7, -5, -3, -2, -1, 1, 2, 3, 4, 5, 8], 2);
    return {
      steps: [st(`Gib die Nullstellen von ${f} und ${g} an.`, [mj(`${f}(x) = ${factRhsTex(1, p1, q1)}`), ls([p1, q1], [], [[p1, fac(p1)], [q1, fac(q1)]]), mj(`${g}(x) = ${factRhsTex(1, p2, q2)}`), ls([p2, q2], [], [[p2, fac(p2)], [q2, fac(q2)]])],
        `Ein Produkt ist 0, wenn ein Faktor 0 ist. Was muss für ${fac(p1)} gelten?`, `${f}: x = ${fmt(p1)} oder x = ${fmt(q1)}; ${g}: x = ${fmt(p2)} oder x = ${fmt(q2)}`,
        [wl("Satz vom Nullprodukt", "Das Produkt ist 0, wenn eine der Klammern 0 ist."), wl("Klammern = 0", `${f}: x = ${fmt(p1)}, x = ${fmt(q1)}; ${g}: x = ${fmt(p2)}, x = ${fmt(q2)}`)])],
    };
  }
  if (level === 2) {
    const a = pick(rng, [2, -2, 3, -1, 0.5, -3, 4]);
    const zero0 = coin(rng);
    const [p, q] = zero0 ? [0, pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5])] : distinctPick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3], 2);
    return {
      steps: [st(`Gib die Nullstellen von ${f} an.`, [mj(`${f}(x) = ${factRhsTex(a, p, q)}`), ls([p, q], [{ value: a, message: "Der Faktor a vor den Klammern ist keine Nullstelle – er ist nie 0." }], [[p, fac(p)], [q, fac(q)]])],
        `Für welches x wird ${fac(p)} gleich 0? Und ${fac(q)}?`, `x = ${fmt(p)} oder x = ${fmt(q)}`,
        [wl("Faktoren", `${fmt(a)} ist nie 0; ${p === 0 ? "x = 0 macht den Faktor x zu 0" : `${xm(p)} = 0 für x = ${fmt(p)}`}; ${xm(q)} = 0 für x = ${fmt(q)}.`), wl("Lösungsmenge", `L = {${[p, q].sort((m, n) => m - n).map(fmt).join("; ")}}`)])],
    };
  }
  const m = pick(rng, [2, 4, 5, 2]);
  const n = retry(() => { const v = nzInt(rng, -9, 9); return gcd(Math.abs(v), m) === 1 ? v : null; });
  const double = coin(rng, 0.2);
  const k = pick(rng, [-5, -4, -3, -2, 1, 2, 3, 4, 6]);
  if (double) {
    const z = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
    return {
      steps: [st(`Gib die Nullstellen von ${f} an.`, [mj(`${f}(x) = ${factRhsTex(pick(rng, [1, 2, -1, 3]), z, z)}`), ls([z], [], [[z, fac(z)]])],
        `Für welches x wird die Klammer ${fac(z)} gleich 0? Dann ist auch ihr Quadrat 0.`, `(${xm(z)})² = 0 → x = ${fmt(z)}`,
        [wl("Klammer = 0", `${xm(z)} = 0 → x = ${fmt(z)}`), wl("Eine Nullstelle", "Beide Faktoren sind gleich – es gibt nur eine Nullstelle.")])],
    };
  }
  const r = r6(n / m);
  return {
    steps: [st(`Gib die Nullstellen von ${f} an.`, [mj(`${f}(x) = (${m}x ${n < 0 ? "+" : "-"} ${Math.abs(n)})${vertexRhsTex(par(1, k)).replace("^2", "")}`), ls([r, k], [{ value: n, message: `Stell ${m}x ${n < 0 ? "+" : "−"} ${Math.abs(n)} = 0 ganz nach x um: Teile noch durch ${m}.` }, { value: r6(m / n), message: "Umgekehrt: x = Zahl : Faktor vor x." }], [[r, `(${m}x ${n < 0 ? "+" : "−"} ${Math.abs(n)})`], [k, fac(k)]])],
      `Für welches x wird ${m}x ${n < 0 ? "+" : "−"} ${Math.abs(n)} gleich 0? Und ${fac(k)}?`, `${m}x ${n < 0 ? "+" : "−"} ${Math.abs(n)} = 0 → x = ${fmt(r)}; x ${k > 0 ? "−" : "+"} ${Math.abs(k)} = 0 → x = ${fmt(k)}`,
      [wl("Erste Klammer", `${m}x ${n < 0 ? "+" : "−"} ${Math.abs(n)} = 0 → ${m}x = ${fmt(n)} → x = ${fmt(r)}`), wl("Zweite Klammer", `x ${k > 0 ? "−" : "+"} ${Math.abs(k)} = 0 → x = ${fmt(k)}`)])],
  };
}

// qfkt-faktorisiert-aufstellen -------------------------------------------------------------

function faktMistakes(a: number, x1: number, x2: number, kehrMsg = "Das ist der Kehrwert von a: Teile den y-Wert von P durch das Produkt der Klammern, nicht umgekehrt."): TermGap["mistakes"] {
  const out: NonNullable<TermGap["mistakes"]> = [];
  if (x1 !== -x2) out.push({ term: factAnswer(a, -x1, -x2), message: "Prüfe die Vorzeichen in den Klammern: Für x = x₁ muss (x − x₁) null werden.", why: "Zur Nullstelle 3 gehört (x − 3), zur Nullstelle −3 gehört (x + 3).", code: "fakt.vorzeichen" });
  if (a !== 1) out.push({ term: factAnswer(1, x1, x2), message: "Der Faktor a fehlt vor den Klammern.", why: "Die Nullstellen legen nur die Klammern fest; a bestimmt Öffnung und Streckung.", code: "fakt.a-fehlt" });
  if (a !== -1 && a !== 1) out.push({ term: factAnswer(-a, x1, x2), message: "Prüfe das Vorzeichen von a.", code: "a.vorzeichen" });
  if (a === -1) out.push({ term: factAnswer(1, x1, x2), message: "Die Parabel ist nach unten geöffnet – a ist negativ.", code: "a.vorzeichen" });
  if (Math.abs(a) !== 1 && Number.isInteger(r6(100 / a))) out.push({ term: factAnswer(r6(1 / a), x1, x2), message: kehrMsg, code: "a.kehrwert" });
  return out;
}
function faktAufstellen(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const [x1, x2] = distinctPick(rng, level === 2 ? [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] : [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 7], 2).sort((p, q) => p - q);
  const gap = (a: number, kehrMsg?: string) => mj(`${f}(x) = `, termGap(factAnswer(a, x1, x2), { form: "linear-factors", mistakes: faktMistakes(a, x1, x2, kehrMsg) }));
  if (level === 1) {
    const a = pick(rng, [2, 3, -1, -2, 0.5, 4, -3, 1]);
    return {
      steps: [st(`Die Funktion ${f} hat die Nullstellen ${fmt(x1)} und ${fmt(x2)} und den Faktor ¤a = ${texNum(a)}¤. Gib ${f} in faktorisierter Form an.`, [gap(a, "Das ist der Kehrwert von a: a steht in der Angabe – übernimm es direkt vor die Klammern.")],
        `Zur Nullstelle ${fmt(x1)} gehört ${x1 === 0 ? "der Faktor x" : `die Klammer (x ${x1 > 0 ? "−" : "+"} ${fmt(Math.abs(x1))})`}. Wie lautet sie für ${fmt(x2)}?`, `${f}(x) = ${factRhsText(a, x1, x2)}`,
        [wl("Klammern", `Nullstelle ${fmt(x1)} → ${x1 === 0 ? "x" : `(x ${x1 > 0 ? "−" : "+"} ${Math.abs(x1)})`}; Nullstelle ${fmt(x2)} → ${x2 === 0 ? "x" : `(x ${x2 > 0 ? "−" : "+"} ${Math.abs(x2)})`}`), wl("Faktor", `Der Faktor $a = ${fmt(a).replace(/−/g, "-")}$ steht davor: ${texOf(factRhsText(a, x1, x2))}`)])],
    };
  }
  if (level === 2) {
    const a = pick(rng, [1, -1]);
    const d = (x1 + x2) / 2, e = -a * ((x2 - x1) / 2) ** 2;
    const lim = Math.max(3, Math.ceil(Math.abs(e)) + 1);
    const c: CoordC = { t: "coord", xMin: -7, xMax: 7, yMin: a > 0 ? -Math.min(lim, 12) : -5, yMax: a > 0 ? 5 : Math.min(lim, 12), graphs: [{ fn: pFn(par(a, d, e)), label: f }] };
    return {
      steps: [st(`Der Graph von ${f} ist eine verschobene${a > 0 ? " Normalparabel" : ", an der x-Achse gespiegelte Normalparabel"}. Gib ${f} in faktorisierter Form an.`, [c, gap(a)],
        `Bei wie vielen x-Werten ist ${f}(x) = 0? Welche Klammern ergeben sich daraus?`, `Nullstellen ${fmt(x1)} und ${fmt(x2)}, a = ${fmt(a)}: ${f}(x) = ${factRhsText(a, x1, x2)}`,
        [wl("Nullstellen ablesen", `Die Parabel schneidet die x-Achse bei ${fmt(x1)} und ${fmt(x2)}.`), wl("Öffnung", `${a > 0 ? "Nach oben geöffnet: a = 1" : "Nach unten geöffnet: a = −1"}.`), wl("Gleichung", `${f}(x) = ${factRhsText(a, x1, x2)}`)])],
    };
  }
  const a = pick(rng, [0.5, -0.5, 2, -2, 3, -1, -3]);
  const xP = retry(() => { const v = randInt(rng, -4, 6); return v !== x1 && v !== x2 && Math.abs(a * (v - x1) * (v - x2)) <= 40 ? v : null; });
  const yP = r6(a * (xP - x1) * (xP - x2));
  return {
    steps: [wr(st(`Die Funktion ${f} hat die Nullstellen ${fmt(x1)} und ${fmt(x2)} und geht durch P(${fmt(xP)} | ${fmt(yP)}). Gib ${f} in faktorisierter Form an.`, [gap(a)],
      `Setz P(${fmt(xP)} | ${fmt(yP)}) in a${x1 === 0 ? "x" : `(x ${x1 > 0 ? "−" : "+"} ${fmt(Math.abs(x1))})`}${x2 === 0 ? "x" : `(x ${x2 > 0 ? "−" : "+"} ${fmt(Math.abs(x2))})`} ein. Was folgt für a?`,
      `${fmt(yP)} = a · ${fmtP(xP - x1)} · ${fmtP(xP - x2)} = a · ${fmtP((xP - x1) * (xP - x2))} → a = ${fmt(a)}; ${f}(x) = ${factRhsText(a, x1, x2)}`,
      [wl("Ansatz", `${f}(x) = a${factRhsText(1, x1, x2)}`), wl("P einsetzen", `${fmt(yP)} = a · (${fmt(xP)} − ${fmtP(x1)}) · (${fmt(xP)} − ${fmtP(x2)}) = a · ${fmtP((xP - x1) * (xP - x2))}`), wl("a berechnen", `a = ${fmt(yP)} : ${fmtP((xP - x1) * (xP - x2))} = ${fmt(a)}`)]),
      Math.abs((xP - x1) * (xP - x2)) === 1 ? "" : `P einsetzen ergibt ${fmt(yP)} = a · ${fmtP((xP - x1) * (xP - x2))}. Teile jetzt durch ${fmtP((xP - x1) * (xP - x2))}.`)],
  };
}

// qfkt-scheitel-aus-nullstellen --------------------------------------------------------------

function scheitelAusNullstellen(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  const a = level === 1 ? pick(rng, [1, -1, 2, -2, 0.5, 3]) : level === 2 ? pick(rng, [1, -1]) : pick(rng, [2, -2, 3, -0.5, 0.5, -3]);
  const [x1, x2] = level === 1 ? (() => { const k = randInt(rng, 1, 6), m = pick(rng, [0, 0, -3, -2, -1, 1, 2, 3]); return [m - k, m + k]; })()
    : retry(() => { const s = distinctPick(rng, [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2).sort((p, q) => p - q); return level === 3 && (s[0] + s[1]) % 2 !== 0 ? null : s; });
  const xs = r6((x1 + x2) / 2);
  const ys = r6(a * (xs - x1) * (xs - x2));
  const p = par(a, xs, ys);
  const xsMs = [mk(r6((x2 - x1) / 2), "Du hast den halben Abstand berechnet – gesucht ist die Mitte: (x₁ + x₂) : 2.", "Die Mitte zweier Zahlen ist ihr Mittelwert.", "mitte.abstand"), mk(r6(-xs), "Prüfe das Vorzeichen.", undefined, "mitte.vorzeichen")];
  const ysMs = [mk(r6(-ys), "Prüfe die Vorzeichen beim Einsetzen.", undefined, "einsetzen.vorzeichen"), ...(a !== 1 ? [mk(r6(ys / a), `Multipliziere noch mit a = ${fmt(a)}.`, "Beim Einsetzen gehört der Faktor a dazu.", "einsetzen.a-vergessen")] : [])];
  const content: Content[] = [mj(`${f}(x) = ${factRhsTex(a, x1, x2)}`)];
  if (level === 1) content.push(mj("x_s = ", nf(xs, xsMs)), mj(`y_s = ${f}(x_s) = `, nf(ys, ysMs)));
  else content.push(ptM("S", nf(xs, xsMs), nf(ys, ysMs)));
  const sumHint = r6(x1 + x2);
  const retrySum = sumHint !== 0 && sumHint !== xs && sumHint !== ys;
  const steps: Step[] = [wr(st(level === 1 ? `Bestimme die x-Koordinate des Scheitels als Mitte der Nullstellen und dann seine y-Koordinate.` : "Bestimme den Scheitel aus den Nullstellen.", content,
    `Zwischen ${fmt(x1)} und ${fmt(x2)} liegt die Mitte bei welchem x? Setz diese Stelle in ${f} ein.`,
    `xₛ = (${fmt(x1)} + ${fmtP(x2)}) : 2 = ${fmt(xs)}; ${f}(${fmt(xs)}) = ${fmt(ys)} → S(${fmt(xs)} | ${fmt(ys)})`,
    [wl("Nullstellen", `x₁ = ${fmt(x1)}, x₂ = ${fmt(x2)}`), wl("Mitte", `xₛ = (${fmt(x1)} + ${fmtP(x2)}) : 2 = ${fmt(xs)}`), wl("Einsetzen", `${f}(${fmt(xs)}) = ${a !== 1 ? `${fmt(a)} · ` : ""}${fmtP(r6(xs - x1))} · ${fmtP(r6(xs - x2))} = ${fmt(ys)}`)]),
    retrySum ? `Addiere zuerst ${fmt(x1)} + ${fmtP(x2)} = ${fmt(sumHint)}. Halbiere das jetzt für die x-Koordinate des Scheitels.` : "")];
  if (level === 3) steps.push(st(`Gib ${f} in Scheitelpunktform an.`, [mj(`${f}(x) = ${factRhsTex(a, x1, x2)}`), mj(`${f}(x) = `, termGap(vertexAnswer(p), { form: "vertex", mistakes: [
    { term: vertexAnswer(par(a, -xs, ys)), message: "Prüfe das Vorzeichen in der Klammer.", code: "scheitel.vorzeichen-d" },
    { term: vertexAnswer(par(1, xs, ys)), message: "Der Faktor a bleibt derselbe wie in der faktorisierten Form.", code: "a.vergessen" },
    { term: vertexAnswer(par(a, xs, -ys)), message: "Prüfe das Vorzeichen der Zahl hinter der Klammer: Sie ist die y-Koordinate des Scheitels.", code: "scheitel.vorzeichen-e" },
    { term: vertexAnswer(par(-a, xs, ys)), message: "Prüfe das Vorzeichen des Faktors vor der Klammer.", code: "a.vorzeichen" },
  ] }))], `a bleibt gleich. Wo liegt die Mitte zwischen ${fmt(x1)} und ${fmt(x2)}, und welcher y-Wert gehört dazu?`, vertexText(p, `${f}(x)`),
    [wl("Faktor", `a = ${fmt(a)} (wie in der faktorisierten Form)`), wl("Scheitel einsetzen", vertexText(p, `${f}(x)`))]));
  return { steps };
}

// qfkt-formen-wechseln --------------------------------------------------------------------

function formenWechseln(level: Level, rng: Rng): Draft {
  const a = pick(rng, level === 1 ? [1, 1, -1, 2, -2, 3] : [1, -1, 2, -2, 0.5]);
  const [x1, x2] = retry(() => { const s = distinctPick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2).sort((p, q) => p - q); return level === 1 || (s[0] + s[1]) % 2 === 0 ? s : null; });
  const d = r6((x1 + x2) / 2), e = r6(-a * ((x2 - x1) / 2) ** 2);
  const p = par(a, d, e), g = toGen(p);
  const f = pick(rng, FN.slice(0, 3));
  const gGap = termGap(genAnswer(g), { form: "combined", mistakes: [{ term: genAnswer({ A: g.A, B: -g.B, C: g.C }), message: "Prüfe das Vorzeichen des x-Glieds.", code: "klammer.vorzeichen" }, ...(a !== 1 ? [{ term: genAnswer({ A: 1, B: -(x1 + x2), C: x1 * x2 }), message: `Multipliziere noch mit a = ${fmt(a)}.`, code: "a.nicht-verteilt" }] : [])] });
  const vGap = termGap(vertexAnswer(p), { form: "vertex", mistakes: [{ term: vertexAnswer(par(a, -d, e)), message: "Prüfe das Vorzeichen in der Klammer.", code: "scheitel.vorzeichen-d" }, { term: vertexAnswer(par(a, d, -e)), message: "Prüfe das Vorzeichen der Zahl hinter der Klammer.", code: "scheitel.vorzeichen-e" }, ...(a !== 1 ? [{ term: vertexAnswer(par(a, d, r6(g.C - d * d))), message: `Beim Auflösen der Klammer wird die abgezogene Ergänzung ${fmt(r6(d * d))} noch mit a = ${fmt(a)} multipliziert.`, code: "qe.a-vergessen" }] : []), ...(a !== 1 ? [{ term: vertexAnswer(par(1, d, e)), message: "Der Faktor a fehlt.", code: "a.vergessen" }] : [])] });
  const fGap = termGap(factAnswer(a, x1, x2), { form: "linear-factors", mistakes: faktMistakes(a, x1, x2, "Das ist der Kehrwert von a: Der Faktor a bleibt in allen drei Formen gleich – übernimm ihn.") });
  const head: Inline[][] = level === 1 ? [["faktorisierte Form"], ["allgemeine Form"]] : level === 2 ? [["faktorisierte Form"], ["Scheitelpunktform"]] : [["allgemeine Form"], ["Scheitelpunktform"], ["faktorisierte Form"]];
  const row: Inline[][] = level === 1 ? [[fml(factRhsTex(a, x1, x2))], [gGap]] : level === 2 ? [[fml(factRhsTex(a, x1, x2))], [vGap]] : [[fml(genRhsTex(g))], [vGap], [fGap]];
  const hint = level === 1 ? a === 1 ? `In ${fml(factRhsTex(a, x1, x2))}: Welches Vorzeichen bekommt das mittlere Glied?` : `In ${fml(factRhsTex(a, x1, x2))}: Multipliziere erst die Klammern, dann mit dem Faktor davor.` : level === 2 ? `Die Nullstellen sind ${fmt(x1)} und ${fmt(x2)}. Wo liegt die Mitte, und welchen y-Wert hat der Scheitel?` : a === 1 ? `In ${fml(genRhsTex(g))}: Welche Zahl musst du zu ${fml(genRhsTex({ A: 1, B: g.B, C: 0 }))} ergänzen, damit ein Quadrat entsteht?` : `In ${fml(genRhsTex(g))}: Klammere ${fmt(a)} aus den beiden x-Gliedern aus. Was ergibt dann in der Klammer die quadratische Ergänzung?`;
  const chain = level === 3 ? `${genRhsTex(g)} = ${vertexRhsTex(p)} = ${factRhsTex(a, x1, x2)}` : `${factRhsTex(a, x1, x2)} = ${level === 1 ? genRhsTex(g) : vertexRhsTex(p)}`;
  return {
    steps: [wr(st(`Gib die Funktion ${f} in ${level === 3 ? "den beiden anderen Formen" : "der anderen Form"} an.`, [tbl(head, [row], false)], hint,
      fml(`${f}(x) = ${chain}`),
      level === 1
        ? [wl("Ausmultiplizieren", fml(`${factRhsTex(1, x1, x2)} = ${genRhsTex({ A: 1, B: -(x1 + x2), C: x1 * x2 })}`)), wl(a !== 1 ? `Mal ${fmt(a)}` : "Ergebnis", fml(genRhsTex(g)))]
        : level === 2
          ? [wl("Scheitel", `Mitte der Nullstellen: ${fml(`d = (${texNum(x1)} ${x2 < 0 ? "-" : "+"} ${texNum(Math.abs(x2))}) : 2 = ${texNum(d)}`)}; e = ${fml(`${f}(${texNum(d)}) = ${texNum(e)}`)}`), wl("Scheitelpunktform", fml(vertexRhsTex(p)))]
          : [wl("Quadratische Ergänzung", fml(`${genRhsTex(g)} = ${vertexRhsTex(par(a, d, 0))} ${e < 0 ? "-" : "+"} ${texNum(Math.abs(e))}`)), wl("Nullstellen", `${fml(`${vertexRhsTex(p)} = 0 \\to ${vertexRhsTex(par(1, d, 0))} = ${texNum(r6(-e / a))}`)} → x = ${fmt(x1)} oder x = ${fmt(x2)}`), wl("Faktorisiert", fml(factRhsTex(a, x1, x2)))]),
      level === 1
        ? Math.abs(a) === 1 ? "" : `Addiere zuerst ${fmt(x1)} + ${fmtP(x2)} = ${fmt(r6(x1 + x2))}. Multipliziere die Summe jetzt mit ${fmt(-a)}.`
        : level === 3
          ? `${a === 1 ? "Betrachte" : "Nach dem Ausklammern steht in der Klammer"} ${fml(genRhsTex({ A: 1, B: r6(g.B / a), C: 0 }))}. Halbiere die Zahl vor x und quadriere sie, das ist die Ergänzung.`
          : `Die Mitte ist (${fmt(x1)} + ${fmtP(x2)}) : 2 = ${fmt(d)}. Setz ${fmt(d)} in ${f} ein.`)],
  };
}

// qfkt-parameter-deuten ------------------------------------------------------------------

function parameterDeuten(level: Level, rng: Rng): Draft {
  const W = { xMin: -5, xMax: 5, yMin: -6, yMax: 6 };
  if (level <= 2) {
    const B = pick(rng, [-2, 0, 2, -1, 1]);
    const gens: Gen[] = level === 1
      ? distinctPick(rng, [-4, -3, -2, -1, 0, 1, 2, 3], 3).map((C) => ({ A: 1, B, C }))
      : (() => { const [c1, c2] = distinctPick(rng, [-3, -2, -1, 1, 2, 3], 2); return [{ A: 1, B, C: c1 }, { A: 1, B, C: c2 }, { A: -1, B, C: c1 }, { A: -1, B, C: c2 }]; })();
    const n = gens.length;
    const order = shuffle(rng, gens.map((_, i) => i)), lefts = shuffle(rng, gens.map((_, i) => i));
    return {
      steps: [st("Ordne jeder Gleichung ihren Graphen zu.", [{ t: "match", left: lefts.map((i) => fml(genTex(gens[i], "y"))), right: LETTERS.slice(0, n), answer: lefts.map((i) => order.indexOf(i)), rightCards: order.map((i) => ({ t: "coord" as const, ...W, graphs: [{ fn: genFn(gens[i]) }] })) }],
        level === 1 ? `In ${fml(genTex(gens[0], "y"))}: Wo schneidet der Graph die y-Achse?` : `In ${fml(genTex(gens[0], "y"))}: Ist a positiv oder negativ, und wo liegt der y-Achsenabschnitt?`,
        lefts.map((i) => `${fml(genTex(gens[i], "y"))} → ${LETTERS[order.indexOf(i)]}`).join("; "),
        [wl("y-Achsenabschnitt", "f(0) = c: Der Graph schneidet die y-Achse bei (0 | c)."), ...(level === 2 ? [wl("Öffnung", "a > 0: nach oben, a < 0: nach unten.")] : []), wl("Zuordnen", lefts.map((i) => `c = ${fmt(gens[i].C)}${level === 2 ? `, a = ${fmt(gens[i].A)}` : ""}`).join("; "))])],
    };
  }
  const p = retry(() => { const q = par(pick(rng, [1, -1, 0.5, -0.5, 2, -2]), pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4])); const g0 = toGen(q); return g0.C !== 0 && Math.abs(g0.C) <= 5 ? q : null; });
  const g = toGen(p);
  const S3 = ["> 0", "< 0", "= 0"];
  const sgnIdx = (v: number) => (v > 0 ? 0 : v < 0 ? 1 : 2);
  return {
    steps: [st("Die Parabel gehört zu $f(x) = ax^2 + bx + c$. Bestimme die Vorzeichen von a, b und c.", [{ t: "coord", ...W, graphs: [{ fn: pFn(p), label: "f" }] },
      text("a ", selM(S3.slice(0, 2), sgnIdx(g.A), [{ option: sgnIdx(g.A) === 0 ? 1 : 0, message: "Nach oben geöffnet heißt a > 0, nach unten a < 0." }])),
      text("c ", selM(S3, sgnIdx(g.C), [0, 1, 2].map((o) => ({ option: o, message: "c ist der Funktionswert bei x = 0 – wo schneidet der Graph die y-Achse?" })))),
      text("b ", selM(S3, sgnIdx(g.B), [0, 1, 2].map((o) => ({ option: o, message: "Der Scheitel liegt bei x = −b : (2a). Aus seiner Lage und dem Vorzeichen von a folgt das Vorzeichen von b.", why: "xₛ = −b : (2a). Liegt der Scheitel rechts (xₛ > 0) und ist a > 0, dann ist b < 0 – bei a < 0 umgekehrt." })))),
    ], "Die Öffnung liest du an a ab. Liegt der Scheitel links oder rechts von x = 0, und was folgt daraus für b?",
      `a ${S3[sgnIdx(g.A)]}, c ${S3[sgnIdx(g.C)]}, b ${S3[sgnIdx(g.B)]}`,
      [wl("a", `${p.a > 0 ? "Nach oben geöffnet: a > 0" : "Nach unten geöffnet: a < 0"}.`), wl("c", `Der Graph schneidet die y-Achse bei ${fmt(g.C)}: c ${S3[sgnIdx(g.C)]}.`), wl("b", `Scheitel bei x = ${fmt(p.d)} = −b : (2a), also b = −2a · ${fmtP(p.d)}: ${a0(p) > 0 ? "a und xₛ haben dasselbe Vorzeichen" : "a und xₛ haben verschiedene Vorzeichen"} → b ${S3[sgnIdx(g.B)]}.`)])],
  };
}
const a0 = (p: Par) => Math.sign(p.a) * Math.sign(p.d);

// ===========================================================================
// Streifzug: Kurvenanpassung und Regression

/** kleine Messfehler (deterministisch aus rng), auf 0,1 gerundet */
const noise = (rng: Rng, amp: number) => r6(Math.round((rng() * 2 - 1) * amp * 10) / 10);
const r1 = (v: number) => r6(Math.round(v * 10) / 10);

// regression-drei-punkte --------------------------------------------------------------

const ARCHES = [
  { id: "brunnen", eMin: 3, eMax: 8, yMax: 99, intro: (s: string, p: string) => `Der Wasserstrahl eines Brunnens erreicht seinen höchsten Punkt bei ${s} und verläuft durch ${p} (Angaben in dm).`, down: true },
  { id: "bruecke", eMin: 3, eMax: 8, yMax: 99, intro: (s: string, p: string) => `Ein Brückenbogen hat seinen höchsten Punkt bei ${s} und verläuft durch ${p} (Angaben in m).`, down: true },
  { id: "basketball", eMin: 3, eMax: 5, yMax: 99, intro: (s: string, p: string) => `Ein Basketball fliegt auf einer Parabelbahn mit dem höchsten Punkt ${s}; er kommt durch ${p} (Angaben in m).`, down: true },
  { id: "tor", eMin: 3, eMax: 6, yMax: 99, intro: (s: string, p: string) => `Ein parabelförmiges Tor hat den Scheitel ${s} und geht durch ${p} (Angaben in m).`, down: true },
  { id: "seil", eMin: 1, eMax: 3, yMax: 6, intro: (s: string, p: string) => `Ein durchhängendes Seil hat den tiefsten Punkt ${s} und ist bei ${p} befestigt (Angaben in m).`, down: false },
  { id: "halfpipe", eMin: 0, eMax: 1, yMax: 4, intro: (s: string, p: string) => `Der Querschnitt einer Halfpipe ist eine Parabel mit dem tiefsten Punkt ${s}; sie verläuft durch ${p} (Angaben in m).`, down: false },
];

function dreiPunkte(level: Level, rng: Rng): Draft {
  const f = pick(rng, FN.slice(0, 3));
  if (level === 1) {
    const c = pick(rng, ARCHES);
    const a = (c.down ? -1 : 1) * pick(rng, c.down ? [0.5, 1, 2, 0.25, 1.5] : [0.5, 1, 0.25, 0.75]);
    const d = randInt(rng, 2, 5), e = randInt(rng, c.eMin, c.eMax);
    const k = pick(rng, c.down ? [1, 2, 3] : [2, 3, 4]);
    const xP = d + k, yP = r6(e + a * k * k);
    if (c.down && yP < 0 || !c.down && yP > c.yMax) return dreiPunkte(level, rng);
    const p = par(a, d, e);
    return {
      context: "anwendung: " + c.id,
      intro: [text(c.intro(ptT("S", d, e), ptT("P", xP, yP)))],
      steps: [wr(st("Bestimme die Gleichung der Parabel in Scheitelpunktform.", [mj("a = ", nf(a, [...[mk(r6((yP - e) / k), `Die Klammer wird quadriert: Teile durch ${k * k}, nicht durch ${k}.`, `Beim Einsetzen von P wird die Klammer quadriert: (${fmt(xP)} − ${d})² = ${k}² = ${k * k}.`, "a.nicht-quadriert", { row: 1 }), mk(r6(yP / (k * k)), `Zieh erst e = ${fmt(e)} ab.`, undefined, "a.e-vergessen"), mk(-a, "Prüfe das Vorzeichen: Liegt P über oder unter dem Scheitel?", undefined, "a.vorzeichen")].filter((m) => Number.isInteger(r6(m.value * 100)))])),
        mj(`${f}(x) = `, termGap(vertexAnswer(p), { form: "vertex", mistakes: [{ term: vertexAnswer(par(a, -d, e)), message: "Prüfe das Vorzeichen in der Klammer.", code: "scheitel.vorzeichen-d" }, { term: vertexAnswer(par(1, d, e)), message: "Setze den berechneten Faktor a ein.", code: "a.vergessen" }] }))],
        `Setz S(${fmt(d)} | ${fmt(e)}) ein, dann P(${fmt(xP)} | ${fmt(yP)}). Was ergibt ${fmt(xP)} − ${fmt(d)}?`,
        `${fmt(yP)} = a · (${fmt(xP)} − ${d})²${e ? ` + ${fmt(e)}` : ""} → a = ${fmt(a)}; ${vertexText(p, `${f}(x)`)}`,
        [wl("Ansatz", `${f}(x) = a${vertexRhsText(par(1, d, e))}`), wl("P einsetzen", `${fmt(yP)} = a · ${k}²${e ? ` + ${fmt(e)}` : ""} → a · ${k * k} = ${fmt(r6(yP - e))}`), wl("a berechnen", `a = ${fmt(r6(yP - e))} : ${k * k} = ${fmt(a)}`)]),
        k * k === a ? "" : `Die Klammer ergibt (${fmt(xP)} − ${fmt(d)})² = ${k * k}. Ziehe von ${fmt(yP)} zuerst ${fmtP(e)} ab.`)],
    };
  }
  if (level === 2) {
    const g: Gen = { A: pick(rng, [1, -1, 2, -2, 0.5, 3]), B: pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]), C: pick(rng, NZ6) };
    const [x1, x2] = pick(rng, [[1, 2], [-1, 1], [1, 3], [-1, 2], [2, 4], [-2, 1]]);
    const y = (x: number) => r6(g.A * x * x + g.B * x + g.C);
    const [y1, y2] = [y(x1), y(x2)];
    const eqI = `${x1 * x1 === 1 ? "" : texNum(x1 * x1)}a ${x1 < 0 ? "-" : "+"} ${Math.abs(x1) === 1 ? "" : texNum(Math.abs(x1))}b`;
    const eqII = `${x2 * x2 === 1 ? "" : texNum(x2 * x2)}a ${x2 < 0 ? "-" : "+"} ${Math.abs(x2) === 1 ? "" : texNum(Math.abs(x2))}b`;
    const A1 = x1 * x1, A2 = x2 * x2, B1 = x1, B2 = x2, R1 = r6(y1 - g.C), R2 = r6(y2 - g.C);
    const gg = gcd(Math.abs(B1), Math.abs(B2)), km1 = B2 / gg, km2 = -B1 / gg;
    const ca = A1 * km1 + A2 * km2, cr = R1 * km1 + R2 * km2;
    const l1 = km1 === 1 ? "I" : `${fmt(km1)} · I`, l2 = `${km2 < 0 ? " − " : " + "}${Math.abs(km2) === 1 ? "II" : `${fmt(Math.abs(km2))} · II`}`;
    const caT = `${ca === 1 ? "" : ca === -1 ? "−" : fmt(ca)}a`;
    const after = `${fmt(r6(A1 * g.A))} ${B1 < 0 ? "−" : "+"} ${Math.abs(B1) === 1 ? "" : fmt(Math.abs(B1))}b = ${fmt(R1)}`;
    const retryElim = Math.abs(ca) !== 1 && ca !== g.A && ca !== g.B && cr !== g.A && cr !== g.B;
    return {
      intro: [text(`Eine Parabel $${f}(x) = ax^2 + bx + c$ geht durch die Punkte ${ptT("P", 0, g.C)}, ${ptT("Q", x1, y1)} und ${ptT("R", x2, y2)}.`)],
      steps: [
        st("Bestimme c mit dem Punkt P.", [mj("c = ", nf(g.C, [mk(0, "Setze x = 0 ein: Dann bleibt nur c übrig.", `${f}(0) = a · 0² + b · 0 + c = c.`, "c.null")]))],
          `Setz in ${f}(x) = ax² + bx + c für P x = 0 ein. Was bleibt übrig?`, `${f}(0) = c = ${fmt(g.C)}`,
          [wl("Einsetzen", `${f}(0) = a · 0² + b · 0 + c = c`), wl("Ablesen", `c = ${fmt(g.C)}`)]),
        wr(st("Setzt man Q und R ein, entsteht dieses Gleichungssystem für a und b. Löse es und gib die Funktionsgleichung an.", [
          mj(`\\begin{aligned} \\mathrm{I}\\colon\\;& ${eqI} = ${texNum(r6(y1 - g.C))} \\\\ \\mathrm{II}\\colon\\;& ${eqII} = ${texNum(r6(y2 - g.C))} \\end{aligned}`),
          mj(`${f}(x) = `, nf(g.A, [mk(-g.A, "Prüfe das Vorzeichen von a mit einer Probe.", undefined, "a.vorzeichen")]), "x^2", ...sgnParts(g.B, "Prüfe das Vorzeichen von b mit einer Probe."), `x ${g.C < 0 ? "-" : "+"} ${texNum(Math.abs(g.C))}`)],
          `Die Gleichungen für x = ${fmt(x1)} und x = ${fmt(x2)}: Was fällt beim geschickten Addieren weg?`,
          `a = ${fmt(g.A)}, b = ${fmt(g.B)}: ${genText(g, `${f}(x)`)}`,
          [wl("Gleichungen", `Q: a · ${fmtP(x1)}² + b · ${fmtP(x1)} + ${fmtP(g.C)} = ${fmt(y1)}; R: a · ${fmtP(x2)}² + b · ${fmtP(x2)} + ${fmtP(g.C)} = ${fmt(y2)}`), wl("Gleichungssystem lösen", `${l1}${l2}: ${caT} = ${fmt(cr)} → a = ${fmt(g.A)}; in I: ${after} → b = ${fmt(g.B)}`), wl("Probe", `${fmt(g.A)} · ${fmtP(x1)}² + ${fmtP(g.B)} · ${fmtP(x1)} + ${fmtP(g.C)} = ${fmt(y1)} ✓`)]), retryElim ? `Addiere die Gleichungen geschickt: ${fmt(ca)}a = ${fmt(cr)}. Teile jetzt durch ${fmt(ca)}.` : ""),
      ],
    };
  }
  const a = pick(rng, [-1, -0.5, -2, 1, 0.5, 2]);
  const d = pick(rng, [-2, -1, 1, 2, 3, 4]), e = pick(rng, NZ6);
  const k = pick(rng, [1, 2, 3]), m = retry(() => { const v = pick(rng, [-3, -2, -1, 1, 2, 3, 4]); return Math.abs(v) !== k ? v : null; });
  const p = par(a, d, e);
  const y0 = pVal(p, d - k), y3 = pVal(p, d + m);
  return {
    intro: [text(`Eine Parabel ${f} geht durch ${ptT("A", d - k, y0)}, ${ptT("B", d + k, y0)} und ${ptT("C", d + m, y3)}.`)],
    steps: [
      wr(st("A und B haben denselben y-Wert. Gib die Symmetrieachse an.", [mj("x = ", nf(d, [mk(k, "Gesucht ist die Mitte der beiden x-Werte, nicht ihr halber Abstand.", "Die Symmetrieachse liegt genau in der Mitte zwischen zwei Punkten mit gleichem y-Wert.", "mitte.abstand")]))],
        `A(${fmt(d - k)} | ${fmt(y0)}) und B(${fmt(d + k)} | ${fmt(y0)}) haben gleiches y. Wo liegt die Mitte ihrer x-Werte?`, `x = (${fmt(d - k)} + ${fmtP(d + k)}) : 2 = ${fmt(d)}`,
        [wl("Symmetrie", "Gleiche y-Werte → A und B liegen spiegelbildlich zur Symmetrieachse."), wl("Mitte", `(${fmt(d - k)} + ${fmtP(d + k)}) : 2 = ${fmt(d)}`)]),
        `Addiere zuerst die x-Werte: ${fmt(d - k)} + ${fmtP(d + k)} = ${fmt(2 * d)}. Halbiere das jetzt.`),
      wr(st("Bestimme die Gleichung in Scheitelpunktform.", [mj(`${f}(x) = `, termGap(vertexAnswer(p), { form: "vertex", mistakes: [{ term: vertexAnswer(par(a, -d, e)), message: "Prüfe das Vorzeichen in der Klammer.", code: "scheitel.vorzeichen-d" }, { term: vertexAnswer(par(-a, d, e)), message: "Prüfe das Vorzeichen von a mit einer Probe.", code: "a.vorzeichen" }] }))],
        `Setz A(${fmt(d - k)} | ${fmt(y0)}) und C(${fmt(d + m)} | ${fmt(y3)}) in a(x − d)² + e ein. Was fällt beim Subtrahieren weg?`,
        `A: ${fmt(y0)} = ${k * k === 1 ? "" : k * k}a + e; C: ${fmt(y3)} = ${m * m === 1 ? "" : m * m}a + e → a = ${fmt(a)}, e = ${fmt(e)}; ${vertexText(p, `${f}(x)`)}`,
        [wl("Ansatz", `${f}(x) = a(${xm(d)})² + e`), wl("Einsetzen", `A: ${fmt(y0)} = a · ${k * k} + e;  C: ${fmt(y3)} = a · ${m * m} + e`), wl("Subtrahieren", `${fmt(r6(y3 - y0))} = a · ${fmtP(m * m - k * k)} → a = ${fmt(a)}, dann e = ${fmt(e)}`)]),
        Math.abs(m * m - k * k) === 1 ? "" : `Ziehe die Gleichungen voneinander ab: ${fmt(y3)} − ${fmtP(y0)} = ${fmt(r6(y3 - y0))}. Teile jetzt durch ${fmt(m * m - k * k)}.`),
    ],
  };
}

// regression-anpassen ---------------------------------------------------------------

/**
 * Musterlösung für „Parabel an Punktwolke anpassen“: die Rasterparabel (Scheitel auf dem Raster, Formpunkt 1 daneben auf dem
 * y-Raster) mit der kleinsten Summe der Abweichungsquadrate zu den Messpunkten – so ist die beste einstellbare Lage immer richtig.
 */
function bestGridPar(dots: Pt[], ds: number[], snapY: number, aRange: [number, number], yWin: [number, number]): Par {
  let best: Par | null = null, bestS = Infinity;
  for (const d of ds) for (let e = yWin[0]; e <= yWin[1] + 1e-9; e += snapY) for (let a = aRange[0]; a <= aRange[1] + 1e-9; a += snapY) {
    const q = par(r6(a), d, r6(e));
    if (q.a === 0 || q.e + q.a < yWin[0] || q.e + q.a > yWin[1]) continue;
    const s2 = sse((x) => pVal(q, x), dots.map((pt) => pt[0]), dots.map((pt) => pt[1]));
    if (s2 < bestS - 1e-12) { bestS = s2; best = q; }
  }
  return best!;
}

function anpassen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const a0 = pick(rng, [-0.25, -0.5]);
    const d0 = pick(rng, [3, 4, 5]), e0 = pick(rng, [4, 5, 6]);
    const p0 = par(a0, d0, e0);
    const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => pVal(p0, x) >= 0.5);
    const dots: Pt[] = xs.map((x) => [x, Math.max(0.2, r1(pVal(p0, x) + noise(rng, 0.4)))]);
    const xMin = xs[0], xMax = Math.max(xs[xs.length - 1], xMin + 2);
    const p = bestGridPar(dots, xs.filter((x) => x + 1 <= xMax), 0.25, [-1.5, -0.25], [0, 8]);
    const who = pick(rng, NAMES);
    return {
      context: "sport: wurf",
      intro: [text(`Bei einem Wurf von ${who} wurde die Höhe des Balls (in m) über der waagerechten Entfernung (in m) gemessen.`)],
      steps: [wr(st("Stell eine Parabel ein, die die Wurfbahn gut beschreibt. Setz P genau 1 m neben den Scheitel.", [{ t: "coord", xMin, xMax, yMin: 0, yMax: 8, xLabel: "Entfernung in m", yLabel: "Höhe in m", dots, draw: [drawPar(p, "f", { tolerance: 0.6, snapY: 0.25, fitTo: { points: dots, maxWorse: 0.2 } })] }],
        `Ab x = ${fmt(dots[0][0])} m: Wo liegt die höchste Stelle der Punktwolke? Setz dort den Scheitel und P 1 m daneben.`,
        `Am besten passt zum Beispiel ${vertexText(p)}: Scheitel (${fmt(p.d)} | ${fmt(p.e)}), 1 m daneben ${fmt(Math.abs(p.a))} m tiefer.`,
        [wl("Scheitel", `Die höchsten Messpunkte liegen bei etwa x = ${fmt(p.d)}, y = ${fmt(p.e)}.`), wl("Öffnung", `1 m neben dem Scheitel ist der Ball etwa ${fmt(Math.abs(p.a))} m tiefer → a ≈ ${fmt(p.a)}.`)]), `Die Punktwolke hat ihre höchste Stelle bei etwa (${fmt(p.d)} | ${fmt(p.e)}). Setz dort den Scheitel und lies eine Einheit daneben ab.`)],
    };
  }
  const a0 = pick(rng, [1, -1, 0.5, -0.5, 2]);
  const d0 = randInt(rng, -2, 2), e0 = a0 > 0 ? randInt(rng, -4, 0) : randInt(rng, 0, 4);
  const p0 = par(a0, d0, e0);
  const xs = level === 1 ? [-2, -1, 0, 1, 2].map((k) => d0 + k)
    : (() => { const all = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3].map((k) => d0 + k).filter((x) => Math.abs(pVal(p0, x)) <= 6.5); return sample(rng, all, Math.min(8, all.length)).sort((u, v) => u - v); })();
  const dots: Pt[] = xs.map((x) => [x, r1(pVal(p0, x) + noise(rng, level === 1 ? 0.2 : 0.6))]);
  const xMin = Math.floor(xs[0]), xMax = Math.max(Math.ceil(xs[xs.length - 1]), xMin + 2);
  const ds = Array.from({ length: xMax - xMin }, (_, i) => xMin + i);
  const snapY = level === 1 ? 0.5 : 0.25;
  const p = bestGridPar(dots, ds, snapY, [-3, 3], [-7, 7]);
  return {
    steps: [wr(st("Stell eine Parabel ein, die gut zu den Messpunkten passt. Setz P genau 1 Einheit neben den Scheitel.", [{ t: "coord", xMin, xMax, yMin: -7, yMax: 7, dots, draw: [drawPar(p, "f", { tolerance: level === 1 ? 0.4 : 0.6, snapY, fitTo: { points: dots, maxWorse: 0.2 } })] }],
      level === 1 ? `Die Punkte beginnen bei x = ${fmt(dots[0][0])}. Wo kehrt die Punktwolke um, und wie weit geht es 1 Einheit daneben?` : `Ab x = ${fmt(dots[0][0])} streuen die Punkte: Wo kehrt die Punktwolke um? Setz dort den Scheitel.`,
      `Am besten passt zum Beispiel ${vertexText(p)}: Scheitel (${fmt(p.d)} | ${fmt(p.e)}), 1 daneben ${p.a > 0 ? "hoch" : "runter"} um ${fmt(Math.abs(p.a))}.`,
      [wl("Scheitel", `Die Punktwolke kehrt bei etwa (${fmt(p.d)} | ${fmt(p.e)}) um.`), wl("Öffnung", `1 Einheit neben dem Scheitel liegen die Punkte etwa ${fmt(Math.abs(p.a))} ${p.a > 0 ? "höher" : "tiefer"} → a ≈ ${fmt(p.a)}.`)]), `Die Punktwolke hat ihre ${p.a > 0 ? "tiefste" : "höchste"} Stelle bei etwa (${fmt(p.d)} | ${fmt(p.e)}). Setz dort den Scheitel und lies eine Einheit daneben ab.`)],
  };
}

// regression-ergebnis-eintragen ---------------------------------------------------------

function regGap(value: number, role: string, round: number, mistakes: Mistake[] = []): NumberGap {
  return num(value, { round, roundSlack: 1, paste: true, role, mistakes });
}

/** Tabelle mit Knopf „Daten kopieren“ (für GeoGebra) */
const tblCopy = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows, rowHeads: true, copy: true });
/** liegt ein Koeffizient (fast) genau auf einer Rundungsgrenze ,…5? Dann neu würfeln (Gleitkomma in GeoGebra) */
const onEdge = (vs: number[], places: number[]) => vs.some((v, i) => { const f = Math.abs(v * 10 ** places[i]) % 1; return Math.abs(f - 0.5) < 0.03; });

function ergebnisEintragen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const g: Gen = { A: pick(rng, [0.5, 1, -1, 2, -0.5, 1.5]), B: pick(rng, [-3, -2, -1, 0, 1, 2, 3]), C: pick(rng, [-2, -1, 1, 2, 3, 4]) };
    const shift = pick(rng, [-2, -1, 0, 1]);
    const xs = [0, 1, 2, 3, 4].map((i) => i + shift);
    const ys = xs.map((x) => r1(g.A * x * x + g.B * x + g.C + noise(rng, 0.3)));
    const fit = quadFit(xs, ys);
    if (onEdge([fit.a, fit.b, fit.c], [2, 2, 2])) return ergebnisEintragen(level, rng);
    const head: Inline[][] = [["x"], ...xs.map((x) => cell(x))];
    return {
      intro: [text("Die Messwerte liegen fast auf einer Parabel."), tblCopy(head, [[["y"], ...ys.map((y) => cell(y))]])],
      steps: [st("Bestimme die Regressionsparabel $f(x) = ax^2 + bx + c$ und trage a, b und c ein – auf Hundertstel gerundet.", [mj("f(x) = ", regGap(fit.a, "a", 2), "x^2 + ", regGap(fit.b, "b", 2), "x + ", regGap(fit.c, "c", 2))],
        `Trag die Messpunkte ab x = ${fmt(xs[0])} in GeoGebra ein und wähle Regression mit Polynom Grad 2. Runde auf 2 Stellen.`, `f(x) ≈ ${genRhsText({ A: r6(Math.round(fit.a * 100) / 100), B: r6(Math.round(fit.b * 100) / 100), C: r6(Math.round(fit.c * 100) / 100) })}`,
        [wl("Eingeben", `Punkte (${xs.map((x, i) => `${fmt(x)} | ${fmt(ys[i])}`).join("), (")}) in GeoGebra eintragen.`), wl("Regression", `⋯ → Regression → Typ „Polynom“, Grad 2 liefert a ≈ ${fmt(r6(Math.round(fit.a * 100) / 100))}, b ≈ ${fmt(r6(Math.round(fit.b * 100) / 100))}, c ≈ ${fmt(r6(Math.round(fit.c * 100) / 100))}.`)])],
    };
  }
  if (level === 2) {
    // Anhalteweg (Reaktionsweg + Bremsweg) mit Streuung
    const vs = [20, 30, 40, 50, 60, 70, 80, 90].slice(pick(rng, [0, 0, 1]));
    const kind = pick(rng, ["trocken", "nass"] as const);
    const k = kind === "trocken" ? pick(rng, [0.009, 0.01, 0.011]) : pick(rng, [0.014, 0.015, 0.016]);
    const ys = vs.map((v) => r6(Math.round(0.3 * v + k * v * v + noise(rng, 1.5))));
    const fit = quadFit(vs, ys);
    if (onEdge([fit.a, fit.b, fit.c], [4, 2, 2])) return ergebnisEintragen(level, rng);
    const vq = pick(rng, [100, 110, 120]);
    const pred = fit.a * vq * vq + fit.b * vq + fit.c;
    const rounded = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
    const predR = rounded(fit.a, 4) * vq * vq + rounded(fit.b, 2) * vq + rounded(fit.c, 2);
    return {
      context: "verkehr: anhalteweg-" + kind,
      intro: [text(`Bei Fahrversuchen auf ${kind === "trocken" ? "trockener" : "nasser"} Straße wurde der Anhalteweg gemessen (v in km/h, s in m):`), tblCopy([["v"], ...vs.map((v) => cell(v))], [[["s"], ...ys.map((y) => cell(y))]])],
      steps: [
        st("Bestimme die Regressionsparabel $s(v) = av^2 + bv + c$. Runde a auf vier und b und c auf zwei Nachkommastellen.", [mj("s(v) = ", regGap(fit.a, "a", 4), "v^2 + ", regGap(fit.b, "b", 2), "v + ", regGap(fit.c, "c", 2))],
          `Öffne die Tabelle, markiere v und s und wähle Regression → Polynom Grad 2. Lies zuerst a ab: Welches Vorzeichen hat es?`, `s(v) ≈ ${fmt(rounded(fit.a, 4))}v² ${fit.b < 0 ? "−" : "+"} ${fmt(Math.abs(rounded(fit.b, 2)))}v ${fit.c < 0 ? "−" : "+"} ${fmt(Math.abs(rounded(fit.c, 2)))}`,
          [wl("Eingeben", "Die Wertepaare (v | s) als Punkte in GeoGebra eintragen."), wl("Regression", `⋯ → Regression → Typ „Polynom“, Grad 2 liefert a ≈ ${fmt(rounded(fit.a, 4))}, b ≈ ${fmt(rounded(fit.b, 2))}, c ≈ ${fmt(rounded(fit.c, 2))}.`)]),
        wr(st(`Welchen Anhalteweg sagt das Modell für ${vq} km/h voraus? Runde auf ganze Meter.`, [text(`s(${vq}) ≈ `, num(pred, { tolerance: Math.max(1, Math.abs(predR - pred) + 0.6), unit: "m", mistakes: [mk(Math.round(fit.a * vq * vq), "Das ist nur der Teil a · v² – rechne b · v und c dazu.", undefined, "modell.teil")] }))],
          `Setz v = ${vq} in die gerundete Gleichung ein. Was ergibt der v²-Teil allein?`, `s(${vq}) ≈ ${fmt(Math.round(pred))} m`,
          [wl("Einsetzen", `s(${vq}) = ${fmt(rounded(fit.a, 4))} · ${vq}² ${fit.b < 0 ? "−" : "+"} ${fmt(Math.abs(rounded(fit.b, 2)))} · ${vq} ${fit.c < 0 ? "−" : "+"} ${fmt(Math.abs(rounded(fit.c, 2)))}`), wl("Ergebnis", `≈ ${fmt(Math.round(pred))} m`)]),
          `Der v²-Teil allein ergibt ${fmt(rounded(fit.a, 4))} · ${vq}² = ${fmt(rounded(rounded(fit.a, 4) * vq * vq, 1))}. Rechne jetzt b · v und c dazu.`),
      ],
    };
  }
  // Stufe 3: Wurfbahn, Scheitel der Regressionsparabel, Vergleich mit Anpassung per Hand
  const a = pick(rng, [-0.25, -0.3, -0.2, -0.4]);
  const d = pick(rng, [3, 3.5, 4, 4.5]), e = pick(rng, [3.5, 4, 4.5, 5]);
  const p = par(a, d, e);
  const xs = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => pVal(p, x) > 0.8);
  const ys = xs.map((x) => r6(Math.round((pVal(p, x) + (rng() * 2 - 1) * 0.15) * 100) / 100));
  const fit = quadFit(xs, ys);
  if (onEdge([fit.a, fit.b, fit.c], [2, 2, 2])) return ergebnisEintragen(level, rng);
  const xS = -fit.b / (2 * fit.a), yS = fit.c - fit.b * fit.b / (4 * fit.a);
  const hand = par(pick(rng, [-0.25, -0.5]), Math.round(d), Math.round(yS * 2) / 2 + pick(rng, [-0.5, 0.5]));
  const who = pick(rng, NAMES);
  const twoA = Math.round(2 * fit.a * 100) / 100, negB = Math.round(-fit.b * 100) / 100;
  const retryScheitel = twoA !== xS && twoA !== yS && negB !== xS && negB !== yS
    ? `Im Nenner steht 2a ≈ ${fmt(twoA)}. Teile jetzt −b = ${fmt(negB)} durch diesen Wert.` : "";
  return {
    context: "sport: wurfbahn",
    intro: [text("Die Bahn eines geworfenen Balls wurde gefilmt (x: waagerechte Entfernung in m, y: Höhe in m):"), tblCopy([["x"], ...xs.map((x) => cell(x))], [[["y"], ...ys.map((y) => cell(y))]])],
    steps: [
      st("Bestimme die Regressionsparabel $f(x) = ax^2 + bx + c$ und trage a, b und c ein – auf Hundertstel gerundet.", [mj("f(x) = ", regGap(fit.a, "a", 2), "x^2 + ", regGap(fit.b, "b", 2), "x + ", regGap(fit.c, "c", 2))],
        `Trag die Messpunkte ab x = ${fmt(xs[0])} in GeoGebra ein, Regression mit Polynom Grad 2. Runde a, b und c auf 2 Stellen.`, `f(x) ≈ ${genRhsText({ A: r6(Math.round(fit.a * 100) / 100), B: r6(Math.round(fit.b * 100) / 100), C: r6(Math.round(fit.c * 100) / 100) })}`,
        [wl("Eingeben", "Die Messpunkte in GeoGebra eintragen und markieren."), wl("Regression", `⋯ → Regression → Typ „Polynom“, Grad 2: a ≈ ${fmt(r6(Math.round(fit.a * 100) / 100))}, b ≈ ${fmt(r6(Math.round(fit.b * 100) / 100))}, c ≈ ${fmt(r6(Math.round(fit.c * 100) / 100))}`)]),
      wr(st("Nutze die Koeffizienten aus Schritt 1 und bestimme daraus den Scheitel (auf Zehntel gerundet).", [ptM("S", num(xS, { tolerance: 0.15 }), num(yS, { tolerance: 0.15, mistakes: [mk(r1(fit.c), "Das ist der Wert bei x = 0 – der Scheitel liegt bei x = −b : (2a).", undefined, "scheitel.c")] }))],
        "Die x-Koordinate des Scheitels ist −b : (2a). Setz sie in f ein oder lass den Hochpunkt in GeoGebra zeigen.", `xₛ = −b : (2a) ≈ ${fmt(r1(xS))}; yₛ = f(${fmt(r1(xS))}) ≈ ${fmt(r1(yS))}`,
        [wl("x-Koordinate", `xₛ = −b : (2a) ≈ ${fmt(r1(xS))}`), wl("y-Koordinate", `f(${fmt(r1(xS))}) ≈ ${fmt(r1(yS))}`)]),
        retryScheitel),
      wr(st(`${who} hat per Hand die Parabel $h(x) = ${vertexRhsTex(hand)}$ eingestellt. Um wie viel Meter liegt der Scheitel von h höher oder tiefer als der Scheitel der Regressionsparabel?`, [text("Höhenunterschied der Scheitel: ", num(Math.abs(hand.e - yS), { tolerance: 0.15, unit: "m" }), " – der Scheitel von h liegt ", selM(["höher", "tiefer"], hand.e > yS ? 0 : 1), ".")],
        `In ${fml(`h(x) = ${vertexRhsTex(hand)}`)}: Wo liegt der Scheitel? Vergleiche seinen y-Wert mit dem der Regressionsparabel.`, `Scheitel von h: (${fmt(hand.d)} | ${fmt(hand.e)}); Unterschied ≈ ${fmt(r1(Math.abs(hand.e - yS)))} m`,
        [wl("Scheitel von h", `Scheitel von h: (${fmt(hand.d)} | ${fmt(hand.e)})`), wl("Vergleich", `${fmt(hand.e)} − ${fmtP(r1(yS))} ≈ ${fmt(r1(hand.e - yS))}`)]),
        `Der Scheitel von h liegt bei (${fmt(hand.d)} | ${fmt(hand.e)}). Ziehe davon den y-Wert der Regressionsparabel ab.`),
    ],
  };
}

// regression-guete ----------------------------------------------------------------------

function guete(level: Level, rng: Rng): Draft {
  let xs: number[], ys: number[], fF: (x: number) => number, gF: (x: number) => number, fT: string, gT: string;
  if (level <= 2) {
    const base = par(pick(rng, level === 1 ? [1, -1, 2, -2] : [1, -1, 0.5, 2]), randInt(rng, -1, 1), randInt(rng, -2, 2));
    xs = (level === 1 ? [-1, 0, 1] : [-2, -1, 0, 1, 2]).map((x) => x + base.d);
    ys = xs.map((x) => pVal(base, x) + pick(rng, [-1, 0, 0, 1]));
    if (base.a === 0.5) ys = ys.map((y) => Math.round(y));
    const alt = pick(rng, [par(base.a, base.d, base.e + pick(rng, [-2, 2])), par(-base.a, base.d, base.e), par(base.a * 2, base.d, base.e), par(base.a, base.d + pick(rng, [-1, 1]), base.e)]);
    const pair = shuffle(rng, [base, alt]);
    fF = (x) => pVal(pair[0], x); gF = (x) => pVal(pair[1], x);
    fT = fml(vertexTex(pair[0], "f(x)")); gT = fml(vertexTex(pair[1], "g(x)"));
  } else {
    xs = [0, 1, 2, 3, 4];
    const reg = { a: pick(rng, [0.4, -0.3, 0.5, -0.6]), b: pick(rng, [-1.2, 0.8, 1.5, -0.5]), c: pick(rng, [1, 2, 0.5, 3]) };
    ys = xs.map((x) => r1(reg.a * x * x + reg.b * x + reg.c + noise(rng, 0.3)));
    const three = [0, 2, 4];
    // Drei-Punkte-Parabel durch drei der Messpunkte (wie in regression-drei-punkte)
    const c3 = ys[0], a3 = r6((ys[4] - 2 * ys[2] + ys[0]) / 8), b3 = r6((ys[2] - ys[0]) / 2 - 2 * a3);
    const fit = quadFit(xs, ys);
    const regR = { a: r6(Math.round(fit.a * 100) / 100), b: r6(Math.round(fit.b * 100) / 100), c: r6(Math.round(fit.c * 100) / 100) };
    const f3 = (x: number) => r1(a3 * x * x + b3 * x + c3);
    const fR = (x: number) => r1(regR.a * x * x + regR.b * x + regR.c);
    const sq3 = xs.reduce((acc, x, i) => acc + (f3(x) - ys[i]) ** 2, 0), sqR = xs.reduce((acc, x, i) => acc + (fR(x) - ys[i]) ** 2, 0);
    if (sqR >= sq3 - 0.02) return guete(level, rng);
    const swap = coin(rng);
    fF = swap ? fR : f3; gF = swap ? f3 : fR;
    fT = swap ? "f: Regressionsparabel (Werte auf Zehntel gerundet)" : `f: Parabel durch die Messpunkte bei $x = ${three.join(", ")}$`;
    gT = swap ? `g: Parabel durch die Messpunkte bei $x = ${three.join(", ")}$` : "g: Regressionsparabel (Werte auf Zehntel gerundet)";
  }
  const fv = xs.map((x) => r6(fF(x))), gv = xs.map((x) => r6(gF(x)));
  const sq = (v: number[]) => v.map((y, i) => r6((y - ys[i]) ** 2));
  const fs = sq(fv), gs = sq(gv);
  const sF = r6(fs.reduce((s, v) => s + v, 0)), sG = r6(gs.reduce((s, v) => s + v, 0));
  if (Math.abs(sF - sG) < 0.05) return guete(level, rng);
  const sqGap = (v: number, i: number, model: number[]) => nf(v, [mk(r6(model[i] - ys[i]), "Die Abweichung muss noch quadriert werden.", "Quadrieren macht alle Abweichungen positiv und bestraft große Abweichungen stärker.", "guete.nicht-quadriert"), mk(r6(-((model[i] - ys[i]) ** 2)), "Ein Quadrat ist nie negativ.", undefined, "guete.vorzeichen")]);
  const rows: Inline[][][] = xs.map((x, i) => [cell(x), cell(ys[i]), cell(fv[i]), [sqGap(fs[i], i, fv)], cell(gv[i]), [sqGap(gs[i], i, gv)]]);
  rows.push([["Summe"], [""], [""], [nf(sF)], [""], [nf(sG)]]);
  const better = sF < sG ? 0 : 1;
  return {
    intro: [text(level === 3 ? "Zwei Modelle für dieselben Messwerte:" : "Zwei Modelle für dieselben Messwerte:"), text(fT), text(gT)],
    steps: [wr(st(`Berechne die Abweichungsquadrate und ihre Summen. Welches Modell passt besser?`, [
      tbl([["x"], ["y"], ["$f(x)$"], ["$(f(x) - y)^2$"], ["$g(x)$"], ["$(g(x) - y)^2$"]], rows, false),
      text("Besser passt ", selM(["f", "g"], better, [{ option: 1 - better, message: "Das bessere Modell hat die kleinere Summe der Abweichungsquadrate." }]), "."),
    ], `Bei x = ${fmt(xs[0])} gehört der Messwert ${fmt(ys[0])} dazu. Was passiert mit seiner Abweichung beim Quadrieren?`,
      `Summe f: ${fmt(sF)}, Summe g: ${fmt(sG)} → ${better === 0 ? "f" : "g"} passt besser.`,
      [wl("Abweichungen", xs.map((x, i) => `x = ${fmt(x)}: (${fmt(fv[i])} − ${fmtP(ys[i])})² = ${fmt(fs[i])}; (${fmt(gv[i])} − ${fmtP(ys[i])})² = ${fmt(gs[i])}`).join(" · ")), wl("Summen", `f: ${fmt(sF)}; g: ${fmt(sG)}`), wl("Entscheiden", `Die kleinere Summe hat ${better === 0 ? "f" : "g"}.`)]),
      `Rechne zuerst f(x) − y bei x = ${fmt(xs[0])}: ${fmt(fv[0])} − ${fmtP(ys[0])}. Quadriere das Ergebnis jetzt.`)],
  };
}

// regression-modell-beurteilen -----------------------------------------------------------

type W = { t: string; m: string };
interface Judge { ctx: string; intro: string; q: string; right: string; wrong: W[]; hint: string }
function modellBeurteilen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const j = level === 1 ? negJudge(rng) : farJudge(rng);
    const opts = shuffle(rng, [j.right, ...j.wrong.map((w) => w.t)]);
    return {
      context: "modell: " + j.ctx,
      intro: [text(j.intro)],
      steps: [st(j.q, [{ t: "choice", options: opts, answer: [opts.indexOf(j.right)], mistakes: j.wrong.map((w) => ({ option: opts.indexOf(w.t), message: w.m })) }],
        j.hint, j.right,
        [wl("Bereich der Daten", "Ein Modell ist nur dort verlässlich, wo es durch Messwerte gestützt wird."), wl("Urteil", j.right)])],
    };
  }
  const s1 = r1(randInt(rng, 5, 40) / 10), s2 = r1(s1 + randInt(rng, 3, 30) / 10);
  const n = randInt(rng, 6, 12);
  const pool: Claim[] = [
    { text: "Die Regressionsparabel geht immer durch alle Messpunkte.", ok: false, why: "Sie liegt meist zwischen den Punkten – sie macht die Summe der Abweichungsquadrate nur so klein wie möglich." },
    { text: "Unter allen Parabeln hat die Regressionsparabel die kleinste Summe der Abweichungsquadrate.", ok: true, why: "Genau so ist die quadratische Regression festgelegt." },
    { text: `Für dieselben Daten hat f die Summe der Abweichungsquadrate ${fmt(s1)}, g hat ${fmt(s2)}. Also passt f besser.`, ok: true, why: "Die kleinere Summe bedeutet: Das Modell liegt insgesamt näher an den Messwerten." },
    { text: `Für dieselben Daten hat f die Summe der Abweichungsquadrate ${fmt(s2)}, g hat ${fmt(s1)}. Also passt f besser.`, ok: false, why: "Die größere Summe gehört zum schlechteren Modell." },
    { text: "Ist die Summe der Abweichungsquadrate 0, liegen alle Punkte genau auf der Parabel.", ok: true, why: "Jede einzelne Abweichung muss dann 0 sein." },
    { text: `Bei ${n} Messpunkten kann man mit der Regressionsparabel beliebig weit in die Zukunft vorhersagen.`, ok: false, why: "Außerhalb der Messdaten ist nicht gesichert, dass der Zusammenhang quadratisch bleibt." },
    { text: "Eine Parabel durch drei der Messpunkte passt immer besser als die Regressionsparabel.", ok: false, why: "Die Regressionsparabel hat die kleinste Summe der Abweichungsquadrate – eine Drei-Punkte-Parabel kann nicht besser sein." },
    { text: "GeoGebra liefert auch dann eine Regressionsparabel, wenn die Daten gar nicht quadratisch aussehen.", ok: true, why: "Das Werkzeug rechnet immer – ob das Modell passt, muss man selbst beurteilen." },
    { text: "Wenn a in der Regressionsparabel negativ ist, sind alle Messwerte negativ.", ok: false, why: "a bestimmt nur die Öffnung der Parabel, nicht das Vorzeichen der Werte." },
    { text: "Große Abweichungen zählen in der Summe der Abweichungsquadrate stärker als kleine.", ok: true, why: "Durch das Quadrieren wird aus 2 eine 4, aus 0,5 aber nur 0,25." },
  ];
  const t = pick(rng, pool.filter((c) => c.ok));
  const fs = sample(rng, pool.filter((c) => !c.ok), 3);
  const sOpts = shuffle(rng, [t.text, ...fs.map((c) => c.text)]);
  const rOpts = shuffle(rng, [t.why, fs[0].why, fs[1].why]);
  return {
    steps: [wr(st("Wähle die richtige Aussage über Regressionsparabeln und dazu die passende Begründung.", [
      text("Welche Aussage ist richtig?"),
      { t: "choice", options: sOpts, answer: [sOpts.indexOf(t.text)], mistakes: fs.map((c) => ({ option: sOpts.indexOf(c.text), message: c.why })) },
      text("Warum?"),
      { t: "choice", options: rOpts, answer: [rOpts.indexOf(t.why)], mistakes: [{ option: rOpts.indexOf(fs[0].why), message: "Diese Begründung stützt die gewählte Aussage nicht." }, { option: rOpts.indexOf(fs[1].why), message: "Diese Begründung stützt die gewählte Aussage nicht." }] },
    ], "Die Regressionsparabel ist so festgelegt, dass die Summe der Abweichungsquadrate möglichst klein wird. Prüfe jede Aussage daran und achte auf „immer“ oder „beliebig“.", `${t.text} – ${t.why}`,
      [wl("Aussage", t.text), wl("Begründung", t.why)]),
      "Lies jede Aussage einzeln: Folgt sie aus diesem Satz, widerspricht sie ihm, oder geht sie über die Messdaten hinaus? Wähle zuerst die Aussage, dann die Begründung dazu.")],
  };
}

function negJudge(rng: Rng): Judge {
  const kind = randInt(rng, 0, 5);
  // gemeinsame Ablenker (ähnlich lang wie die richtige Begründung, je mit eigener Rückmeldung)
  const verrechnet: W = { t: pick(rng, ["Ein Rechenfehler – Parabeln haben keine negativen Werte.", "Das muss ein Rechenfehler sein – Parabeln haben nie negative Werte.", "Hier muss ein Rechenfehler vorliegen, denn eine Parabel liefert nie negative Werte."]), m: "Nach unten geöffnete Parabeln liefern sehr wohl negative Werte – gerechnet wurde richtig." };
  const wertlos: W = { t: pick(rng, ["Das Modell ist wegen der negativen Werte unbrauchbar.", "Das Modell ist ganz unbrauchbar, weil es negative Werte liefert.", "Das ganze Modell ist unbrauchbar, weil es an irgendeiner Stelle negative Werte liefert."]), m: "Im Bereich der Messdaten beschreibt das Modell die Werte gut – es hat nur Grenzen." };
  if (kind === 0) {
    const v0 = pick(rng, [10, 12, 15, 20]), h0 = pick(rng, [1, 1.5, 2]);
    const T = retry(() => { const t = randInt(rng, 3, 6); return -5 * t * t + v0 * t + h0 < 0 ? t : null; });
    const h = r6(-5 * T * T + v0 * T + h0);
    return { ctx: "ball", intro: `Die Höhe eines senkrecht geworfenen Balls wird mit ${fml(`h(t) = -5t^2 + ${texNum(v0)}t + ${texNum(h0)}`)} beschrieben (t in s, h in m). Das Modell liefert ${fml(`h(${texNum(T)}) = ${texNum(h)}`)}.`, q: "Wie ist dieser Wert zu beurteilen?",
      hint: `Das Modell liefert h(${fmt(T)}) = ${fmt(h)} m. Kann eine Höhe in Wirklichkeit negativ sein, und wo gilt das Modell?`,
      right: `Nach ${T} s liegt der Ball am Boden – das Modell gilt nur im Flug.`, wrong: [{ t: `Nach ${T} s ist der Ball ${fmt(-h)} m tief in den Boden eingedrungen.`, m: "Ein Ball dringt nicht in den Boden ein – das Modell beschreibt nur den Flug." }, verrechnet, wertlos] };
  }
  if (kind === 1) {
    const a = pick(rng, [2, 3, 4]), t0 = pick(rng, [8, 10, 12]), w = pick(rng, [4, 5]);
    const tq = t0 + w + pick(rng, [1, 2]);
    const val = r6(-a * (tq - t0) ** 2 + a * w * w);
    return { ctx: "becken", intro: `Beim Ablassen eines Pools wird der Wasserstand (in cm) mit ${fml(`W(t) = -${texNum(a)}(t - ${texNum(t0)})^2 + ${texNum(a * w * w)}`)} beschrieben (t in min, gemessen von ${fml(`t = ${texNum(t0)}`)} bis ${fml(`t = ${texNum(t0 + w)}`)}).`, q: `Das Modell liefert ${fml(`W(${texNum(tq)}) = ${texNum(val)}`)}. Wie ist das zu beurteilen?`,
      hint: `Das Modell liefert W(${fmt(tq)}) = ${fmt(val)} cm. Kann ein Wasserstand negativ sein, und wo gilt das Modell?`,
      right: `Ab ¤t = ${t0 + w}¤ ist das Becken leer – weniger als 0 cm geht nicht.`, wrong: [{ t: "Das Becken hat dann ein Loch, deshalb wird der Wasserstand negativ.", m: "Auch mit Loch kann der Wasserstand nicht unter 0 cm fallen." }, verrechnet, wertlos] };
  }
  if (kind === 2) {
    const k = pick(rng, [2, 3, 4]), tq = pick(rng, [21, 22, 23]);
    const top = retry(() => { const t = pick(rng, [800, 900, 1000, 1200]); return 250 * k <= t - 50 && -k * 10 * (tq - 14) ** 2 + t < 0 ? t : null; });
    const val = -k * 10 * (tq - 14) ** 2 + top;
    return { ctx: "besucher", intro: `Die Zahl der Gäste in einem Freibad wird für die Öffnungszeit von 9 bis 19 Uhr mit ${fml(`B(t) = -${texNum(k * 10)}(t - 14)^2 + ${texNum(top)}`)} beschrieben (t in Uhr).`, q: `Das Modell liefert ${fml(`B(${texNum(tq)}) = ${texNum(val)}`)}. Wie ist das zu beurteilen?`,
      hint: `Das Modell liefert B(${fmt(tq)}) = ${fmt(val)}. Kann die Zahl der Gäste negativ sein, und wo gilt das Modell?`,
      right: "Negative Gästezahlen gibt es nicht – das Modell gilt nur tagsüber.", wrong: [{ t: "Die Zahl ist richtig, man muss nur das Minuszeichen davor weglassen.", m: "Das Weglassen des Minus ergibt keine sinnvolle Gästezahl – das Modell gilt dort nicht." }, verrechnet, wertlos] };
  }
  if (kind === 3) {
    const L = pick(rng, [5, 6, 7, 8]), a = pick(rng, [0.5, 2]), T = pick(rng, [2, 3]);
    const tq = T + randInt(rng, 3, 5);
    const val = r6(-a * (tq - T) ** 2 + L);
    if (val >= 0) return negJudge(rng);
    return { ctx: "stau", intro: `Die Länge eines Staus (in km) wird mit ${fml(`L(t) = -${texNum(a)}(t - ${texNum(T)})^2 + ${texNum(L)}`)} beschrieben (t in Stunden nach 6 Uhr).`, q: `Das Modell liefert ${fml(`L(${texNum(tq)}) = ${texNum(val)}`)}. Wie ist das zu beurteilen?`,
      hint: `Das Modell liefert L(${fmt(tq)}) = ${fmt(val)} km. Kann eine Länge negativ sein, und wo gilt das Modell?`,
      right: "Der Stau ist vorher aufgelöst – negative Längen gibt es nicht.", wrong: [{ t: "Der Stau hat sich in die Gegenrichtung verschoben – daher das Minus.", m: "Das Modell beschreibt nur die Länge in einer Richtung; negative Längen gibt es nicht." }, verrechnet, wertlos] };
  }
  if (kind === 4) {
    const S0 = pick(rng, [20, 30, 40]), c = pick(rng, [0.5, 2]);
    const tq = retry(() => { const t = randInt(rng, 5, 12); return S0 - c * t * t < 0 ? t : null; });
    return { ctx: "schnee", intro: `Die Schneehöhe (in cm) bei Tauwetter wird mit ${fml(`S(t) = ${texNum(S0)} - ${texNum(c)}t^2`)} beschrieben (t in Tagen).`, q: `Das Modell liefert ${fml(`S(${texNum(tq)}) = ${texNum(r6(S0 - c * tq * tq))}`)}. Wie ist das zu beurteilen?`,
      hint: `Das Modell liefert S(${fmt(tq)}) = ${fmt(r6(S0 - c * tq * tq))} cm. Kann eine Schneehöhe negativ sein, und wo gilt das Modell?`,
      right: "Ist der Schnee weg, bleibt die Höhe 0 – dort gilt das Modell nicht.", wrong: [{ t: "Der Schnee ist dann unter die Erdoberfläche gesunken.", m: "Schnee sinkt nicht in die Erde – die Höhe bleibt 0, sobald er geschmolzen ist." }, verrechnet, wertlos] };
  }
  const v = pick(rng, [2, 3, 4]);
  const val = r6(0.01 * v * v + 0.2 * v - 1.5);
  return { ctx: "bremsweg", intro: `Ein Modell für den Bremsweg eines Fahrrads lautet ${fml("s(v) = 0{,}01v^2 + 0{,}2v - 1{,}5")} (v in km/h, s in m). Es wurde aus Messungen zwischen 15 und 30 km/h bestimmt.`, q: `Für ${fml(`v = ${texNum(v)}`)} km/h liefert das Modell ${fml(`s = ${texNum(val)}`)} m. Wie ist das zu beurteilen?`,
    hint: `Das Modell liefert s(${fmt(v)}) = ${fmt(val)} m. Kann ein Bremsweg negativ sein, und wo gilt das Modell?`,
    right: "Für so kleine Tempi gibt es keine Messwerte – dort passt es nicht.", wrong: [{ t: "Das Fahrrad rollt beim Bremsen ein Stück rückwärts.", m: "Ein bremsendes Fahrrad rollt nicht rückwärts – der Wert liegt außerhalb der Messdaten." }, verrechnet, wertlos] };
}
function farJudge(rng: Rng): Judge {
  const kind = randInt(rng, 0, 5);
  const sicher: W = { t: "Die Vorhersage ist sicher, weil die Parabel die Messwerte sehr gut trifft.", m: "Gut zu den Messwerten passen heißt nicht, dass der Verlauf weit außerhalb genauso bleibt." };
  const runden: W = { t: "Man muss die Koeffizienten nur genauer runden, dann stimmt die Vorhersage.", m: "Das Problem ist nicht die Rundung, sondern der große Abstand zu den Messdaten." };
  if (kind === 0) {
    const w = pick(rng, [5, 6, 8]), t = pick(rng, [30, 40, 52]), h = pick(rng, [12, 15, 18]) * t;
    return { ctx: "pflanze", intro: `Das Wachstum einer Sonnenblume wurde ${w} Wochen lang gemessen und mit einer Regressionsparabel beschrieben. Für Woche ${t} sagt das Modell eine Höhe von ${fmt(h)} cm voraus.`, q: "Wie ist diese Vorhersage zu beurteilen?",
      hint: `Für Woche ${fmt(t)} sagt das Modell ${fmt(h)} cm voraus. Liegt das noch im Bereich der ${fmt(w)} Messwochen?`,
      right: pick(rng, [`Woche ${t} liegt weit außerhalb der Messdaten.`, `Woche ${t} liegt weit außerhalb der Messdaten – dann ist die Pflanze längst verblüht.`]), wrong: [sicher, runden, { t: "Das Modell ist auch in den gemessenen Wochen falsch.", m: "In den gemessenen Wochen passt das Modell gut zu den Werten." }] };
  }
  if (kind === 1) {
    const y0 = pick(rng, [2018, 2019, 2020]), y = pick(rng, [2040, 2050, 2060, 2070]);
    return { ctx: "app", intro: `Die Zahl der Nutzer einer App wurde von ${y0} bis ${y0 + 5} erfasst und mit einer Regressionsparabel beschrieben. Für ${y} sagt das Modell mehr Nutzer voraus, als es Menschen auf der Erde gibt.`, q: "Was folgt daraus?",
      hint: `Für ${fmt(y)} sagt das Modell mehr Nutzer voraus, als es Menschen gibt. Liegt ${fmt(y)} noch im Bereich der Messdaten?`,
      right: `${y} liegt weit hinter den Messdaten – dort gilt das Modell nicht mehr.`, wrong: [{ t: "Bis dahin wächst die Weltbevölkerung eben so stark.", m: "So schnell wächst die Weltbevölkerung nicht – das Modell gilt dort nicht." }, runden, sicher] };
  }
  if (kind === 2) {
    const m = pick(rng, [8, 10, 12]), x = pick(rng, [40, 50, 60, 80]);
    return { ctx: "ball-weit", intro: `Die Flugbahn eines Balls wurde zwischen 0 m und ${m} m Entfernung gemessen und mit einer nach unten geöffneten Regressionsparabel beschrieben. Für ${x} m Entfernung liefert das Modell die Höhe −${fmt(x * pick(rng, [2, 3, 4]))} m.`, q: "Wie ist dieser Wert zu beurteilen?",
      hint: `Für ${fmt(x)} m liefert das Modell eine negative Höhe. Liegt ${fmt(x)} m noch im Bereich der Messdaten (0 bis ${fmt(m)} m)?`,
      right: `Bei ${x} m ist der Ball längst gelandet – dort gilt das Modell nicht.`, wrong: [{ t: `Bei ${x} m ist der Ball tief in den Boden eingedrungen.`, m: "Ein Ball dringt nicht in den Boden ein – das Modell beschreibt nur den Flug." }, runden, sicher] };
  }
  if (kind === 3) {
    const a0 = pick(rng, [1, 2, 3]), age = pick(rng, [30, 40, 50]), cm = pick(rng, [310, 380, 450, 520]);
    return { ctx: "koerpergroesse", intro: `Die Körpergröße eines Kindes wurde vom ${a0}. bis zum ${a0 + 6}. Lebensjahr gemessen und mit einer Regressionsparabel beschrieben. Für das Alter von ${age} Jahren sagt das Modell ${fmt(cm)} cm voraus.`, q: "Wie ist diese Vorhersage zu beurteilen?",
      hint: `Für das Alter ${fmt(age)} sagt das Modell ${fmt(cm)} cm voraus. Liegt das noch im Bereich der Messdaten?`,
      right: pick(rng, ["Menschen wachsen nicht ewig – das Modell gilt dort nicht.", "Menschen wachsen nicht ewig – so weit außerhalb der Messdaten gilt das Modell nicht."]), wrong: [sicher, runden, { t: "Das Modell ist auch für die gemessenen Jahre falsch.", m: "Für die gemessenen Jahre passt das Modell gut zu den Werten." }] };
  }
  if (kind === 4) {
    const h0 = pick(rng, [6, 7, 8]), hq = pick(rng, [20, 22, 23]), T = pick(rng, [45, 55, 70]);
    return { ctx: "temperatur", intro: `An einem Frühlingstag wurde die Temperatur von ${h0} bis 12 Uhr gemessen. Die Regressionsparabel sagt für ${hq} Uhr ${T} °C voraus.`, q: "Wie ist diese Vorhersage zu beurteilen?",
      hint: `Für ${fmt(hq)} Uhr sagt das Modell ${fmt(T)} °C voraus. Liegt das noch im Bereich der Messzeit (${fmt(h0)} bis 12 Uhr)?`,
      right: `${hq} Uhr liegt weit außerhalb der Messzeit – abends wird es wieder kühler.`, wrong: [sicher, runden, { t: "Das Modell ist auch am Vormittag falsch.", m: "Am Vormittag passt das Modell gut zu den Messwerten." }] };
  }
  const d = pick(rng, [5, 6, 7]), n = pick(rng, [60, 90, 120]), k = pick(rng, [2000, 3500, 5000]);
  return { ctx: "fahrrad", intro: `Die Strecke, die ein Radfahrer beim Anfahren zurücklegt, wurde ${d} Sekunden lang gemessen und mit einer Regressionsparabel beschrieben. Für ${n} Sekunden sagt das Modell ${fmt(k)} m voraus.`, q: "Wie ist diese Vorhersage zu beurteilen?",
    hint: `Für ${fmt(n)} Sekunden sagt das Modell ${fmt(k)} m voraus. Liegt das noch im Bereich der ${fmt(d)} Messsekunden?`,
    right: pick(rng, ["Später fährt er etwa gleich schnell – dort passt es nicht.", "Später fährt der Radfahrer etwa gleich schnell – so weit hinaus passt das Modell nicht."]), wrong: [sicher, runden, { t: "Das Modell ist auch in den ersten Sekunden falsch.", m: "In den ersten Sekunden passt das Modell gut zu den Messwerten." }] };
}

// ===========================================================================
// Registrierung

export const k9ParabelnBlocks: BlockDef[] = [
  { id: "parabel-quadratisch-erkennen", levels: ALL, generate: quadErkennen },
  { id: "parabel-punkt-pruefen", levels: ALL, generate: punktPruefen },
  { id: "parabel-wertetabelle", levels: ALL, generate: wertetabelle },
  { id: "parabel-streckfaktor-ablesen", levels: ALL, generate: streckfaktor },
  { id: "parabel-a-wirkung", levels: ALL, generate: aWirkung },
  { id: "parabel-ziehen-a", levels: ALL, generate: ziehenA },
  { id: "parabel-eigenschaften", levels: ALL, generate: eigenschaften },
  { id: "parabel-y-scheitel", levels: ALL, generate: yScheitel },
  { id: "parabel-y-verschieben", levels: ALL, generate: yVerschieben },
  { id: "parabel-y-zeichnen", levels: ALL, generate: yZeichnen },
  { id: "parabel-y-nullstellen", levels: ALL, generate: yNullstellen },
  { id: "parabel-x-scheitel", levels: ALL, generate: xScheitel },
  { id: "parabel-x-gleichung", levels: ALL, generate: xGleichung },
  { id: "parabel-x-zeichnen", levels: ALL, generate: xZeichnen },
  { id: "parabel-x-punktprobe", levels: ALL, generate: xPunktprobe },
  { id: "parabel-x-fehler", levels: ALL, generate: xFehler },
  { id: "scheitel-ablesen", levels: ALL, generate: scheitelAblesen },
  { id: "scheitel-gleichung-aufstellen", levels: ALL, generate: scheitelGleichung },
  { id: "scheitel-verschiebung-beschreiben", levels: ALL, generate: verschiebungBeschreiben },
  { id: "scheitel-parabel-einstellen", levels: ALL, generate: parabelEinstellen },
  { id: "scheitel-skizzieren", levels: ALL, generate: scheitelSkizzieren },
  { id: "scheitel-graph-zuordnen", levels: ALL, generate: graphZuordnen },
  { id: "scheitel-extremum-nullstellen", levels: ALL, generate: extremumNullstellen },
  { id: "qfkt-form-erkennen", levels: ALL, generate: formErkennen },
  { id: "qfkt-ausmultiplizieren", levels: ALL, generate: ausmultiplizieren },
  { id: "qfkt-quadratische-ergaenzung", levels: ALL, generate: quadErgaenzung },
  { id: "qfkt-nullstellen-faktorisiert", levels: ALL, generate: nullstellenFakt },
  { id: "qfkt-faktorisiert-aufstellen", levels: ALL, generate: faktAufstellen },
  { id: "qfkt-scheitel-aus-nullstellen", levels: ALL, generate: scheitelAusNullstellen },
  { id: "qfkt-formen-wechseln", levels: ALL, generate: formenWechseln },
  { id: "qfkt-parameter-deuten", levels: ALL, generate: parameterDeuten },
  { id: "regression-drei-punkte", levels: ALL, generate: dreiPunkte },
  { id: "regression-anpassen", levels: ALL, generate: anpassen },
  { id: "regression-ergebnis-eintragen", levels: ALL, generate: ergebnisEintragen },
  { id: "regression-guete", levels: ALL, generate: guete },
  { id: "regression-modell-beurteilen", levels: ALL, generate: modellBeurteilen },
];
