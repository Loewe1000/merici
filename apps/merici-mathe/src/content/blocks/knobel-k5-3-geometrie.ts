// Klasse 5 · Kapitel 3 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Grundbegriffen der Geometrie.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Wie viele Rechtecke? Würfelnetze finden, der vierte Eckpunkt, Vierecks-Steckbriefe.
// Die App prüft alles selbst: feste Zahlen, Mehrfachauswahl mit Grafik-Kärtchen (Netze werden im Generator gefaltet geprüft),
// Punkte setzen mit allen richtigen Lagen (accept, im Generator ausgerechnet). Vorne steht oft eine Vermutung ohne Wertung.

import type { BlockDef, Content, Level, Pt, Rng, WorkedLine } from "../types";
import { ALL, block, choiceK, type Cell, type Draft, fmt, figureOne, mk, ng, pick, randInt, retry, sample, shuffle, stp, text, vermutung, wl } from "./util-knobel5";

// ===========================================================================
// knobel-geo-rechtecke: Wie viele Rechtecke?

/** Anzahl aller Rechtecke in einem Streifen aus n Kästchen: 1 + 2 + … + n */
const tri = (n: number) => (n * (n + 1)) / 2;
/** Anzahl aller Quadrate in einem Gitter aus a mal b Kästchen */
const squaresIn = (a: number, b: number) => Array.from({ length: Math.min(a, b) }, (_, k) => (a - k) * (b - k)).reduce((x, y) => x + y, 0);

const stripPic = (cols: number, rows: number): Content => ({
  t: "grid", cols, rows, filled: Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)] as Pt),
  polygons: [{ points: [[0, 0], [cols, 0], [cols, rows], [0, rows]] }],
});

const guessRects = (values: number[], total: number, pic: Content) => {
  const options = [...new Set(values)].sort((a, b) => a - b);
  return vermutung("Wie viele Rechtecke siehst du in diesem Bild? Schätze.", options.map(fmt), options.indexOf(total), [pic]);
};

