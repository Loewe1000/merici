// Jahrgang 12/13 · Kapitel 4.3 (Agent B), Teil 3: datenreg-prognose, datenreg-abweichung, datenreg-beurteilen.
// prognose/abweichung: gegebene Modelle (keine GeoGebra-Eingabe), Rechnen mit dem Taschenrechner; beurteilen: Stufe 3 mit GeoGebra.

import { keyLike } from "@schule/luecken/src/content/helpers";
import type { BlockDef, Content, Inline, Rng, SketchItem } from "../types";
import { N, blk, byLevel, cl, coin, mk, pick, randInt, retry, shuffle, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { anyNear, dataTable, fixed, ftx, linFit, noisy, numR, rd, scatterCoord, scatterWin, stx } from "./util-k12-k4b";
import { choiceOf } from "./util-k12-k4b-sc";

/** Auswahl mit zwei Optionen: Reihenfolge per Münzwurf (richtig zuerst gebaut) */
function flip2<T extends { options: string[]; answer: number[]; mistakes?: { option: number }[] }>(rng: Rng, ch: T): T {
  if (rng() < 0.5) return ch;
  return { ...ch, options: [...ch.options].reverse(), answer: ch.answer.map((i) => 1 - i), ...(ch.mistakes ? { mistakes: ch.mistakes.map((m) => ({ ...m, option: 1 - m.option })) } : {}) };
}
export const reg3Blocks: BlockDef[] = [];
/** Gerade m·x + b als Vorschrift für coord.graphs */
const linFn = (m: number, b: number) => `${cl(m, 6)}*x${b < 0 ? "-" : "+"}${cl(Math.abs(b), 6)}`;
/**
 * Lösungsweg-Skizze zum senkrechten Wurf h(t) = −4,9t² + v·t + h0: Teil vor dem Abwurf (t < 0) gestrichelt mit der negativen
 * Nullstelle t₁, Flugbahn ab t = 0 kräftig bis zum Aufprall t₂ (Achsen ohne Zahlen).
 */
function zweiLoesungen(v: number, h0: number, tn: number, tp: number): Content {
  const kx = 8 / (tp - tn), top = h0 + (v * v) / 19.6, ky = 4 / top, xO = 1 + -tn * kx, g = 0.8;
  const X = (t: number) => 1 + (t - tn) * kx, fn = `${g}+${cl(ky, 6)}*(-4.9*((x-${cl(xO, 6)})/${cl(kx, 6)})^2+${v}*((x-${cl(xO, 6)})/${cl(kx, 6)})+${h0})`;
  const items: SketchItem[] = [
    { k: "line", from: [0.4, g], to: [xO, g], color: "muted" },
    { k: "axes", at: [xO, g], x: X(tp) - xO + 0.8, y: 4.6, xLabel: "t", yLabel: "h" },
    { k: "curve", fn, domain: [X(tn), xO], dashed: true, color: "muted" },
    { k: "curve", fn, domain: [xO, X(tp)], thick: true },
    { k: "mark", at: [xO, g + h0 * ky], label: "Abwurf", place: "se" },
    { k: "mark", at: [X(tn), g], label: "t₁", hollow: true, place: "nw" },
    { k: "mark", at: [X(tp), g], label: "t₂", hollow: true, place: "ne" },
    { k: "text", at: [Math.max(X(tn), 1.4), g - 0.35], text: "vor dem Abwurf", place: "s", color: "muted" },
  ];
  return { t: "sketch", width: X(tp) + 1, height: g + 4.9, items: [...items] };
}

const W = (title: string, t: string, math?: string) => wl(title, t, math);
const U = (u: string) => u.replace(/%/g, "\\%");
const sup = (n: number) => String(n).split("").map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(ch)] ?? ch).join("");
const near = (v: number, d: number) => { const s = v * 10 ** d; return Math.abs(s - Math.floor(s) - 0.5) < 0.06; };
const d1 = (v: number) => fixed(v, 1);

// ===========================================================================
// datenreg-prognose

interface PCtx { id: string; fn: string; v: string; xu: string; yu: string; m: number[]; b: number[]; dom: [number, number]; q1: (x: number) => string; q2: (y: number) => string; src: string }
const PLIN: PCtx[] = [
  { id: "taxi", fn: "K", v: "x", xu: "km", yu: "€", m: [1.8, 2, 2.2, 2.4, 2.5, 2.6], b: [3.5, 4, 5.5, 8.4, 11.8], dom: [1, 12], src: "Kosten K einer Taxifahrt in € bei einer Fahrt über x km", q1: (x) => `Was kostet eine Fahrt über ${x} km?`, q2: (y) => `Wie lang ist eine Fahrt, die ${fixed(y, 0)} € kostet?` },
  { id: "tank", fn: "V", v: "t", xu: "min", yu: "l", m: [12, 15, 18, 20, 25], b: [30, 45, 60, 120], dom: [1, 10], src: "Wassermenge V in l in einem Tank, t Minuten nach Beginn des Befüllens", q1: (x) => `Wie viel Wasser ist nach ${x} min im Tank?`, q2: (y) => `Nach wie vielen Minuten sind ${fixed(y, 0)} l im Tank?` },
  { id: "akku", fn: "A", v: "t", xu: "h", yu: "%", m: [15, 16, 18, 20, 22], b: [5, 8, 10, 15], dom: [0.5, 4], src: "Ladestand A in % eines Akkus, t Stunden nach Ladebeginn", q1: (x) => `Wie hoch ist der Ladestand nach ${x} h?`, q2: (y) => `Nach wie vielen Stunden sind ${fixed(y, 0)} % erreicht?` },
];
const lineEqS = (c: PCtx, m: number, b: number) => `${c.fn}(${c.v}) = ${fixed(m, m === Math.round(m) ? 0 : 1)}·${c.v} + ${fixed(b, b === Math.round(b) ? 0 : 1)}`;
const inRange = (c: PCtx, x: number) => x >= c.dom[0] && x <= c.dom[1];

