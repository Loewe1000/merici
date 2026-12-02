// Klasse 10 · Kapitel 6 Periodische Vorgänge (6.1–6.5, Streifzug Paare suchen)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md. Graphen im Koordinatensystem (coord.graphs, x-Achse in Grad
// oder in Vielfachen von π), Sinuskurven ziehen (coord.draw), Regler ohne Zahl (coord.sliders), Einheitskreis (unitcircle),
// Grafik-Kärtchen (choice.cards, match.rightCards), π-Vielfache als Bruch-Gruppe „☐/☐ π“, Lösungsmengen (solset).
// Taschenrechner-Aufgaben mit Rundungsvorgabe; GeoGebra-Regression (sinmodell-regression, schwer) mit Einfügen-Feldern.

import { texNum } from "@schule/luecken/src/content/math";
import { lenPick } from "./util-k10-k7";
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Pt, Rng, SelectGap, SketchContent, SketchItem, SliderGap, Step } from "../types";
import {
  clean, clip, coin, cosD, rad, fracOf, fracText, piAdd, deg, degCoord, degFn, degTex, degToPi, drawSin, fixed, fixedChoice, fmt, LETTERS, mathOf, mk, multiChoice,
  norm360, num, numTex, pick, piCoord, piField, piMul, piPieces, piPlain, piq, piStr, piTex, piVal, polyAt,
  randInt, readGap, repeatPeriod, retry, roundGap, roundTo, sample, sel, shuffle, shuffledChoice, sinD, sinFn, sinTex, step,
  text, wl, type Coord, type Draft, type PiQ, type SinP,
} from "./util-k10-k6";
import { texFixBlocks } from "./util-texfix";
import { keyless } from "@schule/luecken/src/content/helpers";
import { fan } from "@schule/luecken/src/content/sketchkit";

const ALL: Level[] = [1, 2, 3];
const $ = (tex: string) => `$${tex}$`;
const tbl = (head: Inline[][], rows: Inline[][][], rowHeads = true): Content => ({ t: "table", head, rows, rowHeads });
const PM = ["+", "−"];

// ===========================================================================
// 6.1 Periodische Vorgänge

/** kleines Kärtchen-Fenster */
const cardWin = { xMin: 0, xMax: 8, yMin: -4, yMax: 4 };
const cardOf = (extra: Partial<Coord>): Coord => ({ t: "coord", ...cardWin, xLabel: "t", yLabel: "y", ...extra });

// periode-erkennen -----------------------------------------------------------

type Shape = { card: Coord; periodic: boolean; name: string; msg: string };

function nonPeriodicShape(rng: Rng, kind: number): Shape {
  if (kind === 0) {
    const m = pick(rng, [0.5, 0.75, 1]) * (coin(rng) ? 1 : -1);
    const b = m > 0 ? randInt(rng, -3, -1) : randInt(rng, 1, 3);
    return { card: cardOf({ graphs: [{ fn: `${m}*x+(${b})` }] }), periodic: false, name: "Gerade", msg: "Eine Gerade steigt oder fällt immer weiter – kein Wert kommt wieder." };
  }
  if (kind === 1) {
    const d = randInt(rng, 3, 5), e = randInt(rng, -3, -1), a = pick(rng, [0.25, 0.4, 0.5]);
    return { card: cardOf({ graphs: [{ fn: `${a}*(x-${d})^2+(${e})` }] }), periodic: false, name: "Parabel", msg: "Die Parabel fällt einmal und steigt dann immer weiter – das wiederholt sich nicht." };
  }
  if (kind === 2) {
    const a = pick(rng, [0.3, 0.5]), b = pick(rng, [1.4, 1.5, 1.6]);
    return { card: cardOf({ graphs: [{ fn: `${a}*${b}^x-3` }] }), periodic: false, name: "Exponentialkurve", msg: "Die Kurve wächst immer schneller – die Werte wiederholen sich nicht." };
  }
  // gedämpfte Schwingung
  const p = pick(rng, [2, 4]);
  return { card: cardOf({ graphs: [{ fn: `3.5*0.7^x*sin(${clean((2 * Math.PI) / p)}*x)` }] }), periodic: false, name: "gedämpfte Schwingung", msg: "Die Ausschläge werden immer kleiner – die Werte wiederholen sich nicht genau." };
}

function sineShape(rng: Rng): Shape {
  const a = pick(rng, [1, 1.5, 2, 2.5, 3]), p = pick(rng, [2, 4, 8]), d = pick(rng, [-1, 0, 0, 1]);
  const c = pick(rng, [0, 1, 2]);
  return { card: cardOf({ graphs: [{ fn: sinFn({ a, b: (2 * Math.PI) / p, c, d: Math.abs(d) + a > 3.8 ? 0 : d }) }] }), periodic: true, name: "Sinuskurve", msg: "Hier wiederholt sich das Muster immer wieder – das ist periodisch." };
}

/** Zickzack, Rechteck, Sägezahn (periodisch) bzw. Treppe, einmaliger Ausschlag (nicht periodisch) */
function polyShape(rng: Rng, kind: number): Shape {
  const lines = (points: Pt[]): Partial<Coord> => ({ lines: [{ points }] });
  if (kind === 0) {
    const p = pick(rng, [2, 4]), lo = randInt(rng, -3, -1), hi = randInt(rng, 1, 3);
    return { card: cardOf(lines(repeatPeriod([[0, lo], [p / 2, hi], [p, lo]], p, 0, 8))), periodic: true, name: "Zickzack", msg: "Auch ein Zickzack ist periodisch, wenn sich dasselbe Stück immer wiederholt." };
  }
  if (kind === 1) {
    const p = pick(rng, [2, 4]), lo = randInt(rng, -3, -1), hi = randInt(rng, 1, 3);
    return { card: cardOf(lines(repeatPeriod([[0, lo], [0, hi], [p / 2, hi], [p / 2, lo], [p, lo]], p, 0, 8))), periodic: true, name: "Rechteck", msg: "Die Stufen wiederholen sich immer gleich – auch das ist periodisch." };
  }
  if (kind === 2) {
    const p = pick(rng, [2, 4]), lo = randInt(rng, -3, -1), hi = randInt(rng, 1, 3);
    return { card: cardOf(lines(repeatPeriod([[0, lo], [p, hi], [p, lo]], p, 0, 8))), periodic: true, name: "Sägezahn", msg: "Langsam hoch, schnell runter, immer gleich – das ist periodisch." };
  }
  if (kind === 3) {
    const w = pick(rng, [1, 2]), h = w === 1 ? 0.75 : pick(rng, [1, 1.5]);
    const pts: Pt[] = [];
    let y = -3;
    for (let x = 0; x <= 8; x += w) { pts.push([x, y]); if (x + w <= 8) pts.push([x + w, y]); y += h; if (y > 4) break; }
    const steps: Pt[] = [];
    for (let i = 0; i < pts.length; i++) { steps.push(pts[i]); }
    return { card: cardOf(lines(clip(steps, 0, 8))), periodic: false, name: "Treppe", msg: "Die Stufen sind gleich lang, aber die Werte steigen immer weiter – nichts wiederholt sich." };
  }
  const x0 = randInt(rng, 2, 5), h = randInt(rng, 2, 3), base = randInt(rng, -2, 0);
  return { card: cardOf(lines([[0, base], [x0, base], [x0 + 0.5, base + h + 1], [x0 + 1, base - 1], [x0 + 1.5, base], [8, base]])), periodic: false, name: "einmaliger Ausschlag", msg: "Ein einziger Ausschlag wiederholt sich nicht – das ist nicht periodisch." };
}

const EVERYDAY: { text: string; ok: boolean; msg: string }[] = [
  { text: "Höhe einer Gondel im Riesenrad bei gleichmäßiger Fahrt", ok: true, msg: "Nach jeder Umdrehung ist die Gondel wieder in derselben Höhe." },
  { text: "Wasserstand im Hafen bei Ebbe und Flut", ok: true, msg: "Ebbe und Flut wechseln sich in (fast) gleichen Abständen ab." },
  { text: "Tageslänge im Laufe mehrerer Jahre", ok: true, msg: "Jedes Jahr wiederholt sich derselbe Verlauf der Tageslänge." },
  { text: "Lage des Pendels einer Standuhr", ok: true, msg: "Das Pendel schwingt immer gleich hin und her." },
  { text: "Höhe eines Ventils am Fahrradreifen bei gleichmäßiger Fahrt", ok: true, msg: "Nach jeder Radumdrehung ist das Ventil wieder unten." },
  { text: "Stand des Minutenzeigers einer Uhr", ok: true, msg: "Jede Stunde steht der Zeiger wieder an derselben Stelle." },
  { text: "Temperatur einer Tasse Tee, die auf dem Tisch abkühlt", ok: false, msg: "Der Tee wird immer kälter – er wird nicht von selbst wieder warm." },
  { text: "Körpergröße eines Kindes von 5 bis 15 Jahren", ok: false, msg: "Ein Kind wächst – die Größe kommt nicht wieder zurück." },
  { text: "Kontostand beim Sparen mit festem Betrag jeden Monat", ok: false, msg: "Der Kontostand steigt immer weiter – das wiederholt sich nicht." },
  { text: "Höhe eines Balls, der einmal nach oben geworfen wird", ok: false, msg: "Ein einzelner Wurf ist ein einmaliger Vorgang." },
  { text: "Zahl der Einwohner einer wachsenden Stadt", ok: false, msg: "Die Zahl wächst – die Werte wiederholen sich nicht." },
  { text: "Höhe eines Springballs, der immer niedriger springt", ok: false, msg: "Die Sprünge werden kleiner – die Höhen wiederholen sich nicht genau." },
];

function periodeErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const variant = randInt(rng, 0, 3);
    const kinds = sample(rng, variant === 1 ? [0, 1, 2, 3] : [0, 0, 1, 2], variant === 2 ? 2 : 3);
    const shapes = shuffle(rng, [sineShape(rng), ...(variant === 2 ? [sineShape(rng)] : []), ...kinds.map((k) => nonPeriodicShape(rng, k))]);
    const answer = shapes.map((s, i) => (s.periodic ? i : -1)).filter((i) => i >= 0);
    const options = LETTERS.slice(0, 4);
    return {
      steps: [step("Welche Graphen zeigen einen periodischen Vorgang? Wähle alle passenden.", [{ t: "choice", options, answer, multiple: true, cards: shapes.map((s) => s.card), mistakes: shapes.map((s, i) => ({ option: i, message: s.msg })) }],
        `Geh die ${shapes.length} Graphen durch: Kommt nach einem festen Abschnitt genau dasselbe Stück wieder?`,
        `Periodisch: ${answer.map((i) => options[i]).join(" und ")}. Die anderen Graphen steigen, fallen, wachsen immer weiter oder werden immer flacher.`,
        [wl("Muster suchen", "Ich prüfe bei jedem Graphen, ob sich ein Stück des Verlaufs immer wieder gleich wiederholt."), wl("Entscheiden", `Nur bei ${answer.map((i) => options[i]).join(" und ")} kommt nach einem festen Abstand wieder derselbe Verlauf.`)])],
    };
  }
  if (level === 2) {
    const pool = shuffle(rng, [0, 1, 2, 3, 4, 5]);
    const chosen = retry(() => { const s = sample(rng, pool, 4); const per = s.filter((k) => k <= 2).length; return per >= 1 && per <= 3 ? s : null; });
    const shapes = chosen.map((k) => (k <= 4 ? polyShape(rng, k) : nonPeriodicShape(rng, 3)));
    const options = LETTERS.slice(0, 4);
    const answer = shapes.map((s, i) => (s.periodic ? i : -1)).filter((i) => i >= 0);
    return {
      steps: [step("Welche Graphen zeigen einen periodischen Vorgang? Wähle alle passenden.", [{ t: "choice", options, answer, multiple: true, cards: shapes.map((s) => s.card), mistakes: shapes.map((s, i) => ({ option: i, message: s.msg })) }],
        "Beginne bei Karte A: Kommt bei den 4 Graphen nach einem festen Abstand dasselbe Stück wieder?",
        `Periodisch: ${answer.map((i) => `${options[i]} (${shapes[i].name})`).join(", ")}. Nicht periodisch: ${shapes.map((s, i) => (s.periodic ? "" : `${options[i]} (${s.name})`)).filter(Boolean).join(", ")}.`,
        [wl("Wiederholung prüfen", "Periodisch ist ein Vorgang, wenn nach einem festen Abstand (der Periode) wieder genau dieselben Werte kommen – die Form darf eckig sein."), wl("Entscheiden", shapes.map((s, i) => `${options[i]}: ${s.name} – ${s.periodic ? "periodisch" : "nicht periodisch"}`).join("; ") + ".")])],
    };
  }
  // Stufe 3: Herzschlag-Messreihe oder Alltagsbeispiele
  if (coin(rng)) {
    const regular = coin(rng);
    const gap = pick(rng, [0.8, 0.9, 1, 0.75]);
    const n = 5;
    const times: number[] = [];
    let t = 0.3;
    const skip = randInt(rng, 1, n - 2);
    for (let i = 0; i < n; i++) { times.push(clean(t)); t += regular ? gap : i === skip ? gap * 1.8 : gap * pick(rng, [0.7, 1, 1.2]); }
    const pts: Pt[] = [[0, 0]];
    for (const s of times) {
      const h = regular ? pick(rng, [2.8, 3, 3.2]) : pick(rng, [2.6, 3, 3.3]);
      pts.push([clean(s), 0], [clean(s + 0.05), -0.5], [clean(s + 0.1), h], [clean(s + 0.15), -1], [clean(s + 0.2), 0], [clean(s + 0.4), 0.5], [clean(s + 0.5), 0]);
    }
    const xMax = Math.ceil(t + 0.2);
    pts.push([xMax, 0]);
    const graph: Coord = { t: "coord", xMin: 0, xMax, xStep: 0.5, xLabelEvery: 1, yMin: -2, yMax: 4, xLabel: "Zeit in s", yLabel: "Spannung in mV", lines: [{ points: clip(pts, 0, xMax) }] };
    const correct = regular ? "Annähernd periodisch – die Ausschläge folgen in gleichen Abständen." : "Nicht periodisch – die Abstände zwischen den Ausschlägen sind verschieden.";
    const wrong = [
      { text: regular ? "Nicht periodisch – die Abstände zwischen den Ausschlägen sind verschieden." : "Annähernd periodisch – die Ausschläge folgen in gleichen Abständen.", msg: regular ? "Miss die Abstände von Spitze zu Spitze – sind sie wirklich verschieden?" : "Miss die Abstände von Spitze zu Spitze – einer passt nicht." },
      { text: "Nicht periodisch – die Spitzen sind nicht alle genau gleich hoch.", msg: "Bei Messwerten gibt es immer kleine Schwankungen. Entscheidend ist, ob sich der Verlauf in gleichen Abständen wiederholt." },
      { text: "Periodisch – es gibt mehrere gleiche Ausschläge.", msg: "Gleiche Ausschläge allein reichen nicht – sie müssen in gleichen Abständen kommen." },
    ];
    return {
      context: "herz: ekg",
      intro: [text("Ein Messgerät zeichnet den Herzschlag auf. Jede Spitze ist ein Schlag.")],
      steps: [step("Beurteile die Messreihe.", [graph, shuffledChoice(rng, correct, wrong)],
        `Miss die ${n - 1} Abstände zwischen den Spitzen: Sind sie gleich lang${regular ? ", auch wenn die Höhen leicht schwanken" : ", auch bei kleinen Höhenunterschieden"}?`,
        regular ? `Die Spitzen folgen alle ${fmt(gap)} s aufeinander – der Herzschlag ist annähernd periodisch.` : "Ein Abstand zwischen zwei Spitzen ist deutlich länger als die anderen – die Messreihe ist nicht periodisch.",
        [wl("Abstände messen", `Ich lese ab, wann die Spitzen kommen: ${times.map((s) => fmt(clean(s + 0.1))).join(" s, ")} s.`), wl("Entscheiden", regular ? "Die Abstände sind gleich, die Höhen schwanken nur leicht: annähernd periodisch." : "Die Abstände sind verschieden: nicht periodisch.")])],
    };
  }
  const items = retry(() => { const s = sample(rng, EVERYDAY, 5); const k = s.filter((x) => x.ok).length; return k >= 2 && k <= 3 ? s : null; });
  return {
    context: "alltag: beispiele",
    steps: [step("Welche Vorgänge sind periodisch? Wähle alle passenden.", [multiChoice(rng, items)],
      `Geh die ${items.length} Vorgänge durch: Kommen nach einer festen Zeit immer wieder dieselben Werte?`,
      `Periodisch: ${items.filter((x) => x.ok).map((x) => x.text).join("; ")}.`,
      [wl("Wiederholung prüfen", "Ein Vorgang ist periodisch, wenn sich seine Werte nach einer festen Zeit (der Periode) immer wieder genauso wiederholen."), wl("Entscheiden", items.map((x) => `${x.text}: ${x.ok ? "periodisch" : "nicht periodisch"}`).join("; ") + ".")])],
  };
}

// periode-ablesen ------------------------------------------------------------

const ABLESEN_CTX = [
  { key: "pendel", intro: "Die Auslenkung eines Pendels aus der Ruhelage wird gemessen.", x: "Zeit in s", y: "Auslenkung in cm", xu: "s", yu: "cm", zero: true },
  { key: "schaukel", intro: "Die Auslenkung einer Schaukel aus der Ruhelage wird aufgezeichnet.", x: "Zeit in s", y: "Auslenkung in dm", xu: "s", yu: "dm", zero: true },
  { key: "boje", intro: "Eine Boje schaukelt auf den Wellen auf und ab.", x: "Zeit in s", y: "Höhe über dem Hafengrund in m", xu: "s", yu: "m", zero: false },
  { key: "kolben", intro: "Ein Kolben in einer Pumpe bewegt sich gleichmäßig auf und ab.", x: "Zeit in s", y: "Höhe über dem Boden in cm", xu: "s", yu: "cm", zero: false },
  { key: "feder", intro: "Ein Gewicht schwingt an einer Feder auf und ab.", x: "Zeit in s", y: "Höhe über dem Tisch in cm", xu: "s", yu: "cm", zero: false },
  { key: "wippe", intro: "Ein Kind wippt auf einer Federwippe auf dem Spielplatz vor und zurück.", x: "Zeit in s", y: "Auslenkung aus der Ruhelage in dm", xu: "s", yu: "dm", zero: true },
];

function periodeAblesen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const ctx = pick(rng, ABLESEN_CTX.filter((c) => (level === 1 ? c.zero : !c.zero)));
    const p = pick(rng, [2, 3, 4, 5, 6, 8]);
    const a = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5]);
    const d = level === 1 ? 0 : a + pick(rng, [0.5, 1, 1.5, 2, 3]);
    const c = pick(rng, [0, 1, p / 2]);
    const xMax = p * (p <= 4 ? 3 : 2);
    const yMin = level === 1 ? Math.floor(d - a - 1) : 0, yMax = Math.ceil(d + a + 1);
    const graph: Coord = { t: "coord", xMin: 0, xMax, yMin, yMax, yStep: 0.5, yLabelEvery: 1, xLabel: ctx.x, yLabel: ctx.y, graphs: [{ fn: sinFn({ a, b: (2 * Math.PI) / p, c, d }) }] };
    const pMist: Mistake[] = [mk(p / 2, "Das ist der Abstand zweier Nullstellen bzw. Mitteldurchgänge – nur eine halbe Periode.", "Zwischen zwei benachbarten Durchgängen durch die Mittellinie liegt nur eine halbe Schwingung. Die Periode ist der Abstand bis zur nächsten GLEICHEN Stelle, z. B. von Hochpunkt zu Hochpunkt.", "periode.halbe")];
    const aMist: Mistake[] = [mk(2 * a, "Das ist der Abstand von größtem und kleinstem Wert – die Amplitude ist die Hälfte davon.", "Die Amplitude misst, wie weit der Graph höchstens von der Mittellinie abweicht, nicht den ganzen Abstand von oben nach unten.", "amplitude.doppelt")];
    if (d !== 0) aMist.push(mk(a + d, "Das ist der größte Wert. Miss die Amplitude von der Mittellinie aus.", `Die Mittellinie liegt nicht bei 0, sondern bei ${fmt(d)}. Die Amplitude ist der Abstand vom größten Wert zur Mittellinie.`, "amplitude.von-null"));
    return {
      context: "ablesen: " + ctx.key,
      intro: [text(ctx.intro)],
      steps: [step("Lies die Periode und die Amplitude ab.", [graph, text("Periode: ", readGap(p, 0.25, pMist, { unit: ctx.xu }), "     Amplitude: ", readGap(a, 0.1, aMist, { unit: ctx.yu }))],
        level === 1 ? `Vergleiche 2 benachbarte Hochpunkte: Ihr Abstand in ${ctx.xu} ist die Periode. Für die Amplitude miss von der Mittellinie bis zum Hochpunkt in ${ctx.yu}.` : `Periode: Abstand zweier Hochpunkte in ${ctx.xu}. Amplitude: Mittellinie zwischen größtem und kleinstem Wert, dann in ${ctx.yu} bis zum Hochpunkt messen.`,
        `Periode ${fmt(p)} ${ctx.xu}; größter Wert ${fmt(d + a)}, kleinster Wert ${fmt(d - a)}, Amplitude (${fmt(d + a)} − ${d - a < 0 ? `(${fmt(d - a)})` : fmt(d - a)}) : 2 = ${fmt(a)} ${ctx.yu}.`,
        [
          wl("Periode", `Von einem Hochpunkt zum nächsten sind es ${fmt(p)} ${ctx.xu}. Das ist die Periode.`),
          wl("Mittellinie", `Größter Wert ${fmt(d + a)}, kleinster Wert ${fmt(d - a)}: Die Mittellinie liegt bei ${fmt(d)}.`),
          wl("Amplitude", `Abstand vom größten Wert zur Mittellinie: ${fmt(d + a)} − ${d < 0 ? `(${fmt(d)})` : fmt(d)} = ${fmt(a)}.`),
        ])],
    };
  }
  // Stufe 3: Millisekunden, Periode über mehrere Wiederholungen
  const ctx = pick(rng, [
    { key: "generator", intro: "Ein Tongenerator erzeugt eine Wechselspannung.", y: "Spannung in V", yu: "V", as: [2, 3, 4, 5], ys: 1 },
    { key: "ton", intro: "Ein Mikrofon misst die Schwingung einer Gitarrensaite.", y: "Auslenkung in µm", yu: "µm", as: [4, 6, 8, 5], ys: 1 },
    { key: "lautsprecher", intro: "Die Membran eines Lautsprechers schwingt.", y: "Auslenkung in µm", yu: "µm", as: [3, 5, 6, 9], ys: 1 },
  ]);
  const [T, n] = pick(rng, [[10, 4], [6, 4], [12, 5], [9, 4], [15, 4], [7, 4], [8, 5], [6, 5], [12, 8], [14, 4]] as [number, number][]);
  const p = clean(T / n);
  const a = pick(rng, ctx.as);
  const d = 0;
  const yMin = d - a - ctx.ys * 2, yMax = d + a + ctx.ys * 2;
  const graph: Coord = { t: "coord", xMin: 0, xMax: T, xStep: T > 10 ? 1 : 0.5, xLabelEvery: 1, yMin: Math.floor(yMin / ctx.ys) * ctx.ys, yMax: Math.ceil(yMax / ctx.ys) * ctx.ys, yStep: ctx.ys, yLabelEvery: ctx.ys * 2, xLabel: "Zeit in ms", yLabel: ctx.y, graphs: [{ fn: sinFn({ a, b: (2 * Math.PI) / p, c: 0, d }) }] };
  return {
    context: "ms: " + ctx.key,
    intro: [text(ctx.intro)],
      steps: [{ ...step("Bestimme die Periode möglichst genau und lies die Amplitude ab.", [graph, text("Periode: ", readGap(p, 0.05, [mk(clean(T / (n - 1)), "Zähle noch einmal – es sind mehr Schwingungen.", undefined, "periode.zaehlen"), mk(clean(T / (n + 1)), "Zähle noch einmal – es sind weniger Schwingungen.", undefined, "periode.zaehlen"), mk(T, "Das ist die Dauer aller Schwingungen zusammen – teile durch ihre Anzahl.", undefined, "periode.gesamt")], { unit: "ms" }), " = ", num(p / 1000, { tolerance: 0.00005, mistakes: [mk(p / 100, "Rechne noch einmal um: 1 s = 1000 ms.", undefined, "einheit.ms"), mk(p * 1000, "Umgekehrt: Sekunden sind größer als Millisekunden, die Zahl wird kleiner.", undefined, "einheit.ms")], unit: "s" }), "     Amplitude: ", readGap(a, ctx.ys / 2, [mk(2 * a, "Das ist der Abstand von oben nach unten – die Amplitude ist die Hälfte.", undefined, "amplitude.doppelt")], { unit: ctx.yu }))],
      `Zähle die ganzen Schwingungen bis ${fmt(T)} ms. Teile diese Gesamtdauer durch ihre Anzahl.`,
      `${n} Schwingungen dauern ${fmt(T)} ms, also Periode ${fmt(T)} : ${n} = ${fmt(p)} ms = ${fmt(p / 1000)} s. Amplitude ${fmt(a)} ${ctx.yu}.`,
      [
        wl("Mehrere Perioden", `Ich zähle ${n} ganze Schwingungen von 0 bis ${fmt(T)} ms.`),
        wl("Mitteln", `Periode = ${fmt(T)} ms : ${n} = ${fmt(p)} ms.`),
        wl("Umrechnen", `1 ms = 0,001 s, also ${fmt(p)} ms = ${fmt(p / 1000)} s.`),
        wl("Amplitude", `Größter Wert ${fmt(d + a)}, Mittellinie ${fmt(d)}: Amplitude ${fmt(a)} ${ctx.yu}.`),
      ]), hintRetry: `Bis ${fmt(T)} ms sind es ${n} ganze Schwingungen. Wie viel Zeit gehört dann zu einer?` }],
  };
}

// periode-kreisbewegung ------------------------------------------------------

interface Wheel { key: string; intro: string; r: number; low: number; T: number; unit: string; tu: string; top: boolean }

function wheelOf(rng: Rng, level: Level): Wheel {
  const kind = level === 3 ? 0 : randInt(rng, 0, 3);
  if (kind === 0) {
    const r = pick(rng, [5, 6, 8, 10, 12, 15]), low = pick(rng, [1, 2, 3]);
    const T = level === 3 ? pick(rng, [6, 12, 18, 24]) : pick(rng, [4, 6, 8, 10, 12, 16, 20]);
    return { key: "riesenrad", intro: `Ein Riesenrad hat den Radius ${r} m. Die Gondel steigt unten in ${low} m Höhe ein. Eine Umdrehung dauert ${T} Minuten.`, r, low, T, unit: "m", tu: "min", top: false };
  }
  if (kind === 1) {
    const r = pick(rng, [1, 1.5, 2, 2.5]), mid = pick(rng, [20, 24, 30, 35]);
    return { key: "turmuhr", intro: `Der Minutenzeiger einer Turmuhr ist ${fmt(r)} m lang. Die Zeigerachse liegt ${mid} m über dem Boden. Zur vollen Stunde zeigt der Zeiger senkrecht nach oben.`, r, low: mid - r, T: 60, unit: "m", tu: "min", top: true };
  }
  if (kind === 2) {
    const r = pick(rng, [2, 2.5, 3, 4]), low = pick(rng, [0.5, 1]), T = pick(rng, [8, 12, 16]);
    return { key: "wasserrad", intro: `Ein Wasserrad hat den Radius ${fmt(r)} m. Die tiefste Stelle des Rads ist ${fmt(low)} m über dem Grund des Bachs. Eine Umdrehung dauert ${T} Sekunden. Beobachtet wird eine Schaufel, die zu Beginn ganz unten ist.`, r, low, T, unit: "m", tu: "s", top: false };
  }
  const r = pick(rng, [30, 32, 35, 36]), T = pick(rng, [0.4, 0.8, 1.2, 1.6]);
  return { key: "fahrrad", intro: `Ein Fahrradreifen hat den Radius ${r} cm. Das Ventil ist zu Beginn ganz unten am Boden. Eine Umdrehung dauert ${fmt(T)} Sekunden.`, r, low: 0, T, unit: "cm", tu: "s", top: false };
}

function periodeKreisbewegung(level: Level, rng: Rng): Draft {
  const w = wheelOf(rng, level);
  const M = clean(w.low + w.r);
  const hAt = (frac: number) => clean(M + (w.top ? 1 : -1) * w.r * Math.cos(2 * Math.PI * frac));
  // Kreisfigur: Rad mit Achse und Startpunkt
  const s = Math.min(1, 7 / w.r) * (w.r < 5 ? 2 : 1);
  const R = clean(Math.min(7, w.r * s));
  const figure: Content = { t: "figure", width: 18, height: 18, items: [
    { k: "circle", center: [9, 8.5], r: R },
    { k: "point", at: [9, 8.5] },
    { k: "segment", from: [9, 8.5], to: [9, w.top ? 8.5 - R : 8.5 + R] },
    { k: "text", at: [clean(9.4 + 0.3 * `${fmt(w.r)} ${w.unit}`.length), clean(w.top ? 8.5 - R / 2 : 8.5 + R / 2)], text: `${fmt(w.r)} ${w.unit}` },
    { k: "point", at: [9, w.top ? 8.5 - R : 8.5 + R], label: "Start" },
    { k: "segment", from: [1, 17], to: [17, 17], color: "muted" },
    { k: "arc", center: [9, 8.5], r: R + 0.8, from: w.top ? 90 : 270, to: w.top ? 150 : 330, color: "accent" },
  ] };
  const unitWord = w.unit;
  if (level <= 2) {
    const fr = level === 1 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.125, 0.25, 0.375, 0.5];
    const times = fr.map((f) => clean(f * w.T));
    const hs = fr.map(hAt);
    const given = level === 1 ? randInt(rng, 0, 1) : 0;
    const round1 = (v: number) => roundTo(v, 1);
    const cells: Inline[][] = hs.map((h, i) => {
      if (i === given) return [fmt(round1(h))];
      const mist: Mistake[] = [];
      if (Math.abs(h - M) > 1e-9) {
        mist.push(w.low > 0 && !w.top
          ? mk(clean(h - w.low), "Denk an die Höhe über dem Boden: Der tiefste Punkt liegt nicht bei 0.", undefined, "kreis.ohne-sockel")
          : mk(clean(Math.abs(h - M)), "Das ist nur der Abstand zur Achse. Rechne die Höhe der Achse dazu bzw. ab.", undefined, "kreis.ohne-achse"));
        if (Math.abs(h - M) > w.r - 1e-9) mist.push(mk(M, "Das ist die Höhe der Achse. Ganz oben bzw. unten kommt der Radius dazu bzw. weg.", undefined, "kreis.achse"));
      }
      return level === 2 ? [roundGap(h, 1, mist)] : [num(h, { mistakes: mist })];
    });
    const fracWord = level === 1 ? "Viertelumdrehung" : "Achtelumdrehung";
    return {
      context: "kreis: " + w.key,
      intro: [text(w.intro)],
      steps: [step(`Ergänze die Höhen nach jeder ${fracWord}${level === 2 ? " (auf Zehntel gerundet)" : ""}.`, [figure, tbl([[`Zeit in ${w.tu}`], ...times.map((t) => [fmt(t)] as Inline[])], [[[`Höhe in ${unitWord}`], ...cells]])],
        level === 1 ? `Der Radius ist ${fmt(w.r)} ${w.unit}: Wie hoch liegt die Achse, und wie weit reicht er nach oben und unten?` : `Bei t = ${fmt(times[1])} ${w.tu} ist der Punkt um eine Achteldrehung weiter. Zerlege die Höhe in Achsenhöhe und Radiusanteil.`,
        `Achse in ${fmt(M)} ${unitWord}. Höhen: ${hs.map((h) => fmt(round1(h))).join("; ")} ${unitWord}.`,
        [
          wl("Achse", w.top ? `Die Achse liegt ${fmt(M)} ${unitWord} hoch; der Zeiger reicht ${fmt(w.r)} ${unitWord} nach oben und unten.` : `Die Achse liegt ${fmt(w.low)} + ${fmt(w.r)} = ${fmt(M)} ${unitWord} hoch.`),
          wl("Höhen", level === 1 ? `Unten ${fmt(M - w.r)}, Mitte ${fmt(M)}, oben ${fmt(M + w.r)} ${unitWord}.` : `Bei 45° liegt der Punkt r · cos(45°) ≈ ${fmt(round1(w.r * Math.SQRT1_2))} ${unitWord} unter bzw. über der Achse.`),
          wl("Tabelle", hs.map((h, i) => `t = ${fmt(times[i])}: ${fmt(round1(h))}`).join("; ")),
        ]),
        ...(level === 1 ? [graphStep(w, times, hs)] : [])],
    };
  }
  // Stufe 3: Zeitpunkte zu einer Höhe in zwei Umdrehungen
  const kind = randInt(rng, 0, 3);
  const T = w.T;
  const target = [M + w.r, M, M + w.r / 2, M - w.r / 2][kind];
  const fracs = [[0.5, 1.5], [0.25, 0.75, 1.25, 1.75], [1 / 3, 2 / 3, 4 / 3, 5 / 3], [1 / 6, 5 / 6, 7 / 6, 11 / 6]][kind];
  const sol = fracs.map((f) => clean(f * T));
  const wrongOne = kind >= 2 ? [clean(fracs[0] * T * (kind === 2 ? 0.5 : 2))] : [];
  const yLo = Math.max(0, Math.floor(w.low - 1)), yHi = Math.ceil(M + w.r + 1);
  const yStep = yHi - yLo > 24 ? 5 : yHi - yLo > 12 ? 2 : 1;
  const yMin = Math.floor(yLo / yStep) * yStep, yMax = Math.ceil(yHi / yStep) * yStep;
  const hGraph: Coord = { t: "coord", xMin: 0, xMax: 2 * T, xStep: T / 6, xLabelEvery: T / 3, yMin, yMax, yStep, yLabelEvery: yStep, xLabel: `Zeit in ${w.tu}`, yLabel: `Höhe in ${w.unit}`, graphs: [{ fn: sinFn(sp(w.top ? w.r : -w.r, (2 * Math.PI) / T, -T / 4, M)) }], hlines: [{ y: target, color: "coral" }], dots: sol.map((t) => [t, target] as Pt) };
  return {
    context: "kreis: riesenrad-zeiten",
    intro: [text(w.intro)],
    steps: [step(`Zu welchen Zeitpunkten ist die Gondel in den ersten beiden Umdrehungen genau ${fmt(target)} m hoch? Gib alle an (in Minuten).`, [figure, hGraph, { t: "solset", answer: sol, fields: 4, decimal: true, noEmpty: true, allLabel: false, mistakes: wrongOne.map((v) => ({ value: v, message: "Prüfe den Drehwinkel: Bei welchem Winkel liegt die Gondel so hoch?" })) }],
      `Bei welchen Drehwinkeln liegt die Gondel ${fmt(target)} m hoch? Rechne jeden Winkel mit ${fmt(T)} min pro Umdrehung in eine Zeit um.`,
      `Höhe ${fmt(target)} m bei den Drehwinkeln ${fracs.slice(0, fracs.length / 2).map((f) => deg(clean(f * 360))).join(" und ")} (und eine Umdrehung später): t = ${sol.map(fmt).join("; ")} min.`,
      [
        wl("Winkel", kind === 0 ? "Ganz oben ist die Gondel nach einer halben Umdrehung (180°)." : kind === 1 ? "In Achsenhöhe ist die Gondel bei 90° und 270°." : kind === 2 ? `${fmt(w.r / 2)} m über der Achse ist die Gondel, wenn sie vom höchsten Punkt aus 60° entfernt ist (cos(60°) = 0,5): nach 180° − 60° = 120° und 180° + 60° = 240°.` : `${fmt(w.r / 2)} m unter der Achse ist die Gondel, wenn sie vom tiefsten Punkt aus 60° gedreht ist (cos(60°) = 0,5): nach 60° und 360° − 60° = 300°.`),
        wl("Zeit", fracs.slice(0, fracs.length / 2).map((f) => `${deg(clean(f * 360))} : 360° · ${fmt(T)} min = ${fmt(clean(f * T))} min`).join("; ") + "."),
        wl("Zwei Umdrehungen", `t = ${sol.map(fmt).join("; ")} min.`),
      ])],
  };
}

