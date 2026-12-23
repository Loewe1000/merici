// Klasse 11 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zum Untersuchen von Funktionen.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Termfeld, Zahlenlücken (auch mit Bedingung accept/distinct),
// Tabelle mit Lücken, Auswahl und Mehrfachauswahl mit Rückmeldung je Option, Koordinatensystem als Anzeige.
//   knobel-k11-gehege    Gehege am Zaun: Zielfunktion, Seiten, größte Fläche, wie der Zaun verteilt ist
//   knobel-k11-parameter Parameter retten: waagerechte Tangente, danach Extrempunkt oder Sattelpunkt?
//   knobel-k11-aussagen  Doppelte Nullstelle und Extrempunkte: Aussagen prüfen, zweiter Extrempunkt
//   knobel-k11-wendestelle Aus Tabelle oder Graph von f′ die Wendestellen von f finden

import type { BlockDef, Content, Level, Mistake, Rng, Step } from "../types";
import { block, type Draft, fmt, line, mr, num, pick, pickMany, pickOne, randInt, retry, S, shuffle, tab, text, wl } from "./util-knobel-k11";
import { at, derive, fromRoots, polyTex, type Poly } from "./util-k11-poly";
import { factorsInput, polyCoord, polyWin, tf } from "./util-k11-k3b";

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