function progL1(rng: Rng): Draft {
  const c = pick(rng, PLIN);
  const d = retry(() => {
    const m = pick(rng, c.m), b = pick(rng, c.b);
    const x0 = randInt(rng, Math.ceil(c.dom[0]) + 1, Math.floor(c.dom[1]));
    const inside = coin(rng);
    const xt = inside ? randInt(rng, Math.ceil(c.dom[0]) * 10, Math.floor(c.dom[1]) * 10) / 10 + 0.3 : (c.dom[1] + randInt(rng, 3, 14) / 2 + 0.3);
    const y0 = rd(m * xt + b, 0);
    const x = (y0 - b) / m;
    if (near(x, 2) || Math.abs(x - Math.round(x)) < 0.02) return null;
    if (c.id === "akku" && (y0 > 99 || y0 < 10)) return null;
    return { m, b, x0, y0, x, inside: inRange(c, x), val: m * x0 + b };
  });
  const { m, b, x0, y0, x, inside, val } = d;
  const OPT = ["Interpolation: Die Stelle liegt innerhalb der Messdaten.", "Extrapolation: Die Stelle liegt außerhalb der Messdaten."];
  return {
    context: `prog1: ${c.id}`,
    intro: [text(`Eine lineare Regression zu Messdaten (${c.src}) ergab ${lineEqS(c, m, b)}. Gemessen wurde von ${c.dom[0]} bis ${c.dom[1]} ${c.xu}.`)],
    steps: [
      { ...step(`${c.q1(x0)} Runde auf Hundertstel.`, [text(`${c.fn}(${x0}) = `, numR(val, 2, { unit: c.yu }))], `Setze ${x0} für ${c.v} in die Gleichung ein.`, `${c.fn}(${x0}) = ${fixed(val, 2)} ${c.yu}`,
        [W("Einsetzen", `${c.v} = ${x0} ${c.xu}`, `${c.fn}(${x0}\\,\\text{${c.xu}})=${stx(m, 2)}\\,\\tfrac{\\text{${U(c.yu)}}}{\\text{${c.xu}}}\\cdot ${x0}\\,\\text{${c.xu}}+${stx(b, 2)}\\,\\text{${U(c.yu)}}=${ftx(val, 2)}\\,\\text{${U(c.yu)}}`)]),
        hintRetry: `Rechne zuerst ${fixed(m, m === Math.round(m) ? 0 : 2)} · ${x0} = ${fixed(m * x0, 2)}. Danach addierst du ${fixed(b, b === Math.round(b) ? 0 : 2)}.` },
      { ...step(`${c.q2(y0)} Runde auf Hundertstel.`, [text(`${c.v} = `, numR(x, 2, { unit: c.xu, mistakes: [mk(cl(y0 - b, 4), "Das ist der Wert nach dem Subtrahieren. Teile noch durch die Steigung.", "Der letzte Rechenschritt fehlt.", "prognose.teilen"), mk(cl(y0 / m, 4), "Das Absolutglied b fehlt: Subtrahiere es zuerst.", "Du hast nur durch die Steigung geteilt.", "prognose.b")] }))],
        `Löse ${lineEqS(c, m, b).replace(/·/g, " · ")} = ${fixed(y0, 0)}.`, `${c.v} = ${fixed(x, 2)} ${c.xu}`,
        [W("Gleichung", `${c.fn}(${c.v}) = ${fixed(y0, 0)} ${c.yu} lösen.`, `${stx(m, 2)}\\,\\tfrac{\\text{${U(c.yu)}}}{\\text{${c.xu}}}\\cdot ${c.v}+${stx(b, 2)}\\,\\text{${U(c.yu)}}=${y0}\\,\\text{${U(c.yu)}}`), W("Auflösen", "Erst b subtrahieren, dann durch die Steigung teilen.", `${c.v}=\\frac{${y0}\\,\\text{${U(c.yu)}}-${stx(b, 2)}\\,\\text{${U(c.yu)}}}{${stx(m, 2)}\\,\\text{${U(c.yu)}}/\\text{${c.xu}}}\\approx ${ftx(x, 2)}\\,\\text{${c.xu}}`)]),
        hintRetry: `Ziehe zuerst ${fixed(b, b === Math.round(b) ? 0 : 2)} von ${fixed(y0, 0)} ab: ${fixed(y0, 0)} − ${fixed(b, b === Math.round(b) ? 0 : 2)} = ${fixed(y0 - b, 2)}. Was machst du mit diesem Ergebnis?` },
      step(`Die Messdaten gehen von ${c.dom[0]} bis ${c.dom[1]} ${c.xu}. Wie nennt man die Berechnung für ${c.v} = ${fixed(x, 2)} ${c.xu}?`, [flip2(rng, choiceOf(rng, OPT[inside ? 0 : 1], [{ text: OPT[inside ? 1 : 0], message: `Vergleiche ${fixed(x, 2)} mit dem Messbereich ${c.dom[0]} bis ${c.dom[1]}.`, why: "Entscheidend ist, ob die Stelle im Bereich der Messdaten liegt.", next: "Liegt die Zahl zwischen den Grenzen der Messdaten?", short: "Stelle im Messbereich?" }], 3, false))], `Vergleiche ${fixed(x, 2)} mit dem Messbereich ${c.dom[0]} bis ${c.dom[1]} ${c.xu}.`, OPT[inside ? 0 : 1],
        [W("Vergleich", `${fixed(x, 2)} ${inside ? "liegt zwischen" : "liegt nicht zwischen"} ${c.dom[0]} und ${c.dom[1]}.`)]),
    ],
  };
}

function progL2(rng: Rng): Draft {
  const c = pick(rng, [
    { id: "ball", n: "der Ball", t: "Ein Ball wird geworfen", h0: [1, 1.2, 1.5, 1.8, 2], v: [8, 9, 9.8, 10.5], dom: 1.6 },
    { id: "stein", n: "der Stein", t: "Ein Stein wird von einer Brücke nach oben geworfen", h0: [8, 9, 10, 12], v: [4, 5, 6, 7], dom: 1.2 },
  ]);
  const d = retry(() => {
    const h0 = pick(rng, c.h0), v = pick(rng, c.v);
    const disc = v * v + 4 * 4.9 * h0;
    const tp = (v + Math.sqrt(disc)) / 9.8, tn = (v - Math.sqrt(disc)) / 9.8;
    const t1 = pick(rng, [0.4, 0.6, 0.8, 1.2, 1.4].filter((t) => t <= c.dom));
    const h1 = -4.9 * t1 * t1 + v * t1 + h0;
    if (near(tp, 2) || near(h1, 2) || tp < c.dom + 0.3) return null;
    return { h0, v, tp, tn, t1, h1 };
  });
  const { h0, v, tp, tn, t1, h1 } = d;
  const eq = `h(t) = −4,9·t² + ${fixed(v, v === Math.round(v) ? 0 : 1)}·t + ${fixed(h0, h0 === Math.round(h0) ? 0 : 1)}`;
  const OK = `t ≈ ${fixed(tp, 2)} s: Der Aufprall liegt nach dem Abwurf.`;
  const wr: Opt[] = [
    { text: `t ≈ ${fixed(tn, 2)} s: Die kleinere Lösung kommt zuerst.`, message: "Negative Zeiten liegen vor dem Abwurf.", why: "Die Zeit t = 0 ist der Abwurf; negative Werte liegen davor.", next: "Welche Lösung liegt nach dem Abwurf?", short: "Nur t > 0 ist sinnvoll." },
    { text: "Beide Lösungen sind sinnvoll, weil sie die Gleichung lösen.", message: "Eine Lösung der Gleichung muss auch zur Sache passen.", why: "Nicht jede mathematische Lösung ist im Sachzusammenhang möglich.", next: "Prüfe die Lösungen auf ihre Bedeutung als Zeitpunkt.", short: "Lösungen im Sachzusammenhang prüfen." },
  ];
  return {
    context: `prog2: ${c.id}`,
    intro: [text(`${c.t}. Eine quadratische Regression zu Messdaten (t = 0 bis ${fixed(c.dom, 1)} s) ergab ${eq}; h in m, t in s.`)],
    steps: [
      { ...step(`Welche Höhe hat ${c.n} nach ${fixed(t1, 1)} s? Runde auf Hundertstel.`, [text(`h(${fixed(t1, 1)}) = `, numR(h1, 2, { unit: "m" }))], `Setze t = ${fixed(t1, 1)} ein.`, `h(${fixed(t1, 1)}) = ${fixed(h1, 2)} m`,
        [W("Einsetzen", "t = " + fixed(t1, 1) + " s", `h(${ftx(t1, 1)}\\,\\text{s})=-4{,}9\\,\\tfrac{\\text{m}}{\\text{s}^{2}}\\cdot\\left(${ftx(t1, 1)}\\,\\text{s}\\right)^{2}+${stx(v, 1)}\\,\\tfrac{\\text{m}}{\\text{s}}\\cdot ${ftx(t1, 1)}\\,\\text{s}+${stx(h0, 1)}\\,\\text{m}=${ftx(h1, 2)}\\,\\text{m}`)]),
        hintRetry: `Rechne zuerst $t^{2}$: ${fixed(t1, 1)}² = ${fixed(t1 * t1, 2)}. Danach multiplizierst du mit −4,9.` },
      { ...step(`Wann schlägt ${c.n} auf dem Boden auf (h = 0)? Runde auf Hundertstel.`, [text("t = ", numR(tp, 2, { unit: "s", mistakes: [mk(cl(tn, 4), "Das ist die negative Lösung. Gesucht ist ein Zeitpunkt nach dem Abwurf.", "Du hast die falsche Lösung genommen.", "prognose.negativ")] }))],
        `Löse −4,9t² + ${fixed(v, v === Math.round(v) ? 0 : 1)}t + ${fixed(h0, h0 === Math.round(h0) ? 0 : 1)} = 0 mit der Lösungsformel oder dem Taschenrechner.`, `t ≈ ${fixed(tp, 2)} s`,
        [W("Gleichung", "h(t) = 0", `-4{,}9\\,t^{2}+${stx(v, 1)}\\,t+${stx(h0, 1)}=0\\;(t\\text{ in s})`), W("Lösungen", "Die Lösungsformel liefert zwei Lösungen.", `t_{1}\\approx ${ftx(tn, 2)}\\,\\text{s},\\quad t_{2}\\approx ${ftx(tp, 2)}\\,\\text{s}`)]),
        hintRetry: `Beginne mit $b^{2} - 4ac$: ${fixed(v, v === Math.round(v) ? 0 : 1)}² + 4 · 4,9 · ${fixed(h0, h0 === Math.round(h0) ? 0 : 1)}. Rechne diesen Ausdruck zuerst aus.` },
      step("Welche Lösung passt zum Sachzusammenhang?", [choiceOf(rng, OK, wr)], "Was bedeutet t = 0 im Sachzusammenhang?", OK, [{ ...W("Prüfen", "Der Zeitpunkt muss nach dem Abwurf (t > 0) liegen."), show: [zweiLoesungen(v, h0, tn, tp)] }]),
    ],
  };
}

