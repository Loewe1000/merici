// Selbsttest der Darstellungen Zufallsgeräte, Verteilung, Pfeildiagramm, Glockenkurve und der Erweiterungen von Zahlenstrahl,
// Glücksrad, Histogramm, Koordinatensystem (von selftest.ts aufgerufen): ungültige Daten fallen auf, bevor sie gezeichnet werden.
import { areaPieces, compileFn } from "./fn";
import { bellAt, bellCoord, bellFn } from "./bell";
import { distPmf } from "./dist";
import { renderLimitsProblem } from "@app/src/content/workshop/limits";
import { CHANCE_SAMPLE_SPECS } from "../ui/chanceSamples";
import type { Content, DistSeries } from "@app/src/content/types";

type Fail = (where: string, message: string) => void;

/** Knoten einer Aufgabe, auch in Auswahl-Kärtchen */
function nodes(list: readonly Content[] | undefined): Content[] {
  const out: Content[] = [];
  for (const node of list ?? []) {
    out.push(node);
    if (node.t === "choice") out.push(...nodes(node.cards));
    if (node.t === "match") out.push(...nodes(node.rightCards));
  }
  return out;
}

export function checkNode(node: Content, fail: Fail, where: string): void {
  const limit = renderLimitsProblem(node);
  if (limit) fail(where, limit);
  switch (node.t) {
    case "chance":
      if (!node.devices.length) fail(where, "Zufallsgeräte: keine Geräte");
      for (const d of node.devices) {
        if (d.k === "urn") {
          if (!d.balls.length || d.balls.some((b) => !Number.isInteger(b.n) || b.n < 0)) fail(where, "Urne: Kugelzahlen müssen ganze Zahlen ≥ 0 sein");
          if (d.balls.every((b) => b.n === 0)) fail(where, "Urne ohne Kugeln");
        }
        if (d.k === "die") {
          const sides = d.sides ?? 6;
          if (!Number.isInteger(sides) || sides < 2) fail(where, "Würfel: sides muss eine ganze Zahl ≥ 2 sein");
          if (d.value !== undefined && (!Number.isInteger(d.value) || d.value < 1 || d.value > sides)) fail(where, `Würfel: Augenzahl ${d.value} gibt es bei ${sides} Seiten nicht`);
        }
        if (d.k === "slots") {
          if (!Number.isInteger(d.n) || d.n < 1) fail(where, "Plätze: n muss eine ganze Zahl ≥ 1 sein");
          const seen = new Set<number>();
          for (const m of d.marks ?? []) {
            if (!Number.isInteger(m.at) || m.at < 1 || m.at > d.n) fail(where, `Plätze: Platz ${m.at} liegt nicht in 1…${d.n}`);
            if (seen.has(m.at)) fail(where, `Plätze: Platz ${m.at} doppelt besetzt`);
            seen.add(m.at);
          }
        }
        if (d.k === "outcomes") {
          if (!d.rows.length || !d.cols.length) fail(where, "Ergebnisraster ohne Zeilen oder Spalten");
          if (d.colors && (d.colors.length !== d.rows.length || d.colors.some((row) => row.length !== d.cols.length))) fail(where, "Ergebnisraster: colors passt nicht zu rows × cols");
          if ((d.tint && d.tint !== "same") || (d.cells && d.cells !== "none" && d.cells !== "pairs")) {
            if ([...d.rows, ...d.cols].some((s) => !Number.isFinite(Number(s.replace("−", "-").replace(",", "."))))) fail(where, "Ergebnisraster: tint/cells mit Rechnung braucht Zahlen als Beschriftungen");
          }
        }
        if (d.k === "coin" && d.side !== undefined && d.side !== "W" && d.side !== "Z") fail(where, "Münze: side muss \"W\" oder \"Z\" sein");
      }
      break;
    case "dist": {
      const lo = node.from, hi = node.to;
      if (!node.series.length) fail(where, "Verteilung ohne Reihe");
      for (const s of node.series as DistSeries[]) {
        if (!s.binom === !s.values) fail(where, "Verteilung: genau eines von binom und values angeben");
        if (s.binom && (!(s.binom.p >= 0 && s.binom.p <= 1) || !Number.isInteger(s.binom.n) || s.binom.n < 0)) fail(where, "Verteilung: binom braucht ganzes n ≥ 0 und p in [0; 1]");
        const { p } = distPmf(s);
        const sum = p.reduce((a, b) => a + b, 0);
        if (!p.length || p.some((x) => !(x >= 0))) fail(where, "Verteilung: Wahrscheinlichkeiten müssen ≥ 0 sein");
        else if (Math.abs(sum - 1) > 1e-6 && (s.binom || sum > 1 + 1e-9)) fail(where, `Verteilung: Summe der Wahrscheinlichkeiten ist ${sum}`);
      }
      if (lo !== undefined && hi !== undefined && lo > hi) fail(where, "Verteilung: from > to");
      for (const [a, b] of node.highlight ?? []) if (a > b) fail(where, "Verteilung: highlight [von, bis] mit von > bis");
      break;
    }
    case "arrowdiag":
      if (!node.left.length || !node.right.length) fail(where, "Pfeildiagramm: beide Mengen brauchen Elemente");
      for (const [a, b] of node.arrows) if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a >= node.left.length || b < 0 || b >= node.right.length) fail(where, `Pfeildiagramm: Pfeil [${a}, ${b}] zeigt auf ein fehlendes Element`);
      if (new Set(node.arrows.map((x) => x.join())).size !== node.arrows.length) fail(where, "Pfeildiagramm: doppelter Pfeil");
      break;
    case "numberline": {
      const inside = (v: number) => v >= node.line.start - 1e-9 && v <= node.line.end + 1e-9;
      for (const d of node.dots ?? []) if (!inside(d.value)) fail(where, `Zahlenstrahl: Punkt ${d.value} außerhalb ${node.line.start}…${node.line.end}`);
      for (const r of node.ranges ?? []) if (!inside(r.from) || !inside(r.to)) fail(where, `Zahlenstrahl: Bereich ${r.from}…${r.to} ragt aus dem Strahl`);
      for (const row of node.rows ?? []) if (row.values.some((v) => !inside(v))) fail(where, "Zahlenstrahl: Reihe mit Werten außerhalb des Strahls");
      break;
    }
    case "hist":
      for (const m of node.marks ?? []) if (m.x < node.edges[0] || m.x > node.edges[node.edges.length - 1]) fail(where, `Histogramm: Markierung ${m.x} außerhalb der Klassen`);
      break;
    case "wheel":
      if (node.sectors.some((s) => s.weight !== undefined && !(s.weight > 0))) fail(where, "Glücksrad: weight muss > 0 sein");
      break;
    case "coord":
      for (const t of node.xTicks ?? []) if (t.at < (node.xMin ?? 0) - 1e-9 || t.at > node.xMax + 1e-9) fail(where, `Koordinatensystem: Achsenmarke ${t.label} bei ${t.at} außerhalb des Fensters`);
      break;
  }
}

