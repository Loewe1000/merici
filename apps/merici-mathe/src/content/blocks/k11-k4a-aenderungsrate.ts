// Klasse 11 · Kapitel 4 Ableitung (4.1–4.3): Differenzenquotient, lokale Änderungsrate, Ableitungsfunktion.
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP4.md.
// Jede Funktion entsteht aus EINEM Koeffizienten-Objekt (Fn, util-k11-k4a): Formel, Graph und Sollwerte stimmen so immer überein.

import type { BlockDef, Content, Inline, Level, Mistake, Pt, Rng, SelectGap, SolutionSet } from "../types";
import {
  clampRows, coin, coord, cubicPoly, norm, nz, decimals, fromPoly, gap, hyperbola, isWhole, lineFn, LETTERS, mathOf, mis, num, onGrid, parabolaPoly, pick, r6,
  randInt, retry, same, sample, sel, segmentGraph, shuffle, sqrtFn, step, t, text, tp, tx, txp, waveCubicPoly, windowOf, wl, type Draft, type Fn, type Window,
} from "./util-k11-k4a";
import { Q } from "./util-f7-k3b";
import { quota } from "./util-common";
import { derive, ratio, scale, shiftX, polyFn } from "./util-k11-poly";
import { texFixBlocks } from "./util-texfix";

type Step = Draft["steps"][number];
type WL = NonNullable<Step["worked"]>[number];
const ALL: Level[] = [1, 2, 3];
const fr = (v: number): number => r6(v);

// ===========================================================================
// 4.1 Differenzenquotient – mittlere Änderungsrate

interface Ctx {
  key: string; label: string; unit: string; thead: string; per: string; tUnit: string;
  span: (a: number, b: number) => string;
  dir: "up" | "down" | "both"; base: [number, number]; inc: [number, number];
  /** Stufe 1: Zeiten mit Schritt 1; Stufe 2: Zeiten mit größerem Schritt */
  t1: number[][]; t2: number[][];
  /** Stufe 1: Werte sind scale · (a·k² + b·k + c) */
  scale: number; s1: boolean;
}

const CTX: Ctx[] = [
  { key: "sonnenblume", label: "Höhe in cm", unit: "cm", thead: "Tag", per: "Tag", tUnit: "Tage", span: (a, b) => `von Tag ${a} bis Tag ${b}`, dir: "up", base: [4, 15], inc: [1, 9], t1: [[0, 1, 2, 3, 4], [1, 2, 3, 4, 5]], t2: [[0, 2, 4, 6, 8], [2, 4, 6, 8, 10]], scale: 1, s1: true },
  { key: "becken", label: "Wasserstand in cm", unit: "cm", thead: "Zeit in min", per: "Minute", tUnit: "min", span: (a, b) => `von Minute ${a} bis Minute ${b}`, dir: "both", base: [20, 60], inc: [-6, 8], t1: [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]], t2: [[0, 5, 10, 15, 20], [0, 10, 20, 30, 40]], scale: 1, s1: true },
  { key: "temperatur", label: "Temperatur in °C", unit: "°C", thead: "Uhrzeit in h", per: "Stunde", tUnit: "h", span: (a, b) => `von ${a} Uhr bis ${b} Uhr`, dir: "both", base: [5, 18], inc: [-3, 4], t1: [[8, 9, 10, 11, 12], [10, 11, 12, 13, 14]], t2: [[8, 10, 12, 14, 16], [6, 9, 12, 15, 18]], scale: 1, s1: false },
  { key: "akku", label: "Ladestand in %", unit: "%", thead: "Zeit in min", per: "Minute", tUnit: "min", span: (a, b) => `von Minute ${a} bis Minute ${b}`, dir: "up", base: [5, 30], inc: [3, 14], t1: [[0, 1, 2, 3, 4], [10, 11, 12, 13, 14]], t2: [[0, 10, 20, 30, 40], [0, 5, 10, 15, 20]], scale: 1, s1: true },
  { key: "tank", label: "Füllstand in l", unit: "l", thead: "Zeit in h", per: "Stunde", tUnit: "h", span: (a, b) => `von ${a} h bis ${b} h`, dir: "down", base: [400, 900], inc: [-90, -20], t1: [[0, 1, 2, 3, 4]], t2: [[0, 2, 4, 6, 8], [0, 1, 2, 3, 4]], scale: 10, s1: false },
  { key: "zug", label: "Strecke in km", unit: "km", thead: "Zeit in h", per: "Stunde", tUnit: "h", span: (a, b) => `von ${a} h bis ${b} h`, dir: "up", base: [0, 30], inc: [30, 110], t1: [[0, 1, 2, 3, 4]], t2: [[0, 2, 4, 6, 8]], scale: 10, s1: true },
  { key: "kerze", label: "Höhe der Kerze in cm", unit: "cm", thead: "Zeit in h", per: "Stunde", tUnit: "h", span: (a, b) => `von ${a} h bis ${b} h`, dir: "down", base: [20, 30], inc: [-5, -1], t1: [[0, 1, 2, 3, 4]], t2: [[0, 2, 4, 6, 8], [0, 4, 8, 12, 16]], scale: 1, s1: false },
  { key: "sparschwein", label: "Guthaben in €", unit: "€", thead: "Woche", per: "Woche", tUnit: "Wochen", span: (a, b) => `von Woche ${a} bis Woche ${b}`, dir: "up", base: [10, 40], inc: [5, 20], t1: [[0, 1, 2, 3, 4]], t2: [[0, 2, 4, 6, 8]], scale: 5, s1: true },
];

function valueTable(ctx: Pick<Ctx, "thead" | "label">, times: (number | string)[], values: number[]): Content {
  return { t: "table", head: [[ctx.thead], ...times.map((x) => [String(x)])], rows: [[[ctx.label], ...values.map((v) => [t(v)])]] };
}

/** typische Fehler beim Differenzenquotienten: Reihenfolge, Kehrwert, Wert durch Stelle, nur Wertänderung (graph = Funktionswerte/Stellen statt Wert/Zeit) */
function quotMistakes(dy: number, dt: number, vEnd: number, tEnd: number, graph = false): Mistake[] {
  const q = dy / dt;
  const out: Mistake[] = [];
  if (dy !== 0) out.push(mis(fr(-q), graph ? "Nimm bei y und bei x jeweils rechts minus links." : "Nimm bei Wert und Zeit jeweils später minus früher.", "Du hast die Reihenfolge nur bei einer der beiden Differenzen vertauscht – dadurch ändert sich das Vorzeichen.", "diffq.reihenfolge", { tag: "Reihenfolge", short: "Beide Differenzen in derselben Reihenfolge bilden.", row: 2 }));
  if (dy !== 0 && decimals(dt / dy, 3)) out.push(mis(fr(dt / dy), graph ? "Die Steigung ist Höhenunterschied durch waagerechten Abstand – nicht umgekehrt." : "Geteilt wird durch die Zeitspanne – nicht umgekehrt.", graph ? "Du hast den Kehrwert gebildet: Änderung von x geteilt durch Änderung von y." : "Du hast den Kehrwert gebildet: Zeitspanne geteilt durch Wertänderung.", "diffq.kehrwert", { tag: "Kehrwert", short: "Wertänderung : Zeitspanne.", row: 2 }));
  if (tEnd !== 0 && decimals(vEnd / tEnd, 3)) out.push(mis(fr(vEnd / tEnd), "Du brauchst die Änderung im Intervall, nicht einen einzelnen Wert.", graph ? "Du hast den y-Wert am Ende durch die Stelle am Ende geteilt – das ist nicht die Änderung im Intervall." : "Du hast den Wert am Ende durch die Stelle am Ende geteilt. Das ist die mittlere Änderung seit Stelle 0, nicht im gefragten Intervall.", "diffq.endwert", { tag: "Endwert durch Endstelle", short: "Erst die Änderung im Intervall bilden.", row: 0 }));
  out.push(mis(fr(dy), graph ? "Das ist die Änderung der y-Werte. Teile noch durch die Änderung von x." : "Das ist die Wertänderung. Die mittlere Änderung je Einheit teilt noch durch die Zeitspanne.", graph ? "Du hast die Änderung der y-Werte angegeben, aber noch nicht durch die Änderung der x-Werte geteilt." : "Du hast die Wertänderung angegeben, aber noch nicht durch die Zeitspanne geteilt.", "diffq.nur-delta-y", { tag: "nicht geteilt", short: graph ? "Noch durch die x-Änderung teilen." : "Noch durch die Zeitspanne teilen.", row: 2 }));
  return out;
}

// diffq-tabelle --------------------------------------------------------------

function diffqTabelle(level: Level, rng: Rng): Draft {
  if (level === 3) return diffqTabelle3(rng);
  const ctx = pick(rng, CTX.filter((c) => (level === 1 ? c.s1 : true)));
  let times: number[], values: number[], i = 0, j = 0;
  retry(() => {
    if (level === 1) {
      const a = randInt(rng, 1, 3), b = randInt(rng, 0, 4), c = randInt(rng, 0, 10);
      const k = [0, 1, 2, 3, 4];
      times = pick(rng, ctx.t1);
      values = k.map((x) => ctx.scale * (a * x * x + b * x + c));
    } else {
      times = pick(rng, ctx.t2);
      let v = randInt(rng, ctx.base[0], ctx.base[1]);
      values = [v];
      for (let s = 1; s < 5; s++) { v += randInt(rng, ctx.inc[0], ctx.inc[1]); values.push(v); }
      if (values.some((x) => x < 0)) return null;
    }
    const d = level === 1 ? pick(rng, [1, 1, 2]) : randInt(rng, 1, 4);
    i = randInt(rng, 0, 4 - d); j = i + d;
    const q = (values[j] - values[i]) / (times[j] - times[i]);
    if (level === 1 && !isWhole(q)) return null;
    if (level === 2 && (!decimals(q, 2) || values[j] === values[i])) return null;
    return true;
  });
  const dy = values![j] - values![i], dt = times![j] - times![i], q = dy / dt;
  const span = ctx.span(times![i], times![j]);
  const table = valueTable(ctx, times!, values!);
  const vi = values![i], vj = values![j], ti = times![i], tj = times![j];
  const mathLine = `\\frac{${tx(vj)}-${txp(vi)}}{${tx(tj)}-${txp(ti)}}=\\frac{${tx(dy)}}{${tx(dt)}}=${tx(q)}`;
  const worked: WL[] = [
    wl("Wertänderung", `Ich nehme den Wert am Ende und ziehe den Wert am Anfang ab: ${t(vj)} − ${tp(vi)} = ${t(dy)} ${ctx.unit}.`),
    wl("Zeitspanne", `Ebenso bei der Zeit: ${t(tj)} − ${tp(ti)} = ${t(dt)}.`),
    wl("Quotient", `Änderung geteilt durch Zeitspanne: ${t(dy)} : ${t(dt)} = ${t(q)} ${ctx.unit} pro ${ctx.per}.`, mathLine),
  ];
  const explanation = `(${t(vj)} − ${tp(vi)}) : (${t(tj)} − ${tp(ti)}) = ${t(dy)} : ${t(dt)} = ${t(q)} ${ctx.unit} pro ${ctx.per}.`;
  const ctxName = "tabelle: " + ctx.key;
  if (level === 1) {
    const s1: Step = { ...step("Bestimme die Wertänderung.", [table, text(`${span[0].toUpperCase()}${span.slice(1)}: `, `${t(vj)} − ${tp(vi)} = `, num(dy, { mistakes: [mis(vj + vi, "Hier wird addiert: Gesucht ist später minus früher.", "Du hast die beiden Werte addiert statt die Änderung zu bilden.", "diffq.plus", { tag: "addiert", short: "Später minus früher.", row: 0 })] }), ` ${ctx.unit}`)],
      `Welche Werte stehen in der Zeile ${ctx.label} bei ${t(ti)} und bei ${t(tj)}?`, explanation, [worked[0], wl("Merke", "Die Wertänderung sagt, wie stark sich der Wert im Intervall insgesamt verändert.")]) };
    const s2: Step = step("Bestimme die Zeitspanne.", [table, text(`${t(tj)} − ${tp(ti)} = `, num(dt, { mistakes: [mis(tj + ti, "Auch hier wird addiert: Ende minus Anfang.", "Du hast die beiden Zeitpunkte addiert.", "diffq.plus-zeit", { tag: "addiert", short: "Ende minus Anfang.", row: 1 })] }), ` ${ctx.tUnit}`)],
      `Welcher der beiden Zeitpunkte ${t(ti)} und ${t(tj)} ist der spätere? Von ihm aus zählst du bis zum früheren.`, explanation, [worked[1], wl("Merke", "Die Zeitspanne ist immer positiv, wenn du spätere minus frühere Zeit rechnest.")]);
    const s3: Step = { ...step("Bestimme die mittlere Änderung.", [table, text(`${t(dy)} : ${t(dt)} = `, num(q, { mistakes: quotMistakes(dy, dt, vj, tj), unit: `${ctx.unit} pro ${ctx.per}` }))],
      `Mit welcher Rechnung erhältst du aus ${t(dy)} ${ctx.unit} und ${t(dt)} ${ctx.tUnit === "Tage" ? "Tagen" : ctx.tUnit} die Änderung je ${ctx.per}?`, explanation, [worked[2], wl("Deutung", `Im Mittel ändert sich der Wert um ${t(q)} ${ctx.unit} je ${ctx.per}.`)]) };
    return { context: ctxName, steps: [s1, s2, s3] };
  }
  const s1: Step = { ...step("Bestimme Wertänderung und Zeitspanne.", [table, text(`${span[0].toUpperCase()}${span.slice(1)}. Wertänderung: `, num(dy, { mistakes: [mis(-dy, "Nimm Wert und Zeit jeweils später minus früher.", "Du hast früher minus später gerechnet.", "diffq.reihenfolge", { tag: "Reihenfolge", short: "Später minus früher.", row: 0 })].filter(() => dy !== 0), unit: ctx.unit }), "   Zeitspanne: ", num(dt, { mistakes: [mis(-dt, "Die Zeitspanne ist positiv: Ende minus Anfang.", "Du hast Anfang minus Ende gerechnet.", "diffq.zeit-minus", { tag: "Reihenfolge", short: "Ende minus Anfang.", row: 1 })], unit: ctx.tUnit }))],
    `Welche Werte stehen bei ${t(ti)} und ${t(tj)}? Wie viele ${ctx.tUnit} liegen dazwischen?`, explanation, worked.slice(0, 2)),
    hintRetry: `Bei ${t(ti)} steht ${t(vi)} ${ctx.unit}, bei ${t(tj)} steht ${t(vj)} ${ctx.unit}. Beginne mit der Zeitspanne: ${tj} − ${ti}.` };
  const s2: Step = step("Bestimme die mittlere Änderung.", [table, text(`Mittlere Änderung ${span}: `, num(q, { mistakes: quotMistakes(dy, dt, vj, tj), unit: `${ctx.unit} pro ${ctx.per}` }))],
    `Die Wertänderung beträgt ${t(dy)} ${ctx.unit}, die Zeitspanne ${t(dt)} ${ctx.tUnit}. Welcher der beiden Werte gehört in den Zähler der mittleren Änderung?`, explanation, [worked[2], wl("Deutung", `Im Mittel ändert sich der Wert ${q < 0 ? "um " + t(-q) + " " + ctx.unit + " je " + ctx.per + " nach unten" : "um " + t(q) + " " + ctx.unit + " je " + ctx.per}.`)]);
  return { context: ctxName, steps: [s1, s2] };
}

// Stufe 3: Dezimalwerte im Sachtext, Einheit wählen
interface Ctx3 { key: string; what: string; unit: string; per: string; years: (rng: Rng) => number[]; lo: number; hi: number; label: string; line: (labels: string[], vals: string[]) => string }
const CTX3: Ctx3[] = [
  { key: "einwohner", what: "Einwohner", unit: "Tausend", per: "Jahr", years: (rng) => { const s = randInt(rng, 2005, 2014); return [s, s + 4, s + 10]; }, lo: 80, hi: 300, label: "Einwohner in Tausend", line: (l, v) => `Einwohner einer Stadt (in Tausend): ${l.map((x, k) => `${x}: ${v[k]}`).join(" · ")}.` },
  { key: "pegel", what: "Pegelstand", unit: "m", per: "Tag", years: (rng) => { const s = randInt(rng, 1, 4); return [s, s + 2, s + 6]; }, lo: 12, hi: 48, label: "Pegelstand in m", line: (l, v) => `Pegelstand eines Flusses (in m) an den Tagen ${l.map((x, k) => `${x}: ${v[k]}`).join(" · ")}.` },
  { key: "baby", what: "Gewicht", unit: "kg", per: "Woche", years: (rng) => { const s = randInt(rng, 2, 6); return [s, s + 4, s + 8]; }, lo: 40, hi: 90, label: "Gewicht in kg", line: (l, v) => `Gewicht eines Babys (in kg) in den Wochen ${l.map((x, k) => `${x}: ${v[k]}`).join(" · ")}.` },
  { key: "see", what: "Wassertemperatur", unit: "°C", per: "Woche", years: (rng) => { const s = randInt(rng, 1, 5); return [s, s + 4, s + 10]; }, lo: 90, hi: 220, label: "Wassertemperatur in °C", line: (l, v) => `Wassertemperatur eines Sees (in °C) in den Wochen ${l.map((x, k) => `${x}: ${v[k]}`).join(" · ")}.` },
  { key: "verbrauch", what: "Stromverbrauch", unit: "kWh", per: "Monat", years: (rng) => { const s = randInt(rng, 1, 4); return [s, s + 2, s + 6]; }, lo: 120, hi: 320, label: "Stromverbrauch in kWh", line: (l, v) => `Stromzähler einer Wohnung (in kWh) in den Monaten ${l.map((x, k) => `${x}: ${v[k]}`).join(" · ")}.` },
];

function diffqTabelle3(rng: Rng): Draft {
  const ctx = pick(rng, CTX3);
  let times: number[], values: number[], i = 0, j = 0;
  retry(() => {
    times = ctx.years(rng);
    values = [randInt(rng, ctx.lo, ctx.hi)];
    for (let s = 1; s < 3; s++) values.push(values[s - 1] + randInt(rng, -8, 14));
    values = values.map((v) => v / 10);
    if (values.some((v) => v <= 0)) return null;
    [i, j] = pick(rng, [[0, 1], [1, 2], [0, 2]]);
    const q = (values[j] - values[i]) / (times[j] - times[i]);
    if (!decimals(q, 3) || same(q, 0) || Math.abs(q) > 5) return null;
    return true;
  });
  const dy = r6(values![j] - values![i]), dt = times![j] - times![i], q = r6(dy / dt);
  const vi = values![i], vj = values![j], ti = times![i], tj = times![j];
  const unitOpts = [`${ctx.unit} pro ${ctx.per}`, ctx.unit, `${ctx.per} pro ${ctx.unit}`, `${ctx.unit} · ${ctx.per}`];
  const opts = shuffle(rng, unitOpts);
  const table: Content = { t: "table", head: [[ctx.per], ...times!.map((x) => [String(x)])], rows: [[[ctx.label], ...values!.map((v) => [t(v)])]] };
  const tail = `Zeitraum von ${ctx.per === "Jahr" ? "" : ctx.per + " "}${ti} bis ${ctx.per === "Jahr" ? "" : ctx.per + " "}${tj}`;
  const explanation = `(${t(vj)} − ${t(vi)}) : (${tj} − ${ti}) = ${t(dy)} : ${dt} = ${t(q)} ${ctx.unit} pro ${ctx.per}.`;
  const sel1: SelectGap = { gap: "select", options: opts, answer: opts.indexOf(unitOpts[0]), mistakes: [
    { option: opts.indexOf(unitOpts[1]), message: "Eine Änderungsrate hat immer „pro Zeiteinheit“.", why: "Die Einheit allein beschreibt nur die Größe des Werts, nicht seine Änderung je Zeit.", tag: "ohne „pro“", short: "Änderung je Zeiteinheit: Einheit pro Zeit.", row: 2 },
    { option: opts.indexOf(unitOpts[2]), message: "Gerade andersherum: Es wird der Wert durch die Zeit geteilt.", why: "Bei der mittleren Änderung steht die Wertänderung im Zähler und die Zeitspanne im Nenner.", tag: "Kehrwert", short: "Wert pro Zeit, nicht Zeit pro Wert.", row: 2 },
  ] };
  const s1: Step = { ...step("Bestimme die mittlere Änderungsrate.", [table, text(`${tail}: `, num(q, { mistakes: quotMistakes(dy, dt, vj, tj) }))],
    `Welche Werte stehen bei ${t(ti)} und bei ${t(tj)} in der Tabelle? Welche Differenzen brauchst du daraus?`, explanation, [
      wl("Wertänderung", `${t(vj)} − ${t(vi)} = ${t(dy)}`), wl("Zeitspanne", `${tj} − ${ti} = ${dt}`), wl("Quotient", `${t(dy)} : ${dt} = ${t(q)}`, `\\frac{${tx(dy)}}{${dt}}=${tx(q)}`),
    ]),
    hintRetry: `Bei ${t(ti)} steht ${t(vi)} ${ctx.unit}, bei ${t(tj)} steht ${t(vj)} ${ctx.unit}. Rechne ${t(vj)} − ${t(vi)} und ${tj} − ${ti}.` };
  const s2: Step = step("Wähle die passende Einheit.", [text(`Die mittlere Änderungsrate beträgt ${t(q)} `, sel1)],
    `Der Wert ${t(q)} wird in ${ctx.unit} gemessen. Welche Einheit hat die Rate dann?`, `Einheit: ${ctx.unit} pro ${ctx.per}.`, [
      wl("Größe des Werts", `Der Wert wird in ${ctx.unit} gemessen.`), wl("Je Zeiteinheit", `Die Zeit läuft in ${ctx.per === "Jahr" ? "Jahren" : ctx.per === "Woche" ? "Wochen" : ctx.per === "Monat" ? "Monaten" : "Tagen"}. Die Änderung je Zeiteinheit hat also die Einheit „${ctx.unit} pro ${ctx.per}“.`),
    ]);
  return { context: "tabelle3: " + ctx.key, steps: [s1, s2] };
}

// ---------------------------------------------------------------------------
// Funktionsfamilien für Graphen (Gitterpunkt-Filter: Werte ablesbar)

interface Para { fn: Fn; a: number; d: number; e: number }
const randPara = (rng: Rng, as: number[] = [0.5, -0.5, 1, -1], dr: [number, number] = [-2, 3], er: [number, number] = [-3, 3]): Para => {
  const a = pick(rng, as), d = randInt(rng, dr[0], dr[1]), e = randInt(rng, er[0], er[1]);
  return { fn: fromPoly(parabolaPoly(a, d, e)), a, d, e };
};
interface Cub { fn: Fn; k: number; d: number; e: number }
const randCub = (rng: Rng, ks: number[] = [0.25, 0.5, -0.25, -0.5, 1, -1], dr: [number, number] = [-2, 2]): Cub => {
  const k = pick(rng, ks), d = randInt(rng, dr[0], dr[1]), e = randInt(rng, -3, 3);
  return { fn: fromPoly(cubicPoly(k, d, e)), k, d, e };
};
/** k(⅓u³ − u) + e: zwei waagerechte Tangenten bei d ± 1 */
interface Wave { fn: Fn; k: number; d: number; e: number }
const randWave = (rng: Rng, ks: number[] = [1, -1, 0.5, -0.5], dr: [number, number] = [-2, 2]): Wave => {
  const k = pick(rng, ks), d = randInt(rng, dr[0], dr[1]), e = randInt(rng, -2, 2);
  return { fn: fromPoly(waveCubicPoly(k, d, e)), k, d, e };
};

const pt = (fn: Fn, x: number): Pt => [x, r6(fn.f(x))];
const P = (fn: Fn, x: number, label: string) => ({ at: pt(fn, x), label });

// diffq-graph -----------------------------------------------------------------

