// Klasse 5 · Kapitel 2 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Rechnen mit natürlichen Zahlen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Päckchen mit Muster, Zahlenmauer rückwärts, Rechenzeichen einsetzen, die Seerose.
// Die App prüft alles selbst: feste Zahlen, Rechenzeichen als Auswahl (immer genau eine Lösung), Begründungen als Auswahl.

import type { BlockDef, Content, Inline, Level, Rng, WorkedLine } from "../types";
import { ALL, block, choiceK, coin, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, table, text, wl } from "./util-knobel5";

// ===========================================================================
// knobel-rech-paeckchen: Päckchen mit Muster

interface Line { left: string; value: number }
interface Pack {
  lines: Line[];
  shown: number;
  extra: Line[];
  right: string;
  wrong: { text: string; message: string; why: string }[];
  patternText: string;
  patternCalc: string[];
}

const NAMES_RULE = "Ein Muster hilft nur, wenn du es erst prüfst: Schau, was sich von Zeile zu Zeile ändert.";

/** falsche Aussagen bekommen dieselbe Rückmeldung mit einer Zeile des Päckchens */
const wrongs = (pack: Line[], texts: string[]) => texts.map((t) => ({ text: t, message: "Diese Aussage stimmt nicht in allen Zeilen.", why: `Prüfe die Aussage an der Zeile ${pack[2].left} = ${fmt(pack[2].value)}. Dort stimmt sie nicht.` }));

function packNachbarn(rng: Rng): Pack {
  const a = randInt(rng, 7, 16);
  const lines: Line[] = Array.from({ length: 5 }, (_, k) => ({ left: `${a - k} · ${a + k}`, value: (a - k) * (a + k) }));
  const k1 = randInt(rng, 5, 6), k2 = k1 === 5 ? 6 : 5;
  return {
    lines, shown: 3,
    extra: [{ left: `${a - k1} · ${a + k1}`, value: a * a - k1 * k1 }, { left: `${a - k2} · ${a + k2}`, value: a * a - k2 * k2 }],
    right: "Die Faktoren haben immer dieselbe Summe, liegen aber weiter auseinander. Darum sinkt das Produkt.",
    wrong: wrongs(lines, [
      "Ein Faktor wird kleiner und der andere größer. Darum bleibt das Produkt immer gleich groß.",
      "Die Ergebnisse sinken von Zeile zu Zeile immer um dieselbe Zahl, nämlich um den ersten Unterschied.",
      "Beide Faktoren werden kleiner. Darum wird auch das Produkt immer kleiner und kleiner.",
    ]),
    patternText: `Die Faktoren haben immer dieselbe Summe, nämlich ${2 * a}. Je weiter sie auseinander liegen, desto kleiner ist das Produkt.`,
    patternCalc: [`${a} · ${a} = ${a * a}`, `${a - 1} · ${a + 1} = ${a * a - 1}`, `${a - 2} · ${a + 2} = ${a * a - 4}`],
  };
}

function packSiebenunddreissig(rng: Rng): Pack {
  const j0 = randInt(rng, 1, 4);
  const lines: Line[] = Array.from({ length: 4 }, (_, i) => ({ left: `37 · ${3 * (j0 + i)}`, value: 111 * (j0 + i) }));
  const ja = randInt(rng, 9, 12), jb = retry(() => { const v = randInt(rng, 9, 12); return v === ja ? null : v; });
  return {
    lines, shown: 2,
    extra: [{ left: `37 · ${3 * ja}`, value: 111 * ja }, { left: `37 · ${3 * jb}`, value: 111 * jb }],
    right: "37 · 3 ergibt 111. Wird der zweite Faktor um 3 größer, kommt immer 111 zum Ergebnis dazu.",
    wrong: wrongs(lines, [
      "Der zweite Faktor wird immer um 3 größer. Darum wächst das Ergebnis jedes Mal um 3.",
      "Das Ergebnis wächst jedes Mal um 37, weil 37 immer mit dem zweiten Faktor malgenommen wird.",
      "Das Ergebnis wächst jedes Mal um 9, weil der zweite Faktor um 3 wächst und 3 · 3 gleich 9 ist.",
    ]),
    patternText: "37 · 3 ergibt 111. Bei 37 · 6 kommt die 111 zweimal vor, also 222. Jeder weitere Schritt bringt 111 dazu.",
    patternCalc: ["37 · 3 = 111", `37 · ${3 * j0} = ${111 * j0}`],
  };
}

function packUngerade(rng: Rng, level: Level): Pack {
  const odds = (n: number) => Array.from({ length: n }, (_, i) => 2 * i + 1);
  const leftOf = (n: number) => (n <= 5 ? odds(n).join(" + ") : `1 + 3 + … + ${2 * n - 1}`);
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: odds(i + 2).join(" + "), value: (i + 2) * (i + 2) }));
  const nA = level === 1 ? randInt(rng, 7, 10) : randInt(rng, 11, 18);
  const nB = retry(() => { const v = level === 1 ? randInt(rng, 6, 9) : randInt(rng, 10, 20); return v === nA ? null : v; });
  return {
    lines, shown: 2,
    extra: [{ left: leftOf(nA), value: nA * nA }, { left: leftOf(nB), value: nB * nB }],
    right: "Die Summe der ersten ungeraden Zahlen ist das Quadrat ihrer Anzahl, bei drei Zahlen also 3 · 3.",
    wrong: wrongs(lines, [
      "Die Summe ist immer das Doppelte der letzten Zahl, die man addiert hat, bei 1 + 3 + 5 also zweimal 5.",
      "Die Summe wächst von Zeile zu Zeile immer um 3, weil jede neue Zahl um 2 größer ist als die davor.",
      "Die Summe ist immer die Anzahl der Zahlen mal 2, bei drei Zahlen also 3 · 2.",
    ]),
    patternText: "Zähle die Summanden. Bei zwei Zahlen kommt 2 · 2 heraus, bei drei Zahlen 3 · 3. Die Summe ist die Anzahl mal sich selbst.",
    patternCalc: [`1 + 3 = ${2 * 2}`, `1 + 3 + 5 = ${3 * 3}`],
  };
}

