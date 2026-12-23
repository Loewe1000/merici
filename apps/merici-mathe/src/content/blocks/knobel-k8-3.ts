// Klasse 8 · Kapitel 3 · Terme: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Terme prüft die App auf Gleichwertigkeit (jede richtige Schreibweise zählt), Begründungen sind Auswahlfragen.

import type { BlockDef, Content, FigureItem, Pt, Step, TermGap } from "../types";
import {
  ALL, block, choose, type Draft, fmt, mk, pick, randInt, retry, sample, sgap, st, table, text,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

/** Termlücke mit Variablen-Tasten */
const tg = (answer: string, vars: string[], extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, vars, width: Math.max(8, answer.length + 2), ...extra });
/** Zahl mal Variable für Antworttexte: 1n → n */
const coef = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);

const guess = (instruction: string, options: string[], answer: number, content: Content[] = []): Step => st(
  instruction,
  [...content, { t: "choice", options, answer: [answer], free: true }],
  "Hier gibt es noch kein Richtig oder Falsch. Entscheide dich nach Gefühl.",
  "Wähle eine Möglichkeit. Danach prüfst du sie.",
  "Eine Vermutung zählt nie als Fehler.; Im nächsten Schritt prüfst du sie.",
);

// ===========================================================================
// knobel-term-zauber: Der Zahlenzauber

type Stage = { say: string; value: (n: number) => number; term: string; mistakes?: { term: string; message: string }[] };

/** Term c1·n + c0 als Antworttext: „3n+9“, „n“, „3n−6“ mit ASCII-Minus für die Eingabe */
const linTerm = (c1: number, c0: number) => `${c1 === 0 ? "" : coef(c1, "n")}${c0 === 0 ? "" : c0 > 0 ? (c1 === 0 ? `${c0}` : `+${c0}`) : `-${-c0}`}` || "0";
/** Term für die Anzeige: Leerzeichen um Rechenzeichen, Minuszeichen, Quadrat */
const showTerm = (t: string) => t.replace(/\^2/g, "²").replace(/\+/g, " + ").replace(/-/g, " − ").replace(/\s+/g, " ").trim();

