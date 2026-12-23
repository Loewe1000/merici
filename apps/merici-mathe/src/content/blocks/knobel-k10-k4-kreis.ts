// Klasse 10 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Kreisberechnungen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Zahlenlücken mit Rundungsvorgabe (Taschenrechner), Bedingung (accept) und Auswahl.

import type { BlockDef, Content, Level, Rng } from "../types";
import { arcPts, fitFig } from "./util-k10-k4";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, tab, text, was, wl } from "./util-knobel-k10";

const PI = Math.PI;
const r2 = (v: number) => Math.round(v * 100) / 100;

// ===========================================================================
// knobel-kreis-seil: Das Seil um die Erde

function seil(level: Level, rng: Rng): Draft {
  const independent = (rng2: Rng, g: number) => pickOne(rng2, `Der Abstand bleibt gleich, nämlich ${fmt(Math.round(g * 10) / 10)} cm.`, [
    [`Der Abstand wächst von ${fmt(Math.round(g * 10) / 10)} cm auf etwa ${fmt(Math.round(g * 30) / 10)} cm, weil die Sonne größer ist.`, "Rechne den Abstand allgemein: Kommt der Radius in der Rechnung vor?"],
    [`Der Abstand schrumpft von ${fmt(Math.round(g * 10) / 10)} cm auf etwa ${fmt(Math.round((g / 3) * 10) / 10)} cm, weil der Umfang größer ist.`, "Rechne den Abstand allgemein: Kommt der Radius in der Rechnung vor?"],
    ["Der Abstand hängt vom Radius der Sonne ab.", "Schreibe U = 2πr für das alte und das neue Seil auf und ziehe ab. Bleibt der Radius stehen?"],
  ], 0);
  if (level === 1) {
    const d = pick(rng, [25, 40, 50, 60, 75, 80, 100, 120, 150, 200, 250]);
    const ball = pick(rng, ["Tennisball", "Fußball", "Basketball", "Apfel", "Handball"]);
    const gap = d / (2 * PI);
    return {
      steps: [
        S(`Ein Seil liegt eng um ${ball === "Apfel" ? "einen" : "einen"} ${ball}. Es wird ${d} cm länger gemacht und überall gleich weit vom Ball abgehoben. Wie groß ist der Abstand? Runde auf Zehntel.`,
          [text("Das längere Seil bildet einen größeren Kreis um denselben Mittelpunkt."), line("Abstand: ", rgap(gap, 1, [mr(d / PI, "Das wäre der Durchmesser-Unterschied. Der Abstand ist der Unterschied der Radien, also die Hälfte davon.", 0), mr(d, "Die Verlängerung ist der Unterschied der Umfänge, nicht der Radien. Wie hängen Umfang und Radius zusammen?", 0)], { unit: "cm" }))],
          "Wie hängen Umfang und Radius zusammen? Was ändert sich am Radius, wenn der Umfang um die Verlängerung zunimmt?", `Der Umfang wächst um ${d} cm. U = 2πr gilt für den alten und den neuen Radius.`,
          [wl("Umfang und Radius", "Neuer Umfang minus alter Umfang ist die Verlängerung. Mit U = 2πr ist das 2π mal der Unterschied der Radien.", undefined, [`${d} cm = 2π · Abstand`, `Abstand = ${d} : (2π) ≈ ${fmt(Math.round(gap * 10) / 10)} cm`])]),
        S("Würde der Abstand größer, wenn das Seil statt um den " + ball + " um die Sonne läge und ebenfalls um " + d + " cm länger wäre?", [independent(rng, gap)],
          "Schreibe die Umfänge als 2πr hin und ziehe das alte vom neuen ab.", "Kommt der Radius in deiner Rechnung für den Abstand überhaupt vor?",
          [wl("Radius fällt weg", "In Abstand = Verlängerung : 2π kommt kein Radius vor. Der Abstand ist für jeden Körper gleich.")]),
      ],
    };
  }
  if (level === 2) {
    const d = pick(rng, [1, 2, 3, 4, 5, 8, 10]);
    const body = pick(rng, [["die Erde am Äquator", "etwa 40 000 km"], ["den Mond am Äquator", "etwa 10 900 km"], ["den Mars am Äquator", "etwa 21 300 km"], ["den Jupiter am Äquator", "etwa 449 000 km"]]);
    const gap = (100 * d) / (2 * PI);
    return {
      steps: [
        S(`Ein Seil liegt um ${body[0]}, ${body[1]} lang. Es wird ${d} m länger gemacht und überall gleich weit abgehoben. Wie groß ist der Abstand? Runde auf Zentimeter.`,
          [text("Rechne in Zentimetern."), line("Abstand: ", rgap(gap, 0, [mr(d * 100 / PI, "Das wäre der Unterschied der Durchmesser. Der Abstand ist der Unterschied der Radien.", 0), mr(d, "Das ist die Verlängerung in Metern, noch nicht der Abstand.", 0)], { unit: "cm" }))],
          "Wie viel Zentimeter ist die Verlängerung? Wie hängt sie mit dem Radius-Unterschied zusammen?", "Wie hängen der alte und der neue Umfang mit den Radien zusammen?",
          [wl("Umfang und Radius", "Verlängerung = 2π · Abstand, deshalb Abstand = Verlängerung geteilt durch 2π.", undefined, [`${d * 100} cm : (2π) ≈ ${fmt(Math.round(gap))} cm`])]),
        S("Würde der Abstand größer, wenn das Seil statt um diesen Himmelskörper um die Sonne läge und ebenfalls um " + d + " m länger wäre?", [independent(rng, gap)],
          "Schreibe die Umfänge als 2πr hin und ziehe das alte vom neuen ab.", "Kommt der Radius in deiner Rechnung für den Abstand überhaupt vor?",
          [wl("Radius fällt weg", "In Abstand = Verlängerung : 2π kommt kein Radius vor. Der Abstand ist für jeden Körper gleich.")]),
      ],
    };
  }
  const d = pick(rng, [4, 5, 8, 10, 15, 20, 50]);
  const abs = pick(rng, [1, 2, 3, 4, 5]);
  return {
    steps: [
      S(`Ein Seil um die Erde wird ${d} m länger gemacht und überall gleich weit abgehoben. Wie groß ist der Abstand? Runde auf Zentimeter.`,
        [line("Abstand: ", rgap((100 * d) / (2 * PI), 0, [mr((100 * d) / PI, "Das wäre der Unterschied der Durchmesser. Der Abstand ist der Unterschied der Radien.", 0)], { unit: "cm" }))],
        "Wie hängt die Verlängerung des Seils mit den Umfängen vor und nach dem Abheben zusammen?", "Wie hängen Verlängerung und Abstand zusammen? In welcher Einheit sollst du antworten?",
        [wl("Abstand", "Abstand = Verlängerung : 2π.", undefined, [`${d * 100} cm : (2π) ≈ ${fmt(Math.round((100 * d) / (2 * PI)))} cm`])]),
      S(`Umgekehrt: Das Seil soll überall ${abs} m von der Erde abstehen. Wie viel Meter länger muss es werden? Runde auf Zentimeter.`,
        [line("Verlängerung: ", rgap(2 * PI * abs, 2, [mr(abs, "Das ist nur der Abstand. Der Umfang wächst um 2π mal den Abstand.", 0), mr(PI * abs, "Der Umfang ist 2π mal der Radius, nicht π mal.", 0)], { unit: "m" }))],
        "Rechne rückwärts: Wie viel größer wird der Umfang, wenn der Radius um den Abstand wächst?", "Wie groß ist der Umfang eines Kreises mit dem Radius r + Abstand im Vergleich zu r?",
        [wl("Verlängerung", "Neuer Radius = alter Radius + Abstand. Der Umfang wächst deshalb um 2π mal den Abstand.", undefined, [`2π · ${abs} m ≈ ${fmt(r2(2 * PI * abs))} m`])]),
      S(`Wie viel länger muss das Seil sein, damit es ringsum ${abs} m absteht, wenn es um einen Tennisball liegt?`,
        [pickOne(rng, `Etwa ${fmt(r2(2 * PI * abs))} m, wie bei der Erde.`, [
          [`Etwa ${fmt(r2(PI * abs))} m, der halbe Wert.`, "Der Umfang wächst um 2π mal den Abstand, nicht um π mal."],
          [`Etwa ${fmt(abs)} m, so viel wie der Abstand.`, "Der Umfang wächst um 2π mal den Abstand, nicht um den Abstand selbst."],
          [`Beim Ball viel weniger als die ${fmt(r2(2 * PI * abs))} m bei der Erde, weil er so klein ist.`, "Die Verlängerung hängt nur vom Abstand ab, nicht vom Radius."],
        ], 0)], "Hängt die Verlängerung vom Radius ab?", "Wie groß ist der Umfang eines Kreises mit dem Radius r + Abstand im Vergleich zu r?",
        [wl("Immer gleich", "Die Verlängerung ist 2π · Abstand, unabhängig vom Radius.")]),
    ],
  };
}

