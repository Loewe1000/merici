// Kapitel 7.7–7.10: Dezimalzahlen, Vergleichen und Ordnen, abbrechende und periodische Dezimalzahlen,
// Streifzug „Unendliche Dezimalzahlen in Brüche umwandeln“, Prozente.
// Siehe docs/AUFGABEN-LEITFADEN.md. Referenz für das Format: k1-runden.ts
//
// Dezimalzahlen intern als ganze Zahl + Anzahl Nachkommastellen (util-k7b: Dec), Brüche als Zähler/Nenner.

import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { explainWorkedChunk } from "./worked-explanation";
import { decDivBuild } from "./util-f6-k4b";
import { byMethod } from "@schule/luecken/src/content/methods";
import { quota } from "./util-common";
import { choice as baseChoice, matchNode as baseMatchNode, pick, randInt, sample, sel as baseSel, shuffle, sortNode as baseSortNode, text } from "./util-k1b";
import {
  D, PLACE_LOW, PLACE_LOW_DAT, P10, STELLEN, cmpDec, cmpFr, dgap, digitGap, digitOf, dotsText, fd, fgap, fmt, fr, frDecText, frText,
  frToPer, gap, gcd, intPart, fracPart, longDivision, norm, perDigits, perText, perToFr, reduce, toDec, val,
  KB, type Dec, type Fr, type KindB, type KindBKey, type Per,
} from "./util-k7b";

type Draft = Omit<Task, "blockId" | "level" | "key">;

/** Fehlerwert einer Zahlenlücke mit Fehlerkarte; `over` ersetzt Texte der Fehlerart oder setzt die Zeile im Lösungsweg. */
type Over = Partial<KindB> & { row?: number };
const m = (value: number, message: string, kind: KindBKey, over: Over = {}): Mistake => {
  const { row, ...rest } = over;
  const c: KindB = { ...KB[kind], ...rest };
  return { value, message, why: c.why, tag: c.tag, ...(c.rule ? { rule: c.rule } : {}), next: c.next, short: c.short, ...(row !== undefined ? { row } : {}) };
};

/** Karte einer falsch gewählten Option / Paarung / eines falschen Urteils (mit eigener Kurzmeldung am Feld) */
interface OptCard extends KindB { message: string; row?: number }
const oc = (message: string, tag: string, why: string, rule: string | undefined, next: string, short: string): OptCard => ({ message, tag, why, ...(rule ? { rule } : {}), next, short });
const detail = (c: OptCard) => ({ message: c.message, why: c.why, tag: c.tag, ...(c.rule ? { rule: c.rule } : {}), next: c.next, short: c.short, ...(c.row !== undefined ? { row: c.row } : {}) });

/** Karte für eine vergessene richtige Karte bei „Wähle alle aus“ – bestätigt nichts und nennt keine Option. */
const MISS = oc(
  "Prüfe noch einmal jede Möglichkeit einzeln.", "Auswahl unvollständig",
  "Bei „Wähle alle aus“ kann mehr als eine Möglichkeit zur Aufgabe passen. Nicht jede wurde einzeln geprüft.",
  "Jede Möglichkeit wird für sich an der Aufgabe geprüft.", "Gehe alle Möglichkeiten noch einmal der Reihe nach durch.", "Nicht jede Möglichkeit wurde einzeln geprüft.",
);
type CardOf = (label: string) => OptCard;

/** Einfachauswahl: cardOf liefert zu jeder falschen Option eine gezielt geschriebene Karte. */
const choice = (rng: Rng, correct: string[], wrong: string[], cardOf: CardOf): Content => {
  const node = baseChoice(rng, correct, wrong);
  if (node.t === "choice") node.mistakes = node.options.flatMap((label, option) => (node.answer.includes(option) ? [] : [{ option, ...detail(cardOf(label)) }]));
  return node;
};

const sel = (options: string[], answer: number, cardOf: (label: string, index: number) => OptCard): SelectGap => ({
  ...baseSel(options, answer),
  mistakes: options.flatMap((label, option) => (option === answer ? [] : [{ option, ...detail(cardOf(label, option)) }])),
});

const sortNode = (rng: Rng, items: { text: string; key: number }[], ascending: boolean, direction: string): Content => {
  const node = baseSortNode(rng, items, ascending, direction);
  if (node.t !== "sort" || node.answer.length < 2) return node;
  node.mistakes = [{
    order: [...node.answer].reverse(), message: "Die Reihenfolge ist umgekehrt.", why: "Du hast die gesuchte Richtung verwechselt.", tag: "Umgekehrt sortiert",
    rule: `Ordne vom ${ascending ? "kleinsten zum größten" : "größten zum kleinsten"} Wert.`,
    next: `Suche unter allen Zahlen den ${ascending ? "kleinsten" : "größten"} Wert und lege ihn an den Anfang.`, short: `Es beginnt der ${ascending ? "kleinste" : "größte"} Wert.`,
  }];
  return node;
};

/** Zuordnung: cardOf liefert zu jedem falschen Paar die Karte; die Zeile im Lösungsweg ist die Zeile der linken Karte. */
const matchNode = (rng: Rng, pairs: { left: string; right: string }[], extraRight: string[], cardOf: (left: string, right: string) => OptCard): Content => {
  const node = baseMatchNode(rng, pairs, extraRight);
  if (node.t !== "match") return node;
  node.mistakes = node.left.flatMap((left, li) => node.right.flatMap((right, ri) => (node.answer[li] === ri ? [] : [{ left: li, right: ri, row: li, ...detail(cardOf(left, right)) }])));
  return node;
};

/** Vergleichszeichen: gewählt wird <, = oder >. Die Karte beschreibt, was das Kind getan hat – ohne die Lösung zu nennen. */
const cmpCard = (answer: string) => (label: string): OptCard => (label === "="
  ? oc("Prüfe noch einmal, ob beide Zahlen gleich groß sind.", "Gleich gewählt", "Du hast beide Zahlen für gleich groß gehalten.", "Zwei Dezimalzahlen sind nur gleich groß, wenn sie sich höchstens durch Nullen am Ende unterscheiden.", "Vergleiche von links nach rechts: Ganze, Zehntel, Hundertstel …", "Die Zahlen sind nicht gleich groß.")
  : answer === "="
    ? oc("Prüfe noch einmal, ob eine Zahl wirklich größer ist.", "Ungleich gewählt", "Du hast angenommen, dass eine der Zahlen größer ist.", "Nullen am Ende nach dem Komma ändern den Wert nicht.", "Gleiche die Stellenzahl mit Nullen an und vergleiche noch einmal.", "Beide Zahlen sind gleich groß.")
    : oc("Prüfe noch einmal, welche Zahl größer ist.", "Zeichen vertauscht", "Du hast das Zeichen in die falsche Richtung gesetzt.", "Das Zeichen öffnet sich zur größeren Zahl.", "Vergleiche von links nach rechts und richte das Zeichen nach der größeren Zahl aus.", "Das Zeichen zeigt in die falsche Richtung."));
const cmpSel = (idx: number) => sel(CMP, idx, cmpCard(CMP[idx]));

function workedTitle(expression: string, label?: string): string {
  if (label) return /^.+\s+hat\s+(?:recht|unrecht)$/iu.test(label) ? "Aussage prüfen" : `${label} berechnen`;
  if (/\s:\s/.test(expression)) return "Teilen";
  if (/\s[×*]\s/.test(expression) || /\d(?:[.,]\d+)?\s*·\s*\d(?:[.,]\d+)?/.test(expression)) return "Multiplizieren";
  if (/\s\+\s/.test(expression)) return "Zusammenzählen";
  if (/\s[−-]\s/.test(expression)) return "Unterschied berechnen";
  if (/[<>≠]/.test(expression)) return "Vergleichen";
  if (/\d+\s*\/\s*\d+/.test(expression)) return "Bruch bestimmen";
  if (expression.includes("=")) return "Gleichwertig umformen";
  return "Begründung";
}

/** Die Erklärung enthält die Zufallszahlen der konkreten Aufgabe; Gleichheitsketten werden aufgeteilt. */
function workedLines(instruction: string, hint: string, explanation: string): WorkedLine[] {
  const protectedExplanation = explanation.replace(/\bz\.\s*B\./giu, "ZZABBRZZ");
  const segments = protectedExplanation.split(/(?<=[.!?])\s+|\s*;\s*|\s*→\s*|\s+·\s+(?=[\p{Lu}][\p{L}\s-]*:\s)/u)
    .map((part) => part.replace(/ZZABBRZZ/gu, "z. B.").trim()).filter(Boolean);
  const lines: WorkedLine[] = [];
  for (const segment of segments) {
    const match = segment.match(/^([\p{L}][\p{L}\s/-]*?):\s+(.+)$/u);
    const label = match?.[1];
    const expression = match?.[2] ?? segment;
    const chain = expression.split(/\s*=\s*/).map((part) => part.trim()).filter(Boolean).filter((part, i, all) => i === 0 || part !== all[i - 1]);
    const fraction = expression.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (fraction) {
      lines.push({ title: "Bruch aufschreiben", text: `Der Zähler ${fraction[1]} zählt Teile; der Nenner ${fraction[2]} zeigt, in wie viele gleich große Teile geteilt wird.`, calc: [`${fraction[1]}/${fraction[2]}`] });
    } else if (chain.length > 2 && /\b(?:also|fehlen|damit|deshalb|daher|insgesamt|ergibt|bleiben|übrig)\b/iu.test(expression)) {
      lines.push({ title: "Zusammenhang der Rechenschritte", text: expression });
    } else if (chain.length > 2) {
      // eine Zeile je Gleichungskette, damit die Zeile eines Fehlers zur Zeile im Lösungsweg passt
      const calcs = chain.slice(0, -1).map((part, i) => `${part} = ${chain[i + 1]}`);
      const explained = calcs.map((calc) => explainWorkedChunk(calc, { instruction, hint, topic: label ?? "Dezimalzahlen" })).filter((item, i) => item !== calcs[i]);
      lines.push({ title: workedTitle(calcs[0], label), text: explained.length ? explained.join(" ") : "Rechne die Schritte nacheinander.", calc: calcs });
    } else if (/[=<>]/.test(expression) && /\d/.test(expression)) {
      const assertionName = label?.match(/^(.+?)\s+hat\s+(?:recht|unrecht)$/iu)?.[1];
      const place = expression.match(/bei den\s+([\p{L}]+)/iu)?.[1]?.replace(/n$/iu, "");
      const text = assertionName
        ? `Prüfe die Aussage von ${assertionName}${place ? ` mit dem Vergleich der ${place}` : " mit einem Stellenvergleich"}.`
        : explainWorkedChunk(expression, { instruction, hint, topic: label ?? "Dezimalzahlen" });
      lines.push({ title: workedTitle(expression, label), text, calc: [expression] });
    } else {
      lines.push({ title: workedTitle(segment), text: segment });
    }
  }
  if (lines.length === 1 && lines[0].calc?.length) lines.unshift({ title: "Vorgehen", text: hint });
  else if (lines.length === 1 && lines[0].text !== hint) lines.unshift({ title: "Prüfidee", text: hint });
  return lines.length ? lines : [{ title: "Rechenweg", text: hint }, { title: "Ergebnis", text: explanation }];
}


/** Entfernt wiederholte Glieder in Gleichungsketten („a = b = a“, „x = x“); Vergleiche und Ketten mit Doppelpunkt-Beschriftung bleiben unverändert. */
function dedupeChain(seg: string): string {
  if (/[<>≠;(]|, /.test(seg)) return seg;
  const m = seg.match(/^([\p{L}\d][^=:]*?\S:\s+)?(.+)$/u);
  if (!m) return seg;
  const label = m[1] ?? "";
  const rest = m[2];
  if (/\S: /.test(rest)) return seg;
  const parts = rest.split(" = ").map((p) => p.trim());
  if (parts.length < 2) return seg;
  // nur aufeinanderfolgende gleiche Glieder und frühere Glieder in der Mitte der Kette entfernen; nie das Endglied, nie die ganze Aussage
  const out = parts.filter((p, i) => !(i > 0 && (p === parts[i - 1] || (i < parts.length - 1 && parts.indexOf(p) < i))));
  if (out.length < 2 || out.length === parts.length) return seg;
  return label + out.join(" = ");
}
const cleanExplanation = (text: string): string => text.split("; ").map(dedupeChain).join("; ");
const cleanWorked = (lines: WorkedLine[]): WorkedLine[] => lines.map((l) => {
  if (!l.calc) return l;
  const calc = l.calc.map(dedupeChain);
  const { calc: _drop, ...rest } = l;
  return calc.length ? { ...rest, calc } : rest;
});

/** Zeile des Lösungswegs: Titel, Erklärung, Rechnung(en) */
const wk = (title: string, text: string, ...calc: string[]): WorkedLine => ({ title, text, ...(calc.length ? { calc } : {}) });

/**
 * Schritt mit Lösungsweg. Ohne `worked` wird der Lösungsweg aus der Erklärung gebildet (Zeilen getrennt durch „;“ bzw. Satzende).
 * Die Zeile jedes Fehlers im Lösungsweg (row) ist die Zeile der Textzeile bzw. Tabellenzeile, in der der Fehler steht.
 */
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintRetry?: string): Step => {
  explanation = cleanExplanation(explanation);
  const lines = cleanWorked(worked ? (worked.length >= 2 ? worked : [wk("Vorgehen", hint), ...worked]) : workedLines(instruction, hint, explanation));
  return { instruction, content: assignRows(content, lines), hint, explanation, worked: lines, ...(hintRetry ? { hintRetry } : {}) };
};

function mistakeHolders(value: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) { value.forEach((child) => mistakeHolders(child, out)); return out; }
  if (!value || typeof value !== "object") return out;
  const record = value as Record<string, unknown>;
  if (Array.isArray(record.mistakes)) for (const raw of record.mistakes) if (raw && typeof raw === "object") out.push(raw as Record<string, unknown>);
  for (const [key, child] of Object.entries(record)) if (key !== "mistakes") mistakeHolders(child, out);
  return out;
}

/**
 * Trägt bei jedem Fehler ohne eigene Zeile die passende Zeile des Lösungswegs ein: Jede Textzeile bzw. Tabellenzeile mit Fehlern
 * bildet eine Gruppe; die i-te Gruppe gehört zur i-ten Zeile (mit einer einleitenden Zeile: zur (i+1)-ten), eine einzige Gruppe zur letzten.
 */
function assignRows(content: Content[], worked: WorkedLine[]): Content[] {
  const last = Math.max(0, worked.length - 1);
  const groups: Record<string, unknown>[][] = [];
  for (const node of content) {
    if (node.t === "table") for (const row of node.rows) groups.push(mistakeHolders(row));
    else groups.push(mistakeHolders(node));
  }
  const withMistakes = groups.filter((group) => group.length);
  const lead = worked.length > 1 && (/^(Vorgehen|Prüfidee)$/.test(worked[0].title ?? "") || worked.length === withMistakes.length + 1) ? 1 : 0;
  withMistakes.forEach((group, index) => {
    const row = withMistakes.length === 1 ? last : Math.min(last, index + lead);
    for (const item of group) if (item.row === undefined) item.row = row;
  });
  return content;
}
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });

const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben"];

/** Mehrfachauswahl – auch wenn nur eine Antwort stimmt (die Anzahl soll nicht verraten werden) */
function multi(rng: Rng, correct: string[], wrong: string[], cardOf: CardOf, missRow?: number | ((label: string) => number)): Content {
  const options = shuffle(rng, [...new Set([...correct, ...wrong.filter((w) => !correct.includes(w))])]);
  const node: Content = { t: "choice", options, answer: correct.map((c) => options.indexOf(c)).sort((x, y) => x - y), multiple: true };
  node.mistakes = options.map((label, option) => ({
    option,
    ...detail(node.answer.includes(option) ? { ...MISS, ...(missRow === undefined ? {} : { row: typeof missRow === "function" ? missRow(label) : missRow }) } : cardOf(label)),
  }));
  return node;
}

const ganze = (n: number) => (n === 1 ? "1 Ganzes" : `${fmt(n)} Ganze`);
const striche = (n: number) => (n === 1 ? "1 Strich" : `${n} Striche`);

/** Vergleichszeichen */
const CMP = ["<", "=", ">"];
const cmpIdx = (c: number) => (c < 0 ? 0 : c === 0 ? 1 : 2);

/** Zufallsziffern: erste ≠ 0 (falls lead), letzte ≠ 0 (falls tail) */
function digits(rng: Rng, count: number, opts: { lead?: boolean; tail?: boolean; zeroProb?: number } = {}): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const nonZero = (i === 0 && opts.lead) || (i === count - 1 && opts.tail);
    out.push(nonZero ? randInt(rng, 1, 9) : rng() < (opts.zeroProb ?? 0.1) ? 0 : randInt(rng, 1, 9));
  }
  return out;
}

const fromDigits = (ds: number[]) => ds.reduce((a, b) => a * 10 + b, 0);

/** Dezimalzahl mit ganzem Teil int und genau d Nachkommastellen (letzte ≠ 0) */
function makeDec(rng: Rng, int: number, d: number, zeroProb = 0.1): Dec {
  const frac = fromDigits(digits(rng, d, { tail: true, zeroProb }));
  return D(int * P10(d) + frac, d);
}

const NULLEN = ["keine Null", "eine Null", "zwei Nullen", "drei Nullen", "vier Nullen"];

/** Nenner-Fehler: falsche Zehnerpotenz */
function denMistakes(x: Dec, row?: number): Mistake[] {
  const d = x.d;
  const msg = "Der Nenner passt nicht zur Stelle der letzten Ziffer.";
  return [1, 2, 3, 4].filter((k) => k !== d).map((k) => m(P10(k), msg, "nenner-zehnerpotenz", row === undefined ? {} : { row }));
}

/** Karte zu einer falsch gewählten Stelle (Zehntel, Hundertstel …): links = zu früh aufgehört, rechts = zu weit gezählt. */
const placeCard = (answerIdx: number, what: "letzte" | "unterschied"): ((label: string, index: number) => OptCard) => (_label, index) => (index < answerIdx
  ? oc(`Zähle die Stellen noch einmal von links.`, "Stelle zu früh", what === "letzte" ? "Du hast eine Stelle zu früh aufgehört zu zählen." : "Du hast eine Stelle weiter links angegeben, dort sind die Ziffern noch gleich.",
    "Nach dem Komma folgen der Reihe nach Zehntel, Hundertstel, Tausendstel. Vor dem Komma stehen Einer, Zehner, Hunderter.", what === "letzte" ? "Zähle die Ziffern nach dem Komma und schau, wo die letzte steht." : "Vergleiche die Ziffern beider Zahlen von links, bis sie sich unterscheiden.", what === "letzte" ? "Die letzte Ziffer steht weiter rechts." : "Die Zahlen unterscheiden sich erst weiter rechts.")
  : oc(`Zähle die Stellen noch einmal von links.`, "Stelle zu weit", what === "letzte" ? "Du hast eine Stelle zu weit gezählt." : "Du hast eine Stelle weiter rechts angegeben, die Zahlen unterscheiden sich schon vorher.",
    "Nach dem Komma folgen der Reihe nach Zehntel, Hundertstel, Tausendstel. Vor dem Komma stehen Einer, Zehner, Hunderter.", what === "letzte" ? "Zähle die Ziffern nach dem Komma und schau, wo die letzte steht." : "Vergleiche die Ziffern beider Zahlen von links, bis sie sich unterscheiden.", what === "letzte" ? "Die letzte Ziffer steht weiter links." : "Die Zahlen unterscheiden sich schon weiter links."));

// ===========================================================================
// 7.7 Dezimalzahlen
// ===========================================================================

// dezimal-stellenwerttafel ---------------------------------------------------

const PV_COLS = ["T", "H", "Z", "E", "z", "h", "t", "zt"];
const PV_E = 3;

/** Stellenwerttafel für x: mode "gaps" = Kind trägt ein, "show" = Ziffern stehen da */
function pvTable(x: Dec, mode: "gaps" | "show"): Content {
  const int = intPart(x);
  const intLen = int === 0 ? 1 : String(int).length;
  const start = PV_E - intLen + 1;
  const from = Math.max(0, start - 1);
  const to = PV_E + x.d;
  const row: (string | NumberGap | null)[] = [];
  for (let i = from; i <= to; i++) {
    if (i < start) { row.push(null); continue; }
    const digit = digitOf(x, PV_E - i);
    row.push(mode === "gaps" ? digitGap(digit) : String(digit));
  }
  return { t: "placevalue", columns: PV_COLS.slice(from, to + 1), rows: [row], commaAfter: PV_E - from };
}

/** Ziffern nach dem Komma als Stellenwerte: „2 Zehntel, 0 Hundertstel und 5 Tausendstel“ */
function placeWords(x: Dec): string {
  const parts: string[] = [];
  const int = intPart(x);
  parts.push(int === 1 ? "1 Ganzes" : `${fmt(int)} Ganze`);
  for (let k = 1; k <= x.d; k++) parts.push(`${digitOf(x, -k)} ${PLACE_LOW[k - 1]}`);
  return parts.slice(0, -1).join(", ") + " und " + parts[parts.length - 1];
}

/** Lücken „als (gemischter) Zehnerbruch, ohne Kürzen“ */
function zehnerbruchGaps(x: Dec, row?: number): Inline {
  const int = intPart(x);
  const f = fracPart(x);
  const over = row === undefined ? {} : { row };
  const numMistakes = int > 0 ? [m(x.n, "Die Ganzen stehen schon vor dem Bruch. In den Zähler kommen nur die Ziffern nach dem Komma.", "zaehler-ganze-doppelt", over)] : [];
  return int > 0 ? fr(fgap(f, numMistakes), fgap(P10(x.d), denMistakes(x, row)), gap(int)) : fr(fgap(f, numMistakes), fgap(P10(x.d), denMistakes(x, row)));
}

function stellenwerttafel(level: Level, rng: Rng): Draft {
  let x: Dec;
  if (level === 1) {
    x = makeDec(rng, rng() < 0.4 ? randInt(rng, 0, 9) : randInt(rng, 10, 99), 1);
  } else if (level === 2) {
    const int = pick(rng, [0, randInt(rng, 1, 9), randInt(rng, 10, 99), randInt(rng, 100, 999)]);
    x = makeDec(rng, int, pick(rng, [2, 3, 3]), 0.15);
  } else {
    // Nullen an Zwischenstellen, bis Zehntausendstel
    const d = pick(rng, [3, 4, 4]);
    const int = pick(rng, [0, randInt(rng, 1, 9), 10 * randInt(rng, 1, 9), 100 * randInt(rng, 1, 9) + randInt(rng, 1, 9)]);
    let frac: number[];
    do frac = digits(rng, d, { tail: true, zeroProb: 0.45 }); while (!frac.slice(0, -1).includes(0));
    x = D(int * P10(d) + fromDigits(frac), d);
  }
  const shown = fd(x);
  const toTable = rng() < 0.5;
  const fracName = intPart(x) > 0 ? "gemischte Zahl" : "Bruch";
  const tableHint = `Welchen Stellenwert hat die erste Ziffer nach dem Komma von ${shown}? Beginne bei der Stelle direkt vor dem Komma.`;
  const fractionExplain = `${shown} = ${intPart(x) > 0 ? fmt(intPart(x)) + " " : ""}${fracPart(x)}/${fmt(P10(x.d))}; die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}.`;
  const placeLine = wk("Stelle der letzten Ziffer", `Die letzte Ziffer von ${shown} steht bei den ${PLACE_LOW_DAT[x.d - 1]}: Der Nenner heißt genauso, hier ${fmt(P10(x.d))}.`);
  const fractionLine = wk("Als Bruch schreiben", `${intPart(x) > 0 ? "Die Ganzen bleiben vorn, " : ""}die Ziffern nach dem Komma kommen in den Zähler.`, `${shown} = ${intPart(x) > 0 ? fmt(intPart(x)) + " " : ""}${fracPart(x)}/${fmt(P10(x.d))}`);
  const fractionStep = step(
    `Schreibe ${shown} als ${fracName} mit dem Nenner 10, 100, 1000 … (ohne zu kürzen).`,
    [text(`${shown} = `, zehnerbruchGaps(x, 1))],
    `Bei welchem Stellenwert steht die letzte Ziffer von ${shown}? So heißt dann auch der Nenner.`,
    fractionExplain,
    [placeLine, fractionLine],
    `${shown} hat ${x.d} ${x.d === 1 ? "Stelle" : "Stellen"} nach dem Komma. So viele Nullen gehören in den Nenner.`,
  );
  const digitsLine = wk("Ziffern eintragen", `${shown} = ${placeWords(x)}.`);
  const commaLine = wk("Komma beachten", "Vor dem Komma stehen die Ganzen, nach dem Komma der Reihe nach Zehntel, Hundertstel, Tausendstel …");

  if (toTable) {
    const fill = step(
      `Trage ${shown} in die Stellenwerttafel ein.`,
      [pvTable(x, "gaps")],
      tableHint.replace(/\.$/, level === 3 ? ", auch Nullen bekommen ein eigenes Kästchen." : "."),
      `${shown} = ${placeWords(x)}`,
      [digitsLine, commaLine],
    );
    if (level === 2) return { steps: [step(`Trage ${shown} in die Stellenwerttafel ein. Schreibe die Zahl dann als ${fracName} (ohne zu kürzen).`, [...fill.content, text(`${shown} = `, zehnerbruchGaps(x, 2))], fill.hint, `${placeWords(x)}. ${fractionExplain}`, [digitsLine, placeLine, fractionLine], `Die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}. In den Zähler kommen alle Ziffern nach dem Komma, ohne die Ganzen.`)] };
    return { steps: [fill, fractionStep] };
  }

  // Tafel gegeben → Dezimalzahl ablesen
  const dropped = Number(String(fracPart(x)).replace(/0/g, "") || "0");
  const glued = D(intPart(x) * P10(String(dropped).length) + dropped, String(dropped).length);
  const readLines = [wk("Ziffern ablesen", `In der Tafel stehen ${placeWords(x)}.`), wk("Dezimalzahl schreiben", `Das Komma steht zwischen Einern und Zehnteln. Jede Ziffer, auch jede Null, wird abgeschrieben: ${shown}.`)];
  const readContent = [pvTable(x, "show"), text("Dezimalzahl: ", dgap(x, { mistakes: [m(val(glued), "Die Nullen nach dem Komma darfst du nicht weglassen – sie halten die Stellen frei.", "nullen-weggelassen", { row: 1 })] }))];
  const readHint = `Die Tafel hat ${x.d} ${x.d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Lies die Ziffern von links und setze das Komma zwischen Einern und Zehnteln.`;
  if (level === 2) {
    return { steps: [step(`Lies die Zahl aus der Stellenwerttafel ab. Schreibe sie als Dezimalzahl und als ${fracName} (ohne zu kürzen).`, [...readContent, text(`${intPart(x) > 0 ? "gemischte Zahl" : "Bruch"}: `, zehnerbruchGaps(x, 3))], readHint, `${shown}. ${fractionExplain}`, [...readLines, placeLine, fractionLine], `Die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}. In den Zähler kommen alle Ziffern nach dem Komma, ohne die Ganzen.`)] };
  }
  const read = step("Lies die Zahl aus der Stellenwerttafel ab. Schreibe sie als Dezimalzahl.", readContent, readHint, `${placeWords(x)} = ${shown}. Die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}.`, readLines, `In der Tafel steht die Einerziffer vor dem Komma. Danach folgen ${x.d} ${x.d === 1 ? "Stelle" : "Stellen"}, lies jede Ziffer ab, auch die Nullen.`);
  return { steps: [read, fractionStep] };
}

// dezimal-in-bruch ---------------------------------------------------------

/** Echte Teiler 1 < k < g von g */
const properDivisors = (g: number) => Array.from({ length: Math.max(0, g - 2) }, (_, i) => i + 2).filter((k) => g % k === 0 && k < g);

function reduceMistakes(f: Fr, forNum: boolean, row?: number): Mistake[] {
  const g = gcd(f.num, f.den);
  const over = row === undefined ? {} : { row };
  const out: Mistake[] = [m(forNum ? f.num : f.den, "Das ist noch nicht gekürzt. Teile Zähler und Nenner durch dieselbe Zahl.", "kuerz-nicht-gekuerzt", over)];
  for (const k of properDivisors(g)) out.push(m(forNum ? f.num / k : f.den / k, "Gut gekürzt – aber das geht noch weiter. Kürze vollständig.", "kuerz-nicht-voll", over));
  return out;
}

