// Klasse 10 · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Vierfeldertafeln.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Nur automatisch prüfbare Formate: Zahlenlücken (auch in der Vierfeldertafel),
// Auswahl und Mehrfachauswahl mit gezielter Rückmeldung je falscher Option. Begründungen sind Auswahlfragen.

import type { BlockDef, Content, Inline, Level, Rng } from "../types";
import { ffC } from "./util-k10-k1";
import { block, coin, type Draft, fmt, line, mr, num, pick, pickMany, pickOne, randInt, retry, rgap, S, shuffle, tab, text, was, wl } from "./util-knobel-k10";

const pctGap = (raw: number, wrong: number[], msg: string) => rgap(raw, 0, wrong.map((w) => mr(w, msg)), { unit: "%", width: 3 });
const ratio = (s: number, n: number) => `${fmt(s)} von ${fmt(n)}`;

// ===========================================================================
// knobel-vf-simpson: Das Nierenstein-Paradox

type Grp = [number, number][]; // je Gruppe [Erfolge, Fälle]

/** X ist in beiden Gruppen besser, Y insgesamt (jeweils mindestens 3 Prozentpunkte Abstand, gerundet) */
function simpsonData(rng: Rng): { x: Grp; y: Grp } {
  const p = (s: number, n: number) => Math.round((100 * s) / n);
  return retry(() => {
    const nX1 = randInt(rng, 60, 120), nX2 = randInt(rng, 200, 300), nY1 = randInt(rng, 200, 300), nY2 = randInt(rng, 60, 120);
    const sX1 = Math.round((nX1 * randInt(rng, 90, 97)) / 100), sX2 = Math.round((nX2 * randInt(rng, 70, 80)) / 100);
    const sY1 = Math.round((nY1 * randInt(rng, 82, 89)) / 100), sY2 = Math.round((nY2 * randInt(rng, 60, 69)) / 100);
    if (p(sX1, nX1) - p(sY1, nY1) < 3 || p(sX2, nX2) - p(sY2, nY2) < 3) return null;
    if (p(sY1 + sY2, nY1 + nY2) - p(sX1 + sX2, nX1 + nX2) < 3) return null;
    return { x: [[sX1, nX1], [sX2, nX2]] as Grp, y: [[sY1, nY1], [sY2, nY2]] as Grp };
  });
}