/** Skizze: x-Stücke (Koralle) und y-Stücke (grün), Mauer oben */
function gehegeBild(v: Zaun): Content {
  const { k, m, wall } = v;
  const items: Extract<Content, { t: "sketch" }>["items"] = [];
  for (let i = 0; i < k; i++) {
    const x = 1 + (i * 12) / (k - 1);
    items.push({ k: "line", from: [x, 1], to: [x, 7], color: "coral", thick: true });
    items.push({ k: "text", at: [x + 0.6, 4], text: "x", color: "coral", bold: true });
  }
  items.push({ k: "line", from: [1, 1], to: [13, 1], color: "accent", thick: true });
  items.push({ k: "text", at: [7, 0.2], text: "y", color: "accent", bold: true });
  if (wall) items.push({ k: "ground", from: [0.5, 7], to: [13.5, 7], side: "above" });
  else {
    items.push({ k: "line", from: [1, 7], to: [13, 7], color: "accent", thick: true });
    items.push({ k: "text", at: [7, 7.8], text: "y", color: "accent", bold: true });
  }
  return { t: "sketch", width: 14.5, height: 8.5, keyAs: [], alt: `Skizze des Geheges mit ${k} Zaunstücken der Länge x und ${m} der Länge y${wall ? ", oben die Mauer" : ""}.`, items };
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
    [lage, gehegeBild(v), text("A(x) = ", tf(answer, { fraction: true, mistakes: ms1 }))],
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
    [text(`Die Zielfunktion lautet $${aTex}$.`), gehegeBild(v), line("x = ", gx), line("y = ", gy)],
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
  const s4 = S(
    "Schau dir den Zaun beim besten Gehege an: Wie viele Meter stehen in jeder Richtung?",
    [gehegeBild(v), text(`Es sind x = ${fmt(x0)} m und y = ${fmt(y0)} m.`),
      line("Alle x-Stücke zusammen sind ", num(k * x0, { width: 4, decimal: false, signed: false, unit: "m", mistakes: keep(k * x0, [mr(x0, "Das ist ein einzelnes Stück. Wie viele x-Stücke gibt es?", 0)]) }), " lang."),
      line("Alle y-Stücke zusammen sind ", num(m * y0, { width: 4, decimal: false, signed: false, unit: "m", mistakes: keep(m * y0, [mr(y0, "Das ist ein einzelnes Stück. Wie viele y-Stücke gibt es?", 0)]) }), " lang.")],
    "Zähle die Stücke einer Farbe im Bild.",
    "Rechne je Farbe die Anzahl der Stücke mal ihre Länge. Vergleiche danach beide Ergebnisse.",
    [wl("Beide Richtungen vergleichen", "Beide Gruppen sind gleich lang, jede ist genau die Hälfte des Zauns. Das gilt bei jeder Form dieser Aufgabe.", undefined, [`${k} · ${fmt(x0)} m = ${fmt(k * x0)} m`, `${m} · ${fmt(y0)} m = ${fmt(m * y0)} m`])],
  );

  // Schritt 5: die Entdeckung anwenden, ohne Ableitung
  const kgv = m === 2 && k === 3 ? 12 : m === 2 ? 8 : 2 * k;
  const L2 = L + kgv * randInt(rng, 2, 6);
  const x2 = L2 / (2 * k), y2 = L2 / (2 * m);
  const s5Text = S(
    "Nutze deine Entdeckung für ein größeres Gehege.",
    [text(`Ein größeres Gehege derselben Form soll mit ${L2} m Zaun gebaut werden. Rechne nicht mit A(x), sondern nutze, wie der Zaun beim besten Gehege verteilt ist.`), line("x = ", num(x2, { width: 3, decimal: false, signed: false, unit: "m", mistakes: keep(x2, [mr(L2 / k, "So steht der ganze Zaun in x-Richtung. Dann bleibt für y nichts mehr übrig.", 0), mr(y2, "Das ist die Länge von y, nicht von x.", 1)]) }), " und y = ", num(y2, { width: 3, decimal: false, signed: false, unit: "m", mistakes: keep(y2, [mr(x2, "Das ist die Länge von x. Wie viel Zaun steht insgesamt in y-Richtung?", 1)]) }))],
    "Die Hälfte des Zauns steht in x-Richtung. Auf wie viele Stücke verteilt sie sich?",
    "Mach dasselbe mit der anderen Hälfte für y. Prüfe am Ende, ob alle Stücke zusammen die Zaunlänge ergeben.",
    [
      wl("x bestimmen", `Die Hälfte des Zauns, also ${fmt(L2 / 2)} m, verteilt sich auf ${k} Stücke der Länge x.`, undefined, [`x = ${fmt(L2 / 2)} m : ${k} = ${fmt(x2)} m`]),
      wl("y bestimmen", `Die andere Hälfte, ${fmt(L2 / 2)} m, verteilt sich auf ${m === 1 ? "ein Stück" : `${m} Stücke`} der Länge y.`, undefined, [`y = ${fmt(L2 / 2)} m : ${m} = ${fmt(y2)} m`]),
    ],
  );
  const s5 = s5Text;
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
    x0 = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]);
    a = -3 * c * x0 * x0;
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
  const muenze = rng() < 0.5;
  const behauptet: "Hochpunkt" | "Tiefpunkt" = art === "Sattelpunkt" ? (muenze ? "Hochpunkt" : "Tiefpunkt") : (art === "Hochpunkt") === muenze ? "Hochpunkt" : "Tiefpunkt";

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
      [text(`Mia behauptet: Der Graph von $f(x) = ${fTex}$ hat bei $x = ${fmt(x0)}$ einen ${behauptet}, wenn man a richtig wählt. Bestimme zuerst a, dann prüfst du ihre Behauptung.`), line("a = ", num(a, { width: 4, mistakes: ms }))],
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
      [text(`Mia behauptet: Der Graph von $f(x) = ${fTex}$ hat im Punkt $P(${fmt(x0)} \\mid ${fmt(y0)})$ einen ${behauptet}, wenn man a und b richtig wählt. Bestimme zuerst beide Zahlen.`), line("a = ", gapA), line("b = ", gapB)],
      "Zwei Zahlen brauchen zwei Bedingungen: Die Tangente ist waagerecht, und P liegt auf dem Graphen.",
      "Setze zuerst x aus P in f′(x) = 0 ein und löse die Gleichung nach a auf.",
      [
        wl("Waagerechte Tangente", "Die Steigung bei x ist 0. Bilde f′, setze die Stelle ein und löse nach a auf, dabei bleibt b stehen.", undefined, [`f′(x) = 3x² + 2bx + a`, `3 · ${par(x0)}² + 2b · ${par(x0)} + a = 0`, `a = ${fmt(-3 * x0 * x0)} ${x0 > 0 ? "−" : "+"} ${Math.abs(2 * x0)}b`]),
        wl("Punkt auf dem Graphen", "Der Punkt P liegt auf dem Graphen, also gilt f(x) = y. Setze x, y und den Ausdruck für a ein und fasse zusammen. Dann bleibt nur b übrig.", undefined, [`${par(x0)}³ + b · ${par(x0)}² + (${fmt(-3 * x0 * x0)} ${x0 > 0 ? "−" : "+"} ${Math.abs(2 * x0)}b) · ${par(x0)} = ${fmt(y0)}`, `${fmt(-2 * x0 ** 3)} − ${x0 * x0 === 1 ? "" : x0 * x0}b = ${fmt(y0)}`, `b = ${fmt(b)}`]),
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

  // Schritt 3: Mias Behauptung prüfen
  const v1 = d1(x0 - 1), v3 = d1(x0 + 1);
  const anders = behauptet === "Hochpunkt" ? "Tiefpunkt" : "Hochpunkt";
  const ja = `Ja, an dieser Stelle liegt wirklich ein ${behauptet}.`;
  const nein = `Nein, an dieser Stelle liegt stattdessen ein ${anders}.`;
  const kein = "Nein, an dieser Stelle liegt gar kein Extrempunkt.";
  const right = art === behauptet ? ja : art === anders ? nein : kein;
  const why: Record<string, string> = {
    [ja]: "Vergleiche die Werte von f′ links und rechts in deiner Tabelle. Passt das zu Mias Art von Punkt?",
    [nein]: "Vergleiche die Vorzeichen von f′ links und rechts. In welche Richtung läuft der Graph davor und danach?",
    [kein]: "Schau in deine Tabelle: Wechselt f′ an der Stelle das Vorzeichen?",
  };
  const bild = polyCoord([f], polyWin([f], x0 - 2, x0 + 2, 60), ["f"]);
  const s3 = S(
    "Hat Mia recht?",
    [text(`Mias Behauptung: Bei $x = ${fmt(x0)}$ liegt ein ${behauptet}.`), pickOne(rng, right, [ja, nein, kein].filter((o) => o !== right).map((o): [string, string] => [o, why[o]]), 0, 3)],
    "Ein Extrempunkt braucht einen Richtungswechsel des Graphen. Woran siehst du ihn in der Tabelle?",
    "Vergleiche die Vorzeichen von f′ links und rechts der Stelle.",
    [{ ...wl("Vorzeichen vergleichen", art === "Sattelpunkt"
      ? `Links hat f′ den Wert ${fmt(v1)}, rechts ${fmt(v3)}. Das Vorzeichen bleibt gleich. Die Tangente ist waagerecht, aber der Graph kehrt nicht um: Sattelpunkt.`
      : `Links hat f′ den Wert ${fmt(v1)}, rechts ${fmt(v3)}. Das Vorzeichen wechselt von ${v1 > 0 ? "plus nach minus" : "minus nach plus"}: ${art}.`), show: [bild] }],
  );
  if (level === 1) return { steps: [s1, s2, s3, parameterFrei(c)] };

  // Knobelfrage: Wann rettet kein a die Behauptung?
  const x1 = retry(() => { const v = randInt(rng, -4, 4); return v !== 0 && v !== x0 && -3 * v !== b ? v : null; });
  const s4 = S(
    "Jetzt eine andere Stelle: Für welches b gibt es dort bei keinem a einen Extrempunkt?",
    [text(`Betrachte $f(x) = x^{3} + b x^{2} + a x$ und die Stelle $x = ${fmt(x1)}$. Für ein bestimmtes b liegt dort nie ein Extrempunkt, egal wie man a wählt.`), line("b = ", num(-3 * x1, { width: 4, decimal: false, mistakes: keep(-3 * x1, [
      mr(3 * x1, "Prüfe das Vorzeichen: Setze die Zahl in f″ ein.", 0),
      mr(-x1, "Denke an die Hochzahl beim Ableiten von x³.", 0),
    ]) }))],
    "Ohne Richtungswechsel hat f′ an der Stelle eine doppelte Nullstelle. Was bedeutet das für f″?",
    "Für eine waagerechte Tangente ohne Umkehr muss auch f″ an der Stelle 0 sein.",
    [wl("Sattelpunkt erzwingen", "Ist f″ an der Stelle 0, hat f′ dort ein Minimum mit Wert 0. Dann wechselt f′ das Vorzeichen nicht.", undefined, [`f″(x) = 6x + 2b`, `6 · ${par(x1)} + 2b = 0`, `b = ${fmt(-3 * x1)}`])],
  );
  return { steps: [s1, s2, s3, s4] };
}

