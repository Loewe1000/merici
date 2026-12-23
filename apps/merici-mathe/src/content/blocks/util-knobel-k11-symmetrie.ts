// Hilfen für knobel-k11-symmetrie (knobel-k11-2-funktionen.ts): Terme mit bekannter Symmetrie erzeugen, Zuordnen,
// Begründung als Auswahl, Hochzahl gesucht (Zahlenlücken mit Bedingung).

import type { Content, Level, NumberGap, Rng, Step } from "../types";
import { num, pick, pickOne, retry, S, sample, shuffle, text, wl } from "./util-knobel-k11";

type Cls = "even" | "odd" | "none";
const IDX: Record<Cls, number> = { even: 0, odd: 1, none: 2 };
const RIGHT = ["achsensymmetrisch zur y-Achse", "punktsymmetrisch zum Ursprung", "keine Symmetrie"];
const NAMES = ["f", "g", "h", "k", "p"];


/** Symmetrie einer Funktion durch Einsetzen (Selbstkontrolle des Generators) */
function classOf(f: (x: number) => number): Cls {
  const xs = [0.7, 1.9, 2.6];
  const even = xs.every((x) => Math.abs(f(x) - f(-x)) < 1e-9 * (1 + Math.abs(f(x))));
  const odd = xs.every((x) => Math.abs(f(x) + f(-x)) < 1e-9 * (1 + Math.abs(f(x))));
  if (even && odd) throw new Error("Nullfunktion");
  return even ? "even" : odd ? "odd" : "none";
}


interface Item {
  name: string;
  txt: string;
  cls: Cls;
  /** Summe: Hochzahlen; Produkt: Klassen der Faktoren */
  exps?: number[];
  factors?: [Cls, Cls];
  /** Glied mit Konstante oder negativer Hochzahl */
  special?: boolean;
  trap?: string;
  /** ausmultipliziert (Produkt ohne symmetrische Faktoren) */
  expanded?: string;
}

// ---------------------------------------------------------------------------
// Produkte (Stufe 3)

type PType = "EE" | "OO" | "EO" | "NE" | "NO" | "NN" | "TRAP";
const EVEN_F = ["x² + 1", "x² − 4", "x⁴ − 1", "x⁴ + 2x²", "x²", "x⁴ + 3", "x² + 5", "x⁶ − x²"];
const ODD_F = ["x", "x³", "x³ − x", "x³ + 4x", "x⁵ + x", "x³ − 9x", "x⁵ − x³ + x"];
const NONE_F = ["x + 2", "x − 3", "x² + x", "x² − x", "x³ + 1", "x³ − 2x²", "x + 5"];

const FUNC: Record<string, (x: number) => number> = {
  "x² + 1": (x) => x * x + 1, "x² − 4": (x) => x * x - 4, "x⁴ − 1": (x) => x ** 4 - 1, "x⁴ + 2x²": (x) => x ** 4 + 2 * x * x, "x²": (x) => x * x,
  "x⁴ + 3": (x) => x ** 4 + 3, "x² + 5": (x) => x * x + 5, "x⁶ − x²": (x) => x ** 6 - x * x,
  "x": (x) => x, "x³": (x) => x ** 3, "x³ − x": (x) => x ** 3 - x, "x³ + 4x": (x) => x ** 3 + 4 * x, "x⁵ + x": (x) => x ** 5 + x, "x³ − 9x": (x) => x ** 3 - 9 * x,
  "x⁵ − x³ + x": (x) => x ** 5 - x ** 3 + x,
  "x + 2": (x) => x + 2, "x − 3": (x) => x - 3, "x² + x": (x) => x * x + x, "x² − x": (x) => x * x - x, "x³ + 1": (x) => x ** 3 + 1, "x³ − 2x²": (x) => x ** 3 - 2 * x * x, "x + 5": (x) => x + 5,
};
const wrap = (f: string) => (/[+−]/.test(f.replace(/^−/, "")) ? `(${f})` : f);