/** Stufe 1, Schritt 2: die Tabellenpunkte als Graph über eine Umdrehung darstellen */
function graphStep(w: Wheel, times: number[], hs: number[]): Step {
  const names = ["A", "B", "C", "D", "E"];
  const hi = Math.max(...hs);
  const lo = Math.min(...hs);
  const onStep = (v: number, st: number) => Math.abs(v / st - Math.round(v / st)) < 1e-9;
  const yLo = (st: number) => Math.max(0, Math.floor((lo - 2 * st) / st) * st);
  const yStep = [10, 8, 6, 5, 4, 3, 2, 1, 0.5, 0.25, 0.1].find((st) => hs.every((h) => onStep(h, st)) && (hi + st - yLo(st)) / st <= 36) ?? 0.5;
  const yMax = Math.ceil((hi + yStep) / yStep) * yStep;
  const yMin = clean(yLo(yStep));
  const xStep = times[1] - times[0];
  const coordC: Coord = { t: "coord", xMin: 0, xMax: clean(times[4] + xStep), xStep, yMin, yMax, yStep, xLabel: `Zeit in ${w.tu}`, yLabel: `Höhe in ${w.unit}`, connect: "open", place: names.map((n, i) => ({ gap: "gridpoint" as const, label: n, answer: [times[i], hs[i]] as Pt })) };
  return step("Stelle die Tabelle als Graph dar: Setze A bis E in der Reihenfolge der Zeitpunkte.", [coordC],
    `Nimm den Punkt bei t = ${fmt(times[1])} ${w.tu}: nach rechts die Zeit, nach oben die Höhe.`,
    `Punkte ${names.map((n, i) => `${n}(${fmt(times[i])} | ${fmt(hs[i])})`).join(", ")}; verbunden ergeben sie eine Welle.`,
    [wl("Punkte", names.map((n, i) => `${n}(${fmt(times[i])} | ${fmt(hs[i])})`).join(", ")), wl("Graph", "Die echte Kurve ist rund (eine Sinuskurve); die App verbindet die Punkte mit Strecken.")]);
}

// periode-werte-ablesen ------------------------------------------------------

interface PerPattern { key: string; intro: string; x: string; y: string; xu: string; yu: string; period: Pt[]; p: number }

function patternOf(rng: Rng, allowSaw = true): PerPattern {
  const kind = randInt(rng, 0, allowSaw ? 3 : 2);
  const p = pick(rng, [4, 6, 8]);
  if (kind === 0) {
    const lo = randInt(rng, 3, 6), hi = lo + pick(rng, [2, 3, 4]);
    return { key: "hochbehaelter", intro: "Der Wasserstand in einem Hochbehälter steigt, solange die Pumpe läuft, und sinkt danach gleichmäßig, bis die Pumpe wieder anspringt.", x: "Zeit in h", y: "Wasserstand in m", xu: "h", yu: "m", period: [[0, lo], [p / 2, hi], [p, lo]], p };
  }
  if (kind === 1) {
    const lo = randInt(rng, 0, 2), hi = lo + pick(rng, [4, 6]);
    const q = p / 4;
    return { key: "aufzug", intro: "Ein Lastenaufzug fährt gleichmäßig nach oben, wartet, fährt nach unten und wartet wieder.", x: "Zeit in min", y: "Höhe in m", xu: "min", yu: "m", period: [[0, lo], [q, hi], [2 * q, hi], [3 * q, lo], [p, lo]], p };
  }
  if (kind === 2) {
    const a = pick(rng, [1, 1.5, 2]), d = a + randInt(rng, 1, 2);
    const p = 12;
    const pts: Pt[] = [];
    for (let i = 0; i <= 8; i++) pts.push([clean((i * p) / 8), clean(d + a * Math.sin((2 * Math.PI * i) / 8))]);
    return { key: "hafen", intro: "Der Wasserstand in einem Hafenbecken ändert sich mit Ebbe und Flut.", x: "Zeit in h", y: "Wasserstand in m", xu: "h", yu: "m", period: pts, p };
  }
  const lo = randInt(rng, 1, 2), hi = lo + pick(rng, [6, 8]);
  return { key: "spuelkasten", intro: "Ein Spülkasten füllt sich langsam und wird dann schnell geleert – immer wieder.", x: "Zeit in min", y: "Füllhöhe in cm", xu: "min", yu: "cm", period: [[0, lo], [p - 1, hi], [p, lo]], p };
}

const polyCoord = (pt: PerPattern, xMax: number): Coord => {
  const pts = repeatPeriod(pt.period, pt.p, 0, xMax);
  const ys = pts.map((q) => q[1]);
  return { t: "coord", xMin: 0, xMax, yMin: Math.max(0, Math.floor(Math.min(...ys)) - 2), yMax: Math.ceil(Math.max(...ys)) + 1, xLabel: pt.x, yLabel: pt.y, ...(pt.key === "hafen" ? { graphs: [{ fn: sinFn({ a: (Math.max(...ys) - Math.min(...ys)) / 2, b: (2 * Math.PI) / pt.p, c: 0, d: (Math.max(...ys) + Math.min(...ys)) / 2 }) }] } : { lines: [{ points: pts }] }) };
};
const valAt = (pt: PerPattern, t: number) => (pt.key === "hafen" ? clean(((Math.max(...pt.period.map((q) => q[1])) - Math.min(...pt.period.map((q) => q[1]))) / 2) * Math.sin((2 * Math.PI * t) / pt.p) + (Math.max(...pt.period.map((q) => q[1])) + Math.min(...pt.period.map((q) => q[1]))) / 2) : polyAt(pt.period, ((t % pt.p) + pt.p) % pt.p));

function periodeWerteAblesen(level: Level, rng: Rng): Draft {
  const pt = patternOf(rng, level !== 2);
  const xMax = pt.p * 2;
  const graph = polyCoord(pt, xMax);
  if (level === 1) {
    const t = retry(() => { const x = randInt(rng, 1, xMax - 1); const v = valAt(pt, x); return Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 ? x : null; });
    const v = valAt(pt, t);
    return {
      context: "werte: " + pt.key,
      intro: [text(pt.intro)],
      steps: [step(`Lies den Wert zum Zeitpunkt t = ${fmt(t)} ${pt.xu} ab.`, [graph, text("Wert: ", readGap(v, 0.25, [mk(t, "Das ist der Zeitpunkt – gesucht ist der Wert auf der senkrechten Achse.", undefined, "ablesen.achse")], { unit: pt.yu }))],
        `Geh auf der Zeitachse bis t = ${fmt(t)} ${pt.xu}, dann senkrecht zum Graphen und waagerecht zur Achse.`,
        `Bei t = ${fmt(t)} ${pt.xu} ist der Wert ${fmt(v)} ${pt.yu}.`,
        [wl("Zeitpunkt suchen", `Ich suche t = ${fmt(t)} auf der waagerechten Achse.`), wl("Ablesen", `Senkrecht darüber liegt der Graph bei ${fmt(v)} ${pt.yu}.`)])],
    };
  }
  if (level === 2) {
    // zwei Zeitpunkte in der ersten Periode zu einem Wert
    const found = retry(() => {
      const pt = patternOf(rng, false);
      const ys = pt.period.map((q) => q[1]);
      const lo = Math.min(...ys), hi = Math.max(...ys);
      const y = Math.ceil(lo * 2) / 2 + randInt(rng, 1, Math.max(1, Math.floor((hi - lo) * 2) - 1)) / 2;
      if (!(y > lo + 0.2 && y < hi - 0.2)) return null;
      const sols: number[] = [];
      const N = pt.p * 400;
      for (let k = 0; k < N; k++) {
        const x0 = (k * pt.p) / N, x1 = ((k + 1) * pt.p) / N;
        const y0 = valAt(pt, x0) - y, y1 = valAt(pt, x1) - y;
        if (y0 === 0 || y0 * y1 < 0) sols.push(roundTo(y0 === 0 ? x0 : x0 + ((x1 - x0) * y0) / (y0 - y1), 2));
      }
      return sols.length === 2 && sols.every((s) => s > 0.2 && Math.abs(s * 2 - Math.round(s * 2)) < 1e-6) ? { y, sols, pt } : null;
    });
    const pt = found.pt;
    const graph = polyCoord(pt, pt.p * 2);
    const extra = coin(rng, 0.4);
    const more = [...found.sols, ...found.sols.map((x) => clean(x + pt.p))].filter((x) => x <= pt.p * 1.5 + 1e-9);
    const useExtra = extra && more.length <= 3;
    const sols = useExtra ? more : found.sols;
    const upTo = useExtra ? pt.p * 1.5 : pt.p;
    return {
      context: "werte: " + pt.key,
      intro: [text(pt.intro)],
      steps: [step(`Zu welchen Zeitpunkten zwischen 0 und ${fmt(upTo)} ${pt.xu} ist der Wert genau ${fmt(found.y)} ${pt.yu}? Gib alle an.`, [{ ...graph, hlines: [{ y: found.y, color: "coral" }] }, { t: "solset", answer: sols, fields: 3, decimal: true, tolerance: 0.25, noEmpty: true, allLabel: false }],
        `Folge der Linie bei y = ${fmt(found.y)} ${pt.yu}: Wo schneidet sie den Graphen zwischen 0 und ${fmt(upTo)} ${pt.xu}?`,
        `Der Graph erreicht ${fmt(found.y)} ${pt.yu} bei t = ${sols.map(fmt).join("; ")} ${pt.xu}.`,
        [wl("Waagerechte Linie", `Die Linie y = ${fmt(found.y)} schneidet den Graphen in jeder Periode zweimal.`), wl("Ablesen", `Zwischen 0 und ${fmt(upTo)} ${pt.xu}: t = ${sols.map(fmt).join("; ")} ${pt.xu}.`)])],
    };
  }
  // Stufe 3: weit außerhalb des Bildes
  const k = randInt(rng, 6, 15);
  const r = retry(() => { const x = randInt(rng, 1, pt.p - 1); const v = valAt(pt, x); return Number.isInteger(v * 2) ? x : null; });
  const t = k * pt.p + r;
  const v = valAt(pt, r);
  const wrong = valAt(pt, (t / pt.p) % pt.p);
  return {
    context: "werte: " + pt.key,
    intro: [text(pt.intro)],
    steps: [{ ...step(`Welchen Wert zeigt der Vorgang zum Zeitpunkt t = ${fmt(t)} ${pt.xu}?`, [graph, text("Wert: ", readGap(v, 0.25, Number.isFinite(wrong) && Math.abs(wrong - v) > 0.3 ? [mk(wrong, "Zieh ganze Perioden ab, nicht einfach durch die Periode teilen.", `Nach je ${fmt(pt.p)} ${pt.xu} wiederholt sich alles. Zieh so viele ganze Perioden ab, bis ein Zeitpunkt im Bild übrig bleibt.`, "periode.rest")] : [], { unit: pt.yu }))],
      `Nach jeder Periode wiederholt sich alles. Wie viele ganze Perioden passen in ${fmt(t)} ${pt.xu}?`,
      `${fmt(t)} = ${k} · ${fmt(pt.p)} + ${fmt(r)}, also derselbe Wert wie bei t = ${fmt(r)}: ${fmt(v)} ${pt.yu}.`,
      [wl("Periode", `Die Periode ist ${fmt(pt.p)} ${pt.xu}.`), wl("Ganze Perioden abziehen", `${fmt(t)} − ${k} · ${fmt(pt.p)} = ${fmt(r)}`), wl("Ablesen", `Bei t = ${fmt(r)} ist der Wert ${fmt(v)} ${pt.yu}.`)]), hintRetry: `Zieh ${fmt(k * pt.p)} ${pt.xu} von ${fmt(t)} ${pt.xu} ab. Welcher Zeitpunkt im Bild bleibt übrig?` }],
  };
}

// periode-skizzieren ---------------------------------------------------------

function periodeSkizzieren(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const p = level === 1 ? pick(rng, [4, 8, 2, 6]) : pick(rng, [4, 6, 8, 12]);
    let a: number, d: number, desc: string;
    if (level === 1) { a = pick(rng, [1, 2, 3, 1.5, 2.5]); d = 0; desc = `Periode ${p}, Amplitude ${a}, Mittelwert 0`; }
    else {
      const lo = randInt(rng, -2, 2), hi = lo + pick(rng, [2, 4, 6]);
      a = (hi - lo) / 2; d = (hi + lo) / 2; desc = `Periode ${p}, kleinster Wert ${fmt(lo)}, größter Wert ${fmt(hi)}`;
    }
    const start = randInt(rng, 0, 3); // 0 Mitte steigend, 1 Hochpunkt, 2 Mitte fallend, 3 Tiefpunkt
    const startText = ["auf der Mittellinie steigend", "im Hochpunkt", "auf der Mittellinie fallend", "im Tiefpunkt"][start];
    const ys = [0, 1, 0, -1, 0].map((_, i) => clean(d + a * [0, 1, 0, -1][(i + start) % 4]));
    const xs = [0, 1, 2, 3, 4].map((i) => clean((i * p) / 4));
    const names = ["A", "B", "C", "D", "E"];
    const xStep = Number.isInteger(p / 4) ? 1 : 0.5;
    const yLo = Math.min(-1, Math.floor(d - a - 1)), yHi = Math.max(1, Math.ceil(d + a + 1));
    const mirror = (i: number): { at: Pt; message: string; code: string }[] => (Math.abs(ys[i] - d) > 1e-9 ? [
      { at: [xs[i], clean(2 * d - ys[i])] as Pt, message: "An der Mittellinie gespiegelt: Steigt oder fällt der Graph am Anfang?", code: "skizze.gespiegelt" },
      { at: [xs[i], clean(d + 2 * (ys[i] - d))] as Pt, message: "Zu hoch bzw. zu tief: Die Amplitude wird von der Mittellinie aus gemessen.", code: "skizze.doppelt" },
    ] : []);
    const inWin = (q: Pt) => q[1] >= yLo && q[1] <= yHi;
    const coordC: Coord = { t: "coord", xMin: 0, xMax: clean(p * 1.25), xStep, yMin: yLo, yMax: yHi, ...(ys.some((y) => !Number.isInteger(y)) ? { yStep: 0.5, yLabelEvery: 1 } : {}), connect: "open", place: names.map((n, i) => { const ms = mirror(i).filter((m) => inWin(m.at)); return { gap: "gridpoint" as const, label: n, answer: [xs[i], ys[i]] as Pt, ...(ms.length ? { mistakes: ms } : {}) }; }) };
    return {
      steps: [step(`Skizziere eine Periode (${desc}, Start bei x = 0 ${startText}): Setze A bis E von links nach rechts.`, [coordC],
        level === 1 ? `Die Punkte liegen je ${p / 4 === 1 ? "eine Einheit" : `${fmt(p / 4)} Einheiten`} auseinander, also eine Viertelperiode. Welcher Punkt liegt hoch, welcher tief, welcher auf der Mittellinie?` : `Mittelwert = (größter + kleinster Wert) : 2. Die Punkte liegen je ${p / 4 === 1 ? "eine Einheit" : `${fmt(p / 4)} Einheiten`} auseinander.`,
        `Punkte: ${names.map((n, i) => `${n}(${fmt(xs[i])} | ${fmt(ys[i])})`).join(", ")}.`,
        [
          wl("Viertelperioden", `Eine Viertelperiode ist ${fmt(p)} : 4 = ${fmt(p / 4)}. Die Punkte liegen bei x = ${xs.map(fmt).join("; ")}.`),
          wl("Höhen", `Mittelwert ${fmt(d)}, Hochpunkt ${fmt(d + a)}, Tiefpunkt ${fmt(d - a)}.`),
          wl("Reihenfolge", `Start ${["Mitte, steigend", "Hochpunkt", "Mitte, fallend", "Tiefpunkt"][start]}: ${ys.map(fmt).join("; ")}.`),
        ])],
    };
  }
  // Stufe 3: Seilbahn mit Pausen
  const tf = pick(rng, [3, 4, 5, 6]), tw = pick(rng, [1, 2, 3]);
  const lo = pick(rng, [100, 200, 300]), hi = lo + pick(rng, [300, 400, 500, 600]);
  const P = 2 * (tf + tw);
  const xs = [0, tf, tf + tw, 2 * tf + tw, P];
  const ys = [lo, hi, hi, lo, lo];
  const names = ["A", "B", "C", "D", "E"];
  const coordC: Coord = { t: "coord", xMin: 0, xMax: P + 2, yMin: 0, yMax: hi + 100, yStep: 100, yLabelEvery: 100, xLabel: "Zeit in min", yLabel: "Höhe in m", connect: "open", place: names.map((n, i) => ({ gap: "gridpoint", label: n, answer: [xs[i], ys[i]] as Pt })) };
  return {
    context: "seilbahn",
    intro: [text(`Eine Seilbahn-Gondel fährt ${tf} Minuten gleichmäßig von der Talstation (${lo} m) zur Bergstation (${hi} m), wartet dort ${tw} Minuten, fährt ${tf} Minuten zurück und wartet ${tw} Minuten im Tal. Dann beginnt alles von vorn.`)],
    steps: [
      step("Skizziere eine Periode: A = Abfahrt im Tal bei t = 0, dann B, C, D, E an den Knickstellen.", [coordC],
        `Die Fahrt nach oben endet nach ${tf} min, die Pause nach ${tw} min. Wo liegen B und C?`,
        `A(0 | ${lo}), B(${tf} | ${hi}), C(${tf + tw} | ${hi}), D(${2 * tf + tw} | ${lo}), E(${P} | ${lo}).`,
        [wl("Fahrt nach oben", `Nach ${tf} min ist die Gondel oben: B(${tf} | ${hi}).`), wl("Pause und Rückfahrt", `Pause bis ${tf + tw} min, unten nach ${2 * tf + tw} min, Pause bis ${P} min.`)]),
      { ...step("Wie lang ist eine Periode?", [text("Periode: ", num(P, { unit: "min", mistakes: [mk(2 * tf, "Die Pausen gehören auch zur Periode.", "Die Periode reicht bis zur nächsten Abfahrt im Tal – dazwischen liegen beide Fahrten und beide Pausen.", "periode.pausen"), mk(tf + tw, "Das ist nur die Hälfte: hinauf und oben warten. Es fehlt der Rückweg.", undefined, "periode.halbe")] }))],
        `Von der Abfahrt bei t = 0 bis zur nächsten: Welche Abschnitte gehören zu einer vollen Periode, und welche Pausen zählen mit?`,
        `${tf} + ${tw} + ${tf} + ${tw} = ${P} min.`,
        [wl("Zusammenzählen", `Fahrt ${tf} + Pause ${tw} + Fahrt ${tf} + Pause ${tw} = ${P} min.`), wl("Deuten", `Nach ${P} min fährt die Gondel wieder im Tal ab.`)]), hintRetry: `Eine Periode umfasst zwei Fahrten und zwei Pausen. Rechne ${tf} + ${tw} + ${tf} + ${tw}.` },
    ],
  };
}

// periode-fehler -------------------------------------------------------------

function periodeFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["Ole", "Mia", "Jonas", "Lina", "Emil", "Greta", "Theo", "Karla"]);
  const p = pick(rng, [2, 3, 4, 5, 6, 8]);
  const a = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5]);
  const d = level === 3 ? a + pick(rng, [0.5, 1, 1.5, 2]) : level === 2 ? pick(rng, [0, 0, 1, -1, 2]) : pick(rng, [0, 0, 1, -1]);
  const xMax = p * (p <= 4 ? 3 : 2);
  const graph: Coord = { t: "coord", xMin: 0, xMax, yMin: Math.min(level === 3 ? 0 : -1, Math.floor(d - a - 1)), yMax: Math.ceil(d + a + 1), yStep: 0.5, yLabelEvery: 1, graphs: [{ fn: sinFn({ a, b: (2 * Math.PI) / p, c: 0, d }) }] };
  const correct = coin(rng, 0.45);
  const what = level === 2 ? "Periode" : "Amplitude";
  const right = level === 2 ? p : a;
  // Die Art der Begründung wird unabhängig vom Wahrheitswert gewählt.
  const form = coin(rng) ? "A" : "B";
  const off = pick(rng, [0.5, 1]);
  const wrongVal = level === 1 ? 2 * a : level === 2 ? p / 2 : form === "A" ? a + off : a + d;
  const claimVal = correct ? right : wrongVal;
  const line = d === 0 ? "die x-Achse" : "die Mittellinie";
  const lineDat = d === 0 ? "der x-Achse" : "der Mittellinie";
  let because = "", errorWhy = "";
  if (level === 1) {
    because = form === "A" ? `denn der Graph reicht von ${fmt(d - a)} bis ${fmt(d + a)}` : `denn der Graph weicht höchstens ${fmt(claimVal)} von der Mittellinie ab`;
    errorWhy = form === "A" ? "Der Abstand vom größten zum kleinsten Wert ist doppelt so groß wie die Amplitude." : `Der Graph weicht höchstens ${fmt(a)} von der Mittellinie ab – die Begründung stimmt nicht.`;
  } else if (level === 2) {
    because = form === "A" ? `denn der Graph schneidet ${line} bei 0 und steigend wieder bei ${fmt(claimVal)}` : `denn von Hochpunkt zu Hochpunkt sind es ${fmt(claimVal)}`;
    errorWhy = form === "A" ? `Bei ${fmt(p / 2)} schneidet der Graph ${lineDat === "der x-Achse" ? "die x-Achse" : "die Mittellinie"} fallend. Zwischen zwei benachbarten Schnittpunkten mit ${lineDat} liegt nur eine halbe Periode.` : "Miss noch einmal von einem Hochpunkt bis zum nächsten – der Abstand ist größer.";
  } else {
    because = form === "A" ? `denn der höchste Punkt liegt bei y = ${fmt(d + claimVal)} und die Mittellinie bei y = ${fmt(d)}` : `denn der höchste Punkt liegt ${fmt(claimVal)} über der Mittellinie`;
    errorWhy = form === "A" ? `Der höchste Punkt liegt bei y = ${fmt(d + a)}, nicht bei y = ${fmt(d + wrongVal)} – lies genau ab.` : `Die Amplitude wird von der Mittellinie y = ${fmt(d)} aus gemessen, nicht von der x-Achse.`;
  }
  const claim = `${name} liest ab: „Die ${what} ist ${fmt(claimVal)}, ${because}.“`;
  const extra: Mistake[] = level === 3 ? [mk(2 * a, "Das ist der Abstand von oben nach unten – die Amplitude ist die Hälfte.", undefined, "amplitude.doppelt")] : level === 1 && d !== 0 ? [mk(a + d, "Miss von der Mittellinie aus, nicht von der x-Achse.", undefined, "amplitude.von-null")] : [];
  return {
    steps: [
      step("Prüfe die Aussage.", [graph, text(claim), fixedChoice(["Die Aussage stimmt.", "Die Aussage stimmt nicht."], correct ? 0 : 1, correct ? [undefined, "Prüfe noch einmal genau am Graphen – Wert und Begründung passen."] : [errorWhy, undefined])],
        level === 2 ? `Vergleiche die ${fmt(claimVal)} aus der Aussage mit dem Abstand zweier gleicher Stellen, etwa zweier Hochpunkte.` : `Vergleiche die ${fmt(claimVal)} aus der Aussage mit dem Abstand von der Mittellinie zum höchsten Punkt.`,
        correct ? "Die Aussage stimmt." : `Die Aussage stimmt nicht. ${errorWhy}`,
        [wl("Nachmessen", level === 2 ? "Ich messe von einem Hochpunkt bis zum nächsten." : "Ich bestimme zuerst die Mittellinie und dann den Abstand zum höchsten Punkt."), wl("Vergleichen", correct ? "Wert und Begründung passen zum Graphen." : errorWhy)]),
      { ...step(`Gib die richtige ${what} an.`, [text(`${what}: `, readGap(right, level === 2 ? 0.25 : 0.1, [...(correct ? [] : [mk(wrongVal, "Das ist der Wert aus der Aussage – genau der ist falsch.", errorWhy, level === 2 ? "periode.halbe" : level === 1 ? "amplitude.doppelt" : "amplitude.von-null")]), ...extra]))],
        level === 2 ? `Zähle von einem Hochpunkt bis zum nächsten: Das ist die Periode, nicht ${fmt(claimVal)}.` : `Gesucht ist der Abstand von der Mittellinie zum Hochpunkt. Die ${fmt(claimVal)} aus der Aussage ist es nicht.`,
        `${what} = ${fmt(right)}`,
        [wl("Mittellinie", `Die Mittellinie liegt bei y = ${fmt(d)}.`), wl("Ergebnis", level === 2 ? `Von Hochpunkt zu Hochpunkt: ${fmt(p)}.` : `größter Wert ${fmt(d + a)} − Mittellinie ${fmt(d)} = ${fmt(a)}.`)]), showIf: { step: 0, equals: [1] } },
    ],
  };
}

// ===========================================================================
// 6.2 Sinusfunktion und Kosinusfunktion

const quadrantOf = (a: number) => Math.floor(norm360(a) / 90) + 1;
const SWAP_WHY = "Am Einheitskreis ist cos(α) die waagerechte Koordinate (nach rechts) und sin(α) die senkrechte (nach oben).";

// einheitskreis-ablesen ------------------------------------------------------

function ekAblesen(level: Level, rng: Rng): Draft {
  const alpha = level === 1 ? randInt(rng, 3, 87)
    : level === 2 ? retry(() => { const a = randInt(rng, 93, 267); return a !== 180 ? a : null; })
      : retry(() => { const a = 5 * randInt(rng, 1, 71); return a % 90 !== 0 ? a : null; });
  const c = cosD(alpha), s = sinD(alpha);
  const fields = (show: Content): Content[] => [show, text("cos(α) ≈ ", readGap(c, 0.05, [mk(s, "Vertauscht? cos(α) ist die x-Koordinate von P.", SWAP_WHY, "ek.vertauscht")])), text("sin(α) ≈ ", readGap(s, 0.05, [mk(c, "Vertauscht? sin(α) ist die y-Koordinate von P.", SWAP_WHY, "ek.vertauscht")]))];
  const worked = [
    wl("Punkt P", `P liegt im ${quadrantOf(alpha)}. Quadranten${level >= 2 ? `: ${c < 0 ? "links" : "rechts"} von der y-Achse, ${s < 0 ? "unter" : "über"} der x-Achse` : ""}.`),
    wl("Ablesen", `Ein Kästchen ist 0,1 lang. x-Koordinate ≈ ${fixed(c, 2)}, y-Koordinate ≈ ${fixed(s, 2)}.`),
    wl("Deuten", `cos(${deg(alpha)}) ≈ ${fixed(c, 2)} und sin(${deg(alpha)}) ≈ ${fixed(s, 2)}.`),
  ];
  const hint = `α = ${deg(alpha)}: Ein Kästchen am Gitter ist 0,1. Lies die x-Koordinate für cos(α) und die y-Koordinate für sin(α) ab.`;
  if (level <= 2) {
    return { steps: [step(`Lies am Einheitskreis cos(α) und sin(α) für α = ${deg(alpha)} ab.`, fields({ t: "unitcircle", angle: alpha, show: ["cos", "sin"] }), hint, `cos(${deg(alpha)}) ≈ ${fixed(c, 2)}, sin(${deg(alpha)}) ≈ ${fixed(s, 2)}`, worked)] };
  }
  return {
    steps: [
      step(`Zieh P auf dem Einheitskreis zum Winkel α = ${deg(alpha)}.`, [{ t: "unitcircle", point: { gap: "unitpoint", answer: alpha } }],
        `Starte an der positiven x-Achse und drehe gegen den Uhrzeigersinn bis ${deg(alpha)}. Die Striche am Kreis helfen beim Schätzen.`,
        `α = ${deg(alpha)} liegt im ${quadrantOf(alpha)}. Quadranten.`,
        [wl("Quadrant", `90°, 180°, 270° sind die Grenzen der Quadranten: ${deg(alpha)} liegt im ${quadrantOf(alpha)}. Quadranten.`), wl("Feinstellung", `Von ${deg(90 * (quadrantOf(alpha) - 1))} aus noch ${deg(alpha - 90 * (quadrantOf(alpha) - 1))} weiter drehen.`)]),
      step("Lies jetzt cos(α) und sin(α) ab.", fields({ t: "unitcircle", angle: alpha, show: ["cos", "sin"] }), hint, `cos(${deg(alpha)}) ≈ ${fixed(c, 2)}, sin(${deg(alpha)}) ≈ ${fixed(s, 2)}`, worked),
    ],
  };
}

// einheitskreis-sonderwinkel -------------------------------------------------

const exactWhy = (a: number) => a < 0
  ? `${deg(a)} heißt: ${deg(-a)} im Uhrzeigersinn drehen. P landet dann dort, wo P bei ${deg(norm360(a))} liegt.`
  : `${deg(a)} sind ${Math.floor(a / 360)} volle Umdrehung${Math.floor(a / 360) > 1 ? "en" : ""} und noch ${deg(a % 360)}. P liegt also wie bei ${deg(a % 360)}.`;

function swTable(angles: number[], gapKeys: Set<string>): Content {
  const cell = (fn: "sin" | "cos", a: number): Inline[] => {
    const v = fn === "sin" ? sinD(a) : cosD(a);
    const other = fn === "sin" ? cosD(a) : sinD(a);
    if (!gapKeys.has(`${fn}${a}`)) return [fmt(v)];
    const mist: Mistake[] = [mk(other, `Vertauscht? ${fn}(α) ist die ${fn === "sin" ? "y" : "x"}-Koordinate von P.`, SWAP_WHY, "ek.vertauscht")];
    if (a < 0 && fn === "sin") mist.push(mk(sinD(-a), "Negative Winkel werden im Uhrzeigersinn abgetragen.", exactWhy(a), "ek.negativ"));
    if (a > 360) mist.push(mk(fn === "sin" ? sinD(a - 180) : cosD(a - 180), "Zieh ganze Umdrehungen (360°) ab – nicht 180°.", exactWhy(a), "ek.ueber360"));
    return [num(v, { mistakes: mist, width: 2 })];
  };
  return tbl([["α"], ...angles.map((a) => [deg(a)] as Inline[])], [[["sin(α)"], ...angles.map((a) => cell("sin", a))], [["cos(α)"], ...angles.map((a) => cell("cos", a))]]);
}

function ekSonderwinkel(level: Level, rng: Rng): Draft {
  const hint = "Bei 0° liegt P rechts, bei 90° oben, bei 180° links, bei 270° unten. Zeichne den gesuchten Winkel zuerst in den Einheitskreis.";
  if (level === 1) {
    const kind = randInt(rng, 0, 3);
    if (kind === 3) {
      const exprs = sample(rng, [["sin", 0], ["sin", 90], ["cos", 0], ["cos", 90]] as [string, number][], randInt(rng, 2, 3));
      return { steps: [step("Gib die Werte an.", exprs.map(([f, a]) => text(`${f}(${deg(a)}) = `, num(f === "sin" ? sinD(a) : cosD(a), { width: 2, mistakes: [mk(f === "sin" ? cosD(a) : sinD(a), `Vertauscht? ${f}(α) ist die ${f === "sin" ? "y" : "x"}-Koordinate von P.`, SWAP_WHY, "ek.vertauscht")] }))), hint,
        exprs.map(([f, a]) => `${f}(${deg(a)}) = ${fmt(f === "sin" ? sinD(a) : cosD(a))}`).join("; "),
        [wl("Punkte", "Bei 0° ist P(1 | 0), bei 90° ist P(0 | 1)."), wl("Ablesen", exprs.map(([f, a]) => `${f}(${deg(a)}) = ${fmt(f === "sin" ? sinD(a) : cosD(a))}`).join("; "))])] };
    }
    if (kind === 0) {
      const angles = coin(rng) ? [0, 90] : [90, 0];
      const keys = ["sin0", "cos0", "sin90", "cos90"];
      const gaps = new Set(retry(() => { const s = keys.filter(() => coin(rng, 0.6)); return s.length >= 2 ? s : null; }));
      return { steps: [step("Ergänze die Tabelle.", [swTable(angles, gaps)], hint, "sin(0°) = 0, cos(0°) = 1, sin(90°) = 1, cos(90°) = 0",
        [wl("0°", "P liegt bei (1 | 0): cos(0°) = 1, sin(0°) = 0."), wl("90°", "P liegt bei (0 | 1): cos(90°) = 0, sin(90°) = 1.")])] };
    }
    if (kind === 1) {
      const a = pick(rng, [0, 90]);
      return { steps: [step(`Gib die Koordinaten von P für α = ${deg(a)} an.`, [{ t: "unitcircle", angle: a }, text("P( ", num(cosD(a), { mistakes: [mk(sinD(a), "Vertauscht? Die x-Koordinate ist cos(α).", SWAP_WHY, "ek.vertauscht")], width: 2 }), " | ", num(sinD(a), { width: 2 }), " )")], hint,
        `P(${fmt(cosD(a))} | ${fmt(sinD(a))}), also cos(${deg(a)}) = ${fmt(cosD(a))} und sin(${deg(a)}) = ${fmt(sinD(a))}.`,
        [wl("Lage", a === 0 ? "Bei 0° liegt P rechts auf der x-Achse." : "Bei 90° liegt P oben auf der y-Achse."), wl("Koordinaten", `P(${fmt(cosD(a))} | ${fmt(sinD(a))})`)])] };
    }
    const facts = sample(rng, [["sin", 1, 90], ["sin", 0, 0], ["cos", 1, 0], ["cos", 0, 90]] as [string, number, number][], 2);
    return { steps: [step("Welcher der Winkel 0° oder 90° passt? Ergänze.", facts.map(([f, v, a]) => text(`${f}(α) = ${v} für α = `, num(a, { unit: "°", width: 2, mistakes: [mk(90 - a, `Prüfe: ${f}(${deg(90 - a)}) = ${fmt(f === "sin" ? sinD(90 - a) : cosD(90 - a))}.`, SWAP_WHY, "ek.vertauscht")] }))), hint,
      facts.map(([f, v, a]) => `${f}(${deg(a)}) = ${v}`).join("; "),
      [wl("Punkte", "Bei 0° ist P(1 | 0), bei 90° ist P(0 | 1)."), wl("Zuordnen", facts.map(([f, v, a]) => `${f}(α) = ${v} bei ${deg(a)}`).join("; "))])] };
  }
  if (level === 2 && coin(rng, 0.35)) {
    const qs = sample(rng, [["cos", -1, 180], ["sin", 1, 90], ["sin", -1, 270], ["cos", 1, 0]] as [string, number, number][], 2);
    return { steps: [step("Für welchen Winkel α mit 0° ≤ α < 360° gilt das? Ergänze.", qs.map(([f, v, a]) => text(`${f}(α) = ${fmt(v)} für α = `, num(a, { unit: "°", width: 3, mistakes: [mk(norm360(a + 180), "Das ist der gegenüberliegende Punkt – dort hat der Wert das andere Vorzeichen.", undefined, "ek.gegenueber"), mk(f === "sin" ? norm360(a - 90) : norm360(a + 90), `Prüfe: Dort ist ${f === "sin" ? "cos" : "sin"}(α) = ${fmt(v)}, nicht ${f}(α).`, SWAP_WHY, "ek.vertauscht")] }))), hint,
      qs.map(([f, v, a]) => `${f}(${deg(a)}) = ${fmt(v)}`).join("; "),
      [wl("Punkte", "Bei 0° ist P(1 | 0), bei 90° P(0 | 1), bei 180° P(−1 | 0), bei 270° P(0 | −1)."), wl("Zuordnen", qs.map(([f, v, a]) => `${f}(α) = ${fmt(v)} bei ${deg(a)}`).join("; "))])] };
  }
  const angles = level === 2 ? sample(rng, [0, 90, 180, 270, 360], randInt(rng, 3, 5)).sort((x, y) => x - y) : retry(() => { const s = sample(rng, [450, 540, 630, 720, -90, -180, -270, -360, 810, -450], 3); return new Set(s.map(norm360)).size === 3 ? s : null; });
  const keys = angles.flatMap((a) => [`sin${a}`, `cos${a}`]);
  const gaps = new Set(level === 2 ? sample(rng, keys, randInt(rng, Math.ceil(keys.length / 2), keys.length - 1)) : keys);
  return {
    steps: [step(level === 2 ? "Ergänze die Tabelle." : "Ergänze die Tabelle. Denk an Umdrehungen und die Drehrichtung.", [swTable(angles, gaps)],
      level === 2 ? hint : "Eine volle Umdrehung (360°) führt P wieder an dieselbe Stelle. Negative Winkel: im Uhrzeigersinn drehen.",
      angles.map((a) => `${deg(a)}: sin = ${fmt(sinD(a))}, cos = ${fmt(cosD(a))}`).join("; "),
      [
        ...(level === 3 ? [wl("Zurückführen", angles.map((a) => `${deg(a)} landet wie ${deg(norm360(a))}`).join("; ") + ".")] : [wl("Lage von P", "0° und 360°: rechts, 90°: oben, 180°: links, 270°: unten.")]),
        wl("Ablesen", angles.map((a) => `P(${fmt(cosD(a))} | ${fmt(sinD(a))}) bei ${deg(a)}`).join("; ")),
      ])],
  };
}

