// Qualifikationsphase · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu linearen Gleichungssystemen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken mit Bedingung (accept, distinct),
// Zahlenlücken in Formeln, Termfeld für Funktionsterme, Auswahl mit gezielter Rückmeldung je falscher Option.

import type { BlockDef, Level, Rng } from "../types";
import {
  S, blk, fm, line, linEq, linEqText, mr, mx, num, pick, pickOne, pt, randInt, retry, sample, shuffle, text, tf, tx, wl,
  polyInput, type Draft, type MathContent, type NumberGap,
} from "./util-knobel-k12";

// ===========================================================================
// knobel-qlgs-dritte: Die dritte Gleichung entscheidet

/** p · I + q · II als Text */
function comboText(p: number, q: number): string {
  const a = p === 1 ? "I" : p === -1 ? "−I" : `${fm(p)} · I`;
  const b = `${Math.abs(q) === 1 ? "" : `${fm(Math.abs(q))} · `}II`;
  return `${a} ${q < 0 ? "−" : "+"} ${b}`;
}

/** p · s1 + q · s2 = d als Rechnung */
const comboVals = (p: number, q: number, s1: number, s2: number, d: number): string =>
  `${p === 1 ? "" : `${fm(p)} · `}${pt(s1)} ${q < 0 ? "−" : "+"} ${Math.abs(q) === 1 ? "" : `${fm(Math.abs(q))} · `}${pt(s2)} = ${fm(d)}`;

