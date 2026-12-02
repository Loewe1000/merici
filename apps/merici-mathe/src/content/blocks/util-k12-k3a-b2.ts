// Jahrgang 12/13 · Kapitel 3.2 (Agent A), Teil 1: riemann-naeherung-rechnen, riemann-unter-ober, riemann-verfeinern.
// Funktionen als Fx (Anzeige, Vorschrift, Wert aus demselben Objekt); Summen exakt oder mit Rundungsvorgabe.

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  coin, fx, fxFn, fxPoly, fxTex, fxVal, mcq, mcqMulti, mk, num, pick, randInt, retry, rq, shuffle, step, t, text, tExp, tx, wl, type Draft, type Fx, type Opt,
} from "./util-k12-k2";
import { al, areaName, fitWin, pwLine, pwPieces, pwSteps, sub, stepsPoly, treppe, type Coord } from "./util-k12-k3a";

const ALL: Level[] = [1, 2, 3];
/** Schritt mit zweitem Tipp (nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
const f4 = (v: number): string => t(Math.round(v * 10000) / 10000);

// ---------------------------------------------------------------------------
// Funktionsfamilien (monoton) für Rechtecksummen

interface Mono { f: Fx; a: number; b: number; n: number; dx: number; dir: "up" | "down"; fn: (x: number) => number; tex: string; str: string }
const mono = (poly: number[], a: number, b: number, n: number, dir: "up" | "down"): Mono => {
  const f = fxPoly(poly);
  return { f, a, b, n, dx: rq((b - a) / n), dir, fn: (x) => fxVal(f, x), tex: fxTex(f), str: fxFn(f) };
};
function monoTask(rng: Rng, dir: "up" | "down" | "any", n: [number, number] = [3, 6]): Mono {
  return retry(() => {
    const want = dir === "any" ? pick(rng, ["up", "down"] as const) : dir;
    let m: Mono;
    if (want === "up") {
      const k = randInt(rng, 0, 8);
      if (k === 0) { const b = pick(rng, [2, 3, 4]); const dx = b === 2 ? 0.5 : b === 4 ? 1 : pick(rng, [0.5, 1]); m = mono([0, 0, 1], 0, b, b / dx, "up"); }
      else if (k === 1) { const a = pick(rng, [0, 1, 2]); const c = pick(rng, [1, 2, 3, 4]); const len = pick(rng, [2, 3]); const dx = len === 2 ? 0.5 : pick(rng, [0.5, 1]); m = mono([c, 0, 1], a, a + len, len / dx, "up"); }
      else if (k === 2) { const b = pick(rng, [3, 4]); m = mono([0, 0, 0.5], 0, b, b, "up"); }
      else if (k === 3) { const b = pick(rng, [3, 4]); m = mono([0, 0, 0, 1], 0, b, b, "up"); }
      else if (k === 4) { const a = pick(rng, [0, 1]); const len = pick(rng, [3, 4]); const dx = pick(rng, [0.5, 1]); m = mono([pick(rng, [1, 2]), 0.5], a, a + len, len / dx, "up"); }
      else if (k === 5) { const a = pick(rng, [1, 2]); const len = pick(rng, [2, 3]); const dx = len === 2 ? 0.5 : pick(rng, [0.5, 1]); m = mono([0, -1, 1], a, a + len, len / dx, "up"); }
      else if (k === 6) { const b = pick(rng, [2, 3]); const dx = b === 2 ? 0.5 : pick(rng, [0.5, 1]); m = mono([1, 2, 1], 0, b, b / dx, "up"); }
      else if (k === 7) { const b = pick(rng, [2, 4]); m = mono([0, 0, 0.25], 0, b === 2 ? 4 : 4, 4, "up"); }
      else { const len = pick(rng, [3, 4]); m = mono([pick(rng, [1, 2]), 0, 0, 0.5], 0, len, len, "up"); }
    } else {
      const k = randInt(rng, 0, 4);
      if (k === 0) { const mm = pick(rng, [2, 3]); const c = mm * mm + pick(rng, [0, 0, 1]); const dx = mm === 2 ? 0.5 : pick(rng, [0.5, 1]); m = mono([c, 0, -1], 0, mm, mm / dx, "down"); }
      else if (k === 1) { const mm = pick(rng, [3, 4, 5]); m = mono([mm * mm, -2 * mm, 1], 0, mm, mm, "down"); }
      else if (k === 2) { const mm = pick(rng, [3, 4]); const dx = pick(rng, [0.5, 1]); m = mono([pick(rng, [5, 6]), -0.5], 0, mm, mm / dx, "down"); }
      else if (k === 3) { const mm = pick(rng, [2, 3]); const dx = mm === 2 ? 0.5 : 1; m = mono([pick(rng, [6, 8]), 0, -0.5], 0, mm, mm / dx, "down"); }
      else { const mm = pick(rng, [2, 3]); const dx = mm === 2 ? 0.5 : 1; m = mono([pick(rng, [9, 10]), -3], 0, mm, mm / dx, "down"); }
    }
    return m.n >= n[0] && m.n <= n[1] && Number.isInteger(m.n) && Math.min(...xsOf(m).map(m.fn)) >= 0 ? m : null;
  });
}
const xsOf = (m: { a: number; dx: number; n: number }): number[] => Array.from({ length: m.n + 1 }, (_, i) => rq(m.a + i * m.dx));
const monoCoord = (m: Mono, o: { u?: boolean; o?: boolean } = {}): Coord => {
  const xs = xsOf(m);
  const ys = xs.map(m.fn);
  const win = fitWin({ x0: m.a, x1: m.b, y0: 0, y1: Math.max(...ys) });
  const polys = [...(o.u === false ? [] : treppe(m.fn, m.a, m.b, m.n, "unter").polys), ...(o.o === false ? [] : treppe(m.fn, m.a, m.b, m.n, "ober").polys)];
  return { t: "coord", ...win, graphs: [{ fn: m.str, label: "f", domain: [m.a, m.b] }], polygons: polys };
};
/** Untersumme/Obersumme exakt aus den Funktionswerten */
const sums = (m: Mono): { u: number; o: number; ys: number[] } => {
  const ys = xsOf(m).map(m.fn);
  const left = ys.slice(0, -1).reduce((s, v) => s + v, 0) * m.dx, right = ys.slice(1).reduce((s, v) => s + v, 0) * m.dx;
  return m.dir === "up" ? { u: rq(left), o: rq(right), ys } : { u: rq(right), o: rq(left), ys };
};
const xTex = (v: number): string => tx(v);
const fAt = (i: number, m: { a: number; dx: number }): string => `f(${xTex(rq(m.a + i * m.dx))})`;

// ===========================================================================
// riemann-naeherung-rechnen

const SP = { sent: "Der Graph zeigt die Geschwindigkeit v(t) in m/s. Die Rechtecke zeigen die Wege in den einzelnen Zeitabschnitten.", aU: "m" };

function riemannRechnen(level: Level, rng: Rng): Draft {
  if (level === 1) return rechnenL1(rng);
  if (level === 2) return rechnenL2(rng);
  return rechnenL3(rng);
}

