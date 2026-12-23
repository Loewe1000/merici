// Klasse 6 · Kapitel 5 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zur Symmetrie.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct),
// dazu Bauaufgaben im Gitter und Bilder; Vermutungen sind eine Auswahl ohne Wertung (free).

import type { BlockDef, Content, FigureItem, Inline, Level, Pt, Rng, Step } from "../types";
import {
  ALL, block, mk as mk0, multiChoiceM, pick, randInt, retry, sample, shuffle, step, text,
} from "./util-f7-knobel";
import type { Draft } from "./util-f7-knobel";
import { num } from "./util-f7-k3b";
import { figure, seg } from "./util-f6-k3";

/** Fehlerhinweis mit eigenem „So kommst du weiter“ */
const mk = (value: number, message: string, next?: string) => ({ ...mk0(value, message), ...(next ? { next } : {}) });

/** setzt für alle Fehler ohne eigenes „So kommst du weiter“ den Satz der Übung (Zahl, Auswahl) */
function fillNext<T>(node: T, num: string, sel: string): T {
  if (Array.isArray(node)) return node.map((x) => fillNext(x, num, sel)) as unknown as T;
  if (!node || typeof node !== "object") return node;
  const o = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = fillNext(v, num, sel);
  if (Array.isArray(out.mistakes)) {
    const dflt = o.gap === "number" ? num : o.gap === "select" || o.t === "choice" ? sel : undefined;
    if (dflt) out.mistakes = (out.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? dflt }));
  }
  return out as T;
}
const withNext = (d: Draft, num: string, sel: string): Draft => ({ ...d, steps: fillNext(d.steps, num, sel) });

const iGap = (answer: number, mistakes: { v: number; m: string }[] = [], width = 3, unit?: string) => num(answer, {
  width, ...(unit ? { unit } : {}),
  mistakes: mistakes.filter((x) => Number.isFinite(x.v) && x.v >= 0 && Number.isInteger(x.v)).map((x) => mk(x.v, x.m)),
});

// ===========================================================================
// knobel-symmetrie-woerter

/** Buchstaben, die an einer waagerechten bzw. senkrechten Achse durch ihre Mitte gespiegelt gleich bleiben */
const H_LETTERS = "BCDEHIKOX";
const V_LETTERS = "AHIMOTUVWXY";

const isH = (w: string) => [...w].every((c) => H_LETTERS.includes(c));
const isV = (w: string) => [...w].every((c) => V_LETTERS.includes(c)) && [...w].reverse().join("") === w;

const WORDS = [
  "ECHO", "HOCH", "KOCH", "BOX", "DICKE", "HECK", "KICK", "CODE", "BOCK", "DOCH", "HEIDE", "BIO",
  "TOT", "OTTO", "UHU", "AHA", "WOW", "TAT", "TUT", "OHO", "OHIO", "XOX",
  "MAMA", "OMA", "ANNA", "RADAR", "ROTOR", "TOTO", "AUTO", "MOTTO", "BAUM", "HAUS", "TISCH", "ROSE", "TOR", "BAD", "ECHT",
  "HACK", "BUCH", "DACH", "NASE", "HOLZ", "OHR", "BOOT", "KAKAO", "HAUT", "LOCH", "KOHL",
];
/** Buchstabenfolgen, die beide Achsen haben */
const BOTH = WORDS.filter((w) => isH(w) && isV(w));
const H_ONLY = WORDS.filter((w) => isH(w) && !isV(w));
const V_ONLY = WORDS.filter((w) => isV(w) && !isH(w));
const NONE = WORDS.filter((w) => !isH(w) && !isV(w));

/** Beispielbild: der Buchstabe F und sein Spiegelbild an der gestrichelten Achse (F selbst wird nicht gefragt) */
function mirrorPicture(horizontal: boolean): Content {
  const f: [Pt, Pt][] = [[[0, 0], [0, 4]], [[0, 0], [2, 0]], [[0, 2], [1.5, 2]]];
  const flip = (q: Pt): Pt => (horizontal ? [q[0], 10 - q[1]] : [8 - q[0], q[1]]);
  const axis: [Pt, Pt] = horizontal ? [[-1, 5], [3, 5]] : [[4, -0.5], [4, 4.5]];
  return figure([
    ...f.map(([a, b]) => seg(a, b)),
    ...f.map(([a, b]) => seg(flip(a), flip(b), { color: "coral" })),
    seg(axis[0], axis[1], { dashed: true, color: "muted" }),
  ], { margin: 0.6, grid: false });
}

