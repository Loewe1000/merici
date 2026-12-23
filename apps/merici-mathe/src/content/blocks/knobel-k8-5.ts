// Klasse 8 · Kapitel 5 · Lineare Gleichungssysteme: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Gleichungen stellt das Kind selbst auf (equation, form model), offene Antworten prüft die App über Bedingungen (accept, distinct),
// Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, EquationGap, MathContent, NumberGap, SelectGap } from "../types";
import {
  ALL, block, choose, keyedChoice, selectMix, dot, type Draft, fmt, mk, pick, randInt, retry, selectM, sgap, st, table, text,
} from "./util-knobel-k8";

type Lvl = 1 | 2 | 3;

const eqGap = (answer: string, mistakes: { equation: string; message: string }[] = []): EquationGap => ({
  gap: "equation", answer, vars: ["x", "y"], form: "model", width: 14, ...(mistakes.length ? { mistakes } : {}),
});
const mathLine = (tex: string, slots: (NumberGap | SelectGap)[] = []): MathContent => ({ t: "math", tex, ...(slots.length ? { slots } : {}) });
/** Term a·x + b·y als TeX mit Vorzeichen: „2x+4y“, „x-3y“ */
const lhs = (p: number, q: number) => {
  const part = (c: number, v: string, first: boolean) => `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`;
  return `${part(p, "x", true)}${q === 0 ? "" : part(q, "y", false)}`;
};

// ===========================================================================
// knobel-lgs-zahlen: Zwei Zahlen gesucht