function rechnenL1(rng: Rng): Draft {
  const ctx = coin(rng, 0.3);
  const pw = pwSteps(rng, pick(rng, [3, 4]), 3, 5);
  const pieces = pwPieces(pw);
  const W = pw[pw.length - 1][0];
  const hmax = Math.max(...pw.map((q) => q[1]));
  const win = fitWin({ x0: 0, x1: W, y0: 0, y1: hmax });
  const coordC: Content = { t: "coord", ...win, ...(ctx ? { xLabel: "t in s", yLabel: "v(t) in m/s" } : {}), lines: [pwLine(pw)], polygons: stepsPoly(pieces, { label: true }) };
  const aU = ctx ? ` ${SP.aU}` : "";
  const widths = pieces.map((p) => rq(p.x1 - p.x0)), hs = pieces.map((p) => p.y0), areas = pieces.map((p) => rq(p.area));
  const total = rq(areas.reduce((s, v) => s + v, 0));
  const intro: Content[] = [text(ctx ? `Ein Radfahrer ändert seine Geschwindigkeit in Stufen. ${SP.sent}` : "Eine Treppenfunktion besteht aus Rechtecken. Die Rechtecke sind gefärbt.") , coordC];
  const s1 = step("Lies für jedes Rechteck die Breite und die Höhe ab.", [{
    t: "table", head: [["Teil"], [ctx ? "Breite in s" : "Breite"], [ctx ? "Höhe in m/s" : "Höhe"]],
    rows: pieces.map((p, i) => [[areaName(i + 1)], [num(widths[i], { mistakes: [mk(p.x1, "Das ist die rechte Grenze des Rechtecks. Die Breite ist der Abstand von links nach rechts.", "Du hast die x-Stelle am rechten Rand abgelesen, nicht die Breite.", "riemann.rand-statt-breite", { tag: "Rand statt Breite", rule: "Breite = rechter Rand − linker Rand.", next: "Subtrahiere den linken vom rechten Rand.", row: i, short: "Breite = rechter Rand − linker Rand." })] })], [num(hs[i])]]),
  }], `Rechteck A₁ reicht von x = ${t(pieces[0].x0)} bis x = ${t(pieces[0].x1)}. Welche Breite und Höhe liest du ab?`, `Breiten: ${widths.map(t).join("; ")}; Höhen: ${hs.map(t).join("; ")}.`,
    pieces.map((p, i) => wl(`Rechteck ${areaName(i + 1)}`, `Von x = ${t(p.x0)} bis x = ${t(p.x1)}, Höhe ${t(p.y0)}.`, `g=${tx(p.x1)}-${tx(p.x0)}=${tx(widths[i])}${ctx ? "\\,\\text{s}" : ""},\\quad h=${tx(hs[i])}${ctx ? "\\,\\tfrac{\\text{m}}{\\text{s}}" : ""}`)));
  const s2 = hr(step("Berechne den Inhalt jedes Rechtecks.", [{
    t: "table", head: [["Teil"], [ctx ? "Breite in s" : "Breite"], [ctx ? "Höhe in m/s" : "Höhe"], ["Inhalt"]],
    rows: pieces.map((_p, i) => [[areaName(i + 1)], [t(widths[i])], [t(hs[i])], [num(areas[i], { ...(ctx ? { unit: "m" } : {}), mistakes: [mk(widths[i] + hs[i], "Der Inhalt ist das Produkt aus Breite und Höhe, nicht die Summe.", "Du hast Breite und Höhe addiert.", "riemann.summe-statt-produkt", { tag: "addiert statt multipliziert", rule: "Rechteckinhalt = Breite · Höhe.", next: "Multipliziere Breite und Höhe, statt zu addieren.", row: i, short: "Breite mal Höhe." })] })]]),
  }], `Für A₁ gilt Breite ${t(widths[0])} und Höhe ${t(hs[0])}. Welches Produkt trägst du ein?`, `Inhalte: ${areas.map(t).join("; ")}${aU}.`,
    pieces.map((_p, i) => wl(`Rechteck ${areaName(i + 1)}`, "Breite mal Höhe.", al(pieceRowsPlain(widths[i], hs[i], areas[i], i + 1, ctx))))), `Für A₂ rechnest du ${t(widths[1])} · ${t(hs[1])}. Multipliziere die beiden Zahlen.`);
  const s3 = hr(step("Berechne die Summe aller Rechteckinhalte.", [{ t: "text", parts: ["Summe: ", num(total, { ...(ctx ? { unit: "m" } : {}), mistakes: [mk(rq(hs.reduce((s, v) => s + v, 0)), "Addiere die Inhalte der Rechtecke, nicht die Höhen.", "Du hast nur die Höhen addiert.", "riemann.hoehen-summe", { tag: "Höhen addiert", rule: "Zur Gesamtsumme werden die Rechteckinhalte addiert.", next: "Addiere die Inhalte (Breite · Höhe), nicht die Höhen.", row: 0, short: "Die Inhalte addieren." }), mk(rq(widths.reduce((s, v) => s + v, 0)), "Addiere die Inhalte der Rechtecke, nicht die Breiten.", "Du hast nur die Breiten addiert.", "riemann.breiten-summe", { tag: "Breiten addiert", rule: "Zur Gesamtsumme werden die Rechteckinhalte addiert.", next: "Addiere die Inhalte (Breite · Höhe), nicht die Breiten.", row: 0, short: "Die Inhalte addieren." })] })] }],
    `Es sind ${pieces.length} Rechtecke. Welche Inhalte addierst du?`, `Summe: ${areas.map(t).join(" + ")} = ${t(total)}${aU}.`,
    [wl("Gesamtsumme", "Die Inhalte aller Rechtecke werden addiert.", `S=${areas.map((a) => tx(a) + (ctx ? "\\,\\text{m}" : "")).join("+")}=${tx(total)}${ctx ? "\\,\\text{m}" : ""}`)]), `Die ersten beiden Inhalte sind ${t(areas[0])} und ${t(areas[1])}${aU}. Addiere sie und die übrigen.`);
  return { context: `rechnen1${ctx ? " ctx" : ""}`, intro, steps: [s1, s2, s3] };
}
const pieceRowsPlain = (w: number, h: number, a: number, i: number, ctx: boolean): string[] => [`A_{${i}}&=g\\cdot h`, `&=${tx(w)}${ctx ? "\\,\\text{s}" : ""}\\cdot ${tx(h)}${ctx ? "\\,\\tfrac{\\text{m}}{\\text{s}}" : ""}=${tx(a)}${ctx ? "\\,\\text{m}" : ""}`];

/** Summenzeile U = Δx · (f(x0) + …) = Δx · (Werte) = Ergebnis */
function sumRows(name: string, m: { a: number; dx: number; n: number }, idx: number[], ys: number[], result: number): string[] {
  const terms = idx.map((i) => fAt(i, m)).join("+");
  const vals = idx.map((i) => tx(rq(ys[i]))).join("+");
  return [`${name}&=Δx\\cdot\\left(${terms}\\right)`, `&=${tx(m.dx)}\\cdot\\left(${vals}\\right)`, `&=${tx(result)}`];
}

function rechnenL2(rng: Rng): Draft {
  const m = monoTask(rng, "any", [3, 6]);
  return rechnenFunk(m);
}