function simpson(level: Level, rng: Rng): Draft {
  const d = simpsonData(rng);
  const ctx = pick(rng, [
    { a: "Behandlung A", b: "Behandlung B", g: ["kleine Steine", "große Steine"], good: "erfolgreichen Behandlungen", pos: "Erfolg", q: "Erfolgsquote",
      intro: "Zwei Behandlungen gegen Nierensteine werden verglichen, getrennt nach kleinen und großen Steinen. Die Tabelle zeigt, wie viele Behandlungen erfolgreich waren." },
    { a: "Mia", b: "Ben", g: ["im Training", "im Spiel"], good: "Treffer", pos: "Treffer", q: "Trefferquote",
      intro: "Mia und Ben werfen Freiwürfe, im Training und im Spiel. Die Tabelle zeigt, wie viele Würfe getroffen haben." },
  ]);
  // Wer in beiden Gruppen vorn liegt, steht zufällig links oder rechts
  const flip = coin(rng);
  const poss = (n: string) => (n === "Ben" ? "seine" : "ihre");
  const left = flip ? d.y : d.x, right = flip ? d.x : d.y;
  const win = flip ? ctx.b : ctx.a, lose = flip ? ctx.a : ctx.b;
  const q = (s: number, n: number) => (100 * s) / n;
  const sum = (g: Grp): [number, number] => [g[0][0] + g[1][0], g[0][1] + g[1][1]];
  const calc = (p: [number, number]) => `${fmt(p[0])} : ${fmt(p[1])} ≈ ${fmt(Math.round(q(...p)))} %`;
  const quote = (p: [number, number]) => pctGap(q(...p), [100 - q(...p)], `Das ist der Rest bis 100 %. Gefragt ist der Anteil mit ${ctx.pos}.`);
  const head = ["", ctx.a, ctx.q, ctx.b, ctx.q];
  const cells = (l: [number, number], r: [number, number]): Inline[] => [ratio(...l), quote(l), ratio(...r), quote(r)];
  const [gA, gB] = [left, right];
  const rowsGroup = [0, 1].map((i) => [ctx.g[i] as Inline, ...cells(gA[i], gB[i])]);
  const rowTotal = [["insgesamt", ...cells(sum(gA), sum(gB))]];

  const groupsStep = S(`Berechne die ${ctx.q} in jeder Gruppe auf ganze Prozent.`, [text(ctx.intro), tab(head, rowsGroup)],
    `Wie groß ist der Anteil der ${ctx.good} an allen Fällen in der Gruppe „${ctx.g[0]}“?`,
    "Welche Zahl in jeder Zeile gehört zum Zähler, welche zum Nenner des Anteils?",
    [wl("Quote bestimmen", "Quote = Zahl der Erfolge geteilt durch die Zahl aller Fälle, als Prozent.", undefined,
      [`${calc(gA[0])} (${ctx.g[0]}, ${ctx.a})`, `${calc(gB[0])} (${ctx.g[0]}, ${ctx.b})`, `${calc(gA[1])} (${ctx.g[1]}, ${ctx.a})`, `${calc(gB[1])} (${ctx.g[1]}, ${ctx.b})`])]);
  const totalsStep = S(`Berechne nun die ${ctx.q} insgesamt, beide Gruppen zusammen.`, [tab(head, rowTotal)],
    "Was musst du für jede Spalte zuerst bestimmen, bevor du den Anteil berechnen kannst?", "Wie viele Erfolge und wie viele Fälle sind es in einer Spalte über beide Gruppen?",
    [wl("Gruppen zusammenfassen", "Zuerst addierst du Erfolge und Fälle über beide Gruppen, dann rechnest du die Quote aus. Die beiden Gruppenquoten darfst du nicht einfach mitteln.", undefined,
      [`${calc(sum(gA))} (${ctx.a})`, `${calc(sum(gB))} (${ctx.b})`])]);
  const compareStep = S("Wer liegt in beiden Gruppen vorn, und wer liegt insgesamt vorn?", [pickOne(rng, `In beiden Gruppen ${win}, insgesamt ${lose}.`, [
    [`In beiden Gruppen ${lose}, insgesamt ${win}.`, "Vergleiche die Quoten in jeder Gruppe einzeln und dann insgesamt."],
    [`In beiden Gruppen und insgesamt ${win}.`, "Vergleiche die Gesamtquoten aus dem letzten Schritt noch einmal."],
    [`In beiden Gruppen und insgesamt ${lose}.`, "Vergleiche die Quoten in den Gruppen noch einmal Zeile für Zeile."],
  ], 0)], "Vergleiche die Quoten in jeder Zeile der Tabelle einzeln.", "Wer hat in der ersten Zeile die größere Zahl, wer in der zweiten, wer in der Zeile „insgesamt“?",
  [wl("Ergebnis vergleichen", `In jeder Gruppe liegt ${win} vorn, insgesamt aber ${lose}. Das nennt man Simpson-Paradox.`)]);
  const hard = (g: Grp) => pctGap(q(g[1][1], sum(g)[1]), [q(g[1][0], sum(g)[0])], "Gefragt ist der Anteil aller Fälle, nicht der Erfolge.");
  const shareStep = S(`Wie viel Prozent aller Fälle von ${ctx.a} und von ${ctx.b} liegen in der Gruppe „${ctx.g[1]}“? Runde auf ganze Prozent.`,
    [tab(["", ctx.a, ctx.b], [[`Anteil der Fälle „${ctx.g[1]}“`, hard(gA), hard(gB)]])],
    `Wie viele Fälle hat die Spalte insgesamt? Wie viele davon liegen in der Gruppe „${ctx.g[1]}“?`, "Alle Fälle einer Spalte sind die Summe beider Gruppen. Rechne für beide Spalten getrennt.",
    [wl("Anteil der Fälle", `Die beiden Spalten verteilen ihre Fälle sehr verschieden auf die Gruppen. Der Anteil zeigt, wie stark die Gruppe „${ctx.g[1]}“ zählt.`, undefined,
      [`${fmt(gA[1][1])} : ${fmt(sum(gA)[1])} ≈ ${fmt(Math.round(q(gA[1][1], sum(gA)[1])))} % (${ctx.a})`, `${fmt(gB[1][1])} : ${fmt(sum(gB)[1])} ≈ ${fmt(Math.round(q(gB[1][1], sum(gB)[1])))} % (${ctx.b})`])]);
  // Welche Gesamtquote hätte der Sieger der Gruppen, wenn seine Fälle so verteilt wären wie beim anderen?
  const winG = flip ? gB : gA, loseG = flip ? gA : gB;
  const weighted = (winG[0][0] / winG[0][1]) * loseG[0][1] + (winG[1][0] / winG[1][1]) * loseG[1][1];
  const weightedPct = (100 * weighted) / sum(loseG)[1];
  const weightedStep = S(`${win} würde ${poss(win)} Fälle genau so auf die beiden Gruppen verteilen wie ${lose}. Welche ${ctx.q} hätte ${win} dann insgesamt? Runde auf ganze Prozent.`,
    [text(`Bei ${lose} liegen ${fmt(loseG[0][1])} Fälle in der Gruppe „${ctx.g[0]}“ und ${fmt(loseG[1][1])} in der Gruppe „${ctx.g[1]}“. ${win} behält ${poss(win)} Quoten in den Gruppen.`),
      line("Neue Gesamtquote: ", rgap(weightedPct, 0, [mr(q(...sum(winG)), "Das ist die Gesamtquote mit der alten Verteilung der Fälle.", 0)], { unit: "%", width: 3, roundSlack: 1 }))],
    "Wie viele Erfolge ergeben sich in jeder Gruppe bei den neuen Fallzahlen?", "Wie viele Erfolge ergeben sich in jeder Gruppe bei den neuen Fallzahlen, und wie viele Fälle sind es insgesamt?",
    [wl("Gleiche Gewichte", "Mit denselben Fallzahlen vergleicht man fair. Dann liegt der Sieger der Gruppen auch insgesamt vorn.", undefined, [`${fmt(winG[0][0])} : ${fmt(winG[0][1])} · ${fmt(loseG[0][1])} + ${fmt(winG[1][0])} : ${fmt(winG[1][1])} · ${fmt(loseG[1][1])} ≈ ${fmt(Math.round(weighted))}`, `${fmt(Math.round(weighted))} : ${fmt(sum(loseG)[1])} ≈ ${fmt(Math.round(weightedPct))} %`])]);
  const reason = { ...S(`Warum liegt ${win} in beiden Gruppen vorn, insgesamt aber hinten?`, [pickOne(rng,
    `${win} hat die meisten Fälle in der Gruppe mit den niedrigen Quoten, ${lose} in der anderen.`, [
      [`${lose} hat die meisten Fälle in der Gruppe mit den niedrigen Quoten, ${win} in der anderen.`, "Prüfe die Anteile aus dem Schritt davor. Wer hat den größeren Anteil der Fälle in der Gruppe mit den niedrigen Quoten?"],
      ["Die kleinere Gruppe zählt für das Gesamtergebnis mehr als die größere.", "Es zählt umgekehrt: Je mehr Fälle eine Gruppe hat, desto stärker geht ihre Quote ein."],
      ["Prozentzahlen darf man nicht vergleichen, wenn die Gruppen verschieden groß sind.", "Prozentzahlen darf man vergleichen. Entscheidend ist, wie die Fälle auf die Gruppen verteilt sind."],
    ], 0)], `Schau auf die Anteile der Fälle in der Gruppe „${ctx.g[1]}“. Wie unterscheiden sie sich zwischen den beiden Spalten?`,
  "In welcher Gruppe sind die Quoten niedrig? Wer hat dort die meisten Fälle?",
  [wl("Gewichte beachten", "Die Gesamtquote ist ein gewichteter Mittelwert der Gruppenquoten. Wer mehr Fälle in der schwierigen Gruppe hat, rutscht insgesamt nach unten, obwohl er in jeder Gruppe vorn liegt.")]), keyInstruction: "Welche Erklärung stimmt?" };
  return { steps: level === 1 ? [groupsStep, totalsStep, compareStep] : level === 2 ? [groupsStep, totalsStep, shareStep, reason] : [groupsStep, totalsStep, shareStep, weightedStep, reason] };
}