function progL3(rng: Rng): Draft {
  const c = pick(rng, [
    { id: "bakt", fn: "N", v: "x", xu: "h", yu: "Tausend", t: "Bakterien in einer Probe in Tausend, x Stunden nach Beginn", a: [5.5, 12.5, 24.8, 39.9], b: [1.3, 1.35, 1.41, 1.5], dom: 5 },
    { id: "app", fn: "N", v: "x", xu: "Wochen", yu: "Tausend", t: "Nutzer einer App in Tausend, x Wochen nach dem Start", a: [3.2, 7.5, 14.8, 21.6], b: [1.25, 1.3, 1.4, 1.45], dom: 6 },
  ]);
  const d = retry(() => {
    const a = pick(rng, c.a), b = pick(rng, c.b);
    const x1 = randInt(rng, 2, c.dom);
    const v1 = a * b ** x1;
    const target = pick(rng, [100, 200, 250, 500, 1000, 2000]);
    const x2 = Math.log(target / a) / Math.log(b);
    if (near(v1, 1) || near(x2, 1) || x2 < c.dom + 1 || x2 > 30) return null;
    const X = pick(rng, [60, 80, 100]);
    const lg = Math.log10(a * b ** X), e = Math.floor(lg), mant = Math.round(10 ** (lg - e));
    if (mant >= 10) return null;
    return { a, b, x1, v1, target, x2, X, e, mant };
  });
  const { a, b, x1, v1, target, x2, X, e, mant } = d;
  const OK = "Unsicher: Weit außerhalb der Messdaten ist das Modell kaum verlässlich.";
  const wr: Opt[] = [
    { text: "Sicher: Die Regression ist genau, also gilt das Modell auch weit außerhalb der Messdaten überall.", message: "Ein Modell gilt zunächst nur im Bereich der Messdaten; weit außerhalb ist die Aussage unsicher.", why: "Auch eine genaue Anpassung sagt nichts über Bereiche ohne Messwerte.", next: "Wie weit liegt die Stelle von den Messdaten entfernt?", short: "Extrapolation ist unsicher." },
    { text: "Sicher: Der Wert ist positiv.", message: "Dass ein Wert positiv ist, macht ihn nicht realistisch.", why: "Wachstum ist in der Wirklichkeit begrenzt (Platz, Nahrung, Käufer).", next: "Überlege, ob das Wachstum ewig so weitergehen kann.", short: "Wachstum ist begrenzt." },
  ];
  return {
    context: `prog3: ${c.id}`,
    intro: [text(`Eine exponentielle Regression zu Messdaten (${c.t}) ergab $${c.fn}(${c.v})=${ftx(a, 1)}\\cdot ${ftx(b, 2)}^{${c.v}}$. Gemessen wurde von ${c.v} = 0 bis ${c.dom}.`)],
    steps: [
      { ...step(`Wie viel ergibt das Modell nach ${x1} ${c.xu}? Runde auf Zehntel (${c.yu}).`, [text(`${c.fn}(${x1}) = `, numR(v1, 1, { unit: c.yu }))], `Setze ${c.v} = ${x1} ein.`, `${c.fn}(${x1}) = ${fixed(v1, 1)} ${c.yu}`,
        [W("Einsetzen", `${c.v} = ${x1}`, `${c.fn}(${x1})=${stx(a, 1)}\\,\\text{${c.yu}}\\cdot ${stx(b, 2)}^{${x1}}=${ftx(v1, 1)}\\,\\text{${c.yu}}`)]),
        hintRetry: `Rechne zuerst $${fixed(b, 2)}^{${x1}}$. Diesen Faktor multiplizierst du dann mit ${fixed(a, 1)}.` },
      { ...step(`Nach wie vielen ${c.xu} sagt das Modell ${fixed(target, 0)} ${c.yu} voraus? Runde auf Zehntel.`, [text(`${c.v} = `, numR(x2, 1, { unit: c.xu, mistakes: [mk(cl(target / a, 4), "Das ist der Quotient N : a. Jetzt fehlt noch der Logarithmus.", "Du hast nur durch a geteilt.", "prognose.log")] }))],
        `Setze ${c.fn}(${c.v}) = ${fixed(target, 0)} ${c.yu} und löse die Potenz mit dem Logarithmus nach ${c.v}.`, `${c.v} = ln(${fixed(target / a, 2)}) : ln(${fixed(b, 2)}) ≈ ${fixed(x2, 1)} ${c.xu}`,
        [W("Gleichung", "Beide Seiten durch a teilen.", `${stx(b, 2)}^{${c.v}}=\\frac{${target}}{${stx(a, 1)}}`), W("Logarithmus", "Logarithmus beider Seiten.", `${c.v}=\\frac{\\ln\\left(${ftx(target / a, 3)}\\right)}{\\ln(${stx(b, 2)})}\\approx ${ftx(x2, 1)}\\,\\text{${c.xu}}`)]),
        hintRetry: `Teile zuerst ${fixed(target, 0)} durch ${fixed(a, 1)}. Von diesem Quotienten nimmst du dann den Logarithmus.` },
      step(`Das Modell liefert für ${c.v} = ${X} etwa ${mant} · 10${sup(e)} ${c.yu}. Wie beurteilst du das?`, [choiceOf(rng, OK, wr, 2)], `Die Messdaten reichen nur bis ${c.v} = ${c.dom}.`, OK,
        [W("Beurteilung", `${X} liegt weit hinter dem Messbereich (bis ${c.dom}). Wachstum ist in der Wirklichkeit begrenzt.`)]),
    ],
  };
}
reg3Blocks.push(blk("datenreg-prognose", byLevel((_l, r) => progL1(r), (_l, r) => progL2(r), (_l, r) => progL3(r))));

