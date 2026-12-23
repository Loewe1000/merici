// Klasse 10 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Körperberechnungen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Erst vermuten (ohne Wertung), dann rechnen. Körper als solid3d (drehbar).

import type { BlockDef, Content, Inline, Level, Rng, Solid3Part, Vec3 } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, rgap, S, tab, text, wl } from "./util-knobel-k10";
import { glassFig, guess } from "./util-knobel-k10-bilder";

const PI = Math.PI;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Körper nebeneinander bzw. ineinander als reine Darstellung */
const solids = (parts: Solid3Part[], extra: { spread?: number | false; view?: { az: number; el: number }; alt?: string } = {}): Content =>
  ({ t: "solid3d", parts, view: { az: 25, el: 22 }, keyAs: [], ...extra });

/** Ecken eines Würfels mit der Kante 1 */
const V: Vec3[] = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const poly = (verts: Vec3[], faces: number[][], color: "accent" | "coral" | "gold" | "blue" = "accent"): Solid3Part => ({ shape: "polyhedron", verts, faces, color });
const ghostCube: Solid3Part = { shape: "polyhedron", verts: V, faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], ghost: true, color: "blue" };
/** Pyramide: Spitze = Ecke 0, Grundfläche = eine der drei Seiten gegenüber */
const cornerPyramid = (base: number[], color: "accent" | "coral" | "gold"): Solid3Part => {
  const verts = [V[0], ...base.map((i) => V[i])];
  return poly(verts, [[1, 2, 3, 4], [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1]], color);
};
const PYR = [[4, 5, 6, 7], [1, 2, 6, 5], [3, 2, 6, 7]];
const TETRA = poly([V[0], V[2], V[5], V[7]], [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]], "coral");

const frac = (z: number, n: number): Inline => ({ frac: { num: num(z, { width: 3, signed: false, decimal: false }), den: num(n, { width: 3, signed: false, decimal: false }), reduce: "remark" } });

// ===========================================================================
// knobel-koerper-archimedes: Archimedes' Lieblingsfigur

