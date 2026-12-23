// Klasse 5 · Kapitel 4 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Flächeninhalt und Umfang.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Gleicher Umfang und andere Fläche (Zaun), Fliesen mit gleicher Fläche,
// Kästchenfiguren mit gleicher Fläche und verschiedenem Umfang. Alles prüft die App selbst.

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  ALL, block, type Cell, cellBox, choiceK, type Draft, fmt, figureRow, hasNoHole, mk, multiK, ng, perimeterOf, pick, randInt, randomCells, retry, sample, shiftCells, stp, table, text, wl,
} from "./util-knobel5";

// ===========================================================================
// knobel-flaeche-gleicher-umfang: Der Zaun

function gleicherUmfang(level: Level, rng: Rng): Draft {
  const rule = "Der Flächeninhalt eines Rechtecks ist Länge mal Breite. Bei festem Zaun wird eine Seite länger, wenn die andere kürzer wird.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  if (level === 1) {
    const u = pick(rng, [12, 16, 20, 24]);
    const [thing, unit] = pick(rng, [["Zaun", "m"], ["Absperrband", "m"], ["Schnur", "dm"], ["Seil", "m"], ["Draht", "dm"]] as [string, string][]);
    const half = u / 2;
    const widths = Array.from({ length: half / 2 + 1 }, (_, i) => i + 1);
    const given = randInt(rng, 1, 3);
    const rows = widths.map((a, i) => i < given
      ? [[fmt(a)], [fmt(half - a)], [fmt(a * (half - a))]]
      : [[fmt(a)], [fmt(half - a)], [ng(a * (half - a), { mistakes: [
        mi(2 * (a + half - a), "Das ist der Umfang, nicht der Flächeninhalt.", "Du hast alle vier Seiten zusammengezählt. Gesucht ist aber Länge mal Breite.", "Multipliziere Breite und Länge dieser Zeile.", "Hier wird multipliziert.", "Umfang gerechnet", 1),
        mi(half, "Das ist die Summe der beiden Seiten.", "Du hast Breite und Länge addiert. Für den Flächeninhalt musst du multiplizieren.", "Multipliziere Breite und Länge dieser Zeile.", "Hier wird multipliziert.", "addiert", 1),
      ] })]]);
    const best = (half / 2) * (half / 2);
    const step1 = stp(`${thing === "Zaun" ? "Ein Zaun" : thing === "Absperrband" ? "Ein Absperrband" : thing === "Schnur" ? "Eine Schnur" : thing === "Seil" ? "Ein Seil" : "Ein Draht"} von ${fmt(u)} ${unit} Länge umschließt ein Rechteck. Berechne den Flächeninhalt für jede Breite.`,
      [{ t: "table", head: [[`Breite in ${unit}`], [`Länge in ${unit}`], [`Fläche in ${unit}²`]], rows }],
      `Der Rand des Rechtecks ist ${fmt(u)} ${unit} lang. Breite und Länge zusammen ergeben immer die Hälfte davon. Multipliziere in jeder Zeile Breite und Länge.`,
      `In der ersten Zeile: ${fmt(1)} ${unit} · ${fmt(half - 1)} ${unit}. Rechne in den leeren Zeilen genauso.`,
      widths.map((a) => `${a} ${unit} · ${half - a} ${unit} = ${a * (half - a)} ${unit}²`).join("; ") + ".",
      [wl("Länge bestimmen", `Der Rand ist ${fmt(u)} ${unit} lang. Breite plus Länge sind die Hälfte, also ${fmt(half)} ${unit}.`, `${fmt(u)} ${unit} : 2 = ${fmt(half)} ${unit}`), wl("Fläche rechnen", "Multipliziere in jeder Zeile Breite und Länge.", ...widths.slice(given).map((a) => `${a} ${unit} · ${half - a} ${unit} = ${a * (half - a)} ${unit}²`))]);
    const areaText = (v: number) => `${fmt(v)} ${unit}²`;
    const right = areaText(best);
    const otherAreas = [...new Set(widths.map((a) => a * (half - a)))].filter((v) => v !== best);
    const wrongAreas = sample(rng, otherAreas, Math.min(3, otherAreas.length));
    const step2 = { ...stp("Welche dieser Flächen ist die größte?", [choiceK(rng, right, wrongAreas.map((v) => ({ text: areaText(v), fb: { message: "Schau in der Tabelle noch einmal auf die Flächen.", why: `Es gibt in der Tabelle eine Fläche, die größer ist als ${areaText(v)}.`, next: "Suche in der Spalte Fläche die größte Zahl.", short: `${areaText(v)} ist nicht die größte Fläche.`, row: 1, tag: "nicht am größten" } })))],
      "Suche in der Tabelle die größte Zahl in der Spalte Fläche.",
      "Vergleiche alle Flächen der Tabelle. Welche ist am größten?",
      `Die größte Fläche hat das Quadrat mit ${fmt(half / 2)} ${unit} Seitenlänge: ${fmt(best)} ${unit}².`,
      [wl("Größte Fläche suchen", "Vergleiche die Flächen der Tabelle und nimm die größte Zahl.", `${fmt(best)} ${unit}²`), wl("Form erkennen", "In dieser Zeile sind Breite und Länge gleich. Es ist ein Quadrat.")]), keyInstruction: "Welche Fläche ist bei diesem Zaun die größte?" };
    return { intro: [{ ...text("Gleicher Umfang muss nicht gleiche Fläche heißen. Das untersuchst du hier."), keyAs: [text("Gleicher Umfang muss nicht gleiche Fläche heißen. Das untersuchst du mit einem Zaun.")] }], steps: [step1, step2] };
  }
  if (level === 2 || level === 3) {
    // Zaun an einer Hauswand: nur drei Seiten
    const z = level === 2 ? pick(rng, Array.from({ length: 22 }, (_, i) => 12 + 4 * i)) : retry(() => { const v = randInt(rng, 15, 79); return v % 2 === 1 ? v : null; });
    const aBest = level === 2 ? z / 4 : Math.round(z / 4);
    const area = (a: number) => a * (z - 2 * a);
    const lo = Math.max(1, aBest - randInt(rng, 1, 4)), hi = Math.min(Math.floor((z - 1) / 2), lo + 5);
    const widths = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const rows = widths.map((a, i) => [[fmt(a)],
      i === 0 ? [fmt(z - 2 * a)] : [ng(z - 2 * a, { mistakes: [
        mi(z - a, "Die Breite kommt zweimal vor.", "Zwei Seiten des Zauns sind Breite. Du hast die Breite nur einmal abgezogen.", "Ziehe die Breite zweimal vom Zaun ab, denn zwei Seiten sind so lang.", "Die Breite zählt zweimal.", "Breite einmal", 0),
        mi(z - 3 * a, "Hier sind es nur zwei Breiten.", "Du hast die Breite dreimal abgezogen. An der Hauswand steht kein Zaun, also bleiben zwei Breiten.", "Wie viele Breiten hat der Zaun? Die Hauswand zählt nicht.", "Zwei Breiten, keine drei.", "dreimal", 0),
      ] })],
      i === 0 ? [fmt(area(a))] : [ng(area(a), { mistakes: [
        mi(a * z, "Hier fehlt etwas: Die Länge ist nicht der ganze Zaun.", "Du hast die Breite mit dem ganzen Zaun multipliziert. Die Länge ist nur das, was nach den beiden Breiten übrig bleibt.", "Multipliziere die Breite mit der Länge aus derselben Zeile.", "Breite mal Länge dieser Zeile.", "falsche Länge", 1),
        mi(a * (z - a), "Die Länge ist falsch berechnet.", "Du hast nur eine Breite vom Zaun abgezogen. Es sind zwei.", "Ziehe zwei Breiten ab, bevor du multiplizierst.", "Zwei Breiten abziehen.", "Breite einmal", 1),
      ] })]]);
    const bestWidth = ng(aBest, { mistakes: [
      mi(Math.round(z / 2), "So breit wird es nicht.", "Bei dieser Breite bliebe kein Zaun mehr für die Länge übrig.", "Teste in der Tabelle, was passiert, wenn die Breite sehr groß wird.", "Die Länge würde null.", "zu breit", 1),
      mi(Math.max(1, aBest - 1), "Es gibt eine Breite mit größerer Fläche.", "Du hast eine Breite genommen, bei der die Fläche noch nicht am größten ist.", "Vergleiche in der Tabelle die Flächen neben deiner Breite. Welche ist größer?", "Nebenan ist die Fläche größer.", "nicht am größten", 1),
      mi(aBest + 1, "Es gibt eine Breite mit größerer Fläche.", "Du hast eine Breite genommen, bei der die Fläche schon wieder kleiner wird.", "Vergleiche in der Tabelle die Flächen neben deiner Breite. Welche ist größer?", "Nebenan ist die Fläche größer.", "nicht am größten", 1),
    ] });
    const maxArea = ng(area(aBest), { width: 5, mistakes: [
      mi(area(aBest) + (level === 3 ? 1 : 0) + z, "Das ist zu groß.", "Diese Fläche gibt es bei keiner Breite. Prüfe sie an der Tabelle.", "Suche die größte Zahl in der Spalte Fläche.", "Aus der Tabelle ablesen.", "falsch gerechnet", 1),
      mi(area(aBest - 1), "Das ist nicht die größte Fläche.", "Du hast die Fläche neben der größten abgelesen.", "Vergleiche die Flächen in der Tabelle. Welche ist am größten?", "Die größte Zahl der Spalte nehmen.", "falsche Zeile", 1),
    ] });
    const step1 = stp(`Ein Zaun von ${fmt(z)} m Länge soll ein Beet an einer Hauswand umgeben. Die Hauswand ist die vierte Seite, dort steht kein Zaun. Berechne in der Tabelle Länge und Fläche.`,
      [{ t: "table", head: [["Breite in m"], ["Länge in m"], ["Fläche in m²"]], rows }],
      `Zwei Seiten des Zauns sind Breite, eine Seite ist Länge. Wie lang ist die Länge, wenn du ${fmt(z)} m verteilen musst?`,
      `In der ersten Zeile ist es vorgemacht. Rechne in der nächsten Zeile: ${fmt(z)} m minus zwei Breiten ist die Länge.`,
      widths.map((a) => `${a} m: Länge ${z - 2 * a} m, Fläche ${area(a)} m²`).join("; ") + ".",
      [wl("Länge", `Der Zaun hat zwei Breiten und eine Länge: Länge = ${fmt(z)} m − 2 · Breite.`, ...widths.slice(1).map((a) => `${fmt(z)} − 2 · ${a} = ${z - 2 * a}`)), wl("Fläche", "Multipliziere Breite und Länge.", ...widths.slice(1).map((a) => `${a} · ${z - 2 * a} = ${area(a)}`))]);
    const step2 = stp("Bei welcher Breite ist die Fläche am größten? Wie groß ist sie dann?",
      [text("Die Breite ist ", bestWidth, " m."), text("Die größte Fläche ist ", maxArea, " m².")],
      "Suche in der Tabelle die größte Fläche. Welche Breite gehört dazu?",
      "Vergleiche die Flächen untereinander. Wo hört es auf, größer zu werden?",
      `Bei ${aBest} m Breite ist die Fläche mit ${area(aBest)} m² am größten.`,
      [wl("Größte Fläche suchen", "Lies in der Tabelle die größte Zahl der Spalte Fläche ab.", `${area(aBest)} m²`), wl("Breite ablesen", "Die Breite aus derselben Zeile ist die gesuchte Breite.", `${aBest} m`)]);
    // ungerade Zaunlänge (Stufe 3): Mit Kommazahlen wäre die Fläche noch etwas größer, gefragt sind ganze Meter
    const whole = <T extends { instruction: string }>(s: T) => (level === 3 ? { ...s, instruction: `${s.instruction} Rechne nur mit ganzen Metern.`, keyInstruction: s.instruction } : s);
    const steps = [whole(step1), whole(step2)];
    {
      const bestMore = level === 2 ? z / 4 + 1 : Math.round((z + 4) / 4);
      steps.push(whole(stp(`Der Zaun wird 4 m länger, also ${fmt(z + 4)} m. Welche Breite hat dann das Beet mit der größten Fläche?`,
        [text("Die beste Breite ist ", ng(bestMore, { mistakes: [
          mi(aBest, "Das ist die beste Breite beim kürzeren Zaun.", "Du hast die beste Breite von vorher genannt. Bei dem längeren Zaun ändert sie sich.", "Wie viele Meter Zaun kommen dazu? Wie verteilen sie sich auf Breite und Länge?", "Die Breite ändert sich.", "alte Breite", 1),
          mi(bestMore + 1, "So breit wird es nicht.", "Du hast zu viel zur Breite dazugerechnet. Von den 4 m zusätzlichem Zaun gehen nur wenige in die Breite.", "Wie oft kommt die Breite im Zaun vor? Wie viel Zaun braucht eine Breite mehr?", "Nur einen Teil zur Breite geben.", "zu viel dazu", 1),
        ] }), " m.")],
        "Suche ein Muster: Wie ändert sich die beste Breite, wenn der Zaun länger wird? Rechne es mit der Tabelle aus Schritt 1 nach.",
        "Probiere es aus: Rechne Länge und Fläche für Breiten um die alte beste Breite mit dem neuen Zaun.",
        `Mit ${z + 4} m Zaun ist die Breite ${bestMore} m am besten.`,
        [wl("Neuer Zaun", `Der Zaun ist ${fmt(z + 4)} m lang. Berechne Länge und Fläche für Breiten in der Nähe von ${fmt(aBest)} m.`, `${fmt(bestMore)} · ${fmt(z + 4 - 2 * bestMore)} = ${fmt(bestMore * (z + 4 - 2 * bestMore))}`), wl("Muster", "Mit 4 m mehr Zaun wird die beste Breite genau 1 m größer.")])));
    }
    return { intro: [text("Ein Zaun mit fester Länge umschließt ein Rechteck. Gesucht ist die größte Fläche.")], steps };
  }
  throw new Error("Stufe");
}

