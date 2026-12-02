// Kapitel 2.8: Schriftliches Multiplizieren und Streifzug Vedische Mathematik (aus k2b-schriftlich.ts aufgeteilt, Verhalten unverändert).

import type { BlockDef, Content, EqChain, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { fmt, NAMES, pick, randInt, sample, shuffle, text } from "./util-k1a";
import { atRow, rowsIn } from "./util-k2a";
import { addInfo, carryCount, column, dAt, digitsOf, dgap, lenOf, mod10, mulOneInfo, mulSchema, numberCells, multiFixed, partialProducts, PLACE, roundLead, roundTo, shown, singleShuffled, stepOf as step, sumOf, type Cell, type Draft, digitGapsWithWrong, mulOneWorked, mulPartsWorked, mw, packLines, wl, addDigitMistakesW, mulOneMistakesW } from "./util-k2b";
import { addNoCarry, atLeast4, block, cellsWithHoles, chance, countSolutions, divWhole, EXACT_WHY, fromDigits, hybridCells, mixedChoice, mulPartsExplain, num, optMistakes, placeDat, plainNumber, ROUND_RULE, roundLine, roundMistakes, selW, trailingZeros, withDigits } from "./k2b-schriftlich-shared";
import { mulBuildV, mulOneWorkedV, mulPartsWorkedV, mulSchemaV } from "./util-k2b-mul";
import {
  boxKey, diagBoxKeys, diagText, forgettableAddend, LATTICE_INTRO, latticeBoxName, latticeExplain, latticeCarryHint, latticeInfo, latticeKid, latticeSchema, latticeWhole,
  latticeWorked, slipBox, swapBox, wrongPlaces, zeroBoxKeys, type LatticeInfo, type LatticeSlip,
} from "./util-k2b-lattice";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { plainToTex } from "@schule/luecken/src/content/math";

/** Gittermethode gewählt? (fragt die Verfahrenswahl ab – macht die Aufgabe verfahrensabhängig) */
const isGitter = () => useMethod("mul") === "gitter";
/** Text je Multiplikationsverfahren */
const byMul = <T>(standard: T, gitter: T): T => byMethod("mul", { standard, gitter });
const mulPartHintG = (a: number, b: number) =>
  `Fülle die Kästchen: jede Ziffer von ${fmt(a)} mal ${fmt(b)}, Zehner oben links, Einer unten rechts. Addiere dann die Diagonalen.`;

// ===========================================================================
// 2.8 Schriftlich multiplizieren

// Freie Kette (Termwert-Kette, evalchain.ts, ohne Variable): Das Kind schreibt seinen Rechenweg selbst, Zeile für Zeile. Jede
// Zeile muss denselben Wert haben wie die Aufgabe, ein vorgegebener Weg und Lücken gibt es nicht (docs/AUFGABEN-REGELN.md 3.8).
const WAY_OK = "Auch andere Wege sind richtig, wenn jede Zeile denselben Wert hat wie die Aufgabe.";

/** Schritt mit freier Kette: start = Aufgabe, lines = Musterlösung ohne die Aufgabe (letzte Zeile = Ergebnis) */
function freeChain(instruction: string, start: string, lines: string[], minLines: number, hint: string, retry: string, worked: WorkedLine[]): Step {
  const node: EqChain = { t: "eqchain", start, input: "line", eval: { vars: {}, solution: [start, ...lines], minLines } };
  return { ...step(instruction, [node], hint, [start, ...lines].join(" = "), worked), hintRetry: retry };
}

/** Ergebniszellen einer schriftlichen Multiplikation mit Lücken nur an `gapCols` (Stelle von rechts). */
function mulHybridResult(a: number, b: number, gapCols: readonly number[], wrongs: readonly Mistake[]): Cell[] {
  const bd = digitsOf(b);
  if (bd.length === 1) {
    const info = mulOneInfo(a, b);
    return hybridCells(digitGapsWithWrong(a * b, wrongs, (i, d) => mulOneMistakesW(a, b, info, i, d)), a * b, gapCols);
  }
  const shifted = bd.map((digit, q) => a * digit * 10 ** (bd.length - 1 - q)).filter((v) => v > 0);
  const info = addInfo(shifted);
  const digitsAt = (i: number) => bd.map((digit, q) => ({ value: a * digit, shift: bd.length - 1 - q })).filter((r) => r.value > 0 && i >= r.shift && i - r.shift < lenOf(r.value)).map((r) => dAt(r.value, i - r.shift));
  return hybridCells(digitGapsWithWrong(a * b, wrongs, (i, d) => (shifted.length > 1 ? addDigitMistakesW(shifted, info, i, d, digitsAt) : [])), a * b, gapCols);
}

/** Einstellige Multiplikation wie ein Kind, das in Stelle `forgot` den Übertrag vergisst */
function kidMulOne(a: number, b: number, forgot: number): number {
  let carry = 0;
  const digits: number[] = [];
  for (let i = 0; i < lenOf(a); i++) {
    const p = dAt(a, i) * b + (i === forgot ? 0 : carry);
    digits.push(p % 10);
    carry = Math.floor(p / 10);
  }
  let out = fromDigits(digits);
  if (carry) out += carry * 10 ** lenOf(a);
  return out;
}

/** Typische falsche Produkte a · b */
function mulWhole(a: number, b: number): Mistake[] {
  const out: Mistake[] = [];
  const [za, zb] = [trailingZeros(a), trailingZeros(b)];
  const [ca, cb] = [a / 10 ** za, b / 10 ** zb];
  if (za + zb > 0 && ca < 10 && cb < 10) {
    // im Kopf: Einmaleins und Nullen anhängen
    const core = ca * cb;
    const RULE = `Rechne ${ca} · ${cb} mit dem Einmaleins und hänge dann ${za && zb ? "die Nullen beider Faktoren zusammen" : "die Nullen"} an.`;
    return [
      mw(core * 10 ** (za + zb - 1), "Da fehlt eine Null.", `Zähle die Nullen am Ende beider Faktoren zusammen. ${RULE}`, "sw.null-fehlt"),
      mw(core * 10 ** (za + zb + 1), "Da ist eine Null zu viel.", `Zähle die Nullen am Ende beider Faktoren zusammen. ${RULE}`, "sw.null-zu-viel"),
      ...(core >= 12 && ca >= 2 && cb >= 2 ? [mw((core + cb) * 10 ** (za + zb), "Prüfe das Einmaleins.", RULE, "mul.einmaleins")] : []),
      mw(a + b, "Hier wird multipliziert, nicht addiert.", "Gesucht ist ein Produkt – die Zahlen werden malgenommen.", "sw.mal-statt-plus"),
    ];
  }
  // Gittermethode: eigene typische Fehler (Diagonalen, Kästchen, Ablesen)
  if (isGitter()) return latticeWhole(a, b);
  const bd = digitsOf(b);
  if (bd.length === 1) {
    const info = mulOneInfo(a, b);
    const cols = Array.from({ length: lenOf(a) }, (_, i) => i).filter((i) => info.carryIn[i] > 0);
    if (cols.length) {
      let noCarry = 0;
      for (let i = 0; i < lenOf(a); i++) noCarry += ((dAt(a, i) * b) % 10) * 10 ** i;
      noCarry += Math.floor((dAt(a, lenOf(a) - 1) * b) / 10) * 10 ** lenOf(a);
      out.push(mw(noCarry, "Hast du die Überträge vergessen?",
        `Ist ein Ergebnis beim Malnehmen zweistellig, schreibst du nur die Einerziffer hin und merkst dir die Zehner. Die gemerkte Zahl zählst du bei der nächsten Stelle nach dem Malnehmen mit ${b} dazu.`, "sm.uebertrag-vergessen"));
      out.push(mw(kidMulOne(a, b, cols[cols.length - 1]), "Hast du einen Übertrag vergessen?",
        `Rechne Stelle für Stelle nach. Bei den ${placeDat(cols[cols.length - 1])} musst du nach dem Malnehmen noch den gemerkten Übertrag dazuzählen.`, "sm.uebertrag-vergessen"));
      // Übertrag zuerst addiert, dann malgenommen
      let carry = 0;
      let first = 0;
      for (let i = 0; i < lenOf(a); i++) {
        const p = (dAt(a, i) + carry) * b;
        first += (i === lenOf(a) - 1 ? p : p % 10) * 10 ** i;
        carry = Math.floor(p / 10);
      }
      out.push(mw(first, "Erst malnehmen, dann den Übertrag dazuzählen.",
        `Du hast den gemerkten Übertrag zuerst zur nächsten Ziffer gezählt und dann mit ${b} malgenommen. Richtig ist: erst die Ziffer mal ${b}, danach den Übertrag addieren.`, "sw.mult-uebertrag-erst"));
    }
    const top = lenOf(a) - 1;
    if (dAt(a, 0) >= 2 && b >= 2 && top > 0) {
      const why = `Rechne jeden Schritt noch einmal nach, besonders ${b} · ${dAt(a, 0)} bei den Einern. Ein kleiner Einmaleinsfehler verändert das ganze Ergebnis.`;
      out.push(mw(a * b + b, "Prüfe das Einmaleins.", why, "mul.einmaleins"), mw(a * b - b, "Prüfe das Einmaleins.", why, "mul.einmaleins"));
    }
    if (dAt(a, top) >= 2 && b >= 2) out.push(mw(a * b + b * 10 ** top, "Prüfe das Einmaleins.",
      `Rechne jeden Schritt noch einmal nach, besonders ${b} · ${dAt(a, top)} bei den ${placeDat(top)}. Ein kleiner Einmaleinsfehler verändert das ganze Ergebnis.`, "mul.einmaleins"));
    if (a % 10 !== 0 && digitsOf(a).slice(1).includes(0)) {
      const zi = digitsOf(a).length - 1 - digitsOf(a).lastIndexOf(0);
      out.push(mw(a * b + b * 10 ** zi, "Mal 0 ergibt 0.",
        `Die 0 in ${fmt(a)} ergibt mal ${b} wieder 0 – nicht ${b}. Bei den ${placeDat(zi)} bleibt nur der Übertrag stehen.`, "null.mal-null"));
    }
  } else {
    const flat = sumOf(bd.map((digit) => a * digit));
    out.push(mw(flat, "Hast du die Teilprodukte richtig eingerückt?",
      `Jedes Teilprodukt endet unter der Ziffer von ${fmt(b)}, mit der du gerade malnimmst. Stehen alle rechtsbündig untereinander, rechnest du so, als wären alle Ziffern von ${fmt(b)} Einer.`, "sw.eingerueckt"));
    if (b % 10 !== 0) out.push(mw(a * (b % 10), `Hast du nur mit der Einerziffer von ${fmt(b)} multipliziert?`,
      `Du musst ${fmt(a)} mit jeder Ziffer von ${fmt(b)} malnehmen – für jede Ziffer entsteht ein Teilprodukt. Am Ende addierst du alle Teilprodukte.`, "sw.einerziffer-faktor"));
    const shifted = bd.map((digit, q) => a * digit * 10 ** (bd.length - 1 - q)).filter((v) => v > 0);
    if (shifted.length > 1 && carryCount(addInfo(shifted)) > 0) out.push(mw(addNoCarry(shifted), "Hast du beim Addieren der Teilprodukte die Überträge vergessen?",
      "Die Teilprodukte addierst du am Ende schriftlich – mit allen Überträgen, Spalte für Spalte von rechts.", "sw.teilprodukt-uebertrag"));
    if (bd.slice(1).includes(0)) {
      const noZero = bd.filter((x) => x !== 0);
      out.push(mw(noZero.reduce((sum, digit, q) => sum + a * digit * 10 ** (noZero.length - 1 - q), 0), "Hast du nach der 0 richtig eingerückt?",
        `Die Zeile für die 0 in ${fmt(b)} darfst du weglassen. Das nächste Teilprodukt muss aber trotzdem unter seiner eigenen Ziffer enden.`, "sw.eingerueckt-null"));
    }
  }
  if (bd.length > 1 && bd[0] >= 2) {
    const k = bd.length - 1;
    const why = `Rechne das Teilprodukt ${fmt(a)} · ${bd[0]} noch einmal nach – ein kleiner Einmaleinsfehler in einem Teilprodukt verändert das ganze Ergebnis.`;
    out.push(mw(a * b + a * 10 ** k, "Prüfe die Teilprodukte.", why, "sw.teilprodukte-pruefen"), mw(a * b - a * 10 ** k, "Prüfe die Teilprodukte.", why, "sw.teilprodukte-pruefen"));
  }
  if (bd.length > 1 && b % 10 === 0) out.push(mw(a * b * 10, "Da ist eine Null zu viel.", "Die Null am Ende des zweiten Faktors kommt genau einmal ans Ergebnis – nicht zweimal.", "sw.null-zu-viel"));
  out.push(mw(a + b, "Du hast addiert statt multipliziert.", "Gesucht ist ein Produkt – die Zahlen werden malgenommen. Beim Addieren kommt eine viel kleinere Zahl heraus.", "sw.mal-statt-plus"));
  return out;
}

/** Lösungsweg einer Multiplikation: einstellig, mit Teilprodukten oder mal 10; tauscht, wenn das kürzer ist */
function mulAuto(a: number, b: number, result: string, bare = false): WorkedLine[] {
  if (b === 10) return [wl(`Mal 10 heißt: eine Null anhängen. ${result}`)];
  // Gittermethode: ohne Tauschen – jede Ziffer bekommt eine Spalte bzw. Zeile
  if (isGitter()) return latticeWorked(a, b, { intro: bare ? null : undefined, result });
  if (lenOf(b) === 1) return mulOneWorked(a, b, { intro: bare ? null : undefined, result });
  if (lenOf(a) === 1) return mulOneWorked(b, a, { intro: `Tausche die Faktoren – das Ergebnis bleibt gleich: ${fmt(b)} · ${a}. Nimm jede Ziffer von ${fmt(b)} mit ${a} mal, von rechts nach links.`, result });
  if (lenOf(b) > lenOf(a)) return mulPartsWorked(b, a, { intro: `Tausche die Faktoren – das Ergebnis bleibt gleich, und du brauchst weniger Teilprodukte: ${fmt(b)} · ${fmt(a)}.`, result });
  return mulPartsWorked(a, b, { intro: bare ? null : undefined, result });
}

/** Lösungsweg „8 · 5 = 40 (0 hin, 4 im Sinn) · …“ für einstelligen Faktor */
function mulOneExplain(a: number, b: number, max = 4): string {
  const info = mulOneInfo(a, b);
  const parts: string[] = [];
  for (let i = 0; i < Math.min(lenOf(a), max); i++) {
    const p = info.part[i];
    const c = info.carryIn[i];
    parts.push(`${b} · ${dAt(a, i)}${c ? ` + ${c}` : ""} = ${p}${i < lenOf(a) - 1 && p >= 10 ? ` (${p % 10} hin, ${Math.floor(p / 10)} im Sinn)` : ""}`);
  }
  return `${parts.join("; ")}${lenOf(a) > max ? " …" : ""} → ${fmt(a * b)}`;
}

const mulPartHint = (a: number, b: number) =>
  `Multipliziere ${fmt(a)} nacheinander mit den Ziffern von ${fmt(b)}. Jedes Teilprodukt endet unter seiner Ziffer.`;

// ueberschlag-multiplikation --------------------------------------------------------

function ueberschlagMult(level: Level, rng: Rng): Draft {
  const EXACT = "Das ist das genaue Ergebnis. Beim Überschlag rechnest du mit den gerundeten Zahlen.";
  /** Fehler beim Rechnen des Überschlags x · y (x, y gerundet) */
  const productMistakes = (x: number, y: number, exact: number): Mistake[] => {
    const lx = x / 10 ** trailingZeros(x);
    const ly = y / 10 ** trailingZeros(y);
    const zeros = trailingZeros(x) + trailingZeros(y);
    const [zx, zy] = [trailingZeros(x), trailingZeros(y)];
    const einmaleins = `Rechne zuerst ${lx} · ${ly} im Kopf und hänge dann die Nullen an – ${zx && zy ? "die von beiden Faktoren zusammen" : `die von ${fmt(zx ? x : y)}`}.`;
    return [
      mw(exact, EXACT, EXACT_WHY, "ue.exakt"),
      mw(lx * ly, "Da fehlen die Nullen.", `Du hast nur die Ziffern vorne malgenommen. Die Nullen am Ende der Faktoren gehören auch ins Ergebnis. ${einmaleins}`, "ue.nullen"),
      mw(lx * ly * 10 ** Math.max(trailingZeros(x), trailingZeros(y)), "Zähle die Nullen beider Faktoren zusammen.", `Beide Faktoren haben Nullen am Ende. Ins Ergebnis kommen alle zusammen, nicht nur die eines Faktors. ${einmaleins}`, "mul.nullen"),
      ...(lx >= 2 && ly >= 2 && lx * ly >= 12 ? [mw((lx * ly + ly) * 10 ** zeros, "Prüfe das Einmaleins.", `Vermutlich hat sich beim Einmaleins ein Fehler eingeschlichen. ${einmaleins}`, "mul.einmaleins")] : []),
      mw(x + y, "Hier wird multipliziert, nicht addiert.", "Auch beim Überschlag bleibt die Rechenart gleich: Die gerundeten Zahlen werden malgenommen.", "op.mal-plus"),
    ];
  };
  const mulLine = (x: number, y: number) => {
    const lx = x / 10 ** trailingZeros(x);
    const ly = y / 10 ** trailingZeros(y);
    const zeros = trailingZeros(x) + trailingZeros(y);
    return `Rechne ${lx} · ${ly} = ${lx * ly} und hänge ${zeros === 1 ? "die Null" : `die ${zeros} Nullen`} an: ${fmt(x)} · ${fmt(y)} = **${fmt(x * y)}**.`;
  };
  if (level === 1) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const a = plainNumber(rng, pick(rng, [2, 3, 3, 4]));
      const b = randInt(rng, 3, 9);
      const ra = roundLead(a);
      const unit = 10 ** (lenOf(a) - 1);
      if (a % unit === 0 || ra === a) continue;
      const name = PLACE[lenOf(a) - 1];
      return {
        intro: [text(`Überschlage ${fmt(a)} · ${b}.`)],
        steps: [
          { ...step(`Runde ${fmt(a)} auf ${name}.`, [text(`${fmt(a)} ≈ `, num(ra, { mistakes: roundMistakes(a, unit, name) }))],
            `Schau bei ${fmt(a)} auf die Ziffer rechts neben der ${name}stelle. Ab 5 rundest du auf.`,
            `${fmt(a)} ≈ ${fmt(ra)}`,
            [wl(ROUND_RULE(name)), wl(roundLine(a, unit))]),
            hintRetry: `Die Ziffer rechts neben der ${name}stelle ist ${dAt(a, lenOf(a) - 2)}. Damit ${dAt(a, lenOf(a) - 2) >= 5 ? "rundest du auf" : "rundest du ab"}.` },
          { ...step("Rechne mit der gerundeten Zahl.", [text(`${fmt(a)} · ${b} ≈ ${fmt(ra)} · ${b} = `, num(ra * b, { mistakes: productMistakes(ra, b, a * b) }))],
            `Rechne ${ra / unit} · ${b} und hänge die Nullen an.`,
            `${fmt(ra)} · ${b} = ${fmt(ra * b)}`,
            [wl(`Rechne nur mit der gerundeten Zahl: ${fmt(ra)} · ${b}.`), wl(mulLine(ra, b)), wl(`Zum Vergleich: Genau sind es ${fmt(a * b)}.`)]),
            hintRetry: `Rechne zuerst ${ra / 10 ** trailingZeros(ra)} · ${b} = ${(ra / 10 ** trailingZeros(ra)) * b}. Danach hängst du ${trailingZeros(ra) === 1 ? "die Null" : `die ${trailingZeros(ra)} Nullen`} an.` },
        ],
      };
    }
  }
  if (level === 2) {
    // Das Kind wählt seine Rundung selbst. Richtig ist jedes Produkt aus zwei Faktoren, die auf ihre vorderste Stelle auf- oder
    // abgerundet sind und höchstens 25 % vom genauen Produkt abweichen (prüfbar über accept). Das genaue Ergebnis zählt nicht.
    for (let attempt = 0; attempt < 100; attempt++) {
      const a = plainNumber(rng, pick(rng, [2, 3, 3, 4]));
      const b = plainNumber(rng, pick(rng, [2, 2, 3]));
      const [ra, rb] = [roundLead(a), roundLead(b)];
      if (ra === a || rb === b) continue;
      const [ua, ub] = [10 ** (lenOf(a) - 1), 10 ** (lenOf(b) - 1)];
      const exact = a * b;
      const optsA = [Math.floor(a / ua) * ua, Math.floor(a / ua) * ua + ua];
      const optsB = [Math.floor(b / ub) * ub, Math.floor(b / ub) * ub + ub];
      const good = [...new Set(optsA.flatMap((x) => optsB.map((y) => x * y)).filter((v) => Math.abs(v - exact) <= exact * 0.25))].sort((p, q) => p - q);
      if (!good.includes(ra * rb)) continue;
      const others = good.filter((v) => v !== ra * rb);
      const accept = good.map((v) => `x = ${v}`).join(" or ");
      const mistakes = productMistakes(ra, rb, exact).filter((m) => !good.includes(m.value));
      return {
        steps: [{ ...step(`Mache eine Überschlagsrechnung für ${fmt(a)} · ${fmt(b)}. Runde beide Faktoren selbst, sodass nur die vorderste Ziffer bleibt. Schreibe das Ergebnis deines Überschlags.`,
          [text(`${fmt(a)} · ${fmt(b)} ≈ `, num(ra * rb, { accept, acceptMessage: "Das passt nicht zu einem Überschlag. Runde beide Faktoren so, dass nur die vorderste Ziffer bleibt, und rechne mit den gerundeten Zahlen. Das Ergebnis soll nicht weit vom genauen Ergebnis liegen.", mistakes }))],
          `Welche Ziffer steht bei ${fmt(a)} und bei ${fmt(b)} ganz vorn? Welche Zahl mit lauter Nullen dahinter liegt jeweils in der Nähe?`,
          `${fmt(ra)} · ${fmt(rb)} = ${fmt(ra * rb)}`,
          [wl("Runde jede Zahl so, dass nur die vorderste Ziffer bleibt. Du darfst auf- oder abrunden."),
            wl(roundLine(a, ua)), wl(roundLine(b, ub)),
            wl(mulLine(ra, rb)),
            wl(others.length ? `Auch andere Überschläge sind richtig, zum Beispiel mit dem Ergebnis ${fmt(others[0])}. Das Ergebnis darf nicht weit vom genauen abweichen.` : "Wichtig ist, dass dein Ergebnis nicht weit vom genauen abweicht."),
            wl(`Zum Vergleich: Genau sind es ${fmt(exact)}.`)]),
          hintRetry: `Ein möglicher erster Schritt ist, ${fmt(a)} zu runden. Die Ziffer rechts neben der vordersten Ziffer ist ${dAt(a, lenOf(a) - 2)}. Damit liegt ${fmt(roundLead(a))} nahe.` }],
      };
    }
  }
  // Stufe 3: besten Überschlag auswählen
  for (let attempt = 0; attempt < 300; attempt++) {
    const a = plainNumber(rng, 3);
    const b = plainNumber(rng, 2);
    const exact = a * b;
    const aOpts = [...new Set([Math.floor(a / 100) * 100, Math.ceil(a / 100) * 100, roundTo(a, 50)])].filter((x) => x > 0);
    const bOpts = [...new Set([Math.floor(b / 10) * 10, Math.ceil(b / 10) * 10])].filter((x) => x > 0);
    const cands = aOpts.flatMap((x) => bOpts.map((y) => ({ label: `${fmt(x)} · ${y}`, value: x * y, err: Math.abs(x * y - exact), x, y })));
    cands.sort((p, q) => p.err - q.err);
    if (cands.length < 4 || cands[1].err - cands[0].err < exact * 0.04) continue;
    const best = cands[0];
    const others = shuffle(rng, cands.slice(1)).slice(0, 3);
    const byLabel = new Map(cands.map((c) => [c.label, c]));
    const choiceNode = optMistakes(singleShuffled(rng, best.label, others.map((c) => c.label)), (o) => {
      const c = byLabel.get(o);
      if (!c) return null;
      if (c.x === roundTo(a, 100) && c.y === roundTo(b, 10)) return { kind: "ue.gewohnt", message: "Das ist der gewohnte Überschlag – hier liegt aber ein anderer näher dran.",
        why: `Beim gewohnten Runden werden hier ${(c.x > a) === (c.y > b) ? `beide Faktoren ${c.x > a ? "vergrößert" : "verkleinert"} – die Fehler addieren sich` : "die Faktoren stark verändert"}. Rundet man einen Faktor in die andere Richtung, gleichen sich die Änderungen besser aus.` };
      return { kind: "ue.gewohnt", message: "Rechne diesen Überschlag aus und vergleiche mit dem genauen Ergebnis.", why: `${o} = ${fmt(c.value)}. Das genaue Ergebnis ${fmt(a)} · ${b} ist ${fmt(exact)} – der Unterschied beträgt ${fmt(c.err)}. Ein anderer Überschlag liegt näher dran.` };
    });
    return {
      intro: [text(`Aufgabe: ${fmt(a)} · ${b}`)],
      steps: [
        step("Welcher Überschlag liegt am nächsten am genauen Ergebnis?", [choiceNode],
          `Rechne jedes Angebot im Kopf aus. Welches Ergebnis liegt am nächsten an ${fmt(a)} · ${b}?`,
          `${best.label} = ${fmt(best.value)}; genau: ${fmt(exact)}. ${others.map((c) => `${c.label} = ${fmt(c.value)}`).join(", ")}`,
          [wl("Überlege bei jedem Überschlag: Wird ein Faktor größer und der andere kleiner, gleichen sich die Änderungen teilweise aus. Werden beide in dieselbe Richtung verändert, addieren sich die Fehler."),
            wl((best.x > a) !== (best.y > b) ? `Bei **${best.label}** wird ein Faktor vergrößert und der andere verkleinert – die Änderungen gleichen sich aus.` : `Bei **${best.label}** werden beide Faktoren nur wenig verändert.`),
            wl(`Kontrolle: ${[best, ...others].map((c) => `${c.label} = ${fmt(c.value)}`).join(", ")}. Genau sind es ${fmt(exact)} – am nächsten dran ist **${best.label}**.`)]),
        { ...step("Rechne diesen Überschlag aus.", [text(`${best.label} = `, num(best.value, { mistakes: productMistakes(best.x, best.y, exact) }))],
          `Rechne ${best.x} · ${best.y} im Kopf. Wie viele Nullen kommen ins Ergebnis?`,
          `${best.label} = ${fmt(best.value)}`,
          [wl(best.x % 100 === 0 || best.x % 10 === 0 ? mulLine(best.x, best.y) : `${best.label} = **${fmt(best.value)}**.`),
            wl(`Das liegt nah am genauen Ergebnis ${fmt(exact)}.`)]),
          hintRetry: `Rechne zuerst ${best.x / 10 ** trailingZeros(best.x)} · ${best.y / 10 ** trailingZeros(best.y)} = ${(best.x / 10 ** trailingZeros(best.x)) * (best.y / 10 ** trailingZeros(best.y))}. Danach kommen die Nullen beider Faktoren dazu.` },
      ],
    };
  }
  return ueberschlagMult(2, rng);
}