/** linke Seite wie linEq, rechts nur „r“: Schritt 1 darf die rechte Seite noch nicht verraten, sie wird danach gesucht */
function linEqOffen(coefs: (number | NumberGap)[], vars: string[], lead: string): MathContent {
  const m = mx().t(lead);
  let first = true;
  coefs.forEach((c, i) => {
    if (typeof c === "number") {
      if (c === 0) return;
      const abs = Math.abs(c);
      m.t(first ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+");
      m.t(`${abs === 1 ? "" : tx(abs)}${vars[i]}`);
    } else {
      if (!first) m.t("+");
      m.gap(c).t(vars[i]);
    }
    first = false;
  });
  m.t("=r");
  return m.done("left");
}

function dritteZwei(rng: Rng): Draft {
  const p = pick(rng, [2, 3, 4]);
  const k = pick(rng, [2, 3]);
  const s = randInt(rng, 2, 7);
  const bad = k * p;
  const rhs0 = k * s;
  const V = ["x", "y"];
  const first = linEq([1, p], V, s, "\\mathrm{I}\\quad ");
  const second = (c: (number | NumberGap)[], r: number | NumberGap) => linEq(c, V, r, "\\mathrm{II}\\quad ");
  const intro = [text("Die Gleichung I ist fertig, in II fehlt eine Zahl. Je nachdem, welche Zahl du einsetzt, hat das System eine, keine oder unendlich viele Lösungen. Jede Gleichung beschreibt eine Gerade.")];

  const sA = S("Mit welcher Zahl vor y hätte II dieselbe Steigung wie I? Welche Zahl r rechts steht, ist dafür egal.",
    [first, linEqOffen([k, num(bad, [mr(p, `Das ist die Zahl vor y in I. In II steht vor x aber ${k} statt 1.`, 0)], { width: 3 })], V, "\\mathrm{II}\\quad ")],
    "Zwei Geraden haben dieselbe Steigung, wenn die Zahlen vor x und vor y im selben Verhältnis stehen. Welches Verhältnis haben sie in I?",
    "Wie viel mal so groß ist die Zahl vor x in II wie in I? Mit demselben Faktor muss auch die Zahl vor y wachsen.",
    [wl("Verhältnis", `In I steht vor y das ${p}-Fache der Zahl vor x. In II steht vor x die ${k}. Dasselbe Verhältnis gibt die Zahl ${bad} vor y.`, undefined, [`${k} · ${p} = ${bad}`])]);
  const gapA = num(bad + pick(rng, [6, 7, 8, 9]), [], { accept: `x != ${bad}`, acceptMessage: "Mit dieser Zahl hat das System nicht genau eine Lösung. Denke an Schritt 1." });
  const s1 = S("Setze für das Kästchen eine Zahl ein, mit der das System genau eine Lösung hat.",
    [first, second([k, gapA], rhs0)],
    `Zwei Geraden schneiden sich in genau einem Punkt, wenn sie nicht parallel sind. Wie verhalten sich in I die Zahlen vor x und vor y zueinander?`,
    `In I steht vor y das ${p}-Fache der Zahl vor x. Wie müsste es in II sein, damit die Geraden dieselbe Steigung haben?`,
    [
      wl("Zwei Geraden", "Jede Gleichung beschreibt eine Gerade. Das System hat genau eine Lösung, wenn die Geraden sich in einem Punkt schneiden, also nicht parallel sind."),
      wl("Wann parallel", `In I steht vor y das ${p}-Fache der Zahl vor x. In II steht vor x die ${k}. Dieselbe Steigung hätte II mit der Zahl ${bad} vor y.`, undefined, [`${k} · ${p} = ${bad}`]),
      wl("Jede andere Zahl", `Mit jeder anderen Zahl vor y sind die Steigungen verschieden. Die Geraden schneiden sich in genau einem Punkt.`, undefined, [`${k} · ${p} = ${bad}`].slice(0, 0)),
    ]);

  const gapB = (ex: number) => num(ex, [], { accept: `x != ${rhs0}`, acceptMessage: "Mit dieser Zahl hat das System Lösungen. Denke an Schritt 2." });
  const s2 = S("Wähle die Zahl rechts in II so, dass das System keine Lösung hat.",
    [first, second([k, bad], gapB(rhs0 + pick(rng, [6, 7, 8, 9])))],
    `In II sind die Zahlen vor x und y jetzt ${k}-mal so groß wie in I. Was bedeutet das für die Geraden? Was entscheidet dann über Lösungen?`,
    `Multipliziere I mit ${k}. Welche Zahl steht dann rechts? Was darf rechts in II nicht stehen?`,
    [
      wl("Parallele Geraden", `II hat links die ${k}-fachen Zahlen von I. Die beiden Geraden haben also dieselbe Steigung.`, undefined, [`${k} · (x + ${p}y) = ${k} · ${s}`, `${k}x + ${bad}y = ${rhs0}`]),
      wl("Rechte Seite", `Steht rechts in II ebenfalls die ${rhs0}, liegen beide Geraden aufeinander. Jede andere Zahl verschiebt II neben I.`),
      wl("Keine Lösung", "Zwei verschiedene parallele Geraden haben keinen gemeinsamen Punkt. Das System hat dann keine Lösung."),
    ]);

  const s3 = S("Wähle die Zahl rechts in II so, dass das System unendlich viele Lösungen hat.",
    [first, second([k, bad], num(rhs0, [mr(s, `Das ist die rechte Seite von I. In II sind aber auch die Zahlen links vervielfacht, rechts muss dasselbe geschehen.`), mr(rhs0 + 1, `Dann liegt II neben I statt auf I. Mit welcher Zahl multiplizierst du die Gleichung I?`)]))],
    `II soll dieselbe Gerade wie I beschreiben. Womit wurde I multipliziert, damit links die Zahlen von II stehen?`,
    `Dieselbe Zahl muss auch bei der rechten Seite von I gerechnet werden. Was kommt dabei heraus?`,
    [
      wl("Dieselbe Gerade", `Links in II stehen die ${k}-fachen Zahlen von I. II beschreibt dieselbe Gerade, wenn auch die rechte Seite ${k}-mal so groß ist.`),
      wl("Rechnung", `Die rechte Seite von I ist ${s}.`, undefined, [`${k} · ${s} = ${rhs0}`]),
      wl("Unendlich viele Lösungen", "Beide Gleichungen beschreiben dieselbe Gerade. Jeder Punkt der Geraden löst das System."),
    ]);

  // Zwei Lösungen des Systems mit unendlich vielen Lösungen
  const s4 = S(`Das System mit ${fm(rhs0)} rechts hat unendlich viele Lösungen. Bestimme x für y = 0 und für y = 1.`,
    [first, second([k, bad], rhs0),
      line("Für y = 0 ergibt sich x = ", num(s, [mr(-s, "Prüfe das Vorzeichen, wenn du y mal die Zahl in I auf die rechte Seite bringst.")])),
      line("Für y = 1 ergibt sich x = ", num(s - p, [mr(s + p, "Prüfe, ob du den Summanden mit y richtig auf die andere Seite gebracht hast.")]))],
    "Setze die gegebene Zahl für y in I ein. Nach welcher Zahl kannst du dann auflösen?",
    "Prüfe zum Schluss mit II, ob deine Zahlen auch dort passen.",
    [
      wl("y vorgeben", `Setzt du y = 0 in I ein, bleibt eine Gleichung mit x allein.`, undefined, [`x = ${s}`]),
      wl("Zweite Lösung", `Mit y = 1 lautet I: x + ${p} = ${s}. Daraus folgt x.`, undefined, [`x = ${s} − ${p} = ${fm(s - p)}`]),
      wl("Probe in II", "Beide Zahlenpaare erfüllen auch II, weil II dieselbe Gerade beschreibt. Es gibt unendlich viele solche Paare."),
    ]);

  const s5 = S("Die linke Seite von II ist ein Vielfaches der linken Seite von I. Welche Aussage stimmt?",
    [pickOne(rng, "Passt die rechte Seite zum Vielfachen: unendlich viele Lösungen, sonst keine.", [["Sind die linken Seiten Vielfache, hat das System unendlich viele Lösungen, egal wie die rechte Seite aussieht.", "Das hängt von der rechten Seite ab. Du hast eine rechte Seite gefunden, bei der es keine Lösung gibt."],
      ["Sind die linken Seiten Vielfache, hat das System keine Lösung.", "Das hängt von der rechten Seite ab. Du hast eine rechte Seite gefunden, bei der es unendlich viele Lösungen gibt."]])],
    "Vergleiche deine Antworten in den Schritten mit „keine“ und „unendlich viele“. Was war dort verschieden?",
    "Bei gleicher linker Seite liegen die Geraden parallel. Wann liegen sie aufeinander?",
    [wl("Parallel oder gleich", "Haben die Gleichungen links dasselbe Verhältnis der Zahlen, sind die Geraden parallel. Die rechte Seite entscheidet, ob sie aufeinander liegen oder nebeneinander.")]);

  return { intro, steps: [sA, s3, s1, s2, s4, s5] };
}

/** Eine Lösung P, zwei Gleichungen I und II durch P, die dritte aus I und II kombiniert */
function dritteDrei(level: Level, rng: Rng): Draft {
  const V = ["x", "y", "z"];
  const combos: [number, number][] = level === 2 ? [[1, 1], [1, -1], [2, 1], [1, 2]] : [[2, -1], [-1, 3], [3, -2], [2, 3], [-2, 1]];
  const g = retry(() => {
    const P = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    const c1 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    const c2 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)];
    if (c1.filter((c) => c === 0).length > 1 || c2.filter((c) => c === 0).length > 1) return null;
    const cross = [c1[1] * c2[2] - c1[2] * c2[1], c1[2] * c2[0] - c1[0] * c2[2], c1[0] * c2[1] - c1[1] * c2[0]];
    if (cross.every((c) => c === 0)) return null;
    const [p, q] = pick(rng, combos);
    const c3 = c1.map((c, i) => p * c + q * c2[i]);
    if (c3.some((c) => Math.abs(c) > 9) || c3.every((c) => c === 0) || c3.filter((c) => c === 0).length > 1) return null;
    const dot = (c: number[]) => c.reduce((a, b, i) => a + b * P[i], 0);
    const s1 = dot(c1), s2 = dot(c2);
    if (Math.abs(s1) > 12 || Math.abs(s2) > 12) return null;
    const d3 = p * s1 + q * s2;
    if (Math.abs(d3) > 40) return null;
    // Spalte j, in der III eine Zahlenlücke bekommt: die Unterdeterminante der übrigen Spalten von I und II ist nicht 0
    const cols = [0, 1, 2].filter((j) => { const o = [0, 1, 2].filter((i) => i !== j); return c1[o[0]] * c2[o[1]] - c1[o[1]] * c2[o[0]] !== 0 && c3[j] !== 0; });
    if (!cols.length) return null;
    const spalte = pick(rng, cols);
    // Stufe 3 legt z fest: x und y sind nur dann eindeutig, wenn diese Unterdeterminante nicht 0 ist
    if (level === 3 && cross[2] === 0) return null;
    return { P, c1, c2, c3, s1, s2, d3, p, q, j: spalte };
  });
  const { P, c1, c2, c3, s1, s2, d3, p, q, j } = g;
  const first = linEq(c1, V, s1, "\\mathrm{I}\\quad ");
  const second = linEq(c2, V, s2, "\\mathrm{II}\\quad ");
  const third = (c: (number | NumberGap)[], r: number | NumberGap) => linEq(c, V, r, "\\mathrm{III}\\quad ");
  const known = V.filter((_, i) => i !== j);
  const intro = [text("Die Gleichungen I und II sind fertig, in III fehlt etwas. Je nachdem, was du einsetzt, hat das System genau eine, keine oder unendlich viele Lösungen.")];

  const badCoef = c3[j];
  const gapA = num(badCoef + pick(rng, [6, 7, 8, 9]), [], { accept: `x != ${badCoef}`, acceptMessage: "Mit dieser Zahl hat das System nicht genau eine Lösung. Denke an Schritt 1." });
  const cof = c3.map((c, i) => (i === j ? gapA : c));
  const cofExact = c3.map((c, i) => (i === j ? num(badCoef, [], { width: 3 }) : c));
  const sA3 = S(`Mit welcher Zahl vor ${V[j]} lässt sich die linke Seite von III aus I und II zusammensetzen? Welche Zahl r rechts steht, ist dafür egal.`,
    [first, second, linEqOffen(cofExact, V, "\\mathrm{III}\\quad ")],
    `Die linke Seite von III soll aus den linken Seiten von I und II entstehen. Wie musst du I und II kombinieren, damit die Zahlen vor ${known.join(" und ")} in III herauskommen?`,
    `Du hast zwei Zahlen, mit denen du I und II vervielfachst und addierst. Welche Zahl steht dann vor ${V[j]}?`,
    [
      wl("Wann bringt III nichts Neues", "Lässt sich III aus I und II zusammensetzen, folgt sie schon aus den beiden anderen Gleichungen. Dann sind es eigentlich nur zwei Bedingungen für drei Unbekannte."),
      wl("III zusammensetzen", `Mit ${comboText(p, q)} entstehen links genau die Zahlen von III, und vor ${V[j]} steht ${fm(badCoef)}.`, undefined, [linEqText(c3, V, d3).replace(/ = .*/, "") + " = r"]),
    ]);
  const s1step = S("Setze für das Kästchen eine Zahl ein, mit der das System genau eine Lösung hat.",
    [first, second, third(cof, d3)],
    `Wenn vor ${V[j]} nicht die Zahl aus Schritt 1 steht, liefert III eine neue Bedingung. Wie viele Lösungen hat das System dann?`,
    `Welche Zahl vor ${V[j]} hast du in Schritt 1 gefunden? Was ändert sich, wenn dort eine andere Zahl steht?`,
    [
      wl("Neue Bedingung", `Mit jeder anderen Zahl vor ${V[j]} lässt sich III nicht mehr aus I und II bilden. Dann liefert III eine neue Bedingung, und das System hat genau eine Lösung.`),
    ]);

  const gapD = (ex: number, group?: string) => num(ex, [], { accept: `x != ${d3}`, ...(group ? { distinct: group } : {}), acceptMessage: "Mit dieser Zahl hat das System Lösungen. Denke an Schritt 2." });
  const exs = shuffle(rng, [6, 7, 8, 9, 10]).slice(0, 2).map((e) => d3 + e);
  const s2step = level === 2
    ? S("Wähle die Zahl rechts in III so, dass das System keine Lösung hat.",
      [first, second, third(c3, gapD(exs[0]))],
      `Hier steht in III links genau das, was sich aus I und II zusammensetzen lässt. Was muss dann rechts stehen, damit III nicht im Widerspruch zu I und II steht? Was darf nicht rechts stehen?`,
      `Finde zuerst, mit welchen Zahlen du I und II multiplizieren und addieren musst, damit links III entsteht. Rechne danach genauso mit den rechten Seiten.`,
      [
        wl("III links zusammengesetzt", `Links ist III die Kombination ${comboText(p, q)}. Das gilt für jedes Zahlenpaar, das I und II erfüllt.`),
        wl("Rechte Seite", `Rechts müsste dieselbe Kombination der rechten Seiten stehen, nämlich ${fm(d3)}. Dann wäre III überflüssig.`, undefined, [comboVals(p, q, s1, s2, d3)]),
        wl("Widerspruch", "Jede andere Zahl rechts widerspricht I und II. Dann kann es keine Lösung geben."),
      ])
    : S("Wähle die Zahl rechts in III so, dass das System keine Lösung hat. Finde zwei verschiedene Zahlen.",
      [first, second, third(c3, gapD(exs[0], "d")), line("Eine zweite Zahl für die rechte Seite von III: ", gapD(exs[1], "d"))],
      `Links in III steht eine Kombination aus I und II. Mit welchen Zahlen setzt du I und II zusammen? Welche Zahl entsteht dann rechts, und was darf rechts nicht stehen?`,
      `Finde zuerst, mit welchen Zahlen du I und II multiplizieren und addieren musst, damit links III entsteht. Rechne danach genauso mit den rechten Seiten.`,
      [
        wl("III links zusammengesetzt", `Links ist III die Kombination ${comboText(p, q)}. Das gilt für jedes Zahlenpaar, das I und II erfüllt.`),
        wl("Rechte Seite", `Rechts müsste dieselbe Kombination der rechten Seiten stehen, nämlich ${fm(d3)}.`, undefined, [comboVals(p, q, s1, s2, d3)]),
        wl("Widerspruch", "Jede andere Zahl rechts widerspricht I und II. Es gibt dann keine Lösung, und du findest beliebig viele solche Zahlen."),
      ]);

  const s3step = S("Wähle die Zahl rechts in III so, dass das System unendlich viele Lösungen hat.",
    [first, second, third(c3, num(d3, [
      mr(s1 + s2, "Rechts muss dieselbe Kombination stehen wie links. Prüfe, welche."),
      mr(p * s1, `Rechts fehlt noch der Anteil von II. Wie oft kommt II in der Kombination vor?`),
    ].filter((m) => (p === 1 && q === 1) ? m.value !== s1 + s2 : true)))],
    `III soll aus I und II folgen. Was bedeutet das für die rechten Seiten, wenn links dieselbe Kombination steht?`,
    `Finde zuerst, mit welchen Zahlen du I und II multiplizieren und addieren musst, damit links III entsteht. Rechne danach genauso mit den rechten Seiten.`,
    [
      wl("Kombination", `Links ist III die Kombination ${comboText(p, q)}. Damit III überflüssig ist, muss rechts dieselbe Kombination stehen.`),
      wl("Rechnung", "Setze die rechten Seiten von I und II ein.", undefined, [comboVals(p, q, s1, s2, d3)]),
      wl("Unendlich viele Lösungen", "III folgt aus I und II. Dann bleiben nur zwei Bedingungen für drei Unbekannte. Eine Unbekannte darf frei gewählt werden."),
    ]);

  const steps = [sA3, s3step, s1step, s2step];

  if (level === 3) {
    // z (bzw. die dritte Variable) festlegen, x und y bestimmen: P liegt auf der Lösungsgeraden
    const fixed = 2;
    steps.push(S(`Das System mit ${fm(d3)} rechts hat unendlich viele Lösungen. Lege ${V[fixed]} = ${fm(P[fixed])} fest und bestimme ${V[0]} und ${V[1]}.`,
      [first, second, line(`${V[0]} = `, num(P[0], [mr(P[1], `Hier hast du ${V[0]} und ${V[1]} vertauscht. Setze ${V[fixed]} = ${fm(P[fixed])} in I und II ein und löse die beiden Gleichungen.`)].filter((m) => m.value !== P[0])), `    ${V[1]} = `, num(P[1], [mr(P[0], `Hier hast du ${V[0]} und ${V[1]} vertauscht. Setze ${V[fixed]} = ${fm(P[fixed])} in I und II ein und löse die beiden Gleichungen.`)].filter((m) => m.value !== P[1])))],
      `Setze ${V[fixed]} = ${fm(P[fixed])} in I und in II ein. Wie viele Gleichungen mit wie vielen Unbekannten bleiben übrig?`,
      `Bringe die Zahl mit ${V[fixed]} jeweils auf die rechte Seite und löse das System aus zwei Gleichungen mit ${V[0]} und ${V[1]}.`,
      [
        wl(`${V[fixed]} einsetzen`, `Mit ${V[fixed]} = ${fm(P[fixed])} bleiben von I und II zwei Gleichungen mit ${V[0]} und ${V[1]}.`, undefined, [linEqText([c1[0], c1[1], 0], V, s1 - c1[2] * P[2]), linEqText([c2[0], c2[1], 0], V, s2 - c2[2] * P[2])]),
        wl("Zwei Gleichungen lösen", `Löse sie zum Beispiel mit dem Additionsverfahren.`, undefined, [`${V[0]} = ${fm(P[0])}`, `${V[1]} = ${fm(P[1])}`]),
        wl("Eine von unendlich vielen Lösungen", `Für jede andere Zahl bei ${V[fixed]} entsteht eine andere Lösung. Das ist der Grund für die unendlich vielen Lösungen.`),
      ]));
  }

  steps.push(S("Die linke Seite von III lässt sich aus I und II zusammensetzen. Welche Aussage stimmt?",
    [pickOne(rng, "Passt die rechte Seite zur Kombination: unendlich viele Lösungen, sonst keine.", [["Sind die linken Seiten kombinierbar, hat das System unendlich viele Lösungen, egal wie die rechte Seite aussieht.", "Das hängt von der rechten Seite ab. Du hast eine rechte Seite gefunden, bei der es keine Lösung gibt."],
      ["Sind die linken Seiten kombinierbar, hat das System keine Lösung.", "Das hängt von der rechten Seite ab. Du hast eine rechte Seite gefunden, bei der es unendlich viele Lösungen gibt."]])],
    "Vergleiche die Schritte „keine Lösung“ und „unendlich viele Lösungen“. Was war dort verschieden?",
    "Die linke Seite von III war in beiden Fällen dieselbe. Was hat sich geändert?",
    [wl("Linke und rechte Seite", "Die linke Seite zeigt, ob III neue Information liefert. Ist sie aus I und II zusammengesetzt, entscheidet erst die rechte Seite, ob alles zusammenpasst oder ein Widerspruch entsteht.")]));

  return { intro, steps };
}

