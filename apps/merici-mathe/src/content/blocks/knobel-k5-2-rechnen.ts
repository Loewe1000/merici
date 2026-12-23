// Klasse 5 · Kapitel 2 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Rechnen mit natürlichen Zahlen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Päckchen mit Muster, Zahlenmauer mit Haken, Rechenzeichen einsetzen, die Seerose.
// Die App prüft alles selbst: feste Zahlen oder Bedingungen (accept, distinct). Vorne steht oft eine Vermutung ohne Wertung.

import type { BlockDef, Content, Inline, Level, Pt, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, stp, table, text, vermutung, wl } from "./util-knobel5";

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
  /** statt der ganzen Zahl werden zwei Anzahlen abgefragt (sehr lange Ergebnisse) */
  counts?: { left: string; labels: [string, string]; values: [number, number] }[];
  picture?: Content;
  /** Umkehrfrage: vom Ergebnis zurück zur Aufgabe */
  back: { parts: Inline[]; calc: string[] };
  /** Stufe 2: Schritte, an denen das Muster bricht (ersetzen das bloße Überspringen) */
  limit?: Draft["steps"];
}

const NAMES_RULE = "Ein Muster hilft nur, wenn du es erst prüfst: Schau, was sich von Zeile zu Zeile ändert.";

/** falsche Aussagen bekommen dieselbe Rückmeldung mit einer Zeile des Päckchens */
const wrongs = (pack: Line[], texts: string[]) => texts.map((t) => ({ text: t, message: "Diese Aussage stimmt nicht in allen Zeilen.", why: `Prüfe die Aussage an der Zeile ${pack[2].left} = ${fmt(pack[2].value)}. Dort stimmt sie nicht.` }));

function packNachbarn(rng: Rng): Pack {
  const a = randInt(rng, 7, 16);
  const lines: Line[] = Array.from({ length: 5 }, (_, k) => ({ left: `${a - k} · ${a + k}`, value: (a - k) * (a + k) }));
  const k1 = randInt(rng, 5, 6), k2 = k1 === 5 ? 6 : 5;
  const back = a * a - 16;
  return {
    back: { parts: [`Welche Aufgabe aus diesem Päckchen ergibt ${fmt(back)}? Die kleinere Zahl steht vorn. `, ng(a - 4), " · ", ng(a + 4)], calc: [`${a - 4} · ${a + 4} = ${fmt(back)}`] },
    lines, shown: 3,
    extra: [{ left: `${a - k1} · ${a + k1}`, value: a * a - k1 * k1 }, { left: `${a - k2} · ${a + k2}`, value: a * a - k2 * k2 }],
    right: "Die Summe bleibt gleich, die Zahlen rücken auseinander.",
    wrong: wrongs(lines, [
      "Eine Zahl wächst, eine sinkt. Das Ergebnis bleibt gleich.",
      "Das Ergebnis sinkt jedes Mal um gleich viel.",
      "Beide Zahlen werden kleiner. Darum sinkt das Ergebnis.",
    ]),
    patternText: `Die Faktoren haben immer dieselbe Summe, nämlich ${2 * a}. Je weiter sie auseinander liegen, desto kleiner ist das Produkt.`,
    patternCalc: [`${a} · ${a} = ${a * a}`, `${a - 1} · ${a + 1} = ${a * a - 1}`, `${a - 2} · ${a + 2} = ${a * a - 4}`],
  };
}

function packSiebenunddreissig(rng: Rng): Pack {
  const j0 = randInt(rng, 1, 4);
  const lines: Line[] = Array.from({ length: 4 }, (_, i) => ({ left: `37 · ${3 * (j0 + i)}`, value: 111 * (j0 + i) }));
  const ja = randInt(rng, 9, 12), jb = retry(() => { const v = randInt(rng, 9, 12); return v === ja ? null : v; });
  const jc = randInt(rng, 13, 18);
  return {
    back: { parts: ["37 · ", ng(3 * jc), ` = ${fmt(111 * jc)}`], calc: [`${fmt(111 * jc)} : 111 = ${jc}`, `${jc} · 3 = ${3 * jc}`] },
    lines, shown: 2,
    extra: [{ left: `37 · ${3 * ja}`, value: 111 * ja }, { left: `37 · ${3 * jb}`, value: 111 * jb }],
    right: "Drei mehr rechts heißt 111 mehr hinten.",
    wrong: wrongs(lines, [
      "Drei mehr rechts heißt 3 mehr hinten.",
      "Drei mehr rechts heißt 37 mehr hinten.",
      "Drei mehr rechts heißt 9 mehr hinten.",
    ]),
    patternText: "37 · 3 ergibt 111. Bei 37 · 6 kommt die 111 zweimal vor, also 222. Jeder weitere Schritt bringt 111 dazu.",
    patternCalc: ["37 · 3 = 111", `37 · ${3 * j0} = ${111 * j0}`],
  };
}

function packUngerade(rng: Rng): Pack {
  const odds = (n: number) => Array.from({ length: n }, (_, i) => 2 * i + 1);
  const leftOf = (n: number) => (n <= 5 ? odds(n).join(" + ") : `1 + 3 + … + ${2 * n - 1}`);
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: odds(i + 2).join(" + "), value: (i + 2) * (i + 2) }));
  const nA = randInt(rng, 7, 12);
  const nB = retry(() => { const v = randInt(rng, 6, 12); return v === nA ? null : v; });
  const nC = randInt(rng, 13, 16);
  return {
    back: { parts: ["Welche Zahl steht am Ende? 1 + 3 + 5 + … + ", ng(2 * nC - 1, { mistakes: [
      mk(nC, { message: "So viele Zahlen sind es. Gefragt ist die letzte.", why: "Die Anzahl der Zahlen und die letzte Zahl sind verschieden.", next: "Zähle die ungeraden Zahlen weiter, bis du so viele hast.", short: "Gefragt ist die letzte Zahl.", tag: "Anzahl statt letzte Zahl", row: 0 }),
      mk(2 * nC + 1, { message: "Eine Zahl zu weit.", why: "Die erste ungerade Zahl ist 1, nicht 3.", next: "Prüfe an 1 + 3: Wie heißt die letzte Zahl bei 2 Zahlen?", short: "Eine Zahl zu weit.", tag: "eine zu weit", row: 0 }),
    ] }), ` = ${fmt(nC * nC)}`], calc: [`${nC} · ${nC} = ${fmt(nC * nC)}`, `2 · ${nC} − 1 = ${2 * nC - 1}`] },
    lines, shown: 2,
    extra: [{ left: leftOf(nA), value: nA * nA }, { left: leftOf(nB), value: nB * nB }],
    right: "Die Anzahl der Zahlen mal sich selbst.",
    wrong: wrongs(lines, [
      "Die letzte Zahl mal zwei, also immer doppelt.",
      "Von Zeile zu Zeile kommt immer 3 dazu.",
      "Die Anzahl der Zahlen mal zwei.",
    ]),
    patternText: "Zähle die Summanden. Bei zwei Zahlen kommt 2 · 2 heraus, bei drei Zahlen 3 · 3. Die Summe ist die Anzahl mal sich selbst.",
    patternCalc: [`1 + 3 = ${2 * 2}`, `1 + 3 + 5 = ${3 * 3}`],
    picture: squarePic,
  };
}