function rechtecke(level: Level, rng: Rng): Draft {
  const rule = "Auch Rechtecke aus mehreren Kästchen zählen, sogar das ganze Bild.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const countStrip = (n: number, row = 0) => ng(tri(n), { mistakes: [
    mi(n, "Das sind nur die einzelnen Kästchen.", "Auch Rechtecke aus mehreren Kästchen zählen.", "Suche Rechtecke aus 2 Kästchen, dann aus 3.", "Auch große Rechtecke zählen.", "nur kleine gezählt", row),
    mi(tri(n) - 1, "Ein Rechteck fehlt noch.", "Du hast eins vergessen, vielleicht das ganze Bild.", "Ist der ganze Streifen mitgezählt?", "Der ganze Streifen zählt auch.", "ganzes vergessen", row),
    mi(2 ** n - 1, "Das sind zu viele.", "Ein Rechteck hat keine Lücken.", "Zähle nur Kästchen, die nebeneinander liegen.", "Keine Lücken erlaubt.", "zu viele", row),
  ] });
  if (level === 1) {
    const n = pick(rng, [4, 5, 6]);
    const nBig = randInt(rng, 8, 18);
    const widths = Array.from({ length: n }, (_, i) => i + 1);
    const perWidth = (w: number) => ng(n - w + 1, { width: 3, mistakes: [
      mi(Math.floor(n / w), "Rechtecke dürfen sich überlappen.", "Du hast nur Rechtecke ohne Überlappung gezählt.", "Schiebe das Rechteck Kästchen für Kästchen weiter.", "Rechtecke dürfen überlappen.", "ohne Überlappung", 0),
    ] });
    const sort = stp("Sammle die Rechtecke nach ihrer Breite. Schiebe jede Breite durch den Streifen.",
      [stripPic(n, 1), { t: "table", head: [["Breite in Kästchen"], ["So viele Rechtecke"]], rows: widths.map((w) => [[fmt(w)], [perWidth(w)]]) }, text("Zusammen sind es ", countStrip(n, 1), " Rechtecke.")],
      "Wo kann ein Rechteck mit 2 Kästchen anfangen?", "Schiebe es Kästchen für Kästchen nach rechts.",
      `${widths.map((w) => n - w + 1).join(" + ")} = ${fmt(tri(n))}`,
      [wl("Nach Breite sortieren", "Ein Rechteck einer Breite kann an mehreren Stellen beginnen.", ...widths.map((w) => `Breite ${w}: ${n - w + 1} Stück`)), wl("Zusammen", "Addiere alle Anzahlen.", `${widths.map((w) => n - w + 1).join(" + ")} = ${fmt(tri(n))}`)]);
    const big = stp(`Und jetzt ${fmt(nBig)} Kästchen? Finde den Trick, ohne alle einzeln zu zeichnen.`,
      [stripPic(nBig, 1), text("Es gibt ", countStrip(nBig, 1), " Rechtecke.")],
      "Schau dir deine Anzahlen von eben an. Siehst du ein Muster?", "Die Anzahlen zählen rückwärts bis 1.",
      `Es gibt ${fmt(tri(nBig))} Rechtecke.`,
      [wl("Muster", `Breite 1 gibt es ${fmt(nBig)}-mal, Breite 2 einmal weniger, und so weiter.`), wl("Addieren", "Alle Zahlen von 1 an zusammenzählen.", `${Array.from({ length: nBig }, (_, i) => i + 1).join(" + ")} = ${fmt(tri(nBig))}`)]);
    return { intro: [text("Ein Rechteck kann aus einem oder mehreren Kästchen bestehen.")], steps: [guessRects([n, n + 1, 2 * n, tri(n)], tri(n), stripPic(n, 1)), sort, big] };
  }
  const [a, b] = level === 2
    ? retry(() => { const x = randInt(rng, 2, 6), y = randInt(rng, 3, 9); return x !== y && x * y <= 36 ? [x, y] as [number, number] : null; })
    : retry(() => { const x = randInt(rng, 3, 6), y = randInt(rng, 3, 9); return x !== y && x * y <= 54 ? [x, y] as [number, number] : null; });
  const total = tri(a) * tri(b);
  const pic = stripPic(b, a);
  const squares = squaresIn(a, b);
  const gridMist = [
    mi(a * b, "Das sind nur die einzelnen Kästchen.", "Es gibt auch viele größere Rechtecke.", "Zähle erst die Rechtecke in nur einer Reihe.", "Auch große Rechtecke zählen.", "nur kleine gezählt", 1),
    mi(a * tri(b), "Das sind nur Rechtecke mit Höhe 1.", "Rechtecke dürfen auch zwei oder mehr Reihen hoch sein.", "Welche Höhen kann ein Rechteck haben?", "Auch höhere Rechtecke zählen.", "nur eine Höhe", 1),
    mi(tri(a) + tri(b), "Jede Breite passt zu jeder Höhe.", "Darum zählst du nicht einfach zusammen.", "Lege eine Tabelle aus Breiten und Höhen an.", "Alle Kombinationen zählen.", "addiert", 1),
  ];
  const totalGap = ng(total, { mistakes: gridMist });
  const guess = guessRects([a * b, 2 * a * b, total, 2 * total], total, pic);
  const gridWorked = [wl("Breite wählen", "So viele Möglichkeiten hat die Breite wie in einer Reihe.", `${Array.from({ length: b }, (_, i) => b - i).join(" + ")} = ${fmt(tri(b))}`), wl("Höhe wählen", "Die Höhe zählst du genauso, aber in einer Spalte.", `${Array.from({ length: a }, (_, i) => a - i).join(" + ")} = ${fmt(tri(a))}`), wl("Kombinieren", "Jede Breite passt zu jeder Höhe.", `${fmt(tri(b))} · ${fmt(tri(a))} = ${fmt(total)}`)];
  const whole = (instruction: string, hint: string) => stp(instruction, [pic, text("Im Gitter gibt es ", totalGap, " Rechtecke.")], hint, "Wähle erst die Breite, dann die Höhe. Wie viele Wahlen gibt es jeweils?", `${fmt(tri(b))} · ${fmt(tri(a))} = ${fmt(total)}`, gridWorked);
  if (level === 2) {
    const row = stp(`Fang klein an: Nur eine Reihe mit ${fmt(b)} Kästchen. Wie viele Rechtecke sind darin?`,
      [stripPic(b, 1), text("In einer Reihe gibt es ", countStrip(b), " Rechtecke.")],
      "Sortiere nach der Breite.", "Wie oft passt Breite 2 in die Reihe?",
      `In einer Reihe gibt es ${fmt(tri(b))} Rechtecke.`,
      [wl("Nach Breite", "Zähle jede Breite einzeln."), wl("Zusammen", "Addiere alle Anzahlen.", `${Array.from({ length: b }, (_, i) => b - i).join(" + ")} = ${fmt(tri(b))}`)]);
    return { intro: [text(`Ein Gitter hat ${fmt(a)} Reihen mit je ${fmt(b)} Kästchen.`)], steps: [guess, row, whole("Jetzt das ganze Gitter. Wie viele Rechtecke sind es?", "Ein Rechteck hat eine Breite und eine Höhe.")] };
  }
  const sq = stp("Und wie viele davon sind Quadrate?", [pic, text("Quadrate: ", ng(squares, { mistakes: [
    mi(a * b, "Das sind nur die kleinsten Quadrate.", "Es gibt auch Quadrate aus 4 oder 9 Kästchen.", "Suche Quadrate mit der Seite 2, dann 3.", "Auch große Quadrate zählen.", "nur kleine gezählt", 0),
    mi(total, "Nicht jedes Rechteck ist ein Quadrat.", "Ein Quadrat ist gleich breit wie hoch.", "Zähle nur gleich breite und hohe Rechtecke.", "Breite gleich Höhe.", "alle Rechtecke", 0),
  ] }), ".")],
    "Ein Quadrat ist gleich breit wie hoch. Welche Seitenlängen gehen?", "Zähle für jede Seitenlänge, wo das Quadrat liegen kann.",
    `${Array.from({ length: Math.min(a, b) }, (_, k) => (a - k) * (b - k)).join(" + ")} = ${fmt(squares)}`,
    [wl("Nach Seitenlänge", "Zähle für jede Seitenlänge die möglichen Plätze.", ...Array.from({ length: Math.min(a, b) }, (_, k) => `${a - k} · ${b - k} = ${(a - k) * (b - k)}`)), wl("Zusammen", "Addiere.", `${Array.from({ length: Math.min(a, b) }, (_, k) => (a - k) * (b - k)).join(" + ")} = ${fmt(squares)}`)]);
  return { intro: [text(`Ein Gitter hat ${fmt(a)} Reihen mit je ${fmt(b)} Kästchen.`)], steps: [guess, whole("Zähle wirklich alle Rechtecke, auch die großen. Finde einen Trick.", "Probiere zuerst mit nur einer Reihe."), sq] };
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