// ===========================================================================
// datenreg-abweichung

const ABS: { id: string; t: string; x: string; y: string; xu: string; yu: string }[] = [
  { id: "taxi", t: "Kosten einer Taxifahrt", x: "x: Länge in km", y: "y: gemessene Kosten in €", xu: "km", yu: "€" },
  { id: "tank", t: "Wassermenge in einem Tank", x: "x: Zeit in min", y: "y: gemessene Menge in l", xu: "min", yu: "l" },
  { id: "feder", t: "Länge einer Feder", x: "x: Last in N", y: "y: gemessene Länge in cm", xu: "N", yu: "cm" },
];
const uT = (u: string): string => `\\,\\text{${u.replace(/%/g, "\\%")}}`;
const tf_ = (yu: string, xu: string): string => `\\tfrac{\\text{${yu}}}{\\text{${xu}}}`;
const gapN = (v: number) => N(cl(v, 4));
/** Fenster nur um die Messwerte (y-Achse abgeschnitten): der Knick zwischen den Teilabschnitten wird sichtbar */
function zoomWin(xs: readonly number[], ys: readonly number[]): ReturnType<typeof scatterWin> {
  const w = scatterWin(xs, ys), lo = Math.min(...ys), hi = Math.max(...ys);
  const st = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500].find((v) => (hi - lo) / v <= 6) ?? 1000;
  const yMin = cl(Math.max(0, Math.floor((lo - st / 2) / st) * st), 6), yMax = cl(Math.ceil((hi + st / 2) / st) * st, 6);
  return { ...w, yMin, yMax, yStep: st };
}
function lin1(c: { m: number; b: number }, x: number) { return cl(c.m * x + c.b, 4); }

function abwL1(rng: Rng): Draft {
  const c = pick(rng, ABS);
  const d = retry(() => {
    const m = pick(rng, [2, 2.5, 3, 3.2, 3.5, 4, 4.5]), b = pick(rng, [4.5, 5, 6.5, 8.6, 10, 12.5]);
    const xs = [1, 2, 3];
    const mod = xs.map((x) => lin1({ m, b }, x));
    const ys = mod.map((v) => Math.round(v + pick(rng, [-2, -1, 0, 1, 1, 2])));
    const ab = ys.map((y, i) => cl(Math.abs(y - mod[i]), 4));
    return ab.some((v) => v > 0) ? { m, b, xs, mod, ys, ab } : null;
  });
  const { m, b, xs, mod, ys, ab } = d;
  const eq = `f(x) = ${fixed(m, m === Math.round(m) ? 0 : 1)}·x + ${fixed(b, b === Math.round(b) ? 0 : 1)}`;
  const t1: Content = { t: "table", head: [["x"], ["y"], ["Modell"]], rows: xs.map((x, i): Inline[][] => [[fixed(x, 0)], [fixed(ys[i], 0)], [gapN(mod[i])]]) };
  const t2: Content = { t: "table", head: [["x"], ["y"], ["Modell"], ["Abw."]], rows: xs.map((x, i): Inline[][] => [[fixed(x, 0)], [fixed(ys[i], 0)], [fixed(mod[i], 1)], [gapN(ab[i])]]) };
  return {
    context: `abw1: ${c.id}`,
    intro: [text(`${c.t} (${c.x}; ${c.y}). Das Modell lautet ${eq}. In der Tabelle sind „Modell“ die Modellwerte und „Abw.“ die Abweichungen.`)],
    steps: [
      { ...step("Berechne die Modellwerte.", [t1], `Setze die x-Werte ${xs.map((x) => fixed(x, 0)).join(", ")} nacheinander in $${eq}$ ein.`, mod.map((v) => fixed(v, 1)).join("; "),
        [W("Modellwerte", "x einsetzen.", `f(1${uT(c.xu)})=${stx(m, 1)}\\,${tf_(c.yu, c.xu)}\\cdot 1${uT(c.xu)}+${stx(b, 1)}${uT(c.yu)}=${stx(mod[0], 1)}${uT(c.yu)}`)]),
        hintRetry: `Beginne bei x = ${fixed(xs[0], 0)}: Rechne zuerst ${fixed(m, m === Math.round(m) ? 0 : 1)} · ${fixed(xs[0], 0)} = ${fixed(m * xs[0], 1)}. Addiere dann ${fixed(b, b === Math.round(b) ? 0 : 1)}.` },
      { ...step("Berechne die absolute Abweichung |Messwert − Modellwert|.", [t2], `Rechne ${fixed(ys[0], 0)} − ${fixed(mod[0], 1)} und nimm den Betrag.`, ab.map((v) => fixed(v, 1)).join("; "),
        [W("Abweichung", "Betrag der Differenz.", `\\left|${ys[0]}${uT(c.yu)}-${stx(mod[0], 1)}${uT(c.yu)}\\right|=${stx(ab[0], 1)}${uT(c.yu)}`)]),
        hintRetry: ys[0] - mod[0] < 0 ? `Rechne zuerst ${fixed(ys[0], 0)} − ${fixed(mod[0], 1)} = ${fixed(ys[0] - mod[0], 1)}. Das Ergebnis ist negativ, beim Betrag lässt du das Minus weg.` : `Rechne ${fixed(ys[0], 0)} − ${fixed(mod[0], 1)}; die Differenz ist nicht negativ, der Betrag ändert also nichts.` },
    ].map((s, i) => (i === 1 ? { ...s, content: [t2] } : s)),
  };
}

