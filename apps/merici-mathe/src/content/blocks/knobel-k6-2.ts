// Klasse 6 · Kapitel 2 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Addieren und Subtrahieren von Brüchen
// und Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft, Begründungen
// sind eine Auswahl mit eigener Rückmeldung je falscher Option (keine freie Begründung).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, Step } from "../types";
import { choiceM, ex, num, Q, qi, qs, sub, val } from "./util-f7-k3b";
import type { Q as QT } from "./util-f7-k3b";
import { add as qadd } from "./util-f7-k3b";
import { coin, type Draft, fmt, fr, frMag, mk as mk0, NAMES7, par, pick, randInt, retry, sample, shuffle, step as step0, table, text } from "./util-f7-k3a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];
void par;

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
  return {
    intro: [text(intro)],
    steps: [{ ...step(instruction, [wall(grid)], hint, explanation), hintRetry }],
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
  const starts: QT[] = level === 1 ? [Q(1, 2), Q(1, 3), Q(1, 4)] : level === 2 ? [Q(1, 4), Q(1, 3), Q(1, 6), Q(1, 5), Q(1, 10), Q(3, 8), Q(3, 10), Q(1, 8)] : [Q(1, 2), Q(1, 4), Q(1, 5)];
  const s = pick(rng, starts);
  const sty = pick(rng, STORIES);
  const goal = Q(2 * s.n, s.d);
  const term = (k: number) => Q(s.n, s.d * 2 ** k); // k = 0 ist s
  const partial = (k: number) => Array.from({ length: k }, (_, i) => term(i)).reduce(qadd, Q(0)); // Summe der ersten k Summanden
  const restK = (k: number) => sub(goal, partial(k));
  const intro = [text(sty.capPre, qi(goal, "frac"), `${sty.capPost} ${sty.actStart} `, qi(s, "frac"), ` ${sty.actEnd}`)];
  const steps: Step[] = [];
  const reasons = (nSteps: number): Step => {
    const rt = qs(restK(nSteps), "frac");
    // „fehlen noch“ passt nur zum Becher und zum Weg, nicht zum Kuchen und zum Seil
    const right = coin(rng) || (sty.unit !== "Liter" && sty.unit !== "km")
      ? `Nein. Nach ${nSteps} ${sty.dat} bleiben ${rt} ${sty.unit} übrig, jeder Schritt halbiert nur den Rest.`
      : `Nein. Nach ${nSteps} ${sty.dat} fehlen noch ${rt} ${sty.unit}, jeder Schritt halbiert nur den Rest.`;
    const wrongA = `Ja. Nach ${nSteps} ${sty.dat} bleiben ${rt} ${sty.unit} übrig, und mit dem nächsten Schritt ist der Rest dann genau 0.`;
    const wrongB = `Ja. Nach ${nSteps} ${sty.dat} sind es noch ${rt} ${sty.unit}, das ist so wenig, dass es mit ein paar weiteren Schritten bald aufgeht.`;
    const wrongC = `Nein. Nach ${nSteps} ${sty.dat} bleiben ${rt} ${sty.unit} übrig, und dieser Rest wird dann wieder größer.`;
    const choose = choiceM(rng, right, [wrongA, wrongB, wrongC], (option) => option === wrongC
      ? "Vergleiche die Reste nach den ersten Schritten. Wird der Rest größer oder kleiner?"
      : "Halbiere den Rest ein paar Mal. Kommt dabei jemals genau 0 heraus?", 4);
    return step(`Kommt man mit immer kleineren Schritten irgendwann genau auf die ${sty.goal}? Welche Antwort stimmt?`, [choose],
      "Schau auf die Reste, die du berechnet hast. Wird ein Rest jemals 0?",
      `Der Rest wird immer halbiert, aber nie 0.; ${sty.end}`);
  };
  if (level < 3) {
    const n = randInt(rng, level === 1 ? 2 : 3, level === 1 ? 7 : 6);
    const terms = Array.from({ length: n }, (_, i) => term(i));
    const total = partial(n);
    const rest = restK(n);
    const ans1 = fgap(total, [[total.n - 1, "Prüfe noch einmal, ob du alle Summanden gleichnamig gemacht hast."]]);
    const sumLine = ex(...terms.flatMap((q, i): Inline[] => (i ? [" + ", fshow(q)] : [fshow(q)])), " = ", ans1);
    steps.push({ ...step(sty.sumQ(n), [{ t: "text", parts: sumLine }],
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
  // Stufe 3: Rest unter eine Grenze bringen
  const limits = [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];
  const { t, nMin } = retry(() => {
    const lim = pick(rng, limits);
    let n = 1;
    while (term(n - 1).n / term(n - 1).d >= lim && n < 30) n++;
    if (Math.abs(term(n - 1).n / term(n - 1).d - lim) < 1e-12) return null;
    return n >= 6 && n <= 11 ? { t: lim, nMin: n } : null;
  });
  const tText = fmt(t);
  const tbl = table([`Anzahl ${sty.many}`, sty.tableHead], [1, 2, 3, 4, 5].map((k) => [String(k), k <= 2 ? fshow(term(k - 1)) : fgap(term(k - 1))]));
  steps.push({ ...step(sty.tableQ, [tbl],
    `Der Rest nach dem ersten Schritt ist ${qs(term(0), "frac")}, nach dem zweiten ${qs(term(1), "frac")}. Wie ändert er sich von Zeile zu Zeile?`,
    `Der Rest wird von Zeile zu Zeile halbiert.; Die Reste sind ${[1, 2, 3, 4, 5].map((k) => qs(term(k - 1), "frac")).join(", ")}.`),
    hintRetry: "Halbiere den Rest der Zeile davor. Das heißt: Der Nenner wird mal 2 genommen." });
  const wrongBelow = nMin - 1;
  steps.push({ ...step(sty.thresholdQ(tText),
    [text("Nach ", num(nMin, { width: 2, mistakes: [mk(wrongBelow, `Prüfe nach ${wrongBelow} Schritten: Ist der Rest schon kleiner als ${tText}? Wandle den Bruch in eine Dezimalzahl um.`)] }), ` ${sty.dat} ist der Rest kleiner als ${tText} ${sty.unit}.`)],
    `Setze die Tabelle gedanklich fort. Der Rest wird immer halbiert. Wandle die Reste in Dezimalzahlen um und vergleiche mit ${tText}.`,
    `Die Reste sind ${qs(term(nMin - 3), "frac")}, ${qs(term(nMin - 2), "frac")}, ${qs(term(nMin - 1), "frac")} und so weiter.; Erst nach ${nMin} Schritten ist der Rest kleiner als ${tText} ${sty.unit}.`),
    hintRetry: "Halbiere den Rest Schritt für Schritt. Schreibe dir jeden Rest als Dezimalzahl auf und vergleiche ihn mit der Grenze." });
  steps.push(reasons(nMin));
  return { intro, steps };
}

// ===========================================================================
// knobel-rundungsfalle: Die Rundungs-Falle

function rundungsfalle(level: Level, rng: Rng): Draft {
  const tenth = () => retry(() => { const a = randInt(rng, 11, 98); return a % 10 === 0 ? null : a; });
  const rangeOf = (a10: number, whole: boolean) => (whole ? { lo: d2(a10 - 0.5), hi: d2(a10 + 0.49) } : { lo: d2(a10 / 10 - 0.05), hi: d2(a10 / 10 + 0.04) });
  const gapDec = (v: number, wrong: [number, string][]) => num(v, { decimal: true, width: 5, mistakes: wrong.map(([x, m]) => mk(d2(x), m)) });
  const loMsg = (what: string, lo: number) => `Rechne nach: ${fmt(d2(lo))} ${what}. Welche Zahl mit zwei Nachkommastellen ist die kleinste, die noch auf diesen Wert rundet?`;
  const lowGap = (lim: { lo: number; hi: number }, label: string, whole: boolean) => gapDec(lim.lo, [
    [lim.lo - 0.01, `Runde ${fmt(d2(lim.lo - 0.01))} auf ${whole ? "ganze Zahlen" : "Zehntel"}. Du erhältst nicht ${label}.`],
    [lim.lo + 0.01, "Es geht noch eine Zahl weiter nach unten. Prüfe die Zahl davor."],
  ]);
  const highGap = (lim: { lo: number; hi: number }, label: string, whole: boolean) => gapDec(lim.hi, [
    [lim.hi + 0.01, `Runde ${fmt(d2(lim.hi + 0.01))} auf ${whole ? "ganze Zahlen" : "Zehntel"}. Du erhältst nicht ${label}.`],
    [lim.hi - 0.01, "Es geht noch eine Zahl weiter nach oben. Prüfe die Zahl danach."],
  ]);
  void loMsg;
  if (level === 1) {
    const a10 = tenth();
    const r = a10 / 10;
    const lim = rangeOf(a10, false);
    const rt = fmt(r);
    const inside = shuffle(rng, [lim.lo, d2(lim.lo + 0.02), d2(r), d2(lim.hi - 0.02), lim.hi]).slice(0, 3);
    const outsideVal = pick(rng, [d2(lim.lo - 0.01), d2(lim.lo - 0.02), d2(lim.lo - 0.06), d2(lim.hi + 0.01), d2(lim.hi + 0.02)]);
    const choose = choiceM(rng, fmt(outsideVal), inside.map(fmt), (option) => `Runde ${option} auf Zehntel. Auf welche Zahl kommst du? Vergleiche sie mit ${rt}.`, 4);
    return {
      intro: [text(`Eine Zahl wurde auf Zehntel gerundet. Das Ergebnis ist ${rt}. Die ungerundete Zahl hatte zwei Nachkommastellen.`)],
      steps: [
        { ...step("Wie klein und wie groß kann die ungerundete Zahl gewesen sein?", [
          text("Die kleinste mögliche Zahl ist ", lowGap(lim, rt, false), "."),
          text("Die größte mögliche Zahl ist ", highGap(lim, rt, false), "."),
        ], `Zwischen welchen Zahlen mit zwei Nachkommastellen liegt ${rt}? Bei welcher Hundertstelziffer wird auf- bzw. abgerundet?`,
        `Ab 5 Hundertsteln wird aufgerundet, bis 4 abgerundet.; Die kleinste Zahl ist ${fmt(lim.lo)}, die größte ${fmt(lim.hi)}.`),
          hintRetry: `Schreibe ${rt} als ${fmt(r)}0. Welche Zahl mit zwei Nachkommastellen liegt direkt darunter? Rundet sie noch auf ${rt}?` },
        step(`Welche dieser Zahlen rundet nicht auf ${rt}?`, [choose],
          `Runde jede Zahl der Auswahl auf Zehntel. Eine kommt nicht auf ${rt}.`,
          `${fmt(outsideVal)} rundet nicht auf ${rt}.; Alle Zahlen von ${fmt(lim.lo)} bis ${fmt(lim.hi)} runden auf ${rt}.`),
      ],
    };
  }
  const whole = level === 3;
  const aVal = whole ? randInt(rng, 2, 9) : tenth();
  const bVal = tenth();
  const limA = rangeOf(aVal, whole);
  const limB = rangeOf(bVal, false);
  const ra = whole ? aVal : aVal / 10;
  const rb = bVal / 10;
  const S = d2(ra + rb);
  const minSum = d2(limA.lo + limB.lo);
  const maxSum = d2(limA.hi + limB.hi);
  const aTxt = fmt(ra), bTxt = fmt(rb);
  const [n1, n2] = sample(rng, NAMES7, 2);
  const intro = whole
    ? `${n1} hat zwei Zahlen gerundet: Die erste auf ganze Zahlen (${aTxt}), die zweite auf Zehntel (${bTxt}). Die ungerundeten Zahlen hatten höchstens zwei Nachkommastellen.`
    : `${n1} und ${n2} haben zwei Zahlen auf Zehntel gerundet: ${aTxt} und ${bTxt}. Die ungerundeten Zahlen hatten zwei Nachkommastellen.`;
  const tableC = table(["Gerundete Zahl", "kleinste mögliche Zahl", "größte mögliche Zahl"], [
    [aTxt, lowGap(limA, aTxt, whole), highGap(limA, aTxt, whole)],
    [bTxt, lowGap(limB, bTxt, false), highGap(limB, bTxt, false)],
  ]);
  const mistakeSum = (wrongs: [number, string][]) => wrongs;
  void mistakeSum;
  const sumGap = (v: number, wrongs: [number, string][]) => gapDec(v, wrongs);
  const steps: Step[] = [
    { ...step("Wie klein und wie groß kann jede ungerundete Zahl gewesen sein?", [tableC],
      whole
        ? `Beim Runden auf ganze Zahlen entscheidet die Zehntelziffer. Ab welcher Ziffer wird aufgerundet?`
        : `Beim Runden auf Zehntel entscheidet die Hundertstelziffer. Ab welcher Ziffer wird aufgerundet?`,
      `${aTxt} stammt aus Zahlen von ${fmt(limA.lo)} bis ${fmt(limA.hi)}, ${bTxt} aus Zahlen von ${fmt(limB.lo)} bis ${fmt(limB.hi)}.; Die Grenzen sind die kleinste und die größte Zahl, die noch auf den gerundeten Wert führt.`),
      hintRetry: `Probiere Zahlen mit zwei Nachkommastellen knapp unter und knapp über ${aTxt}. Welche runden gerade noch auf ${aTxt}?` },
    { ...step("Wie klein und wie groß kann die Summe der ungerundeten Zahlen sein?", [
      text("Die kleinste mögliche Summe ist ", sumGap(minSum, [[S, `${aTxt} + ${bTxt} ist nicht die kleinste Summe. Nimm die kleinsten ungerundeten Zahlen.`], [maxSum, "Das ist die größte Summe. Gesucht ist zuerst die kleinste."]]), "."),
      text("Die größte mögliche Summe ist ", sumGap(maxSum, [[S, `${aTxt} + ${bTxt} ist nicht die größte Summe. Nimm die größten ungerundeten Zahlen.`], [minSum, "Das ist die kleinste Summe. Gesucht ist jetzt die größte."]]), "."),
    ], "Addiere für die kleinste Summe die beiden kleinsten Zahlen aus der Tabelle. Für die größte Summe die beiden größten.",
    `${fmt(limA.lo)} + ${fmt(limB.lo)} = ${fmt(minSum)} und ${fmt(limA.hi)} + ${fmt(limB.hi)} = ${fmt(maxSum)}.; Die echte Summe liegt zwischen ${fmt(minSum)} und ${fmt(maxSum)}.`),
      hintRetry: `Welche Zahlen aus der Tabelle gehören zur kleinsten Summe, welche zur größten? Addiere jeweils zwei.` },
  ];
  const right = `Die echte Summe liegt zwischen ${fmt(minSum)} und ${fmt(maxSum)}, denn jede Zahl wurde gerundet.`;
  steps.push(step(`${n1} rechnet ${aTxt} + ${bTxt} = ${fmt(S)} und sagt: „Die echte Summe ist genau ${fmt(S)}.“ Welche Aussage stimmt?`, [choiceM(rng, right, [
    `Die echte Summe ist genau ${fmt(S)}, denn Runden ändert den Wert der Zahlen nicht.`,
    `Die echte Summe liegt zwischen ${fmt(S)} und ${fmt(maxSum)}, denn beim Runden wird abgerundet.`,
    `Die echte Summe liegt zwischen ${fmt(minSum)} und ${fmt(S)}, denn beim Runden wird aufgerundet.`,
  ], (option) => option.includes("genau")
    ? `Vergleiche ${fmt(S)} mit den Grenzen aus der Tabelle. Kann die Summe auch ${fmt(minSum)} sein?`
    : option.includes("abgerundet")
      ? `Wird beim Runden immer abgerundet? Prüfe, ob ${fmt(minSum)} als Summe möglich ist.`
      : `Wird beim Runden immer aufgerundet? Prüfe, ob ${fmt(maxSum)} als Summe möglich ist.`, 4)],
  `Vergleiche ${fmt(S)} mit der kleinsten und der größten möglichen Summe aus dem vorigen Schritt.`,
  `Die echte Summe liegt zwischen ${fmt(minSum)} und ${fmt(maxSum)}.; Weil ${fmt(S)} in der Mitte liegt, kann sie größer oder kleiner sein.`));
  return { intro: [text(intro)], steps };
}

// ===========================================================================
// knobel-fehlerdetektiv: Der Fehler-Detektiv

interface Case {
  claim: Inline[];
  right: Inline;
  rightText: string;
  errorRight: string;
  errorWrong: [string, string][];
  hint: string;
  retry: string;
  retry2: string;
  why: string;
  calc: string;
}

const fracNum = (num_: number, den: number): Inline => ({ frac: { num: num_, den } });
const mixedShow = (whole: number, n: number, d: number): Inline => ({ frac: { whole, num: n, den: d } });
const gcdN = (x: number, y: number): number => (y ? gcdN(y, x % y) : x);
const lcmN = (x: number, y: number) => (x / gcdN(x, y)) * y;
/** nimmt aus dem Pool die richtige Fehlerart und drei weitere, die nicht zur Rechnung passen */
const poolSplit = (pool: [string, string][], rightIndex: number): { errorRight: string; errorWrong: [string, string][] } => ({
  errorRight: pool[rightIndex][0],
  errorWrong: pool.filter((_, i) => i !== rightIndex).slice(0, 3),
});

/** Ende einer Rechenkette: ungekürzt, gekürzt, gemischte Zahl, ohne dasselbe doppelt zu schreiben */
function chainEnd(sumN: number, L: number, truth: QT): string {
  const parts = [`${sumN}/${L}`];
  const red = `${truth.n}/${truth.d}`;
  if (red !== parts[0]) parts.push(red);
  if (truth.n > truth.d && truth.d > 1) parts.push(`${Math.floor(truth.n / truth.d)} ${truth.n % truth.d}/${truth.d}`);
  return parts.join(" = ");
}

/** true, wenn höchstens eine Fehlerart (als [Zähler, Nenner]) genau den falschen Bruch n/d ergibt */
const onlyOne = (arten: [number, number][], n: number, d: number) => arten.filter(([x, y]) => x === n && y === d).length <= 1;

function caseAddFrac(rng: Rng, mixed: boolean): Case {
  return retry(() => {
    const dens = [2, 3, 4, 5, 6, 8];
    const b = pick(rng, dens), d = pick(rng, dens);
    if (b === d) return null;
    const a = randInt(rng, 1, b - 1), c = randInt(rng, 1, d - 1);
    const w1 = mixed ? randInt(rng, 1, 3) : 0, w2 = mixed ? randInt(rng, 1, 3) : 0;
    const x = Q(w1 * b + a, b), y = Q(w2 * d + c, d);
    const truth = qadd(x, y);
    const wholeWrong = w1 + w2;
    const variant = mixed ? (coin(rng) ? 1 : 4) : randInt(rng, 1, 4);
    const L0 = lcmN(b, d);
    const diffN = Math.abs(a * (L0 / b) - c * (L0 / d));
    const wrongN = variant === 3 ? diffN : a + c;
    const wrongD = variant === 1 ? b + d : variant === 2 ? b : L0;
    if (wrongN === 0) return null;
    // Die Rechnung darf nur zu einer der angebotenen Fehlerarten passen (Reihenfolge wie im Pool unten)
    if (!mixed && onlyOne([[a + c, b + d], [a + c, b], [diffN, L0], [a + c, L0]], wrongN, wrongD) === false) return null;
    const wrongVal = Q(wholeWrong * wrongD + wrongN, wrongD);
    if (truth.n === wrongVal.n && truth.d === wrongVal.d) return null;
    if (truth.d === 1 || a === b || c === d) return null;
    // sonst passt auch „Übertrag zu den Ganzen fehlt“ zur selben Rechnung
    if (mixed && variant === 4 && wrongN === a * (L0 / b) + c * (L0 / d) - L0) return null;
    if ((variant === 2 || variant === 4) && wrongN >= wrongD) return null;
    const left: Inline = w1 ? mixedShow(w1, a, b) : fracNum(a, b);
    const mid: Inline = w2 ? mixedShow(w2, c, d) : fracNum(c, d);
    const res: Inline = wholeWrong ? mixedShow(wholeWrong, wrongN, wrongD) : fracNum(wrongN, wrongD);
    const L = lcmN(b, d);
    const pool: [string, string][] = mixed
      ? [
        ["Zähler und Nenner wurden einzeln addiert.", `Vergleiche die Nenner ${b} und ${d} mit dem Nenner ${wrongD} im Ergebnis. Was wurde mit ihnen gemacht?`],
        ["Es wurde statt addiert subtrahiert.", `Im Ergebnis stehen ${wholeWrong} Ganze. Welche Rechnung mit ${w1} und ${w2} ergibt das?`],
        ["Der Übertrag der Bruchteile zu den Ganzen fehlt.", "Prüfe, ob die beiden Bruchteile zusammen mehr als ein Ganzes ergeben."],
        ["Beim Erweitern wurde nur der Nenner verändert, nicht der Zähler.", "Prüfe, ob beim Erweitern Zähler und Nenner mit derselben Zahl multipliziert wurden."],
      ]
      : [
        ["Zähler und Nenner wurden einzeln addiert.", variant === 1 ? `Vergleiche die Nenner ${b} und ${d} mit dem Nenner ${b + d} im Ergebnis. Was wurde mit ihnen gemacht?` : `Im Ergebnis steht der Nenner ${b} wie beim ersten Bruch. Wurden die Nenner addiert?`],
        [`Nur die Zähler wurden addiert, der Nenner ${b} blieb stehen.`, `Der Nenner ${d} des zweiten Bruchs kommt im Ergebnis nicht vor. Dürfen Brüche mit verschiedenen Nennern so addiert werden?`],
        ["Es wurde statt addiert subtrahiert.", `Im Ergebnis steht der Zähler ${wrongN}. Welche Rechnung mit ${a} und ${c} ergibt ihn?`],
        ["Beim Erweitern wurde nur der Nenner verändert, nicht der Zähler.", "Prüfe, ob beim Erweitern Zähler und Nenner mit derselben Zahl multipliziert wurden."],
      ];
    const split = poolSplit(pool, variant === 1 ? 0 : variant === 2 ? 1 : variant === 3 ? 2 : 3);
    const sum = x.n * (L / x.d) + y.n * (L / y.d);
    return {
      claim: ["Ben rechnet: ", left, " + ", mid, " = ", res],
      right: frMag(fr(truth.n, truth.d)),
      rightText: qs(truth, "frac"),
      ...split,
      hint: mixed ? "Schätze die Summe mit gerundeten Zahlen. Passt Bens Ergebnis dazu?" : `Wie groß ist ${a}/${b} ungefähr, wie groß ${c}/${d}? Passt Bens Ergebnis dazu?`,
      retry: `Der gemeinsame Nenner von ${b} und ${d} ist ${L}. Passt dazu der Nenner im Ergebnis?`,
      retry2: `Welcher gemeinsame Nenner passt zu ${b} und ${d}? Erweitere beide Brüche darauf.`,
      why: "Man muss die Brüche erst gleichnamig machen, dann addiert man nur die Zähler.",
      calc: `${qs(x, "frac")} + ${qs(y, "frac")} = ${x.n * (L / x.d)}/${L} + ${y.n * (L / y.d)}/${L} = ${chainEnd(sum, L, truth)}`,
    } as Case;
  });
}

function caseSubFrac(rng: Rng): Case {
  return retry(() => {
    const dens = [3, 4, 5, 6, 8, 10];
    const b = pick(rng, dens), d = pick(rng, dens.filter((v) => v < b));
    if (!d) return null;
    const a = randInt(rng, 2, b - 1), c = randInt(rng, 1, d - 1);
    if (a <= c || b <= d) return null;
    const variant = randInt(rng, 1, 4);
    const x = Q(a, b), y = Q(c, d);
    const truth = sub(x, y);
    if (truth.n <= 0 || truth.d === 1) return null;
    const L0 = lcmN(b, d);
    const wn = variant === 3 ? (a * (L0 / b) + c * (L0 / d)) : a - c;
    const wd = variant === 1 ? b - d : variant === 2 ? b : L0;
    if (variant === 3 && wn >= wd) return null;
    if (wn === 0 || wd === 0) return null;
    // Die Rechnung darf nur zu einer der angebotenen Fehlerarten passen (Reihenfolge wie im Pool unten)
    if (!onlyOne([[a - c, b - d], [a - c, b], [a * (L0 / b) + c * (L0 / d), L0], [a - c, L0]], wn, wd)) return null;
    if (Q(wn, wd).n === truth.n && Q(wn, wd).d === truth.d) return null;
    const L = lcmN(b, d);
    const pool: [string, string][] = [
      ["Zähler und Nenner wurden einzeln abgezogen.", `Vergleiche die Nenner ${b} und ${d} mit dem Nenner ${wd} im Ergebnis. Was wurde mit ihnen gemacht?`],
      [`Nur die Zähler wurden abgezogen, der Nenner ${b} blieb stehen.`, `Der Nenner ${d} des zweiten Bruchs kommt im Ergebnis nicht vor. Dürfen Brüche mit verschiedenen Nennern so subtrahiert werden?`],
      ["Es wurde statt abgezogen addiert.", `Im Ergebnis steht der Zähler ${wn}. Welche Rechnung mit ${a} und ${c} ergibt ihn?`],
      ["Beim Erweitern wurde nur der Nenner verändert, nicht der Zähler.", "Prüfe, ob beim Erweitern Zähler und Nenner mit derselben Zahl multipliziert wurden."],
    ];
    const split = poolSplit(pool, variant === 1 ? 0 : variant === 2 ? 1 : variant === 3 ? 2 : 3);
    return {
      claim: ["Mia rechnet: ", fracNum(a, b), " − ", fracNum(c, d), " = ", fracNum(wn, wd)],
      right: frMag(fr(truth.n, truth.d)),
      rightText: qs(truth, "frac"),
      ...split,
      hint: `Wie groß ist ${a}/${b} ungefähr, wie groß ${c}/${d}? Passt Mias Ergebnis zur Differenz?`,
      retry: `Der gemeinsame Nenner von ${b} und ${d} ist ${L}. Passt dazu der Nenner im Ergebnis?`,
      retry2: `Welcher gemeinsame Nenner passt zu ${b} und ${d}? Erweitere beide Brüche darauf.`,
      why: "Man muss die Brüche erst gleichnamig machen, dann subtrahiert man nur die Zähler.",
      calc: `${a}/${b} − ${c}/${d} = ${a * (L / b)}/${L} − ${c * (L / d)}/${L} = ${chainEnd(a * (L / b) - c * (L / d), L, truth)}`,
    } as Case;
  });
}

function caseDecAdd(rng: Rng, sub_: boolean): Case {
  return retry(() => {
    const a10 = randInt(rng, 1, 9);
    const b100 = randInt(rng, 11, 99);
    if (b100 % 10 === 0) return null;
    const A = a10 / 10, B = b100 / 100;
    const variant = randInt(rng, 1, 4);
    if (sub_) {
      if (A <= B || b100 <= a10) return null;
      // Variante 2: Ziffern stellenweise, immer die kleinere von der größeren abgezogen
      const big = Math.round(A * 100), sm = b100;
      const claim2 = (Math.abs(Math.floor(big / 10) - Math.floor(sm / 10)) * 10 + Math.abs((big % 10) - (sm % 10))) / 100;
      const claim = variant === 1 ? (b100 - a10) / 100 : variant === 2 ? claim2 : variant === 3 ? d2(A + B) : d2((A - B) * 10);
      const truth = d2(A - B);
      if (Math.abs(claim - truth) < 1e-9 || claim <= 0) return null;
      // Die Rechnung darf nur zu einer der angebotenen Fehlerarten passen
      if ([(b100 - a10) / 100, claim2, d2(A + B), d2((A - B) * 10)].filter((v) => Math.abs(v - claim) < 1e-9).length > 1) return null;
      const pool: [string, string][] = [
        ["Die Ziffern standen nicht richtig untereinander.", `${fmt(A)} hat eine Nachkommastelle, ${fmt(B)} hat zwei. Welche Stelle steht im Ergebnis unter welcher?`],
        ["Bei jeder Stelle wurde die kleinere Ziffer von der größeren abgezogen.", `Schau auf die Hundertstel: ${fmt(A)} hat dort keine Ziffer, ${fmt(B)} hat ${b100 % 10}. Wurde dort richtig gerechnet?`],
        ["Es wurde statt abgezogen addiert.", `Rechne ${fmt(A)} + ${fmt(B)}. Ist das Oles Ergebnis?`],
        ["Das Komma wurde um eine Stelle verschoben.", "Prüfe mit gerundeten Zahlen, ob das Ergebnis ungefähr stimmt."],
      ];
      const split = poolSplit(pool, variant === 1 ? 0 : variant === 2 ? 1 : variant === 3 ? 2 : 3);
      return {
        claim: ["Ole rechnet: ", `${fmt(A)} − ${fmt(B)} = ${fmt(claim)}`],
        right: num(truth, { decimal: true, width: 5, mistakes: [mk(claim, "Das ist der Wert von Oles Rechnung. Schreibe die Zahlen mit dem Komma untereinander und rechne noch einmal.", "Schreibe beide Zahlen mit dem Komma genau untereinander und rechne Stelle für Stelle.")] }),
        rightText: fmt(truth),
        ...split,
        hint: "Runde beide Zahlen auf Zehntel und subtrahiere sie im Kopf. Passt Oles Ergebnis ungefähr dazu?",
        retry: `Schreibe ${fmt(A)} und ${fmt(B)} mit dem Komma genau untereinander. Wie viele Stellen hat jede Zahl?`,
        retry2: "Rechne schriftlich mit dem Komma genau untereinander. Fülle fehlende Stellen mit einer Null auf.",
        why: "Beim Addieren und Subtrahieren steht Komma unter Komma.",
        calc: `${A.toFixed(2).replace(".", ",")} − ${B.toFixed(2).replace(".", ",")} = ${truth.toFixed(2).replace(".", ",")}`,
      } as Case;
    }
    const truth = d2(A + B);
    // Variante 2 braucht einen Übertrag bei den Zehnteln
    const tenthsCarry = (a10 + Math.floor(b100 / 10)) >= 10;
    const claim = variant === 1 ? (a10 + b100) / 100 : variant === 2 ? d2(truth - 1) : variant === 3 ? d2(Math.abs(B - A)) : d2(truth * 10);
    if (variant === 2 && !tenthsCarry) return null;
    // Die Rechnung darf nur zu einer der angebotenen Fehlerarten passen (ohne Übertrag entfällt „Übertrag vergessen“)
    const erklaert = [(a10 + b100) / 100, tenthsCarry ? d2(truth - 1) : NaN, d2(Math.abs(B - A)), d2(truth * 10)];
    if (erklaert.filter((v) => Math.abs(v - claim) < 1e-9).length > 1) return null;
    if (Math.abs(claim - truth) < 1e-9) return null;
    const pool: [string, string][] = [
      ["Die Ziffern standen nicht richtig untereinander.", `${fmt(A)} hat eine Nachkommastelle, ${fmt(B)} zwei. Welche Stelle steht im Ergebnis unter welcher?`],
      ["Der Übertrag bei den Zehnteln wurde vergessen.", `Addiere die Zehntel ${a10} und ${Math.floor(b100 / 10)}. Was passiert bei dem Ergebnis?`],
      ["Es wurde statt addiert subtrahiert.", `Rechne ${fmt(B)} − ${fmt(A)} oder umgekehrt. Ist das Lenas Ergebnis?`],
      ["Das Komma wurde um eine Stelle verschoben.", "Schätze mit gerundeten Zahlen, ob Lenas Ergebnis ungefähr stimmt."],
    ];
    const split = poolSplit(pool, variant === 1 ? 0 : variant === 2 ? 1 : variant === 3 ? 2 : 3);
    return {
      claim: ["Lena rechnet: ", `${fmt(A)} + ${fmt(B)} = ${fmt(claim)}`],
      right: num(truth, { decimal: true, width: 5, mistakes: [mk(claim, "Das ist der Wert von Lenas Rechnung. Schreibe die Zahlen mit dem Komma untereinander und rechne noch einmal.", "Schreibe beide Zahlen mit dem Komma genau untereinander und rechne Stelle für Stelle.")] }),
      rightText: fmt(truth),
      ...split,
      hint: "Runde beide Zahlen auf Zehntel und addiere sie im Kopf. Passt Lenas Ergebnis ungefähr dazu?",
      retry: `Schreibe ${fmt(A)} und ${fmt(B)} mit dem Komma genau untereinander. Wie viele Stellen hat jede Zahl?`,
      retry2: "Rechne schriftlich mit dem Komma genau untereinander. Fülle fehlende Stellen mit einer Null auf.",
      why: "Beim Addieren und Subtrahieren steht Komma unter Komma.",
      calc: `${A.toFixed(2).replace(".", ",")} + ${B.toFixed(2).replace(".", ",")} = ${truth.toFixed(2).replace(".", ",")}`,
    } as Case;
  });
}

function caseMixedSub(rng: Rng): Case {
  return retry(() => {
    const r = pick(rng, [4, 5, 6, 8, 10]);
    const q = randInt(rng, 1, r - 2), t = randInt(rng, q + 1, r - 1);
    const p = randInt(rng, 2, 6), s = p - randInt(rng, 1, 2);
    if (s < 1) return null;
    const x = Q(p * r + q, r), y = Q(s * r + t, r);
    const truth = sub(x, y);
    if (truth.n <= 0 || truth.d === 1) return null;
    const claimWhole = p - s, claimNum = t - q;
    return {
      claim: ["Tom rechnet: ", mixedShow(p, q, r), " − ", mixedShow(s, t, r), " = ", claimWhole ? mixedShow(claimWhole, claimNum, r) : fracNum(claimNum, r)],
      right: frMag(fr(truth.n, truth.d)),
      rightText: qs(truth, "frac"),
      errorRight: "Bei den Brüchen wurde der kleinere Zähler vom größeren abgezogen.",
      errorWrong: [
        ["Die Nenner wurden auch abgezogen.", `Der Nenner im Ergebnis ist ${r} wie in der Aufgabe. Schau auf die Zähler.`],
        ["Die Ganzen wurden addiert statt abgezogen.", `Vergleiche die Ganzen ${p} und ${s} mit dem Ganzen im Ergebnis. Was wurde gerechnet?`],
        ["Es wurde statt abgezogen addiert.", `Im Ergebnis steht der Zähler ${claimNum}. Welche Rechnung mit ${q} und ${t} ergibt ihn?`],
      ],
      hint: `Schätze: ${p} − ${s} ist ungefähr ${p - s}. Ist das Ergebnis von Tom ungefähr so groß?`,
      retry: `Welcher Bruch ist größer, ${q}/${r} oder ${t}/${r}? Kann man dann den kleineren Zähler vom größeren abziehen, ohne etwas zu verändern?`,
      retry2: `Zerlege ein Ganzes in ${r}/${r}. Dann kannst du die Brüche voneinander abziehen.`,
      why: "Ist der abzuziehende Bruch größer, muss man ein Ganzes in Teile zerlegen.",
      calc: `${p} ${q}/${r} − ${s} ${t}/${r} = ${(p - 1) * r + q + r}/${r} − ${s * r + t}/${r} = ${qs(truth, "frac")}`,
    } as Case;
  });
}

function fehlerdetektiv(level: Level, rng: Rng): Draft {
  const c: Case = level === 1
    ? (coin(rng) ? caseAddFrac(rng, false) : caseSubFrac(rng))
    : level === 2
      ? (coin(rng) ? caseDecAdd(rng, false) : caseDecAdd(rng, true))
      : (coin(rng) ? caseMixedSub(rng) : caseAddFrac(rng, true));
  const choose = choiceM(rng, c.errorRight, c.errorWrong.map(([o]) => o), (option) => c.errorWrong.find(([o]) => o === option)![1], 4);
  const rightLine: Inline[] = ex("Das richtige Ergebnis ist ", c.right, ".");
  const steps: Step[] = [
    { ...step("Welcher Fehler steckt in der Rechnung?", [{ t: "text", parts: c.claim }, choose], c.hint,
      `${c.errorRight}; ${c.why}`), hintRetry: c.retry },
    { ...step("Rechne richtig.", [{ t: "text", parts: rightLine }],
      "Rechne die Aufgabe noch einmal und beachte, was beim Fehler schiefging.",
      `${c.calc}.; ${c.why}`), hintRetry: c.retry2 },
  ];
  return { steps };
}

// ===========================================================================
// knobel-klassenfahrt: Bus oder Autos?

const DESTS = ["zum Museum in Hannover", "ins Schullandheim an der Nordsee", "zum Zoo in Bremen", "zum Freizeitpark im Harz", "zur Burg im Harz", "ins Schwimmbad in Celle"];

/** teilt einen Betrag (in Cent) in n verschiedene Posten zwischen lo und hi Cent (Beispiel-Lösung) */
function splitInRange(rng: Rng, total: number, n: number, lo: number, hi: number): number[] {
  return retry(() => {
    const parts: number[] = [];
    let rest = total;
    for (let i = 0; i < n - 1; i++) {
      const left = n - 1 - i;
      const min = Math.max(lo, rest - left * hi);
      const max = Math.min(hi, rest - left * lo);
      if (min > max) return null;
      const v = randInt(rng, min, max);
      parts.push(v);
      rest -= v;
    }
    if (rest < lo || rest > hi) return null;
    parts.push(rest);
    return new Set(parts).size === n ? parts : null;
  });
}

function klassenfahrt(level: Level, rng: Rng): Draft {
  const dest = pick(rng, DESTS);
  const nCars = level === 1 ? 3 : level === 2 ? 4 : 5;
  const given = level === 1 ? 1 : level === 2 ? 1 : 2;
  const free = nCars - given;
  // Beträge in Cent, alles auf ganze Cent
  const lo = level === 3 ? 3000 : 2500;
  const hi = level === 1 ? 6000 : level === 2 ? 5500 : 5000;
  const bus = randInt(rng, nCars * 3500, nCars * 4500 + 2000) / 10 * 10 + randInt(rng, 0, 9) * 10;
  // Gesamtkosten der Autos: ein Stück unter dem Bus
  const saving = randInt(rng, 6, 40) * 50 + randInt(rng, 0, 1) * 10;
  const carsTotal = bus - saving;
  const givenCents = splitInRange(rng, 0 + randInt(rng, given * lo, given * hi), given, lo, hi);
  const restTotal = carsTotal - givenCents.reduce((x, y) => x + y, 0);
  if (restTotal < free * lo + 100 || restTotal > free * hi - 100) return klassenfahrt(level, rng);
  const sample = splitInRange(rng, restTotal, free, lo, hi);
  const eu = (c: number) => money(c / 100);
  const member = `x >= ${lo / 100} and x <= ${hi / 100}`;
  const carNames = Array.from({ length: nCars }, (_, i) => `Auto ${i + 1}`);
  const givenText = givenCents.map((c, i) => `${carNames[i]} braucht Benzin für ${eu(c)}`).join(", ");
  const fields = sample.map((c) => num(c / 100, {
    decimal: true, money: true, unit: "€", width: 6, accept: member,
    acceptMessage: `Ein Auto kostet mindestens ${eu(lo)} und höchstens ${eu(hi)}. Wähle einen Betrag in diesem Bereich.`,
    sum: { group: "autos", total: restTotal / 100, message: `Zusammen müssen die freien Autos ${eu(restTotal)} kosten. Rechne deine Beträge zusammen.` },
  }));
  const content: Content[] = [text(...fields.flatMap((f, i): Inline[] => [`${carNames[given + i]}: `, f, i < fields.length - 1 ? "   " : ""]))];
  const diffGap = num(saving / 100, {
    decimal: true, money: true, unit: "€", width: 6,
    mistakes: [mk(d2(bus / 100 + carsTotal / 100), "Gesucht ist der Unterschied, nicht die Summe. Subtrahiere.", "Ziehe den kleineren Betrag vom größeren ab, mit dem Komma untereinander.")],
  });
  return {
    intro: [text(`Die Klasse fährt ${dest}. Der Bus kostet ${eu(bus)}. Die Eltern fahren lieber mit ${nCars} Autos, die zusammen genau ${eu(carsTotal)} Benzin brauchen. ${givenText}. Jedes Auto braucht Benzin für mindestens ${eu(lo)} und höchstens ${eu(hi)}.`)],
    steps: [
      { ...step(`Wie viel Benzin brauchen ${free === 1 ? "das übrige Auto" : `die übrigen ${free} Autos`}? Finde Beträge, die zu den Angaben passen. Es gibt viele Möglichkeiten.`,
        content,
        `Die Autos brauchen zusammen ${eu(carsTotal)}. Wie viel davon ist schon vergeben?`,
        `Zusammen brauchen die Autos ${eu(carsTotal)}.; ${eu(carsTotal)} − ${givenCents.map(eu).join(" − ")} = ${eu(restTotal)} bleiben für die übrigen Autos. Zum Beispiel ${sample.map(eu).join(", ")}.`,
        "Zähle die Beträge zusammen und vergleiche mit der Summe, die für die übrigen Autos bleibt."),
        hintRetry: "Teile die Summe, die für die übrigen Autos bleibt, in Beträge. Jeder muss zwischen dem kleinsten und größten erlaubten Betrag liegen." },
      step("Wie viel Euro sparen die Autos gegenüber dem Bus?", [text("Sie sparen ", diffGap, ".")],
        `Vergleiche die Kosten ${eu(bus)} des Busses mit den Kosten der Autos.`,
        `${eu(bus)} − ${eu(carsTotal)} = ${eu(saving)}.; Das sparen die Autos gegenüber dem Bus.`,
        "Schreibe die beiden Beträge mit dem Komma untereinander und subtrahiere von rechts."),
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
