// Klasse 10 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Körperberechnungen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Zahlenlücken mit Rundungsvorgabe (Taschenrechner) und Auswahl mit Rückmeldung.
// Würfelgebäude (Zahlenraster mit Ansichtenprüfung) fehlt, denn dafür gibt es noch keine Prüffunktion.

import type { BlockDef, Level, Rng, WorkedLine } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, tab, text, wl } from "./util-knobel-k10";

const PI = Math.PI;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
// knobel-koerper-archimedes: Archimedes' Lieblingsfigur

function archimedes(level: Level, rng: Rng): Draft {
  const intro = (r: string) => text(`Eine Kugel mit dem Radius ${r} passt genau in einen Zylinder mit dem Radius ${r} und der Höhe 2 · ${r}. Ein Kegel hat dieselbe Grundfläche und dieselbe Höhe wie der Zylinder.`);
  const W = pick(rng, [150, 240, 300, 420, 600, 750, 900, 1200, 1800]);
  const same = () => pickOne(rng, `${fmt(2 * W)} cm³`, [
    [`${fmt(3 * W)} cm³`, "Das wäre das Volumen des Zylinders. Die Kugel fasst weniger als der Zylinder."],
    [`${fmt(W / 2)} cm³`, "Die Kugel fasst mehr als der Kegel, nicht weniger. Wie oft passt der Kegel in die Kugel?"],
    [`${fmt(4 * W)} cm³`, "So viel fasst die Kugel nicht. Wie oft passt der Kegel in die Kugel, wie oft in den Zylinder?"],
  ], 0);
  // Neues Beispiel ohne Aussage über den Radius: W kann kleiner sein als der Kegel davor
  const again = (hint: string, hintRetry: string, worked: WorkedLine[]) => ({
    ...S(`Ein neues Beispiel. Der Kegel fasst ${fmt(W)} cm³. Wie viel fasst die Kugel, die genau in den passenden Zylinder passt?`, [same()], hint, hintRetry, worked),
    keyInstruction: `Bei einem größeren Radius fasst der Kegel ${fmt(W)} cm³. Wie viel fasst die Kugel, die genau in den passenden Zylinder passt?`,
  });
  if (level === 1) {
    const r = pick(rng, Array.from({ length: 24 }, (_, i) => i + 2));
    const vK = (PI * r * r * 2 * r) / 3, vG = (4 * PI * r ** 3) / 3, vZ = PI * r * r * 2 * r;
    return {
      steps: [
        S("Berechne die drei Volumen. Runde auf Zehntel.", [intro(`${r} cm`), tab(["Körper", "Volumen"], [
          ["Kegel", [rgap(vK, 1, [mr(vZ, "Das ist der Wert für den Zylinder. Beim Kegel kommt der Faktor ein Drittel dazu.", 0)], { unit: "cm³", width: 6 })]],
          ["Kugel", [rgap(vG, 1, [mr(PI * r ** 3, "Prüfe die Formel für die Kugel: Es fehlt der Faktor vier Drittel.", 1)], { unit: "cm³", width: 6 })]],
          ["Zylinder", [rgap(vZ, 1, [mr(vZ / 3, "Das ist der Wert für den Kegel. Der Zylinder hat keinen Faktor ein Drittel.", 2)], { unit: "cm³", width: 6 })]],
        ])],
          "Kegel: ein Drittel mal Grundfläche mal Höhe. Kugel: vier Drittel mal π mal r hoch drei. Zylinder: Grundfläche mal Höhe. Die Höhe von Kegel und Zylinder ist 2r.", `Der Radius ist ${r} cm, die Höhe ${2 * r} cm. Setze in die drei Formeln ein.`,
          [wl("Kegel", "V = ⅓ · π · r² · h mit h = 2r.", undefined, [`⅓ · π · ${r}² · ${2 * r} ≈ ${fmt(r1(vK))} cm³`]), wl("Kugel", "V = ⁴⁄₃ · π · r³.", undefined, [`⁴⁄₃ · π · ${r}³ ≈ ${fmt(r1(vG))} cm³`]), wl("Zylinder", "V = π · r² · h mit h = 2r.", undefined, [`π · ${r}² · ${2 * r} ≈ ${fmt(r1(vZ))} cm³`])]),
        S("Wie viele Kegel passen dem Volumen nach in die Kugel, wie viele in den Zylinder? Runde auf ganze Zahlen.", [line("Kegel in der Kugel: ", num(2, { width: 2, signed: false, decimal: false, mistakes: [mr(3, "So viele Kegel passen in den Zylinder.", 0)] })),
          line("Kegel im Zylinder: ", num(3, { width: 2, signed: false, decimal: false, mistakes: [mr(2, "So viele Kegel passen in die Kugel.", 0)] }))],
          "Wie oft passt der Kegel in die Kugel, wie oft in den Zylinder?", "Wie oft passt das Volumen des Kegels in das der Kugel?",
          [wl("Verhältnis", "Kegel : Kugel : Zylinder = 1 : 2 : 3.", undefined, [`${fmt(r1(vG))} : ${fmt(r1(vK))} ≈ 2`, `${fmt(r1(vZ))} : ${fmt(r1(vK))} ≈ 3`])]),
        again("In welchem Verhältnis stehen Kegel, Kugel und Zylinder?", "Wie oft passt der Kegel in die Kugel?",
          [wl("Immer gleich", "Alle drei Volumen sind ein Vielfaches von π · r³. Die Vielfachen sind 2/3, 4/3 und 2. Das Verhältnis ist deshalb immer 1 : 2 : 3.")]),
      ],
    };
  }
  if (level === 2) {
    const r = pick(rng, Array.from({ length: 20 }, (_, i) => 3 * (i + 1)));
    const vK = (2 * r ** 3) / 3, vG = (4 * r ** 3) / 3, vZ = 2 * r ** 3;
    return {
      steps: [
        S("Berechne die drei Volumen als Vielfache von π.", [intro(`${r} cm`), tab(["Körper", "Volumen"], [
          ["Kegel", [num(vK, { width: 4, signed: false, decimal: false, unit: "· π cm³", mistakes: [mr(vZ, "Das ist der Wert für den Zylinder. Beim Kegel kommt der Faktor ein Drittel dazu.", 0)] })]],
          ["Kugel", [num(vG, { width: 4, signed: false, decimal: false, unit: "· π cm³", mistakes: [mr(r ** 3, "Prüfe die Formel für die Kugel: Es fehlt der Faktor vier Drittel.", 0)] })]],
          ["Zylinder", [num(vZ, { width: 4, signed: false, decimal: false, unit: "· π cm³", mistakes: [mr(vK, "Das ist der Wert für den Kegel.", 2)] })]],
        ])],
          "Gehe nach den Formeln vor und lass π stehen: Kegel ⅓ · r² · h, Kugel ⁴⁄₃ · r³, Zylinder r² · h. Die Höhe ist 2r.", `Der Radius ist ${r} cm, die Höhe ${2 * r} cm.`,
          [wl("Kegel", "V = ⅓ · π · r² · h mit h = 2r.", undefined, [`⅓ · ${r}² · ${2 * r} = ${vK}, also ${vK} · π`]), wl("Kugel", "V = ⁴⁄₃ · π · r³.", undefined, [`⁴⁄₃ · ${r}³ = ${vG}, also ${vG} · π`]), wl("Zylinder", "V = π · r² · h mit h = 2r.", undefined, [`${r}² · ${2 * r} = ${vZ}, also ${vZ} · π`])]),
        S("Kürze die Verhältnisse. Kegel : Kugel : Zylinder = 1 : □ : □", [text("Teile alle drei Volumen durch das Volumen des Kegels."), line("Kegel : Kugel : Zylinder = 1 : ", num(2, { width: 2, signed: false, decimal: false, mistakes: [mr(3, "Das ist die Zahl für den Zylinder.", 0)] }), " : ", num(3, { width: 2, signed: false, decimal: false, mistakes: [mr(2, "Das ist die Zahl für die Kugel.", 0)] }))],
          "Wie oft passt das Volumen des Kegels in das der Kugel? Wie oft in das des Zylinders?", "Was passiert mit dem Faktor π, wenn du die Volumen durcheinander teilst?",
          [wl("Verhältnis", "Das π und der Faktor r³ kürzen sich: Kegel : Kugel : Zylinder = 1 : 2 : 3.", undefined, [`${vG} : ${vK} = 2`, `${vZ} : ${vK} = 3`])]),
        again("In welchem Verhältnis stehen Kegel, Kugel und Zylinder?", "Wie oft passt der Kegel in die Kugel?",
          [wl("Immer gleich", "Alle drei Volumen sind ein Vielfaches von π · r³. Das Verhältnis ändert sich nie.")]),
      ],
    };
  }
  const Vz = pick(rng, [300, 600, 900, 1200, 1500, 1800, 2400, 3000, 4500]);
  return {
    steps: [
      S("Schreibe die drei Volumen mit π · r³ als Einheit. Wie viele Drittel von π · r³ sind es?", [intro("r"), text("Alle Volumen sind ein Vielfaches von ⅓ · π · r³. Wie viele dieser Drittel sind es?"),
        line("Der Kegel hat ", num(2, { width: 2, signed: false, decimal: false, mistakes: [mr(1, "Setze beim Kegel h = 2r in die Formel ein und fasse zusammen.", 0)] }), " Drittel von π · r³."),
        line("Die Kugel hat ", num(4, { width: 2, signed: false, decimal: false, mistakes: [mr(3, "Schreibe die Formel der Kugel als Vielfaches von ein Drittel.", 0)] }), " Drittel von π · r³."),
        line("Der Zylinder hat ", num(6, { width: 2, signed: false, decimal: false, mistakes: [mr(2, "Setze beim Zylinder h = 2r ein und schreibe das Ergebnis in Dritteln.", 2)] }), " Drittel von π · r³.")],
        "Was ergibt sich, wenn du in jeder Formel die Höhe 2r einsetzt?", "Wie schreibst du 2 · π · r³ in Dritteln von π · r³?",
        [wl("Kegel", "⅓ · π · r² · 2r = ²⁄₃ · π · r³, das sind 2 Drittel.", undefined, ["Kegel: 2"]), wl("Kugel", "⁴⁄₃ · π · r³, das sind 4 Drittel.", undefined, ["Kugel: 4"]), wl("Zylinder", "π · r² · 2r = 2 · π · r³ = ⁶⁄₃ · π · r³.", undefined, ["Zylinder: 6"])]),
      S(`Der Zylinder, in den die Kugel genau passt, fasst ${fmt(Vz)} cm³. Wie viel fassen Kugel und Kegel?`, [line("Die Kugel fasst ", num((2 * Vz) / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(Vz / 3, "Das ist das Volumen des Kegels.", 0)] })), line("Der Kegel fasst ", num(Vz / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr((2 * Vz) / 3, "Das ist das Volumen der Kugel.", 0)] }))],
        "Wie viele Drittel von π · r³ hat der Zylinder, wie viele Kugel und Kegel?", "Wenn der Zylinder 6 Drittel hat, wie viel ist ein Drittel?",
        [wl("Verhältnis", "Kegel : Kugel : Zylinder = 2 : 4 : 6 Drittel, also 1 : 2 : 3.", undefined, [`Kegel: ${fmt(Vz)} : 3 = ${fmt(Vz / 3)} cm³`, `Kugel: 2 · ${fmt(Vz)} : 3 = ${fmt((2 * Vz) / 3)} cm³`])]),
      S("Der Radius wird verdoppelt. Das Volumen der Kugel wird um welchen Faktor größer?", [line("Faktor: ", num(8, { width: 2, signed: false, decimal: false, mistakes: [mr(4, "Das wäre der Faktor für die Oberfläche, die mit r² wächst. Das Volumen wächst mit r³.", 0), mr(2, "Das ist der Faktor für den Radius selbst. Im Volumen steht r³.", 0)] }))],
        "Wie oft kommt der Radius im Volumen als Faktor vor?", "Das Volumen enthält r³. Setze 2r ein: (2r)³.",
        [wl("Verdoppelter Radius", "Setzt man 2r ein, wird aus r³ der Term (2r)³ = 8r³. Das Volumen wird 8-mal so groß.", undefined, ["2³ = 8"])]),
      again("In welchem Verhältnis stehen Kegel, Kugel und Zylinder?", "Wie oft passt der Kegel in die Kugel?",
          [wl("Immer gleich", "Das Verhältnis Kegel : Kugel : Zylinder ist 1 : 2 : 3, bei jedem Radius.")]),
    ],
  };
}