// einheitskreis-vorzeichen ---------------------------------------------------

const signSel = (fn: "sin" | "cos" | "tan", a: number): SelectGap => {
  const v = fn === "sin" ? sinD(a) : fn === "cos" ? cosD(a) : sinD(a) * cosD(a);
  const msg = fn === "sin" ? "Liegt P über oder unter der x-Achse?" : fn === "cos" ? "Liegt P rechts oder links von der y-Achse?" : "tan(α) = sin(α) : cos(α) – haben sin(α) und cos(α) dasselbe Vorzeichen?";
  return sel(PM, v > 0 ? 0 : 1, [{ option: v > 0 ? 1 : 0, message: msg }]);
};

interface Cond { tex: string; lo: number; hi: number; fn: "sin" | "cos" }
const C_TEX: Record<string, string> = { "0": "0", "30": "\\frac{1}{2}", "45": "\\frac{\\sqrt{2}}{2}", "60": "\\frac{\\sqrt{3}}{2}" };
const CONDS: Cond[] = [0, 30, 45, 60].flatMap((w) => [
  { tex: `\\sin(\\alpha) \\ge ${C_TEX[w]}`, lo: w, hi: 180 - w, fn: "sin" as const },
  { tex: `\\sin(\\alpha) \\le ${w === 0 ? "0" : "-" + C_TEX[w]}`, lo: 180 + w, hi: 360 - w, fn: "sin" as const },
  { tex: `\\cos(\\alpha) \\le ${w === 0 ? "0" : "-" + C_TEX[w]}`, lo: 90 + w, hi: 270 - w, fn: "cos" as const },
]);

/** Tipp-Bild: die Punkte zu den Winkeln am Einheitskreis mit Quadranten-Nummern, ohne Werte und Vorzeichen */
const signCircle = (angles: number[]): Content => keyless({ t: "unitcircle", points: angles.map((a) => ({ angle: a, label: deg(a) })), quadrants: true });

/** Lösungsweg-Bild: Grenzlinie (waagerecht bei sin, senkrecht bei cos), die beiden Grenzpunkte mit ihren Winkeln und der gesuchte Bereich als hervorgehobener Bogen */
const condCircle = (cond: Cond): Content => keyless({ t: "unitcircle", lines: [cond.fn === "sin" ? { y: clean(sinD(cond.lo)), label: "Grenzlinie" } : { x: clean(cosD(cond.lo)), label: "Grenzlinie" }], points: [{ angle: cond.lo, label: deg(cond.lo) }, { angle: cond.hi, label: deg(cond.hi) }], range: [cond.lo, cond.hi] });

function ekVorzeichen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const qs = sample(rng, [0, 1, 2, 3], 3);
    const angles = qs.map((q) => (level === 1 ? 90 * q + 5 * randInt(rng, 4, 14) : 90 * q + pick(rng, [1, 2, 3, 87, 88, 89])));
    return {
      steps: [{ ...step("Sind sin(α) und cos(α) positiv oder negativ? Wähle das Vorzeichen.", [tbl([["α"], ["sin(α)"], ["cos(α)"]], angles.map((a) => [[deg(a)], [signSel("sin", a)], [signSel("cos", a)]]))],
        `Für α = ${deg(angles[0])}: Liegt P über oder unter der x-Achse? Rechts oder links von der y-Achse?`,
        angles.map((a) => `${deg(a)}: ${quadrantOf(a)}. Quadrant, sin(${sinD(a) > 0 ? "+" : "−"}), cos(${cosD(a) > 0 ? "+" : "−"})`).join("; "),
        [wl("Quadranten", "I: sin +, cos + · II: sin +, cos − · III: sin −, cos − · IV: sin −, cos +"), wl("Einordnen", angles.map((a) => `${deg(a)} liegt im ${quadrantOf(a)}. Quadranten`).join("; ") + (level === 2 ? ". Knapp an der Grenze zählt, auf welcher Seite der Achse P liegt." : "."))]), hintShow: [signCircle(angles)] }],
    };
  }
  const cond = pick(rng, CONDS.filter((c) => c.tex !== "\\sin(\\alpha) \\le 0"));
  const tanAngles = sample(rng, [0, 1, 2, 3], 3).map((q) => 90 * q + 5 * randInt(rng, 3, 15));
  const w = cond.fn === "cos" ? cond.lo - 90 : 0;
  const loMist: Mistake[] = [...(cond.fn === "cos" && w > 0 ? [mk(90 - w, "Das ist der Bereich mit positivem Kosinus – hier soll cos(α) negativ sein.", undefined, "ek.vorzeichen"), ...(w !== 45 ? [mk(w, "sin und cos vertauscht? Zu diesem Winkel gehört der Sinuswert.", undefined, "ek.vertauscht")] : [])] : []), ...(cond.lo < 90 ? [mk(90 - cond.lo, "Das wäre der Winkel für den anderen Funktionswert – sin und cos vertauscht?", undefined, "ek.vertauscht")] : []), mk(cond.hi, "Der kleinere Winkel gehört vorn hin.", undefined, "intervall.vertauscht")];
  return {
    steps: [
      step("Für welche Winkel zwischen 0° und 360° gilt die Bedingung? Gib den Bereich an.", [{ t: "math", tex: cond.tex }, text("", num(cond.lo, { unit: "°", mistakes: loMist }), " ≤ α ≤ ", num(cond.hi, { unit: "°", mistakes: [mk(cond.lo, "Das ist die untere Grenze.", undefined, "intervall.vertauscht")] }))],
        `Zeichne 2 Grenzpunkte in den Einheitskreis. Auf welcher Seite der Linie muss P für α liegen?`,
        `${$(cond.tex)} für ${deg(cond.lo)} ≤ α ≤ ${deg(cond.hi)}`,
        [wl("Grenzwinkel", `Die Gleichheit gilt bei ${deg(cond.lo)} und ${deg(cond.hi)}.`), { ...wl("Bereich", `Dazwischen liegt der Punkt P zum Winkel α ${cond.fn === "sin" ? (cond.lo < 180 ? "oberhalb" : "unterhalb") : "links"} der Grenzlinie: ${deg(cond.lo)} ≤ α ≤ ${deg(cond.hi)}.`), show: [condCircle(cond)] }]),
      { ...step("Ausblick: tan(α) = sin(α) : cos(α). Welches Vorzeichen hat tan(α)?", [tbl([["α"], ["tan(α)"]], tanAngles.map((a) => [[deg(a)], [signSel("tan", a)]]))],
        `Prüfe bei α = ${deg(tanAngles[0])}: Haben sin(α) und cos(α) dort dasselbe Vorzeichen?`,
        tanAngles.map((a) => `tan(${deg(a)}): ${sinD(a) * cosD(a) > 0 ? "+" : "−"}`).join("; "),
        [wl("Vorzeichen von sin und cos", tanAngles.map((a) => `${deg(a)}: sin(${sinD(a) > 0 ? "+" : "−"}), cos(${cosD(a) > 0 ? "+" : "−"})`).join("; ")), wl("Quotient", "Gleiche Vorzeichen → tan positiv (I. und III. Quadrant), verschiedene → negativ.")]), hintShow: [signCircle(tanAngles)] },
    ],
  };
}

// einheitskreis-gleiche-werte ------------------------------------------------

const RELATIONS: { tex: string; sign: 1 | -1; why: string }[] = [
  { tex: "\\sin(180^\\circ - \\alpha) = \\slot{0}\\,\\sin(\\alpha)", sign: 1, why: "Spiegelung an der y-Achse: Die Höhe von P bleibt gleich." },
  { tex: "\\cos(180^\\circ - \\alpha) = \\slot{0}\\,\\cos(\\alpha)", sign: -1, why: "Spiegelung an der y-Achse: P wechselt von rechts nach links." },
  { tex: "\\sin(180^\\circ + \\alpha) = \\slot{0}\\,\\sin(\\alpha)", sign: -1, why: "Eine halbe Drehung: P liegt gegenüber, also auf der anderen Seite der x-Achse." },
  { tex: "\\cos(180^\\circ + \\alpha) = \\slot{0}\\,\\cos(\\alpha)", sign: -1, why: "Eine halbe Drehung: P liegt gegenüber, also auf der anderen Seite der y-Achse." },
  { tex: "\\sin(-\\alpha) = \\slot{0}\\,\\sin(\\alpha)", sign: -1, why: "Spiegelung an der x-Achse: Die Höhe wechselt das Vorzeichen." },
  { tex: "\\cos(-\\alpha) = \\slot{0}\\,\\cos(\\alpha)", sign: 1, why: "Spiegelung an der x-Achse: P bleibt auf derselben Seite der y-Achse." },
  { tex: "\\sin(360^\\circ - \\alpha) = \\slot{0}\\,\\sin(\\alpha)", sign: -1, why: "360° − α landet wie −α: gespiegelt an der x-Achse." },
  { tex: "\\cos(360^\\circ - \\alpha) = \\slot{0}\\,\\cos(\\alpha)", sign: 1, why: "360° − α landet wie −α: gespiegelt an der x-Achse, cos bleibt." },
  { tex: "\\sin(\\alpha + 360^\\circ) = \\slot{0}\\,\\sin(\\alpha)", sign: 1, why: "Eine volle Umdrehung führt P an dieselbe Stelle." },
  { tex: "\\cos(\\alpha - 360^\\circ) = \\slot{0}\\,\\cos(\\alpha)", sign: 1, why: "Eine volle Umdrehung führt P an dieselbe Stelle." },
];

function ekGleicheWerte(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = retry(() => { const v = randInt(rng, 5, 175); return v !== 90 ? v : null; });
    const mist: Mistake[] = [mk(360 - a, "Das hat denselben Kosinuswert – gesucht ist derselbe Sinuswert.", "Gleicher Sinus heißt: P liegt auf derselben Höhe. Das erreicht man durch Spiegeln an der y-Achse.", "ek.sin-cos-symmetrie"), mk(a + 180, "Eine halbe Drehung weiter liegt P unter der x-Achse – der Sinus wechselt das Vorzeichen.", undefined, "ek.halbe-drehung")];
    if (a < 90) mist.push(mk(90 - a, "90° − α gehört zum Kosinuswert von α, nicht zum Sinuswert.", undefined, "ek.komplement"));
    return {
      steps: [step(`Gib einen zweiten Winkel zwischen 0° und 180° an, der denselben Sinuswert hat wie α = ${deg(a)}.`, [{ t: "unitcircle", angle: a, show: ["sin"] }, text(`sin(${deg(a)}) = sin `, num(180 - a, { unit: "°", mistakes: mist }))],
        `Für α = ${deg(a)}: Gleicher Sinus heißt gleiche Höhe. Spiegle P an der y-Achse.`,
        `sin(${deg(a)}) = sin(180° − ${deg(a)}) = sin(${deg(180 - a)})`,
        [{ ...wl("Gleiche Höhe", "Punkte auf gleicher Höhe liegen spiegelbildlich zur y-Achse: P′ entsteht aus P durch Spiegeln an der y-Achse."), show: [{ t: "unitcircle", angle: a, show: ["sin"], mirror: 180 - a }] }, wl("Winkel", `180° − ${deg(a)} = ${deg(180 - a)}`)])],
    };
  }
  if (level === 2) {
    const fn = pick(rng, ["sin", "cos"] as const);
    const a = retry(() => { const v = 5 * randInt(rng, 1, 71); return v % 90 !== 0 ? v : null; });
    const [lo, hi] = pick(rng, [[360, 720], [-360, 0], [720, 1080]] as [number, number][]);
    const f = fn === "sin" ? sinD : cosD;
    const sols: number[] = [];
    for (let b = lo + 1; b < hi; b++) if (Math.abs(f(b) - f(a)) < 1e-9) sols.push(b);
    const other = fn === "sin" ? cosD : sinD;
    const wrong: number[] = [];
    for (let b = lo + 1; b < hi; b++) if (Math.abs(other(b) - other(a)) < 1e-9 && !sols.includes(b)) wrong.push(b);
    const outside = [a, norm360(fn === "sin" ? 180 - a : 360 - a), -a].filter((v, i, arr) => !sols.includes(v) && !wrong.includes(v) && arr.indexOf(v) === i && (v <= lo || v >= hi));
    return {
      steps: [step(`Gib alle Winkel β mit ${deg(lo)} < β < ${deg(hi)} an, für die ${fn}(β) = ${fn}(${deg(a)}) gilt.`, [{ t: "solset", answer: sols, fields: 2, signed: true, noEmpty: true, allLabel: false, mistakes: [...wrong.map((v) => ({ value: v, message: `Dieser Winkel hat denselben ${fn === "sin" ? "Kosinus" : "Sinus"}wert – gesucht ist derselbe ${fn === "sin" ? "Sinus" : "Kosinus"}wert.`, code: "ek.sin-cos-symmetrie" })), ...outside.map((v) => ({ value: v, message: `Dieser Winkel liegt nicht im Bereich. Addiere oder subtrahiere 360°.`, code: "ek.bereich" }))] }],
        `Finde zuerst beide Winkel zwischen 0° und 360° mit gleichem ${fn === "sin" ? "Sinus" : "Kosinus"}. Dann addiere oder subtrahiere 360°.`,
        `Zwischen 0° und 360°: ${deg(a)} und ${deg(fn === "sin" ? norm360(180 - a) : 360 - a)}. Verschoben in den Bereich: ${sols.map(deg).join(" und ")}.`,
        [
          wl("Symmetrie", fn === "sin" ? `Gleicher Sinus: ${deg(a)} und 180° − ${deg(a)} = ${deg(180 - a)}${180 - a < 0 ? ` (also ${deg(norm360(180 - a))})` : ""}.` : `Gleicher Kosinus: ${deg(a)} und 360° − ${deg(a)} = ${deg(360 - a)}.`),
          wl("Umdrehungen", `Ganze Umdrehungen (± 360°) ändern nichts: ${sols.map(deg).join(" und ")} liegen im Bereich.`),
        ])],
    };
  }
  const rel = sample(rng, RELATIONS, 4);
  return {
    steps: [step("Ergänze das Vorzeichen, sodass die Gleichung für alle Winkel α gilt.", rel.map((r) => ({ t: "math" as const, tex: r.tex, slots: [sel(PM, r.sign > 0 ? 0 : 1, [{ option: r.sign > 0 ? 1 : 0, message: "Zeichne α und den anderen Winkel am Einheitskreis ein: Wo liegen die beiden Punkte?", why: r.why }])] })),
      "Zeichne 2 Winkel in denselben Einheitskreis: α im ersten Quadranten und den Winkel aus der Gleichung. Wie liegen die Punkte zueinander?",
      rel.map((r) => `${r.sign > 0 ? "+" : "−"}: ${r.why}`).join(" "),
      rel.map((r, i) => wl(`Gleichung ${i + 1}`, r.why + ` Also ${r.sign > 0 ? "+" : "−"}.`)))],
  };
}

// sinusfkt-graph-ablesen -----------------------------------------------------

function sinusGraphAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [x0, x1] = pick(rng, [[0, 360], [-180, 180], [-360, 0]] as [number, number][]);
    const g = degCoord(x0, x1, 30, 90, -1.5, 1.5, 0.5, { graphs: [{ fn: degFn("sin"), label: "sin" }] });
    const xs: number[] = [];
    for (let x = x0; x <= x1; x += 90) xs.push(x);
    const ext = pick(rng, [1, -1]);
    const xExt = xs.find((x) => Math.abs(sinD(x) - ext) < 1e-9)!;
    const yAsk = sample(rng, xs.filter((x) => x !== xExt), 2);
    const parts: Content[] = [
      text(`${ext > 0 ? "Hochpunkt H" : "Tiefpunkt T"}( `, num(xExt, { unit: "°", mistakes: [mk(ext > 0 ? xExt + 180 : xExt - 180, "Das ist der Punkt auf der anderen Seite.", undefined, "graph.hoch-tief")] }), ` | ${fmt(ext)} )`),
      ...yAsk.map((x, i) => text(`${["P", "Q"][i]}( ${deg(x)} | `, num(sinD(x), { width: 2, mistakes: [mk(cosD(x), "Das ist der Kosinuswert – der Graph zeigt die Sinusfunktion.", undefined, "sin-cos.vertauscht")] }), " )")),
    ];
    return {
      steps: [step("Ergänze die fehlenden Koordinaten der Punkte auf dem Graphen der Sinusfunktion.", [g, ...parts],
        `Geh bei x = ${deg(yAsk[0])} senkrecht zum Graphen und lies dort den y-Wert ab.`,
        `${ext > 0 ? "Hochpunkt" : "Tiefpunkt"} bei ${deg(xExt)}; ${yAsk.map((x) => `sin(${deg(x)}) = ${fmt(sinD(x))}`).join(", ")}.`,
        [wl("Hoch- und Tiefpunkt", `Im gezeichneten Bereich hat der Graph bei ${deg(xExt)} den Wert ${fmt(ext)}.`), wl("Werte ablesen", yAsk.map((x) => `bei ${deg(x)}: ${fmt(sinD(x))}`).join("; "))])],
    };
  }
  if (level === 2) {
    const fn = pick(rng, ["sin", "cos"] as const);
    const f = fn === "sin" ? sinD : cosD;
    const g = degCoord(0, 360, 30, 90, -1.2, 1.2, 0.1, { graphs: [{ fn: degFn(fn), label: fn }] });
    const xs = sample(rng, [30, 60, 120, 150, 210, 240, 300, 330], 2);
    const c = pick(rng, [0.5, -0.5]);
    const sols: number[] = [];
    for (let x = 0; x < 360; x += 30) if (Math.abs(f(x) - c) < 1e-9) sols.push(x);
    return {
      steps: [
        step(`Lies am Graphen der ${fn === "sin" ? "Sinus" : "Kosinus"}funktion ab (auf Zehntel genau).`, [g, ...xs.map((x) => text(`${fn}(${deg(x)}) ≈ `, readGap(roundTo(f(x), 1), 0.06, [mk(fn === "sin" ? cosD(x) : sinD(x), "Achte darauf, welche Funktion gezeichnet ist.", undefined, "sin-cos.vertauscht")])))],
          `Geh bei x = ${deg(xs[0])} senkrecht zum Graphen und lies den Wert auf der y-Achse ab.`,
          xs.map((x) => `${fn}(${deg(x)}) ≈ ${fixed(f(x), 1)}`).join("; "),
          [wl("Stelle suchen", xs.map((x) => `α = ${deg(x)}`).join(" und ")), wl("Ablesen", xs.map((x) => `${fn}(${deg(x)}) ≈ ${fixed(f(x), 1)}`).join("; "))]),
        step(`Gib alle Winkel zwischen 0° und 360° an, für die ${fn}(α) = ${fmt(c)} gilt.`, [{ ...g, hlines: [{ y: c, color: "coral" }] }, { t: "solset", answer: sols, fields: 2, tolerance: 3, noEmpty: true, allLabel: false }],
          `Wo schneidet die Linie bei y = ${fmt(c)} den Graphen zwischen 0° und 360°?`,
          `${fn}(α) = ${fmt(c)} für α = ${sols.map(deg).join(" und ")}.`,
          [wl("Schnittpunkte", `Die Linie y = ${fmt(c)} schneidet den Graphen zweimal.`), wl("Ablesen", sols.map(deg).join(" und "))]),
      ],
    };
  }
  const fn = pick(rng, ["sin", "cos"] as const);
  const f = fn === "sin" ? sinD : cosD;
  const [x0, x1] = pick(rng, [[-360, 720], [-720, 360], [0, 1080], [-1080, 0], [-540, 540]] as [number, number][]);
  const cs: [number, string][] = [[0.5, "0,5"], [-0.5, "−0,5"], [Math.sqrt(3) / 2, "$\\frac{\\sqrt{3}}{2}$"], [-Math.sqrt(3) / 2, "$-\\frac{\\sqrt{3}}{2}$"], [1, "1"], [-1, "−1"]];
  const [c, cText] = pick(rng, cs);
  const sols: number[] = [];
  for (let x = x0; x <= x1; x += 30) if (Math.abs(f(x) - c) < 1e-6) sols.push(x);
  const g = degCoord(x0, x1, 30, 180, -1.5, 1.5, 0.5, { graphs: [{ fn: degFn(fn), label: fn }], hlines: [{ y: clean(c), color: "coral" }] });
  const base = sols.filter((x) => x >= 0 && x < 360);
  return {
    steps: [step(`Gib alle Winkel α mit ${deg(x0)} ≤ α ≤ ${deg(x1)} an, für die ${fn}(α) = ${cText} gilt.`, [g, { t: "solset", answer: sols, fields: 6, signed: true, tolerance: 3, noEmpty: true, allLabel: false }],
      "Finde zuerst die Lösungen zwischen 0° und 360°. Dann addiere und subtrahiere 360°, solange du im Bereich bleibst.",
      `Grundlösungen ${base.map(deg).join(" und ")}; alle: ${sols.map(deg).join("; ")}.`,
      [wl("Grundlösungen", `Zwischen 0° und 360°: ${base.map(deg).join(" und ")}.`), wl("Periode 360°", `Alle Lösungen im Bereich: ${sols.map(deg).join("; ")}.`)])],
  };
}

// sinusfkt-eigenschaften -----------------------------------------------------

const PROPS_TRUE = [
  "Die Sinusfunktion hat unendlich viele Nullstellen.",
  "Für alle Winkel gilt sin(−α) = −sin(α).",
  "Für alle Winkel gilt cos(−α) = cos(α).",
  "Der Graph der Kosinusfunktion ist symmetrisch zur y-Achse.",
  "Der Graph der Sinusfunktion ist punktsymmetrisch zum Ursprung.",
  "Für alle Winkel gilt sin(α + 360°) = sin(α).",
  "Benachbarte Hochpunkte der Sinusfunktion sind 360° voneinander entfernt.",
  "Die Kosinusfunktion nimmt jeden Wert zwischen −1 und 1 an.",
];
const PROPS_FALSE: [string, string][] = [
  ["Für alle Winkel gilt cos(−α) = −cos(α).", "Prüfe mit α = 0°: cos(0°) = 1, aber −cos(0°) = −1."],
  ["Der Graph der Sinusfunktion ist symmetrisch zur y-Achse.", "Prüfe: sin(90°) = 1, aber sin(−90°) = −1."],
  ["Die Sinusfunktion nimmt auch den Wert 2 an.", "Die y-Koordinate eines Punkts auf dem Einheitskreis liegt immer zwischen −1 und 1."],
  ["Für alle Winkel gilt sin(α + 180°) = sin(α).", "Prüfe mit α = 90°: sin(270°) = −1, nicht 1."],
  ["Zwei benachbarte Nullstellen der Sinusfunktion sind 360° voneinander entfernt.", "Zwischen 0° und 360° liegt noch die Nullstelle 180°."],
  ["Die Kosinusfunktion hat bei 90° einen Hochpunkt.", "cos(90°) = 0 – der Hochpunkt liegt bei 0°."],
  ["Die Sinusfunktion hat nur endlich viele Hochpunkte.", "Nach jeder Periode kommt ein neuer Hochpunkt."],
];

function sinusEigenschaften(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const fn = pick(rng, ["Sinus", "Kosinus"]);
    const props = sample(rng, [
      ["Periode", 360, "°", [mk(180, "Das ist der Abstand zweier Nullstellen – eine halbe Periode.", undefined, "periode.halbe")]],
      ["Amplitude", 1, "", [mk(2, "Das ist der Abstand von größtem und kleinstem Wert – die Amplitude ist die Hälfte.", undefined, "amplitude.doppelt")]],
      ["größter Funktionswert", 1, "", [mk(360, "Gesucht ist der Wert auf der y-Achse, nicht der Winkel.", undefined, "ablesen.achse")]],
      ["kleinster Funktionswert", -1, "", [mk(0, "Die Funktion wird auch negativ.", undefined, "wert.negativ")]],
    ] as [string, number, string, Mistake[]][], randInt(rng, 2, 4));
    const showGraph = coin(rng);
    const need = new Set(props.map(([name]) => name));
    const period = need.has("Periode");
    const range = need.has("größter Funktionswert") || need.has("kleinster Funktionswert");
    const hint = [
      ...(period && range ? ["Am Einheitskreis: Wie weit drehst du P bis zum Start, und welchen größten und kleinsten y-Wert hat P?"] : period ? ["Am Einheitskreis: Wie weit musst du P drehen, bis es wieder am Start ist?"] : range ? ["Am Einheitskreis: Welchen größten und kleinsten y-Wert hat P?"] : []),
      ...(need.has("Amplitude") ? ["Amplitude: Abstand von der Mittellinie zum Hochpunkt."] : []),
    ].join(" ");
    return {
      steps: [step(`Ergänze die Eigenschaften der ${fn}funktion.`, [
        ...(showGraph ? [degCoord(0, 720, 30, 90, -1.5, 1.5, 0.5, { graphs: [{ fn: degFn(fn === "Sinus" ? "sin" : "cos"), label: fn === "Sinus" ? "sin" : "cos" }] })] : []),
        ...props.map(([name, v, u, ms]) => text(`${name}: `, num(v, { mistakes: ms, ...(u ? { unit: u } : {}) }))),
      ], hint,
        props.map(([name, v, u]) => `${name} ${fmt(v)}${u}`).join("; "),
        [wl("Einheitskreis", "Nach 360° ist P wieder am Start; seine Koordinaten liegen zwischen −1 und 1."), wl("Eigenschaften", "Periode 360°, Amplitude 1, größter Wert 1, kleinster Wert −1.")])],
    };
  }
  if (level === 2) {
    const fn = pick(rng, ["sin", "cos"] as const);
    const kind = pick(rng, ["Nullstellen", "Hochpunkte", "Tiefpunkte"]);
    const f = fn === "sin" ? sinD : cosD;
    const [lo, hi] = retry(() => { const l = pick(rng, [-360, -180, 0, 180, 360]); const h = l + pick(rng, [360, 540, 720]); return [l, h]; });
    const sols: number[] = [];
    for (let x = lo; x <= hi; x += 90) {
      const v = f(x);
      if ((kind === "Nullstellen" && Math.abs(v) < 1e-9) || (kind === "Hochpunkte" && Math.abs(v - 1) < 1e-9) || (kind === "Tiefpunkte" && Math.abs(v + 1) < 1e-9)) sols.push(x);
    }
    const other = fn === "sin" ? cosD : sinD;
    const wrongs: number[] = [];
    for (let x = lo; x <= hi; x += 90) { const v = other(x); if ((kind === "Nullstellen" && Math.abs(v) < 1e-9) || (kind === "Hochpunkte" && Math.abs(v - 1) < 1e-9) || (kind === "Tiefpunkte" && Math.abs(v + 1) < 1e-9)) if (!sols.includes(x)) wrongs.push(x); }
    const what = kind === "Nullstellen" ? "eine Nullstelle" : kind === "Hochpunkte" ? "einen Hochpunkt" : "einen Tiefpunkt";
    return {
      steps: [step(`Gib alle Winkel α mit ${deg(lo)} ≤ α ≤ ${deg(hi)} an, bei denen die ${fn === "sin" ? "Sinus" : "Kosinus"}funktion ${what} hat.`, [{ t: "solset", answer: sols, fields: 5, signed: true, noEmpty: true, allLabel: false, mistakes: wrongs.slice(0, 3).map((v) => ({ value: v, message: `Das gilt für die ${fn === "sin" ? "Kosinus" : "Sinus"}funktion.`, code: "sin-cos.vertauscht" })) }],
        "Finde eine solche Stelle zwischen 0° und 360° und geh dann in Schritten der Periode weiter.",
        `${kind}: ${sols.map(deg).join("; ")}`,
        [wl("Eine Stelle", kind === "Nullstellen" ? `${fn === "sin" ? "sin(0°) = 0 und sin(180°) = 0" : "cos(90°) = 0 und cos(270°) = 0"}: Nullstellen alle 180°.` : `${kind === "Hochpunkte" ? "Wert 1" : "Wert −1"} bei ${deg(fn === "sin" ? (kind === "Hochpunkte" ? 90 : 270) : kind === "Hochpunkte" ? 0 : 180)}, dann alle 360°.`), wl("Im Bereich", sols.map(deg).join("; "))])],
    };
  }
  const trues = sample(rng, PROPS_TRUE, randInt(rng, 2, 3));
  const falses = sample(rng, PROPS_FALSE, 5 - trues.length);
  const items = [...trues.map((t) => ({ text: t, ok: true, msg: "Diese Aussage stimmt auch – prüfe sie mit einem Beispielwinkel." })), ...falses.map(([t, why]) => ({ text: t, ok: false, msg: why }))];
  return {
    steps: [step("Welche Aussagen sind wahr? Wähle alle passenden.", [multiChoice(rng, items)],
      "Nimm für jede Aussage einen Beispielwinkel wie 0°, 90° oder 180° und prüfe sie am Einheitskreis.",
      `Wahr: ${trues.join(" ")}`,
      [wl("Prüfen", "Eine Aussage „für alle Winkel“ ist schon falsch, wenn ein einziges Gegenbeispiel existiert."), ...falses.map(([t, why]) => wl("Falsch", `${t} ${why}`))])],
  };
}

// kosinusfkt-verschiebung ----------------------------------------------------

const SIN_FEAT: Record<string, [number, number, string]> = { H: [90, 1, "Hochpunkt"], T: [270, -1, "Tiefpunkt"], N: [0, 0, "steigende Nullstelle"], F: [180, 0, "fallende Nullstelle"] };
const COS_FEAT: Record<string, number> = { H: 0, T: 180, N: 270, F: 90 };

function kosinusVerschiebung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const feat = pick(rng, ["H", "T", "N", "F"]);
    const [, y, featName] = SIN_FEAT[feat];
    const [lo, hi] = pick(rng, [[-360, 360], [-180, 540], [-540, 180]] as [number, number][]);
    const within = (b: number) => [-1080, -720, -360, 0, 360, 720, 1080].map((k) => b + k).filter((x) => x > lo && x < hi);
    const fromSin = coin(rng);
    const sets = { sin: within(SIN_FEAT[feat][0]), cos: within(COS_FEAT[feat]) };
    const [P, Q] = retry(() => { const p = pick(rng, fromSin ? sets.sin : sets.cos), q = pick(rng, fromSin ? sets.cos : sets.sin); return p !== q && Math.abs(q - p) <= 450 ? [p, q] : null; });
    const shift = Q - P;
    const g = degCoord(lo, hi, 30, 90, -1.5, 1.5, 0.5, { graphs: [{ fn: degFn("sin"), label: "sin" }, { fn: degFn("cos"), label: "cos", color: "coral" }], points: [{ at: [P, y], label: "P" }, { at: [Q, y], label: "Q" }] });
    const moved = fromSin ? "Sinusgraphen" : "Kosinusgraphen";
    return {
      steps: [step(`P und Q sind entsprechende Punkte (${featName}). Um wie viel Grad und in welche Richtung musst du den ${moved} verschieben, damit P auf Q landet?`, [g, text("um ", num(Math.abs(shift), { unit: "°", mistakes: [mk(360 - Math.abs(shift), "Miss den Abstand von P bis Q direkt auf der x-Achse.", undefined, "verschiebung.falsch")] }), " nach ", sel(["links", "rechts"], shift < 0 ? 0 : 1, [{ option: shift < 0 ? 1 : 0, message: "Liegt Q links oder rechts von P?" }]))],
        `P liegt bei ${deg(P)}, Q bei ${deg(Q)}. Wie groß ist der Unterschied?`,
        `P bei ${deg(P)}, Q bei ${deg(Q)}: Verschiebung um ${deg(Math.abs(shift))} nach ${shift < 0 ? "links" : "rechts"}.`,
        [wl("Ablesen", `P liegt bei ${deg(P)}, Q bei ${deg(Q)}.`), wl("Differenz", `${deg(Q)} − (${deg(P)}) = ${deg(shift)}: ${shift < 0 ? "nach links" : "nach rechts"}.`)])],
    };
  }
  if (level === 2) {
    const forms: { tex: string; ans: number; check: (a: number) => [string, number] }[] = [
      { tex: "\\cos(\\alpha) = \\sin(\\alpha + \\slot{0}^\\circ)", ans: 90, check: (a) => [`\\cos(${degTex(a)}) = \\sin(${degTex(a)} + 90^\\circ) = \\sin(\\slot{0}^\\circ)`, a + 90] },
      { tex: "\\sin(\\alpha) = \\cos(\\alpha - \\slot{0}^\\circ)", ans: 90, check: (a) => [`\\sin(${degTex(a)}) = \\cos(${degTex(a)} - 90^\\circ) = \\cos(\\slot{0}^\\circ)`, a - 90] },
      { tex: "\\cos(\\alpha) = \\sin(\\alpha - \\slot{0}^\\circ)", ans: 270, check: (a) => [`\\cos(${degTex(a)}) = \\sin(${degTex(a)} - 270^\\circ) = \\sin(\\slot{0}^\\circ)`, a - 270] },
      { tex: "\\sin(\\alpha) = \\cos(\\alpha + \\slot{0}^\\circ)", ans: 270, check: (a) => [`\\sin(${degTex(a)}) = \\cos(${degTex(a)} + 270^\\circ) = \\cos(\\slot{0}^\\circ)`, a + 270] },
    ];
    const fm = pick(rng, forms);
    const a0 = 5 * randInt(rng, 2, 34);
    const [checkTex, checkAns] = fm.check(a0);
    return {
      steps: [
        step("Ergänze die kleinste positive Zahl, sodass die Gleichung für alle α gilt.", [{ t: "math", tex: fm.tex, slots: [num(fm.ans, { mistakes: [mk(360 - fm.ans, "Verschiebe in die andere Richtung – schau auf das Rechenzeichen.", "Der Kosinusgraph entsteht aus dem Sinusgraphen durch Verschieben um 90° nach links. Ein Plus im Argument verschiebt nach links.", "verschiebung.richtung")] })] }],
          `Bei α = 0 liegt der Hochpunkt von cos(α). Wie weit ist der nächste Hochpunkt von sin(α) entfernt?`,
          `${$(fm.tex.replace("\\slot{0}", String(fm.ans)))}`,
          [wl("Verschiebung", "cos(α) = sin(α + 90°): Der Sinusgraph um 90° nach links ergibt den Kosinusgraphen."), wl("Umstellen", fm.ans === 90 ? "Hier: 90°." : "90° nach links ist dasselbe wie 270° nach rechts (eine volle Periode 360° weniger). Hier: 270°.")]),
        step(`Prüfe mit α = ${deg(a0)}: Ergänze.`, [{ t: "math", tex: checkTex, slots: [num(checkAns, { mistakes: [mk(a0, "Setze α in die Klammer ein und rechne die Verschiebung mit.", undefined, "einsetzen")] })] }],
          `Setze ${deg(a0)} für α in die rechte Seite ein und rechne die Klammer aus.`,
          `${deg(a0)} ${checkAns > a0 ? "+" : "−"} ${deg(Math.abs(checkAns - a0))} = ${deg(checkAns)}`,
          [wl("Einsetzen", `α = ${deg(a0)} in die Klammer einsetzen.`), wl("Rechnen", `${deg(a0)} ${checkAns > a0 ? "+" : "−"} ${deg(Math.abs(checkAns - a0))} = ${deg(checkAns)}`)]),
      ],
    };
  }
  const pool: { text: string; ok: boolean; msg: string }[] = [
    { text: "Verschiebt man den Sinusgraphen um 90° nach links, erhält man den Kosinusgraphen.", ok: true, msg: "Stimmt: cos(α) = sin(α + 90°)." },
    { text: "Verschiebt man den Sinusgraphen um 270° nach rechts, erhält man den Kosinusgraphen.", ok: true, msg: "Stimmt auch: 270° nach rechts sind 90° nach links minus eine volle Periode." },
    { text: "Verschiebt man den Sinusgraphen um 450° nach links, erhält man den Kosinusgraphen.", ok: true, msg: "Stimmt: 450° = 90° + 360°." },
    { text: "Verschiebt man den Kosinusgraphen um 90° nach rechts, erhält man den Sinusgraphen.", ok: true, msg: "Stimmt: Das ist die Umkehrung von „Sinus 90° nach links“." },
    { text: "Für alle α gilt cos(α) = sin(α − 270°).", ok: true, msg: "Stimmt: −270° und +90° unterscheiden sich um 360°." },
    { text: "Verschiebt man den Sinusgraphen um 90° nach rechts, erhält man den Kosinusgraphen.", ok: false, msg: "Nach rechts entsteht der an der x-Achse gespiegelte Kosinusgraph: sin(α − 90°) = −cos(α)." },
    { text: "Verschiebt man den Sinusgraphen um 180° nach links, erhält man den Kosinusgraphen.", ok: false, msg: "Um 180° verschoben entsteht der gespiegelte Sinusgraph." },
    { text: "Für alle α gilt cos(α) = sin(α − 90°).", ok: false, msg: "Prüfe mit α = 0°: cos(0°) = 1, aber sin(−90°) = −1." },
    { text: "Verschiebt man den Sinusgraphen um 270° nach links, erhält man den Kosinusgraphen.", ok: false, msg: "270° nach links entspricht 90° nach rechts – das passt nicht." },
  ];
  const t = sample(rng, pool.filter((p) => p.ok), randInt(rng, 2, 3));
  const f = sample(rng, pool.filter((p) => !p.ok), 5 - t.length);
  return {
    steps: [step("Welche Aussagen sind wahr? Wähle alle passenden.", [degCoord(-360, 360, 30, 90, -1.5, 1.5, 0.5, { graphs: [{ fn: degFn("sin"), label: "sin" }, { fn: degFn("cos"), label: "cos", color: "coral" }] }), multiChoice(rng, [...t, ...f])],
      "Eine Verschiebung um eine volle Periode (360°) ändert den Graphen nicht. Prüfe Aussagen mit α = 0°.",
      `Wahr: ${t.map((x) => x.text).join(" ")}`,
      [wl("Grundregel", "cos(α) = sin(α + 90°): Sinus um 90° nach links ergibt Kosinus."), wl("Weitere Verschiebungen", "Dazu kann man ganze Perioden addieren: 90° + 360° = 450° nach links, 90° − 360° = −270°, also 270° nach rechts.")])],
  };
}