/** Winkel um Winkel wächst ein Quadrat: jede neue ungerade Zahl ist ein Winkel */
const squarePic: Content = {
  t: "grid", cols: 5, rows: 5,
  filled: Array.from({ length: 25 }, (_, i) => [i % 5, Math.floor(i / 5)] as Pt),
  polygons: [1, 2, 3, 4, 5].map((k) => ({ points: [[0, 5 - k], [k, 5 - k], [k, 5], [0, 5]] as Pt[] })),
  caption: "Jeder neue Winkel hat eine ungerade Zahl an Kästchen.",
};

/** 9 · 9 + 7 = 88, 98 · 9 + 6 = 888, … */
function packAchten(rng: Rng): Pack {
  const left = (n: number) => `${"987654321".slice(0, n)} · 9 + ${8 - n}`;
  const val = (n: number) => Number("8".repeat(n + 1));
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: left(i + 1), value: val(i + 1) }));
  // die Umkehrfrage nimmt nie die Zeile mit „+ 0“
  const nC = randInt(rng, 6, 7);
  const rest = [6, 7, 8].filter((v) => v !== nC);
  const nA = pick(rng, rest), nB = rest.find((v) => v !== nA) as number;
  const big = 987654321 * 9;
  const limit: Draft["steps"] = [
    vermutung("Geht das Päckchen mit 987654321 genauso weiter?", ["Ja, es geht immer so weiter.", "Nein, irgendwo hakt es."], 1),
    stp("Prüfe es. Rechne schriftlich und vergleiche mit zehn Achten.",
      [text("987654321 · 9 = ", ng(big, { width: 11 })),
        text("Für zehn Achten musst du dann ", ng(1, { width: 3, mistakes: [
          mk(0, { message: "Vergleiche beide Zahlen Stelle für Stelle.", why: "Dein Ergebnis und zehn Achten sind nicht gleich.", next: "Schau auf die letzte Stelle.", short: "Die letzte Stelle ist anders.", tag: "Unterschied übersehen", row: 1 }),
        ] }), " ", selK(["abziehen", "dazuzählen"], 0, () => ({ message: "Welche Zahl ist größer?", why: "Dein Ergebnis ist schon größer als zehn Achten.", next: "Vergleiche die letzte Stelle beider Zahlen.", short: "Das Ergebnis ist zu groß.", tag: "Richtung vertauscht", row: 1 })), ".")],
      "Rechne von rechts nach links und merke den Übertrag.",
      "Vergleiche dein Ergebnis mit 8888888888. Welche Zahl ist größer?",
      `987654321 · 9 ergibt ${fmt(big)}. Das ist 1 mehr als zehn Achten.`,
      [wl("Nachrechnen", "Rechne die nächste Zeile aus.", `987654321 · 9 = ${fmt(big)}`), wl("Grenze finden", "Hinter dem Plus stand erst 2, dann 1, dann 0. Jetzt müsste man 1 abziehen. Mit Plus geht das Muster nicht weiter.", `${fmt(big)} − 1 = ${fmt(big - 1)}`)]),
  ];
  return {
    limit,
    back: { parts: [`Welche Zeile aus diesem Muster ergibt ${fmt(val(nC))}? `, ng(Number("987654321".slice(0, nC))), ` · 9 + ${8 - nC}`], calc: [`${left(nC)} = ${fmt(val(nC))}`] },
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: left(nA), value: val(nA) }, { left: left(nB), value: val(nB) }],
    right: "Eine Ziffer mehr vorn gibt eine 8 mehr.",
    wrong: wrongs(lines, [
      "Eine Ziffer mehr vorn gibt eine 9 mehr.",
      "Die Achten sind so viele wie die Ziffern vorn.",
      "Das Ergebnis wächst jedes Mal um 800.",
    ]),
    patternText: "Im Ergebnis stehen nur Achten. Es ist immer eine Acht mehr, als die erste Zahl Ziffern hat.",
    patternCalc: [`9 · 9 + 7 = ${val(1)}`, `98 · 9 + 6 = ${val(2)}`],
  };
}

