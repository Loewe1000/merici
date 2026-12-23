// Klasse 11 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zum Untersuchen von Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Termfeld, Zahlenlücken (auch mit Bedingung accept/distinct),
// Tabelle mit Lücken, Auswahl und Mehrfachauswahl mit Rückmeldung je Option, Koordinatensystem als Anzeige.
//   knobel-k11-gehege    Gehege am Zaun: Zielfunktion, Seiten, größte Fläche, wie der Zaun verteilt ist
//   knobel-k11-parameter Parameter retten: waagerechte Tangente, danach Extrempunkt oder Sattelpunkt?
//   knobel-k11-aussagen  Doppelte Nullstelle und Extrempunkte: Aussagen prüfen, zweiter Extrempunkt
//   knobel-k11-wendestelle Aus Tabelle oder Graph von f′ die Wendestellen von f finden

import type { BlockDef, Content, Level, Mistake, Rng } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickMany, pickOne, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { at, derive, fromRoots, polyTex, type Poly } from "./util-k11-poly";
import { polyCoord, polyText, polyWin, tf } from "./util-k11-k3b";

/** Fehlerwerte ohne die richtige Lösung und ohne Dopplungen */
const keep = (answer: number, ms: Mistake[]): Mistake[] =>
  ms.filter((m, i, all) => Math.abs(m.value - answer) > 1e-9 && all.findIndex((o) => Math.abs(o.value - m.value) < 1e-9) === i);
const WORDS = ["null", "ein", "zwei", "drei", "vier", "fünf"];
const sg = (r: number) => (r < 0 ? `+${-r}` : `-${r}`);
const lead = (a: number) => (a === 1 ? "" : a === -1 ? "-" : String(a));

// ===========================================================================
// knobel-k11-gehege: Gehege am Zaun

interface Zaun { k: number; m: number; wall: boolean; L: number }

/** k Zaunstücke der Länge x, m Stücke der Länge y, Zaunlänge L = k·x + m·y. Alle Ergebnisse sind ganze Zahlen. */
function zaunVariante(level: Level, rng: Rng): Zaun {
  if (level === 1) return { k: 2, m: 1, wall: true, L: pick(rng, [24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 88, 100]) };
  if (level === 2) {
    const wall = rng() < 0.5;
    return { k: 3, m: wall ? 1 : 2, wall, L: pick(rng, [36, 48, 60, 72, 84, 96, 108, 120]) };
  }
  const wall = rng() < 0.5;
  return { k: 4, m: wall ? 1 : 2, wall, L: pick(rng, [48, 64, 80, 96, 112, 128, 144, 160]) };
}

function lageText(v: Zaun, mauer: string): string {
  const seiten = v.wall
    ? `$x$ ist die Länge der Seiten quer zur ${mauer}, $y$ die Länge der Seite parallel dazu.`
    : "$x$ ist die Länge der Seiten, zu denen die Trennzäune parallel stehen, $y$ die Länge der anderen Seiten.";
  let ort: string;
  if (v.wall) {
    const teil = v.k === 2 ? "Gezäunt werden die drei anderen Seiten."
      : v.k === 3 ? "Gezäunt werden die drei anderen Seiten und dazu ein Trennzaun, der das Gehege in zwei gleiche Teile teilt."
        : "Gezäunt werden die drei anderen Seiten und dazu zwei Trennzäune, die das Gehege in drei gleiche Teile teilen.";
    ort = `Ein rechteckiges Gehege liegt an einer ${mauer}. Dort braucht es keinen Zaun. ${teil}${v.k === 2 ? "" : ` ${v.k === 3 ? "Der Trennzaun steht" : "Die Trennzäune stehen"} quer zur ${mauer}.`}`;
  } else {
    ort = `Ein rechteckiges Gehege steht frei auf der Wiese. Gezäunt wird rundherum und dazu ${v.k === 3 ? "ein Trennzaun, der das Gehege in zwei gleiche Teile teilt" : "zwei Trennzäune, die das Gehege in drei gleiche Teile teilen"}.`;
  }
  return `${ort} ${seiten} Es sind genau ${v.L} m Zaun vorhanden, und die Fläche $A = x \\cdot y$ soll möglichst groß werden.`;
}

