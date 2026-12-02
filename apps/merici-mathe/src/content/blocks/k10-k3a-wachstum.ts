// Klasse 10 · Kapitel 3 Exponentielle Zusammenhänge, 3.1–3.3
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md.
// Exponentielles Wachstum (Tabellen, rekursiv/explizit, Graphen), Wachstumsrate und Zinseszins, exponentielle Abnahme.
// Taschenrechner = eigenes Gerät: Felder mit Rundungsvorgabe (rgap, answer ungerundet), Geldfelder auf Cent.
// Anweisungen sind reiner Text – Formeln stehen im Inhalt ($…$ bzw. t: "math").

import type { BlockDef, Content, Inline, Level, MathSlot, Mistake, Rng, SelectGap } from "../types";
import {
  $, ACCOUNTS, ACCOUNTS_NOM, after, card, choice, coin, type Coord, DECAY, type Draft, dur, eur, explT, GROW, mk, moneyGap, occasionFor,
  NAMES, nf, pct, pick, powT, randInt, retry, rgap, roundTo, sample, SAVERS, sel, shuffle, startOf, step, tbl, texNum, text, TIME, wl, xgap,
} from "./util-k10-k3";
import { texFixBlocks } from "./util-texfix";

const ALL: Level[] = [1, 2, 3];
const nice = (v: number, d = 2) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-6;
/** gerundet mit festen Nachkommastellen (1,0230) */
const fx = (v: number, d: number) => roundTo(v, d).toFixed(d).replace(".", ",");
/** Größe mit Einheit im Text („84 mg“); Zählgrößen ohne Einheit bleiben reine Zahlen */
/** B(n) = b₀ · bⁿ als TeX, mit Einheit am Anfangswert */
const explU = (b0: number, b: number, unit: string) => `B(n) = ${texNum(b0)}${quTex(unit)} \\cdot ${powT(b, "n")}`;
const qu = (s: string, unit: string) => (unit ? `${s} ${unit}` : s);
/** Einheit als TeX-Zusatz („\\,\\text{mg}“, „\\,\\text{m}^{2}“) */
const quTex = (unit: string) => (!unit ? "" : unit === "°C" ? "\\,{}^\\circ\\text{C}" : /[²³]$/.test(unit) ? `\\,\\text{${unit.slice(0, -1)}}^{${unit.endsWith("²") ? 2 : 3}}` : `\\,\\text{${unit}}`);
const nom = (acc: string) => acc.replace(/^den /, "der ");
const cleanNum = (v: number) => Math.round(v * 1e9) / 1e9;
const seq = (b0: number, b: number, n: number) => Array.from({ length: n }, (_, i) => cleanNum(b0 * b ** i));
const math = (tex: string, slots?: MathSlot[], align?: "left" | "center"): Content =>
  ({ t: "math", tex, ...(slots?.length ? { slots } : {}), ...(align ? { align } : {}) });

// ===========================================================================
// 3.1 Exponentielles Wachstum

// expwachs-erkennen ------------------------------------------------------------

const KIND_OPTS3 = ["linear", "exponentiell", "keins von beiden"];
const KIND_OPTS4 = ["linear", "exponentiell", "näherungsweise exponentiell", "keins von beiden"];

function erkennen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, level === 1 ? GROW : GROW.filter((c) => !c.count && c.key !== "schimmel"));
  const cols = level === 3 ? 5 : 4;
  type Kind = "lin" | "exp" | "keins" | "naeh";
  const kind: Kind = level === 1 ? pick(rng, ["lin", "exp"] as Kind[]) : level === 2 ? pick(rng, ["lin", "exp", "keins"] as Kind[]) : pick(rng, ["lin", "lin", "exp", "exp", "naeh", "naeh", "keins"] as Kind[]);
  const vals = retry((): number[] | null => {
    if (level === 1) {
      if (kind === "exp") { const b = pick(rng, [2, 3]); return seq(randInt(rng, 2, b === 2 ? 15 : 8), b, cols); }
      const d = pick(rng, [5, 5, 3, 4, 6]); const b0 = randInt(rng, 2, 30); return seq(b0, 1, cols).map((_, i) => b0 + d * i);
    }
    if (level === 2) {
      if (kind === "exp") { const b = pick(rng, [1.5, 1.5, 2.5, 1.2]); const v = seq(randInt(rng, 1, 20) * 2, b, cols); return v.every((x) => nice(x, 2)) ? v : null; }
      if (kind === "lin") { const d = pick(rng, [1.5, 2.5, 0.8, 1.2, 3.5, 0.6]); const b0 = randInt(rng, 10, 90) / 10; return seq(b0, 1, cols).map((_, i) => cleanNum(b0 + d * i)); }
      // keins: Differenzen wachsen um einen festen Betrag (quadratisch) oder wechseln
      const b0 = randInt(rng, 2, 12); const d0 = randInt(rng, 1, 4); const dd = pick(rng, [1, 2, 0.5]);
      const v = [b0]; for (let i = 1; i < cols; i++) v.push(cleanNum(v[i - 1] + d0 + dd * (i - 1)));
      const q = v.slice(1).map((x, i) => roundTo(x / v[i], 2));
      return Math.max(...q) - Math.min(...q) >= 0.1 ? v : null;
    }
    if (kind === "exp") { const b = pick(rng, [1.2, 1.1, 1.25, 1.4]); const v = seq(randInt(rng, 2, 80) * 5, b, cols); return v.every((x) => nice(x, 2)) && v[cols - 1] < 1000 ? v : null; }
    if (kind === "lin") { const d = randInt(rng, 3, 40) / 2; const b0 = randInt(rng, 10, 80); return seq(b0, 1, cols).map((_, i) => cleanNum(b0 + d * i)); }
    if (kind === "naeh") {
      const b = pick(rng, [1.1, 1.15, 1.2, 1.25, 1.3]); const b0 = randInt(rng, 40, 120);
      const v = seq(b0, b, cols).map((x) => Math.round(x * (1 + (rng() - 0.5) * 0.03)));
      const q = v.slice(1).map((x, i) => roundTo(x / v[i], 2));
      const d = v.slice(1).map((x, i) => x - v[i]);
      return new Set(q).size > 1 && Math.max(...q) - Math.min(...q) <= 0.04 && new Set(d).size > 1 ? v : null;
    }
    // keins (Stufe 3): Quotienten fallen deutlich (Wachstum bremst)
    const b0 = randInt(rng, 40, 100); const fs = [pick(rng, [1.6, 1.5]), 1.35, 1.2, 1.08];
    const v = [b0]; for (let i = 1; i < cols; i++) v.push(Math.round(v[i - 1] * fs[i - 1]));
    return v;
  });
  const diffs = vals.slice(1).map((x, i) => cleanNum(x - vals[i]));
  const quots = vals.slice(1).map((x, i) => x / vals[i]);
  const opts = level === 3 ? KIND_OPTS4 : KIND_OPTS3;
  const ansIdx = { lin: 0, exp: 1, naeh: 2, keins: level === 3 ? 3 : 2 }[kind];
  const dGap = (d: number, i: number) => xgap(d, [mk(-d, "Rechne neuer Wert minus alter Wert.", `Du hast ${nf(vals[i])} − ${nf(vals[i + 1])} gerechnet – die Differenz ist B(n) − B(n − 1).`, "wachs.differenz-vorzeichen")]);
  const qGap = (q: number, i: number) => rgap(q, 2, [mk(vals[i] / vals[i + 1], "Teile den neuen Wert durch den alten.", `Du hast ${nf(vals[i])} : ${nf(vals[i + 1])} gerechnet – der Quotient ist B(n) : B(n − 1).`, "wachs.quotient-kehrwert")]);
  const choiceMsg: Record<string, string> = {
    linear: "Linear heißt: gleiche Differenzen. Sind alle Differenzen gleich?",
    exponentiell: level === 3 ? "Exponentiell heißt: genau gleiche Quotienten. Sind sie wirklich alle gleich?" : "Exponentiell heißt: gleiche Quotienten. Sind alle Quotienten gleich?",
    "näherungsweise exponentiell": "Schwanken die Quotienten nur ganz leicht um einen Wert – oder ändern sie sich deutlich?",
    "keins von beiden": "Schau noch einmal: Ist eine der beiden Zeilen konstant (oder fast konstant)?",
  };
  const ch = { t: "choice" as const, options: opts, answer: [ansIdx], mistakes: opts.map((o, i) => ({ option: i, message: choiceMsg[o] })).filter((m) => m.option !== ansIdx) };
  const head: Inline[][] = [[`n (${ctx.time.pl})`], ...vals.map((_, i) => [String(i)])];
  const table = tbl(head, [
    [["B(n)"], ...vals.map((v) => [nf(v)])],
    [["Differenz B(n) − B(n − 1)"], ["–"], ...diffs.map((d, i) => [dGap(d, i)])],
    [["Quotient B(n) : B(n − 1)"], ["–"], ...quots.map((q, i) => [qGap(q, i)])],
  ]);
  const why = {
    lin: `Die Differenzen sind alle ${nf(diffs[0])} – gleiche Zunahme je Zeitschritt: linear.`,
    exp: `Die Quotienten sind alle ${nf(roundTo(quots[0], 4))} – gleicher Faktor je Zeitschritt: exponentiell.`,
    naeh: `Die Quotienten liegen alle nahe bei ${fx(quots.reduce((a, b) => a + b, 0) / quots.length, 2)} (gerundete Messwerte), die Differenzen wachsen: näherungsweise exponentiell.`,
    keins: "Weder die Differenzen noch die Quotienten sind (annähernd) gleich: keins von beiden.",
  }[kind];
  return {
    context: "wachstum: " + ctx.key,
    intro: [text(`${ctx.thing} wird ${ctx.time.every} gemessen (n = Zeit in ${ctx.time.dat}${ctx.unit ? `, B(n) in ${ctx.unit}` : ""}).`)],
    steps: [{ ...step("Berechne Differenzen und Quotienten (Quotienten auf Hundertstel gerundet) und entscheide, welches Wachstum vorliegt.", [table, text("Das Wachstum ist …"), ch],
      `Nimm die ersten drei Bestände ${nf(vals[0])}, ${nf(vals[1])}, ${nf(vals[2])}: Wächst die Reihe um dieselbe Zahl oder mit demselben Verhältnis?`, why, [
        wl("Differenzen", `Neuer minus alter Wert: ${diffs.map(nf).join("; ")}.`),
        wl("Quotienten", `Neuer durch alten Wert: ${quots.map((q) => fx(q, 2)).join("; ")}.`),
        wl("Entscheiden", why),
      ]), hintRetry: `Rechne zuerst ${nf(vals[1])} − ${nf(vals[0])} und ${nf(vals[1])} : ${nf(vals[0])}. Wiederhole das für das nächste Paar und achte darauf, welche Zahl ${kind === "naeh" ? "fast gleich bleibt" : "gleich bleibt"}.` }],
  };
}

// expwachs-tabelle-ergaenzen -----------------------------------------------------

function tabelleErgaenzen(level: Level, rng: Rng): Draft {
  const bMs = (given: [number, number], b: number): Mistake[] => [
    mk(given[1] - given[0], "Gesucht ist der Faktor – teile, statt zu subtrahieren.", `${nf(given[1])} − ${nf(given[0])} ist die Zunahme, nicht der Faktor.`, "wachs.differenz-statt-faktor"),
    mk(given[0] / given[1], "Teile den späteren Wert durch den früheren.", "Du hast den früheren durch den späteren Wert geteilt – das ergibt den Kehrwert des Faktors.", "wachs.quotient-kehrwert"),
    mk(b * b, "Achte darauf, über wie viele Zeitschritte der Quotient geht.", "Du hast zweimal mit dem Faktor multipliziert. Von einem Wert zum nächsten ist es aber nur ein Zeitschritt.", "wachs.schritte"),
  ];
  const vGap = (v: number, prev: number, b: number, back = false) => xgap(v, back
    ? [mk(prev * b, "Rückwärts wird geteilt, nicht multipliziert.", `Vom späteren Wert zum früheren geht es durch den Faktor ${nf(b)} – nicht mal.`, "wachs.rueckwaerts-mal"), mk(prev - (prev * b - prev), "Rückwärts teilst du durch den Faktor.", "Rückwärts entsteht der frühere Wert durch Teilen durch den Faktor. Die Zunahme war ja schon der Faktor mal dem früheren Wert.", "wachs.rueckwaerts-linear")]
    : [mk(prev + (prev - prev / b), "Exponentiell: Multipliziere mit dem Faktor, statt dieselbe Zunahme zu addieren.", "Du hast die gleiche Zunahme wie im Schritt davor addiert – das wäre lineares Wachstum.", "wachs.linear-statt-exp")], { width: Math.max(5, nf(v).length + 1) });
  if (level === 1) {
    const b = pick(rng, [2, 3, 4, 2, 3]);
    const b0 = randInt(rng, 2, b === 4 ? 20 : b === 3 ? 30 : 60);
    const v = seq(b0, b, 5);
    const table = tbl([["n"], ...v.map((_, i) => [String(i)])], [[["B(n)"], [nf(v[0])], [nf(v[1])], ...v.slice(2).map((x, i) => [vGap(x, v[i + 1], b)])]]);
    return {
      steps: [step("Bestimme den Wachstumsfaktor und ergänze die Tabelle.", [text("Der Bestand wächst exponentiell."), table, text("Wachstumsfaktor b = ", xgap(b, bMs([v[0], v[1]], b).slice(0, 2)))],
        "Durch welche Zahl kommst du von B(0) zu B(1)?", `b = ${nf(v[1])} : ${nf(v[0])} = ${nf(b)}; jeder Wert ist das ${nf(b)}-Fache des vorigen.`, [
          wl("Faktor", `b = B(1) : B(0) = ${nf(v[1])} : ${nf(v[0])} = ${nf(b)}.`),
          wl("Vorwärts", `Immer mal ${nf(b)}: ${v.slice(1).map(nf).join(" → ")}.`),
        ])],
    };
  }
  if (level === 2) {
    const { b, v } = retry(() => {
      const b = pick(rng, [1.5, 2.5, 1.2, 1.25, 1.5, 2.5, 3.5, 1.4]);
      const grid = { 1.5: 2, 2.5: 2, 1.2: 5, 1.25: 4, 3.5: 2, 1.4: 5 }[b as 1.5]!;
      const b0 = randInt(rng, 1, 60) * grid;
      const v = seq(b0, b, 5);
      return v.every((x) => nice(x, 2)) && v[4] < 20000 ? { b, v } : null;
    });
    const row: Inline[][] = [["B(n)"], [vGap(v[0], v[1], b, true)], [nf(v[1])], [nf(v[2])], [vGap(v[3], v[2], b)], [vGap(v[4], v[3], b)]];
    return {
      steps: [step("Bestimme den Wachstumsfaktor und ergänze die Tabelle – auch rückwärts.", [text("Der Bestand wächst exponentiell."), tbl([["n"], ...v.map((_, i) => [String(i)])], [row]), text("Wachstumsfaktor b = ", xgap(b, bMs([v[1], v[2]], b).slice(0, 2)))],
        "Vorwärts multiplizierst du mit b. Wie kommst du von B(1) zurück zu B(0)?", `b = ${nf(v[2])} : ${nf(v[1])} = ${nf(b)}; B(0) = ${nf(v[1])} : ${nf(b)} = ${nf(v[0])}.`, [
          wl("Faktor", `b = B(2) : B(1) = ${nf(v[2])} : ${nf(v[1])} = ${nf(b)}.`),
          wl("Rückwärts", `B(0) = B(1) : b = ${nf(v[1])} : ${nf(b)} = ${nf(v[0])}.`),
          wl("Vorwärts", `B(3) = ${nf(v[2])} · ${nf(b)} = ${nf(v[3])}, B(4) = ${nf(v[3])} · ${nf(b)} = ${nf(v[4])}.`),
        ])],
    };
  }
  // Stufe 3: Lücken zwischen den gegebenen Werten
  const variant = pick(rng, ["b1b3", "b0b2"] as const);
  const { b, v } = retry(() => {
    const b = variant === "b1b3" ? pick(rng, [1.5, 2, 3, 1.2, 2.5, 1.1, 1.3, 1.4]) : pick(rng, [1.5, 2, 2.5, 3]);
    const grid: Record<number, number> = variant === "b1b3" ? { 1.5: 16, 2: 1, 3: 1, 1.2: 25, 2.5: 16, 1.1: 100, 1.3: 100, 1.4: 25 } : { 1.5: 64, 2: 1, 2.5: 64, 3: 1 };
    const b0 = randInt(rng, 1, Math.max(1, Math.floor(400 / grid[b]))) * grid[b];
    const v = seq(b0, b, variant === "b1b3" ? 5 : 7);
    return v.every((x) => nice(x, 2)) && v[v.length - 1] < 50000 ? { b, v } : null;
  });
  if (variant === "b1b3") {
    const q = v[3] / v[1];
    const row: Inline[][] = [["B(n)"], [vGap(v[0], v[1], b, true)], [nf(v[1])], [xgap(v[2], [mk((v[1] + v[3]) / 2, "Der Mittelwert passt nur bei linearem Wachstum.", `(${nf(v[1])} + ${nf(v[3])}) : 2 ist die Mitte bei gleicher Zunahme – hier wächst der Bestand aber mit gleichem Faktor.`, "wachs.mittelwert")])], [nf(v[3])], [vGap(v[4], v[3], b)]];
    return {
      steps: [{ ...step("Bestimme den Wachstumsfaktor pro Zeitschritt und ergänze die Tabelle.", [text("Der Bestand wächst exponentiell."), tbl([["n"], ...v.map((_, i) => [String(i)])], [row]), text("Wachstumsfaktor b = ", xgap(b, [mk(q, "Von B(1) bis B(3) sind es zwei Zeitschritte.", `${nf(v[3])} : ${nf(v[1])} = ${nf(q)} ist der Faktor für zwei Schritte – also b · b.`, "wachs.schritte"), mk(q / 2, "Zwei Schritte bedeuten b · b = b² – nicht 2 · b.", "Du hast den Faktor für zwei Schritte halbiert. Bei zwei gleichen Faktoren brauchst du aber die Quadratwurzel.", "wachs.halbiert")]))],
        `Starte bei ${nf(v[1])}: Von n = 1 bis n = 3 sind es zwei Zeitschritte. Welche Potenz von b gehört dazu?`, `b² = ${nf(v[3])} : ${nf(v[1])} = ${nf(q)}, also b = √${nf(q)} = ${nf(b)}.`, [
          wl("Zwei Schritte", `B(3) : B(1) = ${nf(v[3])} : ${nf(v[1])} = ${nf(q)} = b².`),
          wl("Wurzel", `b = √${nf(q)} = ${nf(b)}.`),
          wl("Ergänzen", `B(0) = ${nf(v[1])} : ${nf(b)} = ${nf(v[0])}; B(2) = ${nf(v[1])} · ${nf(b)} = ${nf(v[2])}; B(4) = ${nf(v[3])} · ${nf(b)} = ${nf(v[4])}.`),
        ]), hintRetry: `Zwischen B(1) = ${nf(v[1])} und B(3) = ${nf(v[3])} liegen zwei Schritte. Rechne ${nf(v[3])} : ${nf(v[1])}, das ist b · b.` }],
    };
  }
  const ts = [0, 1, 2, 4, 6];
  const q = v[2] / v[0];
  const row: Inline[][] = [["B(t)"], [nf(v[0])], [vGap(v[1], v[0], b)], [nf(v[2])], [xgap(v[4], [mk(v[2] * q * q, "Von t = 2 bis t = 4 sind es nur 2 Stunden.", "q ist der Faktor für zwei Stunden. Von t = 2 bis t = 4 kommt dieser Faktor nur einmal dazu – du hast ihn zweimal angewendet.", "wachs.schritte"), mk(v[2] + (v[2] - v[0]), "Exponentiell: mit dem Faktor multiplizieren, nicht die Zunahme addieren.", "Du hast die Zunahme der ersten zwei Stunden noch einmal addiert. Beim exponentiellen Wachstum wird stattdessen mit dem Faktor multipliziert.", "wachs.linear-statt-exp")])], [xgap(v[6], [mk(v[2] * q * q * q, "Von t = 2 bis t = 6 sind es 4 Stunden – also b⁴.", "Du hast einen Zeitschritt zu viel multipliziert. Von t = 2 bis t = 6 vergehen vier Stunden, das sind zwei Zwei-Stunden-Schritte.", "wachs.schritte")])]];
  return {
    steps: [{ ...step("Bestimme den Wachstumsfaktor pro Stunde und ergänze die Tabelle.", [text("Der Bestand wächst exponentiell. Die Zeit t ist in Stunden angegeben – die Zeitschritte in der Tabelle sind verschieden."), tbl([["t in h"], ...ts.map((t) => [String(t)])], [row]), text("Wachstumsfaktor pro Stunde b = ", xgap(b, [mk(q, "Von t = 0 bis t = 2 vergehen zwei Stunden.", `${nf(v[2])} : ${nf(v[0])} = ${nf(q)} ist der Faktor für zwei Stunden, also b².`, "wachs.schritte"), mk(q / 2, "Zwei Stunden bedeuten b · b = b² – nicht 2 · b.", "Du hast den Faktor für zwei Stunden halbiert. Bei zwei gleichen Faktoren ergibt sich der Einzelfaktor durch die Quadratwurzel, nicht durch Halbieren.", "wachs.halbiert")]))],
      `Starte bei ${nf(v[0])}: Von t = 0 bis t = 2 sind es zwei Stunden. Welche Potenz von b gehört dazu?`, `b² = ${nf(v[2])} : ${nf(v[0])} = ${nf(q)}, also b = ${nf(b)}.`, [
        wl("Faktor", `B(2) : B(0) = ${nf(q)} = b², also b = √${nf(q)} = ${nf(b)}.`),
        wl("Ergänzen", `B(1) = ${nf(v[0])} · ${nf(b)} = ${nf(v[1])}; B(4) = ${nf(v[2])} · ${nf(b)}² = ${nf(v[4])}; B(6) = ${nf(v[4])} · ${nf(b)}² = ${nf(v[6])}.`),
      ]), hintRetry: `Zwischen t = 0 und t = 2 liegen zwei Stunden. Rechne ${nf(v[2])} : ${nf(v[0])}, das ist b · b.` }],
  };
}

// expwachs-rekursiv --------------------------------------------------------------

const OPS = ["+", "·"];
const opGap = (isExp: boolean): SelectGap => sel(OPS, isExp ? 1 : 0, [{ option: isExp ? 0 : 1, message: isExp ? "Wird hier jedes Mal dasselbe addiert – oder mit derselben Zahl multipliziert?" : "Schau auf die Differenzen: Kommt jedes Mal dasselbe dazu?" }]);
const recT = (isExp: boolean, k: number) => (isExp ? `B(n) = ${texNum(k)} \\cdot B(n-1)` : `B(n) = B(n-1) + ${texNum(k)}`);