// ===========================================================================
// knobel-kreis-pizza: Pizza-Preis

function pizza(level: Level, rng: Rng): Draft {
  const area = (d: number) => (PI * d * d) / 4;
  const eur = (v: number) => `${fmt(v)} €`;
  if (level === 3) {
    const { d1, p1, p2 } = retry(() => {
      const d1 = pick(rng, [24, 26, 28, 30]);
      const p1 = pick(rng, [6, 7, 8, 9]);
      const p2 = pick(rng, [10, 11, 12, 13, 14]);
      const dExact = Math.sqrt((d1 * d1 * p2) / p1);
      return Math.abs(dExact - Math.round(dExact)) > 0.08 && p2 > p1 + 2 ? { d1, p1, p2 } : null;
    });
    const dExact = Math.sqrt((d1 * d1 * p2) / p1);
    const aMin = (p2 * area(d1)) / p1;
    return {
      steps: [
        S(`Die kleine Pizza hat ${d1} cm Durchmesser und kostet ${eur(p1)}. Wie viel kostet ein Quadratzentimeter? Rechne in Cent und runde auf Hundertstel.`,
          [line("Preis je cm²: ", rgap((100 * p1) / area(d1), 2, [mr((100 * p1) / (PI * d1), "Hier wurde mit dem Durchmesser statt mit der Fläche gerechnet.", 0)], { unit: "Cent", width: 6 }))],
          "Berechne zuerst die Fläche der kleinen Pizza.", `Wie berechnest du die Fläche einer Pizza mit dem Durchmesser ${d1} cm? Was musst du dann durch die Fläche teilen?`,
          [wl("Preis je cm²", "Preis geteilt durch Fläche.", undefined, [`Fläche ≈ ${fmt(Math.round(area(d1)))} cm²`, `${fmt(100 * p1)} Cent : ${fmt(Math.round(area(d1)))} cm² ≈ ${fmt(Math.round(((100 * p1) / area(d1)) * 100) / 100)} Cent je cm²`])]),
        S(`Eine große Pizza kostet ${eur(p2)}. Wie viel Fläche müsste sie haben, damit der Preis je cm² genau so hoch wäre wie bei der kleinen Pizza? Rechne mit dem genauen Preis je cm² weiter und runde auf ganze cm².`,
          [line("Fläche: ", rgap(aMin, 0, [mr(p2 * 100 / ((100 * p1) / area(d1)) / 100, "Prüfe, ob du Euro und Cent verwechselt hast.", 0)], { unit: "cm²", width: 5, roundSlack: 12 }))],
          "Wie hängen Preis, Preis je cm² und Fläche zusammen?", "Wie viele Cent kostet die große Pizza, und was kostet ein cm² bei der kleinen?",
          [wl("Fläche rückwärts", "Fläche = Preis : Preis je cm².", undefined, [`${fmt(100 * p2)} Cent : (${fmt(100 * p1)} Cent : ${fmt(Math.round(area(d1)))} cm²) ≈ ${fmt(Math.round(aMin))} cm²`])]),
        S("Wie groß muss der Durchmesser der großen Pizza mindestens sein, damit sie je cm² billiger ist? Gib die kleinste passende ganze Zentimeterzahl an.",
          [line("Durchmesser: ", num(Math.ceil(dExact), { width: 3, signed: false, decimal: false, unit: "cm", mistakes: [mr(Math.floor(dExact), "Bei diesem Durchmesser ist die Pizza je cm² noch nicht billiger. Probiere es aus.", 0), mr(Math.ceil(dExact) + 1, "Das reicht, aber es geht mit einem Zentimeter weniger.", 0)] }))],
          "Aus der Fläche bekommst du den Durchmesser: d = Wurzel aus (4 · A : π).", "Welche Gleichung verbindet Fläche und Durchmesser? Wie rundest du am Ende?",
          [wl("Durchmesser", `Für genau gleichen Preis wäre der Durchmesser ${fmt(Math.round(dExact * 100) / 100)} cm. Billiger wird die Pizza erst bei etwas mehr, also bei ${Math.ceil(dExact)} cm.`)]),
      ],
    };
  }
  const { d1, d2, p1 } = retry(() => {
    const d1 = pick(rng, level === 1 ? [15, 20, 25, 30] : [20, 24, 26, 30]);
    const d2 = level === 1 ? 2 * d1 : pick(rng, [d1 + 6, d1 + 10, d1 + 12]);
    return { d1, d2, p1: pick(rng, [5, 6, 7, 8, 9]) };
  });
  const factor = (d2 / d1) ** 2;
  const bound = p1 * factor;
  const priceGap = num(Math.floor(bound - 0.0001), {
    width: 5, unit: "€", decimal: true, accept: `x > ${p1} and x < ${(bound - 0.0001).toFixed(4)}`,
    acceptMessage: `Mit diesem Preis ist die große Pizza je cm² nicht billiger oder sie kostet weniger als die kleine. Vergleiche den Preis je Fläche.`,
  });
  const first = S(`Berechne die Flächen beider Pizzen. Runde auf ganze cm².`, [text(`Die kleine Pizza hat ${d1} cm Durchmesser und kostet ${eur(p1)}. Die große Pizza hat ${d2} cm Durchmesser.`),
    tab(["", "Durchmesser", "Fläche"], [["kleine Pizza", `${d1} cm`, [rgap(area(d1), 0, [mr(PI * d1, "Das ist der Umfang. Gesucht ist die Fläche.", 0)], { unit: "cm²", width: 5 })]], ["große Pizza", `${d2} cm`, [rgap(area(d2), 0, [mr(PI * d2, "Das ist der Umfang. Gesucht ist die Fläche.", 0)], { unit: "cm²", width: 5 })]]])],
    "Die Fläche eines Kreises ist π mal Radius mal Radius. Der Radius ist der halbe Durchmesser.", `Wie berechnest du die Fläche einer Pizza mit dem Durchmesser ${d1} cm?`,
    [wl("Flächen", "Fläche = π · r² mit r = Durchmesser : 2.", undefined, [`π · ${fmt(d1 / 2)}² ≈ ${fmt(Math.round(area(d1)))} cm² (kleine Pizza)`, `π · ${fmt(d2 / 2)}² ≈ ${fmt(Math.round(area(d2)))} cm² (große Pizza)`])]);
  const second = level === 1
    ? S("Wie oft passt die kleine Pizza der Fläche nach in die große?", [line("Faktor: ", num(factor, { width: 3, signed: false, decimal: false, mistakes: [mr(d2 / d1, "Das ist das Verhältnis der Durchmesser. Gefragt ist das Verhältnis der Flächen.", 0)] }))],
      "Teile die große Fläche durch die kleine.", "Der Durchmesser ist doppelt so groß. Was passiert dann mit dem Radius und mit der Fläche?",
      [wl("Flächenfaktor", "Verdoppelst du den Durchmesser, verdoppelt sich der Radius, und die Fläche wird 2² = 4-mal so groß.", undefined, [`${fmt(Math.round(area(d2)))} : ${fmt(Math.round(area(d1)))} ≈ ${fmt(factor)}`])])
    : S("Um welchen Faktor ist die große Pizza größer als die kleine? Runde auf Hundertstel.", [line("Faktor: ", rgap(factor, 2, [mr(d2 / d1, "Das ist das Verhältnis der Durchmesser. Gefragt ist das Verhältnis der Flächen.", 0)], { width: 5 }))],
      "Teile die große Fläche durch die kleine.", "Die Fläche wächst mit dem Quadrat des Durchmessers.",
      [wl("Flächenfaktor", "Flächenfaktor = (Verhältnis der Durchmesser) zum Quadrat.", undefined, [`(${d2} : ${d1})² ≈ ${fmt(Math.round(factor * 100) / 100)}`])]);
  const third = S("Nenne einen Preis für die große Pizza, bei dem sie je cm² billiger ist als die kleine.", [text(`Die kleine Pizza kostet ${eur(p1)}. Die große soll mehr kosten als die kleine und je Quadratzentimeter weniger.`), line("Preis der großen Pizza: ", priceGap)],
    `Die große Pizza hat ${level === 1 ? "genau" : "etwa"} ${fmt(Math.round(factor * 100) / 100)}-mal so viel Fläche. Welcher Preis wäre je cm² genau gleich?`, "Wie viel müsste die große Pizza kosten, damit der Preis je cm² genau gleich ist? Der gesuchte Preis soll darunter liegen.",
    [wl("Grenzpreis", `Bei gleichem Preis je cm² kostet die große Pizza ${fmt(p1)} € mal Flächenfaktor.`, undefined, [`${fmt(p1)} · ${fmt(Math.round(factor * 100) / 100)} ≈ ${fmt(Math.round(bound * 100) / 100)} €`]), wl("Billiger", `Jeder Preis zwischen ${fmt(p1)} € und ${fmt(Math.round(bound * 100) / 100)} € ist richtig.`)]);
  return { steps: [first, second, third] };
}