function diffqGraph(level: Level, rng: Rng): Draft {
  if (level === 3) return diffqGraph3(rng);
  const dq = level === 1;
  const c = retry(() => {
    const p = randPara(rng, dq ? [0.5, -0.5, 1, -1] : [0.25, -0.25, 0.5, -0.5, 1, -1]);
    const x0 = randInt(rng, p.d - 3, p.d + 2), dx = dq ? randInt(rng, 1, 3) : pick(rng, [2, 2, 3, 4]), x1 = x0 + dx;
    if (!onGrid(p.fn, x0) || !onGrid(p.fn, x1)) return null;
    const dy = p.fn.f(x1) - p.fn.f(x0);
    if (same(dy, 0) || Math.abs(p.fn.f(x0)) > 8 || Math.abs(p.fn.f(x1)) > 8) return null;
    const q = dy / dx;
    if (dq ? !isWhole(q) : isWhole(q) || !isWhole(dy)) return null;
    const win = windowOf([pt(p.fn, x0), pt(p.fn, x1), [p.d, p.e]], { pad: 2, maxSpan: 14 });
    return win ? { p, x0, x1, dx, dy: r6(dy), q, win } : null;
  });
  const { p, x0, x1, dx, dy, q, win } = c;
  const y0 = r6(p.fn.f(x0)), y1 = r6(p.fn.f(x1));
  const secant = segmentGraph(q, x0, y0, [x0 - 1, x1 + 1], { color: "coral", dashed: true });
  const pts = [P(p.fn, x0, "P"), P(p.fn, x1, "Q")];
  const base = (extra: Record<string, unknown> = {}) => coord(win, { graphs: [{ fn: p.fn.fn, label: "f" }, secant], points: pts, ...extra });
  const explanation = `Sekantensteigung = Δy : Δx = (${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = ${t(dy)} : ${dx} = ${t(q)}.`;
  const ptsTxt = `P(${t(x0)} | ${t(y0)}) und Q(${t(x1)} | ${t(y1)})`;
  const work = (n: number): WL[] => [
    wl("Punkte ablesen", `Ich lese die beiden Punkte ab: ${ptsTxt}.`),
    wl("Änderungen bilden", `Waagerecht: ${t(x1)} − ${tp(x0)} = ${dx}. Senkrecht: ${t(y1)} − ${tp(y0)} = ${t(dy)}.`),
    wl("Quotient", `Steigung = Δy : Δx = ${t(dy)} : ${dx} = ${t(q)}.`, `m=\\frac{${tx(dy)}}{${dx}}=${tx(q)}`),
  ].slice(n === 1 ? 0 : 0);
  if (dq) {
    const s1 = step("Lies das Steigungsdreieck ab.", [base({ slopes: [{ at: pt(p.fn, x0), dx, dy, dxLabel: num(dx, { mistakes: [mis(dy, "Δx ist die waagerechte Strecke, nicht die senkrechte.", "Du hast die senkrechte Strecke in das Feld für die waagerechte eingetragen.", "diffq.dx-dy", { tag: "vertauscht", short: "Erst waagerecht, dann senkrecht.", row: 1 })] }), dyLabel: num(dy, { mistakes: [mis(dx, "Δy ist die senkrechte Änderung – mit Vorzeichen.", "Du hast die waagerechte Strecke eingetragen.", "diffq.dx-dy", { tag: "vertauscht", short: "Δy ist senkrecht.", row: 1 }), ...(dy !== 0 ? [mis(-dy, "Geht es nach oben oder nach unten? Achte auf das Vorzeichen.", "Bei Δy zählt die Richtung: nach unten ist negativ.", "diffq.dy-vorzeichen", { tag: "Vorzeichen", short: "Nach unten ist Δy negativ.", row: 1 })] : [])] }) }] })],
      `Geh vom Punkt bei x = ${t(x0)} zum Punkt bei x = ${t(x1)}: Wie weit nach rechts und wie weit nach oben oder unten?`, explanation, work(1).slice(0, 2),
      [coord(win, { graphs: [{ fn: p.fn.fn, label: "f" }, secant], points: pts, slopes: [{ at: pt(p.fn, x0), dx, dy }] })]);
    const s2 = step("Bestimme die Steigung der Sekante.", [coord(win, { graphs: [{ fn: p.fn.fn, label: "f" }, secant], points: pts, slopes: [{ at: pt(p.fn, x0), dx, dy, dxLabel: String(dx), dyLabel: t(dy) }] }), text(`Steigung: ${t(dy)} : ${dx} = `, num(q, { mistakes: quotMistakes(dy, dx, y1, x1, true) }))],
      `Teile die senkrechte Änderung durch die ${dx} Schritte nach rechts. Wie viel kommt je Schritt heraus?`, explanation, work(2).slice(1));
    return { context: "graph1", steps: [s1, s2] };
  }
  const q2 = Q(dy, dx);
  const f0 = num(y0, { mistakes: nearMist(p.fn, x0, y0) }), f1 = num(y1, { mistakes: nearMist(p.fn, x1, y1) });
  const s1 = step("Lies die Funktionswerte an den markierten Punkten ab.", [base(), mathOf([`f(${tx(x0)})=`, f0, `\\quad f(${tx(x1)})=`, f1])],
    `Lies bei x = ${t(x0)} und bei x = ${t(x1)} die y-Werte von P und Q ab.`, explanation, work(1).slice(0, 1).concat([wl("Werte", `Der Graph hat bei x = ${t(x0)} den Wert ${t(y0)} und bei x = ${t(x1)} den Wert ${t(y1)}.`)]));
  const s2 = { ...step("Bestimme die mittlere Änderungsrate als Bruch.", [base(), mathOf(["m=\\frac{f(" + tx(x1) + ")-f(" + txp(x0) + ")}{" + tx(x1) + "-" + txp(x0) + "}=", { frac: q2 }])],
    `Teile die senkrechte Änderung zwischen den beiden Punkten durch ${t(x1)} − ${t(x0)}. Wie viel kommt je Schritt heraus?`, explanation, work(2).slice(1)),
    hintRetry: `Der waagerechte Abstand der Punkte ist ${dx} Schritte. Ziehe den y-Wert bei x = ${t(x0)} vom y-Wert bei x = ${t(x1)} ab.` };
  return { context: "graph2", steps: [s1, s2] };
}

/** falsch abgelesene Nachbarwerte f(x ± 1) als Fehlerwerte */
function nearMist(fn: Fn, x: number, correct: number): Mistake[] {
  return [x - 1, x + 1].map((xx) => fr(fn.f(xx))).filter((v, i, a) => !same(v, correct) && a.indexOf(v) === i && decimals(v, 2)).map((v) =>
    mis(v, "Lies bei genau dieser Stelle ab: Geh von x senkrecht zum Graphen.", "Du hast den Wert an der Nachbarstelle abgelesen.", "diffq.falsche-stelle", { tag: "falsche Stelle", short: "Genau bei dieser x-Stelle ablesen.", row: 0 }));
}

function diffqGraph3(rng: Rng): Draft {
  const c = retry(() => {
    const kind = pick(rng, ["para", "para", "cub", "hyp"]);
    let fn: Fn, xs: number[];
    if (kind === "para") {
      const p = randPara(rng, [0.25, -0.25, 0.5, -0.5, 1, -1], [-2, 3]);
      fn = p.fn;
      const sym = coin(rng, 0.35);
      const x0 = sym ? p.d - randInt(rng, 1, 3) : randInt(rng, p.d - 4, p.d + 2);
      const x1 = sym ? 2 * p.d - x0 : x0 + randInt(rng, 1, 4);
      xs = [x0, x1];
    } else if (kind === "cub") {
      const k = randCub(rng); fn = k.fn;
      const x0 = randInt(rng, k.d - 3, k.d + 2); xs = [x0, x0 + randInt(rng, 1, 4)];
    } else {
      const cc = pick(rng, [2, 4, 6, -2, -4, -6, 3, -3]);
      fn = hyperbola(cc);
      const pos = coin(rng); const x0 = (pos ? 1 : -1) * pick(rng, [1, 2, 3, 4, 6]);
      xs = pos ? [x0, x0 + pick(rng, [1, 2, 3])] : [x0 - pick(rng, [1, 2, 3]), x0];
      if (xs.some((x) => x === 0)) return null;
    }
    const [x0, x1] = xs;
    if (!(x0 < x1) || !onGrid(fn, x0) || !onGrid(fn, x1)) return null;
    const y0 = fn.f(x0), y1 = fn.f(x1);
    if (Math.abs(y0) > 7 || Math.abs(y1) > 7) return null;
    const dx = x1 - x0, dy = y1 - y0, q = dy / dx;
    if (!decimals(q, 2)) return null;
    const extra: Pt[] = kind === "hyp" ? [] : [[(x0 + x1) / 2, fn.f((x0 + x1) / 2)]];
    const win = windowOf([[x0, y0], [x1, y1], ...extra.filter((e) => Math.abs(e[1]) < 9)], { pad: 2, maxSpan: 14 });
    return win ? { fn, x0, x1, y0: r6(y0), y1: r6(y1), dx, dy: r6(dy), q: r6(q), win, kind } : null;
  });
  const { fn, x0, x1, y0, y1, dx, dy, q, win } = c;
  const explanation = `f(${t(x0)}) = ${t(y0)}, f(${t(x1)}) = ${t(y1)}. Mittlere Änderungsrate = (${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = ${t(dy)} : ${dx} = ${t(q)}.`;
  const g = coord(win, { graphs: [{ fn: fn.fn, label: "f" }] });
  const s1 = step("Lies die Funktionswerte an den Intervallgrenzen ab.", [text(`Intervall [${t(x0)}; ${t(x1)}]`), g, mathOf([`f(${tx(x0)})=`, num(y0, { mistakes: nearMist(fn, x0, y0) }), `\\quad f(${tx(x1)})=`, num(y1, { mistakes: nearMist(fn, x1, y1) })])],
    `Geh bei x = ${t(x0)} senkrecht zum Graphen und lies dort den y-Wert ab.`, explanation, [
      wl("Ablesen", `Bei x = ${t(x0)} liegt der Graph bei ${t(y0)}, bei x = ${t(x1)} bei ${t(y1)}.`), wl("Merke", "Für die Änderungsrate brauchst du nur die beiden Funktionswerte an den Intervallgrenzen."),
    ]);
  const s2 = { ...step("Bestimme die mittlere Änderungsrate im Intervall.", [text(`Intervall [${t(x0)}; ${t(x1)}]`), g, text(`(${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = `, num(q, { mistakes: quotMistakes(dy, dx, y1, x1, true) }))],
    `Teile die senkrechte Änderung durch ${dx}: Wie viel ändert sich f je Schritt nach rechts?`, explanation, [
      wl("Änderungen", `Senkrecht: ${t(y1)} − ${tp(y0)} = ${t(dy)}. Waagerecht: ${t(x1)} − ${tp(x0)} = ${dx}.`),
      wl("Quotient", `${t(dy)} : ${dx} = ${t(q)}.`, `\\frac{${tx(dy)}}{${dx}}=${tx(q)}`),
    ]),
    hintRetry: dx === 1
      ? `Ziehe die beiden Funktionswerte ${t(y1)} und ${t(y0)} voneinander ab. Der waagerechte Abstand ist ${dx} Schritt.`
      : `Die senkrechte Änderung ist ${t(y1)} − ${tp(y0)} = ${t(dy)}. Teile sie durch ${dx} Schritte nach rechts.` };
  return { context: "graph3: " + c.kind, steps: [s1, s2] };
}

// diffq-term -----------------------------------------------------------------

/** Auswertung mit dem Vorzeichenfehler „(−1)² = −1“ (gerade Potenz einer negativen Zahl wird negativ) */
function naiveAt(p: number[], x: number): number {
  return r6(p.reduce((s, c, n) => s + c * (x < 0 && n > 0 && n % 2 === 0 ? -(Math.abs(x) ** n) : x ** n), 0));
}
const qTxt = (q: { n: number; d: number }) => `${q.n < 0 ? "−" : ""}${Math.abs(q.n)}/${q.d}`;

function diffqTerm(level: Level, rng: Rng): Draft {
  if (level === 3) return diffqTerm3(rng);
  let poly: number[] = [0], a = 0, b = 0;
  const { x0, x1, y0, y1, q } = retry(() => {
    let lo: number, hi: number;
    if (level === 1) {
      a = pick(rng, [1, 2, 3, 4, -1, -2]); poly = [pick(rng, [0, 0, 0, 1, 2, 3, -1, -2, 5]), 0, a];
      lo = randInt(rng, 1, 3); hi = lo + randInt(rng, 1, 2);
    } else {
      const fam = randInt(rng, 0, 2);
      if (fam === 0) { a = pick(rng, [1, -1, 2]); b = randInt(rng, -3, 3); poly = [0, b, 0, a]; }
      else if (fam === 1) { a = pick(rng, [1, 2, 3, -1, -2]); b = randInt(rng, -4, 4); poly = [randInt(rng, -3, 3), b, -a]; }
      else { a = pick(rng, [1, 2, -1]); b = randInt(rng, -3, 3); poly = [randInt(rng, -2, 2), b, a]; }
      lo = randInt(rng, -3, 1); hi = lo + randInt(rng, 2, 4);
      if (Math.abs(lo) > 3 || Math.abs(hi) > 4 || (lo >= 0 && coin(rng, 0.5))) return null;
    }
    const f = fromPoly(poly);
    const y0 = f.f(lo), y1 = f.f(hi), q = (y1 - y0) / (hi - lo);
    if (Math.abs(y0) > 40 || Math.abs(y1) > 40 || !decimals(q, 2) || (level === 2 && same(y0, y1) && coin(rng, 0.7))) return null;
    return { x0: lo, x1: hi, y0: r6(y0), y1: r6(y1), q: r6(q) };
  });
  const f = fromPoly(poly);
  const dy = r6(y1 - y0), dx = x1 - x0;
  const head: Content = { t: "math", tex: `f(x)=${f.tex}` };
  const span = `[${t(x0)}; ${t(x1)}]`;
  const nm0 = naiveAt(poly, x0), nm1 = naiveAt(poly, x1);
  const signMist = (nv: number, x: number): Mistake[] => (x < 0 && !same(nv, fr(f.f(x))) ? [mis(nv, "Minus mal Minus ist Plus: Setze die negative Zahl in Klammern ein.", `Bei x = ${t(x)} hast du vermutlich eine gerade Potenz einer negativen Zahl negativ gerechnet. (${t(x)})² ist positiv.`, "diffq.potenz-vorzeichen", { tag: "Vorzeichen bei Potenz", short: "Gerade Potenz einer negativen Zahl ist positiv.", row: 0 })] : []);
  const explanation = `f(${t(x0)}) = ${t(y0)}, f(${t(x1)}) = ${t(y1)}. Mittlere Änderungsrate = (${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = ${t(dy)} : ${dx} = ${t(q)}.`;
  const evalLine = (x: number, y: number) => wl(`f(${t(x)}) berechnen`, `Ich setze ${tp(x)} in den Term ein${x < 0 ? " – die negative Zahl kommt in Klammern" : ""}: f(${t(x)}) = ${t(y)}.`);
  const quotLine = wl("Quotient bilden", `(${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = ${t(dy)} : ${dx} = ${t(q)}.`, `\\frac{f(${tx(x1)})-f(${tx(x0)})}{${tx(x1)}-${txp(x0)}}=\\frac{${tx(dy)}}{${tx(dx)}}=${tx(q)}`);
  const qm = quotMistakes(dy, dx, y1, x1, true).filter((m) => m.code !== "diffq.endwert");
  const ratioM = y0 !== 0 && decimals(y1 / y0, 3) ? [mis(fr(y1 / y0), "Du hast die Funktionswerte geteilt, nicht die Änderung.", "Gerechnet wurde f(b) : f(a). Gesucht ist aber die Änderung der Funktionswerte geteilt durch die Änderung der Stellen.", "diffq.werte-geteilt", { tag: "Werte geteilt", short: "Differenz durch Differenz.", row: 2 })] : [];
  const sumM = x0 + x1 !== dx && dy / (x0 + x1) !== q && decimals(dy / (x0 + x1 || 1), 3) && x0 + x1 !== 0 ? [mis(fr(dy / (x0 + x1)), "Im Nenner steht die Differenz b − a, nicht die Summe.", "Du hast die Stellen addiert statt subtrahiert.", "diffq.nenner-summe", { tag: "Nenner addiert", short: "b − a im Nenner.", row: 2 })] : [];
  if (level === 1) {
    const sq0 = x0 * x0, sq1 = x1 * x1;
    const plain = (x: number, sq: number): string | undefined => {
      if (same(a, 1) && same(poly[0], 0)) return undefined;
      const y = a * sq + poly[0];
      if (same(sq, y)) return undefined;
      const next = same(a, 1) ? "" : same(a, y) ? " Multipliziere dann mit dem Faktor vor x²." : ` Multipliziere dann mit ${t(a)}.`;
      return `Quadriere ${t(x)}: ${t(x)} · ${t(x)} = ${t(sq)}.${next}`;
    };
    return { context: "term1", steps: [
      { ...step(`Berechne f(${t(x0)}).`, [head, text(`Intervall ${span}`), mathOf([`f(${tx(x0)})=`, num(y0)])], `Setze ${t(x0)} für x ein. Was ergibt x² bei dieser Stelle?`, explanation, [evalLine(x0, y0), wl("Merke", "Den Funktionswert erhältst du, indem du für x die Stelle einsetzt.")]),
        hintRetry: plain(x0, sq0) },
      { ...step(`Berechne f(${t(x1)}).`, [head, text(`Intervall ${span}`), mathOf([`f(${tx(x1)})=`, num(y1)])], `Rechne wie bei ${t(x0)}: Welchen Wert hat der Term bei x = ${t(x1)}?`, explanation, [evalLine(x1, y1), wl("Merke", "Gleiche Rechnung wie bei der ersten Stelle – nur mit der anderen Zahl.")]),
        hintRetry: plain(x1, sq1) },
      step("Bestimme die mittlere Änderungsrate.", [head, text(`Intervall ${span}`), text(`(${t(y1)} − ${tp(y0)}) : (${t(x1)} − ${tp(x0)}) = `, num(q, { mistakes: [...qm, ...ratioM, ...sumM] }))], `Welcher Funktionswert gehört zum späteren Zeitpunkt ${t(x1)}? Ziehe den früheren davon ab.`, explanation, [quotLine, wl("Deutung", "Das ist die Steigung der Sekante durch die beiden Kurvenpunkte.")])
    ] };
  }
  return { context: "term2", steps: [
    step("Berechne die Funktionswerte an den Intervallgrenzen.", [head, text(`Intervall ${span}`), mathOf([`f(${tx(x0)})=`, num(y0, { mistakes: signMist(nm0, x0) }), `\\quad f(${tx(x1)})=`, num(y1, { mistakes: signMist(nm1, x1) })])],
      `Welchen Wert hat der Term bei x = ${t(x0)}? Rechne dann mit x = ${t(x1)} genauso.`, explanation, [evalLine(x0, y0), evalLine(x1, y1)]),
    { ...step("Bestimme die mittlere Änderungsrate.", [head, text(`Intervall ${span}`), mathOf([`\\frac{f(${tx(x1)})-f(${tx(x0)})}{${tx(x1)}-${txp(x0)}}=`, num(q, { mistakes: [...qm, ...ratioM, ...sumM] })])], `Ziehe die beiden Funktionswerte voneinander ab und teile durch ${t(dx)}.`, explanation, [quotLine, wl("Deutung", `Im Mittel ändert sich f in diesem Intervall um ${t(q)} je Einheit von x.`)]),
      hintRetry: `Bei x = ${t(x0)} ist f(x) = ${t(y0)}, bei x = ${t(x1)} ist f(x) = ${t(y1)}. Rechne zuerst ${t(y1)} − ${tp(y0)}.` },
  ] };
}

function diffqTerm3(rng: Rng): Draft {
  const isHyp = coin(rng);
  const r = retry(() => {
    if (isHyp) {
      const c = pick(rng, [1, 2, 3, 4, -1, -2, -3, -4]);
      const [a, b] = sample(rng, [1, 2, 4, 5, 8, 10], 2).sort((p, q) => p - q);
      const fn = hyperbola(c);
      if (c % 3 === 0 && false) return null;
      const q = Q(-c, a * b);
      if (q.d === 1) return null;
      return { fn, a, b, c, q, ya: c / a, yb: c / b, x0: a, x1: b };
    }
    const c = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
    const [p, pp] = sample(rng, [1, 2, 3, 4, 5, 6], 2).sort((u, v) => u - v);
    const q = Q(c, p + pp);
    if (q.d === 1) return null;
    return { fn: sqrtFn(c), a: p * p, b: pp * pp, c, q, ya: c * p, yb: c * pp, x0: p * p, x1: pp * pp };
  });
  const { fn, c, q, ya, yb, x0, x1 } = r;
  const dy = r6(yb - ya), dx = x1 - x0;
  const head: Content = { t: "math", tex: `f(x)=${fn.tex}` };
  const span = `[${x0}; ${x1}]`;
  const ga = gap(ya, { decimal: true, signed: true, mistakes: isHyp ? [mis(fr(x0 / c), "Setze die Stelle in den Term ein: c durch x, nicht x durch c.", "Du hast Zähler und Nenner vertauscht.", "diffq.kehrwert-wert", { tag: "Kehrwert", short: "c : x.", row: 0 })] : [mis(fr(c * x0), "Die Wurzel gehört dazu: √" + x0 + " ist nicht " + x0 + ".", "Du hast die Wurzel nicht gezogen.", "diffq.wurzel-vergessen", { tag: "Wurzel vergessen", short: "Erst die Wurzel ziehen.", row: 0 })] });
  const gb = gap(yb, { decimal: true, signed: true, mistakes: isHyp ? [mis(fr(x1 / c), "Setze die Stelle in den Term ein: c durch x, nicht x durch c.", "Du hast Zähler und Nenner vertauscht.", "diffq.kehrwert-wert", { tag: "Kehrwert", short: "c : x.", row: 0 })] : [mis(fr(c * x1), "Die Wurzel gehört dazu.", "Du hast die Wurzel nicht gezogen.", "diffq.wurzel-vergessen", { tag: "Wurzel vergessen", short: "Erst die Wurzel ziehen.", row: 0 })] });
  const explanation = `f(${x0}) = ${t(ya)}, f(${x1}) = ${t(yb)}. Mittlere Änderungsrate = (${t(yb)} − ${tp(ya)}) : (${x1} − ${x0}) = ${t(dy)} : ${dx} = ${qTxt(q)}.`;
    return { context: isHyp ? "term3: hyperbel" : "term3: wurzel", steps: [
    step("Berechne die Funktionswerte an den Intervallgrenzen.", [head, text(`Intervall ${span}`), mathOf([`f(${x0})=`, ga, `\\quad f(${x1})=`, gb])],
      isHyp ? `Setze ${t(x0)} für x in ${t(c)} : x ein. Was ergibt der Quotient?` : `Ziehe aus ${t(x0)} die Wurzel: Mit welcher Zahl multiplizierst du sie dann?`, explanation, [
        wl("f(a) berechnen", isHyp ? `f(${x0}) = ${t(c)} : ${x0} = ${t(ya)}.` : `f(${x0}) = ${t(c)} · √${x0} = ${t(c)} · ${Math.sqrt(x0)} = ${t(ya)}.`),
        wl("f(b) berechnen", isHyp ? `f(${x1}) = ${t(c)} : ${x1} = ${t(yb)}.` : `f(${x1}) = ${t(c)} · √${x1} = ${t(c)} · ${Math.sqrt(x1)} = ${t(yb)}.`),
      ]),
    step("Bestimme die mittlere Änderungsrate als Bruch.", [head, text(`Intervall ${span}`), mathOf([`\\frac{f(${x1})-f(${x0})}{${x1}-${x0}}=\\frac{${tx(yb)}-${txp(ya)}}{${x1}-${x0}}=`, { frac: q }])],
      `Bilde die Differenz der Funktionswerte und teile durch ${t(x1)} − ${t(x0)}. Kürze den Bruch.`, explanation, [
        wl("Zähler und Nenner", `Zähler: ${t(yb)} − ${tp(ya)} = ${t(dy)}. Nenner: ${x1} − ${x0} = ${dx}.`),
        wl("Bruch kürzen", `${t(dy)} : ${dx} ergibt den Bruch ${qTxt(q)} (gekürzt).`, `\\frac{${tx(dy)}}{${dx}}=\\frac{${q.n}}{${q.d}}`),
      ]),
  ] };
}

// diffq-sekante-zuordnen -----------------------------------------------------

interface Sec { x0: number; x1: number; y0: number; y1: number; m: number }
/** alle Sekanten zwischen Gitterpunkten mit Steigung in halben Schritten und |m| ≤ maxM */
function secantPool(fn: Fn, lo: number, hi: number, maxM = 3, maxY = 9): Sec[] {
  const out: Sec[] = [];
  for (let a = lo; a <= hi; a++) for (let b = a + 1; b <= Math.min(hi, a + 4); b++) {
    if (!onGrid(fn, a) || !onGrid(fn, b) || Math.abs(fn.f(a)) > maxY || Math.abs(fn.f(b)) > maxY) continue;
    const m = (fn.f(b) - fn.f(a)) / (b - a);
    if (!same(m * 2, Math.round(m * 2)) || Math.abs(m) > maxM) continue;
    out.push({ x0: a, x1: b, y0: r6(fn.f(a)), y1: r6(fn.f(b)), m: r6(m) });
  }
  return out;
}
const SEC_STYLE: { color: "coral" | "muted"; dashed?: boolean }[] = [{ color: "coral" }, { color: "muted" }, { color: "coral", dashed: true }, { color: "muted", dashed: true }];
const SEC_NAMES = ["s₁", "s₂", "s₃", "s₄"];
function secantCoord(fn: Fn, secs: Sec[], win: Window): Content {
  return coord(win, {
    graphs: [{ fn: fn.fn, label: "f" }, ...secs.map((s, i) => segmentGraph(s.m, s.x0, s.y0, [s.x0 - 0.4, s.x1 + 0.4], { label: SEC_NAMES[i], ...SEC_STYLE[i] }))],
    dots: secs.flatMap((s) => [[s.x0, s.y0], [s.x1, s.y1]] as Pt[]),
  });
}
function secFamily(rng: Rng): { fn: Fn; lo: number; hi: number } {
  if (coin(rng, 0.6)) { const p = randPara(rng, [0.5, -0.5, 1, -1, 0.25, -0.25]); return { fn: p.fn, lo: p.d - 6, hi: p.d + 6 }; }
  const c = randCub(rng, [0.25, -0.25, 0.5, -0.5]); return { fn: c.fn, lo: c.d - 6, hi: c.d + 6 };
}
const pickDistinct = (rng: Rng, pool: Sec[], n: number, minGap = 0.5): Sec[] | null => {
  for (let attempt = 0; attempt < 40; attempt++) {
    const chosen: Sec[] = [];
    for (const s of shuffle(rng, pool)) {
      if (!(same(s.m, 0) && same(s.y0, 0)) && chosen.every((c) => Math.abs(c.m - s.m) >= minGap - 1e-9 && c.x1 !== s.x1 && c.x1 !== s.x0 && c.x0 !== s.x1)) chosen.push(s);
      if (chosen.length === n) return chosen;
    }
  }
  return null;
};
const mWord = (m: number) => (m > 0 ? 0 : m < 0 ? 1 : 2);