function rekursiv(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const isExp = coin(rng, 0.6);
    const k = isExp ? pick(rng, [1.5, 2, 3, 1.2, 2.5, 1.1]) : pick(rng, [4, 6, 12, 15, 25, 7.5, 2.5]);
    const b0 = retry(() => { const x = randInt(rng, 2, 60) * (isExp && [1.5, 2.5].includes(k) ? 4 : isExp && k === 1.2 ? 25 : 1); return x <= 1500 ? x : null; });
    const v = isExp ? seq(b0, k, 4) : [0, 1, 2, 3].map((i) => b0 + k * i);
    const gaps = v.slice(1).map((x, i) => xgap(x, isExp ? [mk(v[i] + k, "In der Formel steht „mal“ – multipliziere mit dem Faktor.", "Du hast den Faktor addiert. In der Formel steht aber ein Mal-Zeichen: Jeder Wert entsteht aus dem vorigen mal dem Faktor.", "rek.plus-statt-mal"), mk(b0 * k * (i + 1), "Rechne Schritt für Schritt: immer mit dem vorigen Wert.", `Du hast B(0) · ${nf(k)} · ${i + 1} gerechnet. Rekursiv heißt: B(${i + 1}) aus B(${i}).`, "rek.anfang-mal-n")] : [mk(v[i] * k, "In der Formel steht „plus“ – addiere.", "Du hast mit der Zunahme multipliziert. Hier kommt aber in jedem Schritt derselbe Betrag dazu – also addieren.", "rek.mal-statt-plus")], { width: 6 }));
    return {
      steps: [step("Berechne die Bestände mit der rekursiven Formel.", [math(`${recT(isExp, k)}, \\quad B(0) = ${texNum(b0)}`), tbl([["n"], ["0"], ["1"], ["2"], ["3"]], [[["B(n)"], [nf(b0)], ...gaps.map((g) => [g])]])],
        "Rekursiv: Jeder Bestand entsteht aus dem vorigen. Setze zuerst n = 1 ein.", isExp ? `Immer mal ${nf(k)}: ${v.map(nf).join(" → ")}.` : `Immer plus ${nf(k)}: ${v.map(nf).join(" → ")}.`, [
          wl("n = 1", isExp ? `B(1) = ${nf(k)} · B(0) = ${nf(k)} · ${nf(b0)} = ${nf(v[1])}.` : `B(1) = B(0) + ${nf(k)} = ${nf(b0)} + ${nf(k)} = ${nf(v[1])}.`),
          wl("weiter", isExp ? `B(2) = ${nf(k)} · ${nf(v[1])} = ${nf(v[2])}, B(3) = ${nf(k)} · ${nf(v[2])} = ${nf(v[3])}.` : `B(2) = ${nf(v[2])}, B(3) = ${nf(v[3])}.`),
        ])],
    };
  }
  const formula = (isExp: boolean, k: number, b0: number, kMs: Mistake[], b0Ms: Mistake[]) =>
    math(`B(n) = \\slot{0}\\;\\slot{1}\\;B(n-1), \\qquad B(0) = \\slot{2}`, [xgap(k, kMs), opGap(isExp), xgap(b0, b0Ms)]);
  if (level === 2) {
    const isExp = coin(rng);
    const k = isExp ? pick(rng, [1.5, 2, 3, 1.2, 1.25, 2.5]) : pick(rng, [3, 4, 6, 8, 12, 15, 2.5, 0.5]);
    const b0 = retry(() => { const x = randInt(rng, 2, 50) * (isExp && [1.5, 2.5].includes(k) ? 4 : isExp && k === 1.2 ? 25 : isExp && k === 1.25 ? 16 : 1); return x <= 2000 ? x : null; });
    const v = isExp ? seq(b0, k, 5) : [0, 1, 2, 3, 4].map((i) => cleanNum(b0 + k * i));
    const kMs = isExp ? [mk(v[1] - v[0], "Die Differenzen sind hier nicht gleich – schau auf die Quotienten.", "Du hast die Differenz gebildet. Der Faktor, mit dem jeder Wert vervielfacht wird, ist der Quotient zweier benachbarter Werte.", "rek.differenz-statt-faktor")] : [mk(v[1] / v[0], "Die Quotienten sind hier nicht gleich – schau auf die Differenzen.", "Du hast den Quotienten gebildet. Bei dieser Tabelle kommt in jedem Schritt derselbe Betrag dazu – das ist die Differenz.", "rek.faktor-statt-differenz")];
    const b0Ms = [mk(v[1], "B(0) ist der Wert bei n = 0.", "Du hast den Wert nach einem Schritt genommen. Der Startwert gehört zu n = 0.", "rek.startwert")];
    return {
      steps: [step("Stelle die rekursive Formel zur Tabelle auf. Trage die Zahl ein und wähle + oder ·.", [tbl([["n"], ...v.map((_, i) => [String(i)])], [[["B(n)"], ...v.map((x) => [nf(x)])]]), formula(isExp, k, b0, kMs, b0Ms)],
        `Vergleiche ${nf(v[1])} − ${nf(v[0])} mit ${nf(v[1])} : ${nf(v[0])}. Welche Rechnung liefert bei jedem Schritt dasselbe Ergebnis?`, isExp ? `Die Quotienten sind alle ${nf(k)}: B(n) = ${nf(k)} · B(n − 1), B(0) = ${nf(b0)}.` : `Die Differenzen sind alle ${nf(k)}: B(n) = ${nf(k)} + B(n − 1), B(0) = ${nf(b0)}.`, [
          wl("Prüfen", `Differenzen: ${v.slice(1).map((x, i) => nf(cleanNum(x - v[i]))).join("; ")}. Quotienten: ${v.slice(1).map((x, i) => fx(x / v[i], 2)).join("; ")}.`),
          wl("Formel", isExp ? `Gleicher Faktor ${nf(k)}: B(n) = ${nf(k)} · B(n − 1) mit B(0) = ${nf(b0)}.` : `Gleiche Zunahme ${nf(k)}: B(n) = ${nf(k)} + B(n − 1) (also B(n − 1) + ${nf(k)}) mit B(0) = ${nf(b0)}.`),
        ])],
    };
  }
  // Stufe 3: Sachtext
  const isExp = coin(rng);
  const name = pick(rng, NAMES);
  let intro = "", unit = "", ctxKey = "", k = 0, b0 = 0, d = 0;
  if (isExp) {
    const s = pick(rng, [
      { key: "follower", t: (b0: number, k: number) => `Ein Schulkanal hat ${nf(b0)} Follower. Die Zahl wächst jeden Monat um den Faktor ${nf(k)}.`, b0: [80, 400], k: [1.2, 1.1, 1.5, 1.25], u: "", d: 0 },
      { key: "algen", t: (b0: number, k: number) => `Auf einem Teich bedecken Algen ${nf(b0)} m². Die Fläche wächst jeden Monat um den Faktor ${nf(k)}.`, b0: [2, 12], k: [1.2, 1.5, 1.4], u: "m²", d: 1 },
      { key: "kaninchen", t: (b0: number, k: number) => `Auf einer Insel leben ${nf(b0)} Kaninchen. Ihre Zahl wächst jeden Monat um den Faktor ${nf(k)}.`, b0: [20, 60], k: [1.2, 1.1, 1.3], u: "", d: 0 },
      { key: "video", t: (b0: number, k: number) => `Ein Video hat ${nf(b0)} Aufrufe. Die Zahl wächst jeden Monat um den Faktor ${nf(k)}.`, b0: [200, 900], k: [1.2, 1.5, 1.8], u: "", d: 0 },
    ]);
    // nur Werte, bei denen schrittweises Runden dasselbe Ergebnis gibt wie Runden am Ende
    [b0, k] = retry(() => {
      const x0 = randInt(rng, s.b0[0], s.b0[1]), kk = pick(rng, s.k);
      let x = x0; for (let i = 0; i < 4; i++) x = roundTo(x * kk, s.d);
      return roundTo(x0 * kk ** 4, s.d) === x ? [x0, kk] : null;
    });
    intro = s.t(b0, k); unit = s.u; ctxKey = s.key; d = s.d;
  } else {
    const s = pick(rng, [
      { key: "sparen", t: (b0: number, k: number) => `${name} hat ${nf(b0)} € im Sparschwein und legt jeden Monat ${nf(k)} € dazu.`, b0: [10, 120], k: [10, 15, 20, 25, 30], u: "€" },
      { key: "baum", t: (b0: number, k: number) => `Ein junger Baum ist ${nf(b0)} cm hoch und wächst jeden Monat ${nf(k)} cm.`, b0: [40, 150], k: [2, 3, 4, 5], u: "cm" },
      { key: "wasser", t: (b0: number, k: number) => `In einer Regentonne stehen ${nf(b0)} Liter Wasser. Jeden Monat kommen durch Regen etwa ${nf(k)} Liter dazu.`, b0: [20, 80], k: [15, 20, 25, 30], u: "l" },
      { key: "karten", t: (b0: number, k: number) => `${name} hat ${nf(b0)} Sammelkarten und bekommt jeden Monat ${nf(k)} neue dazu.`, b0: [30, 200], k: [5, 8, 10, 12], u: "" },
    ]);
    b0 = randInt(rng, s.b0[0], s.b0[1]); k = pick(rng, s.k); intro = s.t(b0, k); unit = s.u; ctxKey = s.key;
  }
  const v4 = isExp ? b0 * k ** 4 : b0 + 4 * k;
  const ans = isExp ? rgap(v4, d, [mk(b0 + 4 * k, "Hier wird multipliziert, nicht addiert.", "Du hast die Zunahme viermal addiert. „Um den Faktor“ heißt: Jeder Monat multipliziert erneut mit derselben Zahl.", "rek.plus-statt-mal"), mk(b0 * k * 4, "Viermal mit dem Faktor multiplizieren heißt · k⁴, nicht · 4k.", `${nf(b0)} · ${nf(k)} · 4 wäre „viermal so viel wie nach einem Monat“ – aber jeder Monat multipliziert erneut.`, "rek.anfang-mal-n"), mk(b0 * k ** 3, "Zähle die Monate: B(4) braucht vier Schritte.", "Du hast einen Monat zu wenig gerechnet – von B(0) bis B(4) sind es vier Schritte.", "rek.schritte")], unit ? { unit } : {})
    : xgap(v4, [mk(b0 + 3 * k, "Zähle die Monate: B(4) braucht vier Schritte.", "Du hast nur drei Monatsschritte addiert – B(4) braucht vier.", "rek.schritte")], unit ? { unit } : {});
  const kMs = isExp ? [mk(k - 1, "Der Faktor gibt an, womit multipliziert wird – nicht die Zunahme.", "Du hast die Zunahme als Faktor genommen. Der Faktor ist die Zahl, mit der der Bestand jedes Mal multipliziert wird.", "rek.rate")] : [];
  const recHint = `Was ist der Startwert B(0)? Kommen jeden Monat ${qu(nf(k), unit)} dazu oder wird mit einem festen Faktor multipliziert?`;
  return {
    context: "rekursiv: " + ctxKey,
    intro: [text(intro)],
    steps: [
      step("Stelle eine rekursive Formel für den Bestand B(n) nach n Monaten auf.", [math(`B(n) = \\slot{0}\\;\\slot{1}\\;B(n-1), \\qquad B(0) = \\slot{2}`, [xgap(k, kMs), opGap(isExp), xgap(b0, [])])],
        recHint, isExp ? `Faktor ${nf(k)}: B(n) = ${nf(k)} · B(n − 1), B(0) = ${qu(nf(b0), unit)}.` : `Zunahme ${qu(nf(k), unit)}: B(n) = ${qu(nf(k), unit)} + B(n − 1), B(0) = ${qu(nf(b0), unit)}.`, [
          wl("Art erkennen", isExp ? "„um den Faktor“ heißt: jeden Monat mal dieselbe Zahl – exponentiell." : "Jeden Monat kommt dieselbe Menge dazu – linear."),
          wl("Formel", isExp ? `B(n) = ${nf(k)} · B(n − 1), B(0) = ${qu(nf(b0), unit)}.` : `B(n) = ${qu(nf(k), unit)} + B(n − 1), B(0) = ${qu(nf(b0), unit)}.`),
        ]),
      { ...step(isExp && d === 0 ? "Berechne B(4). Runde erst am Ende auf Einer." : isExp ? "Berechne B(4). Runde erst am Ende auf Zehntel." : "Berechne B(4).", [text("B(4) = ", ans)],
        "Rechne mit der Formel Schritt für Schritt: B(1), B(2), B(3), B(4).", isExp ? `B(4) = ${qu(nf(b0), unit)} · ${nf(k)} · ${nf(k)} · ${nf(k)} · ${nf(k)} ≈ ${qu(fx(v4, d), unit)}.` : `B(4) = ${qu(nf(b0), unit)} + 4 · ${qu(nf(k), unit)} = ${qu(nf(v4), unit)}.`, [
          wl("Schrittweise", isExp ? `${seq(b0, k, 5).map((x, i) => `B(${i}) = ${qu(nf(roundTo(x, 3)), unit)}`).join("; ")}.` : `${[0, 1, 2, 3, 4].map((i) => `B(${i}) = ${qu(nf(b0 + i * k), unit)}`).join("; ")}.`),
          wl("Ergebnis", isExp ? `B(4) ≈ ${fx(v4, d)}${unit ? " " + unit : ""}.` : `B(4) = ${nf(v4)}${unit ? " " + unit : ""}.`),
        ]), hintRetry: isExp
          ? `Nach einem Monat sind es ${qu(nf(b0), unit)} · ${nf(k)} = ${qu(nf(cleanNum(b0 * k)), unit)}. Rechne dann weiter bis B(4).`
          : `Nach einem Monat sind es ${qu(nf(b0), unit)} + ${qu(nf(k), unit)} = ${qu(nf(b0 + k), unit)}. Rechne dann weiter bis B(4).` },
    ],
  };
}

// expwachs-explizit --------------------------------------------------------------

const explFields = (b0: number, b: number, b0Ms: Mistake[], bMs: Mistake[]) =>
  math("B(n) = \\slot{0} \\cdot {\\slot{1}}^{n}", [xgap(b0, [mk(b, "Vorne steht der Anfangsbestand B(0), der Faktor steht in der Potenz.", "Du hast beide Zahlen vertauscht. Vor dem Mal-Zeichen steht der Anfangsbestand, in der Potenz der Wachstumsfaktor.", "expl.vertauscht"), ...b0Ms]), xgap(b, [mk(b0, "In die Potenz gehört der Wachstumsfaktor, nicht der Anfangsbestand.", "Du hast den Anfangsbestand in die Potenz geschrieben. In der Potenz steht die Zahl, mit der sich der Bestand pro Schritt vervielfacht.", "expl.vertauscht"), ...bMs])]);

