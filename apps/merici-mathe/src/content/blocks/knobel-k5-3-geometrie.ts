// Klasse 5 · Kapitel 3 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Grundbegriffen der Geometrie.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Wie viele Rechtecke? Würfelnetze finden, der vierte Eckpunkt, Vierecks-Steckbriefe.
// Die App prüft alles selbst: feste Zahlen, Mehrfachauswahl mit Grafik-Kärtchen (Netze werden im Generator gefaltet geprüft),
// Punkte setzen mit mehreren richtigen Lagen (accept), Steckbriefe mit genau einer Lösung.

import type { BlockDef, Content, Level, Pt, Rng, WorkedLine } from "../types";
import { ALL, block, choiceK, type Cell, type Draft, fmt, figureOne, mk, ng, pick, randInt, retry, sample, shuffle, stp, text, wl } from "./util-knobel5";

// ===========================================================================
// knobel-geo-rechtecke: Wie viele Rechtecke?

/** Anzahl aller Rechtecke in einem Streifen aus n Kästchen: 1 + 2 + … + n */
const tri = (n: number) => (n * (n + 1)) / 2;

const stripPic = (cols: number, rows: number): Content => ({
  t: "grid", cols, rows, filled: Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)] as Pt),
  polygons: [{ points: [[0, 0], [cols, 0], [cols, rows], [0, rows]] }],
});