function diffqSekanteZuordnen(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 2 : level === 2 ? 3 : 4;
  const { fn, secs, win } = retry(() => {
    const fam = secFamily(rng);
    const picked = pickDistinct(rng, secantPool(fam.fn, fam.lo, fam.hi), n, level === 1 ? 0.5 : level === 2 ? 1 : 0.5);
    if (!picked) return null;
    const w = windowOf(picked.flatMap((s) => [[s.x0, s.y0], [s.x1, s.y1]] as Pt[]), { pad: 2, maxSpan: 15 });
    return w ? { fn: fam.fn, secs: picked, win: w } : null;
  });
  const g = secantCoord(fn, secs, win);
  const mTxt = (m: number) => `m = ${t(m)}`;
  if (level === 1) {
    const [s1, s2] = secs;
    const bigger = s1.m > s2.m ? 0 : 1;
    const steeper = Math.abs(s1.m) > Math.abs(s2.m) ? 0 : Math.abs(s1.m) < Math.abs(s2.m) ? 1 : -1;
    const opts = ["s₁", "s₂", "beide gleich"];
    const choiceMist = [
      ...(steeper >= 0 && steeper !== bigger ? [{ option: steeper, message: s1.m < 0 && s2.m < 0 ? "Beide Sekanten fallen: Die weniger steile hat die größere Steigung." : "Achte auf das Vorzeichen: Eine fallende Sekante hat eine kleinere Steigung als eine steigende.", why: "Du hast die Sekante mit dem größeren Betrag gewählt. Bei negativen Steigungen ist die steilere Sekante die mit der kleineren Steigung.", tag: "Betrag statt Wert", short: "Fallend heißt: negative Steigung, also kleiner.", row: 1 }] : []),
      { option: 2, message: "Vergleiche, wie stark die beiden Sekanten nach oben oder unten verlaufen.", why: "Die beiden Sekanten haben verschiedene Steigungen.", tag: "gleich", short: "Verschiedene Steigungen.", row: 1 },
    ];
    const ask = randInt(rng, 0, 1), sk = secs[ask], word = mWord(sk.m);
    const selMist: SelectGap["mistakes"] = [0, 1, 2].filter((o) => o !== word).map((o) => ({ option: o, message: o === 2 ? "Waagerecht wäre die Sekante nur, wenn beide Punkte gleich hoch liegen." : "Geht die Sekante nach rechts nach oben, ist die Steigung positiv, nach unten negativ.", why: "Das Vorzeichen der Steigung zeigt die Richtung der Sekante nach rechts: hinauf positiv, hinab negativ.", tag: "Vorzeichen", short: "Hinauf positiv, hinab negativ.", row: 1 }));
    return { context: "sekante1", steps: [
      step("Welche Sekante hat die größere Steigung?", [g, { t: "choice", options: opts, answer: [bigger], mistakes: choiceMist }], `Vergleiche Sekante 1 und Sekante 2: ${s1.m < 0 && s2.m < 0 ? "Beide fallen. Welche fällt weniger steil? Bei negativen Zahlen ist die näher bei 0 die größere." : s1.m > 0 && s2.m > 0 ? "Beide steigen. Welche steigt stärker?" : "Verläuft jede von links nach rechts aufwärts, abwärts oder waagerecht? Welche hat dann die größere Steigung?"}`,
        `s₁ hat die Steigung ${t(s1.m)}, s₂ die Steigung ${t(s2.m)} – ${bigger === 0 ? "s₁" : "s₂"} hat die größere.`, [
          wl("Richtung lesen", `Ich gehe jede Sekante von links nach rechts entlang: s₁ ${s1.m > 0 ? "steigt" : s1.m < 0 ? "fällt" : "verläuft waagerecht"}, s₂ ${s2.m > 0 ? "steigt" : s2.m < 0 ? "fällt" : "verläuft waagerecht"}.`),
          wl("Vergleichen", `Die Steigungen sind ${t(s1.m)} und ${t(s2.m)}. Die größere Zahl gehört zu ${bigger === 0 ? "s₁" : "s₂"}.`),
        ]),
      step("Bestimme das Vorzeichen der Steigung.", [g, text(`Die Steigung der Sekante ${SEC_NAMES[ask]} ist `, sel(["positiv", "negativ", "null"], word, selMist))], `Geh Sekante ${ask + 1} von links nach rechts entlang: Wird sie dabei höher, tiefer oder bleibt sie gleich hoch?`,
        `${SEC_NAMES[ask]} hat die Steigung ${t(sk.m)}, also ist die Steigung ${["positiv", "negativ", "null"][word]}.`, [
          wl("Verlauf", `${SEC_NAMES[ask]} verläuft von links nach rechts ${sk.m > 0 ? "aufwärts" : sk.m < 0 ? "abwärts" : "waagerecht"}.`),
          wl("Vorzeichen", `Die Steigung ist ${["positiv", "negativ", "null"][word]}.`),
        ]),
    ] };
  }
  if (level === 2) {
    const order = secs.map((_, i) => i).sort((a, b) => secs[a].m - secs[b].m);
    const byAbs = secs.map((_, i) => i).sort((a, b) => Math.abs(secs[a].m) - Math.abs(secs[b].m));
    const rev = [...order].reverse();
    const key = (o: number[]) => o.join(",");
    const mist: { order: number[]; message: string; why: string; tag: string; short: string; row: number }[] = [];
    if (key(rev) !== key(order)) mist.push({ order: rev, message: "Genau andersherum: die kleinste Steigung kommt zuerst.", why: "Du hast mit der größten Steigung begonnen.", tag: "umgekehrt", short: "Kleinste Steigung zuerst.", row: 1 });
    if (key(byAbs) !== key(order) && key(byAbs) !== key(rev)) mist.push({ order: byAbs, message: "Denke an das Vorzeichen: Fallende Sekanten haben kleinere Steigung als steigende.", why: "Du hast nach der Steilheit ohne Vorzeichen geordnet.", tag: "Vorzeichen vergessen", short: "Erst negative, dann positive Steigungen.", row: 1 });
    const perm = retry(() => { const p = shuffle(rng, [0, 1, 2]); const ans = order.map((si) => p.indexOf(si)); return ans.every((v, i) => v === i) ? null : p; });
    const toPos = (o: number[]) => o.map((si) => perm.indexOf(si));
    const nNeg = perm.filter((si) => secs[si].m < 0).length;
    return { context: "sekante2", steps: [step("Ordne die Sekanten nach ihrer Steigung, die kleinste zuerst.", [g, { t: "sort", items: perm.map((si) => SEC_NAMES[si]), answer: toPos(order), direction: "kleinste Steigung zuerst", mistakes: mist.map((m) => ({ ...m, order: toPos(m.order) })) }],
      `${nNeg ? `${nNeg === 1 ? "Eine" : nNeg} der 3 Sekanten ${nNeg === 1 ? "fällt" : "fallen"}. Beginne mit der, die am stärksten fällt.` : "Keine der 3 Sekanten fällt: Beginne mit der waagerechten oder der flachsten steigenden."}`,
      `Steigungen: ${secs.map((s, i) => `${SEC_NAMES[i]}: ${t(s.m)}`).join(", ")}. Reihenfolge: ${order.map((i) => SEC_NAMES[i]).join(", ")}.`, [
        wl("Steigungen schätzen", `Ich schätze bei jeder Sekante, ob sie steigt oder fällt: ${secs.map((s, i) => `${SEC_NAMES[i]} ${s.m > 0 ? "steigt" : s.m < 0 ? "fällt" : "waagerecht"}`).join(", ")}.`),
        wl("Ordnen", `Zuerst die fallenden (stärkstes Fallen ganz vorn), dann waagerechte, dann steigende: ${order.map((i) => SEC_NAMES[i]).join(" < ")}.`),
      ])] };
  }
  // Stufe 3: Zahlen den Sekanten zuordnen (3 Werte, 4 Sekanten)
  const leftIdx = sample(rng, [0, 1, 2, 3], 3);
  const right = SEC_NAMES;
  const answer = leftIdx;
  const mist: { left: number; right: number; message: string; why: string; tag: string; short: string; row: number }[] = [];
  leftIdx.forEach((si, li) => {
    const other = secs.findIndex((s) => same(s.m, -secs[si].m));
    if (other >= 0 && !same(secs[si].m, 0)) mist.push({ left: li, right: other, message: "Geht die Sekante nach unten, ist m negativ.", why: `Der Betrag ${t(Math.abs(secs[si].m))} stimmt, das Vorzeichen nicht.`, tag: "Vorzeichen", short: "Hinauf positiv, hinab negativ.", row: 1 });
  });
  return { context: "sekante3", steps: [step("Ordne jeder Steigung die passende Sekante zu.", [g, { t: "match", left: leftIdx.map((i) => mTxt(secs[i].m)), right, answer, mistakes: mist }],
    `Prüfe zuerst das Vorzeichen: ${secs.filter((s) => s.m < 0).length} der 4 Sekanten fallen, ${secs.filter((s) => s.m > 0).length} steigen. Vergleiche dann die Beträge.`,
    `Steigungen: ${secs.map((s, i) => `${SEC_NAMES[i]}: ${t(s.m)}`).join(", ")}.`, [
      wl("Vorzeichen prüfen", "Erst sortiere ich nach hinauf (m > 0), waagerecht (m = 0) und hinab (m < 0)."),
      wl("Betrag prüfen", `Bei jeder Sekante zähle ich Δy : Δx: ${secs.map((s, i) => `${SEC_NAMES[i]} = ${t(s.y1 - s.y0)} : ${s.x1 - s.x0} = ${t(s.m)}`).join("; ")}.`),
    ])] };
}

// diffq-sachkontext ------------------------------------------------------------

