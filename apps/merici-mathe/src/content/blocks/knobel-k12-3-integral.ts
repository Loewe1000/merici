// Qualifikationsphase · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zur Integralrechnung.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Muster: erst vermuten (Auswahl ohne Wertung), dann selbst rechnen; offene Antworten
// werden mit Bedingung geprüft (Zahlenpaare, Lücken mit accept und Summe).

import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  S, blk, fm, line, mr, num, pick, pickOne, randInt, retry, shuffle, text, tab, wl, N,
} from "./util-knobel-k12";
import { fitWin, windowForArea } from "./util-k12-k3a";

type Coord = Extract<Content, { t: "coord" }>;

/** Vermutung ohne Wertung: jede Wahl gilt */
const vermute = (frage: string, options: string[], richtig: number, pic: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${frage}`,
  content: [...pic, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es noch kein Richtig oder Falsch. Rate ruhig, danach prüfst du selbst.",
  explanation: "Deine Vermutung wird nicht bewertet. In den nächsten Schritten prüfst du sie.",
});

/** Zahlenpaare, geprüft mit einer Bedingung in x (erste Zahl) und y (zweite Zahl) */
const pairs = (lead: string, answer: [number, number][], accept: string): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, accept, lead, signed: true, decimal: true, noEmpty: true, allLabel: false,
});

// ===========================================================================
// knobel-qint-weg: Wann holt B den A ein?

function weg(level: Level, rng: Rng) {
  // A fährt von Anfang an mit v. B startet (in Stufe 3 erst nach d Sekunden) aus dem Stand.
  // Stufe 1: B wird gleichmäßig schneller. Stufen 2 und 3: B beschleunigt ta Sekunden bis vm und bleibt dann dabei.
  const g = retry(() => {
    if (level === 1) {
      const v = pick(rng, [4, 6, 8, 10, 12, 14]), t1 = pick(rng, [3, 4, 5, 6, 7]);
      return { v, vm: 0, ta: t1, d: 0, catchT: 2 * t1, gapT: t1, lead: (v * t1) / 2 };
    }
    const v = pick(rng, [6, 8, 9, 10, 12, 14, 15, 16]), vm = v + pick(rng, [2, 3, 4, 5, 6, 8]), ta = pick(rng, [4, 6, 8, 9, 10, 12, 14, 15, 16]);
    const d = level === 3 ? pick(rng, [1, 2, 3, 4]) : 0;
    const catchT = (vm * (ta / 2 + d)) / (vm - v);
    const gapT = d + (ta * v) / vm;
    const lead = v * gapT - (v * v * ta) / (2 * vm);
    if (!Number.isInteger(catchT) || !Number.isInteger(gapT) || !Number.isInteger(lead) || catchT <= d + ta || catchT > 60 || vm >= 2 * v) return null;
    return { v, vm, ta, d, catchT, gapT, lead };
  });
  const { v, vm, ta, d, catchT, gapT, lead } = g;
  const bLine: [number, number][] = level === 1 ? [[0, 0], [catchT + 2, (v * (catchT + 2)) / ta]] : [[0, 0], [d, 0], [d + ta, vm], [catchT + 3, vm]];
  const bPts = bLine.filter((p, i) => i === 0 || p[0] !== bLine[i - 1][0] || p[1] !== bLine[i - 1][1]);
  const xEnd = bPts[bPts.length - 1][0];
  const pic: Coord = {
    t: "coord", ...fitWin({ x0: 0, x1: xEnd, y0: 0, y1: Math.max(v, bPts[bPts.length - 1][1]) }), xLabel: "t in s", yLabel: "v in m/s",
    lines: [{ points: [[0, v], [xEnd, v]], label: "A" }, { points: bPts, label: "B", color: "coral" }],
  };
  const intro = [text(level === 1
    ? `Zwei Roller fahren nebeneinander los. A fährt von Anfang an mit ${fm(v)} m/s. B startet aus dem Stand und wird immer schneller. Das Bild zeigt die Geschwindigkeiten.`
    : level === 2
      ? `A fährt mit ${fm(v)} m/s an B vorbei. In diesem Moment startet B aus dem Stand, beschleunigt ${fm(ta)} s lang und fährt dann mit ${fm(vm)} m/s weiter.`
      : `A fährt mit ${fm(v)} m/s an B vorbei. B schläft noch und startet erst ${fm(d)} s später aus dem Stand. B beschleunigt ${fm(ta)} s lang und fährt dann mit ${fm(vm)} m/s weiter.`), pic];
  const cross = gapT;
  const bet = [...new Set([cross, catchT, Math.round((cross + catchT) / 2), catchT + cross])].sort((a, b) => a - b);
  const s0 = vermute("Nach wie vielen Sekunden hat B den A wieder eingeholt?", bet.map((t) => `nach ${fm(t)} s`), bet.indexOf(catchT));
  const s1 = S("Wann ist der Vorsprung von A am größten, und wie groß ist er dann?",
    [line("Zeit: t = ", num(gapT, [mr(catchT, "Dann hat B schon eingeholt, der Vorsprung ist 0.", 0)].filter((m) => m.value !== gapT), { decimal: true }), " s"),
      line("Vorsprung: ", num(lead, [mr(v * gapT, "Das ist der Weg von A. B ist auch schon ein Stück gefahren.", 1)].filter((m) => m.value !== lead), { decimal: true, width: 5 }), " m")],
    "Solange A schneller ist als B, wächst der Vorsprung. Wo im Bild ändert sich das?",
    "Der Vorsprung ist die Fläche zwischen den beiden Linien, bis sie sich schneiden.",
    [
      wl("Höchster Vorsprung", "Solange B langsamer ist als A, wird der Vorsprung größer. Am größten ist er, wenn beide gleich schnell sind.", undefined, [`t = ${fm(gapT)} s`]),
      wl("Fläche", "Weg von A minus Weg von B bis zu diesem Zeitpunkt.", undefined, [`${fm(v)} · ${fm(gapT)} − ${fm(v * gapT - lead)} = ${fm(lead)}`]),
    ]);
  const s2 = S("Wann hat B den A eingeholt?",
    [line("t = ", num(catchT, [mr(gapT, "Dort sind beide nur gleich schnell. Die Wege sind aber noch nicht gleich.", 0)].filter((m) => m.value !== catchT), { decimal: true }), " s")],
    "Eingeholt heißt: beide sind gleich weit. Was bedeutet das für die Flächen unter den Linien?",
    level === 1 ? "Der Weg von B ist ein Dreieck unter seiner Linie, der von A ein Rechteck." : "Der Weg von B ist ein Dreieck beim Beschleunigen plus ein Rechteck danach.",
    [
      wl("Gleiche Wege", "Die Flächen unter beiden Linien müssen gleich groß sein.", undefined, level === 1
        ? [`${fm(v)} · t = t · (${fm(v)} · t : ${fm(ta)}) : 2`, `t = ${fm(catchT)}`]
        : [`${fm(v)} · t = ${fm(vm)} · ${fm(ta)} : 2 + ${fm(vm)} · (t − ${fm(d + ta)})`, `t = ${fm(catchT)}`]),
    ]);
  const dist = v * catchT;
  const s3 = S("Wie weit sind beide dann gefahren, und wie schnell ist B in diesem Moment?",
    [line("Weg: ", num(dist, [], { decimal: true, width: 5 }), " m"),
      line("Tempo von B: ", num(level === 1 ? 2 * v : vm, [mr(v, "So schnell waren beide beim größten Vorsprung. B ist seitdem schneller geworden.", 0)], { decimal: true }), " m/s")],
    "Der Weg lässt sich am einfachsten über A berechnen.", "A hat die ganze Zeit dasselbe Tempo.",
    [wl("Ablesen", "A fährt gleichmäßig, B ist schneller als A, denn er muss aufholen.", undefined, [`${fm(v)} · ${fm(catchT)} = ${fm(dist)}`, `B: ${fm(level === 1 ? 2 * v : vm)} m/s`])]);
  return { intro, steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qint-gleich: Gleiches Integral, ganz anderer Graph

function gleich(level: Level, rng: Rng) {
  if (level === 1) {
    const n = pick(rng, [3, 4]);
    const m = pick(rng, n === 3 ? [2, 3, 4, 5, 6, 7, 8] : [3, 4, 5, 6, 7, 8]);
    const w = pick(rng, [1, 2, 3]);
    const b = n * w;
    const pic: Coord = { t: "coord", ...fitWin({ x0: 0, x1: b, y0: 0, y1: n * m }), polygons: [{ points: [[0, 0], [0, m], [b, m], [b, 0]] }], lines: [{ points: [[0, m], [b, m]] }] };
    const intro = [text(`Die Funktion f(x) = ${fm(m)} hat von 0 bis ${fm(b)} das Integral ${fm(m * b)}. Gesucht ist eine Treppe mit ${n} Stufen der Breite ${fm(w)}, die dasselbe Integral hat. Alle Höhen sind ganze Zahlen ab 0, und keine zwei Stufen sind gleich hoch.`), pic];
    // höchstmögliche niedrigste Stufe: L + (L+1) + … + (L+n−1) ≤ n·m
    const low = Math.floor((n * m - (n * (n - 1)) / 2) / n);
    const ex = Array.from({ length: n }, (_, i) => low + i);
    ex[n - 1] += n * m - ex.reduce((x, y) => x + y, 0);
    const bet = [...new Set([m, m - 1, low, 0])].sort((x, y) => x - y);
    const s0 = vermute("Wie hoch kann die niedrigste Stufe höchstens sein?", bet.map((x) => `${fm(x)}`), bet.indexOf(low));
    const sum = { group: "h", total: n * m, message: "So passt das Integral nicht. Rechne Stufenbreite mal Höhe für jede Stufe und addiere." };
    const s1 = S("Baue die Treppe so, dass ihre niedrigste Stufe so hoch wie möglich ist.",
      ex.map((h, i) => line(`${i + 1}. Stufe: `, num(h, [], { accept: `x >= ${low}`, distinct: "stufe", sum, width: 3, acceptMessage: "Mit so einer niedrigen Stufe geht noch mehr. Die niedrigste Stufe kann höher sein." }))),
      "Was muss für die Summe aller Höhen gelten? Und wie nah können verschiedene ganze Zahlen beieinander liegen?",
      "Teile die Summe gerecht auf alle Stufen auf. Verschiebe dann so wenig wie möglich, bis alle Höhen verschieden sind.",
      [
        wl("Summe der Höhen", "Alle Stufen sind gleich breit, die Breite lässt sich ausklammern.", undefined, [`h₁ + … = ${fm(m * b)} : ${fm(w)} = ${fm(n * m)}`]),
        wl("Dicht beieinander", "Die niedrigste Stufe ist am höchsten, wenn alle Höhen möglichst nah beieinander liegen.", undefined, [`z. B. ${ex.map(fm).join(", ")}`]),
      ]);
    const s2 = S(`Warum kann die niedrigste Stufe nicht ${fm(m)} hoch sein?`,
      [pickOne(rng, "Dann wären alle anderen höher, und die Fläche wäre zu groß.", [
        ["Dann wäre die Treppe breiter als das ganze Intervall.", "Die Höhe einer Stufe ändert nichts an ihrer Breite."],
        ["Eine Stufe darf nie so hoch sein wie die Funktion.", "Eine einzelne Stufe darf so hoch sein. Überlege, was dann für die anderen Stufen folgt."],
      ], 0)],
      "Stell dir vor, die niedrigste Stufe hat diese Höhe. Wie hoch sind dann die anderen?", "Vergleiche die Summe der Höhen mit der Summe, die du brauchst.",
      [wl("Mittelwert", `Im Mittel ist eine Stufe ${fm(m)} hoch. Die niedrigste liegt darunter, außer alle sind gleich hoch.`)]);
    return { intro, steps: [s0, s1, s2] };
  }
  if (level === 2) {
    const h = pick(rng, [2, 3, 4, 5]), m = pick(rng, [2, 3, 4, 5, 6, 7, 8]), b = 2 * h;
    const pic: Coord = { t: "coord", ...fitWin({ x0: 0, x1: b, y0: 0, y1: m + 2 }), lines: [{ points: [[0, m], [b, m]] }], polygons: [{ points: [[0, 0], [0, m], [b, m], [b, 0]] }] };
    const intro = [text(`f(x) = ${fm(m)} hat von 0 bis ${fm(b)} das Integral ${fm(m * b)}. Gesucht sind schräge Geraden g(x) = s · x + t mit demselben Integral.`), pic];
    const s0 = vermute("Wie viele solche Geraden gibt es?", ["genau eine", "genau zwei", "unendlich viele"], 2);
    const s1 = S("Gib zwei verschiedene Geraden an, mit s ≠ 0.",
      [pairs("(s | t) =", [[1, m - h], [-1, m + h]], `x*${h} + y = ${m} and x != 0`)],
      "Berechne das Integral von s · x + t von 0 bis b mit der Stammfunktion.",
      `Du kommst auf eine Gleichung mit s und t. Wähle s und rechne t aus.`,
      [wl("Integral", "Die Stammfunktion ist s x²/2 + t x.", undefined, [`s · ${fm(b)}²/2 + t · ${fm(b)} = ${fm(m * b)}`, `${fm(h)}s + t = ${fm(m)}`])]);
    const s2 = S("Alle deine Geraden gehen durch denselben Punkt. Welchen?",
      [line("P( ", num(h, [mr(b, "Am rechten Ende haben verschiedene Geraden verschiedene Höhen. Probiere in der Mitte.", 0)], { decimal: true }), " | ", num(m, [], { decimal: true }), " )")],
      "Setze verschiedene x in deine zwei Geraden ein und vergleiche.", `Probiere die Mitte des Intervalls, x = ${fm(h)}.`,
      [wl("Mitte", `Bei x = ${fm(h)} ist g(${fm(h)}) = ${fm(h)}s + t = ${fm(m)}, egal welches s.`)]);
    const s3 = S("Warum ist das so?",
      [pickOne(rng, "Rechts von der Mitte kommt so viel dazu, wie links fehlt.", [
        ["Links von der Mitte liegt jede Gerade über der Konstanten.", "Bei positiver Steigung liegt die Gerade links darunter."],
        ["Die Gerade und die Konstante haben immer dieselbe Steigung.", "Die Steigung s ist frei wählbar, die Konstante hat Steigung 0."],
      ], 0)],
      "Zeichne eine deiner Geraden in Gedanken über die Konstante.", "Vergleiche die beiden Dreiecke links und rechts vom Schnittpunkt.",
      [wl("Ausgleich", "Die Dreiecke zwischen Gerade und Konstante sind links und rechts gleich groß, mit entgegengesetztem Vorzeichen.")]);
    return { intro, steps: [s0, s1, s2, s3] };
  }
  const h = pick(rng, [3, 6]), b = 2 * h, K = (h * h) / 3;
  const m = K * randInt(rng, 1, 12);
  const pic: Coord = { t: "coord", ...fitWin({ x0: 0, x1: b, y0: 0, y1: m + Math.ceil(m / 4) + 2 }), lines: [{ points: [[0, m], [b, m]] }], polygons: [{ points: [[0, 0], [0, m], [b, m], [b, 0]] }] };
  const intro = [text(`f(x) = ${fm(m)} hat von 0 bis ${b} das Integral ${fm(m * b)}. Gesucht sind Parabeln g(x) = a · (x − ${h})² + c mit demselben Integral.`), pic];
  const s0 = vermute("Gibt es Punkte, durch die alle diese Parabeln gehen?", ["keinen", "genau einen", "genau zwei"], 2);
  const s1 = S("Gib zwei verschiedene Parabeln an, mit a ≠ 0.",
    [pairs("(a | c) =", [[1, m - K], [-1, m + K]], `x*${K} + y = ${m} and x != 0`)],
    `Berechne das Integral von a · (x − ${h})² + c von 0 bis ${b}.`,
    `Die Stammfunktion von (x − ${h})² ist (x − ${h})³ : 3. Du kommst auf eine Gleichung mit a und c.`,
    [wl("Integral", `Die Stammfunktion ist a (x − ${h})³/3 + c x.`, undefined, [`${fm((2 * h ** 3) / 3)}a + ${b}c = ${fm(m * b)}`, `${fm(K)}a + c = ${fm(m)}`])]);
  const s2 = S("Alle diese Parabeln gehen durch zwei gemeinsame Punkte. Auf welcher Höhe y liegen beide?",
    [line("y = ", num(m, [mr(m - K, "Das ist der Wert c einer deiner Parabeln, nicht die gemeinsame Höhe.", 0)], { decimal: true }))],
    "Setze c = … aus deiner Bedingung in g(x) ein und sortiere nach a.",
    `g(x) = a · ((x − ${h})² − ${K}) + ${fm(m)}. Wann spielt a keine Rolle mehr?`,
    [wl("a fällt heraus", `Mit c = ${fm(m)} − ${fm(K)}a ist g(x) = a · ((x − ${h})² − ${fm(K)}) + ${fm(m)}. Ist die Klammer 0, kommt ${fm(m)} heraus, egal welches a.`, undefined, [`y = ${fm(m)}`])]);
  const s3 = S(`Welche dieser Parabeln berührt bei x = ${h} genau die x-Achse (g(${h}) = 0)? Gib a an.`,
    [line("a = ", num(m / K, [mr(-m / K, "Prüfe das Vorzeichen: Die Parabel soll nach oben geöffnet sein, um noch genug Fläche zu haben.", 0), mr(m, "Das Integral muss weiterhin stimmen. Nutze deine Bedingung.", 0)].filter((x) => x.value !== m / K), { signed: true, decimal: true }))],
    `g(${h}) = c. Welches a gehört zu c = 0?`, "Setze c = 0 in deine Bedingung ein.",
    [wl("Berührung", `g(${h}) = c = 0.`, undefined, [`${fm(K)}a = ${fm(m)}`, `a = ${fm(m / K)}`])]);
  return { intro, steps: [s0, s1, s2, s3] };
}

// ===========================================================================
// knobel-qint-bilanz: Schiebe die Grenze, bis die Bilanz 0 ist

function bilanz(level: Level, rng: Rng) {
  const c = pick(rng, [1, 4, 9, 16, 25]);
  const sc = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
  const root = Math.sqrt(c);
  const b = Math.sqrt(3 * c);
  const pre = sc === 1 ? "" : sc === -1 ? "-" : `${fm(sc).replace("−", "-").replace(",", "{,}")}\\cdot `;
  const fTex = sc === 1 ? `x^{2}-${c}` : `${pre}\\left(x^{2}-${c}\\right)`;
  const graph = (fn: string, f: (x: number) => number, to: number, roots: number[]): Coord => ({ t: "coord", ...windowForArea({ fns: [f], from: -1, to, roots, cap: 60 }), graphs: [{ fn, label: "f" }] });
  // f von 0 bis b ganz im Bild: zwischen f(0) = −sc·c und f(b) = 2·sc·c
  const ys = c <= 1 ? 1 : c <= 4 ? 2 : c <= 9 ? 5 : c <= 16 ? 10 : 20;
  const fPic: Coord = { t: "coord", areas: [{ fn: `(${sc})*(x^2-${c})`, from: 0, to: root }], xMin: -2, xMax: Math.ceil(b) + 1, yMin: Math.floor((Math.min(-sc * c, 2 * sc * c) * 1.1) / ys) * ys, yMax: Math.ceil((Math.max(-sc * c, 2 * sc * c) * 1.1) / ys) * ys, xStep: 1, yStep: ys, graphs: [{ fn: `(${sc})*(x^2-${c})`, label: "f" }] };
  const area = (4 / 3) * c * root * Math.abs(sc);
  const intro = [text(`Gegeben ist $f(x) = ${fTex}$. Du startest bei x = 0 und schiebst die rechte Grenze b nach rechts. Erst ist die Bilanz ${sc > 0 ? "negativ" : "positiv"}. Irgendwann ist das Integral von 0 bis b wieder 0.`), fPic];
  // Zwei gleich breite Stücke: A₁ von 0 bis zur Nullstelle, A₂ von dort bis zur doppelten Nullstelle
  const fn = `(${sc})*(x^2-${c})`;
  const zys = c <= 1 ? 1 : c <= 4 ? 2 : c <= 9 ? 5 : c <= 16 ? 10 : 20;
  const zPic: Coord = { t: "coord", xMin: -1, xMax: 2 * root + 1, yMin: Math.floor((Math.min(-sc * c, 3 * sc * c) * 1.1) / zys) * zys, yMax: Math.ceil((Math.max(-sc * c, 3 * sc * c) * 1.1) / zys) * zys, xStep: 1, yStep: zys,
    graphs: [{ fn, label: "f" }], areas: [{ fn, from: 0, to: root, label: "A₁" }, { fn, from: root, to: 2 * root, label: "A₂" }] };
  const s0 = vermute(`Die Nullstelle ist x = ${fm(root)}. Liegt die gesuchte Grenze b vor, bei oder hinter der doppelten Nullstelle x = ${fm(2 * root)}?`, ["davor", "genau dort", "dahinter"], 0);
  const sv = S(`Jetzt siehst du beide Stücke bis x = ${fm(2 * root)}. Entscheide ohne zu rechnen: Wo liegt b?`,
    [zPic, pickOne(rng, "Davor, denn A₂ ist schon größer als A₁.", [
      ["Genau dort, denn A₁ und A₂ sind gleich breit.", "Gleich breit heißt nicht gleich groß. Vergleiche, wie weit sich der Graph in A₁ und in A₂ von der x-Achse entfernt."],
      ["Dahinter, denn A₁ ist größer als A₂.", "Schau dir die Flächen im Bild an. Welche ist größer?"],
    ], 0)],
    "Wann ist die Bilanz 0? Vergleiche dazu die Größe der Flächen A₁ und A₂.",
    "Was passiert mit der Bilanz, wenn das Stück über die Nullstelle hinaus schon mehr Fläche hat als A₁?",
    [wl("Flächen vergleichen", `A₂ ist größer als A₁. Schon vor x = ${fm(2 * root)} ist also so viel Fläche dazugekommen, wie in A₁ steckt.`, undefined, [`b < ${fm(2 * root)}`])]);
  const s1 = S("Bestimme b > 0 mit Integral von 0 bis b gleich 0. Runde auf zwei Dezimalstellen.",
    [line("b ≈ ", N(b, [mr(root, "Dort ist f(x) = 0. Von dort an wird der erste Teil erst wieder ausgeglichen.", 0), mr(2 * root, "Die Fläche jenseits der Nullstelle wächst viel schneller. Rechne mit der Stammfunktion.", 0)], { round: 2, width: 5 }))],
    "Schreibe die Stammfunktion auf und setze die Grenzen ein.",
    `Eine Stammfunktion ist ein Vielfaches von x³/3 − ${c}x. Wann ist sie bei b wieder 0?`,
    [wl("Gleichung", "F(b) − F(0) = 0.", undefined, [`b³/3 − ${c}b = 0`, `b² = ${fm(3 * c)}`, `b ≈ ${fm(Math.round(b * 100) / 100)}`])]);
  const s2 = S("Und wie groß ist der Flächeninhalt zwischen Graph und x-Achse von 0 bis b? Runde auf zwei Dezimalstellen.",
    [line("A ≈ ", N(area, [mr(0, "Das ist das Integral. Der Flächeninhalt zählt beide Teile positiv.", 0), mr(area / 2, "Das ist nur der Teil unter der Achse. Wie groß ist der Teil darüber?", 0)], { round: 2, width: 5 }))],
    "Die Bilanz ist 0. Was bedeutet das für den Teil unter und den Teil über der Achse?",
    `Rechne den Teil von 0 bis ${fm(root)} und verdopple.`,
    [wl("Zwei gleiche Teile", "Die Bilanz ist 0, also sind beide Teile gleich groß. Die Fläche zählt beide.", undefined, [`Teil von 0 bis ${fm(root)}: ${fm(Math.round((area / 2) * 100) / 100)}`, `A ≈ ${fm(Math.round(area * 100) / 100)}`])]);
  if (level === 1) {
    const z = pick(rng, [2, 3, 10]), d = c * z * z, neu = z * b;
    const vor = pick(rng, [3, 5, 7].filter((x) => x !== Math.abs(sc)));
    const st = S(`Ohne neue Stammfunktion: Neue Funktion h(x) = ${fm(vor)} · (x² − ${fm(d)}). Bei welchem b > 0 ist das Integral von 0 bis b wieder 0? Runde auf zwei Stellen.`,
      [line("b ≈ ", N(neu, [mr(b, "Das ist die Grenze der alten Funktion. Die Nullstelle hat sich verschoben.", 0), mr(vor * b, "Der Faktor vor der Klammer verschiebt die Grenze nicht.", 0)].filter((x) => Math.abs(x.value - neu) > 0.5), { round: 2, tolerance: 0.006 * z + 0.006, width: 5 }))],
      "Vergleiche die Nullstellen der alten und der neuen Funktion. Was macht der Faktor vor der Klammer?",
      "Wievielmal so groß wie die Nullstelle war deine alte Grenze?",
      [wl("Muster", "Der Faktor vor der Klammer kürzt sich. Die Grenze ist immer √3 mal die Nullstelle.", undefined, [`b = √3 · ${fm(z * root)} ≈ ${fm(Math.round(neu * 100) / 100)}`])]);
    return { intro, steps: [s0, sv, s1, s2, st] };
  }
  const a = level === 2 ? pick(rng, [2, 3, 4]) : pick(rng, [5, 10]);
  const gTex = `x^{3}-${a * a}x`;
  const gPic: Coord = a === 10
    ? { t: "coord", xMin: -12, xMax: 12, yMin: -500, yMax: 500, xStep: 2, yStep: 100, graphs: [{ fn: "x^3-100*x", label: "g" }] }
    : graph(`x^3-${a * a}*x`, (x) => x ** 3 - a * a * x, a, [-a, a]);
  if (level === 2) {
    const u = a === 2 ? 1 : 2;
    const s3 = S(`Neue Funktion g(x) = $${gTex}$. Finde zwei verschiedene Intervalle [u; v] mit ganzen Zahlen und u < v, über denen das Integral 0 ist. Rechnen musst du kaum.`,
      [gPic, pairs("(u | v) =", [[-u, u], [-a, a]], `x < y and x^2 = y^2 or x < y and x^2 + y^2 = ${2 * a * a}`)],
      "Welche Symmetrie hat der Graph?", "Was passiert mit den Flächen links und rechts, wenn du gleich weit nach beiden Seiten gehst?",
      [wl("Punktsymmetrie", "Von −v bis v heben sich die beiden Seiten auf.", undefined, [`(−${fm(u)} | ${fm(u)}), (−${a} | ${a})`])]);
    return { intro, steps: [s0, sv, s1, s2, s3] };
  }
  const k = a / 5;
  const ex: [number, number][] = [[-k, 7 * k]];
  const s3 = S(`Neue Funktion g(x) = $${gTex}$. Symmetrische Intervalle sind leicht. Finde ein Intervall [u; v] mit ganzen Zahlen, u < v und u ≠ −v, über dem das Integral 0 ist.`,
    [gPic, pairs("(u | v) =", ex, `x < y and x + y != 0 and x^2 + y^2 = ${2 * a * a}`)],
    "Berechne F(v) − F(u) und klammere aus.",
    `F(x) = x⁴/4 − ${fm((a * a) / 2)}x². Schreibe F(v) − F(u) als Produkt mit dem Faktor v² − u².`,
    [wl("Faktorisieren", "Das Integral ist (v² − u²) · (v² + u² − 2a²) : 4. Der erste Faktor gehört zu den symmetrischen Intervallen, der zweite zu den versteckten.", undefined, [`u² + v² = ${fm(2 * a * a)}`, `z. B. (−${fm(k)} | ${fm(7 * k)})`])]);
  return { intro, steps: [s0, sv, s1, s2, s3] };
}

// ===========================================================================
// knobel-qint-stamm: Extrempunkte einer Stammfunktion ablesen

type Kind = "hoch" | "tief" | "wende" | "terrasse" | "kein";
const NAME: Record<Kind, string> = { hoch: "einen Hochpunkt", tief: "einen Tiefpunkt", wende: "einen Wendepunkt", terrasse: "einen Terrassenpunkt", kein: "keinen besonderen Punkt" };

/** Art der Stelle x für F mit F′ = f: aus dem Verhalten von f (Nullstelle mit/ohne Vorzeichenwechsel, Extremum von f) */
function classify(f: (x: number) => number, x: number): Kind {
  const h = 1e-3;
  const fl = f(x - h), fr = f(x + h), f0 = f(x);
  if (Math.abs(f0) < 1e-6) {
    if (fl > 0 && fr < 0) return "hoch";
    if (fl < 0 && fr > 0) return "tief";
    return "terrasse";
  }
  const d = (f(x + h) - f(x - h)) / (2 * h);
  return Math.abs(d) < 1e-4 ? "wende" : "kein";
}

/** Wert von F an der Stelle x mit F(x0) = 0 (Simpson) */
function integ(f: (x: number) => number, x0: number, x: number): number {
  const n = 200, h = (x - x0) / n;
  let s = f(x0) + f(x);
  for (let i = 1; i < n; i++) s += f(x0 + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

function stamm(level: Level, rng: Rng) {
  return retry(() => stammVersuch(level, rng));
}

function stammVersuch(level: Level, rng: Rng) {
  const sign = pick(rng, [1, -1]);
  let fn: string, f: (x: number) => number;
  let points: number[];
  const sc = (v: number) => `${sign === 1 ? "" : "-"}${v}`;
  let withTerrasse = false;
  // Zusatzfrage: entweder eine Stelle, an der F wieder so groß ist wie bei `von` (gleich), oder die Zahl der Nullstellen von G mit G(von) = 0
  let zusatz: { von: number; gleich?: number; spiegel?: number; ecke: number; krit?: number[] };
  if (level === 1) {
    const r = randInt(rng, -4, 1);
    const s = r + pick(rng, [2, 4]);
    const k = pick(rng, [0.5, 1]);
    fn = `${sc(k)}*(x-(${r}))*(x-(${s}))`;
    f = (x) => sign * k * (x - r) * (x - s);
    points = [r, s, (r + s) / 2, pick(rng, [r - 1, s + 1])];
    zusatz = { von: r, gleich: (3 * s - r) / 2, spiegel: 2 * s - r, ecke: s };
  } else if (level === 2) {
    // Nullstellen mit ganzzahliger Extremstelle von f: (0, 3, 8) hat sie bei 6, (0, 5, 8) bei 2
    const [o2, o3, ex] = pick(rng, [[3, 8, 6], [5, 8, 2]]);
    const r1 = randInt(rng, -5, -3), r2 = r1 + o2, r3 = r1 + o3;
    fn = `${sc(0.1)}*(x-(${r1}))*(x-(${r2}))*(x-(${r3}))`;
    f = (x) => sign * 0.1 * (x - r1) * (x - r2) * (x - r3);
    points = [r1, r2, r3, r1 + ex];
    zusatz = { von: r1, ecke: r2, krit: [r1, r2, r3] };
  } else {
    withTerrasse = true;
    const r = randInt(rng, -4, -1);
    const einfach = coinI(rng);
    const s = r + pick(rng, einfach ? [3, 6] : [2, 3, 4]);
    if (einfach) {
      fn = `${sc(0.2)}*(x-(${r}))^2*(x-(${s}))`;
      f = (x) => sign * 0.2 * (x - r) ** 2 * (x - s);
      points = [r, s, s + 1, r - 1];
      zusatz = { von: r, gleich: r + (4 * (s - r)) / 3, spiegel: 2 * s - r, ecke: s };
    } else {
      const u = s + pick(rng, [2, 3]);
      fn = `${sc(0.05)}*(x-(${r}))^2*(x-(${s}))*(x-(${u}))`;
      f = (x) => sign * 0.05 * (x - r) ** 2 * (x - s) * (x - u);
      points = [r, s, u, u + 1];
      zusatz = { von: r, ecke: s, krit: [s, u] };
    }
  }
  const rows = shuffle(rng, points).map((x) => ({ x, type: classify(f, x) }));
  const roots = points;
  const lo = Math.min(...roots) - 1.5, hi = Math.max(...roots) + 1.5;
  const win = windowForArea({ fns: [f], from: Math.floor(lo), to: Math.ceil(hi), roots, cap: 12 });
  const pic: Coord = { t: "coord", ...win, graphs: [{ fn, label: "f" }] };
  const optKinds: Kind[] = withTerrasse ? ["hoch", "tief", "terrasse", "kein"] : ["hoch", "tief", "wende", "kein"];
  const opts = optKinds.map((k) => NAME[k]);
  const note = (kind: Kind, chosen: Kind): string => {
    if (kind === "wende") {
      if (chosen === "hoch" || chosen === "tief") return "F hat Extrempunkte dort, wo f null ist. An dieser Stelle ist f aber nicht null. Was hat f hier, wenn du auf den Graphen schaust?";
      return "Hat f an dieser Stelle ein Extremum? Dann ändert F dort seine Krümmung, und das ist ein besonderer Punkt von F.";
    }
    if (kind === "terrasse") {
      if (chosen === "hoch" || chosen === "tief") return "Prüfe, ob f an dieser Stelle das Vorzeichen wechselt. Ohne Vorzeichenwechsel von F′ = f gibt es keinen Extrempunkt von F.";
      return "An einer Nullstelle von f ist F′ = 0, also hat F dort eine waagerechte Tangente. Das ist etwas Besonderes. Schau, ob f dort das Vorzeichen wechselt.";
    }
    if (kind === "kein") return "Prüfe, ob f an dieser Stelle null ist oder ein Extremum hat. Nur dann ist an der Stelle etwas Besonderes mit F los.";
    if (chosen === "hoch" || chosen === "tief") return "Schau, in welche Richtung f an dieser Stelle das Vorzeichen wechselt. F′ = f: Wo f positiv ist, steigt F, wo f negativ ist, fällt F.";
    if (chosen === "wende" || chosen === "terrasse") return "An einem Wendepunkt von F hat f einen Extrempunkt, keine Nullstelle mit Vorzeichenwechsel. Schau auf f.";
    return "An einer Nullstelle von f mit Vorzeichenwechsel ist F′ = 0 und wechselt das Vorzeichen. Das ist ein besonderer Punkt von F.";
  };
  const selOf = (row: { x: number; type: Kind }, ri: number) => {
    const ans = optKinds.indexOf(row.type === "wende" && withTerrasse ? "kein" : row.type);
    return { gap: "select" as const, options: opts, answer: ans, mistakes: optKinds.map((_k, i) => i).filter((i) => i !== ans).map((i) => ({ option: i, message: note(row.type, optKinds[i]), row: ri })) };
  };
  const table = tab(["Stelle", "F hat dort …"], rows.map((r, i) => [[`x = ${fm(r.x)}`], [selOf(r, i)]]));
  const descr = (r: { x: number; type: Kind }) => `x = ${fm(r.x)}: ` + (r.type === "hoch" ? "f wechselt von + nach −, F steigt erst und fällt dann." : r.type === "tief" ? "f wechselt von − nach +, F fällt erst und steigt dann." : r.type === "wende" ? "f hat hier ein Extremum, F ändert die Krümmung (Wendepunkt)." : r.type === "terrasse" ? "f hat hier eine Nullstelle ohne Vorzeichenwechsel, F hat eine waagerechte Tangente ohne Extrempunkt (Terrassenpunkt)." : "f ist hier weder null noch extremal, F hat keinen besonderen Punkt.");
  const steps = [S(withTerrasse ? "Gib für jede Stelle an, was F dort hat. Ein Terrassenpunkt ist ein Wendepunkt mit waagerechter Tangente." : "Gib für jede Stelle an, was F dort hat.",
    [table],
    "F′ = f. Wo f positiv ist, steigt F, wo f negativ ist, fällt F. Schau bei jeder Stelle, was f links und rechts davon macht.",
    "Prüfe bei jeder Stelle, ob f dort null ist und ob f das Vorzeichen wechselt. Prüfe sonst, ob f dort ein Extremum hat.",
    rows.map((r) => wl(`x = ${fm(r.x)}`, descr(r).replace(/^x = [^:]*: /, "")))) ];
  // Krönung: An welcher der Stellen ist F am größten? Flächen vergleichen. Der Vorsprung muss deutlich sein.
  const x0 = Math.min(...points);
  const vals = rows.map((r) => ({ x: r.x, v: integ(f, x0, r.x) }));
  const sorted = [...vals].sort((a, b) => b.v - a.v);
  const spread = sorted[0].v - sorted[sorted.length - 1].v;
  if (sorted[0].v - sorted[1].v < 0.2 * spread) return null;
  const best = sorted[0].x;
  const xs = [...points].sort((a, b) => a - b);
  steps.unshift(vermute("An welcher dieser vier Stellen ist F wohl am größten?", xs.map((x) => `x = ${fm(x)}`), xs.indexOf(best)));
  steps.push(S("Krönung: An welcher der vier Stellen aus der Tabelle ist F am größten? Vergleiche Flächen unter dem Graphen von f.",
    [line("x = ", num(best, rows.filter((r) => r.x !== best).map((r) => mr(r.x, "Vergleiche noch einmal: Wie viel Fläche geht bis dorthin verloren, und wie viel kommt dazu?", 0)), { signed: true, width: 3 }))],
    "F wächst, wo f positiv ist, und fällt, wo f negativ ist. Die Änderung ist die Fläche.",
    "Gehe die Stellen von links nach rechts durch und zähle die Flächen mit Vorzeichen zusammen.",
    [wl("Flächen bilanzieren", "Die Änderung von F zwischen zwei Stellen ist die Fläche zwischen Graph und x-Achse mit Vorzeichen.", undefined, [`größtes F bei x = ${fm(best)}`])]));
  const { von, gleich: ziel, spiegel, ecke, krit } = zusatz!;
  if (ziel !== undefined) {
    steps.push(S(`Umkehrfrage: An welcher anderen Stelle ist F wieder genau so groß wie bei x = ${fm(von)}?`,
      [line("x = ", num(ziel, [
        mr(spiegel!, "Gleich breit heißt nicht gleich viel Fläche. Vergleiche die beiden Flächen im Bild genauer.", 0),
        mr(ecke, "Bis dorthin hat sich F nur in eine Richtung geändert. Es muss erst wieder zurückgehen.", 0),
      ].filter((x) => x.value !== ziel), { signed: true, width: 3 }))],
      "Was muss für die Flächen zwischen den beiden Stellen gelten, damit F am Ende denselben Wert hat?",
      "Lies die Nullstellen ab, stelle f mit einem unbekannten Faktor c auf und bilde die Stammfunktion. Was passiert mit c?",
      [
        wl("Bilanz 0", "F ist wieder gleich groß, wenn das Integral zwischen den Stellen 0 ist. Der Faktor vor f kürzt sich dabei.", undefined, [`∫ f(x) dx = 0 von ${fm(von)} bis ${fm(ziel)}`]),
        wl("Stelle", "Das Flächenstück über der Achse hebt das darunter genau auf.", undefined, [`x = ${fm(ziel)}`]),
      ]));
  } else {
    // Nullstellen von G mit G(von) = 0: an den Extremstellen auswerten, dazwischen ist G monoton
    const stellen = [von - 60, ...krit!, von + 60];
    const werte = stellen.map((x) => integ(f, von, x));
    const inner = werte.slice(1, -1);
    const weite = Math.max(...inner, 0) - Math.min(...inner, 0);
    if (inner.some((v) => Math.abs(v) > 1e-9 && Math.abs(v) < 0.1 * weite)) return null;
    const anzahl = inner.filter((v) => Math.abs(v) <= 1e-9).length + werte.slice(1).filter((v, i) => v * werte[i] < 0 && Math.abs(v) > 1e-9 && Math.abs(werte[i]) > 1e-9).length;
    steps.push(S(`Überlege weiter: G ist die Stammfunktion von f mit G(${fm(von)}) = 0. Wie viele Nullstellen hat G insgesamt, auch außerhalb des Bildes?`,
      [{ t: "choice", options: ["1", "2", "3", "4"], answer: [anzahl - 1], mistakes: [0, 1, 2, 3].map((i) => ({ option: i, message: "Zeichne dir auf, wo G steigt und wo G fällt. Vergleiche dann die Flächen: Kommt G wieder bis 0?", row: 0 })).filter((x) => x.option !== anzahl - 1) } as Content],
      "Wo steigt G, wo fällt G? Und wie hoch oder tief liegt G an den Umkehrstellen?",
      "Vergleiche die Flächen nacheinander. Überlege auch, was G ganz links und ganz rechts macht.",
      [wl("Verlauf von G", "Zwischen zwei Umkehrstellen hat G höchstens eine Nullstelle. Ob G die Achse erreicht, entscheiden die Flächen.", undefined, [`Anzahl der Nullstellen: ${anzahl}`])]));
  }
  return { intro: [text("Von einer Funktion f ist der Graph gegeben. Die Funktion F ist eine Stammfunktion von f, es gilt also F′(x) = f(x). Der Graph von F ist nicht gegeben."), pic], steps };
}
const coinI = (rng: Rng) => rng() < 0.5;

// ===========================================================================
// knobel-qint-kegel [eA]: Das Glas, das nur halb voll aussieht

/** Kegelglas mit der Spitze unten, Wasser bis zum Anteil part der Höhe */
const glas = (R: number, H: number, part: number): Content => ({
  t: "solid3d",
  parts: [
    { shape: "frustum", r1: 0.05, r2: R, h: H, ghost: true },
    { shape: "frustum", r1: 0.05, r2: R * part, h: H * part, color: "accent" },
  ],
  spread: false, view: { az: 0, el: 15 },
});

function kegel(level: Level, rng: Rng) {
  const H = pick(rng, [10, 12, 15, 18, 20]), R = pick(rng, [3, 4, 5, 6]);
  const q = level === 2 ? pick(rng, [0.75, 0.8]) : 0.5;
  const anteil = q ** 3;
  const half = level === 2 ? 0.25 : 0.5;
  const hz = H * Math.cbrt(half);
  const bowl = level === 3;
  const intro = [text(`Ein Glas hat die Form eines Kegels mit der Spitze unten. Es ist ${fm(H)} cm hoch und oben hat es den Radius ${fm(R)} cm.${bowl ? " Daneben steht eine Schale, deren Rand eine Parabel ist: Sie entsteht, wenn y = √x um die x-Achse rotiert." : ""}`), glas(R, H, q)];
  const s0 = vermute(`Das Glas ist bis ${fm(q * 100)} % seiner Höhe gefüllt. Welcher Anteil des Volumens ist drin?`,
    level === 2 ? [`etwa ${fm(Math.round(q * 100))} %`, `etwa ${fm(Math.round(q * q * 100))} %`, `etwa ${fm(Math.round(anteil * 100))} %`] : ["die Hälfte", "ein Viertel", "ein Achtel"], 2);
  const vq = (R * R * q ** 3 * H) / 3;
  const s1 = S(`Rechne nach: Volumen des Wassers bei ${fm(q * 100)} % der Höhe. Die Gerade y = ${fm(R)}x/${fm(H)} rotiert um die x-Achse, x ist die Höhe. Gib den Faktor vor π auf zwei Dezimalstellen an.`,
    [line("V = ", N(vq, [mr((R * R * q * H) / 3, "Bei halber Höhe ist auch der Radius kleiner. Er geht quadratisch ein.", 0)].filter((x) => Math.abs(x.value - vq) > 0.05), { round: 2, width: 5 }), " · π")],
    "V = π · ∫ (f(x))² dx von 0 bis zur Wasserhöhe.",
    `Die Wasserhöhe ist ${fm(q * H)} cm.`,
    [wl("Integral", "Quadrieren, integrieren, Grenze einsetzen.", undefined, [`V = π · (${fm(R)}/${fm(H)})² · ${fm(q * H)}³ : 3`, `V ≈ ${fm(Math.round(vq * 100) / 100)} · π`])]);
  const s2 = S("Welcher Anteil des ganzen Glases ist das? Als Dezimalzahl auf zwei Stellen.",
    [line("Anteil ≈ ", N(anteil, [mr(q, "Das wäre der Anteil der Höhe.", 0), mr(q * q, "Der Radius geht zwar quadratisch ein, aber auch die Höhe wird kleiner.", 0)], { round: 2, width: 4 }))],
    "Teile das Wasservolumen durch das Volumen des ganzen Glases.",
    `Das ganze Glas hat π · ${fm(R)}² · ${fm(H)} : 3.`,
    [wl("Kubisch", "Höhe und Radius werden beide mit demselben Faktor kleiner, das Volumen also mit der dritten Potenz.", undefined, [`${fm(q)}³ ≈ ${fm(Math.round(anteil * 100) / 100)}`])]);
  const s3 = S(`Bis zu welcher Höhe muss man füllen, damit ${half === 0.5 ? "die Hälfte" : "ein Viertel"} des Volumens drin ist? Runde auf eine Dezimalstelle.`,
    [line("h ≈ ", N(hz, [mr(half * H, "Das ist der Anteil der Höhe, aber das Volumen wächst nicht gleichmäßig mit der Höhe.", 0), mr(H * Math.sqrt(half), "Das passt für eine Fläche. Beim Volumen steckt die dritte Potenz drin.", 0)].filter((x) => Math.abs(x.value - hz) > 0.1), { round: 1, width: 5 }), " cm")],
    "Das Volumen bei Höhe h ist der Anteil (h/H)³ des Ganzen.",
    `Löse (h/${fm(H)})³ = ${fm(half)}.`,
    [wl("Dritte Wurzel", "Das Volumen wächst mit h³.", undefined, [`h = ${fm(H)} · ∛${fm(half)}`, `h ≈ ${fm(Math.round(hz * 10) / 10)}`])]);
  const steps = [s0, s1, s2, s3];
  if (bowl) {
    const hb = H * Math.SQRT1_2;
    steps.push(S(`Zum Vergleich die Schale y = √x von x = 0 bis x = ${fm(H)}. Welcher Anteil ihres Volumens ist bis zur halben Höhe drin?`,
      [{ t: "coord", ...fitWin({ x0: 0, x1: H, y0: 0, y1: Math.sqrt(H) }), graphs: [{ fn: "sqrt(x)", label: "y", domain: [0, H] }] },
        line("Anteil = ", N(0.25, [mr(0.125, "Das gilt für den Kegel. Bei der Schale ist (f(x))² = x.", 0), mr(0.5, "Die Schale wird nach oben weiter. Rechne das Integral.", 0)], { decimal: true, width: 4 }))],
      "Hier ist (f(x))² = x. Integriere bis zur halben und bis zur ganzen Höhe.",
      "Die Stammfunktion von x ist x²/2.",
      [wl("Quadratisch", "Das Volumen der Schale wächst mit h².", undefined, [`(0,5)² = 0,25`])]));
    steps.push(S("Und bis zu welcher Höhe ist die Schale halb voll? Runde auf eine Dezimalstelle.",
      [line("h ≈ ", N(hb, [mr(hz, "Das ist die Höhe beim Kegel. Die Schale wächst anders.", 0), mr(H / 2, "Bei halber Höhe ist erst ein Viertel drin.", 0)], { round: 1, width: 5 }), " cm")],
      "Volumen bei Höhe h ist der Anteil (h/H)².", `Löse (h/${fm(H)})² = 0,5.`,
      [wl("Wurzel", "Beim Kegel die dritte Wurzel, bei der Schale die zweite.", undefined, [`h = ${fm(H)} · √0,5`, `h ≈ ${fm(Math.round(hb * 10) / 10)}`])]));
  }
  return { intro, steps };
}

export const knobelK12IntegralBlocks: BlockDef[] = [
  blk("knobel-qint-weg", weg as never),
  blk("knobel-qint-gleich", gleich as never),
  blk("knobel-qint-bilanz", bilanz as never),
  blk("knobel-qint-stamm", stamm as never),
  blk("knobel-qint-kegel", kegel as never),
];
