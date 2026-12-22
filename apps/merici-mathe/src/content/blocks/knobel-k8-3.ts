// Klasse 8 · Kapitel 3 · Terme: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Terme prüft die App auf Gleichwertigkeit (jede richtige Schreibweise zählt), Begründungen sind Auswahlfragen.

import type { BlockDef, Content, Pt, TermGap } from "../types";
import {
  ALL, block, choose, selectMix, type Draft, fmt, mk, pick, randInt, retry, sample, sgap, st, table, text,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

/** Termlücke mit Variablen-Tasten */
const tg = (answer: string, vars: string[], extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, vars, width: Math.max(8, answer.length + 2), ...extra });
/** Zahl mal Variable für Antworttexte: 1n → n */
const coef = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);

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
    const e = retry(() => { const v = level === 1 ? randInt(rng, 0, 6) : randInt(rng, 2, 9); return v === a ? null : v; });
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
        ...(e === 0 ? {} : { mistakes: [{ term: linTerm(1, k * a + shift), message: `Beim Teilen durch ${k} wird jedes Glied geteilt, auch die Zahl ohne n.` }] }) },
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
  const n1 = retry(() => { const v = level === 3 ? randInt(rng, 2, 6) : randInt(rng, 3, 9); return stages.some((s) => s.say.includes(`${v}`)) ? null : v; });
  const rowsNum = stages.map((s, i) => [s.say, i === 0 ? `${n1}` : [sgap(s.value(n1), { width: 4, signed: false })]]);
  const stepNum = st(
    `Probiere den Zaubertrick mit der Zahl ${n1}. Rechne Schritt für Schritt.`,
    [table(["Anweisung", `Mit ${n1}`], rowsNum as (string | ReturnType<typeof sgap>[])[][])],
    "Rechne in jeder Zeile mit dem Ergebnis der Zeile davor weiter.",
    `Beginne mit ${n1}. Das Ergebnis der ersten Anweisung ist die Eingabe der nächsten.`,
    `Die Ergebnisse nacheinander: ${stages.map((s) => fmt(s.value(n1))).join(", ")}.; Am Ende steht ${fmt(result)}.`,
  );
  const n2 = n1 + randInt(rng, 7, 40);
  const n3 = n2 + randInt(rng, 5, 30);
  const stepOther = st(
    `Probiere noch zwei größere Zahlen aus. Was kommt heraus, wenn du dir ${n2} und wenn du dir ${n3} denkst?`,
    [text(`Bei ${n2} kommt `, sgap(result, { width: 4, signed: false, mistakes: [mk(stages[lastIdx - 1].value(n2), "Das ist das Ergebnis der Zeile davor. Gehe den Trick bis zur letzten Anweisung weiter.")] }), ` heraus, bei ${n3} kommt `, sgap(result, { width: 4, signed: false, mistakes: [mk(stages[lastIdx - 1].value(n3), "Das ist das Ergebnis der Zeile davor. Gehe den Trick bis zur letzten Anweisung weiter.")] }), " heraus.")],
    "Rechne die Anweisungen mit jeder Zahl Schritt für Schritt durch und schreibe die Zwischenergebnisse auf.",
    `Gehe alle Anweisungen mit ${n2} und dann mit ${n3} durch. Vergleiche die Ergebnisse mit dem für ${n1}.`,
    `Mit ${n2} und mit ${n3} kommt jedes Mal ${fmt(result)} heraus.; Das Ergebnis hängt nicht von der gedachten Zahl ab.`,
  );
  const stepSee = st(
    `Du hast mit ${n1} gerechnet. Was vermutest du, wenn du dir eine ganz andere Zahl denkst, zum Beispiel ${n2}?`,
    [choose(rng, "Es kommt wieder dasselbe heraus, egal welche Zahl man sich denkt.", [
      "Das Ergebnis wird größer, wenn die gedachte Zahl größer wird.",
      "Das Ergebnis ist am Schluss immer die gedachte Zahl.",
      "Das Ergebnis hängt davon ab, ob die gedachte Zahl gerade oder ungerade ist, denn bei ungeraden Zahlen kommt etwas anderes heraus als bei geraden.",
    ], [
      `Probiere es mit ${n2}: Wird das Ergebnis größer als bei ${n1}?`,
      `Die gedachte Zahl war ${n1}. Ist das Ergebnis in der Tabelle ${n1}?`,
      `Probiere eine gerade und eine ungerade Zahl und vergleiche die Ergebnisse.`,
    ])],
    "Schau auf die letzte Zeile der Tabelle und überlege, wie sie von der gedachten Zahl abhängt.",
    "Rechne probehalber mit einer ganz anderen Zahl durch und vergleiche das Ergebnis.",
    "Das Ergebnis ändert sich nicht, wenn man eine andere Zahl denkt.; Das prüfst du im nächsten Schritt.",
  );
  const termRows = stages.map((s, i) => [s.say, i === 0 ? "n" : [tg(s.term, ["n"], {
    ...(level === 3 ? { powers: true } : {}),
    ...(level === 3 && i === 1 ? { form: "combined" as const } : {}),
    ...(s.mistakes ? { mistakes: s.mistakes } : {}),
  })]]);
  const stepTerms = st(
    "Jetzt für jede Zahl n. Schreibe nach jeder Anweisung den Term mit n auf. Fasse zusammen, wo es geht.",
    [table(["Anweisung", "Term mit n"], termRows as (string | TermGap[])[][])],
    "Starte mit n. Schreibe nach jeder Anweisung auf, was mit dem Term passiert. Klammern brauchst du, wenn du mit einer Summe rechnest.",
    level === 3
      ? "Beim Ausmultiplizieren der beiden Klammern entstehen vier Produkte: n mal n, n mal die erste Zahl, n mal die zweite Zahl und die beiden Zahlen mal einander."
      : "Wenn du mit einer Klammer multiplizierst, multiplizierst du jedes Glied in der Klammer.",
    `Die Terme nacheinander: ${stages.map((s) => showTerm(s.term)).join(", ")}.`,
  );
  const right = level === 3
    ? "Alle Glieder mit n heben sich auf, übrig bleibt das Produkt der beiden Zahlen."
    : `Nach dem Teilen steht ${result === 0 ? "n" : `n + ${fmt(result)}`}. Zieht man n ab, bleibt ${fmt(result)}.`;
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
  return {
    intro: [text(level === 3 ? "Ein Zahlenzauber mit Quadraten. Du denkst dir eine Zahl n und rechnest nach den Anweisungen." : "Ein Zahlenzauber. Du denkst dir eine Zahl n und rechnest nach den Anweisungen.")],
    steps: [stepNum, stepSee, stepOther, stepTerms, stepWhy],
  };
}