const SUBJ: Record<string, string> = {
  sonnenblume: "die Höhe der Sonnenblume", becken: "der Wasserstand", temperatur: "die Temperatur", akku: "der Ladestand", tank: "der Füllstand",
  zug: "der zurückgelegte Weg", kerze: "die Höhe der Kerze", sparschwein: "das Guthaben",
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ratePer = (ctx: Ctx) => `${ctx.unit} pro ${ctx.per}`;

function meaningChoice(rng: Rng, ctx: Ctx, r: number): Content {
  const subj = SUBJ[ctx.key], a = t(Math.abs(r));
  const right = ctx.key === "zug" ? `Im Mittel legt der Zug ${a} km pro Stunde zurück.` : `${cap(subj)} nimmt im Mittel um ${a} ${ratePer(ctx)} ${r >= 0 ? "zu" : "ab"}.`;
  const w1 = `Am Ende des Zeitraums beträgt ${subj} im Mittel ${a} ${ctx.unit}.`;
  const w2 = `${cap(subj)} ändert sich in jedem Augenblick um genau ${a} ${ratePer(ctx)}.`;
  const w3 = `Es dauert im Mittel ${a} ${ctx.tUnit}, bis sich ${subj} verändert.`;
  const options = shuffle(rng, [right, w1, w2, w3]);
  const msg: Record<string, [string, string, string]> = {
    [w1]: ["Die Zahl sagt nicht, wie hoch der Wert am Ende ist, sondern wie stark er sich je Zeiteinheit ändert.", "Du hast die Rate mit einem Wert verwechselt: Der Quotient hat die Einheit „Einheit pro Zeit“, nicht nur die Einheit des Werts.", "wert-statt-rate"],
    [w2]: ["Die mittlere Rate sagt nichts darüber, wie schnell es in einem Augenblick ist.", "Die mittlere Änderungsrate ist ein Durchschnitt über den Zeitraum. In einzelnen Momenten kann die Änderung größer oder kleiner sein.", "mittel-statt-moment"],
    [w3]: ["Eine Rate ist „Änderung pro Zeiteinheit“ – keine Dauer.", "Du hast die Rate als Zeitangabe gelesen. Sie beschreibt aber, wie viel sich pro Zeiteinheit ändert.", "rate-als-dauer"],
  };
  return { t: "choice", options, answer: [options.indexOf(right)], mistakes: [w1, w2, w3].map((w) => ({ option: options.indexOf(w), message: msg[w][0], why: msg[w][1], tag: msg[w][2] === "wert-statt-rate" ? "Wert statt Rate" : msg[w][2] === "mittel-statt-moment" ? "Mittel oder Moment" : "Dauer statt Rate", code: "diffq." + msg[w][2], short: msg[w][0], row: 1 })) };
}

function diffqSachkontext(level: Level, rng: Rng): Draft {
  if (level === 3) return diffqSach3(rng);
  const wantNeg = level === 2 && rng() < 0.7;
  const pool = level === 1 || (level === 2 && !wantNeg) ? CTX.filter((c) => c.dir !== "down") : CTX.filter((c) => c.dir !== "up");
  const ctx = pick(rng, pool);
  const nCols = level === 1 ? 4 : 4;
  let times: number[], values: number[], i = 0, j = 0;
  retry(() => {
    times = pick(rng, level === 1 ? ctx.t1 : ctx.t2).slice(0, nCols);
    let v = randInt(rng, ctx.base[0], ctx.base[1]);
    values = [v];
    for (let s = 1; s < nCols; s++) { v += randInt(rng, ctx.inc[0], ctx.inc[1]); values.push(v); }
    if (values.some((x) => x < 0)) return null;
    const d = randInt(rng, 1, 3); i = randInt(rng, 0, nCols - 1 - d); j = i + d;
    const q = (values[j] - values[i]) / (times[j] - times[i]);
    if (!decimals(q, 2) || same(q, 0) || (level === 1 && q <= 0) || (level === 2 && (wantNeg ? q >= 0 : q <= 0))) return null;
    return true;
  });
  const dy = values![j] - values![i], dt = times![j] - times![i], q = r6(dy / dt);
  const span = ctx.span(times![i], times![j]);
  const table = valueTable(ctx, times!, values!);
  const vi = values![i], vj = values![j], ti = times![i], tj = times![j];
  const explanation = `(${t(vj)} − ${tp(vi)}) : (${t(tj)} − ${tp(ti)}) = ${t(dy)} : ${t(dt)} = ${t(q)} ${ratePer(ctx)}.`;
  const calcLine = wl("Mittlere Änderungsrate berechnen", `Wertänderung durch Zeitspanne: ${t(dy)} : ${t(dt)} = ${t(q)}. Die Einheit ist ${ratePer(ctx)}.`, `\\frac{${tx(vj)}-${txp(vi)}}{${tx(tj)}-${txp(ti)}}=${tx(q)}`);
  const qm = quotMistakes(dy, dt, vj, tj);
  if (level === 1) {
    return { context: "sach1: " + ctx.key, steps: [
      { ...step(`Bestimme die mittlere Änderung ${span}.`, [table, text("Mittlere Änderungsrate: ", num(q, { unit: ratePer(ctx), mistakes: qm }))], `Welche Werte stehen bei ${t(ti)} und ${t(tj)} in der Tabelle? Wie groß ist die Änderung je ${ctx.per}?`, explanation, [calcLine, wl("Einheit", `Der Wert wird in ${ctx.unit} gemessen, die Zeit in ${ctx.tUnit}: Die Rate hat die Einheit ${ratePer(ctx)}.`)]),
        hintRetry: `Bei ${t(ti)} steht ${t(vi)} ${ctx.unit}, bei ${t(tj)} steht ${t(vj)} ${ctx.unit}. Bilde daraus die Wertänderung und die Zeitspanne.` },
      step("Was bedeutet das Ergebnis?", [table, text(`Ergebnis: ${t(q)} ${ratePer(ctx)}`), meaningChoice(rng, ctx, q)], `Achte auf die Einheit ${ratePer(ctx)} und vergleiche damit die vier Sätze.`, `Die Zahl ist eine mittlere Änderung je ${ctx.per} im gefragten Zeitraum.`, [
        wl("Bedeutung", "Die mittlere Änderungsrate gibt an, um wie viel sich der Wert im Durchschnitt je Zeiteinheit verändert."),
        wl("Abgrenzen", "Sie ist weder der Wert am Ende noch eine Dauer, und sie muss nicht in jedem Augenblick gelten."),
      ]),
    ] };
  }
  const subj = SUBJ[ctx.key];
  const neg = q < 0;
  const dir: SelectGap = { gap: "select", options: ["nimmt zu", "nimmt ab"], answer: neg ? 1 : 0, mistakes: [{ option: neg ? 0 : 1, message: "Ist der Wert am Ende größer oder kleiner als am Anfang?", why: neg ? "Die Wertänderung ist negativ: Der Wert ist am Ende kleiner als am Anfang." : "Die Wertänderung ist positiv: Der Wert ist am Ende größer als am Anfang.", tag: "Richtung", short: neg ? "Negative Rate: der Wert nimmt ab." : "Positive Rate: der Wert nimmt zu.", row: 1 }] };
  return { context: "sach2: " + ctx.key, steps: [
    { ...step(`Bestimme die mittlere Änderungsrate ${span}.`, [table, text("Mittlere Änderungsrate: ", num(q, { unit: ratePer(ctx), mistakes: qm }))], `Welche Werte stehen bei ${t(ti)} und ${t(tj)}? Ziehe den früheren vom späteren ab.`, explanation, [calcLine, wl("Vorzeichen", `Der Wert ${vj < vi ? "sinkt" : "steigt"} von ${t(vi)} auf ${t(vj)}, also ist die Rate ${vj < vi ? "negativ" : "positiv"}.`)]),
      hintRetry: `Bei ${t(ti)} steht ${t(vi)} ${ctx.unit}, bei ${t(tj)} steht ${t(vj)} ${ctx.unit}. Daraus bildest du Wertänderung und Zeitspanne.` },
    step("Deute die Rate in einem Satz.", [table, text(`Mittlere Änderung: ${cap(subj)} `, dir, " um ", num(Math.abs(q), { mistakes: [mis(-q, "Hier steht schon „nimmt zu/ab“. Gib den Betrag an.", "Nach „nimmt zu“ bzw. „nimmt ab“ wird nur die Größe der Änderung genannt – das Vorzeichen steckt im Wort.", "diffq.doppelt-negativ", { tag: "Vorzeichen doppelt", short: "„ab“ zeigt das Minus schon an.", row: 1 })] }), ` ${ratePer(ctx)}.`)],
      `Vergleiche den Wert bei ${t(ti)} ${ctx.tUnit} mit dem bei ${t(tj)} ${ctx.tUnit}: Welcher ist größer? Was heißt das für zu oder ab?`, `${cap(subj)} nimmt im Mittel um ${t(Math.abs(q))} ${ratePer(ctx)} ${neg ? "ab" : "zu"}.`, [
        wl("Richtung", `Die Rate ${t(q)} ist ${neg ? "negativ: " + subj + " nimmt ab" : "positiv: " + subj + " nimmt zu"}.`), wl("Betrag", `Um wie viel: |${t(q)}| = ${t(Math.abs(q))} ${ratePer(ctx)}.`),
      ]),
  ] };
}

function diffqSach3(rng: Rng): Draft {
  const ctx = pick(rng, CTX.filter((c) => c.dir !== "down"));
  let times: number[], values: number[], r1 = 0, r2 = 0, rg = 0;
  retry(() => {
    const tl = pick(rng, ctx.t2);
    const k1 = randInt(rng, 1, 2), k2 = randInt(rng, k1 + 1, 4);
    times = [tl[0], tl[k1], tl[k2]];
    const v0 = randInt(rng, ctx.base[0], ctx.base[1]);
    values = [v0, v0 + randInt(rng, ctx.inc[0], ctx.inc[1]) * (k1 + 1), 0];
    values[2] = values[1] + randInt(rng, ctx.inc[0], ctx.inc[1]) * (k2 - k1);
    r1 = (values[1] - values[0]) / (times[1] - times[0]); r2 = (values[2] - values[1]) / (times[2] - times[1]); rg = (values[2] - values[0]) / (times[2] - times[0]);
    if (![r1, r2, rg].every((x) => decimals(x, 2)) || Math.abs(r1 - r2) < 0.25 || values.some((x) => x < 0)) return null;
    return true;
  });
  [r1, r2, rg] = [r6(r1), r6(r2), r6(rg)];
  const table: Content = valueTable(ctx, times!, values!);
  const right = "Sie ist der Durchschnitt über beide Abschnitte zusammen.";
  const wrongs = ["Sie gilt genau so in jedem der beiden Abschnitte einzeln.", "Sie ist der Durchschnitt der Werte am Ende des Zeitraums.", "Sie ist die größere der beiden Raten der beiden Abschnitte."];
  const options = shuffle(rng, [right, ...wrongs]);
  const cm = (w: string, message: string, why: string, tag: string) => ({ option: options.indexOf(w), message, why, tag, short: message, row: 1 });
  const span1 = ctx.span(times![0], times![1]), span2 = ctx.span(times![1], times![2]);
  const explanation = `Abschnitt 1: ${t(values![1] - values![0])} : ${t(times![1] - times![0])} = ${t(r1)}. Abschnitt 2: ${t(values![2] - values![1])} : ${t(times![2] - times![1])} = ${t(r2)}. Gesamt: ${t(rg)} – ein Durchschnitt zwischen beiden.`;
  const mg = () => mis(rg, "Das ist die Rate über den gesamten Zeitraum. Gefragt ist hier nur ein Abschnitt.", "Du hast über beide Abschnitte zusammen gerechnet.", "diffq.gesamt-statt-abschnitt", { tag: "Gesamtzeitraum", short: "Nur den einen Abschnitt betrachten.", row: 0 });
  return { context: "sach3: " + ctx.key, steps: [
    { ...step("Bestimme die mittleren Änderungsraten der beiden Abschnitte.", [table, text(`${cap(span1)}: `, num(r1, { unit: ratePer(ctx), mistakes: [mg(), ...quotMistakes(values![1] - values![0], times![1] - times![0], values![1], times![1]).slice(0, 1)] }), `   ${cap(span2)}: `, num(r2, { unit: ratePer(ctx), mistakes: [mg(), ...quotMistakes(values![2] - values![1], times![2] - times![1], values![2], times![2]).slice(0, 1)] }))],
      `${cap(span1)} und ${span2}: Welche Rate gehört zu welchem Abschnitt?`, explanation, [
        wl("Abschnitt 1", `${t(values![1])} − ${t(values![0])} = ${t(values![1] - values![0])}; ${t(times![1])} − ${t(times![0])} = ${t(times![1] - times![0])}; Rate ${t(r1)}.`),
        wl("Abschnitt 2", `${t(values![2])} − ${t(values![1])} = ${t(values![2] - values![1])}; ${t(times![2])} − ${t(times![1])} = ${t(times![2] - times![1])}; Rate ${t(r2)}.`),
      ]),
      hintRetry: `Abschnitt 1: ${t(values![0])} und ${t(values![1])} ${ctx.unit}; Abschnitt 2: ${t(values![1])} und ${t(values![2])} ${ctx.unit}. Bilde in beiden Abschnitten Ende minus Anfang.` },
    step("Wähle die richtige Deutung.", [table, text(`Die mittlere Änderungsrate über den ganzen Zeitraum beträgt ${t(rg)} ${ratePer(ctx)}. Was sagt das?`), { t: "choice", options, answer: [options.indexOf(right)], mistakes: [
      cm(wrongs[0], "Vergleiche mit den beiden Raten der Abschnitte: Sie sind verschieden.", "Die Rate über den Gesamtzeitraum gilt nur im Durchschnitt, nicht in jedem Abschnitt.", "Durchschnitt als überall gültig"),
      cm(wrongs[1], "Eine Rate gibt keinen Wert an, sondern eine Änderung je Zeiteinheit.", "Du hast die Rate mit einem Wert verwechselt.", "Rate als Wert"),
      cm(wrongs[2], "Vergleiche ihren Wert mit den beiden Raten: Liegt er darüber?", "Ein Durchschnitt liegt zwischen den beiden Einzelraten, er ist nicht die größte.", "Durchschnitt als Maximum"),
    ] }],
      `Vergleiche die beiden Raten der Abschnitte mit ${t(rg)}: Ist die Gesamtrate größer als beide, kleiner als beide oder liegt sie dazwischen?`, "Die Gesamtrate ist ein Durchschnitt: Sie liegt zwischen den Raten der Abschnitte und beschreibt keinen einzelnen Abschnitt genau.", [
        wl("Vergleichen", `Die Raten der Abschnitte sind ${t(r1)} und ${t(r2)}; die Gesamtrate ${t(rg)} liegt dazwischen.`),
        wl("Deuten", "Die Gesamtrate ist ein Durchschnitt über den ganzen Zeitraum. Sie sagt nichts über einzelne Abschnitte."),
      ]),
  ] };
}


// ===========================================================================
// 4.2 Ableitung – lokale Änderungsrate


// ableitung-sekanten-naeherung --------------------------------------------------

function sekantenNaeherung(level: Level, rng: Rng): Draft {
  let poly: number[];
  const x0 = retry(() => pick(rng, level === 1 ? [-2, -1, 1, 2, 3] : [-2, -1, 1, 2, 3, 0]));
  const fam = randInt(rng, 0, level === 1 ? 0 : 4);
  if (level === 1) { const a = pick(rng, [1, 2, 3, -1]), c = pick(rng, [0, 0, 1, 2, -1, 3, -2]); poly = [c, 0, a]; }
  else if (fam === 0) poly = [0, 0, 1];
  else if (fam === 1) poly = [0, 0, pick(rng, [0.5, 2, 3, -1])];
  else if (fam === 2) poly = [0, 0, 0, 1];
  else if (fam === 3) poly = [0, pick(rng, [-3, -2, -1, 1, 2, 3]), 1];
  else poly = [pick(rng, [-2, -1, 0, 1, 2]), pick(rng, [-2, -1, 1, 2]), pick(rng, [0.5, 1, 2])];
  const f = fromPoly(poly);
  const fx0 = r6(f.f(x0)), lim = r6(f.d(x0));
  const q = (h: number) => r6((f.f(x0 + h) - f.f(x0)) / h);
  const head: Content = { t: "math", tex: `f(x)=${f.tex}` };
  const hTxt = (h: number) => t(h);
  const rowMath = (h: number) => `\\frac{f(${tx(x0)}+${txp(h)})-f(${tx(x0)})}{${tx(h)}}`;
  const workedQ = (hs: number[]): WL[] => [
    wl("Wert an der Stelle x₀ + h", `Ich setze x₀ + h = ${t(x0)} + ${tp(hs[0])} = ${t(x0 + hs[0])} in den Term ein: f(${t(x0 + hs[0])}) = ${t(f.f(x0 + hs[0]))}.`),
    wl("Differenzenquotient bilden", `(f(x₀ + h) − f(x₀)) : h = (${t(f.f(x0 + hs[0]))} − ${tp(fx0)}) : ${tp(hs[0])} = ${t(q(hs[0]))}.`, `${rowMath(hs[0])}=${tx(q(hs[0]))}`),
  ];
  const limMist = (last: number, mid?: number): Mistake[] => [
    mis(last, "Gefragt ist der Wert, dem die Steigungen zustreben – nicht der letzte Tabelleneintrag.", "Die Steigungen kommen der gesuchten Zahl immer näher, erreichen sie aber in der Tabelle nicht. Überlege, welche Zahl bei noch kleinerem h herauskommt.", "naeherung.letzter-eintrag", { tag: "letzter Tabellenwert", short: "Die Zahl, der die Werte zustreben.", row: 1 }),
    ...(mid !== undefined ? [mis(mid, "Auch dieser Tabellenwert ist noch nicht der Wert, dem die Steigungen zustreben.", "Die Werte der Tabelle sind Näherungen. Gesucht ist die Zahl, der sie sich nähern.", "naeherung.tabellenwert", { tag: "Tabellenwert", short: "Die Zahl, der die Werte zustreben.", row: 1 })] : []),
  ];
  const limLines = (hs: number[]): WL[] => [
    wl("Tabelle betrachten", `Mit kleiner werdendem |h| ändern sich die Steigungen kaum noch: ${hs.map((h) => t(q(h))).join("; ")}.`),
    wl("Grenzwert erkennen", `Die Werte streben gegen ${t(lim)}. Das ist die Steigung der Tangente an der Stelle x₀ = ${t(x0)}.`),
  ];
  const limGap = (hs: number[]) => num(lim, { decimal: true, signed: true, mistakes: limMist(q(hs[hs.length - 1]), q(hs[0])) });
  const explanation = `Mit kleiner werdendem h nähern sich die Steigungen dem Wert ${t(lim)}.`;
  if (level === 1) {
    const hs = [1, 0.1, 0.01];
    const row = (cells: Inline[][]): Inline[][] => cells;
    const table: Content = { t: "table", head: [["h"], ...hs.map((h) => [hTxt(h)])], rows: [
      [["f(x₀ + h)"], ...hs.map((h) => [t(f.f(x0 + h))])],
      row([["Differenzenquotient"], ...hs.map((h) => [num(q(h), { decimal: true, signed: true, mistakes: [
        mis(r6(f.f(x0 + h) / h), "Erst f(x₀) abziehen, dann durch h teilen.", "Du hast f(x₀ + h) durch h geteilt, ohne f(x₀) abzuziehen.", "naeherung.differenz-vergessen", { tag: "f(x₀) vergessen", short: "Erst f(x₀) abziehen.", row: 1 }),
        ...(x0 !== 0 ? [mis(r6((f.f(x0 + h) - f.f(x0)) / x0), "Geteilt wird durch h – nicht durch x₀.", "Du hast durch die Stelle x₀ geteilt. Im Nenner steht der Abstand h der beiden Stellen.", "naeherung.durch-x0", { tag: "durch x₀ geteilt", short: "Durch h teilen.", row: 1 })] : []),
      ] }) as Inline])]),
    ] };
    const intro = text(`Stelle x₀ = ${t(x0)}, f(${t(x0)}) = ${t(fx0)}`);
    return { context: "naeherung1", steps: [
      { ...step("Berechne die Steigungen der Sekanten.", [head, intro, table], `Beide Funktionswerte stehen schon da: f(x₀) = ${t(fx0)} und in der Spalte h = 1 der Wert ${t(f.f(x0 + 1))}. Wie bekommst du daraus die Steigung der Sekante?`, explanation, workedQ(hs)),
        hintRetry: `Rechne in der Spalte h = 1: (${t(f.f(x0 + 1))} − ${tp(fx0)}) : 1. Bei den anderen Spalten teilst du durch das jeweilige h.` },
      step("Welchem Wert nähern sich die Steigungen?", [head, text(`Die Steigungen ${hs.map((h) => t(q(h))).join("; ")} nähern sich dem Wert `, limGap(hs), "."), ], `Was passiert mit den Steigungen, wenn h von ${t(hs[0])} auf ${t(hs[hs.length - 1])} kleiner wird?`, explanation, limLines(hs)),
    ] };
  }
  if (level === 2) {
    const hs = [0.1, 0.01, -0.1, -0.01];
    const table: Content = { t: "table", head: [["h"], ...hs.map((h) => [hTxt(h)])], rows: [[["Differenzenquotient"], ...hs.map((h) => [num(q(h), { decimal: true, signed: true, mistakes: [
      mis(r6(f.f(x0 + h) / h), "Erst f(x₀) abziehen, dann durch h teilen.", "Du hast f(x₀ + h) durch h geteilt, ohne f(x₀) abzuziehen.", "naeherung.differenz-vergessen", { tag: "f(x₀) vergessen", short: "Erst f(x₀) abziehen.", row: 1 }),
      ...(x0 !== 0 ? [mis(r6((f.f(x0 + h) - f.f(x0)) / x0), "Geteilt wird durch h – nicht durch x₀.", "Du hast durch die Stelle x₀ geteilt.", "naeherung.durch-x0", { tag: "durch x₀ geteilt", short: "Durch h teilen.", row: 1 })] : []),
    ] }) as Inline])]] };
    return { context: "naeherung2", steps: [
      step("Berechne die Steigungen der Sekanten.", [head, text(`Stelle x₀ = ${t(x0)}, f(${t(x0)}) = ${t(fx0)}`), table], `Beginne mit h = 0,1: Welchen Wert hat f(${t(x0)} + 0,1)? Rechne dann mit h = −0,1.`, explanation, workedQ([hs[0]])),
      step("Welchem Wert nähern sich die Steigungen?", [head, text("Die Steigungen nähern sich dem Wert ", limGap([0.1, 0.01, -0.1, -0.01]), "."), text(`Zur Kontrolle: ${hs.map((h) => t(q(h))).join("; ")}`)], `Streben die Steigungen an x₀ = ${t(x0)} bei h nahe 0 von beiden Seiten derselben Zahl zu?`, explanation, limLines(hs)),
    ] };
  }
  // Stufe 3: Tabelle vorgegeben
  const right = coin(rng);
  const hsR = [0.1, 0.01, 0.001], hsL = [-0.1, -0.01, -0.001];
  const table: Content = { t: "table", head: [["h"], ...[...hsR, ...hsL].map((h) => [hTxt(h)])], rows: [[["Differenzenquotient"], ...[...hsR, ...hsL].map((h) => [t(q(h))])]] };
  const sideH = right ? 0.001 : -0.001;
  const above = q(sideH) > lim;
  const opts = ["von oben", "von unten", "abwechselnd von beiden Seiten"];
  const s2: SelectGap = { gap: "select", options: opts, answer: above ? 0 : 1, mistakes: [
    { option: above ? 1 : 0, message: "Vergleiche die Werte mit dem Grenzwert: Liegen sie darüber oder darunter?", why: "Die Werte liegen auf der anderen Seite des Grenzwerts, als du gewählt hast.", tag: "falsche Seite", short: "Werte mit dem Grenzwert vergleichen.", row: 1 },
    { option: 2, message: "Schau nur auf die Reihe für " + (right ? "h > 0" : "h < 0") + ": Liegen alle Werte auf derselben Seite?", why: "In dieser Reihe liegen alle Werte auf derselben Seite des Grenzwerts.", tag: "abwechselnd", short: "Alle Werte liegen auf einer Seite.", row: 1 },
  ] };
  return { context: "naeherung3", steps: [
    step("Schätze den Wert, dem sich die Steigungen nähern.", [head, text(`Stelle x₀ = ${t(x0)}`), table, text("Grenzwert: ", limGap([...hsR, ...hsL].slice(0, 3)))], `Vergleiche an x₀ = ${t(x0)} die Steigungen für h = 0,01 und h = 0,001: Welche Zahl wird immer genauer getroffen?`, explanation, limLines([...hsR, ...hsL])),
    step("Beurteile, von welcher Seite sich die Werte nähern.", [head, table, text(`Für ${right ? "h > 0" : "h < 0"} nähern sich die Steigungen dem Grenzwert `, s2, " an.")], `Vergleiche für h = ${right ? "0,001" : "−0,001"} die Steigung mit dem Grenzwert aus dem letzten Schritt.`,
      `Für ${right ? "h > 0" : "h < 0"} liegen die Werte ${above ? "über" : "unter"} ${t(lim)}: ${opts[above ? 0 : 1]}.`, [
        wl("Werte vergleichen", `Die Werte ${(right ? hsR : hsL).map((h) => t(q(h))).join("; ")} sind alle ${above ? "größer" : "kleiner"} als ${t(lim)}.`),
        wl("Beurteilen", `Sie nähern sich dem Grenzwert also ${above ? "von oben" : "von unten"}.`),
      ]),
  ] };
}

// Tangente: gemeinsame Bausteine ------------------------------------------------

type CurveKind = "para" | "cub" | "wave";
interface Curve { fn: Fn; d: number; kind: CurveKind }
function randCurve(rng: Rng, kinds: CurveKind[], as?: number[]): Curve {
  const kind = pick(rng, kinds);
  if (kind === "para") { const p = randPara(rng, as); return { fn: p.fn, d: p.d, kind }; }
  if (kind === "cub") { const c = randCub(rng, [0.25, -0.25, 0.5, -0.5, 1, -1]); return { fn: c.fn, d: c.d, kind }; }
  const w = randWave(rng); return { fn: w.fn, d: w.d, kind };
}
const isQuarter = (v: number) => same(v * 4, Math.round(v * 4));
interface TanCase { c: Curve; x0: number; y0: number; m: number; win: Window }
function tangentCase(rng: Rng, o: { kinds: CurveKind[]; as?: number[]; mOk: (m: number) => boolean; yLim?: number; span?: number; ext?: number }): TanCase {
  return retry(() => {
    const c = randCurve(rng, o.kinds, o.as);
    const x0 = randInt(rng, c.d - 3, c.d + 3), y0 = c.fn.f(x0);
    if (!onGrid(c.fn, x0) || Math.abs(y0) > (o.yLim ?? 7)) return null;
    const m = r6(c.fn.d(x0));
    if (!o.mOk(m)) return null;
    const e = o.ext ?? 2;
    const win = windowOf([[x0, y0], [x0 - e, y0 - e * m], [x0 + e, y0 + e * m], ...(c.kind === "para" ? [[c.d, c.fn.f(c.d)] as Pt] : [])], { pad: 1, maxSpan: o.span ?? 14 });
    return win ? { c, x0, y0: r6(y0), m, win } : null;
  });
}
/** Fehlerwerte bei „Steigung ablesen“: Stelle statt Steigung, Sekantensteigung links/rechts, falsches Vorzeichen */
function slopeMistakes(fn: Fn, x0: number, m: number): Mistake[] {
  const out: Mistake[] = [];
  if (!same(x0, m)) out.push(mis(x0, "Du hast die Stelle genannt. Gesucht ist die Steigung der Tangente.", "Die Zahl x₀ sagt, wo der Berührpunkt liegt, nicht wie steil die Tangente dort ist.", "tangente.stelle-statt-steigung", { tag: "Stelle statt Steigung", short: "Die Steigung der Tangente ablesen.", row: 1 }));
  for (const h of [1, -1]) {
    const sm = r6((fn.f(x0 + h) - fn.f(x0)) / h);
    if (!same(sm, m) && decimals(sm, 2)) out.push(mis(sm, "Das ist die Steigung der Sekante zwischen zwei Kurvenpunkten, nicht die der Tangente in P.", "Du hast zwei benachbarte Kurvenpunkte verbunden. Die Tangente berührt den Graphen nur im Punkt P.", "tangente.sekante", { tag: "Sekante statt Tangente", short: "Die Tangente berührt nur in P.", row: 1 }));
  }
  if (!same(m, 0)) out.push(mis(-m, "Steigt die Tangente nach rechts oder fällt sie? Prüfe das Vorzeichen.", "Bei einer fallenden Tangente ist die Steigung negativ.", "tangente.vorzeichen", { tag: "Vorzeichen", short: "Fallend heißt negative Steigung.", row: 1 }));
  return out;
}
const fPrimeTex = (x0: number) => `f'(${tx(x0)})`;

// ableitung-tangente-ablesen -----------------------------------------------------

function tangenteAblesen(level: Level, rng: Rng): Draft {
  const tc = tangentCase(rng, level === 1
    ? { kinds: ["para", "para", "cub"], as: [0.5, -0.5, 1, -1], mOk: (m) => isWhole(m) && m !== 0 && Math.abs(m) <= 3 }
    : level === 2
      ? { kinds: ["para", "cub", "wave"], as: [0.25, -0.25, 0.5, -0.5, 1, -1], mOk: (m) => isQuarter(m) && Math.abs(m) <= 3 && (!isWhole(m) || rng() < 0.6) && (m !== 0 || rng() < 0.3), ext: 4, span: 16 }
      : { kinds: ["para", "cub"], as: [0.25, -0.25, 0.5, -0.5, 1, -1], mOk: (m) => isQuarter(m) && !isWhole(m) || (isWhole(m) && Math.abs(m) >= 1 && rng() < 0.3), yLim: 6 });
  const { c, x0, y0, m, win } = tc;
  const f = c.fn;
  const P0: Pt = [x0, y0];
  const tangent = segmentGraph(m, x0, y0, [x0 - (level === 2 ? 4 : 3), x0 + (level === 2 ? 4 : 3)], { color: "coral" });
  const graph = { fn: f.fn, label: "f" };
  const fp = `f′(${t(x0)})`;
  const explanation = `Die Tangente in P(${t(x0)} | ${t(y0)}) hat die Steigung ${t(m)}, also ist ${fp} = ${t(m)}.`;
  const mm = level === 3 ? slopeMistakes(f, x0, m).filter((q) => q.code !== "tangente.sekante" || Math.abs(q.value - m) <= 0.75) : slopeMistakes(f, x0, m);
  if (level === 1) {
    const s = pick(rng, [0, 1]), dx = pick(rng, [1, 2]);
    const start: Pt = [x0 - s, r6(y0 - s * m)], dy = r6(dx * m);
    const mkC = (labels: boolean) => coord(win, { graphs: [graph, tangent], points: [{ at: P0, label: "P" }], slopes: [{ at: start, dx, dy, ...(labels ? { dxLabel: num(dx, { mistakes: [mis(dy, "Δx ist die waagerechte Strecke.", "Du hast die senkrechte Strecke eingetragen.", "tangente.dx-dy", { tag: "vertauscht", short: "Erst waagerecht.", row: 1 })] }), dyLabel: num(dy, { mistakes: [mis(dx, "Δy ist die senkrechte Änderung – mit Vorzeichen.", "Du hast die waagerechte Strecke eingetragen.", "tangente.dx-dy", { tag: "vertauscht", short: "Δy ist senkrecht.", row: 1 }), ...(dy !== 0 ? [mis(-dy, "Geht die Tangente nach unten, ist Δy negativ.", "Bei Δy zählt die Richtung.", "tangente.dy-vorzeichen", { tag: "Vorzeichen", short: "Nach unten ist Δy negativ.", row: 1 })] : [])] }) } : { dxLabel: String(dx), dyLabel: t(dy) }) }] });
    return { context: "tangente-ablesen1", steps: [
      step("Lies das Steigungsdreieck an der Tangente ab.", [mkC(true)], `Vom linken Eckpunkt des eingezeichneten Dreiecks bei x = ${t(start[0])} aus: Wie viele Schritte nach rechts und nach oben oder unten?`, explanation, [
        wl("Dreieck lesen", `Vom Startpunkt (${t(start[0])} | ${t(start[1])}) gehe ich ${dx} nach rechts und dann ${t(dy)} ${dy >= 0 ? "nach oben" : "nach unten"}.`),
        wl("Ergebnis", `Δx = ${dx} und Δy = ${t(dy)}.`),
      ], [coord(win, { graphs: [graph, tangent], points: [{ at: P0, label: "P" }], slopes: [{ at: start, dx, dy }] })]),
      { ...step(`Bestimme ${fp}.`, [mkC(false), mathOf([`${fPrimeTex(x0)}=`, num(m, { mistakes: mm })])], `Für die Steigung bei x = ${t(x0)}: Teile den Höhenunterschied durch die Schrittzahl nach rechts.`, explanation, [
        wl("Steigung berechnen", `Δy : Δx = ${t(dy)} : ${dx} = ${t(m)}.`, `m=\\frac{${tx(dy)}}{${dx}}=${tx(m)}`),
        wl("Deuten", `Die Steigung der Tangente im Punkt P ist die Ableitung: ${fp} = ${t(m)}.`),
      ]),
        hintRetry: `Das Dreieck zeigt ${dx} ${dx === 1 ? "Schritt" : "Schritte"} nach rechts und ${t(Math.abs(dy))} ${dy >= 0 ? "nach oben" : "nach unten"}.` },
    ] };
  }
  if (level === 2) {
    return { context: "tangente-ablesen2", steps: [{ ...step(`Bestimme ${fp}.`, [coord(win, { graphs: [graph, tangent], points: [{ at: P0, label: "P" }] }), mathOf([`${fPrimeTex(x0)}=`, num(m, { mistakes: mm })])],
      `Nimm P bei x = ${t(x0)} und einen zweiten Gitterpunkt auf der Tangente: Wie weit liegen beide waagerecht und senkrecht auseinander?`, explanation, [
        wl("Zwei Punkte auf der Tangente", `Ich lese zwei Gitterpunkte ab: P(${t(x0)} | ${t(y0)}) und Q(${t(x0 + 4)} | ${t(r6(y0 + 4 * m))}). Von P nach Q geht es 4 nach rechts und ${m === 0 ? "keinen Schritt nach oben oder unten" : `${t(Math.abs(r6(4 * m)))} nach ${m > 0 ? "oben" : "unten"}`}.`),
        wl("Steigung", `Senkrechte Änderung geteilt durch waagerechte Änderung: ${t(r6(4 * m))} : 4 = ${t(m)}.`),
        wl("Ableitung", `${fp} = ${t(m)}${same(m, 0) ? " – die Tangente ist waagerecht." : "."}`),
      ]),
      hintRetry: `Der zweite Gitterpunkt liegt bei x = ${t(x0 + 4)}. Lies dort den Wert auf der Tangente ab und bilde die Differenz zu P.` }] };
  }
  const secL = segmentGraph(r6(f.f(x0) - f.f(x0 - 1)), x0, y0, [x0 - 2, x0 + 2], { dashed: true, color: "muted" });
  const secR = segmentGraph(r6(f.f(x0 + 1) - f.f(x0)), x0, y0, [x0 - 2, x0 + 2], { dashed: true, color: "muted" });
  return { context: "tangente-ablesen3", steps: [step(`Schätze ${fp}.`, [coord(win, { graphs: [graph], points: [{ at: P0, label: "P" }] }), mathOf([`${fPrimeTex(x0)}\\approx`, num(m, { tolerance: 0.25, mistakes: mm })])],
    `Lege eine Gerade so an P bei x = ${t(x0)}, dass sie den Graphen nur berührt. Wie steil ist sie?`, `Die Tangente in P hat die Steigung ${t(m)}. Werte zwischen ${t(m - 0.25)} und ${t(m + 0.25)} gelten.`, [
      wl("Tangente vorstellen", "Ich lege gedanklich eine Gerade an den Graphen, die ihn im Punkt P nur berührt."),
      wl("Steigung schätzen", `Die Gerade steigt bzw. fällt um etwa ${t(m)} je Schritt nach rechts.`),
      wl("Ableitung", `${fp} ≈ ${t(m)}.`),
    ], [coord(win, { graphs: [graph, secL, secR], points: [{ at: P0, label: "P" }] })])] };
}

// ableitung-tangente-zeichnen ----------------------------------------------------

function cardLine(win: Window, fn: Fn, x0: number, y0: number, line: { m: number; x: number; y: number }, pts: Pt[] = []): Content {
  return coord(win, { graphs: [{ fn: fn.fn }, { fn: lineFn(line.m, line.x, line.y), color: "coral" }], points: [{ at: [x0, y0], label: "P" }], ...(pts.length ? { dots: pts } : {}) });
}

function tangenteZeichnen(level: Level, rng: Rng): Draft {
  let c: Curve, x0: number, y0: number, m: number, win: Window;
  if (level === 3) {
    ({ c, x0, y0, m, win } = retry(() => {
      const hyper = coin(rng);
      let fn: Fn, xx: number;
      if (hyper) { const cc = pick(rng, [1, 2, 3, 4, 6, 8, 9, 12, 16, 18, -1, -2, -3, -4, -6, -8, -9, -12, -16, -18]); fn = hyperbola(cc); xx = pick(rng, [1, 2, 3, 4, 6, 8, -1, -2, -3, -4, -6, -8]); }
      else { const cc = pick(rng, [1, 2, 3, 4, -1, -2]); fn = sqrtFn(cc); xx = pick(rng, [1, 4, 9, 16]); }
      const yy = fn.f(xx), mm = r6(fn.d(xx));
      if (!isWhole(yy) || Math.abs(yy) > 8 || !isQuarter(mm) || Math.abs(mm) > 3) return null;
      const bb = yy - mm * xx;
      if (!same(bb * 2, Math.round(bb * 2)) || Math.abs(bb) > 8) return null;
      const pts: Pt[] = [[xx, yy], [0, bb], [xx + 4 * (mm < 0 ? -1 : 1), yy + 4 * mm]];
      const w = windowOf(hyper ? [[xx, yy], [0, bb], [xx + (xx > 0 ? 2 : -2), yy], [xx, yy + 2]] : pts.slice(0, 2).concat([[xx + 2, fn.f(xx + 2)]]), { pad: 2, maxSpan: 16 });
      return w ? { c: { fn, d: 0, kind: hyper ? "para" : "cub" } as Curve, x0: xx, y0: r6(yy), m: mm, win: w } : null;
    }));
  } else {
    ({ c, x0, y0, m, win } = tangentCase(rng, level === 1
      ? { kinds: ["para"], as: [0.5, -0.5, 1, -1], mOk: (mm) => isWhole(mm) && mm !== 0 && Math.abs(mm) <= 3, ext: 3 }
      : { kinds: ["para", "cub"], as: [0.5, -0.5, 1, -1], mOk: (mm) => isWhole(mm) && Math.abs(mm) <= 3 && (mm !== 0 || coin(rng, 0.3)), ext: 3 }));
    // die Gerade muss mit Anfassern auf dem Raster zeichenbar sein: y-Achsenabschnitt liegt im Fenster
    const b0 = y0 - m * x0;
    const w2 = windowOf([[x0, y0], [0, b0], [1, b0 + m], [x0 + 3, y0 + 3 * m]].concat(c.kind === "para" ? [[c.d, c.fn.f(c.d)]] : []) as Pt[], { pad: 1, maxSpan: 16 });
    if (!w2) return tangenteZeichnen(level, rng);
    win = w2;
  }
  const f = c.fn;
  const b = r6(y0 - m * x0);
  const explanation = `Die Tangente in P(${t(x0)} | ${t(y0)}) hat die Steigung ${t(m)}: y = ${t(m)}·x ${b < 0 ? "−" : "+"} ${t(Math.abs(b))}.`;
  const drawStep = (instr: string): Step => step(instr, [coord(win, { graphs: [{ fn: f.fn, label: "f" }], points: [{ at: [x0, y0], label: "P" }], draw: [{ gap: "curve", kind: "line", answer: { m, b }, tangent: { at: [x0, y0], tol: 0.3, slopeTol: m === 0 ? 0.15 : Math.min(0.15, 0.25 * Math.abs(m)) }, snap: level === 1 ? 1 : 0.5, label: "t" }] })],
    `Schau, wie steil der Graph bei x = ${t(x0)} steigt oder fällt. Übertrage diese Richtung auf die Gerade durch P.`, explanation, [
      wl("Berührpunkt", `Die Tangente geht durch P(${t(x0)} | ${t(y0)}).`),
      wl("Richtung", `Sie hat dort die Steigung ${t(m)}: ${same(m, 0) ? "waagerecht" : Math.abs(m) >= 1 ? `je 1 nach rechts ${m > 0 ? "hoch" : "runter"} um ${t(Math.abs(m))}` : `je ${t(1 / Math.abs(m))} nach rechts ${m > 0 ? "hoch" : "runter"} um 1`}.`),
      wl("Zeichnen", "Ich setze die beiden Anfasser so, dass die Gerade den Graphen in P nur berührt."),
    ], [coord(win, { graphs: [{ fn: f.fn, label: "f" }], points: [{ at: [x0, y0], label: "P" }], dots: [[x0 - 0.5, r6(f.f(x0 - 0.5))], [x0 + 0.5, r6(f.f(x0 + 0.5))]].filter((p) => Number.isFinite(p[1])) as Pt[] })]);
  if (level !== 1) return { context: "tangente-zeichnen" + level, steps: [drawStep("Zeichne die Tangente in P.")] };
  // Stufe 1: erst die richtige Gerade wählen
  const secX = retry(() => { const s = pick(rng, [-2, -1, 1, 2]); const v = f.f(x0 + s); return Math.abs((v - y0) / s - m) >= 1 && Math.abs(v) < 8 ? s : null; });
  const secM = r6((f.f(x0 + secX) - y0) / secX);
  const steep = m + (m >= 0 ? 1.5 : -1.5);
  const shiftY = y0 + (coin(rng) ? -1.5 : 1.5);
  const cand = [
    { key: "tangente", line: { m, x: x0, y: y0 }, dots: [] as Pt[] },
    { key: "sekante", line: { m: secM, x: x0, y: y0 }, dots: [[x0 + secX, r6(f.f(x0 + secX))]] as Pt[] },
    { key: "steil", line: { m: steep, x: x0, y: y0 }, dots: [] as Pt[] },
    { key: "parallel", line: { m, x: x0, y: r6(shiftY) }, dots: [] as Pt[] },
  ];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const cards = order.map((i) => cardLine(win, f, x0, y0, cand[i].line, cand[i].dots));
  const answerIdx = order.indexOf(0);
  const msgs: Record<string, [string, string, string]> = {
    sekante: ["Diese Gerade schneidet den Graphen noch ein zweites Mal – eine Tangente berührt nur.", "Eine Sekante hat mit dem Graphen zwei Punkte gemeinsam. Die Tangente berührt den Graphen nur in P.", "Sekante gewählt"],
    steil: ["Diese Gerade läuft durch P, schneidet den Graphen dort aber – sie ist zu steil.", "Die Gerade geht durch P, hat aber nicht die Richtung des Graphen in P. Sie durchschneidet den Graphen.", "zu steile Gerade"],
    parallel: ["Die Richtung stimmt, aber die Gerade geht gar nicht durch P.", "Die Tangente muss den Graphen im Punkt P berühren. Diese Gerade ist nur parallel verschoben.", "verschoben"],
  };
  const mist = order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: msgs[cand[i].key][0], why: msgs[cand[i].key][1], tag: msgs[cand[i].key][2], short: msgs[cand[i].key][0], row: 1, code: "tangente." + cand[i].key }]));
  return { context: "tangente-zeichnen1", steps: [
    step("Welche Gerade berührt den Graphen in P nur?", [coord(win, { graphs: [{ fn: f.fn, label: "f" }], points: [{ at: [x0, y0], label: "P" }] }), { t: "choice", options: LETTERS.slice(0, 4), answer: [answerIdx], cards, mistakes: mist }],
      `Prüfe jede der vier Geraden: Geht sie durch P bei x = ${t(x0)}, ohne den Graphen ein zweites Mal zu schneiden?`, explanation, [
        wl("Geraden prüfen", "Ich prüfe bei jeder Gerade: Geht sie durch P? Berührt sie den Graphen nur dort?"),
        wl("Entscheiden", `Nur eine Gerade hat in P dieselbe Richtung wie der Graph (Steigung ${t(m)}) und berührt ihn nur in diesem Punkt.`),
      ]),
    drawStep("Zeichne die Tangente in P."),
  ] };
}

// ableitung-vorzeichen --------------------------------------------------------------