/** Stufe 1: Jetzt ist a frei. Sattelpunkt erzwingen und ein a ohne jede waagerechte Tangente finden */
function parameterFrei(c: number): Step {
  const cTex = c === 1 ? "" : c === -1 ? "-" : String(c);
  const s = c > 0 ? 1 : -1;
  const ohne = num(2 * s, {
    width: 4, decimal: false, accept: c > 0 ? "x > 0" : "x < 0",
    acceptMessage: "Mit diesem a gibt es noch eine Stelle mit f′(x) = 0.",
  });
  return S(
    "Jetzt darf a jede Zahl sein. Was kann man damit alles erreichen?",
    [text(`Betrachte weiter $f(x) = ${cTex}x^{3} + a x$.`), line("Der Graph hat einen Sattelpunkt für a = ", num(0, { width: 4, mistakes: [mr(-3 * c, "Dann ist f′ an zwei Stellen 0, und das Vorzeichen wechselt. Das sind Extrempunkte.", 0)] })),
      line("Ein a, bei dem die Tangente nirgends waagerecht ist, zum Beispiel a = ", ohne)],
    "Schau dir f′ an. Wann hat die Gleichung f′(x) = 0 zwei Lösungen, eine oder keine?",
    "Stelle f′(x) = 0 nach x² um. Welche Zahlen kann ein Quadrat sein?",
    [wl("Gleichung", "Aus f′(x) = 0 folgt eine Gleichung für x². Ihre rechte Seite hängt von a ab.", undefined, [`${fmt(3 * c)}x² + a = 0`, `x² = −a : ${c < 0 ? `(${fmt(3 * c)})` : fmt(3 * c)}`]),
      wl("Drei Fälle", `Ist die rechte Seite 0, also a = 0, gibt es nur x = 0 ohne Vorzeichenwechsel: Sattelpunkt. Ist a ${c > 0 ? "größer" : "kleiner"} als 0, ist die rechte Seite negativ, und es gibt keine Stelle.`)],
  );
}

// ===========================================================================
// knobel-k11-aussagen: doppelte Nullstelle und Extrempunkte

/** Aussage mit Familie (nur eine Aussage je Familie wird gezeigt), Wahrheitswert, Begründung (nur für den Lösungsweg) und Denkanstoß (Rückmeldung, verrät nichts) */
interface Stmt { fam: string; text: string; truth: boolean; msg: string; nudge: string }
const faktorFrage = (x: string) => `Wie oft steht die Klammer zur Stelle ${x} da? Was macht der Graph dann dort?`;