function rechnenFunk(m: Mono): Draft {
  const { u, o, ys } = sums(m);
  const n = m.n;
  const left = Array.from({ length: n }, (_, i) => i), right = Array.from({ length: n }, (_, i) => i + 1);
  const idxU = m.dir === "up" ? left : right, idxO = m.dir === "up" ? right : left;
  const total = rq(ys.reduce((s, v) => s + v, 0) * m.dx);
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von $f(x)=${m.tex}$ von x = ${t(m.a)} bis x = ${t(m.b)} wird durch ${n} gleich breite Rechtecke angenähert. Die Rechtecke der Untersumme sind gefüllt, die der Obersumme schraffiert.`), monoCoord(m)];
  const s1 = step("Wie breit ist jedes Rechteck?", [{ t: "text", parts: ["Δx = ", num(m.dx, { decimal: true, signed: false, mistakes: [mk(rq(m.b - m.a), "Das ist die Länge des ganzen Intervalls. Teile sie durch die Anzahl der Rechtecke.", "Du hast die Länge des Intervalls eingetragen, nicht die Breite eines Rechtecks.", "riemann.intervall-statt-dx", { tag: "ganze Länge", rule: "Δx = (b − a) : n.", next: "Teile die Intervalllänge durch die Anzahl der Rechtecke.", row: 0, short: "Δx = (b − a) : n." }), mk(rq(1 / n), "Teile die Länge des Intervalls durch die Anzahl: (b − a) : n.", "Du hast 1 durch n geteilt, ohne die Länge des Intervalls zu beachten.", "riemann.eins-durch-n", { tag: "nur 1 : n", rule: "Δx = (b − a) : n.", next: "Nimm die Intervalllänge als Zähler, nicht 1.", row: 0, short: "Δx = (b − a) : n." })] })] }],
    `Das Intervall reicht von x = ${t(m.a)} bis x = ${t(m.b)} und hat ${n} Rechtecke. Wie breit ist jedes?`, `Δx = ${t(rq(m.b - m.a))} : ${n} = ${t(m.dx)}.`, [wl("Breite", "Länge des Intervalls durch die Anzahl der Rechtecke.", `Δx=\\frac{b-a}{n}=\\frac{${xTex(m.b)}-${xTex(m.a)}}{${n}}=${tx(m.dx)}`)]);
  const s2 = hr(step("Berechne die Funktionswerte an den Teilungsstellen.", [{
    t: "table", head: [["x"], ["f(x)"]],
    rows: xsOf(m).map((x, i) => [[t(x)], [num(ys[i], { decimal: true, signed: false, width: 6 })]]),
  }], `Setze x = ${t(m.a)} in $f(x)=${m.tex}$ ein. Was ist der erste Wert in der Tabelle?`, `Werte: ${ys.map((v) => f4(v)).join("; ")}.`,
    [wl("Einsetzen", "Jede Stelle wird in f eingesetzt.", al(xsOf(m).map((x, i) => `f(${tx(x)})&=${tx(rq(ys[i]))}`)))]), `Der zweite Wert gehört zu x = ${t(xsOf(m)[1])}. Setze diese Stelle in $f(x)=${m.tex}$ ein.`);
  const s3 = hr(step("Berechne die Untersumme (die Höhe ist der kleinste Funktionswert im Teilintervall).",
    [{ t: "text", parts: ["U = ", num(u, { decimal: true, signed: false, width: 6, mistakes: [mk(o, "Das ist die Obersumme. Für die Untersumme zählt der kleinste Wert im Teilintervall.", "Du hast die größten Funktionswerte genommen.", "riemann.ober-statt-unter", { tag: "Obersumme berechnet", rule: "Die Untersumme verwendet den kleinsten Funktionswert jedes Teilintervalls.", next: m.dir === "up" ? "Nimm die linken Randwerte." : "Nimm die rechten Randwerte.", row: 0, short: m.dir === "up" ? "Untersumme: linke Randwerte (f steigt)." : "Untersumme: rechte Randwerte (f fällt)." }), mk(total, `Du hast alle ${n + 1} Funktionswerte addiert. Jedes Rechteck hat nur eine Höhe: Es sind ${n} Werte.`, "Linke und rechte Randwerte wurden zusammen verwendet.", "riemann.alle-werte", { tag: "zu viele Summanden", rule: `Jedes der ${n} Rechtecke hat genau eine Höhe.`, next: `Verwende nur ${n} Funktionswerte (eine Seite je Teilintervall).`, row: 0, short: `Nur ${n} Höhen.` })] })] }],
    m.dir === "up" ? `$f$ steigt von x = ${t(m.a)} bis x = ${t(m.b)}. Welcher Randwert eines Teilintervalls ist der kleinste?` : `$f$ fällt von x = ${t(m.a)} bis x = ${t(m.b)}. Welcher Randwert eines Teilintervalls ist der kleinste?`, `U = ${t(u)}.`,
    [wl("Untersumme", m.dir === "up" ? "f steigt: kleinster Wert links im Teilintervall." : "f fällt: kleinster Wert rechts im Teilintervall.", al(sumRows("U", m, idxU, ys, u)))]), `Δx = ${t(m.dx)}. Nimm an jedem Teilintervall den ${m.dir === "up" ? "linken" : "rechten"} Randwert.`);
  const s4 = hr(step("Berechne die Obersumme (die Höhe ist der größte Funktionswert im Teilintervall).", [{ t: "text", parts: ["O = ", num(o, { decimal: true, signed: false, width: 6, mistakes: [mk(u, "Das ist die Untersumme. Für die Obersumme zählt der größte Wert im Teilintervall.", "Du hast die kleinsten Funktionswerte genommen.", "riemann.unter-statt-ober", { tag: "Untersumme berechnet", rule: "Die Obersumme verwendet den größten Funktionswert jedes Teilintervalls.", next: m.dir === "up" ? "Nimm die rechten Randwerte." : "Nimm die linken Randwerte.", row: 0, short: m.dir === "up" ? "Obersumme: rechte Randwerte (f steigt)." : "Obersumme: linke Randwerte (f fällt)." })] })] }],
    m.dir === "up" ? `$f$ steigt von x = ${t(m.a)} bis x = ${t(m.b)}. Welcher Randwert eines Teilintervalls ist der größte?` : `$f$ fällt von x = ${t(m.a)} bis x = ${t(m.b)}. Welcher Randwert eines Teilintervalls ist der größte?`, `O = ${t(o)}.`,
    [wl("Obersumme", m.dir === "up" ? "f steigt: größter Wert rechts im Teilintervall." : "f fällt: größter Wert links im Teilintervall.", al(sumRows("O", m, idxO, ys, o)))]), `Δx = ${t(m.dx)}. Nimm an jedem Teilintervall den ${m.dir === "up" ? "rechten" : "linken"} Randwert.`);
  return { context: `rechnen2 ${m.dir} n=${n}`, intro, steps: [hr(s1, `Verteile die Länge ${t(rq(m.b - m.a))} gleichmäßig auf ${n} Rechtecke. Welche Rechnung mit ${t(rq(m.b - m.a))} und ${n} liefert die Breite eines Rechtecks?`), s2, s3, s4] };
}

interface Exp { f: Fx; a: number; b: number; n: number; dx: number; dir: "up" | "down"; fn: (x: number) => number; tex: string; str: string }
function expTask(rng: Rng): Exp {
  const opts: { k: number; a: number; b: number; n: number }[] = [
    { k: 1, a: 0, b: 2, n: 4 }, { k: 1, a: 0, b: 1, n: 4 }, { k: 1, a: 1, b: 3, n: 4 }, { k: -1, a: 0, b: 2, n: 4 }, { k: -1, a: 0, b: 3, n: 6 }, { k: 0.5, a: 0, b: 4, n: 4 }, { k: 1, a: 0, b: 3, n: 6 }, { k: -0.5, a: 0, b: 4, n: 4 },
  ];
  const o = pick(rng, opts);
  const f = fx(tExp(1, o.k, 0));
  return { f, a: o.a, b: o.b, n: o.n, dx: rq((o.b - o.a) / o.n), dir: o.k > 0 ? "up" : "down", fn: (x) => fxVal(f, x), tex: fxTex(f), str: fxFn(f) };
}

function rechnenL3(rng: Rng): Draft {
  if (coin(rng, 0.3)) return rechnenTR(rng);
  const m = monoTask(rng, "any", [3, 6]);
  const { u, o, ys } = sums(m);
  const n = m.n;
  const left = Array.from({ length: n }, (_, i) => i), right = Array.from({ length: n }, (_, i) => i + 1);
  const idxU = m.dir === "up" ? left : right, idxO = m.dir === "up" ? right : left;
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von $f(x)=${m.tex}$ von x = ${t(m.a)} bis x = ${t(m.b)} wird durch ${n} gleich breite Rechtecke angenähert. Die Rechtecke der Untersumme sind gefüllt, die der Obersumme schraffiert.`), monoCoord(m)];
  const right1 = m.dir === "up" ? "linken" : "rechten";
  const s1 = step("Welche Funktionswerte liefern die Untersumme?", [{ t: "text", parts: [`Für die Untersumme nimmt man die Funktionswerte an den `, { gap: "select", options: ["linken", "rechten"], answer: m.dir === "up" ? 0 : 1, mistakes: [{ option: m.dir === "up" ? 1 : 0, message: m.dir === "up" ? "Bei einer steigenden Funktion ist der Wert links am kleinsten." : "Bei einer fallenden Funktion ist der Wert rechts am kleinsten.", why: "Die Untersumme verwendet in jedem Teilintervall den kleinsten Funktionswert.", tag: "falsche Seite", short: "Untersumme = kleinster Wert im Teilintervall.", row: 0 }] }, " Randpunkten der Teilintervalle."] }],
    `Steigt oder fällt $f(x)=${m.tex}$ auf [${t(m.a)}; ${t(m.b)}]? Welcher Randwert ist dann der kleinste?`, `Hier ${m.dir === "up" ? "steigt" : "fällt"} f: Die kleinsten Werte stehen an den ${right1} Randpunkten.`,
    [wl("Monotonie", `f ${m.dir === "up" ? "steigt" : "fällt"} im Intervall, also liegt der kleinste Wert im Teilintervall ${m.dir === "up" ? "links" : "rechts"}.`)]);
  const s2 = hr(step("Berechne die Untersumme.", [{ t: "text", parts: ["U = ", num(u, { decimal: true, signed: false, width: 6, mistakes: [mk(o, "Das ist die Obersumme. Für die Untersumme zählt der kleinste Wert im Teilintervall.", "Du hast die größten Funktionswerte genommen.", "riemann.ober-statt-unter", { tag: "Obersumme berechnet", rule: "Die Untersumme verwendet den kleinsten Funktionswert jedes Teilintervalls.", next: "Nimm den kleinsten Wert im Teilintervall.", row: 0, short: "Untersumme: kleinster Wert." })] })] }],
    `Welcher Randpunkt hat in jedem Teilintervall den kleinsten Funktionswert? Welche Werte liest du an diesem Randpunkt für $f(x)=${m.tex}$ ab?`, `U = ${t(u)}.`, [wl("Untersumme", "Δx mal die Summe der Funktionswerte an den gewählten Randpunkten.", al(sumRows("U", m, idxU, ys, u)))]), `Δx = ${t(m.dx)}. Die kleinsten Werte stehen hier am ${right1} Rand.`);
  const s3 = hr(step("Berechne die Obersumme.", [{ t: "text", parts: ["O = ", num(o, { decimal: true, signed: false, width: 6, mistakes: [mk(u, "Das ist die Untersumme. Für die Obersumme zählt der größte Wert im Teilintervall.", "Du hast die kleinsten Funktionswerte genommen.", "riemann.unter-statt-ober", { tag: "Untersumme berechnet", rule: "Die Obersumme verwendet den größten Funktionswert jedes Teilintervalls.", next: "Nimm den größten Wert im Teilintervall.", row: 0, short: "Obersumme: größter Wert." })] })] }],
    `Nimm die anderen Randwerte als bei U. Welche Summe ergibt sich mit Δx = ${t(m.dx)}?`, `O = ${t(o)}.`, [wl("Obersumme", "Δx mal die Summe der Funktionswerte an den anderen Randpunkten.", al(sumRows("O", m, idxO, ys, o)))]), `Δx = ${t(m.dx)}. Nimm jetzt den ${m.dir === "up" ? "rechten" : "linken"} Rand.`);
  const mid = rq((u + o) / 2);
  const s4 = hr(step("Schätze den Flächeninhalt A als Mittelwert von Untersumme und Obersumme.", [{ t: "text", parts: ["A ≈ ", num(mid, { decimal: true, signed: false, width: 6, mistakes: [mk(u, "Das ist die Untersumme. Der Flächeninhalt liegt zwischen Untersumme und Obersumme: nimm den Mittelwert.", "Du hast nur die Untersumme eingetragen.", "riemann.nur-u", { tag: "nur Untersumme", rule: "Der Flächeninhalt liegt zwischen Untersumme und Obersumme.", next: "Bilde den Mittelwert von U und O.", row: 0, short: "Mittelwert von U und O." })] })] }],
    `Bei ${n} Rechtecken von x = ${t(m.a)} bis x = ${t(m.b)} umschließen U und O die Fläche. Welcher Wert liegt in der Mitte?`, `A ≈ (${t(u)} + ${t(o)}) : 2 = ${t(mid)}.`,
    [wl("Mittelwert", "Der Mittelwert liegt in der Mitte zwischen U und O.", `A\\approx\\frac{U+O}{2}=\\frac{${tx(u)}+${tx(o)}}{2}=${tx(mid)}`)]), `U = ${t(u)} und O = ${t(o)}. Welcher Wert liegt genau in der Mitte?`);
  return { context: `rechnen3 ${m.dir} n=${n}`, intro, steps: [s1, s2, s3, s4] };
}