function rechtecke(level: Level, rng: Rng): Draft {
  const rule = "In einem Streifen gibt es Rechtecke mit 1 Kästchen, mit 2 Kästchen, mit 3 Kästchen und so weiter bis zum ganzen Streifen.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const countStrip = (n: number, row = 0) => ng(tri(n), { mistakes: [
    mi(n, "Das sind nur die einzelnen Kästchen.", "Du hast nur die kleinsten Rechtecke gezählt. Auch Rechtecke aus mehreren Kästchen zählen.", "Zähle erst die einzelnen Kästchen, dann alle Rechtecke aus 2 Kästchen, dann aus 3 und so weiter.", "Auch Rechtecke aus mehreren Kästchen zählen.", "nur kleine gezählt", row),
    mi(tri(n) - 1, "Das ganze Rechteck zählt auch mit.", "Du hast das größte Rechteck, den ganzen Streifen, nicht mitgezählt.", "Zähle auch den ganzen Streifen als Rechteck.", "Der ganze Streifen ist auch ein Rechteck.", "ganzes vergessen", row),
    mi(2 ** n - 1, "Das sind zu viele.", "Rechtecke müssen aus nebeneinander liegenden Kästchen bestehen. Lücken sind nicht erlaubt.", "Zähle nur Rechtecke aus Kästchen, die direkt nebeneinander liegen.", "Nur zusammenhängende Kästchen.", "zu viele", row),
  ] });
  if (level === 1) {
    const k0 = randInt(rng, 1, 6);
    const sizes = [0, 1, 2, 3, 4].map((i) => k0 + i);
    const nBig = randInt(rng, k0 + 5, k0 + 10);
    const step1 = stp(`Zähle alle Rechtecke in Streifen aus ${sizes.map(fmt).join(", ")} Kästchen, auch die großen.`,
      [{ t: "table", head: [["Kästchen im Streifen"], ["Anzahl der Rechtecke"]], rows: sizes.map((n, i) => [[fmt(n)], i < 2 ? [fmt(tri(n))] : [countStrip(n, 1)]]) }],
      "Bei zwei Kästchen nebeneinander gibt es zwei einzelne Kästchen und das Rechteck aus beiden. Zähle bei den nächsten Streifen genauso.",
      `Bei ${fmt(sizes[2])} Kästchen: erst die einzelnen, dann alle aus 2 Kästchen, dann aus 3 und so weiter. Wie viele sind das zusammen?`,
      `Die Anzahlen der Rechtecke sind ${sizes.map((n) => tri(n)).join(", ")}.`,
      [wl("Muster der Zählung", "Zähle erst die Rechtecke aus einem Kästchen, dann aus zwei, dann aus drei.", `${sizes[2]} Kästchen: ${Array.from({ length: sizes[2] }, (_, i) => sizes[2] - i).join(" + ")} = ${tri(sizes[2])}`), wl("Ergebnis", "So ergibt sich die Tabelle.", ...sizes.map((n) => `${n} Kästchen: ${tri(n)}`))]);
    const step2 = stp(`Wie viele Rechtecke gibt es in einem Streifen aus ${fmt(nBig)} Kästchen?`,
      [stripPic(nBig, 1), text(`Es gibt `, countStrip(nBig, 1), " Rechtecke.")],
      "Um wie viel wächst die Zahl in der Tabelle von Zeile zu Zeile?",
      `In der Tabelle wächst die Anzahl von Zeile zu Zeile. Welche Zahl kommt bei ${fmt(nBig)} Kästchen dazu?`,
      `Es gibt ${tri(nBig)} Rechtecke (1 + 2 + … + ${nBig}).`,
      [wl("Muster", "Von Zeile zu Zeile kommt eine Zahl mehr dazu: erst 2, dann 3, dann 4.", "1, 3, 6, 10, 15, …"), wl("Fortsetzen", `Bis ${fmt(nBig)} Kästchen setzt du das Muster fort. Oder du addierst 1 + 2 + … + ${fmt(nBig)}.`, `${Array.from({ length: nBig }, (_, i) => i + 1).join(" + ")} = ${fmt(tri(nBig))}`)]);
    return { intro: [text("In einem Streifen zählen auch große Rechtecke aus mehreren Kästchen.")], steps: [step1, step2] };
  }
  const [a, b] = level === 2
    ? retry(() => { const x = randInt(rng, 2, 5), y = randInt(rng, 2, 9); return x * y <= 36 ? [x, y] as [number, number] : null; })
    : retry(() => { const x = randInt(rng, 3, 7), y = randInt(rng, 4, 9); return x !== y && x * y <= 54 ? [x, y] as [number, number] : null; });
  const total = tri(a) * tri(b);
  const pic = stripPic(b, a);
  const rows = ng(tri(b), { mistakes: [
    mi(b, "Das sind nur die einzelnen Kästchen der Reihe.", "Du hast nur die einzelnen Kästchen gezählt. Auch größere Rechtecke in der Reihe zählen.", "Zähle die Rechtecke aus 1, aus 2, aus 3 Kästchen und so weiter.", "Auch größere Rechtecke zählen.", "nur kleine gezählt", 0),
    mi(tri(b) - 1, "Der ganze Streifen zählt auch.", "Du hast die ganze Reihe nicht mitgezählt.", "Zähle auch die ganze Reihe als Rechteck.", "Auch die ganze Reihe ist ein Rechteck.", "ganzes vergessen", 0),
  ] });
  const gridMist = [
    mi(a * b, "Das sind nur die einzelnen Kästchen.", "Du hast nur die kleinen Kästchen gezählt. Es gibt viele größere Rechtecke.", "In der Reihe hast du die Rechtecke schon gezählt. Wie lassen sich die Reihen kombinieren?", "Auch größere Rechtecke zählen.", "nur kleine gezählt", 1),
    mi(a * tri(b), "Das sind nur Rechtecke, die eine Reihe hoch sind.", "Rechtecke dürfen auch zwei oder mehr Reihen hoch sein. Du hast nur die Rechtecke gezählt, die in einer Reihe liegen.", `Wie viele verschiedene Höhen kann ein Rechteck im Gitter haben? Zähle sie wie bei den Streifen.`, "Rechtecke können auch höher sein.", "nur eine Höhe", 1),
    mi(tri(a) + tri(b), "Das ist die Summe, nicht das Produkt.", "Jede Höhe und jede Breite lassen sich kombinieren. Dann musst du multiplizieren, nicht addieren.", "Wie viele Möglichkeiten gibt es für die Breite und wie viele für die Höhe? Sie lassen sich frei kombinieren.", "Die Möglichkeiten werden malgenommen.", "addiert", 1),
  ];
  const stepA = stp(`Wie viele Rechtecke gibt es in einer Reihe mit ${fmt(b)} Kästchen?`,
    [stripPic(b, 1), text(`In einer Reihe gibt es `, rows, " Rechtecke.")],
    "Zähle erst die einzelnen Kästchen. Dann kommen Rechtecke aus zwei Kästchen.",
    `Bei ${fmt(b)} Kästchen: Es gibt ${fmt(b)} einzelne. Wie viele aus zwei Kästchen nebeneinander?`,
    `In einer Reihe gibt es ${tri(b)} Rechtecke.`,
    [wl("Rechtecke nach Breite", "Zähle die Rechtecke jeder Breite: Breite 1, Breite 2 und so weiter.", ...Array.from({ length: b }, (_, i) => (b - i === 1 ? `Es gibt 1 Rechteck mit der Breite ${i + 1}.` : `Es gibt ${b - i} Rechtecke mit der Breite ${i + 1}.`))), wl("Zusammen", "Addiere alle Anzahlen.", `${Array.from({ length: b }, (_, i) => b - i).join(" + ")} = ${fmt(tri(b))}`)]);
  const stepB = stp(`Wie viele Rechtecke gibt es im ganzen Gitter aus ${fmt(a)} mal ${fmt(b)} Kästchen?`,
    [pic, text(`Im Gitter gibt es `, ng(total, { mistakes: gridMist }), " Rechtecke.")],
    "Ein Rechteck hat eine Breite und eine Höhe. Wie viele Breiten gibt es zur Auswahl, wie viele Höhen?",
    `Die Breite wählst du wie in einer Reihe aus ${fmt(b)} Kästchen. Die Höhe wählst du wie in einer Spalte aus ${fmt(a)} Kästchen. Wie viele Spalten- und Reihenwahlen gibt es?`,
    `${tri(b)} · ${tri(a)} = ${total}.`,
    [wl("Breite wählen", `Für die Breite gibt es so viele Möglichkeiten wie Rechtecke in einer Reihe.`, `${fmt(tri(b))} Möglichkeiten`), wl("Höhe wählen", `Für die Höhe gibt es so viele Möglichkeiten wie Rechtecke in einer Spalte.`, `${fmt(tri(a))} Möglichkeiten`), wl("Kombinieren", "Jede Breite lässt sich mit jeder Höhe kombinieren. Darum werden die Anzahlen malgenommen.", `${fmt(tri(b))} · ${fmt(tri(a))} = ${fmt(total)}`)]);
  const steps = [stepA, stepB];
  if (level === 3) {
    const right = "Jede Breite lässt sich mit jeder Höhe kombinieren. Darum multipliziert man die beiden Anzahlen miteinander.";
    steps.push(stp("Warum rechnet man hier mal und nicht plus?", [choiceK(rng, right, [
      { text: "Es gibt doppelt so viele Rechtecke wie Kästchen. Darum rechnet man mal zwei.", fb: { message: "Es kommt nicht auf die Zahl der Kästchen an.", why: "Gezählt werden Rechtecke, nicht Kästchen. Die Zahl der Rechtecke ist viel größer als die Zahl der Kästchen.", next: "Wie viele Breiten und wie viele Höhen kann ein Rechteck im Gitter haben?", short: "Es geht ums Kombinieren von Breite und Höhe.", row: 1, tag: "Kästchen gezählt" } },
      { text: "Man zählt die Rechtecke einer Reihe und rechnet mal die Zahl der Reihen. Das liefert dann alle Rechtecke im Gitter.", fb: { message: "So fehlen die höheren Rechtecke.", why: "Rechtecke, die zwei oder mehr Reihen hoch sind, werden so nicht gezählt. Auch die Höhe kann gewählt werden.", next: "Wie viele verschiedene Höhen kann ein Rechteck im Gitter haben?", short: "Auch die Höhe kann gewählt werden.", row: 1, tag: "nur eine Höhe" } },
      { text: "Die Rechtecke der Reihen und der Spalten werden addiert, weil beide Zählungen gleich wichtig sind.", fb: { message: "Addieren zählt zu wenige Rechtecke.", why: "Jede Breite gehört zu jeder Höhe. Beim Addieren zählt man jedes Rechteck nur einmal pro Richtung, nicht in allen Kombinationen.", next: "Prüfe mit einem kleinen Gitter, ob Plus oder Mal die richtige Anzahl liefert.", short: "Alle Kombinationen zählen.", row: 1, tag: "addiert" } },
    ])],
      "Wie viele Möglichkeiten gibt es für die Breite? Wie viele für die Höhe? Was passiert, wenn man beides auswählt?",
      "Wähle erst die Breite, dann die Höhe. Jede Breite passt zu jeder Höhe.",
      right,
      [wl("Auswahl", "Ein Rechteck wählst du in zwei Schritten: erst die Breite, dann die Höhe."), wl("Kombinieren", "Jede der Breiten passt zu jeder der Höhen. Darum werden die Anzahlen malgenommen.")]));
  }
  return { intro: [text(`Ein Gitter hat ${fmt(a)} Reihen mit je ${fmt(b)} Kästchen. Gezählt werden alle Rechtecke, auch die großen.`)], steps };
}