function packElfen(rng: Rng): Pack {
  const ones = (n: number) => "1".repeat(n);
  const sq = (n: number) => Number(ones(n)) ** 2;
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: `${ones(i + 1)} · ${ones(i + 1)}`, value: sq(i + 1) }));
  const nA = randInt(rng, 6, 8), nB = retry(() => { const v = randInt(rng, 6, 8); return v === nA ? null : v; });
  return {
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${ones(nA)} · ${ones(nA)}`, value: sq(nA) }, { left: `${ones(nB)} · ${ones(nB)}`, value: sq(nB) }],
    right: "Die Ziffern zählen von 1 bis zur Anzahl der Einsen hoch und danach wieder herunter.",
    wrong: wrongs(lines, [
      "Die Ziffern zählen immer nur hoch, von 1 bis zur letzten Stelle des Ergebnisses, und hören dort auf.",
      "Im Ergebnis stehen nur Einsen und Zweien, und es werden von Zeile zu Zeile jedes Mal mehr Einsen.",
      "Das Ergebnis hat so viele Stellen wie beide Faktoren.",
    ]),
    patternText: "Bei 11 · 11 steigen die Ziffern bis 2 und fallen wieder. Bei 111 · 111 steigen sie bis 3, und so weiter. Die größte Ziffer ist die Anzahl der Einsen.",
    patternCalc: [`11 · 11 = ${sq(2)}`, `111 · 111 = ${sq(3)}`],
  };
}

function packFuenfer(rng: Rng): Pack {
  const a0 = randInt(rng, 1, 3);
  const lines: Line[] = Array.from({ length: 4 }, (_, i) => { const n = 10 * (a0 + i) + 5; return { left: `${n} · ${n}`, value: n * n }; });
  const ba = randInt(rng, 7, 9), bb = retry(() => { const v = randInt(rng, 7, 9); return v === ba ? null : v; });
  const line = (b: number): Line => ({ left: `${10 * b + 5} · ${10 * b + 5}`, value: (10 * b + 5) ** 2 });
  const ex = lines[1];
  const tens = a0 + 1;
  return {
    lines, shown: 2, extra: [line(ba), line(bb)],
    right: `Hinten steht 25. Davor steht die Zehnerzahl mal ihre nächste Zahl, bei ${ex.left} also ${tens} · ${tens + 1}.`,
    wrong: wrongs(lines, [
      `Hinten steht 25. Davor steht das Quadrat der Zehnerzahl, bei ${ex.left} also ${tens} · ${tens}, weil man ja quadriert.`,
      `Hinten steht 25. Davor steht die Zehnerzahl mal 2, bei ${ex.left} also ${tens} · 2, weil zwei Faktoren da sind.`,
      `Hinten steht 25. Davor steht nur die Zehnerzahl selbst, bei ${ex.left} also ${tens}.`,
    ]),
    patternText: `Die Endung ist immer 25. Davor steht die Zehnerzahl mal ihre nächste Zahl, zum Beispiel ${tens} · ${tens + 1} = ${tens * (tens + 1)}.`,
    patternCalc: [`Die Zehnerzahl ist ${a0}, die nächste Zahl ist ${a0 + 1}.`, `${a0} · ${a0 + 1} = ${a0 * (a0 + 1)}.`, `Davor steht ${a0 * (a0 + 1)}, dahinter 25.`, `Das Ergebnis ist ${lines[0].value}.`],
  };
}

function packDreier(rng: Rng): Pack {
  const threes = (n: number) => "3".repeat(n);
  const sixes = (n: number) => "6".repeat(n - 1) + "7";
  const val = (n: number) => Number(threes(n)) * Number(sixes(n));
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: `${threes(i + 1)} · ${sixes(i + 1)}`, value: val(i + 1) }));
  const nA = randInt(rng, 6, 8), nB = retry(() => { const v = randInt(rng, 6, 8); return v === nA ? null : v; });
  return {
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${threes(nA)} · ${sixes(nA)}`, value: val(nA) }, { left: `${threes(nB)} · ${sixes(nB)}`, value: val(nB) }],
    right: "Im Ergebnis stehen so viele Zweien wie Dreien in der Aufgabe, danach genauso viele Einsen.",
    wrong: wrongs(lines, [
      "Im Ergebnis stehen nur Zweien, so viele wie Dreien in der Aufgabe, und am Ende eine 1.",
      "Im Ergebnis stehen immer eine Zwei und eine Eins mehr, aber nie gleich viele von beiden.",
      "Im Ergebnis stehen so viele Dreien wie in der Aufgabe, danach so viele Einsen wie Zweien.",
    ]),
    patternText: "Bei 33 · 67 kommt 2211 heraus: zwei Zweien, zwei Einsen. Bei 333 · 667 sind es drei Zweien und drei Einsen. Es gibt so viele Zweien und Einsen wie Dreien.",
    patternCalc: [`33 · 67 = ${lines[1].value}`, `333 · 667 = ${lines[2].value}`],
  };
}