// ueberschlag-mult-pruefen --------------------------------------------------------

function ueberschlagMultPruefen(level: Level, rng: Rng): Draft {
  const wrongIdx = sample(rng, [0, 1, 2, 3], pick(rng, [1, 2, 2]));
  const lines: string[] = [];
  const explain: string[] = [];
  const items: { a: number; b: number; p: number; shownP: number }[] = [];
  for (let k = 0; k < 4; k++) {
    let a = plainNumber(rng, pick(rng, [2, 3]));
    let b = plainNumber(rng, pick(rng, [2, 3]));
    if (rng() < 0.5) [a, b] = [b, a];
    // Stufe 1/2: Der Überschlag muss nah am richtigen Produkt liegen (höchstens Faktor 1,5), damit „passt / passt nicht“ eindeutig ist
    for (let t = 0; t < 60 && level < 3; t++) {
      const r = (a * b) / (roundLead(a) * roundLead(b));
      if (r >= 2 / 3 && r <= 1.5) break;
      a = plainNumber(rng, pick(rng, [2, 3]));
      b = plainNumber(rng, pick(rng, [2, 3]));
    }
    const p = a * b;
    let shownP = p;
    if (wrongIdx.includes(k)) {
      const s = String(p);
      if (level === 1) {
        const f = pick(rng, [0.2, 0.25, 4, 5]);
        const v = Math.round(p * f);
        shownP = v - (v % 10) + dAt(p, 0);
      } else if (level === 2) {
        const at = randInt(rng, 1, s.length - 1);
        shownP = rng() < 0.5 && s.length > 3 ? Number(s.slice(0, at) + s.slice(at + 1)) : Number(s.slice(0, at) + String(randInt(rng, 0, 9)) + s.slice(at));
        if (dAt(shownP, 0) !== dAt(p, 0)) shownP = shownP - dAt(shownP, 0) + dAt(p, 0);
      } else {
        shownP = p - dAt(p, 0) + mod10(dAt(p, 0) + pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]));
      }
    }
    lines.push(`${String.fromCharCode(97 + k)})  ${fmt(a)} · ${fmt(b)} = ${fmt(shownP)}`);
    items.push({ a, b, p, shownP });
    const est = roundLead(a) * roundLead(b);
    explain.push(level === 3
      ? `${String.fromCharCode(97 + k)}) ${dAt(a, 0)} · ${dAt(b, 0)} = ${dAt(a, 0) * dAt(b, 0)} → Einer ${dAt(p, 0)}${wrongIdx.includes(k) ? " (falsch)" : ""}`
      : `${String.fromCharCode(97 + k)}) ≈ ${fmt(roundLead(a))} · ${fmt(roundLead(b))} = ${fmt(est)}${wrongIdx.includes(k) ? " (falsch)" : ""}`);
  }
  const letter = (k: number) => String.fromCharCode(97 + k);
  const workedLines = items.map((it, k) => {
    const bad = wrongIdx.includes(k);
    if (level === 3) return `${letter(k)}) ${dAt(it.a, 0)} · ${dAt(it.b, 0)} = ${dAt(it.a, 0) * dAt(it.b, 0)}, die Einerziffer muss ${dAt(it.p, 0)} sein. Angegeben ist ${dAt(it.shownP, 0)} – ${bad ? "**falsch**" : "passt"}.`;
    const est = roundLead(it.a) * roundLead(it.b);
    return `${letter(k)}) ${fmt(it.a)} · ${fmt(it.b)} ≈ ${fmt(roundLead(it.a))} · ${fmt(roundLead(it.b))} = ${fmt(est)}. Angegeben ist ${fmt(it.shownP)} – ${bad ? `**passt nicht** (viel zu ${it.shownP < est ? "klein" : "groß"})` : "passt ungefähr"}.`;
  });
  return {
    steps: [step("Welche Ergebnisse sind auf jeden Fall falsch? Wähle alle aus, ohne genau zu rechnen.",
      [optMistakes(multiFixed(lines, wrongIdx), (_, k) => ({
        kind: "ue.falsche-rechnung", message: level === 3 ? `Prüfe bei ${letter(k)}) noch einmal die Einerziffer.` : `Mache für ${letter(k)}) noch einmal einen Überschlag.`,
        why: level === 3
          ? `Die Einerziffer eines Produkts hängt nur von den Einerziffern der Faktoren ab. Rechne bei ${letter(k)}) ${dAt(items[k].a, 0)} · ${dAt(items[k].b, 0)} und vergleiche die Einerziffer mit der letzten Ziffer des Ergebnisses. Stimmen sie überein, kannst du ohne genaues Rechnen keinen Fehler finden.`
          : `Runde bei ${letter(k)}) beide Faktoren auf ihre höchste Stelle und multipliziere im Kopf. Liegt das angegebene Ergebnis in der Nähe deines Überschlags, kannst du ohne genaues Rechnen keinen Fehler finden.`,
      }), () => (level === 3 ? { kind: "ue.falsche-rechnung", message: "Es ist noch eine falsche Rechnung dabei.", why: "Prüfe bei jeder Aufgabe die Einerziffer: Multipliziere nur die Einerziffern der Faktoren und vergleiche mit der letzten Ziffer des Ergebnisses." } : { kind: "ue.falsche-rechnung", message: "Es ist noch eine falsche Rechnung dabei.", why: "Mache für jede Aufgabe einen Überschlag. Bei einer weiteren liegt das angegebene Ergebnis weit daneben." }))],
      level === 3
        ? `Multipliziere bei a) die Einer ${dAt(items[0].a, 0)} · ${dAt(items[0].b, 0)}. Welche Einerziffer muss das Ergebnis haben?`
        : `Runde bei a) ${fmt(items[0].a)} und ${fmt(items[0].b)} auf die höchste Stelle. Vergleiche den Überschlag mit dem angegebenen Ergebnis.`,
      explain.join("; "),
      [wl(level === 3
        ? "Die Größe stimmt überall – ein Überschlag hilft nicht. Prüfe die Einerziffer: Sie hängt nur von den Einerziffern der beiden Faktoren ab."
        : "Runde bei jeder Aufgabe beide Faktoren auf ihre höchste Stelle und multipliziere im Kopf. Ein richtiges Ergebnis liegt in der Nähe des Überschlags. Ist das angegebene Ergebnis mehrmals so groß oder nur ein kleiner Teil davon, ist es sicher falsch."),
        ...workedLines.map((t) => wl(t)),
        wl(`Auf jeden Fall falsch: **${wrongIdx.sort((x, y) => x - y).map((k) => `${letter(k)})`).join(" und ")}**.`)])],
  };
}

// schriftl-mult-einstellig --------------------------------------------------------

function schriftlMultEinstellig(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const a = plainNumber(rng, level === 3 ? 4 : 3);
    const b = level === 1 ? randInt(rng, 2, 5) : level === 2 ? randInt(rng, 6, 9) : randInt(rng, 3, 9);
    const info = mulOneInfo(a, b);
    const carries = info.carryIn.filter((c) => c > 0);
    if (level === 1 && (carries.length < 1 || carries.some((c) => c > 2))) continue;
    if (level >= 2 && carries.length < 2) continue;
    const latticeCarry = latticeInfo(a, b).carryIn.some((c) => c > 0);
    // Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P4): Merkzahlen/Überträge sind freiwillige Notizen, Pflicht ist das Ergebnis; Stufe 1 zeigt die Hilfe im Tipp
    return {
      steps: [{ ...step(byMul(
        level === 1 ? "Multipliziere schriftlich. Die Merkzahlen kannst du in die kleinen Kästchen über dem Strich schreiben. Im Tipp siehst du, wo sie stehen." : "Multipliziere schriftlich. Die Merkzahlen kannst du in die kleinen Kästchen über dem Strich schreiben.",
        level === 1 ? `Multipliziere mit der Gittermethode. Fülle erst die Kästchen aus, dann die Ziffern am Rand. Die Überträge kannst du in die kleinen Felder neben dem Rand schreiben.${latticeCarry ? " Im Tipp siehst du, wo Überträge stehen." : ""}`
          : "Multipliziere mit der Gittermethode. Kästchen und Überträge sind Notizen – geprüft werden die Ziffern am Rand."),
        [mulBuildV(a, b, { guided: level === 1 }, { parts: "none", result: "gap", carry: level === 1 ? "show" : "none", why: true })],
        byMul(`Beginne bei den Einern: ${b} · ${dAt(a, 0)}. Die Einer schreibst du hin, die Zehner merkst du dir.`,
          `Fülle zuerst die Kästchen: jede Ziffer von ${fmt(a)} mal ${b}, Zehner oben links, Einer unten rechts. Addiere dann die Diagonalen.`),
        byMul(mulOneExplain(a, b), latticeExplain(a, b)),
        mulOneWorkedV(a, b)),
        keyInstruction: byMul(level === 1 ? "Multipliziere schriftlich. Die Merkzahlen (Überträge) stehen schon als Hilfe da." : "Multipliziere schriftlich.",
          `Multipliziere mit der Gittermethode.${level === 1 && latticeCarry ? " Die Überträge in den Diagonalen stehen schon als Hilfe da." : ""}`),
        // Stufe 1 geführt: Der Tipp zeigt, wo die Merkzahlen stehen (früher fest im Rechenschema)
        // (beim Gitter: das leere Gitter mit den Überträgen in den Diagonalen, nur wenn es welche gibt)
        ...(level === 1 ? (isGitter() ? (latticeCarry ? { hintShow: [latticeCarryHint(a, b)] } : {}) : { hintShow: [mulSchema(a, b, { parts: "none", result: "show", carry: "show", resultCells: [] })] }) : {}),
        hintRetry: info.part[0] >= 10
          ? `Beginne bei den Einern: ${b} · ${dAt(a, 0)} = ${info.part[0]}. Davon kommt die Einerziffer ins Ergebnis, die Zehnerziffer nimmst du mit.`
          : `Beginne bei den Einern: ${b} · ${dAt(a, 0)}. Das Ergebnis ist einstellig, es kommt direkt in die Einerstelle.` }],
    };
  }
  return schriftlMultEinstellig(1, rng);
}

// schriftl-mult-mehrstellig --------------------------------------------------------

function schriftlMultMehrstellig(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (level < 3) {
      const a = plainNumber(rng, level === 1 ? 2 : 3);
      const b = plainNumber(rng, 2);
      if (digitsOf(b).some((d) => d < 2)) continue;
      // Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P4): Stufe 1 geführt (Teilprodukte bzw. Kästchen geprüft), ab Stufe 2 zählt nur das Ergebnis
      return {
        steps: [{ ...step(byMul(
          level === 1 ? "Multipliziere schriftlich: erst die Teilprodukte, dann das Ergebnis. Tippe auf eine Ziffer des zweiten Faktors, dann erscheint die Zeile für ihr Teilprodukt."
            : "Multipliziere schriftlich. Nur das Ergebnis zählt. Teilprodukte, Merkzahlen und Überträge kannst du als Notizen aufschreiben: Tippe auf eine Ziffer des zweiten Faktors, dann erscheint die Zeile dafür.",
          level === 1 ? "Multipliziere mit der Gittermethode. Fülle erst die Kästchen aus, dann die Ziffern am Rand. Die Überträge kannst du in die kleinen Felder neben dem Rand schreiben."
            : "Multipliziere mit der Gittermethode. Kästchen und Überträge sind Notizen – geprüft werden die Ziffern am Rand."),
          [mulBuildV(a, b, { guided: level === 1 }, { parts: "gap", result: "gap", why: true })],
          byMul(mulPartHint(a, b), mulPartHintG(a, b)),
          byMul(mulPartsExplain(a, b), latticeExplain(a, b)),
          mulPartsWorkedV(a, b)),
          keyInstruction: byMul("Multipliziere schriftlich. Trage erst die Teilprodukte ein, dann das Ergebnis.", "Multipliziere mit der Gittermethode. Fülle erst die Kästchen aus, dann die Ziffern am Rand."),
          hintRetry: `Beginne mit der Einerziffer von ${fmt(b)}: ${fmt(a)} · ${dAt(b, 0)} = ${fmt(a * dAt(b, 0))}. Diese Zeile endet unter der Einerziffer von ${fmt(b)}.` }],
      };
    }
    const a = plainNumber(rng, 3);
    const b = plainNumber(rng, 4);
    if (digitsOf(a).some((d) => d < 2) || digitsOf(b).includes(0)) continue;
    const [long, short] = [b, a];
    const gitter = isGitter();
    return {
      steps: [
        step(gitter ? "Im Gitter bekommt jede Ziffer des zweiten Faktors eine Zeile. Welche Reihenfolge der Faktoren ergibt weniger Zeilen?" : "Welche Reihenfolge der Faktoren macht die Rechnung kürzer?",
          [optMistakes(((): Content => {
            // richtige Reihenfolge nicht immer an derselben Stelle
            const options = shuffle(rng, [`${fmt(short)} · ${fmt(long)}`, `${fmt(long)} · ${fmt(short)}`]);
            return { t: "choice", options, answer: [options.indexOf(`${fmt(long)} · ${fmt(short)}`)] };
          })(), () => (gitter ? {
            kind: "gm.zeilen-mehr", message: "So hat das Gitter mehr Zeilen.",
            why: `Jede Ziffer des zweiten Faktors bekommt im Gitter eine Zeile. Zähle die Ziffern: ${fmt(long)} hat ${lenOf(long)} Ziffern, ${fmt(short)} hat ${lenOf(short)}. Die Zahl mit weniger Ziffern gehört deshalb nach hinten – das Ergebnis bleibt gleich.`,
          } : {
            kind: "sw.teilprodukte-mehr", message: "So brauchst du mehr Teilprodukte.",
            why: `Für jede Ziffer des zweiten Faktors rechnest du ein Teilprodukt aus. Zähle die Ziffern: ${fmt(long)} hat ${lenOf(long)} Ziffern, ${fmt(short)} hat ${lenOf(short)}. Die Zahl mit weniger Ziffern gehört deshalb nach hinten – das Ergebnis bleibt gleich.`,
          }))],
          `Zähle die Ziffern von ${fmt(long)} und ${fmt(short)}. Bei welcher Zahl entstehen ${gitter ? "weniger Zeilen" : "weniger Teilprodukte"}?`,
          gitter ? `${fmt(long)} · ${fmt(short)}: nur ${lenOf(short)} Zeilen statt ${lenOf(long)}. Das Produkt ist gleich (Kommutativgesetz).`
            : `${fmt(long)} · ${fmt(short)}: nur ${lenOf(short)} Teilprodukte statt ${lenOf(long)}. Das Produkt ist gleich (Kommutativgesetz).`,
          gitter
            ? [wl("Der erste Faktor steht über dem Gitter, der zweite rechts daneben. Für jede Ziffer des zweiten Faktors bekommt das Gitter eine Zeile."),
              wl(`${fmt(short)} · ${fmt(long)} braucht ${lenOf(long)} Zeilen, ${fmt(long)} · ${fmt(short)} nur ${lenOf(short)}.`),
              wl(`Das Ergebnis ist bei beiden gleich (Kommutativgesetz). Weniger Zeilen hat also **${fmt(long)} · ${fmt(short)}**.`)]
            : [wl("Für jede Ziffer des zweiten Faktors entsteht ein Teilprodukt."),
              wl(`${fmt(short)} · ${fmt(long)} braucht ${lenOf(long)} Teilprodukte, ${fmt(long)} · ${fmt(short)} nur ${lenOf(short)}.`),
              wl(`Das Ergebnis ist bei beiden gleich (Kommutativgesetz). Kürzer ist also **${fmt(long)} · ${fmt(short)}**.`)]),
        { ...step(gitter ? `Multipliziere mit der Gittermethode: ${fmt(long)} · ${fmt(short)}.` : `Multipliziere schriftlich: ${fmt(long)} · ${fmt(short)}.`,
          [mulBuildV(long, short, { guided: false }, { parts: "none", result: "gap", why: true })],
          gitter ? "Die Kästchen sind Notizfelder: Fülle sie aus und addiere die Diagonalen. Geprüft werden die Ziffern am Rand." : `Beginne mit der Einerziffer von ${fmt(short)}: Wie lautet das Teilprodukt ${fmt(long)} · ${dAt(short, 0)}?` ,
          byMul(mulPartsExplain(long, short), latticeExplain(long, short)),
          mulPartsWorkedV(long, short)),
          hintRetry: gitter
            ? `Fülle zuerst die Kästchen: jede Ziffer von ${fmt(long)} mal jede Ziffer von ${fmt(short)}. Jedes Kästchen hat Zehner oben links und Einer unten rechts.`
            : `Beginne mit der Einerziffer von ${fmt(short)}: ${fmt(long)} · ${dAt(short, 0)} = ${fmt(long * dAt(short, 0))}. Diese Zeile endet unter der Einerziffer von ${fmt(short)}.` },
      ],
    };
  }
  return schriftlMultMehrstellig(1, rng);
}