function archimedes(level: Level, rng: Rng): Draft {
  const story = text("Auf dem Grabstein von Archimedes soll eine Kugel in einem Zylinder gezeichnet gewesen sein. Auf diese Entdeckung war er am stolzesten.");
  const scene = (): Content => solids([
    { shape: "cylinder", r: 1, h: 2, name: "Zylinder" },
    { shape: "sphere", r: 1, name: "Kugel" },
    { shape: "cone", r: 1, h: 2, name: "Kegel" },
  ], { alt: "Ein Zylinder, eine Kugel und ein Kegel mit gleichem Radius, der Zylinder und der Kegel sind so hoch wie die Kugel" });
  const intro = (r: string) => text(`Zylinder und Kegel haben den Radius ${r} und die Höhe 2 · ${r}. Die Kugel hat den Radius ${r} und passt genau in den Zylinder.`);
  const first = guess(rng, "Du füllst den Kegel und die Kugel mit Wasser und schüttest beides in den leeren Zylinder. Wie voll wird er?", ["Halb voll", "Etwa drei Viertel voll", "Genau randvoll", "Er läuft über"], 2, [story, scene()]);
  if (level < 3) {
    const V = 30 * pick(rng, Array.from({ length: 56 }, (_, i) => i + 5));
    const estimate = guess(rng, "Wie oft passt der Inhalt des Kegels in die Kugel?", ["Etwa anderthalbmal", "Genau zweimal", "Etwa zweieinhalbmal", "Genau dreimal"], 1, [scene()]);
    const count = (answer: number, message: string, other: number) => num(answer, { width: 2, signed: false, decimal: false, mistakes: [mr(other, message, 0)] });
    const enough = line("Kegel und Kugel zusammen sind so viel wie ", count(3, "Zähle den Kegel selbst mit dazu.", 2), " Kegel.");
    const ratio = level === 1
      ? S("Entscheide es mit so wenig Rechnung wie möglich. Du darfst dir einen Radius aussuchen und π weglassen.", [intro("r"),
        line("Kegel in der Kugel: ", count(2, "So viele Kegel passen in den Zylinder.", 3)), line("Kegel im Zylinder: ", count(3, "So viele Kegel passen in die Kugel.", 2)), enough],
        "Nimm zum Beispiel r = 3. Dann gehen die Brüche auf.", "Kegel: ein Drittel mal r² mal Höhe. Kugel: vier Drittel mal r³. Vergleiche nur diese Zahlen.",
        [wl("Mit r = 3, ohne π", "π steht in allen drei Volumen und ändert das Verhältnis nicht.", undefined, ["Kegel: ⅓ · 3² · 6 = 18", "Kugel: ⁴⁄₃ · 3³ = 36", "Zylinder: 3² · 6 = 54"]), wl("Archimedes", "Kegel, Kugel und Zylinder stehen im Verhältnis 1 : 2 : 3. Der Zylinder wird genau randvoll.", undefined, ["1 + 2 = 3"])])
      : S("Zeige es für jeden Radius: Welche Zahl steht in jedem Volumen vor π · r³?", [intro("r"), tab(["Körper", "Zahl vor π · r³"], [
        ["Kegel", [frac(2, 3)]], ["Kugel", [frac(4, 3)]], ["Zylinder", [num(2, { width: 2, signed: false, decimal: false, mistakes: [mr(1, "Die Höhe des Zylinders ist 2 · r, nicht r.", 0)] })]],
      ]), enough],
        "Setze als Höhe 2 · r ein.", "Kegel: ein Drittel mal π mal r² mal Höhe. Kugel: vier Drittel mal π mal r³.",
        [wl("Kegel", "⅓ · π · r² · 2r = ⅔ · π · r³"), wl("Kugel", "⁴⁄₃ · π · r³"), wl("Zylinder", "π · r² · 2r = 2 · π · r³"), wl("Archimedes", "Die Zahlen stehen im Verhältnis 1 : 2 : 3. Der Zylinder wird genau randvoll.", undefined, ["⅔ + ⁴⁄₃ = 2"])]);
    const transfer = S(`Ein anderer Satz dieser drei Körper hat einen unbekannten Radius. Der Kegel fasst ${fmt(V)} cm³. Wie viel fassen Kugel und Zylinder?`, [line("Kugel: ", num(2 * V, { width: 5, unit: "cm³", signed: false, mistakes: [mr(3 * V, "Das ist der Zylinder.", 0)] })), line("Zylinder: ", num(3 * V, { width: 5, unit: "cm³", signed: false, mistakes: [mr(2 * V, "Das ist die Kugel.", 0)] }))],
      "Brauchst du den Radius überhaupt?", "Wie oft passte der Kegel in die Kugel und in den Zylinder?",
      [wl("Verhältnis", "Kegel : Kugel : Zylinder = 1 : 2 : 3, bei jedem Radius.", undefined, [`2 · ${fmt(V)} = ${fmt(2 * V)} cm³`, `3 · ${fmt(V)} = ${fmt(3 * V)} cm³`])]);
    if (level === 1) return { steps: [first, estimate, ratio, transfer] };
    const why = S("Warum hängt das Verhältnis nicht vom Radius ab?", [pickOne(rng, "Alle drei Volumen sind ein festes Vielfaches von π · r³.", [
      ["Alle drei Körper haben dieselbe Grundfläche.", "Die Kugel hat keine Grundfläche."],
      ["Alle drei Körper haben dieselbe Oberfläche.", "Die Oberflächen sind verschieden."],
      ["Größere Radien ändern nur die Form, nicht das Volumen.", "Größere Radien ändern das Volumen sehr stark."],
    ], 0)], "Sieh dir an, wie r in den drei Formeln vorkommt.", "Schreibe alle drei Volumen mit r³.", [wl("Immer r³", "Beim Teilen der Volumen kürzt sich π · r³ weg. Übrig bleiben die Zahlen ⅔, ⁴⁄₃ und 2.")]);
    return { steps: [first, estimate, ratio, transfer, why] };
  }
  const Vz = 150 * pick(rng, Array.from({ length: 40 }, (_, i) => i + 2));
  return {
    steps: [
      guess(rng, "Die Kugel wird in den randvollen Zylinder gedrückt, Wasser läuft über. Wie viel Wasser bleibt darin?", ["Die Hälfte", "Ein Drittel", "Ein Viertel", "Fast nichts"], 1, [story, scene()]),
      S(`Der Zylinder fasst ${fmt(Vz)} cm³. Wie viel fasst die Kugel, und wie viel Wasser bleibt?`, [intro("r"), line("Kugel: ", num((2 * Vz) / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(Vz / 3, "Das ist der Kegel.", 0)] })), line("Wasser: ", num(Vz / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr((2 * Vz) / 3, "Das ist die Kugel. Gesucht ist das Wasser.", 0)] }))],
        "Schreibe die Volumen von Kugel und Zylinder mit r. Welchen Anteil hat die Kugel?", "Setze beim Zylinder h = 2r ein und vergleiche die beiden Formeln.",
        [wl("Anteil", "Zylinder: 2π · r³. Kugel: ⁴⁄₃ · π · r³. Das sind zwei Drittel.", undefined, [`2 · ${fmt(Vz)} : 3 = ${fmt((2 * Vz) / 3)} cm³`, `${fmt(Vz)} − ${fmt((2 * Vz) / 3)} = ${fmt(Vz / 3)} cm³`])]),
      S("Archimedes fand noch mehr: Vergleiche die Oberfläche der Kugel mit der Oberfläche des Zylinders (mit Boden und Deckel). Gib den Bruch gekürzt an.",
        [line("Kugel : Zylinder = ", { frac: { num: num(2, { width: 2, signed: false, decimal: false }), den: num(3, { width: 2, signed: false, decimal: false }), reduce: "remark" } } as never)],
        "Die Kugel hat die Oberfläche 4π · r². Aus welchen Teilen besteht die Oberfläche des Zylinders?", "Der Mantel ist 2π · r · 2r. Dazu kommen zwei Kreise.",
        [wl("Oberflächen", "Zylinder: Mantel 4π · r² und zwei Kreise 2π · r², zusammen 6π · r².", undefined, ["4π · r² : 6π · r² = 2 : 3"])]),
      S("Der Radius aller Körper wird verdoppelt. Wie viel mal so groß wird das Volumen der Kugel, wie viel mal so groß ihre Oberfläche?", [line("Volumen: ", num(8, { width: 2, signed: false, decimal: false, mistakes: [mr(4, "Das ist der Faktor für Flächen.", 0), mr(2, "Das ist der Faktor für den Radius.", 0)] })), line("Oberfläche: ", num(4, { width: 2, signed: false, decimal: false, mistakes: [mr(8, "Das ist der Faktor für das Volumen.", 0), mr(2, "Das ist der Faktor für den Radius.", 0)] }))],
        "Wie oft steht r in der Volumenformel als Faktor, wie oft in der Oberflächenformel?", "Setze 2r für r ein.",
        [wl("Faktoren", "Im Volumen steht r³, in der Oberfläche r².", undefined, ["2³ = 8", "2² = 4"])]),
    ],
  };
}