// ===========================================================================
// knobel-geo-wuerfelnetze: Würfelnetze finden

const cellKey = (cells: readonly Cell[]) => [...cells].sort((p, q) => p[0] - q[0] || p[1] - q[1]).map((c) => c.join(",")).join(";");
function norm(cells: readonly Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell);
}
function variants(cells: readonly Cell[]): Cell[][] {
  const out: Cell[][] = [];
  let cur: Cell[] = cells.map((c) => [...c] as Cell);
  for (let r = 0; r < 4; r++) {
    cur = norm(cur.map(([x, y]) => [-y, x] as Cell));
    out.push(cur, norm(cur.map(([x, y]) => [-x, y] as Cell)));
  }
  return out;
}
const canon = (cells: readonly Cell[]) => variants(cells).map(cellKey).sort()[0];

/** Würfel über das Netz rollen: ein Netz ist es genau dann, wenn jedes Kästchen auf eine andere Würfelseite trifft */
function isCubeNet(cells: readonly Cell[]): boolean {
  if (cells.length !== 6) return false;
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  type St = { bottom: number; top: number; north: number; south: number; east: number; west: number };
  const roll = (s: St, dx: number, dy: number): St => {
    if (dx === 1) return { bottom: s.east, west: s.bottom, top: s.west, east: s.top, north: s.north, south: s.south };
    if (dx === -1) return { bottom: s.west, east: s.bottom, top: s.east, west: s.top, north: s.north, south: s.south };
    if (dy === -1) return { bottom: s.north, south: s.bottom, top: s.south, north: s.top, east: s.east, west: s.west };
    return { bottom: s.south, north: s.bottom, top: s.north, south: s.top, east: s.east, west: s.west };
  };
  const start = cells[0];
  const seen = new Map<string, number>([[`${start[0]},${start[1]}`, 0]]);
  const queue: { at: Cell; st: St }[] = [{ at: start, st: { bottom: 0, top: 1, north: 2, south: 3, east: 4, west: 5 } }];
  while (queue.length) {
    const { at, st } = queue.shift() as { at: Cell; st: St };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = at[0] + dx, ny = at[1] + dy, k = `${nx},${ny}`;
      if (!has.has(k) || seen.has(k)) continue;
      const next = roll(st, dx, dy);
      seen.set(k, next.bottom);
      queue.push({ at: [nx, ny], st: next });
    }
  }
  return seen.size === 6 && new Set(seen.values()).size === 6;
}

interface Hex { cells: Cell[]; net: boolean }
let HEXES: Hex[] | null = null;
/** alle 35 verschiedenen Sechser-Figuren aus Kästchen, davon 11 Würfelnetze */
function hexominoes(): Hex[] {
  if (HEXES) return HEXES;
  let level: Cell[][] = [[[0, 0]]];
  for (let n = 2; n <= 6; n++) {
    const found = new Map<string, Cell[]>();
    for (const shape of level) {
      const has = new Set(shape.map(([x, y]) => `${x},${y}`));
      for (const [x, y] of shape) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (has.has(`${x + dx},${y + dy}`)) continue;
        const grown = norm([...shape, [x + dx, y + dy] as Cell]);
        const k = canon(grown);
        if (!found.has(k)) found.set(k, grown);
      }
    }
    level = [...found.values()];
  }
  HEXES = level.map((cells) => ({ cells, net: isCubeNet(cells) }));
  return HEXES;
}