function dritte(level: Level, rng: Rng): Draft {
  return level === 1 ? dritteZwei(rng) : dritteDrei(level, rng);
}

// ===========================================================================
// knobel-qlgs-parabel: Parabel mit versteckten Angaben

function parabel(level: Level, rng: Rng): Draft {
  const nzr = (lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });
  const a = pick(rng, [1, -1, 2, -2]);
  let poly: number[];
  let given: string;
  let step1: ReturnType<typeof S>;
  let reason: string;
  let wrongPolys: number[][];
  let calc: string[];
  let ansatz: string;
  if (level === 1) {
    const d = randInt(rng, 1, 3);
    const xv = randInt(rng, -3, 3);
    const r = xv - d, s2 = xv + d;
    const yv = -a * d * d;
    poly = [a * r * s2, -a * (r + s2), a];
    wrongPolys = [[r * s2, -(r + s2), 1], poly.map((c) => -c)];
    given = `Die Parabel hat die Nullstellen ${fm(r)} und ${fm(s2)}. Ihr Scheitelpunkt liegt bei y = ${fm(yv)}.`;
    calc = [`a · (${fm(xv)} − ${pt(r)}) · (${fm(xv)} − ${pt(s2)}) = ${fm(yv)}`, `a = ${fm(a)}`];
    ansatz = "f(x) = a · (x − Nullstelle) · (x − Nullstelle)";
    step1 = S("Bestimme die x-Koordinate des Scheitelpunkts.",
      [line("x = ", num(xv, [mr(yv, "Das ist die y-Koordinate. Gesucht ist die x-Koordinate des Scheitelpunkts.", 1), mr(d, "Das ist der Abstand der Nullstellen vom Scheitelpunkt. Auf welcher Zahl der x-Achse liegt der Scheitelpunkt?", 1)].filter((m) => m.value !== xv)))],
      "Eine Parabel ist symmetrisch. Wo liegt der Scheitelpunkt in Bezug auf die beiden Nullstellen?",
      `Die Symmetrieachse geht durch den Scheitelpunkt. Welche Zahl liegt genau zwischen ${fm(r)} und ${fm(s2)}?`,
      [
        wl("Symmetrie", "Der Graph einer Parabel ist symmetrisch zu einer senkrechten Achse durch den Scheitelpunkt. Die Nullstellen liegen gleich weit links und rechts davon."),
        wl("Mitte der Nullstellen", `Der Scheitelpunkt liegt in der Mitte zwischen ${fm(r)} und ${fm(s2)}.`, undefined, [`(${pt(r)} + ${pt(s2)}) : 2 = ${fm(xv)}`]),
      ]);
    reason = "Zwei Nullstellen und der Scheitelpunkt ergeben drei unabhängige Gleichungen für a, b und c.";
  } else if (level === 2) {
    const dd = pick(rng, [1, 2, 3]);
    const xv = randInt(rng, -2, 2);
    const yv = -a * dd * dd;
    const r = xv - dd, s2 = xv + dd;
    poly = [a * r * s2, -a * (r + s2), a];
    wrongPolys = [[r * s2, -(r + s2), 1], poly.map((c) => -c)];
    const known = pick(rng, [r, s2]);
    const other = known === r ? s2 : r;
    given = `Der Graph einer Parabel hat den Scheitelpunkt S(${fm(xv)} | ${fm(yv)}) und geht durch den Punkt N(${fm(known)} | 0).`;
    calc = [`a · (${fm(xv)} − ${pt(r)}) · (${fm(xv)} − ${pt(s2)}) = ${fm(yv)}`, `a = ${fm(a)}`];
    ansatz = "f(x) = a · (x − Nullstelle) · (x − Nullstelle)";
    step1 = S("Die Parabel hat noch eine zweite Nullstelle. Bestimme sie.",
      [line("x = ", num(other, [mr(-known, "Das ist die Gegenzahl der gegebenen Nullstelle. Die Parabel ist aber nicht symmetrisch zur y-Achse, sondern zu einer Achse durch den Scheitelpunkt.", 1), mr(xv, "Das ist die Stelle des Scheitelpunkts. Dort liegt keine Nullstelle.", 1)].filter((m) => m.value !== other)))],
      "Die Parabel ist symmetrisch zu einer senkrechten Achse durch den Scheitelpunkt. Wie liegt die zweite Nullstelle zur ersten und zur Achse?",
      `Der Scheitelpunkt hat die x-Koordinate ${fm(xv)}. Wie weit ist ${fm(known)} davon entfernt, und auf welcher Seite liegt die zweite Nullstelle?`,
      [
        wl("Symmetrieachse", `Die Symmetrieachse geht durch den Scheitelpunkt, hier bei x = ${fm(xv)}.`),
        wl("Spiegeln", "Die zweite Nullstelle ist das Spiegelbild der gegebenen an dieser Achse. Sie hat denselben Abstand von der Achse, liegt aber auf der anderen Seite.", undefined, [`${fm(xv)} − (${fm(known)} − ${pt(xv)}) = ${fm(other)}`]),
      ]);
    reason = "Der Scheitelpunkt zählt zweifach, die Nullstelle einfach: zusammen drei Gleichungen für drei Zahlen.";
  } else {
    const dd = pick(rng, [1, 2, 3]);
    const xv = randInt(rng, -2, 2);
    const yv = nzr(-4, 4);
    const av = pick(rng, [1, -1, 2, -2]);
    poly = [av * xv * xv + yv, -2 * av * xv, av];
    const val = (x: number) => poly[0] + poly[1] * x + poly[2] * x * x;
    const xc = retry(() => { const v = randInt(rng, xv - 4, xv + 4); return Math.abs(v - xv) === dd || v === xv || Math.abs(val(v)) > 30 ? null : v; });
    const y1 = val(xv - dd);
    const yc = val(xc);
    wrongPolys = [poly.map((c) => -c), [av * xv * xv, -2 * av * xv, av]];
    given = `Eine Parabel geht durch die Punkte A(${fm(xv - dd)} | ${fm(y1)}), B(${fm(xv + dd)} | ${fm(y1)}) und C(${fm(xc)} | ${fm(yc)}).`;
    calc = [`a · (${fm(xv - dd)} − ${pt(xv)})² + e = ${fm(y1)}`, `a · (${fm(xc)} − ${pt(xv)})² + e = ${fm(yc)}`, `a = ${fm(av)}, e = ${fm(yv)}`];
    ansatz = `f(x) = a · (x − ${pt(xv)})² + e`;
    step1 = S("A und B haben dieselbe y-Koordinate. Bestimme daraus die x-Koordinate des Scheitelpunkts.",
      [line("x = ", num(xv, [mr(y1, "Das ist die gemeinsame y-Koordinate von A und B. Gesucht ist die x-Koordinate des Scheitelpunkts.", 1), mr(dd, "Das ist der halbe Abstand von A und B. Wo auf der x-Achse liegt der Scheitelpunkt?", 1)].filter((m) => m.value !== xv)))],
      "Zwei Punkte einer Parabel mit gleicher y-Koordinate liegen gleich weit von der Symmetrieachse entfernt. Wo liegt diese Achse?",
      `Welche Zahl liegt genau in der Mitte zwischen ${fm(xv - dd)} und ${fm(xv + dd)}?`,
      [
        wl("Gleiche Höhe", "Zwei Punkte einer Parabel mit gleicher y-Koordinate liegen gleich weit links und rechts von der Symmetrieachse."),
        wl("Mitte", `Der Scheitelpunkt liegt in der Mitte zwischen ${fm(xv - dd)} und ${fm(xv + dd)}.`, undefined, [`(${pt(xv - dd)} + ${pt(xv + dd)}) : 2 = ${fm(xv)}`]),
      ]);
    reason = "Jeder der drei Punkte liefert eine Gleichung: drei Gleichungen für die Zahlen a, b und c.";
  }

  const fn = polyInput(poly);
  const mistakeTerms = wrongPolys.map((w, i) => ({
    term: polyInput(w),
    message: i === 0 && level < 3 ? "Prüfe die Zahl a vor x². Setze den Scheitelpunkt in deine Gleichung ein. Stimmt die y-Koordinate?" : level === 3 && i === 1 ? "Prüfe den Scheitelpunkt: Setze seine x-Koordinate in deine Gleichung ein. Welche y-Koordinate müsste herauskommen?" : "Prüfe, ob die Parabel nach oben oder nach unten geöffnet ist. Setze einen Punkt aus der Aufgabe ein.",
    why: "Setze einen gegebenen Punkt in deine Gleichung ein.",
    next: "Stimmt die Gleichung bei allen gegebenen Angaben?",
    row: 1,
  }));
  const step2 = S("Gib eine Gleichung für die Parabel an. Jede gleichwertige Schreibweise zählt.",
    [text("f(x) = ", tf(fn, { mistakes: mistakeTerms }))],
    level === 3
      ? "Mit der Symmetrieachse liegt die Scheitelform a(x − d)² + e nahe. Die Zahl d kennst du schon. Welche zwei Zahlen bleiben offen?"
      : "Mit den Nullstellen kannst du die Gleichung als Produkt aus Linearfaktoren ansetzen. Welche Zahl vor dem Produkt bleibt noch offen?",
    level === 3
      ? "Setze A in a(x − d)² + e ein. Das ist eine Gleichung für a und e. Setze C ein. Dann hast du zwei Gleichungen für zwei Unbekannte."
      : "Setze den Scheitelpunkt in den Ansatz ein. Welche Gleichung entsteht für die offene Zahl?",
    [
      wl("Ansatz", level === 3
        ? "Mit der Symmetrieachse liegt die Scheitelform nahe. Zwei Zahlen sind offen, a und e."
        : "Mit beiden Nullstellen liegt die Form mit Linearfaktoren nahe. Die Zahl a ist offen.", undefined, [ansatz]),
      wl("Offene Zahlen bestimmen", level === 3
        ? "Setze zwei der drei Punkte ein, zum Beispiel A und C. So entsteht ein System mit zwei Unbekannten."
        : "Setze den Scheitelpunkt ein. Seine y-Koordinate liefert eine Gleichung für a.", undefined, calc),
      wl("Gleichung", "Mit den gefundenen Zahlen ist die Parabel festgelegt. Du kannst die Klammern auch ausmultiplizieren.", undefined, [`f(x) = ${fn}`]),
    ]);

  const wrongReasons: [string, string][] = [
    ["Zwei Punkte legen eine Parabel fest, genau wie zwei Punkte eine Gerade festlegen, deshalb genügen zwei Angaben.", "Eine Gerade hat zwei Zahlen, eine Parabel drei: a, b und c. Zwei Angaben reichen nicht."],
    ["Mit der Symmetrie der Parabel ergibt sich die dritte Angabe von selbst.", "Die Symmetrie hilft beim Rechnen, ersetzt aber keine Angabe. Zähle die Gleichungen."],
  ];
  const step3 = S("Warum genügen diese Angaben, um die Parabel festzulegen?",
    [pickOne(rng, reason, wrongReasons, 0)],
    "Wie viele Zahlen musst du bei ax² + bx + c festlegen? Wie viele Angaben hast du?",
    "Jede unabhängige Angabe liefert eine Gleichung. Wie viele Gleichungen brauchst du für drei Unbekannte?",
    [wl("Drei Unbekannte, drei Gleichungen", "Die Gleichung ax² + bx + c hat drei Zahlen. Jede unabhängige Angabe liefert eine Gleichung. Mit drei Angaben ist die Parabel eindeutig bestimmt.")]);

  return { intro: [text(given)], steps: [step1, step2, step3] };
}