function zahlen(level: Lvl, rng: () => number): Draft {
  if (level === 1) {
    const y = randInt(rng, 7, 18), x = y + randInt(rng, 2, 14);
    const S = x + y, D = x - y;
    // Probieren: Zeilen mit x + 6, x + 5, x + 4 (Summe S), die Lösung liegt erst vier Schritte weiter
    const rows = [6, 5, 4].map((k) => [`${x + k}`, [sgap(S - x - k, { width: 3, signed: false })], [sgap(2 * (x + k) - S, { width: 3, signed: false })]]);
    const step1 = st(
      `Zwei Zahlen haben die Summe ${S}. Probiere Paare aus und bestimme die Differenz. Die Differenz ist die größere Zahl minus die kleinere.`,
      [table(["Größere Zahl x", "Kleinere Zahl y", "Differenz x − y"], rows as (string | NumberGap[])[][])],
      `Die Summe ist immer ${S}. Wie groß ist y, wenn x gegeben ist? Danach berechnest du x − y.`,
      `Wenn x = ${x + 6} ist, dann ist y = ${S} − ${x + 6}. Rechne danach x − y aus.`,
      `y = ${S} − x, die Differenz ist x − y.; Wird x um 1 kleiner, wird die Differenz um 2 kleiner.`,
    );
    const step2 = st(
      `Die Differenz soll ${D} sein. Setze das Muster der Tabelle fort und finde die beiden Zahlen.`,
      [text("x = ", sgap(x, { width: 3, signed: false, mistakes: [mk(D, "Das ist die Differenz, gesucht ist die größere Zahl.")] }), "   y = ", sgap(y, { width: 3, signed: false }))],
      "Wenn x um 1 kleiner wird, wird die Differenz um 2 kleiner. Wie oft musst du weitergehen, bis die gesuchte Differenz erreicht ist?",
      "Wie ändert sich die Differenz von Zeile zu Zeile? Wie oft musst du weitergehen?",
      `Die Differenz sinkt mit jedem Schritt um 2.; Bei x = ${x} ist die Differenz ${D}, y = ${S} − ${x} = ${y}.`,
    );
    const step3 = st(
      "Stelle jetzt zwei Gleichungen auf, die erste für die Summe, die zweite für die Differenz. Die größere Zahl heißt x, die kleinere y.",
      [text(eqGap(`x+y=${S}`)), text(eqGap(`x-y=${D}`, [{ equation: `y-x=${D}`, message: "Welche Zahl ist größer? Von der größeren wird die kleinere abgezogen." }]))],
      "Die Summe beschreibt x + y, die Differenz x − y. Was ist jeweils das Ergebnis?",
      `Summe: x + y = ?. Differenz: x − y = ?. Setze die Zahlen ${S} und ${D} ein.`,
      `x + y = ${S}.; x − y = ${D}.`,
    );
    const step4 = st(
      "Welches Verfahren erspart hier die meisten Umformungen? Welche Begründung stimmt?",
      [keyedChoice(choose(rng, "Addieren: Die y-Glieder haben entgegengesetzte Vorzeichen und fallen weg.", [
        `Einsetzen: x − y = ${D} nach x auflösen und in die erste Gleichung einsetzen.`,
        "Gleichsetzen: Beide Gleichungen nach x auflösen und gleichsetzen.",
        "Probieren: Zahlenpaare mit der gegebenen Summe durchgehen, bis die Differenz stimmt. Das geht immer schneller als Umformen.",
      ], [
        "Das geht, braucht aber mehr Umformungen. Welche Glieder haben entgegengesetzte Vorzeichen?",
        "Das geht, braucht aber mehr Umformungen. Welche Glieder haben entgegengesetzte Vorzeichen?",
        "Probieren ist bei großen Zahlen mühsam und bei Brüchen kaum möglich. Welche Glieder heben sich beim Zusammenzählen auf?",
      ]), "Addieren: Die y-Glieder haben entgegengesetzte Vorzeichen und fallen weg.", [
        "Einsetzen: x − y = D nach x auflösen und in die erste Gleichung einsetzen.",
        "Gleichsetzen: Beide Gleichungen nach x auflösen und gleichsetzen.",
        "Probieren: Zahlenpaare mit der gegebenen Summe durchgehen, bis die Differenz stimmt. Das geht immer schneller als Umformen.",
      ])],
      "Schau auf die Glieder mit y. Haben sie gleiche oder entgegengesetzte Vorzeichen?",
      `Links steht +y und −y. Was passiert damit, wenn du die Gleichungen zusammenzählst?`,
      `Beim Addieren: (x + y) + (x − y) = ${S} + ${D}, also 2x = ${S + D}.; Das y fällt weg, denn +y und −y ergeben 0.`,
    );
    return { intro: [text(`Zwei Zahlen haben die Summe ${S} und die Differenz ${D}.`)], steps: [step1, step2, step3, step4] };
  }
  if (level === 2) {
    const y = randInt(rng, 3, 14), k = randInt(rng, 2, 5), x = k * y, S = x + y;
    const step1 = st(
      `Die Summe zweier Zahlen ist ${S}. Die erste Zahl ist ${k}-mal so groß wie die zweite. Stelle zwei Gleichungen auf, die erste für die Summe, die zweite für das Vielfache. Die erste Zahl heißt x, die zweite y.`,
      [text(eqGap(`x+y=${S}`)), text(eqGap(`x=${k}y`, [{ equation: `y=${k}x`, message: "Welche der beiden Zahlen ist größer? Die größere ist ein Vielfaches der kleineren." }, { equation: `x+${k}=y`, message: `„${k}-mal so groß“ heißt multiplizieren, nicht addieren.` }]))],
      "Die Summe beschreibt x + y. Der zweite Satz sagt, wie x und y zusammenhängen.",
      `Wenn y die kleine Zahl ist, ist x das ${k}-fache davon. Wie schreibst du „${k} mal y“?`,
      `x + y = ${S}.; x = ${k} · y.`,
    );
    const step2 = st(
      "Löse das System. Welche Zahlen sind es?",
      [text("x = ", sgap(x, { width: 3, signed: false, mistakes: [mk(S - x, "Das ist die zweite Zahl. Welche der beiden ist größer?")] }), "   y = ", sgap(y, { width: 3, signed: false }))],
      "Setze x = " + k + " · y in die erste Gleichung ein. Wie viele y stehen dann links?",
      `Aus x + y = ${S} wird ${k}y + y = ${S}. Wie viele y sind das zusammen?`,
      `Einsetzen: ${k}y + y = ${S}, also ${k + 1}y = ${S}.; y = ${y}, x = ${k} · ${y} = ${x}.`,
    );
    const step3 = st(
      "Eine der Gleichungen ist schon nach x aufgelöst. Welches Verfahren erspart die meisten Umformungen? Welche Begründung stimmt?",
      [keyedChoice(choose(rng, `Einsetzen: x = ${k}y steht schon da und wird in die erste Gleichung eingesetzt.`, [
        "Addieren: Beim Zusammenzählen der beiden Gleichungen fällt immer eine Unbekannte weg.",
        "Gleichsetzen: Beide Gleichungen nach y auflösen.",
        "Probieren: Man prüft Zahlenpaare mit der gegebenen Summe, bis das Verhältnis stimmt. Das ist meist am schnellsten.",
      ], [
        `Beim Addieren von x + y = ${S} und x − ${k}y = 0 fällt kein Glied weg.`,
        "Das geht, braucht aber mehr Umformungen. Eine Gleichung hat schon x allein. Welches Verfahren nutzt das?",
        "Probieren ist mühsam. Eine Gleichung hat schon x allein: Welches Verfahren nutzt das?",
      ]), `Einsetzen: x = ${k}y steht schon da und wird in die erste Gleichung eingesetzt.`, [
        "Addieren der beiden Gleichungen.",
        "Gleichsetzen: Beide Gleichungen nach y auflösen.",
        "Probieren: Man prüft Zahlenpaare mit der gegebenen Summe, bis das Verhältnis stimmt. Das ist meist am schnellsten.",
      ])],
      "Schau, ob eine der beiden Gleichungen schon nach x oder y aufgelöst ist.",
      "Du kannst x in der ersten Gleichung ersetzen. Wie heißt das Verfahren?",
      "Die zweite Gleichung sagt schon, was x ist.; Das setzt du in die erste Gleichung ein: Einsetzungsverfahren.",
    );
    return { intro: [text("Zwei Zahlen sind gesucht.")], steps: [step1, step2, step3] };
  }
  // Stufe 3: 2x + y = A, x − y = D
  const y = randInt(rng, 2, 12), x = y + randInt(rng, 3, 12);
  const A = 2 * x + y, D = x - y;
  const step1 = st(
    "Das Doppelte der ersten Zahl und die zweite Zahl ergeben zusammen " + A + ". Die erste Zahl ist um " + D + " größer als die zweite. Stelle zwei Gleichungen auf, die erste zum Doppelten, die zweite zum Unterschied. Die erste Zahl heißt x, die zweite y.",
    [text(eqGap(`2x+y=${A}`, [{ equation: `2(x+y)=${A}`, message: "Nur die erste Zahl wird verdoppelt, die zweite nicht. Wo steht die 2?" }])), text(eqGap(`x-y=${D}`, [{ equation: `y-x=${D}`, message: "Welche Zahl ist größer? Von der größeren wird die kleinere abgezogen." }]))],
    "Das Doppelte der ersten Zahl heißt 2 · x. Die zweite Zahl wird dazu addiert.",
    "Der Unterschied „x ist um … größer als y“ heißt: x − y ist gleich diesem Wert.",
    `2x + y = ${A}.; x − y = ${D}.`,
  );
  const step2 = st(
    "Löse das System. Welche Zahlen sind es? Wähle selbst ein Verfahren.",
    [text("x = ", sgap(x, { width: 3, signed: false, mistakes: [mk(D, "Das ist der Unterschied der beiden Zahlen, nicht x.")] }), "   y = ", sgap(y, { width: 3, signed: false, mistakes: D === y ? [] : [mk(D, "Das ist der Unterschied der beiden Zahlen, nicht y.")] }))],
    "Schau auf die Glieder mit y. Haben sie gleiche oder entgegengesetzte Vorzeichen? Dann überlege, welches Verfahren passt.",
    "Wenn du die beiden Gleichungen zusammenzählst, was passiert mit den y-Gliedern? Wie viele x bleiben?",
    `Addieren: 3x = ${A + D}, also x = ${x}.; Einsetzen in x − y = ${D}: y = ${x} − ${D} = ${y}. Probe: 2 · ${x} + ${y} = ${A}.`,
  );
  return { intro: [text("Zwei Zahlen sind gesucht.")], steps: [step1, step2] };
}