// ===========================================================================
// knobel-vf-unmoeglich: Unmögliche Umfrage

const SURVEYS = [
  { who: "Personen", dat: "Personen", a: "Pizza", b: "Pasta", ask: "mögen Pizza", askB: "mögen Pasta", none: "mögen keines von beiden" },
  { who: "Kinder", dat: "Kindern", a: "Eis", b: "Kuchen", ask: "mögen Eis", askB: "mögen Kuchen", none: "mögen keines von beiden" },
  { who: "Befragte", dat: "Befragten", a: "Hunde", b: "Katzen", ask: "mögen Hunde", askB: "mögen Katzen", none: "mögen keines von beiden" },
] as const;

interface Poll { n: number; a: number; b: number; w: number }
/** wie viele beides? (negativ oder zu groß: unmöglich) */
const both = (p: Poll) => p.a + p.b - (p.n - p.w);
const possible = (p: Poll) => both(p) >= 0 && both(p) <= Math.min(p.a, p.b);

function poll(rng: Rng, ok: boolean): Poll {
  return retry(() => {
    const n = randInt(rng, 24, 60);
    const a = randInt(rng, Math.ceil(n * 0.4), Math.floor(n * 0.8)), b = randInt(rng, Math.ceil(n * 0.4), Math.floor(n * 0.8));
    const w = randInt(rng, 1, Math.floor(n * 0.3));
    const p = { n, a, b, w };
    return a !== b && possible(p) === ok ? p : null;
  });
}