function makeProduct(rng: Rng, type: PType, name: string): Item {
  const pickF = (c: Cls) => pick(rng, c === "even" ? EVEN_F : c === "odd" ? ODD_F : NONE_F);
  const hasSum = (f: string) => /[+−]/.test(f.replace(/^−/, ""));
  return retry(() => {
    let f1: string, f2: string, factors: [Cls, Cls] | undefined, trap: string | undefined, expanded: string | undefined;
    let fn: (x: number) => number;
    if (type === "TRAP") {
      const k = pick(rng, [2, 3, 4, 5]);
      const options: [string, string, string, (x: number) => number][] = [
        [`x + ${k}`, `x − ${k}`, `x² − ${k * k}`, (x) => x * x - k * k],
        ["x² + x", "x² − x", "x⁴ − x²", (x) => x ** 4 - x * x],
        ["x³ + x²", "x³ − x²", "x⁶ − x⁴", (x) => x ** 6 - x ** 4],
      ];
      [f1, f2, trap, fn] = pick(rng, options);
    } else if (type === "NN") {
      const a = pick(rng, [1, 2, 3]), b = pick(rng, [4, 5, 6]);
      f1 = `x + ${a}`; f2 = `x + ${b}`;
      expanded = `x² + ${a + b}x + ${a * b}`;
      fn = (x) => (x + a) * (x + b);
    } else {
      const pairs: Partial<Record<PType, [Cls, Cls]>> = { EE: ["even", "even"], OO: ["odd", "odd"], EO: ["even", "odd"], NE: ["none", "even"], NO: ["none", "odd"] };
      const [c1, c2] = pairs[type]!;
      f1 = pickF(c1); f2 = pickF(c2);
      if (f1 === f2) return null;
      const g1 = FUNC[f1], g2 = FUNC[f2];
      fn = (x) => g1(x) * g2(x);
      factors = c1 !== "none" && c2 !== "none" ? [c1, c2] : undefined;
    }
    if (!hasSum(f1) && !hasSum(f2)) return null;
    if (rng() < 0.5) { [f1, f2] = [f2, f1]; if (factors) factors = [factors[1], factors[0]]; }
    return { name, txt: `${wrap(f1)} · ${wrap(f2)}`, cls: classOf(fn), factors, trap, expanded } as Item;
  });
}

// ---------------------------------------------------------------------------
// Texte

const PREMISE: Record<Cls, string> = {
  even: "Alle Hochzahlen sind gerade, keine ist ungerade.",
  odd: "Alle Hochzahlen sind ungerade, keine ist gerade.",
  none: "Es kommen gerade und ungerade Hochzahlen vor.",
};
const conclusion = (c: Cls, nm: string) =>
  c === "even" ? `Deshalb gilt ${nm}(−x) = ${nm}(x): achsensymmetrisch.` : c === "odd" ? `Deshalb gilt ${nm}(−x) = −${nm}(x): punktsymmetrisch.` : "Deshalb gilt keins von beiden: keine Symmetrie.";
const ORDER: Cls[] = ["even", "odd", "none"];

const reasonLine = (it: Item): string => {
  if (it.trap) return `Beide Faktoren haben keine Symmetrie. Ausmultipliziert ergibt sich ${it.trap} mit nur geraden Hochzahlen, also gilt ${it.name}(−x) = ${it.name}(x).`;
  if (it.expanded) return `Beide Faktoren haben keine Symmetrie. Ausmultipliziert ergibt sich ${it.expanded} mit gerader und ungerader Hochzahl, also keine Symmetrie.`;
  if (it.factors) {
    const [p, q] = it.factors;
    if (p === q && p === "even") return `Beide Faktoren ändern sich bei −x nicht, also auch das Produkt nicht: achsensymmetrisch.`;
    if (p === q) return `Bei −x wechselt jeder der beiden Faktoren sein Vorzeichen. Zwei Vorzeichenwechsel heben sich auf: achsensymmetrisch.`;
    return `Bei −x wechselt nur ein Faktor sein Vorzeichen, das Produkt also auch: punktsymmetrisch.`;
  }
  if (it.exps) {
    if (it.cls === "even") return `Alle Hochzahlen sind gerade${it.special ? " (eine Konstante gehört zu x⁰)" : ""}, also ist ${it.name}(−x) = ${it.name}(x): achsensymmetrisch.`;
    if (it.cls === "odd") return `Alle Hochzahlen sind ungerade, also ist ${it.name}(−x) = −${it.name}(x): punktsymmetrisch.`;
    return `Gerade und ungerade Hochzahlen sind gemischt${it.special && it.exps.includes(0) ? " (die Konstante gehört zu x⁰)" : ""}, also gilt keine der beiden Gleichungen: keine Symmetrie.`;
  }
  return `Ein Faktor hat keine Symmetrie. Dadurch gilt für das Produkt weder ${it.name}(−x) = ${it.name}(x) noch ${it.name}(−x) = −${it.name}(x).`;
};

