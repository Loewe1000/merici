// Klasse 8 · Kapitel 1 · Gleichungen (Wiederholung): Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Offene Antworten (zum Beispiel „Nenne zwei Zahlen a …“) prüft die App über eine Bedingung (accept, distinct),
// Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, EquationGap, Inline, Mistake, NumberGap } from "../types";
import {
  ALL, block, cap, choiceM, choose, choose as chooseBase, keyedChoice, selectM, selectMix, coin, dot, type Draft, fmt, fracName, gcd, lcm, mk, NAMES_K8, pick, randInt, retry, sample, sgap,
  shuffle, st, tex, text, ugap,
} from "./util-knobel-k8";

/** Gleichung zum Text aufstellen (Modellierung, die bloße Lösung „x = …“ gilt nicht) */
const modelGap = (answer: string, v: string, mistakes: { equation: string; message: string }[] = []): EquationGap => ({
  gap: "equation", answer, vars: [v], form: "model", fraction: true, width: 16, ...(mistakes.length ? { mistakes } : {}),
});

// ===========================================================================
// knobel-gl-bruchsumme: Ein Drittel und ein Viertel

function bruchsumme(level: 1 | 2 | 3, rng: () => number): Draft {
  const pairs: [number, number][] = level === 3
    ? [[2, 3], [2, 4], [2, 5], [3, 4], [3, 6], [2, 6], [4, 6]]
    : [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [2, 4], [3, 6], [2, 6], [4, 6], [5, 6], [2, 8]];
  const [a, b] = pick(rng, pairs);
  const H = lcm(a, b);
  const x = H * randInt(rng, 1, level === 3 ? 4 : 3);
  const xa = x / a, xb = x / b;
  // rechte Seite und Text
  let eqAns: string, eqTex: string, story: string, rhs: number, extra: string;
  const wrongEq: { equation: string; message: string }[] = [];
  if (level === 1) {
    rhs = xa + xb;
    eqAns = `x/${a}+x/${b}=${rhs}`;
    eqTex = `\\frac{x}{${a}}+\\frac{x}{${b}}=${rhs}`;
    story = `${cap(fracName(a))} einer Zahl und ${fracName(b)} derselben Zahl ergeben zusammen ${fmt(rhs)}.`;
    wrongEq.push({ equation: `x/${a + b}=${rhs}`, message: `${cap(fracName(a))} und ${fracName(b)} zusammen sind nicht ein Bruchteil mit der Summe der Nenner. Schreibe jeden Teil der Zahl einzeln auf.` });
    extra = `Jetzt sollen die beiden Teile zusammen ${fmt(3 * rhs)} ergeben. Wie heißt die Zahl dann?`;
  } else if (level === 2) {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const d = x / lo - x / hi;
    rhs = d;
    eqAns = `x/${lo}-x/${hi}=${d}`;
    eqTex = `\\frac{x}{${lo}}-\\frac{x}{${hi}}=${d}`;
    story = `${cap(fracName(lo))} einer Zahl ist um ${fmt(d)} größer als ${fracName(hi)} derselben Zahl.`;
    wrongEq.push({ equation: `x/${hi - lo}=${d}`, message: "Die Nenner dürfen nicht voneinander abgezogen werden. Schreibe jeden Teil der Zahl einzeln auf." });
    wrongEq.push({ equation: `x/${lo}-x/${hi}=-${d}`, message: "Welcher Teil ist größer? Das Vorzeichen auf der rechten Seite muss dazu passen." });
    extra = `Jetzt ist der Unterschied ${fmt(3 * d)}. Wie heißt die Zahl dann?`;
  } else {
    const c = x - xa - xb;
    rhs = c;
    eqAns = `x/${a}+x/${b}+${c}=x`;
    eqTex = `\\frac{x}{${a}}+\\frac{x}{${b}}+${c}=x`;
    story = `${cap(fracName(a))} der Zahl, ${fracName(b)} der Zahl und noch ${fmt(c)} ergeben zusammen die Zahl selbst.`;
    wrongEq.push({ equation: `x/${a}+x/${b}=${c}`, message: "Die Zahl selbst steht auf der rechten Seite. Was ergeben die beiden Teile und die dazugehörigen Zahlen zusammen?" });
    extra = `Jetzt kommen ${fmt(3 * c)} statt ${fmt(c)} dazu. Wie heißt die Zahl dann?`;
  }
  void eqTex;
  const hn = H;
  const hnMistakes: Mistake[] = a * b !== H ? [mk(a * b, `Das ist ein gemeinsamer Nenner, aber nicht der kleinste. Suche eine kleinere Zahl, in die ${a} und ${b} passen.`)] : [];
  const bigMiss: Mistake[] = [mk(rhs * hn, `Fasse zuerst die x-Teile zusammen: Wie viele x stehen links, nachdem du mit ${hn} multipliziert hast?`)];
  if (level === 1) bigMiss.push(mk(rhs * (a + b), `Setze deine Zahl in die Gleichung ein: Ergeben ${fracName(a)} und ${fracName(b)} von ihr wirklich ${fmt(rhs)}?`));
  if (rhs * hn === x) bigMiss.shift();
  const lhsCount = level === 1 ? `${hn / a}x + ${hn / b}x` : level === 2 ? `${hn / Math.min(a, b)}x − ${hn / Math.max(a, b)}x` : `${hn / a}x + ${hn / b}x + ${hn * rhs}`;
  const retry3 = level === 1
    ? `Was wird aus x/${a}, wenn du mit ${hn} multiplizierst, und was aus x/${b}? Wie viele x sind das zusammen?`
    : level === 2
      ? `Was wird aus x/${Math.min(a, b)}, wenn du mit ${hn} multiplizierst, und was aus x/${Math.max(a, b)}? Wie viele x bleiben nach dem Abziehen?`
      : `Es entsteht ${lhsCount} = ${hn}x. Bringe alle x auf eine Seite. Wie viele x sind es?`;
  const stepEq = st(
    "Stelle eine Gleichung auf. Die gesuchte Zahl heißt x.",
    [text(story), text(modelGap(eqAns, "x", wrongEq))],
    `Welcher Teil von x ist gemeint, und was soll das Ergebnis sein? Schreibe zuerst ${fracName(a)} von x auf.`,
    `Wie schreibst du ${fracName(a)} von x, und wie ${fracName(b)} von x? Womit verbindest du beide?`,
    `${cap(fracName(a))} von x ist x/${a}, ${fracName(b)} von x ist x/${b}.; Die Gleichung ${eqAns.replace(/\+/g, " + ").replace(/=/g, " = ").replace(/-/g, " − ").replace(/  +/g, " ").trim()} beschreibt den Text.`,
  );
  const stepH = st(
    "Mit welcher Zahl multiplizierst du die Gleichung, damit alle Brüche wegfallen? Wähle die kleinste.",
    [text(`Der Hauptnenner von ${a} und ${b} ist `, ugap(hn, { width: 3, mistakes: hnMistakes }), ".")],
    `Suche die kleinste Zahl, die du in der ${a}er-Reihe und in der ${b}er-Reihe findest.`,
    `Schreibe die ersten Vielfachen von ${Math.max(a, b)} auf. Welches ist auch durch ${Math.min(a, b)} teilbar?`,
    `Die kleinste Zahl, die durch ${a} und durch ${b} teilbar ist, ist ${hn}.; Mit ${hn} multipliziert fallen beide Nenner weg.`,
  );
  const stepX = st(
    "Löse die Gleichung. Wie heißt die Zahl?",
    [text("x = ", sgap(x, { width: 4, mistakes: bigMiss, signed: false }))],
    `Multipliziere beide Seiten mit ${hn}. Wie viele x stehen dann links?`,
    retry3,
    `Beide Seiten mit ${hn} multiplizieren: Die Brüche fallen weg.; Dann nur noch durch die Zahl vor x teilen. Probe: ${fmt(x)}/${a} = ${fmt(xa)} und ${fmt(x)}/${b} = ${fmt(xb)}.`,
  );
  const stepGuess = st(
    level === 3
      ? "Die feste Zahl in der Gleichung wird dreimal so groß. Was vermutest du für die Zahl x, bevor du rechnest?"
      : "Die rechte Seite der Gleichung wird dreimal so groß. Was vermutest du für die Zahl x, bevor du rechnest?",
    [keyedChoice(choose(rng, "Auch x wird dreimal so groß, denn alle Teile von x wachsen im gleichen Maß mit.", [
      "Die Zahl x bleibt gleich.",
      "Die Zahl x wird um 3 größer, denn dreimal so groß heißt, dass noch 3 dazukommt.",
      "Die Zahl x wird nur etwas größer, denn die Brüche machen jeden Zuwachs wieder kleiner.",
    ], [
      "Probiere es mit deiner Lösung von eben: Setze sie in die neue Gleichung ein. Stimmt die linke Seite dann noch mit der rechten überein?",
      "Dreimal so groß heißt nicht plus 3. Prüfe es mit deiner Lösung von eben in der neuen Gleichung.",
      "Teile einer Zahl wachsen genauso schnell wie die Zahl selbst. Probiere es mit deiner Lösung von eben.",
    ]), "Auch x wird dreimal so groß, denn alle Teile von x wachsen im gleichen Maß mit.", [
      "Die Zahl x bleibt gleich.",
      "Die Zahl x wird um 3 größer, denn dreimal so groß heißt, dass man zu der alten Zahl noch zweimal dieselbe Zahl dazugibt und dann prüft.",
      "Die Zahl x wird nur etwas größer, denn die Brüche auf der linken Seite machen jeden Zuwachs wieder kleiner, sodass es nicht ganz das Dreifache wird.",
    ])],
    level === 3
      ? "Links stehen Teile von x und die feste Zahl, rechts steht x selbst. Was passiert mit allem, wenn die feste Zahl wächst?"
      : "Was passiert mit der linken Seite, wenn x größer wird? Wie müsste sie sich ändern, damit rechts das Dreifache steht?",
    "Setze die Lösung von eben in die neue Gleichung ein. Was fehlt noch?",
    "Alle Teile von x wachsen im gleichen Maß wie x.; Wird die Zahl rechts dreimal so groß, muss auch x dreimal so groß sein.",
  );
  const stepMore = st(
    extra,
    [text("x = ", sgap(3 * x, { width: 4, signed: false, mistakes: [mk(x, "Wenn rechts etwas anderes steht, bleibt die Zahl nicht gleich. Probiere deine Zahl in der neuen Gleichung aus.")] }))],
    level === 3
      ? "Links stehen Teile von x und eine feste Zahl, rechts steht x selbst. Wie verändert sich alles, wenn die feste Zahl wächst?"
      : "Die linke Seite besteht nur aus Teilen der Zahl. Wie hängt sie von der Zahl ab?",
    "Probiere deine Lösung von eben in der neuen Gleichung aus. Stimmt sie noch? Was musst du ändern?",
    level === 3
      ? `Alle Teile von x und die feste Zahl wachsen im gleichen Maß mit. Wird die feste Zahl ${fmt(3 * rhs)} statt ${fmt(rhs)}, wächst auch x im selben Verhältnis.; Also ist die gesuchte Zahl ${fmt(3 * x)}.`
      : `Die linke Seite besteht aus Teilen der Zahl, sie wächst im gleichen Maß wie die Zahl. Die rechte Seite ist ${fmt(3 * rhs)} statt ${fmt(rhs)}, also muss auch die Zahl im selben Verhältnis wachsen.; Also ist die gesuchte Zahl ${fmt(3 * x)}.`,
  );
  return { steps: [stepEq, stepH, stepX, stepGuess, stepMore] };
}