function ableitungVorzeichen(level: Level, rng: Rng): Draft {
  const sc = retry(() => {
    const c = randCurve(rng, level === 1 ? ["para", "para", "wave"] : ["para", "para", "cub", "wave"], [0.5, -0.5, 1, -1]);
    const f = c.fn;
    const xs = [];
    for (let x = c.d - 4; x <= c.d + 4; x++) if (onGrid(f, x) && Math.abs(f.f(x)) <= 7) xs.push(x);
    if (xs.length < 4) return null;
    const cand = level === 2 ? xs.filter((x) => Math.abs(x - c.d) <= (c.kind === "wave" ? 2 : 1)) : xs;
    const three = shuffle(rng, level === 2 ? cand : xs).slice(0, 3);
    if (three.length < 3 || new Set(three).size < 3) return null;
    const sl = three.map((x) => r6(f.d(x)));
    if (level === 1) { if (sl.filter((v) => same(v, 0)).length > (rng() < 0.1 ? 1 : 0) || sl.some((v) => !same(v, 0) && Math.abs(v) < 1) || new Set(sl.map(Math.sign)).size < 2) return null; }
    if (level === 2 && (new Set(sl.map(Math.sign)).size < 2 || sl.filter((v) => same(v, 0)).length > 1)) return null;
    if (level === 3) {
      const sorted = [...sl].sort((p, q) => p - q);
      if (sorted.some((v, i) => i > 0 && v - sorted[i - 1] < 1)) return null;
    }
    const pts = three.map((x) => [x, r6(f.f(x))] as Pt);
    const win = windowOf(pts.concat([[c.d, f.f(c.d)]]), { pad: 2, maxSpan: 15 });
    return win ? { c, three, sl, pts, win } : null;
  });
  const { c, sl, pts, win } = sc;
  const names = ["A", "B", "C"];
  const g = coord(win, { graphs: [{ fn: c.fn.fn, label: "f" }], points: pts.map((p, i) => ({ at: p, label: names[i] })) });
  const word = (v: number) => (v > 0 ? 0 : v < 0 ? 1 : 2);
  const words = ["positiv", "negativ", "null"];
  if (level !== 3) {
    const gaps = sl.map((v) => sel(words, word(v), [0, 1, 2].filter((o) => o !== word(v)).map((o) => ({ option: o, message: o === 2 ? "Ist die Tangente dort wirklich waagerecht?" : "Geht der Graph in der Nähe des Punktes nach rechts nach oben, nach unten oder waagerecht?", why: o === 2 ? "Null wäre die Ableitung nur bei einer waagerechten Tangente, also an einem Hoch- oder Tiefpunkt." : "Das Vorzeichen der Ableitung ist das Vorzeichen der Tangentensteigung: steigt der Graph, ist sie positiv, fällt er, negativ.", tag: "Vorzeichen", short: "Steigt der Graph: positiv, fällt er: negativ.", row: 1 }))));
    return { context: "vorzeichen" + level, steps: [step("Beurteile das Vorzeichen der Ableitung an den Punkten.", [g, text("f′(A) ist ", gaps[0], "   f′(B) ist ", gaps[1], "   f′(C) ist ", gaps[2])],
      `Stell dir bei A, B und C die Tangente vor: Steigt sie, fällt sie oder verläuft sie waagerecht? Auf einem Hoch- oder Tiefpunkt ist sie waagerecht.`, `${sl.map((v, i) => `f′(${names[i]}) ${v > 0 ? ">" : v < 0 ? "<" : "="} 0`).join(", ")}.`, [
        wl("Verlauf beurteilen", `Ich stelle mir an jedem Punkt die Tangente vor: ${sl.map((v, i) => `bei ${names[i]} ${v > 0 ? "steigt sie" : v < 0 ? "fällt sie" : "verläuft sie waagerecht"}`).join(", ")}.`),
        wl("Vorzeichen festlegen", `Steigende Tangente heißt f′ > 0, fallende f′ < 0, waagerechte f′ = 0. Also ${sl.map((v, i) => `f′(${names[i]}) ${v > 0 ? ">" : v < 0 ? "<" : "="} 0`).join(", ")}.`),
      ])] };
  }
  const order = [0, 1, 2].sort((a, b) => sl[a] - sl[b]);
  const byHeight = [0, 1, 2].sort((a, b) => pts[a][1] - pts[b][1]);
  const byAbs = [0, 1, 2].sort((a, b) => Math.abs(sl[a]) - Math.abs(sl[b]));
  const perm = retry(() => { const p = shuffle(rng, [0, 1, 2]); return order.every((si, i) => p.indexOf(si) === i) ? null : p; });
  const toPos = (o: number[]) => o.map((si) => perm.indexOf(si));
  const key = (o: number[]) => o.join(",");
  const mist: { order: number[]; message: string; why: string; tag: string; short: string; row: number; code: string }[] = [];
  if (key(byHeight) !== key(order)) mist.push({ order: toPos(byHeight), message: "Du hast die Höhe der Punkte verglichen. Gefragt sind die Steigungen.", why: "Die Reihenfolge entspricht den y-Werten der Punkte, nicht den Steigungen der Tangenten.", tag: "Höhe statt Steigung", short: "Steigung, nicht Höhe.", row: 1, code: "vorzeichen.hoehe" });
  if (key(byAbs) !== key(order) && key(byAbs) !== key(byHeight)) mist.push({ order: toPos(byAbs), message: "Denke an das Vorzeichen: Eine fallende Tangente hat eine kleinere Steigung als eine steigende.", why: "Du hast nach der Steilheit ohne Vorzeichen geordnet.", tag: "Vorzeichen vergessen", short: "Negative Steigung ist kleiner als positive.", row: 1, code: "vorzeichen.betrag" });
  return { context: "vorzeichen3", steps: [step("Ordne die Ableitungswerte, den kleinsten zuerst.", [g, { t: "sort", items: perm.map((i) => `f′(${names[i]})`), answer: toPos(order), direction: "kleinster Wert zuerst", mistakes: mist }],
    `Vergleiche die 3 Tangenten bei den Punkten um x = ${t(c.d)}. Welche fällt am stärksten, welche steigt am stärksten?`, `Steigungen: ${sl.map((v, i) => `f′(${names[i]}) = ${t(v)}`).join(", ")}. Reihenfolge: ${order.map((i) => `f′(${names[i]})`).join(" < ")}.`, [
      wl("Tangenten vorstellen", `Ich schätze bei jedem Punkt die Steigung der Tangente: ${sl.map((v, i) => `${names[i]}: ${v > 0 ? "steigend" : v < 0 ? "fallend" : "waagerecht"}`).join(", ")}.`),
      wl("Ordnen", `Die stärkste Abnahme ist der kleinste Wert: ${order.map((i) => `f′(${names[i]})`).join(" < ")}.`),
    ])] };
}

// ableitung-lokale-aenderungsrate -------------------------------------------------

interface LCtx { key: string; yLab: string; xLab: string; unit: string; yName: string; xUnit: string; rate: string; sym?: string }
const LCTX: LCtx[] = [
  { key: "wagen", sym: "s", yLab: "Weg in m", xLab: "Zeit in s", unit: "m/s", yName: "der Weg des Wagens", xUnit: "s", rate: "Momentangeschwindigkeit" },
  { key: "aufzug", sym: "h", yLab: "Höhe in m", xLab: "Zeit in s", unit: "m/s", yName: "die Höhe des Aufzugs", xUnit: "s", rate: "Momentangeschwindigkeit" },
  { key: "becken", sym: "V", yLab: "Füllstand in l", xLab: "Zeit in min", unit: "l/min", yName: "der Füllstand des Beckens", xUnit: "min", rate: "momentane Änderungsrate des Füllstands" },
  { key: "akku", sym: "L", yLab: "Ladestand in %", xLab: "Zeit in min", unit: "%/min", yName: "der Ladestand des Akkus", xUnit: "min", rate: "momentane Laderate" },
  { key: "pflanze", sym: "h", yLab: "Höhe in cm", xLab: "Zeit in Tagen", unit: "cm/Tag", yName: "die Höhe der Pflanze", xUnit: "Tage", rate: "momentane Wachstumsrate" },
  { key: "rad", sym: "s", yLab: "Weg in m", xLab: "Zeit in s", unit: "m/s", yName: "der Weg des Fahrrads", xUnit: "s", rate: "Momentangeschwindigkeit" },
];

function lokaleAenderungsrate(level: Level, rng: Rng): Draft {
  if (level === 3) return lokaleRate3(rng);
  const ctx = pick(rng, LCTX);
  const r = retry(() => {
    const a = pick(rng, [0.25, 0.5, 1]), b = pick(rng, [0, 0, 1, 2, 3]), t0 = randInt(rng, 1, 8);
    const poly = [0, b, a];
    const f = fromPoly(poly);
    const y0 = f.f(t0), m = r6(f.d(t0));
    if (!isWhole(y0) || !isWhole(m) || m < 1 || m > 6 || y0 > 18) return null;
    const xMax = t0 + 4, yMax = Math.ceil(Math.max(y0 + 3 * m, f.f(t0 + 2))) + 1;
    if (yMax > 20 || xMax > 12) return null;
    return { f, t0, y0: r6(y0), m, win: { xMin: 0, xMax, yMin: 0, yMax } as Window };
  });
  const { f, t0, y0, m, win } = r;
  const P0: Pt = [t0, y0];
  const tangent = segmentGraph(m, t0, y0, [Math.max(0, t0 - 3), t0 + 3], { color: "coral" });
  const axes = { xLabel: ctx.xLab, yLabel: ctx.yLab };
  const tt = `t = ${t0} ${ctx.xUnit}`;
  const explanation = `Die Tangente bei ${tt} hat die Steigung ${t(m)}: ${ctx.rate} ${t(m)} ${ctx.unit}.`;
  const slopeMist = (): Mistake[] => [
    ...(t0 !== 0 && !same(y0 / t0, m) && decimals(y0 / t0, 2) ? [mis(r6(y0 / t0), "Das ist die durchschnittliche Änderung von Beginn bis t. Gefragt ist die Tangente bei t.", "Du hast den Wert durch die Zeit geteilt. Das ist die mittlere Rate seit Beginn – die Tangente zeigt die Rate in genau diesem Zeitpunkt.", "lokal.durchschnitt", { tag: "Durchschnitt statt Momentwert", short: "Die Tangente bei t, nicht die Sekante vom Ursprung.", row: 1 })] : []),
    ...(!same(y0, m) ? [mis(y0, "Das ist der Wert bei t, nicht seine Änderung pro Zeiteinheit.", "Du hast den Funktionswert abgelesen. Gesucht ist die Steigung der Tangente.", "lokal.wert-statt-rate", { tag: "Wert statt Rate", short: "Steigung, nicht Höhe.", row: 1 })] : []),
    ...(!same(t0, m) ? [mis(t0, "Das ist der Zeitpunkt. Gesucht ist die Steigung der Tangente.", "Du hast die Stelle genannt statt der Steigung.", "lokal.stelle-statt-rate", { tag: "Zeit statt Rate", short: "Steigung der Tangente ablesen.", row: 1 })] : []),
  ];
  if (level === 1) {
    const s0 = pick(rng, [0, 1]), dx = pick(rng, [1, 2]);
    const start: Pt = [t0 - s0, r6(y0 - s0 * m)], dy = r6(dx * m);
    const mkC = (labels: boolean) => coord(win, { ...axes, graphs: [{ fn: f.fn }, tangent], points: [{ at: P0, label: "P" }], slopes: [{ at: start, dx, dy, ...(labels ? { dxLabel: num(dx, { mistakes: [mis(dy, "Δt ist die waagerechte Strecke.", "Du hast die senkrechte Strecke eingetragen.", "lokal.dx-dy", { tag: "vertauscht", short: "Erst waagerecht.", row: 1 })] }), dyLabel: num(dy, { mistakes: [mis(dx, "Δ" + (ctx.sym ?? "y") + " ist die senkrechte Änderung.", "Du hast die waagerechte Strecke eingetragen.", "lokal.dx-dy", { tag: "vertauscht", short: "Senkrecht ablesen.", row: 1 })] }) } : { dxLabel: String(dx), dyLabel: t(dy) }) }] });
    return { context: "lokal1: " + ctx.key, steps: [
      step("Lies das Steigungsdreieck an der Tangente ab.", [mkC(true)], `Vom Punkt P bei t = ${t(t0)} ${ctx.xUnit}: Wie weit nach rechts und wie weit nach oben bis zur Tangente?`, explanation, [
        wl("Dreieck ablesen", `Von (${t(start[0])} | ${t(start[1])}) gehe ich ${dx} nach rechts und ${t(dy)} nach oben.`), wl("Ergebnis", `Δt = ${dx} ${ctx.xUnit} und Δ${ctx.sym ?? "y"} = ${t(dy)} ${ctx.yLab.split(" in ")[1]}.`),
      ], [coord(win, { ...axes, graphs: [{ fn: f.fn }, tangent], points: [{ at: P0, label: "P" }], slopes: [{ at: start, dx, dy }] })]),
      step(`Bestimme die ${ctx.rate} bei ${tt}.`, [mkC(false), text(`${cap(ctx.rate)} bei ${tt}: `, num(m, { unit: ctx.unit, mistakes: slopeMist() }))], `Teile die senkrechte Änderung durch die waagerechte: Wie viel ${ctx.unit} sind das bei t = ${t(t0)}?`, explanation, [
        wl("Steigung berechnen", `${t(dy)} : ${dx} = ${t(m)}.`, `\\frac{${tx(dy)}}{${dx}}=${tx(m)}`), wl("Einheit", `${ctx.yLab.split(" in ")[1]} je ${ctx.xLab.split(" in ")[1]}: ${ctx.unit}.`),
      ]),
    ] };
  }
  const subjC = cap(ctx.yName);
  const right = `Wie schnell sich ${ctx.yName} bei ${tt} ändert`;
  const w1 = `Wie sich ${ctx.yName} in den ersten ${t0} ${ctx.xUnit} im Durchschnitt ändert`;
  const w2 = `${subjC} zum Zeitpunkt ${tt}, abgelesen am Graphen`;
  const w3 = `Wie sich ${ctx.yName} zwischen t = ${t0 - 1} ${ctx.xUnit} und ${tt} ändert`;
  const options = shuffle(rng, [right, w1, w2, w3]);
  const cm = (w: string, message: string, why: string, tag: string) => ({ option: options.indexOf(w), message, why, tag, short: message, row: 1 });
  return { context: "lokal2: " + ctx.key, steps: [
    { ...step(`Bestimme die ${ctx.rate} bei ${tt}.`, [coord(win, { ...axes, graphs: [{ fn: f.fn }, tangent], points: [{ at: P0, label: "P" }] }), text(`${cap(ctx.rate)} bei ${tt}: `, num(m, { unit: ctx.unit, mistakes: slopeMist() }))],
      `Nimm P bei t = ${t(t0)} und einen zweiten Gitterpunkt auf der Tangente: Wie weit liegen beide auseinander?`, explanation, [
        wl("Zwei Punkte auf der Tangente", `Ich lese zwei Gitterpunkte der Tangente ab: P(${t(t0)} | ${t(y0)}) und Q(${t(t0 + 1)} | ${t(y0 + m)}). Von P nach Q geht es 1 nach rechts und ${t(m)} nach oben.`), wl("Steigung", `Senkrechte Änderung : waagerechte Änderung = ${t(m)} : 1 = ${t(m)}. Einheit: ${ctx.unit}.`),
      ]),
      hintRetry: `Der zweite Gitterpunkt liegt bei t = ${t(t0 + 1)}. Lies dort den Wert auf der Tangente ab und bilde die Differenz zu P.` },
    step("Was bedeutet der Wert?", [text(`Der Wert ${t(m)} ${ctx.unit} sagt: `), { t: "choice", options, answer: [options.indexOf(right)], mistakes: [
      cm(w1, "Die Tangente zeigt die Änderung in genau einem Zeitpunkt, nicht den Durchschnitt über einen Zeitraum.", "Der Durchschnitt wäre die Steigung einer Sekante, nicht die Steigung der Tangente.", "Durchschnitt statt Zeitpunkt"),
      cm(w2, "Der Wert ist eine Änderung pro Zeiteinheit, keine Höhe des Graphen.", "Du hast den Wert mit dem Funktionswert verwechselt.", "Wert statt Änderung"),
      cm(w3, "Die Tangentensteigung gehört zu einem einzigen Zeitpunkt, nicht zu einem Zeitraum.", "Eine Änderung zwischen zwei Zeitpunkten ist eine mittlere Änderung.", "Zeitraum statt Zeitpunkt"),
    ] }], `Vergleiche die vier Sätze: Welcher beschreibt den Zeitpunkt t = ${t(t0)} ${ctx.xUnit}, welche einen Zeitraum oder einen Wert?`, `Die Steigung der Tangente ist die lokale (momentane) Änderungsrate zum Zeitpunkt ${tt}.`, [
      wl("Bedeutung", "Die Steigung der Tangente gibt an, wie schnell sich der Wert genau in diesem Zeitpunkt ändert."), wl("Abgrenzen", "Mittlere Änderungen gehören zu Zeiträumen, der Funktionswert ist der Wert selbst."),
    ]),
  ] };
}

function lokaleRate3(rng: Rng): Draft {
  const ctx = pick(rng, [
    { key: "tank", yLab: "Füllstand in l", xLab: "Zeit in min", unit: "l/min", yName: "der Füllstand", xUnit: "min" },
    { key: "becken", yLab: "Wasserstand in cm", xLab: "Zeit in min", unit: "cm/min", yName: "der Wasserstand", xUnit: "min" },
    { key: "temp", yLab: "Temperatur in °C", xLab: "Zeit in min", unit: "°C/min", yName: "die Temperatur", xUnit: "min" },
    { key: "akku", yLab: "Ladestand in %", xLab: "Zeit in h", unit: "%/h", yName: "der Ladestand", xUnit: "h" },
  ]);
  let wanted = randInt(rng, 0, 2);
  const gen3 = () => retry(() => {
    const a = pick(rng, [0.25, 0.5, 1]), sg = coin(rng) ? 1 : -1, T = randInt(rng, 0, 8), e = randInt(rng, 0, 14);
    const f = fromPoly([e + sg * a * T * T, -2 * sg * a * T, sg * a]);   // e + sg·a·(t − T)²
    let [t1, t2] = sample(rng, [1, 2, 3, 4, 5, 6, 7], 2).sort((p, q) => p - q);
    if (wanted === 2 && T >= 2) { t1 = T - randInt(rng, 1, Math.min(3, T - 1 || 1)); t2 = 2 * T - t1; }
    if (t1 < 1 || t2 > 8 || t1 >= t2) return null;
    if (![t1, t2].every((tt) => isWhole(f.f(tt)) && isWhole(f.d(tt)))) return null;
    const m1 = r6(f.d(t1)), m2 = r6(f.d(t2));
    const xMax = t2 + 3;
    const ys = Array.from({ length: xMax + 1 }, (_, i) => f.f(i));
    if (m1 === 0 || m2 === 0 || Math.abs(m1) > 6 || Math.abs(m2) > 6 || Math.min(...ys) < 0 || Math.max(...ys) > 20) return null;
    if (Math.abs(m1) !== Math.abs(m2) && Math.abs(Math.abs(m1) - Math.abs(m2)) < 1) return null;
    const got = Math.abs(m1) > Math.abs(m2) ? 0 : Math.abs(m1) < Math.abs(m2) ? 1 : 2;
    if (got !== wanted) return null;
    return { f, t1, t2, m1, m2, win: { xMin: 0, xMax, yMin: 0, yMax: Math.ceil(Math.max(...ys)) + 1 } as Window };
  });
  let r: ReturnType<typeof gen3>;
  try { r = gen3(); } catch { wanted = (wanted + 1) % 3; r = gen3(); }
  const { f, t1, t2, m1, m2, win } = r;
  const P1: Pt = [t1, r6(f.f(t1))], P2: Pt = [t2, r6(f.f(t2))];
  const g = coord(win, { xLabel: ctx.xLab, yLabel: ctx.yLab, graphs: [{ fn: f.fn }, segmentGraph(m1, t1, P1[1], [Math.max(0, t1 - 2), t1 + 2], { color: "muted" }), segmentGraph(m2, t2, P2[1], [Math.max(0, t2 - 2), t2 + 2], { color: "coral" })], points: [{ at: P1, label: "P₁" }, { at: P2, label: "P₂" }] });
  const fasterRaw = Math.abs(m1) > Math.abs(m2) ? 0 : Math.abs(m1) < Math.abs(m2) ? 1 : 2;
  const base3 = [`t = ${t1} ${ctx.xUnit}`, `t = ${t2} ${ctx.xUnit}`, "in beiden gleich stark"];
  const ord = shuffle(rng, [0, 1, 2]);
  const opts = ord.map((i) => base3[i]);
  const faster = ord.indexOf(fasterRaw);
  const mm = (m: number) => [mis(-m, "Prüfe das Vorzeichen: Steigt oder fällt die Tangente?", "Bei fallender Tangente ist die Änderungsrate negativ, bei steigender positiv.", "lokal.vorzeichen", { tag: "Vorzeichen", short: "Fallend heißt negativ.", row: 1 })];
  const sel2: SelectGap = { gap: "select", options: opts, answer: faster, mistakes: [
    ...(fasterRaw < 2 ? [{ option: ord.indexOf(1 - fasterRaw), message: "Vergleiche, welche Tangente steiler ist (nach oben oder unten).", why: "Die Tangente mit der größeren Steilheit gehört zur stärkeren Änderung.", tag: "falscher Zeitpunkt", short: "Die steilere Tangente zeigt die stärkere Änderung.", row: 1 }] : []),
    ...(fasterRaw < 2 ? [{ option: ord.indexOf(2), message: "Die beiden Tangenten haben nicht dieselbe Steilheit.", why: "Die Beträge der beiden Steigungen sind verschieden.", tag: "gleich", short: "Verschiedene Steilheit.", row: 1 }] : [{ option: ord.indexOf(0), message: "Vergleiche die Beträge der Steigungen beider Tangenten.", why: "Beide Tangenten sind gleich steil, nur in verschiedene Richtungen geneigt.", tag: "ein Zeitpunkt gewählt", short: "Gleiche Steilheit.", row: 1 }, { option: ord.indexOf(1), message: "Vergleiche die Beträge der Steigungen beider Tangenten.", why: "Beide Tangenten sind gleich steil, nur in verschiedene Richtungen geneigt.", tag: "ein Zeitpunkt gewählt", short: "Gleiche Steilheit.", row: 1 }]),
  ] };
  const verdict = fasterRaw === 2 ? `Die Änderung ist in beiden Zeitpunkten gleich stark (|${t(m1)}| = |${t(m2)}|).` : `Bei ${base3[fasterRaw]} ist die Änderung stärker.`;
  const explanation = `Bei t = ${t1} ${ctx.xUnit}: ${t(m1)} ${ctx.unit}; bei t = ${t2} ${ctx.xUnit}: ${t(m2)} ${ctx.unit}. ${verdict}`;
  return { context: "lokal3: " + ctx.key, steps: [
    step("Bestimme die beiden momentanen Änderungsraten.", [g, text(`Bei t = ${t1} ${ctx.xUnit}: `, num(m1, { unit: ctx.unit, mistakes: mm(m1) }), `   Bei t = ${t2} ${ctx.xUnit}: `, num(m2, { unit: ctx.unit, mistakes: mm(m2) }))],
      `Lies die Steigungen der Tangenten bei t = ${t(t1)} und t = ${t(t2)} ab. Achte auf das Vorzeichen.`, explanation, [
        wl("Tangente bei P₁", `Zwei Gitterpunkte der Tangente liefern die Steigung ${t(m1)}.`), wl("Tangente bei P₂", `Bei P₂ hat die Tangente die Steigung ${t(m2)}.`),
      ]),
    step("Vergleiche die beiden Zeitpunkte.", [g, text(`Am stärksten ändert sich ${ctx.yName}: `, sel2)], `Welche der beiden Tangenten bei t = ${t(t1)} und t = ${t(t2)} ist steiler?`, explanation, [
      wl("Steilheit vergleichen", `|${t(m1)}| = ${t(Math.abs(m1))} und |${t(m2)}| = ${t(Math.abs(m2))}.`), wl("Entscheiden", fasterRaw === 2 ? "Beide Tangenten sind gleich steil, nur verschieden geneigt: Die Änderung ist gleich stark." : `Die Tangente bei ${base3[fasterRaw]} ist steiler: Dort ist die Änderung stärker.`),
    ]),
  ] };
}

// ableitung-begriffe-zuordnen ------------------------------------------------------

interface SCtx { key: string; val: (a: number, b: number) => string; rate: (a: number, r: number) => string; mean: (a: number, c: number, r: number) => string }
const SCTX: SCtx[] = [
  { key: "becken", val: (a, b) => `Nach ${a} h sind ${b} l im Becken.`, rate: (a, r) => `Nach ${a} h ${r > 0 ? "steigt" : "sinkt"} der Füllstand mit ${Math.abs(r)} l/h.`, mean: (a, c, r) => `Von ${a} h bis ${c} h ${r > 0 ? "steigt" : "sinkt"} der Füllstand im Mittel um ${Math.abs(r)} l/h.` },
  { key: "akku", val: (a, b) => `Nach ${a} min beträgt der Ladestand ${b} %.`, rate: (a, r) => `Nach ${a} min ${r > 0 ? "lädt der Akku" : "entlädt sich der Akku"} mit ${Math.abs(r)} % pro Minute.`, mean: (a, c, r) => `Von Minute ${a} bis Minute ${c} ${r > 0 ? "lädt der Akku" : "entlädt sich der Akku"} im Mittel mit ${Math.abs(r)} % pro Minute.` },
  { key: "tank", val: (a, b) => `Nach ${a} h sind noch ${b} l im Tank.`, rate: (a, r) => `Nach ${a} h ${r > 0 ? "steigt" : "sinkt"} der Füllstand mit ${Math.abs(r)} l/h.`, mean: (a, c, r) => `Von ${a} h bis ${c} h ${r > 0 ? "steigt" : "sinkt"} der Füllstand im Mittel um ${Math.abs(r)} l/h.` },
];