// ---------------------------------------------------------------------------
// Schritte

function matchStep(level: Level, items: Item[]): Step {
  const left = items.map((it) => `${it.name}(x) = ${it.txt}`);
  const mistakes: { left: number; right: number; message: string; row: number }[] = [];
  items.forEach((it, i) => {
    [0, 1, 2].filter((r) => r !== IDX[it.cls]).forEach((r) => {
      const base = r === 0 ? "Setze x = 2 und x = −2 ein. Kommt wirklich derselbe Wert heraus?"
        : r === 1 ? "Setze x = 2 und x = −2 ein. Haben die beiden Werte wirklich entgegengesetzte Vorzeichen?"
          : "Setze x = 2 und x = −2 ein. Hängen die beiden Werte wirklich nicht zusammen?";
      const extra = it.factors || it.trap || it.expanded || !it.exps ? " Prüfe, wie sich jeder Faktor bei −x verhält und was das Produkt daraus macht."
        : it.special ? " Beachte: Eine Konstante gehört zu x⁰, und x⁻² ist 1 durch x²." : "";
      mistakes.push({ left: i, right: r, message: base + extra, row: i });
    });
  });
  const intro = level === 3
    ? "Prüfe jeden Faktor einzeln und denke daran: Zwei Faktoren ohne Symmetrie können trotzdem ein symmetrisches Produkt ergeben."
    : "Prüfe jeden Faktor einzeln: Wie verhält er sich, wenn du x durch −x ersetzt? Ausmultiplizieren geht auch, ist aber nicht nötig.";
  return S("Ordne jedem Term zu, welche Symmetrie sein Graph hat. Rechne dazu so wenig wie möglich.",
    [text(intro), { t: "match", left, right: RIGHT, answer: items.map((it) => IDX[it.cls]), mistakes }],
    "Ersetze x durch −x. Wie verändert sich jeder Faktor, und was folgt für das Produkt?",
    "Setze eine Zahl wie 2 und ihr Gegenteil −2 ein und vergleiche die beiden Ergebnisse.",
    items.map((it) => wl(`${it.name}(x)`, reasonLine(it))));
}

function reasonStep(rng: Rng, it: Item): Step {
  const nm = it.name;
  const wrongPremiseMsg = "Schau noch einmal auf die Hochzahlen im Term. Welche kommen wirklich vor?";
  const wrongRuleMsg = "Die Hochzahlen hast du richtig beurteilt. Prüfe aber, was beim Einsetzen von −x passiert: Bleibt der Wert gleich, oder ändert sich das Vorzeichen?";
  if (it.factors) {
    const [p, q] = it.factors;
    const prem = p === q ? (p === "even" ? "Beide Faktoren sind achsensymmetrisch." : "Beide Faktoren sind punktsymmetrisch.") : "Ein Faktor ist achsensymmetrisch, der andere punktsymmetrisch.";
    const concl = (c: Cls) => c === "even" ? "Das Produkt ist achsensymmetrisch zur y-Achse." : c === "odd" ? "Das Produkt ist punktsymmetrisch zum Ursprung." : "Das Produkt hat weder die eine noch die andere.";
    const others = ORDER.filter((c) => c !== it.cls);
    const wrong: [string, string][] = [
      [`${prem} ${concl(others[0])}`, "Überlege, was mit dem Produkt passiert, wenn x durch −x ersetzt wird. Wie wirkt jeder der beiden Faktoren?"],
      [`${prem} ${concl(others[1])}`, "Überlege, was mit dem Produkt passiert, wenn x durch −x ersetzt wird. Wie wirkt jeder der beiden Faktoren?"],
      ["Man muss erst ausmultiplizieren. Davor lässt sich über die Symmetrie des Produkts leider nichts sagen.", "Ausmultiplizieren führt zum Ziel, es geht aber auch ohne: Wie verhält sich jeder Faktor bei −x?"],
    ];
    const correct = `${prem} ${concl(it.cls)}`;
    return S(`Welche Begründung passt zum Graphen von ${nm}(x) = ${it.txt}?`, [pickOne(rng, correct, wrong, 0)],
      "Zerlege das Produkt in seine zwei Faktoren. Wie verhält sich jeder von ihnen bei −x?",
      "Bei −x bleibt ein achsensymmetrischer Faktor gleich, ein punktsymmetrischer wechselt das Vorzeichen. Was folgt für das Produkt?",
      [wl("Faktoren prüfen", reasonLine(it))]);
  }
  const X = it.cls;
  const Y = ORDER[(ORDER.indexOf(X) + 1) % 3], Z = ORDER[(ORDER.indexOf(X) + 2) % 3];
  const opt = (premise: Cls, concl: Cls) => `${PREMISE[premise]} ${conclusion(concl, nm)}`;
  const wrong: [string, string][] = [[opt(X, Y), wrongRuleMsg], [opt(Y, Y), wrongPremiseMsg], [opt(Z, Z), wrongPremiseMsg]];
  return S(`Welche Begründung passt zum Graphen von ${nm}(x) = ${it.txt}?`, [pickOne(rng, opt(X, X), wrong, 0)],
    "Schau auf die Hochzahlen der einzelnen Glieder: gerade, ungerade oder gemischt? Was folgt daraus beim Einsetzen von −x?",
    "Eine gerade Hochzahl macht aus (−x) wieder ein positives x, eine ungerade nicht. Was bedeutet das für den ganzen Term?",
    [wl("Begründung", reasonLine(it))]);
}

