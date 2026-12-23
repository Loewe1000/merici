// Klasse 6 · Kapitel 2 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Addieren und Subtrahieren von Brüchen
// und Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft, Begründungen
// sind eine Auswahl mit eigener Rückmeldung je falscher Option (keine freie Begründung).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, Rng, Step } from "../types";
import { figure, poly, txt } from "./util-f6-k3";
import { choiceM, ex, num, Q, qi, qs, sub, val } from "./util-f7-k3b";
import type { Q as QT } from "./util-f7-k3b";
import { add as qadd } from "./util-f7-k3b";
import { coin, type Draft, fmt, mk as mk0, NAMES7, pick, randInt, retry, sample, shuffle, step as step0, table, text } from "./util-f7-k3a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];

const d2 = (x: number) => Number(x.toFixed(2));

/** Fehlerhinweis mit eigenem „So kommst du weiter“ (sonst setzt die App einen allgemeinen Satz ein) */
const mk = (value: number, message: string, next = "Rechne die Aufgabe noch einmal Schritt für Schritt und vergleiche mit deiner Zahl."): Mistake => ({ ...mk0(value, message), next });
/** Auswahlfelder: jede falsche Option bekommt ein „So kommst du weiter“ */
function nextFor(c: unknown, next: string): unknown {
  if (Array.isArray(c)) return c.map((x) => nextFor(x, next));
  if (!c || typeof c !== "object") return c;
  const o = c as Record<string, unknown>;
  if ((o.t === "choice" || o.gap === "select") && Array.isArray(o.mistakes)) {
    return { ...o, mistakes: (o.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? next })) };
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(o)) out[key] = nextFor(value, next);
  return out;
}
const step = (instruction: string, content: Content[], hint: string, explanation: string, next = "Prüfe jede Aussage an den Zahlen, die du in den Schritten davor berechnet hast."): Step => {
  const st = step0(instruction, content, hint, explanation);
  return { ...st, content: nextFor(st.content, next) as Content[] };
};
/** Vermutung ohne Wertung: jede Wahl zählt. `richtig` ist die zutreffende Antwort, sie steht bei „Lösung zeigen“ und im Lösungsweg. */
const guess = (question: string, options: string[], richtig: number, content: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${question}`,
  content: [...content, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler. Gleich prüfst du sie.",
});
const money = (x: number) => { const v = d2(x); return Number.isInteger(v) ? `${fmt(v)} €` : `${v.toFixed(2).replace(".", ",")} €`; };

/** Bruch als Lücke: Zähler und Nenner, vollständig gekürzt (Anmerkung bei nicht gekürztem Wert), ganze Zahl als Zahlenlücke */
function fgap(q: QT, wrongNum: [number, string][] = [], wrongDen: [number, string][] = []): Inline {
  if (q.d === 1) return num(q.n, { width: 2 });
  return {
    frac: {
      num: num(q.n, { width: 2, mistakes: wrongNum.map(([v, m]) => mk(v, m)) }),
      den: num(q.d, { width: 2, mistakes: wrongDen.map(([v, m]) => mk(v, m)) }),
      reduce: "remark",
    },
  };
}
/** Bruch zum Anzeigen (ohne Lücke) */
const fshow = (q: QT): Inline => (q.d === 1 ? String(q.n) : { frac: { num: q.n, den: q.d } });
const NO_ADD = "Zähler und Nenner dürfen nicht einzeln addiert werden. Mache die Brüche erst gleichnamig.";

// ===========================================================================
// knobel-bruchmauer: Die Bruchmauer

/** Mauer als Tabelle: rows[0] = Spitze (1 Stein) bis rows[n−1] = unterste Reihe (n Steine) */
function wall(rows: Inline[][]): Content {
  const n = rows.length;
  const cols = 2 * n - 1;
  return {
    t: "table",
    wall: true,
    rows: rows.map((bricks, r) => {
      const line: Inline[][] = Array.from({ length: cols }, () => [""]);
      bricks.forEach((brick, k) => { line[n - 1 - r + 2 * k] = [brick]; });
      return line;
    }),
  };
}
/** alle Reihen aus der untersten Reihe, Spitze zuerst */
function wallRows(bottom: QT[]): QT[][] {
  const rows: QT[][] = [bottom];
  while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((x, i) => qadd(rows[0][i], x)));
  return rows;
}

/** größte Spitze bei beliebiger Anordnung der unteren Steine: die größten Steine gehören in die Mitte */
function bestPeak(b: QT[]): QT {
  const sorted = [...b].sort((x, y) => y.n / y.d - x.n / x.d);
  const sum = b.reduce((acc, q) => qadd(acc, q), Q(0));
  return b.length === 3 ? qadd(sum, sorted[0]) : [sorted[0], sorted[1], sorted[0], sorted[1]].reduce((acc, q) => qadd(acc, q), sum);
}

function bruchmauer(level: Level, rng: Rng): Draft {
  const decimal = level === 3;
  const stones = decimal ? 4 : 3;
  const unknown = level === 1 ? -1 : randInt(rng, 0, stones - 1);
  const dens = level === 1 ? [2, 3, 4, 6] : [2, 3, 4, 5, 6, 8, 10, 12];
  const bottom = retry(() => {
    const b: QT[] = [];
    for (let i = 0; i < stones; i++) {
      if (decimal) b.push(Q(randInt(rng, 1, 19) * 5, 100));
      else {
        const d = pick(rng, dens);
        const n = randInt(rng, 1, d - 1);
        b.push(Q(n, d));
      }
    }
    if (!decimal) {
      if (b.some((q) => q.d === 1)) return null;
      if (b.slice(1).some((q, i) => q.d === b[i].d)) return null; // benachbarte Nenner verschieden
      if (new Set(b.map((q) => q.n / q.d)).size < stones) return null;
    } else if (new Set(b.map((q) => q.n / q.d)).size < stones) return null;
    const rows = wallRows(b);
    const peak = rows[0][0];
    if (peak.n / peak.d > (decimal ? 4 : 3) || peak.d === 1) return null;
    if (!decimal && rows.slice(1).some((row) => row.some((q) => q.d === 1))) return null;
    // Umordnen muss noch etwas bringen und eine lesbare Spitze geben
    const best = bestPeak(b);
    if (best.d === 1 || best.d > 120 || (best.n === peak.n && best.d === peak.d)) return null;
    return b;
  });
  const rows = wallRows(bottom);
  const sty = decimal ? "dec" : "frac";
  const showBrick = (q: QT): Inline => (decimal ? qs(q, "dec") : fshow(q));
  const gapBrick = (q: QT, below?: [QT, QT]): Inline => {
    if (decimal) return num(val(q), { decimal: true, width: 5 });
    if (!below) return fgap(q);
    const wn = below[0].n + below[1].n;
    const wd = below[0].d + below[1].d;
    return fgap(q, wn !== q.n ? [[wn, NO_ADD]] : [], wd !== q.d ? [[wd, NO_ADD]] : []);
  };
  const n = stones;
  const grid: Inline[][] = rows.map((row, r) => row.map((q, k) => {
    if (r === 0) return level === 1 ? gapBrick(q, [rows[1][0], rows[1][1]]) : showBrick(q);
    if (r === n - 1) return k === unknown ? gapBrick(q) : showBrick(q);
    return gapBrick(q, [rows[r + 1][k], rows[r + 1][k + 1]]);
  }));
  const peak = rows[0][0];
  const hole = unknown >= 0 ? bottom[unknown] : null;
  const sumLines = rows.slice(0, -1).reverse().map((row, i) => {
    const below = rows[rows.length - 1 - i];
    return row.map((q, k) => `${qs(below[k], sty)} + ${qs(below[k + 1], sty)} = ${qs(q, sty)}`).join(" und ");
  });
  const weights = decimal ? [1, 3, 3, 1] : [1, 2, 1];
  const times = unknown >= 0 ? weights[unknown] : 1;
  const knownList = bottom.map((q, k) => (k === unknown ? null : qs(q, sty))).filter((x): x is string => !!x);
  const knownSentence = `${knownList.slice(0, -1).join(", ")} und ${knownList[knownList.length - 1]}`;
  const knownParts = bottom.map((q, k) => (k === unknown ? null : { q, w: weights[k] })).filter((x): x is { q: QT; w: number } => !!x);
  const restSum = knownParts.reduce((acc, p) => qadd(acc, Q(p.q.n * p.w, p.q.d)), Q(0));
  const afterRest = unknown >= 0 ? sub(peak, restSum) : Q(0);
  const knownText = knownParts.map((p) => (p.w === 1 ? qs(p.q, sty) : `${p.w} · ${qs(p.q, sty)}`)).join(" + ");
  const intro = level === 1
    ? "Jeder Stein ist die Summe der zwei Steine darunter. Brüche größer als 1 schreibst du als unechten Bruch."
    : decimal
      ? "Jeder Stein ist die Summe der zwei Steine darunter. In der untersten Reihe fehlt ein Stein, oben steht die Spitze."
      : "Jeder Stein ist die Summe der zwei Steine darunter. In der untersten Reihe fehlt ein Stein, oben steht die Spitze. Brüche größer als 1 schreibst du als unechten Bruch.";
  const instruction = level === 1 ? "Ergänze die ganze Mauer." : "Finde den fehlenden Stein und ergänze die ganze Mauer.";
  const hint = level === 1
    ? `Der Stein über ${qs(bottom[0], sty)} und ${qs(bottom[1], sty)} ist ihre Summe. Welchen gemeinsamen Nenner haben die beiden Brüche?`
    : `Unten stehen ${knownSentence}, ein Stein fehlt. Oben steht ${qs(peak, sty)}. In wie vielen Steinen darüber steckt der fehlende Stein?`;
  const hintRetry = level === 1
    ? "Mache beide Brüche gleichnamig, bevor du die Zähler addierst."
    : "Wie oft steckt der fehlende Stein in der Spitze? Ziehe dann alle bekannten Anteile von der Spitze ab.";
  const explanation = level === 1
    ? `Jeder Stein ist die Summe der beiden Steine darunter.;\n${sumLines.join(";\n")}`
    : `${times === 1 ? "Der fehlende Stein zählt in der Spitze einmal mit." : `Der fehlende Stein zählt in der Spitze ${times}-mal mit, weil von der Spitze ${times} Wege zu ihm führen.`};\n${knownText} + ${times === 1 ? "" : `${times} · `}Lücke = ${qs(peak, sty)}.;\nDie bekannten Anteile ergeben zusammen ${qs(restSum, sty)}, also ${qs(peak, sty)} − ${qs(restSum, sty)} = ${qs(afterRest, sty)}.;\n${times === 1 ? `Der fehlende Stein ist ${qs(hole!, sty)}.` : `Der fehlende Stein ist ${qs(afterRest, sty)} : ${times} = ${qs(hole!, sty)}.`};\n${sumLines.join(";\n")}`;
  const best = bestPeak(bottom);
  const sorted = [...bottom].sort((x, y) => y.n / y.d - x.n / x.d);
  const total = bottom.reduce((acc, q) => qadd(acc, q), Q(0));
  const list = bottom.map((q) => qs(q, sty)).join(", ");
  const bestGap: Inline = decimal ? num(val(best), { decimal: true, width: 6, mistakes: [mk(val(peak), "Das ist die Spitze der jetzigen Mauer. Lege die Steine anders.")] })
    : fgap(best, best.n !== total.n ? [[total.n, "Die Spitze ist nicht einfach die Summe der unteren Steine. Ein Stein zählt öfter."]] : []);
  return {
    intro: [text(intro)],
    steps: [
      { ...step(instruction, [wall(grid)], hint, explanation), hintRetry },
      guess("Bleibt die Spitze gleich, wenn du die unteren Steine vertauschst?", ["Ja, die Summe bleibt ja gleich", "Nein, die Spitze kann sich ändern"], 1),
      { ...step(`Die Steine ${list} dürfen unten in beliebiger Reihenfolge liegen. Wie groß kann die Spitze höchstens werden?`,
        [text("Die größte Spitze ist ", bestGap, ".")],
        "Welche Plätze unten zählen in der Spitze öfter als die anderen?",
        `${level === 3 ? "Die beiden mittleren Plätze zählen dreimal." : "Der mittlere Platz zählt zweimal."}; Dorthin ${level === 3 ? `gehören die größten Steine ${qs(sorted[0], sty)} und ${qs(sorted[1], sty)}` : `gehört der größte Stein ${qs(sorted[0], sty)}`}.; Die Spitze ist dann ${qs(best, sty)}.`),
        hintRetry: level === 3 ? "Lege probeweise die zwei größten Steine in die Mitte und rechne die Mauer neu." : "Lege probeweise den größten Stein in die Mitte und rechne die Mauer neu." },
    ],
  };
}

// ===========================================================================
// knobel-halbierungstreppe: Immer die Hälfte

interface Story {
  capPre: string; capPost: string; unit: string; actStart: string; actEnd: string; one: string; many: string; dat: string; goal: string;
  sumQ: (n: number) => string; restQ: string; restPre: string; restPost: string;
  tableHead: string; tableQ: string; thresholdQ: (t: string) => string; yes: string; over: string; yes4: string; end: string;
}
const STORIES: Story[] = [
  {
    capPre: "Ein Becher fasst ", capPost: " Liter.", unit: "Liter", actStart: "Du gießt erst", actEnd: "Liter hinein und dann immer halb so viel wie beim Mal davor.", one: "Guss", many: "Güsse", dat: "Güssen", goal: "Füllmenge des Bechers",
    sumQ: (n) => `Gieße ${n} Mal ein. Wie viel Liter sind dann im Becher?`, restQ: "Wie viel Liter passen noch in den Becher?", restPre: "Es passen noch ", restPost: " Liter hinein.",
    tableHead: "Es passen noch (Liter)", tableQ: "Wie viel passt nach 1, 2, 3 … Güssen noch in den Becher? Setze die Tabelle fort.",
    thresholdQ: (t) => `Nach wie vielen Güssen passt zum ersten Mal weniger als ${t} Liter in den Becher?`,
    yes: "Ja. Wenn du lange genug weitergießt, ist der Becher irgendwann genau voll.", over: "Nein. Nach einigen Güssen läuft der Becher über, weil die Summe zu groß wird.",
    yes4: "Ja. Beim vierten Guss ist der Becher genau voll, danach geht es von vorn los.", end: "Deshalb wird der Becher nie genau voll.",
  },
  {
    capPre: "Ein Wanderweg ist ", capPost: " km lang.", unit: "km", actStart: "Du gehst erst", actEnd: "km und dann immer halb so weit wie in der Etappe davor.", one: "Etappe", many: "Etappen", dat: "Etappen", goal: "Länge des Weges",
    sumQ: (n) => `Gehe ${n} Etappen. Wie viele Kilometer bist du dann gegangen?`, restQ: "Wie viele Kilometer fehlen noch bis zum Ziel?", restPre: "Es fehlen noch ", restPost: " km.",
    tableHead: "Es fehlen noch (km)", tableQ: "Wie viele Kilometer fehlen nach 1, 2, 3 … Etappen noch? Setze die Tabelle fort.",
    thresholdQ: (t) => `Nach wie vielen Etappen fehlen zum ersten Mal weniger als ${t} km bis zum Ziel?`,
    yes: "Ja. Wenn du lange genug weitergehst, kommst du irgendwann genau am Ziel an.", over: "Nein. Nach einigen Etappen bist du über das Ziel hinaus, weil die Summe zu groß wird.",
    yes4: "Ja. In der vierten Etappe kommst du genau am Ziel an, danach beginnt ein neuer Weg.", end: "Deshalb kommst du nie genau am Ziel an.",
  },
  {
    capPre: "Ein Blech Kuchen wiegt ", capPost: " kg.", unit: "kg", actStart: "Du isst erst", actEnd: "kg davon und dann immer halb so viel wie bei der Portion davor.", one: "Portion", many: "Portionen", dat: "Portionen", goal: "Menge des Kuchens",
    sumQ: (n) => `Iss ${n} Portionen. Wie viel Kilogramm hast du dann gegessen?`, restQ: "Wie viel Kilogramm Kuchen sind noch übrig?", restPre: "Es sind noch ", restPost: " kg übrig.",
    tableHead: "Es sind noch übrig (kg)", tableQ: "Wie viel Kuchen ist nach 1, 2, 3 … Portionen noch übrig? Setze die Tabelle fort.",
    thresholdQ: (t) => `Nach wie vielen Portionen ist zum ersten Mal weniger als ${t} kg Kuchen übrig?`,
    yes: "Ja. Wenn du lange genug weiterisst, ist der Kuchen irgendwann ganz aufgegessen.", over: "Nein. Nach einigen Portionen hast du mehr gegessen als es gab, weil die Summe zu groß wird.",
    yes4: "Ja. Nach der vierten Portion ist alles gegessen, danach backt man einen neuen Kuchen.", end: "Deshalb ist der Kuchen nie ganz aufgegessen.",
  },
  {
    capPre: "Ein Seil ist ", capPost: " m lang.", unit: "m", actStart: "Du schneidest erst", actEnd: "m davon ab und dann immer halb so viel wie beim Stück davor.", one: "Stück", many: "Stücke", dat: "Stücken", goal: "Länge des Seils",
    sumQ: (n) => `Schneide ${n} Stücke ab. Wie viele Meter hast du dann abgeschnitten?`, restQ: "Wie viele Meter Seil sind noch übrig?", restPre: "Es sind noch ", restPost: " m übrig.",
    tableHead: "Es sind noch übrig (m)", tableQ: "Wie viele Meter Seil sind nach 1, 2, 3 … Stücken noch übrig? Setze die Tabelle fort.",
    thresholdQ: (t) => `Nach wie vielen Stücken ist zum ersten Mal weniger als ${t} m Seil übrig?`,
    yes: "Ja. Wenn du lange genug weiterschneidest, ist das Seil irgendwann ganz abgeschnitten.", over: "Nein. Nach einigen Stücken hast du mehr abgeschnitten als es Seil gab, weil die Summe zu groß wird.",
    yes4: "Ja. Nach dem vierten Stück ist das Seil genau aufgebraucht, danach kommt ein neues Seil.", end: "Deshalb ist das Seil nie ganz abgeschnitten.",
  },
];

function halbierung(level: Level, rng: Rng): Draft {
  const starts: QT[] = level === 1 ? [Q(1, 2), Q(1, 3), Q(1, 4)] : level === 2 ? [Q(1, 4), Q(1, 3), Q(1, 6), Q(1, 5), Q(1, 10), Q(3, 8), Q(3, 10), Q(1, 8)] : [Q(1, 2), Q(1, 4), Q(1, 5), Q(1, 3), Q(1, 10)];
  const s = pick(rng, starts);
  const sty = pick(rng, STORIES);
  const goal = Q(2 * s.n, s.d);
  const term = (k: number) => Q(s.n, s.d * 2 ** k); // k = 0 ist s
  const partial = (k: number) => Array.from({ length: k }, (_, i) => term(i)).reduce(qadd, Q(0)); // Summe der ersten k Summanden
  const restK = (k: number) => sub(goal, partial(k));
  /** Balken: das Ganze, die ersten drei Portionen hintereinander */
  const bar = (): Content => {
    const items: FigureItem[] = [];
    let x = 0;
    for (let k = 0; k < 3; k++) {
      const len = 24 / 2 ** (k + 1);
      items.push(poly([[x, 0], [x + len, 0], [x + len, 3], [x, 3]], { fill: k % 2 ? "coral" : "accent" }), txt([x + len / 2, 1.5], `${k + 1}.`));
      x += len;
    }
    items.push(poly([[0, 0], [24, 0], [24, 3], [0, 3]], {}));
    return figure(items);
  };
  const first = guess("Wie geht es weiter, wenn du immer weitermachst?", ["Irgendwann ist es mehr als das Ganze", "Irgendwann ist es genau das Ganze", "Es bleibt immer etwas übrig"], 2);
  const intro = [text(sty.capPre, qi(goal, "frac"), `${sty.capPost} ${sty.actStart} `, qi(s, "frac"), ` ${sty.actEnd}`)];
  const steps: Step[] = [];
  const reasons = (nSteps: number): Step => {
    const right = "Nein. Jedes Mal wird nur der halbe Rest genommen. Die andere Hälfte bleibt.";
    const wrongA = "Ja. Der Rest wird so winzig, dass er nach vielen Schritten genau 0 ist.";
    const wrongB = "Ja. Unendlich viele Schritte ergeben zusammen mehr als jede Zahl.";
    const wrongC = "Nein. Die Nenner werden so groß, dass man nicht mehr addieren kann.";
    const choose = choiceM(rng, right, [wrongA, wrongB, wrongC], (option) => option === wrongA
      ? "Halbiere eine winzige Zahl. Kommt dabei jemals genau 0 heraus?"
      : option === wrongB ? `Vergleiche deine Summen mit ${qs(goal, "frac")}. Werden sie je größer?`
        : "Auch mit großen Nennern kann man rechnen. Schau auf den Rest.", 4);
    return step(`Du hast ${nSteps} Schritte betrachtet. Kommt man mit immer kleineren Schritten irgendwann genau auf die ${sty.goal}?`, [choose],
      "Was passiert mit dem Rest bei jedem neuen Schritt?",
      `Der Rest wird immer halbiert, aber nie 0.; ${sty.end}`);
  };
  if (level < 3) {
    const n = randInt(rng, level === 1 ? 2 : 3, level === 1 ? 7 : 6);
    const terms = Array.from({ length: n }, (_, i) => term(i));
    const total = partial(n);
    const rest = restK(n);
    const ans1 = fgap(total, [[total.n - 1, "Prüfe noch einmal, ob du alle Summanden gleichnamig gemacht hast."]]);
    const sumLine = ex(...terms.flatMap((q, i): Inline[] => (i ? [" + ", fshow(q)] : [fshow(q)])), " = ", ans1);
    steps.push(first);
    steps.push({ ...step(sty.sumQ(n), [bar(), { t: "text", parts: sumLine }],
      `Der größte Nenner ist ${terms[n - 1].d}. Wie viele Teile von ${terms[n - 1].d} sind die einzelnen Summanden?`,
      `Die Summanden sind ${terms.map((q) => qs(q, "frac")).join(", ")}.; Zusammen sind es ${qs(total, "frac")} ${sty.unit}.`),
      hintRetry: `Schreibe jeden Summanden mit dem Nenner ${terms[n - 1].d}. Zähle dann die Zähler zusammen.` });
    steps.push({ ...step(sty.restQ, [text(sty.restPre, fgap(rest), sty.restPost)],
      `Das Ganze sind ${qs(goal, "frac")} ${sty.unit}. Davon sind ${qs(total, "frac")} ${sty.unit} schon erreicht.`,
      `${qs(goal, "frac")} − ${qs(total, "frac")} = ${qs(rest, "frac")}.; Das ist genauso viel wie beim letzten Schritt.`),
      hintRetry: `Mache ${qs(goal, "frac")} gleichnamig zu ${qs(total, "frac")}. Subtrahiere dann die Zähler.` });
    steps.push(reasons(n));
    return { intro, steps };
  }
  // Stufe 3: ohne zu addieren vorhersagen
  const n = randInt(rng, 8, 10);
  const last = term(n - 1);
  const total = partial(n);
  const tbl = table([`Anzahl ${sty.many}`, sty.tableHead], [1, 2, 3, 4].map((k) => [String(k), fgap(term(k - 1))]));
  steps.push(first);
  steps.push({ ...step(sty.tableQ, [bar(), tbl],
    `Was bleibt nach dem ersten Schritt vom Ganzen ${qs(goal, "frac")} übrig? Und nach dem zweiten?`,
    `Die Reste sind ${[1, 2, 3, 4].map((k) => qs(term(k - 1), "frac")).join(", ")}.; Der Rest ist immer so groß wie der letzte Schritt.`),
    hintRetry: "Rechne immer das Ganze minus alles, was schon weg ist." });
  steps.push({ ...step(`Ohne ${n} Brüche zu addieren: ${sty.sumQ(n)}`, [text("Zusammen ", fgap(total, Number.isInteger(total.d / last.d) ? [[last.n * (total.d / last.d), "Das ist der Rest oder der letzte Schritt. Gefragt ist alles zusammen."]] : []), ` ${sty.unit}.`)],
    "Du kennst das Ganze. Was weißt du nach den ersten Schritten über den Rest?",
    `Nach ${n} Schritten ist der Rest so groß wie der ${n}. Schritt, also ${qs(last, "frac")}.; ${qs(goal, "frac")} − ${qs(last, "frac")} = ${qs(total, "frac")}.`),
    hintRetry: "Setze die Tabelle im Kopf fort: Der Rest halbiert sich. Ziehe ihn dann vom Ganzen ab." });
  steps.push(reasons(n));
  return { intro, steps };
}

// ===========================================================================
// knobel-rundungsfalle: Die Rundungs-Falle

/** verteilt die Summe (in Hundertsteln) auf Zahlen zwischen den Grenzen: Beispiel-Lösung */
function spread(total: number, lows: number[], highs: number[]): number[] {
  const out = [...highs];
  let over = out.reduce((x, y) => x + y, 0) - total;
  for (let i = 0; i < out.length && over > 0; i++) {
    const take = Math.min(over, out[i] - lows[i]);
    out[i] -= take;
    over -= take;
  }
  return out;
}

function rundungsfalle(level: Level, rng: Rng): Draft {
  const count = level === 3 ? 3 : 2;
  const rounded = retry(() => {
    const list = Array.from({ length: count }, () => randInt(rng, 11, 89));
    return list.every((v) => v % 10 !== 0) && new Set(list).size === count ? list : null;
  });
  // alles in Hundertsteln, damit nichts ungenau wird
  const lows = rounded.map((v) => v * 10 - 5);
  const highs = rounded.map((v) => v * 10 + 4);
  const S = rounded.reduce((x, y) => x + y, 0) * 10;
  const minSum = lows.reduce((x, y) => x + y, 0);
  const maxSum = highs.reduce((x, y) => x + y, 0);
  const up = level === 3 ? true : coin(rng);
  const target = up ? S + (level === 3 ? pick(rng, [6, 7, 8, 9, 10, 11]) : pick(rng, [5, 6, 7])) : S - pick(rng, [6, 7, 8]);
  const other = up ? S + 10 : S - 10;
  const h = (v: number) => fmt(v / 100);
  const names = sample(rng, NAMES7, count);
  const dec = rounded.map((v) => fmt(v / 10));
  const sumShown = fmt(S / 100);
  const intro = `${dec.map((d, i) => `${names[i]} rundet eine Zahl auf Zehntel und erhält ${d}.`).join(" ")} Addiert man die gerundeten Zahlen, kommt ${sumShown} heraus.`;
  const answers = spread(target, lows, highs);
  // jede Zahl hat ihr eigenes Feld mit Namen, damit die Reihenfolge klar ist
  const openGaps: Content[] = answers.map((v, i) => text(`Die Zahl von ${names[i]} ist `, num(v / 100, {
    decimal: true, width: 5, accept: `x >= ${lows[i] / 100} and x < ${(lows[i] + 10) / 100}`,
    acceptMessage: `Diese Zahl rundet nicht auf ${dec[i]}.`,
    sum: { group: "zahlen", total: target / 100, message: `Jede Zahl rundet richtig, aber zusammen ergeben sie nicht ${h(target)}.` },
  }), "."));
  const openStep: Step = { ...step(`Beweise, dass die wahre Summe auch auf ${h(other)} gerundet werden kann. Finde Zahlen mit der wahren Summe ${h(target)}.`,
    openGaps,
    `Jede Zahl muss auf ihren Wert runden. Wie ${up ? "groß" : "klein"} darf jede höchstens ${up ? "werden" : "sein"}?`,
    `Jede Zahl darf von ${dec.map((_, i) => `${h(lows[i])} bis ${h(highs[i])}`).join(" bzw. ")} reichen.; Zum Beispiel ${answers.map(h).join(" und ")}. Zusammen ist das ${h(target)}.; ${h(target)} rundet auf ${h(other)}.`),
    hintRetry: `Nimm zuerst für alle Zahlen die ${up ? "größtmöglichen" : "kleinstmöglichen"}. Verringere oder vergrößere dann, bis die Summe passt.` };
  const first = level === 3
    ? guess("Wie weit kann die wahre Summe von drei Zahlen danebenliegen?", ["Höchstens um 0,05", "Auch um mehr als 0,1", "Höchstens um 0,04"], 1)
    : guess(`Kann die wahre Summe auf Zehntel gerundet ${h(other)} ergeben?`, [`Nein, sie rundet immer auf ${sumShown}`, "Ja, das kann passieren"], 1);
  const steps: Step[] = [first];
  if (level >= 2) {
    steps.push({ ...step("Wie klein und wie groß kann die wahre Summe mit zwei Nachkommastellen sein?",
      [text("Die kleinste Summe ist ", num(minSum / 100, { decimal: true, width: 5, mistakes: [mk(S / 100, "Die gerundeten Zahlen sind nicht die kleinsten möglichen.")] }), "."),
        text("Die größte Summe ist ", num(maxSum / 100, { decimal: true, width: 5, mistakes: [mk(S / 100, "Die gerundeten Zahlen sind nicht die größten möglichen.")] }), ".")],
      "Überlege zuerst für jede einzelne Zahl, wie klein und wie groß sie sein kann.",
      `Die Zahlen liegen zwischen ${dec.map((_, i) => `${h(lows[i])} und ${h(highs[i])}`).join(" bzw. ")}.; Die Summe liegt zwischen ${h(minSum)} und ${h(maxSum)}.`),
      hintRetry: `Welche Zahlen mit zwei Nachkommastellen runden noch auf ${dec[0]}?` });
  }
  steps.push(openStep);
  return { intro: [text(intro)], steps };
}

// ===========================================================================
// knobel-fehlerdetektiv: Drei Verdächtige, eine rechnet richtig. Dann die falsche Regel selbst anwenden.

const fracNum = (num_: number, den: number): Inline => ({ frac: { num: num_, den } });
const gcdN = (x: number, y: number): number => (y ? gcdN(y, x % y) : x);

interface Claim { name: string; line: string; kind: "right" | "a" | "b" }

/** Auswahl der einen richtigen Rechnung */
function suspects(rng: Rng, claims: Claim[], why: Record<"a" | "b", string>): Content {
  const order = shuffle(rng, claims);
  const text_ = (c: Claim) => `${c.name} rechnet ${c.line}`;
  const right = order.findIndex((c) => c.kind === "right");
  return {
    t: "choice", options: order.map(text_), answer: [right],
    mistakes: order.flatMap((c, i) => (c.kind === "right" ? [] : [{ option: i, message: why[c.kind], next: "Schätze bei jeder Rechnung, wie groß das Ergebnis ungefähr sein muss." }])),
  };
}

/** zwei Brüche mit verschiedenen Nennern, deren Summe höchstens zweistellige Nenner braucht */
function pair(rng: Rng): [number, number, number, number] {
  return retry(() => {
    const dens = [2, 3, 4, 5, 6, 8];
    const b = pick(rng, dens), d = pick(rng, dens);
    const a = randInt(rng, 1, b - 1), c = randInt(rng, 1, d - 1);
    return b !== d && gcdN(a, b) === 1 && gcdN(c, d) === 1 && gcdN(a + c, b + d) === 1 ? [a, b, c, d] : null;
  });
}
const rightSum = (a: number, b: number, c: number, d: number) => qs(qadd(Q(a, b), Q(c, d)), "frac");

function fracCase(rng: Rng): Draft {
  const [n1, n2, n3] = sample(rng, NAMES7, 3);
  const p1 = pair(rng), p2 = pair(rng), p3 = pair(rng);
  const lineOf = ([a, b, c, d]: number[], res: string) => `${a}/${b} + ${c}/${d} = ${res}`;
  const choose = suspects(rng, [
    { name: n1, kind: "a", line: lineOf(p1, `${p1[0] + p1[2]}/${p1[1] + p1[3]}`) },
    { name: n2, kind: "b", line: lineOf(p2, `${p2[0] + p2[2]}/${p2[1]}`) },
    { name: n3, kind: "right", line: lineOf(p3, rightSum(p3[0], p3[1], p3[2], p3[3])) },
  ], {
    a: "Schau dir die Nenner im Ergebnis an. Wurde hier gleichnamig gemacht?",
    b: "Schau dir den Nenner des zweiten Bruchs an. Wo ist er im Ergebnis geblieben?",
  });
  // Rückwärts: zweiter Bruch x/d so wählen, dass das falsche Ergebnis sogar kleiner als a/b ist (genau dann, wenn x/d < a/b)
  const [ga, gb, gd] = retry(() => {
    const gb = pick(rng, [2, 3, 4, 5]), ga = randInt(rng, 1, gb - 1), gd = pick(rng, [7, 8, 9, 10, 11, 12]);
    return gcdN(ga, gb) === 1 && Math.floor((ga * gd - 1) / gb) >= 2 ? [ga, gb, gd] : null;
  });
  const gmax = Math.floor((ga * gd - 1) / gb);
  const k = randInt(rng, 3, 9);
  const reason = choiceM(rng, `2/${2 * k} ist so groß wie 1/${k}. Die Summe muss aber größer sein als 1/${k}.`, [
    `Der Nenner ${2 * k} ist größer als ${k}. Beim Addieren darf ein Nenner nie größer werden.`,
    `Der Zähler 2 ist gerade. Deshalb ist das Ergebnis noch nicht vollständig gekürzt.`,
  ], (o) => o.startsWith("Der Nenner") ? "Bei 1/2 + 1/3 wird der Nenner größer und das ist richtig." : "Ein ungekürzter Bruch hat trotzdem den richtigen Wert.", 3);
  return {
    intro: [text(`Drei Kinder haben addiert. Nur eine Rechnung stimmt.`)],
    steps: [
      { ...step("Wer hat richtig gerechnet?", [choose], "Du musst nicht alles ausrechnen. Passt die Größe des Ergebnisses?",
        `${n3} hat richtig gerechnet.; ${n1} hat Zähler und Nenner einzeln addiert. ${n2} hat den zweiten Nenner vergessen.`),
        hintRetry: "Ist das Ergebnis größer als jeder der beiden Summanden?" },
      { ...step(`Jetzt überlistest du ${n1}: ${n1} rechnet ${ga}/${gb} plus noch etwas. Finde einen Zähler, bei dem das Ergebnis von ${n1} sogar kleiner ist als ${ga}/${gb}.`,
        [text("Zum Beispiel ", { frac: { num: ga, den: gb } }, " + ", { frac: { num: num(1, { width: 2, accept: `x >= 1 and x <= ${gmax}`, acceptMessage: `Rechne wie ${n1}: oben ${ga} plus dein Zähler, unten ${gb} + ${gd}. Ist das kleiner als ${ga}/${gb}?` }), den: gd } }, ".")],
        `Was macht ${n1} mit Zählern und Nennern? Probiere große und kleine Zähler aus.`,
        `Mit dem Zähler 1 kommt bei ${n1} nur ${ga + 1}/${gb + gd} heraus.; Das ist weniger als ${ga}/${gb}, obwohl etwas dazukam.`),
        hintRetry: "Nimm einen möglichst kleinen zweiten Bruch." },
      { ...step(`${n1} rechnet 1/${k} + 1/${k} = 2/${2 * k}. Woran sieht man sofort, dass das nicht stimmt?`, [reason],
        `Wie groß ist 2/${2 * k} im Vergleich zu 1/${k}?`,
        `2/${2 * k} = 1/${k}. Dann wäre nichts dazugekommen.; Die Regel kann also nicht stimmen.`) },
    ],
  };
}

function decCase(rng: Rng): Draft {
  const [n1, n2, n3] = sample(rng, NAMES7, 3);
  // Regel a: vor und nach dem Komma getrennt addieren (2,8 + 3,5 = 5,13)
  const carry = () => retry(() => {
    const x = randInt(rng, 11, 69), y = randInt(rng, 11, 69);
    return x % 10 && y % 10 && (x % 10) + (y % 10) > 10 ? [x, y] : null;
  });
  const apart = (x: number, y: number) => `${Math.floor(x / 10) + Math.floor(y / 10)},${(x % 10) + (y % 10)}`;
  const t = (v: number) => fmt(v / 10);
  const h = (v: number) => fmt(v / 100);
  const [a, b] = carry();
  // Regel b: Ziffern rechtsbündig untereinander (0,4 + 0,25 = 0,29)
  const c = randInt(rng, 2, 9), d = retry(() => { const v = randInt(rng, 11, 89); return v % 10 ? v : null; });
  const [e, f] = carry();
  const choose = suspects(rng, [
    { name: n1, kind: "a", line: `${t(a)} + ${t(b)} = ${apart(a, b)}` },
    { name: n2, kind: "b", line: `0,${c} + ${h(d)} = ${h(c + d)}` },
    { name: n3, kind: "right", line: `${t(e)} + ${t(f)} = ${t(e + f)}` },
  ], {
    a: "Schau auf die Stellen nach dem Komma. Was passiert, wenn dort mehr als 9 Zehntel zusammenkommen?",
    b: "Runde beide Zahlen grob. Steht hier Zehntel unter Zehntel?",
  });
  // Rückwärts: zu p eine Zahl unter 1 finden, mit der die falsche Regel weniger als p liefert (Übertrag bei den Zehnteln)
  const p = retry(() => { const v = randInt(rng, 11, 69); return v % 10 >= 3 && v !== a ? v : null; });
  const fit = Array.from({ length: p % 10 }, (_, i) => 10 - (p % 10) + i);
  // Toms Ergebnis liegt um 9 Hundertstel je Zehntel daneben, egal welche Ganzen davorstehen
  const digits = randInt(rng, 11, 16);
  const whole = randInt(rng, 2, 6), whole2 = randInt(rng, 1, 5);
  const first = randInt(rng, digits - 9, 9);
  const off = h(9 * digits);
  const digit = (value: number) => num(value, { width: 1, accept: `x >= ${digits - 9} and x <= 9`,
    acceptMessage: `Mit dieser Ziffer ist der Unterschied nicht ${off}. Rechne wie ${n1} und dann richtig.`,
    sum: { group: "ziffern", total: digits, message: `Rechne wie ${n1} und dann richtig. Der Unterschied ist noch nicht ${off}.` } });
  return {
    intro: [text(`Drei Kinder haben Kommazahlen addiert. Nur eine Rechnung stimmt.`)],
    steps: [
      { ...step("Wer hat richtig gerechnet?", [choose], "Runde die Zahlen. Passt das Ergebnis ungefähr, und auch genau?",
        `${n3} hat richtig gerechnet.; ${n1} addiert vor und nach dem Komma getrennt. ${n2} schreibt die Zahlen rechtsbündig.`),
        hintRetry: "Schreibe Komma unter Komma und rechne nach." },
      { ...step(`Jetzt überlistest du ${n1}: Finde eine Zahl unter 1 mit einer Nachkommastelle, sodass ${n1} bei ${t(p)} plus diese Zahl weniger als ${t(p)} herausbekommt.`,
        [text(`${t(p)} + `, num(fit[0] / 10, { decimal: true, width: 4, accept: fit.map((v) => `x = ${v / 10}`).join(" or "), acceptMessage: `Rechne wie ${n1}, vor und nach dem Komma getrennt. Ist das Ergebnis wirklich kleiner als ${t(p)}?` }))],
        `Was schreibt ${n1} hin, wenn nach dem Komma mehr als 9 zusammenkommen?`,
        `Die Zehntel müssen zusammen mindestens 10 ergeben, zum Beispiel mit ${t(fit[0])}.; ${n1} schreibt dann ${apart(p, fit[0])}. Richtig wäre ${t(p + fit[0])}.`),
        hintRetry: `Probiere eine Zahl aus und rechne wie ${n1}. Wie viele Zehntel kommen nach dem Komma zusammen?` },
      { ...step(`${n1} rechnet eine andere Aufgabe und liegt genau um ${off} unter dem richtigen Ergebnis. Welche Ziffern können nach den Kommas stehen?`,
        [text(`${whole},`, digit(first), ` + ${whole2},`, digit(digits - first))],
        `Probiere zwei Ziffern aus und rechne beides. Wie groß ist der Unterschied bei ${n1}?`,
        `Richtig zählen die Ziffern als Zehntel, ${n1} schreibt sie als Hundertstel hin.; Je Zehntel fehlen also 9 Hundertstel. Die Ziffern ergeben zusammen ${digits}.; Zum Beispiel ${whole},${first} + ${whole2},${digits - first}.`),
        hintRetry: "Nimm andere Ziffern. Wie ändert sich der Unterschied, wenn die Ziffern zusammen um 1 größer sind?" },
    ],
  };
}

function mixedCase(rng: Rng): Draft {
  const [n1, n2, n3] = sample(rng, NAMES7, 3);
  /** p q/r − s t/r mit t > q */
  const task = () => retry(() => {
    const r = pick(rng, [5, 7, 8, 9]);
    const q = randInt(rng, 1, r - 2), t = randInt(rng, q + 1, r - 1);
    const p = randInt(rng, 4, 8), s = randInt(rng, 1, p - 2);
    return gcdN(r, t - q) === 1 && gcdN(r, r + q - t) === 1 ? { p, q, r, s, t } : null;
  });
  type M = { p: number; q: number; r: number; s: number; t: number };
  const shown = ({ p, q, r, s, t }: M) => `${p} ${q}/${r} − ${s} ${t}/${r}`;
  const swap = ({ p, q, r, s, t }: M) => `${p - s} ${t - q}/${r}`;
  const noLend = ({ p, q, r, s, t }: M) => `${p - s} ${r + q - t}/${r}`;
  const truth = ({ p, q, r, s, t }: M) => `${p - s - 1} ${r + q - t}/${r}`;
  const m1 = task(), m2 = task(), m3 = task();
  // Rückwärts: falsches minus richtiges Ergebnis ist 2 · (t − q) / r
  const back = retry(() => {
    const r = pick(rng, [8, 10, 12]);
    const d = pick(rng, [r / 2, r / 2, r / 2 - 1, r / 2 - 2]);
    const q = randInt(rng, 1, r - 1 - d);
    const p = randInt(rng, 4, 8), s = randInt(rng, 1, p - 2);
    return { p, q, r, s, d, t: q + d };
  });
  const gapText = qs(Q(2 * back.d, back.r), "frac");
  const choose = suspects(rng, [
    { name: n1, kind: "a", line: `${shown(m1)} = ${swap(m1)}` },
    { name: n2, kind: "b", line: `${shown(m2)} = ${noLend(m2)}` },
    { name: n3, kind: "right", line: `${shown(m3)} = ${truth(m3)}` },
  ], {
    a: "Schau auf die Zähler. In welcher Richtung wurde abgezogen?",
    b: "Ein Ganzes wurde in Teile zerlegt. Ist es dann noch bei den Ganzen mitgezählt?",
  });
  const need = retry(() => {
    const r = pick(rng, [8, 9, 10, 12]);
    const t = randInt(rng, 3, r - 3);
    const p = randInt(rng, 4, 9), s = randInt(rng, 1, p - 2);
    return { p, r, s, t };
  });
  return {
    intro: [text(`Drei Kinder haben gemischte Zahlen abgezogen. Nur eine Rechnung stimmt.`)],
    steps: [
      { ...step("Wer hat richtig gerechnet?", [choose], "Mache die Probe: Ergebnis plus abgezogene Zahl ergibt die erste Zahl.",
        `${n3} hat richtig gerechnet.; ${n1} zieht den kleineren Zähler vom größeren ab. ${n2} vergisst, das zerlegte Ganze abzuziehen.`),
        hintRetry: "Addiere Ergebnis und zweite Zahl. Kommt die erste heraus?" },
      { ...step(`Jetzt rückwärts: Bei welchem Zähler liegt ${n1} um genau ${gapText} zu hoch?`,
        [text(`${back.p} `, { frac: { num: back.q, den: back.r } }, ` − ${back.s} `, { frac: { num: num(back.t, { width: 2, mistakes: [mk(back.q + 2 * back.d, `Rechne mit diesem Zähler wie ${n1} und dann richtig. Wie groß ist der Unterschied wirklich?`)] }), den: back.r } })],
        `Probiere einen Zähler aus. Rechne wie ${n1}, dann richtig, und vergleiche beide Ergebnisse.`,
        `Mit dem Zähler ${back.t} rechnet ${n1} ${swap(back)}.; Richtig ist ${truth(back)}.; Der Unterschied ist ${gapText}.`),
        hintRetry: `Vergrößere den Zähler um 1. Wie ändert sich der Fehler von ${n1}?` },
      { ...step(`Bei welchem Zähler stimmt die Regel von ${n1} trotzdem? Finde einen passenden echten Bruch.`,
        [text(`Die Regel stimmt bei ${need.p} `, { frac: { num: num(need.t + 1, { width: 2, accept: `x >= ${need.t} and x <= ${need.r - 1}`, acceptMessage: `Probiere es aus: Muss man hier ein Ganzes zerlegen? Der Bruch soll echt sein, also der Zähler kleiner als ${need.r}.` }), den: need.r } }, ` − ${need.s} `, fracNum(need.t, need.r), ".")],
        "Wann muss man kein Ganzes zerlegen?",
        `Ist der erste Zähler mindestens ${need.t}, kann man direkt abziehen.; Dann liefert „größer minus kleiner“ das Richtige, zum Beispiel mit ${need.t + 1}.`),
        hintRetry: `Vergleiche den gesuchten Zähler mit ${need.t}.` },
    ],
  };
}

function fehlerdetektiv(level: Level, rng: Rng): Draft {
  return level === 1 ? fracCase(rng) : level === 2 ? decCase(rng) : mixedCase(rng);
}

// ===========================================================================
// knobel-klassenfahrt: Der billigste Fahrschein (Einzel-, Gruppen- und Klassenticket)

const DESTS = ["zum Museum in Hannover", "ins Schullandheim an der Nordsee", "zum Zoo in Bremen", "zum Freizeitpark im Harz", "zur Burg im Harz", "ins Schwimmbad in Celle"];

function klassenfahrt(level: Level, rng: Rng): Draft {
  const dest = pick(rng, DESTS);
  // Preise in Cent
  const single = pick(rng, [320, 340, 360, 380, 420, 440, 460, 480]);
  // Stufe 1: auch günstige Gruppentickets, damit sich die Gruppe manchmal schon bei 3 Kindern lohnt
  const group = retry(() => { const v = randInt(rng, Math.floor(single * (level === 1 ? 2.2 : 3.2) / 10) + (level === 1 ? 1 : 0), Math.floor(single * 3.9 / 10)) * 10; return v % single ? v : null; });
  const eu = (c: number) => money(c / 100);
  const mix = (n: number) => {
    let best = { g: 0, e: n, c: n * single };
    for (let g = 1; g <= Math.ceil(n / 5); g++) {
      const e = Math.max(0, n - 5 * g), c = g * group + e * single;
      if (c < best.c) best = { g, e, c };
    }
    return best;
  };
  const euGap = (c: number, extra: Parameters<typeof num>[1] = {}) => num(c / 100, { decimal: true, money: true, unit: "€", width: 7, ...extra });
  const prices = `Ein Einzelticket kostet ${eu(single)}. Ein Gruppenticket für bis zu 5 Personen kostet ${eu(group)}.`;
  const calcMix = (n: number) => { const m = mix(n); return `${m.g} ${m.g === 1 ? "Gruppenticket" : "Gruppentickets"} und ${m.e} ${m.e === 1 ? "Einzelticket" : "Einzeltickets"} kosten ${eu(m.c)}.`; };
  if (level === 1) {
    const r = randInt(rng, 1, 4);
    const n = 5 * randInt(rng, 3, 6) + r;
    const m = mix(n);
    const full = Math.floor(n / 5);
    // die teurere der beiden Möglichkeiten für den Rest
    const other = full * group + Math.max(group, r * single);
    // Rückwärts: Was schafft man höchstens mit festem Geld?
    const groups = retry(() => { const v = randInt(rng, 3, 6); return v === m.g ? null : v; });
    const rest = randInt(rng, Math.ceil(single / 10), group / 10 - 1) * 10;
    const budget = groups * group + rest;
    const most = 5 * groups + Math.floor(rest / single);
    return {
      intro: [text(`${n} Kinder fahren ${dest}. ${prices}`)],
      steps: [
        guess("Was kauft man am besten für die Kinder, die nach den vollen Fünfergruppen übrig bleiben?", ["Immer Einzeltickets", "Immer noch ein Gruppenticket", "Das hängt von den Preisen und der Anzahl ab"], 2),
        { ...step("Kaufe so billig wie möglich für alle Kinder.",
          [text("Man kauft ", num(m.g, { width: 2 }), " Gruppentickets und ", num(m.e, { width: 2 }), " Einzeltickets."),
            text("Das kostet ", euGap(m.c, { mistakes: [mk(other / 100, "Es geht noch billiger. Vergleiche für den Rest Einzeltickets und ein weiteres Gruppenticket.")] }), ".")],
          "Was kosten die Kinder, die übrig bleiben, mit Einzeltickets? Vergleiche mit einem Gruppenticket.",
          `Ein Platz in der Gruppe kostet weniger als ein Einzelticket, also erst Fünfergruppen bilden.; Für ${r === 1 ? "das eine Kind" : `die ${r} Kinder`}, die übrig bleiben, kosten Einzeltickets ${eu(r * single)}, ein Gruppenticket kostet ${eu(group)}.; ${calcMix(n)}`),
          hintRetry: "Bilde zuerst Fünfergruppen. Wie viele Kinder bleiben übrig, und was ist für sie billiger?" },
        { ...step(`Eine andere Gruppe hat genau ${eu(budget)}. Wie viele Kinder können damit höchstens fahren?`,
          [text("Höchstens ", num(most, { width: 2, mistakes: [
            ...(Math.floor(budget / single) !== most ? [mk(Math.floor(budget / single), "Du hast nur Einzeltickets gekauft. Mit Gruppentickets reicht das Geld für mehr Kinder.")] : []),
            mk(5 * groups, "Nach den Gruppentickets ist noch Geld übrig. Reicht es für weitere Kinder?"),
          ] }), " Kinder.")],
          "Kaufe zuerst so viele Gruppentickets wie möglich. Was bleibt übrig?",
          `${groups} Gruppentickets kosten ${eu(groups * group)}.; Es bleiben ${eu(rest)}. Das reicht für ${Math.floor(rest / single)} ${Math.floor(rest / single) === 1 ? "Einzelticket" : "Einzeltickets"}.; Zusammen sind es ${most} Kinder.`),
          hintRetry: "Wie viele Kinder fahren mit den Gruppentickets? Reicht das restliche Geld noch für Einzeltickets?" },
      ],
    };
  }
  if (level === 2) {
    // n ist ein Vielfaches von 5: Das n-te Kind fährt im Gruppenticket mit, ohne dass es teurer wird
    const n = 5 * randInt(rng, 3, 5);
    const lo = mix(n).c, hi = mix(n + 1).c;
    const upTo = randInt(rng, 22, 49);
    const free = Array.from({ length: upTo - 1 }, (_, i) => i + 2).filter((k) => mix(k).c === mix(k - 1).c).length;
    const example = lo + Math.floor((hi - lo) / 20) * 10;
    return {
      intro: [text(`Für die Fahrt ${dest} gibt es Fahrscheine. ${prices} Außerdem soll es ein Klassenticket für bis zu 30 Personen geben.`)],
      steps: [
        guess("Wird die Fahrt mit jedem weiteren Kind teurer?", ["Ja, jedes Kind kostet etwas", "Nein, manchmal bleibt der Preis gleich"], 1),
        { ...step("Was zahlen die Kinder ohne Klassenticket mindestens?",
          [text(`${n - 1} Kinder zahlen `, euGap(mix(n - 1).c), "."), text(`${n} Kinder zahlen `, euGap(lo), ".")],
          "Wie viele Gruppentickets lohnen sich, und was kosten die übrigen Kinder?",
          `Für ${n - 1} Kinder nimmt man ${n / 5} Gruppentickets, ein Platz bleibt leer.; Für ${n} Kinder reichen dieselben ${n / 5} Gruppentickets für ${eu(lo)}.; Das Kind Nummer ${n} fährt also umsonst mit.`),
          hintRetry: "Probiere verschieden viele Gruppentickets. Die restlichen Kinder bekommen Einzeltickets." },
        { ...step(`Es kommt immer ein Kind dazu, von 1 bis ${upTo} Kindern. Wie oft wird die Fahrt dabei nicht teurer?`,
          [text("Der Preis bleibt ", num(free, { width: 2, mistakes: [mk(upTo - free, "Das zählt die Male, in denen es teurer wird.")] }), "-mal gleich.")],
          "Bei welchem Kind eben wurde es nicht teurer? Wann passiert das wieder?",
          `Umsonst fährt immer das fünfte Kind einer Gruppe mit: das 5., 10., 15. und so weiter.; Bis ${upTo} sind das ${free} Kinder.`),
          hintRetry: "Schreibe die Preise für 1 bis 10 Kinder auf. Wo steht zweimal hintereinander dasselbe?" },
        { ...step(`Lege den Preis für das Klassenticket fest: Ab ${n + 1} Kindern soll es billiger sein als alles andere, bei ${n} Kindern aber noch nicht.`,
          [text("Das Klassenticket kostet zum Beispiel ", num(example / 100, { decimal: true, money: true, unit: "€", width: 7, accept: `x >= ${lo / 100} and x < ${hi / 100}`, acceptMessage: `Prüfe beide Fälle: Bei ${n + 1} Kindern muss das Klassenticket billiger sein, bei ${n} Kindern noch nicht.` }), ".")],
          `Was zahlen ${n + 1} Kinder ohne Klassenticket? Vergleiche deinen Preis mit beiden Fällen.`,
          `${calcMix(n + 1)}; Der Preis muss unter ${eu(hi)} liegen und darf nicht unter ${eu(lo)} liegen.; Zum Beispiel ${eu(example)}.`),
          hintRetry: "Berechne beide Preise ohne Klassenticket. Dein Preis liegt dazwischen." },
      ],
    };
  }
  const { nStar, klass } = retry(() => {
    const nStar = randInt(rng, 11, 29);
    const lo = mix(nStar - 1).c, hi = mix(nStar).c;
    if (hi - lo < 20) return null;
    return { nStar, klass: randInt(rng, lo / 10 + 1, hi / 10 - 1) * 10 };
  });
  return {
    intro: [text(`Eine Klasse fährt ${dest}. ${prices} Ein Klassenticket für bis zu 30 Personen kostet ${eu(klass)}.`)],
    steps: [
      guess("Ab wie vielen Kindern lohnt sich das Klassenticket?", ["Schon bei weniger als 15", "Irgendwo ab 15 bis 24", "Erst ab 25 oder mehr"], nStar < 15 ? 0 : nStar < 25 ? 1 : 2),
      { ...step("Ab wie vielen Kindern ist das Klassenticket billiger als jede andere Möglichkeit?",
        [text("Ab ", num(nStar, { width: 2, mistakes: [mk(nStar - 1, `Rechne für ${nStar - 1} Kinder nach. Ist das Klassenticket dort wirklich billiger?`), mk(Math.floor(klass / single) + 1, "Du hast nur mit Einzeltickets verglichen. Gruppentickets sind billiger.")] }), " Kindern.")],
        "Wie teuer ist es ohne Klassenticket bei 5, 10, 15, 20 Kindern? Wo wird der Klassenpreis überschritten?",
        `Bei ${nStar - 1} Kindern geht es für ${eu(mix(nStar - 1).c)}, das ist weniger als ${eu(klass)}.; Bei ${nStar} Kindern kostet es ohne Klassenticket schon ${eu(mix(nStar).c)}.; Also lohnt es sich ab ${nStar} Kindern.`),
        hintRetry: "Rechne in Fünferschritten mit Gruppentickets, bis du nah am Klassenpreis bist. Dann zähle einzeln weiter." },
    ],
  };
}

// ===========================================================================

export const k6Knobel2Blocks: BlockDef[] = [
  block("knobel-bruchmauer", ALL, bruchmauer),
  block("knobel-halbierungstreppe", ALL, halbierung),
  block("knobel-rundungsfalle", ALL, rundungsfalle),
  block("knobel-fehlerdetektiv", ALL, fehlerdetektiv),
  block("knobel-klassenfahrt", ALL, klassenfahrt),
];