function begriffeZuordnen(level: Level, rng: Rng): Draft {
  const [a, b, c] = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 3);
  let ref = a;
  let left: string[], rightAll: string[], extra: string | null = null, context = "begriffe" + level;
  if (level === 3) {
    const cx = pick(rng, SCTX);
    const k3 = retry(() => {
      const lo = randInt(rng, 1, 4), d = randInt(rng, 2, 4), hi = lo + d;
      const p = randInt(rng, 4, 14), sv = nz(rng, -3, 3), q = p + sv * d, r = nz(rng, -4, 4), u = nz(rng, -4, 4);
      const nums = [p, q, Math.abs(sv), Math.abs(r), Math.abs(u)];
      return q > 0 && new Set(nums).size === 5 && Math.sign(u) !== 0 ? { lo, hi, p, q, sv, r, u } : null;
    });
    const { lo, hi, p, q, sv, r, u } = k3;
    ref = lo;
    left = [`f(${lo}) = ${p}`, `f′(${lo}) = ${t(r)}`, `(f(${hi}) − f(${lo})) : (${hi} − ${lo}) = ${t(sv)}`, `f(${hi}) = ${q}`];
    rightAll = [cx.val(lo, p), cx.rate(lo, r), cx.mean(lo, hi, sv), cx.val(hi, q)];
    extra = cx.rate(hi, u);
    context += ": " + cx.key;
  } else if (level === 2) {
    left = [`f(${a}) = ${b}`, `f′(${a}) = ${b}`, `f(${b}) = ${a}`, `f′(${b}) = ${a}`];
    rightAll = [`An der Stelle x = ${a} hat f den Funktionswert ${b}.`, `An der Stelle x = ${a} hat die Tangente die Steigung ${b}.`, `An der Stelle x = ${b} hat f den Funktionswert ${a}.`, `An der Stelle x = ${b} hat die Tangente die Steigung ${a}.`];
    extra = `Zwischen x = ${Math.min(a, b)} und x = ${Math.max(a, b)} hat die Sekante die Steigung ${c}.`;
  } else {
    left = [`f(${a}) = ${b}`, `f′(${a}) = ${b}`, `f(${b}) = ${a}`, `f′(${b}) = ${a}`];
    rightAll = [`Der Punkt (${a} | ${b}) liegt auf dem Graphen.`, `Die Tangente bei x = ${a} hat die Steigung ${b}.`, `Der Punkt (${b} | ${a}) liegt auf dem Graphen.`, `Die Tangente bei x = ${b} hat die Steigung ${a}.`];
  }
  const rights = extra ? [...rightAll, extra] : rightAll;
  const lorder = shuffle(rng, [0, 1, 2, 3]);
  const rorder = shuffle(rng, rights.map((_, i) => i));
  const leftS = lorder.map((i) => left[i]);
  const rightS = rorder.map((i) => rights[i]);
  const answer = lorder.map((li) => rorder.indexOf(li));
  const mist: { left: number; right: number; message: string; why: string; tag: string; short: string; row: number; code: string }[] = [];
  lorder.forEach((li, pos) => {
    const swap = level === 3 ? [3, 2, 1, 0][li] : li ^ 2;   // Stufe 3: f(lo) ↔ f(hi), f′(lo) ↔ mittlere Rate
    const kind = level === 3 ? [1, 0, 3, 2][li] : li ^ 1;   // Stufe 3: Wert ↔ momentane Rate, mittlere Rate ↔ f(hi)
    mist.push({ left: pos, right: rorder.indexOf(swap), message: level === 3 ? "Achte auf die Stelle in der Klammer und darauf, ob ein Wert, eine momentane oder eine mittlere Rate gemeint ist." : li % 2 === 0 ? "Bei f(a) = b ist a die Stelle und b der Funktionswert." : "Bei f′(a) = b ist a die Stelle und b die Steigung der Tangente.", why: level === 3 ? "Die Zahl in der Klammer ist die Stelle; ein Quotient mit zwei Stellen beschreibt eine mittlere Rate." : "Stelle und Wert sind vertauscht: Die Zahl in der Klammer ist immer die Stelle x.", tag: level === 3 ? "falsche Bedeutung" : "Stelle und Wert vertauscht", short: "Zahl in der Klammer = Stelle.", row: 1, code: "begriffe.vertauscht" });
    mist.push({ left: pos, right: rorder.indexOf(kind), message: li % 2 === 0 || level === 3 ? "Mit dem Strich (f′) geht es um die Steigung, ohne Strich um die Höhe des Graphen." : "Steht f′ – dann geht es um die Steigung der Tangente, nicht um die Höhe des Graphen.", why: "Du hast Funktionswert und Ableitung verwechselt.", tag: "f und f′ verwechselt", short: "f′ = Steigung, f = Höhe.", row: 1, code: "begriffe.art" });
  });
  return { context, steps: [step("Ordne jede Schreibweise der passenden Aussage zu.", [{ t: "match", left: leftS, right: rightS, answer, mistakes: mist }],
    `Die Zahl in der Klammer ist die Stelle, etwa ${t(ref)} in f(${t(ref)}). Was bedeutet dann f′(${t(ref)})?`,
    `${left.map((l, i) => `${l} ↔ ${rights[i]}`).join(" · ")}`, [
      wl("Schreibweise lesen", "In der Klammer steht die Stelle x. Ohne Strich geht es um den Funktionswert, mit Strich um die Steigung der Tangente."),
      wl("Zuordnen", left.map((l, i) => `${l}: ${rights[i]}`).join(" ")),
    ])] };
}

// ===========================================================================
// 4.3 Die Ableitungsfunktion

const CW: Window = { xMin: -5, xMax: 5, yMin: -6, yMax: 6 };
const gfn = (p: number[]) => polyFn(norm(p));
/** kleines Kärtchen mit Graphen */
const gcard = (graphs: { fn: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }[], win: Window = CW): Content => coord(win, { graphs });

// ableitung-zuordnen-f-fstrich -----------------------------------------------------

function zuordnenFFstrich(level: Level, rng: Rng): Draft {
  type Cand = { key: string; fn: string };
  let f: Fn, cands: Cand[], d = 0, e = 0, a = 0, k = 0, type: "A" | "B" | "C" | "D" = "A";
  let reasons: { right: string; wrong: string[] } | null = null;
  const dn = (p: number[]) => derive(p);
  if (level === 1 || (level === 2 && coin(rng))) {
    a = pick(rng, [0.5, -0.5, 1, -1]); d = level === 1 ? randInt(rng, -2, 2) : pick(rng, [-2, -1, 1, 2]); e = randInt(rng, -3, 3);
    const p = parabolaPoly(a, d, e); f = fromPoly(p); type = "A";
    const dp = dn(p);
    cands = [
      { key: "richtig", fn: gfn(dp) },
      { key: "f-selbst", fn: gfn(p) },
      { key: "vorzeichen", fn: gfn(scale(dp, -1)) },
      level === 1 ? { key: "konstant", fn: String(pick(rng, [-2, -1, 1, 2])) } : { key: "nullstelle", fn: gfn(fromPoly(parabolaPoly(a, -d, e)).deriv!.poly!) },
    ];
    if (level === 2) reasons = {
      right: `Bei x = ${t(d)} hat f eine waagerechte Tangente, deshalb schneidet f′ dort die x-Achse.`,
      wrong: [`f hat bei x = ${t(d)} ${a > 0 ? "seinen tiefsten" : "seinen höchsten"} Punkt, deshalb ist f′(${t(d)}) = ${t(d)}.`, `f ${a > 0 ? "steigt" : "fällt"} rechts von x = ${t(d)}, also liegt f′ überall ${a > 0 ? "oberhalb" : "unterhalb"} der x-Achse.`, "Der Graph von f ist eine Parabel, deshalb ist f′ auch eine Parabel."],
    };
  } else if (level === 2) {
    k = pick(rng, [1, -1, 0.5, -0.5]); d = randInt(rng, -2, 2); e = randInt(rng, -2, 2); type = "B";
    const p = waveCubicPoly(k, d, e); f = fromPoly(p);
    const dp = dn(p);
    cands = [
      { key: "richtig", fn: gfn(dp) },
      { key: "vorzeichen", fn: gfn(scale(dp, -1)) },
      { key: "nullstelle", fn: gfn(shiftX(dp, d > 0 ? -2 : 2)) },
      { key: "f-selbst", fn: gfn(p) },
    ];
    reasons = {
      right: `Bei x = ${t(d - 1)} und x = ${t(d + 1)} hat f waagerechte Tangenten, deshalb hat f′ dort Nullstellen.`,
      wrong: [`f hat bei x = ${t(d - 1)} und x = ${t(d + 1)} einen Hoch- und einen Tiefpunkt, deshalb ist f′ dort am größten bzw. am kleinsten.`, `f ${k > 0 ? "steigt" : "fällt"} insgesamt von links nach rechts, also ist f′ überall ${k > 0 ? "positiv" : "negativ"}.`, "Die Nullstellen von f sind auch die Nullstellen von f′."],
    };
  } else if (coin(rng)) {
    k = pick(rng, [1 / 3, 2 / 3, -1 / 3]); d = randInt(rng, -2, 2); e = randInt(rng, -2, 2); type = "C";
    const p = cubicPoly(k, d, e); f = fromPoly(p);
    const dp = dn(p);
    cands = [
      { key: "richtig", fn: gfn(dp) },
      { key: "zwei-nullstellen", fn: gfn(scale(shiftX([-1, 0, 1], d), 3 * k)) },
      { key: "gerade", fn: gfn(scale(shiftX([0, 1], d), 3 * k)) },
      { key: "vorzeichen", fn: gfn(scale(dp, -1)) },
    ];
    reasons = {
      right: `f hat bei x = ${t(d)} eine waagerechte Tangente, aber keinen Hoch- oder Tiefpunkt: f′ berührt dort die x-Achse nur.`,
      wrong: [`Bei x = ${t(d)} hat f eine waagerechte Tangente, deshalb schneidet f′ dort die x-Achse und wechselt das Vorzeichen.`, `f ${k > 0 ? "steigt" : "fällt"} auf beiden Seiten von x = ${t(d)}, also hat f′ keine Nullstelle.`, "Der Graph von f ist von dritten Grades, deshalb ist f′ eine Gerade."],
    };
  } else {
    a = pick(rng, [0.5, -0.5, 1, -1]); d = randInt(rng, -2, 2); e = randInt(rng, -3, 3); type = "D";
    const p = parabolaPoly(a, d, e); f = fromPoly(p);
    const lines = [2 * a, -2 * a, a, 4 * a];
    cands = lines.map((m, i) => ({ key: ["richtig", "vorzeichen", "flacher", "steiler"][i], fn: gfn(scale(shiftX([0, 1], d), m)) }));
    reasons = {
      right: `Bei x = ${t(d)} ist f′ gleich 0, und f ${a > 0 ? "steigt" : "fällt"} rechts davon immer stärker: f′ ist dort ${a > 0 ? "positiv" : "negativ"} und wird ${a > 0 ? "größer" : "kleiner"}.`,
      wrong: [`Bei x = ${t(d)} ist f′ gleich 0, aber f ${a > 0 ? "steigt" : "fällt"} rechts davon, also ist f′ dort ${a > 0 ? "negativ" : "positiv"}.`, `f′ ist konstant, weil f eine Parabel ist.`, `f′ hat bei x = ${t(d)} den y-Wert des Scheitels.`],
    };
  }
  const order = shuffle(rng, [0, 1, 2, 3]);
  const cards = order.map((i) => gcard([{ fn: cands[i].fn }]));
  const answerIdx = order.indexOf(0);
  const msg: Record<string, [string, string, string]> = {
    "f-selbst": ["Das ist der Graph von f selbst. f′ zeigt die Steigung von f, nicht die Höhe.", "Du hast den Graphen von f gewählt: f′ beschreibt aber, wie steil f ist.", "f statt f′"],
    vorzeichen: ["Steigt f, muss f′ positiv sein. Bei diesem Graphen ist das Vorzeichen umgekehrt.", "Dieser Graph ist an der x-Achse gespiegelt: Dort, wo f steigt, wäre f′ negativ.", "Vorzeichen vertauscht"],
    konstant: ["Die Steigung von f ist nicht überall gleich.", "Bei einer Parabel ändert sich die Steigung von Stelle zu Stelle.", "Steigung konstant"],
    nullstelle: ["Prüfe, wo f waagerechte Tangenten hat – dort muss f′ die x-Achse treffen.", "Die Nullstellen von f′ liegen an anderen Stellen als die waagerechten Tangenten von f.", "falsche Nullstelle"],
    "zwei-nullstellen": ["f hat nur an einer Stelle eine waagerechte Tangente – f′ hat dort eine Nullstelle, nicht zwei.", "Bei einem Sattelpunkt berührt f′ die x-Achse nur.", "zwei Nullstellen"],
    gerade: ["Die Ableitung einer Funktion dritten Grades ist eine Parabel, keine Gerade.", "Der Grad sinkt beim Ableiten um 1: aus x³ wird x².", "falscher Grad"],
    flacher: ["Prüfe die Steilheit: Um wie viel steigt f eine Einheit rechts vom Scheitel?", "Die Gerade ist zu flach. Die Steigung von f wächst schneller.", "zu flach"],
    steiler: ["Prüfe die Steilheit: Um wie viel steigt f eine Einheit rechts vom Scheitel?", "Die Gerade ist zu steil.", "zu steil"],
  };
  const mist = order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: msg[cands[i].key][0], why: msg[cands[i].key][1], tag: msg[cands[i].key][2], short: msg[cands[i].key][0], row: 1, code: "fstrich." + cands[i].key }]));
  const g = coord(CW, { graphs: [{ fn: f.fn, label: "f" }] });
  const explanation = type === "A" ? `f hat bei x = ${t(d)} eine waagerechte Tangente: f′ ist dort gleich 0, links davon ${a > 0 ? "negativ" : "positiv"}, rechts ${a > 0 ? "positiv" : "negativ"} – eine Gerade.`
    : type === "B" ? `f hat bei x = ${t(d - 1)} und x = ${t(d + 1)} waagerechte Tangenten: f′ hat dort Nullstellen und ist eine Parabel.`
      : type === "C" ? `f hat bei x = ${t(d)} einen Sattelpunkt: f′ berührt dort die x-Achse.` : `f′ ist null bei x = ${t(d)} und wächst geradlinig mit der Steigung ${t(2 * a)}.`;
  const worked: WL[] = [
    wl("Waagerechte Tangenten", `Ich suche die Stellen, an denen f eine waagerechte Tangente hat: ${type === "B" ? `x = ${t(d - 1)} und x = ${t(d + 1)}` : `x = ${t(d)}`}. Dort ist f′ = 0.`),
    wl("Vorzeichen und Form", explanation),
  ];
  const s1 = step("Welcher Graph gehört zu f′?", [g, { t: "choice", options: LETTERS.slice(0, 4), answer: [answerIdx], cards, mistakes: mist }],
    `Die Stelle x = ${t(d)} ist besonders: ${type === "B" ? "um sie herum liegen zwei waagerechte Tangenten" : "dort ist die Tangente waagerecht"}. Welches der 4 Kärtchen passt?`, explanation, worked,
    [coord(CW, { graphs: [{ fn: f.fn, label: "f" }], dots: (type === "B" ? [d - 1, d + 1] : [d]).map((x) => [x, r6(f.f(x))] as Pt) })]);
  if (level === 1) return { context: "zuordnen1", steps: [s1] };
  const ropts = shuffle(rng, [reasons!.right, ...reasons!.wrong]);
  const rmist = reasons!.wrong.map((w, i) => ({ option: ropts.indexOf(w), message: ["Prüfe die Begründung an der Stelle der waagerechten Tangente.", "Prüfe, ob die Aussage über das Vorzeichen von f′ zum Steigen von f passt.", "Prüfe, ob die Aussage zur Form von f′ passt: Der Grad sinkt beim Ableiten um 1."][i], why: "Diese Begründung passt nicht zum Zusammenhang zwischen f und f′: f′ ist die Steigung von f.", tag: "falsche Begründung", short: "f′ = Steigung von f.", row: 1 }));
  const s2 = step("Wähle die passende Begründung.", [g, { t: "choice", options: ropts, answer: [ropts.indexOf(reasons!.right)], mistakes: rmist }],
    `Prüfe die 4 Begründungen am Verlauf von f um x = ${t(d)}: Welche beschreibt den Zusammenhang richtig?`, explanation, worked);
  return { context: "zuordnen" + level + type, steps: [s1, s2] };
}

// ableitung-graph-skizzieren -------------------------------------------------------