// einheitskreis-taschenrechner -----------------------------------------------

function ekTaschenrechner(level: Level, rng: Rng): Draft {
  const a = level === 1 ? retry(() => { const v = randInt(rng, 1, 179); return v % 15 !== 0 ? v : null; })
    : retry(() => { const v = coin(rng) ? randInt(rng, 361, 719) : -randInt(rng, 1, 359); return v % 15 !== 0 ? v : null; });
  const s = Math.sin(rad(a)), c = Math.cos(rad(a));
  const radMist = (fn: "sin" | "cos"): Mistake => mk(roundTo(fn === "sin" ? Math.sin(a) : Math.cos(a), 3), "Steht dein Taschenrechner auf Bogenmaß (RAD)? Stell ihn auf Grad (DEG).", "Im Bogenmaß-Modus rechnet der Taschenrechner mit der Zahl als Bogenmaß, nicht als Gradzahl.", "tr.modus");
  const fields = [text(`sin(${deg(a)}) ≈ `, roundGap(s, 3, [radMist("sin")])), text(`cos(${deg(a)}) ≈ `, roundGap(c, 3, [radMist("cos")]))];
  const worked = [
    wl("Modus", "Der Taschenrechner muss auf Grad (DEG) stehen."),
    wl("Rechnen", `sin(${deg(a)}) = ${fixed(s, 5)}…, cos(${deg(a)}) = ${fixed(c, 5)}…`),
    wl("Runden", `auf Tausendstel: ${fixed(s, 3)} und ${fixed(c, 3)}`),
  ];
  if (level <= 2) return { steps: [{ ...step("Berechne und runde auf Tausendstel.", fields, `Stell den Taschenrechner auf Grad (DEG). Prüfe bei ${deg(a)}, ob das Vorzeichen zu P am Einheitskreis passt.`, `sin(${deg(a)}) ≈ ${fixed(s, 3)}, cos(${deg(a)}) ≈ ${fixed(c, 3)}`, worked), hintRetry: `${deg(a)} liegt im ${["ersten", "zweiten", "dritten", "vierten"][quadrantOf(a) - 1]} Quadranten: Dort ist sin(α) ${s > 0 ? "positiv" : "negativ"} und cos(α) ${c > 0 ? "positiv" : "negativ"}.` }] };
  const b = retry(() => { const v = coin(rng) ? randInt(rng, 91, 359) : coin(rng) ? randInt(rng, 361, 719) : -randInt(rng, 1, 359); return v % 15 !== 0 ? v : null; });
  const sb = Math.sin(rad(b)), cb = Math.cos(rad(b));
  return {
    steps: [
      step(`Sag voraus: Welches Vorzeichen haben sin(${deg(b)}) und cos(${deg(b)})?`, [text(`sin(${deg(b)}): `, signSel("sin", b), `     cos(${deg(b)}): `, signSel("cos", b))],
        b > 360 ? `Zieh von ${deg(b)} ganze Umdrehungen ab: In welchem Quadranten landet P dann?` : b < 0 ? `Addiere zu ${deg(b)} ganze Umdrehungen, bis der Winkel positiv ist: In welchem Quadranten landet P dann?` : `Dreh P von 0° aus um ${deg(b)} gegen den Uhrzeigersinn: In welchem Quadranten landet P?`,
        `${deg(b)} landet wie ${deg(norm360(b))} im ${quadrantOf(b)}. Quadranten: sin(${sb > 0 ? "+" : "−"}), cos(${cb > 0 ? "+" : "−"}).`,
        [wl("Umdrehungen", `${deg(b)} landet wie ${deg(norm360(b))}.`), wl("Quadrant", `${quadrantOf(b)}. Quadrant: sin(${sb > 0 ? "positiv" : "negativ"}), cos(${cb > 0 ? "positiv" : "negativ"}).`)]),
      step("Berechne jetzt und runde auf Tausendstel.", [text(`sin(${deg(b)}) ≈ `, roundGap(sb, 3, [mk(roundTo(Math.sin(b), 3), "Steht dein Taschenrechner auf Bogenmaß (RAD)?", undefined, "tr.modus")])), text(`cos(${deg(b)}) ≈ `, roundGap(cb, 3, [mk(roundTo(Math.cos(b), 3), "Steht dein Taschenrechner auf Bogenmaß (RAD)?", undefined, "tr.modus")]))],
        `Rechne sin(${deg(b)}) und cos(${deg(b)}) im Gradmodus. Stimmen die Vorzeichen mit deiner Vorhersage?`,
        `sin(${deg(b)}) ≈ ${fixed(sb, 3)}, cos(${deg(b)}) ≈ ${fixed(cb, 3)}`,
        [wl("Rechnen", `sin(${deg(b)}) = ${fixed(sb, 5)}…, cos(${deg(b)}) = ${fixed(cb, 5)}…`), wl("Vergleich", "Vergleiche die Vorzeichen mit deiner Vorhersage.")]),
    ],
  };
}

// ===========================================================================
// Streifzug: Paare suchen

/** exakter Wert als TeX (0, ±1/2, ±√2/2, ±√3/2, ±1) */
function exactTex(v: number): string {
  const sign = v < -1e-9 ? "-" : "";
  const x = Math.abs(v);
  const table: [number, string][] = [[0, "0"], [0.5, "\\frac{1}{2}"], [Math.SQRT1_2, "\\frac{\\sqrt{2}}{2}"], [Math.sqrt(3) / 2, "\\frac{\\sqrt{3}}{2}"], [1, "1"]];
  const hit = table.find(([t]) => Math.abs(t - x) < 1e-9);
  if (!hit) throw new Error("kein exakter Wert " + v);
  return hit[1] === "0" ? "0" : sign + hit[1];
}
function altTex(rng: Rng, v: number): string {
  const sign = v < -1e-9 ? "-" : "";
  const x = Math.abs(v);
  if (Math.abs(x - Math.SQRT1_2) < 1e-9) return pick(rng, [sign + "\\frac{1}{\\sqrt{2}}", sign + "\\frac{\\sqrt{2}}{2}", "\\approx " + sign + "0{,}7071"]);
  if (Math.abs(x - Math.sqrt(3) / 2) < 1e-9) return pick(rng, [sign + "\\frac{\\sqrt{3}}{2}", "\\approx " + sign + "0{,}8660"]);
  if (Math.abs(x - 0.5) < 1e-9) return sign + pick(rng, ["\\frac{1}{2}", "0{,}5"]);
  return exactTex(v);
}

function sinwerteExakt(level: Level, rng: Rng): Draft {
  type Item = { left: string; v: number };
  let items: Item[];
  if (level === 1) items = sample(rng, [90, 120, 135, 150, 180], randInt(rng, 3, 4)).map((a) => ({ left: $(`\\sin(${degTex(a)})`), v: sinD(a) }));
  else {
    const pool: Item[] = [];
    for (const a of [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]) {
      if (level === 2) { pool.push({ left: $(`\\sin(${degTex(a)})`), v: sinD(a) }, { left: $(`\\cos(${degTex(a)})`), v: cosD(a) }); }
      else { const p = degToPi(a); if (a !== 0) pool.push({ left: $(`\\sin\\left(${piTex(p)}\\right)`), v: sinD(a) }, { left: $(`\\cos\\left(${piTex(p)}\\right)`), v: cosD(a) }); }
    }
    items = retry(() => { const s = sample(rng, pool, 4); return new Set(s.map((x) => Math.round(x.v * 1e6))).size === 4 ? s : null; });
  }
  const used = new Set(items.map((x) => Math.round(x.v * 1e6)));
  const allVals = [0, 0.5, Math.SQRT1_2, Math.sqrt(3) / 2, 1].flatMap((v) => (v === 0 ? [0] : [v, -v]));
  const negs = items.map((x) => -x.v).filter((w) => Math.abs(w) > 1e-9 && !used.has(Math.round(w * 1e6)));
  const unusedPos = allVals.filter((w) => w > 0 && !used.has(Math.round(w * 1e6)));
  const distract = level === 1 && unusedPos.length && coin(rng, 0.6) ? pick(rng, unusedPos) : negs.length && coin(rng) ? pick(rng, negs) : pick(rng, allVals.filter((w) => !used.has(Math.round(w * 1e6))));
  const rightVals = shuffle(rng, [...items.map((x) => x.v), distract]);
  const rightTex = rightVals.map((v) => $(level === 3 ? altTex(rng, v) : exactTex(v)));
  const answer = items.map((x) => rightVals.findIndex((v) => Math.abs(v - x.v) < 1e-9));
  const dIdx = rightVals.findIndex((v) => Math.abs(v - distract) < 1e-9);
  const mistakes = items.map((x, i) => (Math.abs(x.v + distract) < 1e-9 ? { left: i, right: dIdx, message: "Achte auf das Vorzeichen: In welchem Quadranten liegt P?" } : null)).filter((m): m is { left: number; right: number; message: string } => !!m);
  return {
    steps: [step(level === 3 ? "Ordne jedem Term seinen Wert zu. Ein Wert bleibt übrig." : "Ordne jedem Term seinen exakten Wert zu. Ein Wert bleibt übrig.", [{ t: "match", left: items.map((x) => x.left), right: rightTex, answer, ...(mistakes.length ? { mistakes } : {}) }],
      level === 3 ? "Rechne jeden Term ins Gradmaß um (π entspricht 180°). Suche dann den passenden Wert unter den Kärtchen." : "Führe den Winkel auf einen Winkel zwischen 0° und 90° zurück und überlege das Vorzeichen am Einheitskreis.",
      items.map((x) => `${x.left} = ${$(exactTex(x.v))}`).join("; "),
      [wl("Zurückführen", "Winkel im II. Quadranten: 180° − α; im III.: α − 180°; im IV.: 360° − α. Das Vorzeichen zeigt die Lage von P."), wl("Werte", items.map((x) => `${x.left} = ${$(exactTex(x.v))}`).join("; "))])],
  };
}

const EXACT_VALS: [number, string][] = [[0.5, "\\frac{1}{2}"], [Math.SQRT1_2, "\\frac{\\sqrt{2}}{2}"], [Math.sqrt(3) / 2, "\\frac{\\sqrt{3}}{2}"], [1, "1"], [0, "0"]];

function sinwerteWinkelFinden(level: Level, rng: Rng): Draft {
  const fn = pick(rng, ["sin", "cos"] as const);
  const f = fn === "sin" ? sinD : cosD;
  const pool = level === 3 ? EXACT_VALS.filter(([v]) => v > 0 && v < 1) : EXACT_VALS;
  const [x, xt] = pick(rng, pool);
  const neg = level >= 2 ? coin(rng) : false;
  const c = neg && x !== 0 ? -x : x;
  const cTex = neg && x !== 0 ? "-" + xt : xt;
  if (level <= 2) {
    const [lo, hi, closed] = level === 1
      ? pick(rng, [[0, 360, false], [0, 360, true], [360, 720, false], [180, 540, false], [90, 450, false], [720, 1080, false]] as [number, number, boolean][])
      : pick(rng, [[0, 360, false], [0, 360, false], [-180, 180, false], [360, 720, false], [-360, 0, false]] as [number, number, boolean][]);
    const sols: number[] = [];
    for (let a = lo; closed ? a <= hi : a < hi; a += 15) if (Math.abs(f(a) - c) < 1e-9) sols.push(a);
    const wrong: number[] = [];
    const g = fn === "sin" ? cosD : sinD;
    for (let a = lo; a < hi; a += 15) if (Math.abs(g(a) - c) < 1e-9 && !sols.includes(a)) wrong.push(a);
    const signWrong: number[] = [];
    if (c !== 0) for (let a = lo; a < hi; a += 15) if (Math.abs(f(a) + c) < 1e-9) signWrong.push(a);
    const ref = fn === "sin" ? Math.round((Math.asin(x) * 180) / Math.PI) : Math.round((Math.acos(x) * 180) / Math.PI);
    const outside = [-ref, ref].filter((v) => !sols.includes(v) && (v < lo || v >= hi));
    const base = sols.map(norm360);
    const mistakes = [
      ...wrong.slice(0, 2).map((v) => ({ value: v, message: `Für diesen Winkel hat der ${fn === "sin" ? "Kosinus" : "Sinus"} diesen Wert.`, code: "sin-cos.vertauscht" })),
      ...signWrong.slice(0, 2).map((v) => ({ value: v, message: "Dort hat der Wert das andere Vorzeichen. In welchen Quadranten stimmt das Vorzeichen?", code: "ek.vorzeichen" })),
      ...outside.map((v) => ({ value: v, message: "Dieser Winkel liegt nicht im Bereich. Addiere oder subtrahiere 360°.", code: "ek.bereich" })),
    ].filter((m, i, arr) => arr.findIndex((o) => o.value === m.value) === i);
    const refLine = x === 0 ? `${fn}(α) = 0 gilt auf der ${fn === "sin" ? "x" : "y"}-Achse: bei ${fn === "sin" ? "0° und 180°" : "90° und 270°"}.`
      : x === 1 ? `${fn}(α) = ±1 gilt nur an einer Stelle je Umdrehung: ${fn === "sin" ? "90° bzw. 270°" : "0° bzw. 180°"}.`
        : `Der Betrag ${$(xt)} gehört zu ${deg(ref)} im I. Quadranten.`;
    const range = `${deg(lo)} ≤ α ${closed ? "≤" : "<"} ${deg(hi)}`;
    return {
      steps: [step(`Gib alle Winkel α mit ${range} an, für die gilt:`, [{ t: "math", tex: `\\${fn}(\\alpha) = ${cTex}` }, { t: "solset", answer: sols, fields: level === 1 ? 3 : 2, signed: true, noEmpty: true, allLabel: false, ...(mistakes.length ? { mistakes } : {}) }],
        x === 0 || x === 1 ? `${fn}(α) = ${c === 0 ? "0" : c > 0 ? "1" : "−1"} ist die ${fn === "sin" ? "y" : "x"}-Koordinate von P. Wo auf dem Einheitskreis hat P diese ${fn === "sin" ? "y" : "x"}-Koordinate?` : "Welcher Winkel zwischen 0° und 90° hat den Betrag dieses Werts? Dann: In welchen Quadranten stimmt das Vorzeichen?",
        `${$(`\\${fn}(\\alpha) = ${cTex}`)} für α = ${sols.map(deg).join(" und ")}.`,
        [wl("Bezugswinkel", refLine), wl("Quadranten", `Zwischen 0° und 360°: ${[...new Set(base)].map(deg).join(" und ")}.`), ...(lo !== 0 || closed ? [wl("Bereich", `Im Bereich ${range}: ${sols.map(deg).join(" und ")}.`)] : [])])],
    };
  }
  const [lo, hi] = pick(rng, [[0, 2], [-1, 1], [2, 4], [-2, 0], [1, 3]] as [number, number][]);
  const sols: number[] = [];
  for (let a = lo * 180; a < hi * 180; a += 15) if (Math.abs(f(a) - c) < 1e-9) sols.push(a);
  const [p1, p2] = sols.map(degToPi);
  const range = `${piTex(piq(lo))} \\le x < ${piTex(piq(hi))}`;
  return {
    steps: [step("Gib beide Lösungen im Bogenmaß als Vielfache von π an (x₁ < x₂).", [{ t: "math", tex: `\\${fn}(x) = ${cTex}, \\quad ${range}` }, piField("x_1", p1), piField("x_2", p2)],
      "Löse zuerst im Gradmaß und rechne dann um: 180° ≙ π. Ganze Zahlen schreibst du mit Nenner 1.",
      `x₁ = ${piPlain(p1)}, x₂ = ${piPlain(p2)} (${sols.map(deg).join(" und ")})`,
      [wl("Gradmaß", `Lösungen im Gradmaß: ${sols.map(deg).join(" und ")}.`), wl("Umrechnen", sols.map((a) => `${deg(a)} = ${fmt(a)}/180 · π = ${piPlain(degToPi(a))}`).join("; "))])],
  };
}

// ===========================================================================
// 6.3 Winkel im Bogenmaß

const PI_HINT = "Schreib Vielfache von π als Bruch; ganze Zahlen mit dem Nenner 1 (2π = 2/1 π).";

// bogenmass-umrechnen --------------------------------------------------------

type Conv = { kind: "d2p" | "p2d" | "d2dec" | "dec2d"; deg: number; x?: number };

function convMath(c: Conv): Content {
  if (c.kind === "d2p") return piField(degTex(c.deg), degToPi(c.deg));
  if (c.kind === "p2d") {
    const p = degToPi(c.deg);
    return { t: "math", tex: `${piTex(p)} = \\slot{0}^\\circ`, slots: [num(c.deg, { mistakes: [mk(roundTo((c.deg * Math.PI) / 180, 2), "Das ist das Bogenmaß als Zahl – gesucht ist das Gradmaß.", undefined, "bogen.formel"), mk(roundTo((c.deg * Math.PI) / 180, 1), "Das ist das Bogenmaß als Zahl – gesucht ist das Gradmaß.", undefined, "bogen.formel"), mk(c.deg * 2, "π entspricht 180°, nicht 360°.", undefined, "bogen.pi-360")] })] };
  }
  if (c.kind === "d2dec") return { t: "math", tex: `${degTex(c.deg)} \\approx \\slot{0}`, slots: [roundGap(rad(c.deg), 2, [mk((c.deg * 180) / Math.PI, "Die Formel ist umgekehrt: x = α · π : 180°.", undefined, "bogen.formel"), mk(c.deg / 180, "Du hast π vergessen: x = α : 180° · π.", undefined, "bogen.ohne-pi")])] };
  const x = c.x!;
  return { t: "math", tex: `${texNum(x)} \\approx \\slot{0}^\\circ`, slots: [roundGap((x * 180) / Math.PI, 1, [mk((x * Math.PI) / 180, "Die Formel ist umgekehrt: α = x · 180° : π.", undefined, "bogen.formel"), mk(x * 180, "Du hast nicht durch π geteilt.", undefined, "bogen.ohne-pi")])] };
}
const convText = (c: Conv) => (c.kind === "d2p" ? `${deg(c.deg)} = ${fmt(c.deg)}/180 · π = ${piPlain(degToPi(c.deg))}` : c.kind === "p2d" ? `${piPlain(degToPi(c.deg))} = ${piPlain(degToPi(c.deg))} · 180°/π = ${deg(c.deg)}` : c.kind === "d2dec" ? `${deg(c.deg)} · π : 180° ≈ ${fixed(rad(c.deg), 2)}` : `${fmt(c.x!)} · 180° : π ≈ ${deg(roundTo((c.x! * 180) / Math.PI, 1))}`);

function bogenmassUmrechnen(level: Level, rng: Rng): Draft {
  let items: Conv[];
  if (level <= 2) {
    const pool = level === 1 ? [90, 180, 360, 45] : [30, 60, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330];
    const all: Conv[] = pool.flatMap((d) => [{ kind: "d2p" as const, deg: d }, { kind: "p2d" as const, deg: d }]);
    items = retry(() => { const s = sample(rng, all, 3); return new Set(s.map((x) => x.deg)).size === 3 && s.some((x) => x.kind === "d2p") && s.some((x) => x.kind === "p2d") ? s : null; });
  } else {
    const d1 = retry(() => { const v = randInt(rng, 10, 350); return v % 15 !== 0 ? v : null; });
    const x = randInt(rng, 5, 60) / 10;
    const big = pick(rng, [-30, -45, -60, -90, -120, -135, -150, -180, -270, 390, 405, 420, 450, 480, 540, 630, 720, 765]);
    items = shuffle(rng, [{ kind: "d2dec" as const, deg: d1 }, { kind: "dec2d" as const, deg: 0, x }, { kind: coin(rng) ? "d2p" as const : "p2d" as const, deg: big }]);
  }
  const hint = level === 3
    ? `Bei ${deg(items.find((c) => c.kind === "d2dec")!.deg)}: Rechne mit 180° ≙ π, also · π : 180°. Bei ${fmt(items.find((c) => c.kind === "dec2d")!.x!)} ist es umgekehrt: · 180° : π.`
    : `Rechne mit der halben Umdrehung: Welcher Anteil von π gehört zu ${deg(items.find((c) => c.kind === "d2p")!.deg)}?`;
  return {
    steps: [step(level === 3 ? "Rechne um. Bogenmaß als Dezimalzahl auf Hundertstel, Gradmaß auf Zehntel, Vielfache von π als Bruch." : "Rechne zwischen Grad- und Bogenmaß um. Das Bogenmaß als Vielfaches von π.", items.map(convMath),
      hint,
      items.map(convText).join("; "),
      [wl("Grundbeziehung", "180° ≙ π, also 1° ≙ π/180 und 1 ≙ 180°/π."), ...items.map((c) => wl("Umrechnen", convText(c)))])],
  };
}

// bogenmass-paare ------------------------------------------------------------

function bogenmassPaare(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? [90, 180, 270, 360, 450, 540, 630, 720] : level === 2 ? [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360] : [15, 20, 40, 50, 70, 75, 80, 100, 105, 110, 130, 140, 150, 160, 165, 200, 250];
  const degs = sample(rng, pool, 5);
  const left = degs.slice(0, 4);
  const decSet = new Set(level === 2 ? sample(rng, [0, 1, 2, 3, 4], randInt(rng, 1, 3)) : []);
  const decMode = (i: number) => level === 3 || decSet.has(i);
  const labelOf = (d: number, i: number) => (decMode(i) ? fixed(rad(d), 2) : piStr(degToPi(d)));
  const rightRaw = degs.map((d, i) => ({ d, text: labelOf(d, i) }));
  const right = shuffle(rng, rightRaw);
  const answer = left.map((d) => right.findIndex((r) => r.d === d));
  return {
    steps: [step("Ordne jedem Winkel im Gradmaß das passende Bogenmaß zu. Ein Kärtchen bleibt übrig.", [{ t: "match", left: left.map(deg), right: right.map((r) => r.text), answer }],
      level === 3 ? "Rechne jeden Winkel mit x = α · π : 180° um und runde auf Hundertstel." : "180° ≙ π. Wie viel von 180° ist der Winkel?",
      left.map((d, i) => `${deg(d)} = ${decMode(i) ? fixed(rad(d), 2) : piPlain(degToPi(d))}`).join("; "),
      [wl("Grundbeziehung", "180° ≙ π ≈ 3,14; 90° ≙ π/2 ≈ 1,57."), wl("Zuordnen", left.map((d) => `${deg(d)} = ${piPlain(degToPi(d))} ≈ ${fixed(rad(d), 2)}`).join("; "))])],
  };
}

// bogenmass-bogenlaenge ------------------------------------------------------

function sectorFigure(x: number, radii: number[]): Content {
  const th = (x * 180) / Math.PI;
  const R = 9, cx = 11, cy = 11;
  const scale = R / Math.max(...radii);
  const end = (r: number): Pt => [clean(cx + r * Math.cos(x)), clean(cy - r * Math.sin(x))];
  return { t: "figure", width: 22, height: 12, items: [
    { k: "segment", from: [cx, cy], to: [cx + R, cy] },
    { k: "segment", from: [cx, cy], to: end(R) },
    ...radii.map((r) => ({ k: "arc" as const, center: [cx, cy] as Pt, r: clean(r * scale), from: 0, to: clean(th), color: "accent" as const })),
    ...radii.map((r) => ({ k: "point" as const, at: [clean(cx + r * scale), cy] as Pt })),
  ] };
}

const BOGEN_CTX = [
  { key: "wischer", text: (r: string) => `Ein Scheibenwischer ist ${r} lang.`, turn: "Er dreht sich", mover: "die Spitze des Wischers", rs: [45, 50, 55, 60], u: "cm", maxX: 1.8 },
  { key: "pendel", text: (r: string) => `Ein Pendel ist ${r} lang.`, turn: "Es schwingt", mover: "das Pendelgewicht", rs: [80, 90, 120, 150], u: "cm", maxX: 1 },
  { key: "kreisel", text: (r: string) => `Ein Kinderkarussell hat den Radius ${r}.`, turn: "Es dreht sich", mover: "ein Kind am Rand", rs: [2, 2.5, 3, 4], u: "m", maxX: 6 },
  { key: "tuer", text: (r: string) => `Eine Tür ist ${r} breit.`, turn: "Sie dreht sich beim Öffnen", mover: "die äußere Kante der Tür", rs: [80, 90, 100], u: "cm", maxX: 1.6 },
  { key: "zeiger", text: (r: string) => `Der Minutenzeiger einer Bahnhofsuhr ist ${r} lang.`, turn: "Er dreht sich", mover: "seine Spitze", rs: [40, 50, 60], u: "cm", maxX: 6 },
  { key: "rad", text: (r: string) => `Ein Riesenrad hat den Radius ${r}.`, turn: "Es dreht sich", mover: "eine Gondel", rs: [10, 12, 15, 20], u: "m", maxX: 6 },
];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/**
 * Sachskizze zum Drehwinkel (Winkel maßstäblich, nicht beschriftet): Uhr wie im Baukasten (fan), sonst ein Kreisausschnitt um den
 * Drehpunkt – Wischer nach oben, Pendel hängend, Karussell/Riesenrad mit ganzem Kreis, Tür von oben. r beschriftet, Bogen mit `arc`.
 */
function bogenPic(key: string, r: string, arc: string, x: number): Content {
  const a = (x * 180) / Math.PI;
  // kleiner Winkel: der Name des Bogens stünde auf den Schenkeln – dann als Text außen vor der Bogenmitte
  const outside = (sk: SketchContent): Content => {
    // Uhr: gestrichelte Startlinie weglassen (läge auf dem 12-Uhr-Strich; die Kante des Ausschnitts zeigt den Start)
    // und die Kante des Ausschnitts grau statt blau (Blau ist Graph 1); die Fläche bleibt getönt
    const kept = sk.items.filter((it) => !(it.k === "line" && it.dashed && it.color === "muted")).map((it): SketchItem => (it.k === "sector" ? { ...it, color: "muted" } : it));
    if (a >= 45) return keyless({ ...sk, items: kept });
    const items = kept.flatMap((it): SketchItem[] => {
      if (it.k !== "arc" || !it.label) return [it];
      // Bogenname in der Farbe des Bogens, dicht vor der Bogenmitte
      const mid = (((it.from + it.to) / 2) * Math.PI) / 180, d = it.r + 0.4;
      const place = Math.abs(Math.cos(mid)) > 0.5 ? (Math.cos(mid) > 0 ? "e" : "w") : Math.sin(mid) > 0 ? "n" : "s";
      return [{ ...it, label: undefined }, { k: "text", at: [it.center[0] + d * Math.cos(mid), it.center[1] + d * Math.sin(mid)], text: it.label, place, ...(it.color ? { color: it.color } : {}) }];
    });
    return keyless({ ...sk, items });
  };
  if (key === "zeiger") {
    // Stundenstriche über den Ausschnitt legen: sonst überdeckt die Kante des Ausschnitts den 12-Uhr-Strich (Stückwerk)
    const sk = fan({ clock: true, r, arc, from: 90, to: 90 - a });
    const tick = (it: SketchItem) => it.k === "line" && !it.label && !it.dashed && !it.color && Math.hypot(it.from[0] - it.to[0], it.from[1] - it.to[1]) < 1;
    const at = sk.items.findIndex((it) => it.k === "sector");
    return outside(at < 0 ? sk : { ...sk, items: [...sk.items.slice(0, at + 1).filter((it) => !tick(it)), ...sk.items.filter(tick), ...sk.items.slice(at + 1)] });
  }
  // Wischer ohne Scheibe (deren Rand läge an der Beschriftung): Ausschnitt nach oben, Drehpunkt unten
  const R = 3, from = key === "pendel" ? 270 - a / 2 : key === "wischer" ? 90 - a / 2 : 0, to = from + a;
  const pt = (d: number, rr = R): Pt => [rr * Math.cos((d * Math.PI) / 180), rr * Math.sin((d * Math.PI) / 180)];
  const full = key === "kreisel" || key === "rad";
  const samples = full ? [0, 90, 180, 270].map((d) => pt(d)) : [[0, 0] as Pt, ...Array.from({ length: 13 }, (_, i) => pt(from + (a * i) / 12))];
  const xs = samples.map((p) => p[0]), ys = samples.map((p) => p[1]);
  const m = 1.1, ox = m - Math.min(...xs), oy = m - Math.min(...ys);
  const c: Pt = [ox, oy];
  const at = (d: number): Pt => [c[0] + pt(d)[0], c[1] + pt(d)[1]];
  return outside({ t: "sketch", width: Math.max(...xs) - Math.min(...xs) + 2 * m, height: Math.max(...ys) - Math.min(...ys) + 2 * m, items: [
    ...(full ? [{ k: "circle" as const, center: c, r: R, color: "muted" as const }] : []),
    ...(key === "pendel" ? [{ k: "ground" as const, from: [c[0] - 1.2, c[1]] as Pt, to: [c[0] + 1.2, c[1]] as Pt, side: "above" as const }] : []),
    ...(key === "tuer" ? [{ k: "ground" as const, from: [c[0] - 0.9, c[1]] as Pt, to: [c[0] - 0.05, c[1]] as Pt, side: "below" as const }] : []),
    { k: "sector", center: c, r: R, from, to, fill: "muted", color: "muted", dashed: true },
    { k: "line", from: c, to: at(from), color: "muted" },
    { k: "line", from: c, to: at(to), thick: true, label: r },
    { k: "arc", center: c, r: R, from, to, thick: true, color: "coral", arrow: true, label: arc },
    { k: "mark", at: c },
  ] });
}

function bogenmassBogenlaenge(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const x = pick(rng, [0.5, 0.8, 1.2, 1.5, 2, 2.5]);
    const radii = sample(rng, [2, 3, 4, 5, 6, 8, 10], 3).sort((a, b) => a - b);
    const bs = radii.map((r) => clean(x * r));
    return {
      steps: [
        step("Drei Kreisbögen gehören zum selben Winkel. Berechne jeweils den Quotienten b : r.", [sectorFigure(x, radii), tbl([["r in cm"], ...radii.map((r) => [fmt(r)] as Inline[])], [[["b in cm"], ...bs.map((b) => [fmt(b)] as Inline[])], [["b : r"], ...radii.map((r, i) => [num(x, { mistakes: [mk(clean(r / bs[i]), "Umgekehrt: Bogenlänge geteilt durch Radius.", undefined, "bogen.kehrwert")] })] as Inline[])]])],
          `Nimm die Spalte mit b = ${fmt(bs[0])} cm und r = ${fmt(radii[0])} cm: Was ergibt b : r?`,
          radii.map((r, i) => `${fmt(bs[i])} : ${fmt(r)} = ${fmt(x)}`).join("; "),
          [wl("Quotient", radii.map((r, i) => `${fmt(bs[i])} : ${fmt(r)} = ${fmt(x)}`).join("; ")), wl("Beobachtung", "Der Quotient ist bei allen drei Bögen gleich.")]),
        step("Was bedeutet das?", [text("Der Quotient b : r hängt nur vom ", sel(["Winkel", "Radius"], 0, [{ option: 1, message: "Die Radien sind verschieden, der Quotient ist trotzdem gleich." }]), " ab. Das Bogenmaß des Winkels ist x = ", num(x), ".")],
          `Vergleiche die Bögen mit r = ${radii.map(fmt).join(", ")} cm: Was ist gleich, was verschieden?`,
          `Der Quotient ist immer ${fmt(x)} – er hängt nur vom Winkel ab. Das ist das Bogenmaß x = ${fmt(x)}.`,
          [wl("Gleich und verschieden", "Die Radien sind verschieden, der Winkel ist gleich."), wl("Bogenmaß", `x = b : r = ${fmt(x)}`)]),
      ],
    };
  }
  const ctx = pick(rng, BOGEN_CTX);
  const r = pick(rng, ctx.rs);
  const rs = `${fmt(r)} ${ctx.u}`;
  if (level === 2) {
    const usePi = coin(rng, 0.4);
    const p = usePi ? pick(rng, [piq(1, 2), piq(1, 3), piq(2, 3), piq(1, 4), piq(3, 4), piq(1, 6), piq(5, 6)].filter((q) => piVal(q) <= ctx.maxX)) : null;
    const x = p ? piVal(p) : pick(rng, [0.4, 0.5, 0.6, 0.8, 1.2, 1.4, 1.5, 1.8, 2.2].filter((v) => v <= ctx.maxX));
    const b = x * r;
    const exact = Math.abs(b * 100 - Math.round(b * 100)) < 1e-6;
    const gap = exact ? num(clean(b), { unit: ctx.u, mistakes: [mk(clean(r / x), "Nicht teilen: Die Bogenlänge ist x mal r.", undefined, "bogen.teilen")] }) : roundGap(b, 2, [mk(r / x, "Nicht teilen: Die Bogenlänge ist x mal r.", undefined, "bogen.teilen"), mk((x * 180 * r) / Math.PI, "Das Bogenmaß kannst du direkt einsetzen – nicht vorher ins Gradmaß umrechnen.", undefined, "bogen.grad")], { unit: ctx.u });
    return {
      context: "bogen: " + ctx.key,
      intro: [text(ctx.text(rs) + ` ${ctx.turn} um den Winkel x = ${p ? piStr(p) : fmt(x)} (Bogenmaß).`), bogenPic(ctx.key, rs, "b = ?", x)],
      steps: [step(`Wie lang ist der Bogen, den ${ctx.mover} zurücklegt?${exact ? "" : " Runde auf Hundertstel."}`, [text("b ", exact ? "= " : "≈ ", gap)],
        `Setze x = ${p ? piPlain(p) : fmt(x)} und r = ${fmt(r)} ${ctx.u} in b = x · r ein.`,
        `b = ${p ? piPlain(p) : fmt(x)} · ${rs} ${exact ? "=" : "≈"} ${exact ? fmt(clean(b)) : fixed(b, 2)} ${ctx.u}`,
        [wl("Formel", "Das Bogenmaß ist b : r, also b = x · r."), wl("Einsetzen", `b = ${p ? piPlain(p) : fmt(x)} · ${fmt(r)} ${exact ? "=" : "≈"} ${exact ? fmt(clean(b)) : fixed(b, 2)} ${ctx.u}`)])],
    };
  }
  const x = retry(() => { const v = pick(rng, [0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5, 1.6, 1.75, 2.4].filter((w) => w <= ctx.maxX)); const b = v * r; return Math.abs(b * 10 - Math.round(b * 10)) < 1e-9 ? v : null; });
  const b = clean(x * r);
  const a = (x * 180) / Math.PI;
  return {
    context: "bogen: " + ctx.key,
    intro: [text(ctx.text(rs) + ` ${ctx.turn}. ${cap(ctx.mover)} legt dabei einen Bogen von ${fmt(b)} ${ctx.u} zurück.`), bogenPic(ctx.key, rs, `${fmt(b)} ${ctx.u}`, x)],
    steps: [step("Bestimme den Drehwinkel im Bogenmaß und im Gradmaß (Gradmaß auf Zehntel).", [text("x = ", num(x, { mistakes: [mk(clean(r / b), "Umgekehrt: x = b : r.", undefined, "bogen.kehrwert")] }), "     α ≈ ", roundGap(a, 1, [mk((x * Math.PI) / 180, "Umgekehrt: α = x · 180° : π.", undefined, "bogen.formel")], { unit: "°" }))],
      "Bogenmaß = Bogenlänge : Radius. Dann mit 180° ≙ π umrechnen.",
      `x = ${fmt(b)} : ${fmt(r)} = ${fmt(x)}; α = ${fmt(x)} · 180° : π ≈ ${deg(roundTo(a, 1))}`,
      [wl("Bogenmaß", `x = b : r = ${fmt(b)} : ${fmt(r)} = ${fmt(x)}`), wl("Gradmaß", `α = x · 180° : π = ${fmt(x)} · 180° : π ≈ ${deg(roundTo(a, 1))}`)])],
  };
}