// ===========================================================================
// knobel-koerper-dose: Die beste Dose

function dose(level: Level, rng: Rng): Draft {
  const vol = pick(rng, [200, 250, 300, 330, 350, 400, 425, 450, 500, 550, 580, 600, 650, 700, 750, 800, 850, 900, 950, 1000, 1100, 1200, 1250, 1500, 1750, 2000]);
  const r0 = Math.cbrt(vol / (2 * PI));
  const h = (r: number) => vol / (PI * r * r), O = (r: number) => 2 * PI * r * r + (2 * vol) / r;
  const radii = [0.6, 0.8, 1.5].map((k) => Math.round(r0 * k * 10) / 10);
  const shapes = (): Content => solids([
    { shape: "cylinder", r: r0 * 0.6, h: h(r0 * 0.6), name: "schmal" },
    { shape: "cylinder", r: r0, h: h(r0), name: "mittel" },
    { shape: "cylinder", r: r0 * 1.6, h: h(r0 * 1.6), name: "flach" },
  ], { view: { az: 0, el: 14 }, alt: "Drei Dosen mit gleichem Inhalt: schmal und hoch, mittel, breit und flach" });
  const first = guess(rng, `Drei Dosen fassen alle ${fmt(vol)} cm³. Welche braucht am wenigsten Blech?`, ["Die schmale, hohe", "Die breite, flache", "Die mittlere", "Alle gleich viel"], 2, [shapes()]);
  const table = S("Berechne die Oberfläche jeder Dose. Runde auf ganze cm².", [text(`Jede Dose fasst ${fmt(vol)} cm³. Zur Oberfläche gehören Boden, Deckel und Mantel.`), tab(["Radius", "Höhe", "Oberfläche"], radii.map((r) => [`${fmt(r)} cm`, `${fmt(r1(h(r)))} cm`, [rgap(O(r), 0, [mr(2 * PI * r * h(r), "Das ist nur der Mantel. Dazu kommen Boden und Deckel.", 0), mr(PI * r * r + 2 * PI * r * h(r), "Die Dose hat Boden und Deckel, also zwei Kreise.", 0)], { unit: "cm²", width: 5, roundSlack: 6 })]]))],
    "Zwei Kreise und ein Mantel. Der Mantel ist abgewickelt ein Rechteck.", "Wie lang ist das Rechteck des Mantels?",
    [wl("Oberfläche", "O = 2π · r² + 2π · r · h.", undefined, radii.map((r) => `r = ${fmt(r)} cm: ≈ ${fmt(Math.round(O(r)))} cm²`))]);
  // beste Dose auf eine Nachkommastelle und die Schranke, unter die man kommen soll
  const best1 = Math.round(r0 * 10) / 10;
  const bound = Math.ceil(O(best1)) + 1;
  const example = best1;
  const search = S(`Finde selbst eine sehr sparsame Dose: Gib einen Radius an, mit dem weniger als ${fmt(bound)} cm² Blech nötig sind.`, [text(`Die Dose fasst ${fmt(vol)} cm³. Du darfst Kommazahlen benutzen.`),
    line("Radius: ", num(example, { width: 5, unit: "cm", signed: false, decimal: true, accept: `x > 0 and 6.283185307 * x^2 + ${2 * vol} / x < ${bound}`, acceptMessage: `Mit diesem Radius braucht die Dose ${fmt(bound)} cm² oder mehr. Rechne nach und probiere dazwischen.` }))],
    "Sieh dir deine Tabelle an. In welchem Bereich lohnt sich die Suche?", "Berechne die Oberfläche für Radien nahe bei deinem besten Wert aus der Tabelle. Die Höhe ist V : (π · r²).",
    [wl("Suchen", `Zum Beispiel r = ${fmt(example)} cm mit etwa ${fmt(Math.round(O(example)))} cm².`, undefined, [`h = ${fmt(vol)} : (π · ${fmt(example)}²) ≈ ${fmt(r1(h(example)))} cm`])]);
  if (level === 1) return { steps: [first, table, search] };
  const shape = S(`Die sparsamste Dose hat den Radius r ≈ ${fmt(best1)} cm. Wie hoch ist sie, und wie oft passt der Radius in die Höhe? Runde die Höhe auf Zehntel und das Verhältnis auf ganze Zahlen.`, [line("Höhe: ", rgap(h(best1), 1, [mr(vol / (PI * best1), "Die Grundfläche ist π mal r zum Quadrat.", 0)], { unit: "cm", width: 5, roundSlack: 1 })), line("Höhe : Radius ≈ ", num(2, { width: 2, signed: false, decimal: false, mistakes: [mr(1, "Vergleiche die Höhe mit dem Radius, nicht mit dem Durchmesser.", 0)] }))],
    "Stelle V = π · r² · h nach h um.", "Teile dann die Höhe durch den Radius.",
    [wl("Entdeckung", "Die beste Dose ist so hoch wie breit: h ≈ 2r.", undefined, [`h = ${fmt(vol)} : (π · ${fmt(best1)}²) ≈ ${fmt(r1(h(best1)))} cm`, `${fmt(r1(h(best1)))} : ${fmt(best1)} ≈ 2`])]);
  if (level === 2) return { steps: [first, table, search, shape] };
  const real = Math.round(r0 * 0.77 * 10) / 10;
  const more = 100 * (O(real) / O(r0) - 1);
  const cost = S(`Echte Getränkedosen sind schlanker. Eine Dose mit ${fmt(vol)} cm³ hat den Radius ${fmt(real)} cm. Wie viel Prozent mehr Blech braucht sie als die beste Dose mit r = ${fmt(best1)} cm? Runde auf ganze Prozent.`, [line("mehr: ", rgap(more, 0, [mr(100 * (1 - O(r0) / O(real)), "Der Grundwert ist die Oberfläche der besten Dose.", 0)], { unit: "%", width: 4, roundSlack: 1 }))],
    "Berechne beide Oberflächen. Welche ist der Grundwert?", "Teile den Unterschied durch die Oberfläche der besten Dose.",
    [wl("Mehrverbrauch", "Vergleiche mit der besten Dose als Grundwert.", undefined, [`${fmt(Math.round(O(real)))} : ${fmt(Math.round(O(r0)))} ≈ ${fmt(r1(O(real) / O(r0)))}`, `≈ ${fmt(Math.round(more))} % mehr`])]);
  const why = S("Warum baut man trotzdem schlanke Dosen?", [pickOne(rng, "Sie liegen gut in der Hand, und wenig mehr Blech kostet wenig.", [
    ["Schlanke Dosen fassen bei gleichem Blech mehr Inhalt.", "Bei gleichem Inhalt braucht die schlanke Dose mehr Blech."],
    ["Nur bei schlanken Dosen stimmt die Volumenformel.", "Die Formel gilt für jeden Zylinder."],
    ["Die Rechnung gilt nur für sehr große Dosen.", "Das Verhältnis h = 2r gilt bei jedem Inhalt."],
  ], 0)], "Was ist an einer Dose neben dem Material noch wichtig?", "Denk an Trinken, Stapeln und Verkaufen.", [wl("Mehr als Material", "Nah am Optimum ändert sich die Oberfläche nur wenig. Deshalb darf man die Form aus anderen Gründen wählen.")]);
  return { steps: [first, table, search, shape, cost, why] };
}