function graphSkizzieren(level: Level, rng: Rng): Draft {
  const W: Window = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
  if (level === 1) {
    const { a, d, e } = retry(() => { const a = pick(rng, [0.5, -0.5, 1, -1]), d = randInt(rng, -3, 3), e = randInt(rng, -3, 3); return Math.abs(2 * a * d) <= 5 ? { a, d, e } : null; });
    const f = fromPoly(parabolaPoly(a, d, e));
    const m = 2 * a, b = r6(-2 * a * d);
    const g = { fn: f.fn, label: "f" };
    const place = { gap: "gridpoint" as const, label: "N", answer: [d, 0] as Pt, mistakes: [{ at: [d, e] as Pt, message: "Das ist der Scheitel von f. Gesucht ist die Stelle, an der f′ null ist – dort liegt der Punkt auf der x-Achse." }] };
    const explanation = `f hat bei x = ${t(d)} eine waagerechte Tangente, also ist f′(${t(d)}) = 0. f′ ist eine Gerade mit der Steigung ${t(m)}: f′(x) = ${m === 1 ? "" : m === -1 ? "−" : t(m)}x${b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${t(Math.abs(b))}`}.`;
    return { context: "skizzieren1", steps: [
      step("Setze den Punkt, an dem f′ null ist.", [coord(W, { graphs: [g], place: [place] })], `Der Scheitel von f liegt auf der Höhe y = ${t(e)}. Wo hat f eine waagerechte Tangente?`, explanation, [
        wl("Waagerechte Tangente", `Der Scheitel von f liegt bei x = ${t(d)}. Dort ist die Tangente waagerecht.`), wl("Punkt setzen", `f′(${t(d)}) = 0: Der Punkt (${t(d)} | 0) liegt auf der x-Achse.`),
      ], [coord(W, { graphs: [g, { fn: String(e), dashed: true, color: "muted" }] })]),
      step("Zeichne den Graphen von f′.", [coord(W, { graphs: [g], points: [{ at: [d, 0], label: "N" }], draw: [{ gap: "curve", kind: "line", answer: { m, b }, label: "f′", snap: 1 }] })], `Welche Steigung hat f eine Einheit rechts von x = ${t(d)}?`, explanation, [
        wl("Nullstelle", `f′ geht durch (${t(d)} | 0).`), wl("Steigung von f′", `Die Tangente an f bei x = ${t(d + 1)} ${m > 0 ? "steigt" : "fällt"} um ${t(Math.abs(m))} je Einheit nach rechts (Steigungsdreieck). Also ist f′(${t(d + 1)}) = ${t(m)}.`), wl("Gerade zeichnen", `f′ ist die Gerade durch (${t(d)} | 0) und (${t(d + 1)} | ${t(m)}).`),
      ]),
    ] };
  }
  if (level === 2) {
    const { k, d, e } = retry(() => { const k = pick(rng, [1, -1, 0.5, -0.5]), d = randInt(rng, -3, 3), e = randInt(rng, -2, 2); return { k, d, e }; });
    const f = fromPoly(waveCubicPoly(k, d, e));
    const g = { fn: f.fn, label: "f" };
    const n1 = { gap: "gridpoint" as const, label: "N₁", answer: [d - 1, 0] as Pt, accept: [[d + 1, 0]] as Pt[], distinctFrom: [1], mistakes: [{ at: [d - 1, r6(f.f(d - 1))] as Pt, message: "Das ist der Hoch- bzw. Tiefpunkt von f. Gesucht sind die Nullstellen von f′ – sie liegen auf der x-Achse." }, { at: [d + 1, r6(f.f(d + 1))] as Pt, message: "Das ist der Hoch- bzw. Tiefpunkt von f. Gesucht sind die Nullstellen von f′ – sie liegen auf der x-Achse." }] };
    const n2 = { gap: "gridpoint" as const, label: "N₂", answer: [d + 1, 0] as Pt, accept: [[d - 1, 0]] as Pt[], distinctFrom: [0] };
    const explanation = `f hat bei x = ${t(d - 1)} und x = ${t(d + 1)} waagerechte Tangenten: f′ hat dort Nullstellen. f′ ist eine Parabel, ${k > 0 ? "nach oben" : "nach unten"} geöffnet, mit dem Scheitel (${t(d)} | ${t(-k)}).`;
    return { context: "skizzieren2", steps: [
      step("Setze die beiden Punkte, an denen f′ null ist.", [coord(W, { graphs: [g], place: [n1, n2] })], `Bei welchen x-Werten hat f einen Hoch- und einen Tiefpunkt? Dort ist f′ = 0.`, explanation, [
        wl("Waagerechte Tangenten", `f hat bei x = ${t(d - 1)} und x = ${t(d + 1)} waagerechte Tangenten.`), wl("Nullstellen von f′", `Also ist f′(${t(d - 1)}) = 0 und f′(${t(d + 1)}) = 0: zwei Punkte auf der x-Achse.`),
      ]),
      step("Zeichne den Graphen von f′.", [coord(W, { graphs: [g], points: [{ at: [d - 1, 0], label: "N₁" }, { at: [d + 1, 0], label: "N₂" }], draw: [{ gap: "curve", kind: "parabola", answer: { a: k, d, e: -k }, zeros: [d - 1, d + 1], label: "f′", snap: 0.5 }] })],
        `Verbinde die Nullstellen bei x = ${t(d - 1)} und x = ${t(d + 1)}: Welche Öffnung muss die Parabel haben?`, explanation, [
          wl("Form", `f′ ist eine Parabel mit den Nullstellen ${t(d - 1)} und ${t(d + 1)}; der Scheitel liegt mittig bei x = ${t(d)}.`), wl("Öffnung", `Links von x = ${t(d - 1)} ${k > 0 ? "steigt" : "fällt"} f: f′ ist dort ${k > 0 ? "positiv" : "negativ"}. Die Parabel ist ${k > 0 ? "nach oben" : "nach unten"} geöffnet.`),
          wl("Zeichnen", `Den Scheitel setzt du mittig bei x = ${t(d)}, ${k > 0 ? "unterhalb" : "oberhalb"} der x-Achse. Die Parabel geht durch N₁ und N₂. Wie tief der Scheitel genau liegt, ist für die Skizze egal. Genau gerechnet liegt er bei (${t(d)} | ${t(-k)}).`),
        ]),
    ] };
  }
  const { k, d, e } = retry(() => ({ k: pick(rng, [1 / 3, 2 / 3, -1 / 3]), d: randInt(rng, -3, 3), e: randInt(rng, -3, 3) }));
  const f = fromPoly(cubicPoly(k, d, e));
  const a = r6(3 * k);
  const explanation = `f hat bei x = ${t(d)} einen Sattelpunkt: f′ ist dort gleich 0, aber davor und danach ${a > 0 ? "positiv" : "negativ"}. f′(x) = ${a === 1 ? "" : a === -1 ? "−" : t(a) + "·"}(x ${d < 0 ? "+" : "−"} ${t(Math.abs(d))})²: Parabel mit dem Scheitel (${t(d)} | 0), ${a > 0 ? "nach oben" : "nach unten"} geöffnet.`;
  return { context: "skizzieren3", steps: [step("Zeichne den Graphen von f′.", [coord(W, { graphs: [{ fn: f.fn, label: "f" }], draw: [{ gap: "curve", kind: "parabola", answer: { a, d, e: 0 }, label: "f′", snap: 1 }] })],
    `Der Sattelpunkt von f liegt bei y = ${t(e)}. Wie steil ist f eine Einheit daneben?`, explanation, [
      wl("Sattelpunkt", `f hat bei x = ${t(d)} eine waagerechte Tangente und steigt bzw. fällt auf beiden Seiten: f′ hat dort eine Nullstelle ohne Vorzeichenwechsel.`),
      wl("Form", `f′ ist eine Parabel mit dem Scheitel auf der x-Achse, ${a > 0 ? "nach oben" : "nach unten"} geöffnet.`),
      wl("Steilheit", `Eine Einheit neben dem Sattelpunkt hat die Tangente die Steigung ${t(a)}: f′(${t(d + 1)}) = ${t(a)}.`),
    ], [coord(W, { graphs: [{ fn: f.fn, label: "f" }], dots: [[d, e]] })])] };
}

// ableitung-aussagen-f-fstrich -------------------------------------------------------

function aussagenFFstrich(level: Level, rng: Rng): Draft {
  if (level === 1) return aussagen1(rng);
  if (level === 2) return aussagen2(rng);
  return aussagen3(rng);
}

function aussagen1(rng: Rng): Draft {
  const T: ((r: Rng) => { line: Inline[]; ans: number; mistakes: Mistake[]; why: string })[] = [
    (r) => { const m = nz(r, -5, 5), b = nz(r, -5, 5); return { line: [`f(x) = ${m === 1 ? "" : m === -1 ? "−" : t(m)}x ${b < 0 ? "−" : "+"} ${t(Math.abs(b))}, dann f′(x) = `], ans: m, mistakes: [mis(b, "f′(x) ist die Steigung, nicht der Achsenabschnitt.", "Die Zahl ohne x ist der y-Achsenabschnitt. Die Ableitung einer Geraden ist ihre Steigung.", "aussage.abschnitt", { tag: "Achsenabschnitt", short: "Steigung, nicht Achsenabschnitt.", row: 0 })], why: `Die Gerade hat die Steigung ${t(m)}.` }; },
    (r) => { const c = nz(r, -6, 6); return { line: [`f(x) = ${t(c)} (konstant), dann f′(x) = `], ans: 0, mistakes: [mis(c, "f′ einer Konstanten ist 0, nicht die Konstante.", "Eine waagerechte Gerade hat die Steigung 0. Der Funktionswert ist etwas anderes.", "aussage.konstante", { tag: "Konstante statt Steigung", short: "Waagerecht: Steigung null.", row: 0 })], why: "Der Graph ist waagerecht, die Steigung ist 0." }; },
    (r) => { const b = randInt(r, -3, 4), m = nz(r, -4, 4), x1 = randInt(r, 1, 3), y1 = b + m * x1; return { line: [`Der Graph von f ist eine Gerade durch (0 | ${t(b)}) und (${x1} | ${t(y1)}). Dann ist f′(x) = `], ans: m, mistakes: [mis(y1, "Das ist ein Funktionswert. Gesucht ist die Steigung der Geraden.", "Die Steigung ist Änderung von y durch Änderung von x.", "aussage.wert", { tag: "Wert statt Steigung", short: "Steigung aus zwei Punkten.", row: 0 })], why: `Steigung: (${t(y1)} − ${tp(b)}) : ${x1} = ${t(m)}.` }; },
    (r) => { const m = nz(r, -5, 5); return { line: [`f(x) = ${m === 1 ? "" : m === -1 ? "−" : t(m)}x, dann f′(x) = `], ans: m, mistakes: [mis(0, "Eine Gerade durch den Ursprung hat die Steigung m – nicht 0.", "f(x) = mx ist eine Ursprungsgerade mit der Steigung m.", "aussage.prop", { tag: "null", short: "Steigung m.", row: 0 })], why: `Die Steigung ist ${t(m)}.` }; },
    (r) => { const m = nz(r, -4, 4), x0 = randInt(r, 1, 6); return { line: [`Der Graph von f ist eine Gerade mit der Steigung ${t(m)}. Dann ist f′(${x0}) = `], ans: m, mistakes: [mis(x0, "Gesucht ist die Steigung, nicht die Stelle.", "Bei einer Geraden ist die Ableitung überall gleich der Steigung.", "aussage.stelle", { tag: "Stelle genannt", short: "Überall gleich der Steigung.", row: 0 })], why: "Bei einer Geraden ist die Ableitung an jeder Stelle gleich der Steigung." }; },
    (r) => { const b = nz(r, -6, 6), m = nz(r, -5, 5); return { line: [`f(x) = ${t(b)} ${m < 0 ? "−" : "+"} ${Math.abs(m) === 1 ? "" : t(Math.abs(m))}x, dann f′(x) = `], ans: m, mistakes: [mis(b, "f′(x) ist die Steigung, nicht der Achsenabschnitt.", "Die Zahl ohne x ist der y-Achsenabschnitt.", "aussage.abschnitt", { tag: "Achsenabschnitt", short: "Steigung, nicht Achsenabschnitt.", row: 0 })], why: `Der Faktor vor x ist ${t(m)}.` }; },
  ];
  const picks = sample(rng, [0, 1, 2, 3, 4, 5], 3).map((i) => T[i](rng));
  const content: Content[] = picks.map((p) => ({ t: "text", parts: [...p.line, num(p.ans, { mistakes: p.mistakes })] }));
  return { context: "aussagen1", steps: [step("Ergänze die Ableitung.", content, `Bei einer Geraden ist f′ überall ihre Steigung. Lies sie aus den Punkten, der Angabe oder der Zahl vor dem x ab; waagerecht heißt 0.`, picks.map((p) => p.why).join(" "), [
    wl("Gerade erkennen", "Alle drei Graphen sind Geraden. Die Ableitung einer Geraden ist an jeder Stelle ihre Steigung."),
    wl("Steigung bestimmen", picks.map((p, i) => `(${i + 1}) ${p.why}`).join(" ")),
  ])] };
}

function aussagen2(rng: Rng): Draft {
  const { a, v, e } = retry(() => ({ a: pick(rng, [0.5, -0.5, 1, -1]), v: randInt(rng, -2, 2), e: randInt(rng, -3, 3) }));
  const f = fromPoly(parabolaPoly(a, v, e));
  const fp = (x: number) => 2 * a * (x - v);
  const flags = quota(rng, 4, 0.45);
  const others = (n: number, avoid: number[]) => { const c = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => !avoid.includes(x)); return sample(rng, c, n); };
  const items: { text: string; truth: boolean; why: string }[] = [];
  // 1: Vorzeichen an einer Stelle
  { const p = others(1, [v])[0]; const pos = fp(p) > 0; const claimPos = flags[0] ? pos : !pos; items.push({ text: `f′(${t(p)}) ${claimPos ? ">" : "<"} 0`, truth: flags[0], why: `Bei x = ${t(p)} ${pos ? "steigt" : "fällt"} der Graph: f′(${t(p)}) ${pos ? ">" : "<"} 0.` }); }
  // 2: waagerechte Tangente
  { const b = flags[1] ? v : others(1, [v])[0]; items.push({ text: `Bei x = ${t(b)} hat f eine waagerechte Tangente, also ist f′(${t(b)}) = 0`, truth: flags[1], why: b === v ? `Bei x = ${t(v)} liegt der Scheitel: waagerechte Tangente, f′ = 0.` : `Bei x = ${t(b)} liegt nicht der Scheitel (x = ${t(v)}), die Tangente ist dort nicht waagerecht.` }); }
  // 3: Vergleich f′(p) ? f′(q)
  { const [p, q] = others(2, []); const bigger = fp(p) > fp(q); const claim = flags[2] ? bigger : !bigger; items.push({ text: `f′(${t(p)}) ist ${claim ? "größer" : "kleiner"} als f′(${t(q)})`, truth: flags[2], why: `f′(${t(p)}) = ${t(fp(p))} und f′(${t(q)}) = ${t(fp(q))}: f′(${t(p)}) ist ${bigger ? "größer" : "kleiner"}.` }); }
  // 4: Nullstelle von f′
  { const d = flags[3] ? v : others(1, [v])[0]; items.push({ text: `f′ hat bei x = ${t(d)} eine Nullstelle`, truth: flags[3], why: d === v ? `f′(${t(v)}) = 0, also hat f′ dort eine Nullstelle.` : `f′(${t(d)}) = ${t(fp(d))} ≠ 0.` }); }
  const order = shuffle(rng, [0, 1, 2, 3]);
  const W = { xMin: -6, xMax: 6, yMin: Math.min(-2, Math.floor(e) - 2), yMax: Math.max(6, e + 6) } as Window;
  const W2 = windowOf([[v, e], [-4, f.f(-4)], [4, f.f(4)]].filter((p) => Math.abs(p[1]) < 9) as Pt[], { pad: 2, maxSpan: 16 }) ?? W;
  const sels = order.map((i) => sel(["wahr", "falsch"], items[i].truth ? 0 : 1, [{ option: items[i].truth ? 1 : 0, message: "Prüfe die Aussage am Graphen von f: Wo ist die Tangente waagerecht, wo steigt oder fällt f?", why: items[i].why, tag: "falsch beurteilt", short: items[i].why, row: 1 }]));
  const content: Content[] = [coord({ ...W2, xMin: -6, xMax: 6 }, { graphs: [{ fn: f.fn, label: "f" }] }), ...order.map((i, k) => ({ t: "text" as const, parts: [`${items[i].text}: `, sels[k]] as Inline[] }))];
  return { context: "aussagen2", steps: [step("Entscheide für jede Aussage, ob sie wahr oder falsch ist.", content, `Prüfe jede Aussage am Graphen: Wo ist die Tangente waagerecht? Wo steigt oder fällt f?`, order.map((i) => `„${items[i].text}“ ist ${items[i].truth ? "wahr" : "falsch"}.`).join(" "), [
    wl("Graph lesen", `f hat bei x = ${t(v)} den Scheitel, dort ist die Tangente waagerecht. Links ${a > 0 ? "fällt" : "steigt"} f, rechts ${a > 0 ? "steigt" : "fällt"} f.`),
    wl("Aussagen prüfen", order.map((i) => `„${items[i].text}“: ${items[i].why}`).join(" ")),
  ])] };
}

function aussagen3(rng: Rng): Draft {
  const W: Window = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
  const para = coin(rng);
  const yes = coin(rng, 0.4);
  let f: Fn, gTrue: number[], gBad: { poly: number[]; reason: string; key: string }[], v = 0, reasonYes: string;
  if (para) {
    const a = pick(rng, [0.5, -0.5, 1, -1]); v = randInt(rng, -2, 2); const e = randInt(rng, -3, 3);
    f = fromPoly(parabolaPoly(a, v, e)); gTrue = derive(parabolaPoly(a, v, e));
    const s = pick(rng, [-2, -1, 1, 2]);
    gBad = [
      { key: "nullstelle", poly: scale(shiftX([0, 1], v + s), 2 * a), reason: `Nein: f hat bei x = ${t(v)} eine waagerechte Tangente, g hat dort keine Nullstelle.` },
      { key: "vorzeichen", poly: scale(shiftX([0, 1], v), -2 * a), reason: `Nein: Rechts von x = ${t(v)} ${a > 0 ? "steigt f, g ist dort aber negativ" : "fällt f, g ist dort aber positiv"}.` },
      { key: "grad", poly: parabolaPoly(a, v, 0), reason: "Nein: Die Ableitung einer Parabel ist eine Gerade – g ist aber keine Gerade." },
    ];
    reasonYes = `Ja: g hat bei x = ${t(v)} eine Nullstelle, dort hat f eine waagerechte Tangente, und die Vorzeichen von g passen zum Steigen und Fallen von f.`;
  } else {
    const k = pick(rng, [1, -1, 0.5, -0.5]); v = randInt(rng, -2, 2); const e = randInt(rng, -2, 2);
    f = fromPoly(waveCubicPoly(k, v, e)); gTrue = derive(waveCubicPoly(k, v, e));
    gBad = [
      { key: "nullstelle", poly: scale(shiftX([-1, 0, 1], v + 1), k), reason: `Nein: f hat waagerechte Tangenten bei x = ${t(v - 1)} und x = ${t(v + 1)}, g hat dort keine Nullstellen.` },
      { key: "vorzeichen", poly: scale(gTrue, -1), reason: `Nein: Links von x = ${t(v - 1)} ${k > 0 ? "steigt" : "fällt"} f, g ist dort aber ${k > 0 ? "negativ" : "positiv"}.` },
      { key: "grad", poly: scale(shiftX([0, 1], v), k), reason: "Nein: Die Ableitung einer Funktion dritten Grades ist eine Parabel – g ist aber eine Gerade." },
    ];
    reasonYes = `Ja: g hat bei x = ${t(v - 1)} und x = ${t(v + 1)} Nullstellen – dort hat f waagerechte Tangenten –, und die Vorzeichen von g passen zum Steigen und Fallen von f.`;
  }
  const bad = pick(rng, gBad);
  const gPoly = yes ? gTrue : bad.poly;
  const right = yes ? reasonYes : bad.reason;
  const filler = "Nein: g schneidet die y-Achse, f′ müsste sie im Ursprung schneiden.";
  const wrongs = yes ? [...gBad.filter((b) => b.key !== "vorzeichen").map((b) => b.reason), "Ja: g und f schneiden die y-Achse an derselben Stelle."] : [...gBad.filter((b) => b.key !== bad.key && (bad.key === "vorzeichen" || b.key !== "vorzeichen")).map((b) => b.reason), reasonYes, filler];
  const opts2 = shuffle(rng, [right, ...wrongs.slice(0, 3)]);
  const mistWhy = (w: string) => w === gBad[0].reason && (yes || (bad.key === "grad" && para))
    ? `g hat bei ${para ? `x = ${t(v)}` : `x = ${t(v - 1)} und x = ${t(v + 1)}`} sehr wohl eine Nullstelle – prüfe stattdessen, ob die Vorzeichen von g zum Steigen und Fallen von f passen.`
    : "Diese Begründung passt nicht zu den beiden Graphen.";
  const mist2 = wrongs.slice(0, 3).map((w) => ({ option: opts2.indexOf(w), message: "Vergleiche Nullstellen und Vorzeichen von g mit den waagerechten Tangenten und dem Steigen bzw. Fallen von f.", why: mistWhy(w), tag: "falsche Begründung", short: "Nullstellen und Vorzeichen vergleichen.", row: 1 }));
  const g = coord(W, { graphs: [{ fn: f.fn, label: "f", color: "muted" }, { fn: gfn(gPoly), label: "g", color: "accent" }] });
  const opts1 = ["ja", "nein"];
  const explanation = yes ? "Ja: Die Nullstellen von g liegen bei den waagerechten Tangenten von f, und die Vorzeichen passen." : bad.reason;
  return { context: "aussagen3", steps: [
    step("Kann g die Ableitung von f sein?", [g, { t: "choice", options: opts1, answer: [yes ? 0 : 1], mistakes: [{ option: yes ? 1 : 0, message: "Vergleiche die Nullstellen von g mit den Stellen, an denen f eine waagerechte Tangente hat.", why: "Wenn g die Ableitung von f ist, muss g dort null sein, wo f waagerechte Tangenten hat – und das Vorzeichen muss zum Steigen oder Fallen von f passen.", tag: "falsch beurteilt", short: "Nullstellen und Vorzeichen prüfen.", row: 1 }] }],
      `Prüfe: Ist g ${para ? "an der waagerechten Tangente" : "an den 2 waagerechten Tangenten"} von f gleich 0? Passt das Vorzeichen von g dort, wo f steigt oder fällt?`, explanation, [
        wl("Waagerechte Tangenten von f", `f hat ${para ? `bei x = ${t(v)}` : `bei x = ${t(v - 1)} und x = ${t(v + 1)}`} eine waagerechte Tangente. Dort müsste g null sein.`), wl("Prüfen", explanation),
      ]),
    step("Wähle die passende Begründung.", [g, { t: "choice", options: opts2, answer: [opts2.indexOf(right)], mistakes: mist2 }], `Prüfe 2 Dinge: Nullstellen von g ${para ? "an der waagerechten Tangente" : "an den 2 waagerechten Tangenten"} und das Vorzeichen beim Steigen oder Fallen.`, explanation, [
      wl("Nullstellen", "Die Nullstellen der Ableitung sind die Stellen mit waagerechter Tangente."), wl("Vorzeichen", "Wo f steigt, ist die Ableitung positiv; wo f fällt, negativ."),
    ]),
  ] };
}

// ableitung-verschiebung-spiegelung -------------------------------------------------

const signed = (v: number) => (v < 0 ? `− ${t(-v)}` : `+ ${t(v)}`);

function verschiebungSpiegelung(level: Level, rng: Rng): Draft {
  const W: Window = { xMin: -5, xMax: 5, yMin: -7, yMax: 7 };
  const wave = randWave(rng, [1, -1, 0.5, -0.5], [-1, 1]);
  const para = randPara(rng, [0.5, -0.5, 1, -1], [-1, 1], [-2, 2]);
  const pf = level === 2 ? { poly: waveCubicPoly(wave.k, wave.d, wave.e) } : coin(rng) ? { poly: parabolaPoly(para.a, para.d, para.e) } : { poly: waveCubicPoly(wave.k, wave.d, wave.e) };
  const fp = pf.poly, dfp = derive(fp);
  const plain = (opts: string[], right: number, msgs: Record<number, [string, string, string]>) => {
    const order = shuffle(rng, opts.map((_, i) => i));
    const options = order.map((i) => opts[i]);
    return { t: "choice" as const, options, answer: [order.indexOf(right)], mistakes: order.flatMap((i, pos) => (i === right || !msgs[i] ? [] : [{ option: pos, message: msgs[i][0], why: msgs[i][1], tag: msgs[i][2], short: msgs[i][0], row: 1 }])) };
  };
  if (level === 1) {
    const c = pick(rng, [1, 2, 3, -1, -2, -3]);
    const g = add2(fp, [c]);
    const right = "g′ = f′";
    const r = plain([right, `g′ = f′ ${signed(c)}`, `g′ = f′ ${signed(-c)}`, `g′ = ${t(c)} · f′`], 0, {
      1: ["Nach oben oder unten verschoben ändert sich die Steigung nicht, nur die Höhe.", "Eine Verschiebung in y-Richtung verändert die Steigungen der Tangenten nicht: Die Tangenten wandern nur mit.", "y-Verschiebung auf f′ übertragen"],
      2: ["Nach oben oder unten verschoben ändert sich die Steigung nicht, nur die Höhe.", "Eine Verschiebung in y-Richtung verändert die Steigungen der Tangenten nicht.", "y-Verschiebung auf f′ übertragen"],
      3: ["Die Steigung wird nicht mit der Verschiebung multipliziert.", "Bei einer Verschiebung bleiben die Tangentensteigungen gleich.", "falsch verrechnet"],
    });
    return { context: "verschiebung1", steps: [step("Wie hängt g′ mit f′ zusammen?", [text(`g(x) = f(x) ${signed(c)}`), coord(W, { graphs: [{ fn: polyFn(norm(fp)), label: "f", color: "muted" }, { fn: polyFn(norm(g)), label: "g", color: "accent" }] }), r],
      `g ist um ${t(Math.abs(c))} nach ${c > 0 ? "oben" : "unten"} verschoben. Was passiert dabei mit der Steigung der Tangente?`, `Die Verschiebung in y-Richtung ändert die Steigungen nicht: g′ = f′.`, [
        wl("Verschiebung beurteilen", `g entsteht aus f durch Verschieben um ${t(Math.abs(c))} nach ${c > 0 ? "oben" : "unten"}. Der Graph hat dieselbe Form.`), wl("Folgerung", "Gleiche Form heißt gleiche Steigungen an entsprechenden Stellen: g′(x) = f′(x)."),
      ])] };
  }
  if (level === 2) {
    const dd = pick(rng, [1, 2, 3, -1, -2, -3]);
    const g = shiftX(fp, dd);                    // g(x) = f(x − dd)
    const wrap = (p: number[], colour: "accent" | "muted") => ({ fn: polyFn(norm(p)), color: colour });
    const cands: { key: string; p: number[] }[] = [
      { key: "richtig", p: shiftX(dfp, dd) },
      { key: "unveraendert", p: dfp },
      { key: "falsche-richtung", p: shiftX(dfp, -dd) },
      { key: "y-verschiebung", p: add2(dfp, [dd]) },
    ];
    const order = shuffle(rng, [0, 1, 2, 3]);
    const cards = order.map((i) => coord(W, { graphs: [wrap(dfp, "muted"), wrap(cands[i].p, "accent")] }));
    const msg: Record<string, [string, string, string]> = {
      unveraendert: ["Die Tangenten wandern mit dem Graphen mit – f′ bleibt nicht an derselben Stelle.", "Wird der Graph in x-Richtung verschoben, verschieben sich auch die Stellen mit waagerechter Tangente.", "keine Verschiebung"],
      "falsche-richtung": ["Prüfe die Richtung: f(x − d) verschiebt den Graphen nach rechts, wenn d positiv ist.", "Achtung: g(x − d) verschiebt f nach rechts – die Tangenten wandern mit, also ist auch f′ nach rechts verschoben (g′(x) = f′(x − d)). Das gezeigte Kärtchen gehört zu einer Verschiebung nach links.", "falsche Richtung"],
      "y-verschiebung": ["Die Verschiebung von f in x-Richtung verschiebt f′ auch in x-Richtung, nicht nach oben.", "Du hast die x-Verschiebung als y-Verschiebung von f′ gelesen.", "x mit y verwechselt"],
    };
    const mist = order.flatMap((i, pos) => (i === 0 ? [] : [{ option: pos, message: msg[cands[i].key][0], why: msg[cands[i].key][1], tag: msg[cands[i].key][2], short: msg[cands[i].key][0], row: 1, code: "verschiebung." + cands[i].key }]));
    const dir = dd > 0 ? "rechts" : "links";
    return { context: "verschiebung2", steps: [step("Welches Kärtchen zeigt g′ (grün)? In den Kärtchen ist f′ grau.", [text(`g(x) = f(x ${dd < 0 ? "+" : "−"} ${Math.abs(dd)})`), coord(W, { graphs: [{ fn: polyFn(norm(fp)), label: "f", color: "muted" }, { fn: polyFn(norm(g)), label: "g", color: "accent" }] }), { t: "choice", options: LETTERS.slice(0, 4), answer: [order.indexOf(0)], cards, mistakes: mist }],
      `g ist um ${t(Math.abs(dd))} nach ${dir} verschoben. Wohin wandert dabei die Tangente?`, `g ist um ${Math.abs(dd)} nach ${dir} verschoben, also ist auch g′ um ${Math.abs(dd)} nach ${dir} verschoben.`, [
        wl("Verschiebung erkennen", `g(x) = f(x ${dd < 0 ? "+" : "−"} ${Math.abs(dd)}) verschiebt den Graphen von f um ${Math.abs(dd)} nach ${dir}.`), wl("Tangenten wandern mit", `Mit dem Graphen wandern alle Tangenten mit. Also liegt jede Tangentensteigung ${Math.abs(dd)} weiter ${dir}: g′(x) = f′(x ${dd < 0 ? "+" : "−"} ${Math.abs(dd)}).`),
      ])] };
  }
  // Stufe 3
  const g1 = scale(fp, -1);
  const c = pick(rng, [1, 2, -1, -2]);
  const g2 = add2(scale(fp, -1), [c]);
  const r1 = plain(["g′(x) = −f′(x)", "g′(x) = f′(x)", "g′(x) = f′(−x)", "g′(x) = 1 − f′(x)"], 0, {
    1: ["Wird der Graph an der x-Achse gespiegelt, steigt er dort, wo f fiel – das Vorzeichen der Steigung kehrt sich um.", "Die Spiegelung an der x-Achse vertauscht Steigen und Fallen.", "Vorzeichen nicht umgekehrt"],
    2: ["Gespiegelt wird an der x-Achse (nach unten), nicht an der y-Achse.", "f′(−x) gehört zu einer Spiegelung an der y-Achse.", "falsche Achse"],
    3: ["Eine Spiegelung verändert nur das Vorzeichen, sie addiert keine Zahl.", "Es kommt keine Konstante dazu.", "Konstante erfunden"],
  });
  const r2 = plain(["g′(x) = −f′(x)", "g′(x) = f′(x)", `g′(x) = −f′(x) ${signed(c)}`, `g′(x) = f′(x) ${signed(c)}`], 0, {
    1: ["Die Spiegelung kehrt das Vorzeichen der Steigung um.", "g ist an der x-Achse gespiegelt: Steigen und Fallen sind vertauscht.", "Spiegelung vergessen"],
    2: ["Die Verschiebung nach oben oder unten ändert die Steigung nicht – es bleibt bei −f′.", "Die Konstante c verschiebt nur die Höhe von g.", "y-Verschiebung auf g′ übertragen"],
    3: ["Die Verschiebung ändert die Steigung nicht, und die Spiegelung kehrt das Vorzeichen um.", "Du hast weder Spiegelung noch Verschiebung richtig berücksichtigt.", "beides falsch"],
  });
  const gr = (p: number[]) => coord(W, { graphs: [{ fn: polyFn(norm(fp)), label: "f", color: "muted" }, { fn: polyFn(norm(p)), label: "g", color: "accent" }] });
  return { context: "verschiebung3", steps: [
    step("Wie hängt g′ mit f′ zusammen?", [text("g(x) = −f(x)"), gr(g1), r1], `Was wird bei der Spiegelung an der x-Achse aus dem Vorzeichen jeder Steigung? Nenne ein Beispiel aus dem Graphen.`, "g ist an der x-Achse gespiegelt: Steigen und Fallen vertauschen sich, also g′ = −f′.", [
      wl("Spiegelung deuten", "Bei der Spiegelung an der x-Achse wird jedes Steigen zum Fallen und umgekehrt."), wl("Folgerung", "Die Steigung kehrt ihr Vorzeichen um: g′ = −f′."),
    ]),
    step("Wie hängt g′ jetzt mit f′ zusammen?", [text(`g(x) = −f(x) ${signed(c)}`), gr(g2), r2], `Erst spiegeln, dann um ${t(Math.abs(c))} verschieben: Welcher Schritt ändert das Vorzeichen der Steigung?`, "Die Spiegelung kehrt das Vorzeichen um, die Verschiebung ändert nichts: g′ = −f′.", [
      wl("Zwei Schritte trennen", "Erst wird f gespiegelt (Steigung ändert das Vorzeichen), dann verschoben (Steigung bleibt)."), wl("Folgerung", "g′ = −f′."),
    ]),
  ] };
}
const add2 = (p: number[], q: number[]): number[] => { const n = Math.max(p.length, q.length); return Array.from({ length: n }, (_, i) => (p[i] ?? 0) + (q[i] ?? 0)); };

// ableitung-f-f-strich-ablesen ---------------------------------------------------------

function ffStrichAblesen(level: Level, rng: Rng): Draft {
  const useWave = level === 3;
  let poly: number[], d = 0;
  let info: { a?: number; k?: number; e: number };
  if (useWave) { const w = randWave(rng, level === 3 ? [1, -1] : [1, -1, 0.5, -0.5], [-1, 1]); poly = waveCubicPoly(w.k, w.d, w.e); d = w.d; info = { k: w.k, e: w.e }; }
  else { const p = retry(() => { const q = randPara(rng, [0.5, -0.5, 1, -1], [-3, 3], [-3, 3]); return level === 2 && q.a === 0.5 && q.d === 0 ? null : q; }); poly = parabolaPoly(p.a, p.d, p.e); d = p.d; info = { a: p.a, e: p.e }; }
  const f = fromPoly(poly), fs = f.deriv!;
  const Wf: Window = { xMin: -6, xMax: 6, yMin: -6, yMax: 8 };
  let Wd: Window = { xMin: -6, xMax: 6, yMin: -8, yMax: 8 };
  const both = (extraTop: Record<string, unknown> = {}, extraBottom: Record<string, unknown> = {}): Content[] => [
    text("Graph von f:"), coord(Wf, { graphs: [{ fn: f.fn, label: "f" }], ...extraTop }),
    text("Graph von f′:"), coord(Wd, { graphs: [{ fn: fs.fn, label: "f′", color: "accent" }], ...extraBottom }),
  ];
  const fT = (x: number) => `f(${tx(x)})`, dT = (x: number) => `f'(${tx(x)})`;
  if (level === 1 || level === 2) {
    // Stelle mit ganzzahligen Werten in beiden Graphen
    const cand = [];
    for (let x = -5; x <= 5; x++) if (onGrid(f, x) && same(fs.f(x), Math.round(fs.f(x))) && Math.abs(f.f(x)) <= 6 && Math.abs(fs.f(x)) <= 7) cand.push(x);
    const s1 = pick(rng, cand.length ? cand : [d]);
    const val = r6(f.f(s1)), slope = r6(fs.f(s1));
    if (level === 1) {
      const fm: Mistake[] = slope !== val ? [mis(slope, "Das ist ein Wert aus dem Graphen von f′. f(x) steht im oberen Graphen.", "Du hast f und f′ vertauscht: Der obere Graph gibt die Funktionswerte von f an.", "ffstrich.vertauscht", { tag: "f und f′ vertauscht", short: "f oben, f′ unten.", row: 0 })] : [];
      const dm: Mistake[] = slope !== val ? [mis(val, "Das ist ein Wert aus dem Graphen von f. f′(x) steht im unteren Graphen.", "Du hast f und f′ vertauscht: Der untere Graph gibt die Werte von f′ an.", "ffstrich.vertauscht", { tag: "f und f′ vertauscht", short: "f′ steht im unteren Graphen.", row: 0 })] : [];
      return { context: "ffstrich1", steps: [step("Lies f und f′ an derselben Stelle ab.", [...both(), mathOf([`${fT(s1)}=`, num(val, { mistakes: fm }), `\\quad ${dT(s1)}=`, num(slope, { mistakes: dm })])], "Welcher der beiden Graphen zeigt die Funktionswerte, welcher die Steigung? Lies jeweils bei x = " + t(s1) + " ab.", `f(${t(s1)}) = ${t(val)} (oberer Graph), f′(${t(s1)}) = ${t(slope)} (unterer Graph).`, [
        wl("Oberer Graph", `Der Graph von f hat bei x = ${t(s1)} den Wert ${t(val)}.`), wl("Unterer Graph", `Der Graph von f′ hat bei x = ${t(s1)} den Wert ${t(slope)}.`),
      ])] };
    }
    // Stufe 2: (1) f'(p) aus dem unteren Graphen, (2) Stelle mit f'(x) = c (nur bei Parabel f: f′ linear)
    const p = pick(rng, cand.length ? cand : [d]);
    const vp = r6(fs.f(p)), fv = r6(f.f(p));
    let xs = 0, cval = 0;
    const okX = (x: number, strict: boolean) => x !== p && Math.abs(fs.f(x)) <= 7 && same(fs.f(x), Math.round(fs.f(x))) && (!strict || !same(fs.f(x), x));
    const xsAll = Array.from({ length: 11 }, (_, i) => i - 5);
    const xsOk = xsAll.filter((x) => okX(x, true)), xsLoose = xsAll.filter((x) => okX(x, false));
    xs = pick(rng, xsOk.length ? xsOk : xsLoose); cval = r6(fs.f(xs));
    const first = step("Lies die Ableitung an einer Stelle ab.", [...both(), mathOf([`${dT(p)}=`, num(vp, { mistakes: fv !== vp ? [mis(fv, "Das ist der Wert von f (oberer Graph). f′ steht im unteren Graphen.", "Du hast im falschen Graphen abgelesen.", "ffstrich.vertauscht", { tag: "falscher Graph", short: "f′ steht im unteren Graphen.", row: 0 })] : [] })])], "Die Steigung von f steht im Graphen von f′. Lies dort bei x = " + t(p) + " ab.", `f′(${t(p)}) = ${t(vp)}.`, [
      wl("Richtigen Graphen wählen", "Die Ableitung f′ wird im unteren Graphen dargestellt."), wl("Ablesen", `Bei x = ${t(p)} hat der Graph von f′ den Wert ${t(vp)}.`),
    ]);
    const second = step("Finde die Stelle zu einem Ableitungswert.", [...both(), mathOf([`${dT(0).replace("(0)", "(x)")}=${tx(cval)}\\ \\Rightarrow\\ x=`, num(xs, { mistakes: [mis(cval, "Das ist der Wert von f′. Gesucht ist die Stelle x.", "Du hast die Höhe statt der Stelle genannt.", "ffstrich.wert-statt-stelle", { tag: "Wert statt Stelle", short: "Die x-Stelle ablesen.", row: 1 })] })])],
      `Wo schneidet die Linie y = ${t(cval)} den Graphen von f′?`, `Bei x = ${t(xs)} hat f′ den Wert ${t(cval)}.`, [
        wl("Höhe suchen", `Im unteren Graphen gehe ich auf der Höhe y = ${t(cval)} waagerecht zum Graphen von f′.`), wl("Stelle ablesen", `Der Graph schneidet diese Höhe bei x = ${t(xs)}.`),
      ]);
    return { context: "ffstrich2", steps: [first, second] };
  }
  // Stufe 3
  const k = info.k!;
  const w = pick(rng, [2, 3]);
  const c = r6(k * (w * w - 1));
  const answers = [d - w, d + w];
  // Der Graph von f′ darf nicht genau auf der gesuchten Höhe aus dem Bild laufen (sonst zeigen die Kurvenenden die Lösung)
  if (Math.abs(c) > 6) Wd = k > 0 ? { xMin: -6, xMax: 6, yMin: -4, yMax: 12 } : { xMin: -6, xMax: 6, yMin: -12, yMax: 4 };
  const sol: SolutionSet = { t: "solset", answer: answers, fields: 2, noEmpty: true, allLabel: false, signed: true, mistakes: [{ value: c, message: "Das ist der Wert von f′. Gesucht sind die Stellen x, an denen f′ diesen Wert annimmt.", why: "Du hast die Höhe statt der Stellen genannt.", tag: "Wert statt Stelle", short: "Die x-Stellen ablesen.", row: 1 }] };
  return { context: "ffstrich3", steps: [step(`Finde alle Stellen mit f′(x) = ${t(c)}.`, [...both(), text(`Stellen mit f′(x) = ${t(c)}:`), sol], `Wo schneidet die Linie y = ${t(c)} den unteren Graphen? Wie viele Schnittpunkte gibt es?`, `f′(x) = ${t(c)} gilt bei x = ${t(d - w)} und bei x = ${t(d + w)}.`, [
    wl("Höhe festlegen", `Im unteren Graphen suche ich die Punkte auf der Höhe y = ${t(c)}.`), wl("Beide Schnittpunkte", `Die Parabel hat zwei Punkte auf dieser Höhe: x = ${t(d - w)} und x = ${t(d + w)}.`),
  ], [coord(Wd, { graphs: [{ fn: fs.fn, label: "f′", color: "accent" }], hlines: [{ y: c, color: "muted" }] })])] };
}

