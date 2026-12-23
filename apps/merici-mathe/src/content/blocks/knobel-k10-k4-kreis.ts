// Klasse 10 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Kreisberechnungen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Erst vermuten (ohne Wertung), dann rechnen. Bilder aus util-knobel-k10-bilder.

import type { BlockDef, Level, Rng } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickOne, retry, rgap, S, tab, text, wl } from "./util-knobel-k10";
import { boxesFig, cellsFig, guess, moonsFig, pizzaFig, ropeFig, squareRopeFig } from "./util-knobel-k10-bilder";

const PI = Math.PI;
const r2 = (v: number) => Math.round(v * 100) / 100;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
// knobel-kreis-seil: Das Seil um die Erde

function seil(level: Level, rng: Rng): Draft {
  const d = level === 3 ? pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 25, 30]) : pick(rng, [1, 2, 3, 4, 5, 6, 8]);
  const gapCm = (100 * d) / (2 * PI);
  const cm = fmt(Math.round(gapCm));
  const gapField = (label: string) => line(label, rgap(gapCm, 0, [mr((100 * d) / PI, "Das wäre der Unterschied der Durchmesser. Der Abstand ist der Unterschied der Radien.", 0), mr(100 * d, "Die Verlängerung ist der Unterschied der Umfänge, nicht der Radien.", 0)], { unit: "cm" }));
  const story = text(`Ein Seil liegt straff um die Erde, rund 40 000 km lang. Nun macht jemand es nur ${d} m länger und hebt es überall gleich weit ab.`);
  const big = guess(rng, "Was passt unter dem Seil hindurch?", ["Nicht einmal ein Blatt Papier", "Eine Ameise, aber keine Maus", "Eine Katze", "Nur etwas, das man kaum messen kann"], 2, [story, ropeFig("Erde")]);
  const derive = [wl("Umfang und Radius", "Neuer Umfang minus alter Umfang ist die Verlängerung. Mit U = 2πr ist das 2π mal der Unterschied der Radien.", undefined, [`${fmt(100 * d)} cm = 2π · Abstand`, `Abstand = ${fmt(100 * d)} cm : (2π) ≈ ${cm} cm`])];
  if (level === 1) {
    const ball = pick(rng, ["einen Tennisball", "einen Fußball", "einen Basketball", "einen Apfel"]);
    return {
      steps: [
        big,
        S("Wie groß ist der Abstand bei der Erde wirklich? Runde auf ganze Zentimeter.", [ropeFig("Erde"), gapField("Abstand: ")],
          "Du kennst den Erdradius nicht. Brauchst du ihn? Vergleiche Umfang vorher und nachher.", "Schreibe U = 2πr für den alten und den neuen Radius hin und ziehe ab.", derive),
        S(`Jetzt liegt das Seil um ${ball} und wird ebenfalls um ${d} m länger gemacht. Wie groß ist der Abstand? Runde auf ganze Zentimeter.`, [ropeFig("Ball"), gapField("Abstand: ")],
          "Sieh dir deine Rechnung für die Erde an. Wo kam der Radius vor?", "Ziehe noch einmal den alten Umfang vom neuen ab.",
          [wl("Der Radius fällt weg", `Bei der Erde und beim Ball ist der Abstand gleich, etwa ${cm} cm. In der Rechnung kommt kein Radius vor.`, undefined, [`${fmt(100 * d)} cm : (2π) ≈ ${cm} cm`])]),
      ],
    };
  }
  if (level === 2) {
    const [planet, umfang] = pick(rng, [["die Erde", "40 000 km"], ["den Mond", "10 900 km"], ["den Mars", "21 300 km"], ["den Jupiter", "449 000 km"], ["die Venus", "38 000 km"]]);
    return {
      steps: [
        guess(rng, `Zwei Seile: eines um ${planet}, eines um einen Tennisball. Beide werden um ${d} m länger. Wo steht das Seil weiter ab?`, ["Beim großen Himmelskörper viel weiter", "Beim Tennisball viel weiter", "Bei beiden gleich weit"], 2, [ropeFig("groß oder klein")]),
        S("Berechne beide Abstände. Runde auf ganze Zentimeter.", [text(`${planet.split(" ")[1]}, Umfang etwa ${umfang}. Tennisball, Umfang etwa 21 cm.`), tab(["Seil um", "Abstand"], [[planet.split(" ")[1], [rgap(gapCm, 0, [mr((100 * d) / PI, "Das wäre der Unterschied der Durchmesser.", 0)], { unit: "cm" })]], ["Tennisball", [rgap(gapCm, 0, [mr((100 * d) / PI, "Das wäre der Unterschied der Durchmesser.", 0)], { unit: "cm" })]]])],
          "Rechne mit Buchstaben: alter Umfang 2πr, neuer Umfang 2πR. Was ist R − r?", "Der Umfang wächst bei beiden um dieselbe Länge. Was heißt das für den Radius?", derive),
        S(`Umgekehrt: Das Seil soll überall ${d + 1} m von der Erde abstehen. Wie viel länger muss es werden? Runde auf Zehntel.`, [line("Verlängerung: ", rgap(2 * PI * (d + 1), 1, [mr(PI * (d + 1), "Der Umfang ist 2π mal der Radius, nicht π mal.", 0), mr(d + 1, "Das ist nur der Abstand. Der Umfang wächst um 2π mal den Abstand.", 0)], { unit: "m" }))],
          "Wie viel größer wird der Umfang, wenn der Radius um den Abstand wächst?", "Setze r und r plus Abstand in U = 2πr ein und ziehe ab.",
          [wl("Verlängerung", "Sie ist 2π mal der Abstand, egal wie groß die Erde ist.", undefined, [`2π · ${d + 1} m ≈ ${fmt(r1(2 * PI * (d + 1)))} m`])]),
      ],
    };
  }
  const x = (100 * d) / 8;
  return {
    steps: [
      guess(rng, `Stell dir eine würfelförmige Erde vor. Ein Seil liegt straff um ihren quadratischen Querschnitt und wird ${d} m länger. Es läuft eckig mit und steht überall gleich weit ab. Wie weit, verglichen mit der runden Erde (etwa ${cm} cm)?`, ["Genauso weit", "Weniger weit", "Weiter", "Das hängt von der Größe des Würfels ab"], 1, [squareRopeFig(false)]),
      S("Das Seil bleibt eckig. Wie groß ist der Abstand x? Runde auf Zehntel.", [text("Die Seite der Erde ist s. Das neue Seil ist wieder ein Quadrat."), squareRopeFig(false), line("x = ", rgap(x, 1, [mr(x * 2, "Jede Seite wird an beiden Enden um x länger. Zähle alle vier Seiten.", 0), mr(gapCm, "Das gilt für den Kreis. Hier sind die Seiten gerade und die Ecken spitz.", 0)], { unit: "cm" }))],
        "Wie lang ist eine Seite des neuen Quadrats? Sie ragt links und rechts über die Erde hinaus.", "Die neue Seite ist s plus 2x. Wie lang ist dann das ganze Seil?",
        [wl("Eckig", "Jede Seite wird um 2x länger, alle vier zusammen um 8x.", undefined, [`8 · x = ${fmt(100 * d)} cm`, `x = ${fmt(100 * d)} cm : 8 = ${fmt(x)} cm`])]),
      S("Jetzt darf sich das Seil an den Ecken rund legen. So ist jeder Punkt des Seils genau x von der Erde entfernt. Wie groß ist x jetzt? Runde auf ganze Zentimeter.", [squareRopeFig(true), line("x = ", rgap(gapCm, 0, [mr(x, "Das war das eckige Seil. An den runden Ecken liegen jetzt Viertelkreise.", 0)], { unit: "cm" }))],
        "Zerlege das Seil in gerade Stücke und vier Bögen. Wie lang sind die geraden Stücke?", "Die vier Viertelkreise ergeben zusammen welche Figur?",
        [wl("Rund um die Ecken", "Die geraden Stücke sind zusammen 4s. Die vier Viertelkreise ergeben einen ganzen Kreis mit Radius x.", undefined, [`2π · x = ${fmt(100 * d)} cm`, `x ≈ ${cm} cm`])]),
      S("Warum ist das Ergebnis jetzt dasselbe wie bei der runden Erde?", [pickOne(rng, "Die Ecken ergeben zusammen einen Kreis mit Radius x.", [
        ["Ein Quadrat und ein Kreis haben immer denselben Umfang.", "Sie haben verschiedene Umfänge. Schau auf die Teile des Seils, die neu dazukommen."],
        ["Die Erde ist so groß, dass die Form keine Rolle spielt.", "Die Größe hat in keiner deiner Rechnungen eine Rolle gespielt. Es liegt an den Ecken."],
        ["Die geraden Stücke werden an den Ecken um 2x länger.", "So war es beim eckigen Seil. Beim runden Seil bleiben die geraden Stücke so lang wie die Seiten."],
      ], 0)], "Was passiert mit den geraden Stücken, was mit den Ecken?", "Lege die vier Eckstücke in Gedanken aneinander.",
        [wl("Überraschung", "Bei jeder Form ohne Einbuchtungen kommt außen genau ein voller Kreis mit Radius x dazu. Die Verlängerung ist 2π · x.")]),
    ],
  };
}

