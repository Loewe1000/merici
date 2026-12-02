// Klasse 11 · Kapitel 1 Beschreibende Statistik (1.4 Klassierte Daten, Streifzug Boxplots)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und docs/FORMATE-11.md (Histogramm t:"hist", Boxplot t:"boxplot").
// Grundsätze: Quartile = Median der unteren/oberen Hälfte (bei ungeradem n ohne den Median); Mittelwert/Varianz mit n.
// Histogramm-Höhe = Häufigkeitsdichte (relative Häufigkeit : Klassenbreite); Fläche = relative Häufigkeit.
// Zeichnen (hist.draw / boxplot.draw) ohne Zahlanzeige; Stufe 1 mit Gerüst (Dichten vorher berechnen).

import type { BlockDef, Content, Inline, Level, Rng, Step, WorkedLine } from "../types";
import type { Draft } from "./util-f7-k6";
import { sortContent } from "./util-k1a";
import { boxStart } from "@schule/luecken/src/content/stats11";
import { multiChoice } from "./util-common";
import { uniformKeys } from "./util-k10-k1";
import { texFixBlocks } from "./util-texfix";
import {
  BOX_CTX, DATA_CTX, DEC_LISTS, INT_LISTS, P, W, axisAround, clampRows, r, de, mis, st, tbl, gapOf, num, pick, randInt, sample, shuffle, sum, sel, range,
  classIndex, classLabels, classMid, classWidth, countsOf, ctxWith, densities, edgesOf, fiveArr, fiveOf, fiveOnGrid, humpCounts, listText,
  median, naiveCounts, percentProfile, quartileMistakes, randomSorted, valuesFor, yAxisFor, type BoxCtx, type DataCtx, type Five,
} from "./util-k11-k1b";


/** Generator mit Wiederholung: Findet eine Stufe keine passende Zufallsauswahl (retry), wird neu gezogen */
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id, levels: [1, 2, 3],
  generate: (level, rng) => {
    for (let attempt = 0; ; attempt++) {
      try { return clampRows(uniformKeys(generate(level, rng))); } catch (error) { if (attempt >= 40 || !/retry|fiveOnGrid|percentProfile/.test((error as Error).message)) throw error; }
    }
  },
});

/** Wiederholen, bis ok */
function retry<T>(make: () => T | null, tries = 20000): T {
  for (let i = 0; i < tries; i++) { const x = make(); if (x !== null) return x; }
  throw new Error("retry: keine passende Zufallsauswahl");
}

/** Zeile des Lösungswegs mit Darstellung */
const WS = (title: string, text: string, calc: string[] | undefined, show: Content[]): WorkedLine => ({ ...W(title, text, calc), show });

/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (step: Step, hintRetry: string): Step => ({ ...step, hintRetry });

/** Histogramm-Anzeige (Höhe = Dichte) */
function hist(ctx: DataCtx, edges: number[], heights: (number | null)[], yStep: number, extra: Partial<Extract<Content, { t: "hist" }>> = {}, axisFrom?: number[]): Extract<Content, { t: "hist" }> {
  const { yMax } = yAxisFor(axisFrom ?? heights.filter((h): h is number => h !== null), yStep);
  return { t: "hist", edges, heights, yMax, yStep, xLabel: ctx.axis, ...extra };
}

// ===========================================================================
// 1.4 Klassierte Daten
// ===========================================================================

// klassdat-klassen-bilden -----------------------------------------------------

const klassenBilden = block("klassdat-klassen-bilden", (level, rng) => {
  let ctx: DataCtx, edges: number[], n: number, edgeN: number;
  if (level === 3) {
    ctx = pick(rng, DATA_CTX);
    edges = pick(rng, ctx.uneven);
    n = randInt(rng, 25, 30); edgeN = randInt(rng, 2, 3);
  } else {
    const c = ctxWith(rng, [5, 10]);
    ctx = c.ctx;
    const k = level === 1 ? 4 : 5;
    edges = edgesOf(pick(rng, ctx.starts), c.w, k);
    n = level === 1 ? 20 : randInt(rng, 24, 30); edgeN = level === 1 ? 0 : randInt(rng, 2, 3);
  }
  const k = edges.length - 1;
  const counts = humpCounts(rng, k, n, 2);
  const values = valuesFor(rng, edges, counts, edgeN);
  const real = countsOf(edges, values);
  const naive = naiveCounts(edges, values);
  const labels = classLabels(edges);
  const edgeValues = values.filter((v) => edges.slice(1, -1).includes(v));
  const intro: Content[] = [P(ctx.list(n)), P(listText(values))];

  // Schritt 1
  let first;
  if (level === 2) {
    const b = pick(rng, edgeValues);
    const idx = classIndex(edges, b);
    first = st(
      `Wähle die Klasse, zu der der Wert ${de(b)} gehört.`,
      [{
        t: "choice", options: labels, answer: [idx],
        mistakes: [{
          option: idx - 1, message: `${de(b)} liegt genau auf der Grenze zwischen zwei Klassen.`,
          tag: "Obergrenze", why: `${de(b)} ist die Obergrenze der Klasse ${labels[idx - 1]}. Bei „<“ gehört die Obergrenze nicht mehr dazu.`,
          rule: "Die Untergrenze gehört zur Klasse, die Obergrenze nicht.", next: `Sieh dir an, bei welcher Klasse ${de(b)} die Untergrenze ist.`, code: "klass.randwert",
        }],
      }],
      `Der Wert ${de(b)} steht genau auf einer Grenze. Prüfe bei beiden Nachbarklassen, wo ${de(b)} mit „≤“ steht.`,
      `${de(b)} ist die Untergrenze der Klasse ${labels[idx]} – und die Obergrenze der vorigen, die aber „< ${de(b)}“ verlangt.`,
      [W("Zeichen lesen", `Die Klasse ${labels[idx - 1]} verlangt x < ${de(b)}: ${de(b)} selbst gehört nicht dazu.`), W("Zuordnen", `${de(b)} erfüllt ${labels[idx]}: Die Untergrenze gehört zur Klasse.`)],
    );
  } else {
    const i = level === 1 ? 0 : edges.findIndex((_, j) => j < k && classWidth(edges, j) === Math.max(...edges.slice(0, -1).map((__, q) => classWidth(edges, q))));
    const mid = classMid(edges, i), w = classWidth(edges, i);
    const dec = !Number.isInteger(mid);
    first = hr(st(
      `Bestimme Breite und Mitte der Klasse ${labels[i]}.`,
      [P("Breite: ", num(w, { decimal: dec, width: 4, unit: ctx.short, mistakes: [mis(edges[i + 1], "Das ist die Obergrenze. Die Breite ist der Abstand zwischen Unter- und Obergrenze.", { tag: "Obergrenze" })] }),
        "   Mitte: ", num(mid, { decimal: dec, width: 4, unit: ctx.short, mistakes: [mis(edges[i + 1], "Das ist die Obergrenze, nicht die Mitte.", { tag: "Obergrenze" }), mis(edges[i], "Das ist die Untergrenze, nicht die Mitte.", { tag: "Untergrenze" }), mis(w, "Das ist die Breite. Die Mitte liegt in der Mitte zwischen den Grenzen.", { tag: "Breite" })] }))],
      `Wie viele Einheiten liegen zwischen ${de(edges[i])} und ${de(edges[i + 1])}? Gehe von ${de(edges[i])} die halbe Breite nach rechts.`,
      `Breite ${de(edges[i + 1])} − ${de(edges[i])} = ${de(w)}; Mitte ${de(edges[i])} + ${de(w)} : 2 = ${de(mid)}.`,
      [W("Breite", "Obergrenze minus Untergrenze.", [`${de(edges[i + 1])} − ${de(edges[i])} = ${de(w)}`]), W("Mitte", "Untergrenze plus halbe Breite (oder Mittel der beiden Grenzen).", [`${de(edges[i])} + ${de(w)} : 2 = ${de(mid)}`])],
    ), `Rechne zuerst die Breite: ${de(edges[i + 1])} − ${de(edges[i])}. Was liegt dann genau in der Mitte zwischen den beiden Grenzen?`);
  }

  // Schritt 2: Tabelle
  const rows = labels.map((label, i) => {
    const wrong: import("../types").Mistake[] = [];
    if (naive[i] !== real[i]) {
      const involved = values.filter((v) => v === edges[i] || v === edges[i + 1]);
      const e = involved[0];
      wrong.push(mis(naive[i], `Werte genau auf der Klassengrenze (hier ${de(e)}) gehören zur Klasse, die bei ihnen beginnt.`, {
        tag: "Randwert", why: `Bei ${de(e)} wurde die Obergrenze mitgezählt. Die Klasse ${label} enthält ihre Untergrenze, aber nicht ihre Obergrenze.`,
        rule: "Untergrenze: gehört dazu. Obergrenze: gehört nicht mehr dazu.", next: `Suche in der Liste alle Werte, die genau ${de(edges[i])} oder ${de(edges[i + 1])} sind, und ordne sie neu zu.`, code: "klass.randwert",
      }));
    }
    return [label, gapOf(real[i], { width: 3, mistakes: wrong })];
  });
  const worked = labels.map((label, i) => W(label, `Werte ${de(edges[i])} bis unter ${de(edges[i + 1])}.`, [`${values.filter((v) => classIndex(edges, v) === i).sort((a, b) => a - b).map(de).join("; ")} → ${real[i]}`]));
  const second = st(
    "Zähle, wie viele Werte in jede Klasse fallen.",
    [tbl(["Klasse", "Häufigkeit"], rows)],
    level === 1 ? `Zähle beginnend beim kleinsten Wert ${de(Math.min(...values))}: In welche Klasse fällt er?` : `Zähle zuerst die Klasse ${labels[0]}. Welche Werte liegen genau auf ${de(edges[1])}, und wohin gehören sie?`,
    labels.map((label, i) => `${label}: ${real[i]}`).join(" · "),
    worked,
  );
  return { context: ctx.key, intro, steps: [first, second] };
});

// klassdat-dichte -------------------------------------------------------------

/** Text zur Erhebung: relative Häufigkeiten schon gegeben */
const densityIntro = (ctx: DataCtx) => P(ctx.classed);

const dichte = block("klassdat-dichte", (level, rng) => {
  const ctx = pick(rng, DATA_CTX);
  let widths: number[], stepOf: ((w: number) => number) | undefined;
  if (level === 1) { const w = pick(rng, [5, 10]); widths = Array(pick(rng, [3, 4])).fill(w); }
  else if (level === 2) widths = pick(rng, [[5, 5, 10, 10], [5, 10, 10], [10, 10, 5, 5], [5, 5, 5, 10], [10, 5, 5, 10]]);
  else { widths = pick(rng, [[5, 5, 10, 20], [5, 10, 20, 20], [10, 20, 5, 5], [5, 10, 10, 20, 20], [20, 10, 5, 5], [10, 5, 20, 10]]); stepOf = (w) => (w === 20 ? 2 : 1); }
  const edges = [pick(rng, ctx.starts)];
  widths.forEach((w) => edges.push(edges[edges.length - 1] + w));
  const p = percentProfile(rng, widths, { stepOf: level === 3 ? stepOf : undefined, minP: 5, maxP: 45, ok: level === 3 ? (q) => { const d = densities(q, widths); return d.filter((v) => v === Math.max(...d)).length === 1 && q.filter((v) => v === Math.max(...q)).length === 1 && (q.indexOf(Math.max(...q)) !== d.indexOf(Math.max(...d)) || rng() < 0.4); } : undefined });
  const dens = densities(p, widths);
  const labels = classLabels(edges);
  const pct = level === 1;
  const hShow = (i: number) => (pct ? `${de(p[i])} %` : de(r(p[i] / 100)));
  const dUnit = pct ? `% je ${ctx.short}` : `je ${ctx.short}`;
  const dVal = (i: number) => (pct ? dens[i] : r(dens[i] / 100));

  // Schritt 1: Breiten
  const wGaps = widths.map((w, i) => num(w, { width: 3, unit: ctx.short, mistakes: [mis(edges[i + 1], "Das ist die Obergrenze. Die Breite ist Obergrenze minus Untergrenze.", { tag: "Obergrenze" })] }));
  const first = hr(st(
    "Bestimme die Breite jeder Klasse.",
    [tbl(["Klasse", "Breite"], labels.map((l, i) => [l, wGaps[i]]))],
    `Zwischen ${de(edges[0])} und ${de(edges[1])} liegen wie viele Einheiten?`,
    labels.map((l, i) => `${l}: ${de(widths[i])}`).join(" · "),
    [W("Breite", "Obergrenze minus Untergrenze, für jede Klasse einzeln.", labels.map((_l, i) => `${de(edges[i + 1])} − ${de(edges[i])} = ${de(widths[i])}`))],
  ), `Für die erste Klasse: ${de(edges[1])} − ${de(edges[0])}. Rechne bei den übrigen Klassen genauso.`);
  // Schritt 2: Dichte
  const rows = labels.map((l, i) => [l, hShow(i), de(widths[i]), gapOf(dVal(i), {
    width: 5, unit: dUnit, decimal: !pct || undefined,
    mistakes: [
      mis(r(pct ? p[i] : p[i] / 100), "Das ist die relative Häufigkeit. Die Dichte bezieht sie auf die Breite der Klasse.", { tag: "Dichte = Anteil", why: `${hShow(i)} ist der Anteil der Klasse. Bei einer Breite von ${de(widths[i])} verteilt er sich auf ${de(widths[i])} Einheiten.`, rule: "Dichte = relative Häufigkeit : Klassenbreite", next: "Teile den Anteil durch die Breite der Klasse.", code: "dichte.anteil" }),
      mis(r((pct ? p[i] : p[i] / 100) * widths[i]), "Hier wurde multipliziert. Die Dichte erhält man durch Teilen.", { tag: "multipliziert", why: "Mit der Breite multiplizieren gäbe eine größere Zahl. Die Dichte ist aber der Anteil pro Einheit.", rule: "Dichte = relative Häufigkeit : Klassenbreite", next: "Teile statt zu multiplizieren.", code: "dichte.mal" }),
    ],
  })]);
  const heads = ["Klasse", "Relative Häufigkeit", "Breite", "Dichte"];
  const second = hr(st(
    `Berechne die Dichte jeder Klasse (Dichte = relative Häufigkeit : Breite).`,
    [densityIntro(ctx), tbl(heads, rows)],
    `Die Klasse ${labels[0]} hat den Anteil ${hShow(0)}. Auf wie viele ${ctx.short} verteilt er sich?`,
    labels.map((_l, i) => `${hShow(i)} : ${de(widths[i])} = ${de(dVal(i))}`).join("; "),
    [W("Formel", "Dichte = relative Häufigkeit : Klassenbreite.", []), ...labels.map((l, i) => W(l, `Anteil ${hShow(i)} auf ${de(widths[i])} Einheiten.`, [`${pct ? de(p[i]) : de(r(p[i] / 100))} : ${de(widths[i])} = ${de(dVal(i))}`]))],
  ), `Dichte heißt Anteil pro Einheit: ${hShow(0)} : ${de(widths[0])} ${ctx.short}. So bekommst du die Dichte der ersten Klasse.`);
  const steps = [first, second];
  if (level === 3) {
    const top = dens.indexOf(Math.max(...dens));
    const topP = p.indexOf(Math.max(...p));
    steps.push(st(
      "Wähle die Klasse mit der größten Dichte.",
      [{ t: "choice", options: labels, answer: [top], mistakes: topP !== top ? [{ option: topP, message: "Das ist die Klasse mit dem größten Anteil, aber nicht mit der größten Dichte.", tag: "größter Anteil", why: "Eine breite Klasse hat leicht einen großen Anteil, weil sie viel Platz hat. Die Dichte vergleicht pro Einheit.", rule: "Dichte vergleicht Klassen gleicher Länge.", next: "Vergleiche die berechneten Dichten.", code: "dichte.anteil" }] : undefined }],
      `Vergleiche die Dichten aller ${de(labels.length)} Klassen. Welche Zahl ist am größten?`,
      `Die größte Dichte hat ${labels[top]} (${de(dVal(top))}).`,
      [
        W("Dichten vergleichen", "Die Dichte zeigt, wie dicht die Werte in einer Klasse liegen: der Anteil pro Einheit. Vergleiche die Dichten, die du eben berechnet hast.", labels.map((l, i) => `${l}: ${de(dVal(i))}`)),
        W("Größte Dichte", `Die größte Zahl steht bei ${labels[top]}: ${de(dVal(top))}.${topP !== top ? ` Der größte Anteil gehört zu ${labels[topP]} – aber diese Klasse ist ${de(widths[topP])} breit, ihr Anteil verteilt sich auf viel Platz.` : ""}`),
        W("Ergebnis", `Die größte Dichte hat die Klasse ${labels[top]}.`),
      ],
    ));
  }
  return { context: ctx.key, steps };
});


// klassdat-flaeche ------------------------------------------------------------

const WIDTH_SETS = [[5, 5, 10, 10], [10, 10, 5, 5], [5, 10, 10, 5], [10, 5, 5, 10], [5, 5, 5, 10], [10, 10, 10, 5], [5, 10, 5, 5], [10, 5, 10, 10]];

function buildEdges(start: number, widths: number[]): number[] {
  const edges = [start];
  widths.forEach((w) => edges.push(edges[edges.length - 1] + w));
  return edges;
}
const argmax = (a: number[]) => a.indexOf(Math.max(...a));
const uniqueMax = (a: number[]) => a.filter((v) => v === Math.max(...a)).length === 1;