// ===========================================================================
// knobel-gl-parameter: Der Parameter a

function parameter(level: 1 | 2 | 3, rng: () => number): Draft {
  const p = randInt(rng, 2, 6);
  const c = level === 1 ? retry(() => { const v = randInt(rng, -5, 9); return v === 0 || v === p ? null : v; }) : retry(() => { const v = randInt(rng, 2, 9); return v === p ? null : v; });
  const q = randInt(rng, 2, 8);
  const k = randInt(rng, 1, 5);
  const cs = c < 0 ? `− ${-c}` : `+ ${c}`;
  const eq = level === 1 ? `${p}x + a = ${p}x ${cs}` : level === 2 ? `${p}x + ${q} = a \\cdot x + ${q}` : `a \\cdot (x + ${k}) = ${p} \\cdot (x + ${k})`;
  const special = level === 1 ? c : p;
  const intro = [text("Die Gleichung enthält neben x noch eine zweite Zahl a. Sie steht für eine Zahl, die du frei wählen darfst."), tex(eq)];
  const names = level === 1 ? "keine Lösung" : "genau eine Lösung";
  const stepInf = st(
    "Für welche Zahl a hat die Gleichung unendlich viele Lösungen?",
    [text("a = ", sgap(special, { width: 3, mistakes: [mk(0, "Setze diese Zahl für a ein. Stehen links und rechts dann dieselben Terme?")] }))],
    level === 3
      ? "Wann sehen beide Seiten gleich aus? Vergleiche die Zahl vor der Klammer links und rechts."
      : "Wann steht links und rechts genau dasselbe? Vergleiche die beiden Seiten Glied für Glied.",
    level === 1
      ? `Auf beiden Seiten steht ${p}x. Welche Zahl muss a sein, damit auch die Zahlen übereinstimmen?`
      : level === 2
        ? `Auf beiden Seiten steht ${q}. Welche Zahl muss a sein, damit auch die x-Glieder übereinstimmen?`
        : `Rechts steht ${p} mal die Klammer. Welche Zahl muss a sein, damit links dasselbe steht?`,
    `Die beiden Seiten sind gleich, wenn a = ${fmt(special)} ist.; Dann stimmt die Gleichung für jedes x, es gibt unendlich viele Lösungen.`,
  );
  const wrongSpecial = mk(special, `Mit a = ${fmt(special)} steht links und rechts dasselbe, jede Zahl für x passt. Gesucht ist ein a, für das die Gleichung ${level === 1 ? "keine" : "genau eine"} Lösung hat.`);
  const field = (answer: number): NumberGap => sgap(answer, {
    width: 3, signed: true, decimal: true, accept: `x != ${special}`, distinct: "a",
    acceptMessage: `Mit dieser Zahl hat die Gleichung nicht ${names}. Setze sie für a ein und forme um.`,
    mistakes: [wrongSpecial],
  });
  const stepMany = st(
    `Nenne zwei verschiedene Zahlen a, für die die Gleichung ${names} hat.`,
    [text("a = ", field(special - 1), "   a = ", field(special + 1))],
    level === 1
      ? `Forme um: Was bleibt übrig, wenn du auf beiden Seiten ${p}x abziehst?`
      : level === 2
        ? "Forme um: Bringe alle x-Glieder auf eine Seite. Wie viele x bleiben, und was steht rechts?"
        : `Bringe alles auf eine Seite und klammere (x + ${k}) aus. Wann ist ein Produkt gleich 0?`,
    level === 1
      ? "Nach dem Umformen steht links a und rechts eine feste Zahl. Für welche Zahlen a ist das eine falsche Aussage?"
      : level === 2
        ? `Nach dem Umformen steht (${p} − a) mal x gleich 0. Wann ist das für genau ein x erfüllt?`
        : `Nach dem Ausklammern steht (a − ${p}) · (x + ${k}) = 0. Wann ist ein Produkt gleich 0?`,
    level === 1
      ? `Nach dem Umformen bleibt a = ${fmt(c)} stehen, es kommt kein x mehr vor.; Für jedes a außer ${fmt(c)} ist das falsch, also gibt es keine Lösung.`
      : `Für jedes a außer ${p} fällt x nicht weg.; Dann gibt es genau eine Lösung (a ≠ ${p}).`,
  );
  const steps = [stepInf, stepMany];
  if (level === 3) {
    steps.splice(1, 0, st(
      "Eine Zahl x löst die Gleichung für jedes a. Welche ist es?",
      [text("x = ", sgap(-k, { width: 3, mistakes: [mk(k, `Setze deine Zahl für x ein. Wird die Klammer (x + ${k}) dann 0?`)] }))],
      "Wann ist ein Produkt gleich 0? Dann ist es egal, was a ist.",
      `Wenn die Klammer 0 ergibt, sind beide Seiten 0, egal welche Zahl a ist. Wann ist x + ${k} gleich 0?`,
      `Für x = ${fmt(-k)} ist die Klammer 0, also beide Seiten 0.; Das gilt für jedes a.`,
    ));
  }
  const choose = (right: string, wrongs: string[], msgs: string[]) => chooseBase(rng, right, wrongs, msgs);
  const reason = level === 1
    ? choose(
      `Die x fallen weg, übrig bleibt a = ${fmt(c)}, und das ist für jedes andere a falsch.`,
      ["Setze a = 0 ein: Dann fällt das a weg, also gibt es keine Lösung.", `Man teilt durch ${p} und erhält x = ${fmt(c)} − a, also gibt es für jedes a genau eine Lösung.`, "Die x fallen weg und es bleibt 0 = 0 stehen, also stimmt die Gleichung immer und es gibt für jedes a unendlich viele Lösungen, nicht keine."],
      ["Prüfe es: Ziehe auf beiden Seiten " + p + "x ab. Was steht dann da, wenn a = 0 ist?", `Ziehe auf beiden Seiten ${p}x ab. Kommt dann noch ein x vor?`, "Auf beiden Seiten stehen verschiedene Zahlen (a und " + fmt(c) + "), also kommt nicht 0 = 0 heraus."])
    : level === 2
      ? choose(
        `Nein. Auf beiden Seiten steht +${q}, deshalb ist x = 0 immer eine Lösung.`,
        ["Ja, für a = 0, denn dann fällt das x-Glied rechts weg.", "Nein, denn für jedes a hat die Gleichung unendlich viele Lösungen.", `Ja, für a = ${p + 1}, denn dann haben die x-Glieder links und rechts verschiedene Zahlen davor und die beiden Seiten können nie gleich werden.`],
        ["Setze a = 0 ein und löse. Gibt es ein x, das beide Seiten gleich macht?", `Das gilt nur für a = ${p}. Prüfe es mit einer anderen Zahl a und x = 0.`, `Setze a = ${p + 1} ein und probiere x = 0. Gilt die Gleichung?`])
      : choose(
        `Nein. Für x = ${fmt(-k)} sind beide Klammern 0, das passt für jedes a.`,
        [`Ja, für a = 0, denn dann steht links 0 und rechts nicht.`, "Nein, für jedes a hat die Gleichung unendlich viele Lösungen.", `Ja, für a = ${p + 1}, denn dann haben die beiden Klammern verschiedene Vorfaktoren und die Gleichung lässt sich für kein x mehr erfüllen.`],
        [`Setze a = 0 ein und probiere x = ${fmt(-k)}. Gilt die Gleichung?`, `Das gilt nur für a = ${p}. Prüfe es mit a = ${p + 1}.`, `Setze a = ${p + 1} ein und probiere x = ${fmt(-k)}. Gilt die Gleichung?`]);
  steps.push(st(
    level === 1 ? "Warum gibt es für jedes andere a keine Lösung? Welche Begründung stimmt?" : "Gibt es ein a, für das die Gleichung keine Lösung hat? Welche Begründung stimmt?",
    [reason],
    "Wähle eine Zahl für a, die nicht der Sonderfall ist, und prüfe, ob die Gleichung eine Lösung hat.",
    level === 1 ? `Setze a = ${fmt(special + 1)} ein und ziehe auf beiden Seiten ${p}x ab. Was steht dann da?` : `Setze a = ${p + 1} ein. Welche Zahl x macht beide Seiten gleich?`,
    level === 1
      ? `Die x fallen auf beiden Seiten weg. Übrig bleibt a = ${fmt(c)}.; Das ist nur für a = ${fmt(c)} wahr.`
      : `Es gibt immer mindestens eine Lösung.; Nur für a = ${p} sind es unendlich viele.`,
  ));
  return { intro, steps };
}