function zauber(level: Lvl, rng: () => number): Draft {
  let stages: Stage[];
  let result: number;
  const lastTerm = (st: Stage[]) => st[st.length - 1].term;
  if (level < 3) {
    const a = randInt(rng, 2, 9);
    const k = randInt(rng, 2, 5);
    const e = retry(() => { const v = level === 1 ? randInt(rng, 3, 9) : randInt(rng, 4, 15); return v === a ? null : v; });
    const shift = k * (e - a);
    result = e;
    stages = [
      { say: "Denke dir eine Zahl.", value: (n) => n, term: "n" },
      { say: `Addiere ${a}.`, value: (n) => n + a, term: linTerm(1, a) },
      { say: `Multipliziere mit ${k}.`, value: (n) => k * (n + a), term: linTerm(k, k * a),
        mistakes: [{ term: linTerm(k, a), message: `Die Zahl ${k} multiplizierst du mit der ganzen Summe, also mit n und mit ${a}.` }] },
      shift >= 0
        ? { say: `Addiere ${shift}.`, value: (n) => k * (n + a) + shift, term: linTerm(k, k * a + shift) }
        : { say: `Ziehe ${-shift} ab.`, value: (n) => k * (n + a) + shift, term: linTerm(k, k * a + shift) },
      { say: `Teile durch ${k}.`, value: (n) => n + e, term: linTerm(1, e),
        ...({ mistakes: [{ term: linTerm(1, k * a + shift), message: `Beim Teilen durch ${k} wird jedes Glied geteilt, auch die Zahl ohne n.` }] }) },
      { say: "Ziehe die Zahl ab, die du dir ausgedacht hast.", value: () => e, term: `${e}` },
    ];
  } else {
    const [a, b] = sample(rng, [2, 3, 4, 5, 6], 2);
    result = a * b;
    stages = [
      { say: "Denke dir eine Zahl.", value: (n) => n, term: "n" },
      { say: `Bilde „Zahl plus ${a}“ und „Zahl plus ${b}“ und multipliziere beides.`, value: (n) => (n + a) * (n + b), term: `n^2+${a + b}n+${a * b}`,
        mistakes: [
          { term: `n^2+${a * b}`, message: "Beim Ausmultiplizieren entstehen vier Produkte. Das n mal die Zahl kommt zweimal vor." },
          { term: `n^2+${a + b}n+${a + b}`, message: "Das letzte Glied ist das Produkt der beiden Zahlen, nicht ihre Summe." },
        ] },
      { say: "Ziehe das Quadrat der Zahl ab, also n mal n.", value: (n) => (a + b) * n + a * b, term: linTerm(a + b, a * b) },
      { say: `Ziehe ${a + b}-mal die gedachte Zahl ab.`, value: () => a * b, term: `${a * b}` },
    ];
  }
  const lastIdx = stages.length - 1;
  // Die App zaubert zuerst: Sie nennt das Ergebnis, ohne die gedachte Zahl zu kennen.
  const stepMagic = st(
    `Denk dir eine Zahl und sag sie niemandem. Rechne still mit. Wetten, am Ende hast du ${result}?`,
    [table(["Schritt", "Anweisung"], stages.slice(1).map((s, i) => [`${i + 1}`, s.say])), { t: "choice", options: ["Stimmt genau!", "Bei mir kommt etwas anderes heraus"], answer: [0], free: true }],
    "Nimm am Anfang eine kleine Zahl. Rechne jede Zeile mit dem Ergebnis der Zeile davor.",
    "Wenn es nicht passt, rechne noch einmal von vorn. Dann prüfst du gleich, warum es klappen muss.",
    "Der Zauber klappt mit jeder Zahl.; Warum, findest du mit einem n heraus.",
  );
  // Die Zeilen, in denen sich etwas aufhebt, werden als „▢ · n + ▢“ ausgefüllt: So lässt sich die Rechnung nicht nur abschreiben
  const filled = (i: number) => (level < 3 ? i >= stages.length - 2 : i === stages.length - 1);
  const coefField = (i: number) => {
    const c1 = i === stages.length - 1 ? 0 : 1;
    return sgap(c1, { width: 2, signed: false, mistakes: i === stages.length - 1
      ? [mk(1, "Ein n kommt dazu weg: Die letzte Anweisung zieht die gedachte Zahl ab.")]
      : [mk(0, "Vor dem Abziehen der gedachten Zahl steckt n noch im Term.")] });
  };
  const constField = (i: number) => sgap(result, { width: 4, signed: false, mistakes: stages[i].mistakes
    ?.map((m) => mk(Number(m.term.split("+")[1]), m.message))
    .filter((m) => Number.isFinite(m.value) && m.value !== result) ?? [] });
  const termRows = stages.map((s, i) => [s.say, i === 0 ? "n" : filled(i)
    ? [coefField(i), " · n + ", constField(i)]
    : [tg(s.term, ["n"], {
      ...(level === 3 ? { powers: true } : {}),
      // Nur die Zeile nach dem Multiplizieren darf in Stufe 1 und 2 eine Klammer behalten
      ...(level < 3 && i === 2 ? {} : { form: "combined" as const }),
      ...(s.mistakes ? { mistakes: s.mistakes } : {}),
    })]]);
  const stepTerms = st(
    "Entzaubere den Trick: Nimm n für die gedachte Zahl und schreibe nach jeder Anweisung den Term auf. Fasse zusammen, wo es geht.",
    [table(["Anweisung", "Term mit n"], termRows as never)],
    "Starte mit n. Schreibe nach jeder Anweisung auf, was mit dem Term passiert. Fasse dann gleiche Glieder zusammen.",
    level === 3
      ? "Beim Ausmultiplizieren der beiden Klammern entstehen vier Produkte: n mal n, n mal die erste Zahl, n mal die zweite Zahl und die beiden Zahlen mal einander."
      : "Wenn du mit einer Klammer multiplizierst, multiplizierst du jedes Glied in der Klammer.",
    `Die Terme nacheinander: ${stages.map((s) => showTerm(s.term)).join(", ")}.`,
  );
  const right = level === 3
    ? "Alle Glieder mit n heben sich auf, übrig bleibt das Produkt der beiden Zahlen."
    : `Nach dem Teilen steht n + ${fmt(result)}. Zieht man n ab, bleibt ${fmt(result)}.`;
  const stepWhy = st(
    "Warum kommt immer dasselbe heraus, egal welche Zahl du dir denkst? Welche Begründung stimmt?",
    [choose(rng, right, [
      "Jeder Schritt macht den vorigen rückgängig.",
      "Die gedachte Zahl wird nur am Anfang gebraucht.",
      "Weil man mit einer Zahl beginnt und am Ende wieder die Zahl abzieht, die man sich gedacht hat, kommt immer genau diese Zahl heraus, zum Beispiel 7 bei 7.",
    ], [
      "Schau auf deinen Term nach jedem Schritt: Steht dort wieder n allein?",
      "Sie kommt in jedem Schritt weiter im Term vor. Erst die letzte Anweisung lässt sie wegfallen. Schau auf deinen Term davor.",
      `Am Schluss steht eine feste Zahl (${level === 3 ? "das Produkt der beiden Zahlen" : fmt(result)}), nicht deine gedachte Zahl. Schau auf den Term nach der letzten Anweisung.`,
    ])],
    "Schau auf den Term vor der letzten Anweisung. Welche Glieder mit n stehen dort, und was macht die letzte Anweisung mit ihnen?",
    level === 3
      ? `Nach dem Abziehen von n² steht ${showTerm(stages[lastIdx - 1].term)}. Was bleibt übrig, wenn du auch die Glieder mit n abziehst?`
      : `Vor der letzten Anweisung steht ${showTerm(stages[lastIdx - 1].term)}. Was bleibt übrig, wenn du n abziehst?`,
    level === 3
      ? `Nach dem Ausmultiplizieren und Abziehen bleibt ${lastTerm(stages)}.; Alle Glieder mit n fallen weg.`
      : `Nach dem Teilen steht ${showTerm(stages[lastIdx - 1].term)}.; Die letzte Anweisung zieht n ab, es bleibt ${fmt(result)}.`,
  );
  // Eigener Trick: die fehlende Zahl so wählen, dass das Wunschergebnis herauskommt
  let stepOwn: Step;
  if (level === 1) {
    const T = randInt(rng, 2, 8), a2 = T + randInt(rng, 2, 7);
    const b2 = 2 * (a2 - T);
    stepOwn = st(
      `Jetzt erfindest du den Trick. Welche Zahl gehört in die Lücke, damit immer ${T} herauskommt?`,
      [text(`Denk dir n. Addiere ${a2}. Multipliziere mit 2. Ziehe `, sgap(b2, { width: 3, signed: false, mistakes: [mk(a2 - T, "Auch das Abziehen wird am Ende durch 2 geteilt."), mk(2 * a2, "Dann bliebe am Ende 0 übrig.")].filter((m) => m.value !== b2) }), " ab. Teile durch 2. Ziehe n ab.")],
      "Schreibe nach jeder Anweisung den Term mit n auf. Was bleibt am Ende übrig?",
      "Vor dem Teilen steht 2n plus eine Zahl. Was muss dort stehen, damit nach dem Teilen und Abziehen dein Wunsch bleibt?",
      `Nach dem Abziehen steht 2n + ${2 * a2} − Lücke.; Geteilt durch 2 und minus n bleibt ${a2} − Lücke : 2 = ${T}. Also ist die Lücke ${b2}.`,
    );
  } else if (level === 2) {
    const k2 = randInt(rng, 3, 5), T = randInt(rng, 4, 9), B = k2 * randInt(rng, 2, 5);
    const a2 = T + B / k2;
    stepOwn = st(
      `Jetzt erfindest du den Trick. Welche Zahl gehört in die Lücke, damit immer ${T} herauskommt?`,
      [text("Denk dir n. Addiere ", sgap(a2, { width: 3, signed: false, mistakes: [mk(T + B, "Die abgezogene Zahl wird am Ende auch geteilt."), mk(T - B / k2, "Prüfe das Vorzeichen: Die Zahl wird später abgezogen.")].filter((m) => m.value !== a2 && m.value > 0) }), `. Multipliziere mit ${k2}. Ziehe ${B} ab. Teile durch ${k2}. Ziehe n ab.`)],
      "Schreibe nach jeder Anweisung den Term mit n und der Lücke auf. Was bleibt am Ende übrig?",
      `Am Ende hebt sich n auf. Was wird aus den ${B}, wenn du durch ${k2} teilst?`,
      `Am Ende bleibt Lücke − ${B} : ${k2} = ${T}.; Also ist die Lücke ${T} + ${B / k2} = ${a2}.`,
    );
  } else {
    const [x, y] = retry(() => { const v = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 2).sort((u, w) => u - w); return v[0] * v[1] === result ? null : v; });
    stepOwn = st(
      `Erfinde einen eigenen Quadratzauber: Er soll immer ${x * y} ergeben, und am Ende ziehst du ${x + y}-mal n ab. Welche zwei Zahlen fehlen?`,
      [text(`(n + ▢) · (n + ▢) − n² − ${x + y}n = ${x * y}`), { t: "solset", answer: [[x, y]], pairs: true, fields: 1, accept: `x + y = ${x + y} and x*y = ${x * y}`, noEmpty: true, allLabel: false, lead: "(erste | zweite) ∈", signed: false }],
      "Multipliziere die Klammern aus. Was steht vor dem n, und was steht allein?",
      `Vor dem n steht die Summe der beiden Zahlen. Die Zahl ohne n ist ihr Produkt.`,
      `Die Summe muss ${x + y} sein, das Produkt ${x * y}.; Das passt zu ${x} und ${y}.`,
    );
  }
  return {
    intro: [text("Die App ist eine Zauberin. Du denkst dir eine Zahl, und sie weiß das Ergebnis trotzdem.")],
    steps: [stepMagic, stepTerms, stepWhy, stepOwn],
  };
}

