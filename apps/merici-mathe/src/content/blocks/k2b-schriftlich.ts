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

import type { BlockDef, Content, EqChain, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { plainToTex } from "@schule/luecken/src/content/math";
import { fmt, NAMES, pick, randInt, sample, shuffle, text } from "./util-k1a";
import { line, rowsIn } from "./util-k2a";
import { lenOf, pow, stepOf as step, yesNo, type Draft, mw, wl } from "./util-k2b";
import { block,chance, num, optMistakes } from "./k2b-schriftlich-shared";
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
      `Zähle bei ${fmt(items[0].b)} · ${fmt(items[0].b)} · …, wie oft der Faktor steht; diese Anzahl ist der Exponent.`,
      items.map(({ b, e }) => `${e}-mal der Faktor ${fmt(b)} → ${powText(fmt(b), e)}`).join("; "),
      [wl(RULE), ...items.map(({ b, e }) => wl(`${productText(b, e)}: Der Faktor ${fmt(b)} kommt ${e}-mal vor. Also Basis ${fmt(b)}, Exponent ${e}: **${powText(fmt(b), e)}**.`))])],
  };
}

// potenz-berechnen --------------------------------------------------------

/** Schritt mit freier Kette (Termwert-Kette ohne Variable, siehe docs/AUFGABEN-REGELN.md 3.8): Das Kind schreibt seinen Weg selbst */
function freePow(instruction: string, start: string, lines: string[], hint: string, retry: string, worked: WorkedLine[], result: number, minLines = 0): Step {
  const node: EqChain = { t: "eqchain", start, input: "line", eval: { vars: {}, solution: [start, ...lines], minLines } };
  const done = line(`Das Ergebnis ist **${fmt(result)}**. Auch andere Wege sind richtig, wenn jede Zeile denselben Wert hat wie die Aufgabe.`);
  return { ...step(instruction, [node], hint, [start, ...lines].join(" = ").replace(/\^(\d)/g, (_m, d: string) => SUP[d]), [...worked, done]), hintRetry: retry };
}
const wc = (text: string, ...calc: string[]): WorkedLine => ({ text, calc });
const texOf = (plain: string) => `$${plainToTex(plain)}$`;
/** Zeilen der Potenz b^e: Produkt aus e Faktoren, dann von links nach rechts zusammenfassen */
function powLines(b: number, e: number): string[] {
  const out = [Array.from({ length: e }, () => fmt(b)).join(" · ")];
  for (let j = 2; j <= e; j++) out.push([fmt(b ** j), ...Array.from({ length: e - j }, () => fmt(b))].join(" · "));
  return out;
}

function potenzBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Ersteinführung: Das Kind schreibt zum ersten Mal Potenz = Produkt = Wert, deshalb nennt die Aufgabe das Produkt als ersten Schritt.
    const bases = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 20], 2);
    return {
      steps: bases.map((b, i) => freePow(
        `Rechne ${texOf(`${b}^2`)} aus. Schreibe zuerst die Potenz als Produkt und dann jeden weiteren Schritt in eine neue Zeile.`,
        `${b}^2`, powLines(b, 2),
        i === 0 ? `Was sagt der Exponent 2 über die ${b}? Wie oft kommt sie als Faktor vor?` : `Was sagt der Exponent 2 über die ${b}?`,
        `Du kannst die Potenz als Produkt hinschreiben. Dort steht die ${b} so oft, wie der Exponent sagt.`,
        [wc("Der Exponent 2 bedeutet, dass die Basis zweimal als Faktor vorkommt.", `${powText(b, 2)} = ${b} · ${b}`), wc("Rechne das Produkt aus.", `${b} · ${b} = ${b * b}`)],
        b * b)),
    };
  }
  if (level === 2) {
    const pool = [[2, 3], [2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [7, 3], [8, 3], [9, 3], [10, 4], [10, 5], [2, 7], [11, 3], [6, 4]];
    const chosen = sample(rng, pool, 2);
    return {
      steps: chosen.map(([b, e], i) => {
        const ls = powLines(b, e);
        return freePow(
          `Rechne ${texOf(`${b}^${e}`)} aus. Zwischenschritte schreibst du jeweils in eine neue Zeile.`,
          `${b}^${e}`, ls,
          i === 0 ? `Was sagt der Exponent ${e} über die ${b}? Wie viele gleiche Faktoren sind das?` : `Wie viele gleiche Faktoren gehören zu ${powText(b, e)}?`,
          `Schreibe die Potenz als Produkt. Danach kannst du die ersten beiden Faktoren zusammenrechnen.`,
          [wc(`Der Exponent ${e} bedeutet, dass die Basis ${e}-mal als Faktor vorkommt.`, `${powText(b, e)} = ${ls[0]}`),
            wc("Rechne von links nach rechts, immer zwei Zahlen auf einmal.", ...ls.slice(1).map((l, k) => `${ls[k]} = ${l}`))],
          b ** e);
      }),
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
      `Prüfe ${items.map(([b, e]) => powText(b, e)).join(", ")}: Exponent 0, 1 oder Basis 10?`,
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
    const answerVals = pairs.map(([b, e]) => b ** e);
    const startPair = pairs.find(([b, e]) => e > 2 && !answerVals.includes(b * b));
    const retry = startPair
      ? `Beginne mit ${powText(startPair[0], startPair[1])}. ${startPair[0]} · ${startPair[0]} = ${startPair[0] * startPair[0]}, danach kommen weitere Faktoren ${startPair[0]} dazu.`
      : undefined;
    return {
      steps: [{ ...step("Berechne den Wert der Potenz.", [{
        t: "table",
        head: [["Basis"], ["Exponent"], ["Potenz"], ["Wert"]],
        rows: pairs.map(([b, e]): Inline[][] => [[String(b)], [String(e)], [pow(b, e)], [num(b ** e, { mistakes: [
          mw(b * e, "Basis mal Exponent ist falsch. Der Exponent sagt, wie oft die Basis als Faktor vorkommt.", `${RULE} Schreibe die Potenz als Produkt: ${productText(b, e)}.`, "pot.exp-mal-basis"),
          mw(e ** b, "Basis und Exponent sind vertauscht.", `${RULE} Die Basis ${b} wird malgenommen, nicht der Exponent.`, "pot.vertauscht"),
          mw(b ** (e - 1), "Da fehlt ein Faktor.", `${RULE} Zähle die Faktoren im Produkt: Es müssen ${e} sein.`, "pot.faktor-fehlt"),
          mw(b ** (e + 1), "Da ist ein Faktor zu viel.", `${RULE} Zähle die Faktoren im Produkt: Es müssen ${e} sein.`, "pot.faktor-zuviel"),
          mw(b + e, "Hier wird nicht addiert.", `${RULE} Schreibe die Potenz als Produkt: ${productText(b, e)}.`, "pot.exp-plus")] })]]),
      }],
        `Wie oft steht ${fmt(pairs[0][0])} bei ${powText(pairs[0][0], pairs[0][1])} als Faktor? Multipliziere sie dann.`,
        pairs.map(([b, e]) => `${powText(b, e)} = ${productText(b, e)} = ${fmt(b ** e)}`).join("; "),
        [wl(RULE), ...pairs.map(([b, e]) => wl(`${powText(b, e)} = ${productText(b, e)} = **${fmt(b ** e)}**`))]),
        ...(retry ? { hintRetry: retry } : {}) }],
    };
  }
  if (level === 2) {
    const pairs = sample(rng, [[2, 5], [2, 6], [2, 7], [2, 8], [2, 10], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [5, 3], [5, 4], [10, 4], [10, 6], [6, 3], [7, 3], [2, 9], [3, 6]], 2);
    const COUNT = "Der Exponent zählt die Faktoren. Nimm die Basis so lange mit sich selbst mal, bis der Wert erreicht ist, und zähle dabei die Faktoren.";
    const expAns = pairs.map(([, e]) => e);
    const partB = pairs[0][0];
    let partVal = partB * partB;
    let partTxt = `${partB} · ${partB} = ${partVal}`;
    if (expAns.includes(partVal)) {
      partVal = partB ** 3;
      partTxt = `${partB} · ${partB} · ${partB} = ${partVal}`;
    }
    const retry = expAns.includes(partVal) ? undefined
      : `${partTxt}. Zähle weiter, bis ${fmt(partB ** pairs[0][1])} erreicht ist.`;
    return {
      steps: [{ ...step("Bestimme den Exponenten.",
        pairs.map(([b, e]) => text(pow(b, num(e, { mistakes: [
          mw(b ** e / b, "Das ist nicht der Exponent – der Exponent zählt die Faktoren.", COUNT, "pot.exp-basis"),
          mw(e - 1, "Da fehlt ein Faktor.", `${COUNT} Zähle auch den ersten Faktor mit.`, "pot.faktor-fehlt"),
          mw(e + 1, "Da ist ein Faktor zu viel.", COUNT, "pot.faktor-zuviel"),
          ...(b === 10 ? [mw(e * 10, "Zähle die Nullen.", "Jeder Faktor 10 hängt eine Null an. Die Anzahl der Nullen ist also der Exponent.", "pot.zehner")] : [mw(b ** e / 2, "Das ist nicht der Exponent – der Exponent zählt die Faktoren.", COUNT, "pot.exp-basis")])] })), ` = ${fmt(b ** e)}`)),
        `Rechne ${fmt(pairs[0][0])} · ${fmt(pairs[0][0])} und dann immer weiter, bis ${fmt(pairs[0][0] ** pairs[0][1])} erreicht ist.`,
        pairs.map(([b, e]) => `${productText(b, e)} = ${fmt(b ** e)} → Exponent ${e}`).join("; "),
        [wl("Nimm die Basis so lange mit sich selbst mal, bis der Wert erreicht ist. Die Anzahl der Faktoren ist der Exponent."),
          ...pairs.map(([b, e]) => wl(`${Array.from({ length: e }, (_, k) => fmt(b ** (k + 1))).join(" → ")}: ${productText(b, e)} = ${fmt(b ** e)} hat ${e} Faktoren, also Exponent **${e}**.`))]),
        ...(retry ? { hintRetry: retry } : {}) }],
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
        `Probiere: Welche Zahl ergibt ${fmt(b ** e)}, wenn sie so oft wie oben als Faktor steht?`,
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
  // Freie Kette in allen Stufen mit mindestens einer Zwischenzeile: Wer die Reihenfolge verwechselt, bekommt einen anderen Wert.
  const task = (start: string) => `Rechne ${texOf(start)} aus. Zwischenschritte schreibst du jeweils in eine neue Zeile.`;
  if (level === 1) {
    const b = randInt(rng, 2, 9);
    const e = b <= 3 ? randInt(rng, 2, 4) : pick(rng, [2, 2, 3]);
    const c = randInt(rng, 2, 60);
    const minus = rng() < 0.4 && b ** e > c;
    const value = minus ? b ** e - c : b ** e + c;
    const powFirst = rng() < 0.5 || minus;
    const P = b ** e;
    const start = powFirst ? `${b}^${e} ${minus ? "−" : "+"} ${c}` : `${c} + ${b}^${e}`;
    const lines = powFirst ? [`${P} ${minus ? "−" : "+"} ${c}`, `${value}`] : [`${c} + ${P}`, `${value}`];
    return {
      steps: [freePow(task(start), start, lines,
        `Was fällt dir an dem Ausdruck auf? Welche Rechnung gilt zuerst, die Potenz oder ${minus ? "das Minus" : "das Plus"}?`,
        `Ersetze zuerst die Potenz durch ihren Wert. Das ist die Rechnung ${productText(b, e)}.`,
        [wc(`Potenz vor Strich. ${powText(b, e)} bedeutet ${e}-mal der Faktor ${b}.`, `${powText(b, e)} = ${productText(b, e)} = ${P}`),
          wc(`Setze den Wert ein und rechne ${minus ? "minus" : "plus"} ${c}.`, ...(powFirst ? [`${P} ${minus ? "−" : "+"} ${c} = ${value}`] : [`${c} + ${P} = ${value}`]))],
        value)],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 5);
    const e = b <= 3 ? randInt(rng, 2, 4) : 2;
    const c = randInt(rng, 3, 90);
    const P = b ** e;
    const value = a * P + c;
    const form = rng() < 0.5;
    const start = form ? `${a} · ${b}^${e} + ${c}` : `${c} + ${a} · ${b}^${e}`;
    const lines = form
      ? [`${a} · ${P} + ${c}`, `${a * P} + ${c}`, `${value}`]
      : [`${c} + ${a} · ${P}`, `${c} + ${a * P}`, `${value}`];
    return {
      steps: [freePow(task(start), start, lines,
        `Welche Rechenarten kommen hier vor? Zu welcher Zahl gehört der Exponent?`,
        `Ersetze zuerst die Potenz durch ihren Wert. Das ist die Rechnung ${productText(b, e)}.`,
        [wc(ORDER),
          wc("Zuerst die Potenz.", `${powText(b, e)} = ${productText(b, e)} = ${P}`),
          wc("Dann Punkt vor Strich.", form ? `${a} · ${P} + ${c} = ${a * P} + ${c}` : `${c} + ${a} · ${P} = ${c} + ${a * P}`),
          wc("Zuletzt die Strichrechnung.", form ? `${a * P} + ${c} = ${value}` : `${c} + ${a * P} = ${value}`)],
        value)],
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
      const s = a + b;
      const value = s * s - q;
      if (value <= 0) continue;
      const start = `(${a} + ${b})^2 − ${c} : ${d}^2`;
      const lines = [`${s}^2 − ${c} : ${d}^2`, `${s * s} − ${c} : ${d * d}`, `${s * s} − ${q}`, `${value}`];
      return {
        steps: [freePow(task(start), start, lines,
          "Was fällt dir an dem Ausdruck auf? Welche Klammern und welche Exponenten gibt es?",
          `Rechne zuerst die Klammer aus. Das ist die Rechnung ${a} + ${b}.`,
          [wc(ORDER),
            wc("Klammer und Potenzen.", `${a} + ${b} = ${s}`, `${powText(s, 2)} = ${s * s}`, `${powText(d, 2)} = ${d * d}`),
            wc("Punkt vor Strich: erst teilen.", `${c} : ${d * d} = ${q}`),
            wc("Zuletzt die Strichrechnung.", `${s * s} − ${q} = ${value}`)],
          value)],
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
      const start = `${a} · (${b} − ${c})^3 : ${d} + ${e}^2`;
      const lines = [`${a} · ${k}^3 : ${d} + ${e}^2`, `${a} · ${cube} : ${d} + ${e * e}`, `${a * cube} : ${d} + ${e * e}`, `${(a * cube) / d} + ${e * e}`, `${value}`];
      return {
        steps: [freePow(task(start), start, lines,
          "Was fällt dir an dem Ausdruck auf? Wo steht eine Klammer, wo ein Exponent?",
          `Rechne zuerst die Klammer aus. Das ist die Rechnung ${b} − ${c}.`,
          [wc(ORDER),
            wc("Klammer und Potenzen.", `${b} − ${c} = ${k}`, `${powText(k, 3)} = ${cube}`, `${powText(e, 2)} = ${e * e}`),
            wc("Punkt von links nach rechts.", `${a} · ${cube} = ${a * cube}`, `${a * cube} : ${d} = ${(a * cube) / d}`),
            wc("Zuletzt die Strichrechnung.", `${(a * cube) / d} + ${e * e} = ${value}`)],
          value)],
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
      const start = `${b}^${e} : (${c} + ${d}) − ${f}`;
      const lines = [`${b}^${e} : ${s} − ${f}`, `${fmt(pv)} : ${s} − ${f}`, `${pv / s} − ${f}`, `${value}`];
      return {
        steps: [freePow(task(start), start, lines,
          "Was fällt dir an dem Ausdruck auf? Wo steht eine Klammer, wo ein Exponent?",
          `Rechne zuerst die Klammer aus. Das ist die Rechnung ${c} + ${d}.`,
          [wc(ORDER),
            wc("Klammer und Potenz.", `${c} + ${d} = ${s}`, `${powText(b, e)} = ${fmt(pv)}`),
            wc("Punkt vor Strich: erst teilen.", `${fmt(pv)} : ${s} = ${pv / s}`),
            wc("Zuletzt die Strichrechnung.", `${pv / s} − ${f} = ${value}`)],
          value)],
      };
    }
    // (a² − b) · c − d³
    const a = randInt(rng, 3, 9), b = randInt(rng, 1, a * a - 2);
    const c = randInt(rng, 2, 6), d = randInt(rng, 1, 4);
    const value = (a * a - b) * c - d ** 3;
    if (value < 0) continue;
    const start = `(${a}^2 − ${b}) · ${c} − ${d}^3`;
    const lines = [`(${a * a} − ${b}) · ${c} − ${d}^3`, `${a * a - b} · ${c} − ${d ** 3}`, `${(a * a - b) * c} − ${d ** 3}`, `${value}`];
    return {
      steps: [freePow(task(start), start, lines,
        "Was fällt dir an dem Ausdruck auf? Wo steht eine Klammer, wo ein Exponent?",
        `Rechne in der Klammer zuerst die Potenz aus. Das ist die Rechnung ${productText(a, 2)}.`,
        [wc(ORDER),
          wc("In der Klammer zuerst die Potenz, dann minus.", `${powText(a, 2)} = ${a * a}`, `${a * a} − ${b} = ${a * a - b}`),
          wc("Punkt vor Strich: erst malnehmen. Die zweite Potenz kannst du gleich mit ausrechnen.", `${a * a - b} · ${c} = ${(a * a - b) * c}`, `${powText(d, 3)} = ${d ** 3}`),
          wc("Zuletzt die Strichrechnung.", `${(a * a - b) * c} − ${d ** 3} = ${value}`)],
        value)],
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
        `Zähle bei ${fmt(items[0].f * 10 ** items[0].e)} die Nullen am Ende: Diese Anzahl ist der Exponent.`,
        items.map(({ f, e }) => `${fmt(f * 10 ** e)} = ${f} · ${powText(10, e)}`).join("; "),
        [wl("Jede Null am Ende bedeutet einmal „mal 10“. Die Anzahl der Nullen ist der Exponent der Zehnerpotenz."), ...items.map(({ f, e }) => wl(zLine(f, e)))])],
    };
  }
  const parts: Content[] = [];
  const explain: string[] = [];
  const worked: WorkedLine[] = [wl("10 hoch n ist eine 1 mit n Nullen. Jede Null am Ende einer Zahl bedeutet einmal „mal 10“.")];
  const fact = rng() < 0.6 ? pick(rng, FACTS) : null;
  let mainF = 10;
  let mainE = 2;
  if (fact) {
    mainF = fact.f;
    mainE = fact.e;
    parts.push(text(fact.text));
    parts.push(rowsIn(text(`${fmt(fact.f * 10 ** fact.e)} = `, ...zehnerGap(fact.f, fact.e, fact.f >= 10)), worked.length));
    explain.push(`${fmt(fact.f * 10 ** fact.e)} = ${fact.f} · ${powText(10, fact.e)}`);
    worked.push(wl(zLine(fact.f, fact.e)));
  } else {
    const f = randInt(rng, 11, 99) + (rng() < 0.1 ? 1 : 0);
    const e = randInt(rng, 3, 8);
    const ff = f % 10 === 0 ? f + 1 : f;
    mainF = ff;
    mainE = e;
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
      `Zähle bei ${fmt(mainF * 10 ** mainE)} die Nullen am Ende. So viele Nullen hängst du beim Malnehmen mit 10 an.`,
      explain.join("; "),
      worked)],
  };
}

// potenz-quadratzahlen --------------------------------------------------------

function potenzQuadrat(level: Level, rng: Rng): Draft {
  const range = level === 1 ? [1, 10] : level === 2 ? [11, 15] : [16, 20];
  const bases = sample(rng, Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i), 3);
  const back = level === 3 ? sample(rng, [0, 1, 2], randInt(rng, 1, 2)) : [];
  const fwd = bases.find((_, k) => !back.includes(k)) ?? bases[0];
  const backSq = back.length ? bases[back[0]] ** 2 : 0;
  const SQ = (b: number) => `${powText(b, 2)} bedeutet ${b} · ${b} – die Zahl mal sich selbst.`;
  const endHint = (sq: number) => {
    const ends: Record<number, string> = { 0: "0", 1: "1 oder 9", 4: "2 oder 8", 5: "5", 6: "4 oder 6", 9: "3 oder 7" };
    return `${sq} endet auf ${sq % 10} – dann endet die Basis auf ${ends[sq % 10] ?? "?"}. Probiere diese Möglichkeiten aus.`;
  };
  const split = (b: number) => (b > 10 && b % 10 !== 0 ? `${b} · ${b} = ${b} · 10 + ${b} · ${b - 10} = ${b * 10} + ${b * (b - 10)} = ${b * b}` : `${b} · ${b} = ${b * b}`);
  const zb = level === 3 ? fwd : bases[0];
  const answerVals = bases.flatMap((b, k) => back.includes(k) ? [b] : [b * b]);
  const retry = level > 1 && zb > 10 && !answerVals.includes(zb * 10) && !answerVals.includes(zb * (zb - 10))
    ? `Zerlege ${zb}: ${zb} · 10 = ${zb * 10}, dazu ${zb} · ${zb - 10} = ${zb * (zb - 10)}. Addiere die beiden Teile.`
    : undefined;
  return {
    steps: [{ ...step(level === 3 ? "Ergänze die Quadratzahlen bzw. die Basis." : "Berechne die Quadratzahlen.",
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
      level === 1 ? `Wie oft steht ${fmt(bases[0])} bei ${fmt(bases[0])}² als Faktor? Multipliziere dann.` : level === 2 ? `Zerlege ${fmt(bases[0])} und ${fmt(bases[1])} in Zehner und Einer. Welche Teilprodukte brauchst du für ${fmt(bases[0])}²?` : `Zerlege ${fmt(fwd)} in Zehner und Einer. Beim Rückwärtsrechnen grenzt bei ${fmt(backSq)} die Einerziffer die Basis ein.`,
      bases.map((b) => `${powText(b, 2)} = ${b * b}`).join("; "),
      [wl(level === 3 ? "Quadratzahl heißt: eine Zahl mal sich selbst. Rückwärts suchst du die Zahl, die mit sich selbst malgenommen den Wert ergibt." : "Quadratzahl heißt: eine Zahl mal sich selbst."),
        ...bases.map((b, k) => wl(back.includes(k) ? `${b * b} = ${b} · ${b}, also ist die Basis **${b}**.` : `${powText(b, 2)} = ${split(b)}, also **${b * b}**.`))]),
        ...(retry ? { hintRetry: retry } : {}) }],
  };
}