// ===========================================================================
// knobel-kreis-hippokrates: Die Möndchen des Hippokrates

/** Skizze: Hypotenuse unten, Halbkreise nach außen über den Katheten, Möndchen gefärbt; zählt nicht zum Fingerabdruck */
function moonFigure(a: number): Content {
  const R = 5, m = R / 2, r = R / Math.SQRT2;
  const O: [number, number] = [R, 0], A: [number, number] = [0, 0], B: [number, number] = [2 * R, 0], C: [number, number] = [R, -R];
  return {
    ...fitFig([
      { k: "polygon", points: [...arcPts([m, -m], r, 45, 180), ...arcPts(O, R, 180, -90)], fill: "coral" },
      { k: "polygon", points: [...arcPts([3 * m, -m], r, -45, 180), ...arcPts(O, R, 90, -90)], fill: "coral" },
      { k: "arc", center: O, r: R, from: 0, to: 180 },
      { k: "segment", from: A, to: B, label: "c" },
      { k: "segment", from: A, to: C, label: `${a} cm` },
      { k: "segment", from: C, to: B, label: `${a} cm` },
      { k: "right-angle", at: C, a: A, b: B },
    ]),
    keyAs: [],
  };
}

function hippokrates(level: Level, rng: Rng): Draft {
  const a = pick(rng, level === 1 ? Array.from({ length: 20 }, (_, i) => 2 * (i + 1)) : level === 2 ? Array.from({ length: 20 }, (_, i) => 2 * i + 3) : Array.from({ length: 38 }, (_, i) => i + 3));
  const T = (a * a) / 2, K = (PI * a * a) / 8, H = (PI * a * a) / 4, c = a * Math.SQRT2;
  const moon = 2 * K + T - H;
  const intro = text(`Ein rechtwinkliges, gleichschenkliges Dreieck hat zwei Katheten der Länge ${a} cm. Über den Katheten liegen Halbkreise nach außen, über der Hypotenuse liegt ein Halbkreis auf der Seite des Dreiecks. Die Teile der kleinen Halbkreise, die außerhalb des großen Halbkreises liegen, heißen Möndchen.`);
  const flaechen = S("Berechne die Fläche des Dreiecks und der beiden Halbkreise. Runde auf Hundertstel.",
    [intro, moonFigure(a), tab(["", "Fläche"], [["Dreieck", [num(T, { width: 5, unit: "cm²", signed: false, mistakes: [mr(a * a, "Das ist ein Quadrat. Das Dreieck hat nur die Hälfte davon.", 0)] })]],
      ["Halbkreis über einer Kathete", [rgap(K, 2, [mr(PI * a * a / 4, "Das ist der Halbkreis über der Hypotenuse.", 1)], { unit: "cm²", width: 6, roundSlack: 20 })]],
      ["Halbkreis über der Hypotenuse", [rgap(H, 2, [mr(K, "Das ist der Halbkreis über einer Kathete. Die Hypotenuse ist länger.", 2)], { unit: "cm²", width: 6, roundSlack: 20 })]]])],
    level === 3 ? "Die Hypotenuse hat die Länge c aus dem letzten Schritt. Der Halbkreis über ihr hat den Radius c : 2." : "Die Hypotenuse ist die Seite gegenüber dem rechten Winkel, nach Pythagoras ist sie " + a + " mal Wurzel aus 2 lang.",
    "Halbkreis: die Hälfte von π · r². Der Radius ist der halbe Durchmesser.",
    [wl("Dreieck", "Fläche = Kathete mal Kathete durch 2.", undefined, [`${a} · ${a} : 2 = ${fmt(T)} cm²`]), wl("Halbkreis über einer Kathete", `Durchmesser ${a} cm, Radius ${fmt(a / 2)} cm.`, undefined, [`π · ${fmt(a / 2)}² : 2 ≈ ${fmt(r2(K))} cm²`]),
      wl("Halbkreis über der Hypotenuse", "Der Durchmesser ist die Hypotenuse c, der Radius die Hälfte davon.", undefined, [`π · c² : 8 mit c² = 2 · ${a}², das sind ≈ ${fmt(r2(H))} cm²`])]);
  const moonStep = S("Berechne die Fläche der beiden Möndchen zusammen. Runde auf Zehntel.", [text("Die beiden kleinen Halbkreise bedecken die Möndchen und dazu zwei Randstücke des großen Halbkreises."),
    line("Fläche der Möndchen: ", rgap(moon, 1, [mr(2 * K, "Das sind nur die beiden kleinen Halbkreise.", 0), mr(2 * K + T, "Es fehlt noch der Abzug des großen Halbkreises.", 0)], { unit: "cm²", width: 5 }))],
    "Zwei kleine Halbkreise zusammen, dann die Randstücke abziehen. Die Randstücke sind der große Halbkreis ohne das Dreieck.", "Wie hängen die Möndchen, die beiden kleinen Halbkreise, das Dreieck und der große Halbkreis zusammen?",
    [wl("Möndchen", "Die zwei Randstücke sind der große Halbkreis ohne das Dreieck. Die Möndchen sind die zwei kleinen Halbkreise ohne diese Randstücke.", undefined, [`2 · ${fmt(r2(K))} + ${fmt(T)} − ${fmt(r2(H))} ≈ ${fmt(Math.round(moon * 10) / 10)} cm²`])]);
  const why = S("Was fällt auf, wenn du die Fläche der Möndchen mit der Fläche des Dreiecks vergleichst?", [pickOne(rng, "Möndchen und Dreieck haben genau die gleiche Fläche.", [
    ["Die Möndchen haben die doppelte Fläche des Dreiecks.", "Vergleiche die beiden Zahlen aus den letzten Schritten noch einmal."],
    ["Die Möndchen haben nur die halbe Fläche des Dreiecks.", "Vergleiche die beiden Zahlen aus den letzten Schritten noch einmal."],
    ["Die Möndchen sind um π größer als das Dreieck.", "Es ist kein Rundungsfehler. Die Rechnung mit π geht auf: Die Halbkreise heben sich weg."],
  ], 0)], "Vergleiche die Zahl der Möndchen mit der Zahl des Dreiecks.", "Wie groß sind die beiden kleinen Halbkreise zusammen im Vergleich zum großen? Was sagt Pythagoras über die Seiten?",
  [wl("Warum", "Nach Pythagoras ist c² = a² + a². Die Fläche eines Halbkreises ist proportional zum Quadrat des Durchmessers, deshalb sind die zwei kleinen Halbkreise zusammen so groß wie der große. Übrig bleibt die Fläche des Dreiecks.")]);
  if (level === 3) {
    const cStep = S(`Berechne die Länge der Hypotenuse. Runde auf Hundertstel.`, [text(`Katheten ${a} cm und ${a} cm.`), moonFigure(a), line("Hypotenuse: ", rgap(c, 2, [mr(2 * a, "Das ist die Summe der Katheten. Nach Pythagoras rechnest du c² = a² + b².", 0), mr(a * a * 2, "Das ist c². Ziehe noch die Wurzel.", 0)], { unit: "cm", width: 6 }))],
      "Satz des Pythagoras: Hypotenuse² = Kathete² + Kathete².", "Welche Seite liegt dem rechten Winkel gegenüber? Welcher Satz verbindet die drei Seiten?", [wl("Pythagoras", `c² = ${a}² + ${a}² = ${a * a * 2}.`, undefined, [`c = √${a * a * 2} ≈ ${fmt(r2(c))} cm`])]);
    return { steps: [cStep, flaechen, moonStep, why] };
  }
  return { steps: [flaechen, moonStep, why] };
}