// ===========================================================================
// knobel-lgs-huehner: Hühner und Kaninchen (und andere Tiere und Fahrzeuge)

function huehner(level: Lvl, rng: () => number): Draft {
  const sets = level === 2
    ? [{ a: "Fahrräder", b: "Dreiräder", s: "Fahrzeuge", w: "Räder", wd: "Rädern", sd: "Fahrzeugen", one: "Fahrzeug", la: 2, lb: 3 }]
    : [{ a: "Hühner", b: "Kaninchen", s: "Tiere", w: "Beine", wd: "Beinen", sd: "Tieren", one: "Tier", la: 2, lb: 4 }, { a: "Gänse", b: "Ziegen", s: "Tiere", w: "Beine", wd: "Beinen", sd: "Tieren", one: "Tier", la: 2, lb: 4 }, { a: "Tauben", b: "Schafe", s: "Tiere", w: "Beine", wd: "Beinen", sd: "Tieren", one: "Tier", la: 2, lb: 4 }];
  const set = pick(rng, sets);
  const x = randInt(rng, 3, 14), y = randInt(rng, 3, 12);
  const n = x + y, B = set.la * x + set.lb * y;
  const eqSum = `x+y=${n}`;
  const eqLegs = `${set.la}x+${set.lb}y=${B}`;
  const step1 = st(
    `Stelle zwei Gleichungen auf, die erste für die Zahl der ${set.s}, die zweite für die Zahl der ${set.w}. Dabei ist x die Zahl der ${set.a} und y die Zahl der ${set.b}.`,
    [text(eqGap(eqSum, [{ equation: `${set.la}x+${set.lb}y=${n}`, message: `Hier steht die Zahl der ${set.s}, nicht die der ${set.w}. Jedes ${set.one} zählt einmal, nicht mit seinen ${set.wd}.` }])),
      text(eqGap(eqLegs, [{ equation: `x+y=${B}`, message: `Die ${set.w} zählen unterschiedlich: Die ${set.a} haben ${set.la}, die ${set.b} haben ${set.lb}. Wo muss das in der Gleichung stehen?` }, { equation: `${set.lb}x+${set.la}y=${B}`, message: `Die ${set.a} haben ${set.la} ${set.w}, die ${set.b} haben ${set.lb}. Prüfe, welche Zahl zu welchem Buchstaben gehört.` }]))],
    `Die erste Gleichung zählt die ${set.s}, die zweite die ${set.w}. Wie viele ${set.w} haben x ${set.a}?`,
    `Die ${set.a} haben je ${set.la} ${set.w}, also haben x davon ${set.la}x ${set.w}. Wie schreibst du das für die ${set.b}?`,
    `Erste Gleichung: x + y = ${n}.; Zweite Gleichung: ${set.la}x + ${set.lb}y = ${B}.`,
  );
  const step2 = st(
    "Löse das System. Wie viele sind es jeweils?",
    [text(`Es sind `, sgap(x, { width: 3, signed: false, mistakes: x === y ? [] : [mk(y, "Das ist die andere Sorte. Prüfe, welche Zahl zu x gehört.")] }), ` ${set.a} und `, sgap(y, { width: 3, signed: false }), ` ${set.b}.`)],
    `Löse die erste Gleichung nach x auf: x = ${n} − y. Setze das in die zweite Gleichung ein.`,
    "Löse die Klammer auf und fasse die y zusammen. Was entsteht, und was bleibt für y?",
    `Einsetzen: ${set.la}(${n} − y) + ${set.lb}y = ${B}, also ${set.la * n} + ${set.lb - set.la === 1 ? "" : set.lb - set.la}y = ${B}.; y = ${y}, x = ${n} − ${y} = ${x}. Probe: ${set.la} · ${x} + ${set.lb} · ${y} = ${B}.`,
  );
  const steps = [step1, step2];
  // Behauptungen prüfen: mal möglich, mal nicht (ungerade Zahl, zu viele, zu wenige)
  const { la, lb } = set;
  const mkCase = (ok: boolean) => {
    const nn = randInt(rng, 10, 24);
    if (ok) {
      const yy = randInt(rng, 1, nn - 1);
      return { n: nn, B: la * (nn - yy) + lb * yy, ok, why: `Die Zahl der ${set.w} liegt zwischen ${la * nn} und ${lb * nn} und lässt sich mit passenden Zahlen erreichen.` };
    }
    const kinds = ["viel", "wenig"].concat(lb - la === 2 ? ["ungerade"] : []);
    const kind = pick(rng, kinds);
    if (kind === "viel") return { n: nn, B: lb * nn + randInt(rng, 2, 6), ok, why: `Selbst wenn alle ${nn} ${set.s} ${lb} ${set.w} hätten, wären es nur ${lb * nn} ${set.w}.` };
    if (kind === "wenig") return { n: nn, B: la * nn - randInt(rng, 2, 6), ok, why: `Schon wenn alle ${nn} ${set.s} nur ${la} ${set.w} hätten, wären es ${la * nn} ${set.w}, also mehr.` };
    return { n: nn, B: 2 * randInt(rng, nn + 1, 2 * nn - 1) + 1, ok, why: `Die Zahl der ${set.w} wäre ungerade, aber ${la} und ${lb} sind gerade, also ist jede Summe gerade.` };
  };
  const count = level === 3 ? 3 : 2;
  const flags = Array.from({ length: count }, () => rng() < 0.5);
  const cases = flags.map(mkCase);
  const gaps = cases.map((c) => selectM(["geht", "geht nicht"], c.ok ? 0 : 1, () => `Prüfe: Wie viele ${set.w} gibt es mindestens, wie viele höchstens bei ${c.n} ${set.sd}? Ist ${c.B} dabei möglich?`));
  steps.push(st(
    `Kann es so viele ${set.s} mit so vielen ${set.wd} geben? Entscheide für jede Behauptung.`,
    cases.map((c, i) => text(`${c.n} ${set.s} mit ${c.B} ${set.wd} `, gaps[i])),
    `Die ${set.a} haben je ${la} ${set.w}, die ${set.b} je ${lb}. Wie viele ${set.w} sind bei n ${set.sd} überhaupt möglich?`,
    `Rechne einmal so, als wären es nur ${set.a}, und einmal, als wären es nur ${set.b}. Welche ${set.w} sind bei n ${set.sd} möglich? Prüfe die Behauptungen daran.`,
    cases.map((c) => `${c.n} ${set.s}, ${c.B} ${set.w}: ${c.ok ? "geht" : "geht nicht"}. ${c.why}`).join(";\n"),
  ));
  return { intro: [text(`Auf dem Hof sind ${n} ${set.s} mit zusammen ${B} ${set.wd}: ${set.a} und ${set.b}.`)], steps };
}

