// Jahrgang 12/13 · Kapitel 1.1 (Teil 4): gauss-sachaufgabe-aufstellen. Siehe scratchpad q/DESIGN-KAP1.md.
// Preis-Kontexte (Stufe 1 und 2: Anzahlen · Preise = Gesamtbetrag) und Verhältnis-Kontexte (Stufe 3: Summe, Verhältnis, Wert).

import type { BlockDef, Content, EquationGap, Inline, NumberGap, Rng, Step, WorkedLine } from "../types";
import { m, texNum } from "@schule/luecken/src/content/math";
import { NAMES } from "./util-k8-k4";
import { X, classify, backParts, blk, byLevel, coin, elimMath, elimTrace, fmt, lenChoice, mis, nTex, nn, pick, randInt, retry, sample, shuffle, step, sysShow, termTex, tx, vlabel, wl, type Row, type Sys } from "./util-k12-k1a";

export const gaussB4: BlockDef[] = [];
const XYZ = ["x", "y", "z"];
const money = (v: number) => v.toFixed(2).replace(".", ",");
/** Betrag für Texte: ganze Euro ohne Cent */
const eur = (v: number) => (Number.isInteger(Math.round(v * 100) / 100) ? `${Math.round(v)} €` : `${money(v)} €`);
const eurTex = (v: number) => (Number.isInteger(Math.round(v * 100) / 100) ? `${Math.round(v)}\\,€` : `${money(v).replace(",", "{,}")}\\,€`);
const decTex = (v: number) => (Number.isInteger(v) ? `${v}` : String(Math.round(v * 100) / 100).replace(".", "{,}"));
/** erster Term einer Zeile in der Schreibweise der Eingabe */
const termOne = (a: readonly number[], i: number) => (a[i] === 1 ? XYZ[i] : `${a[i]}${XYZ[i]}`);

interface Item { sg: string; pl: string; plGen?: string; price: string; ans: string }
interface MoneyCtx { name: string; intro: string; unit: string; purchase: string; items: [Item, Item, Item]; prices: [number[], number[], number[]]; verb: string }
const MONEY: MoneyCtx[] = [
  { name: "zoo", intro: "Drei Gruppen besuchen den Zoo. Eine Eintrittskarte kostet für Erwachsene, Kinder und Senioren jeweils einen festen Preis.", unit: "Gruppe", purchase: "Die Gruppe", verb: "zahlt",
    items: [{ sg: "Erwachsener", pl: "Erwachsene", plGen: "Erwachsenen", price: "Preis einer Erwachsenenkarte", ans: "Eine Erwachsenenkarte kostet" }, { sg: "Kind", pl: "Kinder", price: "Preis einer Kinderkarte", ans: "Eine Kinderkarte kostet" }, { sg: "Senior", pl: "Senioren", price: "Preis einer Seniorenkarte", ans: "Eine Seniorenkarte kostet" }],
    prices: [[8, 9, 10, 11, 12, 14], [4, 5, 6, 7, 8], [5, 6, 7, 8, 9, 10]] },
  { name: "schulfest", intro: "Am Schulfest kaufen drei Familien Waffeln, Getränke und Kuchenstücke.", unit: "Familie", purchase: "Die Familie", verb: "zahlt",
    items: [{ sg: "Waffel", pl: "Waffeln", price: "Preis einer Waffel", ans: "Eine Waffel kostet" }, { sg: "Getränk", pl: "Getränke", price: "Preis eines Getränks", ans: "Ein Getränk kostet" }, { sg: "Kuchenstück", pl: "Kuchenstücke", price: "Preis eines Kuchenstücks", ans: "Ein Kuchenstück kostet" }],
    prices: [[1.5, 2, 2.5, 3], [1, 1.5, 2, 2.5], [1.5, 2, 2.5, 3]] },
  { name: "baeckerei", intro: "Eine Bäckerei verkauft Brötchen, Brezeln und Croissants zu festen Stückpreisen. Drei Kunden bezahlen.", unit: "Kunde", purchase: "Kunde", verb: "zahlt",
    items: [{ sg: "Brötchen", pl: "Brötchen", price: "Preis eines Brötchens", ans: "Ein Brötchen kostet" }, { sg: "Brezel", pl: "Brezeln", price: "Preis einer Brezel", ans: "Eine Brezel kostet" }, { sg: "Croissant", pl: "Croissants", price: "Preis eines Croissants", ans: "Ein Croissant kostet" }],
    prices: [[0.5, 1, 1.5], [1, 1.5, 2], [1.5, 2, 2.5]] },
  { name: "schulbedarf", intro: "Im Schreibwarenladen kaufen drei Schülerinnen und Schüler Hefte, Stifte und Ordner.", unit: "Einkauf", purchase: "Der Einkauf", verb: "kostet",
    items: [{ sg: "Heft", pl: "Hefte", price: "Preis eines Heftes", ans: "Ein Heft kostet" }, { sg: "Stift", pl: "Stifte", price: "Preis eines Stiftes", ans: "Ein Stift kostet" }, { sg: "Ordner", pl: "Ordner", price: "Preis eines Ordners", ans: "Ein Ordner kostet" }],
    prices: [[1, 1.5, 2, 2.5, 3], [0.5, 1, 1.5, 2], [2, 2.5, 3, 4, 5]] },
  { name: "getraenke", intro: "An einem Getränkestand werden Limonade, Apfelschorle und Mineralwasser verkauft. Drei Bestellungen liegen vor.", unit: "Bestellung", purchase: "Die Bestellung", verb: "kostet",
    items: [{ sg: "Limonade", pl: "Limonaden", price: "Preis einer Limonade", ans: "Eine Limonade kostet" }, { sg: "Apfelschorle", pl: "Apfelschorlen", price: "Preis einer Apfelschorle", ans: "Eine Apfelschorle kostet" }, { sg: "Mineralwasser", pl: "Mineralwasser", price: "Preis eines Mineralwassers", ans: "Ein Mineralwasser kostet" }],
    prices: [[2, 2.5, 3], [2, 2.5, 3, 3.5], [1.5, 2, 2.5]] },
  { name: "kino", intro: "Im Kino kaufen drei Gruppen Eintrittskarten, Popcorn und Getränke.", unit: "Gruppe", purchase: "Die Gruppe", verb: "zahlt",
    items: [{ sg: "Eintrittskarte", pl: "Eintrittskarten", price: "Preis einer Eintrittskarte", ans: "Eine Eintrittskarte kostet" }, { sg: "Popcorn", pl: "Popcorn", price: "Preis einer Portion Popcorn", ans: "Eine Portion Popcorn kostet" }, { sg: "Getränk", pl: "Getränke", price: "Preis eines Getränks", ans: "Ein Getränk kostet" }],
    prices: [[7, 8, 9, 10], [3, 4, 5], [2, 3, 4]] },
];