function whyNotNet(cells: readonly Cell[]): string {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  if (cells.some(([x, y]) => has.has(`${x + 1},${y}`) && has.has(`${x},${y + 1}`) && has.has(`${x + 1},${y + 1}`))) return "Vier Kästchen bilden ein Quadrat. Beim Falten würden zwei davon auf derselben Seite des Würfels landen.";
  const rowLen = (dx: number, dy: number) => Math.max(...cells.map(([x, y]) => { let n = 0; while (has.has(`${x + n * dx},${y + n * dy}`)) n++; return n; }));
  if (rowLen(1, 0) >= 5 || rowLen(0, 1) >= 5) return "Fünf Kästchen in einer Reihe wickeln sich beim Falten um den Würfel und treffen die erste Seite noch einmal.";
  return "Beim Falten liegen zwei Kästchen auf derselben Seite des Würfels, und eine Seite bleibt offen.";
}

function wuerfelnetze(level: Level, rng: Rng): Draft {
  const all = hexominoes();
  const nets = all.filter((h) => h.net), non = all.filter((h) => !h.net);
  const nNets = level === 1 ? 1 : randInt(rng, 1, 3);
  const nCards = level === 1 ? 4 : level === 2 ? 5 : 6;
  const orient = (cells: Cell[]) => pick(rng, variants(cells));
  // Stufe 3: Figuren, die einem Netz ähneln (ein Kästchen verschoben)
  const nearMisses = (): Cell[][] => {
    const out: Cell[][] = [];
    for (const n of nets) for (const [rx, ry] of n.cells) {
      const rest = n.cells.filter((c) => !(c[0] === rx && c[1] === ry));
      for (const [x, y] of rest) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = [x + dx, y + dy] as Cell;
        if (rest.some((c) => c[0] === t[0] && c[1] === t[1]) || (t[0] === rx && t[1] === ry)) continue;
        const cand = norm([...rest, t]);
        if (!isCubeNet(cand) && cand.length === 6) out.push(cand);
      }
    }
    return out;
  };
  const picked = sample(rng, nets, nNets).map((h) => h.cells);
  const pool = level === 3 ? nearMisses() : non.map((h) => h.cells);
  const connected = new Set(all.map((h) => canon(h.cells)));
  const wrongs: Cell[][] = [];
  const seen = new Set<string>();
  for (const c of shuffle(rng, pool)) {
    const k = canon(c);
    // nur zusammenhängende Figuren (nearMisses kann auch zerfallene erzeugen)
    if (seen.has(k) || !connected.has(k)) continue;
    seen.add(k);
    wrongs.push(c);
    if (wrongs.length === nCards - nNets) break;
  }
  const cards = shuffle(rng, [...picked.map((c) => ({ cells: orient(c), net: true })), ...wrongs.map((c) => ({ cells: orient(c), net: false }))]);
  const names = cards.map((_, i) => String.fromCharCode(65 + i));
  const rule = "Ein Würfelnetz hat sechs Kästchen, die sich beim Falten genau auf die sechs Seiten des Würfels legen. Keine Seite darf doppelt vorkommen.";
  const wrongFb = (name: string) => {
    const card = cards[names.indexOf(name)];
    return { message: "Dieses Muster lässt sich nicht zu einem Würfel falten.", why: whyNotNet(card.cells), next: "Falte in Gedanken: Lege ein Kästchen als Boden, und klappe die Nachbarn nach oben. Liegt irgendwo eine Seite doppelt?", short: `Muster ${name} ist kein Würfelnetz.`, row: 1, tag: "kein Netz", rule };
  };
  const missedFb = (name: string) => ({ message: "Prüfe jedes Muster noch einmal einzeln.", why: "Ein Muster ist noch nicht geprüft oder falsch eingeschätzt. Falte jedes in Gedanken, bis alle sechs Seiten gefüllt sind.", next: "Nimm ein Muster nach dem anderen und falte in Gedanken: Fehlt am Ende eine Seite, oder liegt eine doppelt?", short: `Auch Muster ${name} gehört dazu.`, row: 1, tag: "Netz übersehen", rule });
  const detailOf = (fb: ReturnType<typeof wrongFb>) => ({ message: fb.message, why: fb.why, next: fb.next, row: fb.row, short: fb.short, tag: fb.tag, rule: fb.rule });
  const single = nNets === 1 && level === 1;
  const withCards: Content = {
    t: "choice", options: names, answer: names.flatMap((_, i) => (cards[i].net ? [i] : [])), ...(single ? {} : { multiple: true as const }),
    cards: cards.map((c) => figureOne(c.cells)),
    mistakes: names.flatMap((n, i) => (cards[i].net ? (single ? [] : [{ option: i, ...detailOf(missedFb(n)) }]) : [{ option: i, ...detailOf(wrongFb(n)) }])),
  };
  const answerNames = names.filter((_, i) => cards[i].net);
  const worked: WorkedLine[] = [
    wl("Falten prüfen", "Falte jedes Muster in Gedanken. Es ist ein Netz, wenn jedes Kästchen auf eine andere Seite des Würfels trifft."),
    wl("Ergebnis", "So sieht es für jedes Muster aus:", ...names.map((n, i) => (cards[i].net ? `Muster ${n} ist ein Würfelnetz.` : `Muster ${n} ist kein Netz. ${whyNotNet(cards[i].cells)}`))),
  ];
  return {
    intro: [text(level === 1 ? "Von diesen Mustern aus Kästchen ist genau eines ein Würfelnetz. Man kann es zu einem Würfel falten." : "Von diesen Mustern aus Kästchen sind manche Würfelnetze. Man kann sie zu einem Würfel falten, ohne dass eine Seite doppelt liegt oder fehlt.")],
    steps: [stp(level === 1 ? "Welches Muster ist ein Würfelnetz?" : "Welche Muster sind Würfelnetze?", [withCards],
      "Falte in Gedanken. Lege ein Kästchen als Boden und klappe die Nachbarn hoch. Liegt eine Seite doppelt?",
      "Zähle: Welche Kästchen sind oben, unten, vorn, hinten, links, rechts? Jede Seite kommt genau einmal vor.",
      answerNames.length === 1 ? `Das Würfelnetz ist ${answerNames[0]}.` : `Würfelnetze sind: ${answerNames.join(", ")}.`, worked)],
  };
}