// bogenmass-graph ------------------------------------------------------------

const ptField = (name: string, x: PiQ, y: NumberGap | string) => mathOf([`${name}\\left(`, ...piPieces(x), " \\;\\middle|\\; ", y, "\\right)"]);

function bogenmassGraph(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const fn = "sin";
    const [lo, hi] = pick(rng, [[0, 4], [-2, 2], [-4, 0], [2, 6], [-4, 4], [0, 8]] as [number, number][]);
    const cands: number[] = [];
    for (let k = lo; k <= hi; k++) if (k !== 0) cands.push(k);
    const ks = sample(rng, cands, Math.min(cands.length, randInt(rng, 2, 3))).sort((a, b) => a - b);
    const names = ["A", "B", "C"];
    const pts = ks.map((k) => ({ k, p: piq(k, 2), y: clean(Math.sin((k * Math.PI) / 2)) }));
    const g = piCoord(lo, hi, 2, -1.5, 1.5, 0.5, { graphs: [{ fn: `${fn}(x)`, label: fn }], points: pts.map((q, i) => ({ at: [piVal(q.p), q.y] as Pt, label: names[i] })) });
    return {
      steps: [step("Lies die Koordinaten der markierten Punkte am Graphen der Sinusfunktion ab. Die x-Koordinate als Vielfaches von π.", [g, ...pts.map((q, i) => ptField(names[i], q.p, num(q.y, { width: 2 })))],
        `Ein Kästchen auf der x-Achse ist π/2. ${PI_HINT}`,
        pts.map((q, i) => `${names[i]}(${piPlain(q.p)} | ${fmt(q.y)})`).join("; "),
        [wl("x-Koordinaten", pts.map((q, i) => `${names[i]}: ${fmt(q.k)} · π/2 = ${piPlain(q.p)}`).join("; ")), wl("y-Koordinaten", pts.map((q, i) => `${names[i]}: y = ${fmt(q.y)}`).join("; "))])],
    };
  }
  if (level === 2) {
    const fn = coin(rng, 0.7) ? "cos" : "sin";
    const kindG = randInt(rng, 0, 2); // 0 Hochpunkte, 1 Tiefpunkte, 2 Nullstellen
    const high = kindG === 0;
    const target = [1, -1, 0][kindG];
    const found = retry(() => {
      const [lo, hi] = kindG === 2 ? pick(rng, [[-2, 2], [0, 4], [1, 5], [-3, 1], [2, 6], [-1, 3], [-4, 0], [3, 7]] as [number, number][]) : pick(rng, [[-2, 6], [-4, 4], [0, 8], [-6, 2], [2, 10], [-8, 0], [-1, 7], [-3, 5], [-5, 3], [1, 9], [-7, 1], [3, 11]] as [number, number][]);
      const ks: number[] = [];
      for (let k = lo; k <= hi; k++) { const y = clean(fn === "sin" ? Math.sin((k * Math.PI) / 2) : Math.cos((k * Math.PI) / 2)); if (y === target) ks.push(clean(k / 2)); }
      return ks.length >= 1 && ks.length <= 3 ? { lo, hi, ks } : null;
    });
    const other = kindG === 2
      ? Array.from({ length: found.hi - found.lo + 1 }, (_, i) => clean((found.lo + i) / 2)).filter((k) => !found.ks.includes(k))
      : found.ks.map((k) => clean(k + 1)).filter((k) => k * 2 >= found.lo && k * 2 <= found.hi);
    const what = ["Hochpunkte", "Tiefpunkte", "Nullstellen"][kindG];
    const g = piCoord(found.lo, found.hi, 2, -1.5, 1.5, 0.5, { graphs: [{ fn: `${fn}(x)`, label: fn }] });
    const range = `${piPlain(piq(found.lo, 2))} ≤ x ≤ ${piPlain(piq(found.hi, 2))}`;
    return {
      steps: [step(`Gib alle ${what} der ${fn === "sin" ? "Sinus" : "Kosinus"}funktion mit ${range} an: Trage für x = k · π die Zahlen k ein.`, [g, { t: "solset", answer: found.ks, fields: 3, decimal: true, signed: true, lead: "k ∈", noEmpty: true, allLabel: false, mistakes: [...other.slice(0, 3).map((v) => ({ value: v, message: kindG === 2 ? "Dort liegt ein Hoch- oder Tiefpunkt, keine Nullstelle." : `Dort liegt ein ${high ? "Tiefpunkt" : "Hochpunkt"}.`, code: "graph.hoch-tief" })), ...found.ks.filter((k) => k !== 0).slice(0, 1).map((k) => ({ value: clean(k * 2), message: "Ein Kästchen ist π/2 – du hast Kästchen gezählt, nicht Vielfache von π.", code: "bogen.kaestchen" })), ...found.ks.filter((k) => k !== 0).slice(0, 1).map((k) => ({ value: clean(k * 180), message: "Gesucht ist k in x = k · π, nicht der Winkel in Grad.", code: "bogen.grad" }))].filter((m) => !found.ks.includes(m.value)) }],
        `2 Kästchen sind ein ganzes π. Zähle von x = ${piPlain(piq(found.lo, 2))} bis ${piPlain(piq(found.hi, 2))}: Wo liegen die ${what}?`,
        `${what} bei x = ${found.ks.map((k) => piPlain(piq(Math.round(k * 2), 2))).join("; ")}, also k ∈ { ${found.ks.map(fmt).join("; ")} }`,
        [wl("Punkte suchen", kindG === 2 ? "Die Nullstellen (y = 0) liegen im Abstand π." : `Die ${high ? "Hochpunkte (y = 1)" : "Tiefpunkte (y = −1)"} liegen im Abstand 2π.`), wl("Ablesen", found.ks.map((k) => `x = ${piPlain(piq(Math.round(k * 2), 2))}, k = ${fmt(k)}`).join("; "))])],
    };
  }
  const fn = pick(rng, ["sin", "cos"] as const);
  const [w, den, yTex] = pick(rng, [[30, 6, "0{,}5"], [45, 4, "\\frac{\\sqrt{2}}{2}"], [60, 6, "\\frac{\\sqrt{3}}{2}"]] as [number, number, string][]);
  const neg = coin(rng);
  const c = (neg ? -1 : 1) * sinD(w);
  const yFull = (neg ? "-" : "") + yTex;
  const f = fn === "sin" ? sinD : cosD;
  const [w0, w1] = pick(rng, [[0, 2], [-1, 1], [2, 4], [-2, 0], [1, 3], [-3, -1]] as [number, number][]);
  const sols: number[] = [];
  for (let a = w0 * 180; a < w1 * 180; a += 15) if (Math.abs(f(a) - c) < 1e-9) sols.push(a);
  const ps = sols.map(degToPi);
  const g = piCoord(w0 * den, w1 * den, den, -1.5, 1.5, 0.5, { graphs: [{ fn: `${fn}(x)`, label: fn }], hlines: [{ y: clean(c), color: "coral" }], points: ps.map((p, i) => ({ at: [piVal(p), clean(c)] as Pt, label: ["A", "B"][i] })) });
  const steps = (p: PiQ) => clean((p.n * den) / p.d);
  return {
    steps: [step(`Die Punkte A und B liegen auf dem Graphen und haben den y-Wert ${$(yFull)}. Lies ihre x-Koordinaten als Vielfache von π ab.`, [g, ptField("A", ps[0], yFull), ptField("B", ps[1], yFull)],
      `Ein Kästchen ist π/${den}. Zähle auf der x-Achse bis A und B.`,
      `A bei ${piPlain(ps[0])}, B bei ${piPlain(ps[1])} (${sols.map(deg).join(" und ")})`,
      [wl("Kästchen zählen", `A: ${fmt(steps(ps[0]))} · π/${den}, B: ${fmt(steps(ps[1]))} · π/${den}${w0 > 0 || w1 < 0 ? ` (ab ${piPlain(piq(w0))} weitergezählt)` : ""}.`), wl("Ergebnis", `x(A) = ${piPlain(ps[0])}, x(B) = ${piPlain(ps[1])}`)])],
  };
}

// bogenmass-gleichung-loesen -------------------------------------------------

function bogenmassGleichung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const found = retry(() => {
      const [fn, c] = pick(rng, [["sin", 1], ["sin", -1], ["sin", 0], ["cos", 1], ["cos", -1], ["cos", 0]] as ["sin" | "cos", number][]);
      const [lo, hi] = pick(rng, [[0, 2], [-1, 1], [-2, 0], [1, 3], [2, 4], [-0.5, 1.5], [-1.5, 0.5], [-1, 2], [0.5, 2.5], [-2.5, -0.5], [0, 3]] as [number, number][]);
      const ks: number[] = [];
      for (let k = lo; k <= hi + 1e-9; k += 0.5) { const v = clean((fn === "sin" ? Math.sin : Math.cos)(k * Math.PI)); if (Math.abs(v - c) < 1e-9) ks.push(clean(k)); }
      const others: number[] = [];
      for (let k = lo; k <= hi + 1e-9; k += 0.5) { const v = clean((fn === "sin" ? Math.cos : Math.sin)(k * Math.PI)); if (Math.abs(v - c) < 1e-9 && !ks.includes(clean(k))) others.push(clean(k)); }
      return ks.length >= 1 && ks.length <= 3 ? { fn, c, lo, hi, ks, others } : null;
    });
    const l1Mistakes = [
      ...found.others.slice(0, 2).map((v) => ({ value: v, message: `Das gilt für ${found.fn === "sin" ? "cos" : "sin"}(x), nicht für ${found.fn}(x).`, code: "sin-cos.vertauscht" })),
      ...found.ks.filter((k) => k !== 0).slice(0, 1).map((k) => ({ value: clean(k * 180), message: "Gesucht ist k in x = k · π, nicht der Winkel in Grad.", code: "bogen.grad" })),
    ].filter((m) => !found.ks.includes(m.value));
    const range = `${piTex(piq(found.lo * 2, 2))} \\le x \\le ${piTex(piq(found.hi * 2, 2))}`;
    const base = found.c === 1
      ? (found.fn === "sin" ? "sin(π/2) = 1" : "cos(0) = 1")
      : found.c === -1
        ? (found.fn === "sin" ? "sin(3π/2) = −1" : "cos(π) = −1")
        : (found.fn === "sin" ? "sin(0) = 0 und sin(π) = 0" : "cos(π/2) = 0 und cos(3π/2) = 0");
    const rangePlain = `${piPlain(piq(found.lo * 2, 2))} bis ${piPlain(piq(found.hi * 2, 2))}`;
    const hint = `${base}. Welches Vielfache von π davon liegt zwischen ${rangePlain}?`;
    return {
      steps: [step("Gib alle Lösungen im Bereich als x = k · π an und trage die Zahlen k ein.", [{ t: "math", tex: `\\${found.fn}(x) = ${texNum(found.c)}, \\quad ${range}` }, { t: "solset", answer: found.ks, fields: 3, decimal: true, signed: true, lead: "k ∈", noEmpty: true, allLabel: false, ...(l1Mistakes.length ? { mistakes: l1Mistakes } : {}) }],
        hint,
        `x = ${found.ks.map((k) => piPlain(piq(k * 2, 2))).join("; ")}, also k ∈ { ${found.ks.map(fmt).join("; ")} }`,
        [wl("Grundwerte", found.fn === "sin" ? "sin(x) = 1 bei π/2, = −1 bei 3π/2, = 0 bei 0, π, 2π …" : "cos(x) = 1 bei 0, 2π …, = −1 bei π, = 0 bei π/2 und 3π/2 …"), wl("Im Bereich", `Lösungen: ${found.ks.map((k) => piPlain(piq(k * 2, 2))).join("; ")}`)])],
    };
  }
  const fn = pick(rng, ["sin", "cos"] as const);
  const c = (coin(rng) ? 1 : -1) * 0.05 * randInt(rng, 2, 19);
  const base = fn === "sin" ? Math.asin(c) : Math.acos(c);
  const two = (fn === "sin" ? [base, Math.PI - base] : [base, 2 * Math.PI - base]).map((v) => (v + 2 * Math.PI) % (2 * Math.PI)).sort((a, b) => a - b);
  const wrong = fn === "sin" ? [2 * Math.PI - two[0], two[0] + Math.PI].map((v) => roundTo(v % (2 * Math.PI), 2)) : [Math.PI - base, base + Math.PI].map((v) => roundTo(v, 2));
  const wrongSet = wrong.filter((v) => two.every((s) => Math.abs(roundTo(s, 2) - v) > 0.005));
  const degVal = roundTo((base * 180) / Math.PI, 2);
  const mistakes = [...wrongSet.map((v) => ({ value: v, message: fn === "sin" ? "Gleicher Sinuswert: Der Graph ist symmetrisch, die zweite Lösung liegt bei π − x₁." : "Gleicher Kosinuswert: Der Graph ist symmetrisch, die zweite Lösung liegt bei 2π − x₁.", code: "gleichung.zweite-loesung" })),
    ...(base < 0 ? [{ value: roundTo(base, 2), message: "Diese Zahl liegt nicht im Bereich – addiere 2π.", code: "gleichung.bereich" }] : []),
    { value: degVal, message: "Das ist ein Winkel in Grad – stell den Taschenrechner auf Bogenmaß (RAD).", code: "tr.modus" }];
  const tol = 0.011;
  const r2 = (v: number) => roundTo(v, 2);
  const cTex = texNum(clean(c));
  const deNum = (s: string) => s.replace("−", "-").replace(",", "{,}");
  if (level === 2) {
    return {
      steps: [step("Gib alle Lösungen im Bereich an, auf Hundertstel gerundet.", [{ t: "math", tex: `\\${fn}(x) = ${cTex}, \\quad 0 \\le x \\le 2\\pi` }, { t: "solset", answer: two.map(r2), fields: 2, decimal: true, signed: true, tolerance: tol, noEmpty: true, allLabel: false, mistakes }],
        `Gib ${fn}⁻¹(${fmt(c)}) im Bogenmaß-Modus ein. Liegt das Ergebnis zwischen 0 und 2π, und wo liegt die zweite Lösung?`,
        `$x_1 = ${fn === "sin" ? "\\arcsin" : "\\arccos"}(${texNum(clean(c))}) \\approx ${deNum(fixed(base, 2))}${base < 0 ? ` \\to x_1 + 2\\pi \\approx ${deNum(fixed(base + 2 * Math.PI, 2))}` : ""}$; zweite Lösung ≈ ${fixed(two.find((v) => Math.abs(v - ((base + 2 * Math.PI) % (2 * Math.PI))) > 1e-6) ?? two[1], 2)}.`,
        [
          wl("Taschenrechner", "Im Bogenmaß-Modus:", `\\${fn === "sin" ? "sin" : "cos"}^{-1}(${texNum(clean(c))}) \\approx ${deNum(fixed(base, 4))}`),
          wl("Zweite Lösung", fn === "sin" ? `Gleicher Sinuswert bei π − x: ${fixed(Math.PI - base, 2)}${base < 0 ? `, und ${fixed(base, 2)} + 2π ≈ ${fixed(base + 2 * Math.PI, 2)}` : ""}.` : `Gleicher Kosinuswert bei 2π − x: ${fixed(2 * Math.PI - base, 2)}.`),
          wl("Ergebnis", `L ≈ { ${two.map((v) => fixed(v, 2)).join("; ")} }`),
        ])],
    };
  }
  const four = [...two, ...two.map((v) => v + 2 * Math.PI)];
  return {
    steps: [
      step("Gib alle Lösungen im Bereich an, auf Hundertstel gerundet.", [{ t: "math", tex: `\\${fn}(x) = ${cTex}, \\quad 0 \\le x \\le 4\\pi` }, { t: "solset", answer: four.map(r2), fields: 4, decimal: true, signed: true, tolerance: tol, noEmpty: true, allLabel: false, mistakes }],
        "In 0 ≤ x ≤ 4π stecken zwei Perioden. Finde beide Lösungen der ersten Periode und addiere 2π.",
        `Erste Periode: ${two.map((v) => fixed(v, 2)).join(" und ")}; plus 2π: ${two.map((v) => fixed(v + 2 * Math.PI, 2)).join(" und ")}.`,
        [wl("Taschenrechner", "Im Bogenmaß-Modus:", `\\${fn === "sin" ? "sin" : "cos"}^{-1}(${texNum(clean(c))}) \\approx ${deNum(fixed(base, 4))}`), wl("Erste Periode", `${two.map((v) => fixed(v, 2)).join(" und ")}`), wl("Zweite Periode", `+ 2π ≈ + 6,28: ${two.map((v) => fixed(v + 2 * Math.PI, 2)).join(" und ")}`)]),
      step("Beschreibe alle Lösungen (k ist eine beliebige ganze Zahl). Trage die Lösungen zwischen 0 und 2π ein, die kleinere zuerst.", [{ t: "math", tex: "x \\approx \\slot{0} + k \\cdot 2\\pi \\quad \\text{oder} \\quad x \\approx \\slot{1} + k \\cdot 2\\pi", slots: [num(r2(two[0]), { tolerance: tol, mistakes: [mk(r2(two[1]), "Die kleinere Zahl gehört nach vorn.", undefined, "reihenfolge")] }), num(r2(two[1]), { tolerance: tol })] }],
        "Nach jeder Periode 2π wiederholen sich die Lösungen.",
        `x ≈ ${fixed(two[0], 2)} + k · 2π oder x ≈ ${fixed(two[1], 2)} + k · 2π`,
        [wl("Periode", "Die Funktion hat die Periode 2π – jede Lösung wiederholt sich im Abstand 2π."), wl("Lösungsmenge", `x ≈ ${fixed(two[0], 2)} + k · 2π oder x ≈ ${fixed(two[1], 2)} + k · 2π (k ganze Zahl)`)]),
    ],
  };
}

// bogenmass-modus ------------------------------------------------------------

const MODES = ["Gradmaß (DEG)", "Bogenmaß (RAD)"];

function bogenmassModus(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["Paul", "Hanna", "Milan", "Nele", "Yusuf", "Ida", "Felix", "Zoe"]);
  const fn = pick(rng, ["sin", "cos"] as const);
  const F = fn === "sin" ? Math.sin : Math.cos;
  if (level <= 2) {
    const wrong = coin(rng, 0.5);
    let argTex: string, argText: string, correctVal: number, wrongVal: number, wantMode: number;
    if (level === 1) {
      const a = pick(rng, [30, 45, 60, 90, 120, 135, 150, 180, 210, 240, 270, 300]);
      argTex = degTex(a); argText = deg(a); correctVal = F(rad(a)); wrongVal = F(a); wantMode = 0;
    } else {
      const p = pick(rng, [{ tex: "\\pi", v: Math.PI }, { tex: "\\frac{\\pi}{2}", v: Math.PI / 2 }, { tex: "\\frac{\\pi}{3}", v: Math.PI / 3 }, { tex: "\\frac{\\pi}{4}", v: Math.PI / 4 }, { tex: "\\frac{\\pi}{6}", v: Math.PI / 6 }, { tex: "\\frac{2\\pi}{3}", v: (2 * Math.PI) / 3 }, { tex: "1", v: 1 }, { tex: "2", v: 2 }, { tex: "1{,}5", v: 1.5 }, { tex: "3", v: 3 }, { tex: "0{,}5", v: 0.5 }, { tex: "\\frac{3\\pi}{4}", v: (3 * Math.PI) / 4 }, { tex: "\\frac{5\\pi}{6}", v: (5 * Math.PI) / 6 }, { tex: "\\frac{3\\pi}{2}", v: (3 * Math.PI) / 2 }, { tex: "2{,}5", v: 2.5 }, { tex: "4", v: 4 }, { tex: "1{,}2", v: 1.2 }]);
      argTex = p.tex; argText = `x = ${p.tex.includes("pi") ? piPlain(piq(Math.round((p.v / Math.PI) * 12), 12)) : fmt(p.v)}`; correctVal = F(p.v); wrongVal = F(rad(p.v)); wantMode = 1;
    }
    const raw = wrong ? wrongVal : correctVal;
    const shown = Math.abs(Math.abs(roundTo(raw, 4)) - 1) < 1e-9 && Math.abs(Math.abs(raw) - 1) > 1e-9 ? roundTo(raw, 6) : roundTo(raw, 4);
    const usedMode = wrong ? 1 - wantMode : wantMode;
    const what = level === 1 ? `den ${fn === "sin" ? "Sinus" : "Kosinus"} von ${argText}` : `${fn}(${argText.replace("x = ", "")}) im Bogenmaß`;
    return {
      intro: [text(`${name} berechnet ${what} und liest ab:`), { t: "math", tex: `\\${fn}(${argTex}) = ${texNum(shown)}` }],
      steps: [
        step("In welchem Modus stand der Taschenrechner?", [fixedChoice(MODES, usedMode, usedMode === 0 ? ["", "Prüfe das Ergebnis mit dem Einheitskreis oder rechne selbst in beiden Modi."] : ["Prüfe das Ergebnis mit dem Einheitskreis oder rechne selbst in beiden Modi.", ""])],
          level === 1 ? `Schätze mit dem Einheitskreis: Kann $\\${fn}(${argTex}) \\approx ${texNum(shown)}$ stimmen?` : `Rechne ${fn}(${argText.replace("x = ", "")}) einmal im Gradmaß und einmal im Bogenmaß. Welches Ergebnis passt zur Anzeige ${fmt(shown)}?`,
          wrong ? `Der Wert passt nicht zu ${argText}: Er entsteht im Modus ${MODES[usedMode]}.` : "Der Wert stimmt – der Modus war richtig eingestellt.",
          [wl("Erwartung", `Richtig ist ${fn}(${argText.replace("x = ", "")}) ≈ ${fixed(correctVal, 4)}.`), wl("Vergleich", wrong ? `${fmt(shown)} entsteht, wenn der Taschenrechner auf ${MODES[usedMode]} steht.` : "Das angezeigte Ergebnis passt.")]),
        step("Gib den richtigen Wert an (auf Tausendstel gerundet).", [text(`${fn}(${argText.replace("x = ", "")}) ≈ `, roundGap(correctVal, 3, wrong ? [mk(wrongVal, "Das ist das Ergebnis im falschen Modus.", undefined, "tr.modus")] : []))],
          `Stell den Taschenrechner auf ${MODES[wantMode]} und berechne ${fn}(${argText.replace("x = ", "")}) erneut.`,
          `${fn}(${argText.replace("x = ", "")}) ≈ ${fixed(correctVal, 3)}`,
          [wl("Modus", `Richtig ist ${MODES[wantMode]}.`), wl("Rechnen", `${fn}(${argText.replace("x = ", "")}) ≈ ${fixed(correctVal, 3)}`)]),
      ],
    };
  }
  const cell = pick(rng, ["A2", "B2", "A3", "C2", "B4", "D3"]);
  const toRad = coin(rng, 0.7);
  const FN = fn.toUpperCase();
  const options = toRad
    ? [`=${FN}(${cell}*PI()/180)`, `=${FN}(${cell})`, `=${FN}(${cell}*180/PI())`, `=${FN}(${cell}/180)`, `=${FN}(${cell})*PI()/180`]
    : [`=${cell}*180/PI()`, `=${cell}*PI()/180`, `=${cell}/PI()`, `=${cell}*180`, `=GRAD(${cell})*PI()`];
  const msgs = toRad
    ? [undefined, "Die Tabellenkalkulation rechnet SIN und COS im Bogenmaß – die Gradzahl muss erst umgerechnet werden.", "Umgekehrt: Aus Grad wird Bogenmaß mit · π : 180.", "Da fehlt π.", "Die Umrechnung gehört in die Klammer, auf den Winkel."]
    : [undefined, "Das rechnet Grad in Bogenmaß um – hier ist es umgekehrt.", "Da fehlt der Faktor 180.", "Da fehlt die Division durch π.", `GRAD(${cell}) rechnet den Bogen schon in Grad um – das zusätzliche · π ist falsch.`];
  const order = shuffle(rng, [0, 1, 2, 3, 4]);
  const val = toRad ? randInt(rng, 11, 89) : randInt(rng, 5, 30) / 10;
  const result = toRad ? F(rad(val)) : (val * 180) / Math.PI;
  return {
    intro: [text(toRad ? `In Zelle ${cell} einer Tabellenkalkulation steht ein Winkel im Gradmaß. Die Funktionen SIN und COS der Tabellenkalkulation rechnen im Bogenmaß.` : `In Zelle ${cell} einer Tabellenkalkulation steht ein Winkel im Bogenmaß. Er soll ins Gradmaß umgerechnet werden.`)],
    steps: [
      step(toRad ? `Welche Formel berechnet ${fn} des Winkels richtig?` : "Welche Formel rechnet richtig ins Gradmaß um?", [fixedChoice(order.map((i) => options[i]), order.indexOf(0), order.map((i) => msgs[i]))],
        "Grad → Bogenmaß: · π : 180. Bogenmaß → Grad: · 180 : π.",
        `Richtig: ${options[0]}`,
        [wl("Umrechnung", toRad ? "Grad → Bogenmaß: Winkel · π : 180." : "Bogenmaß → Grad: Winkel · 180 : π."), wl("Formel", `${options[0]} (PI() ist die Zahl π)`)]),
      step(`Welchen Wert liefert die richtige Formel, wenn in ${cell} die Zahl ${fmt(val)} steht? Runde auf ${toRad ? "Tausendstel" : "Zehntel"}.`, [text("Ergebnis ≈ ", roundGap(result, toRad ? 3 : 1, toRad ? [mk(F(val), "Das ist das Ergebnis ohne Umrechnung.", undefined, "tr.modus")] : [mk((val * Math.PI) / 180, "Andersherum umgerechnet.", undefined, "bogen.formel")]))],
        `Setze ${fmt(val)} in die Formel ein und rechne mit dem Taschenrechner nach.`,
        toRad ? `${fn}(${fmt(val)}°) ≈ ${fixed(result, 3)}` : `${fmt(val)} · 180 : π ≈ ${fixed(result, 1)}`,
        [wl("Einsetzen", toRad ? `${fmt(val)} · π : 180 ≈ ${fixed(rad(val), 4)}` : `${fmt(val)} · 180 : π`), wl("Ergebnis", toRad ? `${fn}(${fixed(rad(val), 4)}) ≈ ${fixed(result, 3)}` : `≈ ${fixed(result, 1)}°`)]),
    ],
  };
}

// ===========================================================================
// 6.4 Sinusfunktionen mit Parametern

/** Zahlen-Achse für Verschiebungen (x von −4 bis 8) */
const numWin = (yMin = -1.5, yMax = 1.5, extra: Partial<Coord> = {}): Coord => ({ t: "coord", xMin: -4, xMax: 8, xStep: 0.5, xLabelEvery: 1, yMin, yMax, yStep: 0.5, yLabelEvery: 1, ...extra });
const SIN_REF = { fn: "sin(x)", color: "muted" as const, dashed: true };
const fTex = (p: SinP, name = "f", v = "x") => `${name}(${v}) = ${sinTex(p, v)}`;
const sp = (a: number, b: number, c: number, d: number, extra: Partial<SinP> = {}): SinP => ({ a, b, c, d, ...extra });
const slider = (fn: string, min: number, max: number, stepV: number, start: number, answer: number, label: string, mistakes: Mistake[] = [], extra: Partial<SliderGap> = {}): SliderGap =>
  ({ gap: "slider", fn, min, max, step: stepV, start, answer, label, ...(mistakes.length ? { mistakes } : {}), ...extra });
const cardWinSin = { xMin: -4, xMax: 6, yMin: -2, yMax: 4 };
const sinCard = (p: SinP): Coord => ({ t: "coord", ...cardWinSin, ...(Math.abs(p.a) > 1.5 && p.d === 0 ? { yMin: -3.5, yMax: 3.5, yStep: 0.5, yLabelEvery: 1 } : {}), graphs: [{ fn: sinFn(p) }, SIN_REF] });

/** Zuordnen: Gleichungen (links) ↔ Grafik-Kärtchen (rechts, gemischt) */
function matchCards(rng: Rng, ps: SinP[], names: string[], mistakes: (i: number, j: number) => string | null = () => null): Content {
  const order = shuffle(rng, ps.map((_, i) => i));
  const right = order.map((_, k) => String(k + 1));
  const answer = ps.map((_, i) => order.indexOf(i));
  const ms: { left: number; right: number; message: string }[] = [];
  ps.forEach((_, i) => ps.forEach((__, j) => { if (i !== j) { const msg = mistakes(i, j); if (msg) ms.push({ left: i, right: order.indexOf(j), message: msg }); } }));
  return { t: "match", left: ps.map((p, i) => $(fTex(p, names[i]))), right, answer, rightCards: order.map((i) => sinCard(ps[i])), ...(ms.length ? { mistakes: ms } : {}) };
}

// sinparam-verschiebung-x ----------------------------------------------------

function sinparamVerschiebungX(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const c0 = pick(rng, [0.5, 1, 1.5, 2, 2.5]);
    const c1 = pick(rng, [0.5, 1, 1.5, 2, 2.5].filter((v) => v !== c0));
    const third = coin(rng) ? sp(1, 1, 0, c0) : sp(1, 1, -c1, 0);
    const ps = [sp(1, 1, -c0, 0), sp(1, 1, c0, 0), third];
    const lefts = [`f(x) = \\sin\\left(x - \\left(-${texNum(c0)}\\right)\\right)`, fTex(ps[1], "g"), fTex(ps[2], "h")];
    const node = matchCards(rng, ps, ["f", "g", "h"], (i, j) => (i === 0 && j === 1 ? "x − (−c) = x + c: Das Minus vor der Klammer macht ein Plus – der Graph wandert nach links." : i === 1 && j === 0 ? "sin(x − c) mit positivem c: Der Graph wandert nach rechts." : null));
    if (node.t === "match") node.left = lefts.map($);
    return {
      steps: [step("Ordne jeder Funktion ihren Graphen zu (grau gestrichelt: sin(x)).", [node],
        "Vergleiche bei x = 0 den Startpunkt: Ein Plus in der Klammer schiebt nach links, ein Minus nach rechts.",
        `f: x − (−${fmt(c0)}) = x + ${fmt(c0)}, ${fmt(c0)} nach links; g: ${fmt(c0)} nach rechts; h: ${third.d ? `${fmt(c0)} nach oben` : `${fmt(c1)} nach links`}.`,
        [wl("f", `x − (−${fmt(c0)}) = x + ${fmt(c0)}: Verschiebung um ${fmt(c0)} nach links.`), wl("g", `sin(x − ${fmt(c0)}): um ${fmt(c0)} nach rechts.`), wl("h", third.d ? `sin(x) + ${fmt(c0)}: um ${fmt(c0)} nach oben.` : `sin(x + ${fmt(c1)}): um ${fmt(c1)} nach links.`)])],
    };
  }
  const piMode = level === 2;
  const cq = piMode ? piMul(pick(rng, [piq(1, 4), piq(1, 2), piq(3, 4), piq(1, 3), piq(2, 3), piq(1, 6)]), coin(rng) ? 1 : -1) : null;
  const c = cq ? piVal(cq) : pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]) * (coin(rng) ? 1 : -1);
  const amp = pick(rng, [1, 1, 1.5, 2]);
  const p = sp(amp, 1, c, 0, cq ? { cPi: cq } : {});
  const yR = amp > 1 ? 2.5 : 1.5;
  const denX = cq && (cq.d === 3 || cq.d === 6) ? 6 : 4;
  const dir = c > 0 ? "rechts" : "links";
  const cShow = cq ? piPlain(cq) : fmt(c);
  const expl = `${$(sinTex(p))}: Das Argument ist x − ${c < 0 ? `(${cShow})` : cShow}, also um ${cq ? piPlain(piq(Math.abs(cq.n), cq.d)) : fmt(Math.abs(c))} nach ${dir}.`;
  const worked = [wl("Form x − c", `Schreib das Argument als x − c: c = ${cq ? piPlain(cq) : fmt(c)}.`), wl("Richtung", `c ${c > 0 ? "> 0: nach rechts" : "< 0: nach links"} um ${cq ? piPlain(piq(Math.abs(cq.n), cq.d)) : fmt(Math.abs(c))}.`)];
  if (coin(rng)) {
    const g = piMode ? piCoord(-2 * denX, 2 * denX, denX, -yR, yR, 0.5, { graphs: [{ fn: sinFn(p), label: "f" }, { ...SIN_REF, fn: `${amp}*sin(x)` }] }) : numWin(-yR, yR, { graphs: [{ fn: sinFn(p), label: "f" }, { ...SIN_REF, fn: `${amp}*sin(x)` }] });
    const amount: Content = piMode ? mathOf(["\\text{um }", ...piPieces(piq(Math.abs(cq!.n), cq!.d))]) : text("um ", num(Math.abs(c)));
    return {
      steps: [step(`Wie entsteht der Graph von f aus dem Graphen von ${amp === 1 ? "sin(x)" : `${fmt(amp)} · sin(x)`} (grau gestrichelt)?`, [{ t: "math", tex: fTex(p) }, g, amount, text("nach ", sel(["links", "rechts"], c > 0 ? 1 : 0, [{ option: c > 0 ? 0 : 1, message: "Achte auf das Rechenzeichen: sin(x − c) wandert nach rechts, sin(x + c) nach links.", code: "verschiebung.richtung" }]))],
        `Vergleiche mit ${amp === 1 ? "sin(x)" : `${fmt(amp)} · sin(x)`}: Dort liegt die steigende Nullstelle bei x = 0, wohin wandert sie?`,
        expl, worked)],
    };
  }
  const s = piMode
    ? slider(`${amp}*sin(x-p)`, -Math.PI, Math.PI, Math.PI / 12, 0, c, "c", [mk(-c, "Andersherum: Bei sin(x − c) wandert der Graph für positives c nach rechts.", undefined, "verschiebung.richtung")])
    : slider(`${amp}*sin(x-p)`, -3, 3, 0.5, 0, c, "c", [mk(-c, "Andersherum: Bei sin(x − c) wandert der Graph für positives c nach rechts.", undefined, "verschiebung.richtung")]);
  const g = piMode ? piCoord(-2 * denX, 2 * denX, denX, -yR, yR, 0.5, { sliders: [s] }) : numWin(-yR, yR, { sliders: [s] });
  return {
    steps: [step("Stell den Regler so ein, dass der grüne Graph zur Funktion f gehört.", [{ t: "math", tex: fTex(p) }, g],
      `Vergleiche mit ${amp === 1 ? "sin(x)" : `${fmt(amp)} · sin(x)`}: Dort liegt die steigende Nullstelle bei x = 0, wohin wandert sie?`,
      expl, worked)],
  };
}

// sinparam-verschiebung-y ----------------------------------------------------

/** Fehlerwerte ohne die Antworten der anderen Felder (sonst falsche Meldung bei vertauschten Feldern) */
const noClash = (ms: Mistake[], others: number[]) => ms.filter((m) => others.every((o) => Math.abs(o - m.value) > 1e-9));