// ---------------------------------------------------------------------------
// Hochzahl gesucht

const SYMWORD: Record<Cls, string> = { even: "achsensymmetrisch zur y-Achse", odd: "punktsymmetrisch zum Ursprung", none: "weder achsensymmetrisch noch punktsymmetrisch" };

function exponentStep(level: Level, rng: Rng): Step {
  const nm = pick(rng, ["r", "s", "u", "v", "w"]); // Namen, die in den Schritten davor nicht vorkommen
  const lo = level === 2 ? 1 : 2;
  const range = Array.from({ length: 9 - lo + 1 }, (_, i) => lo + i);
  let txt: string, target: Cls, needEven: boolean, why: string, hint: string, hintRetry: string;
  {
    const c = pick(rng, [2, 3, 4]);
    const f1Odd = rng() < 0.5;
    const f1 = pick(rng, f1Odd ? ["x", "x³", "x³ − x", "x³ + 4x"] : ["x²", "x² + 1", "x⁴ − 1", "x² − 4"]);
    const sym: Cls = f1Odd ? "even" : "odd";
    target = rng() < 0.4 ? "none" : sym;
    txt = `${wrap(f1)} · (xⁿ − ${c}x)`;
    needEven = target === "none";
    hint = "Der erste Faktor steht fest. Für welche Hochzahl n hat der zweite Faktor eine Symmetrie, für welche nicht?";
    hintRetry = "Teste einen Wert für n: Wie verhält sich der zweite Faktor bei −x, und was folgt daraus für das Produkt?";
    why = needEven
      ? `Bei gerader Hochzahl ist xⁿ achsensymmetrisch, −${c}x aber punktsymmetrisch. Der zweite Faktor hat dann keine Symmetrie, also auch das Produkt nicht.`
      : `Bei ungerader Hochzahl sind xⁿ und −${c}x punktsymmetrisch, also auch der zweite Faktor. Mit dem ${f1Odd ? "punktsymmetrischen" : "achsensymmetrischen"} ersten Faktor ist das Produkt ${f1Odd ? "achsensymmetrisch" : "punktsymmetrisch"}.`;
  }
  const good = range.filter((n) => (n % 2 === 0) === needEven);
  const accept = good.map((n) => `x = ${n}`).join(" or ");
  const msg = "Bei diesem n hat der Graph eine andere Symmetrie. Ersetze x durch −x und vergleiche.";
  const ex = sample(rng, good, 2);
  const gap = (v: number): NumberGap => num(v, { width: 2, signed: false, decimal: false, accept, distinct: "n", acceptMessage: msg });
  return S(`Für welche natürlichen Zahlen n von ${lo} bis 9 ist der Graph von ${nm} ${SYMWORD[target]}?`,
    [text(`${nm}(x) = ${txt}`), text("Nenne zwei verschiedene Werte. n = ", gap(ex[0]), "  und  n = ", gap(ex[1]))],
    hint, hintRetry,
    [wl("Symmetrie prüfen", why), wl("Passende Werte", `Passend sind alle diese Zahlen von ${lo} bis 9. Du brauchtest nur zwei davon.`, undefined, [good.join(", ")])]);
}

// ---------------------------------------------------------------------------