// ===========================================================================
// knobel-kreis-pizza: Pizza-Preis

function pizza(level: Level, rng: Rng): Draft {
  const area = (d: number) => (PI * d * d) / 4;
  const eur = (v: number) => `${fmt(v)} €`;
  const areaGap = (d: number) => rgap(area(d), 0, [mr(PI * d, "Das ist der Umfang. Gesucht ist die Fläche.", 0), mr(PI * d * d, "Du hast mit dem Durchmesser statt mit dem Radius gerechnet.", 0)], { unit: "cm²", width: 5 });
  if (level === 3) {
    const { d1, p1, p2 } = retry(() => {
      const d1 = pick(rng, [24, 26, 28, 30]);
      const p1 = pick(rng, [6, 7, 8, 9]);
      const p2 = pick(rng, [11, 12, 13, 14, 15, 16]);
      const dExact = Math.sqrt((d1 * d1 * p2) / p1);
      return Math.abs(dExact - Math.round(dExact)) > 0.08 && p2 > p1 + 3 ? { d1, p1, p2 } : null;
    });
    const dExact = Math.sqrt((d1 * d1 * p2) / p1);
    const aMin = (p2 * area(d1)) / p1;
    const naive = Math.ceil((d1 * p2) / p1);
    const opts = [...new Set([naive, Math.ceil(dExact), Math.ceil(dExact) + 3, d1 + (p2 - p1)])].sort((x, y) => x - y).map((v) => `${v} cm`);
    return {
      steps: [
        guess(rng, `Die kleine Pizza (${d1} cm) kostet ${eur(p1)}. Ab welchem Durchmesser lohnt sich die große für ${eur(p2)}?`, opts, opts.indexOf(`${Math.ceil(dExact)} cm`)),
        S("Wie viel Fläche muss die große Pizza haben, damit ein Quadratzentimeter genauso viel kostet wie bei der kleinen? Runde auf ganze cm².", [line("Fläche: ", rgap(aMin, 0, [mr((area(d1) * p1) / p2, "Die große Pizza kostet mehr, also braucht sie mehr Fläche.", 0), mr(area(d1) + (p2 - p1), "Preis und Fläche wachsen im selben Verhältnis, nicht um denselben Betrag.", 0)], { unit: "cm²", width: 5, roundSlack: 2 }))],
          "Wie viel Fläche hat die kleine Pizza, und wie viel mal so teuer ist die große?", "Die große kostet ein Vielfaches der kleinen. Dann braucht sie dasselbe Vielfache an Fläche.",
          [wl("Fläche", "Gleicher Preis je cm² heißt: Die Fläche wächst im selben Verhältnis wie der Preis.", undefined, [`π · ${fmt(d1 / 2)}² · ${p2} : ${p1} ≈ ${fmt(Math.round(aMin))} cm²`])]),
        S("Wie groß muss der Durchmesser mindestens sein, damit die große Pizza je cm² billiger ist? Gib ganze Zentimeter an.", [pizzaFig(d1, 1.4 * d1, 1, "? cm"), line("Durchmesser: ", num(Math.ceil(dExact), { width: 3, signed: false, decimal: false, unit: "cm", mistakes: [mr(naive, "Du hast den Durchmesser mit dem Preisverhältnis vervielfacht. Die Fläche wächst aber mit dem Quadrat.", 0), mr(Math.floor(dExact), "Bei diesem Durchmesser ist die große noch nicht billiger. Prüfe die Fläche.", 0)] }))],
          "Welcher Radius gehört zu der Fläche aus dem letzten Schritt?", "Stelle A = π · r² nach r um. Gesucht ist der Durchmesser.",
          [wl("Durchmesser", `Gleich teuer wäre sie bei ${fmt(r2(dExact))} cm. Ab ${Math.ceil(dExact)} cm lohnt sie sich.`, undefined, [`${d1} · √(${p2} : ${p1}) ≈ ${fmt(r2(dExact))} cm`])]),
      ],
    };
  }
  const { d1, d2 } = retry(() => {
    const d1 = pick(rng, level === 1 ? [16, 18, 19, 20, 21, 22, 23, 24, 25, 26] : [20, 21, 22, 23, 24, 25, 26, 27, 28]);
    const d2 = pick(rng, [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 40]);
    const ratio = (d2 * d2) / (d1 * d1);
    return d2 > d1 + 3 && Math.abs(ratio - 2) > 0.02 && ratio > 1.4 && ratio < 2.7 ? { d1, d2 } : null;
  });
  const two = 2 * area(d1), one = area(d2);
  const first = guess(rng, `Für dasselbe Geld: Wo bekommst du mehr Pizza, bei zwei Pizzen mit ${d1} cm oder bei einer mit ${d2} cm?`, ["Bei den zwei kleinen", "Bei der einen großen", "Es ist genau gleich viel"], one > two ? 1 : 0, [pizzaFig(d1, d2, 2)]);
  const second = S("Rechne nach. Runde auf ganze cm².", [tab(["", "Fläche"], [[`beide kleinen (${d1} cm) zusammen`, [rgap(two, 0, [mr(area(d1), "Das ist nur eine kleine Pizza. Es sind zwei.", 0), mr(2 * PI * d1, "Das ist der Umfang. Gesucht ist die Fläche.", 0)], { unit: "cm²", width: 5 })]], [`die große (${d2} cm)`, [areaGap(d2)]]])],
    "Die Fläche eines Kreises ist π mal Radius mal Radius.", `Welchen Radius hat eine Pizza mit ${d1} cm Durchmesser?`,
    [wl("Flächen", "Fläche = π · r² mit r = Durchmesser : 2.", undefined, [`2 · π · ${fmt(d1 / 2)}² ≈ ${fmt(Math.round(two))} cm²`, `π · ${fmt(d2 / 2)}² ≈ ${fmt(Math.round(one))} cm²`])]);
  const third = S(`Legt man die zwei kleinen nebeneinander, sind sie ${2 * d1} cm breit, die große nur ${d2} cm. Zeigt das, dass die zwei kleinen mehr Pizza sind?`, [pizzaFig(d1, d2, 2), pickOne(rng, "Nein, denn die Fläche wächst mit dem Quadrat des Durchmessers.", [
    ["Ja, wer zusammen breiter ist, hat auch mehr Fläche.", "Zwei Pizzen mit halbem Durchmesser sind zusammen genauso breit wie die ganze. Haben sie auch so viel Fläche?"],
    ["Nein, denn die zwei kleinen haben zusammen mehr Rand.", "Der Rand sagt nicht, wie viel Fläche innen liegt."],
    ["Nein, denn zwischen zwei Kreisen bleibt immer eine Lücke.", "Die Kreise berühren sich nur. Auch ohne Lücke zählt die Breite allein nicht."],
  ], 0)], "Denk an zwei Pizzen, die genau halb so breit sind wie die große.", "Was passiert mit der Fläche, wenn der Durchmesser halbiert wird?",
    [wl("Breite ist nicht Fläche", `Halber Durchmesser gibt nur ein Viertel der Fläche. Hier: ${fmt(Math.round(two))} cm² bei den zwei kleinen, ${fmt(Math.round(one))} cm² bei der großen.`)]);
  if (level === 1) return { steps: [first, second, third] };
  const dEq = d1 * Math.SQRT2;
  const fourth = S("Wie groß müsste eine einzelne Pizza sein, damit sie genau so viel Fläche hat wie die zwei kleinen? Runde auf Zehntel.", [line("Durchmesser: ", rgap(dEq, 1, [mr(2 * d1, "Mit dem doppelten Durchmesser hat sie die vierfache Fläche, nicht die doppelte.", 0), mr(d1 * 1.5, "Die Fläche wächst mit dem Quadrat des Durchmessers. Welche Zahl mal sich selbst ergibt 2?", 0)], { unit: "cm", width: 5 }))],
    "Um welchen Faktor muss die Fläche wachsen? Um welchen Faktor wächst dann der Durchmesser?", "Ein Faktor k beim Durchmesser gibt k² bei der Fläche.",
    [wl("Wurzel aus 2", "Doppelte Fläche heißt: Der Durchmesser wird mit √2 vervielfacht.", undefined, [`${d1} · √2 ≈ ${fmt(r1(dEq))} cm`])]);
  return { steps: [first, second, third, fourth] };
}

