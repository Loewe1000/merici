// Klasse 6 · Kapitel 1 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Brüchen, Prozenten, Mischungen und
// Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct),
// Begründungen sind eine Auswahl („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng } from "../types";
import { choiceM, multiChoiceM, num, selectM } from "./util-f7-k3b";
import { coin, type Draft, fmt, gcd, mk as mk0, NAMES7, pick, randInt, retry, sample, shuffle, step as step0, table, text } from "./util-f7-k3a";
import type { Step } from "../types";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];

/** Bruch zum Anzeigen (Zähler und Nenner feste Zahlen) */
const fr = (n: number, d: number): Inline => ({ frac: { num: n, den: d } });
/** Wert ohne Rundungsartefakt (drei Nachkommastellen) */
const r3 = (v: number) => Number(v.toFixed(3));
const money = (x: number) => { const v = Number(x.toFixed(2)); return Number.isInteger(v) ? `${fmt(v)} €` : `${v.toFixed(2).replace(".", ",")} €`; };
const eur = (v: number, extra: Partial<NumberGap> = {}): NumberGap => {
  const w = Number(v.toFixed(2));
  return num(w, { decimal: !Number.isInteger(w), money: true, unit: "€", width: 6, ...extra });
};
const teile = (n: number) => (n === 1 ? "1 Teil" : `${n} Teile`);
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
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => {
  const s = step0(instruction, content, hint, explanation);
  return { ...s, content: nextFor(s.content) as Content[] };
};
// ===========================================================================
// knobel-aegypt: Ägyptische Brüche (Summe von Stammbrüchen)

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
      if (d > maxD) return;
      const all = decompose(n, d, k, 2);
      if (all.length === 1) pool.push({ n, d, dens: all[0] });
      return;
    }
    for (let x = from; x <= maxDen; x++) rec(x + 1, [...picked, x]);
  };
  rec(2, []);
  return pool;
}

const POOL_AEGYPT_2 = buildPool(2, 20, 80);
const POOL_AEGYPT_3 = buildPool(3, 20, 120);

function aegypt(level: Level, rng: Rng): Draft {
  const k = level === 3 ? 3 : 2;
  const pool = k === 2 ? POOL_AEGYPT_2 : POOL_AEGYPT_3;
  const { n, d, dens } = pick(rng, pool);
  const tgt = d === 1 ? `${n}` : `${n}/${d}`;
  const target: Inline = d === 1 ? String(n) : fr(n, d);
  const member = dens.map((x) => `x = ${x}`).join(" or ");
  const unit = (den: number | NumberGap): Inline => ({ frac: { num: 1, den } });
  const sumText = (xs: number[]) => xs.map((x) => `1/${x}`).join(" + ");
  const mistakeD = dens.includes(d) ? [] : [mk(d, `${d} ist der Nenner der Summe. Ein Stammbruch, der kleiner als ${tgt} ist, hat einen anderen Nenner.`, "Stammbrüche addierst du nicht über die Nenner. Mache sie erst gleichnamig und vergleiche dann.")];

  const gapAt = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => num(answer, { width: 2, mistakes: mistakeD, ...extra });
  let instruction: string;
  let content: Content;
  let hint: string;
  let hintRetry: string;
  if (level === 1) {
    const given = pick(rng, dens);
    const other = dens.find((x) => x !== given) as number;
    const [first, second] = coin(rng) ? [given, other] : [other, given];
    instruction = "Ergänze den fehlenden Stammbruch.";
    const parts: Inline[] = first === given
      ? [target, " = ", unit(given), " + ", unit(gapAt(other))]
      : [target, " = ", unit(gapAt(other)), " + ", unit(given)];
    void second;
    content = text(...parts);
    hint = `Nimm ${1}/${given} von ${tgt} weg. Welcher Stammbruch bleibt übrig?`;
    hintRetry = `Mache beide Brüche gleichnamig. Welcher gemeinsame Nenner passt, und welcher Stammbruch bleibt dann übrig?`;
  } else {
    const fields = dens.map((x, i) => gapAt(x, { ...(i > 0 ? { mistakes: [] } : {}), accept: member, distinct: "stamm", acceptMessage: `Mit diesem Nenner stimmt die Summe nicht. Rechne die Stammbrüche gleichnamig zusammen und vergleiche mit ${tgt}.` }));
    instruction = `Schreibe ${tgt} als Summe von ${k === 2 ? "zwei" : "drei"} verschiedenen Stammbrüchen. Die Reihenfolge ist egal.`;
    const parts: Inline[] = [target, " = "];
    fields.forEach((f, i) => { if (i) parts.push(" + "); parts.push(unit(f)); });
    content = text(...parts);
    hint = k === 2
      ? `Beide Stammbrüche sind kleiner als ${tgt}. Der größere ist größer als die Hälfte von ${tgt}. Welche Nenner kommen für ihn in Frage?`
      : `Alle drei Stammbrüche sind kleiner als ${tgt}. Der größte ist größer als ein Drittel von ${tgt}. Welche Nenner kommen für ihn in Frage?`;
    hintRetry = `Beginne beim kleinsten möglichen Nenner für den größten Stammbruch. Rechne aus, was bis ${tgt} noch fehlt, und prüfe, ob das ${k === 2 ? "ein Stammbruch" : "zwei Stammbrüche"} ${k === 2 ? "ist" : "sind"}.`;
  }
  const common = dens.reduce((acc, x) => lcm(acc, x), 1);
  const asCommon = dens.map((x) => `${common / x}/${common}`).join(" + ");
  const sumFr = `${dens.reduce((acc, x) => acc + common / x, 0)}/${common}`;
  const chain = `${sumText(dens)} = ${asCommon} = ${sumFr}${sumFr === tgt ? "" : ` = ${tgt}`}`;
  const explanation = level === 1
    ? `Nimm den gegebenen Stammbruch von ${tgt} weg. Es bleibt ein Stammbruch übrig.; Beide Brüche bekommen den Nenner ${common}.; ${chain}.`
    : `Alle Stammbrüche bekommen den gemeinsamen Nenner ${common}.; ${chain}.; Es gibt nur diese eine Zerlegung in verschiedene Stammbrüche.`;
  return {
    intro: [text("Ein Stammbruch hat im Zähler eine 1, zum Beispiel 1/5. Die alten Ägypter schrieben Brüche als Summe von verschiedenen Stammbrüchen.")],
    steps: [{ ...step(instruction, [content], hint, explanation), hintRetry }],
  };
}