export function runChanceSelftest(fail: Fail): void {
  // Verteilungen: Binomialverteilung summiert sich auf 1, bekannte Werte
  const b = distPmf({ binom: { n: 4, p: 0.5 } }).p;
  if (b.length !== 5 || Math.abs(b[2] - 0.375) > 1e-12 || Math.abs(b.reduce((a, c) => a + c, 0) - 1) > 1e-12) fail("Chance: Binomialverteilung", `n=4, p=0,5 falsch: ${b.join(", ")}`);
  const big = distPmf({ binom: { n: 1000, p: 0.5 } }).p;
  if (Math.abs(big.reduce((a, c) => a + c, 0) - 1) > 1e-9) fail("Chance: Binomialverteilung", "n=1000 summiert sich nicht auf 1");
  if (distPmf({ binom: { n: 3, p: 0 } }).p.join() !== "1,0,0,0" || distPmf({ binom: { n: 3, p: 1 } }).p.join() !== "0,0,0,1") fail("Chance: Binomialverteilung", "p = 0 bzw. 1 falsch");

  // Glockenkurve: Vorschrift lesbar, Scheitel 1, Fläche links der Mitte vorhanden
  const f = compileFn(bellFn(1000, 5));
  if (!f || Math.abs(f(1000) - 1) > 1e-9 || Math.abs(f(995) - bellAt(1000, 5, 995)) > 1e-9 || Math.abs(f(995) - Math.exp(-0.5)) > 1e-9) fail("Chance: Glockenkurve", "Vorschrift falsch gelesen");
  const neg = compileFn(bellFn(-3.5, 0.25));
  if (!neg || Math.abs(neg(-3.5) - 1) > 1e-9) fail("Chance: Glockenkurve", "negatives μ falsch gelesen");
  const bell = bellCoord({ mu: 1000, sigma: 5, areas: [{ to: 995 }], bands: [1, 2], marks: [995] });
  const area = bell.areas?.[bell.areas.length - 1];
  if (!area) fail("Chance: Glockenkurve", "Fläche fehlt");
  else if (!areaPieces({ ...area, sign: "pos" }, [bell.xMin ?? 0, bell.xMax, bell.yMin ?? 0, bell.yMax]).length) fail("Chance: Glockenkurve", "Fläche links von 995 leer");
  // Fläche links von μ − σ der skalierten Kurve: Teil des Gesamtflächeninhalts √(2π)·σ ≈ 0,1587
  const left = areaPieces({ fn: bellFn(1000, 5), from: 980, to: 995, sign: "pos" }, [980, 1020, 0, 1.2], 2000).reduce((a, p) => a + p.area, 0);
  const whole = areaPieces({ fn: bellFn(1000, 5), from: 980, to: 1020, sign: "pos" }, [980, 1020, 0, 1.2], 2000).reduce((a, p) => a + p.area, 0);
  if (Math.abs(left / whole - 0.1587) > 0.002) fail("Chance: Glockenkurve", `Anteil links von μ − σ ist ${left / whole}, erwartet ≈ 0,1587`);

  // alle Beispiele
  for (const spec of CHANCE_SAMPLE_SPECS) {
    const all = nodes([...(spec.intro ?? []), ...spec.steps.flatMap((s) => [...s.content, ...(s.worked ?? []).flatMap((w) => w.show ?? [])])]);
    all.forEach((node) => checkNode(node, fail, `Beispiel „${spec.name}“`));
  }

  // ungültige Daten müssen auffallen
  const bad: [string, Content][] = [
    ["Würfel 7 auf 6 Seiten", { t: "chance", devices: [{ k: "die", value: 7 }] }],
    ["Platz außerhalb", { t: "chance", devices: [{ k: "slots", n: 3, marks: [{ at: 4 }] }] }],
    ["Verteilung p = 2", { t: "dist", series: [{ binom: { n: 5, p: 2 } }] }],
    ["Pfeil ins Leere", { t: "arrowdiag", left: ["a"], right: ["b"], arrows: [[0, 1]] }],
    ["Bereich außerhalb", { t: "numberline", line: { start: 0, end: 5, step: 1, labelEvery: 1 }, ranges: [{ from: 3, to: 7 }] }],
    ["zu viele Kugeln", { t: "chance", devices: [{ k: "urn", balls: [{ color: "blue", n: 100000 }] }] }],
  ];
  for (const [name, node] of bad) {
    let found = false;
    checkNode(node, () => { found = true; }, name);
    if (!found) fail("Chance: Prüfung", `„${name}“ fiel nicht auf`);
  }
}
