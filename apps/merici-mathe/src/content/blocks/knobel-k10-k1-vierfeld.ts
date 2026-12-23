// Klasse 10 · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Vierfeldertafeln.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Nur automatisch prüfbare Formate: Zahlenlücken (auch in der Vierfeldertafel),
// Auswahl und Mehrfachauswahl mit gezielter Rückmeldung je falscher Option. Begründungen sind Auswahlfragen.

import type { BlockDef, Content, Inline, Level, Rng } from "../types";
import { ffC } from "./util-k10-k1";
import { block, coin, type Draft, fmt, gcd, guess, line, mr, num, pic, pick, pickMany, pickOne, randInt, retry, rgap, S, shuffle, tab, text, wl } from "./util-knobel-k10";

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
  const ctx = { a: "Behandlung A", b: "Behandlung B", g: ["kleine Steine", "große Steine"], good: "erfolgreichen Behandlungen", pos: "Erfolg", q: "Erfolgsquote",
    intro: "Du hast Nierensteine. Zwei Behandlungen stehen zur Wahl. Die Tabelle zeigt, wie oft jede bei kleinen und bei großen Steinen erfolgreich war." };
  // Wer in beiden Gruppen vorn liegt, steht zufällig links oder rechts
  const flip = coin(rng);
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
  const weightedStep = S(`Fairer Vergleich: ${win} bekommt dieselben Fallzahlen wie ${lose} und behält die Quoten in den Gruppen. Welche ${ctx.q} hat ${win} dann insgesamt? Runde auf ganze Prozent.`,
    [text(`Bei ${lose} liegen ${fmt(loseG[0][1])} Fälle in der Gruppe „${ctx.g[0]}“ und ${fmt(loseG[1][1])} in der Gruppe „${ctx.g[1]}“. ${win} behält die Quoten in den Gruppen.`),
      line("Neue Gesamtquote: ", rgap(weightedPct, 0, [mr(q(...sum(winG)), "Das ist die Gesamtquote mit der alten Verteilung der Fälle.", 0)], { unit: "%", width: 3, roundSlack: 1 }))],
    "Wie viele Erfolge ergeben sich in jeder Gruppe bei den neuen Fallzahlen?", "Wie viele Erfolge ergeben sich in jeder Gruppe bei den neuen Fallzahlen, und wie viele Fälle sind es insgesamt?",
    [wl("Gleiche Gewichte", "Mit denselben Fallzahlen vergleicht man fair. Dann liegt der Sieger der Gruppen auch insgesamt vorn.", undefined, [`${fmt(winG[0][0])} : ${fmt(winG[0][1])} · ${fmt(loseG[0][1])} + ${fmt(winG[1][0])} : ${fmt(winG[1][1])} · ${fmt(loseG[1][1])} ≈ ${fmt(Math.round(weighted))}`, `${fmt(Math.round(weighted))} : ${fmt(sum(loseG)[1])} ≈ ${fmt(Math.round(weightedPct))} %`])]);
  // Balkenbild: Breite = Zahl der Fälle, Höhe = Quote; gestrichelt die Quote insgesamt
  const scale = 16 / Math.max(sum(gA)[1], sum(gB)[1]);
  const bars = ([[gA, ctx.a, 8], [gB, ctx.b, 0.9]] as [Grp, string, number][]).flatMap(([g, name, y]) => {
    const total = q(...sum(g));
    const w0 = g[0][1] * scale, w1 = g[1][1] * scale;
    const rect = (x: number, w: number, i: number) => ({ k: "rect" as const, at: [x, y] as [number, number], w, h: (q(...g[i]) / 100) * 5, fill: (i === 0 ? "g1" : "g2") as "g1" | "g2", label: `${Math.round(q(...g[i]))} %` });
    return [
      { k: "text" as const, at: [0.2, y + 5.6] as [number, number], text: name, place: "e" as const, bold: true },
      rect(1, w0, 0), rect(1 + w0, w1, 1),
      { k: "line" as const, from: [1, y + (total / 100) * 5] as [number, number], to: [1 + w0 + w1, y + (total / 100) * 5] as [number, number], dashed: true, thick: true },
      { k: "text" as const, at: [1.2 + w0 + w1, y + (total / 100) * 5] as [number, number], text: `${Math.round(total)} %`, place: "e" as const },
      { k: "text" as const, at: [1 + w0 / 2, y - 0.5] as [number, number], text: "klein" },
      { k: "text" as const, at: [1 + w0 + w1 / 2, y - 0.5] as [number, number], text: "groß" },
    ];
  });
  const barPic = pic(20, 14.6, bars, `Balkenbild. Jeder Balken ist so breit wie die Zahl der Fälle und so hoch wie die ${ctx.q}. Gestrichelt ist die Quote insgesamt.`);
  // Stufe 2 hat die Anteile als Zahlen, sonst liest man sie an der Balkenbreite ab
  const check = level === 2 ? "Prüfe die Anteile aus dem Schritt davor. Wer hat den größeren Anteil der Fälle in der Gruppe mit den niedrigen Quoten?"
    : "Vergleiche im Bild die Balkenbreiten. Welcher Balken ist in der Gruppe mit den niedrigen Quoten breiter?";
  const reason = { ...S(`Warum liegt ${win} in beiden Gruppen vorn, insgesamt aber hinten?`, [text("Im Bild ist jeder Balken so breit wie die Zahl der Fälle. Die gestrichelte Linie zeigt die Quote insgesamt."), barPic, pickOne(rng,
    `${win} hat die meisten Fälle in der Gruppe mit den niedrigen Quoten, ${lose} in der anderen.`, [
      [`${lose} hat die meisten Fälle in der Gruppe mit den niedrigen Quoten, ${win} in der anderen.`, check],
      ["Die kleinere Gruppe zählt für das Gesamtergebnis mehr als die größere.", "Es zählt umgekehrt: Je mehr Fälle eine Gruppe hat, desto stärker geht ihre Quote ein."],
      ["Prozentzahlen darf man nicht vergleichen, wenn die Gruppen verschieden groß sind.", "Prozentzahlen darf man vergleichen. Entscheidend ist, wie die Fälle auf die Gruppen verteilt sind."],
    ], 0)], level === 2 ? `Schau auf die Anteile der Fälle in der Gruppe „${ctx.g[1]}“. Wie unterscheiden sie sich zwischen den beiden Spalten?` : "Schau auf die Breite der Balken. Wie unterscheidet sie sich zwischen den beiden Behandlungen?",
  "In welcher Gruppe sind die Quoten niedrig? Wer hat dort die meisten Fälle?",
  [wl("Gewichte beachten", "Die Gesamtquote ist ein gewichteter Mittelwert der Gruppenquoten. Wer mehr Fälle in der schwierigen Gruppe hat, rutscht insgesamt nach unten, obwohl er in jeder Gruppe vorn liegt.")]), keyInstruction: "Welche Erklärung stimmt?" };
  const bet = guess(`Du hast nur die Tabelle. Welche Behandlung nimmst du, wenn du nicht weißt, wie groß dein Stein ist?`,
    [ctx.a, ctx.b, "Das ist egal"], [text(ctx.intro), tab(["", ctx.a, ctx.b], [0, 1].map((i) => [ctx.g[i], ratio(...gA[i]), ratio(...gB[i])]))], 2);
  return { steps: level === 1 ? [bet, groupsStep, totalsStep, reason] : level === 2 ? [bet, groupsStep, totalsStep, shareStep, reason] : [bet, groupsStep, totalsStep, weightedStep, reason] };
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