// ===========================================================================
// knobel-flaeche-fliesen: Fliesen mit gleicher Fläche

function pairs(a: number): [number, number][] {
  const out: [number, number][] = [];
  for (let w = 1; w * w <= a; w++) if (a % w === 0) out.push([w, a / w]);
  return out;
}

function fliesen(level: Level, rng: Rng): Draft {
  const rule = "Ein Rechteck mit ganzen Seitenlängen hat den Flächeninhalt A = a · b. Die Seiten sind Teiler der Fläche.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  if (level === 3) {
    const a = randInt(rng, 3, 14), b = retry(() => { const v = randInt(rng, a + 1, 20); return v; });
    const area = a * b, u = 2 * (a + b);
    const stepSum = stp(`Ein Rechteck hat einen Flächeninhalt von ${fmt(area)} cm² und einen Umfang von ${fmt(u)} cm. Wie lang sind Länge und Breite zusammen?`,
      [text("Länge und Breite sind zusammen ", ng(a + b, { mistakes: [
        mi(u, "Das ist der ganze Umfang.", "Im Umfang kommen Länge und Breite je zweimal vor. Länge und Breite zusammen sind nur die Hälfte.", "Wie oft kommt jede Seite im Umfang vor? Was musst du dann tun?", "Der Umfang ist doppelt so groß.", "Umfang genommen", 0),
        mi(u / 4, "Es sind zwei verschiedene Seiten.", "Du hast durch vier geteilt, als wären alle vier Seiten gleich lang. Länge und Breite sind aber verschieden.", "Im Umfang stehen zwei Längen und zwei Breiten. Wie viele sind es von jeder Sorte?", "Zwei Längen, zwei Breiten.", "durch 4 geteilt", 0),
      ] }), " cm lang.")],
      "Der Umfang geht einmal ringsum. Wie viele Längen und wie viele Breiten sind das?",
      "Länge und Breite kommen je zweimal vor. Wie viel ist dann Länge plus Breite?",
      `${u} cm : 2 = ${a + b} cm.`,
      [wl("Umfang aufteilen", "Der Umfang besteht aus zwei Längen und zwei Breiten. Länge plus Breite ist darum die Hälfte.", `${fmt(u)} cm : 2 = ${fmt(a + b)} cm`), wl("Ergebnis", `Länge und Breite sind zusammen ${fmt(a + b)} cm lang.`)]);
    const acceptSides = `x = ${a} or x = ${b}`;
    const sideGap = (v: number) => ng(v, { width: 3, accept: acceptSides, distinct: "seite", acceptMessage: "Mit dieser Zahl passt es nicht. Prüfe: Beide Seiten zusammen und mal genommen müssen zur Aufgabe passen.", mistakes: [
      mi(a + b, "Das ist die Summe der beiden Seiten.", "Du hast Länge und Breite zusammen genommen. Gesucht sind die einzelnen Seiten.", "Suche zwei Zahlen, die zusammen diese Summe ergeben und mit denen man die Fläche als Produkt bekommt.", "Zwei Zahlen mit Summe und Produkt.", "Summe genommen", 1),
      mi(a * b, "Das ist die Fläche.", "Du hast die Fläche genannt. Gesucht sind die Seiten.", "Suche Zahlen, deren Produkt die Fläche ist und deren Summe stimmt.", "Seiten, nicht die Fläche.", "Fläche genannt", 1),
    ] });
    const stepSides = stp("Wie lang sind die beiden Seiten des Rechtecks?",
      [text("Eine Seite ist ", sideGap(a), " cm lang."), text("Die andere Seite ist ", sideGap(b), " cm lang.")],
      `Suche zwei Zahlen, die zusammen ${fmt(a + b)} ergeben und mit denen du ${fmt(area)} als Produkt bekommst.`,
      `Schreibe Paare auf, deren Produkt ${fmt(area)} ist. Prüfe bei jedem Paar die Summe.`,
      `${a} + ${b} = ${a + b}, ${a} · ${b} = ${area}: Die Seiten sind ${a} cm und ${b} cm lang.`,
      [wl("Paare mit dem Produkt suchen", `Suche Paare von Zahlen mit dem Produkt ${fmt(area)}.`, ...pairs(area).map(([p, q]) => `${p} · ${q} = ${area}, Summe ${p + q}`)), wl("Summe prüfen", `Nur ein Paar hat die Summe ${fmt(a + b)}.`, `${a} + ${b} = ${a + b}`)]);
    return { intro: [text("Von einem Rechteck sind Flächeninhalt und Umfang bekannt. Die Seiten sind ganze Zentimeter.")], steps: [stepSum, stepSides] };
  }
  const area = level === 1 ? pick(rng, Array.from({ length: 49 }, (_, i) => 12 + i).filter((n) => pairs(n).length >= 3 && pairs(n).length <= 5)) : pick(rng, Array.from({ length: 97 }, (_, i) => 24 + i).filter((n) => pairs(n).length >= 4 && pairs(n).length <= 8));
  const stuff = pick(rng, ["Quadratfliesen", "Holzplättchen", "Kartonquadrate"]);
  const prs = pairs(area);
  const minU = Math.min(...prs.map(([p, q]) => 2 * (p + q)));
  const bestPair = prs.find(([p, q]) => 2 * (p + q) === minU) as [number, number];
  const countGap = ng(prs.length, { mistakes: [
    mi(prs.length * 2, "Gedrehte Rechtecke zählen nicht doppelt.", "Ein Rechteck mit 2 cm mal 6 cm und eins mit 6 cm mal 2 cm sind dasselbe Rechteck, nur gedreht.", "Zähle jede Form nur einmal. Gehe die Seitenlängen von klein nach groß durch.", "Gedreht ist nicht neu.", "doppelt gezählt", 1),
    mi(prs.length - 1, "Es gibt noch eine Möglichkeit.", "Du hast eine Möglichkeit übersehen, wahrscheinlich eine mit einer größeren Seitenlänge.", "Gehe alle Zahlen von 1 an durch. Welche teilen die Fläche?", "Eine Möglichkeit fehlt.", "eine vergessen", 1),
    mi(prs.length + 1, "Das sind zu viele.", "Du hast eine Möglichkeit gezählt, die es nicht gibt, oder ein gedrehtes Rechteck als neues gezählt.", "Prüfe jede Möglichkeit: Passt das Produkt genau?", "Nur Möglichkeiten mit genauem Produkt.", "zu viele", 1),
  ] });
  const umfangGap = ng(minU, { mistakes: [
    mi(2 * (1 + area), "Das ist der Umfang des schmalsten Rechtecks.", "Das schmalste Rechteck hat einen sehr langen Rand. Es gibt Rechtecke mit kleinerem Umfang.", "Berechne den Umfang für jede Möglichkeit und wähle den kleinsten.", "Der kleinste Umfang kommt von einem anderen Rechteck.", "schmalstes Rechteck", 1),
    mi(2 * bestPair[0] + bestPair[1] * 2 + 2, "Das ist etwas zu viel.", "Du hast eine Seite zu lang gerechnet oder zu oft addiert.", "Rechne den Umfang als 2 mal Breite plus 2 mal Länge.", "Rechne 2 · a + 2 · b.", "falsch gerechnet", 1),
    mi(bestPair[0] * bestPair[1], "Das ist die Fläche.", "Du hast Länge mal Breite gerechnet. Für den Umfang musst du die Seiten addieren.", "Zähle alle vier Seiten zusammen.", "Umfang ist die Summe aller Seiten.", "Fläche gerechnet", 1),
  ] });
  const listRows = prs.map(([p, q]) => ({ p, q }));
  const worked1 = [
    wl("Teiler suchen", `Suche alle Zahlen, die ${fmt(area)} ohne Rest teilen. Jede passt zu einer Seite.`, ...listRows.map(({ p, q }) => `${p} · ${q} = ${area}`)),
    wl("Gedrehte Rechtecke", "Ein gedrehtes Rechteck zählt nur einmal. Nimm darum immer die kleinere Zahl als Breite.", `${prs.length} Möglichkeiten`),
  ];
  const stepCount = stp(`Wie viele verschiedene Rechtecke mit ganzen Seitenlängen in cm haben einen Flächeninhalt von ${fmt(area)} cm²? Ein gedrehtes Rechteck zählt nicht als neues.`,
    [text("Es gibt ", countGap, " verschiedene Rechtecke.")],
    "Ein Rechteck mit der Breite 1 cm hat welche Länge? Gehe die möglichen Breiten der Reihe nach durch.",
    "Die Breite muss ein Teiler der Fläche sein. Prüfe 1, 2, 3 und so weiter, bis die Länge kleiner wird als die Breite.",
    `Es gibt ${prs.length} Rechtecke: ${prs.map(([p, q]) => `${p} cm mal ${q} cm`).join(", ")}.`, worked1);
  const stepU = stp(`Wie groß ist der kleinste Umfang aller dieser Rechtecke?`,
    [text("Der kleinste Umfang ist ", umfangGap, " cm.")],
    "Berechne den Umfang für jedes der Rechtecke. Du musst nicht alle voll ausrechnen, wenn du siehst, dass er größer wird.",
    "Berechne den Umfang für das schmalste und für das breiteste Rechteck. Wie entwickelt er sich dazwischen?",
    `${bestPair[0]} cm mal ${bestPair[1]} cm: 2 · ${bestPair[0]} + 2 · ${bestPair[1]} = ${minU} cm.`,
    [wl("Umfang aller Möglichkeiten", "Der Umfang ist 2 mal Breite plus 2 mal Länge.", ...prs.map(([p, q]) => `2 · ${p} + 2 · ${q} = ${2 * (p + q)}`)), wl("Kleinsten nehmen", "Das Rechteck, das einem Quadrat am nächsten kommt, hat den kleinsten Umfang.", `${minU} cm`)]);
  void sample;
  return { intro: [text(`Aus ${fmt(area)} ${stuff} mit 1 cm Seitenlänge legst du Rechtecke. Alle werden benutzt.`)], steps: level === 1 ? [stepCount, stp("Ergänze für jede Breite die passende Länge.",
    [{ t: "table", head: [["Breite in cm"], ["Länge in cm"]], rows: prs.map(([p, q], i) => (i === 0 ? [[fmt(p)], [fmt(q)]] : [[fmt(p)], [ng(q, { mistakes: [mi(area - p, "Du hast die Breite abgezogen.", "Bei einem Rechteck mit fester Fläche rechnest du mit Teilen, nicht mit Abziehen.", "Wie oft passt die Breite in die Fläche? Dividiere.", "Fläche durch Breite.", "abgezogen", 0), mi(area + p, "Du hast gerechnet, statt zu teilen.", "Die Länge ergibt sich aus Fläche geteilt durch Breite.", "Teile die Fläche durch die Breite.", "Fläche durch Breite.", "falsche Rechenart", 0)] })]])) }],
    `Die Fläche ist Breite mal Länge. Wie bekommst du die Länge, wenn du Fläche und Breite kennst?`,
    `Teile ${fmt(area)} durch die Breite der Zeile. Das geht nur bei Breiten, die in ${fmt(area)} aufgehen.`,
    prs.map(([p, q]) => `${p} cm · ${q} cm = ${area} cm²`).join("; ") + ".",
    [wl("Länge aus der Fläche", "Die Länge ist die Fläche geteilt durch die Breite.", ...prs.slice(1).map(([p, q]) => `${fmt(area)} : ${p} = ${q}`)), wl("Probe", "Breite mal Länge muss wieder die Fläche ergeben.", ...prs.slice(1, 3).map(([p, q]) => `${p} · ${q} = ${area}`))]), stepU] : [stepCount, stepU] };
}