function rechnenTR(rng: Rng): Draft {
  const m = expTask(rng);
  const n = m.n;
  const ys = xsOf(m).map(m.fn);
  const left = Array.from({ length: n }, (_, i) => i), right = Array.from({ length: n }, (_, i) => i + 1);
  const idxU = m.dir === "up" ? left : right, idxO = m.dir === "up" ? right : left;
  const U = idxU.reduce((s, i) => s + ys[i], 0) * m.dx, O = idxO.reduce((s, i) => s + ys[i], 0) * m.dx;
  const r2 = (v: number) => t(Math.round(v * 100) / 100);
  const xsrc = { a: m.a, dx: m.dx, n };
  const rowsTR = (name: string, idx: number[], res: number): string[] => [`${name}&=Δx\\cdot\\left(${idx.map((i) => fAt(i, xsrc)).join("+")}\\right)`, `&=${tx(m.dx)}\\cdot\\left(${idx.map((i) => tx(Math.round(ys[i] * 100) / 100)).join("+")}\\right)`, `&\\approx ${tx(Math.round(res * 100) / 100)}`];
  const coordC: Coord = monoCoord(m as unknown as Mono);
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von $f(x)=${m.tex}$ von x = ${t(m.a)} bis x = ${t(m.b)} wird durch ${n} gleich breite Rechtecke angenähert. Die Rechtecke der Untersumme sind gefüllt, die der Obersumme schraffiert.`), coordC];
  const s1 = step("Wie breit ist jedes Rechteck?", [{ t: "text", parts: ["Δx = ", num(m.dx, { decimal: true, signed: false, mistakes: [mk(rq(m.b - m.a), "Das ist die Länge des ganzen Intervalls. Teile sie durch die Anzahl der Rechtecke.", "Du hast die Länge des Intervalls eingetragen, nicht die Breite eines Rechtecks.", "riemann.intervall-statt-dx", { tag: "ganze Länge", rule: "Δx = (b − a) : n.", next: "Teile die Intervalllänge durch die Anzahl der Rechtecke.", row: 0, short: "Δx = (b − a) : n." })] })] }],
    `Das Intervall reicht von x = ${t(m.a)} bis x = ${t(m.b)} und hat ${n} Rechtecke. Wie breit ist jedes?`, `Δx = ${t(rq(m.b - m.a))} : ${n} = ${t(m.dx)}.`, [wl("Breite", "Länge des Intervalls durch die Anzahl der Rechtecke.", `Δx=\\frac{b-a}{n}=\\frac{${xTex(m.b)}-${xTex(m.a)}}{${n}}=${tx(m.dx)}`)]);
  const s2 = step("Welche Funktionswerte liefern die Untersumme?", [{ t: "text", parts: ["Für die Untersumme nimmt man die Funktionswerte an den ", { gap: "select", options: ["linken", "rechten"], answer: m.dir === "up" ? 0 : 1, mistakes: [{ option: m.dir === "up" ? 1 : 0, message: m.dir === "up" ? "Bei einer steigenden Funktion ist der Wert links am kleinsten." : "Bei einer fallenden Funktion ist der Wert rechts am kleinsten.", why: "Die Untersumme verwendet in jedem Teilintervall den kleinsten Funktionswert.", tag: "falsche Seite", short: "Untersumme = kleinster Wert im Teilintervall.", row: 0 }] }, " Randpunkten der Teilintervalle."] }],
    `$f(x)=${m.tex}$ ${m.dir === "up" ? "steigt" : "fällt"} auf dem Intervall. Welcher Randwert ist der kleinste?`, `Hier ${m.dir === "up" ? "steigt" : "fällt"} f: Die kleinsten Werte stehen an den ${sideWord(m.dir)} Randpunkten.`,
    [wl("Monotonie", `f ${m.dir === "up" ? "steigt" : "fällt"} im Intervall, also liegt der kleinste Wert im Teilintervall ${m.dir === "up" ? "links" : "rechts"}.`)]);
  const s3 = hr(step("Berechne die Untersumme U (auf zwei Nachkommastellen runden).", [{ t: "text", parts: ["U ≈ ", num(U, { decimal: true, signed: false, round: 2, width: 5, mistakes: [mk(O, "Das ist die Obersumme. Für die Untersumme zählt der kleinste Wert im Teilintervall.", "Du hast die größten Funktionswerte genommen.", "riemann.ober-statt-unter", { tag: "Obersumme berechnet", rule: "Die Untersumme verwendet den kleinsten Funktionswert jedes Teilintervalls.", next: m.dir === "up" ? "Nimm die linken Randwerte." : "Nimm die rechten Randwerte.", row: 0, short: m.dir === "up" ? "Untersumme: linke Randwerte (f steigt)." : "Untersumme: rechte Randwerte (f fällt)." })] })] }],
    `Δx = ${t(m.dx)}. Welche Funktionswerte an den ${sideWord(m.dir)} Randpunkten summierst du?`, `U ≈ ${r2(U)}.`,
    [wl("Untersumme", m.dir === "up" ? "f steigt: kleinster Wert links." : "f fällt: kleinster Wert rechts.", al(rowsTR("U", idxU, U)))]), `Δx = ${t(m.dx)}. In jedem der ${n} Teilintervalle zählt der Wert am ${sideWord(m.dir)} Rand.`);
  const s4 = hr(step("Berechne die Obersumme O (auf zwei Nachkommastellen runden).", [{ t: "text", parts: ["O ≈ ", num(O, { decimal: true, signed: false, round: 2, width: 5, mistakes: [mk(U, "Das ist die Untersumme. Für die Obersumme zählt der größte Wert im Teilintervall.", "Du hast die kleinsten Funktionswerte genommen.", "riemann.unter-statt-ober", { tag: "Untersumme berechnet", rule: "Die Obersumme verwendet den größten Funktionswert jedes Teilintervalls.", next: "Nimm den größten Wert im Teilintervall.", row: 0, short: "Obersumme: größter Wert." })] })] }],
    `Nimm die anderen Randpunkte als bei U. Welche Summe ergibt sich mit Δx = ${t(m.dx)}?`, `O ≈ ${r2(O)}.`,
    [wl("Obersumme", m.dir === "up" ? "f steigt: größter Wert rechts." : "f fällt: größter Wert links.", al(rowsTR("O", idxO, O)))]), `Δx = ${t(m.dx)}. In jedem Teilintervall zählt jetzt der Wert am ${m.dir === "up" ? "rechten" : "linken"} Rand.`);
  return { context: `rechnen3tr ${m.tex} n=${n}`, intro, steps: [hr(s1, `Das Intervall ist ${t(rq(m.b - m.a))} lang. Teile die Länge durch ${n}.`), s2, s3, s4] };
}

// ===========================================================================
// riemann-unter-ober

const r0 = (o: Opt): Opt => ({ row: 0, tag: "Aussage stimmt", short: "Diese Aussage stimmt.", ...o });
const sideWord = (dir: "up" | "down") => (dir === "up" ? "linken" : "rechten");

function unterOber(level: Level, rng: Rng): Draft {
  if (level === 1) return uoL1(rng);
  if (level === 2) return uoL2(rng);
  return uoL3(rng);
}

function cardCoord(m: { fn: (x: number) => number; str: string; a: number; b: number }, polys: NonNullable<Coord["polygons"]>, win: ReturnType<typeof fitWin>): Content {
  return { t: "coord", ...win, graphs: [{ fn: m.str, domain: [m.a, m.b] }], polygons: polys.map((q) => ({ points: q.points, fill: false as const, hatch: "accent" as const, color: "accent" as const })) };
}

function uoL1(rng: Rng): Draft {
  const m = monoTask(rng, "up", [3, 5]);
  const U = treppe(m.fn, m.a, m.b, m.n, "unter"), O = treppe(m.fn, m.a, m.b, m.n, "ober");
  const ys = xsOf(m).map(m.fn);
  const win = fitWin({ x0: m.a, x1: m.b, y0: 0, y1: Math.max(...ys) });
  const uFirst = coin(rng);
  const cards = uFirst ? [cardCoord(m, U.polys, win), cardCoord(m, O.polys, win)] : [cardCoord(m, O.polys, win), cardCoord(m, U.polys, win)];
  const s1 = step("Welche Treppe liefert die Untersumme?", [{
    t: "choice", options: ["Bild A", "Bild B"], answer: [uFirst ? 0 : 1], cards,
    mistakes: [{ option: uFirst ? 1 : 0, message: "Bei der Untersumme liegen die Rechtecke ganz unter dem Graphen.", why: "Du hast das Bild gewählt, dessen Rechtecke über den Graphen hinausragen: Das ist die Obersumme.", tag: "Obersumme gewählt", short: "Untersumme: Rechtecke unter dem Graphen.", row: 0 }],
  }], `Vergleiche die Rechtecke mit dem Graphen von $f(x)=${m.tex}$. Liegen sie darunter oder ragen sie darüber?`, `Die Untersumme ist Bild ${uFirst ? "A" : "B"}.`, [wl("Lage der Rechtecke", `Im Bild ${uFirst ? "A" : "B"} liegen alle Rechtecke unter dem Graphen von $f(x)=${m.tex}$.`)]);
  s1.content.unshift(text(`Der Graph von $f(x)=${m.tex}$ von x = ${t(m.a)} bis x = ${t(m.b)} wird mit ${m.n} Rechtecken angenähert.`));
  const rightP: Opt[] = [
    { text: "Die Untersumme ist kleiner als die Obersumme.", message: "Doch: Die Rechtecke der Untersumme liegen unter denen der Obersumme." },
    { text: "Der Flächeninhalt unter dem Graphen liegt zwischen der Untersumme und der Obersumme.", message: "Doch: Der Graph liegt zwischen den beiden Treppen." },
    { text: "Mit mehr Rechtecken liegen Untersumme und Obersumme näher beieinander.", message: "Doch: Je schmaler die Rechtecke, desto kleiner der Unterschied." },
    { text: `Die Höhen der Untersumme liegen bei dieser Funktion am ${sideWord("up")} Rand der Teilintervalle.`, message: "Doch: f steigt, also ist der kleinste Wert links." },
  ];
  const wrongP: Opt[] = [
    { text: "Der Flächeninhalt unter dem Graphen ist kleiner als die Untersumme.", message: "Der Graph liegt über den Rechtecken der Untersumme: Der Flächeninhalt ist größer.", why: "Die Untersumme liegt unter dem Graphen, also unter dem Flächeninhalt.", tag: "Vergleich vertauscht", short: "Untersumme ≤ Flächeninhalt ≤ Obersumme." },
    { text: "Die Obersumme ist kleiner als der Flächeninhalt unter dem Graphen.", message: "Die Obersumme ragt über den Graphen hinaus: Sie ist größer als der Flächeninhalt.", why: "Die Obersumme liegt über dem Flächeninhalt.", tag: "Vergleich vertauscht", short: "Untersumme ≤ Flächeninhalt ≤ Obersumme." },
    { text: "Die Untersumme ist größer als die Obersumme.", message: "Die Untersumme liegt immer unter der Obersumme.", why: "Die Rechtecke der Untersumme sind niedriger.", tag: "Vergleich vertauscht", short: "Untersumme ≤ Obersumme." },
    { text: `Die Höhen der Untersumme liegen bei dieser Funktion am ${sideWord("down")} Rand der Teilintervalle.`, message: "f steigt: Der kleinste Wert im Teilintervall ist links.", why: "Du hast den falschen Rand gewählt.", tag: "falscher Rand", short: "Steigend: Untersumme links." },
    { text: "Die Obersumme wird mit mehr Rechtecken immer größer.", message: "Mit mehr Rechtecken nähert sich die Obersumme von oben dem Flächeninhalt: Sie wird kleiner.", why: "Die Rechtecke schmiegen sich enger an den Graphen.", tag: "Entwicklung falsch", short: "Obersumme sinkt, Untersumme steigt." },
  ];
  const mc = mcqMulti(rng, rightP.map(r0), wrongP.map(r0), 4, 1, 3)!;
  const s2 = step("Welche Aussagen stimmen?", [mc], `Vergleiche U und O mit der Fläche unter $f(x)=${m.tex}$. Welche Größe liegt dazwischen?`, "Die Wahl folgt aus der Lage der Rechtecke zum Graphen.", [wl("Lage der Treppen", "Die Untersumme liegt unter dem Graphen, die Obersumme darüber.", "U\\le A\\le O")]);
  return { context: `uo1 ${uFirst ? "A" : "B"}`, intro: [], steps: [s1, s2] };
}

function uoL2(rng: Rng): Draft {
  const m = monoTask(rng, "any", [3, 5]);
  const ys = xsOf(m).map(m.fn);
  const win = fitWin({ x0: m.a, x1: m.b, y0: 0, y1: Math.max(...ys) });
  const U = treppe(m.fn, m.a, m.b, m.n, "unter"), O = treppe(m.fn, m.a, m.b, m.n, "ober");
  const intro: Content[] = [text(`Der Graph von $f(x)=${m.tex}$ von x = ${t(m.a)} bis x = ${t(m.b)} wird mit ${m.n} Rechtecken angenähert. Die Rechtecke der Untersumme sind gefüllt, die der Obersumme schraffiert.`), { t: "coord", ...win, graphs: [{ fn: m.str, label: "f", domain: [m.a, m.b] }], polygons: [...U.polys, ...O.polys] }];
  const r = m.dir === "up" ? 0 : 1;
  const s1 = step("Welche Randwerte verwendet die Untersumme?", [{ t: "text", parts: ["Die Untersumme verwendet die Funktionswerte am ", { gap: "select", options: ["linken", "rechten"], answer: r, mistakes: [{ option: 1 - r, message: m.dir === "up" ? "f steigt: Der kleinste Wert im Teilintervall ist links." : "f fällt: Der kleinste Wert im Teilintervall ist rechts.", why: "Die Untersumme verwendet in jedem Teilintervall den kleinsten Funktionswert.", tag: "falsche Seite", short: "Untersumme = kleinster Wert im Teilintervall.", row: 0 }] }, " Rand jedes Teilintervalls."] }],
    `$f(x)=${m.tex}$ ${m.dir === "up" ? "steigt" : "fällt"} von ${t(m.a)} bis ${t(m.b)}. Welcher Randwert ist im Teilintervall der kleinste?`, `f ${m.dir === "up" ? "steigt" : "fällt"}: kleinster Wert am ${sideWord(m.dir)} Rand.`, [wl("Monotonie", `f ${m.dir === "up" ? "steigt" : "fällt"}: Der kleinste Wert liegt im Teilintervall ${m.dir === "up" ? "links" : "rechts"}.`)]);
  const n = m.n, n2 = 2 * n;
  const rightT = `U${sub(n)} < U${sub(n2)} < A < O${sub(n2)} < O${sub(n)}`;
  const wrongT: Opt[] = [
    { text: `U${sub(n2)} < U${sub(n)} < A < O${sub(n)} < O${sub(n2)}`, message: "Mit mehr Rechtecken liegt die Untersumme näher am Flächeninhalt: Sie ist größer als bei weniger Rechtecken.", why: "Du hast die Reihenfolge der Näherungen umgekehrt.", tag: "Reihenfolge umgekehrt", short: "Mehr Rechtecke: näher am Flächeninhalt." },
    { text: `U${sub(n)} < U${sub(n2)} < A < O${sub(n)} < O${sub(n2)}`, message: "Auch die Obersumme wird mit mehr Rechtecken besser: Sie liegt dann näher am Flächeninhalt.", why: "Bei der Obersumme ist die Reihenfolge anders als bei der Untersumme.", tag: "Obersumme falsch", short: "Mehr Rechtecke: O sinkt, U steigt." },
    { text: `U${sub(n2)} < U${sub(n)} < A < O${sub(n2)} < O${sub(n)}`, message: "Mit mehr Rechtecken liegt die Untersumme näher am Flächeninhalt: Sie ist größer.", why: "Du hast die Untersummen vertauscht.", tag: "Untersumme falsch", short: "Mehr Rechtecke: U steigt." },
  ];
  const s2 = step(`Die Anzahl der Rechtecke wird von ${n} auf ${n2} verdoppelt. Welche Reihenfolge stimmt?`, [mcq(rng, { text: rightT }, wrongT.map(r0), 4)], `Bei ${n} und ${n2} Rechtecken: Wird U beim Verdoppeln größer oder kleiner? Und O?`, `Es gilt ${rightT}.`, [wl("Annäherung", "Mit doppelt so vielen Rechtecken liegen beide Summen näher am Flächeninhalt A.", `U_{${n}}<U_{${n2}}<A<O_{${n2}}<O_{${n}}`)]);
  return { context: `uo2 ${m.dir}`, intro, steps: [s1, s2] };
}

function uoL3(rng: Rng): Draft {
  type G = { fn: (x: number) => number; str: string; tex: string; a: number; b: number; n: number; crit: number[] };
  const g: G = retry(() => {
    if (coin(rng)) {
      const mm = randInt(rng, 1, 3), c = randInt(rng, 4, 7);
      const f = fxPoly([c - mm * mm, 2 * mm, -1]);
      return { fn: (x: number) => fxVal(f, x), str: fxFn(f), tex: fxTex(f), a: mm - 2, b: mm + 2, n: pick(rng, [3, 5]), crit: [mm] };
    }
    const c = randInt(rng, 3, 5);
    const f = fxPoly([c, -3, 0, 1]);
    return { fn: (x: number) => fxVal(f, x), str: fxFn(f), tex: fxTex(f), a: -2, b: 2, n: 3, crit: [-1, 1] };
  });
  const U = treppe(g.fn, g.a, g.b, g.n, "unter", g.crit), O = treppe(g.fn, g.a, g.b, g.n, "ober", g.crit), Lk = treppe(g.fn, g.a, g.b, g.n, "links", g.crit);
  const diff = (p: number[], q: number[]) => p.some((v, i) => Math.abs(v - q[i]) > 1e-6);
  if (!(diff(Lk.heights, U.heights) && diff(Lk.heights, O.heights))) return uoL3(rng);
  const pts = Array.from({ length: 41 }, (_, i) => g.fn(g.a + ((g.b - g.a) * i) / 40));
  const win = fitWin({ x0: g.a, x1: g.b, y0: 0, y1: Math.max(...pts) });
  const polys: Record<string, NonNullable<Coord["polygons"]>> = { U: U.polys, O: O.polys, L: Lk.polys.map((p) => ({ ...p, fill: false, hatch: "ink" as const, color: "muted" as const })) };
  const order = shuffle(rng, ["U", "O", "L"]);
  const names = ["Bild A", "Bild B", "Bild C"];
  const cards = order.map((k) => cardCoord(g, polys[k], win));
  const rightIdx = order.indexOf("U");
  const wrongMsg: Record<string, { message: string; why: string; tag: string }> = {
    O: { message: "Hier liegen die Rechtecke über dem Graphen: Das ist die Obersumme.", why: "Die Untersumme verwendet den kleinsten Wert im Teilintervall.", tag: "Obersumme gewählt" },
    L: { message: "Bei einem Hoch- oder Tiefpunkt im Teilintervall liegen Minimum und Maximum nicht am Rand.", why: "Die Rechtecke verwenden nur die linken Randwerte. Das ist hier weder die Untersumme noch die Obersumme.", tag: "linke Randwerte" },
  };
  const intro: Content[] = [text(`Der Graph von $f(x)=${g.tex}$ von x = ${t(g.a)} bis x = ${t(g.b)} wird mit ${g.n} gleich breiten Rechtecken angenähert. Die Funktion steigt und fällt in diesem Bereich.`)];
  const s1 = step("Welches Bild zeigt die Untersumme?", [{
    t: "choice", options: names, answer: [rightIdx], cards,
    mistakes: order.flatMap((k, i) => (k === "U" ? [] : [{ option: i, message: wrongMsg[k].message, why: wrongMsg[k].why, tag: wrongMsg[k].tag, short: "Untersumme = kleinster Funktionswert im Teilintervall.", row: 0 }])),
  }], `Die Funktion steigt und fällt zwischen x = ${t(g.a)} und x = ${t(g.b)}. Wo liegt der kleinste Funktionswert eines Teilintervalls?`, `${names[rightIdx]} zeigt die Untersumme.`, [wl("Kleinster Wert", "Die Höhe jedes Rechtecks ist der kleinste Funktionswert im Teilintervall; bei einem Tiefpunkt im Teilintervall liegt er nicht am Rand.")]);
  const rightP: Opt[] = [
    { text: "Die Höhe jedes Rechtecks der Untersumme ist der kleinste Funktionswert im Teilintervall.", message: "Doch: Das ist die Definition der Untersumme." },
    { text: "Hat f in einem Teilintervall einen Hochpunkt, so liegt die Höhe der Obersumme dort nicht am Rand.", message: "Doch: Der größte Wert ist dann der Hochpunkt." },
    { text: "Die linken Randwerte liefern bei dieser Funktion weder die Untersumme noch die Obersumme.", message: "Doch: Die Höhen der linken Randwerte stimmen mit keiner der beiden Treppen überein." },
    { text: "Die Untersumme ist höchstens so groß wie die Obersumme.", message: "Doch: Jede Höhe der Untersumme ist höchstens so groß wie die der Obersumme." },
  ];
  const wrongP: Opt[] = [
    { text: "Die Untersumme verwendet immer die Funktionswerte am linken Rand.", message: "Nur bei einer steigenden Funktion. Hier steigt und fällt f.", why: "Linke Randwerte sind nur bei steigenden Funktionen der kleinste Wert.", tag: "immer links", short: "Untersumme = kleinster Wert im Teilintervall." },
    { text: "Die Obersumme verwendet immer die Funktionswerte am rechten Rand.", message: "Nur bei einer steigenden Funktion. Hier steigt und fällt f.", why: "Rechte Randwerte sind nur bei steigenden Funktionen der größte Wert.", tag: "immer rechts", short: "Obersumme = größter Wert im Teilintervall." },
    { text: "Bei einem Hochpunkt im Teilintervall ist die Obersumme kleiner als der Flächeninhalt.", message: "Die Obersumme ist nie kleiner als der Flächeninhalt.", why: "Die Obersumme verwendet den größten Wert und liegt über dem Graphen.", tag: "Obersumme zu klein", short: "Untersumme ≤ Flächeninhalt ≤ Obersumme." },
  ];
  const mc = mcqMulti(rng, rightP.map(r0), wrongP.map(r0), 4, 1, 3)!;
  const s2 = step("Welche Aussagen stimmen?", [mc], `Betrachte $f(x)=${g.tex}$ auf einem Teilintervall. Liegt der größte Wert immer am Rand?`, "Die Höhen der Summen sind kleinste bzw. größte Funktionswerte, nicht automatisch Randwerte.", [wl("Kleinster und größter Wert", "Bei steigenden und fallenden Stücken liegen Minimum und Maximum eines Teilintervalls nicht immer am Rand.")]);
  return { context: "uo3", intro, steps: [s1, s2] };
}

// ===========================================================================
// riemann-verfeinern

/** Familien auf [0; 1]: exakte Summen als Bruch (Zähler, Nenner), D = Konstante / n */
interface VFam { id: string; tex: string; dir: "up" | "down"; uOf: (n: number) => [number, number]; oOf: (n: number) => [number, number]; dConst: number; dec3: boolean }
const BASE: { id: string; p: number[]; dir: "up" | "down"; u: (n: number) => [number, number]; o: (n: number) => [number, number] }[] = [
  { id: "x2", p: [0, 0, 1], dir: "up", u: (n) => [(n - 1) * (2 * n - 1), 6 * n * n], o: (n) => [(n + 1) * (2 * n + 1), 6 * n * n] },
  { id: "x3", p: [0, 0, 0, 1], dir: "up", u: (n) => [(n - 1) * (n - 1), 4 * n * n], o: (n) => [(n + 1) * (n + 1), 4 * n * n] },
  { id: "x", p: [0, 1], dir: "up", u: (n) => [n - 1, 2 * n], o: (n) => [n + 1, 2 * n] },
  { id: "1-x2", p: [1, 0, -1], dir: "down", u: (n) => [6 * n * n - (n + 1) * (2 * n + 1), 6 * n * n], o: (n) => [6 * n * n - (n - 1) * (2 * n - 1), 6 * n * n] },
];
/** α · g + s mit ganzzahligem α ≥ 1 und s ≥ 0 */
const famOf = (b: (typeof BASE)[number], alpha: number, sh: number): VFam => ({
  id: `${b.id}*${alpha}+${sh}`, tex: fxTex(fxPoly(b.p.map((c, i) => c * alpha + (i === 0 ? sh : 0)))), dir: b.dir,
  uOf: (n) => { const [a1, d1] = b.u(n); return [alpha * a1 + sh * d1, d1]; }, oOf: (n) => { const [a1, d1] = b.o(n); return [alpha * a1 + sh * d1, d1]; },
  dConst: alpha * (b.id === "x3" ? 1 : 1) * (b.id === "x" ? 1 : 1), dec3: true,
});
const pickFam = (rng: Rng): VFam => famOf(pick(rng, BASE), pick(rng, [1, 1, 2, 3]), pick(rng, [0, 0, 1, 2]));
/** auf d Nachkommastellen (halb auf), exakt über ganze Zahlen */
const roundFrac = (fr: [number, number], d: number): number => { const p = 10 ** d; return Math.floor((2 * fr[0] * p + fr[1]) / (2 * fr[1])) / p; };
const D3 = (fam: VFam, n: number): { u: number; o: number; dd: number } => ({ u: roundFrac(fam.uOf(n), 3), o: roundFrac(fam.oOf(n), 3), dd: rq(fam.dConst / n) });
const consistent = (fam: VFam, n: number): boolean => { const r = D3(fam, n); return Math.abs(rq(r.o - r.u) - r.dd) < 1e-9; };
const f3 = (v: number): string => t(Math.round(v * 1000) / 1000);

function verfeinern(level: Level, rng: Rng): Draft {
  if (level === 1) return vfL1(rng);
  if (level === 2) return vfL2(rng);
  return vfL3(rng);
}

function vfTable(fam: VFam, ns: number[], withD: "gap" | "none", mistakeOf?: (n: number, i: number) => ReturnType<typeof mk>[]): Content {
  return {
    t: "table", head: [["n"], ["U"], ["O"], ...(withD === "gap" ? [["O − U"]] : [])],
    rows: ns.map((n, i) => { const r = D3(fam, n); return [[String(n)], [f3(r.u)], [f3(r.o)], ...(withD === "gap" ? [[num(r.dd, { decimal: true, signed: true, width: 4, mistakes: mistakeOf?.(n, i) ?? [] })]] : [])]; }),
  };
}
const famIntro = (fam: VFam): Content => text(`Die Fläche unter dem Graphen von $f(x)=${fam.tex}$ von x = 0 bis x = 1 wird mit n gleich breiten Rechtecken angenähert. Die Tabelle zeigt Untersumme U und Obersumme O (auf drei Nachkommastellen gerundet).`);
const dMis = (fam: VFam, n: number, i: number) => {
  const r = D3(fam, n);
  return [mk(-r.dd, "Obersumme minus Untersumme: Die Obersumme ist die größere.", "Du hast Untersumme minus Obersumme gerechnet.", "verfeinern.vorzeichen", { tag: "Vorzeichen", rule: "Die Differenz ist Obersumme minus Untersumme (positiv).", next: "Ziehe die Untersumme von der Obersumme ab.", row: i, short: "Obersumme minus Untersumme." })];
};

function vfL1(rng: Rng): Draft {
  const { fam, ns } = retry(() => {
    const fam = pickFam(rng);
    const ns = pick(rng, [[5, 10, 20], [10, 20, 50], [5, 10, 50], [10, 50, 100]]);
    return ns.every((n) => consistent(fam, n)) ? { fam, ns } : null;
  });
  const s1 = step("Berechne in jeder Zeile die Differenz Obersumme minus Untersumme.", [famIntro(fam), vfTable(fam, ns, "gap", (n, i) => dMis(fam, n, i))], `Schau auf die Zeile n = ${ns[0]} für $f(x)=${fam.tex}$: Welche der beiden Summen U und O ist größer?`, `Differenzen: ${ns.map((n) => t(D3(fam, n).dd)).join("; ")}.`, ns.map((n) => wl(`n = ${n}`, "Obersumme minus Untersumme.", `D_{${n}}=O_{${n}}-U_{${n}}=${tx(D3(fam, n).o)}-${tx(D3(fam, n).u)}=${tx(D3(fam, n).dd)}`)));
  const pairs: [number, number][] = [];
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) pairs.push([ns[i], ns[j]]);
  const [n1, n2] = pick(rng, pairs);
  const fac = n2 / n1;
  const right = `wird durch ${t(fac)} geteilt`;
  const s2 = hr(step(`Die Anzahl n der Rechtecke wird von ${n1} auf ${n2} vergrößert, das ist das ${t(fac)}-Fache. Wie verändert sich die Differenz?`, [mcq(rng, { text: right }, [
    { text: `wird mit ${t(fac)} multipliziert`, message: "Die Differenz wird kleiner, nicht größer: Die Rechtecke schmiegen sich enger an den Graphen.", why: "Du hast die Entwicklung der Tabelle umgekehrt.", tag: "wird größer", short: "Mehr Rechtecke: kleinere Differenz." },
    { text: "bleibt gleich", message: "In der Tabelle wird die Differenz von Zeile zu Zeile kleiner.", why: "Die Differenz hängt von n ab.", tag: "bleibt gleich", short: "Differenz sinkt." },
    { text: `wird um ${t(fac)} kleiner`, message: `Vergleiche die Differenzen in der Tabelle: ${t(D3(fam, n1).dd)} und ${t(D3(fam, n2).dd)}. Sie werden nicht um ${t(fac)} kleiner, sondern geteilt.`, why: "Es kommt auf das Verhältnis der beiden Differenzen an, nicht auf ihren Unterschied.", tag: "subtrahiert statt geteilt", short: "Differenz durch das Vielfache teilen." },
  ], 4)], `Vergleiche die Differenzen bei n = ${n1} und n = ${n2}. Wie oft passt die kleinere in die größere?`, `${t(D3(fam, n1).dd)} : ${t(D3(fam, n2).dd)} = ${t(fac)}: Die Differenz ${right}.`, [wl("Vergleich", `Die Differenz sinkt von ${t(D3(fam, n1).dd)} auf ${t(D3(fam, n2).dd)}.`, `\\frac{${tx(D3(fam, n1).dd)}}{${tx(D3(fam, n2).dd)}}=${tx(fac)}`)]), `Wie oft passt ${t(D3(fam, n2).dd)} in ${t(D3(fam, n1).dd)}?`);
  return { context: `vf1 ${fam.id} ${ns.join(",")}`, intro: [], steps: [hr(s1, `Rechne für n = ${ns[0]}: ${f3(D3(fam, ns[0]).o)} − ${f3(D3(fam, ns[0]).u)}.`), s2] };
}

function vfL2(rng: Rng): Draft {
  const g = retry(() => {
    const fam = pickFam(rng);
    const ns = pick(rng, [[10, 50, 100], [10, 20, 100], [20, 50, 100]]);
    if (!ns.every((n) => consistent(fam, n))) return null;
    const last = D3(fam, ns[2]);
    const dec = [1, 2].find((d) => Math.abs(roundFrac(fam.uOf(ns[2]), d) - roundFrac(fam.oOf(ns[2]), d)) < 1e-9);
    return dec ? { fam, ns, dec, val: roundFrac(fam.uOf(ns[2]), dec), last } : null;
  });
  const { fam, ns, dec, val, last } = g;
  const s1 = step("Berechne in jeder Zeile die Differenz Obersumme minus Untersumme.", [famIntro(fam), vfTable(fam, ns, "gap", (n, i) => dMis(fam, n, i))], `Schau auf die Zeile n = ${ns[0]} für $f(x)=${fam.tex}$: Welche der beiden Summen U und O ist größer?`, `Differenzen: ${ns.map((n) => t(D3(fam, n).dd)).join("; ")}.`, ns.map((n) => wl(`n = ${n}`, "Obersumme minus Untersumme.", `D_{${n}}=O_{${n}}-U_{${n}}=${tx(D3(fam, n).o)}-${tx(D3(fam, n).u)}=${tx(D3(fam, n).dd)}`)));
  const s2 = step(`Der Flächeninhalt liegt zwischen der größten Untersumme (${f3(last.u)}) und der kleinsten Obersumme (${f3(last.o)}). Auf ${dec === 1 ? "eine" : "zwei"} Nachkommastelle${dec === 1 ? "" : "n"} gerundet beträgt er …`, [{ t: "text", parts: ["A ≈ ", num(val, { decimal: true, signed: false, width: 4, mistakes: [mk(last.u, "Runde beide Schranken auf die verlangte Nachkommastelle: Dort stimmen sie überein.", "Du hast die Untersumme abgeschrieben oder auf eine andere Stelle gerundet.", "verfeinern.nicht-gerundet", { tag: "falsche Rundung", rule: "Der Flächeninhalt wird auf die verlangte Stelle gerundet.", next: "Runde beide Schranken auf diese Stelle.", row: 0, short: "Auf die verlangte Stelle runden." })] })] }],
    `Runde ${f3(last.u)} und ${f3(last.o)} auf ${dec === 1 ? "eine" : "zwei"} Nachkommastelle${dec === 1 ? "" : "n"}. Welche Zahl steht bei beiden?`, `Beide Schranken ergeben gerundet ${t(val)}: A ≈ ${t(val)}.`,
    [wl("Schranken runden", `Die Schranken ${f3(last.u)} und ${f3(last.o)} ergeben gerundet beide ${t(val)}.`, `${tx(last.u)}\\le A\\le ${tx(last.o)}\\ \\Rightarrow\\ A\\approx ${tx(val)}`)]);
  return { context: `vf2 ${fam.id}`, intro: [], steps: [hr(s1, `Rechne für n = ${ns[0]}: ${f3(D3(fam, ns[0]).o)} − ${f3(D3(fam, ns[0]).u)}.`), s2] };
}

function vfL3(rng: Rng): Draft {
  const truth = coin(rng);
  if (truth) {
    const { fam, n } = retry(() => {
      const fam = pickFam(rng);
      const n = pick(rng, [5, 10, 20, 50]);
      return consistent(fam, n) && consistent(fam, 2 * n) ? { fam, n } : null;
    });
    const rows = [n, 2 * n];
    const tab: Content = { t: "table", head: [["n"], ["U"], ["O"]], rows: rows.map((k) => [[String(k)], [f3(D3(fam, k).u)], [f3(D3(fam, k).o)]]) };
    return vfL3Task(rng, true, `f(x)=${fam.tex}`, `$f(x)=${fam.tex}$`, tab, rows.map((k) => D3(fam, k).dd), n);
  }
  // falsch: f(x) = x(m − x) auf [0; m]: Hochpunkt in der Mitte, n ungerade
  const g = retry(() => {
    const mm = pick(rng, [2, 4]);
    const n = pick(rng, [3, 5, 7]);
    const D = (k: number) => {
      const dx = mm / k;
      let s = 0;
      for (let i = 0; i < k; i++) {
        const x0 = i * dx, x1 = (i + 1) * dx;
        const f0 = x0 * (mm - x0), f1 = x1 * (mm - x1);
        const mx = x0 < mm / 2 && x1 > mm / 2 ? (mm / 2) * (mm / 2) : Math.max(f0, f1);
        s += mx - Math.min(f0, f1);
      }
      return s * dx;
    };
    const U = (k: number) => { const dx = mm / k; let s = 0; for (let i = 0; i < k; i++) { const x0 = i * dx, x1 = (i + 1) * dx; s += Math.min(x0 * (mm - x0), x1 * (mm - x1)); } return s * dx; };
    const O = (k: number) => U(k) + D(k);
    if (Math.abs(D(2 * n) - D(n) / 2) < Math.max(0.02, 0.05 * D(n) / 2)) return null;
    return { mm, n, rows: [n, 2 * n].map((k) => ({ k, u: Math.round(U(k) * 1000) / 1000, o: Math.round(O(k) * 1000) / 1000, d: D(k) })) };
  });
  const tab: Content = { t: "table", head: [["n"], ["U"], ["O"]], rows: g.rows.map((r) => [[String(r.k)], [f3(r.u)], [f3(r.o)]]) };
  return vfL3Task(rng, false, `f(x)=x(${g.mm}-x)`, `$f(x)=x\\,(${g.mm}-x)$`, tab, g.rows.map((r) => rq(r.o - r.u)), g.n, g.mm);
}

function vfL3Task(rng: Rng, truth: boolean, key: string, fTex: string, tab: Content, dd: number[], n: number, mm?: number): Draft {
  const intro: Content[] = [text(`Die Fläche unter dem Graphen von ${fTex} ${mm ? `von x = 0 bis x = ${mm}` : "von x = 0 bis x = 1"} wird mit n gleich breiten Rechtecken angenähert. Die Tabelle zeigt Untersumme U und Obersumme O (auf drei Nachkommastellen gerundet).`), tab];
  const stmt = "Verdoppelt man n, so halbiert sich die Differenz Obersumme minus Untersumme.";
  const s1 = hr(step(`Prüfe die Aussage: ${stmt}`, [{ t: "choice", options: ["Die Aussage stimmt.", "Die Aussage stimmt nicht."], answer: [truth ? 0 : 1], mistakes: [{ option: truth ? 1 : 0, message: truth ? `Rechne nach: ${t(dd[0])} : 2 = ${t(rq(dd[0] / 2))}, und die Differenz bei n = ${2 * n} ist ${t(dd[1])}.` : `Rechne nach: ${t(dd[0])} : 2 = ${t(rq(dd[0] / 2))}, aber die Differenz bei n = ${2 * n} ist ${t(dd[1])}.`, why: "Die Aussage lässt sich an den beiden Differenzen der Tabelle prüfen.", tag: "nicht nachgerechnet", short: "Beide Differenzen vergleichen.", row: 0 }] }],
    `Berechne für n = ${n} die Differenz O − U aus der Tabelle. Vergleiche die Hälfte davon mit der Differenz bei n = ${2 * n}.`, truth ? "Die Differenz halbiert sich." : "Die Differenz halbiert sich nicht.",
    [wl("Differenzen", `Für n = ${n} und n = ${2 * n}.`, `D_{${n}}=${tx(dd[0])},\\quad D_{${2 * n}}=${tx(dd[1])},\\quad \\frac{${tx(dd[0])}}{2}=${tx(rq(dd[0] / 2))}${truth ? "=" : "\\neq"}${tx(dd[1])}`)]), `Bei n = ${n} ist die Differenz ${t(dd[0])}. Welche Differenz liest du bei n = ${2 * n} in der Tabelle ab?`);
  const R_TRUE = "f ist monoton, daher gilt O − U = (b − a) · |f(b) − f(a)| : n und die Differenz halbiert sich.";
  const R_FALSE = "f hat einen Hochpunkt, den die Rechtecke nicht treffen; die Differenz halbiert sich daher nicht.";
  const R_X1 = "Die Differenz hängt nicht von n ab, weil sich die Rechtecke bei mehr Teilen nur verschieben.";
  const R_X2 = "Mit doppelt so vielen Rechtecken verdoppelt sich auch die Differenz, weil insgesamt mehr Fläche gezählt wird.";
  const right = truth ? R_TRUE : R_FALSE;
  const wrongs: Opt[] = [
    truth ? { text: R_FALSE, message: "f hat im Intervall keinen Hochpunkt: Der Graph steigt oder fällt durchgehend.", why: "Der Grund passt zu einer Funktion mit Hochpunkt, nicht zu einer monotonen Funktion.", tag: "Grund passt nicht", short: "Bei monotonem f halbiert sich D." } : { text: R_TRUE, message: "f ist hier nicht monoton: Der Graph steigt und fällt.", why: "Die Formel für D gilt nur für monotone Funktionen.", tag: "Grund passt nicht", short: "Bei einem Hochpunkt gilt die Formel nicht." },
    { text: R_X1, message: "In der Tabelle verändert sich die Differenz mit n.", why: "Die Differenz ändert sich von Zeile zu Zeile.", tag: "unabhängig von n", short: "D hängt von n ab." },
    { text: R_X2, message: "Mehr Rechtecke schmiegen sich enger an den Graphen: Die Differenz wird kleiner.", why: "Du hast die Wirkung von n umgekehrt.", tag: "wird größer", short: "Mehr Rechtecke: kleinere Differenz." },
  ];
  const s2 = step("Welche Begründung passt?", [mcq(rng, { text: right }, wrongs.map(r0), 3)], truth ? `${fTex} ist monoton. Wie ändert sich der Unterschied zwischen größtem und kleinstem Wert mit n?` : `${fTex} hat einen Hochpunkt. Liegt der größte Wert eines Teilintervalls am Rand?`, truth ? "Bei monotonem f gilt D = (b − a)·|f(b) − f(a)| : n." : "Der Hochpunkt liegt in einem Teilintervall, nicht am Rand.",
    [wl("Begründung", truth ? "Bei monotonem f ist die Summe der Höhenunterschiede f(b) − f(a)." : "Der größte Wert eines Teilintervalls liegt dort nicht am Rand, die Rechtecke treffen ihn nicht.", truth ? "D_{n}=\\frac{(b-a)\\cdot\\left|f(b)-f(a)\\right|}{n}" : "D_{n}\\ne \\frac{(b-a)\\cdot\\left|f(b)-f(a)\\right|}{n}")]);
  return { context: `vf3 ${truth ? "wahr" : "falsch"} ${key}`, intro, steps: [s1, s2] };
}

export const k12K3aPart2: BlockDef[] = [
  { id: "riemann-naeherung-rechnen", levels: ALL, generate: riemannRechnen },
  { id: "riemann-unter-ober", levels: ALL, generate: unterOber },
  { id: "riemann-verfeinern", levels: ALL, generate: verfeinern },
];
