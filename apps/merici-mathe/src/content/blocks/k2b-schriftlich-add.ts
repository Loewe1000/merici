// Kapitel 2.6: Schriftliches Addieren (aus k2b-schriftlich.ts aufgeteilt, Verhalten unverändert).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, WorkedLine } from "../types";
import { fmt, NAMES, pick, randInt, sample, shuffle, text } from "./util-k1a";
import { matchNode } from "./util-k1b";
import { gen, rowsIn } from "./util-k2a";
import { byMethod } from "@schule/luecken/src/content/methods";
import { addBuild, addInfo, addSchema, carryCount, column, dAt, digitsOf, euro, lenOf, mod10, multiFixed, PLACE, place, roundTo, shown, singleShuffled, stepOf as step, sumOf, type Cell, type Draft, addWorked, colName, digitGapsWithWrong, mw, packLines, wl, addDigitMistakesW } from "./util-k2b";
import { addWhole, at2, block, cellsWithHoles, chance, countSolutions, estMistakes, EXACT_WHY, hybridCells, mixedChoice, num, numberWith, optMistakes, placeDat, placeName, plainNumber, plusJoin, ROUND_RULE, roundLine, roundMistakes, selW, withDigits, zerosMistake } from "./k2b-schriftlich-shared";

// ===========================================================================
// 2.6 Schriftlich addieren

// ueberschlag-addition --------------------------------------------------------

/** Kurzer Lösungsweg einer Addition, Spalte für Spalte (höchstens `max` Spalten). */
function addExplain(nums: readonly number[], max = 3): string {
  const info = addInfo(nums);
  const cols: string[] = [];
  for (let i = 0; i < Math.min(max, info.colSum.length); i++) {
    const parts = nums.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
    if (info.carryIn[i]) parts.unshift(info.carryIn[i]);
    const s = info.colSum[i];
    cols.push(`${placeName(i)}: ${parts.join(" + ")} = ${s}${s >= 10 ? ` (${s % 10} hin, ${Math.floor(s / 10)} weiter)` : ""}`);
  }
  const more = info.colSum.length > max ? " …" : "";
  return `${cols.join("; ")}${more} → ${fmt(info.sum)}`;
}

/** Fehlerhinweise für eine Zuordnung „Aufgabe → Ergebnis“: je Aufgabe die zwei Ergebnisse, die dem Überschlag am nächsten liegen */
function matchMistakes(node: Content, tasks: number[][], est: (t: number[]) => number): Content {
  if (node.t !== "match") return node;
  const values = node.right.map((r) => Number(r.replace(/\D/g, "")));
  const mistakes: { left: number; right: number; message: string; why: string; kind?: string }[] = [];
  node.left.forEach((label, i) => {
    const t = tasks.find((x) => plusJoin(x) === label);
    if (!t) return;
    const e = est(t);
    const wrong = values.map((v, j) => ({ v, j })).filter((x) => x.j !== node.answer[i]).sort((x, y) => Math.abs(x.v - e) - Math.abs(y.v - e)).slice(0, 2);
    for (const w of wrong) {
      mistakes.push({ left: i, right: w.j, kind: "ue.gewohnt", message: `Mache für ${label} einen Überschlag.`,
        why: `Runde die Zahlen und addiere im Kopf: ${label} ≈ ${fmt(e)}. Das Ergebnis ${node.right[w.j]} liegt ${Math.abs(w.v - e) > e * 0.5 ? "weit" : ""} davon weg – ein anderes Ergebnis passt besser zum Überschlag.`.replace("  ", " ") });
    }
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

function ueberschlagAddition(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b] = [0, 1].map(() => {
      let n = randInt(rng, 110, 890);
      if (n % 100 === 0 || n % 100 === 50) n += randInt(rng, 11, 39);
      return n;
    });
    const [ra, rb] = [roundTo(a, 100), roundTo(b, 100)];
    return {
      intro: [text(`Überschlage ${fmt(a)} + ${fmt(b)}.`)],
      steps: [
        { ...step("Runde beide Zahlen auf Hunderter.",
          [text(`${fmt(a)} ≈ `, num(ra, { mistakes: roundMistakes(a, 100, "Hunderter") }), `      ${fmt(b)} ≈ `, num(rb, { mistakes: roundMistakes(b, 100, "Hunderter") }))],
          `Schau bei ${fmt(a)} und ${fmt(b)} auf die Zehnerziffer. Ab 5 rundest du auf.`,
          `${fmt(a)} ≈ ${fmt(ra)}, ${fmt(b)} ≈ ${fmt(rb)}`,
          [wl(ROUND_RULE("Hunderter")), wl(roundLine(a, 100)), wl(roundLine(b, 100))]),
          hintRetry: (() => {
            const [aufA, aufB] = [dAt(a, 1) >= 5, dAt(b, 1) >= 5];
            return `Die Zehnerziffer von ${fmt(a)} ist ${dAt(a, 1)}, die von ${fmt(b)} ist ${dAt(b, 1)}. Bei ${fmt(a)} rundest du ${aufA ? "auf" : "ab"}, bei ${fmt(b)} ${aufA === aufB ? "ebenfalls " : ""}${aufB ? "auf" : "ab"}.`;
          })() },
        step("Rechne mit den gerundeten Zahlen.",
          [text(`${fmt(a)} + ${fmt(b)} ≈ ${fmt(ra)} + ${fmt(rb)} = `, num(ra + rb, { mistakes: [...estMistakes([a, b], [ra, rb], "Hunderter", "+"), zerosMistake((ra + rb) / 100, "Hunderter")] }))],
          `Wie viele Hunderter sind ${fmt(ra)} und ${fmt(rb)} zusammen?`,
          `${fmt(ra)} + ${fmt(rb)} = ${fmt(ra + rb)}`,
          [wl(`Rechne nur mit den gerundeten Zahlen: ${fmt(ra)} + ${fmt(rb)}.`),
            wl(`Das sind ${ra / 100} Hunderter + ${rb / 100} Hunderter = ${(ra + rb) / 100} Hunderter, also **${fmt(ra + rb)}**.`),
            wl(`Zum Vergleich: Genau sind es ${fmt(a + b)}. Der Überschlag liegt nah dran – so kannst du ein Ergebnis schnell prüfen.`)]),
      ],
    };
  }
  if (level === 2) {
    const thousands = rng() < 0.4;
    const unit = thousands ? 1000 : 100;
    const name = thousands ? "Tausender" : "Hunderter";
    const nums = [0, 1, 2].map(() => {
      let n = thousands ? randInt(rng, 1100, 39_000) : randInt(rng, 120, 8900);
      if (n % unit === 0) n += randInt(rng, 1, unit / 2 - 1);
      return n;
    });
    const rs = nums.map((n) => roundTo(n, unit));
    const parts: Inline[] = [`${plusJoin(nums)} ≈ `];
    nums.forEach((n, k) => { if (k) parts.push(" + "); parts.push(num(rs[k], { mistakes: roundMistakes(n, unit, name) })); });
    parts.push(" = ", num(sumOf(rs), { mistakes: estMistakes(nums, rs, name, "+", unit) }));
    return {
      steps: [{ ...step(`Mache eine Überschlagsrechnung. Runde dazu alle Zahlen auf ${name}.`, [text(...parts)],
        `Schau bei ${fmt(nums[0])} auf die Ziffer rechts neben der ${name}stelle. Ab 5 rundest du auf.`,
        `${rs.map(fmt).join(" + ")} = ${fmt(sumOf(rs))}`,
        [wl(ROUND_RULE(name)), ...nums.map((n) => wl(roundLine(n, unit))),
          wl(`Addiere die gerundeten Zahlen im Kopf: ${rs.map(fmt).join(" + ")} = **${fmt(sumOf(rs))}**. (Genau: ${fmt(sumOf(nums))})`)]),
        hintRetry: `Beginne bei ${fmt(nums[0])}: Die Ziffer rechts neben der ${name}stelle ist ${dAt(nums[0], unit === 1000 ? 2 : 1)}. Damit ${dAt(nums[0], unit === 1000 ? 2 : 1) >= 5 ? "rundest du auf" : "rundest du ab"}, bei den anderen Zahlen genauso.` }],
    };
  }
  // Stufe 3: günstig runden – welcher Überschlag liegt am nächsten am genauen Ergebnis?
  for (let attempt = 0; attempt < 200; attempt++) {
    const count = pick(rng, [3, 3, 4]);
    const up = rng() < 0.5; // alle Reste knapp unter der Mitte (Standardrunden rundet alles ab) oder knapp darüber
    const nums = Array.from({ length: count }, () => {
      const h = randInt(rng, 2, 39) * 100;
      return h + (up ? randInt(rng, 55, 75) : randInt(rng, 25, 45));
    });
    const exact = sumOf(nums);
    const combos: { vals: number[]; label: string; err: number }[] = [];
    for (let mask = 0; mask < 2 ** count; mask++) {
      const vals = nums.map((n, k) => (mask & (1 << k) ? Math.ceil(n / 100) * 100 : Math.floor(n / 100) * 100));
      combos.push({ vals, label: vals.map(fmt).join(" + "), err: Math.abs(sumOf(vals) - exact) });
    }
    combos.sort((x, y) => x.err - y.err);
    // Mehrere Kombinationen können gleich gut sein (welche Zahl man aufrundet, ist egal) – eine davon wird angeboten.
    const minErr = combos[0].err;
    const best = pick(rng, combos.filter((c) => c.err === minErr));
    const standard = combos.find((c) => c.vals.every((v, k) => v === roundTo(nums[k], 100)))!;
    if (standard.err < minErr + 40) continue;
    const others = shuffle(rng, combos.filter((c) => c !== standard && c.err >= minErr + 40)).slice(0, 2);
    if (others.length < 2) continue;
    const options = [best.label, standard.label, ...others.map((c) => c.label)];
    const bestSum = sumOf(best.vals);
    const byLabel = new Map(combos.map((c) => [c.label, c]));
    const choiceNode = optMistakes(singleShuffled(rng, best.label, options.slice(1)), (o) => {
      const c = byLabel.get(o);
      if (!c) return null;
      return o === standard.label
        ? { kind: "ue.gewohnt", message: "Das ist der gewohnte Überschlag – hier liegt er aber weiter weg.", why: `Du hast jede Zahl ganz normal gerundet. Dabei werden hier alle Zahlen ${up ? "aufgerundet" : "abgerundet"} – die Rundungsfehler addieren sich: ${o} = ${fmt(sumOf(c.vals))}, das sind ${fmt(c.err)} ${up ? "zu viel" : "zu wenig"}. Rundet man einzelne Zahlen in die andere Richtung, gleichen sich die Fehler aus.` }
        : { kind: "ue.gewohnt", message: "Rechne diesen Überschlag aus und vergleiche mit dem genauen Ergebnis.", why: `${o} = ${fmt(sumOf(c.vals))}. Das genaue Ergebnis ist ${fmt(exact)} – der Unterschied beträgt ${fmt(c.err)}. Ein anderer Überschlag liegt näher dran.` };
    });
    return {
      intro: [text(`Aufgabe: ${plusJoin(nums)}`)],
      steps: [
        step("Welcher Überschlag liegt am nächsten am genauen Ergebnis?",
          [choiceNode],
          `Runde ${fmt(nums[0])} einmal auf und einmal ab. Wie ändert sich die Summe?`,
          `${best.label} = ${fmt(bestSum)}. Das genaue Ergebnis ist ${fmt(exact)}. Wer ${up ? "alles aufrundet" : "alles abrundet"}, liegt ${fmt(standard.err)} daneben.`,
          [wl(`Beim gewohnten Runden auf Hunderter werden hier alle Zahlen ${up ? "aufgerundet" : "abgerundet"}: ${standard.label} = ${fmt(sumOf(standard.vals))}.`),
            wl(`Jede Zahl wird dabei um etwa ${up ? "30 bis 45 größer" : "25 bis 45 kleiner"}. Die Fehler addieren sich – zusammen ${fmt(standard.err)} ${up ? "zu viel" : "zu wenig"}.`),
            wl(`Besser: Einige Zahlen ${up ? "ab" : "auf"}runden, damit sich die Änderungen ausgleichen: ${best.label} = ${fmt(bestSum)}.`),
            wl(`Das genaue Ergebnis ist ${fmt(exact)}. Also liegt **${best.label}** am nächsten dran (nur ${fmt(minErr)} Unterschied).`)]),
        { ...step("Rechne diesen Überschlag aus.",
          [text(`${best.label} = `, num(bestSum, { mistakes: [mw(exact, "Das ist das genaue Ergebnis. Rechne mit den gerundeten Zahlen.", EXACT_WHY, "ue.exakt"),
            mw(sumOf(standard.vals), "Das ist der Überschlag mit gewohnt gerundeten Zahlen.", `Hier sollst du genau die Zahlen ${best.label} addieren. Einige davon sind absichtlich in die andere Richtung gerundet.`, "ue.gewohnt"),
            mw(bestSum + 100, "Prüfe die Hunderter noch einmal.", "Beim Addieren der gerundeten Zahlen hat sich ein kleiner Fehler eingeschlichen. Zähle nur die Hunderter zusammen und prüfe jeden Zwischenschritt.", "ue.stelle-pruefen"),
            mw(bestSum - 100, "Prüfe die Hunderter noch einmal.", "Beim Addieren der gerundeten Zahlen hat sich ein kleiner Fehler eingeschlichen. Zähle nur die Hunderter zusammen und prüfe jeden Zwischenschritt.", "ue.stelle-pruefen")] }))],
          `Zähle die Hunderter von ${best.label} zusammen.`,
          `${best.label} = ${fmt(bestSum)}`,
          [wl(`Zähle nur die Hunderter: ${best.vals.map((v) => v / 100).join(" + ")} = ${bestSum / 100} Hunderter.`),
            wl(`Also ${best.label} = **${fmt(bestSum)}**.`)]),
          hintRetry: `Beginne mit den ersten beiden Zahlen: ${best.vals[0] / 100} + ${best.vals[1] / 100} = ${(best.vals[0] + best.vals[1]) / 100} Hunderter. Zähle dann die übrigen Hunderter dazu.` },
      ],
    };
  }
  return ueberschlagAddition(2, rng);
}

// ueberschlag-add-pruefen --------------------------------------------------------

/** Summanden (2–3) mit Summe ungefähr im Bereich lo…hi */
function summandsFor(rng: Rng, lo: number, hi: number, count: number): number[] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const target = randInt(rng, lo, hi);
    const nums: number[] = [];
    let rest = target;
    for (let k = 0; k < count - 1; k++) {
      const part = randInt(rng, Math.max(12, Math.floor(rest * 0.15)), Math.floor(rest * 0.7));
      nums.push(part);
      rest -= part;
    }
    nums.push(rest);
    if (nums.every((n) => n >= 12 && n % 10 !== 0)) return shuffle(rng, nums);
  }
  return [lo, 13];
}