function packElfen(rng: Rng): Pack {
  const ones = (n: number) => "1".repeat(n);
  const sq = (n: number) => Number(ones(n)) ** 2;
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: `${ones(i + 1)} · ${ones(i + 1)}`, value: sq(i + 1) }));
  // höchstens 8 Einsen: ab 9 rechnet der Computer die letzte Stelle nicht mehr genau
  const nA = randInt(rng, 6, 8), nB = retry(() => { const v = randInt(rng, 6, 8); return v === nA ? null : v; });
  const nC = [6, 7, 8].find((v) => v !== nA && v !== nB) as number;
  const written = table(null, [
    ["1", "1", "1", "", ""],
    ["", "1", "1", "1", ""],
    ["", "", "1", "1", "1"],
    ["1", "2", "3", "2", "1"],
  ]);
  const rule = "In jeder Stelle steht nur eine Ziffer. Ab 10 gibt es einen Übertrag.";
  const many = randInt(rng, 10, 12);
  const word = ["zehn", "elf", "zwölf"][many - 10];
  const bend = `Eine Spalte ergibt ${many}. Der Übertrag stört die Reihe.`;
  const limit: Draft["steps"] = [
    vermutung(`Geht das auch mit ${word} Einsen so weiter, also bis ${many} hoch?`, [`Ja, die Ziffern zählen bis ${many}.`, "Nein, etwas ändert sich."], 1),
    stp(`So sieht 111 · 111 schriftlich aus. Die unterste Zeile ist die Summe. Denke an ${word} Einsen mal ${word} Einsen.`,
      [written, text("In der vollsten Spalte stehen dann ", ng(many, { width: 3, mistakes: [
        mk(many - 1, { message: "Zähle noch einmal.", why: "Bei 111 sind es 3 Einsen in der Mitte, so viele wie im Faktor.", next: "Vergleiche die Zahl der Einsen mit der Mitte.", short: "So viele wie im Faktor.", tag: "eine zu wenig", row: 0 }),
        mk(2 * many, { message: "Nur eine Spalte zählt.", why: "Du hast die Einsen beider Faktoren addiert. Gefragt ist eine Spalte.", next: "Zähle im Bild die mittlere Spalte.", short: "Gefragt ist eine Spalte.", tag: "beide Faktoren addiert", row: 0 }),
      ] }), " Einsen."),
        choiceK(rng, bend, [
          { text: `In der Mitte steht einfach ${many}. Sonst bleibt alles gleich.`, fb: { message: "In eine Stelle passt nur eine Ziffer.", why: `Die ${many} kann nicht in einer einzigen Stelle stehen.`, next: `Überlege, was du beim Addieren mit ${many} machst.`, short: `${many} passt nicht in eine Stelle.`, tag: "Übertrag vergessen", row: 1, rule } },
          { text: `Die Spalte ergibt ${many - 10}. Die anderen Stellen bleiben gleich.`, fb: { message: "Die 1 geht nicht verloren.", why: `Du schreibst ${many - 10}, aber die 1 wandert in die nächste Spalte.`, next: `Wohin kommt die 1 von der ${many}?`, short: "Der Übertrag ändert die Nachbarstelle.", tag: "Übertrag verloren", row: 1, rule } },
        ])],
      "Vergleiche im Bild: Wie viele Einsen hat ein Faktor, wie viele die mittlere Spalte?",
      `Was machst du beim schriftlichen Addieren, wenn eine Spalte ${many} ergibt?`,
      `Die vollste Spalte hat ${many} Einsen. ${bend}`,
      [wl("Spalten zählen", "Die mittlere Spalte hat so viele Einsen wie jeder Faktor.", `${many} Einsen`), wl("Übertrag", `Du schreibst ${many - 10} und merkst 1. Die Nachbarstelle wird dadurch mindestens 10. Darum endet die schöne Reihe.`)]),
  ];
  return {
    limit,
    back: { parts: [`Welche Zahl mal sich selbst ergibt ${fmt(sq(nC))}? `, ng(Number(ones(nC)))], calc: [`${ones(nC)} · ${ones(nC)} = ${fmt(sq(nC))}`] },
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${ones(nA)} · ${ones(nA)}`, value: sq(nA) }, { left: `${ones(nB)} · ${ones(nB)}`, value: sq(nB) }],
    right: "Erst zählen die Ziffern hoch, dann wieder runter.",
    wrong: wrongs(lines, [
      "Die Ziffern zählen nur hoch und hören dann auf.",
      "Es stehen nur Einsen und Zweien im Ergebnis.",
      "Das Ergebnis hat so viele Stellen wie beide Faktoren.",
    ]),
    patternText: "Bei 11 · 11 steigen die Ziffern bis 2 und fallen wieder. Bei 111 · 111 steigen sie bis 3, und so weiter. Die größte Ziffer ist die Anzahl der Einsen.",
    patternCalc: [`11 · 11 = ${sq(2)}`, `111 · 111 = ${sq(3)}`],
  };
}

function packFuenfer(rng: Rng): Pack {
  const a0 = randInt(rng, 1, 3);
  const tens = a0 + 1;
  const lines: Line[] = Array.from({ length: 4 }, (_, i) => { const n = 10 * (a0 + i) + 5; return { left: `${n} · ${n}`, value: n * n }; });
  const ba = randInt(rng, 7, 9), bb = retry(() => { const v = randInt(rng, 7, 9); return v === ba ? null : v; });
  const line = (b: number): Line => ({ left: `${10 * b + 5} · ${10 * b + 5}`, value: (10 * b + 5) ** 2 });
  const bc = randInt(rng, 10, 12);
  return {
    back: { parts: [`Welche Zahl mal sich selbst ergibt ${fmt((10 * bc + 5) ** 2)}? `, ng(10 * bc + 5)], calc: [`${bc} · ${bc + 1} = ${bc * (bc + 1)}`, `${10 * bc + 5} · ${10 * bc + 5} = ${fmt((10 * bc + 5) ** 2)}`] },
    lines, shown: 2, extra: [line(ba), line(bb)],
    right: "Vorn Zehner mal nächste Zahl, hinten 25.",
    wrong: wrongs(lines, [
      "Vorn Zehner mal sich selbst, hinten 25.",
      "Vorn Zehner mal zwei, hinten 25.",
      "Vorn die Zehnerzahl selbst, hinten 25.",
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
  const nA = randInt(rng, 5, 7), nB = retry(() => { const v = randInt(rng, 5, 7); return v === nA ? null : v; });
  const nC = [5, 6, 7].find((v) => v !== nA && v !== nB) as number;
  const resultC = Number("2".repeat(nC) + "1".repeat(nC));
  const [fa, fb] = [Number(threes(nC)), Number(sixes(nC))];
  const factor = (v: number) => ng(v, { accept: `x = ${fa} or x = ${fb}`, distinct: "f", acceptMessage: "Diese Zahl passt nicht. Schau dir die Zeilen oben an." });
  return {
    back: { parts: [`Welche Aufgabe aus diesem Päckchen ergibt ${fmt(resultC)}? `, factor(fa), " · ", factor(fb)], calc: [`${threes(nC)} · ${sixes(nC)} = ${fmt(resultC)}`] },
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${threes(nA)} · ${sixes(nA)}`, value: val(nA) }, { left: `${threes(nB)} · ${sixes(nB)}`, value: val(nB) }],
    right: "Gleich viele Zweien und Einsen wie Dreien.",
    wrong: wrongs(lines, [
      "So viele Zweien wie Dreien, dann eine einzige 1.",
      "Immer eine Zwei mehr als es Einsen gibt.",
      "Erst Dreien wie oben, dann gleich viele Einsen.",
    ]),
    patternText: "Bei 33 · 67 kommt 2211 heraus: zwei Zweien, zwei Einsen. Bei 333 · 667 sind es drei Zweien und drei Einsen. Es gibt so viele Zweien und Einsen wie Dreien.",
    patternCalc: [`33 · 67 = ${lines[1].value}`, `333 · 667 = ${lines[2].value}`],
    counts: [nA, nB].map((n) => ({ left: `${threes(n)} · ${sixes(n)}`, labels: ["Zweien", "Einsen"] as [string, string], values: [n, n] as [number, number] })),
  };
}

function packNeuner(rng: Rng): Pack {
  const nines = (n: number) => Number("9".repeat(n));
  const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({ left: `${nines(i + 1)} · ${nines(i + 1)}`, value: nines(i + 1) ** 2 }));
  const nA = randInt(rng, 5, 7), nB = retry(() => { const v = randInt(rng, 5, 7); return v === nA ? null : v; });
  const nC = [5, 6, 7].find((v) => v !== nA && v !== nB) as number;
  return {
    back: { parts: [`Welche Zahl mal sich selbst ergibt ${fmt(nines(nC) ** 2)}? `, ng(nines(nC))], calc: [`${nines(nC)} · ${nines(nC)} = ${fmt(nines(nC) ** 2)}`] },
    lines, shown: randInt(rng, 2, 3),
    extra: [{ left: `${nines(nA)} · ${nines(nA)}`, value: nines(nA) ** 2 }, { left: `${nines(nB)} · ${nines(nB)}`, value: nines(nB) ** 2 }],
    right: "Neunen, eine 8, Nullen und am Ende eine 1.",
    wrong: wrongs(lines, [
      "Neunen, dann Nullen, dann eine 1, ohne 8.",
      "Gleich viele Neunen wie oben, dann 81.",
      "Immer eine einzige 9, dann 8, Nullen, 1.",
    ]),
    patternText: "Zähle die Neunen in der Aufgabe. Im Ergebnis stehen eine Neun weniger, dann eine 8, genauso viele Nullen und eine 1.",
    patternCalc: [`99 · 99 = ${lines[1].value}`, `999 · 999 = ${lines[2].value}`],
    counts: [nA, nB].map((n) => ({ left: `${nines(n)} · ${nines(n)}`, labels: ["Neunen", "Nullen"] as [string, string], values: [n - 1, n - 1] as [number, number] })),
  };
}