function unmoeglich(level: Level, rng: Rng): Draft {
  const c = pick(rng, SURVEYS);
  const describe = (p: Poll) => `Eine Umfrage unter ${p.n} ${c.dat}: ${p.a} ${c.ask}, ${p.b} ${c.askB}, ${p.w} ${c.none}.`;
  const calcBoth = (p: Poll) => `${p.a} + ${p.b} − ${p.n - p.w} = ${fmt(both(p))}`;
  const bothGap = (p: Poll, row: number) => num(both(p), { width: 3, mistakes: [mr(p.a + p.b, "So zählst du die doppelt, die beides mögen. Ziehe die Zahl derer ab, die mindestens eines mögen.", row)] });
  const atLeastText = (p: Poll) => wl("Mindestens eines", "Mindestens eines mögen alle, außer denen, die keines mögen.", undefined, [`${p.n} − ${p.w} = ${p.n - p.w}`]);
  const bothText = (p: Poll) => wl("Beides", "Zählst du alle aus der ersten Gruppe und alle aus der zweiten Gruppe zusammen, steht jeder, der beides mag, zweimal darin. Diese Doppelzählung ist die gesuchte Zahl.", undefined, [calcBoth(p)]);

  if (level === 1) {
    const p = poll(rng, coin(rng));
    const neg = both(p) < 0;
    const ok = possible(p);
    const sameAnswer = ok
      ? "Möglich. Die Zahl derer, die beides mögen, liegt zwischen 0 und der kleineren Einzelzahl."
      : neg ? "Unmöglich. Die Zahl derer, die beides mögen, wäre negativ."
        : "Unmöglich. Es würden mehr Personen beides mögen, als es in der kleineren Gruppe gibt.";
    const wrong: [string, string][] = [
      ["Möglich. Die Zahl derer, die beides mögen, liegt zwischen 0 und der kleineren Einzelzahl.", `Für beides hast du ${fmt(both(p))} berechnet. Liegt diese Zahl zwischen 0 und der kleineren Einzelzahl?`],
      ["Unmöglich. Die Zahl derer, die beides mögen, wäre negativ.", `Für beides hast du ${fmt(both(p))} berechnet. Ist das negativ?`],
      ["Unmöglich. Es würden mehr Personen beides mögen, als es in der kleineren Gruppe gibt.", `Für beides hast du ${fmt(both(p))} berechnet. Ist das größer als die kleinere der beiden Einzelzahlen ${Math.min(p.a, p.b)}?`],
      [`Unmöglich. Beide Einzelzahlen zusammen sind größer als ${p.n}.`, "Dass beide Einzelzahlen zusammen größer als die Gesamtzahl sind, ist erlaubt, denn manche mögen beides."],
    ];
    return {
      steps: [
        S(`Wie viele ${c.who} mögen mindestens eines von beiden?`, [text(describe(p)), line("Es mögen ", num(p.n - p.w, { width: 3, signed: false, decimal: false, mistakes: [mr(p.w, "Das sind die, die keines mögen. Gesucht sind alle anderen.", 0)] }), ` ${c.who} mindestens eines von beiden.`)],
          `Von allen ${p.n} nimmst du die weg, die keines von beiden mögen.`, "Wer gehört nicht zu denen, die mindestens eines von beiden mögen?", [atLeastText(p)]),
        S("Wie viele mögen dann beides? Ist das Ergebnis negativ, gib es mit Minus an.", [text(describe(p)), line("Es mögen ", bothGap(p, 0), ` ${c.who} beides.`)],
          "Zähle beide Einzelzahlen zusammen. Wer steht dann zweimal darin?", "Wie viele zählst du zweimal, wenn du beide Einzelzahlen addierst, und wie viele mögen mindestens eines?", [bothText(p)]),
        S("Kann diese Umfrage stimmen?", [pickOne(rng, sameAnswer, wrong.filter(([o]) => o !== sameAnswer), 0)],
          "Wer beides mag, darf nicht negativ sein und nicht größer als eine der Einzelzahlen.", "Vergleiche die Zahl derer, die beides mögen, mit 0 und mit der kleineren Einzelzahl.",
          [wl("Prüfen", ok ? "Die Zahl liegt im erlaubten Bereich, die Umfrage kann stimmen." : "Die Zahl liegt außerhalb des erlaubten Bereichs, die Umfrage kann nicht stimmen.")]),
      ],
    };
  }
  if (level === 2) {
    const polls = shuffle(rng, [poll(rng, true), poll(rng, true), poll(rng, false)]);
    const bad = polls.findIndex((p) => !possible(p));
    const rows: Inline[][] = [
      [`${c.who} insgesamt`, ...polls.map((p) => fmt(p.n))],
      [c.ask, ...polls.map((p) => fmt(p.a))],
      [c.askB, ...polls.map((p) => fmt(p.b))],
      [c.none, ...polls.map((p) => fmt(p.w))],
      ["beides", ...polls.map((p) => [bothGap(p, 0)] as Inline[]).flat()],
    ].map((r) => r.map((x) => (Array.isArray(x) ? x : x))) as Inline[][];
    const table: Content = tab(["", "Umfrage 1", "Umfrage 2", "Umfrage 3"], rows);
    return {
      steps: [
        S("Berechne für jede Umfrage, wie viele beides mögen. Ist das Ergebnis negativ, gib es mit Minus an.", [text("Drei Umfragen. Eine davon kann nicht stimmen."), table],
          "Mindestens eines mögen alle außer denen, die keines mögen. Wer steht in der Summe der beiden Einzelzahlen doppelt?", "Wie viele zählst du zweimal, wenn du beide Einzelzahlen addierst, und wie viele mögen mindestens eines?",
          [wl("Beides berechnen", "In jeder Umfrage: erst alle zählen, die mindestens eines mögen, dann die Einzelzahlen addieren und die Doppelzählung abziehen.", undefined, polls.map((p, i) => `${calcBoth(p)} (Umfrage ${i + 1})`))]),
        S("Welche Umfrage kann nicht stimmen?", [pickOne(rng, `Umfrage ${bad + 1}`, polls.map((p, i): [string, string] => [`Umfrage ${i + 1}`,
          `In Umfrage ${i + 1} mögen ${fmt(both(p))} beides. Die kleinere Einzelzahl ist ${Math.min(p.a, p.b)}. Ist das erlaubt?`]).filter((_, i) => i !== bad), 0, 3)],
          "Die Zahl derer, die beides mögen, darf nicht negativ sein und nicht größer als die kleinere Einzelzahl.", "Vergleiche für jede Umfrage die Zahl derer, die beides mögen, mit 0 und mit der kleineren Einzelzahl.",
          [wl("Prüfen", `Umfrage ${bad + 1} liegt außerhalb des erlaubten Bereichs von 0 bis zur kleineren Einzelzahl.`)]),
      ],
    };
  }
  // Stufe 3: größtmögliches und kleinstmögliches „beides“ und was dann „weder noch“ höchstens sein kann
  const n = randInt(rng, 30, 60);
  const a = randInt(rng, Math.ceil(n * 0.55), Math.floor(n * 0.8));
  const b = retry(() => { const v = randInt(rng, Math.ceil(n * 0.55), Math.floor(n * 0.8)); return v !== a ? v : null; });
  const bmax = Math.min(a, b), bmin = Math.max(0, a + b - n);
  return {
    steps: [
      S("Eine Umfrage nennt nur die Einzelzahlen. Wie viele können höchstens und wie viele mindestens beides mögen?",
        [text(`Eine Umfrage unter ${n} ${c.dat}: ${a} ${c.ask}, ${b} ${c.askB}.`), line("Höchstens ", num(bmax, { width: 3, signed: false, mistakes: [mr(Math.max(a, b), "Beides kann nicht größer sein als die kleinere der beiden Einzelzahlen.", 0)] }), ` ${c.who} mögen beides.`),
          line("Mindestens ", num(bmin, { width: 3, signed: false, mistakes: [mr(a + b - n + 1, "Prüfe: Alle, die über die Gesamtzahl hinausragen, müssen beides mögen.", 1)] }), ` ${c.who} mögen beides.`)],
        "Höchstens: Wie groß kann der Überschneidungsbereich der beiden Gruppen höchstens sein? Mindestens: Wie viele Plätze gibt es, und wie viele werden gebraucht?",
        `Mindestens: Brauchen beide Gruppen zusammen mehr Plätze als es Personen (${n}) gibt? Was folgt für die, die in beiden stehen?`,
        [wl("Höchstens", `Beides kann höchstens so groß sein wie die kleinere Einzelzahl (${bmax}), wenn alle aus der kleineren Gruppe auch in der anderen sind.`),
          wl("Mindestens", `${a} + ${b} − ${n} = ${a + b - n}. Mehr als ${n} Plätze gibt es nicht, der Überschuss muss beides mögen.`)]),
      S(`Wie viele ${c.who} mögen dann höchstens keines von beiden?`,
        [text(`Eine Umfrage unter ${n} ${c.dat}: ${a} ${c.ask}, ${b} ${c.askB}.`), line("Höchstens ", num(n - Math.max(a, b), { width: 3, signed: false, mistakes: [mr(n - Math.min(a, b), "Das wäre richtig, wenn die größere Gruppe ganz in der kleineren läge. Das geht nicht.", 0)] }), ` ${c.who} mögen keines von beiden.`)],
        "Keines von beiden ist am häufigsten, wenn möglichst viele beides mögen.", "Wann ist die Zahl derer, die keines mögen, am größten? Wie viele mögen dann mindestens eines?",
        [wl("Höchstens keines", `Je mehr beides mögen, desto weniger mögen mindestens eines. Im Höchstfall ist die kleinere Gruppe ganz in der größeren: ${n} − ${Math.max(a, b)} = ${n - Math.max(a, b)}.`)]),
    ],
  };
}