// ===========================================================================
// knobel-koerper-kegelglas: Das halb volle Kegelglas

const FILL1: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]];
const FILL2: [number, number][] = [[1, 5], [2, 5], [3, 5], [4, 5], [3, 10]];
const WORD: Record<string, string> = { "1/2": "der Hälfte", "1/3": "einem Drittel", "2/3": "zwei Dritteln", "1/4": "einem Viertel", "3/4": "drei Vierteln", "1/5": "einem Fünftel", "2/5": "zwei Fünfteln", "3/5": "drei Fünfteln", "4/5": "vier Fünfteln", "3/10": "drei Zehnteln" };

function kegelglas(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const [sn, sd] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [1, 5], [3, 4]]);
    const share = sn / sd, f = Math.cbrt(share);
    const shName = sn === 1 && sd === 2 ? "die Hälfte" : `${sn}/${sd}`;
    const H = pick(rng, [8, 9, 10, 12, 15]);
    const opts = [Math.round(100 * share), Math.round(100 * f) - 12, Math.round(100 * f), Math.min(97, Math.round(100 * f) + 9)];
    const uniq = [...new Set(opts)].sort((x, y) => x - y).map((v) => `etwa ${v} % der Höhe`);
    return {
      steps: [
        guess(rng, `Das Glas soll ${shName} dessen enthalten, was hineinpasst. Wie hoch musst du füllen?`, uniq, uniq.indexOf(`etwa ${Math.round(100 * f)} % der Höhe`), [glassFig(0.5, "?")]),
        S(`Berechne die Füllhöhe in Prozent der Glashöhe. Runde auf ganze Prozent.`,
          [text("Die Flüssigkeit bildet wieder einen Kegel. Ist er f mal so hoch wie das Glas, dann ist er auch f mal so breit."), line("Füllhöhe: ", rgap(100 * f, 0, [mr(100 * share, "Der Anteil der Höhe ist nicht der Anteil des Volumens. Höhe und Breite wachsen beide.", 0), mr(100 * Math.sqrt(share), "Der kleine Kegel ist in drei Richtungen kleiner, nicht nur in zwei.", 0)], { unit: "%", width: 4 }))],
          "Wenn Radius und Höhe beide f mal so groß sind, wie viel mal so groß ist das Volumen?", "Gesucht ist die Zahl f, deren dritte Potenz der gewünschte Anteil ist.",
          [wl("Dritte Wurzel", `f³ = ${sn}/${sd}`, undefined, [`f = ³√(${sn}/${sd}) ≈ ${fmt(Math.round(1000 * f) / 1000)}`, `≈ ${fmt(Math.round(100 * f))} % der Höhe`])]),
        S(`Das Glas ist ${H} cm hoch. Wie hoch steht die Flüssigkeit dann? Runde auf Zehntel.`, [glassFig(f, "?"), line("Füllhöhe: ", rgap(f * H, 1, [mr(share * H, "Das wäre der Anteil des Volumens mal die Höhe.", 0)], { unit: "cm", width: 5, roundSlack: 1 }))],
          "Welcher Anteil der Höhe ist das?", "Rechne den Prozentsatz der Höhe in Zentimeter um.", [wl("Höhe", "Anteil der Höhe mal Glashöhe.", undefined, [`${fmt(Math.round(f * 1000) / 1000)} · ${H} cm ≈ ${fmt(r1(f * H))} cm`])]),
        S("Warum steht die Flüssigkeit so hoch?", [pickOne(rng, "Unten ist das Glas schmal, die Menge sitzt vor allem oben.", [
          ["Unten ist das Glas breit, deshalb steigt der Spiegel langsam.", "Das Glas ist unten eine Spitze."],
          ["Das Volumen wächst nur mit dem Quadrat der Höhe.", "Beim Kegel wachsen Radius, Radius und Höhe. Zähle die Faktoren."],
          ["Ein Kegel fasst ein Drittel eines Zylinders, das verschiebt den Spiegel.", "Der Faktor ein Drittel steht im vollen und im gefüllten Kegel."],
        ], 0)], "Wie ändert sich die Breite des Glases von unten nach oben?", "Vergleiche die obere und die untere Hälfte.", [wl("Form", "Das Volumen wächst mit der dritten Potenz der Höhe. Die oberen Zentimeter fassen viel mehr als die unteren.")]),
      ],
    };
  }
  const [n, d] = pick(rng, level === 1 ? FILL1 : FILL2);
  const f = n / d;
  const pctTrue = 100 * f ** 3;
  const opts = [...new Set([r1(100 * f), r1(100 * f * f), r1(pctTrue)])];
  const options = [...opts.map((v) => `etwa ${fmt(v)} %`), "Das hängt von der Breite des Glases ab"];
  const intro = text(`Ein Cocktailglas ist ein Kegel mit der Spitze unten. Es ist bis zu ${WORD[`${n}/${d}`]} seiner Höhe gefüllt.`);
  const vermutung = guess(rng, "Wie viel Prozent der vollen Menge sind im Glas?", options, options.indexOf(`etwa ${fmt(r1(pctTrue))} %`), [intro, glassFig(f, `${n}/${d} · h`)]);
  const scaleStep = S(`Die Flüssigkeit ist ein kleiner Kegel. Wie oft ist jedes seiner Maße kleiner als beim Glas? Berechne den Anteil am Volumen als Bruch.`,
    [glassFig(f, `${n}/${d} · h`), text("Gib den gekürzten Bruch an."), line("Anteil = ", { frac: { num: num(n ** 3, { width: 4, signed: false, decimal: false }), den: num(d ** 3, { width: 5, signed: false, decimal: false }), reduce: "remark" } } as never)],
    "Radius und Höhe sind beide kleiner geworden. Wie oft kommt jedes Maß in der Kegelformel vor?", "In V = ⅓ · π · r² · h steht der Faktor dreimal.",
    [wl("Ähnlichkeit", `Radius und Höhe sind ${n}/${d} so groß. Das Volumen ist dann (${n}/${d})³ so groß.`, undefined, [`(${n}/${d})³ = ${n ** 3}/${d ** 3}`])]);
  const pctStep = S("Wie viel Prozent sind das? Runde auf Zehntel.", [line("Anteil: ", rgap(pctTrue, 1, [mr(100 * f, "Das ist der Anteil der Höhe.", 0)], { unit: "%", width: 5, roundSlack: 1 }))],
    "Rechne den Bruch in eine Prozentzahl um.", "Teile den Zähler durch den Nenner.", [wl("Prozent", "Bruch als Dezimalzahl, mal 100.", undefined, [`${n ** 3} : ${d ** 3} ≈ ${fmt(r1(pctTrue))} %`])]);
  if (level === 1) {
    const ml = d ** 3 * pick(rng, [2, 3, 4, 5]);
    return {
      steps: [vermutung, scaleStep, pctStep,
        S(`In das volle Glas passen ${fmt(ml)} ml. Wie viel ist jetzt darin?`, [line("Inhalt: ", num((ml * n ** 3) / d ** 3, { width: 5, unit: "ml", signed: false, mistakes: [mr((ml * n) / d, "Das wäre der Anteil der Höhe.", 0)] }))],
          "Nimm den Anteil aus dem vorigen Schritt.", "Berechne diesen Bruchteil der vollen Menge.", [wl("Inhalt", "Anteil mal volle Menge.", undefined, [`${fmt(ml)} : ${d ** 3} · ${n ** 3} = ${fmt((ml * n ** 3) / d ** 3)} ml`])]),
      ],
    };
  }
  const R = pick(rng, [3, 4, 5, 6]), H = pick(rng, [10, 15, 20]);
  const part = (PI * (R * f) ** 2 * H * f) / 3;
  return {
    steps: [vermutung, scaleStep, pctStep,
      S(`Das Glas ist ${H} cm hoch und oben ${2 * R} cm breit. Wie viel ist jetzt darin? Runde auf Zehntel.`, [line("Inhalt: ", rgap(part, 1, [mr((PI * R * R * H * f) / 3, "Nur die Höhe wurde verkleinert. Der Radius des kleinen Kegels ist auch kleiner.", 0), mr(PI * (R * f) ** 2 * H * f, "Beim Kegel kommt der Faktor ein Drittel dazu.", 0)], { unit: "cm³", width: 6, roundSlack: 1 }))],
        "Welche Maße hat der kleine Kegel?", "Berechne Radius und Höhe der Flüssigkeit und setze in die Kegelformel ein.",
        [wl("Kleiner Kegel", "Beide Maße mit dem Anteil der Höhe.", undefined, [`⅓ · π · ${fmt(Math.round(R * f * 100) / 100)}² · ${fmt(Math.round(H * f * 100) / 100)} ≈ ${fmt(r1(part))} cm³`])]),
    ],
  };
}