function sinparamVerschiebungY(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const a = pick(rng, [1, 1, 2, 0.5, 3, 1.5]);
    const d = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 3.5]) * (coin(rng) ? 1 : -1);
    const p = sp(a, 1, 0, d);
    return {
      steps: [step("Gib den größten und den kleinsten Funktionswert und die Mittellinie an.", [{ t: "math", tex: fTex(p) }, text("größter Wert: ", num(d + a, { mistakes: noClash([mk(d + 1, "Die Amplitude ist hier nicht 1.", undefined, "amplitude.vergessen"), mk(a, "Denk an die Verschiebung nach oben bzw. unten.", undefined, "verschiebung.vergessen")], [d - a, d]) })), text("kleinster Wert: ", num(d - a, { mistakes: noClash([mk(d - 1, "Die Amplitude ist hier nicht 1.", undefined, "amplitude.vergessen"), mk(-a, "Denk an die Verschiebung nach oben bzw. unten.", undefined, "verschiebung.vergessen")], [d + a, d]) })), text("Mittellinie: y = ", num(d, { mistakes: noClash([mk(0, "Die Mittellinie ist mit verschoben.", undefined, "verschiebung.vergessen")], [d + a, d - a]) }))],
        `Die Mittellinie liegt beim Summanden am Ende. Nach oben und unten geht es um ${fmt(a)} weiter.`,
        `Mittellinie y = ${fmt(d)}; größter Wert ${fmt(d)} + ${fmt(a)} = ${fmt(d + a)}; kleinster Wert ${fmt(d)} − ${fmt(a)} = ${fmt(d - a)}.`,
        [wl("Mittellinie", `Der Summand ${fmt(d)} verschiebt die Mittellinie auf y = ${fmt(d)}.`), wl("Amplitude", `Amplitude ${fmt(a)}: größter Wert ${fmt(d + a)}, kleinster Wert ${fmt(d - a)}.`)])],
    };
  }
  const pool = level === 1 ? [0.5, 1, 1.5, 2, 2.5, 3] : [0.5, 1.5, 2.5, 1.25, 1.75, 2.25];
  const d = pick(rng, pool) * (coin(rng) ? 1 : -1);
  const amp = pick(rng, [1, 1, 0.5, 2, 1.5]);
  const p = sp(amp, 1, 0, d);
  const kind = level === 2 ? randInt(rng, 0, 2) : randInt(rng, 0, 1);
  const expl = `${amp === 1 ? "sin(x)" : `${fmt(amp)} · sin(x)`} ${d > 0 ? "+" : "−"} ${fmt(Math.abs(d))}: um ${fmt(Math.abs(d))} nach ${d > 0 ? "oben" : "unten"} verschoben.`;
  const worked = [wl("Summand", `Zu jedem Funktionswert wird ${fmt(d)} addiert.`), wl("Wirkung", `Der ganze Graph rückt um ${fmt(Math.abs(d))} nach ${d > 0 ? "oben" : "unten"}.`)];
  const yr = Math.ceil(Math.abs(d) + amp + 0.5);
  const refY = { ...SIN_REF, fn: `${amp}*sin(x)` };
  if (kind === 0) {
    return {
      steps: [step(`Wie entsteht der Graph von f aus dem Graphen von ${amp === 1 ? "sin(x)" : `${fmt(amp)} · sin(x)`} (grau gestrichelt)?`, [...(level === 1 ? [{ t: "math" as const, tex: fTex(p) }] : []), numWin(-yr, yr, { graphs: [{ fn: sinFn(p), label: "f" }, refY] }), text("um ", num(Math.abs(d)), " nach ", sel(["oben", "unten"], d > 0 ? 0 : 1, [{ option: d > 0 ? 1 : 0, message: "Ein Plus hinter dem Sinus schiebt nach oben, ein Minus nach unten.", code: "verschiebung.richtung" }]))],
        level === 1 ? `Bei sin(x) liegt die Mittellinie bei y = 0. Wo liegt sie bei ${amp === 1 ? "f" : `${fmt(amp)} · sin(x)`}?` : `Die Mittellinie liegt genau zwischen höchstem und tiefstem Punkt. Wie hoch liegt sie bei ${amp === 1 ? "f" : `${fmt(amp)} · sin(x)`}?`, expl, worked)],
    };
  }
  if (kind === 1) {
    const s = slider(`${amp}*sin(x)+p`, -3, 3, 0.25, 0, d, "d", [mk(-d, "Andersherum: Ein positives d schiebt nach oben.", undefined, "verschiebung.richtung")]);
    return { steps: [step("Stell den Regler so ein, dass der grüne Graph zur Funktion f gehört.", [{ t: "math", tex: fTex(p) }, numWin(-Math.max(yr, 4), Math.max(yr, 4), { sliders: [s] })], `Der Summand hinter dem Sinus ist ${fmt(d)}: Liegt die Mittellinie darüber oder darunter?`, expl, worked)] };
  }
  const ds = retry(() => { const s = sample(rng, [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2], 3); return s.includes(d) || !s.some((x) => Math.abs(x + d) < 1e-9) ? s : null; });
  const ps = ds.map((x) => sp(1, 1, 0, x));
  return {
    steps: [step("Ordne jeder Funktion ihren Graphen zu (grau gestrichelt: sin(x)).", [matchCards(rng, ps, ["f", "g", "h"], (i, j) => (Math.abs(ds[i] + ds[j]) < 1e-9 ? "Plus schiebt nach oben, Minus nach unten." : null))],
      `Die Summanden ${ds.map((x) => fmt(x)).join(", ")} verschieben die Mittellinie nach oben oder unten.`,
      ds.map((x, i) => `${["f", "g", "h"][i]}: um ${fmt(Math.abs(x))} nach ${x > 0 ? "oben" : "unten"}`).join("; "),
      [wl("Mittellinie", "Bei sin(x) + d liegt die Mittellinie bei y = d."), wl("Zuordnen", ds.map((x, i) => `${["f", "g", "h"][i]}: y = ${fmt(x)}`).join("; "))])],
  };
}

// sinparam-amplitude ---------------------------------------------------------

function sinparamAmplitude(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const as = retry(() => { const s = sample(rng, [3, 2, 1.5, 1, 0.5, 1 / 3], 3).sort((x, y) => y - x); return s[0] / s[1] >= 1.45 && s[1] / s[2] >= 1.45 ? shuffle(rng, s) : null; });
    const ps = as.map((a) => sp(a, 1, 0, 0));
    return {
      steps: [step("Ordne jeder Funktion ihren Graphen zu (grau gestrichelt: sin(x)).", [matchCards(rng, ps, ["f", "g", "h"])],
        `Vergleiche die Faktoren ${as.map((a) => (a === 1 / 3 ? "1/3" : fmt(a))).join(", ")}: Welcher Graph kommt am höchsten?`,
        as.map((a, i) => `${["f", "g", "h"][i]}: Amplitude ${a === 1 / 3 ? "1/3" : fmt(a)}`).join("; "),
        [wl("Amplitude", "Bei a · sin(x) ist der größte Wert a: Der Graph wird in y-Richtung gestreckt (a > 1) oder gestaucht (a < 1)."), wl("Zuordnen", as.map((a, i) => `${["f", "g", "h"][i]}: höchster Wert ${a === 1 / 3 ? "1/3" : fmt(a)}`).join("; "))])],
    };
  }
  if (level === 3) {
    const a = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 0.75, 1.25, 1.75, 2.25]) * (coin(rng, 0.3) ? 1 : -1);
    const p = sp(a, 1, 0, 0);
    const [w0, w1] = pick(rng, [[-4, 8], [-8, 4], [0, 8], [-4, 4]] as [number, number][]);
    return {
      steps: [step("Der Graph gehört zu f(x) = a · sin(x). Bestimme a und die Amplitude.", [piCoord(w0, w1, 2, -3.5, 3.5, 0.5, { graphs: [{ fn: sinFn(p), label: "f" }, SIN_REF] }), text("a = ", readGap(a, 0.05, [mk(-a, a < 0 ? "Vergleiche mit sin(x): Der Graph ist an der x-Achse gespiegelt – a ist negativ." : "Vergleiche mit sin(x): Der Graph steigt hinter 0 wie sin(x) – a ist positiv.", "Bei sin(x) geht es hinter 0 zuerst nach oben. Geht der Graph zuerst nach unten, ist a negativ.", "amplitude.vorzeichen")]), "     Amplitude: ", readGap(Math.abs(a), 0.05, a < 0 ? [mk(a, "Die Amplitude ist ein Abstand – sie ist nie negativ.", undefined, "amplitude.negativ")] : []))],
        "Geht der Graph hinter 0 nach oben oder nach unten? Wie weit weicht er höchstens von der x-Achse ab?",
        `Der Graph hat bei π/2 den Wert ${fmt(a)}: a = ${fmt(a)}, Amplitude ${fmt(Math.abs(a))}.`,
        [wl("Richtung", a < 0 ? "Der Graph fällt hinter 0, sin(x) steigt: Er ist an der x-Achse gespiegelt, a < 0." : "Der Graph steigt hinter 0 wie sin(x): a > 0."), wl("Wert", `Bei x = π/2 ist f(π/2) = a = ${fmt(a)}; Amplitude ${fmt(Math.abs(a))}.`)])],
    };
  }
  const a = pick(rng, [2, 0.5, 3, 1.5, 2.5, 0.25, 0.75, 1.25, 1.75, 2.25, 2.75]);
  const p = sp(a, 1, 0, 0);
  if (coin(rng)) {
    const [w0, w1] = pick(rng, [[-4, 8], [-8, 4], [0, 8], [-4, 4], [0, 12]] as [number, number][]);
    return {
      steps: [step("Der Graph gehört zu f(x) = a · sin(x). Gib die Amplitude an.", [piCoord(w0, w1, 2, -3.5, 3.5, 0.5, { graphs: [{ fn: sinFn(p), label: "f" }, SIN_REF] }), text("Amplitude: ", readGap(a, 0.05, [mk(2 * a, "Das ist der Abstand von oben nach unten – die Amplitude ist die Hälfte.", undefined, "amplitude.doppelt")], { signed: false }))],
        "Lies den höchsten Punkt ab: Wie weit liegt sein y-Wert über 0?",
        `Amplitude ${fmt(a)}: Der Graph von sin(x) wird mit dem Faktor ${fmt(a)} in y-Richtung ${a > 1 ? "gestreckt" : "gestaucht"}.`,
        [wl("Hochpunkt", `Der höchste Punkt liegt bei y = ${fmt(a)}.`), wl("Amplitude", `Größter Wert ${fmt(a)}, kleinster ${fmt(-a)}: Amplitude ${fmt(a)}, also f(x) = ${fmt(a)} · sin(x).`)])],
    };
  }
  const s = slider("p*sin(x)", 0, 3, 0.25, pick(rng, [0.5, 1, 1.5, 2].filter((v) => Math.abs(v - a) > 0.2)), a, "a", [], { hintHigh: "Der Graph ist jetzt zu hoch.", hintLow: "Der Graph ist noch zu flach." });
  return {
    steps: [step("Stell den Regler so ein, dass der grüne Graph zur Funktion f gehört.", [{ t: "math", tex: fTex(p) }, piCoord(-4, 8, 2, -3.5, 3.5, 0.5, { sliders: [s] })],
      "Wie hoch muss der Graph bei x = π/2 kommen?",
      `Bei x = π/2 muss der Graph den Wert ${fmt(a)} erreichen.`,
      [wl("Faktor", `f(π/2) = ${fmt(a)} · 1 = ${fmt(a)}.`), wl("Regler", `Den Regler so stellen, dass der Hochpunkt bei ${fmt(a)} liegt.`)])],
  };
}

// sinparam-periode -----------------------------------------------------------

const bTexOf = (b: number) => (Math.abs(b - 0.25) < 1e-9 ? "0{,}25" : numTex(b));

function sinparamPeriode(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const pVal = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 24]);
    const bq = piq(2, pVal);
    const graph = coin(rng);
    const a = pick(rng, [1, 2, 3]);
    const content: Content[] = graph
      ? [text(`Der Graph gehört zu f(x) = ${a === 1 ? "" : `${fmt(a)} · `}sin(b · x).`), { t: "coord", xMin: 0, xMax: 2 * pVal, xStep: pVal >= 16 ? 2 : pVal > 8 ? 1 : 0.5, xLabelEvery: pVal >= 16 ? 4 : pVal > 8 ? 2 : 1, yMin: -a - 1, yMax: a + 1, yStep: 0.5, yLabelEvery: 1, graphs: [{ fn: sinFn(sp(a, (2 * Math.PI) / pVal, 0, 0)), label: "f" }] }]
      : [text(`Eine Funktion f(x) = ${a === 1 ? "" : `${fmt(a)} · `}sin(b · x) hat die Periode ${fmt(pVal)}.`)];
    return {
      steps: [step("Bestimme b (als Vielfaches von π).", [...content, piField("b", bq)],
        `Die Periode ist ${fmt(pVal)}. Stell p = 2π : b nach b um.`,
        `b = 2π : ${fmt(pVal)} = ${piPlain(bq)}`,
        [wl("Periode", graph ? `Von einer steigenden Nullstelle zur nächsten: p = ${fmt(pVal)}.` : `p = ${fmt(pVal)}`), wl("Umstellen", `p = 2π : b ⇒ b = 2π : p = 2π : ${fmt(pVal)} = ${piPlain(bq)}`)])],
    };
  }
  const bPool = level === 1 ? [2, 4, 0.5, 0.25, 5, 8, 10, 6] : [3, 1 / 3, 2 / 3, 3 / 2, 6, 4 / 3, 3 / 4, 0.25, 2 / 5];
  const b = pick(rng, bPool);
  const a = pick(rng, [1, 1, 2, 3, 0.5, 1.5, 2.5]);

  const per = piq(2 * fracOf(b)[1], fracOf(b)[0]);
  const tex = `f(x) = ${a === 1 ? "" : numTex(a) + " \\cdot "}\\sin\\left(${Math.abs(b - 0.25) < 1e-9 && coin(rng) ? "\\frac{x}{4}" : bTexOf(b) + "x"}\\right)`;
  const bText = fracText(b);
  const worked = [wl("Formel", "Periode p = 2π : b"), wl("Einsetzen", `b = ${bText}: p = 2π : ${bText} = ${piPlain(per)}`)];
  const kind = level === 1 ? randInt(rng, 0, 1) : randInt(rng, 0, 2);
  if (kind === 0 || level === 2 && kind === 2) {
    return {
      steps: [{ ...step("Gib die Periode der Funktion als Vielfaches von π an.", [{ t: "math", tex }, piField("p", per)],
        `Lies b = ${bText} vor dem x ab. Welche Periode ergibt sich aus p = 2π : b?`,
        `p = 2π : ${bText} = ${piPlain(per)}`, worked) }],
    };
  }
  const sb = pick(rng, level === 1 ? [2, 4, 0.5, 3, 1.5, 2.5, 5, 6] : [3, 1.5, 0.75, 5, 1.25, 6, 2.5, 3.5]);
  const s = slider("sin(p*x)", 0.25, 8, 0.25, 1, sb, "b", [], { hintHigh: "Der Graph schwingt jetzt zu schnell.", hintLow: "Der Graph schwingt noch zu langsam." });
  const [sn, sm] = fracOf(sb);
  const target = piq(2 * sm, sn);
  return {
    steps: [step(`Stell den Regler so ein, dass der Graph von f(x) = sin(b · x) die Periode ${piPlain(target)} hat.`, [sb < 1 ? piCoord(0, 16, 2, -1.5, 1.5, 0.5, { sliders: [s] }) : piCoord(0, 16, 4, -1.5, 1.5, 0.5, { sliders: [s] })],
      "Rechne zuerst b = 2π : p aus und stell den Regler dann so ein, dass eine Periode genau so lang ist.",
      `b = 2π : p = 2π : ${piPlain(target)} = ${fracText(sb)}`,
      [wl("Umstellen", "p = 2π : b ⇒ b = 2π : p"), wl("Einsetzen", `b = 2π : ${piPlain(target)} = ${fracText(sb)}`)])],
  };
}

// sinparam-ablesen -----------------------------------------------------------

function sinparamAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = pick(rng, [2, 3, 0.5, 1.5, 4]), b = pick(rng, [2, 3, 4, 0.5]), d = pick(rng, [1, 2, 0.5, 3]) * (coin(rng) ? 1 : -1);
    const p = sp(a, b, 0, d);
    const per = piq(2 * fracOf(b)[1], fracOf(b)[0]);
    return {
      steps: [step("Lies die Parameter von f(x) = a · sin(b · (x − c)) + d ab und gib Amplitude und Periode an.", [{ t: "math", tex: fTex(p) }, text("a = ", num(a), "   b = ", num(b, { mistakes: [mk(a, "a steht vor dem Sinus, b vor dem x.", undefined, "param.vertauscht")] }), "   c = ", num(0), "   d = ", num(d, { mistakes: [mk(-d, "Achte auf das Vorzeichen von d.", undefined, "param.vorzeichen")] })), text("Amplitude: ", num(a, { mistakes: [mk(2 * a, "Die Amplitude ist a, nicht 2a.", undefined, "amplitude.doppelt")] })), piField("\\text{Periode}", per)],
        "Der Summand am Ende gibt d an. Welcher Faktor vor dem x gehört zur Periode 2π : b?",
        `a = ${fmt(a)}, b = ${fmt(b)}, c = 0, d = ${fmt(d)}; Amplitude ${fmt(a)}, Periode 2π : ${fmt(b)} = ${piPlain(per)}`,
        [wl("Vergleichen", `a = ${fmt(a)} vor dem Sinus, b = ${fmt(b)} vor dem x, keine Verschiebung in x-Richtung (c = 0), d = ${fmt(d)}.`), wl("Amplitude und Periode", `Amplitude |a| = ${fmt(a)}; Periode 2π : ${fmt(b)} = ${piPlain(per)}`)])],
    };
  }
  if (level === 3 && coin(rng)) {
    const b = pick(rng, [2, 3, 4, 5]);
    const c = pick(rng, [10, 15, 20, 30, 40, 45]) * (coin(rng) ? 1 : -1);
    const k = b * c;
    const tex = `\\sin\\left(${b}\\alpha ${k > 0 ? "-" : "+"} ${degTex(Math.abs(k))}\\right) = \\sin\\left(\\slot{0}\\left(\\alpha - \\left(\\slot{1}^\\circ\\right)\\right)\\right)`;
    return {
      steps: [step("Klammere im Argument den Faktor vor α aus. Die Verschiebung c steht in der Form α − c.", [{ t: "math", tex, slots: [num(b), num(c, { mistakes: [mk(k, "Auch die Gradzahl musst du durch den Faktor teilen.", undefined, "param.nicht-geteilt"), mk(-c, `Achte auf das Vorzeichen: α ${c < 0 ? "+" : "−"} ${deg(Math.abs(c))} = α − (${deg(c)}).`, undefined, "param.vorzeichen")] })] }],
        `Teile ${deg(Math.abs(k))} durch den Faktor ${b} vor α: Welche Verschiebung bleibt?`,
        `${b}α ${k > 0 ? "−" : "+"} ${deg(Math.abs(k))} = ${b}(α ${c > 0 ? "−" : "+"} ${deg(Math.abs(c))}), also c = ${deg(c)}`,
        [wl("Ausklammern", `${b}α ${k > 0 ? "−" : "+"} ${deg(Math.abs(k))} = ${b} · (α ${k > 0 ? "−" : "+"} ${deg(Math.abs(k))} : ${b}) = ${b}(α ${c > 0 ? "−" : "+"} ${deg(Math.abs(c))})`), wl("c ablesen", `Form α − c: c = ${deg(c)} (Verschiebung um ${deg(Math.abs(c))} nach ${c > 0 ? "rechts" : "links"}).`)])],
    };
  }
  const b = pick(rng, [2, 3, 4, 0.5]);
  const bc = pick(rng, [piq(1, 2), piq(1), piq(1, 3), piq(2, 3), piq(1, 4), piq(3, 2)]);
  const neg = level === 3;
  const c = piMul(bc, neg ? -1 : 1, 1);
  const cq = piq(c.n * 2, Math.round(c.d * b * 2));
  const a = level === 3 ? pick(rng, [1.5, 2, 3, 0.5]) : pick(rng, [1, 1, 2, 3]);
  const d = level === 3 ? pick(rng, [1, 2, 0.5]) * (coin(rng) ? 1 : -1) : 0;
  const lhs = `${a === 1 ? "" : numTex(a) + " \\cdot "}\\sin\\left(${bTexOf(b)}x ${neg ? "+" : "-"} ${piTex(bc)}\\right)${d ? ` ${d > 0 ? "+" : "-"} ${numTex(Math.abs(d))}` : ""}`;
  const pieces = level === 2
    ? mathOf([`${lhs} = ${a === 1 ? "" : numTex(a) + " \\cdot "}\\sin\\left(`, num(b, { mistakes: [2, 4, 5].includes(bc.d) || bc.d === 1 ? [mk(bc.n / bc.d, "b ist der Faktor vor dem x.", undefined, "param.vertauscht")] : [] }), "\\left(x - ", ...piPieces(cq), "\\right)\\right)"])
    : mathOf([`${lhs} = `, num(a), " \\cdot \\sin\\left(", num(b), "\\left(x - \\left(", ...piPieces(cq), "\\right)\\right)\\right) + ", num(d, { mistakes: [mk(-d, "Achte auf das Vorzeichen von d.", undefined, "param.vorzeichen")] })]);
  return {
    steps: [step("Klammere im Argument den Faktor vor x aus und ergänze die Parameter.", [pieces],
      `Klammere den Faktor ${fmt(b)} vor dem x aus. Was bleibt im Argument als Verschiebung übrig?`,
      `${bTexOf(b).replace("{,}", ",")}x ${neg ? "+" : "−"} ${piPlain(bc)} = ${fmt(b)}(x ${neg ? "+" : "−"} ${piPlain(piq(Math.abs(cq.n), cq.d))}), also c = ${piPlain(cq)}`,
      [wl("Ausklammern", `${fmt(b)}x ${neg ? "+" : "−"} ${piPlain(bc)} = ${fmt(b)} · (x ${neg ? "+" : "−"} ${piPlain(bc)} : ${fmt(b)})`), wl("c ablesen", `${piPlain(bc)} : ${fmt(b)} = ${piPlain(piq(Math.abs(cq.n), cq.d))}; Form x − c: c = ${piPlain(cq)}`), ...(level === 3 ? [wl("a und d", `a = ${fmt(a)}, d = ${fmt(d)}`)] : [])])],
  };
}

// sinparam-gleichung-aus-graph -----------------------------------------------

function sinparamGleichungAusGraph(level: Level, rng: Rng): Draft {
  const a = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]);
  const b = level === 3 ? pick(rng, [0.5, 1, 2]) : pick(rng, [0.5, 1, 2, 3, 4, 1.5]);
  const d = level === 1 ? 0 : pick(rng, [0.5, 1, 1.5, 2, -1, -1.5, -0.5, -2]);
  const period = piq(2 * fracOf(b)[1], fracOf(b)[0]);
  const den = b === 0.5 ? 2 : b === 3 ? 6 : b === 1.5 ? 3 : 4;
  const stepsPerPeriod = (period.n * den) / period.d;
  let c = piq(0);
  if (level === 3) {
    const k = randInt(rng, 1, stepsPerPeriod - 1);
    c = piq(k, den);
  }
  const p = sp(a, b, piVal(c), d);
  const to = Math.max(2 * den, Math.round(2 * stepsPerPeriod));
  const yMax = Math.ceil(d + a + 0.5), yMin = Math.floor(d - a - 0.5);
  const shiftL = level === 1 && coin(rng) ? Math.min(den, 16 - Math.min(to, 16)) : 0;
  const g = piCoord(-shiftL, Math.min(to, 16), den, Math.min(yMin, -1), Math.max(yMax, 1), 0.5, { graphs: [{ fn: sinFn(p), label: "f" }] });
  const aGap = num(a, { mistakes: [mk(2 * a, "Das ist der Abstand von oben nach unten – a ist die Hälfte.", undefined, "amplitude.doppelt"), ...(d ? [mk(a + d, "Miss die Amplitude von der Mittellinie aus.", undefined, "amplitude.von-null")] : [])] });
  const bGap = num(b, { mistakes: [mk(clean(period.n / period.d), "Das ist die Periode (in Vielfachen von π). b = 2π : Periode.", undefined, "param.periode-statt-b"), mk(clean(1 / b), "Umgekehrt: b = 2π : Periode.", undefined, "param.kehrwert")] });
  const dGap = num(d, { mistakes: [mk(-d, "Liegt die Mittellinie über oder unter der x-Achse?", undefined, "param.vorzeichen")] });
  const pieces = level === 1 ? mathOf(["f(x) = ", aGap, " \\cdot \\sin\\left(", bGap, " \\cdot x\\right)"])
    : level === 2 ? mathOf(["f(x) = ", aGap, " \\cdot \\sin\\left(", bGap, " \\cdot x\\right) + ", dGap])
      : mathOf(["f(x) = ", aGap, " \\cdot \\sin\\left(", bGap, " \\cdot \\left(x - ", ...piPieces(c), "\\right)\\right) + ", dGap]);
  if (level === 3 && pieces.groups?.[0]?.kind === "frac") {
    // c + p (nächster steigender Schnitt) im Zähler erkennen, wenn der Nenner gleich bleibt
    const g0 = pieces.groups[0];
    const cp = piAdd(c, period);
    const slot = pieces.slots?.[g0.num];
    if (slot && slot.gap === "number" && cp.d === c.d) slot.mistakes = [mk(cp.n, "Derselbe Graph – gesucht ist aber das kleinste c > 0.", undefined, "sin.c-periode")];
  }
  return {
    steps: [step(level === 3 ? "Bestimme eine Gleichung zum Graphen. Wähle a > 0 und für c die kleinste Verschiebung c > 0." : "Bestimme die Gleichung zum Graphen.", [g, pieces],
      level === 3 ? `Geh in Schritten von π/${den} an der Mittellinie entlang: Welche steigende Stelle ist die kleinste mit c > 0?` : "Amplitude aus dem höchsten Punkt, b aus der Periode: b = 2π : Periode.",
      `Amplitude ${fmt(a)}, Periode ${piPlain(period)} ⇒ b = ${fmt(b)}${d ? `, Mittellinie y = ${fmt(d)}` : ""}${level === 3 ? `, steigend durch die Mittellinie bei x = ${piPlain(c)}` : ""}.${level === 3 ? " Andere Gleichungen beschreiben denselben Graphen (z. B. mit a < 0 oder c + Periode); gesucht ist die Form mit a > 0 und dem kleinsten c > 0." : ""}`,
      [
        wl("Amplitude", d ? `Mittellinie y = ${fmt(d)}; der Graph weicht höchstens ${fmt(a)} davon ab: a = ${fmt(a)}.` : `Der Graph weicht höchstens ${fmt(a)} von der x-Achse ab: a = ${fmt(a)}.`),
        wl("Periode", `Eine Periode ist ${piPlain(period)} lang: b = 2π : ${piPlain(period)} = ${fmt(b)}.`),
        ...(level === 3 ? [wl("Verschiebung", `Der Graph schneidet die Mittellinie steigend bei x = ${piPlain(c)}: c = ${piPlain(c)}.`)] : []),
      ])],
  };
}

// sinparam-skizzieren --------------------------------------------------------