/** Würfel über das Netz rollen: welche Würfelseite (0 bis 5, gegenüber liegen 0/1, 2/3, 4/5) landet auf welchem Kästchen? */
function rollSides(cells: readonly Cell[]): Map<string, number> {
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
  return seen;
}
/** ein Netz ist es genau dann, wenn jedes Kästchen auf eine andere Würfelseite trifft */
function isCubeNet(cells: readonly Cell[]): boolean {
  if (cells.length !== 6) return false;
  const seen = rollSides(cells);
  return seen.size === 6 && new Set(seen.values()).size === 6;
}

/** lange Reihen erkennt man sofort als falsch: in Stufe 1 und 2 nicht als Ablenker */
function longRow(cells: readonly Cell[]): boolean {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  return [[1, 0], [0, 1]].some(([dx, dy]) => cells.some(([x, y]) => [0, 1, 2, 3, 4].every((n) => has.has(`${x + n * dx},${y + n * dy}`))));
}

/** Das Muster in 3D, mit Schieber „Falten“ */
const foldPic = (cells: readonly Cell[], labels?: string[]): Content => ({
  t: "solid3d",
  parts: [{ shape: "net", faces: cells.map(([x, y], i) => ({ pts: [[x, -y - 1], [x + 1, -y - 1], [x + 1, -y], [x, -y]] as [number, number][], angle: Math.PI / 2, ...(labels ? { label: labels[i] } : {}) })) }],
});

/** Netz mit Nummern in den Kästchen */
const numberedNet = (cells: readonly Cell[]): Content => {
  const w = Math.max(...cells.map((c) => c[0])) + 1, h = Math.max(...cells.map((c) => c[1])) + 1;
  return {
    t: "figure", width: 2 * w + 2, height: 2 * h + 2,
    items: cells.flatMap(([x, y], i) => [
      { k: "polygon" as const, points: [[1 + 2 * x, 1 + 2 * y], [3 + 2 * x, 1 + 2 * y], [3 + 2 * x, 3 + 2 * y], [1 + 2 * x, 3 + 2 * y]] as Pt[], fill: true },
      { k: "text" as const, at: [2 + 2 * x, 2 + 2 * y] as Pt, text: String(i + 1) },
    ]),
  };
};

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
  const pool = level === 3 ? nearMisses() : non.map((h) => h.cells).filter((c) => !longRow(c));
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
  const firstNet = cards.find((c) => c.net) as { cells: Cell[] };
  const firstBad = cards.find((c) => !c.net);
  const worked: WorkedLine[] = [
    wl("Falten prüfen", "Ein Muster ist ein Netz, wenn jede Würfelseite genau einmal vorkommt."),
    wl("Ergebnis", "So sieht es für jedes Muster aus:", ...names.map((n, i) => (cards[i].net ? `Muster ${n} ist ein Würfelnetz.` : `Muster ${n} ist kein Netz. ${whyNotNet(cards[i].cells)}`))),
    { title: "Falte es selbst", text: "Schiebe den Regler. So schließt sich ein Netz zum Würfel.", show: [foldPic(firstNet.cells)] },
    ...(firstBad ? [{ title: "Und das hier?", text: "Hier liegen zwei Flächen aufeinander.", show: [foldPic(firstBad.cells)] }] : []),
  ];
  const steps: Draft["steps"] = [stp(level === 1 ? "Welches Muster ist ein Würfelnetz?" : "Welche Muster sind Würfelnetze?", [withCards],
    "Lege ein Kästchen als Boden. Klappe die Nachbarn hoch.",
    "Liegt irgendwo eine Seite doppelt?",
    answerNames.length === 1 ? `Das Würfelnetz ist ${answerNames[0]}.` : `Würfelnetze sind: ${answerNames.join(", ")}.`, worked)];
  if (level > 1) {
    const net = shuffle(rng, firstNet.cells.map((c) => [...c] as Cell));
    const sides = rollSides(net);
    const idOf = (c: Cell) => sides.get(`${c[0]},${c[1]}`) as number;
    const k = randInt(rng, 0, 5);
    const opp = net.findIndex((c) => idOf(c) === (idOf(net[k]) ^ 1));
    const neighbours = net.flatMap((c, i) => (Math.abs(c[0] - net[k][0]) + Math.abs(c[1] - net[k][1]) === 1 ? [i] : []));
    const gap = ng(opp + 1, { width: 2, mistakes: neighbours.map((i) => mk(i + 1, { message: "Nachbarn liegen nie gegenüber.", why: "Kästchen mit gemeinsamer Kante stoßen am Würfel an einer Kante zusammen.", next: "Suche ein Kästchen, das die Kante nicht berührt.", short: "Nachbarn liegen nie gegenüber.", tag: "Nachbar gewählt", row: 0, rule })) });
    steps.push(stp(`Falte dieses Netz in Gedanken. Welches Kästchen liegt gegenüber von Kästchen ${k + 1}?`, [numberedNet(net), text("Gegenüber liegt Kästchen ", gap, ".")],
      "Wähle ein Kästchen als Boden. Wo landen die Nachbarn?", "Gegenüberliegende Flächen berühren sich nie.",
      `Gegenüber von ${k + 1} liegt ${opp + 1}.`,
      [wl("Nachbarn streichen", `Die Nachbarn von ${k + 1} kommen nicht in Frage.`), { title: "Falten", text: `Falte das Netz. Gegenüber von ${k + 1} liegt ${opp + 1}.`, show: [foldPic(net, net.map((_, i) => String(i + 1)))] }]));
  }
  return {
    intro: [text(level === 1 ? "Von diesen Mustern aus Kästchen ist genau eines ein Würfelnetz. Man kann es zu einem Würfel falten." : "Manche dieser Muster kann man zu einem Würfel falten. Keine Seite liegt dann doppelt, keine fehlt.")],
    steps,
  };
}