// ===========================================================================
// knobel-koerper-pyramiden: Pyramiden im Würfel

function pyramiden(level: Level, rng: Rng): Draft {
  const fracGap = (z: number, n: number) => ({ frac: { num: num(z, { width: 2, signed: false, decimal: false }), den: num(n, { width: 2, signed: false, decimal: false }), reduce: "remark" } }) as never;
  if (level === 1) {
    const a = 3 * pick(rng, Array.from({ length: 20 }, (_, i) => i + 1));
    const one = solids([ghostCube, cornerPyramid(PYR[0], "accent")], { spread: false, alt: "Würfel mit einer Pyramide: Spitze in einer Ecke, Grundfläche oben" });
    const all = solids([cornerPyramid(PYR[0], "accent"), cornerPyramid(PYR[1], "coral"), cornerPyramid(PYR[2], "gold")], { spread: false });
    return {
      steps: [
        guess(rng, "Die Pyramide hat ihre Spitze in einer Ecke des Würfels und als Grundfläche eine ganze Seite gegenüber. Wie viele solcher Pyramiden füllen den Würfel?", ["2", "3", "4", "6"], 1, [one, text("Du kannst den Würfel drehen.")]),
        S("Alle Pyramiden haben dieselbe Spitze. Jede bekommt eine andere Seite als Grundfläche. Wie viele Pyramiden passen so zusammen?",
          [one, line("Anzahl: ", num(3, { width: 2, signed: false, decimal: false, mistakes: [mr(6, "An den drei Seiten, die die Spitze berühren, entsteht keine Pyramide.", 0), mr(2, "Zähle die Seiten, die die Spitze nicht berühren.", 0)] }))],
          "Wie viele Seiten des Würfels berühren die Spitze, wie viele nicht?", "Liegt die Spitze auf einer Seite, hat die Pyramide darüber keine Höhe.",
          [{ ...wl("Drei Pyramiden", "Drei Seiten berühren die Spitze nicht. Zu jeder gehört eine Pyramide, und alle drei sind gleich."), show: [all] }]),
        S(`Der Würfel hat die Kante ${a} cm. Wie groß ist eine Pyramide, und mit welchem Bruch nimmst du G · h mal, um ihr Volumen zu bekommen?`,
          [line("Eine Pyramide: ", num(a ** 3 / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a ** 3, "Das ist der ganze Würfel.", 0), mr(a ** 3 / 2, "Es sind drei gleiche Pyramiden.", 0)] })), line("V = ", fracGap(1, 3), " · G · h")],
          "Der Würfel ist in gleich große Teile zerlegt. Wie groß ist jeder?", `Vergleiche eine Pyramide mit G · h = ${fmt(a ** 3)} cm³.`,
          [wl("Die Formel", "G ist eine Würfelseite, h ist die Würfelkante. G · h ist der ganze Würfel, eine Pyramide ein Drittel davon.", undefined, [`${fmt(a ** 3)} : 3 = ${fmt(a ** 3 / 3)} cm³`, "V = ⅓ · G · h"])]),
      ],
    };
  }
  if (level === 2) {
    const a = 6 * pick(rng, Array.from({ length: 20 }, (_, i) => i + 1));
    const M: Vec3 = [0.5, 0.5, 0.5];
    const center = solids([ghostCube, poly([V[0], V[1], V[2], V[3], M], [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], "coral")], { spread: false, alt: "Würfel mit einer Pyramide: Grundfläche unten, Spitze in der Würfelmitte" });
    return {
      steps: [
        guess(rng, "Jetzt liegt die Spitze genau in der Mitte des Würfels. Die Grundfläche ist eine Seite. Wie viele solcher Pyramiden füllen den Würfel?", ["3", "4", "6", "8"], 2, [center]),
        S(`Der Würfel hat die Kante ${a} cm. Zähle die Pyramiden und bestimme Höhe und Volumen einer Pyramide, ohne eine Pyramidenformel.`,
          [center, line("Anzahl: ", num(6, { width: 2, signed: false, decimal: false, mistakes: [mr(3, "Jetzt berührt keine Seite die Spitze.", 0)] })), line("Höhe: ", num(a / 2, { width: 3, unit: "cm", signed: false, mistakes: [mr(a, "Die Spitze liegt in der Mitte, nicht auf der Gegenseite.", 0)] })), line("Volumen: ", num(a ** 3 / 6, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a ** 3 / 3, "Teile durch die Zahl der Pyramiden.", 0)] }))],
          "Zu welchen Seiten gehört eine Pyramide?", "Die Höhe geht von der Mitte senkrecht zu einer Seite.",
          [wl("Sechs Pyramiden", "Jede der sechs Seiten bekommt eine Pyramide.", undefined, [`h = ${a} : 2 = ${a / 2} cm`, `V = ${fmt(a ** 3)} : 6 = ${fmt(a ** 3 / 6)} cm³`])]),
        S("Passt das zur Formel V = k · G · h? Bestimme den Bruch k.", [text(`G = ${a} · ${a} cm², h = ${fmt(a / 2)} cm, V = ${fmt(a ** 3 / 6)} cm³.`), line("k = ", fracGap(1, 3))],
          "Teile das Volumen durch G · h.", "Berechne zuerst G · h und vergleiche.", [wl("Dasselbe k", "Auch diese ganz andere Pyramide hat ein Drittel von G · h.", undefined, [`G · h = ${fmt(a ** 3 / 2)} cm³`, `${fmt(a ** 3 / 6)} : ${fmt(a ** 3 / 2)} = 1/3`])]),
      ],
    };
  }
  const a = 3 * pick(rng, Array.from({ length: 20 }, (_, i) => i + 1));
  const tet = solids([ghostCube, TETRA], { spread: false, alt: "Würfel, in dem ein Körper aus vier gleichseitigen Dreiecken steckt" });
  return {
    steps: [
      guess(rng, "Verbindest du vier passende Ecken eines Würfels, entsteht ein Körper aus vier gleichseitigen Dreiecken. Welchen Anteil des Würfels füllt er?", ["Die Hälfte", "Ein Drittel", "Ein Viertel", "Ein Sechstel"], 1, [tet, text("Du kannst den Würfel drehen.")]),
      S(`Neben dem Körper bleiben gleiche Pyramiden übrig. Wie viele sind es, und wie groß ist eine? Der Würfel hat die Kante ${a} cm.`,
        [tet, line("Anzahl der Pyramiden: ", num(4, { width: 2, signed: false, decimal: false, mistakes: [mr(8, "Vier Ecken gehören zum Körper selbst. Nur an den anderen bleibt etwas übrig.", 0), mr(6, "Zähle die Ecken des Würfels, die nicht zum Körper gehören.", 0)] })), line("Eine Pyramide: ", num(a ** 3 / 6, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a ** 3 / 3, "Die Grundfläche ist nur die halbe Seite des Würfels, ein Dreieck.", 0), mr(a ** 3 / 2, "Bei der Pyramide fehlt der Faktor ein Drittel.", 0)] }))],
        "Schau dir die Ecken des Würfels an, die nicht zum Körper gehören.", "Die Grundfläche ist ein halbes Quadrat, die Höhe eine Würfelkante. Es gilt V = ⅓ · G · h.",
        [wl("Vier Ecken", "An jeder freien Ecke sitzt eine Pyramide mit drei rechten Winkeln.", undefined, [`G = ${a} · ${a} : 2 = ${fmt((a * a) / 2)} cm²`, `V = ⅓ · ${fmt((a * a) / 2)} · ${a} = ${fmt(a ** 3 / 6)} cm³`])]),
      S("Wie groß ist der Körper in der Mitte, und welcher Anteil des Würfels ist das?", [line("Volumen: ", num(a ** 3 / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a ** 3 - a ** 3 / 6, "Es sind mehrere Pyramiden abzuziehen.", 0), mr((4 * a ** 3) / 6, "Das sind die Pyramiden zusammen. Gesucht ist der Rest.", 0)] })), line("Anteil: ", fracGap(1, 3))],
        "Ziehe vom Würfel alle Ecken ab.", "Würfel minus Anzahl mal eine Pyramide.",
        [wl("Rest", "Würfel minus vier Ecken.", undefined, [`${fmt(a ** 3)} − 4 · ${fmt(a ** 3 / 6)} = ${fmt(a ** 3 / 3)} cm³`, "Das ist ein Drittel des Würfels."])]),
    ],
  };
}

// ===========================================================================

export const knobelK10KoerperBlocks: BlockDef[] = [
  block("knobel-koerper-archimedes", archimedes),
  block("knobel-koerper-dose", dose),
  block("knobel-koerper-kegelglas", kegelglas),
  block("knobel-koerper-pyramiden", pyramiden),
];