function sinparamSkizzieren(level: Level, rng: Rng): Draft {
  let p: SinP, from: number, to: number, den: number;
  if (level === 1) {
    const a = pick(rng, [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) * (coin(rng, 0.8) ? 1 : -1);
    p = sp(a, 1, 0, 0);
    [from, to, den] = pick(rng, [[0, 12, 4], [-4, 8, 4], [-4, 12, 4], [-8, 8, 4]] as [number, number, number][]);
  } else if (level === 2) {
    const b = pick(rng, [2, 3, 4]);
    const cos = coin(rng, 0.3);
    p = sp(pick(rng, [0.5, 1, 1.5, 2, 2.5, 3]) * (coin(rng, 0.75) ? 1 : -1), b, cos ? -Math.PI / (2 * b) : 0, 0);
    den = b === 3 ? 6 : 8; [from, to] = pick(rng, [[0, 2 * den], [-den, den]] as [number, number][]);
    if (cos) return drawTask(p, from, to, den, fTex(sp(p.a, b, 0, 0, { fn: "cos" })), level);
  } else {
    const b = pick(rng, [0.5, 1, 2]);
    den = b === 0.5 ? 2 : 4;
    const per = (2 * Math.PI) / b;
    const k = randInt(rng, 1, Math.round(per / (Math.PI / den)) - 1);
    const cq = piq(k * (coin(rng) ? 1 : -1), den);
    p = sp(pick(rng, [1, 1.5, 2]), b, piVal(cq), pick(rng, [-1, -0.5, 0.5, 1, 1.5, -1.5]), { cPi: cq });
    from = 0; to = Math.round((2 * per) / (Math.PI / den));
  }
  return drawTask(p, from, to, den, fTex(p), level);
}

function drawTask(p: SinP, from: number, to: number, den: number, tex: string, _level: Level): Draft {
  // Nulldurchgang (steigend) in das Fenster legen
  const q0 = p;
  const per = (2 * Math.PI) / q0.b;
  const pos = q0.a >= 0 ? q0 : { ...q0, a: -q0.a, c: q0.c + per / 2 };
  const xMin = (from * Math.PI) / den;
  const xMax = (to * Math.PI) / den;
  let c = pos.c;
  while (c < xMin - 1e-9) c += per;
  while (c - per >= xMin - 1e-9) c -= per;
  // nicht direkt an den Rand: den steigenden Nulldurchgang nehmen, der am nächsten bei einem Drittel des Fensters liegt
  const target = xMin + (xMax - xMin) / 3;
  const cands: number[] = [];
  for (let x = c; x + per / 4 <= xMax + 1e-9; x += per) cands.push(x);
  if (cands.length) c = cands.reduce((best, x) => (Math.abs(x - target) < Math.abs(best - target) ? x : best), cands[0]);
  const norm: SinP = { ...pos, c, cPi: undefined };
  const yA = Math.abs(p.a);
  const g = piCoord(from, to, den, Math.floor(p.d - yA - 1), Math.ceil(p.d + yA + 1), 0.5, { draw: [drawSin(norm, "f", { snapY: 0.5 })] });
  const H = clean(norm.c + per / 4);
  return {
    steps: [step("Skizziere den Graphen: Zieh H auf einen Hochpunkt und N auf die Mittellinie, eine Viertelperiode links von H.", [{ t: "math", tex }, g],
      `${Math.abs(p.b - 1) < 1e-9 ? "Ohne Zahl vor dem x ist b = 1." : `Lies den Faktor ${fmt(p.b)} vor dem x ab.`} Wie lang ist eine Periode und ihre Viertelperiode${p.a < 0 ? ", und wie wirkt das Minus vor der Funktion" : ""}?`,
      `Mittellinie y = ${fmt(p.d)}, Amplitude ${fmt(yA)}, Periode ${piPlain(piq(Math.round((per / Math.PI) * 12), 12))}; zum Beispiel N bei x = ${piPlain(piq(Math.round((norm.c / Math.PI) * 24), 24))}, H bei x = ${piPlain(piq(Math.round((H / Math.PI) * 24), 24))}.`,
      [
        wl("Mittellinie und Amplitude", `Mittellinie y = ${fmt(p.d)}, Amplitude ${fmt(yA)}: Hochpunkte bei y = ${fmt(p.d + yA)}.`),
        wl("Periode", `Periode 2π : ${fmt(p.b)} = ${piPlain(piq(Math.round((per / Math.PI) * 12), 12))}; eine Viertelperiode ist ${piPlain(piq(Math.round((per / Math.PI) * 48), 48 * 4))}.`),
        wl("Startpunkt", `${p.a < 0 ? "Wegen a < 0 ist die Kurve gespiegelt: Die steigenden Durchgänge durch die Mittellinie liegen um eine halbe Periode versetzt. " : ""}N bei x = ${piPlain(piq(Math.round((norm.c / Math.PI) * 24), 24))}, H eine Viertelperiode weiter.`),
      ])],
  };
}

// sinparam-steckbrief --------------------------------------------------------

function sinparamSteckbrief(level: Level, rng: Rng): Draft {
  const cats = level === 1 ? ["c", pick(rng, ["a", "b", "d"])] : level === 2 ? ["c", ...sample(rng, ["a", "b", "d"], 2)] : ["a", "b", "c", "d"];
  const a = cats.includes("a") ? pick(rng, [2, 3, 0.5, 1.5, 4]) : 1;
  const [b, perText, factorText] = cats.includes("b") ? pick(rng, [[2, "π", "1/2"], [0.5, "4π", "2"], [4, "π/2", "1/4"], [3, "2π/3", "1/3"], [0.25, "8π", "4"]] as [number, string, string][]) : [1, "2π", "1"];
  const cq = piMul(pick(rng, [piq(1, 4), piq(1, 2), piq(1, 3), piq(1, 6), piq(1)]), coin(rng) ? 1 : -1);
  const d = cats.includes("d") ? pick(rng, [1, 2, 0.5, 3]) * (coin(rng) ? 1 : -1) : 0;
  const lines: string[] = [];
  const cAbs = piPlain(piq(Math.abs(cq.n), cq.d));
  for (const k of level === 3 ? cats : shuffle(rng, cats)) {
    if (k === "a") lines.push(level === 3 ? `in y-Richtung mit dem Faktor ${fmt(a)} ${a > 1 ? "gestreckt" : "gestaucht"}` : `Amplitude ${fmt(a)}`);
    if (k === "b") lines.push(level === 3 ? `in x-Richtung mit dem Faktor ${factorText} ${b > 1 ? "gestaucht" : "gestreckt"}` : `Periode ${perText}`);
    if (k === "c") lines.push(level === 3 ? `danach (gegenüber sin(${fracText(b)}x)) um ${cAbs} nach ${cq.n > 0 ? "rechts" : "links"} verschoben` : `um ${cAbs} nach ${cq.n > 0 ? "rechts" : "links"} verschoben`);
    if (k === "d") lines.push(`um ${fmt(Math.abs(d))} nach ${d > 0 ? "oben" : "unten"} verschoben`);
  }
  const bFields = num(clean(b), { mistakes: b !== 1 ? [mk(clean(2 * Math.PI / b / Math.PI), "Das ist die Periode (in Vielfachen von π). Rechne b = 2π : Periode.", undefined, "param.periode-statt-b"), ...(level === 3 ? [mk(clean(1 / b), "Strecken bzw. Stauchen in x-Richtung mit dem Faktor k: b = 1 : k.", undefined, "param.kehrwert")] : [])] : [] });
  const fieldMath = mathOf(["f(x) = ", num(a), " \\cdot \\sin\\left(", bFields, " \\cdot \\left(x - ", ...piPieces(cq), "\\right)\\right) + ", num(d, { mistakes: d ? [mk(-d, "Nach oben: plus, nach unten: minus.", undefined, "param.vorzeichen")] : [] })]);
  return {
    steps: [step("Der Graph von sin(x) wird so verändert. Gib die Gleichung an (was nicht genannt ist, bleibt unverändert).", [text(lines.join("; ") + "."), fieldMath],
      `${cats.includes("b") ? (level === 3 ? `Faktor ${factorText} in x-Richtung: Rechne b = 1 : ${factorText}.` : `Rechne b = 2π : ${perText}.`) : "Ohne Periode bleibt b = 1."} Verschoben wird um ${cAbs} nach ${cq.n > 0 ? "rechts" : "links"}: Welches Vorzeichen bekommt c?`,
      $(`f(x) = ${sinTex(sp(a, b, piVal(cq), d, { cPi: cq }))}`),
      [
        wl("Amplitude a", cats.includes("a") ? `a = ${fmt(a)}` : "nicht genannt: a = 1"),
        wl("Faktor b", cats.includes("b") ? (level === 3 ? `Faktor ${factorText} in x-Richtung ⇒ b = 1 : ${factorText} = ${fracText(b)}` : `Periode ${perText} ⇒ b = 2π : ${perText} = ${fracText(b)}`) : "nicht genannt: b = 1"),
        wl("Verschiebungen", `nach ${cq.n > 0 ? "rechts" : "links"} um ${cAbs} ⇒ c = ${piPlain(cq)}; ${cats.includes("d") ? `d = ${fmt(d)}` : "keine Verschiebung in y-Richtung: d = 0"}`),
      ])],
  };
}

// sinparam-fehler ------------------------------------------------------------

function sinparamFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["Leon", "Maja", "Finn", "Paula", "Mats", "Aylin", "Anton", "Frieda"]);
  const correct = coin(rng, 0.45);
  const judge = (why: string) => fixedChoice(["Das stimmt.", "Das stimmt nicht."], correct ? 0 : 1, correct ? [undefined, "Prüfe noch einmal genau – das passt."] : [why, undefined]);
  if (level === 1) {
    const a = pick(rng, [0.5, 1, 1.5, 2, 2.5]), b = pick(rng, [1, 2, 3]), d = pick(rng, [0, 0, 1, -1]);
    const claimA = correct ? a : 2 * a;
    const p = sp(a, b, 0, d);
    const why = "Der Abstand von Hochpunkt zu Tiefpunkt ist doppelt so groß wie die Amplitude.";
    const shown = sp(claimA, b, 0, d);
    return {
      steps: [
        step(`${name} gibt zum Graphen die Gleichung an. Stimmt sie?`, [piCoord(0, 8, 2, Math.floor(d - 2 * a - 0.5), Math.ceil(d + 2 * a + 0.5), 0.5, { graphs: [{ fn: sinFn(p), label: "f" }] }), { t: "math", tex: fTex(shown) }, judge(why)],
          `Miss vom höchsten Punkt des Graphen bis zur Mittellinie: Passt dieser Abstand zum Faktor ${fmt(claimA)}?`, correct ? "Die Gleichung stimmt." : `Falsch: ${why}`,
          [wl("Graph", `Höchster Wert ${fmt(d + a)}, Mittellinie ${fmt(d)}: Amplitude ${fmt(a)}.`), wl("Gleichung", `Die Gleichung hat a = ${fmt(claimA)}.`)]),
        step("Gib den richtigen Faktor a an.", [mathOf(["f(x) = ", num(a, { mistakes: correct ? [] : [mk(2 * a, "Das ist der Wert aus der Gleichung – genau der ist falsch.", why, "amplitude.doppelt")] }), ` \\cdot ${sinTex(sp(1, b, 0, d))}`])],
          `Miss vom Hochpunkt bis zur Mittellinie bei y = ${fmt(d)}.`, `a = ${fmt(a)}`, [wl("Amplitude", `a = ${fmt(d + a)} − ${fmt(d)} = ${fmt(a)}`), wl("Gleichung", `f(x) = ${fmt(a)} · …`)]),
      ],
    };
  }
  if (level === 2) {
    const a2 = pick(rng, [1, 1, 2, 1.5]), d2 = pick(rng, [0, 0, 1, -1]);
    const pre = a2 === 1 ? "" : `${numTex(a2)} \\cdot `;
    const post = d2 === 0 ? "" : ` ${d2 > 0 ? "+" : "-"} ${numTex(Math.abs(d2))}`;
    const yWin = { yMin: Math.floor(d2 - a2 - 0.5), yMax: Math.ceil(d2 + a2 + 0.5), yStep: 0.5, yLabelEvery: 1 };
    if (coin(rng)) {
      // Zahlen-Achse: richtiges b enthält π; falsche Varianten mit und ohne π
      const pVal = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
      const bq = piq(2, pVal);
      const wrongKind = pick(rng, ["p", "pi-p"]);
      const bClaim = correct ? `${piTex(bq)}\\,x` : wrongKind === "p" ? `${pVal}x` : `${piTex(piq(1, pVal))}\\,x`;
      const why = wrongKind === "p" ? `Die Periode ist ${pVal}, aber b ist nicht die Periode: b = 2π : ${pVal}.` : `b = 2π : ${pVal}, nicht π : ${pVal} – mit π : ${pVal} wäre die Periode doppelt so lang.`;
      return {
        steps: [
          step(`${name} gibt zum Graphen die Gleichung f(x) = ${$(`${pre}\\sin\\left(${bClaim}\\right)${post}`)} an. Stimmt sie?`, [{ t: "coord", xMin: 0, xMax: 2 * pVal, xStep: pVal > 8 ? 1 : 0.5, xLabelEvery: pVal > 8 ? 2 : 1, ...yWin, graphs: [{ fn: sinFn(sp(a2, piVal(bq), 0, d2)), label: "f" }] }, judge(why)],
            `Vergleiche die Periode im Graphen mit dem Faktor $${bClaim}$ in der Gleichung.`, correct ? "Die Gleichung stimmt." : `Falsch: ${why}`,
            [wl("Periode", `Abgelesen: p = ${pVal}.`), wl("b", `b = 2π : ${pVal} = ${piPlain(bq)}.`)]),
          { ...step("Gib den richtigen Faktor b als Vielfaches von π an.", [piField("b", bq)],
            wrongKind === "p" ? `Die abgelesene Periode ist ${pVal}. Wie oft passt sie in 2π?` : "b ist nicht π : Periode: Teile 2π durch die Periode.", `b = 2π : ${pVal} = ${piPlain(bq)}`, [wl("Formel", "p = 2π : b ⇒ b = 2π : p"), wl("Einsetzen", `b = 2π : ${pVal} = ${piPlain(bq)}`)]), showIf: { step: 0, equals: [1] } },
        ],
      };
    }
    // π-Achse: richtiges b ohne π; falsche Varianten mit π (Periode eingesetzt) oder Kehrwert
    const [bTrue, perQ] = pick(rng, [[2, piq(1)], [4, piq(1, 2)], [0.5, piq(4)], [3, piq(2, 3)], [1.5, piq(4, 3)]] as [number, PiQ][]);
    const wrongKind = pick(rng, ["per", "inv"]);
    const bClaimNum = wrongKind === "inv" ? clean(1 / bTrue) : 0;
    const bClaim = correct ? `${bTexOf(bTrue)}x` : wrongKind === "per" ? `${piTex(perQ)}\\,x` : `${bTexOf(bClaimNum)}x`;
    const why = wrongKind === "per" ? `Die Periode ist ${piPlain(perQ)}, aber b ist nicht die Periode: b = 2π : ${piPlain(perQ)} = ${fracText(bTrue)}.` : `b = 2π : Periode = ${fracText(bTrue)}, nicht Periode : 2π.`;
    const den = perQ.d === 3 ? 3 : perQ.d === 2 ? 2 : 2;
    const to = Math.min(16, Math.max(4 * den, Math.round((2 * piVal(perQ) / Math.PI) * den)));
    return {
      steps: [
        step(`${name} gibt zum Graphen die Gleichung f(x) = ${$(`${pre}\\sin\\left(${bClaim}\\right)${post}`)} an. Stimmt sie?`, [piCoord(0, to, den, yWin.yMin, yWin.yMax, 0.5, { graphs: [{ fn: sinFn(sp(a2, bTrue, 0, d2)), label: "f" }] }), judge(why)],
          "Lies die Periode im Graphen ab. Was ergibt 2π : p?", correct ? "Die Gleichung stimmt." : `Falsch: ${why}`,
          [wl("Periode", `Abgelesen: p = ${piPlain(perQ)}.`), wl("b", `b = 2π : ${piPlain(perQ)} = ${fracText(bTrue)}.`)]),
        { ...step("Gib den richtigen Faktor b an.", [text("b = ", num(bTrue, { mistakes: [mk(clean(piVal(perQ) / Math.PI), "Das ist die Periode (ohne π). b = 2π : Periode.", undefined, "param.periode-statt-b"), mk(clean(1 / bTrue), "Umgekehrt: b = 2π : Periode.", undefined, "param.kehrwert")].filter((m) => [1, 2, 4, 5, 8, 10].includes(fracOf(m.value)[1])) }))],
          wrongKind === "per" ? `Die abgelesene Periode ist ${piPlain(perQ)}. Wie oft passt sie in 2π?` : "b ist nicht der Kehrwert: Teile 2π durch die Periode.", `b = 2π : ${piPlain(perQ)} = ${fracText(bTrue)}`, [wl("Formel", "p = 2π : b ⇒ b = 2π : p"), wl("Einsetzen", `b = 2π : ${piPlain(perQ)} = ${fracText(bTrue)}`)]), showIf: { step: 0, equals: [1] } },
      ],
    };
  }
  const b = pick(rng, [2, 3, 4]);
  const k = pick(rng, [piq(1, 2), piq(1), piq(1, 3), piq(3, 2)]);
  const sign = coin(rng) ? 1 : -1;
  const cTrue = piq(k.n * sign, k.d * b);
  const claimAmt = correct ? piq(Math.abs(cTrue.n), cTrue.d) : k;
  const dir = sign > 0 ? "rechts" : "links";
  const why = `Klammere ${b} aus: ${b}x ${sign > 0 ? "−" : "+"} ${piPlain(k)} = ${b}(x ${sign > 0 ? "−" : "+"} ${piPlain(piq(Math.abs(cTrue.n), cTrue.d))}).`;
  return {
    steps: [
      step(`${name} behauptet: „Der Graph von f ist gegenüber dem Graphen von sin(${b}x) um ${piPlain(claimAmt)} nach ${dir} verschoben.“ Stimmt das?`, [{ t: "math", tex: `f(x) = \\sin\\left(${b}x ${sign > 0 ? "-" : "+"} ${piTex(k)}\\right)` }, judge(why)],
        `Klammere den Faktor ${b} vor dem x aus. Welche Verschiebung bleibt im Argument?`, correct ? "Das stimmt." : `Falsch: ${why}`,
        [wl("Ausklammern", why), wl("Vergleich", `Verschiebung ${piPlain(piq(Math.abs(cTrue.n), cTrue.d))} nach ${dir}.`)]),
      step("Gib die richtige Verschiebung an.", [mathOf(["\\text{um }", ...piPieces(piq(Math.abs(cTrue.n), cTrue.d))]), text("nach ", sel(["links", "rechts"], sign > 0 ? 1 : 0, [{ option: sign > 0 ? 0 : 1, message: "sin(b(x − c)) mit positivem c: nach rechts." }]))],
        `Teile die Verschiebung im Argument durch den Faktor ${b}. ${PI_HINT}`, `${piPlain(k)} : ${b} = ${piPlain(piq(Math.abs(cTrue.n), cTrue.d))} nach ${dir}`,
        [wl("Teilen", `${piPlain(k)} : ${b} = ${piPlain(piq(Math.abs(cTrue.n), cTrue.d))}`), wl("Richtung", `${sign > 0 ? "Minus im Argument: nach rechts" : "Plus im Argument: nach links"}`)]),
    ],
  };
}

// ===========================================================================
// 6.5 Periodische Vorgänge modellieren

const MONTH_LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const PI6 = "\\frac{\\pi}{6}";

interface Model { key: string; intro: string; a: number; d: number; c: number; p: number; unit: string; tUnit: string; yName: string }

function monthModel(rng: Rng): Model {
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const a = pick(rng, [8, 8.5, 9, 9.5]), d = pick(rng, [9, 9.5, 10]), minM = pick(rng, [1, 1, 2]);
    const city = pick(rng, ["Hannover", "Braunschweig", "Bremen", "Göttingen", "Oldenburg", "Lüneburg"]);
    return { key: "lufttemperatur", intro: `Durchschnittstemperaturen in ${city} (t = 1 für Januar)`, a, d, c: minM + 3, p: 12, unit: "°C", tUnit: "Monat", yName: "T" };
  }
  if (kind === 1) {
    const a = pick(rng, [4.5, 4.75, 5]), d = pick(rng, [12, 12.5]), maxM = 6;
    const city = pick(rng, ["Hamburg", "Bremen", "Kiel", "Cuxhaven", "Emden"]);
    return { key: "tageslaenge", intro: `Tageslänge in Stunden in ${city}, jeweils Mitte des Monats (t = 1 für Januar)`, a, d, c: maxM - 3, p: 12, unit: "h", tUnit: "Monat", yName: "L" };
  }
  const d = pick(rng, [10, 11, 12]), a = pick(rng, d === 10 ? [6, 7] : [5, 6, 7]), minM = pick(rng, [2, 3]);
  const place = pick(rng, ["Cuxhaven", "Norderney", "Borkum", "Juist", "Wangerooge"]);
  return { key: "wassertemperatur", intro: `Wassertemperatur der Nordsee vor ${place} (t = 1 für Januar)`, a, d, c: minM + 3, p: 12, unit: "°C", tUnit: "Monat", yName: "W" };
}
const modelAt = (m: Model, t: number) => m.a * Math.sin(((2 * Math.PI) / m.p) * (t - m.c)) + m.d;
const monthTable = (m: Model, months: number[], cell: (t: number) => Inline[]): Content =>
  tbl([["Monat t"], ...months.map((t) => [String(t)] as Inline[])], [[[`${m.yName} in ${m.unit}`], ...months.map(cell)]]);

// sinmodell-parameter --------------------------------------------------------

function sinmodellParameter(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const tide = coin(rng);
    if (tide) {
      const hi = randInt(rng, 30, 45) / 10, lo = randInt(rng, 3, 12) / 10;
      const h = randInt(rng, 1, 5), mm = pick(rng, [0, 12, 24, 36, 48]);
      const [halfMin, halfText, halfDec] = pick(rng, [[372, "6 h 12 min", "6,2"], [375, "6 h 15 min", "6,25"], [366, "6 h 6 min", "6,1"], [378, "6 h 18 min", "6,3"]] as [number, string, string][]);
      const t2 = h * 60 + mm + halfMin;
      const per = (2 * halfMin) / 60;
      const perT = fmt(clean(per));
      const time = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")} Uhr`;
      const a = clean((hi - lo) / 2), d = clean((hi + lo) / 2);
      return {
        context: "tide",
        intro: [text(`In einem Hafen ist Hochwasser um ${time(h * 60 + mm)} mit ${fmt(hi)} m, das nächste Niedrigwasser um ${time(t2)} mit ${fmt(lo)} m. Der Wasserstand soll mit h(t) = a · sin(b · (t − c)) + d beschrieben werden (t in Stunden).`)],
        steps: [{ ...step("Bestimme a, d und b (b auf Hundertstel gerundet).", [text("a = ", num(a, { mistakes: [mk(clean(hi - lo), "Die Amplitude ist die Hälfte des Unterschieds.", undefined, "amplitude.doppelt")] }), " m     d = ", num(d, { mistakes: [mk(a, "d ist der Mittelwert aus Hoch- und Niedrigwasser.", undefined, "param.a-d")] }), " m     b ≈ ", roundGap((2 * Math.PI) / per, 2, [mk(per, "Das ist die Periode. b = 2π : Periode.", undefined, "param.periode-statt-b"), mk((2 * Math.PI) / (per / 2), "Von Hoch- zu Niedrigwasser ist nur eine halbe Periode.", undefined, "periode.halbe")]))],
          `Von Hochwasser um ${time(h * 60 + mm)} bis Niedrigwasser um ${time(t2)} ist es eine halbe Periode.`,
          `a = (${fmt(hi)} − ${fmt(lo)}) : 2 = ${fmt(a)}; d = (${fmt(hi)} + ${fmt(lo)}) : 2 = ${fmt(d)}; Periode 2 · ${halfDec} h = ${perT} h, b = 2π : ${perT} ≈ ${fixed((2 * Math.PI) / per, 2)}`,
          [wl("Amplitude", `a = (${fmt(hi)} − ${fmt(lo)}) : 2 = ${fmt(a)} m`), wl("Mittellinie", `d = (${fmt(hi)} + ${fmt(lo)}) : 2 = ${fmt(d)} m`), wl("Periode", `Hoch- bis Niedrigwasser: ${halfText} = ${halfDec} h, das ist eine halbe Periode: p = ${perT} h.`), wl("b", `b = 2π : ${perT} ≈ ${fixed((2 * Math.PI) / per, 2)}`)]), hintRetry: `Rechne ${fmt(hi)} − ${fmt(lo)} = ${fmt(clean(hi - lo))}. Wie groß ist die Amplitude?` }],
      };
    }
    const tMax = pick(rng, [14, 15, 16]), hi = randInt(rng, 22, 32), lo = hi - randInt(rng, 8, 14);
    const a = clean((hi - lo) / 2), d = clean((hi + lo) / 2);
    return {
      context: "tagestemperatur",
      intro: [text(`An einem Sommertag ist es um ${tMax} Uhr mit ${hi} °C am wärmsten und um ${tMax - 12} Uhr mit ${lo} °C am kühlsten. Der Verlauf wiederholt sich täglich und soll mit T(t) = a · sin(b · (t − c)) + d beschrieben werden (t in Stunden).`)],
      steps: [{ ...step("Bestimme a, d und b (b auf Hundertstel gerundet).", [text("a = ", num(a, { mistakes: [mk(hi - lo, "Die Amplitude ist die Hälfte des Unterschieds.", undefined, "amplitude.doppelt")] }), " °C     d = ", num(d, { mistakes: [mk(a, "d ist der Mittelwert aus größtem und kleinstem Wert.", undefined, "param.a-d")] }), " °C     b ≈ ", roundGap(Math.PI / 12, 2, [mk(24, "Das ist die Periode. b = 2π : Periode.", undefined, "param.periode-statt-b"), mk(Math.PI / 6, "Die Periode ist ein ganzer Tag, nicht 12 Stunden.", undefined, "periode.halbe")]))],
        `Die Periode ist 24 h. a und d bekommst du aus ${hi} und ${lo} °C.`,
        `a = (${hi} − ${lo}) : 2 = ${fmt(a)}; d = (${hi} + ${lo}) : 2 = ${fmt(d)}; b = 2π : 24 ≈ 0,26`,
        [wl("Amplitude", `a = (${hi} − ${lo}) : 2 = ${fmt(a)}`), wl("Mittellinie", `d = (${hi} + ${lo}) : 2 = ${fmt(d)}`), wl("b", "Periode 24 h: b = 2π : 24 = π/12 ≈ 0,26")]), hintRetry: `Rechne ${fmt(hi)} − ${fmt(lo)} = ${fmt(clean(hi - lo))}. Wie groß ist die Amplitude?` }],
    };
  }
  const m = monthModel(rng);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const vals = months.map((t) => roundTo(modelAt(m, t), 1));
  const hiT = months[vals.indexOf(Math.max(...vals))], loT = months[vals.indexOf(Math.min(...vals))];
  const hiV = Math.max(...vals), loV = Math.min(...vals);
  const missing = level === 3 ? [hiT, loT] : [];
  const table = monthTable(m, months, (t) => [missing.includes(t) ? "–" : fmt(vals[t - 1])]);
  const tolA = level === 3 ? Math.max(0.5, roundTo(0.07 * m.a, 1)) : 0;
  const neighA = roundTo((vals[(hiT + 10) % 12] - vals[(loT + 10) % 12]) / 2, 1);
  // Stufe 1: Werte so nennen, wie sie in der Tabelle stehen (gerundet); Stufe 3: geschätzte Extremwerte
  const shownHi = level === 3 ? m.d + m.a : hiV, shownLo = level === 3 ? m.d - m.a : loV;
  const aEq = Math.abs((shownHi - shownLo) / 2 - m.a) < 1e-9 ? "=" : "≈", dEq = Math.abs((shownHi + shownLo) / 2 - m.d) < 1e-9 ? "=" : "≈";
  const aGap = level === 3 ? readGap(m.a, tolA, [mk(2 * m.a, "Die Amplitude ist die Hälfte des Unterschieds.", undefined, "amplitude.doppelt"), mk(neighA, "Du hast mit den Nachbarwerten gerechnet. Der fehlende größte Wert liegt über ihnen, der kleinste darunter.", undefined, "schaetzen.nachbar")]) : num(m.a, { mistakes: [mk(2 * m.a, "Die Amplitude ist die Hälfte des Unterschieds von größtem und kleinstem Wert.", undefined, "amplitude.doppelt"), mk(m.a + m.d, "Das ist der größte Wert, nicht die Amplitude.", undefined, "amplitude.von-null")] });
  const dGap = level === 3 ? readGap(m.d, 0.5, [mk(m.a, "d ist der Mittelwert aus größtem und kleinstem Wert.", undefined, "param.a-d")]) : readGap(m.d, 0.1, [mk(m.a, "d ist der Mittelwert, nicht die Amplitude.", undefined, "param.a-d")]);
  return {
    context: "monat: " + m.key,
    intro: [text(m.intro + (level === 3 ? ". Zwei Messwerte fehlen." : ".")), table],
    steps: [{ ...step(`Die Werte sollen mit ${m.yName}(t) = a · sin(b · (t − c)) + d beschrieben werden. Bestimme a, b und d${level === 3 ? " (a und d geschätzt)" : ""}.`, [text("a = ", aGap, "     d = ", dGap), piField("b", piq(1, 6))],
      level === 3 ? `Die fehlenden Werte liegen bei Monat ${hiT} und Monat ${loT}. Schätze sie aus den beiden Nachbarmonaten.` : `Der größte Wert ist ${fmt(hiV)}, der kleinste ${fmt(loV)}. Wie kommst du damit auf a und d, und wie viele Monate hat eine Periode?`,
      `größter Wert ${level === 3 ? "etwa " : ""}${fmt(shownHi)}, kleinster ${level === 3 ? "etwa " : ""}${fmt(shownLo)}: a ${aEq} ${fmt(m.a)}, d ${dEq} ${fmt(m.d)}; Periode 12 Monate: b = 2π : 12 = π/6`,
      [
        ...(level === 3 ? [wl("Schätzen", `Die Nachbarwerte von Monat ${hiT} sind gleich groß (${fmt(vals[(hiT + 10) % 12])}), der fehlende Wert liegt etwas darüber: etwa ${fmt(m.d + m.a)}. Ebenso unten: etwa ${fmt(m.d - m.a)}.`)] : []),
        wl("Amplitude", `a = (${fmt(shownHi)} − ${fmt(shownLo)}) : 2 ${aEq} ${fmt(m.a)}`),
        wl("Mittellinie", `d = (${fmt(shownHi)} + ${fmt(shownLo)}) : 2 ${dEq} ${fmt(m.d)}`),
        wl("b", `Periode 12 Monate: b = 2π : 12 = π/6`),
      ]), hintRetry: level === 3 ? `Die Nachbarmonate von Monat ${hiT} liegen beide bei ${fmt(vals[(hiT + 10) % 12])}. Um wie viel höher schätzt du den fehlenden Wert?` : `Rechne ${fmt(hiV)} − ${fmt(loV)} = ${fmt(clean(hiV - loV))}. Wie groß ist die Amplitude?` }],
  };
}

// sinmodell-verschiebung -----------------------------------------------------

function sinmodellVerschiebung(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const hh = randInt(rng, 5, 14), mm = pick(rng, [5, 10, 20, 25, 35, 40, 50, 55]);
    const tH = hh + mm / 60;
    const hi = randInt(rng, 30, 42) / 10, lo = randInt(rng, 4, 12) / 10;
    const a = clean((hi - lo) / 2), d = clean((hi + lo) / 2);
    const c = tH - 3.1;
    return {
      context: "tide-uhrzeit",
      intro: [text(`In einem Hafen ist Hochwasser um ${hh}:${String(mm).padStart(2, "0")} Uhr mit ${fmt(hi)} m, Niedrigwasser mit ${fmt(lo)} m. Die Periode beträgt 12,4 Stunden. Der Wasserstand soll mit h(t) = a · sin(b · (t − c)) + d beschrieben werden (t in Stunden nach Mitternacht).`)],
      steps: [
        step("Rechne die Uhrzeit des Hochwassers in Stunden nach Mitternacht um (auf Hundertstel gerundet).", [text("t ≈ ", roundGap(tH, 2, [mk(hh + mm / 100, "Eine Stunde hat 60 Minuten, nicht 100.", "Die Minuten musst du durch 60 teilen, nicht einfach hinter das Komma schreiben.", "zeit.dezimal")], { unit: "h" }))],
          "Wie viele Stunden sind die Minuten? Teile durch 60.",
          `${hh} h + ${mm} : 60 h ≈ ${fixed(tH, 2)} h`,
          [wl("Minuten umrechnen", `${mm} min = ${mm} : 60 h ≈ ${fixed(mm / 60, 4)} h`), wl("Addieren", `${hh} + ${fixed(mm / 60, 4)} ≈ ${fixed(tH, 2)}`)]),
        { ...step("Die Mittellinie wird eine Viertelperiode vor dem Hochwasser steigend geschnitten. Bestimme die Parameter (b und c auf Hundertstel gerundet).", [text("a = ", num(a, { mistakes: [mk(clean(hi - lo), "Die Amplitude ist die Hälfte des Unterschieds.", undefined, "amplitude.doppelt")] }), "     b ≈ ", roundGap((2 * Math.PI) / 12.4, 2, [mk(12.4, "Das ist die Periode. b = 2π : Periode.", undefined, "param.periode-statt-b")]), "     c ≈ ", roundGap(c, 2, [mk(tH, "Beim Hochwasser ist der Graph ganz oben – c gehört zum steigenden Schnitt mit der Mittellinie.", undefined, "sin.c-hochpunkt"), mk(tH - 6.2, "Eine Viertelperiode ist 12,4 : 4 = 3,1 Stunden.", undefined, "sin.c-halbe"), mk(tH - 3.1 + 12.4, "Das ist ein späterer steigender Schnitt – gesucht ist der vor dem Hochwasser.", undefined, "sin.c-periode")]), "     d = ", num(d))],
          "Viertelperiode = 12,4 h : 4. Rechne sie von der Hochwasserzeit ab.",
          `a = ${fmt(a)}, b = 2π : 12,4 ≈ 0,51, c ≈ ${fixed(tH, 2)} − 3,1 = ${fixed(c, 2)}, d = ${fmt(d)}`,
          [wl("a und d", `a = (${fmt(hi)} − ${fmt(lo)}) : 2 = ${fmt(a)}, d = (${fmt(hi)} + ${fmt(lo)}) : 2 = ${fmt(d)}`), wl("b", "b = 2π : 12,4 ≈ 0,51"), wl("c", `Viertelperiode 3,1 h: c ≈ ${fixed(tH, 2)} − 3,1 = ${fixed(c, 2)}`)]), hintRetry: `Rechne ${fmt(hi)} − ${fmt(lo)} = ${fmt(clean(hi - lo))}. Was ist die Hälfte davon?` },
      ],
    };
  }
  let m: Model, xMax: number, xStep: number, ctx: string, introText: string;
  if (level === 1) {
    const p = pick(rng, [4, 6, 8, 12]), a = pick(rng, [1, 1.5, 2, 3]), d = pick(rng, [0, 1, 2, 3]);
    m = { key: "min0", intro: "", a, d, c: p / 4, p, unit: "", tUnit: "x", yName: "f" };
    xMax = p * 2; xStep = p >= 12 ? 1 : 0.5; ctx = "abstrakt"; introText = "Der Graph hat bei x = 0 einen Tiefpunkt. Die gestrichelte Linie ist die Mittellinie.";
  } else {
    const daily = coin(rng);
    if (daily) {
      const minH = pick(rng, [2, 3, 4, 5, 6]), a = pick(rng, [3, 4, 5, 6]), d = pick(rng, [13, 14, 16, 18]);
      m = { key: "tag", intro: "", a, d, c: minH + 6, p: 24, unit: "°C", tUnit: "Uhrzeit in h", yName: "T" };
      xMax = 24; xStep = 1; ctx = "tagestemperatur"; introText = `Temperatur an einem Sommertag: am kühlsten um ${minH} Uhr.`;
    } else {
      const minM = pick(rng, [1, 2]), a = pick(rng, [6, 7, 8, 9]), d = pick(rng, [8, 9, 10, 11]);
      m = { key: "monat", intro: "", a, d, c: minM + 3, p: 12, unit: "°C", tUnit: "Monat", yName: "T" };
      xMax = 13; xStep = 1; ctx = "monatstemperatur"; introText = `Durchschnittstemperatur einer Stadt, t = 1 für Januar: am kältesten im ${MONTH_LONG[minM - 1]}.`;
    }
  }
  const yMin = Math.floor(m.d - m.a - 1), yMax = Math.ceil(m.d + m.a + 1);
  const g: Coord = { t: "coord", xMin: 0, xMax, xStep, xLabelEvery: xStep * (xMax > 16 ? 2 : 1), yMin, yMax, yStep: yMax - yMin > 20 ? 2 : yMax - yMin > 10 ? 1 : 0.5, yLabelEvery: yMax - yMin > 20 ? 4 : yMax - yMin > 10 ? 2 : 1, xLabel: level === 1 ? "x" : m.tUnit, yLabel: level === 1 ? "y" : `${m.yName} in ${m.unit}`, graphs: [{ fn: sinFn(sp(m.a, (2 * Math.PI) / m.p, m.c, m.d)) }], hlines: [{ y: m.d }] };
  const bq = piq(2, m.p);
  return {
    context: "verschiebung: " + ctx,
    intro: [text(introText)],
    steps: [
      step("Lies die Stelle ab, an der der Graph die Mittellinie zum ersten Mal steigend schneidet.", [g, text("c = ", readGap(m.c, 0.25, [mk(m.c - m.p / 4, "Das ist der Tiefpunkt – gesucht ist der Schnitt mit der Mittellinie.", undefined, "sin.c-tiefpunkt"), mk(m.c + m.p / 2, "Dort fällt der Graph – gesucht ist der steigende Schnitt.", undefined, "sin.c-fallend"), mk(m.c + m.p, "Das ist ein späterer steigender Schnitt – gesucht ist der erste.", undefined, "sin.c-periode")]))],
        `Die Periode ist ${fmt(m.p)}. Eine Viertelperiode nach dem Tiefpunkt schneidet der steigende Graph die Mittellinie.`,
        `Tiefpunkt bei ${fmt(m.c - m.p / 4)}, eine Viertelperiode (${fmt(m.p / 4)}) später steigend durch die Mittellinie: c = ${fmt(m.c)}.`,
        [wl("Tiefpunkt", `Der Tiefpunkt liegt bei ${fmt(m.c - m.p / 4)}.`), wl("Viertelperiode", `Periode ${fmt(m.p)}, Viertelperiode ${fmt(m.p / 4)}: c = ${fmt(m.c - m.p / 4)} + ${fmt(m.p / 4)} = ${fmt(m.c)}.`)]),
      step("Gib die vollständige Gleichung an (mit a > 0 und dem c aus dem ersten Schritt).", [mathOf([`${m.yName}(${level === 1 ? "x" : "t"}) = `, num(m.a, { mistakes: [mk(2 * m.a, "Die Amplitude ist die Hälfte des Unterschieds.", undefined, "amplitude.doppelt"), mk(-m.a, "Gefordert ist a > 0 – mit dem c aus dem ersten Schritt steigt der Graph dort.", undefined, "param.vorzeichen")] }), " \\cdot \\sin\\left(", ...piPieces(bq), `\\left(${level === 1 ? "x" : "t"} - `, readGap(m.c, 0.25), "\\right)\\right) + ", num(m.d)])],
        `Lies am Graphen den größten und den kleinsten Wert ab. Aus der Periode ${fmt(m.p)} folgt b = 2π : ${fmt(m.p)}.`,
        `${m.yName}(${level === 1 ? "x" : "t"}) = ${fmt(m.a)} · sin(${piPlain(bq)} · (${level === 1 ? "x" : "t"} − ${fmt(m.c)})) + ${fmt(m.d)}`,
        [wl("a und d", `größter Wert ${fmt(m.d + m.a)}, kleinster ${fmt(m.d - m.a)}: a = ${fmt(m.a)}, d = ${fmt(m.d)}`), wl("b", `Periode ${fmt(m.p)}: b = 2π : ${fmt(m.p)} = ${piPlain(bq)}`), wl("c", `c = ${fmt(m.c)}`)]),
    ],
  };
}

// sinmodell-auswerten --------------------------------------------------------

function sinmodellAuswerten(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const b = 0.507, p = (2 * Math.PI) / b;
    const a = randInt(rng, 12, 20) / 10, d = randInt(rng, 20, 30) / 10, c = randInt(rng, 5, 60) / 10;
    const nextAfter = (x0: number, t0: number) => { let x = x0; while (x > t0) x -= p; while (x <= t0) x += p; return x; };
    const t0 = retry(() => { const t = randInt(rng, 5, 16); return nextAfter(c + p / 4, t) < 23.9 && nextAfter(c + (3 * p) / 4, t) < 23.9 ? t : null; });
    const tHigh = nextAfter(c + p / 4, t0), tLow = nextAfter(c + (3 * p) / 4, t0);
    return {
      context: "tide-auswerten",
      intro: [text("Der Wasserstand in einem Hafen wird beschrieben durch (t in Stunden nach Mitternacht, h in m):"), { t: "math", tex: `h(t) = ${texNum(a)} \\cdot \\sin\\left(0{,}507 \\cdot (t - ${texNum(c)})\\right) + ${texNum(d)}` }],
      steps: [step(`Es ist ${t0} Uhr. Wann sind das nächste Hochwasser und das nächste Niedrigwasser? Gib die Zeit in Stunden nach Mitternacht an (auf Zehntel gerundet).`, [text("nächstes Hochwasser: t ≈ ", roundGap(tHigh, 1, [mk(tHigh - p, "Dieses Hochwasser war schon vor " + t0 + " Uhr.", undefined, "zeit.vorher"), mk(c, "Bei t = c schneidet der Graph die Mittellinie – der Hochpunkt kommt eine Viertelperiode später.", undefined, "sin.hochpunkt")], { unit: "h" })), text("nächstes Niedrigwasser: t ≈ ", roundGap(tLow, 1, [mk(tLow - p, "Dieses Niedrigwasser war schon vor " + t0 + " Uhr.", undefined, "zeit.vorher")], { unit: "h" }))],
        `Hochwasser: eine Viertelperiode nach c = ${fmt(c)}. Wie viel später kommt das Niedrigwasser, und welches liegt zuerst nach ${t0} Uhr?`,
        `Periode ≈ ${fixed(p, 2)} h; Hochwasser bei c + p/4 ≈ ${fixed(c + p / 4, 2)} (+ Perioden) → ${fixed(tHigh, 1)}; Niedrigwasser bei c + 3p/4 ≈ ${fixed(c + (3 * p) / 4, 2)} (+ Perioden) → ${fixed(tLow, 1)}`,
        [
          wl("Periode", `p = 2π : 0,507 ≈ ${fixed(p, 2)} h`),
          wl("Ein Hochwasser", `Hochpunkt eine Viertelperiode nach c: ${fmt(c)} + ${fixed(p / 4, 2)} ≈ ${fixed(c + p / 4, 2)} h`),
          wl("Nach " + t0 + " Uhr", `Hochwasser: ${fixed(tHigh, 1)} h; Niedrigwasser (eine halbe Periode vom Hochwasser entfernt): ${fixed(tLow, 1)} h`),
        ])],
    };
  }
  const m = monthModel(rng);
  const tex = `${m.yName}(t) = ${texNum(m.a)} \\cdot \\sin\\left(${PI6} \\cdot (t - ${m.c})\\right) + ${texNum(m.d)}`;
  const intro: Content[] = [text(m.intro + ":"), { t: "math", tex }];
  const val = (t: number) => modelAt(m, t);
  const degMist = (t: number) => mk(roundTo(m.a * Math.sin(((Math.PI / 6) * (t - m.c) * Math.PI) / 180) + m.d, 1), "Steht der Taschenrechner auf Grad? Hier muss er auf Bogenmaß (RAD) stehen.", "Das Argument π/6 · (t − c) ist ein Bogenmaß.", "tr.modus");
  const earlyMist = (t: number): Mistake => ({ ...mk(roundTo(m.a * roundTo(Math.sin((Math.PI / 6) * (t - m.c)), 2) + m.d, 1), "Runde erst am Ende – mit dem gerundeten Sinuswert wird das Ergebnis ungenau.", undefined, "rund.zwischen"), remark: true });
  if (level === 1) {
    const t = retry(() => { const x = randInt(rng, 1, 12); return Math.abs(Math.sin((Math.PI / 6) * (x - m.c))) % 1 > 0.01 && Math.abs(Math.abs(Math.sin((Math.PI / 6) * (x - m.c))) - 1) > 0.01 ? x : null; });
    return {
      context: "auswerten: " + m.key,
      intro,
      steps: [step(`Berechne den Modellwert für ${MONTH_LONG[t - 1]} (t = ${t}), auf Zehntel gerundet.`, [text(`${m.yName}(${t}) ≈ `, roundGap(val(t), 1, [degMist(t), earlyMist(t)], { unit: m.unit }))],
        `Setze t = ${t} in π/6 · (t − ${m.c}) ein und rechne im Bogenmaß (RAD).`,
        `${m.yName}(${t}) = ${fmt(m.a)} · sin(π/6 · (${t} − ${m.c})) + ${fmt(m.d)} ≈ ${fixed(val(t), 1)} ${m.unit}`,
        [wl("Einsetzen", `${m.yName}(${t}) = ${fmt(m.a)} · sin(π/6 · (${t} − ${m.c})) + ${fmt(m.d)}`), wl("Rechnen (RAD)", `sin(π/6 · (${t} − ${m.c})) ≈ ${fixed(Math.sin((Math.PI / 6) * (t - m.c)), 4)}; Ergebnis ≈ ${fixed(val(t), 1)}`)])],
    };
  }
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  // Lücken paarweise (Spiegelpaare um den Hochpunkt), damit kein Wert aus der Symmetrie in der Tabelle abzulesen ist
  const mirror = (t: number) => ((((2 * (m.c + 3) - t) % 12) + 12) % 12) || 12;
  const inner = months.filter((t) => Math.abs(Math.abs(Math.sin((Math.PI / 6) * (t - m.c))) - 1) > 0.01 && Math.abs(Math.sin((Math.PI / 6) * (t - m.c))) > 0.01);
  const pairs = inner.filter((t) => t < mirror(t)).map((t) => [t, mirror(t)]);
  const gaps = sample(rng, pairs, 2).flat().sort((x, y) => x - y);
  return {
    context: "auswerten: " + m.key,
    intro,
    steps: [{ ...step("Berechne die fehlenden Modellwerte (auf Zehntel gerundet).", [monthTable(m, months, (t) => (gaps.includes(t) ? [roundGap(val(t), 1, [degMist(t), earlyMist(t)])] : [fixed(val(t), 1)]))],
      `Setze die Monate ${gaps.join(", ")} ein und rechne im Bogenmaß (RAD).`,
      gaps.map((t) => `${m.yName}(${t}) ≈ ${fixed(val(t), 1)}`).join("; "),
      [wl("Einsetzen", gaps.map((t) => `${m.yName}(${t}) = ${fmt(m.a)} · sin(π/6 · (${t} − ${m.c})) + ${fmt(m.d)}`).join("; ")), wl("Ergebnisse", gaps.map((t) => `${m.yName}(${t}) ≈ ${fixed(val(t), 1)}`).join("; "))]), hintRetry: `Für t = ${gaps[0]} ist das Argument π/6 · (${gaps[0]} − ${m.c}) = ${piPlain(piq(gaps[0] - m.c, 6))}. Rechne damit im Bogenmaß ohne Zwischenrundung weiter.` }],
  };
}