function abwL2(rng: Rng): Draft {
  const c = pick(rng, ABS);
  const wantDiff = rng() < 0.6;
  const wantIdx = randInt(rng, 0, 3);
  let tries = 0;
  const d = retry(() => {
    tries++;
    const k = pick(rng, [3, 4, 5, 6, 8]);
    const xs = [1, 2, 3, 4];
    const mod = xs.map((x) => k * x);
    const ys = mod.map((v) => v + pick(rng, [-3, -2, -1, 0, 0, 1, 2, 3]));
    if (ys.some((y) => y <= 0)) return null;
    const ab = ys.map((y, i) => Math.abs(y - mod[i]));
    const rel = ys.map((y, i) => (ab[i] / y) * 100);
    if (rel.some((r) => near(r, 1)) || ab.filter((v) => v > 0).length < 3) return null;
    const imax = rel.indexOf(Math.max(...rel)), amax = ab.indexOf(Math.max(...ab));
    if (rel.filter((r) => Math.abs(r - rel[imax]) < 0.5).length > 1 || ab.filter((a) => a === ab[amax]).length > 1) return null;
    if ((tries < 1200 && wantDiff !== (imax !== amax)) || imax !== wantIdx) return null;
    return { k, xs, mod, ys, ab, rel, imax };
  });
  const { k, xs, mod, ys, ab, rel, imax } = d;
  const t1: Content = { t: "table", head: [["x"], ["y"], ["Modell"], ["Abw."]], rows: xs.map((x, i): Inline[][] => [[fixed(x, 0)], [fixed(ys[i], 0)], [fixed(mod[i], 0)], [N(ab[i])]]) };
  const t2: Content = { t: "table", head: [["x"], ["y"], ["Abw."], ["in %"]], rows: xs.map((x, i): Inline[][] => [[fixed(x, 0)], [fixed(ys[i], 0)], [fixed(ab[i], 0)], [numR(rel[i], 1)]]) };
  const opts = xs.map((x) => `x = ${x}`);
  return {
    context: `abw2: ${c.id}`,
    intro: [text(`${c.t} (${c.x}; ${c.y}). Das Modell lautet f(x) = ${k}·x. In der Tabelle sind „Modell“ die Modellwerte und „Abw.“ die Abweichungen.`)],
    steps: [
      { ...step("Berechne die absolute Abweichung.", [t1], `Rechne für x = ${fixed(xs[0], 0)}: ${fixed(ys[0], 0)} − ${fixed(mod[0], 0)}, dann den Betrag.`, ab.join("; "), [W("Abweichung", "Betrag der Differenz.", `\\left|${ys[0]}${uT(c.yu)}-${mod[0]}${uT(c.yu)}\\right|=${ab[0]}${uT(c.yu)}`)]) },
      { ...step("Berechne die relative Abweichung in Prozent, bezogen auf den Messwert (auf Zehntel gerundet).", [t2], `Teile die Abweichung bei x = ${fixed(xs[0], 0)} durch den Messwert ${fixed(ys[0], 0)}.`, rel.map((r) => fixed(r, 1)).join("; "),
        [W("Relative Abweichung", "Absolute Abweichung geteilt durch den Messwert.", `\\frac{${ab[1]}${uT(c.yu)}}{${ys[1]}${uT(c.yu)}}\\cdot 100\\,\\%\\approx ${ftx(rel[1], 1)}\\,\\%`)]),
        hintRetry: `Bilde zuerst ${fixed(ab[0], 0)} : ${fixed(ys[0], 0)}. Diesen Anteil rechnest du dann mit 100 in Prozent um.` },
      step("Bei welchem x ist die relative Abweichung am größten?", [{ t: "choice", options: opts, answer: [imax], mistakes: opts.map((_o, i) => i).filter((i) => i !== imax).map((i) => ({ option: i, message: i === ab.indexOf(Math.max(...ab)) ? "Das ist die größte absolute Abweichung. Verglichen werden aber die Prozentwerte." : "Vergleiche die Prozentwerte aus dem letzten Schritt.", why: "Relativ heißt: bezogen auf den Messwert.", next: "Welcher Prozentwert ist am größten?", short: "Prozentwerte vergleichen." })) }],
        `Vergleiche die Prozentwerte für x = ${fixed(xs[0], 0)} und x = ${fixed(xs[1], 0)}.`, opts[imax], [W("Vergleich", `Der größte Prozentwert steht bei x = ${xs[imax]}.`)]),
    ],
  };
}

function abwL3(rng: Rng): Draft {
  const c = pick(rng, ABS);
  const aBetter = coin(rng);
  const d = retry(() => {
    const m1 = pick(rng, [2, 2.5, 3, 3.5]), b1 = pick(rng, [4, 5, 5.5, 6]), m2 = pick(rng, [2, 2.5, 3, 3.5, 4]), b2 = pick(rng, [3, 4.5, 6.5, 7]);
    if (m1 === m2 && b1 === b2) return null;
    const xs = [1, 2, 3, 4, 5];
    const A = xs.map((x) => cl(m1 * x + b1, 4)), B = xs.map((x) => cl(m2 * x + b2, 4));
    const ys = xs.map((_x, i) => Math.round((A[i] + B[i]) / 2 + pick(rng, [-3, -2, -1, 0, 1, 2, 3])));
    const sA = cl(ys.reduce((s, y, i) => s + Math.abs(y - A[i]), 0), 4), sB = cl(ys.reduce((s, y, i) => s + Math.abs(y - B[i]), 0), 4);
    if (Math.abs(sA - sB) < 1 || (sA < sB) !== aBetter) return null;
    return { m1, b1, m2, b2, xs, A, B, ys, sA, sB };
  });
  const { m1, b1, m2, b2, xs, A, B, ys, sA, sB } = d;
  const tbl: Content = { t: "table", head: [["x"], ["y"], ["A"], ["B"]], rows: xs.map((x, i): Inline[][] => [[fixed(x, 0)], [fixed(ys[i], 0)], [fixed(A[i], 1)], [fixed(B[i], 1)]]) };
  // Punkte, beide Modellgeraden (A blau, B orange) und die Abweichungen als senkrechte Strecken nur im Lösungsweg –
  // in der Aufgabe verriete die Lage der Punkte schon, welches Modell besser passt (Schritt 3)
  const win = scatterWin([0, ...xs, 6], ys, [...A, ...B]);
  const plot = (dev?: number[], color?: "g1" | "g2"): Content => scatterCoord(win, xs, ys, {
    xLabel: `x in ${c.xu}`, yLabel: `y in ${c.yu}`,
    graphs: [{ fn: linFn(m1, b1), domain: [0.5, 5.5], color: "g1", label: "A" }, { fn: linFn(m2, b2), domain: [0.5, 5.5], color: "g2", label: "B" }],
    // Abweichung als Strecke mit Punkt am Modellwert (auch kurze Strecken sichtbar); Abweichung 0 = nur der Punkt
    ...(dev ? { lines: xs.map((x, i) => ({ points: [[x, ys[i]], [x, dev[i]]], color, dots: true })) } : {}),
  });
  const good = aBetter ? "Modell A" : "Modell B";
  const OK = `${good}: Die Summe der Abweichungen ist kleiner.`;
  const other = aBetter ? "Modell B" : "Modell A";
  // in zwei Zeilen (nach dem dritten Summanden), damit die Formel in Textgröße bleibt
  const sumTex = (mod: number[]) => {
    const t = ys.map((y, i) => `\\left|${y}${uT(c.yu)}-${stx(mod[i], 1)}${uT(c.yu)}\\right|`);
    return `\\begin{aligned}&${t.slice(0, 3).join("+")}\\\\&+${t.slice(3).join("+")}`;
  };
  const f = (m: number, b: number) => `${fixed(m, m === Math.round(m) ? 0 : 1)}·x + ${fixed(b, b === Math.round(b) ? 0 : 1)}`;
  const ftex = (m: number, b: number) => `${stx(m, m === Math.round(m) ? 0 : 1)}\\cdot x+${stx(b, b === Math.round(b) ? 0 : 1)}`;
  return {
    context: `abw3: ${c.id}`,
    // Terme als Formel: bricht nicht nach dem Malpunkt um, x kursiv (Fingerabdruck wie vorher)
    intro: [keyLike(text(`${c.t} (${c.x}; ${c.y}). Zwei Modelle: Modell A: $${ftex(m1, b1)}$, Modell B: $${ftex(m2, b2)}$. In der Tabelle sind A und B die Modellwerte.`), text(`${c.t} (${c.x}; ${c.y}). Zwei Modelle: Modell A: ${f(m1, b1)}, Modell B: ${f(m2, b2)}. In der Tabelle sind A und B die Modellwerte.`)), tbl],
    steps: [
      { ...step("Berechne die Summe der absoluten Abweichungen für Modell A.", [keyLike(text("Summe A = ", gapN(sA), ` ${c.yu}`), text("Summe A = ", gapN(sA)))], `Bilde für x = ${fixed(xs[0], 0)} den Betrag von ${fixed(ys[0], 0)} − ${fixed(A[0], 1)}. Welche Beträge kommen für die übrigen x-Werte dazu?`, fixed(sA, 1), [{ ...W("Summe", "Beträge der Differenzen addieren.", `${sumTex(A)}=${stx(sA, 1)}${uT(c.yu)}\\end{aligned}`), show: [plot(A, "g1")] }]),
        hintRetry: `Schreibe zuerst für x = ${fixed(xs[0], 0)} den Betrag |${fixed(ys[0], 0)} − ${fixed(A[0], 1)}| hin. Addiere die fünf Beträge erst danach.` },
      { ...step("Berechne die Summe der absoluten Abweichungen für Modell B.", [keyLike(text("Summe B = ", gapN(sB), ` ${c.yu}`), text("Summe B = ", gapN(sB)))], `Nutze für x = ${fixed(xs[0], 0)} die Spalte B: ${fixed(ys[0], 0)} − ${fixed(B[0], 1)}, dann Betrag und Summe.`, fixed(sB, 1), [{ ...W("Summe", "Beträge der Differenzen addieren.", `${sumTex(B)}=${stx(sB, 1)}${uT(c.yu)}\\end{aligned}`), show: [plot(B, "g2")] }]),
        hintRetry: `Gehe bei x = ${fixed(xs[0], 0)} und x = ${fixed(xs[1], 0)} vor wie bei A: |${fixed(ys[0], 0)} − ${fixed(B[0], 1)}|, |${fixed(ys[1], 0)} − ${fixed(B[1], 1)}|.` },
      step("Welches Modell passt nach der Summe der absoluten Abweichungen besser?", [choiceOf(rng, OK, [{ text: `${other}: Die Summe der Abweichungen ist kleiner.`, message: "Je kleiner die Summe der Abweichungen, desto besser passt das Modell.", why: "Verglichen werden die beiden Summen.", next: "Welche Summe ist kleiner?", short: "Kleinere Summe passt besser." }, { text: "Das lässt sich nicht sagen: Beide Modelle liegen mal darüber, mal darunter.", message: "Die Summe der Abweichungen entscheidet hier.", why: "Die Summen sind verschieden.", next: "Vergleiche die beiden Summen.", short: "Die Summen unterscheiden sich." }])],
        `Welche der Summen aus den Schritten 1 und 2 ist kleiner?`, OK, [W("Vergleich", `Summe A = ${fixed(sA, 1)}, Summe B = ${fixed(sB, 1)}.`)]),
    ],
  };
}
reg3Blocks.push(blk("datenreg-abweichung", byLevel((_l, r) => abwL1(r), (_l, r) => abwL2(r), (_l, r) => abwL3(r))));