// Blockbuchstaben in einem Kasten 2 breit und 4 hoch: nur die obere Hälfte (y von 0 bis 2)
const O_TOP: Pt[] = [[0, 2], [0, 0.5], [0.5, 0], [1.5, 0], [2, 0.5], [2, 2]];
const BOWL_TOP: Pt[] = [[0, 2], [0, 0], [1.4, 0], [2, 0.5], [2, 1.5], [1.4, 2], [0, 2]];
const E_TOP: Pt[][] = [[[2, 0], [0, 0], [0, 2], [1.5, 2]]];
const X_TOP: Pt[][] = [[[0, 0], [1, 2], [2, 0]]];
const TOPS: Record<string, Pt[][]> = {
  B: [BOWL_TOP], P: [BOWL_TOP], R: [BOWL_TOP],
  C: [[[2, 0.5], [1.5, 0], [0.5, 0], [0, 0.5], [0, 2]]],
  D: [[[0, 2], [0, 0], [1, 0], [2, 1], [2, 2]]],
  E: E_TOP, F: E_TOP,
  H: [[[0, 0], [0, 2]], [[2, 0], [2, 2]], [[0, 2], [2, 2]]],
  I: [[[1, 0], [1, 2]]],
  K: [[[0, 0], [0, 2]], [[2, 0], [0, 2]]],
  O: [O_TOP],
  X: X_TOP, Y: X_TOP,
};
/** zu jedem Buchstaben Ablenker mit gleicher oder ähnlicher oberer Hälfte */
const LOOKALIKE: Record<string, string[]> = {
  B: ["P", "R"], C: ["G", "O"], D: ["O", "P"], E: ["F", "C"], H: ["U", "N"], I: ["T", "J"], K: ["R", "X"], O: ["Q", "C"], X: ["Y", "K"],
};
/** Buchstaben, deren obere Hälfte allein nicht eindeutig ist */
const AMBIGUOUS = "BEX";
const HALF_WORDS = ["BOX", "ECHO", "CODE", "HECK", "BOCK", "EICHE", "HEIDE", "DECKE", "BEO", "HOCH", "KOCH", "KICK", "DOCH", "BIO"];

function halfWord(word: string): Content {
  const items: FigureItem[] = [];
  [...word].forEach((ch, i) => {
    for (const line of TOPS[ch]) for (let k = 1; k < line.length; k++) items.push(seg([line[k - 1][0] + 3.2 * i, line[k - 1][1]], [line[k][0] + 3.2 * i, line[k][1]]));
  });
  items.push(seg([-0.6, 2], [3.2 * word.length - 0.6, 2], { dashed: true, color: "coral" }));
  return figure(items, { margin: 0.6, grid: false });
}

function halfStep(rng: Rng, word: string, instruction: string, easy = false): Step {
  const parts: Inline[] = ["Das Wort heißt "];
  [...word].forEach((ch) => {
    // leicht: Ablenker mit deutlich anderer oberer Hälfte, sonst zum Verwechseln ähnlich
    const others = easy ? sample(rng, EASY_OTHERS.filter((o) => o !== ch), 2) : LOOKALIKE[ch];
    const options = shuffle(rng, [ch, ...others]);
    const answer = options.indexOf(ch);
    parts.push({
      gap: "select", options, answer,
      mistakes: options.map((o, i) => ({
        option: i,
        message: H_LETTERS.includes(o) ? `Vergleiche die obere Hälfte vom ${o} genau mit dem Bild.` : `Spiegle das ${o} an der waagerechten Achse. Sieht die untere Hälfte dann so aus wie die obere?`,
      })).filter((m) => m.option !== answer),
    }, " ");
  });
  return step(instruction, [halfWord(word), text(...parts)],
    easy ? "Spiegle jeden halben Buchstaben nach unten. Was entsteht?" : "Manche halben Buchstaben passen zu mehreren Buchstaben. Welcher davon ist oben und unten gleich?",
    `Spiegle die obere Hälfte nach unten.; Nur Buchstaben, die oben und unten gleich sind, kommen in Frage.; Das Wort ist ${word}.`);
}

const EASY_WORDS = ["HOCH", "KOCH", "KICK", "DOCH", "ECHO", "CODE", "BIO"];
const EASY_OTHERS = ["H", "I", "K", "O", "X", "D"];

/** Blockbuchstaben in einem Kasten 2 breit und 4 hoch, alle mit senkrechter Achse bei x = 1 */
const GLYPHS: Record<string, Pt[][]> = {
  A: [[[0, 4], [1, 0], [2, 4]], [[0.35, 2.6], [1.65, 2.6]]],
  H: [[[0, 0], [0, 4]], [[2, 0], [2, 4]], [[0, 2], [2, 2]]],
  M: [[[0, 4], [0, 0], [1, 2], [2, 0], [2, 4]]],
  O: [[[0.6, 0], [1.4, 0], [2, 0.7], [2, 3.3], [1.4, 4], [0.6, 4], [0, 3.3], [0, 0.7], [0.6, 0]]],
  T: [[[0, 0], [2, 0]], [[1, 0], [1, 4]]],
  U: [[[0, 0], [0, 3.3], [0.6, 4], [1.4, 4], [2, 3.3], [2, 0]]],
  V: [[[0, 0], [1, 4], [2, 0]]],
  W: [[[0, 0], [0.5, 4], [1, 1.6], [1.5, 4], [2, 0]]],
  X: [[[0, 0], [2, 4]], [[2, 0], [0, 4]]],
  Y: [[[0, 0], [1, 2], [2, 0]], [[1, 2], [1, 4]]],
};

/** linke Hälfte eines Codeworts; mit `middle` zusätzlich der halbe Buchstabe auf der Achse */
function leftPicture(left: string[], middle?: string): Content {
  const axisX = middle ? 3.2 * left.length + 1 : 3.2 * left.length - 0.6;
  const items: FigureItem[] = [seg([axisX, -0.8], [axisX, 4.8], { dashed: true, color: "coral" })];
  const draw = (ch: string, x0: number, half: boolean) => {
    for (const line of GLYPHS[ch]) for (let k = 1; k < line.length; k++) {
      let p = line[k - 1];
      let q = line[k];
      if (half) {
        if (p[0] > 1 && q[0] > 1) continue;
        // Strecke an der Achse abschneiden
        const cut = (from: Pt, to: Pt): Pt => [1, from[1] + ((to[1] - from[1]) * (1 - from[0])) / (to[0] - from[0])];
        if (q[0] > 1) q = cut(p, q);
        else if (p[0] > 1) p = cut(q, p);
        if (p[0] === q[0] && p[1] === q[1]) continue;
      }
      items.push(seg([p[0] + x0, p[1]], [q[0] + x0, q[1]]));
    }
  };
  left.forEach((ch, i) => draw(ch, 3.2 * i, false));
  if (middle) draw(middle, 3.2 * left.length, true);
  return figure(items, { margin: 0.8, grid: false });
}