export function symmetrieSteps(level: Level, rng: Rng): Step[] {
  const names = shuffle(rng, NAMES);
  const items = retry(() => {
    let types: PType[];
    if (level === 1) types = shuffle(rng, ["EE", "OO", "EO", pick(rng, ["EE", "OO", "EO"] as PType[]), "NE"] as PType[]);
    else if (level === 2) types = shuffle(rng, [pick(rng, ["EE", "OO", "EO"] as PType[]), pick(rng, ["NE", "NO"] as PType[]), "NN", ...sample(rng, ["EE", "OO", "EO", "NE", "NO"] as PType[], 2)]);
    else types = shuffle(rng, [pick(rng, ["EE", "OO", "EO"] as PType[]), pick(rng, ["NE", "NO", "NN"] as PType[]), "TRAP", ...sample(rng, ["EE", "OO", "EO", "NE", "NO", "NN", "TRAP"] as PType[], 2)]);
    const list = types.map((tp, i) => makeProduct(rng, tp, names[i]));
    if (new Set(list.map((x) => x.txt.split(" · ").sort().join("|"))).size < 5) return null;
    if (new Set(list.map((x) => x.cls)).size < (level === 1 ? 2 : 3)) return null;
    if (!list.some((x) => x.factors)) return null;
    return list;
  });
  // Das Produkt der Begründungsfrage steht nicht in der Zuordnung, sonst wäre dort eine Zeile schon gelöst
  const key = (x: Item) => x.txt.split(" · ").sort().join("|");
  const used = new Set(items.map(key));
  const extra = retry(() => {
    const it = makeProduct(rng, pick(rng, ["EE", "OO", "EO"] as PType[]), "q");
    return used.has(key(it)) ? null : it;
  });
  const steps = [reasonStep(rng, extra), matchStep(level, items)];
  if (level >= 2) steps.push(exponentStep(3, rng));
  return steps;
}

// ---------------------------------------------------------------------------
// Der Symmetrie-Partner: zu einem unsymmetrischen Faktor den zweiten suchen

const lin = (v: number, name = "x") => (v === 0 ? "" : `${v < 0 ? "−" : "+"} ${Math.abs(v) === 1 && name ? "" : Math.abs(v)}${name}`);

/** Stufe 1: zu x² + kx zwei verschiedene Partner, einmal achsen- und einmal punktsymmetrisch */
function zweiPartner(rng: Rng): Step {
  const k = pick(rng, [1, 2, 3, 4, 5, -1, -2, -3, -4, -5]);
  const c = pick(rng, [2, 3]);
  const d = pick(rng, [1, 2, 3]);
  const factor = `x² ${lin(k)}`;
  const gap = (v: number): NumberGap => num(v, { width: 3, decimal: false, mistakes: [{ value: -v, message: "Setze x = 1 und x = −1 ein und vergleiche die beiden Werte.", row: 0 }] });
  const graph: Content = { t: "coord", xMin: -5, xMax: 5, yMin: -60, yMax: 60, yStep: 20, graphs: [{ fn: `(x^2+(${k})*x)*(${d}*x^2+(${-d * k})*x)`, label: "q" }, { fn: `(x^2+(${k})*x)*(${c}*x+(${-c * k}))`, label: "r" }] };
  return S("Finde zwei Partner: q soll achsensymmetrisch zur y-Achse sein, r punktsymmetrisch zum Ursprung.",
    [text("Der erste Faktor allein hat keine Symmetrie. Mit dem passenden Partner bekommt das Produkt eine."),
      text(`q(x) = (${factor}) · (${d === 1 ? "" : d}x² + `, gap(-d * k), "x)"),
      text(`r(x) = (${factor}) · (${c}x + `, gap(-c * k), ")")],
    "Was geschieht mit dem ersten Faktor, wenn du x durch −x ersetzt?",
    "Klammere aus dem ersten Faktor x aus. Welcher Linearfaktor braucht dann noch ein Gegenstück?",
    [wl("Ausklammern", "Der erste Faktor ist x mal ein Linearfaktor. Zum Linearfaktor gehört ein Gegenstück mit geändertem Vorzeichen.", undefined, [`${factor} = x · (x ${lin(k, "")})`, `(x ${lin(k, "")}) · (x ${lin(-k, "")}) = x² − ${k * k}`]),
      { ...wl("Ergebnis", "Bei q kommt das x zweimal vor, also nur gerade Hochzahlen. Bei r kommt es einmal vor, also nur ungerade.", undefined, [`q(x) = ${d === 1 ? "" : `${d} · `}x² · (x² − ${k * k})`, `r(x) = ${c} · x · (x² − ${k * k})`]), show: [graph] }]);
}