// ===========================================================================
// knobel-vf-unabhaengig: Wann sind zwei Merkmale unabhängig?

const FEATS = [
  { a: "Brille", na: "keine Brille", b: "Mütze", nb: "keine Mütze", who: "Personen", dat: "Personen" },
  { a: "Haustier", na: "kein Haustier", b: "Fahrrad", nb: "kein Fahrrad", who: "Kinder", dat: "Kindern" },
  { a: "Handy", na: "kein Handy", b: "Musikinstrument", nb: "kein Instrument", who: "Jugendliche", dat: "Jugendlichen" },
] as const;

/** Tafel (Zeilen A, nicht A; Spalten B, nicht B) aus Gesamtzahl, A, B und A∧B; inner = Lücken in den vier inneren Feldern */
function tafel(f: (typeof FEATS)[number], N: number, A: number, B: number, ab: number, gaps: boolean, rowSeed = 0): Content {
  const v = [[ab, A - ab, A], [B - ab, N - A - B + ab, N - A], [B, N - B, N]];
  const cell = (i: number, j: number): Inline[] => {
    if (!gaps || i === 2 || j === 2) return [fmt(v[i][j])];
    return [num(v[i][j], { width: 3, signed: false, ...(i === 0 && j === 0 ? { mistakes: [mr(Math.min(A, B), "Das wäre der größtmögliche Wert. Wenn die Merkmale unabhängig sind, gilt für den Anteil von B in der Gruppe A dasselbe wie insgesamt.", rowSeed)] } : {}) })];
  };
  return ffC([f.a, f.na], [f.b, f.nb], cell, { total: N });
}