// ===========================================================================
// datenreg-beurteilen

function beurL1(rng: Rng): Draft {
  const kind = pick(rng, ["exp", "exp", "dome", "sine", "lin", "lin"] as const);
  const CTX = {
    exp: [{ t: "Bakterien in einer Probe", x: "Zeit in h", y: "Anzahl in Tausend" }, { t: "Nutzer einer neuen App", x: "Zeit in Wochen", y: "Nutzer in Tausend" }],
    dome: [{ t: "Wasserstrahl eines Springbrunnens", x: "Entfernung in m", y: "Höhe in m" }, { t: "Gewinn eines Verkaufsstands", x: "Preis in €", y: "Gewinn in Hundert €" }],
    sine: [{ t: "Wasserstand an einer Küste", x: "Zeit in h", y: "Wasserstand in m" }, { t: "Temperatur im Gewächshaus", x: "Zeit in h", y: "Temperatur in °C" }],
    lin: [{ t: "Länge einer Feder", x: "Last in N", y: "Länge in cm" }, { t: "Wasserstand beim Befüllen", x: "Zeit in min", y: "Stand in cm" }, { t: "Ladestand eines Akkus", x: "Zeit in h", y: "Ladestand in %" }],
  }[kind];
  const ctx = pick(rng, CTX);
  const d = retry(() => {
    let xs: number[], ys: number[];
    if (kind === "exp") { const a = randInt(rng, 3, 10), b = pick(rng, [1.3, 1.4, 1.5]); xs = Array.from({ length: 8 }, (_, i) => i); ys = xs.map((x) => noisy(rng, a * b ** x, 0.04, 1)); }
    else if (kind === "dome") { const a = pick(rng, [0.4, 0.5]), dd = pick(rng, [3, 3.5, 4]), e = pick(rng, [5, 6, 7]); xs = Array.from({ length: 8 }, (_, i) => i); ys = xs.map((x) => noisy(rng, e - a * (x - dd) ** 2 + 0.5, 0.03, 1)); }
    else if (kind === "sine") { const a = pick(rng, [2, 2.5, 3]), dd = pick(rng, [5, 6]); xs = Array.from({ length: 13 }, (_, i) => i); ys = xs.map((x) => rd(dd + a * Math.sin((2 * Math.PI * x) / 12) + (rng() * 2 - 1) * 0.1, 1)); }
    else { const m = pick(rng, [0.6, 0.8, 1, 1.5, 2, -0.6, -0.8]), b0 = pick(rng, [4, 6, 8, 10]) + (m < 0 ? 6 : 0); xs = Array.from({ length: 8 }, (_, i) => i); ys = xs.map((x) => rd(b0 + m * x + (rng() * 2 - 1) * 0.25 * Math.abs(m) * 2, 1)); }
    const fit = linFit(xs, ys);
    const lo = fit.m * xs[0] + fit.b, hi = fit.m * xs[xs.length - 1] + fit.b;
    return Math.min(...ys, lo, hi) > -0.5 ? { xs, ys, fit, lo, hi } : null;
  });
  const { xs, ys, fit, lo, hi } = d;
  const w = scatterWin(xs, ys, [lo, hi]);
  const fnS = `${cl(fit.m, 4)}*x+(${cl(fit.b, 4)})`;
  const S_CURVE = "Die Punkte liegen auf einer gekrümmten Kurve: Eine Gerade passt dazu nicht.";
  const S_GOOD = "Die Gerade passt gut: Die Punkte streuen ohne erkennbare Krümmung um sie.";
  const S_STEEP = "Die Gerade ist zu steil: Ihre Steigung müsste deutlich kleiner sein.";
  const S_ORIG = "Die Gerade geht nicht durch den Ursprung: Das ist ein Fehler der Regression.";
  const MSG: Record<string, string> = {
    [S_CURVE]: "Die Punkte liegen hier ohne erkennbare Krümmung um die Gerade: Sie passt.",
    [S_GOOD]: "Schau auf die Lage der Punkte: Sie liegen am Rand über und in der Mitte unter der Geraden (oder umgekehrt), die Wolke ist gekrümmt.",
    [S_STEEP]: "Es geht nicht um die Steilheit, sondern um die Form der Punktwolke.",
    [S_ORIG]: "Eine Regressionsgerade muss nicht durch den Ursprung gehen.",
  };
  const right = kind === "lin" ? S_GOOD : S_CURVE;
  const others = shuffle(rng, [S_CURVE, S_GOOD, S_STEEP, S_ORIG].filter((t) => t !== right));
  const wrongS = [others.find((t) => t === (kind === "lin" ? S_CURVE : S_GOOD))!, others.find((t) => t !== (kind === "lin" ? S_CURVE : S_GOOD))!];
  const T4 = ["linear", "quadratisch", "exponentiell", "periodisch"];
  const ans: number[] = { exp: [1, 2], dome: [1], sine: [3], lin: [0] }[kind];
  return {
    context: `beur1: ${kind}`,
    intro: [text(`Zu den Messwerten (${ctx.t}; x: ${ctx.x}, y: ${ctx.y}) wurde eine Regressionsgerade bestimmt.`), scatterCoord(w, xs, ys, { graphs: [{ fn: fnS, label: "g" }], xLabel: ctx.x, yLabel: ctx.y })],
    steps: [
      step("Was lässt sich über die Regressionsgerade sagen?", [choiceOf(rng, right, wrongS.map((t): Opt => ({ text: t, message: MSG[t], why: MSG[t], next: "Liegen die Punkte abwechselnd über und unter der Geraden, oder bilden sie ein Muster?", short: "Lage der Punkte zur Geraden prüfen." })), 0)],
        `Vergleiche die Punkte bei x = 1 und x = 3 mit der Geraden: Wo liegen sie?`, right, [W("Befund", kind === "lin" ? "Die Punkte liegen ohne Muster mal über, mal unter der Geraden." : "Die Punkte liegen am Rand über der Geraden, in der Mitte darunter (oder umgekehrt).")]),
      step("Welche Typen kämen in Frage? Wähle alle passenden.", [{
        t: "choice", multiple: true, options: T4, answer: ans,
        mistakes: T4.map((_t, i) => ({ option: i, message: ans.includes(i) ? "Dieser Typ passt auch: Prüfe, welche Typen die Form der Wolke zeigen kann." : "Dieser Typ passt nicht zur Form der Punktwolke.", why: ans.includes(i) ? `Der Verlauf der Punktwolke kann auch durch einen ${T4[i]}en Verlauf beschrieben werden; der zweite Typ fehlt in deiner Auswahl.` : `Die Form der Punktwolke zeigt keinen ${T4[i]}en Verlauf: ${({ exp: "der Zuwachs wird immer größer", dome: "der Verlauf steigt und fällt einmal", sine: "der Verlauf wiederholt sich regelmäßig", lin: "die Punkte folgen einer Geraden" } as Record<string, string>)[kind]}.`, next: "Beschreibe den Verlauf: Ist er gerade, kehrt er um, wächst er immer schneller, wiederholt er sich?", short: "Form der Wolke prüfen." })),
      }], `Prüfe den Verlauf zwischen x = 1 und x = 3: Wächst er immer schneller, kehrt er um oder wiederholt er sich?`, ans.map((i) => T4[i]).join(", "),
        [W("Typen", { exp: "Steigt die Wolke immer schneller, kommt sowohl ein quadratischer als auch ein exponentieller Verlauf in Frage.", dome: "Steigt und fällt die Wolke einmal, ist nur ein quadratischer Verlauf passend.", sine: "Wiederholt sich der Verlauf regelmäßig, ist ein periodischer Verlauf passend.", lin: "Die Punkte folgen einer Geraden: Ein linearer Verlauf passt." }[kind])]),
    ],
  };
}