// ===========================================================================
// knobel-geo-vierter-punkt: Der vierte Eckpunkt

const eq = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];

function vierterPunkt(level: Level, rng: Rng): Draft {
  const rule = "In einem Parallelogramm sind gegenüberliegende Seiten parallel und gleich lang. Von einem Punkt zum nächsten geht man dort denselben Weg.";
  if (level === 1) {
    const x1 = randInt(rng, 1, 4), w = randInt(rng, 2, 5), y1 = randInt(rng, 1, 3), h = randInt(rng, 2, 4);
    const A: Pt = [x1, y1], B: Pt = [x1 + w, y1], C: Pt = [x1 + w, y1 + h], D: Pt = [x1, y1 + h];
    const swap = coin(rng);
    const given = swap ? [A, B, C] : [B, C, D];
    const gn = swap ? ["A", "B", "C"] : ["B", "C", "D"];
    const miss = swap ? D : A;
    const missName = swap ? "D" : "A";
    return {
      intro: [text(`Die Punkte ${gn.join(", ")} sind drei Ecken eines Rechtecks ABCD. Die Seiten liegen auf den Gitterlinien.`)],
      steps: [stp(`Setze die vierte Ecke ${missName} des Rechtecks.`,
        [{ t: "coord", xMax: 10, yMax: 8, points: given.map((p, i) => ({ at: p, label: gn[i] })), polygons: [{ points: given, fill: false }], place: [{ gap: "gridpoint", label: missName, answer: miss, mistakes: [
          { at: [miss[1], miss[0]] as Pt, message: "x und y sind vertauscht.", why: "Du hast die beiden Koordinaten vertauscht. Die erste Zahl geht nach rechts, die zweite nach oben.", next: "Lies bei den Nachbarpunkten ab, wie weit es nach rechts und wie weit es nach oben geht.", short: "x und y sind vertauscht.", tag: "vertauscht", row: 1, rule },
        ].filter((m) => !eq(m.at, miss)) }] }],
        "Bei einem Rechteck sind die gegenüberliegenden Seiten gleich lang und liegen parallel. Wie weit geht es von der fehlenden Ecke zur Nachbarecke?",
        `Gehe von einer Nachbarecke dieselben Schritte wie auf der gegenüberliegenden Seite.`,
        `${missName}(${miss[0]}|${miss[1]})`,
        [wl("Gegenüberliegende Seiten", "Gegenüberliegende Seiten eines Rechtecks sind gleich lang und parallel."), wl("Ecke bestimmen", `Übertrage die Seite von der gegenüberliegenden Ecke. Dann liegt ${missName} bei (${miss[0]}|${miss[1]}).`)])],
    };
  }
  const found = retry(() => {
    const P = (): Pt => [randInt(rng, 1, 9), randInt(rng, 1, 7)];
    const A = P(), B = P(), C = P();
    const cross = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (cross === 0) return null;
    const dist = (p: Pt, q: Pt) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
    if (dist(A, B) < 2 || dist(A, C) < 2 || dist(B, C) < 2) return null;
    const d1: Pt = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
    const d2: Pt = [A[0] + B[0] - C[0], A[1] + B[1] - C[1]];
    const d3: Pt = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]];
    const ok = (d: Pt) => d[0] >= 0 && d[0] <= 10 && d[1] >= 0 && d[1] <= 8;
    if (![d1, d2, d3].every(ok)) return null;
    // kein rechter Winkel bei A, B oder C: sonst wäre eine der Lösungen ein Rechteck
    const dot = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1]);
    if (dot(A, B, C) === 0 || dot(B, A, C) === 0 || dot(C, A, B) === 0) return null;
    return { A, B, C, sols: [d1, d2, d3] };
  });
  const { A, B, C, sols } = found;
  const labelOf = (p: Pt) => `(${p[0]}|${p[1]})`;
  const walk = (from: Pt, to: Pt) => {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const parts = [dx !== 0 ? `${Math.abs(dx)} nach ${dx > 0 ? "rechts" : "links"}` : "", dy !== 0 ? `${Math.abs(dy)} nach ${dy > 0 ? "oben" : "unten"}` : ""].filter(Boolean);
    return parts.join(" und ");
  };
  const worked: WorkedLine[] = [
    wl("Drei Möglichkeiten", "Der vierte Punkt kann gegenüber von A, von B oder von C liegen. Jedes Mal entsteht ein anderes Parallelogramm."),
    wl("Gegenüber von B", `Von B nach A geht es ${walk(B, A)}. Von C aus geht man genauso. Dann liegt D bei ${labelOf(sols[0])}.`),
    wl("Gegenüber von C", `Von C nach A geht es ${walk(C, A)}. Von B aus geht man genauso. Dann liegt D bei ${labelOf(sols[1])}.`),
    wl("Gegenüber von A", `Von A nach B geht es ${walk(A, B)}. Von C aus geht man genauso. Dann liegt D bei ${labelOf(sols[2])}.`),
  ];
  const labelsBase = [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }];
  const parMsg = { message: "Mit diesem Punkt entsteht kein Parallelogramm.", why: "Bei einem Parallelogramm sind gegenüberliegende Seiten parallel und gleich lang. Mit diesem Punkt stimmt das nicht.", next: "Gehe von einer Seite aus denselben Weg bis zur gegenüberliegenden Seite. Wo landest du?", short: "Gegenüberliegende Seiten müssen parallel und gleich lang sein.", tag: "Seiten nicht parallel", row: 0, rule };
  const mistakesFor = (p: Pt) => [
    { at: [p[1], p[0]] as Pt, message: "x und y sind vertauscht.", why: "Du hast die beiden Koordinaten vertauscht. Die erste Zahl geht nach rechts, die zweite nach oben.", next: "Lies bei den Nachbarpunkten ab, wie weit es nach rechts und wie weit es nach oben geht.", short: "x und y sind vertauscht.", tag: "vertauscht", row: 1, rule },
    { at: [A[0], C[1]] as Pt, ...parMsg }, { at: [C[0], A[1]] as Pt, ...parMsg }, { at: [B[0], A[1]] as Pt, ...parMsg }, { at: [A[0], B[1]] as Pt, ...parMsg },
  ].filter((m, i, all) => m.at[0] >= 0 && m.at[1] >= 0 && m.at[0] <= 10 && m.at[1] <= 8 && !sols.some((q) => eq(q, m.at)) && ![A, B, C].some((q) => eq(q, m.at)) && all.findIndex((o) => eq(o.at, m.at)) === i);
  if (level === 2) {
    const [d1, d2, d3] = shuffle(rng, sols);
    const placeGap = { gap: "gridpoint" as const, label: "D", answer: d1, accept: [d2, d3], mistakes: mistakesFor(d1) };
    const oppOf = (d: Pt) => (eq(d, sols[0]) ? 1 : eq(d, sols[1]) ? 2 : 0);
    const askD = pick(rng, sols);
    const oppRight = ["A", "B", "C"][oppOf(askD)];
    const oppChoice: Content = {
      t: "choice", options: ["A", "B", "C"], answer: [oppOf(askD)],
      mistakes: ["A", "B", "C"].flatMap((nm, i) => (i === oppOf(askD) ? [] : [{ option: i, message: `${nm} liegt nicht gegenüber.`, why: `Wenn D bei ${labelOf(askD)} liegt, ist der Weg von D zur Nachbarecke derselbe wie bei einem anderen Eckenpaar. ${nm} liegt nicht gegenüber von D.`, next: `Gehe von ${nm} den Weg zu den beiden anderen Punkten und prüfe, ob D in der Mitte des Parallelogramms gegenüberliegt.`, short: `${nm} liegt nicht gegenüber von D.`, row: 1, tag: "falsche Ecke", rule }])),
    };
    return {
      intro: [text("Die Punkte A, B und C sind drei Ecken eines Parallelogramms. Der vierte Eckpunkt D fehlt. Es gibt mehrere richtige Punkte.")],
      steps: [
        stp("Setze einen Punkt D so, dass ein Parallelogramm entsteht.",
          [{ t: "coord", xMax: 10, yMax: 8, points: labelsBase, place: [placeGap] }],
          "Ein Parallelogramm hat zwei Paare gleich langer, paralleler Seiten. Welche Ecke von A, B, C liegt dem Punkt D gegenüber?",
          "Suche dir eine der drei Ecken aus, die D gegenüberliegen soll. Gehe von den beiden anderen Punkten denselben Weg wie zwischen den anderen Ecken.",
          `Zum Beispiel D${labelOf(sols[0])}; es gibt drei Möglichkeiten.`, worked.slice(0, 2)),
        stp(`Ein anderes Kind setzt D bei ${labelOf(askD)}. Welcher der Punkte A, B, C liegt dann gegenüber von D?`, [oppChoice],
          "In einem Parallelogramm liegen sich Ecken gegenüber. Welche Ecke gehört zu D?",
          "Gehe von D aus zu den beiden Nachbarecken. Die dritte Ecke liegt dem Punkt D gegenüber.",
          `Gegenüber von D liegt ${oppRight}.`, worked),
      ],
    };
  }
  // Stufe 3: alle drei Lagen
  const gaps = ["D₁", "D₂", "D₃"].map((label, i) => ({
    gap: "gridpoint" as const, label, answer: sols[i], accept: sols.filter((_, j) => j !== i),
    distinctFrom: [0, 1, 2].filter((j) => j !== i),
    mistakes: mistakesFor(sols[i]),
  }));
  return {
    intro: [text("Die Punkte A, B und C sind drei Ecken eines Parallelogramms. Der vierte Eckpunkt D fehlt, und es gibt mehr als eine Lage dafür.")],
    steps: [stp("Setze drei verschiedene Punkte D₁, D₂ und D₃, bei denen jeweils ein Parallelogramm entsteht.",
      [{ t: "coord", xMax: 10, yMax: 8, points: labelsBase, place: gaps }],
      "Der Punkt D kann gegenüber von A, von B oder von C liegen. Wähle eine Ecke. Gehe von den beiden anderen Punkten denselben Weg.",
      "Nimm als Beispiel an, D liegt gegenüber von B. Wie kommst du von B nach A? Welcher Weg führt von C nach D?",
      `Die drei Punkte sind ${sols.map(labelOf).join(", ")}.`, worked)],
  };
}