function explizit(level: Level, rng: Rng): Draft {
  const instr = "Gib die explizite Formel an.";
  const hint = "Explizit: B(n) = B(0) · bⁿ. Was ist der Anfangsbestand, was der Faktor je Zeitschritt?";
  if (level === 1) {
    const b = pick(rng, [1.5, 2, 3, 1.2, 1.1, 2.5, 1.8, 1.4]);
    const b0 = randInt(rng, 2, 80) * pick(rng, [1, 5, 10]);
    const form = pick(rng, ["rec", "swap", "rec"] as const);
    const shown = form === "rec" ? math(`B(n) = ${texNum(b)} \\cdot B(n-1), \\qquad B(0) = ${texNum(b0)}`) : math(`B(n) = ${powT(b, "n")} \\cdot ${texNum(b0)}`);
    return {
      steps: [{ ...step(form === "rec" ? "Gib zur rekursiven Formel die explizite Formel an." : "Schreibe die Formel in der Form B(n) = B(0) · bⁿ.", [shown, explFields(b0, b, [], [])],
        hint, `B(0) = ${nf(b0)}, b = ${nf(b)}: ${"B(n) = " + nf(b0) + " · " + nf(b) + "ⁿ"}.`, [
          wl("Ablesen", form === "rec" ? `Jeder Schritt multipliziert mit ${nf(b)}, gestartet wird bei ${nf(b0)}.` : `Der Faktor mit dem Exponenten n ist ${nf(b)}, der Anfangsbestand ist ${nf(b0)}.`),
          wl("Formel", `B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, explT(b0, b)),
        ]), hintRetry: form === "rec"
          ? `In der Vorlage steht B(0) = ${nf(b0)}; jeder Schritt multipliziert mit ${nf(b)}.`
          : `In der Vorlage steht der Anfangsbestand ${nf(b0)}. Der Faktor je Zeitschritt steht in der Potenz.` }],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, GROW);
    const { b, v } = retry(() => {
      const b = pick(rng, [1.5, 2, 3, 1.2, 1.25, 2.5, 1.1, 1.4]);
      const v = seq(startOf(rng, ctx), b, 4);
      return v.every((x) => nice(x, ctx.count ? 0 : 2)) && v[3] <= ctx.max * 8 ? { b, v } : null;
    });
    return {
      context: "wachstum: " + ctx.key,
      intro: [text(`${ctx.thing} wächst exponentiell (n = Zeit in ${ctx.time.dat}).`)],
      steps: [{ ...step(instr, [tbl([["n"], ...v.map((_, i) => [String(i)])], [[["B(n)"], ...v.map((x) => [nf(x)])]]), explFields(v[0], b, [mk(v[1], "Der Anfangsbestand ist der Wert bei n = 0.", "Du hast den Wert bei n = 1 genommen. Der Startwert steht bei n = 0.", "expl.startwert")], [mk(cleanNum(v[1] - v[0]), "Gesucht ist der Faktor: Teile benachbarte Werte.", "Du hast die Differenz gebildet. Der Faktor ergibt sich als Quotient zweier benachbarter Werte.", "expl.differenz")])],
        hint, `B(0) = ${nf(v[0])}, b = ${nf(v[1])} : ${nf(v[0])} = ${nf(b)}.`, [
          wl("Anfangsbestand", `Bei n = 0 steht ${nf(v[0])}.`),
          wl("Faktor", `b = ${nf(v[1])} : ${nf(v[0])} = ${nf(b)} (auch ${nf(v[2])} : ${nf(v[1])} = ${nf(b)}).`),
          wl("Formel", `B(n) = ${qu(nf(v[0]), ctx.unit)} · ${nf(b)}ⁿ.`, explU(v[0], b, ctx.unit)),
        ]), hintRetry: `Der Anfangsbestand ist der Wert bei n = 0, also ${nf(v[0])}. Teile dann ${nf(v[1])} durch ${nf(v[0])}, um den Faktor zu bekommen.` }],
    };
  }
  // Stufe 3: zwei Werte, die nicht bei n = 0 beginnen
  const k = pick(rng, [1, 2, 2, 3]);
  const { b, v } = retry(() => {
    const b = pick(rng, [1.5, 2, 3, 1.2, 1.25, 2.5, 4]);
    const v = seq(randInt(rng, 2, 40) * pick(rng, [1, 2, 4, 5, 8, 10, 16]), b, k + 2);
    return v.every((x) => nice(x, 3)) && v[k + 1] < 60000 ? { b, v } : null;
  });
  const b0Ms = [mk(v[k], `${nf(v[k])} ist B(${k}) – gesucht ist B(0).`, "Der gegebene Wert gehört zu einem späteren Zeitpunkt. Für B(0) musst du von dort aus zurückrechnen.", "expl.startwert"), ...(k > 1 ? [mk(v[k] / b, `Von B(${k}) zurück zu B(0) sind es ${k} Schritte.`, `Du hast nur einmal durch ${nf(b)} geteilt – es sind aber ${k} Zeitschritte.`, "expl.schritte")] : []), mk(v[k] - k * (v[k + 1] - v[k]), "Rückwärts teilst du durch den Faktor – nicht die Zunahme abziehen.", "Du hast die Zunahme mehrfach abgezogen. Rückwärts wird aber durch den Faktor geteilt.", "expl.linear")];
  return {
    steps: [{ ...step(instr, [text(`Ein Bestand wächst exponentiell. Es ist B(${k}) = ${nf(v[k])} und B(${k + 1}) = ${nf(v[k + 1])}.`), explFields(v[0], b, b0Ms, [mk(cleanNum(v[k + 1] - v[k]), "Gesucht ist der Faktor: Teile die beiden Werte.", "Du hast die Differenz der beiden Werte genommen. Der Faktor ist der Quotient.", "expl.differenz")])],
      `Bestimme zuerst b. Wie oft musst du dann von B(${k}) aus zurückrechnen?`, `b = ${nf(v[k + 1])} : ${nf(v[k])} = ${nf(b)}; B(0) = ${nf(v[k])} : ${nf(b)}${k > 1 ? `^${k}` : ""} = ${nf(v[0])}.`, [
        wl("Faktor", `b = B(${k + 1}) : B(${k}) = ${nf(v[k + 1])} : ${nf(v[k])} = ${nf(b)}.`),
        wl("Zurückrechnen", `B(0) = B(${k}) : ${nf(b)}${k > 1 ? `^${k}` : ""} = ${nf(v[k])} : ${nf(b ** k)} = ${nf(v[0])}.`),
        wl("Formel", `B(n) = ${nf(v[0])} · ${nf(b)}ⁿ.`, explT(v[0], b)),
      ]), hintRetry: `Teile zuerst ${nf(v[k + 1])} durch ${nf(v[k])}. Von B(${k}) rechnest du dann ${k === 1 ? "einen Schritt" : `${k} Schritte`} zurück.` }],
  };
}

// expwachs-berechnen -------------------------------------------------------------

/** „nach 18 Tagen“ → „18 Tage“, „nach einem halben Jahr“ → „ein halbes Jahr“ (Nominativ) */
const spanOf = (ask: string) => ask.replace(/^nach /, "").replace("einem halben Jahr", "ein halbes Jahr").replace("einem halben Tag", "ein halber Tag").replace("einem Jahr", "ein Jahr").replace("einer Stunde", "eine Stunde").replace("einer Woche", "eine Woche")
  .replace(/(\d[\d,]*) Tagen/, "$1 Tage").replace(/(\d[\d,]*) Monaten/, "$1 Monate").replace(/(\d[\d,]*) Jahren/, "$1 Jahre");
/** Ist die gefragte Zeit schon in der Einheit des Faktors angegeben (z. B. „4,5 Tage“ bei „pro Tag“)? */
const sameUnit = (ask: string, t: { pl: string }) => /^\d[\d,]* /.test(spanOf(ask)) && spanOf(ask).endsWith(" " + t.pl);
/** Umrechnungszeile und Tipp für n */
const nLine = (ask: string, t: { pl: string; dat: string }, nText: string, note: string) => (sameUnit(ask, t)
  ? { hint: `Die Zeit ist schon in ${t.dat} angegeben. Setze n = ${nText} ein.`, lines: [] as ReturnType<typeof wl>[] }
  : { hint: `${note}. Rechne ${spanOf(ask)} in ${t.pl} um und setze das Ergebnis für n ein.`, lines: [wl("Zeit umrechnen", `${spanOf(ask)} = ${nText} ${t.pl}, also n = ${nText}.`)] });

function calcMs(b0: number, b: number, n: number): Mistake[] {
  return [
    mk(b0 * b * n, "Der Faktor steht in der Potenz: bⁿ, nicht b · n.", `${nf(b0)} · ${nf(b)} · ${nf(n)} rechnet so, als würde der Bestand linear wachsen.`, "expw.mal-n"),
    mk(b ** n, "Multipliziere noch mit dem Anfangsbestand.", "Du hast nur die Potenz berechnet. Der Anfangsbestand wird noch damit multipliziert.", "expw.ohne-start"),
    mk((b0 * b) ** n, "Nur der Faktor wird potenziert, nicht B(0) · b.", "Punkt vor Strich gilt auch hier: Potenz vor Mal. Zuerst bⁿ, dann mal B(0).", "expw.klammer"),
    mk(b0 + b ** n, "Anfangsbestand und Potenz werden multipliziert, nicht addiert.", "Du hast die Potenz zum Anfangsbestand addiert. B(0) · bⁿ heißt multiplizieren, nicht addieren.", "expw.plus"),
  ];
}

function berechnen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GROW);
  const d = ctx.count ? 0 : 1;
  const b0 = startOf(rng, ctx);
  const unitOpt = ctx.unit ? { unit: ctx.unit } : {};
  const roundText = d === 0 ? "Runde auf Einer." : "Runde auf Zehntel.";
  if (level === 1) {
    const b = pick(rng, [1.1, 1.2, 1.25, 1.3, 1.5, 1.05, 1.15, 1.4]);
    const n = randInt(rng, 3, 9);
    const val = b0 * b ** n;
    return {
      context: "wachstum: " + ctx.key,
      intro: [text(`${ctx.thing} wächst ${ctx.time.every} um den Faktor ${nf(b)}. ${ctx.start(nf(b0))}`)],
      steps: [{ ...step(`Berechne ${ctx.acc} ${after(n, ctx.time)}. ${roundText}`, [math(explT(b0, b)), text(`B(${n}) ≈ `, rgap(val, d, calcMs(b0, b, n), unitOpt))],
        `Setze n = ${n} ein. Was rechnest du zuerst: die Potenz oder das Mal?`, `B(${n}) = ${qu(nf(b0), ctx.unit)} · ${nf(b)}^${n} ≈ ${qu(fx(val, d), ctx.unit)}.`, [
          wl("Einsetzen", `B(${n}) = ${qu(nf(b0), ctx.unit)} · ${nf(b)}^${n}.`, `B(${n}) = ${texNum(b0)}${quTex(ctx.unit)} \\cdot ${powT(b, n)}`),
          wl("Taschenrechner", `${nf(b)}^${n} ≈ ${fx(b ** n, 4)}, mal ${qu(nf(b0), ctx.unit)} ≈ ${qu(fx(val, 3), ctx.unit)} ≈ ${qu(fx(val, d), ctx.unit)}.`),
        ]), hintRetry: b0 === 1
          ? `Der Anfangsbestand ist 1, also ist ${nf(b)}^${n} der gesuchte Wert. Rechne die Potenz aus.`
          : `${nf(b)}^${n} ≈ ${fx(b ** n, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` }],
    };
  }
  if (level === 2) {
    // nicht ganzzahlige Zeitpunkte bzw. andere Zeiteinheit
    type S = { per: string; ask: string; n: number; nText: string };
    const opts: S[] = ctx.time === TIME.w ? [{ per: "Woche", ask: "nach 10 Tagen", n: 10 / 7, nText: "10/7" }, { per: "Woche", ask: "nach 18 Tagen", n: 18 / 7, nText: "18/7" }, { per: "Woche", ask: "nach 2,5 Wochen", n: 2.5, nText: "2,5" }, { per: "Woche", ask: "nach 4 Tagen", n: 4 / 7, nText: "4/7" }]
      : ctx.time === TIME.h ? [{ per: "Stunde", ask: "nach 90 Minuten", n: 1.5, nText: "1,5" }, { per: "Stunde", ask: "nach 2 Stunden 15 Minuten", n: 2.25, nText: "2,25" }, { per: "Stunde", ask: "nach 45 Minuten", n: 0.75, nText: "0,75" }, { per: "Stunde", ask: "nach 3,5 Stunden", n: 3.5, nText: "3,5" }]
        : ctx.time === TIME.d ? [{ per: "Tag", ask: "nach 36 Stunden", n: 1.5, nText: "1,5" }, { per: "Tag", ask: "nach 2 Wochen", n: 14, nText: "14" }, { per: "Tag", ask: "nach 60 Stunden", n: 2.5, nText: "2,5" }, { per: "Tag", ask: "nach 4,5 Tagen", n: 4.5, nText: "4,5" }]
          : ctx.time === TIME.mo ? [{ per: "Monat", ask: "nach einem Jahr", n: 12, nText: "12" }, { per: "Monat", ask: "nach 2,5 Monaten", n: 2.5, nText: "2,5" }, { per: "Monat", ask: "nach einem halben Jahr", n: 6, nText: "6" }]
            : [{ per: "Jahr", ask: "nach 18 Monaten", n: 1.5, nText: "1,5" }, { per: "Jahr", ask: "nach 30 Monaten", n: 2.5, nText: "2,5" }, { per: "Jahr", ask: "nach 4,5 Jahren", n: 4.5, nText: "4,5" }];
    const s = pick(rng, opts);
    const b = s.n >= 10 ? pick(rng, [1.05, 1.08, 1.1, 1.12]) : pick(rng, [1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2]);
    const val = b0 * b ** s.n;
    const raw = Number(s.ask.match(/\d+(,\d+)?/)?.[0].replace(",", ".") ?? s.n);
    const frac = s.nText.includes("/");
    const ms = [...calcMs(b0, b, s.n), ...(frac ? [mk(b0 * b ** roundTo(s.n, 2), `Runde n nicht – rechne mit ${s.nText}.`, "Schon kleine Rundungen im Exponenten verändern das Ergebnis. Tippe den Bruch direkt in den Taschenrechner.", "expw.n-gerundet")] : []), ...(raw !== s.n ? [mk(b0 * b ** raw, `Die Zeit muss in der Einheit des Faktors stehen (${s.per}).`, `Der Faktor gilt pro ${s.per}. Du hast ${nf(raw)} eingesetzt, ohne umzurechnen.`, "expw.einheit")] : []), mk(b0 * b ** Math.floor(s.n), "Setze den genauen Wert für n ein, auch wenn er nicht ganzzahlig ist.", "Du hast n abgerundet. Der gefragte Zeitpunkt liegt zwischen zwei Schritten – der Exponent ist nicht ganzzahlig.", "expw.abgerundet")];
    return {
      context: "wachstum: " + ctx.key,
      intro: [text(`${ctx.thing} wächst ${ctx.time.every} um den Faktor ${nf(b)}. ${ctx.start(nf(b0))}`)],
      steps: [{ ...step(`Berechne ${ctx.acc} ${s.ask}. ${frac ? "Rechne mit dem genauen n (als Bruch) und runde nur das Ergebnis" : roundText.replace(".", "")}${frac ? (d === 0 ? " auf Einer." : " auf Zehntel.") : "."}`, [math(explT(b0, b) + `\\quad (n \\text{ in ${ctx.time.dat}})`), text(`${ctx.name} ≈ `, rgap(val, d, ms, unitOpt))],
        nLine(s.ask, ctx.time, s.nText, `Der Faktor ${nf(b)} gilt pro ${ctx.time.sg}`).hint, `n = ${s.nText}; B(n) = ${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${s.nText}) ≈ ${qu(fx(val, d), ctx.unit)}.`, [
          ...nLine(s.ask, ctx.time, s.nText, `Der Faktor ${nf(b)} gilt pro ${ctx.time.sg}`).lines,
          wl("Einsetzen", `${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${s.nText}) ≈ ${qu(fx(val, 3), ctx.unit)} ≈ ${qu(fx(val, d), ctx.unit)}.`),
        ]), hintRetry: b0 === 1
          ? `Der Anfangsbestand ist 1, also ist ${nf(b)}^(${s.nText}) der gesuchte Wert. Rechne die Potenz aus.`
          : `${nf(b)}^(${s.nText}) ≈ ${fx(b ** s.n, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` }],
    };
  }
  // Stufe 3: rückwärts (negative n) und Uhrzeiten
  if (coin(rng, 0.45)) {
    const ctx = pick(rng, GROW.filter((c) => c.time === TIME.h));
    const d = ctx.count ? 0 : 1;
    const b0 = startOf(rng, ctx);
    const unitOpt = ctx.unit ? { unit: ctx.unit } : {};
    const roundText = d === 0 ? "Runde auf Einer." : "Runde auf Zehntel.";
    const b = pick(rng, [2, 1.5, 1.8, 1.4, 1.25]);
    const h0 = randInt(rng, 9, 14);
    const shift = pick(rng, [-2.5, -1.5, -3, -2, 1.5, 2.5, -0.5, 3.25, -1.25]);
    const t = h0 * 60 + shift * 60;
    const clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")} Uhr`;
    const val = b0 * b ** shift;
    return {
      context: "uhrzeit: " + ctx.key,
      intro: [text(`${ctx.thing} wächst ${ctx.time.every} um den Faktor ${nf(b)}. Um ${h0}:00 Uhr sind es ${ctx.show(nf(b0))}.`)],
      steps: [{ ...step(`Wie groß ${shift < 0 ? "war" : "ist"} ${nom(ctx.acc)} um ${clock}? ${roundText}`, [text(`${ctx.name} ≈ `, rgap(val, d, [...calcMs(b0, b, shift), mk(b0 * b ** Math.abs(shift), "Die Uhrzeit liegt vor dem Startzeitpunkt – n ist negativ.", `Um ${clock} ist es früher als ${h0}:00 Uhr. Der Bestand war also kleiner.`, "expw.vorzeichen-n")], unitOpt))],
        `Wie viele Stunden liegt ${clock} vor oder nach ${h0}:00 Uhr? Früher bedeutet ein negatives n.`, `n = ${nf(shift)}; ${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${nf(shift)}) ≈ ${qu(fx(val, d), ctx.unit)}.`, [
          wl("n bestimmen", `Von ${h0}:00 Uhr bis ${clock}: n = ${nf(shift)} Stunden.`),
          wl("Einsetzen", `B(${nf(shift)}) = ${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${nf(shift)}) ≈ ${qu(fx(val, 3), ctx.unit)} ≈ ${qu(fx(val, d), ctx.unit)}.`, `B(${texNum(shift)}) = ${texNum(b0)}${quTex(ctx.unit)} \\cdot ${powT(b, shift)}`),
        ]), hintRetry: `${nf(b)}^(${nf(shift)}) ≈ ${fx(b ** shift, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` }],
    };
  }
  const b = pick(rng, [1.2, 1.3, 1.5, 1.1, 1.25, 1.4]);
  const n = -randInt(rng, 2, 5);
  const val = b0 * b ** n;
  return {
    context: "rueckwaerts: " + ctx.key,
    intro: [text(`${ctx.thing} wächst ${ctx.time.every} um den Faktor ${nf(b)}. ${ctx.time === TIME.h ? "Jetzt" : "Heute"} sind es ${ctx.show(nf(b0))}.`)],
    steps: [{ ...step(`Wie groß war ${nom(ctx.acc)} vor ${-n} ${ctx.time.dat}? ${roundText}`, [text(`${ctx.name} damals ≈ `, rgap(val, d, [mk(b0 * b ** -n, "Früher war der Bestand kleiner – n ist negativ.", "Du hast mit positivem Exponenten gerechnet. Ein Zeitpunkt vor heute gehört zu negativem n.", "expw.vorzeichen-n"), mk(b0 - (b0 * b - b0) * -n, "Exponentiell: rückwärts durch den Faktor teilen, nicht die Zunahme abziehen.", "Du hast die Zunahme mehrfach abgezogen. Rückwärts wird der jeweilige Wert durch den Faktor geteilt.", "expw.linear"), mk(b0 / b / -n, "Rückwärts heißt: n-mal durch b teilen, also · b hoch n mit negativem n.", "Du hast nur einmal geteilt und dann durch die Anzahl der Schritte gerechnet. Jeder Schritt teilt erneut durch den Faktor.", "expw.mal-n")], unitOpt))],
      "Heute ist n = 0. Welches n gehört zu einem Zeitpunkt in der Vergangenheit?", `n = ${nf(n)}; ${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${nf(n)}) ≈ ${qu(fx(val, d), ctx.unit)}.`, [
        wl("n bestimmen", `Heute ist n = 0, ${dur(-n, ctx.time)} früher ist n = ${nf(n)}.`),
        wl("Einsetzen", `B(${nf(n)}) = ${qu(nf(b0), ctx.unit)} · ${nf(b)}^(${nf(n)}) = ${qu(nf(b0), ctx.unit)} : ${nf(b)}^${-n} ≈ ${qu(fx(val, d), ctx.unit)}.`, `B(${n}) = ${texNum(b0)}${quTex(ctx.unit)} \\cdot ${powT(b, n)}`),
      ]), hintRetry: b0 === 1
        ? `Der Anfangsbestand ist 1, also ist ${nf(b)}^(${nf(n)}) der gesuchte Wert. Rechne die Potenz aus.`
        : `${nf(b)}^(${nf(n)}) ≈ ${fx(b ** n, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` }],
  };
}

// expwachs-faktor-umrechnen ------------------------------------------------------

type Conv = { small: string; big: string; k: number; lo: number; hi: number; st: number };
const UP: Conv[] = [
  { small: "Tag", big: "Woche", k: 7, lo: 1.03, hi: 1.25, st: 0.01 },
  { small: "Stunde", big: "Tag", k: 24, lo: 1.01, hi: 1.06, st: 0.005 },
  { small: "Monat", big: "Jahr", k: 12, lo: 1.01, hi: 1.12, st: 0.01 },
  { small: "Jahr", big: "Jahrzehnt", k: 10, lo: 1.01, hi: 1.08, st: 0.005 },
];
const DOWN: Conv[] = [
  { small: "Tag", big: "Woche", k: 7, lo: 1.3, hi: 3, st: 0.1 },
  { small: "Stunde", big: "Tag", k: 24, lo: 1.5, hi: 4, st: 0.1 },
  { small: "Monat", big: "Jahr", k: 12, lo: 1.1, hi: 2, st: 0.05 },
  { small: "Jahr", big: "Jahrzehnt", k: 10, lo: 1.1, hi: 2, st: 0.05 },
];
const ART: Record<string, [string, string, string]> = {
  Tag: ["Tage", "ein Tag", "einem Tag"], Woche: ["Wochen", "eine Woche", "einer Woche"], Stunde: ["Stunden", "eine Stunde", "einer Stunde"],
  Monat: ["Monate", "ein Monat", "einem Monat"], Jahr: ["Jahre", "ein Jahr", "einem Jahr"], Jahrzehnt: ["Jahrzehnte", "ein Jahrzehnt", "einem Jahrzehnt"],
};
/** Akkusativ: „für einen Tag“ */
const akk = (unit: string) => ART[unit][1].replace(/^ein (Tag|Monat)$/, "einen $1");
const inRaster = (rng: Rng, c: Conv) => cleanNum(c.lo + randInt(rng, 0, Math.round((c.hi - c.lo) / c.st)) * c.st);
/** passende Größen je Zeitskala (Subjekt im Satz) und für den Vergleich (Ort, Größe klein geschrieben) */
const SCALE: Record<string, { subj: string[]; place: string; thing: string }> = {
  Stunde: { subj: ["Die Zahl der Bakterien in einer Probe", "Die Zahl der Hefezellen in einer Nährlösung"], place: "Probe", thing: "die Zahl der Bakterien" },
  Tag: { subj: ["Die Fläche der Wasserlinsen in einem Teich", "Die Algenfläche auf einem See"], place: "Teich", thing: "die Algenfläche" },
  Monat: { subj: ["Die Zahl der Kaninchen auf einer Insel", "Die Zahl der Follower eines Kanals"], place: "Insel", thing: "die Zahl der Kaninchen" },
  Jahr: { subj: ["Die Einwohnerzahl einer Stadt", "Der Preis eines Sammlerstücks", "Die Waldfläche einer Region"], place: "Stadt", thing: "die Einwohnerzahl" },
};

function faktorUmrechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, UP);
    const what = pick(rng, SCALE[c.small].subj);
    const b = inRaster(rng, c);
    const res = b ** c.k;
    return {
      context: "umrechnen: " + c.small,
      intro: [text(`${what} wächst pro ${c.small} um den Faktor ${nf(b)}.`)],
      steps: [step(`Bestimme den Wachstumsfaktor pro ${c.big}. Runde auf Hundertstel.`, [math(`b_{\\text{${c.big}}} = {\\slot{0}}^{\\slot{1}} \\approx \\slot{2}`, [xgap(b), xgap(c.k, [mk(c.k - 1, `Zähle nach: Wie viele ${ART[c.small][0]} hat ${ART[c.big][1]}?`, "Du hast einen Zeitschritt zu wenig gezählt. Zähle alle kleinen Zeitschritte, die in die größere Zeitspanne passen.", "umr.anzahl")]), rgap(res, 2, [mk(b * c.k, `In ${ART[c.big][2]} wird ${c.k}-mal mit ${nf(b)} multipliziert – das ist eine Potenz.`, `${nf(b)} · ${c.k} würde bedeuten, dass sich die Zunahmen addieren. Beim exponentiellen Wachstum werden die Faktoren multipliziert.`, "umr.mal-statt-hoch"), mk(1 + (b - 1) * c.k, "Die Zunahmen werden nicht addiert – die Faktoren werden multipliziert.", `1 + ${c.k} · ${nf(roundTo(b - 1, 4))} rechnet so, als käme jeden ${c.small} derselbe Betrag dazu.`, "umr.linear")])])],
        `Der Faktor ${nf(b)} gilt pro ${c.small}. Zähle die ${ART[c.small][0]} in ${ART[c.big][2]} ab und schreibe so viele Faktoren.`, `${nf(b)}^${c.k} ≈ ${fx(res, 2)}.`, [
          wl("Potenz", `${ART[c.big][1].charAt(0).toUpperCase() + ART[c.big][1].slice(1)} hat ${c.k} ${ART[c.small][0]}. Also wird ${c.k}-mal mit ${nf(b)} multipliziert: b = ${nf(b)}^${c.k}.`),
          wl("Taschenrechner", `${nf(b)}^${c.k} ≈ ${fx(res, 4)} ≈ ${fx(res, 2)}.`),
        ])],
    };
  }
  if (level === 2) {
    const c = pick(rng, DOWN);
    const what = pick(rng, SCALE[c.small].subj);
    const B = inRaster(rng, c);
    const res = B ** (1 / c.k);
    return {
      context: "umrechnen: " + c.small,
      intro: [text(`${what} wächst pro ${c.big} um den Faktor ${nf(B)}.`)],
      steps: [step(`Bestimme den Wachstumsfaktor pro ${c.small}. Runde auf Tausendstel.`, [math(`b_{\\text{${c.small}}} = \\sqrt[\\slot{0}]{\\slot{1}} \\approx \\slot{2}`, [xgap(c.k), xgap(B), rgap(res, 3, [mk(B / c.k, `Teilen passt nicht: Gesucht ist die Zahl, die ${c.k}-mal mit sich selbst multipliziert ${nf(B)} ergibt.`, `${nf(B)} : ${c.k} verteilt den Faktor wie eine Summe. Die ${c.k} Faktoren werden aber multipliziert – also brauchst du die ${c.k}. Wurzel.`, "umr.geteilt"), mk(1 + (B - 1) / c.k, "Die Zunahme lässt sich nicht einfach aufteilen – die Faktoren werden multipliziert.", `1 + ${nf(roundTo(B - 1, 4))} : ${c.k} ergibt ${c.k} gleiche Zunahmen. Weil jede Zunahme auf die vorige aufbaut, ist der richtige Faktor kleiner.`, "umr.linear"), mk(B ** c.k, "Umgekehrt: vom größeren zum kleineren Zeitschritt ziehst du die Wurzel.", "Du hast den Faktor für die größere Zeitspanne potenziert. Vom großen zum kleinen Schritt brauchst du die Wurzel.", "umr.hoch-statt-wurzel")])])],
        `${ART[c.big][1].charAt(0).toUpperCase() + ART[c.big][1].slice(1)} hat ${c.k} ${ART[c.small][0]}: Der Faktor pro ${c.small} wird ${c.k}-mal mit sich selbst multipliziert und muss ${nf(B)} ergeben. Wie machst du das rückgängig?`, `b = ${c.k}. Wurzel aus ${nf(B)} ≈ ${fx(res, 3)}.`, [
          wl("Ansatz", `b^${c.k} = ${nf(B)}, also b = ${c.k}. Wurzel aus ${nf(B)}.`, `b^{${c.k}} = ${texNum(B)} \\quad\\Rightarrow\\quad b = \\sqrt[${c.k}]{${texNum(B)}}`),
          wl("Taschenrechner", `${nf(B)}^(1/${c.k}) ≈ ${fx(res, 5)} ≈ ${fx(res, 3)}.`),
          wl("Probe", `${fx(res, 3)}^${c.k} ≈ ${fx(roundTo(res, 3) ** c.k, 2)}.`),
        ])],
    };
  }
  // Stufe 3: dieselbe Größe an zwei Orten, Faktoren für verschiedene Zeitspannen
  const c = pick(rng, UP.filter((x) => x.k !== 24));
  const sc = SCALE[c.small];
  const { bA, bB, big } = retry(() => {
    const bB = inRaster(rng, c);
    const big = bB ** c.k;
    const bA = cleanNum(Math.round((big + (coin(rng) ? 1 : -1) * (0.04 + rng() * 0.25)) * 100) / 100);
    return bA > 1.05 && Math.abs(bA - roundTo(big, 2)) >= 0.03 ? { bA, bB, big } : null;
  });
  const aFaster = bA > big;
  const [pA, pB] = [`${sc.place} A`, `${sc.place} B`];
  const In = (p: string) => (sc.place === "Insel" ? `Auf der ${p}` : sc.place === "Probe" || sc.place === "Stadt" ? `In der ${p}` : `Im ${p}`);
  const optA = `${In(pA)} wächst sie schneller.`, optB = `${In(pB)} wächst sie schneller.`, optN = "Man kann die beiden nicht vergleichen.";
  const ch = choice(rng, aFaster ? optA : optB, [aFaster ? optB : optA, optN], {
    [optA]: `Der Faktor ${nf(bB)} gilt nur für ${akk(c.small)} – vergleiche erst nach dem Umrechnen auf ${ART[c.big][1]}.`,
    [optB]: "Vergleiche die Faktoren für dieselbe Zeitspanne.",
    [optN]: `Doch: Rechne den Faktor pro ${c.small} auf ${ART[c.big][1]} um, dann passen beide zusammen.`,
  });
  return {
    context: "vergleich: " + c.small,
    intro: [text(`${In(pA)} wächst ${sc.thing} pro ${c.big} um den Faktor ${nf(bA)}. ${In(pB)} wächst sie pro ${c.small} um den Faktor ${nf(bB)}.`)],
      steps: [{ ...step(`Rechne den Faktor für ${pB} auf ${ART[c.big][1]} um (auf Hundertstel gerundet) und vergleiche.`, [text(`Faktor für ${pB} pro ${c.big} ≈ `, rgap(big, 2, [mk(bB * c.k, "Die Faktoren werden multipliziert, nicht mit der Anzahl malgenommen.", "Du hast den Faktor mit der Anzahl der Zeitschritte multipliziert. Bei jedem Schritt wird aber erneut mit dem Faktor multipliziert – das ist eine Potenz.", "umr.mal-statt-hoch"), mk(1 + (bB - 1) * c.k, "Die Zunahmen werden nicht addiert – die Faktoren werden multipliziert.", "Du hast die Zunahme pro Schritt mit der Anzahl multipliziert. Beim exponentiellen Wachstum bauen die Zunahmen aber aufeinander auf.", "umr.linear")])), ch],
      `Wie rechnest du den Faktor ${nf(bB)} von ${pB} pro ${c.small} auf ${ART[c.big][1]} um? Dann gelten beide Faktoren für dieselbe Zeitspanne.`, `${nf(bB)}^${c.k} ≈ ${fx(big, 2)} ${aFaster ? "<" : ">"} ${nf(bA)}.`, [
        wl("Umrechnen", `${nf(bB)}^${c.k} ≈ ${fx(big, 4)} ≈ ${fx(big, 2)} pro ${c.big}.`),
        wl("Vergleichen", `${pA}: ${nf(bA)}, ${pB}: ${fx(big, 2)} – also wächst sie ${(aFaster ? In(pA) : In(pB)).replace(/^I/, "i").replace(/^A/, "a")} schneller.`),
      ]), hintRetry: `In ${ART[c.big][2]} werden ${c.k} Faktoren ${nf(bB)} multipliziert. Rechne ${nf(bB)}^${c.k} und vergleiche mit ${nf(bA)}.` }],
  };
}

// expwachs-situation -------------------------------------------------------------

type Gen = (rng: Rng) => string;
const SIT_LIN: Gen[] = [
  (r) => `Ein junger Baum wird jedes Jahr ${randInt(r, 20, 60)} cm höher.`,
  (r) => `Auf ein Sparkonto werden jeden Monat ${pick(r, [15, 20, 25, 30, 40])} € eingezahlt (ohne Zinsen).`,
  (r) => `Ein Pool wird mit ${randInt(r, 8, 20)} Litern pro Minute gefüllt.`,
  (r) => `Eine Kerze wird jede Stunde ${nf(pick(r, [1.5, 2, 2.5, 3]))} cm kürzer.`,
  (r) => `Ein Stapel Zeitungen wächst jeden Tag um ${randInt(r, 5, 15)} Exemplare.`,
  (r) => `Für ein Streamingabo zahlt man jeden Monat ${pick(r, [6, 8, 10, 12])} €; betrachtet werden die Gesamtkosten.`,
  (r) => `Eine Schnecke kriecht jede Minute ${randInt(r, 4, 9)} cm weiter.`,
];
const SIT_EXP: Gen[] = [
  (r) => `Die Zahl der Bakterien ${pick(r, ["verdoppelt", "verdreifacht"])} sich jede Stunde.`,
  (r) => `Die Algenfläche auf einem See wird jede Woche ${pick(r, ["1,5-mal", "doppelt"])} so groß.`,
  (r) => `Die Zahl der Aufrufe eines Videos wächst jeden Tag um den Faktor ${nf(pick(r, [1.2, 1.4, 1.5, 1.8]))}.`,
  (r) => `Jede Person erzählt ein Gerücht pro Stunde an ${randInt(r, 2, 4)} neue Personen weiter.`,
  (r) => `Die Fläche der Wasserlinsen im Teich ${pick(r, ["verdoppelt", "vervierfacht"])} sich alle 3 Tage.`,
];
const SIT_EXP_PCT: Gen[] = [
  (r) => `Die Einwohnerzahl einer Stadt wächst jedes Jahr um ${nf(pick(r, [1, 1.5, 2, 2.5]))} %.`,
  (r) => `Ein Guthaben wird jedes Jahr mit ${nf(pick(r, [1.5, 2, 3]))} % verzinst; die Zinsen bleiben auf dem Konto.`,
  (r) => `Die Zahl der Follower nimmt jeden Monat um ${randInt(r, 5, 20)} % zu.`,
  (r) => `Der Preis eines Sammlerstücks steigt jedes Jahr um ${randInt(r, 3, 8)} % des Vorjahrespreises.`,
];
const SIT_LIN_PCT: Gen[] = [
  (r) => `Ein Guthaben wird jedes Jahr mit ${nf(pick(r, [1.5, 2, 3]))} % verzinst; die Zinsen werden jedes Jahr abgehoben.`,
  (r) => `Ein Preis steigt jedes Jahr um ${randInt(r, 3, 8)} % des ursprünglichen Preises.`,
  (r) => { const g = randInt(r, 2, 6) * 100; return `Ein Verein mit ${g} Gründungsmitgliedern bekommt jedes Jahr so viele neue Mitglieder wie ${randInt(r, 5, 15)} % von ${g} (es tritt niemand aus).`; },
];
const SIT_NONE: Gen[] = [
  () => "Die Temperatur steigt am Vormittag und fällt am Abend wieder.",
  () => "Ein Kind wächst im ersten Jahr stark, danach jedes Jahr etwas weniger.",
  () => "Die Zahl der Gäste im Freibad hängt vom Wetter ab.",
  (r) => `Ein Stein fällt: Nach t Sekunden hat er etwa ${pick(r, ["5 · t²", "4,9 · t²"])} Meter zurückgelegt.`,
  () => "Der Wasserstand an der Nordsee steigt und fällt mit Ebbe und Flut.",
  (r) => `Der Flächeninhalt eines Quadrats mit der Seitenlänge x cm: A = x² (x wächst jede Sekunde um ${randInt(r, 1, 3)} cm).`,
];

function situation(level: Level, rng: Rng): Draft {
  const RIGHT = ["linear", "exponentiell", "keins von beiden"];
  const want: [Gen[], number][] = level === 1
    ? [...sample(rng, SIT_LIN, 2).map((g) => [[g], 0] as [Gen[], number]), ...sample(rng, SIT_EXP, 2).map((g) => [[g], 1] as [Gen[], number]), ...(coin(rng) ? [[[pick(rng, SIT_NONE)], 2] as [Gen[], number]] : [])]
    : level === 2
      ? [...sample(rng, SIT_LIN, 2).map((g) => [[g], 0] as [Gen[], number]), [[pick(rng, SIT_EXP)], 1], ...sample(rng, SIT_EXP_PCT, 2).map((g) => [[g], 1] as [Gen[], number]), [[pick(rng, SIT_NONE)], 2]]
      : [[[pick(rng, SIT_LIN)], 0], ...sample(rng, SIT_LIN_PCT, 2).map((g) => [[g], 0] as [Gen[], number]), ...sample(rng, SIT_EXP_PCT, 2).map((g) => [[g], 1] as [Gen[], number]), [[pick(rng, SIT_EXP)], 1], [[pick(rng, SIT_NONE)], 2]];
  const items = shuffle(rng, want.map(([g, r]) => ({ l: g[0](rng), r })));
  const mistakes = items.flatMap((it, i) => {
    if (it.r === 1 && /%/.test(it.l)) return [{ left: i, right: 0, message: "Ein fester Prozentsatz vom jeweils aktuellen Wert bedeutet: jedes Mal mal denselben Faktor." }];
    if (it.r === 0 && /%/.test(it.l)) return [{ left: i, right: 1, message: "Der Prozentsatz bezieht sich hier immer auf denselben Anfangswert – es kommt also jedes Mal derselbe Betrag dazu." }];
    if (it.r === 1) return [{ left: i, right: 0, message: "Hier wird mit einem Faktor multipliziert, nicht ein fester Betrag addiert." }];
    if (it.r === 0) return [{ left: i, right: 1, message: "Hier kommt jedes Mal derselbe Betrag dazu (oder weg)." }];
    return [];
  });
  const hintItem = items.filter((i) => /\d/.test(i.l)).sort((a, b) => a.l.length - b.l.length)[0]?.l ?? items[0].l;
  return {
    steps: [step("Ordne jede Beschreibung zu: linear, exponentiell oder keins von beiden.", [{ t: "match", left: items.map((i) => i.l), right: RIGHT, answer: items.map((i) => i.r), mistakes }],
      `Nimm „${hintItem}“: Rechne nach einem und nach zwei Zeitschritten. Was bleibt dabei gleich?`, "Gleicher Betrag je Schritt: linear. Gleicher Faktor (auch fester Prozentsatz vom aktuellen Wert): exponentiell.", [
        wl("Linear", "Je Zeitschritt kommt derselbe Betrag dazu oder weg – auch „Prozent vom Anfangswert“ ist ein fester Betrag."),
        wl("Exponentiell", "Je Zeitschritt wird mit demselben Faktor multipliziert – auch „um p % vom aktuellen Wert“."),
        wl("Keins", "Weder feste Zunahme noch fester Faktor (z. B. schwankend oder quadratisch)."),
      ])],
  };
}

// expwachs-graph -----------------------------------------------------------------

/** y-Raster für ein Fenster bis ymax: Schritt mit höchstens ~10 Kästchen */
function yWin(ymax: number): { yMax: number; yStep: number; yLabelEvery: number } {
  const steps = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
  const yStep = steps.find((s) => ymax / s <= 10) ?? 1000;
  return { yMax: Math.ceil(ymax / yStep) * yStep, yStep, yLabelEvery: yStep * (Math.ceil(ymax / yStep) > 6 ? 2 : 1) };
}
const expFn = (a: number, b: number) => `${a}*${b}^x`;

function graphBlock(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = pick(rng, [2, 3, 1.5, 2, 2.5]);
    const a = pick(rng, [1, 1, 2, 3, 4]);
    const xMax = b >= 2.5 ? 3 : 4;
    const top = a * b ** xMax;
    const w = { xMin: 0, xMax, yMin: 0, ...yWin(top) };
    const lin = `${a}+${a * (b - 1)}*x`;
    const par = `${a}+${a * (b - 1)}*x^2`;
    const alt = pick(rng, [`${a * b}*${b}^x`, `${a}*${cleanNum(1 / b)}^x`, `${a}+${a * (b - 1)}*sqrt(x)`]);
    const fns = [expFn(a, b), lin, par, alt];
    const names = ["A", "B", "C", "D"];
    const order = shuffle(rng, [0, 1, 2, 3]);
    const cards = order.map((i) => card([{ fn: fns[i] }], { xLabel: "n", yLabel: "B" }, w));
    const correct = order.indexOf(0);
    const msg = (i: number) => (i === 1 ? "Das ist eine Gerade – der Bestand wächst dort immer um denselben Betrag." : i === 2 ? "Prüfe B(2): Passt der Wert dieses Graphen zu " + nf(a * b * b) + "?" : "Prüfe B(0): Wo beginnt der Graph?");
    // bei b = 3 geht auch die Parabel durch (0|a), (1|a·b) und (2|a·b²); dann entscheidet erst B(3)
    const nCheck = b === 3 ? 3 : 2;
    return {
      steps: [{ ...step("Welcher Graph gehört zur Formel?", [math(a === 1 ? `B(n) = ${powT(b, "n")}` : explT(a, b)), { t: "choice", options: names, answer: [correct], cards, mistakes: order.map((i, k) => (i === 0 ? null : { option: k, message: msg(i) })).filter((m): m is { option: number; message: string } => !!m) }],
        "Berechne B(0), B(1) und B(2) und suche den Graphen, der durch diese Punkte geht.", `B(0) = ${nf(a)}, B(1) = ${nf(a * b)}, B(2) = ${nf(a * b * b)} – das passt nur zu Graph ${names[correct]}.`, [
          wl("Werte", `B(0) = ${nf(a)}, B(1) = ${nf(a * b)}, B(2) = ${nf(a * b * b)}, B(3) = ${nf(a * b ** 3)}.`),
          wl("Vergleichen", `Der Graph ${names[correct]} geht durch diese Punkte und wird immer steiler.`),
        ]), hintRetry: `B(0) = ${nf(a)}, B(1) = ${nf(a * b)} und B(${nCheck}) = ${nf(a * b ** nCheck)}. Nur der Exponentialgraph geht durch alle drei Punkte.` }],
    };
  }
  if (level === 2) {
    // vier Tabellen, zwei davon exponentiell
    const e1 = { a: pick(rng, [1, 2]), b: 2 }, e2 = { a: pick(rng, [4, 5, 6]), b: 1.5 };
    const l = { a: e2.a, d: pick(rng, [2, 3, 4]) };
    const q = { a: e1.a, c: pick(rng, [1, 2]) };
    const f = [
      { fn: expFn(e1.a, e1.b), v: (n: number) => e1.a * e1.b ** n, exp: true },
      { fn: expFn(e2.a, e2.b), v: (n: number) => e2.a * e2.b ** n, exp: true },
      { fn: `${l.a}+${l.d}*x`, v: (n: number) => l.a + l.d * n, exp: false },
      { fn: `${q.a}+${q.c}*x^2`, v: (n: number) => q.a + q.c * n * n, exp: false },
    ];
    const top = Math.max(...f.map((g) => g.v(4)));
    const w = { xMin: 0, xMax: 4, yMin: 0, ...yWin(top) };
    const tOrder = shuffle(rng, [0, 1, 2, 3]);
    const gOrder = shuffle(rng, [0, 1, 2, 3]);
    const labels = ["A", "B", "C", "D"];
    const gNames = ["1", "2", "3", "4"];
    const left = tOrder.map((i, k) => `Tabelle ${labels[k]}:  ${[0, 1, 2, 3].map((n) => `B(${n}) = ${nf(roundTo(f[i].v(n), 3))}`).join(";  ")}`);
    const answer = tOrder.map((i) => gOrder.indexOf(i));
    const expTables = tOrder.map((i, k) => (f[i].exp ? k : -1)).filter((k) => k >= 0);
    return {
      steps: [step("Ordne jeder Tabelle ihren Graphen zu. Kreuze dann die Tabellen an, die exponentielles Wachstum zeigen.", [
        { t: "match", left, right: gNames.map((g) => "Graph " + g), answer, rightCards: gOrder.map((i) => card([{ fn: f[i].fn }], { xLabel: "n", yLabel: "B" }, w)) },
        { t: "choice", options: labels.map((x) => "Tabelle " + x), answer: expTables, multiple: true, mistakes: tOrder.map((i, k) => (f[i].exp ? null : { option: k, message: f[i].fn.includes("x^2") ? `Tabelle ${labels[k]}: Die Quotienten sind nicht gleich.` : `Tabelle ${labels[k]}: Hier sind die Differenzen gleich – linear.` })).filter((m): m is { option: number; message: string } => !!m) },
      ], "Vergleiche B(0) mit dem Schnittpunkt auf der y-Achse und prüfe dann B(2) und B(3). Für „exponentiell“: Sind die Quotienten gleich?", `Exponentiell sind die Tabellen ${expTables.map((k) => labels[k]).join(" und ")} (gleiche Quotienten).`, [
        wl("Startwert", "B(0) ist der Schnittpunkt des Graphen mit der y-Achse."),
        wl("Verlauf", "Bei gleichen Startwerten entscheidet der Verlauf: Gerade (linear), Parabel oder immer steiler mit gleichem Faktor (exponentiell)."),
        wl("Quotienten", `Gleiche Quotienten haben nur die Tabellen ${expTables.map((k) => labels[k]).join(" und ")}.`),
      ])],
    };
  }
  // Stufe 3: Punkte setzen (Achsenschritt 50) und y-Achsenabschnitt deuten
  const combos: [number, number, number][] = [[2, 25, 4], [2, 50, 3], [2, 25, 3], [2, 75, 2], [2, 100, 2], [2, 125, 2], [3, 25, 2], [3, 50, 2], [1.5, 200, 2], [1.5, 100, 2], [2, 150, 1]].filter((x) => x[2] >= 2) as [number, number, number][];
  const [b, b0, N] = pick(rng, combos);
  const ctx = pick(rng, GROW.filter((x) => x.count));
  const v = seq(b0, b, N + 1);
  const yMax = Math.min(1000, Math.ceil(v[N] / 50) * 50 + 50);
  const labels = ["P₀", "P₁", "P₂", "P₃", "P₄"];
  const place = v.map((y, n) => ({ gap: "gridpoint" as const, label: labels[n], answer: [n, y] as [number, number], mistakes: n > 0 ? [{ at: [n, cleanNum(b0 + (v[1] - b0) * n)] as [number, number], message: "Lies den Wert aus der Tabelle ab – nicht weiterzählen." }].filter((m) => m.at[1] !== y && m.at[1] <= yMax) : [] }));
  const coordC: Coord = { t: "coord", xMin: 0, xMax: N + 1, yMin: 0, yMax, yStep: 25, yLabelEvery: 50, xLabel: `n in ${ctx.time.dat}`, yLabel: "B(n)", place, connect: "open" };
  const ch = choice(rng, "Bei n = 0 ist noch keine Zeit vergangen – dort steht der Anfangsbestand B(0).", [
    "Der Graph schneidet die y-Achse beim Wachstumsfaktor b, weil dort der Faktor steht.",
    "Der Anfangsbestand ist der Wert bei n = 1, also nach einem Zeitschritt.",
    "Der y-Achsenabschnitt ist die Zunahme im ersten Zeitschritt von B(0) bis B(1).",
  ], {
    "Der Graph schneidet die y-Achse beim Wachstumsfaktor b, weil dort der Faktor steht.": "Der Faktor ist das Verhältnis zweier Werte – er ist kein Punkt auf der y-Achse.",
    "Der Anfangsbestand ist der Wert bei n = 1, also nach einem Zeitschritt.": "Bei n = 1 ist schon ein Zeitschritt vergangen.",
    "Der y-Achsenabschnitt ist die Zunahme im ersten Zeitschritt von B(0) bis B(1).": "Die Zunahme ist eine Differenz zweier Werte, kein Punkt auf der y-Achse.",
  });
  return {
    context: "graph: " + ctx.key,
    intro: [text(`${ctx.thing}:`), tbl([[`n (${ctx.time.pl})`], ...v.map((_, i) => [String(i)])], [[["B(n)"], ...v.map((x) => [nf(x)])]])],
    steps: [{ ...step("Trage die Punkte der Tabelle ein. Ein Kästchen nach oben sind 25.", [coordC, text("Warum ist der Schnittpunkt mit der y-Achse der Anfangsbestand?"), ch],
      "Die y-Achse ist in 50er-Schritten beschriftet, ein Kästchen sind 25. Der Punkt P₀ liegt bei n = 0.", `Die Punkte (n | B(n)): ${v.map((y, n) => `(${n} | ${nf(y)})`).join(", ")}. Bei n = 0 liegt P₀ auf der y-Achse – das ist B(0).`, [
        wl("Punkte", v.map((y, n) => `(${n} | ${nf(y)})`).join(", ") + "."),
        wl("y-Achse", `Auf der y-Achse ist n = 0. Dort liegt P₀ mit B(0) = ${nf(b0)}, dem Anfangsbestand.`),
      ]), hintRetry: `P₀ liegt bei (0 | ${nf(b0)}), also ${nf(b0 / 25)} Kästchen über der x-Achse. Trage von dort die weiteren Punkte ein.` }],
  };
}

// expwachs-fehler ----------------------------------------------------------------

const OK_OPTS: string[] = ["Die Formel stimmt.", "Die Formel stimmt nicht."];

/**
 * Richtig/Falsch-Schritt; bei „stimmt nicht“ folgt der Korrektur-Schritt (showIf). Stimmt die Vorlage, gibt es keinen
 * Korrektur-Schritt. opts = Optionen („stimmt“ zuerst).
 */
function judge(ok: boolean, opts: string[], msg: string, hint: string, expl: string, worked: ReturnType<typeof wl>[], fix: ReturnType<typeof step>, instr = "Prüfe die Formel."): ReturnType<typeof step>[] {
  const first = step(instr, [{ t: "choice", options: opts, answer: [ok ? 0 : 1], mistakes: [{ option: ok ? 1 : 0, message: msg }] }], hint, expl, worked);
  return ok ? [first] : [first, { ...fix, showIf: { step: 0, equals: [1] } }];
}
const OK_SHARE = 0.42;

function wachsFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const ok = coin(rng, OK_SHARE);
  if (level <= 2) {
    const ctx = pick(rng, GROW);
    const b0 = startOf(rng, ctx);
    const b = pick(rng, [1.5, 2, 3, 1.2, 1.4, 2.5, 1.8]);
    const kind = ok ? "ok" : level === 1 ? "swap" : pick(rng, ["sum", "sum", "lin"]);
    const shown = kind === "swap" ? `B(n) = ${texNum(b)} \\cdot ${powT(b0, "n")}` : kind === "sum" ? `B(n) = ${texNum(b0)} + ${powT(b, "n")}` : kind === "lin" ? `B(n) = ${texNum(b0)} \\cdot ${texNum(b)} \\cdot n` : pick(rng, [explT(b0, b), `B(n) = ${powT(b, "n")} \\cdot ${texNum(b0)}`]);
    const reason = { swap: "Anfangsbestand und Faktor sind vertauscht.", sum: "Anfangsbestand und Potenz müssen multipliziert werden, nicht addiert.", lin: "Der Faktor muss in die Potenz: n-mal mit b multiplizieren, nicht b · n.", ok: "Die Formel stimmt: Anfangsbestand mal Faktor hoch n." }[kind]!;
    const worked = [
      wl("Probe", `Richtig wäre B(0) = ${nf(b0)} und B(1) = ${nf(b0 * b)}.`),
      wl("Urteil", reason),
      wl("Formel", `B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, explT(b0, b)),
    ];
    return {
      context: "fehler: " + ctx.key,
      intro: [text(`${ctx.thing} wächst ${ctx.time.every} um den Faktor ${nf(b)}. ${ctx.start(nf(b0))} ${name} beschreibt ${ctx.acc} nach n ${ctx.time.dat} so:`), math(shown)],
      steps: judge(ok, OK_OPTS, ok ? "Setze n = 0 und n = 1 ein: Kommen B(0) und B(1) richtig heraus?" : "Setze zur Probe n = 0 oder n = 1 ein.",
        "Probe: Für n = 0 muss der Anfangsbestand herauskommen, für n = 1 der Bestand nach einem Zeitschritt.", reason, worked,
        step("Schreibe die richtige Formel auf.", [explFields(b0, b, [], [])], "B(n) = B(0) · bⁿ", `Richtig: B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, worked))
        .map((s, i) => (i === 0 ? { ...s, hintRetry: `Setze n = 0 ein. Dann muss ${qu(nf(b0), ctx.unit)} herauskommen.` } : s)),
    };
  }
  // Stufe 3: Faktor bezieht sich auf mehrere Zeitschritte
  const per = pick(rng, [
    { k: 6, unit: TIME.w, word: "alle 6 Wochen" }, { k: 3, unit: TIME.d, word: "alle 3 Tage" }, { k: 4, unit: TIME.h, word: "alle 4 Stunden" },
    { k: 5, unit: TIME.y, word: "alle 5 Jahre" }, { k: 2, unit: TIME.w, word: "alle 2 Wochen" }, { k: 3, unit: TIME.h, word: "alle 3 Stunden" }, { k: 4, unit: TIME.d, word: "alle 4 Tage" },
  ]);
  const ctx = pick(rng, GROW.filter((c) => c.time === per.unit));
  const b0 = Math.max(2, startOf(rng, ctx));
  const b = pick(rng, [2, 3, 1.5]);
  const verb = b === 2 ? "verdoppelt sich" : b === 3 ? "verdreifacht sich" : "wächst um den Faktor 1,5";
  const kind = ok ? "ok" : pick(rng, ["per", "per", "inv"]);
  const fT = { ok: `B(n) = ${texNum(b0)} \\cdot ${powT(b, `\\frac{n}{${per.k}}`)}`, per: explT(b0, b), inv: `B(n) = ${texNum(b0)} \\cdot ${powT(b, `${per.k}n`)}`, div: `B(n) = ${texNum(b0)} \\cdot \\left(\\frac{${texNum(b)}}{${per.k}}\\right)^{n}` };
  const shown = fT[kind as "ok"];
  const reason = { per: `Der Faktor ${nf(b)} gilt für ${per.k} ${per.unit.pl}, nicht für ${akk(per.unit.sg)} – so wäre der Bestand viel zu groß.`, inv: `Mit ${per.k}n im Exponenten würde der Bestand in ${ART[per.unit.sg][2]} schon ${per.k}-mal wachsen.`, ok: `Die Formel stimmt: Erst nach n = ${per.k} ${per.unit.dat} ist der Exponent 1.` }[kind]!;
  const worked = [
    wl("Probe", `Nach n = ${per.k} ${per.unit.dat} soll ${nom(ctx.acc)} ${nf(b0 * b)}${ctx.unit ? " " + ctx.unit : ""} sein. Mit n/${per.k} im Exponenten ist der Faktor dann genau ${nf(b)}¹.`),
    wl("Urteil", reason),
    wl("Formel", `B(n) = ${nf(b0)} · ${nf(b)}^(n/${per.k}), gleichwertig B(n) = ${nf(b0)} · ${fx(b ** (1 / per.k), 4)}ⁿ.`, fT.ok),
  ];
  const opts = shuffle(rng, ["ok", "per", "inv", "div"].filter((x) => x !== kind || kind === "ok"));
  const fix = step("Welche Formel beschreibt den Bestand richtig?", [{ t: "choice", options: opts.map((x) => $(fT[x as "ok"])), answer: [opts.indexOf("ok")], mistakes: opts.map((x, i) => ({ option: i, message: x === "per" ? `Hier wirkt der Faktor ${nf(b)} schon in ${ART[per.unit.sg][2]}.` : x === "inv" ? `Setze n = ${per.k} ein: Der Exponent wäre dann viel größer als 1.` : x === "div" ? "Den Faktor darf man nicht teilen – für die kürzere Zeit braucht man eine Wurzel." : "" })).filter((m) => m.message) }],
    `Setze n = ${per.k} ein: Bei der richtigen Formel ist der Exponent dann 1.`, `Richtig: B(n) = ${nf(b0)} · ${nf(b)}^(n/${per.k}).`, worked);
  return {
    context: "fehler-zeit: " + ctx.key + per.k,
    intro: [text(`${ctx.thing} ${verb} ${per.word}. ${ctx.start(nf(b0))} ${name} beschreibt ${ctx.acc} nach n ${per.unit.dat} so:`), math(shown)],
    steps: judge(ok, OK_OPTS, ok ? `Setze n = ${per.k} ein: Kommt dann der ${b === 2 ? "doppelte" : b === 3 ? "dreifache" : "1,5-fache"} Bestand heraus?` : `Setze n = ${per.k} ein: Wie oft ist dann schon gewachsen?`,
      `Nach ${per.k} ${per.unit.dat} muss genau einmal mit ${nf(b)} multipliziert worden sein. Welcher Exponent ergibt dann 1?`, reason, worked, fix)
      .map((s, i) => (i === 0 ? { ...s, hintRetry: `Setze n = ${per.k} ein. Dann muss ${qu(nf(b0 * b), ctx.unit)} herauskommen.` } : s)),
  };
}

// ===========================================================================
// 3.2 Prozentuale Wachstumsrate und Zinseszins

// wrate-faktor-rate --------------------------------------------------------------

const factorOf = (r: number) => cleanNum(1 + r / 100);
const rateGap = (r: number, b: number) => xgap(r, [
  mk(b * 100, "Das wäre „auf … %“. Gesucht ist, um wie viel Prozent es wächst.", `${nf(b)} · 100 = ${nf(cleanNum(b * 100))} % ist der neue Wert im Vergleich zum alten. Die Zunahme ist das, was über 100 % hinausgeht.`, "rate.auf-statt-um"),
  mk(cleanNum(b - 1), "Schreibe die Rate in Prozent.", "Du hast die Rate als Dezimalzahl angegeben. In Prozent gehört der Faktor 100 dazu.", "rate.dezimal"),
], { unit: "%" });
const factGap = (r: number) => xgap(factorOf(r), [
  mk(cleanNum(r / 100), "Das ist nur die Zunahme. Der Faktor enthält auch den alten Bestand: 1 + …", `${nf(r)} % = ${nf(cleanNum(r / 100))}. Zum alten Bestand (1) kommt diese Zunahme dazu.`, "rate.ohne-eins"),
  mk(cleanNum(1 + r / 10), "Achte auf die Stellen: Prozent heißt „von hundert“.", `${nf(r)} % sind ${nf(r)} Hundertstel, also ${nf(cleanNum(r / 100))} – nicht ${nf(cleanNum(r / 10))}.`, "rate.stellen"),
  mk(r, "Der Faktor ist eine Zahl wie 1,05 – keine Prozentzahl.", "Du hast die Prozentzahl direkt als Faktor genommen. Der Faktor enthält den alten Bestand: 1 plus Rate als Dezimalzahl.", "rate.prozentzahl"),
]);

function faktorRate(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? [10, 25, 3, 5, 20, 40, 15, 8, 2, 50, 1, 30, 12, 4, 6, 60, 75, 7, 35, 45, 9, 18]
    : level === 2 ? [0.5, 1.5, 2.5, 0.2, 120, 150, 0.8, 0.25, 110, 3.5, 0.75, 180, 0.4, 4.5, 0.6, 130, 1.2]
      : [250, 300, 180, 400, 125, 0.25, 0.05, 350, 275, 0.4, 900, 0.15, 225, 0.35];
  const rs = sample(rng, pool, level === 1 ? 4 : 5);
  const flip = coin(rng) ? 0 : 1;
  const rows = rs.map((r, i) => (i % 2 === flip ? [[rateGap(r, factorOf(r))], [nf(factorOf(r))]] : [[pct(r)], [factGap(r)]]) as Inline[][]);
  if (level === 1) { const r = pick(rng, [3.5, 150, 12.5, 2.5, 110]); rs.push(r); rows.push([[rateGap(r, factorOf(r))], [nf(factorOf(r))]]); }
  const shownRate = rs.find((_, i) => i % 2 !== flip) ?? rs[0];
  return {
    steps: [{ ...step("Ergänze die Tabelle.", [tbl([["Der Bestand wächst um …"], ["Wachstumsfaktor b"]], rows, false)],
      `In der Zeile mit ${pct(shownRate)} Zunahme: Was rechnest du mit ${nf(shownRate)}, um den Wachstumsfaktor zu bekommen?`, rs.map((r) => `${pct(r)} ↔ ${nf(factorOf(r))}`).join("; ") + ".", [
        wl("Rate → Faktor", "b = 1 + r/100: der alte Bestand (1) plus die Zunahme."),
        wl("Faktor → Rate", "r = (b − 1) · 100 %: was über den alten Bestand hinausgeht."),
        wl("Hier", rs.map((r) => `${pct(r)} ↔ ${nf(factorOf(r))}`).join("; ") + "."),
      ]), hintRetry: `Nimm die Zeile mit ${pct(shownRate)}. Rechne ${nf(shownRate)} : 100 = ${nf(cleanNum(shownRate / 100))}.` }],
  };
}

// wrate-um-auf-faktor ------------------------------------------------------------

function umAufFaktor(level: Level, rng: Rng): Draft {
  // drei Gruppen (Faktoren); links je zwei Beschreibungen, rechts die Faktoren (+ ggf. ein Ablenker)
  let rates: number[];
  if (level === 1) rates = retry(() => { const r = sample(rng, [5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90], 3); return r; });
  else if (level === 2) rates = shuffle(rng, [pick(rng, [200, 300, 150, 250]), pick(rng, [20, 50, 60, 30, 40]), pick(rng, [120, 160, 180, 140])]);
  else { const big = pick(rng, [100, 200, 300]); rates = shuffle(rng, [big, big / 100 + 1, pick(rng, [20, 30, 10, 25, 5, 40, 50, 60, 70, 15, 35])]); }
  const facs = rates.map(factorOf);
  const items: { l: string; r: number }[] = [];
  rates.forEach((r, g) => {
    const forms = [`wächst um ${pct(r)}`, `wächst auf ${pct(100 + r)}`];
    if (r === 100 && level === 3) forms[pick(rng, [0, 1])] = "verdoppelt sich";
    if (r === 200 && level === 3) forms[pick(rng, [0, 1])] = "verdreifacht sich";
    if (r === 300 && level === 3) forms[pick(rng, [0, 1])] = "vervierfacht sich";
    forms.forEach((l) => items.push({ l, r: g }));
  });
  // Ablenker-Faktor: typische Verwechslung „um r %“ ↔ „auf r %“
  const distract = level === 1 ? cleanNum(rates[0] / 100 + 0) : level === 2 ? cleanNum(rates.find((r) => r >= 100)! / 100) : cleanNum(Number(rates.find((r) => r < 5)!));
  const rightF = [...facs];
  if (distract > 0 && !rightF.some((f) => Math.abs(f - distract) < 1e-9)) rightF.push(distract);
  const order = shuffle(rng, rightF.map((_, i) => i));
  const right = order.map((i) => `Faktor ${nf(rightF[i])}`);
  const shuffled = shuffle(rng, items);
  const answer = shuffled.map((it) => order.indexOf(it.r));
  const mistakes = shuffled.flatMap((it, li) => {
    const r = rates[it.r];
    const out: { left: number; right: number; message: string }[] = [];
    const idxOf = (f: number) => order.findIndex((i) => Math.abs(rightF[i] - f) < 1e-9);
    if (it.l.startsWith("wächst um")) { const k = idxOf(cleanNum(r / 100)); if (k >= 0) out.push({ left: li, right: k, message: `„Um ${pct(r)}“ heißt: ${pct(r)} kommen zu den 100 % dazu.` }); const k2 = idxOf(cleanNum(r)); if (k2 >= 0 && k2 !== k) out.push({ left: li, right: k2, message: `„Um ${pct(r)}“ ist nicht dasselbe wie „um den Faktor ${nf(r)}“.` }); }
    if (it.l.startsWith("wächst auf")) { const k = idxOf(cleanNum(1 + (100 + r) / 100)); if (k >= 0) out.push({ left: li, right: k, message: `„Auf ${pct(100 + r)}“ heißt: Der neue Wert ist ${pct(100 + r)} des alten.` }); }
    return out;
  });
  return {
    steps: [step("Ordne jeder Beschreibung den passenden Wachstumsfaktor zu. Ein Faktor kann mehrfach passen.", [{ t: "match", left: shuffled.map((i) => "Ein Bestand " + i.l + "."), right, answer, ...(mistakes.length ? { mistakes } : {}) }],
      "„Um r %“: Faktor 1 + r/100. „Auf s %“: Faktor s/100.", rates.map((r, i) => `um ${pct(r)} = auf ${pct(100 + r)} = Faktor ${nf(facs[i])}`).join("; ") + ".", [
        wl("um", "„Wächst um r %“: Es kommen r % dazu, der Faktor ist 1 + r/100."),
        wl("auf", "„Wächst auf s %“: Der neue Wert ist s % des alten, der Faktor ist s/100."),
        wl("Hier", rates.map((r, i) => `um ${pct(r)} = auf ${pct(100 + r)} = Faktor ${nf(facs[i])}`).join("; ") + "."),
      ])],
  };
}

// wrate-bestand-berechnen --------------------------------------------------------

const b0Slot = (b0: number) => xgap(b0);
const qSlot = (r: number) => factGap(r);
const formulaRate = (b0: number, r: number) => math("B(n) = \\slot{0} \\cdot {\\slot{1}}^{n}", [b0Slot(b0), qSlot(r)]);

function bestandRate(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GROW);
  const d = ctx.count ? 0 : 1;
  const unitOpt = ctx.unit ? { unit: ctx.unit } : {};
  const b0 = startOf(rng, ctx);
  const roundText = d === 0 ? "Runde auf Einer." : "Runde auf Zehntel.";
  if (level <= 2) {
    const r = level === 1 ? pick(rng, [5, 10, 5, 10, 4, 8]) : pick(rng, [5, 8, 10, 12, 15, 20, 25]);
    let n = randInt(rng, 3, 10), ask = after(n, ctx.time), nText = String(n);
    if (level === 2) {
      const opts: [string, number, string][] = ctx.time === TIME.d ? [["nach 36 Stunden", 1.5, "1,5"], ["nach 60 Stunden", 2.5, "2,5"], ["nach 2 Wochen", 14, "14"], ["nach 12 Stunden", 0.5, "0,5"]]
        : ctx.time === TIME.h ? [["nach 90 Minuten", 1.5, "1,5"], ["nach 150 Minuten", 2.5, "2,5"], ["nach 45 Minuten", 0.75, "0,75"], ["nach einem halben Tag", 12, "12"]]
          : ctx.time === TIME.w ? [["nach 10 Tagen", 10 / 7, "10/7"], ["nach 3 Tagen", 3 / 7, "3/7"], ["nach 18 Tagen", 18 / 7, "18/7"], ["nach 3,5 Wochen", 3.5, "3,5"]]
            : ctx.time === TIME.mo ? [["nach 2 Jahren", 24, "24"], ["nach einem Jahr", 12, "12"], ["nach 6 Wochen", 1.5, "1,5 (6 Wochen ≈ 1,5 Monate)"]]
              : [["nach 18 Monaten", 1.5, "1,5"], ["nach 30 Monaten", 2.5, "2,5"], ["nach 42 Monaten", 3.5, "3,5"]];
      const o = pick(rng, opts.filter((x) => !(x[0] === "nach 6 Wochen")));
      ask = o[0]; n = o[1]; nText = o[2];
    }
    const rr = n >= 12 ? pick(rng, [1, 2, 3, 0.5]) : r;
    const bb = factorOf(rr);
    const val = b0 * bb ** n;
    const raw = Number(ask.match(/\d+(,\d+)?/)?.[0].replace(",", ".") ?? n);
    return {
      context: "rate: " + ctx.key,
      intro: [text(`${ctx.thing} wächst ${ctx.time.every} um ${pct(rr)}. ${ctx.start(nf(b0))}`)],
      steps: [
        { ...step(`Stelle die Formel für den Bestand B(n) nach n ${ctx.time.dat} auf.`, [formulaRate(b0, rr)],
          "Der Wachstumsfaktor ist 1 + Rate als Dezimalzahl.", `B(n) = ${nf(b0)} · ${nf(bb)}ⁿ, denn ${pct(rr)} Zunahme ergibt b = 1 + ${nf(cleanNum(rr / 100))} = ${nf(bb)}.`, [
            wl("Faktor", `b = 1 + ${nf(rr)}/100 = ${nf(bb)}.`),
            wl("Formel", `B(n) = ${qu(nf(b0), ctx.unit)} · ${nf(bb)}ⁿ.`, explU(b0, bb, ctx.unit)),
          ]), hintRetry: `Die Rate ${pct(rr)} ist als Dezimalzahl ${nf(cleanNum(rr / 100))}, der Faktor also 1 + ${nf(cleanNum(rr / 100))}. Vorne steht der Startwert ${qu(nf(b0), ctx.unit)}.` },
        { ...step(`Berechne ${ctx.acc} ${ask}. ${nText.includes("/") ? "Rechne mit dem genauen n (als Bruch) und runde nur das Ergebnis" + (d === 0 ? " auf Einer." : " auf Zehntel.") : roundText}`, [text(`${ctx.name} ≈ `, rgap(val, d, [...calcMs(b0, bb, n), ...(nText.includes("/") ? [mk(b0 * bb ** roundTo(n, 2), `Runde n nicht – rechne mit ${nText}.`, "Schon kleine Rundungen im Exponenten verändern das Ergebnis. Tippe den Bruch direkt in den Taschenrechner.", "expw.n-gerundet")] : []), mk(b0 * (1 + rr * n / 100), "Die Prozente beziehen sich jedes Mal auf den aktuellen Bestand – das ist kein fester Betrag.", `${nf(b0)} · (1 + ${nf(n)} · ${nf(rr)} %) rechnet mit gleichbleibender Zunahme.`, "rate.linear"), ...(raw !== n ? [mk(b0 * bb ** raw, `n zählt in ${ctx.time.pl} – rechne die Zeit zuerst um.`, "Du hast die Anzahl in einer anderen Einheit in den Exponenten gesetzt. n zählt in der Zeitschritt-Einheit, in der der Faktor gilt.", "expw.einheit")] : [])], unitOpt))],
          level === 2 ? nLine(ask, ctx.time, nText, `Die Rate ${pct(rr)} gilt pro ${ctx.time.sg}`).hint : `Setze n = ${n} ein.`, `n = ${nText}; ${qu(nf(b0), ctx.unit)} · ${nf(bb)}^(${nText}) ≈ ${qu(fx(val, d), ctx.unit)}.`, [
            ...(level === 2 ? nLine(ask, ctx.time, nText, `Die Rate ${pct(rr)} gilt pro ${ctx.time.sg}`).lines : []),
            wl("Einsetzen", `${qu(nf(b0), ctx.unit)} · ${nf(bb)}^(${nText}) ≈ ${qu(fx(val, 3), ctx.unit)} ≈ ${qu(fx(val, d), ctx.unit)}.`),
          ]), hintRetry: b0 === 1
            ? `Der Anfangsbestand ist 1, also ist ${nf(bb)}^(${nText}) der gesuchte Wert. Rechne die Potenz aus.`
            : `${nf(bb)}^(${nText}) ≈ ${fx(bb ** n, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` },
      ],
    };
  }
  // Stufe 3: Rate gesucht
  const s = pick(rng, [
    { key: "stadt", t: "Die Einwohnerzahl einer Stadt", unit: TIME.y, P: [3, 4, 5, 6, 8, 10, 12] },
    { key: "verein", t: "Die Mitgliederzahl eines Sportvereins", unit: TIME.y, P: [10, 12, 15, 20, 25] },
    { key: "preis", t: "Der Preis für eine Kugel Eis", unit: TIME.y, P: [10, 12, 15, 20, 25, 30] },
    { key: "follower", t: "Die Zahl der Follower eines Kanals", unit: TIME.mo, P: [20, 25, 30, 40, 50, 60] },
    { key: "algen", t: "Die Algenfläche auf einem See", unit: TIME.w, P: [40, 50, 60, 80, 100, 150] },
    { key: "radwege", t: "Die Zahl der Leihfahrräder in einer Stadt", unit: TIME.y, P: [20, 25, 30, 40, 50] },
  ]);
  const { n, P } = retry(() => {
    const n = randInt(rng, 3, 8), P = pick(rng, s.P);
    const r = (factorOf(P) ** (1 / n) - 1) * 100;
    return Math.abs(roundTo(r, 2) - roundTo(P / n, 2)) >= 0.02 ? { n, P } : null;
  });
  const B = factorOf(P);
  const b = B ** (1 / n);
  const r = (b - 1) * 100;
  return {
    context: "rate-gesucht: " + s.key,
    intro: [text(`${s.t} ist in ${n} ${s.unit.dat} um ${pct(P)} gestiegen – ${s.unit.every} um denselben Prozentsatz.`)],
    steps: [{ ...step(`Bestimme den Wachstumsfaktor und die Wachstumsrate pro ${s.unit.sg}.`, [
      text(`Faktor für ${n} ${s.unit.pl} insgesamt: `, xgap(B, [mk(cleanNum(P / 100), "Der Faktor enthält den alten Bestand: 1 + …", "Du hast nur die prozentuale Zunahme als Faktor genommen. Der alte Bestand (1) kommt noch dazu.", "rate.ohne-eins")])),
      text(`Faktor pro ${s.unit.sg} (auf Zehntausendstel): b ≈ `, rgap(b, 4, [mk(B / n, `Die ${n} Faktoren werden multipliziert – also ${n}. Wurzel, nicht teilen.`, "Du hast den Gesamtfaktor geteilt. Weil sich n gleiche Faktoren multiplizieren, brauchst du die Wurzel.", "rate.geteilt"), mk(1 + P / 100 / n, "Die Zunahmen bauen aufeinander auf – ziehe die Wurzel aus dem Gesamtfaktor.", "Du hast die Gesamtzunahme gleichmäßig verteilt. Jede Zunahme bezieht sich aber auf den dann schon größeren Wert.", "rate.linear")])),
      text(`Rate pro ${s.unit.sg} (auf Hundertstel): r ≈ `, rgap(r, 2, [mk(P / n, `${nf(P)} % : ${n} verteilt die Zunahme gleichmäßig – aber die Prozente beziehen sich jedes Mal auf den neuen, größeren Wert.`, `Weil jede Zunahme auf die vorigen aufbaut, braucht es pro ${s.unit.sg} etwas weniger als ${nf(roundTo(P / n, 2))} %.`, "rate.linear"), mk(b, "Die Rate ist (b − 1) · 100 %.", "Du hast den Faktor als Rate angegeben. Die Rate ist nur der Teil über 100 % hinaus.", "rate.faktor-als-rate")], { unit: "%" })),
    ], `Insgesamt wurde ${n}-mal mit demselben b multipliziert: bⁿ = Gesamtfaktor.`, `bⁿ = ${nf(B)}, b = ${n}. Wurzel aus ${nf(B)} ≈ ${fx(b, 4)}, r ≈ ${fx(r, 2)} %.`, [
      wl("Gesamtfaktor", `Um ${pct(P)} gestiegen: Faktor ${nf(B)}.`),
      wl("Wurzel", `b^${n} = ${nf(B)}, also b = ${n}. Wurzel aus ${nf(B)} ≈ ${fx(b, 4)}.`, `b = \\sqrt[${n}]{${texNum(B)}} \\approx ${texNum(roundTo(b, 4))}`),
      wl("Rate", `r = (b − 1) · 100 % ≈ ${fx(r, 2)} % – etwas weniger als ${nf(P)} % : ${n}.`),
    ]), hintRetry: `Insgesamt sind es ${pct(P)} mehr, also Faktor 1 + ${nf(P)}/100. Ziehe daraus die ${n}-te Wurzel.` }],
  };
}

// zinsformel-kapital -------------------------------------------------------------

const qFac = (p: number) => cleanNum(1 + p / 100);
function kapitalMs(k0: number, p: number, n: number): Mistake[] {
  return [
    mk(k0 * (1 + (p * n) / 100), "Beim Zinseszins werden die Zinsen mitverzinst – rechne mit der Potenz.", `${eur(k0)} · (1 + ${n} · ${nf(p)} %) wären einfache Zinsen: jedes Jahr gleich viel. Beim Zinseszins wächst der Betrag jedes Jahr mit.`, "zins.einfach"),
    mk(k0 * (1 + p / 10) ** n, `Achte auf die Stellen: ${nf(p)} % = ${nf(cleanNum(p / 100))}.`, "Du hast Prozent als Zehntel statt als Hundertstel gelesen. p % = p/100.", "zins.stellen"),
    mk(k0 * qFac(p) ** (n - 1), "Zähle die Jahre: Der Exponent ist die Laufzeit.", "Du hast ein Jahr zu wenig verzinst. Der Exponent ist die volle Laufzeit.", "zins.jahre"),
    mk(k0 * qFac(p) * n, "Der Zinsfaktor steht in der Potenz, nicht mal n.", "Du hast den Faktor nur einmal genommen und mit der Anzahl der Jahre multipliziert. Jedes Jahr wird erneut mit dem Faktor multipliziert.", "zins.mal-n"),
  ];
}
const zinsSlots = (k0: number, p: number, n: number) => math(`K(${n}) = \\slot{0} \\cdot {\\slot{1}}^{\\slot{2}}`, [xgap(k0), xgap(qFac(p), [mk(cleanNum(p / 100), "Das ist der Zinssatz als Dezimalzahl. Der Zinsfaktor ist 1 + …", "Du hast nur den Zinssatz genommen. Der alte Betrag (1) bleibt erhalten.", "zins.ohne-eins"), mk(cleanNum(1 + p / 10), "Prozent heißt „von hundert“.", `Du hast ${nf(p)} % als ${nf(cleanNum(p / 10))} statt als ${nf(cleanNum(p / 100))} gelesen.`, "zins.stellen"), mk(p, "Der Zinsfaktor ist eine Zahl wie 1,02.", "Du hast die Prozentzahl als Faktor genommen. Der Faktor ist 1 + p/100.", "zins.prozentzahl")]), xgap(n)]);

function zinsKapital(level: Level, rng: Rng): Draft {
  const name = pick(rng, SAVERS);
  const acc = pick(rng, ACCOUNTS);
  if (level === 1) {
    const k0 = pick(rng, [400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 750, 1800]);
    const p = pick(rng, [2, 2, 2, 1, 3, 1.5, 2.5]);
    const n = pick(rng, [2, 3]);
    const q = qFac(p);
    const intro = [text(`${name} ${occasionFor(rng, k0)}: ${eur(k0)}. Das Geld kommt für ${n} Jahre auf ${acc} mit ${pct(p)} Zinsen pro Jahr (Zinseszins).`)];
    if (coin(rng)) {
      const vals = seq(k0, q, n + 1);
      return {
        context: "zins-tabelle",
        intro,
        steps: [step("Ergänze die Kontostände Jahr für Jahr (auf Cent gerundet).", [tbl([["Jahr"], ...vals.map((_, i) => [String(i)])], [[["Kontostand"], [eur(k0)], ...vals.slice(1).map((v, i) => [moneyGap(v, [mk(k0 * (1 + (p * (i + 1)) / 100), "Die Zinsen des zweiten Jahres gibt es auch auf die Zinsen des ersten Jahres.", "Du hast mit einfachen Zinsen gerechnet: jedes Jahr dieselben Zinsen auf das Anfangskapital. Beim Zinseszins werden auch die Zinsen verzinst.", "zins.einfach"), mk(vals[i] + k0 * p / 100 * 10, "Prozent heißt „von hundert“.", `Du hast ${nf(p)} % als ${nf(cleanNum(p / 10))} gerechnet. Prozent heißt „von hundert“: p % = p/100.`, "zins.stellen")])].map((g) => ({ ...g, roundSlack: 1 })))]])],
          `Jedes Jahr wird der Kontostand mit dem Zinsfaktor 1 + ${nf(p)}/100 multipliziert.`, `Jahr für Jahr (mit dem genauen Zwischenwert): ${vals.slice(1).map((v, i) => `${qu(nf(cleanNum(vals[i])), "€")} · ${nf(q)} = ${qu(nf(cleanNum(v)), "€")}`).join("; ")}. Auf Cent gerundet: ${vals.slice(1).map((v) => eur(roundTo(v, 2))).join("; ")}.`, [
            wl("Zinsfaktor", `q = 1 + ${nf(p)}/100 = ${nf(q)}.`),
            wl("Jahr für Jahr", vals.slice(1).map((v, i) => `${qu(nf(cleanNum(vals[i])), "€")} · ${nf(q)} = ${qu(nf(cleanNum(v)), "€")}`).join("; ") + `. Auf Cent gerundet: ${vals.slice(1).map((v) => eur(roundTo(v, 2))).join("; ")}.`),
          ])],
      };
    }
    const kn = k0 * q ** n;
    return {
      context: "zins-formel",
      intro,
      steps: [{ ...step("Stelle die Zinseszinsformel auf und berechne das Endkapital.", [zinsSlots(k0, p, n), text(`K(${n}) ≈ `, moneyGap(kn, kapitalMs(k0, p, n)))],
        "K(n) = K(0) · qⁿ mit dem Zinsfaktor q = 1 + p/100.", `K(${n}) = ${eur(k0)} · ${nf(q)}^${n} ≈ ${eur(roundTo(kn, 2))}.`, [
          wl("Formel", `K(${n}) = ${nf(k0)} · ${nf(q)}^${n}.`, `K(${n}) = ${texNum(k0)} \\cdot ${powT(q, n)}`),
          wl("Rechnen", `${nf(q)}^${n} = ${nf(cleanNum(q ** n))}, mal ${nf(k0)} ≈ ${eur(roundTo(kn, 2))}.`),
        ]), hintRetry: `Rechne zuerst den Zinsfaktor 1 + ${nf(p)}/100. Setze ihn dann mit n = ${n} in K(n) = K(0) · qⁿ ein.` }],
    };
  }
  const k0 = randInt(rng, 4, 40) * 250;
  const p = pick(rng, [1.5, 1.25, 2.5, 1.75, 0.75, 3.5, 2.25, 1.5, 3]);
  const n = level === 2 ? pick(rng, [10, 10, 8, 12, 15, 9]) : randInt(rng, 6, 15);
  const q = qFac(p);
  const kn = k0 * q ** n;
  const intro = [text(`${name} ${occasionFor(rng, k0)} und legt ${eur(k0)} für ${n} Jahre auf ${n >= 5 ? acc.replace("ein Tagesgeldkonto", "ein Festgeldkonto") : acc} mit ${pct(p)} Zinsen pro Jahr (Zinseszins).`)];
  if (level === 2) {
    return {
      context: "zins-lang",
      intro,
      steps: [{ ...step("Stelle die Zinseszinsformel auf und berechne das Endkapital.", [zinsSlots(k0, p, n), text(`K(${n}) ≈ `, moneyGap(kn, kapitalMs(k0, p, n)))],
        "K(n) = K(0) · qⁿ mit q = 1 + p/100.", `K(${n}) = ${eur(k0)} · ${nf(q)}^${n} ≈ ${eur(roundTo(kn, 2))}.`, [
          wl("Formel", `K(${n}) = ${nf(k0)} · ${nf(q)}^${n}.`, `K(${n}) = ${texNum(k0)} \\cdot ${powT(q, n)}`),
          wl("Taschenrechner", `${nf(q)}^${n} ≈ ${fx(q ** n, 6)}; mal ${nf(k0)} ≈ ${eur(roundTo(kn, 2))}.`),
        ]), hintRetry: `Rechne zuerst den Zinsfaktor 1 + ${nf(p)}/100. Setze ihn dann mit n = ${n} in K(n) = K(0) · qⁿ ein.` }],
    };
  }
  const z = roundTo(kn, 2) - k0;
  const simple = roundTo(k0 * p / 100 * n, 2);
  const zz = z - simple;
  return {
    context: "zins-zinseszins",
    intro,
    steps: [{ ...step("Berechne das Endkapital, die Zinsen insgesamt und wie viel davon Zinseszinsen sind.", [
      text(`Endkapital K(${n}) ≈ `, moneyGap(kn, kapitalMs(k0, p, n))),
      text("Zinsen insgesamt ≈ ", moneyGap(z, [mk(kn, "Die Zinsen sind nur der Zuwachs: Endkapital minus Anfangskapital.", "Du hast das Endkapital als Zinsen genommen. Zinsen sind nur der Unterschied zum Anfangskapital.", "zins.endkapital")])),
      text("davon Zinseszinsen ≈ ", { ...moneyGap(zz, [mk(simple, `Das sind die Zinsen auf das Anfangskapital allein (${n} · ${eur(roundTo(k0 * p / 100, 2))}). Gesucht ist, was darüber hinausgeht.`, "Das sind die Zinsen ohne Zinseszins. Gesucht ist der zusätzliche Anteil, der durch das Mitverzinsen entsteht.", "zins.einfach-statt-zz"), mk(z, "Ziehe die einfachen Zinsen auf das Anfangskapital ab.", "Das sind die gesamten Zinsen. Für die Zinseszinsen musst du die einfachen Zinsen noch abziehen.", "zins.gesamt")]), roundSlack: 1 }),
    ], `Ohne Zinseszins gäbe es jedes Jahr gleich viel: ${nf(p)} % von ${eur(k0)}. Der Rest sind Zinseszinsen.`, `K(${n}) ≈ ${eur(roundTo(kn, 2))}; Zinsen ${eur(z)}; einfache Zinsen ${n} · ${eur(roundTo(k0 * p / 100, 2))} = ${eur(roundTo(simple, 2))}; Zinseszinsen ≈ ${eur(roundTo(zz, 2))}.`, [
      wl("Endkapital", `${nf(k0)} · ${nf(q)}^${n} ≈ ${eur(roundTo(kn, 2))}.`),
      wl("Zinsen", `${eur(roundTo(kn, 2))} − ${eur(k0)} = ${eur(z)}.`),
      wl("Einfache Zinsen", `${nf(p)} % von ${eur(k0)} sind ${eur(roundTo(k0 * p / 100, 2))} pro Jahr, in ${n} Jahren ${eur(roundTo(simple, 2))}.`),
      wl("Zinseszinsen", `${eur(z)} − ${eur(roundTo(simple, 2))} ≈ ${eur(roundTo(zz, 2))}.`),
    ]), hintRetry: `${nf(q)}^${n} ≈ ${fx(q ** n, 6)}. Multipliziere das mit ${eur(k0)}.` }],
  };
}

// zinsformel-zinssatz ------------------------------------------------------------

function pMs(ratio: number, n: number): Mistake[] {
  return [
    mk((ratio - 1) / n * 100, `Zinseszins: Die ${n} Zinsfaktoren werden multipliziert – teile nicht einfach durch ${n}.`, "Wer die Gesamtzunahme durch die Jahre teilt, rechnet mit einfachen Zinsen. Beim Zinseszins werden auch die Zinsen verzinst, deshalb ist der Zinssatz kleiner.", "zinssatz.linear"),
    mk((ratio - 1) * 100, "Das ist die Zunahme über alle Jahre. Gesucht ist der Zinssatz pro Jahr.", "Du hast die Gesamtzunahme als Jahreszinssatz genommen. Über mehrere Jahre bauen die Zinsen aufeinander auf.", "zinssatz.ohne-wurzel"),
    mk(ratio ** (1 / n), "Das ist der Zinsfaktor q. Der Zinssatz ist (q − 1) · 100.", "Du hast den Zinsfaktor angegeben. Der Zinssatz ist nur der Teil über 1, in Prozent.", "zinssatz.faktor"),
  ];
}
const rootCmd = (n: number) => (n === 2 ? "\\cmd{\\sqrt{\\;\\;}}{}" : `\\cmd{\\sqrt[${n}]{\\;\\;}}{}`);

function zinsSatz(level: Level, rng: Rng): Draft {
  const name = pick(rng, SAVERS);
  if (level <= 2) {
    const n = level === 1 ? 2 : randInt(rng, 5, 10);
    const p = level === 1 ? randInt(rng, 1, 6) : randInt(rng, 10, 45) / 10;
    const k0 = level === 1 ? randInt(rng, 5, 60) * 100 : randInt(rng, 8, 60) * 250;
    const kn = roundTo(k0 * qFac(p) ** n, 2);
    const ratio = kn / k0;
    const q = ratio ** (1 / n);
    const pp = (q - 1) * 100;
    const d = level === 1 ? { r: undefined, qr: undefined } : { r: 4, qr: 4 };
    const qnGap = level === 1 ? xgap(cleanNum(ratio)) : rgap(ratio, 4);
    const qGap = level === 1 ? xgap(cleanNum(q), [mk(ratio / 2, "Aus q² wird q durch Wurzelziehen, nicht durch Halbieren.", "Du hast den Faktor halbiert. Zwei gleiche Faktoren ergeben sich durch die Quadratwurzel, nicht durch Teilen.", "zinssatz.halbiert")]) : rgap(q, 4, [mk(ratio / n, `Aus qⁿ wird q durch die ${n}. Wurzel, nicht durch Teilen.`, "Du hast den Gesamtfaktor geteilt. Es multiplizieren sich aber n gleiche Faktoren – also Wurzelziehen.", "zinssatz.geteilt")]);
    const pGap = level === 1 ? xgap(p, pMs(ratio, n), { unit: "%" }) : rgap(pp, 2, pMs(ratio, n), { unit: "%" });
    void d;
    const tex = `\\begin{aligned} ${texNum(k0)} \\cdot q^{${n}} &= ${texNum(kn)} && \\cmd{:}{${texNum(k0)}} \\\\ q^{${n}} &= \\slot{0} && ${rootCmd(n)} \\\\ q &= \\slot{1} && \\\\ p &= \\slot{2} && \\end{aligned}`;
    return {
      context: "zinssatz",
      intro: [text(`${name} hat ${eur(k0)} angelegt. Nach ${n} Jahren sind mit Zinseszins ${eur(kn)} auf dem Konto.`)],
      steps: [{ ...step(level === 1 ? "Bestimme den Zinssatz. Fülle die Umformungskette aus." : "Bestimme den Zinssatz. Runde qⁿ und q auf Zehntausendstel, p auf Hundertstel – rechne aber mit den ungerundeten Werten weiter.", [math(tex, [qnGap, qGap, pGap], "left")],
        `Aus ${eur(k0)} sind ${eur(kn)} geworden. Welche Rechnung macht aus q^${n} wieder q?`, `q^${n} = ${nf(kn)} : ${nf(k0)} ${level === 1 ? "=" : "≈"} ${level === 1 ? nf(cleanNum(ratio)) : fx(ratio, 4)}; q ${level === 1 ? "=" : "≈"} ${level === 1 ? nf(cleanNum(q)) : fx(q, 4)}; p ${level === 1 ? "=" : "≈"} ${level === 1 ? nf(p) : fx(pp, 2)} %.`, [
          wl("Teilen", `q^${n} = ${nf(kn)} : ${nf(k0)} ${level === 1 ? "= " + nf(cleanNum(ratio)) : "≈ " + fx(ratio, 4)}.`),
          wl("Wurzel", `q = ${n === 2 ? "√" : n + ". Wurzel aus "}${level === 1 ? nf(cleanNum(ratio)) : fx(ratio, 4)} ${level === 1 ? "= " + nf(cleanNum(q)) : "≈ " + fx(q, 4)}.`),
          wl("Zinssatz", `p = (q − 1) · 100 ${level === 1 ? "= " + nf(p) : "≈ " + fx(pp, 2)} (Prozent).`),
        ]), hintRetry: `Teile zuerst ${eur(kn)} durch ${eur(k0)}. Danach ziehst du ${n === 2 ? "die Quadratwurzel" : `die ${n}-te Wurzel`}.` }],
    };
  }
  // Stufe 3: zwei Anlagen mit verschiedenen Laufzeiten
  const counter = !coin(rng, 0.35);
  let { A, B } = retry(() => {
    const nA = randInt(rng, 3, 6), nB = randInt(rng, nA + 3, 12);
    const pA = randInt(rng, 10, 40) / 10, pB = randInt(rng, 10, 40) / 10;
    const k = randInt(rng, 4, 20) * 500;
    const kA = roundTo(k * qFac(pA) ** nA, 2), kB = roundTo(k * qFac(pB) ** nB, 2);
    // die Anlage mit dem größeren Gesamtzuwachs soll NICHT den höheren Zinssatz haben
    return Math.abs(pA - pB) >= 0.2 && ((kA - kB) * (pA - pB) < 0) === counter ? { A: { n: nA, p: pA, k, kn: kA }, B: { n: nB, p: pB, k, kn: kB } } : null;
  });
  const [nameA, nameB] = sample(rng, SAVERS, 2);
  if (coin(rng)) { const t = A; A = B; B = t; }
  const rate = (x: typeof A) => ((x.kn / x.k) ** (1 / x.n) - 1) * 100;
  const better = rate(A) > rate(B) ? 0 : 1;
  const opts = [`${nameA} hat den höheren Zinssatz.`, `${nameB} hat den höheren Zinssatz.`];
  return {
    context: "zinssatz-vergleich",
    intro: [text(`${nameA} hat ${eur(A.k)} angelegt und nach ${A.n} Jahren ${eur(A.kn)} auf dem Konto. ${nameB} hat ebenfalls ${eur(B.k)} angelegt und nach ${B.n} Jahren ${eur(B.kn)} auf dem Konto. Beide Anlagen haben einen festen Zinssatz mit Zinseszins.`)],
    steps: [{ ...step("Berechne beide Zinssätze (auf Hundertstel gerundet) und vergleiche.", [
      text(`Zinssatz ${nameA}: p ≈ `, rgap(rate(A), 2, pMs(A.kn / A.k, A.n), { unit: "%" })),
      text(`Zinssatz ${nameB}: p ≈ `, rgap(rate(B), 2, pMs(B.kn / B.k, B.n), { unit: "%" })),
      { t: "choice", options: opts, answer: [better], mistakes: [{ option: 1 - better, message: "Vergleiche die beiden berechneten Zinssätze – nicht die Endbeträge oder die Laufzeiten." }] },
    ], "Für jede Anlage: q = n-te Wurzel aus (Endkapital : Anfangskapital), dann p = (q − 1) · 100.", `${nameA}: ≈ ${fx(rate(A), 2)} %, ${nameB}: ≈ ${fx(rate(B), 2)} %.`, [
      wl(nameA, `q = ${A.n}. Wurzel aus (${nf(A.kn)} : ${nf(A.k)}) ≈ ${fx(1 + rate(A) / 100, 4)}, p ≈ ${fx(rate(A), 2)} %.`),
      wl(nameB, `q = ${B.n}. Wurzel aus (${nf(B.kn)} : ${nf(B.k)}) ≈ ${fx(1 + rate(B) / 100, 4)}, p ≈ ${fx(rate(B), 2)} %.`),
      wl("Vergleich", counter ? `${better === 0 ? nameA : nameB} hat den höheren Zinssatz, obwohl ${better === 0 ? nameB : nameA} am Ende mehr Geld hat – dafür lief das Geld länger.` : `${better === 0 ? nameA : nameB} hat den höheren Zinssatz. Am Endbetrag allein kann man das nicht ablesen, weil die Laufzeiten verschieden sind.`),
    ]), hintRetry: `Bei ${nameA} ergibt ${eur(A.kn)} : ${eur(A.k)} ≈ ${fx(A.kn / A.k, 4)}. Ziehe daraus die ${A.n}-te Wurzel und rechne in Prozent um.` }],
  };
}

// zinsformel-anfangskapital ------------------------------------------------------

function k0Ms(kn: number, factor: number, p: number, n: number): Mistake[] {
  return [
    mk(kn * (1 - p / 100) ** n, "Zurückrechnen heißt: durch qⁿ teilen – nicht mit (1 − p/100)ⁿ multiplizieren.", `Mal ${nf(cleanNum(1 - p / 100))} ist nicht dasselbe wie durch ${nf(cleanNum(1 + p / 100))} teilen. Das Ergebnis wird so zu klein.`, "k0.abnahme"),
    mk(kn - kn * p / 100 * n, "Beim Zinseszins wird durch qⁿ geteilt, nicht ein fester Betrag abgezogen.", "Du hast jedes Jahr dieselben Zinsen abgezogen. Beim Zinseszins werden die Zinsen aber mitverzinst.", "k0.linear"),
    mk(kn * factor, "Rückwärts wird geteilt, nicht multipliziert.", "Du hast das Endkapital mit dem Faktor multipliziert statt geteilt. Vom Endkapital zurück zum Start wird geteilt.", "k0.mal"),
    mk(kn / (1 + p * n / 100), "Beim Zinseszins werden die Zinsen mitverzinst: teile durch qⁿ.", "Du hast mit einfachen Zinsen gerechnet. Beim Zinseszins wächst der Faktor jedes Jahr mit.", "k0.einfach"),
  ];
}

function anfangskapital(level: Level, rng: Rng): Draft {
  const name = pick(rng, SAVERS);
  if (level <= 2) {
    const n = level === 1 ? pick(rng, [1, 2]) : pick(rng, [8, 8, 6, 7, 9, 10, 12]);
    const p = level === 1 ? pick(rng, [1.5, 2, 2.5, 3, 4, 1]) : pick(rng, [0.5, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5]);
    const [goal, lo, hi, st] = pick(rng, (level === 1
      ? [["ein E-Bike", 2000, 4000, 250], ["den Führerschein", 2500, 4000, 250], ["eine Reise nach dem Abitur", 1500, 3000, 250], ["ein Musikinstrument", 800, 3000, 100], ["einen Laptop fürs Studium", 800, 2000, 100]]
      : [["das erste eigene Auto", 6000, 15000, 500], ["das Studium", 8000, 20000, 1000], ["die Kaution für die erste Wohnung", 2000, 4000, 250], ["ein Auslandsjahr", 8000, 15000, 500], ["eine große Reise nach der Ausbildung", 3000, 6000, 500]]) as [string, number, number, number][]);
    const kn = randInt(rng, lo / st, hi / st) * st;
    const q = qFac(p);
    const k0 = kn / q ** n;
    const qn = n === 1 ? nf(q) : `${nf(q)}^${n}`;
    const qnTaschen = n === 1 ? "" : `${qn} ≈ ${fx(q ** n, 6)}; `;
    return {
      context: "k0: " + goal,
      intro: [text(`${level === 1 ? `${name} möchte` : `Die Eltern von ${name} möchten`} in ${n === 1 ? "einem Jahr" : n + " Jahren"} ${eur(kn)} für ${goal} haben. ${pick(rng, level === 1 ? ACCOUNTS_NOM : ACCOUNTS_NOM.filter((a) => !a.includes("Tagesgeld")))} bringt ${pct(p)} Zinsen pro Jahr (Zinseszins).`)],
      steps: [{ ...step("Wie viel Geld muss heute angelegt werden? Runde auf Cent.", [math(`K(0) \\cdot ${n === 1 ? texNum(q) : powT(q, n)} = ${texNum(kn)}`), text("K(0) ≈ ", moneyGap(k0, k0Ms(kn, q ** n, p, n)))],
        `Stelle K(0) · ${qn} = ${nf(kn)} nach K(0) um.`, `K(0) = ${eur(kn)} : ${qn} ≈ ${eur(roundTo(k0, 2))}.`, [
          wl("Umstellen", `K(0) = ${nf(kn)} : ${qn}.`, `K(0) = \\frac{${texNum(kn)}}{${n === 1 ? texNum(q) : powT(q, n)}}`),
          wl("Taschenrechner", `${qnTaschen}${nf(kn)} : ${n === 1 ? nf(q) : fx(q ** n, 6)} ≈ ${eur(roundTo(k0, 2))}.`),
          wl("Probe", `${eur(roundTo(k0, 2))} · ${qn} ≈ ${eur(roundTo(roundTo(k0, 2) * q ** n, 2))}.`),
        ]), hintRetry: n === 1
          ? `Teile ${eur(kn)} durch den Zinsfaktor ${nf(q)}.`
          : `Rechne zuerst ${nf(q)}^${n} ≈ ${fx(q ** n, 6)}. Teile dann ${eur(kn)} durch diesen Wert.` }],
    };
  }
  // Stufe 3: Zinsänderung nach einigen Jahren
  const n1 = randInt(rng, 2, 5), n2 = randInt(rng, 2, 6);
  const p1 = pick(rng, [1, 1.5, 2, 0.5, 1.25]), p2 = pick(rng, [2.5, 3, 2, 3.5, 2.75]);
  const kn = randInt(rng, 6, 40) * 500;
  const f = qFac(p1) ** n1 * qFac(p2) ** n2;
  const k0 = kn / f;
  return {
    context: "k0-stufe",
    intro: [text(`${name} möchte in ${n1 + n2} Jahren ${eur(kn)} haben. Die Bank zahlt in den ersten ${n1} Jahren ${pct(p1)}, danach ${pct(p2)} Zinsen pro Jahr (Zinseszins).`)],
    steps: [{ ...step("Wie viel Geld muss heute angelegt werden? Runde auf Cent.", [text("K(0) ≈ ", moneyGap(k0, [
      mk(kn / qFac(p2) ** (n1 + n2), `Die ersten ${n1} Jahre gilt ein anderer Zinssatz.`, "Du hast für die ganze Laufzeit den zweiten Zinssatz genommen. Die ersten Jahre gelten mit dem ersten Zinssatz.", "k0.ein-satz"),
      mk(kn / qFac((p1 + p2) / 2) ** (n1 + n2), "Mit dem Mittelwert der Zinssätze stimmt es nicht – rechne mit beiden Faktoren.", "Du hast den Mittelwert der beiden Zinssätze genutzt. Beide Zeiträume müssen mit ihrem eigenen Faktor gerechnet werden.", "k0.mittelwert"),
      mk(kn / qFac(p1) ** n2 / qFac(p2) ** n1, "Achte darauf, welcher Zinssatz wie viele Jahre gilt.", "Du hast die Zinssätze vertauscht: Der erste Satz gilt für die ersten Jahre, der zweite für die restlichen.", "k0.vertauscht"),
      mk(kn * f, "Rückwärts wird geteilt, nicht multipliziert.", "Du hast mit dem Gesamtfaktor multipliziert. Vom Endkapital zurück wird geteilt.", "k0.mal"),
    ]))],
      `Wie viele Jahre gelten mit ${pct(p1)}, wie viele mit ${pct(p2)}? Welche zwei Faktoren gehören zu den beiden Abschnitten?`, `K(0) = ${eur(kn)} : (${nf(qFac(p1))}^${n1} · ${nf(qFac(p2))}^${n2}) ≈ ${eur(roundTo(k0, 2))}.`, [
        wl("Ansatz", `K(0) · ${nf(qFac(p1))}^${n1} · ${nf(qFac(p2))}^${n2} = ${nf(kn)}.`, `K(0) \\cdot ${powT(qFac(p1), n1)} \\cdot ${powT(qFac(p2), n2)} = ${texNum(kn)}`),
        wl("Gesamtfaktor", `${nf(qFac(p1))}^${n1} · ${nf(qFac(p2))}^${n2} ≈ ${fx(f, 6)}.`),
        wl("Teilen", `K(0) = ${nf(kn)} : ${fx(f, 6)} ≈ ${eur(roundTo(k0, 2))}.`),
      ]), hintRetry: `Rechne zuerst den Gesamtfaktor ${nf(qFac(p1))}^${n1} · ${nf(qFac(p2))}^${n2} ≈ ${fx(f, 6)}. Teile dann ${eur(kn)} durch diesen Wert.` }],
  };
}

// zinsformel-pruefen -------------------------------------------------------------

function zinsPruefen(level: Level, rng: Rng): Draft {
  const name = pick(rng, SAVERS);
  const k0 = randInt(rng, 4, 40) * 250;
  if (level <= 2) {
    const p = randInt(rng, 1, 8) / 2;
    const odd = level === 1 ? -1 : coin(rng, 0.8) ? randInt(rng, 1, 4) : -1;
    const pOdd = odd > 0 ? retry(() => { const x = p + pick(rng, [-1, -0.5, 0.5, 1]); return x > 0 ? x : null; }) : p;
    const vals = [k0];
    for (let y = 1; y <= 4; y++) vals.push(roundTo(vals[y - 1] * qFac(y === odd ? pOdd : p), 2));
    const qs = vals.slice(1).map((v, i) => v / vals[i]);
    const qRow = qs.map((q, i) => [rgap(q, 3, [mk(vals[i] / vals[i + 1], "Teile den neuen Kontostand durch den alten.", "Du hast den alten durch den neuen Kontostand geteilt. Der Quotient ist neuer Wert durch alten Wert.", "pruef.kehrwert"), mk(vals[i + 1] - vals[i], "Gesucht ist der Quotient, nicht die Differenz.", "Du hast die Differenz gebildet. Für den Zinssatz brauchst du den Quotienten zweier aufeinanderfolgender Kontostände.", "pruef.differenz")])]);
    const table = tbl([["Jahr"], ...vals.map((_, i) => [String(i)])], [[["Kontostand"], ...vals.map((v) => [eur(v)])], [["Quotient"], ["–"], ...qRow]]);
    if (level === 1) {
      return {
        context: "pruefen",
        intro: [text(`So hat sich das Guthaben auf ${genitive(name)} Sparkonto entwickelt:`)],
        steps: [step("Berechne die Quotienten (auf Tausendstel gerundet) und gib den Zinssatz an.", [table, text("Zinssatz p = ", xgap(p, [mk(qFac(p), "Das ist der Zinsfaktor. Der Zinssatz ist (q − 1) · 100.", "Du hast den Zinsfaktor angegeben. Der Zinssatz ist der Teil über 1, in Prozent.", "pruef.faktor"), mk(cleanNum(p / 100), "Gib den Zinssatz in Prozent an.", "Du hast den Zinssatz als Dezimalzahl angegeben. Prozent heißt „von hundert“.", "pruef.dezimal")], { unit: "%" }))],
          `Teile ${eur(vals[1])} durch ${eur(vals[0])}. Bleiben alle Quotienten gleich?`, `Alle Quotienten sind ${nf(qFac(p))}: fester Zinssatz ${pct(p)}.`, [
            wl("Quotienten", qs.map((q) => fx(q, 3)).join("; ") + "."),
            wl("Zinssatz", `q = ${nf(qFac(p))}, also p = ${pct(p)}.`),
          ])],
      };
    }
    const opts = ["Ja, der Zinssatz ist jedes Jahr gleich.", ...[1, 2, 3, 4].map((y) => `Nein, im ${y}. Jahr ist der Zinssatz anders.`)];
    const ans = odd > 0 ? odd : 0;
    return {
      context: "pruefen",
      intro: [text(`So hat sich das Guthaben auf ${genitive(name)} Sparkonto entwickelt:`)],
      steps: [step("Berechne die Quotienten (auf Tausendstel gerundet). Wurde jedes Jahr gleich verzinst?", [table, { t: "choice", options: opts, answer: [ans], mistakes: opts.map((_, i) => ({ option: i, message: i === 0 ? "Vergleiche die Quotienten genau: Sind wirklich alle gleich?" : "Schau noch einmal: Welcher Quotient passt nicht zu den anderen?" })).filter((m) => m.option !== ans) }],
        `Rechne die Quotienten von ${eur(vals[0])} bis ${eur(vals[4])} der Reihe nach aus. Bleiben alle gleich oder weicht einer ab?`, odd > 0 ? `Im ${odd}. Jahr ist der Quotient ${nf(qFac(pOdd))} statt ${nf(qFac(p))}.` : `Alle Quotienten sind ${nf(qFac(p))}.`, [
          wl("Quotienten", qs.map((q, i) => `Jahr ${i + 1}: ${fx(q, 3)}`).join("; ") + "."),
          wl("Urteil", odd > 0 ? `Im ${odd}. Jahr gab es ${pct(pOdd)} statt ${pct(p)}.` : `Jedes Jahr ${pct(p)}.`),
        ])],
    };
  }
  // Stufe 3: nur Kontostände nach 5, 10 und 20 Jahren
  const p = randInt(rng, 2, 8) / 2;
  const same = coin(rng);
  const p2 = same ? p : retry(() => { const x = p + pick(rng, [-1, -0.5, 0.5, 1]); return x >= 1 ? x : null; });
  const ts = [0, 5, 10, 20];
  const vals = [k0, roundTo(k0 * qFac(p) ** 5, 2)];
  vals.push(roundTo(vals[1] * qFac(p) ** 5, 2));
  vals.push(roundTo(vals[2] * qFac(p2) ** 10, 2));
  const spans = [5, 5, 10];
  const qs = vals.slice(1).map((v, i) => (v / vals[i]) ** (1 / spans[i]));
  return {
    context: "pruefen-lang",
    intro: [text(`Von ${genitive(name)} Geldanlage kennt man nur diese Kontostände:`), tbl([["nach … Jahren"], ...ts.map((t) => [String(t)])], [[["Kontostand"], ...vals.map((v) => [eur(v)])]])],
    steps: [{ ...step("Berechne für jeden Zeitraum den Zinsfaktor pro Jahr (auf Zehntausendstel gerundet). Wurde immer gleich verzinst?", [
      tbl([["Zeitraum"], ["Zinsfaktor pro Jahr"]], qs.map((q, i) => [[`Jahr ${ts[i]} bis ${ts[i + 1]}`], [rgap(q, 4, [mk(vals[i + 1] / vals[i], `Das ist der Faktor für ${spans[i]} Jahre. Gesucht ist der Faktor pro Jahr.`, "Das ist der Faktor für mehrere Jahre. Pro Jahr brauchst du die passende Wurzel.", "pruef.zeitraum"), mk(1 + (vals[i + 1] / vals[i] - 1) / spans[i], "Die Zinsen bauen aufeinander auf – ziehe die Wurzel, statt die Zunahme zu teilen.", "Du hast die Gesamtzunahme gleichmäßig auf die Jahre verteilt. Jede Zunahme bezieht sich auf den dann schon größeren Betrag.", "pruef.linear")], { roundSlack: 1 })]]), false),
      { t: "choice", options: ["Ja, immer derselbe Zinssatz.", "Nein, der Zinssatz hat sich geändert."], answer: [same ? 0 : 1], mistakes: [{ option: same ? 1 : 0, message: same ? "Vergleiche die Faktoren pro Jahr – nicht die Zuwächse in Euro." : "Vergleiche die Zinsfaktoren pro Jahr: Ist einer anders?" }] },
    ], "Der Zinsfaktor pro Jahr ist die n-te Wurzel aus Endkapital : Anfangskapital, wobei n die Zahl der Jahre des Zeitraums ist. Von Jahr 10 bis 20 ist n = 10.", same ? `Alle Faktoren ≈ ${nf(qFac(p))}: immer ${pct(p)}.` : `Bis Jahr 10 ≈ ${nf(qFac(p))}, danach ≈ ${nf(qFac(p2))}: Der Zinssatz hat sich geändert.`, [
      wl("Faktoren", qs.map((q, i) => `${spans[i]}. Wurzel aus ${fx(vals[i + 1] / vals[i], 4)} ≈ ${fx(q, 4)}`).join("; ") + "."),
      wl("Urteil", same ? `Immer ${pct(p)} pro Jahr.` : `Erst ${pct(p)}, ab Jahr 10 ${pct(p2)}.`),
    ]), hintRetry: `Teile ${eur(vals[1])} durch ${eur(vals[0])}, das ergibt ${fx(vals[1] / vals[0], 4)}. Ziehe daraus die ${spans[0]}-te Wurzel.` }],
  };
}
const genitive = (n: string) => (/[sßxz]$/.test(n) ? n + "’" : n + "s");

// zinsformel-angebote ------------------------------------------------------------

function angebote(level: Level, rng: Rng): Draft {
  const name = pick(rng, SAVERS);
  const k0 = randInt(rng, 4, 40) * 250;
  if (level === 1) {
    const wantA = coin(rng);
    const { n, pA, pB, bonus } = retry(() => {
      const n = randInt(rng, 3, 8);
      const pA = randInt(rng, 4, 14) * 0.25, pB = pA - pick(rng, [0.25, 0.5]);
      const bonus = randInt(rng, 1, 30) * 10;
      const a = k0 * qFac(pA) ** n, b = k0 * qFac(pB) ** n + bonus;
      return pB > 0 && Math.abs(a - b) >= 3 && (a > b) === wantA ? { n, pA, pB, bonus } : null;
    });
    const a = k0 * qFac(pA) ** n, b = k0 * qFac(pB) ** n + bonus;
    const opts = ["Angebot A ist besser.", "Angebot B ist besser."];
    const ans = a > b ? 0 : 1;
    return {
      context: "angebote-bonus",
      intro: [text(`${name} will ${eur(k0)} für ${n} Jahre anlegen.`), text(`Angebot A: ${pct(pA)} Zinsen pro Jahr.`), text(`Angebot B: ${pct(pB)} Zinsen pro Jahr und am Ende ${eur(bonus)} Bonus.`)],
      steps: [{ ...step("Berechne beide Endbeträge (auf Cent gerundet) und wähle das bessere Angebot.", [
        text("Angebot A: ", moneyGap(a, kapitalMs(k0, pA, n))),
        text("Angebot B: ", moneyGap(b, [mk(b - bonus, "Denk an den Bonus am Ende.", "Du hast den Bonus vergessen. Er kommt am Ende zum Endbetrag dazu.", "angebot.bonus"), mk(k0 * (1 + pB * n / 100) + bonus, "Beim Zinseszins werden auch die Zinsen verzinst.", "Du hast mit einfachen Zinsen gerechnet. Beim Zinseszins werden die Zinsen jedes Jahr mitverzinst.", "zins.einfach")])),
        { t: "choice", options: opts, answer: [ans], mistakes: [{ option: 1 - ans, message: "Vergleiche die beiden Endbeträge." }] },
      ], "K(n) = K(0) · qⁿ; bei B kommt der Bonus am Ende dazu.", `A: ${eur(roundTo(a, 2))}, B: ${eur(roundTo(b, 2))} – ${ans === 0 ? "A" : "B"} ist besser.`, [
        wl("A", `${nf(k0)} · ${nf(qFac(pA))}^${n} ≈ ${eur(roundTo(a, 2))}.`),
        wl("B", `${nf(k0)} · ${nf(qFac(pB))}^${n} + ${nf(bonus)} ≈ ${eur(roundTo(b, 2))}.`),
      ]), hintRetry: `${nf(qFac(pA))}^${n} ≈ ${fx(qFac(pA) ** n, 6)}. Multipliziere das mit ${eur(k0)}.` }],
    };
  }
  // Stufenzins
  const { ps, fixed } = retry(() => {
    const start = level === 2 ? pick(rng, [0.5, 0.75, 1, 1.25, 1.5]) : randInt(rng, 1, 4) * 0.5;
    const inc = level === 2 ? pick(rng, [0.25, 0.5, 0.75, 1]) : pick(rng, [0.75, 1, 1.25, 1.5]);
    const ps = [0, 1, 2, 3].map((i) => cleanNum(start + inc * i));
    if (ps[3] > (level === 2 ? 4 : 5)) return null;
    const geo = (ps.reduce((acc, p) => acc * qFac(p), 1) ** 0.25 - 1) * 100;
    const arith = ps.reduce((a, b) => a + b, 0) / 4;
    const fixed = cleanNum(Math.round((geo + pick(rng, [-0.25, -0.15, 0.1, 0.2, 0.25])) * 20) / 20);
    return level === 3 ? (Math.abs(roundTo(geo, 3) - roundTo(arith, 3)) >= 0.004 ? { ps, fixed } : null)
      : Math.abs(k0 * (qFac(fixed) ** 4 - ps.reduce((acc, p) => acc * qFac(p), 1))) >= 2 && fixed > 0 ? { ps, fixed } : null;
  });
  const stufe = k0 * ps.reduce((acc, p) => acc * qFac(p), 1);
  const intro = [text(`${name} will ${eur(k0)} für 4 Jahre anlegen. Beim Stufenzins-Angebot gibt es im 1. bis 4. Jahr ${ps.map(pct).join(", ")} Zinsen.${level === 2 ? ` Das andere Angebot zahlt jedes Jahr ${pct(fixed)}.` : ""}`)];
  if (level === 2) {
    const f = k0 * qFac(fixed) ** 4;
    const ans = stufe > f ? 0 : 1;
    const arith = ps.reduce((a, b) => a + b, 0) / 4;
    return {
      context: "angebote-stufe",
      intro,
      steps: [{ ...step("Berechne beide Endbeträge (auf Cent gerundet) und wähle das bessere Angebot.", [
        text("Stufenzins: ", moneyGap(stufe, [mk(k0 * qFac(ps[3]) ** 4, "Jedes Jahr gilt ein anderer Zinssatz – multipliziere alle vier Faktoren.", "Du hast viermal den letzten Zinssatz genommen. Jedes Jahr hat aber seinen eigenen Faktor.", "stufe.ein-satz"), mk(k0 * (1 + ps.reduce((a, b) => a + b, 0) / 100), "Auch beim Stufenzins werden die Zinsen mitverzinst.", "Du hast die Zinssätze addiert statt die Faktoren zu multiplizieren.", "stufe.summe")])),
        text("Fester Zins: ", moneyGap(f, kapitalMs(k0, fixed, 4))),
        { t: "choice", options: ["Stufenzins ist besser.", "Fester Zins ist besser."], answer: [ans], mistakes: [{ option: 1 - ans, message: `Vergleiche die Endbeträge – nicht nur den Mittelwert ${pct(arith)} mit ${pct(fixed)}.` }] },
      ], `Das Stufenzins-Angebot gilt für ${eur(k0)} und ${ps.length} Jahre. Welche ${ps.length} Faktoren multiplizierst du?`, `Stufenzins ${eur(roundTo(stufe, 2))}, fester Zins ${eur(roundTo(f, 2))}.`, [
        wl("Stufenzins", `${nf(k0)} · ${ps.map((p) => nf(qFac(p))).join(" · ")} ≈ ${eur(roundTo(stufe, 2))}.`),
        wl("Fester Zins", `${nf(k0)} · ${nf(qFac(fixed))}^4 ≈ ${eur(roundTo(f, 2))}.`),
        wl("Vergleich", `${ans === 0 ? "Der Stufenzins" : "Der feste Zins"} bringt mehr.`),
      ]), hintRetry: `Die vier Jahresfaktoren ergeben im Produkt ${fx(ps.reduce((acc, p) => acc * qFac(p), 1), 6)}. Multipliziere das mit ${eur(k0)}.` }],
    };
  }
  const geo = (ps.reduce((acc, p) => acc * qFac(p), 1) ** 0.25 - 1) * 100;
  const arith = ps.reduce((a, b) => a + b, 0) / 4;
  const ch = choice(rng, "Die Zinsfaktoren werden multipliziert – deshalb braucht man die 4. Wurzel aus ihrem Produkt.", [
    "Man muss die vier Zinssätze addieren und durch 4 teilen.",
    "Der Durchschnitt ist der Zinssatz des letzten Jahres, weil er am längsten wirkt.",
    "Der Durchschnitt ist der Zinssatz des ersten Jahres.",
  ], {
    "Man muss die vier Zinssätze addieren und durch 4 teilen.": "Die Zinsen werden nicht addiert: Jedes Jahr wird der Kontostand mit einem Faktor multipliziert.",
    "Der Durchschnitt ist der Zinssatz des letzten Jahres, weil er am längsten wirkt.": "Jeder Zinssatz wirkt genau ein Jahr.",
    "Der Durchschnitt ist der Zinssatz des ersten Jahres.": "Alle vier Jahre zählen für den Durchschnitt.",
  });
  return {
    context: "angebote-mittel",
    intro,
    steps: [{ ...step("Welcher feste Zinssatz führt zum selben Endbetrag? Runde auf Tausendstel und wähle die Begründung.", [
      text("durchschnittlicher Zinssatz ≈ ", rgap(geo, 3, [mk(arith, "Das ist das arithmetische Mittel. Die Faktoren werden aber multipliziert.", "Beim Zinseszins werden die Faktoren multipliziert. Deshalb passt das geometrische Mittel: 4. Wurzel aus dem Produkt der Faktoren.", "stufe.arithmetisch"), mk(ps.reduce((a, b) => a + b, 0), "Das ist die Summe der Zinssätze.", "Du hast die vier Zinssätze addiert. Gesucht ist der eine feste Zinssatz, der zum selben Endbetrag führt.", "stufe.summe")], { unit: "%" })),
      ch,
    ], `Der feste Zinssatz soll für ${eur(k0)} nach ${ps.length} Jahren denselben Endbetrag ergeben. Was muss dann für die ${ps.length} Jahresfaktoren gelten?`, `q = 4. Wurzel aus (${ps.map((p) => nf(qFac(p))).join(" · ")}) ≈ ${fx(1 + geo / 100, 5)}, also ≈ ${fx(geo, 3)} % (arithmetisches Mittel: ${pct(arith)}).`, [
      wl("Produkt", `${ps.map((p) => nf(qFac(p))).join(" · ")} ≈ ${fx(ps.reduce((acc, p) => acc * qFac(p), 1), 6)}.`),
      wl("Wurzel", `q = 4. Wurzel daraus ≈ ${fx(1 + geo / 100, 5)}, p ≈ ${fx(geo, 3)} %.`),
      wl("Vergleich", `Das arithmetische Mittel ${pct(arith)} ist etwas zu groß.`),
    ]), hintRetry: `Das Produkt der vier Jahresfaktoren ist ${fx(ps.reduce((acc, p) => acc * qFac(p), 1), 6)}. Ziehe daraus die 4-te Wurzel.` }],
  };
}

// ===========================================================================
// 3.3 Exponentielle Abnahme

// expabnahme-faktor --------------------------------------------------------------

const decF = (r: number) => cleanNum(1 - r / 100);

function abnahmeFaktor(level: Level, rng: Rng): Draft {
  type Row = Inline[][];
  const rowUm = (r: number): Row => [[`nimmt um ${pct(r)} ab`], [xgap(decF(r), [
    mk(cleanNum(r / 100), "Das ist der Anteil, der wegfällt. Der Faktor gibt an, was übrig bleibt.", `Um ${pct(r)} abnehmen heißt: ${pct(100 - r)} bleiben übrig.`, "abn.rate-statt-faktor"),
    mk(factorOf(r), "Das wäre eine Zunahme. Bei Abnahme ist der Faktor kleiner als 1.", "Du hast 1 + Rate gerechnet. Bei einer Abnahme bleibt weniger übrig: 1 − Rate.", "abn.zunahme"),
    mk(cleanNum(1 - r / 10), "Prozent heißt „von hundert“.", `Du hast ${nf(r)} % als ${nf(cleanNum(r / 10))} statt als ${nf(cleanNum(r / 100))} abgezogen.`, "abn.stellen"),
  ])]];
  const rowAuf = (s: number): Row => [[`nimmt auf ${pct(s)} ab`], [xgap(cleanNum(s / 100), [mk(decF(s), "„Auf“ heißt: So viel bleibt übrig – nicht so viel fällt weg.", "Du hast „auf s %“ wie „um s %“ gelesen. „Auf“ gibt an, welcher Anteil bleibt.", "abn.auf-um"), mk(s, "Der Faktor ist eine Dezimalzahl zwischen 0 und 1.", "Du hast die Prozentzahl als Faktor genommen. Der Faktor ist s geteilt durch 100.", "abn.prozentzahl")])]];
  const rowUmGap = (r: number): Row => [["nimmt um ", xgap(r, [mk(cleanNum(100 - r), "Das ist der Anteil, der übrig bleibt. Gesucht ist, wie viel wegfällt.", "Du hast den Rest als Rate angegeben. Gefragt ist der Anteil, der wegfällt.", "abn.auf-statt-um"), mk(decF(r), "Gib die Rate in Prozent an.", "Du hast die Rate als Dezimalzahl angegeben. In Prozent gehört noch der Faktor 100 dazu.", "abn.dezimal")], { unit: "%" }), " ab"], [nf(decF(r))]];
  const rowAufGap = (r: number): Row => [["nimmt auf ", xgap(cleanNum(100 - r), [mk(r, "Das ist der Anteil, der wegfällt. „Auf“ fragt, was übrig bleibt.", "Du hast den wegfallenden Anteil angegeben. „Auf“ fragt nach dem Anteil, der bleibt.", "abn.um-statt-auf")], { unit: "%" }), " ab"], [nf(decF(r))]];
  let rows: Row[];
  let summary: string[];
  if (level === 1) {
    const rs = sample(rng, [10, 20, 50, 25, 30, 40, 5, 15, 60, 75, 80, 90, 35], 4);
    rows = rs.map((r, i) => (i % 2 === 0 ? rowUm(r) : rowUmGap(r)));
    summary = rs.map((r) => `um ${pct(r)} ↔ ${nf(decF(r))}`);
  } else if (level === 2) {
    const rs = sample(rng, [2.5, 7.5, 0.5, 1.5, 12.5, 8, 3, 4, 6, 0.2, 1.2], 2);
    const ss = sample(rng, [92, 85, 70, 97, 99, 64, 88, 45], 2);
    const us = sample(rng, [8, 2.5, 35, 4, 0.5, 12, 1.5].filter((x) => !rs.includes(x)), 1);
    rows = shuffle(rng, [rowUm(rs[0]), rowUm(rs[1]), rowAuf(ss[0]), rowAufGap(100 - ss[1]), rowUmGap(us[0])]);
    summary = [...rs.map((r) => `um ${pct(r)} → ${nf(decF(r))}`), `auf ${pct(ss[0])} → ${nf(ss[0] / 100)}`, `${nf(decF(100 - ss[1]))} → auf ${pct(ss[1])}`, `${nf(decF(us[0]))} → um ${pct(us[0])}`];
  } else {
    const bs = sample(rng, [0.35, 0.65, 1.35, 0.05, 1.05, 0.95, 0.15, 1.15, 2.5, 0.25, 1.25, 0.75, 0.6, 1.6, 0.995, 1.004], 5);
    rows = bs.map((b) => {
      const up = b > 1;
      const r = cleanNum(Math.abs(b - 1) * 100);
      return [[`Faktor ${nf(b)}`], ["nimmt um ", xgap(r, [mk(cleanNum(b * 100), up ? "Das ist der neue Wert in Prozent. Wie viel kommt dazu?" : "So viel bleibt übrig. Gesucht ist, wie viel wegfällt.", up ? "Du hast den neuen Wert in Prozent angegeben. Gesucht ist die Veränderung gegenüber 100 %." : "Du hast den Anteil angegeben, der bleibt. Gesucht ist der Anteil, der wegfällt.", "abn.auf-statt-um")], { unit: "%" }), " ", sel(["zu", "ab"], up ? 0 : 1, [{ option: up ? 1 : 0, message: up ? "Der Faktor ist größer als 1 – der Bestand wird größer." : "Der Faktor ist kleiner als 1 – der Bestand wird kleiner." }])]] as Row;
    });
    summary = bs.map((b) => `${nf(b)}: um ${pct(cleanNum(Math.abs(b - 1) * 100))} ${b > 1 ? "zu" : "ab"}`);
  }
  return {
    steps: [step(level === 3 ? "Ergänze: Um wie viel Prozent nimmt der Bestand zu oder ab?" : "Ergänze die Tabelle.", [tbl(level === 3 ? [["Wachstumsfaktor"], ["Veränderung je Zeitschritt"]] : [["Der Bestand …"], ["Faktor b"]], rows, false)],
      level === 3 ? "Ist der Faktor b größer als 1, nimmt der Bestand zu um (b − 1) · 100 %. Ist er kleiner als 1, nimmt er ab um (1 − b) · 100 %." : "Abnahme um r %: b = 1 − r/100. Abnahme auf s %: b = s/100.", summary.join("; ") + ".", [
        wl("um", "„Nimmt um r % ab“: Es bleiben 100 % − r % übrig, b = 1 − r/100."),
        wl("auf", "„Nimmt auf s % ab“: Es bleiben s % übrig, b = s/100."),
        wl("Hier", summary.join("; ") + "."),
      ])],
  };
}

// expabnahme-erkennen ------------------------------------------------------------

const recFields = (b: number, bMs: Mistake[] = []) => math("B(n) = \\slot{0} \\cdot B(n-1)", [xgap(b, bMs)]);

function abnahmeErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Halbierung nur, wo sie zur Zeitspanne passt
    const h = pick(rng, [
      { key: "jod", t: "Die Masse an radioaktivem Jod-131 in einer Probe wird alle 8 Tage gemessen (in mg, n = Anzahl der 8-Tage-Abschnitte).", k: [1, 8] },
      { key: "medikament", t: "Die Wirkstoffmenge eines Medikaments im Blut wird alle 4 Stunden gemessen (in mg, n = Anzahl der 4-Stunden-Abschnitte).", k: [10, 40] },
      { key: "koffein", t: "Die Koffeinmenge im Körper wird alle 5 Stunden gemessen (in mg, n = Anzahl der 5-Stunden-Abschnitte).", k: [4, 12] },
      { key: "stoff", t: "Die Masse eines radioaktiven Stoffs in einer Probe wird jeden Tag gemessen (in g, n = Zeit in Tagen).", k: [1, 20] },
      { key: "glas", t: "Licht fällt durch mehrere gleiche getönte Scheiben. Hinter jeder Scheibe wird die Beleuchtungsstärke gemessen (in Lux, n = Anzahl der Scheiben).", k: [20, 60] },
    ]);
    const b0 = randInt(rng, h.k[0], h.k[1]) * 16;
    const v = seq(b0, 0.5, 5);
    return {
      context: "abnahme: " + h.key,
      intro: [text(h.t)],
      steps: [step("Berechne die Quotienten und gib die rekursive und die explizite Formel an.", [
        tbl([["n"], ...v.map((_, i) => [String(i)])], [[["B(n)"], ...v.map((x) => [nf(x)])], [["Quotient B(n) : B(n − 1)"], ["–"], ...v.slice(1).map((x, i) => [xgap(0.5, [mk(2, "Teile den neuen Wert durch den alten.", "Du hast den alten durch den neuen Wert geteilt. Der Quotient ist neuer Wert durch alten Wert.", "abn.kehrwert"), mk(cleanNum(v[i] - x), "Gesucht ist der Quotient, nicht die Differenz.", "Du hast die Differenz gebildet. Bei der Abnahme ist der Faktor der Quotient zweier aufeinanderfolgender Werte.", "abn.differenz")])])]]),
        text("rekursiv:"), recFields(0.5, [mk(2, "Bei Abnahme ist der Faktor kleiner als 1.", "Du hast den Kehrwert genommen. Weil der Bestand kleiner wird, liegt der Faktor zwischen 0 und 1.", "abn.kehrwert")]),
        text("explizit:"), explFields(b0, 0.5, [mk(v[1], "B(0) ist der Wert bei n = 0.", "Du hast den Wert nach einem Schritt genommen. Der Anfangsbestand steht bei n = 0.", "abn.startwert")], [mk(2, "Bei Abnahme ist der Faktor kleiner als 1.", "Du hast den Kehrwert genommen. Weil der Bestand kleiner wird, liegt der Faktor zwischen 0 und 1.", "abn.kehrwert")]),
      ], `Teile ${nf(v[1])} durch ${nf(v[0])}. Was ist bei allen Quotienten gleich?`, `Alle Quotienten sind 0,5: B(n) = 0,5 · B(n − 1) und B(n) = ${nf(b0)} · 0,5ⁿ.`, [
        wl("Quotienten", "Jeder Wert ist die Hälfte des vorigen: Quotient 0,5 < 1, also exponentielle Abnahme."),
        wl("Formeln", `B(n) = 0,5 · B(n − 1); B(n) = ${nf(b0)} · 0,5ⁿ.`, explT(b0, 0.5)),
      ])],
    };
  }
  if (level === 2) {
    const b = pick(rng, [0.8, 0.9, 0.75, 0.6, 0.8, 0.9]);
    const b0 = b === 0.8 || b === 0.6 ? randInt(rng, 1, 8) * 625 : b === 0.75 ? randInt(rng, 1, 6) * 256 : randInt(rng, 1, 9) * 1000;
    const ve = seq(b0, b, 5);
    const d = b0 * Math.min(1 - b, 0.2);
    const vl = [0, 1, 2, 3, 4].map((i) => cleanNum(b0 - d * i));
    const expFirst = coin(rng);
    const rowsV = expFirst ? [ve, vl] : [vl, ve];
    const labels = ["A", "B"];
    const qRow = (v: number[]) => v.slice(1).map((x, i) => [rgap(x / v[i], 2, [mk(v[i] / x, "Teile den neuen Wert durch den alten.", "Du hast den alten durch den neuen Wert geteilt. Der Quotient ist neuer Wert durch alten Wert.", "abn.kehrwert")])]);
    const expIdx = expFirst ? 0 : 1;
    return {
      intro: [text("Zwei Bestände nehmen ab (n = Anzahl der Zeitschritte).")],
      steps: [
        step("Berechne die Quotienten (auf Hundertstel gerundet). Welche Tabelle zeigt exponentielle Abnahme?", [
          tbl([["n"], ...ve.map((_, i) => [String(i)])], [
            [["Bestand A"], ...rowsV[0].map((x) => [nf(x)])], [["Quotient A"], ["–"], ...qRow(rowsV[0])],
            [["Bestand B"], ...rowsV[1].map((x) => [nf(x)])], [["Quotient B"], ["–"], ...qRow(rowsV[1])],
          ]),
          { t: "choice", options: labels.map((l) => "Tabelle " + l), answer: [expIdx], mistakes: [{ option: 1 - expIdx, message: "Hier nimmt der Bestand jedes Mal um denselben Betrag ab – das ist linear." }] },
        ], `Starte bei ${nf(rowsV[0][0])}: Vergleiche die Quotienten für n = 1 und n = 2 in beiden Tabellen. Bleiben sie in einer Tabelle gleich?`, `Tabelle ${labels[expIdx]}: Quotienten alle ${nf(b)}. Tabelle ${labels[1 - expIdx]}: gleiche Differenzen (−${nf(d)}), also linear.`, [
          wl("Quotienten", `Tabelle ${labels[expIdx]}: immer ${nf(b)}. Tabelle ${labels[1 - expIdx]}: ${vl.slice(1).map((x, i) => fx(x / vl[i], 2)).join("; ")}.`),
          wl("Urteil", `Konstanter Quotient ${nf(b)} < 1 bei Tabelle ${labels[expIdx]}: exponentielle Abnahme.`),
        ]),
        step(`Gib für Tabelle ${labels[expIdx]} die rekursive und die explizite Formel an.`, [text("rekursiv:"), recFields(b, [mk(cleanNum(1 - b), "Das ist der Anteil, der wegfällt – gesucht ist der Faktor.", "Du hast die Abnahmerate als Faktor genommen. Im Faktor steht, welcher Anteil bleibt.", "abn.rate-statt-faktor")]), text("explizit:"), explFields(b0, b, [], [mk(cleanNum(1 - b), "Das ist der Anteil, der wegfällt – gesucht ist der Faktor.", "Du hast die Abnahmerate als Faktor genommen. Im Faktor steht, welcher Anteil bleibt.", "abn.rate-statt-faktor")])],
          "Faktor = Quotient, Anfangsbestand = Wert bei n = 0.", `B(n) = ${nf(b)} · B(n − 1); B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, [
            wl("Formeln", `B(n) = ${nf(b)} · B(n − 1) mit B(0) = ${nf(b0)}; explizit B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, explT(b0, b)),
          ]),
      ],
    };
  }
  // Stufe 3: gerundete Messwerte, Faktor als Mittelwert
  const s = pick(rng, [
    { key: "schaum", intro: "Die Höhe des Milchschaums in einer Tasse wird jede Minute gemessen (in mm).", b0: [30, 45], bs: [0.85, 0.8, 0.9] },
    { key: "tee", intro: "Der Temperaturunterschied zwischen Tee und Zimmerluft wird alle 5 Minuten gemessen (in °C, n = Anzahl der 5-Minuten-Schritte).", b0: [60, 78], bs: [0.8, 0.85, 0.75] },
    { key: "licht", intro: "Licht fällt durch mehrere gleiche Glasplatten. Hinter jeder Platte wird die Beleuchtungsstärke gemessen (in Lux, n = Anzahl der Platten).", b0: [600, 900], bs: [0.9, 0.85, 0.8] },
    { key: "ball", intro: "Ein Ball springt immer wieder auf. Die Sprunghöhe wird nach jedem Aufprall gemessen (in cm, n = Anzahl der Aufpralle).", b0: [100, 160], bs: [0.7, 0.75, 0.8] },
  ]);
  const { v, qs } = retry(() => {
    const b = pick(rng, s.bs);
    const b0 = randInt(rng, s.b0[0], s.b0[1]);
    const v = seq(b0, b, 5).map((x, i) => (i === 0 ? b0 : Math.round(x * (1 + (rng() - 0.5) * 0.08))));
    const qs = v.slice(1).map((x, i) => x / v[i]);
    const r2 = qs.map((q) => roundTo(q, 2));
    const sp = Math.max(...r2) - Math.min(...r2);
    return sp >= 0.03 && sp <= 0.08 && v[4] > 5 ? { v, qs } : null;
  });
  const mean = qs.map((q) => roundTo(q, 2)).reduce((a, q) => a + q, 0) / 4;
  return {
    context: "messwerte: " + s.key,
    intro: [text(s.intro)],
    steps: [step("Berechne die Quotienten (auf Hundertstel) und ihren Mittelwert (auf Tausendstel). Gib dann die Formel mit dem Faktor b auf Hundertstel an.", [
      tbl([["n"], ...v.map((_, i) => [String(i)])], [[["B(n)"], ...v.map((x) => [nf(x)])], [["Quotient"], ["–"], ...qs.map((q, i) => [rgap(q, 2, [mk(v[i] / v[i + 1], "Teile den neuen Wert durch den alten.", "Du hast den früheren durch den späteren Wert geteilt. Der Quotient ist neuer Wert durch alten Wert.", "abn.kehrwert")])])]]),
      text("Mittelwert der Quotienten: ", rgap(mean, 3, qs.map((q) => mk(roundTo(q, 2), "Nimm alle vier Quotienten für den Mittelwert.", "Du hast nur einen Quotienten genommen. Der Mittelwert nutzt alle vier.", "abn.ein-quotient")))),
      math(`B(n) = ${texNum(v[0])} \\cdot {\\slot{0}}^{n}`, [rgap(mean, 2, [mk(cleanNum(1 - mean), "Das ist der Anteil, der wegfällt.", "Du hast die Abnahmerate als Faktor genommen. Im Faktor steht, welcher Anteil bleibt.", "abn.rate-statt-faktor")], { roundSlack: 1 })]),
    ], "Die Quotienten sind nur ungefähr gleich (Messwerte). Addiere sie und teile durch 4.", `Quotienten ${qs.map((q) => fx(q, 2)).join("; ")}; Mittelwert ≈ ${fx(mean, 3)}; B(n) = ${nf(v[0])} · ${fx(mean, 2)}ⁿ.`, [
      wl("Quotienten", qs.map((q) => fx(q, 2)).join("; ") + " – fast gleich, also näherungsweise exponentiell."),
      wl("Mittelwert", `(${qs.map((q) => fx(q, 2)).join(" + ")}) : 4 ≈ ${fx(mean, 3)}.`),
      wl("Formel", `B(n) = ${nf(v[0])} · ${fx(mean, 2)}ⁿ.`),
    ])],
  };
}

