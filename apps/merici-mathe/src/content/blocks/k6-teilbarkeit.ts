// Kapitel 6 Teilbarkeit (6.1 Teiler und Vielfache, Streifzüge Primfaktorzerlegung und ggT/kgV,
// 6.2 Teilbarkeitsregeln, 6.3 Zahlenfolgen). Format v2: eingebettete Lücken, Gerüst auf Stufe 1,
// gezielte Fehlerhinweise. Schreibweisen wie im Buch: 3 | 30, 4 ∤ 30, ggT(24; 60), kgV(24; 60).

import type { BlockDef, Content, Inline, Level, Mistake, Rng, SelectGap, Step, WorkedLine } from "../types";
import { NAMES } from "./util-k1a";
import {
  alignedFactors, buildRiddle, choice, type Clue, composite, digitSum, digitSumClue, divisors, type Draft, evenClue, factorGaps,
  fmt, gcd, gcdAll, greaterThan, isPrime, lastDigitClue, lcm, lcmAll, lessThan, multiChoice, nonDivisors, num,
  numberChoice, oddClue, orderedGaps, pick, powText, primeFactors, primesBetween, product, randInt, range, sample, sel, shuffle, step, text,
  times, TRUE_FALSE, twoDigitClue, YES_NO,
} from "./util-k6";
import { keyless } from "@schule/luecken/src/content/helpers";

// ---------------------------------------------------------------------------
// Fehlerkarten und Lösungswege: alles wird im Generator ausdrücklich gesetzt.
// Ein „Kit“ gehört zu einem Schritt und liefert nur die Felder, die eine einzelne Karte nicht selbst nennt
// (Stichwort, Warum, Regel, Weiter, Zeile im Lösungsweg). Keine Stichwortsuche über den Aufgabentext.

interface Kit {
  /** Stichwort zu „Deine Antwort“ */
  tag: string;
  why: string;
  rule: string;
  next: string;
  /** Zeile im Lösungsweg, die bei Karten ohne eigene Zeile markiert wird (Standard: letzte Zeile) */
  row?: number;
  /** Meldung für falsch gewählte Optionen (Auswahl-Lücken und Auswahlfelder), wenn die Option keine eigene Karte hat */
  option?: string;
  /** Meldung, wenn bei einer Mehrfachauswahl eine richtige Option fehlt */
  missing?: string;
}

const KITS = new WeakMap<object, Kit>();

/** Hängt dem Schritt sein Kit (und optional den Lösungsweg) an. */
function kit(stepDef: Step, k: Kit, worked?: WorkedLine[]): Step {
  KITS.set(stepDef, k);
  if (worked) stepDef.worked = worked;
  return stepDef;
}

/** Wie step, aber mit zweitem Tipp (hintRetry) für den ersten Fehlversuch. */
const step2 = (instruction: string, content: Content[], hint: string, explanation: string, hintRetry: string): Step =>
  ({ ...step(instruction, content, hint, explanation), hintRetry });

/** Zeile im Lösungsweg */
const L = (title: string, text: string, calc?: string[]): WorkedLine => (calc?.length ? { title, text, calc } : { title, text });

/** Karte für eine Zahleneingabe (eigenes Warum und Weiter, Rest aus dem Kit) */
function cd(value: number, message: string, why: string, next: string, extra: Partial<Mistake> = {}): Mistake {
  return { value, message, why, next, ...extra };
}

/** Auswahl-Lücke mit Karten je falscher Option (card gibt null zurück, wenn das Kit reichen soll). */
function selWith(options: string[], answer: number, card: (wrong: number) => Omit<SelMistake, "option"> | null = () => null): SelectGap {
  const mistakes: SelMistake[] = [];
  options.forEach((_, index) => {
    if (index === answer) return;
    const detail = card(index);
    if (detail) mistakes.push({ option: index, ...detail });
  });
  return mistakes.length ? { ...sel(options, answer), mistakes } : sel(options, answer);
}
type SelMistake = NonNullable<SelectGap["mistakes"]>[number];

/** Karten für falsche Optionen (und optional für vergessene richtige) einer Auswahl. */
function cardsFor(content: Content, wrong: (option: string, index: number) => Omit<SelMistake, "option"> | null, missed?: (option: string, index: number) => Omit<SelMistake, "option"> | null): Content {
  if (content.t !== "choice") return content;
  const mistakes: SelMistake[] = [];
  content.options.forEach((option, index) => {
    const isRight = content.answer.includes(index);
    const detail = isRight ? (content.multiple ? missed?.(option, index) ?? null : null) : wrong(option, index);
    if (detail) mistakes.push({ option: index, ...detail });
  });
  return mistakes.length ? { ...content, mistakes } : content;
}

const clampRow = (row: number | undefined, worked: WorkedLine[], fallback?: number) => {
  const wanted = row ?? fallback ?? worked.length - 1;
  return Math.max(0, Math.min(worked.length - 1, wanted));
};

function completeMistakes(node: unknown, k: Kit | undefined, worked: WorkedLine[]): unknown {
  if (Array.isArray(node)) return node.map((item) => completeMistakes(item, k, worked));
  if (!node || typeof node !== "object") return node;
  const obj = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) if (key !== "mistakes") out[key] = completeMistakes(value, k, worked);
  const isSelect = obj.gap === "select";
  const isChoice = obj.t === "choice";
  const existing = Array.isArray(obj.mistakes) ? (obj.mistakes as Record<string, unknown>[]) : [];
  const list: Record<string, unknown>[] = [...existing];
  if (k && isSelect && typeof obj.answer === "number") {
    const options = obj.options as string[];
    options.forEach((_, index) => {
      if (index !== obj.answer && !list.some((m) => m.option === index)) list.push({ option: index, message: k.option ?? "Prüfe diese Wahl noch einmal." });
    });
  }
  if (k && isChoice && Array.isArray(obj.answer)) {
    const options = obj.options as string[];
    const answers = obj.answer as number[];
    options.forEach((_, index) => {
      if (list.some((m) => m.option === index)) return;
      if (answers.includes(index)) {
        if (obj.multiple === true) list.push({ option: index, message: k.missing ?? "Es fehlt noch mindestens eine passende Zahl. Prüfe jede Zahl einzeln." });
      } else list.push({ option: index, message: k.option ?? "Prüfe diese Wahl noch einmal." });
    });
  }
  if (!list.length) return out;
  const omitted = (m: Record<string, unknown>) => isChoice && (obj.answer as number[]).includes(m.option as number);
  out.mistakes = list.map((m) => {
    if (!k) return m;
    const message = String(m.message ?? "Prüfe diesen Schritt noch einmal.");
    // Karte für eine vergessene richtige Option: darf keine Zahlen nennen (sonst verrät sie die Option)
    const plain = (text: string, fallback: string) => (/\d/.test(text) ? fallback : text);
    if (omitted(m)) {
      return {
        ...m, message,
        why: m.why ?? plain(k.why, "Bei einer Mehrfachauswahl musst du jede Möglichkeit einzeln prüfen. Du hast noch nicht alle passenden gefunden."),
        tag: m.tag ?? k.tag,
        rule: m.rule ?? plain(k.rule, "Prüfe jede Möglichkeit einzeln mit der Regel aus der Frage."),
        next: m.next ?? plain(k.next, "Gehe die Möglichkeiten der Reihe nach durch und prüfe jede einzeln mit der Regel."),
        row: clampRow(typeof m.row === "number" ? m.row : undefined, worked, k.row),
        short: m.short ?? "Es fehlt noch eine passende Möglichkeit.",
      };
    }
    return {
      ...m, message,
      why: m.why ?? k.why,
      tag: m.tag ?? k.tag,
      rule: m.rule ?? k.rule,
      next: m.next ?? k.next,
      row: clampRow(typeof m.row === "number" ? m.row : undefined, worked, k.row),
      short: m.short ?? message,
    };
  });
  return out;
}

function splitParts(source: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let depth = 0;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (character === "(") depth++;
    else if (character === ")" && depth > 0) depth--;
    else if ((character === ";" || character === "\n") && depth === 0) {
      const part = source.slice(start, index).trim();
      if (part) parts.push(part);
      start = index + 1;
    }
  }
  const last = source.slice(start).trim();
  if (last) parts.push(last);
  return parts;
}

/** Lösungsweg aus der Kurzfassung, wenn der Generator keinen eigenen setzt: ein Teil je Zeile. */
function fallbackWorked(explanation: string, hint: string): WorkedLine[] {
  const parts = splitParts(explanation.trim() || hint.trim()).flatMap((part) => part.replace(/z\.\s*b\./gi, "z B").replace(/d\.\s*h\./gi, "d h").split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9])/).map((sentence) => sentence.replace(//g, ".")).filter(Boolean));
  const lines = parts.map((part, index) => L(parts.length === 1 ? "Ergebnis" : `Rechnung ${index + 1}`, part));
  return lines.length >= 2 ? lines : [L("Vorgehen", hint.trim() || "Rechne Schritt für Schritt."), ...lines];
}

function enrichStep(stepDef: Step): Step {
  const k = KITS.get(stepDef);
  const worked = stepDef.worked?.length ? stepDef.worked : fallbackWorked(stepDef.explanation, stepDef.hint);
  return { ...stepDef, content: completeMistakes(stepDef.content, k, worked) as Content[], worked };
}

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id, levels,
  generate(level, rng) {
    const draft = generate(level, rng);
    return { ...draft, steps: draft.steps.map(enrichStep) };
  },
});

const WORDS = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn"];
const listText = (values: readonly number[]) => values.map(fmt).join(", ");
const and = (values: readonly string[]) => (values.length < 2 ? values.join("") : values.slice(0, -1).join(", ") + " und " + values[values.length - 1]);

// ===========================================================================
// 6.1 Teiler und Vielfache
// ===========================================================================

// vielfache-bestimmen -------------------------------------------------------

const PACKS: { ctx: string; min: number; max: number; intro: (n: number) => string; head: string; row: string }[] = [
  { ctx: "sammelkarten", min: 3, max: 10, intro: (n) => `Ein Päckchen enthält ${n} Sammelkarten.`, head: "Päckchen", row: "Karten" },
  { ctx: "buntstifte", min: 6, max: 10, intro: (n) => `In einer Packung sind ${n} Buntstifte.`, head: "Packungen", row: "Stifte" },
  { ctx: "bonbons", min: 4, max: 10, intro: (n) => `In einer Tüte sind ${n} Bonbons.`, head: "Tüten", row: "Bonbons" },
  { ctx: "mensa", min: 4, max: 8, intro: (n) => `An einen Tisch in der Mensa passen ${n} Kinder.`, head: "Tische", row: "Kinder" },
  { ctx: "muffins", min: 6, max: 9, intro: (n) => `Auf ein Blech passen ${n} Muffins.`, head: "Bleche", row: "Muffins" },
  { ctx: "saft", min: 6, max: 10, intro: (n) => `In einer Kiste sind ${n} Flaschen Apfelsaft.`, head: "Kisten", row: "Flaschen" },
  { ctx: "beet", min: 5, max: 9, intro: (n) => `In einer Reihe im Schulgarten stehen ${n} Tulpen.`, head: "Reihen", row: "Tulpen" },
  { ctx: "zelt", min: 2, max: 6, intro: (n) => `In ein Zelt im Zeltlager passen ${n} Kinder.`, head: "Zelte", row: "Kinder" },
  { ctx: "kanu", min: 2, max: 3, intro: (n) => `In ein Kanu auf der Aller passen ${n} Kinder.`, head: "Kanus", row: "Kinder" },
  { ctx: "eier", min: 6, max: 10, intro: (n) => `In einen Karton passen ${n} Eier.`, head: "Kartons", row: "Eier" },
];

function multipleMistakes(n: number, k: number): Mistake[] {
  const rule = "Das k-te Vielfache von n ist k · n. Von einem Vielfachen zum nächsten kommt immer n dazu.";
  const make = (value: number, kind: "start" | "previous" | "next" | "add"): Mistake => {
    const detail = kind === "start"
      ? {
          message: "Stimmt: 0 ist auch ein Vielfaches. Hier sollst du aber die Vielfachen ab 1 · " + n + " angeben – trage die erste Zahl größer als 0 ein.",
          why: "Die 0 ist zwar auch ein Vielfaches (0 mal die Grundzahl), aber die Aufgabe fragt nach den ersten Vielfachen ab dem 1-fachen. Die Nummerierung beginnt bei 1.",
          tag: "Reihenstart",
          next: "Schau auf die Nummer über der Lücke bzw. auf das Malzeichen und rechne genau dieses Produkt.",
          short: "Die Reihe beginnt bei 1 · " + n + ".",
        }
      : kind === "previous"
        ? {
            message: "Du bist eine Position in der Reihe zurückgerutscht.",
            why: "In dieser Lücke steht das Vielfache von der Position davor.",
            tag: "Position zu klein",
            next: "Lies die Position dieser Lücke ab und multipliziere die Grundzahl mit genau dieser Zahl.",
            short: "Prüfe die Position dieser Lücke.",
          }
        : kind === "next"
          ? {
              message: "Du bist eine Position in der Reihe zu weit gegangen.",
              why: "In dieser Lücke steht das Vielfache von der Position danach.",
              tag: "Position zu groß",
              next: "Lies die Position dieser Lücke ab und multipliziere die Grundzahl mit genau dieser Zahl.",
              short: "Prüfe die Position dieser Lücke.",
            }
          : {
              message: "Hier wurde addiert statt multipliziert.",
              why: "Die Positionszahl sagt, wie oft die Grundzahl als Faktor vorkommt. Man rechnet Position · Grundzahl, nicht Position + Grundzahl.",
              tag: "addiert statt multipliziert",
              next: "Prüfe, ob du die Grundzahl mit der Positionszahl multipliziert hast.",
              short: "Hier wird multipliziert.",
            };
    return { value, ...detail, rule, row: k - 1, ...(kind === "start" ? { remark: true } : {}) };
  };
  return [
    k === 1 ? make(0, "start") : make(n * (k - 1), "previous"),
    make(n * (k + 1), "next"),
    make(n + k, "add"),
  ];
}

function multipleWorked(n: number, ks: number[]): WorkedLine[] {
  return ks.map((k) => L(`${k}. Vielfaches`, k === 1 ? `Das 1. Vielfache ist die Zahl selbst: 1 · ${fmt(n)}.` : `Addiere ${fmt(n)} zum Vorgänger (oder rechne ${k} · ${fmt(n)}).`, [k === 1 ? `1 · ${fmt(n)} = ${fmt(n)}` : `${fmt(n * (k - 1))} + ${fmt(n)} = ${fmt(n * k)}`]));
}

function vielfacheBestimmen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = rng() < 0.6 ? pick(rng, PACKS) : null;
    const n = ctx ? randInt(rng, ctx.min, ctx.max) : randInt(rng, 2, 12);
    const ks = range(1, 5);
    const gaps = ks.map((k) => num(n * k, { mistakes: multipleMistakes(n, k) }));
    const explanation = `Die ersten fünf Vielfachen von ${n}: ${listText(ks.map((k) => n * k))}`;
    if (ctx) {
      return {
        context: "vielfache: " + ctx.ctx,
        intro: [text(ctx.intro(n))],
        steps: [step(
          `Wie viele ${ctx.row} sind es bei 1, 2, 3, 4 und 5 ${ctx.head}? Ergänze die Tabelle.`,
          [{ t: "table", head: [[ctx.head], ...ks.map((k): Inline[] => [String(k)])], rows: [[[ctx.row], ...gaps.map((g): Inline[] => [g])]], rowHeads: true }],
          `Rechne jeweils: Anzahl der ${ctx.head} · ${n}.`,
          explanation,
        )].map((s) => kit(s, { tag: "Vielfaches", why: "Bei jeder Anzahl rechnest du Anzahl · Zahl pro Einheit.", rule: "Das k-te Vielfache von n ist k · n.", next: "Multipliziere die Zahl über der Lücke mit der Zahl in der Aufgabe." }, multipleWorked(n, ks))),
      };
    }
    return {
      steps: [kit(step(
        `Berechne die ersten fünf Vielfachen von ${n}.`,
        [{ t: "table", head: ks.map((k): Inline[] => [`${k} · ${n}`]), rows: [gaps.map((g): Inline[] => [g])] }],
        `Multipliziere ${n} der Reihe nach mit 1, 2, 3, 4 und 5.`,
        explanation,
      ), { tag: "Vielfaches", why: "Bei jedem Feld rechnest du das Produkt aus der Zahl davor und der Zahl in der Aufgabe.", rule: "Das k-te Vielfache von n ist k · n.", next: "Rechne das Produkt aus, das direkt über dem Feld steht." }, multipleWorked(n, ks))],
    };
  }
  const n = level === 2 ? pick(rng, range(11, 80).filter((x) => x % 10 !== 0)) : randInt(rng, 101, 260);
  const count = level === 2 ? pick(rng, [5, 6]) : 5;
  const ks = range(1, count);
  const parts: Inline[] = [];
  ks.forEach((k, i) => {
    if (i > 0) parts.push(", ");
    parts.push(num(n * k, { mistakes: multipleMistakes(n, k) }));
  });
  parts.push(", …");
  const vielfacheStep = kit({ ...step(
    `Gib die ersten ${WORDS[count]} Vielfachen von ${fmt(n)} an.`,
    [text(...parts)],
    level === 2 ? `Starte bei ${fmt(n)} und zähle immer ${fmt(n)} weiter.` : level === 3 ? `Was entsteht, wenn du immer ${fmt(n)} dazuzählst?` : `Das erste Vielfache ist ${fmt(n)} selbst. Addiere dann immer ${fmt(n)}.`,
    `${ks.map((k) => `${k} · ${n} = ${fmt(n * k)}`).join("; ")}`,
  ), ...(level === 2 ? { hintRetry: `Rechne ${fmt(n)} + ${fmt(n)}. Zähle dann noch einmal ${fmt(n)} dazu.` } : {}) }, { tag: "Vielfaches", why: "Jedes Vielfache entsteht aus dem davor, indem die Grundzahl noch einmal dazukommt.", rule: "Das k-te Vielfache von n ist k · n.", next: "Rechne das Vielfache an dieser Stelle nach: Vorgänger + Grundzahl." }, multipleWorked(n, ks));
  if (level < 3) return { steps: [vielfacheStep] };
  return {
    steps: [vielfacheStep, kit(step(
      "Stimmt die Aussage? Jede Zahl ist ein Vielfaches von 1.",
      [text("Entscheide: ", selWith(TRUE_FALSE, 0, () => ({
        message: `Schreibe ${fmt(n)} als Produkt mit der 1.`,
        why: `Jede Zahl lässt sich als 1 · Zahl schreiben: 1 · ${fmt(n)} = ${fmt(n)}. Damit ist ${fmt(n)} ein Vielfaches von 1.`,
        tag: "Vielfaches von 1", next: "Schreibe die Zahl mit dem Faktor 1.", row: 0, short: `Jede Zahl ist 1 · Zahl, also ein Vielfaches von 1.`,
      })), ".")],
      `Schreibe ${fmt(n)} als Produkt mit der 1.`,
      `Jede Zahl n ist 1 · n, also ein Vielfaches von 1. Deshalb ist 1 ein Teiler jeder Zahl.`,
    ), { tag: "Vielfaches von 1", why: "Jede Zahl lässt sich als 1 · Zahl schreiben.", rule: "Jede Zahl n ist 1 · n, also ein Vielfaches von 1.", next: "Schreibe die Zahl als Produkt mit dem Faktor 1." }, [
      L("Als Produkt schreiben", `Schreibe ${fmt(n)} mit dem Faktor 1.`, [`1 · ${fmt(n)} = ${fmt(n)}`]),
      L("Einordnen", "Weil 1 · n die Zahl selbst ergibt, ist jede Zahl ein Vielfaches von 1.", ["Die Aussage stimmt."]),
    ])],
  };
}

// vielfache-pruefen ---------------------------------------------------------

function divisionText(m: number, d: number): string {
  const q = Math.floor(m / d);
  const r = m % d;
  return r === 0 ? `${fmt(m)} : ${d} = ${fmt(q)}` : `${fmt(m)} : ${d} = ${fmt(q)} Rest ${r}`;
}

const numberOf = (option: string, pool: readonly number[]) => pool.find((value) => fmt(value) === option) ?? Number(option.replace(/\D/g, ""));

function vielfachePruefen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = randInt(rng, 3, 9);
    const count = pick(rng, [2, 2, 3]);
    const yesCount = randInt(rng, count === 2 ? 0 : 1, count === 2 ? 2 : 2);
    const numbers: number[] = [];
    while (numbers.length < count) {
      const isYes = numbers.length < yesCount;
      let m = d * randInt(rng, isYes ? 3 : 2, isYes ? 10 : 9) + (isYes ? 0 : randInt(rng, 1, d - 1));
      if (numbers.includes(m)) m += d;
      numbers.push(m);
    }
    shuffle(rng, numbers).forEach((m, i) => { numbers[i] = m; });
    const divKit = { tag: "Division mit Rest", why: "Beim Dividieren mit Rest suchst du das größte Vielfache der Zahl, das noch hineinpasst. Der Rest ist der Unterschied zur Ausgangszahl.", rule: "Der Rest ist immer kleiner als die Zahl, durch die du teilst.", next: "Zähle die Vielfachen von " + d + " hoch, bis das nächste zu groß wäre. Was bleibt übrig?" };
    return {
      steps: [
        kit(step(
          "Dividiere mit Rest.",
          numbers.map((m, index) => {
            const q = Math.floor(m / d);
            const r = m % d;
            return text(`${m} : ${d} = `, num(q, { mistakes: [
              cd(q + 1, `${q + 1} · ${d} = ${(q + 1) * d} ist schon größer als ${m}.`, "Du suchst das größte Vielfache des Teilers, das noch in die Zahl hineinpasst. Ein Vielfaches, das größer als die Zahl ist, passt nicht mehr hinein.", "Multipliziere den Teiler mit deiner Zahl und prüfe, ob das Ergebnis höchstens so groß wie die Zahl ist.", { tag: "zu oft geteilt", row: index }),
              cd(q - 1, `Da passt noch einmal ${d} hinein.`, "Nach dem Abziehen deiner Vielfachen bleibt noch mindestens der Teiler selbst übrig. Dann passt er noch einmal in die Zahl.", "Zähle die Vielfachen des Teilers weiter, bis das nächste größer als die Zahl wäre.", { tag: "zu selten geteilt", row: index }),
            ] }), " Rest ", num(r, { mistakes: [cd(r + d, `Der Rest muss kleiner als ${d} sein.`, "Bleibt mindestens der Teiler selbst übrig, passt er noch einmal in die Zahl. Erst ein Rest, der kleiner als der Teiler ist, ist der Rest der Division.", "Prüfe, ob du den Teiler noch einmal von deinem Rest abziehen kannst.", { tag: "Rest zu groß", row: index })] }));
          }),
          `Teile ${fmt(numbers[0])} durch ${d}. Welches Vielfache von ${d} passt gerade noch hinein?`,
          numbers.map((m) => divisionText(m, d)).join("; "),
        ), divKit, numbers.map((m) => {
          const q = Math.floor(m / d);
          return L(`${m} : ${d}`, `Wie oft passt ${d} ganz in ${m}? Der Rest ist der Unterschied.`, [`${q} · ${d} = ${q * d}`, `${m} − ${q * d} = ${m % d}`, divisionText(m, d)]);
        })),
        kit(step(
          "Entscheide.",
          numbers.map((m, index) => text(`${m} ist `, selWith(["ein Vielfaches", "kein Vielfaches"], m % d === 0 ? 0 : 1, () => ({
            message: `Wie war der Rest bei ${m} : ${d}? Nur Rest 0 heißt: Vielfaches.`,
            why: `Ob ${m} ein Vielfaches von ${d} ist, sagt dir nur der Rest bei ${m} : ${d}.`,
            tag: "Rest nicht beachtet", next: `Schau in Schritt 1 auf den Rest bei ${m} : ${d}.`, row: index, short: `Entscheidend ist der Rest bei ${m} : ${d}.`,
          })), ` von ${d}.`)),
          `Rechne ${fmt(numbers[0])} : ${d} und ${fmt(numbers[1])} : ${d}. Achte nur auf den Rest.`,
          numbers.map((m) => (m % d === 0 ? `${m} = ${m / d} · ${d} ist ein Vielfaches von ${d}.` : `Bei ${m} : ${d} bleibt ein Rest, also ist ${m} kein Vielfaches.`)).join(" "),
        ), { tag: "Rest nicht beachtet", why: "Nur wenn die Division ohne Rest aufgeht, ist die Zahl ein Vielfaches.", rule: "m ist ein Vielfaches von d, wenn m : d ohne Rest aufgeht.", next: "Schau auf den Rest der Division aus Schritt 1." }, numbers.map((m) => L(`${m} : ${d}`, m % d === 0 ? `Rest 0: ${m} ist ${m / d} · ${d}, also ein Vielfaches von ${d}.` : `Rest ${m % d}: ${m} liegt zwischen zwei Vielfachen von ${d}, also kein Vielfaches.`, [divisionText(m, d)]))),
      ],
    };
  }
  if (level === 2) {
    const rows: { m: number; d: number; ok: boolean; reversed: boolean }[] = [];
    const trueCount = randInt(rng, 1, 3);
    const reversedAt = rng() < 0.35 ? randInt(rng, 0, 3) : -1;
    const order = shuffle(rng, [0, 1, 2, 3]);
    for (let i = 0; i < 4; i++) {
      const d = randInt(rng, 11, 25);
      const ok = order[i] < trueCount;
      if (i === reversedAt) {
        const m = d * randInt(rng, 3, 8);
        rows.push({ m: d, d: m, ok: false, reversed: true });
        continue;
      }
      let m = d * randInt(rng, 3, 12);
      if (!ok) m += pick(rng, [-2, -1, 1, 2, Math.floor(d / 2)]);
      if (m % d === 0 && !ok) m += 1;
      rows.push({ m, d, ok, reversed: false });
    }
    return {
      steps: [kit(step2(
        "Stimmt die Aussage?",
        [{ t: "table", rows: rows.map((r, index): Inline[][] => [[`${fmt(r.m)} ist ein Vielfaches von ${fmt(r.d)}.`], [selWith(TRUE_FALSE, r.m % r.d === 0 ? 0 : 1, () => r.reversed
          ? { message: `Vergleiche die beiden Zahlen: Kann ${fmt(r.m)} ein Vielfaches von ${fmt(r.d)} sein?`, why: `Ein Vielfaches von ${fmt(r.d)} (ohne 0) ist mindestens so groß wie ${fmt(r.d)}. Bei dieser Aussage steht die kleinere Zahl vorn.`, tag: "Zahlen vertauscht", next: `Vergleiche ${fmt(r.m)} und ${fmt(r.d)}. Wie oft passt ${fmt(r.d)} in ${fmt(r.m)}?`, row: index, short: "Das Vielfache ist nie kleiner als die Zahl." }
          : { message: `Rechne ${fmt(r.m)} : ${fmt(r.d)} und schau auf den Rest.`, why: `Ob ${fmt(r.m)} ein Vielfaches von ${fmt(r.d)} ist, entscheidet allein die Division: Geht sie ohne Rest auf?`, tag: "Rest nicht geprüft", next: `Teile ${fmt(r.m)} durch ${fmt(r.d)}. Nutze Vielfache von ${fmt(r.d)} zum Abschätzen.`, row: index, short: `Entscheidend ist der Rest bei ${fmt(r.m)} : ${fmt(r.d)}.` })]])
        }],
        `Teile ${fmt(rows[0].m)} durch ${fmt(rows[0].d)}. Bleibt ein Rest, stimmt die Aussage nicht.`,
        rows.map((r) => (r.reversed ? `${r.m} ist kleiner als ${r.d}, also kein Vielfaches` : divisionText(r.m, r.d) + (r.m % r.d === 0 ? " ✓" : " ✗"))).join("; "),
        `Rechne zuerst ${divisionText(rows[0].m, rows[0].d)}. Prüfe dann die nächste Aussage genauso.`,
      ), { tag: "Rest nicht geprüft", why: "Nur wenn die Division ohne Rest aufgeht, ist die Aussage richtig.", rule: "m ist ein Vielfaches von d, wenn m : d ohne Rest aufgeht.", next: "Teile die erste Zahl durch die zweite und schau auf den Rest." },
        rows.map((r) => (r.reversed
          ? L(`${fmt(r.m)} und ${fmt(r.d)}`, `${fmt(r.m)} ist kleiner als ${fmt(r.d)}: ${fmt(r.d)} passt kein einziges Mal hinein. Die Aussage stimmt nicht.`, [`${fmt(r.m)} : ${fmt(r.d)} = 0 Rest ${fmt(r.m)}`])
          : L(`${fmt(r.m)} : ${fmt(r.d)}`, r.m % r.d === 0 ? "Kein Rest: Die Aussage stimmt." : "Es bleibt ein Rest: Die Aussage stimmt nicht.", [divisionText(r.m, r.d)]))))],
    };
  }
  const d = randInt(rng, 12, 25);
  const ks = sample(rng, range(Math.ceil(100 / d), Math.floor(999 / d)), 6);
  const correctCount = randInt(rng, 2, 3);
  const correct = ks.slice(0, correctCount).map((k) => d * k);
  const wrong = ks.slice(correctCount).map((k) => d * k + pick(rng, [-2, -1, 1, 2, Math.floor(d / 2), 10])).filter((m) => m % d !== 0 && m >= 100);
  const all = [...correct, ...wrong].sort((a, b) => a - b);
  return {
    steps: [kit(step2(
      `Welche Zahlen sind Vielfache von ${d}? Wähle alle aus.`,
      [cardsFor(numberChoice(rng, correct, wrong), (option) => {
        const m = numberOf(option, all);
        return { message: `Rechne ${option} : ${d}. Bleibt ein Rest?`, why: `${divisionText(m, d)}. Bei einem Vielfachen von ${d} bleibt kein Rest.`, tag: "Rest übersehen", next: `Suche das Vielfache von ${d}, das ${option} am nächsten liegt, und vergleiche.`, short: `${divisionText(m, d)} – es bleibt ein Rest.` };
      })],
      `Teile ${fmt(all[0])} durch ${d} und schau auf den Rest. So prüfst du auch die anderen Zahlen.`,
      all.map((m) => divisionText(m, d)).join("; "),
      `Rechne zuerst ${divisionText(all[0], d)}. Prüfe dann die nächste Zahl genauso.`,
    ), { tag: "Rest übersehen", why: `Nur bei den Zahlen, deren Division durch ${d} ohne Rest aufgeht, handelt es sich um Vielfache.`, rule: `m ist ein Vielfaches von ${d}, wenn m : ${d} ohne Rest aufgeht.`, next: `Teile jede Zahl durch ${d} und achte auf den Rest.` },
      all.map((m) => L(`${fmt(m)} : ${d}`, m % d === 0 ? `Rest 0 – ${fmt(m)} ist ein Vielfaches von ${d}.` : `Es bleibt ein Rest – ${fmt(m)} ist kein Vielfaches von ${d}.`, [divisionText(m, d)])))],
  };
}

// vielfache-folge-erkennen --------------------------------------------------

function vielfacheFolge(level: Level, rng: Rng): Draft {
  const b = level === 1 ? randInt(rng, 3, 10) : level === 2 ? randInt(rng, 11, 19) : pick(rng, [...range(16, 30), ...range(11, 15)]);
  const k = level === 1 ? randInt(rng, 2, 12) : level === 2 ? randInt(rng, 2, 15) : randInt(rng, b > 15 ? 3 : 10, b > 15 ? 12 : 20);
  const shown = [b * k, b * (k + 1), b * (k + 2)];
  const intro = [text(`Das sind drei aufeinanderfolgende Vielfache einer Zahl: …, ${listText(shown)}, …`)];
  const gapRule = "Aufeinanderfolgende Vielfache einer Zahl unterscheiden sich immer genau um diese Zahl.";
  const baseMistakes = [
    cd(shown[0], "Das ist schon ein Vielfaches. Gesucht ist die Zahl, die vervielfacht wurde.", "In die Lücke gehört die Grundzahl, deren Vielfache oben stehen. Du hast eines der Vielfachen selbst eingetragen.", "Berechne, wie weit zwei benachbarte Zahlen auseinanderliegen. Dieser Abstand ist die gesuchte Grundzahl.", { tag: "Vielfaches statt Grundzahl", rule: gapRule, row: 0, short: "Gesucht ist der Abstand der Zahlen." }),
    cd(k, `Das ist die Nummer des Vielfachen: ${fmt(shown[0])} ist das ${k}. Vielfache. Gefragt ist die Zahl, die immer dazukommt – schau auf den Abstand der Zahlen.`, "Du hast die Nummer des Vielfachen genannt. Gefragt ist aber die Zahl, die immer wieder dazukommt.", "Berechne, wie weit zwei benachbarte Zahlen auseinanderliegen.", { tag: "Nummer statt Grundzahl", rule: gapRule, row: 0, short: "Gesucht ist der Abstand der Zahlen." }),
    ...divisors(b).filter((d) => d > 1 && d < b).map((d) => cd(d, `Die Zahlen sind auch Vielfache von ${d} – aber nicht aufeinanderfolgende. Schau auf den Abstand.`, `Alle drei Zahlen sind durch ${d} teilbar. Aufeinanderfolgende Vielfache von ${d} lägen aber nur ${d} auseinander; hier ist der Abstand größer.`, "Berechne den Abstand zweier benachbarter Zahlen und vergleiche ihn mit deiner Zahl.", { tag: "Teiler statt Grundzahl", rule: gapRule, row: 0, short: `Der Abstand ist größer als ${d}.` })),
  ];
  const baseGap = num(b, { mistakes: baseMistakes });
  const nextCount = level === 3 ? 3 : 2;
  const next = range(1, nextCount).map((i) => b * (k + 2 + i));
  const nextGaps = orderedGaps(next, ", ", (value, index) => [1, -1].map((delta) => cd(value + delta, `Rechne ${index === 0 ? "die letzte Zahl der Reihe" : "die Zahl davor"} plus die Grundzahl noch einmal nach.`, `Von einem Vielfachen zum nächsten kommt immer dieselbe Zahl dazu, nicht mehr und nicht weniger.`, `Addiere zur Zahl vor der Lücke genau die Grundzahl.`, { tag: "knapp daneben", rule: gapRule, row: (level === 3 ? 2 : 0) + index, short: `Immer genau ${b} dazu.` })));
  const hintBase = `Wie groß ist der Abstand zwischen ${fmt(shown[0])} und ${fmt(shown[1])}?`;
  const explainBase = `Der Abstand ist immer ${b}: ${fmt(shown[1])} − ${fmt(shown[0])} = ${b}. Es sind Vielfache von ${b}.`;
  const baseKit: Kit = { tag: "Grundzahl", why: "Die Grundzahl ist der Abstand zweier aufeinanderfolgender Vielfacher.", rule: gapRule, next: "Berechne den Abstand zweier benachbarter Zahlen.", row: 1 };
  const baseWorked = [
    L("Abstand bestimmen", "Berechne, wie weit zwei benachbarte Zahlen auseinanderliegen.", [`${fmt(shown[1])} − ${fmt(shown[0])} = ${b}`, `${fmt(shown[2])} − ${fmt(shown[1])} = ${b}`]),
    L("Grundzahl erkennen", "Der Abstand ist immer gleich. Er ist die Zahl, die vervielfacht wurde."),
  ];
  const nextWorked = next.map((value, i) => L(`${i + 1}. neue Zahl`, `Addiere die Grundzahl zur letzten Zahl.`, [`${fmt(i === 0 ? shown[2] : next[i - 1])} + ${b} = ${fmt(value)}`]));
  if (level < 3) {
    return {
      intro,
      steps: [
        kit(step("Welche Zahl wurde vervielfacht?", [text("Die Zahl ist ", baseGap, ".")], hintBase, explainBase), baseKit, baseWorked),
        kit(step(`Setze die Reihe fort.`, [text(`${listText(shown)}, `, ...nextGaps, ", …")], `Addiere immer ${b}.`, `${fmt(shown[2])} + ${b} = ${fmt(next[0])}, ${fmt(next[0])} + ${b} = ${fmt(next[1])}`), { tag: "knapp daneben", why: "Von einem Vielfachen zum nächsten kommt genau die Grundzahl dazu.", rule: gapRule, next: "Addiere zur letzten Zahl genau die Grundzahl aus Schritt 1." }, nextWorked),
      ],
    };
  }
  return {
    intro,
    steps: [
      kit(
        step("Welche Zahl wurde vervielfacht? Gib auch die nächsten drei Vielfachen an.", [text("Die Zahl ist ", baseGap, "."), text(`${listText(shown)}, `, ...nextGaps, ", …")], hintBase, explainBase + ` Weiter: ${listText(next)}`),
        { ...baseKit, row: 0 }, [...baseWorked, ...nextWorked],
      ),
      kit(step(
        `Das wievielte Vielfache von ${b} ist ${fmt(shown[0])}?`,
        [text(`${fmt(shown[0])} ist das `, num(k, { mistakes: [k + 1, k - 1].map((v) => cd(v, `${v} · ${b} = ${fmt(v * b)}. Rechne ${fmt(shown[0])} : ${b}.`, "Die Nummer des Vielfachen gibt an, wie oft die Grundzahl in dem Vielfachen steckt. Dein Produkt aus Nummer und Grundzahl ergibt eine andere Zahl.", "Teile das Vielfache durch die Grundzahl und vergleiche mit deiner Zahl.", { tag: "Nummer verschätzt", short: "Nummer = Zahl : Grundzahl." })) }), `. Vielfache von ${b}.`)],
        `Rechne ${fmt(shown[0])} : ${b}.`,
        `${fmt(shown[0])} = ${k} · ${b}, also das ${k}. Vielfache.`,
      ), { tag: "Nummer", why: "Die Nummer eines Vielfachen erhältst du durch Teilen: Zahl : Grundzahl.", rule: "Das k-te Vielfache von n ist k · n, also ist k = Vielfaches : n.", next: `Teile ${fmt(shown[0])} durch ${b}.` }, [
        L("Teilen", `Wie oft passt ${b} in ${fmt(shown[0])}? Das ist die Nummer des Vielfachen.`, [`${fmt(shown[0])} : ${b} = ${k}`]),
        L("Probe", `Multipliziere die Nummer mit ${b}.`, [`${k} · ${b} = ${fmt(shown[0])}`]),
      ]),
    ],
  };
}

// vielfache-gemeinsame ------------------------------------------------------

const COPRIME_PAIRS = range(2, 9).flatMap((a) => range(a + 1, 10).filter((b) => gcd(a, b) === 1 && a * b <= 72).map((b) => [a, b] as [number, number]));
const TRIPLES: [number, number, number][] = [
  [2, 3, 4], [2, 4, 6], [3, 4, 6], [2, 3, 5], [2, 5, 6], [3, 5, 6], [2, 3, 9], [3, 6, 9], [2, 6, 9], [4, 6, 8], [2, 3, 8], [3, 4, 8],
  [2, 4, 5], [4, 5, 10], [4, 6, 9], [4, 6, 12], [3, 4, 9], [2, 7, 14], [3, 5, 15], [5, 6, 10], [6, 8, 12], [6, 9, 12], [4, 5, 6], [3, 4, 5],
  [2, 5, 10], [3, 6, 8], [2, 9, 12], [4, 10, 15], [6, 10, 15],
];

/** Rätsel-Lücke: Karten je anderer Zahl, die einen Hinweis verletzt (nennt den Hinweis, nie die Lösung). */
function riddleGap(target: number, others: number[], clues: Clue[]) {
  const mistakes = others.filter((o) => o !== target).slice(0, 10).map((o) => {
    const failing = clues.find((c) => !c.test(o));
    const label = failing ? `„${failing.text}“` : "einer der Hinweise";
    return cd(o, `Prüfe noch einmal alle Hinweise. Bei dieser Zahl stimmt ${label} nicht.`,
      `Die Zahl passt zu einem Teil der Hinweise, aber nicht zu allen. Die Lösung muss jeden Hinweis erfüllen.`,
      "Gehe die Hinweise der Reihe nach durch und streiche jede Zahl, die einen davon verletzt.",
      { tag: "Hinweis verletzt", rule: "Die gesuchte Zahl passt zu allen Hinweisen gleichzeitig.", short: failing ? `Hier passt ${label} nicht.` : "Nicht alle Hinweise passen.", row: 1 });
  });
  return num(target, { mistakes });
}
const riddleKit: Kit = { tag: "Hinweis verletzt", why: "Die Zahl passt zu einem Teil der Hinweise, aber nicht zu allen.", rule: "Die gesuchte Zahl passt zu allen Hinweisen gleichzeitig.", next: "Gehe die Hinweise der Reihe nach durch.", row: 1 };

const zeroCard = (): Mistake => cd(0, "Stimmt: 0 ist auch ein gemeinsames Vielfaches. Hier sollst du aber die positiven angeben – beginne mit dem kleinsten.", "0 ist ein Vielfaches jeder Zahl (0 · n = 0). In dieser Aufgabe beginnt die Aufzählung aber bei dem kleinsten positiven gemeinsamen Vielfachen.", "Schreibe die Vielfachen beider Zahlen ab dem 1. Vielfachen auf und suche die erste gemeinsame Zahl.", { remark: true, tag: "0 mitgezählt", rule: "Die gemeinsamen Vielfachen zweier Zahlen sind alle Zahlen, die in beiden Vielfachenreihen stehen.", short: "Die Aufzählung beginnt bei der kleinsten positiven Zahl." });

function vielfacheGemeinsame(level: Level, rng: Rng): Draft {
  const commonRule = "Ein gemeinsames Vielfaches steht in beiden Vielfachenreihen, es ist also durch beide Zahlen teilbar.";
  if (level === 1) {
    const a = randInt(rng, 2, 8);
    const b = a * pick(rng, range(2, 4).filter((k) => a * k <= 30));
    const shownCount = pick(rng, [8, 10, 12].filter((c) => c * a <= 100 && c * a >= 2 * b));
    const list = range(1, shownCount).map((i) => i * a);
    const common = list.filter((m) => m % b === 0);
    const count = pick(rng, [3, 4]);
    const firsts = range(1, count).map((i) => i * b);
    return {
      steps: [
        kit(step2(
          `Hier stehen die ersten ${shownCount} Vielfachen von ${a}. Welche davon sind auch Vielfache von ${b}?`,
          [cardsFor(numberChoice(rng, common, list), (option) => {
            const x = numberOf(option, list);
            return { message: `Teile ${option} durch ${b}. Bleibt ein Rest?`, why: `${divisionText(x, b)}. ${option} steht in der Reihe von ${a}, aber nicht in der Reihe von ${b}.`, tag: "nur Vielfaches von " + a, next: `Vergleiche ${option} mit den Vielfachen von ${b}: ${b}, ${2 * b}, ${3 * b}, …`, short: `${divisionText(x, b)}.` };
          })],
          `Teile jede Zahl durch ${b}. Geht es ohne Rest auf?`,
          `Vielfache von ${a} und ${b}: ${listText(common)}`,
          `Teile zuerst ${divisionText(list[0], b)}. Prüfe dann die nächste Zahl der Liste genauso.`,
        ), { tag: "Rest übersehen", why: `Die Zahl muss zusätzlich durch ${b} teilbar sein, also ohne Rest in ${b} aufgehen.`, rule: commonRule, next: `Teile jede Zahl der Liste durch ${b} und achte auf den Rest.`, row: 0 },
        [L(`Durch ${b} teilen`, `Teile jede Zahl der Liste durch ${b}.`, list.map((x) => divisionText(x, b))), L("Auswählen", `Nur wenn kein Rest bleibt, ist die Zahl auch ein Vielfaches von ${b}.`, [`ohne Rest: ${listText(common)}`])]),
        kit(step(
          `Gib die ersten ${WORDS[count]} gemeinsamen Vielfachen von ${a} und ${b} an.`,
          [text(...orderedGaps(firsts, ", ", (_, i) => [zeroCard(), ...(i === 0 ? [cd(a, `Prüfe die Zahl durch beide Ausgangszahlen. Sie muss in beiden Reihen vorkommen.`, "Deine Zahl steht in der Reihe der ersten Zahl, aber nicht in der Reihe der zweiten. Ein gemeinsames Vielfaches muss in beiden stehen.", "Suche in der Liste aus Schritt 1 die Zahlen, die auch Vielfache der zweiten Zahl sind.", { tag: "nur eine Reihe geprüft", rule: commonRule, short: `${a} steht nicht in der Reihe von ${b}.` })] : [])]), ", …")],
          `Schreibe die Reihe von ${b} auf. Prüfe jede Zahl mit ${a} : Wie oft passt ${a} hinein?`,
          `Jedes Vielfache von ${b} ist auch ein Vielfaches von ${a}: ${listText(firsts)}, …`,
        ), { tag: "gemeinsame Reihe", why: "Gefragt sind Zahlen, die in beiden Vielfachenreihen vorkommen.", rule: commonRule, next: "Schreibe beide Reihen untereinander und markiere die Zahlen, die in beiden stehen." },
        [L("Reihe von " + b, `Schreibe die Vielfachen von ${b} auf.`, [listText(firsts) + ", …"]), L("In der Reihe von " + a + "?", `Jedes Vielfache von ${b} ist auch ein Vielfaches von ${a}, denn ${b} = ${b / a} · ${a}.`, firsts.map((m) => `${fmt(m)} : ${a} = ${fmt(m / a)}`))]),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = pick(rng, COPRIME_PAIRS);
    const m = a * b;
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    if (rng() < 0.5) {
      const firsts = [m, 2 * m, 3 * m];
      return {
        steps: [kit(step(
          `Gib die ersten drei gemeinsamen Vielfachen von ${a} und ${b} an.`,
          [text(...orderedGaps(firsts, ", ", (_, i) => [zeroCard(), ...(i === 0 ? [cd(a + b, "Du hast addiert. Gesucht ist eine Zahl, die in beiden Einmaleinsreihen vorkommt.", `Die Summe ${a} + ${b} steht meistens in keiner der beiden Reihen. Ein gemeinsames Vielfaches muss durch beide Zahlen ohne Rest teilbar sein.`, `Schreibe die Vielfachen von ${big} auf und prüfe, welches auch durch ${small} teilbar ist.`, { tag: "addiert", rule: commonRule, short: "Gemeinsame Vielfache entstehen nicht durch Addieren." })] : [])]), ", …")],
          `Schreibe die Vielfachen von ${big} auf und prüfe, welche auch durch ${small} teilbar sind.`,
          `Vielfache von ${big}: ${listText(range(1, small + 1).map((i) => i * big))}, … Das erste gemeinsame ist ${m}, dann ${2 * m} und ${3 * m}.`,
        ), { tag: "gemeinsame Reihe", why: "Ein gemeinsames Vielfaches muss in beiden Vielfachenreihen stehen. Bei diesen Zahlen dauert es etwas, bis die Reihen sich treffen.", rule: commonRule, next: `Gehe die Vielfachen von ${big} der Reihe nach durch und teste jedes mit ${small}.` },
        [L(`Reihe von ${big}`, `Schreibe die Vielfachen von ${big} auf und prüfe jedes auf Teilbarkeit durch ${small}.`, [listText(range(1, small).map((i) => i * big)) + ` – kein Vielfaches von ${small}`]),
          L("Erstes gemeinsames Vielfaches", `Erst bei ${small} · ${big} ist die Zahl auch durch ${small} teilbar.`, [`${small} · ${big} = ${m}`]),
          L("Weitere", `Die weiteren gemeinsamen Vielfachen sind die Vielfachen von ${m}.`, [`2 · ${m} = ${2 * m}`, `3 · ${m} = ${3 * m}`])])],
      };
    }
    const correct = range(1, Math.floor(120 / m)).map((i) => i * m).slice(0, 3);
    const onlyOne = [...range(2, 14).map((i) => i * a), ...range(2, 14).map((i) => i * b)].filter((x) => x % m !== 0 && x <= 120 && x > 3);
    const wrong = sample(rng, [...new Set(onlyOne)], 8 - correct.length);
    const pool = [...correct, ...wrong];
    const probe = wrong.find((x) => x % a === 0) ?? wrong[0];
    const firstDiv = probe % a === 0 ? a : b;
    const secondDiv = firstDiv === a ? b : a;
    return {
      steps: [kit(step2(
        `Welche Zahlen sind gemeinsame Vielfache von ${a} und ${b}? Wähle alle aus.`,
        [cardsFor(numberChoice(rng, correct, wrong), (option) => {
          const x = numberOf(option, pool);
          const other = x % a === 0 ? b : a;
          const own = x % a === 0 ? a : b;
          return { message: `Ist ${option} durch beide Zahlen ohne Rest teilbar?`, why: `${option} ist ein Vielfaches von ${own}, aber ${divisionText(x, other)} – also kein Vielfaches von ${other}.`, tag: "nur eine Reihe geprüft", next: `Teile ${option} durch ${a} und durch ${b}.`, short: `${divisionText(x, other)}.` };
        })],
        `Eine passende Zahl muss durch ${a} und durch ${b} teilbar sein.`,
        `Gemeinsame Vielfache von ${a} und ${b}: ${listText(range(1, 4).map((i) => i * m))}, …`,
        `Teile zuerst ${divisionText(probe, firstDiv)}. Prüfe dann, ob ${fmt(probe)} auch durch ${secondDiv} teilbar ist.`,
      ), { tag: "gemeinsame Reihe", why: "Die Zahl muss durch beide Zahlen teilbar sein, nicht nur durch eine.", rule: commonRule, next: `Teile jede Zahl durch ${a} und durch ${b}.`, row: 0 },
      [L("Beide Divisionen", `Teile jede Zahl durch ${a} und durch ${b} und achte auf den Rest.`, pool.sort((x, y) => x - y).map((x) => `${fmt(x)}: ${x % a === 0 ? "durch " + a + " ja" : "durch " + a + " nein"}, ${x % b === 0 ? "durch " + b + " ja" : "durch " + b + " nein"}`)),
        L("Auswählen", "Nur wenn beide Divisionen aufgehen, ist die Zahl ein gemeinsames Vielfaches.", [`gemeinsam: ${listText(correct)}`])])],
    };
  }
  // Stufe 3: drei Zahlen oder Rätsel
  if (rng() < 0.55) {
    const triple = shuffle(rng, pick(rng, TRIPLES));
    const m = lcmAll(triple);
    const firsts = [m, 2 * m, 3 * m];
    const prod = product(triple);
    const biggest = Math.max(...triple);
    return {
      steps: [kit(step(
        `Gib die ersten drei gemeinsamen Vielfachen von ${and(triple.map(String))} an.`,
        [text(...orderedGaps(firsts, ", ", (_, i) => [zeroCard(), ...(i === 0 && prod !== m ? [cd(prod, `${prod} ist ein gemeinsames Vielfaches – aber es gibt ein kleineres.`, `Das Produkt aller drei Zahlen ist immer ein gemeinsames Vielfaches, aber nicht unbedingt das kleinste: Manche Faktoren stecken schon in einer der anderen Zahlen.`, "Suche mit den Vielfachen der größten Zahl, wann die anderen beiden Zahlen ebenfalls aufgehen.", { tag: "nicht das kleinste", rule: commonRule, short: "Es gibt ein kleineres gemeinsames Vielfaches." })] : [])]), ", …")],
        `Schreibe die Vielfachen von ${biggest} auf. Prüfe, wann die anderen beiden auch ohne Rest teilen.`,
        `Vielfache von ${biggest}: ${listText(range(1, m / biggest).map((i) => i * biggest))} – ${m} ist die erste Zahl, die durch alle teilbar ist. Dann ${2 * m}, ${3 * m}.`,
      ), { tag: "gemeinsame Reihe", why: "Die Zahl muss durch alle drei Zahlen ohne Rest teilbar sein.", rule: commonRule, next: `Gehe die Vielfachen von ${biggest} durch und teste jedes mit den anderen beiden Zahlen.` },
      [L(`Reihe von ${biggest}`, `Schreibe die Vielfachen der größten Zahl auf und teste sie mit den anderen beiden.`, [listText(range(1, m / biggest).map((i) => i * biggest)) + ", …"]),
        L("Erstes gemeinsames Vielfaches", `${fmt(m)} ist die erste Zahl der Reihe, die durch alle drei Zahlen teilbar ist.`, triple.map((t) => `${fmt(m)} : ${t} = ${fmt(m / t)}`)),
        L("Weitere", `Die weiteren gemeinsamen Vielfachen sind Vielfache von ${fmt(m)}.`, [`2 · ${fmt(m)} = ${fmt(2 * m)}`, `3 · ${fmt(m)} = ${fmt(3 * m)}`])])],
    };
  }
  for (let attempt = 0; attempt < 80; attempt++) {
    const [a, b] = shuffle(rng, pick(rng, [[2, 3], [3, 4], [4, 6], [6, 9], [3, 5], [4, 5], [2, 7], [6, 8], [4, 10], [6, 10], [3, 8], [2, 9], [5, 6], [9, 12]] as [number, number][]));
    const m = lcm(a, b);
    const target = m * randInt(rng, 1, Math.max(1, Math.floor(99 / m)));
    const fixed: Clue = { text: `Ich bin ein Vielfaches von ${a} und von ${b}.`, test: (n) => n % a === 0 && n % b === 0 };
    const pool = [lessThan(target + randInt(rng, 1, m)), greaterThan(Math.max(1, target - randInt(rng, 1, m))), evenClue, oddClue, twoDigitClue, digitSumClue(digitSum(target)), lastDigitClue(target % 10)];
    // 0 ist ein Vielfaches jeder Zahl (0 ∈ ℕ): das Rätsel muss auch ohne die 0 eindeutig bleiben
    // Obergrenze steht im Text, damit die Lösung in ℕ eindeutig ist (0 ∈ ℕ ist mit eingeschlossen)
    const bound = lessThan(100);
    const clues = buildRiddle(rng, target, 0, 99, [fixed, bound], pool, 4);
    if (!clues || clues.length < 3) continue;
    const others = range(0, 99).filter((n) => n % m === 0);
    return {
      intro: [text("Wer bin ich?"), ...clues.map((c) => text(c.text))],
      steps: [kit(step(
        "Finde die gesuchte Zahl.",
        [text("Ich bin die Zahl ", riddleGap(target, others, clues), ".")],
        `Schreibe die gemeinsamen Vielfachen von ${a} und ${b} auf. Welche passt zu den anderen Hinweisen?`,
        `Gemeinsame Vielfache unter 100: ${listText(others.filter((x) => x > 0))} – nur ${target} passt zu allen Hinweisen.`,
      ), riddleKit, [L("Gemeinsame Vielfache", `Schreibe die Zahlen auf, die durch ${a} und durch ${b} teilbar sind.`, [listText(others.filter((x) => x > 0))]), L("Hinweise prüfen", "Prüfe die übrigen Hinweise der Reihe nach an diesen Zahlen. Es bleibt genau eine übrig.", [`${target} passt zu allen Hinweisen.`])])],
    };
  }
  return vielfacheGemeinsame(2, rng);
}

// teiler-zeichen ------------------------------------------------------------

/** Fehlerkarten für „m : d = q Rest r“ (zu oft, zu selten, Rest zu groß). */
function restMistakes(m: number, d: number, row: number): { quotient: Mistake[]; rest: Mistake[] } {
  const q = Math.floor(m / d);
  const r = m % d;
  return {
    quotient: [
      cd(q + 1, `${q + 1} · ${d} = ${fmt((q + 1) * d)} ist schon größer als ${fmt(m)}.`, "Du suchst das größte Vielfache des Teilers, das noch in die Zahl hineinpasst. Ein Vielfaches, das größer als die Zahl ist, passt nicht mehr hinein.", "Multipliziere den Teiler mit deiner Zahl und prüfe, ob das Ergebnis höchstens so groß wie die Zahl ist.", { tag: "zu oft geteilt", row }),
      ...(q > 0 ? [cd(q - 1, `Da passt noch einmal ${d} hinein.`, "Nach dem Abziehen deiner Vielfachen bleibt noch mindestens der Teiler selbst übrig. Dann passt er noch einmal in die Zahl.", "Zähle die Vielfachen des Teilers weiter, bis das nächste größer als die Zahl wäre.", { tag: "zu selten geteilt", row })] : []),
    ],
    rest: [cd(r + d, `Der Rest muss kleiner als ${d} sein.`, "Bleibt mindestens der Teiler selbst übrig, passt er noch einmal in die Zahl. Erst ein Rest, der kleiner als der Teiler ist, ist der Rest der Division.", "Prüfe, ob du den Teiler noch einmal von deinem Rest abziehen kannst.", { tag: "Rest zu groß", row })],
  };
}

function teilerZeichen(level: Level, rng: Rng): Draft {
  const pairs: { d: number; n: number }[] = [];
  const count = level === 1 ? 3 : 4;
  const yesCount = randInt(rng, 1, count - 1);
  const yesAt = new Set(sample(rng, range(0, count - 1), yesCount));
  const reversedAt = level >= 2 && rng() < 0.4 ? pick(rng, range(0, count - 1).filter((i) => !yesAt.has(i))) : -1;
  for (let i = 0; i < count; i++) {
    const d = level === 3 ? randInt(rng, 11, 25) : level === 2 ? randInt(rng, 3, 12) : randInt(rng, 2, 9);
    const lo = level === 3 ? Math.ceil(100 / d) : level === 2 ? Math.ceil(20 / d) : 2;
    const hi = level === 3 ? Math.floor(999 / d) : level === 2 ? Math.floor(99 / d) : 10;
    let n = d * randInt(rng, lo, hi);
    if (i === reversedAt) {
      pairs.push({ d: n, n: d });
      continue;
    }
    if (!yesAt.has(i)) {
      n += pick(rng, level === 3 ? [-2, -1, 1, 2, 10, -10] : [-1, 1, 2]);
      if (n % d === 0) n += 1;
      if (level === 1 && n > 90) n -= 2;
    }
    pairs.push({ d, n });
  }
  const why = (p: { d: number; n: number }) => (p.d > p.n ? `${fmt(p.d)} ∤ ${fmt(p.n)}, denn ${fmt(p.d)} ist größer als ${fmt(p.n)}` : `${fmt(p.d)} ${p.n % p.d === 0 ? "|" : "∤"} ${fmt(p.n)}, denn ${divisionText(p.n, p.d)}`);
  const signKit: Kit = { tag: "Zeichen verwechselt", why: "Das Zeichen | sagt, dass die zweite Zahl ohne Rest durch die erste teilbar ist. Das Zeichen ∤ sagt, dass ein Rest bleibt.", rule: "a | b gilt genau dann, wenn b : a ohne Rest aufgeht.", next: "Teile die hintere Zahl durch die vordere und schau auf den Rest." };
  const signWorked = pairs.map((p) => (p.d > p.n
    ? L(`${fmt(p.d)} ? ${fmt(p.n)}`, `${fmt(p.d)} ist größer als ${fmt(p.n)}, passt also kein einziges Mal hinein: Es bleibt ein Rest.`, [`${fmt(p.n)} : ${fmt(p.d)} = 0 Rest ${fmt(p.n)}`, `${fmt(p.d)} ∤ ${fmt(p.n)}`])
    : L(`${fmt(p.d)} ? ${fmt(p.n)}`, p.n % p.d === 0 ? "Die Division geht ohne Rest auf, also teilt die vordere Zahl die hintere." : "Bei der Division bleibt ein Rest, also teilt die vordere Zahl die hintere nicht.", [divisionText(p.n, p.d), `${fmt(p.d)} ${p.n % p.d === 0 ? "|" : "∤"} ${fmt(p.n)}`])));
  const signRetry = `Rechne zuerst ${divisionText(pairs[0].n, pairs[0].d)}. Vergleiche dann den Rest mit 0.`;
  const signStep = (hint: string) => kit(step2(
    "Setze | (teilt) oder ∤ (teilt nicht) ein.",
    pairs.map((p, index) => text(`${fmt(p.d)} `, selWith(["|", "∤"], p.n % p.d === 0 ? 0 : 1, () => (p.d > p.n
      ? { message: `Vergleiche die beiden Zahlen: Wie oft passt ${fmt(p.d)} in ${fmt(p.n)}?`, why: `${fmt(p.d)} ist größer als ${fmt(p.n)}. Eine größere Zahl kann eine kleinere (positive) Zahl nicht ohne Rest teilen.`, tag: "Zahlen vertauscht", next: `Schau, welche der beiden Zahlen größer ist, bevor du teilst.`, row: index, short: "Die vordere Zahl ist größer als die hintere." }
      : { message: `Wie war der Rest bei ${fmt(p.n)} : ${fmt(p.d)}? Nur bei Rest 0 gilt „|“.`, why: `Ob ${fmt(p.d)} die Zahl ${fmt(p.n)} teilt, sagt dir nur der Rest bei ${fmt(p.n)} : ${fmt(p.d)}.`, tag: "Rest nicht beachtet", next: `Teile ${fmt(p.n)} durch ${fmt(p.d)} und schau auf den Rest.`, row: index, short: `Entscheidend ist der Rest bei ${fmt(p.n)} : ${fmt(p.d)}.` })), ` ${fmt(p.n)}`)),
    hint,
    pairs.map(why).join("; "),
    signRetry,
  ), signKit, signWorked);
  if (level > 1) {
    const steps = [signStep(`Teile ${fmt(pairs[0].n)} durch ${fmt(pairs[0].d)}. Geht das ohne Rest auf?`)];
    const hit = pairs.find((p) => p.n % p.d === 0 && p.d < p.n);
    if (level === 3 && hit) {
      const { d, n } = hit;
      const right = `${fmt(n)} ist ein Vielfaches von ${fmt(d)}.`;
      const options = shuffle(rng, [right, `${fmt(d)} ist ein Vielfaches von ${fmt(n)}.`, `${fmt(n)} ist ein Teiler von ${fmt(d)}.`]);
      const optionCard = (option: string): Omit<SelMistake, "option"> => (option.includes("ist ein Teiler")
        ? { message: `Was bedeutet ${fmt(d)} | ${fmt(n)} für die beiden Zahlen?`, why: `${fmt(d)} teilt ${fmt(n)}: Der Teiler steht vorn, das Vielfache hinten.`, tag: "Teiler und Vielfaches vertauscht", rule: "a | b heißt: b ist ein Vielfaches von a und a ist ein Teiler von b.", next: `Setze ${fmt(n)} = ? · ${fmt(d)} und lies ab, welche Zahl vervielfacht wird.`, row: 0, short: `${fmt(n)} ist das Vielfache, ${fmt(d)} der Teiler.` }
        : { message: `Welche Zahl wird bei ${fmt(d)} | ${fmt(n)} vervielfacht?`, why: `Aus ${fmt(d)} | ${fmt(n)} folgt ${fmt(n)} = ${fmt(n / d)} · ${fmt(d)}. Das Vielfache ist also ${fmt(n)}, nicht ${fmt(d)}.`, tag: "Teiler und Vielfaches vertauscht", rule: "a | b heißt: b ist ein Vielfaches von a und a ist ein Teiler von b.", next: `Setze ${fmt(n)} = ? · ${fmt(d)} und lies ab, welche Zahl vervielfacht wird.`, row: 0, short: `${fmt(n)} ist das Vielfache, ${fmt(d)} der Teiler.` });
      steps.push(kit(step2(
        `Aus ${fmt(d)} | ${fmt(n)} folgt eine Aussage. Welche passt?`,
        [text("Welche Aussage passt? ", selWith(options, options.indexOf(right), (wrong) => optionCard(options[wrong])), ".")],
        `Was bedeutet ${fmt(d)} | ${fmt(n)}? Schreibe ${fmt(n)} als Produkt aus einer Zahl und ${fmt(d)}.`,
        `${fmt(d)} | ${fmt(n)} heißt: ${fmt(n)} = ${fmt(n / d)} · ${fmt(d)}. Also ist ${fmt(n)} ein Vielfaches von ${fmt(d)} und ${fmt(d)} ein Teiler von ${fmt(n)}.`,
        `Setze ${fmt(n)} = ${fmt(n / d)} · ${fmt(d)}. Welche Zahl wird dabei vervielfacht?`,
      ), { tag: "Teiler und Vielfaches", why: "Aus a | b folgt b = k · a: b ist ein Vielfaches von a, a ist ein Teiler von b.", rule: "a | b heißt: b ist ein Vielfaches von a und a ist ein Teiler von b.", next: "Setze die Zahlen in b = k · a ein und lies ab, welche Zahl vervielfacht wird." }, [
        L("Gleichung aufstellen", `${fmt(d)} | ${fmt(n)} heißt: ${fmt(n)} : ${fmt(d)} geht ohne Rest auf.`, [`${fmt(n)} = ${fmt(n / d)} · ${fmt(d)}`]),
        L("Begriffe zuordnen", `In ${fmt(n)} = ${fmt(n / d)} · ${fmt(d)} ist das Vielfache ${fmt(n)} und der Teiler ${fmt(d)}.`, [`${fmt(n)} ist ein Vielfaches von ${fmt(d)}.`, `${fmt(d)} ist ein Teiler von ${fmt(n)}.`]),
      ]));
    }
    return { steps };
  }
  return {
    steps: [
      kit(step(
        "Dividiere mit Rest.",
        pairs.map((p, index) => {
          const q = Math.floor(p.n / p.d);
          const r = p.n % p.d;
          const cards = restMistakes(p.n, p.d, index);
          return text(`${p.n} : ${p.d} = `, num(q, { mistakes: cards.quotient }), " Rest ", num(r, { mistakes: cards.rest }));
        }),
        `Wie oft passt ${pairs[0].d} in ${pairs[0].n}? Was bleibt übrig?`,
        pairs.map((p) => divisionText(p.n, p.d)).join("; "),
      ), { tag: "Division mit Rest", why: "Beim Dividieren mit Rest suchst du das größte Vielfache des Teilers, das noch in die Zahl passt. Der Rest ist der Unterschied.", rule: "Der Rest ist immer kleiner als die Zahl, durch die du teilst.", next: "Zähle die Vielfachen der zweiten Zahl hoch, bis das nächste zu groß wäre." },
      pairs.map((p) => { const q = Math.floor(p.n / p.d); return L(`${p.n} : ${p.d}`, `Wie oft passt ${p.d} ganz in ${p.n}? Der Rest ist der Unterschied.`, [`${q} · ${p.d} = ${fmt(q * p.d)}`, `${fmt(p.n)} − ${fmt(q * p.d)} = ${p.n % p.d}`, divisionText(p.n, p.d)]); })),
      signStep(`Bleibt bei ${fmt(pairs[0].n)} : ${fmt(pairs[0].d)} ein Rest?`),
    ],
  };
}

// teiler-alle-bestimmen -----------------------------------------------------

const GROUP_CONTEXTS: { ctx: string; min: number; max: number; even?: boolean; intro: (n: number) => string; rule: string; ask: string; unit: string }[] = [
  { ctx: "klasse", min: 18, max: 32, intro: (n) => `Die 5b hat ${n} Kinder. Für ein Projekt bilden sie gleich große Gruppen.`, rule: "Es gibt mindestens 2 Gruppen mit je mindestens 2 Kindern.", ask: "Wie viele Kinder können in einer Gruppe sein? Wähle alle Möglichkeiten aus.", unit: "Kinder pro Gruppe" },
  { ctx: "kekse", min: 20, max: 48, intro: (n) => `Leon hat ${n} Kekse. Er verteilt alle gerecht an seine Freunde.`, rule: "Es sind mindestens 2 Freunde, und jeder bekommt mindestens 2 Kekse.", ask: "An wie viele Freunde kann Leon die Kekse verteilen? Wähle alle Möglichkeiten aus.", unit: "Freunde" },
  { ctx: "stuehle", min: 24, max: 60, intro: (n) => `Für das Schulkonzert werden ${n} Stühle in gleich langen Reihen aufgestellt.`, rule: "Es gibt mindestens 2 Reihen mit je mindestens 2 Stühlen.", ask: "Wie viele Stühle können in einer Reihe stehen? Wähle alle Möglichkeiten aus.", unit: "Stühle pro Reihe" },
  { ctx: "memory", min: 16, max: 48, even: true, intro: (n) => `Ein Memory-Spiel hat ${n} Karten. Sie werden verdeckt in einem Rechteck ausgelegt.`, rule: "Das Rechteck hat mindestens 2 Reihen mit je mindestens 2 Karten.", ask: "Wie viele Karten können in einer Reihe liegen? Wähle alle Möglichkeiten aus.", unit: "Karten pro Reihe" },
  { ctx: "garten", min: 20, max: 48, intro: (n) => `Im Schulgarten werden ${n} Salatpflanzen in gleich langen Reihen gepflanzt.`, rule: "Es gibt mindestens 2 Reihen mit je mindestens 2 Pflanzen.", ask: "Wie viele Pflanzen können in einer Reihe stehen? Wähle alle Möglichkeiten aus.", unit: "Pflanzen pro Reihe" },
  { ctx: "sportfest", min: 24, max: 48, intro: (n) => `Beim Sportfest werden ${n} Kinder auf gleich große Mannschaften verteilt.`, rule: "Es gibt mindestens 2 Mannschaften mit je mindestens 2 Kindern.", ask: "Wie viele Kinder können in einer Mannschaft sein? Wähle alle Möglichkeiten aus.", unit: "Kinder pro Mannschaft" },
  { ctx: "muffins", min: 18, max: 40, intro: (n) => `Emma hat ${n} Muffins gebacken. Sie packt alle in Schachteln mit gleich vielen Muffins.`, rule: "Es gibt mindestens 2 Schachteln mit je mindestens 2 Muffins.", ask: "Wie viele Muffins können in einer Schachtel sein? Wähle alle Möglichkeiten aus.", unit: "Muffins pro Schachtel" },
  { ctx: "fotos", min: 24, max: 48, intro: (n) => `Für die Schülerzeitung werden ${n} Fotos als Rechteck auf eine Pinnwand gehängt.`, rule: "Es gibt mindestens 2 Reihen mit je mindestens 2 Fotos.", ask: "Wie viele Fotos können in einer Reihe hängen? Wähle alle Möglichkeiten aus.", unit: "Fotos pro Reihe" },
];

const MANY_DIVISORS = [60, 72, 80, 84, 90, 96, 100, 108, 112, 126, 150];

function pairText(n: number): string {
  return divisors(n).filter((d) => d * d <= n).map((d) => `${d} · ${fmt(n / d)}`).join(", ");
}

const digitsOf = (option: string) => Number(option.replace(/\D/g, ""));

/** Karte für eine Zahl, die kein Teiler von n ist. */
const notDivisorCard = (n: number) => (option: string): Omit<SelMistake, "option"> => ({
  message: `Prüfe, ob ${option} ohne Rest in ${fmt(n)} passt.`,
  why: `${divisionText(n, digitsOf(option))}. Ein Teiler geht ohne Rest auf; hier bleibt ein Rest.`,
  tag: "Rest übersehen", next: `Rechne ${fmt(n)} : ${option} und schau auf den Rest.`, short: `${divisionText(n, digitsOf(option))}.`, row: 0,
});

const teilerRule = "Ein Teiler von n ist eine Zahl, durch die n ohne Rest teilbar ist. Teiler treten paarweise auf: a · b = n.";
const teilerKit = (n: number): Kit => ({ tag: "Teiler prüfen", why: `Ein Teiler von ${fmt(n)} muss ohne Rest in ${fmt(n)} aufgehen.`, rule: teilerRule, next: `Suche Teilerpaare a · b = ${fmt(n)} und prüfe unklare Zahlen mit einer Division.`, row: 0, missing: "Es fehlt noch mindestens ein Teiler. Gehe die Teilerpaare noch einmal durch." });
const teilerWorked = (n: number, hint: string): WorkedLine[] => [
  L("Teilerpaare suchen", hint, divisors(n).filter((d) => d * d <= n).map((d) => `${d} · ${fmt(n / d)} = ${fmt(n)}`)),
  L("Teiler aufschreiben", "Beide Zahlen jedes Paares sind Teiler.", [listText(divisors(n))]),
];

function teilerAlle(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = rng() < 0.2 ? pick(rng, [7, 11, 13, 17, 19]) : pick(rng, [6, 8, 9, 10, 12, 14, 15, 16, 18, 20]);
    const divs = divisors(n);
    const small = divs.filter((d) => d * d <= n);
    const wrongCount = Math.min(12 - divs.length, n - divs.length);
    const firstDiv = divs.find((d) => d > 1 && d < n);
    return {
      steps: [
        kit(step(
          `Ergänze die Teilerpaare von ${n}.`,
          small.map((d, index) => text(`${d} · `, num(n / d, { mistakes: [cd(n - d, "Hier wird multipliziert, nicht subtrahiert.", "Ein Teilerpaar besteht aus zwei Zahlen, deren Produkt die Ausgangszahl ergibt. Ein Unterschied zur Ausgangszahl liefert keinen passenden Faktor.", "Frage dich: Womit muss ich den ersten Faktor malnehmen, um die Ausgangszahl zu erhalten?", { tag: "subtrahiert", row: index })] }), ` = ${n}`)),
          `Welche Zahl ergibt mit dem Faktor davor multipliziert ${n}?`,
          small.map((d) => `${d} · ${n / d} = ${n}`).join("; ") + (isPrime(n) ? ` – ${n} ist eine Primzahl.` : ""),
        ), { tag: "Teilerpaar", why: `Bei einem Teilerpaar ergibt das Produkt der beiden Zahlen ${n}.`, rule: teilerRule, next: `Teile ${n} durch den ersten Faktor: Das ist der zweite Faktor.` },
        [...small.map((d) => L(`Paar mit ${d}`, `Teile ${n} durch ${d}: Das ergibt den zweiten Faktor.`, [`${n} : ${d} = ${n / d}`, `${d} · ${n / d} = ${n}`])), L("Alle Teiler", "Beide Zahlen jedes Paares sind Teiler von " + n + ".", [listText(divs)])]),
        kit(step2(
          `Wähle alle Teiler von ${n} aus.`,
          [cardsFor(numberChoice(rng, divs, nonDivisors(rng, n, wrongCount)), notDivisorCard(n))],
          `Welche Zahlen von 1 bis ${n} gehen ohne Rest in ${fmt(n)} auf? Prüfe sie der Reihe nach.`,
          `Teiler von ${n}: ${listText(divs)}`,
          firstDiv ? `Prüfe zuerst ${firstDiv}: ${divisionText(n, firstDiv)}. Prüfe dann die nächste Zahl von 1 bis ${n}.` : `1 und ${n} sind Teiler. Prüfe dann 2, 3, 4, … bis ${n - 1}.`,
        ), teilerKit(n), teilerWorked(n, "Nutze die Teilerpaare aus Schritt 1.")),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, range(21, 60).filter((x) => divisors(x).length >= 4));
    const divs = divisors(n);
    const wrongCount = Math.max(2, Math.min(6, 12 - divs.length));
    return {
      steps: [kit(step2(
        `Wähle alle Teiler von ${n} aus.`,
        [cardsFor(numberChoice(rng, divs, nonDivisors(rng, n, wrongCount)), notDivisorCard(n))],
        `Welche Zahlen ab 1 ergeben mit einer ganzen Zahl ${n}? Beginne mit 1 und gehe weiter, bis sich die Faktoren treffen.`,
        `Teilerpaare: ${pairText(n)} → Teiler: ${listText(divs)}`,
        `Prüfe zuerst ${divs[1]}: ${divisionText(n, divs[1])}. Prüfe dann die nächste Zahl von 1 bis ${n}.`,
      ), teilerKit(n), teilerWorked(n, "Prüfe der Reihe nach 1, 2, 3, … Du bist fertig, wenn sich die Faktoren treffen."))],
    };
  }
  const mode = rng();
  if (mode < 0.5) {
    const ctx = pick(rng, GROUP_CONTEXTS);
    const options = range(ctx.min, ctx.max).filter((x) => (!ctx.even || x % 2 === 0) && divisors(x).filter((d) => d >= 2 && d <= x / 2).length >= 3);
    const n = pick(rng, options);
    const answer = divisors(n).filter((d) => d >= 2 && d <= n / 2);
    const wrong = sample(rng, range(2, n / 2).filter((d) => n % d !== 0), Math.max(2, Math.min(5, 12 - answer.length)));
    return {
      context: "gruppen: " + ctx.ctx,
      intro: [text(ctx.intro(n) + " " + ctx.rule)],
      steps: [kit(step2(
        ctx.ask,
        [cardsFor(numberChoice(rng, answer, wrong), notDivisorCard(n))],
        `Gesucht sind Teiler von ${n}. Die 1 und ${n} selbst fallen hier weg.`,
        `Teiler von ${n}: ${listText(divisors(n))}. Ohne 1 und ${n} bleiben ${listText(answer)}.`,
        `Prüfe zuerst ${wrong[0]}: ${divisionText(n, wrong[0])}. Ein Rest heißt: Diese Gruppengröße passt nicht.`,
      ), { ...teilerKit(n), why: `Eine Gruppengröße passt nur, wenn ${n} ohne Rest durch sie teilbar ist.`, missing: "Es fehlt noch mindestens eine mögliche Gruppengröße. Gehe die Teilerpaare noch einmal durch." },
      [...teilerWorked(n, `Suche alle Teilerpaare von ${n}.`).slice(0, 1), L("Bedingung beachten", `Die 1 und ${n} selbst sind hier nicht erlaubt (mindestens 2 in einer Gruppe, mindestens 2 Gruppen).`, [listText(divisors(n)) + " → ohne 1 und " + n + ": " + listText(answer)])])],
    };
  }
  if (mode < 0.75) {
    const n = pick(rng, MANY_DIVISORS);
    const divs = divisors(n);
    return {
      steps: [kit(step2(
        `Wähle alle Teiler von ${n} aus.`,
        [cardsFor(numberChoice(rng, divs, nonDivisors(rng, n, 3, 50)), notDivisorCard(n))],
        `Bilde Teilerpaare aus zwei Zahlen, die ${n} ergeben. Prüfe die Zahlen von 1 bis ${Math.floor(Math.sqrt(n))}.`,
        `Teilerpaare: ${pairText(n)} → ${divs.length} Teiler`,
        `Beginne mit 1 · ${n} = ${n}. Prüfe dann die Zahlen 2, 3, 4, … bis 10.`,
      ), teilerKit(n), teilerWorked(n, `Prüfe der Reihe nach 1, 2, 3, … bis 10.`))],
    };
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const target = randInt(rng, 12, 99);
    const k = divisors(target).length;
    if (k < 3) continue;
    const fixed: Clue = { text: `Ich habe genau ${k} Teiler.`, test: (n) => divisors(n).length === k };
    const lo = Math.max(10, target - randInt(rng, 1, 12));
    const hi = Math.min(100, target + randInt(rng, 1, 12));
    const pool = [greaterThan(lo), lessThan(hi), evenClue, oddClue, digitSumClue(digitSum(target)), ...[3, 4, 5, 6, 7, 9].filter((m) => target % m === 0).map((m): Clue => ({ text: `Ich bin ein Vielfaches von ${m}.`, test: (n) => n % m === 0 }))];
    const clues = buildRiddle(rng, target, 10, 99, [twoDigitClue, fixed], pool, 4);
    if (!clues) continue;
    const same = range(10, 99).filter((n) => divisors(n).length === k);
    return {
      intro: [text("Wer bin ich?"), ...clues.map((c) => text(c.text))],
      steps: [kit(step(
        "Finde die gesuchte Zahl.",
        [text("Ich bin die Zahl ", riddleGap(target, same, clues), ".")],
        `Suche zuerst die Zahlen, die genau ${k} Teiler haben. Prüfe dann die übrigen Hinweise an ihnen.`,
        `${target} hat die Teiler ${listText(divisors(target))} – das sind ${k}.`,
      ), riddleKit, [L("Leichte Hinweise nutzen", "Schränke mit den Hinweisen zu Größe, Gerade/Ungerade oder Vielfachen die Zahlen ein.", [`Ich habe genau ${k} Teiler → nur wenige Kandidaten bleiben.`]), L("Teiler zählen", "Zähle bei den übrigen Kandidaten die Teiler.", [`${target}: ${listText(divisors(target))} → ${k} Teiler`])])],
    };
  }
  return teilerAlle(2, rng);
}

// teiler-primzahlen ---------------------------------------------------------

function whyNotPrime(n: number): string {
  if (n === 1) return "1 (nur ein Teiler)";
  const f = primeFactors(n);
  return `${n} = ${f[0]} · ${fmt(n / f[0])}`;
}

function teilerPrimzahlen(level: Level, rng: Rng): Draft {
  const primeRule = "Eine Primzahl hat genau zwei Teiler: die 1 und sich selbst. Die 1 ist keine Primzahl.";
  const primeKit: Kit = { tag: "Primzahl prüfen", why: "Eine Primzahl hat genau zwei Teiler. Bei den Zahlen, die du nicht gefunden hast, gibt es mehr oder weniger als zwei.", rule: primeRule, next: "Teste kleine Teiler wie 2, 3, 5 und 7: Geht die Division ohne Rest auf?", row: 0, missing: "Es fehlt noch mindestens eine Primzahl. Prüfe jede Zahl auf kleine Teiler." };
  const notPrimeCard = (options: readonly number[]) => (option: string): Omit<SelMistake, "option"> => {
    const value = numberOf(option, options);
    if (value === 1) return { message: "Zähle die Teiler der 1: Sind es zwei?", why: "Die 1 hat nur einen Teiler, nämlich sich selbst. Eine Primzahl braucht genau zwei verschiedene Teiler.", tag: "1 als Primzahl", next: "Zähle bei jeder Zahl die Teiler. Nur bei genau zwei ist sie eine Primzahl.", row: 0, short: "Die 1 hat nur einen Teiler." };
    const small = divisors(value).find((d) => d > 1 && d < value) ?? 2;
    return { message: `Hat ${option} außer 1 und sich selbst noch einen Teiler?`, why: `${option} = ${small} · ${fmt(value / small)}. Die Zahl hat also mehr als zwei Teiler und ist keine Primzahl.`, tag: "zusammengesetzte Zahl", next: `Teste kleine Teiler wie 2, 3, 5 und 7 mit einer Division.`, row: 0, short: `${option} = ${small} · ${fmt(value / small)}.` };
  };
  const primeWorked = (all: readonly number[], primes: readonly number[], hint: string): WorkedLine[] => [
    L("Teiler suchen", hint, all.filter((n) => !isPrime(n)).sort((a, b) => a - b).map((n) => (n === 1 ? "1 hat nur einen Teiler" : whyNotPrime(n)))),
    L("Primzahlen auswählen", "Bei den übrigen Zahlen gibt es keinen weiteren Teiler.", [`Primzahlen: ${listText([...primes].sort((a, b) => a - b))}`]),
  ];
  if (level === 1) {
    const probe = shuffle(rng, [rng() < 0.5 ? 1 : pick(rng, [4, 9, 16]), pick(rng, [2, 3, 5, 7, 11, 13, 17, 19]), pick(rng, [6, 8, 10, 12, 14, 15, 18, 20])]);
    const total = pick(rng, [7, 8, 8, 9]);
    const primes = sample(rng, primesBetween(2, 29), randInt(rng, 2, 4));
    const traps = sample(rng, [1, 9, 15, 21, 25, 27, 1, 9, 21, 27], randInt(rng, 2, 3));
    const evens = sample(rng, [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28], Math.max(1, total - primes.length - new Set(traps).size));
    const wrong = [...new Set([...traps, ...evens])];
    const all = [...primes, ...wrong];
    const firstTest = wrong.find((w) => w > 1) ?? wrong[0];
    return {
      steps: [
        kit(step2(
          "Wie viele Teiler hat die Zahl?",
          [{
            t: "table",
            head: [["Zahl"], ["Anzahl der Teiler"]],
            rows: probe.map((n, index): Inline[][] => {
              const k = divisors(n).length;
              const rule = "Zu den Teilern einer Zahl gehören immer Eins und die Zahl selbst.";
              return [[String(n)], [num(k, { mistakes: [
                ...(n === 1 ? [cd(2, "1 hat nur einen Teiler: die 1 selbst.", "Bei der Zahl Eins sind „Eins“ und „die Zahl selbst“ dieselbe Zahl. Man zählt sie nur einmal.", "Schreibe alle Teiler dieser Zahl auf und zähle.", { tag: "doppelt gezählt", rule, row: index })] : []),
                cd(k - 1, "Hast du die 1 und die Zahl selbst mitgezählt?", "Ein Teiler fehlt in deiner Zählung. Eins und die Zahl selbst sind immer Teiler.", "Schreibe alle Teiler der Zahl als Liste auf und zähle die Liste.", { tag: "Teiler vergessen", rule, row: index }),
                cd(k - 2, "Die 1 und die Zahl selbst sind auch Teiler.", "Es fehlen mehrere Teiler in deiner Zählung. Auch Eins und die Zahl selbst sind Teiler.", "Schreibe alle Teiler der Zahl als Liste auf: beginne mit Eins und höre bei der Zahl selbst auf.", { tag: "Teiler vergessen", rule, row: index }),
              ] })]];
            }),
          }],
          `Zähle bei ${probe[0]} alle Zahlen, durch die es ohne Rest geht. Auch 1 und die Zahl selbst zählen.`,
          probe.map((n) => `${n}: ${listText(divisors(n))}`).join("; "),
          `Zähle bei ${probe.find((n) => n > 1) ?? probe[0]} zuerst die 1 und die Zahl selbst. Das sind schon zwei Teiler.`,
        ), { tag: "Teiler gezählt", why: "Die Anzahl der Teiler ist die Länge der Liste aller Zahlen, durch die man ohne Rest teilen kann.", rule: "Zu den Teilern einer Zahl gehören immer Eins und die Zahl selbst.", next: "Schreibe die Teiler auf und zähle sie." },
        probe.map((n) => L(`Teiler von ${n}`, "Suche alle Zahlen, die ohne Rest in die Zahl passen, und zähle sie.", [listText(divisors(n)), `→ ${divisors(n).length} Teiler`]))),
        kit(step2(
          "Primzahlen haben genau zwei Teiler. Wähle alle Primzahlen aus.",
          [cardsFor(numberChoice(rng, primes, wrong), notPrimeCard(all))],
          `Prüfe ${firstTest} zuerst mit den Teilern 2, 3 und 5. 1 und die Zahl selbst zählen nicht als weitere Teiler.`,
          `Primzahlen: ${listText([...primes].sort((a, b) => a - b))}. Keine Primzahlen: ${all.filter((n) => !isPrime(n)).sort((a, b) => a - b).map(whyNotPrime).join(", ")}`,
          `Rechne zuerst ${divisionText(firstTest, 2)}. Prüfe dann die Teiler 3 und 5 genauso.`,
        ), primeKit, primeWorked(all, primes, "Suche bei jeder Zahl nach einem Teiler außer 1 und der Zahl selbst.")),
      ],
    };
  }
  if (level === 2 || rng() < 0.55) {
    const lo = level === 2 ? 31 : 100;
    const hi = level === 2 ? 100 : 220;
    const trapsPool = level === 2
      ? [33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 99, 45, 55, 65, 75, 85, 95]
      : [111, 117, 119, 121, 123, 129, 133, 141, 143, 147, 153, 159, 161, 169, 171, 177, 183, 187, 189, 201, 203, 207, 209, 213, 217, 219];
    const total = level === 2 ? pick(rng, [9, 10, 11]) : pick(rng, [7, 8, 9]);
    const primes = sample(rng, primesBetween(lo, hi), randInt(rng, 2, 4));
    const wrong = [...new Set([...sample(rng, trapsPool, total - primes.length - 1), (lo % 2 === 0 ? lo + 1 : lo) + 2 * randInt(rng, 0, (hi - lo) / 2 - 1)])].filter((n) => !isPrime(n));
    const all = [...primes, ...wrong];
    return {
      steps: [kit(step2(
        "Wähle alle Primzahlen aus.",
        [cardsFor(numberChoice(rng, primes, wrong), notPrimeCard(all))],
        level === 2 ? `Prüfe ${fmt(all[0])} zuerst mit 2, 3 und 5. Dann mit der nächsten Primzahl.` : `Prüfe ${fmt(all[0])} mit den kleinen Primzahlen. Auch Produkte aus zwei Primzahlen können darunter sein.`,
        `Primzahlen: ${listText([...primes].sort((a, b) => a - b))}. Keine Primzahlen: ${all.filter((n) => !isPrime(n)).sort((a, b) => a - b).map(whyNotPrime).join(", ")}`,
        `Rechne zuerst ${divisionText(all[0], 2)}. Prüfe dann die Teiler 3 und 5 genauso.`,
      ), primeKit, primeWorked(all, primes, level === 2 ? "Teste jede Zahl mit den Teilern 2, 3, 5 und 7." : "Teste jede Zahl mit den Teilern 2, 3, 5, 7, 11 und 13."))],
    };
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const target = pick(rng, primesBetween(11, 97));
    const fixed: Clue = { text: "Ich bin eine Primzahl.", test: isPrime };
    const pool = [greaterThan(target - randInt(rng, 1, 15)), lessThan(target + randInt(rng, 1, 15)), digitSumClue(digitSum(target)), lastDigitClue(target % 10), { text: `Meine Zehnerziffer ist ${Math.floor(target / 10)}.`, test: (n: number) => Math.floor(n / 10) === Math.floor(target / 10) }];
    const clues = buildRiddle(rng, target, 10, 99, [twoDigitClue, fixed], pool, 4);
    if (!clues) continue;
    return {
      intro: [text("Wer bin ich?"), ...clues.map((c) => text(c.text))],
      steps: [kit(step(
        "Finde die gesuchte Zahl.",
        [text("Ich bin die Zahl ", riddleGap(target, primesBetween(10, 99), clues), ".")],
        `Nimm den Hinweis „${clues[2].text}“: Welche Primzahlen zwischen 10 und 100 erfüllen ihn? Streiche die übrigen.`,
        `${target} ist eine Primzahl und passt zu allen Hinweisen.`,
      ), riddleKit, [L("Primzahlen eingrenzen", "Schreibe die zweistelligen Primzahlen auf, die zu den ersten Hinweisen passen.", [listText(primesBetween(10, 99).filter((p) => clues.slice(0, 3).every((c) => c.test(p))))]), L("Übrige Hinweise prüfen", "Prüfe die restlichen Hinweise. Es bleibt genau eine Zahl übrig.", [`${target} passt zu allen Hinweisen.`])])],
    };
  }
  return teilerPrimzahlen(2, rng);
}

// teiler-gemeinsame ---------------------------------------------------------

function teilerGemeinsame(level: Level, rng: Rng): Draft {
  const commonRule = "Ein gemeinsamer Teiler teilt jede der Zahlen ohne Rest.";
  const commonKit = (hint: string): Kit => ({ tag: "gemeinsamer Teiler", why: "Ein gemeinsamer Teiler muss jede der Zahlen ohne Rest teilen, nicht nur eine.", rule: commonRule, next: hint, row: 0, missing: "Es fehlt noch mindestens ein gemeinsamer Teiler. Prüfe jede Zahl bei allen Ausgangszahlen." });
  /** Karte für einen Teiler, der nicht alle Zahlen teilt */
  const partialCard = (numbers: readonly number[]) => (option: string): Omit<SelMistake, "option"> => {
    const x = digitsOf(option);
    const bad = numbers.find((n) => n % x !== 0) ?? numbers[0];
    const good = numbers.find((n) => n % x === 0);
    return {
      message: `Teilt ${option} wirklich alle Zahlen? Rechne ${fmt(bad)} : ${option}.`,
      why: `${good !== undefined ? `${option} teilt ${fmt(good)}, aber ` : ""}${divisionText(bad, x)}. Ein gemeinsamer Teiler muss jede Zahl ohne Rest teilen.`,
      tag: "nur eine Zahl geprüft", next: `Teile jede der Zahlen durch ${option} und achte auf den Rest.`, row: 1, short: `${divisionText(bad, x)}.`,
    };
  };
  if (level === 1) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const a = pick(rng, [6, 8, 9, 10, 12, 14, 15, 16, 18]);
      const b = randInt(rng, a + 2, 48);
      const common = divisors(a).filter((d) => b % d === 0);
      if (common.length < 2 || common.length === divisors(a).length) continue;
      return {
        steps: [
          kit(step2(`Wähle alle Teiler von ${a} aus.`, [cardsFor(numberChoice(rng, divisors(a), range(1, a)), notDivisorCard(a))], `Suche Teilerpaare von ${a}. Vergiss die 1 und ${a} selbst nicht.`, `Teiler von ${a}: ${listText(divisors(a))}`, `Beginne mit 1 · ${a} = ${a}. Prüfe dann die nächste Zahl bis ${a}.`), teilerKit(a), teilerWorked(a, `Suche Teilerpaare von ${a}.`)),
          kit(step2(
            `Welche Teiler von ${a} sind auch Teiler von ${b}?`,
            [cardsFor(numberChoice(rng, common, divisors(a)), partialCard([a, b]))],
            `Teile ${b} durch jeden Teiler von ${a}. Geht es ohne Rest auf?`,
            `Gemeinsame Teiler von ${a} und ${b}: ${listText(common)}`,
            `Prüfe zuerst ${divisors(a)[1]}: ${divisionText(b, divisors(a)[1])}. Prüfe dann den nächsten Teiler von ${a}.`,
          ), commonKit(`Teile ${b} durch jeden Teiler von ${a} und achte auf den Rest.`), [
            L(`Teiler von ${a}`, `Das sind die Kandidaten aus Schritt 1.`, [listText(divisors(a))]),
            L(`Durch ${b} teilbar?`, `Teile ${b} durch jeden Kandidaten. Nur ohne Rest ist es ein gemeinsamer Teiler.`, divisors(a).map((d) => divisionText(b, d))),
            L("Gemeinsame Teiler", `Ohne Rest gehen nur diese Zahlen auf.`, [listText(common)]),
          ]),
        ],
      };
    }
  }
  if (level === 2 || (level === 3 && rng() < 0.5)) {
    const three = level === 3;
    for (let attempt = 0; attempt < 200; attempt++) {
      const g = pick(rng, three ? [2, 3, 4, 5, 6, 7, 6, 12] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 6, 12]);
      const ks = three ? sample(rng, range(2, 16), 3) : sample(rng, range(2, 9), 2);
      const numbers = ks.map((k) => g * k).filter((n) => n >= 12 && n <= (three ? 120 : 99)).sort((x, y) => x - y);
      if (numbers.length !== ks.length) continue;
      const common = divisors(gcdAll(numbers));
      if (common.length < (three ? 2 : 3)) continue;
      const others = [...new Set(numbers.flatMap(divisors))].filter((d) => !common.includes(d) && d < Math.max(...numbers));
      if (others.length < 4) continue;
      const wrong = sample(rng, others, Math.min(others.length, 12 - common.length, 7));
      return {
        steps: [kit(step2(
          `Wähle alle gemeinsamen Teiler von ${and(numbers.map(String))} aus.`,
          [cardsFor(numberChoice(rng, common, wrong), partialCard(numbers))],
          three ? `Prüfe jede Zahl: Teilt sie ${and(numbers.map(String))} ohne Rest?` : `Schreibe die Teiler von ${Math.min(...numbers)} auf und prüfe, welche auch ${Math.max(...numbers)} teilen.`,
          numbers.map((n) => `Teiler von ${n}: ${listText(divisors(n))}`).join("; ") + ` → gemeinsam: ${listText(common)}`,
          `Prüfe zuerst ${wrong[0]}: ${divisionText(numbers.find((n) => n % wrong[0] !== 0) ?? numbers[0], wrong[0])}. Der Rest zeigt: Diese Zahl ist kein gemeinsamer Teiler.`,
        ), commonKit(three ? "Teile jede der drei Zahlen durch den Kandidaten und achte auf Reste." : "Teile beide Zahlen durch den Kandidaten und achte auf Reste."), [
          ...numbers.map((n) => L(`Teiler von ${n}`, "Alle Zahlen, die ohne Rest in die Zahl passen.", [listText(divisors(n))])),
          L("Gemeinsame Teiler", "Nur Zahlen, die in jeder Liste vorkommen, sind gemeinsame Teiler.", [listText(common)]),
        ])],
      };
    }
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    const g = pick(rng, [6, 12, 15, 18, 20, 24, 30]);
    const [k1, k2] = sample(rng, range(2, 6), 2).sort((x, y) => x - y);
    const a = g * k1;
    const b = g * k2;
    if (gcd(a, b) !== g || a > 150 || b > 150) continue;
    const common = divisors(g);
    const target = pick(rng, common.filter((d) => d > 1));
    const pool: Clue[] = [evenClue, oddClue, { text: "Ich bin eine Primzahl.", test: isPrime }, { text: "Ich bin größer als 1 und keine Primzahl.", test: (n) => n > 1 && !isPrime(n) }, greaterThan(target - randInt(rng, 1, 4)), lessThan(target + randInt(rng, 1, 4)), { text: "Ich bin größer als 1.", test: (n) => n > 1 }];
    const clues = buildRiddle(rng, target, 1, 150, [{ text: `Ich bin ein gemeinsamer Teiler von ${a} und ${b}.`, test: (n) => a % n === 0 && b % n === 0 }], pool, 3);
    if (!clues || clues.length < 2) continue;
    return {
      intro: [text("Wer bin ich?"), ...clues.map((c) => text(c.text))],
      steps: [kit(step(
        "Finde die gesuchte Zahl.",
        [text("Ich bin die Zahl ", riddleGap(target, common, clues), ".")],
        `Schreibe zuerst alle gemeinsamen Teiler von ${a} und ${b} auf.`,
        `Gemeinsame Teiler von ${a} und ${b}: ${listText(common)} – nur ${target} passt zu allen Hinweisen.`,
      ), riddleKit, [L("Gemeinsame Teiler", `Schreibe alle Zahlen auf, die ${a} und ${b} teilen.`, [listText(common)]), L("Hinweise prüfen", "Prüfe die übrigen Hinweise. Es bleibt genau eine Zahl übrig.", [`${target} passt zu allen Hinweisen.`])])],
    };
  }
  return teilerGemeinsame(2, rng);
}

// teiler-aussagen -----------------------------------------------------------

const TV = ["Teiler", "Vielfaches"];

function teilerAussagen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const tvRule = "Gilt a · b = n, dann ist a ein Teiler von n und n ein Vielfaches von a.";
    const tvSel = (answer: number) => selWith(TV, answer);
    const templates: { make: (a: number, b: number, n: number) => Content; hint: (a: number, b: number, n: number) => string }[] = [
      { make: (a, b, n) => text(`Weil ${a} · ${b} = ${n} ist, ist ${a} ein `, tvSel(0), ` von ${n}.`), hint: (a, _b, n) => `Teile ${n} durch ${a}. Was folgt daraus für ${a}?` },
      { make: (a, b, n) => text(`Weil ${a} · ${b} = ${n} ist, ist ${n} ein `, tvSel(1), ` von ${b}.`), hint: (_a, b, n) => `Teile ${n} durch ${b}. Was folgt daraus für ${n}?` },
      { make: (a, _b, n) => text(`${a} | ${n} bedeutet: ${n} ist ein `, tvSel(1), ` von ${a}.`), hint: (a, _b, n) => `Teile ${n} durch ${a}. Bleibt ein Rest?` },
      { make: (a, b, n) => text(`${n} : ${b} = ${a}. Also ist ${b} ein `, tvSel(0), ` von ${n}.`), hint: (_a, b, n) => `Teile ${n} durch ${b}. Was folgt daraus für ${b}?` },
      { make: (a, b, n) => text(`${n} ist ein Vielfaches von ${a}, denn ${n} = `, num(b, { mistakes: [cd(n - a, "Hier wird multipliziert.", "„Vielfaches von“ heißt: Die Zahl entsteht durch Malnehmen der anderen Zahl mit einer ganzen Zahl. Ein Unterschied passt dazu nicht.", "Frage dich: Womit muss ich die vordere Zahl malnehmen, um die große Zahl zu erhalten? Teile die große Zahl durch die vordere.", { tag: "subtrahiert", rule: tvRule, row: 0 })] }), ` · ${a}.`), hint: (a, _b, n) => `Welche Zahl fehlt in ${n} = x · ${a}?` },
      { make: (a, _b, n) => text(`${a} ist ein Teiler von ${n}. Also ist ${n} ein `, tvSel(1), ` von ${a}.`), hint: (a, _b, n) => `Teile ${n} durch ${a}. Was folgt daraus für ${n}?` },
      { make: (a, _b, n) => text(`${n} ist ein Vielfaches von ${a}. Also ist ${a} ein `, tvSel(0), ` von ${n}.`), hint: (a, _b, n) => `${n} ist ein Vielfaches von ${a}. Was folgt daraus für ${a}?` },
    ];
    const chosen = sample(rng, templates, 3);
    const triples: [number, number, number][] = [];
    const lines = chosen.map((tpl) => {
      const a = randInt(rng, 3, 12);
      let b = randInt(rng, 3, 12);
      if (b === a) b = a === 12 ? 11 : a + 1;
      triples.push([a, b, a * b]);
      return tpl.make(a, b, a * b);
    });
    return {
      steps: [kit(step(
        "Ergänze.",
        lines,
        chosen[0].hint(triples[0][0], triples[0][1], triples[0][2]),
        "Ist a ein Teiler von b, dann ist b ein Vielfaches von a.",
      ), { tag: "Teiler oder Vielfaches", why: "Der Teiler ist die Zahl, die in der anderen ohne Rest aufgeht. Das Vielfache entsteht durch Malnehmen.", rule: tvRule, next: "Frage dich bei jedem Satz: Welche der beiden Zahlen geht in der anderen auf? Das ist der Teiler.", option: "Prüfe, welche der beiden Zahlen die kleinere ist: Sie ist der Teiler, die größere das Vielfache.", row: 0 },
      triples.map(([a, b, n], i) => L(`Satz ${i + 1}`, `Bei ${a} · ${b} = ${fmt(n)} sind ${a} und ${b} Teiler von ${fmt(n)}. Umgekehrt ist ${fmt(n)} ein Vielfaches von ${a} und von ${b}.`, [`${a} · ${b} = ${fmt(n)}`])))],
    };
  }
  if (level === 2) {
    const pool: { s: string; ok: boolean; why: string; probe: string }[] = [
      { s: "0 ist ein Teiler von 10.", ok: false, why: "Durch 0 kann man nicht teilen.", probe: "Versuche 10 : 0 zu rechnen. Geht das?" },
      { s: "Jeder Teiler einer Zahl ist kleiner als die Zahl.", ok: false, why: "Die Zahl selbst ist auch ein Teiler.", probe: "Nimm 12 und prüfe, ob 12 ein Teiler von 12 ist." },
      { s: "Ein Vielfaches einer Zahl kann nie eine Primzahl sein.", ok: false, why: "7 = 1 · 7 ist ein Vielfaches von 7.", probe: "Schreibe Vielfache von 7 auf. Ist eines davon eine Primzahl?" },
      { s: "1 ist eine Primzahl.", ok: false, why: "1 hat nur einen Teiler.", probe: "Zähle die Teiler der 1. Wie viele sind es?" },
      { s: "2 ist die einzige gerade Primzahl.", ok: true, why: "Alle anderen geraden Zahlen haben den Teiler 2.", probe: "Nimm eine gerade Zahl über 2. Hat sie außer 1 und sich selbst noch einen Teiler?" },
      { s: "Jede Zahl größer als 0 ist ein Teiler von sich selbst.", ok: true, why: "n : n = 1.", probe: "Rechne 9 : 9 und 20 : 20. Bleibt ein Rest?" },
      { s: "1 ist ein Teiler jeder Zahl.", ok: true, why: "n : 1 = n.", probe: "Rechne 8 : 1 und 15 : 1. Bleibt ein Rest?" },
      { s: "Jede Zahl hat mindestens zwei Teiler.", ok: false, why: "1 hat nur einen Teiler.", probe: "Zähle die Teiler der 1." },
      { s: "Jede ungerade Zahl ist eine Primzahl.", ok: false, why: "9 = 3 · 3.", probe: "Prüfe ungerade Zahlen wie 9 oder 15 auf weitere Teiler." },
      { s: "Wenn 6 ein Teiler einer Zahl ist, dann ist auch 3 ein Teiler dieser Zahl.", ok: true, why: "6 = 2 · 3.", probe: "Nimm eine Zahl mit dem Teiler 6, z. B. 12 oder 18, und prüfe 3." },
      { s: "Wenn 4 ein Teiler einer Zahl ist, dann ist auch 8 ein Teiler dieser Zahl.", ok: false, why: "4 | 12, aber 8 ∤ 12.", probe: "Nimm 12 (durch 4 teilbar) und prüfe 8." },
      { s: "Jede Zahl größer als 0 hat unendlich viele Vielfache.", ok: true, why: "Man kann mit 1, 2, 3, … immer weiter multiplizieren.", probe: "Schreibe die Vielfachen von 5 auf: 5, 10, 15, … Hört die Reihe irgendwann auf?" },
      { s: "Jede Zahl hat unendlich viele Teiler.", ok: false, why: "Teiler sind höchstens so groß wie die Zahl.", probe: "Schreibe alle Teiler von 12 auf. Kann ein Teiler größer als 12 sein?" },
      { s: "Jede Zahl ist ein Vielfaches von 1.", ok: true, why: "n = n · 1.", probe: "Rechne n · 1 für ein paar Zahlen." },
      { s: "Jedes Vielfache von 9 ist auch ein Vielfaches von 3.", ok: true, why: "9 = 3 · 3.", probe: "Schreibe Vielfache von 9 auf (9, 18, 27, …) und teile durch 3." },
      { s: "Jedes Vielfache von 3 ist auch ein Vielfaches von 9.", ok: false, why: "3 | 6, aber 9 ∤ 6.", probe: "Schreibe Vielfache von 3 auf (3, 6, 9, …) und teile durch 9." },
      { s: "Die Teiler von 12 sind auch Teiler von 24.", ok: true, why: "24 ist ein Vielfaches von 12.", probe: "Schreibe die Teiler von 12 und von 24 auf und vergleiche." },
      { s: "Das Produkt zweier Primzahlen ist nie eine Primzahl.", ok: true, why: "Es hat die beiden Primzahlen als weitere Teiler.", probe: "Multipliziere 2 · 3 und zähle die Teiler des Produkts." },
      { s: "Die Summe zweier Primzahlen ist nie eine Primzahl.", ok: false, why: "2 + 3 = 5.", probe: "Addiere kleine Primzahlen: 2 + 3, 2 + 5, 3 + 4 …" },
      { s: "Jede Primzahl ist ungerade.", ok: false, why: "2 ist gerade.", probe: "Welche Primzahl ist die kleinste? Ist sie gerade?" },
    ];
    let chosen = sample(rng, pool, 4);
    for (let i = 0; i < 20 && (chosen.every((c) => c.ok) || chosen.every((c) => !c.ok)); i++) chosen = sample(rng, pool, 4);
    return {
      steps: [kit(step(
        "Stimmt die Aussage?",
        [{ t: "table", rows: chosen.map((c, index): Inline[][] => [[c.s], [selWith(TRUE_FALSE, c.ok ? 0 : 1, () => ({
          message: c.probe,
          why: c.ok ? `Die Aussage gilt immer: ${c.why}` : `Die Aussage gilt nicht in jedem Fall: ${c.why}`,
          tag: c.ok ? "Aussage zu streng" : "Gegenbeispiel übersehen", next: "Probiere die Aussage mit kleinen Zahlen aus. Ein einziges Gegenbeispiel widerlegt sie, ein paar passende Beispiele beweisen sie noch nicht.", row: index, short: c.why,
        }))]]) }],
        `Probiere die erste Aussage („${chosen[0].s}“) mit kleinen Zahlen aus. Findest du ein Gegenbeispiel, stimmt sie nicht.`,
        chosen.map((c) => `${c.ok ? "stimmt" : "stimmt nicht"}: ${c.why}`).join("; "),
      ), { tag: "Aussage geprüft", why: "Eine Aussage über alle Zahlen stimmt nur, wenn es kein Gegenbeispiel gibt.", rule: "Ein einziges Gegenbeispiel reicht, um eine Aussage zu widerlegen.", next: "Probiere die Aussage mit kleinen Zahlen aus." },
      chosen.map((c, i) => L(`Aussage ${i + 1}`, `„${c.s}“ ${c.ok ? "stimmt" : "stimmt nicht"}.`, [c.why])))],
    };
  }
  return counterexampleTask(rng);
}

interface Claim { claim: string; counter: string; support: string[]; why: string }

function claimFor(rng: Rng): Claim {
  const kind = randInt(rng, 0, 10);
  const oddComposites = range(9, 99).filter((n) => n % 2 === 1 && !isPrime(n));
  switch (kind) {
    case 0: {
      const c = pick(rng, oddComposites);
      return { claim: "Jede ungerade Zahl ist eine Primzahl.", counter: String(c), support: sample(rng, primesBetween(3, 97), 3).map(String), why: `${c} = ${whyNotPrime(c).split(" = ")[1]} ist ungerade, aber keine Primzahl.` };
    }
    case 1: {
      const c = 4 * pick(rng, [1, 3, 5, 7, 9, 11, 13]);
      return { claim: "Jedes Vielfache von 4 ist auch ein Vielfaches von 8.", counter: String(c), support: sample(rng, range(1, 12).map((k) => 8 * k), 3).map(String), why: `${c} ist ein Vielfaches von 4, aber ${c} : 8 geht nicht auf.` };
    }
    case 2: {
      const c = 3 * pick(rng, [1, 3, 5, 7, 9, 11, 13, 15]);
      return { claim: "Jede Zahl, die durch 3 teilbar ist, ist auch durch 6 teilbar.", counter: String(c), support: sample(rng, range(1, 15).map((k) => 6 * k), 3).map(String), why: `${c} ist durch 3 teilbar, aber ungerade – also nicht durch 6 teilbar.` };
    }
    case 3: {
      const c = pick(rng, [4, 9, 16, 25, 36, 49]);
      const support = sample(rng, [6, 8, 10, 12, 14, 15, 18, 20, 21, 22, 24, 26, 28, 30], 3);
      return { claim: "Jede Zahl hat eine gerade Anzahl von Teilern.", counter: String(c), support: support.map(String), why: `${c} hat ${divisors(c).length} Teiler: ${listText(divisors(c))}.` };
    }
    case 4:
      return { claim: "Jede Primzahl ist ungerade.", counter: "2", support: sample(rng, primesBetween(3, 50), 3).map(String), why: "2 ist eine Primzahl und gerade." };
    case 5: {
      const c = pick(rng, [33, 63, 93, 123, 153, 183, 213, 203]);
      return { claim: "Jede Zahl, die auf 3 endet, ist eine Primzahl.", counter: String(c), support: sample(rng, [13, 23, 43, 53, 73, 83, 103, 113], 3).map(String), why: `${c} = ${whyNotPrime(c).split(" = ")[1]} endet auf 3, ist aber keine Primzahl.` };
    }
    case 6: {
      const p = pick(rng, [3, 5, 7, 11, 13, 17]);
      const odd = primesBetween(3, 19);
      const support = sample(rng, odd.flatMap((a) => odd.filter((b) => b > a).map((b) => `${a} + ${b}`)), 3);
      return { claim: "Die Summe zweier Primzahlen ist immer gerade.", counter: `2 + ${p}`, support, why: `2 + ${p} = ${2 + p} ist ungerade.` };
    }
    case 7: {
      const c = 4 * pick(rng, [3, 5, 7, 9, 11]);
      return { claim: "Jede Zahl, die durch 2 und durch 4 teilbar ist, ist auch durch 8 teilbar.", counter: String(c), support: sample(rng, range(1, 12).map((k) => 8 * k), 3).map(String), why: `${c} ist durch 2 und 4 teilbar, aber nicht durch 8.` };
    }
    case 8: {
      const n = pick(rng, [12, 18, 20, 24, 30, 36]);
      const support = sample(rng, divisors(n).filter((d) => d > 1 && d < n), 3).map((d) => `${d} ist Teiler von ${n}`);
      return { claim: "Ein Teiler einer Zahl ist immer kleiner als die Zahl.", counter: `${n} ist Teiler von ${n}`, support, why: `${n} : ${n} = 1 – die Zahl selbst ist auch ein Teiler.` };
    }
    case 9: {
      const n = randInt(rng, 3, 12);
      const support = sample(rng, range(2, 6), 3).map((k) => `${k * n} ist Vielfaches von ${n}`);
      return { claim: "Ein Vielfaches einer Zahl ist immer größer als die Zahl.", counter: `${n} ist Vielfaches von ${n}`, support, why: `${n} = 1 · ${n} – die Zahl selbst ist ihr erstes Vielfaches.` };
    }
    default: {
      const c = pick(rng, [23, 29]);
      return { claim: "Jede Zahl zwischen 20 und 30 hat mindestens vier Teiler.", counter: String(c), support: sample(rng, [21, 22, 24, 26, 27, 28], 3).map(String), why: `${c} ist eine Primzahl und hat nur zwei Teiler.` };
    }
  }
}

function counterexampleTask(rng: Rng): Draft {
  const c = claimFor(rng);
  const name = pick(rng, NAMES);
  const both = "Ein Gegenbeispiel erfüllt den ersten Teil der Aussage, aber nicht den zweiten.";
  return {
    intro: [text(`${name} behauptet: „${c.claim}“`)],
    steps: [kit(step2(
      `Welches Beispiel zeigt, dass ${name} nicht recht hat?`,
      [cardsFor(choice(rng, c.counter, c.support), (option) => ({
        message: `Prüfe, ob die Aussage bei „${option}“ wirklich verletzt ist.`,
        why: `Bei „${option}“ stimmt die Aussage. Ein Gegenbeispiel muss aber zeigen, dass sie nicht immer stimmt.`,
        tag: "Beispiel bestätigt die Aussage", next: "Prüfe bei jedem Beispiel beide Teile der Aussage: Gilt der erste Teil und trotzdem nicht der zweite?", row: 1, short: `„${option}“ bestätigt die Aussage.`,
      }))],
      "Prüfe die 4 Beispiele an der Aussage. Erfüllt eines den ersten Teil, aber nicht den zweiten?",
      c.why,
      `„${c.support[0]}“ erfüllt beide Teile der Aussage, ist also kein Gegenbeispiel. Prüfe dann die übrigen Beispiele.`,
    ), { tag: "Beispiel bestätigt die Aussage", why: "Ein passendes Beispiel bestätigt die Aussage nur, es widerlegt sie nicht.", rule: both, next: "Prüfe bei jedem Beispiel beide Teile der Aussage.", row: 1 },
    [L("Aussage prüfen", `Prüfe für jedes Beispiel: Gilt der erste Teil der Aussage „${c.claim}“?`, [`Angebote: ${[c.counter, ...c.support].join("; ")}`]), L("Gegenbeispiel finden", `${c.counter} erfüllt den ersten Teil, aber nicht den zweiten. Die anderen Angebote bestätigen die Aussage.`, [c.why])])],
  };
}

// teiler-vollkommene-zahlen -------------------------------------------------

const RICH_POOR_INTRO = "Die Teiler einer Zahl ohne die Zahl selbst heißen echte Teiler. Ist ihre Summe kleiner als die Zahl, heißt die Zahl arm. Ist sie gleich, heißt die Zahl vollkommen. Ist sie größer, heißt die Zahl reich.";
const KIND = ["arme", "vollkommene", "reiche"];
const kindOf = (n: number, s: number) => (s < n ? 0 : s === n ? 1 : 2);

function sumMistakes(n: number, s: number): Mistake[] {
  const rule = "Echte Teiler einer Zahl sind alle ihre Teiler außer der Zahl selbst. Die Eins gehört dazu.";
  return [
    cd(s + n, `Die Zahl ${n} selbst ist kein echter Teiler.`, "Echte Teiler sind alle Teiler außer der Zahl selbst. In deiner Summe steckt auch die Zahl selbst.", "Streiche in deiner Teilerliste die Zahl selbst und addiere dann.", { tag: "Zahl selbst mitgezählt", rule, row: 0 }),
    cd(s - 1, "Hast du die 1 mitgezählt?", "Die Eins teilt jede Zahl und ist deshalb ein echter Teiler. In deiner Summe fehlt ein Summand.", "Prüfe, ob in deiner Rechnung alle echten Teiler stehen, beginnend mit der Eins.", { tag: "1 vergessen", rule, row: 0 }),
  ];
}

const KIND_OPTION = "Wie hängt die Summe der echten Teiler mit der Zahl zusammen? Kleiner: arm, gleich: vollkommen, größer: reich.";

function classifyLine(n: number, s: number): Content {
  return text(`${n} ist eine `, selWith(KIND, kindOf(n, s)), " Zahl.");
}

function vollkommeneZahlen(level: Level, rng: Rng): Draft {
  const n = level === 1
    ? pick(rng, [6, 6, ...new Set([28, ...range(4, 60).filter((x) => !isPrime(x)), 7, 11, 13])])
    : level === 2
      ? pick(rng, [28, 28, ...range(12, 60).filter((x) => !isPrime(x) && divisors(x).length <= 11)])
      : pick(rng, [496, 496, 496, 28, 100, 104, 110, 112, 130, 136, 196, 200, 220, 284, 124, 88, 176, 208]);
  const proper = divisors(n).filter((d) => d < n);
  const s = proper.reduce((a, b) => a + b, 0);
  const sumLine = proper.map(fmt).join(" + ") + " = " + fmt(s);
  const extra = n === 220 ? " Übrigens: 220 und 284 sind „befreundete Zahlen“ – die echten Teiler der einen ergeben zusammen die andere." : n === 284 ? " Übrigens: 284 und 220 sind „befreundete Zahlen“." : "";
  const kindExplain = `${s} ${s < n ? "<" : s === n ? "=" : ">"} ${n}, also ist ${n} eine ${KIND[kindOf(n, s)]} Zahl.${extra}`;
  const kindKit: Kit = { tag: "arm, vollkommen, reich", why: "Die Art der Zahl hängt nur davon ab, ob die Summe der echten Teiler kleiner, gleich oder größer als die Zahl ist.", rule: "Summe der echten Teiler < Zahl: arm. Summe = Zahl: vollkommen. Summe > Zahl: reich.", next: "Vergleiche die Summe der echten Teiler mit der Zahl selbst.", option: KIND_OPTION, row: 1 };
  const sumWorked = [
    L("Echte Teiler", `Nimm alle Teiler von ${n} außer ${n} selbst.`, [listText(proper)]),
    L("Addieren", "Addiere alle echten Teiler, auch die 1.", [sumLine]),
  ];
  if (level === 1) {
    return {
      intro: [text(RICH_POOR_INTRO)],
      steps: [
        kit({ ...step(
          `Addiere die echten Teiler von ${n}.`,
          [text(`Echte Teiler von ${n}: ${listText(proper)}`), text(`Summe: ${proper.join(" + ")} = `, num(s, { mistakes: sumMistakes(n, s) }))],
          `Welche Zahlen unterhalb von ${n} gehen ohne Rest in ${fmt(n)} auf? Beginne mit der 1.`,
          sumLine,
        ), ...(proper.length >= 3 ? { hintRetry: `Addiere zuerst ${proper[0]} + ${proper[1]} = ${fmt(proper[0] + proper[1])}. Zähle dann den nächsten Teiler dazu.` } : {}) }, { tag: "Summe der echten Teiler", why: "Die Summe enthält genau alle echten Teiler, jeden einmal.", rule: "Echte Teiler einer Zahl sind alle ihre Teiler außer der Zahl selbst.", next: "Addiere die angegebenen Teiler Schritt für Schritt.", row: 1 }, sumWorked),
        kit(step(
          "Vergleiche und entscheide.",
          [text(`${s} ist `, selWith(["kleiner als", "gleich", "größer als"], kindOf(n, s), () => ({ message: `Vergleiche ${s} und ${n}: Welche Zahl ist größer?`, why: "Hier zählt nur der Größenvergleich der Summe der echten Teiler mit der Zahl.", tag: "Vergleich", next: `Schaue an, welche der beiden Zahlen ${s} und ${n} weiter rechts am Zahlenstrahl liegt.`, row: 0, short: `${s} und ${n} genau vergleichen.` })), ` ${n}.`), classifyLine(n, s)],
          `Vergleiche ${s} mit ${n}: Ist ${s} kleiner, gleich oder größer?`,
          kindExplain,
        ), kindKit, [L("Vergleichen", `Vergleiche die Summe ${fmt(s)} mit der Zahl ${n}.`, [`${fmt(s)} ${s < n ? "<" : s === n ? "=" : ">"} ${n}`]), L("Einordnen", `Ist die Summe kleiner, so ist die Zahl arm; gleich: vollkommen; größer: reich.`, [`${n} ist eine ${KIND[kindOf(n, s)]} Zahl.`])]),
      ],
    };
  }
  const wrong = [n, ...nonDivisors(rng, n, Math.max(2, Math.min(4, 12 - proper.length - 1)), Math.min(n - 1, 60))];
  const options = [...proper, ...wrong];
  const bigPair = proper.slice(-2);
  return {
    intro: [text(RICH_POOR_INTRO)],
    steps: [
      kit(step2(
        `Wähle alle echten Teiler von ${n} aus.`,
        [cardsFor(numberChoice(rng, proper, wrong), (option) => (numberOf(option, options) === n
          ? { message: `Ist ${n} selbst ein echter Teiler?`, why: `Echte Teiler sind alle Teiler außer der Zahl selbst. ${n} gehört nicht dazu.`, tag: "Zahl selbst gewählt", next: "Lies noch einmal die Erklärung oben: Welche Teiler zählen als echte Teiler?", row: 1, short: "Die Zahl selbst ist kein echter Teiler." }
          : notDivisorCard(n)(option)))],
        `Suche Teilerpaare. Die Zahl ${n} selbst gehört nicht dazu.`,
        `Echte Teiler von ${n}: ${listText(proper)}`,
        `Beginne mit dem Paar 1 · ${n} = ${n}. Nimm die 1, aber nicht ${n}.`,
      ), { ...teilerKit(n), why: `Ein echter Teiler von ${n} teilt ${n} ohne Rest und ist kleiner als ${n}.`, missing: "Es fehlt noch mindestens ein echter Teiler. Gehe die Teilerpaare noch einmal durch.", row: 1 }, [
        L("Teilerpaare suchen", `Suche alle Paare a · b = ${n}.`, divisors(n).filter((d) => d * d <= n).map((d) => `${d} · ${fmt(n / d)} = ${fmt(n)}`)),
        L("Zahl selbst streichen", `Alle Teiler außer ${n} selbst sind echte Teiler.`, [listText(proper)]),
      ]),
      kit({ ...step(
        "Addiere die echten Teiler und entscheide.",
        [text("Summe der echten Teiler: ", num(s, { mistakes: sumMistakes(n, s) })), classifyLine(n, s)],
        `Addiere die echten Teiler von ${n} paarweise, zuerst die großen.`,
        `${sumLine}. ${kindExplain}`,
      ), ...(proper.length >= 3 ? { hintRetry: `Addiere zuerst ${bigPair[0]} + ${bigPair[1]} = ${fmt(bigPair[0] + bigPair[1])}. Zähle dann den nächsten Teiler dazu.` } : {}) }, { ...kindKit, row: 1 }, [
        L("Addieren", "Addiere alle echten Teiler, auch die 1.", [sumLine]),
        L("Vergleichen", `Vergleiche die Summe ${fmt(s)} mit der Zahl ${n}.`, [`${fmt(s)} ${s < n ? "<" : s === n ? "=" : ">"} ${n}`]),
        L("Einordnen", `Kleiner: arm, gleich: vollkommen, größer: reich.${extra}`, [`${n} ist eine ${KIND[kindOf(n, s)]} Zahl.`]),
      ]),
    ],
  };
}

// ===========================================================================
// Streifzug: Primfaktorzerlegung
// ===========================================================================

const omega = (n: number) => primeFactors(n).length;
const distinctPrimes = (n: number) => new Set(primeFactors(n)).size;

/** Potenzschreibweise mit Lücken für die Exponenten (Basen vorgegeben). */
function powGaps(n: number): Inline[] {
  const factors = primeFactors(n);
  const counts = [...new Set(factors)].map((p) => [p, factors.filter((q) => q === p).length] as const);
  const parts: Inline[] = [];
  counts.forEach(([p, e], i) => {
    if (i > 0) parts.push(" · ");
    parts.push(e > 1 ? { pow: { base: p, exp: num(e, { mistakes: [cd(p, "Der Exponent gibt an, wie oft der Faktor vorkommt.", "Die Basis steht schon da. Die kleine Zahl oben zählt, wie oft die Basis als Faktor vorkommt – sie ist nicht die Primzahl selbst.", "Zähle in der Zerlegung, wie oft die Basis als Faktor auftritt.", { tag: "Basis statt Exponent", rule: "Bei einer Potenz gibt der Exponent an, wie oft die Basis als Faktor vorkommt.", short: "Der Exponent zählt die Faktoren." })] }) } } : String(p));
  });
  return parts;
}

/** Teilen durch die kleinste Primzahl, Schritt für Schritt: „60 : 2 = 30“, … */
function divisionChain(n: number): string[] {
  const out: string[] = [];
  let rest = n;
  for (const p of primeFactors(n)) {
    out.push(`${fmt(rest)} : ${p} = ${fmt(rest / p)}`);
    rest /= p;
  }
  return out;
}
const chainLine = (n: number, title = `${n} zerlegen`) => L(title, `Teile immer durch die kleinste passende Primzahl, bis 1 übrig ist.`, [...divisionChain(n), `${fmt(n)} = ${times(primeFactors(n))}`]);
const factorRule = "In der Primfaktorzerlegung stehen nur Primzahlen; ihr Produkt ist die Zahl. Man schreibt sie der Größe nach.";
const factorKit: Kit = { tag: "Primfaktoren", why: "In der Zerlegung darf nur stehen, was eine Primzahl ist, und alle Faktoren zusammen müssen die Zahl ergeben.", rule: factorRule, next: "Teile die Zahl nacheinander durch 2, 3, 5, 7, … und notiere jeden Teiler." };

function primfaktorZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = pick(rng, range(12, 120).filter((x) => omega(x) >= 3));
    const splits = divisors(n).filter((d) => d > 1 && d * d <= n && (!isPrime(d) || !isPrime(n / d)));
    const a = pick(rng, splits);
    const b = n / a;
    const composites = [...new Set([a, b].filter((x) => !isPrime(x)))];
    return {
      intro: [text(`Zerlege ${n} Schritt für Schritt: ${n} = ${a} · ${b}`)],
      steps: [
        kit(step(
          "Zerlege weiter in Primzahlen. Schreibe die kleinste zuerst.",
          composites.map((x) => text(`${x} = `, ...factorGaps(x))),
          `Welche Primzahl teilt ${composites[0]}? Teile weiter, bis nur Primzahlen übrig sind.`,
          composites.map((x) => `${x} = ${times(primeFactors(x))}`).join("; "),
        ), factorKit, [...composites.map((x) => chainLine(x)), L("Ergebnis", "Die Teiler, durch die du geteilt hast, sind die Primfaktoren.", composites.map((x) => `${x} = ${times(primeFactors(x))}`))]),
        kit(step(
          `Schreibe die Primfaktorzerlegung von ${n}. Sortiere der Größe nach.`,
          [text(`${n} = `, ...factorGaps(n))],
          `Führe die Zerlegungen von ${a} und ${b} zusammen. Sortiere die Primfaktoren der Größe nach.`,
          `${n} = ${a} · ${b} = ${times(primeFactors(n))}` + (new Set(primeFactors(n)).size < omega(n) ? ` = ${powText(primeFactors(n))}` : ""),
        ), factorKit, [
          L("Zusammenführen", `Schreibe alle Primfaktoren der Zerlegungen von ${a} und ${b} nebeneinander.`, [`${n} = ${a} · ${b} = ${[a, b].map((x) => (isPrime(x) ? String(x) : `(${times(primeFactors(x))})`)).join(" · ")}`]),
          L("Sortieren", "Ordne die Primfaktoren der Größe nach.", [`${n} = ${times(primeFactors(n))}`]),
        ]),
      ],
    };
  }
  if (level === 2) {
    const n = composite(rng, [2, 2, 2, 3, 3, 3, 5, 5, 7, 11], 3, 7, 100, 999, (x) => primeFactors(x).filter((p) => p >= 11).length <= 1);
    const f = primeFactors(n);
    const main = kit(step(
      `Zerlege ${n} in Primfaktoren. Sortiere der Größe nach.`,
      [text(`${n} = `, ...factorGaps(n))],
      `Beginne mit der kleinsten Primzahl. Teile ${fmt(n)}, solange es ohne Rest geht.`,
      `${n} = ${times(f)}`,
    ), factorKit, [chainLine(n, `${n} in Primfaktoren zerlegen`), L("Ergebnis", "Die Teiler, durch die du geteilt hast, sind die Primfaktoren.", [`${n} = ${times(f)}`])]);
    if (new Set(f).size < f.length && rng() < 0.5) {
      return {
        steps: [main, kit(step("Schreibe die Primfaktorzerlegung mit Potenzen.", [text(`${n} = `, ...powGaps(n))], `Zähle bei ${n}, wie oft jeder Primfaktor vorkommt.`, `${n} = ${powText(f)}`),
          { tag: "Potenz", why: "Der Exponent gibt an, wie oft ein Primfaktor in der Zerlegung vorkommt.", rule: "Ein Produkt aus gleichen Faktoren schreibt man als Potenz: 2 · 2 · 2 = 2³.", next: "Zähle in der Zerlegung aus Schritt 1, wie oft der Primfaktor steht." },
          [L("Faktoren zählen", "Zähle für jeden Primfaktor, wie oft er in der Zerlegung vorkommt.", [`${times(f)}`]), L("Potenz schreiben", "Schreibe die Anzahl als Exponenten.", [`${n} = ${powText(f)}`])])],
      };
    }
    return { steps: [main] };
  }
  const n = composite(rng, [2, 3, 5, 7], 4, 6, 120, 720, (x) => divisors(x).filter((d) => d > 1 && d * d <= x).length >= 4);
  const f = primeFactors(n);
  if (rng() < 0.5) {
    const names = sample(rng, NAMES, 3);
    const starts = sample(rng, divisors(n).filter((d) => d > 1 && d * d <= n), 3).sort((x, y) => x - y);
    return {
      intro: [text(`${and(names)} zerlegen ${n} in Primfaktoren. Sie beginnen unterschiedlich.`)],
      steps: [
        kit(step(
          "Ergänze die Startzerlegungen.",
          starts.map((d, i) => text(`${names[i]}: ${n} = ${d} · `, num(n / d, { mistakes: [cd(n - d, "Hier wird multipliziert, nicht subtrahiert.", "Die Zerlegung „Zahl = Faktor · ?“ heißt: Der Faktor mal eine Zahl ergibt die Ausgangszahl. Ein Unterschied passt nicht zu einem Produkt.", "Teile die Ausgangszahl durch den vorgegebenen Faktor: Das ist der zweite Faktor.", { tag: "subtrahiert statt geteilt", rule: "Bei a · b = n ist b = n : a.", row: i })] }))),
          `Teile ${n} durch den ersten Faktor. Notiere den Quotienten.`,
          starts.map((d) => `${n} = ${d} · ${n / d}`).join("; "),
        ), { tag: "Startzerlegung", why: "Der zweite Faktor ergibt sich durch Teilen: Zahl : erster Faktor.", rule: "Bei a · b = n ist b = n : a.", next: "Teile die Zahl durch den vorgegebenen ersten Faktor." }, starts.map((d, i) => L(names[i], `Teile ${n} durch ${d}.`, [`${n} : ${d} = ${n / d}`, `${n} = ${d} · ${n / d}`]))),
        kit(step(
          "Alle drei zerlegen weiter. Welche Primfaktorzerlegung erhalten sie?",
          [text(`${n} = `, ...factorGaps(n))],
          `Zerlege ${starts[0]} weiter, bis nur Primzahlen übrig sind. Sortiere der Größe nach.`,
          `Alle erhalten ${n} = ${times(f)}. Egal, wie man beginnt – die Primfaktorzerlegung ist immer dieselbe.`,
        ), factorKit, [chainLine(n, `${n} weiter zerlegen`), L("Vergleich", "Egal, wie man beginnt: Die Primfaktorzerlegung ist immer dieselbe.", [`${n} = ${times(f)}`])]),
      ],
    };
  }
  // falsche Zerlegungen erkennen
  const sorted = (list: number[]) => [...list].sort((x, y) => x - y);
  type Wrong = { text: string; why: string; message: string };
  const wrongs: Wrong[] = [];
  const i = f.findIndex((p, k) => k + 1 < f.length && !isPrime(p * f[k + 1]));
  if (i >= 0) {
    const merged = sorted([...f.slice(0, i), f[i] * f[i + 1], ...f.slice(i + 2)]);
    wrongs.push({ text: times(merged), why: `${f[i] * f[i + 1]} ist keine Primzahl`, message: "Sind in dieser Zeile alle Faktoren Primzahlen?" });
  }
  const drop = randInt(rng, 0, f.length - 1);
  const missing = f.filter((_, k) => k !== drop);
  wrongs.push({ text: times(missing), why: `das Produkt ist ${product(missing)}`, message: `Multipliziere die Faktoren dieser Zeile. Ergibt das ${n}?` });
  wrongs.push({ text: "1 · " + times(f), why: "1 ist keine Primzahl", message: "Gehört die 1 in eine Primfaktorzerlegung?" });
  const extra = sorted([...f, pick(rng, [2, 3])]);
  wrongs.push({ text: times(extra), why: `das Produkt ist ${product(extra)}`, message: `Multipliziere die Faktoren dieser Zeile. Ergibt das ${n}?` });
  const swapAt = randInt(rng, 0, f.length - 1);
  const swapped = sorted(f.map((p, k) => (k === swapAt ? (p === 2 ? 3 : p === 3 ? 5 : p === 5 ? 7 : 11) : p)));
  wrongs.push({ text: times(swapped), why: `das Produkt ist ${product(swapped)}`, message: `Multipliziere die Faktoren dieser Zeile. Ergibt das ${n}?` });
  const picked = sample(rng, wrongs.filter((w) => w.text !== times(f)), 3);
  return {
    steps: [kit(step2(
      `Welche Zeile ist die Primfaktorzerlegung von ${n}?`,
      [cardsFor(choice(rng, times(f), picked.map((w) => w.text)), (option) => {
        const w = picked.find((item) => item.text === option);
        return { message: w?.message ?? "Prüfe die Zeile noch einmal.", why: w ? (w.why.startsWith("das Produkt") ? `In dieser Zeile ${w.why.replace("das Produkt ist", "ist das Produkt der Faktoren")}, nicht ${n}.` : `In dieser Zeile stimmt etwas nicht: ${w.why}.`) : "Die Zeile erfüllt nicht beide Bedingungen.", tag: w?.why === "1 ist keine Primzahl" ? "1 als Faktor" : w?.why.endsWith("keine Primzahl") ? "nicht nur Primzahlen" : "Produkt stimmt nicht", next: "Prüfe zwei Dinge: Sind alle Faktoren Primzahlen? Ergibt das Produkt die Zahl?", short: w ? `${w.why}.` : undefined };
      })],
      `Prüfe bei ${n} zwei Dinge: Sind alle Faktoren Primzahlen? Ergibt das Produkt wirklich ${n}?`,
      `${n} = ${times(f)}. Falsch: ` + picked.map((w) => `${w.text} (${w.why})`).join(", "),
      `Nimm zuerst die Zeile „${picked[0].text}“. ${picked[0].why.charAt(0).toUpperCase() + picked[0].why.slice(1)}.`,
    ), { ...factorKit, why: "Die richtige Zeile muss aus lauter Primzahlen bestehen, und ihr Produkt muss die Zahl ergeben.", next: "Prüfe zwei Dinge: Sind alle Faktoren Primzahlen? Ergibt das Produkt die Zahl?", row: 1 }, [
      L("Zwei Bedingungen", "Die richtige Zeile enthält nur Primzahlen, und das Produkt ist die Zahl.", [`${n} = ${times(f)}`]),
      L("Falsche Zeilen", "Bei den anderen Zeilen ist eine Bedingung verletzt.", picked.map((w) => `${w.text}: ${w.why}`)),
    ])],
  };
}

// primfaktor-teiler ---------------------------------------------------------

/** Nicht-Teiler, die wie Teiler aussehen: Produkt mit einem Primfaktor zu viel oder einer fremden Primzahl. */
function fakeDivisors(rng: Rng, n: number, count: number): number[] {
  const divs = divisors(n);
  const pool = [...new Set(divs.flatMap((d) => [2, 3, 5, 7].map((p) => d * p)))].filter((x) => n % x !== 0 && x < n);
  const picked = sample(rng, pool, count);
  return picked.length >= count ? picked : [...new Set([...picked, ...nonDivisors(rng, n, count)])].slice(0, count);
}

function subProducts(n: number): { factors: number[]; value: number }[] {
  const f = primeFactors(n);
  const counts = [...new Set(f)].map((p) => [p, f.filter((q) => q === p).length] as const);
  let combos: number[][] = [[]];
  for (const [p, e] of counts) combos = combos.flatMap((c) => range(0, e).map((k) => [...c, ...Array(k).fill(p)]));
  return combos.filter((c) => c.length >= 2).map((c) => ({ factors: c, value: product(c) })).sort((a, b) => a.value - b.value);
}

function primfaktorTeiler(level: Level, rng: Rng): Draft {
  const n = level === 1
    ? pick(rng, range(8, 99).filter((x) => omega(x) === 3))
    : level === 2
      ? pick(rng, range(24, 150).filter((x) => omega(x) >= 3 && omega(x) <= 4 && distinctPrimes(x) >= 2 && divisors(x).length <= 12))
      : pick(rng, range(40, 210).filter((x) => divisors(x).length >= 6 && divisors(x).length <= 12 && omega(x) >= 3));
  const f = primeFactors(n);
  const divs = divisors(n);
  const fakeCount = level === 1 ? randInt(rng, 3, 5) : Math.max(3, Math.min(5, 13 - divs.length));
  const fakes = fakeDivisors(rng, n, Math.max(3, Math.min(fakeCount, 13 - divs.length)));
  const fakeCard = (option: string): Omit<SelMistake, "option"> => {
    const x = digitsOf(option);
    const fx = primeFactors(x);
    const over = [...new Set(fx)].find((p) => fx.filter((q) => q === p).length > f.filter((q) => q === p).length);
    const have = over === undefined ? 0 : f.filter((q) => q === over).length;
    return {
      message: `Lässt sich ${option} aus den Primfaktoren von ${n} zusammensetzen?`,
      why: over === undefined ? `${option} = ${times(fx)} passt nicht zu den Primfaktoren von ${n}.` : `${option} = ${times(fx)}. In ${n} = ${times(f)} kommt der Faktor ${over} ${have === 0 ? "gar nicht" : have === 1 ? "nur einmal" : `nur ${have}-mal`} vor.`,
      tag: "kein Teiler", next: `Zerlege ${option} in Primfaktoren und prüfe, ob alle Faktoren auch in der Zerlegung von ${n} stehen.`, row: 0, short: `${option} = ${times(fx)} passt nicht zu ${times(f)}.`,
    };
  };
  const divKit: Kit = { tag: "kein Teiler", why: `Ein Teiler von ${n} setzt sich nur aus den Primfaktoren von ${n} zusammen, jeden höchstens so oft, wie er vorkommt.`, rule: "Die Teiler einer Zahl sind 1 und alle Produkte, die man aus ihren Primfaktoren bilden kann.", next: "Bilde systematisch Produkte aus den Primfaktoren und prüfe unklare Zahlen mit einer Division.", row: 0, missing: "Es fehlt noch mindestens ein Teiler. Bilde alle Produkte aus den Primfaktoren und denke an Eins und die Zahl selbst." };
  const divWorked = [
    L("Primfaktoren nutzen", `Teiler sind 1 und alle Produkte aus den Primfaktoren von ${n} (${times(f)}), jeder Faktor höchstens so oft, wie er vorkommt.`, subProducts(n).map((s) => `${times(s.factors)} = ${s.value}`)),
    L("Teiler aufschreiben", "Zusammen mit der 1 sind das alle Teiler.", [listText(divs)]),
  ];
  const choiceRetry = `Multipliziere zuerst die beiden kleinsten Primfaktoren: ${f[0]} · ${f[1]} = ${fmt(f[0] * f[1])}. Bilde dann weitere Produkte.`;
  const choiceStep = (hint: string) => kit(step2(
    `Wähle alle Teiler von ${n} aus.`,
    [cardsFor(numberChoice(rng, divs, fakes), fakeCard)],
    hint,
    `${n} = ${times(f)} → Teiler: ${listText(divs)}`,
    choiceRetry,
  ), divKit, divWorked);
  if (level === 1) {
    const subs = subProducts(n);
    return {
      intro: [text(`Die Primfaktorzerlegung ist ${n} = ${times(f)}.`)],
      steps: [
        kit(step(
          "Bilde alle Produkte aus den Primfaktoren.",
          subs.map((s, index) => text(`${times(s.factors)} = `, num(s.value, { mistakes: [cd(s.factors.reduce((a, b) => a + b, 0), "Hier wird addiert, nicht multipliziert.", "Das Zeichen · bedeutet malnehmen. Die Summe der Faktoren ist ein ganz anderer Wert.", "Multipliziere die Faktoren von links nach rechts, immer zwei auf einmal.", { tag: "addiert", rule: "Ein Produkt entsteht durch Malnehmen der Faktoren.", row: index })] }))),
          `Multipliziere die Faktoren der ersten Zeile: ${times(subs[0].factors)}.`,
          subs.map((s) => `${times(s.factors)} = ${s.value}`).join("; "),
        ), { tag: "Produkt", why: "Bei jeder Zeile werden die Faktoren miteinander multipliziert.", rule: "Ein Produkt entsteht durch Malnehmen der Faktoren.", next: "Multipliziere die Faktoren von links nach rechts, immer zwei auf einmal." },
        subs.map((s) => L(times(s.factors), "Multipliziere von links nach rechts.", s.factors.slice(1).map((factor, i) => `${fmt(product(s.factors.slice(0, i + 1)))} · ${factor} = ${fmt(product(s.factors.slice(0, i + 2)))}`)))),
        choiceStep(`Teiler sind 1, die Primfaktoren ${and([...new Set(f)].map(String))} und die Produkte aus Schritt 1.`),
      ],
    };
  }
  if (level === 2) return { intro: [text(`Die Primfaktorzerlegung ist ${n} = ${times(f)}.`)], steps: [choiceStep(`Welche Teiler kannst du aus ${times(f)} bilden? Denke an die 1 und an ${n} selbst.`)] };
  return {
    steps: [
      kit(step(`Zerlege ${n} in Primfaktoren. Sortiere der Größe nach.`, [text(`${n} = `, ...factorGaps(n))], `Teile ${n} so oft wie möglich durch 2, dann durch 3 und 5, danach durch die nächste Primzahl.`, `${n} = ${times(f)}`), factorKit, [chainLine(n, `${n} in Primfaktoren zerlegen`), L("Ergebnis", "Die Teiler, durch die du geteilt hast, sind die Primfaktoren.", [`${n} = ${times(f)}`])]),
      choiceStep(`Bilde aus den Primfaktoren von ${n} Produkte. Beginne mit zwei Faktoren und nimm dann je einen dazu.`),
    ],
  };
}

// primfaktor-produkt-quotient -----------------------------------------------

function primfaktorProduktQuotient(level: Level, rng: Rng): Draft {
  const composites = range(4, 30).filter((x) => !isPrime(x));
  const merge = (a: number, b: number) => [...primeFactors(a), ...primeFactors(b)].sort((x, y) => x - y);
  const decomp = (x: number) => `${x} = ${times(primeFactors(x))}`;
  const pqRule = "Beim Multiplizieren kommen die Primfaktoren beider Zahlen zusammen, beim Dividieren fallen die Primfaktoren des Teilers weg.";
  const pqKit: Kit = { tag: "Primfaktoren zusammenführen", why: "Die Primfaktorzerlegung eines Produkts besteht aus allen Primfaktoren der beiden Faktoren zusammen.", rule: pqRule, next: "Schreibe die Primfaktoren beider Zahlen nebeneinander und sortiere sie der Größe nach." };
  if (level === 1) {
    let a = 4;
    let b = 6;
    for (let attempt = 0; attempt < 100; attempt++) {
      a = pick(rng, composites);
      b = pick(rng, composites);
      if (a !== b && a * b <= 400 && omega(a * b) >= 3) break;
    }
    const p = a * b;
    return {
      intro: [text(`${a} = ${times(primeFactors(a))}`), text(`${b} = ${times(primeFactors(b))}`)],
      steps: [
        kit(step(
          `Gib die Primfaktorzerlegung von ${a} · ${b} an. Sortiere der Größe nach.`,
          [text(`${a} · ${b} = `, ...factorGaps(p))],
          `Beim Multiplizieren kommen alle Primfaktoren von ${a} und von ${b} zusammen.`,
          `${a} · ${b} = (${times(primeFactors(a))}) · (${times(primeFactors(b))}) = ${times(primeFactors(p))}`,
        ), pqKit, [
          L("Zerlegungen einsetzen", `Ersetze ${a} und ${b} durch ihre Primfaktorzerlegungen.`, [`${a} · ${b} = (${times(primeFactors(a))}) · (${times(primeFactors(b))})`]),
          L("Zusammenführen und sortieren", "Lasse die Klammern weg und ordne alle Primfaktoren der Größe nach.", [`${a} · ${b} = ${times(merge(a, b))}`]),
        ]),
        kit(step("Berechne das Produkt.", [text(`${a} · ${b} = `, num(p, { mistakes: [cd(a + b, "Hier wird addiert, nicht multipliziert.", "Das Zeichen · bedeutet malnehmen. Die Summe der beiden Zahlen ist ein ganz anderer Wert.", "Multipliziere die beiden Zahlen, zum Beispiel schriftlich oder mit der Zerlegung einer Zahl.", { tag: "addiert", rule: "Ein Produkt entsteht durch Malnehmen der Faktoren.", row: 0 })] }))], `Multipliziere die Primfaktoren aus Schritt 1. Ergibt ihr Produkt ${a} · ${b}?`, `${a} · ${b} = ${p}`),
          { tag: "Produkt", why: "Gesucht ist das Ergebnis der Multiplikation, nicht die Summe.", rule: "Ein Produkt entsteht durch Malnehmen der Faktoren.", next: "Multipliziere die beiden Zahlen." },
          [L("Multiplizieren", `Rechne ${a} · ${b}.`, [`${a} · ${b} = ${p}`]), L("Probe", "Die Primfaktoren aus Schritt 1 multipliziert ergeben dieselbe Zahl.", [`${times(merge(a, b))} = ${p}`])]),
      ],
    };
  }
  if (level === 2) {
    let a = 60;
    let b = 6;
    for (let attempt = 0; attempt < 200; attempt++) {
      b = pick(rng, composites.filter((x) => x <= 20));
      const q = pick(rng, range(4, 40).filter((x) => omega(x) >= 2));
      a = b * q;
      if (a <= 480) break;
    }
    const q = a / b;
    return {
      intro: [text(`${a} = ${times(primeFactors(a))}`), text(`${b} = ${times(primeFactors(b))}`)],
      steps: [
        kit(step(
          `Gib die Primfaktorzerlegung von ${a} : ${b} an. Sortiere der Größe nach.`,
          [text(`${a} : ${b} = `, ...factorGaps(q))],
          `Beim Dividieren fallen die Primfaktoren von ${b} aus der Zerlegung von ${a} weg.`,
          `Streiche ${times(primeFactors(b))} aus ${times(primeFactors(a))}. Übrig bleibt ${times(primeFactors(q))}.`,
        ), { ...pqKit, why: "Die Zerlegung des Quotienten besteht aus den Primfaktoren, die nach dem Wegstreichen der Primfaktoren des Teilers übrig bleiben.", next: `Streiche in der Zerlegung von ${a} die Primfaktoren von ${b} weg.` }, [
          L("Zerlegungen aufschreiben", `Schreibe ${a} und ${b} als Produkt ihrer Primfaktoren.`, [decomp(a), decomp(b)]),
          L("Wegstreichen", `Streiche aus der Zerlegung von ${a} die Primfaktoren von ${b}.`, [`${a} : ${b} = (${times(primeFactors(a))}) : (${times(primeFactors(b))})`]),
          L("Übrige Faktoren", "Die übrigen Primfaktoren sind schon sortiert.", [`${a} : ${b} = ${times(primeFactors(q))}`]),
        ]),
        kit(step("Berechne den Quotienten.", [text(`${a} : ${b} = `, num(q, { mistakes: [cd(a - b, "Hier wird dividiert, nicht subtrahiert.", "Das Zeichen : bedeutet teilen. Der Unterschied der beiden Zahlen ist ein ganz anderer Wert.", "Multipliziere die übrig gebliebenen Primfaktoren aus Schritt 1.", { tag: "subtrahiert", rule: "Ein Quotient a : b sagt, wie oft b in a passt.", row: 0 })] }))], `Multipliziere die Primfaktoren, die von ${a} nach dem Streichen übrig bleiben.`, `${a} : ${b} = ${times(primeFactors(q))} = ${q}`),
          { tag: "Quotient", why: "Der Quotient ist das Produkt der übrig gebliebenen Primfaktoren.", rule: "Ein Quotient a : b sagt, wie oft b in a passt.", next: "Multipliziere die übrig gebliebenen Primfaktoren aus Schritt 1." },
          [L("Übrige Faktoren multiplizieren", "Multipliziere die Primfaktoren, die von der Zerlegung des Quotienten bleiben.", [`${times(primeFactors(q))} = ${q}`]), L("Probe", `Der Quotient mal ${b} muss ${a} ergeben.`, [`${q} · ${b} = ${a}`])]),
      ],
    };
  }
  if (rng() < 0.5) {
    const twoDigit = range(12, 99).filter((x) => !isPrime(x) && Math.max(...primeFactors(x)) <= 13);
    const a = pick(rng, twoDigit);
    let b = pick(rng, twoDigit);
    if (b === a) b = a === 12 ? 15 : 12;
    return {
      steps: [kit(step(
        `Gib die Primfaktorzerlegung von ${a} · ${b} an, ohne das Produkt auszurechnen.`,
        [text(`${a} · ${b} = `, ...factorGaps(a * b))],
        `Zerlege ${a} und ${b} einzeln. Dann sammle alle Primfaktoren und sortiere sie.`,
        `${a} = ${times(primeFactors(a))}, ${b} = ${times(primeFactors(b))} → ${a} · ${b} = ${times(primeFactors(a * b))}`,
      ), pqKit, [
        chainLine(a, `${a} zerlegen`), chainLine(b, `${b} zerlegen`),
        L("Zusammenführen und sortieren", "Sammle alle Primfaktoren und ordne sie der Größe nach.", [`${a} · ${b} = ${times(merge(a, b))}`]),
      ])],
    };
  }
  const multiset = pick(rng, [[2, 2, 3, 5, 7], [2, 3, 3, 5, 7], [2, 2, 2, 3, 5], [2, 2, 3, 3, 5], [2, 3, 5, 5, 7], [2, 2, 3, 7, 7], [2, 2, 3, 3, 7], [2, 3, 5, 7, 11], [2, 2, 5, 5, 3]].map((m) => [...m].sort((x, y) => x - y)));
  const N = product(multiset);
  const pairs = divisors(N).filter((x) => x >= 4 && x * x <= N && N / x >= 4 && !isPrime(x) && !isPrime(N / x)).map((x) => [x, N / x] as const);
  const correct = sample(rng, pairs, Math.min(pairs.length, randInt(rng, 2, 3)));
  const wrong: string[] = [];
  for (const [x, y] of shuffle(rng, pairs)) {
    for (const [u, v] of [[x * 2, y], [x, y * 3], [x / 2, y], [x, y / 5], [x + 1, y]] as [number, number][]) {
      if (Number.isInteger(u) && Number.isInteger(v) && u > 1 && v > 1 && u * v !== N) wrong.push(`${u} · ${v}`);
    }
  }
  const wrongPicked = sample(rng, [...new Set(wrong)], 6 - correct.length);
  const retryProduct = wrongPicked.find((w) => w.split(" · ").some((x) => !isPrime(Number(x)))) ?? wrongPicked[0];
  const retryFactor = retryProduct.split(" · ").map(Number).find((x) => !isPrime(x)) ?? Number(retryProduct.split(" · ")[0]);
  return {
    steps: [kit(step2(
      `Welche Produkte haben die Primfaktorzerlegung ${times(multiset)}? Wähle alle aus.`,
      [cardsFor(multiChoice(rng, correct.map(([x, y]) => `${x} · ${y}`), wrongPicked), (option) => {
        const [u, v] = option.split(" · ").map(Number);
        const got = merge(u, v);
        return { message: `Zerlege beide Faktoren von „${option}“ und vergleiche mit ${times(multiset)}.`, why: `${option} hat die Primfaktoren ${times(got)}. Das ist nicht ${times(multiset)}.`, tag: "andere Primfaktoren", next: "Zerlege beide Faktoren in Primfaktoren, sortiere alle und vergleiche mit der vorgegebenen Zerlegung.", row: 0, short: `${option} = ${times(got)}.` };
      })],
      `Schreibe die Primfaktoren beider Faktoren untereinander und vergleiche mit ${times(multiset)}.`,
      correct.map(([x, y]) => `${x} · ${y} = ${times(primeFactors(x))} · ${times(primeFactors(y))}`).join("; ") + ` (alle = ${N})`,
      `Zerlege zuerst ${retryFactor} aus „${retryProduct}“: ${retryFactor} = ${times(primeFactors(retryFactor))}. Vergleiche dann mit der Vorgabe.`,
    ), { ...pqKit, why: "Ein Produkt passt nur, wenn alle Primfaktoren seiner beiden Faktoren zusammen genau die vorgegebene Zerlegung ergeben.", next: "Zerlege beide Faktoren in Primfaktoren und vergleiche mit der vorgegebenen Zerlegung.", row: 0, missing: "Es fehlt noch mindestens ein passendes Produkt. Zerlege jede Zeile in Primfaktoren." }, [
      L("Faktoren zerlegen", "Zerlege bei jeder Zeile beide Faktoren in Primfaktoren.", [...correct.map(([x, y]) => `${x} · ${y} = ${times(merge(x, y))}`), ...wrongPicked.map((w) => { const [u, v] = w.split(" · ").map(Number); return `${w} = ${times(merge(u, v))}`; })]),
      L("Vergleichen", `Es passen nur die Zeilen mit den Primfaktoren ${times(multiset)}.`, correct.map(([x, y]) => `${x} · ${y}`)),
    ])],
  };
}

// ===========================================================================
// Streifzug: Gemeinsame Teiler – gemeinsame Vielfache
// ===========================================================================

const T = (values: readonly number[]) => values.map(fmt).join("; ");

function ggtMistakes(values: readonly number[], g: number, primes = true): Mistake[] {
  const common = divisors(g).filter((d) => d < g);
  const smallest = Math.min(...values);
  const notDivided = values.find((v) => v % smallest !== 0);
  const rule = primes
    ? "Der ggT ist der größte Teiler, der alle Zahlen ohne Rest teilt. Man findet ihn über die Primfaktoren, die in allen Zerlegungen vorkommen."
    : "Der ggT ist der größte Teiler, der alle Zahlen ohne Rest teilt. Er ist höchstens so groß wie die kleinste der Zahlen.";
  return [
    cd(lcmAll(values), primes ? "Das ist das kgV. Für den ggT nimmst du nur die Primfaktoren, die in allen Zerlegungen vorkommen." : "Das ist das kgV. Der ggT ist ein Teiler, also nicht größer als die kleinste Zahl.", "Das kgV ist ein gemeinsames Vielfaches und darum mindestens so groß wie die größte Zahl. Ein Teiler kann aber nie größer sein als die kleinste Zahl.", primes ? "Markiere in den Zerlegungen nur die Primfaktoren, die in allen Zeilen vorkommen, und multipliziere sie." : "Suche unter den Teilern der kleinsten Zahl den größten, der auch die anderen Zahlen teilt.", { tag: "kgV statt ggT", rule, row: 1 }),
    ...common.filter((d) => d > 1).map((d) => cd(d, "Das ist ein gemeinsamer Teiler – aber nicht der größte.", "Dieser Wert teilt alle Zahlen, aber es gibt einen größeren gemeinsamen Teiler." + (primes ? " Es fehlt mindestens ein gemeinsamer Primfaktor." : ""), primes ? "Prüfe, ob du in den Zerlegungen noch weitere gemeinsame Primfaktoren findest, und multipliziere alle." : "Prüfe, ob ein größerer Teiler der kleinsten Zahl auch die anderen Zahlen teilt.", { tag: "nicht der größte", rule, row: 1, short: `${d} ist ein gemeinsamer Teiler, aber nicht der größte.` })),
    ...(g > 1 ? [cd(1, "Die Zahlen haben noch einen größeren gemeinsamen Teiler.", "Die 1 teilt jede Zahl. Sie ist nur dann der ggT, wenn es keinen anderen gemeinsamen Teiler gibt. Hier gibt es einen.", primes ? "Suche einen Primfaktor, der in allen Zerlegungen vorkommt." : "Prüfe größere Teiler der kleinsten Zahl: Teilen sie auch die anderen Zahlen?", { tag: "nur die 1", rule, row: 1, short: "Die Zahlen haben mehr als nur die 1 gemeinsam." })] : []),
    ...(notDivided !== undefined ? [cd(smallest, `${smallest} ist kein Teiler von ${notDivided}.`, "Ein gemeinsamer Teiler muss jede Zahl teilen. Bei einer der Zahlen bleibt bei der Division aber ein Rest.", "Prüfe deinen Kandidaten mit einer Division bei jeder Zahl.", { tag: "nur eine Zahl geprüft", rule, row: 1 })] : []),
  ];
}

function kgvMistakes(values: readonly number[], m: number, primes = true): Mistake[] {
  const prod = product(values);
  const rule = primes
    ? "Das kgV ist das kleinste gemeinsame Vielfache. Man findet es über die Primfaktoren: jeder Primfaktor so oft, wie er in einer Zerlegung höchstens vorkommt."
    : "Das kgV ist das kleinste gemeinsame Vielfache. Es ist mindestens so groß wie die größte der Zahlen.";
  return [
    ...(prod !== m ? [cd(prod, primes ? "Das ist ein gemeinsames Vielfaches – aber nicht das kleinste. Gemeinsame Primfaktoren zählst du nur einmal." : "Das ist ein gemeinsames Vielfaches – aber nicht das kleinste.", "Das Produkt aller Zahlen ist immer ein gemeinsames Vielfaches. Es ist aber zu groß, wenn Primfaktoren in mehreren Zahlen vorkommen: Sie stecken dann doppelt darin.", primes ? "Nimm jede Spalte der Primfaktortabelle nur einmal und multipliziere." : "Gehe die Vielfachen der größten Zahl der Reihe nach durch, bis eines auch durch die anderen Zahlen teilbar ist.", { tag: "Produkt statt kgV", rule, row: 1 })] : []),
    cd(2 * m, "Das ist ein gemeinsames Vielfaches – aber nicht das kleinste.", "Deine Zahl kommt in allen Vielfachenreihen vor. Es gibt aber ein kleineres gemeinsames Vielfaches.", "Prüfe, ob schon eine kleinere Zahl in allen Vielfachenreihen vorkommt.", { tag: "nicht das kleinste", rule, row: 1 }),
    cd(gcdAll(values), "Das ist der ggT. Gesucht ist das kleinste gemeinsame Vielfache.", "Der ggT ist ein Teiler und höchstens so groß wie die kleinste Zahl. Ein gemeinsames Vielfaches ist mindestens so groß wie die größte Zahl.", primes ? "Nimm jeden Primfaktor so oft, wie er in einer Zerlegung höchstens vorkommt, und multipliziere." : "Gehe die Vielfachen der größten Zahl durch, bis eines auch durch die anderen Zahlen teilbar ist.", { tag: "ggT statt kgV", rule, row: 1 }),
    cd(values.reduce((a, b) => a + b, 0), "Du hast addiert. Gesucht ist ein gemeinsames Vielfaches.", "Ein gemeinsames Vielfaches ist durch jede der Zahlen ohne Rest teilbar. Die Summe der Zahlen ist das in der Regel nicht.", "Schreibe die Vielfachen auf oder nutze die Primfaktoren.", { tag: "addiert", rule, row: 1 }),
  ];
}

function factorPair(rng: Rng, max: number, needCommon: boolean): [number, number] {
  for (let attempt = 0; attempt < 300; attempt++) {
    const a = composite(rng, [2, 3, 5, 7, 11], 2, 5, 12, max);
    const b = composite(rng, [2, 3, 5, 7, 11], 2, 5, 12, max);
    if (a === b || a % b === 0 || b % a === 0) continue;
    if (needCommon && gcd(a, b) === 1) continue;
    if (!needCommon && gcd(a, b) !== 1) continue;
    return [a, b];
  }
  return [24, 60];
}

function ggtExplain(values: readonly number[]): string {
  const g = gcdAll(values);
  if (g === 1) return `Es gibt keinen gemeinsamen Primfaktor, also ggT(${T(values)}) = 1. Die Zahlen sind teilerfremd.`;
  const f = primeFactors(g);
  return f.length === 1 ? `Gemeinsamer Primfaktor: ${g}. Also ggT(${T(values)}) = ${g}.` : `Gemeinsame Primfaktoren: ${times(f)} = ${g}. Also ggT(${T(values)}) = ${g}.`;
}

const ggtRule = "Der ggT ist der größte Teiler, der alle Zahlen ohne Rest teilt.";
const ggtKit: Kit = { tag: "ggT bestimmen", why: "Gesucht ist die größte Zahl, die alle Zahlen ohne Rest teilt.", rule: ggtRule, next: "Zerlege die Zahlen in Primfaktoren und multipliziere die Primfaktoren, die in allen Zerlegungen vorkommen.", row: 1 };
const ggtKitList: Kit = { ...ggtKit, next: "Suche unter den Teilern der kleineren Zahl den größten, der auch die andere Zahl teilt." };
const kgvRule = "Das kgV ist die kleinste Zahl, die in allen Vielfachenreihen vorkommt.";
const kgvKit: Kit = { tag: "kgV bestimmen", why: "Gesucht ist die kleinste Zahl, die durch alle Zahlen ohne Rest teilbar ist.", rule: kgvRule, next: "Zerlege die Zahlen in Primfaktoren und nimm jeden Primfaktor so oft, wie er in einer Zerlegung höchstens vorkommt.", row: 1 };
const kgvKitList: Kit = { ...kgvKit, next: "Gehe die Vielfachen der größeren Zahl durch, bis eines auch durch die kleinere teilbar ist." };
const decompLine = (x: number) => `${fmt(x)} = ${times(primeFactors(x))}`;
/** Lösungsweg über die Primfaktoren */
function ggtWorked(values: readonly number[]): WorkedLine[] {
  const g = gcdAll(values);
  return [
    L("Zerlegen", "Zerlege jede Zahl in Primfaktoren.", values.map(decompLine)),
    L("Gemeinsame Primfaktoren", "Suche die Primfaktoren, die in allen Zerlegungen vorkommen.", [g === 1 ? "Kein gemeinsamer Primfaktor" : times(primeFactors(g))]),
    L("Multiplizieren", g === 1 ? "Ohne gemeinsamen Primfaktor ist der ggT gleich 1. Die Zahlen sind teilerfremd." : "Das Produkt der gemeinsamen Primfaktoren ist der ggT.", [g === 1 ? `ggT(${T(values)}) = 1` : `ggT(${T(values)}) = ${times(primeFactors(g))} = ${g}`]),
  ];
}
function kgvWorked(values: readonly number[]): WorkedLine[] {
  const m = lcmAll(values);
  return [
    L("Zerlegen", "Zerlege jede Zahl in Primfaktoren.", values.map(decompLine)),
    L("Größte Anzahl je Primfaktor", "Nimm jeden Primfaktor so oft, wie er in einer einzelnen Zerlegung höchstens vorkommt.", [times(primeFactors(m))]),
    L("Multiplizieren", "Das Produkt dieser Primfaktoren ist das kgV.", [`kgV(${T(values)}) = ${times(primeFactors(m))} = ${fmt(m)}`]),
  ];
}
/** Lösungsweg für zwei kleine Zahlen ohne Primfaktoren */
const ggtByDivisors = (a: number, b: number): WorkedLine => {
  const small = Math.min(a, b);
  const big = Math.max(a, b);
  const g = gcd(a, b);
  const tries = divisors(small).reverse().filter((d) => d >= g);
  return L(`ggT(${a}; ${b})`, `Gehe die Teiler von ${small} von groß nach klein durch, bis einer auch ${big} teilt.`, [`Teiler von ${small}: ${listText(divisors(small))}`, ...tries.map((d) => (big % d === 0 ? `${divisionText(big, d)} → ggT = ${d}` : `${divisionText(big, d)} → bleibt ein Rest`))]);
};
const kgvByMultiples = (a: number, b: number): WorkedLine => {
  const small = Math.min(a, b);
  const big = Math.max(a, b);
  const m = lcm(a, b);
  const rows = range(1, m / big).map((k) => k * big);
  return L(`kgV(${a}; ${b})`, `Gehe die Vielfachen von ${big} durch, bis eines auch durch ${small} teilbar ist.`, [`Vielfache von ${big}: ${listText(rows)}`, `${divisionText(m, small)} → kgV = ${m}`]);
};

function ggtBestimmen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b] = factorPair(rng, 200, rng() < 0.85);
    const g = gcd(a, b);
    return {
      steps: [kit(step(
        "Bestimme den ggT mithilfe der Primfaktorzerlegungen.",
        [alignedFactors([a, b]), text(`ggT(${a}; ${b}) = `, num(g, { mistakes: ggtMistakes([a, b], g) }))],
        `Welche Primfaktoren stehen bei ${a} und ${b} in beiden Zeilen? Multipliziere sie.`,
        ggtExplain([a, b]),
      ), ggtKit, [
        L("Tabelle ablesen", "Schau, welche Primfaktoren in beiden Zeilen untereinander stehen.", g === 1 ? ["Keine Spalte ist in beiden Zeilen gefüllt"] : [times(primeFactors(g))]),
        ...ggtWorked([a, b]).slice(2),
      ])],
    };
  }
  if (level === 2) {
    if (rng() < 0.3) {
      const pairs: [number, number][] = [];
      const coprimeCount = randInt(rng, 1, 3);
      while (pairs.length < 5) {
        const want = pairs.length < coprimeCount;
        const a = randInt(rng, 4, 30);
        const b = randInt(rng, 4, 30);
        if (a >= b || (gcd(a, b) === 1) !== want || pairs.some(([x, y]) => x === a && y === b)) continue;
        if (want && (a === 1 || isPrime(a) && isPrime(b))) continue;
        pairs.push([a, b]);
      }
      const label = ([a, b]: [number, number]) => `${a} und ${b}`;
      return {
        steps: [kit(step2(
          "Welche Zahlenpaare sind teilerfremd? Wähle alle aus.",
          [cardsFor(multiChoice(rng, pairs.filter(([a, b]) => gcd(a, b) === 1).map(label), pairs.filter(([a, b]) => gcd(a, b) > 1).map(label)), (option) => {
            const [a, b] = option.split(" und ").map(Number);
            const g = gcd(a, b);
            return { message: `Haben ${a} und ${b} einen gemeinsamen Teiler außer 1?`, why: `${g} teilt ${a} und ${b}. Teilerfremd heißt: Der einzige gemeinsame Teiler ist 1.`, tag: "gemeinsamen Teiler übersehen", next: `Zerlege ${a} und ${b} in Primfaktoren: Kommt ein Primfaktor in beiden vor?`, row: 0, short: `ggT(${a}; ${b}) = ${g}.` };
          })],
          "Teilerfremd heißt: Der einzige gemeinsame Teiler ist 1.",
          pairs.map(([a, b]) => `ggT(${a}; ${b}) = ${gcd(a, b)}`).join("; "),
          `Zerlege zuerst ${pairs[0][0]} und ${pairs[0][1]}: ${times(primeFactors(pairs[0][0]))} und ${times(primeFactors(pairs[0][1]))}. Gibt es einen gemeinsamen Faktor?`,
        ), { tag: "teilerfremd", why: "Zwei Zahlen sind teilerfremd, wenn sie keinen Primfaktor gemeinsam haben, ihr ggT also 1 ist.", rule: "Teilerfremd: Der einzige gemeinsame Teiler ist 1, also ggT = 1.", next: "Zerlege beide Zahlen in Primfaktoren und suche einen gemeinsamen.", row: 0, missing: "Es fehlt noch mindestens ein teilerfremdes Paar. Prüfe jedes Paar auf gemeinsame Primfaktoren." }, [
          L("ggT bestimmen", "Bestimme bei jedem Paar den ggT.", pairs.map(([a, b]) => `ggT(${a}; ${b}) = ${gcd(a, b)}`)),
          L("Teilerfremde Paare", "Nur bei ggT = 1 sind die Zahlen teilerfremd.", pairs.filter(([a, b]) => gcd(a, b) === 1).map(label)),
        ])],
      };
    }
    const lines: [number, number][] = [];
    while (lines.length < 2) {
      const g = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 16, 18]);
      const [k1, k2] = sample(rng, range(2, 9), 2);
      if (gcd(k1, k2) !== 1 || g * k1 > 99 || g * k2 > 99 || g * k1 < 10 || g * k2 < 10) continue;
      lines.push(k1 < k2 ? [g * k1, g * k2] : [g * k2, g * k1]);
    }
    const g0 = gcd(lines[0][0], lines[0][1]);
    return {
      steps: [kit({ ...step(
        "Bestimme den größten gemeinsamen Teiler.",
        lines.map(([a, b]) => text(`ggT(${a}; ${b}) = `, num(gcd(a, b), { mistakes: ggtMistakes([a, b], gcd(a, b), false) }))),
        `Schreibe die Teiler von ${lines[0][0]} auf, von groß nach klein. Welcher teilt auch ${lines[0][1]}?`,
        lines.map(([a, b]) => `ggT(${a}; ${b}) = ${gcd(a, b)}`).join("; "),
      ), ...(Math.floor(lines[0][1] / lines[0][0]) !== g0 && lines[0][1] % lines[0][0] !== g0
        ? { hintRetry: `Prüfe zuerst, ob ${lines[0][0]} ${lines[0][1]} teilt: ${divisionText(lines[0][1], lines[0][0])}. Gehe dann zu den kleineren Teilern.` }
        : {}) }, { ...ggtKitList, row: 0 }, lines.map(([a, b]) => ggtByDivisors(a, b)))],
    };
  }
  if (rng() < 0.5) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const g = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15]);
      const ks = sample(rng, range(2, 13), 3);
      if (gcdAll(ks) !== 1 || ks.some((k) => g * k > 150)) continue;
      const values = ks.map((k) => g * k).sort((x, y) => x - y);
      return {
        steps: [kit({ ...step(
          "Bestimme den größten gemeinsamen Teiler der drei Zahlen.",
          [text(`ggT(${T(values)}) = `, num(g, { mistakes: ggtMistakes(values, g) }))],
          `Zerlege ${T(values)} in Primfaktoren. Welche kommen in allen drei Zeilen vor?`,
          values.map((v) => `${v} = ${times(primeFactors(v))}`).join("; ") + ` → ggT = ${g}`,
        ), ...(isPrime(g) ? {} : { hintRetry: `Zerlege zuerst ${values[0]}: ${times(primeFactors(values[0]))}. Suche dann gleiche Faktoren in den anderen Zeilen.` }) }, ggtKit, ggtWorked(values))],
      };
    }
  }
  const g = pick(rng, [6, 8, 9, 10, 12, 14, 15, 18, 20, 21, 24, 25, 28, 30, 35, 36, 40, 45]);
  let [k1, k2] = [3, 5];
  for (let attempt = 0; attempt < 100; attempt++) {
    [k1, k2] = sample(rng, range(2, 20), 2);
    if (gcd(k1, k2) === 1 && g * k1 >= 100 && g * k2 >= 100 && g * k1 <= 500 && g * k2 <= 500) break;
  }
  const values = [g * Math.min(k1, k2), g * Math.max(k1, k2)];
  return {
    steps: [kit(step2(
      "Bestimme den größten gemeinsamen Teiler.",
      [text(`ggT(${T(values)}) = `, num(gcdAll(values), { mistakes: ggtMistakes(values, gcdAll(values)) }))],
      `Zerlege ${T(values)} in Primfaktoren. Schreibe gleiche Primfaktoren untereinander.`,
      values.map((v) => `${v} = ${times(primeFactors(v))}`).join("; ") + ` → ggT = ${times(primeFactors(gcdAll(values)))} = ${gcdAll(values)}`,
      `Zerlege zuerst ${values[0]}: ${times(primeFactors(values[0]))}. Suche dann gleiche Faktoren in der zweiten Zeile.`,
    ), ggtKit, ggtWorked(values))],
  };
}

function kgvBestimmen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let [a, b] = factorPair(rng, 100, true);
    for (let i = 0; i < 20 && lcm(a, b) > 1000; i++) [a, b] = factorPair(rng, 100, true);
    const m = lcm(a, b);
    return {
      steps: [kit(step(
        "Bestimme das kgV mithilfe der Primfaktorzerlegungen.",
        [alignedFactors([a, b]), text(`kgV(${a}; ${b}) = `, num(m, { mistakes: kgvMistakes([a, b], m) }))],
        `Nimm bei ${a} und ${b} jede Spalte der Tabelle genau einmal, auch die Zahlen, die nur in einer Zeile stehen.`,
        `kgV(${a}; ${b}) = ${times(primeFactors(m))} = ${m}. Gemeinsame Primfaktoren zählen nur einmal.`,
      ), kgvKit, [
        L("Tabelle ablesen", "Jede Spalte der Tabelle zählt genau einmal, auch wenn nur eine Zeile den Primfaktor hat.", [times(primeFactors(m))]),
        ...kgvWorked([a, b]).slice(2),
      ])],
    };
  }
  if (level === 2) {
    const lines: [number, number][] = [];
    while (lines.length < 2) {
      const a = randInt(rng, 3, 25);
      const b = randInt(rng, 3, 25);
      if (a >= b || b % a === 0 || lcm(a, b) > 180 || lines.some(([x, y]) => x === a && y === b)) continue;
      if (lines.length === 0 && gcd(a, b) === 1 && rng() < 0.6) continue;
      lines.push([a, b]);
    }
    return {
      steps: [kit(step2(
        "Bestimme das kleinste gemeinsame Vielfache.",
        lines.map(([a, b]) => text(`kgV(${a}; ${b}) = `, num(lcm(a, b), { mistakes: kgvMistakes([a, b], lcm(a, b), false) }))),
        `Schreibe die Vielfachen von ${lines[0][1]} auf. Welches ist als Erstes auch durch ${lines[0][0]} teilbar?`,
        lines.map(([a, b]) => `kgV(${a}; ${b}) = ${lcm(a, b)}`).join("; "),
        `Prüfe zuerst ${divisionText(lines[0][1], lines[0][0])}. Gehe dann die Vielfachen von ${lines[0][1]} durch.`,
      ), { ...kgvKitList, row: 0 }, lines.map(([a, b]) => kgvByMultiples(a, b)))],
    };
  }
  for (let attempt = 0; attempt < 300; attempt++) {
    const values = sample(rng, range(2, 20), 3).sort((x, y) => x - y);
    const m = lcmAll(values);
    if (m > 360 || m === values[2] || values.some((v, i) => values.some((w, j) => i !== j && w % v === 0 && rng() < 0.7))) continue;
    const g = gcdAll(values);
    const retryValue = values.find((v) => v !== m && !isPrime(v));
    return {
      steps: [
        kit({ ...step(
          "Bestimme das kleinste gemeinsame Vielfache der drei Zahlen.",
          [text(`kgV(${T(values)}) = `, num(m, { mistakes: kgvMistakes(values, m) }))],
          `Zerlege ${T(values)} in Primfaktoren. Nimm jeden so oft, wie er höchstens in einer Zerlegung vorkommt.`,
          values.map((v) => `${v} = ${times(primeFactors(v))}`).join("; ") + ` → kgV = ${times(primeFactors(m))} = ${m}`,
        ), ...(retryValue !== undefined ? { hintRetry: `Zerlege zuerst ${retryValue}: ${times(primeFactors(retryValue))}. Nimm jeden Primfaktor so oft wie in der häufigsten Zerlegung.` } : {}) }, kgvKit, kgvWorked(values)),
        kit(step(
          `Stimmt die Aussage? kgV(${T(values)}) ist ein Vielfaches von ggT(${T(values)}).`,
          [text("Entscheide: ", selWith(TRUE_FALSE, 0, () => ({
            message: `Bestimme zuerst ggT(${T(values)}) und prüfe, ob er ${fmt(m)} ohne Rest teilt.`,
            why: `ggT(${T(values)}) = ${g}. Es gilt ${fmt(m)} = ${fmt(m / g)} · ${fmt(g)}, das kgV enthält den ggT also als Faktor.`,
            tag: "kgV und ggT", next: "Zerlege die Zahlen: Jeder Primfaktor des ggT steckt auch im kgV.", row: 0, short: `Der ggT ${g} teilt das kgV ${m}.`,
          })), ".")],
          `Bestimme den ggT der drei Zahlen und vergleiche ihn mit dem kgV ${fmt(m)}.`,
          `ggT(${T(values)}) = ${g}, kgV(${T(values)}) = ${m} = ${fmt(m / g)} · ${fmt(g)}. Jeder Primfaktor des ggT steckt auch im kgV, also ist das kgV ein Vielfaches des ggT.`,
        ), { tag: "kgV und ggT", why: "Der ggT besteht aus den gemeinsamen Primfaktoren. Jeder davon kommt auch im kgV vor.", rule: "Das kgV ist immer ein Vielfaches des ggT, weil jeder Primfaktor des ggT auch im kgV steckt.", next: "Vergleiche die Primfaktorzerlegungen von ggT und kgV." }, [
          L("ggT bestimmen", "Zerlege die Zahlen und multipliziere die gemeinsamen Primfaktoren.", [`ggT(${T(values)}) = ${times(primeFactors(g))} = ${g}`]),
          L("kgV prüfen", `Das kgV ${fmt(m)} enthält jeden Primfaktor des ggT.`, [`${fmt(m)} = ${fmt(m / g)} · ${fmt(g)}`]),
        ]),
      ],
    };
  }
  return kgvBestimmen(2, rng);
}

function zahlenFinden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const a = pick(rng, [12, 16, 18, 20, 24, 30, 36]);
      const g = pick(rng, divisors(a).filter((d) => d >= 2 && d < a));
      const pool = range(2, 48).filter((x) => x !== a);
      const correct = sample(rng, pool.filter((x) => gcd(a, x) === g), randInt(rng, 2, 3));
      const bigger = pool.filter((x) => gcd(a, x) !== g && x % g === 0);
      const other = pool.filter((x) => gcd(a, x) !== g && gcd(a, x) > 1 && x % g !== 0);
      const coprime = pool.filter((x) => gcd(a, x) === 1);
      const wrong = [...new Set([...sample(rng, bigger, 3), ...sample(rng, other, 3), ...sample(rng, coprime, 1)])].slice(0, 8 - correct.length);
      if (correct.length < 2 || wrong.length < 4) continue;
      const all = [...correct, ...wrong].sort((x, y) => x - y);
      return {
        steps: [kit(step2(
          `Für welche Zahlen x gilt ggT(${a}; x) = ${g}? Wähle alle aus.`,
          [cardsFor(numberChoice(rng, correct, wrong), (option) => {
            const x = digitsOf(option);
            const gx = gcd(a, x);
            return { message: `Bestimme ggT(${a}; ${option}) und vergleiche mit ${g}.`, why: `ggT(${a}; ${option}) = ${gx}, nicht ${g}. Der ggT muss genau ${g} sein.`, tag: "ggT verschätzt", next: `Zerlege ${a} und ${option} in Primfaktoren und multipliziere die gemeinsamen.`, row: 0, short: `ggT(${a}; ${option}) = ${gx}.` };
          })],
          `Bestimme für jede Zahl den ggT mit ${a}. Achtung: Es muss genau ${g} herauskommen, nicht mehr.`,
          all.map((x) => `ggT(${a}; ${x}) = ${gcd(a, x)}`).join("; "),
          `Prüfe zuerst ${wrong[0]}: ggT(${a}; ${wrong[0]}) = ${gcd(a, wrong[0])}. Er ist nicht ${g}, also passt diese Zahl nicht.`,
        ), { ...ggtKit, why: `Es zählt nur, ob der ggT mit ${a} genau ${g} ergibt: nicht kleiner und nicht größer.`, next: `Bestimme für jede Zahl den ggT mit ${a}.`, row: 0, missing: "Es fehlt noch mindestens eine passende Zahl. Bestimme für jede Zahl den ggT." }, [
          L("ggT bestimmen", `Bestimme für jede Zahl den ggT mit ${a}.`, all.map((x) => `ggT(${a}; ${x}) = ${gcd(a, x)}`)),
          L("Auswählen", `Nur wenn der ggT genau ${g} ist, passt die Zahl.`, [listText(correct.slice().sort((x, y) => x - y))]),
        ])],
      };
    }
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const a = randInt(rng, 3, 12);
      const m = a * randInt(rng, 2, 6);
      if (m > 72) continue;
      const pool = [...divisors(m).filter((x) => x > 1 && x !== a), ...[2, 3].map((k) => k * m), ...range(2, 12).filter((x) => m % x !== 0)];
      const correct = [...new Set(pool.filter((x) => lcm(a, x) === m))];
      const wrong = sample(rng, [...new Set(pool.filter((x) => lcm(a, x) !== m))], 8 - Math.min(correct.length, 4));
      if (correct.length < 2 || wrong.length < 4) continue;
      const shown = sample(rng, correct, Math.min(correct.length, 4));
      const all = [...shown, ...wrong].sort((x, y) => x - y);
      return {
        steps: [kit(step2(
          `Für welche Zahlen x gilt kgV(${a}; x) = ${m}? Wähle alle aus.`,
          [cardsFor(numberChoice(rng, shown, wrong), (option) => {
            const x = digitsOf(option);
            const mx = lcm(a, x);
            return { message: `Bestimme kgV(${a}; ${option}) und vergleiche mit ${m}.`, why: `kgV(${a}; ${option}) = ${mx}, nicht ${m}. Das kgV muss genau ${m} sein.`, tag: "kgV verschätzt", next: `Schreibe die Vielfachen von ${Math.max(a, x)} auf, bis eines auch durch ${Math.min(a, x)} teilbar ist.`, row: 0, short: `kgV(${a}; ${option}) = ${mx}.` };
          })],
          `x muss ein Teiler von ${m} sein. Mit ${a} darf kein kleineres gemeinsames Vielfaches entstehen.`,
          all.map((x) => `kgV(${a}; ${x}) = ${lcm(a, x)}`).join("; "),
          `Prüfe zuerst ${wrong[0]}: kgV(${a}; ${wrong[0]}) = ${lcm(a, wrong[0])}. Es ist nicht ${m}, also passt diese Zahl nicht.`,
        ), { ...kgvKit, why: `Es zählt nur, ob das kgV mit ${a} genau ${m} ergibt: nicht kleiner und nicht größer.`, next: `Bestimme für jede Zahl das kgV mit ${a}.`, row: 0, missing: "Es fehlt noch mindestens eine passende Zahl. Bestimme für jede Zahl das kgV." }, [
          L("kgV bestimmen", `Bestimme für jede Zahl das kgV mit ${a}.`, all.map((x) => `kgV(${a}; ${x}) = ${lcm(a, x)}`)),
          L("Auswählen", `Nur wenn das kgV genau ${m} ist, passt die Zahl.`, [listText(shown.slice().sort((x, y) => x - y))]),
        ])],
      };
    }
  }
  if (rng() < 0.5) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const g = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
      const [k1, k2] = sample(rng, range(2, 9), 2);
      if (gcd(k1, k2) !== 1) continue;
      const a = g * Math.min(k1, k2);
      const b = g * Math.max(k1, k2);
      if (b > 60) continue;
      const m = lcm(a, b);
      const reverse = rng() < 0.4;
      const formulaKit: Kit = { tag: "Formel", why: "Die Formel verbindet ggT und kgV: Das Produkt der beiden Zahlen ist ggT mal kgV.", rule: "Für zwei Zahlen gilt: a · b = ggT(a; b) · kgV(a; b).", next: "Setze die bekannten Werte in die Formel ein und rechne Schritt für Schritt." };
      return {
        intro: [text("Für zwei Zahlen a und b gilt: kgV(a; b) = a · b : ggT(a; b).")],
        steps: [reverse
          ? kit(step(
            `Es gilt ${a} · ${b} = ${a * b} und kgV(${a}; ${b}) = ${m}. Berechne den ggT.`,
            [text(`ggT(${a}; ${b}) = ${a * b} : ${m} = `, num(g, { mistakes: [cd(m, "Das ist das kgV.", "Das kgV steht in der Aufgabe schon vor. Gesucht ist der ggT, das Ergebnis der Division des Produkts durch das kgV.", "Teile das Produkt der beiden Zahlen durch das kgV.", { tag: "kgV übernommen", rule: formulaKit.rule, row: 0 })] }))],
            `Teile ${a * b} durch das kgV ${m}.`,
            `ggT(${a}; ${b}) = ${a * b} : ${m} = ${g}`,
          ), formulaKit, [L("Formel umstellen", "Aus kgV = a · b : ggT folgt ggT = a · b : kgV.", [`ggT(${a}; ${b}) = ${a * b} : ${m}`]), L("Rechnen", `Teile ${a * b} durch ${m}.`, [`${a * b} : ${m} = ${g}`])])
          : kit(step(
            `Es gilt ggT(${a}; ${b}) = ${g}. Berechne das kgV mit der Formel.`,
            [text(`kgV(${a}; ${b}) = ${a} · ${b} : ${g} = `, num(m, { mistakes: [
              cd(a * b, `Du hast noch nicht durch ${g} geteilt.`, "In der Formel wird das Produkt der beiden Zahlen noch durch den ggT geteilt. Du hast nur multipliziert.", "Teile das Produkt der beiden Zahlen durch den ggT.", { tag: "Teilen vergessen", rule: formulaKit.rule, row: 1 }),
              cd(g, "Das ist der ggT.", "Der ggT steht in der Aufgabe schon vor. Gesucht ist das kgV, das Ergebnis von Produkt geteilt durch ggT.", "Rechne zuerst das Produkt der beiden Zahlen, dann teile durch den ggT.", { tag: "ggT übernommen", rule: formulaKit.rule, row: 1 }),
            ] }))],
            `Rechne zuerst ${a} · ${b}, dann teile durch ${g}.`,
            `${a} · ${b} = ${a * b}, ${a * b} : ${g} = ${m}`,
          ), formulaKit, [L("Produkt", `Multipliziere ${a} und ${b}.`, [`${a} · ${b} = ${a * b}`]), L("Durch den ggT teilen", `Teile das Produkt durch den ggT ${g}.`, [`${a * b} : ${g} = ${m}`])])],
      };
    }
  }
  const rows: { s: string; ok: boolean; why: string; probe: string; reason: (picked: string) => string; hint: string }[] = [];
  const KINDS = ["ggt-ok", "ggt-no", "kgv-ok", "kgv-no"];
  let kinds = range(1, 4).map(() => pick(rng, KINDS));
  for (let i = 0; i < 20 && (kinds.every((k) => k.endsWith("-ok")) || kinds.every((k) => k.endsWith("-no")) || new Set(kinds.map((k) => k.slice(0, 3))).size < 2); i++) kinds = range(1, 4).map(() => pick(rng, KINDS));
  for (const kind of kinds) {
    const a = kind === "ggt-ok" ? pick(rng, range(6, 24).filter((x) => !isPrime(x))) : randInt(rng, 6, 24);
    if (kind === "ggt-ok") {
      const g = pick(rng, divisors(a).filter((d) => d > 1 && d < a));
      rows.push({ s: `Es gibt eine Zahl x mit ggT(${a}; x) = ${g}.`, ok: true, why: `möglich, z. B. x = ${g}`, probe: `Ist ${g} ein Teiler von ${a}?`, reason: () => `${g} teilt ${a}: ${divisionText(a, g)}. Mit x = ${g} ist ggT(${a}; ${g}) = ${g}.`, hint: `Prüfe, ob ${g} ein Teiler von ${a} ist.` });
    } else if (kind === "ggt-no") {
      const g = pick(rng, range(2, a - 1).filter((d) => a % d !== 0));
      rows.push({ s: `Es gibt eine Zahl x mit ggT(${a}; x) = ${g}.`, ok: false, why: `unmöglich: ${g} ist kein Teiler von ${a}`, probe: `Teilt ${g} die Zahl ${a}? Rechne ${a} : ${g}.`, reason: () => `${divisionText(a, g)}: ${g} ist kein Teiler von ${a}. Der ggT ist aber immer ein Teiler beider Zahlen.`, hint: `Prüfe, ob ${g} ein Teiler von ${a} ist.` });
    } else if (kind === "kgv-ok") {
      const m = a * randInt(rng, 2, 5);
      rows.push({ s: `Es gibt eine Zahl x mit kgV(${a}; x) = ${m}.`, ok: true, why: `möglich, z. B. x = ${m}`, probe: `Ist ${m} ein Vielfaches von ${a}?`, reason: () => `${divisionText(m, a)}: ${m} ist ein Vielfaches von ${a}. Mit x = ${m} ist kgV(${a}; ${m}) = ${m}.`, hint: `Prüfe, ob ${m} ein Vielfaches von ${a} ist.` });
    } else {
      let m = a * randInt(rng, 2, 5) + pick(rng, [-2, 2, 3, Math.floor(a / 2)]);
      if (m % a === 0) m += 1;
      rows.push({ s: `Es gibt eine Zahl x mit kgV(${a}; x) = ${m}.`, ok: false, why: `unmöglich: ${m} ist kein Vielfaches von ${a}`, probe: `Ist ${m} ein Vielfaches von ${a}? Rechne ${m} : ${a}.`, reason: () => `${divisionText(m, a)}: ${m} ist kein Vielfaches von ${a}. Das kgV ist aber immer ein Vielfaches beider Zahlen.`, hint: `Prüfe, ob ${m} ein Vielfaches von ${a} ist.` });
    }
  }
  const ggtPlan = rows.find((r) => r.s.includes("ggT("))?.hint;
  const kgvPlan = rows.find((r) => r.s.includes("kgV("))?.hint;
  return {
    steps: [kit(step(
      "Ist das möglich?",
      [{ t: "table", rows: rows.map((r, index): Inline[][] => [[r.s], [selWith(["möglich", "unmöglich"], r.ok ? 0 : 1, () => ({ message: r.probe, why: r.reason(""), tag: r.ok ? "Möglichkeit übersehen" : "Bedingung nicht geprüft", next: r.hint, row: index, short: r.why }))]]) }],
      [ggtPlan, kgvPlan].filter(Boolean).join(" "),
      rows.map((r) => r.why).join("; "),
    ), { tag: "möglich oder nicht", why: "Ob es ein passendes x gibt, hängt davon ab, ob der Wert ein Teiler bzw. ein Vielfaches der gegebenen Zahl ist.", rule: "Der ggT von a und x teilt a. Das kgV von a und x ist ein Vielfaches von a.", next: "Prüfe, ob der Wert ein Teiler (beim ggT) oder ein Vielfaches (beim kgV) der gegebenen Zahl ist." },
    rows.map((r, i) => L(`Aussage ${i + 1}`, `„${r.s}“ ist ${r.ok ? "möglich" : "unmöglich"}.`, [r.why])))],
  };
}

// ggt-kgv-sachaufgaben ------------------------------------------------------

const GGT_OPTION = "ggT – größter gemeinsamer Teiler";
const KGV_OPTION = "kgV – kleinstes gemeinsames Vielfaches";

interface Situation {
  context: string;
  intro: string;
  ask: string;
  kind: "ggt" | "kgv";
  values: number[];
  answer: number;
  unit: string;
  /** optionale Folgefrage */
  follow?: { ask: string; parts: (gap: Inline) => Inline[]; answer: number; explain: string };
  /** Uhrzeit statt Zahl */
  clock?: { start: number };
  /** Rest-1-Problem */
  plusOne?: boolean;
  /** Anzahl pro Gruppe (typischer Fehler bei „wie viele Gruppen“) */
  perGroup?: boolean;
  /** Satz, was in jeder Gruppe ist */
  each?: (parts: number[]) => string;
  /** Namen der Takte (gleiche Reihenfolge wie values) für den Zeitstrahl, z. B. ["Lea", "Ben"] oder ["Linie 3", "Linie 8"] */
  who?: string[];
}

const pairPick = (rng: Rng, values: readonly number[], test: (a: number, b: number) => boolean): [number, number] => {
  for (let attempt = 0; attempt < 300; attempt++) {
    const [a, b] = sample(rng, values, 2);
    if (test(a, b)) return [a, b];
  }
  return [values[0], values[1]];
};

function periodicSituation(rng: Rng): Situation {
  const [n1, n2] = sample(rng, NAMES, 2);
  const kind = randInt(rng, 0, 7);
  const ok = (a: number, b: number) => a % b !== 0 && b % a !== 0;
  switch (kind) {
    case 0: {
      const [a, b] = pairPick(rng, [4, 5, 6, 8, 9, 10, 12, 15], (x, y) => ok(x, y) && lcm(x, y) <= 60);
      const m = lcm(a, b);
      return {
        context: "kgv: laeufer", kind: "kgv", values: [a, b], answer: m, unit: "min", who: [n1, n2],
        intro: `${n1} und ${n2} laufen Runden um den Teich im Park. ${n1} braucht für eine Runde ${a} min, ${n2} ${b} min. Sie starten gleichzeitig.`,
        ask: "Nach wie vielen Minuten sind beide zum ersten Mal wieder gleichzeitig am Start?",
        follow: { ask: `Wie viele Runden ist ${n1} bis dahin gelaufen?`, parts: (g) => [`${n1} ist `, g, " Runden gelaufen."], answer: m / a, explain: `${m} : ${a} = ${m / a}` },
      };
    }
    case 1: {
      const [a, b] = pairPick(rng, [2, 3, 4, 5, 6], (x, y) => ok(x, y));
      const m = lcm(a, b);
      return {
        context: "kgv: verkehrsuebungsplatz", kind: "kgv", values: [a, b], answer: m, unit: "min", who: [n1, n2],
        intro: `${n1} und ${n2} fahren mit dem Fahrrad Runden auf dem Verkehrsübungsplatz. ${n1} braucht für eine Runde ${a} min, ${n2} ${b} min. Sie starten gleichzeitig.`,
        ask: "Nach wie vielen Minuten sind beide zum ersten Mal wieder gleichzeitig am Start?",
        follow: { ask: `Wie viele Runden ist ${n2} bis dahin gefahren?`, parts: (g) => [`${n2} ist `, g, " Runden gefahren."], answer: m / b, explain: `${m} : ${b} = ${m / b}` },
      };
    }
    case 2: {
      const [a, b] = pairPick(rng, [4, 5, 6, 8, 9, 10, 12], (x, y) => ok(x, y) && lcm(x, y) <= 72);
      const m = lcm(a, b);
      return {
        context: "kgv: rennbahn", kind: "kgv", values: [a, b], answer: m, unit: "s", who: ["rotes Auto", "blaues Auto"],
        intro: `Zwei Modellautos fahren auf einer Rennbahn. Das rote Auto braucht für eine Runde ${a} s, das blaue ${b} s. Sie starten gleichzeitig.`,
        ask: "Nach wie vielen Sekunden fahren beide zum ersten Mal wieder gleichzeitig über die Startlinie?",
        follow: { ask: "Wie viele Runden ist das rote Auto bis dahin gefahren?", parts: (g) => ["Das rote Auto ist ", g, " Runden gefahren."], answer: m / a, explain: `${m} : ${a} = ${m / a}` },
      };
    }
    case 3: {
      const [a, b] = pairPick(rng, [4, 5, 6, 8, 10, 12, 15], (x, y) => ok(x, y) && lcm(x, y) <= 60);
      return {
        context: "kgv: leuchttuerme", kind: "kgv", values: [a, b], answer: lcm(a, b), unit: "s", who: ["1. Leuchtturm", "2. Leuchtturm"],
        intro: `Zwei Leuchttürme an der Nordsee blinken gerade gleichzeitig. Der eine blinkt alle ${a} s, der andere alle ${b} s.`,
        ask: "Nach wie vielen Sekunden blinken sie das nächste Mal gleichzeitig?",
      };
    }
    case 4: {
      const [a, b] = pairPick(rng, [3, 4, 5, 6, 7, 8, 10], (x, y) => ok(x, y) && lcm(x, y) <= 40);
      return {
        context: "kgv: pflanzen", kind: "kgv", values: [a, b], answer: lcm(a, b), unit: "Tagen", who: ["Kakteen", "Orchidee"],
        intro: `${n1} gießt die Kakteen alle ${a} Tage und die Orchidee alle ${b} Tage. Heute gießt ${n1} beide.`,
        ask: `In wie vielen Tagen gießt ${n1} wieder beide am selben Tag?`,
      };
    }
    case 5: {
      const [a, b] = pairPick(rng, [2, 3, 4, 5, 6, 7], (x, y) => ok(x, y) && lcm(x, y) <= 30);
      return {
        context: "kgv: zoo", kind: "kgv", values: [a, b], answer: lcm(a, b), unit: "Tagen", who: ["Elefanten", "Affen"],
        intro: `Im Zoo Hannover bekommen die Elefanten alle ${a} Tage eine Wassermelone und die Affen alle ${b} Tage eine Kokosnuss. Heute gibt es beides.`,
        ask: "In wie vielen Tagen gibt es wieder beides am selben Tag?",
      };
    }
    case 6: {
      const [a, b] = pairPick(rng, [6, 8, 9, 10, 12, 15, 16, 20], (x, y) => ok(x, y) && lcm(x, y) <= 80);
      return {
        context: "kgv: rasensprenger", kind: "kgv", values: [a, b], answer: lcm(a, b), unit: "s", who: ["1. Sprenger", "2. Sprenger"],
        intro: `Zwei Rasensprenger im Freibad drehen sich im Kreis. Der eine braucht für eine Umdrehung ${a} s, der andere ${b} s. Gerade spritzen beide zum Becken.`,
        ask: "Nach wie vielen Sekunden spritzen beide das nächste Mal gleichzeitig zum Becken?",
      };
    }
    default: {
      const [a, b] = pairPick(rng, [20, 30, 40, 45, 50, 60], (x, y) => ok(x, y) && lcm(x, y) <= 180);
      const m = lcm(a, b);
      return {
        context: "kgv: reitbahn", kind: "kgv", values: [a, b], answer: m, unit: "s", who: ["Flocke", "Moritz"],
        intro: `Zwei Ponys laufen auf der Reitbahn im Kreis. Pony Flocke braucht für eine Runde ${a} s, Pony Moritz ${b} s. Sie starten gleichzeitig am Tor.`,
        ask: "Nach wie vielen Sekunden sind beide zum ersten Mal wieder gleichzeitig am Tor?",
        follow: { ask: "Wie viele Runden ist Flocke bis dahin gelaufen?", parts: (g) => ["Flocke ist ", g, " Runden gelaufen."], answer: m / a, explain: `${m} : ${a} = ${m / a}` },
      };
    }
  }
}

function coprimeMultipliers(rng: Rng, count: number, lo: number, hi: number): number[] {
  for (let attempt = 0; attempt < 300; attempt++) {
    const ks = sample(rng, range(lo, hi), count);
    if (gcdAll(ks) === 1) return ks.sort((a, b) => a - b);
  }
  return range(lo, lo + count - 1);
}

function shareSituation(rng: Rng, three: boolean): Situation {
  const kind = randInt(rng, 0, 7);
  const n = three ? 3 : 2;
  const make = (gs: number[], klo: number, khi: number) => {
    const g = pick(rng, gs);
    const ks = coprimeMultipliers(rng, n, klo, khi);
    return { g, values: ks.map((k) => g * k) };
  };
  const name = pick(rng, NAMES);
  switch (kind) {
    case 0: {
      const { g, values } = make([3, 4, 5, 6, 8], 2, 7);
      const list = three ? `${values[0]} Schoko-, ${values[1]} Vanille- und ${values[2]} Zitronenmuffins` : `${values[0]} Schoko- und ${values[1]} Vanillemuffins`;
      return {
        context: "ggt: muffins", kind: "ggt", values, answer: g, unit: "Teller", perGroup: true,
        each: (p) => (p.length === 3 ? `Auf jedem Teller liegen dann ${p[0]} Schoko-, ${p[1]} Vanille- und ${p[2]} Zitronenmuffins.` : `Auf jedem Teller liegen dann ${p[0]} Schoko- und ${p[1]} Vanillemuffins.`),
        intro: `Für das Schulfest hat die 5c ${list} gebacken. Sie werden so auf Teller verteilt, dass auf jedem Teller gleich viele Muffins jeder Sorte liegen. Alle Muffins werden verteilt.`,
        ask: "Wie viele Teller können es höchstens sein?",
      };
    }
    case 1: {
      const { g, values } = make([2, 3, 4, 5, 6], 2, 6);
      const list = three ? `${values[0]} Rosen, ${values[1]} Tulpen und ${values[2]} Nelken` : `${values[0]} Rosen und ${values[1]} Tulpen`;
      return {
        context: "ggt: straeusse", kind: "ggt", values, answer: g, unit: "Sträuße", perGroup: true,
        each: (p) => `Jeder Strauß hat dann ${p[0]} Rosen${p.length === 3 ? `, ${p[1]} Tulpen und ${p[2]} Nelken` : ` und ${p[1]} Tulpen`}.`,
        intro: `Im Blumenladen werden aus ${list} gleiche Sträuße gebunden. Alle Blumen werden verwendet.`,
        ask: "Wie viele Sträuße können es höchstens werden?",
      };
    }
    case 2: {
      const { g, values } = make([4, 5, 6, 8, 10, 12, 15], 2, 7);
      const list = three ? `Ein rotes Band ist ${values[0]} cm lang, ein blaues ${values[1]} cm und ein gelbes ${values[2]} cm.` : `Ein rotes Band ist ${values[0]} cm lang, ein blaues ${values[1]} cm.`;
      return {
        context: "ggt: baender", kind: "ggt", values, answer: g, unit: "cm",
        intro: `${list} ${three ? "Alle werden" : "Beide werden"} ohne Rest in gleich lange Stücke geschnitten.`,
        ask: "Wie lang können die Stücke höchstens sein?",
      };
    }
    case 3: {
      if (three) {
        const { g, values } = make([2, 3, 4, 5, 6], 2, 8);
        return {
          context: "ggt: karton", kind: "ggt", values, answer: g, unit: "cm",
          intro: `Ein Karton ist ${values[0]} cm breit, ${values[1]} cm lang und ${values[2]} cm hoch. Er soll ganz mit gleich großen Würfeln gefüllt werden.`,
          ask: "Welche Kantenlänge kann ein Würfel höchstens haben?",
        };
      }
      let { g, values } = make([20, 25, 30, 40, 50, 60], 3, 8);
      // Ein Badezimmer ist mindestens 1,5 m breit: zu kleine Maße werden neu gezogen
      for (let retry = 0; retry < 40 && Math.min(...values) < 150; retry++) ({ g, values } = make([30, 40, 50, 60], 3, 12));
      return {
        context: "ggt: fliesen", kind: "ggt", values, answer: g, unit: "cm",
        intro: `Ein Badezimmer ist ${values[0]} cm breit und ${values[1]} cm lang. Es wird mit gleich großen quadratischen Fliesen ausgelegt, ohne Fliesen zu zerschneiden.`,
        ask: "Wie lang kann die Seite einer Fliese höchstens sein?",
      };
    }
    case 4: {
      const { g, values } = make([2, 3, 4], 2, 6);
      if (three) {
        return {
          context: "ggt: sportfest", kind: "ggt", values, answer: g, unit: "Mannschaften", perGroup: true,
        each: (p) => `In jeder Mannschaft sind dann ${p[0]} Kinder aus der 5a, ${p[1]} aus der 5b und ${p[2]} aus der 5c.`,
          intro: `Beim Sportfest machen ${values[0]} Kinder aus der 5a, ${values[1]} aus der 5b und ${values[2]} aus der 5c mit. Es werden Mannschaften gebildet, in denen aus jeder Klasse gleich viele Kinder sind. Alle machen mit.`,
          ask: "Wie viele Mannschaften können es höchstens sein?",
        };
      }
      return {
        context: "ggt: gruppen", kind: "ggt", values, answer: g, unit: "Gruppen", perGroup: true,
        each: (p) => `In jeder Gruppe sind dann ${p[0]} Mädchen und ${p[1]} Jungen.`,
        intro: `In der 5a sind ${values[0]} Mädchen und ${values[1]} Jungen. Für ein Spiel werden Gruppen gebildet. In jeder Gruppe sind gleich viele Mädchen und gleich viele Jungen.`,
        ask: "Wie viele Gruppen können es höchstens sein?",
      };
    }
    case 5: {
      const { g, values } = make([3, 4, 5, 6, 8], 2, 7);
      const list = three ? `${values[0]} Bonbons, ${values[1]} Lollis und ${values[2]} Kaugummis` : `${values[0]} Bonbons und ${values[1]} Lollis`;
      return {
        context: "ggt: tueten", kind: "ggt", values, answer: g, unit: "Tüten", perGroup: true,
        each: (p) => `In jeder Tüte sind dann ${p[0]} Bonbons${p.length === 3 ? `, ${p[1]} Lollis und ${p[2]} Kaugummis` : ` und ${p[1]} Lollis`}.`,
        intro: `Für den Kindergeburtstag verteilt ${name} ${list} auf Tüten. Alle Tüten haben den gleichen Inhalt, und alles wird verteilt.`,
        ask: "Wie viele Tüten können es höchstens sein?",
      };
    }
    case 6: {
      const { g, values } = make([3, 4, 5, 6], 2, 7);
      if (three) {
        return {
          context: "ggt: fotos", kind: "ggt", values, answer: g, unit: "Seiten", perGroup: true,
        each: (p) => `Auf jeder Seite sind dann ${p[0]} Fotos vom Harz, ${p[1]} von der Nordsee und ${p[2]} aus der Heide.`,
          intro: `${name} klebt ${values[0]} Fotos vom Harz, ${values[1]} von der Nordsee und ${values[2]} aus der Heide in ein Album. Auf jeder Seite sollen gleich viele Fotos von jedem Ort sein. Alle Fotos werden eingeklebt.`,
          ask: `Auf wie viele Seiten kann ${name} die Fotos höchstens verteilen?`,
        };
      }
      return {
        context: "ggt: papier", kind: "ggt", values, answer: g, unit: "cm",
        intro: `Ein Blatt Tonpapier ist ${values[0]} cm breit und ${values[1]} cm lang. Es wird ohne Rest in gleich große Quadrate geschnitten.`,
        ask: "Wie lang kann die Seite eines Quadrats höchstens sein?",
      };
    }
    default: {
      const { g, values } = make([10, 15, 20, 30, 40], 2, 6);
      const list = three ? `${values[0]} cm, ${values[1]} cm und ${values[2]} cm` : `${values[0]} cm und ${values[1]} cm`;
      return {
        context: "ggt: latten", kind: "ggt", values, answer: g, unit: "cm",
        intro: `Für ein Hochbeet hat ${name} Holzlatten mit ${list} Länge. Sie werden ohne Rest in gleich lange Stücke gesägt.`,
        ask: "Wie lang können die Stücke höchstens sein?",
      };
    }
  }
}

const PLACES = ["am Hauptbahnhof in Hannover", "am Bahnhof in Braunschweig", "am Busbahnhof in Lüneburg", "am Bahnhof in Göttingen", "am ZOB in Oldenburg", "am Bahnhof in Celle", "am Bahnhof in Bremen", "am Bahnhof in Hildesheim"];
const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

function busSituation(rng: Rng, three: boolean): Situation {
  for (let attempt = 0; attempt < 300; attempt++) {
    const values = three
      ? sample(rng, [4, 5, 6, 8, 10, 12, 15, 20], 3).sort((a, b) => a - b)
      : sample(rng, [10, 12, 15, 20, 25, 30, 40, 45], 2).sort((a, b) => a - b);
    const m = lcmAll(values);
    if (values.some((v, i) => values.some((w, j) => i !== j && w % v === 0))) continue;
    if (m > 120 || m < 30) continue;
    const start = randInt(rng, 5 * 12, 19 * 12) * 5;
    const end = start + m;
    if (end % 60 < 10) continue;
    const lines = sample(rng, [3, 4, 5, 7, 8, 11, 12, 17, 320, 460, 840, 100, 200, 300], values.length);
    const list = values.map((v, i) => (i === 0 ? `Linie ${lines[i]} fährt alle ${v} min` : `Linie ${lines[i]} alle ${v} min`));
    const place = pick(rng, PLACES);
    return {
      context: "kgv: bus", kind: "kgv", values, answer: end, unit: "Uhr", clock: { start }, who: lines.map((line) => `Linie ${line}`),
      intro: `${place.charAt(0).toUpperCase() + place.slice(1)} fahren ${three ? "drei" : "zwei"} Buslinien um ${clock(start)} Uhr gleichzeitig ab. ${and(list)}.`,
      ask: `Wann fahren ${three ? "alle drei" : "beide"} das nächste Mal gleichzeitig ab?`,
    };
  }
  return busSituation(rng, false);
}

function choirSituation(rng: Rng): Situation {
  for (let attempt = 0; attempt < 200; attempt++) {
    const values = pick(rng, [[2, 3, 4], [2, 3, 5], [3, 4, 6], [2, 4, 5], [2, 3, 4, 6], [3, 5, 6], [2, 5, 6], [4, 5, 6]]);
    const m = lcmAll(values);
    const target = m * randInt(rng, 1, 3) + 1;
    if (target < 13 || target > 65) continue;
    const lo = target - randInt(rng, 1, Math.min(m - 1, 8));
    const hi = target + randInt(rng, 1, Math.min(m - 1, 8));
    if (range(lo, hi).filter((x) => x % m === 1).length !== 1) continue;
    return {
      context: "kgv: chor", kind: "kgv", values, answer: target, unit: "Kinder", plusOne: true,
      intro: `Der Schulchor stellt sich in gleich langen Reihen auf. Bei Reihen mit ${and(values.map(String))} Kindern bleibt jedes Mal genau ein Kind übrig. Im Chor singen mehr als ${lo} und weniger als ${hi + 1} Kinder.`,
      ask: "Wie viele Kinder singen im Chor?",
    };
  }
  return periodicSituation(rng);
}

function threePeriodic(rng: Rng): Situation {
  const [n1, n2, n3] = sample(rng, NAMES, 3);
  for (let attempt = 0; attempt < 300; attempt++) {
    const light = rng() < 0.5;
    const values = sample(rng, light ? [3, 4, 5, 6, 8, 10, 12] : [4, 5, 6, 8, 9, 10, 12], 3).sort((a, b) => a - b);
    const m = lcmAll(values);
    if (m > 120 || values.some((v, i) => values.some((w, j) => i !== j && w % v === 0))) continue;
    if (light) {
      return {
        context: "kgv: leuchttuerme3", kind: "kgv", values, answer: m, unit: "s", who: ["1. Leuchtturm", "2. Leuchtturm", "3. Leuchtturm"],
        intro: `Drei Leuchttürme an der Nordseeküste blinken gerade gleichzeitig. Sie blinken alle ${values[0]} s, alle ${values[1]} s und alle ${values[2]} s.`,
        ask: "Nach wie vielen Sekunden blinken alle drei wieder gleichzeitig?",
      };
    }
    return {
      context: "kgv: laeufer3", kind: "kgv", values, answer: m, unit: "min", who: [n1, n2, n3],
      intro: `${n1}, ${n2} und ${n3} laufen Runden um den Sportplatz. Für eine Runde braucht ${n1} ${values[0]} min, ${n2} ${values[1]} min und ${n3} ${values[2]} min. Sie starten gleichzeitig.`,
      ask: "Nach wie vielen Minuten sind alle drei zum ersten Mal wieder gleichzeitig am Start?",
    };
  }
  return periodicSituation(rng);
}

function sachaufgabe(level: Level, rng: Rng): Draft {
  let s: Situation;
  if (level === 1) {
    // Stufe 1: Wiederholung (kgV) und einfaches Aufteilen (ggT) gemischt, damit die Entscheidung nicht erraten werden kann
    s = periodicSituation(rng);
    if (rng() < 0.45) {
      for (let attempt = 0; attempt < 30; attempt++) {
        const candidate = shareSituation(rng, false);
        if (candidate.context !== "ggt: fliesen" && Math.max(...candidate.values) <= 60) { s = candidate; break; }
      }
    }
  } else if (level === 2) s = rng() < 0.4 ? busSituation(rng, false) : rng() < 0.2 ? periodicSituation(rng) : shareSituation(rng, false);
  else {
    const r = rng();
    s = r < 0.45 ? shareSituation(rng, true) : r < 0.65 ? busSituation(rng, true) : r < 0.85 ? threePeriodic(rng) : choirSituation(rng);
  }
  const isKgv = s.kind === "kgv";
  const V = T(s.values);
  const decideCard = (): Omit<SelMistake, "option"> => (isKgv
    ? { message: "Achte auf den Text: Passiert etwas immer wieder, bis es zusammenpasst?", why: "Hier wiederholen sich Abläufe. Gesucht ist, wann sie das nächste Mal gleichzeitig zusammentreffen. Das führt auf ein gemeinsames Vielfaches, und zwar das kleinste.", tag: "Wiederholung nicht erkannt", next: "Frage dich: Wird etwas in gleiche Teile aufgeteilt (ggT) oder wiederholt sich etwas (kgV)?", row: 0, short: "Hier wiederholt sich etwas: kgV." }
    : { message: "Achte auf den Text: Wird etwas gleichmäßig aufgeteilt?", why: "Hier wird alles ohne Rest in gleich große Teile aufgeteilt. Gesucht ist die größte Größe bzw. Anzahl, die zu allen Mengen passt. Das führt auf einen gemeinsamen Teiler, und zwar den größten.", tag: "Aufteilen nicht erkannt", next: "Frage dich: Wird etwas in gleiche Teile aufgeteilt (ggT) oder wiederholt sich etwas (kgV)?", row: 0, short: "Hier wird aufgeteilt: ggT." });
  const decide = kit(step(
    "Was brauchst du hier?",
    [cardsFor(choice(rng, isKgv ? KGV_OPTION : GGT_OPTION, [isKgv ? GGT_OPTION : KGV_OPTION]), decideCard)],
    `Geht es bei ${V} um Aufteilen oder um Wiederholen bis zum nächsten Zusammentreffen?`,
    isKgv
      ? "Die Zeiten (oder Reihen) wiederholen sich – gesucht ist ein gemeinsames Vielfaches, und zwar das kleinste."
      : "Es wird ohne Rest aufgeteilt – gesucht ist ein gemeinsamer Teiler, und zwar der größte.",
  ), { tag: "Verfahren gewählt", why: "Das Verfahren hängt davon ab, was in der Aufgabe passiert.", rule: "ggT: alles wird ohne Rest in gleich große Teile aufgeteilt. kgV: etwas wiederholt sich, bis es wieder zusammenpasst.", next: "Markiere im Text, ob aufgeteilt wird oder ob sich etwas wiederholt." }, [
    L("Text lesen", "Frage dich, was in der Geschichte passiert: Wird aufgeteilt, oder wiederholt sich etwas?", [isKgv ? "Zeiten wiederholen sich → gemeinsames Vielfaches" : "Alles wird gleichmäßig aufgeteilt → gemeinsamer Teiler"]),
    L("Verfahren wählen", isKgv ? "Gesucht ist der erste gemeinsame Zeitpunkt, also das kleinste gemeinsame Vielfache." : "Gesucht ist die größte mögliche Zahl, also der größte gemeinsame Teiler.", [isKgv ? "kgV" : "ggT"]),
  ]);
  let solve: Step;
  if (s.clock) {
    const m = lcmAll(s.values);
    const end = s.answer;
    solve = kit(step(
      s.ask,
      [text(num(Math.floor(end / 60), { mistakes: [cd(Math.floor(s.clock.start / 60), "Das ist die Startzeit. Es müssen noch Minuten dazukommen.", "Die Busse fahren gleichzeitig ab, wenn die kgV-Zeit vergangen ist. Die Startzeit allein ist noch nicht der nächste gemeinsame Abfahrtszeitpunkt.", "Addiere das kgV der Abstände zur Startzeit.", { tag: "Startzeit übernommen", row: 1 })] }), " : ", num(end % 60, { mistakes: [cd(s.clock.start % 60, "Das sind die Startminuten. Addiere das kgV der Abstände.", "Nach dem kgV der Abstände sind die Busse wieder gleichzeitig da. Die Startminuten allein reichen nicht.", "Addiere das kgV der Abstände (in Minuten) zur Startzeit.", { tag: "Startzeit übernommen", row: 1 })] }), " Uhr")],
      `Bestimme das kgV der Abstände. Addiere es zu ${clock(s.clock.start)} Uhr.`,
      `kgV(${V}) = ${m} min. ${clock(s.clock.start)} Uhr + ${m} min = ${clock(end)} Uhr`,
    ), { ...kgvKit, tag: "kgV und Uhrzeit", why: "Nach dem kgV der Abstände fahren alle Busse wieder gleichzeitig ab. Diese Zeit wird zur Startzeit addiert.", next: "Bestimme das kgV der Abstände und addiere es zur Startzeit.", row: 1 }, [
      values2(s.values),
      L("Uhrzeit ausrechnen", `Addiere das kgV zur Startzeit ${clock(s.clock.start)} Uhr.`, [`${clock(s.clock.start)} Uhr + ${m} min = ${clock(end)} Uhr`]),
    ]);
  } else if (s.plusOne) {
    const m = lcmAll(s.values);
    solve = kit(step(
      s.ask,
      [text("Im Chor singen ", num(s.answer, { mistakes: [
        cd(s.answer - 1, "Denk an das Kind, das jedes Mal übrig bleibt.", "Ohne das übrige Kind geht jede Aufstellung auf. Du hast dieses eine Kind nicht mitgezählt.", "Addiere zum gemeinsamen Vielfachen das eine Kind, das übrig bleibt.", { tag: "Rest vergessen", row: 1 }),
        cd(m, "Denk an das eine Kind, das übrig bleibt – und an die Anzahl im Text.", "Das kgV der Reihenlängen ergibt eine Anzahl, bei der jede Aufstellung genau aufgeht. In der Aufgabe bleibt aber jedes Mal ein Kind übrig.", "Addiere zum kgV das übrige Kind und prüfe die Angabe im Text.", { tag: "Rest vergessen", row: 1 }),
      ] }), " Kinder.")],
      `Ohne das übrige Kind geht jede Aufstellung mit ${and(s.values.map(String))} auf. Welche Vielfachen gibt es?`,
      `kgV(${V}) = ${m}. Mögliche Anzahlen: ${listText(range(1, 5).map((k) => k * m + 1))}, … – im angegebenen Bereich liegt nur ${s.answer}.`,
    ), { ...kgvKit, tag: "Rest vergessen", why: "Ohne das eine übrige Kind ginge jede Aufstellung auf. Die Anzahl ist also ein Vielfaches vom kgV plus 1.", next: "Bestimme das kgV der Reihenlängen und addiere das übrige Kind.", row: 1 }, [
      values2(s.values),
      L("Übrig bleibendes Kind", `Die Anzahl ist ein Vielfaches von ${m}, dazu kommt ein Kind.`, [listText(range(1, 5).map((k) => k * m + 1)) + ", …"]),
      L("Bereich prüfen", "Im angegebenen Bereich liegt nur eine dieser Zahlen.", [`${s.answer} Kinder`]),
    ]);
  } else {
    const mistakes: Mistake[] = isKgv
      ? kgvMistakes(s.values, s.answer, s.values.length === 3)
      : [
        ...ggtMistakes(s.values, s.answer, s.values.length === 3),
        ...(s.perGroup ? s.values.map((v) => cd(v / s.answer, "Das ist die Anzahl von einer Sorte pro Gruppe. Gesucht ist die Anzahl der Gruppen.", "Du hast ausgerechnet, wie viele Stücke einer Sorte in eine Gruppe kommen. Gefragt ist aber, wie viele Gruppen es sind.", "Lies die Frage noch einmal: Was genau ist gesucht – die Anzahl der Gruppen oder der Inhalt einer Gruppe?", { tag: "Inhalt statt Anzahl", rule: ggtRule, row: 1 })) : []),
      ];
    const lines: WorkedLine[] = isKgv
      ? (s.values.length === 2 ? [kgvByMultiples(s.values[0], s.values[1])] : kgvWorked(s.values).slice(0, 3))
      : (s.values.length === 2 ? [ggtByDivisors(s.values[0], s.values[1])] : ggtWorked(s.values));
    const retryValue = s.values.find((v) => v !== s.answer && !isPrime(v));
    const solveRetry = !isPrime(s.answer) && retryValue !== undefined
      ? (isKgv
        ? `Zerlege zuerst ${retryValue}: ${times(primeFactors(retryValue))}. Nimm jeden Primfaktor so oft wie in der häufigsten Zerlegung.`
        : `Zerlege zuerst ${retryValue}: ${times(primeFactors(retryValue))}. Suche dann die Primfaktoren, die in allen Zahlen vorkommen.`)
      : "";
    solve = kit({ ...step(
      s.ask,
      [s.unit === "Tagen" ? text("In ", num(s.answer, { mistakes }), " Tagen.") : text(num(s.answer, { mistakes }), ` ${s.unit}`)],
      isKgv ? `Schreibe die Vielfachen von ${Math.max(...s.values)} auf. Welches ist als Erstes auch durch ${s.values.length === 3 ? "die anderen Zahlen" : Math.min(...s.values)} teilbar?` : `Suche den größten gemeinsamen Teiler von ${V}.`,
      isKgv ? `kgV(${V}) = ${s.answer}` : `ggT(${V}) = ${s.answer}.` + (s.each ? " " + s.each(s.values.map((v) => v / s.answer)) : ""),
    ), ...(solveRetry ? { hintRetry: solveRetry } : {}) }, { ...(isKgv ? (s.values.length === 3 ? kgvKit : kgvKitList) : (s.values.length === 3 ? ggtKit : ggtKitList)), row: 0 }, [...lines, L("Antwort", isKgv ? `Das kgV ist die gesuchte Zeit bzw. Anzahl: ${s.answer} ${s.unit}.` : `Der ggT ist die größtmögliche Zahl: ${s.answer} ${s.unit}.${s.each ? " " + s.each(s.values.map((v) => v / s.answer)) : ""}`)]);
  }
  // Zeitstrahl (nur im Rechenschritt, nicht bei der Entscheidung ggT/kgV): Takte der einzelnen Abläufe. In der Aufgabe hat jede
  // Reihe ihre ersten drei Takte – so steht der gemeinsame Zeitpunkt nicht im Bild. Der Lösungsweg zeigt alle Takte und markiert den ersten gemeinsamen Zeitpunkt.
  if (isKgv && s.who && !s.plusOne) {
    const m = lcmAll(s.values);
    solve.content.unshift(keyless(timeline(s.values, s.who, s.unit, m, false)));
    const worked = solve.worked ?? [];
    if (worked.length) worked[worked.length - 1] = { ...worked[worked.length - 1], show: [...(worked[worked.length - 1].show ?? []), timeline(s.values, s.who, s.unit, m, true)] };
  }
  const steps = [decide, solve];
  // Folgefragen („Wie viele Runden …?“) entfallen: eine dritte Stufe würde in Schritt 1 die Antwort kgV verraten
  return { context: s.context, intro: [text(s.intro)], steps };
}

/** „schöne“ Teilung des Zeitstrahls: Strich alle step, Zahl alle every (höchstens etwa 30 Striche und 10 Zahlen) */
function timeScale(end: number): { step: number; every: number } {
  const nice = [1, 2, 5, 10, 20, 30, 60];
  // höchstens etwa 10 Teilstriche (nur Hauptstriche), damit Striche und Takt-Punkte am Handy nicht gedrängt stehen
  const step = nice.find((n) => end / n <= 10) ?? 60;
  const every = nice.find((n) => n % step === 0 && end / n <= 10) ?? step * Math.ceil(end / step / 10);
  return { step, every };
}

/** Zeitstrahl mit je einer Reihe pro Ablauf (Takt values[i]); full = alle Reihen gefüllt und das kgV markiert (Lösungsweg) */
function timeline(values: readonly number[], who: readonly string[], unit: string, m: number, full: boolean): Content {
  const u = unit === "Tagen" ? "Tage" : unit === "Uhr" ? "min" : unit;
  const longest = Math.max(...values);
  const { step, every } = timeScale(m + longest);
  const end = Math.ceil((m + Math.min(...values)) / every) * every;
  const multiples = (v: number) => range(1, Math.floor(end / v)).map((k) => k * v);
  return {
    t: "numberline", line: { start: 0, end, step, labelEvery: every }, unit: u, dots: [{ value: 0, label: unit === "Uhr" ? "Abfahrt" : "Start" }],
    // In der Aufgabe: jede Reihe gleich mit ihren ersten drei Takten (alle vor dem gemeinsamen Zeitpunkt) – so ist jede Reihe als
    // Takt erkennbar, aber kein gemeinsamer Punkt eingezeichnet; der Lösungsweg zeigt alle Takte
    rows: values.map((v, i) => ({ label: `${who[i] ?? `${i + 1}.`}: alle ${v} ${u}`, values: full ? multiples(v) : multiples(v).filter((x) => x < m && x <= 3 * v), ...(i ? { color: i === 1 ? "coral" as const : "g3" as const } : {}) })),
    ...(full ? { marks: [{ value: m, label: `${m}` }], dashed: [m] } : {}),
  };
}

const values2 = (values: readonly number[]): WorkedLine => (values.length === 2 ? kgvByMultiples(values[0], values[1]) : kgvWorked(values)[1]);

// ===========================================================================
// 6.2 Teilbarkeitsregeln
// ===========================================================================

const ENDING_RULE: Record<number, string> = {
  2: "Eine Zahl ist durch 2 teilbar, wenn sie auf 0, 2, 4, 6 oder 8 endet.",
  5: "Eine Zahl ist durch 5 teilbar, wenn sie auf 0 oder 5 endet.",
  10: "Eine Zahl ist durch 10 teilbar, wenn sie auf 0 endet.",
};

/** Zahl mit `digits` Stellen und vorgegebener Endziffer. */
function withEnding(rng: Rng, digits: number, last: number): number {
  return randInt(rng, 10 ** (digits - 2), 10 ** (digits - 1) - 1) * 10 + last;
}

function endziffer(level: Level, rng: Rng): Draft {
  const endKit = (rule: string): Kit => ({ tag: "Endziffer", why: "Für die Teilbarkeit durch 2, 5 oder 10 zählt nur die letzte Ziffer der Zahl.", rule, next: "Schau nur auf die letzte Ziffer und vergleiche sie mit der Regel.", row: 0, missing: "Es fehlt noch mindestens eine Zahl. Prüfe bei jeder Zahl die letzte Ziffer." });
  if (level === 1) {
    const r = pick(rng, [2, 5, 10]);
    const goodEnds = r === 2 ? [0, 2, 4, 6, 8] : r === 5 ? [0, 5] : [0];
    const badEnds = r === 2 ? [1, 3, 5, 7, 9] : r === 5 ? [1, 2, 3, 4, 6, 7, 8, 9] : [5, 5, 1, 2, 4, 6, 8];
    const correctCount = randInt(rng, 1, 4);
    const correct = range(1, correctCount).map(() => withEnding(rng, 3, pick(rng, goodEnds)));
    const wrong = range(1, randInt(rng, 6, 8) - correctCount).map(() => {
      // Fallen: passende Ziffer steht vorne, nicht am Ende
      const last = pick(rng, badEnds);
      const n = withEnding(rng, 3, last);
      return rng() < 0.4 ? Math.floor(n / 100) * 100 + pick(rng, goodEnds) * 10 + last : n;
    });
    const unique = [...new Set(correct)];
    const wrongs = [...new Set(wrong)].filter((n) => n % r !== 0);
    const goodText = goodEnds.length === 1 ? "0" : goodEnds.slice(0, -1).join(", ") + " oder " + goodEnds[goodEnds.length - 1];
    const all = [...unique, ...wrongs].sort((a, b) => a - b);
    return {
      steps: [kit(step2(
        `Wähle alle Zahlen aus, die durch ${r} teilbar sind.`,
        [cardsFor(numberChoice(rng, unique, wrongs), (option) => {
          const n = numberOf(option, all);
          return { message: `Auf welche Ziffer endet ${option}?`, why: `${option} endet auf ${n % 10}. Zahlen, die durch ${r} teilbar sind, enden auf ${goodText}. Andere Ziffern der Zahl spielen keine Rolle.`, tag: "Endziffer nicht beachtet", next: `Lies bei jeder Zahl die letzte Ziffer ab und vergleiche sie mit ${goodText}.`, row: 0, short: `${option} endet auf ${n % 10}.` };
        })],
        `Schau nur auf die letzte Ziffer: Welche Endziffern erlauben ${r}?`,
        `${ENDING_RULE[r]} Also: ${listText([...unique].sort((a, b) => a - b))}`,
        `Lies zuerst bei ${fmt(all[0])} die letzte Ziffer ab: ${all[0] % 10}. Prüfe dann, ob diese Ziffer zu ${goodText} gehört.`,
      ), endKit(ENDING_RULE[r]), [
        L("Endziffern ablesen", "Lies bei jeder Zahl die letzte Ziffer ab.", all.map((n) => `${fmt(n)} endet auf ${n % 10}`)),
        L("Regel anwenden", ENDING_RULE[r], [`Passende Zahlen: ${listText([...unique].sort((a, b) => a - b))}`]),
      ])],
    };
  }
  const digits = () => (level === 2 ? randInt(rng, 3, 5) : randInt(rng, 4, 6));
  const cats = [() => 0, () => pick(rng, [2, 4, 6, 8]), () => 5, () => pick(rng, [1, 3, 7, 9])];
  // Endziffern mit Wiederholung ziehen, damit die Zuordnung kein Ausschlussverfahren ist
  let ends: number[] = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    ends = range(1, 4).map(() => pick(rng, cats)());
    const kinds = new Set(ends.map((e) => (e === 0 ? 0 : e === 5 ? 2 : e % 2 === 0 ? 1 : 3)));
    if (kinds.size >= 2 && kinds.size <= 4 && (attempt > 30 || kinds.size <= 3)) break;
  }
  const numbers = ends.map((e) => withEnding(rng, digits(), e));
  if (level === 2) {
    const goodFor = (r: number) => (r === 2 ? "0, 2, 4, 6 oder 8" : r === 5 ? "0 oder 5" : "0");
    return {
      steps: [kit(step2(
        "Ist die Zahl durch 2, durch 5, durch 10 teilbar?",
        [{
          t: "table",
          head: [["Zahl"], ["durch 2"], ["durch 5"], ["durch 10"]],
          rows: numbers.map((n, index): Inline[][] => [[fmt(n)], ...[2, 5, 10].map((r): Inline[] => [selWith(YES_NO, n % r === 0 ? 0 : 1, () => ({
            message: `Auf welche Ziffer endet ${fmt(n)}? Vergleiche sie mit der Regel für ${r}.`,
            why: n % r === 0 ? `${fmt(n)} endet auf ${n % 10}, und Zahlen mit dieser Endziffer sind durch ${r} teilbar.` : `${fmt(n)} endet auf ${n % 10}. Durch ${r} teilbare Zahlen enden auf ${goodFor(r)}.`,
            tag: "Endziffer falsch gedeutet", next: `Lies die letzte Ziffer von ${fmt(n)} ab und vergleiche sie mit der Regel für ${r}.`, row: index, short: `Entscheidend ist die Endziffer ${n % 10}.`,
          }))])]),
        }],
        `Lies die Endziffer von ${fmt(numbers[0])} ab. Eine Zahl kann durch mehrere dieser Zahlen teilbar sein.`,
        numbers.map((n) => `${fmt(n)}: ${[2, 5, 10].filter((r) => n % r === 0).map((r) => "durch " + r).join(", ") || "durch keine"}`).join("; "),
        `Lies zuerst die Endziffer von ${fmt(numbers[0])} ab: ${numbers[0] % 10}. Prüfe dann, ob sie gerade ist und ob sie 0 oder 5 ist.`,
      ), endKit("Durch 2: gerade Endziffer. Durch 5: Endziffer 0 oder 5. Durch 10: Endziffer 0."),
      numbers.map((n) => L(fmt(n), `Endziffer ${n % 10}: ${[2, 5, 10].filter((r) => n % r === 0).map((r) => "durch " + r).join(", ") || "durch keine dieser Zahlen"} teilbar.`, [`durch 2: ${n % 2 === 0 ? "ja" : "nein"}`, `durch 5: ${n % 5 === 0 ? "ja" : "nein"}`, `durch 10: ${n % 10 === 0 ? "ja" : "nein"}`])))],
    };
  }
  const CATS = ["durch 2 und durch 5", "durch 2, aber nicht durch 5", "durch 5, aber nicht durch 2", "weder durch 2 noch durch 5"];
  const cat = (n: number) => (n % 10 === 0 ? 0 : n % 2 === 0 ? 1 : n % 5 === 0 ? 2 : 3);
  const failing = (c: number, n: number): string => {
    const e = n % 10;
    if (c === 0) return `Damit eine Zahl durch 2 und durch 5 teilbar ist, müsste sie auf 0 enden. ${fmt(n)} endet auf ${e}.`;
    if (c === 1) return e % 2 !== 0 ? `Für „durch 2“ müsste die Endziffer gerade sein. ${fmt(n)} endet auf ${e}.` : `Eine Zahl, die auf 0 endet, ist auch durch 5 teilbar. „Nicht durch 5“ passt also nicht zu ${fmt(n)}.`;
    if (c === 2) return e !== 5 && e !== 0 ? `Für „durch 5“ müsste die Zahl auf 0 oder 5 enden. ${fmt(n)} endet auf ${e}.` : `Eine Zahl, die auf 0 endet, ist auch durch 2 teilbar. „Nicht durch 2“ passt also nicht zu ${fmt(n)}.`;
    return e % 2 === 0 ? `Eine gerade Endziffer bedeutet: durch 2 teilbar. Das passt nicht zu „weder … noch“ bei ${fmt(n)}.` : `Endziffer 5 bedeutet: durch 5 teilbar. Das passt nicht zu „weder … noch“ bei ${fmt(n)}.`;
  };
  const catCard = (n: number, index: number) => (wrong: number): Omit<SelMistake, "option"> => ({
    message: `Auf welche Ziffer endet ${fmt(n)}? Prüfe damit beide Bedingungen dieser Beschreibung.`, why: failing(wrong, n),
    tag: "Endziffer falsch gedeutet", rule: "Durch 2: gerade Endziffer. Durch 5: Endziffer 0 oder 5. Durch beide: Endziffer 0.", next: `Lies die letzte Ziffer von ${fmt(n)} ab und prüfe, ob sie gerade ist und ob sie 0 oder 5 ist.`, row: index, short: `${fmt(n)} endet auf ${n % 10}.`,
  });
  return {
    steps: [kit(step2(
      "Ordne jeder Zahl die passende Beschreibung zu. Wähle in jeder Zeile aus.",
      [{ t: "table", head: [["Zahl"], ["Beschreibung"]], rows: numbers.map((n, index): Inline[][] => [[fmt(n)], [selWith(CATS, cat(n), catCard(n, index))]]) }],
      `Nimm bei ${fmt(numbers[0])} die Endziffer. Prüfe dann die Bedingungen für 2 und für 5.`,
      numbers.map((n) => `${fmt(n)} endet auf ${n % 10} → ${CATS[cat(n)]}`).join("; ") + ". Durch 2 und 5 teilbar heißt: auf 0 enden.",
      `Nimm zuerst ${fmt(numbers[0])}, ihre Endziffer ist ${numbers[0] % 10}. Prüfe dann, ob sie gerade ist und ob sie 0 oder 5 ist.`,
    ), endKit("Durch 2: gerade Endziffer. Durch 5: Endziffer 0 oder 5. Durch beide: Endziffer 0."),
    numbers.map((n) => L(fmt(n), `${fmt(n)} endet auf ${n % 10}: ${CATS[cat(n)]}.`, [`durch 2: ${n % 2 === 0 ? "ja" : "nein"}, durch 5: ${n % 5 === 0 ? "ja" : "nein"}`])))],
  };
}

// teilbarkeit-zahlen-bilden -------------------------------------------------

function twoDigitFromCards(cards: number[], test: (n: number) => boolean): number[] {
  const out: number[] = [];
  for (const a of cards) for (const b of cards) if (a !== b && a !== 0 && test(10 * a + b)) out.push(10 * a + b);
  return [...new Set(out)].sort((x, y) => x - y);
}

function zahlenBilden(level: Level, rng: Rng): Draft {
  const r = level === 1 ? pick(rng, [10, 10, 5]) : level === 2 ? 5 : 10;
  const rightText = r === 5 ? "0 oder 5" : "0";
  /** Auswahl der Endziffer: Optionen gemischt, damit die richtige nicht immer an derselben Stelle steht */
  const endSel = (three: boolean, forTwoAndFive = false): SelectGap => {
    const options = shuffle(rng, three ? ["0", "5", "0 oder 5"] : ["0", "5", "0 oder 5", "eine gerade Ziffer"]);
    const correct = options.indexOf(forTwoAndFive ? "0" : rightText);
    return selWith(options, correct, (wrong) => {
      const chosen = options[wrong];
      if (forTwoAndFive) {
        const why = chosen === "5" ? "Eine Zahl mit Endziffer 5 ist ungerade, also nicht durch 2 teilbar." : chosen === "0 oder 5" ? "Für die Teilbarkeit durch 2 muss die Endziffer außerdem gerade sein. Die 5 ist ungerade." : "Für die Teilbarkeit durch 5 muss die Endziffer 0 oder 5 sein. Die Ziffern 2, 4, 6 und 8 gehen nicht.";
        return { message: "Prüfe die Ziffer mit beiden Regeln: durch 2 und durch 5.", why, tag: "nur eine Regel beachtet", next: "Schreibe auf, welche Endziffern die Regel für 2 erlaubt und welche die Regel für 5. Welche steht in beiden Listen?", row: 2, short: "Die Endziffer muss zu beiden Regeln passen." };
      }
      if (r === 10) {
        const why = chosen === "5" ? "Eine Zahl mit Endziffer 5 ist durch 5, aber nicht durch 10 teilbar." : chosen === "0 oder 5" ? "Die 5 gehört zur Regel für 5. Alle Vielfachen von 10 (10, 20, 30, …) haben dieselbe Endziffer." : "Gerade Endziffern reichen für die Teilbarkeit durch 2. Die Vielfachen von 10 (10, 20, 30, …) haben alle dieselbe Endziffer.";
        return { message: "Schreibe die ersten Vielfachen von 10 auf: Welche Endziffer haben sie?", why, tag: "Regel verwechselt", next: "Schreibe 10, 20, 30, 40, … auf und schau auf die letzte Ziffer.", row: 0, short: "Vielfache von 10 haben immer dieselbe Endziffer." };
      }
      const why = chosen === "0" ? "Vielfache von 5 sind 5, 10, 15, 20, … Sie enden abwechselnd auf 5 und auf 0, nicht nur auf 0." : chosen === "5" ? "Vielfache von 5 sind 5, 10, 15, 20, … Sie enden abwechselnd auf 5 und auf 0, nicht nur auf 5." : "Gerade Endziffern gehören zur Regel für 2. Vielfache von 5 sind 5, 10, 15, 20, … Sie enden nur auf 5 oder 0.";
      return { message: "Schreibe die ersten Vielfachen von 5 auf: Auf welche Ziffern enden sie?", why, tag: "Regel verwechselt", next: "Schreibe 5, 10, 15, 20, … auf und schau auf die letzte Ziffer.", row: 0, short: "Vielfache von 5 enden auf 0 oder 5." };
    });
  };
  const bildenKit: Kit = { tag: "Endziffer", why: "Für die Teilbarkeit durch 2, 5 oder 10 zählt nur die letzte Ziffer.", rule: ENDING_RULE[r], next: "Lege zuerst die Endziffer fest und überlege dann, welche Karten davor liegen können.", row: 0 };
  if (level === 3) {
    const k = pick(rng, [4, 4, 5]);
    const cards = [0, ...sample(rng, range(1, 9), k - 1)].sort((a, b) => a - b);
    const shuffled = shuffle(rng, cards);
    const nz = cards.filter((c) => c > 0);
    const count = (k - 1) * (k - 2);
    const smallest = nz[0] * 100 + nz[1] * 10;
    const largest = nz[nz.length - 1] * 100 + nz[nz.length - 2] * 10;
    const with5 = cards.includes(5);
    const countMistakes: Mistake[] = [
      cd(count * 2, with5 ? "Hast du auch Zahlen mit Endziffer 5 gezählt? Die sind nicht durch 2 teilbar." : "Du hast zu viele Zahlen gezählt. Nur Zahlen mit Endziffer 0 zählen.", with5 ? "Die Karte 5 als Endziffer ergibt ungerade Zahlen, die nicht durch 2 teilbar sind." : "Die 0 steht immer hinten. Danach kommt es nur noch auf die beiden anderen Stellen an, und jede Karte darf nur einmal vorkommen.", "Überlege: Wie viele Karten kommen für die erste Stelle infrage, wie viele dann noch für die zweite?", { tag: "zu viele gezählt", rule: "Bei einer Zahl, die durch 2 und 5 teilbar ist, steht hinten eine 0.", row: 1 }),
      ...(with5 ? [cd(count + (k - 2) * (k - 2), "Zahlen mit Endziffer 5 sind nicht durch 2 teilbar.", "Eine Zahl mit Endziffer 5 ist ungerade, also nicht durch 2 teilbar. Solche Zahlen zählen nicht mit.", "Zähle nur Zahlen, die auf 0 enden.", { tag: "Endziffer 5 mitgezählt", rule: "Bei einer Zahl, die durch 2 und 5 teilbar ist, steht hinten eine 0.", row: 1 })] : []),
    ];
    const notZero = (a: number, b: number) => a * 100 + b;
    return {
      intro: [text(`Ziffernkarten: ${shuffled.join("  ")}. Jede Karte darf in einer Zahl nur einmal vorkommen.`)],
      steps: [
        kit(step(
          "Auf welche Ziffer muss eine Zahl enden, damit sie durch 2 und durch 5 teilbar ist?",
          [text("Die Zahl endet auf ", endSel(false, true), ".")],
          `Welche Endziffer erlauben die Regeln für 2 und für 5 gemeinsam?`,
          "Durch 2: Endziffer 0, 2, 4, 6, 8. Durch 5: Endziffer 0 oder 5. Beides zusammen geht nur mit 0.",
        ), { ...bildenKit, rule: "Durch 2: gerade Endziffer. Durch 5: Endziffer 0 oder 5.", row: 2 }, [
          L("Regel für 2", "Eine Zahl ist durch 2 teilbar, wenn sie auf 0, 2, 4, 6 oder 8 endet.", ["Endziffern: 0, 2, 4, 6, 8"]),
          L("Regel für 5", "Eine Zahl ist durch 5 teilbar, wenn sie auf 0 oder 5 endet.", ["Endziffern: 0, 5"]),
          L("Beides zusammen", "Nur die Endziffer 0 steht in beiden Listen.", ["Endziffer 0"]),
        ]),
        kit(step2(
          "Wie viele dreistellige Zahlen mit diesen Ziffernkarten sind durch 2 und durch 5 teilbar? Gib auch die kleinste und die größte an.",
          [
            text("So viele Zahlen gibt es: ", num(count, { mistakes: countMistakes })),
            text("Die kleinste ist ", num(smallest, { mistakes: [cd(notZero(nz[0], nz[1]), "Die Zahl muss auf 0 enden.", "Eine Zahl, die durch 2 und 5 teilbar ist, endet auf 0. Bei deiner Zahl steht eine andere Ziffer hinten.", "Lege die 0 nach hinten und ordne davor die kleinsten Karten.", { tag: "Endziffer nicht 0", rule: "Bei einer Zahl, die durch 2 und 5 teilbar ist, steht hinten eine 0.", row: 2 })] }), ", die größte ist ", num(largest, { mistakes: [cd(notZero(nz[nz.length - 1], nz[nz.length - 2]), "Die Zahl muss auf 0 enden.", "Eine Zahl, die durch 2 und 5 teilbar ist, endet auf 0. Bei deiner Zahl steht eine andere Ziffer hinten.", "Lege die 0 nach hinten und ordne davor die größten Karten.", { tag: "Endziffer nicht 0", rule: "Bei einer Zahl, die durch 2 und 5 teilbar ist, steht hinten eine 0.", row: 2 })] }), "."),
          ],
          `Die 0 steht immer hinten. Wie viele Möglichkeiten gibt es dann für die erste und die zweite Stelle?`,
          `Die 0 ist hinten. Für die erste Stelle gibt es ${k - 1} Karten, für die zweite noch ${k - 2}: ${k - 1} · ${k - 2} = ${count}. Kleinste: ${smallest}, größte: ${largest}.`,
          `Die 0 liegt hinten, für die erste Stelle bleiben ${k - 1} Karten. Prüfe dann, wie viele Karten für die zweite Stelle übrig sind.`,
        ), { ...bildenKit, rule: "Bei einer Zahl, die durch 2 und 5 teilbar ist, steht hinten eine 0.", why: "Die 0 muss hinten stehen. Für die beiden anderen Stellen kommt es auf die Auswahl und die Reihenfolge der übrigen Karten an.", row: 1 }, [
          L("0 nach hinten", "Eine Zahl, die durch 2 und 5 teilbar ist, endet auf 0. Die Karte 0 liegt also hinten.", []),
          L("Möglichkeiten zählen", `Für die erste Stelle bleiben ${k - 1} Karten, für die zweite noch ${k - 2}.`, [`${k - 1} · ${k - 2} = ${count}`]),
          L("Kleinste und größte", "Vorn stehen die kleinsten bzw. die größten Karten, hinten steht die 0.", [`kleinste: ${smallest}`, `größte: ${largest}`]),
        ]),
      ],
    };
  }
  if (rng() < 0.5) {
    const hasZero = r === 10 || rng() < 0.75;
    const hasFive = r === 5 && (!hasZero || rng() < 0.6);
    const base = [...(hasZero ? [0] : []), ...(hasFive ? [5] : [])];
    const others = sample(rng, range(1, 9).filter((d) => d !== 5), 4 - base.length);
    const cards = shuffle(rng, [...base, ...others]);
    const answer = twoDigitFromCards(cards, (n) => n % r === 0);
    if (answer.length < 2) return zahlenBilden(level, rng);
    const extra = (): Mistake[] => [
      ...(hasFive ? [
        cd(55, "Jede Karte darfst du nur einmal verwenden.", "Die Karte 5 liegt nur einmal auf dem Tisch. Die Zahl 55 braucht sie zweimal.", "Prüfe bei jeder Zahl, ob du jede Karte höchstens einmal brauchst.", { tag: "Karte doppelt", rule: "Jede Karte darf in einer Zahl nur einmal vorkommen.", row: 1 }),
        cd(5, "05 ist keine zweistellige Zahl.", "Eine zweistellige Zahl hat zwei Ziffern und beginnt nicht mit 0.", "Lege eine Karte ungleich 0 nach vorn und eine passende Karte nach hinten.", { tag: "führende 0", rule: "Eine zweistellige Zahl beginnt nicht mit 0.", row: 1 }),
      ] : []),
      cd(0, "Eine zweistellige Zahl beginnt nicht mit 0.", "0 ist keine zweistellige Zahl. Eine zweistellige Zahl braucht zwei Karten und beginnt nicht mit 0.", "Lege eine Karte ungleich 0 nach vorn und eine passende Karte nach hinten.", { tag: "führende 0", rule: "Eine zweistellige Zahl beginnt nicht mit 0.", row: 1 }),
    ];
    return {
      intro: [text(`Ziffernkarten: ${cards.join("  ")}. Jede Karte darf in einer Zahl nur einmal vorkommen.`)],
      steps: [
        ...(level === 1 ? [kit(step(
          `Auf welche Ziffer muss eine Zahl enden, damit sie durch ${r} teilbar ist?`,
          [text("Die Zahl endet auf ", endSel(false), ".")],
          `Denk an die Vielfachen von ${r}: ${r}, ${2 * r}, ${3 * r}, …`,
          ENDING_RULE[r],
        ), bildenKit, [L("Vielfache aufschreiben", `Schreibe die ersten Vielfachen von ${r} auf.`, [`${r}, ${2 * r}, ${3 * r}, ${4 * r}, …`]), L("Endziffer ablesen", ENDING_RULE[r], [`Endziffer: ${rightText}`])])] : []),
        kit(step(
          `Bilde alle zweistelligen Zahlen, die durch ${r} teilbar sind. Schreibe sie der Größe nach auf.`,
          [text(...orderedGaps(answer, ", ", extra))],
          level === 1 ? "Lege die 0 nach hinten. Welche Karten können vorne liegen?" : "Die Endziffer muss 0 oder 5 sein. Welche Karten können dann vorne liegen?",
          `${ENDING_RULE[r]} Also: ${listText(answer)}`,
        ), { ...bildenKit, why: "Eine zweistellige Zahl aus zwei verschiedenen Karten muss auf die richtige Endziffer enden und darf vorn keine 0 haben.", row: 1 }, [
          L("Endziffer festlegen", ENDING_RULE[r], [`Endziffer: ${rightText}`]),
          L("Zahlen bilden", "Lege eine passende Karte nach hinten und davor eine andere Karte, die nicht 0 ist.", [listText(answer)]),
        ]),
      ],
    };
  }
  const width = r === 10 ? randInt(rng, 25, 45) : randInt(rng, 16, 28);
  const lo = randInt(rng, 101, 950);
  const hi = lo + width;
  const answer = range(lo + 1, hi - 1).filter((n) => n % r === 0);
  const nearRule = r === 5 ? "0 oder 5" : "0";
  return {
    steps: [
      ...(level === 1 ? [kit(step(
        `Auf welche Ziffer muss eine Zahl enden, damit sie durch ${r} teilbar ist?`,
        [text("Die Zahl endet auf ", endSel(true), ".")],
        `Denk an die Vielfachen von ${r}: ${r}, ${2 * r}, ${3 * r}, …`,
        ENDING_RULE[r],
      ), bildenKit, [L("Vielfache aufschreiben", `Schreibe die ersten Vielfachen von ${r} auf.`, [`${r}, ${2 * r}, ${3 * r}, ${4 * r}, …`]), L("Endziffer ablesen", ENDING_RULE[r], [`Endziffer: ${rightText}`])])] : []),
      kit(step2(
        `Welche Zahlen zwischen ${lo} und ${hi} sind durch ${r} teilbar? Schreibe sie der Größe nach auf.`,
        [text(...orderedGaps(answer, ", ", (v) => [1, -1].map((delta) => cd(v + delta, `Die Zahl muss auf ${nearRule} enden.`, `Deine Zahl endet auf ${(v + delta) % 10}. Durch ${r} teilbare Zahlen enden auf ${nearRule}.`, `Suche die erste Zahl nach ${lo}, die auf ${nearRule} endet, und gehe von dort weiter.`, { tag: "Endziffer nicht beachtet", rule: ENDING_RULE[r], row: 1 }))))],
        `Suche die erste passende Zahl nach ${lo}. Dann geht es in ${r}er-Schritten weiter.`,
        `${ENDING_RULE[r]} Also: ${listText(answer)}`,
        `Prüfe zuerst ${lo}: ${divisionText(lo, r)}. Gehe dann zur nächsten Zahl nach ${lo} weiter.`,
      ), { ...bildenKit, row: 1 }, [
        L("Erste passende Zahl", `Suche nach ${lo} die erste Zahl mit der richtigen Endziffer (${nearRule}).`, [`${fmt(answer[0])}`]),
        L("Weitergehen", `Von dort aus geht es in ${r}er-Schritten weiter, bis ${hi} erreicht ist.`, [listText(answer)]),
      ]),
    ],
  };
}

// teilbarkeit-quersumme -----------------------------------------------------

function qsMistakes(n: number, row = 0): Mistake[] {
  const digits = String(n).split("").map(Number);
  return digits.filter((d) => d > 0).map((d) => cd(digitSum(n) - d, "Hast du alle Ziffern addiert?", "Die Quersumme ist die Summe aller Ziffern der Zahl. In deiner Summe fehlt mindestens eine Ziffer.", "Schreibe alle Ziffern der Zahl mit Pluszeichen auf und addiere sie der Reihe nach.", { tag: "Ziffer vergessen", rule: "Die Quersumme ist die Summe aller Ziffern einer Zahl.", row, short: "Alle Ziffern zählen zur Quersumme." }));
}

const qsRule = "Eine Zahl ist durch 3 (bzw. durch 9) teilbar, wenn ihre Quersumme durch 3 (bzw. durch 9) teilbar ist.";
const qsKit: Kit = { tag: "Quersumme", why: "Ob eine Zahl durch 3 teilbar ist, entscheidet die Quersumme: die Summe aller Ziffern.", rule: qsRule, next: "Addiere alle Ziffern und prüfe, ob die Quersumme durch 3 teilbar ist.", row: 0 };
const DIV3 = ["durch 3 teilbar", "nicht durch 3 teilbar"];
const qsLine = (n: number) => String(n).split("").join(" + ") + " = " + digitSum(n);

/** Erster Teilschritt der Quersumme: die ersten drei Ziffern mit Zwischensumme (ohne die ganze Summe zu verraten). */
const qsStart = (n: number) => {
  const ds = String(n).split("").map(Number).slice(0, 3);
  return `${ds.join(" + ")} = ${ds.reduce((sum, d) => sum + d, 0)}`;
};

/** Drei Ablenker so wählen, dass die richtige Option an einer zufälligen Stelle der Längenrangfolge steht (Länge verrät nichts). */
function lengthMixed(rng: Rng, correct: string, pool: readonly string[]): string[] {
  const combos: string[][] = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) combos.push([pool[i], pool[j], pool[k]]);
  const want = randInt(rng, 0, 3);
  const ordered = shuffle(rng, combos);
  return ordered.find((c) => c.filter((t) => t.length > correct.length).length === want) ?? ordered[0];
}

function quersumme(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const count = pick(rng, [2, 2, 3]);
    const yesCount = randInt(rng, 0, count);
    const numbers: number[] = [];
    while (numbers.length < count) {
      const wantYes = numbers.length < yesCount;
      let n = wantYes ? 3 * randInt(rng, 4, 33) : randInt(rng, 11, 99);
      if (!wantYes && n % 3 === 0) n += pick(rng, [1, -1]);
      if (!numbers.includes(n)) numbers.push(n);
    }
    const order = shuffle(rng, numbers);
    return {
      steps: [
        kit(step2(
          "Berechne die Quersumme.",
          order.map((n, index) => text(`Quersumme von ${n}: ${String(n).split("").join(" + ")} = `, num(digitSum(n), { mistakes: [
            cd(n % 10, "Addiere beide Ziffern.", "Die Quersumme enthält alle Ziffern der Zahl. Du hast nur die Einerziffer genommen.", "Schreibe beide Ziffern der Zahl auf und addiere sie.", { tag: "nur eine Ziffer", rule: "Die Quersumme ist die Summe aller Ziffern einer Zahl.", row: index }),
            cd(Math.floor(n / 10), "Addiere beide Ziffern.", "Die Quersumme enthält alle Ziffern der Zahl. Du hast nur die Zehnerziffer genommen.", "Schreibe beide Ziffern der Zahl auf und addiere sie.", { tag: "nur eine Ziffer", rule: "Die Quersumme ist die Summe aller Ziffern einer Zahl.", row: index }),
          ] }))),
          `Zähle bei ${order[0]} alle Ziffern zusammen, auch die Zehnerziffer.`,
          order.map(qsLine).join("; "),
          `Notiere zuerst die Ziffern von ${order[0]}: ${String(order[0]).split("").join(" + ")}. Addiere sie dann von links nach rechts.`,
        ), { ...qsKit, why: "Die Quersumme ist die Summe aller Ziffern der Zahl." }, order.map((n) => L(`Quersumme von ${n}`, "Addiere alle Ziffern der Zahl.", [qsLine(n)]))),
        kit(step2(
          "Entscheide mit der Quersummenregel.",
          order.map((n, index) => text(`${n} ist `, selWith(DIV3, n % 3 === 0 ? 0 : 1, () => ({ message: `Ist die Quersumme ${digitSum(n)} durch 3 teilbar? Prüfe mit der Dreierreihe.`, why: `Bei der Regel für die Teilbarkeit durch 3 entscheidet nur die Quersumme ${digitSum(n)}. Man schaut nicht auf die Zahl selbst.`, tag: "Quersumme nicht geprüft", next: `Prüfe, ob ${digitSum(n)} in der Dreierreihe (3, 6, 9, 12, …) steht.`, row: index, short: `Entscheidend ist die Quersumme ${digitSum(n)}.` })), ".")),
          `Bilde bei ${order[0]} die Quersumme und prüfe sie mit der Dreierreihe.`,
          order.map((n) => `Quersumme ${digitSum(n)} → ${n % 3 === 0 ? "durch 3 teilbar" : "nicht durch 3 teilbar"}`).join("; "),
          `Bilde zuerst die Quersumme von ${order[0]}: ${digitSum(order[0])}. Prüfe dann, ob sie in der Dreierreihe steht.`,
        ), { ...qsKit, next: "Prüfe, ob die Quersumme in der Dreierreihe steht." }, order.map((n) => L(`${n}`, `Die Quersumme ${digitSum(n)} ${n % 3 === 0 ? "steht in der Dreierreihe" : "steht nicht in der Dreierreihe"}: ${n} ist ${n % 3 === 0 ? "" : "nicht "}durch 3 teilbar.`, [divisionText(digitSum(n), 3)]))),
      ],
    };
  }
  if (level === 2) {
    const yesCount = randInt(rng, 0, 3);
    const numbers = shuffle(rng, range(1, 3).map((i) => {
      let n = randInt(rng, 1000, 9999);
      if (i <= yesCount) n -= n % 3;
      else if (n % 3 === 0) n += 1;
      return n;
    }));
    return {
      steps: [kit(step2(
        "Berechne die Quersumme und entscheide: Ist die Zahl durch 3 teilbar?",
        [{
          t: "table",
          head: [["Zahl"], ["Quersumme"], ["durch 3 teilbar?"]],
          rows: numbers.map((n, index): Inline[][] => [[fmt(n)], [num(digitSum(n), { mistakes: qsMistakes(n, index) })], [selWith(YES_NO, n % 3 === 0 ? 0 : 1, () => ({ message: `Ist die Quersumme ${digitSum(n)} durch 3 teilbar?`, why: `Für die Teilbarkeit durch 3 zählt nur die Quersumme der Zahl, nicht die Zahl selbst.`, tag: "Quersumme nicht geprüft", next: `Bilde die Quersumme von ${fmt(n)} und prüfe, ob sie in der Dreierreihe steht.`, row: index, short: "Entscheidend ist die Quersumme." }))]]),
        }],
        `Addiere die Ziffern von ${fmt(numbers[0])}. Ist die Quersumme durch 3 teilbar, dann auch die Zahl.`,
        numbers.map((n) => `${qsLine(n)} → ${n % 3 === 0 ? "ja" : "nein"}`).join("; "),
        `Schreibe zuerst die Ziffern von ${fmt(numbers[0])} auf: ${String(numbers[0]).split("").join(" + ")}. Addiere sie dann von links nach rechts.`,
      ), qsKit, numbers.map((n) => L(fmt(n), `Addiere die Ziffern und prüfe die Quersumme mit der Dreierreihe.`, [qsLine(n), `${digitSum(n)} ${digitSum(n) % 3 === 0 ? "steht" : "steht nicht"} in der Dreierreihe → ${n % 3 === 0 ? "ja" : "nein"}`])))],
    };
  }
  const yesCount = randInt(rng, 1, 4);
  const numbers = range(1, 6).map((i) => {
    let n = randInt(rng, 100000, 999999);
    if (i <= yesCount) n -= n % 3;
    else if (n % 3 === 0) n += pick(rng, [1, 2]);
    return n;
  });
  const yes = numbers.filter((n) => n % 3 === 0);
  const focus = pick(rng, numbers);
  const s = digitSum(focus);
  const last = focus % 10;
  const ok = focus % 3 === 0;
  const neg = ok ? "" : "nicht ";
  const parity = (v: number) => (v % 2 === 0 ? "gerade" : "ungerade");
  // Alle Optionen: „Begründung, deshalb Folgerung“. Die Ablenker sind typische Fehlschlüsse.
  const correct = `Die Quersumme ${s} ist ${neg}durch 3 teilbar, deshalb ist die Zahl ${neg}durch 3 teilbar.`;
  const distractors: { text: string; why: string; tag: string }[] = [
    { text: `Die Endziffer ${last} ist ${last % 3 === 0 ? "" : "nicht "}durch 3 teilbar, deshalb ist die Zahl ${last % 3 === 0 ? "" : "nicht "}durch 3 teilbar.`, why: "Bei der Teilbarkeit durch 3 kommt es nicht auf die Endziffer an. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    { text: `Die Zahl ist ${parity(focus)}, deshalb ist sie ${focus % 2 === 0 ? "" : "nicht "}durch 3 teilbar.`, why: "Ob eine Zahl gerade ist, sagt nichts über die Teilbarkeit durch 3. Gerade Zahlen wie 4 oder 10 sind nicht durch 3 teilbar.", tag: "gerade statt Quersumme" },
    { text: `Die Quersumme ${s} ist ${parity(s)}, deshalb ist die Zahl ${s % 2 === 0 ? "" : "nicht "}durch 3 teilbar.`, why: "Ob die Quersumme gerade oder ungerade ist, sagt nichts über die Teilbarkeit durch 3. Entscheidend ist, ob die Quersumme selbst durch 3 teilbar ist.", tag: "Quersumme gerade/ungerade" },
    { text: `Die Endziffer ${last} ist ${last % 3 === 0 ? "" : "nicht "}durch 3 teilbar und die Zahl ist ${parity(focus)}, deshalb ist die Zahl ${last % 3 === 0 ? "" : "nicht "}durch 3 teilbar.`, why: "Weder die Endziffer noch das Gerade-Sein entscheidet über die Teilbarkeit durch 3. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    { text: `Die Zahl ist ${parity(focus)} und endet auf der Ziffer ${last}, deshalb ist die Zahl ${neg}durch 3 teilbar.`, why: "Weder das Gerade-Sein noch die Endziffer entscheidet über die Teilbarkeit durch 3. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    { text: `Die erste Ziffer ${Math.floor(focus / 100000)} ist ${Math.floor(focus / 100000) % 3 === 0 ? "" : "nicht "}durch 3 teilbar, deshalb ist die Zahl ${Math.floor(focus / 100000) % 3 === 0 ? "" : "nicht "}durch 3 teilbar.`, why: "Bei der Teilbarkeit durch 3 kommt es nicht auf die erste Ziffer an. Es zählt die Summe aller Ziffern.", tag: "Anfangsziffer statt Quersumme" },
  ];
  const flipped = { text: `Die Quersumme ${s} ist ${ok ? "nicht " : ""}durch 3 teilbar, deshalb ist die Zahl ${ok ? "nicht " : ""}durch 3 teilbar.`, why: `Die Regel wird richtig benutzt, aber die Quersumme ${s} ist ${ok ? "" : "nicht "}durch 3 teilbar (${divisionText(s, 3)}).`, tag: "Quersumme falsch gedeutet" };
  return {
    steps: [
      kit(step2(
        "Wähle alle Zahlen aus, die durch 3 teilbar sind.",
        [cardsFor(numberChoice(rng, yes, numbers.filter((n) => n % 3 !== 0)), (option) => {
          const x = numberOf(option, numbers);
          return { message: `Bilde die Quersumme von ${option} und prüfe, ob sie durch 3 teilbar ist.`, why: `Die Quersumme von ${option} ist ${digitSum(x)}. ${digitSum(x)} ist nicht durch 3 teilbar, also auch ${option} nicht.`, tag: "Quersumme falsch gedeutet", next: `Addiere alle Ziffern von ${option} und schau, ob die Summe in der Dreierreihe steht.`, row: 0, short: `Quersumme ${digitSum(x)}: nicht durch 3 teilbar.` };
        })],
        `Berechne die Quersumme von ${fmt(numbers[0])}. Prüfe, ob sie durch 3 teilbar ist.`,
        numbers.map((n) => `${fmt(n)}: Quersumme ${digitSum(n)}`).join("; "),
        `Addiere zuerst die ersten drei Ziffern: ${qsStart(numbers[0])}. Zähle dann die restlichen Ziffern dazu.`,
      ), { ...qsKit, missing: "Es fehlt noch mindestens eine Zahl. Bilde bei jeder Zahl die Quersumme." }, [
        L("Quersummen bilden", "Addiere bei jeder Zahl alle Ziffern.", numbers.map((n) => `${fmt(n)}: ${qsLine(n)}`)),
        L("Auswählen", "Nur wenn die Quersumme durch 3 teilbar ist, ist es die Zahl auch.", [`Durch 3 teilbar: ${listText(yes)}`]),
      ]),
      kit(step2(
        `Warum ist ${fmt(focus)} ${ok ? "" : "nicht "}durch 3 teilbar?`,
        [cardsFor(choice(rng, correct, lengthMixed(rng, correct, [flipped, ...distractors].map((d) => d.text))), (option) => {
          const d = [flipped, ...distractors].find((item) => item.text === option);
          return { message: d === flipped ? "Rechne die Quersumme nach: Ist sie wirklich so durch 3 teilbar oder nicht?" : "Welche Regel gilt für die Teilbarkeit durch 3? Schau auf die Quersumme.", why: d?.why ?? "Für die Teilbarkeit durch 3 zählt die Quersumme.", tag: d?.tag ?? "falsche Regel", next: `Bilde die Quersumme von ${fmt(focus)} und prüfe, ob sie durch 3 teilbar ist.`, row: 1, short: d?.why };
        })],
        `Welche Regel gilt für die Teilbarkeit von ${fmt(focus)} durch 3?`,
        `${qsLine(focus)}. ${correct}`,
        `Addiere zuerst die ersten drei Ziffern: ${qsStart(focus)}. Zähle dann die restlichen Ziffern dazu.`,
      ), { ...qsKit, why: "Die Begründung muss die Quersummenregel benutzen: Ist die Quersumme durch 3 teilbar, dann auch die Zahl.", row: 1 }, [
        L("Quersumme bilden", `Addiere alle Ziffern von ${fmt(focus)}.`, [qsLine(focus)]),
        L("Regel anwenden", "Die Zahl ist genau dann durch 3 teilbar, wenn ihre Quersumme durch 3 teilbar ist.", [correct]),
      ]),
    ],
  };
}

// teilbarkeit-ziffer-ergaenzen ----------------------------------------------

const withBox = (digits: (number | null)[]) => digits.map((d) => (d === null ? "□" : String(d))).join("");

/** Ziffernauswahl: aufsteigend sortiert, damit die Reihenfolge nichts verrät. */
function digitChoice(rng: Rng, correct: readonly number[], wrongPool: readonly number[], total: number): Content {
  const wrong = sample(rng, wrongPool.filter((d) => !correct.includes(d)), Math.max(1, total - correct.length));
  const options = [...correct, ...wrong].sort((a, b) => a - b).map(String);
  return { t: "choice", options, answer: correct.map((d) => options.indexOf(String(d))), multiple: true };
}

function zifferErgaenzen(level: Level, rng: Rng): Draft {
  const prefixDigits = () => [randInt(rng, 1, 9), ...range(1, randInt(rng, 1, 3)).map(() => randInt(rng, 0, 9))];
  const digitKit = (why: string, rule: string, next: string): Kit => ({ tag: "Ziffer prüfen", why, rule, next, row: 0, missing: "Es fehlt noch mindestens eine passende Ziffer. Probiere jede Ziffer einzeln aus." });
  /** Karten für falsche Ziffern über die Quersumme */
  const qsDigit = (qs: number, divisor: number, extraFail?: (d: number) => string | null) => (option: string): Omit<SelMistake, "option"> => {
    const d = Number(option);
    const extra = extraFail?.(d);
    return {
      message: extra ? `Prüfe die Ziffer ${d} mit beiden Bedingungen.` : `Setze ${d} ein und bilde die Quersumme: Ist sie durch ${divisor} teilbar?`,
      why: extra ?? `${qs} + ${d} = ${qs + d}. Die Quersumme ${qs + d} ist nicht durch ${divisor} teilbar, also auch die Zahl nicht.`,
      tag: extra ? "Endziffer nicht passend" : "Quersumme nicht geprüft", next: extra ? "Prüfe zuerst, ob die Ziffer als Endziffer erlaubt ist, und erst danach die Quersumme." : `Addiere ${d} zur Summe der bekannten Ziffern und prüfe die Dreierreihe.`, row: extra ? 0 : 1, short: extra ?? `${qs} + ${d} = ${qs + d}: nicht durch ${divisor} teilbar.`,
    };
  };
  if (level === 1) {
    const r = pick(rng, [2, 5]);
    const pre = prefixDigits();
    const shown = withBox([...pre, null]);
    const answer = r === 2 ? [0, 2, 4, 6, 8] : [0, 5];
    return {
      steps: [kit(step(
        `Welche Ziffern passen in das Kästchen, damit ${shown} durch ${r} teilbar ist? Wähle alle aus.`,
        [cardsFor(digitChoice(rng, answer, range(0, 9), randInt(rng, 6, 10)), (option) => ({
          message: `Wenn ${option} im Kästchen steht: Auf welche Ziffer endet die Zahl?`,
          why: `Die Zahl würde auf ${option} enden. ${r === 2 ? "Nur gerade Endziffern (0, 2, 4, 6, 8)" : "Nur die Endziffern 0 und 5"} machen eine Zahl durch ${r} teilbar.`,
          tag: "Endziffer nicht passend", next: `Prüfe, ob ${option} zu den Endziffern der Regel für ${r} gehört.`, row: 0, short: `Endziffer ${option} passt nicht zur Regel für ${r}.`,
        }))],
        `Bei ${shown} zählt nur die letzte Ziffer. Welche darf es für ${r} sein?`,
        `${ENDING_RULE[r]} Also: ${answer.join(", ")}`,
      ), digitKit("Für die Teilbarkeit durch 2 und durch 5 zählt nur die Endziffer. Das Kästchen steht ganz hinten.", ENDING_RULE[r], "Schau, welche Ziffern als Endziffer erlaubt sind."), [
        L("Regel nutzen", ENDING_RULE[r], []),
        L("Ziffern auswählen", "Das Kästchen steht hinten, es zählt also nur seine Ziffer.", [`Passende Ziffern: ${answer.join(", ")}`]),
      ])],
    };
  }
  if (level === 2) {
    const pre = prefixDigits();
    const qs = pre.reduce((a, b) => a + b, 0);
    const answer = range(0, 9).filter((d) => (qs + d) % 3 === 0);
    const shown = withBox([...pre, null]);
    const sumMistakes = [...new Set(pre.filter((d) => d > 0))].map((d) => cd(qs - d, "Hast du alle bekannten Ziffern addiert?", "Die Summe der bekannten Ziffern enthält jede sichtbare Ziffer. In deiner Summe fehlt eine davon.", "Schreibe alle bekannten Ziffern mit Pluszeichen auf und addiere der Reihe nach.", { tag: "Ziffer vergessen", rule: "Die Quersumme ist die Summe aller Ziffern.", row: 0 }));
    return {
      steps: [
        kit({ ...step(
          "Addiere die bekannten Ziffern.",
          [text(`${pre.join(" + ")} = `, num(qs, { mistakes: sumMistakes }))],
          `Addiere die sichtbaren Ziffern: ${pre.join(" + ")}.`,
          `${pre.join(" + ")} = ${qs}`,
        ), ...(pre.length >= 3 && qs > pre[0] + pre[1] ? { hintRetry: `Addiere zuerst ${pre[0]} + ${pre[1]} = ${pre[0] + pre[1]}. Zähle dann die nächste Ziffer dazu.` } : {}) }, { tag: "Quersumme", why: "Addiere alle sichtbaren Ziffern; das Kästchen bleibt noch außen vor.", rule: "Die Quersumme ist die Summe aller Ziffern.", next: "Addiere die Ziffern der Reihe nach." }, [L("Ziffern addieren", "Addiere alle sichtbaren Ziffern der Reihe nach.", [`${pre.join(" + ")} = ${qs}`]), L("Zwischenergebnis", "Zu dieser Summe kommt später noch die Ziffer im Kästchen.", [`Summe ohne Kästchen: ${qs}`])]),
        kit(step(
          `Welche Ziffern passen in das Kästchen, damit ${shown} durch 3 teilbar ist? Wähle alle aus.`,
          [cardsFor(digitChoice(rng, answer, range(0, 9), randInt(rng, 7, 10)), qsDigit(qs, 3))],
          `Addiere zu den bekannten Ziffern von ${shown} eine Ziffer und prüfe die Dreierreihe.`,
          answer.map((d) => `${qs} + ${d} = ${qs + d}`).join(", ") + ` → ${answer.join(", ")}`,
        ), digitKit("Die Zahl ist durch 3 teilbar, wenn die Quersumme (bekannte Ziffern plus Kästchen) durch 3 teilbar ist.", qsRule, "Addiere die Ziffer zur Summe aus Schritt 1 und prüfe die Dreierreihe."), [
          L("Quersumme aufstellen", `Die bekannten Ziffern haben die Summe ${qs}. Dazu kommt die Ziffer im Kästchen.`, [`${qs} + Kästchen`]),
          L("Ziffern ausprobieren", "Probiere die Ziffern 0 bis 9: Die Summe muss in der Dreierreihe stehen.", range(0, 9).map((d) => `${qs} + ${d} = ${qs + d}${(qs + d) % 3 === 0 ? " ✓" : ""}`)),
        ]),
      ],
    };
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    const mode = randInt(rng, 0, 2);
    const pre = [randInt(rng, 1, 9), ...range(1, randInt(rng, 2, 3)).map(() => randInt(rng, 0, 9))];
    if (mode === 1) {
      const at = randInt(rng, 1, pre.length - 1);
      const digits: (number | null)[] = pre.map((d, i) => (i === at ? null : d));
      const qs = pre.reduce((a, b, i) => (i === at ? a : a + b), 0);
      const answer = range(0, 9).filter((d) => (qs + d) % 3 === 0);
      const shown = withBox(digits);
      return {
        steps: [kit(step(
          `Welche Ziffern passen in das Kästchen, damit ${shown} durch 3 teilbar ist? Wähle alle aus.`,
          [cardsFor(digitChoice(rng, answer, range(0, 9), randInt(rng, 7, 10)), qsDigit(qs, 3))],
          `Bilde die Quersumme der sichtbaren Ziffern von ${shown}. Die Stelle des Kästchens ist egal.`,
          `Bekannte Ziffern: Quersumme ${qs}. ${answer.map((d) => `${qs} + ${d} = ${qs + d}`).join(", ")} → ${answer.join(", ")}`,
        ), digitKit("Die Zahl ist durch 3 teilbar, wenn die Quersumme durch 3 teilbar ist. Dabei ist egal, an welcher Stelle das Kästchen steht.", qsRule, "Addiere die Ziffer zur Summe der bekannten Ziffern und prüfe die Dreierreihe."), [
          L("Bekannte Ziffern addieren", "Addiere alle sichtbaren Ziffern. Die Stelle des Kästchens spielt keine Rolle.", [`Quersumme ohne Kästchen: ${qs}`]),
          L("Ziffern ausprobieren", "Die Summe mit der Ziffer im Kästchen muss in der Dreierreihe stehen.", range(0, 9).map((d) => `${qs} + ${d} = ${qs + d}${(qs + d) % 3 === 0 ? " ✓" : ""}`)),
        ])],
      };
    }
    const qs = pre.reduce((a, b) => a + b, 0);
    const shown = withBox([...pre, null]);
    const endings = mode === 0 ? [0, 5] : [0, 2, 4, 6, 8];
    const answer = endings.filter((d) => (qs + d) % 3 === 0);
    if (!answer.length) continue;
    const both = mode === 0 ? "durch 3 und durch 5" : "durch 2 und durch 3";
    const endText = mode === 0 ? "0 oder 5" : "0, 2, 4, 6 oder 8";
    const ruleFor = mode === 0 ? "Durch 5: Endziffer 0 oder 5." : "Durch 2: Endziffer 0, 2, 4, 6 oder 8.";
    return {
      steps: [kit(step(
        `Welche Ziffern passen in das Kästchen, damit ${shown} ${both} teilbar ist? Wähle alle aus.`,
        [cardsFor(digitChoice(rng, answer, range(0, 9), randInt(rng, 7, 10)), (option) => {
          const d = Number(option);
          return qsDigit(qs, 3, (x) => (endings.includes(x) ? null : `Die Zahl würde auf ${x} enden. ${mode === 0 ? "Durch 5 teilbar sind nur Zahlen mit Endziffer 0 oder 5." : "Durch 2 teilbar sind nur Zahlen mit gerader Endziffer."}`))(String(d));
        })],
        mode === 0 ? "Welche Endziffern sind für 5 möglich? Prüfe dann die Quersumme." : "Welche Endziffern sind für 2 möglich? Prüfe dann die Quersumme.",
        `${mode === 0 ? "Endziffer 0 oder 5" : "Endziffer gerade"}. Quersumme der anderen Ziffern: ${qs}. ` + answer.map((d) => `${qs} + ${d} = ${qs + d}`).join(", ") + ` → ${answer.join(", ")}`,
      ), digitKit("Die Ziffer muss beide Bedingungen erfüllen: eine passende Endziffer und eine durch 3 teilbare Quersumme.", `${ruleFor} Durch 3: Quersumme durch 3 teilbar.`, "Prüfe zuerst die Endziffer, dann die Quersumme."), [
        L("Endziffer festlegen", `${ruleFor} Das Kästchen steht hinten.`, [`Mögliche Ziffern: ${endText}`]),
        L("Quersumme prüfen", `Die bekannten Ziffern haben die Summe ${qs}. Mit der Ziffer im Kästchen muss die Summe in der Dreierreihe stehen.`, endings.map((d) => `${qs} + ${d} = ${qs + d}${(qs + d) % 3 === 0 ? " ✓" : ""}`)),
      ])],
    };
  }
  return zifferErgaenzen(2, rng);
}

// teilbarkeit-summenregel ---------------------------------------------------

const SUM_RULE = "Summenregel: Sind alle Summanden durch eine Zahl teilbar, dann ist auch die Summe durch diese Zahl teilbar.";

function summenregel(level: Level, rng: Rng): Draft {
  const sumKit = (next: string): Kit => ({ tag: "Summenregel", why: "Bei einer Summe entscheidet die Teilbarkeit der Summanden: Sind alle durch d teilbar, dann auch die Summe.", rule: "Sind alle Summanden durch d teilbar, dann ist auch die Summe durch d teilbar.", next });
  if (level === 1) {
    const d = randInt(rng, 3, 9);
    const k = randInt(rng, 1, d <= 5 ? 4 : 2);
    const j = randInt(rng, 1, 9);
    const F = 10 * d * k;
    const R = d * j;
    const n = F + R;
    return {
      intro: [text(SUM_RULE)],
      steps: [
        kit(step(
          `Zeige, dass ${n} durch ${d} teilbar ist. Ergänze die Zerlegung.`,
          [text(`${n} = ${F} + `, num(R, { mistakes: [cd(n + F, "Hier wird die Differenz gesucht: " + n + " − " + F + ".", "Der fehlende Summand ist das, was zum ersten Summanden noch fehlt, damit die Summe herauskommt. Das ist ein Unterschied, keine Summe.", "Ziehe den ersten Summanden von der Zahl ab.", { tag: "addiert statt subtrahiert", rule: "Fehlt bei a + ? = b der zweite Summand, rechnest du b − a.", row: 0 })] }))],
          `Was fehlt von ${F} bis ${n}?`,
          `${n} = ${F} + ${R}`,
        ), sumKit(`Rechne ${n} − ${F}.`), [L("Differenz bilden", `Ziehe ${F} von ${n} ab: So viel fehlt noch.`, [`${n} − ${F} = ${R}`]), L("Zerlegung aufschreiben", `Beide Summanden sind Vielfache von ${d}.`, [`${n} = ${F} + ${R}`])]),
        kit(step(
          `Teile beide Summanden durch ${d}.`,
          [text(`${F} : ${d} = `, num(F / d), `     ${R} : ${d} = `, num(j)), text(`Also ist ${n} durch ${d} teilbar: ${n} : ${d} = `, num(n / d, { mistakes: [cd(F / d, `Addiere auch ${R} : ${d}.`, "Nach der Summenregel gilt: (Summand + Summand) : Teiler = Quotient + Quotient. In deiner Rechnung fehlt der zweite Teil.", `Addiere die beiden Quotienten aus der ersten Zeile.`, { tag: "zweiter Summand vergessen", rule: "(a + b) : d = a : d + b : d", row: 1 })] }))],
          `Beide Summanden sind durch ${d} teilbar. Addiere die beiden Quotienten.`,
          `${F} : ${d} = ${F / d}, ${R} : ${d} = ${j} → ${n} : ${d} = ${F / d} + ${j} = ${n / d}`,
        ), sumKit("Addiere die beiden Quotienten aus der ersten Zeile."), [L("Summanden teilen", `Teile ${F} und ${R} jeweils durch ${d}.`, [`${F} : ${d} = ${F / d}`, `${R} : ${d} = ${j}`]), L("Quotienten addieren", `Nach der Summenregel ist ${n} : ${d} die Summe der beiden Quotienten.`, [`${F / d} + ${j} = ${n / d}`])]),
      ],
    };
  }
  if (level === 2) {
    const d = pick(rng, [6, 7, 8, 9, 11, 12, 13]);
    const k = randInt(rng, 1, Math.floor(900 / (10 * d)));
    const F = 10 * d * k;
    const divisible = rng() < 0.5;
    let R = divisible ? d * randInt(rng, 2, 9) : randInt(rng, 11, 10 * d - 1);
    if (!divisible && R % d === 0) R += 1;
    const n = F + R;
    const opts = [`durch ${d} teilbar`, `nicht durch ${d} teilbar`];
    const rest = divisionText(R, d);
    return {
      intro: [text(SUM_RULE)],
      steps: [kit(step2(
        `Prüfe mit der Summenregel, ob ${n} durch ${d} teilbar ist.`,
        [
          text(`${n} = ${F} + `, num(R, { mistakes: [cd(n + F, `Der zweite Summand ist ${n} − ${F}.`, "Der fehlende Summand ist das, was zum ersten Summanden noch fehlt, damit die Summe herauskommt. Das ist ein Unterschied, keine Summe.", "Ziehe den ersten Summanden von der Zahl ab.", { tag: "addiert statt subtrahiert", row: 0 })] })),
          text(`${F} ist durch ${d} teilbar, denn ${F} = ${F / d} · ${d}.`),
          text(`${R} ist `, selWith(opts, divisible ? 0 : 1, () => ({ message: `Rechne ${R} : ${d}. Bleibt ein Rest?`, why: divisible ? `${R} = ${R / d} · ${d}: Es bleibt kein Rest.` : `${rest}: Es bleibt ein Rest.`, tag: "Rest nicht geprüft", next: `Teile ${R} durch ${d} und schau auf den Rest.`, row: 1, short: divisible ? `${R} = ${R / d} · ${d}.` : `${rest}.` })), "."),
          text(`Also ist ${n} `, selWith(opts, divisible ? 0 : 1, () => ({ message: "Was sagt die Summenregel? Sind beide Summanden durch die Zahl teilbar?", why: divisible ? "Beide Summanden sind durch die Zahl teilbar, also ist nach der Summenregel auch die Summe teilbar." : "Ein Summand ist durch die Zahl teilbar, der andere nicht. Dann kann die Summe nicht durch die Zahl teilbar sein.", tag: "Regel falsch angewendet", next: "Prüfe, ob beide Summanden durch die Zahl teilbar sind. Erst dann darfst du auf die Summe schließen.", row: 2, short: divisible ? "Beide Summanden sind teilbar." : "Ein Summand ist nicht teilbar." })), "."),
        ],
        `Zerlege ${n} in ${F} und einen zweiten Summanden. Sind beide Summanden durch ${d} teilbar?`,
        divisible ? `${R} = ${R / d} · ${d}. Beide Summanden sind durch ${d} teilbar, also auch ${n}.` : `${R} : ${d} = ${Math.floor(R / d)} Rest ${R % d}. ${F} ist durch ${d} teilbar, ${R} nicht – also ist ${n} nicht durch ${d} teilbar.`,
        `Rechne ${fmt(n)} − ${fmt(F)} und teile das Ergebnis durch ${d}. Bleibt ein Rest?`,
      ), sumKit("Prüfe, ob beide Summanden durch die Zahl teilbar sind."), [
        L("Zerlegen", `Zerlege ${n} in zwei Summanden, von denen einer sicher durch ${d} teilbar ist.`, [`${n} = ${F} + ${R}`, `${F} = ${F / d} · ${d}`]),
        L("Zweiten Summanden prüfen", `Teile ${R} durch ${d} und achte auf den Rest.`, [rest]),
        L("Summenregel anwenden", divisible ? `Beide Summanden sind durch ${d} teilbar, also ist auch ${n} durch ${d} teilbar.` : `${F} ist durch ${d} teilbar, ${R} nicht. Dann ist ${n} nicht durch ${d} teilbar.`, []),
      ])],
    };
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    const d = pick(rng, [3, 4, 6, 7, 8, 9]);
    const q = randInt(rng, Math.ceil(1000 / d), Math.floor(9999 / d));
    const n = d * q;
    const F = 100 * d * Math.floor(q / 100);
    const R = n - F;
    if (F === 0 || R === 0 || R < d) continue;
    const both = (a: number, b: number) => a % d === 0 && b % d === 0;
    const candidates: [number, number][] = [
      [1000 * Math.floor(n / 1000), n % 1000],
      [n - (n % 10), n % 10],
      [n - (n % 100), n % 100],
      [F + 10, R - 10],
      [F - 50, R + 50],
    ];
    const wrong = [...new Set(candidates.filter(([a, b]) => a > 0 && b > 0 && !both(a, b)).map(([a, b]) => `${fmt(n)} = ${fmt(a)} + ${fmt(b)}`))];
    if (wrong.length < 3) continue;
    const correct = `${fmt(n)} = ${fmt(F)} + ${fmt(R)}`;
    const zerlegCard = (option: string): Omit<SelMistake, "option"> => {
      const [a, b] = (option.split("= ")[1] ?? "").split(" + ").map(digitsOf);
      const bad = a % d !== 0 ? a : b;
      return { message: `Sind beide Summanden durch ${d} teilbar? Rechne nach.`, why: `${fmt(bad)} : ${d} = ${fmt(Math.floor(bad / d))} Rest ${bad % d}. Die Zerlegung zeigt nur dann etwas, wenn beide Summanden durch ${d} teilbar sind.`, tag: "Summand nicht teilbar", next: `Teile beide Summanden der Zerlegung durch ${d} und achte auf Reste.`, row: 0, short: `${fmt(bad)} ist nicht durch ${d} teilbar.` };
    };
    return {
      intro: [text(SUM_RULE)],
      steps: [
        kit(step(
          `Welche Zerlegung zeigt, dass ${fmt(n)} durch ${d} teilbar ist?`,
          [cardsFor(choice(rng, correct, sample(rng, wrong, 3)), zerlegCard)],
          `Beide Summanden müssen durch ${d} teilbar sein.`,
          `${fmt(F)} = ${F / d} · ${d} und ${R} = ${R / d} · ${d}. Bei den anderen Zerlegungen ist ein Summand nicht durch ${d} teilbar.`,
        ), sumKit(`Teile beide Summanden durch ${d} und achte auf Reste.`), [
          L("Bedingung", `Die Zerlegung hilft nur, wenn beide Summanden durch ${d} teilbar sind.`, []),
          L("Summanden prüfen", `Teile die Summanden der Zerlegungen durch ${d}.`, [`${fmt(F)} : ${d} = ${F / d}`, `${fmt(R)} : ${d} = ${R / d}`]),
        ]),
        kit(step(
          `Berechne ${fmt(n)} : ${d} mit dieser Zerlegung.`,
          [text(`${fmt(n)} : ${d} = `, num(F / d), " + ", num(R / d), " = ", num(q, { mistakes: [cd(F / d, `Addiere auch ${R} : ${d}.`, "Nach der Summenregel gilt: (Summand + Summand) : Teiler = Quotient + Quotient. In deiner Rechnung fehlt der zweite Teil.", "Addiere die beiden Quotienten aus der Zeile davor.", { tag: "zweiter Summand vergessen", rule: "(a + b) : d = a : d + b : d", row: 1 })] }))],
          `Teile bei der Zerlegung von ${fmt(n)} beide Summanden durch ${d}.`,
          `${fmt(F)} : ${d} = ${F / d}, ${R} : ${d} = ${R / d} → ${fmt(n)} : ${d} = ${q}`,
        ), sumKit("Addiere die beiden Quotienten aus der Zeile davor."), [
          L("Summanden teilen", `Teile beide Summanden der Zerlegung durch ${d}.`, [`${fmt(F)} : ${d} = ${F / d}`, `${fmt(R)} : ${d} = ${R / d}`]),
          L("Quotienten addieren", "Addiere die beiden Quotienten.", [`${F / d} + ${R / d} = ${q}`]),
        ]),
      ],
    };
  }
  return summenregel(2, rng);
}

// teilbarkeit-regeln-pruefen ------------------------------------------------

interface Rule { text: string; premise: (n: number) => boolean; conclusion: (n: number) => boolean }
const ends = (...ds: number[]) => (n: number) => ds.includes(n % 10);
const by = (d: number) => (n: number) => n % d === 0;
const qsBy = (d: number) => (n: number) => digitSum(n) % d === 0;

const FALSE_RULES: Rule[] = [
  { text: "Jede Zahl, die auf 4 endet, ist durch 4 teilbar.", premise: ends(4), conclusion: by(4) },
  { text: "Jede Zahl, die auf 6 endet, ist durch 6 teilbar.", premise: ends(6), conclusion: by(6) },
  { text: "Jede Zahl, die auf 3 endet, ist durch 3 teilbar.", premise: ends(3), conclusion: by(3) },
  { text: "Jede Zahl, die auf 8 endet, ist durch 8 teilbar.", premise: ends(8), conclusion: by(8) },
  { text: "Jede Zahl, die auf 0, 4 oder 8 endet, ist durch 4 teilbar.", premise: ends(0, 4, 8), conclusion: by(4) },
  { text: "Jede Zahl, die durch 4 teilbar ist, endet auf 0, 4 oder 8.", premise: by(4), conclusion: ends(0, 4, 8) },
  { text: "Jede Zahl, die durch 3 teilbar ist, endet auf 3, 6 oder 9.", premise: by(3), conclusion: ends(3, 6, 9) },
  { text: "Jede Zahl, deren Quersumme durch 5 teilbar ist, ist durch 5 teilbar.", premise: qsBy(5), conclusion: by(5) },
  { text: "Jede Zahl, deren Quersumme durch 4 teilbar ist, ist durch 4 teilbar.", premise: qsBy(4), conclusion: by(4) },
  { text: "Jede Zahl, deren Quersumme durch 3 teilbar ist, ist durch 9 teilbar.", premise: qsBy(3), conclusion: by(9) },
  { text: "Jede Zahl, deren Quersumme gerade ist, ist durch 2 teilbar.", premise: qsBy(2), conclusion: by(2) },
  { text: "Jede Zahl, die durch 3 teilbar ist, ist auch durch 6 teilbar.", premise: by(3), conclusion: by(6) },
  { text: "Jede gerade Zahl ist durch 4 teilbar.", premise: by(2), conclusion: by(4) },
];

const TRUE_RULES: Rule[] = [
  { text: "Jede Zahl, die auf 0 endet, ist durch 2 und durch 5 teilbar.", premise: ends(0), conclusion: (n) => n % 10 === 0 },
  { text: "Jede Zahl, die auf 5 endet, ist durch 5 teilbar.", premise: ends(5), conclusion: by(5) },
  { text: "Jede Zahl, deren Quersumme durch 3 teilbar ist, ist durch 3 teilbar.", premise: qsBy(3), conclusion: by(3) },
  { text: "Jede Zahl, die auf 2 endet, ist durch 2 teilbar.", premise: ends(2), conclusion: by(2) },
  { text: "Jede Zahl, die durch 10 teilbar ist, ist auch durch 5 teilbar.", premise: by(10), conclusion: by(5) },
  { text: "Jede Zahl, die durch 6 teilbar ist, ist auch durch 3 teilbar.", premise: by(6), conclusion: by(3) },
  { text: "Jede Zahl, die auf 00 endet, ist durch 4 teilbar.", premise: (n) => n % 100 === 0, conclusion: by(4) },
  { text: "Jede Zahl, deren Quersumme durch 9 teilbar ist, ist durch 9 teilbar.", premise: qsBy(9), conclusion: by(9) },
  { text: "Jede Zahl, die durch 9 teilbar ist, ist auch durch 3 teilbar.", premise: by(9), conclusion: by(3) },
];

const counterexamples = (rule: Rule, from: number, to: number) => range(from, to).filter((n) => rule.premise(n) && !rule.conclusion(n));

function ruleExplanation(rule: Rule, valid: boolean, witness?: number): string {
  const label = `Die Regel „${rule.text}“`;
  if (valid) {
    const reason = /auf 0 endet/.test(rule.text) ? "Eine Zahl mit Endziffer 0 ist ein Vielfaches von 10 und damit durch 2 und 5 teilbar."
      : /auf 5 endet/.test(rule.text) ? "Zahlen mit Endziffer 5 lassen sich ohne Rest durch 5 teilen."
      : /Quersumme durch 3 teilbar/.test(rule.text) ? "Nach der Quersummenregel ist jede Zahl mit einer durch 3 teilbaren Quersumme selbst durch 3 teilbar."
      : /auf 2 endet/.test(rule.text) ? "Eine Zahl mit Endziffer 2 ist gerade und deshalb durch 2 teilbar."
      : /durch 10 teilbar/.test(rule.text) ? "Jedes Vielfache von 10 endet auf 0 und ist deshalb auch durch 5 teilbar."
      : /durch 6 teilbar/.test(rule.text) ? "6 ist ein Vielfaches von 3; daher ist jedes Vielfache von 6 auch durch 3 teilbar."
      : /auf 00 endet/.test(rule.text) ? "Eine Zahl mit Endung 00 ist ein Vielfaches von 100, und 100 ist durch 4 teilbar."
      : /Quersumme durch 9 teilbar/.test(rule.text) ? "Nach der Quersummenregel ist jede Zahl mit einer durch 9 teilbaren Quersumme selbst durch 9 teilbar."
      : "9 ist durch 3 teilbar; daher ist jedes Vielfache von 9 auch durch 3 teilbar.";
    return `${label} stimmt: ${reason}`;
  }
  if (witness === undefined) return `${label} stimmt nicht; suche eine Zahl, die die Voraussetzung erfüllt, aber die Folgerung verletzt.`;
  const endPremise = /Zahl, die auf ([\d,\s]+(?: oder \d+)?) endet/.exec(rule.text);
  const qsPremise = /Quersumme (?:durch (\d+) teilbar|gerade)/.exec(rule.text);
  const divPremise = /Zahl, die durch (\d+) teilbar ist/.exec(rule.text);
  const qs = digitSum(witness);
  const premiseText = endPremise ? `${witness} endet auf ${witness % 10}`
    : qsPremise ? `die Quersumme von ${witness} ist ${qs}${qsPremise[1] ? ` und durch ${qsPremise[1]} teilbar` : " und gerade"}`
      : divPremise ? `${witness} : ${divPremise[1]} = ${witness / Number(divPremise[1])}, also ist ${witness} durch ${divPremise[1]} teilbar`
        : `${witness} ist gerade`;
  const conclusionDivisor = /ist (?:auch )?durch (\d+) teilbar\.$/.exec(rule.text)?.[1];
  if (conclusionDivisor) {
    const divisor = Number(conclusionDivisor);
    return `${label} stimmt nicht. Gegenbeispiel ${witness}: ${premiseText}, aber ${witness} : ${divisor} = ${Math.floor(witness / divisor)} Rest ${witness % divisor}, also ist ${witness} nicht durch ${divisor} teilbar.`;
  }
  const claimedDigits = /endet auf ([\d,\s]+(?: oder \d+)?)\.$/.exec(rule.text)?.[1];
  if (claimedDigits) {
    return `${label} stimmt nicht. Gegenbeispiel ${witness}: ${premiseText}, aber ${witness} endet auf ${witness % 10} und nicht auf ${claimedDigits}.`;
  }
  return `${label} stimmt nicht. Gegenbeispiel ${witness}: ${premiseText}, aber die Folgerung gilt nicht.`;
}

/** Erster Prüfschritt: die Bedingung der Regel an einer Zahl mit Ergebnis. */
function premiseCheck(rule: Rule, n: number): string {
  const qs = digitSum(n);
  const endPremise = /Zahl, die auf ([\d,\s]+(?: oder \d+)?) endet/.exec(rule.text);
  const qsPremise = /Quersumme (?:durch (\d+) teilbar|gerade)/.exec(rule.text);
  const divPremise = /Zahl, die durch (\d+) teilbar ist/.exec(rule.text);
  return endPremise ? `${n} endet auf ${n % 10}.`
    : qsPremise ? `Die Quersumme von ${n} ist ${qs}.`
      : divPremise ? `${n} : ${divPremise[1]} = ${n / Number(divPremise[1])}, also ist ${n} durch ${divPremise[1]} teilbar.`
        : `${n} ist gerade.`;
}

function regelnPruefen(level: Level, rng: Rng): Draft {
  const ruleKit = (next: string): Kit => ({ tag: "Regel geprüft", why: "Eine Regel gilt nur, wenn es kein Gegenbeispiel gibt: keine Zahl, die die Bedingung erfüllt, aber nicht die Folgerung.", rule: "Ein einziges Gegenbeispiel widerlegt eine Regel.", next, row: 0 });
  if (level === 1) {
    const falseCount = randInt(rng, 1, 3);
    const rules = shuffle(rng, [...sample(rng, FALSE_RULES, falseCount).map((r) => ({ r, ok: false })), ...sample(rng, TRUE_RULES, 4 - falseCount).map((r) => ({ r, ok: true }))]);
    const explained = rules.map(({ r, ok }) => ruleExplanation(r, ok, ok ? undefined : counterexamples(r, 10, 200)[0]));
    const probe = range(2, 200).find((n) => rules[0].r.premise(n)) ?? 12;
    return {
      steps: [kit(step2(
        "Stimmt die Regel?",
        [{ t: "table", rows: rules.map(({ r, ok }, index): Inline[][] => [[r.text], [selWith(TRUE_FALSE, ok ? 0 : 1, () => ({
          message: ok ? "Suche ein Gegenbeispiel und prüfe, ob du eines findest." : "Probiere die Regel mit einer Zahl aus, die die Bedingung erfüllt. Gilt dann die Folgerung?",
          why: explained[index],
          tag: ok ? "Regel zu streng geprüft" : "Gegenbeispiel übersehen", next: "Wähle Zahlen, die den ersten Teil der Regel erfüllen, und prüfe jeweils den zweiten Teil mit einer Division oder der Endziffer.", row: index, short: ok ? "Es gibt kein Gegenbeispiel." : "Es gibt ein Gegenbeispiel.",
        }))]]) }],
        `Prüfe Regel 1 an ${probe}, dann an einer zweiten Zahl. Stimmt bei ${probe} der zweite Teil?`,
        explained.join("; "),
        `${premiseCheck(rules[0].r, probe)} Prüfe dann, ob die Folgerung der Regel bei ${probe} gilt.`,
      ), ruleKit("Wähle Zahlen, die den ersten Teil der Regel erfüllen, und prüfe den zweiten Teil."), rules.map(({ ok }, i) => L(`Regel ${i + 1}`, explained[i], [ok ? "stimmt" : "stimmt nicht"])))],
    };
  }
  const rule = pick(rng, FALSE_RULES);
  const name = pick(rng, NAMES);
  if (level === 2) {
    const counter = pick(rng, counterexamples(rule, 10, 300));
    const support = sample(rng, range(10, 300).filter((n) => rule.premise(n) && rule.conclusion(n)), 2);
    const irrelevant = pick(rng, range(10, 300).filter((n) => !rule.premise(n) && !rule.conclusion(n)));
    const opts = [counter, ...support, irrelevant];
    const describe = (n: number) => (n === counter ? `${n} erfüllt die Bedingung, aber die Folgerung stimmt nicht – Gegenbeispiel.` : n === irrelevant ? `${n} erfüllt schon die Bedingung nicht – kein Gegenbeispiel.` : `${n} passt zur Regel: Bedingung und Folgerung stimmen.`);
    return {
      intro: [text(`${name} behauptet: „${rule.text}“`)],
      steps: [kit(step(
        `Mit welcher Zahl kannst du zeigen, dass ${name} nicht recht hat?`,
        [cardsFor(choice(rng, String(counter), opts.filter((n) => n !== counter).map(String)), (option) => {
          const n = Number(option);
          return n === irrelevant
            ? { message: `Erfüllt ${n} überhaupt den ersten Teil der Regel?`, why: `${n} erfüllt schon die Bedingung der Regel nicht. Über eine solche Zahl sagt die Regel nichts, sie kann sie also nicht widerlegen.`, tag: "Bedingung nicht erfüllt", next: "Prüfe zuerst, ob die Zahl die Bedingung erfüllt. Nur dann kommt sie als Gegenbeispiel infrage.", row: 1, short: `${n} erfüllt die Bedingung nicht.` }
            : { message: `Prüfe bei ${n} auch den zweiten Teil der Regel.`, why: `${n} erfüllt die Bedingung und auch die Folgerung. Die Zahl bestätigt die Regel, sie widerlegt sie nicht.`, tag: "Zahl bestätigt die Regel", next: "Ein Gegenbeispiel erfüllt die Bedingung, aber nicht die Folgerung. Prüfe beide Teile.", row: 1, short: `${n} bestätigt die Regel.` };
        })],
        `Prüfe die Zahl ${irrelevant}: Erfüllt sie den ersten Teil der Regel überhaupt?`,
        opts.map(describe).join("; "),
      ), { ...ruleKit("Prüfe bei jeder Zahl beide Teile der Regel."), why: "Ein Gegenbeispiel muss die Bedingung erfüllen, aber die Folgerung verletzen.", row: 1 }, [
        L("Regel lesen", `Die Regel hat eine Bedingung und eine Folgerung: „${rule.text}“`, []),
        L("Zahlen prüfen", "Prüfe bei jeder Zahl zuerst die Bedingung, dann die Folgerung.", opts.map(describe)),
      ])],
    };
  }
  const from = pick(rng, [20, 50, 100, 200]);
  const list = counterexamples(rule, from + 1, from + 400);
  const answer = list[0];
  const supporters = range(from + 1, answer + 30).filter((n) => rule.premise(n) && rule.conclusion(n)).slice(0, 5);
  return {
    intro: [text(`${name} behauptet: „${rule.text}“`)],
    steps: [kit(step(
      `Gib das kleinste Gegenbeispiel an, das größer als ${from} ist.`,
      [text("Gegenbeispiel: ", num(answer, { mistakes: [
        ...list.slice(1, 5).map((n) => cd(n, "Das ist ein Gegenbeispiel – aber es gibt ein kleineres.", "Deine Zahl erfüllt die Bedingung und verletzt die Folgerung, ist also ein Gegenbeispiel. Gesucht ist aber das kleinste Gegenbeispiel über dem Startwert.", "Gehe die Zahlen ab dem Startwert der Reihe nach durch und prüfe die Bedingung.", { tag: "nicht das kleinste", row: 1 })),
        ...supporters.map((n) => cd(n, "Diese Zahl passt zur Regel – sie ist kein Gegenbeispiel.", `${n} erfüllt die Bedingung und auch die Folgerung. Ein Gegenbeispiel muss die Folgerung verletzen.`, "Prüfe bei jeder Zahl auch den zweiten Teil der Regel.", { tag: "Zahl bestätigt die Regel", row: 1 })),
      ] }))],
      `Prüfe die Zahlen nach ${from} der Reihe nach: Welche erfüllen den ersten Teil der Regel?`,
      ruleExplanation(rule, false, answer),
    ), { ...ruleKit("Prüfe der Reihe nach die Zahlen ab dem Startwert."), row: 1 }, [
      L("Kandidaten suchen", `Gehe die Zahlen ab ${from + 1} durch und prüfe, welche die Bedingung erfüllen.`, [`Bedingung erfüllt: ${listText(range(from + 1, answer).filter((n) => rule.premise(n)).slice(0, 8))}${range(from + 1, answer).filter((n) => rule.premise(n)).length > 8 ? ", …" : ""}`]),
      L("Kleinstes Gegenbeispiel", ruleExplanation(rule, false, answer), []),
    ])],
  };
}

// teilbarkeit-4-und-9 -------------------------------------------------------

const RULE4 = "Alle Vielfachen von 100 sind durch 4 teilbar. Deshalb reicht es, die Zahl aus den letzten beiden Ziffern zu prüfen.";

function vierUndNeun(level: Level, rng: Rng): Draft {
  const fourKit: Kit = { tag: "Regel für 4", why: "Für die Teilbarkeit durch 4 zählt nur die Zahl aus den letzten beiden Ziffern. Alles davor besteht aus Vielfachen von 100.", rule: "Eine Zahl ist durch 4 teilbar, wenn die Zahl aus ihren letzten beiden Ziffern durch 4 teilbar ist.", next: "Lies die letzten beiden Ziffern ab und prüfe sie mit der Viererreihe.", row: 0, missing: "Es fehlt noch mindestens eine Zahl. Prüfe bei jeder Zahl die letzten beiden Ziffern." };
  if (level === 1) {
    const yesAt = randInt(rng, 0, 2);
    const noAt = (yesAt + randInt(rng, 1, 2)) % 3;
    const numbers = range(0, 2).map((i) => {
      let tail = randInt(rng, 10, 99);
      if (i === yesAt) tail = 4 * randInt(rng, 3, 24);
      if (i === noAt && tail % 4 === 0) tail += pick(rng, [1, 2, 3]);
      return randInt(rng, 10, 9999) * 100 + tail;
    });
    return {
      intro: [text(RULE4)],
      steps: [
        kit(step2(
          "Welche zweistellige Zahl musst du prüfen?",
          [{
            t: "table",
            head: [["Zahl"], ["letzte zwei Ziffern"]],
            rows: numbers.map((n, index): Inline[][] => [[fmt(n)], [num(n % 100, { mistakes: [
              cd(n % 10, "Nimm die letzten beiden Ziffern, nicht nur die letzte.", "Für die Teilbarkeit durch 4 genügt die Endziffer nicht. Die Zahl aus den letzten beiden Ziffern (Zehner und Einer) entscheidet.", "Lies die beiden letzten Ziffern von rechts ab: erst die Einer, dann die Zehner.", { tag: "nur die Einerziffer", rule: fourKit.rule, row: index }),
              cd(Number(String(n).slice(0, 2)), "Nimm die letzten beiden Ziffern, nicht die ersten.", "Die Regel für die Teilbarkeit durch vier schaut auf das Ende der Zahl, denn alles davor besteht aus Vielfachen von Hundert.", "Lies die beiden Ziffern ganz rechts ab.", { tag: "Anfang statt Ende", rule: fourKit.rule, row: index }),
            ] })]]),
          }],
          `Lies bei ${fmt(numbers[0])} die Zehner- und die Einerziffer ab.`,
          numbers.map((n) => `${fmt(n)} → ${n % 100}`).join("; "),
          `Lies zuerst bei ${fmt(numbers[0])} die Einerziffer ab: ${numbers[0] % 10}. Nimm dann die Zehnerziffer dazu.`,
        ), { ...fourKit, why: "Die Regel für 4 nutzt die Zahl aus den beiden Ziffern ganz rechts." }, numbers.map((n) => L(fmt(n), "Lies die beiden Ziffern ganz rechts ab (Zehner und Einer).", [`Letzte zwei Ziffern: ${n % 100}`]))),
        kit(step2(
          "Ist die Zahl durch 4 teilbar?",
          [{ t: "table", head: [["Zahl"], ["durch 4 teilbar?"]], rows: numbers.map((n, index): Inline[][] => [[fmt(n)], [selWith(YES_NO, n % 4 === 0 ? 0 : 1, () => ({ message: `Steht ${n % 100} in der Viererreihe (4, 8, 12, 16, …)?`, why: `Entscheidend ist nur die Zahl aus den letzten beiden Ziffern, hier ${n % 100}. Ob sie durch 4 teilbar ist, zeigt ${divisionText(n % 100, 4)}.`, tag: "letzte Ziffern nicht geprüft", next: `Teile ${n % 100} durch 4 und schau auf den Rest.`, row: index, short: `${divisionText(n % 100, 4)}.` }))]]) }],
          `Nimm bei ${fmt(numbers[0])} die letzten beiden Ziffern. Stehen sie in der Viererreihe?`,
          numbers.map((n) => `${n % 100} ${n % 4 === 0 ? "ist" : "ist nicht"} durch 4 teilbar`).join("; "),
          `Nimm zuerst bei ${fmt(numbers[0])} die letzten beiden Ziffern: ${numbers[0] % 100}. Teile diese Zahl durch 4.`,
        ), fourKit, numbers.map((n) => L(`${fmt(n)}`, `Prüfe ${n % 100}: ${n % 4 === 0 ? "kein Rest" : "es bleibt ein Rest"}, also ist die Zahl ${n % 4 === 0 ? "" : "nicht "}durch 4 teilbar.`, [divisionText(n % 100, 4)]))),
      ],
    };
  }
  if (level === 2) {
    const yesCount = randInt(rng, 2, 4);
    const numbers: number[] = [];
    while (numbers.length < 7) {
      const i = numbers.length;
      const head = randInt(rng, 10, 9999);
      let tail: number;
      if (i < yesCount) tail = 4 * randInt(rng, 3, 24);
      else tail = pick(rng, [14, 34, 54, 74, 94, 18, 38, 58, 78, 98, 10, 30, 50, 70, 90, 22, 26, 42, 46, 62, 66, 82, 86]);
      const n = head * 100 + tail;
      if (!numbers.includes(n)) numbers.push(n);
    }
    return {
      intro: [text(RULE4)],
      steps: [kit(step2(
        "Wähle alle Zahlen aus, die durch 4 teilbar sind.",
        [cardsFor(numberChoice(rng, numbers.filter((n) => n % 4 === 0), numbers.filter((n) => n % 4 !== 0)), (option) => {
          const n = numberOf(option, numbers);
          return { message: `Lies die letzten beiden Ziffern von ${option} ab: Steht ${n % 100} in der Viererreihe?`, why: `${divisionText(n % 100, 4)}. Die Zahl aus den letzten beiden Ziffern ist nicht durch 4 teilbar, also auch ${option} nicht. Die Endziffer ${n % 10} allein entscheidet nicht.`, tag: "letzte zwei Ziffern nicht geprüft", next: `Teile ${n % 100} durch 4 und schau auf den Rest.`, row: 0, short: `${divisionText(n % 100, 4)}.` };
        })],
        `Lies bei ${fmt(numbers.find((n) => n % 4 !== 0) ?? numbers[0])} die letzten beiden Ziffern ab. Teile sie durch 4 und prüfe dann die anderen Zahlen genauso.`,
        numbers.map((n) => `${n % 100} ${n % 4 === 0 ? "✓" : "✗"}`).join("; "),
        `Nimm zuerst ${fmt(numbers.find((n) => n % 4 !== 0) ?? numbers[0])}, die letzten beiden Ziffern sind ${(numbers.find((n) => n % 4 !== 0) ?? numbers[0]) % 100}. Teile diese Zahl durch 4.`,
      ), fourKit, [
        L("Letzte zwei Ziffern", "Lies bei jeder Zahl die beiden Ziffern ganz rechts ab und teile sie durch 4.", numbers.map((n) => `${fmt(n)}: ${divisionText(n % 100, 4)}`)),
        L("Auswählen", "Nur wenn kein Rest bleibt, ist die ganze Zahl durch 4 teilbar.", [`Durch 4 teilbar: ${listText(numbers.filter((n) => n % 4 === 0))}`]),
      ])],
    };
  }
  const yesCount = randInt(rng, 2, 3);
  const numbers = range(1, 6).map((i) => {
    let n = randInt(rng, 1_000_000, 9_999_999);
    if (i <= yesCount) n -= n % 9;
    else if (i <= yesCount + 2) n -= (n % 9) - 3 * randInt(rng, 1, 2); // Quersumme durch 3, aber nicht durch 9
    else if (n % 9 === 0) n += 1;
    return n;
  });
  const yes = numbers.filter((n) => n % 9 === 0);
  const focus = pick(rng, numbers);
  const s = digitSum(focus);
  const ok = focus % 9 === 0;
  const neg = ok ? "" : "nicht ";
  const last = focus % 10;
  const parity = (v: number) => (v % 2 === 0 ? "gerade" : "ungerade");
  const nineKit: Kit = { tag: "Regel für 9", why: "Für die Teilbarkeit durch 9 zählt die Quersumme: Sie muss selbst durch 9 teilbar sein. Durch 3 teilbar reicht nicht.", rule: "Eine Zahl ist durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.", next: "Addiere alle Ziffern und prüfe, ob die Quersumme in der Neunerreihe steht.", row: 0, missing: "Es fehlt noch mindestens eine Zahl. Bilde bei jeder Zahl die Quersumme." };
  const correct = `Die Quersumme ${s} ist ${neg}durch 9 teilbar, deshalb ist die Zahl ${neg}durch 9 teilbar.`;
  const distractors: { text: string; why: string; tag: string }[] = [
    { text: `Die Endziffer ${last} ist ${last === 9 ? "" : "nicht "}9, deshalb ist die Zahl ${last === 9 ? "" : "nicht "}durch 9 teilbar.`, why: "Ob die Endziffer 9 ist, sagt nichts über die Teilbarkeit durch 9. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    ...(!ok && s % 3 === 0 ? [{ text: `Die Quersumme ${s} ist durch 3 teilbar, deshalb ist die Zahl durch 9 teilbar.`, why: "Durch 3 teilbar reicht für die 9 nicht. Die Quersumme muss selbst durch 9 teilbar sein.", tag: "3 statt 9" }] : []),
    { text: `Die Quersumme ${s} ist ${parity(s)}, deshalb ist die Zahl ${s % 2 === 0 ? "" : "nicht "}durch 9 teilbar.`, why: "Ob die Quersumme gerade oder ungerade ist, sagt nichts über die Teilbarkeit durch 9. Entscheidend ist, ob sie selbst durch 9 teilbar ist.", tag: "Quersumme gerade/ungerade" },
    { text: `Die Endziffer ${last} ist ${last === 9 ? "" : "nicht "}9 und die Zahl ist ${parity(focus)}, deshalb ist die Zahl ${last === 9 ? "" : "nicht "}durch 9 teilbar.`, why: "Weder die Endziffer noch das Gerade-Sein entscheidet über die Teilbarkeit durch 9. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    { text: `Die Zahl ist ${parity(focus)} und endet auf der Ziffer ${last}, deshalb ist die Zahl ${neg}durch 9 teilbar.`, why: "Weder das Gerade-Sein noch die Endziffer entscheidet über die Teilbarkeit durch 9. Es zählt die Quersumme aller Ziffern.", tag: "Endziffer statt Quersumme" },
    { text: `Die Zahl ist ${parity(focus)}, deshalb ist sie ${focus % 2 === 0 ? "" : "nicht "}durch 9 teilbar.`, why: "Ob eine Zahl gerade ist, sagt nichts über die Teilbarkeit durch 9. Es zählt die Quersumme.", tag: "gerade statt Quersumme" },
  ];
  const flipped = { text: `Die Quersumme ${s} ist ${ok ? "nicht " : ""}durch 9 teilbar, deshalb ist die Zahl ${ok ? "nicht " : ""}durch 9 teilbar.`, why: `Die Regel wird richtig benutzt, aber die Quersumme ${s} ist ${ok ? "" : "nicht "}durch 9 teilbar (${divisionText(s, 9)}).`, tag: "Quersumme falsch gedeutet" };
  return {
    intro: [text("Eine Zahl ist durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.")],
    steps: [
      kit(step2(
        "Wähle alle Zahlen aus, die durch 9 teilbar sind.",
        [cardsFor(numberChoice(rng, yes, numbers.filter((n) => n % 9 !== 0)), (option) => {
          const x = numberOf(option, numbers);
          const qs = digitSum(x);
          return { message: `Bilde die Quersumme von ${option}: Steht sie in der Neunerreihe?`, why: qs % 3 === 0 ? `Die Quersumme ${qs} ist durch 3 teilbar, aber nicht durch 9. Für die 9 reicht das nicht.` : `Die Quersumme ${qs} ist nicht durch 9 teilbar, also auch ${option} nicht.`, tag: qs % 3 === 0 ? "3 statt 9" : "Quersumme falsch gedeutet", next: `Addiere alle Ziffern von ${option} und vergleiche die Summe mit der Neunerreihe.`, row: 0, short: `Quersumme ${qs}: nicht durch 9 teilbar.` };
        })],
        `Berechne die Quersumme von ${fmt(numbers[0])}. Durch 3 teilbar reicht nicht.`,
        numbers.map((n) => `${fmt(n)}: Quersumme ${digitSum(n)}`).join("; "),
        `Addiere zuerst die ersten drei Ziffern: ${qsStart(numbers[0])}. Zähle dann die restlichen Ziffern dazu.`,
      ), nineKit, [
        L("Quersummen bilden", "Addiere bei jeder Zahl alle Ziffern.", numbers.map((n) => `${fmt(n)}: ${qsLine(n)}`)),
        L("Auswählen", "Die Zahl ist nur dann durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.", [`Durch 9 teilbar: ${listText(yes)}`]),
      ]),
      kit(step2(
        `Warum ist ${fmt(focus)} ${ok ? "" : "nicht "}durch 9 teilbar?`,
        [cardsFor(choice(rng, correct, lengthMixed(rng, correct, [flipped, ...distractors].map((d) => d.text))), (option) => {
          const d = [flipped, ...distractors].find((item) => item.text === option);
          return { message: d === flipped ? "Rechne die Quersumme nach: Ist sie wirklich so durch 9 teilbar oder nicht?" : "Welche Regel gilt für die Teilbarkeit durch 9? Schau auf die Quersumme.", why: d?.why ?? "Für die Teilbarkeit durch 9 zählt die Quersumme.", tag: d?.tag ?? "falsche Regel", next: `Bilde die Quersumme von ${fmt(focus)} und prüfe, ob sie durch 9 teilbar ist.`, row: 1, short: d?.why };
        })],
        `Welche Regel gilt für die Teilbarkeit von ${fmt(focus)} durch 9?`,
        `${String(focus).split("").join(" + ")} = ${s}. ${correct}`,
        `Addiere zuerst die ersten drei Ziffern: ${qsStart(focus)}. Zähle dann die restlichen Ziffern dazu.`,
      ), { ...nineKit, why: "Die Begründung muss die Quersummenregel für 9 benutzen: Nur wenn die Quersumme durch 9 teilbar ist, ist es auch die Zahl.", row: 1 }, [
        L("Quersumme bilden", `Addiere alle Ziffern von ${fmt(focus)}.`, [`${String(focus).split("").join(" + ")} = ${s}`]),
        L("Regel anwenden", "Die Zahl ist genau dann durch 9 teilbar, wenn die Quersumme durch 9 teilbar ist.", [correct]),
      ]),
    ],
  };
}

// ===========================================================================
// 6.3 Zahlenfolgen
// ===========================================================================

/** Lückenreihe für die nächsten Folgenglieder mit Fehlerhinweisen je Lücke. */
function sequenceGaps(values: readonly number[], extra: (value: number, index: number) => Mistake[] = () => []): Inline[] {
  const parts: Inline[] = [];
  values.forEach((value, i) => {
    if (i > 0) parts.push(", ");
    parts.push(num(value, { mistakes: extra(value, i) }));
  });
  return parts;
}

const ADD_CONTEXTS: { ctx: string; min: number; max: number; dMin: number; dMax: number; intro: (s: number, d: number) => string; unit: string; ask: string }[] = [
  { ctx: "sparschwein", min: 5, max: 30, dMin: 2, dMax: 5, intro: (s, d) => `Im Sparschwein sind ${s} €. Jede Woche kommen ${d} € dazu.`, unit: "€", ask: "Wie viel Geld ist nach 1, 2, 3, 4 und 5 Wochen im Sparschwein?" },
  { ctx: "sonnenblume", min: 10, max: 30, dMin: 5, dMax: 12, intro: (s, d) => `Eine Sonnenblume ist ${s} cm hoch. Jede Woche wächst sie ${d} cm.`, unit: "cm", ask: "Wie hoch ist sie nach 1, 2, 3, 4 und 5 Wochen?" },
  { ctx: "lesen", min: 10, max: 40, dMin: 8, dMax: 20, intro: (s, d) => `Tim hat schon ${s} Seiten gelesen. Jeden Tag liest er ${d} Seiten.`, unit: "Seiten", ask: "Wie viele Seiten hat er nach 1, 2, 3, 4 und 5 Tagen gelesen?" },
  { ctx: "becher", min: 10, max: 14, dMin: 1, dMax: 3, intro: (s, d) => `Ein Becher ist ${s} cm hoch. Jeder weitere Becher im Stapel macht den Turm ${d} cm höher.`, unit: "cm", ask: "Wie hoch ist der Stapel mit 2, 3, 4, 5 und 6 Bechern?" },
  { ctx: "schwimmen", min: 4, max: 10, dMin: 2, dMax: 4, intro: (s, d) => `Mia schwimmt in der ersten Trainingswoche ${s} Bahnen. Jede Woche schwimmt sie ${d} Bahnen mehr.`, unit: "Bahnen", ask: "Wie viele Bahnen schwimmt sie in den Wochen 2 bis 6?" },
  { ctx: "bilder", min: 20, max: 60, dMin: 4, dMax: 8, intro: (s, d) => `Mila hat ${s} Fußballbilder. Jede Woche kauft sie ${d} neue dazu.`, unit: "Bilder", ask: "Wie viele Bilder hat sie nach 1, 2, 3, 4 und 5 Wochen?" },
  { ctx: "zaun", min: 6, max: 14, dMin: 3, dMax: 6, intro: (s, d) => `Der Schulgarten bekommt einen Zaun. Am Anfang stehen ${s} m, jeden Tag kommen ${d} m dazu.`, unit: "m", ask: "Wie lang ist der Zaun nach 1, 2, 3, 4 und 5 Tagen?" },
];

const MULT_CONTEXTS: { ctx: string; count: number; starts: number[]; factors: number[]; intro: (s: number, k: number) => string; unit: string; ask: string }[] = [
  { ctx: "seerosen", count: 5, starts: [1, 2, 3, 5], factors: [2], intro: (s) => `Auf einem Teich wachsen ${s} Seerosenblätter. Jede Woche verdoppelt sich ihre Anzahl.`, unit: "Blätter", ask: "Wie viele Blätter sind es nach 1, 2, 3, 4 und 5 Wochen?" },
  { ctx: "geruecht", count: 4, starts: [1, 2], factors: [3, 4], intro: (s, k) => `${s === 1 ? "Ein Kind erzählt" : "Zwei Kinder erzählen"} ein Geheimnis weiter. In jeder Pause erzählt jedes Kind, das es neu gehört hat, es ${k} anderen.`, unit: "Kinder", ask: "Wie viele Kinder erfahren es in der 1., 2., 3. und 4. Pause neu?" },
  { ctx: "bakterien", count: 5, starts: [2, 3, 5, 10], factors: [2], intro: (s) => `In einer Schale sind ${s} Bakterien. Alle 20 Minuten verdoppelt sich ihre Anzahl.`, unit: "Bakterien", ask: "Wie viele sind es nach 20, 40, 60, 80 und 100 Minuten?" },
  { ctx: "papier", count: 5, starts: [1], factors: [2], intro: () => "Ein Blatt Papier wird immer wieder in der Mitte gefaltet. Nach jedem Falten liegen doppelt so viele Lagen übereinander.", unit: "Lagen", ask: "Wie viele Lagen sind es nach 1, 2, 3, 4 und 5 Faltungen?" },
  { ctx: "video", count: 5, starts: [1, 2, 3, 5], factors: [2, 3], intro: (s, k) => `Ein Video wird geteilt: ${s === 1 ? "Ein Kind hat" : `${s} Kinder haben`} es gesehen. Nach jeder Stunde haben ${k === 2 ? "doppelt" : "dreimal"} so viele Kinder es gesehen wie eine Stunde zuvor.`, unit: "Kinder", ask: "Wie viele Kinder haben es nach 1, 2, 3, 4 und 5 Stunden gesehen?" },
  { ctx: "algen", count: 5, starts: [2, 3, 4], factors: [2], intro: (s) => `Im Schulaquarium wachsen ${s} Algenfäden. Jeden Tag verdoppelt sich ihre Anzahl.`, unit: "Algenfäden", ask: "Wie viele Algenfäden sind es nach 1, 2, 3, 4 und 5 Tagen?" },
];

function vorschriftAnwenden(level: Level, rng: Rng): Draft {
  const folgeRule = "Jedes Folgenglied entsteht aus dem Glied davor, indem du die Vorschrift genau einmal anwendest.";
  const folgeKit = (next: string): Kit => ({ tag: "Vorschrift angewendet", why: "Jedes Glied entsteht aus dem davor durch die Vorschrift.", rule: folgeRule, next });
  if (level === 1) {
    const ctx = rng() < 0.4 ? pick(rng, ADD_CONTEXTS) : null;
    const s = ctx ? randInt(rng, ctx.min, ctx.max) : randInt(rng, 0, 40);
    const d = ctx ? randInt(rng, ctx.dMin, ctx.dMax) : randInt(rng, 2, 15);
    const values = range(1, 5).map((i) => s + i * d);
    const gaps = sequenceGaps(values, (v, i) => [
      cd(v + d, "Du hast einen Schritt übersprungen.", "Von einer Zahl zur nächsten wird die Vorschrift genau einmal angewendet. Deine Zahl liegt einen Schritt zu weit vorn.", "Addiere die Zahl aus der Vorschrift nur einmal zur Zahl direkt davor.", { tag: "Schritt übersprungen", rule: folgeRule, row: i, short: `Nur einmal ${d} addieren.` }),
      cd(i === 0 ? s : v - d, `Addiere ${d} zur Zahl davor.`, "In dieser Lücke steht noch die Zahl aus dem Feld davor: Die Vorschrift wurde nicht angewendet.", "Rechne: Zahl davor plus die Zahl aus der Vorschrift.", { tag: "Vorschrift nicht angewendet", rule: folgeRule, row: i, short: `Zahl davor + ${d}.` }),
    ]);
    const worked = values.map((v, i) => L(`${i + 1}. neue Zahl`, `Addiere ${d} zur Zahl davor.`, [`${i === 0 ? s : values[i - 1]} + ${d} = ${v}`]));
    if (ctx) {
      return {
        context: "folge: " + ctx.ctx,
        intro: [text(ctx.intro(s, d))],
        steps: [kit(step(ctx.ask, [text(`${s} ${ctx.unit}, `, ...gaps.map((g): Inline => (typeof g === "string" ? ` ${ctx.unit}${g}` : g)), ` ${ctx.unit}`)], `Addiere jedes Mal ${d}.`, `${s} + ${d} = ${values[0]}, ${values[0]} + ${d} = ${values[1]}, …`), folgeKit("Addiere die Zahl aus der Vorschrift zur Zahl direkt davor."), worked)],
      };
    }
    return {
      intro: [text(`Startwert: ${s}    Vorschrift: + ${d}`)],
      steps: [kit(step("Bilde die nächsten fünf Zahlen der Folge.", [text(`${s}, `, ...gaps, ", …")], `Addiere in jedem Schritt ${d}.`, `${s} → ${values.join(" → ")}`), folgeKit("Addiere die Zahl aus der Vorschrift zur Zahl direkt davor."), worked)],
    };
  }
  if (level === 2) {
    const ctx = rng() < 0.4 ? pick(rng, MULT_CONTEXTS) : null;
    const k = ctx ? pick(rng, ctx.factors) : pick(rng, [2, 2, 3, 3, 4, 5, 10]);
    const s = ctx ? pick(rng, ctx.starts) : pick(rng, k === 2 ? range(1, 12) : k === 3 ? range(1, 8) : range(1, 4));
    // Die Fragen der Sachaufgaben nennen ihre Zeitpunkte ausdrücklich (fünf bzw. beim Gerücht vier): count passt dazu
    const count = ctx ? ctx.count : k >= 4 ? 4 : pick(rng, [4, 5]);
    const values = range(1, count).map((i) => s * k ** i);
    const gaps = sequenceGaps(values, (v, i) => [
      cd((i === 0 ? s : values[i - 1]) + k, "Hier wird multipliziert, nicht addiert.", "Die Vorschrift heißt „mal“. Wenn du addierst, wächst die Folge viel zu langsam.", "Multipliziere die Zahl davor mit dem Faktor aus der Vorschrift.", { tag: "addiert statt multipliziert", rule: folgeRule, row: i, short: `Mal ${k}, nicht plus ${k}.` }),
      cd(v * k, "Du hast einen Schritt übersprungen.", "Von einer Zahl zur nächsten wird die Vorschrift genau einmal angewendet. Deine Zahl liegt einen Schritt zu weit vorn.", "Multipliziere nur einmal mit dem Faktor: die Zahl direkt davor.", { tag: "Schritt übersprungen", rule: folgeRule, row: i, short: `Nur einmal mal ${k}.` }),
    ]);
    const worked = values.map((v, i) => L(`${i + 1}. neue Zahl`, `Multipliziere die Zahl davor mit ${k}.`, [`${fmt(i === 0 ? s : values[i - 1])} · ${k} = ${fmt(v)}`]));
    if (ctx) {
      return {
        context: "folge: " + ctx.ctx,
        intro: [text(ctx.intro(s, k))],
        steps: [kit(step(ctx.ask, [text(...gaps, ` ${ctx.unit}`)], `Mit welcher Zahl wird ${s} jedes Mal multipliziert?`, `${s} · ${k} = ${values[0]}, ${values[0]} · ${k} = ${values[1]}, …`), folgeKit("Multipliziere die Zahl davor mit dem Faktor aus der Vorschrift."), worked)],
      };
    }
    return {
      intro: [text(`Startwert: ${s}    Vorschrift: · ${k}`)],
      steps: [kit(step(`Bilde die nächsten ${WORDS[count]} Zahlen der Folge.`, [text(`${s}, `, ...gaps, ", …")], `Multipliziere in jedem Schritt mit ${k}.`, `${s} → ${values.map(fmt).join(" → ")}`), folgeKit("Multipliziere die Zahl davor mit dem Faktor aus der Vorschrift."), worked)],
    };
  }
  const kind = randInt(rng, 0, 3);
  const s = randInt(rng, 1, 20);
  let values: number[] = [];
  let rule = "";
  let wrongConst = 0;
  if (kind === 0) {
    const a = randInt(rng, 1, 4);
    rule = `Addiere der Reihe nach ${a}, ${a + 1}, ${a + 2}, …`;
    let v = s;
    values = range(0, 5).map((i) => (v += a + i));
    wrongConst = a;
  } else if (kind === 1) {
    const a = pick(rng, [2, 3, 5, 10]);
    rule = `Addiere der Reihe nach ${a}, ${2 * a}, ${3 * a}, …`;
    let v = s;
    values = range(1, 6).map((i) => (v += a * i));
    wrongConst = a;
  } else if (kind === 2) {
    const [x, y] = sample(rng, range(2, 9), 2);
    rule = `Addiere abwechselnd ${x} und ${y}.`;
    let v = s;
    values = range(0, 5).map((i) => (v += i % 2 === 0 ? x : y));
    wrongConst = x;
  } else {
    const x = randInt(rng, 5, 12);
    const y = randInt(rng, 1, x - 2);
    rule = `Rechne abwechselnd + ${x} und − ${y}.`;
    let v = s;
    values = range(0, 5).map((i) => (v += i % 2 === 0 ? x : -y));
    wrongConst = x;
  }
  const gaps = sequenceGaps(values, (_v, i) => [cd((i === 0 ? s : values[i - 1]) + wrongConst, kind <= 1 ? "Die Summanden werden jedes Mal größer." : "Die Rechnung wechselt ab.", kind <= 1 ? "Der Summand bleibt nicht gleich: Er ändert sich von Schritt zu Schritt, so wie es die Vorschrift sagt." : "Die Vorschrift wechselt zwischen zwei Rechnungen. Du hast in dieser Lücke die falsche der beiden benutzt.", "Schreibe über jeden Pfeil, was gerechnet wird, und wende die richtige Rechnung für diesen Schritt an.", { tag: kind <= 1 ? "Summand nicht angepasst" : "Wechsel übersehen", rule: folgeRule, row: i, short: kind <= 1 ? "Der Summand wird größer." : "Hier gilt die andere Rechnung." })]);
  const terms = [s, ...values];
  const operations = terms.slice(1).map((value, index) => {
    const previous = terms[index];
    const difference = value - previous;
    const operation = difference < 0 ? `− ${fmt(-difference)}` : `+ ${fmt(difference)}`;
    return `${fmt(previous)} ${operation} = ${fmt(value)}`;
  });
  return {
    intro: [text(`Startwert: ${s}    Vorschrift: ${rule}`)],
    steps: [kit(step("Bilde die nächsten sechs Zahlen der Folge.", [text(`${s}, `, ...gaps, ", …")], `Schreibe über jeden Pfeil, was du rechnest: ${rule}`, `${operations.join("; ")}; Folge: ${terms.map(fmt).join(" → ")}`), folgeKit("Schreibe über jeden Pfeil, was gerechnet wird, und wende es auf die Zahl davor an."), operations.map((op, i) => L(`${i + 1}. Schritt`, kind <= 1 ? "Bestimme den Summanden dieses Schritts nach der Vorschrift." : "Wähle die Rechnung, die in diesem Schritt an der Reihe ist.", [op])))],
  };
}

// zahlenfolge-muster-erkennen -----------------------------------------------

interface Pattern { name: string; gen: (start: number, count: number) => number[] }

function patternFamily(rng: Rng): { correct: Pattern; others: Pattern[]; start: number } {
  const addSeq = (incs: (i: number) => number): ((s: number, c: number) => number[]) => (s, c) => {
    const out = [s];
    for (let i = 0; out.length < c; i++) out.push(out[out.length - 1] + incs(i));
    return out;
  };
  const mulSeq = (fs: (i: number) => number): ((s: number, c: number) => number[]) => (s, c) => {
    const out = [s];
    for (let i = 0; out.length < c; i++) out.push(out[out.length - 1] * fs(i));
    return out;
  };
  const altSeq = (f: (v: number, i: number) => number): ((s: number, c: number) => number[]) => (s, c) => {
    const out = [s];
    for (let i = 0; out.length < c; i++) out.push(f(out[out.length - 1], i));
    return out;
  };
  const a = randInt(rng, 1, 3);
  const [x, y] = sample(rng, range(2, 7), 2);
  const all: Pattern[] = [
    { name: `Addiere der Reihe nach ${a}, ${a + 1}, ${a + 2}, …`, gen: addSeq((i) => a + i) },
    { name: `Addiere der Reihe nach ${2 * a}, ${4 * a}, ${6 * a}, …`, gen: addSeq((i) => 2 * a * (i + 1)) },
    { name: `Addiere abwechselnd ${x} und ${y}.`, gen: addSeq((i) => (i % 2 === 0 ? x : y)) },
    { name: `Rechne abwechselnd · 2 und + ${a}.`, gen: altSeq((v, i) => (i % 2 === 0 ? v * 2 : v + a)) },
    { name: "Multipliziere der Reihe nach mit 2, 3, 4, …", gen: mulSeq((i) => i + 2) },
    { name: `Rechne abwechselnd + ${Math.max(x, y) + 2} und − ${Math.min(x, y)}.`, gen: altSeq((v, i) => (i % 2 === 0 ? v + Math.max(x, y) + 2 : v - Math.min(x, y))) },
  ];
  const decoys: Pattern[] = [
    { name: `Addiere immer ${a + 1}.`, gen: addSeq(() => a + 1) },
    { name: "Verdopple immer.", gen: mulSeq(() => 2) },
    { name: `Addiere immer ${x}.`, gen: addSeq(() => x) },
    { name: `Addiere der Reihe nach ${a + 1}, ${a + 2}, ${a + 3}, …`, gen: addSeq((i) => a + 1 + i) },
    { name: `Addiere abwechselnd ${y} und ${x}.`, gen: addSeq((i) => (i % 2 === 0 ? y : x)) },
  ];
  const correct = pick(rng, all);
  const start = correct.name.startsWith("Multipliziere") ? randInt(rng, 1, 3) : randInt(rng, 1, 15);
  const target = correct.gen(start, 5).join(",");
  const others = shuffle(rng, [...all, ...decoys].filter((p) => p.name !== correct.name && p.gen(start, 5).join(",") !== target));
  return { correct, others, start };
}

function musterErkennen(level: Level, rng: Rng): Draft {
  const patKit = (next: string): Kit => ({ tag: "Muster erkannt", why: "Die Vorschrift muss für jedes Paar aufeinanderfolgender Zahlen gelten.", rule: "Eine Vorschrift stimmt nur, wenn sie von jeder Zahl der Folge zur nächsten führt.", next });
  if (level < 3) {
    // Katalog: Stufe 1 übt +d-Folgen, Stufe 2 ·k-Folgen. Gemischt wird erst auf Stufe 3.
    const mult = level === 2;
    const down = mult && rng() < 0.3;
    const d = mult ? pick(rng, [2, 2, 3, 3, 4, 5, 10]) : randInt(rng, 2, 15);
    const count = mult && d >= 4 ? 4 : pick(rng, [4, 5]);
    const s = mult ? randInt(rng, 1, d === 2 ? 12 : d === 3 ? 7 : 3) : randInt(rng, 0, 30);
    const up = range(0, count + 1).map((i) => (mult ? s * d ** i : down ? s - i * d : s + i * d));
    const seq = mult && down ? [...up].reverse() : up;
    const shown = seq.slice(0, count);
    const next = seq.slice(count);
    const sign = mult ? (down ? ":" : "·") : down ? "−" : "+";
    const options = mult ? ["+", "−", "·", ":"] : ["+", "−", "·"];
    const opIndex = options.indexOf(sign);
    const diffs = shown.slice(1).map((v, i) => Math.abs(v - shown[i]));
    const opCard = (wrong: number): Omit<SelMistake, "option"> => {
      const chosen = options[wrong];
      const same = diffs.every((x) => x === diffs[0]);
      const growing = shown[1] > shown[0];
      let message: string;
      let why: string;
      if ((chosen === "+" || chosen === "−") && !same) {
        message = "Vergleiche die Abstände: Sind sie gleich groß?";
        why = "Die Abstände zwischen den Nachbarzahlen sind nicht gleich groß. Dann wird nicht immer dieselbe Zahl addiert oder subtrahiert.";
      } else if ((chosen === "·" || chosen === ":") && same) {
        message = "Vergleiche die Abstände: Sind sie gleich groß?";
        why = "Die Abstände zwischen den Nachbarzahlen sind gleich groß. Das passt zu Addieren oder Subtrahieren, nicht zu Multiplizieren oder Dividieren.";
      } else if (chosen === "+" || chosen === "·") {
        message = "Prüfe die Richtung: Werden die Zahlen größer oder kleiner?";
        why = growing ? `Die Zahlen werden größer. „${chosen}“ passt deshalb nicht zu dieser Folge.` : `Die Zahlen werden kleiner. „${chosen}“ würde sie größer machen.`;
      } else {
        message = "Werden die Zahlen größer oder kleiner?";
        why = growing ? `Die Zahlen werden größer. „${chosen}“ würde sie kleiner machen.` : `Die Zahlen werden kleiner. „${chosen}“ passt deshalb nicht zu dieser Folge.`;
      }
      return { message, why, tag: "Rechenart verwechselt", next: "Vergleiche die Nachbarzahlen: Wird es größer oder kleiner? Bleibt der Abstand oder der Faktor gleich?", row: 0, short: "Prüfe Richtung und Abstände." };
    };
    return {
      steps: [
        kit(step(
          "Wie lautet die Vorschrift?",
          [text(`${listText(shown)}, …`), text("Vorschrift: ", selWith(options, opIndex, opCard), " ", num(d, { mistakes: mult ? [cd(Math.abs(shown[1] - shown[0]), "Der Abstand bleibt nicht gleich. Mit welcher Zahl wird multipliziert oder dividiert?", "Die Abstände zwischen den Zahlen sind verschieden. Beim Multiplizieren und Dividieren zählt der Faktor, nicht der Abstand.", "Teile die größere von zwei Nachbarzahlen durch die kleinere: Das ergibt den Faktor.", { tag: "Abstand statt Faktor", rule: "Beim Multiplizieren und Dividieren bleibt der Faktor gleich, nicht der Abstand.", row: 1 })] : [cd(shown[1], "Das ist schon eine Zahl der Folge. Wie groß ist der Abstand?", "Du hast eine Zahl der Folge eingetragen. Gesucht ist der Abstand zwischen zwei Nachbarzahlen.", "Rechne den Unterschied zwischen zwei Zahlen, die in der Folge nebeneinanderstehen.", { tag: "Zahl statt Abstand", rule: "Beim Addieren und Subtrahieren bleibt der Abstand gleich.", row: 1 })] }))],
          mult ? (down ? `Vergleiche ${fmt(shown[0])} und ${fmt(shown[1])}: Mit welcher Zahl wurde ${fmt(shown[0])} verkleinert? Prüfe das an der nächsten Zahl.` : `Vergleiche ${fmt(shown[0])} und ${fmt(shown[1])}: Mit welcher Zahl wurde ${fmt(shown[0])} vervielfacht? Prüfe das an der nächsten Zahl.`) : `Wie groß ist der Abstand zwischen ${fmt(shown[0])} und ${fmt(shown[1])}? Ist er immer gleich?`,
          mult ? (down ? `${fmt(shown[0])} : ${fmt(shown[1])} = ${d} → Vorschrift: : ${d}` : `${fmt(shown[1])} : ${fmt(shown[0])} = ${d} → Vorschrift: · ${d}`) : `Der Abstand ist immer ${d} → Vorschrift: ${sign} ${d}`,
        ), patKit("Vergleiche Nachbarzahlen: Wird die Zahl größer oder kleiner? Bleibt der Abstand oder der Faktor gleich?"), [
          L("Nachbarzahlen vergleichen", "Vergleiche je zwei benachbarte Zahlen: Wird es mehr oder weniger, und um wie viel?", shown.slice(1).map((v, i) => (mult ? (down ? `${fmt(shown[i])} : ${fmt(v)} = ${d}` : `${fmt(v)} : ${fmt(shown[i])} = ${d}`) : `${fmt(shown[i])} ${down ? "−" : "+"} ${d} = ${fmt(v)}`))),
          L("Vorschrift benennen", mult ? "Der Faktor bleibt gleich." : "Der Abstand bleibt gleich.", [`Vorschrift: ${sign} ${d}`]),
        ]),
        kit(step(
          "Gib die nächsten beiden Zahlen an.",
          [text(`${listText(shown)}, `, ...sequenceGaps(next, (_v, i) => [cd(mult ? (i === 0 ? shown[count - 1] : next[0]) + d : (i === 0 ? shown[count - 1] : next[0]) + (down ? -2 * d : 2 * d), "Wende die Vorschrift nur einmal auf die Zahl davor an.", mult ? "Die Vorschrift verlangt Multiplizieren oder Dividieren. Du hast addiert." : `Die Vorschrift wird von einer Zahl zur nächsten genau einmal angewendet. Deine Zahl liegt einen Schritt zu weit.`, "Wende die Vorschrift aus dem ersten Schritt auf die Zahl direkt davor an.", { tag: mult ? "Rechenart verwechselt" : "Schritt übersprungen", rule: "Jedes Glied entsteht aus dem davor durch die Vorschrift.", row: i })]), ", …")],
          `Wende die Vorschrift auf ${fmt(shown[count - 1])} an. Was kommt danach?`,
          `${fmt(shown[count - 1])} ${sign} ${d} = ${fmt(next[0])}, ${fmt(next[0])} ${sign} ${d} = ${fmt(next[1])}`,
        ), patKit("Wende die Vorschrift aus dem ersten Schritt auf die Zahl direkt davor an."), next.map((v, i) => L(`${i + 1}. neue Zahl`, `Wende die Vorschrift „${sign} ${d}“ auf die Zahl davor an.`, [`${fmt(i === 0 ? shown[count - 1] : next[0])} ${sign} ${d} = ${fmt(v)}`]))),
      ],
    };
  }
  const { correct, others, start } = patternFamily(rng);
  const seq = correct.gen(start, 7);
  const shown = seq.slice(0, 5);
  const next = seq.slice(5);
  const picked = others.slice(0, 3);
  const patternCard = (option: string): Omit<SelMistake, "option"> => {
    const p = picked.find((item) => item.name === option);
    const g = p ? p.gen(start, 5) : [];
    const at = g.findIndex((v, i) => v !== shown[i]);
    return {
      message: "Prüfe die Vorschrift an allen Zahlen der Folge, nicht nur an den ersten beiden.",
      why: at >= 0 ? `Nach dieser Vorschrift wäre die ${at + 1}. Zahl ${fmt(g[at])}. In der Folge steht aber ${fmt(shown[at])}.` : "Die Vorschrift führt nicht an jeder Stelle zur richtigen Zahl.",
      tag: "Vorschrift nicht geprüft", next: "Wende die Vorschrift Zahl für Zahl an und vergleiche mit der Folge. Bei der ersten Abweichung passt sie nicht.", row: 1, short: at >= 0 ? `Die ${at + 1}. Zahl wäre ${fmt(g[at])}, nicht ${fmt(shown[at])}.` : undefined,
    };
  };
  return {
    steps: [
      kit(step(
        "Welche Vorschrift passt zu der Folge?",
        [text(`${listText(shown)}, …`), cardsFor(choice(rng, correct.name, picked.map((p) => p.name)), patternCard)],
        `Schreibe zwischen ${fmt(shown[0])} und ${fmt(shown[1])} auf, was sich verändert. Prüfe jede Vorschrift an allen Zahlen.`,
        `${correct.name} → ${listText(shown)}`,
      ), { ...patKit("Wende die Vorschrift Zahl für Zahl an und vergleiche mit der Folge."), row: 1 }, [
        L("Veränderungen notieren", "Schreibe zwischen je zwei Zahlen auf, was sich verändert.", shown.slice(1).map((v, i) => `${fmt(shown[i])} → ${fmt(v)}: ${v - shown[i] >= 0 ? "+" : "−"} ${fmt(Math.abs(v - shown[i]))}`)),
        L("Vorschrift prüfen", "Nur eine Vorschrift führt an jeder Stelle zur richtigen Zahl.", [correct.name]),
      ]),
      kit(step(
        "Gib die nächsten beiden Zahlen an.",
        [text(`${listText(shown)}, `, ...sequenceGaps(next, (_v, i) => {
          const before = i === 0 ? shown[4] : next[0];
          const beforeThat = i === 0 ? shown[3] : shown[4];
          return [cd(before + (before - beforeThat), "Hier gilt eine andere Rechnung als beim letzten Schritt.", "Das Muster ist nicht bei jedem Schritt dasselbe. Du hast die Rechnung vom vorigen Schritt einfach wiederholt.", "Prüfe an der Vorschrift, welche Rechnung jetzt an der Reihe ist.", { tag: "letzten Schritt wiederholt", rule: "Jedes Glied entsteht aus dem davor durch die Vorschrift.", row: 0 })];
        }), ", …")],
        `Welcher Rechenschritt ist nach ${fmt(shown[4])} dran?`,
        `${listText(seq)}`,
      ), patKit("Prüfe an der Vorschrift, welche Rechnung jetzt an der Reihe ist."), [
        L("Vorschrift anwenden", `Wende die Vorschrift „${correct.name}“ auf die letzte Zahl an.`, next.map((v, i) => `${fmt(i === 0 ? shown[4] : next[0])} → ${fmt(v)}`)),
        L("Folge fortsetzen", "So lautet die Folge weiter.", [listText(seq)]),
      ]),
    ],
  };
}

// zahlenfolge-bilderfolge ---------------------------------------------------

type Pt2 = [number, number];
interface Shape { name: string; cells: (k: number) => Pt2[]; count: (k: number) => number }

const rectCells = (w: number, h: number, dx = 0, dy = 0): Pt2[] => range(0, w - 1).flatMap((x) => range(0, h - 1).map((y): Pt2 => [x + dx, y + dy]));

function linearShapes(rng: Rng): Shape {
  const r = pick(rng, [2, 3, 4]);
  const all: Shape[] = [
    { name: "rows", cells: (k) => rectCells(k + 1, r), count: (k) => r * (k + 1) },
    { name: "rowsk", cells: (k) => rectCells(k, r), count: (k) => r * k },
    { name: "L", cells: (k) => [...rectCells(1, k + 1), ...range(1, k).map((x): Pt2 => [x, k])], count: (k) => 2 * k + 1 },
    { name: "T", cells: (k) => [...rectCells(2 * k + 1, 1), ...range(1, k).map((y): Pt2 => [k, y])], count: (k) => 3 * k + 1 },
    { name: "plus", cells: (k) => [[k, k], ...range(1, k).flatMap((i): Pt2[] => [[k - i, k], [k + i, k], [k, k - i], [k, k + i]])], count: (k) => 4 * k + 1 },
    { name: "frame", cells: (k) => rectCells(k + 2, k + 2).filter(([x, y]) => x === 0 || y === 0 || x === k + 1 || y === k + 1), count: (k) => 4 * (k + 1) },
    { name: "H", cells: (k) => [...rectCells(1, k + 1), ...rectCells(1, k + 1, 2), [1, Math.floor(k / 2)] as Pt2], count: (k) => 2 * k + 3 },
    { name: "stair", cells: (k) => range(0, k).flatMap((i): Pt2[] => [[i, i], [i + 1, i]]), count: (k) => 2 * k + 2 },
    { name: "U", cells: (k) => [...rectCells(1, k + 1), ...rectCells(1, k + 1, 2), [1, k]], count: (k) => 2 * k + 3 },
  ];
  return pick(rng, all);
}

function squareShapes(rng: Rng): Shape {
  return pick(rng, [
    { name: "square", cells: (k: number) => rectCells(k, k), count: (k: number) => k * k },
    { name: "rect", cells: (k: number) => rectCells(k + 1, k), count: (k: number) => k * (k + 1) },
    { name: "square+1", cells: (k: number) => [...rectCells(k, k), [k, 0] as Pt2], count: (k: number) => k * k + 1 },
    { name: "square-1", cells: (k: number) => rectCells(k + 1, k + 1).filter(([x, y]) => !(x === k && y === 0)), count: (k: number) => (k + 1) * (k + 1) - 1 },
    { name: "rect2", cells: (k: number) => rectCells(k + 2, k), count: (k: number) => k * (k + 2) },
    { name: "twosquares", cells: (k: number) => [...rectCells(k, k), ...rectCells(k, k, k + 1)], count: (k: number) => 2 * k * k },
    { name: "square+2", cells: (k: number) => [...rectCells(k, k), [k, 0] as Pt2, [k, 1] as Pt2], count: (k: number) => k * k + 2 },
    { name: "rect3", cells: (k: number) => rectCells(k + 3, k), count: (k: number) => k * (k + 3) },
    { name: "nocorners", cells: (k: number) => rectCells(k + 2, k + 2).filter(([x, y]) => !((x === 0 || x === k + 1) && (y === 0 || y === k + 1))), count: (k: number) => (k + 2) * (k + 2) - 4 },
    { name: "square+row", cells: (k: number) => [...rectCells(k, k, 0, 1), ...rectCells(k, 1)], count: (k: number) => k * k + k },
  ]);
}

/** Drei Figuren nebeneinander auf Kästchenpapier, darunter Nummernschilder. */
function figureRow(shape: Shape, ks: number[], word = "Figur"): Content {
  const figs = ks.map((k) => shape.cells(k));
  const widths = figs.map((cells) => Math.max(...cells.map(([x]) => x)) + 1);
  const heights = figs.map((cells) => Math.max(...cells.map(([, y]) => y)) + 1);
  const H = Math.max(...heights);
  const filled: Pt2[] = [];
  const polygons: { points: Pt2[]; label: string }[] = [];
  let x0 = 1;
  figs.forEach((cells, i) => {
    const dy = H - heights[i] + 1;
    for (const [x, y] of cells) filled.push([x + x0, y + dy]);
    polygons.push({ points: [[x0, H + 2], [x0 + widths[i], H + 2], [x0 + widths[i], H + 3], [x0, H + 3]], label: String(ks[i]) });
    x0 += widths[i] + 2;
  });
  return { t: "grid", cols: x0 - 1, rows: H + 3, filled, polygons, caption: `${word} ${ks.join(", ")} (Nummer unter dem Bild)` };
}

/** Würfeltürme oder -mauern nebeneinander. */
function cubeRow(kind: "tower" | "wall", ks: number[], h: number, grow: number): { node: Content; visible: (k: number) => number; cubes: (k: number) => number } {
  const cells: [number, number, number][] = [];
  let x0 = 0;
  for (const k of ks) {
    const w = kind === "tower" ? 1 : grow * k;
    const height = kind === "tower" ? k : h;
    for (let x = 0; x < w; x++) for (let z = 0; z < height; z++) cells.push([x0 + x, 0, z]);
    x0 += w + 2;
  }
  const totalW = x0 - 2;
  const maxH = kind === "tower" ? Math.max(...ks) : h;
  const width = Math.ceil(1.75 * (totalW + 1)) + 2;
  const height = totalW + 1 + 2 * maxH + 2;
  const visible = (k: number) => {
    const w = kind === "tower" ? 1 : grow * k;
    const hh = kind === "tower" ? k : h;
    return 2 * w * hh + w + 2 * hh;
  };
  const cubes = (k: number) => (kind === "tower" ? k : grow * k * h);
  return { node: { t: "figure", width, height, items: [{ k: "cubes", cells }] }, visible, cubes };
}

const SHAPE_FORMULA: Record<string, string> = {
  square: "k · k", rect: "k · (k + 1)", "square+1": "k · k + 1", "square-1": "(k + 1) · (k + 1) − 1", rect2: "k · (k + 2)", twosquares: "2 · k · k", "square+row": "k · k + k", "square+2": "k · k + 2", rect3: "k · (k + 3)", nocorners: "(k + 2) · (k + 2) − 4",
};

function bilderfolge(level: Level, rng: Rng): Draft {
  const bildKit = (next: string): Kit => ({ tag: "Muster in Figuren", why: "Die Figuren folgen einem Bauplan. Aus dem Bauplan ergibt sich, wie viele Kästchen bzw. Quadrate jede Figur hat.", rule: "Bei Bilderfolgen zählst du zuerst die ersten Figuren und suchst dann, was sich von Figur zu Figur ändert.", next });
  if (level === 3) {
    const kind = rng() < 0.5 ? "tower" : "wall";
    const h = pick(rng, [2, 3, 4]);
    const grow = pick(rng, [1, 2, 3]);
    const { node, visible, cubes } = cubeRow(kind, [1, 2, 3], h, grow);
    const later = pick(rng, [[5, 10], [4, 10], [5, 20], [6, 10], [4, 8], [6, 20], [7, 10], [5, 15]]);
    const intro = kind === "tower"
      ? "Würfeltürme aus 1, 2 und 3 Würfeln. Ein Würfel hat 6 quadratische Flächen. Zähle alle Quadrate, die man von allen Seiten und von oben sieht. Die Unterseite steht auf dem Tisch."
      : `Würfelmauern, ${h} Würfel hoch, die in jedem Schritt um ${grow === 1 ? "einen Würfel" : grow === 2 ? "zwei Würfel" : "drei Würfel"} breiter werden. Zähle alle Quadrate, die man von allen Seiten und von oben sieht. Die Unterseite steht auf dem Tisch.`;
    const dims = (k: number) => ({ w: kind === "tower" ? 1 : grow * k, hh: kind === "tower" ? k : h });
    const mk = (k: number) => num(visible(k), { mistakes: [
      cd(6 * cubes(k), "Flächen, an denen zwei Würfel aneinanderstoßen, und die Unterseite sieht man nicht.", "Jeder Würfel hat 6 Flächen. Aber die Unterseite steht auf dem Tisch, und wo zwei Würfel aneinanderstoßen, sind die Flächen verdeckt. Diese zählen nicht mit.", "Zähle nur, was man sieht: vorne, hinten, links, rechts und oben.", { tag: "alle Flächen gezählt", rule: "Sichtbar sind nur Flächen, an denen kein Würfel und nicht der Tisch anliegt.", row: k - 1, short: "Verdeckte Flächen zählen nicht." }),
      cd(visible(k) - 2 * dims(k).hh - dims(k).w * dims(k).hh, "Zähle auch die Rückseite und die linke Seite mit – man kann um den Bau herumgehen.", "Man kann um den Bau herumgehen. Vorderseite, Rückseite, beide Seiten und die Oberseite sind sichtbar. In deiner Zählung fehlen Seiten.", "Zähle nacheinander: vorne, hinten, links, rechts, oben.", { tag: "Seiten vergessen", rule: "Sichtbar sind Vorderseite, Rückseite, beide Seiten und die Oberseite.", row: k - 1, short: "Alle vier Seiten und oben zählen." }),
    ] });
    const d = visible(2) - visible(1);
    return {
      context: "bild: " + kind,
      intro: [text(intro)],
      steps: [
        kit(step(
          "Wie viele Quadrate sind sichtbar? (Figuren von links nach rechts)",
          [node, { t: "table", head: [["Figur"], ["1"], ["2"], ["3"]], rows: [[["Quadrate"], [mk(1)], [mk(2)], [mk(3)]]] }],
          `Zähle bei Figur 1 Seite für Seite: vorne, hinten, links, rechts und oben.`,
          [1, 2, 3].map((k) => `Figur ${k}: ${visible(k)}`).join("; "),
        ), bildKit("Zähle Seite für Seite: vorne, hinten, links, rechts und oben."), [1, 2, 3].map((k) => {
          const { w, hh } = dims(k);
          return L(`Figur ${k}`, "Zähle vorne und hinten, links und rechts, dann oben.", [`vorne und hinten: 2 · ${w} · ${hh} = ${2 * w * hh}`, `links und rechts: 2 · ${hh} = ${2 * hh}`, `oben: ${w}`, `Summe: ${visible(k)}`]);
        })),
        kit(step(
          "Setze die Zahlenfolge fort.",
          [text(`Figur ${later[0]}: `, num(visible(later[0]), { mistakes: [cd(visible(later[0]) - d, "Rechne nochmal: Mit jeder Figur kommen gleich viele Quadrate dazu.", "Von einer Figur zur nächsten wächst die Zahl der sichtbaren Quadrate immer um denselben Wert. Bei deiner Rechnung fehlt ein solcher Zuwachs.", "Bestimme den Zuwachs pro Figur und rechne von Figur 3 aus weiter.", { tag: "Zuwachs vergessen", rule: "Wächst die Zahl bei jeder Figur um denselben Wert, ist die Folge gleichmäßig wachsend.", row: 1 })] }), `   Figur ${later[1]}: `, num(visible(later[1]), { mistakes: [cd(visible(1) * later[1], "Nicht einfach malnehmen: Überlege, was bei jeder Figur dazukommt.", "Die Zahl der sichtbaren Quadrate wächst um einen festen Zuwachs pro Figur. Sie ist nicht das Vielfache der Zahl von Figur 1.", "Bestimme den Zuwachs pro Figur und überlege, wie oft er bis zur gesuchten Figur dazukommt.", { tag: "einfach malgenommen", rule: "Wächst die Zahl bei jeder Figur um denselben Wert, ist die Folge gleichmäßig wachsend.", row: 1 })] }))],
          `Wie viele Quadrate kommen von Figur 1 zu Figur 2 dazu?`,
          `Pro Schritt kommen ${d} Quadrate dazu: Figur ${later[0]} hat ${visible(later[0])}, Figur ${later[1]} hat ${visible(later[1])} Quadrate.`,
        ), bildKit("Bestimme den Zuwachs von einer Figur zur nächsten."), [
          L("Zuwachs bestimmen", "Vergleiche die Zahlen der ersten Figuren: Um wie viel wächst die Folge?", [`${visible(2)} − ${visible(1)} = ${d}`, `${visible(3)} − ${visible(2)} = ${visible(3) - visible(2)}`]),
          L("Folge fortsetzen", `Von Figur 3 bis Figur ${later[0]} bzw. ${later[1]} kommt der Zuwachs mehrfach dazu.`, [`Figur ${later[0]}: ${visible(later[0])}`, `Figur ${later[1]}: ${visible(later[1])}`]),
        ]),
      ],
    };
  }
  const shape = level === 1 ? linearShapes(rng) : squareShapes(rng);
  const first = level === 1 ? 1 : pick(rng, [1, 1, 2, 3, 4]);
  const ks = [first, first + 1, first + 2];
  const counts = ks.map(shape.count);
  const later = level === 1
    ? pick(rng, [[4, 5], [4, 6], [5, 10], [4, 10], [5, 6], [6, 10], [4, 8]])
    : pick(rng, [[first + 3, first + 4, first + 5], [first + 3, first + 4, 10], [first + 3, first + 5, 10], [first + 4, first + 5, 10]]);
  const d = counts[1] - counts[0];
  const countGap = (k: number, index: number) => num(shape.count(k), { mistakes: [
    cd(shape.count(k) - 1, "Ein Kästchen fehlt in deiner Zählung. Zähle Reihe für Reihe.", "Beim Zählen ist ein Kästchen verloren gegangen. Zähle geordnet, zum Beispiel Reihe für Reihe oder in gleichen Teilen.", "Zähle noch einmal und hake jedes gezählte Kästchen im Kopf ab.", { tag: "Kästchen vergessen", rule: "Zähle geordnet: in Reihen oder in gleichen Teilen.", row: index, short: "Ein Kästchen fehlt." }),
    cd(shape.count(k) + 1, "Ein Kästchen ist doppelt gezählt. Zähle Reihe für Reihe.", "Beim Zählen wurde ein Kästchen zweimal erfasst, zum Beispiel an einer Ecke, an der zwei Reihen zusammentreffen.", "Zähle noch einmal und achte auf Ecken, an denen sich Reihen treffen.", { tag: "Kästchen doppelt gezählt", rule: "Zähle geordnet: in Reihen oder in gleichen Teilen.", row: index, short: "Ein Kästchen ist doppelt gezählt." }),
  ] });
  const laterGaps: Inline[] = [];
  later.forEach((k, i) => {
    if (i > 0) laterGaps.push("   ");
    const linearGuess = counts[2] + (k - ks[2]) * (counts[2] - counts[1]);
    laterGaps.push(`Figur ${k}: `, num(shape.count(k), { mistakes: level === 2
      ? [cd(linearGuess, "Der Zuwachs wird jedes Mal größer.", "Bei diesen Figuren ist der Zuwachs von Figur zu Figur nicht gleich, er wird selbst größer. Wer mit dem letzten Zuwachs weiterrechnet, bekommt einen zu kleinen Wert.", "Beschreibe den Bauplan der Figur mit der Nummer k, zum Beispiel als Rechteck oder Quadrat, und setze die Nummer ein.", { tag: "Zuwachs als gleich angenommen", rule: "Bei Quadrat- und Rechteckfiguren hängt die Anzahl von der Nummer selbst ab, nicht nur vom Zuwachs.", row: 1, short: "Der Zuwachs ist nicht gleich." })]
      : [cd(shape.count(1) * k, "Nicht einfach malnehmen: Was kommt bei jeder Figur dazu?", "Die Kästchenzahl wächst um einen festen Zuwachs pro Figur. Sie ist nicht das Vielfache der Zahl von Figur 1.", "Bestimme den Zuwachs pro Figur und überlege, wie oft er bis zur gesuchten Figur dazukommt.", { tag: "einfach malgenommen", rule: "Wächst die Anzahl bei jeder Figur um denselben Wert, ist die Folge gleichmäßig wachsend.", row: 1, short: "Es kommt ein fester Zuwachs dazu." })] }));
  });
  const formula = SHAPE_FORMULA[shape.name];
  return {
    context: "bild: " + shape.name,
    steps: [
      kit(step(
        "Wie viele Kästchen hat jede Figur?",
        [figureRow(shape, ks), { t: "table", head: [["Figur"], ...ks.map((k): Inline[] => [String(k)])], rows: [[["Kästchen"], ...ks.map((k, i): Inline[] => [countGap(k, i)])]] }],
        `Zähle die Kästchen von Figur ${ks[0]} in Reihen oder in gleichen Teilen.`,
        ks.map((k, i) => `Figur ${k}: ${counts[i]}`).join("; "),
      ), bildKit("Zähle noch einmal geordnet: in Reihen oder in gleichen Teilen."), ks.map((k, i) => L(`Figur ${k}`, "Zähle die Kästchen geordnet, in Reihen oder in gleichen Teilen.", [`Figur ${k}: ${counts[i]} Kästchen`]))),
      kit(step2(
        level === 1 ? "Wie viele Kästchen haben die späteren Figuren?" : "Setze die Zahlenfolge fort.",
        [text(...laterGaps)],
        level === 1 ? `Wie viele Kästchen kommen von Figur ${ks[0]} zu Figur ${ks[1]} dazu?` : `Wie ist Figur ${later[0]} aufgebaut? Denk an Quadrate und Rechtecke.`,
        level === 1 ? `Jede Figur hat ${d} Kästchen mehr: ` + later.map((k) => `Figur ${k}: ${shape.count(k)}`).join(", ") : later.map((k) => `Figur ${k}: ${shape.count(k)}`).join(", "),
        level === 1 ? `Von Figur ${ks[0]} zu Figur ${ks[1]} kommen ${d} Kästchen dazu. Zähle dann von Figur ${ks[2]} aus weiter.` : `Setze zuerst für Figur ${later[0]} die ${later[0]} in den Bauplan ein: ${formula.split("k").join(String(later[0]))}. Rechne dann aus.`,
      ), bildKit(level === 1 ? "Bestimme den Zuwachs von einer Figur zur nächsten." : "Beschreibe die Figur mit der Nummer k als Rechnung."), level === 1 ? [
        L("Zuwachs bestimmen", "Vergleiche die Zahlen der ersten Figuren.", [`${counts[1]} − ${counts[0]} = ${d}`, `${counts[2]} − ${counts[1]} = ${counts[2] - counts[1]}`]),
        L("Fortsetzen", `Jede Figur hat ${d} Kästchen mehr als die davor.`, later.map((k) => `Figur ${k}: ${shape.count(k)}`)),
      ] : [
        L("Bauplan beschreiben", "Beschreibe die Figur mit der Nummer k als Rechnung aus Quadraten und Rechtecken.", formula ? [`Figur k: ${formula}`, ...ks.map((k, i) => `Figur ${k}: ${counts[i]}`)] : ks.map((k, i) => `Figur ${k}: ${counts[i]}`)),
        L("Nummern einsetzen", "Setze die gesuchten Nummern in die Rechnung ein.", later.map((k) => `Figur ${k}: ${shape.count(k)}`)),
      ]),
    ],
  };
}

// zahlenfolge-rechnung-schritt ----------------------------------------------

function rechnungSchritt(level: Level, rng: Rng): Draft {
  const a = randInt(rng, 1, level === 1 ? 9 : 12);
  let d = randInt(rng, 2, level === 1 ? 9 : 9);
  if (d === a) d = a === 2 ? 3 : a - 1;
  const value = (k: number) => a + k * d;
  const punkt = "Punkt vor Strich: Zuerst wird multipliziert, dann addiert.";
  const valueMistakes = (k: number, row: number) => [
    cd((a + k) * d, `Punkt vor Strich: Rechne zuerst ${k} · ${d}.`, `In ${a} + ${k} · ${d} wird zuerst das Produkt ${k} · ${d} berechnet und erst danach ${a} addiert. Du hast zuerst addiert.`, `Berechne zuerst ${k} · ${d}, addiere danach ${a}.`, { tag: "Punkt vor Strich", rule: punkt, row, short: "Erst malnehmen, dann addieren." }),
    cd(a + (k - 1) * d, `Im ${k}. Schritt wird ${k}-mal ${d} addiert.`, `Im ${k}. Schritt gehört die Spalte ${k}-mal dazu. In deiner Rechnung kommt sie einmal zu selten vor.`, `Rechne ${k} · ${d} und addiere ${a}.`, { tag: "Anzahl der Spalten", rule: "Im k. Schritt gehören k Spalten zur Rechnung.", row, short: `Es sind ${k} Spalten.` }),
  ];
  const schrittKit = (next: string): Kit => ({ tag: "Rechnung zur Folge", why: "Die Rechnung für den k. Schritt lautet: fester Anfangswert + k mal die Zahl, die in jedem Schritt dazukommt.", rule: punkt, next });
  if (level === 1) {
    const ks = [1, 2, 3];
    const pictureShape: Shape = { name: "stamp", cells: (k) => [...rectCells(1, a), ...rectCells(k, d, 2)], count: value };
    return {
      intro: [figureRow(pictureShape, ks, "Schritt"), text(`Links ${a === 1 ? "steht immer 1 Kästchen" : `stehen immer ${a} Kästchen`}. In jedem Schritt kommt eine Spalte mit ${d} Kästchen dazu.`)],
      steps: [
        kit(step(
          "Ergänze die Rechnung für den 4. Schritt.",
          [{ t: "table", head: [["Schritt"], ["1"], ["2"], ["3"], ["4"]], rows: [[["Rechnung"], [`${a} + 1 · ${d}`], [`${a} + 2 · ${d}`], [`${a} + 3 · ${d}`], [`${a} + `, num(4, { mistakes: [cd(3, "Im 4. Schritt sind es 4 Spalten.", "Die Zahl vor dem Malzeichen ist die Nummer des Schritts. Im 4. Schritt gehören 4 Spalten zur Figur.", "Schau, wie sich die Zahl vor dem Malzeichen in den Schritten 1, 2 und 3 ändert.", { tag: "Nummer verwechselt", rule: schrittKit("").rule, row: 1 })] }), " · ", num(d, { mistakes: a === d ? [] : [cd(a, "Die Zahl hinter dem Malzeichen bleibt in jedem Schritt gleich.", "Hinter dem Malzeichen steht, wie viele Kästchen in jeder Spalte sind. Das ist in jedem Schritt dieselbe Zahl, wie in den Rechnungen davor.", "Vergleiche die Rechnungen der Schritte 1 bis 3: Welche Zahl bleibt gleich?", { tag: "Zahl verwechselt", row: 1 })] })]]] }],
          "Vergleiche die Rechnungen von Schritt 1 und Schritt 2: Was ändert sich, was bleibt gleich?",
          `Schritt 4: ${a} + 4 · ${d}`,
        ), schrittKit("Vergleiche die Rechnungen der Schritte 1 bis 3."), [
          L("Muster erkennen", "Vergleiche die Rechnungen: Welche Zahl ändert sich, welche bleibt gleich?", ks.map((k) => `Schritt ${k}: ${a} + ${k} · ${d}`)),
          L("Schritt 4 aufschreiben", "Vor dem Malzeichen steht die Nummer des Schritts.", [`Schritt 4: ${a} + 4 · ${d}`]),
        ]),
        kit(step2(
          "Berechne die Zahlen der Folge.",
          [{ t: "table", head: [["Schritt"], ["1"], ["2"], ["3"], ["4"]], rows: [[["Zahl"], ...[1, 2, 3, 4].map((k): Inline[] => [num(value(k), { mistakes: valueMistakes(k, k - 1) })])]] }],
          `Beginne mit 4 · ${d}. Was addierst du danach?`,
          [1, 2, 3, 4].map((k) => `${a} + ${k} · ${d} = ${value(k)}`).join("; "),
          `Rechne zuerst 1 · ${d} = ${d}. Addiere dann ${a}.`,
        ), schrittKit(`Berechne zuerst das Produkt, addiere danach ${a}.`), [1, 2, 3, 4].map((k) => L(`Schritt ${k}`, "Erst malnehmen, dann addieren.", [`${k} · ${d} = ${k * d}`, `${a} + ${k * d} = ${value(k)}`]))),
      ],
    };
  }
  if (level === 2) {
    const n = pick(rng, [10, 10, 12, 15, 20]);
    return {
      intro: [{ t: "table", head: [["Schritt"], ["1"], ["2"], ["3"]], rows: [[["Rechnung"], [`${a} + 1 · ${d}`], [`${a} + 2 · ${d}`], [`${a} + 3 · ${d}`]], [["Zahl"], [String(value(1))], [String(value(2))], [String(value(3))]]] }],
      steps: [
        kit(step(
          `Wie lautet die Rechnung für den ${n}. Schritt?`,
          [text(`${a} + `, num(n, { mistakes: [cd(n - 1, `Im 1. Schritt steht 1 · ${d}, im 2. Schritt 2 · ${d} – und im ${n}. Schritt?`, "Die Zahl vor dem Malzeichen ist immer die Nummer des Schritts. Deine Zahl ist um 1 zu klein.", "Schau, welche Zahl in den Schritten 1, 2 und 3 vor dem Malzeichen steht, und übertrage das Muster.", { tag: "Nummer verwechselt", rule: schrittKit("").rule, row: 1 })] }), " · ", num(d, { mistakes: [cd(a, "Die Zahl vorne bleibt gleich – hinten steht, was in jedem Schritt dazukommt.", `Hinter dem Malzeichen steht in allen Rechnungen dieselbe Zahl: das, was in jedem Schritt dazukommt. ${a} ist der feste Anfangswert.`, "Prüfe, welche Zahl in den drei Rechnungen hinter dem Malzeichen immer gleich ist.", { tag: "Zahl verwechselt", row: 0 })] }))],
          "Vergleiche die Rechnungen für Schritt 1, 2 und 3: Welche Zahl ändert sich?",
          `Schritt ${n}: ${a} + ${n} · ${d}`,
        ), schrittKit("Vergleiche die drei Rechnungen: Was ändert sich mit dem Schritt, was bleibt?"), [
          L("Rechnungen vergleichen", "Vergleiche die Rechnungen der Schritte 1 bis 3.", [`${a} + 1 · ${d} = ${value(1)}`, `${a} + 2 · ${d} = ${value(2)}`, `${a} + 3 · ${d} = ${value(3)}`]),
          L(`Schritt ${n} aufschreiben`, `Vor dem Malzeichen steht die Nummer des Schritts: ${n}.`, [`${a} + ${n} · ${d}`]),
        ]),
        kit(step2(
          `Berechne die Zahl im ${n}. Schritt.`,
          [text(`${a} + ${n} · ${d} = `, num(value(n), { mistakes: valueMistakes(n, 0) }))],
          `Beginne mit ${n} · ${d}. Was addierst du danach?`,
          `${n} · ${d} = ${n * d}, ${a} + ${n * d} = ${value(n)}`,
          `Rechne zuerst ${n} · ${d} = ${n * d}. Addiere dann ${a}.`,
        ), schrittKit(`Berechne zuerst ${n} · ${d}, addiere danach ${a}.`), [
          L("Malnehmen", "Punkt vor Strich: Zuerst wird multipliziert.", [`${n} · ${d} = ${n * d}`]),
          L("Addieren", `Addiere danach ${a}.`, [`${a} + ${n * d} = ${value(n)}`]),
        ]),
      ],
    };
  }
  const n = pick(rng, [50, 100, 25, 40]);
  const shown = [1, 2, 3, 4].map(value);
  const formulas: { text: string; f: (k: number) => number }[] = [
    { text: `${a} + ${n} · ${d}`, f: (k) => a + k * d },
    { text: `${value(1)} + ${n} · ${d}`, f: (k) => value(1) + k * d },
    { text: `${n} · ${d}`, f: (k) => k * d },
    { text: `${a} · ${n} + ${d}`, f: (k) => a * k + d },
    { text: `${a} + ${n} · ${a}`, f: (k) => a + k * a },
  ];
  const optionValue = formulas.map((f) => f.f(n));
  const distinct = formulas.filter((_, i) => i === 0 || !optionValue.slice(0, i).includes(optionValue[i]));
  const formulaCard = (option: string): Omit<SelMistake, "option"> => {
    const item = formulas.find((f) => f.text === option);
    const at = item ? [1, 2, 3, 4].find((k) => item.f(k) !== value(k)) : undefined;
    return {
      message: `Setze eine kleine Schrittnummer ein: Ergibt die Rechnung die Zahl aus der Folge?`,
      why: item && at !== undefined ? `Für Schritt ${at} ergibt diese Rechnung ${item.f(at)}. In der Folge steht aber ${value(at)}.` : "Die Rechnung führt nicht bei jedem Schritt zur Zahl der Folge.",
      tag: "Rechnung nicht geprüft", next: "Setze die Schritte 1, 2 und 3 in die Rechnung ein und vergleiche mit der Folge.", row: 0, short: item && at !== undefined ? `Schritt ${at}: ${item.f(at)}, nicht ${value(at)}.` : undefined,
    };
  };
  return {
    intro: [text(`Die Folge beginnt so: ${listText(shown)}, …  (Schritt 1, 2, 3, 4)`)],
    steps: [
      kit(step2(
        `Mit welcher Rechnung erhältst du die Zahl im ${n}. Schritt?`,
        [cardsFor(choice(rng, formulas[0].text, distinct.slice(1).map((f) => f.text)), formulaCard)],
        `Schreibe die Rechnungen für Schritt 1 und 2 auf: ${value(1)} = ? + 1 · ?`,
        `Schritt 1: ${a} + 1 · ${d} = ${value(1)}, Schritt 2: ${a} + 2 · ${d} = ${value(2)} → Schritt ${n}: ${a} + ${n} · ${d}`,
        `Für Schritt 1 gilt ${value(1)} = ${a} + 1 · ${d}. Setze dann dieselbe Rechnung für ${n} ein.`,
      ), schrittKit("Setze die Schritte 1, 2 und 3 in die Rechnung ein und vergleiche mit der Folge."), [
        L("Rechnungen für die ersten Schritte", "Zerlege die ersten Zahlen der Folge in Anfangswert und Zuwachs.", [`Schritt 1: ${a} + 1 · ${d} = ${value(1)}`, `Schritt 2: ${a} + 2 · ${d} = ${value(2)}`]),
        L(`Schritt ${n}`, `Vor dem Malzeichen steht die Nummer des Schritts.`, [`${a} + ${n} · ${d}`]),
      ]),
      kit(step2(
        `Berechne die Zahl im ${n}. Schritt.`,
        [text(`${a} + ${n} · ${d} = `, num(value(n), { mistakes: [...valueMistakes(n, 0), cd(value(1) + n * d, `Das wäre ${value(1)} + ${n} · ${d}.`, `Die Rechnung beginnt mit dem Anfangswert ${a}, nicht mit der Zahl von Schritt 1.`, `Rechne genau ${a} + ${n} · ${d}.`, { tag: "falscher Anfangswert", row: 0 })] }))],
        `Rechne zuerst ${n} · ${d}. Was addierst du danach?`,
        `${n} · ${d} = ${n * d}, ${a} + ${n * d} = ${value(n)}`,
        `Rechne zuerst ${n} · ${d} = ${n * d}. Addiere dann ${a}.`,
      ), schrittKit(`Berechne zuerst ${n} · ${d}, addiere danach ${a}.`), [
        L("Malnehmen", "Punkt vor Strich: Zuerst wird multipliziert.", [`${n} · ${d} = ${n * d}`]),
        L("Addieren", `Addiere danach ${a}.`, [`${a} + ${n * d} = ${value(n)}`]),
      ]),
    ],
  };
}

// zahlenfolge-dreieckszahlen ------------------------------------------------

const tri = (k: number) => (k * (k + 1)) / 2;
const TRIANGLE: Shape = { name: "triangle", cells: (k) => range(0, k - 1).flatMap((y) => range(0, y).map((x): Pt2 => [x, y])), count: tri };

function dreieckszahlen(level: Level, rng: Rng): Draft {
  const triKit = (next: string): Kit => ({ tag: "Dreieckszahlen", why: "Dreieckszahlen entstehen, indem man 1, 2, 3, … der Reihe nach addiert. Der Zuwachs wächst von Zahl zu Zahl um 1.", rule: "Die n. Dreieckszahl ist 1 + 2 + 3 + … + n.", next });
  if (level === 1) {
    const picture = rng() < 0.3;
    const s = picture ? 1 : randInt(rng, 2, 40);
    const len = picture ? 4 : pick(rng, [3, 4]);
    const shown = range(s, s + len - 1).map(tri);
    const next = range(s + len, s + len + 2).map(tri);
    const incs = next.map((_, i) => s + len + i);
    return {
      intro: picture ? [text("Dreieckszahlen: So viele Kästchen kann man zu einer Treppe (einem Dreieck) legen."), figureRow(TRIANGLE, [1, 2, 3])] : [text("Dreieckszahlen entstehen, wenn man Kästchen zu Dreiecken (Treppen) legt.")],
      steps: [kit(step2(
        "Gib die nächsten drei Dreieckszahlen an.",
        [text(`${listText(shown)}, `, ...sequenceGaps(next, (_v, i) => [cd((i === 0 ? shown[len - 1] : next[i - 1]) + (incs[i] - 1), "Der Zuwachs wird jedes Mal um 1 größer.", "Bei den Dreieckszahlen wird der Zuwachs von Schritt zu Schritt um 1 größer. Du hast den Zuwachs vom Schritt davor noch einmal benutzt.", "Schreibe die Zuwächse der letzten Schritte auf. Der neue Zuwachs ist um 1 größer als der Zuwachs davor.", { tag: "Zuwachs nicht erhöht", rule: "Bei Dreieckszahlen wächst der Zuwachs jedes Mal um 1.", row: i, short: "Der Zuwachs steigt um 1." })]), ", …")],
        `Wie groß ist der Abstand zwischen ${fmt(shown[len - 2])} und ${fmt(shown[len - 1])}? Wie verändert er sich?`,
        `Zuwachs: ${range(s + 1, s + len - 1).map((z) => "+" + z).join(", ")} → weiter mit +${s + len}, +${s + len + 1}, +${s + len + 2}: ${listText(next)}`,
        `Der nächste Zuwachs ist ${incs[0]}, also um 1 größer als der letzte. Addiere ihn zur letzten Zahl.`,
      ), triKit("Schreibe die letzten Zuwächse auf: Der nächste ist um 1 größer."), next.map((v, i) => L(`${i + 1}. neue Zahl`, `Der Zuwachs ist ${incs[i]}: um 1 größer als beim Schritt davor.`, [`${fmt(i === 0 ? shown[len - 1] : next[i - 1])} + ${incs[i]} = ${fmt(v)}`])))],
    };
  }
  if (level === 2) {
    const variant = rng();
    if (variant >= 0.5) {
      const hand = variant < 0.75;
      const n = randInt(rng, hand ? 6 : 7, hand ? 12 : 12);
      const answer = hand ? tri(n - 1) : tri(n);
      const rows = hand ? n - 1 : n;
      const ctxRule = hand ? "Das 1. Kind schüttelt n − 1 Hände, das 2. noch n − 2, … das vorletzte noch 1. Die Zahlen n − 1, n − 2, …, 1 werden addiert." : "Die 1. Reihe hat 1 Kugel, die 2. Reihe 2, die 3. Reihe 3, … Die Kugeln aller Reihen werden addiert.";
      const wrongMistakes: Mistake[] = hand
        ? [
          cd(n * (n - 1), "Jedes Paar zählt nur einmal.", "Wenn jedes Kind mit jedem anderen die Hand schüttelt, würde man bei „Kinder mal Kinder minus 1“ jeden Handschlag doppelt zählen. Es kommt derselbe Handschlag von beiden Seiten.", "Zähle geordnet: Das erste Kind gibt allen anderen die Hand, das zweite allen, die noch fehlen, und so weiter.", { tag: "doppelt gezählt", rule: "Bei Dreieckszahlen werden 1 + 2 + 3 + … addiert.", row: 0 }),
          cd(tri(n), "Ein Kind weniger, als du gerechnet hast.", "Das letzte Kind hat niemanden mehr, dem es die Hand geben kann. Die Summe endet eine Zahl früher.", "Schreibe die Summe der Handschläge je Kind auf und höre beim vorletzten Kind auf.", { tag: "einen Schritt zu weit", rule: "Bei Dreieckszahlen werden 1 + 2 + 3 + … addiert.", row: 0 }),
        ]
        : [
          cd(n * n, "Das sind zu viele Kugeln. Die Reihen werden nach unten immer länger.", "Die Reihen haben nicht alle n Kugeln, sondern 1, 2, 3, … Kugeln. Es sind also weniger als n · n.", "Addiere die Kugeln der Reihen: 1 + 2 + 3 + …", { tag: "Quadratzahl statt Dreieckszahl", rule: "Bei Dreieckszahlen werden 1 + 2 + 3 + … addiert.", row: 0 }),
          cd(tri(n - 1), "Eine Reihe fehlt in deiner Rechnung.", "Die letzte Reihe hat so viele Kugeln, wie die Pyramide Reihen hat. Sie muss mitgezählt werden.", "Prüfe, bei welcher Reihe deine Summe endet.", { tag: "Reihe vergessen", rule: "Bei Dreieckszahlen werden 1 + 2 + 3 + … addiert.", row: 0 }),
        ];
      return {
        context: hand ? "dreieck: handschlag" : "dreieck: kugeln",
        intro: [text(hand ? `${n} Kinder begrüßen sich. Jedes Kind gibt jedem anderen Kind genau einmal die Hand.` : `Kugeln werden zu einer Pyramide gestapelt: Die 1. Reihe hat 1 Kugel, die 2. Reihe 2 Kugeln, die 3. Reihe 3 Kugeln und so weiter. Die Pyramide hat ${n} Reihen.`)],
        steps: [kit(step2(
          hand ? "Wie viele Handschläge gibt es insgesamt?" : "Wie viele Kugeln sind es insgesamt?",
          [text(hand ? "Es gibt " : "Es sind ", num(answer, { mistakes: wrongMistakes }), hand ? " Handschläge." : " Kugeln.")],
          hand ? `Bei ${n} Kindern gibt das erste allen anderen die Hand. Wie viele Handschläge kommen beim zweiten neu dazu?` : `Addiere die Kugeln der einzelnen Reihen: 1 + 2 + 3 + …`,
          hand ? `${range(1, rows).reverse().join(" + ")} = ${answer}` : `${range(1, rows).join(" + ")} = ${answer}`,
          hand ? `Addiere zuerst ${rows} + ${rows - 1} = ${2 * rows - 1}. Zähle dann die nächste Zahl dazu.` : `Addiere zuerst 1 + 2 = 3. Zähle dann die nächste Zahl dazu.`,
        ), triKit("Addiere der Reihe nach 1, 2, 3, … (bei den Handschlägen von der größten Zahl abwärts)."), [
          L("Muster erkennen", ctxRule, []),
          L("Addieren", "Setze die Zuwächse der Reihe nach fort.", range(2, rows).map((j) => `${tri(j - 1)} + ${j} = ${tri(j)}`)),
        ])],
      };
    }
    const j0 = pick(rng, [1, 1, 2, 3, 4]);
    const excerpt = range(j0, j0 + 4).map(tri);
    const a = j0 + 1;
    const k = randInt(rng, 8, 12);
    const correct = `Addiere der Reihe nach ${a}, ${a + 1}, ${a + 2}, …`;
    const decoys: { text: string; gen: (i: number) => number }[] = [
      { text: `Addiere immer ${a}.`, gen: (i) => excerpt[0] + a * i },
      { text: "Verdopple immer.", gen: (i) => excerpt[0] * 2 ** i },
      { text: `Addiere der Reihe nach ${a}, ${a + 2}, ${a + 4}, …`, gen: (i) => excerpt[0] + i * a + i * (i - 1) },
      { text: `Addiere der Reihe nach ${a + 1}, ${a + 2}, ${a + 3}, …`, gen: (i) => excerpt[0] + i * (a + 1) + (i * (i - 1)) / 2 },
      { text: `Addiere immer ${a + 1}.`, gen: (i) => excerpt[0] + (a + 1) * i },
    ];
    const picked = sample(rng, decoys, 3);
    const decoyCard = (option: string): Omit<SelMistake, "option"> => {
      const p = picked.find((item) => item.text === option);
      const at = p ? [1, 2, 3, 4].find((i) => p.gen(i) !== excerpt[i]) : undefined;
      return {
        message: `Prüfe die Vorschrift an den Zahlen ${excerpt.slice(0, 4).join(", ")}.`,
        why: p && at !== undefined ? `Nach dieser Vorschrift wäre die ${at + 1}. Zahl ${p.gen(at)}. In der Folge steht aber ${excerpt[at]}.` : "Die Vorschrift führt nicht zu den Dreieckszahlen.",
        tag: "Vorschrift nicht geprüft", next: "Schreibe die Abstände zwischen den Zahlen auf und vergleiche sie mit der Vorschrift.", row: 0, short: p && at !== undefined ? `Die ${at + 1}. Zahl wäre ${p.gen(at)}.` : undefined,
      };
    };
    return {
      intro: [text(`Dreieckszahlen: ${listText(excerpt)}, …`)],
      steps: [
        kit(step2(
          j0 === 1 ? "Welche Vorschrift passt zu den Dreieckszahlen? Starte bei 1." : "Welche Vorschrift passt zu diesen Dreieckszahlen? Starte bei der ersten Zahl.",
          [cardsFor(choice(rng, correct, picked.map((p) => p.text)), decoyCard)],
          `Schreibe die Abstände zwischen ${excerpt[0]}, ${excerpt[1]} und ${excerpt[2]} auf.`,
          excerpt.slice(0, 4).map((v, i) => `${v} + ${a + i} = ${excerpt[i + 1]}`).join(", ") + ", …",
          `Die Abstände sind ${excerpt[1] - excerpt[0]} und ${excerpt[2] - excerpt[1]}. Werden sie von Schritt zu Schritt größer?`,
        ), triKit("Schreibe die Abstände zwischen den Zahlen auf und suche das Muster."), [
          L("Abstände aufschreiben", "Berechne die Abstände zwischen je zwei Zahlen.", excerpt.slice(1).map((v, i) => `${v} − ${excerpt[i]} = ${v - excerpt[i]}`)),
          L("Vorschrift erkennen", `Die Abstände sind ${range(0, 3).map((i) => a + i).join(", ")}, …: Der Zuwachs wächst um 1.`, [correct]),
        ]),
        kit(step(
          `Gib die ${k}. Dreieckszahl an.`,
          [text(`Die ${k}. Dreieckszahl ist `, num(tri(k), { mistakes: [
            cd(tri(k - 1), `Das ist die ${k - 1}. Dreieckszahl.`, `Die ${k}. Dreieckszahl braucht noch den Zuwachs ${k} nach der ${k - 1}. Dreieckszahl. Du hast einen Schritt zu früh aufgehört.`, `Setze die Zuwächse 2, 3, 4, … fort, bis du bei der ${k}. Zahl bist.`, { tag: "einen Schritt zu früh", rule: "Die n. Dreieckszahl ist 1 + 2 + … + n.", row: 1 }),
            cd(tri(k + 1), `Das ist die ${k + 1}. Dreieckszahl.`, `Du hast einen Schritt zu weit gerechnet. Die ${k}. Dreieckszahl endet mit dem Zuwachs ${k}.`, `Zähle nach, bei welcher Nummer du beim Fortsetzen angekommen bist.`, { tag: "einen Schritt zu weit", rule: "Die n. Dreieckszahl ist 1 + 2 + … + n.", row: 1 }),
            cd(k * k, "Das ist eine Quadratzahl.", "Die Dreieckszahl ist nicht k · k. Zwei aufeinanderfolgende Dreieckszahlen zusammen ergeben erst eine Quadratzahl.", "Setze die Zuwächse 2, 3, 4, … fort, statt die Nummer mit sich selbst zu multiplizieren.", { tag: "Quadratzahl statt Dreieckszahl", rule: "Die n. Dreieckszahl ist 1 + 2 + … + n.", row: 1 }),
          ] }), ".")],
          `Setze die Zuwächse der Reihe nach bis ${k} fort.`,
          `Zuwächse 2, 3, 4, … bis ${k}: ${range(1, k).map(tri).join(", ")}`,
        ), triKit("Setze die Zuwächse 2, 3, 4, … fort, bis du bei der gesuchten Nummer bist."), [
          L("Zuwächse fortsetzen", "Beginne bei 1 und addiere der Reihe nach 2, 3, 4, …", range(2, k).map((j) => `${tri(j - 1)} + ${j} = ${tri(j)}`)),
          L("Ergebnis", `Die ${k}. Dreieckszahl ist die Summe 1 + 2 + … + ${k}.`, [`${k}. Dreieckszahl: ${tri(k)}`]),
        ]),
      ],
    };
  }
  const mode = rng();
  if (mode < 0.4) {
    const s = randInt(rng, 3, 15);
    return {
      intro: [text("Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen immer eine Quadratzahl, z. B. 3 + 6 = 9 = 3 · 3.")],
      steps: [kit(step2(
        `Welche beiden Dreieckszahlen ergeben zusammen ${s * s}? Die kleinere zuerst.`,
        [text(`${s * s} = `, num(tri(s - 1), { mistakes: [
          cd(tri(s), "Die kleinere Zahl zuerst.", "Es sind zwei aufeinanderfolgende Dreieckszahlen gesucht. Die erste Zahl ist die kleinere der beiden. Du hast die größere eingetragen.", "Schreibe die Quadratzahl als Summe zweier aufeinanderfolgender Dreieckszahlen und beginne mit der kleineren.", { tag: "Reihenfolge", rule: "Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen eine Quadratzahl.", row: 0 }),
          cd(tri(s - 2), "Die beiden Dreieckszahlen müssen direkt aufeinanderfolgen.", "Die Summe stimmt nur für Dreieckszahlen, die in der Folge direkt nebeneinanderstehen. Deine Zahl liegt eine Stelle zu weit vorn.", "Schreibe die Dreieckszahlen der Reihe nach auf und suche zwei Nachbarn mit der richtigen Summe.", { tag: "keine Nachbarn", rule: "Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen eine Quadratzahl.", row: 0 }),
        ] }), " + ", num(tri(s), { mistakes: [
          cd(tri(s - 1), "Die größere Zahl kommt an die zweite Stelle.", "Die zweite Dreieckszahl ist die größere der beiden Nachbarn.", "Vergleiche die beiden Dreieckszahlen und setze die größere an die zweite Stelle.", { tag: "Reihenfolge", rule: "Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen eine Quadratzahl.", row: 0 }),
          cd(tri(s + 1), "Prüfe die Summe.", "Die Summe deiner beiden Zahlen ergibt nicht die gesuchte Quadratzahl. Die zweite Zahl ist zu groß.", "Rechne die Summe deiner beiden Zahlen nach und vergleiche mit der Quadratzahl.", { tag: "Summe stimmt nicht", rule: "Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen eine Quadratzahl.", row: 0 }),
        ] }))],
        `${s * s} = ${s} · ${s}. Welche Dreieckszahlen liegen in der Nähe der Hälfte von ${s * s}?`,
        `${tri(s - 1)} + ${tri(s)} = ${s * s} = ${s} · ${s}`,
        `Die Hälfte der Summe ist ${Math.floor((s * s) / 2)}. Suche die Dreieckszahlen links und rechts davon.`,
      ), triKit("Schreibe die Dreieckszahlen der Reihe nach auf und suche zwei Nachbarn mit der richtigen Summe."), [
        L("Dreieckszahlen aufschreiben", "Schreibe die Dreieckszahlen bis in die Nähe der Hälfte auf.", [listText(range(1, s + 1).map(tri))]),
        L("Nachbarn mit der richtigen Summe", `Nur ${tri(s - 1)} und ${tri(s)} ergeben zusammen ${s * s}.`, [`${tri(s - 1)} + ${tri(s)} = ${s * s}`]),
      ])],
    };
  }
  if (mode < 0.75) {
    const tris = range(1, 15).map(tri).filter((t) => t >= 3 && t <= 120);
    const correct = sample(rng, tris, randInt(rng, 3, 4));
    const near = [...new Set([...tris.flatMap((t) => [t - 1, t + 1, t + 2]), 16, 25, 49, 64, 81, 100, 12, 20, 30, 42, 56, 72, 90, 110])].filter((x) => !tris.includes(x) && x > 2 && x <= 120);
    const wrong = sample(rng, near, 8 - correct.length);
    return {
      steps: [kit(step(
        "Wähle alle Dreieckszahlen aus.",
        [cardsFor(numberChoice(rng, correct, wrong), (option) => {
          const x = digitsOf(option);
          const lower = range(1, 15).map(tri).filter((t) => t < x).pop() ?? 1;
          const upper = range(1, 16).map(tri).find((t) => t > x) ?? 136;
          return { message: `Setze die Dreieckszahlen fort: Kommt ${option} vor?`, why: `${option} liegt zwischen den Dreieckszahlen ${lower} und ${upper}. Es ist selbst keine.`, tag: "keine Dreieckszahl", next: "Schreibe die Dreieckszahlen der Reihe nach auf (Zuwächse 2, 3, 4, …) und vergleiche.", row: 0, short: `${option} liegt zwischen ${lower} und ${upper}.` };
        })],
        "Beginne bei 1 und addiere der Reihe nach 2, 3, 4, … Prüfe, welche der Zahlen in dieser Folge stehen.",
        `Dreieckszahlen bis 120: 1, ${listText(tris)}`,
      ), { ...triKit("Schreibe die Dreieckszahlen der Reihe nach auf."), missing: "Es fehlt noch mindestens eine Dreieckszahl. Schreibe die Folge der Dreieckszahlen weiter auf." }, [
        L("Folge aufschreiben", "Beginne bei 1 und addiere der Reihe nach 2, 3, 4, …", [`1, ${listText(tris)}`]),
        L("Auswählen", "Wähle nur Zahlen aus, die in dieser Folge stehen.", [listText([...correct].sort((a, b) => a - b))]),
      ])],
    };
  }
  const s = randInt(rng, 4, 15);
  return {
    steps: [kit(step(
      "Ergänze.",
      [text(`${tri(s - 1)} + ${tri(s)} = `, num(s * s, { mistakes: [cd(tri(s), "Addiere beide Zahlen.", "Du hast nur eine der beiden Dreieckszahlen übernommen. Beide gehören zur Summe.", `Addiere ${tri(s - 1)} und ${tri(s)}.`, { tag: "Summand vergessen", rule: "Zwei aufeinanderfolgende Dreieckszahlen ergeben zusammen eine Quadratzahl.", row: 0 })] }), " = ", num(s), " · ", num(s, { mistakes: [cd(s - 1, "Beide Faktoren sind gleich.", "Eine Quadratzahl ist das Produkt einer Zahl mit sich selbst. Beide Faktoren müssen gleich sein.", "Suche die Zahl, die mit sich selbst malgenommen die Summe ergibt.", { tag: "Faktoren verschieden", rule: "Eine Quadratzahl ist das Produkt einer Zahl mit sich selbst.", row: 1 })] }))],
      `Addiere ${tri(s - 1)} und ${tri(s)}. Welche Zahl ergibt mit sich selbst malgenommen dieses Ergebnis?`,
      `${tri(s - 1)} + ${tri(s)} = ${s * s} = ${s} · ${s}`,
    ), triKit("Addiere die beiden Dreieckszahlen und schreibe das Ergebnis als Produkt zweier gleicher Zahlen."), [
      L("Addieren", "Addiere die beiden Dreieckszahlen.", [`${tri(s - 1)} + ${tri(s)} = ${s * s}`]),
      L("Als Produkt schreiben", "Die Summe ist eine Quadratzahl: das Produkt einer Zahl mit sich selbst.", [`${s * s} = ${s} · ${s}`]),
    ])],
  };
}

// zahlenfolge-summenfolge-* -------------------------------------------------

const fib = (a: number, b: number, count: number) => {
  const out = [a, b];
  while (out.length < count) out.push(out[out.length - 1] + out[out.length - 2]);
  return out;
};
const SUM_INTRO = "Eine Summenfolge hat zwei Startzahlen. Jede weitere Zahl ist die Summe der beiden Zahlen davor.";

function summenfolgePruefen(level: Level, rng: Rng): Draft {
  const sumRule = "In einer Summenfolge ist jede Zahl ab der dritten die Summe der beiden Zahlen davor.";
  const sfKit = (next: string): Kit => ({ tag: "Summenfolge prüfen", why: "Bei einer Summenfolge muss ab der dritten Zahl jede Zahl die Summe der beiden Zahlen davor sein.", rule: sumRule, next });
  if (level < 3) {
    const len = level === 1 ? 5 : 6;
    const yesCount = randInt(rng, 1, 2);
    const rows = shuffle(rng, range(1, 3).map((i) => {
      const a = level === 1 && i === 1 && rng() < 0.4 ? 1 : randInt(rng, 1, 9);
      const b = level === 1 && a === 1 && rng() < 0.5 ? 1 : randInt(rng, 1, 12);
      const seq = fib(a, b, len);
      if (i <= yesCount) return { seq, ok: true };
      if (level === 1) {
        const d = randInt(rng, 2, 6);
        const kind = randInt(rng, 0, 2);
        const alt = kind === 0 ? range(0, len - 1).map((k) => a + k * d) : kind === 1 ? range(0, len - 1).map((k) => a * 2 ** k) : seq.map((v, k) => (k === len - 1 ? v + pick(rng, [1, -1, 2]) : v));
        return { seq: alt, ok: false };
      }
      const pos = randInt(rng, 3, len - 1);
      const bad = seq.map((v, k) => (k === pos ? v + pick(rng, [1, -1, 2, -2, 10].filter((delta) => v + delta >= 1)) : v));
      return { seq: bad, ok: false };
    }));
    const failAt = (seq: number[]) => seq.findIndex((v, i) => i >= 2 && v !== seq[i - 1] + seq[i - 2]);
    const check = (seq: number[]) => {
      const k = failAt(seq);
      return k < 0 ? "ja" : `nein: ${seq[k - 2]} + ${seq[k - 1]} = ${seq[k - 2] + seq[k - 1]}, nicht ${seq[k]}`;
    };
    return {
      intro: [text(SUM_INTRO)],
      steps: [kit(step2(
        "Ist das eine Summenfolge?",
        [{ t: "table", rows: rows.map((r, index): Inline[][] => {
          const k = failAt(r.seq);
          return [[listText(r.seq)], [selWith(YES_NO, r.ok ? 0 : 1, () => (r.ok
            ? { message: "Prüfe ab der dritten Zahl: Ist jede die Summe der beiden davor?", why: "Bei dieser Folge ist jede Zahl ab der dritten die Summe der beiden Zahlen davor. Es gibt keine Stelle, an der es nicht passt.", tag: "Stelle nicht geprüft", next: "Rechne bei jeder Zahl ab der dritten die Summe der beiden davor nach.", row: index, short: "Alle Summen stimmen." }
            : { message: "Prüfe ab der dritten Zahl: Ist jede die Summe der beiden davor?", why: `Bei der ${k + 1}. Zahl passt es nicht: ${r.seq[k - 2]} + ${r.seq[k - 1]} = ${r.seq[k - 2] + r.seq[k - 1]}, aber es steht ${r.seq[k]}.`, tag: "Summe nicht geprüft", next: "Rechne bei jeder Zahl ab der dritten die Summe der beiden davor nach, bis du eine Abweichung findest.", row: index, short: `${r.seq[k - 2]} + ${r.seq[k - 1]} = ${r.seq[k - 2] + r.seq[k - 1]}, nicht ${r.seq[k]}.` }))]];
        }) }],
        `Prüfe Folge 1 ab Zahl 3: Rechne ${rows[0].seq[0]} + ${rows[0].seq[1]}. Vergleiche mit ${rows[0].seq[2]}, dann prüfe Folge 2 und 3.`,
        rows.map((r) => check(r.seq)).join("; "),
        `Bei Folge 1: ${rows[0].seq[0]} + ${rows[0].seq[1]} = ${rows[0].seq[0] + rows[0].seq[1]}. Addiere dann die nächsten beiden Zahlen.`,
      ), sfKit("Rechne bei jeder Zahl ab der dritten die Summe der beiden davor nach."), rows.map((r, i) => {
        const k = failAt(r.seq);
        const upto = k < 0 ? r.seq.length : k + 1;
        return L(`Folge ${i + 1}`, k < 0 ? "Jede Zahl ab der dritten ist die Summe der beiden davor: Es ist eine Summenfolge." : `Erst bei der ${k + 1}. Zahl passt die Summe nicht: keine Summenfolge.`, range(2, upto - 1).map((j) => `${r.seq[j - 2]} + ${r.seq[j - 1]} = ${r.seq[j - 2] + r.seq[j - 1]}${r.seq[j] === r.seq[j - 2] + r.seq[j - 1] ? " ✓" : `, aber ${r.seq[j]} ✗`}`));
      }))],
    };
  }
  const len = 7;
  const seq = fib(randInt(rng, 1, 9), randInt(rng, 1, 12), len);
  const pos = randInt(rng, 3, len - 1);
  const wrongValue = seq[pos] + pick(rng, [1, -1, 2, -2, 10, -10].filter((delta) => seq[pos] + delta >= 1));
  const shown = seq.map((v, k) => (k === pos ? wrongValue : v));
  const labels = range(2, len - 1).map((k) => `${k + 1}. Zahl (${shown[k]})`);
  // drei zufällige Ablenker (nicht die ersten drei), damit die Lösung nicht an der Optionsliste abzulesen ist
  const wrongLabels = sample(rng, labels.filter((_, i) => i !== pos - 2), 3);
  const labelCard = (option: string): Omit<SelMistake, "option"> => {
    const k = Number(option.split(".")[0]) - 1;
    return k < pos
      ? { message: `Prüfe die ${k + 1}. Zahl: Ist sie die Summe der beiden davor?`, why: `${shown[k - 2]} + ${shown[k - 1]} = ${shown[k - 2] + shown[k - 1]}. Die ${k + 1}. Zahl stimmt.`, tag: "Zahl nicht geprüft", next: "Prüfe von vorne: Wo passt es zum ersten Mal nicht?", row: 0, short: `Die ${k + 1}. Zahl stimmt: ${shown[k - 2]} + ${shown[k - 1]} = ${shown[k]}.` }
      : { message: "Prüfe von vorne: Wo passt die Summe zum ersten Mal nicht?", why: `Die ${k + 1}. Zahl passt nur deshalb nicht, weil eine der Zahlen davor falsch ist. Der Fehler liegt an der ersten Stelle, an der die Summe nicht stimmt.`, tag: "Folgefehler gewählt", next: "Prüfe die Zahlen der Reihe nach von vorne, bis die Summe zum ersten Mal nicht stimmt.", row: 0, short: "Der Fehler liegt weiter vorn." };
  };
  return {
    intro: [text(SUM_INTRO), text(`In dieser Summenfolge ist genau eine Zahl falsch. Die beiden Startzahlen stimmen: ${listText(shown)}`)],
    steps: [
      kit(step2(
        "Welche Zahl ist falsch?",
        [cardsFor(choice(rng, labels[pos - 2], wrongLabels), labelCard)],
        `Beginne bei der 3. Zahl: Ist sie die Summe von ${shown[0]} und ${shown[1]}?`,
        `${shown[pos - 2]} + ${shown[pos - 1]} = ${seq[pos]}, nicht ${wrongValue}.`,
        `Rechne zuerst ${shown[0]} + ${shown[1]} = ${shown[0] + shown[1]}. Stimmt das mit der dritten Zahl überein?`,
      ), sfKit("Prüfe von vorne: Wo passt die Summe zum ersten Mal nicht?"), [
        L("Von vorne prüfen", "Prüfe bei jeder Zahl ab der dritten die Summe der beiden davor.", range(2, pos).map((j) => `${shown[j - 2]} + ${shown[j - 1]} = ${shown[j - 2] + shown[j - 1]}${shown[j] === shown[j - 2] + shown[j - 1] ? " ✓" : `, aber ${shown[j]} ✗`}`)),
        L("Erste Abweichung", `Die ${pos + 1}. Zahl ist die erste, bei der die Summe nicht passt.`, []),
      ]),
      kit(step(
        "Wie muss die Zahl richtig heißen?",
        [text(`${pos + 1}. Zahl: `, num(seq[pos], { mistakes: [cd(wrongValue, "Das ist die falsche Zahl aus der Folge.", "Du hast die falsche Zahl aus der Aufgabe noch einmal eingetragen. Die richtige Zahl ist die Summe der beiden Zahlen davor.", "Addiere die beiden Zahlen direkt vor der falschen Zahl.", { tag: "falsche Zahl übernommen", rule: sumRule, row: 0 })] }))],
        `Addiere die beiden Zahlen vor der ${pos + 1}. Zahl.`,
        `${shown[pos - 2]} + ${shown[pos - 1]} = ${seq[pos]}`,
      ), sfKit("Addiere die beiden Zahlen direkt vor der falschen Zahl."), [
        L("Zahlen davor", `Nimm die beiden Zahlen vor der ${pos + 1}. Zahl.`, [`${shown[pos - 2]} und ${shown[pos - 1]}`]),
        L("Addieren", "Ihre Summe ist die richtige Zahl.", [`${shown[pos - 2]} + ${shown[pos - 1]} = ${seq[pos]}`]),
      ]),
    ],
  };
}

function summenfolgeBerechnen(level: Level, rng: Rng): Draft {
  const sumRule = "In einer Summenfolge ist jede Zahl ab der dritten die Summe der beiden Zahlen direkt davor.";
  const sfKit = (next: string): Kit => ({ tag: "Summenfolge", why: "Jede Zahl ab der dritten entsteht als Summe der beiden Zahlen direkt davor.", rule: sumRule, next });
  const backKit = sfKit("Rechne rückwärts: Die Zahl davor ist der Unterschied der beiden folgenden Zahlen.");
  if (level === 1) {
    const a = randInt(rng, 1, 20);
    const b = randInt(rng, 1, 20);
    const count = pick(rng, [5, 6]);
    const seq = fib(a, b, count);
    return {
      intro: [text(SUM_INTRO)],
      steps: [kit(step(
        `Berechne die Summenfolge mit den Startzahlen ${a} und ${b}.`,
        [text(`${a}, ${b}, `, ...sequenceGaps(seq.slice(2), (_v, i) => [
          cd(2 * seq[i + 1], "Addiere die beiden Zahlen davor – nicht die Zahl zu sich selbst.", "Bei einer Summenfolge werden die beiden Zahlen direkt vor der Lücke addiert. Du hast eine Zahl mit sich selbst addiert.", "Addiere die Zahl direkt davor und die Zahl davor davor.", { tag: "Zahl verdoppelt", rule: sumRule, row: i, short: "Zwei verschiedene Zahlen addieren." }),
          cd(seq[i + 1] + b, "Addiere immer die beiden direkt davorstehenden Zahlen.", `Zu addieren sind immer die beiden Zahlen direkt vor der Lücke. Die zweite Startzahl ${b} gehört nur am Anfang dazu, nicht in jedem Schritt.`, "Nimm die beiden Zahlen, die unmittelbar vor der Lücke stehen.", { tag: "Startzahl festgehalten", rule: sumRule, row: i, short: "Die beiden Zahlen direkt davor addieren." }),
        ]), ", …")],
        `Welche beiden Zahlen stehen vor der ersten Lücke nach ${seq[1]}? Addiere sie.`,
        seq.slice(2).map((v, i) => `${seq[i]} + ${seq[i + 1]} = ${v}`).join("; "),
      ), sfKit("Addiere die beiden Zahlen, die direkt vor der Lücke stehen."), seq.slice(2).map((v, i) => L(`${i + 3}. Zahl`, "Addiere die beiden Zahlen direkt davor.", [`${seq[i]} + ${seq[i + 1]} = ${v}`])))],
    };
  }
  const seq = fib(randInt(rng, 1, 15), randInt(rng, 1, 15), 6);
  if (level === 2) {
    const pos = rng() < 0.6 ? 1 : pick(rng, [2, 3]);
    const parts: Inline[] = [];
    seq.forEach((v, k) => {
      if (k > 0) parts.push(", ");
      parts.push(k === pos ? num(v, { mistakes: pos === 1
        ? [cd(seq[0] + seq[2], "Rückwärts musst du subtrahieren.", "Die 3. Zahl ist die Summe der 1. und der 2. Zahl. Die 2. Zahl findest du, indem du die 1. Zahl von der 3. abziehst. Du hast addiert.", "Ziehe die 1. Zahl von der 3. Zahl ab.", { tag: "addiert statt subtrahiert", rule: sumRule, row: 1 })]
        : [cd(seq[pos - 1] + seq[pos + 1], "Die Lücke ist die Summe der beiden Zahlen davor.", "Die Zahl in der Lücke ist die Summe der beiden Zahlen davor. Du hast die Zahl davor und die Zahl danach addiert.", "Addiere die beiden Zahlen direkt vor der Lücke.", { tag: "falsche Nachbarn addiert", rule: sumRule, row: 0 })] }) : String(v));
    });
    parts.push(", …");
    return {
      intro: [text(SUM_INTRO)],
      steps: [kit(step(
        "Ergänze die fehlende Zahl.",
        [text(...parts)],
        pos === 1 ? `Zahl 3 ist ${seq[2]} mit ${seq[0]} + x = ${seq[2]}. Wie rechnest du rückwärts?` : `Addiere die beiden Zahlen vor der Lücke: ${seq[pos - 2]} und ${seq[pos - 1]}.`,
        pos === 1 ? `${seq[2]} − ${seq[0]} = ${seq[1]}` : `${seq[pos - 2]} + ${seq[pos - 1]} = ${seq[pos]}`,
      ), pos === 1 ? backKit : sfKit("Addiere die beiden Zahlen direkt vor der Lücke."), pos === 1 ? [
        L("Zusammenhang", `Die 3. Zahl ${seq[2]} ist die Summe der 1. und der 2. Zahl.`, [`${seq[0]} + ? = ${seq[2]}`]),
        L("Rückwärts rechnen", `Ziehe die 1. Zahl von der 3. Zahl ab.`, [`${seq[2]} − ${seq[0]} = ${seq[1]}`]),
      ] : [
        L("Zahlen davor", `Die Lücke ist die Summe der beiden Zahlen davor: ${seq[pos - 2]} und ${seq[pos - 1]}.`, []),
        L("Addieren", "Addiere die beiden Zahlen.", [`${seq[pos - 2]} + ${seq[pos - 1]} = ${seq[pos]}`]),
      ])],
    };
  }
  const mode = randInt(rng, 0, 2);
  if (mode === 2) {
    let a = randInt(rng, 1, 12);
    let b = randInt(rng, 1, 12);
    const s5 = fib(a, b, 5);
    [a, b] = [s5[0], s5[1]];
    const trial = fib(a, 1, 5)[4];
    return {
      intro: [text(SUM_INTRO)],
      steps: [kit({ ...step(
        "Ergänze die fehlenden Zahlen.",
        [text(`${a}, `, num(b, { mistakes: [cd(s5[4] - a, "Die 5. Zahl ist nicht einfach die Summe der 1. und 2. Zahl. Probiere eine Zahl aus und rechne weiter.", "Die 5. Zahl entsteht erst über die 3. und 4. Zahl. Sie ist nicht die Summe der beiden ersten Zahlen.", "Probiere eine Zahl für die 2. Zahl aus, rechne bis zur 5. Zahl und vergleiche mit der Vorgabe.", { tag: "Zwischenzahlen übersprungen", rule: sumRule, row: 0 })] }), ", ", num(s5[2], { mistakes: [cd(a + s5[3], "Die 3. Zahl ist die Summe der 1. und 2. Zahl.", "Die 3. Zahl entsteht aus den beiden Zahlen direkt davor, nicht aus der 1. und der 4. Zahl.", "Addiere die 1. und die 2. Zahl.", { tag: "falsche Nachbarn addiert", rule: sumRule, row: 1 })] }), ", ", num(s5[3]), `, ${s5[4]}`)],
        `Probiere eine Zahl für die zweite Zahl aus und rechne bis ${s5[4]}. Ist das Ergebnis zu groß oder zu klein?`,
        `${a}, ${b}, ${s5[2]}, ${s5[3]}, ${s5[4]} (Probe: ${s5[2]} + ${s5[3]} = ${s5[4]})`,
      ), ...(trial !== b && trial !== s5[2] && trial !== s5[3] && trial !== s5[4] ? { hintRetry: `Probiere zuerst für die zweite Zahl die 1: Dann ist die fünfte Zahl ${trial}. Ist das zu groß oder zu klein?` } : {}) }, sfKit("Probiere eine Zahl aus und rechne bis zur 5. Zahl."), [
        L("Zahl ausprobieren", "Setze für die 2. Zahl einen Wert ein und rechne bis zur 5. Zahl.", []),
        L("Anpassen", "Ist die 5. Zahl zu groß, wähle die 2. Zahl kleiner, sonst größer.", [`${a}, ${b}, ${s5[2]}, ${s5[3]}, ${s5[4]}`]),
        L("Probe", "Die 3. und 4. Zahl müssen zusammen die 5. Zahl ergeben.", [`${s5[2]} + ${s5[3]} = ${s5[4]}`]),
      ])],
    };
  }
  const known = mode === 0 ? 4 : 3;
  const hidden = seq.length - known;
  const parts: Inline[] = [];
  seq.forEach((v, k) => {
    if (k > 0) parts.push(", ");
    parts.push(k < hidden ? num(v, { mistakes: k + 2 < seq.length ? [cd(seq[k + 1] + seq[k + 2], "Rückwärts musst du subtrahieren.", "Die Zahl davor findest du, indem du die kleinere der beiden folgenden Zahlen von der größeren abziehst. Du hast addiert.", "Ziehe die Zahl direkt nach der Lücke von der Zahl danach ab.", { tag: "addiert statt subtrahiert", rule: sumRule, row: hidden - 1 - k })] : [] }) : String(v));
  });
  return {
    intro: [text(SUM_INTRO)],
    steps: [kit(step(
      "Bestimme die Startzahlen und die fehlenden Zahlen.",
      [text(...parts)],
      `Ziehe Zahl ${hidden + 1} (${fmt(seq[hidden])}) von Zahl ${hidden + 2} (${fmt(seq[hidden + 1])}) ab. Welche Zahl fehlt dann noch?`,
      range(0, hidden - 1).reverse().map((k) => `${seq[k + 2]} − ${seq[k + 1]} = ${seq[k]}`).join("; "),
    ), backKit, range(0, hidden - 1).reverse().map((k) => L(`${k + 1}. Zahl`, `Ziehe die ${k + 2}. Zahl von der ${k + 3}. Zahl ab.`, [`${seq[k + 2]} − ${seq[k + 1]} = ${seq[k]}`])))],
  };
}

function summenfolgeStartzahl(level: Level, rng: Rng): Draft {
  const b = randInt(rng, 2, 12);
  const sumRule = "In einer Summenfolge ist jede Zahl ab der dritten die Summe der beiden Zahlen direkt davor.";
  const sfKit = (next: string): Kit => ({ tag: "Summenfolge", why: "Jede Zahl ab der dritten entsteht als Summe der beiden Zahlen direkt davor.", rule: sumRule, next });
  if (level === 1) {
    const a0 = randInt(rng, 1, 9);
    const rows = [a0, a0 + 1, a0 + 2];
    return {
      intro: [text(SUM_INTRO)],
      steps: [kit(step(
        "Vervollständige die Summenfolgen.",
        [{
          t: "table",
          head: [["1. Zahl"], ["2. Zahl"], ["3. Zahl"], ["4. Zahl"], ["5. Zahl"]],
          rows: rows.map((a, index): Inline[][] => {
            const s = fib(a, b, 5);
            return [[String(a)], [String(b)], [num(s[2], { mistakes: [cd(b, "Die 3. Zahl ist die Summe der 1. und der 2. Zahl.", "Du hast die 2. Zahl noch einmal hingeschrieben. Die 3. Zahl entsteht aber, indem man die 1. und die 2. Zahl addiert.", "Addiere die 1. und die 2. Zahl dieser Zeile.", { tag: "nicht addiert", rule: sumRule, row: index })] })], [num(s[3], { mistakes: [cd(s[2] + a, "Addiere die 2. und die 3. Zahl.", "Die 4. Zahl ist die Summe der beiden Zahlen direkt davor, also der 2. und der 3. Zahl. Du hast die 1. Zahl benutzt.", "Addiere die beiden Zahlen, die direkt vor der Lücke stehen.", { tag: "falsche Nachbarn", rule: sumRule, row: index })] })], [num(s[4], { mistakes: [cd(s[3] + b, "Addiere die 3. und die 4. Zahl.", "Die 5. Zahl ist die Summe der beiden Zahlen direkt davor, also der 3. und der 4. Zahl. Du hast die 2. Zahl benutzt.", "Addiere die beiden Zahlen, die direkt vor der Lücke stehen.", { tag: "falsche Nachbarn", rule: sumRule, row: index })] })]];
          }),
        }],
        `Addiere in Zeile 1 die Zahl ${rows[0]} mit der zweiten Zahl. Welche Zahl steht dann in Spalte 3?`,
        rows.map((a) => listText(fib(a, b, 5))).join("; "),
      ), sfKit("Addiere die beiden Zahlen, die direkt vor der Lücke stehen."), rows.map((a, i) => {
        const s = fib(a, b, 5);
        return L(`Zeile ${i + 1}`, "Addiere immer die beiden Zahlen direkt davor.", [`${s[0]} + ${s[1]} = ${s[2]}`, `${s[1]} + ${s[2]} = ${s[3]}`, `${s[2]} + ${s[3]} = ${s[4]}`]);
      }))],
    };
  }
  if (level === 2) {
    const first = rng() < 0.6;
    const a = randInt(rng, 1, 6);
    const factor = first ? 2 : 3;
    const up = randInt(rng, 2, 5);
    const rowA = fib(a, b, 5);
    const rowB = first ? fib(a + 1, b, 5) : fib(a, b + 1, 5);
    const which = first ? "1. Zahl" : "2. Zahl";
    return {
      intro: [text(SUM_INTRO), { t: "table", head: [["1. Zahl"], ["2. Zahl"], ["3. Zahl"], ["4. Zahl"], ["5. Zahl"]], rows: [rowA, rowB].map((r): Inline[][] => r.map((v): Inline[] => [String(v)])) }],
      steps: [kit(step(
        `Wie verändert sich die 5. Zahl, wenn die ${which} größer wird?`,
        [
          text(`${which} um 1 größer → 5. Zahl um `, num(factor, { mistakes: [cd(1, "Vergleiche die 5. Zahl in beiden Zeilen.", `Die ${which} wird nicht nur einmal, sondern mehrfach weitergegeben: Sie steckt mehrfach in der 5. Zahl. Die 5. Zahl wächst deshalb stärker als die ${which}.`, "Ziehe in der Tabelle die 5. Zahl der ersten Zeile von der 5. Zahl der zweiten Zeile ab.", { tag: "Vergleich fehlt", rule: "Eine Änderung am Anfang wirkt sich mehrfach auf spätere Zahlen aus.", row: 0 })] }), " größer"),
          text(`${which} um ${up} größer → 5. Zahl um `, num(factor * up, { mistakes: [cd(up, `Jede Erhöhung um 1 macht die 5. Zahl um ${factor} größer.`, `Bei jeder Erhöhung um 1 wächst die 5. Zahl um ${factor}. Bei einer Erhöhung um ${up} kommt diese Wirkung ${up}-mal vor. Du hast sie nur einmal gerechnet.`, `Rechne: Zahl der Erhöhungen mal Wirkung einer Erhöhung um 1.`, { tag: "Wirkung vergessen", rule: "Jede Erhöhung um 1 wirkt sich in der 5. Zahl gleich stark aus.", row: 1 })] }), " größer"),
        ],
        "Vergleiche die 5. Zahl in beiden Zeilen der Tabelle.",
        `${rowB[4]} − ${rowA[4]} = ${factor}: Die ${which} steckt in der 5. Zahl ${first ? "zweimal" : "dreimal"} drin. Bei ${up} mehr sind es ${up} · ${factor} = ${up * factor} mehr.`,
      ), { tag: "Wirkung einer Änderung", why: "Die 5. Zahl wird aus den Zahlen davor berechnet. Die Startzahl steckt darin mehrfach.", rule: "Eine Änderung einer Startzahl wirkt sich in der 5. Zahl gleich stark aus, egal wie groß sie schon ist.", next: "Vergleiche die 5. Zahl in beiden Zeilen der Tabelle.", row: 0 }, [
        L("Zeilen vergleichen", "Vergleiche die 5. Zahl in beiden Zeilen. Nur die Startzahl unterscheidet sich.", [`${rowB[4]} − ${rowA[4]} = ${factor}`]),
        L("Auf größere Änderung übertragen", `Die ${which} steckt ${first ? "zweimal" : "dreimal"} in der 5. Zahl. Bei ${up} mehr wächst die 5. Zahl ${up}-mal so stark.`, [`${up} · ${factor} = ${up * factor}`]),
      ])],
    };
  }
  const first = rng() < 0.6;
  const a = randInt(rng, 2, 25);
  const bb = first ? b : randInt(rng, 2, 20);
  const aa = first ? a : randInt(rng, 1, 9);
  const target = 2 * aa + 3 * bb;
  const base = first ? 2 * 1 + 3 * bb : 2 * aa + 3 * 1;
  const factor = first ? 2 : 3;
  const answer = first ? aa : bb;
  const ord = first ? "1." : "2.";
  return {
    intro: [text(SUM_INTRO), text(first ? `Die 2. Zahl ist ${bb}. Die 5. Zahl soll ${target} sein.` : `Die 1. Zahl ist ${aa}. Die 5. Zahl soll ${target} sein.`)],
    steps: [
      kit(step(
        first ? "Welche 5. Zahl ergibt sich, wenn die 1. Zahl 1 ist?" : "Welche 5. Zahl ergibt sich, wenn die 2. Zahl 1 ist?",
        [text(`${listText(first ? fib(1, bb, 4) : fib(aa, 1, 4))}, `, num(base, { mistakes: [cd((first ? fib(1, bb, 4) : fib(aa, 1, 4))[3] + (first ? fib(1, bb, 4) : fib(aa, 1, 4))[1], "Addiere die beiden Zahlen direkt davor.", "Die 5. Zahl ist die Summe der 3. und der 4. Zahl. Du hast eine andere Zahl mitgenommen.", "Addiere die 3. und die 4. Zahl der Folge.", { tag: "falsche Nachbarn", rule: sumRule, row: 0 })] }))],
        `Addiere Zahl 3 und Zahl 4: ${fmt((first ? fib(1, bb, 4) : fib(aa, 1, 4))[2])} und ${fmt((first ? fib(1, bb, 4) : fib(aa, 1, 4))[3])}. Was ergibt das?`,
        listText(first ? fib(1, bb, 5) : fib(aa, 1, 5)),
      ), sfKit("Addiere die beiden Zahlen, die direkt vor der Lücke stehen."), [
        L("Folge rechnen", "Berechne die Folge mit der Startzahl 1 Schritt für Schritt.", (first ? fib(1, bb, 5) : fib(aa, 1, 5)).slice(2).map((v, i) => { const f = first ? fib(1, bb, 5) : fib(aa, 1, 5); return `${f[i]} + ${f[i + 1]} = ${v}`; })),
        L("5. Zahl", "Die letzte Zahl ist die 5. Zahl.", [`5. Zahl: ${base}`]),
      ]),
      kit({ ...step(
        `Welche ${ord} Zahl brauchst du für die 5. Zahl ${target}?`,
        [text(`${ord} Zahl: `, num(answer, { mistakes: [
          cd(target - base + 1, `Jede Erhöhung um 1 macht die 5. Zahl um ${factor} größer.`, `Die 5. Zahl wächst bei jeder Erhöhung um 1 um ${factor}. Du hast den Unterschied zur Zielzahl nicht durch ${factor} geteilt.`, `Berechne, wie viel zur Zielzahl fehlt, und teile durch ${factor}.`, { tag: "nicht geteilt", rule: "Jede Erhöhung um 1 wirkt sich in der 5. Zahl gleich stark aus.", row: 1 }),
          cd((target - base) / factor, `Denk daran, dass du bei 1 angefangen hast.`, `Die Erhöhung, die du berechnet hast, kommt zu der Startzahl 1 noch dazu. Sie ist nicht die gesuchte Zahl selbst.`, "Addiere die berechnete Erhöhung zur Startzahl 1.", { tag: "Startwert vergessen", rule: "Gesuchte Zahl = Startzahl 1 + nötige Erhöhung.", row: 2 }),
        ] }))],
        `Wie weit ist deine fünfte Zahl von ${target} entfernt? Um wie viel wächst sie bei jeder Erhöhung um 1?`,
        `${target} − ${base} = ${target - base}, ${target - base} : ${factor} = ${(target - base) / factor}, also 1 + ${(target - base) / factor} = ${answer}. Probe: ${listText(first ? fib(answer, bb, 5) : fib(aa, answer, 5))}`,
      ), ...(target - base !== answer && factor !== answer ? { hintRetry: `Rechne zuerst ${target} − ${base} = ${target - base}. Teile dann durch ${factor}.` } : {}) }, { tag: "Startzahl rückwärts", why: "Die 5. Zahl hängt so von der gesuchten Zahl ab, dass jede Erhöhung um 1 sie gleich stark verändert. Daraus lässt sich die gesuchte Zahl berechnen.", rule: "Jede Erhöhung der Startzahl um 1 verändert die 5. Zahl immer um denselben Betrag.", next: "Berechne, wie viel der Zielzahl noch fehlt, und teile durch die Wirkung einer Erhöhung um 1.", row: 1 }, [
        L("Unterschied bestimmen", `Bestimme, wie viel von ${base} bis zur Zielzahl ${target} fehlt.`, [`${target} − ${base} = ${target - base}`]),
        L("Durch die Wirkung teilen", `Jede Erhöhung um 1 macht die 5. Zahl um ${factor} größer.`, [`${target - base} : ${factor} = ${(target - base) / factor}`]),
        L("Zur Startzahl 1 addieren", "Die gesuchte Zahl ist die Startzahl 1 plus die nötige Erhöhung.", [`1 + ${(target - base) / factor} = ${answer}`, `Probe: ${listText(first ? fib(answer, bb, 5) : fib(aa, answer, 5))}`]),
      ]),
    ],
  };
}

// ===========================================================================

export const teilbarkeitBlocks: BlockDef[] = [
  block("vielfache-bestimmen", [1, 2, 3], vielfacheBestimmen),
  block("vielfache-pruefen", [1, 2, 3], vielfachePruefen),
  block("vielfache-folge-erkennen", [1, 2, 3], vielfacheFolge),
  block("vielfache-gemeinsame", [1, 2, 3], vielfacheGemeinsame),
  block("teiler-zeichen", [1, 2, 3], teilerZeichen),
  block("teiler-alle-bestimmen", [1, 2, 3], teilerAlle),
  block("teiler-primzahlen", [1, 2, 3], teilerPrimzahlen),
  block("teiler-gemeinsame", [1, 2, 3], teilerGemeinsame),
  block("teiler-aussagen", [1, 2, 3], teilerAussagen),
  block("teiler-vollkommene-zahlen", [1, 2, 3], vollkommeneZahlen),
  block("primfaktor-zerlegen", [1, 2, 3], primfaktorZerlegen),
  block("primfaktor-teiler", [1, 2, 3], primfaktorTeiler),
  block("primfaktor-produkt-quotient", [1, 2, 3], primfaktorProduktQuotient),
  block("ggt-kgv-ggt", [1, 2, 3], ggtBestimmen),
  block("ggt-kgv-kgv", [1, 2, 3], kgvBestimmen),
  block("ggt-kgv-zahlen-finden", [1, 2, 3], zahlenFinden),
  block("ggt-kgv-sachaufgaben", [1, 2, 3], sachaufgabe),
  block("teilbarkeit-endziffer", [1, 2, 3], endziffer),
  block("teilbarkeit-zahlen-bilden", [1, 2, 3], zahlenBilden),
  block("teilbarkeit-quersumme", [1, 2, 3], quersumme),
  block("teilbarkeit-ziffer-ergaenzen", [1, 2, 3], zifferErgaenzen),
  block("teilbarkeit-summenregel", [1, 2, 3], summenregel),
  block("teilbarkeit-regeln-pruefen", [1, 2, 3], regelnPruefen),
  block("teilbarkeit-4-und-9", [1, 2, 3], vierUndNeun),
  block("zahlenfolge-vorschrift-anwenden", [1, 2, 3], vorschriftAnwenden),
  block("zahlenfolge-muster-erkennen", [1, 2, 3], musterErkennen),
  block("zahlenfolge-bilderfolge", [1, 2, 3], bilderfolge),
  block("zahlenfolge-rechnung-schritt", [1, 2, 3], rechnungSchritt),
  block("zahlenfolge-dreieckszahlen", [1, 2, 3], dreieckszahlen),
  block("zahlenfolge-summenfolge-pruefen", [1, 2, 3], summenfolgePruefen),
  block("zahlenfolge-summenfolge-berechnen", [1, 2, 3], summenfolgeBerechnen),
  block("zahlenfolge-summenfolge-startzahl", [1, 2, 3], summenfolgeStartzahl),
];