// ===========================================================================
// knobel-term-quadrate: Quadrate auf Fünf und Produkte um die Mitte

function quadrate(level: Lvl, rng: () => number): Draft {
  const sq = (n: number) => (10 * n + 5) ** 2;
  const nn = (m: number) => m * (m + 1);
  if (level < 3) {
    const first = randInt(rng, 1, 3);
    const ns = [0, 1, 2, 3, 4].map((i) => first + i);
    const gapRows = [2, 3, 4];
    const rows = ns.map((n, i) => [`${10 * n + 5}²`, gapRows.includes(i) ? [sgap(sq(n), { width: 5, signed: false })] : [fmt(sq(n))]]);
    const stepTab = st(
      "Rechne die Quadrate von Zahlen, die auf 5 enden. Die ersten beiden sind schon ausgerechnet.",
      [table(["Aufgabe", "Ergebnis"], rows as (string | ReturnType<typeof sgap>[])[][])],
      `Quadrieren heißt: die Zahl mit sich selbst multiplizieren. Rechne zum Beispiel ${10 * ns[2] + 5} · ${10 * ns[2] + 5} schriftlich oder zerlegt.`,
      `Rechne ${10 * ns[2] + 5}² = ${10 * ns[2] + 5} · ${10 * ns[2] + 5} zerlegt in ${10 * ns[2]} · ${10 * ns[2] + 5} und 5 · ${10 * ns[2] + 5} und addiere. Schau danach auf die Ergebnisse: Was fällt dir auf?`,
      `Die Quadrate sind ${ns.map((n) => fmt(sq(n))).join(", ")}.; Alle enden auf 25.`,
    );
    const [m1, m2] = sample(rng, level === 1 ? [first + 5, first + 6, first + 7, first + 8, first + 9] : [8, 9, 10, 11, 12, 13], 2).sort((u, v) => u - v);
    const pre = (m: number) => `${nn(m)}`;
    const stepPredict = st(
      level === 1
        ? "Bestimme die Quadrate ohne langes Rechnen. Suche dafür ein Muster in der Tabelle."
        : "Die Ergebnisse haben ein Muster. Nutze es und bestimme auch große Quadrate ohne langes Rechnen.",
      [text(`${10 * m1 + 5}² = `, sgap(sq(m1), { width: 6, signed: false, mistakes: [mk(sq(m1) - 25, "Die letzten beiden Ziffern fehlen noch. Welche stehen bei allen Quadraten hinten?"), mk(Number(pre(m1) + "5"), "Hinten stehen zwei Ziffern, nicht eine.")] }), "   ", `${10 * m2 + 5}² = `, sgap(sq(m2), { width: 6, signed: false, mistakes: [mk(sq(m2) - 25, "Die letzten beiden Ziffern fehlen noch. Welche stehen bei allen Quadraten hinten?")] }))],
      level === 1 ? "Schau auf die Ziffern vor der 25 in der Tabelle. Wie hängen sie mit den Zehnerzahlen zusammen?" : `Schau auf die Ziffern vor der 25. Bei ${10 * ns[0] + 5}² steht ${nn(ns[0])}, bei ${10 * ns[1] + 5}² steht ${nn(ns[1])}, bei ${10 * ns[2] + 5}² steht ${nn(ns[2])}. Wie hängen diese Zahlen mit ${ns[0]}, ${ns[1]}, ${ns[2]} zusammen?`,
      `Wie hängt die Zahl vor der 25 mit der Zehnerzahl zusammen? Prüfe es an den Zeilen der Tabelle, dann für ${10 * m1 + 5}.`,
      `Vor der 25 steht Zehnerzahl mal nächste Zahl.; ${10 * m1 + 5}²: ${m1} · ${m1 + 1} = ${nn(m1)}, dahinter 25, also ${fmt(sq(m1))}. ${10 * m2 + 5}²: ${m2} · ${m2 + 1} = ${nn(m2)}, also ${fmt(sq(m2))}.`,
    );
    const steps = level === 1 ? [stepTab] : [stepTab, stepPredict];
    if (level === 2) {
      steps.push(st(
        "Jetzt kommt die Begründung. Die Zahl ist 10n + 5. Rechne (10n + 5)² aus, ohne Klammern und mit zusammengefassten Gliedern.",
        [text("(10n + 5)² = ", tg("100n^2+100n+25", ["n"], { form: "combined", powers: true, mistakes: [
          { term: "100n^2+25", message: "Beim Quadrieren entsteht auch das doppelte Produkt aus 10n und 5. Wie lautet es?" },
          { term: "100n^2+50n+25", message: "Das doppelte Produkt aus 10n und 5 ist 2 · 10n · 5. Rechne es aus." },
        ] }))],
        "Nutze die erste binomische Formel: (a + b)² = a² + 2ab + b². Was sind hier a und b?",
        "a = 10n und b = 5. Berechne a², 2ab und b² einzeln.",
        "(10n + 5)² = (10n)² + 2 · 10n · 5 + 5².; = 100n² + 100n + 25.",
      ));
      steps.push(st(
        "Warum klappt das Muster für jedes n? Welche Begründung stimmt?",
        [choose(rng, "Es gilt 100n² + 100n = 100 · n · (n + 1), dahinter kommt die 25.", [
          "Es gilt (10n + 5)² = 100n² + 25, also kommt nur das n² vor der 25.",
          "Es gilt (10n + 5)² = 100n + 25, die 25 steht dahinter.",
          "Es gilt (10n + 5)² = 100n² + 100n + 25, und weil 100n² + 100n immer durch 100 teilbar ist, endet die Zahl auf 25, mehr folgt daraus nicht.",
        ], [
          "Beim Quadrieren entsteht auch das doppelte Produkt aus 10n und 5. Wie lautet es?",
          "Das Quadrat von 10n ist 100n², nicht 100n. Rechne (10n + 5)² noch einmal aus.",
          "Das erklärt nur die Endziffern. Aber warum steht vorn gerade n · (n + 1)? Klammere aus 100n² + 100n die 100n aus.",
        ])],
        "Schau auf die ersten beiden Glieder 100n² + 100n. Was haben beide gemeinsam?",
        "Klammere 100n aus: 100n² + 100n = 100n · (…). Was steht in der Klammer?",
        "100n² + 100n = 100 · n · (n + 1).; Das mal 100 schiebt die Zahl n · (n + 1) um zwei Stellen nach vorn, 25 kommt dahinter.",
      ));
    } else {
      steps.push(st(
        "Schau auf die Ergebnisse der Tabelle. Welche Beobachtung passt zu allen Quadraten?",
        [choose(rng, "Vor der 25 steht „Zehnerzahl mal die nächste Zahl“, zum Beispiel 3 · 4 = 12.", [
          "Vor der 25 steht die Zehnerzahl plus 1.",
          "Vor der 25 steht „Zehnerzahl mal Zehnerzahl“, z. B. 3 · 3 = 9.",
          "Vor der 25 steht das Doppelte der Zehnerzahl, zum Beispiel 2 · 3 = 6, denn mit der Zehnerzahl wächst auch die Zahl vor der 25 gleichmäßig weiter.",
        ], [
          `Prüfe es bei ${10 * ns[2] + 5}²: Zehnerzahl ${ns[2]}, plus 1 ergibt ${ns[2] + 1}, aber das Ergebnis ${fmt(sq(ns[2]))} beginnt mit ${nn(ns[2])}.`,
          `Prüfe es bei ${10 * ns[1] + 5}²: Zehnerzahl ${ns[1]}, ${ns[1]} · ${ns[1]} = ${ns[1] ** 2}, aber das Ergebnis ${fmt(sq(ns[1]))} beginnt mit ${nn(ns[1])}.`,
          `Prüfe es bei ${10 * ns[2] + 5}²: Zehnerzahl ${ns[2]}, das Doppelte ${2 * ns[2]}, aber das Ergebnis ${fmt(sq(ns[2]))} beginnt mit ${nn(ns[2])}.`,
        ])],
        `Vergleiche die Zahlen vor der 25 mit den Zehnerzahlen ${ns.join(", ")}.`,
        `Vor der 25 stehen ${ns.map(nn).join(", ")}. Wie kommt jede Zahl aus der Zehnerzahl zustande? Schau auch auf die Zehnerzahl darüber.`,
        `${ns.slice(0, 3).map((n) => `${nn(n)} = ${n} · ${n + 1}`).join(", ")}.; Zehnerzahl mal die nächste Zahl, dann 25.`,
      ));
      steps.push(stepPredict);
    }
    return { intro: [text("Quadrate von Zahlen, die auf 5 enden, haben ein Muster.")], steps };
  }
  // Stufe 3: Produkte (m − d) · (m + d)
  const [mA, mB, mC, mD] = sample(rng, [20, 30, 40, 50, 60, 100, 200], 4);
  const dOf = (mid: number) => pick(rng, mid >= 100 ? [1, 2, 3] : [1, 2]);
  const m = mA, d = dOf(mA), m2 = mB, m0 = mC;
  let d2 = dOf(mB);
  const d0 = dOf(mC);
  // Wären alle Abstände 1 (oder alle 2), träfe auch „um den Abstand“ (oder „um das Doppelte“) auf jede Zeile zu
  if (d === d2 && d === d0 && d <= 2) d2 = 3 - d;
  // Rückmeldungen an einer Zeile zeigen, an der die falsche Beobachtung wirklich nicht stimmt
  const lines = [[m, d], [m2, d2], [m0, d0]];
  const [mOne, dOne] = lines.find(([, v]) => v !== 1)!;
  const [mTwo, dTwo] = lines.find(([, v]) => v !== 2)!;
  const stepTab = st(
    "Rechne die Produkte aus und vergleiche sie mit dem Quadrat der Zahl in der Mitte.",
    [table(["Produkt", "Quadrat der Mitte", "Ergebnis"], [
      [`${m0 - d0} · ${m0 + d0}`, `${m0}² = ${fmt(m0 * m0)}`, `${fmt(m0 * m0 - d0 * d0)}`],
      [`${m - d} · ${m + d}`, `${m}² = ${fmt(m * m)}`, [sgap(m * m - d * d, { width: 5, signed: false, mistakes: [mk(m * m, "Das ist nur das Quadrat der Mitte. Wie viel unterscheidet sich das Produkt davon?")] })]],
      [`${m2 - d2} · ${m2 + d2}`, `${m2}² = ${fmt(m2 * m2)}`, [sgap(m2 * m2 - d2 * d2, { width: 6, signed: false, mistakes: [mk(m2 * m2, "Das ist nur das Quadrat der Mitte. Wie viel unterscheidet sich das Produkt davon?")] })]],
    ] as (string | ReturnType<typeof sgap>[])[][])],
    "Rechne das Produkt aus, zum Beispiel zerlegt. Vergleiche es mit dem Quadrat der Mitte. Wie groß ist der Unterschied?",
    `Das Produkt ${m - d} · ${m + d} rechnest du als ${m} · ${m + d} minus ${d} · ${m + d}.`,
    `${m - d} · ${m + d} = ${fmt(m * m - d * d)}; ${m2 - d2} · ${m2 + d2} = ${fmt(m2 * m2 - d2 * d2)}.; Alle Produkte liegen knapp unter dem Quadrat der Mitte.`,
  );
  const m3 = mD, d3 = dOf(mD);
  const stepSeeM = st(
    "Schau auf die Ergebnisse der Tabelle. Welche Beobachtung passt zu allen Zeilen?",
    [choose(rng, "Das Produkt liegt immer um das Quadrat des Abstands unter dem Quadrat der Mitte.", [
      "Das Produkt liegt um den Abstand unter dem Quadrat der Mitte.",
      "Das Produkt liegt um das Doppelte des Abstands unter dem Quadrat der Mitte.",
      "Das Produkt ist immer das Quadrat der Mitte, nur die letzte Ziffer ändert sich je nach dem Abstand der beiden Zahlen voneinander.",
    ], [
      `Prüfe es an ${mOne - dOne} · ${mOne + dOne}: Der Abstand ist ${dOne}, der Unterschied zum Quadrat ${dOne * dOne}. Ist das der Abstand?`,
      `Prüfe es an ${mTwo - dTwo} · ${mTwo + dTwo}: Der Abstand ist ${dTwo}, der Unterschied ${dTwo * dTwo}. Ist das das Doppelte des Abstands?`,
      `Prüfe es an ${m - d} · ${m + d} = ${fmt(m * m - d * d)}: Das ist nicht ${fmt(m * m)}. Wie groß ist der Unterschied?`,
    ])],
    "Berechne bei jeder Zeile den Unterschied zwischen dem Produkt und dem Quadrat der Mitte. Wie hängt er mit dem Abstand der Zahlen von der Mitte zusammen?",
    "In jeder Zeile liegen beide Zahlen gleich weit von der Mitte entfernt. Vergleiche diesen Abstand mit dem Unterschied.",
    "Der Unterschied ist in jeder Zeile das Quadrat des Abstands.; 49 · 51 = 50² − 1².",
  );
  const stepUse = st(
    `Nutze das Muster und rechne im Kopf: ${m3 - d3} · ${m3 + d3}.`,
    [text(`${m3 - d3} · ${m3 + d3} = `, sgap(m3 * m3 - d3 * d3, { width: 6, signed: false, mistakes: [mk(m3 * m3, `Das ist das Quadrat der Mitte. Wie viel musst du abziehen? Die beiden Zahlen liegen je ${d3} von ${m3} entfernt.`)] }))],
    "Die Mitte der beiden Zahlen ist das Quadrat, von dem du ausgehst. Wie viel weichen die Zahlen von der Mitte ab?",
    `Die Mitte ist ${m3}, die Zahlen liegen je ${d3} davon entfernt. Was ziehst du von ${fmt(m3 * m3)} ab?`,
    `${m3 - d3} · ${m3 + d3} = ${m3}² − ${d3}² = ${fmt(m3 * m3)} − ${d3 * d3} = ${fmt(m3 * m3 - d3 * d3)}.`,
  );
  const stepTerm = st(
    "Jetzt die Begründung mit Buchstaben. Multipliziere (m − d) · (m + d) aus und fasse zusammen.",
    [text("(m − d) · (m + d) = ", tg("m^2-d^2", ["m", "d"], { form: "combined", powers: true, mistakes: [
      { term: "m^2+d^2", message: "Beim Ausmultiplizieren entstehen m·d und −d·m. Was ergeben diese beiden Glieder zusammen?" },
      { term: "m^2-2md+d^2", message: "Das wäre (m − d)². Hier hast du zwei verschiedene Klammern: (m − d) und (m + d)." },
    ] }))],
    "Multipliziere jedes Glied der ersten Klammer mit jedem Glied der zweiten Klammer. Vier Produkte entstehen.",
    "m · m, m · d, −d · m und −d · d. Welche beiden Glieder heben sich auf?",
    "(m − d)(m + d) = m² + md − dm − d².; Die beiden Glieder mit m und d heben sich auf: m² − d².",
  );
  const stepWhy = st(
    "Warum liegt das Produkt immer genau d² unter dem Quadrat der Mitte? Welche Begründung stimmt?",
    [choose(rng, "Die Glieder mit m·d heben sich auf, es bleibt m² − d².", [
      "Es entsteht m² + d².",
      "Die Glieder mit m·d bleiben stehen, es entsteht m² + 2md − d².",
      "Beim Ausmultiplizieren entsteht nur m² − d², weil jede Klammer ein m und ein d enthält und man d² einfach abzieht, ohne dass etwas wegfällt.",
    ], [
      "Das Glied m·d kommt zweimal vor, mit Plus und mit Minus. Was ergeben diese beiden Glieder zusammen?",
      "Die beiden Glieder m·d und −d·m ergeben zusammen 0. Rechne es nach.",
      "Es entstehen vier Produkte, nicht zwei. Schau auf die beiden Glieder mit m und d: Was passiert mit ihnen?",
    ])],
    "Schau auf deinen ausmultiplizierten Term. Welche Glieder bleiben stehen, welche fallen weg?",
    "m · d und −d · m sind zwei Glieder. Was ergeben sie zusammen?",
    "m² + md − dm − d² = m² − d².; Weil md − dm = 0 ist, bleibt nur der Unterschied d².",
  );
  return { intro: [text("Zahlen, die gleich weit von einer Mitte entfernt sind, haben ein besonderes Produkt.")], steps: [stepTab, stepSeeM, stepUse, stepTerm, stepWhy] };
}