// expabnahme-berechnen -----------------------------------------------------------

/** plausible Abnahmeraten je Zeitschritt des Kontexts */
const DEC_RATES: Record<string, number[]> = { medikament: [10, 15, 20, 25], koffein: [10, 12, 15], auto: [8, 10, 12, 15], handy: [15, 20, 25, 30], jod: [8], schaum: [5, 8, 10, 12], chlor: [5, 8, 10, 12, 15], tee: [3, 4, 5, 6, 8], hamster: [5, 8, 10, 12, 15] };

function decMs(b0: number, r: number, n: number): Mistake[] {
  return [
    mk(b0 * (r / 100) ** n, "Um r % abnehmen: Es bleiben 100 % − r % übrig – das ist der Faktor.", `Mit ${nf(cleanNum(r / 100))} rechnest du nur mit dem Teil, der wegfällt.`, "abn.rate-statt-faktor"),
    mk(b0 * (1 - r * n / 100), "Die Prozente beziehen sich jedes Mal auf den aktuellen Bestand.", `${nf(b0)} · (1 − ${nf(n)} · ${nf(r)} %) wäre lineare Abnahme um immer denselben Betrag.`, "abn.linear"),
    mk(b0 * (1 + r / 100) ** n, "Der Bestand nimmt ab – der Faktor ist kleiner als 1.", "Du hast mit 1 + Rate gerechnet. Bei einer Abnahme wird 1 − Rate multipliziert.", "abn.zunahme"),
    mk(b0 * (1 - r / 100) * n, "Der Faktor steht in der Potenz.", "Du hast den Faktor nur einmal genommen und mit der Anzahl multipliziert. Jeder Zeitschritt multipliziert erneut.", "abn.mal-n"),
  ];
}