// ===========================================================================
// knobel-qlgs-legierung: Mischung mit Haken

interface Mix { T: number; p1: number; p2: number; p: number; p3: number; hi: number; hiA: number; hiB: number; t0: number; a1: number; a2: number }

/** Mischung aus T kg mit p % Kupfer; Sorten 1 und 2 (und 3); t = Menge der dritten Sorte */
function mixFor(rng: Rng, three: boolean): Mix {
  return retry(() => {
    const T0 = pick(rng, [60, 80, 100, 120]);
    const p1 = pick(rng, [20, 25, 30, 35]);
    const p2 = p1 + pick(rng, [20, 25, 30]);
    const p = p1 + pick(rng, [5, 10, 15]);
    if (p >= p2 || p === p1) return null;
    const a2 = (T0 * (p - p1)) / (p2 - p1);
    if (!Number.isInteger(a2) || a2 <= 0 || a2 >= T0) return null;
    const a1 = T0 - a2;
    if (!three) return { T: T0, p1, p2, p, p3: 0, hi: 0, hiA: 0, hiB: 0, t0: 0, a1, a2 };
    const p3 = pick(rng, [p - 5, p + 5, p + 10].filter((v) => v > p1 && v < p2 && v !== p));
    if (!p3) return null;
    // a2(t) = (T (p − p1) − t (p3 − p1)) / (p2 − p1), a1(t) = (T (p2 − p) − t (p2 − p3)) / (p2 − p1)
    const hiB = (T0 * (p - p1)) / (p3 - p1); // dort ist B aufgebraucht (a2 = 0)
    const hiA = (T0 * (p2 - p)) / (p2 - p3); // dort ist A aufgebraucht (a1 = 0)
    const hi = Math.min(hiA, hiB);
    if (!Number.isInteger(hi) || hi < 25 || Math.abs(hiA - hiB) < 1e-9 || hi > T0 - 10) return null;
    const ts: number[] = [];
    for (let t = 5; t < hi - 4; t += 1) {
      const b2 = (T0 * (p - p1) - t * (p3 - p1)) / (p2 - p1);
      const b1 = T0 - t - b2;
      if (Number.isInteger(b2) && Number.isInteger(b1) && b1 > 0 && b2 > 0) ts.push(t);
    }
    if (!ts.length) return null;
    const t0 = pick(rng, ts);
    const b2 = (T0 * (p - p1) - t0 * (p3 - p1)) / (p2 - p1);
    return { T: T0, p1, p2, p, p3, hi, hiA, hiB, t0, a1: T0 - t0 - b2, a2: b2 };
  });
}