function paeckchen(level: Level, rng: Rng): Draft {
  const pack = level === 1 ? pick(rng, [packNachbarn, packSiebenunddreissig, packUngerade])(rng)
    : level === 2 ? pick(rng, [packElfen, packAchten])(rng)
      : pick(rng, [packDreier, packNeuner, packFuenfer])(rng);
  const rule = NAMES_RULE;
  const gapsCount = 2;
  const shown = level === 2 ? pack.shown : 2;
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
  // Schritt 2: ohne Päckchen; bei sehr langen Ergebnissen nur die Anzahlen
  const extraGaps: Content[] = pack.counts
    ? pack.counts.flatMap((c) => c.values.map((v, i) => text(`Wie viele ${c.labels[i]} stehen im Ergebnis von ${c.left}? `, ng(v, { width: 3, mistakes: [
      mk(v + 1, { message: "Eine zu viel.", why: "Schau in den Zeilen oben nach, wie die Anzahl mit der Aufgabe zusammenhängt.", next: "Zähle die Ziffern der ersten Zahl und vergleiche mit den Zeilen oben.", short: "Die Anzahl passt nicht.", tag: "eine zu viel", row: 1, rule }),
    ] }))))
    : pack.extra.map((e) => text(`${e.left} = `, ng(e.value, { width: fmt(e.value).replace(/\s/g, "").length + 1, mistakes: [
      mk(e === pack.extra[0] ? rows[rows.length - 1].value : pack.extra[0].value, { message: "Das passt zu einer anderen Zeile.", why: "Dieses Ergebnis gehört zu einer anderen Aufgabe. Hier stehen andere Zahlen.", next: "Wende das Muster genau auf diese Zahlen an.", short: "Das gehört zu einer anderen Zeile.", tag: "falsche Zeile", row: 0, rule }),
    ] })));
  const extraCalc = pack.counts
    ? pack.counts.map((c) => `${c.left}: ${c.values[0]} ${c.labels[0]} und ${c.values[1]} ${c.labels[1]}`)
    : pack.extra.map((e) => `${e.left} = ${fmt(e.value)}`);
  const step2 = stp(pack.counts ? "Überspringe ein paar Zeilen. Du musst die ganze Zahl nicht schreiben." : "Überspringe ein paar Zeilen. Das Muster hilft dir.", extraGaps,
    "Welche Zeile sieht deiner Aufgabe am ähnlichsten?",
    "Zähle, was sich mit jeder Zeile ändert.",
    extraCalc.join("; "),
    [wl("Muster in Worten", pack.patternText), wl("Anwenden", "Du brauchst nicht jede Zeile. Das Muster liefert es direkt.", ...extraCalc)]);
  // Schritt 3: Begründung als Auswahl
  const reason = choiceK(rng, pack.right, pack.wrong.map((w) => ({ text: w.text, fb: { message: w.message, why: w.why, next: "Prüfe die Aussage mit den ersten Zeilen des Päckchens.", short: w.message, row: 0, tag: "Muster falsch beschrieben", rule } })));
  const step3 = stp("Welche Beschreibung des Musters stimmt?", pack.picture ? [pack.picture, reason] : [reason],
    "Prüfe jede Aussage an zwei Zeilen des Päckchens. Nur eine stimmt an allen Zeilen.",
    "Streiche Aussagen, die schon in einer Zeile nicht stimmen. Was bleibt übrig?",
    pack.patternText,
    [wl("Aussagen prüfen", "Teste jede Aussage an den ersten Zeilen des Päckchens.", ...pack.patternCalc), wl("Passende Aussage", pack.patternText)]);
  // Schritt 4: rückwärts
  const step4 = stp("Jetzt rückwärts. Finde die Aufgabe zum Ergebnis.", [text(...pack.back.parts)],
    "Sieh dir das Ergebnis genau an. Welche Zeile im Päckchen hätte so eines?",
    "Gehe vom Muster aus: Was verrät das Ergebnis über die Zahlen in der Aufgabe?",
    pack.back.calc.join("; "),
    [wl("Muster rückwärts", pack.patternText), wl("Aufgabe finden", "So passt es.", ...pack.back.calc)]);
  const steps = pack.limit ? [step1, step3, step4, ...pack.limit] : [step1, step2, step3, step4];
  return { intro: [text("Dieses Päckchen hat ein Muster. Die ersten Zeilen sind schon ausgerechnet.")], steps };
}

// ===========================================================================
// knobel-rech-zahlenmauer: Zahlenmauer mit Haken

type Wall = number[][];
/** Mauer: row 0 = Spitze (1 Stein), unterste Reihe n Steine */
function buildWall(bottom: number[]): Wall {
  const rows: Wall = [bottom];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => rows[0][i] + x));
  return rows;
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

/** Wie oft zählt jeder untere Stein in der Spitze? */
const weights = (n: number) => (n === 3 ? [1, 2, 1] : [1, 3, 3, 1]);
const topOf = (bottom: number[]) => buildWall(bottom)[0][0];
const oneOf = (list: number[]) => list.map((v) => `x = ${v}`).join(" or ");
/** leere Mauer mit Fragezeichen oben, unten die Lücken */
const blankRows = (n: number, bottom: Inline[], top: Inline = "?"): Inline[][] =>
  Array.from({ length: n }, (_, r) => (r === n - 1 ? bottom : r === 0 ? [top] : Array.from({ length: r + 1 }, () => "?" as Inline)));