/** Codewort aus der linken Hälfte ergänzen: rechts kehrt sich die Reihenfolge um */
function codeStep(rng: Rng, odd: boolean): Step {
  const letters = sample(rng, Object.keys(GLYPHS), 6);
  const left = letters.slice(0, odd ? 2 : 3);
  const middle = odd ? letters[2] : undefined;
  const options = shuffle(rng, letters.slice(0, 5));
  const select = (right: string, message: (o: string) => string): Inline => ({
    gap: "select", options, answer: options.indexOf(right),
    mistakes: options.map((o, i) => ({ option: i, message: message(o) })).filter((m) => m.option !== options.indexOf(right)),
  });
  const mirrored = [...left].reverse();
  const parts: Inline[] = middle
    ? ["Auf der Achse steht ", select(middle, () => "Spiegle den halben Buchstaben an der Achse. Was entsteht?"), ", rechts davon folgen "]
    : ["Rechts von der Achse folgen "];
  mirrored.forEach((ch) => parts.push(select(ch, () => "Stell dir die Achse als Spiegel vor. Welcher Buchstabe steht dort gleich weit von der Achse entfernt wie links?"), " "));
  const word = [...left, ...(middle ? [middle] : []), ...mirrored].join("");
  return step(odd ? "Noch ein Codewort. Diesmal geht die Achse mitten durch einen Buchstaben. Ergänze den Rest." : "Du siehst nur die linke Hälfte eines Codeworts. Welche Buchstaben stehen rechts von der Achse?",
    [leftPicture(left, middle), text(...parts)],
    "Welcher Buchstabe steht im Spiegel ganz nah an der Achse?",
    `Der Buchstabe neben der Achse erscheint auch rechts neben der Achse.; Rechts stehen die Buchstaben also in umgekehrter Reihenfolge.; Das Codewort ist ${word}.`);
}