// ===========================================================================
// knobel-koerper-dose: Die beste Dose

function dose(level: Level, rng: Rng): Draft {
  const V = pick(rng, [250, 330, 400, 500, 600, 750, 1000, 1250, 1500, 2000]);
  const r0 = Math.cbrt(V / (2 * PI));
  const m = Math.round(r0);
  const h = (r: number) => V / (PI * r * r), O = (r: number) => 2 * PI * r * r + (2 * V) / r;
  const rs = retry(() => {
    const off = pick(rng, [[-1, 0, 1], [-1, 0, 2], [-2, 0, 1], [-2, -1, 1]]);
    const r = off.map((o) => m + o);
    if (!r.every((x) => x >= 2)) return null;
    // die kleinste Oberfläche muss sich sichtbar von der zweitkleinsten unterscheiden
    const [low, next] = r.map(O).sort((x, y) => x - y);
    return next - low >= 2 ? r : null;
  });
  const best = rs.reduce((b, r) => (O(r) < O(b) ? r : b), rs[0]);
  const rowsTable = rs.map((r) => [`${r} cm`, [rgap(h(r), 1, [mr(V / (PI * r), "Das wäre ohne Quadrat im Nenner gerechnet. Die Grundfläche ist π mal r zum Quadrat.", 0)], { unit: "cm", width: 5 })],
    [rgap(O(r), 0, [mr(2 * PI * r * h(r), "Das ist nur die Mantelfläche. Dazu kommen Deckel und Boden.", 0), mr(PI * r * r + 2 * PI * r * h(r), "Es fehlt eine Kreisfläche: Die Dose hat Deckel und Boden.", 0)], { unit: "cm²", width: 5, roundSlack: 3 })]]);
  const first = S(`Eine zylinderförmige Dose soll genau ${fmt(V)} cm³ fassen. Berechne zu jedem Radius die Höhe und die Oberfläche der Dose. Runde die Höhe auf Zehntel und die Oberfläche auf ganze cm² (Abweichungen von wenigen cm² durch Rundung sind in Ordnung).`,
    [text("Die Oberfläche (Material) besteht aus Boden, Deckel und Mantel."), tab(["Radius", "Höhe", "Oberfläche"], rowsTable)],
    "Höhe: V = π · r² · h nach h umstellen. Oberfläche: Boden, Deckel und Mantel. Rechne für die Oberfläche am besten mit der genauen Höhe.", "Wie wird aus V = π · r² · h die Höhe h?",
    [wl("Höhe", "V = π · r² · h wird nach h aufgelöst.", undefined, rs.map((r) => `${fmt(V)} : (π · ${r}²) ≈ ${fmt(r1(h(r)))} cm (r = ${r} cm)`)), wl("Oberfläche", "O = Boden + Deckel + Mantel = 2π r² + 2π r h.", undefined, rs.map((r) => `O ≈ ${fmt(Math.round(O(r)))} cm² (r = ${r} cm)`))]);
  const second = S("Bei welchem der Radien braucht die Dose am wenigsten Material?", [pickOne(rng, `r = ${best} cm`, rs.filter((r) => r !== best).map((r): [string, string] => [`r = ${r} cm`, `Bei r = ${r} cm sind es ${fmt(Math.round(O(r)))} cm². Das ist nicht die kleinste Oberfläche der Tabelle.`]), 0, 3)],
    "Vergleiche die drei Oberflächen.", "Weniger Material heißt kleinere Oberfläche.", [wl("Vergleichen", `Die kleinste Oberfläche in der Tabelle hat der Radius ${best} cm.`)]);
  if (level === 1) return { steps: [first, second] };
  const third = S("Berechne den Radius, bei dem die Oberfläche am kleinsten wird. Runde auf Zehntel.", [text(`Hilfe: Bei der besten Dose ist die Höhe so groß wie der Durchmesser, also h = 2r. Dann ist V = π · r² · 2r = 2 · π · r³.`),
    line("Bester Radius: ", rgap(r0, 1, [mr(best, "Das ist der beste Radius der Tabelle. Der genaue Wert liegt etwas daneben, rechne ihn aus.", 0), mr(Math.sqrt(V / (2 * PI)), "Du hast eine Quadratwurzel gezogen. Bei r hoch drei brauchst du die dritte Wurzel.", 0)], { unit: "cm", width: 5 }))],
    "Wie stellst du V = 2 · π · r³ nach r um?", "Welche Wurzel brauchst du, um aus r³ den Radius zu bekommen?",
    [wl("Bester Radius", "Aus V = 2π r³ folgt r³ = V : (2π).", undefined, [`r = ³√(${fmt(V)} : (2π)) ≈ ${fmt(r1(r0))} cm`])]);
  if (level === 2) return { steps: [first, second, third] };
  const ratioTable = S("Berechne für jeden Radius aus der Tabelle das Verhältnis Höhe : Radius. Runde auf Zehntel.", [text(`Dose mit ${fmt(V)} cm³ Inhalt.`), tab(["Radius", "Höhe", "Höhe : Radius"], rs.map((r) => [`${r} cm`, `${fmt(r1(h(r)))} cm`, [rgap(h(r) / r, 1, [mr(h(r) / (2 * r), "Das ist die Höhe geteilt durch den Durchmesser.", 0)], { width: 5, roundSlack: 1 })]]))],
    "Wie vergleichst du in jeder Zeile die Höhe mit dem Radius?", "Welche Zahlen aus welchen Spalten teilst du?", [wl("Verhältnis", "Höhe : Radius in jeder Zeile.", undefined, rs.map((r) => `${fmt(r1(h(r)))} : ${r} ≈ ${fmt(r1(h(r) / r))}`))]);
  const ratioChoice = S(`Die kleinste Oberfläche überhaupt hat die Dose mit dem Radius r ≈ ${fmt(r1(r0))} cm. Dieser Radius muss nicht in deiner Tabelle stehen. Welches Verhältnis Höhe : Radius hat diese Dose?`, [pickOne(rng, "Höhe : Radius ist etwa 2.", [
    ["Höhe : Radius ist etwa 1,5.", "Rechne für den genannten Radius erst die Höhe aus und teile sie dann durch den Radius."],
    ["Höhe : Radius ist etwa 4.", "Rechne für den genannten Radius erst die Höhe aus und teile sie dann durch den Radius."],
    ["Höhe : Radius ist etwa 0,5.", "Rechne für den genannten Radius erst die Höhe aus und teile sie dann durch den Radius."],
  ], 0)], "Berechne für diesen Radius die Höhe wie in der Tabelle.", "Teile die Höhe durch den Radius.", [wl("Entdeckung", "Bei der Dose mit der kleinsten Oberfläche ist die Höhe etwa so groß wie der Durchmesser, also h ≈ 2r.", undefined, [`h = ${fmt(V)} : (π · ${fmt(r1(r0))}²) ≈ ${fmt(r1(h(r1(r0))))} cm`, `${fmt(r1(h(r1(r0))))} : ${fmt(r1(r0))} ≈ 2`])]);
  const fifth = S("Warum sehen echte Dosen oft anders aus?", [pickOne(rng, "Neben dem Material zählen Herstellung, Stabilität und Greifen der Dose.", [
    ["Eine Dose mit h = 2r kann in der Praxis nicht aufrecht stehen bleiben.", "Eine solche Dose steht problemlos. Es geht um andere Gründe als die Standfestigkeit."],
    ["Die Rechnung gilt nur für Konservendosen und nicht für Getränkedosen.", "Die Rechnung gilt für jeden Zylinder mit festem Volumen."],
    ["Bei kleinerem Inhalt ändert sich das beste Verhältnis sehr stark.", "Das beste Verhältnis ist für jedes Volumen etwa gleich."],
  ], 0)], "Was ist an einer Dose neben dem Material noch wichtig?", "Denke an Herstellung, Lagerung und Benutzung.", [wl("Mehr als Material", "Das Optimum der Rechnung gilt nur für die Materialmenge. Dosen müssen auch stapelbar und gut greifbar sein und sich günstig herstellen lassen.")]);
  return { steps: [first, second, ratioTable, ratioChoice, fifth] };
}