// ===========================================================================
// knobel-geo-vierter-punkt: Der vierte Eckpunkt

const eq = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];
const labelOf = (p: Pt) => `(${p[0]}|${p[1]})`;
const walk = (from: Pt, to: Pt) => {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return [dx !== 0 ? `${Math.abs(dx)} nach ${dx > 0 ? "rechts" : "links"}` : "", dy !== 0 ? `${Math.abs(dy)} nach ${dy > 0 ? "oben" : "unten"}` : ""].filter(Boolean).join(" und ");
};

function vierterPunkt(level: Level, rng: Rng): Draft {
  const rule = "Gegenüberliegende Seiten sind parallel und gleich lang. Man geht dort denselben Weg.";
  const swapped = (p: Pt) => ({ at: [p[1], p[0]] as Pt, message: "x und y sind vertauscht.", why: "Die erste Zahl geht nach rechts, die zweite nach oben.", next: "Lies bei den Nachbarpunkten erst rechts, dann oben ab.", short: "x und y sind vertauscht.", tag: "vertauscht", row: 0, rule });
  if (level === 1) {
    // schiefes Quadrat auf beiden Seiten der Strecke AB
    const { A, B, up, down } = retry(() => {
      const u = pick(rng, [[2, 1], [3, 1], [2, -1], [3, -1], [3, 2], [3, -2], [2, 2], [2, -2]]);
      const v: Pt = [-u[1], u[0]];
      const A: Pt = [randInt(rng, 0, 9), randInt(rng, 0, 8)];
      const B: Pt = [A[0] + u[0], A[1] + u[1]];
      const up: Pt[] = [[B[0] + v[0], B[1] + v[1]], [A[0] + v[0], A[1] + v[1]]];
      const down: Pt[] = [[B[0] - v[0], B[1] - v[1]], [A[0] - v[0], A[1] - v[1]]];
      return [A, B, ...up, ...down].every((p) => p[0] >= 0 && p[0] <= 10 && p[1] >= 0 && p[1] <= 8) ? { A, B, up, down } : null;
    });
    const ends = [{ at: A, label: "A" }, { at: B, label: "B" }];
    const sq = (at: Pt, message: string, why: string, next: string, tag: string) => ({ at, message, why, next, short: message, tag, row: 0, rule: "Im Quadrat sind alle Seiten gleich lang und alle Winkel rechte Winkel." });
    const gapsFor = (sol: Pt[], other: Pt[], labels: string[], wrongSide: string) => sol.map((answer, i) => ({
      gap: "gridpoint" as const, label: labels[i], answer,
      mistakes: [
        swapped(answer),
        sq(other[i], wrongSide, "Auf der anderen Seite der Strecke AB liegt das andere Quadrat.", "Spiegle deine Richtung: Gehe auf die andere Seite von AB.", "falsche Seite"),
        sq(sol[1 - i], `${labels[i]} gehört neben ${i === 0 ? "B" : "A"}.`, "Die Ecken eines Vierecks werden der Reihe nach benannt.", "Laufe einmal um das Quadrat: A, B, dann die beiden neuen Ecken.", "Ecken vertauscht"),
      ].filter((m, j, all) => !eq(m.at, answer) && !eq(m.at, A) && !eq(m.at, B) && m.at[0] >= 0 && m.at[1] >= 0 && m.at[0] <= 10 && m.at[1] <= 8 && all.findIndex((o) => eq(o.at, m.at)) === j),
    }));
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const turned = `Von A nach B geht es ${walk(A, B)}. Für die Seite daneben dreht sich der Weg: ${Math.abs(dy)} und ${Math.abs(dx)} Kästchen tauschen ihre Rollen.`;
    return {
      intro: [text("A und B sind zwei Ecken eines Quadrats. Die Strecke AB liegt schief auf dem Gitter.")],
      steps: [
        stp("Setze C und D so, dass ein Quadrat ABCD entsteht. Es soll über der Strecke AB liegen.",
          [{ t: "coord", xMax: 10, yMax: 8, points: ends, lines: [{ points: [A, B] }], place: gapsFor(up, down, ["C", "D"], "Dieser Punkt liegt unter AB.") }],
          "Wie kommst du von A nach B? Die Seite BC ist genauso lang und steht senkrecht dazu.", "Vertausche die beiden Schritte des Weges. Eine Richtung dreht sich um.",
          `C${labelOf(up[0])} und D${labelOf(up[1])}`,
          [wl("Weg ablesen", turned), wl("Ecken setzen", `Von B aus kommst du zu C${labelOf(up[0])}, von A aus zu D${labelOf(up[1])}.`)]),
        stp("Es gibt noch ein zweites Quadrat mit der Seite AB. Setze seine beiden Ecken E und F. E liegt neben B.",
          [{ t: "coord", xMax: 10, yMax: 8, points: [...ends, { at: up[0], label: "C" }, { at: up[1], label: "D" }], polygons: [{ points: [A, B, up[0], up[1]], fill: false }], place: gapsFor(down, up, ["E", "F"], "Dort liegt schon das erste Quadrat.") }],
          "Wo ist noch Platz für ein Quadrat an der Strecke AB?", "Gehe von B genau entgegengesetzt wie zu C.",
          `E${labelOf(down[0])} und F${labelOf(down[1])}`,
          [wl("Andere Seite", `Von B nach C ging es ${walk(B, up[0])}. Zu E geht es genau umgekehrt: ${walk(B, down[0])}.`), wl("Ecken", `E${labelOf(down[0])} und F${labelOf(down[1])}`)]),
      ],
    };
  }
  const found = retry(() => {
    const P = (): Pt => [randInt(rng, 1, 9), randInt(rng, 1, 7)];
    const A = P(), B = P(), C = P();
    if ((B[0] - A[0]) * (C[1] - A[1]) === (B[1] - A[1]) * (C[0] - A[0])) return null;
    const dist = (p: Pt, q: Pt) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
    if (dist(A, B) < 2 || dist(A, C) < 2 || dist(B, C) < 2) return null;
    const d1: Pt = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
    const d2: Pt = [A[0] + B[0] - C[0], A[1] + B[1] - C[1]];
    const d3: Pt = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]];
    if (![d1, d2, d3].every((d) => d[0] >= 0 && d[0] <= 10 && d[1] >= 0 && d[1] <= 8)) return null;
    // kein rechter Winkel: sonst wäre eine der Lösungen ein Rechteck
    const dot = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1]);
    if (dot(A, B, C) === 0 || dot(B, A, C) === 0 || dot(C, A, B) === 0) return null;
    return { A, B, C, sols: [d1, d2, d3] };
  });
  const { A, B, C, sols } = found;
  const worked: WorkedLine[] = [
    wl("Drei Möglichkeiten", "D kann gegenüber von A, von B oder von C liegen."),
    wl("Gegenüber von B", `Von B nach A geht es ${walk(B, A)}. Von C aus genauso: D${labelOf(sols[0])}.`),
    wl("Gegenüber von C", `Von C nach A geht es ${walk(C, A)}. Von B aus genauso: D${labelOf(sols[1])}.`),
    wl("Gegenüber von A", `Von A nach B geht es ${walk(A, B)}. Von C aus genauso: D${labelOf(sols[2])}.`),
  ];
  const points = [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }];
  const parMsg = { message: "So entsteht kein Parallelogramm.", why: "Die gegenüberliegenden Seiten sind nicht parallel und gleich lang.", next: "Gehe von einer Ecke denselben Weg wie auf der Gegenseite.", short: "Gegenseiten parallel und gleich lang.", tag: "Seiten nicht parallel", row: 0, rule };
  const mistakesFor = (p: Pt) => [swapped(p), { at: [A[0], C[1]] as Pt, ...parMsg }, { at: [C[0], A[1]] as Pt, ...parMsg }, { at: [B[0], A[1]] as Pt, ...parMsg }, { at: [A[0], B[1]] as Pt, ...parMsg }]
    .filter((m, i, all) => m.at[0] >= 0 && m.at[1] >= 0 && m.at[0] <= 10 && m.at[1] <= 8 && !sols.some((q) => eq(q, m.at)) && ![A, B, C].some((q) => eq(q, m.at)) && all.findIndex((o) => eq(o.at, m.at)) === i);
  const guess = vermutung("A, B und C sind Ecken eines Parallelogramms. Wie viele Stellen gibt es für die vierte Ecke?", ["genau eine", "zwei", "drei", "unendlich viele"], 2,
    [{ t: "coord", xMax: 10, yMax: 8, points }]);
  const gaps = ["D₁", "D₂", "D₃"].map((label, i) => ({
    gap: "gridpoint" as const, label, answer: sols[i], accept: sols.filter((_, j) => j !== i),
    distinctFrom: [0, 1, 2].filter((j) => j !== i),
    mistakes: mistakesFor(sols[i]),
  }));
  const set = stp(level === 2 ? "D kann gegenüber von A, von B oder von C liegen. Setze alle drei Stellen." : "Finde alle Stellen für die vierte Ecke.",
    [{ t: "coord", xMax: 10, yMax: 8, points, place: gaps }],
    "Welche Ecke soll D gegenüberliegen? A, B oder C?",
    "Wähle eine andere Ecke als Gegenüber. Übertrage den Weg.",
    `Die Punkte sind ${sols.map(labelOf).join(", ")}.`, worked);
  if (level === 2) return { intro: [text("Es kommt darauf an, welche Ecke der vierten gegenüberliegt.")], steps: [guess, set] };
  const bigPic: Content = { t: "coord", xMax: 10, yMax: 8, points: [...points, ...sols.map((p, i) => ({ at: p, label: ["D₁", "D₂", "D₃"][i] }))], polygons: [{ points: sols, fill: false }, { points: [A, B, C] }] };
  const big = stp("Verbinde deine drei Punkte zu einem großen Dreieck. Wie oft passt das Dreieck ABC hinein?",
    [bigPic, text("Es passt ", ng(4, { width: 2, mistakes: [
      mk(3, { message: "Zähle auch die Mitte.", why: "Zwischen den äußeren Dreiecken liegt noch eines.", next: "Schau dir das Dreieck ABC selbst an.", short: "Auch ABC selbst zählt.", tag: "Mitte vergessen", row: 0, rule }),
    ] }), "-mal hinein.")],
    "Zerlege das große Dreieck mit den Strecken AB, BC und CA.", "Wie sehen die kleinen Dreiecke aus, verglichen mit ABC?",
    "Es passt 4-mal hinein.",
    [wl("Zerlegen", "Die Seiten von ABC teilen das große Dreieck in kleine Dreiecke."), wl("Zählen", "Drei Dreiecke an den Ecken und ABC in der Mitte. Alle sind gleich groß.", "3 + 1 = 4")]);
  return { intro: [text("Es kommt darauf an, welche Ecke der vierten gegenüberliegt.")], steps: [guess, set, big] };
}