function gehege(level: Level, rng: Rng): Draft {
  const v = zaunVariante(level, rng);
  const { k, m, L } = v;
  const mauer = pick(rng, ["Mauer", "Hauswand", "Scheunenwand"]);
  const x0 = L / (2 * k), y0 = L / (2 * m), amax = x0 * y0, nullst = L / k;
  const lage = text(lageText(v, mauer));
  const aTex = m === 1 ? `A(x) = x \\cdot (${L} - ${k}x)` : `A(x) = \\frac{x \\cdot (${L} - ${k}x)}{${m}}`;

  // Schritt 1: Zielfunktion
  const answer = m === 1 ? `x*(${L}-${k}*x)` : `x*(${L}-${k}*x)/${m}`;
  const ms1: { term: string; message: string; row: number }[] = [
    { term: `x*(${L}-x)`, message: "Zähle die Zaunstücke: Wie oft kommt die Länge x im Zaun vor? Das gehört in die Nebenbedingung.", row: 0 },
    { term: `x*(${L}-${m}*x)`, message: "Zähle nach: Wie viele Stücke haben die Länge x und wie viele die Länge y? Vielleicht hast du beide vertauscht.", row: 0 },
    { term: `${L}-${k}*x`, message: "Das ist die Länge, die für die y-Stücke übrig bleibt, noch nicht die Fläche. Fehlt noch ein Faktor?", row: 2 },
  ];
  if (m !== 1) ms1.push({ term: `x*(${L}-${k}*x)`, message: "Die Seite y kommt mehrmals im Zaun vor. Dann ist die Länge eines y-Stücks nur ein Teil von dem, was nach den x-Stücken übrig bleibt.", row: 1 });
  const hrow = m === 1 ? `y = ${L} − ${k}x` : `y = (${L} − ${k}x) : ${m}`;
  const s1 = S(
    "Stelle die Zielfunktion A(x) auf.",
    [lage, text("A(x) = ", tf(answer, { fraction: true, mistakes: ms1 }))],
    "Zeichne das Gehege und zähle, wie viele Zaunstücke die Länge x und wie viele die Länge y haben. Alle Stücke zusammen ergeben die Zaunlänge.",
    "Stelle die Zaunlänge nach y um und setze y in A = x · y ein.",
    [
      wl("Zaunlänge", "Alle Zaunstücke zusammen sind so lang wie der ganze Zaun. Zähle dazu, wie oft x und wie oft y vorkommt.", undefined, [`${k}x + ${m === 1 ? "" : m}y = ${L}`]),
      wl("y durch x ausdrücken", `Löse die Gleichung nach y auf.${m === 1 ? "" : ` Weil y ${WORDS[m]}mal vorkommt, teilst du am Ende durch ${m}.`}`, undefined, [hrow]),
      wl("In die Fläche einsetzen", "Die Fläche ist x mal y. Setze den Term für y ein, dann hängt A nur noch von x ab.", undefined, [`A(x) = x · ${m === 1 ? `(${L} − ${k}x)` : `(${L} − ${k}x) : ${m}`}`]),
    ],
  );

  // Schritt 2: Seiten
  const gx = num(x0, {
    width: 3, decimal: false, signed: false, unit: "m",
    mistakes: keep(x0, [
      mr(nullst, "Bei dieser Länge ist der ganze Zaun in x-Richtung verbaut. Wie groß wird dann die Fläche?", 1),
      mr(L / (k + m), "Das hieße, alle Zaunstücke wären gleich lang. Ob das die größte Fläche gibt, zeigt erst A′(x) = 0.", 1),
      mr(y0, "Das ist die Länge von y, nicht von x.", 2),
    ]),
  });
  const gy = num(y0, {
    width: 3, decimal: false, signed: false, unit: "m",
    mistakes: keep(y0, [
      mr(x0, "Das ist die Länge von x. Setze x in die Zaunlänge ein und löse nach y auf.", 2),
      ...(m === 2 ? [mr(L - k * x0, "Die Stücke der Länge y kommen mehrmals vor. Teile den Rest des Zauns entsprechend auf.", 2)] : []),
    ]),
  });
  const ableitung = m === 1 ? `A′(x) = ${L} − ${2 * k}x` : `A′(x) = (${L} − ${2 * k}x) : ${m}`;
  const s2 = S(
    "Wie lang sind x und y, wenn die Fläche am größten ist?",
    [text(`Die Zielfunktion lautet $${aTex}$.`), line("x = ", gx), line("y = ", gy)],
    "Die größte Fläche liegt dort, wo die Ableitung A′ gleich 0 ist. Bilde A′ und löse A′(x) = 0.",
    "Du bekommst x aus A′(x) = 0. Danach folgt y aus der Zaunlänge.",
    [
      wl("Ableitung bilden", "Multipliziere A(x) aus und leite Summand für Summand ab: Aus x² wird 2x, aus x wird 1.", undefined, [`A(x) = (${L}x − ${k}x²)${m === 1 ? "" : ` : ${m}`}`, ableitung]),
      wl("A′ gleich 0 setzen", `Setze A′(x) = 0 und löse nach x auf. Alternativ: A ist eine nach unten geöffnete Parabel mit den Nullstellen 0 und ${fmt(nullst)}. Ihr höchster Punkt liegt in der Mitte dazwischen.`, undefined, [`${L} − ${2 * k}x = 0`, `x = ${fmt(x0)}`]),
      wl("y berechnen", "Setze x in die Zaunlänge ein und löse nach y auf.", undefined, [`${k} · ${fmt(x0)} + ${m === 1 ? "" : `${m} · `}y = ${L}`, `y = ${fmt(y0)}`]),
    ],
  );

  // Schritt 3: Fläche
  const gA = num(amax, {
    width: 5, decimal: false, signed: false, unit: "m²",
    mistakes: keep(amax, [
      mr(x0 * x0, "Das ist x mal x. Die Fläche ist x mal y.", 0),
      mr(y0 * y0, "Das ist y mal y. Die Fläche ist x mal y.", 0),
      mr(x0 + y0, "Das ist eine Summe von Längen. Eine Fläche entsteht aus einem Produkt.", 0),
    ]),
  });
  const s3 = S(
    "Wie groß ist die größte Fläche?",
    [text(`Das Gehege hat die Seiten x = ${fmt(x0)} m und y = ${fmt(y0)} m.`), line("A = ", gA)],
    "Die Fläche eines Rechtecks bekommst du aus den beiden Seiten. Die Einheit ist m².",
    "Nimm die beiden Längen aus der Aufgabe. Verknüpfe sie so, wie es A = x · y sagt.",
    [wl("Fläche berechnen", "Multipliziere die beiden Seiten. Aus m mal m wird m².", undefined, [`A = ${fmt(x0)} m · ${fmt(y0)} m = ${fmt(amax)} m²`])],
  );

  // Schritt 4: Verteilung des Zauns
  const right = "In x-Richtung und in y-Richtung steht zusammen gleich viel Zaun, jeweils die Hälfte.";
  const s4 = S(
    "Was fällt dir bei der besten Zaunverteilung auf?",
    [text("Vergleiche, wie viel Zaun insgesamt in x-Richtung und wie viel insgesamt in y-Richtung steht."),
      pickOne(rng, right, [
        ["Jedes einzelne Zaunstück ist gleich lang, das Gehege ist also ein Quadrat und sonst nichts.", "Vergleiche x und y aus deiner Rechnung. Sind sie gleich lang?"],
        ["Die Fläche wird größer, je mehr Zaun in x-Richtung verbaut wird, bis der Zaun fast aufgebraucht ist.", "Wird der ganze Zaun in x-Richtung verbaut, bleibt für y nichts mehr übrig. Dann ist die Fläche 0."],
        ["Der größere Teil des Zauns steht immer in der Richtung, in der das Gehege länger ist.", "Rechne beide Zaunlängen aus: alle x-Stücke zusammen und alle y-Stücke zusammen. Welche ist größer?"],
      ], 0, 4)],
    "Rechne aus, wie lang alle x-Stücke zusammen sind und wie lang alle y-Stücke zusammen sind.",
    "Vergleiche die beiden Summen. Was fällt dir auf?",
    [wl("Beide Richtungen vergleichen", "Alle x-Stücke zusammen und alle y-Stücke zusammen sind gleich lang, jede Gruppe ist genau die Hälfte des Zauns. Das gilt bei jeder Form dieser Aufgabe.", undefined, [`${k} · ${fmt(x0)} m = ${fmt(k * x0)} m`, `${m} · ${fmt(y0)} m = ${fmt(m * y0)} m`])],
  );

  // Schritt 5: die Entdeckung anwenden, ohne Ableitung
  const L2 = retry(() => { const v = pick(rng, [24, 48, 72, 96, 120, 144]); return v === L ? null : v; });
  const x2 = L2 / (2 * k), y2 = L2 / (2 * m);
  const s5Text = S(
    "Nutze deine Entdeckung für ein anderes Gehege.",
    [text(`Dasselbe Gehege soll mit ${L2} m Zaun gebaut werden. Rechne nicht mit A(x), sondern nutze, wie der Zaun beim besten Gehege verteilt ist.`), line("x = ", num(x2, { width: 3, decimal: false, signed: false, unit: "m", mistakes: keep(x2, [mr(L2 / k, "So steht der ganze Zaun in x-Richtung. Dann bleibt für y nichts mehr übrig.", 0), mr(y2, "Das ist die Länge von y, nicht von x.", 1)]) }), " und y = ", num(y2, { width: 3, decimal: false, signed: false, unit: "m", mistakes: keep(y2, [mr(x2, "Das ist die Länge von x. Wie viel Zaun steht insgesamt in y-Richtung?", 1)]) }))],
    "Die Hälfte des Zauns steht in x-Richtung. Auf wie viele Stücke verteilt sie sich?",
    "Mach dasselbe mit der anderen Hälfte für y. Prüfe am Ende, ob alle Stücke zusammen die Zaunlänge ergeben.",
    [
      wl("x bestimmen", `Die Hälfte des Zauns, also ${fmt(L2 / 2)} m, verteilt sich auf ${k} Stücke der Länge x.`, undefined, [`x = ${fmt(L2 / 2)} m : ${k} = ${fmt(x2)} m`]),
      wl("y bestimmen", `Die andere Hälfte, ${fmt(L2 / 2)} m, verteilt sich auf ${m === 1 ? "ein Stück" : `${m} Stücke`} der Länge y.`, undefined, [`y = ${fmt(L2 / 2)} m : ${m} = ${fmt(y2)} m`]),
    ],
  );
  const s5 = { ...s5Text, keyInstruction: "Nutze deine Entdeckung für ein größeres Gehege." };
  return { steps: [s1, s2, s3, s4, s5] };
}