// ===========================================================================
// knobel-koerper-kegelglas: Das halb volle Kegelglas

const FILL1: [number, number][] = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]];
const FILL2: [number, number][] = [[1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10]];

function kegelglas(level: Level, rng: Rng): Draft {
  const R = pick(rng, [3, 4, 5, 6]), H = pick(rng, [8, 9, 10, 12, 15]);
  const full = (PI * R * R * H) / 3;
  if (level === 3) {
    const [sn, sd] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [1, 5], [3, 4]]);
    const share = sn / sd, f = Math.cbrt(share);
    const shName = sn === 1 && sd === 2 ? "die Hälfte" : `${sn}/${sd}`;
    return {
      steps: [
        S(`Das Glas soll genau ${shName} seines Fassungsvermögens enthalten. Wie hoch muss man es füllen? Gib die Füllhöhe in Prozent der Glashöhe an. Runde auf ganze Prozent.`,
          [text(`Das Kegelglas ist ${H} cm hoch und oben ${2 * R} cm breit. Bei der Füllhöhe f (als Anteil der Glashöhe) hat die Flüssigkeit den Radius f · ${R} cm und die Höhe f · ${H} cm.`), line("Füllhöhe: ", rgap(100 * f, 0, [mr(100 * share, "Das wäre der Anteil der Höhe gleich dem Anteil des Volumens. Das Volumen wächst aber mit der dritten Potenz der Höhe.", 0)], { unit: "%", width: 4 }))],
          "Welchen Bruchteil des vollen Volumens hat der gefüllte Kegel, wenn die Füllhöhe f ist?", "Wie bekommst du aus f hoch 3 den Wert f?",
          [wl("Füllhöhe", `f³ = ${fmt(Math.round(share * 1000) / 1000)}, also f = dritte Wurzel daraus.`, undefined, [`f ≈ ${fmt(Math.round(1000 * f) / 1000)}`, `≈ ${fmt(Math.round(100 * f))} % der Höhe`])]),
        S(`Das Glas ist ${H} cm hoch. Wie hoch steht die Flüssigkeit dann? Runde auf Zehntel.`, [line("Füllhöhe: ", rgap(f * H, 1, [mr(share * H, "Das wäre der Anteil des Volumens mal die Höhe. Gesucht ist der Anteil der Höhe.", 0)], { unit: "cm", width: 5, roundSlack: 1 }))],
          "Welcher Anteil der Höhe ist das? Wie viele Zentimeter sind das bei dieser Glashöhe?", "Wie rechnest du einen Prozentsatz der Höhe in Zentimeter um?", [wl("Höhe", `${fmt(Math.round(f * 1000) / 1000)} · ${H} cm ≈ ${fmt(r1(f * H))} cm.`)]),
        S("Warum reicht der gleiche Anteil an der Höhe nicht für den gleichen Anteil am Volumen?", [pickOne(rng, "Nach oben wird das Glas breiter, deshalb fasst die obere Höhe mehr.", [
          ["Das Glas wird nach unten breiter, die untere Höhe fasst mehr.", "Das Glas wird nach oben breiter, nicht nach unten."],
          ["Das Volumen wächst nur mit dem Quadrat der Höhe.", "Beim Kegel kommt in Radius und Höhe je ein Faktor dazu. Wie oft kommt der Faktor insgesamt vor?"],
          ["Ein Kegel fasst genau ein Drittel eines Zylinders, deshalb gilt es nicht.", "Der Faktor ein Drittel steht in jedem Kegelvolumen, auch im gefüllten Teil. Er ändert nichts am Anteil."],
        ], 0)], "Wie ändert sich die Breite des Glases von unten nach oben?", "Wo liegt der größere Radius, in der unteren oder der oberen Hälfte der Höhe?", [wl("Form", "Das Volumen wächst mit h³: Die obere Hälfte des Glases ist viel breiter als die untere.")]),
      ],
    };
  }
  const [n, d] = pick(rng, level === 1 ? FILL1 : FILL2);
  const f = n / d;
  const frac = `${n}/${d}`;
  const partial = full * f ** 3;
  const WORD: Record<string, string> = { "1/2": "zur halben Höhe", "1/3": "zu einem Drittel der Höhe", "2/3": "zu zwei Dritteln der Höhe", "1/4": "zu einem Viertel der Höhe", "3/4": "zu drei Vierteln der Höhe", "1/5": "zu einem Fünftel der Höhe", "2/5": "zu zwei Fünfteln der Höhe", "3/5": "zu drei Fünfteln der Höhe", "4/5": "zu vier Fünfteln der Höhe", "1/10": "zu einem Zehntel der Höhe", "3/10": "zu drei Zehnteln der Höhe" };
  const wording = `bis ${WORD[frac]}`;
  const pctGap = rgap(100 * f ** 3, 1, [mr(100 * f, "Das ist der Anteil der Höhe. Das Volumen wächst mit der dritten Potenz davon.", 0), mr(100 * f * f, "Das wäre der Faktor für eine Fläche. Beim Volumen gehört die dritte Potenz dazu.", 0)], { unit: "%", width: 5, roundSlack: 2 });
  return {
    steps: [
      S(`Ein Kegelglas ist ${H} cm hoch und oben ${2 * R} cm breit. Wie viel Flüssigkeit passt hinein? Runde auf Zehntel.`, [text("Das Glas ist ein auf der Spitze stehender Kegel."), line("Fassungsvermögen: ", rgap(full, 1, [mr(PI * R * R * H, "Beim Kegel kommt noch der Faktor ein Drittel dazu.", 0), mr((PI * 2 * R * 2 * R * H) / 3, "Eingesetzt wurde der Durchmesser statt des Radius.", 0)], { unit: "cm³", width: 6 }))],
        "Wie berechnet man das Volumen eines Kegels? Wie groß ist sein Radius?", "Welche Maße des Glases brauchst du für die Formel?", [wl("Kegel", "V = ⅓ · π · r² · h.", undefined, [`⅓ · π · ${R}² · ${H} ≈ ${fmt(r1(full))} cm³`])]),
      S(`Das Glas wird ${wording} gefüllt. Wie viel Flüssigkeit ist darin? Runde auf Zehntel.`, [text(`Die Flüssigkeit bildet selbst einen kleinen Kegel. Seine Maße (Radius und Höhe) sind ${n}/${d} der Maße des Glases. Rechne mit den genauen Werten und runde erst am Ende.`),
        line("Inhalt: ", rgap(partial, 1, [mr(full * f, "Das wäre der Anteil der Höhe vom vollen Glas. Das Volumen des kleinen Kegels ist aber viel kleiner.", 0)], { unit: "cm³", width: 6, roundSlack: 1 }))],
        "Welche Maße hat der kleine Kegel? Wie berechnest du sein Volumen?", "V = ⅓ · π · r² · h mit den neuen Werten.",
        [wl("Kleiner Kegel", "Gleiche Formel, kleinere Maße.", undefined, [`⅓ · π · ${fmt(Math.round(R * f * 100) / 100)}² · ${fmt(Math.round(H * f * 100) / 100)} ≈ ${fmt(r1(partial))} cm³`])]),
      S("Wie viel Prozent des Fassungsvermögens ist das? Runde auf Zehntel.", [line("Anteil: ", pctGap)],
        "Welchen Anteil des Fassungsvermögens macht der Inhalt aus?", "Wie ändert sich das Volumen eines Kegels, wenn Radius und Höhe mit demselben Faktor multipliziert werden?",
        [wl("Anteil", `Der Anteil ist (${frac})³, denn Radius und Höhe verkleinern sich beide mit ${frac}.`, undefined, [`(${frac})³ = ${n ** 3}/${d ** 3} ≈ ${fmt(Math.round(100 * f ** 3 * 10) / 10)} %`])]),
      S(`Ein Kind sagt: „Das Glas ist ${wording} gefüllt, also ist es auch zu ${frac} voll.“ Was stimmt?`, [pickOne(rng, `Nein. Beim Volumen gilt ${frac} hoch 3, viel weniger.`, [
        [`Ja. Wer ${frac} der Höhe füllt, hat auch ${frac} der Menge.`, "Vergleiche mit deinem Ergebnis aus Schritt 3."],
        [`Nein. Es ist sogar mehr als ${frac} vom Volumen.`, "Dein Ergebnis aus Schritt 3 ist kleiner als der Anteil bei der Höhe."],
        ["Das hängt von der Breite des Glases ab.", "Der Anteil hängt nicht von der Breite ab. Er ist für jedes Kegelglas gleich."],
      ], 0)], "Vergleiche den Anteil der Höhe mit dem Anteil des Volumens.", "Wie viel Prozent der Höhe sind gefüllt, und wie viel Prozent des Volumens?",
      [wl("Ähnlichkeit", "Der gefüllte Teil ist ein ähnlicher Kegel. Bei Ähnlichkeit mit dem Faktor f wächst das Volumen mit f³.")]),
    ],
  };
}