function ueberschlagAddPruefen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const bands: [number, number][] = [[400, 990], [1100, 2600], [4000, 9500], [11_000, 30_000]];
    const tasks = bands.map(([lo, hi]) => summandsFor(rng, lo, hi, pick(rng, [2, 2, 3])));
    const pairs = tasks.map((t) => ({ left: plusJoin(t), right: fmt(sumOf(t)) }));
    const node = matchNode(rng, shuffle(rng, pairs));
    const rough = (n: number) => roundTo(n, n >= 10_000 ? 1000 : 100);
    const est = (t: number[]) => sumOf(t.map(rough));
    return {
      steps: [step("Ordne jeder Aufgabe das passende Ergebnis zu. Entscheide mit einem Überschlag.",
        [matchMistakes(node, tasks, est)],
        `Runde ${plusJoin(tasks[0])} auf Hunderter. Wie groß wird die Summe ungefähr?`,
        pairs.map((p) => `${p.left} = ${p.right}`).join("; "),
        [wl("Runde jede Zahl auf Hunderter (große Zahlen auf Tausender) und addiere im Kopf. Dann siehst du, wie groß das Ergebnis ungefähr ist."),
          ...[...tasks].sort((x, y) => sumOf(x) - sumOf(y)).map((t) => wl(`${plusJoin(t)} ≈ ${t.map((n) => fmt(rough(n))).join(" + ")} = ${fmt(est(t))} → passt zu **${fmt(sumOf(t))}**.`)),
          wl("Die Ergebnisse sind verschieden groß – schon an der Anzahl der Stellen erkennst du, welches passt.")])],
    };
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const base = randInt(rng, 2, 8) * 1000;
      const tasks = [0, 1, 2].map(() => summandsFor(rng, base, base + 1900, pick(rng, [2, 3])));
      const sums = tasks.map(sumOf);
      const sorted = [...sums].sort((a, b) => a - b);
      if (sorted[1] - sorted[0] < 400 || sorted[2] - sorted[1] < 400) continue;
      // Überschlag (auf Hunderter) jeder Aufgabe liegt am nächsten an ihrer eigenen Summe
      const est = tasks.map((t) => sumOf(t.map((n) => roundTo(n, 100))));
      const ok = est.every((e, k) => sums.every((s, j) => j === k || Math.abs(e - sums[k]) < Math.abs(e - s)));
      if (!ok) continue;
      const pairs = tasks.map((t) => ({ left: plusJoin(t), right: fmt(sumOf(t)) }));
      const node = matchNode(rng, shuffle(rng, pairs));
      return {
        steps: [step("Ordne jeder Aufgabe das passende Ergebnis zu. Entscheide mit einem Überschlag.",
          [matchMistakes(node, tasks, (t) => sumOf(t.map((n) => roundTo(n, 100))))],
          `Runde ${plusJoin(tasks[0])} auf Hunderter. Welches Ergebnis liegt dann am nächsten?`,
          tasks.map((t, k) => `${plusJoin(t)} ≈ ${fmt(est[k])}, genau ${fmt(sums[k])}`).join("; "),
          [wl("Die Ergebnisse haben alle gleich viele Stellen. Runde deshalb genauer, nämlich auf Hunderter, und addiere im Kopf."),
            ...tasks.map((t, k) => wl(`${plusJoin(t)} ≈ ${t.map((n) => fmt(roundTo(n, 100))).join(" + ")} = ${fmt(est[k])} → am nächsten liegt **${fmt(sums[k])}**.`))])],
      };
    }
    return ueberschlagAddPruefen(1, rng);
  }
  // Stufe 3: nur die Einerziffer ist falsch
  const count = 4;
  const wrongCount = pick(rng, [1, 2, 2]);
  const wrongIdx = sample(rng, [0, 1, 2, 3], wrongCount);
  const lines: string[] = [];
  const explain: string[] = [];
  const worked: WorkedLine[] = [wl("Ein Überschlag hilft hier nicht – alle Ergebnisse haben ungefähr die richtige Größe. Prüfe deshalb die Einerziffer: Sie hängt nur von den Einerziffern der Summanden ab.")];
  const units: number[][] = [];
  for (let k = 0; k < count; k++) {
    const nums = summandsFor(rng, 900, 30_000, pick(rng, [2, 3]));
    const s = sumOf(nums);
    let shownSum = s;
    if (wrongIdx.includes(k)) {
      const shift = pick(rng, [-2, -1, 1, 2, 3]);
      shownSum = s - dAt(s, 0) + mod10(dAt(s, 0) + shift);
    }
    lines.push(`${plusJoin(nums)} = ${fmt(shownSum)}`);
    const u = nums.map((n) => dAt(n, 0));
    units.push(u);
    explain.push(`${String.fromCharCode(97 + k)}) ${u.join(" + ")} = ${sumOf(u)} → Einer ${dAt(s, 0)}${wrongIdx.includes(k) ? " (falsch)" : ""}`);
    worked.push(wl(`${String.fromCharCode(97 + k)}) ${u.join(" + ")} = ${sumOf(u)}, die Einerziffer muss ${dAt(s, 0)} sein. Angegeben ist ${dAt(shownSum, 0)} – ${wrongIdx.includes(k) ? "**falsch**" : "passt"}.`));
  }
  const labeled = lines.map((l, k) => `${String.fromCharCode(97 + k)})  ${l}`);
  return {
    steps: [step("Welche Ergebnisse sind falsch? Wähle alle falschen aus, ohne genau zu rechnen.",
      [optMistakes(multiFixed(labeled, wrongIdx), (_, k) => ({
        kind: "ue.falsche-rechnung", message: `Prüfe bei ${String.fromCharCode(97 + k)}) noch einmal die Einerziffer.`,
        why: `Addiere bei ${String.fromCharCode(97 + k)}) nur die Einerziffern der Summanden (${units[k].join(" + ")}) und vergleiche die Einerziffer dieser Summe mit der letzten Ziffer des angegebenen Ergebnisses. Stimmen sie überein, ist an der Einerziffer nichts auszusetzen – mit dieser Probe kannst du die Rechnung also nicht als falsch erkennen.`,
      }), () => ({ kind: "ue.falsche-rechnung", message: "Es ist noch eine falsche Rechnung dabei.", why: "Prüfe bei jeder Rechnung die Einerziffer: Addiere nur die Einerziffern der Summanden und vergleiche mit der letzten Ziffer des Ergebnisses." }))],
      `Addiere bei a) nur die Einerziffern ${units[0].join(" + ")}. Welche letzte Ziffer gehört zum Ergebnis?`,
      explain.join("; "),
      worked)],
  };
}

/** Arbeitsauftrag der Rechenaufgaben mit Übertrags-Kästchen: Der Übertrag ist freiwillig und kommt dorthin, wo das Verfahren ihn verlangt (Verfahrenswahl add) */
const CARRY_NOTE_INSTRUCTION = (): string => byMethod<"add", string>("add", {
  unten: "Addiere schriftlich. Den Übertrag kannst du in das kleine Kästchen unter der nächsten Spalte schreiben.",
  oben: "Addiere schriftlich. Den Übertrag kannst du in das kleine Kästchen oben über der nächsten Spalte schreiben.",
});

// schriftl-add-zwei --------------------------------------------------------