// ===========================================================================
// knobel-kreis-hippokrates: Die Möndchen des Hippokrates

function hippokrates(level: Level, rng: Rng): Draft {
  const [a, b] = level === 3
    ? retry(() => { const x = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), y = pick(rng, [5, 6, 7, 8, 9, 10, 12, 14, 15, 16]); return y >= x + 2 && y <= 2.5 * x ? [x, y] : null; })
    : (() => { const v = pick(rng, level === 1 ? Array.from({ length: 24 }, (_, i) => 2 * (i + 1)) : Array.from({ length: 24 }, (_, i) => 2 * i + 3)); return [v, v]; })();
  const c2 = a * a + b * b;
  const T = (a * b) / 2, Ka = (PI * a * a) / 8, Kb = (PI * b * b) / 8, H = (PI * c2) / 8;
  const fig = moonsFig(a, b, `${a} cm`, `${b} cm`);
  const story = text("Vor etwa 2 400 Jahren konnte niemand die Fläche eines Kreises exakt angeben. Trotzdem fand Hippokrates eine Figur mit runden Rändern, deren Fläche er ganz genau kannte.");
  const intro = text(`Ein rechtwinkliges Dreieck hat die Katheten ${a} cm und ${b} cm. Über den Katheten liegen Halbkreise nach außen, über der Hypotenuse liegt ein Halbkreis auf der Seite des Dreiecks. Die roten Teile heißen Möndchen.`);
  const vermutung = guess(rng, "Was ist größer, die beiden Möndchen zusammen oder das Dreieck?", ["Die Möndchen", "Das Dreieck", "Beide gleich groß"], 2, [story, intro, fig]);
  const flaechen = S("Berechne die Flächen. Runde auf Hundertstel.", [fig, tab(["", "Fläche"], [["Dreieck", [num(T, { width: 5, unit: "cm²", signed: false, mistakes: [mr(a * b, "Das ist ein Rechteck. Das Dreieck ist halb so groß.", 0)] })]],
    ...(a === b
      ? [["Halbkreis über einer Kathete", [rgap(Ka, 2, [mr((PI * a * a) / 4, "Du hast den ganzen Kreis oder den falschen Radius genommen.", 1)], { unit: "cm²", width: 6, roundSlack: 20 })]] as never]
      : [[`Halbkreis über ${a} cm`, [rgap(Ka, 2, [mr(Ka * 4, "Der Radius ist die halbe Seite.", 1)], { unit: "cm²", width: 6, roundSlack: 20 })]] as never, [`Halbkreis über ${b} cm`, [rgap(Kb, 2, [mr(Kb * 4, "Der Radius ist die halbe Seite.", 1)], { unit: "cm²", width: 6, roundSlack: 20 })]] as never]),
    ["Halbkreis über der Hypotenuse", [rgap(H, 2, [mr(Ka, "Das ist der Halbkreis über einer Kathete. Die Hypotenuse ist länger.", 2), mr(4 * H, "Der Radius ist die halbe Hypotenuse.", 2)], { unit: "cm²", width: 6, roundSlack: 20 })]]])],
    "Ein Halbkreis ist die Hälfte von π · r². Die Länge der Hypotenuse liefert Pythagoras.", "Der Radius ist immer die halbe Seite. Was ist c² bei diesem Dreieck?",
    [wl("Dreieck", "Kathete mal Kathete durch 2.", undefined, [`${a} · ${b} : 2 = ${fmt(T)} cm²`]), wl("Halbkreise über den Katheten", "Radius ist die halbe Kathete.", undefined, a === b ? [`π · ${fmt(a / 2)}² : 2 ≈ ${fmt(r2(Ka))} cm²`] : [`π · ${fmt(a / 2)}² : 2 ≈ ${fmt(r2(Ka))} cm²`, `π · ${fmt(b / 2)}² : 2 ≈ ${fmt(r2(Kb))} cm²`]),
      wl("Halbkreis über der Hypotenuse", `Nach Pythagoras ist c² = ${c2}, also ist der Radius c : 2.`, undefined, [`π · ${c2} : 8 ≈ ${fmt(r2(H))} cm²`])]);
  const moon = S("Wie groß sind die beiden Möndchen zusammen? Runde auf Zehntel.", [fig, line("Möndchen: ", rgap(T, 1, [mr(Ka + Kb, "Das sind die beiden kleinen Halbkreise. Ein Teil davon liegt im großen Halbkreis.", 0), mr(Ka + Kb + T, "Der große Halbkreis muss noch weg.", 0)], { unit: "cm²", width: 6 }))],
    "Aus welchen Teilen besteht die ganze Figur? Zähle sie auf zwei Arten.", "Kleine Halbkreise plus Dreieck ist gleich großer Halbkreis plus Möndchen.",
    [wl("Möndchen", "Die ganze Figur ist: kleine Halbkreise plus Dreieck. Sie ist auch: großer Halbkreis plus Möndchen.", undefined, [`${fmt(r2(Ka))} + ${fmt(r2(Kb))} + ${fmt(T)} − ${fmt(r2(H))} ≈ ${fmt(r1(T))} cm²`])]);
  const why = S("Die Möndchen sind genau so groß wie das Dreieck. Warum klappt das bei jedem rechtwinkligen Dreieck?", [pickOne(rng, "Die kleinen Halbkreise sind zusammen so groß wie der große.", [
    ["Die kleinen Durchmesser sind zusammen so lang wie der große.", "Die Katheten sind zusammen länger als die Hypotenuse. Bei Flächen zählt das Quadrat der Länge."],
    ["Jedes Möndchen ist genau so groß wie ein halbes Dreieck.", "Das stimmt nur bei gleichen Katheten und erklärt nicht, warum es klappt."],
    ["Die Randstücke haben dieselbe Fläche wie das Dreieck.", "Die Randstücke sind der große Halbkreis ohne das Dreieck. Vergleiche die Zahlen."],
  ], 0)], "Addiere die Flächen der kleinen Halbkreise. Vergleiche mit dem großen.", "Die Fläche eines Halbkreises hängt vom Quadrat der Seite ab. Welcher Satz verbindet diese Quadrate?",
    [wl("Pythagoras", "Jeder Halbkreis ist π : 8 mal Seite². Wegen a² + b² = c² sind die kleinen zusammen so groß wie der große. Zieht man die Randstücke ab, bleibt links das Möndchenpaar und rechts das Dreieck.", undefined, [`π : 8 · (${a}² + ${b}²) = π : 8 · ${c2}`])]);
  return { steps: [vermutung, flaechen, moon, why] };
}

