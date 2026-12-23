// Klasse 9 · Kapitel 1 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu Quadratwurzeln.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Aufbau: erst vermuten (ohne Wertung), dann am Bild oder offen mit Bedingungsprüfung.

import type { BlockDef, Content, GridPointGap, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { blk, choiceFixed, distinctN, fd, num, pick, randInt, shuffle, stepW, text } from "./util-k9-k1";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";
import { withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;
const isSq = (n: number) => Number.isInteger(n) && n >= 0 && sq(Math.round(Math.sqrt(n))) === n;

/** Vermutung ohne Wertung: jede Wahl zählt */
const guess = (options: string[]): Content => ({ t: "choice", options, answer: [0], free: true });

/** Textzeile mit einer Termlücke (Variable var) */
const termLine = (before: string, answer: string, variable: string, mistakes: { term: string; message: string }[], after = ""): Content => ({
  t: "text", parts: [before, { gap: "term", answer, vars: [variable], mistakes }, after],
});

/** Lösungsmengen-Feld für Zahlenpaare mit Bedingung (x und y) */
const pairSet = (answer: Pt[], accept: string, lead = "(a | b)"): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, noEmpty: true, allLabel: false, accept, lead,
});

// ===========================================================================
// knobel-wurzel-gitter: Schräge Quadrate auf dem Gitter

const MOEGLICH = [2, 5, 8, 10, 13, 17, 18, 20];
const UNMOEGLICH = [3, 6, 7, 11, 12, 14, 15, 19, 21, 22, 23];

/** Gitterpunkte (Versatz zu A) im Abstand √area: alle Lagen, gerade, diagonal und schräg */
const offsets = (area: number): Pt[] => {
  const r = Math.floor(Math.sqrt(area));
  const out: Pt[] = [];
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (x * x + y * y === area) out.push([x, y]);
  return out;
};

/** Bild eines schrägen Quadrats mit Seite (a nach rechts, b nach oben) */
function squarePicture(a: number, b: number): Content {
  const n = a + b + 2;
  const p = (x: number, y: number): Pt => [x + b + 1, n - 1 - y];
  return { t: "grid", cols: n, rows: n, polygons: [{ points: [p(0, 0), p(a, b), p(a - b, a + b), p(-b, a)] }] };
}

const gitterSumme = (n: number) => {
  for (let a = 0; a * a <= n; a++) {
    const b = Math.round(Math.sqrt(n - a * a));
    if (a <= b && a * a + b * b === n) return `${a}² + ${b}²`;
  }
  return "";
};