function mischung(level: Level, rng: Rng): Draft {
  const m = mixFor(rng, level !== 1);
  const cu = (kg: number) => fm((m.p * kg) / 100);
  const base = `Eine Gießerei soll ${fm(m.T)} kg einer Legierung mit ${fm(m.p)} % Kupfer mischen. Sorte A enthält ${fm(m.p1)} % Kupfer, Sorte B ${fm(m.p2)} % Kupfer.`;
  const third = `Eine dritte Sorte C enthält ${fm(m.p3)} % Kupfer. Mit ihr gibt es viele Möglichkeiten für die Mischung.`;
  const swapMsg = "Hier hast du die Mengen von A und B vertauscht. Welche Sorte hat mehr Kupfer? Was folgt daraus für ihre Menge in der Mischung?";
  const gapsAB = (a: number, b: number) => [
    line("Sorte A: ", num(a, [mr(b, swapMsg, 1)].filter((x) => x.value !== a)), " kg"),
    line("Sorte B: ", num(b, [mr(a, swapMsg, 1)].filter((x) => x.value !== b)), " kg"),
  ];
  if (level === 1) {
    return {
      intro: [text(base)],
      steps: [S("Wie viel kg braucht die Gießerei von jeder Sorte?", gapsAB(m.a1, m.a2),
        `Nenne die Menge von A „a“ und die von B „b“. Welche Gleichung folgt aus der Gesamtmenge ${fm(m.T)} kg? Welche aus der Kupfermenge?`,
        `Die Kupfermenge der Mischung ist ${fm(m.p)} % von ${fm(m.T)} kg. Wie viel Kupfer kommt aus A, wie viel aus B?`, [
          wl("Zwei Gleichungen", `Die Mengen von A und B ergeben zusammen ${fm(m.T)} kg. Außerdem muss die Kupfermenge stimmen: ${fm(m.p1)} % von A plus ${fm(m.p2)} % von B sind ${fm(m.p)} % von ${fm(m.T)} kg.`, undefined, [`a + b = ${fm(m.T)}`, `${fm(m.p1 / 100)} · a + ${fm(m.p2 / 100)} · b = ${cu(m.T)}`]),
          wl("Lösen", `Setze a = ${fm(m.T)} − b in die zweite Gleichung ein und löse nach b auf.`, undefined, [`b = ${fm(m.a2)}`, `a = ${fm(m.T)} − ${fm(m.a2)} = ${fm(m.a1)}`]),
          wl("Probe", "Die Kupfermenge stimmt.", undefined, [`${fm(m.p1 / 100)} · ${fm(m.a1)} + ${fm(m.p2 / 100)} · ${fm(m.a2)} = ${cu(m.T)}`]),
        ])],
    };
  }
  const intro = [text(base), text(third)];
  const s1 = S(`Die Gießerei nimmt ${fm(m.t0)} kg von Sorte C. Wie viel kg braucht sie dann von A und B?`,
    gapsAB(m.a1, m.a2),
    `Wie viele kg sind für A und B zusammen noch übrig? Wie viel Kupfer steckt schon in den ${fm(m.t0)} kg von C?`,
    "Dann bleibt ein System aus zwei Gleichungen für A und B, mit kleinerer Gesamtmenge und kleinerer Kupfermenge.",
    [
      wl("Rest für A und B", `Von den ${fm(m.T)} kg sind ${fm(m.t0)} kg schon vergeben. Für A und B bleiben ${fm(m.T - m.t0)} kg.`, undefined, [`a + b = ${fm(m.T)} − ${fm(m.t0)} = ${fm(m.T - m.t0)}`]),
      wl("Kupfer", `Die ganze Mischung braucht ${cu(m.T)} kg Kupfer. Sorte C liefert davon ${fm((m.p3 * m.t0) / 100)} kg. Der Rest kommt aus A und B.`, undefined, [`${fm(m.p1 / 100)} · a + ${fm(m.p2 / 100)} · b = ${cu(m.T)} − ${fm((m.p3 * m.t0) / 100)} = ${fm((m.p * m.T - m.p3 * m.t0) / 100)}`]),
      wl("Lösen", "Das System mit zwei Gleichungen löst du wie eine Mischung aus nur zwei Sorten.", undefined, [`a = ${fm(m.a1)}`, `b = ${fm(m.a2)}`]),
    ]);

  // Stufe 3 fragt die Grenze noch ab: die Untergrenze darf dort nicht die halbe Grenze sein
  const lo = level === 3
    ? pick(rng, Array.from({ length: Math.floor((0.7 * m.hi) / 5) - 1 }, (_, i) => 5 * (i + 2)).filter((v) => Math.abs(2 * v - m.hi) > 3))
    : Math.floor(m.hi / 2);
  const gapT = (ex: number, msg: string) => num(ex, [], { accept: `x >= ${lo} and x < ${m.hi}`, distinct: "c", acceptMessage: msg });
  // Rückmeldung nennt auch die Untergrenze; keyAs: Fingerabdruck wie mit der früheren Meldung
  const cLine = (label: string, ex: number) => ({
    ...line(label, gapT(ex, `Diese Menge passt nicht. Es sollen mindestens ${lo} kg von C sein, und A und B müssen beide noch vorkommen. Rechne nach, wie viel Kupfer dann für A und B bleibt.`), " kg"),
    keyAs: [line(label, gapT(ex, "Mit dieser Menge von C geht es nicht. Entweder kommt C gar nicht vor, oder A oder B müsste negativ werden. Rechne nach, wie viel Kupfer dann noch für A und B bleibt."), " kg")],
  });
  const exs = retry(() => { const e = sample(rng, Array.from({ length: Math.floor(m.hi) - lo }, (_, i) => i + lo), 2); return e.length === 2 && e[0] !== m.t0 && e[1] !== m.t0 ? e : null; });
  const s2 = S(`Gib zwei verschiedene Mengen von Sorte C an, mit denen es eine Mischung gibt. Es sollen mindestens ${lo} kg von C sein, und alle drei Sorten sollen vorkommen.`,
    [cLine("Menge von C: ", exs[0]), cLine("Andere Menge von C: ", exs[1])],
    "Mit jeder Menge von C bleibt ein System aus A und B wie in Schritt 1. Wann klappt dieses System nicht mehr?",
    "Die Mengen von A und B müssen größer als 0 bleiben. Verändere die Menge aus Schritt 1 ein wenig. Ab wann würde A oder B negativ?",
    [
      wl("Eine Menge bleibt frei", "Es gibt drei Unbekannte, aber nur zwei Gleichungen. Eine Menge darfst du frei wählen, die beiden anderen folgen daraus."),
      // Stufe 3 fragt die Grenze noch ab: hier nicht nennen
      wl("Grenze", `Wird von C zu viel genommen, müsste A oder B negativ werden. ${level === 3 ? "An der Grenze" : `Bei ${fm(m.hi)} kg`} fehlt eine der beiden anderen Sorten ganz.`),
      wl("Viele Lösungen", `Jede Menge von C zwischen 0 kg und ${level === 3 ? "dieser Grenze" : `${fm(m.hi)} kg`} liefert eine passende Mischung mit allen drei Sorten.`),
    ]);
  const steps = [s1, s2];
  if (level === 3) {
    const gone = m.hiB < m.hiA ? 1 : 0; // 0 = A, 1 = B
    const other = m.hiB < m.hiA ? m.hiA : m.hiB;
    const goneMsg = "Bei dieser Menge von C ist die andere Sorte schon vorher aufgebraucht. Suche die Menge, bei der zuerst eine Sorte auf 0 kg kommt.";
    steps.push(S("Wie viel kg von Sorte C sind möglich, bis eine der beiden anderen Sorten ganz wegfällt?",
      [line("C: ", num(m.hi, [mr(other, goneMsg, 1), mr(m.T, "Dann bliebe für A und B nichts übrig. Das Kupfer muss auch stimmen. Wie viel Kupfer liefert C allein?", 1)].filter((x) => Math.abs(x.value - m.hi) > 1e-9)), " kg")],
      "Eine der beiden Mengen von A und B wird bei größerem C immer kleiner. Wann ist sie genau 0 kg?",
      `Rechne mit nur zwei Sorten, C und ${gone === 0 ? "B" : "A"}. Welche Menge von C braucht es dann für die Kupfermenge der ganzen Mischung?`,
      [
        wl("Grenzfall", `Wenn eine Sorte ganz wegfällt, besteht die Mischung nur aus zwei Sorten. Das System hat dann nur noch zwei Unbekannte.`),
        wl("Ergebnis", `Zuerst fällt Sorte ${gone === 0 ? "A" : "B"} weg, bei ${fm(m.hi)} kg von C.`, undefined, [`C = ${fm(m.hi)}`]),
      ]));
  }
  return { intro, steps };
}