const flaeche = block("klassdat-flaeche", (level, rng) => {
  const ctx = pick(rng, DATA_CTX);
  const widths = level === 1 ? Array(4).fill(pick(rng, [5, 10])) : pick(rng, WIDTH_SETS);
  const edges = buildEdges(pick(rng, ctx.starts), widths);
  const k = widths.length;
  const labels = classLabels(edges);
  const p = percentProfile(rng, widths, {
    minP: 5, maxP: 45,
    ok: level === 2 ? (q) => { const d = densities(q, widths); return uniqueMax(q) && uniqueMax(d) && (argmax(q) !== argmax(d) || rng() < 0.3); } : (q) => Math.max(...densities(q, widths)) <= 9,
  });
  const dens = densities(p, widths);
  if (level === 1) {
    const idx = randInt(rng, 0, k - 1);
    const yLabel = `Dichte in % je ${ctx.short}`;
    const w = widths[idx];
    const first = st(
      `Lies die Höhe der Säule der Klasse ${labels[idx]} ab.`,
      [P(ctx.classed), hist(ctx, edges, dens, 1, { yLabel, gaps: [{ cls: idx, gap: gapOf(dens[idx], { decimal: false, width: 3 }) }] })],
      `Die Säule der Klasse ${labels[idx]}: Wo trifft ihre Oberkante die senkrechte Achse?`,
      `Die Säule reicht bis ${de(dens[idx])} (% je ${ctx.short}).`,
      [
        W("Säule finden", `Suche die Säule über der Klasse ${labels[idx]} (Klassengrenzen ${de(edges[idx])} und ${de(edges[idx + 1])} auf der waagerechten Achse).`),
        W("Höhe ablesen", `Gehe von der Oberkante der Säule waagerecht nach links zur senkrechten Achse und lies den Wert ab. Die Achse zeigt die Dichte in % je ${ctx.short}.`, [`Höhe der Säule ${labels[idx]}: ${de(dens[idx])}`]),
        W("Ergebnis", `Die Säule ist ${de(dens[idx])} hoch.`),
      ],
    );
    const second = hr(st(
      "Bestimme den Anteil der Klasse in Prozent.",
      [hist(ctx, edges, dens, 1, { yLabel }), P(`Die Klasse ${labels[idx]} enthält `, gapOf(p[idx], { decimal: false, width: 4, unit: "%", mistakes: [
        mis(dens[idx], "Das ist die Höhe der Säule. Der Anteil steckt in der Fläche der Säule.", { tag: "nur Höhe", why: `${de(dens[idx])} % je ${ctx.short} gilt für jede Einheit der Klasse. Die Klasse ist ${de(w)} breit.`, rule: "Anteil = Fläche der Säule = Höhe · Breite", next: "Multipliziere die Höhe mit der Breite der Klasse.", code: "flaeche.hoehe", row: 0, short: "Die Höhe allein ist nur die Dichte – erst Höhe mal Breite ergibt den Anteil." }),
        mis(w, "Das ist die Breite der Klasse, nicht ihr Anteil.", { tag: "Breite" }),
      ] }), " der Werte.")],
      `Die Säule ist ${de(dens[idx])} % je ${ctx.short} hoch, die Klasse ${de(w)} ${ctx.short} breit. Wie groß ist die Fläche dieser Säule?`,
      `Fläche = Höhe · Breite = ${de(dens[idx])} · ${de(w)} = ${de(p[idx])} %.`,
      [W("Fläche", "Der Anteil der Klasse ist die Fläche ihrer Säule: Höhe mal Breite.", [`${de(dens[idx])} % je ${ctx.short} · ${de(w)} ${ctx.short} = ${de(p[idx])} %`])],
    ), dens[idx] === 1
      ? `Der Anteil ist die Fläche der Säule: Höhe mal Breite. Die Höhe ist hier 1, multipliziere sie mit der Breite.`
      : `Der Anteil ist die Fläche der Säule: Höhe mal Breite, hier ${de(dens[idx])} · ${de(w)}. Multipliziere die beiden Zahlen.`);
    return { context: ctx.key, steps: [first, second] };
  }
  const dd = dens.map((v) => r(v / 100));
  if (level === 2) {
    const rows = labels.map((l, i) => [l, de(widths[i]), gapOf(r(p[i] / 100), { decimal: true, width: 5, mistakes: [mis(dd[i], "Das ist die Höhe der Säule. Der Anteil ist die Fläche: Höhe · Breite.", { tag: "nur Höhe", why: `Die Säule der Klasse ${l} ist ${de(dd[i])} hoch und ${de(widths[i])} breit.`, rule: "Anteil = Fläche der Säule = Höhe · Breite", next: "Multipliziere die Höhe mit der Breite der Klasse.", code: "flaeche.hoehe" })] })]);
    const first = hr(st(
      "Bestimme die relative Häufigkeit jeder Klasse.",
      [hist(ctx, edges, dd, 0.01), tbl(["Klasse", "Breite", "Relative Häufigkeit"], rows)],
      `Die Säule der Klasse ${labels[0]} steht ${de(dd[0])} hoch, die Klasse ist ${de(widths[0])} breit. Wie groß ist ihre Fläche?`,
      labels.map((_l, i) => `${de(dd[i])} · ${de(widths[i])} = ${de(r(p[i] / 100))}`).join("; "),
      labels.map((l, i) => W(l, `Höhe ${de(dd[i])}, Breite ${de(widths[i])}.`, [`${de(dd[i])} · ${de(widths[i])} = ${de(r(p[i] / 100))}`])),
    ), `Anteil = Fläche = Höhe · Breite: ${de(dd[0])} · ${de(widths[0])} für die erste Klasse. Rechne so alle Klassen durch.`);
    const top = argmax(p), tall = argmax(dens);
    const second = st(
      "Wähle die Klasse mit dem größten Anteil an den Werten.",
      [hist(ctx, edges, dd, 0.01), { t: "choice", options: labels, answer: [top], mistakes: tall !== top ? [{ option: tall, message: "Das ist die höchste Säule, aber nicht die mit der größten Fläche.", tag: "höchste Säule", why: "Bei ungleich breiten Klassen sagt die Höhe allein nichts über den Anteil. Die Breite zählt mit.", rule: "Der Anteil ist die Fläche, nicht die Höhe.", next: "Vergleiche die Anteile aus der Tabelle oben.", code: "flaeche.hoehe" }] : undefined }],
      `Rechne für alle ${de(k)} Klassen Höhe mal Breite nach, auch für die höchste Säule. Welche Fläche ist größer?`,
      `Die größte Fläche hat ${labels[top]} (${de(r(p[top] / 100))}).`,
      [
        W("Anteil = Fläche", "Der Anteil einer Klasse ist die Fläche ihrer Säule, nicht ihre Höhe. Du hast die Anteile im Schritt davor ausgerechnet (Höhe mal Breite)."),
        W("Anteile vergleichen", "Vergleiche die berechneten Anteile aller Klassen.", labels.map((l, i) => `${l}: ${de(dd[i])} · ${de(widths[i])} = ${de(r(p[i] / 100))}`)),
        W("Ergebnis", `Der größte Anteil gehört zur Klasse ${labels[top]} (${de(r(p[top] / 100))}).${tall !== top ? ` Die höchste Säule ist ${labels[tall]}, aber sie ist schmaler, ihre Fläche ist kleiner.` : ""}`),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  // Stufe 3: fehlende Säule
  const miss = pick(rng, [0, k - 1]);
  const known = range(0, k - 1).filter((i) => i !== miss);
  const ke = miss === 0 ? edges.slice(1) : edges.slice(0, -1);
  const kd = known.map((i) => dd[i]);
  const sumKnown = r(sum(known.map((i) => p[i])) / 100);
  const pm = r(p[miss] / 100);
  // Anteil einer sichtbaren Klasse zeigen, aber nicht zufällig den gesuchten Rest
  const shareRetry = (() => {
    for (const i of known) {
      const share = r(p[i] / 100);
      if (share !== pm && !sameDigits(de(share), de(pm))) return `Die Klasse ${labels[i]}: ${de(dd[i])} · ${de(widths[i])} = ${de(share)}. Rechne so den Anteil jeder sichtbaren Klasse aus.`;
    }
    return "Rechne bei jeder sichtbaren Klasse Höhe mal Breite. Beginne mit der ersten sichtbaren Klasse.";
  })();
  const first = hr(st(
    `Bestimme den Anteil der Klasse ${labels[miss]}, deren Säule im Bild fehlt.`,
    [P("Alle Anteile zusammen ergeben 100 %. Die Säule der Klasse " + labels[miss] + " fehlt."), hist(ctx, ke, kd, 0.01, { xLabel: ctx.axis }, dd),
      P("Anteil der fehlenden Klasse: ", gapOf(pm, { decimal: true, width: 5, mistakes: [mis(sumKnown, "Das ist die Summe der sichtbaren Klassen. Alle Anteile zusammen ergeben 1.", { tag: "Summe der anderen", why: "Die fehlende Klasse bekommt den Rest bis 1.", rule: "Summe aller relativen Häufigkeiten = 1", next: "Ziehe die Summe der anderen Anteile von 1 ab.", code: "flaeche.summe" })] }))],
    `Berechne für ${labels[known[0]]} bis ${labels[known[known.length - 1]]} je Höhe mal Breite. Was fehlt bis zur Summe 1?`,
    `Sichtbar: ${de(sumKnown)}; fehlend: 1 − ${de(sumKnown)} = ${de(pm)}.`,
    [...known.map((i) => W(labels[i], "Anteil = Höhe · Breite.", [`${de(dd[i])} · ${de(widths[i])} = ${de(r(p[i] / 100))}`])), W("Rest", "Alle Anteile ergeben zusammen 1.", [`1 − ${de(sumKnown)} = ${de(pm)}`])],
  ), shareRetry);
  const heights: (number | null)[] = dd.map((v, i) => (i === miss ? null : v));
  const second = hr(st(
    `Wie hoch ist die fehlende Säule der Klasse ${labels[miss]}?`,
    [hist(ctx, edges, heights, 0.01, { gaps: [{ cls: miss, gap: gapOf(dd[miss], { decimal: true, width: 5, mistakes: [mis(pm, "Das ist der Anteil der Klasse. Die Höhe der Säule ist der Anteil geteilt durch die Breite.", { tag: "Anteil statt Höhe", why: `Die Fläche ${de(pm)} verteilt sich auf die Breite ${de(widths[miss])}.`, rule: "Höhe = Fläche : Breite = Dichte", next: "Teile den Anteil durch die Breite der Klasse.", code: "flaeche.hoehe" })] }) }] }, dd)],
    `Die fehlende Klasse ist ${de(widths[miss])} breit. Wie hoch wird ihre Säule, damit die Fläche den Anteil zeigt?`,
    `Höhe = ${de(pm)} : ${de(widths[miss])} = ${de(dd[miss])}.`,
    [W("Höhe", "Höhe = Fläche : Breite.", [`${de(pm)} : ${de(widths[miss])} = ${de(dd[miss])}`])],
  ), `Teile den Anteil ${de(pm)} durch die Breite ${de(widths[miss])}: ${de(pm)} : ${de(widths[miss])}. So wird die Fläche der Säule wieder ${de(pm)}.`);
  return { context: ctx.key, steps: [first, second] };
});

// klassdat-histogramm-lesen ---------------------------------------------------

const lesen = block("klassdat-histogramm-lesen", (level, rng) => {
  const ctx = pick(rng, DATA_CTX);
  const widths = level === 1 ? Array(4).fill(pick(rng, [5, 10])) : pick(rng, WIDTH_SETS.map((w) => w.concat(level === 3 ? [pick(rng, [5, 10])] : [])));
  const edges = buildEdges(pick(rng, ctx.starts), widths);
  const k = widths.length;
  const labels = classLabels(edges);
  const cumOf = (q: number[], j: number) => sum(q.slice(0, j));
  const target = randInt(rng, 0, k - 1);
  const p = percentProfile(rng, widths, {
    minP: 5, maxP: level === 3 ? 65 : 45,
    ok: (q) => Math.max(...densities(q, widths)) <= 12 && range(1, k - 1).every((j) => cumOf(q, j) !== 50) && (level !== 3 || (uniqueMax(q) && uniqueMax(densities(q, widths)) && range(0, k - 1).find((i) => cumOf(q, i + 1) > 50) === target)),
  });
  const dens = densities(p, widths);
  const yLabel = `Dichte in % je ${ctx.short}`;
  const h = hist(ctx, edges, dens, 1, { yLabel });
  const n = pick(rng, [200, 400, 500, 800]);
  const cnt = (pc: number) => (pc * n) / 100;
  const intro = P(ctx.classed, ` Insgesamt wurden ${de(n)} Werte erfasst.`);
  if (level <= 2) {
    let pct: number, phrase: string, detail: string[], wrongSum: number, idx: number;
    if (level === 1) {
      idx = randInt(rng, 0, k - 2);
      pct = p[idx] + p[idx + 1]; phrase = `in den Klassen ${labels[idx]} und ${labels[idx + 1]}`;
      detail = [`${labels[idx]}: ${de(dens[idx])} · ${de(widths[idx])} = ${de(p[idx])} %`, `${labels[idx + 1]}: ${de(dens[idx + 1])} · ${de(widths[idx + 1])} = ${de(p[idx + 1])} %`, `${de(p[idx])} + ${de(p[idx + 1])} = ${de(pct)} %`];
      wrongSum = dens[idx] + dens[idx + 1];
    } else {
      const j = randInt(rng, 1, k - 1), above = rng() < 0.5;
      const rangeI = above ? range(j, k - 1) : range(0, j - 1);
      pct = sum(rangeI.map((i) => p[i]));
      phrase = above ? `bei ${de(edges[j])} oder darüber` : `unter ${de(edges[j])}`;
      detail = rangeI.map((i) => `${labels[i]}: ${de(dens[i])} · ${de(widths[i])} = ${de(p[i])} %`).concat([`${rangeI.map((i) => de(p[i])).join(" + ")} = ${de(pct)} %`]);
      wrongSum = sum(rangeI.map((i) => dens[i]));
      idx = rangeI[0];
    }
    const first = hr(st(
      "Bestimme den Anteil der Werte in Prozent.",
      [intro, h, P(`Anteil der Werte ${phrase}: `, gapOf(pct, { decimal: false, width: 4, unit: "%", mistakes: [
        mis(wrongSum, "Hier wurden nur die Höhen gelesen. Anteile sind Flächen: Höhe · Breite.", { tag: "nur Höhe", why: "Die Höhe gibt den Anteil je Einheit an. Erst mit der Breite der Klasse entsteht der Anteil.", rule: "Anteil = Fläche = Höhe · Breite", next: "Berechne für jede beteiligte Klasse Höhe · Breite.", code: "lesen.hoehe", row: 0, short: "Die Höhen allein sind nur Dichten – erst Höhe mal Breite ergibt den Anteil." }),
      ] }))],
      level === 1 ? `Die Säulen von ${labels[idx]} und ${labels[idx + 1]} gehören dazu. Was ergibt Höhe mal Breite bei jeder?` : `Welche Säulen liegen ${phrase}? Rechne bei jeder Höhe mal Breite.`,
      `${detail[detail.length - 1]}.`,
      [W("Flächen", level === 1 ? "Für jede der beiden Klassen Höhe mal Breite, dann addieren." : "Für jede beteiligte Klasse Höhe mal Breite, dann addieren.", detail)],
    ), detail.length > 2
      ? `Rechne zuerst die Fläche der Klasse ${labels[idx]}: ${de(dens[idx])} · ${de(widths[idx])} = ${de(p[idx])} %. Addiere die Flächen der übrigen Klassen dazu.`
      : dens[idx] === 1
        ? `Die Klasse ${labels[idx]} hat die Höhe 1. Multipliziere sie mit der Breite der Klasse.`
        : `Die Klasse ${labels[idx]} hat die Höhe ${de(dens[idx])} und die Breite ${de(widths[idx])}. Multipliziere beide Zahlen für ihren Anteil.`);
    const second = hr(st(
      `Wie viele der ${de(n)} Werte sind das?`,
      [intro, P(`${de(pct)} % von ${de(n)} Werten sind `, gapOf(cnt(pct), { decimal: false, width: 4, mistakes: [mis(pct, "Das ist der Anteil in Prozent. Gefragt ist die Anzahl der Werte.", { tag: "Prozent statt Anzahl" })] }), " Werte.")],
      `1 % von ${de(n)} Werten: Wie viele sind das? Rechne dann mit ${de(pct)} %.`,
      `${de(pct)} % von ${de(n)} = ${de(cnt(pct))}.`,
      [W("Prozentrechnung", "Anteil mal Gesamtzahl.", [`${de(pct)} % · ${de(n)} = ${de(cnt(pct))}`])],
    ), `1 % von ${de(n)} Werten ist ${de(n / 100)}. Rechne ${de(pct)} · ${de(n / 100)}.`);
    return { context: ctx.key, steps: [first, second] };
  }
  // Stufe 3
  const medIdx = range(0, k - 1).find((i) => cumOf(p, i + 1) > 50)!;
  const modal = argmax(p), tall = argmax(dens);
  const mistakes: { option: number; message: string; tag?: string; why?: string; rule?: string; next?: string; code?: string }[] = [];
  if (modal !== medIdx) mistakes.push({ option: modal, message: "Das ist die Klasse mit dem größten Anteil, aber nicht die Klasse des Medians.", tag: "größter Anteil", why: "Der Median ist der Wert in der Mitte: Die Anteile davor und danach ergeben jeweils 50 %.", rule: "Median-Klasse: Hier überschreitet die Summe der Anteile 50 %.", next: "Addiere die Anteile von links, bis du 50 % überschreitest.", code: "lesen.median" });
  if (tall !== medIdx && tall !== modal) mistakes.push({ option: tall, message: "Das ist die höchste Säule. Für den Median zählen die Anteile von links.", tag: "höchste Säule", code: "lesen.median" });
  const first = hr(st(
    "Wähle die Klasse, in der der Median liegt.",
    [h, { t: "choice", options: labels, answer: [medIdx], mistakes }],
    `Addiere die Anteile der Klassen von ${labels[0]} an nach rechts. Wo überschreitet die Summe die Hälfte?`,
    `Anteile von links: ${range(1, k).map((j) => de(cumOf(p, j))).join(" %, ")} % – über 50 % ab Klasse ${labels[medIdx]}.`,
    [W("Anteile", "Jede Klasse hat Höhe mal Breite als Anteil.", labels.map((l, i) => `${l}: ${de(p[i])} %`)), W("Aufsummieren", "Von links addieren, bis 50 % überschritten werden.", range(1, k).map((j) => `bis ${de(edges[j])}: ${de(cumOf(p, j))} %`))],
  ), `Die erste Klasse trägt ${de(dens[0])} · ${de(widths[0])} = ${de(p[0])} % bei, die zweite ${de(dens[1])} · ${de(widths[1])} = ${de(p[1])} %.`);
  // Aussagen
  const pool: { text: string; ok: boolean }[] = [];
  for (const j of sample(rng, range(1, k - 1), Math.min(2, k - 1))) {
    pool.push({ text: `Mehr als die Hälfte der Werte liegt unter ${de(edges[j])}.`, ok: cumOf(p, j) > 50 });
    pool.push({ text: `Weniger als ein Viertel der Werte liegt bei ${de(edges[j])} oder darüber.`, ok: 100 - cumOf(p, j) < 25 });
  }
  pool.push({ text: "Die höchste Säule gehört zur Klasse mit den meisten Werten.", ok: modal === tall });
  const [a, b] = sample(rng, range(0, k - 1), 2);
  pool.push({ text: `In der Klasse ${labels[a]} liegen mehr Werte als in der Klasse ${labels[b]}.`, ok: p[a] > p[b] });
  const correct = pool.filter((x) => x.ok).map((x) => x.text), wrong = pool.filter((x) => !x.ok).map((x) => x.text);
  const mc = retry(() => (correct.length >= 1 && wrong.length >= 1 ? multiChoice(rng, correct, wrong, Math.min(4, correct.length + wrong.length)) : null)) as Extract<Content, { t: "choice" }>;
  const second = hr(st(
    "Wähle alle Aussagen, die zum Histogramm passen.",
    [h, mc],
    `Prüfe jede Aussage mit den Anteilen aus dem Bild. Rechne Höhe mal Breite für ${labels[0]} und ${labels[1]}.`,
    `Anteile: ${labels.map((l, i) => `${l}: ${de(p[i])} %`).join(", ")}.`,
    [W("Anteile", "Höhe mal Breite je Klasse.", labels.map((l, i) => `${l}: ${de(p[i])} %`))],
  ), `Die erste Klasse hat den Anteil ${de(dens[0])} · ${de(widths[0])} = ${de(p[0])} %. Rechne die übrigen Anteile genauso und prüfe jede Aussage.`);
  return { context: ctx.key, steps: [first, second] };
});

// klassdat-histogramm-zeichnen ------------------------------------------------

const zeichnen = block("klassdat-histogramm-zeichnen", (level, rng) => {
  const ctx = pick(rng, DATA_CTX);
  const widths = level === 1 ? Array(4).fill(pick(rng, [5, 10])) : level === 2 ? pick(rng, [[5, 5, 10, 10], [10, 10, 5, 5], [5, 10, 10, 5], [10, 5, 5, 10], [5, 5, 5, 10], [10, 10, 10, 5]]) : pick(rng, [[5, 10, 20, 20], [20, 10, 5, 5], [5, 5, 10, 20], [10, 20, 5, 10], [20, 20, 10, 5], [5, 10, 10, 20, 20]]);
  const edges = buildEdges(pick(rng, ctx.starts), widths);
  const k = widths.length;
  const labels = classLabels(edges);
  const p = percentProfile(rng, widths, { minP: 5, maxP: 45, ok: (q) => Math.max(...densities(q, widths)) <= (level === 1 ? 9 : 9) });
  const dens = densities(p, widths);
  const pct = level === 1;
  const dd = pct ? dens : dens.map((v) => r(v / 100));
  const yStep = pct ? 1 : 0.01;
  const yLabel = pct ? `Dichte in % je ${ctx.short}` : undefined;
  const maxD = Math.max(...dd);
  // ausreichend viele Raster-Stufen (Raten lohnt sonst): mindestens 6 Stufen bis yMax; Rastung feiner als die Achsenbeschriftung
  const snap = pct ? 1 : maxD / 0.01 < 6 ? 0.005 : 0.01;
  const { yMax } = yAxisFor(dd, yStep);
  const relH = p.map((v) => (pct ? v : r(v / 100)));
  // Anteil statt Dichte gezeichnet: Säule geht so hoch wie möglich (yMax), gezielter Hinweis
  const naive = relH.map((v) => r(Math.min(v, yMax)));
  const given = (i: number) => (pct ? `${de(p[i])} %` : de(r(p[i] / 100)));
  const drawContent = (fixed?: (number | null)[]): Content => ({
    t: "hist", edges, yMax, yStep, xLabel: ctx.axis, ...(yLabel ? { yLabel } : {}),
    draw: { gap: "hist", answer: dd, snap, naive, ...(fixed ? { fixed } : {}) },
  });
  if (level === 3) {
    const n = pick(rng, [20, 40]);
    const a = p.map((v) => (v * n) / 100);
    return {
      context: ctx.key,
      steps: [hr(st(
        "Zeichne das Histogramm: Zieh jede Säule auf die richtige Höhe.",
        [P(ctx.classed, ` Es wurden ${n} Werte erfasst.`), tbl(["Klasse", "Häufigkeit"], labels.map((l, i) => [l, de(a[i])])), drawContent()],
        `Für ${labels[0]} sind ${de(a[0])} von ${n} Werten angegeben. Welcher Anteil gehört auf eine Einheit zwischen ${de(edges[0])} und ${de(edges[1])}?`,
        labels.map((_l, i) => `${de(a[i])} : ${de(n)} = ${de(r(p[i] / 100))}; : ${de(widths[i])} = ${de(dd[i])}`).join("; "),
        labels.map((l, i) => W(l, `Anteil ${de(a[i])} von ${n}, verteilt auf ${de(widths[i])} Einheiten.`, [`${de(a[i])} : ${n} = ${de(r(p[i] / 100))}`, `${de(r(p[i] / 100))} : ${de(widths[i])} = ${de(dd[i])}`])),
      ), `Für die erste Klasse: ${de(a[0])} : ${de(n)} = ${de(r(p[0] / 100))}. Was kommt auf eine Einheit der Breite ${de(widths[0])}?`)],
    };
  }
  // Schritt 1: Dichten berechnen
  const rows = labels.map((l, i) => [l, given(i), de(widths[i]), gapOf(dd[i], {
    width: 5, unit: pct ? `% je ${ctx.short}` : `je ${ctx.short}`, decimal: pct ? false : true,
    mistakes: [
      mis(pct ? p[i] : r(p[i] / 100), "Das ist die relative Häufigkeit. Die Dichte bezieht sie auf die Breite der Klasse.", { tag: "Dichte = Anteil", why: `${given(i)} verteilt sich auf ${de(widths[i])} Einheiten.`, rule: "Dichte = relative Häufigkeit : Klassenbreite", next: "Teile den Anteil durch die Breite.", code: "dichte.anteil" }),
      mis(r((pct ? p[i] : p[i] / 100) * widths[i]), "Hier wurde multipliziert. Die Dichte erhält man durch Teilen.", { tag: "multipliziert", code: "dichte.mal" }),
    ],
  })]);
  const first = hr(st(
    "Berechne zuerst die Dichte jeder Klasse.",
    [P(ctx.classed), tbl(["Klasse", "Relative Häufigkeit", "Breite", "Dichte"], rows)],
    `Die Klasse ${labels[0]} hat den Anteil ${given(0)} bei ${de(widths[0])} ${ctx.short} Breite. Wie viel Anteil kommt auf eine Einheit?`,
    labels.map((_l, i) => `${given(i).replace(" %", "")} : ${de(widths[i])} = ${de(dd[i])}`).join("; "),
    labels.map((l, i) => W(l, `Anteil ${given(i)} auf ${de(widths[i])} Einheiten.`, [`${pct ? de(p[i]) : de(r(p[i] / 100))} : ${de(widths[i])} = ${de(dd[i])}`])),
  ), `Dichte heißt Anteil pro Einheit: ${given(0).replace(" %", "")} : ${de(widths[0])}. Teile den Anteil durch die Breite, für jede Klasse.`);
  const fixedAt = randInt(rng, 0, k - 1);
  const fixed = level === 1 ? dd.map((v, i) => (i === fixedAt ? v : null)) : undefined;
  const second = st(
    level === 1 ? "Zeichne das Histogramm. Eine Säule steht schon." : "Zeichne das Histogramm: Zieh jede Säule auf die richtige Höhe.",
    [tbl(["Klasse", "Relative Häufigkeit"], labels.map((l, i) => [l, given(i)])), drawContent(fixed)],
    `Prüfe bei der Klasse ${labels[0]}: Höhe mal ${de(widths[0])} ${ctx.short} muss ${given(0)} ergeben.`,
    `Höhen: ${dd.map((v) => de(v)).join("; ")}.`,
    [W("Höhen", "Die Säule einer Klasse ist so hoch wie ihre Dichte.", labels.map((l, i) => `${l}: ${de(dd[i])}`))],
  );
  return { context: ctx.key, steps: [first, second] };
});


// klassdat-darstellung-beurteilen ---------------------------------------------

/** Einfachauswahl mit gemischten Optionen und gezielten Hinweisen auf falsche Optionen */
function pickOne(rng: Rng, items: { text: string; ok?: boolean; msg?: string; tag?: string; why?: string; rule?: string; next?: string; code?: string }[]): Content {
  const order = shuffle(rng, items);
  return {
    t: "choice", options: order.map((i) => i.text), answer: [order.findIndex((i) => i.ok)],
    mistakes: order.flatMap((i, option) => (!i.ok && i.msg ? [{ option, message: i.msg, tag: i.tag, why: i.why, rule: i.rule, next: i.next, code: i.code }] : [])),
  };
}

const localMaxima = (a: number[]) => a.filter((v, i) => (i === 0 || v > a[i - 1]) && (i === a.length - 1 || v > a[i + 1])).length;

/** 8 feine Klassen (Breite 5) mit einer Lücke (Klasse mit fast keinen Werten) */
function gapProfile(rng: Rng): { p: number[]; dip: number } {
  return retry(() => {
    const dip = randInt(rng, 2, 5);
    const p = Array.from({ length: 8 }, (_, i) => (i === dip ? randInt(rng, 1, 2) : randInt(rng, 9, 19)));
    return sum(p) === 100 ? { p, dip } : null;
  });
}

/** 8 feine Klassen mit zwei Gipfeln; nach dem Zusammenfassen je zweier Klassen bleibt ein Gipfel */
function bimodalProfile(rng: Rng): number[] {
  return retry(() => {
    const p = [randInt(rng, 3, 9), randInt(rng, 10, 18), randInt(rng, 22, 30), randInt(rng, 2, 6), randInt(rng, 22, 30), randInt(rng, 10, 18), randInt(rng, 3, 9), randInt(rng, 2, 7)];
    if (sum(p) !== 100) return null;
    const coarse = [0, 1, 2, 3].map((m) => p[2 * m] + p[2 * m + 1]);
    return localMaxima(p) === 2 && localMaxima(coarse) === 1 && p[3] * 2 < Math.min(p[2], p[4]) ? p : null;
  }, 200000);
}

const darstellung = block("klassdat-darstellung-beurteilen", (level, rng) => {
  const ctx = pick(rng, DATA_CTX);
  const start = pick(rng, ctx.starts);
  if (level === 1 || (level === 2 && rng() < 0.5)) {
    const isGap = level === 1;
    const fine = 5;
    let p: number[], dip = -1;
    if (isGap) ({ p, dip } = gapProfile(rng)); else p = bimodalProfile(rng);
    const fineEdges = edgesOf(start, fine, 8), coarseEdges = edgesOf(start, 2 * fine, 4);
    const fineD = p.map((v) => r(v / fine)), coarseD = [0, 1, 2, 3].map((m) => r((p[2 * m] + p[2 * m + 1]) / (2 * fine)));
    const yLabel = `Dichte in % je ${ctx.short}`;
    const axisFrom = fineD;
    const fineC = hist(ctx, fineEdges, fineD, 1, { yLabel }, axisFrom), coarseC = hist(ctx, coarseEdges, coarseD, 1, { yLabel }, axisFrom);
    const veryD = [0, 1].map((m) => r((p[4 * m] + p[4 * m + 1] + p[4 * m + 2] + p[4 * m + 3]) / (4 * fine)));
    const veryC = hist(ctx, edgesOf(start, 4 * fine, 2), veryD, 1, { yLabel }, axisFrom);
    const order = shuffle(rng, [0, 1, 2]);
    const cards = order.map((i) => [fineC, coarseC, veryC][i]);
    const fineIdx = order.indexOf(0);
    const names = ["A", "B", "C"];
    const question = isGap
      ? `Bei welchem Histogramm erkennt man, dass zwischen ${de(fineEdges[dip])} und ${de(fineEdges[dip + 1])} fast keine Werte liegen?`
      : "Bei welchem Histogramm erkennt man, dass sich die Werte in zwei Gruppen häufen?";
    const first = st(
      question,
      [P(ctx.classed, " Dieselben Daten sind mit drei verschiedenen Klassenbreiten dargestellt."), { t: "choice", options: names, answer: [fineIdx], cards, mistakes: [0, 1, 2].filter((o) => o !== fineIdx).map((option) => ({
        option, message: isGap ? "Hier ist die Klasse so breit, dass die schmale Lücke in einer Säule untergeht." : "Hier sind die Klassen so breit, dass beide Häufungen in den Säulen verschmelzen.",
        tag: "zu breite Klassen", why: "Breite Klassen fassen viele Werte zusammen. Wie sie sich innerhalb einer Klasse verteilen, sieht man nicht mehr.", rule: "Je breiter die Klassen, desto mehr Einzelheiten gehen verloren.", next: "Vergleiche die Klassenbreiten der Bilder.", code: "darst.breit",
      })) }],
      isGap ? `Die Lücke liegt zwischen ${de(fineEdges[dip])} und ${de(fineEdges[dip + 1])}. Welches Bild zeigt eine Säule genau für diesen Bereich?` : `Die Häufungen liegen zwischen ${de(fineEdges[0])} und ${de(fineEdges[fineEdges.length - 1])}. Welches Bild lässt die Senke dazwischen stehen?`,
      `Das Histogramm ${names[fineIdx]} hat schmalere Klassen (Breite ${fine}) und zeigt deshalb mehr Einzelheiten.`,
      [
        W("Klassenbreiten vergleichen", "Alle drei Histogramme zeigen dieselben Daten. Sie unterscheiden sich nur darin, wie breit die Klassen sind.", [`${names[order.indexOf(0)]}: Klassenbreite ${fine}`, `${names[order.indexOf(1)]}: Klassenbreite ${2 * fine}`, `${names[order.indexOf(2)]}: Klassenbreite ${4 * fine}`]),
        W(isGap ? "Lücke finden" : "Häufungen finden", isGap ? `Die Lücke liegt zwischen ${de(fineEdges[dip])} und ${de(fineEdges[dip + 1])} und ist nur ${fine} breit. Sie fällt nur auf, wenn eine Klasse genau diesen Bereich allein abdeckt. Bei breiteren Klassen steckt sie in einer Säule mit ihren Nachbarn und geht unter.` : `Zwei Häufungen erkennt man nur, wenn zwischen ihnen eine niedrigere Säule steht. Bei breiten Klassen werden die beiden hohen Bereiche mit der Senke dazwischen zu einer Säule zusammengefasst.`),
        W("Ergebnis", `Am feinsten ist Histogramm ${names[fineIdx]} (Breite ${fine}). Nur dort ist ${isGap ? "die Lücke" : "die Zweigipfligkeit"} zu erkennen.`),
      ],
    );
    const second = st(
      "Wähle die richtige Aussage.",
      [pickOne(rng, [
        { text: pick(rng, ["Bei breiten Klassen sieht man nicht mehr, wie sich die Werte innerhalb einer Klasse verteilen.", "Je breiter die Klassen, desto weniger Einzelheiten der Verteilung sind zu sehen.", "Breite Klassen verdecken, wo innerhalb einer Klasse die Werte häufen oder fehlen."]), ok: true },
        ...sample(rng, [
          { text: "Bei breiten Klassen ändert sich die Gesamtzahl der Werte.", msg: "Die Gesamtzahl bleibt gleich: Es sind dieselben Daten, nur anders zusammengefasst.", tag: "Gesamtzahl" },
          { text: "Bei breiten Klassen ist der Anteil jeder Klasse falsch.", msg: "Die Anteile der breiten Klassen stimmen, sie fassen nur mehrere schmale Klassen zusammen.", tag: "Anteile" },
          { text: "Bei schmalen Klassen fehlen einzelne Werte.", msg: "Es fehlt kein Wert: Jeder Wert liegt in genau einer Klasse.", tag: "fehlende Werte" },
          { text: "Schmale Klassen verändern den Mittelwert der Daten.", msg: "Die Daten bleiben dieselben, nur die Darstellung ändert sich.", tag: "Mittelwert" },
          { text: "Breite Klassen machen die Säulen immer niedriger.", msg: "Die Dichte gleicht die Breite aus: Die Flächen bleiben die Anteile.", tag: "Säulenhöhe" },
        ], 3),
      ])],
      `Was bleibt gleich, wenn zwei benachbarte Klassen zu einer Säule werden, und was ändert sich?`,
      "In einer breiten Klasse verschwinden die Unterschiede zwischen den zusammengefassten schmalen Klassen.",
      [
        W("Klassen zusammenfassen", "Fasst man zwei schmale Klassen zu einer breiten zusammen, werden ihre Anteile addiert. Die Daten selbst ändern sich nicht.", [`${de(p[0])} % + ${de(p[1])} % = ${de(p[0] + p[1])} %`, "Gesamtzahl und Anteile bleiben richtig"]),
        W("Was verloren geht", "Aus der breiten Säule kann man nicht mehr ablesen, wie sich die Werte innerhalb der Klasse verteilen: ob sie sich am Rand häufen, in der Mitte oder ob irgendwo eine Lücke ist."),
        W("Aussage wählen", "Richtig ist deshalb die Aussage, dass bei breiten Klassen Einzelheiten der Verteilung innerhalb einer Klasse verloren gehen. Aussagen über veränderte Gesamtzahl, falsche Anteile oder fehlende Werte stimmen nicht."),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  if (level === 2) {
    // breite Randklasse: Höhe = Anteil (falsch) gegen Höhe = Dichte
    const widths = pick(rng, [[5, 5, 10, 20], [20, 10, 5, 5], [5, 10, 10, 20], [20, 10, 10, 5]]);
    const wideIdx = widths.indexOf(20);
    const edges = buildEdges(start, widths);
    const labels = classLabels(edges);
    const p = percentProfile(rng, widths, { minP: 5, maxP: 45, ok: (q) => q[wideIdx] >= 20 && q.indexOf(Math.max(...q)) !== wideIdx && densities(q, widths).indexOf(Math.max(...densities(q, widths))) !== wideIdx && Math.max(...densities(q, widths)) <= 9 });
    const dens = densities(p, widths);
    const share = hist(ctx, edges, p, 10, { yLabel: "Anteil je Klasse in %" });
    const share2 = hist(ctx, edges, p.map((v) => r(v / 100)), 0.1, { yLabel: "Relative Häufigkeit je Klasse" });
    const dense = hist(ctx, edges, dens, 1, { yLabel: `Dichte in % je ${ctx.short}` });
    const order = shuffle(rng, [0, 1, 2]);
    const cards = order.map((i) => [share, dense, share2][i]);
    const histIdx = order.indexOf(1), shareName = ["A", "B", "C"][order.indexOf(0)];
    const first = st(
      "Bei welchem Diagramm ist die Fläche der Säulen ein Maß für den Anteil? Wähle es aus.",
      [P(ctx.classed, " Dieselben Daten sind auf drei Arten dargestellt."), { t: "choice", options: ["A", "B", "C"], answer: [histIdx], cards, mistakes: [0, 1, 2].filter((o) => o !== histIdx).map((option) => ({
        option, message: "Hier ist die Höhe der Anteil. Bei verschieden breiten Klassen sagt dann die Fläche nichts über den Anteil aus.", tag: "Höhe = Anteil",
        why: "Wenn Säulen verschieden breit sind, muss die Höhe der Anteil pro Einheit sein, damit die Fläche den Anteil zeigt.", rule: "Histogramm: Höhe = Dichte, Fläche = Anteil", next: "Prüfe, welche Höhenachse die Dichte zeigt.", code: "darst.hoehe",
      })) }],
      `Die Klassen sind ${widths.map(de).join(", ")} breit. Welche Höhenachse lässt Höhe mal Breite den Anteil ergeben?`,
      `Nur ein Histogramm (Höhe = Dichte) zeigt die Anteile als Flächen. Das ist Diagramm ${["A", "B", "C"][histIdx]}.`,
      [
        W("Anforderung", "Die Fläche einer Säule ist Höhe mal Breite. Sie soll den Anteil der Klasse zeigen. Bei verschieden breiten Klassen geht das nur, wenn die Höhe der Anteil pro Einheit ist, also die Dichte."),
        W("Achsen prüfen", "Sieh dir an, was die senkrechte Achse jedes Diagramms misst.", [`${["A", "B", "C"][order.indexOf(0)]}: Anteil je Klasse in % (Höhe = Anteil)`, `${["A", "B", "C"][order.indexOf(1)]}: Dichte in % je ${ctx.short} (Höhe = Dichte)`, `${["A", "B", "C"][order.indexOf(2)]}: relative Häufigkeit je Klasse (Höhe = Anteil)`]),
        W("Ergebnis", `Nur im Diagramm ${["A", "B", "C"][histIdx]} ist die Höhe die Dichte. Dort zeigt die Fläche der Säule den Anteil.`),
      ],
    );
    const second = st(
      `Wähle die richtige Begründung: Warum wirkt die Klasse ${labels[wideIdx]} in Diagramm ${shareName} zu wichtig?`,
      [pickOne(rng, [
        { text: pick(rng, ["Die Säule ist breit und wirkt deshalb durch ihre Fläche größer, als ihr Anteil ist.", "Breite Säulen haben bei gleicher Höhe mehr Fläche und wirken wichtiger, als sie sind."]), ok: true },
        ...sample(rng, [
          { text: "Die Klasse enthält die meisten Werte.", msg: `Die Klasse hat nur ${de(p[wideIdx])} % der Werte, andere Klassen haben mehr.`, tag: "meiste Werte" },
          { text: "Die Säule wurde zu hoch gezeichnet.", msg: "Die Höhe stimmt: Sie zeigt den Anteil der Klasse. Das Problem ist die Breite.", tag: "zu hoch" },
          { text: "Die Klasse hat die größte Dichte.", msg: "Die Dichte dieser Klasse ist die kleinste: Der Anteil verteilt sich auf eine große Breite.", tag: "Dichte" },
          { text: "Die Achse ist falsch beschriftet.", msg: "Die Achse ist in Ordnung. Entscheidend ist, dass Höhe und Breite zusammen die Wirkung ergeben.", tag: "Achse" },
        ], 3),
      ])],
      `Die Klasse ${labels[wideIdx]} reicht von ${de(edges[wideIdx])} bis ${de(edges[wideIdx + 1])}. Wie wirkt ihre Fläche neben einer schmalen Säule?`,
      "Das Auge vergleicht Flächen. Breite Säulen wirken größer, obwohl ihr Anteil gleich geblieben ist.",
      [
        W("Wie das Auge urteilt", "Das Auge beurteilt die Größe einer Säule nach ihrer Fläche, nicht nur nach der Höhe."),
        W("Breite Klasse", `Die Klasse ${labels[wideIdx]} ist ${de(widths[wideIdx])} breit und hat den Anteil ${de(p[wideIdx])} %. Ist die Höhe der Anteil, ist die Säule ${de(widths[wideIdx])} breit und ${de(p[wideIdx])} hoch.`, [`scheinbare Fläche (Höhe · Breite): ${de(p[wideIdx])} · ${de(widths[wideIdx])} = ${de(p[wideIdx] * widths[wideIdx])}`, `bei Breite 5 wäre sie: ${de(p[wideIdx])} · 5 = ${de(p[wideIdx] * 5)}`]),
        W("Ergebnis", `Die breite Säule wirkt viel größer, als ihr Anteil es rechtfertigt. Dieselbe Höhe bei breiterer Klasse ergibt mehr Fläche.`),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  // Stufe 3: Klassengrenzen verschoben
  const c10 = ctxWith(rng, [10]);
  const cx = c10.ctx, e0 = pick(rng, cx.starts);
  const k = 4;
  const edgesA = edgesOf(e0, 10, k), edgesB = edgesOf(e0 + 5, 10, k);
  const lo = e0 + 5, hi = e0 + 10 * k - 1;
  const n = randInt(rng, 22, 28);
  const target = randInt(rng, 0, k - 2);
  const made = retry(() => {
    const c = edgesB[target] + randInt(rng, 2, 8);
    const values = Array.from({ length: n }, () => Math.min(hi, Math.max(lo, Math.round(c + (rng() + rng() - 1) * 12))));
    const ca = countsOf(edgesA, values.map((v) => Math.min(Math.max(v, e0), e0 + 10 * k - 1))), cb = countsOf(edgesB, values);
    const ua = uniqueMax(ca), ub = uniqueMax(cb);
    return ua && ub && argmax(cb) === target && argmax(ca) !== argmax(cb) ? { values, ca, cb } : null;
  });
  const { values, ca, cb } = made;
  const labelsB = classLabels(edgesB);
  const j = randInt(rng, 0, k - 1);
  const yS = Math.max(...ca, ...cb) > 10 ? 2 : 1;
  const histA = hist(cx, edgesA, ca, yS, { yLabel: "Häufigkeit" }, [...ca, ...cb]);
  const intro: Content[] = [P(cx.list(n)), P(listText(values)), histA];
  const newVals = values.filter((v) => v >= edgesB[j] && v < edgesB[j + 1]).sort((a, b) => a - b);
  const first = st(
    `Die Klassen werden um 5 nach rechts verschoben. Wie viele Werte liegen jetzt in der Klasse ${labelsB[j]}?`,
    [...intro, P(`Anzahl in ${labelsB[j]}: `, gapOf(cb[j], { decimal: false, width: 3, mistakes: [mis(ca[j], "Das ist die Anzahl in der alten Klasse. Zähle mit den neuen Grenzen noch einmal.", { tag: "alte Klasse", why: "Mit neuen Klassengrenzen wandern einzelne Werte in die Nachbarklasse.", rule: "Bei neuen Grenzen muss man neu zählen.", next: `Suche alle Werte von ${de(edgesB[j])} bis ${de(edgesB[j + 1] - 1)}.`, code: "darst.verschoben" })] })) ],
    `Zähle in der Liste alle Werte von ${de(edgesB[j])} bis ${de(edgesB[j + 1] - 1)}.`,
    `Werte von ${de(edgesB[j])} bis ${de(edgesB[j + 1] - 1)}: ${cb[j]}.`,
    [W("Neu zählen", `Klasse ${labelsB[j]}.`, [`${values.filter((v) => v >= edgesB[j] && v < edgesB[j + 1]).sort((a, b) => a - b).map(de).join("; ")} → ${cb[j]}`])],
  );
  if (newVals.length) first.hintRetry = `Streiche zuerst alle Werte unter ${de(edgesB[j])}. Von den übrigen zählst du nur die bis unter ${de(edgesB[j + 1])}.`;
  const top = argmax(cb), oldTop = argmax(ca);
  const second = st(
    "Wähle die Klasse, in der nach der Verschiebung die höchste Säule steht.",
    [P("Neue Klassen, alle um 5 verschoben:"), tbl(["Klasse", "Häufigkeit"], labelsB.map((l, i) => [l, de(cb[i])])), { t: "choice", options: labelsB, answer: [top], mistakes: oldTop !== top ? [{ option: oldTop, message: "Das ist die Stelle der höchsten Säule im ersten Histogramm. Die neue Verteilung sieht anders aus.", tag: "altes Bild", code: "darst.verschoben" }] : undefined }],
    `Die Tabelle zeigt die neuen Häufigkeiten. Wo steht die größte Zahl bei den Klassen ab ${de(edgesB[0])}?`,
    `Die höchste Säule gehört jetzt zu ${labelsB[top]} (${cb[top]} Werte).`,
    [
      W("Neue Häufigkeiten ablesen", "Die Tabelle zeigt, wie viele Werte nach der Verschiebung in jeder Klasse liegen. Die höchste Säule gehört zur größten Häufigkeit.", labelsB.map((l, i) => `${l}: ${cb[i]}`)),
      W("Größte Häufigkeit", `Die größte Zahl steht bei ${labelsB[top]}: ${cb[top]} Werte.${oldTop !== top ? ` Im ersten Histogramm war die höchste Säule an einer anderen Stelle – die Verschiebung der Grenzen verändert das Bild.` : ""}`),
      W("Ergebnis", `Die höchste Säule steht bei ${labelsB[top]}.`),
    ],
  );
  return { context: cx.key, steps: [first, second] };
});


// klassdat-mittel-naeherung ---------------------------------------------------

/** Zusammensetzungen a (Summe n, k Teile) mit Nenner-freien Ergebnissen, siehe streuung-naeherung */
const comboCache = new Map<string, number[][]>();
function compositions(n: number, k: number, min: number): number[][] {
  const key = `${n}/${k}/${min}`;
  const cached = comboCache.get(key);
  if (cached) return cached;
  const out: number[][] = [];
  const rec = (i: number, left: number, acc: number[]) => {
    if (i === k - 1) { if (left >= min) out.push([...acc, left]); return; }
    for (let a = min; a <= left - min * (k - 1 - i); a++) rec(i + 1, left - a, [...acc, a]);
  };
  rec(0, n, []);
  comboCache.set(key, out);
  return out;
}
const isSquare = (d: number) => { const s = Math.round(Math.sqrt(d)); return s * s === d; };

const mittel = block("klassdat-mittel-naeherung", (level, rng) => {
  if (level === 3) {
    const ctx = pick(rng, DATA_CTX);
    const edges = pick(rng, ctx.uneven);
    const k = edges.length - 1;
    const n = pick(rng, [40, 50]);
    const mids = range(0, k - 1).map((i) => classMid(edges, i));
    const made = retry(() => {
      const counts = humpCounts(rng, k, n, 3);
      const values = valuesFor(rng, edges, counts, 0);
      const M = sum(counts.map((a, i) => a * mids[i])) / n;
      const M1 = r(Math.round(M * 10) / 10);
      if (Math.abs(Math.abs(M * 10 - Math.floor(M * 10)) - 0.5) < 1e-7) return null;
      const lowM = sum(counts.map((a, i) => a * edges[i])) / n, plainM = sum(mids) / k;
      if (Math.abs(lowM - M) < 1 || Math.abs(plainM - M) < 1) return null;
      const E = sum(values) / n, E1 = r(Math.round(E * 10) / 10);
      const diff = r(Math.abs(M1 - E1));
      return diff >= 0.1 && diff <= 5 ? { counts, values, M, M1, E1, diff } : null;
    });
    const { counts, values, M, M1, E1, diff } = made;
    const labels = classLabels(edges);
    const low = sum(counts.map((a, i) => a * edges[i])) / n, plain = sum(mids) / k;
    const first = hr(st(
      "Bestimme die Mitte jeder Klasse.",
      [P(ctx.classed, ` Es wurden ${n} Werte erfasst.`), P(listText(values)), tbl(["Klasse", "Mitte", "Häufigkeit"], labels.map((l, i) => [l, gapOf(mids[i], { width: 5, unit: ctx.short, mistakes: [mis(edges[i], "Das ist die Untergrenze der Klasse, nicht ihre Mitte.", { tag: "Untergrenze", code: "mittel.unten" }), mis(edges[i + 1], "Das ist die Obergrenze der Klasse, nicht ihre Mitte.", { tag: "Obergrenze" })] }), de(counts[i])]))],
      `Die Klasse ${labels[0]} reicht von ${de(edges[0])} bis ${de(edges[1])}. Welche Zahl liegt genau dazwischen?`,
      labels.map((l, i) => `${l}: ${de(mids[i])}`).join(" · "),
      [W("Mitte", "Mittel aus Unter- und Obergrenze.", labels.map((_l, i) => `(${de(edges[i])} + ${de(edges[i + 1])}) : 2 = ${de(mids[i])}`))],
    ), `Die erste Klasse reicht von ${de(edges[0])} bis ${de(edges[1])}. Rechne (${de(edges[0])} + ${de(edges[1])}) : 2.`);
    const second = hr(st(
      "Berechne den Mittelwert aus den Klassenmitten, gerundet auf Zehntel.",
      [tbl(["Klasse", "Mitte", "Häufigkeit"], labels.map((l, i) => [l, de(mids[i]), de(counts[i])])),
        P("Näherung für den Mittelwert: ", gapOf(M, { decimal: true, width: 5, round: 1, unit: ctx.short, mistakes: [
          mis(r(Math.round(low * 10) / 10), "Hier wurden die Klassenuntergrenzen statt der Klassenmitten verwendet.", { tag: "Untergrenzen", why: "Die Klassenmitte steht für alle Werte der Klasse. Die Untergrenze liegt systematisch zu niedrig.", rule: "Mittelwert ≈ (Mitte · Häufigkeit) zusammen : n", next: "Nimm für jede Klasse die Mitte.", code: "mittel.unten" }),
          mis(r(Math.round(plain * 10) / 10), "Hier wurden die Klassenmitten ohne ihre Häufigkeiten gemittelt.", { tag: "ungewichtet", why: "Klassen mit mehr Werten zählen stärker.", rule: "Jede Mitte zählt so oft, wie Werte in der Klasse liegen.", next: "Multipliziere jede Mitte mit ihrer Häufigkeit.", code: "mittel.ungewichtet" }),
        ] }))],
      `Die Klasse ${labels[0]} zählt ${de(counts[0])} Werte, ihre Mitte ist ${de(mids[0])}. Wie oft geht diese Mitte in die Summe ein?`,
      `(${labels.map((_l, i) => `${de(mids[i])} · ${de(counts[i])}`).join(" + ")}) : ${n} = ${de(r(M))}${r(M) === M1 ? "" : ` ≈ ${de(M1)}`}.`,
      [W("Produkte", "Mitte mal Häufigkeit.", labels.map((_l, i) => `${de(mids[i])} · ${de(counts[i])} = ${de(r(mids[i] * counts[i]))}`)), W("Mittelwert", "Summe durch n, dann auf Zehntel runden.", [`${de(r(sum(counts.map((a, i) => a * mids[i]))))} : ${n} = ${de(r(M))}${r(M) === M1 ? "" : ` ≈ ${de(M1)}`}`])],
    ), (() => {
      for (const i of range(0, k - 1)) {
        const prod = r(mids[i] * counts[i]);
        if (r(prod) !== r(M) && !sameDigits(de(prod), de(M)) && !sameDigits(de(prod), de(M1))) return `Die Klasse ${labels[i]}: ${de(mids[i])} · ${de(counts[i])} = ${de(prod)}. Rechne so die Produkte der übrigen Klassen aus.`;
      }
      return `Multipliziere jede Mitte mit ihrer Häufigkeit. Beginne mit der ersten Klasse.`;
    })());
    const third = st(
      "Vergleiche mit dem Mittelwert der Urliste. Wie groß ist die Abweichung, und woher kommt sie?",
      [P(`Aus der abgebildeten Urliste ergibt sich der Mittelwert ${de(E1)}. Näherungswert aus den Klassen: ${de(M1)}.`), P("Abweichung: ", gapOf(diff, { decimal: true, width: 4, mistakes: [] })),
        pickOne(rng, [
          { text: "Bei der Näherung wird jeder Wert durch die Mitte seiner Klasse ersetzt.", ok: true },
          { text: "Die Näherung teilt durch die Anzahl der Klassen.", msg: `Es wird durch n = ${n} geteilt.`, tag: "falscher Nenner", why: "Die Anzahl der Klassen steckt nicht im Nenner." },
          { text: "Die Abweichung entsteht durch einen Ablesefehler in der Urliste.", msg: "Die Urliste ist vollständig abgebildet.", tag: "Ablesefehler", why: "Die Näherung kennt die genauen Werte innerhalb der Klassen nicht." },
          { text: "Die Klassenmitten wurden nicht mit ihrer Häufigkeit gewichtet.", msg: "Jede Mitte zählt mit ihrer Häufigkeit.", tag: "ungewichtet", why: "Die Gewichtung ist vollständig; die Abweichung kommt vom Ersetzen der Werte." },
        ])],
      `Der genaue Mittelwert ${de(E1)} und der Näherungswert stehen schon da. Woher kommt ihr Unterschied?`,
      `Die Näherung ersetzt jeden Wert durch die Mitte seiner Klasse; deshalb weichen die Mittelwerte um ${de(diff)} ab.`,
      [W("Näherung", "Jeder Wert zählt als Mitte seiner Klasse.", labels.map((_l, i) => `${de(counts[i])} Werte zählen als ${de(mids[i])}`)), W("Abweichung", `|${de(M1)} − ${de(E1)}| = ${de(diff)}.`)],
    );
    return { context: ctx.key, steps: [first, second, third] };
  }
  const { ctx, w } = ctxWith(rng, [10, 20]);
  const e0 = pick(rng, ctx.starts);
  const k = level === 1 ? 3 : 4;
  const edges = edgesOf(e0, w, k);
  const labels = classLabels(edges);
  const mids = range(0, k - 1).map((i) => classMid(edges, i));
  const midGaps = (heads: string[], cells: (i: number) => Inline[]) => tbl(heads, labels.map((l, i) => [l, gapOf(mids[i], { width: 4, unit: ctx.short, mistakes: [mis(edges[i], "Das ist die Untergrenze der Klasse, nicht ihre Mitte.", { tag: "Untergrenze", why: "Die Mitte liegt genau zwischen Unter- und Obergrenze.", rule: "Klassenmitte = (Untergrenze + Obergrenze) : 2", next: `Nimm den Wert zwischen ${de(edges[i])} und ${de(edges[i + 1])}.`, code: "mittel.unten" }), mis(w, "Das ist die Breite der Klasse, nicht ihre Mitte.", { tag: "Breite" })] }), ...cells(i)]));
  if (level === 1) {
    const counts = retry(() => { const a = humpCounts(rng, 3, 20, 3); return sum(a.map((x, i) => x * mids[i])) % 20 === 0 ? a : null; });
    const prods = counts.map((a, i) => a * mids[i]);
    const S = sum(prods), M = S / 20;
    const first = hr(st(
      "Bestimme die Mitte jeder Klasse.",
      [P(ctx.classed, " Es wurden 20 Werte erfasst."), midGaps(["Klasse", "Mitte", "Häufigkeit"], (i) => [de(counts[i])])],
      `Die Klasse ${labels[0]} reicht von ${de(edges[0])} bis ${de(edges[1])}. Welche Zahl liegt genau dazwischen?`,
      labels.map((l, i) => `${l}: ${de(mids[i])}`).join(" · "),
      [W("Mitte", "Untergrenze plus halbe Breite.", labels.map((_l, i) => `${de(edges[i])} + ${de(w / 2)} = ${de(mids[i])}`))],
    ), `Die erste Klasse reicht von ${de(edges[0])} bis ${de(edges[1])}. Rechne (${de(edges[0])} + ${de(edges[1])}) : 2.`);
    const second = hr(st(
      "Berechne für jede Klasse: Mitte mal Häufigkeit.",
      [tbl(["Klasse", "Mitte", "Häufigkeit", "Mitte · Häufigkeit"], labels.map((l, i) => [l, de(mids[i]), de(counts[i]), gapOf(prods[i], { width: 5, mistakes: [mis(mids[i], "Das ist nur die Mitte. Sie zählt so oft, wie Werte in der Klasse liegen.", { tag: "nicht gewichtet", code: "mittel.ungewichtet" })] })]))],
      `Die Klasse ${labels[0]} hat ${de(counts[0])} Werte. Wie oft zählst du ihre Mitte ${de(mids[0])}?`,
      labels.map((_l, i) => `${de(mids[i])} · ${de(counts[i])} = ${de(prods[i])}`).join("; "),
      [W("Produkte", "Die Mitte mal die Zahl der Werte in der Klasse.", labels.map((_l, i) => `${de(mids[i])} · ${de(counts[i])} = ${de(prods[i])}`))],
    ), `Die erste Mitte ist ${de(mids[0])}, die Klasse zählt ${de(counts[0])} Werte. Rechne ${de(mids[0])} · ${de(counts[0])}.`);
    const third = hr(st(
      "Berechne den Näherungswert für den Mittelwert.",
      [tbl(["Klasse", "Mitte · Häufigkeit"], labels.map((l, i) => [l, de(prods[i])])), P("Mittelwert ≈ ", gapOf(M, { width: 4, unit: ctx.short, mistakes: [
        mis(r(sum(mids) / 3), "Hier wurden die Mitten ohne ihre Häufigkeiten gemittelt.", { tag: "ungewichtet", why: "Klassen mit mehr Werten zählen stärker.", rule: "Mittelwert = Summe (Mitte · Häufigkeit) : n", next: "Teile die Summe der Produkte durch die Anzahl der Werte.", code: "mittel.ungewichtet" }),
        mis(r(S / 3), "Es wurde durch die Anzahl der Klassen geteilt. Teile durch die Anzahl der Werte (n = 20).", { tag: "durch Klassenzahl", code: "mittel.k" }),
      ] }))],
      `Für die Klasse ${labels[0]} steht das Produkt in der Tabelle. Durch welche Zahl teilst du die Summe?`,
      `(${prods.map(de).join(" + ")}) : 20 = ${de(S)} : 20 = ${de(M)}.`,
      [W("Summe", "Alle Produkte addieren.", [`${prods.map(de).join(" + ")} = ${de(S)}`]), W("Teilen", "Durch n = 20 teilen.", [`${de(S)} : 20 = ${de(M)}`])],
    ), `Addiere zuerst die Produkte: ${prods.map(de).join(" + ")} = ${de(S)}. Durch welche Zahl teilst du diese Summe?`);
    return { context: ctx.key, steps: [first, second, third] };
  }
  // Stufe 2: relative Häufigkeiten
  const p = percentProfile(rng, Array(k).fill(w), { stepOf: () => 5, minP: 10, maxP: 40 });
  const h = p.map((v) => r(v / 100));
  const prods = h.map((v, i) => r(v * mids[i]));
  const M = r(sum(prods));
  const first = hr(st(
    "Bestimme die Mitte jeder Klasse.",
    [P(ctx.classed), midGaps(["Klasse", "Mitte", "Relative Häufigkeit"], (i) => [de(h[i])])],
    `Die Klasse ${labels[0]} reicht von ${de(edges[0])} bis ${de(edges[1])}. Welche Zahl liegt genau dazwischen?`,
    labels.map((l, i) => `${l}: ${de(mids[i])}`).join(" · "),
    [W("Mitte", "Untergrenze plus halbe Breite.", labels.map((_l, i) => `${de(edges[i])} + ${de(w / 2)} = ${de(mids[i])}`))],
  ), `Die erste Klasse reicht von ${de(edges[0])} bis ${de(edges[1])}. Rechne (${de(edges[0])} + ${de(edges[1])}) : 2.`);
  const second = hr(st(
    "Berechne für jede Klasse: Mitte mal relative Häufigkeit.",
    [tbl(["Klasse", "Mitte", "Relative Häufigkeit", "Mitte · rel. Häufigkeit"], labels.map((l, i) => [l, de(mids[i]), de(h[i]), gapOf(prods[i], { width: 6, decimal: true, mistakes: [mis(mids[i], "Das ist nur die Mitte. Sie wird mit der relativen Häufigkeit gewichtet.", { tag: "nicht gewichtet", code: "mittel.ungewichtet" })] })]))],
    `Die Klasse ${labels[0]} hat den Anteil ${de(h[0])}. Wie oft geht ihre Mitte ${de(mids[0])} in die Summe ein?`,
    labels.map((_l, i) => `${de(mids[i])} · ${de(h[i])} = ${de(prods[i])}`).join("; "),
    [W("Produkte", "Mitte mal Anteil.", labels.map((_l, i) => `${de(mids[i])} · ${de(h[i])} = ${de(prods[i])}`))],
  ), `Die erste Mitte ist ${de(mids[0])}, ihr Anteil ist ${de(h[0])}. Rechne ${de(mids[0])} · ${de(h[0])}.`);
  const third = hr(st(
    "Berechne den Näherungswert für den Mittelwert.",
    [tbl(["Klasse", "Mitte · rel. Häufigkeit"], labels.map((l, i) => [l, de(prods[i])])), P("Mittelwert ≈ ", gapOf(M, { decimal: true, width: 6, unit: ctx.short, mistakes: [mis(r(sum(mids) / k), "Hier wurden die Mitten ohne Gewichte gemittelt.", { tag: "ungewichtet", why: "Klassen mit größerem Anteil zählen stärker.", rule: "Mittelwert = Summe (Mitte · relative Häufigkeit)", next: "Addiere die Produkte. Durch n musst du nicht mehr teilen.", code: "mittel.ungewichtet" }), mis(r(M / k), "Es wurde zusätzlich durch die Klassenzahl geteilt. Die relativen Häufigkeiten enthalten n schon.", { tag: "zu viel geteilt" })] }))],
    `Für die Klasse ${labels[0]} ist das Produkt schon berechnet. Warum genügt am Ende die Summe der Produkte?`,
    `${prods.map(de).join(" + ")} = ${de(M)}.`,
    [W("Summe", "Bei relativen Häufigkeiten reicht die Summe der Produkte.", [`${prods.map(de).join(" + ")} = ${de(M)}`])],
  ), (() => {
    for (const [i, j] of [[0, 1], [1, 2], [0, 2], [1, 3]] as [number, number][]) {
      const pairTotal = r(prods[i] + prods[j]);
      if (pairTotal !== r(M)) return `Addiere zuerst ${de(prods[i])} + ${de(prods[j])} = ${de(pairTotal)}. Nimm dann die weiteren Produkte dazu.`;
    }
    return "Addiere die 4 Produkte der Tabelle. Durch n musst du nicht mehr teilen.";
  })());
  return { context: ctx.key, steps: [first, second, third] };
});


// klassdat-streuung-naeherung -------------------------------------------------

const streuung = block("klassdat-streuung-naeherung", (level, rng) => {
  const { ctx, w } = ctxWith(rng, [10, 20]);
  const e0 = pick(rng, ctx.starts);
  const unit = ctx.short;
  if (level <= 2) {
    const k = level === 1 ? 3 : 4, n = 20;
    const a = retry(() => {
      const c = pick(rng, compositions(n, k, 2));
      const s1 = sum(c.map((x, i) => i * x)), s2 = sum(c.map((x, i) => i * i * x));
      const D = n * s2 - s1 * s1;
      const s = (w * Math.sqrt(D)) / n;
      return isSquare(D) && Math.abs(s * 2 - Math.round(s * 2)) < 1e-9 && (w * s1) % n === 0 && Math.max(...c) <= (k === 3 ? 12 : 10) ? c : null;
    }, 200000);
    const edges = edgesOf(e0, w, k), labels = classLabels(edges);
    const mids = range(0, k - 1).map((i) => classMid(edges, i));
    const xbar = sum(a.map((x, i) => x * mids[i])) / n;
    const dev = mids.map((m) => m - xbar);
    const h = a.map((x) => r(x / n));
    const terms = a.map((x, i) => (level === 1 ? r(x * dev[i] ** 2) : r((x / n) * dev[i] ** 2)));
    const total = r(sum(terms));
    const V = level === 1 ? r(total / n) : total;
    const s = r(Math.sqrt(V));
    const wNum = level === 1 ? a : h;
    const weights = (i: number) => de(wNum[i]);
    const head = level === 1 ? ["Klasse", "Mitte", "Häufigkeit"] : ["Klasse", "Mitte", "Relative Häufigkeit"];
    const meanMis = mis(r(sum(mids) / k), "Hier wurden die Mitten ohne ihre Gewichte gemittelt.", { tag: "ungewichtet", why: "Klassen mit mehr Werten zählen stärker.", rule: level === 1 ? "x̄ = Summe (Mitte · Häufigkeit) : n" : "x̄ = Summe (Mitte · relative Häufigkeit)", next: "Gewichte jede Mitte mit ihrer Häufigkeit.", code: "streu.ungewichtet" });
    // Teilsumme so zeigen, dass sie nicht zufällig schon der gesuchte Mittelwert ist
    const pairRetry = (() => {
      const phrases = ["Die ersten beiden Klassen", "Die zweite und dritte Klasse", "Die erste und dritte Klasse"];
      for (const [n0, [i, j]] of ([[0, 1], [1, 2], [0, 2]] as [number, number][]).entries()) {
        const left = r(mids[i] * wNum[i]), right = r(mids[j] * wNum[j]), totalPair = r(left + right);
        if (left !== xbar && right !== xbar && totalPair !== xbar && !sameDigits(de(left), de(xbar)) && !sameDigits(de(right), de(xbar)) && !sameDigits(de(totalPair), de(xbar))) return `${phrases[n0]}: ${de(left)} + ${de(right)} = ${de(totalPair)}. `;
      }
      return "";
    })();
    const first = hr(
      st(
        "Bestimme den Mittelwert aus den Klassenmitten.",
        [P(ctx.classed, level === 1 ? ` Es wurden ${n} Werte erfasst.` : ""), tbl(head, labels.map((l, i) => [l, de(mids[i]), weights(i)])), P("Mittelwert x̄ ≈ ", gapOf(xbar, { width: 5, unit, mistakes: [meanMis] }))],
        level === 1 ? `Die Klasse ${labels[0]} hat ${de(a[0])} Werte. Wie oft geht sie in die Summe ein?` : `Die Klasse ${labels[0]} hat den Anteil ${de(h[0])}. Wie oft geht sie in die Summe ein?`,
        level === 1 ? `(${mids.map((m, i) => `${de(m)} · ${de(a[i])}`).join(" + ")}) : ${n} = ${de(xbar)}.` : `${mids.map((m, i) => `${de(m)} · ${de(h[i])}`).join(" + ")} = ${de(xbar)}.`,
        [W("Mittelwert", level === 1 ? `Summe (Mitte · Häufigkeit) durch n = ${n}.` : "Summe (Mitte · relative Häufigkeit).", [level === 1 ? `${de(r(xbar * n))} : ${n} = ${de(xbar)}` : `${mids.map((m, i) => `${de(m)} · ${de(h[i])}`).join(" + ")} = ${de(xbar)}`])],
      ),
      `${pairRetry}${level === 1 ? "Addiere die Produkte der übrigen Klassen dazu." : "Addiere die übrigen Produkte dazu."}`,
    );
    // Abweichung zeigen, aber nicht zufällig einen gesuchten Anteil treffen
    const devRetry = (() => {
      for (const i of range(0, k - 1)) {
        const d = r(mids[i] - xbar);
        if (!terms.some((t) => Math.abs(d) === t || sameDigits(de(Math.abs(d)), de(t)))) return `Für ${labels[i]}: ${de(mids[i])} − ${de(xbar)} = ${de(d)}. Quadriere das Ergebnis und nimm es mal ${de(wNum[i])}.`;
      }
      return `Ziehe ${de(xbar)} von jeder Klassenmitte ab. Quadriere das Ergebnis und nimm es mal die Häufigkeit.`;
    })();
    const second = hr(
      st(
        level === 1 ? "Berechne für jede Klasse: Häufigkeit mal (Mitte − Mittelwert)²." : "Berechne für jede Klasse: relative Häufigkeit mal (Mitte − Mittelwert)².",
        [P(`Mittelwert x̄ = ${de(xbar)} ${unit}`), tbl([...head, level === 1 ? "Häufigkeit · (Mitte − x̄)²" : "rel. H. · (Mitte − x̄)²"], labels.map((l, i) => [l, de(mids[i]), weights(i), gapOf(terms[i], { width: 6, mistakes: [
          mis(r(dev[i] ** 2), "Hier fehlt die Gewichtung: Die quadrierte Abweichung zählt so oft, wie Werte in der Klasse liegen.", { tag: "nicht gewichtet", code: "streu.ohne-gewicht" }),
          mis(r((level === 1 ? a[i] : h[i]) * Math.abs(dev[i])), "Die Abweichung muss noch quadriert werden.", { tag: "nicht quadriert", code: "streu.nicht-quadriert" }),
        ] })]))],
        level === 1 ? `Für ${labels[0]}: Wie groß ist ${de(mids[0])} − ${de(xbar)}, und warum wird das Ergebnis quadriert?` : `Welche Mitte und welcher Mittelwert gehören in die Formel für ${labels[0]}? Warum zählt das Quadrat nur mit dem Anteil ${de(h[0])}?`,
        labels.map((_l, i) => `${weights(i)} · (${de(mids[i])} − ${de(xbar)})² = ${de(terms[i])}`).join("; "),
        labels.map((l, i) => W(l, "Abweichung, quadrieren, gewichten.", [`${de(mids[i])} − ${de(xbar)} = ${de(dev[i])}`, `${dev[i] < 0 ? `(${de(dev[i])})` : de(dev[i])}² = ${de(r(dev[i] ** 2))}`, `${weights(i)} · ${de(r(dev[i] ** 2))} = ${de(terms[i])}`])),
      ),
      devRetry,
    );
    const steps = [first, second];
    if (level === 1) {
      steps.push(st(
        "Berechne die Varianz.",
        [tbl(["Klasse", "Häufigkeit · (Mitte − x̄)²"], labels.map((l, i) => [l, de(terms[i])])), P(`Die Summe ist ${de(total)}. Varianz V = `, gapOf(V, { width: 5, mistakes: [
          mis(r(total / (n - 1)), "Hier wird durch n geteilt, nicht durch n − 1.", { tag: "durch n − 1", why: "Bei der Varianz der beobachteten Daten teilt man durch die Anzahl der Werte.", rule: "V = Summe : n", next: "Teile durch n = 20.", code: "streu.n-1" }),
          mis(r(total / k), "Es wurde durch die Anzahl der Klassen geteilt. Teile durch die Anzahl der Werte.", { tag: "durch Klassenzahl", code: "streu.k" }),
        ] }))],
        `Die Summe der gewichteten Quadrate ist ${de(total)}. Durch welche Zahl teilst du die Summe?`,
        `${de(total)} : ${n} = ${de(V)}.`,
        [W("Varianz", `Summe der gewichteten Quadrate durch n = ${n}.`, [`${de(total)} : ${n} = ${de(V)}`])],
      ));
    } else {
      steps.push(hr(
        st(
          "Berechne die Varianz.",
          [tbl(["Klasse", "rel. H. · (Mitte − x̄)²"], labels.map((l, i) => [l, de(terms[i])])), P("Varianz V = ", gapOf(V, { width: 5, mistakes: [mis(r(total / k), "Die relativen Häufigkeiten enthalten n schon. Du musst nur addieren.", { tag: "zu viel geteilt", code: "streu.k" })] }))],
          `Die relative Häufigkeit von ${labels[0]} steckt schon in der letzten Spalte. Warum genügt dort das Addieren?`,
          `${terms.map(de).join(" + ")} = ${de(V)}.`,
          [W("Varianz", "Die Anteile enthalten die Division durch n schon.", [`${terms.map(de).join(" + ")} = ${de(V)}`])],
        ),
        (() => {
          for (const [i, j] of [[0, 1], [1, 2], [0, 2]] as [number, number][]) {
            const pairTotal = r(terms[i] + terms[j]);
            if (pairTotal !== V && !sameDigits(de(pairTotal), de(V))) return `Addiere zuerst ${de(terms[i])} + ${de(terms[j])} = ${de(pairTotal)}. Nimm die übrigen Werte dazu.`;
          }
          return "Addiere die Werte der letzten Spalte. Nimm die übrigen Werte dazu.";
        })(),
      ));
    }
    steps.push(st(
      "Berechne die Standardabweichung.",
      [P(`Varianz V = ${de(V)}`), P("s = ", gapOf(s, { width: 5, unit, mistakes: [mis(V, "Das ist die Varianz. Die Standardabweichung ist ihre Wurzel.", { tag: "Wurzel vergessen", why: "Die Varianz hat die Einheit im Quadrat. Erst die Wurzel gibt die Streuung in der Einheit der Daten.", rule: "s = √V", next: "Ziehe die Quadratwurzel.", code: "streu.wurzel" })] }))],
      `Die Varianz ist ${de(V)}. Welche Zahl mit sich selbst multipliziert ergibt ${de(V)}?`,
      `s = √${de(V)} = ${de(s)}.`,
      [W("Wurzel", "s ist die Wurzel der Varianz.", [`s = √${de(V)} = ${de(s)}`])],
    ));
    return { context: ctx.key, steps };
  }
  // Stufe 3: gerundet, weniger Gerüst
  const k = pick(rng, [4, 5]), n = pick(rng, [20, 25, 40, 50]);
  const edges = edgesOf(e0, w, k), labels = classLabels(edges);
  const mids = range(0, k - 1).map((i) => classMid(edges, i));
  const made = retry(() => {
    const a = humpCounts(rng, k, n, 2);
    const S1 = sum(a.map((x, i) => x * mids[i])), S2 = sum(a.map((x, i) => x * mids[i] * mids[i]));
    const Nn = n * S2 - S1 * S1;
    if ((100 * S1) % n !== 0 || (100 * Nn) % (n * n) !== 0) return null;
    const V = r(Nn / (n * n));
    const s = Math.sqrt(V);
    if (V < 2 || Math.abs(s * 2 - Math.round(s * 2)) < 1e-6) return null;
    return { a, xbar: r(S1 / n), V, s };
  });
  const { a, xbar, V, s } = made;
  // Teilsumme so zeigen, dass sie nicht zufällig schon der gesuchte Mittelwert ist
  const pairRetry = (() => {
    const phrases = ["Die ersten beiden Klassen", "Die zweite und dritte Klasse", "Die erste und dritte Klasse"];
    for (const [n0, [i, j]] of ([[0, 1], [1, 2], [0, 2]] as [number, number][]).entries()) {
      const left = r(mids[i] * a[i]), right = r(mids[j] * a[j]), totalPair = r(left + right);
      if (left !== xbar && right !== xbar && totalPair !== xbar && !sameDigits(de(left), de(xbar)) && !sameDigits(de(right), de(xbar)) && !sameDigits(de(totalPair), de(xbar))) return `${phrases[n0]}: ${de(left)} + ${de(right)} = ${de(totalPair)}. `;
    }
    return "";
  })();
  const first = hr(
    st(
      "Bestimme den Mittelwert aus den Klassenmitten.",
      [P(ctx.classed, ` Es wurden ${n} Werte erfasst.`), tbl(["Klasse", "Häufigkeit"], labels.map((l, i) => [l, de(a[i])])), P("Mittelwert x̄ ≈ ", gapOf(xbar, { decimal: true, width: 6, unit, mistakes: [
        mis(r(sum(mids) / k), "Hier wurden die Klassenmitten ohne ihre Häufigkeiten gemittelt.", { tag: "ungewichtet", why: "Klassen mit mehr Werten zählen stärker.", rule: "x̄ = Summe (Mitte · Häufigkeit) : n", next: "Gewichte jede Mitte mit ihrer Häufigkeit.", code: "streu.ungewichtet" }),
        mis(r(sum(edges.slice(0, -1).map((e, i) => e * a[i])) / n), "Hier wurden Klassenuntergrenzen statt der Mitten genommen.", { tag: "Untergrenzen", code: "mittel.unten" }),
      ] }))],
      `Die Klasse ${labels[0]} zählt ${de(a[0])} Werte. Wie oft zählt ihre Mitte mit?`,
      `(${mids.map((m, i) => `${de(m)} · ${de(a[i])}`).join(" + ")}) : ${n} = ${de(xbar)}.`,
      [W("Mitten", "Untergrenze plus halbe Breite.", mids.map((m, i) => `${de(edges[i])} + ${de(w / 2)} = ${de(m)}`)), W("Mittelwert", "Summe (Mitte · Häufigkeit) durch n.", [`${de(r(xbar * n))} : ${n} = ${de(xbar)}`])],
    ),
    `${pairRetry}Addiere die übrigen Produkte und teile die Summe durch ${n}.`,
  );
  // Abweichung zeigen, aber nicht zufällig die gesuchte Varianz treffen
  const devRetryL3 = (() => {
    for (const i of range(0, k - 1)) {
      const d = r(mids[i] - xbar);
      if (Math.abs(d) !== V && !sameDigits(de(Math.abs(d)), de(V))) return `Für ${labels[i]}: ${de(mids[i])} − ${de(xbar)} = ${de(d)}. Quadriere das Ergebnis und nimm es mal ${de(a[i])}.`;
    }
    return `Ziehe ${de(xbar)} von jeder Klassenmitte ab. Quadriere das Ergebnis und nimm es mal die Häufigkeit.`;
  })();
  const second = hr(
    st(
      "Berechne die Varianz.",
      [P(`Mittelwert x̄ = ${de(xbar)} ${unit}`), tbl(["Klasse", "Häufigkeit"], labels.map((l, i) => [l, de(a[i])])), P("Varianz V = ", gapOf(V, { decimal: true, width: 6, mistakes: [
        mis(r(Math.round(((V * n) / (n - 1)) * 100) / 100), "Hier wurde durch n − 1 geteilt. Bei der Varianz dieser Daten teilt man durch n.", { tag: "durch n − 1", code: "streu.n-1" }),
      ] }))],
      `Für ${labels[0]} zählt die Abweichung vom Mittelwert ${de(xbar)}. Was kommt nach dem Quadrieren?`,
      `V = (${mids.map((m, i) => `${de(a[i])} · (${de(m)} − ${de(xbar)})²`).join(" + ")}) : ${n} = ${de(V)}.`,
      [W("Abweichungsquadrate", "Mitte minus Mittelwert, quadriert, gewichtet.", mids.map((m, i) => `${de(a[i])} · (${de(m)} − ${de(xbar)})² = ${de(r(a[i] * (m - xbar) ** 2))}`)), W("Varianz", "Summe durch n.", [`${de(r(sum(mids.map((m, i) => a[i] * (m - xbar) ** 2))))} : ${n} = ${de(V)}`])],
    ),
    devRetryL3,
  );
  const third = hr(
    st(
      "Berechne die Standardabweichung, gerundet auf Zehntel.",
      [P(`Varianz V = ${de(V)}`), P("s ≈ ", gapOf(s, { decimal: true, width: 5, round: 1, unit, mistakes: [mis(V, "Das ist die Varianz. Die Standardabweichung ist ihre Wurzel.", { tag: "Wurzel vergessen", code: "streu.wurzel" })] }))],
      `Die Varianz ist ${de(V)}. Welche Zahl mit sich selbst multipliziert ergibt ungefähr ${de(V)}?`,
      `s = √${de(V)} ≈ ${de(r(Math.round(s * 10) / 10))}.`,
      [
        W("Wurzel ziehen", "Die Varianz hat die Einheit im Quadrat. Die Standardabweichung ist ihre Quadratwurzel; so liegt die Streuung wieder in der Einheit der Daten.", [`s = √${de(V)} = ${de(r(s))}…`]),
        W("Runden", "Auf Zehntel runden: Die Stelle nach dem Zehntel entscheidet.", [`s ≈ ${de(r(Math.round(s * 10) / 10))} ${unit}`]),
      ],
    ),
    (() => {
      const lo = Math.floor(s), hi = lo + 1, sR = r(Math.round(s * 10) / 10);
      if (lo !== sR && hi !== sR && !sameDigits(de(lo), de(sR)) && !sameDigits(de(hi), de(sR))) {
        return `Die Wurzel aus ${de(V)} liegt zwischen ${de(lo)} und ${de(hi)}, denn ${de(lo)}² = ${de(lo ** 2)} und ${de(hi)}² = ${de(hi ** 2)}. Runde auf Zehntel.`;
      }
      return `Die Wurzel aus ${de(V)} liegt zwischen zwei ganzen Zahlen. Runde das Ergebnis auf Zehntel.`;
    })(),
  );
  return { context: ctx.key, steps: [first, second, third] };
});


// ===========================================================================
// Streifzug: Boxplots
// ===========================================================================


const FIVE_NAMES = ["Minimum", "Q₁", "Median", "Q₃", "Maximum"];
const q = (v: number) => de(v);
/** Vergleich auf die Ziffernfolge, wie der Retry-Prüfer sie nach dem Entfernen der Satzzeichen sieht */
const sameDigits = (a: string, b: string) => a.replace(/,/g, "") === b.replace(/,/g, "");

/**
 * Tipp zum Median: nennt die Stelle in der geordneten Liste.
 * Ist die Stelle zufällig selbst einer der gesuchten fünf Werte, bleibt sie ungenannt.
 */
function medianPlaceText(n: number, anchors: number[]): string {
  const mid = n % 2 ? (n + 1) / 2 : n / 2;
  const places = n % 2 ? [mid] : [mid, mid + 1];
  if (places.some((p) => anchors.some((a) => p === a || sameDigits(String(p), de(a))))) {
    if (n % 2) {
      const half = (n - 1) / 2;
      const halfHidden = anchors.some((a) => half === a || sameDigits(String(half), de(a)));
      return halfHidden
        ? "Links und rechts vom mittleren Wert bleibt je die gleiche Anzahl von Werten. Bilde aus der unteren Hälfte den Median für Q₁."
        : `Links und rechts vom mittleren Wert bleiben je ${half} Werte. Bilde aus den ersten ${half} Werten den Median für Q₁.`;
    }
    return `n = ${n} ist gerade. Der Median liegt zwischen den beiden mittleren Werten der geordneten Liste.`;
  }
  return n % 2
    ? `n = ${n} ist ungerade: (${n} + 1) : 2 = ${mid}. Der Median ist der Wert an dieser Stelle der geordneten Liste.`
    : `n = ${n} ist gerade: ${n} : 2 = ${mid}. Der Median ist der Mittelwert der Werte an den Plätzen ${mid} und ${mid + 1}.`;
}

/** Tabelle mit fünf gleichen Lücken (Minimum … Maximum), je Kennwert eine Zeile */
function fiveGaps(f: Five, mistakes: { q1?: number[]; q3?: number[]; median?: number[]; extra?: Record<string, import("../types").Mistake[]> }, unit?: string): Content {
  const tip = (list: number[] | undefined, message: string, tag: string, code: string, why?: string, rule?: string, next?: string) => (list ?? []).map((v) => mis(v, message, { tag, code, why, rule, next }));
  const odd = mistakes.median !== undefined && mistakes.median.length === 0;
  const q1m = odd
    ? tip(mistakes.q1, "Der Median gehört bei ungeradem n zu keiner der beiden Hälften.", "Median mitgezählt", "box.median-hälfte", "Die Hälften bestehen aus den Werten links bzw. rechts vom Median – ohne ihn.", "Ungerades n: Der Median gehört zu keiner Hälfte.", "Nimm für Q₁ nur die Werte links vom Median.")
    : tip(mistakes.q1, "Bei einer geraden Anzahl von Werten in der Hälfte ist Q₁ der Mittelwert der beiden mittleren Werte.", "nicht gemittelt", "box.nicht-gemittelt", "Die untere Hälfte hat zwei mittlere Werte. Q₁ liegt zwischen ihnen.", "Gerade Anzahl: Mittelwert der beiden mittleren Werte.", "Bilde den Mittelwert der beiden mittleren Werte der unteren Hälfte.");
  const q3m = odd
    ? tip(mistakes.q3, "Der Median gehört bei ungeradem n zu keiner der beiden Hälften.", "Median mitgezählt", "box.median-hälfte", "Die Hälften bestehen aus den Werten links bzw. rechts vom Median – ohne ihn.", "Ungerades n: Der Median gehört zu keiner Hälfte.", "Nimm für Q₃ nur die Werte rechts vom Median.")
    : tip(mistakes.q3, "Bei einer geraden Anzahl von Werten in der Hälfte ist Q₃ der Mittelwert der beiden mittleren Werte.", "nicht gemittelt", "box.nicht-gemittelt", "Die obere Hälfte hat zwei mittlere Werte. Q₃ liegt zwischen ihnen.", "Gerade Anzahl: Mittelwert der beiden mittleren Werte.", "Bilde den Mittelwert der beiden mittleren Werte der oberen Hälfte.");
  const medm = tip(mistakes.median, "Bei gerader Anzahl gibt es zwei mittlere Werte. Der Median ist ihr Mittelwert.", "nicht gemittelt", "box.nicht-gemittelt", "Bei gerader Anzahl liegt der Median zwischen den beiden mittleren Werten.", "Gerade Anzahl: Median = Mittelwert der beiden mittleren Werte.", "Bilde den Mittelwert der beiden mittleren Werte.");
  const vals = fiveArr(f);
  const gaps = vals.map((v, i) => gapOf(v, { width: 5, ...(unit ? { unit } : {}), mistakes: [...(i === 1 ? q1m : i === 2 ? medm : i === 3 ? q3m : []), ...(mistakes.extra?.[String(i)] ?? [])] }));
  // untereinander statt nebeneinander: fünf Spalten mit Feld und Einheit passen nicht aufs Handy
  return { t: "table", head: [["Kennwert"], ["Wert"]], rows: FIVE_NAMES.map((name, i) => [[name], [gaps[i]]]), rowHeads: true };
}

const isSortedAsc = (a: number[]) => a.every((v, i) => i === 0 || v > a[i - 1]);
function shuffledNotSorted(rng: Rng, a: number[]): number[] {
  let out = shuffle(rng, a);
  for (let t = 0; t < 20 && isSortedAsc(out); t++) out = shuffle(rng, a);
  return out;
}

/** Lösungsweg zur Fünf-Werte-Zusammenfassung */
function fiveWorked(sorted: number[], f: Five): WorkedLine[] {
  const n = sorted.length;
  const lowerHalf = sorted.slice(0, Math.floor(n / 2)), upperHalf = sorted.slice(Math.ceil(n / 2));
  const joinV = (a: number[]) => a.map(q).join("; ");
  return [
    W("Extremwerte", "Der kleinste und der größte Wert der geordneten Liste.", [`Minimum ${q(f.min)}, Maximum ${q(f.max)}`]),
    W("Median", n % 2 ? `n = ${n} ist ungerade: Der mittlere Wert steht an Platz ${(n + 1) / 2}.` : `n = ${n} ist gerade: Mittelwert der Werte an Platz ${n / 2} und ${n / 2 + 1}.`, [n % 2 ? `Median = ${q(f.median)}` : `(${q(sorted[n / 2 - 1])} + ${q(sorted[n / 2])}) : 2 = ${q(f.median)}`]),
    W("Untere Hälfte", n % 2 ? "Die Werte links vom Median (der Median selbst gehört zu keiner Hälfte)." : "Die erste Hälfte der geordneten Liste.", [`${joinV(lowerHalf)}`, `Q₁ = Median der unteren Hälfte = ${q(f.q1)}`]),
    W("Obere Hälfte", n % 2 ? "Die Werte rechts vom Median." : "Die zweite Hälfte der geordneten Liste.", [`${joinV(upperHalf)}`, `Q₃ = Median der oberen Hälfte = ${q(f.q3)}`]),
  ];
}

// boxplot-fuenf-werte ---------------------------------------------------------

const fuenfWerte = block("boxplot-fuenf-werte", (level, rng) => {
  const dec = level === 3;
  const lctx = pick(rng, dec ? DEC_LISTS : INT_LISTS);
  const n = level === 1 ? pick(rng, [7, 11]) : level === 2 ? pick(rng, [10, 12, 14]) : randInt(rng, 15, 23);
  const sorted = randomSorted(rng, n, lctx.lo, lctx.hi, dec ? 1 : 0);
  const f = fiveOf(sorted);
  const alt = quartileMistakes(sorted);
  const intro = P(lctx.list(n));
  const unit = lctx.unit;
  const medianPlace = medianPlaceText(n, fiveArr(f));
  if (level <= 2) {
    const shown = shuffledNotSorted(rng, sorted);
    const first = hr(
      st(
        "Ordne die Werte der Größe nach.",
        [intro, sortContent(rng, shown.map((v) => ({ text: q(v), key: v })), true)],
        `Es sind ${n} Werte. Beginne mit dem kleinsten und suche dann jeweils den nächstgrößeren.`,
        `Geordnet: ${sorted.map(q).join("; ")}.`,
        [
          W("Kleinsten Wert suchen", `Suche in der ungeordneten Liste den kleinsten Wert: ${q(sorted[0])}. Er steht in der geordneten Liste ganz links.`),
          W("Der Reihe nach weiter", "Nimm dann jeweils den kleinsten der noch nicht eingetragenen Werte. So wächst die Liste von links nach rechts.", [sorted.map(q).join(" < ")]),
          W("Kontrolle", `Zähle nach: Es müssen alle ${n} Werte in der geordneten Liste stehen, keiner fehlt und keiner doppelt.`),
        ],
      ),
      `Die beiden kleinsten Werte sind ${q(sorted[0])} und ${q(sorted[1])}. Trage sie links ein und suche so weiter.`,
    );
    const second = hr(
      st(
        "Bestimme die Fünf-Werte-Zusammenfassung.",
        [P(`Geordnete Liste (n = ${n}): ${sorted.map(q).join("; ")}`), fiveGaps(f, alt, unit)],
        n % 2 ? `Bei n = ${n} steht der Median genau in der Mitte. Welche Werte gehören zur unteren Hälfte?` : `Bei n = ${n} liegen zwei Werte in der Mitte. Welche Hälften ergeben sich daraus?`,
        `Min ${q(f.min)}, Q₁ ${q(f.q1)}, Median ${q(f.median)}, Q₃ ${q(f.q3)}, Max ${q(f.max)}.`,
        fiveWorked(sorted, f),
      ),
      medianPlace,
    );
    return { context: lctx.key, steps: [first, second] };
  }
  const first = hr(
    st(
      "Bestimme die Fünf-Werte-Zusammenfassung.",
      [intro, P(`Geordnete Liste (n = ${n}): ${sorted.map(q).join("; ")}`), fiveGaps(f, alt, unit)],
      n % 2 ? `Bei n = ${n} gehört der Median zu keiner Hälfte. Welche Werte zählst du dann für Q₁?` : `Bei n = ${n} liegen zwei mittlere Werte nebeneinander. Wie bildest du daraus den Median?`,
      `Min ${q(f.min)}, Q₁ ${q(f.q1)}, Median ${q(f.median)}, Q₃ ${q(f.q3)}, Max ${q(f.max)}.`,
      fiveWorked(sorted, f),
    ),
    medianPlace,
  );
  const iqr = r(f.q3 - f.q1);
  const second = st(
    "Berechne den Quartilsabstand.",
    [P(`Q₁ = ${q(f.q1)} ${unit}, Q₃ = ${q(f.q3)} ${unit}`), P("Quartilsabstand: ", gapOf(iqr, { decimal: true, width: 5, unit, mistakes: [mis(r(f.max - f.min), "Das ist die Spannweite. Der Quartilsabstand ist der Abstand von Q₁ bis Q₃.", { tag: "Spannweite", code: "box.spannweite" }), mis(f.q3, "Das ist Q₃ selbst. Gesucht ist die Differenz Q₃ − Q₁.", { tag: "Q₃ statt Differenz" })] }))],
    `Q₁ liegt bei ${q(f.q1)}, Q₃ bei ${q(f.q3)}. Wie groß ist der Abstand zwischen den beiden?`,
    `Q₃ − Q₁ = ${q(f.q3)} − ${q(f.q1)} = ${q(iqr)}.`,
    [
      W("Quartile übernehmen", "Der Quartilsabstand gehört zu den mittleren 50 % der Werte. Er beginnt bei Q₁ und endet bei Q₃.", [`Q₁ = ${q(f.q1)}`, `Q₃ = ${q(f.q3)}`]),
      W("Differenz bilden", "Quartilsabstand = Q₃ − Q₁.", [`${q(f.q3)} − ${q(f.q1)} = ${q(iqr)}`]),
      W("Nicht verwechseln", `Die Spannweite wäre Maximum minus Minimum (${q(f.max)} − ${q(f.min)} = ${q(r(f.max - f.min))}); sie misst die ganze Länge des Boxplots. Der Quartilsabstand ist nur die Länge der Box.`),
    ],
  );
  return { context: lctx.key, steps: [first, second] };
});

// boxplot-lesen ---------------------------------------------------------------

function boxDisplay(rng: Rng, ctx: BoxCtx, step: number, f: Five): { box: Content; axis: { min: number; max: number; step: number; label: string } } {
  const axis = axisAround(rng, fiveArr(f), step, ctx.axis);
  return { box: { t: "boxplot", axis, plots: [{ label: ctx.short, ...f, color: "green" }] }, axis };
}

/** Aussagen zu Anteilen: „Etwa X % der Werte liegen zwischen a und b.“ */
function shareStatements(rng: Rng, f: Five, count: number): Content {
  const v = fiveArr(f);
  const segs: [number, number][] = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) segs.push([i, j]);
  return retry(() => {
    const chosen = sample(rng, segs, count);
    const k = randInt(rng, 1, count - 1);
    const items = chosen.map(([i, j], idx) => {
      const truth = (j - i) * 25;
      const ok = idx < k;
      const x = ok ? truth : pick(rng, [25, 50, 75].filter((t) => t !== truth));
      return { text: `Etwa ${x} % der Werte liegen zwischen ${q(v[i])} und ${q(v[j])}.`, ok };
    });
    return multiChoice(rng, items.filter((t) => t.ok).map((t) => t.text), items.filter((t) => !t.ok).map((t) => t.text), count, { min: 1, max: count - 1 });
  });
}

const boxLesen = block("boxplot-lesen", (level, rng) => {
  const ctx = pick(rng, BOX_CTX);
  const step = pick(rng, ctx.steps);
  const f = fiveOnGrid(rng, ctx, step);
  const { box } = boxDisplay(rng, ctx, step, f);
  if (level === 1) {
    const first = st(
      "Lies Minimum und Maximum ab.",
      [box, P("Minimum: ", gapOf(f.min, { width: 4, unit: ctx.unit, mistakes: [mis(f.q1, "Das ist die linke Kante der Box (Q₁). Das Minimum ist das linke Ende der Antenne.", { tag: "Q₁", code: "box.lesen-q" })] }), "   Maximum: ", gapOf(f.max, { width: 4, unit: ctx.unit, mistakes: [mis(f.q3, "Das ist die rechte Kante der Box (Q₃). Das Maximum ist das rechte Ende der Antenne.", { tag: "Q₃", code: "box.lesen-q" })] }))],
      `Die Box beginnt bei ${q(f.q1)}. Wo enden die Antennen links und rechts davon?`,
      `Minimum ${q(f.min)}, Maximum ${q(f.max)}.`,
      [
        WS("Antennen finden", "Die Antennen (Striche links und rechts der Box) reichen bis zum kleinsten und zum größten Wert. Das linke Ende ist das Minimum, das rechte Ende das Maximum.", undefined, [box]),
        W("Auf der Skala ablesen", "Gehe von jedem Ende der Antenne senkrecht zur Skala und lies den Wert ab.", [`Minimum: ${q(f.min)}`, `Maximum: ${q(f.max)}`]),
      ],
    );
    const second = st(
      "Lies den Median ab.",
      [box, P("Median: ", gapOf(f.median, { width: 4, unit: ctx.unit, mistakes: [mis(f.q1, "Das ist Q₁, die linke Kante der Box. Der Median ist der Strich in der Box.", { tag: "Q₁" }), mis(f.q3, "Das ist Q₃, die rechte Kante der Box. Der Median ist der Strich in der Box.", { tag: "Q₃" }), mis(r((f.min + f.max) / 2), "Das ist die Mitte zwischen Minimum und Maximum. Der Median ist der Strich in der Box.", { tag: "Mitte der Antennen", why: "Der Strich muss nicht in der Mitte zwischen den Enden liegen.", rule: "Median = Strich in der Box", next: "Lies die Stelle des Strichs an der Skala ab.", code: "box.mitte" })] }))],
      `Der Strich liegt zwischen der linken Kante ${q(f.q1)} und der rechten ${q(f.q3)}. Welchen Wert liest du dort ab?`,
      `Der Strich in der Box liegt bei ${q(f.median)}.`,
      [
        WS("Strich in der Box finden", "Der Median ist der Strich innerhalb der Box. Er teilt die Werte in zwei gleich große Hälften. Er muss nicht in der Mitte der Box oder der Antennen liegen.", undefined, [box]),
        W("Auf der Skala ablesen", "Gehe vom Strich senkrecht zur Skala und lies den Wert ab.", [`Median: ${q(f.median)}`]),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  if (level === 2) {
    const iqr = r(f.q3 - f.q1);
    const first = st(
      "Lies Q₁ und Q₃ ab.",
      [box, P("Q₁: ", gapOf(f.q1, { width: 4, unit: ctx.unit, mistakes: [mis(f.min, "Das ist das Ende der Antenne. Q₁ ist die linke Kante der Box.", { tag: "Minimum" }), mis(f.median, "Das ist der Median. Q₁ ist die linke Kante der Box.", { tag: "Median" })] }), "   Q₃: ", gapOf(f.q3, { width: 4, unit: ctx.unit, mistakes: [mis(f.max, "Das ist das Ende der Antenne. Q₃ ist die rechte Kante der Box.", { tag: "Maximum" }), mis(f.median, "Das ist der Median. Q₃ ist die rechte Kante der Box.", { tag: "Median" })] }))],
      `Der Strich in der Box liegt bei ${q(f.median)}. Welche Zahlen stehen an den beiden Kanten der Box?`,
      `Q₁ = ${q(f.q1)}, Q₃ = ${q(f.q3)}.`,
      [
        WS("Kanten der Box finden", "Die Box zeigt die mittleren 50 % der Werte. Ihre linke Kante ist Q₁, ihre rechte Kante ist Q₃.", undefined, [box]),
        W("Auf der Skala ablesen", "Lies beide Kanten an der Skala ab.", [`Q₁ = ${q(f.q1)}`, `Q₃ = ${q(f.q3)}`]),
      ],
    );
    const second = st(
      "Bestimme den Quartilsabstand.",
      [box, P(`Q₁ = ${q(f.q1)}, Q₃ = ${q(f.q3)}. Quartilsabstand: `, gapOf(iqr, { width: 4, unit: ctx.unit, mistakes: [mis(r(f.max - f.min), "Das ist die Spannweite (ganze Länge mit Antennen). Der Quartilsabstand ist die Länge der Box.", { tag: "Spannweite", code: "box.spannweite" }), mis(f.q3, "Das ist Q₃. Gesucht ist die Differenz Q₃ − Q₁.", { tag: "Q₃ statt Differenz" })] }))],
      `Q₁ liegt bei ${q(f.q1)}, Q₃ bei ${q(f.q3)}. Wie lang ist die Box dazwischen?`,
      `Q₃ − Q₁ = ${q(f.q3)} − ${q(f.q1)} = ${q(iqr)}.`,
      [
        W("Kanten ablesen", "Der Quartilsabstand ist die Länge der Box: von der linken Kante Q₁ bis zur rechten Kante Q₃.", [`Q₁ = ${q(f.q1)}`, `Q₃ = ${q(f.q3)}`]),
        W("Differenz bilden", "Länge = Q₃ − Q₁.", [`${q(f.q3)} − ${q(f.q1)} = ${q(iqr)}`]),
        W("Nicht verwechseln", `Die Antennen gehören nicht dazu. Die ganze Länge mit Antennen wäre die Spannweite (${q(f.max)} − ${q(f.min)} = ${q(r(f.max - f.min))}).`),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  const n = pick(rng, [40, 80, 120, 200]);
  const v = fiveArr(f);
  const [i, j] = pick(rng, [[0, 1], [1, 2], [2, 3], [3, 4], [1, 3], [0, 2], [2, 4], [0, 3], [1, 4]] as [number, number][]);
  const ans = ((j - i) * n) / 4;
  const first = st(
    "Wähle alle Aussagen, die zum Boxplot passen.",
    [box, shareStatements(rng, f, 4)],
    `Die Marken liegen bei ${v.map(q).join(", ")}. Wie viele Viertel liegen zwischen den Grenzen einer Aussage?`,
    "Jedes Viertel der Werte liegt zwischen zwei benachbarten Marken; die Box enthält die mittlere Hälfte.",
    [
      WS("Viertel erkennen", "Die fünf Marken Minimum, Q₁, Median, Q₃ und Maximum teilen die Werte in vier Viertel. Zwischen zwei benachbarten Marken liegen etwa 25 % der Werte.", [`${q(v[0])} bis ${q(v[1])}: 25 %`, `${q(v[1])} bis ${q(v[2])}: 25 %`, `${q(v[2])} bis ${q(v[3])}: 25 %`, `${q(v[3])} bis ${q(v[4])}: 25 %`], [box]),
      W("Anteile zwischen zwei Marken", "Zwischen weiter entfernten Marken liegen mehrere Viertel: Anzahl der Viertel mal 25 %. Die Box (Q₁ bis Q₃) enthält die mittlere Hälfte, also etwa 50 %.", [`Minimum bis Q₃: ${q(v[0])} bis ${q(v[3])}: 75 %`, `Q₁ bis Maximum: ${q(v[1])} bis ${q(v[4])}: 75 %`, `Q₁ bis Q₃: ${q(v[1])} bis ${q(v[3])}: 50 %`, `Minimum bis Maximum: 100 %`]),
      W("Aussagen prüfen", "Für jede Aussage zählst du, wie viele Viertel zwischen den genannten Marken liegen, und vergleichst den Anteil mit der Angabe. Stimmt der Anteil, passt die Aussage."),
    ],
  );
  const second = hr(
    st(
      `Wie viele von ${n} Werten liegen etwa zwischen ${q(v[i])} und ${q(v[j])}?`,
      [box, P(`Bei ${n} Werten liegen etwa `, gapOf(ans, { decimal: false, width: 4, mistakes: [25, 50, 75, 100].filter((x) => x !== (j - i) * 25).map((pc) => mis((pc * n) / 100, `So viele wären es bei ${pc} % der Werte. Zähle, wie viele Viertel zwischen den beiden Marken liegen.`, { tag: "falscher Anteil", code: "box.anteil" })) }), ` Werte zwischen ${q(v[i])} und ${q(v[j])}.`)],
      "Wie viele der vier Viertel liegen zwischen diesen beiden Marken? Ein Viertel von " + n + " sind…?",
      `${(j - i)} Viertel von ${n} = ${q(ans)}.`,
      [
        WS("Viertel zählen", `Zwischen ${q(v[i])} (${MARK_LABEL[i]}) und ${q(v[j])} (${MARK_LABEL[j]}) liegen ${j - i} Viertel der Werte. Jedes Viertel sind etwa 25 % aller Werte.`, [`${j - i} Viertel = ${(j - i) * 25} %`], [box]),
        W("Ein Viertel berechnen", `Ein Viertel von ${n} Werten ist ${n} : 4.`, [`${n} : 4 = ${q(n / 4)}`]),
        W("Alle Viertel", `Mit der Anzahl der Viertel malnehmen.`, [`${j - i} · ${q(n / 4)} = ${q(ans)}`]),
      ],
    ),
    `Zwischen den beiden Marken liegen ${j - i} Viertel, also ${(j - i) * 25} %. Rechne diesen Anteil von ${n} aus.`,
  );
  return { context: ctx.key, steps: [first, second] };
});


// boxplot-zeichnen ------------------------------------------------------------

/** Achse für eine Zeichnung: ganze Zahlen, Raster 1; Marke bei Schritt 2 oder 5 */
function drawAxis(_rng: Rng, lo: number, hi: number, label: string) {
  // Achse auf Vielfachen von 5, Raster 1 (Spanne ≤ 24 → mindestens ≈ 9 px je Einheit)
  return { min: Math.max(0, Math.floor((lo - 1) / 5) * 5), max: Math.ceil((hi + 1) / 5) * 5, step: 1, label: label };
}

const boxZeichnen = block("boxplot-zeichnen", (level, rng) => {
  if (level === 1) {
    const ctx = pick(rng, BOX_CTX);
    const step = pick(rng, ctx.steps);
    const f = retry(() => {
      const x = fiveOnGrid(rng, ctx, step);
      const a = axisAround(rng, fiveArr(x), step, ctx.axis);
      return boxStart(a, step).every((v, i) => v === fiveArr(x)[i]) ? null : { x, a };
    });
    const { x, a } = f;
    return {
      context: ctx.key,
      steps: [st(
        "Zeichne den Boxplot: Zieh die fünf Marken an die richtigen Stellen.",
        [P(`${ctx.short}: Minimum ${q(x.min)}, Q₁ ${q(x.q1)}, Median ${q(x.median)}, Q₃ ${q(x.q3)}, Maximum ${q(x.max)}.`), { t: "boxplot", axis: a, draw: { gap: "boxplot", answer: x, label: ctx.short, snap: step } }],
        `Die fünf Zahlen stehen im Text. Ordne sie: Minimum ${q(x.min)} ganz links, Maximum ${q(x.max)} ganz rechts.`,
        `Die Box geht von ${q(x.q1)} bis ${q(x.q3)} mit dem Strich bei ${q(x.median)}; die Antennen reichen bis ${q(x.min)} und ${q(x.max)}.`,
        [W("Box", "Die Box reicht von Q₁ bis Q₃, der Median ist der Strich darin.", [`Q₁ = ${q(x.q1)}, Median = ${q(x.median)}, Q₃ = ${q(x.q3)}`]), W("Antennen", "Sie reichen vom Minimum zum Maximum.", [`${q(x.min)} bis ${q(x.max)}`])],
      )],
    };
  }
  const lctx = pick(rng, INT_LISTS);
  let sorted: number[], freq: { v: number; a: number }[] | null = null;
  const intFive = (s: number[]) => Object.values(fiveOf(s)).every((v) => Number.isInteger(v));
  let n: number;
  if (level === 2) {
    n = randInt(rng, 11, 15);
    sorted = retry(() => { const s = randomSorted(rng, n, lctx.lo, lctx.hi, 0); return intFive(s) && s[s.length - 1] - s[0] >= 12 && s[s.length - 1] - s[0] <= 24 ? s : null; });
  } else {
    const made = retry(() => {
      const vals = randomSorted(rng, randInt(rng, 6, 7), lctx.lo, lctx.hi, 0);
      const fr = vals.map((v) => ({ v, a: randInt(rng, 1, 5) }));
      const all = fr.flatMap((x) => Array(x.a).fill(x.v) as number[]);
      return all.length >= 18 && all.length <= 26 && intFive(all) && all[all.length - 1] - all[0] >= 12 && all[all.length - 1] - all[0] <= 24 ? { fr, all } : null;
    });
    freq = made.fr; sorted = made.all; n = sorted.length;
  }
  const f = fiveOf(sorted);
  const alt = quartileMistakes(sorted);
  const medianPlace = medianPlaceText(n, fiveArr(f));
  const axis = drawAxis(rng, f.min, f.max, lctx.axis);
  const gapInfo = retry(() => (boxStart(axis, 1).every((v, i) => v === fiveArr(f)[i]) ? null : true));
  void gapInfo;
  const extra: Record<string, import("../types").Mistake[]> = {};
  if (freq) {
    const plain = median(freq.map((x) => x.v));
    extra["2"] = [mis(plain, "Hier wurde der Median der Werte in der Tabelle genommen, ohne ihre Häufigkeiten zu beachten.", { tag: "Häufigkeiten vergessen", why: "Jeder Wert kommt so oft vor, wie die Tabelle angibt. Das verschiebt die Mitte.", rule: "Jeden Wert so oft aufschreiben, wie er vorkommt.", next: "Schreibe die Liste mit allen Wiederholungen auf und suche dort die Mitte.", code: "box.tabelle" })];
  }
  const source: Content[] = freq
    ? [P(lctx.list(n).replace(/ diese .*:$/, ":")), tbl(["Wert", "Häufigkeit"], freq.map((x) => [q(x.v), q(x.a)]))]
    : [P(lctx.list(n)), P(`Geordnete Liste: ${sorted.map(q).join("; ")}`)];
  const first = hr(
    st(
      "Bestimme die Fünf-Werte-Zusammenfassung.",
      [...source, fiveGaps(f, alt, lctx.unit)].map((c) => c),
      freq ? `Der Wert ${q(freq[0].v)} kommt ${q(freq[0].a)}-mal vor. Welche geordnete Liste entsteht daraus?` : n % 2 ? `Bei n = ${n} steht der Median in der Mitte. Welche Werte bilden die beiden Hälften?` : `Bei n = ${n} liegen zwei Werte in der Mitte. Welche Hälften ergeben sich daraus für Q₁ und Q₃?`,
      `Min ${q(f.min)}, Q₁ ${q(f.q1)}, Median ${q(f.median)}, Q₃ ${q(f.q3)}, Max ${q(f.max)}.`,
      fiveWorked(sorted, f),
    ),
    freq
      ? `Die Liste beginnt mit ${q(freq[0].v)} (${q(freq[0].a)}-mal) und ${q(freq[1].v)} (${q(freq[1].a)}-mal). Zähle dann bis zur Mitte der ${n} Werte.`
      : medianPlace,
  );
  // Zusatzfehler der Tabelle einarbeiten
  if (extra["2"]) {
    const table = first.content[first.content.length - 1] as Extract<Content, { t: "table" }>;
    const medianGap = table.rows[2][1][0] as import("../types").NumberGap;
    const own = (medianGap.mistakes ?? []).filter((m) => Math.abs(m.value - f.median) > 1e-9);
    const tab = extra["2"].filter((m) => Math.abs(m.value - f.median) > 1e-9 && !own.some((o) => Math.abs(o.value - m.value) < 1e-9));
    medianGap.mistakes = [...tab, ...own];
    if (medianGap.mistakes.some((m) => !Number.isInteger(m.value))) medianGap.decimal = true;
  }
  const second = st(
    "Zeichne den Boxplot: Zieh die fünf Marken an die richtigen Stellen.",
    [P(`Minimum ${q(f.min)}, Q₁ ${q(f.q1)}, Median ${q(f.median)}, Q₃ ${q(f.q3)}, Maximum ${q(f.max)}.`), { t: "boxplot", axis, draw: { gap: "boxplot", answer: f, label: lctx.axis.split(" in ")[0], snap: 1 } }],
    `Die Box reicht von Q₁ = ${q(f.q1)} bis Q₃ = ${q(f.q3)}, der Strich steht bei ${q(f.median)}. Wo liegen die Antennen?`,
    `Die Box geht von ${q(f.q1)} bis ${q(f.q3)} mit dem Strich bei ${q(f.median)}; die Antennen reichen bis ${q(f.min)} und ${q(f.max)}.`,
    [
      W("Marken an der Skala suchen", "Suche jede der fünf Zahlen an der Skala. Von links nach rechts liegen sie in dieser Reihenfolge:", [`Minimum ${q(f.min)}`, `Q₁ ${q(f.q1)}`, `Median ${q(f.median)}`, `Q₃ ${q(f.q3)}`, `Maximum ${q(f.max)}`]),
      WS("Box und Antennen", "Die Box reicht von Q₁ bis Q₃, der Median ist der Strich in der Box. Die Antennen führen von der Box bis zum Minimum und bis zum Maximum.", [`Box: ${q(f.q1)} bis ${q(f.q3)}`, `Strich: ${q(f.median)}`, `Antennen bis ${q(f.min)} und ${q(f.max)}`], [{ t: "boxplot", axis, plots: [{ label: lctx.axis.split(" in ")[0], ...f, color: "green" }] }]),
    ],
  );
  return { context: lctx.key, steps: [first, second] };
});


// boxplot-vergleichen ---------------------------------------------------------

const boxPair = (ctx: BoxCtx, a: Five, b: Five, axis: { min: number; max: number; step: number; label: string }, oa?: number[]): Content => ({
  t: "boxplot", axis,
  plots: [{ label: `${ctx.noun} A`, ...a, color: "green", ...(oa?.length ? { outliers: oa } : {}) }, { label: `${ctx.noun} B`, ...b, color: "coral" }],
});
const rangeOf = (f: Five, o?: number) => (o === undefined ? f.max : Math.max(f.max, o)) - f.min;
const iqrOf = (f: Five) => r(f.q3 - f.q1);


const LOW_LEVEL = [0, 25, 50, 75, 100], HIGH_LEVEL = [100, 75, 50, 25, 0];
const MARK_LABEL = ["Minimum", "Q₁", "Median", "Q₃", "Maximum"];

/**
 * Aussagen zu zwei Boxplots, deren Wahrheit allein aus den Kennzahlen folgt (mindestens-Aussagen mit gesicherten Anteilen):
 * mindestens P % der Werte von G liegen nicht über (unter) einer Marke von H.
 */
function claimPool(rng: Rng, a: Five, b: Five, nameA: string, nameB: string, outA: number): { text: string; ok: boolean; msg?: string; why?: string }[] {
  const groups = [{ n: nameA, f: fiveArr(a) }, { n: nameB, f: fiveArr(b) }];
  const pool: { text: string; ok: boolean; msg?: string; why?: string }[] = [];
  const seen = new Set<string>();
  for (let t = 0; t < 400 && pool.length < 14; t++) {
    const gi = randInt(rng, 0, 1), G = groups[gi], H = groups[1 - gi];
    const hk = randInt(rng, 1, 3), h = H.f[hk], P = pick(rng, [25, 50, 75]);
    const below = rng() < 0.5;
    let cur: number, next: number;
    if (below) {
      cur = Math.max(0, ...G.f.map((g, k) => (g <= h ? LOW_LEVEL[k] : 0)));
      const above = G.f.findIndex((g) => g > h);
      next = above < 0 ? 100 : LOW_LEVEL[above];
    } else {
      const atOrAbove = G.f.findIndex((g) => g >= h);
      cur = atOrAbove < 0 ? 0 : HIGH_LEVEL[atOrAbove];
      const belowIdx = G.f.map((g, k) => (g < h ? k : -1)).filter((k) => k >= 0);
      next = belowIdx.length ? HIGH_LEVEL[Math.max(...belowIdx)] : 100;
    }
    const ok = cur >= P ? true : next < P ? false : null;
    if (ok === null) continue;
    const text = `Mindestens ${P} % der Werte von ${G.n} sind ${below ? `höchstens so groß wie ${MARK_LABEL[hk]}` : `größer oder gleich ${MARK_LABEL[hk]}`} von ${H.n}.`;
    if (seen.has(text)) continue;
    seen.add(text);
    const marks = `Marken ${G.n}: ${G.f.map(q).join(", ")}; ${H.n}: ${H.f.map(q).join(", ")}.`;
    pool.push({
      text, ok,
      msg: ok ? "Diese Aussage folgt sicher aus dem Boxplot." : "Diese Aussage folgt nicht sicher aus dem Boxplot.",
      why: ok ? `Gesichert sind mindestens ${cur} %. ${marks}` : `Gesichert sind höchstens ${next} %; mindestens ${P} % folgen nicht sicher. ${marks}`,
    });
  }
  const boxIn = a.q1 >= b.q1 && a.q3 <= b.q3;
  pool.push({ text: `Die Box von ${nameA} liegt vollständig innerhalb der Box von ${nameB}.`, ok: boxIn, msg: "Vergleiche die Kanten Q₁ und Q₃ beider Boxen.", why: `Box ${nameA}: ${q(a.q1)} bis ${q(a.q3)}; Box ${nameB}: ${q(b.q1)} bis ${q(b.q3)}.` });
  pool.push({ text: `${nameA} hat die größere Spannweite.`, ok: rangeOf(a, outA) > rangeOf(b), msg: "Vergleiche die Antennen und zähle den Ausreißer mit.", why: `Spannweite ${nameA}: ${q(a.min)} bis ${q(Math.max(a.max, outA))} = ${q(rangeOf(a, outA))}; ${nameB}: ${q(b.min)} bis ${q(b.max)} = ${q(rangeOf(b))}.` });
  return pool;
}

const boxVergleichen = block("boxplot-vergleichen", (level, rng) => {
  const ctx = pick(rng, BOX_CTX);
  const step = pick(rng, ctx.steps);
  const nameA = `${ctx.noun} A`, nameB = `${ctx.noun} B`;
  if (level === 1) {
    const { a, b } = retry(() => {
      const a = fiveOnGrid(rng, ctx, step), b = fiveOnGrid(rng, ctx, step);
      return Math.abs(a.median - b.median) >= 2 * step && Math.abs(rangeOf(a) - rangeOf(b)) >= 0 ? { a, b } : null;
    });
    const axis = axisAround(rng, [...fiveArr(a), ...fiveArr(b)], step, ctx.axis);
    const box = boxPair(ctx, a, b, axis);
    const big = a.median > b.median ? 0 : 1;
    const maxBig = a.max > b.max ? 0 : a.max < b.max ? 1 : -1;
    const names = [nameA, nameB];
    const first = st(
      "Wähle die Gruppe mit dem größeren Median.",
      [P(ctx.pair), box, pickOne(rng, [
        { text: nameA, ok: big === 0, msg: maxBig === 0 && big === 1 ? `${nameA} hat zwar den größten Wert, aber der Median ist der Strich in der Box.` : "Vergleiche die Striche in den Boxen, nicht die Enden.", tag: maxBig === 0 ? "Maximum" : "falscher Vergleich", code: "boxvgl.lage" },
        { text: nameB, ok: big === 1, msg: maxBig === 1 && big === 0 ? `${nameB} hat zwar den größten Wert, aber der Median ist der Strich in der Box.` : "Vergleiche die Striche in den Boxen, nicht die Enden.", tag: maxBig === 1 ? "Maximum" : "falscher Vergleich", code: "boxvgl.lage" },
        { text: "beide gleich", msg: "Die Mediane liegen an verschiedenen Stellen der Skala.", tag: "gleich", code: "boxvgl.lage" },
      ])],
      `Der Median ist der Strich in der Box. Welcher Strich liegt auf der Skala von ${de(axis.min)} bis ${de(axis.max)} weiter rechts?`,
      `Median ${nameA}: ${q(a.median)}, Median ${nameB}: ${q(b.median)}. Größer: ${names[big]}.`,
      [
        WS("Mediane finden", "Der Median ist der Strich innerhalb der Box. Suche ihn bei beiden Gruppen und lies ihn an der Skala ab.", [`Median ${nameA}: ${q(a.median)}`, `Median ${nameB}: ${q(b.median)}`], [box]),
        W("Vergleichen", `Der größere Median liegt weiter rechts auf der Skala. Nicht die Enden der Antennen vergleichen: Sie zeigen nur Minimum und Maximum.`, [`${q(Math.max(a.median, b.median))} > ${q(Math.min(a.median, b.median))}`]),
        W("Ergebnis", `${names[big]} hat den größeren Median.`),
      ],
    );
    const diff = r(Math.abs(a.median - b.median));
    const second = st(
      "Bestimme den Unterschied der beiden Mediane.",
      [box, P(`Die Mediane unterscheiden sich um `, gapOf(diff, { width: 4, unit: ctx.unit, mistakes: [mis(r(Math.abs(a.max - b.max)), "Das ist der Unterschied der Maxima. Gesucht sind die Mediane (Striche in den Boxen).", { tag: "Maxima", code: "boxvgl.lage" }), mis(r(Math.abs(a.q3 - b.q3)), "Das ist der Unterschied von Q₃. Gesucht sind die Mediane (Striche in den Boxen).", { tag: "Q₃" })].filter((m) => m.value !== diff && m.value > 0) }), ".")],
      `Die Skala reicht von ${de(axis.min)} bis ${de(axis.max)}. Wie weit liegen die Striche der beiden Boxen auseinander?`,
      `${q(Math.max(a.median, b.median))} − ${q(Math.min(a.median, b.median))} = ${q(diff)}.`,
      [
        W("Mediane ablesen", "Lies den Strich in jeder Box an der Skala ab.", [`Median ${nameA}: ${q(a.median)}`, `Median ${nameB}: ${q(b.median)}`]),
        W("Differenz bilden", "Unterschied = größerer Median minus kleinerer Median.", [`${q(Math.max(a.median, b.median))} − ${q(Math.min(a.median, b.median))} = ${q(diff)}`]),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  if (level === 2) {
    const wantTrap = rng() < 0.6, wantOverlap = rng() < 0.5;
    const { a, b } = retry(() => {
      const a = fiveOnGrid(rng, ctx, step, 12), b = fiveOnGrid(rng, ctx, step, 12);
      const ia = iqrOf(a), ib = iqrOf(b);
      if (Math.abs(ia - ib) < step) return null;
      const trap = (rangeOf(a) > rangeOf(b)) !== (ia > ib) && rangeOf(a) !== rangeOf(b);
      const touching = Math.max(a.q1, b.q1) === Math.min(a.q3, b.q3);
      return trap === wantTrap && !touching && (Math.max(a.q1, b.q1) < Math.min(a.q3, b.q3)) === wantOverlap ? { a, b } : null;
    });
    const axis = axisAround(rng, [...fiveArr(a), ...fiveArr(b)], step, ctx.axis);
    const box = boxPair(ctx, a, b, axis);
    const ia = iqrOf(a), ib = iqrOf(b);
    const first = st(
      "Bestimme die beiden Quartilsabstände.",
      [P(ctx.pair), box, P(`Quartilsabstand ${nameA}: `, gapOf(ia, { width: 4, mistakes: [mis(rangeOf(a), "Das ist die Spannweite (mit Antennen). Der Quartilsabstand ist die Länge der Box.", { tag: "Spannweite", code: "box.spannweite" })] }), `   ${nameB}: `, gapOf(ib, { width: 4, mistakes: [mis(rangeOf(b), "Das ist die Spannweite (mit Antennen). Der Quartilsabstand ist die Länge der Box.", { tag: "Spannweite", code: "box.spannweite" })] }))],
      `Auf der Skala von ${de(axis.min)} bis ${de(axis.max)}: Wie lang ist die Box von ${nameA} und die von ${nameB}?`,
      `${nameA}: ${q(a.q3)} − ${q(a.q1)} = ${q(ia)}; ${nameB}: ${q(b.q3)} − ${q(b.q1)} = ${q(ib)}.`,
      [
        WS("Kanten der Boxen ablesen", "Der Quartilsabstand ist die Länge der Box, also Q₃ minus Q₁. Lies bei beiden Gruppen die Kanten an der Skala ab.", [`${nameA}: Q₁ = ${q(a.q1)}, Q₃ = ${q(a.q3)}`, `${nameB}: Q₁ = ${q(b.q1)}, Q₃ = ${q(b.q3)}`], [box]),
        W("Differenzen bilden", "Länge der Box = Q₃ − Q₁, für jede Gruppe einzeln.", [`${nameA}: ${q(a.q3)} − ${q(a.q1)} = ${q(ia)}`, `${nameB}: ${q(b.q3)} − ${q(b.q1)} = ${q(ib)}`]),
        W("Nicht verwechseln", "Die Antennen zählen nicht mit. Mit ihnen wäre es die Spannweite."),
      ],
    );
    const moreSpread = ia > ib ? 0 : 1, rangeMore = rangeOf(a) > rangeOf(b) ? 0 : 1;
    const overlap = Math.max(a.q1, b.q1) < Math.min(a.q3, b.q3);
    const selSpread = sel([`bei ${nameA} größer`, `bei ${nameB} größer`, "bei beiden gleich"], moreSpread);
    if (wantTrap || rangeMore !== moreSpread) selSpread.mistakes = [{ option: rangeMore, message: `Das gilt für die Spannweite. Hier zählt die Streuung der mittleren 50 %, also die Länge der Boxen.`, tag: "Spannweite", code: "boxvgl.spannweite", why: "Die Antennen zeigen nur die äußersten Werte; der Quartilsabstand beschreibt die Streuung in der Mitte.", rule: "Streuung der mittleren 50 %: Quartilsabstand (Länge der Box)", next: "Vergleiche die Längen der Boxen." }];
    const selOverlap = sel(["überlappen sich", "überlappen sich nicht"], overlap ? 0 : 1);
    const second = st(
      "Wähle die richtigen Aussagen.",
      [box, P("Die Streuung der mittleren 50 % der Werte ist ", selSpread, "."), P("Die Boxen der beiden Gruppen ", selOverlap, ".")],
      `Vergleiche die Boxlängen auf der Skala von ${de(axis.min)} bis ${de(axis.max)}. Überdecken sich die beiden Bereiche?`,
      `Quartilsabstände: ${q(ia)} und ${q(ib)}; die Boxen ${overlap ? "überlappen sich" : "überlappen sich nicht"}.`,
      [
        W("Streuung der mittleren 50 %", `Die Länge der Box beschreibt, wie weit die mittleren 50 % der Werte streuen. Größere Box heißt größere Streuung. ${nameA}: ${q(ia)}, ${nameB}: ${q(ib)}.`, [`${q(Math.max(ia, ib))} > ${q(Math.min(ia, ib))}`]),
        W("Spannweite abgrenzen", `Die Spannweite (mit Antennen) kann ein anderes Bild geben${rangeMore !== moreSpread ? ": Hier ist sie bei " + (rangeMore === 0 ? nameA : nameB) + " größer, die Box aber bei " + (moreSpread === 0 ? nameA : nameB) : ""}. Für die Streuung der mittleren 50 % zählt nur die Box.`),
        W("Überlappung", `Prüfe, ob sich die Boxen auf der Skala überdecken: Es kommt darauf an, ob der Bereich von Q₁ bis Q₃ der einen Box den der anderen berührt oder durchdringt. Die Boxen ${overlap ? "überlappen sich" : "überlappen sich nicht"}.`, [`${nameA}: ${q(a.q1)} bis ${q(a.q3)}`, `${nameB}: ${q(b.q1)} bis ${q(b.q3)}`]),
      ],
    );
    return { context: ctx.key, steps: [first, second] };
  }
  // Stufe 3: Ausreißer in A
  const made = retry(() => {
    const a = fiveOnGrid(rng, ctx, step, 12), b = fiveOnGrid(rng, ctx, step, 12);
    const ia = iqrOf(a), ib = iqrOf(b);
    if (!(a.max <= a.q3 + 1.5 * ia && a.min >= a.q1 - 1.5 * ia && b.max <= b.q3 + 1.5 * ib && b.min >= b.q1 - 1.5 * ib)) return null;
    const out = a.max + step * randInt(rng, 2, 4);
    if (out <= a.q3 + 1.5 * ia) return null;
    return { a, b, out };
  });
  const { a, b, out } = made;
  const axis = axisAround(rng, [...fiveArr(a), ...fiveArr(b), out], step, ctx.axis);
  const box = boxPair(ctx, a, b, axis, [out]);
  const pool = claimPool(rng, a, b, nameA, nameB, out);
  const mc = retry(() => {
    const chosen = sample(rng, pool, 4);
    if (!chosen.some((x) => x.ok) || !chosen.some((x) => !x.ok)) return null;
    const options = shuffle(rng, chosen);
    return {
      t: "choice", options: options.map((x) => x.text), answer: options.flatMap((x, i) => (x.ok ? [i] : [])), multiple: true,
      mistakes: options.map((x, option) => ({
        option,
        message: x.msg ?? (x.ok ? "Diese Aussage folgt sicher aus den Boxplots." : "Diese Aussage folgt nicht sicher aus den Boxplots."),
        ...(x.why ? { why: x.why } : {}),
      })),
    } as Extract<Content, { t: "choice" }>;
  });
  const first = st(
    "Wähle alle Aussagen, die zu den Boxplots passen.",
    [P(ctx.pair), box, mc],
    `Prüfe die Aussagen an den Marken von ${nameA} (${fiveArr(a).map(q).join(", ")}). Wie viele Viertel liegen unter einer genannten Marke?`,
    `Marken A: ${fiveArr(a).map(q).join(", ")} (Ausreißer ${q(out)}); Marken B: ${fiveArr(b).map(q).join(", ")}.`,
    [
      WS("Marken ablesen", "Lies bei beiden Boxplots die fünf Marken ab. Zwischen je zwei benachbarten Marken liegt etwa ein Viertel der Werte.", [`${nameA}: ${fiveArr(a).map(q).join(", ")} (Ausreißer ${q(out)})`, `${nameB}: ${fiveArr(b).map(q).join(", ")}`], [box]),
      W("Sicher folgt nur, was die Marken hergeben", "Zum Beispiel sind mindestens 25 % der Werte höchstens so groß wie Q₁, mindestens 50 % höchstens so groß wie der Median, mindestens 75 % höchstens so groß wie Q₃. Ebenso nach oben. Mehr lässt sich aus einem Boxplot nicht mit Sicherheit sagen."),
      ...(mc.options as string[]).map((text) => { const x = pool.find((y) => y.text === text); return W("Aussage prüfen", `${text} – ${x?.ok ? "Das folgt sicher aus den Boxplots." : "Das folgt nicht sicher aus den Boxplots."} ${x?.why ?? ""}`); }),
    ],
  );
  const spanA = r(out - a.min), iqrA = iqrOf(a);
  const second = hr(
    st(
      `Bestimme Spannweite und Quartilsabstand von ${nameA}. Der Punkt ist ein einzelner Wert außerhalb der Antennen.`,
      [box, P("Spannweite: ", gapOf(spanA, { width: 4, mistakes: [mis(r(a.max - a.min), "Hier fehlt der Ausreißer. Die Spannweite reicht vom kleinsten bis zum größten Wert – der Punkt gehört dazu.", { tag: "ohne Ausreißer", code: "boxvgl.ausreisser" })] }), "   Quartilsabstand: ", gapOf(iqrA, { width: 4, mistakes: [mis(spanA, "Das ist die Spannweite. Der Quartilsabstand ist die Länge der Box.", { tag: "Spannweite", code: "box.spannweite" })] }))],
      `Der Punkt bei ${q(out)} ist der größte Wert. Welchen Abstand bildest du für die Spannweite, welchen für den Quartilsabstand?`,
      `Spannweite ${q(out)} − ${q(a.min)} = ${q(spanA)}; Quartilsabstand ${q(a.q3)} − ${q(a.q1)} = ${q(iqrA)}.`,
      [
        WS("Spannweite", `Die Spannweite reicht vom kleinsten bis zum größten Wert. Der Punkt ist ein einzelner Wert außerhalb der Antennen – er ist der größte Wert von ${nameA}.`, [`${q(out)} − ${q(a.min)} = ${q(spanA)}`], [box]),
        W("Quartilsabstand", "Der Quartilsabstand ist die Länge der Box: Q₃ minus Q₁. Der Ausreißer gehört nicht zur Box.", [`${q(a.q3)} − ${q(a.q1)} = ${q(iqrA)}`]),
      ],
    ),
    (() => {
      const without = r(a.max - a.min);
      if (without === iqrA || sameDigits(q(without), q(iqrA))) {
        return `Die Antenne reicht bis ${q(a.max)}, der Punkt bei ${q(out)} liegt noch weiter rechts. Nimm den größten Wert für die Spannweite.`;
      }
      return `Bis ${q(a.max)} reicht die Antenne: ${q(a.max)} − ${q(a.min)} = ${q(without)}. Der Punkt bei ${q(out)} liegt noch weiter rechts.`;
    })(),
  );
  const third = st(
    `Wähle die richtige Aussage zum Ausreißer bei ${nameA}.`,
    [pickOne(rng, [
      { text: "Der Quartilsabstand ändert sich durch den Ausreißer nicht.", ok: true },
      { text: "Die Spannweite ändert sich durch den Ausreißer nicht.", msg: "Die Spannweite reicht bis zum Ausreißer und wächst dadurch stark.", tag: "Spannweite", code: "boxvgl.ausreisser" },
      { text: "Quartilsabstand und Spannweite ändern sich beide stark.", msg: "Der Quartilsabstand hängt nur von den mittleren 50 % der Werte ab, der Ausreißer liegt außerhalb.", tag: "Quartilsabstand", code: "boxvgl.ausreisser" },
      { text: "Der Median liegt jetzt beim Ausreißer.", msg: "Der Median ist der mittlere Wert der geordneten Daten. Ein einzelner Ausreißer verschiebt ihn kaum.", tag: "Median", code: "boxvgl.ausreisser" },
    ])],
    `Beim Punkt ${q(out)} außerhalb der Antennen: Prüfe, welche Marken sich gegenüber dem Boxplot ohne ihn verschieben.`,
    `Der Ausreißer vergrößert die Spannweite auf ${q(spanA)}; der Quartilsabstand bleibt ${q(iqrA)}.`,
    [
      W("Spannweite", `Die Spannweite hängt vom kleinsten und vom größten Wert ab. Der Ausreißer ist der größte Wert, er vergrößert die Spannweite stark: ohne ihn ${q(r(a.max - a.min))}, mit ihm ${q(spanA)}.`, [`${q(a.max)} − ${q(a.min)} = ${q(r(a.max - a.min))}`, `${q(out)} − ${q(a.min)} = ${q(spanA)}`]),
      W("Quartilsabstand", `Der Quartilsabstand hängt nur von Q₁ und Q₃ ab, also von den mittleren 50 % der Werte. Der Ausreißer liegt außerhalb und verschiebt diese Marken nicht.`, [`${q(a.q3)} − ${q(a.q1)} = ${q(iqrA)} (mit und ohne Ausreißer)`]),
      W("Ergebnis", "Der Quartilsabstand ändert sich durch den Ausreißer nicht; die Spannweite wächst stark."),
    ],
  );
  return { context: ctx.key, steps: [first, second, third] };
});



export const k11KlassiertBlocks: BlockDef[] = texFixBlocks([klassenBilden, dichte, flaeche, lesen, zeichnen, darstellung, mittel, streuung, fuenfWerte, boxLesen, boxZeichnen, boxVergleichen]);