function dezimalInBruch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const make = (d: number): Dec => {
      if (d === 1) return D(pick(rng, [1, 3, 7, 9]), 1);
      let n: number;
      do n = randInt(rng, 1, 99); while (n % 2 === 0 || n % 5 === 0);
      return D(n, 2);
    };
    const x = make(pick(rng, [1, 2, 2]));
    let y: Dec;
    do y = make(x.d === 1 ? 2 : pick(rng, [1, 2])); while (y.n === x.n && y.d === x.d);
    const line = (z: Dec) => {
      const zeroMsg = z.n < 10 && z.d === 2 ? [m(z.n * 10, "Nach dem Komma steht zuerst eine Null: Prüfe, an welcher Stelle die Ziffer steht.", "hundertstel-als-zehntel")] : [];
      return text(`${fd(z)} = `, fr(fgap(z.n, zeroMsg), fgap(P10(z.d), denMistakes(z))));
    };
    return {
      steps: [
        step(
          `Bei welcher Stelle steht die letzte Ziffer von ${fd(x)}?`,
          [text(`Die letzte Ziffer von ${fd(x)} steht bei den `, sel(["Zehnteln", "Hundertsteln", "Tausendsteln"], x.d - 1, placeCard(x.d - 1, "letzte")), ".")],
          `Bei ${fd(x)}: Steht die letzte Ziffer bei den Zehnteln oder bei den Hundertsteln?`,
          `${fd(x)}: ${STELLEN[x.d]} nach dem Komma; die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}.`,
          [wk("Stellen zählen", `${fd(x)} hat ${STELLEN[x.d]} nach dem Komma.`), wk("Stelle der letzten Ziffer", `Die letzte Ziffer steht bei den ${PLACE_LOW_DAT[x.d - 1]}.`)],
        ),
        step(
          "Schreibe als Bruch.",
          [line(x), line(y)],
          `Bei ${fd(x)} steht die letzte Ziffer bei den ${PLACE_LOW_DAT[x.d - 1]}. Welcher Nenner gehört zu dieser Stelle?`,
          `${fd(x)} = ${x.n}/${P10(x.d)}; ${fd(y)} = ${y.n}/${P10(y.d)}`,
          [x, y].map((z) => wk("Als Bruch schreiben", `Die letzte Ziffer von ${fd(z)} steht bei den ${PLACE_LOW_DAT[z.d - 1]}: Der Nenner ist ${fmt(P10(z.d))}, im Zähler stehen alle Ziffern.`, `${fd(z)} = ${z.n}/${fmt(P10(z.d))}`)),
          `Bei ${fd(x)} ${x.d === 1 ? "steht" : "stehen"} ${x.d} ${x.d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Der Nenner bekommt ${x.d} ${x.d === 1 ? "Null" : "Nullen"}.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const int = randInt(rng, 1, 20);
    const d = pick(rng, [1, 2, 2]);
    let f: number;
    if (d === 1) f = pick(rng, [2, 4, 5, 6, 8]);
    else do f = randInt(rng, 1, 99); while (f % 10 === 0 || gcd(f, 100) === 1);
    const x = D(int * P10(d) + f, d);
    const z: Fr = { num: f, den: P10(d) };
    const r = reduce(z);
    const g = gcd(f, P10(d));
    return {
      steps: [step(
        "Schreibe als gemischte Zahl. Kürze dann vollständig.",
        [text(`${fd(x)} = `, zehnerbruchGaps(x, 0), " = ", fr(fgap(r.num, reduceMistakes(z, true, 1)), fgap(r.den, reduceMistakes(z, false, 1)), gap(int)))],
        `${fd(x)} hat ${d} ${d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Welcher Nenner gehört dazu? Die Nachkommastellen kommen in den Zähler.`,
        `${fd(x)} = ${int} ${f}/${P10(d)}; ${int} ${f}/${P10(d)} = ${int} ${r.num}/${r.den}`,
        [
          wk("Als Zehnerbruch schreiben", `Die Ganzen bleiben vorn, die Nachkommastellen ${f} kommen in den Zähler, der Nenner ist ${fmt(P10(d))}.`, `${fd(x)} = ${int} ${f}/${fmt(P10(d))}`),
          wk("Bruchteil vollständig kürzen", `${f} und ${fmt(P10(d))} sind beide durch ${g} teilbar.`, `${f}/${fmt(P10(d))} = ${r.num}/${r.den}`),
        ],
        `Der Nenner ist ${fmt(P10(d))}. Prüfe, ob sich der Bruch aus den Nachkommastellen noch kürzen lässt.`,
      )],
    };
  }
  // Stufe 3: Tausendstel, als (unechter) Bruch
  const int = pick(rng, [0, 1, 1, 2, 3]);
  let f: number;
  do f = randInt(rng, 1, 999); while (f % 10 === 0 || gcd(f, 1000) < 5);
  const x = D(int * 1000 + f, 3);
  const z: Fr = { num: x.n, den: 1000 };
  const r = reduce(z);
  const onlyFrac = reduce({ num: f, den: 1000 });
  const forgot = int > 0 ? [m(f, "Die Ganzen gehören mit in den Zähler: Rechne sie in Tausendstel um.", "zaehler-ganze-fehlen", { row: 0 })] : [];
  const forgotReduced = int > 0 ? [m(onlyFrac.num, `Du hast die Ganzen vergessen: ${fd(x)} ist größer als ${int}.`, "ganze-vergessen", { row: 1 })] : [];
  return {
    steps: [step(
      `Schreibe als ${int > 0 ? "unechten " : ""}Bruch: erst mit dem Nenner 1000, dann vollständig gekürzt.`,
      [text(`${fd(x)} = `, fr(fgap(x.n, forgot), fgap(1000, denMistakes(x, 0))), " = ", fr(fgap(r.num, [...forgotReduced, ...reduceMistakes(z, true, 1)]), fgap(r.den, reduceMistakes(z, false, 1))))],
      int > 0 ? `Wie viele Tausendstel sind ${int === 1 ? "ein Ganzes" : int + " Ganze"}?` : `Welcher Nenner gehört zu ${x.d} Stellen nach dem Komma? Durch welche Zahl kannst du dann kürzen?`,
      `${fd(x)} = ${x.n}/1000; ${x.n}/1000 = ${r.num}/${r.den}`,
      [
        wk("Mit dem Nenner 1000 schreiben", `Drei Stellen nach dem Komma: Tausendstel.${int > 0 ? " Die Ganzen werden in Tausendstel umgerechnet und dazugezählt." : ""}`, `${fd(x)} = ${x.n}/1000`),
        wk("Vollständig kürzen", `${x.n} und 1000 sind beide durch ${gcd(x.n, 1000)} teilbar.`, `${x.n}/1000 = ${r.num}/${r.den}`),
      ],
      int > 0
        ? `${int === 1 ? "Ein Ganzes" : int + " Ganze"} sind ${fmt(int * 1000)} Tausendstel. Zähle die Tausendstel nach dem Komma dazu.`
        : "Drei Stellen nach dem Komma heißen Tausendstel. Schreibe die Ziffern ohne Komma in den Zähler.",
    )],
  };
}

// dezimal-zehnerbruch ---------------------------------------------------------

function zehnerbruch(level: Level, rng: Rng): Draft {
  interface Item { num: number; den: number; whole?: number }
  const items: Item[] = [];
  const add = (item: Item) => { if (!items.some((o) => o.num === item.num && o.den === item.den && o.whole === item.whole)) items.push(item); };
  let guard = 0;
  while (items.length < 3 && guard++ < 100) {
    if (level === 1) {
      if (items.length < 2) add({ num: randInt(rng, 1, 9), den: 10 });
      else add({ num: randInt(rng, 1, 9), den: 10, whole: randInt(rng, 1, 20) });
    } else if (level === 2) {
      const kind = items.length === 0 ? "zero100" : items.length === 1 ? "t" : pick(rng, ["h", "mixed", "t"]);
      if (kind === "zero100") add({ num: randInt(rng, 1, 9), den: 100 });
      else if (kind === "h") { let a; do a = randInt(rng, 11, 99); while (a % 10 === 0); add({ num: a, den: 100 }); }
      else if (kind === "t") { const a = pick(rng, [randInt(rng, 1, 9), randInt(rng, 11, 99)]); add({ num: a % 10 === 0 ? a + 1 : a, den: 1000 }); }
      else add({ num: randInt(rng, 1, 9), den: 100, whole: randInt(rng, 1, 12) });
    } else {
      const den = pick(rng, [10, 100, 1000]);
      let a: number;
      if (den === 10) a = randInt(rng, 11, 199);
      else if (den === 100) a = pick(rng, [randInt(rng, 101, 999), 100 * randInt(rng, 1, 9) + randInt(rng, 1, 9)]);
      else a = pick(rng, [randInt(rng, 1001, 9999), 1000 * randInt(rng, 1, 9) + randInt(rng, 1, 9), 1000 * randInt(rng, 1, 5) + 10 * randInt(rng, 1, 9)]);
      if (a % 10 === 0) a += 1;
      add({ num: a, den });
    }
  }
  const asDec = (it: Item): Dec => {
    const d = String(it.den).length - 1;
    return D((it.whole ?? 0) * it.den + it.num, d);
  };
  const ordered = shuffle(rng, items);
  const lines = ordered.map((it) => {
    const x = asDec(it);
    const d = x.d;
    const mistakes: Mistake[] = [];
    // Ziffern ohne Nullen direkt hinters Komma („0,45“ statt „0,045“)
    const gl = String(x.n % P10(d));
    if (gl.length < d) mistakes.push(m(val(D(intPart(x) * P10(gl.length) + Number(gl), gl.length)), `Der Nenner ${fmt(it.den)} hat ${NULLEN[d]} → ${STELLEN[d]} nach dem Komma. Fülle vorne mit Nullen auf.`, "nullen-vorne"));
    for (const k of [1, 2, 3].filter((k) => k !== d)) mistakes.push(m(x.n / P10(k), `Der Nenner ${fmt(it.den)} hat ${NULLEN[d]} → ${STELLEN[d]} nach dem Komma.`, "stellen-nach-nullen"));
    if (!it.whole && it.num < it.den) mistakes.push(m((it.num * 10 + 1) / 10, "Der Nenner wird nicht hinter das Komma geschrieben. Der Nenner sagt nur, wie viele Stellen nach dem Komma stehen.", "nenner-hinter-komma"));
    const zeros = String(x.n).replace(/0/g, "");
    if (level === 3 && zeros !== String(x.n)) mistakes.push(m(val(D(Number(zeros), Math.max(0, zeros.length - String(intPart(x)).length))), "Die Nullen nach dem Komma darfst du nicht weglassen.", "nullen-weggelassen"));
    return text(it.whole ? fr(it.num, it.den, it.whole) : fr(it.num, it.den), " = ", dgap(x, { mistakes }));
  });
  const ex = ordered.map((it) => `${it.whole ? it.whole + " " : ""}${it.num}/${fmt(it.den)} = ${fd(asDec(it))}`).join("; ");
  const workedLines2 = ordered.map((it) => {
    const d = String(it.den).length - 1;
    const bruchStr = `${it.whole ? it.whole + " " : ""}${it.num}/${fmt(it.den)}`;
    return wk(`${bruchStr} umschreiben`, `Der Nenner ${fmt(it.den)} hat ${NULLEN[d]}: ${STELLEN[d]} nach dem Komma.${it.whole ? " Die Ganzen stehen vor dem Komma." : ""}`, `${bruchStr} = ${fd(asDec(it))}`);
  });
  const shiftRight = "Er wird 10-mal kleiner: Aus 0,2 wird 0,02.";
  const shiftBigger = "Er wird 10-mal größer: Aus 0,2 wird 2.";
  const shiftSame = "Er bleibt gleich, weil nur der Nenner geändert wird.";
  const shiftTiny = "Er wird 100-mal kleiner: Aus 0,2 wird 0,002.";
  const shiftCard = (label: string): OptCard => label === shiftBigger
    ? oc("Vergleiche die beiden Zahlen.", "Größer statt kleiner", "Wird der Nenner größer und der Zähler bleibt, wird die Zahl kleiner.", "Bei 10-mal so großem Nenner wird die Zahl 10-mal kleiner.", "Schreibe beide Brüche als Dezimalzahl und vergleiche die Stellen.", "Die Zahl wird kleiner.")
    : label === shiftSame
      ? oc("Prüfe, ob der Nenner den Wert beeinflusst.", "Gleich angenommen", "Der Nenner bestimmt mit, wie groß die Teile sind.", "Zehntel sind größer als Hundertstel.", "Vergleiche 0,2 und 0,02 Stelle für Stelle.", "Die Zahl wird kleiner.")
      : oc("Prüfe, um wie viele Stellen sich das Komma verschiebt.", "Zwei Stellen verschoben", "Der Nenner wird 10-mal größer, das Komma rückt also um eine Stelle.", "10-mal größerer Nenner: Das Komma rückt eine Stelle nach links.", "Schreibe beide Nenner als Zehnerbrüche und vergleiche.", "Das Komma rückt eine Stelle nach links.");
  const shiftStep = step(
    "Der Bruch $\\frac{2}{10}$ ist 0,2. Er wird umgeschrieben, indem der Nenner 10-mal so groß wird: $\\frac{2}{100}$. Was passiert mit dem Wert?",
    [choice(rng, [shiftRight], [shiftBigger, shiftSame, shiftTiny], shiftCard)],
    "Vergleiche 2/10 und 2/100: In wie viele Teile wird die 2 jeweils geteilt?",
    "Wird der Nenner 10-mal so groß und der Zähler bleibt, wird der Wert 10-mal kleiner: $\\frac{2}{10} = 0,2$ und $\\frac{2}{100} = 0,02$.",
    [
      wk("Nenner vergleichen", "Aus dem Nenner 10 wird der Nenner 100 – die Einteilung wird feiner.", "$\\frac{2}{10} \\to \\frac{2}{100}$"),
      wk("Wert vergleichen", "Bei 10-mal so großem Nenner rückt das Komma eine Stelle nach links.", "0,2 → 0,02"),
    ],
  );
  const first = ordered[0];
  const firstPlaces = String(first.den).length - 1;
  return {
    steps: [step(
      "Schreibe als Dezimalzahl.",
      lines,
      level === 3 ? `Nimm den ersten Bruch ${ordered[0].whole ? ordered[0].whole + " " : ""}${ordered[0].num}/${fmt(ordered[0].den)}: Welcher Teil sind die Ganzen, welcher steht nach dem Komma?` : level === 2 ? `Wie viele Stellen nach dem Komma brauchst du für den Nenner ${fmt(ordered[0].den)}?` : `Nimm den ersten Bruch ${ordered[0].num}/${ordered[0].den}: Wie viele Stellen stehen nach dem Komma?`,
      ex,
      workedLines2,
      level === 1
        ? `Der Nenner ${fmt(first.den)} hat eine Null. So viele Stellen gehören hinter das Komma.`
        : `Der erste Bruch ${first.whole ? first.whole + " " : ""}${first.num}/${fmt(first.den)} hat den Nenner ${fmt(first.den)}: also ${STELLEN[firstPlaces]} nach dem Komma.`,
    ), shiftStep],
  };
}

// dezimal-aus-bruch ---------------------------------------------------------

function ausBruch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const den = pick(rng, [2, 5, 5, 20, 25, 25, 50, 4]);
    let num: number;
    do num = randInt(rng, 1, den - 1); while (gcd(num, den) !== 1);
    const target = den <= 5 && den !== 4 ? 10 : 100;
    const k = target / den;
    const w = rng() < 0.3 ? randInt(rng, 1, 3) : 0;
    const dd = target === 10 ? 1 : 2;
    const res = D(w * P10(dd) + (num * target) / den, dd);
    const withW = (a: number | NumberGap, b: number | NumberGap) => (w ? fr(a, b, w) : fr(a, b));
    return {
      steps: [
        step(
          `Mit welcher Zahl musst du ${num}/${den} erweitern, damit der Nenner ${target} wird?`,
          [text(`${den} · `, gap(k, { mistakes: [m(target - den, `Beim Erweitern wird multipliziert, nicht addiert: ${den} · ? = ${target}.`, "erw-plus")] }), ` = ${target}`)],
          `Der Nenner ${den} soll ${target} werden: Mit welcher Zahl nimmst du ${den} mal?`,
          `${den} · ${k} = ${target}`,
        ),
        step(
          "Erweitere und schreibe als Dezimalzahl.",
          [text(withW(num, den), " = ", withW(fgap(num * k, [m(num, `Erweitere auch den Zähler: ${num} · ${k}.`, "erw-zaehler")]), target), " = ", dgap(res, { mistakes: [m(w + val(D(num, dd)), `Du hast nur den Nenner erweitert. Der Zähler muss auch mal ${k} genommen werden.`, "erw-zaehler"), m(w + num / 10, `${num}/${den} ist nicht 0,${num}: Der Nenner ${den} ist kein Zehnerbruch. Erweitere zuerst.`, "zaehler-hinter-komma")] }))],
          `Erweitere ${num}/${den} mit ${k}. Was rechnest du dann mit ${num}?`,
          `${w ? w + " " : ""}${num}/${den} = ${w ? w + " " : ""}${num * k}/${target} = ${fd(res)}`,
          undefined,
          `Der Nenner ${target} heißt ${target === 10 ? "Zehntel" : "Hundertstel"}: ${dd} ${dd === 1 ? "Stelle" : "Stellen"} nach dem Komma.`,
        ),
      ],
    };
  }
  if (level === 2) {
    // Kürzen auf einen Zehnerbruch: a/T mit dem Faktor k „aufgeblasen“
    const T = pick(rng, [10, 100, 100]);
    let a: number;
    do a = randInt(rng, 1, T - 1); while (a % 10 === 0);
    const k = pick(rng, [2, 3, 4, 3, 6, 7, 8, 9, 5]);
    const num = a * k;
    const den = T * k;
    const res = D(a, T === 10 ? 1 : 2);
    return {
      steps: [step(
        "Kürze auf einen Zehnerbruch. Schreibe dann als Dezimalzahl.",
        [text(fr(num, den), " = ", fr(fgap(a, [m(num, "Kürze Zähler und Nenner durch dieselbe Zahl.", "kuerz-nicht-gekuerzt")]), fgap(T, [m(den, "Der Nenner soll 10, 100 oder 1000 werden. Kürze.", "kuerz-nenner-zehner")])), " = ", dgap(res, { mistakes: [m(num / 10, "Erst kürzen, dann ablesen.", "erst-kuerzen")] }))],
        `Welcher Teiler von ${num} und ${den} macht aus ${den} direkt einen Zehnerbruch?`,
        `${num}/${den} = ${a}/${T}; ${a}/${T} = ${fd(res)}`,
        [
          wk("Auf einen Zehnerbruch kürzen", `Teile Zähler und Nenner durch ${k}, damit der Nenner ${fmt(T)} wird.`, `${num}/${den} = ${a}/${T}`),
          wk("Als Dezimalzahl schreiben", `Der Nenner ${fmt(T)} heißt ${T === 10 ? "Zehntel" : "Hundertstel"}: ${T === 10 ? "eine" : "zwei"} Stelle${T === 10 ? "" : "n"} nach dem Komma.`, `${a}/${T} = ${fd(res)}`),
        ],
        `Teile Zähler und Nenner durch ${k}. Aus ${den} wird dann ein Zehnerbruch.`,
      )],
    };
  }
  // Stufe 3: erst vollständig kürzen, dann auf den kleinsten Zehnerbruch erweitern
  const q = pick(rng, [2, 4, 5, 8, 20, 25, 40, 50, 4, 20, 25]);
  let p: number;
  do p = randInt(rng, 1, q - 1); while (gcd(p, q) !== 1);
  const k = pick(rng, [3, 3, 7, 9, 11, 6, 12]);
  const num = p * k;
  const den = q * k;
  const res = toDec({ num: p, den: q })!;
  const T = P10(res.d);
  const e = T / q;
  const tMistakes = [m(T * 10, "Das geht auch mit einem kleineren Zehnerbruch.", "zehnerbruch-zu-gross", { row: 1 })];
  return {
    steps: [step(
      "Kürze vollständig und erweitere dann auf einen Zehnerbruch mit möglichst kleinem Nenner. Schreibe als Dezimalzahl.",
      [text(
        fr(num, den), " = ",
        fr(fgap(p, reduceMistakes({ num, den }, true, 0)), fgap(q, reduceMistakes({ num, den }, false, 0))), " = ",
        fr(fgap(p * e, [m(p * e * 10, "Das geht auch mit einem kleineren Zehnerbruch.", "zehnerbruch-zu-gross", { row: 1 })]), fgap(T, tMistakes)), " = ",
        dgap(res, { mistakes: [m(p / 10, `${p}/${q} ist nicht 0,${p}. Erweitere zuerst auf einen Zehnerbruch.`, "zaehler-hinter-komma", { row: 2 })] }),
      )],
      `Suche einen gemeinsamen Teiler von ${num} und ${den}. Erst danach lässt sich der Nenner auf 10, 100 oder 1000 bringen.`,
      `${num}/${den} = ${p}/${q}; ${p}/${q} = ${p * e}/${T}; ${p * e}/${T} = ${fd(res)}`,
      [
        wk("Vollständig kürzen", `Teile Zähler und Nenner durch ${k}. Der Nenner ${q} lässt sich danach zu einem Zehnerbruch erweitern.`, `${num}/${den} = ${p}/${q}`),
        wk("Auf einen Zehnerbruch erweitern", `Multipliziere Zähler und Nenner mit ${e}, damit der Nenner ${fmt(T)} wird.`, `${p}/${q} = ${p * e}/${T}`),
        wk("Als Dezimalzahl schreiben", `Der Nenner ${fmt(T)} bestimmt die Stellen nach dem Komma.`, `${p * e}/${T} = ${fd(res)}`),
      ],
      `Zähler und Nenner sind beide durch ${k} teilbar. Erst danach suchst du den Zehnerbruch.`,
    )],
  };
}

// dezimal-gleiche-zahlen ---------------------------------------------------------

/** Karte zu einer falschen Paarung „Dezimalzahl ↔ Bruch“ */
const decFracCard = (left: string, right: string): OptCard => {
  const digitsOf = left.replace(",", "");
  const places = left.includes(",") ? left.split(",")[1].length : 0;
  const [rn, rd] = right.split("/");
  const rule = "Eine Stelle nach dem Komma heißt Zehntel, zwei Stellen Hundertstel, drei Stellen Tausendstel. Danach kürzt man vollständig.";
  if (/^10+$/.test(rd) && Number(rn) === Number(digitsOf) && rd.length - 1 !== places) return oc(
    "Zähle die Stellen nach dem Komma noch einmal.", "Stellenzahl falsch", "Der Nenner passt nicht zur Zahl der Stellen nach dem Komma.", rule, "Zähle die Stellen nach dem Komma und wähle dazu den Nenner.", `Zu ${left} passt der Nenner mit ${places} ${places === 1 ? "Null" : "Nullen"}.`);
  if (/^10+$/.test(rd) && rd.length - 1 === places) return oc(
    "Lies die Ziffern nach dem Komma noch einmal ab.", "Zähler passt nicht", "Die Ziffern der Dezimalzahl stehen nicht im Zähler dieses Bruchs.", rule, "Die Ziffern nach dem Komma bilden den Zähler.", `Im Zähler stehen die Ziffern von ${left}.`);
  return oc(
    "Prüfe noch einmal, ob dieser Bruch denselben Wert hat.", "Anderer Wert", "Dieser Bruch hat einen anderen Wert als die Dezimalzahl.", rule, "Schreibe die Dezimalzahl als Zehnerbruch und kürze vollständig. Vergleiche dann.", `${left} ist nicht ${right}.`);
};

function gleicheZahlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const as = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3);
    let big = randInt(rng, 11, 29);
    if (big % 10 === 0) big += 1;
    const pairs = [...as.map((a) => ({ left: fd(D(a, 1)), right: `${a}/10` })), { left: fd(D(big, 1)), right: `${big}/10` }];
    const trap = `${as[0]}/100`;
    const shown = shuffle(rng, pairs);
    return {
      steps: [step(
        "Ordne jeder Dezimalzahl den passenden Bruch zu. Ein Bruch bleibt übrig.",
        [matchNode(rng, shown, [trap], decFracCard)],
        `Nimm ${shown[0].left}: Wie viele Stellen stehen nach dem Komma?`,
        shown.map((pair) => `${pair.left} = ${pair.right}`).join("; ") + `; ${trap} = ${fd(D(as[0], 2))} passt zu keiner Zahl.`,
        [
          ...shown.map((pair) => wk("Dezimalzahl als Bruch", `Eine Stelle nach dem Komma: Der Nenner heißt Zehntel.`, `${pair.left} = ${pair.right}`)),
          wk("Übriger Bruch", `${trap} gehört zu ${fd(D(as[0], 2))} und passt zu keiner der Zahlen.`),
        ],
        `${shown[0].left}: Zähle die Stellen nach dem Komma. Bei einer Stelle heißt der Nenner Zehntel.`,
      )],
    };
  }
  if (level === 2) {
    // ähnliche Ziffern: 0,a · 0,0a · 0,ba · b,a · 0,00a
    const a = randInt(rng, 1, 9);
    let b: number;
    do b = randInt(rng, 1, 9); while (b === a);
    const forms = [
      { left: fd(D(a, 1)), right: `${a}/10` },
      { left: fd(D(a, 2)), right: `${a}/100` },
      { left: fd(D(10 * b + a, 2)), right: `${10 * b + a}/100` },
      { left: fd(D(10 * b + a, 1)), right: `${10 * b + a}/10` },
      { left: fd(D(a, 3)), right: `${a}/1000` },
      { left: fd(D(10 * b + a, 3)), right: `${10 * b + a}/1000` },
    ];
    const chosen = sample(rng, forms, 5);
    const pairs = chosen.slice(0, 4);
    return {
      steps: [step(
        "Ordne jeder Dezimalzahl den passenden Bruch zu. Ein Bruch bleibt übrig.",
        [matchNode(rng, pairs, [chosen[4].right], decFracCard)],
        `Nimm ${pairs[0].left}: Wie viele Stellen stehen nach dem Komma, auch die Nullen mitgezählt?`,
        pairs.map((pair) => `${pair.left} = ${pair.right}`).join("; "),
        pairs.map((pair) => wk("Stellen zählen", `Die Zahl der Stellen nach dem Komma bestimmt den Nenner. Die Ziffern bilden den Zähler.`, `${pair.left} = ${pair.right}`)),
        `Nimm ${pairs[0].left}: Der Nenner bekommt so viele Nullen, wie Stellen nach dem Komma stehen.`,
      )],
    };
  }
  // Stufe 3: gekürzte Brüche und ein Bild
  const pool: { dec: Dec; f: Fr }[] = [
    { dec: D(5, 1), f: { num: 1, den: 2 } }, { dec: D(25, 2), f: { num: 1, den: 4 } }, { dec: D(75, 2), f: { num: 3, den: 4 } },
    { dec: D(2, 1), f: { num: 1, den: 5 } }, { dec: D(4, 1), f: { num: 2, den: 5 } }, { dec: D(6, 1), f: { num: 3, den: 5 } },
    { dec: D(8, 1), f: { num: 4, den: 5 } }, { dec: D(125, 3), f: { num: 1, den: 8 } }, { dec: D(5, 2), f: { num: 1, den: 20 } },
    { dec: D(4, 2), f: { num: 1, den: 25 } }, { dec: D(15, 2), f: { num: 3, den: 20 } }, { dec: D(12, 2), f: { num: 3, den: 25 } },
    { dec: D(375, 3), f: { num: 3, den: 8 } }, { dec: D(2, 2), f: { num: 1, den: 50 } },
  ];
  const chosen = sample(rng, pool, 4);
  // Falle: Bruch mit denselben Ziffern wie eine Dezimalzahl (0,4 ↔ 1/4 ist falsch)
  const traps = [
    ...chosen.map((c) => ({ num: 1, den: fracPart(c.dec) })),
    ...chosen.map((c) => ({ num: fracPart(c.dec), den: 10 })),
  ].filter((t) => t.den > 1 && gcd(t.num, t.den) === 1 && !chosen.some((c) => cmpFr(c.f, t) === 0)).map(frText);
  const pairs = chosen.map((c) => ({ left: fd(c.dec), right: frText(c.f) }));
  // Bild: Rechteck aus n gleich großen Teilen, k gefärbt
  const pic = pick(rng, [
    { cols: 4, rows: 1, k: 1 }, { cols: 4, rows: 1, k: 3 }, { cols: 5, rows: 1, k: 2 }, { cols: 5, rows: 1, k: 3 }, { cols: 5, rows: 1, k: 4 },
    { cols: 4, rows: 2, k: 2 }, { cols: 4, rows: 2, k: 6 }, { cols: 5, rows: 2, k: 4 }, { cols: 5, rows: 4, k: 5 }, { cols: 5, rows: 4, k: 15 },
    { cols: 5, rows: 4, k: 3 }, { cols: 5, rows: 5, k: 3 }, { cols: 5, rows: 5, k: 7 }, { cols: 10, rows: 2, k: 5 }, { cols: 4, rows: 2, k: 1 },
  ]);
  const n = pic.cols * pic.rows;
  const f = reduce({ num: pic.k, den: n });
  const dec = toDec(f)!;
  const filled: [number, number][] = [];
  for (let i = 0; i < pic.k; i++) filled.push([i % pic.cols, Math.floor(i / pic.cols)]);
  const correct = [fd(dec), frText(f)];
  if (f.den !== P10(dec.d)) correct.push(`${dec.n}/${P10(dec.d)}`);
  const wrongs = [`1/${f.den === 4 ? 4 : n}`, fd(D(f.den, 1)), fd(D(pic.k, 1)), `${pic.k}/10`, fd(D(pic.k, 2)), `${f.num}/${f.den * 10}`, fd(D(f.num, 1))]
    .filter((w) => !correct.includes(w) && w !== frText(f));
  // Nur Ablenker, die wirklich einen anderen Wert haben
  const distinct = wrongs.filter((w) => {
    const [a, b] = w.split("/").map((s) => Number(s.replace(",", ".")));
    const v = w.includes("/") ? a / b : a;
    return Math.abs(v - val(dec)) > 1e-9;
  });
  return {
    steps: [
      step(
        "Ordne jeder Dezimalzahl den passenden gekürzten Bruch zu. Brüche bleiben übrig.",
        [matchNode(rng, pairs, sample(rng, [...new Set(traps)], 2), decFracCard)],
        `Nimm ${fd(chosen[0].dec)}: Welcher Zehnerbruch gehört dazu, und durch welche Zahl kannst du kürzen?`,
        chosen.map((c) => `${fd(c.dec)} = ${c.dec.n}/${fmt(P10(c.dec.d))} = ${frText(c.f)}`).join("; "),
        chosen.map((c) => wk("Zehnerbruch, dann kürzen", "Schreibe die Dezimalzahl als Zehnerbruch und kürze vollständig.", `${fd(c.dec)} = ${c.dec.n}/${fmt(P10(c.dec.d))}`, `${c.dec.n}/${fmt(P10(c.dec.d))} = ${frText(c.f)}`)),
        `Bei ${fd(chosen[0].dec)} ${chosen[0].dec.d === 1 ? "steht" : "stehen"} ${chosen[0].dec.d} ${chosen[0].dec.d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Der Zehnerbruch bekommt genauso viele Nullen im Nenner.`,
      ),
      step(
        "Welche Zahlen geben den gefärbten Anteil an? Wähle alle aus.",
        [{ t: "grid", cols: pic.cols, rows: pic.rows, filled }, multi(rng, correct, sample(rng, distinct, 6 - correct.length), (label) => oc(
          "Prüfe noch einmal, ob diese Angabe zum gefärbten Anteil passt.", "Anteil verwechselt", `Der Wert ${label} ist nicht so groß wie der gefärbte Anteil.`,
          "Zähle die gefärbten und alle Teile, schreibe den Bruch und wandle ihn in eine Dezimalzahl oder einen anderen Bruch um.", "Bestimme den Anteil als Bruch und vergleiche mit dieser Angabe.", `${label} ist nicht der gefärbte Anteil.`), 1)],
        `Das Rechteck hat ${pic.cols} Spalten und ${pic.rows} ${pic.rows === 1 ? "Reihe" : "Reihen"}. Wie viele Teile sind das zusammen, und wie viele davon sind gefärbt?`,
        `${pic.k} von ${n} Teilen: ${pic.k}/${n}${f.den !== n ? " = " + frText(f) : ""}${f.den !== P10(dec.d) ? ` = ${dec.n}/${P10(dec.d)}` : ""} = ${fd(dec)}`,
        [
          wk("Anteil ablesen", `Das Rechteck hat ${n} gleich große Teile, ${pic.k} davon sind gefärbt: ${pic.k}/${n}.`),
          wk("Alle Schreibweisen", "Kürze oder erweitere den Bruch und wandle ihn in eine Dezimalzahl um.", ...(f.den !== n ? [`${pic.k}/${n} = ${frText(f)}`] : []), ...(f.den !== P10(dec.d) ? [`${frText(f)} = ${dec.n}/${P10(dec.d)}`] : []), `${dec.n}/${P10(dec.d)} = ${fd(dec)}`),
        ],
        `Das Rechteck hat ${pic.cols} Spalten mit je ${pic.rows} ${pic.rows === 1 ? "Reihe" : "Reihen"}. Zusammen sind das ${n} Felder.`,
      ),
    ],
  };
}

// dezimal-nullen ---------------------------------------------------------

/** Karte zu einer Schreibweise mit veränderten Nullen: gleicher Wert, aber unnötige Null (zu viele) oder anderer Wert */
const nullenCard = (target: Dec, row?: number) => (label: string): OptCard => {
  const num = Number(label.split(" ")[0].replace(/\./g, "").replace(",", "."));
  const same = Math.abs(num - val(target)) < 1e-9;
  return {
    ...(same
      ? oc("Prüfe, ob in dieser Schreibweise noch überflüssige Nullen stehen.", "Nullen am Ende", `In ${label} stehen noch Nullen, die man am Ende nach dem Komma weglassen kann.`,
        "Nullen ganz am Ende nach dem Komma ändern den Wert nicht und dürfen wegfallen.", "Streiche Nullen am Ende nach dem Komma, bis die letzte Ziffer nicht mehr null ist.", `${label} hat noch überflüssige Nullen.`)
      : oc("Prüfe, ob diese Schreibweise denselben Wert hat.", "Null verändert den Wert", `In ${label} steht eine Null an einer Stelle, an der sie den Wert verändert, oder eine Null fehlt.`,
        "Nullen am Ende nach dem Komma ändern den Wert nicht. Nullen vor dem Komma, direkt hinter dem Komma und zwischen den Ziffern schon.", "Vergleiche Stelle für Stelle mit der gegebenen Zahl: Wo stimmen die Ziffern nicht überein?", `${label} hat einen anderen Wert.`)),
    ...(row === undefined ? {} : { row }),
  };
};

function nullen(level: Level, rng: Rng): Draft {
  const units = ["m", "km", "kg", "g", "l", "cm", ""];
  if (level === 1) {
    // Endnullen: Welche Schreibweisen bedeuten dieselbe Zahl?
    const x = makeDec(rng, randInt(rng, 0, 30), pick(rng, [1, 2]));
    const s = fd(x);
    const unit = pick(rng, units);
    const u = unit ? " " + unit : "";
    const correct = [s + "0", s + "00"].map((t) => t + u);
    const i = intPart(x);
    const f = String(fracPart(x)).padStart(x.d, "0");
    const wrong = [`${fmt(i)},0${f}`, i > 0 ? `${fmt(i)}0,${f}` : `${f},0`, `${fmt(i)},${f.split("").join("0")}`, `${fmt(i)},00${f}`, `${f}`.length === 1 ? `${fmt(i)},${f}${f}` : `${fmt(i)},${f[0]}`]
      .filter((w) => w !== s && !w.endsWith(",")).map((t) => t + u);
    return {
      steps: [step(
        `Welche Angaben sind gleich ${s}${u}? Wähle alle aus.`,
        [multi(rng, correct, sample(rng, [...new Set(wrong)].filter((w) => !correct.includes(w)), 3), nullenCard(x, 1), 0)],
        `Hänge an ${s}${u} eine oder zwei Nullen an. Welche Angaben sind so entstanden?`,
        `${s}${u} = ${correct.join(" = ")}: Nur Nullen am Ende nach dem Komma darf man anhängen oder weglassen.`,
        [
          wk("Nullen am Ende", "Nullen ganz am Ende nach dem Komma darf man anhängen oder weglassen.", `${s}${u} = ${correct.join(" = ")}`),
          wk("Andere Nullen", "Nullen direkt hinter dem Komma oder zwischen den Ziffern verändern den Wert, deshalb passen die anderen Angaben nicht."),
        ],
        `Bei ${s}${u} ${x.d === 1 ? "steht" : "stehen"} ${x.d} ${x.d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Nullen am Ende ändern daran nichts.`,
      )],
    };
  }
  if (level === 2) {
    // führende Nullen nach dem Komma: 0,008 mg – diese Nullen bleiben
    const d = pick(rng, [2, 3, 3]);
    const lead = randInt(rng, 1, d - 1);
    const sig = d - lead === 1 ? randInt(rng, 1, 9) : pick(rng, [randInt(rng, 11, 99)].map((v) => (v % 10 === 0 ? v + 1 : v)));
    const x = D(sig, d);
    const s = fd(x);
    const unit = pick(rng, ["mg", "g", "kg", "m", "km", "l", "t"]);
    const correct = [`${s}0 ${unit}`, `${s}00 ${unit}`];
    const digitsS = String(sig);
    const wrong = [`0,${digitsS} ${unit}`, `0,0${"0".repeat(d - digitsS.length)}${digitsS} ${unit}`, `0,${"0".repeat(Math.max(0, d - digitsS.length - 1))}${digitsS} ${unit}`, `${digitsS} ${unit}`, `0,${digitsS}0 ${unit}`]
      .filter((w) => !correct.includes(w) && w.split(" ")[0] !== s);
    return {
      steps: [step(
        `Welche Angaben sind gleich ${s} ${unit}? Wähle alle aus.`,
        [multi(rng, correct, sample(rng, [...new Set(wrong)], 3), nullenCard(x, 1), 0)],
        `Prüfe jede Angabe zu ${s} ${unit}: Welche Nullen halten Stellen frei, welche stehen am Ende?`,
        `${s} ${unit} = ${correct.join(" = ")}. Die Nullen vor der ${digitsS[0]} bleiben stehen, sonst wird aus ${PLACE_LOW[d - 1]}n etwas anderes.`,
        [
          wk("Nullen am Ende", "Nullen ganz am Ende nach dem Komma darf man anhängen.", `${s} ${unit} = ${correct.join(" = ")}`),
          wk("Nullen vor der ersten Ziffer", `Die Nullen direkt hinter dem Komma halten die Stellen frei. Ohne sie wird aus ${PLACE_LOW[d - 1]}n etwas anderes.`),
        ],
        `Bei ${s} ${unit} ${d === 1 ? "steht" : "stehen"} ${d} ${d === 1 ? "Stelle" : "Stellen"} nach dem Komma. Nullen ganz am Ende darfst du anhängen.`,
      )],
    };
  }
  // Stufe 3: Nullen innerhalb der Zahl unterscheiden → kürzeste Schreibweise
  const intChoices = [randInt(rng, 1, 9) * 10, randInt(rng, 1, 9) * 100 + randInt(rng, 1, 9), randInt(rng, 1, 9) * 100, randInt(rng, 1, 9), randInt(rng, 1, 9) * 10 + randInt(rng, 1, 9)];
  const int = pick(rng, intChoices);
  const d = randInt(rng, 2, 3);
  let fracDs: number[];
  do fracDs = digits(rng, d, { tail: true, zeroProb: 0.5 }); while (!fracDs.slice(0, -1).includes(0) && (!String(int).includes("0") || rng() < 0.6));
  const x = D(int * P10(d) + fromDigits(fracDs), d);
  const extra = randInt(rng, 1, 2);
  const unit = pick(rng, ["m", "kg", "km", "g", "l", "cm"]);
  const shown = `${fd(x)}${"0".repeat(extra)} ${unit}`;
  const correct = `${fd(x)} ${unit}`;
  const strip0 = (t: string) => t.replace(/0/g, "") || "0";
  const intS = String(int);
  const fracS = fracDs.join("");
  const cands = [
    `${fmt(Number(strip0(intS)))},${fracS} ${unit}`,
    `${fmt(int)},${strip0(fracS)} ${unit}`,
    `${fmt(Number(strip0(intS)))},${strip0(fracS)} ${unit}`,
    `${fd(x)}0 ${unit}`,
    `${fmt(int)}${fracS[0] === "0" ? "," + fracS.slice(1) : "," + fracS} ${unit}`,
    ...(extra === 2 ? [`${fd(x)}0 ${unit}`] : []),
  ].filter((w) => w !== correct && w !== shown);
  return {
    steps: [step(
      `Schreibe ${shown} mit möglichst wenig Nullen. Wähle aus.`,
      [choice(rng, [correct], sample(rng, [...new Set(cands)], 3), nullenCard(x, 1))],
      `Prüfe ${shown}: Welche Nullen stehen zwischen anderen Ziffern, welche ganz am Ende?`,
      `${shown} = ${correct}: Nur ${extra === 1 ? "die Null am Ende fällt" : "die Nullen am Ende fallen"} weg. ${intS.includes("0") ? `Die Null in ${fmt(int)} bleibt – sonst ändert sich der Wert. ` : ""}`.trim(),
      [
        wk("Nullen am Ende weglassen", `Nur ${extra === 1 ? "die Null" : "die Nullen"} ganz am Ende nach dem Komma ${extra === 1 ? "fällt" : "fallen"} weg.`, `${shown} = ${correct}`),
        wk("Andere Nullen behalten", `Nullen zwischen den Ziffern${intS.includes("0") ? " und die Null in " + fmt(int) : ""} halten Stellen frei und bleiben stehen.`),
      ],
    )],
  };
}

// dezimal-groessen ---------------------------------------------------------

interface SizeCtx { key: string; text: (amount: Inline[]) => Inline[]; unit: string; min?: number; max?: number }

const FRACTION_SIZES: SizeCtx[] = [
  { key: "mehl", unit: "kg", text: (a) => ["Für einen Kuchen braucht Sam ", ...a, " Mehl."], min: 0.2, max: 1.5 },
  { key: "butter", unit: "kg", text: (a) => ["Im Rezept für Kekse steht: ", ...a, " Butter."], min: 0.1, max: 0.5 },
  { key: "milch", unit: "l", text: (a) => ["Für Pfannkuchen braucht Mia ", ...a, " Milch."], min: 0.2, max: 1.5 },
  { key: "saft", unit: "l", text: (a) => ["In der Flasche sind noch ", ...a, " Apfelsaft."], max: 1.5 },
  { key: "wanderung", unit: "km", text: (a) => ["Bis zur Hütte im Harz sind es noch ", ...a, "."] },
  { key: "stoff", unit: "m", text: (a) => ["Für ihr Kostüm kauft Hanna ", ...a, " Stoff."] },
  { key: "kartoffeln", unit: "kg", text: (a) => ["Ole kauft auf dem Wochenmarkt ", ...a, " Kartoffeln."] },
  { key: "schulweg", unit: "km", text: (a) => ["Finns Schulweg ist ", ...a, " lang."] },
  { key: "hamster", unit: "kg", text: (a) => ["Der Sack Hamsterstreu wiegt ", ...a, "."] },
  { key: "band", unit: "m", text: (a) => ["Zum Basteln schneidet Lina ", ...a, " Geschenkband ab."], max: 3 },
];

const TIME_SPORTS: { key: string; text: (t: string, name: string) => string; min: number; max: number }[] = [
  { key: "100m", text: (t, n) => `${n} läuft die 100 m in ${t}.`, min: 1350, max: 1790 },
  { key: "60m", text: (t, n) => `Bei den Bundesjugendspielen läuft ${n} die 60 m in ${t}.`, min: 880, max: 1190 },
  { key: "50m-brust", text: (t, n) => `${n} schwimmt 50 m Brust in ${t}.`, min: 4200, max: 5990 },
  { key: "25m-kraul", text: (t, n) => `${n} krault 25 m in ${t}.`, min: 1800, max: 2990 },
  { key: "staffel", text: (t) => `Die 4 × 100-m-Staffel der Schule läuft ${t}.`, min: 5500, max: 6990 },
  { key: "eisschnelllauf", text: (t) => `Eine Eisschnellläuferin fährt die 500 m in ${t}.`, min: 3700, max: 3990 },
  { key: "rodeln", text: (t) => `Ein Rodler braucht für die Bahn ${t}.`, min: 4500, max: 5490 },
  { key: "sprint-profi", text: (t) => `Ein Sprinter läuft die 100 m in ${t}.`, min: 985, max: 1080 },
];

const MIO_FACTS: { key: string; text: (v: string) => string; dec: Dec }[] = [
  { key: "hannover", text: (v) => `Hannover hat etwa ${v} Einwohner.`, dec: D(54, 2) },
  { key: "braunschweig", text: (v) => `Braunschweig hat etwa ${v} Einwohner.`, dec: D(25, 2) },
  { key: "oldenburg", text: (v) => `Oldenburg hat etwa ${v} Einwohner.`, dec: D(17, 2) },
  { key: "regensburg", text: (v) => `Regensburg hat etwa ${v} Einwohner.`, dec: D(165, 3) },
  { key: "island", text: (v) => `Island hat etwa ${v} Einwohner.`, dec: D(38, 2) },
  { key: "andorra", text: (v) => `Andorra hat etwa ${v} Einwohner.`, dec: D(85, 3) },
  { key: "hamburg", text: (v) => `Hamburg hat etwa ${v} Einwohner.`, dec: D(185, 2) },
  { key: "estland", text: (v) => `Estland hat etwa ${v} Einwohner.`, dec: D(137, 2) },
  { key: "luxemburg", text: (v) => `Luxemburg hat etwa ${v} Einwohner.`, dec: D(66, 2) },
];

/** maxInt = größte Zahl ganzer Millionen, die noch realistisch ist */
const MIO_FREE: { key: string; text: (v: string) => string; maxInt: number }[] = [
  { key: "video", text: (v) => `Ein Tiervideo hat ${v} Aufrufe.`, maxInt: 9 },
  { key: "download", text: (v) => `Eine Lern-App wurde ${v}-mal heruntergeladen.`, maxInt: 9 },
  { key: "zoo", text: (v) => `Der Zoo hatte im letzten Jahr ${v} Besucher.`, maxInt: 1 },
  { key: "freizeitpark", text: (v) => `Ein Freizeitpark in der Heide hatte ${v} Gäste.`, maxInt: 1 },
  { key: "buecher", text: (v) => `Die Stadtbibliothek hat im Jahr ${v} Bücher verliehen.`, maxInt: 0 },
  { key: "bus", text: (v) => `Die Buslinie 100 hatte im Jahr ${v} Fahrgäste.`, maxInt: 5 },
];

function groessen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, FRACTION_SIZES);
    // Mengen passend zum Kontext (keine 2 3/4 kg Butter für Kekse, keine 1/10 kg Mehl für einen Kuchen)
    let f: { num: number; den: number };
    let whole: number;
    let guard = 0;
    do {
      f = pick(rng, [{ num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 4 }, { num: 1, den: 5 }, { num: 2, den: 5 }, { num: 3, den: 5 }, { num: 4, den: 5 }, { num: 3, den: 10 }, { num: 7, den: 10 }, { num: 1, den: 10 }]);
      whole = rng() < 0.4 ? randInt(rng, 1, 5) : 0;
    } while (++guard < 100 && ((ctx.min !== undefined && whole + f.num / f.den < ctx.min) || (ctx.max !== undefined && whole + f.num / f.den > ctx.max)));
    const dec = toDec(f)!;
    const T = P10(dec.d);
    const x = D(whole * T + dec.n, dec.d);
    const amount: Inline[] = whole ? [fr(f.num, f.den, whole), " " + ctx.unit] : [fr(f.num, f.den), " " + ctx.unit];
    const wrong = [m(f.num / 10 + whole, `${f.num}/${f.den} ist nicht 0,${f.num}. Bring den Bruch erst auf einen Zehnerbruch.`, "zaehler-hinter-komma"), ...(f.den < 10 ? [m(whole + f.den / 10, `Der Nenner kommt nicht hinter das Komma. Bring ${f.num}/${f.den} erst auf einen Zehnerbruch.`, "nenner-hinter-komma")] : [])];
    const decStep = step(
      "Gib die Menge als Dezimalzahl an.",
      [text(...amount, " = ", dgap(x, { unit: ctx.unit, mistakes: wrong }))],
      `Schreib ${f.num}/${f.den} als Zehnerbruch. Welche Ziffern stehen dann nach dem Komma?`,
      `${whole ? whole + " " : ""}${f.num}/${f.den} ${ctx.unit} = ${f.den !== T ? `${whole ? whole + " " : ""}${dec.n}/${T} ${ctx.unit} = ` : ""}${fd(x)} ${ctx.unit}`,
      undefined,
      f.den !== T ? `Der Zehnerbruch über ${T} hat ${T === 10 ? "eine Stelle" : "zwei Stellen"} nach dem Komma. Die Ganzen stehen davor.` : undefined,
    );
    if (f.den === T) return { context: "groesse: " + ctx.key, intro: [text(...ctx.text(amount))], steps: [decStep] };
    return {
      context: "groesse: " + ctx.key,
      intro: [text(...ctx.text(amount))],
      steps: [
        step(
          `Schreibe ${f.num}/${f.den} als Zehnerbruch.`,
          [text(fr(f.num, f.den), " = ", fr(fgap(dec.n, [m(f.num, "Erweitere auch den Zähler.", "erw-zaehler")]), T))],
          `Der Nenner ${f.den} soll ${T} werden: Mit welcher Zahl nimmst du ${f.den} mal?`,
          `${f.num}/${f.den} = ${dec.n}/${T}`,
          undefined,
          `Teile ${T} durch ${f.den}: Das ist der Erweiterungsfaktor.`,
        ),
        decStep,
      ],
    };
  }
  if (level === 2) {
    const sport = pick(rng, TIME_SPORTS);
    const name = pick(rng, NAMES);
    let t = randInt(rng, sport.min, sport.max);
    if (t % 10 === 0) t += randInt(rng, 1, 9);
    // In der Hälfte der Fälle Hundertstel < 10 (Nullenfalle)
    if (rng() < 0.5) t = Math.floor(t / 100) * 100 + randInt(rng, 1, 9);
    const time = D(t, 2);
    const s = Math.floor(t / 100);
    const h = t % 100;
    const toDecimal = rng() < 0.5;
    const variant = rng() < 0.25 ? "zehntel" : toDecimal ? "to" : "from";
    if (variant === "zehntel") {
      // Zeit mit 0 an der Hundertstelstelle: 42,90 s = 42 s + 9 Zehntel = 42 s + 90 Hundertstel
      const z = randInt(rng, 1, 9);
      const tt = D(s * 100 + z * 10, 2);
      const [a, b] = sample(rng, NAMES.filter((n) => n !== name), 2);
      // alle vier Fälle kommen vor: beide, nur der eine, nur der andere, keiner (jeder etwa ein Viertel)
      const okA = rng() < 0.5;
      const okB = rng() < 0.5;
      const claimA = okA ? `${s} Sekunden und ${z} Zehntelsekunden` : `${s} Sekunden und ${z * 10} Zehntelsekunden`;
      const claimB = okB ? `${s} Sekunden und ${z * 10} Hundertstelsekunden` : `${s} Sekunden und ${z} Hundertstelsekunden`;
      const answer = okA && okB ? "beide" : okA ? `nur ${a}` : okB ? `nur ${b}` : "keiner von beiden";
      const options = ["beide", `nur ${a}`, `nur ${b}`, "keiner von beiden"];
      const rule = "Ein Zehntel sind zehn Hundertstel. Die Null am Ende nach dem Komma ändert den Wert nicht.";
      const next = "Rechne jede Aussage einzeln nach: Wie viele Hundertstel sind ein Zehntel?";
      const truth = `${a}: ${okA ? "stimmt" : "stimmt nicht"}, ${b}: ${okB ? "stimmt" : "stimmt nicht"}.`;
      return {
        context: "zeit: " + sport.key,
        intro: [text(sport.text(fd(tt, true) + " s", name))],
        steps: [step(
          `${a} sagt: „Das sind ${claimA}.“ ${b} sagt: „Das sind ${claimB}.“ Wer hat recht?`,
          [choice(rng, [answer], options.filter((o) => o !== answer), (label) => (label === "beide"
            ? oc("Prüfe jede Aussage einzeln.", "Beide bestätigt", "Du hast beide Aussagen für richtig gehalten, aber mindestens eine stimmt nicht.", rule, next, truth)
            : label === "keiner von beiden"
              ? oc("Prüfe jede Aussage einzeln.", "Beide bezweifelt", "Du hast beide Aussagen für falsch gehalten, aber mindestens eine stimmt.", rule, next, truth)
              : oc("Prüfe jede Aussage einzeln.", "Nur eine bestätigt", `Du hast nur der Aussage von ${label.replace("nur ", "")} zugestimmt.`, rule, next, truth)))],
          `Wie viele Hundertstel sind ${z} Zehntel?`,
          `${fd(tt, true)} s: ${z} Zehntel = ${z * 10} Hundertstel; ${truth}`,
          [
            wk("Zehntel und Hundertstel", `In ${fd(tt, true)} s stehen ${z} Zehntel. Ein Zehntel sind zehn Hundertstel.`, `${z} Zehntel = ${z * 10} Hundertstel`),
            wk(`${a} prüfen`, okA ? `${a} sagt ${z} Zehntelsekunden. Das stimmt.` : `${a} sagt ${z * 10} Zehntelsekunden. Das wären ${z * 10} Zehntel, aber es sind nur ${z} Zehntel.`),
            wk(`${b} prüfen`, okB ? `${b} sagt ${z * 10} Hundertstelsekunden. Das stimmt.` : `${b} sagt ${z} Hundertstelsekunden. Das sind aber ${z * 10} Hundertstel.`),
            wk("Ergebnis", answer === "beide" ? "Beide haben recht." : answer === "keiner von beiden" ? "Keiner der beiden hat recht." : `Es hat ${answer.replace("nur ", "")} recht.`),
          ],
          `Rechne zuerst: ${z} · 10 = ${z * 10} Hundertstel. Damit prüfst du beide Aussagen.`,
        )],
      };
    }
    if (variant === "to") {
      return {
        context: "zeit: " + sport.key,
        intro: [text(sport.text(`${s} Sekunden und ${h} Hundertstelsekunden`, name))],
        steps: [step(
          "Schreibe die Zeit als Dezimalzahl in Sekunden.",
          [text(`${s} s und ${h} Hundertstel s = `, dgap(time, { unit: "s", mistakes: h < 10 ? [m(val(D(s * 10 + h, 1)), `${h} Hundertstel stehen an der zweiten Stelle nach dem Komma. Davor kommt 0 Zehntel.`, "hundertstel-zehntelstelle")] : [] }))],
          `Bei ${s} s und ${h} ${h === 1 ? "Hundertstel" : "Hundertsteln"}: An welcher Stelle nach dem Komma stehen die ${h}?`,
          `${s} s und ${h} Hundertstel = ${fd(time, true)} s`,
          [wk("Stellen zuordnen", `${s} s sind die Ganzen vor dem Komma, ${h} Hundertstel stehen an der zweiten Stelle nach dem Komma${h < 10 ? " (davor 0 Zehntel)" : ""}.`), wk("Als Dezimalzahl schreiben", `${s} s und ${h} Hundertstel schreibt man als ${fd(time, true)} s.`)],
          `${h} ${h === 1 ? "Hundertstel heißt" : "Hundertstel heißen"} ${Math.floor(h / 10)} Zehntel und ${h % 10} Hundertstel.`,
        )],
      };
    }
    return {
      context: "zeit: " + sport.key,
      intro: [text(sport.text(fd(time, true) + " s", name))],
      steps: [step(
        "Wie viele ganze Sekunden und wie viele Hundertstelsekunden sind das?",
        [text(`${fd(time, true)} s = `, gap(s, { unit: "s" }), " und ", gap(h, { unit: "Hundertstelsekunden", mistakes: h < 10 ? [m(h * 10, `Nach dem Komma steht zuerst eine 0: 0 Zehntel und ${h} Hundertstel.`, "hundertstel-zehntelstelle")] : [m(Math.floor(h / 10), "Das sind nur die Zehntel. Die Hundertstel sind beide Ziffern nach dem Komma zusammen.", "nur-zehntel")] })) ],
        `Bei ${fd(time, true)} s: Welche Ziffern stehen vor dem Komma, welche dahinter?`,
        `${fd(time, true)} s = ${s} s und ${h} Hundertstelsekunden`,
      )],
    };
  }
  // Stufe 3: Millionen mit Komma ↔ ohne Komma
  const useFact = rng() < 0.45;
  let x: Dec;
  let ctxText: (v: string) => string;
  let key: string;
  if (useFact) {
    const f = pick(rng, MIO_FACTS);
    x = f.dec; ctxText = f.text; key = f.key;
  } else {
    const f = pick(rng, MIO_FREE);
    const d = pick(rng, [1, 2, 2, 3]);
    x = makeDec(rng, pick(rng, [0, 0, randInt(rng, 0, f.maxInt)]), d, 0.25);
    ctxText = f.text; key = f.key;
  }
  const whole = x.n * P10(6 - x.d);
  const toWhole = rng() < 0.65;
  if (toWhole) {
    return {
      context: "mio: " + key,
      intro: [text(ctxText(`${fd(x)} Mio.`))],
      steps: [step(
        "Schreibe die Zahl ohne Komma.",
        [text(`${fd(x)} Mio. = `, gap(whole, { mistakes: [m(x.n * P10(3 - x.d), "Das wären nur Tausend. 1 Mio. = 1 000 000.", "mio-tausend"), m(x.n, "Setze die Ziffern an die richtigen Stellen: 1 Mio. hat 6 Nullen.", "mio-ziffern")], width: 9 }))],
        `Schreib ${fd(x)} Mio. ohne Komma: Wie viele Nullen hat 1 Mio.?`,
        `${fd(x)} Mio. = ${placeMio(x)}; ${fmt(whole)}`,
        [wk("Stellen benennen", `${fd(x)} Mio. sind ${placeMio(x)}.`), wk("Ausschreiben", "Eine Million sind 1 000 000; die Stellen nach dem Komma sind Hunderttausender, Zehntausender, Tausender.", `${fd(x)} Mio. = ${fmt(whole)}`)],
        `1 Mio. = 1 000 000. Schreibe ${fd(x)} Mio. Stelle für Stelle aus: ${placeMio(x)}.`,
      )],
    };
  }
  return {
    context: "mio: " + key,
    intro: [text(ctxText(fmt(whole)))],
    steps: [step(
      "Schreibe die Zahl in Millionen mit Komma.",
      [text(`${fmt(whole)} = `, dgap(x, { unit: "Mio." }))],
      `Bei ${fmt(whole)}: Wie viele ganze Millionen sind es, und welche Ziffern stehen danach?`,
      `${fmt(whole)}; ${placeMio(x)}; ${fd(x)} Mio.`,
      [wk("In Millionen zerlegen", `${fmt(whole)} sind ${placeMio(x)}.`), wk("Mit Komma schreiben", "Die ganzen Millionen stehen vor dem Komma, Hunderttausender, Zehntausender und Tausender dahinter.", `${fmt(whole)} = ${fd(x)} Mio.`)],
      `${fmt(whole)} hat ${intPart(x)} ${intPart(x) === 1 ? "ganze Million" : "ganze Millionen"}. Der Rest kommt nach dem Komma.`,
    )],
  };
}

/** 0,085 Mio. → „0 Mio. + 0 HT + 8 ZT + 5 T“ */
function placeMio(x: Dec): string {
  const names = ["Hunderttausender", "Zehntausender", "Tausender"];
  const parts = [`${intPart(x)} ${intPart(x) === 1 ? "Million" : "Millionen"}`];
  for (let k = 1; k <= x.d; k++) parts.push(`${digitOf(x, -k)} ${names[k - 1]}`);
  return parts.join(" + ");
}

// ===========================================================================
// 7.8 Dezimalzahlen vergleichen und ordnen
// ===========================================================================

/** gleiche Stellenzahl: beide auf d Stellen gebracht */
const scaled = (x: Dec, d: number) => x.n * P10(d - x.d);

/** erste Stelle (Name), an der sich a und b unterscheiden */
function firstDiff(a: Dec, b: Dec): { name: string; index: number } {
  const names = ["Hunderter", "Zehner", "Einer", ...PLACE_LOW];
  for (let e = 2; e >= -4; e--) if (digitOf(a, e) !== digitOf(b, e)) return { name: names[2 - e], index: 2 - e };
  return { name: "keiner Stelle", index: -1 };
}

// dezimal-vergleich-zeichen ---------------------------------------------------

function comparePair(level: 1 | 2, rng: Rng): { a: Dec; b: Dec; aText: string; bText: string } {
  if (level === 1) {
    const d = pick(rng, [1, 2]);
    const a = makeDec(rng, randInt(rng, 0, 20), d);
    let b: Dec;
    if (rng() < 0.4) b = D(a.n + pick(rng, [-1, 1]) * P10(d) * randInt(rng, 1, 2), d);
    else {
      // gleiche Einer, andere Zehntel
      const t = digitOf(a, -1);
      let t2: number;
      do t2 = randInt(rng, 0, 9); while (t2 === t);
      b = D(a.n + (t2 - t) * P10(d - 1) + (d === 2 ? randInt(rng, -3, 3) : 0), d);
      if (b.n % 10 === 0 && d === 2) b = D(b.n + 1, d);
    }
    if (b.n <= 0) b = D(a.n + P10(d), d);
    return { a, b, aText: fd(a, true), bText: fd(b, true) };
  }
  const i = randInt(rng, 0, 9);
  const kind = pick(rng, ["kurz-groesser", "lang-kleiner", "verlaengert", "gleich", "kurz-groesser"]);
  if (kind === "kurz-groesser") {
    // 0,5 > 0,45 (obwohl 45 > 5)
    const t = randInt(rng, 2, 9);
    const b = D(i * 100 + (t - 1) * 10 + randInt(rng, t, 9), 2);
    return { a: D(i * 10 + t, 1), b, aText: fd(D(i * 10 + t, 1)), bText: fd(b) };
  }
  if (kind === "lang-kleiner") {
    // 3,138 < 3,14 (obwohl 138 > 14)
    const t = randInt(rng, 0, 9);
    const h = randInt(rng, 2, 9);
    const a = D(i * 1000 + t * 100 + (h - 1) * 10 + randInt(rng, 1, 9), 3);
    const b = D(i * 100 + t * 10 + h, 2);
    return { a, b, aText: fd(a), bText: fd(b) };
  }
  if (kind === "verlaengert") {
    const b = makeDec(rng, i, 2);
    const a = D(b.n * 10 + randInt(rng, 1, 9), 3);
    return { a, b, aText: fd(a), bText: fd(b) };
  }
  const a = makeDec(rng, i, pick(rng, [1, 2]));
  const zeros = randInt(rng, 1, 2);
  return { a, b: a, aText: fd(a), bText: fd(a) + "0".repeat(zeros) };
}

const FRAC_POOL: Fr[] = [
  { num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 4 }, { num: 1, den: 5 }, { num: 2, den: 5 }, { num: 3, den: 5 }, { num: 4, den: 5 },
  { num: 1, den: 8 }, { num: 3, den: 8 }, { num: 3, den: 20 }, { num: 7, den: 20 }, { num: 9, den: 25 }, { num: 3, den: 10 }, { num: 7, den: 10 },
];

function vergleichZeichen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Dezimalzahl gegen Bruch
    const rows: { parts: Inline[]; c: number; fraction: Fr; decimal: Dec; value: Dec; left: boolean }[] = [];
    const used = new Set<string>();
    while (rows.length < 3) {
      const f = pick(rng, FRAC_POOL);
      const dec = toDec(f)!;
      const kind = pick(rng, ["gleich", "nah", "falle", "nah"]);
      let x: Dec;
      if (kind === "gleich") x = rng() < 0.5 ? dec : D(dec.n * 10, dec.d + 1);
      else if (kind === "falle") x = f.den < 10 ? D(f.den, 1) : D(f.num, f.num < 10 ? 1 : 2); // 1/4 ↔ 0,4 · 7/20 ↔ 0,7
      else if (dec.d >= 3) x = norm(D(dec.n + pick(rng, [-1, 1]) * randInt(rng, 1, 9), dec.d));
      else x = D(dec.n * 10 + pick(rng, [-1, 1]) * randInt(rng, 1, 9), dec.d + 1);
      if (x.n <= 0) continue;
      const c = Math.sign(x.n * f.den - f.num * P10(x.d));
      const key = fd(x) + frText(f);
      if (used.has(key)) continue;
      used.add(key);
      const left = rng() < 0.5;
      const parts: Inline[] = left ? [fd(x, true) + " ", cmpSel(cmpIdx(c)), " ", fr(f.num, f.den)] : [fr(f.num, f.den), " ", cmpSel(cmpIdx(-c)), " " + fd(x, true)];
      rows.push({ parts, c, fraction: f, decimal: dec, value: x, left });
    }
    const comparisons = rows.map((row) => {
      const comparison = row.left
        ? `${fd(row.value, true)} ${CMP[cmpIdx(row.c)]} ${fd(row.decimal)}`
        : `${fd(row.decimal)} ${CMP[cmpIdx(-row.c)]} ${fd(row.value, true)}`;
      return {
        conversion: `${frText(row.fraction)} = ${fd(row.decimal)}`,
        comparison,
        parts: row.parts,
      };
    });
    const comparisonWorked: WorkedLine[] = comparisons.flatMap((row) => {
      const [l, r] = row.comparison.split(/\s[<>=]\s/);
      return [
        { title: "Bruch umwandeln", text: "Schreibe den Bruch als Dezimalzahl mit gleichwertigem Wert.", calc: [row.conversion] },
        l === r
          ? { title: "Vergleichen", text: `Beide Zahlen sind ${l}: Sie sind gleich groß.` }
          : { title: "Vergleichen", text: "Vergleiche die Ganzen und dann die Dezimalstellen von links nach rechts.", calc: [row.comparison] },
      ];
    });
    const comparisonStep = step(
      "Setze <, > oder = ein.",
      comparisons.map((row) => text(...row.parts)),
      `Wandle ${frText(rows[0].fraction)} in eine Dezimalzahl um. Welche Stellen vergleichst du dann mit ${fd(rows[0].value, true)}?`,
      comparisons.map((row) => `${row.conversion}; ${row.comparison}`).join("; "),
      undefined,
      `Wandle zuerst ${frText(rows[0].fraction)} um: ${fd(rows[0].decimal)}. Vergleiche das dann mit ${fd(rows[0].value, true)} Stelle für Stelle.`,
    );
    comparisonStep.worked = comparisonWorked;
    comparisonStep.content.forEach((node, index) => setMistakeRows(node, index * 2 + 1));
    return {
      steps: [comparisonStep],
    };
  }
  const pairs: ReturnType<typeof comparePair>[] = [];
  let guard = 0;
  while (pairs.length < 3 && guard++ < 50) {
    const p = comparePair(level as 1 | 2, rng);
    if (!pairs.some((q) => q.aText === p.aText && q.bText === p.bText)) pairs.push(p);
  }
  const line = (p: ReturnType<typeof comparePair>) => text(p.aText + " ", cmpSel(cmpIdx(cmpDec(p.a, p.b))), " " + p.bText);
  const why = (p: ReturnType<typeof comparePair>) => {
    const c = cmpDec(p.a, p.b);
    if (c === 0) return `${p.aText} = ${p.bText} (Nullen am Ende ändern nichts)`;
    const diff = firstDiff(p.a, p.b);
    return `${p.aText} ${CMP[cmpIdx(c)]} ${p.bText} (${diff.name}: ${digitOf(p.a, 2 - diff.index)} ${CMP[cmpIdx(c)]} ${digitOf(p.b, 2 - diff.index)})`;
  };
  const hint = level === 1 ? `Bei ${pairs[0].aText} und ${pairs[0].bText}: An welcher Stelle unterscheiden sie sich zuerst?` : `Hänge an ${pairs[0].aText} und ${pairs[0].bText} Nullen an, bis beide gleich viele Stellen haben. Was vergleichst du dann?`;
  const comparisonWorked: WorkedLine[] = pairs.map((p) => {
    const d = Math.max(p.a.d, p.b.d);
    const aScaled = level === 2 ? fd(D(scaled(p.a, d), d), true) : p.aText;
    const bScaled = level === 2 ? fd(D(scaled(p.b, d), d), true) : p.bText;
    // gleicher Text nach dem Angleichen: die ursprüngliche Schreibweise zeigen (z. B. 2,28 = 2,280)
    const [aText, bText] = aScaled === bScaled ? [p.aText, p.bText] : [aScaled, bScaled];
    const relation = CMP[cmpIdx(cmpDec(p.a, p.b))];
    return {
      title: "Vergleichen",
      text: level === 2 ? "Gleiche die Nachkommastellen gedanklich mit Nullen an und vergleiche von links." : "Vergleiche die Einer und danach die Nachkommastellen von links nach rechts.",
      calc: [`${aText} ${relation} ${bText}`],
    };
  });
  const d0 = Math.max(pairs[0].a.d, pairs[0].b.d);
  const a0 = fd(D(scaled(pairs[0].a, d0), d0), true);
  const b0 = fd(D(scaled(pairs[0].b, d0), d0), true);
  const comparisonStep = step("Setze <, > oder = ein.", pairs.map(line), hint, pairs.map(why).join("; "), undefined,
    level === 1
      ? intPart(pairs[0].a) === intPart(pairs[0].b)
        ? `Die Ganzen von ${pairs[0].aText} und ${pairs[0].bText} sind beide ${intPart(pairs[0].a)}. Vergleiche jetzt die Zehntel.`
        : `Die Ganzen von ${pairs[0].aText} und ${pairs[0].bText} sind ${intPart(pairs[0].a)} und ${intPart(pairs[0].b)}. Sie entscheiden hier schon.`
      : `Mit Nullen: ${a0} und ${b0}. Jetzt entscheidet die erste Stelle, in der sie sich unterscheiden.`);
  comparisonStep.worked = comparisonWorked;
  comparisonStep.content.forEach((node, index) => setMistakeRows(node, index));
  if (level === 2) return { steps: [comparisonStep] };
  const first = pairs[0];
  const diff = firstDiff(first.a, first.b);
  return {
    steps: [
      step(
        `An welcher Stelle unterscheiden sich ${first.aText} und ${first.bText} zuerst?`,
        [text(`${first.aText} und ${first.bText} unterscheiden sich zuerst bei den `, sel(["Zehnern", "Einern", "Zehnteln", "Hundertsteln"], diff.index - 1, placeCard(diff.index - 1, "unterschied")), ".")],
        `Vergleiche ${first.aText} und ${first.bText} von links, Stelle für Stelle. Wo steht zum ersten Mal eine andere Ziffer?`,
        `Zuerst verschieden: ${diff.name} (${digitOf(first.a, 2 - diff.index)} und ${digitOf(first.b, 2 - diff.index)}).`,
        undefined,
      ),
      comparisonStep,
    ],
  };
}

/** Verknüpft jede Auswahlzeile mit ihrer passenden Vergleichszeile im Lösungsweg. */
function setMistakeRows(node: unknown, row: number): void {
  if (Array.isArray(node)) { node.forEach((child) => setMistakeRows(child, row)); return; }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  if (Array.isArray(record.mistakes)) {
    record.mistakes = record.mistakes.map((raw) => raw && typeof raw === "object" ? { ...raw, row } : raw);
  }
  for (const [key, child] of Object.entries(record)) if (key !== "mistakes") setMistakeRows(child, row);
}

// dezimal-vergleich-ordnen ---------------------------------------------------------

interface OrderCtx { key: string; intro: string; unit: string; d: number; min: number; max: number; keepZeros?: boolean; ascending: boolean; direction: string }

const ORDER_CTX: OrderCtx[] = [
  { key: "200m", intro: "Beim 200-m-Lauf wurden diese Zeiten gemessen.", unit: "s", d: 2, min: 2290, max: 2410, keepZeros: true, ascending: true, direction: "die schnellste Zeit zuerst" },
  { key: "schwimmen", intro: "Beim 50-m-Freistil im Schwimmverein wurden diese Zeiten gestoppt.", unit: "s", d: 2, min: 3400, max: 3700, keepZeros: true, ascending: true, direction: "die schnellste Zeit zuerst" },
  { key: "weitsprung", intro: "Beim Weitsprung der 5. Klassen wurden diese Weiten gemessen.", unit: "m", d: 2, min: 280, max: 360, keepZeros: true, ascending: false, direction: "die größte Weite zuerst" },
  { key: "eis", intro: "In der Eisdiele kosten die Becher so viel:", unit: "€", d: 2, min: 250, max: 690, keepZeros: true, ascending: true, direction: "der günstigste zuerst" },
  { key: "kuerbis", intro: "Beim Kürbisfest werden Kürbisse gewogen.", unit: "kg", d: 1, min: 51, max: 99, ascending: false, direction: "der schwerste zuerst" },
  { key: "groesse", intro: "In der Basketball-AG wird die Körpergröße gemessen.", unit: "m", d: 2, min: 138, max: 162, keepZeros: true, ascending: false, direction: "die größte zuerst" },
  { key: "regen", intro: "An der Nordsee wurde an vier Tagen die Regenmenge gemessen.", unit: "mm", d: 1, min: 11, max: 49, ascending: true, direction: "die kleinste Menge zuerst" },
  { key: "hamster", intro: "Die Hamster der Klasse 5a wurden gewogen.", unit: "kg", d: 3, min: 95, max: 180, ascending: true, direction: "der leichteste zuerst" },
];

function vergleichOrdnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = rng() < 0.75 ? pick(rng, ORDER_CTX) : null;
    const d = ctx ? ctx.d : pick(rng, [1, 2]);
    const values = new Set<number>();
    const base = ctx ? 0 : randInt(rng, 0, 9) * P10(d);
    while (values.size < 4) {
      let v = ctx ? randInt(rng, ctx.min, ctx.max) : base + randInt(rng, 1, 2 * P10(d) - 1);
      if (!ctx?.keepZeros && v % 10 === 0) v += 1;
      values.add(v);
    }
    const items = [...values].map((v) => ({ text: fd(D(v, d), ctx?.keepZeros) + (ctx ? " " + ctx.unit : ""), key: v }));
    const asc = ctx ? ctx.ascending : true;
    const sorted = [...items].sort((a, b) => (asc ? a.key - b.key : b.key - a.key));
    const wholeOf = (it: { key: number }) => Math.floor(it.key / P10(d));
    return {
      context: ctx ? "ordnen: " + ctx.key : undefined,
      intro: ctx ? [text(ctx.intro)] : undefined,
      steps: [step(
        ctx ? "Ordne der Größe nach." : "Ordne die Zahlen der Größe nach.",
        [sortNode(rng, items, asc, ctx ? ctx.direction : "die kleinste zuerst")],
        `Vergleiche ${items[0].text} und ${items[1].text}: Sind die Ganzen gleich?`,
        sorted.map((i) => i.text).join(asc ? " < " : " > "),
        [wk("Stelle für Stelle vergleichen", "Vergleiche zuerst die Ganzen, dann die Zehntel, dann die Hundertstel."), wk("Ordnen", ctx ? `Beginne so: ${ctx.direction}.` : "Beginne mit der kleinsten Zahl.", sorted.map((i) => i.text).join(asc ? " < " : " > "))],
        wholeOf(items[0]) === wholeOf(items[1])
          ? `Die Ganzen von ${items[0].text} und ${items[1].text} sind gleich. Vergleiche deshalb die Zehntel: ${Math.floor(items[0].key / P10(d - 1)) % 10} und ${Math.floor(items[1].key / P10(d - 1)) % 10}.`
          : `Die Ganzen von ${items[0].text} und ${items[1].text} sind ${wholeOf(items[0])} und ${wholeOf(items[1])}. Sie sind verschieden, also entscheiden schon die Ganzen.`,
      )],
    };
  }
  if (level === 2) {
    // verschieden viele Nachkommastellen, ähnliche Ziffern (4,39; 4,3; 4,387; 4,388)
    const i = randInt(rng, 0, 20);
    const t = randInt(rng, 1, 8);
    const pool = new Map<number, string>();
    const addV = (n: number, d: number) => { const x = norm(D(n, d)); const key = scaled(x, 3); if (!pool.has(key)) pool.set(key, fd(x)); };
    addV(i * 10 + t, 1);
    addV(i * 100 + t * 10 + randInt(rng, 1, 9), 2);
    addV(i * 1000 + t * 100 + randInt(rng, 11, 99), 3);
    addV(i * 100 + (t + 1) * 10 + randInt(rng, 0, 9), 2);
    addV(i * 1000 + t * 100 + randInt(rng, 1, 9), 3);
    addV(i * 10 + t + 1, 1);
    const entries = sample(rng, [...pool.entries()], Math.min(5, pool.size));
    const items = entries.map(([key, label]) => ({ text: label, key }));
    const asc = rng() < 0.7;
    const sorted = [...items].sort((a, b) => (asc ? a.key - b.key : b.key - a.key));
    return {
      steps: [step(
        "Ordne die Zahlen der Größe nach.",
        [sortNode(rng, items, asc, asc ? "die kleinste zuerst" : "die größte zuerst")],
        `Hänge an alle ${items.length} Zahlen Nullen an, bis sie drei Stellen nach dem Komma haben. Welche zwei vergleichst du zuerst?`,
        sorted.map((it) => it.text).join(asc ? " < " : " > ") + "; mit Nullen: " + sorted.map((it) => fd(D(it.key, 3), true)).join(", "),
        [
          wk("Nullen anhängen", "Hänge Nullen an, bis alle Zahlen gleich viele Stellen nach dem Komma haben.", ...sorted.map((it) => `${it.text} = ${fd(D(it.key, 3), true)}`)),
          wk("Ordnen", `Vergleiche die Zahlen Stelle für Stelle und beginne mit ${asc ? "der kleinsten" : "der größten"}.`, sorted.map((it) => it.text).join(asc ? " < " : " > ")),
        ],
        `Mit Nullen: ${fd(D(items[0].key, 3), true)} und ${fd(D(items[1].key, 3), true)}. Jetzt entscheidet die erste Stelle, in der sie sich unterscheiden.`,
      )],
    };
  }
  // Stufe 3: Größen mit verschiedenen Einheiten
  const kind = pick(rng, ["vol", "len", "mass"] as const);
  type Q = { v: number; text: string };
  const qs: Q[] = [];
  const seen = new Set<number>();
  const push = (v: number, t: string) => { if (!seen.has(v)) { seen.add(v); qs.push({ v, text: t }); } };
  let guard = 0;
  let ctxKey = "";
  let intro = "";
  const variants = {
    vol: [
      { key: "getraenke", intro: "Für das Klassenfest stehen Getränke bereit.", values: [200, 250, 330, 500, 700, 750, 1000, 1500, 2000, 280] },
      { key: "kueche", intro: "In der Küche stehen Gefäße mit Wasser.", values: [100, 150, 200, 250, 300, 400, 750, 1250, 1800, 2500] },
      { key: "aquarium", intro: "Die Klasse füllt Gläser und Eimer für das Schulaquarium.", values: [350, 600, 900, 1200, 2500, 5000, 8000, 10000, 450, 1750] },
    ],
    len: [
      { key: "wege", intro: "Die Wege auf der Klassenfahrt im Harz sind unterschiedlich lang.", values: [450, 800, 1200, 1250, 1500, 2050, 2500, 950, 1050, 3000] },
      { key: "sportfest", intro: "Beim Sportfest gibt es verschieden lange Laufstrecken.", values: [50, 75, 400, 800, 1000, 1500, 2000, 3000, 5000, 600] },
      { key: "radtour", intro: "Auf der Radtour durch die Heide gibt es mehrere Abschnitte.", values: [1500, 2250, 3800, 4200, 900, 6500, 7050, 2800, 3080, 750] },
    ],
    mass: [
      { key: "einkauf", intro: "Im Einkaufswagen liegen diese Waren.", values: [125, 250, 400, 500, 750, 1000, 1250, 1500, 2500, 80] },
      { key: "haustiere", intro: "Beim Tierarzt werden Haustiere gewogen.", values: [35, 120, 900, 1100, 2100, 3500, 4250, 850, 1800, 5400] },
      { key: "backen", intro: "Für das Backen liegen diese Zutaten bereit.", values: [20, 75, 125, 200, 250, 500, 1000, 375, 150, 1500] },
    ],
  }[kind];
  const variant = pick(rng, variants);
  ctxKey = variant.key;
  intro = variant.intro;
  const [smallU, bigU] = { vol: ["ml", "l"], len: ["m", "km"], mass: ["g", "kg"] }[kind];
  while (qs.length < 5 && guard++ < 100) {
    const v = pick(rng, variant.values);
    if (rng() < 0.5) push(v, `${fmt(v)} ${smallU}`); else push(v, `${fd(D(v, 3))} ${bigU}`);
  }
  // mindestens zwei verschiedene Einheiten
  const unitsUsed = new Set(qs.map((q) => q.text.split(" ")[1]));
  if (unitsUsed.size < 2) {
    const q0 = qs[0];
    const big = { ml: "l", m: "km", g: "kg" }[q0.text.split(" ")[1]] ;
    q0.text = big ? `${fd(D(q0.v, 3))} ${big}` : `${fmt(q0.v)} ${{ l: "ml", km: "m", kg: "g" }[q0.text.split(" ")[1]]}`;
  }
  const items = qs.map((q) => ({ text: q.text, key: q.v }));
  const sorted = [...items].sort((a, b) => a.key - b.key);
  const small = { vol: "ml", len: "m", mass: "g" }[kind];
  const convert = items.find((it) => !it.text.endsWith(" " + small)) ?? items[0];
  return {
    context: "einheiten: " + ctxKey,
    intro: [text(intro)],
    steps: [step(
      "Ordne der Größe nach.",
      [sortNode(rng, items, true, "die kleinste zuerst")],
      `Rechne ${convert.text} in ${small} um: Wie viele ${small} sind das?`,
      sorted.map((it) => `${it.text}${it.text.endsWith(" " + small) ? "" : ` = ${fmt(it.key)} ${small}`}`).join(" < "),
      [
        wk("In dieselbe Einheit umrechnen", `Rechne alles in ${small} um.`, ...sorted.filter((it) => !it.text.endsWith(" " + small)).map((it) => `${it.text} = ${fmt(it.key)} ${small}`)),
        wk("Ordnen", "Vergleiche die Zahlen in derselben Einheit und beginne mit der kleinsten.", sorted.map((it) => `${fmt(it.key)} ${small}`).join(" < ")),
      ],
      `Rechne zuerst ${convert.text} um: Das sind ${fmt(convert.key)} ${small}. Dann vergleichst du alle Angaben in ${small}.`,
    )],
  };
}

// dezimal-vergleich-nachbarzehntel ---------------------------------------------------------

function nachbarzehntel(level: Level, rng: Rng): Draft {
  let x: Dec;
  if (level === 1) {
    const i = randInt(rng, 0, 20);
    x = D(i * 100 + randInt(rng, 0, 8) * 10 + randInt(rng, 1, 9), 2);
  } else if (level === 2) {
    // Übergang über ein Ganzes (3,97) oder Zahl unter 0,1 (0,03)
    const i = randInt(rng, 0, 15);
    x = rng() < 0.75 ? D(i * 100 + 90 + randInt(rng, 1, 9), 2) : D(randInt(rng, 1, 9), 2);
  } else {
    const i = randInt(rng, 0, 20);
    const t = rng() < 0.3 ? 9 : randInt(rng, 0, 9);
    let rest = randInt(rng, 1, 99);
    if (rest % 10 === 0) rest += 1;
    x = D(i * 1000 + t * 100 + rest, 3);
  }
  const lo = D(Math.floor(x.n / P10(x.d - 1)), 1);
  const hi = D(lo.n + 1, 1);
  const loMistakes = [m(val(hi), `${fd(hi)} ist größer als ${fd(x)}. Links steht die kleinere Zahl.`, "links-groesser"), m(val(D(lo.n - 1, 1)), `Zu klein: Gesucht ist das Zehntel direkt vor ${fd(x)}.`, "zehntel-zu-klein"), m(val(x), "Gesucht ist eine Zahl mit nur einer Stelle nach dem Komma.", "eine-stelle")];
  const hiMistakes = [m(val(lo), `${fd(lo)} ist kleiner als ${fd(x)}. Rechts steht die größere Zahl.`, "rechts-kleiner"), m(val(D(hi.n + 1, 1)), `Zu groß: Gesucht ist das Zehntel direkt nach ${fd(x)}.`, "zehntel-zu-gross"), m(val(D(lo.n * 10 + 10, 2)) === val(hi) ? -1 : val(D(lo.n * 10 + 10, 2)), "", "zehntel-zu-gross"), m(Math.floor(val(x)) + 1 === val(hi) ? -1 : Math.floor(val(x)) + 1, "Das ist das nächste Ganze. Gesucht ist das nächste Zehntel.", "naechstes-ganzes")];
  const main = step(
    `Zwischen welchen Zahlen mit einer Nachkommastelle liegt ${fd(x)}?`,
    [text(dgap(lo, { mistakes: loMistakes }), ` < ${fd(x)} < `, dgap(hi, { mistakes: hiMistakes.filter((mm) => mm.message) }))],
    level === 2 && hi.n % 10 === 0 ? `Bei ${fd(x)}: Was kommt nach 9 Zehnteln? 10 Zehntel sind ein Ganzes.` : `Welches Zehntel steht direkt vor ${fd(x)}, welches direkt danach?`,
    `${fd(lo)} = ${fd(D(lo.n * P10(x.d - 1), x.d), true)}; ${fd(D(lo.n * P10(x.d - 1), x.d), true)} < ${fd(x)} < ${fd(D(hi.n * P10(x.d - 1), x.d), true)}`,
    [
      wk("Stellen angleichen", `Hänge Nullen an, damit alle Zahlen gleich viele Nachkommastellen haben wie ${fd(x)}.`, `${fd(lo)} = ${fd(D(lo.n * P10(x.d - 1), x.d), true)}`, `${fd(hi)} = ${fd(D(hi.n * P10(x.d - 1), x.d), true)}`),
      wk("Einordnen", `${fd(x)} liegt zwischen den beiden Zehnteln ${fd(lo)} und ${fd(hi)}.`, `${fd(D(lo.n * P10(x.d - 1), x.d), true)} < ${fd(x)} < ${fd(D(hi.n * P10(x.d - 1), x.d), true)}`),
    ],
    `Die erste Ziffer nach dem Komma von ${fd(x)} ist ${digitOf(x, -1)}. Damit kennst du die Zehntelstelle der linken Zahl.`,
  );
  if (level !== 1) return { steps: [main] };
  return {
    steps: [
      step(
        `Zerlege ${fd(x)} in seine Stellen.`,
        [text(`${fd(x)} = `, gap(intPart(x)), " Ganze, ", digitGap(digitOf(x, -1)), " Zehntel und ", digitGap(digitOf(x, -2)), " Hundertstel")],
        `Bei ${fd(x)}: Welche Ziffer steht bei den Zehnteln, welche bei den Hundertsteln?`,
        `${fd(x)} = ${intPart(x)} Ganze, ${digitOf(x, -1)} Zehntel und ${digitOf(x, -2)} Hundertstel`,
        [wk("Stellen benennen", "Die erste Ziffer nach dem Komma sind die Zehntel, die zweite die Hundertstel."), wk("Zerlegen", `${fd(x)} besteht aus ${intPart(x)} Ganzen, ${digitOf(x, -1)} Zehnteln und ${digitOf(x, -2)} Hundertsteln.`)],
      ),
      main,
    ],
  };
}

// dezimal-zahlenstrahl-ablesen ---------------------------------------------------------

const LETTERS = ["A", "B", "C", "D"];

/** k verschiedene ganze Zahlen aus [lo, hi], ohne die in `avoid` */
function distinctInts(rng: Rng, k: number, lo: number, hi: number, avoid: number[] = []): number[] {
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => !avoid.includes(v));
  return sample(rng, pool, k).sort((a, b) => a - b);
}

function strahlAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const end = pick(rng, [1, 1, 2]);
    const ks = distinctInts(rng, pick(rng, [2, 3]), 1, end * 10 - 1, [5, 10, 15]);
    const line: Content = {
      t: "numberline",
      line: { start: 0, end, step: 0.1, labelEvery: 1 },
      labelGaps: ks.map((k, i) => ({ value: k / 10, label: LETTERS[i], gap: dgap(D(k, 1), { mistakes: [m(k, "Ein Strich ist ein Zehntel, nicht 1.", "strich-ganze", { row: i + 1 }), m(k / 100, "Ein Strich ist ein Zehntel, nicht ein Hundertstel.", "strich-hundertstel", { row: i + 1 })] }) })),
    };
    return {
      steps: [step(
        "Welche Zahlen sind markiert? Trage sie ein.",
        [line],
        `Von 0 bis ${fmt(end)} sind es ${end * 10} Striche. Wie viel ist dann ein Strich?`,
        "Ein Strich = 0,1. " + ks.map((k, i) => `${LETTERS[i]} = ${fd(D(k, 1))}`).join("; "),
        [wk("Strichwert bestimmen", "Von 0 bis 1 sind es zehn gleich große Abschnitte: Ein Strich ist ein Zehntel, also 0,1."), ...ks.map((k, i) => wk(`Punkt ${LETTERS[i]}`, `${LETTERS[i]} liegt ${striche(k)} rechts von 0.`, `${k} · 0,1 = ${fd(D(k, 1))}`))],
        "Zwischen 0 und 1 liegen 10 gleich große Abschnitte. Zusammen ergeben sie 1.",
      )],
    };
  }
  if (level === 2) {
    const width = pick(rng, [1, 2]); // Ausschnitt 0,1 oder 0,2 breit
    const startT = randInt(rng, 0, 49);
    const start = D(startT, 1);
    const ks = distinctInts(rng, pick(rng, [2, 3]), 1, width * 10 - 1, [10]);
    const vals = ks.map((k) => D(startT * 10 + k, 2));
    const line: Content = {
      t: "numberline",
      line: { start: val(start), end: val(D(startT + width, 1)), step: 0.01, labelEvery: 0.1 },
      labelGaps: vals.map((v, i) => ({ value: val(v), label: LETTERS[i], gap: dgap(v, { mistakes: [m(val(D(startT + ks[i], 1)), "Ein Strich ist hier ein Hundertstel, nicht ein Zehntel.", "strich-zehntel", { row: i + 1 })] }) })),
    };
    return {
      steps: [step(
        "Welche Zahlen sind markiert? Trage sie ein.",
        [line],
        `Zwischen ${fd(start)} und ${fd(D(startT + 1, 1))} liegen 10 Striche. Wie viel gehört zu einem Strich?`,
        "Ein Strich = 0,01. " + vals.map((v, i) => `${LETTERS[i]} = ${fd(v)}`).join("; "),
        [wk("Strichwert bestimmen", `Von ${fd(start)} bis ${fd(D(startT + 1, 1))} sind es zehn Striche: Ein Strich ist ein Hundertstel, also 0,01.`), ...vals.map((v, i) => wk(`Punkt ${LETTERS[i]}`, `${LETTERS[i]} liegt ${striche(ks[i])} rechts von ${fd(start)}.`, `${fd(start)} + ${ks[i]} · 0,01 = ${fd(v)}`))],
        "Ein Strich ist 0,01. Zähle die Striche vom linken Ende bis zur Markierung.",
      )],
    };
  }
  // Stufe 3: zusätzlich gekürzter Bruch
  const variant = pick(rng, [
    { end: 1, stepN: 5, d: 2 }, // Strich = 0,05
    { end: 1, stepN: 4, d: 2 }, // Strich = 0,04 (25 Teile)
    { end: 2, stepN: 1, d: 1 }, // Strich = 0,1
    { end: 1, stepN: 2, d: 2 }, // Strich = 0,02 (50 Teile)
  ]);
  const count = (variant.end * P10(variant.d)) / variant.stepN;
  const ks = distinctInts(rng, 2, 1, count - 1, variant.d === 1 ? [10] : [count / 2]);
  const vals = ks.map((k) => D(k * variant.stepN, variant.d));
  const stepDec = D(variant.stepN, variant.d);
  const line: Content = {
    t: "numberline",
    line: { start: 0, end: variant.end, step: val(stepDec), labelEvery: 1 },
    labelGaps: vals.map((v, i) => ({ value: val(v), label: LETTERS[i], gap: dgap(v, { mistakes: [m(val(D(ks[i], variant.d)), `Zähle nach: Wie viele Striche liegen zwischen 0 und 1? Ein Strich ist hier ${fd(stepDec)}.`, "strich-anzahl", { row: i + 1 })] }) })),
  };
  const fracs = vals.map((v) => reduce({ num: v.n, den: P10(v.d) }));
  return {
    steps: [
      step(
        "Welche Zahlen sind markiert? Trage sie als Dezimalzahl ein.",
        [line],
        `Zwischen 0 und 1 liegen ${count / variant.end} Abschnitte. Wie viel gehört zu einem Strich?`,
        `Ein Strich = ${fd(stepDec)}. ` + vals.map((v, i) => `${LETTERS[i]} = ${fd(v)}`).join("; "),
        [wk("Strichwert bestimmen", `Zwischen 0 und 1 liegen ${count / variant.end} Abschnitte: Ein Strich ist ${fd(stepDec)}.`), ...vals.map((v, i) => wk(`Punkt ${LETTERS[i]}`, `${LETTERS[i]} liegt ${striche(ks[i])} rechts von 0.`, `${ks[i]} · ${fd(stepDec)} = ${fd(v)}`))],
        `Ein Strich ist ${fd(stepDec)}. Zähle die Striche von 0 bis zur Markierung.`,
      ),
      step(
        "Schreibe die markierten Zahlen als vollständig gekürzten Bruch.",
        vals.map((v, i) => text(`${LETTERS[i]} = ${fd(v)} = `, fr(fgap(fracs[i].num, reduceMistakes({ num: v.n, den: P10(v.d) }, true, i)), fgap(fracs[i].den, reduceMistakes({ num: v.n, den: P10(v.d) }, false, i))))),
        `Schreib ${fd(vals[0])} als Zehnerbruch. Durch welche Zahl kannst du dann kürzen?`,
        vals.map((v, i) => `${fd(v)} = ${v.n}/${P10(v.d)} = ${frText(fracs[i])}`).join("; "),
        vals.map((v, i) => wk(`Punkt ${LETTERS[i]} als Bruch`, "Schreibe die Dezimalzahl als Zehnerbruch und kürze so weit wie möglich.", `${fd(v)} = ${v.n}/${P10(v.d)}`, ...(frText(fracs[i]) === `${v.n}/${P10(v.d)}` ? [] : [`${v.n}/${P10(v.d)} = ${frText(fracs[i])}`]))),
        `${fd(vals[0])} hat ${vals[0].d === 1 ? "eine Stelle" : "zwei Stellen"} nach dem Komma. Der Zehnerbruch hat so viele Nullen im Nenner.`,
      ),
    ],
  };
}

// dezimal-zahlenstrahl-eintragen ---------------------------------------------------------

function strahlEintragen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [k1, k2] = sample(rng, [1, 2, 3, 4, 6, 7, 8, 9], 2);
    const lineOf = (k: number): Content => ({ t: "numberline", line: { start: 0, end: 1, step: 0.1, labelEvery: 1 }, point: { gap: "point", answer: k / 10, tolerance: 0 } });
    return {
      steps: [
        rng() < 0.5 ? step(
          `Wie viele Zehntel sind ${fd(D(k1, 1))}? Markiere dann ${fd(D(k1, 1))} am Zahlenstrahl.`,
          [text(`${fd(D(k1, 1))} = `, gap(k1, { unit: "Zehntel" })), lineOf(k1)],
          `Jeder Strich am Zahlenstrahl ist ein Zehntel. Zähle von 0 aus, wie viele Striche es bis ${fd(D(k1, 1))} sind.`,
          `${fd(D(k1, 1))} = ${k1} Zehntel → ${striche(k1)} nach rechts von 0.`,
          undefined,
        ) : step(
          `Schreibe ${k1} Zehntel als Dezimalzahl. Markiere die Zahl dann am Zahlenstrahl.`,
          [text(`${k1} Zehntel = `, dgap(D(k1, 1), { mistakes: [m(k1 / 100, "Zehntel stehen an der ersten Stelle nach dem Komma.", "zehntel-zweite-stelle", { row: 0 })] })), lineOf(k1)],
          `Jeder Strich am Zahlenstrahl ist ein Zehntel. Welche Ziffer steht an der ersten Stelle nach dem Komma?`,
          `${fd(D(k1, 1))} = ${k1} Zehntel → ${striche(k1)} nach rechts von 0.`,
          [
            wk("Als Dezimalzahl schreiben", "Zehntel stehen an der ersten Stelle nach dem Komma.", `${k1} Zehntel = ${fd(D(k1, 1))}`),
            wk("Am Zahlenstrahl markieren", `Jeder Strich ist ein Zehntel: Zähle ${striche(k1)} von 0 nach rechts.`),
          ],
        ),
        step(
          `Markiere ${fd(D(k2, 1))} am Zahlenstrahl.`,
          [lineOf(k2)],
          `Bei ${fd(D(k2, 1))}: Bei welchem Ganzen beginnst du zu zählen?`,
          `${fd(D(k2, 1))} = ${k2} Zehntel → ${striche(k2)} nach rechts von 0.`,
        ),
      ],
    };
  }
  if (level === 2) {
    let k: number;
    do k = randInt(rng, 1, 19); while (k === 10);
    const k2Pool = Array.from({ length: 19 }, (_, i) => i + 1).filter((v) => v !== 10 && v !== k);
    const k2 = pick(rng, k2Pool);
    const lineOf = (kk: number): Content => ({ t: "numberline", line: { start: 0, end: 2, step: 0.1, labelEvery: 1 }, point: { gap: "point", answer: kk / 10, tolerance: 0 } });
    return {
      steps: [
        step(`Markiere ${fd(D(k, 1))} am Zahlenstrahl.`, [lineOf(k)], `Bei ${fd(D(k, 1))}: Welches Ganze liegt davor?`, `${fd(D(k, 1))} = ${ganze(Math.floor(k / 10))} + ${k % 10} Zehntel`),
        step(`Markiere ${fd(D(k2, 1))} am Zahlenstrahl.`, [lineOf(k2)], `Bei ${fd(D(k2, 1))}: Wie viele Zehntel kommen nach der ganzen Zahl?`, `${fd(D(k2, 1))} = ${ganze(Math.floor(k2 / 10))} + ${k2 % 10} Zehntel`),
      ],
    };
  }
  // Stufe 3: Hundertstel im Ausschnitt
  const startT = randInt(rng, 0, 49);
  const width = pick(rng, [1, 2]);
  const k = pick(rng, distinctInts(rng, 3, 1, width * 10 - 1, [5, 10, 15]));
  const target = D(startT * 10 + k, 2);
  return {
    steps: [step(
      `Markiere ${fd(target)} am Zahlenstrahl.`,
      [{ t: "numberline", line: { start: val(D(startT, 1)), end: val(D(startT + width, 1)), step: 0.01, labelEvery: 0.1 }, point: { gap: "point", answer: val(target), tolerance: 0 } }],
      `Bei ${fd(target)}: Zwischen welchen beiden beschrifteten Zahlen liegt sie? Von der kleineren zählst du die kleinen Striche nach rechts.`,
      `${fd(target)} liegt ${k === 1 ? "1 Hundertstel-Strich" : k + " Hundertstel-Striche"} rechts von ${fd(D(startT, 1))}.`,
    )],
  };
}

// dezimal-vergleich-zwischen ---------------------------------------------------------

function vergleichZwischen(level: Level, rng: Rng): Draft {
  let lo: Dec;
  let hi: Dec;
  let loText: Inline[];
  let hiText: Inline[];
  let loFr: Fr | null = null;
  let hiFr: Fr | null = null;
  if (level === 1) {
    const t = randInt(rng, 1, 7);
    const i = randInt(rng, 0, 12);
    lo = D(i * 10 + t, 1);
    hi = D(lo.n + randInt(rng, 1, 2), 1);
    loText = [fd(lo)]; hiText = [fd(hi)];
  } else if (level === 2) {
    const i = randInt(rng, 0, 9);
    const t = randInt(rng, 0, 8);
    const h = randInt(rng, 1, 6);
    lo = D(i * 100 + t * 10 + h, 2);
    hi = D(lo.n + randInt(rng, 2, 3), 2);
    loText = [fd(lo)]; hiText = [fd(hi)];
  } else if (rng() < 0.5) {
    // 0,03 und 0,031
    const h = randInt(rng, 1, 9);
    lo = D(h, 2);
    hi = D(h * 10 + 1, 3);
    loText = [fd(lo)]; hiText = [fd(hi)];
  } else {
    const pairs: [Fr, Fr][] = [
      [{ num: 1, den: 5 }, { num: 1, den: 4 }], [{ num: 1, den: 4 }, { num: 3, den: 10 }], [{ num: 2, den: 5 }, { num: 1, den: 2 }], [{ num: 1, den: 2 }, { num: 3, den: 5 }],
      [{ num: 3, den: 4 }, { num: 4, den: 5 }], [{ num: 1, den: 10 }, { num: 1, den: 8 }], [{ num: 1, den: 8 }, { num: 1, den: 5 }], [{ num: 3, den: 5 }, { num: 3, den: 4 }],
      [{ num: 7, den: 10 }, { num: 3, den: 4 }], [{ num: 1, den: 20 }, { num: 1, den: 10 }],
    ];
    [loFr, hiFr] = pick(rng, pairs);
    lo = toDec(loFr)!; hi = toDec(hiFr)!;
    loText = [fr(loFr.num, loFr.den)]; hiText = [fr(hiFr.num, hiFr.den)];
  }
  const R = Math.max(lo.d, hi.d) + 1;
  const L = scaled(lo, R);
  const H = scaled(hi, R);
  const inside = Array.from({ length: H - L - 1 }, (_, i) => L + 1 + i);
  const nice = inside.filter((v) => v % 10 !== 0);
  const round = inside.filter((v) => v % 10 === 0);
  const first = sample(rng, nice, 2);
  const correctSet = shuffle(rng, [...first, ...sample(rng, round.length ? round : nice.filter((v) => !first.includes(v)), 1)]);
  const text3 = (v: number) => fd(D(v, R));
  const correct = correctSet.map(text3);
  // Ablenker: knapp darüber/darunter, die Grenze selbst (mit Endnull), Ziffern-Falle
  const wrongVals = [H + randInt(rng, 1, 9), L - randInt(rng, 1, 9), H + 10 * randInt(rng, 1, 3) + 5, L - 10 - randInt(rng, 1, 4)].filter((v) => v > 0);
  const wrong = wrongVals.map(text3);
  wrong.push(fd(lo, true) + "0");
  if (!loFr) wrong.push(fd(hi));
  // Ziffern-Falle: Ziffern von lo mit angehängter Ziffer, aber eine Stelle weiter hinten (0,15 → 0,105)
  const loDigits = String(fracPart(lo)).padStart(lo.d, "0");
  const trap = `${intPart(lo)},${loDigits.slice(0, -1)}0${loDigits.slice(-1)}${randInt(rng, 1, 9)}`;
  const trapVal = Number(trap.replace(",", "."));
  if (trapVal < val(lo) || trapVal > val(hi)) wrong.push(trap.replace(/^(\d+)/, (d) => fmt(Number(d))));
  const between = [...loText, " und ", ...hiText];
  const wrongUnique = [...new Set(wrong)].filter((w) => !correct.includes(w));
  const betweenStep = step(
    "Welche Zahlen liegen zwischen den beiden Grenzen? Wähle alle aus.",
    [text("Zwischen ", ...between, " liegen:"), multi(rng, correct, sample(rng, wrongUnique, 3), (label) => {
      const v = Number(label.replace(/\./g, "").replace(",", "."));
      const low = val(lo), high = val(hi);
      const why = Math.abs(v - low) < 1e-9 ? "Diese Zahl ist die untere Grenze selbst, nur mit einer Null am Ende." : Math.abs(v - high) < 1e-9 ? "Diese Zahl ist die obere Grenze selbst." : v < low ? "Diese Zahl ist kleiner als die untere Grenze." : v > high ? "Diese Zahl ist größer als die obere Grenze." : "Diese Zahl passt nicht zu den Grenzen.";
      return { ...oc("Prüfe noch einmal, ob die Zahl zwischen den Grenzen liegt.", "Grenze verwechselt", why,
        "Zwischen den Grenzen liegen Zahlen, die größer als die untere und kleiner als die obere Grenze sind. Die Grenzen selbst zählen nicht.",
        "Hänge Nullen an, bis alle Zahlen gleich viele Nachkommastellen haben, und vergleiche Stelle für Stelle.", `${label} liegt nicht zwischen den Grenzen.`), row: 1 };
    }, 0)],
    loFr
      ? `Schreib ${frText(loFr)} und ${frText(hiFr!)} als Dezimalzahlen. Hänge dann Nullen an, bis alle Zahlen der Auswahl gleich viele Stellen haben.`
      : R - lo.d === 1 && R - hi.d === 1
        ? `Hänge an ${fd(lo)} und ${fd(hi)} je eine Null an. Vergleiche dann die Stellen der Auswahl von links mit diesen Grenzen.`
        : `Hänge an ${fd(lo)} ${R - lo.d} Nullen und an ${fd(hi)} ${R - hi.d === 1 ? "eine Null" : `${R - hi.d} Nullen`} an. Vergleiche dann die Stellen der Auswahl von links mit diesen Grenzen.`,
    `${loFr ? `${frText(loFr)} = ${fd(lo)} und ${frText(hiFr!)} = ${fd(hi)}. ` : ""}Mit Nullen: ${fd(D(L, R), true)} bis ${fd(D(H, R), true)}. Dazwischen liegen z. B. ${correct.join("; ")}. Die Grenzen selbst zählen nicht.`,
    undefined,
    `Mit Nullen heißen die Grenzen ${fd(D(L, R), true)} und ${fd(D(H, R), true)}. Wähle nur Zahlen, die echt dazwischen liegen.`,
  );
  {
    const lower = fd(D(L, R), true);
    const upper = fd(D(H, R), true);
    const lowerSource = loFr ? frText(loFr) : fd(lo, true);
    const upperSource = hiFr ? frText(hiFr) : fd(hi, true);
    betweenStep.worked = [
      {
        title: "Grenzen angleichen",
        text: "Schreibe beide Grenzen mit gleich vielen Nachkommastellen wie die Zahlen im Intervall.",
        calc: [`untere Grenze: ${lowerSource} = ${lower}`, `obere Grenze: ${upperSource} = ${upper}`],
      },
      {
        title: "Intervall prüfen",
        text: "Jede passende Zahl muss größer als die untere und kleiner als die obere Grenze sein.",
        calc: correct.map((candidate) => `${lower} < ${candidate} < ${upper}`),
      },
    ];
  }
  return {
    steps: [betweenStep],
  };
}

// dezimal-komma-setzen ---------------------------------------------------------

function kommaSetzen(level: Level, rng: Rng): Draft {
  const len = level === 1 ? randInt(rng, 4, 5) : level === 2 ? randInt(rng, 4, 6) : randInt(rng, 6, 8);
  let ds: number[];
  do ds = digits(rng, len, { lead: true, tail: true, zeroProb: level === 3 ? 0.15 : 0 }); while (new Set(ds).size < Math.min(len, 4));
  const s = ds.join("");
  const withComma = (k: number) => `${fmt(Number(s.slice(0, k)))},${s.slice(k)}`;
  const positions = Array.from({ length: len - 1 }, (_, i) => i + 1);
  if (level === 1) {
    const uniqueIdx = ds.map((d, i) => (ds.filter((e) => e === d).length === 1 && i > 0 ? i : -1)).filter((i) => i >= 0);
    const idx = pick(rng, uniqueIdx.length ? uniqueIdx : [len - 1]);
    const place = pick(rng, idx >= 2 && rng() < 0.3 ? [1, 2] : [1]); // Zehntel (manchmal Hundertstel)
    const k = idx - place + 1;
    const options = positions.map(withComma);
    const digit = ds[idx];
    return {
      steps: [step(
        `Setze das Komma so, dass die ${digit} für ${PLACE_LOW[place - 1]} steht.`,
        [choice(rng, [withComma(k)], options.filter((o) => o !== withComma(k)), (label) => {
          const at = positions[options.indexOf(label)];
          const pos = idx - at + 1; // Stelle der gesuchten Ziffer in dieser Schreibweise (≥ 1: nach dem Komma)
          const where = pos >= 1 ? `bei den ${PLACE_LOW_DAT[pos - 1] ?? "weiter hinten stehenden Stellen"}` : `bei den ${["Einern", "Zehnern", "Hundertern", "Tausendern"][-pos] ?? "Ganzen"}`;
          return oc("Prüfe noch einmal, an welcher Stelle die Ziffer steht.", "Stelle falsch", `In ${label} steht die ${digit} ${where}, gesucht sind die ${PLACE_LOW[place - 1]}.`,
            "Die Zehntel stehen direkt rechts neben dem Komma, die Hundertstel an der zweiten Stelle. Links vom Komma stehen Einer, Zehner, Hunderter.", "Zähle vom Komma aus: Wie viele Ziffern stehen zwischen dem Komma und der gesuchten Ziffer?", `In ${label} steht die ${digit} nicht bei den ${PLACE_LOW[place - 1]}.`);
        })],
        `In welcher Möglichkeit steht die ${digit} direkt ${place === 1 ? "hinter" : "zwei Stellen hinter"} dem Komma?`,
        `${withComma(k)}: Die ${digit} steht an der ${place === 1 ? "ersten" : "zweiten"} Stelle nach dem Komma.`,
      )],
    };
  }
  const bounds = level === 2 ? [10, 50, 100, 500, 1000] : [50, 100, 500, 1000, 5000];
  let bound = pick(rng, bounds);
  const ok = (k: number) => Number(s.slice(0, k)) < bound;
  let good = positions.filter(ok);
  if (good.length === positions.length) { bound = Math.max(10, Number(s.slice(0, 1)) + 1); good = positions.filter(ok); }
  if (level === 2) {
    const commaStep = step(
      `Setze ein Komma in ${s}, sodass die Zahl kleiner als ${fmt(bound)} ist. Wähle alle Möglichkeiten aus.`,
      [multi(rng, good.map(withComma), positions.filter((k) => !ok(k)).map(withComma), (label) => {
        const at = positions[positions.map(withComma).indexOf(label)];
        return { ...oc("Prüfe noch einmal die Zahl vor dem Komma.", "Grenze nicht geprüft", `In ${label} steht vor dem Komma ${fmt(Number(s.slice(0, at)))}. Das ist nicht kleiner als ${fmt(bound)}.`,
          "Entscheidend ist die Zahl vor dem Komma. Sie muss kleiner als die Grenze sein.", "Vergleiche die Zahl vor dem Komma mit der Grenze.", `${label} ist nicht kleiner als ${fmt(bound)}.`), row: positions.indexOf(at) };
      }, (label) => positions.map(withComma).indexOf(label))],
      `Setze zuerst das Komma hinter die erste Ziffer von ${s}. Liegt die Zahl davor unter ${fmt(bound)}?`,
      positions.map((k) => `${withComma(k)} ${ok(k) ? "✓" : "✗"}`).join("; "),
      undefined,
      `Entscheidend ist der Ganzzahlteil vor dem Komma: Er muss kleiner als ${fmt(bound)} sein. Prüfe dann jede Kommaposition.`,
    );
    commaStep.worked = positions.map((k) => {
      const whole = Number(s.slice(0, k));
      const relation = whole < bound ? "<" : "≥";
      return {
        title: "Möglichkeiten prüfen",
        text: `Vor dem Komma steht ${fmt(whole)}. Vergleiche diesen Ganzzahlteil mit der Grenze.`,
        calc: [`${withComma(k)}: ${fmt(whole)} ${relation} ${fmt(bound)}`],
      };
    });
    return { steps: [commaStep] };
  }
  return {
    steps: [step(
      `Wie viele Möglichkeiten gibt es, in ${s} ein Komma so zu setzen, dass die Zahl kleiner als ${fmt(bound)} ist?`,
      [text("Anzahl der Möglichkeiten: ", gap(good.length, { mistakes: [m(good.length + 1, "Eine davon ist nicht kleiner. Prüfe die Zahl vor dem Komma genau.", "komma-zu-viele"), m(positions.length, "Nicht jede Stelle passt. Prüfe bei jeder Möglichkeit die Zahl vor dem Komma.", "komma-alle"), m(good.length - 1 > 0 ? good.length - 1 : -1, "Du hast eine Möglichkeit übersehen. Das Komma darf auch direkt nach der ersten Ziffer stehen.", "komma-uebersehen")] }))],
      `Prüfe in ${s} der Reihe nach jede Kommaposition: Ist die Zahl vor dem Komma kleiner als ${fmt(bound)}?`,
      positions.map((k) => `${withComma(k)} ${ok(k) ? "✓" : "✗"}`).join("; ") + ` → ${good.length}`,
      [
        ...positions.map((k) => wk(`Komma hinter der ${k}. Ziffer`, `Vor dem Komma steht ${fmt(Number(s.slice(0, k)))}: ${ok(k) ? "das ist" : "das ist nicht"} kleiner als ${fmt(bound)}.`, `${withComma(k)}: ${fmt(Number(s.slice(0, k)))} ${ok(k) ? "<" : "≥"} ${fmt(bound)}`)),
        wk("Möglichkeiten zählen", `${good.length} ${good.length === 1 ? "Möglichkeit erfüllt" : "Möglichkeiten erfüllen"} die Bedingung.`),
      ],
      `${withComma(positions[0])}: Vor dem Komma steht ${fmt(Number(s.slice(0, 1)))}. Das ist ${ok(positions[0]) ? "kleiner" : "nicht kleiner"} als ${fmt(bound)}.`,
    )],
  };
}

// dezimal-vergleich-fehler ---------------------------------------------------------

const RF = ["richtig", "falsch"];

function decimalAssertionWorked(statement: { s: string; ok: boolean; why?: string }): WorkedLine {
  const claim = statement.s.split(/,\s*weil\b/iu)[0];
  const values = claim.match(/\d+(?:,\d+)?/gu) ?? [];
  if (values.length < 2) {
    return {
      title: "Vergleichsregel prüfen",
      text: statement.why ?? "Die Zahl der Nachkommastellen allein entscheidet nicht über die Größe. Vergleiche die Ziffernwerte von links nach rechts.",
    };
  }
  const calc: string[] = [];
  for (let index = 0; index < values.length - 1; index++) {
    const left = values[index];
    const right = values[index + 1];
    const a = Number(left.replace(",", "."));
    const b = Number(right.replace(",", "."));
    const relation = a < b ? "<" : a > b ? ">" : "=";
    calc.push(`${left} ${relation} ${right}`);
  }
  const hasEquality = calc.some((line) => line.includes(" = "));
  return {
    title: statement.ok ? "Aussage stimmt" : "Aussage stimmt nicht",
    text: statement.why ?? (hasEquality
      ? "Vergleiche von links nach rechts. Angefügte Endnullen ändern den Wert nicht; an der ersten unterschiedlichen Stelle entscheidet die Ziffer."
      : "Vergleiche von links nach rechts; an der ersten unterschiedlichen Stelle entscheidet der Stellenwert."),
    calc,
  };
}

/** Karten zum Urteil „richtig / falsch“ bei einer Aussage (falsch gewählt) */
const rfCard = (why: string) => (label: string): OptCard => (label === RF[0]
  ? oc("Prüfe die Aussage noch einmal Stelle für Stelle von links.", "Falsches bestätigt", "Du hast die Aussage für richtig gehalten, obwohl sie nicht stimmt.",
    "Verglichen wird Stelle für Stelle von links: Ganze, Zehntel, Hundertstel … Nullen am Ende ändern den Wert nicht, Nullen direkt hinter dem Komma schon.", "Vergleiche die Zahlen der Aussage Stelle für Stelle und suche die erste Stelle, an der sie sich unterscheiden.", why)
  : oc("Prüfe die Aussage noch einmal Stelle für Stelle von links.", "Richtiges bezweifelt", "Du hast die Aussage für falsch gehalten, obwohl sie stimmt.",
    "Verglichen wird Stelle für Stelle von links: Ganze, Zehntel, Hundertstel … Nullen am Ende ändern den Wert nicht, Nullen direkt hinter dem Komma schon.", "Vergleiche die Zahlen der Aussage Stelle für Stelle und suche die erste Stelle, an der sie sich unterscheiden.", why));

interface Claim { s: string; ok: boolean; why: string }

function vergleichFehler(level: Level, rng: Rng): Draft {
  const names = sample(rng, NAMES, 3);
  if (level === 3) {
    // Begründung auswählen: die Behauptung ist mal falsch (etwa 60 %), mal richtig (etwa 40 %) – auch das Zeichen in Schritt 1 wechselt
    const name = names[0];
    const i = randInt(rng, 0, 9);
    const t = randInt(rng, 0, 8);
    const h = randInt(rng, 2, 9);
    const claimTrue = rng() < 0.4;
    const u = randInt(rng, 1, 9);
    const short = D(i * 100 + t * 10 + h, 2);
    const long = claimTrue ? D(i * 1000 + t * 100 + h * 10 + u, 3) : D(i * 1000 + t * 100 + (h - 1) * 10 + u, 3);
    const kind = pick(rng, ["mehr-stellen", "zahl-hinten"]);
    const shortT = fd(short);
    const longT = fd(long);
    const claim = kind === "mehr-stellen"
      ? `${longT} ist größer als ${shortT}, weil ${longT} mehr Stellen nach dem Komma hat.`
      : `${longT} ist größer als ${shortT}, weil ${fracPart(long)} größer ist als ${fracPart(short)}.`;
    const hd = digitOf(long, -2);
    const sd = digitOf(short, -2);
    const correct = claimTrue
      ? `${name} hat recht: ${longT} ist größer, weil bei den Tausendsteln eine ${digitOf(long, -3)} steht und ${shortT} dort eine 0 hat.`
      : `${name} hat unrecht: Bei den Hundertsteln ist ${hd} < ${sd}, also ist ${longT} kleiner.`;
    const wrongs = claimTrue
      ? [
        `${name} hat recht: ${longT} hat eine Stelle mehr nach dem Komma, also ist die Zahl größer.`,
        `${name} hat recht: ${fracPart(long)} ist größer als ${fracPart(short)}, also ist auch ${longT} größer.`,
        `${name} hat unrecht: Die Zahl mit weniger Stellen nach dem Komma ist immer die größere.`,
        `${name} hat unrecht: ${shortT} ist größer, weil bei den Hundertsteln eine ${sd} steht.`,
      ]
      : [
        `${name} hat recht: ${longT} hat eine Stelle mehr nach dem Komma, also ist die Zahl größer.`,
        `${name} hat recht: ${fracPart(long)} ist größer als ${fracPart(short)}, also ist auch ${longT} größer.`,
        `${name} hat unrecht: Die Zahl mit weniger Stellen nach dem Komma ist immer die größere.`,
        `${name} hat recht: Bei den Tausendsteln steht bei ${longT} eine ${digitOf(long, -3)} und bei ${shortT} nichts.`,
      ];
    const cards = (label: string): OptCard => {
      const rule = "Verglichen wird Stelle für Stelle von links. Die Zahl der Nachkommastellen und die Größe der Ziffernfolge nach dem Komma entscheiden nicht.";
      const next = "Vergleiche die beiden Zahlen Stelle für Stelle von links und suche die erste Stelle, an der sie sich unterscheiden.";
      const row = 1;
      if (/hat eine Stelle mehr nach dem Komma, also ist die Zahl größer/.test(label)) return { ...oc("Mehr Stellen nach dem Komma machen eine Zahl nicht automatisch größer.", "Mehr Stellen = größer", "Du hast die Zahl mit den meisten Nachkommastellen für die größere gehalten.", rule, next, "Die Zahl der Nachkommastellen sagt nichts über die Größe."), row };
      if (/ist größer als .*, also ist auch/.test(label)) return { ...oc("Die Ziffern nach dem Komma darfst du nicht wie eine ganze Zahl lesen.", "Nachkommastellen als ganze Zahl", "Du hast die Ziffernfolge nach dem Komma wie eine ganze Zahl gelesen.", rule, next, "Nach dem Komma zählen die Stellenwerte, nicht die Größe der Ziffernfolge."), row };
      if (/mit weniger Stellen nach dem Komma ist immer/.test(label)) return { ...oc("Die Zahl der Nachkommastellen entscheidet nicht über die Größe.", "Weniger Stellen = größer", "Du hast die Zahl mit den wenigsten Nachkommastellen für die größere gehalten.", rule, next, "Auch weniger Nachkommastellen sagen nichts über die Größe."), row };
      if (/Bei den Tausendsteln steht/.test(label)) return { ...oc("Bei den Tausendsteln ist es zu spät: Die Zahlen unterscheiden sich schon vorher.", "Zu spät verglichen", "Du hast erst bei den Tausendsteln verglichen, die Zahlen unterscheiden sich aber schon bei den Hundertsteln.", rule, next, "Die erste verschiedene Stelle entscheidet."), row };
      return { ...oc("Prüfe noch einmal, an welcher Stelle sich die Zahlen zuerst unterscheiden.", "Erste verschiedene Stelle", "Du hast die falsche Stelle für den Vergleich genommen.", rule, next, "Die erste verschiedene Stelle von links entscheidet."), row };
    };
    return {
      intro: [text(`${name} sagt: „${claim}“`)],
      steps: [
        step(
          "Welche Zahl ist größer? Setze <, > oder = ein.",
          [text(longT + " ", cmpSel(claimTrue ? 2 : 0), " " + shortT)],
          `Schreib ${shortT} mit einer Null am Ende. An welcher Stelle weichen ${longT} und ${shortT} dann voneinander ab?`,
          claimTrue ? `${longT} > ${shortT}, denn ${digitOf(long, -3)} Tausendstel > 0 Tausendstel.` : `${longT} < ${shortT}, denn ${hd} Hundertstel < ${sd} Hundertstel.`,
          claimTrue
            ? [wk("Stellen angleichen", `Hänge an ${shortT} eine Null an, damit beide Zahlen gleich viele Nachkommastellen haben.`, `${shortT} = ${fd(short, true)}0`), wk("Vergleichen", `Bis zu den Hundertsteln sind die Zahlen gleich, bei den Tausendsteln entscheidet ${digitOf(long, -3)} > 0.`, `${longT} > ${shortT}`)]
            : [wk("Stellen vergleichen", `Bis zu den Zehnteln sind die Zahlen gleich, bei den Hundertsteln entscheidet ${hd} < ${sd}.`), wk("Ergebnis", "Die Zahl mit der kleineren Ziffer an der ersten verschiedenen Stelle ist kleiner.", `${longT} < ${shortT}`)],
          `Hänge an ${shortT} eine Null an: ${fd(short, true)}0. Vergleiche dann beide Zahlen Stelle für Stelle.`,
        ),
        step(
          `Welche Antwort an ${name} ist richtig begründet?`,
          // zwei Optionen mit dem Urteil der richtigen Antwort, damit die Wahl nach Schritt 1 nicht geschenkt ist
          [choice(rng, [correct], [claimTrue ? wrongs[0]! : wrongs[2]!, ...sample(rng, claimTrue ? [wrongs[1]!, wrongs[2]!, wrongs[3]!] : [wrongs[0]!, wrongs[1]!, wrongs[3]!], 2)], cards)],
          `Prüfe bei jeder Antwort zu ${longT} und ${shortT}: Stimmt zuerst das Ergebnis, und passt dann die Begründung dazu?`,
          `${correct} Die Anzahl der Nachkommastellen sagt nichts über die Größe.`,
          [wk("Ergebnis prüfen", claimTrue ? `${name} hat mit dem Ergebnis recht: ${longT} ist größer.` : `${name} hat mit dem Ergebnis unrecht: ${longT} ist kleiner.`, claimTrue ? `${longT} > ${shortT}` : `${longT} < ${shortT}`), wk("Begründung prüfen", `${correct} Die Anzahl der Nachkommastellen sagt nichts über die Größe.`)],
          `In Schritt 1 gilt ${longT} ${claimTrue ? ">" : "<"} ${shortT}. Prüfe, ob jede Begründung dazu passt.`,
        ),
      ],
    };
  }
  const i = randInt(rng, 0, 9);
  let pool: Claim[];
  if (level === 1) {
    const a = makeDec(rng, i, pick(rng, [1, 2]));
    const aT = fd(a);
    const one = D(i * 10 + randInt(rng, 1, 9), 1);
    const oneT = fd(one);
    const z = String(fracPart(one));
    pool = [
      { s: `${aT} = ${aT}0`, ok: true, why: "Eine Null am Ende nach dem Komma ändert den Wert nicht." },
      { s: `${aT}00 = ${aT}`, ok: true, why: "Nullen am Ende nach dem Komma ändern den Wert nicht." },
      { s: `${i},0${z}0 = ${i},0${z}`, ok: true, why: "Nur die letzte Null steht am Ende. Sie ändert den Wert nicht." },
      { s: `${aT} < ${aT}0, weil ${fracPart(a)}0 > ${fracPart(a)}`, ok: false, why: "Die Null am Ende ändert den Wert nicht: Beide Zahlen sind gleich groß." },
      { s: `${oneT}; ${oneT}0 und ${i},00${z} sind gleich groß.`, ok: false, why: `Die Nullen direkt hinter dem Komma in ${i},00${z} verändern den Wert.` },
      { s: `${i},${z}0 = ${i},0${z}`, ok: false, why: "Die Null steht bei der zweiten Zahl direkt hinter dem Komma. Das ändert den Wert." },
      { s: `${oneT}0 > ${oneT}`, ok: false, why: "Die Null am Ende ändert den Wert nicht: Beide Zahlen sind gleich groß." },
    ];
  } else {
    const t = randInt(rng, 2, 8);
    const h = randInt(rng, 2, 9);
    const u = randInt(rng, 1, 9);
    const a1 = fd(D(i * 10 + t, 1));
    const b1 = fd(D(i * 100 + (t - 1) * 10 + randInt(rng, t, 9), 2));
    const long = fd(D(i * 1000 + t * 100 + (h - 1) * 10 + u, 3));
    const short = fd(D(i * 100 + t * 10 + h, 2));
    const small = fd(D(i * 100 + t, 2));
    // wahre und falsche Aussagen in gleicher Form („weil …“, ohne Begründung, allgemeiner Satz): die Form verrät das Urteil nicht
    pool = [
      { s: `${a1} ist größer als ${b1}, weil ${t} Zehntel mehr sind als ${t - 1} Zehntel.`, ok: true, why: `Bei den Zehnteln ist ${t} > ${t - 1}, das entscheidet.` },
      { s: `${long} < ${short}, weil ${h - 1} Hundertstel weniger sind als ${h} Hundertstel.`, ok: true, why: `Bis zu den Zehnteln sind die Zahlen gleich, bei den Hundertsteln ist ${h - 1} < ${h}.` },
      { s: `${small} < ${fd(D(i * 10 + 1, 1))}`, ok: true, why: `${small} hat 0 Zehntel, ${fd(D(i * 10 + 1, 1))} hat 1 Zehntel.` },
      { s: "Nullen am Ende nach dem Komma ändern den Wert einer Dezimalzahl nicht.", ok: true, why: "Das stimmt: 0,5 = 0,50." },
      { s: `${long} ist größer als ${short}, weil ${long.split(",")[1]} größer ist als ${short.split(",")[1]}.`, ok: false, why: "Die Ziffernfolge nach dem Komma darf man nicht wie eine ganze Zahl lesen. Es zählen die Stellenwerte von links." },
      { s: `${a1} ist kleiner als ${b1}, weil ${b1.split(",")[1]} größer ist als ${a1.split(",")[1]}.`, ok: false, why: "Die Ziffernfolge nach dem Komma darf man nicht wie eine ganze Zahl lesen. Es zählen die Stellenwerte von links." },
      { s: `${b1} > ${a1}`, ok: false, why: `Bei den Zehnteln ist ${t - 1} < ${t}, deshalb ist ${b1} kleiner.` },
      { s: "Eine Dezimalzahl mit mehr Nachkommastellen ist immer größer.", ok: false, why: "Die Zahl der Nachkommastellen sagt nichts über die Größe: 0,5 ist größer als 0,25." },
    ];
  }
  // vier Aussagen, davon ein bis zwei richtige (Richtig-Quote 25–50 %)
  const flags = quota(rng, 4, 0.4);
  const right = shuffle(rng, pool.filter((c) => c.ok));
  const wrong = shuffle(rng, pool.filter((c) => !c.ok));
  const rows = shuffle(rng, flags.map((f) => (f ? right.pop() : wrong.pop())).filter((c): c is Claim => !!c));
  const firstNums = rows[0].s.match(/\d+(?:,\d+)?/gu) ?? [];
  const comparisonStep = step(
    "Stimmt die Aussage? Wähle richtig oder falsch.",
    [{ t: "table", head: [["Aussage"], ["stimmt?"]], rows: rows.map((r): Inline[][] => [[r.s], [sel(RF, r.ok ? 0 : 1, rfCard(r.why))]]) }],
    level === 1 ? `Nimm die Aussage „${rows[0].s}“: Stehen die Nullen am Ende oder direkt hinter dem Komma?` : firstNums.length >= 2
      ? `Nimm die erste Aussage der Tabelle: Vergleiche ${firstNums[0]} und ${firstNums[1]} Stelle für Stelle von links.`
      : `Nimm die erste Aussage „${rows[0].s}“: Gilt sie für alle Dezimalzahlen?`,
    rows.map((r) => `${r.ok ? "richtig" : "falsch"}: ${r.s}`).join("; "),
    rows.map(decimalAssertionWorked),
    level === 1
      ? "Bei der ersten Aussage: Nullen ganz am Ende darfst du anhängen oder streichen, sie ändern nichts."
      : firstNums.length >= 2
        ? `Vergleiche zuerst die Ganzen von ${firstNums[0]} und ${firstNums[1]}. Danach entscheidet die erste verschiedene Stelle.`
        : /Nullen/.test(rows[0].s)
          ? "Denk dir eine Dezimalzahl und hänge Nullen am Ende an: Ändert sich der Wert? Und wenn die Null direkt hinter dem Komma steht?"
          : "Denk dir zwei Dezimalzahlen, von denen die eine mehr Nachkommastellen hat. Vergleiche sie Stelle für Stelle von links.",
  );
  return { steps: [comparisonStep] };
}

// ===========================================================================
// 7.9 Abbrechende und periodische Dezimalzahlen
// ===========================================================================
// Periodenstrich: kombinierender Überstrich (util-k7b: perText). Eingegeben wird die Periode nie direkt,
// sondern über Ziffernlücken (Division), Periodenlänge oder die Auswahl der richtigen Schreibweise.

const samePer = (a: Per, b: Per) => cmpFr(perToFr(a), perToFr(b)) === 0;

/** Falsche Schreibweisen mit Periodenstrich (anderer Wert!) und abgebrochene Zahlen ohne Strich, mit der Art des Fehlers */
type PerKind = "zu-lang" | "zu-kurz" | "extra" | "abgebrochen";
interface PerWrong { text: string; kind: PerKind }
function perWrongs(p: Per): PerWrong[] {
  const all = p.pre + p.period;
  const cands = ([
    { per: { int: p.int, pre: "", period: all }, kind: "zu-lang" }, // Strich über alles
    { per: { int: p.int, pre: all, period: p.period[p.period.length - 1] }, kind: "zu-kurz" }, // Strich nur über die letzte Ziffer
    { per: { int: p.int, pre: p.pre + p.period.slice(0, -1), period: p.period.slice(-1) }, kind: "zu-kurz" },
    { per: { int: p.int, pre: p.pre, period: p.period[0] }, kind: "zu-kurz" },
    { per: { int: p.int, pre: p.pre.slice(0, -1), period: p.pre.slice(-1) + p.period }, kind: "zu-lang" },
    { per: { int: p.int, pre: "0" + p.pre, period: p.period }, kind: "extra" },
    { per: { int: p.int, pre: p.pre, period: p.period + p.period[0] }, kind: "zu-lang" },
  ] as { per: Per; kind: PerKind }[]).filter((c) => c.per.period.length > 0 && /[1-9]/.test(c.per.period) && !/^9+$/.test(c.per.period) && !samePer(c.per, p));
  const out: PerWrong[] = cands.map((c) => ({ text: perText(c.per), kind: c.kind }));
  for (const n of [Math.max(2, all.length), all.length + 2, all.length]) out.push({ text: `${fmt(p.int)},${perDigits(p, n).join("")}`, kind: "abgebrochen" });
  const seen = new Set<string>([perText(p)]);
  return out.filter((c) => (seen.has(c.text) ? false : (seen.add(c.text), true)));
}
const perDistractors = (p: Per): string[] => perWrongs(p).map((c) => c.text);

/** Karten zu falsch gewählten Schreibweisen mit oder ohne Periodenstrich */
const perCard = (p: Per) => {
  const kinds = new Map(perWrongs(p).map((c) => [c.text, c.kind]));
  const rule = "Der Periodenstrich steht genau über den Ziffern, die sich immer wiederholen – über jeder davon einmal. Ziffern davor bekommen keinen Strich.";
  return (label: string): OptCard => {
    const kind = kinds.get(label) ?? "extra";
    if (kind === "abgebrochen") return oc("Prüfe, ob die Ziffern nach dem Komma wirklich aufhören.", "Abgebrochen geschrieben", "Bei dieser Schreibweise hört die Zahl nach wenigen Ziffern auf, sie geht aber immer weiter.", rule, "Suche die Ziffern, die sich wiederholen, und markiere sie mit dem Periodenstrich.", "Die Zahl bricht nicht ab.");
    if (kind === "zu-kurz") return oc("Prüfe, welche Ziffern sich alle wiederholen.", "Strich zu kurz", "Der Periodenstrich steht nur über einem Teil der Ziffern, die sich wiederholen.", rule, "Schreibe die Zahl mit mehreren Wiederholungen aus und schau, welche Ziffernfolge sich immer wiederholt.", "Die ganze Periode braucht den Strich.");
    if (kind === "zu-lang") return oc("Prüfe, welche Ziffern sich wirklich wiederholen.", "Strich zu lang", "Der Periodenstrich steht über Ziffern, die sich nicht in dieser Weise wiederholen.", rule, "Schreibe die Zahl mit mehreren Wiederholungen aus und schau, ab wo sich dieselbe Ziffernfolge wiederholt.", "Der Strich gehört nur über die wiederholte Folge.");
    return oc("Vergleiche diese Schreibweise mit der ausgeschriebenen Zahl.", "Ziffer zu viel", "In dieser Schreibweise steht vor der Periode eine Ziffer, die in der Zahl nicht vorkommt.", rule, "Vergleiche Ziffer für Ziffer mit der ausgeschriebenen Zahl.", "Diese Schreibweise gibt eine andere Zahl an.");
  };
};

/** Schriftliche Division als Tabelle: jede Zeile „Rest·10 : Nenner = Ziffer Rest …“ */
function divisionTable(num: number, den: number, rows: number, withNames: boolean): { node: Content } {
  const int = Math.floor(num / den);
  let r = num % den;
  const tableRows: Inline[][][] = [[[`${fmt(num)} : ${den}`], [gap(int)], [gap(r)]]];
  for (let i = 0; i < rows; i++) {
    const cur = r * 10;
    const d = Math.floor(cur / den);
    r = cur % den;
    const name = withNames && i < 4 ? ` ${PLACE_LOW[i]}` : "";
    tableRows.push([[`${cur}${name} : ${den}`], [digitGap(d)], [gap(r)]]);
  }
  return { node: { t: "table", head: [["Rechnung"], ["Ergebnis"], ["Rest"]], rows: tableRows } };
}

// periodisch-division-abbrechend ---------------------------------------------------------
// Schriftliche Division wie im Heft (Karoblatt, decDivBuild aus Kapitel 4.7): Stufe 1 geführt (Nullen hinter dem Komma stehen schon
// da, Produkt und Rest werden geprüft), ab Stufe 2 nur Notizen mit freien Kästchen zum Anhängen von Nullen, geprüft wird das Ergebnis.
// Vorher (bis 12/2026) eine Tabelle „30 Zehntel : 4“, die Kinder nicht verstanden (Rückmeldung 29.11.2026).

/** Fehler, wenn Zähler oder Nenner einfach hinter das Komma geschrieben werden */
function divWrong(f: Fr): Mistake[] {
  return [
    m(val(D(f.num, String(f.num).length)), `${frText(f)} ist nicht 0,${f.num}. Teile den Zähler durch den Nenner.`, "zaehler-hinter-komma"),
    m(f.num + f.den / 10 ** String(f.den).length, "Den Nenner schreibt man nicht hinter das Komma. Teile den Zähler durch den Nenner.", "nenner-hinter-komma"),
  ];
}

/** Lösungsweg einer Division mit Komma: Ganze, Komma und Nullen, weiter teilen */
function divWorked(f: Fr, res: Dec): WorkedLine[] {
  const q = Math.floor(f.num / f.den), r = f.num % f.den;
  return [
    wk("Ganze teilen", [`${f.den} passt ${q === 0 ? "nicht" : `${q}-mal`} in ${f.num}.`, q === 0 ? "Vor das Komma kommt eine 0." : "", `Es bleibt der Rest ${r}.`].filter(Boolean).join(" "), `${f.num} : ${f.den} = ${q} Rest ${r}`),
    wk("Komma setzen, Null anhängen", `Hinter ${f.num} steht ein Komma, danach Nullen. Im Ergebnis setzt du das Komma, sobald du das Komma im Dividenden überschreitest. Mit der angehängten Null rechnest du den Rest in Zehntel um: ${r === 1 ? "1 Ganzes sind 10 Zehntel" : `${r} Ganze sind ${r * 10} Zehntel`}.`),
    wk("Weiter teilen", `Du teilst weiter, bis der Rest 0 ist. Dann bricht die Dezimalzahl ab.`, `${f.num} : ${f.den} = ${fd(res)}`),
  ];
}

/** Fehler im Rechengitter (z. B. Kurzform der Division) mit Begründung, aber ohne Kurzzeile oder nächsten Schritt: wie in Klasse 5 üblich ergänzen */
function completeGridCards<T>(node: T): T {
  if (Array.isArray(node)) return node.map(completeGridCards) as T;
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    out[key] = key === "mistakes" && Array.isArray(value)
      ? value.map((x: Mistake) => (x.why ? { ...x, short: x.short ?? x.message, next: x.next ?? "Schau, welche Zahl du gerade teilst, und rechne diese Zeile noch einmal." } : x))
      : completeGridCards(value);
  }
  return out as T;
}

function divisionAbbrechend(level: Level, rng: Rng): Draft {
  const draft = divisionAbbrechendRaw(level, rng);
  return { ...draft, steps: completeGridCards(draft.steps) };
}

function divisionAbbrechendRaw(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const den = pick(rng, [2, 4, 4, 5, 5]);
    let num: number;
    do num = randInt(rng, 1, 9 * den - 1); while (num % den === 0 || gcd(num, den) !== 1);
    const f = { num, den };
    const res = toDec(f)!;
    const q = Math.floor(num / den), r = num % den;
    return {
      steps: [
        {
          ...step(
            `Dividiere schriftlich: ${num} : ${den}. Hinter dem Komma stehen schon Nullen. ${byMethod<"div", string>("div", { lang: "Zu jeder Ergebnisziffer erscheinen darunter die Zeilen für Produkt und Rest. Fülle sie aus.", kurz: "Zu jeder Ergebnisziffer erscheint darunter eine Zeile für den Rest und die heruntergeholte Ziffer. Fülle sie aus." })}`,
            [decDivBuild(D(num, 0), den, res.d, { guided: true }, { quotient: "gap", lines: "gap" })],
            `Wie oft passt ${den} in ${num}? Was machst du danach mit dem Rest?`,
            `${num} : ${den} = ${q} Rest ${r}. Mit der angehängten Null geht es weiter: ${num} : ${den} = ${fd(res)}.`,
            divWorked(f, res),
            `${num} : ${den} = ${q} Rest ${r}. Hole die Null hinter dem Komma herunter: Aus ${r} wird ${r * 10}. Wie oft passt ${den} in ${r * 10}?`,
          ),
          keyInstruction: `Dividiere schriftlich: ${num} : ${den}.`,
        },
        (() => {
          // zweiter Bruch zum Selbermachen: Nullen selbst anhängen, geprüft wird das Ergebnis
          let f2: Fr;
          do { const d2 = pick(rng, [2, 4, 5]); f2 = { num: randInt(rng, 1, 9 * d2 - 1), den: d2 }; } while (f2.num % f2.den === 0 || gcd(f2.num, f2.den) !== 1 || f2.num === num);
          const res2 = toDec(f2)!;
          return {
            ...step(
              `Wandle jetzt ${frText(f2)} selbst durch schriftliche Division in eine Dezimalzahl um. Die Kästchen sind für deine Notizen, hinter dem Komma kannst du Nullen anhängen. Geprüft wird das Ergebnis.`,
              [
                decDivBuild(D(f2.num, 0), f2.den, res2.d, { guided: false, freeZeros: res2.d + 1, showComma: true }, { quotient: "none", lines: "gap", freeZeros: res2.d + 1 }),
                text(fr(f2.num, f2.den), ` = ${f2.num} : ${f2.den} = `, dgap(res2, { mistakes: divWrong(f2) })),
              ],
              `Rechne wie eben: Wie oft passt ${f2.den} in ${f2.num}? Dann Komma setzen, Null anhängen und weiter teilen.`,
              `${f2.num} : ${f2.den} = ${fd(res2)}`,
              divWorked(f2, res2),
              `${f2.num} : ${f2.den} = ${Math.floor(f2.num / f2.den)} Rest ${f2.num % f2.den}. Mit einer angehängten Null werden aus dem Rest ${(f2.num % f2.den) * 10} Zehntel.`,
            ),
            keyInstruction: `Wandle ${frText(f2)} durch schriftliche Division in eine Dezimalzahl um.`,
          };
        })(),
      ],
    };
  }
  if (level === 2) {
    // zwei Brüche: Achtel und Sechzehntel
    const pair = [8, pick(rng, [8, 16, 16])].map((d) => { let n; do n = randInt(rng, 1, 3 * d - 1); while (n % 2 === 0); return { num: n, den: d }; });
    if (pair[0].num === pair[1].num && pair[0].den === pair[1].den) pair[1] = { num: pair[1].num + 2, den: pair[1].den };
    const lines = pair.flatMap((f) => {
      const res = toDec(f)!;
      return [
        decDivBuild(D(f.num, 0), f.den, res.d, { guided: false, freeZeros: res.d + 1, showComma: true }, { quotient: "none", lines: "gap", freeZeros: res.d + 1 }),
        text(fr(f.num, f.den), ` = ${f.num} : ${f.den} = `, dgap(res, { mistakes: divWrong(f) })),
      ];
    });
    const f0 = pair[0];
    return {
      steps: [{
        ...step(
          "Wandle durch schriftliche Division in eine Dezimalzahl um. Die Kästchen unter der Aufgabe und hinter dem Komma (zum Anhängen von Nullen) sind für deine Notizen. Geprüft wird das Ergebnis.",
          lines,
          `Wie oft passt ${f0.den} in ${f0.num}? Wann setzt du im Ergebnis das Komma?`,
          pair.map((f) => `${f.num} : ${f.den} = ${fd(toDec(f)!)}`).join("; "),
          divWorked(f0, toDec(f0)!),
          `${f0.num} : ${f0.den} = ${Math.floor(f0.num / f0.den)} Rest ${f0.num % f0.den}. Setze das Komma und hänge eine Null an: Aus ${f0.num % f0.den} wird ${(f0.num % f0.den) * 10}.`,
        ),
        keyInstruction: "Wandle durch schriftliche Division in eine Dezimalzahl um.",
      }],
    };
  }
  // Stufe 3: erst kürzen, dann dividieren
  const base = pick(rng, [{ n: 1, d: 4 }, { n: 3, d: 4 }, { n: 2, d: 5 }, { n: 3, d: 8 }, { n: 5, d: 8 }, { n: 7, d: 8 }, { n: 1, d: 8 }, { n: 7, d: 20 }, { n: 5, d: 16 }, { n: 4, d: 5 }, { n: 9, d: 20 }, { n: 7, d: 4 }, { n: 11, d: 8 }, { n: 3, d: 16 }, { n: 1, d: 5 }, { n: 3, d: 20 }, { n: 9, d: 8 }]);
  const k = pick(rng, [3, 6, 7, 9, 3, 7, 11]);
  const num = base.n * k, den = base.d * k;
  const r = reduce({ num, den });
  const res = toDec(r)!;
  return {
    steps: [
      step(
        "Kürze den Bruch vollständig.",
        [text(fr(num, den), " = ", fr(fgap(r.num, reduceMistakes({ num, den }, true)), fgap(r.den, reduceMistakes({ num, den }, false))))],
        `Nenne einen gemeinsamen Teiler von ${num} und ${den}.`,
        `${num}/${den} = ${frText(r)} (gekürzt durch ${num / r.num})`,
        [wk("Kürzen", `Zähler und Nenner haben den gemeinsamen Teiler ${num / r.num}. Du teilst beide dadurch.`, `${num}/${den} = ${frText(r)}`)],
      ),
      {
        ...step(
          `Wandle ${frText(r)} durch schriftliche Division in eine Dezimalzahl um. Die Kästchen sind für deine Notizen. Geprüft wird das Ergebnis.`,
          [
            decDivBuild(D(r.num, 0), r.den, res.d, { guided: false, freeZeros: res.d + 1, showComma: true }, { quotient: "none", lines: "gap", freeZeros: res.d + 1 }),
            text(fr(r.num, r.den), ` = ${r.num} : ${r.den} = `, dgap(res, { mistakes: divWrong(r) })),
          ],
          `Wie oft passt ${r.den} in ${r.num}? Wann setzt du im Ergebnis das Komma?`,
          `${r.num} : ${r.den} = ${fd(res)}`,
          divWorked(r, res),
          `Beginne mit ${r.num} : ${r.den} = ${Math.floor(r.num / r.den)} Rest ${r.num % r.den}. Hänge Nullen an und teile weiter, bis ein Rest 0 bleibt.`,
        ),
        keyInstruction: `Wandle ${frText(r)} durch schriftliche Division in eine Dezimalzahl um.`,
      },
    ],
  };
}

// periodisch-schreibweise ---------------------------------------------------------

function randomPer(rng: Rng, level: Level): Per {
  const int = rng() < 0.3 ? randInt(rng, 1, 9) : 0;
  const digit = () => String(randInt(rng, 1, 8));
  if (level === 1) return { int, pre: "", period: digit() };
  if (level === 2) {
    let a: string, b: string;
    do { a = digit(); b = String(randInt(rng, 0, 9)); } while (a === b);
    return { int, pre: "", period: a + b };
  }
  const preLen = pick(rng, [1, 1, 2]);
  const perLen = pick(rng, [1, 2]);
  for (;;) {
    const pre = Array.from({ length: preLen }, () => String(randInt(rng, 0, 9))).join("");
    let period = Array.from({ length: perLen }, () => String(randInt(rng, 0, 9))).join("");
    if (perLen === 2 && period[0] === period[1]) continue;
    if (!/[1-9]/.test(period) || /^9+$/.test(period)) continue;
    // Vorperiode wirklich nötig: letzte Vorperiodenziffer ≠ letzte Periodenziffer
    if (pre[pre.length - 1] === period[period.length - 1]) continue;
    if (perLen === 1) period = period[0];
    return { int, pre, period };
  }
}

function schreibweise(level: Level, rng: Rng): Draft {
  const p = randomPer(rng, level);
  const dots = dotsText(p, 9);
  const correct = perText(p);
  const notation = step(
    `Schreibe ${dots} mit Periodenstrich. Wähle die richtige Schreibweise.`,
    [choice(rng, [correct], sample(rng, perDistractors(p), 3), perCard(p))],
    `Bei ${dots}: Welche Ziffernfolge wiederholt sich? Markiere genau diese.`,
    `${dots} = ${correct}${p.pre ? `; die ${p.pre.length === 1 ? "Ziffer" : "Ziffern"} ${p.pre} ${p.pre.length === 1 ? "wiederholt" : "wiederholen"} sich nicht und ${p.pre.length === 1 ? "bekommt" : "bekommen"} keinen Strich.` : ""}`,
    [
      wk("Periode erkennen", `Es wiederholt sich immer ${p.period.length === 1 ? "die Ziffer" : "die Ziffernfolge"} ${p.period}.${p.pre ? ` Die ${p.pre.length === 1 ? "Ziffer" : "Ziffern"} ${p.pre} davor ${p.pre.length === 1 ? "wiederholt" : "wiederholen"} sich nicht.` : ""}`),
      wk("Periodenstrich setzen", `Der Strich steht genau über ${p.period.length === 1 ? "der wiederholten Ziffer" : "den wiederholten Ziffern"}${p.pre ? ", nicht über den Ziffern davor" : ""}.`, `${dots} = ${correct}`),
    ],
  );
  const startPos = p.pre.length + 1;
  const analyse = step(
    `Untersuche die Zahl ${dots}.`,
    [
      text("Die Periode hat die Länge ", gap(p.period.length, { mistakes: [m(p.period.length * 2, "Das ist die Periode zweimal. Die Länge zählt die Ziffern, die sich wiederholen, nur einmal.", "periode-doppelt", { row: 1 })] }), "."),
      ...(level === 3 ? [text("Die Periode beginnt an der ", gap(startPos, { mistakes: [m(1, "Die ersten Ziffern nach dem Komma wiederholen sich nicht. Wo fängt die Wiederholung an?", "periode-beginn", { row: 1 })] }), ". Stelle nach dem Komma.")] : []),
    ],
    `Welche Ziffernfolge kommt in ${dots} immer wieder? Zähle ihre Ziffern.`,
    `${dots}: Periode ${p.period}, Länge ${p.period.length}${level === 3 ? `, sie beginnt an der ${["ersten", "zweiten", "dritten", "vierten", "fünften"][startPos - 1] ?? `${startPos}.`} Stelle nach dem Komma` : ""}.`,
    [
      wk("Periode bestimmen", `In ${dots} wiederholt sich die Ziffernfolge ${p.period}.`),
      wk("Länge und Beginn", `Die Periode hat ${p.period.length} ${p.period.length === 1 ? "Ziffer" : "Ziffern"}${level === 3 ? ` und beginnt an der ${startPos}. Stelle nach dem Komma` : ""}.`),
    ],
    `In ${dots} wiederholt sich ${p.period}. Zähle die Ziffern der Periode und achte darauf, wo sie beginnt.`,
  );
  return { steps: level === 1 ? [notation] : [analyse, notation] };
}

// periodisch-umwandeln ---------------------------------------------------------

const UMWANDELN: Record<Level, Fr[]> = {
  1: Array.from({ length: 20 }, (_, i) => ({ num: i + 1, den: 3 })).filter((f) => f.num % 3 !== 0)
    .concat(Array.from({ length: 30 }, (_, i) => ({ num: i + 1, den: 9 })).filter((f) => f.num % 3 !== 0)),
  2: [1, 5, 7, 11, 13].map((n) => ({ num: n, den: 6 })).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14].map((n) => ({ num: n, den: 11 }))),
  3: [{ num: 1, den: 6 }, { num: 5, den: 6 }, { num: 1, den: 12 }, { num: 5, den: 12 }, { num: 7, den: 12 }, { num: 11, den: 12 }, { num: 1, den: 15 }, { num: 2, den: 15 }, { num: 4, den: 15 }, { num: 7, den: 15 },
    { num: 7, den: 30 }, { num: 11, den: 30 }, { num: 13, den: 30 }, { num: 1, den: 18 }, { num: 5, den: 18 }, { num: 7, den: 18 }, { num: 1, den: 22 }, { num: 3, den: 22 }, { num: 5, den: 22 }, { num: 1, den: 3 }, { num: 2, den: 3 }, { num: 4, den: 9 }],
};

function umwandeln(level: Level, rng: Rng): Draft {
  const r = pick(rng, UMWANDELN[level]);
  const p = frToPer(r)!;
  const count = Math.max(4, p.pre.length + 2 * p.period.length);
  const ds = perDigits(p, count);
  const notation = step(
    `Schreibe ${frText(r)} mit Periodenstrich. Wähle aus.`,
    [text(fr(r.num, r.den), ` = ${dotsText(p)} = `), choice(rng, [perText(p)], sample(rng, perDistractors(p), 3), perCard(p))],
    `Bei ${dotsText(p)}: Welche Ziffern wiederholen sich, welche stehen nur einmal davor?`,
    `${frText(r)} = ${dotsText(p)} = ${perText(p)}`,
  );
  if (level === 1) {
    const { node } = divisionTable(r.num, r.den, 3, true);
    return {
      steps: [
        step(
          `Rechne ${r.num} : ${r.den} schriftlich. Trage Ergebnis und Rest ein.`,
          [node],
          `Bei ${r.num} : ${r.den}: Was fällt dir an den Resten auf, wenn du weiter teilst?`,
          `Der Rest ist immer ${r.num % r.den}. Deshalb kommt immer wieder die Ziffer ${p.period}: ${dotsText(p)}`,
          undefined,
          `Bei ${r.num} : ${r.den} wiederholen sich die Reste. Sobald derselbe Rest wiederkommt, wiederholt sich die Ziffernfolge.`,
        ),
        notation,
      ],
    };
  }
  const digitsLine = text(fr(r.num, r.den), ` = ${r.num} : ${r.den} = `, gap(p.int), ",", ...ds.map((d) => digitGap(d)), "…");
  const divide = step(
    `Dividiere ${r.num} : ${r.den} schriftlich. Trage die ersten ${count} Ziffern nach dem Komma ein.`,
    [digitsLine],
    `Bei ${r.num} : ${r.den}: Schreib die Reste auf. Ab welchem Rest wiederholt sich die Ziffernfolge?`,
    `${r.num} : ${r.den} = ${dotsText(p)}`,
    undefined,
    level === 2
      ? Math.floor(r.num / r.den) === 0
        ? `Teile ${r.num} durch ${r.den}: Der Rest ist ${r.num % r.den}. Hänge an den Rest ${r.num % r.den} eine Null an und teile wieder durch ${r.den}.`
        : `Teile ${r.num} : ${r.den} = ${Math.floor(r.num / r.den)} Rest ${r.num % r.den}. Hänge an den Rest ${r.num % r.den} eine Null an und teile wieder durch ${r.den}.`
      : `Starte mit ${r.num} : ${r.den}. Nimm jeden Rest mal 10 und teile wieder durch ${r.den}.`,
  );
  if (level === 2) return { steps: [divide, notation] };
  const division = longDivision(r.num, r.den, count);
  const divisionWorked: WorkedLine[] = [{
    title: "Ganze und Rest bestimmen",
    text: "Teile zuerst den Zähler durch den Nenner und notiere den Rest.",
    calc: [`${r.num} : ${r.den} = ${division.int} Rest ${r.num % r.den}`],
  }];
  let remainder = r.num % r.den;
  const seenRemainders = new Map<number, number>();
  for (let index = 0; index < count; index++) {
    seenRemainders.set(remainder, index);
    const product = remainder * 10;
    const digit = Math.floor(product / r.den);
    const nextRemainder = product % r.den;
    const place = PLACE_LOW[index] ?? "nächste Dezimalstelle";
    divisionWorked.push({
      title: `${place[0].toLocaleUpperCase("de-DE")}${place.slice(1)} berechnen`,
      text: `Nimm den Rest ${remainder} mal zehn und teile durch den Nenner ${r.den}.`,
      calc: [`${remainder} · 10 = ${product}`, `${product} : ${r.den} = ${digit} Rest ${nextRemainder}`],
    });
    remainder = nextRemainder;
  }
  const repeatedRest = division.periodLen > 0 ? division.rests[division.preLen] : undefined;
  divisionWorked.push({
    title: "Periode erkennen",
    text: `Sobald derselbe Rest wiederkommt, beginnt dieselbe Ziffernfolge erneut${repeatedRest === undefined ? "" : `: Der Rest ${repeatedRest} kommt erneut vor`}. Die Periode ist ${p.period}.`,
  });
  divide.worked = divisionWorked;
  const k = pick(rng, [2, 3, 4, 5, 7]);
  const num = r.num * k;
  const den = r.den * k;
  return {
    steps: [
      step(
        "Kürze den Bruch vollständig.",
        [text(fr(num, den), " = ", fr(fgap(r.num, reduceMistakes({ num, den }, true)), fgap(r.den, reduceMistakes({ num, den }, false))))],
        `Nenne einen gemeinsamen Teiler von ${num} und ${den}.`,
        `${num}/${den} = ${frText(r)} (gekürzt durch ${k})`,
      ),
      divide,
      notation,
    ],
  };
}

// periodisch-abbrechend-entscheiden ---------------------------------------------------------

const ART = ["abbrechend", "periodisch"];
const isTerminating = (f: Fr) => toDec(f) !== null;

const artCard = (label: string): OptCard => {
  const rule = "Abbrechend ist ein Bruch, wenn sich der gekürzte Bruch auf einen Zehnerbruch erweitern lässt. Sonst geht die Division nie auf und die Zahl hat eine Periode.";
  const next = "Kürze den Bruch vollständig und prüfe, ob sich der Nenner zu zehn, hundert oder tausend ergänzen lässt.";
  return label === ART[0]
    ? oc("Prüfe noch einmal, ob die Division wirklich aufgeht.", "Abbrechen vermutet", "Du hast angenommen, dass die Division aufgeht und die Zahl abbricht.", rule, next, "Die Division geht nie auf: Die Zahl hat eine Periode.")
    : oc("Prüfe noch einmal, ob sich Ziffern wirklich immer wiederholen.", "Periode vermutet", "Du hast angenommen, dass sich Ziffern immer wiederholen.", rule, next, "Die Division geht auf: Die Zahl bricht ab.");
};

/** Karten zum Urteil bei Aussagen zu Periodenstrich und Einteilung */
const rfPerCard = (why: string) => (label: string): OptCard => (label === RF[0]
  ? oc("Prüfe die Aussage noch einmal an der Zahl.", "Falsches bestätigt", "Du hast die Aussage für richtig gehalten, obwohl sie nicht stimmt.",
    "Der Periodenstrich steht genau über den Ziffern, die sich wiederholen. Eine periodische Zahl hört nie auf, eine abbrechende hat am Ende nur Nullen.", "Schreibe die Zahl durch Division oder ausgeschrieben mit mehreren Wiederholungen auf und vergleiche.", why)
  : oc("Prüfe die Aussage noch einmal an der Zahl.", "Richtiges bezweifelt", "Du hast die Aussage für falsch gehalten, obwohl sie stimmt.",
    "Der Periodenstrich steht genau über den Ziffern, die sich wiederholen. Eine periodische Zahl hört nie auf, eine abbrechende hat am Ende nur Nullen.", "Schreibe die Zahl durch Division oder ausgeschrieben mit mehreren Wiederholungen auf und vergleiche.", why));

function abbrechendEntscheiden(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Stolperstellen zur Schreibweise und zur Einteilung
    interface St { s: string; ok: boolean; why: string }
    const pool: St[] = [];
    const p = randomPer(rng, pick(rng, [1, 2, 3]) as Level);
    const dots = dotsText(p);
    pool.push({ s: `${dots} = ${perText(p)}`, ok: true, why: `Die Periode ist ${p.period}.` });
    const wrongNot = pick(rng, perDistractors(p).filter((t) => t.includes("̅")));
    pool.push({ s: `${dots} = ${wrongNot}`, ok: false, why: `Richtig wäre ${perText(p)}.` });
    const per = pick(rng, [{ num: 2, den: 9 }, { num: 1, den: 3 }, { num: 5, den: 6 }, { num: 4, den: 9 }, { num: 2, den: 3 }, { num: 7, den: 9 }]);
    const pp = frToPer(per)!;
    const trunc = `${fmt(pp.int)},${perDigits(pp, 3).join("")}`;
    pool.push({ s: `${frText(per)} = ${trunc}`, ok: false, why: `${frText(per)} = ${perText(pp)} – die Ziffern hören nie auf.` });
    const term = pick(rng, [{ num: 7, den: 20 }, { num: 3, den: 8 }, { num: 9, den: 12 }, { num: 6, den: 15 }, { num: 21, den: 28 }, { num: 3, den: 40 }]);
    pool.push({ s: `${frText(term)} ist eine periodische Dezimalzahl.`, ok: false, why: `${frText(term)} = ${fd(toDec(term)!)} bricht ab.` });
    const per2 = pick(rng, [{ num: 5, den: 12 }, { num: 4, den: 15 }, { num: 1, den: 6 }, { num: 7, den: 30 }, { num: 2, den: 11 }]);
    pool.push({ s: `${frText(per2)} ist eine periodische Dezimalzahl.`, ok: true, why: `${frText(per2)} = ${perText(frToPer(per2)!)}` });
    pool.push({ s: `${perText(pp)} = ${fmt(pp.int)},${pp.pre}${pp.period}`, ok: false, why: `${fmt(pp.int)},${pp.pre}${pp.period} bricht ab, ${perText(pp)} nicht.` });
    // Richtig-Quote etwa 45 %: ein bis zwei richtige Aussagen von vier
    const flags = quota(rng, 4, 0.45);
    const right = shuffle(rng, pool.filter((x) => x.ok));
    const wrong = shuffle(rng, pool.filter((x) => !x.ok));
    const rows = shuffle(rng, flags.map((f) => (f && right.length ? right.pop() : wrong.length ? wrong.pop() : right.pop())).filter((x): x is St => !!x));
    return {
      steps: [step(
        "Stimmt die Aussage? Wähle richtig oder falsch.",
        [{ t: "table", head: [["Aussage"], ["stimmt?"]], rows: rows.map((r): Inline[][] => [[r.s], [sel(RF, r.ok ? 0 : 1, rfPerCard(r.why))]]) }],
        `Prüfe die erste Aussage „${rows[0].s}“: Schreib die Zahl mit mehreren Nachkommastellen aus. Hört sie auf, oder wiederholt sie sich?`,
        rows.map((r) => `${r.ok ? "richtig" : "falsch"}: ${r.why}`).join("; "),
        rows.map((r) => wk(r.ok ? "Aussage stimmt" : "Aussage stimmt nicht", r.why)),
      )],
    };
  }
  const fracs: Fr[] = [];
  const has = (f: Fr) => fracs.some((g) => g.num === f.num && g.den === f.den);
  let guard = 0;
  while (fracs.length < 4 && guard++ < 200) {
    let f: Fr;
    if (level === 1) {
      const den = fracs.length < 2 ? pick(rng, [3, 4]) : pick(rng, [2, 3, 4, 5, 6, 8, 9]);
      let num: number;
      do num = randInt(rng, 1, den * 2 - 1); while (gcd(num, den) !== 1);
      f = { num, den };
    } else {
      // gekürzt entscheidet: 6/15 = 2/5 bricht ab, 4/6 = 2/3 nicht
      const base = pick(rng, [{ num: 2, den: 5 }, { num: 3, den: 4 }, { num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 5 }, { num: 1, den: 5 }, { num: 3, den: 8 }, { num: 2, den: 3 }, { num: 1, den: 3 }, { num: 5, den: 6 }, { num: 4, den: 9 }, { num: 7, den: 12 }, { num: 1, den: 6 }]);
      const k = isTerminating(base) ? pick(rng, [3, 6, 9, 7]) : pick(rng, [2, 4, 5, 10]);
      f = { num: base.num * k, den: base.den * k };
    }
    if (!has(f)) fracs.push(f);
  }
  // beide Sorten sollen vorkommen
  if (fracs.every(isTerminating)) fracs[3] = level === 1 ? { num: 1, den: 3 } : { num: 8, den: 12 };
  if (!fracs.some(isTerminating)) fracs[3] = level === 1 ? { num: 3, den: 4 } : { num: 9, den: 12 };
  return {
    steps: [step(
      "Entsteht eine abbrechende oder eine periodische Dezimalzahl?",
      [{ t: "table", head: [["Bruch"], ["Dezimalzahl"]], rows: fracs.map((f) => [[fr(f.num, f.den)], [sel(ART, isTerminating(f) ? 0 : 1, artCard)]]) }],
      level === 1 ? `Kannst du ${frText(fracs[0])} auf den Nenner 10, 100 oder 1000 erweitern?` : `Kürze ${frText(fracs[0])} zuerst. Lässt sich der gekürzte Nenner auf 10, 100 oder 1000 erweitern?`,
      fracs.map((f) => { const r = reduce(f); return `${frText(f)}${r.den !== f.den ? " = " + frText(r) : ""} = ${frDecText(r)}`; }).join("; "),
      undefined,
      level === 2 ? `Bei ${frText(fracs[0])}: Der gekürzte Nenner ist ${reduce(fracs[0]).den}. Prüfe, ob er sich auf 10, 100 oder 1000 erweitern lässt.` : undefined,
    )],
  };
}

// periodisch-zuordnen ---------------------------------------------------------

function periodischZuordnen(level: Level, rng: Rng): Draft {
  const poolOf: Record<Level, Fr[]> = {
    1: [{ num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 4 }, { num: 1, den: 5 }, { num: 2, den: 5 }, { num: 1, den: 3 }, { num: 2, den: 3 }, { num: 1, den: 8 }, { num: 1, den: 10 }, { num: 3, den: 5 }],
    2: [{ num: 1, den: 3 }, { num: 2, den: 3 }, { num: 1, den: 6 }, { num: 5, den: 6 }, { num: 1, den: 9 }, { num: 2, den: 9 }, { num: 4, den: 9 }, { num: 5, den: 9 }, { num: 7, den: 9 }, { num: 1, den: 12 }, { num: 5, den: 12 }],
    3: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ num: n, den: 11 })),
  };
  let chosen = sample(rng, poolOf[level], 4);
  if (level === 3) chosen = [...sample(rng, poolOf[3], 3), pick(rng, [{ num: 1, den: 9 }, { num: 2, den: 9 }, { num: 1, den: 3 }, { num: 1, den: 6 }])];
  const pairs = chosen.map((f) => ({ left: frText(f), right: frDecText(f) }));
  // Ablenker rechts: typische Verwechslung (1/4 ↔ 0,4; 2/11 ↔ 0,8̅1̅; 2/3 ↔ 0,6)
  const extras: string[] = [];
  for (const f of chosen) {
    if (level === 1 && f.den < 10) extras.push(fd(D(f.den, 1)));
    const p = frToPer(f);
    if (p && level === 2) extras.push(`${fmt(p.int)},${p.pre}${p.period}`);
    if (p && level === 3 && p.period.length === 2) extras.push(perText({ int: 0, pre: "", period: p.period[1] + p.period[0] }));
  }
  const rights = new Set(pairs.map((pair) => pair.right));
  const extra = shuffle(rng, extras.filter((e) => !rights.has(e)));
  const firstF = chosen[0];
  const firstDec = toDec(firstF);
  const firstPlace = firstDec ? P10(firstDec.d) : 0;
  const firstFactor = firstDec ? firstPlace / firstF.den : 0;
  const retry = firstDec
    ? firstFactor === 1
      ? undefined
      : `Erweitere ${frText(firstF)} auf ${fmt(firstPlace)}: ${firstF.den} · ${firstFactor} = ${fmt(firstPlace)}.`
    : `Teile ${firstF.num} : ${firstF.den} = ${Math.floor(firstF.num / firstF.den)} Rest ${firstF.num % firstF.den}. Hänge an den Rest ${firstF.num % firstF.den} eine Null an und teile wieder durch ${firstF.den}.`;
  return {
    steps: [step(
      "Ordne jedem Bruch die passende Dezimalzahl zu. Eine Dezimalzahl bleibt übrig.",
      [matchNode(rng, pairs, extra.slice(0, 1), (left, right) => {
        const hasBar = right.includes("̅");
        const leftPeriodic = pairs.find((pair) => pair.left === left)?.right.includes("̅") ?? false;
        const rule = "Erweitere den Bruch auf einen Zehnerbruch oder dividiere den Zähler durch den Nenner. Hört die Division nie auf, hat die Zahl einen Periodenstrich.";
        const next = "Dividiere den Zähler durch den Nenner und vergleiche mit der Dezimalzahl.";
        return leftPeriodic && !hasBar
          ? oc("Prüfe, ob die Division bei diesem Bruch aufgeht.", "Periode übersehen", "Bei diesem Bruch hört die Division nie auf, du hast aber eine abbrechende Dezimalzahl gewählt.", rule, next, `${left} = ${pairs.find((pair) => pair.left === left)?.right}.`)
          : !leftPeriodic && hasBar
            ? oc("Prüfe, ob die Division bei diesem Bruch aufgeht.", "Periode vermutet", "Bei diesem Bruch geht die Division auf, du hast aber eine periodische Dezimalzahl gewählt.", rule, next, `${left} = ${pairs.find((pair) => pair.left === left)?.right}.`)
            : oc("Prüfe, ob diese Dezimalzahl zum Bruch passt.", "Anderer Wert", "Diese Dezimalzahl hat einen anderen Wert als der Bruch.", rule, next, `${left} = ${pairs.find((pair) => pair.left === left)?.right}.`);
      })],
      level === 3 ? `Nimm ${frText(chosen[0])}: Welche Ziffernfolge wiederholt sich bei den Elfteln?` : `Nimm ${pairs[0].left}: Geht die Division auf oder wiederholt sich eine Ziffernfolge?`,
      pairs.map((pair) => `${pair.left} = ${pair.right}`).join("; "),
      pairs.map((pair) => wk("Bruch in Dezimalzahl", "Erweitere auf einen Zehnerbruch oder dividiere den Zähler durch den Nenner.", `${pair.left} = ${pair.right}`)),
      retry,
    )],
  };
}

// periodisch-muster ---------------------------------------------------------

function muster(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const base = pick(rng, [{ num: 1, den: 2 }, { num: 1, den: 4 }, { num: 3, den: 4 }, { num: 1, den: 5 }, { num: 2, den: 5 }, { num: 3, den: 5 }, { num: 4, den: 5 }, { num: 1, den: 8 }, { num: 3, den: 8 }, { num: 3, den: 2 }, { num: 5, den: 4 }, { num: 7, den: 5 }]);
    const startExp = base.den <= 5 ? pick(rng, [0, 0, 1]) : 0;
    const dens = [0, 1, 2].map((e) => base.den * P10(startExp + e));
    const decs = dens.map((d) => toDec({ num: base.num, den: d })!);
    const dir = rng() < 0.5;
    return {
      steps: [
        step(
          "Schreibe als Dezimalzahl.",
          dens.map((d, i) => text(fr(base.num, d), " = ", dgap(decs[i], { mistakes: i > 0 ? [m(val(decs[i - 1]), `Der Nenner ist 10-mal so groß wie bei ${base.num}/${dens[i - 1]}. Dann ist auch die Zahl nicht mehr gleich groß.`, "muster-gleich")] : [] }))),
          `Vergleiche ${base.num}/${dens[0]} und ${base.num}/${dens[1]}: Was ändert sich am Nenner?`,
          dens.map((d, i) => `${base.num}/${d} = ${fd(decs[i])}`).join("; "),
          undefined,
          `Der Nenner wird von ${dens[0]} zu ${dens[1]} 10-mal größer. Die Zahl wird dann 10-mal kleiner.`,
        ),
        step(
          "Ergänze die Regel.",
          [text(`Wenn der Nenner ${dir ? "10-mal so groß" : "durch 10 geteilt"} wird, rückt das Komma um eine Stelle nach `, sel(["links", "rechts"], dir ? 0 : 1, (label) => oc(
            "Vergleiche noch einmal deine Ergebnisse von oben.", "Richtung falsch", `Du hast das Komma nach ${label} geschoben, es rückt aber in die andere Richtung.`,
            "Wird der Nenner größer, wird die Zahl kleiner und das Komma rückt nach links. Wird der Nenner kleiner, wird die Zahl größer und das Komma rückt nach rechts.",
            "Schau, ob deine Zahl beim größeren Nenner größer oder kleiner wird.", `Bei ${dir ? "größerem" : "kleinerem"} Nenner rückt das Komma nach ${dir ? "links" : "rechts"}.`)), ".")],
          `Vergleiche ${base.num}/${dens[0]} und ${base.num}/${dens[1]}: In welche Richtung wandert das Komma?`,
          dir ? `Nenner mal 10; Zahl wird 10-mal kleiner; Komma eine Stelle nach links: ${fd(decs[0])} wird zu ${fd(decs[1])}.` : `Nenner durch 10; Zahl wird 10-mal größer; Komma eine Stelle nach rechts: ${fd(decs[1])} wird zu ${fd(decs[0])}.`,
          [
            wk("Nenner vergleichen", dir ? "Der Nenner wird mit 10 multipliziert." : "Der Nenner wird durch 10 geteilt.", dir ? `${base.num}/${dens[0]} → ${base.num}/${dens[1]}` : `${base.num}/${dens[1]} → ${base.num}/${dens[0]}`),
            wk("Wirkung auf die Zahl", dir ? `Die Zahl wird 10-mal kleiner: ${fd(decs[0])} wird zu ${fd(decs[1])}. Das Komma rückt eine Stelle nach links.` : `Die Zahl wird 10-mal größer: ${fd(decs[1])} wird zu ${fd(decs[0])}. Das Komma rückt eine Stelle nach rechts.`),
          ],
        ),
      ],
    };
  }
  const den = level === 2 ? 9 : 11;
  const unitPer = (k: number) => frToPer({ num: k, den })!;
  const given = level === 2 ? [1, 2, 3] : [1, 2, 3];
  const pool = level === 2 ? [4, 5, 6, 7, 8, 10, 11, 13, 14, 16, 17, 20, 22] : [4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16];
  const ask = sample(rng, pool, 2).sort((a, b) => a - b);
  const givenText = given.map((k) => `${k}/${den} = ${dotsText(unitPer(k), level === 2 ? 5 : 6)}`).join("   ");
  const line = (k: number) => {
    const p = unitPer(k);
    const n = level === 2 ? 3 : 4;
    const ds = perDigits(p, n);
    return text(fr(k, den), " = ", gap(p.int), ",", ...ds.map((d) => digitGap(d)), "…");
  };
  return {
    intro: [text(givenText)],
    steps: [step(
      `Setze das Muster fort. Schreibe ${ask.map((k) => `${k}/${den}`).join(" und ")} als Dezimalzahl.`,
      ask.map(line),
      level === 2 ? `Bei ${ask[0]}/9: Wie oft passt die 9 in ${ask[0]}, und welcher Rest bleibt?` : ask[0] > 11 ? `Teile ${ask[0]} : 11 mit Rest. Für den Rest-Bruch hilft das Muster 09, 18, 27 …` : `${ask[0]}/11 ist ${ask[0]}-mal so viel wie 1/11. Wie hängt die Zahl für ${ask[0]}/11 mit 09, 18, 27 … zusammen?`,
      ask.map((k) => `${k}/${den} = ${dotsText(unitPer(k))} = ${perText(unitPer(k))}`).join("; "),
      ask.map((k) => wk(`${k}/${den} ausschreiben`, level === 3 ? `Teile mit Rest: ${k} : 11 = ${Math.floor(k / 11)} Rest ${k % 11}. Also ${k}/${den} = ${ganze(Math.floor(k / 11))} + ${frText({ num: k % 11, den })}.` : "Vergleiche den Zähler mit der Ziffer, die sich wiederholt.", `${k}/${den} = ${dotsText(unitPer(k))}`, `${dotsText(unitPer(k))} = ${perText(unitPer(k))}`)),
      level === 3
        ? ask[0] > 11 ? `${ask[0]} : 11 = ${Math.floor(ask[0] / 11)} Rest ${ask[0] % 11}. Die Periode von ${ask[0] % 11}/11 ist ${ask[0] % 11} · 9, zweistellig geschrieben.` : `Die Periode von 1/11 ist 09. Für ${ask[0]}/11 rechnest du ${ask[0]} · 9 und schreibst das Ergebnis zweistellig.`
        : `Teile ${ask[0]} : ${den} = ${Math.floor(ask[0] / den)} Rest ${ask[0] % den}. Nimm den Rest dann mal 10.`,
    )],
  };
}

// periodisch-vergleichen ---------------------------------------------------------

type Num = { text: string; f: Fr };
const perNum = (p: Per): Num => ({ text: perText(p), f: perToFr(p) });
const decNum = (x: Dec): Num => ({ text: fd(x), f: reduce({ num: x.n, den: P10(x.d) }) });

function periodischVergleichen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // gemischt mit Brüchen ordnen
    const base = pick(rng, [{ num: 1, den: 3 }, { num: 2, den: 3 }, { num: 1, den: 6 }, { num: 5, den: 6 }, { num: 4, den: 9 }, { num: 2, den: 11 }, { num: 5, den: 11 }, { num: 7, den: 9 },
      { num: 1, den: 9 }, { num: 5, den: 9 }, { num: 5, den: 12 }, { num: 7, den: 12 }, { num: 3, den: 11 }, { num: 4, den: 3 }, { num: 7, den: 6 }, { num: 8, den: 9 }]);
    const p = frToPer(base)!;
    const nums: Num[] = [{ text: frText(base), f: base }];
    const addNum = (x: Num) => { if (!nums.some((y) => cmpFr(y.f, x.f) === 0) && !nums.some((y) => y.text === x.text)) nums.push(x); };
    const trunc = perDigits(p, 2);
    const t2 = D(p.int * 100 + trunc[0] * 10 + trunc[1], 2);
    addNum(decNum(t2));
    addNum(decNum(D(t2.n + 1, 2)));
    addNum(perNum({ int: p.int, pre: "", period: String(trunc[0]) + String(trunc[1] === trunc[0] ? (trunc[1] + 1) % 10 : trunc[1]) }));
    addNum(decNum(D(p.int * 10 + trunc[0], 1)));
    addNum(perNum({ int: p.int, pre: String(trunc[0]), period: String((trunc[1] + 1) % 10 || 1) }));
    const items = sample(rng, nums, 5);
    if (!items.some((x) => x.text === frText(base))) items[0] = nums[0];
    const sorted = [...items].sort((a, b) => cmpFr(a.f, b.f));
    return {
      steps: [step(
        "Ordne die Zahlen der Größe nach.",
        [sortNode(rng, items.map((x, i) => ({ text: x.text, key: i })).map((it) => ({ text: it.text, key: sorted.indexOf(items[it.key]) })), true, "die kleinste zuerst")],
        `Schreib ${items.find((x) => x.text.includes("/"))?.text ?? items[0].text} und ${items.find((x) => x.text.includes("̅"))?.text ?? items[0].text} mit mehreren Nachkommastellen aus. Vergleiche dann Stelle für Stelle.`,
        sorted.map((x) => (x.text.includes("/") ? `${x.text} = ${frDecText(x.f)}` : x.text)).join(" < "),
        [
          wk("Als Dezimalzahlen schreiben", "Schreibe alle Zahlen mit mehreren Nachkommastellen aus, auch die Brüche und die Zahlen mit Periode.", ...items.filter((x) => x.text.includes("/")).map((x) => `${x.text} = ${frDecText(x.f)}`), ...items.filter((x) => x.text.includes("̅")).flatMap((x) => { const per = frToPer(x.f); return per ? [`${x.text} = ${dotsText(per, 8)}`] : []; })),
          wk("Ordnen", "Vergleiche die ausgeschriebenen Zahlen Stelle für Stelle von links.", sorted.map((x) => x.text).join(" < ")),
        ],
        `Wandle zuerst ${frText(base)} um: ${frDecText(base)}. Dann vergleichst du alle Zahlen Stelle für Stelle.`,
      )],
    };
  }
  const rows: { a: Num; b: Num }[] = [];
  let guard = 0;
  while (rows.length < 3 && guard++ < 100) {
    const p: Per = level === 1
      ? (rng() < 0.6 ? { int: pick(rng, [0, 0, 1, 2]), pre: "", period: String(randInt(rng, 1, 8)) } : { int: 0, pre: String(randInt(rng, 1, 9)), period: String(randInt(rng, 1, 8)) })
      : randomPer(rng, pick(rng, [2, 2, 3]) as Level);
    if (p.pre && p.pre === p.period) continue;
    const ds = perDigits(p, 4);
    const a = perNum(p);
    let b: Num;
    if (level === 1) {
      // Periode gegen abbrechende Zahl mit denselben Anfangsziffern (0,3̅ und 0,33)
      const len = randInt(rng, 1, 3);
      const cut = ds.slice(0, len).reduce((x, y) => x * 10 + y, p.int);
      const x = pick(rng, [D(cut, len), D(cut + 1, len)]);
      b = decNum(x);
      if (x.n % 10 === 0) continue;
    } else {
      // zwei Perioden mit gleichem Anfang (0,3̅ und 0,3̅4̅; 0,1̅8̅ und 0,18̅)
      const variants: Per[] = [
        { int: p.int, pre: "", period: String(ds[0]) },
        { int: p.int, pre: String(ds[0]), period: String(ds[1]) },
        { int: p.int, pre: "", period: String(ds[0]) + String(ds[1]) },
        { int: p.int, pre: String(ds[0]) + String(ds[1]), period: String((ds[2] + randInt(rng, 1, 8)) % 10 || 1) },
      ].filter((q) => !samePer(q, p) && /[1-9]/.test(q.period) && !/^9+$/.test(q.period) && !(q.pre && q.pre[q.pre.length - 1] === q.period[q.period.length - 1] && q.period.length === 1));
      if (!variants.length) continue;
      b = perNum(pick(rng, variants));
    }
    if (rows.some((r) => r.a.text === a.text && r.b.text === b.text)) continue;
    rows.push(rng() < 0.5 ? { a, b } : { a: b, b: a });
  }
  const expand = (x: Num) => (x.text.includes("̅") ? dotsText(frToPer(x.f)!) : x.text);
  const firstPer = rows[0].a.text.includes("̅") ? rows[0].a : rows[0].b;
  const firstOther = firstPer === rows[0].a ? rows[0].b : rows[0].a;
  return {
    steps: [step(
      "Setze <, > oder = ein.",
      rows.map((r) => text(r.a.text + " ", cmpSel(cmpIdx(cmpFr(r.a.f, r.b.f))), " " + r.b.text)),
      `Schreib ${rows[0].a.text} und ${rows[0].b.text} mit mehreren Nachkommastellen aus. Vergleiche dann Stelle für Stelle.`,
      rows.map((r) => `${expand(r.a)} ${CMP[cmpIdx(cmpFr(r.a.f, r.b.f))]} ${expand(r.b)}`).join("; "),
      undefined,
      `Schreibe ${firstPer.text} aus: ${expand(firstPer)}. Vergleiche dann mit ${firstOther.text}.`,
    )],
  };
}

// ===========================================================================
// Streifzug: Unendliche Dezimalzahlen in Brüche umwandeln
// ===========================================================================

// periodisch-in-bruch ---------------------------------------------------------

function inBruch(level: Level, rng: Rng): Draft {
  let p: Per;
  if (level === 1) p = { int: 0, pre: "", period: String(randInt(rng, 1, 8)) };
  else if (level === 2) {
    let a: number, b: number;
    do { a = randInt(rng, 0, 9); b = randInt(rng, 0, 9); } while (a === b || (a === 0 && b === 0));
    p = { int: 0, pre: "", period: `${a}${b}` };
  } else if (rng() < 0.5) {
    let a: number, b: number;
    do { a = randInt(rng, 0, 9); b = randInt(rng, 0, 9); } while (a === b);
    p = { int: randInt(rng, 1, 5), pre: "", period: `${a}${b}` };
  } else {
    let per: string;
    do per = String(randInt(rng, 101, 998)); while (per[0] === per[1] && per[1] === per[2]);
    p = { int: 0, pre: "", period: per };
  }
  const L = p.period.length;
  const factor = P10(L);
  const x = dotsText(p, 8);
  const shifted = Number(`${p.int}${p.period}`); // Ganze nach der Verschiebung
  const shiftedText = `${fmt(shifted)},${perDigits(p, 8).join("")}…`;
  const xDigits = x.slice(x.indexOf(",") + 1);
  const diff = shifted - p.int; // (Stufenzahl − 1) · x
  const nines = factor - 1;
  const raw = { num: diff, den: nines };
  const r = reduce(raw);
  const second = level === 1 ? pick(rng, [1, 2, 3, 4, 5, 6, 7, 8].filter((a) => String(a) !== p.period)) : 0;
  const factorMistakes = [m(L === 1 ? 100 : 10, `Die Periode hat ${L === 1 ? "eine Ziffer" : L + " Ziffern"}. Das Komma muss um genau ${L === 1 ? "eine Stelle" : L + " Stellen"} rücken.`, "stufenzahl")];
  return {
    steps: [
      step(
        `Multipliziere ${x} mit der passenden Stufenzahl, sodass sich das Komma um eine ganze Periode verschiebt.`,
        [text(`${x} · `, gap(factor, { mistakes: factorMistakes }), " = ", gap(shifted), `,${perDigits(p, 8).join("")}…`)],
        `Bei ${x}: Wie viele Ziffern wiederholen sich? So viele Stellen rückt das Komma.`,
        `${x} · ${fmt(factor)} = ${shiftedText}`,
        undefined,
        level === 1
          ? `In ${x} wiederholt sich der Block ${p.period}. Wie viele Ziffern hat dieser Block?`
          : `Die Periode ${p.period} hat ${L} ${L === 1 ? "Ziffer" : "Ziffern"}. Also rückt das Komma um ${L} ${L === 1 ? "Stelle" : "Stellen"}.`,
      ),
      step(
        "Ziehe die Ausgangszahl ab. Die Nachkommastellen fallen weg.",
        [text(`${shiftedText} − ${x} = `, gap(diff, { mistakes: [m(shifted, "Zieh auch die Ganzen der Ausgangszahl ab.", "ganze-abziehen")] }))],
        `Schreib ${x} und ${fmt(factor)} · ${x} mit gleich vielen Nachkommastellen. Welche Stellen heben sich beim Abziehen auf?`,
        `${shiftedText} − ${x} = ${fmt(diff)}`,
        undefined,
        level === 1
          ? `Schreib ${shiftedText} und ${x} untereinander, mit gleich vielen Nachkommastellen.`
          : `Schreib ${fmt(shifted)},${xDigits} und ${x} mit gleich vielen Nachkommastellen untereinander. Die Nachkommastellen sind bei beiden gleich.`,
      ),
      step(
        `Du hast ${fmt(factor)}-mal minus 1-mal die Zahl gerechnet. Bilde die Umkehraufgabe und kürze vollständig.`,
        [
          text(gap(nines, { mistakes: [m(factor, `Du hast ${fmt(factor)}-mal die Zahl genommen und 1-mal abgezogen.`, "umkehr-faktor")] }), ` · ${x} = ${fmt(diff)}`),
          text(`${x} = ${fmt(diff)} : ${fmt(nines)} = `, fr(fgap(r.num, gcd(diff, nines) > 1 ? reduceMistakes(raw, true) : []), fgap(r.den, gcd(diff, nines) > 1 ? reduceMistakes(raw, false) : []))),
        ],
        `Du hast ${fmt(factor)} gleiche Summanden ${x} und nimmst einen weg. Wie schreibst du das als Produkt?`,
        `${fmt(nines)} · ${x} = ${fmt(diff)} → ${perText(p)} = ${fmt(diff)}/${fmt(nines)}${r.den !== nines ? ` = ${frText(r)}` : ""}`,
      ),
      ...(second ? [secondStep(second)] : []),
    ],
  };
}

/** Stufe 1: dieselbe Rechnung noch einmal kurz – mit 10 malnehmen, abziehen, durch 9 teilen */
function secondStep(a: number): Step {
  const p: Per = { int: 0, pre: "", period: String(a) };
  const r = reduce({ num: a, den: 9 });
  return step(
    `Rechne genauso: Schreibe ${dotsText(p, 6)} als vollständig gekürzten Bruch.`,
    [
      text(`${dotsText(p, 6)} · 10 = ${a},${String(a).repeat(5)}…   ${a},${String(a).repeat(5)}… − ${dotsText(p, 6)} = `, gap(a)),
      text(`${dotsText(p, 6)} = `, fr(fgap(r.num, r.den !== 9 ? reduceMistakes({ num: a, den: 9 }, true) : []), fgap(r.den, r.den !== 9 ? reduceMistakes({ num: a, den: 9 }, false) : []))),
    ],
    `Nimm ${dotsText(p, 6)} mit 10 mal. Welche Ziffern fallen beim Abziehen weg?`,
    `9 · ${dotsText(p, 6)} = ${a} → ${perText(p)} = ${a}/9${r.den !== 9 ? ` = ${frText(r)}` : ""}`,
  );
}

// periodisch-neuntel-regel ---------------------------------------------------------

function neuntelRegel(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const ab = pick(rng, [12, 15, 18, 21, 24, 27, 36, 42, 45, 48, 54, 57, 63, 72, 75, 78, 81, 84, 87, 93, 96, 51, 39, 33 + 1]);
    const p: Per = { int: 0, pre: "", period: String(ab).padStart(2, "0") };
    const raw = { num: ab, den: 99 };
    const r = reduce(raw);
    const q = { int: 0, pre: "", period: String(pick(rng, [13, 17, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89]).toString()) };
    return {
      steps: [
        step(
          "Wende die Regel an: Schreibe als Bruch mit dem Nenner 99. Kürze dann vollständig.",
          [text(`${perText(p)} = `, fr(fgap(ab), fgap(99, [m(9, "Zähle die Ziffern der Periode: So viele Neunen stehen im Nenner.", "neunundneunzig")])), " = ", fr(fgap(r.num, reduceMistakes(raw, true)), fgap(r.den, reduceMistakes(raw, false))))],
          `Welche Ziffern stehen unter dem Periodenstrich, und wie viele Neunen braucht der Nenner? Lässt sich der Bruch danach kürzen?`,
          gcd(ab, 99) === 1 ? `${perText(p)} = ${ab}/99 (nicht kürzbar)` : `${perText(p)} = ${ab}/99 = ${frText(r)} (gekürzt durch ${gcd(ab, 99)})`,
          undefined,
        ),
        step(
          "Schreibe als Bruch.",
          [text(`${perText(q)} = `, fr(fgap(Number(q.period)), fgap(99, [m(9, "Zähle die Ziffern der Periode: So viele Neunen stehen im Nenner.", "neunundneunzig")])))],
          `Prüfe ${perText(q)}: Welche Ziffern wiederholen sich, und wie viele Neunen gehören in den Nenner?`,
          `${perText(q)} = ${q.period}/99 (nicht kürzbar)`,
          undefined,
        ),
      ],
    };
  }
  const as = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8], 3);
  const ints = level === 2 ? as.map(() => randInt(rng, 1, 25)) : [0, 0, 0];
  const pers = as.map((a, i): Per => ({ int: ints[i], pre: "", period: String(a) }));
  const forward = pers.slice(0, 2).map((p, i) => {
    const a = as[i];
    const frac = level === 2 ? fr(fgap(a, [m(ints[i] * 9 + a, "Schreib die Ganzen vor den Bruch – als gemischte Zahl.", "ganze-vor-bruch", { row: i })]), 9, gap(ints[i])) : fr(fgap(a, [m(1, "Die Periodenziffer kommt in den Zähler.", "neuntel-zaehler", { row: i })]), 9);
    return text(`${perText(p)} = `, frac);
  });
  const last = pers[2];
  const back = text(level === 2 ? fr(as[2], 9, ints[2]) : fr(as[2], 9), " = ", gap(last.int), ",", digitGap(as[2]), digitGap(as[2]), digitGap(as[2]), "…");
  return {
    intro: [text("Regel: ", fr(1, 9), " = 0,111…  also  ", fr(4, 9), " = 0,444…")],
    steps: [step(
      level === 2 ? "Schreibe als gemischte Zahl mit dem Nenner 9 – und umgekehrt." : "Schreibe als Bruch mit dem Nenner 9 – und umgekehrt.",
      [...forward, back],
      level === 2 ? `Bei ${perText(pers[0])}: Welche Ganzen stehen vor dem Bruch, welche Ziffer kommt in den Zähler?` : `Bei ${perText(pers[0])}: Welche Ziffer wiederholt sich, und was steht dann im Zähler?`,
      [...pers.slice(0, 2).map((p, i) => `${perText(p)} = ${ints[i] ? ints[i] + " " : ""}${as[i]}/9`), `${ints[2] ? ints[2] + " " : ""}${as[2]}/9 = ${dotsText(last)}`].join("; "),
      [
        ...pers.slice(0, 2).map((p, i) => wk(`${perText(p)} als Bruch`, level === 2 ? "Die Ganzen bleiben stehen, die Periodenziffer kommt in den Zähler, der Nenner ist 9." : "Die Periodenziffer kommt in den Zähler, der Nenner ist 9.", `${perText(p)} = ${ints[i] ? ints[i] + " " : ""}${as[i]}/9`)),
        wk("Zurück zur Dezimalzahl", "Der Zähler ist die Periodenziffer, die sich immer wiederholt.", `${ints[2] ? ints[2] + " " : ""}${as[2]}/9 = ${dotsText(last)}`),
      ],
    )],
  };
}

// periodisch-siebtel ---------------------------------------------------------

const SEVENTH = "142857";

function siebtel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const p = frToPer({ num: 1, den: 7 })!;
    const shown = perDigits(p, 6);
    const holeSet = new Set(sample(rng, [0, 1, 2, 3, 4, 5], pick(rng, [3, 3, 2, 4])));
    const firstHole = [...holeSet].sort((a, b) => a - b)[0];
    const ORD = ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten"];
    return {
      intro: [text("Bei Siebteln wiederholt sich eine Folge aus 6 Ziffern. Bei ", fr(1, 7), " ist es 142857.")],
      steps: [
        step(
          "Ergänze die Periode von $\\frac{1}{7}$.",
          [text(fr(1, 7), " = 0,", ...shown.map((d, i) => (holeSet.has(i) ? digitGap(d) : String(d))), "…")],
          `In 0,${shown.slice(0, firstHole).join("")}… fehlt die Ziffer an der ${ORD[firstHole]} Stelle. Welche Ziffer steht dort in 142857?`,
          `${dotsText(p, 12)} = ${perText(p)}`,
        ),
        step(
          "Wie lang ist die Periode?",
          [text(`${frText({ num: 1, den: 7 })} = ${dotsText(p, 12)} = ${perText(p)}. Periodenlänge: `, gap(6, { mistakes: [m(3, "Zähle alle Ziffern, die sich wiederholen.", "periode-zu-kurz"), m(7, "Zähle nur die Ziffern, die sich wiederholen.", "periode-zu-lang")] }))],
          "Welche Ziffernfolge wiederholt sich bei 1/7, und nach wie vielen Ziffern beginnt sie von vorn?",
          `Die Periode 142857 hat 6 Ziffern. Bei Siebteln gibt es höchstens 6 verschiedene Reste (1 bis 6).`,
          undefined,
          "Die Periode ist die Folge 142857, sie beginnt immer wieder von vorn. Zähle ihre Ziffern.",
        ),
      ],
    };
  }
  let k: number;
  do k = randInt(rng, 2, 41); while (k % 7 === 0 || k % 7 === 1);
  const p = frToPer({ num: k, den: 7 })!;
  const ref = pick(rng, [1, 1, 2, 3].filter((j) => j !== k % 7));
  const refP = frToPer({ num: ref, den: 7 })!;
  if (level === 2) {
    return {
      intro: [text(fr(ref, 7), ` = ${dotsText(refP, 12)}`)],
      steps: [step(
        `Die Periode von ${k}/7 hat dieselben Ziffern in derselben Reihenfolge – sie beginnt nur woanders. Schreibe ${k}/7 als Dezimalzahl.`,
        [text(fr(k, 7), " = ", gap(p.int), ",", ...perDigits(p, 6).map((d) => digitGap(d)), "…")],
        `Teile ${k % 7}0 durch 7 und suche die Ziffer im Kreis ${SEVENTH}. Von dort liest du die Folge ab.`,
        `${k % 7}0 : 7 = ${Math.floor((k % 7) * 10 / 7)} Rest …, also ${k}/7 = ${dotsText(p, 12)} = ${perText(p)}`,
        undefined,
        `Rechne ${k % 7}0 : 7 = ${Math.floor((k % 7) * 10 / 7)} Rest ${(k % 7) * 10 % 7}. Diese Ziffer steht im Kreis ${SEVENTH}, von dort läuft die Folge weiter.`,
      )],
    };
  }
  // Stufe 3: gerundete Taschenrechner-Anzeige deuten
  const all = perDigits(p, 12);
  // etwa zur Hälfte aufgerundet, sonst abgerundet – sonst lohnt es sich, immer „aufgerundet“ zu wählen
  const wantUp = rng() < 0.5;
  const lengthsUp = [6, 7, 8, 9].filter((L) => all[L] >= 5);
  const lengthsDown = [6, 7, 8, 9].filter((L) => all[L] < 5);
  const lengths = wantUp ? lengthsUp : lengthsDown.length ? lengthsDown : lengthsUp;
  const L = pick(rng, lengths.length ? lengths : [6]);
  const shown = all.slice(0, L);
  const roundUp = all[L] >= 5;
  // Aufrunden (keine 9 im Siebtel-Muster, also kein Übertrag)
  if (roundUp) shown[L - 1] += 1;
  const display = `${p.int},${shown.join("")}`;
  // Länge und Form der Aussagen wechseln, damit die richtige nicht an ihrer Länge zu erkennen ist
  const last = shown[L - 1];
  const dir = roundUp ? "aufgerundet" : "abgerundet";
  const okPool = [
    roundUp ? `Der Rechner zeigt nur ${L} Stellen nach dem Komma. Die nächste Ziffer ist eine ${all[L]}, deshalb hat er aufgerundet.`
      : `Der Rechner zeigt nur ${L} Stellen nach dem Komma. Die nächste Ziffer ist eine ${all[L]}, deshalb hat er abgerundet – die ${last} bleibt.`,
    `Auf ${L} Stellen ${dir}: Nach der angezeigten Stelle folgt eine ${all[L]}.`,
    `Der Rechner hat ${dir}, weil danach eine ${all[L]} folgt.`,
  ];
  const abbrPool = [`${k}/7 ist eine abbrechende Dezimalzahl – sie endet mit ${last}.`, `${k}/7 bricht nach ${L} Stellen ab und endet mit ${last}.`, `${k}/7 ist abbrechend, die letzte Ziffer ist wirklich eine ${last}.`];
  const wirklichPool = [`Die Periode von ${k}/7 endet wirklich mit der Ziffer ${last}.`, `In der Periode von ${k}/7 steht an dieser Stelle tatsächlich die ${last}.`, `Die ${last} kommt in der Periode von ${k}/7 an dieser Stelle vor.`];
  const verrechnetPool = ["Der Rechner hat sich verrechnet.", "Der Rechner hat sich bei der Division verrechnet und eine falsche Ziffer gezeigt.", "Der Rechner ist bei dieser Zahl ungenau."];
  const richtungPool = roundUp
    ? [`Der Rechner schneidet nur ab, die Ziffer ${last} steht genau so in der Periode.`, `Der Rechner schneidet ab, ohne zu runden, die ${last} steht so in der Periode.`]
    : [`Der Rechner zeigt nur ${L} Stellen nach dem Komma. Die nächste Ziffer ist eine ${all[L]}, deshalb hat er aufgerundet.`, `Nach der angezeigten Stelle folgt eine ${all[L]}, deshalb hat der Rechner aufgerundet.`];
  const correct = pick(rng, okPool);
  const wrongSet = [pick(rng, abbrPool), pick(rng, wirklichPool), pick(rng, verrechnetPool), pick(rng, richtungPool)];
  const rule = "Ein Taschenrechner zeigt nur begrenzt viele Stellen und rundet die letzte. Ist die nächste Ziffer 5 oder größer, wird aufgerundet, sonst abgerundet.";
  const wrongCard = (label: string): OptCard => {
    const next = "Schreibe die Ziffern der Periode mit mehr Stellen aus und schau, welche Ziffer nach der letzten angezeigten kommt.";
    if (abbrPool.includes(label)) return oc(`Prüfe, ob ${k}/7 wirklich aufhört.`, "Abbrechend vermutet", "Du hast die letzte angezeigte Ziffer für das Ende der Zahl gehalten.", "Ein Bruch mit dem Nenner sieben hat immer eine Periode. Der Rechner zeigt nur einen Ausschnitt.", next, `${k}/7 bricht nicht ab.`);
    if (wirklichPool.includes(label)) return oc("Vergleiche die Anzeige Ziffer für Ziffer mit der Periode.", "Anzeige wörtlich genommen", "Du hast angenommen, dass die letzte angezeigte Ziffer in der Zahl so vorkommt.", rule, next, "Die letzte Ziffer der Anzeige ist gerundet.");
    if (verrechnetPool.includes(label)) return oc("Denke an die Rundung der letzten Stelle.", "Rechnerfehler vermutet", "Du hast einen Fehler des Rechners angenommen, statt an Rundung zu denken.", rule, next, "Der Rechner rundet nur die letzte Stelle.");
    return oc("Prüfe, welche Ziffer nach der letzten angezeigten Stelle folgt.", "Rundung falsch gedeutet", "Du hast die falsche Rundungsart angenommen.", rule, next, `Die nächste Ziffer ist eine ${all[L]}: Es wurde ${dir}.`);
  };
  return {
    intro: [text(fr(k, 7), ` = ${dotsText(p, 12)}`)],
    steps: [step(
      `Ein Taschenrechner zeigt für ${k} : 7 die Zahl ${display} an. Warum ist die letzte Ziffer eine ${shown[L - 1]}?`,
      [choice(rng, [correct], wrongSet, wrongCard)],
      `Vergleiche die Anzeige Ziffer für Ziffer mit ${dotsText(p, 12)}. Welche Ziffer käme nach der letzten angezeigten?`,
      `Genau: ${p.int},${all.slice(0, L).join("")}${all[L]}…; ${dir} auf ${L} Stellen: ${display}. ${k}/7 = ${perText(p)} ist periodisch.`,
      [
        wk("Ziffern ausschreiben", `${k}/7 hat die Ziffern ${p.int},${all.slice(0, L + 1).join("")}… Der Rechner zeigt nur ${L} Stellen.`, `${k}/7 = ${dotsText(p, 12)}`),
        wk("Runden", `Die Ziffer nach der angezeigten Stelle ist eine ${all[L]}: Es wird ${dir}.`, `${p.int},${all.slice(0, L).join("")}${all[L]}… ≈ ${display}`),
      ],
      `Die nächste Ziffer nach der Anzeige ist eine ${all[L]}. Ist sie 5 oder größer, wurde aufgerundet, sonst abgerundet.`,
    )],
  };
}

// ===========================================================================
// 7.10 Prozente
// ===========================================================================
// Grundvorstellung wie im Buch: Prozent = Hundertstel. Prozentanteile von Größen werden wie Bruchteile berechnet
// (Prozentsatz als Bruch, dann „durch den Nenner, mal den Zähler“) – keine Formeln mit Grundwert/Prozentwert.

const pct = (x: Dec) => `${fd(x)} %`;

/** Kästchen [x, y] zeilenweise: erst ganze Reihen, dann der Rest */
function cellsRowwise(cols: number, rows: number): [number, number][] {
  const out: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out.push([x, y]);
  return out;
}

/** Typische Prozentfehler zu einem Bruch num/den */
function percentMistakes(num: number, den: number): Mistake[] {
  return [
    m(num, `${num}/${den} sind nicht ${num} %. Prozent heißt Hundertstel – bring den Bruch erst auf den Nenner 100.`, "prozent-zaehler"),
    m(den, `${den} ist der Nenner, nicht der Prozentsatz. Bring den Bruch auf den Nenner 100.`, "prozent-nenner"),
    m(Number(`${num}${den}`), "Zähler und Nenner einfach hintereinander schreiben geht nicht. Erweitere auf den Nenner 100.", "prozent-hintereinander"),
  ];
}

// prozent-anteil-bild ---------------------------------------------------------

const SHADE_CTX: { key: string; text: (n: number) => string; thing: string; plural: string; dat: string }[] = [
  { key: "blechkuchen", text: (n) => `Ein Blechkuchen ist in ${n} gleich große Stücke geschnitten.`, thing: "Stück", plural: "Stücke", dat: "Stücken" },
  { key: "schokolade", text: (n) => `Eine Tafel Schokolade hat ${n} gleich große Stückchen.`, thing: "Stückchen", plural: "Stückchen", dat: "Stückchen" },
  { key: "beet", text: (n) => `Das Schulbeet ist in ${n} gleich große Felder eingeteilt.`, thing: "Feld", plural: "Felder", dat: "Feldern" },
  { key: "fliesen", text: (n) => `Eine Wand im Schwimmbad hat ${n} gleich große Fliesen.`, thing: "Fliese", plural: "Fliesen", dat: "Fliesen" },
  { key: "pixel", text: (n) => `Ein Pixelbild besteht aus ${n} Feldern.`, thing: "Feld", plural: "Felder", dat: "Feldern" },
  { key: "fenster", text: (n) => `Die Glasfront der Turnhalle hat ${n} gleich große Scheiben.`, thing: "Scheibe", plural: "Scheiben", dat: "Scheiben" },
  { key: "parkplatz", text: (n) => `Der Fahrradparkplatz der Schule hat ${n} Stellplätze.`, thing: "Stellplatz", plural: "Stellplätze", dat: "Stellplätzen" },
  { key: "garten", text: (n) => `Ein Gemüsegarten ist in ${n} gleich große Beete geteilt.`, thing: "Beet", plural: "Beete", dat: "Beeten" },
];

const reihen = (r: number) => (r === 0 ? "keine volle Reihe" : r === 1 ? "1 volle Reihe" : `${r} volle Reihen`);

function anteilBild(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let k = randInt(rng, 3, 97);
    if (rng() < 0.2) k = randInt(rng, 1, 9);
    const cells = cellsRowwise(10, 10);
    if (rng() < 0.5) {
      return {
        steps: [
          step(
            "Wie viele der 100 Kästchen sind gefärbt?",
            [{ t: "grid", cols: 10, rows: 10, filled: cells.slice(0, k) }, text("gefärbt: ", fr(fgap(k, [m(100 - k, "Das sind die weißen Kästchen. Gesucht sind die gefärbten.", "weisse-kaestchen")]), 100))],
            "Zähle zuerst die vollen Reihen zu je 10 Kästchen. Wie viele Kästchen kommen einzeln dazu?",
            `${reihen(Math.floor(k / 10))}${k % 10 ? ` und ${k % 10} ${k % 10 === 1 ? "einzelnes Kästchen" : "einzelne Kästchen"}` : ""}: ${k} von 100.`,
            undefined,
            `Zähle zuerst die vollen Reihen zu je zehn Kästchen: ${reihen(Math.floor(k / 10))}. Wie viele der 100 Kästchen kommen einzeln dazu?`,
          ),
          step(
            "Schreibe den gefärbten Anteil als Dezimalzahl und in Prozent.",
            [text(fr(k, 100), " = ", dgap(D(k, 2), { mistakes: k < 10 ? [m(k / 10, "Hundertstel stehen an der zweiten Stelle nach dem Komma.", "hundertstel-zehntelstelle")] : [] }), " = ", gap(k, { unit: "%", decimal: true, mistakes: [m(k / 100, "Prozent heißt Hundertstel: Die Zahl vor dem %-Zeichen gibt an, wie viele Hundertstel es sind.", "prozent-komma-dezimal")] }))],
            `Die Angabe ${k}/100 steht schon da: An welcher Stelle nach dem Komma stehen die ${k} Hundertstel?`,
            `${k}/100 = ${fd(D(k, 2))} = ${k} %`,
            undefined,
            `Der Bruch ${k}/100 heißt ${k} Hundertstel. Hundertstel stehen an der zweiten Stelle nach dem Komma.`,
          ),
        ],
      };
    }
    return {
      steps: [
        step(
          `Wie viele von 100 Kästchen sind ${k} %?`,
          [text(`${k} % = `, fr(fgap(k), 100))],
          `Schreib ${k} % als Bruch mit dem Nenner 100. Wie viele Kästchen sind das?`,
          `${k} % = ${k}/100 – also ${k} von 100 Kästchen.`,
        ),
        step(
          `Färbe ${k} % des Hunderterfeldes.`,
          [{ t: "grid", cols: 10, rows: 10, shade: { gap: "shade", answer: k, cells } }],
          `Bei ${k} %: Wie viele volle Reihen zu 10 Kästchen sind das, und wie viele Kästchen bleiben?`,
          `${k} % = ${k} Kästchen: ${reihen(Math.floor(k / 10))}${k % 10 ? ` und ${k % 10} einzelne` : ""}.`,
          [wk("Prozent in Kästchen", `${k} % bedeuten ${k} von 100 Kästchen.`, `${k} % = ${k}/100`), wk("Reihen und einzelne Kästchen", `Färbe ${reihen(Math.floor(k / 10))}${k % 10 ? ` und dazu ${k % 10} einzelne Kästchen` : ""}.`)],
          `Färbe zuerst ${reihen(Math.floor(k / 10))}. Die einzelnen Kästchen kommen danach dazu.`,
        ),
      ],
    };
  }
  if (level === 2) {
    const shape = pick(rng, [
      { cols: 4, rows: 1 }, { cols: 2, rows: 2 }, { cols: 5, rows: 1 }, { cols: 5, rows: 2 }, { cols: 10, rows: 1 }, { cols: 5, rows: 4 }, { cols: 4, rows: 5 }, { cols: 5, rows: 5 }, { cols: 10, rows: 2 },
    ]);
    const n = shape.cols * shape.rows;
    let k: number;
    do k = randInt(rng, 1, n - 1); while (k * 2 === n && rng() < 0.7);
    const e = 100 / n;
    const p = k * e;
    return {
      steps: [step(
        "Gib den gefärbten Anteil als Bruch, als Dezimalzahl und in Prozent an.",
        [
          { t: "grid", cols: shape.cols, rows: shape.rows, filled: cellsRowwise(shape.cols, shape.rows).slice(0, k) },
          text(fr(fgap(k), fgap(n)), " = ", fr(fgap(p, [m(k, `Erweitere auch den Zähler: ${k} · ${e}.`, "erw-zaehler")]), 100), " = ", dgap(D(p, 2)), " = ", gap(p, { unit: "%", mistakes: [m(k, `${k} ist die Anzahl der gefärbten Teile. Wie viele Hundertstel sind das?`, "prozent-anzahl-teile")] })),
        ],
        `Die Figur hat ${n} gleich große Teile. Mit welcher Zahl kommst du von ${n} auf 100?`,
        `${k} von ${n} Teilen: ${k}/${n} = ${p}/100 = ${fd(D(p, 2))} = ${p} %`,
        [
          wk("Anteil als Bruch", `Die Figur hat ${n} gleich große Teile, ${k} davon sind gefärbt: ${k}/${n}.`),
          wk("Auf Hundertstel erweitern", `Multipliziere Zähler und Nenner mit ${e}, damit der Nenner 100 wird.`, `${k}/${n} = ${p}/100`),
          wk("Dezimalzahl und Prozent", "Hundertstel schreibt man mit zwei Stellen nach dem Komma und als Prozent.", `${p}/100 = ${fd(D(p, 2))}`, `${fd(D(p, 2))} = ${p} %`),
        ],
      )],
    };
  }
  // Stufe 3: Wie viele Stücke für p %?
  const n = pick(rng, [10, 20, 20, 25, 50]);
  const ctx = pick(rng, SHADE_CTX);
  const e = 100 / n;
  let k: number;
  do k = randInt(rng, 1, n - 1); while (k * 2 === n);
  const p = k * e;
  const [cols, rows] = { 4: [4, 1], 5: [5, 1], 10: [5, 2], 20: [5, 4], 25: [5, 5], 50: [10, 5] }[n as 4 | 5 | 10 | 20 | 25 | 50];
  return {
    context: "anteil: " + ctx.key,
    intro: [text(ctx.text(n))],
    steps: [
      step(
        `Wie viele ${ctx.plural} sind ${p} %?`,
        [text(`${p} % von ${n} ${ctx.dat} = `, gap(k, { unit: k === 1 ? ctx.thing : ctx.plural, mistakes: [m(p, `${p} % heißt ${p} von 100 – hier gibt es aber nur ${n} ${ctx.plural}.`, "prozent-von-hundert")] }))],
        `100 % verteilen sich auf ${n} ${ctx.plural}. Wie viel Prozent gehören zu einem ${ctx.thing}?`,
        `1 ${ctx.thing} = 100 % : ${n} = ${e} %; ${p} % : ${e} % = ${k}; ${k} ${k === 1 ? ctx.thing : ctx.plural}.`,
        [
          wk(`Ein ${ctx.thing} in Prozent`, `Alle ${n} ${ctx.plural} zusammen sind 100 %.`, `100 % : ${n} = ${e} %`),
          wk("Anzahl bestimmen", `Wie oft passt ${e} % in ${p} %?`, `${p} % : ${e} % = ${k}`),
          wk("Ergebnis", `${p} % sind ${k} ${k === 1 ? ctx.thing : ctx.plural}.`),
        ],
        `Rechne zuerst 100 : ${n}. Das Ergebnis sagt, wie viel Prozent ein ${ctx.thing} ist.`,
      ),
      step(
        `Färbe ${p} %.`,
        [{ t: "grid", cols, rows, shade: { gap: "shade", answer: k, cells: cellsRowwise(cols, rows) } }],
        `Dein Ergebnis aus Schritt 1 ist die Zahl der ${ctx.plural}. Reicht sie für eine volle Reihe mit ${cols} ${ctx.dat}, oder nur für einen Teil?`,
        `${p} % von ${n} = ${k} ${k === 1 ? ctx.thing : ctx.plural}.`,
        [wk("Anzahl übernehmen", `${p} % von ${n} ${ctx.dat} sind ${k} ${k === 1 ? ctx.thing : ctx.plural}.`), wk("Färben", `Färbe genau ${k} ${k === 1 ? ctx.thing : ctx.plural}.`)],
      ),
    ],
  };
}

// prozent-hundertstel ---------------------------------------------------------

function hundertstel(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // 12,5 % · 0,5 % · 0,125 – Dezimalzahl mit drei Stellen ↔ Prozent mit Komma
    const pool = [5, 125, 375, 875, 625, 15, 25, 45, 1125, 1250, 1500, 2250, 75, 5, 35, 105];
    const vals = sample(rng, [...new Set(pool)], 3);
    const rows = vals.map((n) => {
      const dec = D(n, 3);
      const per = D(n, 1);
      const toPct = rng() < 0.5;
      return toPct
        ? [[fd(dec)], [gap(val(per), { unit: "%", decimal: true, width: 5 })]] as Inline[][]
        : [[dgap(dec)], [pct(per)]] as Inline[][];
    });
    return {
      steps: [step(
        "Ergänze die Tabelle.",
        [{ t: "table", head: [["Dezimalzahl"], ["Prozent"]], rows }],
        `Prüfe die 3 Zeilen: Wie viele Stellen rückt das Komma jeweils zwischen Dezimalzahl und Prozent?`,
        vals.map((n) => `${fd(D(n, 3))} = ${pct(D(n, 1))}`).join("; "),
      )],
    };
  }
  const pool = level === 1
    ? Array.from({ length: 89 }, (_, i) => i + 11).filter((v) => v % 10 !== 0)
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const vals = sample(rng, pool, 3);
  // Stufe 2: mindestens ein einstelliger Prozentsatz und ein Zehntel
  if (level === 2 && !vals.some((v) => v < 10)) vals[0] = randInt(rng, 1, 9);
  if (level === 2 && !vals.some((v) => v >= 10 && v < 100)) vals[1] = 10 * randInt(rng, 1, 9);
  const uniq = [...new Set(vals)];
  while (uniq.length < 3) { const v = pick(rng, pool); if (!uniq.includes(v)) uniq.push(v); }
  const givens = uniq.map(() => randInt(rng, 0, 2));
  const rows = uniq.map((k, i) => {
    const given = givens[i];
    const dec = D(k, 2);
    const decMistakes = [m(k / 10, `${k} Hundertstel: Die Hundertstel stehen an der zweiten Stelle nach dem Komma.`, "hundertstel-zehntelstelle"), m(k, "Prozent heißt Hundertstel – als Dezimalzahl steht davor 0, …", "dez-ohne-null")];
    const pctMistakes = [m(k / 10, "Prozent zählt Hundertstel: Das Komma rückt zwei Stellen nach rechts, nicht nur eine.", "prozent-eine-stelle"), m(k / 100, "Schreib die Zahl der Hundertstel vor das %-Zeichen.", "prozent-dezimal-statt-zahl")];
    const cells: Inline[][] = [
      given === 0 ? [fr(k, 100)] : [fr(fgap(k), 100)],
      given === 1 ? [fd(dec)] : [dgap(dec, { mistakes: decMistakes })],
      given === 2 ? [`${k} %`] : [gap(k, { unit: "%", decimal: true, mistakes: pctMistakes })],
    ];
    return cells;
  });
  return {
    steps: [step(
      "Ergänze die Tabelle.",
      [{ t: "table", head: [["Hundertstel"], ["Dezimalzahl"], ["Prozent"]], rows }],
      givens[0] === 0
        ? `In der ersten Zeile steht ${frText({ num: uniq[0], den: 100 })}. Welche Stelle nach dem Komma gehört dazu?`
        : givens[0] === 1
          ? `In der ersten Zeile steht ${fd(D(uniq[0], 2))}. Welche Stelle nach dem Komma gehört zu den Hundertsteln?`
          : `In der ersten Zeile stehen ${uniq[0]} %. An welcher Stelle nach dem Komma steht dieselbe Zahl?`,
      uniq.map((k) => `${k}/100 = ${fd(D(k, 2))} = ${k} %`).join("; "),
      undefined,
      givens[0] === 0
        ? `In der ersten Zeile steht ${frText({ num: uniq[0], den: 100 })}. Hundertstel stehen an der zweiten Stelle nach dem Komma.`
        : givens[0] === 1
          ? uniq[0] % 10 === 0 ? `${fd(D(uniq[0], 2))} sind ${uniq[0] / 10} Zehntel. Schreibe ${fd(D(uniq[0], 2))} als ${(uniq[0] / 100).toFixed(2).replace(".", ",")}, dann liest du die Hundertstel ab.` : `In der ersten Zeile steht ${fd(D(uniq[0], 2))}. Die Hundertstel stehen an der zweiten Stelle nach dem Komma.`
          : `In der ersten Zeile stehen ${uniq[0]} %. Schreibe die Zahl als Hundertstel: ${uniq[0]}/100.`,
    )],
  };
}

// prozent-aus-bruch ---------------------------------------------------------

/** Verstehensitem: Bruch mit einem Prozentwert vergleichen (Benchmark). */
function prozentVergleichStep(rng: Rng, f: Fr, p: number): Step {
  const fracTex = `$\\frac{${f.num}}{${f.den}}$`;
  const pText = Number.isInteger(p) ? String(p) : fd(D(Math.round(p * 10), 1));
  const higher = rng() < 0.5 && p > 10;
  const p2 = higher ? p - 5 : p + 5;
  const p2Text = Number.isInteger(p2) ? String(p2) : fd(D(Math.round(p2 * 10), 1));
  const answerBigger = p > p2;
  const big = `Der Bruch ist größer als ${p2Text} %.`;
  const small = `Der Bruch ist kleiner als ${p2Text} %.`;
  const equal = "Beide sind gleich groß.";
  const card = (label: string): OptCard => label === equal
    ? oc("Prüfe, ob die Werte wirklich gleich sind.", "Gleich groß angenommen", "Gleich groß sind die Angaben nur, wenn der Bruch genau den Prozentwert ergibt.", "Vergleiche beide Angaben als Hundertstel.", "Rechne den Bruch in Prozent um und stelle beide Prozentwerte nebeneinander.", "Die Werte sind nicht gleich.")
    : label === big
      ? oc("Vergleiche den Bruch mit dem Prozentwert.", "Zu groß geschätzt", "Du hast den Anteil des Bruchs für größer gehalten als den Vergleichsprozentsatz.", "Rechne den Bruch zuerst in Prozent um.", `Wandle ${fracTex} in Hundertstel um und vergleiche dann.`, "Der Bruch ist kleiner.")
      : oc("Vergleiche den Bruch mit dem Prozentwert.", "Zu klein geschätzt", "Du hast den Anteil des Bruchs für kleiner gehalten als den Vergleichsprozentsatz.", "Rechne den Bruch zuerst in Prozent um.", `Wandle ${fracTex} in Hundertstel um und vergleiche dann.`, "Der Bruch ist größer.");
  // Schritt 1 hat den Bruch schon umgewandelt: Der Auftrag verweist darauf (Fingerabdruck mit dem früheren Wortlaut)
  const keyInstruction = `Vergleiche ${fracTex} mit ${p2Text} %: Ist der Bruch größer, kleiner oder gleich groß?`;
  return { keyInstruction, ...step(
    `Vergleiche ${fracTex} mit ${p2Text} %. Nutze dein Ergebnis aus Schritt 1: Ist der Bruch größer, kleiner oder gleich groß?`,
    [choice(rng, [answerBigger ? big : small], [answerBigger ? small : big, equal], card)],
    `Nimm dein Ergebnis aus Schritt 1: ${fracTex} = … %. Vergleiche dann die beiden Prozentwerte.`,
    `Wandle den Bruch in Prozent um: ${f.num}/${f.den} = ${pText}/100 = ${pText} %. Dann vergleiche: ${pText} % ${answerBigger ? ">" : "<"} ${p2Text} %.`,
    [
      wk("Bruch in Prozent", "Rechne den Bruch auf Hundertstel.", `${f.num}/${f.den} = ${pText}/100`, `${pText}/100 = ${pText} %`),
      wk("Vergleichen", "Vergleiche die beiden Prozentwerte.", `${pText} % ${answerBigger ? ">" : "<"} ${p2Text} %`),
    ],
    `Dein Ergebnis aus Schritt 1 ist ${pText} %. Vergleiche diese Zahl mit ${p2Text} %.`,
  ) };
}

function ausBruchProzent(level: Level, rng: Rng): Draft {
  if (level === 3) {
    // Nenner 8, 40, 16: Division nötig (3/8 = 0,375 = 37,5 %)
    let f: Fr;
    do {
      const den = pick(rng, [8, 8, 40, 40, 16]);
      f = { num: randInt(rng, 1, den - 1), den };
    } while (gcd(f.num, f.den) !== 1 && f.den !== 40);
    const dec = toDec(f)!;
    const percentNumerator = dec.d >= 2 ? dec.n : dec.n * 10 ** (2 - dec.d);
    const per = D(percentNumerator, Math.max(0, dec.d - 2));
    return {
      steps: [step(
        `Wandle ${frText(f)} in Prozent um. Dividiere zuerst.`,
        [text(fr(f.num, f.den), ` = ${f.num} : ${f.den} = `, dgap(dec, { mistakes: [m(val(D(f.num, String(f.num).length)), "Teile den Zähler durch den Nenner.", "zaehler-hinter-komma")] }), " = ", gap(val(norm(per)), { unit: "%", decimal: true, width: 5, mistakes: [m(val(dec), "Prozent heißt Hundertstel: Das Komma rückt um zwei Stellen nach rechts.", "prozent-dezimal-statt-zahl"), m(f.num, "Der Zähler ist nicht der Prozentsatz.", "prozent-zaehler")] }))],
        `Bei ${frText(f)}: Wie viele Nullen hängst du an ${f.num}, bis die Division endet?`,
        `${f.num} : ${f.den} = ${fd(dec)} = ${fd(norm(per))} %`,
        undefined,
        `Rechne ${f.num} : ${f.den}. Schreibe hinter die ${f.num} ein Komma und hänge Nullen an, bis kein Rest bleibt.`,
      ), prozentVergleichStep(rng, f, val(norm(per)))],
    };
  }
  const dens = level === 1 ? [2, 4, 5, 10, 4, 5] : [20, 25, 50, 200, 20, 25];
  const fracs: Fr[] = [];
  while (fracs.length < 2) {
    const den = pick(rng, dens);
    let num: number;
    if (den === 200) { do num = 2 * randInt(rng, 1, 99); while (num % 20 === 0); } else do num = randInt(rng, 1, den - 1); while (gcd(num, den) !== 1);
    if (!fracs.some((g) => g.num === num && g.den === den)) fracs.push({ num, den });
  }
  const lines = fracs.map((f) => {
    const p = (f.num * 100) / f.den;
    const how = f.den > 100 ? "kürzen" : "erweitern";
    return text(fr(f.num, f.den), " = ", fr(fgap(p, [m(f.num, `Du hast nur den Nenner verändert. ${how === "kürzen" ? "Kürze" : "Erweitere"} auch den Zähler.`, "erw-zaehler")]), 100), " = ", gap(p, { unit: "%", mistakes: percentMistakes(f.num, f.den) }));
  });
  return {
    steps: [step(
      "Bring den Bruch auf den Nenner 100. Schreibe dann in Prozent.",
      lines,
      `Bei ${frText(fracs[0])}: Mit welcher Zahl kommst du vom Nenner ${fracs[0].den} auf 100?`,
      fracs.map((f) => `${frText(f)} = ${(f.num * 100) / f.den}/100 = ${(f.num * 100) / f.den} %`).join("; "),
      undefined,
      `Teile 100 durch ${fracs[0].den}: Das ist der Erweiterungsfaktor.`,
    ), prozentVergleichStep(rng, fracs[0], (fracs[0].num * 100) / fracs[0].den)],
  };
}

// prozent-in-bruch ---------------------------------------------------------

function inBruchProzent(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? [10, 20, 25, 50, 75, 30, 40, 60, 70, 80, 90]
    : level === 2 ? [15, 48, 88, 35, 64, 8, 5, 12, 44, 36, 96, 72, 16, 24, 28, 32, 45, 55, 65, 85, 95, 2, 4, 6, 14, 22, 52, 68, 76, 84]
      : [124, 240, 150, 110, 175, 225, 104, 360, 222, 205, 115, 180, 125, 310, 145, 260];
  const ps = sample(rng, pool, 2);
  const parts = ps.map((p) => {
    const raw = { num: p, den: 100 };
    const r = reduce(raw);
    const whole = Math.floor(r.num / r.den);
    const rest = r.num % r.den;
    const den25 = [m(p, `${p} % heißt ${p} Hundertstel, nicht 1/${p}.`, "prozent-nenner-p")];
    const reducedGaps = level === 3
      ? fr(fgap(rest, [m(r.num, "Schreib die Ganzen vor den Bruch – als gemischte Zahl.", "ganze-vor-bruch")]), fgap(r.den, reduceMistakes(raw, false)), gap(whole))
      : fr(fgap(r.num, reduceMistakes(raw, true)), fgap(r.den, [...reduceMistakes(raw, false), ...den25]));
    const dec = D(p, 2);
    return {
      lines: [
        text(`${p} % = `, fr(fgap(p), fgap(100, den25)), " = ", reducedGaps),
        text(`${p} % = `, dgap(dec, { mistakes: [m(p / 10, `${p} % sind ${p} Hundertstel – das Komma rückt zwei Stellen nach links.`, "prozent-eine-stelle-links")] })),
      ],
      ex: `${p} % = ${p}/100 = ${level === 3 ? `${whole} ${rest}/${r.den}` : frText(r)} = ${fd(dec)}`,
      worked: [
        wk(`${p} % als Bruch`, level === 3 ? "Prozent heißt Hundertstel. Kürze vollständig und schreibe die Ganzen vor den Bruch." : "Prozent heißt Hundertstel. Kürze vollständig.", `${p} % = ${p}/100 = ${level === 3 ? `${whole} ${rest}/${r.den}` : frText(r)}`),
        wk(`${p} % als Dezimalzahl`, "Hundertstel heißt: zwei Stellen nach dem Komma.", `${p} % = ${fd(dec)}`),
      ],
    };
  });
  const p0 = ps[0];
  const r0 = reduce({ num: p0, den: 100 });
  const rightB1 = `$\\frac{${r0.num}}{${r0.den}}$`;
  const rightB2 = p0 === r0.num ? `$\\frac{${r0.num * 5}}{${r0.den * 5}}$` : `$\\frac{${p0}}{100}$`;
  const rightB3 = `$\\frac{${r0.num * 3}}{${r0.den * 3}}$`;
  const wrongB = `$\\frac{${r0.num + 1}}{${r0.den}}$`;
  const discrimStep = step(
    `Drei Brüche sind gleich viel wie ${p0} %. Einer nicht. Welcher?`,
    [choice(rng, [wrongB], [rightB1, rightB2, rightB3], () => oc(
      "Prüfe, ob dieser Bruch gleichwertig zu den anderen ist.",
      "Gleichwertigen Bruch gewählt",
      "Dieser Bruch entsteht aus den Hundertsteln durch Kürzen oder Erweitern – er ist gleichwertig.",
      "Gleichwertige Brüche entstehen durch Erweitern oder Kürzen mit derselben Zahl.",
      "Bringe alle Brüche auf den Nenner 100.",
      "Dieser Bruch beschreibt denselben Anteil.",
    ))],
    `Bringe die Brüche auf den Nenner 100: Welcher ergibt nicht ${p0} %?`,
    `Alle Brüche außer $\\frac{${r0.num + 1}}{${r0.den}}$ lassen sich auf ${p0}/100 kürzen oder erweitern. Der falsche Bruch hat einen anderen Wert.`,
    [
      wk("Gleichwertige Brüche", "Alle Brüche außer einem lassen sich auf den Nenner 100 bringen.", `$\\frac{${p0}}{100} = \\frac{${r0.num}}{${r0.den}}$`, `$\\frac{${r0.num * 3}}{${r0.den * 3}} = \\frac{${r0.num}}{${r0.den}}$`),
      wk("Falscher Bruch", "Beim falschen Bruch wurde nur der Zähler um 1 verändert. Der Wert ist ein anderer.", `$\\frac{${r0.num + 1}}{${r0.den}} \\neq \\frac{${r0.num}}{${r0.den}}$`),
    ],
  );
  return {
    steps: [step(
      level === 3 ? "Schreibe als gemischte Zahl (vollständig gekürzt) und als Dezimalzahl." : "Schreibe als Bruch und kürze vollständig. Schreibe auch als Dezimalzahl.",
      parts.flatMap((part) => part.lines),
      `Bei ${ps[0]} %: Welcher Bruch mit dem Nenner 100 gehört dazu?`,
      parts.map((part) => part.ex).join("; "),
      parts.flatMap((part) => part.worked),
      level === 1
        ? `Prozent heißt Hundertstel. Schreibe ${ps[0]} % selbst als Bruch aus Hundertsteln auf.`
        : `Aus ${ps[0]} % werden ${ps[0]} Hundertstel. Kürze diesen Bruch vollständig.`,
    ), discrimStep],
  };
}

// prozent-schreibweisen-zuordnen ---------------------------------------------------------

function schreibweisenZuordnen(level: Level, rng: Rng): Draft {
  let percents: number[];
  if (level === 3) {
    const b = pick(rng, [20, 30, 40, 50, 60, 70, 80]);
    percents = sample(rng, [b, b + 2, b + 4, b + 5, b - 4, b + 8].filter((v) => v > 0 && v < 100), 4);
  } else {
    percents = sample(rng, [50, 25, 75, 20, 40, 60, 80, 10, 30, 70, 90, 5], 4);
  }
  const fracOf = (p: number): string => {
    const r = reduce({ num: p, den: 100 });
    if (level !== 2) return frText(r);
    const k = pick(rng, [2, 3, 4, 6].filter((x) => r.den * x !== 100));
    return `${r.num * k}/${r.den * k}`;
  };
  const pairs1 = percents.map((p) => ({ left: fracOf(p), right: `${p} %` }));
  const pairs2 = percents.map((p) => ({ left: fd(D(p, 2)), right: `${p} %` }));
  const trapPct = percents.map((p) => reduce({ num: p, den: 100 })).map((r) => `${r.den} %`).filter((t) => !percents.some((p) => `${p} %` === t));
  const trapDec = percents.map((p) => fd(D(p, 3))).filter((t) => !percents.some((p) => fd(D(p, 2)) === t));
  return {
    steps: [
      step(
        "Welcher Bruch gehört zu welchem Prozentsatz? Ein Prozentsatz bleibt übrig.",
        [matchNode(rng, pairs1, trapPct.slice(0, 1).length ? [pick(rng, trapPct)] : ["1 %"], (left, right) => {
          const [zn, zd] = left.split("/").map(Number);
          const pr = Number(right.replace(" %", ""));
          const rule = "Prozent heißt Hundertstel: Bringe den Bruch auf den Nenner hundert, dann steht der Prozentsatz im Zähler.";
          const next = "Erweitere oder kürze den Bruch auf den Nenner hundert und lies den Zähler ab.";
          return pr === zn ? oc("Prüfe noch einmal, ob der Zähler schon der Prozentsatz ist.", "Zähler als Prozentsatz", "Du hast den Zähler des Bruchs als Prozentsatz genommen.", rule, next, `${left} = ${pairs1.find((pair) => pair.left === left)?.right}.`)
            : pr === zd ? oc("Prüfe noch einmal, ob der Nenner der Prozentsatz ist.", "Nenner als Prozentsatz", "Du hast den Nenner des Bruchs als Prozentsatz genommen.", rule, next, `${left} = ${pairs1.find((pair) => pair.left === left)?.right}.`)
              : oc("Prüfe noch einmal, ob dieser Prozentsatz zum Bruch passt.", "Anderer Prozentsatz", "Dieser Prozentsatz gehört zu einem anderen Bruch.", rule, next, `${left} = ${pairs1.find((pair) => pair.left === left)?.right}.`);
        })],
        level === 2 ? `Kürze ${pairs1[0].left} zuerst vollständig. Welchen Nenner hat der gekürzte Bruch?` : `Nimm ${pairs1[0].left}: Mit welcher Zahl kommst du auf den Nenner 100?`,
        percents.map((p, i) => `${pairs1[i].left} = ${p}/100 = ${p} %`).join("; "),
        pairs1.map((pair, i) => wk("Bruch in Prozent", "Bringe den Bruch auf den Nenner hundert: Der Zähler ist der Prozentsatz.", `${pair.left} = ${percents[i]}/100`, `${percents[i]}/100 = ${percents[i]} %`)),
      ),
      step(
        "Welche Dezimalzahl gehört zu welchem Prozentsatz? Eine Dezimalzahl bleibt übrig.",
        [matchNode(rng, pairs2.map((pair) => ({ left: pair.right, right: pair.left })), [pick(rng, trapDec)], (left, right) => {
          const pr = Number(left.replace(" %", ""));
          const v = Number(right.replace(",", "."));
          const ratio = v / (pr / 100);
          const rule = "Prozent heißt Hundertstel: Das Komma rückt um zwei Stellen nach links.";
          const next = "Schreibe den Prozentsatz als Hundertstel: zwei Stellen nach dem Komma.";
          return Math.abs(ratio - 10) < 1e-9 ? oc("Prüfe, um wie viele Stellen das Komma rückt.", "Komma nur eine Stelle", "Du hast das Komma nur um eine Stelle verschoben.", rule, next, `${left} = ${fd(D(pr, 2))}.`)
            : Math.abs(ratio - 0.1) < 1e-9 ? oc("Prüfe, um wie viele Stellen das Komma rückt.", "Komma zu weit", "Du hast das Komma um drei Stellen verschoben.", rule, next, `${left} = ${fd(D(pr, 2))}.`)
              : oc("Prüfe noch einmal, ob diese Dezimalzahl zum Prozentsatz passt.", "Andere Dezimalzahl", "Diese Dezimalzahl gehört zu einem anderen Prozentsatz.", rule, next, `${left} = ${fd(D(pr, 2))}.`);
        })],
        `Nimm ${percents[0]} %: An welcher Stelle nach dem Komma stehen die Hundertstel?`,
        percents.map((p) => `${p} % = ${fd(D(p, 2))}`).join("; "),
        percents.map((p) => wk("Prozent in Dezimalzahl", "Prozent heißt Hundertstel: Das Komma rückt um zwei Stellen nach links.", `${p} % = ${p}/100 = ${fd(D(p, 2))}`)),
      ),
    ],
  };
}

// prozent-von-groesse ---------------------------------------------------------

interface GCtx { key: string; unit: string; text: (p: number, g: string) => string; q: string; min: number; max: number; step: number }

const GROESSE_CTX: GCtx[] = [
  { key: "taschengeld", unit: "€", text: (p, g) => `Lina hat ${g} gespart. Sie gibt ${p} % davon für ein Buch aus.`, q: "Wie viel Euro gibt sie aus?", min: 20, max: 200, step: 20 },
  { key: "klassenkasse", unit: "€", text: (p, g) => `In der Klassenkasse sind ${g}. ${p} % davon sind für den Ausflug in den Zoo Hannover.`, q: "Wie viel Euro sind das?", min: 100, max: 600, step: 20 },
  { key: "radtour", unit: "km", text: (p, g) => `Die Radtour durch die Heide ist ${g} lang. Nach der Pause haben die Kinder ${p} % geschafft.`, q: "Wie viele Kilometer sind das?", min: 20, max: 80, step: 20 },
  { key: "buch", unit: "Seiten", text: (p, g) => `Emmas Buch hat ${g}. Sie hat schon ${p} % gelesen.`, q: "Wie viele Seiten sind das?", min: 100, max: 400, step: 20 },
  { key: "speicher", unit: "GB", text: (p, g) => `Ein Tablet hat ${g} Speicher. Fotos belegen ${p} % davon.`, q: "Wie viel GB sind das?", min: 32, max: 256, step: 32 },
  { key: "saft", unit: "ml", text: (p, g) => `Eine Flasche enthält ${g} Saftschorle. ${p} % davon sind Apfelsaft.`, q: "Wie viel ml Apfelsaft sind das?", min: 500, max: 1500, step: 100 },
  { key: "schule", unit: "Kinder", text: (p, g) => `Die Schule hat ${g}. ${p} % davon kommen mit dem Rad.`, q: "Wie viele Kinder sind das?", min: 400, max: 1200, step: 100 },
  { key: "garten", unit: "m²", text: (p, g) => `Der Schulgarten ist ${g} groß. Auf ${p} % davon wachsen Kartoffeln.`, q: "Wie viele m² sind das?", min: 100, max: 500, step: 20 },
  { key: "wanderung", unit: "km", text: (p, g) => `Die Wanderung im Harz ist ${g} lang. ${p} % davon geht es bergauf.`, q: "Wie viele Kilometer sind das?", min: 10, max: 40, step: 10 },
];

const unitText = (v: number, unit: string) => (unit === "€" ? `${fmt(v)} €` : `${fmt(v)} ${unit}`);

function vonGroesse(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const kind = pick(rng, ["einheit", "einheit", "rabatt"]);
    if (kind === "rabatt") {
      const item = pick(rng, [
        { key: "jacke", name: "Eine Jacke", min: 40, max: 150 }, { key: "schuhe", name: "Ein Paar Turnschuhe", min: 40, max: 120 },
        { key: "rucksack", name: "Ein Schulrucksack", min: 40, max: 100 }, { key: "fahrradhelm", name: "Ein Fahrradhelm", min: 20, max: 80 },
        { key: "spiel", name: "Ein Brettspiel", min: 20, max: 60 }, { key: "inliner", name: "Ein Paar Inliner", min: 40, max: 120 },
      ]);
      const p = pick(rng, [10, 20, 25, 30, 40, 50, 15, 5]);
      const r = reduce({ num: p, den: 100 });
      let price: number;
      do price = randInt(rng, item.min, item.max); while (price % r.den !== 0);
      const off = (price * p) / 100;
      return {
        context: "rabatt: " + item.key,
        intro: [text(`${item.name} kostet ${price} €. Im Schlussverkauf gibt es ${p} % Rabatt.`)],
        steps: [
          step("Wie viel Euro spart man?", [text(`${p} % von ${price} € = `, gap(off, { unit: "€", mistakes: [m(price - off, "Das ist schon der neue Preis. Gefragt ist zuerst die Ersparnis.", "preis-statt-ersparnis")] }))], `Schreib ${p} % als Bruch: Durch welche Zahl teilst du ${price} €?`, `${p} % = ${frText(r)}; ${price} € : ${r.den} · ${r.num} = ${off} €`,
            [wk("Prozentsatz als Bruch", `${p} % heißt ${p} Hundertstel; kürze vollständig.`, `${p} % = ${frText(r)}`), wk("Ersparnis berechnen", `Teile den Preis durch ${r.den}${r.num > 1 ? ` und nimm mit ${r.num} mal` : ""}.`, `${price} € : ${r.den} = ${price / r.den} €`, ...(r.num > 1 ? [`${price / r.den} € · ${r.num} = ${off} €`] : []))],
            `Schreib ${p} % als ${frText(r)}. Teile ${price} € dann durch ${r.den}.`),
          step("Wie viel kostet es jetzt?", [text("neuer Preis: ", gap(price - off, { unit: "€", mistakes: [m(price + off, "Beim Rabatt wird der Preis kleiner, nicht größer.", "rabatt-groesser"), m(off, "Das ist die Ersparnis. Zieh sie vom alten Preis ab.", "ersparnis-statt-preis")] }))], `Der alte Preis ist ${price} €, die Ersparnis ${off} €. Was bleibt übrig?`, `${price} € − ${off} € = ${price - off} €`,
            [wk("Ersparnis abziehen", "Bei einem Rabatt wird der Preis kleiner: Ziehe die Ersparnis vom alten Preis ab.", `${price} € − ${off} € = ${price - off} €`), wk("Ergebnis", `Der neue Preis ist ${price - off} €.`)]),
        ],
      };
    }
    const c = pick(rng, [
      { big: "kg", small: "g", f: 1000, key: "mehl", t: (g: string, p: number) => `Ein Sack Mehl wiegt ${g}. Für ein Rezept braucht man ${p} % davon.` },
      { big: "t", small: "kg", f: 1000, key: "sand", t: (g: string, p: number) => `Für den Spielplatz werden ${g} Sand geliefert. ${p} % davon kommen in den Sandkasten.` },
      { big: "km", small: "m", f: 1000, key: "lauf", t: (g: string, p: number) => `Der Schullauf ist ${g} lang. ${p} % der Strecke gehen durch den Wald.` },
      { big: "€", small: "ct", f: 100, key: "eis", t: (g: string, p: number) => `Ole hat ${g} Taschengeld. ${p} % davon gibt er für ein Eis aus.` },
      { big: "l", small: "ml", f: 1000, key: "limo", t: (g: string, p: number) => `Für die Klassenparty gibt es ${g} Limonade. ${p} % davon sind schon getrunken.` },
      { big: "m", small: "cm", f: 100, key: "band", t: (g: string, p: number) => `Eine Rolle Geschenkband ist ${g} lang. Mia braucht ${p} % davon.` },
    ]);
    const p = pick(rng, [2, 5, 10, 15, 20, 25, 22, 16, 30, 40]);
    const G = randInt(rng, 1, c.f === 100 ? 20 : 12);
    const smallV = G * c.f;
    const res = (smallV * p) / 100;
    if (!Number.isInteger(res)) return vonGroesse(level, rng);
    return {
      context: "einheit: " + c.key,
      intro: [text(c.t(`${G} ${c.big}`, p))],
      steps: [step(
        `Rechne erst in ${c.small} um. Berechne dann ${p} %.`,
        [text(`${G} ${c.big} = `, gap(smallV, { unit: c.small })), text(`${p} % von ${fmt(smallV)} ${c.small} = `, gap(res, { unit: c.small, mistakes: [m((G * p) / 100, `Das Ergebnis soll in ${c.small} angegeben werden, nicht in ${c.big}.`, "einheit-falsch"), m(smallV - res, `Das ist der Rest. Gefragt sind die ${p} %.`, "prozent-rest")] }))],
        `1 ${c.big} = ${fmt(c.f)} ${c.small}. Wie viele ${c.small} sind ${G} ${c.big}?`,
        `${G} ${c.big} = ${fmt(smallV)} ${c.small}; ${p} % = ${frText(reduce({ num: p, den: 100 }))}; ${fmt(smallV)} : ${reduce({ num: p, den: 100 }).den} · ${reduce({ num: p, den: 100 }).num} = ${fmt(res)} ${c.small}`,
        (() => {
          const rr = reduce({ num: p, den: 100 });
          return [
            wk("In die kleinere Einheit umrechnen", `1 ${c.big} = ${fmt(c.f)} ${c.small}.`, `${G} ${c.big} = ${fmt(smallV)} ${c.small}`),
            wk("Prozentwert berechnen", `${p} % = ${frText(rr)}: durch den Nenner teilen, mit dem Zähler malnehmen.`, `${fmt(smallV)} ${c.small} : ${rr.den} = ${fmt(smallV / rr.den)} ${c.small}`, ...(rr.num > 1 ? [`${fmt(smallV / rr.den)} ${c.small} · ${rr.num} = ${fmt(res)} ${c.small}`] : [])),
          ];
        })(),
        `Rechne ${G} · ${fmt(c.f)} ${c.small}. Danach schreibst du ${p} % als gekürzten Bruch.`,
      )],
    };
  }
  const ps = level === 1 ? [10, 20, 50, 10, 20, 50, 25] : [5, 25, 30, 75, 40, 60, 5, 30, 75, 70];
  const p = pick(rng, ps);
  const r = reduce({ num: p, den: 100 });
  const ctx = pick(rng, GROESSE_CTX);
  let G: number;
  let guard = 0;
  do G = ctx.min + ctx.step * randInt(rng, 0, Math.floor((ctx.max - ctx.min) / ctx.step)); while (G % r.den !== 0 && guard++ < 50);
  if (G % r.den !== 0) G = r.den * ctx.step;
  const res = (G * p) / 100;
  const gText = unitText(G, ctx.unit);
  const resGap = gap(res, { unit: ctx.unit, mistakes: [m(G / r.num === res ? -1 : Number.isInteger(G / p) ? G / p : -1, `Du hast durch ${p} geteilt. ${p} % = ${frText(r)}: Teile durch ${r.den}${r.num > 1 ? ` und nimm mal ${r.num}` : ""}.`, "durch-prozentzahl"), m(G - res, `Das ist der Rest. Gefragt sind die ${p} %.`, "prozent-rest"), m(G / r.den === res ? -1 : G / r.den, `Das ist 1/${r.den}. Du brauchst ${r.num}/${r.den} – nimm noch mal ${r.num}.`, "stamm-nicht-vervielfacht")] });
  const fracStep = step(
    `Schreibe ${p} % als vollständig gekürzten Bruch.`,
    [text(`${p} % = `, fr(fgap(r.num, reduceMistakes({ num: p, den: 100 }, true)), fgap(r.den, [...reduceMistakes({ num: p, den: 100 }, false), m(p, `${p} % heißt ${p} Hundertstel, nicht 1/${p}.`, "prozent-nenner-p", { row: 0 })])))],
    `Bei ${p} %: Welcher Bruch mit dem Nenner 100 gehört dazu?`,
    `${p} % = ${p}/100 = ${frText(r)}`,
    [wk("Als Bruch mit Nenner 100", `${p} % heißt ${p} Hundertstel.`, `${p} % = ${p}/100`), wk("Vollständig kürzen", `${p} und 100 sind beide durch ${gcd(p, 100)} teilbar.`, `${p}/100 = ${frText(r)}`)],
    `Bei ${p} %: Im Zähler steht ${p}, im Nenner steht Hundert. Kürze diesen Bruch vollständig.`,
  );
  const calcStep = step(
    ctx.q,
    [text(`${frText(r)} von ${gText} = `, resGap)],
    `Bei ${p} % = ${frText(r)}: Was rechnest du zuerst mit ${gText}?`,
    `${gText} : ${r.den}${r.num > 1 ? ` · ${r.num}` : ""} = ${unitText(res, ctx.unit)}`,
    [
      wk("Durch den Nenner teilen", `Teile ${gText} durch ${r.den}.`, `${gText} : ${r.den} = ${unitText(G / r.den, ctx.unit)}`),
      r.num > 1 ? wk("Mit dem Zähler malnehmen", `Nimm das Ergebnis mit ${r.num} mal.`, `${unitText(G / r.den, ctx.unit)} · ${r.num} = ${unitText(res, ctx.unit)}`) : wk("Ergebnis", `${p} % von ${gText} sind ${unitText(res, ctx.unit)}.`),
    ],
    r.num > 1
      ? `Teile ${gText} durch ${r.den}: ${unitText(G / r.den, ctx.unit)}. Nimm das Ergebnis dann ${r.num} mal.`
      : undefined,
  );
  return {
    context: "groesse: " + ctx.key,
    intro: [text(ctx.text(p, gText))],
    steps: [fracStep, calcStep],
  };
}

// prozent-anteil-bestimmen ---------------------------------------------------------

interface QCtx { key: string; text: (k: number, n: number, name: string) => string; q: string; wholes: number[] }

const QUOTE_CTX: QCtx[] = [
  { key: "elfmeter", text: (k, n, name) => `${name} hat beim Training ${k} von ${n} Elfmetern verwandelt.`, q: "Wie viel Prozent der Elfmeter waren Treffer?", wholes: [20, 25, 50] },
  { key: "freiwurf", text: (k, n, name) => `${name} trifft beim Basketball ${k} von ${n} Freiwürfen.`, q: "Wie hoch ist die Trefferquote in Prozent?", wholes: [20, 25, 50] },
  { key: "umfrage", text: (k, n) => `Bei einer Umfrage unter ${n} Kindern ist für ${k} Kinder Sport das Lieblingsfach.`, q: "Wie viel Prozent sind das?", wholes: [20, 25, 50, 100] },
  { key: "radtour", text: (k, n) => `Die Radtour ist ${n} km lang. Bis zum ersten Halt sind es ${k} km.`, q: "Wie viel Prozent der Strecke sind das?", wholes: [20, 25, 50] },
  { key: "vokabeln", text: (k, n, name) => `${name} hat im Vokabeltest ${k} von ${n} Wörtern richtig.`, q: "Wie viel Prozent sind richtig?", wholes: [20, 25, 50] },
  { key: "wahl", text: (k, n, name) => `Bei der Klassensprecherwahl in der 5b gab es ${n} Stimmen. ${name} bekam ${k} davon.`, q: "Wie viel Prozent der Stimmen sind das?", wholes: [20, 25] },
  { key: "lose", text: (k, n) => `Beim Schulfest wurden ${n} Lose verkauft. ${k} davon waren Gewinne.`, q: "Wie viel Prozent der Lose waren Gewinne?", wholes: [50, 100] },
  { key: "pausenbrot", text: (k, n) => `Von ${n} Kindern bringen ${k} ein Pausenbrot von zu Hause mit.`, q: "Wie viel Prozent sind das?", wholes: [20, 25, 50, 100] },
  { key: "sonnentage", text: (k, n) => `Im Ferienlager an der Nordsee schien an ${k} von ${n} Tagen die Sonne.`, q: "An wie viel Prozent der Tage war das?", wholes: [20, 25] },
];

function anteilBestimmen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (rng() < 0.45) {
      // „jeder fünfte“ ≠ 5 %
      const n = pick(rng, [2, 4, 5, 10, 20]);
      const p = 100 / n;
      const word = { 2: "zweite", 4: "vierte", 5: "fünfte", 10: "zehnte", 20: "zwanzigste" }[n as 2 | 4 | 5 | 10 | 20];
      const topic = pick(rng, [
        { key: "unfall", art: "Jeder", s: `Nur bei jedem ${word}n Radunfall an dieser Straße gab es Verletzte. Aber auch ${n} % sind noch zu viel.` },
        { key: "zahnarzt", art: "Jedes", s: `Jedes ${word} Kind der Schule hatte beim Zahnarzt ein Loch im Zahn. Das sind ${n} % der Kinder.` },
        { key: "umfrage", art: "Jedes", s: `Jedes ${word} Kind der 5. Klassen spielt ein Instrument – also ${n} %.` },
        { key: "bus", art: "Jeder", s: `Jeder ${word} Bus der Linie 7 kommt zu spät. Das sind ${n} % aller Busse.` },
        { key: "los", art: "Jedes", s: `Beim Schulfest gewinnt jedes ${word} Los. Die Gewinnchance ist also ${n} %.` },
        { key: "tor", art: "Jeder", s: `Beim Torwandschießen trifft jeder ${word} Schuss. Das ist eine Trefferquote von ${n} %.` },
      ]);
      const phrase = `${topic.art} ${word}`;
      return {
        context: "falschmeldung: " + topic.key,
        intro: [text(`In der Schülerzeitung steht: „${topic.s}“`)],
        steps: [
          step(
            `„${phrase}“ – welcher Bruch ist das? Wie viel Prozent sind das?`,
            [text(`${phrase} = `, fr(fgap(1), fgap(n)), " = ", gap(p, { unit: "%", decimal: !Number.isInteger(p), mistakes: [m(n, `„${phrase}“ heißt 1 von ${n} – das ist nicht ${n} %.`, "jeder-kte")] }))],
            `„${phrase}“ heißt: 1 von ${n}. Erweitere auf den Nenner 100.`,
            `1/${n} = ${p}/100 = ${p} %`,
          ),
          step(
            "Was ist an der Meldung falsch?",
            [choice(rng, [`Es sind nicht ${n} %, sondern ${p} %.`], [`Die Meldung stimmt: ${phrase.toLowerCase()} – das sind ${n} %.`, `Es sind nicht ${n} %, sondern ${n * 10} %.`, `Es sind nicht ${n} %, sondern 1 %.`, `Es sind nicht ${n} %, sondern ${100 - n} %.`].filter((t) => !t.includes(`sondern ${p} %`)), (label) => {
              const rule = `„${phrase}“ heißt einer von ${n}: Das ist ein Bruch. Prozent bedeutet Hundertstel, deshalb muss der Bruch auf den Nenner hundert gebracht werden.`;
              return label.startsWith("Die Meldung stimmt")
                ? oc("Vergleiche mit deinem Ergebnis oben.", "Meldung geglaubt", "Du hast die Meldung für richtig gehalten, obwohl der Prozentsatz nicht zum Bruch passt.", rule, "Vergleiche den Prozentsatz in der Meldung mit dem Ergebnis, das du oben ausgerechnet hast.", "Die Meldung nennt den falschen Prozentsatz.")
                : oc("Vergleiche mit deinem Ergebnis oben.", "Falschen Prozentsatz gewählt", "Der Prozentsatz in dieser Antwort passt nicht zum Bruch der Meldung.", rule, "Erweitere den Bruch auf den Nenner hundert und lies den Zähler ab.", "Der richtige Prozentsatz ergibt sich aus dem Bruch.");
            })],
            `Vergleiche ${n} % aus der Meldung mit deinem Ergebnis aus Schritt 1.`,
            `${phrase} = 1/${n} = ${p} %. Die ${n} ist der Nenner, nicht der Prozentsatz.`,
            [wk("Bruch der Meldung", `${phrase} heißt einer von ${n}: Das ist der Bruch 1/${n}.`, `1/${n} = ${p}/100`), wk("Fehler der Meldung", `Die ${n} ist der Nenner, nicht der Prozentsatz. Richtig sind ${p} %.`)],
          ),
        ],
      };
    }
    // Vergleich zweier Quoten
    const [a, b] = sample(rng, NAMES, 2);
    const ctx = pick(rng, QUOTE_CTX.filter((c) => c.key === "elfmeter" || c.key === "freiwurf" || c.key === "vokabeln"));
    let n1: number, n2: number, k1: number, k2: number, p1: number, p2: number;
    do {
      [n1, n2] = sample(rng, [20, 25, 50], 2);
      k1 = randInt(rng, Math.ceil(n1 / 2), n1 - 1);
      k2 = randInt(rng, Math.ceil(n2 / 2), n2 - 1);
      p1 = (k1 * 100) / n1; p2 = (k2 * 100) / n2;
    } while (p1 === p2 || Math.abs(p1 - p2) > 12 || (k1 > k2) === (p1 > p2));
    const better = p1 > p2 ? a : b;
    return {
      context: "vergleich: " + ctx.key,
      intro: [text(ctx.text(k1, n1, a) + " " + ctx.text(k2, n2, b))],
      steps: [
        step(
          "Berechne beide Quoten in Prozent.",
          [text(`${a}: `, fr(k1, n1), " = ", gap(p1, { unit: "%", mistakes: percentMistakes(k1, n1) })), text(`${b}: `, fr(k2, n2), " = ", gap(p2, { unit: "%", mistakes: percentMistakes(k2, n2) }))],
          `Bei ${k1}/${n1} und ${k2}/${n2}: Mit welcher Zahl kommst du jeweils auf den Nenner 100?`,
          `${a}: ${k1}/${n1} = ${p1}/100 = ${p1} %; ${b}: ${k2}/${n2} = ${p2}/100 = ${p2} %`,
          [wk(`${a} in Prozent`, "Erweitere den Bruch auf den Nenner hundert.", `${k1}/${n1} = ${p1}/100`, `${p1}/100 = ${p1} %`), wk(`${b} in Prozent`, "Erweitere den Bruch auf den Nenner hundert.", `${k2}/${n2} = ${p2}/100`, `${p2}/100 = ${p2} %`)],
          `Bei ${k1}/${n1}: Der Nenner ${n1} wird mit ${100 / n1} zu 100. Nimm den Zähler ${k1} genauso mal.`,
        ),
        step(
          "Wer war besser?",
          [text("Besser war ", sel([a, b], better === a ? 0 : 1, (label) => oc("Vergleiche die Prozentsätze, nicht die Zahl der Treffer.", "Anzahl statt Anteil", `Du hast angenommen, dass ${label} besser war, wahrscheinlich wegen der Zahl der Treffer.`,
            "Verglichen werden die Anteile in Prozent, nicht die Zahl der Treffer oder Versuche.", "Vergleiche die beiden Prozentsätze aus der vorigen Aufgabe.", `${label} hat den kleineren Prozentsatz.`)), ".")],
          `Vergleiche die Quoten von ${a} und ${b} aus Schritt 1. Welche ist größer?`,
          `${Math.max(p1, p2)} % > ${Math.min(p1, p2)} %; ${better} war besser, obwohl ${better === a ? b : a} mehr ${ctx.key === "vokabeln" ? "Wörter richtig" : "Treffer"} hat.`,
          [wk("Prozentsätze vergleichen", "Der größere Prozentsatz gehört zum besseren Ergebnis.", `${Math.max(p1, p2)} % > ${Math.min(p1, p2)} %`), wk("Ergebnis", `${better} war besser, obwohl ${better === a ? b : a} mehr ${ctx.key === "vokabeln" ? "Wörter richtig" : "Treffer"} hat.`)],
        ),
      ],
    };
  }
  const ctx = pick(rng, QUOTE_CTX.filter((c) => c.wholes.some((w) => (level === 1 ? w >= 50 : w <= 25))));
  const n = pick(rng, ctx.wholes.filter((w) => (level === 1 ? w >= 50 : w <= 25)));
  const k = randInt(rng, 1, n - 1);
  const e = 100 / n;
  const p = k * e;
  const name = pick(rng, NAMES);
  const pGap = gap(p, { unit: "%", mistakes: percentMistakes(k, n) });
  return {
    context: "quote: " + ctx.key,
    intro: [text(ctx.text(k, n, name))],
    steps: [step(
      ctx.q,
      n === 100 ? [text(fr(k, 100), " = ", pGap)] : [text(fr(k, n), " = ", fr(fgap(p, [m(k, `Erweitere auch den Zähler: ${k} · ${e}.`, "erw-zaehler")]), 100), " = ", pGap)],
      n === 100 ? `Bei ${k} von 100: Wie viele Hundertstel sind das?` : `Bei ${k} von ${n}: Mit welcher Zahl kommst du von ${n} auf 100?`,
      `${k}/${n}${n !== 100 ? ` = ${p}/100` : ""} = ${p} %`,
    )],
  };
}

// prozent-strecke-schaetzen ---------------------------------------------------------

const STRECKE_CTX: { key: string; text: (p: number) => string }[] = [
  { key: "download", text: (p) => `Ein Spiel wird geladen. Wo ist der Ladebalken bei ${p} %?` },
  { key: "akku", text: (p) => `Der Akku des Tablets ist zu ${p} % geladen. Markiere den Ladestand.` },
  { key: "wanderung", text: (p) => `Die Strecke ist der ganze Wanderweg. Markiere, wo die Klasse nach ${p} % des Weges ist.` },
  { key: "schwimmbahn", text: (p) => `Die Strecke ist eine Schwimmbahn. Markiere, wo Tim nach ${p} % der Bahn ist.` },
  { key: "hoerbuch", text: (p) => `Die Strecke zeigt ein Hörbuch. Markiere, wo Mia nach ${p} % des Hörbuchs ist.` },
  { key: "tank", text: (p) => `Der Tank des Autos ist zu ${p} % voll. Markiere den Füllstand.` },
  { key: "zaun", text: (p) => `Die Strecke ist ein Gartenzaun. ${p} % sind schon gestrichen. Markiere, wie weit.` },
  { key: "film", text: (p) => `Die Strecke zeigt einen Film. Markiere, wo der Film nach ${p} % ist.` },
];

function streckeSchaetzen(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? [50, 25, 75, 10, 20, 30, 40, 60, 70, 80, 90] : level === 2 ? [35, 65, 45, 55, 15, 85, 75, 60, 40, 95] : [7, 16, 93, 4, 88, 12, 23, 37, 64, 82, 3, 96];
  const p = pick(rng, level === 1 ? (rng() < 0.6 ? [50, 25, 75] : pool) : pool);
  const tol = level === 3 ? 3 : 4;
  const ctx = pick(rng, STRECKE_CTX);
  return {
    context: "strecke: " + ctx.key,
    intro: [text("Die ganze Strecke von 0 bis 100 steht für 100 %.")],
    steps: [step(
      ctx.text(p),
      [{ t: "numberline", line: { start: 0, end: 100, step: 1, labelEvery: 100 }, point: { gap: "point", answer: p, tolerance: tol } }],
      p === 50 ? `50 % ist die Hälfte der Strecke. Teile die Strecke in zwei gleich lange Teile: Wo liegt die Mitte?` : p === 25 || p === 75 ? `Teile die Strecke in vier gleich lange Teile. Wo liegt ${p} %?`
        : `Such zuerst die Hälfte (50 %). Liegt ${p} % links oder rechts davon?`,
      `${p} % liegt bei ${p} von 100. Nach Augenmaß ist alles zwischen ${Math.max(0, p - tol)} % und ${Math.min(100, p + tol)} % richtig.`,
      undefined,
      p === 50
        ? "Die Strecke endet bei 0 und 100. Suche den Punkt, der von beiden Enden gleich weit entfernt ist."
        : p === 25
          ? "Die Hälfte liegt bei 50 %. Teile die linke Hälfte noch einmal."
          : p === 75
            ? "Die Hälfte liegt bei 50 %. Teile die rechte Hälfte noch einmal."
            : `Die Hälfte liegt bei 50 %. ${p} % liegt ${p < 50 ? "links" : "rechts"} der Mitte, zwischen ${Math.floor(p / 25) * 25} % und ${Math.floor(p / 25) * 25 + 25} %.`,
    )],
  };
}

export const dezimalBlocks: BlockDef[] = [
  block("dezimal-stellenwerttafel", stellenwerttafel),
  block("dezimal-in-bruch", dezimalInBruch),
  block("dezimal-zehnerbruch", zehnerbruch),
  block("dezimal-aus-bruch", ausBruch),
  block("dezimal-gleiche-zahlen", gleicheZahlen),
  block("dezimal-nullen", nullen),
  block("dezimal-groessen", groessen),
  block("dezimal-vergleich-zeichen", vergleichZeichen),
  block("dezimal-vergleich-ordnen", vergleichOrdnen),
  block("dezimal-vergleich-nachbarzehntel", nachbarzehntel),
  block("dezimal-zahlenstrahl-ablesen", strahlAblesen),
  block("dezimal-zahlenstrahl-eintragen", strahlEintragen),
  block("dezimal-vergleich-zwischen", vergleichZwischen),
  block("dezimal-komma-setzen", kommaSetzen),
  block("dezimal-vergleich-fehler", vergleichFehler),
  block("periodisch-division-abbrechend", divisionAbbrechend),
  block("periodisch-schreibweise", schreibweise),
  block("periodisch-umwandeln", umwandeln),
  block("periodisch-abbrechend-entscheiden", abbrechendEntscheiden),
  block("periodisch-zuordnen", periodischZuordnen),
  block("periodisch-muster", muster),
  block("periodisch-vergleichen", periodischVergleichen),
  block("periodisch-in-bruch", inBruch),
  block("periodisch-neuntel-regel", neuntelRegel),
  block("periodisch-siebtel", siebtel),
  block("prozent-anteil-bild", anteilBild),
  block("prozent-hundertstel", hundertstel),
  block("prozent-aus-bruch", ausBruchProzent),
  block("prozent-in-bruch", inBruchProzent),
  block("prozent-schreibweisen-zuordnen", schreibweisenZuordnen),
  block("prozent-von-groesse", vonGroesse),
  block("prozent-anteil-bestimmen", anteilBestimmen),
  block("prozent-strecke-schaetzen", streckeSchaetzen),
];