// ===========================================================================
// knobel-flaeche-kaestchen-umfang: Sechs Kästchen, verschiedener Umfang

function pickShapes(rng: Rng, n: number, count: number, distinctPerimeter: boolean): Cell[][] {
  return retry(() => {
    const shapes: Cell[][] = [];
    const keys = new Set<string>();
    for (let tries = 0; shapes.length < count && tries < 80; tries++) {
      const c = randomCells(rng, n, 5, 5);
      if (c.length !== n || !hasNoHole(c)) continue;
      const b = cellBox(c);
      const moved = shiftCells(c, -b.minX, -b.minY);
      const key = [...moved].sort((p, q) => p[0] - q[0] || p[1] - q[1]).join("|");
      if (keys.has(key)) continue;
      keys.add(key);
      shapes.push(moved);
    }
    if (shapes.length < count) return null;
    if (distinctPerimeter && new Set(shapes.map(perimeterOf)).size < count) return null;
    return shapes;
  });
}

function kaestchenUmfang(level: Level, rng: Rng): Draft {
  const rule = "Der Umfang ist die Länge des ganzen Randes. Jede Kästchenseite am Rand zählt 1 cm.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const labels = ["A", "B", "C", "D", "E", "F"];
  if (level === 1) {
    const n = 6;
    const shapes = retry(() => {
      const s = pickShapes(rng, n, 4, false);
      const ps = s.map(perimeterOf);
      return ps.filter((p) => p === Math.max(...ps)).length === 1 && ps.filter((p) => p === Math.min(...ps)).length === 1 ? s : null;
    });
    const ps = shapes.map(perimeterOf);
    const wantBig = rng() < 0.5;
    const target = wantBig ? Math.max(...ps) : Math.min(...ps);
    const idx = ps.indexOf(target);
    const gapsIdx = sample(rng, [0, 1, 2, 3], 2).sort((a, b) => a - b);
    const gapOf = (i: number) => ng(ps[i], { mistakes: [
      mi(n, "Das ist die Fläche, nicht der Umfang.", "Das ist die Anzahl der Kästchen. Gesucht ist die Länge des Randes.", "Gehe am Rand entlang und zähle alle Kästchenseiten, die außen liegen.", "Die Randseiten zählen, nicht die Kästchen.", "Fläche gezählt", 0),
      mi(ps[i] + 2, "Du hast zwei Randseiten zu viel gezählt.", "Eine Seite wurde doppelt oder eine zu viel gezählt, zum Beispiel an einer Ecke.", "Gehe den Rand noch einmal ab und mache bei jeder Seite einen Strich. Zähle am Ende die Striche.", "Nachzählen, nichts doppelt.", "zu viel gezählt", 0),
      mi(ps[i] - 2, "Es fehlen zwei Randseiten.", "Du hast Randseiten ausgelassen, zum Beispiel in einer Einbuchtung.", "Gehe den Rand noch einmal ab und mache bei jeder Seite einen Strich. Zähle am Ende die Striche.", "Nachzählen, nichts auslassen.", "zu wenig gezählt", 0),
    ] });
    const step1 = stp(`Zähle den Umfang von Figur ${labels[gapsIdx[0]]} und von Figur ${labels[gapsIdx[1]]}.`,
      [figureRow(shapes, labels), text(`Der Umfang von Figur ${labels[gapsIdx[0]]} ist `, gapOf(gapsIdx[0]), " cm."), text(`Der Umfang von Figur ${labels[gapsIdx[1]]} ist `, gapOf(gapsIdx[1]), " cm.")],
      "Gehe den Rand der Figur entlang und zähle jede Kästchenseite, die außen liegt.",
      "Mach bei jeder Randseite einen Strich. Zähle am Ende alle Striche, auch in Einbuchtungen.",
      gapsIdx.map((i) => `Figur ${labels[i]}: ${ps[i]} cm`).join("; ") + ".",
      [wl("Rand abgehen", "Jede Kästchenseite am Rand zählt 1 cm. Gehe den Rand einmal ab.", ...gapsIdx.map((i) => `Figur ${labels[i]}: ${ps[i]} cm`)), wl("Auch Einbuchtungen", "Auch Seiten in Einbuchtungen gehören zum Rand.")]);
    const right = labels[idx];
    const step2 = stp(`Welche Figur hat den ${wantBig ? "größten" : "kleinsten"} Umfang? Alle Figuren haben ${n} Kästchen.`,
      [figureRow(shapes, labels), choiceK(rng, right, shapes.flatMap((_, i) => (i === idx ? [] : [{ text: labels[i], fb: { message: `Figur ${labels[i]} hat nicht den ${wantBig ? "größten" : "kleinsten"} Umfang.`, why: `Figur ${labels[i]} hat einen Umfang von ${ps[i]} cm. Es gibt eine Figur, bei der er ${wantBig ? "größer" : "kleiner"} ist.`, next: "Zähle bei jeder Figur den Umfang und vergleiche alle miteinander.", short: `Der Umfang von ${labels[i]} ist ${ps[i]} cm.`, row: 0, tag: "nicht am " + (wantBig ? "größten" : "kleinsten") } }]))) ],
      "Zähle bei jeder Figur den Umfang, dann vergleiche die Zahlen.",
      "Eine Figur, die sich wie ein Streifen in die Länge zieht, hat einen größeren Rand. Eine, die kompakt ist, einen kleineren.",
      `Figur ${right} hat den ${wantBig ? "größten" : "kleinsten"} Umfang mit ${target} cm.`,
      [wl("Umfänge vergleichen", "Zähle jeden Umfang und vergleiche.", ...shapes.map((_, i) => `Figur ${labels[i]}: ${ps[i]} cm`)), wl("Entscheiden", `Der ${wantBig ? "größte" : "kleinste"} Umfang gehört zu Figur ${right}.`)]);
    return { intro: [text("Jedes Kästchen ist 1 cm lang und 1 cm breit. Alle Figuren haben die gleiche Fläche, aber nicht den gleichen Umfang.")], steps: [step1, step2] };
  }
  if (level === 2) {
    const n = pick(rng, [7, 8]);
    const count = 5;
    const shapes = retry(() => {
      const s = pickShapes(rng, n, count, false);
      const ps = s.map(perimeterOf);
      // mindestens zwei verschiedene Umfänge, und ein Umfang kommt einmal oder zweimal vor
      const counts = new Map<number, number>();
      for (const p of ps) counts.set(p, (counts.get(p) ?? 0) + 1);
      return [...counts.values()].some((c) => c >= 1 && c <= 2) && counts.size >= 3 ? s : null;
    });
    const ps = shapes.map(perimeterOf);
    const counts = new Map<number, number>();
    for (const p of ps) counts.set(p, (counts.get(p) ?? 0) + 1);
    const target = pick(rng, [...counts.entries()].filter(([, c]) => c <= 2).map(([p]) => p));
    const correct = labels.slice(0, count).filter((_, i) => ps[i] === target);
    const wrong = labels.slice(0, count).filter((_, i) => ps[i] !== target);
    const options = labels.slice(0, count);
    const mist = options.map((name, i) => (ps[i] === target
      ? { option: i, message: "Prüfe jede Figur noch einmal einzeln.", why: "Eine Figur ist noch nicht richtig gezählt. Zähle bei jeder Figur den Rand einzeln.", next: "Gehe jede Figur nacheinander ab und notiere den Umfang.", short: "Eine passende Figur fehlt noch.", row: 0, tag: "Figur übersehen", rule }
      : { option: i, message: "Zähle den Umfang dieser Figur noch einmal.", why: `Figur ${name} hat einen Umfang von ${ps[i]} cm, nicht ${target} cm.`, next: "Zähle am Rand jede Kästchenseite einzeln, auch in Einbuchtungen.", short: `Figur ${name} hat ${ps[i]} cm.`, row: 0, tag: "falscher Umfang", rule }));
    const choice: Content = { t: "choice", options, answer: options.map((_, i) => i).filter((i) => ps[i] === target), multiple: true, mistakes: mist };
    void correct; void wrong; void multiK;
    return {
      intro: [text("Jedes Kästchen ist 1 cm lang und 1 cm breit. Alle Figuren haben dieselbe Fläche.")],
      steps: [stp(`Welche Figuren haben einen Umfang von ${fmt(target)} cm? Es können eine oder zwei sein.`, [figureRow(shapes, labels), choice],
        "Zähle bei jeder Figur den Umfang. Gehe den Rand entlang und zähle jede Kästchenseite.",
        "Nimm eine Figur nach der anderen. Mach bei jeder Randseite einen Strich und zähle am Ende die Striche.",
        `Der Umfang von ${target} cm passt zu Figur ${correct.join(" und ")}.`,
        [wl("Jede Figur abgehen", "Zähle bei jeder Figur den Umfang.", ...labels.slice(0, count).map((l, i) => `Figur ${l}: ${ps[i]} cm`)), wl("Passende Figuren", `Nur Figuren mit ${fmt(target)} cm passen.`)])],
    };
  }
  // Stufe 3: kleinster und größter Umfang bei n Kästchen
  const n = randInt(rng, 5, 30);
  const minP = 2 * Math.ceil(2 * Math.sqrt(n));
  const maxP = 2 * n + 2;
  const sq = Math.floor(Math.sqrt(n));
  const stepMin = stp(`Du legst eine zusammenhängende Figur aus ${fmt(n)} Kästchen. Wie klein kann der Umfang werden?`,
    [text("Der kleinste Umfang ist ", ng(minP, { mistakes: [
      mi(4 * sq, "Das passt nur für ein Quadrat.", "Mit so vielen Kästchen lässt sich nicht immer genau ein Quadrat legen. Der Rand wird dann etwas länger.", "Lege die Kästchen möglichst als Rechteck. Was bleibt über, und wie wirkt es sich auf den Rand aus?", "Ein Quadrat passt hier nicht genau.", "Quadrat angenommen", 1),
      mi(maxP, "Das ist der größte Umfang, bei einem Streifen.", "Bei einem langen Streifen ist der Rand am längsten, nicht am kürzesten.", "Welche Form hat den kürzesten Rand: lang und dünn oder kompakt?", "Kompakt ist kürzer als ein Streifen.", "Streifen gelegt", 1),
      mi(minP + 2, "Es geht noch kompakter.", "Du hast eine Form genommen, die noch nicht so kompakt wie möglich ist.", "Probiere ein Rechteck, das fast ein Quadrat ist. Was machst du mit den übrigen Kästchen?", "Es geht noch kürzer.", "nicht kompakt genug", 1),
    ] }), " cm.")],
    "Welche Form hat den kürzesten Rand: ein Streifen oder eine Figur, die fast ein Quadrat ist?",
    `Probiere es mit einem Rechteck aus Kästchen, das fast ein Quadrat ist. Wie viele Kästchen bleiben dann über?`,
    `Eine fast quadratische Figur aus ${n} Kästchen hat den Umfang ${minP} cm.`,
    [wl("Kompakte Form", `${fmt(n)} Kästchen passen in ein ${Math.ceil(Math.sqrt(n))} mal ${Math.ceil(n / Math.ceil(Math.sqrt(n)))} Feld. Das ist fast ein Quadrat.`), wl("Umfang zählen", "Der Rand der Figur ist so lang wie der Rand dieses Feldes.", `${Math.ceil(Math.sqrt(n))} + ${Math.ceil(n / Math.ceil(Math.sqrt(n)))} + ${Math.ceil(Math.sqrt(n))} + ${Math.ceil(n / Math.ceil(Math.sqrt(n)))} = ${minP}`)]);
  const stepMax = stp(`Wie groß kann der Umfang höchstens sein?`,
    [text("Der größte Umfang ist ", ng(maxP, { mistakes: [
      mi(2 * n, "Es kommen noch zwei Seiten dazu.", "Bei einem Streifen aus Kästchen ist der Rand 2 mal die Anzahl plus 2, nicht nur 2 mal die Anzahl.", "Zähle bei einem Streifen aus 3 Kästchen den Rand ab. Wie viele sind es? Was fällt dir auf?", "An den Enden kommen Seiten dazu.", "Enden vergessen", 1),
      mi(4 * n, "So viel Rand haben die Kästchen nur einzeln.", "Du hast jedes Kästchen für sich gezählt. Wenn Kästchen aneinanderliegen, fallen Randseiten weg.", "Wie viele Seiten verschwinden, wenn zwei Kästchen nebeneinander liegen?", "Aneinanderliegende Kästchen verlieren Randseiten.", "einzeln gezählt", 1),
    ] }), " cm.")],
    "Welche Form hat den längsten Rand? Probiere einen langen Streifen aus einer Reihe.",
    "Zähle bei einem Streifen aus 3 Kästchen alle Randseiten. Was fällt dir auf?",
    `Ein Streifen aus ${n} Kästchen hat den Umfang ${maxP} cm.`,
    [wl("Langer Streifen", "Der größte Umfang entsteht, wenn alle Kästchen in einer Reihe liegen."), wl("Zählen", "Oben und unten je so viele Seiten wie Kästchen, dazu je eine Seite an den beiden Enden.", `${fmt(n)} + ${fmt(n)} + 2 = ${fmt(maxP)}`)]);
  return { intro: [text(`Aus ${fmt(n)} Kästchen wird eine zusammenhängende Figur gelegt. Kästchen müssen mit einer ganzen Seite aneinanderliegen.`)], steps: [stepMin, stepMax] };
}

export const knobelK5Kap4Blocks: BlockDef[] = [
  block("knobel-flaeche-gleicher-umfang", ALL, gleicherUmfang),
  block("knobel-flaeche-fliesen", ALL, fliesen),
  block("knobel-flaeche-kaestchen-umfang", ALL, kaestchenUmfang),
];

void table;