function mauerOrdnen(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : 4;
  const nums = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], n);
  const sorted = [...nums].sort((a, b) => a - b);
  const w = weights(n);
  const inner = n === 3 ? [sorted[n - 1]] : sorted.slice(-2);
  const outer = sorted.filter((x) => !inner.includes(x));
  const maxBottom = n === 3 ? [outer[0], inner[0], outer[1]] : [outer[0], inner[0], inner[1], outer[1]];
  const maxTop = topOf(maxBottom);
  const minInner = n === 3 ? [sorted[0]] : sorted.slice(0, 2);
  const minOuter = sorted.filter((x) => !minInner.includes(x));
  const minTop = topOf(n === 3 ? [minOuter[0], minInner[0], minOuter[1]] : [minOuter[0], minInner[0], minInner[1], minOuter[1]]);
  const rule = "Steine in der Mitte landen öfter in der Spitze als Steine am Rand.";
  const sum = nums.reduce((a, b) => a + b, 0);
  const gaps = maxBottom.map((v, i) => {
    const isInner = i > 0 && i < n - 1;
    const list = isInner ? inner : outer;
    return ng(v, {
      width: 3, accept: oneOf(list), distinct: "m",
      acceptMessage: nums.includes(v) ? "So wird die Spitze nicht am größten. Welcher Platz zählt öfter?" : "Nimm nur die angegebenen Zahlen.",
    });
  });
  const topGap = (value: number, message: string) => ng(value, { width: 4, mistakes: [
    mk(sum, { message: "Die Spitze ist nicht einfach die Summe unten.", why: "Manche Steine werden in der Mauer mehrmals gezählt.", next: "Rechne die Mauer Reihe für Reihe aus.", short: "Rechne Reihe für Reihe.", tag: "nur addiert", row: 0, rule }),
    mk(value === maxTop ? minTop : maxTop, { message, why: "Du hast den falschen Stein in die Mitte gestellt.", next: "Welche Zahl gehört in die Mitte?", short: message, tag: "falsche Mitte", row: 0, rule }),
  ] });
  const list = [...nums].join(", ");
  const calc = (bottom: number[]) => {
    const rows = buildWall(bottom);
    return rows.slice(0, -1).reverse().flatMap((row, k) => row.map((v, c) => `${fmt(rows[rows.length - 1 - k][c])} + ${fmt(rows[rows.length - 1 - k][c + 1])} = ${fmt(v)}`));
  };
  return {
    intro: [text(`Jeder Stein ist die Summe der zwei Steine darunter. Unten sollen die Zahlen ${list} stehen.`)],
    steps: [
      vermutung("Ändert sich die Spitze, wenn du unten tauschst?", ["Nein, sie bleibt gleich.", "Ja, sie ändert sich."], 1),
      stp(`Stelle ${list} unten so auf, dass die Spitze möglichst groß wird.`,
        [wallTable(blankRows(n, gaps)), text("Die Spitze ist dann ", topGap(maxTop, "Das ist die kleinste Spitze."), ".")],
        "Probiere zwei Anordnungen aus. Welche Spitze ist größer?",
        "Verfolge eine Zahl nach oben. Wie oft wird sie mitgezählt?",
        `Zum Beispiel ${maxBottom.join(", ")}. Die Spitze ist ${fmt(maxTop)}.`,
        [wl("Mitte wählen", "Die mittleren Steine gehen mehrmals in die Spitze ein. Dorthin gehören große Zahlen."), wl("Ausrechnen", `Stehen unten ${maxBottom.join(", ")}, addierst du Reihe für Reihe.`, ...calc(maxBottom))]),
      stp("Und wie klein kann die Spitze werden?", [text("Die kleinste Spitze ist ", topGap(minTop, "Das ist die größte Spitze."), ".")],
        "Welche Zahlen sollen jetzt in die Mitte?", "Denke an das Gegenteil von eben.", `Die kleinste Spitze ist ${fmt(minTop)}.`,
        [wl("Mitte wählen", "Jetzt kommen die kleinen Zahlen in die Mitte."), wl("Ausrechnen", "Addiere Reihe für Reihe.", `Die Spitze ist ${fmt(minTop)}.`)]),
      stp("Warum? Verfolge den zweiten Stein von links.", [text("Er steckt ", ng(w[1], { width: 3, mistakes: [
        mk(n === 3 ? 1 : 2, { message: "Zähle alle Wege nach oben.", why: "Von diesem Stein führen mehrere Wege bis zur Spitze.", next: "Zeichne die Wege vom Stein nach oben.", short: "Er zählt über mehrere Wege.", tag: "Wege vergessen", row: 0, rule }),
      ] }), "-mal in der Spitze."), text("Ein Stein am Rand steckt ", ng(1, { width: 3 }), "-mal darin.")],
        "Schreibe statt der Zahlen Buchstaben a, b, c unten hin.", "Zähle, wie oft b in der Spitze vorkommt.",
        `Der zweite Stein zählt ${fmt(w[1])}-mal, ein Randstein einmal.`,
        [wl("Buchstaben", "Schreibe unten Buchstaben und addiere nach oben."), wl("Zählen", "Die mittleren Buchstaben kommen öfter vor.", n === 3 ? "a + 2 · b + c" : "a + 3 · b + 3 · c + d")]),
    ],
  };
}

function mauerHaken(rng: Rng): Draft {
  const inside = rng() < 0.5;
  const x = randInt(rng, 3, 12);
  const [a, b] = retry(() => { const p = [randInt(rng, 2, 9), randInt(rng, 2, 9)]; return p[0] !== p[1] && p[0] !== x && p[1] !== x ? p : null; });
  const bottom = inside ? [a, x, x, b] : [x, a, b, x];
  const top = topOf(bottom);
  const count = inside ? 6 : 2;
  const rule = "Ein Stein in der Mitte zählt dreimal, ein Stein am Rand einmal.";
  const gap = () => ng(x, { width: 3, mistakes: [
    mk(Math.round((top - (inside ? a + b : 3 * (a + b))) / 2), { message: "Zähle, wie oft ein ?-Stein vorkommt.", why: "Die Spitze enthält die unteren Steine verschieden oft.", next: "Probiere deine Zahl aus und rechne die Mauer hoch.", short: "Die Steine zählen verschieden oft.", tag: "falsch gezählt", row: 0, rule }),
    mk(top - a - b, { message: "Die Spitze ist keine einfache Summe.", why: "Manche Steine zählen mehrmals.", next: "Rechne die Mauer mit deiner Zahl nach.", short: "Rechne die Mauer nach.", tag: "nur abgezogen", row: 0, rule }),
  ] });
  const cells: Inline[] = bottom.map((v, i) => ((inside ? i === 1 || i === 2 : i === 0 || i === 3) ? gap() : fmt(v)));
  const delta = 12;
  const change = delta / count;
  return {
    intro: [text("Jeder Stein ist die Summe der zwei Steine darunter. In den beiden leeren Steinen unten steht dieselbe Zahl.")],
    steps: [
      stp(`Die Spitze ist ${fmt(top)}. Welche Zahl gehört in beide Steine?`, [wallTable(blankRows(4, cells, fmt(top)))],
        "Rate eine Zahl und rechne die Mauer hoch. Zu groß oder zu klein?",
        "Schreibe x in die Steine. Wie oft landet x oben?",
        `In beide Steine gehört ${fmt(x)}.`,
        [wl("Zählen", `Die ${inside ? "mittleren Steine zählen je dreimal" : "Randsteine zählen je einmal"}.`), wl("Rest verteilen", `Ziehe die bekannten Anteile ab und verteile den Rest auf ${fmt(count)} gleiche Teile.`, `${fmt(top)} − ${fmt(top - count * x)} = ${fmt(count * x)}`, `${fmt(count * x)} : ${fmt(count)} = ${fmt(x)}`)]),
      stp(`Jetzt ist die Spitze um ${delta} größer. Die bekannten Steine bleiben. Um wie viel wächst jede gesuchte Zahl?`,
        [text("Jede gesuchte Zahl wächst um ", ng(change, { width: 3, mistakes: [
          mk(delta / 2 === change ? delta : delta / 2, { message: "Zähle, wie oft die Zahl oben ankommt.", why: "Eine größere Zahl unten wirkt an mehreren Stellen nach oben.", next: "Erhöhe beide Steine um 1. Wie viel wächst die Spitze?", short: "Erhöhe um 1 und beobachte die Spitze.", tag: "falsch verteilt", row: 0, rule }),
        ] }), ".")],
        "Mach beide Zahlen um 1 größer. Wie viel wächst die Spitze?",
        "Teile den Zuwachs der Spitze durch diesen Wert.",
        `Jede Zahl wächst um ${fmt(change)}.`,
        [wl("Plus 1", `Werden beide um 1 größer, wächst die Spitze um ${fmt(count)}.`), wl("Aufteilen", "Teile den ganzen Zuwachs.", `${fmt(delta)} : ${fmt(count)} = ${fmt(change)}`)]),
    ],
  };
}