// ===========================================================================
// knobel-term-quadrate: Die Rechenwette (Quadrate auf Fünf und Produkte um die Mitte)

const box = (x: number, y: number, w: number, h: number, extra: Partial<Extract<FigureItem, { k: "polygon" }>> = {}): FigureItem =>
  ({ k: "polygon", points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as Pt[], ...extra });
const lab = (x: number, y: number, t: string): FigureItem => ({ k: "text", at: [x, y], text: t });

/** Quadrat der Seite 10n + 5, rechts daneben zum Rechteck 10n × (10n + 10) und dem Rest 5 × 5 umgelegt */
function squarePuzzle(n: number): Content {
  const t = String(10 * n);
  return { t: "figure", width: 34, height: 14, items: [
    box(1, 1, 8, 8, { fill: "accent" }), box(9, 1, 3, 8, { fill: "coral" }), box(1, 9, 8, 3, { fill: "coral" }), box(9, 9, 3, 3, { fill: "muted" }),
    lab(5, 0.4, t), lab(10.5, 0.4, "5"), lab(0.3, 5, t), lab(0.3, 10.5, "5"),
    lab(13.3, 6, "→"),
    box(16, 1, 8, 8, { fill: "accent" }), box(24, 1, 3, 8, { fill: "coral" }), box(27, 1, 3, 8, { fill: "coral" }), box(31, 1, 3, 3, { fill: "muted" }),
    lab(20, 0.4, t), lab(25.5, 0.4, "5"), lab(28.5, 0.4, "5"), lab(32.5, 0.4, "5"), lab(15.3, 5, t),
  ] };
}