const countText = (n: number, it: Item) => `${n} ${n === 1 ? it.sg : it.pl}`;
const listAnd = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} und ${parts[parts.length - 1]}`);

interface MoneyTask { ctx: MoneyCtx; sol: number[]; sys: Sys }
function moneyTask(rng: Rng, zeroLast: boolean): MoneyTask {
  const ctx = pick(rng, MONEY);
  return retry(() => {
    const sol = ctx.prices.map((p) => pick(rng, p));
    if (new Set(sol).size < 3) return null;
    const rows: Sys = [0, 1, 2].map((i) => {
      const a = [0, 1, 2].map(() => randInt(rng, 1, 5));
      if (zeroLast && i === 2) a[randInt(rng, 0, 2)] = 0;
      else if (!zeroLast && rng() < 0.3) a[randInt(rng, 0, 2)] = 0;
      return { a, c: a.reduce((s, v, j) => s + v * sol[j], 0) };
    });
    if (rows.some((r) => r.a.filter((v) => v > 0).length < 2) || rows.some((r) => r.c > 120)) return null;
    const cl = classify(rows);
    if (cl.kind !== "one") return null;
    if (new Set(rows.map((r) => r.a.join())).size < 3) return null;
    return { ctx, sol, sys: rows };
  });
}
const purchaseSentence = (t: MoneyTask, i: number) => {
  const parts = t.sys[i].a.flatMap((n, j) => (n > 0 ? [countText(n, t.ctx.items[j])] : []));
  return `${t.ctx.unit} ${i + 1}: ${listAnd(parts)} – zusammen ${eur(t.sys[i].c)}.`;
};
const priceIntro = (t: MoneyTask): Content[] => [
  tx(t.ctx.intro), ...t.sys.map((_, i) => tx(purchaseSentence(t, i))),
  tx(`Es sei $x$: ${t.ctx.items[0].price} in €, $y$: ${t.ctx.items[1].price} in €, $z$: ${t.ctx.items[2].price} in €.`),
];

/** Gleichung in Eingabe-Schreibweise („2x+3y+z=40“, Dezimalpunkt) */
function eqIn(a: readonly number[], c: number): string {
  let l = "";
  a.forEach((v, i) => {
    if (v === 0) return;
    const mag = Math.abs(v);
    const body = mag === 1 ? XYZ[i] : `${mag}${XYZ[i]}`;
    l += l === "" ? (v < 0 ? "-" : "") + body : (v < 0 ? "-" : "+") + body;
  });
  return `${l || "0"}=${Math.round(c * 100) / 100}`;
}

/** vertauschte Koeffizienten als typische Fehler */
function permMistakes(a: readonly number[], c: number, _labelOf: (i: number) => string): (EquationGap["mistakes"] & object) {
  const out: NonNullable<EquationGap["mistakes"]> = [];
  const seen = new Set<string>([eqIn(a, c)]);
  const perms = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [2, 0, 1]];
  for (const p of perms) {
    const b = p.map((k) => a[k]);
    const e = eqIn(b, c);
    if (seen.has(e)) continue;
    seen.add(e);
    out.push({ equation: e, message: "Prüfe, welche Anzahl zu welcher Sorte gehört.", why: "Die Anzahlen stehen bei den falschen Variablen.", next: "Ordne jeder Anzahl im Text die Variable der passenden Sorte zu.", row: 0, short: "Jede Anzahl gehört zu ihrer Sorte." } as never);
    if (out.length >= 2) break;
  }
  return out;
}

const worked3 = (t: MoneyTask, i: number): WorkedLine[] => [
  wl("Anzahlen ablesen", purchaseSentence(t, i).replace(/^[^:]+: /, "Im Text: ").replace(/ – zusammen/, ", zusammen")),
  wl("Gleichung aufstellen", "Anzahl mal Preis, alles addiert, ergibt den Gesamtbetrag. x, y und z sind Preise in €.", `${termTex(t.sys[i].a, XYZ, false, decTex)} = ${eurTex(t.sys[i].c)}`),
];

function solveWorked(sys: Sys, sol: number[], unit: string, plain: (v: number) => string): WorkedLine[] {
  const u = (v: number) => `${plain(v)}\\,${unit}`;
  const lines: WorkedLine[] = [wl("Gleichungssystem", "Die drei Gleichungen untereinander.", sysShow(sys.map((r) => ({ l: termTex(r.a, XYZ, false, decTex), r: unit === "€" ? eurTex(r.c) : `${decTex(r.c)}\\,${unit}` })), {}).tex)];
  const tr = elimTrace(sys.map((r) => ({ a: [...r.a], c: r.c })));
  if (tr && tr.steps.length) tr.steps.forEach((e, k) => lines.push(wl(`Eliminieren (${k + 1})`, "Zeilen so verrechnen, dass eine Variable wegfällt.", elimMath(e, ["I", "II", "III"], XYZ, unit, decTex, true))));
  lines.push(wl("Zurück einsetzen", "Von unten nach oben die Werte bestimmen.", `x = ${u(sol[0])},\\quad y = ${u(sol[1])},\\quad z = ${u(sol[2])}`));
  return lines;
}

function solStep(t: { sol: number[]; sys: Sys }, labels: string[], unit: string, hint: string, extra: Partial<NumberGap> = {}, plain: (v: number) => string = (v) => fmt(v)): Step {
  const gaps = t.sol.map((v, k) => nn(v, t.sol.flatMap((o, j) => (j !== k && o !== v ? [mis(o, `Das ist der Wert von ${labels[j]}. Prüfe die Reihenfolge.`, "Du hast die Werte in der falschen Reihenfolge eingetragen.", "x, y und z gehören der Reihe nach zu den Sorten in der Aufgabe.", 2, `Dieser Wert gehört zu ${labels[j]}.`)] : [])), { unit, ...extra }));
  const parts: Inline[] = [];
  gaps.forEach((g, k) => { if (k > 0) parts.push("   "); parts.push(`$${XYZ[k]} =$ `, g); });
  return step("Löse das Gleichungssystem.", [{ t: "text", parts }], hint,
    t.sol.map((v, k) => `${XYZ[k]} = ${plain(v)} ${unit}`).join(", "), solveWorked(t.sys, t.sol, unit, plain));
}

// ---------------------------------------------------------------------------
// Stufe 1 und 2: Preise

function moneyL1(rng: Rng) {
  const t = moneyTask(rng, true);
  const { ctx, sol, sys } = t;
  const rowsShown = [0, 1].map((i) => ({ l: termTex(sys[i].a, XYZ, false, decTex), r: eurTex(sys[i].c) }));
  const eqGap: EquationGap = { gap: "equation", answer: eqIn(sys[2].a, sys[2].c), form: "model", vars: XYZ, width: 14, mistakes: permMistakes(sys[2].a, sys[2].c, (i) => ctx.items[i].price) };
  const k3 = sys[2].a.findIndex((n) => n > 0);
  const s1 = {
    ...step(`Stelle die Gleichung für ${ctx.unit} 3 auf.`, [sysShow(rowsShown, { names: ["I", "II"] }), tx(`Gleichung III (ohne Einheiten): `, eqGap)],
      `In der dritten Angabe stehen ${sys[2].a.map((n, j) => countText(n, ctx.items[j])).join(", ")}. Was ergibt Anzahl mal Preis addiert?`, X(`${termTex(sys[2].a, XYZ, false, decTex)} = ${decTex(sys[2].c)}`) + " (€)", worked3(t, 2)),
    hintRetry: `In Angabe 3 steht ${sys[2].a[k3]} für die Anzahl der ${ctx.items[k3].plGen ?? ctx.items[k3].pl}. Dafür notierst du ${termOne(sys[2].a, k3)}, die weiteren Sorten kommen mit ihrem Term dazu.`,
  };
  const j = randInt(rng, 0, 2);
  const s2 = {
    ...solStep(t, ctx.items.map((it) => it.price), "€", `Vor x stehen in I die ${fmt(sys[0].a[0])} und in II die ${fmt(sys[1].a[0])}. Mit welchem Faktor verschwindet x?`, { money: true, width: 5 }, (v) => money(v)),
    hintRetry: `Multipliziere Zeile I mit ${sys[1].a[0]} und Zeile II mit ${sys[0].a[0]}, dann bleibt bei x nach dem Abziehen 0 übrig.`,
  };
  const s3 = step("Beantworte die Frage im Sachzusammenhang.", [tx(`${ctx.items[j].ans} `, nn(sol[j], [], { unit: "€", money: true, width: 5 }), ".")], `Gesucht ist der Preis für ${ctx.items[j].sg} (Sorte ${j + 1}). Welche Variable gehört dazu?`, `${money(sol[j])} €`,
    [wl("Variable zuordnen", `${XYZ[j]}: ${ctx.items[j].price} in €.`), wl("Antwort", `${ctx.items[j].ans} ${eur(sol[j])}.`, `${XYZ[j]} = ${eurTex(sol[j])}`)]);
  return { intro: priceIntro(t), steps: [s1, s2, s3], context: ctx.name };
}

function meaningStep(rng: Rng, ctx: { items: { price: string; sg: string; pl: string }[]; amount: string }, j: number): Step {
  const v = XYZ[j];
  const it = ctx.items[j];
  const right = lenChoice(rng, [`${it.price} in €`, `der ${it.price} in Euro`], [
    { texts: [`Anzahl der ${it.pl}`, `Anzahl: wie viele ${it.pl} gekauft werden`], message: "Gefragt ist der Preis, nicht die Anzahl.", why: "Die Anzahlen stehen schon im Text; die Unbekannten sind die Preise.", next: "Was ist in der Aufgabe gesucht: ein Preis oder eine Anzahl?" },
    { texts: [`${ctx.amount} in €`, `der ${ctx.amount} in Euro`], message: "Der Gesamtbetrag ist gegeben; unbekannt sind die Einzelpreise.", why: "Gesamtbeträge stehen im Text.", next: "Was kennst du nicht? Den Preis jeder einzelnen Sorte." },
  ]);
  return step(`Was bedeutet die Variable ${v}?`, [tx(`$${v}$ ist `), right], "Was soll berechnet werden? Die Anzahlen und die Gesamtbeträge stehen schon im Text.", `${v}: ${it.price} in €`,
    [wl("Unbekannte bestimmen", "Gesucht sind die Preise je Sorte; Anzahlen und Gesamtbeträge sind gegeben."), wl("Festlegen", `${v}: ${it.price} in €.`)]);
}

function moneyL2(rng: Rng) {
  const t = moneyTask(rng, false);
  const { ctx, sol, sys } = t;
  const j0 = randInt(rng, 0, 2);
  const stepsEq: Step[] = [0, 1, 2].map((i) => {
    const eqGap: EquationGap = { gap: "equation", answer: eqIn(sys[i].a, sys[i].c), form: "model", vars: XYZ, width: 14, mistakes: permMistakes(sys[i].a, sys[i].c, (k) => ctx.items[k].price) };
    const k0 = sys[i].a.findIndex((n) => n > 0);
    return {
      ...step(`Stelle die Gleichung für ${ctx.unit} ${i + 1} auf.`, [tx(`Gleichung ${["I", "II", "III"][i]} (ohne Einheiten): `, eqGap)],
        `In der Angabe stehen ${sys[i].a.map((n, j) => countText(n, ctx.items[j])).join(", ")}. Was ergibt Anzahl mal Preis addiert?`, X(`${termTex(sys[i].a, XYZ, false, decTex)} = ${decTex(sys[i].c)}`) + " (€)", worked3(t, i)),
      hintRetry: `In Angabe ${i + 1} steht ${sys[i].a[k0]} für die Anzahl der ${ctx.items[k0].plGen ?? ctx.items[k0].pl}. Dafür notierst du ${termOne(sys[i].a, k0)}, die weiteren Sorten kommen mit ihrem Term dazu.`,
    };
  });
  const elCol = [0, 1, 2].find((col) => sys[0].a[col] !== 0 && sys[2].a[col] !== 0) ?? 0;
  const solS = {
    ...solStep(t, ctx.items.map((it) => it.price), "€", `Vor ${XYZ[elCol]} stehen in I die ${fmt(sys[0].a[elCol])} und in III die ${fmt(sys[2].a[elCol])}. Welche Rechnung macht daraus 0?`, { money: true, width: 5 }, (v) => money(v)),
    hintRetry: `Multipliziere Zeile I mit ${sys[2].a[elCol]} und Zeile III mit ${sys[0].a[elCol]}, dann bleibt bei ${XYZ[elCol]} nach dem Abziehen 0 übrig.`,
  };
  const j = (j0 + 1 + randInt(rng, 0, 1)) % 3;
  const ans = step("Beantworte die Frage im Sachzusammenhang.", [tx(`${ctx.items[j].ans} `, nn(sol[j], [], { unit: "€", money: true, width: 5 }), ".")], `Gesucht ist der Preis für ${ctx.items[j].sg} (Sorte ${j + 1}). Welche Variable gehört dazu?`, `${money(sol[j])} €`,
    [wl("Variable zuordnen", `${XYZ[j]}: ${ctx.items[j].price} in €.`), wl("Antwort", `${ctx.items[j].ans} ${eur(sol[j])}.`, `${XYZ[j]} = ${eurTex(sol[j])}`)]);
  return { intro: priceIntro(t), steps: [...stepsEq, solS, ans], context: ctx.name };
}

// ---------------------------------------------------------------------------
// Stufe 3: Summe, Verhältnis, Wert

interface RelCtx { name: string; intro: string; unit: string; items: [Item, Item, Item]; prices: [number, number, number][]; totalWord: string; valueWord: string; valueFmt: (v: number) => string; countUnit: string }
const REL: RelCtx[] = [
  { name: "kiosk", intro: "Ein Schulkiosk verkauft an einem Tag Brezeln, Brötchen und Kuchenstücke.", unit: "Stück", totalWord: "Teile", valueWord: "Einnahmen", valueFmt: eur, countUnit: "Stück",
    items: [{ sg: "Brezel", pl: "Brezeln", price: "Brezeln", ans: "Es werden Brezeln verkauft:" }, { sg: "Brötchen", pl: "Brötchen", price: "Brötchen", ans: "Es werden Brötchen verkauft:" }, { sg: "Kuchenstück", pl: "Kuchenstücke", price: "Kuchenstücke", ans: "Es werden Kuchenstücke verkauft:" }],
    prices: [[1.2, 0.9, 1.5], [1.5, 0.8, 1.2], [1, 0.6, 1.4], [1.3, 0.7, 1.8]] },
  { name: "cafeteria", intro: "Die Cafeteria verkauft Äpfel, Bananen und Müsliriegel.", unit: "Stück", totalWord: "Teile", valueWord: "Einnahmen", valueFmt: eur, countUnit: "Stück",
    items: [{ sg: "Apfel", pl: "Äpfel", price: "Äpfel", ans: "Es werden Äpfel verkauft:" }, { sg: "Banane", pl: "Bananen", price: "Bananen", ans: "Es werden Bananen verkauft:" }, { sg: "Müsliriegel", pl: "Müsliriegel", price: "Müsliriegel", ans: "Es werden Müsliriegel verkauft:" }],
    prices: [[0.5, 0.4, 1], [0.6, 0.5, 1.2], [0.8, 0.6, 1.5]] },
  { name: "getraenkestand", intro: "Ein Getränkestand verkauft Wasser, Saft und Limonade in Bechern.", unit: "Becher", totalWord: "Becher", valueWord: "Einnahmen", valueFmt: eur, countUnit: "Becher",
    items: [{ sg: "Becher Wasser", pl: "Becher Wasser", price: "Becher Wasser", ans: "Es werden Becher Wasser verkauft:" }, { sg: "Becher Saft", pl: "Becher Saft", price: "Becher Saft", ans: "Es werden Becher Saft verkauft:" }, { sg: "Becher Limonade", pl: "Becher Limonade", price: "Becher Limonade", ans: "Es werden Becher Limonade verkauft:" }],
    prices: [[1, 1.5, 2], [0.8, 1.2, 1.8], [1, 2, 2.5]] },
  { name: "muenzen", intro: "In einem Sparschwein liegen nur 10-Cent-, 20-Cent- und 50-Cent-Münzen.", unit: "Münzen", totalWord: "Münzen", valueWord: "Gesamtwert", valueFmt: eur, countUnit: "Münzen",
    items: [{ sg: "10-Cent-Münze", pl: "10-Cent-Münzen", price: "10-Cent-Münzen", ans: "Es sind 10-Cent-Münzen:" }, { sg: "20-Cent-Münze", pl: "20-Cent-Münzen", price: "20-Cent-Münzen", ans: "Es sind 20-Cent-Münzen:" }, { sg: "50-Cent-Münze", pl: "50-Cent-Münzen", price: "50-Cent-Münzen", ans: "Es sind 50-Cent-Münzen:" }],
    prices: [[0.1, 0.2, 0.5]] },
];

function relationL3(rng: Rng) {
  const ctx = pick(rng, REL);
  return retry(() => {
    const pr = pick(rng, ctx.prices);
    const kind = pick(rng, ["ratio", "ratio", "more", "same"] as const);
    const [a, b] = sample(rng, [0, 1, 2], 2);
    // Beziehung: Sorte a = k · Sorte b (ratio, k ≥ 2) / a = b + d (more) / a = b (same)
    const base = randInt(rng, 3, 14);
    const k = pick(rng, [2, 3]), d = randInt(rng, 2, 8);
    const sol = [0, 0, 0];
    sol[b] = base;
    sol[a] = kind === "ratio" ? k * base : kind === "more" ? base + d : base;
    const c = 3 - a - b;
    sol[c] = randInt(rng, 3, 20);
    const total = sol[0] + sol[1] + sol[2];
    const value = Math.round((pr[0] * sol[0] + pr[1] * sol[1] + pr[2] * sol[2]) * 100) / 100;
    if (total > 90 || value > 150 || total < 12 || new Set(sol).size < 3) return null;
    // Gleichungen: Summe, Beziehung, Wert (als Zeilen)
    const relRow: Row = { a: [0, 0, 0], c: 0 };
    relRow.a[a] = 1;
    if (kind === "ratio") relRow.a[b] = -k;
    else if (kind === "more") { relRow.a[b] = -1; relRow.c = d; }
    else relRow.a[b] = -1;
    const sys: Sys = [{ a: [1, 1, 1], c: total }, relRow, { a: [...pr], c: value }];
    const cl = classify(sys);
    if (cl.kind !== "one") return null;
    return { ctx, pr, kind, a, b, k, d, sol, total, value, sys };
  });
}

function relSentence(t: ReturnType<typeof relationL3>): string {
  const { ctx, kind, a, b, k, d } = t;
  const A = ctx.items[a].pl, B = ctx.items[b].pl;
  if (kind === "ratio") return `Es werden ${k === 2 ? "doppelt" : "dreimal"} so viele ${A} wie ${B} verkauft.`.replace("verkauft", ctx.name === "muenzen" ? "gezählt" : "verkauft");
  if (kind === "more") return `Es sind ${d} ${A} mehr als ${B}.`;
  return `Es sind genauso viele ${A} wie ${B}.`;
}
function relEqText(t: ReturnType<typeof relationL3>): { answer: string; tex: string } {
  const { kind, a, b, k, d } = t;
  const v = XYZ;
  if (kind === "ratio") return { answer: `${v[a]}=${k}${v[b]}`, tex: `${v[a]} = ${k}\\cdot ${v[b]}` };
  if (kind === "more") return { answer: `${v[a]}=${v[b]}+${d}`, tex: `${v[a]} = ${v[b]} + ${d}` };
  return { answer: `${v[a]}=${v[b]}`, tex: `${v[a]} = ${v[b]}` };
}

const dT = (v: number) => texNum(Math.round(v * 1000) / 1000);

/** Lösungsweg Stufe 3: Beziehung einsetzen, zweite Variable eliminieren, zurück einsetzen, Probe – mit Einheiten in jeder Zeile */
function relWorked(t: ReturnType<typeof relationL3>): WorkedLine[] {
  const { ctx, pr, kind, a, b, k, d, sol, total, value, sys } = t;
  const c = 3 - a - b;
  const al = kind === "ratio" ? k : 1, be = kind === "more" ? d : 0;
  const A = XYZ[a], B = XYZ[b], C = XYZ[c];
  const u = `\\,\\text{${ctx.countUnit}}`;
  const [pa, pb, pc] = [pr[a], pr[b], pr[c]];
  const rhs1 = total - be;
  const e3b = pa * al + pb;
  const rhs3 = value - pa * be;
  const K = e3b - pc * (al + 1);
  const rhsK = rhs3 - pc * rhs1;
  const rel = `${al === 1 ? "" : al + "\\cdot "}${B}${be ? ` + ${be}` : ""}`;
  const eu = (v: number) => `${dT(v)}\\,€`;
  return [
    wl("Gleichungssystem", "Die drei Gleichungen untereinander.", sysShow([
      { l: `x + y + z`, r: `${total}${u}` }, { l: termTex(sys[1].a, XYZ, false, decTex), r: `${sys[1].c}${u}` },
      { l: pr.map((p, i) => `${eu(p)}\\cdot ${XYZ[i]}`).join(" + "), r: eu(value) },
    ]).tex),
    wl("Beziehung einsetzen", `${A} wird in I und III durch ${rel.replace(/\\cdot /g, " · ")} ersetzt.`,
      `\\begin{aligned}\\text{I}':&& ${al + 1}\\cdot ${B} + ${C} &= ${dT(rhs1)}${u} \\\\ \\text{III}':&& ${eu(e3b)}\\cdot ${B} + ${eu(pc)}\\cdot ${C} &= ${eu(rhs3)}\\end{aligned}`),
    wl(`${C} eliminieren`, `Aus I′ folgt ${C} = ${dT(rhs1).replace("{,}", ",")} − ${al + 1} · ${B}. Das kommt in III′.`,
      `\\begin{aligned}${eu(e3b)}\\cdot ${B} + ${eu(pc)}\\cdot (${dT(rhs1)} - ${al + 1}\\cdot ${B}) &= ${eu(rhs3)} \\\\ ${eu(K)}\\cdot ${B} + ${eu(pc * rhs1)} &= ${eu(rhs3)} \\\\ ${eu(K)}\\cdot ${B} &= ${eu(rhsK)} \\\\ ${B} &= ${dT(sol[b])}${u}\\end{aligned}`),
    wl("Zurück einsetzen", `Daraus ${C} und ${A}; dann die Probe in III.`,
      `\\begin{aligned}${C} &= ${dT(rhs1)} - ${al + 1}\\cdot ${dT(sol[b])} = ${dT(sol[c])}${u} \\\\ ${A} &= ${rel.replace(B, dT(sol[b]))} = ${dT(sol[a])}${u} \\\\ \\text{III}:&& ${pr.map((p, i) => `${eu(p)}\\cdot ${dT(sol[i])}`).join(" + ")} &= ${eu(value)}\\end{aligned}`),
  ];
}

function moneyL3(rng: Rng) {
  const t = relationL3(rng);
  const { ctx, pr, sol, total, value } = t;
  const isCoin = ctx.name === "muenzen";
  const priceTxt = isCoin ? "" : ` ${ctx.items.map((it, i) => `${it.sg.replace(/^Becher /, "")} ${eur(pr[i])}`).join(", ")}.`;
  const intro: Content[] = [
    tx(ctx.intro),
    tx(`Insgesamt ${isCoin ? "sind es" : "werden"} ${total} ${ctx.totalWord}${isCoin ? "" : " verkauft"}. ${relSentence(t)}`),
    tx(isCoin ? `Die Münzen haben zusammen einen Wert von ${eur(value)}.` : `Preise:${priceTxt} ${ctx.valueWord}: ${eur(value)}.`),
    tx(`$x$: Anzahl der ${ctx.items[0].pl}, $y$: Anzahl der ${ctx.items[1].pl}, $z$: Anzahl der ${ctx.items[2].pl}.`.replace("Anzahl der Becher Wasser", "Anzahl Becher Wasser").replace("Anzahl der Becher Saft", "Anzahl Becher Saft").replace("Anzahl der Becher Limonade", "Anzahl Becher Limonade")),
  ];
  // Variablenbedeutung: Anzahl der Sorte j
  const j0 = randInt(rng, 0, 2);
  const it0 = ctx.items[j0];
  const meaning = step(`Was bedeutet die Variable ${XYZ[j0]}?`, [tx(`$${XYZ[j0]}$ ist `), lenChoice(rng, [`die Anzahl der ${it0.pl}`, `wie viele ${it0.pl} es sind`], [
    { texts: [isCoin ? `der Wert der ${it0.pl} in €` : `der Preis ${it0.pl.startsWith("Becher") ? "eines Bechers" : `der ${it0.pl}`} in €`, isCoin ? `der Wert aller ${it0.pl} in €` : `der Gesamtbetrag für ${it0.pl}`], message: "Gesucht sind Anzahlen; die Preise bzw. Werte stehen schon im Text.", why: "Preise und Werte sind gegeben, die Anzahlen nicht.", next: "Was ist in der Aufgabe unbekannt?" },
    { texts: [`die Gesamtzahl aller ${ctx.totalWord}`, `die Anzahl aller ${ctx.totalWord}`], message: "Die Gesamtzahl steht im Text. Die Variable steht für eine Sorte.", why: "Die Gesamtzahl ist gegeben.", next: "Eine Variable gehört zu einer einzelnen Sorte." },
  ])], `Im Text stehen ${total} ${ctx.totalWord} und ${eur(value)}. Was ist daran noch unbekannt?`, `${XYZ[j0]}: Anzahl der ${it0.pl}`,
  [wl("Unbekannte bestimmen", "Gesucht sind die Anzahlen der drei Sorten.", `${XYZ.map((v, i) => `${v}:\\ \\text{${ctx.items[i].pl}}`).join(",\\ ")}`), wl("Festlegen", `${XYZ[j0]} steht für die Anzahl der ${it0.pl} .`)]);
  const eqs = [
    { text: "die Summe", answer: eqIn([1, 1, 1], total), tex: `x + y + z = ${total}\\,\\text{${ctx.countUnit}}`, hint: `Insgesamt sind es ${total} ${ctx.totalWord}. Wie setzt sich diese Zahl aus den drei Sorten zusammen?`, label: "Gesamtzahl" },
    (() => { const r = relEqText(t); return { text: "die Beziehung", answer: r.answer, tex: `${r.tex}\\quad(\\text{${ctx.countUnit}})`, hint: `Der Satz „${relSentence(t)}“: Welche Gleichung folgt daraus?`, label: "Beziehung" }; })(),
    { text: isCoin ? "den Gesamtwert" : "die Einnahmen", answer: eqIn(pr, value), tex: `${termTex(pr.map((p) => p), XYZ, false, decTex).replace(/(\d)/, "$1")}`, hint: isCoin ? `Zusammen haben die Münzen ${eur(value)}. Welche Beträge ergeben zusammen diese Summe?` : `Für die ${ctx.items[0].sg} stehen ${eur(pr[0])}, für die ${ctx.items[1].sg} ${eur(pr[1])} im Text. Wie entsteht daraus ${eur(value)}?`, label: isCoin ? "Gesamtwert" : "Einnahmen" },
  ];
  const stepsEq: Step[] = eqs.map((e, i) => {
    const mist: NonNullable<EquationGap["mistakes"]> = [];
    if (i === 0) mist.push({ equation: eqIn([1, 1, 1], value), message: "Die Summe der Anzahlen ist die Gesamtzahl, nicht der Gesamtbetrag.", why: "Du hast die rechte Seite des Wertes mit der Anzahl verwechselt.", next: "Welche Zahl im Text ist die Gesamtzahl?", row: 0, short: "Rechts steht die Gesamtzahl." } as never);
    if (i === 1) {
      const { a, b, k, d, kind } = t;
      const swapped = [0, 0, 0]; swapped[b] = 1; swapped[a] = kind === "ratio" ? -k : -1;
      mist.push({ equation: `${XYZ[b]}=${kind === "ratio" ? k : 1}${kind === "ratio" ? XYZ[a] : XYZ[a]}${kind === "more" ? `+${d}` : ""}`, message: "Prüfe, welche Sorte die größere Anzahl hat: Sie steht allein auf der einen Seite.", why: "Du hast die beiden Sorten vertauscht.", next: "Lies den Satz noch einmal: Von welcher Sorte gibt es mehr?", row: 0, short: "Die Sorten sind vertauscht." } as never);
      void swapped;
    }
    if (i === 2) mist.push({ equation: eqIn([pr[1], pr[0], pr[2]], value), message: "Prüfe, welcher Preis zu welcher Sorte gehört.", why: "Die Preise stehen bei den falschen Variablen.", next: "Ordne jeder Sorte ihren Preis und ihre Variable zu.", row: 0, short: "Jeder Preis gehört zu seiner Sorte." } as never);
    const gap: EquationGap = { gap: "equation", answer: e.answer, form: "model", vars: XYZ, width: 14, mistakes: mist.filter((x) => x.equation !== e.answer) };
    const eqTex = i === 2 ? `${pr.map((p, k) => `${eurTex(p)}\\cdot ${XYZ[k]}`).join(" + ")} = ${eurTex(value)}` : e.tex;
    return {
      ...step(`Stelle die Gleichung für ${e.text} auf.`, [tx(`Gleichung ${["I", "II", "III"][i]} (ohne Einheiten): `, gap)], e.hint, X(i === 0 ? `x + y + z = ${total}` : i === 1 ? e.tex.replace(/\\quad\(.*\)$/, "").replace(/\\,\\text\{[^}]*\}/g, "") : `${termTex(pr, XYZ, false, decTex)} = ${decTex(value)}`),
        [wl(`${e.label} ablesen`, i === 0 ? `Im Text: insgesamt ${total} ${ctx.totalWord}.` : i === 1 ? relSentence(t) : `${isCoin ? "Werte" : "Preise"}: ${ctx.items.map((it, k) => `${it.sg.replace(/^Becher /, "")} ${eur(pr[k])}`).join(", ")}; ${isCoin ? "Gesamtwert" : "Einnahmen"} ${eur(value)}.`),
          wl("Gleichung", i === 2 ? `Jede Anzahl wird mit ${isCoin ? "dem Wert" : "dem Preis"} der Sorte multipliziert; die Beträge ergeben ${eur(value)}.` : "Die Anzahlen (Zahlenwerte) werden verknüpft.", eqTex)]),
      ...(i === 2 ? { hintRetry: `Vor x steht ${isCoin ? "der Wert" : "der Preis"} ${eur(pr[0])}, vor y ${eur(pr[1])}, vor z ${eur(pr[2])}. Beginne mit ${money(pr[0])} · x und addiere die anderen Produkte.` } : {}),
    };
  });
  // Lösung (Zeilenform: Summe, Beziehung, Wert) — Variablenreihenfolge x, y, z
  const { a: ia, b: ib, kind, k: kk, d } = t;
  const ic = 3 - ia - ib;
  const relPlain = kind === "ratio" ? `${kk === 2 ? "das Doppelte" : "das Dreifache"} von ${XYZ[ib]}` : `${XYZ[ib]}${kind === "more" ? ` + ${d}` : ""}`;
  const lines = relWorked(t);
  const solS = {
    ...step("Löse das Gleichungssystem. Setze dazu die Beziehung ein oder nutze das Gauß-Verfahren.", [{ t: "text", parts: sol.flatMap((v, k) => [...(k > 0 ? ["   "] : []), `$${XYZ[k]} =$ `, nn(v, sol.flatMap((o, i) => (i !== k && o !== v ? [mis(o, `Das ist der Wert von ${XYZ[i]}. Prüfe die Reihenfolge.`, "Du hast die Werte in der falschen Reihenfolge eingetragen.", "x, y und z stehen für die Sorten in der Reihenfolge der Aufgabe.", 2, `Dieser Wert gehört zu ${XYZ[i]}.`)] : [])), { unit: ctx.countUnit, width: 3 })] as Inline[]) }],
      `Setze die Beziehung in I ein. Wie viele Variablen stehen danach noch dort?`, sol.map((v, k) => `${XYZ[k]} = ${fmt(v)} ${ctx.countUnit}`).join(", "), lines),
    hintRetry: `Ersetze in I das ${XYZ[ia]} durch ${relPlain}. Danach enthält I nur noch ${XYZ[ib]} und ${XYZ[ic]}.`,
  };
  const j = (j0 + 1 + randInt(rng, 0, 1)) % 3;
  const ans = step("Beantworte die Frage im Sachzusammenhang.", [isCoin ? tx(`Es sind `, nn(sol[j], [], { width: 3 }), ` ${ctx.items[j].pl}.`) : tx(`Es werden `, nn(sol[j], [], { width: 3 }), ` ${ctx.items[j].pl} verkauft.`)], `Gesucht ist die Anzahl der ${ctx.items[j].pl} (Sorte ${j + 1}). Welche Variable gehört dazu?`, `${fmt(sol[j])} ${ctx.countUnit}`,
    [wl("Variable zuordnen", `${XYZ[j]} ist die Anzahl der ${ctx.items[j].pl}.`), wl("Antwort", `${isCoin ? "Es sind" : "Es werden"} ${fmt(sol[j])} ${ctx.items[j].pl}${isCoin ? "" : " verkauft"}.`, `${XYZ[j]} = ${sol[j]}\\,\\text{${ctx.countUnit}}`)]);
  void meaning;
  return { intro, steps: [...stepsEq, solS, ans], context: ctx.name };
}

gaussB4.push(blk("gauss-sachaufgabe-aufstellen", byLevel((_l, r) => moneyL1(r), (_l, r) => moneyL2(r), (_l, r) => moneyL3(r))));
void meaningStep; void coin; void NAMES; void shuffle; void backParts; void nTex; void m; void vlabel;