function abnahmeBerechnen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const ctx = pick(rng, DECAY);
    const d = ctx.count || ctx.unit === "€" ? 0 : 1;
    const rt = ctx.unit === "€" ? "Runde auf ganze Euro." : d === 0 ? "Runde auf Einer." : "Runde auf Zehntel.";
    const b0 = startOf(rng, ctx);
    const unitOpt = ctx.unit ? { unit: ctx.unit } : {};
    let r = pick(rng, DEC_RATES[ctx.key] ?? [10, 15, 20]);
    let per = ctx.time.every, ask = "", n = 0, nText = "";
    if (level === 1) { n = randInt(rng, 2, 8); ask = after(n, ctx.time); nText = String(n); }
    else {
      const opts: [string, string, number, string][] = ctx.time === TIME.min ? [["alle 10 Minuten", "nach einer Stunde", 6, "6"], ["alle 10 Minuten", "nach 25 Minuten", 2.5, "2,5"], ["alle 10 Minuten", "nach 45 Minuten", 4.5, "4,5"], ["alle 30 Sekunden", "nach 2 Minuten", 4, "4"]]
        : ctx.time === TIME.h ? [["alle 30 Minuten", "nach 2 Stunden", 4, "4"], ["alle 30 Minuten", "nach 45 Minuten", 1.5, "1,5"], ["jede Stunde", "nach 90 Minuten", 1.5, "1,5"], ["alle 2 Stunden", "nach 5 Stunden", 2.5, "2,5"]]
          : ctx.time === TIME.d ? [["jeden Tag", "nach 2 Wochen", 14, "14"], ["jeden Tag", "nach 36 Stunden", 1.5, "1,5"], ["jeden Tag", "nach einer Woche", 7, "7"]]
            : [["jedes Jahr", "nach 18 Monaten", 1.5, "1,5"], ["jedes Jahr", "nach 30 Monaten", 2.5, "2,5"], ["jedes Jahr", "nach einem halben Jahr", 0.5, "0,5"]];
      const o = pick(rng, opts);
      per = o[0]; ask = o[1]; n = o[2]; nText = o[3];
      const PER: Record<string, number[]> = { "alle 10 Minuten": [15, 20, 25, 30], "alle 30 Sekunden": [3, 4, 5], "alle 30 Minuten": [5, 8, 10], "alle 2 Stunden": [20, 25, 30] };
      if (PER[per]) r = pick(rng, PER[per]);
      if (ctx.key === "koffein") r = Math.min(r, 15);
      if (n >= 7 && ctx.key !== "jod") r = pick(rng, [3, 5, 8, 10]);
    }
    const val = b0 * decF(r) ** n;
    return {
      context: "abnahme: " + ctx.key,
      intro: [text(`${ctx.thing} nimmt ${per} um ${pct(r)} ab. ${ctx.start(nf(b0))}`)],
      steps: [{ ...step(`Berechne ${ctx.acc} ${ask}. ${rt}`, [text(`${ctx.name} ≈ `, rgap(val, d, decMs(b0, r, n), unitOpt))],
        level === 1 ? `Der Faktor ist 1 − ${nf(r)}/100. Setze n = ${n} ein.` : `Die Abnahme um ${pct(r)} gilt ${per}, gefragt ist die Zeit ${ask}. Wie viele Zeitschritte passen hinein?`, `b = ${nf(decF(r))}, n = ${nText}: ${qu(nf(b0), ctx.unit)} · ${nf(decF(r))}^(${nText}) ≈ ${qu(fx(val, d), ctx.unit)}.`, [
          wl("Faktor", `Abnahme um ${pct(r)}: b = 1 − ${nf(cleanNum(r / 100))} = ${nf(decF(r))}.`),
          ...(level === 2 ? [wl("n bestimmen", `In ${ask.replace("nach ", "")} passt der Zeitschritt (${per.replace(/^alle /, "").replace(/^(jede|jeden|jedes) /, "1 ")}) ${nText}-mal, also n = ${nText}.`)] : []),
          wl("Einsetzen", `${qu(nf(b0), ctx.unit)} · ${nf(decF(r))}^(${nText}) ≈ ${qu(fx(val, 3), ctx.unit)} ≈ ${qu(fx(val, d), ctx.unit)}.`, `B(${texNum(n)}) = ${texNum(b0)}${quTex(ctx.unit)} \\cdot ${powT(decF(r), n)}`),
        ]), hintRetry: `${nf(decF(r))}^(${nText}) ≈ ${fx(decF(r) ** n, 4)}. Multipliziere das mit ${qu(nf(b0), ctx.unit)}.` }],
    };
  }
  // Stufe 3: Rate pro 10 Minuten in Rate pro Stunde umrechnen und vergleichen
  const s = pick(rng, [
    { key: "wirkstoff", a: "Wirkstoff A", b: "Wirkstoff B", intro: (x: string, y: string) => `Wirkstoff A im Blut nimmt alle 10 Minuten um ${x} ab, Wirkstoff B jede Stunde um ${y}.` },
    { key: "duft", a: "Duftstoff A", b: "Duftstoff B", intro: (x: string, y: string) => `Duftstoff A in der Raumluft nimmt alle 10 Minuten um ${x} ab, Duftstoff B jede Stunde um ${y}.` },
    { key: "schaum", a: "Milchschaum", b: "Hafermilchschaum", intro: (x: string, y: string) => `Die Höhe von Milchschaum nimmt alle 10 Minuten um ${x} ab, die Höhe von Hafermilchschaum jede Stunde um ${y}.` },
    { key: "stoff", a: "Stoff A", b: "Stoff B", intro: (x: string, y: string) => `Stoff A in einer Probe nimmt alle 10 Minuten um ${x} ab, Stoff B jede Stunde um ${y}.` },
  ]);
  const { rA, rB } = retry(() => {
    const rA = pick(rng, [2, 3, 4, 5, 6, 8]);
    const hA = (1 - decF(rA) ** 6) * 100;
    const rB = Math.round(hA + pick(rng, [-4, -3, -2, 2, 3, 4]));
    return rB > 0 && rB < 60 && Math.abs(rB - hA) >= 1 ? { rA, rB } : null;
  });
  const bh = decF(rA) ** 6;
  const hA = (1 - bh) * 100;
  const aFaster = hA > rB;
  const opts = [`${s.a} nimmt schneller ab.`, `${s.b} nimmt schneller ab.`];
  return {
    context: "abnahme-vergleich: " + s.key,
    intro: [text(s.intro(pct(rA), pct(rB)))],
    steps: [step(`Rechne die Abnahme von ${s.a} auf eine Stunde um und vergleiche.`, [
      text("Faktor pro Stunde (auf Zehntausendstel) ≈ ", rgap(bh, 4, [mk(decF(rA * 6), `${nf(rA)} % · 6 = ${nf(rA * 6)} % – so würde der Bestand linear abnehmen.`, "Du hast die Raten für sechs Schritte addiert. Die Prozente beziehen sich aber jedes Mal auf den kleineren Rest.", "abn.linear"), mk(decF(rA) * 6, "Die sechs Faktoren werden multipliziert: b⁶.", "Du hast den Faktor mit sechs multipliziert. Er wird aber sechsmal angewendet – das ist eine Potenz.", "abn.mal-n")])),
      text("Abnahmerate pro Stunde (auf Hundertstel) ≈ ", rgap(hA, 2, [mk(rA * 6, "Die Prozente beziehen sich jedes Mal auf den kleineren Rest – deshalb nicht einfach · 6.", "Nach jeder Abnahme ist weniger da. Die nächsten Prozent beziehen sich auf diesen kleineren Rest, deshalb ist die Stundenrate kleiner als 6-mal die 10-Minuten-Rate.", "abn.linear"), mk(bh * 100, "Das ist der Anteil, der übrig bleibt. Gesucht ist, wie viel wegfällt.", "Du hast den Anteil angegeben, der bleibt. Gesucht ist die Abnahme in Prozent.", "abn.auf-statt-um")], { unit: "%", roundSlack: 1 })),
      { t: "choice", options: opts, answer: [aFaster ? 0 : 1], mistakes: [{ option: aFaster ? 1 : 0, message: "Vergleiche die beiden Raten pro Stunde." }] },
    ], "Eine Stunde hat sechs 10-Minuten-Schritte. Wie oft wird mit dem Faktor multipliziert?", `b = ${nf(decF(rA))}^6 ≈ ${fx(bh, 4)}, Rate ≈ ${fx(hA, 2)} % pro Stunde – ${aFaster ? s.a : s.b} nimmt schneller ab.`, [
      wl("Faktor", `${nf(decF(rA))}^6 ≈ ${fx(bh, 4)}.`),
      wl("Rate", `(1 − ${fx(bh, 4)}) · 100 % ≈ ${fx(hA, 2)} % pro Stunde (weniger als 6 · ${nf(rA)} % = ${nf(6 * rA)} %).`),
      wl("Vergleich", `${fx(hA, 2)} % ${aFaster ? ">" : "<"} ${pct(rB)}.`),
    ])],
  };
}