function quadrate(level: Lvl, rng: () => number): Draft {
  if (level < 3) {
    const sq = (n: number) => (10 * n + 5) ** 2;
    const given = level === 1 ? randInt(rng, 1, 2) : randInt(rng, 2, 3);
    const big = sample(rng, level === 1 ? [6, 7, 8, 9] : [9, 10, 11, 12], 2).sort((u, v) => u - v);
    const kid = pick(rng, ["Lena", "Ben", "Mia", "Tim", "Emma", "Ole"]);
    const tri = [given, given + 1, given + 2];
    const intro = [text(`${kid} wettet: „Ich rechne ${10 * big[1] + 5} · ${10 * big[1] + 5} im Kopf, schneller als dein Taschenrechner.“ Es geht um Zahlen, die auf 5 enden.`), ...(level === 2 ? [table(["Aufgabe", "Ergebnis"], [1, 2, 3].map((n) => [`${10 * n + 5}²`, fmt(sq(n))]))] : [])];
    const stepTab = st(
      "Rechne die Zahlen aus und suche ein Muster.",
      [table(["Aufgabe", "Ergebnis"], tri.map((n, i) => [`${10 * n + 5}²`, i < 2 ? [fmt(sq(n))] : [sgap(sq(n), { width: 5, signed: false })]]) as never)],
      "Zerlege das Quadrat: erst die Zehner mal die ganze Zahl, dann die 5 mal die ganze Zahl.",
      `Rechne ${10 * tri[2] + 5} · ${10 * tri[2]} und ${10 * tri[2] + 5} · 5 und addiere.`,
      `Die Quadrate sind ${tri.map((n) => fmt(sq(n))).join(", ")}.; Alle enden auf 25.`,
    );
    const stepBig = st(
      `Nimm die Wette an: Bestimme ${10 * big[0] + 5}² und ${10 * big[1] + 5}², ohne lang zu rechnen.`,
      [text(`${10 * big[0] + 5}² = `, sgap(sq(big[0]), { width: 6, signed: false, mistakes: [mk(sq(big[0]) - 25, "Die letzten beiden Ziffern fehlen noch. Welche stehen bei allen Quadraten hinten?")] })),
        text(`${10 * big[1] + 5}² = `, sgap(sq(big[1]), { width: 6, signed: false, mistakes: [mk(sq(big[1]) - 25, "Die letzten beiden Ziffern fehlen noch.")] }))],
      "Schau bei deinen Ergebnissen auf die Ziffern vor der 25. Wie hängen sie mit der Zahl vor der 5 zusammen?",
      `Vergleiche bei ${10 * tri[0] + 5}² die Zahl vor der 25 mit ${tri[0]} und mit ${tri[0] + 1}.`,
      `Vor der 25 steht n mal (n + 1).; ${big[0]} · ${big[0] + 1} = ${big[0] * (big[0] + 1)}, also ${fmt(sq(big[0]))}. ${big[1]} · ${big[1] + 1} = ${big[1] * (big[1] + 1)}, also ${fmt(sq(big[1]))}.`,
    );
    const n = tri[1];
    const stepPic = st(
      `Warum klappt das? Das Quadrat mit der Seite ${10 * n + 5} wird zerschnitten und neu gelegt. Wie breit und wie hoch ist das große Rechteck ohne das graue Stück?`,
      [squarePuzzle(n), text("hoch: ", sgap(10 * n, { width: 4, signed: false }), "   breit: ", sgap(10 * n + 10, { width: 4, signed: false, mistakes: [mk(10 * n + 5, "Auch der zweite beige Streifen gehört zur Breite.")] }))],
      "Schau rechts auf die Zahlen am Rand. Aus welchen Stücken setzt sich die Breite zusammen?",
      `Die Breite ist ${10 * n} und noch zwei Streifen mit je 5.`,
      `Höhe ${10 * n}, Breite ${10 * n} + 5 + 5 = ${10 * n + 10}.; ${10 * n} · ${10 * n + 10} = ${10 * n * (10 * n + 10)}, das sind ${n * (n + 1)} Hunderter. Dazu 25.`,
    );
    if (level === 1) return { intro, steps: [stepTab, stepBig, stepPic] };
    const stepTerm = st(
      "Jetzt für jede Zahl auf 5: Die Zahl ist 10n + 5. Rechne (10n + 5)² aus und fasse zusammen.",
      [text("(10n + 5)² = ", tg("100n^2+100n+25", ["n"], { form: "combined", powers: true, mistakes: [
        { term: "100n^2+25", message: "Im Bild gibt es zwei beige Streifen. Wie groß sind sie zusammen?" },
        { term: "100n^2+50n+25", message: "Ein beiges Rechteck ist 10n mal 5 groß. Es gibt zwei davon." },
      ] }))],
      "Denk an das Bild: Welche vier Teile hat das Quadrat mit den Seiten 10n + 5?",
      "Berechne die Flächen: das große Quadrat, die beiden Streifen und das kleine Quadrat.",
      "(10n)² + 2 · 10n · 5 + 5².; = 100n² + 100n + 25.",
    );
    const stepFactor = st(
      "Die Zahl vor der 25 sind die Hunderter. Schreibe das Ergebnis als 100 · ▢ + 25.",
      [text("(10n + 5)² = 100 · (", tg("n^2+n", ["n"], { mistakes: [{ term: "n^2", message: "Klammere aus beiden Gliedern 100n² + 100n die 100 aus." }] }), ") + 25")],
      "Klammere aus den ersten beiden Gliedern die 100 aus.",
      "100n² geteilt durch 100 und 100n geteilt durch 100: Was bleibt in der Klammer?",
      "100n² + 100n = 100 · (n² + n).; n² + n ist n · (n + 1), genau dein Muster.",
    );
    return { intro, steps: [stepBig, stepPic, stepTerm, stepFactor] };
  }
  // Stufe 3: Produkte (m − d) · (m + d)
  const [m1, m2, m3, m4] = sample(rng, [20, 30, 40, 50, 60, 70, 80, 100], 4);
  const d1 = pick(rng, [1, 2]), d2 = pick(rng, [3, 4]), d3 = pick(rng, [2, 3, 4]), d4 = randInt(rng, 3, 6);
  const intro = [text(`Wer rechnet ${m3 - d3} · ${m3 + d3} schneller, du oder der Taschenrechner? Dahinter steckt ein Trick mit der Zahl in der Mitte.`)];
  const stepTab = st(
    "Rechne die Produkte aus und vergleiche sie mit dem Quadrat der Mitte. Was fällt auf?",
    [table(["Produkt", "Quadrat der Mitte", "Ergebnis"], [
      [`${m1 - d1} · ${m1 + d1}`, `${m1}² = ${fmt(m1 * m1)}`, [sgap(m1 * m1 - d1 * d1, { width: 6, signed: false, mistakes: [mk(m1 * m1, "Das ist nur das Quadrat der Mitte.")] })]],
      [`${m2 - d2} · ${m2 + d2}`, `${m2}² = ${fmt(m2 * m2)}`, [sgap(m2 * m2 - d2 * d2, { width: 6, signed: false, mistakes: [mk(m2 * m2, "Das ist nur das Quadrat der Mitte.")] })]],
    ] as never)],
    "Zerlege zum Rechnen, zum Beispiel 57 · 63 = 57 · 60 + 57 · 3.",
    "Vergleiche bei jeder Zeile das Produkt mit dem Quadrat der Mitte. Wie groß ist der Unterschied?",
    `${fmt(m1 * m1 - d1 * d1)} und ${fmt(m2 * m2 - d2 * d2)}.; Die Unterschiede sind ${d1 * d1} und ${d2 * d2}.`,
  );
  // Flächenbild: (8 − 2) · (8 + 2) wird zum Quadrat 8 · 8 ohne die Ecke 2 · 2
  const picture: Content = { t: "figure", width: 27, height: 10, items: [
    box(4, 2, 8, 6, { fill: "accent" }), box(12, 2, 2, 6, { fill: "coral" }), lab(9, 1.4, "m + d"), lab(2, 5, "m − d"),
    lab(16, 5, "→"),
    box(18, 2, 8, 6, { fill: "accent" }), box(18, 0, 6, 2, { fill: "coral" }), { k: "segment", from: [24, 0], to: [26, 0], dashed: true }, { k: "segment", from: [26, 0], to: [26, 2], dashed: true }, lab(22, 9, "m"),
  ] };
  const stepPic = st(
    "Das beige Stück wird abgeschnitten und oben angelegt. Was fehlt dann noch zu einem vollen Quadrat mit der Seite m?",
    [text(`Nenne die Zahl in der Mitte m und den Abstand zur Mitte d. Aus ${m1 - d1} · ${m1 + d1} wird so (m − d) · (m + d). Links im Bild ist das ein Rechteck.`), picture, choose(rng, "ein kleines Quadrat mit der Seite d", ["ein Streifen mit den Seiten m und d", "zwei Quadrate mit der Seite d", "nichts, es ist genau das Quadrat"], [
      "Die Lücke ist oben rechts. Wie breit und wie hoch ist sie?",
      "Im Bild ist nur eine Ecke frei. Wie oft fehlt sie?",
      "Schau oben rechts: Dort ist noch ein Feld gestrichelt.",
    ])],
    "Das beige Stück hat die Breite d. Passt es oben genau bis zum Rand?",
    "Das beige Stück ist nur m − d lang, das Quadrat ist m breit. Wie viel fehlt?",
    "Nach dem Umlegen fehlt ein Quadrat d · d.; Darum ist (m − d) · (m + d) = m² − d².",
  );
  const stepUse = st(
    `Jetzt schnell: ${m3 - d3} · ${m3 + d3}.`,
    [text(sgap(m3 * m3 - d3 * d3, { width: 6, signed: false, mistakes: [mk(m3 * m3, "Das ist das Quadrat der Mitte. Was fehlt?"), mk(m3 * m3 - d3, "Zieh das Quadrat des Abstands ab, nicht den Abstand.")].filter((m) => m.value !== m3 * m3 - d3 * d3) }))],
    "Welche Zahl liegt in der Mitte, und wie weit sind die beiden Zahlen davon entfernt?",
    `Die Mitte ist ${m3}, der Abstand ist ${d3}. Denk an das Bild.`,
    `${m3}² − ${d3}² = ${fmt(m3 * m3)} − ${d3 * d3} = ${fmt(m3 * m3 - d3 * d3)}.`,
  );
  const P = m4 * m4 - d4 * d4;
  const stepBack = st(
    `Rückwärts: ${fmt(P)} ist ein Produkt aus zwei Zahlen, die gleich weit von ${m4} entfernt sind. Welche zwei sind es?`,
    [{ t: "solset", answer: [[m4 - d4, m4 + d4]], pairs: true, fields: 1, accept: `x + y = ${2 * m4} and x*y = ${P}`, noEmpty: true, allLabel: false, lead: "Zahlenpaar ∈", signed: false }],
    "Wie groß ist der Unterschied zwischen dem Produkt und dem Quadrat der Mitte?",
    `${m4}² = ${fmt(m4 * m4)}. Was fehlt zu ${fmt(P)}, und was sagt dir das über den Abstand?`,
    `${fmt(m4 * m4)} − ${fmt(P)} = ${d4 * d4} = ${d4}².; Die Zahlen sind ${m4 - d4} und ${m4 + d4}.`,
  );
  const stepTerm = st(
    "Jetzt die Begründung mit Buchstaben. Multipliziere aus und fasse zusammen.",
    [text("(m − d) · (m + d) = ", tg("m^2-d^2", ["m", "d"], { form: "combined", powers: true, mistakes: [
      { term: "m^2+d^2", message: "Die beiden mittleren Produkte heben sich auf, und das letzte hat ein Minus." },
      { term: "m^2-2md+d^2", message: "Das wäre (m − d)². Hier stehen zwei verschiedene Klammern." },
    ] }))],
    "Jedes Glied der ersten Klammer mal jedes Glied der zweiten.",
    "Vier Produkte entstehen. Welche zwei heben sich auf?",
    "m² + md − dm − d².; md und −dm heben sich auf: m² − d².",
  );
  return { intro, steps: [stepTab, stepPic, stepUse, stepBack, stepTerm] };
}

