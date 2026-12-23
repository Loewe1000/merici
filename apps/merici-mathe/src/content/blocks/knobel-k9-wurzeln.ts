// Klasse 9 · Kapitel 1 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu Quadratwurzeln.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Offene Antworten werden über eine Bedingung geprüft (accept, distinct, Lösungsmengen-Feld
// mit Bedingung). Begründungen sind eine Auswahl („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { blk, cl, distinctN, fd, num, pick, randInt, rd, stepW, text } from "./util-k9-k1";
import { choiceM, multiChoiceM, sample } from "./util-f7-k7";
import { withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;
const isSq = (n: number) => Number.isInteger(n) && n >= 0 && sq(Math.round(Math.sqrt(n))) === n;

/** Lösungsmengen-Feld für Zahlenpaare mit Bedingung (x und y) */
const pairSet = (answer: Pt[], accept: string, lead = "(a | b)"): Content => ({
  t: "solset", answer, pairs: true, fields: answer.length, noEmpty: true, allLabel: false, accept, lead,
});

// ===========================================================================
// knobel-wurzel-gitter: Schräge Quadrate auf dem Gitter

/** alle Paare (a | b) mit a² + b² = area, a ≥ 1 und b ≥ 1 */
const gitterPaare = (area: number): Pt[] => {
  const out: Pt[] = [];
  for (let a = 1; a * a < area; a++) {
    const b = Math.round(Math.sqrt(area - a * a));
    if (b >= 1 && a * a + b * b === area) out.push([a, b]);
  }
  return out;
};

const MOEGLICH = [2, 5, 8, 10, 13, 17, 18, 20];
const UNMOEGLICH = [3, 6, 7, 11, 12, 14, 15, 19, 21, 22, 23];

function gitter(level: Level, rng: Rng) {
  // Stufe 1: ein Paar mit a < b, Flächen bis 150. Stufe 2: zwei Paare bis 400. Stufe 3: drei Paare bis 1000. Ab Stufe 2 mit Taschenrechner
  const need = level;
  const unordered = (area: number) => gitterPaare(area).filter(([a, b]) => a < b);
  const pool: number[] = [];
  for (let area = 5; area <= (level === 1 ? 150 : level === 2 ? 400 : 1000); area++) {
    const ok = unordered(area).length >= need;
    if (ok) pool.push(area);
  }
  const area = pick(rng, pool);
  const sols = sample(rng, unordered(area), need);
  const accept = `x^2 + y^2 = ${area} and x >= 1 and y >= 1 and x < y`;
  const extra = " Die erste Zahl soll kleiner sein als die zweite.";
  const [a0, b0] = sols[0];

  const steps: Step[] = [
    stepW(
      `Ein Quadrat liegt schräg auf dem Gitter. Eine Seite geht a Kästchen nach rechts und b Kästchen nach oben. Das Quadrat soll genau ${area} Kästchen groß sein. ${need === 1 ? "Finde ein passendes Zahlenpaar (a | b)." : `Finde ${need === 3 ? "drei" : "zwei"} verschiedene Zahlenpaare (a | b).`}${extra}${level >= 2 ? " Du darfst den Taschenrechner benutzen." : ""}`,
      [pairSet(sols, accept)],
      `Die Seite ist die längste Seite eines rechtwinkligen Dreiecks mit den Katheten a und b. Wie groß ist das Quadrat über dieser Seite?`,
      `Zum Beispiel (${a0} | ${b0}), denn ${a0}² + ${b0}² = ${area}.`,
      [
        wl("Die Seite als Dreieck sehen", "Die Seite des Quadrats ist die längste Seite eines rechtwinkligen Dreiecks. Seine Katheten sind a und b.", `Seite² = a² + b²`),
        wl("Fläche aufstellen", `Die Fläche des Quadrats ist Seite mal Seite, also a² + b². Sie soll ${area} sein. Gesucht sind zwei Quadratzahlen mit der Summe ${area}.`),
        wl("Paar finden", "Probiere für a die Zahlen 1, 2, 3, … und prüfe, ob b² eine Quadratzahl ist.", ...sols.map(([a, b]) => `${a}² + ${b}² = ${sq(a)} + ${sq(b)} = ${area}`)),
      ],
    ),
  ];
  steps[0].hintRetry = `Schreibe die Quadratzahlen auf, die kleiner als ${area} sind. Welche zwei haben zusammen ${area}?`;

  if (level >= 2) {
    const right = sample(rng, MOEGLICH, level === 2 ? 2 : 3);
    const wrong = sample(rng, UNMOEGLICH, 3);
    steps.push(stepW(
      "Welche Flächeninhalte (in Kästchen) sind für ein Gitterquadrat möglich? Wähle alle aus. Die Seite darf auch waagerecht oder senkrecht liegen.",
      [multiChoiceM(rng, right.map((n) => `Fläche ${n}`), wrong.map((n) => `Fläche ${n}`), (option, isCorrect) => {
        const n = Number(option.replace("Fläche ", ""));
        return isCorrect
          ? `Probiere bei ${n} die Quadratzahlen 0, 1, 4, 9, 16, … durch: Passt zu einer von ihnen eine zweite Quadratzahl, sodass die Summe ${n} ist?`
          : `Probiere bei ${n} die Quadratzahlen 0, 1, 4, 9, 16, … durch: Gibt es zwei davon mit der Summe ${n}?`;
      })],
      "Die Fläche ist immer a² + b² mit ganzen Zahlen a und b. Schreibe die ersten Quadratzahlen auf und bilde Summen.",
      `Möglich sind ${right.map((n) => `${n} = ${gitterSumme(n)}`).join(", ")}. Bei ${wrong.join(", ")} gibt es keine Summe zweier Quadratzahlen.`,
      [
        wl("Fläche als Summe", "Jedes Gitterquadrat hat die Fläche a² + b², wobei a und b ganze Zahlen sind (auch 0 ist erlaubt)."),
        wl("Möglich", "Diese Flächen lassen sich als Summe zweier Quadratzahlen schreiben:", ...right.map((n) => `${n} = ${gitterSumme(n)}`)),
        wl("Nicht möglich", `Für ${wrong.join(", ")} gibt es keine zwei Quadratzahlen mit dieser Summe. Es gibt kein Gitterquadrat dieser Größe.`),
      ],
    ));
  }

  if (level === 3) {
    const n = pick(rng, [3, 6, 7]);
    const right = `Die Fläche ist a² + b², aber 1 + 1, 1 + 4 und 4 + 4 ergeben nie ${n}.`;
    steps.push(stepW(
      `Warum gibt es kein Gitterquadrat mit der Fläche ${n}? Welche Begründung stimmt?`,
      [choiceM(rng, right, [
        `${n} ist keine Quadratzahl, und nur Quadratzahlen können als Fläche eines Gitterquadrats vorkommen.`,
        `Gitterquadrate haben ganzzahlige Seiten, und √${n} ist nicht ganzzahlig.`,
        `Mit nur ${n} Kästchen ist ein Quadrat zu klein, um schräg zu liegen.`,
      ], (option) => option.startsWith(`${n} ist keine`)
        ? "Die Fläche 5 ist auch keine Quadratzahl, und es gibt ein Gitterquadrat dazu. Das kann also nicht der Grund sein."
        : option.startsWith("Gitterquadrate haben")
          ? "Schräge Quadrate haben nicht ganzzahlige Seiten: Das Quadrat mit Fläche 5 hat die Seite √5. Das kann also nicht der Grund sein."
          : "Auch die Fläche 2 ist klein, und es gibt ein Gitterquadrat dazu: Es liegt schräg auf vier Gitterpunkten. Das kann also nicht der Grund sein.", 4)],
      `Welche Flächen hast du eben gefunden? Wie sind sie aus ganzen Zahlen a und b entstanden?`,
      right,
      [
        wl("Fläche aufschreiben", "Die Fläche eines Gitterquadrats ist a² + b² (Satz des Pythagoras), mit ganzen Zahlen a und b."),
        wl("Summen prüfen", `Die kleinen Summen sind 0 + 1 = 1, 1 + 1 = 2, 0 + 4 = 4, 1 + 4 = 5, 4 + 4 = 8. Die ${n} kommt nicht vor, und größere Quadratzahlen sind schon zu groß.`),
      ],
    ));
  }
  return { steps };
}

const gitterSumme = (n: number) => {
  for (let a = 0; a * a <= n; a++) {
    const b = Math.round(Math.sqrt(n - a * a));
    if (a <= b && a * a + b * b === n) return `${a}² + ${b}²`;
  }
  return "";
};

// ===========================================================================
// knobel-wurzel-quadratzahl: Kann das eine Quadratzahl sein?

const BAD_END = [2, 3, 7, 8];

function quadratzahl(level: Level, rng: Rng) {
  const total = 6;
  const nSquares = pick(rng, [2, 3]);
  const range: [number, number] = level === 1 ? [10, 31] : level === 2 ? [32, 99] : [4, 30];
  const squares: number[] = level === 3
    ? distinctN(nSquares, () => { const k = randInt(rng, 2, 9); return sq(k) * pick(rng, [100, 10000]); }, (v) => v)
    : distinctN(nSquares, () => sq(randInt(rng, range[0], range[1])), (v) => v);
  const nonSquares: number[] = [];
  const addNon = (v: number) => { if (v > 0 && !isSq(v) && !squares.includes(v) && !nonSquares.includes(v)) nonSquares.push(v); };
  let guard = 0;
  while (nonSquares.length < total - nSquares && guard++ < 500) {
    const k = randInt(rng, range[0], range[1]);
    const kind = nonSquares.length % 3;
    if (level === 3) {
      // Endnullen: ungerade Anzahl von Nullen (kein Quadrat) oder eine unmögliche Endziffer
      if (kind === 0) addNon(sq(randInt(rng, 2, 9)) * pick(rng, [10, 1000]));
      else if (kind === 1) addNon(randInt(rng, 11, 99) * 100 + pick(rng, BAD_END) * 1 + (rng() < 0.5 ? 0 : 0));
      else addNon(randInt(rng, 3, 12) * 100 + 10 * pick(rng, [0, 0]) + pick(rng, [20, 50, 30]));
    } else if (kind === 0) addNon(sq(k) + pick(rng, [10, 20, 30, 40]));        // gute Endziffer, aber keine Quadratzahl
    else if (kind === 1) addNon(sq(k) + pick(rng, [2, 3, 6, 4]));               // Endziffer meist unmöglich
    else addNon(Math.floor(sq(k) / 10) * 10 + pick(rng, BAD_END));              // sicher unmögliche Endziffer
  }
  const label = (v: number) => fd(v);
  const lowerRoot = (v: number) => Math.floor(Math.sqrt(v));
  const msg = (option: string, isCorrect: boolean) => {
    const v = Number(option.replace(/\s/g, "").replace("−", "-"));
    if (isCorrect) { const t0 = Math.floor(Math.sqrt(v) / 10) * 10; return `Probiere Zahlen von ${t0} bis ${t0 + 10} aus: Ist ${label(v)} das Quadrat einer davon?`; }
    const last = v % 10;
    if (BAD_END.includes(last)) return `Schau auf die letzte Ziffer von ${label(v)}. Mit welchen Ziffern enden Quadratzahlen überhaupt? Prüfe 1², 2², …, 9².`;
    if (level === 3 && v % 10 === 0) return `Zähle die Nullen am Ende von ${label(v)}. Bei einer Quadratzahl müsste jede Null in einem Paar stehen.`;
    return `Die letzte Ziffer von ${label(v)} ist möglich, aber das genügt nicht. Zwischen welchen zwei benachbarten Quadratzahlen liegt sie? Prüfe ${lowerRoot(v)}² = ${fd(sq(lowerRoot(v)))} und ${lowerRoot(v) + 1}² = ${fd(sq(lowerRoot(v) + 1))}.`;
  };
  const correct = squares.map(label);
  const wrong = nonSquares.slice(0, total - nSquares).map(label);
  const step1 = stepW(
    "Welche dieser Zahlen können Quadratzahlen sein? Wähle alle aus, ohne Taschenrechner.",
    [multiChoiceM(rng, correct, wrong, msg)],
    level === 3
      ? "Prüfe zuerst die letzte Ziffer und dann die Nullen am Ende. Danach hilft eine Probe mit einer Quadratzahl in der Nähe."
      : level === 1
        ? "Prüfe zuerst die letzte Ziffer. Bei den übrigen Zahlen hilft eine Probe mit 20² = 400 oder 30² = 900."
        : "Prüfe zuerst die letzte Ziffer. Bei den übrigen Zahlen hilft eine Probe mit 40² = 1 600 oder 50² = 2 500.",
    `Quadratzahlen sind ${squares.map((v) => `${label(v)} = ${fd(Math.sqrt(v))}²`).join(", ")}.`,
    [
      wl("Endziffer prüfen", "Die letzte Ziffer einer Quadratzahl hängt nur von der letzten Ziffer der Grundzahl ab. Quadratzahlen enden nur auf 0, 1, 4, 5, 6 oder 9.", `1² = 1, 2² = 4, 3² = 9, 4² = 16, 5² = 25, 6² = 36, 7² = 49, 8² = 64, 9² = 81`),
      wl("Probe mit der Nähe", "Passt die Endziffer, prüfst du, ob die Zahl zwischen zwei Quadratzahlen liegt, die du kennst.", ...squares.map((v) => `${label(v)} = ${fd(Math.sqrt(v))}²`)),
      wl("Nicht möglich", `Keine Quadratzahl sind ${wrong.join(", ")}.`),
    ],
  );
  step1.hintRetry = level === 3
    ? "Eine Quadratzahl hat am Ende immer eine gerade Anzahl von Nullen. Wie viele Nullen haben die Zahlen?"
    : "Auf welche Ziffern enden 1², 2², …, 9²? Welche Zahlen der Liste passen dann nicht?";

  const badEnd = pick(rng, BAD_END);
  const ex0 = pick(rng, [160, 250, 360, 490, 640, 810]);
  const rightReason = level === 3
    ? "Jede Null von n gibt zwei Nullen in n², also nie genau eine."
    : `Die letzte Ziffer von n² hängt nur von der von n ab, und keine Ziffer ergibt beim Quadrieren ${badEnd}.`;
  const wrongReasons: [string, string][] = level === 3
    ? [
      [`${fd(ex0)} endet auf 0, und Quadratzahlen können auf 0 enden, zum Beispiel 100 und 400, also ist ${fd(ex0)} eine Quadratzahl.`, "100 und 400 haben zwei Endnullen. Zähle die Nullen der Zahl: Hier ist es nur eine."],
      [`Wenn ${fd(ex0 / 10)} eine Quadratzahl ist, ist auch ${fd(ex0)} eine.`, `Prüfe ${fd(ex0)}: Liegt es auf dem Quadrat einer ganzen Zahl? Probiere die Nachbarzahlen von √${fd(ex0)}.`],
      ["Eine Quadratzahl darf höchstens zwei Endnullen haben, hier ist nur eine.", "Prüfe 100² = 10 000: Das hat vier Endnullen und ist eine Quadratzahl."],
    ]
    : [
      ["Quadratzahlen enden nur auf gerade Ziffern.", "Prüfe 9, 25 und 81: Sie sind Quadratzahlen und enden auf ungerade Ziffern."],
      ["Jede Zahl, die auf 0, 1, 4, 5, 6 oder 9 endet, ist eine Quadratzahl, deshalb fehlen alle anderen Endziffern.", "Prüfe 11: Sie endet auf 1, liegt aber zwischen 9 und 16 und ist keine Quadratzahl."],
      ["Quadratzahlen enden nur auf 1, 4 oder 9.", "Prüfe 25, 16 und 100: Sie sind Quadratzahlen mit anderen Endziffern."],
    ];
  const step2 = stepW(
    level === 3 ? `Warum ist ${fd(ex0)} keine Quadratzahl, obwohl ${fd(ex0 / 10)} eine ist? Welche Aussage stimmt?` : `Warum endet keine Quadratzahl auf ${badEnd}? Welche Aussage stimmt?`,
    [choiceM(rng, rightReason, wrongReasons.map(([w]) => w), (option) => wrongReasons.find(([w]) => w === option)?.[1] ?? "Prüfe die Aussage mit Beispielen.", 4)],
    level === 3 ? "Schreibe 20² und 30² auf. Wie viele Nullen stehen am Ende?" : "Schreibe 1² bis 9² auf. Welche letzten Ziffern kommen vor, welche nie?",
    rightReason,
    [wl("Beispiele ansehen", level === 3 ? "Wer die Zahl zehnmal so groß macht, bekommt die Quadratzahl hundertmal so groß." : "Wenn du n² rechnest, zählt nur die letzte Ziffer von n.", level === 3 ? "20² = 400, 30² = 900" : "1, 4, 9, 6, 5, 6, 9, 4, 1, 0")],
  );
  return { steps: [step1, step2] };
}

// ===========================================================================
// knobel-wurzel-summe: Wurzelsumme

const wzSolutions = (s: number): Pt[] => {
  const out: Pt[] = [];
  for (let r = 1; r < s; r++) if (r * r <= sq(s - r)) out.push([r * r, sq(s - r)]);
  return out;
};

function summe(level: Level, rng: Rng) {
  const s = level === 1 ? pick(rng, [4, 5, 6, 7]) : level === 2 ? pick(rng, [6, 7, 8]) : pick(rng, [8, 9, 10, 11, 12]);
  const need = level === 1 ? 2 : level === 2 ? 3 : 4;
  const all = wzSolutions(s);
  const sols = sample(rng, all, Math.min(need, all.length));
  const [a0, b0] = sols[0];
  const accept = `sqrt(x) + sqrt(y) = ${s} and x >= 1 and y >= x`;
  const step1 = stepW(
    `Finde ${need === 2 ? "zwei" : need === 3 ? "drei" : "vier"} verschiedene Zahlenpaare (a | b) mit natürlichen Zahlen a ≤ b, für die √a + √b = ${s} gilt. Es dürfen auch beide Zahlen gleich sein.`,
    [pairSet(sols, accept)],
    `Probiere für √a eine einfache Zahl aus. Welche Zahl muss dann √b sein, damit die Summe ${s} ergibt?`,
    `Zum Beispiel (${a0} | ${b0}), denn √${a0} + √${b0} = ${Math.sqrt(a0)} + ${Math.sqrt(b0)} = ${s}.`,
    [
      wl("Mit einer Wurzel beginnen", `Wähle √a so, dass du die Wurzel ziehen kannst, zum Beispiel √${a0} = ${Math.sqrt(a0)}.`),
      wl("Den Rest bestimmen", `Dann muss √b = ${s} − ${Math.sqrt(a0)} = ${Math.sqrt(b0)} sein. Quadriere: b = ${Math.sqrt(b0)}² = ${b0}.`),
      wl("Weitere Paare", `Mit anderen Startwerten ergibt sich dasselbe Muster.`, ...sols.map(([a, b]) => `√${a} + √${b} = ${Math.sqrt(a)} + ${Math.sqrt(b)} = ${s}`)),
    ],
  );
  step1.hintRetry = "Welche Wurzelwerte kennst du ohne Taschenrechner? Probiere sie als √a und überlege, was dann für √b übrig bleibt.";

  // Schritt 2: Welche Zahlen a kommen in einem Paar vor?
  const good = sample(rng, Array.from({ length: s - 1 }, (_, i) => sq(i + 1)), level === 1 ? 2 : 3);
  const bad = sample(rng, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 17, 18, 20, 24, 28].filter((v) => v < sq(s)), level === 1 ? 2 : 3);
  const step2 = stepW(
    `Für welche der Zahlen a gibt es eine natürliche Zahl b mit √a + √b = ${s}? Wähle alle aus.`,
    [multiChoiceM(rng, good.map((v) => `a = ${v}`), bad.map((v) => `a = ${v}`), (option, isCorrect) => {
      const v = Number(option.replace("a = ", ""));
      return isCorrect
        ? `Setze a = ${v} ein: Welche Zahl bleibt dann für √b übrig? Ist b dann eine natürliche Zahl?`
        : `Dann müsste √b = ${s} − √${v} sein. Quadriert ergibt das b = ${sq(s)} + ${v} − ${2 * s} · √${v}. Ist √${v} eine ganze Zahl? Kann b dann eine natürliche Zahl sein?`;
    })],
    `Rechne für jedes a den Wert √b = ${s} − √a aus und quadriere. Wann wird b eine ganze Zahl?`,
    `Es geht nur, wenn a eine Quadratzahl ist: ${good.join(", ")}.`,
    [
      wl("Gleichung umstellen", `Aus √a + √b = ${s} folgt √b = ${s} − √a. Quadrieren liefert b = (${s} − √a)².`),
      wl("Quadratzahlen", `Für ${good.map((v) => `a = ${v}`).join(", ")} ist √a eine ganze Zahl, und b wird eine natürliche Zahl.`),
      wl("Keine Quadratzahlen", `Für ${bad.map((v) => `a = ${v}`).join(", ")} ist √a nicht ganz. Quadriert ist b = ${sq(s)} + a − ${2 * s} · √a. Ist a keine Quadratzahl, dann ist √a eine nicht abbrechende und nicht periodische Dezimalzahl. Deshalb ist auch b keine natürliche Zahl.`),
    ],
  );
  const steps = [step1, step2];

  if (level >= 2) {
    // welches Paar erfüllt die Gleichung nicht? Drei echte Lösungen, ein Fangpaar (nicht Quadratzahl oder falsche Summe)
    const real = sample(rng, wzSolutions(s), 3);
    const r0 = randInt(rng, 1, s - 1);
    const r2 = s - r0 + pick(rng, [1, 2]);
    const fakeRaw: Pt = [sq(r0), sq(r2)];
    const fake: Pt = fakeRaw[0] <= fakeRaw[1] ? fakeRaw : [fakeRaw[1], fakeRaw[0]];
    const pairText = (p: Pt) => `(${p[0]} | ${p[1]})`;
    const val = (p: Pt) => Math.sqrt(p[0]) + Math.sqrt(p[1]);
    const right = pairText(fake);
    const opts = real.map(pairText);
    steps.push(stepW(
      `Eines dieser Zahlenpaare (a | b) erfüllt √a + √b = ${s} nicht. Welches?`,
      [choiceM(rng, right, opts, (option) => {
        const p = real.find((q) => pairText(q) === option)!;
        return `Prüfe ${option}: √${p[0]} + √${p[1]} = ${Math.sqrt(p[0])} + ${Math.sqrt(p[1])}. Ergibt das ${s}?`;
      }, 4)],
      "Ziehe aus beiden Zahlen die Wurzel und addiere. Bei welchem Paar kommt nicht der gesuchte Wert heraus?",
      `Bei ${right} ist √${fake[0]} + √${fake[1]} = ${fd(rd(val(fake), 2))}, nicht ${s}.`,
      [wl("Probe bei allen Paaren", "Ziehe bei jedem Paar die Wurzeln und addiere.", ...real.map((p) => `√${p[0]} + √${p[1]} = ${Math.sqrt(p[0])} + ${Math.sqrt(p[1])} = ${s}`)),
        wl("Das Fangpaar", `Bei ${right} kommt etwas anderes heraus.`, `√${fake[0]} + √${fake[1]} = ${fd(rd(val(fake), 2))}`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-wurzel-zwischen: Wurzel-Zwischenstopp

function zwischen(level: Level, rng: Rng) {
  const n = randInt(rng, 2, 14);
  const lo = sq(n), hi = sq(n + 1);
  const field = (accept: string, example: number, width: number, decimal = false, withMistakes = true) => num(example, {
    width, decimal, accept, distinct: "x",
    acceptMessage: "Diese Zahl passt nicht. Probiere mit dem Quadrat: Ist √x wirklich zwischen den beiden Grenzen?",
    mistakes: !withMistakes ? [] : [
      { value: n, message: `Gesucht ist die Zahl x unter der Wurzel, nicht √x. √x liegt zwischen ${n} und ${n + 1}.` },
      { value: n + 0.5, message: `Gesucht ist die Zahl x unter der Wurzel, nicht √x. √x liegt zwischen ${n} und ${n + 1}.` },
      { value: lo, message: `Die Grenze ${fd(lo)} gehört nicht dazu: √${fd(lo)} = ${n}, das ist nicht größer als ${n}.` },
      { value: hi, message: `Die Grenze ${fd(hi)} gehört nicht dazu: √${fd(hi)} = ${n + 1}, das ist nicht kleiner als ${n + 1}.` },
    ].filter((m) => m.value !== example),
  });
  const accept1 = `x > ${lo} and x < ${hi}`;
  const nums = level === 3 ? 2 : 3;
  const kk = randInt(rng, 5, 12);
  const [ta, tb] = [cl(sq(kk + 0.4)), cl(sq(kk + 0.5))];
  const xs = level === 3 ? [rd(ta + (tb - ta) * 0.3, 1), rd(ta + (tb - ta) * 0.7, 1)] : sample(rng, Array.from({ length: 2 * n }, (_, i) => lo + 1 + i), nums);
  const step1 = level === 3
    ? stepW(
      `Nenne zwei verschiedene Zahlen x mit ${fd(kk + 0.4)} < √x < ${fd(kk + 0.5)}. Du darfst Nachkommastellen verwenden.`,
      [text(...xs.flatMap((v, i) => [i ? "   x = " : "x = ", num(v, { width: 5, decimal: true, accept: `x > ${ta} and x < ${tb}`, distinct: "x", acceptMessage: "Diese Zahl passt nicht. Quadriere beide Grenzen und prüfe, ob x dazwischen liegt." })]))],
      "Quadriere beide Grenzen mit dem Taschenrechner. Zwischen welchen Zahlen muss x liegen?",
      `Es gilt ${fd(kk + 0.4)}² = ${fd(ta)} und ${fd(kk + 0.5)}² = ${fd(tb)}. Dazwischen liegen zum Beispiel ${xs.map(fd).join(" und ")}.`,
      [
        wl("Grenzen quadrieren", "Beide Grenzen sind positiv, also bleibt die Ordnung beim Quadrieren erhalten.", `${fd(kk + 0.4)}² = ${fd(ta)}`, `${fd(kk + 0.5)}² = ${fd(tb)}`),
        wl("Zahlen wählen", `Jede Zahl zwischen ${fd(ta)} und ${fd(tb)} passt.`, `Zum Beispiel ${xs.map(fd).join(" und ")}`),
      ],
    )
    : stepW(
      `Nenne ${nums === 3 ? "drei" : "zwei"} verschiedene natürliche Zahlen x mit ${n} < √x < ${n + 1}.`,
      [text(...xs.flatMap((v, i) => [i ? "   x = " : "x = ", field(accept1, v, 3, false)]))],
      `Was passiert mit einer Ungleichung, wenn du beide Seiten quadrierst? Zwischen welchen Zahlen muss dann x liegen?`,
      `x muss zwischen ${n}² = ${lo} und ${n + 1}² = ${hi} liegen, zum Beispiel ${xs.join(", ")}.`,
      [
        wl("Grenzen quadrieren", `Aus ${n} < √x < ${n + 1} folgt durch Quadrieren ${n}² < x < ${n + 1}².`, `${n}² = ${lo}`, `${n + 1}² = ${hi}`),
        wl("Zahlen wählen", `Jede Zahl zwischen ${lo} und ${hi} passt, die Grenzen selbst nicht.`, `Zum Beispiel ${xs.join(", ")}`),
      ],
    );
  step1.hintRetry = level === 3 ? `${fd(kk + 0.4)}² ist ${fd(ta)}. Wie groß ist ${fd(kk + 0.5)}²?` : `${n}² ist ${lo}. Wie groß ist ${n + 1}²?`;
  const steps: Step[] = [step1];

  if (level === 1) {
    steps.push(stepW(
      `Wie viele natürliche Zahlen x erfüllen ${n} < √x < ${n + 1}?`,
      [text("Es sind ", num(2 * n, { width: 3, mistakes: [
        { value: 2 * n + 1, message: `Du hast die Differenz ${hi} − ${lo} genommen. Die Grenze ${lo} oder ${hi} gehört aber nicht dazu. Zähle ohne sie.` },
        { value: 2 * n + 2, message: "Beide Grenzen gehören nicht dazu. Zähle nur die Zahlen dazwischen." },
        { value: n, message: `Es gibt mehr als ${n}: Zwischen ${lo} und ${hi} liegen viele Zahlen.` },
      ] }), " Zahlen.")],
      `Welche ist die kleinste, welche die größte erlaubte Zahl? Wie viele liegen von der einen bis zur anderen?`,
      `Von ${lo + 1} bis ${hi - 1} sind es ${2 * n} Zahlen.`,
      [
        wl("Zahlen zählen", `Die Zahlen reichen von ${lo + 1} bis ${hi - 1}.`, `${hi - 1} − ${lo + 1} + 1 = ${2 * n}`),
        wl("Muster", `Zwischen ${n}² und ${n + 1}² liegen immer 2 · ${n} = ${2 * n} Zahlen.`),
      ],
    ));
  } else if (level === 2) {
    // Zehntel-Schachtelung mit ganzzahliger Lösung
    let k = n;
    let a = 0, b = 0;
    for (let i = 0; i < 40; i++) {
      k = randInt(rng, 5, 12);
      a = cl(sq(k + 0.4)); b = cl(sq(k + 0.5));
      if (Math.floor(a) + 1 < b) break;
    }
    const ex = Math.floor(a) + 1;
    steps.push(stepW(
      `Jetzt genauer: Nenne eine natürliche Zahl x mit ${fd(k + 0.4)} < √x < ${fd(k + 0.5)}.`,
      [text("x = ", field(`x > ${a} and x < ${b}`, ex, 3, false, false))],
      `Quadriere beide Grenzen. Welche ganze Zahl liegt zwischen den Ergebnissen?`,
      `Es gilt ${fd(k + 0.4)}² = ${fd(a)} und ${fd(k + 0.5)}² = ${fd(b)}. Dazwischen liegt zum Beispiel ${ex}.`,
      [
        wl("Grenzen quadrieren", "Quadrieren erhält die Ordnung, weil alle Zahlen positiv sind.", `${fd(k + 0.4)}² = ${fd(a)}`, `${fd(k + 0.5)}² = ${fd(b)}`),
        wl("Ganze Zahl wählen", `Zwischen ${fd(a)} und ${fd(b)} liegt zum Beispiel die ${ex}.`),
      ],
    ));
  } else {
    const k = randInt(rng, 5, 12);
    const a = cl(sq(k + 0.45)), b = cl(sq(k + 0.46));
    const ex = rd((a + b) / 2, 2);
    steps.push(stepW(
      `Jetzt sehr genau: Nenne eine Zahl x mit ${fd(k + 0.45)} < √x < ${fd(k + 0.46)}. Du darfst Nachkommastellen verwenden.`,
      [text("x = ", num(ex, { width: 6, decimal: true, accept: `x > ${a} and x < ${b}`, acceptMessage: "Diese Zahl passt nicht. Quadriere beide Grenzen und prüfe, ob x dazwischen liegt." }))],
      `Quadriere beide Grenzen mit dem Taschenrechner. Welche Zahl liegt zwischen den Ergebnissen?`,
      `Es gilt ${fd(k + 0.45)}² = ${fd(a)} und ${fd(k + 0.46)}² = ${fd(b)}. Dazwischen liegt zum Beispiel ${fd(ex)}.`,
      [
        wl("Grenzen quadrieren", "Beide Grenzen sind positiv, also bleibt die Ordnung beim Quadrieren erhalten.", `${fd(k + 0.45)}² = ${fd(a)}`, `${fd(k + 0.46)}² = ${fd(b)}`),
        wl("Zahl wählen", `Das Intervall ist schmal, aber nicht leer. Zum Beispiel liegt ${fd(ex)} darin.`),
      ],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-wurzel-quadrat: Wann gilt √(x²) = x?

function wurzelQuadrat(level: Level, rng: Rng) {
  const k = level === 1 ? 0 : randInt(rng, 2, 9);
  const inner = level === 1 ? "x" : level === 2 ? `x − ${k}` : `x + ${k}`;
  const shift = level === 1 ? 0 : level === 2 ? k : -k;
  const radTerm = level === 3 ? `x² + ${2 * k}x + ${sq(k)}` : level === 2 ? `(x − ${k})²` : "x²";
  const steps: Step[] = [];

  // f(x) = √(Radikand) = |x − shift|; Kandidaten für den Ausdruck als Rechenvorschrift
  const f = (x: number) => Math.abs(x - shift);
  const sgn = shift >= 0 ? "−" : "+";
  const opp = shift >= 0 ? "+" : "−";
  type Cand = { text: string; fn: (x: number) => number };
  const cands: Cand[] = level === 1
    ? [{ text: "x", fn: (x) => x }, { text: "−x", fn: (x) => -x }, { text: "±x", fn: () => NaN }, { text: "x²", fn: (x) => x * x }, { text: "−|x|", fn: (x) => -Math.abs(x) }]
    : [
      { text: inner, fn: (x) => x - shift }, { text: `−(${inner})`, fn: (x) => -(x - shift) }, { text: `±(${inner})`, fn: () => NaN },
      { text: `|x| ${sgn} ${k}`, fn: (x) => Math.abs(x) - shift }, { text: `|x ${opp} ${k}|`, fn: (x) => Math.abs(x + shift) },
    ];
  const failMsg = (c: Cand) => {
    if (Number.isNaN(c.fn(1))) return "Eine Wurzel hat genau einen Wert. Mit ± wären es zwei Werte.";
    for (let x = -14; x <= 14; x++) {
      if (Math.abs(c.fn(x) - f(x)) > 1e-9) return `Teste x = ${fd(x)}: Der Wurzelausdruck gibt ${fd(f(x))}, dein Ausdruck ${fd(c.fn(x))}.`;
    }
    return "Teste einen Wert.";
  };
  const rightExpr = level === 1 ? "|x|" : `|${inner}|`;

  // Schritt 1: negative und positive Zahl gegenüberstellen
  const kx = level === 1 ? randInt(rng, 2, 9) : randInt(rng, 2, 7);
  const xNeg = shift - kx, xPos = shift + kx;
  const mBack = (v: number) => ({ value: v, message: "Eine Wurzel ist nie negativ. Rechne zuerst den Wert unter der Wurzel aus." });
  steps.push(stepW(
    `Berechne √(${radTerm}) für x = ${fd(xNeg)} und für x = ${fd(xPos)}.`,
    [text(`x = ${fd(xNeg)}: `.replace(": ", " ergibt "), num(f(xNeg), { width: 3, signed: true, mistakes: [mBack(-kx)] })), text(`x = ${fd(xPos)} ergibt `, num(f(xPos), { width: 3, signed: true, mistakes: [mBack(-kx)] }))],
    "Rechne zuerst den Wert unter der Wurzel aus. Ist er je negativ? Welche Zahl hat dann diese Quadratwurzel?",
    `Beide Male kommt ${fd(kx)} heraus.`,
    [
      ...(level === 3 ? [wl("Als Quadrat schreiben", "Nach der ersten binomischen Formel steht unter der Wurzel ein Quadrat.", `${radTerm} = (${inner})²`)] : []),
      wl("Wert unter der Wurzel", "Setze ein und quadriere.", `x = ${fd(xNeg)}: (${fd(xNeg - shift)})² = ${fd(sq(kx))}`, `x = ${fd(xPos)}: (${fd(xPos - shift)})² = ${fd(sq(kx))}`),
      wl("Wurzel ziehen", "Die Wurzel ist die nichtnegative Zahl, deren Quadrat der Wert ist.", `√${fd(sq(kx))} = ${fd(kx)}`),
      wl("Vergleich", `Beide Male ist das Ergebnis ${fd(kx)}. Bei der negativen Zahl ist es nicht die Zahl in der Klammer.`),
    ],
  ));
  if (level === 3) steps[0].keyInstruction = `Der Wert unter der Wurzel lässt sich als Quadrat schreiben. ${steps[0].instruction}`;
  steps[0].hintRetry = `Setze x = ${fd(xNeg)} ein. Rechne zuerst den Wert unter der Wurzel aus und ziehe dann die Wurzel.`;

  // Schritt 2: Gültigkeitsbereich
  if (level === 1) {
    const goodV = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 10], 3);
    const badV = sample(rng, [-1, -2, -3, -4, -5, -6, -7, -9], 3);
    steps.push(stepW(
      "Für welche Werte von x stimmt √(x²) = x? Wähle alle aus.",
      [multiChoiceM(rng, goodV.map((v) => `x = ${fd(v)}`), badV.map((v) => `x = ${fd(v)}`), (option, isCorrect) => {
        const v = Number(option.replace("x = ", "").replace("−", "-"));
        return isCorrect
          ? `Setze x = ${fd(v)} ein: Was ist √((${fd(v)})²)? Vergleiche mit ${fd(v)}.`
          : `Setze x = ${fd(v)} ein: Was ist √((${fd(v)})²)? Vergleiche mit ${fd(v)}.`;
      })],
      "Setze die Zahlen einzeln ein. Rechne x² aus und ziehe die Wurzel. Kommt wieder x heraus?",
      "Die Gleichung stimmt für alle x, die nicht negativ sind.",
      [wl("Werte einsetzen", "Bei jedem Wert wird erst quadriert und dann die Wurzel gezogen.", ...[...goodV.slice(0, 1), ...badV.slice(0, 1)].map((v) => `√((${fd(v)})²) = √${fd(sq(v))} = ${fd(Math.abs(v))}`)),
        wl("Regel", "Für x ≥ 0 kommt x heraus, für x < 0 kommt −x heraus.")],
    ));
  } else {
    const bound = shift; // inner ≥ 0 ⇔ x ≥ shift
    const condCands: { text: string; ok: (x: number) => boolean }[] = [
      { text: `Für alle x ≥ ${fd(bound)}.`, ok: (x) => x >= bound },
      { text: `Für alle x > ${fd(bound)}.`, ok: (x) => x > bound },
      { text: `Für alle x ≤ ${fd(bound)}.`, ok: (x) => x <= bound },
      { text: `Für alle x ≥ ${fd(-bound)}.`, ok: (x) => x >= -bound },
      { text: "Für alle x ≥ 0.", ok: (x) => x >= 0 },
      { text: "Für alle x.", ok: () => true },
    ];
    const truth = (x: number) => x - shift >= 0;
    const rightC = condCands[0];
    const wrongC = sample(rng, condCands.slice(1).filter((c) => c.text !== rightC.text), 3);
    const msgC = (c: typeof rightC) => {
      for (let x = -15; x <= 15; x++) if (c.ok(x) !== truth(x)) return `Teste x = ${fd(x)}: Dann ist ${inner} = ${fd(x - shift)}. Gilt √(${radTerm}) = ${inner}, und lässt deine Auswahl diesen Wert zu?`;
      return "Teste einen Wert.";
    };
    steps.push(stepW(
      `Für welche x gilt √(${radTerm}) = ${inner}?`,
      [choiceM(rng, rightC.text, wrongC.map((c) => c.text), (option) => msgC(condCands.find((c) => c.text === option)!), 4)],
      `Die Wurzel ist nie negativ. Wann ist dann ${inner} nicht negativ?`,
      rightC.text,
      [wl("Wurzel ist nichtnegativ", "Links steht eine Wurzel, sie ist nie negativ. Also muss auch die rechte Seite nichtnegativ sein."),
        wl("Bedingung", `${inner} ≥ 0 gilt genau für x ≥ ${fd(bound)}.`)],
    ));
  }

  // letzter Schritt: Ausdruck für alle x (Ablenker wechseln)
  const wrongs = level === 1
    ? [cands[3], cands[4], pick(rng, [cands[0], cands[1], cands[2]])]
    : sample(rng, cands.filter((c) => c.text !== rightExpr), 3);
  steps.push(stepW(
    `Welcher Ausdruck ist für alle x gleich √(${radTerm})?`,
    [choiceM(rng, rightExpr, wrongs.map((c) => c.text), (option) => failMsg(cands.find((c) => c.text === option)!), 4)],
    `Zwei Fälle: ${inner} ≥ 0 und ${inner} < 0. Welcher Ausdruck ist in beiden Fällen nicht negativ?`,
    `√(${radTerm}) = ${rightExpr}`,
    [wl("Beide Fälle", `Ist ${inner} nicht negativ, kommt ${inner} heraus. Ist ${inner} negativ, kommt −(${inner}) heraus.`),
      wl("Betrag", `Beide Fälle zusammen schreibt man als Betrag: ${rightExpr}.`)],
  ));
  steps[steps.length - 1].keyInstruction = `Mit welchem Ausdruck gilt √(${radTerm}) = ... für alle x?`;
  return { steps };
}

export const knobelK9WurzelnBlocks: BlockDef[] = [
  blk("knobel-wurzel-gitter", gitter),
  blk("knobel-wurzel-quadratzahl", quadratzahl),
  blk("knobel-wurzel-summe", summe),
  blk("knobel-wurzel-zwischen", zwischen),
  blk("knobel-wurzel-quadrat", wurzelQuadrat),
].map(withRows);