// ===========================================================================
// knobel-kreis-karton: Münzen im Karton

function karton(level: Level, rng: Rng): Draft {
  const free = 100 * (1 - PI / 4);
  const hex = 100 * (1 - PI / (2 * Math.sqrt(3)));
  const pctGap = (value: number, mistakes: ReturnType<typeof mr>[]) => rgap(value, 1, mistakes, { unit: "%", width: 5, roundSlack: 1 });
  const covered = "Das ist der Anteil, den die Münzen bedecken. Gefragt ist der freie Teil.";
  const same = [wl("Immer gleich", "Zu jeder Münze gehört ein Quadrat mit der Seite d. Davon bedeckt die Münze immer denselben Anteil, egal wie klein sie ist.", undefined, [`1 − π : 4 ≈ ${fmt(r1(free))} %`])];
  if (level === 1) {
    const [n1, n2] = pick(rng, [[2, 6], [2, 8], [2, 10], [3, 9], [3, 12], [4, 10]]);
    const lcm = (n1 * n2) / (n1 % 2 === 0 && n2 % 2 === 0 ? 2 : n1 === 3 || n2 === 3 ? 3 : 1);
    const side = lcm * pick(rng, [1, 2, 3, 4, 5, 6, 8, 10].filter((k) => k * lcm >= 18 && k * lcm <= 120));
    return {
      steps: [
        guess(rng, `Zwei gleich große Kartons: in einem ${n1 * n1} große Münzen, im anderen ${n2 * n2} kleine. Wo bleibt mehr Platz frei?`, [`Bei den ${n1 * n1} großen`, `Bei den ${n2 * n2} kleinen`, "In beiden gleich viel"], 2, [boxesFig(n1, n2)]),
        S(`Die Kartons haben die Seitenlänge ${side} cm. Wie viel Prozent bleiben jeweils leer? Runde auf Zehntel.`, [boxesFig(n1, n2), tab(["Münzen", "leer"], [[String(n1 * n1), [pctGap(free, [mr(100 - free, covered, 0)])]], [String(n2 * n2), [pctGap(free, [mr(100 - free, covered, 0)])]]])],
          "Wie breit ist eine Münze? Daraus bekommst du die Fläche aller Münzen.", `Bei ${n1 * n1} Münzen hat jede den Durchmesser ${fmt(side / n1)} cm.`,
          [wl("Große Münzen", "Leer ist der Karton ohne die Münzen.", undefined, [`${n1 * n1} · π · ${fmt(side / n1 / 2)}² ≈ ${fmt(Math.round(n1 * n1 * PI * (side / n1 / 2) ** 2))} cm²`, `1 − π : 4 ≈ ${fmt(r1(free))} %`]), wl("Kleine Münzen", "Die Rechnung gibt denselben Anteil.", undefined, [`${n2 * n2} · π · ${fmt(side / n2 / 2)}² ≈ ${fmt(Math.round(n2 * n2 * PI * (side / n2 / 2) ** 2))} cm²`])]),
        S("Warum kommt beide Male dasselbe heraus?", [pickOne(rng, "Jede Münze füllt in ihrem kleinen Quadrat denselben Anteil.", [
          ["Kleine Münzen haben viele kleine Lücken, große wenige, die gleich breit sind.", "Die Lücken zwischen kleinen Münzen sind auch kleiner."],
          ["Alle Münzen zusammen haben immer denselben Umfang.", "Der Umfang spielt für die freie Fläche keine Rolle."],
          ["Die Münzen berühren sich in beiden Kartons an gleich vielen Stellen.", "Bei mehr Münzen gibt es mehr Berührstellen."],
        ], 0)], "Teile den Karton in kleine Quadrate, eines um jede Münze.", "Was passiert mit Quadrat und Münze, wenn beide halb so breit werden?", same),
      ],
    };
  }
  if (level === 2) {
    const d = pick(rng, [2, 3, 4, 5, 6]);
    const n = pick(rng, [4, 5, 6, 8]);
    const s = n * d;
    const k = pick(rng, [5, 6, 7, 8, 9, 10, 11, 12].filter((v) => v !== n && v !== 2 * n));
    const floor = k * k * d * d;
    return {
      steps: [
        guess(rng, `In einen quadratischen Karton mit ${s} cm Seite passen ${n * n} Münzen mit ${d} cm Durchmesser im Raster. Wie ist der leere Anteil, wenn man nur halb so breite Münzen nimmt?`, ["Viel kleiner", "Ein bisschen kleiner", "Gleich"], 2, [boxesFig(n, 2 * n, [`${n * n} Münzen`, "halb so breit"])]),
        S(`Wie viele halb so breite Münzen passen hinein, und wie viel Prozent bleiben dann leer? Runde auf Zehntel.`, [line("Münzen: ", num(4 * n * n, { width: 4, signed: false, decimal: false, mistakes: [mr(2 * n * n, "Halbe Breite heißt doppelt so viele je Reihe und doppelt so viele Reihen.", 0)] })), line("leer: ", pctGap(free, [mr(100 - free, covered, 0)]))],
          "Wie viele Münzen passen jetzt in eine Reihe, wie viele Reihen gibt es?", "Vergleiche eine Münze mit dem kleinen Quadrat um sie.",
          [wl("Vier Mal so viele", `In eine Reihe passen ${2 * n}, es gibt ${2 * n} Reihen.`, undefined, [`${2 * n} · ${2 * n} = ${4 * n * n}`]), ...same]),
        S(`Ein anderer Karton hat ${fmt(floor)} cm² Bodenfläche und ist quadratisch. Wie viele Münzen mit ${d} cm Durchmesser passen im Raster hinein?`, [line("Anzahl: ", num(k * k, { width: 3, signed: false, decimal: false, mistakes: [mr(k, "Das ist die Zahl in einer Reihe.", 0), mr(Math.floor(floor / (PI * (d / 2) ** 2)), "Die Münzen füllen den Karton nicht ganz. Zähle die kleinen Quadrate.", 0)] }))],
          "Wie groß ist das kleine Quadrat um eine Münze?", "Wie viele kleine Quadrate passen in die Kartonfläche?",
          [wl("Kleine Quadrate", "Jede Münze braucht ein Quadrat mit der Seite d.", undefined, [`${fmt(floor)} : ${d * d} = ${k * k}`])]),
      ],
    };
  }
  const n = pick(rng, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  const dia = pick(rng, [1, 2, 3, 4]);
  const rows = 1 + Math.floor((n - 1) / (Math.sqrt(3) / 2));
  const count = Math.ceil(rows / 2) * n + Math.floor(rows / 2) * (n - 1);
  return {
    steps: [
      guess(rng, "Du legst die Münzen versetzt, wie Orangen im Laden. Bleibt dann weniger Platz frei als im Quadratraster?", ["Ja, deutlich weniger", "Nein, gleich viel", "Nein, sogar mehr"], 0, [cellsFig()]),
      S("Versetzt bilden drei Münzen ein gleichseitiges Dreieck. Wie viel Prozent dieses Dreiecks bleiben frei? Runde auf Zehntel.", [cellsFig(), text("Die Seite des Dreiecks ist ein Münzdurchmesser d. Im Dreieck liegen drei Stücke von Münzen."), line("frei: ", pctGap(hex, [mr(100 - hex, covered, 0), mr(free, "Das ist der Wert für das Quadratraster.", 0)]))],
        "Welchen Winkel hat jedes Münzstück im Dreieck? Was ergeben die drei zusammen?", "Drei Winkel von 60° ergeben zusammen eine halbe Münze. Vergleiche mit der Dreiecksfläche.",
        [wl("Halbe Münze im Dreieck", "Die drei Stücke sind zusammen ein Halbkreis mit Radius d : 2.", undefined, ["Halbkreis = π · d² : 8", "Dreieck = √3 · d² : 4", `1 − π : (2 · √3) ≈ ${fmt(r1(hex))} %`])]),
      S(`Ein Karton ist ${n} Münzen breit und ${n} Münzen hoch, im Quadratraster passen ${n * n}. Versetzt liegen die Reihen nur 0,866 · d auseinander und haben abwechselnd ${n} und ${n - 1} Münzen. Wie viele Reihen und Münzen passen hinein?`, [text(`Die Münzen haben den Durchmesser d = ${dia} cm. Der Karton ist ${n * dia} cm breit und ${n * dia} cm hoch.`), line("Reihen: ", num(rows, { width: 3, signed: false, decimal: false, mistakes: [mr(Math.floor(n / (Math.sqrt(3) / 2)), "Die erste und die letzte Reihe brauchen oben und unten je eine halbe Münze Platz.", 0)] })), line("Münzen: ", num(count, { width: 4, signed: false, decimal: false, mistakes: [mr(rows * n, "Jede zweite Reihe hat eine Münze weniger.", 0), mr(n * n, "Das ist das Quadratraster.", 0)] }))],
        "Die erste Reihe braucht die Höhe d, jede weitere nur 0,866 · d dazu.", `Wie oft passt 0,866 · d in ${n - 1} · d?`,
        [wl("Reihen", "Die erste Reihe ist d hoch, dann bleiben für die weiteren (n − 1) · d.", undefined, [`(${n} − 1) : 0,866 ≈ ${fmt(r2((n - 1) / 0.866))}`, `Also ${rows} Reihen`]), wl("Münzen", count > n * n ? "Trotz der kürzeren Reihen passen mehr Münzen hinein." : "Hier passen nicht mehr hinein: Der Rand verschenkt Platz.", undefined, [`${Math.ceil(rows / 2)} · ${n} + ${Math.floor(rows / 2)} · ${n - 1} = ${count}`])]),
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