function schriftlAddZwei(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = numberWith(3, (i) => randInt(rng, i === 2 ? 1 : 0, 7));
    const b = numberWith(3, (i) => randInt(rng, i === 2 ? 1 : 0, 9 - dAt(a, i)));
    const nums = shuffle(rng, [a, b]);
    return {
      steps: [{ ...step("Addiere schriftlich.", [addBuild(nums, { carry: "none", result: "gap", why: true })],
        `Welche Summe ergeben die Einer von ${fmt(nums[0])} und ${fmt(nums[1])}?`,
        addExplain(nums),
        addWorked(nums)),
        hintRetry: (() => { const e0 = dAt(nums[0], 0), e1 = dAt(nums[1], 0), es = e0 + e1; return `Beginne bei den Einern: ${e0} + ${e1} = ${es}. ${es >= 10 ? "Wie viel bleibt in der Einerstelle?" : `Schreibe die ${es} in die Einerstelle.`}`; })() }],
    };
  }
  for (let attempt = 0; attempt < 300; attempt++) {
    const nums = level === 2
      ? [plainNumber(rng, 4), plainNumber(rng, pick(rng, [3, 4, 4]))]
      : [plainNumber(rng, pick(rng, [5, 6, 6])), plainNumber(rng, pick(rng, [2, 3, 4]))];
    const info = addInfo(nums);
    if (carryCount(info) < (level === 2 ? 2 : 3)) continue;
    const ordered = shuffle(rng, nums);
    return {
      steps: [{ ...step(CARRY_NOTE_INSTRUCTION(),
        [addBuild(ordered, { carry: "none", result: "gap", why: true })],
        level === 2
          ? `Welche Summe ergeben die Einer von ${fmt(ordered[0])} und ${fmt(ordered[1])}?`
          : `Addiere zuerst die Einer von ${fmt(ordered[0])} und ${fmt(ordered[1])}. Wie viel bleibt im Kästchen, wie viel geht weiter?`,
        addExplain(ordered),
        addWorked(ordered)), keyInstruction: "Addiere schriftlich.",
        hintRetry: (() => { const e0 = dAt(ordered[0], 0), e1 = dAt(ordered[1], 0), es = e0 + e1; return es >= 10 ? `Beginne bei den Einern: ${e0} + ${e1} = ${es}. Wie viel bleibt in der Einerstelle, wie viel geht weiter?` : `Beginne bei den Einern: ${e0} + ${e1} = ${es}. Hier entsteht kein Übertrag, schreibe die ${es} in die Einerstelle.`; })() }],
    };
  }
  return schriftlAddZwei(1, rng);
}

// schriftl-add-mehrere --------------------------------------------------------

function schriftlAddMehrere(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 300; attempt++) {
    let nums: number[];
    if (level === 1) nums = [plainNumber(rng, 3), plainNumber(rng, pick(rng, [3, 4])), plainNumber(rng, pick(rng, [2, 3]))];
    else if (level === 2) nums = Array.from({ length: randInt(rng, 4, 5) }, () => plainNumber(rng, pick(rng, [3, 3, 4, 4, 2])));
    else nums = [plainNumber(rng, 6), plainNumber(rng, 6), plainNumber(rng, pick(rng, [5, 6])), plainNumber(rng, pick(rng, [4, 5])), plainNumber(rng, pick(rng, [3, 4])), plainNumber(rng, pick(rng, [2, 3]))];
    const info = addInfo(nums);
    if (level >= 2 && !info.carryIn.some((c) => c >= 2)) continue;
    if (carryCount(info) < 2) continue;
    const ordered = shuffle(rng, nums);
    return {
      steps: [{ ...step(level === 1 ? CARRY_NOTE_INSTRUCTION() + " Im Tipp siehst du, wo sie stehen." : CARRY_NOTE_INSTRUCTION(),
        [addBuild(ordered, { carry: level === 1 ? "show" : "none", result: "gap", why: true })],
        level < 3 ? `Welche Summe ergeben die Einerziffern von ${plusJoin(ordered)}?` : `Addiere die Einerziffern ${ordered.map((n) => dAt(n, 0)).join(" + ")}. Wie viel gehört in die Spalte, wie viel nach links?`,
        addExplain(ordered, 2),
        addWorked(ordered, { intro: `Schreibe alle ${ordered.length} Zahlen stellengerecht untereinander und addiere Spalte für Spalte von rechts nach links. Bei vielen Summanden kann der Übertrag auch 2 oder mehr sein.` })),
        keyInstruction: level === 1 ? byMethod<"add", string>("add", { unten: "Addiere schriftlich. Die Überträge stehen schon als Hilfe da.", oben: "Addiere schriftlich. Die Überträge stehen schon oben als Hilfe da." }) : "Addiere schriftlich.",
        ...(info.colSum[0] >= 10 ? { hintRetry: `Einer zuerst: ${ordered.map((n) => dAt(n, 0)).join(" + ")} = ${info.colSum[0]}. Einerziffer in die Spalte, Übertrag nach links.` } : {}),
        // Stufe 1 geführt: Der Tipp zeigt, wo die Überträge stehen (früher fest im Gitter)
        ...(level === 1 ? { hintShow: [addSchema(ordered, { carry: "show", result: "show", rowCells: [...ordered.map(() => null), []] })] } : {}) }],
    };
  }
  return schriftlAddMehrere(1, rng);
}

// schriftl-add-fehler --------------------------------------------------------

/** Spalten, in denen ein vergessener Übertrag nur diese eine Ziffer verändert */
function safeCarryColumns(colSum: number[], carryIn: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < colSum.length; i++) {
    if (carryIn[i] > 0 && Math.floor((colSum[i] - carryIn[i]) / 10) === Math.floor(colSum[i] / 10) && colSum[i] - carryIn[i] >= 0) out.push(i);
  }
  return out;
}