// ===========================================================================
// knobel-geo-viereck-steckbrief: Wer bin ich?

type VType = "Quadrat" | "Rechteck" | "Raute" | "Parallelogramm" | "Trapez" | "Drachenviereck";
const ARTICLE: Record<VType, string> = { Quadrat: "Ein Quadrat", Rechteck: "Ein Rechteck", Raute: "Eine Raute", Parallelogramm: "Ein Parallelogramm", Trapez: "Ein Trapez", Drachenviereck: "Ein Drachenviereck" };
type PropKey = "parallel" | "rechte" | "gleich" | "diagSenkrecht" | "diagGleich";
type Val = number | boolean | undefined;
/** Eigenschaften der Vierecke in der genauesten Form (Raute ohne Quadrat und so weiter); undefined = nicht festgelegt */
const TABLE: Record<VType, Record<PropKey, Val>> = {
  Quadrat: { parallel: 2, rechte: 4, gleich: true, diagSenkrecht: true, diagGleich: true },
  Rechteck: { parallel: 2, rechte: 4, gleich: false, diagSenkrecht: false, diagGleich: true },
  Raute: { parallel: 2, rechte: 0, gleich: true, diagSenkrecht: true, diagGleich: false },
  Parallelogramm: { parallel: 2, rechte: 0, gleich: false, diagSenkrecht: false, diagGleich: false },
  Trapez: { parallel: 1, rechte: undefined, gleich: false, diagSenkrecht: undefined, diagGleich: undefined },
  Drachenviereck: { parallel: 0, rechte: undefined, gleich: false, diagSenkrecht: true, diagGleich: undefined },
};
interface ClueDef { key: PropKey; value: Val; text: string }
const CLUES: ClueDef[] = [
  { key: "parallel", value: 2, text: "Ich habe zwei Paare paralleler Seiten." },
  { key: "parallel", value: 1, text: "Ich habe genau ein Paar paralleler Seiten." },
  { key: "parallel", value: 0, text: "Ich habe keine parallelen Seiten." },
  { key: "rechte", value: 4, text: "Ich habe vier rechte Winkel." },
  { key: "rechte", value: 0, text: "Ich habe keinen rechten Winkel." },
  { key: "gleich", value: true, text: "Alle meine Seiten sind gleich lang." },
  { key: "gleich", value: false, text: "Meine Seiten sind nicht alle gleich lang." },
  { key: "diagSenkrecht", value: true, text: "Meine Diagonalen stehen senkrecht aufeinander." },
  { key: "diagSenkrecht", value: false, text: "Meine Diagonalen stehen nicht senkrecht aufeinander." },
  { key: "diagGleich", value: true, text: "Meine Diagonalen sind gleich lang." },
  { key: "diagGleich", value: false, text: "Meine Diagonalen sind nicht gleich lang." },
];
const fact = (type: VType, c: ClueDef): string => {
  const WHO: Record<VType, string> = { Quadrat: "Ein Quadrat", Rechteck: "Ein Rechteck, das kein Quadrat ist,", Raute: "Eine Raute, die kein Quadrat ist,", Parallelogramm: "Ein Parallelogramm, das weder Rechteck noch Raute ist,", Trapez: "Ein Trapez", Drachenviereck: "Ein Drachenviereck, das keine Raute ist," };
  const who = WHO[type];
  const v = TABLE[type][c.key];
  switch (c.key) {
    case "parallel": return `${who} hat ${v === 2 ? "zwei Paare paralleler Seiten" : v === 1 ? "nur ein Paar paralleler Seiten" : "keine parallelen Seiten"}.`;
    case "rechte": return `${who} hat ${v === 4 ? "vier rechte Winkel" : "keinen rechten Winkel"}.`;
    case "gleich": return v ? `${who} hat vier gleich lange Seiten.` : `${who} hat nicht vier gleich lange Seiten.`;
    case "diagSenkrecht": return v ? `${who} hat senkrechte Diagonalen.` : `${who} hat Diagonalen, die nicht senkrecht aufeinander stehen.`;
    default: return v ? `${who} hat gleich lange Diagonalen.` : `${who} hat Diagonalen, die nicht gleich lang sind.`;
  }
};
const truthOf = (type: VType, c: ClueDef) => TABLE[type][c.key] === c.value;
const rules = (type: VType, c: ClueDef) => TABLE[type][c.key] !== undefined && TABLE[type][c.key] !== c.value;