function beurL2(rng: Rng): Draft {
  const c = pick(rng, [{ fn: "B", t: "den Besucherzahlen eines Freibads (in Tausend)", per: "Wochen" }, { fn: "V", t: "den verkauften Eisbechern (in Hundert)", per: "Tagen" }, { fn: "G", t: "den Gästezahlen eines Cafés (in Hundert)", per: "Monaten" }]);
  const d = retry(() => {
    const c2 = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]), c1 = pick(rng, [4, 4.5, 5, 5.2, 6]), c0 = pick(rng, [8, 10, 12, 15]);
    const root = (c1 + Math.sqrt(c1 * c1 + 4 * c2 * c0)) / (2 * c2);
    if (root < 14 || root > 35 || near(root, 1)) return null;
    return { c2, c1, c0, root, T: Math.ceil(root) + randInt(rng, 2, 6) };
  });
  const { c2, c1, c0, root, T } = d;
  const eq = `${c.fn}(t) = −${fixed(c2, 2).replace(/0$/, "")}·t² + ${fixed(c1, c1 === Math.round(c1) ? 0 : 1)}·t + ${fixed(c0, 0)}`;
  const R = [
    `Für t = ${T} wäre ${c.fn} negativ: Das Modell taugt dort nicht.`,
    "Das Modell kann nur im Bereich der Messdaten (t = 0 bis 10) als zuverlässig gelten.",
    "Eine gute Anpassung im Datenbereich sichert keine gute Prognose außerhalb.",
  ];
  const Wn = [
    `Ein hoher Wert von r² beweist, dass das Modell auch für t = ${T} stimmt.`,
    "Die Parabel gilt für alle t, weil die Gleichung für alle t definiert ist.",
    "Negative Werte sind bei Regressionen normal und stören nicht.",
  ];
  const WMSG: Record<string, string> = { [Wn[0]]: "r² beschreibt nur die Anpassung an die Messdaten, nicht die Güte weit außerhalb.", [Wn[1]]: "Definiert heißt nicht passend: Für große t wird der Wert negativ.", [Wn[2]]: "Negative Werte sind hier unmöglich: Das Modell versagt dort." };
  const nr = pick(rng, [1, 2, 2]), nw = 4 - nr;
  const rs = shuffle(rng, R).slice(0, nr), ws = shuffle(rng, Wn).slice(0, nw);
  const all = shuffle(rng, [...rs.map((t) => ({ t, ok: true })), ...ws.map((t) => ({ t, ok: false }))]);
  const answer = all.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0);
  return {
    context: "beur2: parabel",
    intro: [text(`Zu ${c.t} wurde mit Daten für t = 0 bis 10 (t in ${c.per}) eine quadratische Regression gerechnet: ${eq}. Das Bestimmtheitsmaß r² ist sehr groß.`)],
    steps: [
      step("Welche Aussagen sind richtig? Wähle alle richtigen.", [{
        t: "choice", multiple: true, options: all.map((o) => o.t), answer,
        mistakes: all.map((o, i) => ({ option: i, message: o.ok ? "Diese Aussage stimmt: Sie gehört zu den richtigen." : (WMSG[o.t] ?? "Diese Aussage stimmt nicht."), why: o.ok ? "Die Aussage passt zum Modell und zum überprüften Datenbereich." : (WMSG[o.t] ?? "Die Aussage passt nicht zum Modell."), next: "Prüfe, was außerhalb der Messdaten passiert.", short: "Gültigkeit nur im Datenbereich." })),
      }], `Setze t = 100 in $${eq}$ ein: Welchen Wert liefert das Modell?`, answer.map((i) => all[i].t).join(" | "),
        [W("Prüfen", `Die Gleichung liefert für t = ${T} den Wert ${fixed(-c2 * T * T + c1 * T + c0, 1)}.`, `${c.fn}(${T})=-${stx(c2, 2)}\\cdot ${T}^{2}+${stx(c1, 1)}\\cdot ${T}+${c0}=${ftx(-c2 * T * T + c1 * T + c0, 1)}`)]),
      { ...step(`Ab welchem t ist ${c.fn}(t) negativ? Runde auf Zehntel.`, [text("t > ", numR(root, 1, { mistakes: [mk(cl((c1 - Math.sqrt(c1 * c1 + 4 * c2 * c0)) / (2 * c2), 4), "Du hast die falsche Lösung genommen.", `Die Wurzelformel liefert zwei Nullstellen; ${c.fn}(t) wird erst nach der positiven Nullstelle negativ.`, "beurteilen.negativ")].filter((m) => Math.abs(m.value - root) > 0.05) }))],
        `Bei t = 0 liefert das Modell ${fixed(c0, 0)}. Setze ${c.fn}(t) = 0: Welche Nullstelle liegt rechts davon?`, `t ≈ ${fixed(root, 1)}`,
        [W("Nullstelle", "Die positive Lösung der Gleichung bestimmen.", `-${stx(c2, 2)}\\,t^{2}+${stx(c1, 1)}\\,t+${c0}=0\\Rightarrow t\\approx ${ftx(root, 1)}`)]),
        hintRetry: `Beginne mit $b^{2} - 4ac$: ${fixed(c1, 1)}² + 4 · ${fixed(c2, 2)} · ${fixed(c0, 0)}. Rechne diesen Ausdruck zuerst aus.` },
    ],
  };
}