function symmetrieWoerter(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const horizontal = level === 1;
    const axis = horizontal ? "waagerechten" : "senkrechten";

    // Wörter: die Hälfte spiegelsymmetrisch, dazu Fastsymmetrische
    const half = horizontal ? pick(rng, EASY_WORDS) : "";
    const okWords = (horizontal ? H_ONLY.concat(BOTH) : V_ONLY.concat(BOTH)).filter((w) => w !== half);
    const near = horizontal ? NONE.concat(V_ONLY).filter((w) => !isH(w)) : NONE.concat(H_ONLY).filter((w) => !isV(w));
    const tricky = horizontal
      ? near.filter((w) => [...w].filter((c) => H_LETTERS.includes(c)).length >= w.length - 1)
      : near.filter((w) => [...w].every((c) => V_LETTERS.includes(c)) || [...w].reverse().join("") === w);
    const correctN = pick(rng, [1, 2, 3, 4, 5]);
    const right = sample(rng, okWords, correctN);
    const trickyPick = sample(rng, tricky, Math.min(tricky.length, 2, 6 - correctN));
    const rest = sample(rng, near.filter((w) => !trickyPick.includes(w)), 6 - correctN - trickyPick.length);
    const wrong = trickyPick.concat(rest);
    const wordStep = step(`Welche Wörter sehen nach der Spiegelung an der ${axis} Achse genauso aus?`, [multiChoiceM(rng, right, wrong, (option, missing) => missing
      ? `Prüfe ${option} Buchstabe für Buchstabe noch einmal. ${horizontal ? "Bleibt jeder Buchstabe bei der Spiegelung gleich?" : "Bleibt jeder Buchstabe gleich, und liest sich das Wort auch rückwärts gleich?"}`
      : horizontal
        ? `Spiegle ${option} Buchstabe für Buchstabe an der waagerechten Achse. Einer davon sieht danach anders aus.`
        : `Prüfe zwei Dinge bei ${option}: Ist jeder Buchstabe selbst symmetrisch, und liest sich das Wort rückwärts genauso?`)],
    horizontal ? "Prüfe jeden Buchstaben. Ein einziger veränderter Buchstabe verändert das Wort." : "Prüfe zwei Dinge: Jeder Buchstabe muss symmetrisch sein, und die Reihenfolge der Buchstaben kehrt sich um.",
    horizontal
      ? `Alle Buchstaben des Wortes müssen an der waagerechten Achse gleich bleiben.; Die Reihenfolge ändert sich dabei nicht.; Richtig sind ${right.join(", ")}.`
      : `Alle Buchstaben müssen symmetrisch sein, und das Wort muss rückwärts gelesen gleich bleiben.; Richtig sind ${right.join(", ")}.`);
    return withNext({
      intro: [horizontal
        ? { ...text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt waagerecht in der Mitte der Zeile. Oben und unten werden dabei vertauscht."),
          keyAs: [text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt waagerecht in der Mitte der Zeile. Das Wort kippt dabei um.")] }
        : text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt senkrecht in der Mitte des Wortes. Das Wort wird dabei umgedreht."),
        mirrorPicture(horizontal)],
      steps: horizontal
        ? [halfStep(rng, half, "Ein Wort ist zur Hälfte verdeckt. Es sieht gespiegelt genauso aus. Wie heißt es?", true), wordStep]
        : [codeStep(rng, false), codeStep(rng, true), wordStep],
    }, horizontal ? "Spiegle den Buchstaben im Kopf oder zeichne ihn: Bleibt er gleich?" : "Spiegle Buchstabe für Buchstabe an der Achse und achte auf die Reihenfolge.",
    "Prüfe jeden Buchstaben des Wortes einzeln und, bei der senkrechten Achse, auch die Reihenfolge.");
  }

  // Stufe 3: Geheimwörter, von denen nur die obere Hälfte zu sehen ist (beide mit mehrdeutiger Hälfte)
  const tricky = HALF_WORDS.filter((w) => [...w].some((c) => AMBIGUOUS.includes(c)));
  const w1 = pick(rng, tricky);
  const w2 = pick(rng, tricky.filter((w) => w !== w1));
  return withNext({
    intro: [text("Von zwei Wörtern in Blockbuchstaben ist nur die obere Hälfte zu sehen. Die gestrichelte Linie ist die Spiegelachse. Jedes Wort sieht nach dem Spiegeln an ihr genauso aus.")],
    steps: [
      halfStep(rng, w1, "Nur die obere Hälfte ist zu sehen. Das Wort sieht gespiegelt genauso aus. Wie heißt es?"),
      halfStep(rng, w2, "Noch ein halbes Wort. Auch dieses bleibt beim Spiegeln gleich."),
    ],
  }, "Spiegle die obere Hälfte nach unten und prüfe, welcher Buchstabe dann entsteht.", "Prüfe bei jedem Buchstaben, ob er oben und unten gleich aussieht.");
}

// ===========================================================================
// knobel-uhr-spiegel

const clock2 = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;

function uhrSpiegel(level: Level, rng: Rng): Draft {
  const mins = level === 1 ? [0, 30] : level === 2 ? [10, 15, 45, 50] : [5, 20, 25, 35, 40, 55];
  const mirrorOf = (h: number, m: number) => {
    const total = (720 - (h * 60 + m)) % 720;
    const rh = Math.floor(total / 60) === 0 ? 12 : Math.floor(total / 60);
    return { rh, rm: total % 60 };
  };
  const draw = (taken?: { h: number; m: number }) => retry(() => {
    const hh = randInt(rng, 1, 11);
    const mm = pick(rng, mins);
    if ((hh === 6 && mm === 0) || (mm === 30 && hh === 5)) return null;
    // 11:xx im Spiegel wäre 12:xx in Wirklichkeit, beide zusammen dann 24 statt 12 Stunden
    if (hh === 11 && mm !== 0) return null;
    return taken && taken.h === hh && taken.m === mm ? null : { h: hh, m: mm };
  });
  const who = pick(rng, ["Mia", "Lea", "Ida", "Ben", "Emil", "Noah"]);
  const { h, m } = draw();
  const { rh, rm } = mirrorOf(h, m);
  const hourMist: { v: number; m: string; n: string }[] = [{ v: h, m: "Das ist die Zeit auf der Spiegeluhr. Gefragt ist die wirkliche Uhr.", n: "Die wirkliche Zeit und die Spiegelzeit ergeben zusammen 12 Stunden. Rechne damit." }];
  if (m !== 0) hourMist.push({ v: (12 - h) % 12 === 0 ? 12 : 12 - h, m: "Die Minuten fehlen noch bis zur vollen Stunde. Dadurch ändert sich auch die Stunde.", n: "Rechne die Spiegelzeit von 12:00 Uhr ab, nicht nur die Stunden." });
  const minuteMist: { v: number; m: string; n: string }[] = [{ v: m, m: "Im Spiegel sind links und rechts vertauscht. Der Minutenzeiger liegt anders als auf der wirklichen Uhr.", n: "Zähle auf der Spiegeluhr, wie viele Minuten bis zur nächsten vollen Stunde fehlen." }];
  const gap = (answer: number, list: { v: number; m: string; n: string }[]) => num(answer, { width: 2, mistakes: list.filter((x) => x.v !== answer && Number.isInteger(x.v) && x.v >= 0).map((x) => mk(x.v, x.m, x.n)) });
  const t = clock2(h, m);

  const stepOne = {
    ...step("Wie spät ist es wirklich?", [
      { t: "clock", h, m, label: "Spiegelbild der Uhr" } as Content,
      text("Es ist ", gap(rh, hourMist), " Uhr und ", gap(rm, minuteMist), " Minuten."),
    ],
    "Im Spiegel sind links und rechts vertauscht. Wie weit ist der Minutenzeiger auf der Spiegeluhr von der 12 entfernt?",
    `Die Spiegeluhr zeigt ${t} Uhr.; Beide Zeiten ergeben zusammen 12 Stunden.; Die wirkliche Zeit ist 12:00 Uhr − ${t} Uhr = ${clock2(rh, rm)} Uhr.`),
    hintRetry: m === 0
      ? `Wie viele Stunden fehlen von ${t} Uhr bis 12:00 Uhr?`
      : `Rechne zuerst von ${t} Uhr bis zur nächsten vollen Stunde. Rechne dann die Stunden bis 12:00 Uhr.`,
  };
  const steps: Step[] = [stepOne];
  // Wann sieht die Uhr im Spiegel das nächste Mal genauso aus? Das ist nur um 6:00 und um 12:00 Uhr so.
  const now = rh * 60 + rm;
  const nextSame = (now % 720) < 360 ? 6 : 12;
  const realTime = clock2(rh, rm);

  if (level === 1) {
    steps.push(step(`Es ist wirklich ${realTime} Uhr. Zu welcher Uhrzeit sieht die Uhr im Spiegel das nächste Mal genauso aus wie in echt?`,
      [text("Um ", num(nextSame, { width: 2, mistakes: [mk(nextSame === 6 ? 12 : 6, "Auch dann sieht die Uhr gleich aus. Gibt es vorher schon eine Zeit?")] }), " Uhr.")],
      "Welche Zeigerstellungen ändern sich nicht, wenn links und rechts vertauscht werden?",
      `Nichts ändert sich nur, wenn beide Zeiger auf der senkrechten Mittellinie liegen, also um 6:00 und um 12:00 Uhr.; Nach ${realTime} Uhr kommt zuerst ${nextSame}:00 Uhr.`));
  } else if (level === 2) {
    const d = pick(rng, [20, 25, 35, 40]);
    const later = (h * 60 + m - d + 720) % 720;
    const lh = Math.floor(later / 60) === 0 ? 12 : Math.floor(later / 60);
    const lm = later % 60;
    const forward = (h * 60 + m + d) % 720;
    steps.push(step(`${d} Minuten später schaut ${who} wieder in den Spiegel. Welche Zeit zeigt die Uhr im Spiegel dann?`,
      [text("Im Spiegel sieht man ", gap(lh, [{ v: Math.floor(forward / 60) || 12, m: "Die Spiegeluhr läuft nicht vorwärts. Bestimme zuerst die wirkliche Zeit nach der Pause.", n: "Rechne die wirkliche Zeit aus und spiegle sie dann." }]), " Uhr und ", gap(lm, [{ v: forward % 60, m: "Die Zeiger im Spiegel drehen sich andersherum.", n: "Rechne die wirkliche Zeit aus und spiegle sie dann." }]), " Minuten.")],
      "Die wirkliche Uhr läuft vorwärts. In welche Richtung läuft dann die Uhr im Spiegel?",
      `Die Uhr im Spiegel läuft rückwärts.; ${t} Uhr minus ${d} Minuten sind ${clock2(lh, lm)} Uhr.`));
  } else {
    const d = randInt(rng, 1, 10);
    const realMin = ((12 - d) * 60) / 2;
    const rH = Math.floor(realMin / 60);
    const rM = realMin % 60;
    steps.push(step(`Eine andere Uhr: Die Spiegeluhr zeigt genau ${d} ${d === 1 ? "Stunde" : "Stunden"} mehr als die wirkliche Uhr. Die wirkliche Uhr zeigt eine Zeit zwischen 1 Uhr und 6 Uhr. Wie spät ist es wirklich?`, [
      text("Es ist ", gap(rH, [{ v: d, m: `Das ist der Unterschied der beiden Zeiten, nicht die wirkliche Uhrzeit.`, n: "Beide Zeiten ergeben zusammen 12 Stunden, und eine ist um den Unterschied größer." }]), " Uhr und ", gap(rM, []), " Minuten."),
    ],
    "Die beiden Zeiten ergeben zusammen 12 Stunden. Wie groß ist die kleinere, wenn die größere um den Unterschied abweicht?",
    `Spiegelzeit und wirkliche Zeit ergeben zusammen 12 Stunden.; Wirklich + ${d} ${d === 1 ? "Stunde" : "Stunden"} = Spiegelzeit, also ist 2 · wirklich + ${d} ${d === 1 ? "Stunde" : "Stunden"} = 12 Stunden.; Die wirkliche Zeit ist ${clock2(rH, rM)} Uhr.`));
    const wait = nextSame * 60 - (now % 720);
    steps.push(step(`Zurück zur ersten Uhr: Es ist wirklich ${realTime} Uhr. Wie viele Minuten dauert es, bis diese Uhr im Spiegel das nächste Mal genauso aussieht wie in echt?`,
      [text("Es dauert ", num(wait, { width: 3, mistakes: [mk(wait + 360, "Es gibt schon früher eine Zeit, zu der die Uhr gespiegelt gleich aussieht.")] }), " Minuten.")],
      "Bei welchen Zeigerstellungen ändert das Spiegeln nichts? Welche davon kommt als nächste?",
      `Gleich sieht die Uhr nur um 6:00 und um 12:00 Uhr aus.; Von ${realTime} Uhr bis ${nextSame}:00 Uhr sind es ${wait} Minuten.`));
  }
  return withNext({ intro: [text(`${who} schaut in einen Spiegel und sieht darin eine Uhr. Die Uhr unten zeigt, was ${who} im Spiegel sieht.`)], steps },
    "Rechne 12:00 Uhr minus die Zeit der Spiegeluhr, Stunden und Minuten zusammen.", "Stell dir die Zeiger an der senkrechten Mittellinie gespiegelt vor.");
}

// ===========================================================================
// knobel-falten-schneiden

/** Bild: Blatt, einmal gefaltet, zweimal gefaltet */
function foldPicture(): Content {
  const box = (x: number, y: number, w: number, h: number): FigureItem => ({ k: "polygon", points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill: true });
  return figure([
    box(0, 0, 4, 4), seg([2, 0], [2, 4], { dashed: true, color: "coral" }),
    box(6, 0, 2, 4), seg([6, 2], [8, 2], { dashed: true, color: "coral" }),
    box(10, 0, 2, 2),
  ], { margin: 0.6, grid: false });
}

function faltenSchneidenRaw(level: Level, rng: Rng): Draft {
  /** Welche Lochzahl kann nach f Faltungen nicht entstehen? Nur Vielfache von 2^f sind möglich. */
  const impossibleStep = (f: number): Step => {
    const lagen = 2 ** f;
    const goods = sample(rng, [1, 2, 3, 4, 5], 3).map((k) => k * lagen);
    const bad = (2 * randInt(rng, 1, 4) + 1) * (lagen / 2);
    const options = shuffle(rng, [...goods, bad]).map((v) => `${v} Löcher`);
    const answer = options.indexOf(`${bad} Löcher`);
    return step(`Ein Blatt wird ${f}-mal gefaltet. Dann schneidet jemand Löcher, keines auf einer Falte. Welche Anzahl kann nach dem Aufklappen nicht herauskommen?`,
      [{ t: "choice", options, answer: [answer], mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: `Diese Anzahl geht: Teile sie durch die Zahl der Lagen, dann weißt du, wie viele Löcher geschnitten wurden.` })) }],
      "Wie viele Löcher entstehen aus einem einzigen Schnitt? Was folgt für jede mögliche Anzahl?",
      `Jeder Schnitt geht durch ${lagen} Lagen und macht ${lagen} Löcher.; Die Anzahl ist immer ein Vielfaches von ${lagen}.; ${bad} ist kein Vielfaches von ${lagen}.`);
  };

  /** Umkehrfrage: nur die Lochzahl ist bekannt, alle Paare aus Faltungen und Schnitten suchen */
  const reverseStep = (total: number): Step => {
    const pairs: Pt[] = [];
    for (let n = 1; total % 2 ** n === 0; n++) pairs.push([n, total / 2 ** n]);
    const set: Content = {
      t: "solset", pairs: true, fields: pairs.length, noEmpty: true, allLabel: false, signed: false, lead: "Paare:",
      answer: pairs, accept: pairs.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or "),
    } as Content;
    return {
      ...step(`Nach dem Aufklappen sind es ${total} Löcher. Es wurde mindestens einmal gefaltet. Finde alle Möglichkeiten. Schreibe (Zahl der Faltungen | geschnittene Löcher).`, [set],
        "Beginne mit einmal Falten: Wie viele Löcher muss man dann schneiden? Mache danach mit zweimal Falten weiter.",
        pairs.map(([n, k]) => `${2 ** n} Lagen · ${k} = ${total}`).join(".; ") + "."),
      hintRetry: "Die Zahl der Lagen ist 2, 4, 8, 16 und so weiter. Welche davon passen glatt in die Lochzahl?",
    };
  };
  const faltIntro = () => text("Ein Blatt wird immer in der Mitte gefaltet. Dann werden Löcher durch alle Lagen geschnitten, keines auf einer Falte, und das Blatt wird wieder aufgeklappt.");

  if (level < 3) {
    const n = level === 1 ? randInt(rng, 2, 3) : randInt(rng, 4, 6);
    const k = level === 1 ? randInt(rng, 2, 3) : randInt(rng, 2, 4);
    const total = pick(rng, level === 1 ? [12, 20, 24, 40] : [16, 48, 80]);
    return {
      intro: [faltIntro(), foldPicture()],
      steps: [
        { ...step("Wie viele Löcher hat das Blatt nach dem Aufklappen?",
          [text(`${n}-mal gefaltet und ${k} Löcher geschnitten. Es entstehen `, iGap(k * 2 ** n, [{ v: k * 2 * n, m: "Das Falten verdoppelt die Zahl der Löcher jedes Mal. Es kommen nicht immer gleich viele dazu." }], 3), " Löcher.")],
          `Wie viele Lagen Papier liegen übereinander, wenn du ${n}-mal gefaltet hast?`,
          `Nach ${n} Faltungen liegen ${2 ** n} Lagen übereinander, bei ${k} Löchern sind das ${k * 2 ** n} Löcher.`),
          hintRetry: `Nach einmal Falten liegen 2 Lagen übereinander, nach zweimal 4. Wie geht es weiter bis zu ${n} Faltungen?` },
        reverseStep(total),
        impossibleStep(level === 1 ? 3 : 4),
      ],
    };
  }

  // Stufe 3: zweimal gefaltet, Löcher im Gitter setzen
  const x = randInt(rng, 1, 3);
  const y = randInt(rng, 1, 3);
  const k3 = randInt(rng, 2, 3);
  const kinds = [
    { text: "alle genau auf die senkrechte Falte, aber nicht in die Mitte", count: 2, why: "Ein Loch auf der senkrechten Falte hat dort kein getrenntes Spiegelbild. Nur die waagerechte Falte verdoppelt es." },
    { text: "genau in die Mitte, wo sich beide Falten kreuzen", count: 1, why: "In der Mitte fallen alle Spiegelbilder auf das Loch selbst." },
    { text: "alle mitten in ein Viertel, nicht auf eine Falte", count: 4, why: "Weit weg von den Falten hat jedes Loch vier verschiedene Spiegelbilder." },
  ];
  const kind = pick(rng, kinds);
  const kn = kind.count === 1 ? 1 : k3;
  const holes: Pt[] = [[x, y], [8 - x, y], [x, 8 - y], [8 - x, 8 - y]];
  const givenIdx = randInt(rng, 0, 3);
  const given = holes[givenIdx];
  const others = holes.filter((_, i) => i !== givenIdx);
  const order = shuffle(rng, others);
  const place = order.map((pt, i) => ({
    gap: "gridpoint" as const, label: `L${i + 2}`, answer: pt, accept: others.filter((o) => o !== pt),
    distinctFrom: Array.from({ length: i }, (_, j) => j),
  }));
  const grid: Content = {
    t: "grid", cols: 8, rows: 8,
    lines: [{ from: [4, 0], to: [4, 8], extend: "line", dashed: true, label: "1. Falte" }, { from: [0, 4], to: [8, 4], extend: "line", dashed: true, label: "2. Falte" }],
    points: [{ at: given, label: "L1" }],
    place,
  };
  return {
    intro: [text("Ein quadratisches Blatt wurde zweimal gefaltet, genau an den gestrichelten Linien. Durch alle Lagen wurde ein Loch geschnitten. Dann wurde das Blatt wieder aufgeklappt. Das Loch L1 ist schon eingezeichnet.")],
    steps: [
      { ...step("Setze die drei anderen Löcher. Sie rasten auf den Gitterpunkten.", [grid],
        `Jede Falte ist wie eine Spiegelachse. Spiegle L1 zuerst an einer Falte, danach das Ergebnis an der anderen.`,
        `Das Loch L1 bei (${given[0]} | ${given[1]}) wird an der senkrechten Falte gespiegelt.; Danach werden beide Löcher an der waagerechten Falte gespiegelt.; So entstehen vier Löcher.`),
        hintRetry: `Das Loch L1 liegt ${given[0]} Kästchen von links und ${given[1]} Kästchen von oben. Wie weit sind seine Spiegelbilder vom Rand entfernt?` },
      { ...step(`Das Blatt wird wieder zweimal gefaltet. ${kn === 1 ? "Jetzt wird ein Loch geschnitten, " : `Jetzt werden ${kn} Löcher an verschiedenen Stellen geschnitten, `}${kind.text}. Wie viele Löcher hat das Blatt nach dem Aufklappen?`,
        [text("Die Zahl der Löcher ist ", iGap(kn * kind.count, [{ v: kn * 4, m: "So viele Löcher gäbe es, wenn jedes Loch vier Spiegelbilder hätte. Prüfe, ob manche Spiegelbilder zusammenfallen." }], 3), ".")],
        "Spiegle ein Loch an beiden Falten. Fällt ein Spiegelbild auf ein anderes oder auf das Loch selbst?",
        `${kind.why}; ${kn === 1 ? "Das eine Loch" : `Jedes der ${kn} Löcher`} ergibt ${kind.count} ${kind.count === 1 ? "Loch" : "Löcher"}.${kn === 1 ? "" : ` Das sind ${kn * kind.count} Löcher.`}`),
        hintRetry: "Ein Loch auf einer Falte hat dort kein getrenntes Spiegelbild. Wie viele verschiedene Stellen entstehen dann?" },
    ],
  };
}