function aussagen(level: Level, rng: Rng): Draft {
  // f(x) = a·(x − r)^m·(x − s); m = 2 doppelte, m = 3 dreifache Nullstelle bei r (Stufe 1 nur doppelte, Stufe 2 meist doppelte, Stufe 3 meist dreifache)
  const m = level === 3 ? (rng() < 2 / 3 ? 3 : 2) : level === 2 ? (rng() < 2 / 3 ? 2 : 3) : 2;
  const res = retry(() => {
    const a = level === 1 ? pick(rng, [1, -1]) : pick(rng, [1, -1, 2]);
    const r = level === 1 ? randInt(rng, -2, 2) : randInt(rng, -3, 3);
    const s = level === 1 ? r + pick(rng, [-6, -3, 3, 6]) : r + pick(rng, m === 2 ? [-6, -3, 3, 6] : [-4, 4]);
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
      cands.push({ fam: "Achse", text: `Der Graph ${kind} die x-Achse bei ${X(v)}.`, truth: kind === "berührt" ? touches(v) : crosses(v), msg, nudge: faktorFrage(X(v)) });
    }
  }
  // Familie Extrempunkt
  for (const v of [r, s, mitte]) {
    const msg = v === r
      ? (m === 2 ? "An der doppelten Nullstelle berührt der Graph die Achse und kehrt um. Das ist ein Extrempunkt." : "Die Tangente ist dort waagerecht, aber f wechselt das Vorzeichen. Der Graph kehrt nicht um, es ist kein Extrempunkt.")
      : v === s ? "An einer einfachen Nullstelle geht der Graph durch die Achse hindurch. Er kehrt dort nicht um."
        : "Die Mitte der Nullstellen ist keine besondere Stelle. Es zählt, ob f′ dort 0 ist und das Vorzeichen wechselt. Das passiert hier nicht.";
    cands.push({ fam: "Extrem", text: `Bei ${X(v)} liegt ein Extrempunkt.`, truth: isExtr(v), msg, nudge: `Kehrt der Graph bei ${X(v)} um? Prüfe, ob dort f′ gleich 0 ist und das Vorzeichen wechselt.` });
  }
  // Familie waagerechte Tangente
  for (const v of [r, s, mitte]) {
    const msg = v === r ? "Eine mehrfache Nullstelle von f ist auch eine Nullstelle von f′. Die Tangente ist dort waagerecht."
      : v === s ? "An einer einfachen Nullstelle ist f′ nicht 0. Die Tangente ist dort schräg."
        : "Setzt du die Mitte der Nullstellen in f′ ein, kommt nicht 0 heraus. Die Tangente ist dort schräg.";
    cands.push({ fam: "Tangente", text: `Der Graph hat bei ${X(v)} eine waagerechte Tangente.`, truth: flat(v), msg, nudge: `Welche Steigung hat der Graph bei ${X(v)}? Überlege, was die Faktoren dort bedeuten.` });
  }
  // Familie Anzahl
  for (const k of [1, 2, 3]) {
    cands.push({
      fam: "Anzahl", text: `Der Graph hat genau ${k === 1 ? "einen" : WORDS[k]} Extrempunkt${k > 1 ? "e" : ""}.`, truth: nExtr === k,
      msg: m === 2 ? "Neben dem Berührpunkt kehrt der Graph zwischen den beiden Nullstellen noch einmal um. Es gibt zwei Extrempunkte."
        : "Nur an einer Stelle wechselt f′ das Vorzeichen. Die dreifache Nullstelle gibt nur eine waagerechte Tangente. Es gibt einen Extrempunkt.",
      nudge: "Skizziere den Verlauf von links nach rechts. Wie oft kehrt der Graph um?",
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
      nudge: "Wohin zeigen die Enden des Graphen, und auf welcher Seite der x-Achse läuft er bei dieser Stelle?",
    });
  }
  // Familie Sattelpunkt
  for (const v of [r, s]) {
    cands.push({
      fam: "Sattel", text: `Bei ${X(v)} liegt ein Sattelpunkt.`, truth: flat(v) && !isExtr(v),
      nudge: `Ein Sattelpunkt braucht zwei Dinge: waagerechte Tangente und kein Umkehren. Trifft beides bei ${X(v)} zu?`,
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
  const sel = pickMany(rng, shown.filter((p) => p.truth).map((p) => p.text), shown.filter((p) => !p.truth).map((p) => p.text), (o, missed) => (missed ? "Es fehlt noch eine Aussage, die stimmt." : byText.get(o)!.nudge), 0);
  if (sel.t === "choice") sel.mistakes = sel.mistakes?.map((mm) => ({ ...mm, row: mm.option }));
  const options = sel.t === "choice" ? sel.options : shown.map((p) => p.text);
  const fTex = `f(x) = ${lead(a)}${r === 0 ? (m === 2 ? "x^{2}" : "x^{3}") : `(x${sg(r)})^{${m}}`}${s === 0 ? "x" : `(x${sg(s)})`}`;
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

  // Schritt 2: welcher Graph passt? Die Ablenker sind typische Verwechslungen.
  const kand: Poly[] = [f, fromRoots([...Array(m).fill(r), s], -a), fromRoots([r, ...Array(m).fill(s)], a), fromRoots([...Array(m).fill(-r), -s], a), fromRoots([...Array(m).fill(s), r], -a)];
  const notes = ["", "Die Enden zeigen falsch herum. Schau auf das Vorzeichen vor den Klammern.", "Berührt und geschnitten sind vertauscht. Welcher Faktor steht öfter da?", "Die Nullstellen liegen an den falschen Stellen. Setze sie in die Klammern ein.", "Hier stimmen die Enden und das Verhalten an den Nullstellen nicht. Prüfe beides."];
  if (m === 3) notes[2] = "Die flache Stelle liegt an der falschen Nullstelle. Welcher Faktor steht öfter da?";
  const uniqK: Poly[] = [];
  const uniqNote: string[] = [];
  kand.forEach((q, i) => {
    if (uniqK.length < 4 && !uniqK.some((u) => [-2, -1, 0.5, 1, 3].every((x) => Math.abs(at(u, x) - at(q, x)) < 1e-9))) { uniqK.push(q); uniqNote.push(notes[i]); }
  });
  const order = shuffle(rng, uniqK.map((_, i) => i));
  const xlo = Math.min(r, s, -r, -s) - 1, xhi = Math.max(r, s, -r, -s) + 1;
  const win = polyWin(uniqK, xlo, xhi, 40);
  const s2 = S(
    "Welcher Graph gehört zu f?",
    [text(`Gegeben ist $${fTex}$.`), {
      t: "choice", options: order.map((_, i) => "ABCD"[i]), answer: [order.indexOf(0)], cards: order.map((i) => polyCoord([uniqK[i]], win)),
      mistakes: order.map((orig, i) => ({ orig, i })).filter((o) => o.orig !== 0).map((o) => ({ option: o.i, message: uniqNote[o.orig], row: 0 })),
    }],
    "Prüfe nacheinander: Wo sind die Nullstellen, wo wird nur berührt, wohin zeigen die Enden?",
    "Fange bei den Nullstellen an und sortiere die Graphen aus, die dort nicht passen.",
    [{ ...wl("Drei Merkmale", "Nullstellen aus den Klammern ablesen, die Hochzahl verrät Berühren oder Schneiden, das Vorzeichen davor die Enden.", fTex), show: [polyCoord([f], win, ["f"])] }],
  );
  if (level < 3) return { steps: [s1, s2, bauKubisch(level, rng)] };

  // Schritt 3: selbst eine Funktion vierten Grades bauen; die Vielfachheiten muss man aus den Eigenschaften erschließen
  const bau = retry(() => {
    const p = randInt(rng, -3, 3), q = randInt(rng, -3, 3), k = pick(rng, [1, -1, 2, 0.5]);
    const zwei = rng() < 0.5; // true: zwei Berührstellen, false: flache Stelle ohne Umkehr
    if (p === 0 || q === 0 || p === q) return null;
    const roots = zwei ? [p, p, q, q] : [p, p, p, q];
    const h = fromRoots(roots, k);
    const y0 = at(h, 0);
    return Math.abs(y0) <= 72 && Number.isInteger(y0) ? { p, q, k, zwei, roots, y0 } : null;
  });
  const { p, q, k, zwei, roots, y0 } = bau;
  const eigenschaft = zwei
    ? `Bei $x = ${fmt(p)}$ berührt der Graph die x-Achse nur. Er hat drei Extrempunkte.`
    : `Bei $x = ${fmt(p)}$ hat er eine waagerechte Tangente, kehrt dort aber nicht um. Er hat genau einen Extrempunkt.`;
  const s3 = S(
    "Baue eine Funktion vierten Grades mit diesen Eigenschaften.",
    [text(`Der Graph von g hat genau die Nullstellen ${fmt(p)} und ${fmt(q)} und geht durch $(0 \\mid ${fmt(y0)})$.`), text(eigenschaft),
      line("g(x) = ", tf(factorsInput(roots, k), { form: "linear-factors", mistakes: [
        { term: factorsInput(zwei ? [p, p, p, q] : [p, p, q, q], k), message: "Zähle die Extrempunkte und prüfe, wie sich der Graph an den Nullstellen verhält. Passt das zu deinen Hochzahlen?", row: 0 },
        { term: factorsInput(roots.map((v) => -v), k), message: "Setze eine Nullstelle in deine Klammer ein. Wird sie 0?", row: 1 },
      ] }))],
    "Vier Klammern sind zu verteilen. Wie oft muss die Klammer zur ersten Stelle vorkommen?",
    "Überlege, wie oft jede der beiden Nullstellen vorkommt. Bestimme danach die Zahl davor mit x = 0.",
    [wl("Vielfachheiten", zwei
      ? `Nur berühren heißt: ${fmt(p)} kommt zweimal vor. Für die zwei übrigen Klammern bleibt nur ${fmt(q)}, sonst würde der Graph bei ${fmt(p)} nicht mehr nur berühren.`
      : `Waagerechte Tangente ohne Umkehr an einer Nullstelle heißt: ${fmt(p)} kommt dreimal vor. Die vierte Klammer gehört zu ${fmt(q)}.`, undefined, [zwei ? "zweimal und zweimal" : "dreimal und einmal"]),
      wl("Zahl davor", "Setze x = 0 ein. Heraus kommen muss der gegebene Wert.", undefined, [`g(0) = ${fmt(y0)}`, `a = ${fmt(k)}`])],
  );
  return { steps: [s1, s2, s3] };
}

/** Stufe 1 und 2: Funktion dritten Grades bauen. Stufe 2 nennt nur, wo kein Extrempunkt liegt, die doppelte Nullstelle muss man erschließen */
function bauKubisch(level: Level, rng: Rng): Step {
  const { p, q, k, roots, y0 } = retry(() => {
    const p = randInt(rng, -3, 3), q = randInt(rng, -3, 3), k = pick(rng, level === 1 ? [1, -1, 2] : [1, -1, 2, -2, 0.5]);
    if (p === 0 || q === 0 || p === q) return null;
    const roots = [p, p, q];
    const y0 = at(fromRoots(roots, k), 0);
    return Math.abs(y0) <= 54 && Number.isInteger(y0) ? { p, q, k, roots, y0 } : null;
  });
  const eigenschaft = level === 1
    ? `Bei $x = ${fmt(p)}$ liegt ein Extrempunkt.`
    : `Bei $x = ${fmt(q)}$ liegt kein Extrempunkt.`;
  return S(
    "Baue eine Funktion dritten Grades mit diesen Eigenschaften.",
    [text(`Der Graph von g hat genau die Nullstellen ${fmt(Math.min(p, q))} und ${fmt(Math.max(p, q))} und geht durch $(0 \\mid ${fmt(y0)})$.`), text(eigenschaft),
      line("g(x) = ", tf(factorsInput(roots, k), { form: "linear-factors", mistakes: [
        { term: factorsInput([p, q, q], at(fromRoots(roots, k), 0) / at(fromRoots([p, q, q], 1), 0)), message: "Die Nullstellen und der Punkt passen. Prüfe aber, an welcher Nullstelle der Graph umkehrt.", row: 0 },
        { term: factorsInput(roots.map((v) => -v), k), message: "Setze eine Nullstelle in deine Klammer ein. Wird sie 0?", row: 1 },
      ] }))],
    "Drei Klammern sind zu verteilen. An welcher Nullstelle kehrt der Graph um?",
    level === 1
      ? "Überlege, wie oft die Klammer zur Stelle mit dem Extrempunkt vorkommen muss. Bestimme danach die Zahl davor mit x = 0."
      : "An einer Nullstelle ohne Extrempunkt geht der Graph hindurch. Was heißt das für die andere Nullstelle? Die Zahl davor liefert x = 0.",
    [wl("Vielfachheiten", level === 1
      ? `Ein Extrempunkt auf der x-Achse heißt: ${fmt(p)} kommt zweimal vor. Die dritte Klammer gehört zu ${fmt(q)}.`
      : `Bei ${fmt(q)} kehrt der Graph nicht um, die Klammer dazu steht also nur einmal da. Von drei Klammern bleiben zwei für ${fmt(p)}.`),
      wl("Zahl davor", "Setze x = 0 ein. Heraus kommen muss der gegebene Wert.", undefined, [`g(0) = ${fmt(y0)}`, `a = ${fmt(k)}`])],
  );
}

// ===========================================================================
// knobel-k11-wendestelle: Wendestelle als Stelle der größten oder kleinsten Steigung

/** Tabelle mit den Werten von f′ */
const werteTabelle = (p: Poly, xs: number[]): Content =>
  tab(["x", ...xs.map((x) => fmt(x))], [[["f′(x)"], ...xs.map((x) => [fmt(at(p, x))])]] as never);

function wendestelle(level: Level, rng: Rng): Draft {
  if (level === 1) return wendeParabel(rng);
  return vase(rng, level);
}

function wendeParabel(rng: Rng): Draft {
  // f′ ist eine Parabel c(x − w)² + e. Die Tabelle zeigt nur ungerade Stellen, w liegt genau dazwischen (Symmetrie).
  const c = pick(rng, [1, -1, 2, -2]);
  const w = pick(rng, [-2, 0, 2]);
  const e = retry(() => { const v = randInt(rng, -4, 4); return v === 0 ? null : v; });
  const fp: Poly = [c * w * w + e, -2 * c * w, c];
  const xs = [-5, -3, -1, 1, 3, 5];
  const info = "Ein Stausee: f(x) ist der Wasserstand, x die Zeit in Stunden, x = 0 ist der Mittag. f ist eine Funktion dritten Grades. Die Tabelle zeigt nicht f, sondern f′, also wie schnell sich der Stand ändert.";
  const s1 = S(
    "Wo hat f die Wendestelle? Sie steht nicht in der Tabelle.",
    [text(info), werteTabelle(fp, xs), line("Die Wendestelle liegt bei $x$ = ", num(w, {
      width: 3, decimal: false,
      mistakes: keep(w, [
        mr(e, "Gesucht ist eine Zeit x, keine Änderungsrate.", 0),
        mr(-w, "Schau, welche Werte in der Tabelle doppelt vorkommen. Wo liegt die Mitte dazwischen?", 0),
        mr(w - 1, "An dieser Stelle steht ein Wert, der noch einen Partner hat. Die Mitte liegt woanders.", 0),
        mr(w + 1, "An dieser Stelle steht ein Wert, der noch einen Partner hat. Die Mitte liegt woanders.", 0),
      ]),
    }))],
    "Welche Form hat der Graph von f′? Achte in der Tabelle auf gleiche Werte.",
    "Zwei Stellen mit demselben Wert von f′ liegen spiegelbildlich zum Scheitel. Wo ist die Mitte?",
    [wl("Symmetrie nutzen", "f′ ist eine Parabel. Gleiche Werte liegen spiegelbildlich zum Scheitel, und dort hat f seine Wendestelle.", undefined, [`f′(${fmt(w - 1)}) = f′(${fmt(w + 1)}) = ${fmt(at(fp, w + 1))}`, `Wendestelle x = ${fmt(w)}`])],
  );
  const s2 = S(
    "Wie schnell ändert sich der Stand an der Wendestelle?",
    [text(info), werteTabelle(fp, xs), line(`f′(${fmt(w)}) = `, num(e, {
      width: 4, decimal: false,
      mistakes: keep(e, [
        mr(at(fp, w + 1), "Das ist der Wert eine Stunde daneben. Am Scheitel ist f′ noch größer oder kleiner.", 1),
        mr(at(fp, w + 1) - (at(fp, w + 3) - at(fp, w + 1)) / 2, "Die Werte ändern sich nicht gleichmäßig. Bei einer Parabel wächst der Abstand vom Scheitelwert mit dem Quadrat.", 1),
      ]),
    }))],
    "Der Scheitel der Parabel fehlt in der Tabelle. Wie stark ändern sich die Werte mit dem Abstand zur Mitte?",
    "Schreibe f′(x) als a(x − d)² + e und setze zwei Spalten ein.",
    [wl("Ansatz", "Die Scheitelstelle ist die Wendestelle. Zwei Spalten mit verschiedenem Abstand davon liefern zwei Gleichungen.", undefined, [`Abstand 1: a + e = ${fmt(at(fp, w + 1))}`, `Abstand 3: 9a + e = ${fmt(at(fp, w + 3))}`]),
      wl("Lösen", "Ziehe die Gleichungen voneinander ab. Dann folgt a und daraus e.", undefined, [`a = ${fmt(c)}`, `f′(${fmt(w)}) = ${fmt(e)}`])],
  );
  return { steps: [s1, s2] };
}

// Vasen: Wasser fließt gleichmäßig ein. Die Höhe steigt schnell, wo die Vase eng ist.
// Die Form ist über x von 0 bis 10 beschrieben; die Zeitachse reicht bis 10 · s Sekunden.
interface Form { name: string; rate: (x: number) => number; fn: (s: number) => string; hint: string; s: number }
const X = (s: number) => (s === 1 ? "x" : `x/${s}`);
/** eine engste (taille) oder weiteste (bauch) Stelle bei w */
const einfach = (art: "taille" | "bauch", w: number, s: number): Form => {
  const [a, b, op] = art === "taille" ? [1, 3, "+"] : [4, -3, "-"];
  return { name: `${art}${w}`, rate: (x) => a + b * Math.exp(-((x - w) ** 2) / 4), fn: () => `${a}${op}3*exp(-((${X(s)}-${w})^2)/4)`, s,
    hint: art === "taille" ? "Erst wird sie enger, dann wieder weiter." : "Sie hat einen Bauch." };
};
const stetig = (name: "enger" | "weiter", s: number): Form => name === "enger"
  ? { name, rate: (x) => 1 + 0.03 * x * x, fn: () => `1+0.03*(${X(s)})^2`, s, hint: "Sie wird nach oben immer enger." }
  : { name, rate: (x) => 1 + 0.03 * (10 - x) ** 2, fn: () => `1+0.03*(10-${X(s)})^2`, s, hint: "Sie wird nach oben immer weiter." };
/** weiteste und engste Stelle bei a und a + h (sign = 1: erst Bauch, sonst erst Taille) */
const doppelt = (sign: 1 | -1, a: number, h: number, s: number): Form => ({
  name: `${sign > 0 ? "bt" : "tb"}${a}-${h}`, rate: (x) => 2.5 - sign * 1.5 * Math.cos((Math.PI * (x - a)) / h),
  fn: () => `2.5${sign > 0 ? "-" : "+"}1.5*cos(3.14159265*(${X(s)}-${a})/${h})`, s,
  hint: sign > 0 ? "Unten ein Bauch, oben eine Taille." : "Unten eine Taille, oben ein Bauch.",
});
/** Lagen mit genau zwei Extremstellen von h′ im Inneren */
const LAGEN: [number, number][] = [[3, 4], [2, 5], [3, 5], [4, 5], [2, 6], [3, 6]];

/** Vasenumriss zur Füllgeschwindigkeit: Höhe = Summe der Geschwindigkeit, Breite = 1 : Wurzel(Geschwindigkeit) */
function vasenBild(f: Form): Content {
  const hs: number[] = [0];
  for (let i = 1; i <= 20; i++) hs.push(hs[i - 1] + f.rate((i - 0.5) / 2) / 2);
  const maxW = Math.max(...hs.map((_, i) => 1 / Math.sqrt(f.rate(i / 2))));
  const profile = hs.map((h, i): [number, number] => [Math.round((h / hs[20]) * 1000) / 1000, Math.round((1 / Math.sqrt(f.rate(i / 2)) / maxW) * 1000) / 1000]);
  return { t: "sketch", width: 10, height: 11, alt: `Vase. ${f.hint}`, items: [{ k: "vessel", at: [5, 0.5], h: 10, w: 8, profile, smooth: true }] };
}
const rateBild = (f: Form, label = "h′"): Extract<Content, { t: "coord" }> => ({ t: "coord", xMin: 0, xMax: 10 * f.s, xStep: f.s, yMin: 0, yMax: 5, yNumbers: false, xLabel: "Zeit in s", yLabel: label, graphs: [{ fn: f.fn(f.s), label }] });

function vase(rng: Rng, level: Level): Draft {
  const s = pick(rng, [1, 2, 3]);
  const intro = "In eine Vase fließt jede Sekunde gleich viel Wasser. h(t) ist die Höhe des Wassers, h′(t) ihre Änderungsrate.";
  if (level === 2) {
    const art = pick(rng, ["taille", "bauch"] as const);
    const w = pick(rng, [3, 5, 7]);
    const f = einfach(art, w, s);
    const andere = einfach(art, pick(rng, [3, 5, 7].filter((v) => v !== w)), s);
    const formen = shuffle(rng, [f, andere, einfach(art === "taille" ? "bauch" : "taille", w, s), stetig(pick(rng, ["enger", "weiter"] as const), s)]);
    const names = formen.map((v) => v.name);
    const s1 = S(
      "Welche Vase gehört zu diesem Graphen von h′?",
      [text(intro), rateBild(f), {
        t: "choice", options: names.map((_, i) => "ABCD"[i]), answer: [names.indexOf(f.name)], cards: formen.map(vasenBild),
        mistakes: names.map((n, i) => ({ n, i })).filter((o) => o.n !== f.name).map((o) => ({ option: o.i, message: "Wo das Wasser schnell steigt, ist die Vase eng. Vergleiche deine Vase Stück für Stück mit dem Graphen.", row: 0 })),
      }],
      "Was passiert mit der Höhe, wenn die Vase an einer Stelle eng ist?",
      "Enge Stellen lassen den Wasserspiegel schnell steigen. Lies den Graphen von links nach rechts.",
      [{ ...wl("Eng heißt schnell", `Ein großer Wert von h′ gehört zu einer engen Stelle, ein kleiner zu einer weiten. ${f.hint}`), show: [vasenBild(f)] }],
    );
    const t = w * s;
    const s2 = S(
      "Zu welcher Zeit hat der Graph der Höhe h eine Wendestelle?",
      [rateBild(f), line("Zeit t = ", num(t, { width: 3, decimal: false, unit: "s", mistakes: keep(t, [mr(0, "Die Zeit 0 ist der Start. Suche die Stelle, an der h′ am größten oder kleinsten ist.", 0), mr(10 * s - t, "Lies die Zeitachse von links nach rechts. Wo genau kehrt h′ um?", 0)]) }))],
      "Eine Wendestelle von h ist dort, wo h′ von wachsend zu fallend wechselt oder umgekehrt.",
      "Suche den Hochpunkt oder Tiefpunkt im Graphen von h′ und achte auf die Einteilung der Zeitachse.",
      [wl("Wendestelle", `h′ hat bei t = ${fmt(t)} einen ${art === "taille" ? "Hochpunkt" : "Tiefpunkt"}. Dort ändert sich die Krümmung von h.`)],
    );
    return { steps: [s1, s2] };
  }
  const sign = pick(rng, [1, -1] as const);
  const lage = pick(rng, LAGEN);
  const [a, h] = lage;
  const f = doppelt(sign, a, h, s);
  const andereLage = pick(rng, LAGEN.filter(([b, k]) => Math.abs(b - a) + Math.abs(b + k - a - h) >= 2));
  const formen = shuffle(rng, [f, doppelt(sign > 0 ? -1 : 1, a, h, s), doppelt(sign, andereLage[0], andereLage[1], s), einfach(pick(rng, ["taille", "bauch"] as const), 5, s)]);
  const names = formen.map((v) => v.name);
  const s1 = S(
    "Welcher Graph von h′ gehört zu dieser Vase?",
    [text(intro), vasenBild(f), {
      t: "choice", options: names.map((_, i) => "ABCD"[i]), answer: [names.indexOf(f.name)], cards: formen.map((v) => rateBild(v)),
      mistakes: names.map((n, i) => ({ n, i })).filter((o) => o.n !== f.name).map((o) => ({ option: o.i, message: "Gehe die Vase von unten nach oben durch. Wo sie eng ist, muss h′ groß sein. Achte auch darauf, in welcher Höhe die Stellen liegen.", row: 0 })),
    }],
    "Unten in der Vase beginnt die Zeit. Ist sie dort weit oder eng?",
    "Ein Bauch macht h′ klein, eine Taille macht h′ groß.",
    [{ ...wl("Vase und Graph", f.hint + " Weit bedeutet kleines h′, eng bedeutet großes h′."), show: [rateBild(f)] }],
  );
  const t1 = a * s, t2 = (a + h) * s;
  const cond = `x = ${t1} or x = ${t2}`;
  const gap = (v: number) => num(v, { width: 3, accept: cond, distinct: "w", acceptMessage: "Dort hat h′ weder einen Hochpunkt noch einen Tiefpunkt." });
  const s2 = S(
    "Zu welchen beiden Zeiten hat der Graph der Höhe h eine Wendestelle?",
    [rateBild(f), text("t = ", gap(t1), " s  und  t = ", gap(t2), " s")],
    "Wo ändert h′ die Richtung?",
    "Lies die Zeiten an den höchsten und tiefsten Stellen des Graphen von h′ ab. Achte auf die Einteilung der Zeitachse.",
    [wl("Wendestellen", "Wo h′ einen Hoch- oder Tiefpunkt hat, ändert sich die Krümmung von h. Das sind die weiteste und die engste Stelle der Vase.", undefined, [`t = ${fmt(t1)} und t = ${fmt(t2)}`])],
  );
  return { steps: [s1, s2] };
}

export const knobelK11UntersuchenBlocks: BlockDef[] = [
  block("knobel-k11-gehege", gehege),
  block("knobel-k11-parameter", parameter),
  block("knobel-k11-aussagen", aussagen),
  block("knobel-k11-wendestelle", wendestelle),
];