// schriftl-mult-nullen --------------------------------------------------------

function schriftlMultNullen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    // freie Kette: Das Kind schreibt seinen Weg selbst (Endnullen abspalten, Kern rechnen, Nullen anhängen). Stufe 1 und 2: mindestens eine Zwischenzeile.
    for (let attempt = 0; attempt < 100; attempt++) {
      const a0 = plainNumber(rng, pick(rng, level === 1 ? [2, 3, 3] : [2, 2]));
      const b0 = level === 1 ? randInt(rng, 2, 9) : plainNumber(rng, pick(rng, [1, 2]));
      const za = level === 1 ? 0 : randInt(rng, 1, 2);
      const zb = randInt(rng, 1, level === 1 ? 3 : 2);
      const a = a0 * 10 ** za;
      const b = b0 * 10 ** zb;
      const core = a0 * b0;
      const product = a * b;
      if (product >= 100_000_000) continue;
      const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
      const [cx, cy] = x === a ? [a0, b0] : [b0, a0];
      const [zx, zy] = x === a ? [za, zb] : [zb, za];
      const zs = za + zb;
      const nullen = (n: number) => (n === 1 ? "eine Null" : `${n} Nullen`);
      const coreWorked = isGitter() ? latticeWorked(cx, cy, { intro: `Lass die Nullen am Ende weg und rechne ${fmt(cx)} · ${fmt(cy)} mit der Gittermethode. ${LATTICE_INTRO}` })
        : lenOf(cy) === 1 ? mulOneWorked(cx, cy, { intro: `Lass die Nullen am Ende weg und rechne ${fmt(cx)} · ${fmt(cy)}.` })
        : lenOf(cx) === 1 ? mulOneWorked(cy, cx, { intro: `Lass die Nullen am Ende weg und rechne ${fmt(cx)} · ${fmt(cy)}. Tausche die Faktoren, das Ergebnis bleibt gleich. Rechne also ${fmt(cy)} · ${fmt(cx)}.` })
          : mulPartsWorked(cx, cy, { intro: `Lass die Nullen am Ende weg und rechne ${fmt(cx)} · ${fmt(cy)} schriftlich.` });
      const task = `${x} · ${y}`;
      const tex = `$${plainToTex(task)}$`;
      const instruction = level === 1
        ? `Rechne ${tex}. Die Nullen am Ende kannst du erst einmal weglassen. Zwischenschritte schreibst du jeweils in eine neue Zeile.`
        : `Rechne ${tex}. Schreibe deinen Rechenweg Zeile für Zeile auf.`;
      return {
        steps: [freeChain(instruction, task, [`${cx} · ${cy} · ${10 ** zs}`, `${core} · ${10 ** zs}`, `${product}`], 0,
          `Was fällt an ${fmt(x)} und ${fmt(y)} auf? Wie viele Nullen stehen am Ende?`,
          `Ein möglicher erster Schritt ist die Zeile ${cx} · ${cy} · ${10 ** zs}. Die Nullen stehen dann in einem eigenen Faktor.`,
          [...coreWorked,
            wl(`${fmt(x)} hat ${zx ? nullen(zx) : "keine Null"} am Ende, ${fmt(y)} hat ${zy ? nullen(zy) : "keine Null"}. Das macht zusammen ${nullen(zs)}.`),
            wl(`Hänge ${zs === 1 ? "sie" : "alle"} an ${fmt(core)} an. Dann ist ${fmt(x)} · ${fmt(y)} = **${fmt(product)}**. ${WAY_OK}`)])],
      };
    }
  }
  // Stufe 3: Nullen innerhalb eines Faktors
  for (let attempt = 0; attempt < 200; attempt++) {
    let a: number;
    let b: number;
    if (rng() < 0.5) {
      a = plainNumber(rng, 3);
      b = randInt(rng, 1, 9) * 100 + randInt(rng, 1, 9);
      if (rng() < 0.3) b = randInt(rng, 1, 9) * 1000 + randInt(rng, 1, 9) * 10;
    } else {
      a = pick(rng, [1001, 2003, 5030, 3004, 7002, 4050, 6008, 1020, 2305, 4006, 8010, 3070]);
      b = plainNumber(rng, 2);
    }
    if (digitsOf(b).filter((d) => d !== 0).length < 2) continue;
    const zeroRows = digitsOf(b).filter((d) => d === 0).length;
    const tail = trailingZeros(b);
    const zeroNote = zeroRows
      ? ` Die Zeile${zeroRows > 1 ? "n" : ""} für die 0 entf${zeroRows > 1 ? "allen" : "ällt"}${tail ? `, die 0 am Ende von ${fmt(b)} steht auch am Ende des Ergebnisses` : ""}.`
      : ` Die 0 in ${fmt(a)} ergibt in jedem Teilprodukt eine Stelle mit 0 (plus Übertrag).`;
    if (isGitter()) {
      // Gitter: Kästchen und Überträge sind Notizen (0 | 0 unter oder neben einer 0); geprüft wird der Rand
      return {
        steps: [step("Multipliziere mit der Gittermethode. Achte auf die Nullen.",
          [mulBuildV(a, b, { guided: false }, { parts: "gap", result: "gap", why: true })],
          `Nimm ${fmt(a)} mit jeder Ziffer von ${fmt(b)} mal, auch mit der 0. Jedes Kästchen mit einer 0 bekommt 0 | 0.`,
          `${latticeExplain(a, b)}. Die Kästchen mit einer 0 bekommen 0 | 0.`,
          latticeWorked(a, b, { intro: `Schreibe ${fmt(a)} über das Gitter und ${fmt(b)} rechts daneben – auch jede 0 bekommt eine eigene Spalte bzw. Zeile. ${LATTICE_INTRO} Kästchen mit einer 0 bekommen 0 | 0.` }))],
      };
    }
    return {
      steps: [{ ...step("Multipliziere schriftlich. Achte auf die Nullen.",
        [mulBuildV(a, b, { guided: false }, { parts: "gap", result: "gap", why: true })],
        `Rechne ${fmt(a)} · ${fmt(b)} Stelle für Stelle. Was ergibt eine Stelle mit 0, und wo endet die nächste Zeile?`,
        mulPartsExplain(a, b) + "." + zeroNote,
        mulPartsWorked(a, b, { intro: `Du nimmst ${fmt(a)} nacheinander mit jeder Ziffer von ${fmt(b)} mal. Jedes Teilprodukt endet unter seiner Ziffer. ${zeroRows ? "Für eine 0 im zweiten Faktor entfällt die Zeile." : `Die 0 in ${fmt(a)} gibt mal jede Ziffer wieder 0 – dazu kommt nur der Übertrag.`}` })),
        hintRetry: dAt(b, 0) === 0
          ? `Die Zeile für die 0 in ${fmt(b)} entfällt. Beginne mit der Zehnerziffer: ${fmt(a)} · ${dAt(b, 1)} = ${fmt(a * dAt(b, 1))}.`
          : `Beginne bei den Einern: ${fmt(a)} · ${dAt(b, 0)} = ${fmt(a * dAt(b, 0))}. Diese Zeile endet unter der Einerziffer von ${fmt(b)}.` }],
    };
  }
  return schriftlMultNullen(1, rng);
}

// schriftl-mult-ableiten --------------------------------------------------------

function schriftlMultAbleiten(level: Level, rng: Rng): Draft {
  const a = plainNumber(rng, 2);
  const b = plainNumber(rng, pick(rng, [2, 3]));
  const p = a * b;
  const known = text(`Es gilt: ${fmt(a)} · ${fmt(b)} = ${fmt(p)}`);
  if (level === 1) {
    const f = pick(rng, [10, 100, 1000]);
    const onA = rng() < 0.5;
    const [x, y] = onA ? [a * f, b] : [a, b * f];
    const changed = onA ? a : b;
    const zeros = lenOf(f) - 1;
    return {
      intro: [known],
      steps: [
        step("Wie hat sich der Faktor verändert?", [text(`${fmt(changed * f)} = ${fmt(changed)} · `, selW(["10", "100", "1000"], [10, 100, 1000].indexOf(f), () => ({
          kind: "mul.nullen", message: "Zähle die angehängten Nullen noch einmal.",
          why: `Vergleiche ${fmt(changed * f)} mit ${fmt(changed)}: Wie viele Nullen wurden hinten angehängt? Jede angehängte Null bedeutet einmal „mal 10“ – eine Null: mal 10, zwei Nullen: mal 100, drei Nullen: mal 1000.`,
        })))],
          `Zähle bei ${fmt(changed * f)} die Nullen am Ende. Wie oft wurde ${fmt(changed)} damit malgenommen?`,
          `${fmt(changed * f)} ist das ${fmt(f)}-Fache von ${fmt(changed)}.`,
          [wl(`${fmt(changed * f)} ist ${fmt(changed)} mit ${zeros === 1 ? "einer angehängten Null" : `${zeros} angehängten Nullen`}.`),
            wl(`Jede Null bedeutet „mal 10“. Also: ${fmt(changed * f)} = ${fmt(changed)} · **${fmt(f)}**.`)]),
        { ...step("Berechne ohne neue Rechnung.", [text(`${fmt(x)} · ${fmt(y)} = `, num(p * f, { mistakes: [
          mw(p, "Ein Faktor ist größer geworden – dann wird auch das Produkt größer.", `Der Faktor ${fmt(changed)} ist jetzt ${fmt(f)}-mal so groß. Dann ist auch das Produkt ${fmt(f)}-mal so groß wie ${fmt(p)}.`, "abl.groesser"),
          mw(p * f * 10, "Da ist eine Null zu viel.", `Nur ein Faktor hat ${zeros === 1 ? "eine Null" : `${zeros} Nullen`} bekommen. Genau so viele Nullen kommen an das bekannte Produkt – nicht mehr.`, "mul.nullen"),
          ...(f > 10 ? [mw(p * f / 10, "Da fehlt eine Null.", `Der Faktor ist ${fmt(f)}-mal so groß – hänge an das bekannte Produkt ${zeros} Nullen an.`, "mul.nullen")] : []),
          mw(p + f, "Malnehmen, nicht addieren.", `Wird ein Faktor ${fmt(f)}-mal so groß, wird das Produkt auch ${fmt(f)}-mal so groß. Du musst ${fmt(p)} also mit ${fmt(f)} malnehmen, nicht ${fmt(f)} addieren.`, "op.mal-plus")] }))],
          `Vergleiche ${fmt(onA ? x : y)} mit ${fmt(changed)}: Wie oft so groß ist der Faktor? Was heißt das für ${fmt(p)}?`,
          `${fmt(p)} · ${fmt(f)} = ${fmt(p * f)}`,
          [wl(`Ein Faktor ist ${fmt(f)}-mal so groß, der andere bleibt gleich. Dann ist auch das Produkt ${fmt(f)}-mal so groß.`),
            wl(`${fmt(p)} · ${fmt(f)} = **${fmt(p * f)}** – du hängst ${zeros === 1 ? "eine Null" : `${zeros} Nullen`} an.`)]),
          hintRetry: `Der Faktor ${fmt(changed)} wurde ${fmt(f)}-mal so groß. Also wird auch das Produkt ${fmt(p)} auf das ${fmt(f)}-Fache vergrößert.` },
      ],
    };
  }
  const variants = level === 2
    ? [
      { x: a * 10, y: b * 10, value: p * 100, why: "Beide Faktoren sind 10-mal so groß → das Produkt ist 100-mal so groß.", fx: 10, fy: 10, swap: false },
      { x: a * 100, y: b * 10, value: p * 1000, why: "100-mal und 10-mal so groß → das Produkt ist 1000-mal so groß.", fx: 100, fy: 10, swap: false },
      { x: b * 10, y: a, value: p * 10, why: "Vertauscht und ein Faktor 10-mal so groß → das Produkt ist 10-mal so groß.", fx: 10, fy: 1, swap: true },
      { x: b, y: a * 100, value: p * 100, why: "Vertauscht und ein Faktor 100-mal so groß → das Produkt ist 100-mal so groß.", fx: 1, fy: 100, swap: true },
    ]
    : [
      { x: a * 2, y: b * 10, value: p * 20, why: "Ein Faktor verdoppelt, der andere 10-mal so groß → das Produkt ist 20-mal so groß.", fx: 2, fy: 10, swap: false },
      { x: a * 20, y: b, value: p * 20, why: "20 · … = 2 · 10 · … → das Produkt ist 20-mal so groß.", fx: 20, fy: 1, swap: false },
      { x: a * 2, y: b * 100, value: p * 200, why: "Verdoppelt und 100-mal so groß → das Produkt ist 200-mal so groß.", fx: 2, fy: 100, swap: false },
      { x: b * 2, y: a * 10, value: p * 20, why: "Vertauscht, verdoppelt und 10-mal so groß → das Produkt ist 20-mal so groß.", fx: 2, fy: 10, swap: true },
      ...(b % 2 === 0 ? [{ x: a * 2, y: b / 2, value: p, why: "Ein Faktor verdoppelt, der andere halbiert → das Produkt bleibt gleich.", fx: 2, fy: 0.5, swap: false }] : []),
      ...(a % 2 === 0 ? [{ x: (a / 2) * 10, y: b * 2, value: p * 10, why: "Halbiert und 10-mal, der andere verdoppelt → das Produkt ist 10-mal so groß.", fx: 5, fy: 2, swap: false }] : []),
    ];
  const v = pick(rng, variants);
  const [ox, oy] = v.swap ? [b, a] : [a, b];
  const fText = (f: number) => (f === 0.5 ? "halb so groß" : f === 1 ? "gleich geblieben" : `${fmt(f)}-mal so groß`);
  const cmp = (n: number, f: number, o: number) => (f === 1 ? `${fmt(n)} ist gleich geblieben` : `${fmt(n)} ist ${fText(f)} wie ${fmt(o)}`);
  const factorWhy = `Vergleiche jeden Faktor mit der bekannten Aufgabe: ${cmp(v.x, v.fx, ox)}, ${cmp(v.y, v.fy, oy)}. Das Produkt verändert sich um beide Veränderungen – sie werden miteinander malgenommen.`;
  const recompute = mulWhole(Math.max(v.x, v.y), Math.min(v.x, v.y)).map((m) => ({ ...m, why: `${m.why} Einfacher ist es ohne neue Rechnung: Nutze die bekannte Aufgabe ${fmt(a)} · ${fmt(b)}${v.value === p ? "" : ` = ${fmt(p)}`}.` }));
  return {
    intro: [known],
    steps: [{ ...step("Berechne ohne neue Rechnung.", [text(`${fmt(v.x)} · ${fmt(v.y)} = `, rowsIn(num(v.value, { mistakes: [
      mw(p, "Vergleiche die Faktoren mit der bekannten Aufgabe. Was hat sich verändert?", factorWhy, "abl.veraenderung"),
      ...(level === 3 ? [mw(v.value / 2, "Hast du das Verdoppeln vergessen?", factorWhy, "abl.verdoppeln"), mw(v.value * 2, "Einmal verdoppeln reicht.", factorWhy, "abl.verdoppeln")] : []),
      ...(v.fx !== 1 && v.fy !== 1 ? [
        mw(p * v.fx, `Du hast nur beachtet, wie sich ${fmt(v.x)} verändert hat.`, factorWhy, "abl.veraenderung"),
        mw(p * v.fy, `Du hast nur beachtet, wie sich ${fmt(v.y)} verändert hat.`, factorWhy, "abl.veraenderung"),
        ...(v.fy === 0.5 ? [] : [mw(p * (v.fx + v.fy), "Die Veränderungen werden malgenommen, nicht addiert.", `${factorWhy} Aus „${fText(v.fx)}“ und „${fText(v.fy)}“ wird deshalb nicht ${fmt(v.fx + v.fy)}-mal so groß.`, "op.mal-plus")]),
      ] : []),
      ...(v.fy === 0.5 ? [] : [mw(p * 10 * (v.fx * v.fy), "Da ist eine Null zu viel.", factorWhy, "mul.nullen"), mw(p * v.fx * v.fy / 10, "Da fehlt eine Null.", factorWhy, "mul.nullen"),
        mw(p + v.fx * v.fy, "Malnehmen, nicht addieren.", `Das Produkt wird mehrfach so groß – du musst das bekannte Produkt ${fmt(p)} also malnehmen, nicht etwas dazuzählen. ${factorWhy}`, "op.mal-plus")]),
      ...(v.fy === 0.5 ? [mw(p * 4, "Ein Faktor wurde halbiert, nicht verdoppelt.", factorWhy, "abl.halbieren")] : []),
      ...recompute] }), 3))],
      `Vergleiche ${fmt(v.x)} mit ${fmt(ox)} und ${fmt(v.y)} mit ${fmt(oy)}. Wie oft so groß ist jeder Faktor?`,
      `${v.why} ${fmt(p)} → ${fmt(v.value)}`,
      [wl(`Vergleiche mit ${fmt(a)} · ${fmt(b)} = ${fmt(p)}${v.swap ? " – die Reihenfolge der Faktoren ist egal (Kommutativgesetz)" : ""}.`),
        wl(`${cmp(v.x, v.fx, ox)}, ${cmp(v.y, v.fy, oy)}.`),
        wl(v.fy === 0.5
          ? "Ein Faktor wird verdoppelt, der andere halbiert – das gleicht sich genau aus. Das Produkt bleibt gleich."
          : `Das Produkt wird ${v.fx === 1 || v.fy === 1 ? "ebenfalls" : `${fmt(v.fx)} · ${fmt(v.fy)} =`} ${fmt(v.fx * v.fy)}-mal so groß.`),
        wl(`${fmt(v.x)} · ${fmt(v.y)} = **${fmt(v.value)}**`)]),
      hintRetry: `Der erste Faktor ist ${fText(v.fx)} wie ${fmt(ox)}. Prüfe den zweiten Faktor genauso mit ${fmt(oy)}.` }],
  };
}