// expabnahme-halbwertszeit -------------------------------------------------------

type HL = { key: string; what: string; of: string; unit: typeof TIME.h; T: number; b0: number; u: string; q: string };
function hlCtx(rng: Rng): HL {
  return pick(rng, [
    () => ({ key: "medikament", what: "Ein Medikament im Blut", of: "eines Medikaments im Blut", unit: TIME.h, T: pick(rng, [2, 3, 4, 5, 6, 8]), b0: randInt(rng, 2, 10) * 80, u: "mg", q: "Menge" }),
    () => ({ key: "koffein", what: "Koffein im Körper", of: "von Koffein im Körper", unit: TIME.h, T: pick(rng, [4, 5, 6]), b0: randInt(rng, 2, 6) * 32, u: "mg", q: "Menge" }),
    () => ({ key: "ibuprofen", what: "Ibuprofen im Blut", of: "von Ibuprofen im Blut", unit: TIME.h, T: 2, b0: randInt(rng, 2, 8) * 32, u: "mg", q: "Menge" }),
    () => ({ key: "paracetamol", what: "Paracetamol im Blut", of: "von Paracetamol im Blut", unit: TIME.h, T: 2, b0: randInt(rng, 2, 8) * 64, u: "mg", q: "Menge" }),
    () => ({ key: "jod", what: "Radioaktives Jod-131", of: "von radioaktivem Jod-131", unit: TIME.d, T: 8, b0: randInt(rng, 1, 8) * 16, u: "mg", q: "Masse" }),
    () => ({ key: "radon", what: "Radioaktives Radon-222 in einer Luftprobe", of: "von radioaktivem Radon-222", unit: TIME.d, T: 3.8, b0: randInt(rng, 2, 10) * 80, u: "Bq", q: "Aktivität" }),
    () => ({ key: "stoff", what: "Ein radioaktiver Stoff in einer Probe", of: "eines radioaktiven Stoffs in einer Probe", unit: TIME.d, T: pick(rng, [3, 5, 6, 10, 12, 15, 20]), b0: randInt(rng, 1, 10) * 64, u: "g", q: "Masse" }),
    () => ({ key: "caesium", what: "Radioaktives Cäsium-137 im Boden", of: "von radioaktivem Cäsium-137 im Boden", unit: TIME.y, T: 30, b0: randInt(rng, 1, 10) * 16, u: "Bq/kg", q: "Aktivität" }),
    () => ({ key: "technetium", what: "Technetium-99m (für eine Untersuchung beim Arzt)", of: "von Technetium-99m", unit: TIME.h, T: 6, b0: randInt(rng, 2, 10) * 40, u: "MBq", q: "Aktivität" }),
  ])();
}
const FRAC_WORD: Record<number, string> = { 8: "ein Achtel", 16: "ein Sechzehntel", 32: "ein Zweiunddreißigstel" };