// ===========================================================================
// knobel-geo-viereck-steckbrief: Viereck-Detektiv

type VType = "Quadrat" | "Rechteck" | "Raute" | "Parallelogramm" | "Trapez" | "Drachenviereck";
const TYPES: VType[] = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez", "Drachenviereck"];
/** je ein möglichst allgemeines Bild (Gitterpunkte, y nach unten) */
const SHAPE: Record<VType, Pt[]> = {
  Quadrat: [[2, 1], [6, 1], [6, 5], [2, 5]],
  Rechteck: [[1, 2], [7, 2], [7, 5], [1, 5]],
  Raute: [[4, 0], [6, 3], [4, 6], [2, 3]],
  Parallelogramm: [[3, 1], [8, 1], [6, 5], [1, 5]],
  Trapez: [[1, 5], [7, 5], [5, 1], [2, 1]],
  Drachenviereck: [[4, 0], [6, 2], [4, 6], [2, 2]],
};
const card = (t: VType): Content => ({ t: "grid", cols: 8, rows: 6, polygons: [{ points: SHAPE[t] }] });
const EVERY: Record<VType, string> = { Quadrat: "jedes Quadrat", Rechteck: "jedes Rechteck", Raute: "jede Raute", Parallelogramm: "jedes Parallelogramm", Trapez: "jedes Trapez", Drachenviereck: "jedes Drachenviereck" };
/** Eigenschaften, die jedes Viereck der genannten Arten hat (Sonderformen zählen mit) */
const PROPS: { text: string; types: VType[] }[] = [
  { text: "zwei Paare paralleler Seiten", types: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] },
  { text: "mindestens ein Paar paralleler Seiten", types: ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Trapez"] },
  { text: "vier rechte Winkel", types: ["Quadrat", "Rechteck"] },
  { text: "vier gleich lange Seiten", types: ["Quadrat", "Raute"] },
  { text: "senkrechte Diagonalen", types: ["Quadrat", "Raute", "Drachenviereck"] },
  { text: "gleich lange Diagonalen", types: ["Quadrat", "Rechteck"] },
  { text: "Diagonalen, die sich in der Mitte treffen", types: ["Quadrat", "Rechteck", "Raute", "Parallelogramm"] },
  { text: "mindestens eine Symmetrieachse", types: ["Quadrat", "Rechteck", "Raute", "Drachenviereck"] },
  { text: "mindestens zwei gleich lange Seiten", types: ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachenviereck"] },
];

function alwaysStep(rng: Rng, count: 1 | 2): Draft["steps"][number] {
  const { props, options, right } = retry(() => {
    const props = sample(rng, PROPS, count);
    // keine Eigenschaft darf die andere schon enthalten
    if (props.some((p) => props.some((q) => q !== p && p.types.every((t) => q.types.includes(t))))) return null;
    const options = shuffle(rng, TYPES).slice(0, 5);
    const right = options.filter((t) => props.every((p) => p.types.includes(t)));
    return right.length >= 2 && right.length < options.length ? { props, options, right } : null;
  });
  const notAlways = (o: VType) => `Nicht ${EVERY[o]} hat ${(props.find((x) => !x.types.includes(o)) as { text: string }).text}.`;
  const rule = "Ein Quadrat ist auch ein Rechteck und eine Raute. Sonderformen zählen mit.";
  const choice: Content = {
    t: "choice", options, answer: options.flatMap((o, i) => (right.includes(o) ? [i] : [])), multiple: true, cards: options.map(card),
    mistakes: options.map((o, i) => ({ option: i, ...(right.includes(o)
      ? { message: "Prüfe jedes Viereck noch einmal einzeln.", why: "Ein passendes Viereck fehlt. Denke an die Sonderformen.", next: "Zeichne von jeder Art ein Beispiel und prüfe, ob es immer so sein muss.", short: "Ein passendes Viereck fehlt noch.", row: 0, tag: "Viereck übersehen", rule: "Prüfe jede Art einzeln, auch die besonderen Formen." }
      : { message: "Nicht jedes dieser Art passt.", why: notAlways(o), next: "Zeichne ein möglichst schiefes Beispiel dieser Art.", short: notAlways(o), row: 0, tag: "nicht immer", rule }) })),
  };
  return stp(`Welche Vierecke haben immer ${props.map((p) => p.text).join(" und ")}?`, [choice],
    "Die Bilder zeigen nur ein Beispiel. Gilt es für alle dieser Art?", "Kann man die Figur schiefer zeichnen und sie verliert die Eigenschaft?",
    `Es passen: ${right.join(", ")}.`,
    [wl("Prüfen", "Prüfe jede Art. Muss sie die Eigenschaft immer haben?", ...options.map((o) => (right.includes(o) ? `${EVERY[o][0].toUpperCase()}${EVERY[o].slice(1)} hat das.` : notAlways(o)))), wl("Passende", `${right.join(", ")}`)]);
}

/** Schneiden sich zwei Strecken (auch Berühren)? */
function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
/** ABCD ein einfaches Viereck: keine drei Punkte auf einer Geraden, keine Überschneidung */
function simple(A: Pt, B: Pt, C: Pt, D: Pt): boolean {
  const col = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) === (q[1] - p[1]) * (r[0] - p[0]);
  if ([[A, B, C], [A, B, D], [A, C, D], [B, C, D]].some(([p, q, r]) => col(p, q, r))) return false;
  return !crosses(A, B, C, D) && !crosses(B, C, D, A);
}
const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const dotAt = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1]);