void ARTICLE;
/** Eigenschaften, die jedes Viereck der genannten Arten hat (Sonderformen zählen mit) */
interface AlwaysProp { text: string; types: VType[] }
const ALWAYS_PROPS: AlwaysProp[] = [
  { text: "zwei Paare paralleler Seiten", types: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] },
  { text: "vier rechte Winkel", types: ["Quadrat", "Rechteck"] },
  { text: "vier gleich lange Seiten", types: ["Quadrat", "Raute"] },
  { text: "Diagonalen, die senkrecht aufeinander stehen", types: ["Quadrat", "Raute", "Drachenviereck"] },
  { text: "gleich lange Diagonalen", types: ["Quadrat", "Rechteck"] },
];
const EVERY: Record<VType, string> = { Quadrat: "jedes Quadrat", Rechteck: "jedes Rechteck", Raute: "jede Raute", Parallelogramm: "jedes Parallelogramm", Trapez: "jedes Trapez", Drachenviereck: "jedes Drachenviereck" };
const capEvery = (t: VType) => EVERY[t][0].toUpperCase() + EVERY[t].slice(1);
function steckbrief(level: Level, rng: Rng): Draft {
  const pool: VType[] = level === 1 ? ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] : ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez", "Drachenviereck"];
  const wrongFb = (o: string, clues: ClueDef[]) => {
    const type = o as VType;
    const c = clues.find((cl) => rules(type, cl)) as ClueDef;
    return { message: "Das passt nicht zu allen Aussagen.", why: `${fact(type, c)} Im Steckbrief steht etwas anderes.`, next: "Prüfe jede Aussage des Steckbriefs der Reihe nach an deiner Wahl.", short: `${fact(type, c)}`, row: 0, tag: "Aussage verletzt", rule: "Alle Aussagen müssen gleichzeitig stimmen." };
  };
  const riddle = (used: Set<VType>) => retry(() => {
    const target = pick(rng, pool.filter((t) => !used.has(t)));
    const options = shuffle(rng, [target, ...sample(rng, pool.filter((t) => t !== target), 3)]);
    const others = options.filter((o) => o !== target);
    const trueClues = CLUES.filter((c) => truthOf(target, c) && (level > 1 || (c.key !== "diagSenkrecht" && c.key !== "diagGleich")));
    const k = level === 1 ? 2 : level === 2 ? 3 : pick(rng, [3, 4]);
    const clues = sample(rng, trueClues, k);
    if (!others.every((o) => clues.some((c) => rules(o, c)))) return null;
    // jede Aussage ist nötig: ohne sie bliebe ein weiteres Viereck übrig
    for (let i = 0; i < clues.length; i++) {
      const rest = clues.filter((_, j) => j !== i);
      if (others.every((o) => rest.some((c) => rules(o, c)))) return null;
    }
    return { target, options, clues };
  });
  const used = new Set<VType>();
  const makeStep = () => {
    const r = riddle(used);
    used.add(r.target);
    const { target, options, clues } = r;
    const choice = choiceK(rng, target, options.filter((o) => o !== target).map((o) => ({ text: o, fb: wrongFb(o, clues) })));
    return stp(`Wer bin ich? ${clues.map((c) => c.text).join(" ")}`,
      [choice],
      `Streiche zuerst alle Vierecke, die eine Aussage des Steckbriefs verletzen. Beginne mit: „${clues[0].text}“`,
      `Prüfe die letzte Aussage an jedem Viereck der Auswahl.`,
      `${target}.`,
      [wl("Vierecke streichen", "Eine Aussage nach der anderen schließt Vierecke aus.", ...options.filter((o) => o !== target).map((o) => fact(o as VType, clues.find((cl) => rules(o as VType, cl)) as ClueDef))),
        wl("Übrig bleibt", `Alle Aussagen passen zu dem Viereck: ${target}.`)]);
  };
  const steps = [makeStep()];
  if (level < 3) steps.push(makeStep());
  else {
    // Stufe 3, zweiter Schritt: Welche Vierecke haben beide Eigenschaften immer? Hier zählen die Sonderformen mit
    // (ein Quadrat ist auch ein Rechteck und eine Raute), darum nur Eigenschaften ohne „nicht“.
    const multi = retry(() => {
      const props = sample(rng, ALWAYS_PROPS, 2);
      const options = shuffle(rng, pool).slice(0, 5);
      const right = options.filter((t) => props.every((p) => p.types.includes(t)));
      return right.length >= 2 ? { props, options, right } : null;
    });
    const { props, options, right } = multi;
    const notAlways = (o: VType) => {
      const p = props.find((x) => !x.types.includes(o)) as AlwaysProp;
      return `Nicht ${EVERY[o]} hat ${p.text}.`;
    };
    const rule2 = "Ein Viereck passt nur, wenn jedes Viereck dieser Art beide Eigenschaften hat.";
    const choiceMulti: Content = {
      t: "choice", options, answer: options.flatMap((o, i) => (right.includes(o) ? [i] : [])), multiple: true,
      mistakes: options.map((o, i) => ({ option: i, ...(right.includes(o)
        ? { message: "Prüfe jedes Viereck noch einmal einzeln.", why: "Ein passendes Viereck fehlt. Denke an die Sonderformen.", next: "Zeichne von jeder Art ein Beispiel und prüfe, ob es immer so sein muss.", short: "Ein passendes Viereck fehlt noch.", row: 0, tag: "Viereck übersehen", rule: rule2 }
        : { message: "Nicht jedes Viereck dieser Art hat beide Eigenschaften.", why: notAlways(o), next: "Zeichne ein möglichst schiefes Beispiel dieser Art. Hat es beide Eigenschaften?", short: notAlways(o), row: 0, tag: "nicht immer", rule: rule2 }) })),
    };
    steps.push(stp(`Welche Vierecke haben immer beide Eigenschaften? Eigenschaft 1: ${props[0].text}. Eigenschaft 2: ${props[1].text}. „Immer“ heißt: Jedes Viereck dieser Art hat sie.`,
      [choiceMulti],
      "Prüfe jedes Viereck einzeln: Muss es beide Eigenschaften haben, egal wie du es zeichnest?",
      "Zeichne von jeder Art ein möglichst schiefes Beispiel. Streiche die Arten, bei denen eine Eigenschaft fehlt.",
      `Es passen: ${right.join(", ")}.`,
      [wl("Eigenschaften prüfen", "Prüfe bei jeder Art, ob sie beide Eigenschaften immer hat.", ...options.map((o) => (right.includes(o) ? `${capEvery(o)} hat beide Eigenschaften.` : notAlways(o)))), wl("Passende", `Beide Eigenschaften haben immer: ${right.join(", ")}.`)]));
  }
  return { intro: [text("Vierecke beschreiben sich selbst. Gesucht ist das Viereck, das am genauesten passt.")], steps };
}

export const knobelK5Kap3Blocks: BlockDef[] = [
  block("knobel-geo-rechtecke", ALL, rechtecke),
  block("knobel-geo-wuerfelnetze", ALL, wuerfelnetze),
  block("knobel-geo-vierter-punkt", ALL, vierterPunkt),
  block("knobel-geo-viereck-steckbrief", ALL, steckbrief),
];

function coin(rng: Rng) { return rng() < 0.5; }