// ===========================================================================
// knobel-achsen-zaehlen

const N = 6;
type Move = (c: Pt) => Pt;
const rot90: Move = ([x, y]) => [N - 1 - y, x];
const rot180: Move = ([x, y]) => [N - 1 - x, N - 1 - y];
const mirV: Move = ([x, y]) => [N - 1 - x, y];
const mirH: Move = ([x, y]) => [x, N - 1 - y];
const mirD: Move = ([x, y]) => [y, x];
const mirA: Move = ([x, y]) => [N - 1 - y, N - 1 - x];
const ckey = (c: Pt) => `${c[0]},${c[1]}`;

/** kleinste Figur, die die Felder enthält und unter allen Bewegungen gleich bleibt */
function closure(cells: Pt[], moves: Move[]): Pt[] {
  const all = new Map(cells.map((c) => [ckey(c), c]));
  const todo = [...cells];
  while (todo.length) {
    const c = todo.pop()!;
    for (const m of moves) { const d = m(c); if (!all.has(ckey(d))) { all.set(ckey(d), d); todo.push(d); } }
  }
  return [...all.values()];
}
const invariant = (cells: Pt[], m: Move) => { const set = new Set(cells.map(ckey)); return cells.every((c) => set.has(ckey(m(c)))); };
const axesOf = (cells: Pt[]) => [mirV, mirH, mirD, mirA].filter((m) => invariant(cells, m)).length;