// ===========================================================================
// knobel-koerper-pyramiden: Drei Pyramiden füllen einen Würfel

function pyramiden(level: Level, rng: Rng): Draft {
  const a = pick(rng, Array.from({ length: 20 }, (_, i) => 3 * (i + 1)));
  if (level === 1) {
    return {
      steps: [
        S(`Ein Würfel mit der Kante ${a} cm wird in drei gleiche Pyramiden zerlegt. Wie groß ist das Volumen einer Pyramide?`,
          [text("Alle drei Pyramiden haben dieselbe Spitze, eine Ecke O des Würfels. Ihre Grundflächen sind die drei Seitenflächen, die O nicht berühren. Die drei Pyramiden sind gleich groß und füllen den Würfel."),
            line("Eine Pyramide hat ", num(a ** 3 / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a ** 3, "Das ist das Volumen des ganzen Würfels.", 0), mr(a ** 3 / 2, "Es sind drei gleiche Pyramiden, nicht zwei.", 0)] }), " Volumen.")],
          "Welcher Teil des Würfels ist eine der drei gleichen Pyramiden?", "Wie viel Volumen hat der Würfel, und wie viele gleiche Teile sind es?",
          [wl("Symmetrie", `Drei gleiche Pyramiden füllen den Würfel mit ${fmt(a ** 3)} cm³. Eine hat ein Drittel davon.`, undefined, [`${fmt(a ** 3)} : 3 = ${fmt(a ** 3 / 3)} cm³`])]),
        S("Jede Pyramide hat die Grundfläche G und die Höhe h. Mit welchem Bruch musst du G · h malnehmen, um das Volumen zu bekommen?",
          [text(`Hier ist G = ${a} · ${a} = ${fmt(a * a)} cm² und h = ${a} cm.`), text("V = ", { frac: { num: num(1, { width: 2, signed: false, decimal: false }), den: num(3, { width: 2, signed: false, decimal: false }), reduce: "remark" } } as never, " · G · h")],
          `Vergleiche das Volumen einer Pyramide mit dem Produkt G · h = ${fmt(a ** 3)} cm³.`, "Welcher Bruchteil von G · h ist das Volumen der Pyramide?",
          [wl("Formel", `G · h = ${fmt(a ** 3)} cm³ und V = ${fmt(a ** 3 / 3)} cm³. Das ist ein Drittel: V = ⅓ · G · h.`)]),
      ],
    };
  }
  if (level === 2) {
    const b = pick(rng, [2, 4, 6, 8, 10]), c = pick(rng, [3, 5, 7, 9, 11]);
    const vol = a * b * c;
    const g = (area: number, hh: number, row: number) => num((area * hh) / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(area * hh, "Bei der Pyramide fehlt der Faktor ein Drittel.", row)] });
    return {
      steps: [
        S(`Ein Quader hat die Kanten ${a} cm, ${b} cm und ${c} cm. Er wird in drei Pyramiden mit gemeinsamer Spitze O zerlegt. Berechne ihre Volumen mit V = ⅓ · G · h.`,
          [text("Die Grundflächen sind die drei Seitenflächen, die O nicht berühren. Die Höhe jeder Pyramide ist die Kante, die senkrecht auf ihrer Grundfläche steht."),
            line(`Grundfläche ${b} · ${c} mit Höhe ${a}: `, g(b * c, a, 0)), line(`Grundfläche ${a} · ${c} mit Höhe ${b}: `, g(a * c, b, 1)), line(`Grundfläche ${a} · ${b} mit Höhe ${c}: `, g(a * b, c, 2))],
          "Welche Kante steht senkrecht auf der jeweiligen Grundfläche?", "Wie berechnest du das Volumen aus G und h?",
          [wl("Drei Pyramiden", "Jede Pyramide: ein Drittel mal Grundfläche mal Höhe.", undefined, [`${b * c} · ${a} : 3 = ${fmt((b * c * a) / 3)} cm³`, `${a * c} · ${b} : 3 = ${fmt((a * c * b) / 3)} cm³`, `${a * b} · ${c} : 3 = ${fmt((a * b * c) / 3)} cm³`])]),
        { ...S("Probe: Addiere die drei Volumen und vergleiche mit dem Quader. Wie viel cm³ ergeben sie zusammen?", [line("Zusammen ", num(vol, { width: 5, unit: "cm³", signed: false, mistakes: [mr(vol / 3, "Das ist nur eine Pyramide. Addiere alle drei.", 0)] }))],
          "Wie viele Pyramiden sind es, und wie groß ist jede?", "Wie groß ist der Quader selbst? Vergleiche mit deinem Ergebnis.",
          [wl("Probe", `Die Summe ist so groß wie der Quader: ${a} · ${b} · ${c} = ${fmt(vol)} cm³. Die Formel passt also zur Zerlegung.`)]),
          keyInstruction: "Addiere die drei Volumen. Wie viel cm³ ergeben sie zusammen?" },
      ],
    };
  }
  const k = pick(rng, [2, 3, 4, 5, 6]);
  const h = a / k;
  return {
    steps: [
      S(`Der Würfel hat die Kante ${a} cm. Eine Pyramide hat dessen Bodenfläche als Grundfläche und die Höhe ${fmt(h)} cm. Wie groß ist ihr Volumen?`,
        [line("Volumen: ", num((a * a * h) / 3, { width: 5, unit: "cm³", signed: false, mistakes: [mr(a * a * h, "Bei der Pyramide fehlt der Faktor ein Drittel.", 0)] }))],
        "Wie lautet die Volumenformel der Pyramide? Wie groß ist die Grundfläche?", "Was ist G, was ist h in deiner Rechnung?", [wl("Pyramide", "V = ⅓ · G · h.", undefined, [`⅓ · ${a * a} · ${fmt(h)} = ${fmt((a * a * h) / 3)} cm³`])]),
      S("Wie viele solcher Pyramiden haben zusammen das Volumen des Würfels?", [line("Anzahl: ", num(3 * k, { width: 3, signed: false, decimal: false, mistakes: [mr(3, "Das gilt für eine Pyramide, die so hoch ist wie der Würfel. Diese hier ist niedriger.", 0), mr(k, "Dazu kommt noch der Faktor ein Drittel der Pyramidenformel.", 0)] }))],
        "Wie viel Volumen hat der Würfel, wie viel eine Pyramide?", "Wie oft passt das Volumen der Pyramide in das des Würfels?",
        [wl("Anzahl", "Würfelvolumen geteilt durch Pyramidenvolumen.", undefined, [`${fmt(a ** 3)} : ${fmt((a * a * h) / 3)} = ${3 * k}`])]),
      S(`Die Grundfläche der Pyramide wird halbiert, die Höhe ${fmt(h)} cm bleibt. Wie viele dieser Pyramiden haben jetzt zusammen das Volumen des Würfels?`, [line("Anzahl: ", num(6 * k, { width: 3, signed: false, decimal: false, mistakes: [mr(3 * k, "Das war die Zahl mit der vollen Grundfläche. Jetzt ist jede Pyramide kleiner.", 0)] }))],
        "Wie ändert sich das Volumen der Pyramide, wenn die Grundfläche halbiert wird?", "Das Volumen ist halb so groß. Was heißt das für die Zahl der Pyramiden?",
        [wl("Halbe Grundfläche", "Das Volumen ist proportional zur Grundfläche. Halbe Grundfläche heißt halbes Volumen, also doppelt so viele Pyramiden.", undefined, [`2 · ${3 * k} = ${6 * k}`])]),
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