// ===========================================================================
// knobel-gl-saft: Saft und Wasser (Verhältnisgleichung)

/** Fehlerwert nur, wenn ihn ein Kind als endliche Dezimalzahl tippen könnte */
const clean = (v: number, msg: string, not: number): Mistake[] =>
  Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 && Math.abs(v - not) > 1e-9 && v > 0 ? [mk(v, msg)] : [];
const teile = (n: number) => (n === 1 ? "1 Teil" : `${n} Teile`);

function saft(level: 1 | 2 | 3, rng: () => number): Draft {
  const pairs: [number, number][] = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 5], [3, 5], [3, 4], [1, 5], [2, 7], [3, 7]];
  const [a, b] = pick(rng, pairs);
  const kid = pick(rng, NAMES_K8);
  const drink = pick(rng, ["Apfelsaft", "Orangensaft", "Johannisbeersaft", "Traubensaft"]);
  // Stufe 1: ganze Liter, Stufe 2: halbe Liter, Stufe 3: das Wasser ist gegeben
  const t = level === 1 ? randInt(rng, 2, 6) : retry(() => {
    const v = randInt(rng, 1, 7);
    const w = (v * 0.5 * b) / a;
    return Math.abs(w * 100 - Math.round(w * 100)) < 1e-9 && v % 2 === 1 ? v : null;
  });
  const s0 = level === 1 ? a * t : t * 0.5;
  const w0 = (s0 * b) / a;
  const rev = level === 3; // Stufe 3: gegeben ist das Wasser, gesucht der Saft
  const given = rev ? w0 : s0;
  const wanted = rev ? s0 : w0;
  const M = (a + b) * randInt(rng, 1, level === 1 ? 3 : 4);
  const sOfM = (M * a) / (a + b);
  const wOfM = (M * b) / (a + b);
  const givenName = rev ? "Wasser" : "Saft";
  const wantedName = rev ? "Saft" : "Wasser";
  const ratio = `${a} : ${b}`;
  const eqRight = rev ? `${ratio} = x : ${fmt(given)}` : `${ratio} = ${fmt(given)} : x`;
  const wrongs = rev
    ? [`${b} : ${a} = x : ${fmt(given)}`, `${ratio} = ${fmt(given)} : x`, `${a + b} : ${b} = x : ${fmt(given)}`]
    : [`${b} : ${a} = ${fmt(given)} : x`, `${ratio} = x : ${fmt(given)}`, `${a} : ${a + b} = ${fmt(given)} : x`];
  const why = (option: string) => {
    if (option === wrongs[0]) return `Hier steht das Wasser vor dem Saft. Das Verhältnis Saft zu Wasser ist ${ratio}. Auf beiden Seiten muss zuerst der Saft stehen.`;
    if (option === wrongs[1]) return "Links steht zuerst der Saft, rechts zuerst das Wasser. Auf beiden Seiten muss dieselbe Sorte vorn stehen.";
    return `Hier steht ${a + b} (Saft und Wasser zusammen) als Teil des Verhältnisses. Das Verhältnis Saft zu Wasser ist ${ratio}.`;
  };
  const stepEq = st(
    `Welche Verhältnisgleichung gehört zur Aufgabe? Dabei steht x für die Menge ${wantedName} in Litern.`,
    [choiceM(rng, eqRight, wrongs, why, 4)],
    "Das Mischungsverhältnis nennt zuerst den Saft, dann das Wasser. Welche Seite der Gleichung gehört zu welcher Sorte?",
    `Links steht das Verhältnis aus dem Rezept: ${ratio}. Rechts stehen die Mengen von ${kid}: ${givenName} und ${wantedName}. In welcher Reihenfolge?`,
    `Saft zu Wasser ist ${ratio}. Rechts müssen die Mengen in derselben Reihenfolge stehen: Saft zuerst, Wasser danach.`,
  );
  const stepAmount = st(
    `Wie viel ${wantedName} braucht ${kid}? Rechne mit der Verhältnisgleichung.`,
    [text(`${kid} braucht `, sgap(wanted, { width: 5, decimal: true, signed: false, unit: "l", mistakes: [
      ...clean(rev ? (given * b) / a : (given * a) / b, `Du hast mit dem umgekehrten Verhältnis gerechnet. Welche Menge ist größer, ${givenName} oder ${wantedName}? Prüfe das Ergebnis dagegen.`, wanted),
      ...clean(rev ? given + a - b : given + b - a, `Beim Verhältnis wird nicht addiert, sondern vervielfacht. Mit welchem Faktor kommst du vom Rezept zu den Mengen von ${kid}?`, wanted),
    ] }), ` ${wantedName}.`)],
    rev
      ? `Mit welcher Zahl musst du ${b} multiplizieren, um ${fmt(given)} zu bekommen? Rechne dasselbe mit ${a}.`
      : `Mit welcher Zahl musst du ${a} multiplizieren, um ${fmt(given)} zu bekommen? Rechne dasselbe mit ${b}.`,
    "Welche Rechnung ergibt sich über Kreuz, wenn du die beiden Verhältnisse als Brüche schreibst? Was machst du dann mit x?",
    `Saft zu Wasser ist ${ratio}.; ${rev ? `${a} · ${fmt(given)} = ${b} · x` : `${a} · x = ${b} · ${fmt(given)}`}, also x = ${fmt(wanted)}.`,
  );
  const stepTotal = st(
    `Wie viel Saft braucht ${kid} für ${M} l fertige Mischung?`,
    [text(`${kid} braucht `, sgap(sOfM, { width: 5, decimal: true, signed: false, unit: "l", mistakes: [
      ...clean((M * a) / b, "Die Mischung besteht aus Saft und Wasser zusammen. Wie viele Teile hat sie insgesamt?", sOfM),
      ...clean(wOfM, "Das ist die Menge Wasser. Gesucht ist der Saft.", sOfM),
    ] }), " Saft.")],
    `Das Verhältnis ${ratio} bedeutet: ${teile(a)} Saft und ${teile(b)} Wasser. Wie viele Teile hat die Mischung insgesamt?`,
    `Die ${M} l verteilen sich auf ${a + b} Teile. Wie viel Liter ist ein Teil, und wie viele davon sind Saft?`,
    `${a} + ${b} = ${a + b} Teile insgesamt.; ${fmt(M)} : ${a + b} = ${fmt(M / (a + b))} l je Teil. Für den Saft rechnest du mit ${teile(a)}: ${fmt(M / (a + b))} · ${a} = ${fmt(sOfM)} l.`,
  );
  const intro = [text(`${kid} mischt ${drink} mit Wasser. Das Rezept sagt: Saft zu Wasser ist ${ratio}. ${kid} hat ${fmt(given)} l ${givenName}.`)];
  // Knobelkern: Mischungen vergleichen bzw. rückwärts denken
  const stepKern = (() => {
    if (level < 3) {
      // zweites Rezept ohne Dominanz (nicht gleichzeitig mehr Saft und weniger Wasser) und mit anderem Anteil
      const other = retry(() => {
        const c = randInt(rng, 1, level === 1 ? 4 : 7), d = randInt(rng, 2, level === 1 ? 6 : 9);
        const dom = (c >= a && d <= b) || (c <= a && d >= b);
        return dom || c * (a + b) === a * (c + d) ? null : ([c, d] as [number, number]);
      });
      const aShare = a / (a + b), oShare = other[0] / (other[0] + other[1]);
      const strongerFirst = aShare > oShare;
      return st(
        `Rezept 1 hat das Verhältnis Saft zu Wasser ${a} : ${b}, Rezept 2 hat ${other[0]} : ${other[1]}. Welche Mischung schmeckt stärker nach Saft?`,
        [{ t: "text" as const, parts: ["Stärker schmeckt ", selectM(["Rezept 1", "Rezept 2"], strongerFirst ? 0 : 1, () => "Vergleiche den Saftanteil an der ganzen Mischung: Saft geteilt durch Saft plus Wasser."), "."] }],
        "Vergleiche den Anteil Saft an der ganzen Mischung, nicht nur Saft und Wasser einzeln.",
        `Rezept 1: ${a} von ${a + b} Teilen sind Saft. Rezept 2: ${other[0]} von ${other[0] + other[1]} Teilen. Welcher Bruch ist größer?`,
        `Anteil Saft: Rezept 1 ${a}/${a + b}, Rezept 2 ${other[0]}/${other[0] + other[1]}.; ${strongerFirst ? "Rezept 1" : "Rezept 2"} hat den größeren Anteil.`,
      );
    }
    // Stufe 3: wie viel Wasser nachgießen, damit aus a : b das Verhältnis a : b2 wird
    const b2 = b + pick(rng, [1, 2, 3]);
    const add = (s0 * b2) / a - w0;
    return st(
      `${kid} hat mit ${fmt(s0)} l Saft und ${fmt(w0)} l Wasser gemischt (Verhältnis ${ratio}). Die Mischung ist zu stark. Wie viel Wasser muss ${kid} nachgießen, damit das Verhältnis ${a} : ${b2} wird?`,
      [text(`${kid} gießt `, sgap(Math.round(add * 100) / 100, { width: 5, decimal: true, signed: false, unit: "l", mistakes: [mk(Math.round(((s0 * b2) / a) * 100) / 100, "Das ist das gesamte Wasser. Ein Teil davon ist schon in der Mischung.")] }), " Wasser nach.")],
      `Wie viel Wasser gehört zu ${fmt(s0)} l Saft, wenn das Verhältnis ${a} : ${b2} sein soll? Was davon ist schon da?`,
      `Rechne mit der Verhältnisgleichung ${a} : ${b2} = ${fmt(s0)} : x. Dann ziehe das Wasser ab, das schon in der Mischung ist.`,
      `Neues Wasser insgesamt: ${fmt(s0)} · ${b2} : ${a} = ${fmt((s0 * b2) / a)} l.; Davon sind ${fmt(w0)} l schon da, also ${fmt(add)} l nachgießen.`,
    );
  })();
  return { intro, steps: [stepEq, stepAmount, stepTotal, stepKern] };
}