function beurL3(rng: Rng): Draft {
  const c = pick(rng, [{ t: "die Anmeldungen für einen Kurs (in Tausend)", base: 2010, fn: "A" }, { t: "die Mitglieder eines Vereins (in Hundert)", base: 2012, fn: "M" }, { t: "die verkauften Kinotickets (in Tausend)", base: 2011, fn: "T" }]);
  const scen = pick(rng, ["updown", "downup", "same"] as const);
  const d = retry(() => {
    const s1 = pick(rng, [0.4, 0.5, 0.6, 0.7]) * (scen === "downup" ? -1 : 1), s2 = scen === "same" ? s1 * pick(rng, [0.9, 1, 1.1]) : -s1 * pick(rng, [0.7, 0.8, 1, 1.1]);
    const y0 = randInt(rng, 40, 70) / 10;
    const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const ys = xs.map((x) => rd(x <= 4 ? y0 + s1 * x : y0 + s1 * 4 + s2 * (x - 4) + (rng() * 2 - 1) * 0.1, 1) + (rng() * 2 - 1) * 0.0).map((v, i) => rd(v + (i <= 4 ? (rng() * 2 - 1) * 0.1 : 0), 1));
    if (Math.min(...ys) < 0.5) return null;
    const f1 = linFit(xs.slice(0, 5), ys.slice(0, 5)), f2 = linFit(xs.slice(4), ys.slice(4));
    if (anyNear([f1.m, f2.m], [2, 2])) return null;
    if (scen === "same" ? Math.abs(f1.m - f2.m) > 0.12 : f1.m * f2.m > 0 || Math.min(Math.abs(f1.m), Math.abs(f2.m)) < 0.3) return null;
    return { xs, ys, f1, f2, all: linFit(xs, ys) };
  });
  const { xs, ys, f1, f2, all } = d;
  const tbl = dataTable("x", c.fn, xs, ys, true);
  const OPTS: Record<string, string> = {
    updown: "Trendwechsel: erst steigend, dann fallend. Eine Gerade durch alle Jahre passt zu keinem der Abschnitte.",
    downup: "Trendwechsel: erst fallend, dann steigend. Eine Gerade durch alle Jahre passt zu keinem der Abschnitte.",
    same: "Kein Trendwechsel: Beide Abschnitte haben fast dieselbe Steigung, eine Gerade durch alle Jahre passt gut.",
  };
  const outl = "Ein einzelner Ausreißer verfälscht die Werte; ohne ihn wäre alles linear.";
  const wr = (Object.keys(OPTS) as (keyof typeof OPTS)[]).filter((k) => k !== scen).map((k): Opt => ({ text: OPTS[k], message: "Vergleiche die Vorzeichen und die Größe der beiden Steigungen.", why: `Die Aussage passt nicht zu den beiden Steigungen m₁ ≈ ${fixed(f1.m, 2)} und m₂ ≈ ${fixed(f2.m, 2)}: Vergleiche ihre Vorzeichen und ihre Größe.`, next: "Haben die beiden Steigungen dasselbe Vorzeichen und fast denselben Wert?", short: "Steigungen vergleichen." }));
  wr.push({ text: outl, message: "Hier ändern sich mehrere Werte nacheinander: Das ist kein einzelner Ausreißer.", why: "Ein Ausreißer ist ein einzelner Wert, der aus der Reihe fällt; hier weichen mehrere aufeinanderfolgende Werte vom Verlauf ab.", next: "Wie viele Werte weichen vom Verlauf ab?", short: "Kein einzelner Ausreißer." });
  const yr = (x: number) => String(c.base + x);
  return {
    context: `beur3: ${scen}`,
    intro: [text(`Gemessen wurden ${c.t.replace(/ \(([^)]*)\)/, ", $1")}; x: Jahre seit ${c.base}.`), tbl],
    steps: [
      { ...step(`Bestimme die Regressionsgerade nur für die Jahre ${yr(0)} bis ${yr(4)} (x = 0 bis 4). Gib die Steigung an (auf Hundertstel gerundet).`, [text("m = ", numR(f1.m, 2, { roundSlack: 1, paste: true, role: "m" }))],
        `Trage in GeoGebra die Punkte mit x = 0, 1, 2, 3, 4 ein, markiere sie und wähle Regression → Typ „linear“.`, `m ≈ ${fixed(f1.m, 2)}`, [W("Eingeben", "Nur die Punkte mit x = 0 bis 4 eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „linear“.", `m_{1}\\approx ${ftx(f1.m, 2)}`)]),
        hintRetry: `Zur Kontrolle zwei Punkte aus der Tabelle: (0 | ${fixed(ys[0], 1)}) und (4 | ${fixed(ys[4], 1)}).` },
      { ...step(`Bestimme die Regressionsgerade nur für die Jahre ${yr(4)} bis ${yr(8)} (x = 4 bis 8). Gib die Steigung an (auf Hundertstel gerundet).`, [text("m = ", numR(f2.m, 2, { roundSlack: 1, paste: true, role: "m" }))],
        `Trage in GeoGebra die Punkte mit x = 4, 5, 6, 7, 8 ein, markiere sie und wähle Regression → Typ „linear“.`, `m ≈ ${fixed(f2.m, 2)}`, [W("Eingeben", "Nur die Punkte mit x = 4 bis 8 eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „linear“.", `m_{2}\\approx ${ftx(f2.m, 2)}`)]),
        hintRetry: `Zur Kontrolle zwei Punkte aus der Tabelle: (4 | ${fixed(ys[4], 1)}) und (8 | ${fixed(ys[8], 1)}).` },
      step(`Eine Gerade durch alle neun Jahre hat die Steigung ${fixed(all.m, 2)}. Welche Aussage ist begründet?`, [choiceOf(rng, OPTS[scen], wr, 2)], `Vergleiche die Steigungen aus den Schritten 1 und 2: Haben sie dasselbe Vorzeichen und fast denselben Wert?`, OPTS[scen],
        [{ ...W("Vergleich", `m₁ ≈ ${fixed(f1.m, 2)}, m₂ ≈ ${fixed(f2.m, 2)}, alle Jahre (graue Gerade): ${fixed(all.m, 2)}.`), show: [scatterCoord(zoomWin(xs, ys), xs, ys, { xLabel: "x", yLabel: c.fn, graphs: [{ fn: linFn(all.m, all.b), color: "aux", dashed: true }, { fn: linFn(f1.m, f1.b), domain: [0, 4], color: "g1", label: "m₁" }, { fn: linFn(f2.m, f2.b), domain: [4, 8], color: "g2", label: "m₂" }] })] }]),
    ],
  };
}
reg3Blocks.push(blk("datenreg-beurteilen", byLevel((_l, r) => beurL1(r), (_l, r) => beurL2(r), (_l, r) => beurL3(r))));
void d1;