// schriftl-mult-fehler --------------------------------------------------------

// --- Fehler finden mit der Gittermethode (Fehlerart zufällig wie im Standardverfahren, dann aufs Gitter abgebildet) ---

/** Beschreibung eines Fehlers im Gitter und die Lösungsweg-Zeile dazu */
function latticeSlipText(L: LatticeInfo, slip: LatticeSlip, kid: { boxes: readonly { tens: number; ones: number }[][] }): string {
  if (slip.kind === "carry") return `Bei den ${placeDat(slip.k)}: ${diagText(L, slip.k)} – der Übertrag ${L.carryIn[slip.k]} wurde vergessen.`;
  if (slip.kind === "addend") return `Bei den ${placeDat(slip.k)}: ${diagText(L, slip.k)} – die ${slip.addend.value} aus dem ${latticeBoxName(L, slip.addend.i, slip.addend.j)} wurde nicht mitgezählt.`;
  const right = L.boxes[slip.i][slip.j];
  const shown = kid.boxes[slip.i][slip.j];
  const p = L.ad[slip.j] * L.bd[slip.i];
  return `Im ${latticeBoxName(L, slip.i, slip.j)} steht ${shown.tens} | ${shown.ones}. Richtig ist ${L.ad[slip.j]} · ${L.bd[slip.i]} = ${p}, also ${right.tens} | ${right.ones}${slip.kind === "swap" ? " – Zehner und Einer sind vertauscht" : " – dort wurde falsch gerechnet"}.`;
}

/** Schritt „Rechne richtig“ im Gitter: falsches Kästchen und falsche Ziffern am Rand als Lücken */
function latticeRedo(a: number, b: number, slip: LatticeSlip, wrong: number, copied: (w: number) => Mistake) {
  const holes = slip.kind === "box" || slip.kind === "swap" ? new Set([boxKey(slip.i, slip.j, "tens"), boxKey(slip.i, slip.j, "ones")]) : null;
  return step("Rechne richtig.", [latticeSchema(a, b, { cells: holes ? { holes } : "show", result: { holes: wrongPlaces(wrong, a * b) }, wrongs: [copied(wrong)] })],
    mulPartHintG(a, b), latticeExplain(a, b), latticeWorked(a, b));
}

/** Stufe 1: einstelliger Faktor – erste falsche Stelle von rechts (dieselbe Stelle wie im Standardverfahren) */
function fehlerL1Gitter(name: string, a: number, b: number, slip: boolean, forgot: number, wrong: number, copied: (w: number) => Mistake): Draft {
  const L = latticeInfo(a, b);
  const j0 = L.n - 1 - forgot; // Kästchen, dessen Einer in der Diagonale forgot liegt
  let slipL: LatticeSlip;
  if (slip) slipL = slipBox(L, 0, j0, (wrong - a * b) / 10 ** forgot);
  else if (L.carryIn[forgot] > 0) slipL = { kind: "carry", k: forgot };
  else {
    const addend = forgettableAddend(L, forgot);
    slipL = addend ? { kind: "addend", k: forgot, addend } : slipBox(L, 0, j0, 1);
  }
  const kid = latticeKid(L, slipL);
  const wrongG = kid.value;
  const width = lenOf(a * b);
  const kidD = (i: number) => dAt(wrongG, i);
  const reason = latticeSlipText(L, slipL, kid);
  const checkLines = packLines(Array.from({ length: width }, (_, i) => `**${PLACE[i]}:** ${diagText(L, i)}${L.total[i] >= 10 ? `, also Ziffer ${L.total[i] % 10}` : ""}. Bei ${name} steht ${kidD(i)} – ${kidD(i) === dAt(a * b, i) ? "passt" : "**falsch**"}.`), 4).map((t) => wl(t));
  return {
    intro: [text(`${name} hat ${fmt(a)} · ${b} mit der Gittermethode gerechnet:`), latticeSchema(a, b, { cells: "show", kidBoxes: kid.boxes, result: { wrong: wrongG } })],
    steps: [
      step("An welcher Stelle steckt der erste Fehler (von rechts)?", [text("Fehler bei den ", selW(Array.from({ length: width }, (_, i) => placeDat(i)), forgot, (_, i) => (kidD(i) === dAt(a * b, i)
        ? { kind: "wo.spalte-richtig", message: `Bei den ${placeDat(i)} stimmt die Ziffer.`, why: `Rechne diese Diagonale selbst nach: ${diagText(L, i)}. Genau diese Ziffer steht auch bei ${name}. Prüfe die Diagonalen der Reihe nach von rechts.` }
        : { kind: "wo.weitere-spalte", message: "Dort ist auch etwas falsch – aber ist das der erste Fehler von rechts?", why: "Ein Fehler kann über den Übertrag auch die Diagonalen links davon verändern. Gesucht ist die erste falsche Stelle, wenn du von rechts nach links nachrechnest." })))],
        `Rechne ${fmt(a)} · ${b} von rechts nach und addiere die Diagonalen mit Übertrag. Welche Ziffer weicht zuerst ab?`,
        reason,
        [wl(`Rechne selbst: erst jedes Kästchen, dann jede Diagonale von rechts. Vergleiche jede Ziffer am Rand mit der von ${name}.`), ...checkLines,
          wl(`Der erste Fehler steckt **bei den ${placeDat(forgot)}**. ${reason}`)]),
      latticeRedo(a, b, slipL, wrongG, copied),
    ],
  };
}

/** Stufe 2: Fehlerart im Gitter zur Fehlerart des Standardverfahrens (align → vertauscht, sum → Ziffer vergessen, carry → Übertrag) */
function fehlerL2Gitter(rng: Rng, name: string, a: number, b: number, variant: "align" | "carry" | "sum", copied: (w: number) => Mistake): Draft {
  const L = latticeInfo(a, b);
  const swap = (): LatticeSlip => {
    for (let i = 0; i < L.m; i++) for (let j = 0; j < L.n; j++) if (L.boxes[i][j].tens !== L.boxes[i][j].ones) return swapBox(L, i, j);
    return swapBox(L, 0, 0);
  };
  const carry = (): LatticeSlip | null => { const k = L.carryIn.findIndex((c) => c > 0); return k > 0 && k < L.K ? { kind: "carry", k } : null; };
  const addend = (): LatticeSlip | null => {
    for (let k = 0; k < L.K; k++) if (L.addends[k].filter((ad) => ad.value > 0).length >= 2) { const ad = forgettableAddend(L, k); if (ad) return { kind: "addend", k, addend: ad }; }
    return null;
  };
  const slip = variant === "align" ? swap() : variant === "sum" ? addend() ?? swap() : carry() ?? addend() ?? swap();
  const kid = latticeKid(L, slip);
  const OPTS = {
    carry: { text: "In einer Diagonale wurde ein Übertrag vergessen.", kind: "wo.fehlerart-bestimmen", message: "Prüfe jede Diagonale mit ihrem Übertrag.", why: `Rechne die Diagonalen von rechts selbst nach und vergleiche mit den Ziffern von ${name} am Rand. Stimmt jeder Übertrag, liegt der Fehler woanders.` },
    addend: { text: "In einer Diagonale wurde eine Ziffer nicht mitgezählt.", kind: "wo.fehlerart-bestimmen", message: "Addiere jede Diagonale so, wie sie dasteht.", why: `Addiere die Ziffern jeder Diagonale genau so, wie sie bei ${name} in den Kästchen stehen. Stimmt jede Summe, liegt der Fehler woanders.` },
    swap: { text: "In einem Kästchen sind Zehner und Einer vertauscht.", kind: "wo.fehlerart-bestimmen", message: "Prüfe die Kästchen.", why: `Rechne jedes Kästchen selbst nach: Zehner oben links, Einer unten rechts. Stimmen alle Kästchen von ${name}, liegt der Fehler woanders.` },
  } as const;
  const own = slip.kind === "box" ? "swap" : slip.kind;
  const right = OPTS[own].text;
  const reason = latticeSlipText(L, slip, kid);
  return {
    intro: [text(`${name} hat ${fmt(a)} · ${b} mit der Gittermethode gerechnet:`), latticeSchema(a, b, { cells: "show", kidBoxes: kid.boxes, result: { wrong: kid.value } })],
    steps: [
      step(`Was hat ${name} falsch gemacht?`,
        [mixedChoice(rng, right, (["carry", "addend", "swap"] as const).filter((x) => x !== own).map((x) => OPTS[x]))],
        "Mache einen Überschlag. Prüfe dann: Stimmen die Kästchen? Stimmt jede Diagonale – mit Übertrag?",
        reason,
        [wl(`Rechne das Gitter selbst: erst jedes Kästchen, dann jede Diagonale von rechts – und vergleiche mit der Rechnung von ${name}.`),
          wl(reason),
          wl(`Der Fehler: **${right}**`)]),
      latticeRedo(a, b, slip, kid.value, copied),
    ],
  };
}

function schriftlMultFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const copied =(wrong: number) => mw(wrong, "Das ist das falsche Ergebnis von oben.", `In der Rechnung von ${name} steckt ein Fehler. Rechne selbst Stelle für Stelle und vergleiche nicht mit dem Ergebnis von oben.`, "sw.ergebnis-oben");
  for (let attempt = 0; attempt < 300; attempt++) {
    if (level === 1) {
      const a = plainNumber(rng, pick(rng, [3, 4]));
      const b = randInt(rng, 3, 9);
      const info = mulOneInfo(a, b);
      const cols = Array.from({ length: lenOf(a) }, (_, i) => i).filter((i) => info.carryIn[i] > 0);
      // etwa jede dritte Aufgabe: eine Ziffer wurde falsch gerechnet (Einmaleins), auch in der Einerstelle
      const slip = chance(rng, 0.35);
      if (!slip && !cols.length) continue;
      const forgot = slip ? pick(rng, Array.from({ length: lenOf(a) }, (_, i) => i)) : pick(rng, cols);
      const wrong = slip ? a * b + pick(rng, [1, -1, 2, -2]) * 10 ** forgot : kidMulOne(a, b, forgot);
      if (wrong === a * b || lenOf(wrong) > lenOf(a) + 1 || wrong <= 0 || lenOf(wrong) !== lenOf(a * b)) continue;
      if (isGitter()) return fehlerL1Gitter(name, a, b, slip, forgot, wrong, copied);
      const width = lenOf(a * b);
      const wrongCols = Array.from({ length: width }, (_, i) => i).filter((i) => dAt(wrong, i) !== dAt(a * b, i));
      const kidD = (i: number) => dAt(wrong, i);
      const posText = (i: number) => (i < lenOf(a) ? `${b} · ${dAt(a, i)}${info.carryIn[i] ? ` + Übertrag ${info.carryIn[i]}` : ""} = ${info.part[i]}` : `nur der Übertrag ${info.carryIn[i]}`);
      const checkLines = packLines(Array.from({ length: width }, (_, i) => `**${PLACE[i]}:** ${posText(i)}${i < lenOf(a) - 1 && info.part[i] >= 10 ? `, also Ziffer ${info.part[i] % 10}` : ""}. Bei ${name} steht ${kidD(i)} – ${kidD(i) === dAt(a * b, i) ? "passt" : "**falsch**"}.`), 4).map((t) => wl(t));
      return {
        intro: [text(`${name} hat ${fmt(a)} · ${b} schriftlich gerechnet:`), mulSchema(a, b, { parts: "none", result: { wrong } })],
        steps: [
          step("An welcher Stelle steckt der erste Fehler (von rechts)?", [text("Fehler bei den ", selW(Array.from({ length: width }, (_, i) => placeDat(i)), forgot, (_, i) => (kidD(i) === dAt(a * b, i)
            ? { kind: "wo.spalte-richtig", message: `Bei den ${placeDat(i)} stimmt die Ziffer.`, why: `Rechne diese Stelle selbst nach: ${posText(i)}. Genau diese Ziffer steht auch bei ${name}. Prüfe die Stellen der Reihe nach von rechts.` }
            : { kind: "wo.weitere-spalte", message: "Dort ist auch etwas falsch – aber ist das der erste Fehler von rechts?", why: `Ein vergessener Übertrag kann auch die Stellen links davon verändern. Gesucht ist die erste falsche Stelle, wenn du von rechts nach links nachrechnest.` })))],
            `Rechne ${fmt(a)} · ${b} von rechts Stelle für Stelle nach. Welche Ziffer weicht bei ${name} zuerst ab?`,
            slip ? `Bei den ${placeDat(forgot)}: ${b} · ${dAt(a, forgot)}${info.carryIn[forgot] ? ` + Übertrag ${info.carryIn[forgot]}` : ""} = ${info.part[forgot]} – die Ziffer wurde falsch gerechnet.`
              : `Bei den ${placeDat(forgot)}: ${b} · ${dAt(a, forgot)} + ${info.carryIn[forgot]} = ${info.part[forgot]} – der Übertrag ${info.carryIn[forgot]} wurde vergessen.`,
            [wl(`Rechne selbst Stelle für Stelle von rechts und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
              wl(`Der erste Fehler steckt **bei den ${placeDat(forgot)}**: ${slip ? "Dort wurde falsch gerechnet." : `Dort wurde der Übertrag ${info.carryIn[forgot]} vergessen.`}`)]),
          { ...step("Rechne richtig.", [mulSchema(a, b, { parts: "none", result: "show", resultCells: mulHybridResult(a, b, wrongCols, [copied(wrong)]) })],
            `Rechne ${fmt(a)} · ${b} neu und addiere an jeder Stelle den Übertrag von rechts.`,
            mulOneExplain(a, b),
            mulOneWorked(a, b)),
            hintRetry: info.part[0] >= 10
              ? `Beginne bei den Einern: ${b} · ${dAt(a, 0)} = ${info.part[0]}. Davon kommt die Einerziffer ins Ergebnis, die Zehnerziffer nimmst du mit.`
              : `Beginne bei den Einern: ${b} · ${dAt(a, 0)}. Das Ergebnis ist einstellig, es kommt direkt in die Einerstelle.` },
        ],
      };
    }
    if (level === 2) {
      const a = plainNumber(rng, 3);
      const b = plainNumber(rng, 2);
      if (digitsOf(b).some((d) => d < 2)) continue;
      const [tens, ones] = digitsOf(b);
      const w = lenOf(a) + 3;
      const variant = pick(rng, ["align", "carry", "sum"] as const);
      if (variant !== "align") {
        const onesInfo = mulOneInfo(a, ones);
        const cols = Array.from({ length: lenOf(a) }, (_, i) => i).filter((i) => onesInfo.carryIn[i] > 0);
        let rowOnes = a * ones;
        let wrongTotal = a * b;
        if (variant === "carry") {
          if (!cols.length) continue;
          rowOnes = kidMulOne(a, ones, pick(rng, cols));
          if (rowOnes === a * ones) continue;
          wrongTotal = a * tens * 10 + rowOnes;
        } else {
          const digitsTotal = digitsOf(a * b).reverse();
          const at = randInt(rng, 0, digitsTotal.length - 2);
          digitsTotal[at] = mod10(digitsTotal[at] + pick(rng, [1, -1, 2]));
          wrongTotal = Number([...digitsTotal].reverse().join(""));
        }
        if (wrongTotal === a * b || lenOf(wrongTotal) !== lenOf(a * b)) continue;
        if (isGitter()) return fehlerL2Gitter(rng, name, a, b, variant, copied);
        const wrongVariant = mulSchema(a, b, { parts: { rows: [{ value: a * tens, end: w - 2 }, { value: rowOnes, end: w - 1 }] }, result: { wrong: wrongTotal } });
        const wrongTotalCols = Array.from({ length: lenOf(a * b) }, (_, i) => i).filter((i) => dAt(wrongTotal, i) !== dAt(a * b, i));
        const right = variant === "carry" ? "Ein Übertrag wurde vergessen." : "Beim Addieren der Teilprodukte wurde falsch gerechnet.";
        return {
          intro: [text(`${name} hat ${fmt(a)} · ${b} schriftlich gerechnet:`), wrongVariant],
          steps: [
            step(`Was hat ${name} falsch gemacht?`,
              [mixedChoice(rng, right, [
                ...(variant === "carry" ? [] : [{ text: "Ein Übertrag wurde vergessen.", kind: "wo.fehlerart-bestimmen", message: "Rechne die Teilprodukte nach – fehlt dort ein Übertrag?", why: `Rechne ${fmt(a)} · ${tens} und ${fmt(a)} · ${ones} selbst aus und vergleiche mit den Zeilen von ${name}. Stimmen sie, liegt der Fehler woanders.` }]),
                ...(variant === "sum" ? [] : [{ text: "Beim Addieren der Teilprodukte wurde falsch gerechnet.", kind: "wo.fehlerart-bestimmen", message: "Addiere die Zeilen so, wie sie dastehen – stimmt die Summe?", why: `Addiere die beiden Zeilen genau so, wie sie bei ${name} untereinanderstehen. Stimmt die Summe, liegt der Fehler woanders.` }]),
                { text: "Das erste Teilprodukt ist nicht richtig eingerückt.", kind: "wo.fehlerart-bestimmen", message: "Prüfe, unter welcher Ziffer jedes Teilprodukt endet.", why: `Jedes Teilprodukt endet unter der Ziffer, mit der du malnimmst. Vergleiche die Zeilen von ${name} mit den Ziffern von ${b}.` },
              ])],
              `Überschlage ${fmt(a)} · ${fmt(b)}. Prüfe dann Teilprodukte, Einrückung und Summe.`,
              variant === "carry" ? `Beim Malnehmen mit ${ones} fehlt ein Übertrag: ${fmt(a)} · ${ones} = ${fmt(a * ones)}.` : `Die Teilprodukte stimmen, aber die Summe ${fmt(wrongTotal)} passt nicht zu ${fmt(a * tens * 10)} + ${fmt(a * ones)}.`,
              [wl(`Rechne die Teilprodukte selbst: ${fmt(a)} · ${tens} = ${fmt(a * tens)} und ${fmt(a)} · ${ones} = ${fmt(a * ones)}.`),
                wl(variant === "carry" ? `Bei ${name} steht ${fmt(rowOnes)} statt ${fmt(a * ones)} – dort fehlt ein Übertrag.` : `Die Zeilen von ${name} stimmen. Addiert man sie richtig, ergibt das ${fmt(a * b)} und nicht ${fmt(wrongTotal)}.`),
                wl(`Der Fehler: **${right}**`)]),
            { ...step("Rechne richtig.", [mulSchema(a, b, variant === "carry"
              ? { parts: { rows: [{ value: a * tens, end: w - 2 }, { value: a * ones, end: w - 1 }] }, partCells: [shown(a * tens), numberCells(a * ones, "gap", (i, d) => mulOneMistakesW(a, ones, onesInfo, i, d))], result: "show", resultCells: mulHybridResult(a, b, wrongTotalCols, [copied(wrongTotal)]) }
              : { parts: "show", result: "show", resultCells: mulHybridResult(a, b, wrongTotalCols, [copied(wrongTotal)]) })], mulPartHint(a, b), mulPartsExplain(a, b), mulPartsWorked(a, b)),
              hintRetry: `Beginne mit der Zehnerziffer von ${fmt(b)}: ${fmt(a)} · ${tens} = ${fmt(a * tens)}. Diese Zeile endet unter der Zehnerziffer von ${fmt(b)}.` },
          ],
        };
      }
      if (isGitter()) return fehlerL2Gitter(rng, name, a, b, variant, copied);
      const wrong = a * tens + a * ones;
      const wrongCols = Array.from({ length: lenOf(a * b) }, (_, i) => i).filter((i) => dAt(wrong, i) !== dAt(a * b, i));
      const wrongSchema = mulSchema(a, b, { parts: { rows: [{ value: a * tens, end: w - 1 }, { value: a * ones, end: w - 1 }] }, result: { wrong } });
      return {
        intro: [text(`${name} hat ${fmt(a)} · ${b} schriftlich gerechnet:`), wrongSchema],
        steps: [
          step(`Was hat ${name} falsch gemacht?`,
            [mixedChoice(rng, "Das erste Teilprodukt ist nicht richtig eingerückt.", [
              { text: "Ein Übertrag wurde vergessen.", kind: "wo.fehlerart-bestimmen", message: "Rechne die Teilprodukte nach – fehlt dort ein Übertrag?", why: `Rechne ${fmt(a)} · ${tens} und ${fmt(a)} · ${ones} selbst aus und vergleiche mit den Zeilen von ${name}. Stimmen sie, liegt der Fehler woanders. Ein Überschlag hilft: ${fmt(roundLead(a))} · ${roundLead(b)}.` },
              { text: "Beim Addieren der Teilprodukte wurde falsch gerechnet.", kind: "wo.fehlerart-bestimmen", message: "Addiere die Zeilen so, wie sie dastehen – stimmt die Summe?", why: `Addiere die beiden Zeilen genau so, wie sie bei ${name} untereinanderstehen. Stimmt die Summe, liegt der Fehler woanders. Ein Überschlag hilft: ${fmt(roundLead(a))} · ${roundLead(b)}.` },
            ])],
            `Überschlage ${fmt(a)} · ${fmt(b)}. Prüfe dann Teilprodukte, Einrückung und Summe.`,
            `${fmt(a)} · ${tens} gehört eine Stelle weiter nach links – es sind eigentlich ${fmt(a)} · ${tens * 10} = ${fmt(a * tens * 10)}.`,
            [wl(`Überschlag: ${fmt(roundLead(a))} · ${roundLead(b)} = ${fmt(roundLead(a) * roundLead(b))}. Das Ergebnis ${fmt(wrong)} ist viel zu klein.`),
              wl(`Die Teilprodukte selbst stimmen: ${fmt(a)} · ${tens} = ${fmt(a * tens)} und ${fmt(a)} · ${ones} = ${fmt(a * ones)}.`),
              wl(`Aber ${fmt(a)} · ${tens} gehört unter die ${tens} – also eine Stelle weiter links. Die ${tens} steht für ${tens} Zehner.`),
              wl("Der Fehler: **Das erste Teilprodukt ist nicht richtig eingerückt.**")]),
          { ...step("Rechne richtig.", [mulSchema(a, b, {
            parts: { rows: [{ value: a * tens, end: w - 2 }, { value: a * ones, end: w - 1 }] },
            partCells: [numberCells(a * tens, "gap", (i, d) => mulOneMistakesW(a, tens, mulOneInfo(a, tens), i, d)), shown(a * ones)],
            result: "show",
            resultCells: mulHybridResult(a, b, wrongCols, [copied(wrong)]),
          })], mulPartHint(a, b), mulPartsExplain(a, b), mulPartsWorked(a, b)),
            hintRetry: `Beginne mit der Zehnerziffer von ${fmt(b)}: ${fmt(a)} · ${tens}. Diese Zeile endet unter der Zehnerziffer, eine Stelle weiter links als bei ${name}.` },
        ],
      };
    }
    // Stufe 3: Nullfehler
    if (rng() < 0.5) {
      const a = plainNumber(rng, 3);
      const x = randInt(rng, 2, 9);
      const y = randInt(rng, 2, 9);
      const b = x * 100 + y;
      const w = lenOf(a) + 4;
      const wrong = a * x * 10 + a * y;
      if (isGitter()) {
        // Gitter: Die 0 im zweiten Faktor hat keine Zeile bekommen – dasselbe falsche Ergebnis a · (x y)
        const short = x * 10 + y;
        const info = latticeInfo(a, b);
        const est = `${fmt(roundLead(a))} · ${fmt(roundLead(b))}`;
        return {
          intro: [text(`${name} hat ${fmt(a)} · ${b} mit der Gittermethode gerechnet:`), latticeSchema(a, short, { cells: "show", result: "show" })],
          steps: [
            step(`Was hat ${name} falsch gemacht?`,
              [mixedChoice(rng, "Die 0 im zweiten Faktor hat keine Zeile im Gitter bekommen.", [
                { text: "In den Kästchen mit der 0 steht nicht 0 | 0.", kind: "wo.fehlerart-bestimmen", message: "Siehst du Kästchen mit einer 0?", why: `Suche im Gitter von ${name} die Zeile für die 0 in ${b}. Mache außerdem einen Überschlag: ${est}.` },
                { text: "In einer Diagonale wurde ein Übertrag vergessen.", kind: "wo.fehlerart-bestimmen", message: "Rechne die Diagonalen nach – fehlt dort ein Übertrag?", why: `Rechne die Kästchen und Diagonalen von ${name} selbst nach. Stimmen sie, liegt der Fehler woanders. Ein Überschlag hilft: ${est}.` },
              ])],
              `Überschlage ${fmt(roundLead(a))} · ${fmt(roundLead(b))}. Hat jede Ziffer von ${fmt(b)} eine eigene Zeile?`,
              `Rechts am Gitter stehen nur ${x} und ${y} – die 0 in ${b} fehlt. So wurde nur mit ${short} statt mit ${b} gerechnet.`,
              [wl(`Überschlag: ${est} = ${fmt(roundLead(a) * roundLead(b))}. Das Ergebnis ${fmt(wrong)} ist viel zu klein.`),
                wl(`Jede Ziffer von ${b} bekommt im Gitter eine eigene Zeile – auch die 0. Ihre Kästchen sind alle 0 | 0.`),
                wl(`Bei ${name} fehlt diese Zeile. So wurde nur mit ${short} statt mit ${b} gerechnet.`),
                wl("Der Fehler: **Die 0 im zweiten Faktor hat keine Zeile im Gitter bekommen.**")]),
            step("Rechne richtig.", [latticeSchema(a, b, { cells: { holes: zeroBoxKeys(info), rest: "note" }, result: "gap", wrongs: [copied(wrong)] })],
              `Zeichne das Gitter mit einer Zeile für jede Ziffer von ${b} – auch für die 0. Die Kästchen ohne 0 sind Notizfelder.`,
              latticeExplain(a, b),
              latticeWorked(a, b)),
          ],
        };
      }
      const wrongSchema = mulSchema(a, b, { parts: { rows: [{ value: a * x, end: w - 2 }, { value: a * y, end: w - 1 }] }, result: { wrong } });
      return {
        intro: [text(`${name} hat ${fmt(a)} · ${b} schriftlich gerechnet:`), wrongSchema],
        steps: [
          step(`Was hat ${name} falsch gemacht?`,
            [mixedChoice(rng, "Die Zeile für die 0 fehlt, das erste Teilprodukt steht zu weit rechts.", [
              { text: "Die 0 im zweiten Faktor wurde als eigene Zeile mitgerechnet.", kind: "wo.fehlerart-bestimmen", message: "Siehst du eine Zeile für die 0?", why: `Wird mit der 0 mitgerechnet, entsteht eine Zeile aus Nullen. Suche sie bei ${name}. Mache außerdem einen Überschlag: ${fmt(roundLead(a))} · ${fmt(roundLead(b))}.` },
              { text: "Beim Malnehmen wurde ein Übertrag vergessen und nicht addiert.", kind: "wo.fehlerart-bestimmen", message: "Rechne die Teilprodukte nach – fehlt dort ein Übertrag?", why: `Rechne ${fmt(a)} · ${x} und ${fmt(a)} · ${y} selbst aus. Stimmen die Zeilen von ${name}, liegt der Fehler woanders. Ein Überschlag hilft: ${fmt(roundLead(a))} · ${fmt(roundLead(b))}.` },
            ])],
            `Überschlage ${fmt(roundLead(a))} · ${fmt(roundLead(b))}. Prüfe dann die Teilprodukte und ihre Einrückung.`,
            `${fmt(a)} · ${x} muss unter der ${x} enden, also zwei Stellen links vom letzten Teilprodukt. So wurde nur mit ${x * 10 + y} statt mit ${b} gerechnet.`,
            [wl(`Überschlag: ${fmt(roundLead(a))} · ${fmt(roundLead(b))} = ${fmt(roundLead(a) * roundLead(b))}. Das Ergebnis ${fmt(wrong)} ist viel zu klein.`),
              wl(`Die Zeile für die 0 darf man weglassen. Das Teilprodukt ${fmt(a)} · ${x} muss aber trotzdem unter der ${x} enden – das ist die Hunderterstelle.`),
              wl(`Bei ${name} endet es unter der 0, also eine Stelle zu weit rechts. So wurde nur mit ${x * 10 + y} statt mit ${b} gerechnet.`),
              wl("Der Fehler: **Die Zeile mit der 0 wurde weggelassen, aber das erste Teilprodukt steht dadurch eine Stelle zu weit rechts.**")]),
          { ...step("Rechne richtig.", [mulSchema(a, b, { parts: "none", result: "gap", why: true, wrongs: [copied(wrong)] })],
            `Rechne ${fmt(a)} · ${b} neu. Die Zeile für die 0 darf weg, wenn du richtig einrückst.`,
            mulPartsExplain(a, b),
            mulPartsWorked(a, b)),
            hintRetry: `Beginne bei der Hunderterziffer von ${fmt(b)}: ${fmt(a)} · ${dAt(b, 2)} = ${fmt(a * dAt(b, 2))}. Diese Zeile endet unter der Hunderterziffer.` },
        ],
      };
    }
    const hundreds = randInt(rng, 1, 9);
    const ones = randInt(rng, 1, 9);
    const a = hundreds * 100 + ones;
    const b = randInt(rng, 3, 9);
    const wrong = (hundreds * 10 + ones) * b;
    if (isGitter()) {
      // Gitter: Die 0 im ersten Faktor hat keine Spalte bekommen – dasselbe falsche Ergebnis
      const short = hundreds * 10 + ones;
      const info = latticeInfo(a, b);
      return {
        intro: [text(`${name} hat ${fmt(a)} · ${b} mit der Gittermethode gerechnet:`), latticeSchema(short, b, { cells: "show", result: "show" })],
        steps: [
          step(`Was hat ${name} falsch gemacht?`,
            [mixedChoice(rng, `Die 0 in ${a} wurde übersprungen.`, [
              { text: "Ein Übertrag wurde vergessen.", kind: "ue.gewohnt", message: "Mache zuerst einen Überschlag.", why: `Überschlag: ${fmt(roundLead(a))} · ${b}. Ein vergessener Übertrag macht das Ergebnis nur ein wenig kleiner – hier fehlt aber viel mehr.` },
              { text: "Beim Einmaleins wurde falsch gerechnet.", kind: "ue.gewohnt", message: "Mache zuerst einen Überschlag.", why: `Überschlag: ${fmt(roundLead(a))} · ${b}. Ein Einmaleinsfehler verändert nur eine Stelle – hier ist das Ergebnis viel zu klein.` },
            ])],
            `Mache einen Überschlag: ${fmt(roundLead(a))} · ${b}. Passt das Ergebnis?`,
            `Über dem Gitter stehen nur ${hundreds} und ${ones} – es wurde ${short} · ${b} gerechnet. Auch die 0 bekommt eine Spalte: ${b} · 0 = 0, also 0 | 0.`,
            [wl(`Überschlag: ${fmt(roundLead(a))} · ${b} = ${fmt(roundLead(a) * b)}. Das Ergebnis ${fmt(wrong)} ist viel zu klein – es fehlt eine Stelle.`),
              wl(`${name} hat die 0 in ${a} übersprungen: Über dem Gitter stehen nur ${hundreds} und ${ones}, gerechnet wurde ${short} · ${b}.`),
              wl(`Richtig: Auch die 0 bekommt im Gitter eine Spalte. Ihr Kästchen ist ${b} · 0 = 0, also 0 | 0.`),
              wl(`Der Fehler: **Die 0 in ${a} wurde übersprungen.**`)]),
          step("Rechne richtig.", [latticeSchema(a, b, { cells: { holes: zeroBoxKeys(info), rest: "note" }, result: "gap", wrongs: [copied(wrong)] })],
            "Auch die 0 bekommt eine Spalte im Gitter: Ihr Kästchen ist 0 | 0. Die übrigen Kästchen sind Notizfelder.", latticeExplain(a, b), latticeWorked(a, b)),
        ],
      };
    }
    return {
      intro: [text(`${name} hat ${fmt(a)} · ${b} schriftlich gerechnet:`), mulSchema(a, b, { parts: "none", result: { wrong } })],
      steps: [
        step(`Was hat ${name} falsch gemacht?`,
          [mixedChoice(rng, `Die 0 in ${a} wurde übersprungen.`, [
            { text: "Ein Übertrag wurde vergessen.", kind: "ue.gewohnt", message: "Mache zuerst einen Überschlag.", why: `Überschlag: ${fmt(roundLead(a))} · ${b}. Ein vergessener Übertrag macht das Ergebnis nur ein wenig kleiner – hier fehlt aber viel mehr.` },
            { text: "Beim Einmaleins wurde falsch gerechnet.", kind: "ue.gewohnt", message: "Mache zuerst einen Überschlag.", why: `Überschlag: ${fmt(roundLead(a))} · ${b}. Ein Einmaleinsfehler verändert nur eine Stelle – hier ist das Ergebnis viel zu klein.` },
          ])],
          `Mache einen Überschlag: ${fmt(roundLead(a))} · ${b}. Passt das Ergebnis?`,
          `Es wurde ${hundreds * 10 + ones} · ${b} gerechnet. Auch die 0 muss mit ${b} multipliziert werden: ${b} · 0 (+ Übertrag).`,
          [wl(`Überschlag: ${fmt(roundLead(a))} · ${b} = ${fmt(roundLead(a) * b)}. Das Ergebnis ${fmt(wrong)} ist viel zu klein – es fehlt eine Stelle.`),
            wl(`${name} hat die 0 in ${a} einfach übersprungen und so ${hundreds * 10 + ones} · ${b} gerechnet.`),
            wl(`Richtig: Auch die 0 wird malgenommen: ${b} · 0 = 0, dazu kommt der Übertrag.`),
            wl(`Der Fehler: **Die 0 in ${a} wurde übersprungen.**`)]),
        { ...step("Rechne richtig.", [mulSchema(a, b, { parts: "none", result: "gap", why: true, wrongs: [copied(wrong)] })], `Nimm ${fmt(a)} mit jeder Ziffer von ${b} mal, auch mit der 0.`, mulOneExplain(a, b), mulOneWorked(a, b)),
          hintRetry: mulOneInfo(a, b).part[0] >= 10
            ? `Beginne bei den Einern: ${b} · ${dAt(a, 0)} = ${mulOneInfo(a, b).part[0]}. Davon kommt die Einerziffer ins Ergebnis, die Zehnerziffer nimmst du mit.`
            : `Beginne bei den Einern: ${b} · ${dAt(a, 0)}. Das Ergebnis ist einstellig, es kommt direkt in die Einerstelle.` },
      ],
    };
  }
  return schriftlMultFehler(1, rng);
}

// schriftl-mult-ziffern-luecken --------------------------------------------------------

function schriftlMultZiffernLuecken(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level === 1) {
      const a = plainNumber(rng, 3);
      const b = randInt(rng, 3, 9);
      const p = a * b;
      const info = mulOneInfo(a, b);
      const holes = sample(rng, Array.from({ length: lenOf(p) }, (_, i) => i), randInt(rng, 2, 3));
      if (isGitter()) {
        // Gitter: die Diagonalen an diesen Stellen fehlen – mit ihren Dreiecken in den Kästchen
        const L = latticeInfo(a, b);
        return {
          steps: [step("Ergänze die fehlenden Ziffern im Gitter.",
            [latticeSchema(a, b, { cells: { holes: new Set(holes.flatMap((k) => diagBoxKeys(L, k))) }, result: { holes } })],
            "Rechne die fehlenden Kästchen aus und addiere die Diagonalen von rechts – auch dort, wo die Ziffer schon dasteht. Du brauchst die Überträge.",
            latticeExplain(a, b),
            latticeWorked(a, b, { intro: `Rechne ${fmt(a)} · ${b} ganz normal im Gitter: ${LATTICE_INTRO} Addiere dann alle Diagonalen von rechts – auch dort, wo die Ziffer schon dasteht. Nur so bekommst du alle Überträge.` }))],
        };
      }
      return {
        steps: [step("Ergänze die fehlenden Ziffern im Ergebnis.",
          [mulSchema(a, b, { parts: "none", result: "show", resultCells: cellsWithHoles(p, holes, (i, d) => mulOneMistakesW(a, b, info, i, d)) })],
          `Rechne ${fmt(a)} · ${b} von rechts nach links. Beachte auch die Überträge aus den Stellen, die schon dastehen.`,
          mulOneExplain(a, b),
          mulOneWorked(a, b, { intro: `Rechne ${fmt(a)} · ${b} ganz normal Stelle für Stelle – auch dort, wo die Ziffer schon dasteht. Nur so bekommst du alle Überträge.` }))],
      };
    }
    if (level === 2) {
      const a = plainNumber(rng, 3);
      const b = plainNumber(rng, 2);
      if (digitsOf(b).some((d) => d < 2)) continue;
      const parts = partialProducts(a, b);
      const holesPerPart = parts.map((pp) => sample(rng, Array.from({ length: lenOf(pp.value) }, (_, i) => i), 0));
      const total = randInt(rng, 2, 3);
      for (let k = 0; k < total; k++) {
        const r = randInt(rng, 0, parts.length - 1);
        const free = Array.from({ length: lenOf(parts[r].value) }, (_, i) => i).filter((i) => !holesPerPart[r].includes(i));
        if (free.length) holesPerPart[r].push(pick(rng, free));
      }
      const p = a * b;
      const resultHole = [randInt(rng, 0, lenOf(p) - 1)];
      const sInfo = addInfo([a * digitsOf(b)[0] * 10, a * digitsOf(b)[1]]);
      const partDigits = (i: number) => [dAt(a * digitsOf(b)[0], i - 1), dAt(a * digitsOf(b)[1], i)].filter((_, k) => (k === 0 ? i >= 1 && i - 1 < lenOf(a * digitsOf(b)[0]) : i < lenOf(a * digitsOf(b)[1])));
      if (isGitter()) {
        // Gitter: Lücke an Stelle i eines Teilprodukts → Dreieck an dieser Stelle in der Zeile (Einer bzw. ganz links der Zehner)
        const L = latticeInfo(a, b);
        const n = L.n;
        const boxHoles = new Set(parts.flatMap((_, r) => holesPerPart[r].map((i) => (i < n ? boxKey(r, n - 1 - i, "ones") : boxKey(r, 0, "tens")))));
        return {
          steps: [step("Ergänze die fehlenden Ziffern in den Kästchen und am Rand.",
            [latticeSchema(a, b, { cells: { holes: boxHoles }, result: { holes: resultHole } })],
            "Jedes Kästchen ist Ziffer oben mal Ziffer rechts. Die Ziffern am Rand sind die Summen der Diagonalen – mit Übertrag.",
            latticeExplain(a, b),
            latticeWorked(a, b))],
        };
      }
      return {
        steps: [step("Ergänze die fehlenden Ziffern in den Teilprodukten und im Ergebnis.",
          [mulSchema(a, b, { parts: "show", result: "show", partCells: parts.map((pp, k) => cellsWithHoles(pp.value, holesPerPart[k], (i, d) => mulOneMistakesW(a, pp.digit, mulOneInfo(a, pp.digit), i, d))),
            resultCells: cellsWithHoles(p, resultHole, (i, d) => addDigitMistakesW([a * digitsOf(b)[0] * 10, a * digitsOf(b)[1]], sInfo, i, d, partDigits)) })],
          `Die obere Zeile ist ${fmt(a)} · ${dAt(b, 1)} (Zehnerziffer ${dAt(b, 1)}), die untere ${fmt(a)} · ${dAt(b, 0)} (Einerziffer ${dAt(b, 0)}). Wo endet jede Zeile, und was steht schon da?`,
          mulPartsExplain(a, b),
          mulPartsWorked(a, b))],
      };
    }
    // Stufe 3: Lücken im Faktor und im Ergebnis
    const a = plainNumber(rng, 3);
    const b = randInt(rng, 3, 9);
    const p = a * b;
    const aHoles = [randInt(rng, 0, 2)];
    const pHoles = sample(rng, Array.from({ length: lenOf(p) }, (_, i) => i), randInt(rng, 1, 2));
    const bHole = rng() < 0.25;
    const unknowns = aHoles.length + pHoles.length + (bHole ? 1 : 0);
    const count = countSolutions(unknowns, (vals) => {
      const ta = withDigits(a, aHoles, vals.slice(0, 1));
      const tb = bHole ? vals[1 + pHoles.length] : b;
      const tp = withDigits(p, pHoles, vals.slice(1, 1 + pHoles.length));
      if (lenOf(ta) !== lenOf(a) || lenOf(tp) !== lenOf(p) || tb === 0) return false;
      return ta * tb === tp;
    });
    if (count !== 1) continue;
    const info = mulOneInfo(a, b);
    const ai = aHoles[0];
    const x = dAt(a, ai);
    const aMistakes: Mistake[] = [];
    // passt an dieser Stelle (gleiche Endziffer), aber der Übertrag stimmt dann nicht
    for (let v = 0; v <= 9; v++) {
      if (v === x || (ai === lenOf(a) - 1 && v === 0)) continue;
      if ((v * b + info.carryIn[ai]) % 10 === (x * b + info.carryIn[ai]) % 10) aMistakes.push(mw(v, "Die Ziffer an dieser Stelle passt – aber prüfe die nächste Stelle.",
        `Mit ${v} entsteht an dieser Stelle zwar dieselbe Ziffer, aber ein anderer Übertrag für die nächste Stelle. Setze deine Ziffer ein und rechne die ganze Aufgabe Stelle für Stelle durch.`, "sl.naechste-stelle"));
      else if (info.carryIn[ai] > 0 && (v * b) % 10 === dAt(p, ai)) aMistakes.push(mw(v, `Denk an den Übertrag ${info.carryIn[ai]} von der Stelle davor.`,
        `An dieser Stelle kommt zum Produkt noch der Übertrag ${info.carryIn[ai]} dazu, den du von der Stelle rechts davon mitbringst. Rechne die Stellen von rechts nach links durch.`, "sm.uebertrag-vergessen"));
    }
    const cIn = info.carryIn[ai];
    const shownDigit = !pHoles.includes(ai) ? dAt(p, ai) : null;
    const filler = [x + 1, x - 1].find((v) => v >= 0 && v <= 9 && !(ai === lenOf(a) - 1 && v === 0) && !aMistakes.some((m) => m.value === v));
    if (filler !== undefined) aMistakes.push(mw(filler, "Mache die Probe mit deiner Ziffer.", shownDigit !== null
      ? `Mit ${filler} wird ${b} · ${filler}${cIn ? ` + Übertrag ${cIn}` : ""} = ${filler * b + cIn} – an dieser Stelle stünde dann ${(filler * b + cIn) % 10}, im Ergebnis steht aber ${shownDigit}.`
      : "Setze deine Ziffer ein und rechne die Multiplikation Stelle für Stelle nach – von rechts nach links, mit allen Überträgen.", "sl.probe"));
    const bMistakes: Mistake[] = [];
    for (let v = 2; v <= 9; v++) if (v !== b && (a * v) % 10 === p % 10) bMistakes.push(mw(v, "Die Einerziffer passt – aber passt die ganze Rechnung?", `Mit ${v} stimmt zwar die Einerziffer des Ergebnisses, aber nicht der Rest. Rechne ${fmt(a)} · ${v} ganz aus und vergleiche mit den Ziffern, die im Ergebnis schon dastehen.`, "sl.einerziffer"));
    for (const v of [b + 1, b - 1].filter((w) => w >= 2 && w <= 9 && !bMistakes.some((m) => m.value === w)).slice(0, 1)) bMistakes.push(mw(v, "Mache die Probe mit deiner Zahl.", `Rechne ${fmt(a)} · ${v} aus und vergleiche mit den Ziffern, die im Ergebnis schon dastehen. Mache einen Überschlag: Wie oft passt ${fmt(roundLead(a))} ungefähr in das Ergebnis?`, "sl.probe"));
    const head: Cell[] = [...cellsWithHoles(a, aHoles, () => aMistakes), "·", bHole ? dgap(b, bMistakes) : String(b)];
    return {
      steps: [step("Ergänze die fehlenden Ziffern so, dass die Rechnung stimmt.",
        [mulSchema(a, b, { parts: "none", result: "show", head, resultCells: cellsWithHoles(p, pHoles, (i, d) => mulOneMistakesW(a, b, info, i, d)) })],
        bHole ? "Beginne rechts: Die Einerziffer des ersten Faktors mal dem zweiten Faktor ergibt die letzte Ziffer des Ergebnisses. Arbeite dann mit den Überträgen nach links." : `Beginne rechts: Nimm ${b} mit der Einerziffer des ersten Faktors mal. Arbeite dann mit den Überträgen nach links.`,
        `${fmt(a)} · ${b} = ${fmt(p)}`,
        [wl(`Beginne bei den Einern und arbeite dich nach links vor. An jeder Stelle gilt: ${bHole ? "zweiter Faktor" : b} · Ziffer + Übertrag ergibt die Ziffer unten (und einen neuen Übertrag).`),
          wl(`${bHole ? `Den einstelligen Faktor findest du über die Einerziffer und einen Überschlag: Nur mit **${b}** passt die ganze Rechnung. ` : ""}Für die fehlende Ziffer im ersten Faktor probierst du: Nur mit **${x}** passt diese Stelle und auch der Übertrag für die nächste.`),
          ...mulOneWorked(a, b, { intro: null, result: `Mit allen Ziffern: **${fmt(a)} · ${b} = ${fmt(p)}**` })])],
    };
  }
  return schriftlMultZiffernLuecken(1, rng);
}

// schriftl-mult-mauer --------------------------------------------------------

/** Mauer als Tabelle ohne Kopf: oben 1 Stein, Mitte 2, unten 3 (versetzt) */
function wall(top: Inline, mid: [Inline, Inline], bottom: [Inline, Inline, Inline]): Content {
  return {
    t: "table",
    wall: true,
    rows: [
      [[""], [""], [top], [""], [""]],
      [[""], [mid[0]], [""], [mid[1]], [""]],
      [[bottom[0]], [""], [bottom[1]], [""], [bottom[2]]],
    ],
  };
}

function schriftlMultMauer(level: Level, rng: Rng): Draft {
  const a = randInt(rng, 2, level === 1 ? 9 : 12);
  const b = randInt(rng, 2, level === 1 ? 9 : 12);
  const c = randInt(rng, 2, level === 1 ? 9 : 12);
  const [ab, bc] = [a * b, b * c];
  const top = ab * bc;
  const rule = "Jeder Stein ist das Produkt der beiden Steine darunter.";
  const ADD = (x: number, y: number) => mw(x + y, "Hier wird multipliziert, nicht addiert.", `In einer Multiplikationsmauer ist jeder Stein das Produkt der beiden Steine darunter. Rechne also ${fmt(x)} · ${fmt(y)}, nicht ${fmt(x)} + ${fmt(y)}.`, "sw.mal-statt-plus");
  const neighbor = (x: number, y: number): Mistake[] => (x <= 12 && y <= 12 ? [
    mw(x * y + x, "Prüfe das Einmaleins.", `Rechne ${x} · ${y} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"),
    mw(x * y - x, "Prüfe das Einmaleins.", `Rechne ${x} · ${y} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins")] : []);
  const topMistakes = [ADD(ab, bc), ...mulWhole(Math.max(ab, bc), Math.min(ab, bc)).filter((m) => m.value !== ab + bc),
    mw(a * b * c, "Die Spitze entsteht aus den beiden mittleren Steinen.", `Die Spitze ist das Produkt der beiden Steine direkt darunter, also ${ab} · ${bc}. Das Produkt der drei unteren Zahlen ist etwas anderes – die mittlere Zahl steckt in beiden mittleren Steinen.`, "mauer.spitze")];
  const fullWall = wall(fmt(top), [String(ab), String(bc)], [String(a), String(b), String(c)]);
  if (level === 1) {
    return {
      intro: [text(rule)],
      steps: [step("Ergänze die Multiplikationsmauer.", [wall(num(top, { mistakes: atRow(topMistakes, 2) }), [num(ab, { mistakes: atRow([ADD(a, b), ...neighbor(a, b)], 1) }), num(bc, { mistakes: atRow([ADD(b, c), ...neighbor(b, c)], 1) })], [String(a), String(b), String(c)])],
        `Fang unten an: Welche zwei Steine aus ${a}, ${b} und ${c} liegen unter dem leeren Stein?`,
        `${a} · ${b} = ${ab}, ${b} · ${c} = ${bc}, ${ab} · ${bc} = ${fmt(top)}`,
        [wl("Rechne von unten nach oben. Jeder Stein ist das Produkt der beiden Steine darunter."),
          wl(`Mitte links: ${a} · ${b} = **${ab}**. Mitte rechts: ${b} · ${c} = **${bc}**.`),
          wl(`Spitze: ${ab} · ${bc} = **${fmt(top)}**.`, fullWall)])],
    };
  }
  if (level === 2) {
    const divWhy = (_known: number, _product: number) => "Der Stein darüber ist das Produkt aus dem bekannten Stein und dem gesuchten Stein. Die gesuchte Zahl findest du mit der Umkehraufgabe: Stein darüber geteilt durch den bekannten Stein.";
    return {
      intro: [text(rule)],
      steps: [step("Ergänze die fehlenden Steine. Manchmal musst du dividieren.",
        [wall(fmt(top), [String(ab), num(bc, { mistakes: [mw(top * ab, "Der obere Stein ist das Produkt – also teile ihn durch den bekannten Stein.", divWhy(ab, top), "mauer.teilen"), mw(top - ab, "Hier wird geteilt, nicht subtrahiert.", divWhy(ab, top), "op.geteilt-minus"), ...divWhole(top, ab).filter((m) => m.value !== top * ab)] })],
          [String(a), num(b, { mistakes: [mw(ab * a, "Welche Zahl mal " + a + " ergibt " + ab + "? Teile.", divWhy(a, ab), "mauer.teilen"), mw(ab - a, "Hier wird geteilt, nicht subtrahiert.", divWhy(a, ab), "op.geteilt-minus")] }),
            num(c, { mistakes: [mw(bc * b, "Welche Zahl mal " + b + " ergibt " + bc + "? Teile.", divWhy(b, bc), "mauer.teilen"), mw(bc - b, "Hier wird geteilt, nicht subtrahiert.", divWhy(b, bc), "op.geteilt-minus")] })])],
        `Beginne unten: Welche Zahl mal ${a} ergibt ${ab}?`,
        `${ab} : ${a} = ${b}; ${fmt(top)} : ${ab} = ${bc}; ${bc} : ${b} = ${c}`,
        [wl("Fehlt ein Stein unter einem bekannten Stein, dividierst du: Produkt geteilt durch den bekannten Faktor."),
          wl(`Unten Mitte: ${a} · ? = ${ab}, also ${ab} : ${a} = **${b}**.`),
          wl(`Mitte rechts: ${ab} · ? = ${fmt(top)}, also ${fmt(top)} : ${ab} = **${bc}**.`),
          wl(`Unten rechts: ${b} · ? = ${bc}, also ${bc} : ${b} = **${c}**.`, fullWall)])],
    };
  }
  const variants = [
    { what: "Alle drei Zahlen der untersten Reihe werden verdoppelt.", f: 16, opts: ["2", "4", "8", "16"], why: `Spitze = ${a} · ${b} · ${b} · ${c}. Alle vier Faktoren werden verdoppelt: 2 · 2 · 2 · 2 = 16.`,
      retry: "Bei allen drei unteren Zahlen werden alle vier Faktoren verdoppelt. Rechne 2 · 2 · 2 · 2." },
    { what: "Nur die mittlere Zahl der untersten Reihe wird verdoppelt.", f: 4, opts: ["2", "4", "8", "16"], why: `Spitze = ${a} · ${b} · ${b} · ${c}. Die mittlere Zahl steckt zweimal drin: 2 · 2 = 4.`,
      retry: "Die mittlere untere Zahl steht zweimal in der Spitze. Verdoppelt wird nur sie, also rechne 2 · 2." },
    { what: "Nur die linke Zahl der untersten Reihe wird verdoppelt.", f: 2, opts: ["2", "4", "8", "16"], why: `Spitze = ${a} · ${b} · ${b} · ${c}. Die linke Zahl steckt nur einmal drin.`,
      retry: null },
    { what: "Alle drei Zahlen der untersten Reihe werden verzehnfacht.", f: 10_000, opts: ["10", "100", "1000", fmt(10_000)], why: `Spitze = ${a} · ${b} · ${b} · ${c}. Alle vier Faktoren werden 10-mal so groß: 10 · 10 · 10 · 10 = 10 000.`,
      retry: "Bei allen drei unteren Zahlen werden alle vier Faktoren verzehnfacht. Rechne 10 · 10 · 10 · 10." },
  ] as { what: string; f: number; opts: string[]; why: string; retry: string | null }[];
  const v = pick(rng, [variants[0], variants[1], variants[1], variants[2], variants[2], variants[3]]); // Antwortpositionen ausgewogen
  const fIndex = v.opts.indexOf(fmt(v.f));
  const HOW = `Schreibe die Spitze als Produkt der unteren Steine: Spitze = (${a} · ${b}) · (${b} · ${c}) = ${a} · ${b} · ${b} · ${c}. Überlege, welche dieser vier Faktoren sich verändern – jeder veränderte Faktor vergrößert die Spitze einmal.`;
  return {
    intro: [text(rule)],
    steps: [
      step("Ergänze die Mauer.", [wall(num(top, { mistakes: atRow(topMistakes, 2) }), [num(ab, { mistakes: atRow([ADD(a, b), ...neighbor(a, b)], 1) }), num(bc, { mistakes: atRow([ADD(b, c), ...neighbor(b, c)], 1) })], [String(a), String(b), String(c)])],
        `Fang unten an: ${a}, ${b} und ${c} stehen schon da. Welche zwei Steine liegen unter dem leeren Stein darüber?`,
        `${a} · ${b} = ${ab}, ${b} · ${c} = ${bc}, ${ab} · ${bc} = ${fmt(top)}`,
        [wl("Rechne von unten nach oben. Jeder Stein ist das Produkt der beiden Steine darunter."),
          wl(`Mitte links: ${a} · ${b} = **${ab}**. Mitte rechts: ${b} · ${c} = **${bc}**.`),
          wl(`Spitze: ${ab} · ${bc} = **${fmt(top)}**.`, fullWall)]),
      { ...step(`${v.what} Wie verändert sich die Spitze?`,
        [text("Die Spitze wird ", selW(v.opts, fIndex, () => ({ kind: "mauer.faktor", message: "Überlege: Wie oft steckt jeder untere Stein in der Spitze?", why: HOW })), "-mal so groß. Neue Spitze: ",
          num(top * v.f, { mistakes: v.opts.map((o) => Number(o.replace(/\D/g, ""))).filter((x) => x !== v.f).map((x) => mw(top * x, "Überlege: Wie oft steckt jeder untere Stein in der Spitze?", HOW, "mauer.faktor")) }))],
        `Zerlege die Spitze in die Faktoren ${a}, ${b}, ${b}, ${c}. Wie oft kommt jeder darin vor?`,
        `${v.why} Neue Spitze: ${fmt(top)} · ${fmt(v.f)} = ${fmt(top * v.f)}`,
        [wl(`Die Spitze ist ${ab} · ${bc} = (${a} · ${b}) · (${b} · ${c}). Die mittlere untere Zahl ${b} steckt also zweimal darin, die äußeren je einmal.`),
          wl(v.why.replace(/^Spitze = [^.]*\. /, "")),
          wl(`Die Spitze wird **${fmt(v.f)}**-mal so groß: ${fmt(top)} · ${fmt(v.f)} = **${fmt(top * v.f)}**.`)]),
        ...(v.retry ? { hintRetry: v.retry } : {}) },
    ],
  };
}

// schriftl-mult-sachaufgaben --------------------------------------------------------

interface MulCtx { key: string; make: (rng: Rng) => { intro: string; question: string; a: number; b: number; unit: string } }

const MUL_CONTEXTS: MulCtx[] = [
  { key: "kino", make: (rng) => { const a = randInt(rng, 14, 28); const b = randInt(rng, 18, 32); return { intro: `Ein Kinosaal hat ${a} Reihen mit je ${b} Plätzen.`, question: "Wie viele Plätze hat der Saal?", a, b, unit: "Plätze" }; } },
  { key: "stadion", make: (rng) => { const a = randInt(rng, 12, 36); const b = randInt(rng, 412, 980); return { intro: `Ein Stadion hat ${a} Blöcke mit je ${b} Sitzplätzen.`, question: "Wie viele Sitzplätze sind das?", a, b, unit: "Plätze" }; } },
  { key: "eier", make: (rng) => { const a = randInt(rng, 124, 480); const b = pick(rng, [6, 10, 12]); return { intro: `Ein Hofladen in der Heide verkauft in einer Woche ${a} Eierkartons mit je ${b} Eiern.`, question: "Wie viele Eier sind das?", a, b, unit: "Eier" }; } },
  { key: "bausteine", make: (rng) => { const a = randInt(rng, 24, 64); const b = randInt(rng, 12, 38); return { intro: `Jonas baut in einem Bauspiel eine Mauer: ${a} Blöcke lang und ${b} Blöcke hoch.`, question: "Wie viele Blöcke braucht er?", a, b, unit: "Blöcke" }; } },
  { key: "hefte", make: (rng) => { const a = randInt(rng, 112, 186); const b = randInt(rng, 6, 9); return { intro: `Die Schule bestellt für jedes der ${a} Kinder im 5. Jahrgang ${b} Hefte.`, question: "Wie viele Hefte sind das?", a, b, unit: "Hefte" }; } },
  { key: "zug", make: (rng) => { const a = randInt(rng, 6, 12); const b = randInt(rng, 64, 92); return { intro: `Ein Zug hat ${a} Wagen mit je ${b} Sitzplätzen.`, question: "Wie viele Sitzplätze hat der Zug?", a, b, unit: "Plätze" }; } },
  { key: "garten", make: (rng) => { const a = randInt(rng, 14, 38); const b = randInt(rng, 16, 45); return { intro: `Im Schulgarten werden ${a} Reihen mit je ${b} Salatpflanzen gesetzt.`, question: "Wie viele Pflanzen sind das?", a, b, unit: "Pflanzen" }; } },
  { key: "lesen", make: (rng) => { const a = randInt(rng, 26, 31); const b = randInt(rng, 184, 320); return { intro: `Jedes der ${a} Kinder der 5a liest im Lesewettbewerb ein Buch mit ${b} Seiten.`, question: "Wie viele Seiten lesen alle zusammen?", a, b, unit: "Seiten" }; } },
];

interface RateCtx { key: string; make: (rng: Rng) => { intro: string; per: number; bigUnit: "min" | "h"; small: "s" | "min"; amount: number; unit: string; question: string } }

const RATE_CONTEXTS: RateCtx[] = [
  { key: "schall", make: (rng) => ({ intro: "Der Schall legt in der Luft in jeder Sekunde etwa 343 m zurück.", per: 343, bigUnit: "min", small: "s", amount: randInt(rng, 2, 9), unit: "m", question: "Wie weit kommt der Schall in dieser Zeit?" }) },
  { key: "herz", make: (rng) => { const per = pick(rng, [80, 85, 90]); return { intro: `Ein Kinderherz schlägt in Ruhe etwa ${per}-mal in der Minute.`, per, bigUnit: "h", small: "min", amount: randInt(rng, 2, 9), unit: "Schläge", question: "Wie oft schlägt es in dieser Zeit?" }; } },
  { key: "kolibri", make: (rng) => { const per = pick(rng, [50, 55, 60]); return { intro: `Ein Kolibri schlägt etwa ${per}-mal pro Sekunde mit den Flügeln.`, per, bigUnit: "min", small: "s", amount: randInt(rng, 2, 9), unit: "Flügelschläge", question: "Wie viele Flügelschläge sind das in dieser Zeit?" }; } },
  { key: "wasserhahn", make: (rng) => { const per = pick(rng, [12, 15, 18, 24]); return { intro: `Ein tropfender Wasserhahn verliert etwa ${per} ml Wasser pro Minute.`, per, bigUnit: "h", small: "min", amount: randInt(rng, 3, 12), unit: "ml", question: "Wie viel Wasser geht in dieser Zeit verloren?" }; } },
  { key: "fahrrad", make: (rng) => { const per = pick(rng, [230, 250, 270, 280]); return { intro: `Lea fährt mit dem Fahrrad etwa ${per} m pro Minute.`, per, bigUnit: "h", small: "min", amount: randInt(rng, 2, 4), unit: "m", question: "Wie viele Meter schafft sie in dieser Zeit?" }; } },
  { key: "video", make: (rng) => { const per = pick(rng, [24, 25, 30]); return { intro: `Eine Kamera nimmt ${per} Bilder pro Sekunde auf.`, per, bigUnit: "min", small: "s", amount: randInt(rng, 2, 12), unit: "Bilder", question: "Wie viele Bilder hat ein Video dieser Länge?" }; } },
  { key: "rolltreppe", make: (rng) => { const per = pick(rng, [85, 90, 110, 120]); return { intro: `Eine Rolltreppe befördert etwa ${per} Menschen pro Minute.`, per, bigUnit: "h", small: "min", amount: randInt(rng, 2, 8), unit: "Menschen", question: "Wie viele Menschen können in dieser Zeit fahren?" }; } },
];

const UNIT_WORD: Record<string, [string, string]> = { min: ["Minute", "Minuten"], h: ["Stunde", "Stunden"], s: ["Sekunde", "Sekunden"] };

interface IncomeCtx { key: string; a: (rng: Rng) => { label: string; parts: { what: string; n: number; price: number }[] }; b: (rng: Rng) => { label: string; parts: { what: string; n: number; price: number }[] } }

const INCOME_CONTEXTS: IncomeCtx[] = [
  { key: "sportfest", a: (rng) => ({ label: "Halbmarathon", parts: [{ what: "Teilnehmende", n: randInt(rng, 180, 390), price: pick(rng, [20, 25, 30]) }] }), b: (rng) => ({ label: "Radrennen", parts: [{ what: "Erwachsene", n: randInt(rng, 160, 320), price: pick(rng, [14, 16, 18]) }, { what: "Jugendliche", n: randInt(rng, 90, 210), price: pick(rng, [7, 8, 9]) }] }) },
  { key: "theater", a: (rng) => ({ label: "Freitag", parts: [{ what: "Karten", n: randInt(rng, 180, 360), price: pick(rng, [8, 9, 12]) }] }), b: (rng) => ({ label: "Samstag", parts: [{ what: "Erwachsene", n: randInt(rng, 110, 240), price: pick(rng, [12, 14]) }, { what: "Kinder", n: randInt(rng, 80, 190), price: pick(rng, [5, 6]) }] }) },
  { key: "zoo", a: (rng) => ({ label: "Samstag", parts: [{ what: "Familienkarten", n: randInt(rng, 120, 260), price: pick(rng, [49, 55, 59]) }] }), b: (rng) => ({ label: "Sonntag", parts: [{ what: "Erwachsene", n: randInt(rng, 310, 520), price: pick(rng, [19, 21]) }, { what: "Kinder", n: randInt(rng, 240, 460), price: pick(rng, [11, 12]) }] }) },
  { key: "schwimmbad", a: (rng) => ({ label: "Juli", parts: [{ what: "Saisonkarten", n: randInt(rng, 140, 280), price: pick(rng, [45, 48, 52]) }] }), b: (rng) => ({ label: "August", parts: [{ what: "Tageskarten Erwachsene", n: randInt(rng, 1100, 1900), price: pick(rng, [4, 5]) }, { what: "Tageskarten Kinder", n: randInt(rng, 900, 1600), price: pick(rng, [2, 3]) }] }) },
  { key: "konzert", a: (rng) => ({ label: "Schulkonzert", parts: [{ what: "Karten", n: randInt(rng, 240, 420), price: pick(rng, [6, 7, 8]) }] }), b: (rng) => ({ label: "Musical", parts: [{ what: "Erwachsene", n: randInt(rng, 120, 260), price: pick(rng, [9, 10]) }, { what: "Kinder", n: randInt(rng, 60, 180), price: pick(rng, [4, 5]) }] }) },
  { key: "flohmarkt", a: (rng) => ({ label: "Frühlingsflohmarkt", parts: [{ what: "Stände", n: randInt(rng, 64, 148), price: pick(rng, [12, 15, 18]) }] }), b: (rng) => ({ label: "Herbstflohmarkt", parts: [{ what: "große Stände", n: randInt(rng, 34, 78), price: pick(rng, [20, 24]) }, { what: "kleine Stände", n: randInt(rng, 40, 96), price: pick(rng, [8, 10]) }] }) },
];

function schriftlMultSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, MUL_CONTEXTS);
    const { intro, question, a, b, unit } = ctx.make(rng);
    return {
      context: "produkt: " + ctx.key,
      intro: [text(intro)],
      steps: [{ ...step(question + " Rechne schriftlich.", [text(num(a * b, { unit, mistakes: atLeast4([
        mw(a + b, "Du hast addiert. Gleich große Gruppen – das ist Malnehmen.", `Es gibt ${fmt(a)} gleich große Gruppen mit je ${fmt(b)}. Statt ${fmt(b)} immer wieder zu addieren, rechnest du ${fmt(a)} · ${fmt(b)}.`, "op.mal-plus"),
        ...(b === 10 ? [mw(a, "Mal 10: Hänge eine Null an.", `${fmt(a)} · 10 bedeutet: ${fmt(a)} Zehner. Du hängst an ${fmt(a)} eine Null an.`, "ges.nullen-anhaengen"), mw(a * 100, "Nur eine Null anhängen.", "Mal 10 heißt: genau eine Null anhängen.", "ges.nullen-anhaengen")] : []),
        ...mulWhole(Math.max(a, b), Math.min(a, b)).filter((m) => m.value !== a + b)], a * b, `Mache einen Überschlag und prüfe, ob dein Ergebnis in der Nähe liegt.`) }))],
        `Ist ${fmt(a)} die Anzahl der Gruppen? Wie viele ${unit} gehören zu jeder?`,
        `${fmt(a)} · ${fmt(b)} = ${fmt(a * b)}`,
        [wl(`Es gibt ${fmt(a)} gleich große Gruppen mit je ${fmt(b)}. Das ist eine Multiplikation: ${fmt(a)} · ${fmt(b)}.`),
          ...mulAuto(a, b, `Ergebnis: **${fmt(a * b)} ${unit}**`)]),
        hintRetry: roundLead(a) * roundLead(b) !== a * b
          ? `Überschlage zuerst: ${fmt(roundLead(a))} · ${fmt(roundLead(b))} = ${fmt(roundLead(a) * roundLead(b))}. Dein genaues Ergebnis muss in der Nähe liegen.`
          : `Es gibt ${fmt(a)} Gruppen mit je ${fmt(b)}. Rechne also ${fmt(a)} · ${fmt(b)}.` }],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, RATE_CONTEXTS);
    const made = ctx.make(rng);
    const per = made.per;
    const factor = 60;
    const [one, many] = UNIT_WORD[made.bigUnit];
    const smallMany = UNIT_WORD[made.small][1];
    const smallCount = made.amount * factor;
    const total = smallCount * per;
    const zs = trailingZeros(smallCount);
    const core = smallCount / 10 ** zs;
    const pz = trailingZeros(per);
    const pCore = per / 10 ** pz;
    const zAll = zs + pz;
    return {
      context: "rate: " + ctx.key,
      intro: [text(`${made.intro} Wir betrachten ${made.amount} ${made.amount === 1 ? one : many}.`)],
      steps: [
        { ...step(`Wie viele ${smallMany} sind ${made.amount} ${many}?`, [text(`${made.amount} ${made.bigUnit} = `, num(smallCount, { unit: made.small, mistakes: [
          mw(made.amount * 100, `1 ${made.bigUnit} hat 60 ${made.small}, nicht 100.`, `Bei der Zeit ist die Umrechnungszahl 60, nicht 100: 1 ${one} = 60 ${smallMany}. Rechne also ${made.amount} · 60.`, "sw.sach-zeit"),
          mw(made.amount + 60, "Hier wird multipliziert, nicht addiert.", `Jede ${one} hat 60 ${smallMany}. Bei ${made.amount} ${many} sind es ${made.amount}-mal so viele – also ${made.amount} · 60.`, "sw.mal-statt-plus"),
          mw(made.amount * 6, "Da fehlt die Null.", `60 ist 6 Zehner. Rechne ${made.amount} · 6 und hänge die Null wieder an.`, "mul.nullen")] }))],
          `Multipliziere ${made.amount} mit ${factor}: erst ${made.amount} · 6, dann eine Null anhängen.`,
          `${made.amount} · ${factor} = ${smallCount}`,
          [wl(`1 ${one} hat 60 ${smallMany}.`), wl(`${made.amount} ${many} sind ${made.amount} · 60 = **${smallCount} ${smallMany}**.`)] ) },
        { ...step(made.question + " Rechne schriftlich.", [text(num(total, { unit: made.unit, mistakes: [
          mw(made.amount * per, `Rechne mit ${smallCount} ${smallMany}, nicht mit ${made.amount}.`, `Die Angabe ${fmt(per)} gilt pro ${UNIT_WORD[made.small][0]}. Deshalb musst du mit der Anzahl der ${smallMany} malnehmen, die du eben ausgerechnet hast.`, "sw.sach-einheit"),
          mw(smallCount + per, "Hier wird multipliziert, nicht addiert.", `In jeder ${UNIT_WORD[made.small][0]} kommt ${fmt(per)} dazu – bei ${smallCount} ${smallMany} ist das ${smallCount} · ${fmt(per)}.`, "sw.mal-statt-plus"),
          mw(total / 10, "Da fehlt eine Null am Ende.", `${smallCount} hat ${zs === 1 ? "eine Null" : `${zs} Nullen`} am Ende. Rechne ${core} · ${fmt(per)} und hänge ${zs === 1 ? "die Null" : "die Nullen"} wieder an.`, "mul.nullen"),
          ...mulWhole(Math.max(per, core), Math.min(per, core)).filter((m) => m.value !== per + core).map((m) => ({ ...m, value: m.value * 10 ** zs }))] }))],
          `Rechne ${fmt(smallCount)} · ${fmt(per)}. Welche Nullen am Ende kannst du zuletzt anhängen?`,
          `${fmt(smallCount)} · ${fmt(per)} = ${fmt(total)}`,
          [wl(`In jeder ${UNIT_WORD[made.small][0]} sind es ${fmt(per)}, in ${smallCount} ${smallMany} also ${fmt(smallCount)} · ${fmt(per)}. Lass die Nullen am Ende weg: ${core} · ${fmt(pCore)}${zAll ? ` – danach hängst du ${zAll === 1 ? "eine Null" : `${zAll} Nullen`} an` : ""}.`),
            ...mulAuto(core, pCore, `${core} · ${fmt(pCore)} = ${fmt(core * pCore)}${zAll ? `, mit ${zAll === 1 ? "der Null" : `den ${zAll} Nullen`}` : ""}: **${fmt(total)} ${made.unit}**`, true)]),
          hintRetry: `Lass die Nullen am Ende weg und rechne ${fmt(core)} · ${fmt(pCore)}.` },
      ],
    };
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    const ctx = pick(rng, INCOME_CONTEXTS);
    const A = ctx.a(rng);
    const B = ctx.b(rng);
    const valA = sumOf(A.parts.map((p) => p.n * p.price));
    const valB = sumOf(B.parts.map((p) => p.n * p.price));
    const estA = sumOf(A.parts.map((p) => roundLead(p.n) * p.price));
    const estB = sumOf(B.parts.map((p) => roundLead(p.n) * p.price));
    // Überschlag entscheidet eindeutig und richtig
    if (Math.abs(valA - valB) < Math.max(valA, valB) * 0.1 || (estA > estB) !== (valA > valB) || Math.abs(estA - estB) < Math.max(estA, estB) * 0.08) continue;
    if (Math.abs(estA - valA) > valA * 0.2 || Math.abs(estB - valB) > valB * 0.2) continue;
    const describe = (x: typeof A) => `${x.label}: ${x.parts.map((p) => `${fmt(p.n)} ${p.what} zu je ${p.price} €`).join(" und ")}`;
    const estText = (x: typeof A) => x.parts.map((p) => `${fmt(roundLead(p.n))} · ${p.price}`).join(" + ");
    const winner = valA > valB ? A.label : B.label;
    const [pa] = A.parts;
    const [b1, b2] = B.parts;
    return {
      context: "einnahmen: " + ctx.key,
      intro: [text("Zwei Veranstaltungen im Vergleich:"), text(describe(A)), text(describe(B))],
      steps: [
        step("Bei welcher Veranstaltung wurde mehr eingenommen? Entscheide mit einem Überschlag.",
          [optMistakes({ t: "choice", options: [A.label, B.label], answer: [valA > valB ? 0 : 1] }, () => ({ kind: "ue.gewohnt", message: "Rechne den Überschlag für beide Veranstaltungen noch einmal.",
            why: "Runde bei jeder Kartenart die Anzahl auf ihre höchste Stelle und nimm sie mit dem Preis mal. Bei zwei Kartenarten addierst du beide Beträge. Vergleiche dann die beiden Überschläge." }))],
          `Runde ${fmt(pa.n)} und ${fmt(b1.n)} auf ihre höchste Stelle. Multipliziere dann jede Anzahl mit ihrem Preis.`,
          `Überschlag: ${A.label} ≈ ${fmt(estA)} €, ${B.label} ≈ ${fmt(estB)} €`,
          [wl("Runde jede Anzahl auf ihre höchste Stelle und nimm sie mit dem Preis mal."),
            wl(`${A.label}: ${estText(A)} = ${fmt(estA)} €.`),
            wl(`${B.label}: ${estText(B)} = ${fmt(estB)} €.`),
            wl(`Mehr eingenommen wurde also: **${winner}**.`)]),
        step("Rechne jetzt genau.",
          [text(`${A.label}: `, num(valA, { unit: "€", mistakes: [mw(estA, "Das ist der Überschlag. Jetzt ist das genaue Ergebnis gefragt.", "Das ist dein Überschlag mit gerundeten Anzahlen. Jetzt rechnest du genau: Anzahl mal Preis, ohne zu runden.", "sw.sach-ueberschlag"),
            ...mulWhole(pa.n, pa.price).filter((m) => m.value !== pa.n + pa.price)] })),
          text(`${B.label}: `, num(valB, { unit: "€", mistakes: [
            ...B.parts.map((p) => mw(valB - p.n * p.price, `Du hast die Einnahmen für „${p.what}“ vergessen.`, `Bei „${B.label}“ gibt es zwei Kartenarten. Rechne für jede Anzahl mal Preis und addiere dann beide Beträge.`, "sw.sach-einnahmen")),
            mw((b1.n + b2.n) * b1.price, "Die beiden Kartenarten haben verschiedene Preise.", `${b1.what} und ${b2.what} zahlen unterschiedlich viel. Rechne jede Kartenart mit ihrem eigenen Preis und addiere dann.`, "sw.sach-einnahmen"),
            mw(estB, "Das ist der Überschlag. Jetzt ist das genaue Ergebnis gefragt.", "Hier rechnest du genau: Anzahl mal Preis, ohne zu runden – für beide Kartenarten, dann addieren.", "sw.sach-ueberschlag")] }))],
          `Multipliziere ${fmt(pa.n)} · ${pa.price} für ${A.label}. Rechne bei ${B.label} beide Kartenarten einzeln und addiere sie.`,
          `${A.label}: ${A.parts.map((p) => `${fmt(p.n)} · ${p.price}`).join(" + ")} = ${fmt(valA)} €; ${B.label}: ${B.parts.map((p) => `${fmt(p.n)} · ${p.price}`).join(" + ")} = ${fmt(valB)} €`,
          [wl("Rechne für jede Kartenart Anzahl mal Preis. Gibt es zwei Kartenarten, addierst du die beiden Beträge."),
            wl(`${A.label}: ${fmt(pa.n)} · ${pa.price} = **${fmt(valA)} €**.`, mulSchemaV(pa.n, pa.price, { parts: lenOf(pa.price) > 1 ? "show" : "none", result: "show", carry: lenOf(pa.price) > 1 ? "none" : "show" })),
            wl(`${B.label}: ${fmt(b1.n)} · ${b1.price} = ${fmt(b1.n * b1.price)} und ${fmt(b2.n)} · ${b2.price} = ${fmt(b2.n * b2.price)}.`),
            wl(`Zusammen: ${fmt(b1.n * b1.price)} + ${fmt(b2.n * b2.price)} = **${fmt(valB)} €**. Der Überschlag hatte recht: Mehr eingenommen wurde bei „${winner}“.`)]),
      ],
    };
  }
  return schriftlMultSach(1, rng);
}

// ===========================================================================
// Streifzug: Vedische Mathematik

function vedischMal5(level: Level, rng: Rng): Draft {
  let n: number;
  if (level === 1) n = 2 * randInt(rng, 6, 74);
  else if (level === 2) n = 2 * randInt(rng, 5, 74) + 1;
  else n = randInt(rng, 101, 999);
  if (n % 10 === 0) n += 2;
  const nFirst = rng() < 0.5;
  const task = nFirst ? `${fmt(n)} · 5` : `5 · ${fmt(n)}`;
  const intro = text(`Rechentrick: Statt mal 5 rechnest du mal 10 und halbierst dann. Berechne ${task}.`);
  const N = n * 10;
  const digitHalf = digitsOf(N).reverse().reduce((sum, d, i) => sum + Math.floor(d / 2) * 10 ** i, 0);
  const HALF = "Mal 5 ist dasselbe wie mal 10 und dann die Hälfte: 5 ist die Hälfte von 10.";
  const halfMistakes = [
    mw(N, "Das ist das Zehnfache. Jetzt noch halbieren.", `${HALF} Den ersten Teil hast du schon – jetzt fehlt noch das Halbieren.`, "ved.zehnfaches-halbieren"),
    mw(Math.floor(n / 2), "Halbiere das Zehnfache, nicht die Ausgangszahl.", `${HALF} Du hast die Ausgangszahl halbiert, aber vorher nicht mal 10 gerechnet.`, "ved.zehnfaches-halbieren"),
    mw(N * 2, "Halbieren, nicht verdoppeln.", `${HALF} Nach dem Malnehmen mit 10 teilst du durch 2.`, "ved.halbieren"),
    ...(digitHalf !== n * 5 ? [mw(digitHalf, "Beim Halbieren ist ein Rest verloren gegangen.", "Halbierst du Ziffer für Ziffer, bleibt bei einer ungeraden Ziffer ein Rest. Der gehört zur nächsten Stelle rechts dazu. Halbiere lieber in Teilen, z. B. erst die Hunderter, dann den Rest.", "ved.rest-halbieren")] : []),
  ];
  const H = N - (N % 100);
  const T = N % 100;
  const halfLine = H && T ? `Halbiere in Teilen: ${fmt(H)} : 2 = ${fmt(H / 2)} und ${T} : 2 = ${T / 2}. Zusammen: **${fmt(n * 5)}**.` : `${fmt(N)} : 2 = **${fmt(n * 5)}**.`;
  if (level >= 2) {
    // freie Kette: Das Kind schreibt seinen Weg selbst. Stufe 2 (ungerade Zahlen) mit mindestens einer Zwischenzeile, Stufe 3 darf gleich das Ergebnis schreiben.
    const plain = nFirst ? `${n} · 5` : `5 · ${n}`;
    const tex = `$${plainToTex(plain)}$`;
    return {
      intro: [text("Rechentrick: Statt mal 5 rechnest du mal 10 und halbierst dann.")],
      steps: [freeChain(level === 2 ? `Rechne ${tex} mit dem Trick. Zwischenschritte schreibst du jeweils in eine neue Zeile.` : `Rechne ${tex} mit dem Trick. Schreibe die Schritte, die du brauchst, jeweils in eine neue Zeile.`,
        plain, [`${n} · 10 : 2`, `${N} : 2`, `${n * 5}`], 0,
        "Was fällt an der 5 auf? Wie hängt sie mit der 10 zusammen?",
        `Ein möglicher erster Schritt ist ${fmt(n)} · 10 = ${fmt(N)}. Mit diesem Ergebnis rechnest du weiter.`,
        [wl(`${HALF} Also: erst mal 10, dann halbieren.`), wl(`${fmt(n)} · 10 = ${fmt(N)}.`), wl(halfLine), wl(WAY_OK)])],
    };
  }
  return {
    intro: [intro],
    steps: [
      step("Verzehnfache die Zahl.", [text(`${fmt(n)} · 10 = `, num(N, { mistakes: [
        mw(n * 100, "Mal 10 heißt: eine Null anhängen.", "Beim Malnehmen mit 10 hängst du genau eine Null an.", "ved.mal-zehn"),
        mw(n + 10, "Hier wird multipliziert, nicht addiert.", "Verzehnfachen heißt: mal 10. Dabei hängst du eine Null an.", "op.mal-plus"),
        mw(n * 5, "Das ist schon das Endergebnis – hier ist erst das Zehnfache gefragt.", "Der Trick geht in zwei Schritten: erst mal 10, dann halbieren. Hier ist nur der erste Schritt gefragt.", "ved.endergebnis-zu-frueh")] }))],
        `Wie verändert sich ${fmt(n)}, wenn du sie mit 10 malnimmst?`, `${fmt(n)} · 10 = ${fmt(n * 10)}`,
        [wl("Mal 10 heißt: eine Null anhängen."), wl(`${fmt(n)} · 10 = **${fmt(N)}**.`)]),
      { ...step("Halbiere jetzt.", [text(`${task} = ${fmt(n * 10)} : 2 = `, num(n * 5, { mistakes: halfMistakes }))],
        `Halbiere ${fmt(N)} in Teilen: zuerst die Hunderter, dann den Rest.`,
        `${fmt(n * 10)} : 2 = ${fmt(n * 5)}`,
        [wl(HALF), wl(halfLine)]),
        ...(T > 0 ? { hintRetry: `Halbiere zuerst die Hunderter: ${fmt(H)} : 2 = ${fmt(H / 2)}. Den Rest ${T} halbierst du dann auch.` } : {}) },
    ],
  };
}

function vedischKreuz(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    const lo = level === 3 ? 5 : 1;
    const hi = level === 1 ? 5 : level === 2 ? 7 : 9;
    const [z1, e1, z2, e2] = [0, 0, 0, 0].map(() => randInt(rng, lo, hi));
    const L = z1 * z2;
    const M = z1 * e2 + e1 * z2;
    const R = e1 * e2;
    const carry = M >= 10 || R >= 10;
    if (level === 1 && (L > 9 || carry)) continue;
    if (level === 2 && (!carry || L > 30)) continue;
    if (level === 3 && !(M >= 10 && R >= 10)) continue;
    const a = z1 * 10 + e1;
    const b = z2 * 10 + e2;
    const p = a * b;
    // Überträge von rechts nach links
    const r0 = R % 10;
    const c1 = Math.floor(R / 10);
    const m1 = M + c1;
    const r1 = m1 % 10;
    const c2 = Math.floor(m1 / 10);
    const carryText = carry
      ? `rechts: ${R} → ${r0} hin, ${c1} weiter; Mitte: ${M}${c1 ? ` + ${c1}` : ""} = ${m1} → ${r1} hin, ${c2} weiter; vorne: ${L}${c2 ? ` + ${c2}` : ""} = ${L + c2} → ${fmt(p)}`
      : `${L} | ${M} | ${R} → ${fmt(p)}`;
    const CROSS = `Über Kreuz heißt: die Zehnerziffer der einen Zahl mal die Einerziffer der anderen – und umgekehrt. Beide Produkte werden addiert.`;
    const ADDED = "Die Spalten entstehen durch Malnehmen, nicht durch Addieren.";
    const pMistakes: Mistake[] = carry ? [
      mw(Number(`${L}${M}${R}`), "Zweistellige Spaltenwerte darfst du nicht einfach aneinanderhängen. Nur die Einer bleiben stehen, die Zehner wandern als Übertrag nach links.", "Jede Spalte darf im Ergebnis nur eine Ziffer haben. Ist ein Wert zweistellig, bleibt die Einerziffer stehen, und die Zehnerziffer wird zur Spalte links daneben addiert – wie beim schriftlichen Addieren.", "ved.kreuz-uebertrag"),
      mw(L * 100 + (M % 10) * 10 + r0, "Die Überträge fehlen.", "Von zweistelligen Werten bleibt nur die Einerziffer stehen – die Zehnerziffer darfst du aber nicht weglassen. Sie wird als Übertrag zur Spalte links daneben addiert.", "ved.kreuz-uebertrag"),
      mw(L * 100 + (m1 % 10) * 10 + r0, "Der Übertrag aus der Mitte fehlt.", "Beginne rechts und gib jeden Übertrag nach links weiter – auch den aus der mittleren Spalte zur vorderen.", "ved.kreuz-uebertrag"),
      mw((L + Math.floor(M / 10)) * 100 + (M % 10) * 10 + r0, "Der Übertrag von rechts fehlt.", "Beginne rechts: Ist der rechte Wert zweistellig, wandert seine Zehnerziffer zur Mitte. Erst danach bearbeitest du die Mitte.", "ved.kreuz-uebertrag"),
    ] : [
      mw(L * 100 + R, "Die Mitte fehlt.", "Das Ergebnis hat drei Teile: vorne Zehner · Zehner, in der Mitte das Kreuzprodukt, hinten Einer · Einer.", "ved.kreuz-mitte"),
      mw(R * 100 + M * 10 + L, "Die Reihenfolge ist vertauscht.", "Vorne steht Zehner · Zehner, hinten Einer · Einer – so wie bei den Stellen einer Zahl.", "ved.kreuz-reihenfolge"),
      mw(L * 10 + R, "Die Mitte fehlt.", "Das Ergebnis hat drei Ziffern: vorne Zehner · Zehner, in der Mitte das Kreuzprodukt, hinten Einer · Einer.", "ved.kreuz-mitte"),
      mw(L * 10 + M, "Die hintere Stelle fehlt.", "Das Ergebnis hat drei Ziffern: vorne Zehner · Zehner, in der Mitte das Kreuzprodukt, hinten Einer · Einer.", "ved.kreuz-hinten"),
    ];
    pMistakes.push(mw(a + b, "Hier wird multipliziert, nicht addiert.", `Gesucht ist ein Produkt zweier zweistelliger Zahlen. Nutze die drei Spalten aus dem ersten Schritt.`, "op.mal-plus"));
    return {
      intro: [text(`Multipliziere ${a} · ${b} über Kreuz. Schreibe dazu die Zahlen untereinander:`), column([{ cells: shown(a) }, { cells: shown(b) }], [])],
      steps: [
        step("Berechne die drei Spalten.", [{
          t: "table",
          head: [["Zehner · Zehner"], ["über Kreuz"], ["Einer · Einer"]],
          rows: [
            [[`${z1} · ${z2}`], [`${z1} · ${e2} + ${e1} · ${z2}`], [`${e1} · ${e2}`]],
            [[num(L, { mistakes: [mw(z1 + z2, ADDED, `Links stehen die beiden Zehnerziffern – sie werden malgenommen.`, "ved.kreuz-produkt")] })],
              [num(M, { mistakes: [mw(z1 * e2, `Da fehlt noch das zweite Kreuzprodukt ${e1} · ${z2}.`, CROSS, "ved.kreuz-mitte"), mw(e1 * z2, `Da fehlt noch das zweite Kreuzprodukt ${z1} · ${e2}.`, CROSS, "ved.kreuz-mitte"),
                mw(z1 * z2 + e1 * e2, "Das ist nicht über Kreuz.", `${CROSS} Du hast Zehner mit Zehner und Einer mit Einer malgenommen.`, "ved.kreuz-produkt"),
                mw(z1 * e1 + z2 * e2, "Nimm Ziffern aus verschiedenen Zahlen mal.", `${CROSS} Du hast die beiden Ziffern derselben Zahl malgenommen.`, "ved.kreuz-produkt"),
                mw(z1 + e2 + e1 + z2, ADDED, CROSS, "ved.kreuz-produkt")] })],
              [num(R, { mistakes: [mw(e1 + e2, ADDED, `Rechts stehen die beiden Einerziffern – sie werden malgenommen.`, "ved.kreuz-produkt")] })]],
          ],
        }],
          `Bei ${a} und ${b}: Welche Ziffern sind Zehner, welche Einer? Welche Paare nimmst du über Kreuz?`,
          `${z1} · ${z2} = ${L}; ${z1} · ${e2} + ${e1} · ${z2} = ${M}; ${e1} · ${e2} = ${R}`,
          [wl(`Warum die drei Spalten? Die Ziffern stehen für Zehner und Einer: ${a} · ${b} = (${z1 * 10} + ${e1}) · (${z2 * 10} + ${e2}) = ${L * 100} + ${M * 10} + ${R}. Zehner · Zehner ergibt also Hunderter, die beiden Kreuzprodukte ergeben Zehner, Einer · Einer ergibt Einer.`),
            wl(`Links, Zehner · Zehner: ${z1} · ${z2} = **${L}**.`),
            wl(`Mitte, über Kreuz: ${z1} · ${e2} + ${e1} · ${z2} = ${z1 * e2} + ${e1 * z2} = **${M}**.`),
            wl(`Rechts, Einer · Einer: ${e1} · ${e2} = **${R}**.`)]),
        { ...step("Setze das Ergebnis zusammen.", [text(`${a} · ${b} = `, num(p, { mistakes: pMistakes }))],
          carry ? `Beginne bei ${a} · ${b} rechts: Ist ein Spaltenwert zweistellig, bleibt die Einerziffer stehen.` : `Setze die drei Werte für ${a} · ${b} von vorne nach hinten zusammen.`,
          carryText,
          carry
            ? [wl(`Beginne rechts: ${R}${R >= 10 ? ` – die ${r0} bleibt stehen, ${c1} geht als Übertrag zur Mitte.` : " bleibt stehen."}`),
              wl(`Mitte: ${M}${c1 ? ` + ${c1} = ${m1}` : ""}${m1 >= 10 ? ` – die ${r1} bleibt stehen, ${c2} geht als Übertrag nach vorne.` : " bleibt stehen."}`),
              wl(`Vorne: ${L}${c2 ? ` + ${c2} = ${L + c2}` : ""}.`),
              wl(`Zusammen: ${a} · ${b} = **${fmt(p)}**.`)]
            : [wl(`Alle drei Werte sind einstellig. Schreibe sie der Reihe nach hin: ${L} | ${M} | ${R}.`), wl(`${a} · ${b} = **${fmt(p)}**.`)]),
          hintRetry: carry
            ? `Beginne rechts: ${e1} · ${e2} = ${R}. Davon bleibt die Einerziffer stehen, die Zehnerziffer geht als Übertrag nach links.`
            : `Beginne rechts: ${e1} · ${e2} = ${R}. Dieser Wert bleibt als Einerziffer stehen, Überträge gibt es hier nicht.` },
      ],
    };
  }
  return vedischKreuz(1, rng);
}

function vedischMal11(level: Level, rng: Rng): Draft {
  const TIMES10 = (n: number) => mw(n * 10, "Das ist mal 10, nicht mal 11.", `Mal 11 ist mal 10 und noch einmal die Zahl dazu. Beim Trick kommt deshalb die Ziffernsumme in die Mitte.`, "ved.elf-zehn");
  if (level < 3) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const a = randInt(rng, 1, 9);
      const b = randInt(rng, level === 1 ? 0 : 1, 9);
      const s = a + b;
      if ((level === 1) !== (s < 10)) continue;
      const n = a * 10 + b;
      const task = rng() < 0.5 ? `${n} · 11` : `11 · ${n}`;
      const pMistakes: Mistake[] = [TIMES10(n), mw(n + 11, "Hier wird multipliziert, nicht addiert.", "Der Trick gilt für „mal 11“: vorne die erste Ziffer, in der Mitte die Ziffernsumme, hinten die zweite Ziffer.", "op.mal-plus")];
      if (level === 2) {
        pMistakes.unshift(mw(Number(`${a}${s}${b}`), "Die Summe ist zweistellig. Schreibe nur ihre Einer in die Mitte und addiere die 1 zur vorderen Ziffer.", "In der Mitte darf nur eine Ziffer stehen. Ist die Ziffernsumme 10 oder mehr, bleibt nur ihre Einerziffer in der Mitte, und die 1 wird als Übertrag zur vorderen Ziffer addiert.", "ved.elf-uebertrag"),
          mw(Number(`${a}${s - 10}${b}`), "Der Übertrag fehlt.", "Von der zweistelligen Summe bleibt nur die Einerziffer in der Mitte. Die 1 darfst du aber nicht weglassen – sie wird zur vorderen Ziffer addiert.", "ved.elf-uebertrag"));
      } else pMistakes.push(mw(Number(`${b}${s}${a}`), "Vorne und hinten sind vertauscht.", "Vorne bleibt die erste Ziffer der Zahl stehen, hinten die zweite. Nur in die Mitte kommt die Summe.", "ved.elf-vertauscht"), mw(Number(`${a}${b}${s}`), "Die Summe gehört in die Mitte.", "Die Ziffernsumme kommt zwischen die beiden Ziffern der Zahl.", "ved.elf-vertauscht"));
      return {
        intro: [text(`Rechentrick: Bei einer zweistelligen Zahl mal 11 schreibst du die Summe der beiden Ziffern in die Mitte. Berechne ${task}.`)],
        steps: [
          step("Bilde die Ziffernsumme.", [text(`${a} + ${b} = `, num(s, { mistakes: [mw(a * b, "Hier wird addiert.", "Die Ziffernsumme ist die Summe der beiden Ziffern: erste Ziffer plus zweite Ziffer.", "ved.elf-summe"), mw(n, "Gesucht ist nur die Summe der beiden Ziffern.", "Addiere die beiden Ziffern der Zahl einzeln.", "ved.elf-summe")] }))], `Addiere die Ziffern von ${n}: Welche zwei Zahlen stehen dort?`, `${a} + ${b} = ${s}`,
            [wl(`Die Ziffern von ${n} sind ${a} und ${b}.`), wl(`Ziffernsumme: ${a} + ${b} = **${s}**.`)]),
          step("Setze das Ergebnis zusammen.", [text(`${task} = `, num(n * 11, { mistakes: pMistakes }))],
            level === 1 ? `Bei ${n} kommt die Ziffernsumme in die Mitte. Welche Ziffer bleibt vorne, welche hinten?` : `Bei ${n} ist die Ziffernsumme zweistellig. Wohin wandert die Zehnerziffer?`,
            level === 1 ? `${a} | ${s} | ${b} → ${n * 11}` : `${a} | ${s} | ${b} → ${a + 1} | ${s - 10} | ${b} → ${fmt(n * 11)}`,
            level === 1
              ? [wl(`Vorne steht die ${a}, hinten die ${b}, in die Mitte kommt die Summe ${s}.`), wl(`${task} = **${n * 11}**. Probe: ${n} · 10 + ${n} = ${n * 10} + ${n} = ${n * 11}.`)]
              : [wl(`Die Summe ${s} ist zweistellig. In die Mitte kommt nur ihre Einerziffer ${s - 10}.`), wl(`Die 1 geht als Übertrag zur vorderen Ziffer: ${a} + 1 = ${a + 1}.`), wl(`${task} = **${fmt(n * 11)}**. Probe: ${n} · 10 + ${n} = ${n * 10} + ${n} = ${fmt(n * 11)}.`)]),
        ],
      };
    }
  }
  let n = randInt(rng, 101, 989);
  while (digitsOf(n)[0] + digitsOf(n)[1] < 10 && digitsOf(n)[1] + digitsOf(n)[2] < 10) n = randInt(rng, 101, 989);
  const [a, b, c] = digitsOf(n);
  const cols = [a, a + b, b + c, c];
  const p = n * 11;
  const noCarry = Number(cols.map((x) => x % 10).join(""));
  const NEIGH = "Hier werden zwei nebeneinanderstehende Ziffern addiert.";
  // Überträge von rechts
  const c3 = Math.floor((b + c) / 10);
  const d2 = (b + c) % 10;
  const s1 = a + b + c3;
  const c2 = Math.floor(s1 / 10);
  return {
    intro: [text(`Für dreistellige Zahlen mal 11: vorne die erste Ziffer, dann die Summen benachbarter Ziffern, hinten die letzte Ziffer. Berechne ${n} · 11.`)],
    steps: [
      step("Berechne die vier Stellen (noch ohne Übertrag).", [{
        t: "table",
        head: [["vorne"], ["1. + 2. Ziffer"], ["2. + 3. Ziffer"], ["hinten"]],
        rows: [[[num(a, { mistakes: [mw(a + b, "Vorne steht nur die erste Ziffer.", "Die Summen kommen in die beiden mittleren Stellen. Vorne bleibt die erste Ziffer der Zahl stehen.", "ved.elf-rand")] })],
          [num(a + b, { mistakes: [mw(a * b, "Hier wird addiert.", NEIGH, "ved.elf-summe"), mw(a + c, "Nimm die 1. und die 2. Ziffer.", NEIGH, "ved.elf-ziffern")] })],
          [num(b + c, { mistakes: [mw(b * c, "Hier wird addiert.", NEIGH, "ved.elf-summe"), mw(a + c, "Nimm die 2. und die 3. Ziffer.", NEIGH, "ved.elf-ziffern")] })],
          [num(c, { mistakes: [mw(b + c, "Hinten steht nur die letzte Ziffer.", "Die Summen kommen in die beiden mittleren Stellen. Hinten bleibt die letzte Ziffer der Zahl stehen.", "ved.elf-rand")] })]]],
      }],
        `Addiere bei ${n} jeweils zwei nebeneinanderstehende Ziffern.`,
        `${a} | ${a} + ${b} = ${a + b} | ${b} + ${c} = ${b + c} | ${c}`,
        [wl(`Vorne steht die erste Ziffer: **${a}**. Hinten die letzte: **${c}**.`),
          wl(`In der Mitte die Summen der Nachbarn: ${a} + ${b} = **${a + b}** und ${b} + ${c} = **${b + c}**.`)]),
      { ...step("Setze das Ergebnis zusammen. Denk an Überträge.", [text(`${n} · 11 = `, num(p, { mistakes: [
        mw(Number(cols.join("")), "Zweistellige Summen darfst du nicht einfach hinschreiben: Die Zehner wandern als Übertrag nach links.", "Jede Stelle darf nur eine Ziffer haben. Ist eine Summe 10 oder mehr, bleibt ihre Einerziffer stehen, und die 1 wird zur Stelle links daneben addiert – beginne rechts.", "ved.elf-uebertrag"),
        mw(noCarry, "Die Überträge fehlen.", "Von einer zweistelligen Summe bleibt nur die Einerziffer stehen. Die 1 darfst du aber nicht weglassen – sie wird zur Stelle links daneben addiert.", "ved.elf-uebertrag"),
        TIMES10(n), mw(n + 11, "Hier wird multipliziert, nicht addiert.", "Nutze die vier Stellen aus dem ersten Schritt.", "op.mal-plus")] }))],
        `Beginne bei ${n} · 11 rechts. Ist eine Summe 10 oder mehr, bleibt die Einerziffer stehen.`,
        `${cols.join(" | ")} → ${fmt(p)}`,
        [wl(`Beginne rechts: Hinten steht ${c}.`),
          wl(`Daneben ${b + c}${b + c >= 10 ? `: die ${d2} bleibt stehen, 1 geht nach links` : " – bleibt stehen"}. Dann ${c3 ? `${a + b} + 1 = ${s1}` : `${s1}`}${s1 >= 10 ? `: die ${s1 % 10} bleibt stehen, 1 geht nach links` : " – bleibt stehen"}.`),
          wl(`Vorne: ${a}${c2 ? " + 1" : ""} = ${a + c2}.`),
          wl(`${n} · 11 = **${fmt(p)}**.`)]),
        hintRetry: `Beginne rechts: Hinten steht ${c}, daneben rechnest du ${b} + ${c} = ${b + c}. Ist das zweistellig, bleibt die Einerziffer und die 1 geht nach links.` },
    ],
  };
}

export const mulBlocks: BlockDef[] = [
  block("ueberschlag-multiplikation", ueberschlagMult),
  block("ueberschlag-mult-pruefen", ueberschlagMultPruefen),
  block("schriftl-mult-einstellig", schriftlMultEinstellig),
  block("schriftl-mult-mehrstellig", schriftlMultMehrstellig),
  block("schriftl-mult-nullen", schriftlMultNullen),
  block("schriftl-mult-ableiten", schriftlMultAbleiten),
  block("schriftl-mult-fehler", schriftlMultFehler),
  block("schriftl-mult-ziffern-luecken", schriftlMultZiffernLuecken),
  block("schriftl-mult-mauer", schriftlMultMauer),
  block("schriftl-mult-sachaufgaben", schriftlMultSach),
  block("vedisch-mal-5", vedischMal5),
  block("vedisch-kreuzmultiplikation", vedischKreuz),
  block("vedisch-mal-11", vedischMal11),
];