function halbwertszeit(level: Level, rng: Rng): Draft {
  const h = hlCtx(rng);
  if (level === 3) return hwzFaktor(h, rng);
  const U = h.unit;
  if (level === 1) {
    const cols = [0, 1, 2, 3];
    const v = cols.map((k) => h.b0 / 2 ** k);
    const frac = pick(rng, [16, 32, 8]);
    const kf = Math.log2(frac);
    return {
      context: "hwz: " + h.key,
      intro: [text(`${h.what} hat eine Halbwertszeit von ${nf(h.T)} ${h.T === 1 ? U.sg : U.dat}. Zu Beginn sind es ${nf(h.b0)} ${h.u}.`)],
      steps: [step("Ergänze die Tabelle und beantworte die Frage.", [
        tbl([[`Zeit in ${U.dat}`], ...cols.map((k) => [nf(k * h.T)])], [[[`${h.q} in ${h.u}`], [nf(h.b0)], ...v.slice(1).map((x, i) => [xgap(x, [mk(h.b0 - (h.b0 / 2) * (i + 1), "Halbwertszeit: Es wird jedes Mal der Rest halbiert, nicht dieselbe Menge abgezogen.", "Du hast jedes Mal die Hälfte des Anfangswerts abgezogen. Halbieren heißt aber, den jeweils verbliebenen Rest zu halbieren.", "hwz.linear"), mk(h.b0 / (2 * (i + 1)), `Nach ${i + 1} Halbwertszeiten wurde ${i + 1}-mal halbiert.`, "Du hast nur einmal halbiert und dann durch die Anzahl geteilt. Jede Halbwertszeit halbiert erneut.", "hwz.geteilt-n")].filter((m) => m.value !== x && m.value >= 0))])]]),
        text(`Nach wie vielen ${U.dat} ist nur noch ein ${frac === 8 ? "Achtel" : frac === 16 ? "Sechzehntel" : "Zweiunddreißigstel"} der Anfangsmenge übrig? Nach `, xgap(kf * h.T, [mk(frac * h.T, `${FRAC_WORD[frac].replace("ein", "Ein")} heißt: ${kf}-mal halbieren – nicht ${frac}-mal.`, "Du hast die Anzahl der Halbierungsschritte mit dem Nenner der Bruchmenge verwechselt. 1/16 heißt vier Halbierungen, nicht sechzehn.", "hwz.anzahl"), mk((frac / 2) * h.T, "Zähle, wie oft du halbieren musst.", "Du hast einen Halbierungsschritt zu wenig gezählt. Jede Halbierung halbiert den Rest erneut.", "hwz.anzahl")]), ` ${U.dat}.`),
      ], `In ${nf(h.T)} ${U.dat} halbiert sich der Rest. Wie oft musst du halbieren, bis nur noch ${FRAC_WORD[frac]} übrig ist?`, `${v.map(nf).join(" → ")}; ${FRAC_WORD[frac]} nach ${kf} Halbwertszeiten, also nach ${nf(kf * h.T)} ${U.dat}.`, [
        wl("Halbieren", `${v.map((x) => nf(x) + " " + h.u).join(" → ")}.`),
        wl("Frage", `1/${frac} = (1/2)^${kf}: ${kf} Halbwertszeiten, also ${kf} · ${nf(h.T)} = ${nf(kf * h.T)} ${U.dat}.`),
      ])],
    };
  }
  if (level === 2) {
    const T = h.T;
    const xStep = T <= 8 ? 1 : T <= 16 ? 2 : 5;
    const xMax = Math.ceil((4 * T) / xStep) * xStep + 2 * xStep;
    const b0 = pick(rng, [80, 100, 120, 160, 200, 240, 400]);
    const yStep = b0 / 8;
    const g: Coord = { t: "coord", xMin: 0, xMax, yMin: 0, yMax: b0 + yStep, xStep, yStep, xLabelEvery: xStep * (xMax / xStep > 16 ? 4 : 2), yLabelEvery: yStep * 2, xLabel: `t in ${U.pl}`, yLabel: `${h.q} in ${h.u}`, graphs: [{ fn: `${b0}*0.5^(x/${T})`, domain: [0, xMax] }], hlines: [{ y: b0 / 2 }, { y: b0 / 4 }] };
    const tol = xStep / 2;
    return {
      context: "hwz-graph: " + h.key,
      intro: [text(`Der Graph zeigt den Abbau ${h.of}.`)],
      steps: [step("Lies die Halbwertszeit ab und prüfe, ob sie beim zweiten Halbieren genauso lang ist.", [g,
        text(`Von ${nf(b0)} auf ${nf(b0 / 2)} ${h.u} dauert es etwa `, xgap(T, [mk(2 * T, "Das ist die Zeit bis zu einem Viertel.", "Du hast die Zeit bis zum nächsten Viertel genommen. Gesucht ist die Zeit bis zur Hälfte.", "hwz.viertel"), mk(b0 / 2, "Gesucht ist eine Zeit, kein Wert auf der y-Achse.", "Du hast einen y-Wert eingetragen. Auf der t-Achse steht die Zeit.", "hwz.achse")], { tolerance: tol, unit: U.pl })),
        text(`Von ${nf(b0 / 2)} auf ${nf(b0 / 4)} ${h.u} dauert es etwa `, xgap(T, [mk(2 * T, `Miss ab dem Zeitpunkt, an dem ${nf(b0 / 2)} ${h.u} erreicht sind – nicht ab t = 0.`, "Du hast vom Startpunkt aus gemessen. Die zweite Halbierung beginnt erst bei der halben Menge.", "hwz.ab-null")], { tolerance: tol, unit: U.pl })),
      ], `Gehe bei ${nf(b0 / 2)} ${h.u} waagerecht zum Graphen. Vergleiche dann den Abstand zum Start mit dem Abstand bis ${nf(b0 / 4)} ${h.u}.`, `Halbwertszeit ≈ ${nf(T)} ${U.pl}; von ${nf(b0 / 2)} auf ${nf(b0 / 4)} dauert es wieder ≈ ${nf(T)} ${U.pl}.`, [
        wl("Erste Hälfte", `${nf(b0 / 2)} ${h.u} wird bei t ≈ ${nf(T)} erreicht.`),
        wl("Zweite Hälfte", `${nf(b0 / 4)} ${h.u} bei t ≈ ${nf(2 * T)}: wieder ${nf(T)} ${U.pl} – die Halbwertszeit ist überall gleich.`),
      ])],
    };
  }
  throw new Error("unreachable");
}