function unabhaengig(level: Level, rng: Rng): Draft {
  const f = pick(rng, FEATS);
  const { N, A, B } = retry(() => {
    const N = pick(rng, [100, 200, 400]);
    const A = randInt(rng, N / 25, (4 * N) / 25) * 5, B = randInt(rng, N / 25, (4 * N) / 25) * 5;
    return A !== B && (A * B) % N === 0 && (A * B) / N >= 5 && A / N !== 0.5 ? { N, A, B } : null;
  });
  const ab = (A * B) / N;
  const fillWorked = [wl("Innerstes Feld", `Unabhängig heißt: Der Anteil von „${f.b}“ ist in der Gruppe „${f.a}“ so groß wie bei allen. Anteil bei allen: ${B} von ${N}.`, undefined,
    [`${A} · ${B} : ${N} = ${ab}`]),
  wl("Übrige Felder", "Alle anderen Felder ergeben sich aus den Randsummen.", undefined, [`${A} − ${ab} = ${A - ab}`, `${B} − ${ab} = ${B - ab}`, `${N - A} − ${B - ab} = ${N - A - B + ab}`])];
  const intro = text(`Unter ${N} ${f.dat} haben ${A} „${f.a}“ und ${B} „${f.b}“.`);
  const fill = S("Fülle die Tafel so, dass die beiden Merkmale voneinander unabhängig sind.", [intro, tafel(f, N, A, B, ab, true)],
    `Unabhängig heißt: Der Anteil mit „${f.b}“ ist in der Gruppe „${f.a}“ derselbe wie bei allen ${N}.`,
    `Wie groß ist der Anteil mit „${f.b}“ bei allen ${f.dat}? Auf wie viele Personen wendest du ihn in der Gruppe „${f.a}“ an?`, fillWorked);
  if (level === 1) {
    const pB = (100 * B) / N;
    const alt = Math.round(pB + (pB > 50 ? -15 : 15));
    return { steps: [fill, S("Welche Aussage passt zu einer unabhängigen Tafel?", [pickOne(rng,
      `Der Anteil mit „${f.b}“ ist in beiden Zeilen gleich, nämlich ${fmt(pB)} %.`, [
        [`In allen vier inneren Feldern stehen gleich viele Personen.`, "Dann wären die Zeilen- und Spaltensummen alle gleich. Vergleiche mit deiner Tafel."],
        ["Die beiden Zeilensummen sind gleich groß.", "Gleiche Randsummen sagen nichts über Unabhängigkeit. Vergleiche die Anteile in den beiden Zeilen."],
        [`Der Anteil mit „${f.b}“ ist in der Zeile „${f.a}“ ${alt > pB ? "größer" : "kleiner"} als bei allen, nämlich ${fmt(alt)} %.`, "Dann wären die beiden Zeilen verschieden. Berechne die Anteile in deiner Tafel."],
      ], 0)], "Berechne den Anteil mit „" + f.b + "“ in beiden Zeilen deiner Tafel.", "Vergleiche die beiden Anteile aus den zwei Zeilen.",
    [wl("Unabhängig", "Bei unabhängigen Merkmalen ändert die erste Eigenschaft nichts am Anteil der zweiten.")])] };
  }
  if (level === 2) {
    const lo = Math.max(0, A + B - N) + 1, hi = Math.min(A, B) - 1;
    const same = rng() < 0.35;
    const ab2 = same ? ab : pick(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => Math.abs(v - ab) >= Math.max(2, Math.round(N / 25))));
    const share1 = (100 * ab2) / A, share2 = (100 * (B - ab2)) / (N - A);
    return {
      steps: [fill,
        S(`Jetzt haben ${ab2} „${f.a}“ und „${f.b}“ zugleich. Berechne den Anteil mit „${f.b}“ in beiden Gruppen auf ganze Prozent.`,
          [intro, tafel(f, N, A, B, ab2, false), tab(["", `Anteil „${f.b}“`], [[`in der Gruppe „${f.a}“`, pctGap(share1, [(100 * B) / N], "Das ist der Anteil bei allen. Gefragt ist der Anteil nur in dieser Gruppe.")], [`in der Gruppe „${f.na}“`, pctGap(share2, [(100 * B) / N], "Das ist der Anteil bei allen. Gefragt ist der Anteil nur in dieser Gruppe.")]])],
          `Wie viele Personen sind in der Gruppe „${f.a}“? Wie viele davon haben „${f.b}“?`, `Wie viele Personen sind in der Gruppe „${f.na}“, und wie viele davon haben „${f.b}“?`,
          [wl("Anteile", "Anteil = Zahl mit Merkmal geteilt durch die Zahl der Gruppe.", undefined, [`${ab2} : ${A} ≈ ${fmt(Math.round(share1))} %`, `${B - ab2} : ${N - A} ≈ ${fmt(Math.round(share2))} %`])]),
        S("Sind die Merkmale unabhängig?", [pickOne(rng, same ? "Ja. Der Anteil ist in beiden Gruppen gleich groß." : "Nein. Der Anteil ist in den Gruppen verschieden.", [
          [same ? "Nein. Der Anteil ist in den Gruppen verschieden." : "Ja. Der Anteil ist in beiden Gruppen gleich groß.", "Vergleiche die beiden Anteile aus dem letzten Schritt noch einmal."],
          ["Ja. Die Randsummen sind ja dieselben wie vorher.", "Gleiche Randsummen reichen nicht. Vergleiche die beiden Anteile aus dem letzten Schritt."],
          ["Nein. Es wurde nur ein Feld verändert.", "Ob sich die Anteile unterscheiden, zeigt der Vergleich der beiden Anteile aus dem letzten Schritt."],
        ], 0)], "Vergleiche den Anteil in der ersten Gruppe mit dem in der zweiten.", "Bei unabhängigen Merkmalen müssten beide Anteile gleich sein.",
        [wl("Vergleich", same ? `Die Anteile ${fmt(Math.round(share1))} % und ${fmt(Math.round(share2))} % sind gleich. Dann sind die Merkmale unabhängig.` : `Die Anteile ${fmt(Math.round(share1))} % und ${fmt(Math.round(share2))} % sind verschieden. Dann hängen die Merkmale zusammen.`)])],
    };
  }
  // Stufe 3: aus A, A∧B rückwärts auf B
  const B3 = B;
  return {
    steps: [
      S(`Unabhängig: Wie viele ${f.who} haben „${f.b}“?`, [text(`Unter ${N} ${f.dat} haben ${A} „${f.a}“. Davon haben ${ab} auch „${f.b}“. Die beiden Merkmale sind unabhängig.`),
        line("Es haben ", num(B3, { width: 3, signed: false, mistakes: [mr(ab, "Das sind nur die mit beiden Merkmalen. Gefragt sind alle mit „" + f.b + "“.", 0), mr(N - B3, "Das ist die Zahl ohne dieses Merkmal.", 0)] }), " „" + f.b + "“.")],
        "Was bedeutet „unabhängig“ für den Anteil in der Gruppe und den Anteil bei allen?",
        `Wie groß ist der Anteil mit „${f.b}“ in der Gruppe „${f.a}“? Gilt dieser Anteil auch für alle ${N}?`,
        [wl("Anteil bestimmen", "Bei unabhängigen Merkmalen ist der Anteil in der Gruppe derselbe wie bei allen.", undefined, [`${ab} : ${A} = ${fmt(ab / A)}`, `${fmt(ab / A)} · ${N} = ${B3}`])]),
      S("Fülle jetzt die ganze Tafel.", [text(`Unter ${N} ${f.dat} haben ${A} „${f.a}“ und ${B3} „${f.b}“.`), tafel(f, N, A, B3, ab, true)],
        "Das Feld „beides“ kennst du. Welche Felder ergeben sich aus den Randsummen?", `Die Zahl mit „${f.a}“ ohne „${f.b}“ ist ${A} minus die Zahl mit beiden.`, fillWorked),
    ],
  };
}