// ===========================================================================
// knobel-lgs-sonderfall: Keine, eine oder unendlich viele Lösungen

function sonderfall(level: Lvl, rng: () => number): Draft {
  const p = pick(rng, [1, 2, 3]);
  const q = pick(rng, level === 1 ? [2, 3, 4] : [2, 3, -2, -3, 4, -1]);
  const r = randInt(rng, 4, 12);
  const k = level === 1 ? 2 : level === 2 ? pick(rng, [3, 4]) : pick(rng, [2, 3]);
  const eq1 = mathLine(`\\mathrm{I}\\quad ${lhs(p, q)}=${r}`);
  const intro = [text("Die erste Gleichung eines Systems ist gegeben. Du ergänzt die zweite Gleichung so, dass das System die verlangte Anzahl von Lösungen hat."), eq1];
  const kp = k * p, kq = k * q, kr = k * r;
  const noMsg = "Mit dieser Zahl hat die zweite Gleichung dieselbe Lösungsmenge wie die erste (oder gar keine passende). Probiere eine andere Zahl.";
  const cField = (answer: number): NumberGap => sgap(answer, {
    width: 4, accept: `x != ${kr}`, distinct: "c",
    acceptMessage: "Mit dieser Zahl hat das System Lösungen. Vergleiche Gleichung II mit Gleichung I.",
    mistakes: [mk(kr, "Mit dieser Zahl beschreiben beide Gleichungen dieselbe Gerade. Gesucht ist ein System ohne Lösung.")],
  });
  const bBoth = (up: boolean): NumberGap => sgap(up ? kq + 1 : kq - 1, {
    width: 3, accept: up ? `x > ${kq}` : `x < ${kq}`,
    acceptMessage: up ? "Diese Zahl ist nicht größer als beim System mit parallelen Geraden. Welche Zahl vor y gehört zu parallelen Geraden?" : "Diese Zahl ist nicht kleiner als beim System mit parallelen Geraden. Welche Zahl vor y gehört zu parallelen Geraden?",
    mistakes: [mk(kq, "Mit dieser Zahl liegen die Geraden parallel oder aufeinander. Gesucht ist ein System mit genau einer Lösung.")],
  });
  const second = (aSlot: NumberGap | number, bSlot: NumberGap | number, cSlot: NumberGap | number) => {
    const slots: NumberGap[] = [];
    const piece = (v: NumberGap | number, sign: "x" | "y" | "c") => {
      if (typeof v === "number") return sign === "c" ? `${v}` : `${v}${sign}`;
      slots.push(v);
      return sign === "c" ? `\\slot{${slots.length - 1}}` : `\\slot{${slots.length - 1}}${sign}`;
    };
    const a = piece(aSlot, "x"), b = piece(bSlot, "y"), c = piece(cSlot, "c");
    return mathLine(`\\mathrm{II}\\quad ${a}${typeof bSlot === "number" && bSlot >= 0 ? "+" : "+"}${b}=${c}`.replace("+-", "-"), slots);
  };
  const steps = [];
  if (level < 3) {
    const g1 = cField(kr + 1), g2 = cField(kr - 1);
    steps.push(st(
      "Ergänze die rechte Seite von Gleichung II so, dass das System keine Lösung hat. Nenne zwei verschiedene Möglichkeiten.",
      [second(kp, kq, g1), second(kp, kq, g2)],
      "Wann haben zwei Geraden keinen gemeinsamen Punkt? Vergleiche die linke Seite von II mit der von I.",
      "Die linke Seite von II ist ein Vielfaches der linken Seite von I. Was gilt dann für die Geraden, wenn rechts etwas anderes steht?",
      `Die linke Seite von II ist ${k} mal die linke Seite von I. Gäbe es ein Paar (x | y), müsste auch die rechte Seite ${k} mal so groß sein.; Für jede andere Zahl gibt es kein solches Paar: keine Lösung.`,
    ));
    steps.push(st(
      "Jetzt soll das System unendlich viele Lösungen haben. Welche Zahl gehört auf die rechte Seite?",
      [second(kp, kq, sgap(kr, { width: 4, mistakes: [mk(r, `Die linke Seite ist ${k} mal so groß wie in Gleichung I. Mit der rechten Seite muss dasselbe geschehen.`)] }))],
      "Beide Gleichungen müssen dieselbe Gerade beschreiben. Wie hast du die linke Seite aus Gleichung I bekommen? Mache dasselbe mit der rechten Seite.",
      `Gleichung II entsteht aus Gleichung I, indem du alles mit ${k} multiplizierst. Was wird aus ${r}?`,
      `II ist das ${k}-fache von I.; ${k} · ${r} = ${fmt(kr)}, also steht rechts ${fmt(kr)}.`,
    ));
    steps.push(st(
      "Jetzt soll das System genau eine Lösung haben. Ergänze die Zahl vor y mit zwei Möglichkeiten: eine Zahl, die größer ist als beim System mit parallelen Geraden, und eine, die kleiner ist.",
      [second(kp, bBoth(true), kr), second(kp, bBoth(false), kr)],
      "Zwei Geraden haben genau einen Schnittpunkt, wenn sie nicht parallel sind. Wann sind zwei Geraden parallel?",
      `Gleichung II wäre das ${k}-fache von Gleichung I, wenn vor y die Zahl ${fmt(kq)} stünde. Welche anderen Zahlen sind möglich?`,
      `Mit ${fmt(kq)} vor y wären die Geraden parallel.; Jede andere Zahl ergibt eine andere Steigung und damit genau einen Schnittpunkt.`,
    ));
    void noMsg;
  } else {
    // Stufe 3: zwei Lücken: Koeffizient vor x und rechte Seite
    const aGap = sgap(kp, { width: 3, mistakes: [mk(p, `Damit wäre Gleichung II nicht parallel zu I. Wie viel mal so groß ist die Zahl vor y in II wie in I?`)] });
    const cGap = sgap(kr + 1, { width: 4, accept: `x != ${kr}`, acceptMessage: "Mit dieser Zahl gibt es unendlich viele Lösungen. Die beiden Gleichungen beschreiben dann dieselbe Gerade.", mistakes: [mk(kr, "Mit dieser Zahl beschreiben beide Gleichungen dieselbe Gerade. Gesucht ist ein System ohne Lösung.")] });
    steps.push(st(
      `Ergänze Gleichung II so, dass das System keine Lösung hat. In Gleichung II steht vor y schon die Zahl ${fmt(kq)}. Welche Zahl gehört vor x, welche rechts?`,
      [second(aGap, kq, cGap)],
      "Keine Lösung bedeutet: parallele Geraden. Die Zahlen vor x und y müssen dasselbe Verhältnis haben wie in Gleichung I.",
      `Die Zahl vor y wurde mit ${k} multipliziert. Mit welcher Zahl musst du die Zahl vor x in Gleichung I multiplizieren?`,
      `II ist parallel zu I: Vor y steht das ${k}-fache, also muss vor x auch das ${k}-fache stehen: ${fmt(kp)}.; Die rechte Seite darf nicht das passende Vielfache sein, sonst wären die Geraden gleich.`,
    ));
    steps.push(st(
      "Mit denselben Zahlen vor x und y: Welche Zahl rechts ergibt unendlich viele Lösungen?",
      [second(kp, kq, sgap(kr, { width: 4, mistakes: [mk(r, `Die linke Seite ist ${k} mal so groß wie in Gleichung I. Mit der rechten Seite muss dasselbe geschehen.`)] }))],
      "Beide Gleichungen müssen dieselbe Gerade beschreiben.",
      `II ist das ${k}-fache von I. Was wird aus ${r}?`,
      `${k} · ${r} = ${fmt(kr)}.`,
    ));
    steps.push(st(
      `Jetzt soll das System genau eine Lösung haben. Vor x steht ${fmt(kp)}. Ergänze die Zahl vor y mit zwei Möglichkeiten: eine größer, eine kleiner als beim parallelen System.`,
      [second(kp, bBoth(true), kr), second(kp, bBoth(false), kr)],
      "Genau eine Lösung bedeutet: nicht parallel. Welche Zahl vor y würde Parallelität bedeuten?",
      `Parallel wäre es bei ${fmt(kq)}. Jede andere Zahl geht.`,
      `Bei ${fmt(kq)} vor y wären die Geraden parallel.; Jede andere Zahl ergibt genau einen Schnittpunkt.`,
    ));
  }
  steps.push(st(
    "Warum hat das System keine Lösung, wenn rechts etwas Unpassendes steht? Welche Begründung stimmt?",
    [choose(rng, `Links steht das ${k}-fache von Gleichung I, rechts nicht, das widerspricht sich.`, [
      "Es kommt nur auf die rechten Seiten an.",
      "Zwei Gleichungen haben nur dann eine Lösung, wenn rechts dieselbe Zahl steht.",
      "Die zweite Gleichung enthält mehr Zahlen als die erste, deshalb passen die beiden Gleichungen nie zusammen und das System ist unlösbar.",
    ], [
      "Es kommt auf das Verhältnis der Zahlen vor x und y an, nicht nur auf die rechten Seiten. Vergleiche die beiden linken Seiten.",
      "Das stimmt nicht: Systeme mit verschiedenen Zahlen rechts haben oft genau eine Lösung. Vergleiche die linken Seiten.",
      "Es kommt nicht auf die Menge der Zahlen an, sondern auf das Verhältnis der Zahlen vor x und y. Vergleiche die beiden linken Seiten.",
    ])],
    "Vergleiche die linken Seiten der beiden Gleichungen. Was fällt dir auf?",
    "Wenn die linken Seiten Vielfache voneinander sind, müssten es die rechten Seiten auch sein.",
    "Die linke Seite von II ist ein Vielfaches der linken Seite von I.; Dann müsste die rechte Seite dasselbe Vielfache sein, sonst widersprechen sich die Gleichungen.",
  ));
  void dot;
  return { intro, steps };
}