// potenz-zahl-als-potenz --------------------------------------------------------

function potenzZahlAlsPotenz(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const e = level === 1 ? 2 : 3;
    const bases = sample(rng, level === 1 ? [4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 20] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2);
    const TRY = (b: number) => `Gesucht ist die Zahl, die – ${e}-mal als Faktor genommen – ${fmt(b ** e)} ergibt. Probiere und rechne nach.`;
    // Erster Versuch mit einer Zahl, die selbst nicht gesucht ist: ihre Potenz liegt sicher unter oder über der gesuchten.
    let probe = bases[0] - 1;
    while (probe >= 2 && bases.includes(probe)) probe--;
    const tooSmall = probe >= 2;
    if (!tooSmall) {
      probe = bases[0] + 1;
      while (bases.includes(probe)) probe++;
    }
    const retry = `Probiere ${probe}: ${Array.from({ length: e }, () => probe).join(" · ")} = ${probe ** e}. Das ist ${tooSmall ? "zu klein" : "zu groß"}, also probiere eine ${tooSmall ? "größere" : "kleinere"} Zahl.`;
    return {
      steps: [{ ...step(level === 1 ? "Schreibe als Quadrat einer Zahl." : "Schreibe als Potenz mit dem Exponenten 3.",
        bases.map((b) => text(`${fmt(b ** e)} = `, pow(num(b, { mistakes: [
          mw(Math.floor(b ** e / e), `Nicht durch ${e} teilen: Gesucht ist die Zahl, die ${e}-mal als Faktor genommen ${fmt(b ** e)} ergibt.`, `Der Exponent ist kein Faktor – durch ihn zu teilen ergibt nicht die Basis. ${TRY(b)}`, "pot.exp-teilen"),
          mw(b + 1, "Mache die Probe: Die Potenz wird zu groß.", `${productText(b + 1, e)} = ${fmt((b + 1) ** e)} – das ist mehr als ${fmt(b ** e)}. ${TRY(b)}`, "pot.probe-gross"),
          mw(b - 1, "Mache die Probe: Die Potenz wird zu klein.", `${productText(b - 1, e)} = ${fmt((b - 1) ** e)} – das ist weniger als ${fmt(b ** e)}. ${TRY(b)}`, "pot.probe-klein"),
          mw(e, "Der Exponent steht schon da – gesucht ist die Basis.", TRY(b), "pot.basis-exp")] }), e))),
        level === 1 ? `Probiere bei ${fmt(bases[0] ** 2)} mit einer Zahl aus dem Einmaleins. Wird das Quadrat zu groß oder zu klein?` : `Nimm bei ${fmt(bases[0] ** 3)} eine Zahl und rechne sie dreimal mit sich selbst. Wird der Wert zu groß oder zu klein?`,
        bases.map((b) => `${fmt(b ** e)} = ${productText(b, e)} = ${powText(b, e)}`).join("; "),
        [wl(level === 1 ? "Gesucht ist jeweils die Zahl, die – zweimal als Faktor genommen – den Wert ergibt." : "Gesucht ist jeweils die Zahl, die – dreimal als Faktor genommen – den Wert ergibt. Probiere: 2 · 2 · 2, 3 · 3 · 3, …"),
          ...bases.map((b) => wl(`${fmt(b ** e)} = ${productText(b, e)} = **${powText(b, e)}**.`))]),
        ...(retry ? { hintRetry: retry } : {}) }],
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
      `Rechne bei ${fmt(n)} für 2, 3 und 4 nach: Welche Basis ergibt genau diesen Wert?`,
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