// sinmodell-frequenz ---------------------------------------------------------

const FREQ_CTX = [
  { key: "stimmgabel", text: "Eine Stimmgabel schwingt", fs: [440, 256, 512, 320, 384, 288, 426, 480, 400, 500, 600], amps: [0.5, 1, 1.5], unit: "mm" },
  { key: "saite", text: "Eine Gitarrensaite schwingt", fs: [82, 110, 147, 196, 247, 330, 165, 220, 294, 123, 175, 262, 98, 185], amps: [1, 2, 3], unit: "mm" },
  { key: "lautsprecher", text: "Die Membran eines Lautsprechers schwingt", fs: [50, 100, 200, 250, 400, 500, 1000, 120, 300, 750, 800, 150, 1500, 2000, 1250], amps: [0.5, 1, 2, 3], unit: "mm" },
  { key: "kolibri", text: "Die Flügelspitzen eines Kolibris schwingen", fs: [40, 50, 60, 70, 80, 45, 55, 65, 75], amps: [1, 1.5, 2], unit: "cm" },
  { key: "strom", text: "Die Spannung im Stromnetz schwingt", fs: [50], amps: [325], unit: "V" },
  { key: "orgel", text: "Die Luft in einer Orgelpfeife schwingt", fs: [65, 131, 262, 523, 1047, 196, 392], amps: [0.5, 1], unit: "mm" },
  { key: "muecke", text: "Die Flügel einer Mücke schlagen", fs: [400, 500, 600, 800, 450], amps: [1, 1.5, 2], unit: "mm" },
];
/** Periodendauern je Kontext (Stufe 1) */
const PERIODS: [string, number[]][] = [
  ["Die Spannung im Stromnetz schwingt mit der Periodendauer", [0.02]],
  ["Eine Stimmgabel schwingt mit der Periodendauer", [0.0025, 0.002, 0.004, 0.003125, 0.00125]],
  ["Die Membran eines Lautsprechers schwingt mit der Periodendauer", [0.01, 0.005, 0.004, 0.002, 0.001, 0.0005, 0.008]],
  ["Die Flügel eines Kolibris schlagen mit der Periodendauer", [0.02, 0.025, 0.0125, 0.016]],
  ["Ein Pendel braucht für eine Hin- und Herbewegung", [1, 1.25, 2, 0.8, 2.5, 4]],
  ["Ein Herz braucht in Ruhe für einen Schlag", [0.8, 1, 0.625]],
  ["Ein Uhrpendel braucht für eine Hin- und Herbewegung", [0.5, 1, 2]],
  ["Ein Scheibenwischer braucht für ein Hin und Her", [1.25, 2, 2.5, 1, 0.8]],
  ["Eine Schaukel braucht für eine ganze Schwingung", [2, 2.5, 4, 5]],
  ["Eine Boje braucht für ein Auf und Ab", [2, 4, 5, 2.5, 10, 20]],
  ["Eine Gitarrensaite schwingt mit der Periodendauer", [0.005, 0.004, 0.0025, 0.01, 0.008, 0.002]],
  ["Ein Metronom-Pendel braucht für ein Hin und Her", [0.8, 1, 1.25, 2]],
  ["Ein Kolben in einem Motor bewegt sich auf und ab mit der Periodendauer", [0.02, 0.025, 0.04, 0.05, 0.01, 0.0125]],
];

function sinmodellFrequenz(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, FREQ_CTX);
  if (level === 1) {
    const [ctxText, Ts] = pick(rng, PERIODS);
    const T = pick(rng, Ts);
    const f = clean(1 / T);
    return {
      context: "frequenz: " + ctxText.split(" ")[1],
      steps: [step(`${ctxText} ${fmt(T)} s. Berechne die Frequenz.`, [text("f = ", num(f, { unit: "Hz", mistakes: T >= 0.01 ? [mk(T, "Das ist die Periodendauer. f = 1 : T.", undefined, "frequenz.kehrwert")] : [] }))],
        "Die Frequenz gibt an, wie viele Schwingungen in einer Sekunde stattfinden: f = 1 : T.",
        `f = 1 : ${fmt(T)} s = ${fmt(f)} Hz`,
        [wl("Formel", "f = 1 : T (1 Hz = eine Schwingung pro Sekunde)"), wl("Einsetzen", `f = 1 : ${fmt(T)} = ${fmt(f)} Hz`)])],
    };
  }
  const f = pick(rng, ctx.fs);
  const T = 1000 / f;
  if (level === 2) {
    return {
      context: "frequenz: " + ctx.key,
      steps: [step(`${ctx.text} mit ${fmt(f)} Hz. Berechne die Periodendauer in Millisekunden (auf Hundertstel gerundet).`, [text("T ≈ ", roundGap(T, 2, [mk(f / 1000, "Umgekehrt: T = 1 : f.", undefined, "frequenz.kehrwert")], { unit: "ms" }))],
        "T = 1 : f ergibt Sekunden. 1 s = 1000 ms.",
        `T = 1 : ${fmt(f)} s ≈ ${fixed(1 / f, 5)} s ≈ ${fixed(T, 2)} ms`,
        [wl("Formel", "T = 1 : f"), wl("Rechnen", `T = 1 : ${fmt(f)} ≈ ${fixed(1 / f, 5)} s`), wl("Umrechnen", `· 1000: ≈ ${fixed(T, 2)} ms`)])],
    };
  }
  const A = pick(rng, ctx.amps);
  const per = roundTo(1 / f, 2);
  return {
    context: "frequenz: " + ctx.key,
    steps: [{ ...step(`${ctx.text} mit ${fmt(f)} Hz und der Amplitude ${fmt(A)} ${ctx.unit}. Gib die Schwingungsgleichung an (t in Sekunden).`, [mathOf(["y(t) = ", num(A), " \\cdot \\sin\\left(", num(2 * f, { mistakes: [mk(f, "Du hast nur π · f gerechnet – b = 2π · f.", undefined, "frequenz.b"), ...(per > 0 ? [mk(clean(1 / f), "Das ist die Periodendauer. b = 2π · f.", undefined, "frequenz.kehrwert")] : []), mk(roundTo(2 * f * Math.PI, 2), "Das π steht schon hinter dem Feld – trag nur die Zahl davor ein.", undefined, "frequenz.pi-doppelt"), mk(roundTo(2 * f * Math.PI, 1), "Das π steht schon hinter dem Feld – trag nur die Zahl davor ein.", undefined, "frequenz.pi-doppelt")] }), "\\pi \\cdot t\\right)"])],
      "Periode T = 1 : f und b = 2π : T. Zusammen: b = 2π · f.",
      `b = 2π · ${fmt(f)} = ${fmt(2 * f)}π; y(t) = ${fmt(A)} · sin(${fmt(2 * f)}π · t)`,
      [wl("Periode", `T = 1 : ${fmt(f)} s`), wl("b", `b = 2π : T = 2π · ${fmt(f)} = ${fmt(2 * f)}π`), wl("Gleichung", `y(t) = ${fmt(A)} · sin(${fmt(2 * f)}π · t)`)]), hintRetry: `Bei ${fmt(f)} Hz dauert eine Schwingung 1 : ${fmt(f)} s, lass den Bruch stehen. Wie viele Schwingungen passen in 2π Sekunden?` }],
  };
}

// sinmodell-bewerten ---------------------------------------------------------

function sinmodellBewerten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, [
      { key: "pendelbus", hws: [4, 5, 6, 7, 8], dists: [2, 3, 4], tu: "Minuten", tl: "min", du: "km", intro: (d: number, h: number) => `Ein Pendelbus fährt ohne Pause gleichmäßig zwischen zwei Haltestellen hin und her, die ${d} km auseinander liegen. Eine Fahrt dauert ${h} Minuten.`, who: "der Bus" },
      { key: "faehre", hws: [8, 10, 12, 15], dists: [1, 2, 3], tu: "Minuten", tl: "min", du: "km", intro: (d: number, h: number) => `Eine Fähre pendelt ohne Pause gleichmäßig zwischen zwei Anlegern, die ${d} km auseinander liegen. Eine Überfahrt dauert ${h} Minuten.`, who: "die Fähre" },
      { key: "kran", hws: [12, 16, 20], dists: [10, 15, 20], tu: "Sekunden", tl: "s", du: "m", intro: (d: number, h: number) => `Die Laufkatze eines Krans fährt gleichmäßig ${d} m hin und wieder zurück, ohne Pause. Eine Fahrt in eine Richtung dauert ${h} Sekunden.`, who: "die Laufkatze" },
    ]);
    const hw = pick(rng, ctx.hws), dist = pick(rng, ctx.dists);
    const period = 2 * hw;
    const kind = randInt(rng, 0, 2); // 0 passt bis auf die Form, 1 Periode falsch, 2 Amplitude falsch
    const pModel = kind === 1 ? period * pick(rng, [0.5, 1.5]) : period;
    const aModel = kind === 2 ? dist * pick(rng, [0.5, 1.5]) / 2 : dist / 2;
    const zig = repeatPeriod([[0, 0], [hw, dist], [period, 0]], period, 0, 2 * period);
    const ys = dist > 6 ? 5 : 1, xs = hw >= 10 ? 2 : 1;
    const g: Coord = { t: "coord", xMin: 0, xMax: 2 * period, xStep: xs, xLabelEvery: xs * (hw >= 10 ? 2 : 1), yMin: -ys, yMax: dist + ys, yStep: ys, xLabel: `Zeit in ${ctx.tl}`, yLabel: `Entfernung in ${ctx.du}`, lines: [{ points: zig }], graphs: [{ fn: sinFn(sp(aModel, (2 * Math.PI) / pModel, pModel / 4 * 0 + (kind === 1 ? pModel / 4 : period / 4), dist / 2)), color: "coral", dashed: true }] };
    const reasons = [
      `Nur ungefähr: Periode und Amplitude passen, aber ${ctx.who} fährt gleichmäßig – der echte Graph hat gerade Stücke und Spitzen, die Sinuskurve ist rund.`,
      "Nein: Die Periode des Modells passt nicht zur Fahrt.",
      "Nein: Die Amplitude des Modells passt nicht zur Fahrt.",
      "Ja, genau: Beide Vorgänge sind periodisch, also passt das Modell exakt.",
    ];
    const msgs = [kind === 1 ? "Vergleiche die Periode: Miss bei beiden Graphen von Spitze zu Spitze." : kind === 2 ? "Vergleiche, wie hoch die beiden Graphen kommen." : "", "Prüfe die Periode: Von Spitze zu Spitze.", `Prüfe die Höhe: Wie weit fährt ${ctx.who} höchstens weg?`, "Periodisch sind beide – aber ist die Form gleich?"];
    const order = shuffle(rng, [0, 1, 2, 3]);
    return {
      context: "bewerten: " + ctx.key,
      intro: [text(`${ctx.intro(dist, hw)} Durchgezogen: Entfernung vom Start, gestrichelt: ein Sinusmodell.`)],
      steps: [step("Beurteile das Sinusmodell.", [g, fixedChoice(order.map((i) => reasons[i]), order.indexOf(kind), order.map((i) => (i === kind ? undefined : msgs[i])))],
        `Miss im Zickzack-Graphen von Spitze zu Spitze (${period} ${ctx.tl}). Wie lang ist die Periode des Sinusmodells?`,
        reasons[kind],
        [wl("Periode", `Fahrt hin und zurück: ${period} ${ctx.tl}. Modell: ${fmt(pModel)} ${ctx.tl}.`), wl("Amplitude", `Größte Entfernung ${dist} ${ctx.du}, also Amplitude ${fmt(dist / 2)} ${ctx.du} um die Mitte. Modell: ${fmt(aModel)} ${ctx.du}.`), wl("Form", "Die gleichmäßige Fahrt ergibt einen Zickzack-Graphen – eine Sinuskurve kann ihn nur ungefähr beschreiben.")])],
    };
  }
  if (level === 2) {
    const a = pick(rng, [12.5, 12.75, 13, 13.25, 13.5, 13.75, 14, 14.5]);
    const winter = coin(rng);
    const place = pick(rng, ["einem Ort am nördlichen Polarkreis", "einem Ort in Nordnorwegen", "einem Ort in Lappland"]);
    const D6 = 12 + a;
    return {
      context: "bewerten: polartag",
      intro: [text(`Für die Tageslänge (in Stunden) an ${place} schlägt jemand dieses Modell vor (t = 1 für Januar):`), { t: "math", tex: `L(t) = ${texNum(a)} \\cdot \\sin\\left(${PI6} \\cdot (t - 3)\\right) + 12` }],
      steps: [
        step(`Berechne den Modellwert für ${winter ? "Dezember (t = 12)" : "Juni (t = 6)"}, auf Zehntel gerundet.`, [text(`L(${winter ? 12 : 6}) ≈ `, roundGap(winter ? 12 - a : D6, 1, [mk(a * Math.sin((((Math.PI / 6) * (winter ? 9 : 3)) * Math.PI) / 180) + 12, "Steht der Taschenrechner auf Grad? Hier muss er auf Bogenmaß (RAD) stehen.", undefined, "tr.modus")], { unit: "h" }))],
          `Setze t = ${winter ? 12 : 6} ein. Welches Vielfache von π steht dann im Argument?`, `L(${winter ? 12 : 6}) = ${fmt(a)} · sin(${winter ? "3π/2" : "π/2"}) + 12 = ${fmt(winter ? 12 - a : D6)} h`,
          [wl("Einsetzen", `π/6 · (${winter ? 12 : 6} − 3) = ${winter ? "3π/2" : "π/2"}, sin(${winter ? "3π/2" : "π/2"}) = ${winter ? "−1" : "1"}`), wl("Ergebnis", `L(${winter ? 12 : 6}) = ${winter ? `12 − ${fmt(a)}` : `${fmt(a)} + 12`} = ${fmt(winter ? 12 - a : D6)} h`)]),
        step("Was ist an dem Modell falsch?", [(() => {
          const wr = sample(rng, [
            [["Die Periode ist hier falsch.", "Die Periode von 12 Monaten passt nicht zur Tageslänge im Norden."], "Die Tageslänge wiederholt sich tatsächlich jedes Jahr."],
            [["Die Tageslänge ist nicht periodisch.", "Die Tageslänge ist im Norden gar kein periodischer Vorgang."], "Doch – jedes Jahr wiederholt sich derselbe Verlauf."],
            [["Die Mittellinie müsste bei 24 h liegen.", "Die Mittellinie des Modells müsste bei 24 Stunden liegen."], "Im Mittel über das Jahr ist es etwa 12 Stunden hell."],
            [["Die Amplitude müsste 24 h sein.", "Die Amplitude des Modells müsste genau 24 Stunden betragen."], "Dann lägen die Werte zwischen −12 h und 36 h – noch schlimmer."],
            [["Der längste Tag müsste im Dezember sein.", "Der längste Tag müsste im Modell im Dezember liegen."], "Auf der Nordhalbkugel sind die Tage im Juni am längsten."],
          ] as [string[], string][], 3);
          const lp = lenPick(rng, ["Werte unter 0 h oder über 24 h.", "Es liefert Tageslängen unter 0 h oder über 24 h.", "Es kann nicht wochenlang bei 0 h bzw. 24 h bleiben.", "Tageslängen unter 0 h oder über 24 h sind unmöglich."], wr.map((w) => w[0]));
          return shuffledChoice(rng, lp.correct, lp.wrongs.map((t, i) => ({ text: t, msg: wr[i][1] })));
        })()],
          `Vergleiche ${fmt(winter ? 12 - a : D6)} h mit den 24 h eines Tages.`,
          `${fmt(winter ? 12 - a : D6)} h ${winter ? "< 0 h" : "> 24 h"} ist unmöglich. Nahe dem Polarkreis bleibt die Tageslänge im Sommer bei 24 h und im Winter bei 0 h stehen – eine Sinuskurve kann das nicht.`,
          [wl("Grenzen", "Die Tageslänge liegt zwischen 0 h (Polarnacht) und 24 h (Mitternachtssonne)."), wl("Modell", `Das Modell ergibt ${fmt(D6)} h im Juni und ${fmt(12 - a)} h im Dezember – beides unmöglich.`)]),
      ],
    };
  }
  const m = retry(() => { const x = monthModel(rng); return x.key !== "tageslaenge" ? x : null; });
  const months = [1, 3, 5, 7, 9, 11].map((t) => t + (coin(rng) ? 0 : 1));
  const model = months.map((t) => modelAt(m, t));
  const big = randInt(rng, 0, 5);
  const meas = model.map((v, i) => roundTo(v + (i === big ? (coin(rng) ? 1 : -1) * randInt(rng, 15, 25) / 10 : (coin(rng) ? 1 : -1) * randInt(rng, 1, 6) / 10), 1));
  const devs = meas.map((v, i) => Math.abs(v - model[i]));
  const bigIdx = devs.indexOf(Math.max(...devs));
  const tex = `${m.yName}(t) = ${texNum(m.a)} \\cdot \\sin\\left(${PI6} \\cdot (t - ${m.c})\\right) + ${texNum(m.d)}`;
  return {
    context: "bewerten: " + m.key,
    intro: [text(m.intro + ". Messwerte und ein Modell:"), tbl([["Monat t"], ...months.map((t) => [String(t)] as Inline[])], [[[`gemessen in ${m.unit}`], ...meas.map((v) => [fmt(v)] as Inline[])]]), { t: "math", tex }],
    steps: [{ ...step("In welchem Monat weicht das Modell am stärksten von der Messung ab? Wie groß ist die Abweichung (auf Zehntel gerundet)?", [text("Monat t = ", sel(months.map(String), bigIdx), "     Abweichung ≈ ", roundGap(devs[bigIdx], 1, [], { unit: m.unit }))],
      `Berechne für die Monate ${months.join(", ")} den Modellwert im Bogenmaß. Welcher Abstand zur Messung ist am größten?`,
      months.map((t, i) => `t = ${t}: Modell ${fixed(model[i], 1)}, gemessen ${fmt(meas[i])}`).join("; ") + `. Größte Abweichung bei t = ${months[bigIdx]}: ${fixed(devs[bigIdx], 1)} ${m.unit}.`,
      [wl("Modellwerte", months.map((t, i) => `${m.yName}(${t}) ≈ ${fixed(model[i], 1)}`).join("; ")), wl("Abweichungen", months.map((t, i) => `t = ${t}: ${fixed(devs[i], 1)}`).join("; ")), wl("Größte", `t = ${months[bigIdx]}: ${fixed(devs[bigIdx], 1)} ${m.unit}`)]), hintRetry: `Für t = ${months[0]} rechnest du zuerst ${months[0]} − ${m.c} = ${fmt(months[0] - m.c)}. Diesen Wert multiplizierst du mit π/6.` }],
  };
}

// sinmodell-regression -------------------------------------------------------

/** Sinus-Regression y ≈ A + R · sin(w x + φ) nach kleinsten Quadraten (w in der Nähe von w0) */
function sinFit(pts: Pt[], w0: number): { A: number; R: number; w: number } {
  const solveFor = (w: number) => {
    // Normalgleichungen für y = A + B sin(wx) + C cos(wx)
    const rows = pts.map(([x]) => [1, Math.sin(w * x), Math.cos(w * x)]);
    const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
    const v = [0, 1, 2].map((i) => rows.reduce((s, r, k) => s + r[i] * pts[k][1], 0));
    const sol = solve3(M, v);
    const sse = pts.reduce((s, [, y], k) => s + (y - (sol[0] + sol[1] * rows[k][1] + sol[2] * rows[k][2])) ** 2, 0);
    return { sol, sse };
  };
  let best = { w: w0, sse: Infinity };
  for (let w = w0 * 0.7; w <= w0 * 1.3; w += w0 * 0.001) { const r = solveFor(w); if (r.sse < best.sse) best = { w, sse: r.sse }; }
  let lo = best.w - w0 * 0.002, hi = best.w + w0 * 0.002;
  for (let i = 0; i < 80; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (solveFor(m1).sse < solveFor(m2).sse) hi = m2; else lo = m1; }
  const w = (lo + hi) / 2;
  const { sol } = solveFor(w);
  return { A: sol[0], R: Math.hypot(sol[1], sol[2]), w };
}
function solve3(M: number[][], v: number[]): number[] {
  const a = M.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = a[r][c] / a[c][c]; for (let k = c; k < 4; k++) a[r][k] -= f * a[c][k]; }
  }
  return [0, 1, 2].map((i) => a[i][3] / a[i][i]);
}

/** Handanpassung: so viel schlechter (RMS zu den Messpunkten, in Vielfachen der Amplitude) als die beste Rasterlage darf die Kurve sein */
const FIT_WORSE: Record<Level, number> = { 1: 0.25, 2: 0.25, 3: 0.26 };

function sinmodellRegression(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const kind = randInt(rng, 0, 2);
    let a: number, d: number, c: number, p: number, xs: number[], xLabel: string, yLabel: string, intro: string, ctx: string;
    if (kind === 0) {
      // nur Kombinationen, die zu Niedersachsen passen (Juli 17–20 °C, Januar 0–3 °C)
      [a, d] = pick(rng, [[8, 9], [9, 9], [7, 10], [8, 10], [9, 10], [8, 11], [9, 11]] as [number, number][]); c = pick(rng, [4, 5]); p = 12;
      xs = Array.from({ length: 12 }, (_, i) => i + 1); xLabel = "Monat"; yLabel = "Temperatur in °C"; ctx = "monat"; intro = `Durchschnittstemperaturen in ${pick(rng, ["Hannover", "Braunschweig", "Bremen", "Göttingen", "Oldenburg", "Lüneburg"])} (t = 1 für Januar).`;
    } else if (kind === 1) {
      a = pick(rng, [4.5, 4.75, 5]); d = pick(rng, [12, 12.5]); c = 3; p = 12;
      xs = Array.from({ length: 12 }, (_, i) => i + 1); xLabel = "Monat"; yLabel = "Tageslänge in h"; ctx = "tageslaenge"; intro = `Tageslänge in ${pick(rng, ["Hamburg", "Bremen", "Kiel", "Cuxhaven", "Emden"])} (t = 1 für Januar).`;
    } else {
      a = pick(rng, [1.5, 2]); d = pick(rng, [2.5, 3]); c = pick(rng, [1, 2, 3]); p = 12;
      xs = Array.from({ length: 13 }, (_, i) => i); xLabel = "Zeit in h"; yLabel = "Wasserstand in m"; ctx = "tide"; intro = `Wasserstand im Hafen von ${pick(rng, ["Emden", "Wilhelmshaven", "Cuxhaven", "Husum", "Norddeich"])}, stündlich gemessen (Periode etwa 12 Stunden).`;
    }
    const noise = level === 2 ? (kind === 1 ? 0.1 : 0.15) * a : 0;
    // Rauschen so, dass der höchste Messwert im Monat bzw. zur Stunde des Hochpunkts bleibt
    const xTop = c + p / 4;
    const pts: Pt[] = retry(() => {
      const q: Pt[] = xs.map((x) => [x, roundTo(a * Math.sin((2 * Math.PI / p) * (x - c)) + d + (noise ? (rng() * 2 - 1) * noise : 0), 1)]);
      const top = Math.max(...q.map((u) => u[1]));
      return q.filter((u) => u[1] === top).every((u) => (u[0] - xTop) % p === 0) ? q : null;
    });
    const yMin = Math.floor(d - a - 1), yMax = Math.ceil(d + a + 1);
    const g: Coord = { t: "coord", xMin: 0, xMax: xs[xs.length - 1] + 1, yMin, yMax, yStep: yMax - yMin > 12 ? 1 : 0.5, yLabelEvery: yMax - yMin > 12 ? 2 : 1, xLabel, yLabel, dots: pts, draw: [drawSin(sp(a, (2 * Math.PI) / p, c, d), undefined, { snap: 0.5, snapY: 0.25, tolerance: clean(0.15 * a), fitTo: { points: pts, maxWorse: clean(FIT_WORSE[level] * a) } })] };
    return {
      context: "regression: " + ctx,
      intro: [text(intro)],
      steps: [{ ...step("Passe eine Sinuskurve an die Messwerte an: Zieh H auf einen Hochpunkt und N auf die Mittellinie, wo die Werte steigen.", [g],
        "Die Periode ist 12: Wie weit ist eine Viertelperiode? N liegt so weit vor H.",
        `Mittellinie etwa y = ${fmt(d)}, Amplitude etwa ${fmt(a)}, Periode ${p}: N bei x = ${fmt(c)}, H bei x = ${fmt(c + p / 4)}.`,
        [wl("Mittellinie", `Größte Werte etwa ${fmt(d + a)}, kleinste etwa ${fmt(d - a)}: Mittellinie ${fmt(d)}.`), wl("Hochpunkt", `Der Hochpunkt liegt etwa bei x = ${fmt(c + p / 4)}, y = ${fmt(d + a)}.`), wl("Mittellinie steigend", `Eine Viertelperiode (${p / 4}) vorher: N bei x = ${fmt(c)}.`)]), hintRetry: `Die Periode ist ${p}. Eine Viertelperiode ist ${p} : 4 = ${p / 4}.` }],
    };
  }
  // Stufe 3: zwei Tage Temperatur alle 3 Stunden, ein Ausreißer, GeoGebra-Regression
  const a = pick(rng, [4, 5, 6, 7]), d = pick(rng, [13, 14, 15, 16, 17, 18]), c = pick(rng, [7.5, 9, 10.5]), p = 24;
  const xs = Array.from({ length: 17 }, (_, i) => 3 * i);
  const out = randInt(rng, 2, 14);
  const pts: Pt[] = xs.map((x, i) => [x, roundTo(a * Math.sin((2 * Math.PI / p) * (x - c)) + d + (rng() * 2 - 1) * 0.6 + (i === out ? (coin(rng) ? 1 : -1) * (a * 0.9) : 0), 1)]);
  const clean16 = pts.filter((_, i) => i !== out);
  const fit = sinFit(clean16, (2 * Math.PI) / p);
  const half = (from: number, to: number): Content => ({ ...(tbl([["t in h"], ...xs.slice(from, to).map((x) => [String(x)] as Inline[])], [[["T in °C"], ...pts.slice(from, to).map((q) => [fmt(q[1])] as Inline[])]]) as Extract<Content, { t: "table" }>), copy: true });
  const yMin = Math.floor(d - a - 2), yMax = Math.ceil(d + a + 2);
  const g: Coord = { t: "coord", xMin: 0, xMax: 51, xStep: 3, xLabelEvery: 6, yMin, yMax, yStep: 1, yLabelEvery: 2, xLabel: "Zeit in h", yLabel: "Temperatur in °C", dots: pts, draw: [drawSin(sp(a, (2 * Math.PI) / p, c, d), undefined, { snap: 0.5, snapY: 0.5, tolerance: clean(0.15 * a), fitTo: { points: pts.filter((_, i) => i !== out), maxWorse: clean(FIT_WORSE[3] * a) } })] };
  const optsIdx = shuffle(rng, [out, ...sample(rng, xs.map((_, i) => i).filter((i) => i !== out), 3)]);
  const pasteGap = (v: number, role: string, slack: number) => num(v, { round: 2, roundSlack: slack, paste: true, role });
  return {
    context: "regression: zwei-tage",
    intro: [text("Eine Wetterstation misst zwei Tage lang alle 3 Stunden die Temperatur (t in Stunden seit Mitternacht des ersten Tages)."), half(0, 9), half(9, 17)],
    steps: [
      step("Ein Messwert passt nicht zu den anderen. Welcher?", [{ t: "coord", xMin: 0, xMax: 51, xStep: 3, xLabelEvery: 6, yMin, yMax, yStep: 1, yLabelEvery: 2, xLabel: "Zeit in h", yLabel: "Temperatur in °C", dots: pts }, fixedChoice(optsIdx.map((i) => `t = ${xs[i]} h`), optsIdx.indexOf(out), optsIdx.map((i) => (i === out ? undefined : "Dieser Wert passt zum Verlauf der Nachbarwerte.")))],
        "Vergleiche jeden Wert mit dem Wert 24 Stunden vorher bzw. nachher.",
        `Der Wert bei t = ${xs[out]} h weicht stark vom Tagesverlauf ab.`,
        [wl("Vergleich", "Am zweiten Tag sollten die Werte zur selben Uhrzeit ähnlich sein wie am ersten Tag."), wl("Ausreißer", `t = ${xs[out]} h: ${fmt(pts[out][1])} °C passt nicht.`)]),
      { ...step("Passe eine Sinuskurve per Hand an die Messwerte an (H auf einen Hochpunkt, N auf die Mittellinie, wo die Werte steigen).", [g],
        "Die Periode ist 24 h: Wo liegt N eine Viertelperiode vor dem Hochpunkt? Der Ausreißer zählt nicht mit.",
        `Mittellinie etwa ${fmt(d)} °C, Amplitude etwa ${fmt(a)} °C, N etwa bei t = ${fmt(c)} h, H etwa bei t = ${fmt(c + 6)} h.`,
        [wl("Mittellinie und Amplitude", `Werte zwischen etwa ${fmt(d - a)} und ${fmt(d + a)} °C: Mittellinie ${fmt(d)}, Amplitude ${fmt(a)}.`), wl("Lage", `Am wärmsten etwa ${fmt(c + 6)} Stunden nach Mitternacht, also N eine Viertelperiode (6 h) vorher.`)]), hintRetry: `Die Periode ist 24 h. Eine Viertelperiode ist 24 : 4 = 6 h, N liegt also 6 h vor H.` },
      step("Lass den Ausreißer weg und führe eine Sinus-Regression durch. Trage die Werte ein (auf Hundertstel gerundet).", [text("Mittellinie ≈ ", pasteGap(fit.A, "d", 2), " °C     Amplitude ≈ ", pasteGap(fit.R, "a", 2), " °C     Faktor vor x ≈ ", pasteGap(fit.w, "b", 1))],
        "Werte im Abstand von 3 h in GeoGebra einfügen und Sinus-Regression wählen. p, q, r sind Mittellinie, Amplitude und Faktor vor x.",
        `Regression ohne den Wert bei t = ${xs[out]} h: Mittellinie ≈ ${fixed(fit.A, 2)}, Amplitude ≈ ${fixed(fit.R, 2)}, Faktor vor x ≈ ${fixed(fit.w, 2)}`,
        [wl("Regression", `Ohne den Ausreißer bei t = ${xs[out]} h ergibt die Sinus-Regression die Mittellinie ${fixed(fit.A, 2)} °C, die Amplitude ${fixed(fit.R, 2)} °C und den Faktor ${fixed(fit.w, 2)} vor x.`), wl("Vergleich", `Die eigene Anpassung (Mittellinie ${fmt(d)}, Amplitude ${fmt(a)}, Periode 24 h, also Faktor 2π : 24 ≈ 0,26) liegt nahe daran. Der Ausreißer würde vor allem Mittellinie und Amplitude verfälschen.`)]),
    ],
  };
}

// ===========================================================================

export const k10PeriodischBlocks: BlockDef[] = texFixBlocks([
  { id: "periode-erkennen", levels: ALL, generate: periodeErkennen },
  { id: "periode-ablesen", levels: ALL, generate: periodeAblesen },
  { id: "periode-kreisbewegung", levels: ALL, generate: periodeKreisbewegung },
  { id: "periode-werte-ablesen", levels: ALL, generate: periodeWerteAblesen },
  { id: "periode-skizzieren", levels: ALL, generate: periodeSkizzieren },
  { id: "periode-fehler", levels: ALL, generate: periodeFehler },
  { id: "einheitskreis-ablesen", levels: ALL, generate: ekAblesen },
  { id: "einheitskreis-sonderwinkel", levels: ALL, generate: ekSonderwinkel },
  { id: "einheitskreis-vorzeichen", levels: ALL, generate: ekVorzeichen },
  { id: "einheitskreis-gleiche-werte", levels: ALL, generate: ekGleicheWerte },
  { id: "sinusfkt-graph-ablesen", levels: ALL, generate: sinusGraphAblesen },
  { id: "sinusfkt-eigenschaften", levels: ALL, generate: sinusEigenschaften },
  { id: "kosinusfkt-verschiebung", levels: ALL, generate: kosinusVerschiebung },
  { id: "einheitskreis-taschenrechner", levels: ALL, generate: ekTaschenrechner },
  { id: "sinwerte-exakt", levels: ALL, generate: sinwerteExakt },
  { id: "sinwerte-winkel-finden", levels: ALL, generate: sinwerteWinkelFinden },
  { id: "bogenmass-umrechnen", levels: ALL, generate: bogenmassUmrechnen },
  { id: "bogenmass-paare", levels: ALL, generate: bogenmassPaare },
  { id: "bogenmass-bogenlaenge", levels: ALL, generate: bogenmassBogenlaenge },
  { id: "bogenmass-graph", levels: ALL, generate: bogenmassGraph },
  { id: "bogenmass-gleichung-loesen", levels: ALL, generate: bogenmassGleichung },
  { id: "bogenmass-modus", levels: ALL, generate: bogenmassModus },
  { id: "sinparam-verschiebung-x", levels: ALL, generate: sinparamVerschiebungX },
  { id: "sinparam-verschiebung-y", levels: ALL, generate: sinparamVerschiebungY },
  { id: "sinparam-amplitude", levels: ALL, generate: sinparamAmplitude },
  { id: "sinparam-periode", levels: ALL, generate: sinparamPeriode },
  { id: "sinparam-ablesen", levels: ALL, generate: sinparamAblesen },
  { id: "sinparam-gleichung-aus-graph", levels: ALL, generate: sinparamGleichungAusGraph },
  { id: "sinparam-skizzieren", levels: ALL, generate: sinparamSkizzieren },
  { id: "sinparam-steckbrief", levels: ALL, generate: sinparamSteckbrief },
  { id: "sinparam-fehler", levels: ALL, generate: sinparamFehler },
  { id: "sinmodell-parameter", levels: ALL, generate: sinmodellParameter },
  { id: "sinmodell-verschiebung", levels: ALL, generate: sinmodellVerschiebung },
  { id: "sinmodell-auswerten", levels: ALL, generate: sinmodellAuswerten },
  { id: "sinmodell-frequenz", levels: ALL, generate: sinmodellFrequenz },
  { id: "sinmodell-bewerten", levels: ALL, generate: sinmodellBewerten },
  { id: "sinmodell-regression", levels: ALL, generate: sinmodellRegression },
], { units: false });