// ===========================================================================
// knobel-vf-fehlt: Was fehlt noch?

type Q = "ab" | "anb" | "nab" | "nanb" | "A" | "B" | "nA" | "nB" | "or" | "xor";
const VEC: Record<Q, number[]> = {
  ab: [1, 0, 0, 0], anb: [0, 1, 0, 0], nab: [0, 0, 1, 0], nanb: [0, 0, 0, 1], A: [1, 1, 0, 0], B: [1, 0, 1, 0],
  nA: [0, 0, 1, 1], nB: [0, 1, 0, 1], or: [1, 1, 1, 0], xor: [0, 1, 1, 0],
};
const rank = (rows: number[][]): number => {
  const m = rows.map((r) => [...r]);
  let r = 0;
  for (let c = 0; c < 4 && r < m.length; c++) {
    const p = m.findIndex((row, i) => i >= r && Math.abs(row[c]) > 1e-9);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    for (let i = 0; i < m.length; i++) if (i !== r) { const k = m[i][c] / m[r][c]; for (let j = 0; j < 4; j++) m[i][j] -= k * m[r][j]; }
    r++;
  }
  return r;
};
const ALLQ = Object.keys(VEC) as Q[];
const TOTAL = [1, 1, 1, 1];

function fehlt(level: Level, rng: Rng): Draft {
  const f = pick(rng, FEATS);
  const text1: Record<Q, string> = {
    ab: `„${f.a}“ und „${f.b}“`, anb: `„${f.a}“, aber „${f.nb}“`, nab: `„${f.na}“, aber „${f.b}“`, nanb: `„${f.na}“ und „${f.nb}“`,
    A: `„${f.a}“ (insgesamt)`, B: `„${f.b}“ (insgesamt)`, nA: `„${f.na}“ (insgesamt)`, nB: `„${f.nb}“ (insgesamt)`,
    or: `„${f.a}“ oder „${f.b}“ (mindestens eines)`, xor: `genau eines von beiden`,
  };
  const poolOf: Q[] = level === 1 ? ["A", "B", "nA", "nB"] : ALLQ;
  const pair: [Q, Q] = retry(() => {
    const [p, q] = sample2(rng, poolOf);
    if (level === 2 && ![p, q].some((x) => ["ab", "anb", "nab", "nanb"].includes(x))) return null;
    return rank([TOTAL, VEC[p], VEC[q]]) === 3 ? ([p, q] as [Q, Q]) : null;
  });
  const good = ALLQ.filter((x) => !pair.includes(x) && rank([TOTAL, VEC[pair[0]], VEC[pair[1]], VEC[x]]) === 4);
  const bad = ALLQ.filter((x) => !pair.includes(x) && rank([TOTAL, VEC[pair[0]], VEC[pair[1]], VEC[x]]) < 4);
  if (good.length < 2 || bad.length < 2) return fehlt(level, rng);
  const gs = shuffle(rng, good).slice(0, 3), bs = shuffle(rng, bad).slice(0, 2);
  const N = randInt(rng, 40, 120);
  const known = randInt(rng, 0, 3);
  const names = pair.map((q) => text1[q]);
  const dim = (xs: Q[]) => xs.map((x) => text1[x]);
  return {
    steps: [
      S("Welche weitere Zahl reicht, um die ganze Tafel zu füllen? Wähle alle passenden Angaben.",
        [text(`Eine Umfrage unter ${N} ${f.dat}. Bekannt sind die Gesamtzahl ${N} und diese zwei Anzahlen:`), text(`1. ${names[0]}`), text(`2. ${names[1]}`), text("Du bekommst eine weitere Zahl dazu. Welche einzelne Zahl würde reichen?")
          , pickMany(rng, dim(gs), dim(bs),
            (_o, missed) => missed ? "Mit dieser Zahl zusammen mit den anderen kannst du alle vier Felder bestimmen." : "Diese Zahl kannst du schon aus den bekannten Zahlen ausrechnen. Sie bringt nichts Neues.")],
        "Wie viele der vier inneren Felder sind durch die bekannten Zahlen schon festgelegt?",
        "Welche Angabe lässt sich schon aus den bekannten Zahlen berechnen? Würde sie ein neues Feld festlegen?",
        [wl("Neue Information", "Eine Angabe hilft nur, wenn man sie nicht schon aus den bekannten Zahlen ausrechnen kann. Dann legt sie ein weiteres Feld fest.", undefined,
          [`Richtig: ${dim(gs).join("; ")}`, `Nichts Neues: ${dim(bs).join("; ")}`])]),
      { ...S(`${known === 0 ? "In einer Tafel ist nur die Gesamtzahl bekannt, noch keines der vier inneren Felder." : `In einer Tafel sind die Gesamtzahl und ${known} der vier inneren Felder bekannt.`} Wie viele weitere innere Felder musst du noch erfragen, damit du alle vier kennst?`,
        [text("Die Randsummen zählen nicht extra, denn sie ergeben sich aus den inneren Feldern."), was(line("Anzahl der Felder, die du noch erfragen musst: ", num(Math.max(0, 3 - known), { width: 2, signed: false, decimal: false, mistakes: [mr(4 - known, "Die Gesamtzahl ist ja schon bekannt. Wie viele Felder sind dadurch festgelegt?", 0), mr(Math.max(0, 3 - known) + 1, "Du brauchst eine Zahl weniger: Das letzte Feld ergibt sich aus der Gesamtzahl.", 0)].filter((m) => m.value !== Math.max(0, 3 - known)) })), line("Du musst noch ", num(Math.max(0, 3 - known), { width: 2, signed: false, decimal: false }), " Felder erfragen."))],
        "Wie viele Felder gibt es, und was legt die Gesamtzahl fest?", "Wenn du alle Felder bis auf eines kennst, was folgt dann für das letzte?",
        [wl("Freiheitsgrade", "Vier innere Felder, aber ihre Summe ist die Gesamtzahl. Drei Felder darf man frei wählen, das vierte ist dann festgelegt.")]),
        keyInstruction: `In einer Tafel sind die Gesamtzahl und ${known} der vier inneren Felder bekannt. Wie viele weitere innere Felder musst du noch erfragen, damit du alle vier kennst?` },
    ],
  };
}

function sample2<T>(rng: Rng, xs: readonly T[]): [T, T] {
  const a = randInt(rng, 0, xs.length - 1);
  const b = retry(() => { const v = randInt(rng, 0, xs.length - 1); return v !== a ? v : null; });
  return [xs[a], xs[b]];
}

// ===========================================================================

export const knobelK10VierfeldBlocks: BlockDef[] = [
  block("knobel-vf-simpson", simpson),
  block("knobel-vf-unmoeglich", unmoeglich),
  block("knobel-vf-unabhaengig", unabhaengig),
  block("knobel-vf-fehlt", fehlt),
];