type Task4 = "drachen" | "diagGleich" | "diagBeides";
const BUILD: Record<Task4, { order: string; ok: (A: Pt, B: Pt, C: Pt, D: Pt) => boolean; forbid: (A: Pt, B: Pt, C: Pt, D: Pt) => boolean; forbidText: string; hint: string; hint2: string; why: string }> = {
  drachen: {
    order: "zwei Paare gleich langer Nachbarseiten hat, aber nicht vier gleiche Seiten",
    ok: (A, B, C, D) => ((d2(A, B) === d2(A, D) && d2(C, B) === d2(C, D)) || (d2(B, A) === d2(B, C) && d2(D, A) === d2(D, C))),
    forbid: (A, B, C, D) => d2(A, B) === d2(B, C) && d2(B, C) === d2(C, D) && d2(C, D) === d2(D, A),
    forbidText: "Das sind vier gleiche Seiten.", hint: "", hint2: "",
    why: "Ein Drachenviereck ist spiegelgleich an einer Diagonalen.",
  },
  diagGleich: {
    order: "gleich lange Diagonalen AC und BD hat, aber kein Rechteck ist",
    ok: (A, B, C, D) => d2(A, C) === d2(B, D),
    forbid: (A, B, C, D) => dotAt(A, B, D) === 0 && dotAt(B, A, C) === 0 && dotAt(C, B, D) === 0,
    forbidText: "Das ist ein Rechteck.", hint: "Wie lang ist AC? BD muss genauso lang sein.", hint2: "Gehe von B denselben Weg wie von A nach C, auch gedreht.",
    why: "Die Diagonale BD muss so lang wie AC sein.",
  },
  diagBeides: {
    order: "gleich lange und senkrechte Diagonalen AC und BD hat, aber kein Quadrat ist",
    ok: (A, B, C, D) => d2(A, C) === d2(B, D) && (C[0] - A[0]) * (D[0] - B[0]) + (C[1] - A[1]) * (D[1] - B[1]) === 0,
    forbid: (A, B, C, D) => dotAt(A, B, D) === 0 && dotAt(B, A, C) === 0 && d2(A, B) === d2(B, C),
    forbidText: "Das ist ein Quadrat.", hint: "Drehe die Strecke AC um eine Vierteldrehung.", hint2: "BD ist die gedrehte Strecke AC, ab B.",
    why: "BD muss so lang wie AC sein und senkrecht dazu stehen.",
  },
};