function zahlenmauer(level: Level, rng: Rng): Draft {
  return level === 3 ? mauerHaken(rng) : mauerOrdnen(level, rng);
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
  const slots = 3;
  const opSet: Op[] = level === 1 ? ["+", "−", "·"] : ["+", "−", "·", ":"];
  const brackets = level === 3 ? pick(rng, [0, 1]) : -1;
  const found = retry(() => {
    const nums = Array.from({ length: slots + 1 }, () => randInt(rng, 2, level === 1 ? 9 : 12));
    // eine Eins macht das „größte Ergebnis“ spannend: Malnehmen ist dann nicht immer am besten
    if (level < 3) nums[randInt(rng, 0, slots)] = 1;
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
    const combos: Op[][] = [];
    const all = (cur: Op[]) => { if (cur.length === slots) { combos.push(cur); return; } for (const o of opSet) all([...cur, o]); };
    all([]);
    const values = level < 3
      ? combos.map((c) => evalExpr(nums, c, -1))
      : [-1, 0, 1, 2].map((br) => evalExpr(nums, sol, br));
    const best = Math.max(...values.filter((v): v is number => v !== null));
    const product = nums.reduce((a, x) => a * x, 1);
    if (best === target || best > 400 || (level < 3 && best === product)) return null;
    // Ergebnisse ohne Klammern: drei erreichbare und eines, das es nicht gibt
    const plain = new Map<number, Op[]>();
    for (const c of combos) { const v = evalExpr(nums, c, -1); if (v !== null && !plain.has(v)) plain.set(v, c); }
    const reach = [...plain.keys()].filter((v) => v >= 1 && v <= 80 && v !== target && v !== best);
    if (reach.length < 3) return null;
    const shownValues = sample(rng, reach, 3);
    // „nicht erreichbar“ gilt auch dann, wenn das Kind alle vier Zeichen ausprobiert
    const exactAll: number[] = [];
    const every = (cur: Op[]) => { if (cur.length === slots) { exactAll.push(exactValue(nums, cur, -1)); return; } for (const o of ["+", "−", "·", ":"] as Op[]) every([...cur, o]); };
    every([]);
    const free = Array.from({ length: Math.max(...shownValues) + 5 }, (_, i) => i + 1)
      .filter((v) => v !== target && v !== best && exactAll.every((x) => Math.abs(x - v) > 1e-9));
    if (!free.length) return null;
    const missing = pick(rng, free);
    return { nums, sol, target, best, missing, reachable: shownValues.map((v) => ({ v, ops: plain.get(v) as Op[] })) };
  });
  const { nums, sol, target, best, missing, reachable } = found;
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
  const product = nums.reduce((a, x) => a * x, 1);
  const bestRule = "Malnehmen macht meist groß. Mit einer 1 ist Addieren oft besser.";
  const bestGap = ng(best, { width: 4, mistakes: [
    mk(product, { message: "Überall mal ist nicht immer das Größte.", why: "Mal 1 ändert eine Zahl nicht. Plus 1 macht sie größer.", next: "Probiere neben der 1 ein Plus.", short: "Bei der 1 ist Plus oft besser.", tag: "nur mal", row: 1, rule: bestRule }),
    mk(target, { message: "Das ist das Ergebnis von eben.", why: "Gesucht ist jetzt das größte mögliche Ergebnis.", next: "Probiere andere Zeichen oder Klammern.", short: "Gesucht ist das Größte.", tag: "Ziel wiederholt", row: 0, rule: bestRule }),
  ] });
  const nText = nums.map(fmt).join(", ");
  const bestStep = level < 3
    ? stp(`Setze jetzt neue Zeichen ein, ohne Klammern. Die Zahlen ${nText} bleiben in dieser Reihenfolge. Wie groß kann das Ergebnis höchstens werden?`,
      [text("Das größte Ergebnis ist ", bestGap, ".")],
      "Was macht eine Zahl größer, Plus oder Mal? Achte auf die 1.", "Probiere verschiedene Zeichen. Schreibe jedes Ergebnis auf.",
      `Das größte Ergebnis ist ${fmt(best)}.`,
      [wl("Probieren", "Mal macht große Zahlen groß. Neben der 1 hilft Plus mehr."), wl("Bestes Ergebnis", "Das ist die größte Möglichkeit.", fmt(best))])
    : stp("Behalte deine Zeichen. Jetzt darfst du die Klammer um zwei andere Nachbarzahlen setzen oder weglassen. Wie groß wird das Ergebnis höchstens?",
      [text("Das größte Ergebnis ist ", bestGap, ".")],
      "Probiere die Klammer an jeder Stelle aus.", "Vor einem Mal wirkt die Klammer am stärksten.",
      `Das größte Ergebnis ist ${fmt(best)}.`,
      [wl("Probieren", "Setze die Klammer an jede Stelle und rechne."), wl("Bestes Ergebnis", "Vergleiche die Ergebnisse.", fmt(best))]);
  const impossible = stp(`Nimm wieder ${nText} in dieser Reihenfolge, ohne Klammern. Drei dieser Ergebnisse kannst du ${level === 1 ? "mit +, − und · " : ""}erreichen. Welches nicht?`,
    [choiceK(rng, fmt(missing), reachable.map((r) => ({ text: fmt(r.v), fb: { message: "Dieses Ergebnis kann man erreichen.", why: "Es gibt Zeichen, mit denen genau diese Zahl herauskommt.", next: "Suche die Zeichen dafür. Probiere auch die anderen Zahlen.", short: `${fmt(r.v)} kann man erreichen.`, row: 0, tag: "erreichbar", rule: "Punkt vor Strich. Erst wenn alle anderen klappen, bleibt das Unmögliche übrig." } })))],
    "Suche zu jedem Ergebnis passende Zeichen.", "Ein großes Ergebnis braucht meist ein Mal, ein kleines ein Minus oder Geteilt.",
    `Nicht erreichbar ist ${fmt(missing)}.`,
    [wl("Erreichbare Ergebnisse", "Für drei Zahlen gibt es passende Zeichen.", ...reachable.map((r) => `${exprSteps(nums, r.ops, -1)[0]} = ${fmt(r.v)}`)), wl("Übrig bleibt", "Für diese Zahl passt keine Wahl der Zeichen.", fmt(missing))]);
  // vor dem größten Ergebnis vermuten, danach begründen
  const extraSteps: Draft["steps"] = [];
  let guessBest: Draft["steps"][number];
  if (level < 3) {
    guessBest = vermutung(`Ist „überall mal“ bei ${nText} das größte Ergebnis?`, ["Ja, Mal macht am größten.", "Nein, es geht noch größer."], 1);
    const why = "Mal 1 ändert nichts. Plus 1 bringt 1 dazu.";
    const rest = nums.filter((x) => x !== 1);
    const moved = [rest[0], 1, rest[1], rest[2]];
    const rule = "Die 1 verändert beim Malnehmen nichts.";
    extraSteps.push(
      stp("Warum schlägt hier ein Plus neben der 1 das Malnehmen?", [choiceK(rng, why, [
        { text: "Plus ist immer stärker als Mal.", fb: { message: "Das stimmt meistens nicht.", why: "Bei 5 + 5 und 5 · 5 gewinnt das Mal.", next: "Vergleiche, was mal 1 und plus 1 mit einer Zahl machen.", short: "Plus ist nicht immer stärker.", tag: "Plus immer stärker", row: 0, rule } },
        { text: "Plus wird vor Mal gerechnet.", fb: { message: "Es ist umgekehrt.", why: "Es gilt Punkt vor Strich. Mal wird zuerst gerechnet.", next: "Vergleiche, was mal 1 und plus 1 mit einer Zahl machen.", short: "Mal wird zuerst gerechnet.", tag: "Punkt vor Strich vertauscht", row: 0, rule } },
      ])],
        "Nimm die Zahl 7. Was ergibt 7 · 1, was 7 + 1?", "Welches der beiden Zeichen macht die Zahl größer?", why,
        [wl("Vergleichen", "Probiere es mit einer Zahl aus.", "7 · 1 = 7", "7 + 1 = 8"), wl("Folgerung", why)]),
      stp(`Jetzt tauschen die Zahlen die Plätze: ${moved.map(fmt).join(", ")}. Wie groß ist das größte Ergebnis ohne Klammern?`,
        [text("Das größte Ergebnis ist ", ng(product, { width: 4, mistakes: [
          mk(product + 1, { message: "Die 1 steht jetzt in der Mitte.", why: "Ein Plus neben der 1 trennt jetzt das Malnehmen in zwei Teile.", next: "Rechne ein Plus neben der 1 wirklich aus.", short: "In der Mitte hilft das Plus nicht.", tag: "wie am Rand", row: 0, rule }),
          mk(moved[0] + moved[2] * moved[3], { message: "Es geht noch größer.", why: "Das Plus trennt die erste Zahl vom Rest. Dann wird sie nur addiert.", next: "Probiere auch überall mal.", short: "Überall mal ist hier größer.", tag: "Plus in der Mitte", row: 0, rule }),
        ] }), ".")],
        "Probiere ein Plus vor der 1 und überall mal.", "Was passiert mit den Zahlen vor und nach dem Plus?",
        `Hier ist überall mal am größten: ${fmt(product)}.`,
        [wl("Vergleichen", "Ein Plus in der Mitte zerlegt das Produkt.", `${fmt(moved[0])} + 1 · ${fmt(moved[2])} · ${fmt(moved[3])} = ${fmt(moved[0] + moved[2] * moved[3])}`), wl("Überall mal", "Hier ist das Produkt größer.", `${moved.map(fmt).join(" · ")} = ${fmt(product)}`)]));
  } else {
    guessBest = vermutung(`Kannst du mit einer anderen Klammer mehr als ${fmt(target)} schaffen?`, ["Ja, es geht noch mehr.", `Nein, ${fmt(target)} ist das Höchste.`], 0);
    const [a, b, c] = nums;
    const gain = a * (c - 1);
    const why = `Die erste Zahl wird jetzt mit ${fmt(c)} malgenommen.`;
    const rule = "Die Klammer wird zuerst gerechnet.";
    extraSteps.push(stp("Warum macht eine Klammer so viel aus? Vergleiche die beiden Rechnungen.",
      [text(`(${fmt(a)} + ${fmt(b)}) · ${fmt(c)} = `, ng((a + b) * c)), text(`${fmt(a)} + ${fmt(b)} · ${fmt(c)} = `, ng(a + b * c)),
        text("Mit Klammer kommt um ", ng(gain), " mehr heraus."),
        choiceK(rng, why, [
          { text: "Die zweite Zahl wird jetzt zweimal gerechnet.", fb: { message: "Schau auf die erste Zahl.", why: `${fmt(b)} · ${fmt(c)} kommt in beiden Rechnungen vor.`, next: "Welche Zahl wird nur in einer Rechnung malgenommen?", short: "Nur die erste Zahl ändert sich.", tag: "falsche Zahl", row: 1, rule } },
          { text: "Eine Klammer macht immer alles größer.", fb: { message: "Nicht jede Klammer vergrößert.", why: "Um ein Mal herum ändert eine Klammer nichts.", next: "Welche Zahl wird hier öfter gezählt?", short: "Es kommt auf die Stelle an.", tag: "Klammer immer größer", row: 1, rule } },
        ])],
      "Rechne beide Zeilen. Wo wird zuerst gerechnet?", "Welche Zahl wird nur mit Klammer malgenommen?", why,
      [wl("Ausrechnen", "Einmal mit Klammer, einmal Punkt vor Strich.", `(${fmt(a)} + ${fmt(b)}) · ${fmt(c)} = ${fmt((a + b) * c)}`, `${fmt(a)} + ${fmt(b)} · ${fmt(c)} = ${fmt(a + b * c)}`), wl("Begründen", why, `${fmt((a + b) * c)} − ${fmt(a + b * c)} = ${fmt(gain)}`)]));
  }
  return {
    intro: [text(level === 3 ? "Setze Rechenzeichen so ein, dass die Rechnung stimmt. Die Klammer bleibt, wo sie steht. Es gibt genau eine Lösung." : "Setze die Rechenzeichen so ein, dass die Rechnung stimmt. Es gibt genau eine Lösung. Es gilt Punkt vor Strich.")],
    steps: [stp("Wähle für jede Lücke das richtige Rechenzeichen.", [text(...joined)],
      "Probiere an der ersten Lücke ein Zeichen aus und rechne nach. Kommst du dem Ziel näher?",
      `Das Ziel ist ${fmt(target)}, die Zahlen sind ${nums.map(fmt).join(", ")}. Liegt das Ziel eher bei der Summe oder bei einem Produkt dieser Zahlen?`,
      `${expr} = ${fmt(target)}`,
      [wl("Zeichen finden", "Probiere Zeichen aus. Prüfe jedes Mal mit Punkt vor Strich" + (brackets >= 0 ? ". Die Klammer kommt zuerst." : ".")), wl("Rechnung mit den Zeichen", "So sieht die Aufgabe mit den richtigen Zeichen aus.", `${calc[0]} = ${fmt(target)}`), ...calc.slice(1).map((c, i) => wl(i === 0 ? (brackets >= 0 ? "Zuerst die Klammer" : noDot ? "Von links nach rechts" : "Zuerst Mal und Geteilt") : "Dann weiter", i === 0 ? (brackets >= 0 ? "Zuerst die Klammer, dann Punkt vor Strich." : noDot ? "Es gibt kein Mal und kein Geteilt. Rechne von links nach rechts." : "Punkt vor Strich: Mal und Geteilt zuerst, sonst von links nach rechts.") : "Rechne wieder den nächsten Schritt aus.", `${calc[i]} wird zu ${c}`))]), guessBest, bestStep, ...extraSteps, impossible],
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
  const plant = `die ${what[0]}`;
  const start = `Am Anfang bedeckt ${plant} nur ein kleines Stück. ${grows}. Nach ${fmt(total)} Tagen ist ${what[1]} ganz bedeckt.`;
  const many = f === 2 ? "zwei" : f === 3 ? "drei" : "vier";
  const twins = ng(total - p, { mistakes: [
    mi(total / f, "Die Zeit wird nicht geteilt.", "Mehr Pflanzen halbieren nicht die Zeit. Jede wächst mit dem gleichen Faktor.", "Wie groß sind alle Pflanzen zusammen nach einem Schritt, verglichen mit einer Pflanze?", "Die Zeit wird nicht geteilt.", "Zeit geteilt", 0),
    mi(total, "Mehr Pflanzen sind schneller fertig.", "Zusammen bedecken sie von Anfang an mehr Fläche.", "Vergleiche: So viel wie eine Pflanze nach einem Schritt.", "Sie sind zusammen schneller.", "gleich gelassen", 0),
  ] });
  const bet = [...new Set([Math.floor(total / f), total - 5 * p, total - p])].filter((v) => v > 0).sort((x, y) => x - y);
  const guess = vermutung(`An welchem Tag war ${what[1]} wohl erst ${part(1)} bedeckt?`, bet.map((v) => `Tag ${fmt(v)}`), bet.indexOf(dayOf(1)));
  const stepsOut = [
    guess,
    { ...stp(`Nach wie vielen Tagen war ${what[1]} nur ${part(1)} bedeckt?`, [text(`Das war nach `, half, " Tagen.")],
      `Bei jedem Wachstumsschritt wird sie ${f === 2 ? "doppelt" : f === 3 ? "dreimal" : "viermal"} so groß. Wie groß war sie einen Schritt vor dem Ende?`,
      `Wie lange dauert ein Wachstumsschritt? Gehe vom Tag ${fmt(total)} genau einen Schritt zurück.`,
      `Nach ${fmt(dayOf(1))} Tagen war ${what[1]} nur ${part(1)} bedeckt.`,
      [wl("Rückwärts denken", `Zum Schluss wächst sie auf das ${f === 2 ? "Doppelte" : (f === 3 ? "Dreifache" : "Vierfache")}. Einen Schritt davor war ${what[1]} nur ${part(1)} bedeckt.`), wl("Tag bestimmen", `Ein Schritt dauert ${p === 1 ? "einen Tag" : `${fmt(p)} Tage`}.`, `${fmt(total)} − ${fmt(p)} = ${fmt(dayOf(1))}`)]) },
    { ...stp(`Nach wie vielen Tagen war ${what[1]} nur ${part(2)} bedeckt?`, [text(`Das war nach `, second, " Tagen.")],
      "Gehe noch einen Wachstumsschritt weiter zurück. Was passiert mit der Fläche dabei?",
      `Zwei Schritte zurück von Tag ${fmt(total)}. Wie lange dauern zwei Schritte?`,
      `Nach ${fmt(dayOf(2))} Tagen war ${what[1]} nur ${part(2)} bedeckt.`,
      [wl("Noch einen Schritt zurück", `Wieder teilt sich die Fläche durch ${f}. Dann ist ${what[1]} nur noch ${part(2)} bedeckt.`), wl("Tag bestimmen", "Zwei Schritte zurück vom Tag der vollen Fläche.", `${fmt(total)} − ${fmt(2 * p)} = ${fmt(dayOf(2))}`)]) },
    stp(`Jetzt starten ${many} gleiche Pflanzen am selben Tag. Nach wie vielen Tagen ist ${what[1]} voll?`, [text(`Dann ist ${what[1]} nach `, twins, " Tagen voll.")],
      `Wie groß sind alle Pflanzen am Anfang, verglichen mit einer?`,
      `Eine Pflanze ist nach einem Schritt ${f === 2 ? "doppelt" : f === 3 ? "dreimal" : "viermal"} so groß. Was bedeutet das?`,
      `Nach ${fmt(total - p)} Tagen ist ${what[1]} voll.`,
      [wl("Vorsprung", `${many} Pflanzen sind so groß wie eine Pflanze nach einem Wachstumsschritt.`), wl("Ein Schritt gespart", `Sie haben einen Schritt Vorsprung, also ${p === 1 ? "einen Tag" : `${fmt(p)} Tage`}.`, `${fmt(total)} − ${fmt(p)} = ${fmt(total - p)}`)]),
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
  const pond: Content = { t: "figure", width: 14, height: 8, items: [
    { k: "polygon", points: [[1, 1], [13, 1], [13, 7], [1, 7]], color: "accent" },
    { k: "circle", center: [3, 5], r: 0.7, fill: true, label: "Tag 1" },
    { k: "text", at: [8, 3], text: `voll am Tag ${fmt(total)}` },
  ] };
  return { intro: [text(start), pond], steps: stepsOut };
}

export const knobelK5Kap2Blocks: BlockDef[] = [
  block("knobel-rech-paeckchen", ALL, paeckchen),
  block("knobel-rech-zahlenmauer", ALL, zahlenmauer),
  block("knobel-rech-operatoren", ALL, operatoren),
  block("knobel-rech-seerose", ALL, seerose),
];