function gitter(level: Level, rng: Rng) {
  const [a, b] = pick(rng, level === 1
    ? [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]]
    : level === 2
      ? [[2, 4], [4, 2], [1, 4], [4, 1], [2, 5], [5, 2], [1, 5], [5, 1]]
      : [[2, 5], [5, 2], [3, 5], [5, 3], [1, 6], [6, 1], [3, 4], [4, 3]]) as [number, number];
  const area = a * a + b * b;
  const frame = sq(a + b);
  const steps: Step[] = [];

  steps.push(stepW(
    "Dieses Quadrat liegt schräg auf dem Gitter. Wie viele Kästchen ist es groß?",
    [squarePicture(a, b), text("Das Quadrat ist ", num(area, { width: 3, mistakes: [
      { value: frame, message: "Das ist das große gerade Quadrat außen herum. Die vier Ecken gehören nicht dazu." },
      { value: frame - a * b, message: "Außen herum liegen vier Dreiecke, nicht nur zwei." },
      { value: frame - 4 * a * b, message: "Jedes Eck-Dreieck ist nur ein halbes Rechteck." },
    ] }), " Kästchen groß.")],
    "Kästchen zählen geht schlecht. Zeichne in Gedanken ein gerades Quadrat außen herum. Was bleibt an den Ecken übrig?",
    `Großes Quadrat minus vier Dreiecke: ${frame} − ${2 * a * b} = ${area}.`,
    [
      wl("Rahmen legen", `Das gerade Quadrat außen herum hat die Seite ${a + b}.`, `${a + b} · ${a + b} = ${frame}`),
      wl("Ecken abziehen", "An den Ecken liegen vier rechtwinklige Dreiecke. Zwei davon ergeben zusammen ein Rechteck.", `${frame} − 2 · ${a} · ${b} = ${area}`),
      wl("Kurzer Weg", "Die Fläche ist auch die Summe der Quadrate über den beiden Schritten der Seite.", `${a}² + ${b}² = ${area}`),
    ],
  ));

  // Jetzt selbst bauen: Punkt B setzen, die Seite ist AB
  const R = level === 1 ? 4 : level === 2 ? 6 : 8;
  const size = 2 * R;
  const A: Pt = [R, R];
  const at = ([x, y]: Pt): Pt => [A[0] + x, A[1] + y];
  const place = (label: string, list: Pt[], other: number | undefined, mistakes: { at: Pt; message: string }[]): GridPointGap => ({
    gap: "gridpoint", label, answer: at(list[0]), accept: list.slice(1).map(at),
    ...(other === undefined ? {} : { distinctFrom: [other] }),
    ...(mistakes.length ? { mistakes } : {}),
  });
  if (level === 1) {
    const target = pick(rng, [5, 10, 13, 17].filter((v) => v !== area));
    const list = shuffle(rng, offsets(target));
    const [p, q] = list.find(([x, y]) => x > 0 && y < 0)!;
    const r = Math.floor(Math.sqrt(target));
    steps.push(stepW(
      `Jetzt baust du selbst. Setze den Punkt B so, dass das Quadrat mit der Seite AB genau ${target} Kästchen groß ist.`,
      [{ t: "grid", cols: size, rows: size, points: [{ at: A, label: "A" }], place: [place("B", list, undefined, [
        { at: at([r, 0]), message: `Mit dieser Seite ist das Quadrat ${r * r} Kästchen groß. Versuche eine schräge Seite.` },
      ])] }],
      "Die Fläche setzt sich aus zwei Quadratzahlen zusammen: eine für den Schritt zur Seite, eine für den Schritt nach oben.",
      `${target} = ${gitterSumme(target)}: Gehe von A aus ${Math.abs(p)} Kästchen zur Seite und ${Math.abs(q)} nach oben.`,
      [wl("Zwei Quadratzahlen suchen", "Die Fläche ist a² + b², wobei a und b die Schritte von A nach B sind.", `${target} = ${gitterSumme(target)}`)],
    ));
  } else {
    const straight = level === 2 ? 25 : 50;
    const all = offsets(straight);
    const first = shuffle(rng, all.filter(([x, y]) => (level === 2 ? x * y === 0 : Math.abs(x) === Math.abs(y))));
    const second = shuffle(rng, all.filter(([x, y]) => (level === 2 ? x * y !== 0 : Math.abs(x) !== Math.abs(y))));
    const kindB = level === 2 ? "Die Seite AB liegt gerade auf einer Gitterlinie" : "Die Seite AB läuft genau diagonal durch die Kästchen";
    const kindC = level === 2 ? "die Seite AC liegt schräg" : "die Seite AC läuft nicht diagonal";
    steps.push(stepW(
      `Zwei verschiedene Quadrate, beide genau ${straight} Kästchen groß. Setze B und C. ${kindB}, ${kindC}.`,
      [{ t: "grid", cols: size, rows: size, points: [{ at: A, label: "A" }], place: [place("B", first, undefined, []), place("C", second, 0, [])] }],
      "Jede Fläche ist die Summe zweier Quadratzahlen: eine für den Schritt zur Seite, eine für den Schritt nach oben. Auch 0 ist eine Quadratzahl.",
      level === 2 ? "25 = 0² + 5² und 25 = 3² + 4²." : "50 = 5² + 5² und 50 = 1² + 7².",
      [wl("Zwei Zerlegungen", `${straight} lässt sich auf zwei Arten in zwei Quadratzahlen zerlegen.`, ...(level === 2 ? ["25 = 0² + 5²", "25 = 3² + 4²"] : ["50 = 5² + 5²", "50 = 1² + 7²"])),
        wl("Staunen", "Die Seiten sehen ganz verschieden aus, die Quadrate sind trotzdem gleich groß.")],
    ));
  }

  if (level >= 2) {
    const right = sample(rng, MOEGLICH, level === 2 ? 2 : 3);
    const wrong = sample(rng, UNMOEGLICH, 3);
    steps.push(stepW(
      "Welche Flächen (in Kästchen) kann ein Quadrat haben, dessen Ecken auf Gitterpunkten liegen? Wähle alle aus.",
      [multiChoiceM(rng, right.map((n) => `Fläche ${n}`), wrong.map((n) => `Fläche ${n}`), (option) => {
        const n = Number(option.replace("Fläche ", ""));
        return `Prüfe ${n}: Gibt es zwei der Zahlen 0, 1, 4, 9, 16, … mit der Summe ${n}?`;
      })],
      "Wie kamen die Flächen eben zustande? Schreibe die ersten Quadratzahlen auf und bilde Summen.",
      `Möglich sind ${right.map((n) => `${n} = ${gitterSumme(n)}`).join(", ")}. Bei ${wrong.join(", ")} gibt es keine solche Summe.`,
      [
        wl("Fläche als Summe", "Jedes Gitterquadrat hat die Fläche a² + b², wobei a und b ganze Zahlen sind (auch 0 ist erlaubt)."),
        wl("Möglich", "Diese Flächen lassen sich als Summe zweier Quadratzahlen schreiben:", ...right.map((n) => `${n} = ${gitterSumme(n)}`)),
        wl("Nicht möglich", `Für ${wrong.join(", ")} gibt es keine zwei Quadratzahlen mit dieser Summe.`),
      ],
    ));
  }

  if (level === 3) {
    const n = pick(rng, [3, 6, 7]);
    const right = `Keine zwei Quadratzahlen ergeben zusammen ${n}, und jede Gitterfläche ist so eine Summe.`;
    steps.push(stepW(
      `Warum gibt es kein Gitterquadrat mit der Fläche ${n}? Welche Begründung stimmt?`,
      [choiceM(rng, right, [
        `${n} ist keine Quadratzahl, und jede Fläche eines Gitterquadrats ist eine Quadratzahl.`,
        `Die Seite wäre √${n}, und eine Seite zwischen Gitterpunkten ist immer eine ganze Zahl.`,
        `${n} ist zu klein, denn schräge Quadrate sind erst ab 8 Kästchen Fläche möglich.`,
      ], (option) => option.startsWith(`${n} ist keine`)
        ? "Die Fläche 5 ist auch keine Quadratzahl, und es gibt ein Gitterquadrat dazu."
        : option.startsWith("Die Seite wäre")
          ? "Schräge Seiten sind oft keine ganzen Zahlen: Das Quadrat mit der Fläche 5 hat die Seite √5."
          : "Auch die Fläche 2 ist klein, und es gibt ein Gitterquadrat dazu.", 4)],
      "Denke an die Flächen, die du gebaut hast. Wie sind sie aus ganzen Zahlen entstanden?",
      right,
      [
        wl("Fläche aufschreiben", "Die Fläche eines Gitterquadrats ist a² + b² mit ganzen Zahlen a und b."),
        wl("Summen prüfen", `Die kleinen Summen sind 0 + 1 = 1, 1 + 1 = 2, 0 + 4 = 4, 1 + 4 = 5, 4 + 4 = 8. Die ${n} kommt nicht vor.`),
      ],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-wurzel-quadratzahl: Kann das eine Quadratzahl sein?

const BAD_END = [2, 3, 7, 8];
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function quadratzahl(level: Level, rng: Rng) {
  const steps: Step[] = [];

  if (level === 3) {
    steps.push(stepW(
      "Wie viele Nullen kann eine Quadratzahl am Ende haben? Wähle alle aus.",
      [{ t: "choice", multiple: true, options: ["genau 1", "genau 2", "genau 3", "genau 4", "genau 5", "genau 6"], answer: [1, 3, 5] }],
      "Quadriere ein paar Zahlen mit Nullen am Ende: 10, 30, 100, 500. Was fällt dir auf?",
      "Eine Quadratzahl hat immer eine gerade Anzahl von Endnullen.",
      [wl("Beispiele", "Jede Null der Grundzahl wird beim Quadrieren zu zwei Nullen.", "30² = 900", "500² = 250 000", "1 000² = 1 000 000")],
    ));
  } else {
    steps.push(stepW(
      "Auf welche Ziffern kann eine Quadratzahl enden? Wähle alle aus.",
      [{ t: "choice", multiple: true, options: DIGITS, answer: [0, 1, 4, 5, 6, 9] }],
      "Die letzte Ziffer von n² hängt nur von der letzten Ziffer von n ab. Wie viele Fälle musst du also prüfen?",
      "Quadratzahlen enden nur auf 0, 1, 4, 5, 6 oder 9.",
      [wl("Alle zehn Fälle", "Es genügt, die Zahlen 0 bis 9 zu quadrieren.", "0² = 0, 1² = 1, 2² = 4, 3² = 9, 4² = 16", "5² = 25, 6² = 36, 7² = 49, 8² = 64, 9² = 81")],
    ));
  }

  const range: [number, number] = level === 1 ? [12, 31] : level === 2 ? [33, 99] : [101, 299];
  let r = randInt(rng, range[0], range[1]);
  if (r % 10 === 0) r += 1;
  const square = sq(r);
  // zwei Zahlen mit möglicher Endziffer (keine Quadrate), zwei mit unmöglicher, alle in der Nähe
  // die Nachbar-Quadrate der Ablenker dürfen die gesuchte Grundzahl r nicht nennen
  const low = (v: number) => Math.floor(Math.sqrt(v));
  const near = () => {
    for (;;) {
      const k = Math.min(range[1], Math.max(range[0], r + randInt(rng, -6, 6)));
      const v = sq(k) + pick(rng, [-20, -10, 10, 20]);
      if (!isSq(v) && low(v) !== r && low(v) !== r - 1) return v;
    }
  };
  const good = distinctN(2, near, (v) => v);
  const bad = distinctN(4 - good.length, () => {
    const k = Math.min(range[1], Math.max(range[0], r + randInt(rng, -6, 6)));
    return Math.floor(sq(k) / 10) * 10 + pick(rng, BAD_END);
  }, (v) => v);
  const others = [...good, ...bad].sort((p, q) => p - q);
  steps.push(stepW(
    "Genau eine dieser Zahlen ist eine Quadratzahl. Welche? Ohne Taschenrechner.",
    [choiceM(rng, fd(square), others.map(fd), (option) => {
      const v = others.find((x) => fd(x) === option)!;
      return BAD_END.includes(v % 10)
        ? `Schau auf die letzte Ziffer von ${fd(v)}.`
        : `Die letzte Ziffer passt, aber das genügt nicht. Zwischen welchen Quadratzahlen liegt ${fd(v)}?`;
    }, 5)],
    "Sortiere zuerst nach der letzten Ziffer aus. Bei den übrigen Zahlen hilft das Quadrat einer Zahl in der Nähe.",
    `${bad.map(fd).join(" und ")} scheiden wegen der letzten Ziffer aus, ${good.map(fd).join(" und ")} liegen zwischen zwei Quadratzahlen. Übrig bleibt ${fd(square)}.`,
    [
      wl("Endziffern aussortieren", `Auf ${[...new Set(bad.map((v) => v % 10))].join(" und ")} endet keine Quadratzahl.`),
      wl("Übrige prüfen", "Vergleiche mit den Quadratzahlen in der Nähe.", ...good.map((v) => `${low(v)}² = ${fd(sq(low(v)))}, ${low(v) + 1}² = ${fd(sq(low(v) + 1))}`)),
      wl("Treffer", `Nur ${fd(square)} bleibt übrig. Das ist die Quadratzahl.`),
    ],
  ));

  const twin = Math.floor(r / 10) * 10 + ((10 - (r % 10)) % 10);
  steps.push(stepW(
    `Welche Zahl wurde quadriert, um ${fd(square)} zu erhalten? Überlege, rechne nicht alles durch.`,
    [text("", num(r, { width: 4, mistakes: [
      { value: twin, message: "Die letzte Ziffer passt, aber die Größe nicht. Rechne die Probe." },
    ] }), `² = ${fd(square)}`)],
    "Zwischen welchen Zehnerzahlen liegt die gesuchte Zahl? Und welche Endziffern kann sie haben?",
    `${r}² = ${fd(square)}.`,
    [
      wl("Größe eingrenzen", `Die Zahl liegt zwischen ${Math.floor(r / 10) * 10} und ${Math.floor(r / 10) * 10 + 10}.`, `${Math.floor(r / 10) * 10}² = ${fd(sq(Math.floor(r / 10) * 10))}`, `${Math.floor(r / 10) * 10 + 10}² = ${fd(sq(Math.floor(r / 10) * 10 + 10))}`),
      wl("Endziffer nutzen", `${fd(square)} endet auf ${square % 10}. Nur wenige Ziffern ergeben das beim Quadrieren.`),
      wl("Probe", "Rechne den passenden Kandidaten nach.", `${r}² = ${fd(square)}`),
    ],
  ));
  return { steps };
}

// ===========================================================================
// knobel-wurzel-summe: Wurzelsumme

function summe(level: Level, rng: Rng) {
  const k = level === 1 ? pick(rng, [4, 5]) : level === 2 ? pick(rng, [6, 7]) : pick(rng, [10, 11, 12, 13, 14]);
  const m = pick(rng, level === 1 ? [2, 3, 5, 6, 7, 10, 11, 13, 14, 15] : level === 2 ? [2, 3, 5, 6, 7, 10, 11, 13, 14, 15] : [2, 3, 5]);
  const N = k * k * m;
  const all: Pt[] = Array.from({ length: Math.floor(k / 2) }, (_, i) => [sq(i + 1) * m, sq(k - i - 1) * m] as Pt);
  const accept = `sqrt(x) + sqrt(y) = sqrt(${N}) and x >= 1 and y >= x`;
  const roots = ([a, b]: Pt) => `√${a} + √${b} = ${a / m === 1 ? "" : Math.sqrt(a / m)}√${m} + ${Math.sqrt(b / m)}√${m} = ${k}√${m} = √${N}`;
  const wayFor = (pairs: Pt[]) => [
    wl("Teilweise die Wurzel ziehen", "Zerlege die Zahl unter der Wurzel in eine Quadratzahl und einen Rest.", `√${N} = √(${k * k} · ${m}) = ${k}√${m}`),
    wl("Aufteilen", `Teile die ${k} Stück √${m} auf zwei Wurzeln auf. Aus i√${m} wird wieder √(i² · ${m}).`, ...pairs.map(roots)),
  ];
  const steps: Step[] = [stepW(
    `√a + √b = √${N} mit natürlichen Zahlen a und b. ${N} ist keine Quadratzahl. Geht das trotzdem? Vermute zuerst.`,
    [guess(["Ja, das geht.", "Nein, das geht nicht."])],
    "Hier gibt es kein Richtig oder Falsch. Entscheide nach deinem Gefühl.",
    "Ob es geht, findest du im nächsten Schritt heraus.",
    [wl("Vermutung", "Hier gibt es kein Falsch. Im nächsten Schritt prüfst du, ob deine Vermutung stimmt.")],
  )];

  if (level < 3) {
    const sols = level === 1 ? all : all.slice(0, 2);
    const find = stepW(
      `Finde ${sols.length === 2 ? "zwei verschiedene" : ""} Zahlenpaare (a | b) mit natürlichen Zahlen a ≤ b und √a + √b = √${N}.`,
      [pairSet(sols, accept)],
      `Kannst du aus √${N} teilweise die Wurzel ziehen? Was bleibt unter der Wurzel stehen?`,
      `Zum Beispiel (${sols[0][0]} | ${sols[0][1]}).`,
      wayFor(sols),
    );
    find.hintRetry = `√${N} ist ${k} mal √${m}. Wie kannst du ${k} Stück auf zwei Wurzeln verteilen?`;
    steps.push(find);
  }
  if (level >= 2) {
    const count = stepW(
      `Wie viele solche Paare mit a ≤ b gibt es für √a + √b = √${N} insgesamt?`,
      [text("Es gibt ", num(all.length, { width: 2, mistakes: [
        { value: k - 1, message: "Du hast manche Paare doppelt gezählt. Es soll a ≤ b gelten." },
        { value: 1, message: "Es gibt mehr als eins. Verteile die Wurzeln anders." },
      ] }), " Paare.")],
      `Schreibe √${N} als Vielfaches einer kleineren Wurzel. Auf wie viele Arten kannst du das Vielfache teilen?`,
      `Es sind ${all.length} Paare: ${all.map(([a, b]) => `(${a} | ${b})`).join(", ")}.`,
      wayFor(all),
    );
    steps.push(count);
  }
  if (level === 3) {
    const right = sample(rng, [49, 72, 45, 80, 75, 98, 48, 63], 3);
    const wrong = sample(rng, [30, 42, 70, 35, 66, 15, 21, 33], 3);
    steps.push(stepW(
      "Für welche Zahlen n gibt es natürliche Zahlen a und b mit √a + √b = √n? Wähle alle aus.",
      [multiChoiceM(rng, right.map((n) => `n = ${n}`), wrong.map((n) => `n = ${n}`), (option) => {
        const n = Number(option.replace("n = ", ""));
        return `Prüfe n = ${n}: Steckt in ${n} ein Quadratfaktor, oder ist ${n} selbst eine Quadratzahl?`;
      })],
      `Was war bei ${N} das Besondere? Zerlege jede Zahl in Faktoren.`,
      "Es geht, wenn n eine Quadratzahl ist oder einen Quadratfaktor wie 4, 9, 16 oder 25 enthält.",
      [wl("Quadratfaktor suchen", "Nur dann kann man die Wurzel in mehrere gleiche Wurzeln zerlegen.", ...right.map((n) => {
        const f = [7, 6, 5, 4, 3, 2].find((q) => n % (q * q) === 0)!;
        return `${n} = ${f * f} · ${n / (f * f)}`;
      })), wl("Ohne Quadratfaktor", `${wrong.join(", ")} haben keinen Quadratfaktor und sind keine Quadratzahlen.`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-wurzel-zwischen: Wurzel-Zwischenstopp

/** n × n Quadrat, außen herum der Winkelhaken bis (n + 1) × (n + 1) */
function hakenBild(n: number): Content {
  const s = n + 1;
  return {
    t: "figure", width: s + 2, height: s + 2, grid: true,
    items: [
      { k: "polygon", points: [[1, 1], [s + 1, 1], [s + 1, s + 1], [1, s + 1]], fill: "coral" },
      { k: "polygon", points: [[1, 2], [n + 1, 2], [n + 1, s + 1], [1, s + 1]], fill: "accent", label: "n²" },
    ],
  };
}

function zwischen(level: Level, rng: Rng) {
  const n = level === 1 ? randInt(rng, 3, 7) : level === 2 ? randInt(rng, 12, 30) : randInt(rng, 6, 19);
  const count = (gapAnswer: number) => text("Es sind ", num(gapAnswer, { width: 4, mistakes: [
    { value: gapAnswer + 1, message: "Beide Grenzen gehören nicht dazu. Prüfe die Randzahlen." },
    { value: gapAnswer + 2, message: "Beide Grenzen gehören nicht dazu. Zähle nur die Zahlen dazwischen." },
  ] }), " Zahlen.");
  const countWorked = (k: number) => [
    wl("Grenzen quadrieren", `Aus ${k} < √x < ${k + 1} folgt ${k}² < x < ${k + 1}².`, `${k}² = ${fd(sq(k))}`, `${k + 1}² = ${fd(sq(k + 1))}`),
    wl("Zählen", "Beide Grenzen gehören nicht dazu.", `${fd(sq(k + 1))} − ${fd(sq(k))} − 1 = ${fd(2 * k)}`),
  ];
  const countStep = (k: number, instruction: string, hint: string, show: boolean) => stepW(
    instruction,
    [...(show ? [hakenBild(k)] : []), count(2 * k)],
    hint,
    `Von ${fd(sq(k) + 1)} bis ${fd(sq(k + 1) - 1)} sind es ${fd(2 * k)} Zahlen.`,
    countWorked(k),
  );
  const steps: Step[] = [];

  if (level === 1) {
    steps.push(countStep(n, `Wie viele natürliche Zahlen x erfüllen ${n} < √x < ${n + 1}? Das Bild zeigt ein Quadrat mit ${n}² Kästchen und eins mit ${n + 1}² Kästchen.`,
      "Jede Zahl zwischen den beiden Flächen ist eine passende Zahl x. Schau dir den farbigen Streifen an.", true));
    const big = pick(rng, [20, 30, 50, 100, 200]);
    const s = countStep(big, `Und wie viele natürliche Zahlen x erfüllen ${big} < √x < ${big + 1}? Zeichnen lohnt sich nicht mehr.`,
      "Wie ist der Streifen im Bild gebaut? Wie lang sind seine beiden Arme?", false);
    s.hintShow = [hakenBild(5)];
    steps.push(s);
  } else if (level === 2) {
    const s = countStep(n, `Wie viele natürliche Zahlen x erfüllen ${n} < √x < ${n + 1}?`,
      "Stell dir zwei Quadrate vor, eins in der Ecke des anderen. Wie groß ist der Streifen dazwischen?", false);
    s.hintShow = [hakenBild(4)];
    steps.push(s);
    const m = randInt(rng, 31, 90);
    const total = sq(m) + sq(m + 1);
    const back = stepW(
      `Jetzt rückwärts. Zwischen √x = n und √x = n + 1 liegen wieder einige natürliche Zahlen x. Die kleinste und die größte davon ergeben zusammen ${fd(total)}. Wie groß ist n?`,
      [text("n = ", num(m, { width: 3, mistakes: [
        { value: m - 1, message: "Prüfe: Bestimme bei deinem n die kleinste und die größte Zahl und addiere sie." },
        { value: m + 1, message: "Prüfe: Bestimme bei deinem n die kleinste und die größte Zahl und addiere sie." },
      ] }))],
      "Schreibe die kleinste und die größte Zahl mit n auf. Zwischen welchen Quadratzahlen liegen sie?",
      `n = ${m}, denn ${fd(sq(m) + 1)} + ${fd(sq(m + 1) - 1)} = ${fd(total)}.`,
      [wl("Kleinste und größte Zahl", "Sie liegen direkt neben den beiden Grenzen.", "kleinste: n² + 1", "größte: (n + 1)² − 1"),
        wl("Summe", "Die +1 und die −1 heben sich auf.", `n² + (n + 1)² = ${fd(total)}`),
        wl("Schätzen und prüfen", "Beide Quadrate sind ungefähr halb so groß wie die Summe.", `${m}² + ${m + 1}² = ${fd(sq(m))} + ${fd(sq(m + 1))} = ${fd(total)}`)],
    );
    back.hintRetry = "Die Summe ist ungefähr doppelt so groß wie n². Schätze n und prüfe.";
    steps.push(back);
  } else {
    steps.push(countStep(n, `Wie viele natürliche Zahlen x erfüllen ${n} < √x < ${n + 1}?`,
      "Stell dir zwei Quadrate vor, eins in der Ecke des anderen. Wie groß ist der Streifen dazwischen?", false));
    const gen = (jump: number) => {
      const answer = `${2 * jump}n + ${jump * jump - 1}`;
      const term = jump === 1 ? "2n" : answer;
      const upper = jump === 1 ? "n + 1" : `n + ${jump}`;
      return stepW(
        jump === 1
          ? "Jetzt für alle Fälle auf einmal. Wie viele natürliche Zahlen x erfüllen n < √x < n + 1? Gib einen Term mit n an."
          : `Und wie viele natürliche Zahlen x erfüllen n < √x < ${upper}? Gib einen Term mit n an.`,
        [termLine("Es sind ", term, "n", [
          { term: jump === 1 ? "2n + 1" : `${2 * jump}n + ${jump * jump}`, message: "Beide Grenzen gehören nicht dazu. Prüfe mit n = 1." },
          ...(jump === 1 ? [] : [{ term: `${2 * jump}n`, message: "Prüfe mit n = 1: Zähle die Zahlen wirklich." }]),
        ], " Zahlen.")],
        jump === 1 ? "Quadriere beide Grenzen und ziehe sie voneinander ab. Eine Grenze zählt nicht mit." : `Die Grenzen sind n² und (${upper})². Löse die Klammer auf.`,
        `Es sind (${upper})² − n² − 1 = ${term}.`,
        [wl("Term aufstellen", "Die Zahlen liegen zwischen den quadrierten Grenzen, ohne die Grenzen selbst.", `(${upper})² − n² − 1 = ${term}`),
          wl("Probe", "Setze eine kleine Zahl ein.", `n = 1: ${sq(1 + jump) - 2} Zahlen`)],
      );
    };
    steps.push(gen(1));
    steps.push(gen(pick(rng, [2, 3])));
  }
  return { steps };
}

// ===========================================================================
// knobel-wurzel-quadrat: Wann gilt √(x²) = x? (Trugbeweise)

/** Trugbeweis: das Kind tippt die falsche Zeile an */
const proofStep = (claim: string, allLines: string[], allWrong: number, allHints: string[], explanation: string, worked: WorkedLine[], from = 0): Step => {
  const lines = allLines.slice(from), wrong = allWrong - from, hints = allHints.slice(from);
  const s = stepW(
    `Ein „Beweis“ für ${claim}. Irgendwo steckt ein Fehler. Tippe die falsche Zeile an.`,
    [choiceFixed(lines, wrong, Object.fromEntries(lines.map((_, i) => [i, hints[i]]).filter((_, i) => i !== wrong)))],
    "Rechne in jeder Zeile beide Seiten einzeln aus. Wo sind links und rechts plötzlich nicht mehr gleich?",
    explanation,
    worked,
  );
  return s;
};

/**
 * Kette aus fünf Gleichungen von −k nach k (oder zurück). Genau eine Zeile wechselt den Wert, sie liegt in der Mitte.
 * Auch in richtigen Zeilen taucht ein Minus auf oder verschwindet.
 */
function signChain(k: number, forward: boolean, rng: Rng): { lines: string[]; wrong: number } {
  const negative = [`−√${k * k}`, `−√(${k}²)`, `−√((−${k})²)`];
  const positive = [`−(−${k})`, `√((−${k})²)`, `√${k * k}`, `√(${k}²)`];
  const minus = (t: string) => t.split("−").length - 1;
  for (;;) {
    const head = randInt(rng, 2, 4); // Anzahl der Terme mit negativem Wert
    const terms = [`−${k}`, ...shuffle(rng, negative).slice(0, head - 1), ...shuffle(rng, positive).slice(0, 5 - head), `${k}`];
    if (!forward) terms.reverse();
    const lines = terms.slice(1).map((t, i) => `${terms[i]} = ${t}`);
    const wrong = forward ? head - 1 : 5 - head;
    const [l, r] = [terms[wrong], terms[wrong + 1]];
    const onlySign = l === `−${r}` || r === `−${l}`;
    const trap = lines.some((_, i) => i !== wrong && minus(terms[i]) !== minus(terms[i + 1]));
    if (!onlySign && trap) return { lines, wrong };
  }
}

function wurzelQuadrat(level: Level, rng: Rng) {
  const steps: Step[] = [];
  const fine = "Diese Zeile stimmt. Rechne beide Seiten aus und vergleiche.";

  if (level === 1) {
    const k = randInt(rng, 2, 15);
    const forward = rng() < 0.5; // Behauptung −k = k oder k = −k
    const chain = signChain(k, forward, rng);
    const { lines, wrong } = chain;
    const [left, right] = lines[wrong].split(" = ");
    const value = (negativeSide: boolean) => (negativeSide ? `−${k}` : `${k}`);
    steps.push(proofStep(forward ? `−${k} = ${k}` : `${k} = −${k}`, lines, wrong, lines.map(() => fine),
      "Eine Wurzel ist nie negativ. Ein Minus vor der Wurzel bleibt aber stehen.",
      [wl("Jede Zeile ausrechnen", "Nur in einer Zeile kommt links etwas anderes heraus als rechts.", `links: ${left} = ${value(forward)}`, `rechts: ${right} = ${value(!forward)}`),
        wl("Fehler", `Links steht eine ${forward ? "negative" : "positive"} Zahl, rechts eine ${forward ? "positive" : "negative"}. Das kann nicht gleich sein.`)]));
    const negative = sample(rng, [-2, -3, -4, -5, -6, -7, -8, -9, -12], 2);
    const positive = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2);
    const label = (x: number) => `x = ${fd(x)}`;
    steps.push(stepW(
      "Für welche dieser Zahlen gilt √(x²) = −x? Wähle alle aus.",
      [multiChoiceM(rng, [...negative, 0].map(label), positive.map(label), (option) => {
        const x = Number(option.replace("x = ", "").replace("−", "-"));
        return `Setze ${fd(x)} ein: Rechne √(x²) und −x einzeln aus. Kommt dasselbe heraus?`;
      })],
      "Setze jede Zahl links und rechts ein. Vergiss keine: Prüfe auch die Zahlen, bei denen du dir sicher bist.",
      "√(x²) = −x gilt für alle negativen Zahlen und auch für 0.",
      [wl("Negative Zahlen", "−x ist dann positiv, so wie die Wurzel.", `x = ${fd(negative[0])}: √(x²) = ${-negative[0]} und −x = ${-negative[0]}`),
        wl("Die Null", "Null und ihre Gegenzahl sind dasselbe.", "x = 0: √0 = 0 und −0 = 0"),
        wl("Positive Zahlen", "Die Wurzel ist positiv, −x ist negativ.", `x = ${positive[0]}: √(x²) = ${positive[0]}, aber −x = −${positive[0]}`)],
    ));
    const c = randInt(rng, 2, 9);
    const d = c + randInt(rng, 1, 6);
    steps.push(stepW(
      `Finde alle Zahlen x mit √((x − ${c})²) = ${d}.`,
      [{ t: "solset", answer: [c - d, c + d], fields: 2, signed: true, noEmpty: true, allLabel: false, lead: "x ∈" }],
      "Welche Werte darf die Klammer haben, damit die Wurzel ihres Quadrats so groß ist?",
      `x = ${c + d} oder x = ${fd(c - d)}.`,
      [wl("Zwei Fälle", "Die Klammer darf positiv oder negativ sein.", `x − ${c} = ${d}, also x = ${c + d}`, `x − ${c} = −${d}, also x = ${fd(c - d)}`)],
    ));
  } else if (level === 2) {
    const c = randInt(rng, 4, 9);
    const d = randInt(rng, 2, c - 1);
    const p = c - d, q = c + d;
    const lines = [`(${p} − ${c})² = ${d * d} und (${q} − ${c})² = ${d * d}`, `Also gilt (${p} − ${c})² = (${q} − ${c})²`, `Also gilt ${p} − ${c} = ${q} − ${c}`, `Also gilt ${p} = ${q}`];
    steps.push(proofStep(`${p} = ${q}`, lines, 2, [fine, fine, fine, "Diese Zeile folgt richtig aus der Zeile davor. Schau weiter oben."],
      "Aus a² = b² folgt nur |a| = |b|, nicht a = b.",
      [wl("Ausrechnen", "In der falschen Zeile stehen links und rechts verschiedene Zahlen.", `${p} − ${c} = −${d}`, `${q} − ${c} = ${d}`),
        wl("Fehler", "Beim Wurzelziehen aus einem Quadrat verschwindet das Vorzeichen.", `√((${p} − ${c})²) = ${d}`)], randInt(rng, 0, 1)));
    // neue Zahlen, damit der Lösungsweg des Beweises die Antwort nicht vorwegnimmt
    const c2 = randInt(rng, 11, 19);
    let e = randInt(rng, 2, 9);
    if (e === d) e = d === 9 ? 2 : d + 1;
    const a2 = c2 - e;
    steps.push(stepW(
      "Mach es richtig, diesmal mit neuen Zahlen. Welchen Wert hat diese Wurzel?",
      [text(`√((${a2} − ${c2})²) = `, num(e, { width: 3, signed: true, mistakes: [{ value: -e, message: "Eine Wurzel ist nie negativ." }] }))],
      "Rechne zuerst die Klammer, dann das Quadrat, dann die Wurzel.",
      `√((${a2} − ${c2})²) = ${e}.`,
      [wl("Ausrechnen", "Erst quadrieren, dann die Wurzel ziehen.", `(−${e})² = ${e * e}`, `√${e * e} = ${e}`)],
    ));
    steps.push(stepW(
      `Jetzt allgemein: Wie schreibst du √((x − ${c})²) ohne Wurzel, wenn x < ${c} ist? Gib einen Term mit x an.`,
      [termLine(`Für x < ${c} gilt √((x − ${c})²) = `, `${c} - x`, "x", [{ term: `x - ${c}`, message: `Teste x = ${p}. Ist dein Term dann negativ?` }])],
      `Teste x = ${p} und x = 0. Welche Zahl kommt heraus, und wie hängt sie mit ${c} und x zusammen?`,
      `Für x < ${c} ist √((x − ${c})²) = ${c} − x.`,
      [wl("Vorzeichen prüfen", `Für x < ${c} ist x − ${c} negativ. Die Wurzel ist die Gegenzahl.`, `−(x − ${c}) = ${c} − x`)],
    ));
  } else {
    const p = randInt(rng, 2, 7);
    const q = p + pick(rng, [1, 3]);
    const s = p + q;
    const h = s / 2;
    const lines = [
      `${p}² − ${s} · ${p} = ${q}² − ${s} · ${q}`,
      `${p}² − ${s} · ${p} + ${fd(h)}² = ${q}² − ${s} · ${q} + ${fd(h)}²`,
      `(${p} − ${fd(h)})² = (${q} − ${fd(h)})²`,
      `${p} − ${fd(h)} = ${q} − ${fd(h)}`,
      `${p} = ${q}`,
    ];
    steps.push(proofStep(`${p} = ${q}`, lines, 3, [
      `Rechne beide Seiten aus: Beide ergeben ${fd(-p * q)}.`,
      "Auf beiden Seiten kommt dasselbe dazu. Das ist erlaubt.",
      "Das ist die zweite binomische Formel. Sie stimmt.",
      fine,
      "Diese Zeile folgt richtig aus der Zeile davor. Schau weiter oben.",
    ], "Aus a² = b² folgt nur |a| = |b|, nicht a = b.",
      [wl("Ausrechnen", "In der falschen Zeile stehen links und rechts verschiedene Zahlen.", `${p} − ${fd(h)} = ${fd(p - h)}`, `${q} − ${fd(h)} = ${fd(q - h)}`),
        wl("Fehler", "Die beiden Zahlen haben dasselbe Quadrat, aber verschiedene Vorzeichen.")], randInt(rng, 0, 1)));
    const a2 = randInt(rng, 2, 9);
    const gap = pick(rng, [1, 3, 5, 7].filter((g) => g !== q - p));
    const h2 = a2 + gap / 2, e = gap / 2;
    steps.push(stepW(
      "Mach es richtig, diesmal mit neuen Zahlen. Welchen Wert hat diese Wurzel?",
      [text(`√((${a2} − ${fd(h2)})²) = `, num(e, { width: 4, signed: true, decimal: true, mistakes: [{ value: -e, message: "Eine Wurzel ist nie negativ." }] }))],
      "Rechne zuerst die Klammer, dann das Quadrat, dann die Wurzel.",
      `√((${a2} − ${fd(h2)})²) = ${fd(e)}.`,
      [wl("Ausrechnen", "Die Wurzel aus dem Quadrat ist der Betrag der Klammer.", `${a2} − ${fd(h2)} = ${fd(-e)}`, `√((${fd(-e)})²) = ${fd(e)}`)],
    ));
    const c = randInt(rng, 2, 6);
    const d = c + randInt(rng, 1, 5);
    steps.push(stepW(
      `Finde alle Zahlen x mit √(x² − ${2 * c}x + ${c * c}) = ${d}.`,
      [{ t: "solset", answer: [c - d, c + d], fields: 2, signed: true, noEmpty: true, allLabel: false, lead: "x ∈" }],
      "Was steht unter der Wurzel, wenn du es als Quadrat schreibst? Welche Zahlen haben dann die gesuchte Wurzel?",
      `x = ${c + d} oder x = ${fd(c - d)}.`,
      [wl("Als Quadrat schreiben", "Unter der Wurzel steht eine binomische Formel.", `√((x − ${c})²) = ${d}`),
        wl("Zwei Fälle", "Die Klammer darf positiv oder negativ sein.", `x − ${c} = ${d}, also x = ${c + d}`, `x − ${c} = −${d}, also x = ${fd(c - d)}`)],
    ));
  }
  return { steps };
}

export const knobelK9WurzelnBlocks: BlockDef[] = [
  blk("knobel-wurzel-gitter", gitter),
  blk("knobel-wurzel-quadratzahl", quadratzahl),
  blk("knobel-wurzel-summe", summe),
  blk("knobel-wurzel-zwischen", zwischen),
  blk("knobel-wurzel-quadrat", wurzelQuadrat),
].map(withRows);
