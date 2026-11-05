// Kapitel 2.6–2.10: Schriftliches Addieren, Subtrahieren, Multiplizieren, Streifzug Vedische Mathematik,
// Schriftliches Dividieren, Potenzieren. Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Rechenschemata (`column`) wie im Heft: Stellen rechtsbündig, Überträge klein in eigener Zeile über dem Strich,
// Subtraktion im gewählten Verfahren (Entbündeln oder Ergänzen), Multiplikation „a · b“ mit eingerückten Teilprodukten (oder Gitter),
// Division „1584 : 6 = 264“ mit „− 12“ und heruntergezogenen Ziffern darunter.
// Stufe 1: Überträge bzw. Zwischenzeilen als eigene Lücken (Gerüst) · Stufe 3: nur das Ergebnis.
//
// Aufgeteilt (Verfahrenswahl, PLAN AP0): k2b-schriftlich-add/-sub/-mul/-div.ts je Rechenart, gemeinsame Helfer in
// k2b-schriftlich-shared.ts; hier nur noch 2.10 Potenzieren und die Gesamtliste (Reihenfolge unverändert).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, WorkedLine } from "../types";
import { fmt, NAMES, pick, randInt, sample, shuffle, text } from "./util-k1a";
import { rowsIn } from "./util-k2a";
import { lenOf, pow, stepOf as step, yesNo, type Draft, mw, wl } from "./util-k2b";
import { atLeast4, block, chance, num, optMistakes } from "./k2b-schriftlich-shared";
import { addBlocks } from "./k2b-schriftlich-add";
import { subBlocks } from "./k2b-schriftlich-sub";
import { mulBlocks } from "./k2b-schriftlich-mul";
import { divBlocks } from "./k2b-schriftlich-div";

// ===========================================================================
// 2.10 Potenzieren

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Potenz als Text, z. B. „2⁵“ (für Auswahl-Optionen und Lösungswege) */
const powText = (b: number | string, e: number) => `${b}${String(e).split("").map((c) => SUP[c]).join("")}`;
const productText = (b: number, e: number) => Array.from({ length: e }, () => fmt(b)).join(" · ");

// potenz-produkt-als-potenz --------------------------------------------------------

function potenzProdukt(level: Level, rng: Rng): Draft {
  const items: { b: number; e: number }[] = [];
  if (level === 1) {
    const bases = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 20], 2);
    items.push({ b: bases[0], e: 3 }, { b: bases[1], e: pick(rng, [2, 3]) });
  } else if (level === 2) {
    const bases = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 25], 2);
    const exps = sample(rng, [4, 5, 6], 2);
    items.push({ b: bases[0], e: exps[0] }, { b: bases[1], e: exps[1] });
  } else {
    items.push({ b: randInt(rng, 101, 999), e: randInt(rng, 2, 4) }, { b: randInt(rng, 2, 9), e: randInt(rng, 7, 10) });
  }
  const RULE = "Die Basis ist der Faktor, der sich wiederholt. Der Exponent zählt, wie oft dieser Faktor vorkommt.";
  return {
    steps: [step("Schreibe als Potenz.",
      items.map(({ b, e }) => text(`${productText(b, e)} = `, pow(
        num(b, { mistakes: [mw(e, "Basis und Exponent sind vertauscht. Die Basis ist der Faktor, der sich wiederholt.", `${RULE} Unten steht die Basis, klein oben rechts der Exponent.`, "pot.vertauscht")] }),
        num(e, { mistakes: [
          mw(e - 1, "Zähle die Faktoren, nicht die Malpunkte.", `${RULE} Zwischen ${e === 2 ? "zwei" : "den"} Faktoren steht immer ein Malpunkt weniger, als es Faktoren sind.`, "pot.malpunkte"),
          mw(b, "Basis und Exponent sind vertauscht. Der Exponent zählt, wie oft der Faktor vorkommt.", `${RULE} Klein oben rechts steht die Anzahl der Faktoren.`, "pot.vertauscht"),
          mw(e + 1, "Zähle die Faktoren noch einmal genau.", `${RULE} Zähle nur die Faktoren ${fmt(b)} – am besten tippst du jeden einmal an.`, "pot.faktoren-zaehlen")] }),
      ))),
      "Die Basis ist der Faktor, der sich wiederholt. Der Exponent gibt an, wie oft er vorkommt.",
      items.map(({ b, e }) => `${e}-mal der Faktor ${fmt(b)} → ${powText(fmt(b), e)}`).join("; "),
      [wl(RULE), ...items.map(({ b, e }) => wl(`${productText(b, e)}: Der Faktor ${fmt(b)} kommt ${e}-mal vor. Also Basis ${fmt(b)}, Exponent ${e}: **${powText(fmt(b), e)}**.`))])],
  };
}

// potenz-berechnen --------------------------------------------------------

function potenzBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const bases = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 20], 3);
    return {
      steps: [step("Berechne die Quadrate.",
        bases.map((b) => text(pow(b, 2), ` = ${b} · ${b} = `, num(b * b, { mistakes: [
          mw(b * 2, "Der Exponent 2 ist kein Faktor.", "Du hast die Basis mal 2 gerechnet. Der Exponent sagt aber nur, wie oft die Basis als Faktor vorkommt.", "pot.exp-zwei-faktor"),
          mw(b + 2, "Der Exponent wird nicht addiert.", "Du hast 2 zur Basis addiert. Der Exponent sagt, wie oft die Basis als Faktor vorkommt.", "pot.exp-plus"),
          mw(b * (b + 1), "Prüfe das Einmaleins.", `Rechne ${b} · ${b} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"),
          mw(b * (b - 1), "Prüfe das Einmaleins.", `Rechne ${b} · ${b} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins")] }))),
        "Der Exponent 2 bedeutet: Die Basis wird mit sich selbst multipliziert.",
        bases.map((b) => `${powText(b, 2)} = ${b * b}`).join("; "),
        [wl("Der Exponent 2 bedeutet: Die Basis wird mit sich selbst malgenommen."), ...bases.map((b) => wl(`${powText(b, 2)} = ${b} · ${b} = **${b * b}**`))])],
    };
  }
  if (level === 2) {
    const pool = [[2, 3], [2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [10, 4], [10, 5], [2, 7], [11, 3], [6, 4]];
    const chosen = sample(rng, pool, 2);
    const stepwise = (b: number, e: number) => Array.from({ length: e - 1 }, (_, k) => fmt(b ** (k + 2))).join(" → ");
    return {
      steps: [step("Berechne.",
        chosen.map(([b, e]) => text(pow(b, e), " = ", num(b ** e, { mistakes: [
          mw(b * e, "Der Exponent ist kein Faktor.", `Du hast Basis mal Exponent gerechnet. Der Exponent gibt aber an, wie oft die Basis ${b} als Faktor vorkommt.`, "pot.exp-zwei-faktor"),
          mw(b ** (e - 1), "Da fehlt ein Faktor.", `Schreibe die Potenz als Produkt und zähle die Faktoren: Es müssen genau ${e} Faktoren ${b} sein.`, "pot.faktor-fehlt"),
          ...(e ** b < 1000 ? [mw(e ** b, "Basis und Exponent sind vertauscht.", `Die Basis ${b} ist der Faktor, der Exponent ${e} sagt, wie oft er vorkommt – nicht umgekehrt.`, "pot.vertauscht")] : []),
          mw(b ** (e + 1), "Da ist ein Faktor zu viel.", `Schreibe die Potenz als Produkt und zähle die Faktoren: Es müssen genau ${e} Faktoren ${b} sein.`, "pot.faktor-zuviel"),
          mw(b + e, "Hier wird nicht addiert.", `Der Exponent gibt an, wie oft die Basis als Faktor vorkommt: ${productText(b, e)}.`, "pot.exp-plus")] }))),
        "Schreibe die Potenz als Produkt und rechne Schritt für Schritt: erst die ersten beiden Faktoren, dann mal den nächsten …",
        chosen.map(([b, e]) => `${powText(b, e)} = ${productText(b, e)} = ${fmt(b ** e)}`).join("; "),
        [wl(chosen.map(([b, e]) => `${powText(b, e)} bedeutet ${e} gleiche Faktoren ${b}; die Potenz berechnest du durch wiederholtes Multiplizieren.`).join(" ")),
          ...chosen.map(([b, e]) => wl(`${powText(b, e)} = ${productText(b, e)}: ${stepwise(b, e)}, also **${fmt(b ** e)}**.`))])],
    };
  }
  const items = shuffle(rng, [
    [randInt(rng, 2, 99), 1],
    [randInt(rng, 2, 99), 0],
    [10, randInt(rng, 3, 8)],
    pick(rng, [[1, randInt(rng, 5, 12)], [0, randInt(rng, 2, 6)], [10, 1], [randInt(rng, 101, 999), 1]]),
  ]).slice(0, 3);
  const why = (b: number, e: number) => (e === 0 ? "jede Zahl außer 0 hoch 0 ergibt 1" : e === 1 ? "hoch 1 ist die Zahl selbst" : b === 10 ? `eine 1 mit ${e} Nullen` : b === 1 ? "1 mal 1 mal … bleibt 1" : "0 mal 0 mal … bleibt 0");
  const mistakesFor = (b: number, e: number): Mistake[] => [
    ...(e === 0 ? [mw(0, "Hoch 0 ist ein Sonderfall – schau dir die Reihe an.", `Der Exponent 0 ist ein Sonderfall. Schau dir die Reihe an: ${powText(b, 2)} = ${fmt(b * b)}, ${powText(b, 1)} = ${b}. Jedes Mal, wenn der Exponent um 1 kleiner wird, teilst du durch ${b}. Mach noch einen Schritt: ${powText(b, 0)} = ${b} : ${b}.`, "pot.hoch-null"), mw(b, "Hoch 0 ist etwas anderes als hoch 1.", `Hoch 1 ist die Zahl selbst – hoch 0 ist ein Schritt weiter: ${powText(b, 1)} = ${b}, und ${powText(b, 0)} = ${b} : ${b}.`, "pot.hoch-null")] : []),
    ...(e === 1 ? [mw(1, "Wie oft kommt die Basis bei hoch 1 als Faktor vor?", "Der Exponent 1 heißt: Die Basis kommt genau einmal als Faktor vor. Dann bleibt sie, wie sie ist.", "pot.hoch-eins"), mw(b * b, "Wie oft kommt die Basis bei hoch 1 als Faktor vor?", "Bei hoch 1 kommt die Basis nur einmal vor – da wird nichts malgenommen.", "pot.hoch-eins"), ...(b !== 10 ? [mw(0, "Wie oft kommt die Basis bei hoch 1 als Faktor vor?", "Der Exponent 1 heißt: Die Basis kommt genau einmal als Faktor vor.", "pot.hoch-eins")] : [])] : []),
    ...(b === 10 && e > 1 ? [mw(10 * e, `10 hoch ${e} ist nicht 10 · ${e}.`, `${powText(10, e)} bedeutet: ${e}-mal der Faktor 10. Jeder Faktor 10 hängt eine Null an.`, "pot.exp-mal-basis"), mw(10 ** (e - 1), "Zähle die Nullen noch einmal.", `${powText(10, e)} hat genau ${e} Nullen – eine für jeden Faktor 10.`, "pot.zehner"), mw(10 ** (e + 1), "Zähle die Nullen noch einmal.", `${powText(10, e)} hat genau ${e} Nullen – eine für jeden Faktor 10.`, "pot.zehner")] : []),
    ...(b === 1 && e > 1 ? [mw(e, "1 mal 1 mal … bleibt 1.", `${powText(1, e)} ist ${productText(1, e)}. Überlege: Was passiert, wenn du eine Zahl mit 1 malnimmst?`, "pot.eins-null"), mw(0, "1 mal 1 mal … bleibt 1.", "Überlege: Was passiert, wenn du eine Zahl mit 1 malnimmst?", "pot.eins-null")] : []),
    ...(b === 0 && e > 1 ? [mw(1, "0 mal 0 mal … bleibt 0.", `${powText(0, e)} ist ${productText(0, e)}. Überlege: Was ergibt eine Zahl mal 0?`, "pot.eins-null"), mw(e, "0 mal 0 mal … bleibt 0.", "Überlege: Was ergibt eine Zahl mal 0?", "pot.eins-null")] : []),
  ];
  return {
    steps: [step("Berechne.",
      items.map(([b, e]) => text(pow(b, e), " = ", num(b ** e, { mistakes: mistakesFor(b, e) }))),
      "Denk an die Sonderfälle: hoch 1, hoch 0 und Potenzen von 10.",
      items.map(([b, e]) => `${powText(b, e)} = ${fmt(b ** e)}, denn ${why(b, e)}`).join("; "),
      [wl("Hier stecken Sonderfälle: hoch 1 ist die Zahl selbst, hoch 0 ist 1, und 10 hoch n ist eine 1 mit n Nullen."),
        ...items.map(([b, e]) => wl(`${powText(b, e)} = **${fmt(b ** e)}**, denn ${why(b, e)}.`))])],
  };
}

// potenz-basis-exponent-bestimmen --------------------------------------------------------

function potenzBasisExponent(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pairs = sample(rng, [[2, 4], [3, 3], [5, 2], [4, 3], [2, 6], [6, 2], [10, 3], [3, 4], [7, 2], [2, 5], [9, 2], [5, 3], [11, 2], [8, 2], [2, 7], [12, 2], [10, 5], [1, 6]], 2);
    const RULE = "Die Basis ist der Faktor, der Exponent zählt, wie oft er vorkommt.";
    return {
      steps: [step("Berechne den Wert der Potenz.", [{
        t: "table",
        head: [["Basis"], ["Exponent"], ["Potenz"], ["Wert"]],
        rows: pairs.map(([b, e]): Inline[][] => [[String(b)], [String(e)], [pow(b, e)], [num(b ** e, { mistakes: [
          mw(b * e, "Basis mal Exponent ist falsch. Der Exponent sagt, wie oft die Basis als Faktor vorkommt.", `${RULE} Schreibe die Potenz als Produkt: ${productText(b, e)}.`, "pot.exp-mal-basis"),
          mw(e ** b, "Basis und Exponent sind vertauscht.", `${RULE} Die Basis ${b} wird malgenommen, nicht der Exponent.`, "pot.vertauscht"),
          mw(b ** (e - 1), "Da fehlt ein Faktor.", `${RULE} Zähle die Faktoren im Produkt: Es müssen ${e} sein.`, "pot.faktor-fehlt"),
          mw(b ** (e + 1), "Da ist ein Faktor zu viel.", `${RULE} Zähle die Faktoren im Produkt: Es müssen ${e} sein.`, "pot.faktor-zuviel"),
          mw(b + e, "Hier wird nicht addiert.", `${RULE} Schreibe die Potenz als Produkt: ${productText(b, e)}.`, "pot.exp-plus")] })]]),
      }],
        "Die Basis ist der Faktor, der Exponent zählt, wie oft er vorkommt.",
        pairs.map(([b, e]) => `${powText(b, e)} = ${productText(b, e)} = ${fmt(b ** e)}`).join("; "),
        [wl(RULE), ...pairs.map(([b, e]) => wl(`${powText(b, e)} = ${productText(b, e)} = **${fmt(b ** e)}**`))])],
    };
  }
  if (level === 2) {
    const pairs = sample(rng, [[2, 5], [2, 6], [2, 7], [2, 8], [2, 10], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [5, 3], [5, 4], [10, 4], [10, 6], [6, 3], [7, 3], [2, 9], [3, 6]], 2);
    const COUNT = "Der Exponent zählt die Faktoren. Nimm die Basis so lange mit sich selbst mal, bis der Wert erreicht ist, und zähle dabei die Faktoren.";
    return {
      steps: [step("Bestimme den Exponenten.",
        pairs.map(([b, e]) => text(pow(b, num(e, { mistakes: [
          mw(b ** e / b, "Das ist nicht der Exponent – der Exponent zählt die Faktoren.", COUNT, "pot.exp-basis"),
          mw(e - 1, "Da fehlt ein Faktor.", `${COUNT} Zähle auch den ersten Faktor mit.`, "pot.faktor-fehlt"),
          mw(e + 1, "Da ist ein Faktor zu viel.", COUNT, "pot.faktor-zuviel"),
          ...(b === 10 ? [mw(e * 10, "Zähle die Nullen.", "Jeder Faktor 10 hängt eine Null an. Die Anzahl der Nullen ist also der Exponent.", "pot.zehner")] : [mw(b ** e / 2, "Das ist nicht der Exponent – der Exponent zählt die Faktoren.", COUNT, "pot.exp-basis")])] })), ` = ${fmt(b ** e)}`)),
        "Multipliziere die Basis so lange mit sich selbst, bis der Wert erreicht ist. Zähle die Faktoren.",
        pairs.map(([b, e]) => `${productText(b, e)} = ${fmt(b ** e)} → Exponent ${e}`).join("; "),
        [wl("Nimm die Basis so lange mit sich selbst mal, bis der Wert erreicht ist. Die Anzahl der Faktoren ist der Exponent."),
          ...pairs.map(([b, e]) => wl(`${Array.from({ length: e }, (_, k) => fmt(b ** (k + 1))).join(" → ")}: ${productText(b, e)} = ${fmt(b ** e)} hat ${e} Faktoren, also Exponent **${e}**.`))])],
    };
  }
  const pair = pick(rng, [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [2, 4], [3, 4], [4, 4], [5, 4], [11, 2], [13, 2], [14, 2], [15, 2], [2, 6], [3, 5]]);
  const [b, e] = pair;
  // etwa jede zweite Behauptung stimmt (2⁴ = 4²), die anderen nicht
  const trueClaims = [[2, 4], [4, 2]] as const;
  const falseClaims = [[2, 3], [2, 5], [3, 4], [2, 6], [3, 5], [4, 5], [2, 10], [5, 2], [3, 2], [5, 3], [3, 5], [6, 2]] as const;
  const [x, y] = (chance(rng, 0.5) ? pick(rng, trueClaims) : pick(rng, falseClaims)) as unknown as [number, number];
  const holds = x ** y === y ** x;
  const name = pick(rng, NAMES);
  const TRY = `Gesucht ist die Zahl, die – ${e}-mal als Faktor genommen – ${fmt(b ** e)} ergibt. Probiere und rechne nach.`;
  return {
    steps: [
      step("Bestimme die Basis.", [text(pow(num(b, { mistakes: [
        mw(Math.floor((b ** e) / e), "Teilen durch den Exponenten hilft hier nicht. Welche Zahl ergibt, mehrmals als Faktor genommen, den Wert?", `Der Exponent ist kein Faktor – durch ihn zu teilen ergibt nicht die Basis. ${TRY}`, "pot.exp-teilen"),
        mw(b + 1, "Mache die Probe: Das Produkt wird zu groß.", `Rechne ${productText(b + 1, e)} aus – das ist mehr als ${fmt(b ** e)}. ${TRY}`, "pot.probe-gross"),
        mw(b - 1, "Mache die Probe: Das Produkt wird zu klein.", `Rechne ${productText(b - 1, e)} aus – das ist weniger als ${fmt(b ** e)}. ${TRY}`, "pot.probe-klein"),
        mw(e, "Das ist der Exponent, nicht die Basis.", `Der Exponent steht schon da. ${TRY}`, "pot.basis-exp")] }), e), ` = ${fmt(b ** e)}`)],
        `Probiere: Welche Zahl ergibt, ${e}-mal als Faktor genommen, ${fmt(b ** e)}?`,
        `${productText(b, e)} = ${fmt(b ** e)}`,
        [wl(`Gesucht ist die Zahl, die – ${e}-mal als Faktor genommen – ${fmt(b ** e)} ergibt.`),
          wl(`Probiere: ${[b - 1, b + 1].filter((v) => v >= 2).map((v) => `${powText(v, e)} = ${fmt(v ** e)}`).join(", ")} – passt nicht.`),
          wl(`${productText(b, e)} = ${fmt(b ** e)}, also ist die Basis **${b}**.`)]),
      step(`${name} behauptet: „Bei Potenzen darf man Basis und Exponent vertauschen, zum Beispiel ist ${powText(x, y)} = ${powText(y, x)}.“ Stimmt das Beispiel?`,
        [optMistakes(yesNo(holds, "Ja, das Beispiel stimmt.", "Nein, das Beispiel stimmt nicht."), () => ({ kind: "pot.behauptung", message: "Rechne beide Seiten aus und vergleiche.",
          why: `Schreibe ${powText(x, y)} und ${powText(y, x)} jeweils als Produkt und rechne aus. Nur wenn beide Werte gleich sind, stimmt das Beispiel.` }))],
        `Berechne beide Seiten: ${powText(x, y)} und ${powText(y, x)}.`,
        `${powText(x, y)} = ${fmt(x ** y)}, ${powText(y, x)} = ${fmt(y ** x)}. ${holds ? "Hier zufällig gleich – das ist aber eine Ausnahme. Im Allgemeinen darf man nicht vertauschen." : "Verschieden – Basis und Exponent darf man nicht vertauschen."}`,
        [wl(`${powText(x, y)} = ${productText(x, y)} = ${fmt(x ** y)}.`), wl(`${powText(y, x)} = ${productText(y, x)} = ${fmt(y ** x)}.`),
          wl(holds ? "Beide Werte sind gleich – **das Beispiel stimmt**. Das ist aber eine seltene Ausnahme: Im Allgemeinen darf man Basis und Exponent nicht vertauschen." : "Die Werte sind verschieden – **das Beispiel stimmt nicht**. Basis und Exponent darf man nicht vertauschen.")]),
    ],
  };
}

// potenz-vorrangregeln --------------------------------------------------------

function potenzVorrang(level: Level, rng: Rng): Draft {
  const ORDER = "Die Reihenfolge ist: zuerst Klammern, dann Potenzen, dann Punktrechnung (mal, geteilt), zuletzt Strichrechnung (plus, minus).";
  if (level === 1) {
    const b = randInt(rng, 2, 9);
    const e = b <= 3 ? randInt(rng, 2, 4) : pick(rng, [2, 2, 3]);
    const c = randInt(rng, 2, 60);
    const minus = rng() < 0.4 && b ** e > c;
    const value = minus ? b ** e - c : b ** e + c;
    const powFirst = rng() < 0.5 || minus;
    const expr: Inline[] = powFirst ? [pow(b, e), ` ${minus ? "−" : "+"} ${c} = `] : [`${c} + `, pow(b, e), " = "];
    const P = `${powText(b, e)} bedeutet: ${e}-mal der Faktor ${b}, also ${productText(b, e)}.`;
    return {
      steps: [
        step("Berechne zuerst die Potenz.", [text(pow(b, e), " = ", num(b ** e, { mistakes: [
          mw(b * e, `${powText(b, e)} ist nicht ${b} · ${e}.`, `Der Exponent ist kein Faktor. ${P}`, "pot.exp-mal-basis"),
          mw(b + e, `${powText(b, e)} ist nicht ${b} + ${e}.`, P, "pot.exp-plus"),
          mw(b ** (e - 1), "Da fehlt ein Faktor.", P, "pot.faktor-fehlt"),
          mw(e ** b, "Basis und Exponent sind vertauscht.", P, "pot.vertauscht")] }))],
          "Potenzrechnung geht vor Punkt- und Strichrechnung.", `${powText(b, e)} = ${fmt(b ** e)}`,
          [wl(P), wl(`${productText(b, e)} = **${fmt(b ** e)}**.`)]),
        step("Berechne jetzt den ganzen Ausdruck.", [text(...expr, num(value, { mistakes: atLeast4([
          mw(minus ? b + e - c : b + e + c, "Der Exponent ist kein Summand.", `Du hast den Exponenten ${e} wie eine Zahl dazugezählt. Rechne zuerst die Potenz ${powText(b, e)} aus – dann erst ${minus ? "minus" : "plus"} ${c}.`, "pot.exp-plus"),
          mw(minus ? b * e - c : b * e + c, `${powText(b, e)} ist nicht ${b} · ${e}.`, `Setze den Wert der Potenz aus dem ersten Schritt ein. ${P}`, "pot.exp-mal-basis"),
          mw(minus ? b ** e + c : Math.abs(b ** e - c), minus ? "Hier wird subtrahiert." : "Hier wird addiert.", "Achte auf das Rechenzeichen zwischen der Potenz und der Zahl.", "pot.zeichen"),
          mw(b ** e, `Die ${c} fehlt noch.`, "Setze den Wert der Potenz ein und rechne dann noch die Strichrechnung.", "pot.term-vergessen")], value, "Setze den Wert der Potenz ein und rechne die Strichrechnung noch einmal.") }))],
          "Setze den Wert der Potenz ein.", `${minus ? `${fmt(b ** e)} − ${c}` : `${fmt(b ** e)} + ${c}`} = ${fmt(value)}`,
          [wl(`Potenz vor Strich: Setze ${powText(b, e)} = ${fmt(b ** e)} ein.`), wl(`${minus ? `${fmt(b ** e)} − ${c}` : `${fmt(b ** e)} + ${c}`} = **${fmt(value)}**.`)]),
      ],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 5);
    const e = b <= 3 ? randInt(rng, 2, 4) : 2;
    const c = randInt(rng, 3, 90);
    const value = a * b ** e + c;
    const wrongLeft = (a * b) ** e + c;
    const form = rng() < 0.5;
    const expr: Inline[] = form ? [`${a} · `, pow(b, e), ` + ${c} = `] : [`${c} + ${a} · `, pow(b, e), " = "];
    return {
      steps: [step("Berechne. Beachte die Vorrangregeln.", [text(...expr, num(value, { mistakes: [
        mw(wrongLeft, `Du hast zuerst ${a} · ${b} gerechnet. Die Potenz kommt vor dem Malnehmen.`, `Das Hochzeichen gehört nur zur ${b}, nicht zu ${a} · ${b}`, "pot.vorrang-potenz"),
        mw(a * b * e + c, `${powText(b, e)} ist nicht ${b} · ${e}.`, `Der Exponent ist kein Faktor: ${powText(b, e)} = ${productText(b, e)}`, "pot.exp-mal-basis"),
        ...(form ? [mw(a * (b ** e + c), "Punkt vor Strich: erst malnehmen, dann addieren.", ORDER, "pot.vorrang-punkt")] : [mw((c + a) * b ** e, "Punkt vor Strich: erst malnehmen, dann addieren.", ORDER, "pot.vorrang-punkt")]),
        mw(a + b ** e + c, "Zwischen der Zahl und der Potenz steht ein Malpunkt.", `Die Potenz wird mit ${a} malgenommen, nicht addiert`, "pot.malpunkt"),
        mw(a * b ** e, `Die ${c} fehlt noch.`, "Nach dem Malnehmen kommt noch die Strichrechnung.", "pot.term-vergessen")] }))],
        "Potenz vor Punkt vor Strich.",
        `${powText(b, e)} = ${b ** e}; ${a} · ${b ** e} = ${a * b ** e}; + ${c} = ${fmt(value)}`,
        [wl(ORDER), wl(`Zuerst die Potenz: ${powText(b, e)} = ${productText(b, e)} = ${b ** e}.`), wl(`Dann Punkt: ${a} · ${b ** e} = ${a * b ** e}.`), wl(`Zuletzt Strich: ${form ? `${a * b ** e} + ${c}` : `${c} + ${a * b ** e}`} = **${fmt(value)}**.`)])],
    };
  }
  // Stufe 3: Klammern, Division und Potenzen
  for (let attempt = 0; attempt < 200; attempt++) {
    const kind = randInt(rng, 0, 3);
    if (kind === 0) {
      // (a + b)² − c : d²
      const a = randInt(rng, 2, 7), b = randInt(rng, 1, 6), d = randInt(rng, 2, 4);
      const q = randInt(rng, 2, 9);
      const c = q * d * d;
      const value = (a + b) ** 2 - q;
      if (value <= 0) continue;
      return {
        steps: [step("Berechne. Beachte Klammern und Vorrangregeln.", [text(`(${a} + ${b})² − ${c} : `, pow(d, 2), " = ", num(value, { mistakes: atLeast4([
          mw(a * a + b * b - q, `(${a} + ${b})² ist nicht ${powText(a, 2)} + ${powText(b, 2)}. Rechne erst die Klammer aus.`, `Das Quadrat gehört zur ganzen Klammer`, "pot.vorrang-klammer"),
          ...(c % d === 0 ? [mw((a + b) ** 2 - (c / d) ** 2, `Das Hochzeichen gehört nur zur ${d}: erst ${powText(d, 2)} = ${d * d}, dann ${c} : ${d * d}.`, `Das Quadrat gehört nur zur ${d}, nicht zu ${c} : ${d}`, "pot.vorrang-nur-zahl")] : []),
          ...(((a + b) ** 2 - c) % (d * d) === 0 ? [mw(((a + b) ** 2 - c) / (d * d), "Punkt vor Strich: Erst teilen, dann subtrahieren.", ORDER, "pot.vorrang-punkt")] : []),
          mw((a + b) * 2 - q, `(${a} + ${b})² ist nicht (${a} + ${b}) · 2.`, `Das Quadrat bedeutet: die Klammer mal sich selbst`, "pot.exp-mal-basis"),
          mw((a + b) ** 2 - c / d / 2, `${powText(d, 2)} ist nicht ${d} · 2.`, `${powText(d, 2)} = ${d} · ${d}`, "pot.exp-mal-basis"),
          mw(a + b * b - q, "Das Quadrat gehört zur ganzen Klammer.", `(${a} + ${b})² heißt: erst die Klammer ausrechnen, dann das Ergebnis mit sich selbst malnehmen`, "pot.vorrang-klammer"),
          mw((a + b) ** 2 + q, "Hier wird subtrahiert.", "Achte auf das Rechenzeichen vor dem Bruchteil.", "pot.zeichen"),
          mw((a + b) ** 2, `Das − ${c} : ${powText(d, 2)} fehlt noch.`, "Nach der Klammer und den Potenzen kommen noch die Punkt- und die Strichrechnung.", "pot.term-vergessen")], value, "Rechne Schritt für Schritt: Klammer, Potenzen, Punkt, Strich – und prüfe jeden Zwischenschritt.") }))],
          "Reihenfolge: Klammer, dann Potenz, dann Punkt, dann Strich.",
          `(${a} + ${b})² = ${powText(a + b, 2)} = ${(a + b) ** 2}; ${powText(d, 2)} = ${d * d}; ${c} : ${d * d} = ${q}; ${(a + b) ** 2} − ${q} = ${value}`,
          [wl(ORDER), wl(`Klammer: ${a} + ${b} = ${a + b}, dann ${powText(a + b, 2)} = ${(a + b) ** 2}.`), wl(`Potenz: ${powText(d, 2)} = ${d * d}. Punkt: ${c} : ${d * d} = ${q}.`), wl(`Strich: ${(a + b) ** 2} − ${q} = **${value}**.`)])],
      };
    }
    if (kind === 1) {
      // a · (b − c)³ : d + e²
      const b = randInt(rng, 5, 12), c = randInt(rng, 2, b - 2);
      const k = b - c;
      if (k > 5) continue;
      const cube = k ** 3;
      const ds = [2, 3, 4, 5, 6, 8].filter((dd) => cube % dd === 0);
      if (!ds.length) continue;
      const d = pick(rng, ds);
      const a = randInt(rng, 2, 6);
      const e = randInt(rng, 2, 6);
      const value = (a * cube) / d + e * e;
      return {
        steps: [step("Berechne. Beachte Klammern und Vorrangregeln.", [text(`${a} · (${b} − ${c})³ : ${d} + `, pow(e, 2), " = ", num(value, { mistakes: atLeast4([
          mw((a * k) ** 3 / d + e * e, `Erst die Potenz (${k}³ = ${cube}), dann malnehmen.`, `Das Hochzeichen gehört nur zur Klammer, nicht zu ${a} · (…)`, "pot.vorrang-potenz"),
          mw((a * cube) / d + 2 * e, `${powText(e, 2)} ist nicht ${e} · 2.`, `${powText(e, 2)} = ${e} · ${e}`, "pot.exp-mal-basis"),
          mw((a * k * 3) / d + e * e, `${k}³ ist nicht ${k} · 3.`, `${k}³ = ${k} · ${k} · ${k}`, "pot.exp-mal-basis"),
          ...((a * cube) % (d + e * e) === 0 ? [mw((a * cube) / (d + e * e), "Punkt vor Strich: erst teilen, dann addieren.", ORDER, "pot.vorrang-punkt")] : []),
          mw((a * cube) / d, `Das ${powText(e, 2)} fehlt noch.`, "Nach der Punktrechnung kommt noch die Strichrechnung.", "pot.term-vergessen"),
          mw((a * cube) / d + e, `${powText(e, 2)} ist nicht ${e}.`, `${powText(e, 2)} = ${e} · ${e}`, "pot.quadrat-bedeutung"),
          mw((a * k * k) / d + e * e, `${k}³ hat drei Faktoren.`, `${k}³ = ${k} · ${k} · ${k}`, "pot.faktor-fehlt")], value, "Rechne Schritt für Schritt: Klammer, Potenzen, Punkt, Strich – und prüfe jeden Zwischenschritt.") }))],
          "Klammer zuerst, dann die Potenzen, dann Punkt vor Strich (von links nach rechts).",
          `(${b} − ${c})³ = ${k}³ = ${cube}; ${a} · ${cube} = ${a * cube}; : ${d} = ${(a * cube) / d}; + ${e * e} = ${value}`,
          [wl(ORDER), wl(`Klammer: ${b} − ${c} = ${k}. Potenzen: ${k}³ = ${cube} und ${powText(e, 2)} = ${e * e}.`), wl(`Punkt von links nach rechts: ${a} · ${cube} = ${a * cube}, dann : ${d} = ${(a * cube) / d}.`), wl(`Strich: ${(a * cube) / d} + ${e * e} = **${value}**.`)])],
      };
    }
    if (kind === 2) {
      // b^e : (c + d) − f
      const b = pick(rng, [2, 3, 4, 5, 10]);
      const e = b === 2 ? randInt(rng, 4, 7) : b === 10 ? randInt(rng, 2, 4) : randInt(rng, 2, 4);
      const pv = b ** e;
      const divs = [2, 4, 5, 8, 10, 16, 20, 25].filter((x) => pv % x === 0 && x < pv);
      if (!divs.length) continue;
      const s = pick(rng, divs);
      const c = randInt(rng, 1, s - 1);
      const d = s - c;
      if (d < 1) continue;
      const f = randInt(rng, 1, Math.max(1, pv / s - 1));
      const value = pv / s - f;
      if (value < 0) continue;
      return {
        steps: [step("Berechne. Beachte Klammern und Vorrangregeln.", [text(pow(b, e), ` : (${c} + ${d}) − ${f} = `, num(value, { mistakes: atLeast4([
          mw(b * e / s - f, `${powText(b, e)} ist nicht ${b} · ${e}.`, `${powText(b, e)} = ${productText(b, e)}`, "pot.exp-mal-basis"),
          ...(pv % c === 0 ? [mw(pv / c + d - f, "Die Klammer musst du zuerst ausrechnen.", ORDER, "pot.vorrang-klammer")] : []),
          ...(pv % (s - f) === 0 && s - f > 0 ? [mw(pv / (s - f), "Punkt vor Strich: erst teilen, dann subtrahieren.", ORDER, "pot.vorrang-punkt")] : []),
          mw(pv / s, `Das − ${f} fehlt noch.`, "Nach dem Teilen kommt noch die Strichrechnung.", "pot.term-vergessen"),
          mw(pv / s + f, "Hier wird subtrahiert.", "Achte auf das Rechenzeichen am Ende.", "pot.zeichen"),
          mw(b ** (e - 1) / s - f, "Da fehlt ein Faktor in der Potenz.", `${powText(b, e)} hat ${e} Faktoren: ${productText(b, e)}`, "pot.faktor-fehlt"),
          mw(b ** (e + 1) / s - f, "Da ist ein Faktor zu viel in der Potenz.", `${powText(b, e)} hat ${e} Faktoren: ${productText(b, e)}`, "pot.faktor-zuviel"),
          mw(pv / s * f, "Hier wird subtrahiert, nicht malgenommen.", "Achte auf das Rechenzeichen am Ende.", "pot.zeichen")], value, "Rechne Schritt für Schritt: Klammer, Potenzen, Punkt, Strich – und prüfe jeden Zwischenschritt.") }))],
          "Klammer zuerst, dann die Potenz, dann Punkt vor Strich.",
          `${c} + ${d} = ${s}; ${powText(b, e)} = ${fmt(pv)}; ${fmt(pv)} : ${s} = ${pv / s}; − ${f} = ${value}`,
          [wl(ORDER), wl(`Klammer: ${c} + ${d} = ${s}. Potenz: ${powText(b, e)} = ${fmt(pv)}.`), wl(`Punkt: ${fmt(pv)} : ${s} = ${pv / s}.`), wl(`Strich: ${pv / s} − ${f} = **${value}**.`)])],
      };
    }
    // (a² − b) · c − d³
    const a = randInt(rng, 3, 9), b = randInt(rng, 1, a * a - 2);
    const c = randInt(rng, 2, 6), d = randInt(rng, 1, 4);
    const value = (a * a - b) * c - d ** 3;
    if (value < 0) continue;
    return {
      steps: [step("Berechne. Beachte Klammern und Vorrangregeln.", [text("(", pow(a, 2), ` − ${b}) · ${c} − `, pow(d, 3), " = ", num(value, { mistakes: atLeast4([
        mw((a * a - b) * c - d * 3, `${powText(d, 3)} ist nicht ${d} · 3.`, `${powText(d, 3)} = ${productText(d, 3)}`, "pot.exp-mal-basis"),
        mw(a * a - b * c - d ** 3, "Die Klammer musst du zuerst ausrechnen.", ORDER, "pot.vorrang-klammer"),
        mw((a * 2 - b) * c - d ** 3, `${powText(a, 2)} ist nicht ${a} · 2.`, `${powText(a, 2)} = ${a} · ${a}`, "pot.exp-mal-basis"),
        mw((a * a - b) * c, `Das − ${powText(d, 3)} fehlt noch.`, "Nach der Punktrechnung kommt noch die Strichrechnung.", "pot.term-vergessen"),
        mw((a * a - b) * c + d ** 3, "Hier wird subtrahiert.", "Achte auf das Rechenzeichen vor der letzten Potenz.", "pot.zeichen"),
        mw(a * a - b + c - d ** 3, `Zwischen der Klammer und ${c} steht ein Malpunkt.`, `Das Ergebnis der Klammer wird mit ${c} malgenommen`, "pot.malpunkt"),
        ...(a > b ? [mw((a - b) ** 2 * c - d ** 3, `Das Quadrat gehört nur zur ${a}.`, `In der Klammer rechnest du zuerst ${powText(a, 2)} = ${a} · ${a} und ziehst dann ${b} ab`, "pot.vorrang-nur-zahl")] : []),
        mw((a * a - b) * (c - d ** 3), "Punkt vor Strich: erst malnehmen, dann subtrahieren.", ORDER, "pot.vorrang-punkt"),
        ...(d >= 2 ? [mw((a * a - b) * c - d * d, `${powText(d, 3)} hat drei Faktoren.`, `${powText(d, 3)} = ${productText(d, 3)}`, "pot.faktor-fehlt")] : [])], value, "Rechne Schritt für Schritt: Klammer, Potenzen, Punkt, Strich – und prüfe jeden Zwischenschritt.") }))],
        "In der Klammer: Potenz vor Strich. Danach Punkt vor Strich.",
        `${powText(a, 2)} = ${a * a}; ${a * a} − ${b} = ${a * a - b}; · ${c} = ${(a * a - b) * c}; ${powText(d, 3)} = ${d ** 3}; ${(a * a - b) * c} − ${d ** 3} = ${value}`,
        [wl(ORDER), wl(`In der Klammer: ${powText(a, 2)} = ${a * a}, dann ${a * a} − ${b} = ${a * a - b}.`), wl(`Punkt: ${a * a - b} · ${c} = ${(a * a - b) * c}. Potenz: ${powText(d, 3)} = ${d ** 3}.`), wl(`Strich: ${(a * a - b) * c} − ${d ** 3} = **${value}**.`)])],
    };
  }
  return potenzVorrang(2, rng);
}

// potenz-zehnerpotenzen --------------------------------------------------------

const FACTS: { text: string; f: number; e: number }[] = [
  { text: "Die Erde ist etwa 150 000 000 km von der Sonne entfernt.", f: 15, e: 7 },
  { text: "Licht legt in einer Sekunde etwa 300 000 km zurück.", f: 3, e: 5 },
  { text: "In Deutschland leben etwa 84 000 000 Menschen.", f: 84, e: 6 },
  { text: "In Niedersachsen leben etwa 8 000 000 Menschen.", f: 8, e: 6 },
  { text: "Auf der Erde leben etwa 8 000 000 000 Menschen.", f: 8, e: 9 },
  { text: "Das menschliche Herz schlägt in einem Jahr etwa 40 000 000 Mal.", f: 4, e: 7 },
];

function zehnerGap(f: number, e: number, twoDigit: boolean): Inline[] {
  const n = f * 10 ** e;
  const ZEROS = "Zähle die Nullen am Ende der großen Zahl: So oft wurde mit 10 malgenommen – das ist der Exponent. Vorne bleibt die Zahl ohne diese Nullen stehen.";
  const fMistakes = [
    mw(f * 10, `Der Faktor soll ${twoDigit ? "zweistellig" : "einstellig"} sein – dann ist der Exponent größer.`, `Vorne steht die Zahl ohne die Nullen am Ende. ${ZEROS}`, "pot.faktoren-anzahl-zehner"),
    mw(n, "Vorne steht die Zahl ohne die Nullen am Ende.", ZEROS, "pot.zehner-faktor"),
    ...(twoDigit ? [mw(Math.floor(f / 10), "Der Faktor soll zweistellig sein.", `Vorne stehen alle Ziffern vor den Nullen am Ende. ${ZEROS}`, "pot.faktoren-anzahl-zehner")] : []),
  ];
  return [num(f, { mistakes: fMistakes }), " · ", pow(10, num(e, { mistakes: [
    mw(e + lenOf(f), "Zähle nur die Nullen, die zur Zehnerpotenz gehören.", `Du hast alle Stellen gezählt. ${ZEROS}`, "pot.zehner-nullen"),
    mw(e + 1, "Zähle die Nullen noch einmal.", ZEROS, "pot.zehner-nullen"),
    mw(e - 1, "Zähle die Nullen noch einmal.", ZEROS, "pot.zehner-nullen"),
    mw(10 ** e, "Oben steht nur die Anzahl der Nullen.", `Der Exponent ist eine kleine Zahl: Er zählt, wie oft der Faktor 10 vorkommt. ${ZEROS}`, "pot.zehner-nullen")] }))];
}

function potenzZehner(level: Level, rng: Rng): Draft {
  const zLine = (f: number, e: number) => `${fmt(f * 10 ** e)} hat am Ende ${e} Nullen. Also ist es ${f} · 10 · 10 · … (${e}-mal) = **${f} · ${powText(10, e)}**.`;
  if (level < 3) {
    const two = level === 2;
    const items = [0, 1].map(() => {
      let f = two ? randInt(rng, 11, 99) : randInt(rng, 2, 9);
      if (f % 10 === 0) f += 1;
      return { f, e: randInt(rng, 3, 9) };
    });
    return {
      steps: [step(`Schreibe mit einer Zehnerpotenz. Der Faktor vorne soll ${two ? "zweistellig" : "einstellig"} sein.`,
        items.map(({ f, e }, i) => rowsIn(text(`${fmt(f * 10 ** e)} = `, ...zehnerGap(f, e, two)), i + 1)),
        "Zähle die Nullen am Ende. So oft wurde mit 10 malgenommen.",
        items.map(({ f, e }) => `${fmt(f * 10 ** e)} = ${f} · ${powText(10, e)}`).join("; "),
        [wl("Jede Null am Ende bedeutet einmal „mal 10“. Die Anzahl der Nullen ist der Exponent der Zehnerpotenz."), ...items.map(({ f, e }) => wl(zLine(f, e)))])],
    };
  }
  const parts: Content[] = [];
  const explain: string[] = [];
  const worked: WorkedLine[] = [wl("10 hoch n ist eine 1 mit n Nullen. Jede Null am Ende einer Zahl bedeutet einmal „mal 10“.")];
  const fact = rng() < 0.6 ? pick(rng, FACTS) : null;
  if (fact) {
    parts.push(text(fact.text));
    parts.push(rowsIn(text(`${fmt(fact.f * 10 ** fact.e)} = `, ...zehnerGap(fact.f, fact.e, fact.f >= 10)), worked.length));
    explain.push(`${fmt(fact.f * 10 ** fact.e)} = ${fact.f} · ${powText(10, fact.e)}`);
    worked.push(wl(zLine(fact.f, fact.e)));
  } else {
    const f = randInt(rng, 11, 99) + (rng() < 0.1 ? 1 : 0);
    const e = randInt(rng, 3, 8);
    const ff = f % 10 === 0 ? f + 1 : f;
    parts.push(rowsIn(text(`${fmt(ff * 10 ** e)} = `, ...zehnerGap(ff, e, true)), worked.length));
    explain.push(`${fmt(ff * 10 ** e)} = ${ff} · ${powText(10, e)}`);
    worked.push(wl(zLine(ff, e)));
  }
  for (let k = 0; k < 2; k++) {
    const f = rng() < 0.5 ? randInt(rng, 2, 9) : randInt(rng, 11, 99);
    const e = randInt(rng, 2, 8);
    const ff = f % 10 === 0 ? f + 1 : f;
    const Z = `${powText(10, e)} ist eine 1 mit ${e} Nullen. Mal ${powText(10, e)} heißt also: ${e} Nullen an ${ff} anhängen.`;
    parts.push(rowsIn(text(`${ff} · `, pow(10, e), " = ", num(ff * 10 ** e, { mistakes: [
      mw(ff * 10 * e, `10 hoch ${e} ist nicht 10 · ${e}.`, Z, "pot.exp-mal-basis"),
      mw(ff * 10 ** (e - 1), "Da fehlt eine Null.", Z, "pot.zehner"),
      mw(ff * 10 ** (e + 1), "Da ist eine Null zu viel.", Z, "pot.zehner"),
      mw(ff + 10 ** e, "Hier wird malgenommen, nicht addiert.", Z, "pot.exp-plus")] })), worked.length));
    explain.push(`${ff} · ${powText(10, e)} = ${fmt(ff * 10 ** e)}`);
    worked.push(wl(`${ff} · ${powText(10, e)}: Hänge an ${ff} genau ${e} Nullen an: **${fmt(ff * 10 ** e)}**.`));
  }
  const hasFact = !!fact;
  return {
    steps: [step(hasFact ? "Schreibe die große Zahl mit einer Zehnerpotenz (Faktor ohne Nullen am Ende) und rechne die anderen aus." : "Schreibe mit Zehnerpotenz (Faktor zweistellig) bzw. rechne aus.", parts,
      "10 hoch n ist eine 1 mit n Nullen.",
      explain.join("; "),
      worked)],
  };
}

// potenz-quadratzahlen --------------------------------------------------------

function potenzQuadrat(level: Level, rng: Rng): Draft {
  const range = level === 1 ? [1, 10] : level === 2 ? [11, 15] : [16, 20];
  const bases = sample(rng, Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i), 3);
  const back = level === 3 ? sample(rng, [0, 1, 2], randInt(rng, 1, 2)) : [];
  const SQ = (b: number) => `${powText(b, 2)} bedeutet ${b} · ${b} – die Zahl mal sich selbst.`;
  const endHint = (sq: number) => {
    const ends: Record<number, string> = { 0: "0", 1: "1 oder 9", 4: "2 oder 8", 5: "5", 6: "4 oder 6", 9: "3 oder 7" };
    return `${sq} endet auf ${sq % 10} – dann endet die Basis auf ${ends[sq % 10] ?? "?"}. Probiere diese Möglichkeiten aus.`;
  };
  const split = (b: number) => (b > 10 && b % 10 !== 0 ? `${b} · ${b} = ${b} · 10 + ${b} · ${b - 10} = ${b * 10} + ${b * (b - 10)} = ${b * b}` : `${b} · ${b} = ${b * b}`);
  return {
    steps: [step(level === 3 ? "Ergänze die Quadratzahlen bzw. die Basis." : "Berechne die Quadratzahlen.",
      bases.map((b, k) => back.includes(k)
        ? text(pow(num(b, { mistakes: [
          mw(Math.floor((b * b) / 2), "Die Hälfte ist nicht gesucht. Welche Zahl mal sich selbst ergibt " + b * b + "?", `Der Exponent 2 heißt nicht „mal 2“. Gesucht ist die Zahl, die mit sich selbst malgenommen ${b * b} ergibt.`, "pot.quadrat-halbe"),
          mw(b + 1, "Mache die Probe: Das Quadrat wird zu groß.", `Rechne ${b + 1} · ${b + 1} aus – das ist mehr als ${b * b}. ${endHint(b * b)}`, "pot.probe-gross"),
          mw(b - 1, "Mache die Probe: Das Quadrat wird zu klein.", `Rechne ${b - 1} · ${b - 1} aus – das ist weniger als ${b * b}. ${endHint(b * b)}`, "pot.probe-klein"),
          ...(b % 10 === 0 ? [] : [mw(Math.floor(b * b / 10), "Probiere mit der Einerziffer.", endHint(b * b), "pot.quadrat-einer")])] }), 2), ` = ${b * b}`)
        : text(pow(b, 2), " = ", num(b * b, { mistakes: [
          mw(b * 2, `${powText(b, 2)} bedeutet ${b} · ${b}, nicht ${b} · 2.`, `Der Exponent 2 ist kein Faktor. ${SQ(b)}`, "pot.quadrat-bedeutung"),
          mw(b + 2, `${powText(b, 2)} bedeutet ${b} · ${b}, nicht ${b} + 2.`, SQ(b), "pot.exp-plus"),
          mw(b * (b + 1), "Prüfe die Rechnung.", `${SQ(b)} Rechne ${b > 10 ? `in Teilen: erst ${b} · 10, dann ${b} · ${b - 10}` : "noch einmal in Ruhe"}.`, "pot.rechnung"),
          ...(b % 10 === 0 ? [mw(b * b * 10, "Da ist eine Null zu viel.", `${b} · ${b}: Rechne ${b / 10} · ${b / 10} und hänge die Nullen beider Faktoren an – zusammen zwei.`, "pot.quadrat-nullen"), mw(b * b / 10, "Da fehlt eine Null.", `${b} · ${b}: Rechne ${b / 10} · ${b / 10} und hänge die Nullen beider Faktoren an – zusammen zwei.`, "pot.quadrat-nullen")] : [])] }))),
      level === 1 ? "Die Quadratzahlen kennst du aus dem Einmaleins: a · a." : level === 2 ? `Nutze einen Trick: ${powText(13, 2)} = 13 · 10 + 13 · 3.` : "Tipp für rückwärts: Die Einerziffer der Quadratzahl grenzt die Basis ein – endet sie zum Beispiel auf 6, endet die Basis auf 4 oder 6.",
      bases.map((b) => `${powText(b, 2)} = ${b * b}`).join("; "),
      [wl(level === 3 ? "Quadratzahl heißt: eine Zahl mal sich selbst. Rückwärts suchst du die Zahl, die mit sich selbst malgenommen den Wert ergibt." : "Quadratzahl heißt: eine Zahl mal sich selbst."),
        ...bases.map((b, k) => wl(back.includes(k) ? `${b * b} = ${b} · ${b}, also ist die Basis **${b}**.` : `${powText(b, 2)} = ${split(b)}, also **${b * b}**.`))])],
  };
}

// potenz-zahl-als-potenz --------------------------------------------------------

function potenzZahlAlsPotenz(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const e = level === 1 ? 2 : 3;
    const bases = sample(rng, level === 1 ? [4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 20] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2);
    const TRY = (b: number) => `Gesucht ist die Zahl, die – ${e}-mal als Faktor genommen – ${fmt(b ** e)} ergibt. Probiere und rechne nach.`;
    return {
      steps: [step(level === 1 ? "Schreibe als Quadrat einer Zahl." : "Schreibe als Potenz mit dem Exponenten 3.",
        bases.map((b) => text(`${fmt(b ** e)} = `, pow(num(b, { mistakes: [
          mw(Math.floor(b ** e / e), `Nicht durch ${e} teilen: Gesucht ist die Zahl, die ${e}-mal als Faktor genommen ${fmt(b ** e)} ergibt.`, `Der Exponent ist kein Faktor – durch ihn zu teilen ergibt nicht die Basis. ${TRY(b)}`, "pot.exp-teilen"),
          mw(b + 1, "Mache die Probe: Die Potenz wird zu groß.", `${productText(b + 1, e)} = ${fmt((b + 1) ** e)} – das ist mehr als ${fmt(b ** e)}. ${TRY(b)}`, "pot.probe-gross"),
          mw(b - 1, "Mache die Probe: Die Potenz wird zu klein.", `${productText(b - 1, e)} = ${fmt((b - 1) ** e)} – das ist weniger als ${fmt(b ** e)}. ${TRY(b)}`, "pot.probe-klein"),
          mw(e, "Der Exponent steht schon da – gesucht ist die Basis.", TRY(b), "pot.basis-exp")] }), e))),
        level === 1 ? "Welche Zahl mal sich selbst ergibt die Zahl?" : "Probiere: 2 · 2 · 2, 3 · 3 · 3, … Welche Zahl passt?",
        bases.map((b) => `${fmt(b ** e)} = ${productText(b, e)} = ${powText(b, e)}`).join("; "),
        [wl(level === 1 ? "Gesucht ist jeweils die Zahl, die – zweimal als Faktor genommen – den Wert ergibt." : "Gesucht ist jeweils die Zahl, die – dreimal als Faktor genommen – den Wert ergibt. Probiere: 2 · 2 · 2, 3 · 3 · 3, …"),
          ...bases.map((b) => wl(`${fmt(b ** e)} = ${productText(b, e)} = **${powText(b, e)}**.`))])],
    };
  }
  const powers = [...new Set([
    ...Array.from({ length: 27 }, (_, i) => (i + 4) ** 2),
    ...Array.from({ length: 9 }, (_, i) => (i + 2) ** 3),
    ...Array.from({ length: 5 }, (_, i) => (i + 2) ** 4),
  ])];
  const isPower = (x: number) => [2, 3, 4].some((e) => Math.round(x ** (1 / e)) ** e === x);
  const special = [16, 64, 81, 256, 625, 729, 4096, 1296];
  let n: number;
  const roll = rng();
  if (roll < 0.3) n = pick(rng, special);
  else if (roll < 0.65) n = pick(rng, powers);
  else { do n = randInt(rng, 10, 999); while (isPower(n)); }
  const reps: string[] = [];
  const near: string[] = [];
  const valueOf = new Map<string, number>();
  for (const e of [2, 3, 4]) {
    const b = Math.round(n ** (1 / e));
    if (b ** e === n) reps.push(powText(b, e));
    else near.push(powText(b, e), powText(b + 1, e));
    valueOf.set(powText(b, e), b ** e);
    valueOf.set(powText(b + 1, e), (b + 1) ** e);
  }
  const NONE = "Keine Potenz möglich.";
  const correct = reps.length ? reps : [NONE];
  // immer fünf Optionen (mit richtiger Option „Keine Potenz möglich“ nur vier Ablenker), die Länge verrät nichts
  const wrong = [...new Set(near.filter((t) => !reps.includes(t)))].slice(0, 5 - correct.length - (reps.length ? 1 : 0));
  if (reps.length) wrong.push(NONE);
  const options = shuffle(rng, [...correct, ...wrong]);
  const choiceNode = optMistakes({ t: "choice", options, answer: correct.map((c) => options.indexOf(c)).sort((a, b) => a - b), ...(correct.length > 1 ? { multiple: true } : {}) }, (o) => (o === NONE
    ? { kind: "pot.schreibweise", message: "Es gibt doch eine passende Potenz.", why: `Probiere für jeden Exponenten die passenden Basen aus und rechne nach. Für mindestens einen Exponenten ergibt sich genau ${fmt(n)}.` }
    : { kind: "pot.schreibweise", message: `Rechne ${o} nach.`, why: `${o} = ${fmt(valueOf.get(o) ?? 0)} – das ist nicht ${fmt(n)}. Rechne jede Möglichkeit als Produkt aus und vergleiche genau.` }), () => ({ kind: "pot.schreibweise", message: "Es gibt noch eine weitere richtige Schreibweise.", why: `Probiere für jeden Exponenten – 2, 3 und 4 – die passende Basis aus. ${fmt(n)} kann sich auf mehr als eine Art als Potenz schreiben lassen.` }));
  return {
    steps: [step(`Wie kann man ${fmt(n)} als Potenz mit dem Exponenten 2, 3 oder 4 schreiben? Wähle alles Richtige aus.`,
      [choiceNode],
      "Probiere für jeden Exponenten: Welche Basis kommt in Frage? Rechne nach.",
      reps.length ? `${fmt(n)} = ${reps.join(" = ")}` : `${fmt(n)} ist weder Quadrat-, Kubik- noch vierte Potenz einer natürlichen Zahl.`,
      [wl("Probiere für jeden Exponenten die Basen, die in Frage kommen, und rechne nach."),
        ...[2, 3, 4].map((e) => {
          const b = Math.round(n ** (1 / e));
          if (b ** e === n) return wl(`Exponent ${e}: ${powText(b, e)} = ${productText(b, e)} = ${fmt(n)} – **passt**.`);
          const lo = b ** e > n ? b - 1 : b;
          return wl(`Exponent ${e}: ${powText(lo, e)} = ${fmt(lo ** e)} und ${powText(lo + 1, e)} = ${fmt((lo + 1) ** e)} – ${fmt(n)} liegt dazwischen, also passt keine Basis.`);
        }),
        wl(reps.length ? `Also: **${reps.join(" und ")}**.` : `Also: **${NONE}**`)])],
  };
}

// ===========================================================================

export const schriftlichBlocks: BlockDef[] = [
  ...addBlocks,
  ...subBlocks,
  ...mulBlocks,
  ...divBlocks,
  block("potenz-produkt-als-potenz", potenzProdukt),
  block("potenz-berechnen", potenzBerechnen),
  block("potenz-basis-exponent-bestimmen", potenzBasisExponent),
  block("potenz-vorrangregeln", potenzVorrang),
  block("potenz-zehnerpotenzen", potenzZehner),
  block("potenz-quadratzahlen", potenzQuadrat),
  block("potenz-zahl-als-potenz", potenzZahlAlsPotenz),
];