// ===========================================================================
// knobel-gl-aufholjagd: Wann holt sie ihn ein?

const stunden = (h: number) => `${fmt(h)} ${h === 1 ? "Stunde" : "Stunden"}`;

function aufholjagd(level: 1 | 2 | 3, rng: () => number): Draft {
  const [n1, n2] = sample(rng, NAMES_K8, 2);
  const { v1, v2, h, t } = retry(() => {
    const v1 = pick(rng, [8, 10, 12, 15, 16, 20]);
    const v2 = v1 + pick(rng, [2, 3, 4, 5, 6, 8]);
    const h = level === 1 ? pick(rng, [1, 2]) : level === 2 ? pick(rng, [0.5, 1.5, 2.5]) : pick(rng, [0.25, 0.5, 0.75]);
    const t = (v1 * h) / (v2 - v1);
    const ok = Math.abs(t * 4 - Math.round(t * 4)) < 1e-9 && t >= 0.5 && t <= 4 && (level !== 1 || Number.isInteger(t));
    return ok ? { v1, v2, h, t } : null;
  });
  const d = v2 * t;
  const minutes = level === 3;
  const headText = minutes ? `${Math.round(h * 60)} Minuten` : stunden(h);
  const ans = `${v1}(t+${dot(h)})=${v2}t`;
  const eqMist = [
    { equation: `${v1}t+${dot(h)}=${v2}t`, message: `${n1} ist insgesamt (t + ${fmt(h)}) Stunden unterwegs. Mit welcher Zahl wird diese ganze Zeit multipliziert?` },
    { equation: `${v2}(t+${dot(h)})=${v1}t`, message: `Wer ist länger unterwegs, ${n1} oder ${n2}? Auf der Seite dieser Person steht der Zusatz ${fmt(h)}.` },
  ];
  const steps = [];
  if (minutes) {
    steps.push(st(
      `Wie viele Stunden Vorsprung hat ${n1}? Die Geschwindigkeiten sind in km pro Stunde angegeben.`,
      [text(`${n1} hat `, sgap(h, { width: 4, decimal: true, signed: false, unit: "h", mistakes: [mk(Math.round(h * 60), "Das sind die Minuten. Rechne sie in Stunden um: Wie viele Minuten hat eine Stunde?")] }), " Vorsprung.")],
      "Eine Stunde hat 60 Minuten. Welcher Bruchteil einer Stunde sind die Minuten?",
      `${Math.round(h * 60)} Minuten sind ${Math.round(h * 60)} von 60 Minuten. Kürze den Bruch und schreibe ihn als Dezimalzahl.`,
      `${Math.round(h * 60)} min = ${Math.round(h * 60)}/60 h = ${fmt(h)} h.`,
    ));
  }
  steps.push(st(
    `Stelle eine Gleichung auf. Dabei ist t die Zeit in Stunden, die ${n2} fährt, bis ${n2} ${n1} einholt.`,
    [text(modelGap(ans, "t", eqMist))],
    `Beide haben dann denselben Weg zurückgelegt. Wie lange ist ${n1} bis dahin gefahren, wenn ${n2} t Stunden fährt?`,
    `Weg = Geschwindigkeit · Zeit. ${n1} fährt ${v1} km pro Stunde und ${stunden(h)} länger als ${n2}. Wie lautet dann der Weg von ${n1}?`,
    `Wenn ${n2} t Stunden fährt, ist ${n1} (t + ${fmt(h)}) Stunden gefahren.; Beide Wege sind gleich lang: ${v1} · (t + ${fmt(h)}) = ${v2} · t.`,
  ));
  steps.push(st(
    `Löse die Gleichung. Nach wie vielen Stunden holt ${n2} ${n1} ein?`,
    [text("t = ", sgap(t, { width: 4, decimal: true, signed: false, unit: "h", mistakes: [mk(h, `Das ist der Vorsprung, nicht die Fahrzeit von ${n2}. Löse die Gleichung.`)] }))],
    "Löse zuerst die Klammer auf. Bringe dann alle Glieder mit t auf eine Seite.",
    `Links steht nach dem Auflösen ${v1}t + ${fmt(v1 * h)}. Ziehe auf beiden Seiten ${v1}t ab. Was steht links, was rechts?`,
    `Klammer auflösen: ${v1}t + ${fmt(v1 * h)} = ${v2}t.; ${v1}t abziehen: ${fmt(v1 * h)} = ${v2 - v1}t. Dann durch ${v2 - v1} teilen: t = ${fmt(t)}.`,
  ));
  steps.push(st(
    `Wie weit vom Start entfernt holt ${n2} ${n1} ein? Rechne mit der Geschwindigkeit von ${n2}.`,
    [text(`${n2} holt ${n1} nach `, sgap(d, { width: 4, decimal: true, signed: false, unit: "km", mistakes: [mk(v1 * t, `Das ist nur der Weg, den ${n1} in der Zeit t zurücklegt. ${n1} ist aber länger unterwegs.`)] }), " ein.")],
    `${n2} fährt ${stunden(t)} mit ${v2} km pro Stunde.`,
    `Weg = Geschwindigkeit · Zeit. Mache die Probe mit ${n1}: ${v1} · (${fmt(t)} + ${fmt(h)}) muss denselben Weg ergeben.`,
    `${n2}: ${v2} · ${fmt(t)} = ${fmt(d)} km.; Probe mit ${n1}: ${v1} · ${fmt(t + h)} = ${fmt(v1 * (t + h))} km. Die Wege sind gleich.`,
  ));
  if (level === 3) {
    const far = coin(rng);
    const D = far ? Math.round(d + randInt(rng, 2, 6)) : Math.max(1, Math.round(d - randInt(rng, 2, 6)));
    const catches = d < D;
    steps.push(st(
      `Das Ziel liegt ${fmt(D)} km vom Start entfernt. Wird ${n1} vor dem Ziel eingeholt?`,
      [{ t: "text", parts: [{ gap: "select", options: ["Ja, vor dem Ziel", "Nein, erst hinter dem Ziel"], answer: catches ? 0 : 1, mistakes: [{ option: catches ? 1 : 0, message: "Vergleiche den Ort des Einholens mit der Entfernung zum Ziel. Welche Zahl ist größer?" }] }] }],
      `Vergleiche den Ort, an dem ${n2} einholt, mit dem Ziel.`,
      `Der Ort des Einholens liegt bei ${fmt(d)} km. Liegt das Ziel davor oder dahinter?`,
      `Eingeholt wird bei ${fmt(d)} km. Das Ziel liegt bei ${fmt(D)} km.; ${catches ? `${fmt(d)} < ${fmt(D)}: ${n1} wird vor dem Ziel eingeholt.` : `${fmt(d)} > ${fmt(D)}: ${n1} erreicht das Ziel vorher.`}`,
    ));
  }
  {
    // nur Faktoren, bei denen neue Fahrzeit und neuer Vorsprung höchstens zwei Nachkommastellen haben
    const short = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
    const f = pick(rng, (level === 1 ? [2, 3, 0.5] : level === 2 ? [3, 1.5, 0.5] : [1.5, 0.5, 2]).filter((v) => short(h * v) && short(t * v)));
    const hNew = Math.round(h * f * 100) / 100;
    const rel = f > 1 ? 0 : 2;
    const guessNew = st(
      `Jetzt umgekehrt: ${n2} soll ${n1} ${f > 1 ? "erst" : "schon"} nach ${fmt(t * f)} statt nach ${stunden(t)} einholen. Was vermutest du über den Vorsprung von ${n1}?`,
      [{ t: "text", parts: ["Der Vorsprung muss ", selectMix(rng, ["größer als vorher sein", "genau so groß wie vorher sein", "kleiner als vorher sein"], rel === 0 ? 0 : 2, () => `Wenn ${n2} ${f > 1 ? "länger" : "kürzer"} fährt, bis ${n2} ${n1} einholt: Braucht ${n1} dafür mehr oder weniger Vorsprung? Überlege mit der Gleichung.`), "."] }],
      "Wovon hängt es ab, wann der Verfolger einholt? Was passiert, wenn der Vorsprung wächst?",
      "Probiere es mit einem sehr kleinen und einem sehr großen Vorsprung. Wann holt der Verfolger schneller auf?",
      `Je größer der Vorsprung, desto später holt ${n2} ein.; Soll die Fahrzeit ${f > 1 ? "länger" : "kürzer"} werden, muss der Vorsprung ${f > 1 ? "größer" : "kleiner"} sein.`,
    );
    guessNew.keyInstruction = `Jetzt umgekehrt: ${n2} soll ${n1} erst nach ${fmt(t * f)} statt nach ${fmt(t)} Stunden einholen. Was vermutest du über den Vorsprung von ${n1}?`;
    steps.push(guessNew);
    const checkNew = st(
      `Rechne nach: Wie viel Vorsprung braucht ${n1}, damit ${n2} ${n1} nach ${stunden(t * f)} einholt?`,
      [text(`${n1} braucht `, sgap(hNew, { width: 5, decimal: true, signed: false, unit: "h", mistakes: [mk(h, "Das ist der Vorsprung von eben. Stelle die Gleichung mit der neuen Fahrzeit auf.")] }), " Vorsprung.")],
      "Welche Gleichung gilt, wenn beide am Einholort gleich weit gefahren sind? Welche Größe ist jetzt unbekannt?",
      `Welche Zahl setzt du jetzt für t ein, und welche Größe löst du auf?`,
      `${v1}(${fmt(t * f)} + h) = ${v2} · ${fmt(t * f)}.; h = ${fmt(hNew)}. Der Vorsprung ändert sich im selben Verhältnis wie die Fahrzeit: ${fmt(f)}-mal so groß.`,
    );
    checkNew.keyInstruction = `Rechne nach: Wie viel Vorsprung braucht ${n1}, damit ${n2} ${n1} nach ${fmt(t * f)} Stunden einholt?`;
    steps.push(checkNew);
  }
  const intro = [text(`${n1} fährt mit dem Fahrrad mit ${v1} km/h los. ${n2} startet ${headText} später am selben Ort und fährt mit ${v2} km/h hinterher.`)];
  return { intro, steps };
}

export const k8Knobel1Blocks: BlockDef[] = [
  block("knobel-gl-bruchsumme", ALL, bruchsumme),
  block("knobel-gl-parameter", ALL, parameter),
  block("knobel-gl-saft", ALL, saft),
  block("knobel-gl-aufholjagd", ALL, aufholjagd),
];

// (Hilfsfunktionen, die nur manche Stufen nutzen)
void gcd; void shuffle; void ({} as Content); void ({} as Inline);
