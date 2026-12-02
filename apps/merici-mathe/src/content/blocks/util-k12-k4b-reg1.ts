// Jahrgang 12/13 · Kapitel 4.3 (Agent B), Teil 1: datenreg-modell-waehlen, datenreg-linear.
// Regression immer mit GeoGebra am eigenen Gerät (Ergebnisfelder: Zahlfeld mit paste/role, einzeln geprüft).

import { keyless } from "@schule/luecken/src/content/helpers";
import { springLoad } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Inline, Pt, Rng, SketchItem } from "../types";
import { N, blk, byLevel, cl, coin, fm, mk, pick, randInt, retry, shuffle, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { anyNear, dataTable, expFit, fixed, ftx, linFit, noisy, numR, quadFit, rd, scatterCoord, scatterWin, stx } from "./util-k12-k4b";
import { choiceOf } from "./util-k12-k4b-sc";

export const reg1Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const U = (u: string) => u.replace(/%/g, "\\%");
const mnus = (s: string) => s.replace(/-/g, "−");
const plotNum = (v: number) => String(v).replace(".", ",");

// ===========================================================================
// datenreg-modell-waehlen

type Kind = "lin" | "quad" | "exp" | "per";
const KIND_NAME: Record<Kind, string> = { lin: "linear", quad: "quadratisch", exp: "exponentiell", per: "periodisch" };
const KIND_REASON: Record<Kind, string> = {
  lin: "Gleiche Schritte in x führen zu gleichen Zuwächsen in y.",
  quad: "Die Werte steigen erst und fallen dann wieder: Die Punkte haben einen Scheitel.",
  exp: "Gleiche Schritte in x führen zu gleichen Faktoren in y.",
  per: "Die Werte steigen und fallen regelmäßig immer wieder.",
};
const KIND_MSG: Record<Kind, string> = {
  lin: "Liegen die Punkte auf einer Geraden? Prüfe, ob die Zuwächse gleich sind.",
  quad: "Eine Parabel hat einen Scheitel; prüfe, ob die Werte umkehren und wie die Zuwächse sich ändern.",
  exp: "Wachsen die Werte immer schneller ohne Umkehr? Dann vergleiche die Faktoren.",
  per: "Periodisch heißt: Die Werte wiederholen sich in gleichen Abständen. Wiederholen sie sich hier?",
};

interface Cloud { xs: number[]; ys: number[]; xName: string; yName: string; ctx: string; text: string }
function cloud(rng: Rng, kind: Kind): Cloud {
  if (kind === "lin") {
    const c = pick(rng, [
      { id: "feder", t: "Länge einer Feder bei wachsender Last", x: "Last in N", y: "Länge in cm", dx: 1, m: [0.6, 1.2], b: [8, 15] },
      { id: "tank", t: "Wasserstand in einem Tank beim Befüllen", x: "Zeit in min", y: "Wasserstand in cm", dx: 2, m: [1.5, 3.5], b: [10, 30] },
      { id: "akku", t: "Ladestand eines Akkus beim Laden", x: "Zeit in min", y: "Ladestand in %", dx: 5, m: [0.8, 1.6], b: [5, 25] },
    ]);
    const m = c.m[0] + rng() * (c.m[1] - c.m[0]), b = randInt(rng, c.b[0], c.b[1]);
    const xs = Array.from({ length: 8 }, (_, i) => i * c.dx);
    return { xs, ys: xs.map((x) => noisy(rng, b + m * x, 0.03, 1)), xName: c.x, yName: c.y, ctx: `lin: ${c.id}`, text: c.t };
  }
  if (kind === "quad") {
    return retry(() => {
      if (coin(rng)) {
        const h0 = pick(rng, [1, 1.2, 1.5, 2]), v = pick(rng, [8, 9, 10]);
        const xs = Array.from({ length: 8 }, (_, i) => i * 0.25);
        const ys = xs.map((t) => noisy(rng, h0 + v * t - 4.905 * t * t, 0.03, 1));
        return Math.min(...ys) > 0.2 ? { xs, ys, xName: "Zeit in s", yName: "Höhe in m", ctx: "quad: wurf", text: "Höhe eines geworfenen Balls" } : null;
      }
      const a = pick(rng, [0.3, 0.4, 0.5]), d = pick(rng, [2, 2.5, 3]), e = pick(rng, [3, 3.5, 4]);
      const xs = Array.from({ length: 8 }, (_, i) => i * 0.5);
      const ys = xs.map((x) => noisy(rng, e - a * (x - d) ** 2 + 0.5, 0.03, 1));
      return Math.min(...ys) > 0.2 ? { xs, ys, xName: "Entfernung in m", yName: "Höhe in m", ctx: "quad: strahl", text: "Wasserstrahl eines Springbrunnens" } : null;
    });
  }
  if (kind === "exp") {
    const c = pick(rng, [
      { id: "bakt", t: "Bakterien in einer Probe", x: "Zeit in h", y: "Anzahl in Tausend", a: [6, 16] },
      { id: "nutzer", t: "Nutzer einer neuen App", x: "Zeit in Wochen", y: "Nutzer in Tausend", a: [5, 20] },
      { id: "pilz", t: "Fläche einer Pilzkultur", x: "Zeit in Tagen", y: "Fläche in cm²", a: [4, 12] },
    ]);
    const a = randInt(rng, c.a[0], c.a[1]), b = pick(rng, [1.3, 1.4, 1.5, 1.6]);
    const xs = Array.from({ length: 8 }, (_, i) => i);
    return { xs, ys: xs.map((x) => noisy(rng, a * b ** x, 0.03, 1)), xName: c.x, yName: c.y, ctx: `exp: ${c.id}`, text: c.t };
  }
  const c = pick(rng, [
    { id: "tide", t: "Wasserstand an einer Küste im Lauf eines Tages", x: "Zeit in h", y: "Wasserstand in m", a: [1.5, 2.5], d: [3, 5], P: 12 },
    { id: "temp", t: "Temperatur im Gewächshaus im Lauf von zwei Tagen", x: "Zeit in h", y: "Temperatur in °C", a: [4, 7], d: [18, 24], P: 24 },
  ]);
  const a = c.a[0] + rng() * (c.a[1] - c.a[0]), d = c.d[0] + rng() * (c.d[1] - c.d[0]);
  const n = 13, dx = c.id === "tide" ? 2 : 4;
  const xs = Array.from({ length: n }, (_, i) => i * dx);
  const ys = xs.map((x) => rd(d + a * Math.sin((2 * Math.PI * x) / c.P) + (rng() * 2 - 1) * 0.05 * a, 1));
  return { xs, ys, xName: c.x, yName: c.y, ctx: `per: ${c.id}`, text: c.t };
}

function wahlL1(rng: Rng): Draft {
  const kind = pick(rng, ["lin", "quad", "exp", "per"] as Kind[]);
  const cl1 = cloud(rng, kind);
  const w = scatterWin(cl1.xs, cl1.ys);
  const types = (Object.keys(KIND_NAME) as Kind[]);
  const s1 = step("Welcher Funktionstyp passt zur Punktwolke?", [{
    ...choiceOf(rng, KIND_NAME[kind], types.filter((k) => k !== kind).map((k): Opt => ({ text: KIND_NAME[k], message: KIND_MSG[k], why: "Die Form der Punktwolke passt nicht zu diesem Typ.", next: "Wie ändern sich die y-Werte, wenn x um einen festen Schritt zunimmt?", short: "Form der Wolke prüfen." }))),
  }], `Bilde die Differenzen ${plotNum(cl1.ys[1])} − ${plotNum(cl1.ys[0])} und ${plotNum(cl1.ys[2])} − ${plotNum(cl1.ys[1])}: Bleiben sie etwa gleich groß?`, KIND_NAME[kind], [W("Verlauf beschreiben", KIND_REASON[kind])]);
  const wrong = types.filter((k) => k !== kind);
  const s2 = step("Wähle die passende Begründung.", [choiceOf(rng, KIND_REASON[kind], wrong.map((k): Opt => ({ text: KIND_REASON[k], message: "Diese Begründung gehört zu einem anderen Typ. Prüfe, was in der Wolke wirklich passiert.", why: `Der Satz beschreibt den ${KIND_NAME[k]}-Verlauf; die Punktwolke zeigt etwas anderes.`, short: "Begründung passt zu anderem Typ." })).slice(0, 2 + (coin(rng) ? 1 : 0)), 1)],
    `Vergleiche y = ${plotNum(cl1.ys[0])} mit y = ${plotNum(cl1.ys[cl1.ys.length - 1])}: Steigen die Werte immer weiter oder kehren sie um?`, KIND_REASON[kind], [
      W("Punktwolke beschreiben", `Schau auf die y-Werte, wenn x in gleichen Schritten wächst. ${kind === "lin" ? `Die Zuwächse von Punkt zu Punkt sind etwa gleich: ${cl1.ys.slice(1, 5).map((y, i) => fixed(y - cl1.ys[i], 1)).join("; ")}.` : kind === "exp" ? `Die Quotienten aufeinanderfolgender y-Werte sind etwa gleich: ${cl1.ys.slice(1, 5).map((y, i) => fixed(y / cl1.ys[i], 1)).join("; ")}.` : kind === "quad" ? "Die Werte steigen zuerst, erreichen einen höchsten Punkt (den Scheitel) und fallen danach wieder." : "Die Werte steigen und fallen immer wieder in gleich langen Abständen."}`),
      W("Begründung wählen", `Die Begründung muss zum Typ „${KIND_NAME[kind]}“ passen: ${KIND_REASON[kind]}`),
      W("Abgrenzung", kind === "lin" ? "Bei einer exponentiellen Entwicklung wären gleiche Faktoren der Maßstab, nicht gleiche Zuwächse." : kind === "quad" ? "Bei einer linearen Entwicklung ginge es immer in dieselbe Richtung; hier kehren die Werte um." : kind === "exp" ? "Bei einer linearen Entwicklung wären die Zuwächse gleich; hier wachsen sie immer stärker, die Faktoren bleiben gleich." : "Bei einer quadratischen Entwicklung gibt es nur einen Scheitel; hier wiederholt sich das Auf und Ab immer wieder."),
    ]);
  return {
    context: cl1.ctx,
    intro: [text(`Gemessen wurde: ${cl1.text} (x: ${cl1.xName}, y: ${cl1.yName}).`), scatterCoord(w, cl1.xs, cl1.ys, { xLabel: cl1.xName, yLabel: cl1.yName })],
    steps: [s1, s2],
  };
}

// --- Stufe 2/3: Tabellen mit Differenzen und Quotienten (senkrecht, höchstens 4 Spalten)

const tcell = (g: Inline | null): Inline[] => (g === null ? ["–"] : [g]);
function diffTable(xs: number[], ys: number[], mode: "d1d2" | "q" | "d2only", fx: (v: number) => string): Content {
  const d1 = ys.slice(1).map((y, i) => rd(y - ys[i], 4));
  const d2 = d1.slice(1).map((v, i) => rd(v - d1[i], 4));
  if (mode === "q") {
    const rows = xs.map((x, i): Inline[][] => [[fx(x)], [fx(ys[i])], tcell(i === 0 ? null : numR(ys[i] / ys[i - 1], 1, { roundLabel: "auf 0,1" }))]);
    return { t: "table", head: [["x"], ["y"], ["q"]], rows };
  }
  if (mode === "d1d2") {
    const rows = xs.map((x, i): Inline[][] => [[fx(x)], [fx(ys[i])], tcell(i === 0 ? null : N(d1[i - 1])), tcell(i < 2 ? null : N(d2[i - 2]))]);
    return { t: "table", head: [["x"], ["y"], ["Δy"], ["Δ²y"]], rows };
  }
  const rows = xs.map((x, i): Inline[][] => [[fx(x)], [fx(ys[i])], i === 0 ? ["–"] : [fx(d1[i - 1])], tcell(i < 2 ? null : N(d2[i - 2]))]);
  return { t: "table", head: [["x"], ["y"], ["Δy"], ["Δ²y"]], rows };
}
const plainTable = (xs: number[], ys: number[], fx: (v: number) => string): Content => ({ t: "table", head: [["x"], ["y"]], rows: xs.map((x, i): Inline[][] => [[fx(x)], [fx(ys[i])]]) });

function wahlL2(rng: Rng): Draft {
  const kind = pick(rng, ["lin", "quad", "exp"] as Kind[]);
  const xs = [0, 1, 2, 3];
  const ys = retry(() => {
    let v: number[];
    if (kind === "lin") { const m = pick(rng, [-6, -4, -3, 2, 3, 4, 5, 7]), y0 = randInt(rng, 12, 30); v = xs.map((x) => y0 + m * x); }
    else if (kind === "quad") { const a = pick(rng, [1, 2, 3, -1, -2]), b = randInt(rng, -2, 6), c = randInt(rng, 3, 12); v = xs.map((x) => a * x * x + b * x + c); }
    else { const [y0, q] = pick(rng, [[8, 1.5], [16, 1.5], [3, 2], [5, 2], [6, 2], [2, 3], [4, 3], [10, 1.5]] as [number, number][]); v = xs.map((x) => y0 * q ** x); }
    if (v.some((y) => y <= 0) || v.slice(1).some((y, i) => nearHalfLocal(y / v[i]))) return null;
    return v;
  });
  const d1 = ys.slice(1).map((y, i) => y - ys[i]), d2 = d1.slice(1).map((v, i) => v - d1[i]);
  const qs = ys.slice(1).map((y, i) => y / ys[i]);
  const fx = (v: number) => fixed(v, 0);
  const ctx = pick(rng, [["Besucherzahl eines Stadtfestes", "Stunde"], ["Zahl der Aufrufe eines Videos", "Tag"], ["Wert eines Messgeräts", "Messung"]]);
  void ctx;
  const s1 = step("Berechne die ersten und zweiten Differenzen.", [diffTable(xs, ys, "d1d2", fx)], `Ziehe ${ys[0]} von ${ys[1]} ab; das ist der erste Zuwachs. Wiederhole es mit ${ys[2]} und ${ys[1]}.`,
    `Δy: ${d1.map(fx).join("; ")} · Δ²y: ${d2.map(fx).join("; ")}`, [W("Erste Differenzen", "Jeder Wert minus der Wert davor.", `\\Delta y=${ys[1]}-${ys[0]}=${d1[0]},\\;\\ldots`), W("Zweite Differenzen", "Dasselbe mit den ersten Differenzen.", `\\Delta^{2}y=${d1[1]}-${mnusT(d1[0])}=${d2[0]},\\;\\ldots`)]);
  const s2 = step("Berechne die Quotienten aufeinanderfolgender Werte (auf eine Stelle gerundet).", [diffTable(xs, ys, "q", fx)], `Teile ${ys[1]} durch ${ys[0]}: Welcher Faktor ergibt sich?`, qs.map((q) => fixed(q, 1)).join("; "),
    [W("Quotienten", "Jeder Wert geteilt durch den Wert davor.", `q=\\frac{${ys[1]}}{${ys[0]}}\\approx ${ftx(qs[0], 1)},\\;\\ldots`)]);
  const eq = (a: number[]) => a.every((v) => Math.abs(v - a[0]) < 1e-9);
  const ok: Kind = eq(d1) ? "lin" : eq(d2) ? "quad" : "exp";
  const reason = { lin: "Die ersten Differenzen sind gleich.", quad: "Die zweiten Differenzen sind gleich.", exp: "Die Quotienten sind gleich." } as Record<string, string>;
  void ok;
  const names = { lin: "linear", quad: "quadratisch", exp: "exponentiell" } as Record<string, string>;
  const opts = (["lin", "quad", "exp"] as const).map((k): Opt => ({ text: `${names[k]}: ${reason[k].replace(/\.$/, "")}`, message: "Prüfe, welche der drei Größen (Δy, Δ²y, q) in der Tabelle gleich ist.", why: "Die genannte Größe ist in dieser Tabelle nicht konstant.", next: "Schau noch einmal auf die berechneten Spalten.", short: "Nur eine der drei Größen ist konstant." }));
  const right = opts.find((o) => o.text.startsWith(names[ok]))!;
  const s3 = step("Welcher Typ passt zu den Werten?", [choiceOf(rng, right.text, opts.filter((o) => o !== right))], `Vergleiche die Spalten Δy, Δ²y und q: Welche Werte bleiben in allen ${xs.length} Zeilen gleich?`, right.text,
    [W("Befund", reason[ok] + " Daher: " + names[ok] + ".")]);
  return { context: `tab: ${kind}`, intro: [text("Wertetabelle einer Funktion mit gleichen Schritten in x:"), plainTable(xs, ys, fx)], steps: [s1, s2, s3] };
}
const nearHalfLocal = (v: number) => { const s = v * 10; return Math.abs(s - Math.floor(s) - 0.5) < 0.03; };
const mnusT = (v: number) => (v < 0 ? `\\left(${v}\\right)` : String(v));

function wahlL3(rng: Rng): Draft {
  const kind = pick(rng, ["exp", "quad", "exp", "quad"] as Kind[]);
  let xs: number[], ys: number[], xName: string, yName: string, ctxText: string;
  if (kind === "exp") {
    const c = pick(rng, [{ t: "Nutzer einer Lernplattform (in Hundert)", x: "Woche", y: "Nutzer" }, { t: "Bakterien in einer Probe (in Tausend)", x: "Stunde", y: "Anzahl" }, { t: "Aufrufe eines Beitrags (in Tausend)", x: "Tag", y: "Aufrufe" }]);
    const y0 = randInt(rng, 25, 60), b = pick(rng, [1.3, 1.35, 1.4, 1.45, 1.5]);
    xs = [0, 1, 2, 3, 4];
    ys = xs.map((x) => noisy(rng, y0 * b ** x, 0.025, 0));
    xName = c.x; yName = c.y; ctxText = c.t;
  } else {
    const r = retry(() => {
      const h0 = pick(rng, [1.2, 1.5, 1.8, 2]), v = pick(rng, [8, 9, 10]);
      const x = [0, 0.4, 0.8, 1.2, 1.6];
      const y = x.map((t) => noisy(rng, h0 + v * t - 4.905 * t * t, 0.01, 1));
      return Math.min(...y) > 0.5 ? { x, y } : null;
    });
    xs = r.x; ys = r.y; xName = "t in s"; yName = "h in m"; ctxText = "Höhe eines geworfenen Balls";
  }
  const fx = (v: number) => fixed(v, kind === "exp" ? 0 : (Number.isInteger(v) ? 0 : 1));
  const dec = (v: number) => (kind === "exp" ? fixed(v, 0) : fixed(v, 1));
  const q = ys.slice(1).map((y, i) => y / ys[i]);
  const d1 = ys.slice(1).map((y, i) => rd(y - ys[i], 1));
  const d2 = d1.slice(1).map((v, i) => rd(v - d1[i], 1));
  const intro = [text(`Gemessene Werte: ${ctxText.replace(/ \(([^)]*)\)/, ", $1")} (x: ${xName}, y: ${yName}).`), plainTable(xs, ys, kind === "exp" ? fx : (v) => fixed(v, v === Math.round(v * 10) / 10 && xs.includes(v) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 1))];
  const tbl2: Content = {
    t: "table", head: [["x"], ["y"], ["Δy"], ["Δ²y"]],
    rows: xs.map((x, i): Inline[][] => [[kind === "exp" ? fixed(x, 0) : fixed(x, 1)], [dec(ys[i])], i === 0 ? ["–"] : [dec(d1[i - 1])], i < 2 ? ["–"] : [N(d2[i - 2])]]),
  };
  const tbl1: Content = {
    t: "table", head: [["x"], ["y"], ["q"]],
    rows: xs.map((x, i): Inline[][] => [[kind === "exp" ? fixed(x, 0) : fixed(x, 1)], [dec(ys[i])], i === 0 ? ["–"] : [numR(q[i - 1], 2, { roundLabel: "auf 0,01" })]]),
  };
  const s1 = step("Berechne die Quotienten aufeinanderfolgender Werte (auf Hundertstel gerundet).", [tbl1], `Teile ${dec(ys[1])} durch ${dec(ys[0])}: Welcher Faktor ergibt sich?`, q.map((v) => fixed(v, 2)).join("; "),
    [W("Quotienten", "Jeder Wert geteilt durch den Wert davor.", `q=\\frac{${dec(ys[1]).replace(",", "{,}")}}{${dec(ys[0]).replace(",", "{,}")}}\\approx ${ftx(q[0], 2)},\\;\\ldots`)]);
  s1.hintRetry = `Rechne zuerst $q = ${dec(ys[1])} : ${dec(ys[0])}$ und runde auf Hundertstel. Trage den Wert bei x = ${fixed(xs[1], kind === "exp" ? 0 : 1)} ein, wiederhole mit ${dec(ys[2])} : ${dec(ys[1])}.`;
  const s2 = step("Berechne die zweiten Differenzen; die ersten stehen schon in der Tabelle.", [tbl2], `Lies die Δy-Werte bei x = ${fixed(xs[1], kind === "exp" ? 0 : 1)} und x = ${fixed(xs[2], kind === "exp" ? 0 : 1)} ab: Wie verändert sich der Zuwachs?`, d2.map((v) => fm(v)).join("; "),
    [W("Zweite Differenzen", "Jede erste Differenz minus die davor.", `\\Delta^{2}y=${mnusT(d1[1]).replace(".", "{,}")}-${mnusT(d1[0]).replace(".", "{,}")}=${stx(d2[0], 1)},\\;\\ldots`)]);
  s2.hintRetry = `Ziehe den früheren Zuwachs vom späteren ab: ${fixed(d1[1], kind === "exp" ? 0 : 1)} − ${fixed(d1[0], kind === "exp" ? 0 : 1)}. Trage das Ergebnis bei x = ${fixed(xs[2], kind === "exp" ? 0 : 1)} in die Spalte Δ²y ein.`;
  const spreadQ = Math.max(...q) - Math.min(...q);
  const names = ["exponentiell", "quadratisch", "linear"];
  const R = {
    exp: "exponentiell, weil die Quotienten fast gleich sind",
    quad: "quadratisch, weil die zweiten Differenzen fast gleich sind",
    lin: "linear, weil die ersten Differenzen fast gleich sind",
  };
  const right = kind === "exp" ? R.exp : R.quad;
  const weak = kind === "exp" ? "quadratisch, weil die Werte größer werden" : "exponentiell, weil die Werte größer und kleiner werden";
  const wrongOpts = (kind === "exp" ? [R.quad, R.lin, weak] : [R.exp, R.lin, weak]).map((t): Opt => ({ text: t, message: t === weak ? "Das Größerwerden allein entscheidet nichts: Prüfe Quotienten und Differenzen." : "Diese Größe ist in der Tabelle nicht annähernd konstant.", why: "Entscheidend ist, welche der berechneten Größen (fast) gleich bleibt.", next: "Vergleiche die Spannweite der Quotienten und der zweiten Differenzen.", short: "Nur eine Größe ist fast konstant." }));
  void spreadQ; void names;
  const s3 = step("Welches Modell passt, und warum?", [choiceOf(rng, right, wrongOpts)], `Vergleiche ${q.length} Quotienten mit ${d2.length} zweiten Differenzen: Welche Werte bleiben fast gleich?`, right,
    [W("Befund", kind === "exp" ? "Die Quotienten liegen dicht beieinander." : "Die zweiten Differenzen liegen dicht beieinander, die Quotienten fallen stark.")]);
  return { context: `streu: ${kind}`, intro, steps: [s1, s2, s3] };
}
reg1Blocks.push(blk("datenreg-modell-waehlen", byLevel((_l, r) => wahlL1(r), (_l, r) => wahlL2(r), (_l, r) => wahlL3(r))));

// ===========================================================================
// datenreg-linear

interface LinCtx {
  id: string; fn: string; v: string; xName: string; yName: string; xu: string; yu: string;
  xs: (rng: Rng, n: number) => number[]; m: [number, number]; b: [number, number]; noise: number; yd: number;
  right: (m: string) => string; swapped: (m: string) => string; abs: (m: string) => string; bMean: string; bWrong: string[];
}
const LIN: LinCtx[] = [
  { id: "feder", fn: "s", v: "F", xName: "Zugkraft F in N", yName: "Länge s in cm", xu: "N", yu: "cm", xs: (_r, n) => Array.from({ length: n }, (_, i) => i), m: [0.5, 1.2], b: [8, 15], noise: 0.12, yd: 1,
    right: (m) => `Je Newton Zugkraft verlängert sich die Feder um etwa ${m} cm.`, swapped: (m) => `Je Zentimeter Verlängerung wirkt etwa ${m} N Zugkraft.`, abs: (m) => `Die Feder ist ${m} cm lang.`,
    bMean: "Die Länge der Feder ohne Zugkraft", bWrong: ["Die Verlängerung je Newton", "Die Länge bei der größten Zugkraft"] },
  { id: "kerze", fn: "L", v: "t", xName: "Zeit t in h", yName: "Länge L in cm", xu: "h", yu: "cm", xs: (_r, n) => Array.from({ length: n }, (_, i) => i), m: [-3.4, -2.0], b: [18, 26], noise: 0.25, yd: 1,
    right: (m) => `Je Stunde brennt die Kerze um etwa ${m.replace("−", "")} cm ab.`, swapped: (m) => `Je Zentimeter brennt die Kerze etwa ${m.replace("−", "")} Stunden.`, abs: (m) => `Die Kerze ist am Anfang ${m.replace("−", "")} cm lang.`,
    bMean: "Die Länge der Kerze zu Beginn", bWrong: ["Die Länge, um die die Kerze je Stunde kürzer wird", "Die Länge nach der letzten Messung"] },
  { id: "akku", fn: "A", v: "t", xName: "Ladezeit t in h", yName: "Ladestand A in %", xu: "h", yu: "%", xs: (_r, n) => Array.from({ length: n }, (_, i) => i * 0.5), m: [18, 28], b: [4, 20], noise: 1.2, yd: 1,
    right: (m) => `Je Stunde Ladezeit steigt der Ladestand um etwa ${m} Prozentpunkte.`, swapped: (m) => `Je Prozentpunkt Ladestand vergehen etwa ${m} Stunden.`, abs: (m) => `Der Akku ist nach ${m} Stunden voll.`,
    bMean: "Der Ladestand zu Beginn", bWrong: ["Der Zuwachs des Ladestands je Stunde", "Der Ladestand am Ende"] },
  { id: "fass", fn: "h", v: "t", xName: "Zeit t in min", yName: "Wasserstand h in cm", xu: "min", yu: "cm", xs: (_r, n) => Array.from({ length: n }, (_, i) => i * 2), m: [-2.8, -1.4], b: [42, 60], noise: 0.4, yd: 1,
    right: (m) => `Je Minute sinkt der Wasserstand um etwa ${m.replace("−", "")} cm.`, swapped: (m) => `Je Zentimeter Absenkung vergehen etwa ${m.replace("−", "")} Minuten.`, abs: (m) => `Das Fass ist ${m.replace("−", "")} cm hoch.`,
    bMean: "Der Wasserstand zu Beginn", bWrong: ["Der Wasserstand nach der letzten Messung", "Die Absenkung je Minute"] },
];
function linData(rng: Rng, c: LinCtx, n: number) {
  return retry(() => {
    const m = c.m[0] + rng() * (c.m[1] - c.m[0]), b = randInt(rng, c.b[0], c.b[1]);
    const xs = c.xs(rng, n);
    const ys = xs.map((x) => rd(b + m * x + (rng() * 2 - 1) * c.noise * 2, c.yd));
    const fit = linFit(xs, ys);
    return anyNear([fit.m, fit.b], [2, 2]) ? null : { xs, ys, fit };
  });
}
const lineF = (c: LinCtx, m: number, b: number) => `${c.fn}(${c.v})\\approx ${ftx(m, 2)}\\,\\tfrac{\\text{${U(c.yu)}}}{\\text{${U(c.xu)}}}\\cdot ${c.v}${b < 0 ? "-" : "+"}${ftx(Math.abs(b), 2)}\\,\\text{${U(c.yu)}}`;
const lineForm = (c: LinCtx, fit: { m: number; b: number }): Content => ({
  t: "math", tex: `${c.fn}(${c.v}) = \\slot{0}\\cdot ${c.v} + \\slot{1}`,
  slots: [numR(fit.m, 2, { roundSlack: 1, paste: true, role: "m" }), numR(fit.b, 2, { roundSlack: 1, paste: true, role: "b" })],
});
void lineForm;
const mk2 = (c: LinCtx, fit: { m: number; b: number }): Content => lineForm(c, fit);
function deutung(rng: Rng, c: LinCtx, fit: { m: number }): { step: ReturnType<typeof step> } {
  const m = fixed(fit.m, 2);
  const o: Opt[] = [
    { text: c.swapped(m), message: `Die Steigung hat die Einheit „${c.yu} je ${c.xu}“, nicht umgekehrt.`, why: "Die Einheiten von x und y sind vertauscht.", next: "Wovon hängt was ab? Die Steigung sagt, wie sich y bei einem Schritt in x ändert.", short: "Einheit vertauscht." },
    { text: c.abs(m), message: "Die Steigung ist keine Länge oder Größe, sondern eine Änderung je Schritt.", why: "Steigung und Achsenabschnitt sind verwechselt.", next: "Was ändert sich, wenn x um 1 zunimmt?", short: "Steigung mit Achsenabschnitt verwechselt." },
  ];
  return { step: step("Welche Aussage deutet die Steigung richtig?", [choiceOf(rng, c.right(m), o)], "Was ändert sich in y, wenn x um 1 größer wird?", c.right(m), [W("Deutung", `Die Steigung ${m.replace(",", "{,}") && ""}gibt die Änderung von ${c.fn} je ${c.xu} an.`)]) };
}
/** Feder mit Gewichtsstück (keyless): Ruhelänge (grau) und Länge s als Maß, Zugkraft F als Pfeil, ohne Zahlen */
function federBild(): Content {
  const sk = springLoad({ weights: 1, length: "s", rest: "Ruhelänge" });
  const top = Math.max(...sk.items.map((it) => (it.k === "ground" ? it.from[1] : 0)));
  // Maße ab der Aufhängung (Deckenlinie) messen, die Ruhelänge gestrichelt; unten kein Leerraum unter dem Kraftpfeil
  const dy = 0.6, mv = (q: Pt): Pt => [q[0], q[1] - dy];
  const items = [...sk.items, { k: "line", from: [3, 2.35], to: [3, 1.0], arrow: true, thick: true, color: "g1", label: "F", side: "right" } as SketchItem].map((it): SketchItem => {
    const d = it.k === "dim" ? { ...it, from: (Math.abs(it.from[1] - (top - 0.4)) < 1e-9 ? [it.from[0], top] : it.from) as Pt, ...(it.color === "muted" ? { dashed: true } : {}) } : it;
    if ("at" in d && Array.isArray(d.at)) return { ...d, at: mv(d.at as Pt) } as SketchItem;
    if ("from" in d && "to" in d) return { ...d, from: mv(d.from as Pt), to: mv(d.to as Pt) } as SketchItem;
    return d;
  });
  return keyless({ ...sk, height: sk.height - dy, items });
}
function linL1(rng: Rng): Draft {
  const c = pick(rng, LIN);
  const { xs, ys, fit } = linData(rng, c, 5);
  const m = fixed(fit.m, 2), b = fixed(fit.b, 2);
  return {
    context: `lin: ${c.id}`,
    intro: [text(`Messwerte (x: ${c.xName.replace(/ [a-zA-Z] in/, " in")}, y: ${c.yName.replace(/ [a-zA-Z] in/, " in")}):`), ...(c.id === "feder" ? [federBild()] : []), dataTable(c.v, c.fn, xs, ys, true)],
    steps: [
      { ...step(`Bestimme die Regressionsgerade ${c.fn}(${c.v}) = m·${c.v} + b und trage m und b ein (auf Hundertstel gerundet).`, [mk2(c, fit)], `Trage den Punkt (${fixed(xs[0], 0)} | ${fixed(ys[0], 1)}) ein, markiere alle Punkte und wähle Regression → Typ „linear“.`,
        `${c.fn}(${c.v}) ≈ ${m}·${c.v} + ${b}`, [W("Eingeben", "Die Wertepaare als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „linear“.", lineF(c, fit.m, fit.b))]),
        hintRetry: "Die Regressionsgerade nutzt alle Messpunkte, nicht nur zwei. Lies m und b aus dem Regressionstext ab und runde auf Hundertstel." },
      deutung(rng, c, fit).step,
    ],
  };
}
function bStep(rng: Rng, c: LinCtx, fit: { b: number }) {
  const ok = `${c.bMean}, etwa ${fixed(fit.b, 2)} ${c.yu}`;
  const o: Opt[] = c.bWrong.map((t): Opt => ({ text: `${t}, etwa ${fixed(fit.b, 2)} ${c.yu}`, message: "Setze x = 0 ein: Dann bleibt nur b übrig. Wofür steht x = 0?", why: "b ist der Wert von y bei x = 0.", next: "Was bedeutet x = 0 in dieser Aufgabe?", short: "b gehört zu x = 0." }));
  return step("Was bedeutet b in dieser Aufgabe?", [choiceOf(rng, ok, o)], "Setze x = 0 in die Gleichung ein.", ok, [W("Bedeutung", "Bei x = 0 bleibt nur b übrig.", `${c.fn}(0)=b\\approx ${ftx(fit.b, 2)}\\,\\text{${U(c.yu)}}`)]);
}
function linL2(rng: Rng): Draft {
  const c = pick(rng, LIN);
  const { xs, ys, fit } = linData(rng, c, 6);
  const m = fixed(fit.m, 2), b = fixed(fit.b, 2);
  return {
    context: `lin2: ${c.id}`,
    intro: [text(`Messwerte (x: ${c.xName.replace(/ [a-zA-Z] in/, " in")}, y: ${c.yName.replace(/ [a-zA-Z] in/, " in")}):`), ...(c.id === "feder" ? [federBild()] : []), dataTable(c.v, c.fn, xs, ys, true)],
    steps: [
      { ...step(`Bestimme die Regressionsgerade ${c.fn}(${c.v}) = m·${c.v} + b und trage m und b ein (auf Hundertstel gerundet).`, [mk2(c, fit)], `Trage den Punkt (${fixed(xs[0], 0)} | ${fixed(ys[0], 1)}) ein, markiere alle Punkte und wähle Regression → Typ „linear“.`,
        `${c.fn}(${c.v}) ≈ ${m}·${c.v} + ${b}`, [W("Eingeben", "Die Wertepaare als Punkte in GeoGebra eintragen und markieren."), W("Regression", "⋯ → Regression → Typ „linear“.", lineF(c, fit.m, fit.b))]),
        hintRetry: "Die Regressionsgerade nutzt alle Messpunkte, nicht nur zwei. Lies m und b aus dem Regressionstext ab und runde auf Hundertstel." },
      deutung(rng, c, fit).step,
      bStep(rng, c, fit),
    ],
  };
}

// --- Stufe 3: Hilfsgröße (y gegen x²)
interface HCtx { mu: string; id: string; fn: string; v: string; yu: string; xu: string; xs: number[]; mR: number; m: [number, number]; b: [number, number]; noise: number; yd: number; intro: string; xl: string; yl: string; sq: (x: number) => string }
const HELP: HCtx[] = [
  { mu: "\\tfrac{\\text{m}}{\\text{s}^{2}}\\,", id: "fall", fn: "s", v: "t", yu: "m", xu: "s", xs: [0.5, 1, 1.5, 2, 2.5], mR: 2, m: [4.7, 5.1], b: [-0.2, 0.2], noise: 0.25, yd: 1, intro: "Ein Stein fällt aus der Ruhe; gemessen wurde die Fallstrecke", xl: "Zeit t in s", yl: "Strecke s in m", sq: (t) => fixed(t * t, 2) },
  { mu: "\\tfrac{\\text{m}}{(\\text{km/h})^{2}}\\,", id: "bremsweg", fn: "s", v: "v", yu: "m", xu: "km/h", xs: [30, 50, 70, 90, 110], mR: 4, m: [0.0085, 0.0115], b: [-0.4, 0.4], noise: 0.35, yd: 1, intro: "Bei Bremsversuchen wurde der Bremsweg gemessen", xl: "Geschwindigkeit v in km/h", yl: "Bremsweg s in m", sq: (v) => fixed(v * v, 0) },
  { mu: "", id: "kreis", fn: "A", v: "r", yu: "cm²", xu: "cm", xs: [1, 2, 3, 4, 5], mR: 2, m: [3.05, 3.2], b: [-0.3, 0.3], noise: 0.3, yd: 1, intro: "Aus Papier wurden Kreise ausgeschnitten; gemessen wurde die Fläche", xl: "Radius r in cm", yl: "Fläche A in cm²", sq: (r) => fixed(r * r, 0) },
];
function linL3(rng: Rng): Draft {
  const h = pick(rng, HELP);
  const d = retry(() => {
    const m = h.m[0] + rng() * (h.m[1] - h.m[0]), b = h.b[0] + rng() * (h.b[1] - h.b[0]);
    const ys = h.xs.map((x) => rd(m * x * x + b + (rng() * 2 - 1) * h.noise, h.yd));
    const q = h.xs.map((x) => x * x);
    const fit = linFit(q, ys);
    const quad = quadFit(h.xs, ys);
    const small = Math.abs(fit.b) < 0.06 * Math.max(...ys);
    return !anyNear([fit.m, fit.b], [h.mR, 2]) && small && Math.abs(quad.a - fit.m) > 0.5 * Math.pow(10, -h.mR) ? { ys, fit, quad } : null;
  });
  const sqs = h.xs.map((x) => x * x);
  const vv = h.v;
  const tbl: Content = { t: "table", head: [[vv], ["Wert"]], rows: [] };
  void tbl;
  const t1: Content = { t: "table", head: [[vv], [`${vv}²`], [h.fn]], rows: h.xs.map((x, i): Inline[][] => [[fixed(x, x % 1 ? 1 : 0)], [numR(sqs[i], h.id === "fall" ? 2 : 0)], [fixed(d.ys[i], 1)]]) };
  const mR = h.mR;
  const fitSl = [numR(d.fit.m, mR, { roundSlack: 1, paste: true, role: "m" }), numR(d.fit.b, 2, { roundSlack: 1, paste: true, role: "b", })];
  void fitSl;
  const sq: Content = { t: "math", tex: `${h.fn} = \\slot{0}\\cdot ${vv}^{2} + \\slot{1}`, slots: [
    numR(d.fit.m, mR, { roundSlack: 1, paste: true, role: "m", mistakes: [mk(rd(d.quad.a, mR), "Das ist die Zahl der quadratischen Regression. Hier legst du eine Gerade durch (x², y).", "Du hast die Werte nicht umgerechnet.", "regression.hilfsgroesse")] }),
    numR(d.fit.b, 2, { roundSlack: 1, paste: true, role: "b" }),
  ] };
  const ctxLine = `${h.intro} (x: ${h.xl.replace(/ [a-zA-Z] in/, " in")}, y: ${h.yl.replace(/ [a-zA-Z] in/, " in")}).`;
  const bOk = `b ist klein gegen die Messwerte: ${h.fn} ist fast proportional zu ${vv}².`;
  const bw: Opt[] = [
    { text: `b ist die Steigung der Geraden durch die Punkte (${vv}² | ${h.fn}) und gibt an, wie schnell ${h.fn} wächst.`, message: "Die Steigung ist m. b ist der Wert bei x = 0, hier also bei " + vv + "² = 0.", why: "m und b sind verwechselt.", next: "Setze " + vv + "² = 0 ein.", short: "b gehört zu x = 0." },
    { text: `b zeigt, dass ${h.fn} kaum von ${vv} abhängt.`, message: "Die Messwerte wachsen deutlich mit " + vv + "; b ist nur der Wert bei " + vv + "² = 0.", why: "Aus b lässt sich nicht auf die Abhängigkeit schließen.", next: "Vergleiche b mit den Messwerten.", short: "b ist nicht die Abhängigkeit." },
  ];
  const mText = fixed(d.fit.m, mR), bText = fixed(d.fit.b, 2);
  return {
    context: `hilfs: ${h.id}`,
    intro: [text(ctxLine), { t: "table", head: [[vv], [h.fn]], rows: h.xs.map((x, i): Inline[][] => [[fixed(x, x % 1 ? 1 : 0)], [fixed(d.ys[i], 1)]]) }],
    steps: [
      { ...step(`Berechne ${vv}² (die Quadrate sind die neuen x-Werte).`, [t1], `Multipliziere ${fixed(h.xs[0], h.xs[0] % 1 ? 1 : 0)} mit sich selbst, ebenso ${fixed(h.xs[1], h.xs[1] % 1 ? 1 : 0)} und ${fixed(h.xs[2], h.xs[2] % 1 ? 1 : 0)}.`, sqs.map((v) => fixed(v, h.id === "fall" ? 2 : 0)).join("; "),
        [W("Quadrate", `Jeden Wert von ${vv} mit sich selbst multiplizieren.`, `${vv}^{2}=${fixed(h.xs[0], 1).replace(",", "{,}")}^{2}\\,\\text{${U(h.xu)}}^{2}=${ftx(sqs[0], 2)}\\,\\text{${U(h.xu)}}^{2}`)]),
        hintRetry: `Beim Quadrieren wird auch die Einheit quadriert: aus ${fixed(h.xs[0], h.xs[0] % 1 ? 1 : 0)} ${h.xu} wird ${fixed(h.xs[0], h.xs[0] % 1 ? 1 : 0)}² ${h.xu}². Beginne mit diesem ersten Wert.` },
      { ...step(`Bestimme die Regressionsgerade durch die Punkte (${vv}² | ${h.fn}) und trage m und b ein (m auf ${mR === 4 ? "vier" : "zwei"}, b auf zwei Nachkommastellen).`, [sq], `Nimm als x-Werte die Quadrate, etwa ${fixed(h.xs[2], h.xs[2] % 1 ? 1 : 0)}² statt ${fixed(h.xs[2], h.xs[2] % 1 ? 1 : 0)}; dann Regression → Typ „linear“.`,
        `${h.fn} ≈ ${mText}·${vv}² + ${bText}`,
        [W("Eingeben", `Die Punkte (${vv}² | ${h.fn}) eintragen und markieren.`), W("Regression", "⋯ → Regression → Typ „linear“.", `${h.fn}\\approx ${ftx(d.fit.m, mR)}\\,${h.mu}\\cdot ${vv}^{2}${d.fit.b < 0 ? "-" : "+"}${ftx(Math.abs(d.fit.b), 2)}\\,\\text{${U(h.yu)}}`)]),
        hintRetry: `Trage als x-Werte die Quadrate ein: bei ${vv} = ${fixed(h.xs[0], h.xs[0] % 1 ? 1 : 0)} also ${fixed(h.xs[0], h.xs[0] % 1 ? 1 : 0)}² = ${fixed(sqs[0], h.id === "fall" ? 2 : 0)}. Danach markierst du alle Punkte und wählst Regression.` },
      step("Was sagt der Wert von b?", [choiceOf(rng, bOk, bw)], `Vergleiche $b$ mit dem größten Messwert ${fixed(Math.max(...d.ys), 1)} ${h.yu}: Wie groß ist $b$ im Verhältnis dazu?`, bOk, [W("Deutung", `b = ${bText} ${h.yu} ist gegen Messwerte bis ${fixed(Math.max(...d.ys), 1)} ${h.yu} klein.`)]),
    ],
  };
}
reg1Blocks.push(blk("datenreg-linear", byLevel((_l, r) => linL1(r), (_l, r) => linL2(r), (_l, r) => linL3(r))));
void shuffle; void expFit; void cl; void mnus;