// ===========================================================================
// h-Methode (ableitung-grenzwert-h, ableitung-funktion-herleiten): Terme in h bzw. x und h

/** Term-Feld-Text schön setzen: Minus, Leerzeichen um + und − */
const nice = (s: string) => s.replace(/^-/, "−").replace(/(.)-/g, "$1 − ").replace(/\+/g, " + ");
type Mono = [coef: number, input: string, tex: string];
const cfIn = (v: number) => { const r = ratio(Math.abs(v), 12); return r && r[1] > 1 ? `${r[0]}/${r[1]}` : String(r6(Math.abs(v))).replace(".", ","); };
const cfTex = (v: number) => { const r = ratio(Math.abs(v), 12); return r && r[1] > 1 ? `\\frac{${r[0]}}{${r[1]}}` : tx(Math.abs(v)); };
/** Summe von Gliedern als Term-Feld-Text und als TeX (Nullen fallen weg, Koeffizient 1 entfällt bei Variablen) */
function sumOf(ms: Mono[]): { inp: string; tex: string } {
  const list = ms.filter(([c]) => !same(c, 0));
  if (!list.length) return { inp: "0", tex: "0" };
  let inp = "", tex = "";
  list.forEach(([c, i, x], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const plain = i === "" ? cfIn(c) : Math.abs(c) === 1 ? i : cfIn(c) + i;
    const texc = i === "" ? cfTex(c) : Math.abs(c) === 1 ? x : cfTex(c) + x;
    inp += sign + plain; tex += sign + texc;
  });
  return { inp, tex };
}
const mono = (c: number, inp: string, tex: string): Mono => [c, inp, tex];
const H = (c: number) => mono(c, "h", "h"), H2 = (c: number) => mono(c, "h²", "h^{2}"), K = (c: number) => mono(c, "", "");
const X = (c: number) => mono(c, "x", "x"), X2 = (c: number) => mono(c, "x²", "x^{2}"), XH = (c: number) => mono(c, "xh", "xh");

function termGap(answer: string, form: "combined" | "no-division" | undefined, vars: string[], mistakes: { term: string; message: string; why?: string; tag?: string; short?: string; row?: number; code?: string }[] = [], width?: number): Inline {
  return { gap: "term", answer, vars, fraction: true, ...(form ? { form } : {}), ...(mistakes.length ? { mistakes: mistakes.map((m) => ({ ...m, row: m.row ?? 0 })) } : {}), ...(width ? { width } : {}) } as Inline;
}
const slotMath = (tex: string, slots: Inline[]): Content => ({ t: "math", tex, slots: slots as never });
const limTex = (inner: string) => `\\lim_{h\\to 0}\\left(${inner}\\right)`;

// ableitung-grenzwert-h ---------------------------------------------------------------

function grenzwertH(level: Level, rng: Rng): Draft {
  let poly: number[], x0: number, a: number, b = 0, c = 0;
  if (level === 1) { a = pick(rng, [1, 2, 3, -1, -2]); c = pick(rng, [0, 0, 1, -1, 2, -2, 3]); x0 = pick(rng, [1, 2, 3, -1, -2, -3]); poly = [c, 0, a]; }
  else if (level === 2) { a = pick(rng, [1, 2, 3, -1, -2]); b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); c = pick(rng, [0, 0, 1, -2, 3]); x0 = pick(rng, [-3, -2, -1, 1, 2, 3, 0]); poly = [c, b, a]; }
  else { a = pick(rng, [1, 2, 3, -1]); b = pick(rng, [-2, -1, 0, 1, 2]); x0 = pick(rng, [1, 2, 3, -1, -2, -3]); poly = [0, b, 0, a]; }
  const f = fromPoly(poly);
  const head: Content = { t: "math", tex: `f(x)=${f.tex}` };
  const x0t = tx(x0);
  const arg = `${x0t}+h`;
  const limit = r6(f.d(x0));
  const numer = level === 3 ? null : sumOf([H(2 * a * x0 + b), H2(a)]);
  const shortened = level === 3 ? sumOf([K(3 * a * x0 * x0 + b), H(3 * a * x0), H2(a)]) : sumOf([K(2 * a * x0 + b), H(a)]);
  const fx0 = f.f(x0);
  const fLine = `f(${arg})-f(${x0t})`;
  const numerFull = numer ?? sumOf([H(3 * a * x0 * x0 + b), H2(3 * a * x0), mono(a, "h³", "h^{3}")]);
  const explanation = `f(${t(x0)} + h) − f(${t(x0)}) = ${nice(numerFull.inp)}; gekürzt ${nice(shortened.inp)}; für h → 0 bleibt ${t(limit)}.`;
  const zeroMist = mis(0, "Du hast h = 0 schon im Bruch eingesetzt (0 : 0). Erst kürzen, dann h gegen 0.", "Im Bruch steht h im Nenner – dort darf man nicht einfach h = 0 einsetzen. Erst nach dem Kürzen lässt man h gegen 0 gehen.", "hmethode.null-im-bruch", { tag: "h = 0 zu früh", short: "Erst kürzen.", row: 1 });
  const coefMist: Mistake[] = a !== limit ? [mis(a, `Das ist der Koeffizient des ${level === 3 ? "h²-Glieds" : "h-Glieds"}. Bei h → 0 fallen alle Glieder mit h weg – nur der Term ohne h bleibt.`, level === 3 ? "Auch das h²-Glied verschwindet: Übrig bleibt nur der Term ohne h." : "Auch dieses Glied verschwindet: Übrig bleibt nur der Term ohne h.", "hmethode.h-glied", { tag: "h-Glied", short: "Nur das Glied ohne h bleibt.", row: 1 })] : [];
  if (level === 3 && decimals(3 * a * x0, 3) && !same(3 * a * x0, limit) && !same(3 * a * x0, a)) coefMist.push(mis(3 * a * x0, "Das ist der Koeffizient des h-Glieds – auch dieses Glied fällt weg.", "Glieder mit h fallen bei h → 0 weg; nur der Term ohne h bleibt.", "hmethode.h-glied", { tag: "h-Glied", short: "Nur das Glied ohne h bleibt.", row: 1 }));
  const sq = sumOf([K(x0 * x0), H(2 * x0), H2(1)]);
  const sqStep = x0 === 0
    ? "Mit x₀ = 0 ist (x₀ + h)² einfach h²."
    : `Mit x₀ = ${t(x0)} wird (x₀ + h)² = ${t(x0 * x0)} ${2 * x0 > 0 ? "+" : "−"} ${t(Math.abs(2 * x0))}h + h².`;
  const cubeStep = x0 === 0
    ? "Mit x₀ = 0 ist (x₀ + h)³ einfach h³."
    : `Mit x₀ = ${t(x0)} wird (x₀ + h)³ = ${t(x0 ** 3)} + ${t(3 * x0 * x0)}h ${3 * x0 > 0 ? "+" : "−"} ${t(Math.abs(3 * x0))}h² + h³.`;
  const h2Div = `${t(a)}·h² : h = ${t(a)}·h`;
  const fSub = [
    a === 1 ? `(${nice(sq.inp)})` : `${t(a)} · (${nice(sq.inp)})`,
    ...(b !== 0 ? [` ${b > 0 ? "+" : "−"} ${t(Math.abs(b))} · (${t(x0)} + h)`] : []),
    ...(c !== 0 ? [` ${c > 0 ? "+" : "−"} ${t(Math.abs(c))}`] : []),
  ].join("");
  const worked = (): WL[] => level === 3 ? [
    wl("Ausmultiplizieren", `Mit (a + b)³ = a³ + 3a²b + 3ab² + b³ wird (${t(x0)} + h)³ = ${nice(sumOf([K(x0 ** 3), H(3 * x0 * x0), H2(3 * x0), mono(1, "h³", "h^{3}")]).inp)}.`),
    wl("Zähler und Kürzen", `f(${t(x0)} + h) − f(${t(x0)}) = ${nice(numerFull.inp)}; durch h geteilt: ${nice(shortened.inp)}.`),
    wl("Grenzwert", `Für h → 0 fallen die Glieder mit h weg: ${t(limit)}.`),
  ] : [
    wl("Zähler bilden", `Ich setze ${t(x0)} + h in f ein und multipliziere aus: (${t(x0)} + h)² = ${nice(sq.inp)}. Damit ist f(${t(x0)} + h) = ${fSub} = ${nice(sumOf([K(fx0), H(2 * a * x0 + b), H2(a)]).inp)}. Dann ziehe ich f(${t(x0)}) = ${t(fx0)} ab: ${nice(numer!.inp)}.`, `${fLine}=${numer!.tex}`),
    wl("Kürzen", `Jedes Glied enthält h: ${nice(numer!.inp)} geteilt durch h ergibt ${nice(shortened.inp)}.`, `\\frac{${numer!.tex}}{h}=${shortened.tex}`),
    wl("Grenzwert", `Für h → 0 fallen die Glieder mit h weg: ${t(limit)}.`, `${limTex(shortened.tex)}=${tx(limit)}`),
  ];
  const w = worked();
  if (level === 3) {
    const binom = [{ t: "math", tex: "(a+b)^{3}=a^{3}+3a^{2}b+3ab^{2}+b^{3}" } as Content];
    const g1 = termGap(shortened.inp, "no-division", ["h"], [
      { term: sumOf([K(3 * a * x0 * x0 + b), H2(a)]).inp, message: "Das mittlere Glied mit h fehlt: (a + b)³ hat vier Glieder.", why: "Beim Ausmultiplizieren von $(x_0+h)^3$ gehört das Glied mit $x_0^2h$ dazu.", tag: "Glied fehlt", short: "(a + b)³ vollständig.", code: "hmethode.binom3-glied" },
      { term: sumOf([K(3 * a * x0 * x0 + b), H(3 * a * x0)]).inp, message: "Auch das Glied mit h² gehört dazu.", why: "Vom Quadrat von h bleibt nach dem Kürzen noch h².", tag: "Glied fehlt", short: "h² nicht vergessen.", code: "hmethode.h2-fehlt" },
    ], 12);
    const g2 = num(limit, { mistakes: [zeroMist, ...coefMist] });
    return { context: "hmethode3", steps: [
      { ...step("Kürze den Differenzenquotienten.", [head, slotMath(`\\frac{f(${arg})-f(${x0t})}{h}=\\slot{0}`, [g1])], `Setze ${t(x0)} + h für x ein und rechne (${t(x0)} + h)³ aus. Welche vier Glieder entstehen?`, explanation, w.slice(0, 2), binom),
        hintRetry: `${cubeStep} Setze das in f ein und ziehe f(${t(x0)}) ab.` },
      step("Lass h gegen 0 gehen.", [head, slotMath(`${limTex(shortened.tex)}=\\slot{0}`, [g2 as unknown as Inline])], `Wenn h gegen 0 geht: Was passiert mit ${t(a)}·h², was bleibt übrig?`, explanation, [w[2]]),
    ] };
  }
  const g1 = termGap(numer!.inp, "combined", ["h"], [
    ...(a !== 0 && x0 !== 0 ? [{ term: sumOf([K(0), H2(a), H(b)]).inp, message: "Das mittlere Glied fehlt: (a + b)² = a² + 2ab + b².", why: `Beim Ausmultiplizieren von (${t(x0)} + h)² fehlt das Glied 2 · ${tp(x0)} · h.`, tag: "binomische Formel", short: "(a + b)² hat drei Glieder.", code: "hmethode.binom-mittelglied" }] : []),
    ...(!same(fx0, 0) ? [{ term: sumOf([K(fx0), H(2 * a * x0 + b), H2(a)]).inp, message: `Vergiss nicht, f(${t(x0)}) = ${t(fx0)} abzuziehen.`, why: "Im Zähler steht die Differenz f(x₀ + h) − f(x₀), nicht nur f(x₀ + h).", tag: "f(x₀) nicht abgezogen", short: "f(x₀) abziehen.", code: "hmethode.kein-abzug" }] : []),
  ], 12);
  const g2 = termGap(shortened.inp, "no-division", ["h"], [
    { term: sumOf([K(2 * a * x0 + b), H2(a)]).inp, message: "Kürze jedes Glied im Zähler durch h.", why: "Du hast nur das erste Glied durch h geteilt.", tag: "nur ein Glied gekürzt", short: "Jedes Glied durch h.", code: "hmethode.teilweise-gekuerzt", row: 1 },
  ], 12);
  const g3 = num(limit, { mistakes: [zeroMist, ...coefMist] });
  return { context: "hmethode" + level, steps: [
    { ...step("Bilde den Zähler des Differenzenquotienten.", [head, text(`x₀ = ${t(x0)}. Löse die Klammern auf und fasse zusammen.`), slotMath(`${fLine}=\\slot{0}`, [g1])], `Setze ${t(x0)} + h in f(x) ein: Welche Glieder entstehen dabei?`, explanation, w.slice(0, 1)),
      hintRetry: `${sqStep} Setze das in f ein und ziehe f(${t(x0)}) ab.` },
    { ...step("Kürze durch h.", [head, slotMath(`\\frac{${fLine}}{h}=\\frac{${numer!.tex}}{h}=\\slot{0}`, [g2])], `Teile jedes Glied des Zählers durch h. Welches Glied hat danach kein h mehr?`, explanation, w.slice(1, 2)),
      hintRetry: `Teile zuerst das Glied mit h²: ${h2Div}. Das Glied mit h teilst du genauso.` },
    step("Lass h gegen 0 gehen.", [head, slotMath(`${limTex(shortened.tex)}=\\slot{0}`, [g3 as unknown as Inline])], `Wenn h gegen 0 geht: Was passiert mit ${t(a)}·h, was bleibt übrig?`, explanation, w.slice(2, 3)),
  ] };
}

// ableitung-funktion-herleiten ---------------------------------------------------------

function funktionHerleiten(level: Level, rng: Rng): Draft {
  let poly: number[], a: number, b = 0, c = 0;
  if (level === 1) { a = pick(rng, [1, 2, 3, -1, -2, -3, 0.5, -0.5]); c = pick(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4]); poly = [c, 0, a]; }
  else if (level === 2) { a = pick(rng, [1, 2, 3, -1, -2, -3]); b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]); c = pick(rng, [0, 0, 1, -2, 3]); poly = [c, b, a]; }
  else if (coin(rng)) { a = pick(rng, [1, 2, 3, -1]); b = pick(rng, [-3, -2, -1, 0, 1, 2, 3]); poly = [0, b, 0, a]; }
  else { a = pick(rng, [1, 2, -1, -2]); b = pick(rng, [-3, -2, -1, 1, 2, 3]); c = pick(rng, [-3, -2, -1, 1, 2, 3]); poly = [c, b, a]; }
  const cubic = poly.length === 4;
  const f = fromPoly(poly);
  const head: Content = { t: "math", tex: `f(x)=${f.tex}` };
  const numer = cubic ? sumOf([XH(3 * a * 0), H(b)]) : sumOf([XH(2 * a), H2(a), H(b)]);
  const shortened = cubic ? sumOf([X2(3 * a), XH(3 * a), H2(a), K(b)]) : sumOf([X(2 * a), H(a), K(b)]);
  const deriv = cubic ? sumOf([X2(3 * a), K(b)]) : sumOf([X(2 * a), K(b)]);
  const numerFull = cubic ? sumOf([mono(3 * a, "x²h", "x^{2}h"), mono(3 * a, "xh²", "xh^{2}"), mono(a, "h³", "h^{3}"), H(b)]) : numer;
  const explanation = `f(x + h) − f(x) = ${nice(numerFull.inp)}; gekürzt ${nice(shortened.inp)}; für h → 0 ergibt sich f′(x) = ${nice(deriv.inp)}.`;
  const V = ["x", "h"];
  const w = (): WL[] => cubic ? [
    wl("Ausmultiplizieren", `Mit (a + b)³ = a³ + 3a²b + 3ab² + b³ wird (x + h)³ = x³ + 3x²h + 3xh² + h³. Ich ziehe f(x) ab.`),
    wl("Kürzen", `Jedes Glied im Zähler enthält h: durch h geteilt bleibt ${nice(shortened.inp)}.`, `\\frac{f(x+h)-f(x)}{h}=${shortened.tex}`),
    wl("Grenzwert", `Für h → 0 fallen die Glieder mit h weg: f′(x) = ${nice(deriv.inp)}.`, `f'(x)=${limTex(shortened.tex)}=${deriv.tex}`),
  ] : [
    wl("Zähler bilden", `(x + h)² = x² + 2xh + h². Dann ziehe ich f(x) ab: f(x + h) − f(x) = ${nice(numer.inp)}.`, `f(x+h)-f(x)=${numer.tex}`),
    wl("Kürzen", `Jedes Glied enthält h: ${nice(numer.inp)} geteilt durch h ergibt ${nice(shortened.inp)}.`, `\\frac{${numer.tex}}{h}=${shortened.tex}`),
    wl("Grenzwert", `Für h → 0 fallen die Glieder mit h weg: f′(x) = ${nice(deriv.inp)}.`, `f'(x)=${limTex(shortened.tex)}=${deriv.tex}`),
  ];
  const ww = w();
  const sqExpr = "(x + h)² = x² + 2xh + h²";
  const cubeExpr = "(x + h)³ = x³ + 3x²h + 3xh² + h³";
  const h2Div = `${t(a)}·h² : h = ${t(a)}·h`;
  const dropMist = { term: shortened.inp, message: `Der gekürzte Term enthält noch h – erst h → 0 ausführen: f′(x) = ${nice(deriv.inp)} wäre die fertige Ableitung.`, why: "Der gekürzte Differenzenquotient enthält noch h. Die Ableitung entsteht erst, wenn h gegen 0 geht.", tag: "h nicht weggelassen", short: "h gegen 0: Glieder mit h fallen weg.", code: "herleiten.h-bleibt", row: 2 };
  const g3 = termGap(deriv.inp, undefined, V, [dropMist], 12);
  const finalStep = step("Bilde f′(x): Lass h gegen 0 gehen.", [head, slotMath(`f'(x)=${limTex(shortened.tex)}=\\slot{0}`, [g3])], cubic ? `Wenn h gegen 0 geht: Was passiert mit ${t(a)}·h², was bleibt übrig?` : `Wenn h gegen 0 geht: Was passiert mit ${t(a)}·h, was bleibt übrig?`, explanation, [ww[2]]);
  if (level === 3) {
    const g2 = termGap(shortened.inp, "no-division", V, cubic ? [
      { term: sumOf([X2(3 * a), H2(a), K(b)]).inp, message: `Das Glied ${nice(sumOf([XH(3 * a)]).inp)} fehlt: (a + b)³ hat vier Glieder.`, why: `Beim Ausmultiplizieren von (x + h)³ gehört ${nice(sumOf([mono(3 * a, "xh²", "xh^{2}")]).inp)} bzw. nach dem Kürzen ${nice(sumOf([XH(3 * a)]).inp)} dazu.`, tag: "Glied fehlt", short: "(a + b)³ vollständig.", code: "herleiten.binom3", row: 0 },
    ] : [], 14);
    return { context: "herleiten3", steps: [
      { ...step("Kürze den Differenzenquotienten.", [head, slotMath(`\\frac{f(x+h)-f(x)}{h}=\\slot{0}`, [g2])], `Was ergibt ${t(a)} · (x + h)${cubic ? "³" : "²"}? Welche Glieder fallen nach dem Abziehen von f(x) weg?`, explanation, ww.slice(0, 2), cubic ? [{ t: "math", tex: "(a+b)^{3}=a^{3}+3a^{2}b+3ab^{2}+b^{3}" }] : [{ t: "math", tex: "(a+b)^{2}=a^{2}+2ab+b^{2}" }]),
        hintRetry: `Multipliziere aus: ${cubic ? cubeExpr : sqExpr}.${b !== 0 ? " Setze x + h ins Glied mit x ein, dann f(x) abziehen." : " Ziehe dann f(x) ab."}` },
      finalStep,
    ].slice(0, 2) };
  }
  const g1 = termGap(numer.inp, "combined", V, [
    { term: sumOf([H2(a), H(b)]).inp, message: "Das mittlere Glied fehlt: (a + b)² = a² + 2ab + b².", why: "Beim Ausmultiplizieren von (x + h)² fehlt das Glied 2xh.", tag: "binomische Formel", short: "(x + h)² hat drei Glieder.", code: "herleiten.binom-mittelglied", row: 0 },
    { term: sumOf([mono(a, "x²", "x^{2}"), XH(2 * a), H2(a), H(b)]).inp, message: "Vergiss nicht, f(x) abzuziehen.", why: "Im Zähler steht f(x + h) − f(x).", tag: "f(x) nicht abgezogen", short: "f(x) abziehen.", code: "herleiten.kein-abzug", row: 0 },
  ], 14);
  const g2 = termGap(shortened.inp, "no-division", V, [
    { term: sumOf([X(2 * a), H2(a), K(b)]).inp, message: "Kürze jedes Glied im Zähler durch h.", why: "Du hast nur das erste Glied durch h geteilt.", tag: "nur ein Glied gekürzt", short: "Jedes Glied durch h.", code: "herleiten.teilweise-gekuerzt", row: 1 },
  ], 14);
  const aH2 = Math.abs(a) === 1 ? `${a < 0 ? "−" : ""}h²` : `${t(a)}h²`;
  return { context: "herleiten" + level, steps: [
    { ...step("Bilde den Zähler des Differenzenquotienten.", [head, slotMath("f(x+h)-f(x)=\\slot{0}", [g1])], `Was ergibt ${t(a)} · (x + h)²? Welche Glieder fallen nach dem Abziehen von f(x) weg?`, explanation, ww.slice(0, 1)),
      hintRetry: `Multipliziere aus: ${sqExpr}.${b !== 0 ? " Setze x + h ins Glied mit x ein, dann f(x) abziehen." : " Ziehe dann f(x) ab."}` },
    { ...step("Kürze durch h.", [head, slotMath(`\\frac{f(x+h)-f(x)}{h}=\\frac{${numer.tex}}{h}=\\slot{0}`, [g2])], `Jedes Glied enthält h. Was bleibt vom Glied ${aH2} nach dem Teilen durch h?`, explanation, ww.slice(1, 2)),
      hintRetry: `Teile zuerst das Glied mit h²: ${h2Div}. Das Glied mit h teilst du genauso.` },
    finalStep,
  ] };
}
// ---------------------------------------------------------------------------
// Registrierung

const blockList: BlockDef[] = [
  { id: "diffq-tabelle", levels: ALL, generate: diffqTabelle },
  { id: "diffq-graph", levels: ALL, generate: diffqGraph },
  { id: "diffq-term", levels: ALL, generate: diffqTerm },
  { id: "diffq-sekante-zuordnen", levels: ALL, generate: diffqSekanteZuordnen },
  { id: "diffq-sachkontext", levels: ALL, generate: diffqSachkontext },
  { id: "ableitung-sekanten-naeherung", levels: ALL, generate: sekantenNaeherung },
  { id: "ableitung-tangente-ablesen", levels: ALL, generate: tangenteAblesen },
  { id: "ableitung-tangente-zeichnen", levels: ALL, generate: tangenteZeichnen },
  { id: "ableitung-vorzeichen", levels: ALL, generate: ableitungVorzeichen },
  { id: "ableitung-lokale-aenderungsrate", levels: ALL, generate: lokaleAenderungsrate },
  { id: "ableitung-begriffe-zuordnen", levels: ALL, generate: begriffeZuordnen },
  { id: "ableitung-zuordnen-f-fstrich", levels: ALL, generate: zuordnenFFstrich },
  { id: "ableitung-graph-skizzieren", levels: ALL, generate: graphSkizzieren },
  { id: "ableitung-aussagen-f-fstrich", levels: ALL, generate: aussagenFFstrich },
  { id: "ableitung-verschiebung-spiegelung", levels: ALL, generate: verschiebungSpiegelung },
  { id: "ableitung-f-f-strich-ablesen", levels: ALL, generate: ffStrichAblesen },
  { id: "ableitung-grenzwert-h", levels: ALL, generate: grenzwertH },
  { id: "ableitung-funktion-herleiten", levels: ALL, generate: funktionHerleiten },
];

export const k11AenderungsrateBlocks: BlockDef[] = texFixBlocks(blockList.map((b) => ({ ...b, generate: (level: Level, rng: Rng) => clampRows(b.generate(level, rng)) })));