// ===========================================================================
// knobel-lgs-mischung: Saftmischung

function mischung(level: Lvl, rng: () => number): Draft {
  const cfg = retry(() => {
    const percents = level === 1 ? [10, 20, 30, 40, 50, 60, 70, 80] : level === 2 ? [10, 20, 25, 30, 40, 50, 60, 75, 80] : [15, 20, 25, 35, 40, 45, 55, 65, 70, 85];
    const p = pick(rng, percents), q = pick(rng, percents);
    if (q <= p + 5) return null;
    const M = level === 1 ? 10 : level === 2 ? 20 : pick(rng, [20, 30, 40]);
    const x = randInt(rng, 2, M - 2);
    const y = M - x;
    if (x === y) return null;
    const total = (p * x + q * y) / 100; // Liter Fruchtanteil
    const z = (p * x + q * y) / M;
    if (!Number.isInteger(z) || Math.abs(total * 100 - Math.round(total * 100)) > 1e-9) return null;
    return { p, q, M, x, y, z, total };
  });
  const { p, q, M, x, y, z, total } = cfg;
  const closer = z - p < q - z;
  const names = pick(rng, ["Apfelsaft", "Orangensaft", "Traubensaft"]);
  void names;
  const intro = [text(`Aus Saft mit ${p} % Fruchtanteil und Saft mit ${q} % Fruchtanteil sollen ${M} Liter Mischung mit ${z} % Fruchtanteil entstehen. Dabei ist x die Menge des schwächeren Safts in Litern und y die Menge des stärkeren Safts.`)];
  const nearName = closer ? "schwächeren" : "stärkeren", farName = closer ? "stärkeren" : "schwächeren";
  const nearP = closer ? p : q, farP = closer ? q : p;
  const step1 = st(
    "Schätze zuerst, ohne zu rechnen. Welche Aussage über die Mischung stimmt?",
    [choose(rng, `Es muss mehr vom ${nearName} Saft hinein, denn ${z} % liegt näher an ${nearP} % als an ${farP} %.`, [
      "Von beiden Säften gleich viel.",
      `Es muss mehr vom ${farName} Saft hinein, denn ${farP} % ist der ${closer ? "höhere" : "niedrigere"} Fruchtanteil.`,
      `Es muss mehr vom ${farName} Saft hinein, denn der Unterschied von ${z} % zu ${nearP} % ist der größere und diesen Abstand muss man ausgleichen.`,
    ], [
      `Dann läge der Fruchtanteil genau in der Mitte, bei ${fmt((p + q) / 2)} %. Er soll aber ${z} % sein.`,
      `Dann käme ein Anteil ${closer ? "über" : "unter"} ${fmt((p + q) / 2)} % heraus. Er soll ${z} % sein.`,
      `Der Unterschied von ${z} % zu ${nearP} % ist ${Math.abs(z - nearP)}, der zu ${farP} % ist ${Math.abs(z - farP)}. Welcher ist kleiner?`,
    ])],
    `Liegt ${z} % näher an ${p} % oder an ${q} %?`,
    `Der Abstand von ${z} % zu ${p} % ist ${z - p}, der zu ${q} % ist ${q - z}. Welcher Abstand ist kleiner?`,
    `Abstand zu ${p} %: ${z - p}. Abstand zu ${q} %: ${q - z}.; Die Mischung liegt näher an dem Saft, zu dem der Abstand kleiner ist. Von diesem Saft braucht man mehr.`,
  );
  const eqSum = `x+y=${M}`;
  const eqFrucht = `${dot(p / 100)}x+${dot(q / 100)}y=${dot(total)}`;
  const step2 = st(
    "Stelle zwei Gleichungen auf. Die erste beschreibt die Menge der Mischung, die zweite die Menge Fruchtsaft darin.",
    [text(eqGap(eqSum, [{ equation: `x+y=${z}`, message: `Die Mischung soll ${M} Liter ergeben, nicht ${z} Liter. ${z} ist der Fruchtanteil in Prozent.` }])),
      text(eqGap(eqFrucht, [
        { equation: `${p}x+${q}y=${z * M}`, message: `Prozentangaben sind Anteile: ${p} % bedeuten ${fmt(p / 100)}. Rechne die Prozent in Dezimalzahlen um.` },
        { equation: `${dot(p / 100)}x+${dot(q / 100)}y=${dot(z / 100)}`, message: `Rechts steht die Menge Fruchtsaft in Litern in allen ${M} Litern, nicht nur der Anteil.` },
      ]))],
    "Die erste Gleichung zählt die Liter Saft insgesamt. Die zweite zählt, wie viele Liter reiner Fruchtanteil in den beiden Säften stecken.",
    `Im schwächeren Saft sind ${p} % Frucht, das sind ${fmt(p / 100)} · x Liter. Im Gesamtgemisch sind ${z} % von ${M} Litern Frucht. Wie viel Liter sind das?`,
    `x + y = ${M}.; ${dot(p / 100)}x + ${dot(q / 100)}y = ${dot(total)}, denn ${z} % von ${M} l sind ${fmt(total)} l.`.replace(/(\d)\.(\d)/g, "$1,$2"),
  );
  const step3 = st(
    "Löse das System. Wie viel Liter braucht man von jedem Saft?",
    [text(`Man braucht `, sgap(x, { width: 3, signed: false, mistakes: [mk(y, `Das ist die Menge vom stärkeren Saft. x ist der schwächere Saft mit ${p} %.`)] }), ` l vom schwächeren Saft (${p} %) und `, sgap(y, { width: 3, signed: false }), ` l vom stärkeren Saft (${q} %).`)],
    `Löse die erste Gleichung nach x auf: x = ${M} − y. Setze das in die zweite Gleichung ein.`,
    `${dot(p / 100)} · (${M} − y) + ${dot(q / 100)} · y = ${dot(total)}. Löse die Klammer auf und fasse die y zusammen.`.replace(/(\d)\.(\d)/g, "$1,$2"),
    `Einsetzen: ${fmt(p / 100)} · (${M} − y) + ${fmt(q / 100)} · y = ${fmt(total)}.; Klammer auflösen: ${fmt(Math.round(p * M) / 100)} − ${fmt(p / 100)}y + ${fmt(q / 100)}y = ${fmt(total)}, also ${fmt(Math.round(p * M) / 100)} + ${fmt((q - p) / 100)}y = ${fmt(total)}.; Durch ${fmt((q - p) / 100)} teilen: y = ${y}, dann x = ${M} − ${y} = ${x}.`,
  );
  const step4 = st(
    "Mache die Probe: Wie viel reiner Fruchtanteil steckt in der Mischung?",
    [text("Aus beiden Säften zusammen kommen ", sgap(total, { width: 5, signed: false, decimal: true, unit: "l" }), " Fruchtanteil.")],
    `Rechne die Fruchtmenge aus jedem Saft aus und addiere: ${p} % von ${x} l und ${q} % von ${y} l.`,
    `${dot(p / 100)} · ${x} + ${dot(q / 100)} · ${y}.`.replace(/(\d)\.(\d)/g, "$1,$2"),
    `${fmt(p / 100)} · ${x} + ${fmt(q / 100)} · ${y} = ${fmt(Math.round(p * x) / 100)} + ${fmt(Math.round(q * y) / 100)} = ${fmt(total)} l.; Das sind ${z} % von ${M} l.`,
  );
  // Knobelkern (Grenzfall): Kann man einen Anteil z2 überhaupt mischen?
  const kinds = level === 3 ? ["rand", "innen", "aussen"] : ["innen", "aussen"];
  const kind = pick(rng, kinds);
  const z2 = kind === "rand" ? pick(rng, [p, q]) : kind === "innen" ? p + 1 + Math.floor(rng() * (q - p - 1)) : (rng() < 0.5 ? Math.max(0, p - (level === 1 ? 5 : 10)) : Math.min(100, q + (level === 1 ? 5 : 10)));
  const options = ["möglich, mit beiden Säften", "möglich, aber nur mit einem Saft allein", "nicht möglich"];
  const ans = kind === "innen" ? 0 : kind === "rand" ? 1 : 2;
  const why = kind === "innen" ? `${z2} % liegt zwischen ${p} % und ${q} %, also geht es mit beiden Säften.` : kind === "rand" ? `Es geht nur, wenn man ausschließlich den Saft mit ${z2} % nimmt.` : `${z2} % liegt außerhalb von ${p} % bis ${q} %, eine Mischung kann das nie erreichen.`;
  const step5 = st(
    `Kann man aus dem Saft mit ${p} % und dem Saft mit ${q} % eine Mischung mit ${z2} % Fruchtanteil herstellen?`,
    [{ t: "text", parts: ["Das ist ", selectMix(rng, options, ans, () => `Eine Mischung liegt immer zwischen den beiden Säften. Wo liegt ${z2} % im Vergleich zu ${p} % und ${q} %?`), "."] }],
    `Vergleiche ${z2} % mit ${p} % und ${q} %. Zwischen welchen Werten liegen alle Mischungen?`,
    `Kann eine Mischung stärker sein als der stärkste Saft oder schwächer als der schwächste? Was heißt das für ${z2} %?`,
    `${why}`,
  );
  return { intro, steps: [step1, step2, step3, step4, step5] };
}

export const k8Knobel5Blocks: BlockDef[] = [
  block("knobel-lgs-zahlen", ALL, zahlen),
  block("knobel-lgs-huehner", ALL, huehner),
  block("knobel-lgs-sonderfall", ALL, sonderfall),
  block("knobel-lgs-mischung", ALL, mischung),
];

void ({} as BlockDef);