/** Venn-Bild: zwei Kreise, die Überschneidung ist offen */
const venn = (n: number, left: string, right: string) => pic(12, 7, [
  { k: "rect", at: [0.2, 0.2], w: 11.6, h: 6.6 },
  { k: "circle", center: [4.7, 3.2], r: 2.4, fill: "g1" },
  { k: "circle", center: [7.3, 3.2], r: 2.4, fill: "g2" },
  { k: "text", at: [2.6, 6.2], text: left },
  { k: "text", at: [9.4, 6.2], text: right },
  { k: "text", at: [6, 3.2], text: "?", bold: true },
  { k: "text", at: [0.4, 0.7], text: `alle: ${n}`, place: "e" },
], `Zwei Kreise, die sich überschneiden: ${left} und ${right}, in einem Rahmen für alle ${n}. In der Überschneidung steht ein Fragezeichen.`);

/** Fälschung: „beides“ liegt 1 bis 4 neben dem erlaubten Bereich (fällt nicht sofort auf) */
function subtleFake(rng: Rng): Poll {
  return retry(() => {
    const p = poll(rng, false);
    const off = both(p) < 0 ? -both(p) : both(p) - Math.min(p.a, p.b);
    return off <= 4 ? p : null;
  });
}

function unmoeglich(level: Level, rng: Rng): Draft {
  const c = pick(rng, SURVEYS);
  const calcBoth = (p: Poll) => `${p.a} + ${p.b} − ${p.n - p.w} = ${fmt(both(p))}`;

  if (level < 3) {
    const polls = shuffle(rng, level === 1 ? [poll(rng, true), poll(rng, true), poll(rng, false)] : [poll(rng, true), poll(rng, true), poll(rng, true), subtleFake(rng)]);
    const bad = polls.findIndex((p) => !possible(p));
    const fake = polls[bad];
    const table: Content = tab(["", ...polls.map((_, i) => `Umfrage ${i + 1}`)], [
      [`${c.who} insgesamt`, ...polls.map((p) => fmt(p.n))],
      [c.ask, ...polls.map((p) => fmt(p.a))],
      [c.askB, ...polls.map((p) => fmt(p.b))],
      [c.none, ...polls.map((p) => fmt(p.w))],
    ]);
    const story = text(`Ein Reporter hat ${level === 1 ? "drei" : "vier"} Umfragen abgeliefert. Eine davon hat er sich ausgedacht, und die Zahlen verraten ihn.`);
    const hintPoll = "Zähle für eine Umfrage zuerst, wie viele mindestens eines mögen. Vergleiche das mit den beiden Einzelzahlen.";
    return {
      steps: [
        S("Welche Umfrage ist erfunden?", [story, table, pickOne(rng, `Umfrage ${bad + 1}`, polls.map((_, i): [string, string] => [`Umfrage ${i + 1}`,
          `Umfrage ${i + 1} kann wirklich so ausgegangen sein. Prüfe, wie viele dort beides mögen.`]).filter((_, i) => i !== bad), 0, polls.length)],
          hintPoll, "Wer beides mag, steht in beiden Einzelzahlen. Kann diese Zahl in jeder Umfrage stimmen?",
          [wl("Beides berechnen", "Alle außer denen, die keines mögen, mögen mindestens eines. Die Einzelzahlen zählen die mit beidem doppelt.", undefined, polls.map((p, i) => `Umfrage ${i + 1}: ${calcBoth(p)}`)),
            wl("Überführt", `Die Zahl für beides muss zwischen 0 und der kleineren Einzelzahl liegen. Umfrage ${bad + 1} verletzt das.`)]),
        S(`Beweise es: Wie viele ${c.who} müssten in Umfrage ${bad + 1} beides mögen? Ist die Zahl negativ, gib sie mit Minus an.`,
          [line("Beides: ", num(both(fake), { width: 3, mistakes: [mr(fake.a + fake.b, "So zählst du die doppelt, die beides mögen. Ziehe die ab, die mindestens eines mögen.", 0), mr(fake.a + fake.b - fake.n, "Denke an die, die keines von beiden mögen.", 0)] }))],
          "Wie viele mögen mindestens eines? Wer ist in der Summe der Einzelzahlen doppelt?", "Ziehe von beiden Einzelzahlen zusammen die ab, die mindestens eines mögen.",
          [wl("Beweis", both(fake) < 0 ? "Eine Anzahl kann nicht negativ sein." : `Beides kann nicht mehr sein als die kleinere Einzelzahl ${Math.min(fake.a, fake.b)}.`, undefined, [calcBoth(fake)])]),
      ],
    };
  }
  // Stufe 3: die Grenze finden, dann selbst eine Zahl wählen, die eine Überschneidung erzwingt
  const n = randInt(rng, 30, 60);
  const a = randInt(rng, Math.ceil(n * 0.55), Math.floor(n * 0.8));
  const b = retry(() => { const v = randInt(rng, Math.ceil(n * 0.55), Math.floor(n * 0.8)); return v !== a ? v : null; });
  const most = n - Math.max(a, b);
  const need = randInt(rng, 5, 12);
  const minB = n + need - a;
  return {
    steps: [
      S(`Ein Reporter will wissen, wie dreist er beim „keines von beiden“ lügen darf. Wie viele können höchstens keines mögen?`,
        [text(`Eine Umfrage unter ${n} ${c.dat}: ${a} ${c.ask}, ${b} ${c.askB}.`), venn(n, `${c.a}: ${a}`, `${c.b}: ${b}`),
          line("Höchstens ", num(most, { width: 3, signed: false, mistakes: [mr(n - Math.min(a, b), "Dann müsste die größere Gruppe in den Platz der kleineren passen. Das geht nicht.", 0)] }), ` ${c.who} mögen keines von beiden.`)],
        "Wie müssen die beiden Kreise liegen, damit außen möglichst viel Platz bleibt?", "Kann ein Kreis ganz im anderen liegen? Wie viele stehen dann in den Kreisen?",
        [wl("Kreise ineinander", `Außen bleibt am meisten Platz, wenn die kleinere Gruppe ganz in der größeren liegt.`, undefined, [`${n} − ${Math.max(a, b)} = ${most}`])]),
      S(`Neue Umfrage unter ${n} ${c.dat}: ${a} ${c.ask}. Wie viele müssen mindestens ${c.askB.replace("mögen ", "")} mögen, damit sicher mindestens ${need} beides mögen?`,
        [line("Mindestens ", num(minB, { width: 3, signed: false, decimal: false, mistakes: [
          mr(n, "Mit allen klappt es sicher. Gesucht ist die kleinste Zahl, mit der es schon klappt.", 0),
          mr(need, "So viele sollen beides mögen. Außerhalb des ersten Kreises ist aber auch noch Platz für den zweiten.", 0),
          mr(n - a, "Dann passen noch alle außerhalb des ersten Kreises hin. Niemand muss beides mögen.", 0),
        ] }), ` ${c.who}`)],
        "Wann müssen sich die beiden Kreise überschneiden, ob man will oder nicht?", `Wie viele ${c.who} passen höchstens in den zweiten Kreis, ohne den ersten zu berühren?`,
        [wl("Außerhalb ist wenig Platz", `Zuerst füllt man die, die ${c.a} nicht mögen. Jeder weitere muss beides mögen.`, undefined, [`${n} − ${a} = ${n - a}`]),
          wl("Überschneidung dazu", `Dazu kommen die ${need}, die beides mögen sollen.`, undefined, [`${n - a} + ${need} = ${minB}`])]),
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

function unabhaengig(level: Level, rng: Rng): Draft {
  const f = pick(rng, FEATS);
  if (level === 3) {
    const { N, A, g } = retry(() => {
      const N = pick(rng, [60, 72, 84, 90, 120]);
      const A = randInt(rng, 10, N - 10);
      const g = gcd(A, N);
      return g >= 6 && g <= 30 && 2 * A !== N ? { N, A, g } : null;
    });
    const step = N / g;
    const valid = Array.from({ length: g - 1 }, (_, i) => (i + 1) * step).filter((v) => 2 * v !== N);
    const cond = valid.map((v) => `x = ${v}`).join(" or ");
    const opt = (answer: number) => num(answer, { width: 3, signed: false, decimal: false, accept: cond, distinct: "b",
      acceptMessage: `Mit dieser Zahl geht es nicht: Entweder müssten in einem Feld halbe ${f.who} stehen, oder sie ist 0, ${N / 2} oder ${N}.` });
    return {
      steps: [
        S(`Erfinde unabhängige Tafeln. Von ${N} ${f.dat} haben ${A} „${f.a}“. Wie viele könnten „${f.b}“ haben, wenn die Merkmale unabhängig sind? Nenne zwei verschiedene Zahlen (nicht 0, ${N / 2} oder ${N}).`,
          [line("Erste Möglichkeit: ", opt(valid[0])), line("Zweite Möglichkeit: ", opt(valid[1]))],
          "Welcher Anteil hat das erste Merkmal? Was muss für das Feld „beides“ herauskommen?", "Schreibe den Anteil der Gruppe als gekürzten Bruch. Für welche Anzahlen ist dieser Bruchteil eine ganze Zahl?",
          [wl("Ganze Personen", `Bei Unabhängigkeit ist „beides“ der Anteil ${A} von ${N} an der gesuchten Zahl. Gekürzt muss das eine ganze Zahl ergeben.`, undefined, [`${A} : ${N} = ${A / g}/${N / g}`]),
            wl("Passende Zahlen", `Die gesuchte Zahl muss also ein Vielfaches von ${step} sein.`, undefined, [`zum Beispiel ${valid[0]} oder ${valid[1]}`])]),
        S(`Wie viele verschiedene Zahlen von 1 bis ${N - 1} passen insgesamt? Jetzt zählt auch ${N / 2} mit, falls es passt.`,
          [line("Anzahl: ", num(g - 1, { width: 3, signed: false, decimal: false, mistakes: [mr(g, `Prüfe, ob du 0 oder ${N} mitgezählt hast.`, 0), mr(valid.length === g - 1 ? g + 1 : valid.length, `Zähle noch einmal alle Zahlen von 1 bis ${N - 1}, auch ${N / 2}.`, 0)] }))],
          "Welches Muster haben deine beiden Zahlen?", "Zwischen welchen Vielfachen liegt 1 und wo endet die Liste vor der Gesamtzahl?",
          [wl("Vielfache zählen", `Gezählt werden die Vielfachen von ${step} unterhalb von ${N}.`, undefined, [`${N} : ${step} − 1 = ${g - 1}`])]),
      ],
    };
  }
  const lower = level === 1 ? rng() < 0.5 : false;
  const higher = level === 2 && coin(rng);
  const { N, A, B, ab, ind } = retry(() => {
    const N = pick(rng, [100, 200, 400]);
    const A = randInt(rng, (13 * N) / 100, (17 * N) / 100) * 5, B = randInt(rng, (6 * N) / 100, (14 * N) / 100) * 5;
    if ((A * B) % N !== 0 || A >= N) return null;
    const ind = (A * B) / N;
    const delta = Math.round(N / 20);
    const ab = level === 1 ? (lower ? ind - delta : ind) : higher ? ind + delta : ind - delta;
    // In jedem Fall haben in der großen Gruppe deutlich mehr auch das zweite Merkmal: die Zahlen täuschen
    const rest = B - ab;
    if (ab < 1 || rest < 1 || ab > A || rest > N - A || ab < 1.3 * rest) return null;
    return { N, A, B, ab, ind };
  });
  const s1 = (100 * ab) / A, s2 = (100 * (B - ab)) / (N - A);
  const table = ffC([f.a, f.na], [f.b, f.nb], (i, j) => [fmt([[ab, A - ab, A], [B - ab, N - A - B + ab, N - A], [B, N - B, N]][i][j])], { total: N });
  const claim = `Schlagzeile der Schülerzeitung: Wer „${f.a}“ hat, hat viel öfter „${f.b}“! Als Beweis steht da: ${ab} gegen nur ${B - ab}.`;
  const bet = guess("Stimmt die Schlagzeile?", ["Ja, die Zahlen sind eindeutig", "Nein, da ist etwas faul", "Das kann man nicht wissen"], [text(claim), table], 2);
  const shares = S(`Prüfe nach. Wie groß ist der Anteil mit „${f.b}“ in jeder der beiden Gruppen? Runde auf ganze Prozent.`,
    [table, tab(["", `Anteil „${f.b}“`], [[f.a, pctGap(s1, [(100 * ab) / N, (100 * ab) / B], `Teile durch die Größe der Gruppe „${f.a}“.`)], [f.na, pctGap(s2, [(100 * (B - ab)) / N, (100 * (B - ab)) / B], `Teile durch die Größe der Gruppe „${f.na}“.`)]])],
    "Wie groß sind die beiden Gruppen, die du vergleichst?", `In der Gruppe „${f.a}“ sind ${A} ${f.who}. Wie viele sind in der anderen Gruppe?`,
    [wl("Anteile", "Verschieden große Gruppen vergleicht man mit Anteilen, nicht mit Anzahlen.", undefined, [`${ab} : ${A} ≈ ${fmt(Math.round(s1))} %`, `${B - ab} : ${N - A} ≈ ${fmt(Math.round(s2))} %`])]);
  const same = `Nein, „${f.b}“ ist in beiden Gruppen gleich häufig.`;
  const less = `Nein, mit „${f.a}“ ist „${f.b}“ sogar seltener.`;
  const more = `Ja, mit „${f.a}“ ist „${f.b}“ wirklich häufiger.`;
  const right = ab === ind ? same : ab > ind ? more : less;
  const judge = S("Was stimmt wirklich?", [pickOne(rng, right, ([[same, "Vergleiche die beiden Prozentzahlen noch einmal."], [less, "Vergleiche, in welcher Gruppe der Anteil größer ist."], [more, "Vergleiche, in welcher Gruppe der Anteil größer ist."],
    [`Ja, denn ${ab} sind viel mehr als ${B - ab}.`, `Die Gruppe „${f.a}“ ist auch viel größer. Schau auf die Anteile.`]] as [string, string][]).filter(([o]) => o !== right), 0)],
    "Welche Zahlen darf man bei verschieden großen Gruppen vergleichen?", "Schau auf deine beiden Prozentzahlen. Sind sie gleich, oder welche ist größer?",
    [wl("Urteil", "Nur die Anteile zählen. Die Anzahlen täuschen, weil eine Gruppe viel größer ist.", undefined, [`${fmt(Math.round(s1))} % (${f.a}) und ${fmt(Math.round(s2))} % (${f.na})`])]);
  if (level === 1) return { steps: [bet, shares, judge] };
  const zero = S(`Wie viele müssten „${f.a}“ und „${f.b}“ zugleich haben, damit es gar keinen Zusammenhang gibt? Die Randzahlen bleiben gleich.`,
    [table, line("Beides: ", num(ind, { width: 3, signed: false, decimal: false, mistakes: [mr(ab, "Das ist die Zahl aus der Umfrage. Dort sind die Anteile verschieden.", 0), mr(B / 2, "Die Gruppen sind nicht gleich groß. Sie dürfen nicht je die Hälfte bekommen.", 0)] }))],
    "Wenn es keinen Zusammenhang gibt, wie groß ist dann der Anteil in jeder Gruppe?", `Wie groß ist der Anteil mit „${f.b}“ bei allen ${N}?`,
    [wl("Unabhängig", `Ohne Zusammenhang ist der Anteil in der Gruppe „${f.a}“ so groß wie bei allen.`, undefined, [`${B} : ${N} = ${fmt(B / N)}`, `${fmt(B / N)} · ${A} = ${ind}`])]);
  return { steps: [bet, shares, judge, zero] };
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
  const cells = [randInt(rng, 6, 30), randInt(rng, 6, 30), randInt(rng, 6, 30), randInt(rng, 6, 30)];
  const val = (q: Q) => VEC[q].reduce((sum, k, i) => sum + k * cells[i], 0);
  const N = cells.reduce((x, y) => x + y, 0);
  // Feld (Zeile, Spalte) der Tafel, in dem eine Angabe steht; 2 = Randsumme
  const AT: Partial<Record<Q, [number, number]>> = { ab: [0, 0], anb: [0, 1], nab: [1, 0], nanb: [1, 1], A: [0, 2], nA: [1, 2], B: [2, 0], nB: [2, 1] };
  const full = [[cells[0], cells[1], val("A")], [cells[2], cells[3], val("nA")], [val("B"), val("nB"), N]];
  const known = (qs: Q[]) => (i: number, j: number) => qs.some((q) => AT[q]?.[0] === i && AT[q]?.[1] === j);
  const has = known(pair);
  const shown = ffC([f.a, f.na], [f.b, f.nb], (i, j) => [has(i, j) || (i === 2 && j === 2) ? fmt(full[i][j]) : "?"], { total: N });
  const extra = pair.filter((q) => !AT[q]).map((q) => text(`Außerdem bekannt: ${fmt(val(q))} ${f.who} haben ${text1[q]}.`));
  const buy = gs[0];
  const after = known([...pair, buy]);
  const filled = ffC([f.a, f.na], [f.b, f.nb], (i, j) => [after(i, j) || (i === 2 && j === 2) ? fmt(full[i][j])
    : num(full[i][j], { width: 3, signed: false, decimal: false })], { total: N });
  const dim = (xs: Q[]) => xs.map((x) => text1[x]);
  return {
    steps: [
      S("Du darfst nur noch eine Zahl kaufen. Welche Angaben würden reichen, um die ganze Tafel zu füllen? Wähle alle passenden.",
        [text(`Eine Umfrage unter ${N} ${f.dat}. Das Fragezeichen heißt: noch unbekannt.`), shown, ...extra,
          pickMany(rng, dim(gs), dim(bs),
            (_o, missed) => missed ? "Mit dieser Zahl zusammen mit den bekannten kannst du alle vier Felder bestimmen." : "Diese Zahl kannst du schon aus den bekannten Zahlen ausrechnen. Sie bringt nichts Neues.")],
        "Welche Felder kannst du jetzt schon ausrechnen?", "Nimm eine Angabe und frage: Hätte ich diese Zahl auch selbst ausrechnen können?",
        [wl("Neue Information", "Eine Angabe hilft nur, wenn man sie nicht schon aus den bekannten Zahlen ausrechnen kann.", undefined,
          [`Richtig: ${dim(gs).join("; ")}`, `Nichts Neues: ${dim(bs).join("; ")}`])]),
      S(`Gekauft! ${fmt(val(buy))} ${f.who} haben ${text1[buy]}. Fülle jetzt die ganze Tafel.`,
        [...extra, filled],
        "In welcher Zeile oder Spalte fehlt nur noch eine Zahl?", AT[buy] ? "Beginne mit der gekauften Zahl. Welche Nachbarzahl folgt aus einer Summe?" : "Die gekaufte Zahl steht in keinem einzelnen Feld. Aus welchen Feldern besteht sie?",
        [wl("Summen nutzen", "Jede Randzahl ist die Summe ihrer zwei Felder, und alle vier Felder ergeben die Gesamtzahl.", undefined,
          [`${text1.ab}: ${cells[0]}`, `${text1.anb}: ${cells[1]}`, `${text1.nab}: ${cells[2]}`, `${text1.nanb}: ${cells[3]}`])]),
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