/** Stufe 3: Faktor pro Zeiteinheit aus der Halbwertszeit */
function hwzFaktor(h: HL, rng: Rng): Draft {
  const T = h.key === "stoff" ? randInt(rng, 2, 40) : h.key === "medikament" ? randInt(rng, 2, 12) : h.key === "koffein" ? randInt(rng, 3, 7) : h.T;
  if (h.key === "stoff" && coin(rng)) h.unit = TIME.y;
  const U = h.unit;
  const b = 0.5 ** (1 / T);
  const r = (1 - b) * 100;
  return {
    context: "hwz-faktor: " + h.key + T,
    intro: [text(`${h.what} hat eine Halbwertszeit von ${nf(T)} ${T === 1 ? U.sg : U.dat}.`)],
    steps: [step(`Bestimme den Abnahmefaktor und die Abnahmerate pro ${U.sg}.`, [
      text("Stelle die Gleichung für den Faktor b auf:"),
      math("b^{\\slot{0}} = \\slot{1}", [xgap(T, [mk(1, `Die Hälfte ist erst nach ${nf(T)} ${U.dat} erreicht.`, "Du hast 1 als Exponenten genommen. Der Faktor b muss so oft angewendet werden, bis nur noch die Hälfte da ist.", "hwz.exponent")]), xgap(0.5, [mk(2, "Übrig bleibt die Hälfte – der Faktor ist kleiner als 1.", "Du hast den Kehrwert genommen. Nach einer Halbwertszeit bleibt die Hälfte übrig – als Faktor eine Zahl zwischen 0 und 1.", "hwz.kehrwert"), mk(50, "Schreibe die Hälfte als Dezimalzahl.", "Du hast die Prozentangabe geschrieben. In der Gleichung steht der Anteil ohne Prozentzeichen als Dezimalzahl.", "hwz.prozent")])]),
      text(`Faktor pro ${U.sg} (auf Zehntausendstel): b ≈ `, rgap(b, 4, [mk(1 - 0.5 / T, `Die Hälfte ist nicht gleichmäßig auf ${nf(T)} ${U.pl} verteilt – die Faktoren werden multipliziert.`, "Du hast die Hälfte gleichmäßig auf die Zeitschritte verteilt. Jeder Schritt multipliziert aber erneut.", "hwz.linear"), mk(0.5 / T, "Gesucht ist b mit b hoch " + nf(T) + " = 0,5.", "Du hast 0,5 durch die Anzahl geteilt. Gesucht ist die Zahl, die T-mal mit sich selbst multipliziert 0,5 ergibt.", "hwz.geteilt"), mk(0.5 ** T, "Umgekehrt: Aus bᵀ = 0,5 folgt b = T-te Wurzel aus 0,5.", "Du hast 0,5 potenziert statt die Wurzel zu ziehen.", "hwz.hoch")])),
      text(`Abnahmerate pro ${U.sg} (auf Hundertstel): ≈ `, rgap(r, 2, [mk(50 / T, `50 % : ${nf(T)} wäre lineare Abnahme. Weil jedes Mal vom kleineren Rest abgezogen wird, ist die Rate größer.`, "Du hast 50 % gleichmäßig auf die Schritte verteilt. Beim exponentiellen Abnehmen bezieht sich jede Abnahme auf den kleineren Rest.", "hwz.linear"), mk(b * 100, "Das ist der Anteil, der übrig bleibt.", "Du hast den Rest als Rate angegeben. Gesucht ist der Anteil, der pro Schritt wegfällt.", "hwz.auf-statt-um")], { unit: "%" })),
    ], `Nach ${nf(T)} ${U.dat} ist die Hälfte übrig. Wie oft wurde bis dahin mit b multipliziert?`, `b = 0,5^(1/${nf(T)}) ≈ ${fx(b, 4)}; Rate ≈ ${fx(r, 2)} % pro ${U.sg}.`, [
      wl("Ansatz", `b^${nf(T)} = 0,5, also b = 0,5^(1/${nf(T)}).`, Number.isInteger(T) ? `b = \\sqrt[${T}]{0{,}5}` : `b = 0{,}5^{\\frac{1}{${texNum(T)}}}`),
      wl("Taschenrechner", `b ≈ ${fx(b, 6)} ≈ ${fx(b, 4)}.`),
      wl("Rate", `(1 − ${fx(b, 4)}) · 100 % ≈ ${fx(r, 2)} %.`),
    ])],
  };
}

// expabnahme-graph-zuordnen ------------------------------------------------------

const DEC_STATEMENTS: [string, number][] = [
  ["Der Graph fällt von links nach rechts.", 2],
  ["In gleichen Zeitschritten nimmt der Bestand um denselben Betrag ab.", 0],
  ["In gleichen Zeitschritten nimmt der Bestand um denselben Prozentsatz ab.", 1],
  ["Der Bestand erreicht irgendwann den Wert 0.", 0],
  ["Der Bestand wird nie 0, kommt der 0 aber beliebig nahe.", 1],
  ["Der Quotient benachbarter Werte ist konstant.", 1],
  ["Die Differenz benachbarter Werte ist konstant.", 0],
  ["Der Graph ist eine fallende Gerade.", 0],
  ["Der Graph wird immer flacher.", 1],
  ["Der Anfangsbestand ist der Schnittpunkt mit der y-Achse.", 2],
  ["Von 100 auf 50 dauert es genauso lange wie von 50 auf 25.", 1],
  ["Pro Zeitschritt wird mit einer Zahl zwischen 0 und 1 multipliziert.", 1],
  ["Pro Zeitschritt wird eine feste Zahl subtrahiert.", 0],
  ["Die Werte werden mit der Zeit kleiner.", 2],
  ["Von 100 auf 50 dauert es genauso lange wie von 50 auf 0.", 0],
];

/** S1 je Aussage: eigener Prüfschritt, ohne die Zuordnung zu nennen */
const DEC_CHECK: Record<string, string> = {
  "Der Graph fällt von links nach rechts.": "Vergleiche die Graphen bei n = 0 und n = 2: Fallen beide von links nach rechts?",
  "In gleichen Zeitschritten nimmt der Bestand um denselben Betrag ab.": "Was bedeutet „derselbe Betrag“ für die Differenz zweier benachbarter Werte? Prüfe es an den ersten 2 Schritten.",
  "In gleichen Zeitschritten nimmt der Bestand um denselben Prozentsatz ab.": "Was bedeutet „derselbe Prozentsatz“ für den Quotienten zweier benachbarter Werte? Prüfe es an den ersten 2 Schritten.",
  "Der Bestand erreicht irgendwann den Wert 0.": "Wird eine fallende Gerade irgendwann 0? Wird eine immer flacher werdende Kurve auch 0?",
  "Der Bestand wird nie 0, kommt der 0 aber beliebig nahe.": "Welcher Graph kommt der 0 beliebig nahe, ohne sie zu erreichen: die Gerade oder die flacher werdende Kurve?",
  "Der Quotient benachbarter Werte ist konstant.": "Bleibt der Quotient bei einer festen Subtraktion gleich oder bei einem festen Faktor? Rechne 2 Schritte nach.",
  "Die Differenz benachbarter Werte ist konstant.": "Bleibt die Differenz bei einer festen Subtraktion gleich oder bei einem festen Faktor? Rechne 2 Schritte nach.",
  "Der Graph ist eine fallende Gerade.": "Welche Abnahme ergibt eine Gerade: ein fester Betrag je Schritt oder ein fester Faktor? Prüfe 2 Schritte.",
  "Der Graph wird immer flacher.": "Welche Abnahme wird immer flacher: ein fester Betrag je Schritt oder ein fester Faktor? Prüfe 2 Schritte.",
  "Der Anfangsbestand ist der Schnittpunkt mit der y-Achse.": "Wo steht der Startwert bei beiden Graphen: bei n = 0 oder bei n = 1?",
  "Von 100 auf 50 dauert es genauso lange wie von 50 auf 25.": "Vergleiche die Schritte 100 → 50 und 50 → 25: Bleibt die Differenz gleich oder der Quotient?",
  "Pro Zeitschritt wird mit einer Zahl zwischen 0 und 1 multipliziert.": "Was bedeutet „mit einer Zahl zwischen 0 und 1 multiplizieren“ für den Quotienten zweier benachbarter Werte?",
  "Pro Zeitschritt wird eine feste Zahl subtrahiert.": "Was bedeutet „eine feste Zahl subtrahieren“ für die Differenz zweier benachbarter Werte? Rechne 2 Schritte nach.",
  "Die Werte werden mit der Zeit kleiner.": "Werden bei beiden Abnahmearten die Werte kleiner, oder nur bei einer? Prüfe es bei n = 0 und n = 2.",
  "Von 100 auf 50 dauert es genauso lange wie von 50 auf 0.": "Vergleiche die Schritte 100 → 50 und 50 → 0: Bleibt die Differenz gleich oder der Quotient?",
};

function graphZuordnen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const RIGHT = ["nur lineare Abnahme", "nur exponentielle Abnahme", "beide"];
    const items = retry(() => { const s = sample(rng, DEC_STATEMENTS, 6); return [0, 1, 2].every((g) => s.some((x) => x[1] === g)) ? s : null; });
    const hintItem = items[0][0];
    const hint = DEC_CHECK[hintItem] ?? `Prüfe „${hintItem}“: Was gilt bei einem Schritt, was beim nächsten?`;
    return {
      steps: [{ ...step("Ordne jede Aussage zu: Gilt sie nur für lineare, nur für exponentielle Abnahme oder für beide?", [{ t: "match", left: items.map((i) => i[0]), right: RIGHT, answer: items.map((i) => i[1]), mistakes: items.flatMap((it, li) => (it[1] === 2 ? [{ left: li, right: 0, message: "Das gilt auch bei exponentieller Abnahme." }, { left: li, right: 1, message: "Das gilt auch bei linearer Abnahme." }] : [])) }],
        hint, "Linear: gleiche Differenzen, Gerade, erreicht 0. Exponentiell: gleiche Quotienten, wird immer flacher, erreicht 0 nie. Beide: fallen, Start auf der y-Achse.", [
          wl("Linear", "Gleicher Betrag weniger je Schritt: fallende Gerade, sie erreicht irgendwann 0."),
          wl("Exponentiell", "Gleicher Faktor zwischen 0 und 1: Die Kurve wird immer flacher und erreicht 0 nie; gleiche Halbwertszeit."),
          wl("Beide", "Beide fallen und starten beim Anfangsbestand auf der y-Achse."),
        ]), hintRetry: `Teste an 100, 80, 60, 40 (linear) und 100, 80, 64, 51,2 (exponentiell). Bei welcher Folge bleibt die Differenz gleich, bei welcher der Quotient?` }],
    };
  }
  type F = { fn: string; v: (n: number) => number; cls: number };
  let fs: F[];
  if (level === 1) {
    const g1 = pick(rng, [1, 2]), g2 = pick(rng, [3, 4]);
    const d1 = pick(rng, [16, 12]), d2 = pick(rng, [16, 32]);
    fs = [
      { fn: `${g1}*2^x`, v: (n) => g1 * 2 ** n, cls: 0 },
      { fn: `${g2}*1.5^x`, v: (n) => g2 * 1.5 ** n, cls: 0 },
      { fn: `${d1}*0.5^x`, v: (n) => d1 * 0.5 ** n, cls: 1 },
      { fn: `${d2}*0.75^x`, v: (n) => d2 * 0.75 ** n, cls: 1 },
    ];
  } else {
    const a = pick(rng, [16, 20, 12]), c = pick(rng, [10, 14, 8]);
    const b1 = pick(rng, [0.5, 0.6]), b2 = pick(rng, [0.75, 0.8]);
    fs = [
      { fn: `${a}*${b1}^x`, v: (n) => a * b1 ** n, cls: 1 },
      { fn: `${a}-${Math.floor(a / 4) - 1}*x`, v: (n) => a - (Math.floor(a / 4) - 1) * n, cls: 0 },
      { fn: `${c}*${b2}^x`, v: (n) => c * b2 ** n, cls: 1 },
      { fn: `${c}-${pick(rng, [2, 2.5])}*x`, v: () => 0, cls: 0 },
    ];
    const slope = Number(fs[3].fn.split("-")[1].split("*")[0]);
    fs[3].v = (n) => c - slope * n;
  }
  const top = Math.max(...fs.map((f) => Math.max(f.v(0), f.v(3))));
  const w = { xMin: 0, xMax: 4, yMin: 0, ...yWin(top) };
  const tOrder = shuffle(rng, [0, 1, 2, 3]);
  const gOrder = shuffle(rng, [0, 1, 2, 3]);
  const labels = ["A", "B", "C", "D"];
  const left = tOrder.map((i, k) => `Tabelle ${labels[k]}:  ${[0, 1, 2, 3].map((n) => `${n} → ${nf(roundTo(fs[i].v(n), 3))}`).join(";  ")}`);
  const RIGHT2 = level === 1 ? ["Zunahme (Faktor größer als 1)", "Abnahme (Faktor zwischen 0 und 1)"] : ["lineare Abnahme (gleiche Differenzen)", "exponentielle Abnahme (gleiche Quotienten)"];
  return {
    steps: [step("Ordne jeder Tabelle ihren Graphen zu. Ordne die Tabellen dann der richtigen Art zu.", [
      { t: "match", left, right: gOrder.map((_, k) => "Graph " + (k + 1)), answer: tOrder.map((i) => gOrder.indexOf(i)), rightCards: gOrder.map((i) => card([{ fn: fs[i].fn, domain: [0, 4] }], { xLabel: "n", yLabel: "B" }, w)) },
      { t: "match", left: labels.map((l) => "Tabelle " + l), right: RIGHT2, answer: tOrder.map((i) => fs[i].cls), mistakes: tOrder.map((i, k) => ({ left: k, right: 1 - fs[i].cls, message: level === 1 ? (fs[i].cls === 0 ? "Die Werte werden größer." : "Die Werte werden kleiner.") : (fs[i].cls === 0 ? "Bilde die Differenzen: Sie sind alle gleich." : "Bilde die Quotienten: Sie sind alle gleich.") })) },
    ], "Vergleiche den Startwert bei n = 0 mit dem Schnittpunkt auf der y-Achse, dann den Verlauf.", level === 1 ? "Wachsende Werte: Faktor > 1; fallende Werte: Faktor zwischen 0 und 1." : "Gleiche Differenzen: Gerade (linear); gleiche Quotienten: Kurve, die immer flacher wird (exponentiell).", [
      wl("Startwert", "B(0) ist der Schnittpunkt mit der y-Achse."),
      wl("Verlauf", level === 1 ? "Steigende Graphen gehören zu wachsenden Tabellen, fallende zu abnehmenden." : "Gerade: gleiche Differenzen. Immer flacher: gleiche Quotienten."),
    ])],
  };
}

// expabnahme-fehler --------------------------------------------------------------

function abnahmeFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const ctx = pick(rng, DECAY);
  const b0 = startOf(rng, ctx);
  const r = pick(rng, DEC_RATES[ctx.key] ?? [10, 15, 20]);
  const b = decF(r);
  const okT = coin(rng, OK_SHARE);
  if (level === 1) {
    const kind = okT ? "ok" : pick(rng, ["rate", "rate", "plus"]);
    const shown = kind === "rate" ? explT(b0, cleanNum(r / 100)) : kind === "plus" ? explT(b0, factorOf(r)) : explT(b0, b);
    const ok = kind === "ok";
    const reason = { rate: `${nf(cleanNum(r / 100))} ist der Anteil, der wegfällt. Übrig bleiben ${pct(100 - r)}, also b = ${nf(b)}.`, plus: `${nf(factorOf(r))} wäre eine Zunahme um ${pct(r)}.`, ok: `Um ${pct(r)} abnehmen: b = 1 − ${nf(cleanNum(r / 100))} = ${nf(b)}. Die Formel stimmt.` }[kind]!;
    const worked = [
      wl("Faktor", `Abnahme um ${pct(r)}: b = ${nf(b)}.`),
      wl("Urteil", reason),
      wl("Formel", `B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, explT(b0, b)),
    ];
    return {
      context: "abn-fehler: " + ctx.key,
      intro: [text(`${ctx.thing} nimmt ${ctx.time.every} um ${pct(r)} ab. ${ctx.start(nf(b0))} ${name} beschreibt ${ctx.acc} nach n ${ctx.time.dat} so:`), math(shown)],
      steps: judge(ok, OK_OPTS, ok ? "Rechne B(1) aus: Sind das wirklich " + pct(r) + " weniger?" : "Rechne B(1) mit der Formel aus: Sind das " + pct(r) + " weniger als am Anfang?",
        `Welcher Anteil bleibt nach ${pct(r)} Abnahme vom vorigen Wert übrig? Vergleiche das mit dem Faktor in der Formel.`, reason, worked,
        step("Schreibe die richtige Formel auf.", [explFields(b0, b, [], [mk(cleanNum(r / 100), "Das ist der Anteil, der wegfällt – gesucht ist, was übrig bleibt.", "Du hast die Abnahmerate als Faktor genommen. Im Faktor steht, welcher Anteil bleibt.", "abn.rate-statt-faktor"), mk(factorOf(r), "Bei Abnahme ist der Faktor kleiner als 1.", "Du hast 1 + Rate gerechnet. Bei einer Abnahme wird 1 − Rate multipliziert.", "abn.zunahme")])],
          `Vorne steht ${nf(b0)}, in der Potenz der Faktor für ${pct(r)} Abnahme. Ist dieser Faktor größer oder kleiner als 1?`, `Richtig: B(n) = ${nf(b0)} · ${nf(b)}ⁿ.`, worked))
        .map((s, i) => (i === 0 ? { ...s, hintRetry: `Nach einem Zeitschritt müssen es ${qu(nf(b0 * b), ctx.unit)} sein. Setze n = 1 in die Formel ein und vergleiche.` } : s)),
    };
  }
  if (level === 2) {
    const kind = okT ? "ok" : pick(rng, ["minus", "minus", "rateMal"]);
    const shown = kind === "minus" ? `B(n) = B(n-1) - ${texNum(cleanNum(r / 100))}` : kind === "rateMal" ? `B(n) = ${texNum(cleanNum(r / 100))} \\cdot B(n-1)` : pick(rng, [`B(n) = B(n-1) - ${texNum(cleanNum(r / 100))} \\cdot B(n-1)`, `B(n) = ${texNum(b)} \\cdot B(n-1)`]);
    const ok = kind === "ok";
    const reason = { minus: `So würde jedes Mal nur ${nf(cleanNum(r / 100))} abgezogen – eine feste Menge statt ${pct(r)} des aktuellen Bestands.`, rateMal: `Mit ${nf(cleanNum(r / 100))} · B(n − 1) bliebe nur der Teil übrig, der wegfallen soll.`, ok: `Es bleiben ${pct(100 - r)} des vorigen Bestands, also ${nf(b)} · B(n − 1): Die Formel stimmt.` }[kind]!;
    const worked = [
      wl("Probe", `Aus 100 muss ${nf(100 - r)} werden.`),
      wl("Urteil", reason),
      wl("Formel", `B(n) = ${nf(b)} · B(n − 1).`),
    ];
    return {
      context: "abn-fehler-rek: " + ctx.key,
      intro: [text(`${ctx.thing} nimmt ${ctx.time.every} um ${pct(r)} ab. ${name} schreibt dazu die rekursive Formel:`), math(shown)],
      steps: judge(ok, OK_OPTS, ok ? "Klammere B(n − 1) aus: Welcher Faktor steht dann davor?" : `Setze B(n − 1) = 100 ein: Kommen ${nf(100 - r)} heraus?`,
        `Rechne die Formel mit B(n − 1) = 100 nach. Welchen Bestand erwartest du nach ${pct(r)} Abnahme?`, reason, worked,
        step("Schreibe die rekursive Formel mit einem Faktor auf.", [recFields(b, [mk(cleanNum(r / 100), "Das ist der Anteil, der wegfällt.", "Du hast die Abnahmerate als Faktor genommen. Im Faktor steht, welcher Anteil bleibt.", "abn.rate-statt-faktor"), mk(factorOf(r), "Bei Abnahme ist der Faktor kleiner als 1.", "Du hast 1 + Rate gerechnet. Bei einer Abnahme wird 1 − Rate multipliziert.", "abn.zunahme")])],
          `Bei ${pct(r)} Abnahme bleiben wie viel Prozent des vorigen Bestands übrig?`, `Richtig: B(n) = ${nf(b)} · B(n − 1).`, worked))
        .map((s, i) => (i === 0 ? { ...s, hintRetry: `Rechne zuerst 1 − ${nf(cleanNum(r / 100))} = ${nf(b)}. Prüfe dann, ob die Formel mit ${nf(b)} multipliziert.` } : s)),
    };
  }
  // Stufe 3: mehrere Maßnahmen mit Wachstum dazwischen
  const s = pick(rng, [
    { key: "blattlaus", start: "Auf einem Rosenbeet leben", unit: "Blattläuse", kill: [80, 90, 75], grow: [1.5, 2, 1.8], per: "Tag" },
    { key: "bakterien", start: "In einer Probe sind", unit: "Bakterien", kill: [90, 95, 80], grow: [2, 3, 2.5], per: "Stunde" },
    { key: "algen", start: "In einem Aquarium bedecken Algen", unit: "cm²", kill: [60, 70, 80], grow: [1.4, 1.5, 1.3], per: "Tag" },
    { key: "schimmel", start: "An einer Kellerwand sind", unit: "cm² Schimmel", kill: [75, 80, 90], grow: [1.2, 1.25, 1.3], per: "Tag" },
  ]);
  const B0 = randInt(rng, 2, 20) * 500;
  const kill = pick(rng, s.kill), g = pick(rng, s.grow), k = randInt(rng, 2, 4);
  const keep = decF(kill);
  const correct = B0 * keep * g ** k * keep;
  const kind = okT ? "ok" : pick(rng, ["rate", "lin", "rate"]);
  const shownVal = kind === "rate" ? `${texNum(B0)} \\cdot ${texNum(cleanNum(kill / 100))} \\cdot ${powT(g, k)} \\cdot ${texNum(cleanNum(kill / 100))}` : kind === "lin" ? `${texNum(B0)} \\cdot ${texNum(keep)} \\cdot ${texNum(g)} \\cdot ${k} \\cdot ${texNum(keep)}` : `${texNum(B0)} \\cdot ${texNum(keep)} \\cdot ${powT(g, k)} \\cdot ${texNum(keep)}`;
  const ok = kind === "ok";
  const rd = s.unit.startsWith("cm²") ? 1 : 0;
  const perPl = s.per === "Tag" ? "Tage" : "Stunden";
  const reason = { rate: `Mit ${nf(cleanNum(kill / 100))} rechnet man mit dem Teil, der entfernt wird. Übrig bleiben ${pct(100 - kill)}, also Faktor ${nf(keep)}.`, lin: `${k} ${perPl} Wachstum mit Faktor ${nf(g)} heißt ${nf(g)}^${k}, nicht ${nf(g)} · ${k}.`, ok: "Die Rechnung stimmt: erst Faktor " + nf(keep) + ", dann " + nf(g) + "^" + k + ", dann wieder " + nf(keep) + "." }[kind]!;
  return {
    context: "massnahmen: " + s.key,
    intro: [text(`${s.start} ${nf(B0)} ${s.unit}. Ein Mittel entfernt ${pct(kill)} davon. Danach wächst der Bestand ${k} ${perPl} lang jede ${s.per === "Tag" ? "n Tag" : " Stunde"} um den Faktor ${nf(g)}. Dann wird das Mittel noch einmal eingesetzt. ${name} rechnet:`.replace("jede n Tag", "jeden Tag").replace("jede  Stunde", "jede Stunde")), math(shownVal)],
    steps: [{ ...step("Prüfe die Rechnung.", [{ t: "choice", options: ["Die Rechnung stimmt.", "Die Rechnung stimmt nicht."], answer: [ok ? 0 : 1], mistakes: [{ option: ok ? 1 : 0, message: ok ? "Geh die Maßnahmen der Reihe nach durch: Welcher Faktor gehört zu jeder?" : "Prüfe jeden Faktor: Was bleibt übrig, wenn " + pct(kill) + " entfernt werden?" }] }],
      `Das Mittel entfernt ${pct(kill)}, danach wächst der Bestand ${k} ${perPl} mit Faktor ${nf(g)}. Geh die Rechnung von links nach rechts durch.`, reason, [wl("Urteil", reason)]),
      hintRetry: `Der Faktor nach dem Entfernen ist 1 − ${nf(cleanNum(kill / 100))} = ${nf(keep)}. Prüfe diesen Faktor in der Rechnung, dann das Wachstum.` },
    { ...step(`Gib den richtigen Bestand am Ende an (${rd === 0 ? "auf Einer" : "auf Zehntel"} gerundet).`, [
      text("Bestand am Ende ≈ ", rgap(correct, rd, [mk(B0 * (kill / 100) ** 2 * g ** k, "Übrig bleibt der Teil, der NICHT entfernt wird.", "Du hast mit dem entfernten Anteil gerechnet. Übrig bleibt der Rest (1 − Anteil).", "abn.rate-statt-faktor"), mk(B0 * keep * keep * g * k, "Mehrere Wachstumsschritte: Potenz, nicht mal Anzahl.", "Du hast den Faktor je Schritt mit der Anzahl der Schritte multipliziert. Jeder Schritt multipliziert erneut – das ist eine Potenz.", "abn.mal-n"), mk(B0 * keep * g ** k, "Das Mittel wird zweimal eingesetzt.", "Du hast das Mittel nur einmal berücksichtigt. Es wird am Anfang und am Ende eingesetzt.", "abn.einmal")], s.unit.startsWith("cm²") ? { unit: "cm²" } : {}))],
      `Was bleibt nach dem Entfernen übrig, und was bewirkt das Wachstum über ${k} ${perPl}? Schreibe beide Teile als Faktoren auf.`, `${reason} Richtig: ${nf(B0)} · ${nf(keep)} · ${nf(g)}^${k} · ${nf(keep)} ≈ ${fx(correct, rd)}.`, [
        wl("Faktoren", `Entfernen von ${pct(kill)}: · ${nf(keep)}. ${k} ${perPl} Wachstum: · ${nf(g)}^${k}.`),
        wl("Urteil", reason),
        wl("Rechnung", `${nf(B0)} · ${nf(keep)} · ${nf(g)}^${k} · ${nf(keep)} = ${nf(roundTo(correct, 4))} ≈ ${fx(correct, rd)}.`),
      ]), hintRetry: `Nach dem ersten Entfernen bleiben ${nf(B0)} · ${nf(keep)} = ${nf(B0 * keep)} ${s.unit} übrig. Rechne dann das Wachstum und das zweite Entfernen dazu.` }],
  };
}

// ===========================================================================

export const k10WachstumBlocks: BlockDef[] = texFixBlocks([
  { id: "expwachs-erkennen", levels: ALL, generate: erkennen },
  { id: "expwachs-tabelle-ergaenzen", levels: ALL, generate: tabelleErgaenzen },
  { id: "expwachs-rekursiv", levels: ALL, generate: rekursiv },
  { id: "expwachs-explizit", levels: ALL, generate: explizit },
  { id: "expwachs-berechnen", levels: ALL, generate: berechnen },
  { id: "expwachs-faktor-umrechnen", levels: ALL, generate: faktorUmrechnen },
  { id: "expwachs-situation", levels: ALL, generate: situation },
  { id: "expwachs-graph", levels: ALL, generate: graphBlock },
  { id: "expwachs-fehler", levels: ALL, generate: wachsFehler },
  { id: "wrate-faktor-rate", levels: ALL, generate: faktorRate },
  { id: "wrate-um-auf-faktor", levels: ALL, generate: umAufFaktor },
  { id: "wrate-bestand-berechnen", levels: ALL, generate: bestandRate },
  { id: "zinsformel-kapital", levels: ALL, generate: zinsKapital },
  { id: "zinsformel-zinssatz", levels: ALL, generate: zinsSatz },
  { id: "zinsformel-anfangskapital", levels: ALL, generate: anfangskapital },
  { id: "zinsformel-pruefen", levels: ALL, generate: zinsPruefen },
  { id: "zinsformel-angebote", levels: ALL, generate: angebote },
  { id: "expabnahme-faktor", levels: ALL, generate: abnahmeFaktor },
  { id: "expabnahme-erkennen", levels: ALL, generate: abnahmeErkennen },
  { id: "expabnahme-berechnen", levels: ALL, generate: abnahmeBerechnen },
  { id: "expabnahme-halbwertszeit", levels: ALL, generate: halbwertszeit },
  { id: "expabnahme-graph-zuordnen", levels: ALL, generate: graphZuordnen },
  { id: "expabnahme-fehler", levels: ALL, generate: abnahmeFehler },
]);