function packNeuner(rng: Rng): Pack {
  const nines = (n: number) => Number("9".repeat(n));
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: `${nines(i + 1)} · ${nines(i + 1)}`, value: nines(i + 1) ** 2 }));
  const nA = randInt(rng, 6, 7), nB = retry(() => { const v = randInt(rng, 6, 7); return v === nA ? null : v; });
  return {
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${nines(nA)} · ${nines(nA)}`, value: nines(nA) ** 2 }, { left: `${nines(nB)} · ${nines(nB)}`, value: nines(nB) ** 2 }],
    right: "Im Ergebnis stehen erst Neunen (eine weniger), dann eine 8, dann Nullen (eine weniger) und eine 1.",
    wrong: wrongs(lines, [
      "Im Ergebnis stehen erst Neunen, dann Nullen, dann eine 1, aber keine 8 und auch keine andere Ziffer dazwischen.",
      "Im Ergebnis stehen genauso viele Neunen wie in der Aufgabe, danach nur noch eine 8 und am Ende eine 1.",
      "Im Ergebnis stehen erst eine 9, dann eine 8, dann nur noch Nullen und am Ende eine 1.",
    ]),
    patternText: "Zähle die Neunen in der Aufgabe. Im Ergebnis stehen eine Neun weniger, dann eine 8, genauso viele Nullen und eine 1.",
    patternCalc: [`99 · 99 = ${lines[1].value}`, `999 · 999 = ${lines[2].value}`],
  };
}

function paeckchen(level: Level, rng: Rng): Draft {
  const pack = level === 1 ? pick(rng, [packNachbarn, packSiebenunddreissig, (r: Rng) => packUngerade(r, 1)])(rng)
    : level === 2 ? pick(rng, [packElfen, (r: Rng) => packUngerade(r, 2)])(rng)
      : pick(rng, [packDreier, packNeuner, packFuenfer])(rng);
  const rule = NAMES_RULE;
  const gapsCount = level === 3 && pack.lines.length > 4 ? 2 : 2;
  const shown = pack.shown;
  const rows = pack.lines.slice(0, shown + gapsCount);
  const mist = (idx: number, value: number) => {
    const prev = rows[idx - 1].value, prev2 = idx >= 2 ? rows[idx - 2].value : prev - (rows[idx].value - prev);
    const lin = prev + (prev - prev2);
    return [
      mk(prev, { message: "Das ist das Ergebnis der Zeile davor.", why: "Du hast das Ergebnis der Zeile davor abgeschrieben. Die neue Zeile hat andere Faktoren.", next: "Rechne die Aufgabe in dieser Zeile selbst aus oder schaue auf das Muster der Ergebnisse.", short: "Das Ergebnis der Zeile davor wurde abgeschrieben.", tag: "abgeschrieben", row: 1, rule }),
      mk(lin, { message: "Die Ergebnisse ändern sich nicht immer gleich stark.", why: "Du hast angenommen, dass sich die Ergebnisse jedes Mal um dasselbe ändern. Das stimmt hier nicht.", next: "Prüfe die Unterschiede der ersten Ergebnisse. Bleiben sie gleich?", short: "Die Unterschiede der Ergebnisse bleiben nicht gleich.", tag: "gleichmäßig angenommen", row: 1, rule }),
    ].filter((m) => m.value !== value);
  };
  const gridRows: (Inline | Inline[])[][] = rows.map((r, i) => (i < shown ? [r.left, "=", fmt(r.value)] : [r.left, "=", ng(r.value, { width: fmt(r.value).replace(/\s/g, "").length + 1, mistakes: mist(i, r.value) })]));
  const grid: Content = table(["Rechnung", "", "Ergebnis"], gridRows);
  const next = rows[shown];
  const step1 = stp("Setze das Päckchen fort.", [grid],
    "Vergleiche die ersten Zeilen. Was ändert sich bei den Zahlen links, was bei den Ergebnissen?",
    `In der Zeile davor steht ${rows[shown - 1].left} = ${fmt(rows[shown - 1].value)}. Was ändert sich in der nächsten Zeile?`,
    `Das Päckchen geht weiter: ${rows.slice(shown).map((r) => `${r.left} = ${fmt(r.value)}`).join("; ")}.`,
    [
      wl("Muster suchen", pack.patternText),
      wl("Päckchen fortsetzen", "Wende das Muster an. Kontrolliere, ob die Rechnung stimmt.", ...rows.slice(shown).map((r) => `${r.left} = ${fmt(r.value)}`)),
    ]);
  void next;
  // Schritt 2: ohne Päckchen
  const extraGaps: Content[] = pack.extra.map((e, i) => text(`${e.left} = `, ng(e.value, { width: fmt(e.value).replace(/\s/g, "").length + 1, mistakes: [
    mk(i === 0 ? rows[rows.length - 1].value : pack.extra[0].value, { message: "Das passt zu einer anderen Zeile.", why: "Dieses Ergebnis gehört zu einer anderen Aufgabe des Päckchens. Hier stehen andere Zahlen.", next: "Wende das Muster genau auf die Zahlen dieser Aufgabe an.", short: "Das Ergebnis gehört zu einer anderen Zeile.", tag: "falsche Zeile", row: 0, rule }),
  ] })));
  const step2 = stp("Rechne jetzt ohne Päckchen. Das Muster hilft dir.", extraGaps,
    "Welche Zeile des Päckchens sieht deiner Aufgabe am ähnlichsten? Nutze dasselbe Muster.",
    "Beschreibe das Muster mit Worten. Wende es auf die Zahlen der Aufgabe an.",
    pack.extra.map((e) => `${e.left} = ${fmt(e.value)}`).join("; ") + ".",
    [wl("Muster in Worten", pack.patternText), wl("Anwenden", "Du brauchst nicht jede Zeile auszurechnen. Das Muster liefert das Ergebnis direkt.", ...pack.extra.map((e) => `${e.left} = ${fmt(e.value)}`))]);
  // Schritt 3: Begründung als Auswahl
  const reason = choiceK(rng, pack.right, pack.wrong.map((w) => ({ text: w.text, fb: { message: w.message, why: w.why, next: "Prüfe die Aussage mit den ersten Zeilen des Päckchens.", short: w.message, row: 0, tag: "Muster falsch beschrieben", rule } })));
  const step3 = stp("Welche Beschreibung des Musters stimmt?", [reason],
    "Prüfe jede Aussage an zwei Zeilen des Päckchens. Nur eine stimmt an allen Zeilen.",
    "Streiche Aussagen, die schon in einer Zeile nicht stimmen. Was bleibt übrig?",
    pack.patternText,
    [wl("Aussagen prüfen", "Teste jede Aussage an den ersten Zeilen des Päckchens.", ...pack.patternCalc), wl("Passende Aussage", pack.patternText)]);
  return { intro: [text("Dieses Päckchen hat ein Muster. Die ersten Zeilen sind schon ausgerechnet.")], steps: [step1, step2, step3] };
}

// ===========================================================================
// knobel-rech-zahlenmauer: Zahlenmauer rückwärts

type Wall = number[][];
/** Mauer: row 0 = Spitze (1 Stein), unterste Reihe n Steine */
function buildWall(bottom: number[]): Wall {
  const rows: Wall = [bottom];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => rows[0][i] + x));
  return rows;
}

interface Deduction { r: number; c: number; kind: "sum" | "diff"; from: [number, number][]; value: number }

/** Alle Steine aus den bekannten Steinen durch Addieren und Abziehen bestimmen; null = nicht eindeutig lösbar */
function deduce(wall: Wall, known: boolean[][]): Deduction[] | null {
  const have = known.map((row) => [...row]);
  const out: Deduction[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < wall.length - 1; r++) {
      for (let c = 0; c <= r; c++) {
        const top = [r, c] as [number, number], l = [r + 1, c] as [number, number], rt = [r + 1, c + 1] as [number, number];
        const kt = have[r][c], kl = have[l[0]][l[1]], kr = have[rt[0]][rt[1]];
        if (kl && kr && !kt) { have[r][c] = true; out.push({ r, c, kind: "sum", from: [l, rt], value: wall[r][c] }); changed = true; }
        else if (kt && kl && !kr) { have[rt[0]][rt[1]] = true; out.push({ r: rt[0], c: rt[1], kind: "diff", from: [top, l], value: wall[rt[0]][rt[1]] }); changed = true; }
        else if (kt && kr && !kl) { have[l[0]][l[1]] = true; out.push({ r: l[0], c: l[1], kind: "diff", from: [top, rt], value: wall[l[0]][l[1]] }); changed = true; }
      }
    }
  }
  return have.every((row) => row.every(Boolean)) ? out : null;
}

const wallTable = (rows: Inline[][]): Content => {
  const n = rows.length, cols = 2 * n - 1;
  return {
    t: "table", wall: true,
    rows: rows.map((bricks, r) => {
      const line: Inline[][] = Array.from({ length: cols }, () => [""]);
      bricks.forEach((brick, k) => { line[n - 1 - r + 2 * k] = [brick]; });
      return line;
    }),
  };
};

function zahlenmauer(level: Level, rng: Rng): Draft {
  const n = level + 2; // Steine in der untersten Reihe
  const maxBase = level === 1 ? 9 : level === 2 ? 9 : 12;
  const givenCount = level === 1 ? 3 : level === 2 ? 4 : 5;
  const { wall, known } = retry(() => {
    const bottom = Array.from({ length: n }, () => randInt(rng, 1, maxBase));
    if (new Set(bottom).size < Math.min(n, 3)) return null;
    const w = buildWall(bottom);
    const all: [number, number][] = [];
    w.forEach((row, r) => row.forEach((_, c) => all.push([r, c])));
    const givenCells = sample(rng, all, givenCount);
    const kn = w.map((row, r) => row.map((_, c) => givenCells.some((g) => g[0] === r && g[1] === c)));
    // nicht nur Steine der untersten Reihe, und mindestens ein Stein der untersten Reihe fehlt
    if (givenCells.every((g) => g[0] === n - 1)) return null;
    if (kn[n - 1].every(Boolean)) return null;
    const ded = deduce(w, kn);
    if (!ded) return null;
    const diffs = ded.filter((d) => d.kind === "diff").length;
    if (level === 1 ? diffs !== 1 : level === 2 ? diffs < 2 : diffs < 3) return null;
    // ein Zwischenwert nicht gleich der Spitze verraten: Spitze darf nicht zu groß sein
    if (w[0][0] > (level === 3 ? 120 : 60)) return null;
    return { wall: w, known: kn };
  });
  const steps = deduce(wall, known) as Deduction[];
  const rule = "Jeder Stein ist die Summe der beiden Steine darunter.";
  const idxOf = new Map(steps.map((d, i) => [`${d.r},${d.c}`, i]));
  const maxRow = 4;
  const rowOfStep = (i: number) => Math.min(i, maxRow);
  const rows: Inline[][] = wall.map((row, r) => row.map((v, c) => {
    if (known[r][c]) return fmt(v);
    const d = steps[idxOf.get(`${r},${c}`) as number];
    const [p, q] = d.from.map(([fr, fc]) => wall[fr][fc]);
    const mistakes = d.kind === "diff"
      ? [mk(p + q, { message: "Hier musst du abziehen, nicht addieren.", why: "Der Stein oben ist die Summe der beiden Steine darunter. Ist ein unterer Stein gesucht, musst du den bekannten unteren Stein vom oberen abziehen.", next: "Welche Zahl musst du zu dem unteren Stein addieren, damit der obere herauskommt?", short: "Beim unteren Stein wird abgezogen.", tag: "addiert statt abgezogen", row: rowOfStep(idxOf.get(`${r},${c}`) as number), rule })]
      : [mk(p * q, { message: "Hier wird addiert, nicht multipliziert.", why: "Ein Stein ist die Summe der beiden Steine darunter, nicht ihr Produkt.", next: "Addiere die beiden Steine direkt unter diesem Stein.", short: "Es wird addiert, nicht multipliziert.", tag: "multipliziert", row: rowOfStep(idxOf.get(`${r},${c}`) as number), rule }),
        mk(Math.max(p, q), { message: "Es fehlt ein Stein in der Summe.", why: "Du hast nur einen der beiden Steine darunter benutzt.", next: "Welche zwei Steine liegen direkt unter diesem Stein?", short: "Beide Steine darunter zählen.", tag: "nur ein Stein", row: rowOfStep(idxOf.get(`${r},${c}`) as number), rule })];
    return ng(v, { width: fmt(wall[0][0]).replace(/\s/g, "").length + 1, mistakes });
  }));
  const first = steps[0];
  const firstKnown = first.from.map(([fr, fc]) => fmt(wall[fr][fc]));
  const worked: WorkedLine[] = steps.slice(0, maxRow).map((d, i) => {
    const [p, q] = d.from.map(([fr, fc]) => wall[fr][fc]);
    const calc = d.kind === "sum" ? `${fmt(p)} + ${fmt(q)} = ${fmt(d.value)}` : `${fmt(p)} − ${fmt(q)} = ${fmt(d.value)}`;
    return wl(i === 0 ? "Zuerst" : "Dann", d.kind === "sum" ? `Über den Steinen ${fmt(p)} und ${fmt(q)} steht ihre Summe.` : `Unter dem Stein ${fmt(p)} fehlt ein Stein neben dem Stein ${fmt(q)}. Ziehe ${fmt(q)} von ${fmt(p)} ab.`, calc);
  });
  if (steps.length > maxRow) {
    worked.push(wl("Die übrigen Steine", "Die restlichen Steine findest du genauso. Suche Stellen, an denen zwei von drei Zahlen schon da sind.", ...steps.slice(maxRow, maxRow + 4).map((d) => {
      const [p, q] = d.from.map(([fr, fc]) => wall[fr][fc]);
      return d.kind === "sum" ? `${fmt(p)} + ${fmt(q)} = ${fmt(d.value)}` : `${fmt(p)} − ${fmt(q)} = ${fmt(d.value)}`;
    })));
  }
  return {
    intro: [text(`Jeder Stein ist die Summe der beiden Steine darunter. Einige Steine sind schon da. Finde alle anderen Steine.`)],
    steps: [stp("Ergänze alle fehlenden Steine der Mauer.", [wallTable(rows)],
      "Suche einen Stein mit zwei bekannten Zahlen von drei. Zum Stein gehören die zwei Steine darunter. Die dritte Zahl rechnest du aus.",
      `Die Zahlen ${firstKnown.join(" und ")} stehen schon in der Mauer. Wo kommen die beiden zusammen vor? Daraus ergibt sich ein neuer Stein.`,
      steps.map((d) => fmt(d.value)).join(", ") + " sind die gesuchten Steine in der Reihenfolge, in der man sie findet.",
      worked)],
  };
}

// ===========================================================================
// knobel-rech-operatoren: Rechenzeichen einsetzen (Punkt vor Strich, Klammern)

type Op = "+" | "−" | "·" | ":";
interface Rat { n: number; d: number }
const rat = (n: number, d = 1): Rat => (d < 0 ? { n: -n, d: -d } : { n, d });
const ratGcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ratGcd(b, a % b));
const norm = (x: Rat): Rat => { const g = ratGcd(x.n, x.d) || 1; return { n: x.n / g, d: x.d / g }; };
function apply(a: Rat, op: Op, b: Rat): Rat | null {
  if (op === "+") return norm({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
  if (op === "−") { const n = a.n * b.d - b.n * a.d; return n < 0 ? null : norm({ n, d: a.d * b.d }); }
  if (op === "·") return norm({ n: a.n * b.n, d: a.d * b.d });
  if (b.n === 0) return null;
  return norm(rat(a.n * b.d, a.d * b.n));
}

/** wertet nums[0] op0 nums[1] … aus; bracket = Klammer um die ersten beiden Zahlen (0), die mittleren (1) oder keine (−1); null = nicht ganzzahlig */
function evalExpr(nums: number[], ops: Op[], bracket: number): number | null {
  let values: Rat[] = nums.map((x) => rat(x));
  let os = [...ops];
  if (bracket >= 0) {
    const r = apply(values[bracket], os[bracket], values[bracket + 1]);
    if (!r || r.d !== 1) return null;
    values = [...values.slice(0, bracket), r, ...values.slice(bracket + 2)];
    os = [...os.slice(0, bracket), ...os.slice(bracket + 1)];
  }
  // Punkt vor Strich
  for (let i = 0; i < os.length;) {
    if (os[i] === "·" || os[i] === ":") {
      const r = apply(values[i], os[i], values[i + 1]);
      if (!r || r.d !== 1) return null;
      values.splice(i, 2, r); os.splice(i, 1);
    } else i++;
  }
  let acc = values[0];
  for (let i = 0; i < os.length; i++) {
    const r = apply(acc, os[i], values[i + 1]);
    if (!r || r.d !== 1) return null;
    acc = r;
  }
  return acc.n;
}

/** Wert ohne die Einschränkung auf natürliche Zwischenwerte (nur für die Eindeutigkeit) */
function exactValue(nums: number[], ops: Op[], bracket: number): number {
  const values = [...nums];
  const os = [...ops];
  const calc = (i: number) => {
    const a = values[i], b = values[i + 1], o = os[i];
    values.splice(i, 2, o === "+" ? a + b : o === "−" ? a - b : o === "·" ? a * b : a / b);
    os.splice(i, 1);
  };
  if (bracket >= 0) calc(bracket);
  for (let i = 0; i < os.length;) if (os[i] === "·" || os[i] === ":") calc(i); else i++;
  while (os.length) calc(0);
  return values[0];
}

/** alle Rechenschritte in Worten für den Lösungsweg */
function exprSteps(nums: number[], ops: Op[], bracket: number): string[] {
  type Tok = number | Op | "(" | ")";
  const toks: Tok[] = [];
  nums.forEach((x, i) => {
    if (bracket === i) toks.push("(");
    toks.push(x);
    if (bracket >= 0 && bracket + 1 === i) toks.push(")");
    if (i < ops.length) toks.push(ops[i]);
  });
  const show = (t: Tok[]) => t.join(" ").replace("( ", "(").replace(" )", ")");
  const lines: string[] = [show(toks)];
  const reduceAt = (i: number) => {
    const a = toks[i - 1] as number, op = toks[i] as Op, b = toks[i + 1] as number;
    const r = (apply(rat(a), op, rat(b)) as Rat).n;
    toks.splice(i - 1, 3, r);
    for (let k = 0; k < toks.length - 2; k++) if (toks[k] === "(" && typeof toks[k + 1] === "number" && toks[k + 2] === ")") toks.splice(k, 3, toks[k + 1]);
    lines.push(show(toks));
  };
  // Klammer zuerst
  const open = toks.indexOf("(");
  if (open >= 0) reduceAt(open + 2);
  for (let guard = 0; guard < 10; guard++) {
    const i = toks.findIndex((t) => t === "·" || t === ":");
    if (i < 0) break;
    reduceAt(i);
  }
  for (let guard = 0; guard < 10; guard++) {
    const i = toks.findIndex((t) => t === "+" || t === "−");
    if (i < 0) break;
    reduceAt(i);
  }
  return lines;
}

function operatoren(level: Level, rng: Rng): Draft {
  const slots = level === 1 ? 2 : 3;
  const opSet: Op[] = level === 1 ? ["+", "−", "·"] : ["+", "−", "·", ":"];
  const brackets = level === 3 ? pick(rng, [0, 1]) : -1;
  const found = retry(() => {
    const nums = Array.from({ length: slots + 1 }, () => randInt(rng, 2, level === 1 ? 9 : 12));
    const sol = Array.from({ length: slots }, () => pick(rng, opSet)) as Op[];
    if (new Set(sol).size < Math.min(2, slots)) return null;
    const target = evalExpr(nums, sol, brackets);
    if (target === null || target < 1 || target > 100) return null;
    // die Klammer muss etwas ändern: Sie umschließt ein Plus oder Minus
    if (brackets >= 0 && sol[brackets] !== "+" && sol[brackets] !== "−") return null;
    if (brackets >= 0 && evalExpr(nums, sol, -1) === target) return null;
    // genau eine Belegung der Zeichen trifft das Ziel
    let hits = 0;
    const rec = (i: number, cur: Op[]) => {
      if (i === slots) { if (evalExpr(nums, cur, brackets) === target) hits++; return; }
      for (const o of opSet) rec(i + 1, [...cur, o]);
    };
    rec(0, []);
    if (hits !== 1) return null;
    // auch wer exakt rechnet (Zwischenwert negativ oder ein Bruch), darf keine zweite Belegung finden, z. B. 5 − 6 + 6 = 5
    let exact = 0;
    const recExact = (i: number, cur: Op[]) => {
      if (i === slots) { if (Math.abs(exactValue(nums, cur, brackets) - target) < 1e-9) exact++; return; }
      for (const o of opSet) recExact(i + 1, [...cur, o]);
    };
    recExact(0, []);
    if (exact !== 1) return null;
    // keine Zahl, bei der alle Rechnungen gleich ausgehen: nicht alle Zahlen gleich
    if (new Set(nums).size < 2) return null;
    return { nums, sol, target };
  });
  const { nums, sol, target } = found;
  const opText = (o: Op) => o;
  const noDot = brackets < 0 && !sol.some((o) => o === "·" || o === ":");
  const gaps = sol.map((answerOp, i) => selK(opSet, opSet.indexOf(answerOp), (wrongIndex) => {
    const trial = [...sol];
    trial[i] = opSet[wrongIndex];
    const v = evalExpr(nums, trial, brackets);
    return {
      message: v === null ? (opSet[wrongIndex] === "−" ? "Dabei käme eine negative Zahl heraus." : "Das geht nicht ohne Rest auf.") : `Mit diesem Zeichen kommt nicht ${fmt(target)} heraus.`,
      why: v === null
        ? (opSet[wrongIndex] === "−" ? `Wenn du an dieser Stelle „−“ nimmst, rechnest du eine kleinere Zahl minus eine größere. Das ergibt eine negative Zahl.` : `Wenn du an dieser Stelle „:“ nimmst, geht die Division nicht ohne Rest auf.`)
        : `Wenn die anderen Zeichen stimmen, kommt mit „${opText(opSet[wrongIndex])}“ an dieser Stelle ${fmt(v)} heraus.`,
      next: "Rechne die ganze Aufgabe mit deinen Zeichen aus. Beachte Punkt vor Strich und die Klammern.",
      short: `Mit „${opText(opSet[wrongIndex])}“ stimmt das Ergebnis nicht.`,
      row: 1, tag: "falsches Zeichen",
      rule: brackets >= 0 ? "Zuerst die Klammer, dann Punkt vor Strich." : "Punkt vor Strich: Mal und Geteilt werden zuerst gerechnet.",
    };
  }));
  const parts: Inline[] = [];
  nums.forEach((x, i) => {
    if (brackets === i) parts.push("(");
    parts.push(fmt(x));
    if (brackets >= 0 && brackets + 1 === i) parts.push(")");
    if (i < slots) parts.push(" ", gaps[i], " ");
  });
  parts.push(` = ${fmt(target)}`);
  const joined: Inline[] = [];
  for (const p of parts) { const last = joined[joined.length - 1]; if (typeof p === "string" && typeof last === "string") joined[joined.length - 1] = last + p; else joined.push(p); }
  const calc = exprSteps(nums, sol, brackets);
  const expr = calc[0];
  return {
    intro: [text(level === 3 ? "Setze Rechenzeichen so ein, dass die Rechnung stimmt. Die Klammer bleibt, wo sie steht. Es gibt genau eine Lösung." : "Setze die Rechenzeichen so ein, dass die Rechnung stimmt. Es gibt genau eine Lösung. Es gilt Punkt vor Strich.")],
    steps: [stp("Wähle für jede Lücke das richtige Rechenzeichen.", [text(...joined)],
      "Probiere an der ersten Lücke ein Zeichen aus und rechne nach. Kommst du dem Ziel näher?",
      `Das Ziel ist ${fmt(target)}, die Zahlen sind ${nums.map(fmt).join(", ")}. Liegt das Ziel eher bei der Summe oder bei einem Produkt dieser Zahlen?`,
      `${expr} = ${fmt(target)}`,
      [wl("Zeichen finden", "Probiere Zeichen aus. Prüfe jedes Mal mit Punkt vor Strich" + (brackets >= 0 ? ". Die Klammer kommt zuerst." : ".")), wl("Rechnung mit den Zeichen", "So sieht die Aufgabe mit den richtigen Zeichen aus.", `${calc[0]} = ${fmt(target)}`), ...calc.slice(1).map((c, i) => wl(i === 0 ? (brackets >= 0 ? "Zuerst die Klammer" : noDot ? "Von links nach rechts" : "Zuerst Mal und Geteilt") : "Dann weiter", i === 0 ? (brackets >= 0 ? "Zuerst die Klammer, dann Punkt vor Strich." : noDot ? "Es gibt kein Mal und kein Geteilt. Rechne von links nach rechts." : "Punkt vor Strich: Mal und Geteilt zuerst, sonst von links nach rechts.") : "Rechne wieder den nächsten Schritt aus.", `${calc[i]} wird zu ${c}`))])],
  };
}

// ===========================================================================
// knobel-rech-seerose: Die Seerose

function seerose(level: Level, rng: Rng): Draft {
  const f = level === 1 ? 2 : level === 2 ? pick(rng, [3, 4]) : 2;
  const p = level === 3 ? pick(rng, [2, 3]) : 1;
  const total = level === 3 ? p * randInt(rng, 8, 14) : level === 2 ? randInt(rng, 10, 24) : randInt(rng, 14, 40);
  const frac = (k: number) => {
    const d = f ** k;
    return d === 2 ? "die Hälfte" : d === 3 ? "ein Drittel" : d === 4 ? "ein Viertel" : d === 8 ? "ein Achtel" : d === 9 ? "ein Neuntel" : d === 16 ? "ein Sechzehntel" : `ein ${d}tel`;
  };
  const part = (k: number) => (f ** k === 2 ? "zur Hälfte" : `zu ${frac(k).replace(/^ein /, "einem ")}`);
  const growsLeaf = level === 3 ? `Alle ${p} Tage ${f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : "vervierfacht"} sich die Zahl der Blätter` : `Jeden Tag ${f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : "vervierfacht"} sich die Zahl der Blätter`;
  const grows = level === 3 ? `Alle ${p} Tage wird sie ${f === 2 ? "doppelt" : `${f}-mal`} so groß` : f === 2 ? "Jeden Tag wird sie doppelt so groß" : f === 3 ? "Jeden Tag wird sie dreimal so groß" : "Jeden Tag wird sie viermal so groß";
  const what = pick(rng, [["Seerose", "der See", "Die Seerose"], ["Alge", "der Teich", "Die Alge"], ["Wasserpflanze", "der Tümpel", "Die Wasserpflanze"]]);
  const rule = `${grows}. Dann ist sie einen Wachstumsschritt davor nur ${f === 2 ? "halb" : f === 3 ? "ein Drittel" : "ein Viertel"} so groß.`;
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const dayOf = (k: number) => total - k * p;
  const half = ng(dayOf(1), { mistakes: [
    mi(total % f === 0 ? total / f : -1, "So schnell wächst sie nicht.", `Wenn du ${fmt(total)} Tage durch ${f} teilst, gehst du davon aus, dass sie jeden Tag gleich viel dazu bekommt. Sie wird aber mit einem Faktor größer.`, "Wie viel Platz hat sie am Tag vor dem vollen See? Wie viel am Tag davor?", "Es wird nicht gleichmäßig breiter.", "Zeit geteilt", 0),
    mi(dayOf(2), "Das ist schon zu lange her.", "Du bist zwei Schritte zurückgegangen. Gefragt ist ein einziger Schritt.", "Wie groß war die Fläche einen Schritt vorher? Wie viel Fläche ist am letzten Schritt dazugekommen?", "Ein Schritt zurück genügt.", "zu weit zurück", 0),
  ] });
  const second = ng(dayOf(2), { mistakes: [
    mi(dayOf(1), "Das ist erst ein Schritt zurück.", `An diesem Tag ist erst ${f === 2 ? "die Hälfte" : f === 3 ? "ein Drittel" : "ein Viertel"} bedeckt. Gesucht ist aber der Tag, an dem erst ${frac(2)} bedeckt war.`, "Gehe noch einen Schritt weiter zurück und teile die Fläche noch einmal.", "Zwei Schritte zurück.", "ein Schritt fehlt", 1),
    mi(dayOf(3), "Das ist zu weit zurück.", "Du bist einen Schritt zu weit zurückgegangen.", "Wie oft musst du teilen, um auf diesen Bruchteil zu kommen? Zähle die Schritte.", "Es sind genau zwei Schritte.", "zu weit zurück", 1),
  ] });
  const k = level === 3 ? p * randInt(rng, 4, 8) : f === 2 ? randInt(rng, 6, 14) : f === 3 ? randInt(rng, 4, 9) : randInt(rng, 3, 7);
  const steps = k / p;
  const count = f ** steps;
  const blatt = ng(count, { width: String(count).length + 1, mistakes: [
    mi(f * steps, "Das wäre zu wenig.", `Du hast ${fmt(f)} mit ${fmt(steps)} multipliziert. Bei jedem Schritt wird aber mit ${fmt(f)} malgenommen, und zwar immer wieder.`, `Rechne in Schritten: Nach einem Schritt sind es ${fmt(f)}. Wie viele sind es nach dem nächsten Schritt?`, "Es wird immer wieder malgenommen.", "nur einmal malgenommen", 0),
    mi(count / f, "Ein Schritt ist zu wenig.", "Du hast einen Schritt zu wenig gerechnet.", "Zähle noch einmal, wie viele Schritte es sind.", "Ein Schritt fehlt.", "Schritt vergessen", 0),
    mi(steps ** f, "Anzahl der Schritte und Faktor sind vertauscht.", "Du hast die Zahl der Schritte so oft mit sich selbst malgenommen, wie der Faktor angibt. Es ist umgekehrt: Der Faktor wird so oft malgenommen, wie Schritte vergangen sind.", "Wie oft wird mit dem Faktor multipliziert?", "Faktor und Anzahl vertauscht.", "vertauscht", 0),
  ] });
  const rowsTable = (label: string) => label;
  void rowsTable;
  const plant = `die ${what[0]}`;
  const start = `Am Anfang bedeckt ${plant} nur ein kleines Stück. ${grows}. Nach ${fmt(total)} Tagen ist ${what[1]} ganz bedeckt.`;
  const startKey = `${what[2]} bedeckt am ersten Tag ein kleines Stück. ${grows}. Nach ${fmt(total)} Tagen ist ${what[1]} ganz bedeckt.`;
  const stepsOut = [
    { ...stp(`Nach wie vielen Tagen war ${what[1]} nur ${part(1)} bedeckt?`, [text(`Das war nach `, half, " Tagen.")],
      `Bei jedem Wachstumsschritt wird sie ${f === 2 ? "doppelt" : f === 3 ? "dreimal" : "viermal"} so groß. Wie groß war sie einen Schritt vor dem Ende?`,
      `Wie lange dauert ein Wachstumsschritt? Gehe vom Tag ${fmt(total)} genau einen Schritt zurück.`,
      `Nach ${fmt(dayOf(1))} Tagen war ${what[1]} nur ${part(1)} bedeckt.`,
      [wl("Rückwärts denken", `Zum Schluss wächst sie auf das ${f === 2 ? "Doppelte" : (f === 3 ? "Dreifache" : "Vierfache")}. Einen Schritt davor war ${what[1]} nur ${part(1)} bedeckt.`), wl("Tag bestimmen", `Ein Schritt dauert ${p === 1 ? "einen Tag" : `${fmt(p)} Tage`}.`, `${fmt(total)} − ${fmt(p)} = ${fmt(dayOf(1))}`)]), keyInstruction: `An welchem Tag war ${what[1]} nur ${frac(1)} bedeckt?` },
    { ...stp(`Nach wie vielen Tagen war ${what[1]} nur ${part(2)} bedeckt?`, [text(`Das war nach `, second, " Tagen.")],
      "Gehe noch einen Wachstumsschritt weiter zurück. Was passiert mit der Fläche dabei?",
      `Zwei Schritte zurück von Tag ${fmt(total)}. Wie lange dauern zwei Schritte?`,
      `Nach ${fmt(dayOf(2))} Tagen war ${what[1]} nur ${part(2)} bedeckt.`,
      [wl("Noch einen Schritt zurück", `Wieder teilt sich die Fläche durch ${f}. Dann ist ${what[1]} nur noch ${part(2)} bedeckt.`), wl("Tag bestimmen", "Zwei Schritte zurück vom Tag der vollen Fläche.", `${fmt(total)} − ${fmt(2 * p)} = ${fmt(dayOf(2))}`)]), keyInstruction: `An welchem Tag war ${what[1]} nur ${frac(2)} bedeckt?` },
    stp(`Eine Pflanze fängt mit einem Blatt an. ${growsLeaf}. Wie viele Blätter sind es nach ${fmt(k)} Tagen?`, [text(`Nach ${fmt(k)} Tagen sind es `, blatt, " Blätter.")],
      `Wie viele Blätter sind es nach dem ersten Wachstumsschritt? Und nach dem zweiten?`,
      `Rechne in Schritten: Jeder Schritt macht aus der Anzahl das ${f === 2 ? "Doppelte" : (f === 3 ? "Dreifache" : "Vierfache")}. Wie viele Schritte sind in ${fmt(k)} Tagen vergangen?`,
      `Nach ${fmt(steps)} Schritten sind es ${fmt(count)} Blätter, denn ${fmt(steps)}-mal wird mit ${f} malgenommen.`,
      [wl("Schritte zählen", `In ${fmt(k)} Tagen gibt es ${fmt(steps)} Wachstumsschritte.`), wl("Schritt für Schritt", `Jedes Mal wird mit ${f} multipliziert, ${fmt(steps)}-mal.`, ...Array.from({ length: Math.min(steps, 5) }, (_, i) => `Nach ${i + 1} Schritt${i ? "en" : ""} sind es ${fmt(f ** (i + 1))}.`), ...(steps > 5 ? [`Das geht so weiter, jedes Mal mal ${f}.`, `Nach ${fmt(steps)} Schritten sind es ${fmt(count)}.`] : []))]),
  ];
  if (level === 3) {
    const right = "Am letzten Schritt kommt so viel dazu, wie schon da war. Darum war vorher erst die Hälfte da.";
    const mk3 = (text: string, message: string, why: string, next: string, short: string, tag: string) => ({ text, fb: { message, why, next, short, row: 1, tag } });
    stepsOut.push(stp(`Warum war ${what[1]} einen Schritt vor dem Ende erst halb bedeckt?`, [choiceK(rng, right, [
      mk3("Jeden Schritt kommt gleich viel dazu. Darum war vorher schon fast alles bedeckt gewesen.", "Es kommt nicht jeden Schritt gleich viel dazu.", "Die Pflanze wächst mit einem Faktor. Je größer sie ist, desto mehr kommt in einem Schritt dazu.", "Wie viel kommt im ersten Schritt dazu, wie viel im letzten?", "Der Zuwachs wird immer größer.", "gleichmäßig angenommen"),
      mk3("Am Anfang wächst die Pflanze schnell, am Ende langsam. Darum war vorher fast alles da.", "Es ist umgekehrt.", "Der Zuwachs hängt von der Größe ab. Am Ende ist die Pflanze groß, also kommt in einem Schritt am meisten dazu.", "Wann kommt in einem Schritt mehr dazu: wenn die Pflanze klein ist oder wenn sie groß ist?", "Am Ende wächst sie am stärksten.", "Richtung vertauscht"),
      mk3("Am letzten Schritt kommt ein Viertel dazu. Darum waren vorher drei Viertel der Fläche bedeckt.", "Prüfe, wie viel am letzten Schritt dazukommt.", "Die Fläche wird verdoppelt. Dann kommt so viel dazu, wie schon da war, nicht nur ein Viertel.", "Wie groß ist die Fläche vor dem letzten Schritt im Vergleich zur vollen Fläche?", "Es kommt so viel dazu, wie schon da war.", "Zuwachs falsch"),
    ])],
      "Was ist am letzten Schritt die Fläche vorher, was die Fläche nachher? Wie viel mal so groß ist es?",
      "Wie groß ist die Fläche vor dem letzten Schritt im Vergleich zur vollen Fläche?",
      right,
      [wl("Fläche vergleichen", "Vor dem letzten Schritt ist die Fläche halb so groß wie danach."), wl("Folgerung", "Die ganze Fläche ist doppelt so groß wie die bedeckte Fläche einen Schritt davor.")]));
  }
  return { intro: [{ ...text(start), keyAs: [text(startKey)] }], steps: stepsOut };
}

export const knobelK5Kap2Blocks: BlockDef[] = [
  block("knobel-rech-paeckchen", ALL, paeckchen),
  block("knobel-rech-zahlenmauer", ALL, zahlenmauer),
  block("knobel-rech-operatoren", ALL, operatoren),
  block("knobel-rech-seerose", ALL, seerose),
];

void coin; void shuffle;