/** zusammenhängende Startfigur aus n Feldern */
function blob(rng: Rng, n: number): Pt[] {
  const cells: Pt[] = [[randInt(rng, 0, N - 1), randInt(rng, 0, N - 1)]];
  while (cells.length < n) {
    const [x, y] = pick(rng, cells);
    const [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Pt[]);
    const c: Pt = [x + dx, y + dy];
    if (c[0] < 0 || c[1] < 0 || c[0] >= N || c[1] >= N || cells.some((d) => ckey(d) === ckey(c))) continue;
    cells.push(c);
  }
  return cells;
}

function achsenZaehlenRaw(level: Level, rng: Rng): Draft {
  const moves = level === 1 ? [rot180] : level === 2 ? [rot90] : [mirV, mirD];
  const { given, added, full } = retry(() => {
    const given = blob(rng, level === 1 ? randInt(rng, 5, 6) : level === 2 ? randInt(rng, 3, 4) : 3);
    const full = closure(given, moves);
    const added = full.filter((c) => !given.some((g) => ckey(g) === ckey(c)));
    if (added.length < (level === 1 ? 4 : 5) || added.length > (level === 1 ? 6 : level === 2 ? 12 : 16) || full.length > 24) return null;
    if (level < 3 && axesOf(full) !== 0) return null;
    return { given, added, full };
  });
  const free: Pt[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!given.some((g) => ckey(g) === ckey([x, y]))) free.push([x, y]);
  const grid: Content = {
    t: "grid", cols: N, rows: N, filled: given,
    ...(level < 3
      ? { points: [{ at: [3, 3] as Pt, center: true, label: "Z" }] }
      : { lines: [{ from: [3, 0] as Pt, to: [3, 6] as Pt, extend: "line" as const, dashed: true, label: "a" }, { from: [0, 0] as Pt, to: [6, 6] as Pt, extend: "line" as const, dashed: true, color: "coral" as const, label: "b" }] }),
    shade: { gap: "shade", cells: free, answer: added.length, exact: added, mistakes: [{ count: free.length, message: "Färbe so wenige Felder wie möglich dazu." }] },
  };
  const wish = level === 1 ? "bei einer halben Drehung um Z (180°) auf sich passt" : level === 2 ? "bei einer Vierteldrehung um Z (90°) auf sich passt" : "an der Achse a und auch an der Achse b spiegelsymmetrisch ist";
  const colorStep = step(`Färbe so wenige Felder wie möglich dazu, damit die Figur ${wish}.`, [grid],
    level < 3 ? "Nimm ein gefärbtes Feld und drehe es in Gedanken um Z. Wohin kommt es?" : "Spiegle jedes gefärbte Feld an a und an b. Spiegle auch die neuen Felder wieder.",
    level < 3
      ? `Jedes gefärbte Feld braucht sein gedrehtes Feld${level === 2 ? ", und das gleich dreimal" : ""}.; Es kommen ${added.length} Felder dazu.`
      : `Jedes Feld wird an a und an b gespiegelt.; Die neuen Felder werden wieder gespiegelt, bis nichts Neues mehr kommt.; Es kommen ${added.length} Felder dazu, zusammen ${full.length}.`);
  const axes = level < 3 ? 0 : 4;
  const questionStep = step("Schau dir deine fertige Figur an. Wie viele Spiegelachsen hat sie?",
    [text("Sie hat ", iGap(axes, level < 3 ? [{ v: 2, m: "Falte die Figur in Gedanken. Liegen die Hälften wirklich genau aufeinander?" }, { v: 4, m: "Passt sie beim Drehen oder beim Falten? Falte sie an jeder Linie in Gedanken." }] : [{ v: 2, m: "Zwei Achsen hast du verlangt. Prüfe auch die waagerechte und die andere schräge Linie." }], 2), " Achsen.")],
    level < 3 ? "Falte in Gedanken: waagerecht, senkrecht und über beide Diagonalen." : "Prüfe auch die Linien, die nicht gestrichelt sind.",
    level < 3 ? "Die Figur passt beim Drehen auf sich.; Beim Falten liegt sie aber an keiner Linie genau aufeinander: Drehsymmetrie ohne Achse." : "Aus den Achsen a und b entstehen zwei weitere Achsen.; Die Figur hat 4 Achsen und passt auch bei einer Vierteldrehung auf sich.");
  const angle = level === 1 ? 180 : 90;
  const angleStep = step("Um welchen kleinsten Winkel kannst du die fertige Figur drehen, damit sie auf sich passt?",
    [text("Um ", iGap(angle, level === 3 ? [{ v: 180, m: "Es geht auch schon mit weniger. Probiere eine Vierteldrehung." }] : [{ v: 360, m: "Die volle Drehung passt immer. Gesucht ist eine kleinere." }], 3, "°"), ".")],
    "Drehe die Figur in Gedanken in Vierteln. Wann sieht sie wieder genauso aus?",
    level === 3 ? "Zwei Achsen erzeugen eine Drehung.; Hier sind sie um 45° versetzt, darum ist die Drehung 90°." : `Die Figur passt nach ${angle}° wieder auf sich.`);
  const intro = level < 3
    ? "Einige Felder sind schon gefärbt. Z ist der Mittelpunkt des Gitters."
    : "Einige Felder sind schon gefärbt. Zwei Achsen sind eingezeichnet: a steht senkrecht, b läuft schräg.";
  const first = level === 1
    ? ["Wird die fertige Figur auch eine Spiegelachse haben?", ["Ja, ganz sicher", "Nein, nicht unbedingt"], 1] as const
    : level === 2
      ? ["Muss eine Figur, die man um 90° drehen kann, eine Achse haben?", ["Ja, muss sie", "Nein, muss sie nicht"], 1] as const
      : ["Du verlangst zwei Achsen. Wie viele Achsen hat die Figur am Ende?", ["Genau zwei", "Mehr als zwei", "Nur eine"], 1] as const;
  return {
    intro: [text(intro)],
    steps: [
      step(`Vermute zuerst: ${first[0]}`, [{ t: "choice", options: [...first[1]], answer: [first[2]], free: true }], "Hier zählt deine Vermutung. Du prüfst sie gleich.", "Im nächsten Schritt siehst du, was stimmt."),
      colorStep, questionStep, ...(level === 1 ? [] : [angleStep]),
    ],
  };
}

// ===========================================================================

const faltenSchneiden = (level: Level, rng: Rng) => withNext(faltenSchneidenRaw(level, rng),
  "Zähle, wie viele Lagen Papier nach dem Falten übereinanderliegen. Jeder Schnitt geht durch alle Lagen.", "Zähle die Lagen nach jeder Faltung und vergleiche mit den Aussagen.");
const achsenZaehlen = (level: Level, rng: Rng) => withNext(achsenZaehlenRaw(level, rng),
  "Gehe Feld für Feld vor: Wohin kommt ein gefärbtes Feld beim Drehen oder Spiegeln?", "Prüfe die fertige Figur durch Drehen und durch Falten.");

export const k6Knobel5Blocks: BlockDef[] = [
  block("knobel-symmetrie-woerter", ALL, symmetrieWoerter),
  block("knobel-uhr-spiegel", ALL, uhrSpiegel),
  block("knobel-falten-schneiden", ALL, faltenSchneiden),
  block("knobel-achsen-zaehlen", ALL, achsenZaehlen),
];