// ===========================================================================
// knobel-k11-parameter: Parameter retten

const par = (b: number) => (b < 0 ? `(${fmt(b)})` : fmt(b));

function parameter(level: Level, rng: Rng): Draft {
  // f(x) = c·x³ + b·x² + a·x; Stufe 1: b = 0, c = ±1 oder 2; Stufe 2: c = 1, b gegeben; Stufe 3: c = 1, a und b gesucht, Punkt gegeben
  let c = 1, b = 0, a = 0, x0 = 0, y0 = 0, trap = false;
  const pool = (not: number[]) => retry(() => { const v = randInt(rng, -3, 3); return v === 0 || not.includes(v) ? null : v; });
  if (level === 1) {
    c = pick(rng, [1, 1, 2, -1]);
    if (rng() < 0.25) { x0 = 0; a = 0; trap = true; } else {
      x0 = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
      a = -3 * c * x0 * x0;
    }
  } else {
    const wantTrap = rng() < 1 / 3;
    const res = retry(() => {
      trap = wantTrap;
      const xx = pool([]);
      const bb = trap ? -3 * xx : (level === 2 ? pick(rng, [-9, -6, -4, -3, -2, 2, 3, 4, 6, 9]) : pick(rng, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]));
      const d = bb + 3 * xx;
      if (!trap && (d === 0 || Math.abs(d) < 2)) return null;
      const aa = -3 * xx * xx - 2 * bb * xx;
      const yy = at([0, aa, bb, 1], xx);
      if (aa === 0 || Math.abs(aa) > 45 || (level === 3 && (yy === 0 || Math.abs(yy) > 45))) return null;
      return { xx, bb, aa, yy, trap };
    });
    x0 = res.xx; b = res.bb; a = res.aa; y0 = res.yy; trap = res.trap;
  }
  const f: Poly = [0, a, b, c];
  const f1 = derive(f);
  const f2 = derive(f, 2);
  const d1 = (x: number) => at(f1, x);
  const art: "Hochpunkt" | "Tiefpunkt" | "Sattelpunkt" = trap ? "Sattelpunkt" : at(f2, x0) > 0 ? "Tiefpunkt" : "Hochpunkt";
  const cTex = c === 1 ? "" : c === -1 ? "-" : String(c);
  const bTex = b === 0 ? "" : `${b < 0 ? "-" : "+"} ${Math.abs(b)}x^{2}`;
  const fTex = level === 1 ? `${cTex}x^{3} + a x` : level === 2 ? `x^{3} ${bTex} + a x` : "x^{3} + b x^{2} + a x";
  const pt = `P(${fmt(x0)} | ${fmt(y0)})`;

  // Schritt 1: Parameter bestimmen
  let s1;
  if (level < 3) {
    const f1Txt = level === 1 ? `f′(x) = ${fmt(3 * c)}x² + a` : `f′(x) = 3x² ${b < 0 ? "−" : "+"} ${Math.abs(2 * b)}x + a`;
    const einsetzen = level === 1 ? `${fmt(3 * c)} · ${par(x0)}² + a = 0` : `3 · ${par(x0)}² ${b < 0 ? "−" : "+"} ${Math.abs(2 * b)} · ${par(x0)} + a = 0`;
    const ms = level === 1
      ? keep(a, [
        mr(-3 * c * x0, "Beim Einsetzen von x gehört das Quadrat dazu: In f′ steht x².", 1),
        mr(-c * x0 * x0, "Beim Ableiten von x³ entsteht der Faktor 3. Achte darauf, dass er in f′ vorkommt.", 0),
        mr(3 * c * x0 * x0, "Stelle die Gleichung f′(x) = 0 nach a um. Beim Umstellen wechselt das Vorzeichen.", 2),
      ])
      : keep(a, [
        mr(-3 * x0 * x0, `Der Summand ${fmt(b)}x² von f liefert in f′ den Summand ${fmt(2 * b)}x. Er fällt bei der Rechnung nicht weg.`, 0),
        mr(3 * x0 * x0 + 2 * b * x0, "Stelle die Gleichung nach a um. Dabei wechselt das Vorzeichen.", 2),
        mr(-3 * x0 * x0 + 2 * b * x0, `Prüfe das Vorzeichen des Summanden ${fmt(2 * b)}x, wenn du den Wert für x einsetzt.`, 1),
      ]);
    s1 = S(
      `Bestimme a so, dass der Graph von f bei x = ${fmt(x0)} eine waagerechte Tangente hat.`,
      [text(`Mia behauptet: Der Graph von $f(x) = ${fTex}$ hat bei $x = ${fmt(x0)}$ einen Extrempunkt, wenn man a richtig wählt. Zuerst bestimmst du a.`), line("a = ", num(a, { width: 4, mistakes: ms }))],
      "Eine waagerechte Tangente heißt: Die Steigung ist dort 0. Welche Ableitung beschreibt die Steigung?",
      "Bilde f′ und setze die Stelle ein. Dann bleibt eine Gleichung nur mit a.",
      [
        wl("Steigung als Ableitung", "Die Steigung des Graphen steht in f′. Bilde f′ und lass a stehen.", undefined, [f1Txt]),
        wl("Stelle einsetzen", "Eine waagerechte Tangente bedeutet Steigung 0. Setze x in f′ ein und das Ergebnis gleich 0.", undefined, [einsetzen]),
        wl("Nach a auflösen", "Stelle die Gleichung nach a um. Eine Zahl auf die andere Seite zu bringen ändert ihr Vorzeichen.", undefined, [`a = ${fmt(a)}`]),
      ],
    );
  } else {
    const ms = [
      ...keep(a, [mr(-3 * x0 * x0, "Der Summand mit b gehört in f′(x) auch hinein. Er fällt nicht weg, weil b noch unbekannt ist.", 0)]),
    ];
    const gapA = num(a, { width: 4, mistakes: ms });
    const gapB = num(b, {
      width: 4,
      mistakes: keep(b, [
        mr((y0 - x0 * x0 * x0) / (x0 * x0), "Dann hast du a = 0 gesetzt. Aber a ist auch unbekannt und kommt in beiden Gleichungen vor.", 1),
        mr(-b, "Setze deine Ergebnisse in f(x) und in f′(x) ein. Stimmt jeweils die Probe?", 2),
      ]),
    });
    s1 = S(
      `Bestimme a und b so, dass der Graph von f in ${pt} eine waagerechte Tangente hat.`,
      [text(`Mia behauptet: Der Graph von $f(x) = ${fTex}$ hat im Punkt $P(${fmt(x0)} \\mid ${fmt(y0)})$ einen Extrempunkt, wenn man a und b richtig wählt. Zuerst bestimmst du beide Zahlen.`), line("a = ", gapA), line("b = ", gapB)],
      "Zwei Zahlen brauchen zwei Bedingungen: Die Tangente ist waagerecht, und P liegt auf dem Graphen.",
      "Setze zuerst x aus P in f′(x) = 0 ein und löse die Gleichung nach a auf.",
      [
        wl("Waagerechte Tangente", "Die Steigung bei x ist 0. Bilde f′, setze die Stelle ein und löse nach a auf, dabei bleibt b stehen.", undefined, [`f′(x) = 3x² + 2bx + a`, `3 · ${par(x0)}² + 2b · ${par(x0)} + a = 0`, `a = ${fmt(-3 * x0 * x0)} ${x0 > 0 ? "−" : "+"} ${Math.abs(2 * x0)}b`]),
        wl("Punkt auf dem Graphen", "Der Punkt P liegt auf dem Graphen, also gilt f(x) = y. Setze x, y und den Ausdruck für a ein und fasse zusammen. Dann bleibt nur b übrig.", undefined, [`${par(x0)}³ + b · ${par(x0)}² + (${fmt(-3 * x0 * x0)} ${x0 > 0 ? "−" : "+"} ${Math.abs(2 * x0)}b) · ${par(x0)} = ${fmt(y0)}`, `${fmt(-2 * x0 ** 3)} − ${x0 * x0}b = ${fmt(y0)}`, `b = ${fmt(b)}`]),
        wl("Probe", "Setze beide Zahlen in f und f′ ein. Beide Bedingungen müssen stimmen.", undefined, [`a = ${fmt(a)}`, `f′(${fmt(x0)}) = 0, f(${fmt(x0)}) = ${fmt(y0)}`]),
      ],
    );
  }

  // Schritt 2: Tabelle mit f′ links, an und rechts der Stelle
  const xs = [x0 - 1, x0, x0 + 1];
  const gaps = xs.map((x) => num(d1(x), { width: 4, mistakes: keep(d1(x), [mr(at(f, x), "Das ist der Funktionswert f(x). Gesucht ist die Steigung f′(x).", 0)]) }));
  const s2 = S(
    "Setze die Stelle in f′ ein, mit dem Wert von a" + (level === 3 ? " und b" : "") + ". Fülle die Tabelle aus.",
    [text(`Mit deinen Werten ist $f′(x) = ${polyTex(f1)}$.`), tab(["x", "f′(x)"], xs.map((x, i) => [[fmt(x)], [gaps[i]]]))],
    "Setze jede Zahl für x in die Ableitung ein.",
    "Achte bei negativen Zahlen auf Klammern. Rechne Potenzen zuerst.",
    [wl("Werte berechnen", "Setze jede Stelle in f′ ein. Der Wert in der Mitte muss 0 sein, das ist deine Probe für a.", undefined, xs.map((x) => `f′(${fmt(x)}) = ${fmt(d1(x))}`))],
  );

  // Schritt 3: Art
  const v1 = d1(x0 - 1), v3 = d1(x0 + 1);
  const why = (opt: string) => {
    if (opt === art) return "";
    if (art === "Sattelpunkt") return "Eine waagerechte Tangente reicht noch nicht. Schau in deine Tabelle: Haben die Werte links und rechts von der Stelle verschiedene Vorzeichen?";
    if (opt === "Sattelpunkt") return "In deiner Tabelle haben die Werte von f′ links und rechts von der Stelle verschiedene Vorzeichen. Was bedeutet das für den Graphen?";
    return "Bei einem Hochpunkt geht f′ von plus nach minus, bei einem Tiefpunkt von minus nach plus. Vergleiche mit deiner Tabelle.";
  };
  const wrongs = (["Hochpunkt", "Tiefpunkt", "Sattelpunkt"] as const).filter((o) => o !== art).map((o): [string, string] => [o, why(o)]);
  const mia = trap ? "Mia hat hier also nicht recht." : "Mia hat also recht.";
  const s3 = S(
    `Was liegt bei x = ${fmt(x0)} vor?`,
    [text(`Der Graph hat bei $x = ${fmt(x0)}$ eine waagerechte Tangente. Entscheide mit deiner Tabelle, welche Art von Punkt dort liegt.`), pickOne(rng, art, wrongs, 0, 3)],
    "Ein Extrempunkt braucht einen Richtungswechsel des Graphen. Woran siehst du ihn in der Tabelle?",
    "Vergleiche die Vorzeichen von f′ links und rechts der Stelle.",
    [wl("Vorzeichen vergleichen", art === "Sattelpunkt"
      ? `Links hat f′ den Wert ${fmt(v1)}, rechts ${fmt(v3)}. Das Vorzeichen bleibt gleich, der Graph steigt oder fällt auf beiden Seiten weiter. Es gibt eine waagerechte Tangente, aber keinen Extrempunkt (Sattelpunkt). ${mia}`
      : `Links hat f′ den Wert ${fmt(v1)}, rechts ${fmt(v3)}. Das Vorzeichen wechselt von ${v1 > 0 ? "plus nach minus" : "minus nach plus"}. Der Graph kehrt um: ${art}. ${mia}`)],
  );

  if (level === 1) return { steps: [s1, s2, s3] };

  // Schritt 4: Begründung
  const x0t = fmt(x0);
  const oA = `f′ ist bei x = ${x0t} gleich 0, und f′ wechselt dort sein Vorzeichen, der Graph kehrt um.`;
  const oB = `f′ ist bei x = ${x0t} gleich 0, aber f′ behält dort sein Vorzeichen, der Graph kehrt nicht um.`;
  const oC = `Die Tangente bei x = ${x0t} ist waagerecht, also liegt dort immer ein Extrempunkt.`;
  const oD = `Das Vorzeichen von f wechselt bei x = ${x0t}, also liegt dort ein Extrempunkt.`;
  const correct = trap ? oB : oA;
  const wrongTable: [string, string][] = [
    [oA, "Schau in deine Tabelle: Haben die Werte von f′ links und rechts von der Stelle verschiedene Vorzeichen?"],
    [oB, "Schau in deine Tabelle: Die Werte von f′ links und rechts haben verschiedene Vorzeichen. Das widerspricht dieser Aussage."],
    [oC, "Das Wort „immer“ stimmt nicht: Eine waagerechte Tangente kommt auch ohne Extrempunkt vor. Gefragt ist die Begründung, die zu deiner Tabelle passt."],
    [oD, "Es kommt auf das Vorzeichen von f′ an, nicht auf das von f. f′ zeigt, ob der Graph steigt oder fällt."],
  ];
  const s4Text = S(
    "Welche Begründung passt zu diesem Ergebnis?",
    [{ ...text(`Bei $x = ${x0t}$ liegt ein ${art}.`), keyAs: [text(`Deine Antwort war: ${art}.`)] }, pickOne(rng, correct, wrongTable.filter(([o]) => o !== correct), 0, 4)],
    "Die Begründung muss zu den Werten in deiner Tabelle passen.",
    "Prüfe jede Aussage an den Werten von f′.",
    [wl("Passende Begründung", trap
      ? "An der Stelle ist die Steigung 0, links und rechts aber hat f′ dasselbe Vorzeichen. Deshalb kehrt der Graph nicht um, und es gibt keinen Extrempunkt."
      : "An der Stelle ist die Steigung 0, und links und rechts hat f′ verschiedene Vorzeichen. Deshalb kehrt der Graph dort um.")],
  );
  const s4 = { ...s4Text, keyInstruction: "Welche Begründung passt zu deiner Antwort?" };
  return { steps: [s1, s2, s3, s4] };
}