// ===========================================================================
// knobel-term-beet: Der Weg ums Beet

function beet(level: Lvl, rng: () => number): Draft {
  const w = pick(rng, [1, 2, 3]);
  const c = level === 3 ? randInt(rng, 2, 4) : 0; // Beet x mal (x + c)
  const wall = level === 2; // an der Hauswand: Weg nur an drei Seiten
  const x = randInt(rng, 5, 12);
  const [FL, FW] = pick(rng, [[100, 60], [105, 70], [90, 50], [110, 75]]);
  const diff = wall ? 4 * w : 8 * w;
  const lin = wall ? 3 * w : 4 * w;
  const konst = wall ? 2 * w * w : 2 * w * c + 4 * w * w;
  const area = lin * x + konst;
  // Skizze: Beet in der Mitte, gerade Stücke blau, Ecken beige
  const bw = 8, bh = level === 3 ? 10 : 8, s = 2;
  const x0 = 2, y0 = 2;
  const sides: FigureItem[] = [
    ...(wall ? [] : [box(x0 + s, y0, bw, s, { fill: "accent" }), box(x0, y0, s, s, { fill: "coral" }), box(x0 + s + bw, y0, s, s, { fill: "coral" })]),
    box(x0, y0 + s, s, bh, { fill: "accent" }), box(x0 + s + bw, y0 + s, s, bh, { fill: "accent" }),
    box(x0 + s, y0 + s + bh, bw, s, { fill: "accent" }),
    box(x0, y0 + s + bh, s, s, { fill: "coral" }), box(x0 + s + bw, y0 + s + bh, s, s, { fill: "coral" }),
  ];
  const fig: Content = { t: "figure", width: 2 * s + bw + 5, height: 2 * s + bh + 3, items: [
    ...sides,
    box(x0 + s, y0 + s, bw, bh, { label: "Beet" }),
    ...(wall ? [{ k: "segment" as const, from: [x0, y0 + s] as Pt, to: [x0 + 2 * s + bw, y0 + s] as Pt }, lab(x0 + s + bw / 2, y0 + s - 0.8, "Hauswand")] : []),
    lab(x0 + s + bw / 2, y0 + s + bh - 0.8, "x"),
    ...(c ? [lab(x0 + s + 1.4, y0 + s + bh / 2, `x + ${c}`)] : [lab(x0 + s + 0.8, y0 + s + bh / 2, "x")]),
    lab(x0 + s / 2, y0 + 2 * s + bh + 0.6, `${w} m`),
  ] };
  const beetWord = c ? `ein rechteckiges Beet (x Meter breit, x + ${c} Meter lang)` : "ein quadratisches Beet (Seite x Meter)";
  const intro = [text(wall
    ? `Um ${beetWord} an einer Hauswand führt an den drei freien Seiten ein Weg, ${w} m breit. Genauso ein Weg führt an drei Seiten um ein Sportfeld, ${FL} m lang und ${FW} m breit.`
    : `Um ${beetWord} führt ringsum ein Weg, ${w} m breit. Genauso ein Weg führt um einen Fußballplatz, ${FL} m lang und ${FW} m breit.`), fig];
  const stepGuess = guess(
    `Man misst außen am Weg entlang und innen am Weg entlang${wall ? " (nur an den drei Seiten)" : ""}. Vermute zuerst: Wo ist der Unterschied zwischen außen und innen größer?`,
    ["beim Beet", "beim großen Platz", "bei beiden gleich"],
    2,
  );
  const stepBeet = st(
    "Prüfe es: Um wie viel Meter ist der äußere Rand beim Beet länger als der innere?",
    [text("außen − innen = ", sgap(diff, { width: 3, signed: false, unit: "m", mistakes: [mk(wall ? 2 * w : 4 * w, "An jeder Ecke wächst der Rand. Zähle, wie oft die Wegbreite dazukommt.")].filter((m) => m.value !== diff) }))],
    "Schreibe die Länge des äußeren Rands mit x auf und die des inneren. Ziehe sie voneinander ab.",
    wall ? "Außen sind zwei Seiten je x + Wegbreite lang und die Vorderseite x + zweimal die Wegbreite." : "Jede Seite außen ist zwei Wegbreiten länger als die Seite innen.",
    wall ? `Außen: (x + ${2 * w}) + 2 · (x + ${w}). Innen: 3 · x.; Unterschied: ${diff} m.` : `Jede der vier Seiten wird außen um ${2 * w} m länger.; 4 · ${2 * w} = ${diff} m, egal wie groß x ist.`,
  );
  const stepBig = st(
    "Und beim großen Platz? Rechne oder überlege.",
    [text("außen − innen = ", sgap(diff, { width: 3, signed: false, unit: "m", mistakes: [] }))],
    "Schau, welche Länge in deiner Rechnung für das Beet übrig geblieben ist.",
    "Was passiert mit den Längen der Seiten, wenn du innen und außen voneinander abziehst?",
    `Die Seitenlängen heben sich beim Abziehen auf.; Wieder ${diff} m: Nur die Wegbreite zählt.`,
  );
  const wayAnswer = `${lin}x+${konst}`;
  const stepArea = st(
    "Jetzt die Fläche des Wegs um das Beet. Setze sie aus den blauen Streifen und beigen Ecken zusammen und fasse zusammen.",
    [fig, text("Fläche = ", tg(wayAnswer, ["x"], { form: "combined", mistakes: [
      { term: `${lin}x`, message: "Die beigen Ecken fehlen noch. Wie groß ist eine Ecke?" },
      { term: `${lin}x+${w * w}`, message: "Zähle die Ecken: Wie viele beige Quadrate gibt es?" },
    ] }))],
    "Rechne die Fläche der Streifen und der Ecken einzeln und addiere sie.",
    `Ein Streifen ist ${w} m breit. Eine Ecke ist ${w} m mal ${w} m groß. Wie viele von jeder Sorte gibt es?`,
    wall
      ? `Streifen: ${w} · x + 2 · ${w} · x. Ecken: 2 · ${w} · ${w}.; Zusammen ${lin}x + ${konst}.`
      : c
        ? `Streifen: 2 · ${w} · x + 2 · ${w} · (x + ${c}). Ecken: 4 · ${w * w}.; Zusammen ${lin}x + ${konst}.`
        : `Streifen: 4 · ${w} · x. Ecken: 4 · ${w * w}.; Zusammen ${lin}x + ${konst}.`,
  );
  const stepBack = st(
    `Rätsel: Für den Weg um das Beet braucht man ${area} m² Pflaster. Wie breit ist das Beet?`,
    [text("x = ", sgap(x, { width: 3, signed: false, unit: "m", mistakes: [mk(area / lin, "Ziehe zuerst die Ecken ab, erst dann teilst du.")].filter((m) => Number.isInteger(m.value) && m.value !== x) }))],
    "Nutze deinen Term für die Fläche. Was muss gelten?",
    "Stelle eine Gleichung auf: dein Term ist gleich der Pflasterfläche. Löse sie nach x auf.",
    `${lin}x + ${konst} = ${area}.; ${lin}x = ${area - konst}, also x = ${x} m.`,
  );
  return { intro, steps: [stepGuess, stepBeet, stepBig, stepArea, stepBack] };
}

export const k8Knobel3Blocks: BlockDef[] = [
  block("knobel-term-zauber", ALL, zauber),
  block("knobel-term-quadrate", ALL, quadrate),
  block("knobel-term-beet", ALL, beet),
];