// ===========================================================================
// knobel-kreis-karton: Münzen im Karton

function karton(level: Level, rng: Rng): Draft {
  const empty = 100 * (1 - PI / 4);
  const wrongFill = 100 * (PI / 4);
  const same = (rng2: Rng, more: string) => pickOne(rng2, "Nein. Der Anteil bleibt gleich, etwa 21,5 %.", [
    [`Ja. Mit ${more} bleiben nur etwa 10 % leer.`, "Rechne den Anteil für beide Fälle aus. Ändert er sich?"],
    ["Nein. Der Anteil bleibt gleich, etwa 78,5 %.", "Das ist der Anteil, den die Münzen bedecken. Gefragt ist der freie Anteil."],
    ["Nein, aber es bleibt mehr leer, etwa 30 %.", "Rechne den Anteil für beide Fälle aus. Er ist in beiden Fällen derselbe, aber nicht 30 %."],
  ], 0);
  if (level === 1) {
    const n = pick(rng, [2, 3, 4, 5]);
    const dd = pick(rng, [4, 5, 6, 8, 10, 12]);
    const side = n * dd, box = side * side, coins = n * n * PI * (dd / 2) ** 2;
    return {
      steps: [
        S(`Ein quadratischer Karton wird mit ${n * n} gleich großen Münzen vom Durchmesser ${dd} cm gefüllt, ${n} Reihen mit je ${n} Münzen. Berechne die Flächen. Runde die Münzfläche auf Zehntel.`,
          [text(`Die Münzen berühren einander und den Rand. Die Seite des Kartons ist ${side} cm.`), tab(["", "Fläche"], [["Karton", [num(box, { width: 5, unit: "cm²", signed: false, mistakes: [mr(4 * side, "Das ist der Umfang. Gesucht ist die Fläche.", 0)] })]], [`alle ${n * n} Münzen`, [rgap(coins, 1, [mr(n * n * PI * dd * dd, "Hier wurde mit dem Durchmesser statt mit dem Radius gerechnet.", 1)], { unit: "cm²", width: 6 })]]])],
          "Karton: Seite mal Seite. Münze: π mal Radius mal Radius, Radius ist der halbe Durchmesser.", "Wie berechnest du die Fläche einer Münze? Wie viele Münzen sind es?",
          [wl("Karton", `Seitenlänge ${n} · ${dd} = ${side} cm.`, undefined, [`${side} · ${side} = ${box} cm²`]), wl("Münzen", "Eine Münze: π · r². Alle zusammen: mal Anzahl.", undefined, [`${n * n} · π · ${fmt(dd / 2)}² ≈ ${fmt(Math.round(coins * 10) / 10)} cm²`])]),
        S("Wie viel Prozent des Kartons bleiben leer? Runde auf Zehntel.", [line("Leer: ", rgap(empty, 1, [mr(wrongFill, "Das ist der Anteil, den die Münzen bedecken. Gefragt ist der freie Teil.", 0)], { unit: "%", width: 5, roundSlack: 1 }))],
          "Leer ist, was nicht von den Münzen bedeckt wird. Wie viel Prozent bedecken die Münzen?", "Wie hängen der bedeckte und der freie Anteil zusammen?",
          [wl("Leerer Anteil", "Prozentanteil der Münzen = Münzfläche : Kartonfläche. Der Rest bis 100 % ist leer.", undefined, [`${fmt(Math.round(coins * 10) / 10)} : ${box} ≈ ${fmt(Math.round(wrongFill * 10) / 10)} %`, `100 % − ${fmt(Math.round(wrongFill * 10) / 10)} % ≈ ${fmt(Math.round(empty * 10) / 10)} %`])]),
        S(`Der Karton wird stattdessen mit viel mehr, kleineren Münzen gefüllt, ebenfalls in einem Quadratraster. Bleibt dann weniger Platz frei?`, [same(rng, "kleineren Münzen")],
          "Rechne den leeren Anteil für eine andere Zahl Münzen aus. Verändert er sich?", "Wie groß ist der freie Anteil bei 2 × 2 und bei 3 × 3 Münzen?",
          [wl("Immer gleich", "Karton: (n · d)². Münzen: n² · π · (d : 2)² = n² · d² · π : 4. Beim Teilen kürzt sich n² · d² weg. Der Anteil der Münzen ist immer π : 4, es bleiben 1 − π : 4 ≈ 21,5 % frei.")]),
      ],
    };
  }
  if (level === 2) {
    const s = pick(rng, [24, 30, 36, 48, 60, 72, 120]);
    const m1 = pick(rng, [2, 3]);
    const m2 = retry(() => { const v = pick(rng, [4, 5, 6, 8, 10]); return s % v === 0 && s % (m1 * 1) === 0 && v !== m1 * m1 ? v : null; });
    const dd1 = s / m1, dd2 = s / m2;
    const filled = (m: number, d: number) => m * m * PI * (d / 2) ** 2;
    return {
      steps: [
        S("Berechne für beide Anordnungen den Anteil, der frei bleibt. Runde auf Zehntel.",
          [text(`Ein quadratischer Karton mit der Seite ${s} cm. Anordnung 1: ${m1 * m1} Münzen mit Durchmesser ${fmt(dd1)} cm im Quadratraster. Anordnung 2: ${m2 * m2} Münzen mit Durchmesser ${fmt(dd2)} cm im Quadratraster.`),
            tab(["", "leer"], [["Anordnung 1", [rgap(100 * (1 - filled(m1, dd1) / (s * s)), 1, [mr(100 * filled(m1, dd1) / (s * s), "Das ist der Anteil, den die Münzen bedecken.", 0)], { unit: "%", width: 5 })]], ["Anordnung 2", [rgap(100 * (1 - filled(m2, dd2) / (s * s)), 1, [mr(100 * filled(m2, dd2) / (s * s), "Das ist der Anteil, den die Münzen bedecken.", 0)], { unit: "%", width: 5 })]]])],
          "Münzfläche: Anzahl mal π mal Radius². Karton: Seite mal Seite.", "Wie viel Fläche bedecken alle Münzen der Anordnung 1, und wie groß ist der Karton?",
          [wl("Leer", "Leerer Anteil = 100 % minus (Münzfläche : Kartonfläche).", undefined, [[m1, dd1], [m2, dd2]].map(([m, d], i) => `Anordnung ${i + 1}: 100 % − ${fmt(Math.round(100 * filled(m, d) / (s * s) * 10) / 10)} % ≈ ${fmt(Math.round(100 * (1 - filled(m, d) / (s * s)) * 10) / 10)} %`))]),
        S("Welche Anordnung lässt mehr Platz frei?", [pickOne(rng, "Beide gleich viel: Es bleiben jeweils etwa 21,5 % frei.", [
          ["Anordnung 1, weil die Münzen größer sind und die Lücken größer bleiben.", "Vergleiche deine beiden Ergebnisse aus dem letzten Schritt."],
          ["Anordnung 2, weil es mehr Zwischenräume gibt.", "Die Zwischenräume sind zwar mehr, aber jeder ist kleiner. Vergleiche deine Ergebnisse."],
          ["Das lässt sich nicht vergleichen, weil die Zahl der Münzen verschieden ist.", "Prozentanteile lassen sich immer vergleichen. Schau auf deine zwei Ergebnisse."],
        ], 0)], "Vergleiche die zwei leeren Anteile aus Schritt 1.", "Vergleiche deine beiden Ergebnisse aus Schritt 1.",
        [wl("Gleich", "Der Anteil der Münzen ist immer π : 4 vom Quadrat über einem Münzdurchmesser. Er hängt nicht von der Zahl der Münzen ab.")]),
      ],
    };
  }
  const n = pick(rng, [4, 5, 6, 8, 10, 12]);
  const s = pick(rng, [24, 40, 48, 60, 72, 80, 96, 100, 120]);
  const r = s / (2 * n);
  const rShown = fmt(r2(r));
  const exactR = Math.abs(r - r2(r)) < 1e-9;
  const rText = exactR ? `${rShown} cm` : `etwa ${rShown} cm`;
  // Wer mit dem gerundeten Radius oder der gerundeten Fläche weiterrechnet, liegt etwas daneben und soll richtig sein
  const areaSlack = exactR ? 0 : Math.ceil(PI * n * s * 0.005) + 1;
  const freeGap = (slack: number) => rgap(s * s - n * n * PI * r * r, 0, [mr(n * n * PI * r * r, "Das ist die Fläche der Münzen. Gesucht ist der freie Teil.", 0)], { unit: "cm²", width: 5, ...(slack ? { roundSlack: slack } : {}) });
  const shareGap = (slack: number) => rgap(empty, 2, [mr(wrongFill, "Das ist der Anteil, den die Münzen bedecken.", 0)], { unit: "%", width: 6, roundSlack: slack });
  // Auch die Prozent aus der angenommenen Fläche (exakt oder aus dem gerundeten Radius, mit oder ohne ganze cm²) zählen
  const free = (radius: number) => s * s - n * n * PI * radius * radius;
  const shares = [free(r), free(r2(r))].flatMap((a) => [a, Math.round(a)]).map((a) => r2((100 * a) / (s * s)));
  const shareSlack = Math.max(3, ...shares.map((p) => Math.round(Math.abs(p - r2(empty)) * 100)));
  const known = (radius: string) => text(`Alle ${n * n} Münzen haben den Radius ${radius}.`);
  return {
    steps: [
      S(`Ein quadratischer Karton mit der Seite ${s} cm wird mit ${n * n} gleich großen Münzen in ${n} Reihen zu je ${n} Münzen gefüllt. Die Münzen berühren sich und den Rand. Wie groß ist der Radius einer Münze? Runde auf Hundertstel.`,
        [line("Radius: ", rgap(r, 2, [mr(s / n, "Das ist der Durchmesser einer Münze. Gefragt ist der Radius.", 0)], { unit: "cm", width: 6 }))],
        `In einer Reihe liegen ${n} Münzen nebeneinander. Zusammen sind sie so breit wie der Karton.`, "Wie breit ist eine Münze, und wie hängen Durchmesser und Radius zusammen?",
        [wl("Radius", `${n} Münzen nebeneinander sind ${s} cm breit. Jede hat den Durchmesser ${exactR ? "" : "etwa "}${fmt(r2(s / n))} cm und den Radius ${rText}.`)]),
      S("Wie viel Quadratzentimeter des Kartons bleiben frei? Runde auf ganze cm².", [exactR ? known(rText) : was(known(rText), known(`${fmt(r)} cm`)),
        exactR ? line("Frei: ", freeGap(0)) : was(line("Frei: ", freeGap(areaSlack)), line("Frei: ", freeGap(0)))],
        "Wie groß ist der Karton, wie groß sind alle Münzen zusammen?", "Was musst du von der Kartonfläche abziehen?",
        [wl("Freie Fläche", "Freie Fläche = Kartonfläche minus Fläche aller Münzen.", undefined, [`${s * s} − ${n * n} · π · (${s} : ${2 * n})² ≈ ${fmt(Math.round(s * s - n * n * PI * r * r))} cm²`])]),
      S("Wie viel Prozent bleiben frei? Runde auf Hundertstel.", [was(line("Frei: ", shareGap(shareSlack)), line("Frei: ", shareGap(3)))],
        "Welchen Anteil des Kartons machen die freien Quadratzentimeter aus?", "Mit welchem Wert rechnest du, damit die Rundung aus dem letzten Schritt nicht stört?",
        [wl("Prozent", "Freie Fläche geteilt durch Kartonfläche.", undefined, [`${fmt(Math.round(s * s - n * n * PI * r * r))} : ${s * s} ≈ ${fmt(Math.round(empty * 100) / 100)} %`])]),
      S(`Der Karton wird mit ${n * n * 4} noch kleineren Münzen im Quadratraster gefüllt. Bleibt dann anteilig weniger frei?`, [same(rng, "noch kleineren Münzen")],
        "Wie ändern sich Münzfläche und Kartonfläche, wenn es mehr Reihen gibt?", "Wie groß ist der freie Anteil bei 2 × 2 und bei 3 × 3 Münzen?",
        [wl("Immer gleich", "Karton: (n · d)². Münzen: n² · π · (d : 2)² = n² · d² · π : 4. Beim Teilen kürzt sich n² · d² weg. Der Anteil der Münzen ist immer π : 4, es bleiben 1 − π : 4 ≈ 21,5 % frei.")]),
    ],
  };
}

// ===========================================================================

export const knobelK10KreisBlocks: BlockDef[] = [
  block("knobel-kreis-seil", seil),
  block("knobel-kreis-pizza", pizza),
  block("knobel-kreis-hippokrates", hippokrates),
  block("knobel-kreis-karton", karton),
];