/** Tipps beim Drachenviereck je nachdem, ob AB und BC schon gleich lang sind */
function drachenHints(kind: Task4, equal: boolean, task: { hint: string; hint2: string }): [string, string] {
  if (kind !== "drachen") return [task.hint, task.hint2];
  return equal
    ? ["AB und BC sind gleich lang. Welche zwei Seiten fehlen noch?", "D soll von A und von C gleich weit weg sein."]
    : ["Welche neue Seite muss so lang wie AB sein?", "Spiegle die Ecke B an der Diagonale AC."];
}

function buildStep(rng: Rng, kind: Task4): Draft["steps"][number] {
  const task = BUILD[kind];
  const found = retry(() => {
    const P = (): Pt => [randInt(rng, 1, 8), randInt(rng, 1, 7)];
    const A = P(), B = P(), C = P();
    if (d2(A, C) < 9 || d2(A, B) < 4 || d2(B, C) < 4) return null;
    if (kind === "drachen" && d2(A, B) === d2(B, C) && rng() < 0.5) return null;
    const sols: Pt[] = [];
    const bad: Pt[] = [];
    for (let x = 0; x <= 9; x++) for (let y = 0; y <= 8; y++) {
      const D: Pt = [x, y];
      if (!simple(A, B, C, D) || !task.ok(A, B, C, D)) continue;
      (task.forbid(A, B, C, D) ? bad : sols).push(D);
    }
    return sols.length >= 1 && sols.length <= 9 ? { A, B, C, sols, bad } : null;
  });
  const { A, B, C, sols, bad } = found;
  const answer = pick(rng, sols);
  return stp(`Setze D so, dass das Viereck ABCD ${task.order}.`,
    [{ t: "coord", xMax: 9, yMax: 8, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }], lines: [{ points: [A, B, C] }], place: [{ gap: "gridpoint", label: "D", answer, accept: sols.filter((p) => p !== answer),
      mistakes: bad.map((at) => ({ at, message: task.forbidText, why: "Gesucht ist eine andere Form.", next: "Suche eine weitere Stelle für D.", short: task.forbidText, tag: "Sonderform", row: 0, rule: task.why })) }] }],
    ...drachenHints(kind, d2(A, B) === d2(B, C), task), `Zum Beispiel D${labelOf(answer)}.`,
    [wl("Bedingung", task.why), wl("Lösung", `Zum Beispiel passt D${labelOf(answer)}. Prüfe die Eigenschaft.`)]);
}

