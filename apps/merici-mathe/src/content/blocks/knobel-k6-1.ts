// Klasse 6 · Kapitel 1 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Brüchen, Prozenten, Mischungen und
// Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct),
// Begründungen sind eine Auswahl („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Rng } from "../types";
import { choiceM, num, selectM } from "./util-f7-k3b";
import { coin, type Draft, fmt, gcd, mk as mk0, NAMES7, pick, randInt, retry, shuffle, step as step0, text } from "./util-f7-k3a";
import type { Step } from "../types";
import { figure, poly, seg, txt } from "./util-f6-k3";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];

/** Bruch zum Anzeigen (Zähler und Nenner feste Zahlen) */
const fr = (n: number, d: number): Inline => ({ frac: { num: n, den: d } });
const money = (x: number) => { const v = Number(x.toFixed(2)); return Number.isInteger(v) ? `${fmt(v)} €` : `${v.toFixed(2).replace(".", ",")} €`; };
const eur = (v: number, extra: Partial<NumberGap> = {}): NumberGap => {
  const w = Number(v.toFixed(2));
  return num(w, { decimal: !Number.isInteger(w), money: true, unit: "€", width: 6, ...extra });
};
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Fehlerhinweis mit eigenem „So kommst du weiter“ (sonst setzt die App einen allgemeinen Satz ein) */
const NEXT = "Lies die Aufgabe noch einmal und rechne mit den Zahlen der Aufgabe Schritt für Schritt nach.";
const mk = (value: number, message: string, next = NEXT) => ({ ...mk0(value, message), next });
const NEXT_CHOICE = "Lies die Aussagen noch einmal und prüfe sie an den Zahlen der Aufgabe.";
/** Auswahlfelder: jede falsche Option bekommt ein eigenes „So kommst du weiter“ */
function nextFor(c: unknown): unknown {
  if (Array.isArray(c)) return c.map(nextFor);
  if (!c || typeof c !== "object") return c;
  const o = c as Record<string, unknown>;
  if ((o.t === "choice" || o.gap === "select") && Array.isArray(o.mistakes)) {
    return { ...o, mistakes: (o.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? NEXT_CHOICE })) };
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(o)) out[key] = nextFor(value);
  return out;
}
/** Einfachauswahl mit gezieltem „So kommst du weiter“ je falscher Option */
function choiceX(rng: Rng, correct: string, distractors: string[], message: (option: string) => string, nextFn: (option: string) => string, count = 4): Content {
  const c = choiceM(rng, correct, distractors, message, count) as Extract<Content, { t: "choice" }>;
  return { ...c, mistakes: (c.mistakes ?? []).map((m) => ({ ...m, next: nextFn(c.options[m.option]) })) };
}
/** Vermutung ohne Wertung: jede Wahl zählt. `richtig` ist die zutreffende Antwort, sie steht bei „Lösung zeigen“ und im Lösungsweg. */
const guess = (question: string, options: string[], richtig: number, content: Content[] = []): Step => ({
  instruction: `Vermute zuerst: ${question}`,
  content: [...content, { t: "choice", options, answer: [richtig], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler. Gleich prüfst du sie.",
});
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => {
  const s = step0(instruction, content, hint, explanation);
  return { ...s, content: nextFor(s.content) as Content[] };
};
// ===========================================================================
// knobel-aegypt: Ägyptische Brüche. Brote gerecht verteilen, jeder bekommt nur Stücke der Form 1/n.

interface Decomp { n: number; d: number; dens: number[] }

/** alle Zerlegungen von n/d in k verschiedene Stammbrüche (Nenner streng aufsteigend, mindestens minDen) */
function decompose(n: number, d: number, k: number, minDen: number): number[][] {
  const out: number[][] = [];
  if (k === 1) {
    if (n > 0 && d % n === 0 && d / n >= minDen) out.push([d / n]);
    return out;
  }
  const lo = Math.max(minDen, Math.floor(d / n) + 1);
  const hi = Math.floor((k * d) / n);
  for (let x = lo; x <= hi; x++) {
    const nn = n * x - d;
    if (nn <= 0) continue;
    const dd = d * x;
    const g = gcd(nn, dd);
    for (const rest of decompose(nn / g, dd / g, k - 1, x + 1)) out.push([x, ...rest]);
  }
  return out;
}

/** Summen aus k Stammbrüchen mit kleinen Nennern, die sich genau auf eine Weise zerlegen lassen */
function buildPool(k: number, maxDen: number, maxD: number): Decomp[] {
  const pool: Decomp[] = [];
  const seen = new Set<string>();
  const rec = (from: number, picked: number[]) => {
    if (picked.length === k) {
      let n = 0;
      let d = 1;
      for (const x of picked) { n = n * x + d; d *= x; const g = gcd(n, d); n /= g; d /= g; }
      const key = `${n}/${d}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (d > maxD || n < 2 || n >= d) return;
      const all = decompose(n, d, k, 2);
      if (all.length === 1) pool.push({ n, d, dens: all[0] });
      return;
    }
    for (let x = from; x <= maxDen; x++) rec(x + 1, [...picked, x]);
  };
  rec(2, []);
  return pool;
}

/** größter Stammbruch, der in n/d passt */
const greedy = (n: number, d: number) => Math.ceil(d / n);
const POOL_2 = buildPool(2, 30, 40);
/** Stufe 1: das größte passende Stück ist 1/2, 1/3 oder 1/4 */
const POOL_2_BIG = [2, 3, 4].map((a) => POOL_2.filter((p) => p.dens[0] === a && greedy(p.n, p.d) === a));
/** Stufe 2: mit dem größten passenden Stück geht es nicht auf */
const POOL_2_SKIP = buildPool(2, 40, 60).filter((p) => p.dens[0] > greedy(p.n, p.d));
/** drei Stammbrüche: erst der größte, der passt, dann ein Rest, der sich auf genau eine Weise in zwei zerlegen lässt */
const POOL_3: Decomp[] = [];
for (let d = 4; d <= 40; d++) for (let n = 2; n < d; n++) {
  if (gcd(n, d) !== 1) continue;
  const a = greedy(n, d);
  const rn = n * a - d, rd = d * a;
  if (rn <= 0) continue;
  const g = gcd(rn, rd);
  const rest = decompose(rn / g, rd / g, 2, a + 1);
  if (rest.length === 1 && rest[0][1] <= 40) POOL_3.push({ n, d, dens: [a, ...rest[0]] });
}

const LOAVES: [string, string, string][] = [["Brote", "Brot", "Arbeiter"], ["Fladenbrote", "Fladen", "Arbeiter"], ["Honigkuchen", "Kuchen", "Kinder"], ["Laibe Käse", "Laib", "Hirten"]];

/** p Brote als Bild */
function loaves(p: number): Content {
  const items: FigureItem[] = [];
  for (let i = 0; i < p; i++) {
    const x = (i % 5) * 4, y = Math.floor(i / 5) * 3;
    items.push(poly([[x, y], [x + 3, y], [x + 3, y + 2], [x, y + 2]], { fill: "coral" }));
  }
  return figure(items);
}

function aegypt(level: Level, rng: Rng): Draft {
  const [many, one, who] = pick(rng, LOAVES);
  const { p, q, n, d, dens } = retry(() => {
    const dec = pick(rng, level === 1 ? pick(rng, POOL_2_BIG) : level === 2 ? POOL_2_SKIP : POOL_3);
    const f = randInt(rng, 1, 3);
    return dec.n * f <= 15 && dec.d * f <= 60 && dec.d * f >= 4 ? { ...dec, p: dec.n * f, q: dec.d * f } : null;
  });
  const share = `${n}/${d}`;
  const unit = (den: number | NumberGap): Inline => ({ frac: { num: 1, den } });
  const picture = loaves(p);
  const intro = [text(`Im alten Ägypten gab es den Lohn in Brot. Die Ägypter rechneten nur mit Stammbrüchen (Zähler 1). ${q} ${who} teilen ${p} ${many} gerecht auf.`), picture];
  const openFields = (list: number[], total: string): Content => {
    const member = list.map((x) => `x = ${x}`).join(" or ");
    const fields = list.map((x) => num(x, { width: 2, accept: member, distinct: "stamm", acceptMessage: `Mit diesem Nenner kommt nicht ${total} heraus. Rechne beide Stücke gleichnamig zusammen.` }));
    const parts: Inline[] = ["Jeder bekommt "];
    fields.forEach((f, i) => { if (i) parts.push(" und "); parts.push(unit(f), ` ${one}`); });
    parts.push(".");
    return text(...parts);
  };
  const lcmAll = dens.reduce((acc, x) => lcm(acc, x), 1);
  const chain = (list: number[], total: string) => `${list.map((x) => `1/${x}`).join(" + ")} = ${list.map((x) => `${lcmAll / x}/${lcmAll}`).join(" + ")} = ${total}`;
  if (level < 3) {
    const g = greedy(n, d);
    const [gn, gd] = reduce(n * g - d, d * g);
    const find = step(`Niemand soll Krümel bekommen. Jeder erhält zwei verschieden große Stücke der Form 1/n. Welche?`,
      [openFields(dens, share)],
      level === 1 ? "Wie viel bekommt jeder insgesamt? Welches große Stück passt da sicher hinein?" : "Rechne für ein großes Stück aus, was noch fehlt. Ist der Rest wieder ein Stück 1/n?",
      level === 1
        ? `Jeder bekommt ${p} von ${q} Teilen, also ${share}.; Das größte passende Stück ist 1/${dens[0]}. Dann fehlt noch 1/${dens[1]}.; ${chain(dens, share)}.`
        : `Das größte passende Stück wäre 1/${g}. Dann fehlt ${gn}/${gd}, das ist kein einzelnes Stück 1/n.; Mit dem kleineren Stück 1/${dens[0]} fehlt noch 1/${dens[1]}.; ${chain(dens, share)}.`);
    const found: Step = { ...find, hintRetry: level === 1
      ? `Gib jedem zuerst das größte Stück 1/n, das in ${share} hineinpasst. Rechne dann, was noch fehlt.`
      : "Passt der Rest nicht, dann nimm als erstes Stück das nächstkleinere und rechne neu." };
    return {
      intro,
      steps: level === 1 ? [found] : [
        guess("Jeder bekommt zuerst das größte Stück 1/n, das passt. Kommt man so immer mit zwei Stücken aus?", ["Ja, das führt immer zum Ziel", "Nein, manchmal bleibt ein Rest, der kein Stück 1/n ist"], 1),
        found,
      ],
    };
  }
  const a = dens[0];
  const rg = gcd(n * a - d, d * a);
  const rn = (n * a - d) / rg, rd = (d * a) / rg;
  const restText = `${rn}/${rd}`;
  return {
    intro,
    steps: [
      { ...step("Schneidet zuerst für jeden das größte Stück 1/n, das für alle reicht. Wie groß ist es?",
        [text("Jeder bekommt zuerst ", unit(num(a, { width: 2, mistakes: [
          mk(a - 1, `So große Stücke reichen nicht für alle ${q}.`, "Vergleiche das Stück mit dem, was jedem zusteht."),
          mk(a + 1, "Das reicht für alle, aber es geht noch ein größeres Stück.", "Probiere den nächstkleineren Nenner."),
        ] })), ` ${one}.`)],
        `Jedem stehen ${share} ${one} zu. Welcher Stammbruch ist gerade noch kleiner?`,
        `Jedem stehen ${share} zu.; 1/${a} ist kleiner. ${a === 2 ? "Ein ganzer wäre zu viel." : `1/${a - 1} wäre zu groß.`}`),
        hintRetry: `Vergleiche ${share} mit 1/2, 1/3, 1/4 und so weiter.` },
      { ...step("Wie viel steht jedem danach noch zu?",
        [text("Noch ", { frac: { num: num(rn, { width: 2 }), den: num(rd, { width: 3 }), reduce: "remark" } }, ` ${one}.`)],
        `Nimm das erste Stück von ${share} weg. Mache die Brüche vorher gleichnamig.`,
        `${share} − 1/${a} = ${restText}.`),
        hintRetry: `Welchen gemeinsamen Nenner haben ${d} und ${a}?` },
      { ...step("Den Rest bekommt jeder in zwei verschiedenen Stücken der Form 1/n. In welchen?",
        [openFields(dens.slice(1), restText)],
        `Mach es wie am Anfang: Welches große Stück passt in ${restText}?`,
        `In ${restText} passt 1/${dens[1]}.; Dann fehlt noch 1/${dens[2]}.; Zusammen ist es ${chain(dens, share)}.`),
        hintRetry: `Suche den größten Stammbruch in ${restText} und ziehe ihn ab.` },
    ],
  };
}

// ===========================================================================
// knobel-wunderbruch: Falsches Kürzen durch Streichen gleicher Ziffern, das manchmal stimmt

interface Strike { a: number; x: number; b: number; num: number; den: number }
const ALL_STRIKES: Strike[] = [];
for (let a = 1; a <= 9; a++) for (let x = 1; x <= 9; x++) for (let b = 1; b <= 9; b++) {
  const num_ = 10 * a + x;
  const den = 10 * x + b;
  if (num_ >= den || (a === x && x === b)) continue;
  ALL_STRIKES.push({ a, x, b, num: num_, den });
}
const isWonder = (s: Strike) => s.num * s.b === s.den * s.a;
const WONDER = ALL_STRIKES.filter(isWonder);
const PLAIN = ALL_STRIKES.filter((s) => !isWonder(s) && s.a < s.b);
const reduce = (n: number, d: number): [number, number] => { const g = gcd(n, d); return [n / g, d / g]; };
const strikeText = (s: Strike) => `${s.num}/${s.den}`;
const fracText = (n: number, d: number) => { const [p, q] = reduce(n, d); return q === 1 ? `${p}` : `${p}/${q}`; };
const reducedGap = (n: number, d: number): Inline => {
  const [p, q] = reduce(n, d);
  return { frac: { num: num(p, { width: 2 }), den: num(q, { width: 2 }), reduce: "remark" } };
};
/** Lücke in der Mitte: Zähler aX, Nenner Xb; welche Ziffer? */
function digitPuzzle(w: Strike): { content: Content[]; explanation: string; hint: string; retry: string } {
  const gap = num(w.x, { width: 1 });
  return {
    content: [text(`${w.a}☐/☐${w.b} soll sich durch Streichen von ☐ zu ${w.a}/${w.b} kürzen lassen. Beide ☐ sind dieselbe Ziffer.`), text("Die Ziffer ist ", gap, ".")],
    explanation: `Mit ${w.x} heißt der Bruch ${strikeText(w)}.; Gekürzt sind ${strikeText(w)} und ${w.a}/${w.b} beide ${fracText(w.a, w.b)}.`,
    hint: `Der Bruch soll so groß sein wie ${w.a}/${w.b}. Probiere Ziffern aus.`,
    retry: `Teste eine Ziffer: Ist Zähler mal ${w.b} so groß wie Nenner mal ${w.a}?`,
  };
}

function wunderbruch(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES7);
  const w = pick(rng, WONDER);
  const shown = `${name} kürzt ${strikeText(w)}, indem die ${w.x} oben und unten durchgestrichen wird. Heraus kommt ${w.a}/${w.b}. Und das stimmt sogar!`;
  if (level === 1) {
    const s = pick(rng, PLAIN.filter((p) => gcd(p.num, p.den) > 1 && p.num !== w.num));
    const [rn, rd] = reduce(s.num, s.den);
    const other = pick(rng, WONDER.filter((o) => o.num !== w.num));
    const near = PLAIN.filter((p) => p.num !== s.num && Math.abs(p.num / p.den - p.a / p.b) < 0.2);
    const decoys: Strike[] = [];
    while (decoys.length < 3) decoys.push(pick(rng, near.filter((p) => decoys.every((o) => o.num !== p.num && o.den !== p.den))));
    const hunt = choiceM(rng, strikeText(other), decoys.map(strikeText), (o) => `Streiche bei ${o} und kürze dann richtig. Kommt zweimal dasselbe heraus?`, 4);
    return {
      intro: [text(shown)],
      steps: [
        guess(`Ist das Durchstreichen eine Regel, die immer klappt?`, ["Ja, das klappt bei jedem Bruch", "Nur bei manchen Brüchen", "Nur bei diesem einen Bruch"], 1),
        { ...step(`Teste den Trick an ${strikeText(s)}. Streichen würde ${s.a}/${s.b} liefern. Was kommt beim richtigen Kürzen heraus?`,
          [text(fr(s.num, s.den), " = ", reducedGap(s.num, s.den))],
          `Welche Zahl teilt ${s.num} und ${s.den} zugleich?`,
          `${strikeText(s)} lässt sich durch ${gcd(s.num, s.den)} kürzen.; Heraus kommt ${rn}/${rd}, der Trick liefert ${s.a}/${s.b}.; Hier geht der Trick schief.`),
          hintRetry: `Probiere die Teiler von ${s.num}. Welcher teilt auch ${s.den}?` },
        { ...step("Es gibt aber noch mehr Brüche, bei denen der Trick klappt. Welcher ist es?", [hunt],
          "Streiche bei jedem Bruch die doppelte Ziffer. Hat der neue Bruch denselben Wert?",
          `Bei ${strikeText(other)} bleibt ${other.a}/${other.b}.; Gekürzt sind beide ${fracText(other.a, other.b)}.`),
          hintRetry: "Vergleiche über Kreuz: alter Zähler mal neuer Nenner und alter Nenner mal neuer Zähler." },
      ],
    };
  }
  if (level === 2) {
    const others = shuffle(rng, WONDER.filter((o) => o.num !== w.num));
    const long = (o: Strike, k: number) => ({ n: Number(`${o.a}${String(o.x).repeat(k)}`), d: Number(`${String(o.x).repeat(k)}${o.b}`), a: o.a, b: o.b });
    const eq = (l: ReturnType<typeof long>) => `${l.n}/${l.d} = ${l.a}/${l.b}`;
    const l2 = long(w, 2);
    const real = [long(w, pick(rng, [2, 3])), long(others[0], pick(rng, [2, 3])), long(others[1], pick(rng, [2, 3]))];
    const fake = retry(() => {
      const f = long(pick(rng, PLAIN), pick(rng, [2, 3]));
      return f.n < f.d && f.n * f.b !== f.d * f.a && Math.abs(f.n / f.d - f.a / f.b) < 0.12 ? f : null;
    });
    const liar = choiceM(rng, eq(fake), real.map(eq), (o) => `Prüfe ${o} über Kreuz. Sind beide Produkte gleich, dann stimmt die Gleichung.`, 4);
    const puzzle = digitPuzzle(others[2]);
    return {
      intro: [text(shown)],
      steps: [
        guess(`Klappt das auch, wenn man mehr ${w.x}er einfügt: ${l2.n}/${l2.d}?`, ["Nein, das war nur Zufall", "Ja, dort klappt es auch", "Nur bei drei Ziffern, bei vier nicht mehr"], 1),
        { ...step("Hier wurden lange Brüche so gekürzt. Drei Gleichungen stimmen, eine ist geschwindelt. Welche?", [liar],
          "Wie prüfst du, ob zwei Brüche denselben Wert haben, ohne lange zu kürzen?",
          `Bei ${eq(fake)} ist ${fake.n} · ${fake.b} = ${fake.n * fake.b}, aber ${fake.d} · ${fake.a} = ${fake.d * fake.a}.; Die anderen drei stimmen. Lange Wunderbrüche gibt es wirklich.`),
          hintRetry: "Rechne bei jeder Gleichung über Kreuz: erster Zähler mal zweiter Nenner und umgekehrt." },
        { ...step("Und noch ein Wunderbruch. Finde die fehlende Ziffer.", puzzle.content, puzzle.hint, puzzle.explanation), hintRetry: puzzle.retry },
      ],
    };
  }
  const v = pick(rng, WONDER.filter((o) => o.num !== w.num));
  const counter = pick(rng, PLAIN.filter((p) => p.num !== w.num && p.num !== v.num && gcd(p.num, p.den) > 1));
  const p1 = digitPuzzle(w), p2 = digitPuzzle(v);
  const ctxt = strikeText(counter);
  const right = `Nein, denn bei ${ctxt} stimmt es nicht. Ein Gegenbeispiel genügt.`;
  const ask = choiceX(rng, right, [
    "Ja, denn bei zwei Brüchen hat es schon geklappt. Das genügt.",
    "Nein, denn Streichen ändert bei jedem Bruch den Wert.",
    "Ja, denn oben und unten wird dieselbe Ziffer weggenommen.",
  ], (option) => option.startsWith("Ja, denn bei")
    ? "Beispiele, die stimmen, beweisen noch nichts. Vielleicht gibt es einen Bruch, bei dem es schiefgeht."
    : option.startsWith("Nein, denn")
      ? "Gerade eben hat das Streichen zweimal den richtigen Wert geliefert."
      : "Gleiches oben und unten wegnehmen ist kein Kürzen. Beim Kürzen teilt man Zähler und Nenner.",
  () => `Teste ${ctxt}: streichen und richtig kürzen. Vergleiche.`, 4);
  return {
    intro: [text("Manche Brüche kann man falsch kürzen und bekommt trotzdem das Richtige: Man streicht einfach eine Ziffer oben und unten.")],
    steps: [
      { ...step("Finde die fehlende Ziffer des ersten Wunderbruchs.", p1.content, p1.hint, p1.explanation), hintRetry: p1.retry },
      { ...step("Und die des zweiten?", p2.content, p2.hint, p2.explanation), hintRetry: p2.retry },
      step(`Darf man die Ziffer in der Mitte also immer streichen? Teste ${ctxt}.`, [ask],
        `Kürze ${ctxt} richtig und vergleiche mit dem gestrichenen Bruch.`,
        `${ctxt} ist ${fracText(counter.num, counter.den)}, Streichen ergibt ${counter.a}/${counter.b}.; Ein einziges Gegenbeispiel widerlegt die Regel.`),
    ],
  };
}

// ===========================================================================
// knobel-preisfalle: Prozent rauf und wieder runter

interface Ware { lead: string; bases: number[] }
const WAREN: Ware[] = [
  { lead: "Ein Fahrrad", bases: [200, 250, 400] },
  { lead: "Ein Skateboard", bases: [50, 80, 100] },
  { lead: "Ein Rucksack", bases: [40, 50, 80] },
  { lead: "Ein Paar Kopfhörer", bases: [50, 80, 100, 120] },
  { lead: "Ein Schulranzen", bases: [200, 250] },
  { lead: "Ein Fußball", bases: [20, 40, 50] },
  { lead: "Ein Tablet", bases: [200, 250, 400] },
];
const RISES: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [3, 4], [1, 6], [3, 5], [1, 9]];
const cutOf = ([p, q]: [number, number]) => reduce(p, p + q);
const cutGap = (rise: [number, number]): Inline => {
  const [cn, cd] = cutOf(rise);
  return { frac: {
    num: num(cn, { width: 2 }),
    den: num(cd, { width: 2, mistakes: [mk(rise[1], "Das ist derselbe Bruchteil wie beim Erhöhen. Der neue Preis ist aber größer, also ist derselbe Bruchteil davon zu viel.", "Rechne in Euro: Wie viel kam dazu? Welcher Bruchteil des neuen Preises ist das?")] }),
    reduce: "remark",
  } };
};

function preisfalle(level: Level, rng: Rng): Draft {
  const ware = pick(rng, WAREN);
  const lead = ware.lead;
  if (level === 3) {
    const rise = pick(rng, RISES);
    const [p, q] = rise;
    const rise2 = pick(rng, RISES.filter((r) => r[0] !== p || r[1] !== q));
    const base = q * pick(rng, [20, 40, 60, 80, 100].filter((m) => m * q <= 600));
    const up = base + (base / q) * p;
    const [cn, cd] = cutOf(rise);
    const [cn2, cd2] = cutOf(rise2);
    return {
      intro: [text(`${lead} kostet ${money(base)}. Der Preis steigt um ${p}/${q}. Später soll es wieder genau ${money(base)} kosten.`)],
      steps: [
        guess("Um welchen Bruchteil muss der neue Preis dafür sinken?", ["Um denselben Bruchteil wie beim Erhöhen", "Um einen kleineren Bruchteil", "Um einen größeren Bruchteil"], 1),
        { ...step("Finde den Bruchteil vom neuen Preis.",
          [text("Der neue Preis muss um ", cutGap(rise), " sinken.")],
          `Wie viel Euro kamen dazu? Welcher Bruchteil vom neuen Preis ist das?`,
          `${p}/${q} von ${money(base)} sind ${money(up - base)}. Der neue Preis ist ${money(up)}.; ${money(up - base)} von ${money(up)} sind ${cn}/${cd}.`),
          hintRetry: "Berechne zuerst den neuen Preis in Euro. Teile dann den Zuschlag durch den neuen Preis." },
        { ...step(`Jetzt ohne Preise: Ein Preis steigt um ${rise2[0]}/${rise2[1]}. Um welchen Bruchteil muss er sinken?`,
          [text("Er muss um ", cutGap(rise2), " sinken.")],
          `Stell dir den Anfangspreis in ${rise2[1]} gleichen Teilen vor. Wie viele Teile hat der neue Preis?`,
          `Der alte Preis hat ${rise2[1]} Teile, der neue ${rise2[1] + rise2[0]}.; Weg müssen ${rise2[0]} von ${rise2[1] + rise2[0]} Teilen, das sind ${cn2}/${cd2}.`),
          hintRetry: "Wähle selbst einen passenden Preis und rechne wie im Schritt davor." },
      ],
    };
  }
  /** alle Preise gehen auf ganze Cent auf */
  const exact = (b: number, p: number) => (b * (10000 - p * p)) % 100 === 0;
  const { base, pct } = retry(() => {
    const b = pick(rng, ware.bases);
    const p = level === 1 ? pick(rng, [10, 20, 25]) : pick(rng, [10, 20, 25, 30, 40]);
    return exact(b, p) ? { base: b, pct: p } : null;
  });
  const up = base * (1 + pct / 100);
  const down = up * (1 - pct / 100);
  const down1 = base * (1 - pct / 100);
  if (level === 1) {
    const stepBack = `Die ${pct} % beim Senken beziehen sich jetzt auf ${money(up)}, nicht auf ${money(base)}. Rechne ${pct} % von ${money(up)}.`;
    const cut = money(base * pct / 100);
    const reason = choiceX(rng,
      `Die ${pct} % beziehen sich beim Senken auf ${money(up)}. Es wird mehr als ${cut} abgezogen.`,
      [
        `Die ${pct} % beziehen sich beim Senken auf ${money(base)}. Es werden genau ${cut} abgezogen.`,
        `Beim Senken nimmt man ${pct} % von ${money(up)}. Das ist weniger als ${cut}.`,
        `Beim Erhöhen kamen mehr als ${pct} % dazu. Deshalb ist der Endpreis zu niedrig.`,
      ], (option) => option.startsWith(`Die ${pct} % beziehen sich beim Senken auf ${money(base)}`)
        ? `Auf welchen Preis beziehen sich die ${pct} % beim zweiten Schritt, auf ${money(base)} oder auf den neuen?`
        : option.startsWith("Beim Senken nimmt")
          ? `${money(up)} ist mehr als ${money(base)}. Sind ${pct} % davon dann mehr oder weniger Euro?`
          : `Beim Erhöhen kamen genau ${pct} % von ${money(base)} dazu. Prüfe den zweiten Schritt.`,
      () => `Vergleiche ${pct} % von ${money(base)} mit ${pct} % von ${money(up)}.`, 4);
    return {
      intro: [text(`${lead} kostet ${money(base)}. Der Preis steigt um ${pct} %. Danach sinkt der neue Preis wieder um ${pct} %.`)],
      steps: [
        guess("Was kostet es am Ende?", [`Wieder genau ${money(base)}`, `Mehr als ${money(base)}`, `Weniger als ${money(base)}`], 2),
        { ...step("Prüfe nach: Berechne beide Preise.",
          [text("Nach dem Erhöhen ", eur(up), "."), text("Nach dem Senken ", eur(down, { mistakes: [mk(base, stepBack, `Berechne ${pct} % von ${money(up)} und ziehe sie ab.`)] }), ".")],
          `Auf welchen Preis beziehen sich die ${pct} % beim Senken?`,
          `${money(base)} + ${money(base * pct / 100)} = ${money(up)}.; ${money(up)} − ${money(up * pct / 100)} = ${money(down)}.`),
          hintRetry: `Rechne erst ${pct} % von ${money(base)}, dann ${pct} % vom neuen Preis.` },
        step("Warum ist das so? Welche Begründung stimmt?", [reason],
          "Wie viel Euro kamen beim Erhöhen dazu, wie viel fielen beim Senken weg?",
          `Es kamen ${money(base * pct / 100)} dazu und fielen ${money(up * pct / 100)} weg.; Der zweite Schritt rechnet von einem größeren Preis aus.`),
      ],
    };
  }
  // Stufe 2: beide Reihenfolgen
  const downUp = down1 * (1 + pct / 100);
  const wrongBack = (first: number) => mk(base, `Der zweite Schritt bezieht sich auf ${money(first)}, nicht auf ${money(base)}.`, `Berechne ${pct} % von ${money(first)} und addiere oder subtrahiere sie.`);
  return {
    intro: [text(`${lead} kostet ${money(base)}. ${pick(rng, NAMES7)} will den Preis um ${pct} % erhöhen und dann um ${pct} % senken. Oder erst senken und dann erhöhen.`)],
    steps: [
      guess("Welche Reihenfolge endet billiger?", ["Erst erhöhen, dann senken", "Erst senken, dann erhöhen", "Beide enden gleich"], 2),
      { ...step("Prüfe nach: Was kostet es am Ende?",
        [text("Erst mehr, dann weniger kostet es ", eur(down, { mistakes: [wrongBack(up)] })), text("Erst weniger, dann mehr kostet es ", eur(downUp, { mistakes: [wrongBack(down1)] }))],
        `Beim zweiten Schritt rechnest du mit dem Preis nach dem ersten Schritt.`,
        `Erst mehr geht von ${money(base)} über ${money(up)} zu ${money(down)}.; Erst weniger geht von ${money(base)} über ${money(down1)} zu ${money(downUp)}.`),
        hintRetry: `Schreibe dir nach dem ersten Schritt den Zwischenpreis auf. Nimm ${pct} % davon.` },
      step("Warum enden beide Reihenfolgen gleich? Welche Begründung stimmt?", [choiceX(rng,
        "Jeder Schritt vervielfacht den Preis. Beim Vervielfachen darf man die Reihenfolge tauschen.",
        [
          "Gleiche Prozente heben sich immer auf, egal in welcher Reihenfolge man rechnet.",
          "Man zieht beide Male gleich viele Euro ab, nur einmal früher und einmal später.",
          "Das ist hier Zufall. Bei einem anderen Preis ist eine der Reihenfolgen billiger.",
        ], (o) => o.startsWith("Gleiche Prozente") ? `Dann müsste am Ende wieder ${money(base)} stehen. Vergleiche.`
          : o.startsWith("Man zieht") ? "Vergleiche die Euro-Beträge der Schritte. Sind sie in beiden Reihenfolgen gleich?"
            : "Probiere einen anderen Preis aus. Ändert sich die Gleichheit?",
        () => "Schau dir an, womit der Preis in jedem Schritt multipliziert wird.", 4)],
        `Mit welcher Zahl muss man den Preis beim Erhöhen multiplizieren, mit welcher beim Senken?`,
        `Erhöhen heißt mal ${fmt(Number((1 + pct / 100).toFixed(2)))}, senken mal ${fmt(Number((1 - pct / 100).toFixed(2)))}.; Beim Multiplizieren ist die Reihenfolge egal.`),
    ],
  };
}

// ===========================================================================
// knobel-sirup: Mischungen schmecken

const DRINKS: [string, string][] = [["Sirup", "Wasser"], ["Himbeersirup", "Sprudel"], ["Holundersirup", "Wasser"], ["Apfelsaft", "Mineralwasser"], ["Orangensaft", "Wasser"]];

function sirup(level: Level, rng: Rng): Draft {
  const [s, w] = pick(rng, DRINKS);
  const who = pick(rng, NAMES7);
  const strip = (title: string, a: number, b: number): Content => ({ t: "strip", title, labels: [s, w], values: [a, b] });
  const shareGap = (a: number, b: number): Inline => {
    const [p, q] = reduce(a, a + b);
    return { frac: {
      num: num(p, { width: 2 }),
      den: num(q, { width: 2, mistakes: [mk(b, `Das ist nur der ${w}. Der Anteil bezieht sich auf das ganze Getränk.`, "Zähle zuerst alle Gläser im Krug.")] }),
      reduce: "remark",
    } };
  };
  if (level === 1) {
    // nur Paare, bei denen eine naive Regel scheitert: der schwächere Krug hat mehr Sirup oder den kleineren Unterschied
    const [a, b, c, d] = retry(() => {
      const a = randInt(rng, 1, 6), b = randInt(rng, 2, 9), c = randInt(rng, 1, 6), d = randInt(rng, 2, 9);
      const s1 = a / (a + b), s2 = c / (c + d);
      if (a >= b || c >= d || Math.abs(s1 - s2) <= 0.005 || Math.abs(s1 - s2) >= 0.09) return null;
      const [ws, ww, ls, lw] = s1 > s2 ? [a, b, c, d] : [c, d, a, b];
      return ls > ws || lw - ls < ww - ws ? [a, b, c, d] : null;
    });
    const moreA = a / (a + b) > c / (c + d);
    const verdict = selectM(["Krug A", "Krug B"], moreA ? 0 : 1, () => "Vergleiche die beiden Anteile. Mache die Brüche gleichnamig.");
    verdict.mistakes = (verdict.mistakes ?? []).map((m) => ({ ...m, next: "Bringe beide Anteile auf denselben Nenner und vergleiche die Zähler." }));
    return {
      intro: [text(`Geschmackstest: In Krug A mischt ${who} ${a} Gläser ${s} mit ${b} Gläsern ${w}. In Krug B sind es ${c} Gläser ${s} und ${d} Gläser ${w}.`)],
      steps: [
        guess(`In welchem Krug schmeckt es kräftiger nach ${s}?`, ["In Krug A", "In Krug B", "Beide schmecken gleich"], moreA ? 0 : 1),
        { ...step(`Prüfe nach: Welcher Anteil im Krug ist ${s}?`,
          [text("In Krug A sind ", shareGap(a, b), ` ${s}.`), text("In Krug B sind ", shareGap(c, d), ` ${s}.`)],
          "Wie viele Gläser sind insgesamt in jedem Krug?",
          `In Krug A sind es ${a} von ${a + b} Gläsern, in Krug B ${c} von ${c + d}.`),
          hintRetry: `Der Anteil ist Gläser ${s} durch alle Gläser.` },
        { ...step("Also, welcher schmeckt kräftiger?", [text("Kräftiger schmeckt ", verdict, ".")],
          "Vergleiche die beiden Brüche mit einem gemeinsamen Nenner.",
          `Mit gemeinsamem Nenner sind es ${a * (c + d)}/${(a + b) * (c + d)} und ${c * (a + b)}/${(a + b) * (c + d)}.; Der größere Zähler gewinnt.`),
          hintShow: [strip("Krug A", a, b), strip("Krug B", c, d)] },
      ],
    };
  }
  if (level === 2) {
    const [a, b, k] = retry(() => {
      const a = randInt(rng, 1, 6), b = randInt(rng, 1, 6), k = randInt(rng, 1, 4);
      return a !== b && gcd(a, b) === 1 ? [a, b, k] : null;
    });
    const up = a < b;
    const right = up
      ? "Die neuen Gläser sind halb und halb. Das ist kräftiger als vorher, also schmeckt es kräftiger."
      : "Die neuen Gläser sind halb und halb. Das ist schwächer als vorher, also schmeckt es wässriger.";
    const reason = choiceX(rng, right, [
      `Von beiden kommt gleich viel dazu. Deshalb bleibt das Verhältnis ${s} zu ${w} gleich.`,
      `Der Unterschied zwischen ${s} und ${w} bleibt gleich. Also schmeckt es wie vorher.`,
      up ? `Es kommt ${w} dazu, und ${w} verdünnt immer. Also schmeckt es wässriger.` : `Es kommt ${s} dazu, und ${s} macht immer kräftiger. Also schmeckt es kräftiger.`,
    ], (o) => o.startsWith("Von beiden") ? "Vergleiche die Anteile vorher und nachher. Sind sie wirklich gleich?"
      : o.startsWith("Der Unterschied") ? "Gleicher Unterschied heißt nicht gleicher Anteil. Vergleiche 1 zu 2 mit 11 zu 12."
        : "Es kommen beide Zutaten dazu. Schau auf den Anteil, nicht nur auf eine Zutat.",
    () => "Vergleiche deine beiden Anteile.", 4);
    return {
      intro: [text(`${who} mischt ${a} Gläser ${s} mit ${b} Gläsern ${w}. Dann gießt ${who} noch ${k} ${k === 1 ? "Glas" : "Gläser"} ${s} und ${k} ${k === 1 ? "Glas" : "Gläser"} ${w} dazu.`)],
      steps: [
        guess("Wie schmeckt es jetzt?", ["Genau wie vorher", `Kräftiger nach ${s}`, "Wässriger"], up ? 1 : 2),
        { ...step(`Prüfe nach: Welcher Anteil ist ${s}?`,
          [text("Vorher sind ", shareGap(a, b), ` ${s}.`), text("Nachher sind ", shareGap(a + k, b + k), ` ${s}.`)],
          `Wie viele Gläser sind vorher im Krug, wie viele nachher?`,
          `Vorher ${a} von ${a + b} Gläsern.; Nachher ${a + k} von ${a + b + 2 * k} Gläsern.`),
          hintRetry: `Nachher sind es mehr ${s} und mehr ${w}. Zähle beides neu.` },
        { ...step("Warum ist das so?", [reason],
          "Was für ein Gemisch wird dazugegossen? Wie stark schmeckt es allein?",
          "Die zugegossenen Gläser sind zur Hälfte das eine und zur Hälfte das andere.; Der Geschmack rückt deshalb in Richtung Hälfte."),
          hintShow: [strip("Vorher", a, b), strip("Nachher", a + k, b + k)] },
      ],
    };
  }
  // Stufe 3: aus zwei Krügen auf ein Ziel mischen
  const middle = randInt(rng, 0, 3) === 0; // manchmal liegt das Ziel genau in der Mitte, dann stimmt „gleich viele“
  const { i, j, t, n, x } = retry(() => {
    const i = randInt(rng, 1, 7), j = randInt(rng, i + 2, 9), t = randInt(rng, i + 1, j - 1), n = randInt(rng, 6, 24);
    const x = (n * (j - t)) / (j - i);
    return (2 * t === i + j) === middle && Number.isInteger(x) && x >= 2 && n - x >= 2 && (n * t) % 10 === 0 ? { i, j, t, n, x } : null;
  });
  const rat = (v: number) => { const g = gcd(v, 10 - v); return `${v / g} : ${(10 - v) / g}`; };
  const y = n - x;
  const juice = (n * t) / 10;
  const wrongHalf = n % 2 === 0 && x !== n / 2 ? [mk(n / 2, "Gleich viel aus beiden Krügen ergibt die Mitte zwischen den Anteilen. Das Ziel liegt aber nicht in der Mitte.", "Rechne nach, wie viel Saft in deiner Mischung ist.")] : [];
  return {
    intro: [text(`In Krug A sind ${s} und ${w} im Verhältnis ${rat(i)} gemischt, in Krug B im Verhältnis ${rat(j)}. ${who} will ${n} Gläser mit dem Verhältnis ${rat(t)}.`)],
    steps: [
      guess("Aus welchem Krug kommen mehr Gläser?", ["Mehr aus Krug A", "Mehr aus Krug B", "Gleich viele"], x > y ? 0 : x < y ? 1 : 2),
      { ...step("Wie viele Gläser nimmt man aus jedem Krug?",
        [text("Aus Krug A ", num(x, { width: 2, mistakes: wrongHalf }), " Gläser, aus Krug B ", num(y, { width: 2, mistakes: n % 2 === 0 && y !== n / 2 ? [mk(n / 2, "Gleich viel aus beiden Krügen trifft das Ziel nicht.", "Rechne nach, wie viel Saft in deiner Mischung ist.")] : [] }), " Gläser.")],
        `Rechne zuerst den Anteil ${s} für jeden Krug aus, dann für das Ziel. Probiere eine Aufteilung.`,
        `Krug A enthält ${i}/10 ${s}, Krug B ${j}/10, das Ziel ${t}/10.; ${n} Gläser brauchen ${juice} Gläser ${s}.; ${x} · ${i}/10 + ${y} · ${j}/10 = ${juice}.`),
        hintRetry: `In ${n} Gläsern sollen ${juice} Gläser ${s} sein. Probiere für Krug A eine Zahl und rechne nach.` },
    ],
  };
}

// ===========================================================================
// knobel-zwischen: Zoomen zwischen zwei Dezimalzahlen

const dec5 = (v: number) => Number(v.toFixed(6));

/** Lupe: Strecke von lo bis hi mit zehn gleichen Teilen */
function lupe(lo: string, hi: string): Content {
  const items: FigureItem[] = [seg([0, 0], [20, 0])];
  for (let k = 0; k <= 10; k++) items.push(seg([2 * k, k % 10 ? -0.4 : -0.9], [2 * k, k % 10 ? 0.4 : 0.9]));
  items.push(txt([0, 2.2], lo), txt([20, 2.2], hi));
  return figure(items, { margin: 2 });
}

function zwischen(level: Level, rng: Rng): Draft {
  const dec = level === 1 ? 1 : 2;
  const place = 10 ** dec;
  const low = level === 1 ? randInt(rng, 1, 98) / place : level === 2 ? randInt(rng, 11, 997) / place : randInt(rng, 1, 40) - 1 / place;
  const loV = dec5(low);
  const hiV = dec5(low + 1 / place);
  const fx = (v: number, d: number) => v.toFixed(d).replace(".", ",");
  const opp = pick(rng, NAMES7);
  const L = fx(loV, dec), H = fx(hiV, dec);
  /** offene Lücke: irgendeine Zahl echt zwischen a und b */
  const open = (a: number, b: number, at: string, bt: string): Inline => num(dec5((a + b) / 2), { decimal: true, width: 8, accept: `x > ${a} and x < ${b}`,
    acceptMessage: `Diese Zahl liegt nicht zwischen ${at} und ${bt}. Vergleiche Stelle für Stelle.`,
    mistakes: [mk(a, `${at} ist die Grenze selbst. Gesucht ist eine Zahl dazwischen.`, `Hänge an ${at} eine Ziffer an, die nicht 0 ist.`), mk(b, `${bt} ist die Grenze selbst. Gesucht ist eine Zahl dazwischen.`, `Wähle eine Zahl, die etwas kleiner als ${bt} ist.`)] });
  /** größte Zahl mit höchstens k Nachkommastellen, die kleiner als die obere Grenze ist */
  const below = (k: number) => dec5(hiV - 10 ** -k);
  const nearest = (k: number): Step => ({ ...step(`Höchstens ${k} Nachkommastellen sind erlaubt. Welche Zahl unter ${H} liegt dann am nächsten an ${H}?`,
    [text("Am nächsten liegt ", num(below(k), { decimal: true, width: 8, mistakes: [
      mk(hiV, `Gesucht ist eine Zahl, die kleiner als ${H} ist.`),
      mk(below(k - 1), `Mit ${k} Nachkommastellen kommt man noch näher heran.`),
    ] }), ".")],
    `Schreibe ${H} mit ${k} Nachkommastellen. Welche Zahl kommt direkt davor?`,
    `Ein kleinster Schritt mit ${k} Nachkommastellen ist ${fmt(dec5(10 ** -k))}.; ${fx(hiV, k)} − ${fmt(dec5(10 ** -k))} = ${fx(below(k), k)}.`),
    hintRetry: `Wie groß ist der kleinste Schritt bei ${k} Nachkommastellen? Gehe so viel von ${H} zurück.` });
  const count = (from: number, ft: string, k: number, digits: number): Step => {
    const total = Math.round((hiV - from) * 10 ** k) - 1;
    return { ...step(`Jetzt zählen: Wie viele Zahlen mit höchstens ${k} Nachkommastellen liegen zwischen ${ft} und ${H}?`,
      [text("Es sind ", num(total, { width: 4, mistakes: [
        mk(9, "So viele sind es nur, wenn eine einzige Stelle dazukommt.", `Schreibe beide Grenzen mit ${k} Nachkommastellen.`),
        mk(total + 1, "Eine Grenze ist mitgezählt.", "Zwischen zehn gleichen Teilen liegen nur neun Striche."),
        mk(total + 2, "Beide Grenzen sind mitgezählt.", "Zähle nur die Zahlen echt dazwischen."),
      ] }), " Zahlen.")],
      `Schreibe ${ft} und ${H} mit ${k} Nachkommastellen. Wie viele Schritte liegen dazwischen?`,
      `Mit ${k} Nachkommastellen heißen die Grenzen ${fx(from, k)} und ${fx(hiV, k)}.; Dazwischen sind ${total + 1} Schritte, also ${total} Zahlen.`),
      hintRetry: `Jede Stelle mehr teilt jeden Schritt in zehn Teile. Es kommen ${digits} Stellen dazu.` };
  };
  const steps: Step[] = [guess(`Wie viele Zahlen liegen zwischen ${L} und ${H}?`, ["Gar keine", "Ungefähr zehn", "Unbegrenzt viele"], 2)];
  if (level < 3) {
    steps.push({ ...step(`${opp} behauptet: „Zwischen ${L} und ${H} liegt nichts.“ Nenne eine Zahl dazwischen.`,
      [lupe(L, H), text("Dazwischen liegt zum Beispiel ", open(loV, hiV, L, H), ".")],
      "Schreibe beide Grenzen mit einer Stelle mehr. Was liegt dazwischen?",
      `Schreibe eine Stelle mehr, also ${L}0 und ${H}0.; Mit ${dec + 1} Nachkommastellen findest du hier neun Zahlen, mit mehr Stellen noch viel mehr.`),
      hintRetry: `Die Lupe zeigt zehn kleine Teile. Wie heißt der fünfte Strich nach ${L}?` });
  }
  if (level === 1) {
    steps.push(nearest(3));
    steps.push({ ...step(`Wie weit ist diese Zahl noch von ${H} entfernt?`,
      [text("Der Abstand ist ", num(0.001, { decimal: true, width: 8, mistakes: [mk(0.01, "Prüfe die Stelle: Ist das Tausendstel oder Hundertstel?"), mk(0.0001, "So klein geht es mit drei Nachkommastellen nicht.")] }), ".")],
      `Rechne ${H} minus deine Zahl. Schreibe beide untereinander.`,
      `${fx(hiV, 3)} − ${fx(below(3), 3)} = 0,001.; Mit jeder weiteren Stelle wird der Abstand zehnmal so klein.`),
      hintRetry: `Schreibe ${H} mit drei Nachkommastellen. Welche Stelle unterscheidet die beiden Zahlen am Ende?` });
  } else if (level === 2) {
    steps.push(count(loV, L, 4, 2));
    steps.push(nearest(4));
  } else {
    steps.push(nearest(3));
    steps.push(count(below(3), fx(below(3), 3), 5, 2));
    steps.push(nearest(5));
  }
  const why = choiceM(rng,
    `An jede solche Zahl kann man noch eine 9 hängen. Sie liegt näher an ${H}.`,
    [
      `Sehr viele Neunen ergeben genau ${H}. Deshalb ist ${H} selbst die Zahl davor.`,
      "Nach ein paar Nachkommastellen ist zwischen den Zahlen kein Platz mehr.",
      "Eine angehängte 9 macht die Zahl kleiner, weil die neue Stelle sehr klein ist.",
    ], (o) => o.startsWith("Sehr viele") ? `Ziehe eine Zahl mit vielen Neunen von ${H} ab. Bleibt ein Abstand?`
      : o.startsWith("Nach ein paar") ? "Denke an die Lupe. Kann man jede Lücke noch einmal vergrößern?"
        : "Vergleiche 0,9 und 0,99. Welche Zahl ist größer?", 4);
  steps.push(step(`${opp} sagt: „Mit genug Neunen bin ich bei der letzten Zahl vor ${H}.“ Warum stimmt das nicht?`, [why],
    "Was ist passiert, als eine Stelle mehr erlaubt war?",
    `Jede weitere 9 bringt die Zahl näher an ${H}, ein Abstand bleibt trotzdem.; Deshalb gibt es keine letzte Zahl vor ${H}.`));
  return { intro: [text(`${opp} will nicht glauben, dass zwischen zwei Dezimalzahlen immer noch Platz ist.`)], steps };
}

// ===========================================================================
// knobel-bildformat: Bildformate, Rahmen, schwarze Balken

const PHOTOS: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [7, 5], [8, 5], [7, 4], [9, 7], [11, 8], [7, 6], [13, 10], [16, 9], [9, 5], [6, 5], [11, 9]];
/** Bildschirm und breiterer Film */
const SCREENS: [[number, number], [number, number]][] = [
  [[4, 3], [16, 9]], [[3, 2], [16, 9]], [[5, 4], [3, 2]], [[4, 3], [2, 1]], [[8, 5], [2, 1]], [[1, 1], [4, 3]], [[1, 1], [16, 9]], [[3, 2], [2, 1]], [[5, 4], [16, 9]], [[8, 5], [7, 3]],
];
const rect = (x: number, y: number, w: number, h: number, extra: Partial<Extract<FigureItem, { k: "polygon" }>> = {}) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], extra);
const fracGap = (n: number, d: number): Inline => {
  const [p, q] = reduce(n, d);
  return { frac: { num: num(p, { width: 3 }), den: num(q, { width: 3 }), reduce: "remark" } };
};

function bildformat(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES7);
  if (level === 1) {
    // Paare, bei denen „größerer Unterschied, größerer Verlust“ in die Irre führt
    const [more, less] = retry(() => {
      const x = pick(rng, PHOTOS), y = pick(rng, PHOTOS);
      return (x[0] - x[1]) / x[0] > (y[0] - y[1]) / y[0] + 0.01 && x[0] - x[1] <= y[0] - y[1] ? [x, y] : null;
    });
    const moreFirst = coin(rng);
    const [a, b] = moreFirst ? more : less;
    const [c, d] = moreFirst ? less : more;
    /** quadratisches Feld (9 × 9) mit überstehendem Foto */
    const photo = (x: number, w: number, h: number, label: string): FigureItem[] => {
      const over = ((w / h) * 9 - 9) / 2;
      return [
        rect(x + over, 0, 9, 9, { color: "accent" }),
        rect(x, 0, over, 9, { fill: "muted", hatch: "coral" }),
        rect(x + over + 9, 0, over, 9, { fill: "muted", hatch: "coral" }),
        rect(x, 0, 9 + 2 * over, 9),
        txt([x + over + 4.5, 4.5], label),
      ];
    };
    const picture = figure([...photo(0, a, b, "A"), ...photo((a / b) * 9 + 3, c, d, "B")]);
    const scale = choiceM(rng,
      "Der Bruchteil bleibt gleich. Alle Längen werden doppelt so groß.",
      [
        "Der Bruchteil wird doppelt so groß, weil doppelt so viele Zentimeter wegfallen.",
        "Der Bruchteil wird halb so groß, weil mehr Platz für das Foto da ist.",
        "Der Bruchteil wird viermal so groß, weil die Fläche viermal so groß ist.",
      ], (o) => o.includes("doppelt so groß, weil") ? "Werden auch die Zentimeter des ganzen Fotos mehr?"
        : o.includes("halb so groß") ? "Das Foto wächst mit dem Feld. Passt dann mehr davon hinein?"
          : "Vergleiche die abgeschnittene Fläche mit der ganzen Fotofläche. Wie wachsen beide?", 4);
    return {
      intro: [text(`${name} hat Foto A im Format ${a} : ${b} und Foto B im Format ${c} : ${d} (Breite zu Höhe). Jedes soll ein quadratisches Feld ganz füllen. Was übersteht, wird abgeschnitten.`)],
      steps: [
        guess("Welches Foto verliert den größeren Teil?", ["Foto A", "Foto B", "Beide gleich viel"], moreFirst ? 0 : 1),
        { ...step("Prüfe nach: Welcher Bruchteil jedes Fotos geht verloren?",
          [picture, text("Von Foto A gehen ", fracGap(a - b, a), " verloren."), text("Von Foto B gehen ", fracGap(c - d, c), " verloren.")],
          "Die Höhe passt genau ins Feld. Wie viele Teile der Breite passen dann hinein?",
          `Von ${a} Teilen der Breite bei Foto A passen ${b} ins Feld, ${a - b} stehen über.; Bei Foto B stehen ${c - d} von ${c} Teilen über.`),
          hintRetry: "Ein Foto im Format 2 : 1 verliert die Hälfte. Überlege, warum, und übertrage es." },
        step("Jetzt ist das Feld doppelt so breit und doppelt so hoch. Was passiert mit dem verlorenen Bruchteil?", [scale],
          "Zeichne das große Feld im Kopf. Wie groß muss das Foto jetzt sein?",
          "Feld, Foto und abgeschnittene Streifen werden in jeder Richtung doppelt so lang.; Der Anteil an der Breite bleibt deshalb gleich."),
      ],
    };
  }
  if (level === 2) {
    const [c, d] = pick(rng, [[16, 9], [2, 1], [7, 3], [12, 5], [9, 5]] as [number, number][]);
    const boxes = ([[1, 1], [5, 4], [4, 3], [3, 2], [8, 5], [5, 3], [16, 9]] as [number, number][]).filter(([x, y]) => x / y < c / d - 0.01);
    /** schwarzer Bruchteil bei Film c : d in voller Breite auf einem Bildschirm x : y */
    const dark = ([x, y]: [number, number]): [number, number] => reduce(c * y - d * x, c * y);
    const one = pick(rng, boxes);
    const two = pick(rng, boxes.filter((o) => o !== one));
    const third = retry(() => {
      const [fn, fd] = pick(rng, [[1, 3], [1, 4], [1, 5], [1, 6], [1, 10], [2, 5], [1, 2]] as [number, number][]);
      const [pn, qn] = reduce(c * (fd - fn), d * fd);
      const used = [one, two].some((o) => { const [x, y] = dark(o); return x === fn && y === fd; });
      return !used && qn > 1 && pn > qn && pn <= 32 && qn <= 25 ? { fn, fd, pn, qn } : null;
    });
    const [n1, d1] = dark(one), [n2, d2] = dark(two);
    const screen = (x: number, w: number, h: number): FigureItem[] => {
      const sh = (12 * h) / w, fh = (12 * d) / c;
      return [
        rect(x, 0, 12, (sh - fh) / 2, { fill: "muted" }), rect(x, (sh + fh) / 2, 12, (sh - fh) / 2, { fill: "muted" }),
        rect(x, (sh - fh) / 2, 12, fh, { fill: "accent" }), rect(x, 0, 12, sh),
        txt([x + 6, sh / 2], w === one[0] && h === one[1] ? "1" : "2"),
      ];
    };
    return {
      intro: [text(`${name} zeigt einen Film im Format ${c} : ${d} auf zwei Bildschirmen (Breite zu Höhe). Bildschirm 1 hat das Format ${one[0]} : ${one[1]}, Bildschirm 2 das Format ${two[0]} : ${two[1]}. Der Film läuft ganz in der Breite.`)],
      steps: [
        guess("Auf welchem Bildschirm ist ein größerer Teil schwarz?", ["Auf Bildschirm 1", "Auf Bildschirm 2"], n1 / d1 > n2 / d2 ? 0 : 1),
        { ...step("Prüfe nach: Welcher Bruchteil ist schwarz?",
          [figure([...screen(0, one[0], one[1]), ...screen(15, two[0], two[1])]), text("Auf Bildschirm 1 sind ", fracGap(n1, d1), " schwarz."), text("Auf Bildschirm 2 sind ", fracGap(n2, d2), " schwarz.")],
          `Denke dir Bildschirm und Film ${c * one[0]} Teile breit. Wie hoch sind dann beide?`,
          `Bei gleicher Breite vergleicht man nur die Höhen. Der Film hat ${d}/${c} der Breite als Höhe.; Bildschirm 1 hat ${one[1]}/${one[0]}, Bildschirm 2 hat ${two[1]}/${two[0]} der Breite als Höhe.; Schwarz ist der Unterschied, geteilt durch die Bildschirmhöhe.`),
          hintRetry: "Wähle eine Breite, die sich durch beide Formate gut teilen lässt. Berechne dann die beiden Höhen." },
        { ...step(`Umgekehrt: Auf einem dritten Bildschirm ist mit demselben Film genau ${third.fn}/${third.fd} schwarz. Welches Format hat er?`,
          [text("Breite durch Höhe ist ", fracGap(third.pn, third.qn), ".")],
          `Der Film füllt den Rest der Höhe. Welcher Bruchteil ist das, und wie hoch ist der Film bei ${c} Teilen Breite?`,
          `Der Film füllt ${third.fd - third.fn}/${third.fd} der Höhe. Er ist ${d} Teile hoch bei ${c} Teilen Breite.; Also sind ${d} Teile genau ${third.fd - third.fn}/${third.fd} der Bildschirmhöhe.; Breite durch Höhe ist ${third.pn}/${third.qn}.`),
          hintRetry: "Teile die Filmhöhe in so viele gleiche Stücke, wie nicht schwarz sind. Wie viele Stücke hat dann die ganze Höhe?" },
      ],
    };
  }
  const [[p, q], [c, d]] = pick(rng, SCREENS);
  // alle Maße ganzzahlig: Bildschirm, Filmhöhe (in voller Breite) und Filmbreite (in voller Höhe)
  const widths = Array.from({ length: 180 }, (_, k) => k + 1).filter((v) => v >= 12 && v % p === 0 && v % c === 0 && (v * q * c) % (p * d) === 0);
  const W = pick(rng, widths.slice(0, 4));
  const H = (W * q) / p;
  const h = (W * d) / c;
  const black = H - h;
  const sw = 12, sh = (12 * q) / p, fh = (12 * d) / c;
  const barPic = figure([
    rect(0, 0, sw, (sh - fh) / 2, { fill: "muted" }), rect(0, (sh + fh) / 2, sw, (sh - fh) / 2, { fill: "muted" }),
    rect(0, (sh - fh) / 2, sw, fh, { fill: "accent" }), rect(0, 0, sw, sh),
  ]);
  const intro = `${name} hat einen Bildschirm im Format ${p} : ${q} (${W} cm mal ${H} cm) und einen Film im Format ${c} : ${d}.`;
  const wf = (H * c) / d; // Film füllt die Höhe
  const cutPic = figure([
    rect((14 - 12 * (wf / W)) / 2, 0, 12 * (wf / W), sh, { hatch: "coral", fill: "muted" }),
    rect(1, 0, 12, sh, { fill: "accent" }),
  ], { margin: 1 });
  const reason = choiceX(rng,
    "Film und Bildschirm passen beide Male gleich zusammen. Nur ist einmal die Breite voll, einmal die Höhe.",
    [
      "Die schwarzen Balken und die abgeschnittenen Streifen sind immer gleich viele cm breit.",
      "Das ist Zufall. Bei anderen Formaten sind die beiden Anteile verschieden groß.",
      "Ein Film im Bildschirm kann nie mehr als diesen einen Anteil verlieren, egal wie er läuft.",
    ], (o) => o.startsWith("Die schwarzen") ? "Vergleiche die Zentimeter: Die Balken und die Streifen liegen an verschiedenen Seiten."
      : o.startsWith("Das ist Zufall") ? "Probiere zwei andere Formate aus. Was passiert?"
        : "Läuft der Film viel breiter als der Bildschirm, verliert man mehr. Die Frage ist, warum beide Fälle gleich sind.",
    () => "Überlege, wie sich Breite und Höhe in den beiden Bildern verhalten.", 4);
  return {
    intro: [text(`${intro} Entweder läuft er ganz (schwarze Balken) oder er füllt die ganze Höhe und wird an den Seiten abgeschnitten.`)],
    steps: [
      guess("Was ist größer: der schwarze Teil des Bildschirms oder der abgeschnittene Teil des Films?", ["Der schwarze Teil", "Der abgeschnittene Teil", "Beide sind gleich groß"], 2),
      { ...step("Erst mit Balken: Welcher Bruchteil des Bildschirms ist schwarz?",
        [barPic, text("Schwarz sind ", fracGap(black, H), ".")],
        "Wie hoch ist der Film, wenn er die ganze Breite füllt?",
        `Der Film ist ${h} cm hoch.; ${black} cm von ${H} cm sind ${reduce(black, H)[0]}/${reduce(black, H)[1]}.`),
        hintRetry: `Berechne die Filmhöhe bei Breite ${W} cm. Vergleiche mit ${H} cm.` },
      { ...step("Jetzt füllt der Film die Höhe: Welcher Bruchteil des Films wird abgeschnitten?",
        [cutPic, text("Abgeschnitten werden ", fracGap(wf - W, wf), " des Films.")],
        "Wie breit ist der Film, wenn er die ganze Höhe füllt?",
        `Der Film ist ${wf} cm breit, der Bildschirm ${W} cm.; ${wf - W} cm von ${wf} cm sind ${reduce(wf - W, wf)[0]}/${reduce(wf - W, wf)[1]}.`),
        hintRetry: `Berechne die Filmbreite bei Höhe ${H} cm. Vergleiche mit ${W} cm.` },
      step("Vergleiche beide Ergebnisse. Warum ist das so?", [reason],
        "Denke den Film einmal kleiner und einmal größer. Was bleibt an den Formen gleich?",
        "In beiden Bildern ist eine Seite voll. Auf der anderen Seite stehen Film und Bildschirm im selben Verhältnis.; Deshalb ist der verlorene Anteil gleich."),
    ],
  };
}

// ===========================================================================

export const k6Knobel1Blocks: BlockDef[] = [
  block("knobel-aegypt", ALL, aegypt),
  block("knobel-wunderbruch", ALL, wunderbruch),
  block("knobel-preisfalle", ALL, preisfalle),
  block("knobel-sirup", ALL, sirup),
  block("knobel-zwischen", ALL, zwischen),
  block("knobel-bildformat", ALL, bildformat),
];