// ===========================================================================
// knobel-qlgs-raetsel: Zahlenrätsel mit Schlüssel

interface Lin { c: number; k: number }
const linTex = (name: string, l: Lin): string => {
  const base = l.c === 1 ? name : `${fm(l.c)}${name}`;
  return l.k === 0 ? base : `${base} ${l.k < 0 ? "−" : "+"} ${fm(Math.abs(l.k))}`;
};

function raetsel(level: Level, rng: Rng): Draft {
  const letters = level === 3 ? ["a", "b", "c", "d"] : ["a", "b", "c"];
  const n = letters.length;
  const shuffled = shuffle(rng, letters);
  const key = shuffled[0];
  const others = shuffled.slice(1);
  const kv = retry(() => { const v = randInt(rng, level === 1 ? 2 : 3, level === 1 ? 9 : 10); return v; });
  const val: Record<string, number> = { [key]: kv };
  const form: Record<string, Lin> = { [key]: { c: 1, k: 0 } };
  const stmts: string[] = [];
  const mults = [2, 3];
  const add = (name: string, rel: "mult" | "plus" | "minus" | "sum", ref: string, ref2?: string) => {
    const a = form[ref];
    if (rel === "mult") {
      const mm = pick(rng, mults);
      val[name] = mm * val[ref];
      form[name] = { c: a.c * mm, k: a.k * mm };
      stmts.push(`${name} ist ${mm === 2 ? "doppelt" : "dreimal"} so groß wie ${ref}.`);
    } else if (rel === "plus") {
      const d = randInt(rng, 2, 6);
      val[name] = val[ref] + d;
      form[name] = { c: a.c, k: a.k + d };
      stmts.push(`${name} ist um ${d} größer als ${ref}.`);
    } else if (rel === "minus") {
      const d = randInt(rng, 1, Math.max(1, Math.min(4, val[ref] - 1)));
      val[name] = val[ref] - d;
      form[name] = { c: a.c, k: a.k - d };
      stmts.push(`${name} ist um ${d} kleiner als ${ref}.`);
    } else {
      const b = form[ref2!];
      val[name] = val[ref] + val[ref2!];
      form[name] = { c: a.c + b.c, k: a.k + b.k };
      stmts.push(`${name} ist so groß wie ${ref} und ${ref2} zusammen.`);
    }
  };
  if (level === 1) {
    add(others[0], "mult", key);
    add(others[1], "plus", key);
  } else if (level === 2) {
    add(others[0], pick(rng, ["mult", "plus"]), key);
    add(others[1], pick(rng, ["plus", "minus", "mult"]), others[0]);
  } else {
    add(others[0], pick(rng, ["mult", "plus"]), key);
    add(others[1], pick(rng, ["plus", "minus"]), key);
    add(others[2], "sum", others[0], key);
  }
  const sorted = letters.slice().sort();
  const S0 = letters.reduce((a, l) => a + val[l], 0);
  const coefSum = letters.reduce((a, l) => ({ c: a.c + form[l].c, k: a.k + form[l].k }), { c: 0, k: 0 });
  if (Object.values(val).some((v) => v < 1 || v > 60) || new Set(Object.values(val)).size < n) throw new Error("ungeeignet");
  const stmtShuffled = shuffle(rng, [...stmts, `Die Summe aller ${n === 3 ? "drei" : "vier"} Zahlen ist ${fm(S0)}.`]);
  const names = sorted.slice(0, -1).join(", ") + " und " + sorted[sorted.length - 1];
  const gaps = sorted.map((l) => line(`${l} = `, num(val[l], [
    ...sorted.filter((o) => o !== l && val[o] !== val[l]).slice(0, 2).map((o) => mr(val[o], `Diese Zahl passt eher zu ${o}. Setze sie in die Angaben über ${l} ein und prüfe.`, 2)),
  ])));
  const hint1 = `Mit welcher Zahl hängen alle anderen Angaben zusammen? Drücke die anderen Zahlen durch sie aus.`;
  const hint2 = `Setze die ausgedrückten Zahlen in die Angabe mit der Summe ein. Welche Gleichung mit nur einer Unbekannten entsteht?`;
  const others2 = letters.filter((l) => l !== key).sort();
  const worked = [
    wl("Schlüssel wählen", `Die Zahl ${key} ist der Schlüssel: Alle anderen Zahlen lassen sich durch ${key} ausdrücken.`, undefined, others2.map((l) => `${l} = ${linTex(key, form[l])}`)),
    wl("In die Summe einsetzen", `Setze alles in die Summe ein. Es bleibt eine Gleichung nur mit ${key}.`, undefined, [`${linTex(key, coefSum)} = ${fm(S0)}`, `${key} = ${fm(kv)}`]),
    wl("Die anderen Zahlen", `Mit ${key} = ${fm(kv)} folgen die übrigen Zahlen.`, undefined, others2.map((l) => `${l} = ${fm(val[l])}`)),
    wl("Probe", "Prüfe die Summe mit den gefundenen Zahlen.", undefined, [`${letters.map((l) => fm(val[l])).join(" + ")} = ${fm(S0)}`]),
  ];
  return {
    intro: [text(`Gesucht sind die Zahlen ${names}. Es sind ganze Zahlen.`), ...stmtShuffled.map((s) => text(s))],
    steps: [S(`Bestimme ${names}.`, gaps, hint1, hint2, worked)],
  };
}

export const knobelK12LgsBlocks: BlockDef[] = [
  blk("knobel-qlgs-dritte", dritte),
  blk("knobel-qlgs-parabel", parabel),
  blk("knobel-qlgs-legierung", mischung),
  blk("knobel-qlgs-raetsel", raetsel),
];