// ===========================================================================
// knobel-k11-aussagen: doppelte Nullstelle und Extrempunkte

/** Aussage mit Familie (nur eine Aussage je Familie wird gezeigt), Wahrheitswert und Begründung (erklärt, wie es wirklich ist) */
interface Stmt { fam: string; text: string; truth: boolean; msg: string }

function aussagen(level: Level, rng: Rng): Draft {
  // f(x) = a·(x − r)^m·(x − s); m = 2 doppelte, m = 3 dreifache Nullstelle bei r (Stufe 1 nur doppelte, Stufe 2 meist doppelte, Stufe 3 meist dreifache)
  const m = level === 3 ? (rng() < 2 / 3 ? 3 : 2) : level === 2 ? (rng() < 2 / 3 ? 2 : 3) : 2;
  const res = retry(() => {
    const a = level === 1 ? pick(rng, [1, -1]) : pick(rng, [1, -1, 2]);
    const r = level === 1 ? 0 : randInt(rng, -3, 3);
    const s = level === 1 ? pick(rng, [-6, -3, 3, 6]) : r + pick(rng, m === 2 ? [-6, -3, 3, 6] : [-4, 4]);
    if (Math.abs(s) > 7) return null;
    const f = fromRoots([...Array(m).fill(r), s], a);
    const xe = (r + m * s) / (m + 1);
    if (Math.abs(at(f, xe)) > 70) return null;
    return { a, r, s, f, xe };
  });
  const { a, r, s, f, xe } = res;
  const d = derive(f);
  const sgn = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : -1);
  const touches = (x: number) => Math.abs(at(f, x)) < 1e-9 && sgn(at(f, x - 0.1)) * sgn(at(f, x + 0.1)) > 0;
  const crosses = (x: number) => Math.abs(at(f, x)) < 1e-9 && sgn(at(f, x - 0.1)) * sgn(at(f, x + 0.1)) < 0;
  const flat = (x: number) => Math.abs(at(d, x)) < 1e-9;
  const isExtr = (x: number) => flat(x) && sgn(at(d, x - 0.1)) * sgn(at(d, x + 0.1)) < 0;
  const isLow = (x: number) => isExtr(x) && at(d, x - 0.1) < 0;
  const nExtr = [r, xe].filter(isExtr).length;
  const mitte = (r + s) / 2;
  const X = (v: number) => `$x = ${fmt(v)}$`;
  const mehrfach = m === 2 ? "zweimal" : "dreimal";

  const cands: Stmt[] = [];
  // Familie Achse: berührt oder schneidet, an der mehrfachen oder der einfachen Nullstelle
  for (const v of [r, s]) {
    for (const kind of ["berührt", "schneidet"]) {
      const msg = v === r
        ? (m === 2 ? `Bei ${X(r)} steht der Faktor ${mehrfach}, das ist eine doppelte Nullstelle. Dort berührt der Graph die Achse nur und geht nicht hindurch.` : `Bei ${X(r)} steht der Faktor ${mehrfach}. Bei einer ungeraden Anzahl geht der Graph durch die Achse hindurch, mit waagerechter Tangente.`)
        : `Bei ${X(s)} steht der Faktor nur einmal. Dort geht der Graph schräg durch die Achse hindurch.`;
      cands.push({ fam: "Achse", text: `Der Graph ${kind} die x-Achse bei ${X(v)}.`, truth: kind === "berührt" ? touches(v) : crosses(v), msg });
    }
  }
  // Familie Extrempunkt
  for (const v of [r, s, mitte]) {
    const msg = v === r
      ? (m === 2 ? "An der doppelten Nullstelle berührt der Graph die Achse und kehrt um. Das ist ein Extrempunkt." : "Die Tangente ist dort waagerecht, aber f wechselt das Vorzeichen. Der Graph kehrt nicht um, es ist kein Extrempunkt.")
      : v === s ? "An einer einfachen Nullstelle geht der Graph durch die Achse hindurch. Er kehrt dort nicht um."
        : "Die Mitte der Nullstellen ist keine besondere Stelle. Es zählt, ob f′ dort 0 ist und das Vorzeichen wechselt. Das passiert hier nicht.";
    cands.push({ fam: "Extrem", text: `Bei ${X(v)} liegt ein Extrempunkt.`, truth: isExtr(v), msg });
  }
  // Familie waagerechte Tangente
  for (const v of [r, s, mitte]) {
    const msg = v === r ? "Eine mehrfache Nullstelle von f ist auch eine Nullstelle von f′. Die Tangente ist dort waagerecht."
      : v === s ? "An einer einfachen Nullstelle ist f′ nicht 0. Die Tangente ist dort schräg."
        : "Setzt du die Mitte der Nullstellen in f′ ein, kommt nicht 0 heraus. Die Tangente ist dort schräg.";
    cands.push({ fam: "Tangente", text: `Der Graph hat bei ${X(v)} eine waagerechte Tangente.`, truth: flat(v), msg });
  }
  // Familie Anzahl
  for (const k of [1, 2, 3]) {
    cands.push({
      fam: "Anzahl", text: `Der Graph hat genau ${k === 1 ? "einen" : WORDS[k]} Extrempunkt${k > 1 ? "e" : ""}.`, truth: nExtr === k,
      msg: m === 2 ? "Neben dem Berührpunkt kehrt der Graph zwischen den beiden Nullstellen noch einmal um. Es gibt zwei Extrempunkte."
        : "Nur an einer Stelle wechselt f′ das Vorzeichen. Die dreifache Nullstelle gibt nur eine waagerechte Tangente. Es gibt einen Extrempunkt.",
    });
  }
  // Familie Art des Extrempunkts
  for (const tief of [true, false]) {
    const v = m === 2 ? r : xe;
    const istTief = isLow(v);
    cands.push({
      fam: "Art", text: m === 2 ? `Bei ${X(r)} liegt ein ${tief ? "Tiefpunkt" : "Hochpunkt"}.` : `Der Graph hat einen ${tief ? "Tiefpunkt" : "Hochpunkt"}.`, truth: tief === istTief,
      msg: m === 2
        ? `Der Graph liegt in der Nähe von ${X(r)} ${istTief ? "oberhalb" : "unterhalb"} der x-Achse und berührt sie nur. Es ist also ein ${istTief ? "Tiefpunkt" : "Hochpunkt"}.`
        : `Die Enden des Graphen zeigen ${a > 0 ? "beide nach oben" : "beide nach unten"}. Der einzige Extrempunkt ist deshalb ein ${a > 0 ? "Tiefpunkt" : "Hochpunkt"}.`,
    });
  }
  // Familie Sattelpunkt
  for (const v of [r, s]) {
    cands.push({
      fam: "Sattel", text: `Bei ${X(v)} liegt ein Sattelpunkt.`, truth: flat(v) && !isExtr(v),
      msg: v === s ? "An einer einfachen Nullstelle ist die Tangente schräg, also gibt es keinen Sattelpunkt."
        : m === 3 ? "Die Tangente ist waagerecht, und der Graph geht auf beiden Seiten in dieselbe Richtung weiter. Das ist ein Sattelpunkt."
          : "Dort kehrt der Graph um. Es ist ein Extrempunkt und kein Sattelpunkt.",
    });
  }
  // Stufe 1 hat nur doppelte Nullstellen: „Anzahl“ und „Sattelpunkt“ wären dort immer gleich, sie entfallen
  const fams = [...new Set(cands.map((c) => c.fam))].filter((fam) => level !== 1 || (fam !== "Anzahl" && fam !== "Sattel"));
  const n = Math.min(5, fams.length);
  const shown = retry(() => {
    const chosen = shuffle(rng, fams).slice(0, n).map((fam) => pick(rng, cands.filter((c) => c.fam === fam)));
    const nT = chosen.filter((c) => c.truth).length;
    return nT === Math.floor(n / 2) || nT === Math.ceil(n / 2) ? shuffle(rng, chosen) : null;
  });
  const byText = new Map(shown.map((p) => [p.text, p]));
  const sel = pickMany(rng, shown.filter((p) => p.truth).map((p) => p.text), shown.filter((p) => !p.truth).map((p) => p.text), (o) => byText.get(o)!.msg, 0);
  if (sel.t === "choice") sel.mistakes = sel.mistakes?.map((mm) => ({ ...mm, row: mm.option }));
  const options = sel.t === "choice" ? sel.options : shown.map((p) => p.text);
  const fTex = `f(x) = ${lead(a)}${r === 0 ? (m === 2 ? "x^{2}" : "x^{3}") : `(x${sg(r)})^{${m}}`}${s === 0 ? "x" : `(x${sg(s)})`}`;
  const factors = (v: number) => (v === 0 ? "x" : `(x ${v < 0 ? "+" : "−"} ${Math.abs(v)})`);
  const s1 = S(
    "Welche Aussagen über den Graphen stimmen?",
    [text(`Gegeben ist $${fTex}$.`), text("Wähle alle Aussagen, die stimmen. Es können mehrere sein."), sel],
    "Lies an den Faktoren ab, wie oft jede Nullstelle vorkommt. Gerade und ungerade Anzahl verhalten sich verschieden.",
    "Skizziere den groben Verlauf. Prüfe damit jede Aussage einzeln.",
    options.map((o, i) => {
      const p = byText.get(o)!;
      return wl(`Aussage ${i + 1}`, `${p.truth ? "Das stimmt." : "Das stimmt nicht."} ${p.msg}`, undefined, [o]);
    }),
  );

  // Schritt 2: der Extrempunkt zwischen den Nullstellen
  const xeMs = keep(xe, [
    mr(s, "Das ist die einfache Nullstelle. Dort geht der Graph durch die Achse, die Steigung ist dort nicht 0.", 2),
    m === 2 ? mr(r, "Das ist der erste Extrempunkt, gesucht ist der andere.", 2) : mr(r, "Dort ist die Tangente waagerecht, aber der Graph kehrt nicht um. Gesucht ist die andere Stelle.", 2),
    mr(mitte, "Die Mitte der beiden Nullstellen gilt nur bei einer Parabel. Setze sie in f′ ein, es kommt nicht 0 heraus.", 2),
  ]);
  const dText = `f′(x) = ${polyText(d)}`;
  const xeFactor = m === 2
    ? `f′(x) = ${fmt(3 * a)} · ${factors(r)} · (x ${(r + 2 * s) / 3 < 0 ? "+" : "−"} ${Math.abs((r + 2 * s) / 3)})`
    : `f′(x) = ${fmt(4 * a)} · ${factors(r)}² · (x ${xe < 0 ? "+" : "−"} ${Math.abs(xe)})`;
  const s2 = S(
    m === 2 ? "Wo liegt der zweite Extrempunkt?" : "Wo liegt der Extrempunkt?",
    [text(m === 2 ? `Eine Extremstelle ist ${X(r)}. Gib die andere Stelle an, an der der Graph einen Extrempunkt hat.` : `Der Graph hat bei ${X(r)} eine waagerechte Tangente. Gib die Stelle an, an der er einen Extrempunkt hat.`), line("x = ", num(xe, { width: 4, decimal: false, mistakes: xeMs }))],
    "Extrempunkte haben waagerechte Tangenten. Bilde f′ und suche ihre Nullstellen.",
    m === 2 ? "f′ hat Grad 2, eine Nullstelle kennst du schon. Spalte ihren Faktor ab." : "f′ hat Grad 3, die bekannte Stelle steckt als doppelter Faktor darin. Spalte ihn ab.",
    [
      wl("Ableitung bilden", "Eine waagerechte Tangente heißt f′(x) = 0. Leite f ab, am besten multiplizierst du f zuerst aus.", undefined, [dText]),
      wl("Faktor abspalten", `Die Stelle ${fmt(r)} ist schon bekannt: Aus ihr ergibt sich ein Faktor von f′. Der Rest hat die zweite Nullstelle.`, undefined, [xeFactor]),
      wl("Zweite Stelle", "Setze den übrigen Faktor gleich 0 und löse. Das ist die gesuchte Stelle.", undefined, [`x = ${fmt(xe)}`]),
    ],
  );
  if (level === 1) return { steps: [s1, s2] };

  // Schritt 3: y-Wert
  const ye = at(f, xe);
  const s3 = S(
    m === 2 ? "Wie lautet der y-Wert des zweiten Extrempunkts?" : "Wie lautet der y-Wert des Extrempunkts?",
    [text(`${m === 2 ? "Der zweite Extrempunkt" : "Der Extrempunkt"} liegt bei $x = ${fmt(xe)}$.`), line("y = ", num(ye, { width: 4, decimal: false, mistakes: keep(ye, [mr(0, "Der Wert 0 gehört zu den Nullstellen. Der Extrempunkt liegt nicht auf der x-Achse.", 0), ...(a !== 1 ? [mr(ye / a, "Dabei fehlt der Faktor vor den Klammern. Er gehört zu f und verändert den Funktionswert.", 0)] : [])]) }))],
    "Der y-Wert ist der Funktionswert an der Extremstelle. Setze sie in f ein, nicht in f′.",
    "Rechne mit der Produktform von f. Setze die Stelle in jede Klammer ein.",
    [wl("Funktionswert", "Setze die Stelle in die Produktform von f ein. Rechne jede Klammer einzeln aus.", undefined, [`f(${fmt(xe)}) = ${fmt(ye)}`])],
  );
  return { steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-k11-wendestelle: Wendestelle als Stelle der größten oder kleinsten Steigung

/** Tabelle mit den Werten von f′ */
const werteTabelle = (p: Poly, xs: number[]): Content =>
  tab(["x", ...xs.map((x) => fmt(x))], [[["f′(x)"], ...xs.map((x) => [fmt(at(p, x))])]] as never);

function wendestelle(level: Level, rng: Rng): Draft {
  if (level === 1) return wendeParabel(rng);
  return wendeKubisch(rng, level === 2);
}

function wendeParabel(rng: Rng): Draft {
  // f′ ist eine Parabel c(x − w)² + e: ihr Scheitel liegt an der Wendestelle w von f
  const c = pick(rng, [1, -1, 2, -2]);
  const w = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const e = retry(() => { const v = randInt(rng, -4, 4); return v === 0 ? null : v; });
  const fp: Poly = [c * w * w + e, -2 * c * w, c];
  const xs = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const hochK = c < 0; // f′ hat bei w ein Maximum: größte Steigung
  const s1 = S(
    "Wo hat f eine Wendestelle?",
    [text("Die Tabelle zeigt nicht f, sondern die Werte der Ableitung f′. Der Graph von f hat genau eine Wendestelle."), werteTabelle(fp, xs), line("Die Wendestelle von $f$ liegt bei $x$ = ", num(w, {
      width: 3, decimal: false,
      mistakes: keep(w, [
        mr(e, "Das ist ein Wert aus der Tabelle, also eine Steigung. Gesucht ist eine Stelle x.", 0),
        mr(-w, "Lies die Stelle noch einmal in der oberen Zeile ab. Ist sie positiv oder negativ?", 0),
      ]),
    }))],
    "Eine Wendestelle ist dort, wo die Steigung von f am größten oder am kleinsten ist. Die Steigung steht in der Tabelle.",
    "Suche in der Zeile f′(x) den Wert, der größer oder kleiner ist als seine beiden Nachbarn.",
    [wl("Extremwert von f′", "f′ ist die Steigung von f. An der Wendestelle ist sie so groß oder so klein wie nirgends in der Nähe. In der Tabelle ist das der Wert, der größer oder kleiner ist als beide Nachbarn.", undefined, [`f′(${fmt(w)}) = ${fmt(at(fp, w))}`, `Wendestelle x = ${fmt(w)}`])],
  );
  const nb = `den Nachbarn $x = ${fmt(w - 1)}$ und $x = ${fmt(w + 1)}$`;
  const right = `Bei $x = ${fmt(w)}$ ist die Steigung von $f$ ${hochK ? "größer" : "kleiner"} als bei ${nb}.`;
  const wrong1 = `Bei $x = ${fmt(w)}$ ist die Steigung von $f$ ${hochK ? "kleiner" : "größer"} als bei ${nb}.`;
  const s2 = S(
    "Was gilt dort für die Steigung von f?",
    [text(`Die Wendestelle von $f$ ist $x = ${fmt(w)}$.`), pickOne(rng, right, [
      [wrong1, hochK ? "Der Wert von f′ ist dort größer als bei den Nachbarn. Je größer f′, desto steiler steigt f." : "Der Wert von f′ ist dort kleiner als bei den Nachbarn. Je kleiner f′, desto flacher steigt f oder desto steiler fällt f."],
      [`Bei $x = ${fmt(w)}$ ist die Steigung von $f$ gleich 0, die Tangente verläuft dort waagerecht.`, "Steigung 0 hieße f′(x) = 0. Prüfe, ob in der Tabelle an dieser Stelle der Wert 0 steht."],
      [`Bei $x = ${fmt(w)}$ ist der Funktionswert von $f$ größer als bei ${nb}, es ist ein Hochpunkt.`, "Die Tabelle gibt Steigungen von f an, keine Funktionswerte. Daraus liest du keinen Hochpunkt ab."],
    ], 0, 4)],
    "Vergleiche den Wert von f′ an der Wendestelle mit seinen beiden Nachbarn.",
    "f′ ist die Steigung von f. Ein größerer Wert von f′ heißt eine größere Steigung.",
    [wl("Steigung vergleichen", hochK
      ? "f′ hat an der Wendestelle einen größeren Wert als die Nachbarn. Die Steigung von f ist dort also größer als in der Umgebung."
      : "f′ hat an der Wendestelle einen kleineren Wert als die Nachbarn. Die Steigung von f ist dort also kleiner als in der Umgebung.")],
  );
  return { steps: [s1, s2] };
}

function wendeKubisch(rng: Rng, alsTabelle: boolean): Draft {
  // f″ = 3a(x − x1)(x − x2) ⇒ f′ = a·x³ − 3a(x1 + x2)/2·x² + 3a·x1·x2·x + C; f′ hat bei x1 und x2 Extrempunkte
  const [x1, x2] = pick(rng, alsTabelle ? [[-2, 0], [0, 2], [-1, 1], [-2, 2], [-3, -1], [1, 3], [-3, 1], [-1, 3]] : [[-2, 0], [0, 2], [-1, 1], [-2, 2], [-3, -1], [1, 3], [-3, 1], [-1, 3]]);
  const a = pick(rng, [1, -1]);
  const C = pick(rng, [-2, 0, 2]);
  const fp: Poly = [C, 3 * a * x1 * x2, (-3 * a * (x1 + x2)) / 2, a];
  const y1 = at(fp, x1), y2 = at(fp, x2);
  const bigX = y1 > y2 ? x1 : x2; // größere Steigung
  const nullst = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((x) => Math.abs(at(fp, x)) < 1e-9 && x !== x1 && x !== x2);
  const cond = `x = ${x1} or x = ${x2}`;
  const gapFor = (x: number) => num(x, {
    width: 3, decimal: false, accept: cond, distinct: "wende",
    mistakes: keep(x, nullst.map((n) => mr(n, "Dort schneidet f′ die x-Achse, die Steigung von f ist dort 0. Das sind Stellen für Extrempunkte von f, keine Wendestellen.", 0))),
  });
  const bild: Content = alsTabelle
    ? werteTabelle(fp, [-4, -3, -2, -1, 0, 1, 2, 3, 4])
    : polyCoord([fp], polyWin([fp], Math.min(x1, x2) - 1, Math.max(x1, x2) + 1, 30), ["f′"]);
  const s1 = S(
    "Wo hat f ihre beiden Wendestellen?",
    [text(alsTabelle ? "Die Tabelle zeigt die Werte der Ableitung f′. Der Graph von f hat zwei Wendestellen." : "Das Bild zeigt den Graphen von f′. Der Graph von f hat zwei Wendestellen."), bild, line("erste Wendestelle $x$ = ", gapFor(x1)), line("zweite Wendestelle $x$ = ", gapFor(x2))],
    "An einer Wendestelle ist die Steigung von f in der Umgebung am größten oder am kleinsten. Wo zeigt f′ das?",
    alsTabelle ? "Suche in der Zeile f′(x) Werte, die größer oder kleiner sind als beide Nachbarn. Die Reihenfolge ist egal." : "Suche Hoch- und Tiefpunkte des Graphen von f′. Die Reihenfolge ist egal.",
    [wl("Hoch- und Tiefpunkt von f′", "f′ ist die Steigung von f. Stellen, an denen f′ größer oder kleiner ist als die Nachbarwerte, haben die größte oder kleinste Steigung. Das sind die Wendestellen.", undefined, [`x = ${fmt(x1)} und x = ${fmt(x2)}`])],
  );
  if (alsTabelle) {
    const s2 = S(
      "Bei welcher Wendestelle ist die Steigung von f größer?",
      [text("Die Steigung von f an einer Stelle ist der Wert von f′ dort."), line("Die Steigung ist größer bei $x$ = ", num(bigX, {
        width: 3, decimal: false,
        mistakes: keep(bigX, [mr(bigX === x1 ? x2 : x1, "Das ist die andere Wendestelle. Vergleiche die Werte von f′ an beiden Stellen.", 0)]),
      }))],
      "Die Steigung von f liest du in der Tabelle von f′ ab. Vergleiche die Werte an den beiden Wendestellen.",
      "Der größere Wert von f′ gehört zur größeren Steigung. Gib die Stelle dazu an.",
      [wl("Werte vergleichen", `An den Wendestellen hat f′ die Werte ${fmt(y1)} und ${fmt(y2)}. Der größere Wert gehört zur Stelle ${fmt(bigX)}.`, undefined, [`f′(${fmt(x1)}) = ${fmt(y1)}`, `f′(${fmt(x2)}) = ${fmt(y2)}`])],
    );
    return { steps: [s1, s2] };
  }
  const right = "Die Wendestellen von f sind die Stellen der Hoch- und Tiefpunkte von f′.";
  const s2 = S(
    "Warum findest du die Wendestellen am Graphen von f′ so?",
    [pickOne(rng, right, [
      ["Die Wendestellen von f sind die Stellen, an denen f′ die x-Achse schneidet.", "Dort ist die Steigung von f gleich 0. Das sind waagerechte Tangenten, keine Wendestellen."],
      ["Die Wendestellen von f sind die Stellen, an denen f′ die y-Achse schneidet.", "Der Schnittpunkt von f′ mit der y-Achse ist nur der Wert von f′ an der Stelle 0. Er sagt nichts über eine Wendestelle."],
      ["Die Wendestellen von f sind die Stellen, an denen f′ größer als 0 ist.", "Wo f′ positiv ist, steigt f. Mit einer Krümmungsänderung hat das nichts zu tun."],
    ], 0, 4)],
    "Eine Wendestelle ist eine Stelle, an der sich die Krümmung ändert. Die Krümmung hängt davon ab, ob die Steigung wächst oder abnimmt.",
    "f″ ist die Steigung von f′. An einer Wendestelle wechselt f″ das Vorzeichen. Was heißt das für f′?",
    [wl("Warum", "An einer Wendestelle wechselt f″ das Vorzeichen. f″ ist die Steigung von f′. Wechselt sie das Vorzeichen, hat f′ dort einen Hoch- oder Tiefpunkt.")],
  );
  // zwischen den Wendestellen fällt f′ (a > 0) oder steigt (a < 0): f″ < 0 bzw. > 0
  const zw = a > 0 ? "Rechtskurve" : "Linkskurve";
  const s3 = S(
    "Wie ist der Graph von f zwischen den beiden Wendestellen gekrümmt?",
    [text(`Betrachte den Graphen von $f'$ zwischen $x = ${fmt(x1)}$ und $x = ${fmt(x2)}$.`), pickOne(rng, zw, [
      [a > 0 ? "Linkskurve" : "Rechtskurve", a > 0 ? "Zwischen den Wendestellen fällt f′. Eine fallende Steigung heißt f″ < 0, und das ist keine Linkskurve." : "Zwischen den Wendestellen steigt f′. Eine steigende Steigung heißt f″ > 0, und das ist keine Rechtskurve."],
      ["Mal Linkskurve, mal Rechtskurve, das ändert sich ohne Wendestelle.", "Die Krümmung ändert sich nur an Wendestellen. Zwischen den beiden bleibt sie gleich."],
    ], 0, 3)],
    "Fällt f′, wird die Steigung von f kleiner. Steigt f′, wird sie größer.",
    "f″ ist die Steigung von f′. Linkskurve heißt f″ > 0, Rechtskurve f″ < 0.",
    [wl("Krümmung ablesen", a > 0
      ? "Zwischen den Wendestellen fällt f′, also ist f″ < 0. Das ist eine Rechtskurve."
      : "Zwischen den Wendestellen steigt f′, also ist f″ > 0. Das ist eine Linkskurve.")],
  );
  return { steps: [s1, s2, s3] };
}

export const knobelK11UntersuchenBlocks: BlockDef[] = [
  block("knobel-k11-gehege", gehege),
  block("knobel-k11-parameter", parameter),
  block("knobel-k11-aussagen", aussagen),
  block("knobel-k11-wendestelle", wendestelle),
];