// ===========================================================================
// knobel-wunderbruch: Falsches Kürzen durch Streichen gleicher Ziffern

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
const strikeRedText = (s: Strike) => { const [n, d] = reduce(s.num, s.den); return d === 1 ? `${n}` : `${n}/${d}`; };

function wunderbruch(level: Level, rng: Rng): Draft {
  const intro = text("Beim „Ziffernstreichen“ streicht man die Ziffer, die oben hinten und unten vorn steht. Aus 38/85 würde so 3/5. Manchmal geht das gut, aber nicht immer.");
  if (level === 1) {
    const s = coin(rng) ? pick(rng, WONDER) : pick(rng, PLAIN.filter((p) => gcd(p.num, p.den) > 1));
    const [rn, rd] = reduce(s.num, s.den);
    const same = isWonder(s);
    const fracGap: Inline = { frac: { num: num(rn, { width: 2 }), den: num(rd, { width: 2 }), reduce: "remark" } };
    const verdict = selectM(["gleich", "nicht gleich"], same ? 0 : 1, () => `Kürze ${strikeText(s)} vollständig und vergleiche den Bruch mit ${s.a}/${s.b}. Haben beide denselben Wert?`);
    verdict.mistakes = (verdict.mistakes ?? []).map((m) => ({ ...m, next: "Schreibe beide Brüche untereinander und vergleiche Zähler und Nenner." }));
    return {
      intro: [intro],
      steps: [
        { ...step(`Streiche in ${strikeText(s)} die Ziffer ${s.x} oben und unten. Es bleibt ${s.a}/${s.b}. Kürze zuerst ${strikeText(s)} vollständig.`,
          [text(fr(s.num, s.den), " = ", fracGap)],
          `Welche Zahl teilt Zähler ${s.num} und Nenner ${s.den} zugleich?`,
          `${strikeText(s)} lässt sich durch ${gcd(s.num, s.den)} kürzen.; Der vollständig gekürzte Bruch ist ${rn}/${rd}.`),
          hintRetry: `Probiere die Teiler von ${s.num}. Welcher davon teilt auch ${s.den}?` },
        step("Vergleiche den gekürzten Bruch mit dem Ergebnis des Streichens.",
          [text(fr(s.num, s.den), " und ", fr(s.a, s.b), " sind ", verdict, ".")],
          `Hat der gekürzte Bruch denselben Wert wie ${s.a}/${s.b}? Kürze dafür auch ${s.a}/${s.b}, falls das geht.`,
          same ? `Beide Brüche sind ${rn}/${rd}.; Hier hat das Streichen zufällig gestimmt.` : `Gekürzt ist es ${rn}/${rd}, das Streichen ergibt aber ${s.a}/${s.b}.; Das Streichen hat den Wert verändert.`),
      ],
    };
  }
  if (level === 2) {
    const wonders = sample(rng, WONDER, coin(rng) ? 1 : 2);
    const plains = sample(rng, PLAIN.filter((p) => !wonders.some((w) => w.num === p.num)), 4 - wonders.length);
    const msg = (option: string, isCorrect: boolean) => {
      const s = [...wonders, ...plains].find((q) => strikeText(q) === option) as Strike;
      return isCorrect
        ? `Prüfe ${option} noch einmal: Streiche die ${s.x} und kürze danach ${option} vollständig. Vergleiche beide Ergebnisse.`
        : `Kürze ${option} vollständig und vergleiche mit ${s.a}/${s.b}, dem Ergebnis des Streichens.`;
    };
    const pickOne = multiChoiceM(rng, wonders.map(strikeText), plains.map(strikeText), msg) as Extract<Content, { t: "choice" }>;
    pickOne.mistakes = (pickOne.mistakes ?? []).map((m) => ({ ...m, next: `Streiche bei ${pickOne.options[m.option]} die gleiche Ziffer, kürze danach ${pickOne.options[m.option]} und vergleiche beide Ergebnisse.` }));
    return {
      intro: [intro],
      steps: [{ ...step("Bei welchen Brüchen bleibt der Wert gleich, wenn man die gleiche Ziffer oben und unten streicht?",
        [pickOne],
        "Streiche bei jedem Bruch die gleiche Ziffer und kürze danach den ganzen Bruch. Sind beide Ergebnisse gleich?",
        wonders.map((w) => `${strikeText(w)} wird nach dem Streichen zu ${w.a}/${w.b}. Beide Brüche sind gekürzt ${strikeRedText(w)}.`).join("; ")
          + `; Bei den anderen Brüchen ändert sich der Wert.`),
        hintRetry: "Rechne bei jedem Bruch beides: erst streichen, dann den Originalbruch kürzen. Zähle, wie viele Brüche dasselbe ergeben." }],
    };
  }
  // Stufe 3: Ziffer finden, danach ein Gegenbeispiel erkennen
  const { s, unknown } = retry(() => {
    const w = pick(rng, WONDER);
    const u = pick(rng, ["a", "x", "b"] as const);
    // eindeutig: genau eine Ziffer 1 bis 9 am Platz u macht den Bruch zum Wunderbruch
    const candidates = [] as number[];
    for (let t = 1; t <= 9; t++) {
      const q = { ...w, [u]: t } as { a: number; x: number; b: number };
      if (10 * q.a + q.x === 10 * q.x + q.b) continue;
      if ((10 * q.a + q.x) * q.b === (10 * q.x + q.b) * q.a) candidates.push(t);
    }
    return candidates.length === 1 && candidates[0] === w[u] ? { s: w, unknown: u } : null;
  });
  const box = "☐";
  const dig = (key: "a" | "x" | "b") => (key === unknown ? box : String(s[key]));
  const shown = `${dig("a")}${dig("x")}/${dig("x")}${dig("b")}`;
  const result = `${dig("a")}/${dig("b")}`;
  const digit = num(s[unknown], { width: 1, mistakes: [] });
  const counter = pick(rng, PLAIN.filter((p) => p.num !== s.num));
  const [crn, crd] = reduce(counter.num, counter.den);
  const cres = crd === 1 ? `${crn}` : `${crn}/${crd}`;
  const wtxt = strikeText(s);
  const right = `Nein. ${strikeText(counter)} wird beim Streichen zu ${counter.a}/${counter.b}, gekürzt ist es ${cres}.`;
  const ask = choiceX(rng, right, [
    `Ja. ${wtxt} klappt, also klappt es auch bei ${strikeText(counter)} und bei allen anderen Brüchen.`,
    `Nein. Bei ${wtxt} stimmt es nicht, denn Streichen ändert immer den Wert des Bruchs.`,
    `Ja. Gekürzt ist es ${counter.a}/${counter.b}.`,
  ], (option) => option.startsWith("Ja. " + wtxt)
    ? "Ein paar Beispiele, die stimmen, beweisen noch nichts. Ein einziges Gegenbeispiel genügt, um eine Regel zu widerlegen."
    : option.startsWith("Nein. Bei " + wtxt)
      ? `Prüfe ${wtxt} selbst: Streiche die ${s.x} und kürze danach. Kommt dasselbe heraus?`
      : `Kürze ${strikeText(counter)} vollständig. Ist das wirklich ${counter.a}/${counter.b}?`,
  (option) => option.startsWith("Ja. " + wtxt)
    ? "Suche einen Bruch, bei dem Streichen und Kürzen verschiedene Ergebnisse geben."
    : `Streiche bei dem Bruch in der Aussage die gleiche Ziffer, kürze ihn und vergleiche beide Ergebnisse.`, 4);
  return {
    intro: [intro],
    steps: [
      { ...step(`Welche Ziffer fehlt? Der Bruch soll beim Streichen den Wert behalten.`,
        [text(`${shown}  wird beim Streichen der ${unknown === "x" ? box : s.x} zu  ${result}`), text(`Die Ziffer ist `, digit, ".")],
        `Setze eine Ziffer ein, streiche und kürze den Bruch. Hat er denselben Wert wie ${result}? Probiere die Ziffern nacheinander.`,
        `Mit der Ziffer ${s[unknown]} ist es ${strikeText(s)}, und das Streichen ergibt ${s.a}/${s.b}.; Gekürzt sind ${strikeText(s)} und ${s.a}/${s.b} beide ${strikeRedText(s)}.`),
        hintRetry: `Der Bruch muss denselben Wert wie ${result} haben. Teste die Ziffern von 1 an und vergleiche jedes Mal beide Brüche gekürzt.` },
      step("Gilt das Streichen gleicher Ziffern bei jedem Bruch? Welche Aussage stimmt?", [ask],
        "Suche einen Bruch, bei dem Streichen und Kürzen verschiedene Ergebnisse geben. Prüfe die Brüche in den Aussagen.",
        `Bei ${strikeText(counter)} stimmt das Streichen nicht.; Ein einziges Gegenbeispiel zeigt, dass die Regel nicht allgemein gilt.`),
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

function preisfalle(level: Level, rng: Rng): Draft {
  const nice = (b: number) => [100, 200, 400].includes(b);
  const ware = pick(rng, level === 3 ? WAREN.filter((w) => w.bases.some(nice)) : WAREN);
  const lead = ware.lead;
  /** alle Preise gehen auf ganze Cent auf */
  const exact = (b: number, p: number) => (b * (10000 - p * p)) % 100 === 0;
  if (level === 3) {
    const { base, pct } = retry(() => {
      const b = pick(rng, ware.bases.filter(nice));
      const p = pick(rng, [10, 15, 20, 25, 30, 35, 40, 45, 50]);
      return exact(b, p) ? { base: b, pct: p } : null;
    });
    const result = base * (1 - (pct / 100) ** 2);
    return {
      intro: [text(`${lead} kostet zuerst ${money(base)}. Der Preis steigt um einen Prozentsatz und sinkt dann um denselben Prozentsatz. Danach kostet es ${money(result)}.`)],
      steps: [
        { ...step("Um wie viel Prozent stieg und sank der Preis?",
          [text("Der Preis stieg und sank um ", num(pct, { width: 2, unit: "%" }), ".")],
          `Der Endpreis ist kleiner als ${money(base)}. Probiere einen Prozentsatz aus. Rechne beide Schritte nach.`,
          `Bei ${pct} % steigt der Preis auf ${money(base * (1 + pct / 100))}.; Dann sinkt er um ${pct} % von ${money(base * (1 + pct / 100))} auf ${money(result)}.`),
          hintRetry: `Probiere einen Prozentsatz aus. Rechne beide Schritte und vergleiche das Ergebnis mit ${money(result)}. Ist dein Endpreis zu hoch oder zu niedrig?` },
        step("Um wie viel Euro ist der Endpreis niedriger als der Anfangspreis?",
          [text("Er ist um ", eur(base - result), " niedriger.")],
          `Vergleiche ${money(base)} und ${money(result)}.`,
          `${money(base)} − ${money(result)} = ${money(base - result)}.; Das Erhöhen und Senken um denselben Prozentsatz gleicht sich nicht aus.`),
      ],
    };
  }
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
      `Die ${pct} % beziehen sich beim Senken auf ${money(up)}. Es werden mehr als ${cut} abgezogen.`,
      [
        `Die ${pct} % werden beim Senken von ${money(base)} berechnet, es werden ${cut} abgezogen.`,
        `Beim Senken gelten ${pct} % weniger als beim Erhöhen, weil „sinken“ etwas anderes ist.`,
        `Beim Erhöhen kamen ${cut} zu viel dazu, deshalb ist der Endpreis zu niedrig.`,
      ], (option) => option.startsWith("Die " + pct + " % werden")
        ? `Prüfe: Auf welchen Preis beziehen sich die ${pct} % beim zweiten Schritt, auf ${money(base)} oder auf den neuen Preis?`
        : option.startsWith("Beim Senken gelten")
          ? "Ein Prozent ist immer ein Hundertstel. Entscheidend ist, wovon man dieses Hundertstel nimmt."
          : `Beim Erhöhen kamen genau ${pct} % von ${money(base)} dazu, das stimmt. Prüfe den zweiten Schritt.`,
      (option) => option.startsWith("Beim Erhöhen")
        ? `Rechne ${pct} % von ${money(base)} und ${pct} % von ${money(up)}. Welche Zahl ist größer?`
        : `Vergleiche ${pct} % von ${money(base)} mit ${pct} % von ${money(up)}.`, 4);
    return {
      intro: [text(`${lead} kostet ${money(base)}. Der Preis steigt um ${pct} %. Danach sinkt der neue Preis wieder um ${pct} %.`)],
      steps: [
        step(`Wie teuer ist es nach dem Erhöhen um ${pct} %?`, [text("Der Preis beträgt ", eur(up), ".")],
          `Rechne ${pct} % von ${money(base)} und addiere sie zu ${money(base)}.`,
          `${pct} % von ${money(base)} sind ${money(base * pct / 100)}.; ${money(base)} + ${money(base * pct / 100)} = ${money(up)}.`),
        step(`Wie teuer ist es nach dem Senken um ${pct} %?`,
          [text("Der Preis beträgt jetzt ", eur(down, { mistakes: [mk(base, stepBack, `Berechne ${pct} % von ${money(up)} und ziehe sie von ${money(up)} ab.`)] }), ".")],
          `Auf welchen Preis beziehen sich die ${pct} % beim Senken?`,
          `${pct} % von ${money(up)} sind ${money(up * pct / 100)}.; ${money(up)} − ${money(up * pct / 100)} = ${money(down)}.`),
        step("Warum kostet es nicht wieder den Anfangspreis? Welche Begründung stimmt?", [reason],
          `Wie viel Euro kamen beim Erhöhen dazu? Wie viel fielen beim Senken weg? Sind das gleich viele?`,
          `Beim Erhöhen kamen ${money(base * pct / 100)} dazu, beim Senken fielen ${money(up * pct / 100)} weg.; Der zweite Schritt rechnet von einem größeren Preis aus.`),
      ],
    };
  }
  // Stufe 2: beide Reihenfolgen
  const upDown = down;
  const downUp = down1 * (1 + pct / 100);
  const wrongBack = (first: number) => mk(base, `Der zweite Schritt bezieht sich auf ${money(first)}, nicht auf ${money(base)}. Rechne die Prozente von ${money(first)}.`, `Berechne ${pct} % von ${money(first)} und addiere oder subtrahiere sie.`);
  const grid: Content = table(["", "nach dem 1. Schritt", "nach dem 2. Schritt"], [
    [`Weg A: erst ${pct} % mehr, dann ${pct} % weniger`, [eur(up)], [eur(upDown, { mistakes: [wrongBack(up)] })]],
    [`Weg B: erst ${pct} % weniger, dann ${pct} % mehr`, [eur(down1)], [eur(downUp, { mistakes: [wrongBack(down1)] })]],
  ]);
  const cut = money(base * pct / 100);
  const verdict = choiceX(rng,
    `Beide Wege enden bei ${money(upDown)}. Das ist weniger als der Anfangspreis ${money(base)}.`,
    [
      `Beide Wege enden wieder bei ${money(base)}. Erhöhen und Senken gleichen sich aus.`,
      `Weg A endet bei ${money(up)}, Weg B bei ${money(down1)}. Die Wege sind verschieden.`,
      `Weg B endet höher, weil man zuerst ${cut} spart. Weg A endet niedriger.`,
    ], (option) => option.startsWith("Beide Wege enden wieder")
      ? `Vergleiche mit deinen Preisen in der Tabelle. Steht dort ${money(base)}?`
      : option.startsWith("Weg A endet bei")
        ? "Das sind die Preise nach dem ersten Schritt. Gefragt ist der Endpreis nach dem zweiten Schritt."
        : "Vergleiche die beiden Endpreise in deiner Tabelle. Sind sie wirklich verschieden?",
    (option) => option.startsWith("Weg A endet bei")
      ? "Lies in der Tabelle die Spalte „nach dem 2. Schritt“ ab."
      : "Lies beide Endpreise in der letzten Spalte ab und vergleiche sie miteinander.", 4);
  return {
    intro: [text(`${lead} kostet ${money(base)}. Der Preis wird zweimal um jeweils ${pct} % geändert, einmal erhöht und einmal gesenkt. Du vergleichst die beiden Reihenfolgen.`)],
    steps: [
      step("Fülle die Tabelle aus. Rechne bei jedem Schritt mit dem Preis, den es gerade gibt.", [grid],
        `Beim 2. Schritt rechnest du mit dem Preis aus dem 1. Schritt, nicht mit ${money(base)}.`,
        `Weg A: ${money(base)} + ${pct} % = ${money(up)}, dann − ${pct} % = ${money(upDown)}.; Weg B: ${money(base)} − ${pct} % = ${money(down1)}, dann + ${pct} % = ${money(downUp)}.`),
      step("Welche Aussage über die beiden Endpreise stimmt?", [verdict],
        `Lies beide Endpreise ab. Vergleiche sie miteinander und mit ${money(base)}.`,
        `Beide Endpreise sind ${money(upDown)}.; Ob man zuerst erhöht oder zuerst senkt, ändert hier nichts am Endpreis.`),
    ],
  };
}

// ===========================================================================
// knobel-sirup: Mischungen

const DRINKS: [string, string][] = [["Sirup", "Wasser"], ["Himbeersirup", "Sprudel"], ["Holundersirup", "Wasser"], ["Apfelsaft", "Mineralwasser"], ["Orangensaft", "Wasser"]];
const RATIOS: [number, number][] = [[1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [3, 4], [1, 2], [3, 5], [1, 6], [2, 7], [3, 7]];
const UNITS = [0.1, 0.2, 0.25, 0.5];

function sirup(level: Level, rng: Rng): Draft {
  const [s, w] = pick(rng, DRINKS);
  if (level === 3) {
    const { a1, b1, a2, b2, u1, u2 } = retry(() => {
      const [a1, b1] = pick(rng, RATIOS);
      const [a2, b2] = pick(rng, RATIOS);
      const u1 = pick(rng, UNITS);
      const u2 = pick(rng, UNITS);
      if (a1 * b2 === a2 * b1) return null; // gleiche Verhältnisse
      const sA = r3(a1 * u1);
      const sB = r3(a2 * u2);
      const wA = r3(b1 * u1);
      const wB = r3(b2 * u2);
      const [rs, rw] = [r3(sA + sB), r3(wA + wB)];
      const sc = 1000;
      const g = gcd(Math.round(rs * sc), Math.round(rw * sc));
      const [pa, pb] = [Math.round(rs * sc) / g, Math.round(rw * sc) / g];
      const naive = reduce(a1 + a2, b1 + b2);
      if (pa > 12 || pb > 12 || (pa === naive[0] && pb === naive[1]) || pa === pb) return null;
      return { a1, b1, a2, b2, u1, u2 };
    });
    const vA = r3((a1 + b1) * u1);
    const vB = r3((a2 + b2) * u2);
    const sA = r3(a1 * u1);
    const sB = r3(a2 * u2);
    const wA = r3(b1 * u1);
    const wB = r3(b2 * u2);
    const sT = r3(sA + sB);
    const wT = r3(wA + wB);
    const g = gcd(Math.round(sT * 1000), Math.round(wT * 1000));
    const pa = Math.round(sT * 1000) / g;
    const pb = Math.round(wT * 1000) / g;
    const [na, nb] = reduce(a1 + a2, b1 + b2);
    const cell = (v: number, wrongNote?: [number, string]): NumberGap => num(v, { decimal: true, width: 5, unit: "l", mistakes: wrongNote ? [mk(wrongNote[0], wrongNote[1])] : [] });
    const grid: Content = table(["", "Menge", `${s}`, `${w}`], [
      [`Krug A, ${a1} : ${b1}`, `${fmt(vA)} l`, [cell(sA)], [cell(wA)]],
      [`Krug B, ${a2} : ${b2}`, `${fmt(vB)} l`, [cell(sB)], [cell(wB)]],
      ["zusammen", `${fmt(r3(vA + vB))} l`, [cell(sT)], [cell(wT)]],
    ]);
    const ratio = text(`${s} : ${w} = `, num(pa, { width: 2, mistakes: [mk(na, `So kommt ${na} heraus, wenn man die Teile beider Krüge einfach zusammenzählt. Die Krüge haben aber verschiedene Mengen.`, "Rechne mit den Litern aus der Tabelle, nicht mit den Teilen.")] }), " : ", num(pb, { width: 2, mistakes: [mk(nb, `So kommt ${nb} heraus, wenn man die Teile beider Krüge einfach zusammenzählt. Die Krüge haben aber verschiedene Mengen.`, "Rechne mit den Litern aus der Tabelle, nicht mit den Teilen.")] }), " (gekürzt)");
    const big = vA >= vB ? [a1, b1] : [a2, b2];
    const why = choiceX(rng,
      `Man zählt die Liter zusammen, ${fmt(sT)} l zu ${fmt(wT)} l. Das gibt ${pa} : ${pb}.`,
      [
        `Man zählt ${a1} + ${a2} Teile ${s} und ${b1} + ${b2} Teile ${w}. Das gibt ${a1 + a2} : ${b1 + b2}.`,
        `Man nimmt in beiden Krügen gleich große Teile. Das gibt ${na} : ${nb}.`,
        `Man nimmt nur den größeren Krug allein. Das gibt ${big[0]} : ${big[1]}.`,
      ], (option) => option.startsWith("Man zählt " + a1)
        ? `Ein Teil ist in Krug A ${fmt(u1)} l und in Krug B ${fmt(u2)} l. Dürfen die Teile dann einfach addiert werden?`
        : option.startsWith("Man nimmt in beiden")
          ? `Vergleiche ${fmt(u1)} l und ${fmt(u2)} l. Sind die Teile wirklich gleich groß?`
          : "Beide Krüge werden zusammengegossen. Dann zählt der Inhalt beider Krüge.",
      (option) => option.startsWith("Man nimmt nur")
        ? "Welche Mengen sind insgesamt im Gefäß? Lies sie aus deiner Tabelle ab."
        : "Rechne mit den Litern aus deiner Tabelle statt mit den Teilen.", 4);
    return {
      intro: [text(`Zwei Krüge werden zusammengegossen. In Krug A ist ${s} im Verhältnis ${a1} : ${b1} mit ${w} gemischt, in Krug B im Verhältnis ${a2} : ${b2}.`)],
      steps: [
        step("Berechne, wie viel Liter von jeder Zutat in jedem Krug sind und zusammen.", [grid],
          `Wie viele Teile hat Krug A insgesamt, und wie viel Liter ist ein Teil? Dann ist ein Teil ${s} dran.`,
          `Krug A hat ${a1 + b1} Teile, ein Teil sind ${fmt(u1)} l.; Krug B hat ${a2 + b2} Teile, ein Teil sind ${fmt(u2)} l. Zusammen sind es ${fmt(sT)} l ${s} und ${fmt(wT)} l ${w}.`),
        step("Wie lautet das Verhältnis in der Mischung beider Krüge?", [ratio],
          `Es sind ${fmt(sT)} l ${s} und ${fmt(wT)} l ${w}. Rechne beide Mengen in dieselbe kleinere Einheit um und kürze.`,
          `${fmt(sT)} l zu ${fmt(wT)} l ist ${pa} : ${pb}.; Das Verhältnis steht gekürzt da.`),
        step(`Warum ist das Verhältnis nicht einfach ${a1 + a2} : ${b1 + b2}? Welche Begründung stimmt?`, [why],
          `Krug A hat ${a1 + b1} Teile, Krug B hat ${a2 + b2} Teile. Sind ein Teil in Krug A und ein Teil in Krug B gleich viel Liter?`,
          `Ein Teil ist in Krug A ${fmt(u1)} l und in Krug B ${fmt(u2)} l.; Man muss die Mengen zusammenzählen.`),
      ],
    };
  }
  const [a, b] = pick(rng, RATIOS.filter(([x, y]) => (level === 1 ? y <= 5 : true) && x + y > 3));
  const u = pick(rng, UNITS);
  const total = r3((a + b) * u);
  const sMenge = r3(a * u);
  const wMenge = r3(b * u);
  if (level === 1) {
    return {
      intro: [text(`Für ein Getränk mischt Mira ${s} und ${w} im Verhältnis ${a} : ${b}. Sie macht ${fmt(total)} Liter Getränk.`)],
      steps: [
        step("Wie viele Teile hat die Mischung insgesamt?", [text("Die Mischung hat ", num(a + b, { width: 2 }), " Teile.")],
          `${teile(a)} ${s} und ${teile(b)} ${w}. Wie viele sind das zusammen?`,
          `${a} + ${b} = ${a + b} Teile.; Das Verhältnis ${a} : ${b} gibt die Teile der beiden Zutaten an.`),
        step("Wie viel Liter ist ein Teil?", [text("Ein Teil ist ", num(u, { decimal: true, width: 4, unit: "l", mistakes: [mk(total, "Das ist die ganze Menge. Sie besteht aus mehreren Teilen.", `Teile ${fmt(total)} Liter durch die Zahl der Teile.`)] }), ".")],
          `Verteile ${fmt(total)} Liter gleichmäßig auf ${a + b} Teile.`,
          `${fmt(total)} l : ${a + b} = ${fmt(u)} l.; Jeder Teil ist gleich groß.`),
        step("Wie viel Liter von jeder Zutat braucht sie?", [text("Sie braucht ", num(sMenge, { decimal: true, width: 5, unit: "l", mistakes: [mk(wMenge, `Das ist die Menge ${w}. Gefragt ist ${s}, es hat ${teile(a)}.`, `Multipliziere die Größe eines Teils mit ${a}.`)] }), ` ${s} und `, num(wMenge, { decimal: true, width: 5, unit: "l", mistakes: [mk(sMenge, `Das ist die Menge ${s}. Gefragt ist ${w}, es hat ${teile(b)}.`, `Multipliziere die Größe eines Teils mit ${b}.`)] }), ` ${w}.`)],
          `${s} hat ${teile(a)}, ${w} hat ${teile(b)}. Wie viel Liter sind das jeweils?`,
          `${s}: ${a} · ${fmt(u)} l = ${fmt(sMenge)} l.; ${w}: ${b} · ${fmt(u)} l = ${fmt(wMenge)} l.`),
      ],
    };
  }
  // Stufe 2: rückwärts, eine Zutat ist gegeben
  const givenIsFirst = coin(rng);
  const given = givenIsFirst ? sMenge : wMenge;
  const givenName = givenIsFirst ? s : w;
  const givenParts = givenIsFirst ? a : b;
  const otherName = givenIsFirst ? w : s;
  const otherMenge = givenIsFirst ? wMenge : sMenge;
  const otherParts = givenIsFirst ? b : a;
  return {
    intro: [text(`In einem Getränk sind ${s} und ${w} im Verhältnis ${a} : ${b} gemischt. Darin sind ${fmt(given)} Liter ${givenName}.`)],
    steps: [
      step(`Wie viel Liter ${otherName} sind darin, und wie viel Liter Getränk insgesamt?`,
        [text("Es sind ", num(otherMenge, { decimal: true, width: 5, unit: "l", mistakes: [mk(given, `${otherName} hat ${teile(otherParts)}, ${givenName} hat ${teile(givenParts)}. Die Mengen sind nicht gleich.`, `Berechne erst die Größe eines Teils und nimm sie mal ${otherParts}.`)] }), ` ${otherName} darin. Das Getränk hat insgesamt `, num(total, { decimal: true, width: 5, unit: "l", mistakes: [mk(r3(given * (a + b)), `Rechne zuerst aus, wie viel Liter ein Teil ist. Das Getränk hat dann ${a + b} solche Teile.`, "Teile die gegebene Menge durch die Teile der Zutat und nimm das Ergebnis mal alle Teile.")] }), ".")],
        `${givenName} hat ${teile(givenParts)} und das sind ${fmt(given)} Liter. Wie viel Liter ist dann ein Teil?`,
        `Ein Teil ist ${fmt(given)} l : ${givenParts} = ${fmt(u)} l.; ${otherName} hat ${teile(otherParts)}, das sind ${fmt(otherMenge)} l. Insgesamt sind es ${a + b} Teile, das sind ${fmt(total)} l.`),
    ],
  };
}

// ===========================================================================
// knobel-zwischen: Zahlen zwischen zwei Dezimalzahlen

/** drei Zahlen mit wenigen Stellen, die echt zwischen lo und hi liegen (verteilt über den Bereich) */
function between3(lo: number, hi: number): number[] {
  for (let dec = 1; dec <= 5; dec++) {
    const unit = 10 ** dec;
    const list: number[] = [];
    for (let k = Math.floor(lo * unit + 1e-9) + 1; k / unit < hi - 1e-12; k++) list.push(Number((k / unit).toFixed(dec)));
    if (list.length >= 3) return [list[Math.floor(list.length / 4)], list[Math.floor(list.length / 2)], list[Math.floor((3 * list.length) / 4)]];
  }
  throw new Error("keine drei Zahlen");
}

function zwischen(level: Level, rng: Rng): Draft {
  const place = level === 1 ? 10 : level === 2 ? 100 : 1000;
  const dec = level === 1 ? 1 : level === 2 ? 2 : 3;
  const lowCount = level === 1 ? randInt(rng, 1, 98) : level === 2 ? randInt(rng, 11, 497) : randInt(rng, 101, 4987);
  const lo = lowCount / place;
  const hi = (lowCount + 1) / place;
  const loText = lo.toFixed(dec).replace(".", ",");
  const hiText = hi.toFixed(dec).replace(".", ",");
  const steps: Step[] = [];
  const accept = `x > ${r3(lo)} and x < ${r3(hi)}`;
  const between = `zwischen ${loText} und ${hiText}`;
  const examples = between3(lo, hi);
  const field = (answer: number): NumberGap => num(answer, {
    decimal: true, width: 6, accept, distinct: "z",
    acceptMessage: `Diese Zahl liegt nicht ${between}. Vergleiche sie mit beiden Grenzen, Stelle für Stelle.`,
    mistakes: [
      mk(r3(lo), `${loText} ist die untere Grenze selbst. Gesucht ist eine Zahl ${between}.`, `Hänge an ${loText} eine Ziffer an, die nicht 0 ist.`),
      mk(r3(hi), `${hiText} ist die obere Grenze selbst. Gesucht ist eine Zahl ${between}.`, `Wähle eine Zahl, die kleiner als ${hiText} ist, aber größer als ${loText}.`),
    ],
  });
  steps.push({ ...step(`Nenne drei verschiedene Zahlen ${between}.`,
    [text("z = ", field(examples[0]), "   z = ", field(examples[1]), "   z = ", field(examples[2]))],
    `Hänge an ${loText} eine Stelle an. Liegt die neue Zahl noch unter ${hiText}?`,
    `Zum Beispiel ${examples.map(fmt).join(", ")}.; Zwischen zwei Dezimalzahlen liegen immer noch weitere Zahlen.`),
    hintRetry: `Schreibe beide Grenzen mit einer Stelle mehr: ${loText}0 und ${hiText}0. Welche Zahlen liegen dazwischen?` });
  const mid = Number(((lo + hi) / 2).toFixed(6));
  if (level >= 2) {
    steps.push(step(`Welche Zahl liegt genau in der Mitte zwischen ${loText} und ${hiText}?`,
      [text("Die Mitte ist ", num(mid, { decimal: true, width: 6, mistakes: [mk(r3(lo + hi), "Das ist die Summe der Grenzen. Für die Mitte teilst du sie noch durch 2.", "Teile die Summe der beiden Grenzen durch 2.")] }), ".")],
      `Wo liegt die Mitte zweier Zahlen? Wie rechnest du sie aus ${loText} und ${hiText}?`,
      `${loText} + ${hiText} = ${fmt(Number((lo + hi).toFixed(6)))}.; Die Hälfte davon ist ${fmt(mid)}.`));
    const right = `Nein. Zwischen ${loText} und ${hiText} liegt zum Beispiel ${fmt(mid)}, also folgt ${hiText} nicht direkt.`;
    const ask = choiceX(rng, right, [
      `Ja. Nach ${loText} kommt direkt ${hiText}, zum Beispiel wie 3 und 4.`,
      `Ja. ${loText} und ${hiText} liegen nebeneinander, dazwischen liegt zum Beispiel keine Zahl.`,
      `Nein, aber nur weil ${hiText} eine Stelle mehr hat. Sonst läge zum Beispiel ${fmt(Number((lo + 2 * (hi - lo) / 3).toFixed(6)))} nicht dazwischen.`,
    ], (option) => option.startsWith("Ja. Nach")
      ? `Du hast gerade Zahlen zwischen ${loText} und ${hiText} gefunden. Dann kann ${hiText} nicht direkt folgen.`
      : option.startsWith("Ja. " + loText)
        ? "Bei ganzen Zahlen gibt es nichts dazwischen, bei Dezimalzahlen schon. Denke an die Mitte."
        : "Mit einer Stelle mehr kannst du immer noch eine weitere Stelle anfügen. Es hängt nicht an der Stellenzahl.",
    () => `Setze die Mitte ${fmt(mid)} ein. Liegt sie zwischen ${loText} und ${hiText}?`, 4);
    steps.push(step(`Gibt es eine Dezimalzahl, die direkt nach ${loText} kommt? Welche Aussage stimmt?`, [ask],
      `Du hast Zahlen zwischen ${loText} und ${hiText} gefunden. Was heißt das für eine „direkt nächste“ Zahl?`,
      "Zwischen zwei Dezimalzahlen findest du immer eine weitere, zum Beispiel die Mitte.; Deshalb hat keine Dezimalzahl einen direkten Nachfolger."));
  }
  return { intro: [text(level === 1 ? "Auf dem Zahlenstrahl liegen zwischen zwei Zahlen noch viele andere Zahlen." : "Zwischen zwei Dezimalzahlen passen immer noch weitere Zahlen. Du findest sie, indem du eine Stelle anfügst.")], steps };
}

// ===========================================================================
// knobel-bildformat: Seitenverhältnis von Fotos und Rahmen

const FORMATS: [number, number][] = [[4, 3], [3, 2], [5, 4], [16, 9], [7, 5]];

function bildformat(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES7);
  if (level === 1) {
    const [a, b] = pick(rng, FORMATS.filter(([x]) => x !== 16));
    const f = randInt(rng, 3, Math.floor(28 / a));
    const w = a * f;
    const h = b * f;
    // Rahmen: gleiches Format, einmal kleiner (passt nicht), einmal größer (passt)
    const fits = coin(rng);
    const rf = fits ? f + randInt(rng, 1, 3) : Math.max(2, f - randInt(rng, 1, 2));
    const rw = a * rf;
    const rh = b * rf;
    const verdict = selectM(["ja", "nein"], fits ? 0 : 1, () => "Vergleiche Breite und Höhe des Fotos mit denen des Rahmens. Passen beide Maße?");
    verdict.mistakes = (verdict.mistakes ?? []).map((m) => ({ ...m, next: "Vergleiche zuerst die Breiten, dann die Höhen. Beide Maße des Fotos müssen kleiner oder gleich sein." }));
    return {
      intro: [text(`${name} lässt ein Foto im Format ${a} : ${b} drucken. Das Format gibt das Verhältnis von Breite zu Höhe an.`)],
      steps: [
        step(`Das Foto ist ${w} cm breit. Wie hoch ist es?`, [text("Das Foto ist ", num(h, { width: 2, unit: "cm", mistakes: [mk(w - (a - b), `Die Höhe ist nicht ${a - b} cm kürzer, sondern im Verhältnis ${a} : ${b} zur Breite.`, `Teile ${w} cm durch ${a}. Das ist ein Teil. Nimm ihn mal ${b}.`)] }), " hoch.")],
          `Aus ${a} Teilen Breite werden ${w} cm. Wie viel cm ist ein Teil?`,
          `${w} cm : ${a} = ${f} cm für einen Teil.; Die Höhe hat ${b} Teile, also ${b} · ${f} cm = ${h} cm.`),
        step(`Ein Rahmen hat innen die Maße ${rw} cm mal ${rh} cm. Passt das Foto hinein?`, [text("Passt das Foto in den Rahmen? ", verdict)],
          "Vergleiche Breite mit Breite. Vergleiche dann Höhe mit Höhe.",
          `Das Foto ist ${w} cm mal ${h} cm, der Rahmen ${rw} cm mal ${rh} cm.; ${fits ? "Beide Maße des Fotos sind kleiner oder gleich." : "Mindestens ein Maß des Fotos ist zu groß."}`),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = pick(rng, FORMATS.filter(([x]) => x !== 16));
    const rf = randInt(rng, 3, Math.floor(36 / a));
    const rw = a * rf;
    const h = b * rf; // Höhe bei Rahmenbreite
    const frameH = h + 2 * randInt(rng, 1, 3);
    const border = frameH - h;
    const gapH = num(h, { width: 2, unit: "cm", mistakes: [mk(Math.round((rw * a) / b), `Das Verhältnis ist Breite zu Höhe, also ${a} zu ${b}. Die Höhe ist kleiner als die Breite.`, `Teile ${rw} cm durch ${a}. Nimm das Ergebnis mal ${b}.`)] });
    return {
      intro: [text(`${name} füllt einen Rahmen ganz in der Breite mit einem Foto im Format ${a} : ${b}. Der Rahmen ist innen ${rw} cm breit und ${frameH} cm hoch.`)],
      steps: [
        step("Wie hoch ist das Foto, wenn es die Breite des Rahmens genau füllt?", [text("Das Foto ist ", gapH, " hoch.")],
          `Aus ${a} Teilen Breite werden ${rw} cm. Wie viel cm ist ein Teil, und wie viele Teile hat die Höhe?`,
          `${rw} cm : ${a} = ${rf} cm für einen Teil.; Die Höhe hat ${b} Teile, also ${b} · ${rf} cm = ${h} cm.`),
        step("Wie viel cm bleiben oben und unten zusammen frei?", [text("Es bleiben ", num(border, { width: 2, unit: "cm", mistakes: [mk(Math.round(border / 2), "Das ist der Rand auf einer Seite. Gefragt ist der Rand oben und unten zusammen.", "Rechne Rahmenhöhe minus Fotohöhe, ohne zu teilen.")] }), " frei.")],
          `Der Rahmen ist ${frameH} cm hoch, das Foto ${h} cm.`,
          `${frameH} cm − ${h} cm = ${border} cm.; Das ist der Rand oben und unten zusammen.`),
      ],
    };
  }
  // Stufe 3: Bild und Rahmen haben verschiedene Formate, welches Maß ist begrenzt?
  const wantWidth = coin(rng);
  const pick3 = retry(() => {
    const [a, b] = pick(rng, FORMATS);
    const [fa, fb] = pick(rng, FORMATS);
    if (fa * b === fb * a) return null;
    const k = randInt(rng, 2, 5);
    // Rahmen im Format fa : fb mit Maßen, die zum Bildformat passen: Breite durch a, Höhe durch b teilbar
    const W = lcm(fa, a) * randInt(rng, 1, 2);
    const H = lcm(fb, b) * randInt(rng, 1, 2);
    if (W / H < 0.9 || W / H > 2.2 || Math.abs(W / H - a / b) < 0.01) return null;
    if (W > 48 || H > 48 || W < 12 || H < 8) return null;
    const h1 = (W * b) / a; // Bild füllt die Breite
    const w2 = (H * a) / b; // Bild füllt die Höhe
    void k;
    if ((h1 <= H) !== wantWidth) return null;
    return { a, b, W, H, h1, w2, widthLimited: h1 <= H };
  });
  const { a, b, W, H, h1, w2, widthLimited } = pick3;
  const wMax = widthLimited ? W : w2;
  const hMax = widthLimited ? h1 : H;
  const select = selectM(["die Breite", "die Höhe"], widthLimited ? 0 : 1, (option) => `Prüfe: Wenn das Bild ${option === "die Breite" ? "die Breite" : "die Höhe"} füllt, passt dann auch die andere Seite in den Rahmen?`);
  select.mistakes = (select.mistakes ?? []).map((m) => ({ ...m, next: `Rechne aus, wie hoch das Bild bei der Breite ${W} cm wäre. Vergleiche mit ${H} cm.` }));
  const free = widthLimited ? H - hMax : W - wMax;
  return {
    intro: [text(`${name} will ein Bild im Format ${a} : ${b} in einen Rahmen legen. Der Rahmen ist innen ${W} cm breit und ${H} cm hoch. Das Bild soll so groß wie möglich werden, ohne sein Format zu verändern.`)],
    steps: [
      step("Welches Maß des Rahmens begrenzt das Bild?", [text("Es begrenzt ", select, ".")],
        `Nimm an, das Bild füllt die ganze Breite ${W} cm. Wie hoch wäre es dann? Passt das in ${H} cm?`,
        `Füllt das Bild die Breite, ist es ${h1 % 1 === 0 ? h1 : fmt(h1)} cm hoch.; ${widthLimited ? `Das passt in ${H} cm, also begrenzt die Breite.` : `Das ist mehr als ${H} cm, also begrenzt die Höhe.`}`),
      step("Wie groß ist das größte Bild?", [text("Breite ", num(wMax, { width: 2, unit: "cm", mistakes: [mk(widthLimited ? w2 : W, "Dieses Maß gehört zum anderen Fall. Das Bild darf den Rahmen nicht überragen.", "Das begrenzende Maß passt genau. Rechne nur das andere mit dem Format aus.")] }), ", Höhe ", num(hMax, { width: 2, unit: "cm", mistakes: [mk(widthLimited ? H : h1, "Dieses Maß gehört zum anderen Fall. Das Bild darf den Rahmen nicht überragen.", "Das begrenzende Maß passt genau. Rechne nur das andere mit dem Format aus.")] }), ".")],
        "Ein Maß passt genau in den Rahmen. Wie bekommst du das andere aus dem Format?",
        `Das Bild nutzt ${widthLimited ? `die ganze Breite ${W} cm` : `die ganze Höhe ${H} cm`}.; Mit dem Format ${a} : ${b} ist es dann ${wMax} cm breit und ${hMax} cm hoch.`),
      step(`Wie viel cm bleiben ${widthLimited ? "oben und unten" : "links und rechts"} zusammen frei?`, [text("Es bleiben ", num(free, { width: 2, unit: "cm" }), " frei.")],
        `Vergleiche ${widthLimited ? `die Höhe ${H} cm des Rahmens mit der Höhe ${hMax} cm des Bildes` : `die Breite ${W} cm des Rahmens mit der Breite ${wMax} cm des Bildes`}.`,
        `${widthLimited ? `${H} cm − ${hMax} cm` : `${W} cm − ${wMax} cm`} = ${free} cm.; Dieser Rand bleibt frei.`),
    ],
  };
}

// ===========================================================================

void shuffle;
export const k6Knobel1Blocks: BlockDef[] = [
  block("knobel-aegypt", ALL, aegypt),
  block("knobel-wunderbruch", ALL, wunderbruch),
  block("knobel-preisfalle", ALL, preisfalle),
  block("knobel-sirup", ALL, sirup),
  block("knobel-zwischen", ALL, zwischen),
  block("knobel-bildformat", ALL, bildformat),
];