// ===========================================================================
// knobel-term-beet: Der Weg ums Beet

function beet(level: Lvl, rng: () => number): Draft {
  const w = level === 1 ? pick(rng, [1, 2]) : level === 2 ? pick(rng, [1, 2]) : pick(rng, [1, 2]);
  const c = level === 3 ? randInt(rng, 2, 4) : 0; // Beet x mal (x + c)
  const wall = level === 2; // Beet an der Hauswand: Weg nur an drei Seiten
  const dW = 2 * w;
  const dL = wall ? w : 2 * w;
  const gradient = dL + dW;
  const konst = dW * (c + dL);
  const long = c === 0 ? "x" : `x+${c}`;
  const outerW = `x+${dW}`;
  const outerL = `x+${c + dL}`;
  const area = (x: number) => gradient * x + konst;
  const x = randInt(rng, level === 3 ? 6 : 8, level === 3 ? 16 : 20);
  const exprL = `x + ${[c || null, ...(wall ? [w] : [w, w])].filter(Boolean).join(" + ")}`;
  const resL = `x + ${c + dL}`;
  const bigStr = (v: number) => `${v + dW} · ${v + c + dL}`;
  // Skizze: Beet innen, Weg außen
  const sc = 1.5;
  const iw = 6, ih = 6 + 1.2 * c;
  const left = 1, top = 1 + (wall ? 0 : w * sc);
  const ow = iw + 2 * w * sc, oh = ih + (wall ? w : 2 * w) * sc;
  const fig: Content = {
    t: "figure", width: Math.ceil(ow) + 2, height: Math.ceil(oh) + 3, items: [
      { k: "polygon", points: [[left, top - (wall ? 0 : w * sc)], [left + ow, top - (wall ? 0 : w * sc)], [left + ow, top - (wall ? 0 : w * sc) + oh], [left, top - (wall ? 0 : w * sc) + oh]], hatch: true },
      { k: "polygon", points: [[left + w * sc, top], [left + w * sc + iw, top], [left + w * sc + iw, top + ih], [left + w * sc, top + ih]], fill: true, label: "Beet" },
      ...(wall ? [{ k: "text" as const, at: [left + ow / 2 - 1.5, top - 0.5] as Pt, text: "Hauswand" }] : []),
    ],
  };
  const form = c === 0
    ? (wall ? "Das Beet ist ein Quadrat mit der Seitenlänge x Metern und liegt an einer Hauswand. Der Weg führt an den drei anderen Seiten entlang." : "Das Beet ist ein Quadrat mit der Seitenlänge x Metern. Rundherum führt ein Weg.")
    : `Das Beet ist ein Rechteck. Es ist x Meter breit und (x + ${c}) Meter lang. Rundherum führt ein Weg.`;
  const intro = [text(`${form} Der Weg ist ${w} m breit. Du berechnest die Fläche des Wegs.`), fig];
  const two = c !== 0 || wall;
  const lenWrong = wall ? `x+${c + 2 * w}` : `x+${c + w}`;
  const step1 = st(
    two ? "Wie breit und wie lang ist die große Fläche aus Beet und Weg?" : "Wie lang ist eine Seite der großen Fläche aus Beet und Weg?",
    [two
      ? text("Die große Fläche ist ", tg(outerW, ["x"], { mistakes: [{ term: `x+${w}`, message: "Der Weg liegt links und rechts vom Beet. Wie oft kommt seine Breite dazu?" }] }), " Meter breit und ", tg(outerL, ["x"], { mistakes: [{ term: lenWrong, message: wall ? "Der Weg liegt nur auf einer Seite der Länge, die andere Seite ist die Hauswand. Rechne noch einmal." : "Der Weg liegt oben und unten. Wie oft kommt seine Breite zur Länge dazu?" }] }), " Meter lang.")
      : text("Die große Fläche ist ", tg(outerW, ["x"], { mistakes: [{ term: `x+${w}`, message: "Der Weg liegt auf beiden Seiten des Beets. Wie oft kommt seine Breite zur Seitenlänge dazu?" }] }), " Meter lang.")],
    (wall ? "Der Weg läuft an drei Seiten des Beets entlang. Wie viel Meter kommen dadurch zur Breite und zur Länge dazu?" : "Der Weg läuft an jeder Seite des Beets entlang. Wie viel Meter kommen dadurch zur Breite und zur Länge dazu?"),
    wall
      ? `Der Weg ist ${w} m breit. Er liegt links und rechts vom Beet, aber nur auf einer Seite der Länge, denn dort ist die Hauswand.`
      : `Der Weg ist ${w} m breit und liegt auf beiden Seiten des Beets. Rechne die beiden Wegbreiten zusammen.`,
    `Breite: x + ${w} + ${w} = x + ${dW}.${two ? ` Länge: ${exprL === resL ? exprL : `${exprL} = ${resL}`}.` : ""}`,
  );
  const wayTerm = `(x+${dW})(x+${c + dL})-x(x+${c})`.replace("x(x+0)", "x^2");
  const bigOnly = `(x+${dW})(x+${c + dL})`;
  const step2 = st(
    "Stelle den Term für die Fläche des Wegs auf. Er ist die große Fläche ohne das Beet.",
    [text("Fläche des Wegs = ", tg(wayTerm, ["x"], { powers: true, width: 22, mistakes: [
      { term: bigOnly, message: "Das ist die ganze große Fläche. Der Weg ist nur der Teil ohne das Beet." },
    ] }))],
    "Rechne die große Fläche als Länge mal Breite und die Fläche des Beets ebenso. Wie hängen sie mit dem Weg zusammen?",
    `Große Fläche: (${outerW}) · (${outerL}). Beet: ${c ? `x · (${long})` : "x · x"}. Was ist der Weg im Verhältnis dazu?`,
    `Fläche des Wegs = große Fläche − Beet.; (x + ${dW})(x + ${c + dL}) − ${c ? `x(x + ${c})` : "x²"}.`,
  );
  const mist3 = [
    { term: `${gradient}x`, message: "Beim Ausmultiplizieren bleibt auch eine Zahl ohne x übrig. Schau auf die Glieder ohne x." },
    { term: `${gradient}x+${dW * dL}`, message: "Beim Ausmultiplizieren entstehen mehr Produkte. Rechne die Glieder ohne x noch einmal aus." },
    { term: `${gradient - 1}x+${konst}`, message: "Zähle die Glieder mit x noch einmal zusammen." },
  ].filter((m, i, all) => m.term !== `${gradient}x+${konst}` && all.findIndex((o) => o.term === m.term) === i);
  const step3 = st(
    "Vereinfache den Term der Weg-Fläche: ohne Klammern und so weit wie möglich zusammengefasst.",
    [text("Fläche des Wegs = ", tg(`${gradient}x+${konst}`, ["x"], { form: "combined", mistakes: mist3 }))],
    "Multipliziere zuerst die Klammern aus. Dann ziehst du die Fläche des Beets ab. Welche Glieder heben sich auf?",
    `Multipliziere die Klammern der großen Fläche aus. Welche Glieder entstehen, und welche davon kommen auch im Beet vor?`,
    `Ausmultipliziert und zusammengefasst ist die Fläche ${gradient}x + ${konst}.; Das x² fällt weg, weil es sowohl in der großen Fläche als auch im Beet vorkommt.`,
  );
  const step4 = st(
    `Der Weg soll um ein Beet mit x = ${x} Metern angelegt werden. Wie groß ist die Fläche des Wegs?`,
    [text("Der Weg hat ", sgap(area(x), { width: 4, signed: false, unit: "m²", mistakes: [mk(gradient * x, "Dabei fehlt die Zahl ohne x. Setze x in den ganzen Term ein.")] }), " Fläche.")],
    "Setze x in deinen vereinfachten Term ein.",
    `Setze x = ${x} in deinen vereinfachten Term ein. Was rechnest du zuerst?`,
    `${gradient} · ${x} + ${konst} = ${area(x)} m².; Probe: Große Fläche ${bigStr(x)} = ${(x + dW) * (x + c + dL)}, Beet ${x} · ${x + c} = ${x * (x + c)}, Unterschied ${(x + dW) * (x + c + dL) - x * (x + c)}.`,
  );
  // Knobelkern (Gegenbeispiel): doppelte Wegbreite oder doppeltes Beet, wird die Wegfläche doppelt so groß?
  const widerWay = rng() < 0.5;
  const areaNew = widerWay ? (x + 2 * dW) * (x + c + 2 * dL) - x * (x + c) : gradient * (2 * x) + konst;
  const more = areaNew > 2 * area(x);
  const sit = widerWay
    ? `Der Weg wird doppelt so breit gebaut (${2 * w} m statt ${w} m). Das Beet bleibt gleich, x = ${x} m.`
    : `Die Seitenlänge x wird verdoppelt (x = ${2 * x} m statt ${x} m). Der Weg bleibt ${w} m breit.`;
  const step5 = st(
    `${sit} Was vermutest du, bevor du rechnest: Wird die Fläche des Wegs doppelt so groß wie vorher?`,
    [{ t: "text", parts: ["Die Fläche des Wegs ist ", selectMix(rng, ["genau doppelt so groß wie vorher", "mehr als doppelt so groß wie vorher", "weniger als doppelt so groß wie vorher"], more ? 1 : 2, () => widerWay ? "Überlege, welche Teile des Wegs wachsen: die langen Seitenstücke und die Ecken. Wie ändern sie sich?" : "Überlege, welche Teile des Wegs wachsen: die Seitenstücke und die Ecken. Welche bleiben gleich?"), "."] }],
    "Zerlege den Weg in Seitenstücke und Eckstücke. Welche Teile ändern sich, und wie?",
    widerWay ? "Die Seitenstücke werden länger und breiter. Was geschieht mit den Eckstücken?" : "Die Seitenstücke werden länger, die Breite bleibt. Was geschieht mit den Eckstücken?",
    widerWay ? "Seitenstücke und Ecken wachsen beide, die Ecken sogar im Quadrat.; Deshalb wird die Fläche mehr als doppelt so groß." : "Nur die Seitenstücke wachsen, die Ecken bleiben gleich groß.; Deshalb wird die Fläche weniger als doppelt so groß.",
  );
  const step6 = st(
    `Prüfe deine Vermutung nach: Wie groß ist die Fläche des Wegs jetzt?`,
    [text("Der Weg hat jetzt ", sgap(areaNew, { width: 4, signed: false, unit: "m²", mistakes: [mk(2 * area(x), "Das wäre das Doppelte von vorher. Rechne die Fläche für die neuen Maße neu aus.")] }), " Fläche.")],
    widerWay ? "Setze die doppelte Wegbreite in dein Rechenschema ein: Wie ändern sich die Länge und die Breite der großen Fläche?" : "Setze die neue Seitenlänge in deinen vereinfachten Term ein.",
    widerWay ? "Wie lang und wie breit ist die große Fläche jetzt? Ziehe dann die Beetfläche ab." : "Welche Zahl setzt du jetzt für x ein?",
    `Neue Fläche: ${areaNew} m². Das Doppelte der alten Fläche wäre ${2 * area(x)} m².; ${more ? "Die Fläche wächst stärker, weil auch die Ecken größer werden." : "Die Fläche wächst schwächer, weil die Ecken gleich bleiben."}`,
  );
  return { intro, steps: [step1, step2, step3, step4, step5, step6] };
}

export const k8Knobel3Blocks: BlockDef[] = [
  block("knobel-term-zauber", ALL, zauber),
  block("knobel-term-quadrate", ALL, quadrate),
  block("knobel-term-beet", ALL, beet),
];