const IMPOSSIBLE = [
  { text: "Ich habe genau drei rechte Winkel.", why: "Drei rechte Winkel erzwingen den vierten. Die Winkel ergeben zusammen 360°." },
  { text: "Ich habe vier gleich lange Seiten, aber nur ein Paar paralleler Seiten.", why: "Vier gleiche Seiten ergeben immer eine Raute. Sie hat zwei Paare." },
  { text: "Ich habe vier rechte Winkel, aber verschieden lange Diagonalen.", why: "Vier rechte Winkel ergeben ein Rechteck. Dessen Diagonalen sind gleich lang." },
  { text: "Ich habe zwei Paare paralleler Seiten und genau einen rechten Winkel.", why: "Parallele Seiten übertragen den rechten Winkel auf alle Ecken." },
];
const POSSIBLE = [
  "Meine Diagonalen sind gleich lang und senkrecht, aber ich bin kein Quadrat.",
  "Ich habe genau zwei rechte Winkel.",
  "Ich habe vier gleich lange Seiten, aber keinen rechten Winkel.",
  "Meine Diagonalen sind senkrecht, aber keine Seiten sind parallel.",
  "Ich habe genau einen rechten Winkel.",
];

function impossibleStep(rng: Rng): Draft["steps"][number] {
  const bad = pick(rng, IMPOSSIBLE);
  const others = sample(rng, POSSIBLE, 3);
  const choice = choiceK(rng, bad.text, others.map((t) => ({ text: t, fb: { message: "So ein Viereck gibt es.", why: "Man kann es wirklich zeichnen. Probiere schiefe Formen.", next: "Skizziere das Viereck. Zeichne auch ungewöhnliche.", short: "Das gibt es wirklich.", row: 0, tag: "gibt es doch", rule: "Ein Viereck muss nicht zu einer bekannten Art gehören." } })));
  return stp("Vier Steckbriefe. Zu einem gibt es kein Viereck. Welcher ist es?", [choice],
    "Versuche jedes Viereck zu zeichnen.", "Denke auch an Vierecke, die keinen Namen haben.",
    bad.text, [wl("Zeichnen", "Drei Steckbriefe kannst du wirklich zeichnen."), wl("Unmöglich", bad.why)]);
}

function steckbrief(level: Level, rng: Rng): Draft {
  const steps = level === 1 ? [alwaysStep(rng, 1), buildStep(rng, "drachen")]
    : level === 2 ? [alwaysStep(rng, 2), buildStep(rng, "diagGleich")]
      : [impossibleStep(rng), buildStep(rng, "diagBeides")];
  return { intro: [text("Vierecke haben Eigenschaften. Prüfe genau, was immer gilt und was möglich ist.")], steps };
}

export const knobelK5Kap3Blocks: BlockDef[] = [
  block("knobel-geo-rechtecke", ALL, rechtecke),
  block("knobel-geo-wuerfelnetze", ALL, wuerfelnetze),
  block("knobel-geo-vierter-punkt", ALL, vierterPunkt),
  block("knobel-geo-viereck-steckbrief", ALL, steckbrief),
];