function schriftlAddFehler(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const nums = level === 3
      ? [plainNumber(rng, pick(rng, [4, 5])), plainNumber(rng, 4), ...(rng() < 0.5 ? [plainNumber(rng, 3)] : [])]
      : [plainNumber(rng, 4), plainNumber(rng, pick(rng, [3, 4]))];
    const info = addInfo(nums);
    const sumLen = lenOf(info.sum);
    // Stufe 2: drei Fehlerarten im Wechsel; Stufe 1: vergessener Übertrag oder verrechnete Spalte (auch in der Einerspalte)
    const variant = level === 2 ? pick(rng, ["align", "carry", "slip"] as const) : level === 1 ? (chance(rng, 0.6) ? "carry" : "slip") : "both";
    if (level === 2 && variant === "align") {
      // nicht stellengerecht: die kürzere Zahl steht linksbündig
      const [big, small] = [...nums].sort((a, b) => b - a);
      const shift = lenOf(big) - lenOf(small);
      if (shift < 1) continue;
      const wrongSum = big + small * 10 ** shift;
      const rightInfo = addInfo([big, small]);
      const wrongCols = Array.from({ length: lenOf(wrongSum) }, (_, i) => i).filter((i) => dAt(wrongSum, i) !== dAt(rightInfo.sum, i));
      const w = Math.max(lenOf(wrongSum), lenOf(big));
      const wrongSchema = column([
        { cells: place(w, w - 1, shown(big)) },
        { op: "+", cells: place(w, w - 1 - shift, shown(small)) },
        { cells: place(w, w - 1, shown(wrongSum)) },
      ], [1]);
      const name = pick(rng, NAMES);
      const choiceNode = mixedChoice(rng, "Die Zahlen stehen nicht stellengerecht untereinander.", [
        { text: "Ein Übertrag wurde vergessen.", kind: "wo.fehlerart-bestimmen", message: "Prüfe die Spalten mit Übertrag – fehlt dort wirklich einer?", why: `Rechne bei ${name} jede Spalte nach, in der die Summe größer als 9 ist: Wurde der Übertrag in der nächsten Spalte mitgezählt? Wenn ja, steckt der Fehler woanders.` },
        { text: "In einer Spalte wurde falsch zusammengezählt.", kind: "wo.fehlerart-bestimmen", message: `Rechne die Spalten nach, so wie sie bei ${name} stehen.`, why: `Addiere jede Spalte genau so, wie die Ziffern bei ${name} untereinanderstehen. Stimmt dann jede Ergebnisziffer, wurde richtig gerechnet – der Fehler muss dann woanders liegen.` },
      ]);
      const rawResult = digitGapsWithWrong(rightInfo.sum, [mw(wrongSum, "Das ist das falsche Ergebnis von oben.", `Oben steht ${fmt(small)} zu weit links. Rechne neu, mit Einern unter Einern.`, "sw.ergebnis-oben")], (i, d) => addDigitMistakesW([big, small], rightInfo, i, d));
      const resultCells = wrongCols.every((i) => i < lenOf(rightInfo.sum)) ? hybridCells(rawResult, rightInfo.sum, wrongCols) : rawResult;
      return {
        intro: [text(`${name} hat ${fmt(big)} + ${fmt(small)} schriftlich gerechnet:`), wrongSchema],
        steps: [
          step(`Was hat ${name} falsch gemacht?`, [choiceNode],
            `Prüfe bei ${name}, wie ${fmt(big)} und ${fmt(small)} untereinanderstehen. Rechne dann jede Spalte so nach, wie sie dasteht.`,
            `${fmt(small)} wurde zu weit links geschrieben. Die Einer ${dAt(small, 0)} gehören unter die Einer ${dAt(big, 0)}.`,
            [wl("Schau zuerst, ob die Zahlen stellengerecht untereinanderstehen – Einer unter Einern, Zehner unter Zehnern."),
              wl(`Die Einerziffer ${dAt(small, 0)} von ${fmt(small)} steht bei ${name} unter der ${PLACE[shift]}ziffer ${dAt(big, shift)} von ${fmt(big)}. Die Zahl ${fmt(small)} steht also ${shift === 1 ? "eine Stelle" : `${shift} Stellen`} zu weit links.`),
              wl(`So wurde in Wahrheit ${fmt(small * 10 ** shift)} statt ${fmt(small)} addiert. Die Spalten selbst sind richtig gerechnet.`),
              wl("Der Fehler: **Die Zahlen stehen nicht stellengerecht untereinander.**")]),
          step("Rechne richtig.", [addSchema([big, small], { carry: "none", result: "show", rowCells: [null, null, resultCells] })],
            `Schreibe ${fmt(small)} unter ${fmt(big)}, die Einer unter die Einer.`,
            addExplain([big, small]),
            addWorked([big, small], { intro: `Jetzt stehen die Zahlen rechtsbündig: Die Einer ${dAt(small, 0)} stehen unter den Einern ${dAt(big, 0)}. Rechne Spalte für Spalte von rechts.` })),
        ],
      };
    }
    const safe = safeCarryColumns(info.colSum, info.carryIn);
    if (variant !== "slip" && safe.length < 1) continue;
    const wrongDigits = digitsOf(info.sum).reverse();
    const kidCarries = [...info.carryIn];
    let carryCol = -1;
    let slipCol = -1;
    if (variant !== "slip") {
      carryCol = pick(rng, safe);
      wrongDigits[carryCol] = mod10(wrongDigits[carryCol] - info.carryIn[carryCol]);
      kidCarries[carryCol] = 0;
    }
    if (variant !== "carry") {
      const others = Array.from({ length: Math.max(...nums.map(lenOf)) }, (_, i) => i).filter((i) => i !== carryCol);
      slipCol = pick(rng, others);
      wrongDigits[slipCol] = mod10(wrongDigits[slipCol] + pick(rng, [1, -1, 2]));
    }
    const errCols = [carryCol, slipCol].filter((i) => i >= 0).sort((x, y) => x - y);
    const errCol = carryCol >= 0 ? carryCol : slipCol;
    const wrong = Number([...wrongDigits].reverse().join(""));
    if (wrong === info.sum || lenOf(wrong) !== sumLen) continue;
    const name = pick(rng, NAMES);
    const wrongSchema = addSchema(nums, { carry: "show", result: { wrong }, shownCarries: kidCarries });
    const colCalc = (i: number) => {
      const ds = nums.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
      const c = info.carryIn[i];
      if (!ds.length) return `nur der Übertrag ${c}`;
      if (ds.length === 1 && !c) return `nur die ${ds[0]}`;
      const terms = [...ds, ...(c ? [`Übertrag ${c}`] : [])];
      const s = info.colSum[i];
      return `${terms.join(" + ")} = ${s}${i < sumLen - 1 && s >= 10 ? `, also Ziffer ${s % 10}` : ""}`;
    };
    const fine = (i: number) => ({ kind: "wo.spalte-richtig", message: `Bei den ${placeDat(i)} stimmt die Ziffer.`,
      why: `Rechne die ${colName(i)} selbst nach: ${colCalc(i)}. Genau diese Ziffer steht auch bei ${name}. Hier ist also kein Fehler – prüfe die anderen Spalten der Reihe nach von rechts.` });
    const checkLines = packLines(Array.from({ length: sumLen }, (_, i) => `**${PLACE[i]}:** ${colCalc(i)}. Bei ${name} steht ${wrongDigits[i]} – ${wrongDigits[i] === dAt(info.sum, i) ? "passt" : "**falsch**"}.`), 4).map((t) => wl(t));
    const errText = (col: number) => (col === carryCol
      ? byMethod<"add", string>("add", {
        unten: `Dort wurde der Übertrag ${info.carryIn[col]} aus der ${colName(col - 1)} vergessen.`,
        oben: `Dort wurde der Übertrag ${info.carryIn[col]} aus der ${colName(col - 1)} vergessen – oben über der ${colName(col)} fehlt er.`,
      })
      : "Dort wurde falsch zusammengezählt.");
    const findStep = level === 1
      ? step("In welcher Spalte steckt der Fehler?", [text("Fehler bei den ", selW(Array.from({ length: sumLen }, (_, i) => placeDat(i)), errCol, (_, i) => fine(i)))],
        `Rechne bei ${name} zuerst die Einer von ${plusJoin(nums)} nach. Stimmt die Ziffer?`,
        errCol === carryCol ? `Bei den ${placeDat(errCol)} fehlt der Übertrag ${info.carryIn[errCol]} aus der Spalte rechts daneben.` : `Bei den ${placeDat(errCol)} wurde falsch zusammengezählt.`,
        [wl(`Rechne selbst Spalte für Spalte von rechts nach links und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
          wl(`Der Fehler steckt **bei den ${placeDat(errCol)}**: ${errText(errCol)}`)])
      : level === 2
        ? step(`Was hat ${name} falsch gemacht?`,
          [mixedChoice(rng, variant === "carry" ? "Ein Übertrag wurde vergessen." : "In einer Spalte wurde falsch zusammengezählt.", [
            ...(variant === "carry" ? [] : [{ text: "Ein Übertrag wurde vergessen.", kind: "wo.fehlerart-bestimmen", message: "Prüfe die Spalten mit Übertrag – fehlt dort wirklich einer?", why: byMethod<"add", string>("add", {
              unten: `Rechne bei ${name} jede Spalte nach, in der die Summe größer als 9 ist: Wurde der Übertrag in die nächste Spalte geschrieben und mitgezählt? Vergleiche mit dem Ergebnis von ${name}.`,
              oben: `Rechne bei ${name} jede Spalte nach, in der die Summe größer als 9 ist: Steht der Übertrag oben über der nächsten Spalte, und wurde er mitgezählt? Vergleiche mit dem Ergebnis von ${name}.`,
            }) }]),
            ...(variant === "slip" ? [] : [{ text: "In einer Spalte wurde falsch zusammengezählt.", kind: "wo.fehlerart-bestimmen", message: `Rechne die Spalten nach, so wie sie bei ${name} stehen.`, why: `Addiere jede Spalte genau so, wie die Ziffern bei ${name} untereinanderstehen, und vergleiche mit ${gen(name)} Ziffer.` }]),
            { text: "Die Zahlen stehen nicht stellengerecht untereinander.", kind: "wo.fehlerart-bestimmen", message: "Stehen die Zahlen stellengerecht untereinander?", why: `Hier stehen die Zahlen rechtsbündig – Einer unter Einern. Rechne deshalb die Spalten selbst nach und suche dort den Fehler.` },
          ])],
          `Stehen bei ${name} die Einer von ${plusJoin(nums)} untereinander? Rechne dann die Spalten nach.`,
          variant === "carry" ? `Bei den ${placeDat(errCol)} fehlt der Übertrag ${info.carryIn[errCol]} aus der Spalte rechts daneben.` : `Bei den ${placeDat(errCol)} wurde falsch zusammengezählt.`,
          [wl(`Rechne selbst Spalte für Spalte von rechts nach links und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
            wl(`Der Fehler: **${variant === "carry" ? "Ein Übertrag wurde vergessen." : "In einer Spalte wurde falsch zusammengezählt."}** ${errText(errCol)}`)])
        : step("In welchen Spalten ist die Ergebnisziffer falsch? Wähle alle aus.",
        [optMistakes(multiFixed(Array.from({ length: sumLen }, (_, i) => placeName(sumLen - 1 - i)), errCols.map((i) => sumLen - 1 - i)), (_, k) => fine(sumLen - 1 - k), () => ({ kind: "wo.weitere-spalte", message: "In einer weiteren Spalte stimmt die Ziffer nicht.", why: `Rechne jede Spalte selbst nach – mit Übertrag – und vergleiche mit dem Ergebnis von ${name}. Ein Fehler kann auch die Spalte links daneben verändern.` }))],
        `Prüfe bei ${name} die Einer von ${plusJoin(nums)} und dann die Zehner. Welche Ziffern stimmen nicht?`,
        `Falsch sind die ${errCols.map(placeName).join(" und die ")}: Bei den ${placeDat(carryCol)} fehlt der Übertrag ${info.carryIn[carryCol]}, bei den ${placeDat(slipCol)} wurde falsch zusammengezählt.`,
        [wl(`Rechne selbst Spalte für Spalte von rechts nach links und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
          wl(`Falsch sind die **${errCols.map(placeName).join(" und die ")}**: Bei den ${placeDat(carryCol)} fehlt der Übertrag, bei den ${placeDat(slipCol)} wurde falsch zusammengezählt.`)]);
    return {
      intro: [text(`${name} hat ${plusJoin(nums)} schriftlich gerechnet:`), wrongSchema],
      steps: [
        findStep,
        { ...step("Rechne richtig.", [addSchema(nums, { carry: "none", result: "show",
          rowCells: [...nums.map(() => null), hybridCells(digitGapsWithWrong(info.sum, [mw(wrong, "Das ist das falsche Ergebnis von oben.", `In der Rechnung von ${name} steckt ein Fehler. Rechne jede Spalte selbst und denke an alle Überträge.`, "sw.ergebnis-oben")], (i, d) => addDigitMistakesW(nums, info, i, d)), info.sum, errCols)] })],
          `Rechne ${plusJoin(nums)} neu. Wo entsteht ein Übertrag, und wo zählst du ihn mit?`,
          addExplain(nums),
          addWorked(nums)),
          hintRetry: info.colSum[0] >= 10
            ? `Einer zuerst: ${nums.map((n) => dAt(n, 0)).join(" + ")} = ${info.colSum[0]}. Daraus nimmst du den Übertrag in die Zehnerstelle mit.`
            : `Die Einer von ${plusJoin(nums)} ergeben zusammen weniger als 10, hier gibt es keinen Übertrag. Rechne dann die Zehner.` },
      ],
    };
  }
  return schriftlAddFehler(1, rng);
}

// schriftl-add-ziffern-luecken --------------------------------------------------------

/** Herleitung des Symbolrätsels Spalte für Spalte */
function symbolLines(nums: number[], s: number, toCells: (n: number) => Cell[], SYM: string[], vals: number[]): string[] {
  const info = addInfo(nums);
  const known = new Set<string>();
  const lines: string[] = [];
  for (let i = 0; i < lenOf(s); i++) {
    const chars = [...nums, s].map((n) => (lenOf(n) > i ? String(toCells(n)[lenOf(n) - 1 - i]) : null));
    const [p, q, r] = chars;
    const c = info.carryIn[i];
    const terms = [p, q].filter((x) => x !== null) as string[];
    const expr = `${terms.join(" + ")}${c ? ` + Übertrag ${c}` : ""}`;
    const fresh = SYM.filter((sym, k) => chars.includes(sym) && !known.has(sym) && vals[k] !== undefined);
    fresh.forEach((sym) => known.add(sym));
    const head = `**${PLACE[i]}:**`;
    if (!terms.length) { lines.push(`${head} nur der Übertrag → vorne ${r}.`); continue; }
    lines.push(fresh.length
      ? `${head} ${expr} muss auf ${r} enden → ${fresh.map((sym) => `${sym} = ${vals[SYM.indexOf(sym)]}`).join(", ")}${fresh.length > 1 ? " (nur diese Kombination passt auch in den anderen Spalten)" : ""}.`
      : `${head} ${expr} = ${info.colSum[i]} – passt.`);
  }
  return lines;
}

function summandHoleMistakes(nums: readonly number[], info: ReturnType<typeof addInfo>, k: number, i: number, x: number): Mistake[] {
  const others = nums.filter((n, j) => j !== k && lenOf(n) > i).map((n) => dAt(n, i));
  const c = info.carryIn[i];
  const known = sumOf(others) + c;
  const r = dAt(info.sum, i);
  const col = colName(i);
  const out: Mistake[] = [];
  if (c > 0) out.push(mw(mod10(x + c), at2(i, "Denk an den Übertrag aus der Spalte rechts."),
    `In der ${col} kommt noch der Übertrag aus der ${colName(i - 1)} dazu. Die fehlende Ziffer, die anderen Ziffern der Spalte und der Übertrag ergeben zusammen die Spaltensumme – die muss auf ${r} enden.`, "sl.uebertrag-spalte"));
  if (c === 0 && i > 0) out.push(mw(mod10(x - 1), at2(i, "In diese Spalte kommt kein Übertrag."),
    `In der ${colName(i - 1)} ist die Summe kleiner als 10. Dann gibt es für die ${col} keinen Übertrag – rechne hier nur mit den Ziffern der Spalte.`, "sl.kein-uebertrag"));
  if (known > r && known - r !== x) out.push(mw(known - r, at2(i, "Die Spalte muss hier 10 oder mehr ergeben."),
    `Die bekannten Ziffern${c ? " mit Übertrag" : ""} ergeben schon mehr als die Ziffer unten. Die Spaltensumme muss also die nächste Zahl über 10 sein, die auf ${r} endet – und nach links geht ein Übertrag.`, "sl.spalte-zehn"));
  const used = new Set(out.map((m) => m.value));
  const v = used.has(mod10(x + 1)) ? mod10(x - 1) : mod10(x + 1);
  out.push(mw(v, at2(i, "Prüfe deine Ergänzung in dieser Spalte."), `Rechne in der ${col} noch einmal nach: Die bekannten Ziffern${c ? " und der Übertrag" : ""} plus deine Ziffer müssen eine Zahl ergeben, die auf ${r} endet.`, "sl.ergaenzung"));
  return out;
}

function schriftlAddZiffernLuecken(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 500; attempt++) {
    if (level === 1) {
      const nums = [plainNumber(rng, pick(rng, [3, 4])), plainNumber(rng, pick(rng, [3, 4])), ...(rng() < 0.4 ? [plainNumber(rng, 3)] : [])];
      const info = addInfo(nums);
      const sl = lenOf(info.sum);
      const holes = sample(rng, Array.from({ length: sl }, (_, i) => i), Math.min(sl - 1, randInt(rng, 2, 3)));
      const hintCol = Array.from({ length: info.colSum.length }, (_, i) => i).find((i) => info.colSum[i] >= 10);
      const hintTerms = hintCol === undefined ? [] : [...nums.filter((n) => lenOf(n) > hintCol).map((n) => dAt(n, hintCol)), ...(info.carryIn[hintCol] ? [info.carryIn[hintCol]] : [])];
      return {
        steps: [{ ...step("Ergänze die fehlenden Ziffern im Ergebnis.",
          [addSchema(nums, { carry: "none", result: "show", rowCells: [...nums.map(() => null), cellsWithHoles(info.sum, holes, (i, d) => addDigitMistakesW(nums, info, i, d))] })],
          `Beginne bei den Einern von ${plusJoin(nums)}. Welchen Übertrag brauchst du für die Zehner?`,
          addExplain(nums),
          addWorked(nums, { intro: "Rechne die Addition ganz normal Spalte für Spalte – auch dort, wo die Ziffer schon dasteht. Nur so bekommst du alle Überträge." })),
          ...(hintCol === undefined ? {} : { hintRetry: `Beginne bei den ${placeDat(hintCol)}: ${hintTerms.join(" + ")} = ${info.colSum[hintCol]}. Hier geht ein Übertrag in die nächste Spalte.` }) }],
      };
    }
    if (level === 2) {
      const nums = pick(rng, [2, 2, 3]) === 2 ? [plainNumber(rng, 4), plainNumber(rng, 4)] : [plainNumber(rng, 4), plainNumber(rng, 3), plainNumber(rng, 3)];
      const info = addInfo(nums);
      if (carryCount(info) < 1) continue;
      const maxLen = Math.max(...nums.map(lenOf));
      const cols = sample(rng, Array.from({ length: maxLen }, (_, i) => i), randInt(rng, 2, 3));
      const holes: number[][] = nums.map(() => []);
      for (const i of cols) {
        const rows = nums.map((n, k) => (lenOf(n) > i ? k : -1)).filter((k) => k >= 0);
        holes[pick(rng, rows)].push(i);
      }
      // eindeutig? (Stelle ganz links darf nicht 0 sein)
      const flat = holes.flatMap((h, k) => h.map((i) => ({ k, i })));
      const count = countSolutions(flat.length, (vals) => {
        const trial = nums.map((n, k) => withDigits(n, holes[k], flat.map((f, idx) => (f.k === k ? vals[idx] : -1)).filter((v) => v >= 0)));
        if (trial.some((t, k) => lenOf(t) !== lenOf(nums[k]))) return false;
        return sumOf(trial) === info.sum;
      });
      if (count !== 1) continue;
      const rowCells: (Cell[] | null)[] = nums.map((n, k) => cellsWithHoles(n, holes[k], (i, x) => summandHoleMistakes(nums, info, k, i, x)));
      rowCells.push(null);
      const holeAt = new Map(flat.map((f) => [f.i, f.k]));
      const holeLines = Array.from({ length: info.colSum.length }, (_, i) => {
        const head = `**${PLACE[i]}:**`;
        const c = info.carryIn[i];
        const r = dAt(info.sum, i);
        const k = holeAt.get(i);
        if (k === undefined) {
          const ds = nums.filter((n) => lenOf(n) > i).map((n) => dAt(n, i));
          if (!ds.length) return `${head} nur der Übertrag ${c}.`;
          const sum = info.colSum[i];
          return `${head} ${[...ds.map(String), ...(c ? [`Übertrag ${c}`] : [])].join(" + ")} = ${sum}${sum >= 10 ? ` → Übertrag ${Math.floor(sum / 10)}` : ""}.`;
        }
        const others = nums.filter((n, j) => j !== k && lenOf(n) > i).map((n) => dAt(n, i));
        const known = sumOf(others) + c;
        const x = dAt(nums[k], i);
        const target = known + x;
        const terms = [...others.map(String), ...(c ? [`Übertrag ${c}`] : [])];
        if (!terms.length) return `${head} ? muss auf ${r} enden → ? = **${x}**${target >= 10 ? `, Übertrag ${Math.floor(target / 10)}` : ""}.`;
        return `${head} ${terms.join(" + ")} + ? muss auf ${r} enden${target >= 10 ? `, also ${target}` : ""} → ? = **${x}**${target >= 10 ? `, Übertrag ${Math.floor(target / 10)}` : ""}.`;
      });
      return {
        steps: [{ ...step("Welche Ziffern fehlen? Ergänze so, dass die Rechnung stimmt.",
          [addSchema(nums, { carry: "none", result: "show", rowCells })],
          (() => {
            const fc = Math.min(...flat.map((f) => f.i));
            const ds = nums.filter((n, j) => j !== holeAt.get(fc) && lenOf(n) > fc).map((n) => dAt(n, fc));
            const c = info.carryIn[fc];
            const r = dAt(info.sum, fc);
            const known = [...ds.map(String), ...(c ? [`Übertrag ${c}`] : [])];
            return known.length
              ? `Suche von rechts die erste Spalte mit einer Lücke: In den ${placeDat(fc)} steht ${known.join(" + ")} + Lücke, und das Ergebnis endet auf ${r}. Welche Ziffer fehlt?`
              : `Suche von rechts die erste Spalte mit einer Lücke: In den ${placeDat(fc)} steht oben nur die Lücke, unten die ${r}. Welche Ziffer passt?`;
          })(),
          addExplain(nums),
          [wl("Beginne rechts bei den Einern und rechne jede Spalte mit ihrem Übertrag. In einer Spalte mit Lücke fragst du: Was fehlt noch, damit die Spalte auf die Ziffer unten endet?"),
            ...packLines(holeLines, 4).map((t) => wl(t)),
            wl(`Probe: ${plusJoin(nums)} = ${fmt(info.sum)} – stimmt.`, addSchema(nums, { carry: "show", result: "show" }))]),
          ...(() => {
            const hintCol = Array.from({ length: info.colSum.length }, (_, i) => i).find((i) => !holeAt.has(i) && info.colSum[i] >= 10);
            if (hintCol === undefined) return {};
            const terms = [...nums.filter((n) => lenOf(n) > hintCol).map((n) => dAt(n, hintCol)), ...(info.carryIn[hintCol] ? [info.carryIn[hintCol]] : [])];
            return { hintRetry: `In den ${placeDat(hintCol)} steht ${terms.join(" + ")} = ${info.colSum[hintCol]}. Hier geht ein Übertrag in die nächste Spalte.` };
          })() }],
      };
    }
    // Stufe 3: Symbolrätsel
    const nums = [plainNumber(rng, pick(rng, [3, 4])), plainNumber(rng, pick(rng, [3, 4]))];
    const s = sumOf(nums);
    const all = [...nums, s].map((n) => String(n)).join("");
    const counts = Array.from({ length: 10 }, (_, d) => [...all].filter((c) => c === String(d)).length);
    const candidates = counts.map((c, d) => (c >= 2 ? d : -1)).filter((d) => d >= 0);
    if (candidates.length < 2) continue;
    const [d1, d2] = sample(rng, candidates, 2);
    const SYM = ["★", "●"];
    const toCells = (n: number): Cell[] => String(n).split("").map((ch) => (ch === String(d1) ? SYM[0] : ch === String(d2) ? SYM[1] : ch));
    const rebuild = (n: number, x: number, y: number) => Number(String(n).split("").map((ch) => (ch === String(d1) ? x : ch === String(d2) ? y : ch)).join(""));
    const lead = (n: number, x: number, y: number) => String(rebuild(n, x, y)).length === String(n).length;
    const count = countSolutions(2, ([x, y]) => lead(nums[0], x, y) && lead(nums[1], x, y) && lead(s, x, y) && rebuild(nums[0], x, y) + rebuild(nums[1], x, y) === rebuild(s, x, y), true);
    if (count !== 1) continue;
    // typische Fehlversuche: vertauscht; nur ohne Überträge passend; nur in der Einerspalte passend
    const noCarryOk = (x: number, y: number) => {
      const [p, q, r] = [rebuild(nums[0], x, y), rebuild(nums[1], x, y), rebuild(s, x, y)];
      return Array.from({ length: lenOf(s) }, (_, i) => i).every((i) => (dAt(p, i) + dAt(q, i)) % 10 === dAt(r, i));
    };
    const unitsOk = (x: number, y: number) => (dAt(rebuild(nums[0], x, y), 0) + dAt(rebuild(nums[1], x, y), 0)) % 10 === dAt(rebuild(s, x, y), 0);
    const inUnits = (sym: string) => [nums[0], nums[1], s].some((n) => toCells(n)[lenOf(n) - 1] === sym);
    const symMistakes = (which: 0 | 1): Mistake[] => {
      const right = which === 0 ? d1 : d2;
      const other = which === 0 ? d2 : d1;
      const out: Mistake[] = [mw(other, "Du hast die beiden Zeichen vertauscht.", `Setze deine Ziffern für ${SYM[0]} und ${SYM[1]} überall in die Rechnung ein und rechne sie nach. Mit vertauschten Ziffern geht die Rechnung nicht auf.`, "sl.zeichen-vertauscht")];
      for (let v = 0; v <= 9; v++) {
        if (v === right) continue;
        const [x, y] = which === 0 ? [v, d2] : [d1, v];
        if (x === y) continue;
        if (noCarryOk(x, y)) out.push(mw(v, "Hast du die Überträge beachtet?", `Mit ${v} passt jede Spalte nur, wenn man die Überträge weglässt. Beim Addieren kommt aber der Übertrag zur nächsten Spalte dazu. Rechne mit Überträgen nach.`, "sl.uebertrag-beachten"));
        else if (inUnits(SYM[which]) && unitsOk(x, y)) out.push(mw(v, "Mit dieser Ziffer passt nur die Einerspalte.", `Mit ${v} stimmt zwar die Einerspalte, aber nicht die ganze Rechnung. Setze deine Ziffer überall für das Zeichen ein und rechne die Addition vollständig nach – mit allen Überträgen.`, "sl.zeichen-einerspalte"));
      }
      const probe = `Setze deine Ziffer überall für ${SYM[which]} ein und rechne die Addition mit allen Überträgen nach – sie geht nicht auf. Suche eine Spalte, in der nur dieses Zeichen vorkommt, und probiere dort.`;
      const filler = [right + 1, right - 1].find((v) => v >= 0 && v <= 9 && v !== other && !out.some((m) => m.value === v));
      if (filler !== undefined) out.push(mw(filler, "Mache die Probe mit deiner Ziffer.", probe, "sl.probe"));
      return out.slice(0, 5);
    };
    return {
      steps: [step("Gleiche Zeichen stehen für gleiche Ziffern, verschiedene Zeichen für verschiedene Ziffern. Welche Ziffern sind es?",
        [addSchema(nums, { carry: "none", result: "show", rowCells: [toCells(nums[0]), toCells(nums[1]), toCells(s)] }),
          text(`${SYM[0]} = `, num(d1, { width: 1, mistakes: symMistakes(0) }), `      ${SYM[1]} = `, num(d2, { width: 1, mistakes: symMistakes(1) }))],
        (() => {
          const info3 = addInfo(nums);
          for (let i = 0; i < lenOf(s); i++) {
            const cells3 = [nums[0], nums[1], s].map((n) => (lenOf(n) > i ? String(toCells(n)[lenOf(n) - 1 - i]) : null));
            const sym = SYM.find((x) => cells3.includes(x));
            if (!sym) continue;
            const parts = [cells3[0] !== null ? `oben ${cells3[0]}` : null, cells3[1] !== null ? `unten ${cells3[1]}` : null, cells3[2] !== null ? `im Ergebnis ${cells3[2]}` : null].filter((x) => x !== null);
            const c = info3.carryIn[i];
            return `Beginne rechts bei den ${placeDat(i)}, dort kommt schon ein Zeichen vor: ${parts.join(", ")}${c ? `, dazu der Übertrag ${c}` : ""}. Welche Ziffer passt für ${sym}?`;
          }
          return "Suche eine Spalte, in der ein Zeichen vorkommt. Welche Ziffer passt dort?";
        })(),
        `${SYM[0]} = ${d1}, ${SYM[1]} = ${d2}: ${plusJoin(nums)} = ${fmt(s)}`,
        [wl("Gehe von rechts nach links durch die Spalten. Wo ein Zeichen zum ersten Mal vorkommt, probierst du Ziffern aus – mit dem Übertrag aus der Spalte rechts."),
          ...packLines(symbolLines(nums, s, toCells, SYM, [d1, d2]), 4).map((t) => wl(t)),
          wl(`Also ${SYM[0]} = **${d1}** und ${SYM[1]} = **${d2}**. Probe: ${plusJoin(nums)} = ${fmt(s)} – stimmt.`, addSchema(nums, { carry: "show", result: "show" }))])],
    };
  }
  return schriftlAddZiffernLuecken(1, rng);
}

// ueberschlag-einkauf-geld --------------------------------------------------------

interface Shop { key: string; intro: string; items: [string, number, number][] }

// Preise in Cent (min, max)
const SHOPS: Shop[] = [
  { key: "schulbedarf", intro: "Für das neue Schuljahr kauft {n} im Schreibwarenladen ein:", items: [["Füller", 800, 2400], ["Collegeblock", 150, 450], ["Geodreieck", 150, 390], ["Zirkel", 600, 1800], ["Buntstifte", 350, 1200], ["Schnellhefter", 60, 190], ["Radiergummi", 50, 160], ["Heftumschläge", 150, 350]] },
  { key: "supermarkt", intro: "{n} kauft für das Wochenende ein:", items: [["Käse", 199, 449], ["Brot", 149, 399], ["Äpfel", 179, 349], ["Orangensaft", 119, 249], ["Joghurt", 49, 129], ["Nudeln", 89, 199], ["Tomaten", 149, 299], ["Butter", 179, 289]] },
  { key: "picknick", intro: "Für das Klassenpicknick kauft {n} ein:", items: [["Wasser", 39, 99], ["Brötchen", 159, 349], ["Weintrauben", 199, 399], ["Kekse", 99, 229], ["Würstchen", 199, 449], ["Servietten", 89, 179], ["Gurken", 49, 99], ["Apfelschorle", 79, 159]] },
  { key: "sport", intro: "{n} braucht neue Sportsachen:", items: [["Turnschuhe", 2999, 5999], ["Trikot", 1499, 2999], ["Sporthose", 999, 1999], ["Stutzen", 499, 899], ["Trinkflasche", 599, 1299], ["Ball", 1299, 2999], ["Sporttasche", 1999, 3499]] },
  { key: "zoo", intro: "Am Kiosk im Zoo kauft {n} für die Familie ein:", items: [["Eis", 150, 290], ["Pommes", 290, 450], ["Limonade", 199, 320], ["Brezel", 120, 250], ["Popcorn", 250, 390], ["Postkarte", 90, 150]] },
  { key: "garten", intro: "Für das Schulbeet kauft {n} im Gartencenter ein:", items: [["Blumenerde", 399, 899], ["Samentüten", 149, 299], ["Gießkanne", 499, 1299], ["Handschaufel", 299, 699], ["Tomatenpflanzen", 249, 599], ["Blumentopf", 199, 499]] },
  { key: "geschenk", intro: "{n} besorgt ein Geburtstagsgeschenk für die Schwester:", items: [["Buch", 899, 1499], ["Puzzle", 999, 1999], ["Geschenkpapier", 199, 399], ["Karte", 149, 299], ["Schokolade", 129, 249], ["Kuscheltier", 999, 1799]] },
  { key: "baeckerei", intro: "{n} holt beim Bäcker das Frühstück:", items: [["Brötchen", 240, 480], ["Croissants", 290, 390], ["Kuchen", 690, 1290], ["Laugenbrezeln", 180, 320], ["Brot", 290, 490], ["Kakao", 99, 199]] },
];

// glatte Eurobeträge (Stufe 1): Preise in Euro
const SHOPS_EUR: Shop[] = [
  { key: "sport", intro: "{n} braucht neue Sportsachen:", items: [["Turnschuhe", 39, 79], ["Trikot", 21, 38], ["Fußball", 17, 34], ["Sporttasche", 23, 44], ["Schienbeinschoner", 12, 19], ["Trainingsjacke", 31, 58]] },
  { key: "fahrrad", intro: "{n} rüstet das Fahrrad aus:", items: [["Helm", 32, 69], ["Fahrradschloss", 18, 39], ["Lichtset", 14, 29], ["Klingel", 11, 16], ["Gepäcktasche", 22, 46], ["Trinkflasche", 11, 17]] },
  { key: "klassenfahrt", intro: "Für die Klassenfahrt in den Harz kauft {n} ein:", items: [["Rucksack", 34, 69], ["Schlafsack", 29, 58], ["Taschenlampe", 12, 24], ["Regenjacke", 26, 49], ["Wanderschuhe", 41, 88], ["Brotdose", 11, 18]] },
  { key: "musik", intro: "{n} kauft im Musikladen ein:", items: [["Notenständer", 18, 32], ["Gitarrensaiten", 11, 19], ["Stimmgerät", 13, 27], ["Gitarrentasche", 29, 64], ["Liederbuch", 14, 23], ["Kapodaster", 11, 18]] },
  { key: "zimmer", intro: "{n} richtet das Kinderzimmer neu ein:", items: [["Regal", 36, 79], ["Lampe", 17, 39], ["Teppich", 28, 59], ["Poster", 11, 16], ["Kissen", 12, 21], ["Pinnwand", 14, 26]] },
  { key: "zoo-eintritt", intro: "Familie Becker plant einen Tag im Zoo. {n} rechnet:", items: [["Eintritt Erwachsene", 27, 34], ["Eintritt Kinder", 16, 22], ["Parkplatz", 11, 13], ["Mittagessen", 36, 58], ["Futter für die Ziegen", 11, 12], ["Andenken", 11, 19]] },
  { key: "garten", intro: "Für das Schulbeet kauft {n} im Gartencenter ein:", items: [["Hochbeet", 49, 89], ["Blumenerde", 11, 19], ["Gießkanne", 12, 24], ["Werkzeugset", 18, 36], ["Pflanzen", 13, 28], ["Rankgitter", 14, 27]] },
  { key: "geschenk", intro: "{n} und die Geschwister kaufen ein Geschenk für Oma:", items: [["Blumenstrauß", 17, 32], ["Buch", 13, 26], ["Tasse", 11, 18], ["Konzertkarte", 39, 69], ["Fotobuch", 24, 44], ["Pralinen", 11, 19]] },
];

function shopItems(rng: Rng, shop: Shop, count: number): { label: string; ct: number }[] {
  return sample(rng, shop.items, count).map(([label, lo, hi]) => ({ label, ct: randInt(rng, lo, hi) }));
}

const ENOUGH = ["Ja, das Geld reicht.", "Nein, das Geld reicht nicht."];

function einkaufGeld(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const enoughWhy = (est: string, budget: string) => ({ kind: "ue.entscheiden", message: `Vergleiche den Überschlag genau mit ${budget}.`,
    why: `Das Geld reicht, wenn der Einkauf höchstens so viel kostet, wie ${name} dabeihat. Vergleiche deinen Überschlag (${est}) mit ${budget}: Ist er größer, reicht das Geld nicht.` });
  const wantEnough = rng() < 0.5;
  for (let attempt = 0; attempt < 400; attempt++) {
    if (level === 1) {
      const shop = pick(rng, SHOPS_EUR);
      const items = shopItems(rng, shop, randInt(rng, 3, 4)).map((it) => ({ label: it.label, eur: it.ct }));
      if (items.some((it) => it.eur % 10 === 0 || it.eur % 10 === 5)) continue;
      const rounded = items.map((it) => roundTo(it.eur, 10));
      const est = sumOf(rounded);
      const exact = sumOf(items.map((it) => it.eur));
      const budget = roundTo(est + pick(rng, [-30, -20, -10, 10, 20, 30]), 10);
      if (budget <= 0 || (est <= budget) !== (exact <= budget) || Math.abs(exact - budget) < 5) continue;
      const enough = est <= budget;
      if (enough !== wantEnough) continue;
      const parts: Inline[] = ["≈ "];
      items.forEach((it, k) => { if (k) parts.push(" + "); parts.push(num(rounded[k], { unit: "€", mistakes: roundMistakes(it.eur, 10, "Zehner") })); });
      parts.push(" = ", num(est, { unit: "€", mistakes: estMistakes(items.map((it) => it.eur), rounded, "Zehner", "+", 10) }));
      return {
        context: "einkauf: " + shop.key,
        intro: [text(shop.intro.replace("{n}", name) + " " + items.map((it) => `${it.label} ${it.eur} €`).join(", ") + `. ${name} hat ${budget} € dabei.`)],
        steps: [
          { ...step("Runde die Preise auf Zehner und überschlage die Summe.", [text(...parts)],
            `Schau beim Preis ${items[0].eur} € auf die Einerziffer. Ab 5 rundest du auf.`,
            `${rounded.join(" € + ")} € = ${est} €`,
            [wl(ROUND_RULE("Zehner")),
              wl(items.map((it, k) => `${it.eur} € ≈ ${rounded[k]} €`).join(", ") + "."),
              wl(`Addiere die gerundeten Preise im Kopf: ${rounded.join(" € + ")} € = **${est} €**.`)]),
            hintRetry: `Beginne beim ersten Preis: Die Einerziffer von ${items[0].eur} € ist ${dAt(items[0].eur, 0)}, also rundest du ${dAt(items[0].eur, 0) >= 5 ? "auf" : "ab"}. Runde die übrigen Preise genauso.` },
          step("Reicht das Geld?", [optMistakes({ t: "choice", options: ENOUGH, answer: [enough ? 0 : 1] }, () => enoughWhy(`${est} €`, `${budget} €`))],
            `Vergleiche den Überschlag mit ${budget} €.`,
            `Überschlag ${est} € ${enough ? "<" : ">"} ${budget} €. Genau sind es ${exact} €.`,
            [wl(`Vergleiche: Überschlag ${est} € ${enough ? "<" : ">"} ${budget} €.`),
              wl(`Also: **${ENOUGH[enough ? 0 : 1]}**`),
              wl(`Genau kostet der Einkauf ${exact} € – der Überschlag hat richtig entschieden.`)]),
        ],
      };
    }
    const shop = pick(rng, SHOPS);
    const items = shopItems(rng, shop, randInt(rng, 3, 4));
    if (items.some((it) => it.ct % 100 === 0 || it.ct % 100 === 50)) continue;
    const exact = sumOf(items.map((it) => it.ct));
    const intro = text(shop.intro.replace("{n}", name) + " " + items.map((it) => `${it.label} ${euro(it.ct)}`).join(", ") + ".");
    if (level === 2) {
      const rounded = items.map((it) => Math.round(it.ct / 100));
      const est = sumOf(rounded);
      const budget = est + pick(rng, [-4, -3, -2, 2, 3, 4]);
      if (budget <= 0 || (est <= budget) !== (exact <= budget * 100) || Math.abs(exact - budget * 100) < 120) continue;
      const enough = exact <= budget * 100;
      const parts: Inline[] = ["≈ "];
      items.forEach((it, k) => {
        if (k) parts.push(" + ");
        const down = Math.floor(it.ct / 100);
        parts.push(num(rounded[k], { unit: "€", mistakes: [
          mw(rounded[k] === down ? down + 1 : down, "Schau auf die Cent – ab 50 Cent rundest du auf, darunter ab.",
            `Beim Runden auf ganze Euro entscheiden nur die Cent: Ab einem halben Euro rundest du auf, darunter ab. Schau bei diesem Preis nach, ob die Cent mindestens einen halben Euro ausmachen.`, "ue.cent-runden"),
          mw(it.ct, "Gib den Preis in ganzen Euro an, nicht in Cent.", "Du hast den Preis in Cent angegeben. Gesucht ist aber ein Betrag in ganzen Euro – 100 Cent sind 1 €.", "ue.euro-cent"),
        ] }));
      });
      const sDown = sumOf(items.map((it) => Math.floor(it.ct / 100)));
      const sUp = sumOf(items.map((it) => Math.ceil(it.ct / 100)));
      parts.push(" = ", num(est, { unit: "€", mistakes: [
        mw(sDown, "Hast du einfach die Cent weggelassen?", "Die Cent einfach wegzulassen heißt, jeden Preis abzurunden. Runde richtig: ab einem halben Euro auf, darunter ab – und addiere dann.", "ue.cent-weggelassen"),
        mw(sUp, "Hast du alle Preise aufgerundet?", "Runde jeden Preis einzeln: ab einem halben Euro auf, darunter ab. Nicht jeder Preis wird aufgerundet.", "ue.alle-aufgerundet"),
        mw(est - rounded[rounded.length - 1], "Hast du einen Preis vergessen?", `Beim Überschlag gehören alle ${items.length} gerundeten Preise in die Rechnung.`, "ue.preis-fehlt"),
      ] }));
      return {
        context: "einkauf: " + shop.key,
        intro: [intro, text(`${name} hat ${budget} € dabei.`)],
        steps: [
          { ...step("Runde jeden Preis auf ganze Euro und überschlage die Summe.", [text(...parts)],
            `Runde ${euro(items[0].ct)}: Sind es mindestens 50 Cent?`,
            `${rounded.join(" € + ")} € = ${est} €`,
            [wl("Beim Runden auf ganze Euro schaust du auf die Cent: Ab 50 Cent rundest du auf, darunter ab."),
              wl(items.map((it, k) => `${euro(it.ct)} ≈ ${rounded[k]} €`).join(", ") + "."),
              wl(`Addiere die gerundeten Preise: ${rounded.join(" € + ")} € = **${est} €**.`)]),
            hintRetry: `Bei ${euro(items[0].ct)} sind es ${items[0].ct % 100 >= 50 ? "mindestens 50 Cent, also rundest du auf" : "weniger als 50 Cent, also rundest du ab"}. Runde die übrigen Preise genauso.` },
          step("Reicht das Geld?", [optMistakes({ t: "choice", options: ENOUGH, answer: [enough ? 0 : 1] }, () => enoughWhy(`${est} €`, `${budget} €`))],
            `Vergleiche den Überschlag mit ${budget} €.`,
            `Überschlag ${est} € ${enough ? "<" : ">"} ${budget} €. Genau sind es ${euro(exact)}.`,
            [wl(`Vergleiche: Überschlag ${est} € ${enough ? "<" : ">"} ${budget} €.`),
              wl(`Also: **${ENOUGH[enough ? 0 : 1]}**`),
              wl(`Genau kostet der Einkauf ${euro(exact)} – der Überschlag liegt weit genug von ${budget} € weg, um sicher zu entscheiden.`)]),
        ],
      };
    }
    // Stufe 3: knapp an der Grenze – welcher Überschlag entscheidet sicher?
    const up = items.map((it) => Math.ceil(it.ct / 100));
    const down = items.map((it) => Math.floor(it.ct / 100));
    const normal = items.map((it) => Math.round(it.ct / 100));
    const [sUp, sDown, sNormal] = [sumOf(up), sumOf(down), sumOf(normal)];
    if (sUp === sNormal || sDown === sNormal) continue;
    const enoughCase = wantEnough;
    const budget = enoughCase ? sUp : sDown - 1;
    // knapp: das gewohnte Runden liegt höchstens 2 € neben dem Geldbetrag
    if (Math.abs(sNormal - budget) > 2 || budget <= 0) continue;
    // Auch der gewohnte Überschlag darf NICHT sicher entscheiden (Rundungsfehler je Preis höchstens 50 Cent)
    if (budget * 100 >= sNormal * 100 + 49 * items.length || budget * 100 < sNormal * 100 - 50 * items.length) continue;
    const [nUp, nDown, nNormal] = sample(rng, NAMES.filter((x) => x !== name), 3);
    const kids = [
      { who: nUp, line: `${nUp} rundet alle Preise auf: ${up.join(" + ")} = ${sUp} €` },
      { who: nDown, line: `${nDown} rundet alle Preise ab: ${down.join(" + ")} = ${sDown} €` },
      { who: nNormal, line: `${nNormal} rundet wie gewohnt: ${normal.join(" + ")} = ${sNormal} €` },
    ];
    const answerName = enoughCase ? nUp : nDown;
    const whoNode = optMistakes(singleShuffled(rng, answerName, kids.map((k) => k.who).filter((w) => w !== answerName)), (o) => (o === nNormal
      ? { kind: "ue.entscheiden", message: "So knapp an der Grenze ist der gewohnte Überschlag zu ungenau.", why: `Beim gewohnten Runden werden manche Preise größer, manche kleiner. Der Überschlag von ${nNormal} kann deshalb etwas über oder unter dem echten Betrag liegen – so nah an ${budget} € weißt du damit nicht sicher, ob das Geld reicht.` }
      : o === nUp
        ? { kind: "ue.entscheiden", message: `${gen(nUp)} Überschlag ist sicher zu groß – sagt er hier etwas?`, why: `Wer alles aufrundet, bekommt einen Überschlag, der sicher größer ist als der echte Betrag. ${sUp} € ist mehr als ${budget} € – der echte Betrag kann aber trotzdem darunter liegen. Das entscheidet also nichts.` }
        : { kind: "ue.entscheiden", message: `${gen(nDown)} Überschlag ist sicher zu klein – sagt er hier etwas?`, why: `Wer alles abrundet, bekommt einen Überschlag, der sicher kleiner ist als der echte Betrag. ${sDown} € ist höchstens ${budget} € – der echte Betrag kann aber trotzdem darüber liegen. Das entscheidet also nichts.` }));
    return {
      context: "einkauf: " + shop.key,
      intro: [intro, text(`${name} hat ${budget} € dabei. Drei Kinder überschlagen:`), ...kids.map((k) => text(k.line))],
      steps: [
        { ...step("Mit wessen Überschlag kann man sicher sagen, ob das Geld reicht?",
          [whoNode],
          `${name} hat ${budget} € dabei. Welcher der drei Überschläge liegt sicher zu hoch oder sicher zu niedrig?`,
          enoughCase
            ? `${nUp} hat alles aufgerundet: Der echte Betrag ist höchstens ${sUp} € – das reicht sicher.`
            : `${nDown} hat alles abgerundet: Der echte Betrag ist mindestens ${sDown} € – schon das ist mehr als ${budget} €.`,
          [wl(`${nUp} rundet alles auf. Dieser Überschlag ist sicher **größer** als der echte Betrag.`),
            wl(`${nDown} rundet alles ab. Dieser Überschlag ist sicher **kleiner** als der echte Betrag.`),
            wl(enoughCase
              ? `Schon der zu große Überschlag ${sUp} € ist nicht mehr als ${budget} €. Dann ist der echte Betrag erst recht nicht zu viel.`
              : `Schon der zu kleine Überschlag ${sDown} € ist mehr als ${budget} €. Dann ist der echte Betrag erst recht zu viel.`),
            wl(`${gen(nNormal)} Überschlag liegt knapp an der Grenze und kann in beide Richtungen danebenliegen. Sicher entscheidet also **${answerName}**.`)]),
          hintRetry: `Wer alles aufrundet, bekommt einen zu großen Überschlag (${nUp}: ${sUp} €), wer alles abrundet, einen zu kleinen (${nDown}: ${sDown} €). Welcher von beiden sagt dir mit ${budget} € etwas Sicheres?` },
        step("Reicht das Geld?", [optMistakes({ t: "choice", options: ENOUGH, answer: [enoughCase ? 0 : 1] }, () => ({ kind: "ue.entscheiden", message: `Nutze den Überschlag von ${answerName}.`,
          why: enoughCase ? `${answerName} hat alles aufgerundet – der echte Betrag ist also höchstens so groß wie dieser Überschlag. Vergleiche ihn mit ${budget} €.` : `${answerName} hat alles abgerundet – der echte Betrag ist also mindestens so groß wie dieser Überschlag. Vergleiche ihn mit ${budget} €.` }))],
          `Vergleiche ${enoughCase ? fmt(sUp) : fmt(sDown)} € mit ${budget} €. Was heißt das für das Geld?`,
          `Genau sind es ${euro(exact)} – ${enoughCase ? "das reicht" : "das reicht nicht"}.`,
          [wl(enoughCase ? `Der Einkauf kostet höchstens ${sUp} € – und ${budget} € sind dabei.` : `Der Einkauf kostet mindestens ${sDown} € – aber nur ${budget} € sind dabei.`),
            wl(`Also: **${ENOUGH[enoughCase ? 0 : 1]}** Genau sind es ${euro(exact)}.`)]),
      ],
    };
  }
  return einkaufGeld(level === 3 ? 2 : 1, rng);
}

// schriftl-add-sachaufgaben --------------------------------------------------------

interface ListCtx {
  key: string;
  /** Satz vor der Tabelle */
  intro: string;
  head: [string, string];
  labels: string[];
  unit: string;
  question: string;
  /** Wertebereich je Stufe (null = passt nicht) */
  range: Record<Level, [number, number] | null>;
}

const ADD_CONTEXTS: ListCtx[] = [
  { key: "reise", intro: "Familie Yilmaz fährt mit dem Wohnmobil durch Skandinavien.", head: ["Tag", "Strecke"], labels: ["1. Tag", "2. Tag", "3. Tag", "4. Tag", "5. Tag"], unit: "km", question: "Wie viele Kilometer fahren sie insgesamt?", range: { 1: [180, 480], 2: [190, 760], 3: null } },
  { key: "stadion", intro: "Der Fußballverein zählt die Zuschauer seiner Heimspiele.", head: ["Spiel", "Zuschauer"], labels: ["1. Spieltag", "3. Spieltag", "5. Spieltag", "7. Spieltag", "9. Spieltag"], unit: "Zuschauer", question: "Wie viele Zuschauer waren es insgesamt?", range: { 1: [1200, 4800], 2: [2100, 9800], 3: [18_000, 49_000] } },
  { key: "park", intro: "Ein Freizeitpark in der Heide zählt seine Besucher.", head: ["Tag", "Besucher"], labels: ["Freitag", "Samstag", "Sonntag", "Montag", "Dienstag"], unit: "Besucher", question: "Wie viele Besucher kamen insgesamt?", range: { 1: [900, 5800], 2: [1100, 8900], 3: [10_500, 19_000] } },
  { key: "schulfest", intro: "Beim Schulfest haben die Stände Geld eingenommen.", head: ["Stand", "Einnahmen"], labels: ["Kuchenbuffet", "Tombola", "Waffeln", "Flohmarkt", "Getränke"], unit: "€", question: "Wie viel Euro wurden insgesamt eingenommen?", range: { 1: [120, 890], 2: [140, 1450], 3: null } },
  { key: "pfand", intro: "Die Klassen sammeln Pfandflaschen für einen guten Zweck.", head: ["Klasse", "Flaschen"], labels: ["5a", "5b", "5c", "5d", "5e"], unit: "Flaschen", question: "Wie viele Flaschen wurden insgesamt gesammelt?", range: { 1: [140, 690], 2: [180, 1250], 3: null } },
  { key: "schritte", intro: "Mia trägt einen Schrittzähler.", head: ["Tag", "Schritte"], labels: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"], unit: "Schritte", question: "Wie viele Schritte waren es zusammen?", range: { 1: [3100, 8900], 2: [4200, 9800], 3: [10_400, 18_900] } },
  { key: "lesen", intro: "Beim Lesewettbewerb zählen die Klassen ihre gelesenen Seiten.", head: ["Klasse", "Seiten"], labels: ["5a", "5b", "5c", "5d", "5e"], unit: "Seiten", question: "Wie viele Seiten wurden insgesamt gelesen?", range: { 1: [480, 2400], 2: [900, 4800], 3: [10_300, 16_900] } },
  { key: "buecherei", intro: "Die Stadtbücherei zählt die Ausleihen.", head: ["Monat", "Ausleihen"], labels: ["Januar", "Februar", "März", "April", "Mai"], unit: "Ausleihen", question: "Wie viele Ausleihen waren es insgesamt?", range: { 1: [1100, 3900], 2: [2400, 8900], 3: [21_000, 38_000] } },
  { key: "freibad", intro: "Ein Freibad in der Heide zählt die Badegäste.", head: ["Monat", "Badegäste"], labels: ["Mai", "Juni", "Juli", "August", "September"], unit: "Badegäste", question: "Wie viele Badegäste kamen insgesamt?", range: { 1: [900, 4200], 2: [1900, 9400], 3: [11_000, 42_000] } },
  { key: "radtour", intro: "Der Radverein zählt die gefahrenen Kilometer seiner Mitglieder.", head: ["Woche", "Kilometer"], labels: ["1. Woche", "2. Woche", "3. Woche", "4. Woche", "5. Woche"], unit: "km", question: "Wie viele Kilometer sind sie zusammen gefahren?", range: { 1: [340, 980], 2: [1200, 4800], 3: [10_200, 16_400] } },
];

function valuesIn(rng: Rng, [lo, hi]: [number, number], count: number): number[] {
  return Array.from({ length: count }, () => {
    let v = randInt(rng, lo, hi);
    if (v % 10 === 0) v += randInt(rng, 1, 9);
    return v;
  });
}

const tableOf = (ctx: ListCtx, labels: string[], values: number[]): Content => ({
  t: "table",
  head: [[ctx.head[0]], [ctx.head[1]]],
  rows: labels.map((label, k): Inline[][] => [[label], [`${fmt(values[k])}${ctx.unit === "€" ? " €" : ctx.unit === "km" ? " km" : ""}`]]),
});

function schriftlAddSach(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, ADD_CONTEXTS.filter((c) => c.range[level]));
  const count = level === 1 ? 3 : level === 2 ? 4 : 5;
  const idx = ctx.key === "reise" ? [0, 1, 2, 3, 4].slice(0, count) : sample(rng, [0, 1, 2, 3, 4], count).sort((a, b) => a - b);
  const labels = idx.map((i) => ctx.labels[i]);
  const values = valuesIn(rng, ctx.range[level]!, count);
  const total = sumOf(values);
  const unitAfter = ctx.unit;
  const answer = (extra: Mistake[] = []) => rowsIn(num(total, { unit: unitAfter, mistakes: [...extra,
    ...values.map((v) => mw(total - v, `Du hast ${fmt(v)} vergessen. Addiere alle Werte.`, `In der Tabelle stehen ${values.length} Werte. Für die Summe schreibst du alle ${values.length} stellengerecht untereinander – zähle nach, ob jeder Wert dabei ist.`, "sach.teil-fehlt")),
    ...addWhole(values)] }), worked().length - 1);
  const worked = (extra = "") => addWorked(values, { intro: `Gesucht ist die Summe aller ${values.length} Werte. Schreibe sie stellengerecht untereinander – Einer unter Einern – und addiere Spalte für Spalte.`, result: `Insgesamt: **${fmt(total)} ${ctx.unit}**${extra}` });
  const us = values.map((v) => dAt(v, 0));
  const usSum = sumOf(us);
  const unitsHint = `Welche Summe ergeben die Einer von ${fmt(values[0])}, ${fmt(values[1])} und den übrigen Zahlen?`;
  const unitsRetry = `Beginne bei den Einern: ${us.join(" + ")} = ${usSum}. ${usSum >= 10 ? `Die Einerziffer ${usSum % 10} schreibst du hin, ${Math.floor(usSum / 10)} nimmst du als Übertrag mit.` : "Diese Summe kommt in die Einerstelle."}`;
  if (level === 2) {
    const unit = total >= 10_000 ? 1000 : 100;
    const name = unit === 1000 ? "Tausender" : "Hunderter";
    const rounded = values.map((v) => roundTo(v, unit));
    const est = sumOf(rounded);
    return {
      context: "summe: " + ctx.key,
      intro: [text(ctx.intro), tableOf(ctx, labels, values)],
      steps: [
        { ...step(`Überschlage zuerst: Runde alle Werte auf ${name}.`, [text("Überschlag: ", rowsIn(num(est, { unit: unitAfter, mistakes: [mw(total, "Das ist schon das genaue Ergebnis. Beim Überschlag rechnest du mit gerundeten Zahlen.", EXACT_WHY, "ue.exakt"), ...estMistakes(values, rounded, name, "+", unit).slice(1)] }), 2))],
          `Runde ${fmt(values[0])} auf ${name}. Wie viel bleibt übrig?`,
          `${values.map((v) => fmt(roundTo(v, unit))).join(" + ")} = ${fmt(est)}`,
          [wl(ROUND_RULE(name)),
            wl(values.map((v, k) => `${fmt(v)} ≈ ${fmt(rounded[k])}`).join(", ") + "."),
            wl(`Addiere im Kopf: ${rounded.map(fmt).join(" + ")} = **${fmt(est)}**.`)]),
          hintRetry: `Beginne bei ${fmt(values[0])}: Die Ziffer rechts neben der ${name}stelle ist ${dAt(values[0], unit === 1000 ? 2 : 1)}. Damit ${dAt(values[0], unit === 1000 ? 2 : 1) >= 5 ? "rundest du auf" : "rundest du ab"}, bei den anderen Werten genauso.` },
        { ...step(ctx.question + " Rechne schriftlich.", [text("Genau: ", answer())],
          unitsHint,
          `${plusJoin(values)} = ${fmt(total)}`,
          worked(` – nah am Überschlag ${fmt(est)}, das passt.`)),
          hintRetry: unitsRetry },
      ],
    };
  }
  return {
    context: "summe: " + ctx.key,
    intro: [text(ctx.intro), tableOf(ctx, labels, values)],
    steps: [{ ...step(ctx.question + " Rechne schriftlich.", [text("Insgesamt: ", answer())],
      unitsHint,
      `${plusJoin(values)} = ${fmt(total)}`,
      worked()),
      hintRetry: unitsRetry }],
  };
}

export const addBlocks: BlockDef[] = [
  block("ueberschlag-addition", ueberschlagAddition),
  block("ueberschlag-add-pruefen", ueberschlagAddPruefen),
  block("schriftl-add-zwei", schriftlAddZwei),
  block("schriftl-add-mehrere", schriftlAddMehrere),
  block("schriftl-add-fehler", schriftlAddFehler),
  block("schriftl-add-ziffern-luecken", schriftlAddZiffernLuecken),
  block("ueberschlag-einkauf-geld", einkaufGeld),
  block("schriftl-add-sachaufgaben", schriftlAddSach),
];