function partnerStep(level: Level, rng: Rng): Step {
  if (level === 1) return zweiPartner(rng);
  const k = pick(rng, [2, 3, 4, 5, -2, -3, -4, -5]);
  const q = pick(rng, [1, 2, 3, 4, 5, 6, -2, -3, -4]);
  const pm = pick(rng, [1, 2, 3, 4, -1, -2, -3, -5]);
  const punkt = level === 3;
  const factor = level === 2 ? `x² ${lin(pm)} ${lin(q, "")}` : `x ${lin(k, "")}`;
  const fn = level === 2 ? `(x^2+(${pm})*x+(${q}))*(x^2+(${-pm})*x+(${q}))` : punkt ? `(x+(${k}))*(x^2+(${-k})*x)` : `(x+(${k}))*(x+(${-k}))`;
  const word = punkt ? "punktsymmetrisch zum Ursprung" : "achsensymmetrisch zur y-Achse";
  const gap = (v: number, hint: string): NumberGap => num(v, { width: 3, decimal: false, mistakes: v !== 0 ? [{ value: -v, message: hint, row: 0 }] : [] });
  const merk = "Setze eine Zahl und ihr Gegenteil ein, zum Beispiel x = 1 und x = −1. Passen die Werte?";
  const content: Content[] = [text(`Der erste Faktor allein hat keine Symmetrie. Trotzdem soll das Produkt ${word} sein.`)];
  content.push(text(`q(x) = (${factor}) · (x² + `, gap(level === 2 ? -pm : -k, merk), "x + ", gap(level === 2 ? q : 0, merk), ")"));
  const graph: Content = { t: "coord", xMin: -5, xMax: 5, yMin: -30, yMax: 30, yStep: 10, graphs: [{ fn, label: "q" }] };
  return S(`Finde den Partner: Welcher zweite Faktor macht das Produkt ${word}?`, content,
    "Was geschieht mit dem ersten Faktor, wenn du x durch −x ersetzt?",
    "Vergleiche den ersten Faktor mit sich selbst bei −x. Was müsste der zweite Faktor davon enthalten?",
    [wl("Idee", punkt
      ? "Ein punktsymmetrisches Produkt braucht nur ungerade Hochzahlen. Der Partner enthält den Faktor x mal den ersten Faktor mit geändertem Vorzeichen."
      : "Ersetzt man x durch −x, sollen die beiden Faktoren nur ihre Plätze tauschen. Der Partner ist also der erste Faktor mit −x statt x, eventuell mit geändertem Vorzeichen."),
      { ...wl("Ergebnis", "Ausmultipliziert bleiben nur die passenden Hochzahlen übrig. Das Bild zeigt die Symmetrie.", undefined, [level === 2 ? `q(x) = (x² ${lin(pm)} ${lin(q, "")}) · (x² ${lin(-pm)} ${lin(q, "")})` : punkt ? `q(x) = (x ${lin(k, "")}) · (x² ${lin(-k)}) = x³ − ${k * k}x` : `q(x) = (x ${lin(k, "")}) · (x ${lin(-k, "")}) = x² − ${k * k}`]), show: [graph] }]);
}

export function symmetriePartnerSteps(level: Level, rng: Rng): Step[] {
  const names = shuffle(rng, NAMES);
  const items = retry(() => {
    let types: PType[];
    if (level === 1) types = shuffle(rng, ["EE", "OO", "EO", pick(rng, ["EE", "OO", "EO"] as PType[]), "NE"] as PType[]);
    else if (level === 2) types = shuffle(rng, [pick(rng, ["EE", "OO", "EO"] as PType[]), pick(rng, ["NE", "NO"] as PType[]), "NN", ...sample(rng, ["EE", "OO", "EO", "NE", "NO"] as PType[], 2)]);
    else types = shuffle(rng, [pick(rng, ["EE", "OO", "EO"] as PType[]), pick(rng, ["NE", "NO", "NN"] as PType[]), "TRAP", ...sample(rng, ["EE", "OO", "EO", "NE", "NO", "NN", "TRAP"] as PType[], 2)]);
    const list = types.map((tp, i) => makeProduct(rng, tp, names[i]));
    if (new Set(list.map((x) => x.txt.split(" · ").sort().join("|"))).size < 5) return null;
    if (new Set(list.map((x) => x.cls)).size < (level === 1 ? 2 : 3)) return null;
    return list;
  });
  const steps = [partnerStep(level, rng), matchStep(level, items)];
  if (level >= 2) steps.push(exponentStep(3, rng));
  return steps;
}
