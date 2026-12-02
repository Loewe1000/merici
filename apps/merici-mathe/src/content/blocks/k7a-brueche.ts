// Kapitel 7.1–7.6: Brüche (Anteile, gemischte Zahlen, Erweitern/Kürzen, Vergleichen, Quotienten, Anteile von Größen).
// Siehe docs/AUFGABEN-LEITFADEN.md. Brüche intern immer als ganzzahlige Zähler/Nenner-Paare.
// Eindeutigkeit: Jede Bruch-Lücke hat genau eine Antwort – entweder ist der Bruch schon vollständig gekürzt
// (Zähler und Nenner teilerfremd gewählt), oder die Anweisung legt Nenner/Form fest.
//
// Fehlerkarten: Jede Fehlerart (util-k7a: KA) wird direkt an der Stelle gesetzt, an der der Generator den Fehlerwert
// erzeugt; bei Auswahl, Zuordnung und Auswahllücken liefert der Generator je Option/Paar eine eigene Karte.
// Die Zeile im Lösungsweg (row) folgt der Gruppe (Textzeile bzw. Tabellenzeile) des Fehlers.

import { formatNumber } from "../check";
import { m as mathOf } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, PartColor, Pt, Rng, SelectGap, ShareLook, ShareSeg, ShareShape, ShareWhole, Step, WorkedLine } from "../types";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { explainWorkedChunk } from "./worked-explanation";
import { quota } from "./util-common";
import {
  choice as baseChoice, circleParts, cmpFrac, coprime, DEN_WORD, divisorsAbove1, type Draft, F, fig, fs, gcd, KA, lcm, lShape,
  ms, multiChoice as baseMultiChoice, NAMES, num, outline, pick, pickCoprime, poly, randInt, range, rectCellList, rectCells,
  rectStrips, reduce, relOf, sample, sel as baseSel, shuffle, sortContent as baseSortContent, text, unequalParts, ft, mt,
  SWAP_NUM, SWAP_DEN, type Kind as CardKind, type KindKey,
} from "./util-k7a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

// ---------------------------------------------------------------------------
// Fehlerkarten

type Over = Partial<CardKind> & { row?: number };

/** Fehlerwert einer Zahlenlücke mit Fehlerkarte; `over` ersetzt einzelne Texte der Fehlerart oder setzt die Zeile im Lösungsweg. */
function mistake(value: number, message: string, kind: KindKey, over: Over = {}): Mistake {
  const { row, ...rest } = over;
  const c: CardKind = { ...KA[kind], ...rest };
  return { value, message, why: c.why, tag: c.tag, ...(c.rule ? { rule: c.rule } : {}), next: c.next, short: c.short, ...(row !== undefined ? { row } : {}) };
}

/** Karte einer falsch gewählten Option / Paarung (mit eigener Kurzmeldung am Feld) */
export interface OptCard extends CardKind { message: string; row?: number }
const oc = (message: string, tag: string, why: string, rule: string | undefined, next: string, short: string): OptCard => ({ message, tag, why, ...(rule ? { rule } : {}), next, short });
const detail = (c: OptCard) => ({ message: c.message, why: c.why, tag: c.tag, ...(c.rule ? { rule: c.rule } : {}), next: c.next, short: c.short, ...(c.row !== undefined ? { row: c.row } : {}) });

/** Karte für eine vergessene richtige Karte bei „Wähle alle aus“ – bestätigt nichts und nennt keine Option. */
const MISS = oc(
  "Prüfe noch einmal jede Möglichkeit einzeln.", "Auswahl unvollständig",
  "Bei „Wähle alle aus“ kann mehr als eine Möglichkeit zur Aufgabe passen. Nicht jede wurde einzeln geprüft.",
  "Jede Möglichkeit wird für sich an der Aufgabe geprüft.", "Gehe alle Möglichkeiten noch einmal der Reihe nach durch.", "Nicht jede Möglichkeit wurde einzeln geprüft.",
);

type CardOf = (label: string) => OptCard;

/** Einfachauswahl: cardOf liefert zu jeder falschen Option die Karte (nicht aus dem Label abgeschnitten, sondern gezielt geschrieben). */
const choice = (rng: Rng, correct: string, distractors: string[], cardOf: CardOf, count = 4): Content => {
  const node = baseChoice(rng, correct, distractors, count);
  if (node.t === "choice") node.mistakes = node.options.flatMap((label, option) => (node.answer.includes(option) ? [] : [{ option, ...detail(cardOf(label)) }]));
  return node;
};
const multiChoice = (rng: Rng, correct: string[], wrong: string[], cardOf: CardOf, missRow?: number): Content => {
  const node = baseMultiChoice(rng, correct, wrong);
  if (node.t === "choice") node.mistakes = node.options.map((label, option) => ({ option, ...detail(node.answer.includes(option) ? { ...MISS, ...(missRow === undefined ? {} : { row: missRow }) } : cardOf(label)) }));
  return node;
};
const sel = (options: string[], answer: number, cardOf: (label: string, index: number) => OptCard): SelectGap => ({
  ...baseSel(options, answer),
  mistakes: options.flatMap((label, option) => (option === answer ? [] : [{ option, ...detail(cardOf(label, option)) }])),
});

/** Vergleichszeichen: gewählt wird <, > oder =. Die Karte beschreibt, was das Kind getan hat – ohne die Lösung zu nennen. */
const REL = ["<", ">", "="];
const relCard = (answer: string): ((label: string) => OptCard) => (label) => label === "="
  ? oc("Prüfe noch einmal, ob beide Anteile gleich groß sind.", "Gleich gewählt", "Du hast beide Anteile für gleich groß gehalten.",
    "Zwei Brüche sind nur dann gleich groß, wenn man den einen durch Erweitern oder Kürzen in den anderen umformen kann.",
    "Bringe beide Brüche auf denselben Nenner und vergleiche die Zähler.", "Die Anteile sind nicht gleich groß.")
  : answer === "="
    ? oc("Prüfe noch einmal, ob ein Anteil wirklich größer ist.", "Ungleich gewählt", "Du hast angenommen, dass ein Anteil größer ist als der andere.",
      "Zwei Brüche sind gleich groß, wenn man den einen durch Erweitern oder Kürzen in den anderen umformen kann.",
      "Bringe beide Brüche auf denselben Nenner und vergleiche die Zähler.", "Beide Anteile sind gleich groß.")
    : oc("Prüfe noch einmal, welcher Anteil größer ist.", "Zeichen vertauscht", "Du hast das Zeichen in die falsche Richtung gesetzt.",
      "Das Zeichen öffnet sich zur größeren Zahl.", "Bestimme, welcher Anteil größer ist, und richte das Zeichen danach aus.", "Das Zeichen zeigt in die falsche Richtung.");
const relSel = (c: number) => { const answer = c < 0 ? 0 : c > 0 ? 1 : 2; return sel(REL, answer, relCard(REL[answer])); };

const sortContent = (rng: Rng, items: { text: string; key: number }[], ascending: boolean): Content => {
  const node = baseSortContent(rng, items, ascending);
  if (node.t !== "sort" || node.answer.length < 2) return node;
  node.mistakes = [{
    order: [...node.answer].reverse(), message: "Die Reihenfolge ist umgekehrt.", why: "Du hast die gesuchte Richtung verwechselt.", tag: "Umgekehrt sortiert",
    rule: `Vergleiche die Brüche und beginne mit dem ${ascending ? "kleinsten" : "größten"} Anteil.`,
    next: `Suche unter allen Zahlen den ${ascending ? "kleinsten" : "größten"} Anteil und lege ihn an den Anfang.`,
    short: `Es beginnt der ${ascending ? "kleinste" : "größte"} Anteil.`,
  }];
  return node;
};

/** Zuordnung: cardOf liefert zu jedem falschen Paar (links, rechts) die Karte; die Zeile im Lösungsweg ist die Zeile der linken Karte. */
function matchContent(left: string[], right: string[], answer: number[], cardOf: (l: string, r: string) => OptCard): Content {
  const mistakes = left.flatMap((l, li) => right.flatMap((r, ri) => (answer[li] === ri ? [] : [{ left: li, right: ri, row: li, ...detail(cardOf(l, r)) }])));
  return { t: "match", left, right, answer, mistakes };
}

// ---------------------------------------------------------------------------
// Anteilmodell (t: "share") zu Sachsituationen: Bild des Ganzen je Kontext. Neue Bilder zählen nicht zum Fingerabdruck
// (keyless); ein Bild teilt das Ganze nur, wenn der Text die Teilung schon nennt – sonst bleibt es ungeteilt.

type ShareNode = Extract<Content, { t: "share" }>;
/** Form und Bild eines Ganzen: Kreis (mit Bild), Rechteck (Raster mit Bild oder Beet) oder Balken */
export interface SharePic { shape: ShareShape; look?: ShareLook; grid?: "schoko" | "lasagne" | "plain" }
const SHARE_PIC: Record<string, SharePic> = {
  pizza: { shape: "circle", look: "pizza" }, pfannkuchen: { shape: "circle", look: "pfannkuchen" }, melone: { shape: "circle", look: "melone" },
  kuchen: { shape: "circle", look: "kuchen" }, torte: { shape: "circle", look: "kuchen" }, apfelkuchen: { shape: "circle", look: "kuchen" },
  kaesekuchen: { shape: "circle", look: "kuchen" }, waffel: { shape: "circle" },
  beet: { shape: "rect", look: "beet" }, schokolade: { shape: "rect", grid: "schoko" }, lasagne: { shape: "rect", grid: "lasagne" },
  blechkuchen: { shape: "rect", grid: "plain" }, brownies: { shape: "rect", grid: "schoko" },
  baguette: { shape: "bar" }, riegel: { shape: "bar" }, stoff: { shape: "bar" }, brett: { shape: "bar" }, karten: { shape: "bar" },
};
/** Bild zum Kontext (ctx aus SHARE_ITEMS, FOODS, DIST); blech = rechteckiges Blech statt runder Kuchen */
export const sharePic = (ctx: string, blech = false): SharePic | undefined => (blech && ctx === "kuchen" ? SHARE_PIC.blechkuchen : SHARE_PIC[ctx]);
/** höchstens so viele Ganze in einem Bild (am Handy sonst zu hoch) */
export const shareMax = (pic: SharePic) => (pic.shape === "rect" ? 3 : 6);
/** Raster für n Stücke: möglichst quadratisch, mehr Spalten als Zeilen (Primzahl: eine Zeile) */
function gridOf(n: number): [number, number] {
  let rows = 1;
  for (let r = 2; r * r <= n; r++) if (n % r === 0) rows = r;
  return [n / rows, rows];
}
/** Personenfarben im Anteilmodell (Legende): der Reihe nach; Grün/Rot erst zuletzt (Rückmeldefarben) */
export const SHARE_COLORS: PartColor[] = ["blue", "yellow", "purple", "cat1", "cat5", "cat2", "cat6", "green"];
/** ein Ganzes: ohne parts ungeteilt, sonst in parts gleiche Teile; segs liegen ab Anfang (beim Raster zeilenweise) */
export function shareWhole(pic: SharePic, parts?: number, segs?: ShareSeg[]): ShareWhole {
  const s = segs?.length ? { segs } : {};
  if (pic.grid) {
    if (!parts) return pic.grid === "lasagne" ? { cols: 1, rows: 1, look: "lasagne", ...s } : s;
    const [cols, rows] = gridOf(parts);
    return { cols, rows, ...(pic.grid === "plain" ? {} : { look: pic.grid }), ...s };
  }
  return { ...(pic.look ? { look: pic.look } : {}), ...(parts && parts > 1 ? { parts } : {}), ...s };
}
/** geteiltes Ganzes im Lösungsweg; das Beet-Bild (9 Pflanzenspalten) nur, wenn die Teilung keine Pflanzen zerschneidet */
export function splitWhole(pic: SharePic, parts: number, segs: ShareSeg[]): ShareWhole {
  const whole = shareWhole(pic, parts, segs);
  if (whole.look === "beet" && 9 % parts !== 0) delete whole.look;
  return whole;
}
/** Bild mit count gleichen Ganzen (ungeteilt bzw. geteilt), optional mit Empfängern – als Zusatz ohne Fingerabdruck */
export function sharePicture(pic: SharePic, wholes: ShareWhole[], recipients?: string[]): ShareNode {
  return keyless({ t: "share", shape: pic.shape, wholes, ...(recipients?.length ? { recipients } : {}) });
}
/** Zeile des Lösungswegs mit Bild */
const wkShow = (line: WorkedLine, show: Content): WorkedLine => ({ ...line, show: [show] });

// ---------------------------------------------------------------------------
// Brüche mit Lücken – Vertauschen und „noch nicht gekürzt“ mit eigener Karte

/** Bruch mit Lücken in Zähler und Nenner; Vertauschen wird immer abgefangen. */
function fracGap(n: number, d: number, extra: { num?: Mistake[]; den?: Mistake[]; swapRow?: number } = {}): ReturnType<typeof F> {
  const over: Over = extra.swapRow === undefined ? {} : { row: extra.swapRow };
  return F(
    num(n, { mistakes: [...(extra.num ?? []), mistake(d, SWAP_NUM, "swap-zaehler", over)] }),
    num(d, { mistakes: [...(extra.den ?? []), mistake(n, SWAP_DEN, "swap-nenner", over)] }),
  );
}

/** Gemischte Zahl mit Lücken für Ganze, Zähler, Nenner. */
function mixedGap(w: number, n: number, d: number, extra: { whole?: Mistake[]; num?: Mistake[]; den?: Mistake[]; swapRow?: number } = {}): ReturnType<typeof F> {
  const over: Over = extra.swapRow === undefined ? {} : { row: extra.swapRow };
  return F(
    num(n, { mistakes: [...(extra.num ?? []), mistake(d, SWAP_NUM, "swap-zaehler", over)] }),
    num(d, { mistakes: [...(extra.den ?? []), mistake(n, SWAP_DEN, "swap-nenner", over)] }),
    num(w, { mistakes: extra.whole }),
  );
}

/** Fehlerhinweise „noch nicht vollständig gekürzt“ für jede Zwischenstufe von n/d. */
function notFullyReduced(n: number, d: number): { num: Mistake[]; den: Mistake[] } {
  const g = gcd(n, d);
  const steps = divisorsAbove1(g).filter((t) => t < g).map((t) => g / t);
  const message = "Das kannst du noch weiter kürzen.";
  return {
    num: [mistake(n, message, "kuerz-nicht-voll"), ...steps.map((s) => mistake(s * (n / g), message, "kuerz-nicht-voll"))],
    den: [mistake(d, message, "kuerz-nicht-voll"), ...steps.map((s) => mistake(s * (d / g), message, "kuerz-nicht-voll"))],
  };
}

/** Jeder wertgleiche Bruch ist richtig (750/1000 wie 3/4) – für Aufgaben, die das Kürzen nicht verlangen. */
const reduceAny = (f: ReturnType<typeof F>): ReturnType<typeof F> => { f.frac.reduce = "any"; return f; };

// ---------------------------------------------------------------------------
// Lösungsweg und Schritt

function workedTitle(expression: string, label?: string): string {
  if (label) return `${label} berechnen`;
  if (/\s:\s/.test(expression)) return "Teilen";
  if (/\s[·×*]\s/.test(expression)) return "Multiplizieren";
  if (/\s\+\s/.test(expression)) return "Zusammenzählen";
  if (/\s[−-]\s/.test(expression)) return "Unterschied berechnen";
  if (/[<>≠]/.test(expression)) return "Vergleichen";
  if (/\d+\s*\/\s*\d+/.test(expression)) return "Bruch bestimmen";
  if (expression.includes("=")) return "Gleichwertig umformen";
  return "Begründung";
}

/** Macht aus jeder konkret eingesetzten Erklärung einzelne Rechen- oder Begründungszeilen. */
function workedLines(instruction: string, hint: string, explanation: string): WorkedLine[] {
  const grid = explanation.match(/^(\d+)\s*Kästchen\s*:\s*(\d+)\s*=\s*(\d+)\s*Kästchen\s*,\s*[·×*]\s*(\d+)\s*=\s*(\d+)\s*Kästchen$/iu);
  if (grid && /färb/i.test(instruction)) {
    const [, totalText, denominatorText, onePartText, numeratorText, coloredText] = grid;
    const total = Number(totalText), denominator = Number(denominatorText);
    const onePart = Number(onePartText), numerator = Number(numeratorText), colored = Number(coloredText);
    if (total / denominator === onePart && onePart * numerator === colored) return [
      { title: "Kästchen pro gleich großem Teil bestimmen", text: `Der Nenner ${denominator} teilt das Rechteck in ${denominator} gleich große Teile. Ich teile ${total} Kästchen gleichmäßig auf: ${total} : ${denominator} = ${onePart} Kästchen pro Teil.`, calc: [`${total} : ${denominator} = ${onePart}`] },
      { title: "Gefärbte Teile zählen", text: `Der Zähler ${numerator} bedeutet, dass ${numerator} dieser Teile gefärbt werden. Mit ${onePart} Kästchen pro Teil sind das ${onePart} · ${numerator} = ${colored} Kästchen.`, calc: [`${onePart} · ${numerator} = ${colored}`] },
    ];
  }
  const segments = explanation.split(/(?<=[.!?])\s+|\s*;\s*|\s*→\s*|\s+·\s+(?=[\p{Lu}][\p{L}\s-]*:\s)/u).map((part) => part.trim()).filter(Boolean);
  const lines: WorkedLine[] = [];
  for (const segment of segments) {
    const match = segment.match(/^([\p{L}][\p{L}\s/-]*?):\s+(.+)$/u);
    const label = match?.[1];
    const raw = match?.[2] ?? segment;
    // Formelkette in $…$ (Brüche als MathML): ohne $ zerlegen; im Lösungsweg bleibt die Kette eine Formel
    const tex = /^\$[^$]+\$$/.test(raw);
    const expression = tex ? raw.slice(1, -1) : raw;
    const chain = expression.split(/\s*=\s*/).map((part) => part.trim()).filter(Boolean).filter((part, i, all) => i === 0 || part !== all[i - 1]);
    const fraction = expression.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (fraction) {
      lines.push({ title: "Bruch aufschreiben", text: `Der Zähler ${fraction[1]} zählt die betrachteten Teile; der Nenner ${fraction[2]} zählt alle gleich großen Teile.`, calc: [`${fraction[1]}/${fraction[2]}`] });
    } else if (chain.length > 2 && /\b(?:also|fehlen|damit|deshalb|daher|insgesamt|ergibt|bleiben|übrig)\b/iu.test(expression)) {
      lines.push({ title: "Zusammenhang der Bruchschritte", text: expression });
    } else if (chain.length > 2) {
      // eine Zeile je Gleichungskette (Tabellenzeile), damit die Zeile eines Fehlers zur Zeile im Lösungsweg passt
      const calcs = chain.slice(0, -1).map((part, i) => `${part} = ${chain[i + 1]}`);
      const explained = tex ? [] : calcs.map((calc) => explainWorkedChunk(calc, { instruction, hint, topic: label ?? "Brüche" })).filter((item, i) => item !== calcs[i]);
      const joined = calcs.join(" ; ");
      const own = /\(\d+ · \d+ \+ \d+\)\/|\\frac\{\d+ \\cdot \d+ \+ \d+\}/.test(joined) ? "Rechne Ganze mal Nenner plus Zähler. Der Nenner bleibt gleich."
        : /\\frac\{\d+ \\cdot \d+\}\{\d+ \\cdot \d+\}/.test(joined) ? "Multipliziere Zähler und Nenner mit derselben Zahl."
        : /^\d+\/\d+ = \d+ : \d+/.test(joined) ? "Der Bruchstrich bedeutet „geteilt durch“: Teile den Zähler durch den Nenner."
          : /^\d+ = \d+ · \d+\/\d+/.test(joined) ? "Ein Ganzes sind Nenner durch Nenner: Multipliziere die Zahl mit dem Bruch, dann bleibt der Wert gleich." : undefined;
      lines.push({ title: tex ? (own?.startsWith("Rechne Ganze") ? "In unechten Bruch umwandeln" : own ? "Erweitern" : "Rechnen") : workedTitle(calcs[0], label), text: own ?? (explained.length ? explained.join(" ") : "Rechne die Schritte nacheinander."), calc: tex ? [raw] : calcs });
    } else if (tex) {
      lines.push({ title: "Rechnen", text: label ? `${label}:` : "Rechne nacheinander.", calc: [raw] });
    } else if (/[=<>]/.test(expression) && /\d/.test(expression)) {
      lines.push({ title: workedTitle(expression, label), text: explainWorkedChunk(expression, { instruction, hint, topic: label ?? "Brüche" }), calc: [expression] });
    } else {
      lines.push({ title: workedTitle(segment), text: segment });
    }
  }
  if (lines.length === 1 && lines[0].calc?.length) lines.unshift({ title: "Vorgehen", text: hint });
  else if (lines.length === 1 && lines[0].text !== hint) lines.unshift({ title: "Prüfidee", text: hint });
  return lines.length ? lines : [{ title: "Rechenweg", text: hint }, { title: "Ergebnis", text: explanation }];
}

/**
 * Schritt mit Lösungsweg. Ohne `worked` wird der Lösungsweg aus der Erklärung (Zeilen getrennt durch „;“ bzw. Satzende) gebildet.
 * Die Zeile jedes Fehlers im Lösungsweg (row) ist die Zeile der Textzeile bzw. Tabellenzeile, in der der Fehler steht.
 */
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintRetry?: string): Step => {
  // ein Lösungsweg hat mindestens zwei Zeilen: bei nur einer kommt der Tipp als Vorgehen davor
  explanation = cleanExplanation(explanation);
  const lines = cleanWorked(worked ? (worked.length >= 2 ? worked : [wk("Vorgehen", hint), ...worked]) : workedLines(instruction, hint, explanation));
  return { instruction, content: assignRows(content, lines), hint, explanation, worked: lines, ...(hintRetry ? { hintRetry } : {}) };
};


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

/** Lösungsweg „vollständig kürzen“: X/Y = a/b mit dem größten gemeinsamen Teiler */
const reduceWorked = (X: number, Y: number, a: number, b: number): WorkedLine[] => [
  wk("Gemeinsamen Teiler suchen", `${X} und ${Y} sind beide durch ${X / a} teilbar, und danach bleibt kein gemeinsamer Teiler mehr.`, `${X} = ${a} · ${X / a}`, `${Y} = ${b} · ${X / a}`),
  wk("Kürzen", `Teile Zähler und Nenner durch ${X / a}.`, `${fs(X, Y)} = ${fs(a, b)}`),
];

/** alle Fehlerobjekte in einem Inhaltsknoten (Zahlenlücken, Auswahl, Sortieren, Zuordnen) */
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
 * bildet eine Gruppe; passen Gruppen und Lösungswegzeilen zusammen, gehört die i-te Gruppe zur i-ten Zeile, sonst zur letzten.
 */
function assignRows(content: Content[], worked: WorkedLine[]): Content[] {
  const last = Math.max(0, worked.length - 1);
  const groups: Record<string, unknown>[][] = [];
  for (const node of content) {
    if (node.t === "table") for (const row of node.rows) groups.push(mistakeHolders(row));
    else groups.push(mistakeHolders(node));
  }
  const withMistakes = groups.filter((group) => group.length);
  // eine einleitende Zeile („Vorgehen“, „Prüfidee“ oder eine Vorbemerkung) verschiebt die Zuordnung um eins
  const lead = worked.length > 1 && (/^(Vorgehen|Prüfidee)$/.test(worked[0].title ?? "") || worked.length === withMistakes.length + 1) ? 1 : 0;
  withMistakes.forEach((group, index) => {
    const row = withMistakes.length === 1 ? last : Math.min(last, index + lead);
    for (const item of group) if (item.row === undefined) item.row = row;
  });
  return content;
}

/** Lücken-Mistakes in der Reihenfolge der Zahlenlücken aktualisieren (für Zeilen-Zuordnung) */
function updateNumberMistakes(
  content: Content[],
  update: (mistake: Record<string, unknown>, gapIndex: number) => Record<string, unknown>,
): void {
  let gapIndex = 0;
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (record.gap === "number") {
      const index = gapIndex++;
      if (Array.isArray(record.mistakes)) {
        record.mistakes = (record.mistakes as unknown[]).map((raw) =>
          raw && typeof raw === "object" ? update(raw as Record<string, unknown>, index) : raw);
      }
    }
    for (const [key, child] of Object.entries(record)) if (key !== "mistakes") visit(child);
  };
  visit(content);
}

function setNumberMistakeRows(content: Content[], rows: number[]): void {
  updateNumberMistakes(content, (detail, index) => ({ ...detail, row: rows[index] ?? 0 }));
}

function setAllMistakeRows(value: unknown, row: number): void {
  if (Array.isArray(value)) { value.forEach((child) => setAllMistakeRows(child, row)); return; }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  if (Array.isArray(record.mistakes)) {
    record.mistakes = record.mistakes.map((raw) => raw && typeof raw === "object" ? { ...raw, row } : raw);
  }
  for (const [key, child] of Object.entries(record)) if (key !== "mistakes") setAllMistakeRows(child, row);
}

// ---------------------------------------------------------------------------
// Gemeinsame Figuren: ein Ganzes in n gleich große Teile

type Kind = "strips" | "circle" | "grid";

const GRID_SHAPES: Record<number, [number, number][]> = {
  4: [[2, 2]], 6: [[3, 2], [2, 3]], 8: [[4, 2], [2, 4]], 9: [[3, 3]], 10: [[5, 2]], 12: [[4, 3], [3, 4], [6, 2]], 15: [[5, 3]], 16: [[4, 4]], 20: [[5, 4]], 24: [[6, 4]],
};

function kindsFor(n: number): Kind[] {
  const kinds: Kind[] = [];
  if (n <= 12) kinds.push("strips", "circle");
  if (GRID_SHAPES[n]) kinds.push("grid");
  return kinds;
}

/** Ein Ganzes (Streifen 8 × 3, Kreis r = 2,5 oder Rechteck aus Zellen) an Position x, y; Größe ca. 8 × 5 */
function wholeItems(rng: Rng, kind: Kind, n: number, shaded: readonly number[], x = 0, y = 0): { items: FigureItem[]; w: number; h: number } {
  if (kind === "circle") return { items: circleParts(x + 2.5, y + 2.5, 2.5, n, shaded), w: 5, h: 5 };
  if (kind === "grid") {
    const [cols, rows] = pick(rng, GRID_SHAPES[n]);
    const size = Math.min(8 / cols, 4.5 / rows, 2);
    return { items: rectCells(x, y, cols * size, rows * size, cols, rows, shaded), w: cols * size, h: rows * size };
  }
  return { items: rectStrips(x, y, 8, 3, n, shaded), w: 8, h: 3 };
}

function partsFigure(rng: Rng, n: number, shaded: readonly number[], kind: Kind): Content {
  const { items, w, h } = wholeItems(rng, kind, n, shaded, 0.5, 0.5);
  return fig(w + 1, h + 1, items);
}

/** m zufällige Teile von n */
const someParts = (rng: Rng, n: number, m: number) => sample(rng, range(0, n - 1), m);
/** die ersten m Teile (zusammenhängend) */
const firstParts = (m: number) => range(0, m - 1);

// ---------------------------------------------------------------------------
// 7.1 bruch-anteil-ablesen

interface Leaf { x: number; y: number; w: number; h: number; depth: number }

/** Figur, die mehrmals halbiert wurde – die feinste Einteilung ist nicht überall eingezeichnet. */
function halvingFigure(rng: Rng): { items: FigureItem[]; w: number; h: number; answer: [number, number]; pieces: number; colored: number } | null {
  const square = rng() < 0.4;
  let leaves: Leaf[] = [{ x: 0, y: 0, w: square ? 6 : 8, h: square ? 6 : 4, depth: 0 }];
  const splits = randInt(rng, 2, 3);
  for (let s = 0; s < splits; s++) {
    const candidates = leaves.filter((leaf) => leaf.depth < 3);
    const leaf = s === 0 ? leaves[0] : pick(rng, candidates);
    const vertical = leaf.w > leaf.h || (leaf.w === leaf.h && rng() < 0.5);
    const children: Leaf[] = vertical
      ? [{ ...leaf, w: leaf.w / 2, depth: leaf.depth + 1 }, { ...leaf, x: leaf.x + leaf.w / 2, w: leaf.w / 2, depth: leaf.depth + 1 }]
      : [{ ...leaf, h: leaf.h / 2, depth: leaf.depth + 1 }, { ...leaf, y: leaf.y + leaf.h / 2, h: leaf.h / 2, depth: leaf.depth + 1 }];
    leaves = leaves.flatMap((item) => (item === leaf ? children : [item]));
  }
  const maxDepth = Math.max(...leaves.map((leaf) => leaf.depth));
  if (leaves.every((leaf) => leaf.depth === maxDepth)) return null;
  const den = 2 ** maxDepth;
  for (let attempt = 0; attempt < 20; attempt++) {
    const chosen = sample(rng, leaves, randInt(rng, 1, 2));
    const units = chosen.reduce((sum, leaf) => sum + 2 ** (maxDepth - leaf.depth), 0);
    if (units % 2 === 0 || units >= den) continue;
    const items = leaves.map((leaf) => poly([[leaf.x, leaf.y], [leaf.x + leaf.w, leaf.y], [leaf.x + leaf.w, leaf.y + leaf.h], [leaf.x, leaf.y + leaf.h]], chosen.includes(leaf)));
    return { items, w: square ? 6 : 8, h: square ? 6 : 4, answer: [units, den], pieces: leaves.length, colored: chosen.length };
  }
  return null;
}

/** Quadrat mit Diagonalen: Stücke verschiedener Form und Größe */
function diagonalFigure(rng: Rng): { items: FigureItem[]; answer: [number, number]; pieces: number; colored: number } {
  const s = 6;
  const c: Pt = [3, 3];
  const rot = randInt(rng, 0, 3);
  const turn = (p: Pt): Pt => {
    let [x, y] = p;
    for (let i = 0; i < rot; i++) [x, y] = [s - y, x];
    return [x, y];
  };
  const P = (points: Pt[], filled: boolean) => poly(points.map(turn), filled);
  if (rng() < 0.5) {
    // eine Diagonale, eine Hälfte nochmals halbiert: 1/2, 1/4, 1/4
    const big: Pt[] = [[0, 0], [s, 0], [0, s]];
    const small1: Pt[] = [[s, 0], [s, s], c];
    const small2: Pt[] = [[s, s], [0, s], c];
    const variant = randInt(rng, 0, 1);
    return {
      items: [P(big, variant === 1), P(small1, true), P(small2, false)],
      answer: variant === 1 ? [3, 4] : [1, 4],
      pieces: 3,
      colored: variant === 1 ? 2 : 1,
    };
  }
  // vier kleine Quadrate, eins davon durch die Diagonale halbiert: 1/4, 1/4, 1/4, 1/8, 1/8
  const h = s / 2;
  const squares: Pt[][] = [[[h, 0], [s, 0], [s, h], [h, h]], [[0, h], [h, h], [h, s], [0, s]], [[h, h], [s, h], [s, s], [h, s]]];
  const tri1: Pt[] = [[0, 0], [h, 0], [h, h]];
  const tri2: Pt[] = [[0, 0], [h, h], [0, h]];
  const extra = randInt(rng, 0, 2);
  const filledSquares = sample(rng, [0, 1, 2], extra);
  return {
    items: [...squares.map((sq, i) => P(sq, filledSquares.includes(i))), P(tri1, true), P(tri2, false)],
    answer: [1 + 2 * extra, 8],
    pieces: 5,
    colored: 1 + extra,
  };
}

function anteilAblesen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 2, 12);
    const kind = pick(rng, kindsFor(n));
    const figure = partsFigure(rng, n, [randInt(rng, 0, n - 1)], kind);
    return {
      steps: [
        step(
          "In wie viele gleich große Teile ist das Ganze geteilt?",
          [figure, text(num(n, { mistakes: kind === "strips" ? [mistake(n - 1, "Zähle die Teile, nicht die Trennlinien.", "trennlinien")] : [] }), " Teile")],
          `Im ${kind === "circle" ? "Kreis" : kind === "strips" ? "Streifen" : "Rechteck"} ist 1 Teil gefärbt. Zähle ihn und alle weißen Teile.`,
          `Das Ganze ist in ${n} gleich große Teile geteilt.`,
        ),
        step(
          "Welcher Anteil ist gefärbt? Schreibe als Bruch.",
          [figure, text("gefärbt: ", fracGap(1, n, { den: [mistake(n - 1, "Du hast nur die weißen Teile gezählt. Im Nenner steht die Anzahl aller Teile.", "nenner-teilmenge")] }))],
          "Der Nenner zählt alle Teile, der Zähler die gefärbten.",
          `1 von ${n} Teilen ist gefärbt: ${fs(1, n)}`,
        ),
      ],
    };
  }
  if (level === 2) {
    const n = randInt(rng, 5, 12);
    const m = pickCoprime(rng, n, 2, n - 1);
    const kind = pick(rng, kindsFor(n));
    const figure = partsFigure(rng, n, someParts(rng, n, m), kind);
    const white = n - m;
    return {
      steps: [step(
        "Welcher Anteil ist gefärbt, welcher ist weiß?",
        [
          figure,
          text("gefärbt: ", fracGap(m, n, { num: [mistake(white, "Das ist die Anzahl der weißen Teile.", "weisse-gezaehlt", { row: 1 })], den: [mistake(white, "Im Nenner steht die Anzahl aller Teile – nicht nur der weißen.", "nenner-teilmenge", { row: 1 })], swapRow: 1 })),
          text("weiß: ", fracGap(white, n, { num: [mistake(m, "Das ist die Anzahl der gefärbten Teile.", "gefaerbt-gezaehlt", { row: 1 })], den: [mistake(m, "Im Nenner steht die Anzahl aller Teile – nicht nur der gefärbten.", "nenner-teilmenge", { row: 1 })], swapRow: 1 })),
        ],
        "Zähle zuerst alle Teile. Das ist der Nenner bei beiden Brüchen.",
        `${n} Teile: ${m} gefärbt, ${white} weiß; gefärbt: ${fs(m, n)}, weiß: ${fs(white, n)}`,
        [
          wk("Teile zählen", `Das Ganze ist in ${n} gleich große Teile geteilt: ${m} sind gefärbt, ${white} sind weiß.`),
          wk("Brüche schreiben", "Der Nenner zählt alle Teile, der Zähler die gefärbten bzw. die weißen Teile.", `gefärbt: ${fs(m, n)}`, `weiß: ${fs(white, n)}`),
        ],
      )],
    };
  }
  // Stufe 3: Zerlegung nicht vollständig eingezeichnet
  let shape = rng() < 0.6 ? halvingFigure(rng) : null;
  for (let i = 0; i < 5 && !shape; i++) shape = halvingFigure(rng);
  const data = shape
    ? { items: shape.items, width: shape.w, height: shape.h, answer: shape.answer, pieces: shape.pieces, colored: shape.colored }
    : (() => { const d = diagonalFigure(rng); return { ...d, width: 6, height: 6 }; })();
  const [a, b] = data.answer;
  return {
    steps: [step(
      "Welcher Anteil der Figur ist gefärbt?",
      [
        fig(data.width + 1, data.height + 1, data.items.map((item) => (item.k === "polygon" ? { ...item, points: item.points.map(([x, y]) => [x + 0.5, y + 0.5] as Pt) } : item))),
        text("gefärbt: ", fracGap(a, b, {
          num: [mistake(data.colored, "Die Stücke sind nicht gleich groß. Zähle in Teilen so groß wie das kleinste Stück.", "stuecke-ungleich")],
          den: [mistake(data.pieces, "Die Stücke sind nicht gleich groß – du darfst sie nicht einfach zählen. Wie oft passt das kleinste Stück in die Figur?", "stuecke-ungleich")],
        })),
      ],
      "Die Teile sind nicht gleich groß. Denke dir die ganze Figur in Stücke so groß wie das kleinste Teil zerlegt.",
      `Das kleinste Stück passt ${b}-mal in die Figur. Gefärbt sind so viel wie ${a} kleinste Stücke: ${fs(a, b)}.`,
      [
        wk("Kleinstes Stück wählen", `Das kleinste Stück passt ${b}-mal in die ganze Figur. So groß sind die neuen gleichen Teile.`),
        wk("Gefärbte Stücke zählen", `Gefärbt ist so viel wie ${a} dieser kleinen Stücke.`, `${a} von ${b} → ${fs(a, b)}`),
      ],
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.1 bruch-anteil-faerben

function gridFigure(cells: Pt[], shadeCount?: number): Content {
  const w = Math.max(...cells.map((c) => c[0])) + 1;
  const h = Math.max(...cells.map((c) => c[1])) + 1;
  const moved = cells.map(([x, y]) => [x + 1, y + 1] as Pt);
  return {
    t: "grid",
    cols: w + 2,
    rows: h + 2,
    polygons: [{ points: outline(moved) }],
    ...(shadeCount !== undefined ? { shade: { gap: "shade" as const, answer: shadeCount, cells: moved } } : {}),
  };
}

function rectFor(rng: Rng, n: number, min: number, max: number): [number, number] {
  const options: [number, number][] = [];
  for (let w = 2; w <= 10; w++) for (let h = 2; h <= 6; h++) if ((w * h) % n === 0 && w * h >= min && w * h <= max && w >= h) options.push([w, h]);
  return pick(rng, options);
}

const FIGURE_SIZES = [
  [3, 4], [4, 4], [3, 5], [4, 5], [5, 5], [4, 6], [3, 7], [5, 6], [4, 7], [6, 6], [3, 8], [5, 8], [4, 9], [6, 7], [2, 9], [6, 8], [4, 10], [5, 7],
];

function anteilFaerben(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.5) {
    // passende Figur auswählen
    const [n, m] = pick(rng, [[4, 3], [6, 5], [8, 3], [5, 2], [3, 2], [10, 3], [12, 5], [9, 4], [6, 1], [8, 5]]);
    const sizes = sample(rng, FIGURE_SIZES, 6);
    const good = sizes.filter(([a, b]) => (a * b) % n === 0);
    if (good.length >= 1 && good.length <= 4) {
      const label = ([a, b]: number[]) => `${a} × ${b} Kästchen`;
      const choiceNode = multiChoice(rng, good.map(label), sizes.filter((s) => !good.includes(s)).map(label), () => oc(
        "Prüfe, ob sich die Kästchenzahl ohne Rest durch den Nenner teilen lässt.", "Teilbarkeit nicht geprüft",
        "Bei diesem Rechteck bleiben beim Verteilen Kästchen übrig.",
        "Nur wenn sich die Zahl der Kästchen ohne Rest durch den Nenner teilen lässt, kann man den Bruchteil färben, ohne ein Kästchen zu teilen.",
        "Multipliziere Länge und Breite und prüfe, ob der Nenner die Kästchenzahl teilt.", "Die Kästchenzahl ist nicht durch den Nenner teilbar.",
      ));
      // jede Karte zeigt auf die Zeile ihres Rechtecks
      if (choiceNode.t === "choice") for (const item of choiceNode.mistakes ?? []) (item as { row?: number }).row = sizes.findIndex((size) => label(size) === choiceNode.options[item.option]);
      const divisible = (a: number, b: number) => (a * b) % n === 0;
      return {
        steps: [step(
          `Bei welchen Rechtecken kannst du genau ${fs(m, n)} der Kästchen färben, ohne ein Kästchen zu teilen? Wähle alle aus.`,
          [choiceNode],
          `Die Anzahl der Kästchen muss sich ohne Rest durch ${n} teilen lassen.`,
          sizes.map(([a, b]) => `${a} · ${b} = ${a * b}: ${divisible(a, b) ? `durch ${n} teilbar` : `nicht durch ${n} teilbar`}`).join("; "),
          sizes.map(([a, b]) => (divisible(a, b)
            ? wk(`${a} × ${b} Kästchen`, `Das Rechteck hat ${a * b} Kästchen. Sie lassen sich in ${n} gleich große Teile teilen.`, `${a} · ${b} = ${a * b}`, `${a * b} : ${n} = ${(a * b) / n}`)
            : wk(`${a} × ${b} Kästchen`, `Das Rechteck hat ${a * b} Kästchen. Sie lassen sich nicht ohne Rest durch ${n} teilen.`, `${a} · ${b} = ${a * b}`))),
          `${sizes[0][0]} · ${sizes[0][1]} = ${sizes[0][0] * sizes[0][1]}. Prüfe, ob diese Zahl durch ${n} teilbar ist.`,
        )],
      };
    }
  }
  const n = level === 1 ? pick(rng, [2, 3, 4, 5, 6, 8, 10]) : pick(rng, [3, 4, 5, 6, 8, 10, 12]);
  const m = level === 1 ? 1 : pickCoprime(rng, n, 2, n - 1);
  let cells: Pt[];
  let shapeName: string;
  if (level === 3) {
    do cells = lShape(rng); while (cells.length % n !== 0);
    shapeName = "der Figur";
  } else {
    const [w, h] = rectFor(rng, n, level === 1 ? 6 : 10, level === 1 ? 30 : 48);
    cells = rectCellList(0, 0, w, h);
    shapeName = "des Rechtecks";
  }
  const total = cells.length;
  const part = total / n;
  const answer = part * m;
  const shadeInstruction = `Färbe ${fs(m, n)} ${shapeName}.`;
  const shadeHint = m === 1 ? `Wie viele Kästchen hat die Figur? Teile durch ${n}.` : `Wie viele Kästchen sind ${fs(1, n)} der Figur? Und wie viele dann ${fs(m, n)}?`;
  const shadeStep = step(
    shadeInstruction,
    [gridFigure(cells, answer)],
    shadeHint,
    m === 1 ? `${total} Kästchen : ${n} = ${part} Kästchen` : `${total} Kästchen : ${n} = ${part} Kästchen; ${part} Kästchen · ${m} = ${answer} Kästchen`,
    m === 1 ? undefined : workedLines(shadeInstruction, shadeHint, `${total} Kästchen : ${n} = ${part} Kästchen, · ${m} = ${answer} Kästchen`),
    m === 1 ? undefined : level === 2 ? `Die Figur hat ${total} Kästchen. Teile sie in ${n} gleich große Teile.` : `Bei ${total} Kästchen sind ${total} : ${n} = ${part} Kästchen ${fs(1, n)} der Figur. Wie viele Kästchen sind dann ${m} solche Teile?`,
  );
  if (level > 1) return { steps: [shadeStep] };
  return {
    steps: [
      step(
        "Wie viele Kästchen hat das Rechteck? Wie viele sind davon ein Teil?",
        [gridFigure(cells), text("Das Rechteck hat ", num(total), " Kästchen. ", F(1, n), " davon sind ", num(part, { mistakes: [mistake(n, `${n} ist der Nenner. Teile die Anzahl der Kästchen durch ${n}.`, "teile-statt-anzahl"), mistake(total - part, "Das ist der Rest – gesucht ist ein Teil.", "rest-statt-teil")] }), " Kästchen.")],
        "Zähle Zeilen und Spalten und multipliziere.",
        `${total} : ${n} = ${part}`,
      ),
      shadeStep,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.1 bruch-darstellung-pruefen

const CLAIM_OK = "Stimmt.";
const CLAIM_UNEQUAL = "Stimmt nicht: Die Teile sind nicht gleich groß.";

/** Karten zu den Urteilen (falsch gewählt): beschreiben, was das Kind angenommen hat – nennen aber nicht das richtige Urteil. */
function claimCard(label: string): OptCard {
  if (label === CLAIM_OK) return oc(
    "Prüfe noch einmal, ob das Bild wirklich zur Aussage passt.", "Zu schnell bestätigt", "Du hast die Aussage bestätigt, obwohl im Bild etwas nicht dazu passt.",
    "Ein Bruch beschreibt den Anteil nur, wenn alle Teile gleich groß sind und Zähler und Nenner zur Zählung im Bild passen.",
    "Prüfe zwei Dinge: Sind alle Teile gleich groß? Passen Zähler und Nenner zur Zählung im Bild?", "Im Bild passt etwas nicht zur Aussage.");
  if (label === CLAIM_UNEQUAL) return oc(
    "Prüfe noch einmal, ob die Teile im Bild wirklich unterschiedlich groß sind.", "Ungleich vermutet", "Du hast die Teile für unterschiedlich groß gehalten.",
    "Teile sind gleich groß, wenn man sie deckungsgleich aufeinanderlegen kann.", "Vergleiche die Größe aller Teile im Bild.", "Die Teile im Bild sind gleich groß.");
  if (label.includes("Zähler")) return oc(
    "Prüfe noch einmal, ob der Zähler wirklich nicht stimmt.", "Zähler bezweifelt", "Du hast den Zähler für falsch gehalten, er passt aber zu den gezählten Teilen.",
    "Der Zähler zählt die gefärbten Teile.", "Zähle die gefärbten Teile im Bild und vergleiche mit dem Zähler der Aussage.", "Der Zähler passt zum Bild.");
  if (label.includes("Nenner")) return oc(
    "Prüfe noch einmal, ob der Nenner wirklich nicht stimmt.", "Nenner bezweifelt", "Du hast den Nenner für falsch gehalten, er passt aber zu den gezählten Teilen.",
    "Der Nenner zählt alle gleich großen Teile.", "Zähle alle Teile im Bild und vergleiche mit dem Nenner der Aussage.", "Der Nenner passt zum Bild.");
  return oc(
    "Zähle die Teile im Bild noch einmal.", "Anzahl bezweifelt", "Du hast angenommen, dass die Zahl der Teile nicht zur Aussage passt.",
    "Der Nenner ist die Anzahl aller gleich großen Teile.", "Zähle alle Teile im Bild und vergleiche mit dem Nenner der Aussage.", "Die Anzahl der Teile passt zur Aussage.");
}

/** wie unequalParts, aber nur Zerlegungen, die `ok` erfüllen (z. B. gefärbte Fläche trifft den Anteil nicht exakt) */
function unequalPartsWhere(rng: Rng, total: number, parts: number, ok: (values: number[]) => boolean): number[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const values = unequalParts(rng, total, parts);
    if (ok(values)) return values;
  }
  return unequalParts(rng, total, parts);
}

function darstellungPruefen(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const n = randInt(rng, 3, 5);
    // drei Fehlertypen: stimmt (30 %), Teile nicht gleich groß (35 %), Anzahl der Teile passt nicht (35 %)
    const roll = rng();
    const variant = roll < 0.3 ? "ok" : roll < 0.65 ? "ungleich" : "anzahl";
    const circle = rng() < 0.4;
    const parts = variant === "anzahl" ? pick(rng, [n - 1, n + 1].filter((v) => v >= 2)) : n;
    const shaded = [randInt(rng, 0, parts - 1)];
    const widths = variant === "ungleich" ? unequalPartsWhere(rng, circle ? 12 : 10, n, (values) => values[shaded[0]] * n !== (circle ? 12 : 10)) : undefined;
    const items = circle
      ? circleParts(3, 3, 2.5, parts, shaded, widths)
      : rectStrips(0.5, 0.5, 10, 3, parts, shaded, "v", widths);
    const countLabel = `Stimmt nicht: Es sind nicht ${n} Teile.`;
    const correct = variant === "ok" ? CLAIM_OK : variant === "ungleich" ? CLAIM_UNEQUAL : countLabel;
    return {
      intro: [text(`${name} sagt: „Im Bild ist ${fs(1, n)} gefärbt.“`)],
      steps: [step(
        `Hat ${name} recht?`,
        [fig(circle ? 6 : 11, circle ? 6 : 4, items), choice(rng, correct, [CLAIM_OK, CLAIM_UNEQUAL, countLabel], claimCard)],
        "Ein Bruch beschreibt nur dann den Anteil, wenn alle Teile gleich groß sind. Zähle auch, in wie viele Teile das Ganze geteilt ist.",
        variant === "ok" ? `Es sind ${n} gleich große Teile, einer ist gefärbt: ${fs(1, n)}.`
          : variant === "ungleich" ? `Es sind zwar ${n} Teile, aber sie sind nicht gleich groß. Deshalb ist der Anteil nicht ${fs(1, n)}.`
            : `Es sind ${parts} gleich große Teile, nicht ${n}. Gefärbt ist ${fs(1, parts)}, nicht ${fs(1, n)}.`,
        undefined,
        `Zähle zuerst die Teile im Bild: Es sind ${parts}. Prüfe dann, ob alle gleich groß sind.`,
      )],
    };
  }
  if (level === 2) {
    const n = pick(rng, [5, 7, 8, 9, 10]);
    const m = pickCoprime(rng, n, 2, n - 2);
    const white = n - m;
    const kind = pick(rng, kindsFor(n));
    const figure = partsFigure(rng, n, someParts(rng, n, m), kind);
    const E = (claim: [number, number], answer: string, why: string) => ({ claim, answer, why });
    const errors = [
      E([m, n], CLAIM_OK, `${m} von ${n} gleich großen Teilen sind gefärbt.`),
      E([white, n], "Stimmt nicht: Der Zähler ist falsch.", `${name} hat die weißen Teile gezählt. Gefärbt sind ${m} Teile.`),
      ...(m < white ? [E([m, white], "Stimmt nicht: Der Nenner ist falsch.", `Der Nenner ist die Anzahl aller Teile (${n}), nicht nur der weißen (${white}).`)] : []),
      E([m, n + pick(rng, [-1, 1])], "Stimmt nicht: Der Nenner ist falsch.", `${name} hat sich verzählt: Es sind ${n} Teile.`),
      E([m + pick(rng, [-1, 1]), n], "Stimmt nicht: Der Zähler ist falsch.", `${name} hat sich verzählt: Gefärbt sind ${m} Teile.`),
    ].filter((e) => e.claim[0] > 0 && e.claim[1] > 1 && (e.answer === CLAIM_OK || e.claim[0] !== m || e.claim[1] !== n) && e.claim[0] !== e.claim[1]);
    const error = rng() < 0.25 ? errors[0] : pick(rng, errors.slice(1));
    const options = [CLAIM_OK, "Stimmt nicht: Der Zähler ist falsch.", "Stimmt nicht: Der Nenner ist falsch.", CLAIM_UNEQUAL];
    const steps = [step(
      `Hat ${name} recht?`,
      [figure, choice(rng, error.answer, options, claimCard)],
      "Zähle alle Teile (Nenner) und die gefärbten Teile (Zähler).",
      error.why,
      undefined,
      `Die Aussage hat den Nenner ${error.claim[1]}. Zähle die Teile im Bild und vergleiche.`,
    )];
    // Korrekturschritt immer vorhanden, aber nur nach „Stimmt nicht …“ gezeigt – sonst verrät die Schrittzahl das Urteil
    steps.push({ ...step(
      "Welcher Anteil ist wirklich gefärbt?",
      [figure, text("gefärbt: ", fracGap(m, n, { num: [mistake(white, "Das sind die weißen Teile.", "weisse-gezaehlt")], den: [mistake(white, "Im Nenner steht die Anzahl aller Teile.", "nenner-teilmenge")] }))],
      "Nenner: alle Teile. Zähler: gefärbte Teile.",
      `${m} von ${n} Teilen: ${fs(m, n)}`,
    ), showIf: showIfWrong(steps[0]!, CLAIM_OK) });
    return { intro: [text(`${name} sagt: „Im Bild ${error.claim[0] === 1 ? "ist" : "sind"} ${fs(error.claim[0], error.claim[1])} gefärbt.“`)], steps };
  }
  // Stufe 3: gleiche Anteile in verschieden aussehenden Figuren
  const [p, q] = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [2, 5], [1, 6]]);
  type Pic = { kind: Kind | "unequal"; n: number; m: number; ok: boolean };
  const pics: Pic[] = [];
  const sig = (pic: Pic) => `${pic.kind}-${pic.n}-${pic.m}`;
  const correctCount = randInt(rng, 2, 3);
  for (let guard = 0; pics.length < correctCount && guard < 50; guard++) {
    const k = pick(rng, [1, 2, 2, 3, 4].filter((f) => q * f <= 12 || GRID_SHAPES[q * f]));
    const n = q * k;
    const kind = pick(rng, kindsFor(n));
    const pic = { kind, n, m: p * k, ok: true };
    if (!pics.some((other) => sig(other) === sig(pic))) pics.push(pic);
  }
  for (let guard = 0; pics.length < 4 && guard < 80; guard++) {
    if (rng() < 0.3 && q > 2 && !pics.some((pic) => pic.kind === "unequal")) {
      pics.push({ kind: "unequal", n: q, m: p, ok: false });
      continue;
    }
    const n = randInt(rng, 3, 12);
    const m = randInt(rng, 1, n - 1);
    if (cmpFrac(m, n, p, q) === 0 || Math.abs(m / n - p / q) > 0.2) continue;
    const pic = { kind: pick(rng, kindsFor(n)), n, m, ok: false };
    if (!pics.some((other) => sig(other) === sig(pic))) pics.push(pic);
  }
  if (pics.length < 4) return darstellungPruefen(3, rng);
  const order = shuffle(rng, pics);
  const items: FigureItem[] = [];
  const labels = ["A", "B", "C", "D"];
  order.forEach((pic, i) => {
    const bx = (i % 2) * 10;
    const by = Math.floor(i / 2) * 7.5;
    items.push({ k: "text", at: [bx + 0.3, by + 0.8], text: labels[i] });
    if (pic.kind === "unequal") {
      items.push(...rectStrips(bx + 1.5, by + 1.5, 8, 3, pic.n, firstParts(pic.m), "v", unequalPartsWhere(rng, 8, pic.n, (values) => values.slice(0, pic.m).reduce((sum, value) => sum + value, 0) * pic.n !== 8 * pic.m)));
    } else {
      items.push(...wholeItems(rng, pic.kind, pic.n, someParts(rng, pic.n, pic.m), bx + 1.5, by + 1.5).items);
    }
  });
  const describe = (pic: Pic) => (pic.kind === "unequal" ? "Teile nicht gleich groß" : fs(pic.m, pic.n) + (pic.ok && pic.n !== q ? ` = ${fs(p, q)}` : ""));
  const unequalAt = order.findIndex((pic) => pic.kind === "unequal");
  const startLabel = unequalAt >= 0 ? labels[unequalAt] : "D";
  return {
    steps: [step(
      `In welchen Bildern ist genau ${fs(p, q)} gefärbt? Wähle alle aus.`,
      [fig(20, 15, items), multiChoice(rng, labels.filter((_, i) => order[i].ok), labels.filter((_, i) => !order[i].ok), (label) => {
        const at = labels.indexOf(label);
        const pic = order[at];
        return pic.kind === "unequal"
          ? { ...oc(`Prüfe noch einmal, ob in Bild ${label} alle Teile gleich groß sind.`, "Ungleiche Teile", `In Bild ${label} sind die Teile nicht gleich groß. Dann sagt die Zahl der gefärbten Teile nichts über den Anteil.`,
            "Ein Bruch beschreibt den Anteil nur, wenn alle Teile gleich groß sind.", "Vergleiche die Größe aller Teile im Bild.", `Bild ${label}: Die Teile sind nicht gleich groß.`), row: at }
          : { ...oc(`Prüfe noch einmal, welchen Anteil Bild ${label} zeigt.`, "Anteil verwechselt", `In Bild ${label} sind ${pic.m} von ${pic.n} gleich großen Teilen gefärbt. Das ist ein anderer Anteil.`,
            "Zwei Brüche zeigen denselben Anteil, wenn man den einen durch Erweitern oder Kürzen in den anderen umformen kann.", "Kürze oder erweitere den Bruch aus dem Bild und vergleiche ihn mit dem gesuchten Anteil.", `Bild ${label}: ${fs(pic.m, pic.n)} ist ein anderer Anteil.`), row: at };
      })],
      `Prüfe in A bis D: Sind die Teile gleich groß, und ist die gefärbte Fläche so groß wie ${fs(p, q)}?`,
      order.map((pic, i) => `${labels[i]}: ${describe(pic)}`).join("; "),
      undefined,
      `Prüfe zuerst Bild ${startLabel}: Sind dort alle Teile gleich groß?`,
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.1 bruch-ergaenzen-ganzes

interface Food { what: string; cut: string; the: string; pieces: number[]; ctx: string }

const FOODS: Food[] = [
  { what: "Eine Pizza", cut: "wird in", the: "der Pizza", pieces: [6, 8, 10, 12], ctx: "pizza" },
  { what: "Ein Blech Kuchen", cut: "wird in", the: "des Kuchens", pieces: [12, 15, 16, 20, 24], ctx: "blechkuchen" },
  { what: "Eine Tafel Schokolade", cut: "hat", the: "der Schokolade", pieces: [12, 15, 18, 24], ctx: "schokolade" },
  { what: "Eine Geburtstagstorte", cut: "wird in", the: "der Torte", pieces: [8, 10, 12, 16], ctx: "torte" },
  { what: "Eine Wassermelone", cut: "wird in", the: "der Melone", pieces: [8, 10, 12], ctx: "melone" },
  { what: "Eine Auflaufform Lasagne", cut: "wird in", the: "der Lasagne", pieces: [6, 8, 9, 12], ctx: "lasagne" },
  { what: "Ein Blech Brownies", cut: "wird in", the: "der Brownies", pieces: [15, 16, 20, 24], ctx: "brownies" },
  { what: "Ein Apfelkuchen", cut: "wird in", the: "des Apfelkuchens", pieces: [8, 10, 12, 14], ctx: "apfelkuchen" },
];

const cutText = (food: Food, n: number) => `${food.what} ${food.cut} ${n} gleich große Stücke${food.cut === "wird in" ? " geschnitten" : ""}.`;

function ergaenzenGanzes(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const dens = sample(rng, [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 100], 3);
    const wholeStep = step(
      "Wie viele Teile ergeben zusammen ein Ganzes?",
      dens.map((d, i) => text(num(d, { mistakes: [mistake(d - 1, `Prüfe noch einmal, was „${DEN_WORD[d]}“ über die Einteilung eines Ganzen aussagt.`, "ganzes-teile-zaehlen", { row: i })] }), ` ${DEN_WORD[d]} ergeben ein Ganzes.`)),
      "Der Nenner sagt, in wie viele gleich große Teile das Ganze geteilt ist. Prüfe jede Bezeichnung einzeln und zähle jeweils alle Teile des Ganzen.",
      dens.map((d) => `${d} ${DEN_WORD[d]} = ${fs(d, d)} = 1`).join("; "),
      dens.map((d) => wk("Teile im Ganzen zählen", `Alle ${DEN_WORD[d]} zusammen beschreiben das vollständige Ganze.`, `${d} ${DEN_WORD[d]} = ${fs(d, d)} = 1`)),
    );
    return {
      steps: [wholeStep],
    };
  }
  if (level === 2) {
    const n = randInt(rng, 3, 12);
    const m = pickCoprime(rng, n, 1, n - 1);
    const withFigure = rng() < 0.5;
    const miss = n - m;
    const content: Content[] = [];
    if (withFigure) content.push(partsFigure(rng, n, firstParts(m), pick(rng, kindsFor(n))));
    content.push(text(F(m, n), " + ", fracGap(miss, n, { num: [mistake(m, "Das ist der Anteil, der schon da ist.", "schon-da", { row: 1 }), mistake(n, `${n}/${n} wäre schon ein ganzes Ganzes.`, "ganzes-zu-viel", { row: 1 })], den: [mistake(miss, "Der Nenner bleibt gleich: Es sind immer noch " + DEN_WORD[n] + ".", "nenner-bleibt", { row: 1 })], swapRow: 1 }), " = 1"));
    return {
      steps: [step(
        "Welcher Anteil fehlt bis zum Ganzen?",
        content,
        `Ein Ganzes sind ${fs(n, n)}. Wie viele ${DEN_WORD[n]} fehlen noch?`,
        `1 = ${fs(n, n)}; ${n} − ${m} = ${miss}; ${fs(m, n)} + ${fs(miss, n)} = 1`,
        [
          wk("Ganzes als Bruch", `Ein Ganzes sind ${n} ${DEN_WORD[n]}.`, `1 = ${fs(n, n)}`),
          wk("Fehlende Teile bestimmen", `Von ${n} ${DEN_WORD[n]} sind ${m} schon da.`, `${n} − ${m} = ${miss}`),
          wk("Probe", "Beide Teile zusammen ergeben ein Ganzes.", `${fs(m, n)} + ${fs(miss, n)} = 1`),
        ],
        `Rechne ${n} − ${m}. Das Ergebnis sagt, wie viele ${DEN_WORD[n]} noch fehlen.`,
      )],
    };
  }
  // Stufe 3: Sachsituation
  const food = pick(rng, FOODS);
  const n = pick(rng, food.pieces);
  for (let attempt = 0; attempt < 100; attempt++) {
    const names = sample(rng, NAMES, randInt(rng, 2, 3));
    const eaten = names.map(() => randInt(rng, 1, Math.max(1, Math.floor(n / 4))));
    const sum = eaten.reduce((a, b) => a + b, 0);
    const rest = n - sum;
    if (rest < 1 || !coprime(rest, n) || !coprime(sum, n)) continue;
    const list = names.map((nm, i) => `${nm} isst ${eaten[i]} ${eaten[i] === 1 ? "Stück" : "Stücke"}`);
    // Bild (F031): das Ganze in seine n Stücke geteilt (steht im Text), ungefärbt – das Gegessene erst im Lösungsweg
    const pic = sharePic(food.ctx)!;
    const eatenPic: Content = { t: "share", shape: pic.shape, wholes: [shareWhole(pic, n, names.map((nm, i) => ({ n: eaten[i], color: SHARE_COLORS[i], label: nm })))] };
    return {
      context: "reste: " + food.ctx,
      intro: [text(`${cutText(food, n)} ${list.slice(0, -1).join(", ")} und ${list[list.length - 1]}.`), sharePicture(pic, [shareWhole(pic, n)])],
      steps: [step(
        `Welcher Anteil ${food.the} ist noch übrig?`,
        [text("übrig: ", fracGap(rest, n, { num: [mistake(sum, "Das ist der Anteil, der gegessen wurde.", "nur-ein-teil-rest", { row: 1 })], den: [mistake(rest, "Der Nenner ist die Anzahl aller Stücke.", "nenner-teilmenge", { row: 2 })], swapRow: 2 }))],
        "Wie viele Stücke wurden zusammen gegessen? Wie viele sind dann noch da?",
        `Gegessen: ${eaten.join(" + ")} = ${sum} Stücke; übrig: ${n} − ${sum} = ${rest} Stücke; ${fs(rest, n)}`,
        [
          wkShow(wk("Gegessene Stücke zählen", "Zähle die Stücke aller Kinder zusammen.", `${eaten.join(" + ")} = ${sum}`), eatenPic),
          wk("Übrige Stücke bestimmen", `Von allen ${n} Stücken bleiben die nicht gegessenen übrig.`, `${n} − ${sum} = ${rest}`),
          wk("Bruch schreiben", "Der Nenner zählt alle Stücke, der Zähler die übrigen.", fs(rest, n)),
        ],
        `Zähle die gegessenen Stücke: ${eaten.join(" + ")} = ${sum}. Danach bleiben von ${n} Stücken die nicht gegessenen übrig.`,
      )],
    };
  }
  return ergaenzenGanzes(2, rng);
}

// ---------------------------------------------------------------------------
// 7.1 bruch-stammbrueche-vergleichen

const WHOLES: { plural: string; kind: Kind; ctx: string; art?: string }[] = [
  { plural: "Pizzen", kind: "circle", ctx: "pizza", art: "die" },
  { plural: "Torten", kind: "circle", ctx: "torte", art: "die" },
  { plural: "Tafeln Schokolade", kind: "strips", ctx: "schokolade", art: "die" },
  { plural: "Müsliriegel", kind: "strips", ctx: "riegel", art: "der" },
  { plural: "Pfannkuchen", kind: "circle", ctx: "pfannkuchen", art: "der" },
  { plural: "Beete im Schulgarten", kind: "strips", ctx: "beet" },
  { plural: "Käsekuchen", kind: "circle", ctx: "kaesekuchen", art: "der" },
];

function twoWholes(kind: Kind, a: [number, number], b: [number, number]): Content {
  if (kind === "circle") return fig(13, 6, [...circleParts(3, 3, 2.5, a[1], firstParts(a[0])), ...circleParts(10, 3, 2.5, b[1], firstParts(b[0]))]);
  return fig(11, 8, [...rectStrips(0.5, 0.5, 10, 3, a[1], firstParts(a[0])), ...rectStrips(0.5, 4.5, 10, 3, b[1], firstParts(b[0]))]);
}

function stammbruecheVergleichen(level: Level, rng: Rng): Draft {
  const whole = pick(rng, WHOLES);
  if (level < 3) {
    let a: [number, number];
    let b: [number, number];
    if (level === 1) {
      const [x, y] = sample(rng, range(2, 12), 2);
      a = [1, x];
      b = [1, y];
    } else {
      const kind = randInt(rng, 0, 2);
      const [x, y] = sample(rng, range(3, 10), 2);
      if (kind === 0) { a = [x - 1, x]; b = [y - 1, y]; }
      else if (kind === 1) { const z = randInt(rng, 2, Math.min(x, y) - 1); a = [z, x]; b = [z, y]; }
      else { a = [x - 2 < 1 ? 1 : x - 2, x]; b = [y - 2 < 1 ? 1 : y - 2, y]; }
    }
    const c = cmpFrac(a[0], a[1], b[0], b[1]);
    const result = `${fs(...a)} ${relOf(c)} ${fs(...b)}`;
    const missing = a[1] - a[0];
    const why = a[0] === b[0]
      ? `Gleich viele Stücke. Je mehr Stücke das Ganze hat, desto kleiner ist jedes Stück: ${result}`
      : missing === b[1] - b[0]
        ? `Bei beiden ${missing === 1 ? "fehlt ein Stück" : "fehlen " + missing + " Stücke"} bis zum Ganzen. Beim größeren Nenner sind die fehlenden Stücke kleiner: ${result}`
        : `Im Bild sieht man: ${result}`;
    return {
      context: "ganzes: " + whole.ctx,
      intro: [text(`Die Bilder zeigen zwei gleich große ${whole.plural}.`)],
      steps: [step(
        "Welcher Anteil ist größer? Setze <, > oder = ein.",
        [twoWholes(whole.kind, a, b), text(F(...a), " ", relSel(c), " ", F(...b))],
        a[0] === b[0] ? `In beiden Bildern ${a[0] === 1 ? "ist 1 Stück" : "sind " + a[0] + " Stücke"} gefärbt. In welchem Bild sind die Stücke größer?` : "Vergleiche die gefärbten Flächen im Bild. Wie viel fehlt jeweils bis zum Ganzen?",
        why,
        [
          wk("Bilder vergleichen",
            a[0] === b[0] ? "Es sind gleich viele Stücke. Je mehr Stücke das Ganze hat, desto kleiner ist jedes Stück."
              : missing === b[1] - b[0] ? (missing === 1 ? "Bei beiden fehlt ein Stück bis zum Ganzen. Beim größeren Nenner ist das fehlende Stück kleiner." : `Bei beiden fehlen ${missing} Stücke bis zum Ganzen. Beim größeren Nenner sind die fehlenden Stücke kleiner.`)
                : "Im Bild sieht man, welche gefärbte Fläche größer ist."),
          wk("Zeichen setzen", "Der größere Anteil steht auf der Seite, zu der sich das Zeichen öffnet.", result),
        ],
      )],
    };
  }
  if (rng() < 0.5) {
    // drei Anteile ordnen
    const z = rng() < 0.5 ? 1 : randInt(rng, 2, 4);
    const dens = sample(rng, range(z + 1, 12), 3);
    const fr = dens.map((d) => [z, d] as [number, number]);
    const ascending = rng() < 0.5;
    const zz = z;
    return {
      context: "ordnen",
      steps: [step(
        `Ordne die Anteile vom gleichen Ganzen der Größe nach.`,
        [sortContent(rng, fr.map(([n, d]) => ({ text: fs(n, d), key: n / d })), ascending)],
        `Alle Brüche haben den Zähler ${zz}. Was bedeutet ein größerer Nenner für die Größe der Stücke?`,
        `Gleicher Zähler: Je größer der Nenner, desto kleiner die Stücke → ${[...fr].sort((x, y) => (ascending ? x[0] / x[1] - y[0] / y[1] : y[0] / y[1] - x[0] / x[1])).map(([n, d]) => fs(n, d)).join(ascending ? " < " : " > ")}`,
      )],
    };
  }
  // Anteil gegen Stückzahl
  const [nm1, nm2] = sample(rng, NAMES, 2);
  const food = pick(rng, WHOLES.filter((w) => w.art));
  for (let attempt = 0; attempt < 100; attempt++) {
    const small = randInt(rng, 2, 6);
    const k = randInt(rng, 2, 3);
    const big = small * k;
    if (big > 12) continue;
    const s2 = randInt(rng, 1, small - 1);
    const s1 = randInt(rng, s2 + 1, big - 1);
    const c = cmpFrac(s1, big, s2, small);
    const answer = c > 0 ? nm1 : c < 0 ? nm2 : "Beide gleich viel";
    return {
      context: "stueckzahl: " + food.ctx,
      intro: [text(`Zwei gleich große ${food.plural}: ${food.art === "die" ? "Die" : "Der"} von ${nm1} ist in ${big} gleich große Stücke geteilt, ${food.art} von ${nm2} in ${small} Stücke. ${nm1} isst ${s1} Stücke, ${nm2} isst ${s2} ${s2 === 1 ? "Stück" : "Stücke"}.`)],
      steps: [step(
        "Wer hat mehr gegessen?",
        [twoWholes(food.kind, [s1, big], [s2, small]), choice(rng, answer, [nm1, nm2, "Beide gleich viel"], (label) => label === "Beide gleich viel"
          ? oc("Prüfe noch einmal, ob beide Anteile gleich groß sind.", "Gleich vermutet", "Du hast beide Anteile für gleich groß gehalten.",
            "Verglichen wird der Anteil am ganzen Kuchen, nicht die Zahl der Stücke.", "Schreibe beide Anteile als Bruch, erweitere den einen auf den Nenner des anderen und vergleiche die Zähler.", "Die beiden Anteile sind verschieden groß.")
          : oc("Vergleiche die Anteile, nicht die Zahl der Stücke.", "Stücke statt Anteil", "Du hast wahrscheinlich die Zahl der gegessenen Stücke verglichen. Die Stücke sind aber unterschiedlich groß.",
            "Verglichen wird der Anteil am ganzen Kuchen, nicht die Zahl der Stücke.", "Schreibe beide Anteile als Bruch und vergleiche sie mit Hilfe der Bilder.", "Verglichen wird der Anteil, nicht die Zahl der Stücke."))],
        `Nicht die Anzahl der Stücke zählt, sondern der Anteil. Ein Stück von ${nm2} ist so groß wie ${k} Stücke von ${nm1}.`,
        `${nm1}: ${fs(s1, big)}; ${nm2}: ${fs(s2, small)} = ${fs(s2 * k, big)}; ${c === 0 ? "gleich viel" : answer + " hat mehr gegessen"}.`,
        [
          wk(`${nm1} hat gegessen`, `${nm1} isst ${s1} von ${big} Stücken.`, fs(s1, big)),
          wk(`${nm2} hat gegessen`, `${nm2} isst ${s2} von ${small} Stücken. Erweitere mit ${k}, damit der Nenner ${big} wird.`, `${fs(s2, small)} = ${fs(s2 * k, big)}`),
          wk("Anteile vergleichen", c === 0 ? `Beide haben ${fs(s1, big)} gegessen: gleich viel.` : `${answer} hat den größeren Anteil gegessen.`, ...(c === 0 ? [] : [`${fs(s1, big)} ${relOf(c)} ${fs(s2 * k, big)}`])),
        ],
        `Schreibe die Anteile als Brüche: ${fs(s1, big)} und ${fs(s2, small)}. Erweitere den zweiten Bruch mit ${k}, damit beide denselben Nenner haben.`,
      )],
    };
  }
  return stammbruecheVergleichen(2, rng);
}

// ---------------------------------------------------------------------------
// 7.1 bruch-ganzes-rekonstruieren

function ganzesRekonstruieren(level: Level, rng: Rng): Draft {
  const [p, q] = level === 1 ? [1, 2] : level === 2 ? pick(rng, [[1, 3], [1, 4]]) : pick(rng, [[3, 4], [2, 3], [3, 5]]);
  let w: number;
  let h: number;
  do {
    w = randInt(rng, 1, level === 1 ? 5 : 4);
    h = randInt(rng, 1, 4);
  } while ((w * h) % p !== 0 || w * h < 2 || (w * h * q) / p > 40);
  const part = w * h;
  const whole = (part * q) / p;
  const unit = part / p;
  const cols = 12;
  const rows = 7;
  const filled = rectCellList(randInt(rng, 1, 3), randInt(rng, 1, 2), w, h);
  const filledKeys = new Set(filled.map(([x, y]) => x + "," + y));
  const cells = rectCellList(0, 0, cols, rows).filter(([x, y]) => !filledKeys.has(x + "," + y));
  const grid = (shade: boolean): Content => ({
    t: "grid",
    cols,
    rows,
    filled,
    ...(shade ? { shade: { gap: "shade" as const, answer: whole - part, cells } } : {}),
  });
  const shadeStep = step(
    `Die gefärbte Fläche ist ${fs(p, q)} eines Ganzen. Färbe Kästchen dazu, bis das Ganze fertig ist.`,
    [grid(true)],
    p === 1 ? `Das Ganze ist ${q}-mal so groß wie die gefärbte Fläche.` : `Zähle die Kästchen der gefärbten Fläche. Wie viele hat einer der ${q} gleichen Teile?`,
    p === 1
      ? `Die Fläche hat ${part} Kästchen. Das Ganze hat ${q} · ${part} = ${whole} Kästchen. Du färbst also ${whole - part} Kästchen dazu.`
      : `${fs(1, q)} sind ${part} : ${p} = ${unit} Kästchen. Das Ganze hat ${q} · ${unit} = ${whole} Kästchen. Du färbst ${whole - part} Kästchen dazu.`,
    undefined,
    p === 1 ? `Das Ganze besteht aus ${q} solchen Teilen. Wie viele Kästchen fehlen bis dahin?` : undefined,
  );
  if (level === 2) return { steps: [shadeStep] };
  const first = level === 1
    ? text("Die Fläche hat ", num(part), " Kästchen. Das Ganze hat ", num(whole, { mistakes: [mistake(part, "Das ist die gefärbte Fläche. Sie ist nur die Hälfte des Ganzen.", "flaeche-statt-ganzes", { row: 1 })] }), " Kästchen.")
    : text(F(1, q), " des Ganzen sind ", num(unit, { mistakes: [mistake(part, `Das sind ${fs(p, q)}, nicht ${fs(1, q)}.`, "stammbruch-verwechselt", { row: 0 })] }), " Kästchen. Das Ganze hat ", num(whole, { mistakes: [mistake(part + unit, "Das Ganze hat " + q + " Teile, nicht " + (p + 1) + ".", "ganzes-teile-falsch", { row: 1 })] }), " Kästchen.");
  return {
    steps: [
      step(`Die gefärbte Fläche ist ${fs(p, q)} eines Ganzen. Wie groß ist das Ganze?`, [grid(false), first], level === 1 ? "Die Fläche ist die Hälfte. Das Ganze ist doppelt so groß." : `Die Fläche besteht aus ${p} gleichen Teilen. Das Ganze hat ${q} solche Teile.`, level === 1 ? `${part} · 2 = ${whole}` : `${part} : ${p} = ${unit}; ${unit} · ${q} = ${whole}`,
        level === 1
          ? [wk("Fläche zählen", `Die gefärbte Fläche hat ${part} Kästchen.`), wk("Ganzes bestimmen", "Die gefärbte Fläche ist die Hälfte des Ganzen. Das Ganze ist doppelt so groß.", `${part} · 2 = ${whole}`)]
          : [wk("Einen Teil bestimmen", `Die gefärbte Fläche besteht aus ${p} gleich großen Teilen. Ein Teil ist ${fs(1, q)} des Ganzen.`, `${part} : ${p} = ${unit}`), wk("Ganzes bestimmen", `Das Ganze besteht aus ${q} solchen Teilen.`, `${unit} · ${q} = ${whole}`)],
        level === 1 ? undefined : `Teile die gefärbten Kästchen durch ${p}. So viele Kästchen hat ein Teil.`),
      shadeStep,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.1 bruch-anteil-sachsituation

const SHARE_ITEMS: { thing: string; ctx: string; the: string }[] = [
  { thing: "Eine Pizza", ctx: "pizza", the: "der Pizza" },
  { thing: "Ein Kuchen", ctx: "kuchen", the: "des Kuchens" },
  { thing: "Eine Tafel Schokolade", ctx: "schokolade", the: "der Schokolade" },
  { thing: "Ein langer Müsliriegel", ctx: "riegel", the: "des Riegels" },
  { thing: "Ein Beet im Schulgarten", ctx: "beet", the: "des Beets" },
  { thing: "Eine Wassermelone", ctx: "melone", the: "der Melone" },
  { thing: "Ein Stück Stoff für Kostüme", ctx: "stoff", the: "des Stoffs" },
  { thing: "Ein Brett zum Basteln", ctx: "brett", the: "des Bretts" },
];

function anteilSachsituation(level: Level, rng: Rng): Draft {
  const item = pick(rng, SHARE_ITEMS);
  if (level === 1) {
    const n = randInt(rng, 2, 12);
    const who = pick(rng, ["Kinder", "Freundinnen", "Freunde", "Personen"]);
    // Bild (F029): das ungeteilte Ganze mit den Personen; geteilt erst im Lösungsweg
    const pic = sharePic(item.ctx)!;
    const people = n <= 8 ? range(1, n).map(String) : undefined;
    return {
      context: "teilen: " + item.ctx,
      intro: [text(`${item.thing} wird gerecht auf ${n} ${who} aufgeteilt.`), sharePicture(pic, [shareWhole(pic)], people)],
      steps: [step(
        `Welchen Anteil ${item.the} bekommt jede Person?`,
        [text("jede Person: ", fracGap(1, n, { num: [mistake(n, "Jede Person bekommt nur ein Teil.", "zaehler-personen")] }))],
        `In wie viele gleich große Teile wird geteilt?`,
        `Das Ganze wird in ${n} gleich große Teile geteilt. Jede Person bekommt ${fs(1, n)}.`,
        [
          wkShow(wk("Ganzes teilen", `Bei ${n} Personen wird das Ganze in ${n} gleich große Teile geteilt.`), { t: "share", shape: pic.shape, wholes: [shareWhole(pic, n, [{ n: 1, color: "blue", text: fs(1, n) }])] }),
          wk("Anteil einer Person", "Jede Person bekommt einen dieser Teile.", `1 von ${n} Teilen = ${fs(1, n)}`),
        ],
        `Es sind ${n} ${who}. In wie viele gleich große Teile muss das Ganze geteilt werden?`,
      )],
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const n = randInt(rng, 5, 12);
      const k = pickCoprime(rng, n, 2, n - 1);
      const pic = sharePic(item.ctx)!;
      return {
        context: "gruppe: " + item.ctx,
        intro: [text(`${item.thing} wird gerecht auf ${n} Kinder aufgeteilt.`), sharePicture(pic, [shareWhole(pic)])],
        steps: [step(
          `Welchen Anteil ${item.the} bekommen ${k} Kinder zusammen?`,
          [text(`${k} Kinder zusammen: `, fracGap(k, n, { num: [mistake(1, `Das ist der Anteil von einem Kind. Es sind aber ${k} Kinder.`, "nur-ein-kind")], den: [mistake(n - k, "Im Nenner steht die Anzahl aller Teile.", "nenner-teilmenge")] }))],
          `Jedes Kind bekommt ${fs(1, n)}. Wie viele solche Teile sind es bei ${k} Kindern?`,
          `${k} · ${fs(1, n)} = ${fs(k, n)}`,
          [
            wk("Anteil eines Kindes", `Das Ganze wird in ${n} gleich große Teile geteilt, jedes Kind bekommt ${fs(1, n)}.`),
            wkShow(wk("Teile der Kinder zusammen", `${k} Kinder bekommen ${k} solche Teile.`, `${k} · ${fs(1, n)} = ${fs(k, n)}`), { t: "share", shape: pic.shape, wholes: [shareWhole(pic, n, [{ n: k, color: "blue", label: `${k} Kinder` }, { n: n - k, color: "cat6", label: `${n - k === 1 ? "1 anderes Kind" : `${n - k} andere Kinder`}` }])] }),
          ],
          `Jedes Kind bekommt ${fs(1, n)}. Nimm ${k} dieser gleich großen Teile.`,
        )],
      };
    }
    const n = pick(rng, [8, 9, 10, 12, 14, 15, 16]);
    for (let attempt = 0; attempt < 100; attempt++) {
      const [a, b] = [randInt(rng, 1, Math.floor(n / 3)), randInt(rng, 1, Math.floor(n / 3))];
      if (!coprime(a + b, n)) continue;
      const [x, y] = sample(rng, NAMES, 2);
      // Bild: die Stücke stehen im Text – geteilt, aber ungefärbt; wer welche Stücke nimmt, erst im Lösungsweg
      const pic = sharePic(item.ctx)!;
      return {
        context: "zusammen: " + item.ctx,
        intro: [text(`${item.thing} ist in ${n} gleich große Stücke geteilt. ${x} nimmt ${a} ${a === 1 ? "Stück" : "Stücke"}, ${y} nimmt ${b} ${b === 1 ? "Stück" : "Stücke"}.`), sharePicture(pic, [shareWhole(pic, n)])],
        steps: [step(
          `Welchen Anteil ${item.the} haben ${x} und ${y} zusammen?`,
          [text("zusammen: ", fracGap(a + b, n, { num: [mistake(a, `Das ist nur der Anteil von ${x}.`, "nur-eine-person"), mistake(b, `Das ist nur der Anteil von ${y}.`, "nur-eine-person")], den: [mistake(n - a - b, "Im Nenner steht die Anzahl aller Stücke.", "nenner-teilmenge")] }))],
          "Wie viele Stücke haben die beiden zusammen? Wie viele Stücke gibt es insgesamt?",
          `${a} + ${b} = ${a + b} von ${n} Stücken → ${fs(a + b, n)}`,
          [
            wkShow(wk("Stücke zusammenzählen", `${x} nimmt ${a}, ${y} nimmt ${b} ${b === 1 ? "Stück" : "Stücke"}.`, `${a} + ${b} = ${a + b}`), { t: "share", shape: pic.shape, wholes: [shareWhole(pic, n, [{ n: a, color: "blue", label: x }, { n: b, color: "yellow", label: y }])] }),
            wk("Anteil schreiben", `Der Zähler zählt die genommenen Stücke, der Nenner alle ${n} Stücke.`, fs(a + b, n)),
          ],
          `${x} nimmt ${a}, ${y} nimmt ${b}. Addiere zuerst die Stücke beider Kinder.`,
        )],
      };
    }
  }
  // Stufe 3: Verhältnisangaben
  const pattern = pick(rng, [
    { parts: [2, 1], text: (a: string, b: string) => `${a} bekommt doppelt so viel wie ${b}.` },
    { parts: [3, 1], text: (a: string, b: string) => `${a} bekommt dreimal so viel wie ${b}.` },
    { parts: [4, 1], text: (a: string, b: string) => `${a} bekommt viermal so viel wie ${b}.` },
    { parts: [3, 2], text: (a: string, b: string) => `Für je 3 Teile von ${a} bekommt ${b} 2 Teile.` },
    { parts: [2, 2, 1], text: (a: string, b: string, c?: string) => `${a} und ${b} bekommen gleich viel, jeweils doppelt so viel wie ${c}.` },
    { parts: [3, 1, 1], text: (a: string, b: string, c?: string) => `${b} und ${c} bekommen gleich viel. ${a} bekommt dreimal so viel wie ${b}.` },
    { parts: [4, 2, 1], text: (a: string, b: string, c?: string) => `${a} bekommt doppelt so viel wie ${b}, und ${b} doppelt so viel wie ${c}.` },
  ]);
  const names = sample(rng, NAMES, pattern.parts.length);
  const total = pattern.parts.reduce((a, b) => a + b, 0);
  const smallest = Math.min(...pattern.parts);
  const given = pattern.parts.lastIndexOf(smallest);
  const ask = pattern.parts.map((_, i) => i).filter((i) => i === 0 || pattern.parts[i] !== pattern.parts[0]).slice(0, 2);
  // Bild (F029/F030): das Ganze ungeteilt mit den Kindern – die Teilzahl ist gesucht; geteilt und gefärbt im Lösungsweg
  const pic = sharePic(item.ctx)!;
  const split: Content = { t: "share", shape: pic.shape, wholes: [splitWhole(pic, total, names.map((nm, i) => ({ n: pattern.parts[i], color: SHARE_COLORS[i], text: String(pattern.parts[i]), label: nm })))] };
  return {
    context: "verhaeltnis: " + item.ctx,
    intro: [text(`${item.thing} wird ganz aufgeteilt. ${pattern.text(names[0], names[1], names[2])}`), sharePicture(pic, [shareWhole(pic)], names)],
    steps: [
      step(
        `Zerlege das Ganze in gleich große Teile. ${names[given]} bekommt ${smallest === 1 ? "1 Teil" : smallest + " Teile"}. Wie viele Teile bekommen die anderen, wie viele sind es insgesamt?`,
        [{
          t: "table",
          head: [["Kind"], ["Anzahl Teile"]],
          rows: [
            ...names.map((nm, i): Inline[][] => [[nm], [i === given ? String(smallest) : num(pattern.parts[i], { mistakes: pattern.parts[i] === smallest ? [] : [mistake(smallest, "Lies noch einmal: Bekommt " + nm + " mehr?", "teile-verhaeltnis", { row: 0 })] })]]),
            [[{ bold: "insgesamt" }], [num(total, { mistakes: [mistake(pattern.parts.length, "Zähle die Teile, nicht die Kinder.", "kinder-gezaehlt", { row: 1 })] })]],
          ],
        }],
        "„Doppelt so viel“ heißt doppelt so viele Teile, „dreimal so viel“ dreimal so viele Teile.",
        names.map((nm, i) => `${nm} ${pattern.parts[i]}`).join(", ") + `; zusammen ${total} Teile`,
        [
          wk("Teile je Kind", "„Doppelt so viel“ heißt doppelt so viele Teile.", ...names.map((nm, i) => `${nm}: ${pattern.parts[i]} ${pattern.parts[i] === 1 ? "Teil" : "Teile"}`)),
          wkShow(wk("Teile insgesamt", "Alle Teile zusammen bilden das Ganze.", `${pattern.parts.join(" + ")} = ${total}`), split),
        ],
      ),
      step(
        `Welchen Anteil ${item.the} bekommt jedes Kind?`,
        ask.map((i) => text(`${names[i]}: `, fracGap(pattern.parts[i], total, { den: [mistake(total - pattern.parts[i], "Im Nenner steht die Anzahl aller Teile.", "nenner-teilmenge")] }))),
        "Anteil = $\\displaystyle \\frac{\\text{Teile des Kindes}}{\\text{Teile insgesamt}}$",
        ask.map((i) => `${names[i]}: ${fs(pattern.parts[i], total)}`).join("; "),
      ),
    ],
  };
}

// ---------------------------------------------------------------------------
// Streifzug: Triff den Bruch – bruch-spielfeld-anteile

interface Region { cells: Pt[] }

const inField = (cells: Pt[], n: number) => cells.every(([x, y]) => x >= 0 && y >= 0 && x < n && y < n);

function randomShape(rng: Rng, irregular: boolean): Pt[] {
  const w = randInt(rng, 1, 3);
  const h = randInt(rng, irregular ? 1 : 2, 3);
  const cells = rectCellList(0, 0, w, h);
  if (irregular) {
    const w2 = randInt(rng, 1, 3);
    const h2 = randInt(rng, 1, 2);
    const shift = randInt(rng, -(w2 - 1), w - 1);
    cells.push(...rectCellList(shift, h, w2, h2));
  }
  const minX = Math.min(...cells.map((c) => c[0]));
  return cells.map(([x, y]) => [x - minX, y] as Pt);
}

function placeRegions(rng: Rng, n: number, sizes: (s: number) => boolean, count: number, irregular: boolean): Region[] | null {
  const taken = new Set<string>();
  const regions: Region[] = [];
  for (let attempt = 0; attempt < 400 && regions.length < count; attempt++) {
    const shape = randomShape(rng, irregular);
    if (!sizes(shape.length) || regions.some((r) => r.cells.length === shape.length)) continue;
    const dx = randInt(rng, 0, n - 1);
    const dy = randInt(rng, 0, n - 1);
    const cells = shape.map(([x, y]) => [x + dx, y + dy] as Pt);
    if (!inField(cells, n)) continue;
    // Abstand: auch Nachbarkästchen frei, damit Flächen nicht verschmelzen
    const near = cells.flatMap(([x, y]) => [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]);
    if (near.some(([x, y]) => taken.has(x + "," + y))) continue;
    cells.forEach(([x, y]) => taken.add(x + "," + y));
    regions.push({ cells });
  }
  return regions.length === count ? regions : null;
}

function regionItems(regions: Region[], labels: string[]): FigureItem[] {
  const items: FigureItem[] = [];
  regions.forEach((region, i) => {
    items.push(poly(outline(region.cells), true, i % 2 === 0 ? "accent" : "muted"));
    const [x, y] = region.cells[0];
    items.push({ k: "text", at: [x + 0.5, y + 0.5], text: labels[i] });
  });
  return items;
}

function spielfeldAnteile(level: Level, rng: Rng): Draft {
  const labels = ["A", "B", "C"];
  if (level < 3) {
    const n = pick(rng, [5, 7]);
    const count = level === 1 ? randInt(rng, 2, 3) : 2;
    const regions = placeRegions(rng, n, (s) => s >= 2 && s % n !== 0, count, level === 2);
    if (!regions) return spielfeldAnteile(level, rng);
    const total = n * n;
    return {
      context: `feld ${n}`,
      intro: [text(`Das Spielfeld hat ${n} × ${n} Kästchen. Jede farbige Fläche ist ein Teil des Spielfelds.`)],
      steps: [step(
        "Welchen Anteil am ganzen Spielfeld hat jede Fläche?",
        [fig(n, n, regionItems(regions, labels), true), ...regions.map((region, i) => text(`Fläche ${labels[i]}: `, fracGap(region.cells.length, total, { den: [mistake(n, "Im Nenner steht die Anzahl aller Kästchen des Spielfelds.", "nenner-seite"), mistake(total - region.cells.length, "Im Nenner stehen alle Kästchen – auch die der Fläche selbst.", "nenner-ohne-flaeche")] })))],
        `Zähle die Kästchen jeder Fläche. Das ganze Spielfeld hat ${n} · ${n} Kästchen.`,
        regions.map((region, i) => `${labels[i]}: ${region.cells.length} von ${total} Kästchen → ${fs(region.cells.length, total)}`).join("; "),
        regions.map((region, i) => wk(`Fläche ${labels[i]}`, `Die Fläche hat ${region.cells.length} von ${total} Kästchen. Der Zähler zählt ihre Kästchen, der Nenner alle Kästchen des Spielfelds.`, fs(region.cells.length, total))),
      )],
    };
  }
  const n = pick(rng, [4, 6, 8]);
  const total = n * n;
  const regions = placeRegions(rng, n, (s) => s >= 2 && gcd(s, total) > 1, 1, rng() < 0.5);
  if (!regions) return spielfeldAnteile(level, rng);
  const size = regions[0].cells.length;
  const [a, b] = reduce(size, total);
  const nr = notFullyReduced(size, total);
  return {
    context: `feld ${n}`,
    intro: [text(`Das Spielfeld hat ${n} × ${n} Kästchen.`)],
    steps: [
      step(
        "Welchen Anteil am Spielfeld hat die Fläche A? Gib den Bruch mit dem Nenner " + total + " an.",
        [fig(n, n, regionItems(regions, labels), true), text("Fläche A: ", F(num(size), total))],
        "Zähle die Kästchen der Fläche.",
        `${size} von ${total} Kästchen: ${fs(size, total)}`,
      ),
      step(
        "Kürze den Bruch vollständig.",
        [text(F(size, total), " = ", fracGap(a, b, nr))],
        "Durch welche Zahl kannst du Zähler und Nenner teilen? Geht es danach noch weiter?",
        `${fs(size, total)} = ${fs(a, b)} (gekürzt mit ${size / a})`,
      ),
    ],
  };
}

// ---------------------------------------------------------------------------
// Streifzug: bruch-spielfeld-max-min

interface Rect { x: number; y: number; w: number; h: number }

function guillotine(rng: Rng, n: number): Rect[] {
  const result: Rect[] = [];
  const split = (r: Rect) => {
    const area = r.w * r.h;
    if (area <= 2 || (area <= 9 && rng() < 0.45)) { result.push(r); return; }
    const vertical = r.w > r.h || (r.w === r.h && rng() < 0.5);
    if (vertical && r.w >= 2) {
      const cut = randInt(rng, 1, r.w - 1);
      split({ ...r, w: cut });
      split({ ...r, x: r.x + cut, w: r.w - cut });
    } else if (r.h >= 2) {
      const cut = randInt(rng, 1, r.h - 1);
      split({ ...r, h: cut });
      split({ ...r, y: r.y + cut, h: r.h - cut });
    } else result.push(r);
  };
  split({ x: 0, y: 0, w: n, h: n });
  return result;
}

interface Coin { at: Pt; regions: number[] }

function maxMin(level: Level, rng: Rng): Draft {
  const n = pick(rng, [5, 6]);
  const total = n * n;
  for (let attempt = 0; attempt < 300; attempt++) {
    const rects = guillotine(rng, n);
    if (rects.length < 6) continue;
    const regionAt = (x: number, y: number) => rects.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const area = (i: number) => rects[i].w * rects[i].h;
    const coinCount = level === 1 ? 3 : 4;
    const borderCount = level === 1 ? 0 : level === 2 ? 1 : 2;
    const coins: Coin[] = [];
    const used = new Set<number>();
    for (let guard = 0; guard < 200 && coins.length < coinCount; guard++) {
      const border = coins.length < borderCount;
      const x = randInt(rng, 0, n - 1);
      const y = randInt(rng, 0, n - 1);
      if (!border) {
        const r = regionAt(x, y);
        if (used.has(r)) continue;
        used.add(r);
        coins.push({ at: [x + 0.5, y + 0.5], regions: [r] });
        continue;
      }
      // Grenze rechts oder unten vom Kästchen
      const right = rng() < 0.5;
      const nx = right ? x + 1 : x;
      const ny = right ? y : y + 1;
      if (nx >= n || ny >= n) continue;
      const r1 = regionAt(x, y);
      const r2 = regionAt(nx, ny);
      if (r1 === r2 || used.has(r1) || used.has(r2) || area(r1) === area(r2)) continue;
      used.add(r1);
      used.add(r2);
      coins.push({ at: right ? [x + 1, y + 0.5] : [x + 0.5, y + 1], regions: [r1, r2] });
    }
    if (coins.length !== coinCount) continue;
    const counted = (coin: Coin, rule: "max" | "min") => (rule === "max" ? Math.min : Math.max)(...coin.regions.map(area));
    const wrongCounted = (coin: Coin, rule: "max" | "min") => (rule === "max" ? Math.max : Math.min)(...coin.regions.map(area));
    const winner = (rule: "max" | "min", value: (c: Coin, r: "max" | "min") => number) => {
      const values = coins.map((c) => value(c, rule));
      const best = rule === "max" ? Math.max(...values) : Math.min(...values);
      return values.filter((v) => v === best).length === 1 ? values.indexOf(best) : -1;
    };
    const rules: ("max" | "min")[] = level === 3 ? ["max", "min"] : [pick(rng, ["max", "min"] as const)];
    const winners = rules.map((rule) => winner(rule, counted));
    if (winners.some((w) => w < 0)) continue;
    if (level > 1 && !rules.some((rule, i) => winner(rule, wrongCounted) !== winners[i])) continue;
    const labels = ["A", "B", "C", "D"];
    const items: FigureItem[] = rects.map((r) => poly([[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]));
    coins.forEach((coin, i) => items.push({ k: "point", at: coin.at, label: labels[i] }));
    const field = fig(n, n, items, true);
    const options = coins.map((_, i) => "Münze " + labels[i]);
    const describe = (rule: "max" | "min") => coins.map((coin, i) => `${labels[i]}: ${coin.regions.length > 1 ? `${fs(area(coin.regions[0]), total)} oder ${fs(area(coin.regions[1]), total)} → zählt ${fs(counted(coin, rule), total)}` : fs(area(coin.regions[0]), total)}`).join(" · ");
    const ruleText = (rule: "max" | "min") => rule === "max"
      ? "Regel Max: Es gewinnt die Münze auf dem größten Flächenanteil. Liegt eine Münze auf einer Grenze, zählt der kleinere Anteil."
      : "Regel Min: Es gewinnt die Münze auf dem kleinsten Flächenanteil. Liegt eine Münze auf einer Grenze, zählt der größere Anteil.";
    const steps = [];
    if (level === 2) {
      const bi = 0;
      steps.push(step(
        `Münze ${labels[bi]} liegt auf einer Grenze. Welcher Anteil zählt für sie nach der Regel ${rules[0] === "max" ? "Max" : "Min"}?`,
        [field, text(`Münze ${labels[bi]}: `, F(num(counted(coins[bi], rules[0]), { mistakes: [mistake(wrongCounted(coins[bi], rules[0]), rules[0] === "max" ? "Bei Max zählt auf einer Grenze der kleinere Anteil." : "Bei Min zählt auf einer Grenze der größere Anteil.", rules[0] === "max" ? "grenze-max" : "grenze-min", { row: 0 })] }), total))],
        "Zähle die Kästchen der beiden Flächen, auf denen die Münze liegt.",
        describe(rules[0]).split(" · ")[bi],
        [
          wk("Beide Flächen bestimmen", `Münze ${labels[bi]} liegt auf der Grenze zwischen zwei Flächen.`, `${fs(area(coins[bi].regions[0]), total)} und ${fs(area(coins[bi].regions[1]), total)}`),
          wk("Anteil nach der Regel wählen", rules[0] === "max" ? "Bei Max zählt auf einer Grenze der kleinere Anteil." : "Bei Min zählt auf einer Grenze der größere Anteil.", fs(counted(coins[bi], rules[0]), total)),
        ],
      ));
    }
    rules.forEach((rule, i) => {
      const extreme = rule === "max" ? "größte" : "kleinste";
      const worked = [
        ...coins.map((coin, ci) => coin.regions.length > 1
          ? wk(`Münze ${labels[ci]}`, `Sie liegt auf einer Grenze. Nach der Regel ${rule === "max" ? "Max zählt der kleinere" : "Min zählt der größere"} Anteil.`, `${fs(area(coin.regions[0]), total)} oder ${fs(area(coin.regions[1]), total)} → ${fs(counted(coin, rule), total)}`)
          : wk(`Münze ${labels[ci]}`, "Sie liegt auf einer einzigen Fläche.", fs(area(coin.regions[0]), total))),
        wk("Vergleichen", `Es gewinnt der ${extreme} Anteil: Münze ${labels[winners[i]]}.`, coins.map((coin) => fs(counted(coin, rule), total)).join(", ")),
      ];
      steps.push(step(
        `Wer gewinnt nach der Regel ${rule === "max" ? "Max" : "Min"}?`,
        [field, text(ruleText(rule)), choice(rng, options[winners[i]], options, (label) => {
          const ci = options.indexOf(label);
          const coin = coins[ci];
          const own = counted(coin, rule);
          return coin.regions.length > 1
            ? { ...oc(`Prüfe noch einmal, welcher Anteil für Münze ${labels[ci]} zählt.`, "Grenzregel", `Münze ${labels[ci]} liegt auf einer Grenze. Für sie zählt nur einer der beiden Anteile, und Münze ${labels[ci]} hat nicht den ${extreme}n Anteil.`,
              rule === "max" ? "Bei Max zählt auf einer Grenze der kleinere Anteil." : "Bei Min zählt auf einer Grenze der größere Anteil.",
              "Bestimme für jede Münze den Anteil, der nach der Regel zählt, und vergleiche dann alle Anteile.", `Münze ${labels[ci]} zählt mit ${fs(own, total)} – das ist nicht der ${extreme} Anteil.`), row: ci }
            : { ...oc(`Prüfe noch einmal, welche Münze den ${extreme}n Anteil hat.`, "Anteile verglichen", `Münze ${labels[ci]} hat nicht den ${extreme}n Anteil.`,
              `Es gewinnt die Münze auf dem ${extreme}n Flächenanteil.`, "Zähle die Kästchen der Fläche jeder Münze und vergleiche die Anteile.", `Münze ${labels[ci]} hat ${fs(own, total)} – das ist nicht der ${extreme} Anteil.`), row: ci };
        })],
        "Bestimme für jede Münze den Flächenanteil (Kästchen der Fläche von " + total + " Kästchen).",
        describe(rule) + ` → Münze ${labels[winners[i]]} gewinnt.`,
        worked,
        `Bestimme zuerst den Anteil von Münze ${labels[0]}: ${fs(counted(coins[0], rule), total)}. Vergleiche dann mit den anderen Münzen.`,
      ));
    });
    return { context: `feld ${n}`, intro: [text(`Das Spielfeld hat ${n} × ${n} = ${total} Kästchen. ${coinCount === 3 ? "Drei" : "Vier"} Kinder haben ihre Münzen geschnippt.`)], steps };
  }
  return maxMin(1, rng);
}

// ---------------------------------------------------------------------------
// 7.2 Bilder mit mehreren Ganzen

const ganze = (k: number) => (k === 1 ? "1 Ganzes" : `${k} Ganze`);

/** k volle Ganze und ein Ganzes mit m von d gefärbten Teilen (Kreise oder Rechtecke, nebeneinander) */
function mixedPicture(rng: Rng, k: number, m: number, d: number): Content {
  const circle = rng() < 0.5 || !GRID_SHAPES[d] && d > 6;
  const shape = GRID_SHAPES[d] && rng() < 0.6 ? pick(rng, GRID_SHAPES[d].filter(([c, r]) => c >= r)) : null;
  const items: FigureItem[] = [];
  const size = 4;
  const dir = rng() < 0.5 ? "v" : "h";
  const diag = d === 2 && rng() < 0.3;
  const partial = rng() < 0.5 ? firstParts(m) : someParts(rng, d, m);
  for (let i = 0; i <= k; i++) {
    const x = 0.5 + i * (size + 1);
    const shaded = i < k ? range(0, d - 1) : partial;
    if (diag) {
      const tris: Pt[][] = [[[x, 0.5], [x + size, 0.5], [x, 4.5]], [[x + size, 0.5], [x + size, 4.5], [x, 4.5]]];
      tris.forEach((tri, j) => items.push(poly(tri, shaded.includes(j))));
    } else if (circle) items.push(...circleParts(x + 2, 2.5, 2, d, shaded));
    else if (shape) items.push(...rectCells(x, 0.5, size, 4, shape[0], shape[1], shaded));
    else items.push(...rectStrips(x, 0.5, size, 4, d, shaded, dir));
  }
  return fig((k + 1) * (size + 1), 5, items);
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-echt-unecht

const CATS3 = ["kleiner als 1", "zwischen 1 und 2", "größer als 2"];
const ART2 = ["echter Bruch", "unechter Bruch"];

/** Karte zu einer falsch gewählten Art: beschreibt die Annahme des Kindes, nennt nicht die Lösung. */
const artCard = (label: string): OptCard => oc(
  "Vergleiche noch einmal Zähler und Nenner.", "Echt oder unecht", label === ART2[0] ? "Du hast den Zähler für kleiner als den Nenner gehalten." : "Du hast den Zähler für nicht kleiner als den Nenner gehalten.",
  "Bei einem echten Bruch ist der Zähler kleiner als der Nenner. Bei einem unechten Bruch ist der Zähler gleich groß oder größer.", "Vergleiche die beiden Zahlen: Welche ist größer?", "Zähler und Nenner müssen verglichen werden.");

/** Karte zur Einordnung eines Bruchs bei 1 und 2 */
const catCard = (label: string): OptCard => oc(
  "Vergleiche den Zähler mit dem Nenner und mit dem Doppelten des Nenners.", "Zahl eingeordnet",
  label === CATS3[0] ? "Du hast angenommen, dass der Zähler kleiner als der Nenner ist."
    : label === CATS3[1] ? "Du hast angenommen, dass der Zähler zwischen dem einfachen und dem doppelten Nenner liegt."
      : "Du hast angenommen, dass der Zähler mehr als doppelt so groß wie der Nenner ist.",
  "Kleiner als 1: Zähler kleiner als der Nenner. Kleiner als 2: Zähler kleiner als der doppelte Nenner. Bei einer gemischten Zahl zeigen die Ganzen die Größe.",
  "Rechne den doppelten Nenner aus und vergleiche mit dem Zähler.", "Der Zähler muss mit Nenner und doppeltem Nenner verglichen werden.");

function echtUnecht(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: [number, number][] = [];
    const want = shuffle(rng, ["echt", "echt", "unecht", "unecht", rng() < 0.5 ? "gleich" : pick(rng, ["echt", "unecht"])]);
    for (const kind of want) {
      for (let guard = 0; guard < 50; guard++) {
        const d = randInt(rng, 2, 12);
        const n = kind === "gleich" ? d : kind === "echt" ? randInt(rng, 1, d - 1) : randInt(rng, d + 1, 2 * d + 3);
        if (!rows.some(([a, b]) => a === n && b === d)) { rows.push([n, d]); break; }
      }
    }
    return {
      steps: [step(
        "Ist der Bruch echt oder unecht?",
        [{ t: "table", head: [["Bruch"], ["Art"]], rows: rows.map(([n, d]): Inline[][] => [[F(n, d)], [sel(ART2, n < d ? 0 : 1, artCard)]]) }],
        "Echte Brüche sind kleiner als ein Ganzes: Der Zähler ist kleiner als der Nenner.",
        rows.map(([n, d]) => `${fs(n, d)}: ${n < d ? "echt" : n === d ? "unecht (= 1)" : "unecht"}`).join("; "),
      )],
    };
  }
  type Item = { cell: Inline; label: string; cat: number };
  const items: Item[] = [];
  const cats = shuffle(rng, [0, 1, 2, randInt(rng, 0, 2), randInt(rng, 0, 2)]);
  for (const cat of cats) {
    for (let guard = 0; guard < 50; guard++) {
      const d = randInt(rng, 2, level === 3 ? 12 : 9);
      const mixed = level === 3 && cat > 0 && rng() < 0.5;
      let n: number;
      if (cat === 0) n = randInt(rng, 1, d - 1);
      else if (cat === 1) n = randInt(rng, d + 1, 2 * d - 1);
      else n = randInt(rng, 2 * d + 1, level === 3 ? 5 * d : 3 * d);
      if (n % d === 0) continue;
      const w = Math.floor(n / d);
      if (mixed && gcd(n % d, d) > 1) continue;
      const label = mixed ? ms(w, n % d, d) : fs(n, d);
      if (items.some((item) => item.label === label)) continue;
      items.push({ cell: mixed ? F(n % d, d, w) : F(n, d), label, cat });
      break;
    }
  }
  return {
    steps: [step(
      level === 3 ? "Ordne jede Zahl ein." : "Ordne jeden Bruch ein.",
      [{ t: "table", head: [[level === 3 ? "Zahl" : "Bruch"], ["liegt …"]], rows: items.map((item): Inline[][] => [[item.cell], [sel(CATS3, item.cat, catCard)]]) }],
      level === 3 ? "Bei einer gemischten Zahl zeigt die ganze Zahl vorn, wie viele Ganze es sind. Bei einem Bruch: Wie oft passt der Nenner in den Zähler?" : "1 Ganzes ist so viel wie $\\displaystyle \\frac{\\text{Nenner}}{\\text{Nenner}}$, 2 Ganze sind 2 · Nenner im Zähler. Vergleiche den Zähler damit.",
      items.map((item) => `${item.label}: ${CATS3[item.cat]}`).join("; "),
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-bild-ablesen

function bildAblesen(level: Level, rng: Rng): Draft {
  const d = level === 1 ? pick(rng, [2, 2, 3, 4]) : level === 2 ? pick(rng, [3, 4]) : 8;
  const k = level === 3 ? randInt(rng, 2, 3) : randInt(rng, 1, level === 1 ? 4 : 3);
  const m = pickCoprime(rng, d, 1, d - 1);
  const total = k * d + m;
  const picture = mixedPicture(rng, k, m, d);
  const word = DEN_WORD[d];
  // Zeilen im Lösungsweg: einstufig (Stufe 1, 1. Schritt): 0 Ganze, 1 Bruchteil; zweistufig: 0 Ganze, 1 Bruchteil, 2 unechter Bruch
  const combined = level > 1;
  const mixedLine = text("gemischte Zahl: ", mixedGap(k, m, d, {
    whole: [mistake(k + 1, "Das letzte Ganze ist nicht ganz gefärbt – es zählt nur als Bruchteil.", "ganze-zu-viele", { row: 0 })],
    num: [mistake(d - m, "Du hast die weißen Teile gezählt.", "weisse-gezaehlt", { row: 1 })],
    swapRow: 1,
  }));
  const fracRow = combined ? 2 : 1;
  const fracLine = text("unechter Bruch: ", fracGap(total, d, {
    num: [mistake(k + m, `Jedes Ganze besteht aus ${d} ${word}n, nicht aus einem.`, "ganze-nicht-umgerechnet", { row: fracRow }), mistake(k * d, "Der Bruchteil am Ende fehlt noch.", "bruchteil-fehlt", { row: fracRow })],
    den: [mistake(d * (k + 1), `Der Nenner zeigt, in wie viele Teile EIN Ganzes geteilt ist.`, "nenner-ganze", { row: fracRow })],
    swapRow: fracRow,
  }));
  const hint = "Zähle zuerst die ganz gefärbten Figuren. Zähle dann, in wie viele gleiche Teile eine Figur geteilt ist.";
  const hintRetry = "Die letzte Figur ist nur zum Teil gefärbt. Zähle ihre gefärbten Teile und alle ihre Teile.";
  const explain = `${ganze(k)} und ${fs(m, d)}: ${ms(k, m, d)}; ${ganze(k)} = ${k * d} ${word}, dazu ${m}: ${fs(total, d)}`;
  const wholeLine = wk("Ganze zählen", `${ganze(k)} sind ganz gefärbt.`);
  const partLine = wk("Bruchteil bestimmen", `Im letzten Ganzen sind ${m} von ${d} Teilen gefärbt: ${fs(m, d)}.`, `${k} + ${fs(m, d)} = ${ms(k, m, d)}`);
  const improperLine = wk("Als unechten Bruch schreiben", `${ganze(k)} sind ${k * d} ${word}, dazu kommen ${m} ${word}.`, `${k} · ${d} = ${k * d}`, `${k * d} + ${m} = ${total}`, `${ms(k, m, d)} = ${fs(total, d)}`);
  if (level === 1) {
    return {
      steps: [
        step("Welche Zahl ist dargestellt? Schreibe als gemischte Zahl.", [picture, mixedLine], hint, `${ganze(k)} und ${fs(m, d)}: ${ms(k, m, d)}`, [wholeLine, partLine], hintRetry),
        step(`Wie viele ${word} sind gefärbt? Schreibe als unechten Bruch.`, [picture, fracLine], `Jedes Ganze sind ${d} ${word}.`, `${k} · ${d} + ${m} = ${total} ${word}: ${fs(total, d)}`, [
          wk("Ganze in Teile umrechnen", `${ganze(k)} sind ${k * d} ${word}.`, `${k} · ${d} = ${k * d}`),
          wk("Bruchteil dazuzählen", `Dazu kommen ${m} ${word}: insgesamt ${total} ${word}, also ${fs(total, d)}.`, `${k * d} + ${m} = ${total}`),
        ], "Rechne zuerst die ganz gefärbten Figuren in Teile um: eine Figur hat so viele Teile, wie der Nenner angibt."),
      ],
    };
  }
  return { steps: [step("Welche Zahl ist dargestellt? Schreibe als gemischte Zahl und als unechten Bruch.", [picture, mixedLine, fracLine], hint, explain, [wholeLine, partLine, improperLine], hintRetry)] };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-in-unecht

function inUnecht(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const d = pick(rng, [100, 100, 1000]);
    const w = randInt(rng, 1, 9);
    const n = d === 100 ? randInt(rng, 1, 99) : pick(rng, [randInt(rng, 1, 99), randInt(rng, 101, 999)]);
    const answer = w * d + n;
    const rows = [[w, n]];
    const w2 = randInt(rng, 1, 9);
    const n2 = randInt(rng, 1, d - 1);
    if (w2 * d + n2 !== answer) rows.push([w2, n2]);
    return {
      steps: [step(
        "Schreibe als unechten Bruch.",
        rows.map(([a, b]) => text(F(b, d, a), " = ", F(num(a * d + b, {
          mistakes: [
            mistake(a + b, `Rechne die Ganzen erst in ${DEN_WORD[d]} um: 1 Ganzes = ${fs(d, d)}.`, "ganze-mal-nenner"),
            mistake(a * d, "Der Bruchteil fehlt noch.", "bruchteil-fehlt"),
            mistake(a * (d / 10) + b, `Ein Ganzes sind ${d} ${DEN_WORD[d]}, nicht ${d / 10}.`, "ganzes-anzahl-falsch"),
            mistake(a * d * 10 + b, `Ein Ganzes sind ${d} ${DEN_WORD[d]}, nicht ${d * 10}.`, "ganzes-anzahl-falsch"),
          ],
        }), d))),
        `1 Ganzes = ${fs(d, d)}. Wie viele ${DEN_WORD[d]} sind ${rows[0][0]} Ganze?`,
        rows.map(([a, b]) => `$\\displaystyle ${mt(a, b, d)} = ${ft(`${a} \\cdot ${d} + ${b}`, d)} = ${ft(a * d + b, d)}$`).join("; "),
      )],
    };
  }
  const pickMixed = () => {
    const dd = level === 1 ? randInt(rng, 2, 6) : randInt(rng, 3, 12);
    return [level === 1 ? randInt(rng, 1, 3) : randInt(rng, 2, 9), pickCoprime(rng, dd, 1, dd - 1), dd];
  };
  const [w, n, d] = pickMixed();
  const rows = [[w, n, d]];
  if (level === 1) {
    const second = pickMixed();
    if (second.join() !== rows[0].join()) rows.push(second);
  }
  const word = DEN_WORD[d];
  const convertLine = ([a, b, c]: number[]) => text(F(b, c, a), " = ", fracGap(a * c + b, c, {
    num: [mistake(a + b, `Rechne die Ganzen erst in ${DEN_WORD[c]} um: 1 Ganzes = ${fs(c, c)}.`, "ganze-mal-nenner"), mistake(a * c, "Der Bruchteil fehlt noch.", "bruchteil-fehlt"), mistake(a * b + c, "Rechne Ganze mal Nenner, dann plus Zähler.", "ganze-mal-zaehler")],
    den: [mistake(a * c, "Der Nenner bleibt gleich.", "nenner-bleibt-gemischt")],
  }));
  const convert = step(
    "Schreibe als unechten Bruch.",
    rows.map(convertLine),
    `Wie viele ${word} sind ${ganze(w)}? Zähle dann noch ${fs(n, d)} dazu.`,
    rows.map(([a, b, c]) => `$\\displaystyle ${mt(a, b, c)} = ${ft(`${a} \\cdot ${c} + ${b}`, c)} = ${ft(a * c + b, c)}$`).join("; "),
    undefined,
    rows.length === 1
      ? `Wandle nur die Ganzen um: ${w} · ${d} = ${w * d} Teilstücke.`
      : `Bei der ersten Zeile: Rechne zuerst ${rows[0][0]} · ${rows[0][2]}. Wie viele Teile kommen durch den Bruchzähler ${rows[0][1]} dazu?`,
  );
  if (level === 2) return { steps: [convert] };
  return {
    steps: [
      step(
        `Wie viele ${word} sind ${w} ${w === 1 ? "Ganzes" : "Ganze"}?`,
        [text(`${w} ${w === 1 ? "Ganzes" : "Ganze"} = `, F(num(w * d, { mistakes: [mistake(w, `Ein Ganzes sind ${d} ${word}.`, "ganze-nicht-umgerechnet")] }), d))],
        `Der Nenner sagt, in wie viele gleich große Teile ein Ganzes geteilt wird. Wie viele Teile ergeben also 1 Ganzes?`,
        `${w} · ${d} = ${w * d} → ${fs(w * d, d)}`,
      ),
      convert,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-aus-unecht

function ausUnecht(level: Level, rng: Rng): Draft {
  const d = level === 1 ? randInt(rng, 2, 4) : level === 2 ? randInt(rng, 3, 12) : 100;
  const q = level === 1 ? randInt(rng, 1, 4) : randInt(rng, 1, 9);
  const r = level === 3 ? randInt(rng, 1, 99) : pickCoprime(rng, d, 1, d - 1);
  const n = q * d + r;
  const word = DEN_WORD[d];
  // Zeilen im Lösungsweg: 0 = Ganze bündeln, 1 = übrige Teile, 2 = gemischte Zahl schreiben
  const wholeMistakes = (k: number, count: number, total: number, row: number) => [
    mistake(k + 1, `Prüfe, ob ${k + 1} Ganze in ${total} ${word} passen.`, "ganze-zu-viele", { row }),
    ...(k > 0 ? [mistake(k - 1, `Prüfe, ob noch eine vollständige Gruppe von je ${count} ${word} passt.`, "ganze-zu-wenige", { row })] : []),
  ];
  const mistakesWhole = wholeMistakes(q, d, n, 0);
  const mistakesNum = [mistake(d - r, "Das fehlt bis zum nächsten Ganzen. Gesucht ist, was übrig bleibt.", "fehlt-statt-rest", { row: 1 }), mistake(n, "Im Bruchteil stehen nur die übrigen Teile.", "zaehler-alles", { row: 1 })];
  const result = level === 3
    ? F(num(r, { mistakes: mistakesNum }), d, num(q, { mistakes: mistakesWhole }))
    : mixedGap(q, r, d, { whole: mistakesWhole, num: mistakesNum, den: [mistake(q * d, "Der Nenner bleibt gleich.", "nenner-bleibt-gemischt", { row: 2 })], swapRow: 2 });
  const lines = [text(F(n, d), " = ", result)];
  let extra = "";
  const worked: WorkedLine[] = [
    wk("Ganze Teile bündeln", `Ein Ganzes enthält ${d} ${word}; zähle nur vollständige Gruppen.`, `${q} · ${d} = ${q * d} ${word}`),
    wk("Übrige Teile bestimmen", "Ziehe die Teile der vollständigen Ganzen vom Zähler ab.", `${n} − ${q * d} = ${r}`),
    wk("Gemischte Zahl schreiben", "Der Rest wird zum Zähler; der Nenner bleibt die Einteilung des ursprünglichen Bruchs.", `${fs(n, d)} = ${ms(q, r, d)}`),
  ];
  if (level === 1) {
    const d2 = randInt(rng, 2, 5);
    const q2 = randInt(rng, 1, 4);
    const r2 = pickCoprime(rng, d2, 1, d2 - 1);
    const n2 = q2 * d2 + r2;
    if (n2 !== n || d2 !== d) {
      lines.push(text(F(n2, d2), " = ", mixedGap(q2, r2, d2, {
        whole: [mistake(q2 + 1, "Zu viele Ganze.", "ganze-zu-viele", { row: 3 })],
        num: [mistake(d2 - r2, "Das fehlt bis zum nächsten Ganzen. Gesucht ist, was übrig bleibt.", "fehlt-statt-rest", { row: 4 })],
        swapRow: 5,
      })));
      extra = `; ${fs(n2, d2)} = ${ms(q2, r2, d2)}`;
      worked.push(
        wk("Ganze Teile bündeln", `Ein Ganzes enthält ${d2} ${DEN_WORD[d2]}.`, `${q2} · ${d2} = ${q2 * d2} ${DEN_WORD[d2]}`),
        wk("Übrige Teile bestimmen", "Ziehe die Teile der vollständigen Ganzen vom Zähler ab.", `${n2} − ${q2 * d2} = ${r2}`),
        wk("Gemischte Zahl schreiben", "Schreibe den Rest als Bruch mit dem ursprünglichen Nenner.", `${fs(n2, d2)} = ${ms(q2, r2, d2)}`),
      );
    }
  }
  const convert = step(
    "Schreibe als gemischte Zahl.",
    lines,
    `Wie viele Ganze (je ${d} ${word}) passen in ${n} ${word}? Was bleibt übrig?`,
    `${q === 1 ? "1 Ganzes" : `${q} Ganze`} = ${q * d} ${word}, übrig: ${n} − ${q * d} = ${r} → ${ms(q, r, d)}${extra}`,
    worked,
    `Wie oft passt ${d} in ${n}? Das sind die Ganzen.`,
  );
  if (level > 1) return { steps: [convert] };
  const countStep = step(
    `Wie viele Ganze stecken in ${fs(n, d)}? Wie viele ${word} bleiben übrig?`,
    [text(`${fs(n, d)}: `, num(q, { mistakes: wholeMistakes(q, d, n, 0) }), ` Ganze und `, num(r, { mistakes: [mistake(d - r, "Das fehlt bis zum nächsten Ganzen.", "fehlt-statt-rest", { row: 1 })] }), ` ${word} übrig`)],
    `${fs(d, d)} = 1 Ganzes. Wie oft passen ${d} ${word} in ${n} ${word}?`,
    `${q} · ${d} = ${q * d}, ${n} − ${q * d} = ${r}`,
    [
      wk("Ganze Teile bündeln", `Ein Ganzes enthält ${d} ${word}. Prüfe, wie viele vollständige Gruppen vorhanden sind.`, `${q} · ${d} = ${q * d} ${word}`),
      wk("Übrige Teile bestimmen", "Ziehe die Teile der vollständigen Ganzen vom Zähler ab.", `${n} − ${q * d} = ${r}`),
    ],
  );
  return { steps: [countStep, convert] };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-natuerliche-zahl

function natuerlicheZahl(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: [number, number][] = [];
    while (rows.length < 3) {
      const d = randInt(rng, 2, 10);
      const q = randInt(rng, rows.length === 0 && rng() < 0.3 ? 1 : 2, 9);
      if (!rows.some(([a, b]) => a / b === q)) rows.push([q * d, d]);
    }
    return {
      steps: [step(
        "Welche natürliche Zahl ist das?",
        rows.map(([n, d], i) => text(F(n, d), " = ", num(n / d, { mistakes: [mistake(n - d, "Teile den Zähler durch den Nenner.", "bruch-subtrahiert", { row: i }), mistake(d, "Wie oft passt der Nenner in den Zähler?", "bruch-nenner-statt-quotient", { row: i })] }))),
        "Wie viele Ganze sind es? Ein Ganzes sind $\\displaystyle \\frac{\\text{Nenner}}{\\text{Nenner}}$.",
        rows.map(([n, d]) => `${fs(n, d)} = ${n} : ${d} = ${n / d}`).join("; "),
      )],
    };
  }
  if (level === 2) {
    const rows: [number, number][] = [];
    while (rows.length < 3) {
      const d = pick(rng, [2, 3, 4, 5, 10, 4, 10]);
      const q = randInt(rng, 1, 12);
      if (!rows.some(([a, b]) => a === q && b === d)) rows.push([q, d]);
    }
    return {
      steps: [step(
        "Schreibe die Zahl als Bruch mit dem angegebenen Nenner.",
        rows.map(([q, d]) => text(`${q} = `, F(num(q * d, { mistakes: [mistake(q, `${fs(q, d)} ist kleiner als ${q}.`, "zahl-als-bruch-klein"), mistake(q + d, "Multipliziere, statt zu addieren.", "plus-statt-mal")] }), d))),
        "1 Ganzes = $\\displaystyle \\frac{\\text{Nenner}}{\\text{Nenner}}$. Wie viele Teile sind dann mehrere Ganze?",
        rows.map(([q, d]) => `${q} = ${q} · ${d}/${d} = ${fs(q * d, d)}`).join("; "),
      )],
    };
  }
  const yes: string[] = [];
  const no: string[] = [];
  const explain: string[] = [];
  while (yes.length < 3) {
    const d = randInt(rng, 3, 12);
    const q = randInt(rng, 2, 9);
    const label = fs(q * d, d);
    if (!yes.includes(label)) { yes.push(label); explain.push(`${label} = ${q}`); }
  }
  while (no.length < 3) {
    const d = randInt(rng, 3, 12);
    const q = randInt(rng, 2, 9);
    const off = pick(rng, [-2, -1, 1, 2]);
    const label = fs(q * d + off, d);
    if (!no.includes(label) && !yes.includes(label)) { no.push(label); explain.push(`${label} = ${ms(Math.floor((q * d + off) / d), (((q * d + off) % d) + d) % d, d)}`); }
  }
  return {
    steps: [step(
      "Welche Brüche stellen eine natürliche Zahl dar? Wähle alle aus.",
      [multiChoice(rng, yes, no, (label) => {
        const [zn, zd] = label.split("/").map(Number);
        return { ...oc(`Prüfe, ob der Nenner den Zähler von ${label} ohne Rest teilt.`, "Rest übersehen", `Bei ${label} bleibt beim Teilen von ${zn} durch ${zd} ein Rest.`,
          "Ein Bruch ist eine natürliche Zahl, wenn der Nenner den Zähler ohne Rest teilt.", "Teile den Zähler durch den Nenner und prüfe, ob ein Rest bleibt.", `${label}: Beim Teilen bleibt ein Rest.`), row: 3 + no.indexOf(label) };
      })],
      "Ist der Zähler ein Vielfaches des Nenners? Teile ohne Rest?",
      explain.join("; "),
      [...yes, ...no].map((label, i) => {
        const [zn, zd] = label.split("/").map(Number);
        return i < yes.length
          ? wk("Ohne Rest teilbar", `Der Nenner ${zd} teilt den Zähler ${zn} ohne Rest.`, `${label} = ${zn / zd}`)
          : wk("Rest bleibt", `Der Nenner ${zd} teilt den Zähler ${zn} nicht ohne Rest.`, `${label} = ${ms(Math.floor(zn / zd), zn % zd, zd)}`);
      }),
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-luecken

function gemischtLuecken(level: Level, rng: Rng): Draft {
  const lines: Content[] = [];
  const explain: string[] = [];
  const used = new Set<string>();
  let retryFirst: string | undefined;
  while (lines.length < 2) {
    const d = randInt(rng, level === 3 ? 3 : 2, level === 1 ? 8 : 12);
    const w = randInt(rng, 1, level === 1 ? 4 : 9);
    const n = pickCoprime(rng, d, 1, d - 1);
    const N = w * d + n;
    const key = `${w}-${n}-${d}`;
    if (used.has(key)) continue;
    used.add(key);
    const leftMixed = rng() < 0.5;
    let mixed: Inline;
    let improper: Inline;
    if (level === 1) {
      if (rng() < 0.5) {
        mixed = F(n, d, w);
        improper = F(num(N, { mistakes: [mistake(w + n, `Rechne die Ganzen in ${DEN_WORD[d] ?? "Teile"} um: ${w} · ${d}.`, "ganze-mal-nenner", { row: lines.length }), mistake(w * d, "Der Bruchteil fehlt noch.", "bruchteil-fehlt", { row: lines.length })] }), d);
        if (lines.length === 0) retryFirst = `Beim ersten Beispiel: ${w} · ${d} = ${w * d}. Wie viele ${DEN_WORD[d] ?? "Teile"} kommen durch den Bruchzähler ${n} dazu?`;
      } else {
        mixed = F(num(n, { mistakes: [mistake(N - w, "Ziehe die Ganzen als Teile ab: " + w + " · " + d + ".", "ganze-abziehen-falsch", { row: lines.length })] }), d, w);
        improper = F(N, d);
        if (lines.length === 0) retryFirst = `Beim ersten Beispiel: ${w} · ${d} = ${w * d}. Vergleiche das mit ${N}.`;
      }
    } else if (level === 2) {
      mixed = F(n, d, num(w, { mistakes: [mistake(w + 1, `${w + 1} Ganze wären schon ${(w + 1) * d}/${d}.`, "ganze-zu-viele", { row: lines.length }), mistake(w - 1, "Es passt noch ein Ganzes mehr hinein.", "ganze-zu-wenige", { row: lines.length })] }));
      improper = F(N, d);
      if (lines.length === 0) retryFirst = `Beim ersten Beispiel: Teile ${N} durch ${d}. Der ganzzahlige Anteil ist die gesuchte Ganze.`;
    } else {
      // fehlender Nenner – auf beiden Seiten gleich
      const dd = num(d, { mistakes: [mistake(N - n, `Setze ein: ${w} · Nenner + ${n} muss ${N} ergeben.`, "nenner-probe", { row: lines.length })] });
      mixed = F(n, dd, w);
      improper = F(N, num(d));
      if ((N - n) / w !== d) continue;
      if (lines.length === 0 && w > 1) retryFirst = `Im ersten Beispiel: ${N} − ${n} = ${w * d}. So viel ergeben Ganze mal Nenner.`;
    }
    lines.push(leftMixed ? text(mixed, " = ", improper) : text(improper, " = ", mixed));
    explain.push(`$\\displaystyle ${mt(w, n, d)} = ${ft(`${w} \\cdot ${d} + ${n}`, d)} = ${ft(N, d)}$`);
  }
  const rightMixed = "Ja. Man bündelt so viele Ganze wie möglich; der übrige Rest bleibt als echter Bruch.";
  const wrongMixed1 = "Nein, das geht nur, wenn der Zähler genau das Doppelte des Nenners ist.";
  const wrongMixed2 = "Nein, dazu muss der Zähler kleiner als der Nenner sein.";
  const wrongMixed3 = "Nur wenn sich der Bruch vollständig kürzen lässt.";
  const mixedCard = (label: string): OptCard => label === wrongMixed1
    ? oc("Prüfe, ob der Zähler wirklich das Doppelte sein muss.", "Doppelt gefordert", "Der Zähler muss nur größer als der Nenner sein – nicht genau das Doppelte.", "Ein unechter Bruch hat einen Zähler, der größer als der Nenner ist. Darin stecken ganze Ganze.", "Zerlege den Bruch: Wie oft passt der Nenner in den Zähler, was bleibt übrig?", "Der Zähler muss nicht das Doppelte sein.")
    : label === wrongMixed2
      ? oc("Prüfe, welcher Bruch als gemischte Zahl geschrieben wird.", "Echten Bruch gewählt", "Wenn der Zähler kleiner als der Nenner ist, ist der Bruch echt – dann gibt es keine Ganzen zu bündeln.", "Als gemischte Zahl schreibt man unechte Brüche: Der Zähler ist größer als der Nenner.", "Vergleiche Zähler und Nenner: Nur wenn der Zähler größer ist, entstehen Ganze.", "Gesucht ist der unechte Bruch.")
      : oc("Prüfe, ob Kürzen dafür nötig ist.", "Kürzen gefordert", "Ob sich ein Bruch als gemischte Zahl schreiben lässt, hängt nicht vom Kürzen ab.", "Man bündelt so viele Ganze wie möglich; der Rest bleibt als Bruch.", "Zähle, wie oft der Nenner in den Zähler passt.", "Kürzen ist dafür nicht nötig.");
  const mixedStep = step(
    "Kann jeder unechte Bruch als gemischte Zahl geschrieben werden?",
    [choice(rng, rightMixed, [wrongMixed1, wrongMixed2, wrongMixed3], mixedCard)],
    "Zerlege den unechten Bruch in lauter Ganze und einen Rest.",
    `Ein unechter Bruch hat einen Zähler, der größer als der Nenner ist. Darin stecken vollständige Ganze; der Rest bleibt als echter Bruch. Beispiel: ${fs(7, 4)} = 1 ${fs(3, 4)}.`,
    [
      wk("Ganze bündeln", "Der Nenner gibt an, wie viele Teile ein Ganzes hat. So viele Teile werden zu einem Ganzen gebündelt.", `${fs(7, 4)}: 4 Teile = 1 Ganzes, 3 Teile bleiben.`),
      wk("Rest schreiben", "Was nach dem Bündeln übrig bleibt, ist kleiner als ein Ganzes und wird als echter Bruch geschrieben.", `${fs(7, 4)} = 1 ${fs(3, 4)}`),
    ],
  );
  return {
    steps: [step(
      level === 3 ? "Welcher Nenner fehlt? In beide Lücken gehört dieselbe Zahl." : "Ergänze die fehlende Zahl.",
      lines,
      level === 3 ? "Probiere: Ganze · Nenner + Zähler muss den Zähler des unechten Bruchs ergeben." : level === 2 ? "Wie viele Ganze passen in den unechten Bruch?" : "Ganze · Nenner + Zähler = Zähler des unechten Bruchs",
      explain.join("; "),
      undefined,
      retryFirst,
    ), mixedStep],
  };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-bis-ganzes

function bisGanzes(level: Level, rng: Rng): Draft {
  const lines: Content[] = [];
  const explain: string[] = [];
  const workedRows: WorkedLine[] = [];
  const retryRows: string[] = [];
  const used = new Set<string>();
  while (lines.length < 2) {
    const d = randInt(rng, 3, 12);
    const r = pickCoprime(rng, d, 1, d - 1);
    const w = level === 1 ? 0 : level === 2 ? randInt(rng, 1, 5) : randInt(rng, 2, 9);
    const key = `${w}-${r}-${d}`;
    if (used.has(key)) continue;
    used.add(key);
    const missing = d - r;
    if (!retryRows.length) retryRows.push(level === 1
      ? `Ein Ganzes sind ${d} ${DEN_WORD[d]}, vorhanden sind ${r}. Zähle, wie viele Teile bis ${d} fehlen.`
      : `Bei der ersten Angabe: ${ms(w, r, d)}. Ein Ganzes hat ${d} ${DEN_WORD[d]}, der Bruchteil hat ${r}, also fehlen noch Teile bis zum nächsten Ganzen.`);
    const gap = fracGap(missing, d, { num: [mistake(r, "Das ist der Teil, der schon da ist. Wie viel fehlt noch?", "schon-da"), mistake(d, "Alle Teile zusammen wären ein ganzes Ganzes – so viel fehlt nicht.", "ganzes-zu-viel")] });
    if (level === 1) {
      lines.push(text(F(r, d), " + ", gap, " = 1"));
      explain.push(`1 = ${fs(d, d)}: ${fs(r, d)} + ${fs(missing, d)} = 1`);
      workedRows.push(wk("Fehlende Teile bestimmen", `Ein Ganzes sind ${d} ${DEN_WORD[d]}. Von ${d} sind ${r} da.`, `${d} − ${r} = ${missing}`, `${fs(r, d)} + ${fs(missing, d)} = 1`));
    } else if (level === 2) {
      lines.push(text(F(r, d, w), " + ", gap, ` = ${w + 1}`));
      explain.push(`${ms(w, r, d)} + ${fs(missing, d)} = ${w + 1}`);
      workedRows.push(wk("Bis zum nächsten Ganzen ergänzen", `Zum Bruchteil ${fs(r, d)} fehlen ${missing} ${DEN_WORD[d]} bis zum nächsten Ganzen.`, `${fs(d, d)} − ${fs(r, d)} = ${fs(missing, d)}`, `${ms(w, r, d)} + ${fs(missing, d)} = ${w + 1}`));
    } else {
      const N = w * d + r;
      lines.push(text(F(N, d), " + ", gap, " = ", num(w + 1, { mistakes: [mistake(w, `${fs(N, d)} ist schon mehr als ${w}.`, "naechste-zu-klein"), mistake(N, "Gesucht ist die nächste natürliche Zahl.", "naechste-statt-bruch")] })));
      explain.push(`${fs(N, d)} = ${ms(w, r, d)}; bis ${w + 1} fehlen ${fs(missing, d)}`);
      workedRows.push(wk("Nächste natürliche Zahl bestimmen", `Schreibe den Bruch als gemischte Zahl: Bis zur ${w + 1} fehlt der Rest bis zum nächsten Ganzen.`, `${fs(N, d)} = ${ms(w, r, d)}`, `${fs(d, d)} − ${fs(r, d)} = ${fs(missing, d)}`));
    }
  }
  return {
    steps: [step(
      level === 3 ? "Wie viel fehlt bis zur nächsten natürlichen Zahl? Gib auch diese Zahl an." : "Wie viel fehlt bis zum nächsten Ganzen?",
      lines,
      level === 3 ? "Schreibe den Bruch zuerst als gemischte Zahl. Wie viel fehlt dann bis zum nächsten Ganzen?" : "Ein Ganzes sind $\\displaystyle \\frac{\\text{Nenner}}{\\text{Nenner}}$. Wie viele Teile fehlen?",
      explain.join("; "),
      workedRows,
      retryRows.join(" "),
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.2 gemischt-darstellung-pruefen

const MIX_OK = "Stimmt.";
const MIX_WHOLE = "Stimmt nicht: Die Anzahl der Ganzen ist falsch.";
const MIX_PART = "Stimmt nicht: Der Bruchteil ist falsch.";
const MIX_SWAP = "Stimmt nicht: Zähler und Nenner sind vertauscht.";

/** showIf für einen Korrekturschritt: nur zeigen, wenn in Schritt 0 nicht „Stimmt.“ die richtige Wahl war. */
function showIfWrong(first: Step, okLabel: string): { step: number; equals: number[] } {
  const node = first.content.find((item) => item.t === "choice");
  const options = node?.t === "choice" ? node.options : [];
  return { step: 0, equals: options.map((_, index) => index).filter((index) => options[index] !== okLabel) };
}

/** Karten zu den Urteilen (falsch gewählt): beschreiben, was das Kind angenommen hat – nennen nicht das richtige Urteil. */
function mixCard(label: string): OptCard {
  if (label === MIX_OK) return oc(
    "Prüfe noch einmal, ob die Aussage wirklich zum Bild passt.", "Zu schnell bestätigt", "Du hast die Aussage bestätigt, obwohl im Bild etwas nicht zur gemischten Zahl passt.",
    "Die Ganzen zählen die vollen Ganzen. Der Bruchteil beschreibt das letzte, angefangene Ganze.",
    "Zähle die vollen Ganzen und dann die gefärbten und alle Teile des letzten Ganzen. Vergleiche mit der Aussage.", "Im Bild passt etwas nicht zur Aussage.");
  if (label === MIX_WHOLE) return oc(
    "Prüfe noch einmal, wie viele volle Ganze im Bild sind.", "Ganze bezweifelt", "Du hast die Zahl der Ganzen für falsch gehalten, sie passt aber zu den vollen Ganzen im Bild.",
    "Zu den Ganzen zählen nur die vollständig gefärbten Figuren.", "Zähle die vollständig gefärbten Ganzen im Bild.", "Die Zahl der Ganzen passt zum Bild.");
  if (label === MIX_PART) return oc(
    "Prüfe noch einmal Zähler und Nenner des Bruchteils.", "Bruchteil bezweifelt", "Du hast den Bruchteil für falsch gehalten, er passt aber zum letzten Ganzen im Bild.",
    "Im Bruchteil steht oben die Zahl der gefärbten Teile und unten die Zahl aller Teile eines Ganzen.", "Zähle die gefärbten und alle Teile im letzten Ganzen.", "Der Bruchteil passt zum Bild.");
  return oc(
    "Prüfe noch einmal, welche Zahl in der Aussage oben und welche unten steht.", "Vertauschen vermutet", "Du hast angenommen, dass Zähler und Nenner vertauscht sind.",
    "Oben steht, wie viele Teile gefärbt sind, unten, in wie viele Teile ein Ganzes geteilt ist.", "Vergleiche die Zahlen in der Aussage mit den Teilen im Bild.", "Zähler und Nenner stehen richtig.");
}

function mixDarstellung(level: Level, rng: Rng): Draft {
  const d = pick(rng, level === 1 ? [2, 3, 4] : [3, 4, 5, 6, 8]);
  const k = randInt(rng, 1, 3);
  const m = pickCoprime(rng, d, 1, d - 1);
  const name = pick(rng, NAMES);
  // Fehlertypen mischen (Ganze / Bruchteil / vertauscht): jedes Urteil kommt auf jeder Stufe mehrmals vor
  const roll = rng();
  const type: "ok" | "whole" | "part" | "swap" = roll < 0.25 ? "ok"
    : level === 1 ? (roll < 0.62 ? "whole" : "part")
      : level === 2 ? (roll < 0.5 ? "part" : roll < 0.75 ? "whole" : "swap")
        : roll < 0.6 ? "swap" : roll < 0.8 ? "part" : "whole";
  let claim: string;
  let answer: string;
  let why: string;
  if (type === "ok") {
    claim = rng() < 0.3 ? fs(k * d + m, d) : ms(k, m, d);
    answer = MIX_OK;
    why = `${ganze(k)} und ${fs(m, d)}: ${ms(k, m, d)} = ${fs(k * d + m, d)}.`;
  } else if (type === "whole") {
    const wrongK = k + pick(rng, k > 1 ? [-1, 1] : [1]);
    claim = ms(wrongK, m, d);
    answer = MIX_WHOLE;
    const full = k === 1 ? "ein volles Ganzes" : `${k} volle Ganze`;
    why = wrongK > k ? `${name} hat das angefangene Ganze mitgezählt. Es sind nur ${full}.` : `Es sind ${full}.`;
  } else if (type === "part") {
    const wrong = d - m !== m && rng() < 0.6 ? [d - m, d] : [m, d + 1];
    claim = ms(k, wrong[0], wrong[1]);
    answer = MIX_PART;
    why = wrong[0] !== m ? `${name} hat die weißen Teile gezählt. Gefärbt sind ${fs(m, d)}.` : `Jedes Ganze ist in ${d} Teile geteilt, nicht in ${d + 1}.`;
  } else {
    if (m > 1 && rng() < 0.5) {
      claim = `${k} ${d}/${m}`;
      why = `Der Bruchteil ist ${fs(m, d)}: ${m} von ${d} Teilen.`;
    } else {
      claim = fs(d, k * d + m);
      why = `Der unechte Bruch ist ${fs(k * d + m, d)}: Der Nenner ist die Anzahl der Teile eines Ganzen.`;
    }
    answer = MIX_SWAP;
  }
  const picture = mixedPicture(rng, k, m, d);
  const steps = [step(
    `Hat ${name} recht?`,
    [picture, choice(rng, answer, [MIX_OK, MIX_WHOLE, MIX_PART, MIX_SWAP], mixCard)],
    "Zähle die vollen Ganzen. Wie viele Teile hat ein Ganzes, wie viele sind im letzten gefärbt?",
    why,
  )];
  // Korrekturschritt immer vorhanden, aber nur nach „Stimmt nicht …“ gezeigt – sonst verrät die Schrittzahl das Urteil
  steps.push({ ...step(
    "Welche gemischte Zahl zeigt das Bild richtig?",
    [picture, text(mixedGap(k, m, d, { whole: [mistake(k + 1, "Das letzte Ganze ist nicht voll.", "ganze-zu-viele")], num: [mistake(d - m, "Das sind die weißen Teile.", "weisse-gezaehlt")] }))],
    "Volle Ganze vorn, der Bruchteil des letzten Ganzen dahinter.",
    `${ganze(k)} und ${fs(m, d)} → ${ms(k, m, d)}`,
  ), showIf: showIfWrong(steps[0]!, MIX_OK) });
  return { intro: [text(`${name} sagt: „Das Bild zeigt ${claim}.“`)], steps };
}

// ---------------------------------------------------------------------------
// 7.3 erweitern-kuerzen-bild

/** Rechteck in cols Spalten × rows Zeilen, die Spalten `columns` gefärbt; als Kreis: cols Sektoren, jeder in rows Stücke */
function columnsFigure(x: number, cols: number, rows: number, columns: readonly number[], circle = false): FigureItem[] {
  if (circle) {
    const shaded = columns.flatMap((c) => range(c * rows, c * rows + rows - 1));
    return circleParts(x + 2.5, 2.5, 2.2, cols * rows, shaded);
  }
  const shaded: number[] = [];
  for (let r = 0; r < rows; r++) for (const c of columns) shaded.push(r * cols + c);
  return rows === 1 ? rectStrips(x, 0.5, 6, 4, cols, columns) : rectCells(x, 0.5, 6, 4, cols, rows, shaded);
}

/** Karte für eine Kürzungszahl, die Zähler und/oder Nenner nicht ohne Rest teilt (bei „Wähle alle aus“) */
const teilerCard = (x: number, y: number, t: number, row?: number): OptCard => ({
  ...oc(`Prüfe, ob ${t} Zähler und Nenner ohne Rest teilt.`, "Teiler nicht geprüft",
    `Die Zahl ${t} teilt ${x % t !== 0 ? (y % t !== 0 ? `weder ${x} noch ${y}` : `${y}, aber nicht ${x}`) : `${x}, aber nicht ${y}`} ohne Rest.`,
    "Man kann nur mit einer Zahl kürzen, die Zähler und Nenner ohne Rest teilt.", "Teile Zähler und Nenner durch die Zahl und prüfe, ob beide Male kein Rest bleibt.", `${t} teilt nicht beide Zahlen.`),
  ...(row === undefined ? {} : { row }),
});

function kuerzenBild(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const b = randInt(rng, 2, 6);
    const a = pickCoprime(rng, b, 1, b - 1);
    const g = pick(rng, [4, 6, 8].filter((t) => b * t <= 36));
    const M = a * g;
    const N = b * g;
    const options = g === 8 ? [2, 3, 4, 5, 6, 8] : [2, 3, 4, 5, 6];
    const good = options.filter((t) => g % t === 0);
    const picture = fig(7, 5, columnsFigure(0.5, b, g, someParts(rng, b, a)));
    return {
      intro: [text("Im Bild sind ", F(M, N), " gefärbt.")],
      steps: [
        step(
          "Mit welchen Zahlen kannst du kürzen, also die Einteilung vergröbern? Wähle alle aus.",
          [picture, multiChoice(rng, good.map(String), options.filter((t) => !good.includes(t)).map(String), (label) => teilerCard(M, N, Number(label), 1), 1)],
          `Kürzen mit k heißt: Immer k Teile werden zu einem zusammengefasst. Das klappt nur, wenn k den Zähler ${M} und den Nenner ${N} teilt.`,
          `${M} und ${N} sind beide durch ${good.join(", ")} teilbar.`,
          [
            wk("Kürzungszahlen suchen", `Man kann mit einer Zahl kürzen, wenn sie ${M} und ${N} ohne Rest teilt.`),
            wk("Passende Zahlen", `${M} und ${N} sind beide durch ${good.join(", ")} teilbar.`),
          ],
        ),
        step(
          "Kürze so weit wie möglich.",
          [picture, text(F(M, N), " = ", fracGap(a, b, notFullyReduced(M, N)), "   gekürzt mit ", num(g, { mistakes: good.filter((t) => t < g).map((t) => mistake(t, "Mit dieser Zahl kannst du kürzen – aber es geht noch weiter.", "kuerz-teiler-stufe", { row: 0 })) }))],
          `Nimm die größte Zahl, durch die du ${M} und ${N} teilen kannst.`,
          `${fs(M, N)} = ${fs(a, b)} (gekürzt mit ${g})`,
          reduceWorked(M, N, a, b),
        ),
      ],
    };
  }
  const n = randInt(rng, 2, level === 1 ? 8 : 6);
  const m = pickCoprime(rng, n, 1, n - 1);
  const k = level === 1 ? 2 : randInt(rng, 2, 4);
  const circle = rng() < 0.35;
  const columns = rng() < 0.5 ? firstParts(m) : someParts(rng, n, m);
  const coarse = columnsFigure(0.5, n, 1, columns, circle);
  const fine = columnsFigure(8.5, n, k, columns, circle);
  const shift = (items: FigureItem[], dx: number) => items.map((item) => (item.k === "polygon" ? { ...item, points: item.points.map(([x, y]) => [x + dx, y] as Pt) } : item));
  if (level === 1) {
    return {
      intro: [text("Links ist ", F(m, n), " gefärbt. Rechts wurde jedes Teil noch einmal halbiert.")],
      steps: [step(
        "Welcher Bruch ist rechts gefärbt? Mit welcher Zahl wurde erweitert?",
        [fig(15, 5, [...coarse, ...fine]), text(F(m, n), " = ", fracGap(m * k, n * k, { num: [mistake(m, "Zähle die gefärbten Teile im rechten Bild.", "bild-gefaerbt-rechts", { row: 0 })], den: [mistake(n, "Zähle alle Teile im rechten Bild.", "bild-teile-rechts", { row: 0 }), mistake(n + k, "Zähle alle Teile im rechten Bild.", "bild-teile-rechts", { row: 0 })], swapRow: 0 }), "   Erweiterungszahl: ", num(k))],
        "Zähle im rechten Bild alle Teile und die gefärbten Teile. Wie viele kleine Teile hat ein großes?",
        `Aus jedem Teil werden ${k}: ${fs(m, n)} = ${fs(m * k, n * k)}; Zähler und Nenner mal ${k}`,
        [
          wk("Teile im rechten Bild zählen", `Aus jedem Teil des linken Bildes werden ${k} Teile. Im rechten Bild sind ${m * k} von ${n * k} Teilen gefärbt.`),
          wk("Erweitern", `Zähler und Nenner werden mit ${k} multipliziert.`, `${fs(m, n)} = ${fs(m * k, n * k)}`),
        ],
      )],
    };
  }
  return {
    intro: [text("Links ist ", F(m * k, n * k), " gefärbt. Rechts wurden immer gleich viele Teile zu einem zusammengefasst.")],
    steps: [step(
      "Welcher Bruch ist rechts gefärbt? Mit welcher Zahl wurde gekürzt?",
      [fig(15, 5, [...shift(fine, -8), ...shift(coarse, 8)]), text(F(m * k, n * k), " = ", fracGap(m, n, { num: [mistake(m * k, "Zähle die gefärbten Teile im rechten Bild.", "bild-gefaerbt-rechts", { row: 0 })], den: [mistake(n * k, "Zähle alle Teile im rechten Bild.", "bild-teile-rechts", { row: 0 })], swapRow: 0 }), "   Kürzungszahl: ", num(k, { mistakes: [mistake(m * k - m, "Kürzen heißt teilen: Durch welche Zahl teilst du Zähler und Nenner?", "kuerz-zahl-differenz", { row: 1 })] }))],
      "Wie viele kleine Teile stecken in einem großen Teil?",
      `Je ${k} Teile werden zu einem: ${fs(m * k, n * k)} = ${fs(m, n)}; Zähler und Nenner durch ${k}`,
      [
        wk("Teile im rechten Bild zählen", `Je ${k} Teile des linken Bildes bilden einen Teil des rechten Bildes. Rechts sind ${m} von ${n} Teilen gefärbt.`),
        wk("Kürzen", `Zähler und Nenner werden durch ${k} geteilt.`, `${fs(m * k, n * k)} = ${fs(m, n)}`),
      ],
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.3 erweitern-mit-zahl

function expandMistakes(n: number, d: number, k: number) {
  return {
    num: [mistake(n, `Auch den Zähler mit ${k} multiplizieren.`, "erw-zaehler"), mistake(n + k, "Beim Erweitern wird multipliziert, nicht addiert.", "erw-plus")],
    den: [mistake(d, `Auch den Nenner mit ${k} multiplizieren.`, "erw-nenner"), mistake(d + k, "Beim Erweitern wird multipliziert, nicht addiert.", "erw-plus")],
  };
}

function erweiternMitZahl(level: Level, rng: Rng): Draft {
  const rows: [number, number, number][] = [];
  while (rows.length < 3) {
    const d = level === 3 ? randInt(rng, 10, 25) : randInt(rng, 2, level === 1 ? 10 : 12);
    const n = pickCoprime(rng, d, 1, d - 1);
    const k = level === 1 ? randInt(rng, 2, 5) : level === 2 ? randInt(rng, 6, 10) : randInt(rng, 11, 20);
    if (level === 3 && d * k > 300) continue;
    if (!rows.some(([a, b]) => a === n && b === d)) rows.push([n, d, k]);
  }
  const table: Content = {
    t: "table",
    head: [["Bruch"], ["erweitert mit"], ["erweiterter Bruch"]],
    rows: rows.map(([n, d, k]): Inline[][] => [[F(n, d)], [String(k)], [fracGap(n * k, d * k, expandMistakes(n, d, k))]]),
  };
  const tableStep = step(
    "Erweitere die Brüche.",
    [table],
    "Erweitern: Zähler und Nenner mit derselben Zahl multiplizieren.",
    rows.map(([n, d, k]) => `$\\displaystyle \\frac{${n}}{${d}} = \\frac{${n} \\cdot ${k}}{${d} \\cdot ${k}} = \\frac{${n * k}}{${d * k}}$`).join("; "),
    undefined,
    `Erste Zeile: ${rows[0][0]} · ${rows[0][2]}. Danach ${rows[0][1]} · ${rows[0][2]} rechnen.`,
  );
  const [n, d, k] = rows[0];
  const rightWhy = "Zähler und Nenner werden mit derselben Zahl multipliziert: Die Einteilung wird feiner, der gefärbte Anteil bleibt gleich groß.";
  const wrongWhy = "Weil der Nenner die Größe der Teile nicht verändert.";
  const wrongMore = "Weil beide Zahlen größer werden und der Bruch damit mehr Anteil zeigt.";
  const wrongNenner = "Weil man beim Erweitern nur den Nenner beachten muss.";
  const whyCard = (label: string): OptCard => label === wrongWhy
    ? oc("Prüfe, was mit den Teilen beim Erweitern passiert.", "Nenner allein betrachtet", "Du hast nur den Nenner betrachtet. Die Teile werden feiner, aber es werden auch entsprechend mehr.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Vergleiche die Anzahl der gefärbten Teile vor und nach dem Erweitern.", "Der Nenner allein erklärt es nicht.")
    : label === wrongMore
      ? oc("Prüfe, ob wirklich mehr gefärbt wird.", "Mehr Anteil angenommen", "Größere Zahlen im Bruch bedeuten nicht, dass der Anteil wächst.", "Die gefärbte Fläche bleibt beim Erweitern gleich groß, nur die Einteilung wird feiner.", "Stelle beide Brüche nebeneinander und vergleiche die gefärbte Fläche.", "Der Anteil bleibt gleich groß.")
      : oc("Prüfe, ob der Zähler wirklich ausgelassen werden darf.", "Zähler ausgelassen", "Der Zähler muss genauso multipliziert werden wie der Nenner.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Multipliziere auch den Zähler mit der Erweiterungszahl.", "Zähler und Nenner werden gemeinsam geändert.");
  const whyStep = step(
    "Warum bleibt der Wert des Bruchs beim Erweitern gleich?",
    [choice(rng, rightWhy, [wrongWhy, wrongMore, wrongNenner], whyCard)],
    `Beim Erweitern von ${fs(n, d)} mit ${k}: Was passiert mit der Anzahl und der Größe der Teile? Was folgt daraus für die gefärbte Fläche?`,
    `Aus jedem der ${n} gefärbten Teile werden ${k}: ${n} · ${k} = ${n * k}. Aus jedem der ${d} Teile werden ebenfalls ${k}: ${d} · ${k} = ${d * k}. Der gefärbte Anteil bleibt gleich: ${fs(n, d)} = ${fs(n * k, d * k)}.`,
    [
      wk("Teile vergleichen", `Aus jedem Teil werden ${k} kleinere Teile. Die gefärbte Fläche bleibt zusammen gleich groß.`, `${fs(n, d)} → ${fs(n * k, d * k)}`),
      wk("Anteil prüfen", "Weil Zähler und Nenner mit derselben Zahl multipliziert werden, ist der Anteil am Ganzen unverändert.", `${fs(n, d)} = ${fs(n * k, d * k)}`),
    ],
  );
  if (level > 1) return { steps: [tableStep, whyStep] };
  return {
    steps: [
      step(
        `Erweitere ${fs(n, d)} mit ${k}.`,
        // ein Bruch mit Lücken statt „Zähler: … Nenner: …“; keyAs = frühere Darstellung (Fingerabdruck bleibt gleich)
        [{
          ...mathOf`\frac{${n}}{${d}} = \frac{${n} \cdot ${k}}{${d} \cdot ${k}} = \frac{${num(n * k, { mistakes: [mistake(n + k, "Multipliziere, nicht addieren.", "erw-plus")] })}}{${num(d * k, { mistakes: [mistake(d + k, "Multipliziere, nicht addieren.", "erw-plus")] })}}`,
          keyAs: [text("Zähler: ", `${n} · ${k} = `, num(n * k), "   Nenner: ", `${d} · ${k} = `, num(d * k))],
        }],
        "Zähler und Nenner werden mit derselben Zahl multipliziert.",
        `$\\displaystyle \\frac{${n}}{${d}} = \\frac{${n} \\cdot ${k}}{${d} \\cdot ${k}} = \\frac{${n * k}}{${d * k}}$`,
        undefined,
        `Rechne zuerst ${n} · ${k}. Multipliziere dann den Nenner ${d} mit ${k}.`,
      ),
      tableStep,
      whyStep,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.3 kuerzen-mit-zahl

function shrinkMistakes(n: number, d: number, k: number) {
  return {
    num: [mistake(n, `Auch den Zähler durch ${k} teilen.`, "kuerz-zaehler"), mistake(n - k, "Beim Kürzen wird geteilt, nicht subtrahiert.", "kuerz-minus")],
    den: [mistake(d, `Auch den Nenner durch ${k} teilen.`, "kuerz-nenner"), mistake(d - k, "Beim Kürzen wird geteilt, nicht subtrahiert.", "kuerz-minus")],
  };
}

function kuerzenMitZahl(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const rows: [number, number, number][] = [];
    while (rows.length < 3) {
      const k = level === 1 ? pick(rng, [2, 5]) : pick(rng, [3, 4, 9]);
      const d = randInt(rng, 2, level === 1 ? 12 : 10);
      const n = randInt(rng, 1, d - 1);
      if (!rows.some(([a, b]) => a === n * k && b === d * k)) rows.push([n * k, d * k, k]);
    }
    return {
      steps: [step(
        "Kürze die Brüche mit der angegebenen Zahl.",
        [{ t: "table", head: [["Bruch"], ["gekürzt mit"], ["gekürzter Bruch"]], rows: rows.map(([n, d, k]): Inline[][] => [[F(n, d)], [String(k)], [fracGap(n / k, d / k, shrinkMistakes(n, d, k))]]) }],
        "Kürzen: Zähler und Nenner durch dieselbe Zahl teilen.",
        rows.map(([n, d, k]) => `${fs(n, d)} = ${fs(n / k, d / k)} (durch ${k})`).join("; "),
        rows.map(([n, d, k]) => wk(`Kürzen mit ${k}`, `Teile Zähler und Nenner durch ${k}.`, `${n} : ${k} = ${n / k}`, `${d} : ${k} = ${d / k}`, `${fs(n, d)} = ${fs(n / k, d / k)}`)),
        `Erste Zeile: Teile ${rows[0][0]} durch ${rows[0][2]}. Teile danach ${rows[0][1]} durch ${rows[0][2]}.`,
      )],
    };
  }
  const options = [2, 3, 4, 5, 6, 9, 10];
  for (let attempt = 0; attempt < 100; attempt++) {
    const g = pick(rng, [6, 12, 18, 20, 30, 36]);
    const b = randInt(rng, 2, 7);
    const a = pickCoprime(rng, b, 1, b - 1);
    const X = a * g;
    const Y = b * g;
    if (Y > 150) continue;
    const good = options.filter((t) => g % t === 0);
    const bad = options.filter((t) => g % t !== 0);
    if (good.length < 2 || bad.length < 2) continue;
    const show = sample(rng, good, Math.min(3, good.length)).sort((p, q) => p - q);
    return {
      steps: [
        step(
          "Mit welchen Zahlen kannst du den Bruch kürzen? Wähle alle aus.",
          [text(F(X, Y)), multiChoice(rng, good.map(String), bad.map(String), (label) => teilerCard(X, Y, Number(label), options.indexOf(Number(label))))],
          "Eine Kürzungszahl muss den Zähler UND den Nenner ohne Rest teilen.",
          options.map((t) => `${t}: ${g % t === 0 ? "geht" : "geht nicht"}`).join("; "),
          options.map((t) => (g % t === 0
            ? wk(`Kürzen mit ${t}`, `${t} teilt Zähler und Nenner ohne Rest.`, `${X} : ${t} = ${X / t}`, `${Y} : ${t} = ${Y / t}`)
            : wk(`Kürzen mit ${t}`, `${t} teilt ${X % t !== 0 ? (Y % t !== 0 ? "weder den Zähler noch den Nenner" : "den Zähler nicht") : "den Nenner nicht"} ohne Rest.`))),
        ),
        step(
          `Kürze ${fs(X, Y)} mit den angegebenen Zahlen.`,
          [{ t: "table", head: [["gekürzt mit"], ["Ergebnis"]], rows: show.map((k): Inline[][] => [[String(k)], [fracGap(X / k, Y / k, shrinkMistakes(X, Y, k))]]) }],
          "Teile Zähler und Nenner durch die Kürzungszahl.",
          show.map((k) => `${fs(X, Y)} = ${fs(X / k, Y / k)} (durch ${k})`).join("; "),
          show.map((k) => wk(`Kürzen mit ${k}`, `Teile Zähler und Nenner durch ${k}.`, `${X} : ${k} = ${X / k}`, `${Y} : ${k} = ${Y / k}`, `${fs(X, Y)} = ${fs(X / k, Y / k)}`)),
          `Teile zuerst ${X} durch ${show[0]}. Teile danach ${Y} durch ${show[0]}.`,
        ),
      ],
    };
  }
  return kuerzenMitZahl(2, rng);
}

// ---------------------------------------------------------------------------
// 7.3 kuerzen-vollstaendig

function kuerzenVollstaendig(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    const b = randInt(rng, 2, 12);
    const a = pickCoprime(rng, b, 1, b - 1);
    const g = level === 1 ? pick(rng, [2, 3, 5, 7]) : level === 2 ? pick(rng, [4, 6, 8, 9, 10, 12, 14, 15, 16, 18]) : randInt(rng, 12, 75);
    const X = a * g;
    const Y = b * g;
    if (level === 3 && (Y < 100 || Y > 999 || X < 100 || divisorsAbove1(g).length < 3)) continue;
    if (level === 2 && Y > 150) continue;
    const nr = notFullyReduced(X, Y);
    if (level === 1) {
      return {
        steps: [
          step(
            `Durch welche Zahl kannst du Zähler und Nenner von ${fs(X, Y)} teilen?`,
            [text(F(X, Y), ":  Zähler und Nenner durch ", num(g, { mistakes: [mistake(X, "Der Nenner muss auch durch die Zahl teilbar sein.", "kuerz-zahl-teilt-nicht")] }))],
            `Probiere die Teiler von ${X} größer als 1 durch: Welcher teilt auch ${Y}?`,
            `${X} = ${a} · ${g}; ${Y} = ${b} · ${g}`,
            [
              wk("Teiler ausprobieren", "Probiere die Zahlen 2, 3, 5 und 7 aus. Der richtige Teiler teilt Zähler und Nenner ohne Rest."),
              wk("Zerlegen", `Sowohl ${X} als auch ${Y} sind durch ${g} teilbar.`, `${X} = ${a} · ${g}`, `${Y} = ${b} · ${g}`),
            ],
          ),
          step("Kürze vollständig.", [text(F(X, Y), " = ", fracGap(a, b, nr))], `Verwende den gemeinsamen Teiler aus dem ersten Schritt: Teile Zähler und Nenner damit.`, `${fs(X, Y)} = ${fs(a, b)} (gekürzt mit ${g})`, reduceWorked(X, Y, a, b)),
        ],
      };
    }
    return {
      steps: [step(
        "Kürze vollständig. Gib auch an, mit welcher Zahl du insgesamt gekürzt hast.",
        [text(F(X, Y), " = ", fracGap(a, b, nr), "   gekürzt mit ", num(g, { mistakes: divisorsAbove1(g).filter((t) => t < g).map((t) => mistake(t, "Damit kannst du kürzen – aber danach geht es noch weiter.", "kuerz-teiler-stufe", { row: 0 })) }))],
        level === 3 ? `Suche den größten gemeinsamen Teiler von ${X} und ${Y}. Oder kürze in mehreren Schritten und multipliziere die Kürzungszahlen.` : "Kürze schrittweise, bis Zähler und Nenner keinen gemeinsamen Teiler mehr haben.",
        `${fs(X, Y)} = ${fs(a, b)} (größter gemeinsamer Teiler ${g})`,
        reduceWorked(X, Y, a, b),
      )],
    };
  }
  return kuerzenVollstaendig(level, rng);
}

// ---------------------------------------------------------------------------
// 7.3 erweitern-kuerzen-zielnenner

function zielnenner(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const T = level === 1 ? pick(rng, [24, 24, 12, 36]) : 100;
    const rows: [number, number][] = [];
    while (rows.length < 2) {
      const d = pick(rng, divisorsAbove1(T).filter((t) => t < T && t <= (level === 1 ? 12 : 50)));
      const n = pickCoprime(rng, d, 1, d - 1);
      if (!rows.some(([a, b]) => a === n && b === d)) rows.push([n, d]);
    }
    const [n0, d0] = rows[0];
    const rightT = "Zähler und Nenner werden mit derselben Zahl multipliziert: Die Teile werden feiner, der Anteil bleibt gleich groß.";
    const wrongT1 = "Weil der größere Nenner den Wert des Bruchs nicht beeinflusst.";
    const wrongT2 = "Weil auch der Zähler größer wird und der Bruch deshalb mehr Anteil zeigt.";
    const wrongT3 = "Weil man den erweiterten Bruch später wieder kürzen kann.";
    const whyCardT = (label: string): OptCard => label === wrongT1
      ? oc("Prüfe, was mit den Teilen passiert.", "Nenner allein betrachtet", "Du hast nur den Nenner betrachtet. Mit dem Nenner werden auch die Teile kleiner.", "Erweitern heißt: Zähler und Nenner mit derselben Zahl multiplizieren.", "Vergleiche die Anzahl der Teile vor und nach dem Erweitern.", "Zähler und Nenner ändern sich gemeinsam.")
      : label === wrongT2
        ? oc("Prüfe, ob wirklich mehr Anteil gefärbt wird.", "Mehr Anteil angenommen", "Größere Zahlen im Bruch bedeuten nicht automatisch einen größeren Anteil.", "Der Anteil am Ganzen bleibt beim Erweitern gleich.", "Stelle beide Brüche bildlich nebeneinander.", "Der Anteil bleibt gleich groß.")
        : oc("Prüfe, ob das der Grund ist.", "Kürzen als Grund", "Das Kürzen stellt nur eine andere Schreibweise her; der Grund liegt im Erweitern selbst.", "Beim Erweitern werden Zähler und Nenner mit derselben Zahl multipliziert.", "Erkläre mit den Teilen, warum der Anteil gleich bleibt.", "Das spätere Kürzen erklärt den Wert nicht.");
    const whyStepT = step(
      "Beim Erweitern wird der Nenner größer, der Bruch bleibt trotzdem gleich groß. Warum?",
      [choice(rng, rightT, [wrongT1, wrongT2, wrongT3], whyCardT)],
      `Vergleiche die Teile bei Nenner ${d0} und bei Nenner ${T}: Werden sie größer oder kleiner?`,
      `Der Nenner ${d0} wird mit ${T / d0} multipliziert, der Zähler ${n0} ebenfalls: ${fs(n0, d0)} = ${fs(n0 * (T / d0), T)}. Die Teile werden feiner, der Anteil bleibt gleich.`,
      [
        wk("Teile feiner", `Aus jedem Teil werden ${T / d0} Teile – die Einteilung wird feiner.`, `${fs(n0, d0)} → ${fs(n0 * (T / d0), T)}`),
        wk("Anteil gleich", "Weil Zähler und Nenner mit derselben Zahl multipliziert werden, bleibt der Anteil am Ganzen gleich.", `${fs(n0, d0)} = ${fs(n0 * (T / d0), T)}`),
      ],
    );
    return {
      steps: [step(
        `Erweitere so, dass der Nenner ${T} ist. Gib die Erweiterungszahl an.`,
        rows.map(([n, d]) => text(F(n, d), " = ", F(num(n * (T / d), { mistakes: [mistake(n, "Du musst auch den Zähler erweitern.", "erw-zaehler"), mistake(n + T - d, "Erweitern heißt multiplizieren, nicht addieren.", "erw-plus")] }), T), "   Erweiterungszahl: ", num(T / d, { mistakes: [mistake(T - d, "Mit welcher Zahl musst du den Nenner multiplizieren?", "erw-zahl-differenz")] }))),
        `Mit welcher Zahl musst du den Nenner multiplizieren, um ${T} zu erhalten?`,
        rows.map(([n, d]) => `${d} · ${T / d} = ${T}; ${fs(n, d)} = ${fs(n * (T / d), T)}`).join("; "),
        rows.map(([n, d]) => wk("Erweiterungszahl bestimmen", `Der Nenner ${d} wird mit ${T / d} multipliziert, um ${T} zu erhalten. Multipliziere den Zähler mit derselben Zahl.`, `${d} · ${T / d} = ${T}`, `${fs(n, d)} = ${fs(n * (T / d), T)}`)),
        `Beim ersten Bruch: Teile den Zielnenner ${T} durch ${d0}. Mit dieser Zahl erweiterst du dann den Zähler.`,
      ), whyStepT],
    };
  }
  const rows: [number, number, number][] = [];
  while (rows.length < 2) {
    const t = randInt(rng, 2, 8);
    const a = pickCoprime(rng, t, 1, t - 1);
    const g = randInt(rng, 3, 15);
    if (rows.some(([x, y]) => x === a * g && y === t * g)) continue;
    rows.push([a * g, t * g, t]);
  }
  const [X0, Y0, t0] = rows[0];
  const rightK = "Zähler und Nenner werden durch dieselbe Zahl geteilt: Die Teile werden größer, aber es werden entsprechend weniger.";
  const wrongK1 = "Weil Zähler und Nenner beide kleiner werden und der Bruch deshalb weniger Anteil zeigt.";
  const wrongK2 = "Weil der Nenner die Größe des Bruchs allein bestimmt.";
  const wrongK3 = "Weil man jeden Bruch beliebig oft kürzen darf.";
  const whyCardK = (label: string): OptCard => label === wrongK1
    ? oc("Prüfe, ob der Anteil wirklich kleiner wird.", "Weniger Anteil angenommen", "Kleinere Zahlen im Bruch bedeuten nicht, dass der Anteil sinkt.", "Beim Kürzen bleibt der Anteil am Ganzen gleich groß.", "Vergleiche die gefärbte Fläche vor und nach dem Kürzen.", "Der Anteil bleibt gleich groß.")
    : label === wrongK2
      ? oc("Prüfe, ob der Nenner allein entscheidet.", "Nenner allein betrachtet", "Der Nenner allein bestimmt den Wert nicht.", "Beim Kürzen werden Zähler und Nenner durch dieselbe Zahl geteilt.", "Achte darauf, dass Zähler und Nenner gleich behandelt werden.", "Zähler und Nenner gehören zusammen.")
      : oc("Prüfe, ob man beliebig kürzen darf.", "Kürzen ohne Grenze", "Kürzen ist nur möglich, solange beide Zahlen einen gemeinsamen Teiler haben.", "Gekürzt wird mit einem gemeinsamen Teiler von Zähler und Nenner.", "Prüfe, ob Zähler und Nenner durch dieselbe Zahl teilbar sind.", "Nicht jede Zahl lässt sich kürzen.");
  const whyStepK = step(
    "Beim Kürzen wird der Nenner kleiner, der Bruch bleibt trotzdem gleich groß. Warum?",
    [choice(rng, rightK, [wrongK1, wrongK2, wrongK3], whyCardK)],
    `Der Nenner sinkt von ${Y0} auf ${t0}. Was passiert dabei mit der Größe jedes gefärbten Teils?`,
    `Der Nenner ${Y0} wird durch ${Y0 / t0} geteilt, der Zähler ${X0} ebenfalls: ${fs(X0, Y0)} = ${fs(X0 / (Y0 / t0), t0)}. Die Teile werden größer, ihre Anzahl kleiner – der Anteil bleibt gleich.`,
    [
      wk("Teile zusammenfassen", `Je ${Y0 / t0} Teile werden zu einem größeren Teil zusammengefasst.`, `${fs(X0, Y0)} → ${fs(X0 / (Y0 / t0), t0)}`),
      wk("Anteil gleich", "Weil Zähler und Nenner durch dieselbe Zahl geteilt werden, bleibt der Anteil am Ganzen gleich.", `${fs(X0, Y0)} = ${fs(X0 / (Y0 / t0), t0)}`),
    ],
  );
  return {
    steps: [step(
      "Kürze so, dass der Nenner die angegebene Zahl ist. Gib die Kürzungszahl an.",
      rows.map(([X, Y, t]) => text(F(X, Y), " = ", F(num(X / (Y / t), { mistakes: [mistake(X, "Du musst auch den Zähler kürzen.", "kuerz-zaehler"), mistake(X - (Y - t), "Kürzen heißt teilen, nicht subtrahieren.", "kuerz-minus")] }), t), "   Kürzungszahl: ", num(Y / t, { mistakes: [mistake(Y - t, "Durch welche Zahl musst du den Nenner teilen?", "kuerz-zahl-differenz")] }))),
      "Durch welche Zahl musst du den Nenner teilen, um den neuen Nenner zu erhalten?",
      rows.map(([X, Y, t]) => `${Y} : ${Y / t} = ${t}; ${fs(X, Y)} = ${fs(X / (Y / t), t)}`).join("; "),
      rows.map(([X, Y, t]) => wk("Kürzungszahl bestimmen", `Der Nenner ${Y} wird durch ${Y / t} geteilt, um ${t} zu erhalten. Teile den Zähler durch dieselbe Zahl.`, `${Y} : ${Y / t} = ${t}`, `${fs(X, Y)} = ${fs(X / (Y / t), t)}`)),
      `Beim ersten Bruch: Teile den Nenner ${rows[0][1]} durch ${rows[0][2]}. Mit dieser Zahl kürzt du dann den Zähler.`,
    ), whyStepK],
  };
}

// ---------------------------------------------------------------------------
// 7.3 erweitern-kuerzen-luecken

function kuerzenLuecken(level: Level, rng: Rng): Draft {
  const b = randInt(rng, 2, level === 3 ? 9 : 7);
  const a = pickCoprime(rng, b, 1, b - 1);
  const ks = sample(rng, range(2, level === 3 ? 12 : 9), 3).sort((p, q) => p - q);
  const numGap = (k: number, row: number) => num(a * k, { mistakes: [mistake(a, "Erweitere auch den Zähler.", "erw-zaehler", { row }), mistake(a + (b * k - b), "Erweitern heißt multiplizieren, nicht addieren.", "erw-plus", { row })] });
  const denGap = (k: number, row: number) => num(b * k, { mistakes: [mistake(b, "Erweitere auch den Nenner.", "erw-nenner", { row }), mistake(b + (a * k - a), "Erweitern heißt multiplizieren, nicht addieren.", "erw-plus", { row })] });
  const parts: Inline[] = [];
  const add = (f: Inline) => { if (parts.length) parts.push(" = "); parts.push(f); };
  let explanation = [fs(a, b), ...ks.map((k) => `${fs(a * k, b * k)} (mal ${k})`)].join(" = ");
  const expand = (k: number): WorkedLine => wk(`Mit ${k} erweitern`, `Multipliziere Zähler und Nenner mit ${k}.`, `${fs(a, b)} = ${fs(a * k, b * k)}`);
  let worked: WorkedLine[];
  if (level === 1) {
    add(F(a, b));
    ks.forEach((k, i) => add(F(numGap(k, i), b * k)));
    worked = ks.map(expand);
  } else if (level === 2) {
    add(F(a, b));
    ks.forEach((k, i) => add(F(a * k, denGap(k, i))));
    worked = ks.map(expand);
  } else {
    const g = pick(rng, range(5, 15).filter((t) => t !== ks[0] && t !== ks[2]));
    explanation = `${fs(a * g, b * g)} = ${fs(a, b)} (gekürzt mit ${g}) = ${fs(a * ks[0], b * ks[0])} (mal ${ks[0]}) = ${fs(a * ks[2], b * ks[2])} (mal ${ks[2]})`;
    add(F(a * g, b * g));
    add(F(num(a, { mistakes: notFullyReduced(a * g, b * g).num.map((item) => ({ ...item, row: 0 })) }), b));
    add(F(a * ks[0], denGap(ks[0], 1)));
    add(F(numGap(ks[2], 2), b * ks[2]));
    worked = [
      wk("Vollständig kürzen", `${a * g} und ${b * g} sind beide durch ${g} teilbar, danach geht es nicht weiter.`, `${fs(a * g, b * g)} = ${fs(a, b)}`),
      expand(ks[0]),
      expand(ks[2]),
    ];
  }
  const k0 = ks[0];
  const f1 = k0;
  const f2 = f1 === 3 ? 5 : 3;
  const f3 = f1 === 4 ? 6 : 4;
  const wrongEq = `$\\frac{${a * f1}}{${b * f1}} = \\frac{${a * f1 + 1}}{${b * f1}}$`;
  const rightEq1 = `$\\frac{${a}}{${b}} = \\frac{${a * f1}}{${b * f1}}$`;
  const rightEq2 = `$\\frac{${a * f2}}{${b * f2}} = \\frac{${a}}{${b}}$`;
  const rightEq3 = `$\\frac{${a}}{${b}} = \\frac{${a * f3}}{${b * f3}}$`;
  const findStep = step(
    "Eine der vier Gleichungen ist falsch. Welche?",
    [choice(rng, wrongEq, [rightEq1, rightEq2, rightEq3], () => oc(
      "Prüfe, ob beide Seiten dieser Gleichung gleichwertig sind.",
      "Gleichwertige Gleichung gewählt",
      "Bei dieser Gleichung entstehen beide Seiten durch Erweitern oder Kürzen mit derselben Zahl – sie ist gleichwertig.",
      "Gleichwertige Brüche entstehen durch Erweitern oder Kürzen mit derselben Zahl.",
      "Prüfe bei der noch übrigen Gleichung, ob Zähler und Nenner gleich behandelt wurden.",
      "Diese Gleichung stimmt.",
    ))],
    "Prüfe bei jeder Gleichung, ob Zähler und Nenner gleich behandelt wurden.",
    `Falsch ist ${wrongEq}: Dort wurde nur der Zähler um 1 verändert, der Nenner aber nicht.`,
    [
      wk("Gleichwertige Brüche", "Beim Erweitern und Kürzen werden Zähler und Nenner mit derselben Zahl multipliziert oder durch dieselbe Zahl geteilt.", rightEq1, rightEq2),
      wk("Falsche Gleichung", "In der falschen Gleichung wurde der Zähler um 1 verändert, der Nenner aber nicht. Die beiden Seiten sind nicht gleichwertig.", wrongEq),
    ],
  );
  return {
    steps: [step(
      "Ergänze die fehlenden Zahlen. Alle Brüche sind gleichwertig.",
      [text(...parts)],
      level === 1 ? "Mit welcher Zahl wurde der Nenner multipliziert? Genauso den Zähler." : level === 2 ? "Mit welcher Zahl wurde der Zähler multipliziert? Genauso den Nenner." : "Kürze zuerst den ersten Bruch vollständig. Erweitere dann weiter.",
      explanation,
      worked,
      level === 1
        ? `Der Nenner ${b * ks[0]} steht schon da. Teile ihn durch ${b}, dann kennst du die Zahl zum Erweitern.`
        : level === 2
          ? `Der Zähler ${a * ks[0]} entsteht aus ${a} mal ${ks[0]}. Multipliziere den Nenner ${b} mit derselben Zahl.`
          : undefined,
    ), findStep],
  };
}

// ---------------------------------------------------------------------------
// 7.3 erweitern-gleichwertig-pruefen

function gleichwertigPruefen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [a, b] = pick(rng, [[1, 2], [1, 2], [1, 3], [1, 3], [2, 3], [1, 4], [3, 4]]);
    const good = sample(rng, range(2, 10), 3).map((k) => fs(a * k, b * k));
    type Bad = { label: string; kind: "add" | "nenner" | "zaehler" | "sonst" };
    const badPool: Bad[] = range(2, 8).flatMap((k): Bad[] => [
      { label: fs(a + k, b + k), kind: "add" }, { label: fs(a * k, b * k + 1), kind: "nenner" },
      { label: fs(a * k + 1, b * k), kind: "zaehler" }, { label: fs(b * k, a * k * 3 + 1), kind: "sonst" },
    ]).filter(({ label }) => {
      const [x, y] = label.split("/").map(Number);
      return x < y && cmpFrac(x, y, a, b) !== 0;
    });
    const seen = new Set<string>();
    const uniqueBad = badPool.filter(({ label }) => (seen.has(label) ? false : (seen.add(label), true)));
    const bad = sample(rng, uniqueBad, 3);
    const badCard = (label: string): OptCard => {
      const kind = bad.find((item) => item.label === label)?.kind ?? "sonst";
      const rule = "Erweitern heißt: Zähler und Nenner werden mit derselben Zahl multipliziert.";
      const next = `Suche die Zahl, mit der der Nenner ${b} multipliziert wurde, und prüfe, ob der Zähler ${a} mit derselben Zahl multipliziert wurde.`;
      if (kind === "add") return { ...oc("Prüfe, ob Zähler und Nenner mit derselben Zahl multipliziert wurden.", "Addiert statt erweitert", `Bei ${label} wurde zu Zähler und Nenner dieselbe Zahl addiert.`, rule, next, `${label} entsteht durch Addieren, nicht durch Erweitern.`), row: 1 };
      if (kind === "nenner") return { ...oc("Prüfe, ob Zähler und Nenner mit derselben Zahl multipliziert wurden.", "Nenner verschoben", `Bei ${label} ist der Nenner nicht ein Vielfaches von ${b} – Zähler und Nenner gehören nicht zu derselben Erweiterung.`, rule, next, `${label} ist nicht durch Erweitern entstanden.`), row: 1 };
      if (kind === "zaehler") return { ...oc("Prüfe, ob Zähler und Nenner mit derselben Zahl multipliziert wurden.", "Zähler verschoben", `Bei ${label} ist der Zähler nicht ein Vielfaches von ${a} – Zähler und Nenner gehören nicht zu derselben Erweiterung.`, rule, next, `${label} ist nicht durch Erweitern entstanden.`), row: 1 };
      return { ...oc("Prüfe, ob Zähler und Nenner mit derselben Zahl multipliziert wurden.", "Nicht erweitert", `${label} geht nicht durch Erweitern aus ${fs(a, b)} hervor.`, rule, next, `${label} ist nicht durch Erweitern entstanden.`), row: 1 };
    };
    return {
      steps: [step(
        `Welche Brüche sind gleichwertig zu ${fs(a, b)}? Wähle alle aus.`,
        [multiChoice(rng, good, bad.map((item) => item.label), badCard, 0)],
        `Kannst du ${fs(a, b)} so erweitern, dass der Bruch herauskommt? Zähler und Nenner müssen mit derselben Zahl multipliziert sein.`,
        `Gleichwertig: ${good.join(", ")} (erweitert). Nicht: ${bad.map((item) => item.label).join(", ")}`,
        [
          wk("Gleichwertige Brüche", `Diese Brüche entstehen aus ${fs(a, b)}, indem man Zähler und Nenner mit derselben Zahl multipliziert.`, ...good.map((label) => `${fs(a, b)} = ${label}`)),
          wk("Nicht gleichwertig", "Bei diesen Brüchen wurde nicht mit derselben Zahl erweitert.", ...bad.map((item) => `${fs(a, b)} ≠ ${item.label}`)),
        ],
      )],
    };
  }
  if (level === 2) {
    const rows: { a: [number, number]; b: [number, number]; eq: boolean; kind: string; base: [number, number]; k: number }[] = [];
    const kinds = shuffle(rng, ["eq", "eq", "add", pick(rng, ["near", "eq", "add"])]);
    for (const kind of kinds) {
      for (let guard = 0; guard < 50; guard++) {
        const d = randInt(rng, 2, 9);
        const n = pickCoprime(rng, d, 1, d - 1);
        const k = randInt(rng, 2, 6);
        const j = randInt(rng, 2, 6);
        let left: [number, number] = [n * j, d * j];
        let right: [number, number];
        if (kind === "eq") right = [n * k, d * k];
        else if (kind === "add") { left = [n, d]; right = [n + k, d + k]; }
        else right = [n * k + 1, d * k];
        if (k === j && kind === "eq") continue;
        const eq = cmpFrac(...left, ...right) === 0;
        if (eq !== (kind === "eq")) continue;
        rows.push({ a: left, b: right, eq, kind, base: [n, d], k });
        break;
      }
    }
    const rowWorked = (row: (typeof rows)[number]): WorkedLine => row.eq
      ? wk("Beide Brüche kürzen", "Beide Brüche lassen sich auf denselben Bruch kürzen.", `${fs(...row.a)} = ${fs(...row.base)}`, `${fs(...row.b)} = ${fs(...row.base)}`)
      : row.kind === "add"
        ? wk("Erweitern prüfen", `${fs(...row.b)} entsteht aus ${fs(...row.base)} durch Addieren von ${row.k}, nicht durch Erweitern.`, `${fs(...row.b)} ≠ ${fs(...row.base)}`)
        : wk("Beide Brüche kürzen", `${fs(...row.b)} lässt sich nicht auf ${fs(...row.base)} kürzen.`, `${fs(...row.a)} = ${fs(...row.base)}`, `${fs(...row.b)} ≠ ${fs(...row.base)}`);
    return {
      steps: [step(
        "Sind die Brüche gleichwertig? Setze = oder ≠ ein.",
        rows.map((row) => text(F(...row.a), " ", sel(["=", "≠"], row.eq ? 0 : 1, (label) => (label === "="
          ? oc("Prüfe noch einmal, ob die Brüche wirklich gleichwertig sind.", row.kind === "add" ? "Addiert statt erweitert" : "Fast gleich", row.kind === "add"
            ? "Zu Zähler und Nenner wurde dieselbe Zahl addiert. Das ist kein Erweitern."
            : "Der Zähler passt fast, aber Zähler und Nenner gehen nicht aus derselben Erweiterung hervor.",
          "Gleichwertig sind Brüche, die man durch Erweitern und Kürzen ineinander umformen kann. Addieren dieselbe Zahl zu Zähler und Nenner ändert den Wert.",
          "Kürze beide Brüche vollständig und vergleiche das Ergebnis.", "Die Brüche sind nicht gleichwertig.")
          : oc("Kürze beide Brüche noch einmal vollständig.", "Gleichwertigkeit übersehen", "Du hast angenommen, dass sich die Brüche nicht ineinander umformen lassen.",
            "Zwei Brüche sind gleichwertig, wenn sie vollständig gekürzt denselben Bruch ergeben.", "Kürze beide Brüche vollständig und vergleiche das Ergebnis.", "Beide Brüche lassen sich auf denselben Bruch kürzen."))), " ", F(...row.b))),
        "Kürze beide Brüche vollständig und vergleiche. Achtung: Zu Zähler und Nenner dieselbe Zahl addieren ist kein Erweitern!",
        rows.map((row) => `${fs(...row.a)} ${row.eq ? "=" : "≠"} ${fs(...row.b)}`).join("; "),
        rows.map(rowWorked),
      )],
    };
  }
  if (rng() < 0.5) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const b = randInt(rng, 2, 9);
      const a = pickCoprime(rng, b, 1, b - 1);
      const lo = randInt(rng, 15, 60);
      const hi = lo + randInt(rng, 5, 12);
      const ks = range(1, 100).filter((k) => b * k > lo && b * k < hi);
      if (ks.length !== 1) continue;
      const k = ks[0];
      return {
        steps: [step(
          `Gesucht ist ein Bruch, der gleichwertig zu ${fs(a, b)} ist und dessen Nenner zwischen ${lo} und ${hi} liegt.`,
          [text(F(a, b), " = ", fracGap(a * k, b * k, { num: [mistake(a, "Erweitere auch den Zähler.", "erw-zaehler")] }))],
          `Welche Vielfachen von ${b} liegen zwischen ${lo} und ${hi}?`,
          `${b} · ${k} = ${b * k} liegt zwischen ${lo} und ${hi}; ${fs(a, b)} = ${fs(a * k, b * k)}`,
          [
            wk("Passenden Nenner suchen", `Der Nenner muss ein Vielfaches von ${b} sein und zwischen ${lo} und ${hi} liegen.`, `${b} · ${k} = ${b * k}`),
            wk("Bruch erweitern", `Multipliziere den Zähler mit derselben Zahl wie den Nenner, also mit ${k}.`, `${fs(a, b)} = ${fs(a * k, b * k)}`),
          ],
        )],
      };
    }
  }
  const [t, not] = pick(rng, [[3, 6], [2, 4], [5, 10], [3, 9], [2, 6]]);
  const entries: { label: string; ok: boolean; g: number }[] = [];
  const good: string[] = [];
  const bad: string[] = [];
  for (let guard = 0; guard < 400 && (good.length < 3 || bad.length < 3); guard++) {
    const b = randInt(rng, 2, 9);
    const a = pickCoprime(rng, b, 1, b - 1);
    const g = randInt(rng, 2, 12);
    const label = fs(a * g, b * g);
    if (good.includes(label) || bad.includes(label)) continue;
    const ok = g % t === 0 && g % not !== 0;
    if (ok && good.length < 3) { good.push(label); entries.push({ label, ok, g }); }
    else if (!ok && bad.length < 3) { bad.push(label); entries.push({ label, ok, g }); }
  }
  return {
    steps: [step(
      `Welche Brüche kann man durch ${t}, aber nicht durch ${not} kürzen? Wähle alle aus.`,
      [multiChoice(rng, good, bad, (label) => {
        const at = entries.findIndex((entry) => entry.label === label);
        const g = entries[at].g;
        const [x, y] = label.split("/").map(Number);
        return g % t !== 0
          ? { ...oc(`Prüfe, ob sich ${label} durch ${t} kürzen lässt.`, "Kürzbarkeit geprüft", `Bei ${label} teilt ${t} nicht beide Zahlen ohne Rest.`, `Man kann nur durch eine Zahl kürzen, die Zähler und Nenner ohne Rest teilt.`, `Prüfe, ob ${t} sowohl ${x} als auch ${y} ohne Rest teilt.`, `${label} lässt sich nicht durch ${t} kürzen.`), row: at }
          : { ...oc(`Prüfe, ob sich ${label} auch durch ${not} kürzen lässt.`, "Zweiter Teiler übersehen", `Bei ${label} teilt auch ${not} beide Zahlen ohne Rest.`, `Man kann durch jede Zahl kürzen, die Zähler und Nenner ohne Rest teilt.`, `Prüfe, ob ${not} sowohl ${x} als auch ${y} ohne Rest teilt.`, `${label} lässt sich auch durch ${not} kürzen.`), row: at };
      })],
      `Prüfe bei jedem Bruch: Sind Zähler und Nenner beide durch ${t} teilbar? Und beide durch ${not}?`,
      entries.map((entry) => `${entry.label}: gemeinsamer Teiler ${entry.g}`).join("; "),
      entries.map((entry) => wk(entry.label, entry.g % t !== 0
        ? `${t} teilt nicht beide Zahlen.`
        : entry.g % not === 0 ? `Zähler und Nenner sind durch ${t} und auch durch ${not} teilbar.` : `Zähler und Nenner sind durch ${t}, aber nicht durch ${not} teilbar.`)),
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.3 kuerzen-fehler-finden

function kuerzenFehler(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const d = pick(rng, [8, 9, 10, 12, 14, 15, 16, 18]);
    const nums = sample(rng, range(1, d - 1), Math.min(8, d - 1)).sort((p, q) => p - q);
    const good = nums.filter((n) => coprime(n, d));
    const bad = nums.filter((n) => !coprime(n, d));
    if (good.length < 2 || bad.length < 2) return kuerzenFehler(3, rng);
    return {
      steps: [step(
        `Welche Brüche kann man nicht kürzen? Wähle alle aus.`,
        [multiChoice(rng, good.map((n) => fs(n, d)), bad.map((n) => fs(n, d)), (label) => {
          const n = Number(label.split("/")[0]);
          const g = gcd(n, d);
          return { ...oc(`Prüfe, ob Zähler und Nenner von ${label} einen gemeinsamen Teiler haben.`, "Gemeinsamen Teiler übersehen", `Bei ${label} haben ${n} und ${d} den gemeinsamen Teiler ${g}.`,
            "Ein Bruch lässt sich kürzen, wenn Zähler und Nenner einen gemeinsamen Teiler größer als 1 haben.", `Suche einen Teiler von ${d}, der auch den Zähler ${n} teilt.`, `${label} lässt sich durch ${g} kürzen.`), row: 0 };
        }, 1)],
        `Welche Teiler hat ${d}? Ein Bruch lässt sich kürzen, wenn der Zähler einen dieser Teiler auch hat.`,
        `Teiler von ${d}: ${divisorsAbove1(d).join(", ")}. Nicht kürzbar: ${good.map((n) => fs(n, d)).join(", ")}`,
        [
          wk(`Teiler von ${d}`, `Ein Bruch mit dem Nenner ${d} lässt sich kürzen, wenn der Zähler einen dieser Teiler hat: ${divisorsAbove1(d).join(", ")}.`),
          wk("Nicht kürzbar", `Bei ${good.map((n) => fs(n, d)).join(", ")} hat der Zähler mit dem Nenner keinen gemeinsamen Teiler außer 1.`),
        ],
      )],
    };
  }
  const names = sample(rng, NAMES, 4);
  type Line = { X: number; Y: number; shown: [number, number]; right: [number, number] };
  const lines: Line[] = [];
  let why = "";
  while (lines.length < 4) {
    const b = randInt(rng, 2, 9);
    const a = pickCoprime(rng, b, 1, b - 1);
    const g = pick(rng, level === 1 ? [4, 6, 8, 9, 12] : [2, 3, 4, 5, 6]);
    const X = a * g;
    const Y = b * g;
    if (lines.some((l) => l.X === X && l.Y === Y)) continue;
    if (lines.length === 0) {
      let shown: [number, number];
      if (level === 1) {
        const t = pick(rng, divisorsAbove1(g).filter((q) => q < g));
        shown = [X / t, Y / t];
        why = `${fs(...shown)} kann man noch weiter kürzen.`;
      } else {
        const kind = randInt(rng, 0, 2);
        if (kind === 0) { shown = [a, Y]; why = "Nur der Zähler wurde geteilt – der Nenner muss auch geteilt werden."; }
        else if (kind === 1) { shown = [X, b]; why = "Nur der Nenner wurde geteilt – der Zähler muss auch geteilt werden."; }
        else { shown = [X - g, Y - g]; why = `Von Zähler und Nenner wurde ${g} subtrahiert. Kürzen heißt teilen.`; }
        if (shown[0] <= 0 || cmpFrac(...shown, a, b) === 0) continue;
      }
      lines.push({ X, Y, shown, right: [a, b] });
    } else lines.push({ X, Y, shown: [a, b], right: [a, b] });
  }
  const order = shuffle(rng, lines.map((_, i) => i));
  const labels = order.map((i, j) => `${names[j]}: ${fs(lines[i].X, lines[i].Y)} = ${fs(...lines[i].shown)}`);
  const wrongIndex = order.indexOf(0);
  // die fehlerhafte Zeile soll nicht öfter als der Zufall die längste sein
  if (labels.every((l, i) => i === wrongIndex || l.length < labels[wrongIndex].length) && rng() < 0.6) return kuerzenFehler(level, rng);
  const w = lines[0];
  const choiceNode: Content = { t: "choice", options: labels, answer: [wrongIndex] };
  if (choiceNode.t === "choice") choiceNode.mistakes = labels.flatMap((_, option) => {
    if (option === wrongIndex) return [];
    return [{ option, ...detail({ ...oc("Prüfe diese Zeile noch einmal genau.", "Richtige Zeile bezweifelt",
      `Bei ${names[option]} wurden Zähler und Nenner durch dieselbe Zahl geteilt, und der Ergebnisbruch lässt sich nicht weiter kürzen.`,
      "Vollständig gekürzt ist ein Bruch, wenn beide Zahlen durch dieselbe Zahl geteilt wurden und kein gemeinsamer Teiler mehr bleibt.",
      "Teile Zähler und Nenner der Ausgangszahl durch dieselbe Zahl und prüfe dann, ob der Ergebnisbruch noch einen gemeinsamen Teiler hat.", `${names[option]}: Diese Zeile ist richtig gekürzt.`), row: option }) }];
  });
  return {
    steps: [
      step(
        "Vier Kinder sollten vollständig kürzen. Wer hat einen Fehler gemacht?",
        [choiceNode],
        "Prüfe: Wurden Zähler und Nenner durch dieselbe Zahl geteilt? Kann man das Ergebnis noch weiter kürzen?",
        `${names[wrongIndex]}: ${why}`,
        order.map((i, j) => (i === 0
          ? wk(`${names[j]}: Fehler`, why, `${fs(lines[i].X, lines[i].Y)} → ${fs(...lines[i].shown)}`)
          : wk(`${names[j]}: richtig`, "Zähler und Nenner wurden durch dieselbe Zahl geteilt, das Ergebnis lässt sich nicht weiter kürzen.", `${fs(lines[i].X, lines[i].Y)} = ${fs(...lines[i].shown)}`))),
      ),
      step(
        "Wie lautet das richtige Ergebnis?",
        [text(F(w.X, w.Y), " = ", fracGap(...w.right, { num: [mistake(w.shown[0], "Das ist das falsche Ergebnis.", "kuerz-gleichung-falsch")], den: [mistake(w.shown[1], "Das ist das falsche Ergebnis.", "kuerz-gleichung-falsch")] }))],
        "Prüfe, ob Zähler und Nenner deiner Lösung durch dieselbe Zahl geteilt sind und ob es weiter geht.",
        `${fs(w.X, w.Y)} = ${fs(...w.right)} (gekürzt mit ${w.X / w.right[0]})`,
        reduceWorked(w.X, w.Y, w.right[0], w.right[1]),
      ),
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-bild

type Fr = [number, number];
const val = ([n, d]: Fr) => n / d;
const relText = (a: Fr, b: Fr) => `${fs(...a)} ${relOf(cmpFrac(...a, ...b))} ${fs(...b)}`;

/** zwei gleich lange Streifen untereinander */
function stripPair(a: Fr, b: Fr): Content {
  return fig(13, 7, [
    { k: "text", at: [0.3, 1.8], text: "A" }, ...rectStrips(1.5, 0.5, 11, 2.5, a[1], firstParts(a[0])),
    { k: "text", at: [0.3, 5.3], text: "B" }, ...rectStrips(1.5, 4, 11, 2.5, b[1], firstParts(b[0])),
  ]);
}

function vergleichBild(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const pairs: [Fr, Fr][] = [];
    for (let guard = 0; guard < 100 && pairs.length < 2; guard++) {
      let a: Fr;
      let b: Fr;
      if (level === 1) {
        const n = randInt(rng, 3, 10);
        const [x, y] = sample(rng, range(1, n - 1), 2);
        a = [x, n];
        b = [y, n];
      } else {
        const [p, q] = sample(rng, range(2, 12), 2);
        a = [randInt(rng, 1, p - 1), p];
        b = [randInt(rng, 1, q - 1), q];
        if (rng() < 0.25) {
          const f = randInt(rng, 2, 4);
          const base = randInt(rng, 2, 4);
          const nb = randInt(rng, 1, base - 1);
          a = [nb, base];
          b = [nb * f, base * f];
        }
        if (Math.abs(val(a) - val(b)) > 0.3) continue;
      }
      if (pairs.some(([x, y]) => (x.join() === a.join() && y.join() === b.join()) || (x.join() === b.join() && y.join() === a.join()))) continue;
      pairs.push(rng() < 0.5 ? [a, b] : [b, a]);
    }
    return {
      steps: [step(
        "Vergleiche die gefärbten Anteile. Setze <, > oder = ein.",
        pairs.flatMap(([a, b]): Content[] => [stripPair(a, b), text("A: ", F(...a), "   ", relSel(cmpFrac(...a, ...b)), "   B: ", F(...b))]),
        level === 1 ? "Gleicher Nenner: Die Teile sind gleich groß. Wo sind mehr Teile gefärbt?" : "Beide Streifen sind gleich lang. Welcher gefärbte Teil reicht weiter nach rechts?",
        pairs.map(([a, b]) => relText(a, b)).join("; "),
        undefined,
        level === 1
          ? `Im ersten Paar hat A ${pairs[0][0][0]} von ${pairs[0][0][1]} Teilen gefärbt, B ${pairs[0][1][0]} von ${pairs[0][1][1]}. Vergleiche die beiden Zähler.`
          : `Im ersten Paar: A: ${fs(...pairs[0][0])}, B: ${fs(...pairs[0][1])}. Bringe beide auf denselben Nenner.`,
      )],
    };
  }
  const name = pick(rng, NAMES);
  type Claim = { a: Fr; b: Fr; claimRel: string; because: string; kind: "ok" | "wrong" | "reason" };
  const claims: (() => Claim | null)[] = [
    () => { const [p, q] = sample(rng, range(3, 9), 2); const z = randInt(rng, 1, Math.min(p, q) - 1); const small = Math.min(p, q); const big = Math.max(p, q); return { a: [z, small], b: [z, big], claimRel: "<", because: `${small} < ${big}`, kind: "wrong" }; },
    () => { const [p, q] = sample(rng, range(3, 9), 2).sort((x, y) => x - y); return { a: [p - 1, p], b: [q - 1, q], claimRel: "=", because: "bei beiden ein Teil bis zum Ganzen fehlt", kind: "wrong" }; },
    () => { const q = randInt(rng, 5, 12); const x = randInt(rng, 3, Math.min(q - 1, 6)); const p = randInt(rng, 2, x - 1 < 2 ? 2 : x - 1); const b: Fr = [p - 1 < 1 ? 1 : p - 1, p]; const a: Fr = [x, q]; return cmpFrac(...a, ...b) < 0 && a[0] > b[0] ? { a, b, claimRel: ">", because: `${a[0]} > ${b[0]}`, kind: "wrong" } : null; },
    () => { const n = randInt(rng, 5, 12); const [x, y] = sample(rng, range(1, n - 1), 2).sort((p, q) => q - p); return { a: [x, n], b: [y, n], claimRel: ">", because: `bei gleichem Nenner ${x} Teile mehr sind als ${y} Teile`, kind: "ok" }; },
    () => { const [p, q] = sample(rng, range(3, 10), 2).sort((x, y) => x - y); const z = randInt(rng, 1, p - 1); return { a: [z, p], b: [z, q], claimRel: ">", because: `${DEN_WORD[p]} größer sind als ${DEN_WORD[q]}`, kind: "ok" }; },
    () => { const q = randInt(rng, 4, 9); const p = randInt(rng, 2, q - 2); const a: Fr = [randInt(rng, 1, Math.max(1, Math.floor(p / 2))), p]; const b: Fr = [q - 1, q]; return cmpFrac(...a, ...b) < 0 && a[0] < b[0] ? { a, b, claimRel: "<", because: `${a[0]} < ${b[0]}`, kind: "reason" } : null; },
  ];
  let claim: Claim | null = null;
  for (let guard = 0; guard < 50 && !claim; guard++) claim = pick(rng, claims)();
  const c = claim!;
  const truth = cmpFrac(...c.a, ...c.b);
  const options = ["Stimmt – Ergebnis und Begründung sind richtig.", "Stimmt nicht – das Ergebnis ist falsch.", "Das Ergebnis stimmt, aber die Begründung passt nicht."];
  const answer = c.kind === "ok" ? options[0] : c.kind === "wrong" ? options[1] : options[2];
  const whyText = c.kind === "ok"
    ? `Richtig: ${relText(c.a, c.b)}, und die Begründung stimmt.`
    : c.kind === "wrong"
      ? `Falsch: Es gilt ${relText(c.a, c.b)}. ${c.a[0] === c.b[0] ? "Bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer." : c.a[1] - c.a[0] === c.b[1] - c.b[0] ? "Es fehlt zwar je ein Teil, aber die Teile sind verschieden groß." : "Bei verschiedenen Nennern darf man nicht nur die Zähler vergleichen."}`
      : `${relText(c.a, c.b)} stimmt, aber nur die Zähler zu vergleichen ist keine Begründung – die Nenner sind verschieden.`;
  return {
    intro: [text(`${name} sagt: „${fs(...c.a)} ${c.claimRel} ${fs(...c.b)}, weil ${c.because}.“`)],
    steps: [
      step(`Hat ${name} recht?`, [stripPair(c.a, c.b), choice(rng, answer, options, (label) => {
        const rule = "Ein Vergleich stimmt nur, wenn das Ergebnis richtig ist und die Begründung für diese Brüche gilt.";
        const next = "Lies an den Streifen ab, welcher gefärbte Teil länger ist, und prüfe dann, ob die Begründung wirklich für diese Brüche gilt.";
        if (label === options[0]) return oc("Prüfe noch einmal Ergebnis und Begründung.", "Zu schnell bestätigt",
          c.kind === "wrong" ? "Du hast Ergebnis und Begründung bestätigt, obwohl das Ergebnis nicht zu den Streifen passt." : "Du hast Ergebnis und Begründung bestätigt, obwohl die Begründung nicht zu diesen Brüchen passt.",
          rule, next, c.kind === "wrong" ? "Das Ergebnis passt nicht zu den Streifen." : "Die Begründung passt nicht zu diesen Brüchen.");
        if (label === options[1]) return oc("Prüfe noch einmal das Ergebnis an den Streifen.", "Ergebnis bezweifelt", "Du hast das Ergebnis für falsch gehalten, obwohl der Vergleich zu den Streifen passt.",
          rule, next, "Das Ergebnis stimmt.");
        return oc("Prüfe noch einmal, ob die Begründung wirklich nicht passt.", c.kind === "ok" ? "Begründung bezweifelt" : "Ergebnis nicht geprüft",
          c.kind === "ok" ? "Du hast die Begründung angezweifelt, obwohl sie zum Vergleich passt." : "Du hast das Ergebnis für richtig gehalten, obwohl der Vergleich der Streifen etwas anderes zeigt.",
          rule, next, c.kind === "ok" ? "Ergebnis und Begründung stimmen." : "Das Ergebnis stimmt nicht.");
      })], `Vergleiche ${fs(...c.a)} und ${fs(...c.b)} an den Streifen. Prüfe dann, ob die Begründung für genau diese beiden Brüche gilt.`, whyText,
        [wk("Ergebnis prüfen", `An den Streifen sieht man: ${relText(c.a, c.b)}.`, relText(c.a, c.b)), wk("Begründung prüfen", whyText)]),
      step("Setze richtig ein.", [stripPair(c.a, c.b), text(F(...c.a), " ", relSel(truth), " ", F(...c.b))], "Welcher gefärbte Streifen ist länger?", relText(c.a, c.b),
        [wk("Streifen vergleichen", "Der Anteil mit dem längeren gefärbten Streifen ist größer."), wk("Zeichen setzen", "Das Zeichen öffnet sich zum größeren Anteil.", relText(c.a, c.b))],
        c.a[1] === c.b[1]
          ? `Die Nenner sind gleich, beide ${c.a[1]}. Vergleiche die Zähler ${c.a[0]} und ${c.b[0]}.`
          : `Bringe ${fs(...c.a)} und ${fs(...c.b)} auf denselben Nenner.`),
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-hauptnenner

function hauptnenner(level: Level, rng: Rng): Draft {
  if (level === 3 && rng() < 0.3) {
    const rows: [Fr, Fr][] = [];
    while (rows.length < 3) {
      const [p, q] = sample(rng, range(3, 12), 2);
      const z = randInt(rng, 1, Math.min(p, q) - 1);
      if (!rows.some(([a, b]) => a[1] === p && b[1] === q)) rows.push([[z, p], [z, q]]);
    }
    const equalNumeratorStep = step(
        "Vergleiche geschickt. Setze <, > oder = ein.",
        rows.map(([a, b]) => text(F(...a), " ", relSel(cmpFrac(...a, ...b)), " ", F(...b))),
        "Die Zähler sind gleich. Du musst nicht gleichnamig machen: Welche Teile sind größer?",
        rows.map(([a, b]) => relText(a, b)).join("; ") + " – bei gleichem Zähler ist der Bruch mit dem kleineren Nenner größer.",
      );
    equalNumeratorStep.worked = rows.map(([a, b]) => ({
      title: "Gleiche Zähler vergleichen",
      text: `Beide Zähler sind ${a[0]}. Der kleinere Nenner teilt das Ganze in weniger Stücke; deshalb sind diese Stücke größer.`,
      calc: [`${fs(...a)} ${relOf(cmpFrac(...a, ...b))} ${fs(...b)}`],
    }));
    equalNumeratorStep.content.forEach((node, index) => setAllMistakeRows(node, index));
    return { steps: [equalNumeratorStep] };
  }
  for (let guard = 0; guard < 300; guard++) {
    let d1: number;
    let d2: number;
    if (level === 1) { d1 = randInt(rng, 2, 6); d2 = d1 * randInt(rng, 2, 4); }
    else if (level === 2) { [d1, d2] = sample(rng, range(2, 9), 2); if (!coprime(d1, d2)) continue; }
    else { [d1, d2] = sample(rng, range(4, 15), 2); if (coprime(d1, d2) || d1 % d2 === 0 || d2 % d1 === 0) continue; }
    const D = lcm(d1, d2);
    if (D > 60) continue;
    const a: Fr = [pickCoprime(rng, d1, 1, d1 - 1), d1];
    const b: Fr = [pickCoprime(rng, d2, 1, d2 - 1), d2];
    const c = cmpFrac(...a, ...b);
    if (c === 0) continue;
    const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
    const ex = (f: Fr) => (f[1] === D ? f[0] : num(f[0] * (D / f[1]), { mistakes: [mistake(f[0], "Du musst auch den Zähler erweitern.", "erw-zaehler"), mistake(f[0] + D - f[1], "Erweitern heißt multiplizieren, nicht addieren.", "erw-plus")] }));
    const conversionRows = [x, y].flatMap((f, index) => f[1] === D ? [] : [index]);
    const conversionParts = [x, y].flatMap((f, index): Inline[] => f[1] === D
      ? []
      : [...(index ? ["      "] : []), F(...f), " = ", F(ex(f), D)]);
    const commonX: Fr = [x[0] * (D / x[1]), D];
    const commonY: Fr = [y[0] * (D / y[1]), D];
    const firstConv = x[1] === D ? y : x;
    const compareStep = step(
      `Bringe ${x[1] === D || y[1] === D ? "den anderen Bruch" : "beide Brüche"} auf den Nenner ${D} und vergleiche.`,
      [text(...conversionParts), text(F(...x), " ", relSel(cmpFrac(...x, ...y)), " ", F(...y))],
      "Gleicher Nenner: Der Bruch mit dem größeren Zähler ist größer.",
      `${fs(...x)} = ${fs(x[0] * (D / x[1]), D)}, ${fs(...y)} = ${fs(y[0] * (D / y[1]), D)} → ${relText(x, y)}`,
      undefined,
      `Erweitere zuerst ${fs(...firstConv)} auf den Nenner ${D}. Multipliziere Zähler und Nenner mit derselben Zahl.`,
    );
    compareStep.worked = [x, y].map((f, index) => {
      const converted = index === 0 ? commonX : commonY;
      if (f[1] === D) {
        return {
          title: `${index + 1}. Bruch übernehmen`,
          text: `Der Nenner ${D} ist bereits der gemeinsame Nenner: ${fs(...f)} bleibt so stehen.`,
        };
      }
      const factor = D / f[1];
      return {
        title: `${index + 1}. Bruch erweitern`,
        text: `Multipliziere Zähler und Nenner mit ${factor}, damit beide Brüche denselben Nenner haben.`,
        calc: [`$\\displaystyle ${ft(...f)} = ${ft(`${f[0]} \\cdot ${factor}`, `${f[1]} \\cdot ${factor}`)} = ${ft(...converted)}$`],
      };
    });
    compareStep.worked.push({
      title: "Gleichnamige Brüche vergleichen",
      text: "Bei gleichem Nenner entscheidet der Zähler über die Größe.",
      calc: [`${fs(...commonX)} ${relOf(cmpFrac(...x, ...y))} ${fs(...commonY)}`],
    });
    setNumberMistakeRows(compareStep.content.slice(0, 1), conversionRows);
    setAllMistakeRows(compareStep.content[1], 2);
    if (level === 1) return { steps: [compareStep] };
    return {
      steps: [
        step(
          `Welches ist der kleinste gemeinsame Nenner von ${fs(...x)} und ${fs(...y)}?`,
          [text("kleinster gemeinsamer Nenner: ", num(D, { mistakes: [mistake(d1 * d2, "Das ist ein gemeinsamer Nenner, aber nicht der kleinste.", "hn-nicht-kleinster", { row: 1 }), mistake(d1 + d2, "Der gemeinsame Nenner ist ein Vielfaches beider Nenner – nicht ihre Summe.", "hn-summe", { row: 0 })] }))],
          `Gehe die Vielfachen von ${Math.max(d1, d2)} durch: Welches ist auch durch ${Math.min(d1, d2)} teilbar?`,
          `Vielfache von ${Math.max(d1, d2)}: ${range(1, D / Math.max(d1, d2)).map((k) => k * Math.max(d1, d2)).join(", ")}; ${D} ist auch durch ${Math.min(d1, d2)} teilbar.`,
          [
            wk("Vielfache aufschreiben", `Vielfache von ${Math.max(d1, d2)}: ${range(1, D / Math.max(d1, d2)).map((k) => k * Math.max(d1, d2)).join(", ")}.`),
            wk("Gemeinsames Vielfaches suchen", `${D} ist das erste Vielfache, das auch durch ${Math.min(d1, d2)} teilbar ist.`, `${D} : ${Math.min(d1, d2)} = ${D / Math.min(d1, d2)}`),
          ],
        ),
        compareStep,
      ],
    };
  }
  return hauptnenner(1, rng);
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-ordnen

function ordnen(level: Level, rng: Rng): Draft {
  const ascending = rng() < 0.5;
  const items: Fr[] = [];
  let D = 0;
  if (level === 1) {
    const d = randInt(rng, 5, 12);
    sample(rng, range(1, d - 1), 4).forEach((n) => items.push([n, d]));
  } else {
    for (let guard = 0; guard < 500; guard++) {
      items.length = 0;
      const count = level === 2 ? 3 : 5;
      const dens = level === 2 ? sample(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12], 3) : Array.from({ length: count }, () => pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]));
      D = dens.reduce((acc, d) => lcm(acc, d), 1);
      if (D > (level === 2 ? 36 : 60)) continue;
      for (const d of dens) {
        const n = level === 3 ? randInt(rng, 1, 2 * d + 2) : pickCoprime(rng, d, 1, d - 1);
        if (n % d === 0) continue;
        items.push([n, d]);
      }
      if (items.length !== count) continue;
      const values = items.map(([n, d]) => (n * D) / d);
      if (new Set(values).size !== count) continue;
      if (level === 3 && !items.some(([n, d]) => n > d)) continue;
      break;
    }
  }
  const sorted = [...items].sort((a, b) => (ascending ? val(a) - val(b) : val(b) - val(a)));
  const sortStep = step(
    `Ordne die Brüche der Größe nach. Beginne mit dem ${ascending ? "kleinsten" : "größten"}.`,
    [sortContent(rng, items.map((f) => ({ text: fs(...f), key: val(f) })), ascending)],
    level === 1 ? "Gleicher Nenner: Vergleiche die Zähler." : level === 3 ? "Sortiere erst grob: Welche Brüche sind größer als 1, welche kleiner? Bringe dann alle Brüche, die du noch vergleichen musst, auf einen gemeinsamen Nenner." : "Bringe alle Brüche auf einen gemeinsamen Nenner.",
    level === 1 ? sorted.map((f) => fs(...f)).join(ascending ? " < " : " > ") : sorted.map((f) => (f[1] === D ? fs(...f) : `${fs(...f)} (= ${fs((f[0] * D) / f[1], D)})`)).join(ascending ? " < " : " > "),
    level === 1
      ? [wk("Zähler vergleichen", "Alle Brüche haben denselben Nenner: Der größere Zähler gehört zum größeren Bruch."), wk("Ordnen", `Beginne mit dem ${ascending ? "kleinsten" : "größten"} Zähler.`, sorted.map((f) => fs(...f)).join(ascending ? " < " : " > "))]
      : [
        wk("Auf einen Nenner bringen", `Bringe alle Brüche auf den Nenner ${D}.`, ...sorted.filter((f) => f[1] !== D).map((f) => `${fs(...f)} = ${fs((f[0] * D) / f[1], D)}`)),
        wk("Ordnen", `Vergleiche die Zähler und beginne mit dem ${ascending ? "kleinsten" : "größten"}.`, sorted.map((f) => fs(...f)).join(ascending ? " < " : " > ")),
      ],
  );
  if (level !== 2) return { steps: [sortStep] };
  const convItem = items.find((f) => f[1] !== D) ?? items[0];
  return {
    steps: [
      step(
        `Bringe alle Brüche auf den Nenner ${D}.`,
        [text(...items.flatMap((f, i): Inline[] => [...(i ? ["      "] : []), F(...f), " = ", F(num((f[0] * D) / f[1], { mistakes: [mistake(f[0], "Erweitere auch den Zähler.", "erw-zaehler", { row: i }), mistake(f[0] + D - f[1], "Erweitern heißt multiplizieren, nicht addieren.", "erw-plus", { row: i })] }), D)]))],
        `Mit welcher Zahl musst du jeden Nenner multiplizieren, um ${D} zu erhalten?`,
        items.map((f) => (f[1] === D ? `${fs(...f)} (Nenner schon ${D})` : `${fs(...f)} = ${fs((f[0] * D) / f[1], D)}`)).join("; "),
        items.map((f) => (f[1] === D ? wk("Nenner passt schon", `Der Nenner ${D} ist schon der gemeinsame Nenner: ${fs(...f)} bleibt.`) : wk("Erweitern", `Multipliziere Zähler und Nenner mit ${D / f[1]}, damit der Nenner ${D} wird.`, `${fs(...f)} = ${fs((f[0] * D) / f[1], D)}`))),
        `Der Nenner ${convItem[1]} wird mit ${D / convItem[1]} multipliziert. Multipliziere den Zähler ${convItem[0]} mit derselben Zahl.`,
      ),
      sortStep,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.4 bruch-zahlenstrahl-ablesen / -eintragen

const fracLine = (den: number, end = 1): Content => ({ t: "numberline", line: { start: 0, end, step: 1 / den, labelEvery: 1 }, marks: [] });

function zahlenstrahlAblesen(level: Level, rng: Rng): Draft {
  const letters = ["A", "B", "C"];
  if (level === 1) {
    const n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const ks = sample(rng, range(1, n - 1).filter((k) => coprime(k, n)), n >= 7 && rng() < 0.5 ? 3 : 2).sort((p, q) => p - q);
    const line = fracLine(n);
    if (line.t === "numberline") line.marks = ks.map((k, i) => ({ value: k / n, label: letters[i] }));
    return {
      steps: [step(
        "Welche Brüche gehören zu den Buchstaben?",
        [line, ...ks.map((k, i) => text(`${letters[i]} = `, fracGap(k, n, { num: [mistake(k + 1, "Zähle die Schritte ab 0 noch einmal.", "strahl-verzaehlt"), mistake(k - 1, "Zähle die Schritte ab 0 noch einmal.", "strahl-verzaehlt")], den: [mistake(n - 1, "Zähle die Abschnitte zwischen 0 und 1, nicht die Striche.", "strahl-striche"), mistake(n + 1, "Zähle die Abschnitte zwischen 0 und 1, nicht die Striche.", "strahl-striche")] })))],
        "In wie viele gleich große Abschnitte ist die Strecke von 0 bis 1 geteilt? Das ist der Nenner.",
        `Von 0 bis 1 sind es ${n} Abschnitte, also ${DEN_WORD[n]}; ` + ks.map((k, i) => `${letters[i]} = ${fs(k, n)}`).join("; "),
        [
          wk("Abschnitte zählen", `Von 0 bis 1 sind es ${n} gleich große Abschnitte, also ${DEN_WORD[n]}.`),
          ...ks.map((k, i) => wk(`Punkt ${letters[i]}`, `${letters[i]} liegt ${k} ${k === 1 ? "Abschnitt" : "Abschnitte"} rechts von 0.`, `${letters[i]} = ${fs(k, n)}`)),
        ],
      )],
    };
  }
  if (level === 2) {
    const N = pick(rng, [4, 6, 8, 9, 10, 12, 12, 15, 16]);
    const ks = sample(rng, range(1, N - 1).filter((k) => gcd(k, N) > 1), N >= 10 && rng() < 0.5 ? 3 : 2).sort((p, q) => p - q);
    const line = fracLine(N);
    if (line.t === "numberline") line.marks = ks.map((k, i) => ({ value: k / N, label: letters[i] }));
    return {
      steps: [step(
        `Gib jeden Punkt als Bruch mit dem Nenner ${N} und vollständig gekürzt an.`,
        [line, ...ks.map((k, i) => { const [a, b] = reduce(k, N); return text(`${letters[i]} = `, F(num(k, { mistakes: [mistake(k + 1, "Zähle die Schritte ab 0 noch einmal.", "strahl-verzaehlt"), mistake(k - 1, "Zähle die Schritte ab 0 noch einmal.", "strahl-verzaehlt")] }), N), " = ", fracGap(a, b, notFullyReduced(k, N))); })],
        `Ein Schritt ist ${fs(1, N)}. Zähle die Schritte ab 0 und kürze dann.`,
        ks.map((k, i) => `${letters[i]} = ${fs(k, N)} = ${fs(...reduce(k, N))}`).join("; "),
        ks.map((k, i) => wk(`Punkt ${letters[i]}`, `${letters[i]} liegt ${k} Schritte rechts von 0. Kürze danach vollständig.`, `${letters[i]} = ${fs(k, N)}`, `${fs(k, N)} = ${fs(...reduce(k, N))}`)),
      )],
    };
  }
  const n = randInt(rng, 2, 6);
  const end = pick(rng, [2, 3]);
  const ks = sample(rng, range(n + 1, end * n - 1).filter((k) => k % n !== 0 && coprime(k, n)), n >= 3 && rng() < 0.5 ? 3 : 2).sort((p, q) => p - q);
  const line = fracLine(n, end);
  if (line.t === "numberline") line.marks = ks.map((k, i) => ({ value: k / n, label: letters[i] }));
  return {
    steps: [step(
      "Gib jeden Punkt als unechten Bruch und als gemischte Zahl an.",
      [line, ...ks.map((k, i) => text(`${letters[i]} = `, fracGap(k, n, { num: [mistake(k % n, "Zähle die Schritte ab 0, nicht ab der letzten ganzen Zahl.", "strahl-ab-ganzer"), mistake(k + 1, "Zähle die Schritte noch einmal.", "strahl-verzaehlt"), mistake(k - 1, "Zähle die Schritte noch einmal.", "strahl-verzaehlt")], den: [mistake(end * n, `Der Nenner zeigt, in wie viele Teile EIN Ganzes geteilt ist.`, "nenner-ganze")] }), " = ", mixedGap(Math.floor(k / n), k % n, n, { num: [mistake(k, "Im Bruchteil stehen nur die Schritte nach der letzten ganzen Zahl.", "strahl-bruchteil")] })))],
      `Ein Ganzes ist in ${n} Abschnitte geteilt. Zähle ab 0 oder ab der letzten ganzen Zahl.`,
      ks.map((k, i) => `${letters[i]} = ${fs(k, n)} = ${ms(Math.floor(k / n), k % n, n)}`).join("; "),
      ks.map((k, i) => wk(`Punkt ${letters[i]}`, `${letters[i]} liegt ${k} Schritte rechts von 0. Schreibe die Zahl auch als gemischte Zahl.`, `${letters[i]} = ${fs(k, n)}`, `${fs(k, n)} = ${ms(Math.floor(k / n), k % n, n)}`)),
    )],
  };
}

function zahlenstrahlEintragen(level: Level, rng: Rng): Draft {
  const content: Content[] = [];
  const explain: string[] = [];
  const workedRows: WorkedLine[] = [];
  const point = (den: number, end: number, value: [number, number], label: Inline) => {
    content.push(text("Markiere ", label, "."));
    content.push({ t: "numberline", line: { start: 0, end, step: 1 / den, labelEvery: 1 }, point: { gap: "point", answer: value[0] / value[1], tolerance: 1e-6 } });
  };
  if (level === 1) {
    const n = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    const ks = sample(rng, range(1, n - 1), Math.min(2, n - 1));
    ks.forEach((k) => {
      point(n, 1, [k, n], F(k, n));
      explain.push(`${fs(k, n)}: ${k} ${k === 1 ? "Schritt" : "Schritte"} ab 0`);
      workedRows.push(wk(`${fs(k, n)} markieren`, `Von 0 bis 1 sind es ${n} Abschnitte. Zähle ${k} ${k === 1 ? "Abschnitt" : "Abschnitte"} ab 0.`));
    });
    return { steps: [step("Markiere die Brüche am Zahlenstrahl.", content, `Die Strecke von 0 bis 1 ist in ${n} gleich große Abschnitte geteilt.`, explain.join("; "), workedRows)] };
  }
  if (level === 2) {
    const N = pick(rng, [6, 8, 10, 12, 12]);
    const cands = divisorsAbove1(N).filter((b) => b < N).flatMap((b) => range(1, b - 1).filter((a) => coprime(a, b)).map((a): Fr => [a, b]));
    const fr = sample(rng, cands, 2);
    fr.forEach(([a, b]) => {
      point(N, 1, [a, b], F(a, b));
      explain.push(`${fs(a, b)} = ${fs(a * (N / b), N)}: ${a * (N / b)} Schritte ab 0`);
      workedRows.push(wk(`${fs(a, b)} markieren`, `Erweitere auf den Nenner ${N} und zähle die Schritte ab 0.`, `${fs(a, b)} = ${fs(a * (N / b), N)}`));
    });
    return { steps: [step(`Markiere die Brüche. Ein Schritt ist ${fs(1, N)}.`, content, `Erweitere jeden Bruch auf den Nenner ${N}.`, explain.join("; "), workedRows, `Im ersten Beispiel: Erweitere ${fs(...fr[0])} auf den Nenner ${N}. Multipliziere Zähler und Nenner mit derselben Zahl.`)] };
  }
  const n = pick(rng, [2, 3, 4, 6]);
  const N = n * pick(rng, [1, 2]);
  const end = 3;
  const w = randInt(rng, 1, 2);
  const r = pickCoprime(rng, n, 1, n - 1);
  point(N, end, [w * n + r, n], F(r, n, w));
  explain.push(`${ms(w, r, n)} = ${fs((w * n + r) * (N / n), N)}`);
  workedRows.push(wk(`${ms(w, r, n)} markieren`, `Schreibe die gemischte Zahl als Bruch mit dem Nenner ${N} und zähle die Schritte.`, `${ms(w, r, n)} = ${fs((w * n + r) * (N / n), N)}`));
  let k: number;
  do k = randInt(rng, N + 1, end * N - 1); while (k % N === 0 || k * n === (w * n + r) * N);
  const shown: Fr = N % 2 === 0 && k % 2 === 0 ? [k / 2, N / 2] : [k, N];
  const [rn, rd] = reduce(k, N);
  point(N, end, shown, F(...shown));
  explain.push(`${fs(...shown)}${shown[1] !== N ? ` = ${fs(k, N)}` : ""} = ${ms(Math.floor(rn / rd), rn % rd, rd)}`);
  workedRows.push(wk(`${fs(...shown)} markieren`, `Bringe den Bruch auf den Nenner ${N} und zähle die Schritte ab 0 (oder erst die Ganzen).`, ...(shown[1] !== N ? [`${fs(...shown)} = ${fs(k, N)}`] : []), `${fs(k, N)} = ${ms(Math.floor(rn / rd), rn % rd, rd)}`));
  return { steps: [step(`Markiere die Zahlen. Ein Schritt ist ${fs(1, N)}.`, content, "Wandle gemischte Zahlen in Brüche um oder zähle erst die Ganzen ab. Brüche mit anderem Nenner musst du erweitern.", explain.join("; "), workedRows)] };
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-benchmark

const ZONES = ["kleiner als 1/2", "zwischen 1/2 und 1", "größer als 1"];
const zoneOf = ([n, d]: Fr) => (2 * n < d ? 0 : n < d ? 1 : 2);
const zoneCard = (label: string): OptCard => oc(
  "Verdopple den Zähler und vergleiche mit dem Nenner.", "Bruch eingeordnet",
  label === ZONES[0] ? "Du hast den doppelten Zähler für kleiner als den Nenner gehalten."
    : label === ZONES[1] ? "Du hast den Bruch für größer als die Hälfte, aber kleiner als ein Ganzes gehalten."
      : "Du hast den Zähler für größer als den Nenner gehalten.",
  "Unter der Hälfte liegt ein Bruch, wenn der doppelte Zähler kleiner als der Nenner ist. Über 1 liegt er, wenn der Zähler größer als der Nenner ist.",
  "Verdopple den Zähler und vergleiche mit dem Nenner. Vergleiche dann Zähler und Nenner.", "Zähler, doppelter Zähler und Nenner müssen verglichen werden.");

function benchmark(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const items: Fr[] = [];
    const zones = shuffle(rng, [0, 1, 2, randInt(rng, 0, 1), randInt(rng, 0, 2)]);
    for (const z of zones) {
      for (let guard = 0; guard < 50; guard++) {
        const d = randInt(rng, 3, 20);
        const n = randInt(rng, 1, 2 * d);
        const f: Fr = [n, d];
        if (2 * n === d || n === d || zoneOf(f) !== z || items.some((i) => i[0] === n && i[1] === d)) continue;
        items.push(f);
        break;
      }
    }
    return {
      steps: [step(
        "Schätze ohne zu rechnen: Wo liegt der Bruch?",
        [{ t: "table", head: [["Bruch"], ["liegt …"]], rows: items.map((f): Inline[][] => [[F(...f)], [sel(ZONES, zoneOf(f), zoneCard)]]) }],
        "Verdopple den Zähler: Ist das weniger als der Nenner, liegt der Bruch unter 1/2. Ist der Zähler größer als der Nenner, liegt er über 1.",
        items.map((f) => `${fs(...f)}: ${ZONES[zoneOf(f)]} (${zoneOf(f) === 2 ? `${f[0]} > ${f[1]}` : `2 · ${f[0]} = ${2 * f[0]} ${2 * f[0] < f[1] ? "<" : ">"} ${f[1]}`})`).join("; "),
        items.map((f) => (zoneOf(f) === 2
          ? wk("Zähler mit Nenner vergleichen", `Der Zähler ${f[0]} ist größer als der Nenner ${f[1]}: ${fs(...f)} ist größer als 1.`, `${f[0]} > ${f[1]}`)
          : zoneOf(f) === 0
            ? wk("Doppelten Zähler prüfen", `Der doppelte Zähler ist kleiner als der Nenner: ${fs(...f)} ist kleiner als die Hälfte.`, `2 · ${f[0]} = ${2 * f[0]} < ${f[1]}`)
            : wk("Doppelten Zähler prüfen", `Der doppelte Zähler ist größer als der Nenner, der Zähler aber kleiner: ${fs(...f)} liegt zwischen der Hälfte und 1.`, `2 · ${f[0]} = ${2 * f[0]} > ${f[1]}`, `${f[0]} < ${f[1]}`))),
        `Nimm den ersten Bruch ${fs(...items[0])}: Verdopple den Zähler ${items[0][0]}. Vergleiche das Ergebnis mit dem Nenner ${items[0][1]}.`,
      )],
    };
  }
  const rows: [Fr, Fr][] = [];
  for (let guard = 0; guard < 300 && rows.length < 3; guard++) {
    const d1 = randInt(rng, 5, 15);
    const d2 = randInt(rng, 5, 15);
    let a: Fr;
    let b: Fr;
    if (level === 2) {
      a = [randInt(rng, 1, Math.ceil(d1 / 2) - 1), d1];
      b = [randInt(rng, Math.floor(d2 / 2) + 1, d2 - 1), d2];
      if (2 * a[0] >= d1 || 2 * b[0] <= d2) continue;
    } else {
      const miss = randInt(rng, 1, 2);
      a = [d1 - miss, d1];
      b = [d2 - miss, d2];
      if (d1 === d2 || !coprime(...a) || !coprime(...b)) continue;
    }
    if (a[1] === b[1]) continue;
    rows.push(rng() < 0.5 ? [a, b] : [b, a]);
  }
  const compare = step(
    "Vergleiche geschickt, ohne gleichnamig zu machen. Setze <, > oder = ein.",
    rows.map(([a, b]) => text(F(...a), " ", relSel(cmpFrac(...a, ...b)), " ", F(...b))),
    level === 2 ? "Vergleiche beide Brüche mit 1/2: Ist der doppelte Zähler kleiner oder größer als der Nenner?" : "Wie viel fehlt jeweils bis 1? Wem weniger fehlt, der ist größer.",
    level === 2
      ? rows.map(([a, b]) => `${relText(a, b)} (${zoneOf(a) === 0 ? fs(...a) : fs(...b)} < 1/2 < ${zoneOf(a) === 0 ? fs(...b) : fs(...a)})`).join("; ")
      : rows.map(([a, b]) => `${relText(a, b)} (bis 1 fehlen ${fs(a[1] - a[0], a[1])} und ${fs(b[1] - b[0], b[1])})`).join("; "),
    level === 2
      ? rows.map(([a, b]) => wk("Mit 1/2 vergleichen", `Einer der Brüche liegt unter, der andere über der Hälfte.`, `${zoneOf(a) === 0 ? fs(...a) : fs(...b)} < 1/2`, `1/2 < ${zoneOf(a) === 0 ? fs(...b) : fs(...a)}`, relText(a, b)))
      : rows.map(([a, b]) => wk("Fehlenden Anteil vergleichen", "Wem weniger bis 1 fehlt, der ist größer.", `bis 1 fehlt ${fs(a[1] - a[0], a[1])} bzw. ${fs(b[1] - b[0], b[1])}`, relText(a, b))),
  );
  if (level === 2) return { steps: [compare] };
  const [a, b] = rows[0];
  return {
    steps: [
      step(
        "Wie viel fehlt jeweils bis 1?",
        [text(F(...a), " + ", fracGap(a[1] - a[0], a[1], { num: [mistake(a[0], "Das ist der Bruch selbst. Wie viel fehlt bis zum Ganzen?", "schon-da")] }), " = 1"), text(F(...b), " + ", fracGap(b[1] - b[0], b[1], { num: [mistake(b[0], "Das ist der Bruch selbst. Wie viel fehlt bis zum Ganzen?", "schon-da")] }), " = 1")],
        "Ein Ganzes sind $\\displaystyle \\frac{\\text{Nenner}}{\\text{Nenner}}$.",
        `${fs(...a)} + ${fs(a[1] - a[0], a[1])} = 1; ${fs(...b)} + ${fs(b[1] - b[0], b[1])} = 1`,
        [a, b].map((f) => wk("Fehlenden Anteil bestimmen", `Ein Ganzes sind ${f[1]} ${DEN_WORD[f[1]] ?? "Teile"}.`, `${fs(f[1], f[1])} − ${fs(...f)} = ${fs(f[1] - f[0], f[1])}`, `${fs(...f)} + ${fs(f[1] - f[0], f[1])} = 1`)),
        `Ein Ganzes sind ${a[1]} ${DEN_WORD[a[1]] ?? "Teile"}. ${a[0]} ${a[0] === 1 ? "Teil ist" : "Teile sind"} schon da, wie viele fehlen bis 1?`,
      ),
      compare,
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-gemischt

function vergleichGemischt(level: Level, rng: Rng): Draft {
  type Num = { w: number; n: number; d: number; mixed: boolean };
  const valueOf = (x: Num): Fr => [x.w * x.d + x.n, x.d];
  const show = (x: Num): Inline => (x.mixed ? F(x.n, x.d, x.w) : F(x.w * x.d + x.n, x.d));
  const label = (x: Num) => (x.mixed ? ms(x.w, x.n, x.d) : fs(x.w * x.d + x.n, x.d));
  const make = (w: number, d: number, mixed: boolean): Num => ({ w, n: pickCoprime(rng, d, 1, d - 1), d, mixed });
  if (level < 3) {
    const rows: [Num, Num][] = [];
    for (let guard = 0; guard < 200 && rows.length < 3; guard++) {
      const w1 = randInt(rng, 1, 6);
      const w2 = level === 1 ? w1 + pick(rng, [-1, 1]) : w1;
      if (w2 < 1) continue;
      const [d1, d2] = level === 1 ? [randInt(rng, 2, 9), randInt(rng, 2, 9)] : sample(rng, [2, 3, 4, 5, 6, 8, 10], 2);
      const x = make(w1, d1, level === 2 || rng() < 0.6);
      const y = make(w2, d2, level === 2 || rng() < 0.6);
      if (level === 2 && (lcm(d1, d2) > 40 || cmpFrac(...valueOf(x), ...valueOf(y)) === 0)) continue;
      if (level === 1 && !x.mixed && !y.mixed) continue;
      rows.push([x, y]);
    }
    return {
      steps: [step(
        "Vergleiche. Setze <, > oder = ein.",
        rows.map(([x, y]) => text(show(x), " ", relSel(cmpFrac(...valueOf(x), ...valueOf(y))), " ", show(y))),
        level === 1 ? "Schreibe unechte Brüche als gemischte Zahl. Vergleiche zuerst die Ganzen." : rows[0]
          ? `Die Ganzen sind gleich. Welchen gemeinsamen Nenner haben ${fs(rows[0][0].n, rows[0][0].d)} und ${fs(rows[0][1].n, rows[0][1].d)}?`
          : "Die Ganzen sind gleich. Bringe die Bruchteile auf einen gemeinsamen Nenner.",
        rows.map(([x, y]) => `${label(x)} ${relOf(cmpFrac(...valueOf(x), ...valueOf(y)))} ${label(y)}`).join("; "),
        rows.map(([x, y]) => {
          const rel = `${ms(x.w, x.n, x.d)} ${relOf(cmpFrac(...valueOf(x), ...valueOf(y)))} ${ms(y.w, y.n, y.d)}`;
          const convert = [x, y].filter((z) => !z.mixed).map((z) => `${label(z)} = ${ms(z.w, z.n, z.d)}`);
          return wk("Zahlen vergleichen", level === 1 ? "Schreibe unechte Brüche als gemischte Zahl und vergleiche zuerst die Ganzen." : "Die Ganzen sind gleich: Vergleiche die Bruchteile.", ...convert, rel);
        }),
        level === 1
          ? (() => {
              const row = rows[0];
              const ungemischt = row.filter((z) => !z.mixed);
              if (ungemischt.length === 0) return `Bei der ersten Zeile: Vergleiche die Ganzen ${row[0].w} und ${row[1].w}.`;
              const umwandlung = ungemischt.map((z) => `${label(z)} in ${ms(z.w, z.n, z.d)}`).join(" und ");
              return `Bei der ersten Zeile: Wandle zuerst ${umwandlung} um. Vergleiche dann die Ganzen.`;
            })()
          : `Bei der ersten Zeile: ${fs(rows[0][0].n, rows[0][0].d)} und ${fs(rows[0][1].n, rows[0][1].d)}. Bringe die Bruchteile auf einen gemeinsamen Nenner.`,
      )],
    };
  }
  for (let guard = 0; guard < 300; guard++) {
    const w = randInt(rng, 4, 12);
    const [d1, d2] = sample(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12], 2);
    const x = make(w, d1, false);
    const y = make(w + (rng() < 0.3 ? pick(rng, [-1, 1]) : 0), d2, false);
    if (cmpFrac(...valueOf(x), ...valueOf(y)) === 0 || lcm(d1, d2) > 60) continue;
    const conv = (z: Num) => text(F(z.w * z.d + z.n, z.d), " = ", mixedGap(z.w, z.n, z.d, { whole: [mistake(z.w + 1, "Zu viele Ganze.", "ganze-zu-viele"), mistake(z.w - 1, "Es passt noch ein Ganzes mehr hinein.", "ganze-zu-wenige")], num: [mistake(z.d - z.n, "Das fehlt bis zum nächsten Ganzen – gesucht ist der Rest.", "fehlt-statt-rest")] }));
    return {
      steps: [
        step(
          "Schreibe beide Brüche als gemischte Zahl.", [conv(x), conv(y)], "Wie oft passt der Nenner in den Zähler? Der Rest ist der Zähler des Bruchteils.",
          `${label(x)} = ${ms(x.w, x.n, x.d)}; ${label(y)} = ${ms(y.w, y.n, y.d)}`,
          [x, y].map((z) => wk("Bruch in gemischte Zahl umwandeln", `Wie oft passt der Nenner ${z.d} in den Zähler ${z.w * z.d + z.n}? Der Rest ist der Zähler des Bruchteils.`, `${label(z)} = ${ms(z.w, z.n, z.d)}`)),
        ),
        step(
          "Vergleiche. Setze <, > oder = ein.",
          [text(show(x), " ", relSel(cmpFrac(...valueOf(x), ...valueOf(y))), " ", show(y))],
          x.w === y.w ? `Die Ganzen sind gleich. Welchen gemeinsamen Nenner haben ${fs(x.n, x.d)} und ${fs(y.n, y.d)}?` : `Welche Zahl hat mehr Ganze: ${x.w} oder ${y.w}?`,
          `${ms(x.w, x.n, x.d)} ${relOf(cmpFrac(...valueOf(x), ...valueOf(y)))} ${ms(y.w, y.n, y.d)}`,
          (() => {
            const rel = `${ms(x.w, x.n, x.d)} ${relOf(cmpFrac(...valueOf(x), ...valueOf(y)))} ${ms(y.w, y.n, y.d)}`;
            if (x.w !== y.w) return [wk("Ganze vergleichen", `Die Ganzen sind verschieden (${x.w} und ${y.w}), sie entscheiden.`), wk("Ergebnis", "Die größere Zahl der Ganzen gehört zur größeren gemischten Zahl.", rel)];
            const D = lcm(d1, d2);
            return [
              wk("Bruchteile auf einen Nenner bringen", `Die Ganzen sind gleich. Vergleiche die Bruchteile mit dem gemeinsamen Nenner ${D}.`,
                ...[x, y].map((z) => (z.d === D ? `${fs(z.n, z.d)}` : `${fs(z.n, z.d)} = ${fs(z.n * (D / z.d), D)}`))),
              wk("Ergebnis", "Bei gleichem Nenner entscheidet der Zähler.", rel),
            ];
          })(),
          x.w === y.w
            ? `Die Ganzen sind ${x.w}. Vergleiche die Bruchteile ${fs(x.n, x.d)} und ${fs(y.n, y.d)}.`
            : `Bei ${label(x)} sind es ${x.w} Ganze, bei ${label(y)} ${y.w} Ganze.`,
        ),
      ],
    };
  }
  return vergleichGemischt(2, rng);
}

// ---------------------------------------------------------------------------
// 7.4 bruch-vergleich-zwischen

function zwischen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let guard = 0; guard < 300; guard++) {
      const N = pick(rng, [8, 10, 12, 12, 15, 16, 18, 20, 24]);
      const dens = divisorsAbove1(N).filter((d) => d < N && d <= 8);
      if (dens.length < 1) continue;
      const q = pick(rng, dens);
      const s = pick(rng, dens);
      const lo: Fr = [randInt(rng, 1, q - 1), q];
      const hi: Fr = [randInt(rng, 1, s - 1), s];
      const loN = (lo[0] * N) / lo[1];
      const hiN = (hi[0] * N) / hi[1];
      if (hiN - loN < 3 || hiN - loN > 7 || !coprime(...lo) || !coprime(...hi)) continue;
      const count = hiN - loN - 1;
      return {
        steps: [step(
          `Welche Brüche mit dem Nenner ${N} liegen zwischen ${fs(...lo)} und ${fs(...hi)}?`,
          [text(F(...lo), " = ", F(num(loN, { mistakes: [mistake(lo[0], "Erweitere auch den Zähler.", "erw-zaehler")] }), N), "      ", F(...hi), " = ", F(num(hiN, { mistakes: [mistake(hi[0], "Erweitere auch den Zähler.", "erw-zaehler")] }), N)), text("kleinster: ", F(num(loN + 1, { mistakes: [mistake(loN, `${fs(loN, N)} ist genau ${fs(...lo)} – gesucht sind Brüche dazwischen.`, "zwischen-grenze")] }), N), "   größter: ", F(num(hiN - 1, { mistakes: [mistake(hiN, `${fs(hiN, N)} ist genau ${fs(...hi)} – gesucht sind Brüche dazwischen.`, "zwischen-grenze")] }), N), "   Anzahl: ", num(count, { mistakes: [mistake(count + 2, "Die Grenzen selbst zählen nicht mit.", "zwischen-anzahl"), mistake(count + 1, "Die Grenzen selbst zählen nicht mit.", "zwischen-anzahl")] }))],
          `Erweitere beide Grenzen auf den Nenner ${N}. Welche Zähler liegen dazwischen?`,
          `${fs(...lo)} = ${fs(loN, N)}; ${fs(...hi)} = ${fs(hiN, N)}; dazwischen: ${range(loN + 1, hiN - 1).map((k) => fs(k, N)).join(", ")}`,
          [
            wk("Grenzen erweitern", `Erweitere beide Grenzen auf den Nenner ${N}.`, `${fs(...lo)} = ${fs(loN, N)}`, `${fs(...hi)} = ${fs(hiN, N)}`),
            wk("Brüche dazwischen", `Zwischen den Zählern ${loN} und ${hiN} liegen ${count} ganze Zahlen.`, range(loN, hiN).map((k) => fs(k, N)).join(" < ")),
          ],
          `Erweitere zuerst ${fs(...lo)} auf den Nenner ${N}. Multipliziere Zähler und Nenner mit derselben Zahl.`,
        )],
      };
    }
  }
  if (level === 2) {
    const lines: Content[] = [];
    const explain: string[] = [];
    const rowWorked: WorkedLine[] = [];
    let firstPair: [Fr, Fr, number] | null = null;
    for (let guard = 0; guard < 300 && lines.length < 2; guard++) {
      const N = pick(rng, [12, 12, 12, 10, 18, 20, 24]);
      const dens = divisorsAbove1(N).filter((d) => d < N);
      const q = pick(rng, dens);
      const s = pick(rng, dens);
      const lo: Fr = [pickCoprime(rng, q, 1, q - 1), q];
      const hi: Fr = [pickCoprime(rng, s, 1, s - 1), s];
      const loN = (lo[0] * N) / lo[1];
      const hiN = (hi[0] * N) / hi[1];
      if (hiN - loN !== 2 || explain.some((e) => e.startsWith(`${fs(loN, N)} <`))) continue;
      firstPair ??= [lo, hi, N];
      lines.push(text(F(...lo), " < ", F(num(loN + 1, { mistakes: [mistake(loN, "Das ist gleich groß wie der linke Bruch – er muss größer sein.", "zwischen-grenze"), mistake(hiN, "Das ist gleich groß wie der rechte Bruch – er muss kleiner sein.", "zwischen-grenze")] }), N), " < ", F(...hi)));
      explain.push(`${fs(loN, N)} < ${fs(loN + 1, N)} < ${fs(hiN, N)}`);
      rowWorked.push(wk("Auf den Nenner in der Mitte erweitern", `Erweitere beide äußeren Brüche auf den Nenner ${N}.`, `${fs(...lo)} = ${fs(loN, N)}`, `${fs(...hi)} = ${fs(hiN, N)}`, `${fs(loN, N)} < ${fs(loN + 1, N)} < ${fs(hiN, N)}`));
    }
    const pair = firstPair!;
    return {
      steps: [step("Welcher Zähler passt?", lines, "Erweitere beide äußeren Brüche auf den Nenner in der Mitte.", explain.join("; "), rowWorked,
        `Erweitere zuerst ${fs(...pair[0])} auf den Nenner ${pair[2]}. Der gesuchte Zähler liegt dann zwischen den beiden neuen Zählern.`)],
    };
  }
  for (let guard = 0; guard < 300; guard++) {
    const [b, d] = sample(rng, range(2, 9), 2);
    const a: Fr = [pickCoprime(rng, b, 1, b - 1), b];
    const c: Fr = [pickCoprime(rng, d, 1, d - 1), d];
    if (cmpFrac(...a, ...c) >= 0) continue;
    const L = lcm(b, d);
    const M = 2 * L;
    if (M > 48) continue;
    const [lo, hi] = [(a[0] * M) / b, (c[0] * M) / d];
    const midN = (lo + hi) / 2;
    const [mn, md] = reduce(midN, M);
    return {
      steps: [
        step(
          `Erweitere beide Brüche auf den Nenner ${M}.`,
          [text(F(...a), " = ", F(num(lo, { mistakes: [mistake(a[0], "Erweitere auch den Zähler.", "erw-zaehler", { row: 0 })] }), M), "      ", F(...c), " = ", F(num(hi, { mistakes: [mistake(c[0], "Erweitere auch den Zähler.", "erw-zaehler", { row: 1 })] }), M))],
          `Mit welcher Zahl musst du ${b} bzw. ${d} multiplizieren, um ${M} zu erhalten?`,
          `${fs(...a)} = ${fs(lo, M)}; ${fs(...c)} = ${fs(hi, M)}`,
          [wk("Ersten Bruch erweitern", `Multipliziere Zähler und Nenner mit ${M / b}.`, `${fs(...a)} = ${fs(lo, M)}`), wk("Zweiten Bruch erweitern", `Multipliziere Zähler und Nenner mit ${M / d}.`, `${fs(...c)} = ${fs(hi, M)}`)],
          `Erweitere zuerst ${fs(...a)} auf den Nenner ${M}. Danach den zweiten Bruch genauso.`,
        ),
        step(
          `Welcher Bruch liegt genau in der Mitte zwischen ${fs(...a)} und ${fs(...c)}? Gib ihn vollständig gekürzt an.`,
          [text("Mitte: ", fracGap(mn, md, { ...notFullyReduced(midN, M), num: [...notFullyReduced(midN, M).num, mistake(lo + hi, "Das ist die Summe der Zähler. Die Mitte liegt genau dazwischen.", "mitte-summe", { row: 0 })] }))],
          `Für ${fs(...a)} und ${fs(...c)} kennst du jetzt die erweiterten Zähler. Welche Zahl liegt genau in der Mitte?`,
          `Mitte zwischen ${fs(lo, M)} und ${fs(hi, M)}: ${fs(midN, M)}${md !== M ? ` = ${fs(mn, md)}` : ""}`,
          [
            wk("Zähler in der Mitte", `Der Zähler in der Mitte liegt genau zwischen ${lo} und ${hi}.`, `(${lo} + ${hi}) : 2 = ${midN}`),
            wk("Vollständig kürzen", md !== M ? `Kürze ${fs(midN, M)} vollständig.` : `${fs(midN, M)} lässt sich nicht weiter kürzen.`, ...(md !== M ? [`${fs(midN, M)} = ${fs(mn, md)}`] : [fs(midN, M)])),
          ],
          `Die erweiterten Zähler sind ${lo} und ${hi}. Welche Zahl liegt genau in der Mitte?`,
        ),
      ],
    };
  }
  return zwischen(2, rng);
}

// ---------------------------------------------------------------------------
// 7.5 quotient-verteilen

const DIST: { many: string; one: string; ctx: string; fem: boolean }[] = [
  { many: "Pizzen", one: "Pizza", ctx: "pizza", fem: true },
  { many: "Pfannkuchen", one: "Pfannkuchen", ctx: "pfannkuchen", fem: false },
  { many: "Waffeln", one: "Waffel", ctx: "waffel", fem: true },
  { many: "Tafeln Schokolade", one: "Tafel Schokolade", ctx: "schokolade", fem: true },
  { many: "Baguettes", one: "Baguette", ctx: "baguette", fem: false },
  { many: "Melonen", one: "Melone", ctx: "melone", fem: true },
  { many: "Bleche Kuchen", one: "Blech Kuchen", ctx: "kuchen", fem: false },
  { many: "Müsliriegel", one: "Müsliriegel", ctx: "riegel", fem: false },
];
const WHO = ["Kinder", "Freundinnen", "Freunde", "Mitglieder der Theater-AG", "Spielerinnen"];

function shareGap(w: number, n: number): Inline {
  const q = Math.floor(w / n);
  const r = w % n;
  if (q === 0) return fracGap(w, n, { num: [mistake(1, `Es werden ${w} Ganze verteilt, nicht nur eins.`, "verteilen-zaehler-eins", { row: 1 })], den: [mistake(w, "Der Nenner ist die Anzahl der Personen.", "verteilen-nenner-ganze", { row: 1 })], swapRow: 1 });
  return mixedGap(q, r, n, { whole: [mistake(q + 1, "So viele Ganze reichen nicht für alle.", "verteilen-ganze-zu-viele", { row: 0 })], num: [mistake(n - r, "Wie viele Ganze bleiben nach dem Verteilen übrig? Die werden geteilt.", "verteilen-rest", { row: 1 })], swapRow: 2 });
}
/** Lösungsweg zu „Wie viel bekommt jede Person?“ (Zeilen passen zu den Zeilen der Fehler in shareGap) */
function shareWorked(w: number, n: number): WorkedLine[] {
  const q = Math.floor(w / n);
  const r = w % n;
  if (q === 0) return [
    wk("Ganze aufteilen", `Jedes Ganze wird in ${n} gleich große Stücke geteilt. Jede Person bekommt von jedem Ganzen ein Stück.`),
    wk("Anteil schreiben", `${w} ${w === 1 ? "Ganzes" : "Ganze"} geteilt durch ${n} Personen.`, `${w} : ${n} = ${fs(w, n)}`),
  ];
  return [
    wk("Ganze verteilen", `Jede Person bekommt zuerst ${q} ${q === 1 ? "Ganzes" : "Ganze"}.`, `${q} · ${n} = ${q * n}`),
    wk("Rest teilen", `Von den ${w} Ganzen bleiben ${r} übrig. Sie werden auf ${n} Personen geteilt.`, `${w} − ${q * n} = ${r}`, `${r} : ${n} = ${fs(r, n)}`),
    wk("Ergebnis", `Jede Person bekommt ${q} ${q === 1 ? "Ganzes" : "Ganze"} und ${fs(r, n)}.`, `${w} : ${n} = ${ms(q, r, n)}`),
  ];
}
const shareText = (w: number, n: number) => (w < n ? fs(w, n) : ms(Math.floor(w / n), w % n, n));

function verteilen(level: Level, rng: Rng): Draft {
  const item = pick(rng, DIST);
  const who = pick(rng, WHO);
  const pickPair = (bigger: boolean): [number, number] => {
    for (;;) {
      const n = randInt(rng, 2, 10);
      const w = bigger ? randInt(rng, n + 1, 3 * n) : randInt(rng, 1, n - 1);
      if (w % n !== 0 && coprime(w, n)) return [w, n];
    }
  };
  if (level < 3) {
    const [w, n] = pickPair(level === 2);
    // Sachskizze (F028): die ungeteilten Ganzen und die Personen; geteilt und eingefärbt erst im Lösungsweg
    const pic = sharePic(item.ctx, true);
    const drawn = pic && w <= shareMax(pic) && n <= 8;
    const people = range(1, n).map(String);
    const worked = shareWorked(w, n);
    if (pic && drawn) {
      const q = Math.floor(w / n);
      const wholes = range(0, w - 1).map((i) => (i < q * n
        ? shareWhole(pic, undefined, [{ n: 1, color: SHARE_COLORS[i % n], label: people[i % n] }])
        : shareWhole(pic, n, people.map((p, k) => ({ n: 1, color: SHARE_COLORS[k], label: p })))));
      const last = worked.length - 1;
      worked[last] = wkShow(worked[last], { t: "share", shape: pic.shape, wholes, recipients: people });
    }
    return {
      context: "verteilen: " + item.ctx,
      intro: [text(`${w === 1 ? (item.fem ? "Eine" : "Ein") : w} ${w === 1 ? item.one : item.many} ${w === 1 ? "wird" : "werden"} gerecht auf ${n} ${who} verteilt.`),
        ...(pic && drawn ? [sharePicture(pic, range(1, w).map(() => shareWhole(pic)), people)] : [])],
      steps: [step(
        `Wie viel bekommt jede Person? ${level === 2 ? "Schreibe als gemischte Zahl." : "Schreibe als Bruch."}`,
        [text("jede Person: ", shareGap(w, n), ` ${item.one}`)],
        level === 1 ? `Teile jedes Ganze in ${n} Stücke. Jede Person bekommt von jedem Ganzen ein Stück.` : `Wie viele Ganze kann jede Person bekommen? Was bleibt übrig und wird geteilt?`,
        level === 1 ? `${w} : ${n} = ${fs(w, n)}` : `${w} : ${n} = ${Math.floor(w / n)} Rest ${w % n}; ${ms(Math.floor(w / n), w % n, n)}`,
        worked,
      )],
    };
  }
  // Stufe 3: Was ändert sich?
  const [w, n] = pickPair(rng() < 0.5);
  const morePeople = rng() < 0.5;
  const [w2, n2] = morePeople ? [w, n + 1] : [w + 1, n];
  if (!coprime(w2, n2) || (w2 >= n2 && !coprime(w2 % n2, n2)) || w2 % n2 === 0) return verteilen(3, rng);
  const bigger = cmpFrac(w2, n2, w, n) > 0;
  return {
    context: "aendern: " + item.ctx,
    intro: [text(`${w === 1 ? (item.fem ? "Eine" : "Ein") : w} ${w === 1 ? item.one : item.many} ${w === 1 ? "soll" : "sollen"} gerecht auf ${n} ${who} verteilt werden. ${morePeople ? "Dann kommt noch eine Person dazu." : `Dann kommt noch ${item.fem ? "eine" : "ein"} ${item.one} dazu.`}`)],
    steps: [
      step("Wie viel bekommt jede Person zuerst?", [text("zuerst: ", shareGap(w, n), ` ${item.one}`)], "Teile die Anzahl der Ganzen durch die Anzahl der Personen.", `${w} : ${n} = ${shareText(w, n)}`, shareWorked(w, n)),
      step("Wie viel bekommt jede Person danach?", [text("danach: ", shareGap(w2, n2), ` ${item.one}`)], morePeople ? "Jetzt wird durch eine Person mehr geteilt." : "Jetzt wird ein Ganzes mehr verteilt.", `${w2} : ${n2} = ${shareText(w2, n2)}`, shareWorked(w2, n2)),
      step("Bekommt jede Person danach mehr oder weniger?", [text("Jede Person bekommt danach ", sel(["mehr", "weniger"], bigger ? 0 : 1, (label) => oc(
        "Vergleiche die beiden Ergebnisse noch einmal.", "Vergleich falsch", `Du hast angenommen, dass jede Person danach ${label} bekommt.`,
        morePeople ? "Wenn sich mehr Personen dieselbe Menge teilen, bekommt jede weniger." : "Wenn gleich viele Personen mehr Ganze teilen, bekommt jede mehr.",
        "Vergleiche die beiden Anteile, die du oben ausgerechnet hast.", "Verglichen werden die beiden ausgerechneten Anteile.")), ".")], morePeople ? "Mehr Personen teilen sich gleich viel." : "Gleich viele Personen teilen sich mehr.", `${shareText(w, n)} ${bigger ? "<" : ">"} ${shareText(w2, n2)}; ${bigger ? "mehr" : "weniger"}`,
        [wk("Ergebnisse vergleichen", "Vergleiche den Anteil von vorher mit dem Anteil von danach.", `${shareText(w, n)} ${bigger ? "<" : ">"} ${shareText(w2, n2)}`), wk("Antwort", `Danach bekommt jede Person ${bigger ? "mehr" : "weniger"}.`)]),
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.5 quotient-bruch-schreiben

function bruchSchreiben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pairs: [number, number][] = [];
    const [a, b] = sample(rng, range(2, 9), 2);
    pairs.push([a, b], [b, a]);
    while (pairs.length < 4) {
      const [x, y] = sample(rng, range(1, 12), 2);
      if (!pairs.some(([p, q]) => p === x && q === y)) pairs.push([x, y]);
    }
    const left = shuffle(rng, pairs);
    const right = shuffle(rng, pairs.map(([x, y]) => fs(x, y)));
    return {
      steps: [step(
        "Ordne jedem Quotienten den passenden Bruch zu.",
        [matchContent(left.map(([x, y]) => `${x} : ${y}`), right, left.map(([x, y]) => right.indexOf(fs(x, y))), (l, r) => {
          const [x, y] = l.split(" : ").map(Number);
          return r === fs(y, x)
            ? oc("Prüfe, welche Zahl in den Zähler und welche in den Nenner gehört.", "Zähler und Nenner vertauscht", "Du hast Zähler und Nenner vertauscht.",
              "Die Zahl vor dem Geteiltzeichen kommt in den Zähler, die Zahl dahinter in den Nenner.", "Schreibe die Zahl vor dem Geteiltzeichen oben und die Zahl dahinter unten.", `${l} = ${fs(x, y)}: vorn steht der Zähler.`)
            : oc("Prüfe die beiden Zahlen dieses Bruchs noch einmal.", "Falscher Bruch", "Dieser Bruch gehört zu einer anderen Aufgabe.",
              "Die Zahl vor dem Geteiltzeichen kommt in den Zähler, die Zahl dahinter in den Nenner.", "Vergleiche Zähler und Nenner des Bruchs mit den beiden Zahlen der Aufgabe.", `${l} = ${fs(x, y)}.`);
        })],
        "Die Zahl vor dem Geteiltzeichen kommt in den Zähler, die Zahl dahinter in den Nenner.",
        left.map(([x, y]) => `${x} : ${y} = ${fs(x, y)}`).join("; "),
        left.map(([x, y]) => wk("Quotient als Bruch", "Die Zahl vor dem Geteiltzeichen ist der Zähler, die Zahl dahinter der Nenner.", `${x} : ${y} = ${fs(x, y)}`)),
      )],
    };
  }
  if (level === 2) {
    const rows: [number, number][] = [];
    while (rows.length < 3) {
      const d = randInt(rng, 2, 12);
      const q = randInt(rng, 2, 12);
      if (!rows.some(([x, y]) => x === q * d && y === d)) rows.push([q * d, d]);
    }
    return {
      steps: [step(
        "Schreibe den Bruch als Quotienten und rechne aus.",
        rows.map(([n, d]) => text(F(n, d), " = ", num(n, { mistakes: [mistake(d, "Der Zähler wird geteilt – er steht vorn.", "quot-zaehler-vorn")] }), " : ", num(d, { mistakes: [mistake(n, "Der Nenner ist der Teiler – er steht hinten.", "quot-nenner-hinten")] }), " = ", num(n / d, { mistakes: [mistake(n - d, "Teile den Zähler durch den Nenner – nicht subtrahieren.", "bruch-subtrahiert")] }))),
        "Der Bruchstrich bedeutet „geteilt durch“: Zähler : Nenner.",
        rows.map(([n, d]) => `${fs(n, d)} = ${n} : ${d} = ${n / d}`).join("; "),
        rows.map(([n, d]) => wk("Bruch als Division", "Der Bruchstrich bedeutet „geteilt durch“: Zähler geteilt durch Nenner.", `${fs(n, d)} = ${n} : ${d}`, `${n} : ${d} = ${n / d}`)),
      )],
    };
  }
  const lines: Content[] = [];
  const explain: string[] = [];
  const workedLines7: WorkedLine[] = [];
  for (let guard = 0; guard < 100 && lines.length < 2; guard++) {
    const b = randInt(rng, 2, 9);
    const a = pickCoprime(rng, b, 1, b - 1);
    const g = randInt(rng, 2, 8);
    if (lines.length === 0) {
      lines.push(text(`${a * g} : ${b * g} = `, fracGap(a, b, notFullyReduced(a * g, b * g)), "  (vollständig gekürzt)"));
      explain.push(`${a * g} : ${b * g} = ${fs(a * g, b * g)} = ${fs(a, b)}`);
      workedLines7.push(wk("Quotient als Bruch", "Ein Quotient ist ein Bruch. Kürze danach vollständig.", `${a * g} : ${b * g} = ${fs(a * g, b * g)}`, `${fs(a * g, b * g)} = ${fs(a, b)}`));
    } else {
      lines.push(text(num(a * g, { mistakes: [mistake(a, `Der Quotient hat den Teiler ${b * g}. Erweitere ${fs(a, b)} auf den Nenner ${b * g}.`, "quot-nicht-erweitert")] }), ` : ${b * g} = `, F(a, b)));
      explain.push(`${fs(a, b)} = ${fs(a * g, b * g)} = ${a * g} : ${b * g}`);
      workedLines7.push(wk("Bruch als Quotient", "Erweitere den Bruch auf den Nenner der Division.", `${fs(a, b)} = ${fs(a * g, b * g)}`, `${fs(a * g, b * g)} = ${a * g} : ${b * g}`));
    }
  }
  return {
    steps: [step(
      "Ergänze.",
      lines,
      "Ein Quotient a : b ist der Bruch $\\displaystyle \\frac{a}{b}$. Danach kannst du kürzen oder erweitern.",
      explain.join("; "),
      workedLines7,
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.5 quotient-gemischt-division

function gemischtDivision(level: Level, rng: Rng): Draft {
  let d = 0;
  let N = 0;
  for (let guard = 0; guard < 200; guard++) {
    d = level === 1 ? randInt(rng, 2, 6) : randInt(rng, 3, 12);
    N = level === 1 ? randInt(rng, d + 1, 30) : randInt(rng, 20, 99);
    if (N % d !== 0 && coprime(N % d, d)) break;
  }
  const q = Math.floor(N / d);
  const r = N % d;
  const word = DEN_WORD[d] ?? `${d}tel`;
  const conv = step(
    `Wandle ${fs(N, d)} durch Division in eine gemischte Zahl um.`,
    [
      text(`${N} : ${d} = `, num(q, { mistakes: [mistake(q + 1, `${q + 1} · ${d} = ${(q + 1) * d} ist schon zu groß.`, "ganze-zu-viele"), mistake(q - 1, "Es passt noch einmal mehr hinein.", "ganze-zu-wenige")] }), " Rest ", num(r, { mistakes: [mistake(d - r, "Rechne nach: Zähler minus Ganze · Nenner.", "rest-rechnen")] })),
      text(F(N, d), " = ", mixedGap(q, r, d, { whole: [mistake(r, "Das Ergebnis der Division sind die Ganzen, der Rest kommt in den Zähler.", "division-rollen")], num: [mistake(q, "Der Rest kommt in den Zähler, das Ergebnis der Division sind die Ganzen.", "division-rollen")], den: [mistake(q, "Der Nenner bleibt gleich.", "nenner-bleibt-gemischt")] })),
    ],
    `Wie oft passt ${d} in ${N}? Was bleibt übrig?`,
    `${N} : ${d} = ${q} Rest ${r} → ${ms(q, r, d)}`,
    [
      wk("Division mit Rest", `Wie oft passt ${d} in ${N}? Was bleibt übrig?`, `${N} : ${d} = ${q} Rest ${r}`),
      wk("Gemischte Zahl schreiben", "Das Ergebnis sind die Ganzen, der Rest wird der Zähler, der Nenner bleibt.", `${fs(N, d)} = ${ms(q, r, d)}`),
    ],
  );
  if (level < 3) return { steps: [conv] };
  // Länge und Form der Aussagen wechseln, damit die richtige nicht an ihrer Länge zu erkennen ist
  const okPool = [
    `Der Rest ${r} gibt an, wie viele ${word} nach den Ganzen übrig bleiben.`,
    `Nach den Ganzen bleiben ${r} ${word} übrig – das ist der Bruchteil.`,
    `Der Rest ${r} zählt die ${word}, für die kein volles Ganzes mehr reicht.`,
    `Der Rest ${r} zählt die übrigen ${word}.`,
    `Der Rest ${r} sind die ${word}, die übrig bleiben.`,
  ];
  const ganzePool = [`Der Rest ${r} ist die Anzahl der Ganzen.`, `Der Rest ${r} sagt, wie oft der Nenner in den Zähler passt.`, `Der Rest ${r} ist die Anzahl der Ganzen, deshalb steht er im Zähler.`, `Der Rest ${r} zeigt die Ganzen an, die noch dazukommen.`];
  const nennerPool = [`Der Rest ${r} wird der neue Nenner.`, `Der Rest ${r} wird der neue Nenner des Bruchs.`, `Der Rest ${r} ersetzt den Nenner, weil sich die Einteilung ändert.`, `Der Rest ${r} ist der neue Nenner.`];
  const wegPool = [`Der Rest ${r} fällt weg, weil man nur mit Ganzen rechnet.`, `Der Rest ${r} gehört nicht zur Zahl, nur die Ganzen zählen.`, `Der Rest ${r} ist zu klein und wird bei gemischten Zahlen weggelassen.`, `Der Rest ${r} wird weggelassen.`];
  let correct = pick(rng, okPool);
  let wrongs = [pick(rng, ganzePool), pick(rng, nennerPool), pick(rng, wegPool)];
  // die richtige Aussage soll nicht öfter als der Zufall die längste sein
  for (let tries = 0; tries < 8 && wrongs.every((w) => w.length < correct.length) && rng() < 0.75; tries++) {
    correct = pick(rng, okPool);
    wrongs = [pick(rng, ganzePool), pick(rng, nennerPool), pick(rng, wegPool)];
  }
  const restCard = (label: string): OptCard => {
    if (ganzePool.includes(label)) return { ...oc("Prüfe, was der Rest bei der Division bedeutet.", "Rest ist keine Ganze", "Du hast den Rest mit den Ganzen verwechselt.",
      "Die Ganzen sind das Ergebnis der Division. Der Rest sagt, wie viele Teile noch übrig sind.", "Überlege: Was bleibt übrig, wenn alle vollständigen Ganzen schon abgezogen sind?", "Der Rest zählt die übrigen Teile, nicht die Ganzen."), row: 0 };
    if (nennerPool.includes(label)) return { ...oc("Prüfe, was im Nenner der gemischten Zahl steht.", "Rest wird Nenner", "Du hast angenommen, dass sich der Nenner ändert.",
      "Beim Umschreiben ändert sich die Einteilung nicht: Der Nenner bleibt gleich.", "Vergleiche den Nenner der gemischten Zahl mit dem Nenner des Bruchs.", "Der Nenner bleibt, der Rest steht im Zähler."), row: 1 };
    return { ...oc("Prüfe, ob nach den Ganzen wirklich nichts mehr übrig ist.", "Rest weggelassen", "Du hast angenommen, dass der Rest nicht zur Zahl gehört.",
      "Der Rest sind noch Teile eines weiteren Ganzen und gehört zur Zahl.", "Überlege: Sind alle Teile schon in den Ganzen verbraucht?", "Der Rest gehört als Bruchteil zur Zahl."), row: 1 };
  };
  return {
    steps: [
      conv,
      step(
        `Warum steht der Rest ${r} im Zähler des Bruchteils?`,
        [choice(rng, correct, wrongs, restCard)],
        `Der Rest ${r} steht für ${r} von ${d} Teilen. Welchen Platz bekommt er in der gemischten Zahl?`,
        `${q} Ganze sind ${q * d} ${word}. Übrig bleiben ${r} ${word} – das ist ${fs(r, d)}.`,
        [
          wk("Ganze in Teile umrechnen", `${q} Ganze sind ${q * d} ${word}.`, `${q} · ${d} = ${q * d}`),
          wk("Übrige Teile bestimmen", `Die übrigen ${word} sind der Bruchteil ${fs(r, d)}.`, `${N} − ${q * d} = ${r}`),
        ],
        `Rechne zuerst ${q} · ${d} = ${q * d}. Übrig bleiben dann ${N} − ${q * d} = ${r}.`,
      ),
    ],
  };
}

// ---------------------------------------------------------------------------
// 7.5 quotient-null

function quotientNull(level: Level, rng: Rng): Draft {
  const a = randInt(rng, 2, 20);
  const b = randInt(rng, 2, 12);
  const RF = ["richtig", "falsch"];
  interface St { s: string; ok: boolean; why: string }
  const zaehler: St[] = [
    { s: `0/${a} = 0`, ok: true, why: `0 geteilt durch ${a} ist 0, denn 0 · ${a} = 0.` },
    { s: `0 : ${a} = 0`, ok: true, why: `Probe: 0 · ${a} = 0, also stimmt es.` },
    { s: `0/${a} = ${a}`, ok: false, why: `Probe: ${a} · ${a} ergibt nicht 0.` },
    { s: `0/${a} = 1`, ok: false, why: `Probe: 1 · ${a} ergibt nicht 0.` },
    { s: `Werden 0 Pizzen auf ${a} Kinder verteilt, bekommt jedes Kind 0 Pizza.`, ok: true, why: "Wo nichts verteilt wird, bekommt niemand etwas." },
    { s: `0/${a} ist kleiner als 1/${a}.`, ok: true, why: "0 Teile sind weniger als 1 Teil." },
  ];
  const nenner: St[] = [
    { s: `${b}/0 = 0`, ok: false, why: `Probe: 0 · 0 ergibt nicht ${b}.` },
    { s: `${b}/0 = ${b}`, ok: false, why: `Probe: ${b} · 0 ergibt nicht ${b}.` },
    { s: `${b} : 0 kann man nicht ausrechnen.`, ok: true, why: `Keine Zahl mal 0 ergibt ${b}.` },
    { s: "Im Nenner eines Bruchs darf keine 0 stehen.", ok: true, why: "Durch 0 kann man nicht teilen." },
    { s: `${b} Pizzen kann man nicht auf 0 Kinder verteilen.`, ok: true, why: "Es gibt niemanden, der etwas bekommen könnte." },
    { s: `${b} : 0 = 0, weil 0 · ${b} = 0 ist.`, ok: false, why: `Bei ${b} : 0 müsste ein Ergebnis mal 0 die Zahl ${b} ergeben. Die Rechnung 0 · ${b} = 0 prüft etwas anderes.` },
  ];
  if (level < 3) {
    let rows: St[];
    if (level === 1) {
      // Anteil richtiger Aussagen etwa 45 % (bei vier Zeilen ein bis drei richtige)
      const flags = quota(rng, 4, 0.45);
      const right = shuffle(rng, zaehler.filter((x) => x.ok));
      const wrong = shuffle(rng, zaehler.filter((x) => !x.ok));
      rows = flags.map((f) => (f ? right.pop() : wrong.pop())).filter((x): x is St => !!x);
      if (rows.length < 4) rows = sample(rng, zaehler, 4);
    } else {
      const flags = quota(rng, 4, 0.45);
      const chosen = [...sample(rng, nenner, 3), ...sample(rng, zaehler, 1)];
      const right = shuffle(rng, chosen.filter((x) => x.ok));
      const wrong = shuffle(rng, chosen.filter((x) => !x.ok));
      rows = flags.map((f) => (f && right.length ? right.pop() : wrong.length ? wrong.pop() : right.pop())).filter((x): x is St => !!x);
      if (rows.length < 4) rows = shuffle(rng, chosen);
    }
    rows = shuffle(rng, rows);
    const rule = "Ein Quotient ist richtig, wenn Ergebnis mal Teiler die geteilte Zahl ergibt. Durch 0 kann man nicht teilen.";
    return {
      steps: [step(
        "Richtig oder falsch?",
        [{ t: "table", head: [["Aussage"], ["stimmt"]], rows: rows.map((row): Inline[][] => [[row.s], [sel(RF, row.ok ? 0 : 1, (label) => (label === RF[0]
          ? oc("Mach die Probe noch einmal.", "Falsches bestätigt", "Du hast die Aussage für richtig gehalten, aber sie hält der Probe nicht stand.", rule, "Prüfe mit der Umkehraufgabe: Ergebnis mal Teiler muss die geteilte Zahl ergeben.", row.why)
          : oc("Mach die Probe noch einmal.", "Richtiges bezweifelt", "Du hast die Aussage für falsch gehalten, obwohl sie zur Probe und zur Vorstellung vom Verteilen passt.", rule, "Prüfe mit der Umkehraufgabe: Ergebnis mal Teiler muss die geteilte Zahl ergeben.", row.why)))]]) }],
        level === 1 ? `Stell dir vor: 0 Pizzen werden auf ${a} Kinder verteilt.` : `Mach die Probe: Welche Zahl mal 0 ergibt ${b}?`,
        rows.map((row) => `${row.s} → ${row.ok ? "richtig" : "falsch"}`).join("; "),
        rows.map((row) => wk(row.ok ? "Aussage stimmt" : "Aussage stimmt nicht", row.why)),
      )],
    };
  }
  const variant = randInt(rng, 0, 2);
  if (variant === 2) {
    const name = pick(rng, NAMES);
    const options = [`0 : ${a} = 0, denn 0 · ${a} = 0.`, `0 : ${a} = ${a}, denn man teilt ja durch ${a}.`, `0 : ${a} kann man nicht ausrechnen.`, `0 : ${a} = 1.`];
    return {
      intro: [text(`${name} rechnet: 0 : ${a} = ${a}.`)],
      steps: [step(
        "Was stimmt?",
        [choice(rng, options[0], options.slice(1), (label) => (label === options[1]
          ? oc("Prüfe das Ergebnis mit der Probe.", "Teiler als Ergebnis", `Du hast den Teiler als Ergebnis genommen. Die Probe ${a} · ${a} ergibt nicht 0.`, "0 geteilt durch eine Zahl ergibt 0.", `Mach die Probe: Welche Zahl mal ${a} ergibt 0?`, "Das Ergebnis ist nicht der Teiler.")
          : label === options[2]
            ? oc("Prüfe, durch welche Zahl hier geteilt wird.", "Mit Teilen durch 0 verwechselt", "Du hast das Teilen von 0 mit dem Teilen durch 0 verwechselt.", "Nur das Teilen durch 0 ist nicht möglich. Die Zahl 0 selbst darf geteilt werden.", `Achte darauf, welche Zahl der Teiler ist: ${a} oder 0?`, `Hier wird durch ${a} geteilt, nicht durch 0.`)
            : oc("Prüfe das Ergebnis mit der Probe.", "1 angenommen", "Du hast angenommen, dass 0 geteilt durch eine Zahl 1 ergibt.", "Eine Zahl mal 1 ergibt sich selbst, nicht 0.", `Mach die Probe: Ergibt 1 · ${a} die Zahl 0?`, "Das Ergebnis ist nicht 1.")))],
        `Stell dir vor: 0 Kekse werden auf ${a} Kinder verteilt.`,
        `Jedes Kind bekommt 0 Kekse. Probe: 0 · ${a} = 0.`,
        [wk("Vorstellung", `Wenn 0 Kekse auf ${a} Kinder verteilt werden, bekommt jedes Kind 0 Kekse.`), wk("Probe", "Ergebnis mal Teiler muss die geteilte Zahl ergeben.", `0 · ${a} = 0`)],
      )],
    };
  }
  if (variant === 1) {
    const options = [
      `Es gibt keine Zahl, die mal 0 genau ${b} ergibt.`,
      `Weil ${b} : 0 = 0 ist.`,
      `Weil ${b} : 0 = ${b} ist.`,
      `Weil ${b} größer als 0 ist.`,
    ];
    return {
      steps: [step(
        `Warum kann man ${b} : 0 nicht ausrechnen?`,
        [choice(rng, options[0], options.slice(1), (label) => (label === options[1]
          ? oc("Prüfe das Ergebnis mit der Probe.", "Probe nicht gemacht", "Du hast angenommen, dass das Ergebnis 0 ist. Die Probe 0 · 0 ergibt aber nicht die geteilte Zahl.", "Bei einer Division muss Ergebnis mal Teiler die geteilte Zahl ergeben.", "Probiere aus: Welche Zahl mal 0 ergibt die geteilte Zahl?", "Mit dem Ergebnis 0 geht die Probe nicht auf.")
          : label === options[2]
            ? oc("Prüfe das Ergebnis mit der Probe.", "Probe nicht gemacht", "Du hast angenommen, dass das Ergebnis die geteilte Zahl selbst ist. Mal 0 ergibt aber immer 0.", "Bei einer Division muss Ergebnis mal Teiler die geteilte Zahl ergeben.", "Probiere aus: Was ergibt jede Zahl mal 0?", "Jede Zahl mal 0 ergibt 0.")
            : oc("Prüfe, ob dieser Grund etwas mit dem Teilen durch 0 zu tun hat.", "Falscher Grund", "Du hast einen Grund genannt, der nicht erklärt, warum das Teilen durch 0 nicht geht.", "Durch 0 kann man nicht teilen, weil keine Zahl mal 0 etwas anderes als 0 ergibt.", "Mach die Probe: Was ergibt eine Zahl mal 0?", "Der Grund ist die Probe: Keine Zahl mal 0 ergibt die geteilte Zahl.")))],
        `Mach die Probe: ${b} : 0 = ☐ müsste bedeuten ☐ · 0 = ${b}.`,
        `Jede Zahl mal 0 ergibt 0, nie ${b}. Deshalb gibt es kein Ergebnis für ${b} : 0.`,
        [wk("Probe ansetzen", `${b} : 0 = ☐ würde bedeuten: ☐ · 0 = ${b}.`), wk("Probe prüfen", `Jede Zahl mal 0 ergibt 0, nie ${b}. Es gibt also kein Ergebnis.`)],
      )],
    };
  }
  const options = [
    `Weil 0 · ${a} = 0 ist.`,
    "Weil man durch 0 nicht teilen kann.",
    `Weil ${a} · 0 = ${a} ist.`,
    "Weil 0 kein Zähler sein darf.",
  ];
  return {
    steps: [step(
      `Warum ist 0 : ${a} = 0?`,
      [choice(rng, options[0], options.slice(1), (label) => (label === options[1]
        ? oc("Prüfe, durch welche Zahl hier geteilt wird.", "Mit Teilen durch 0 verwechselt", "Du hast das Teilen von 0 mit dem Teilen durch 0 verwechselt.", "Nur das Teilen durch 0 ist nicht möglich. Die Zahl 0 selbst darf geteilt werden.", `Achte darauf, welche Zahl der Teiler ist: ${a} oder 0?`, `Hier wird durch ${a} geteilt, nicht durch 0.`)
        : label === options[2]
          ? oc("Prüfe die Rechnung mit 0.", "Mal 0 falsch", `Du hast ${a} · 0 = ${a} gerechnet. Jede Zahl mal 0 ergibt aber 0.`, "Eine Zahl mal 0 ergibt immer 0.", "Rechne die Probe noch einmal: Welche Zahl mal dem Teiler ergibt 0?", "Mal 0 ergibt immer 0.")
          : oc("Prüfe, ob 0 wirklich nicht im Zähler stehen darf.", "Zähler 0 bezweifelt", "Du hast angenommen, dass 0 nicht im Zähler stehen darf.", "Im Zähler darf 0 stehen. Im Nenner darf keine 0 stehen.", "Frage dich: Um welche Zahl geht es beim Teilen – um den Zähler oder um den Nenner?", "Im Zähler darf 0 stehen, nur im Nenner nicht.")))],
      `Mach die Probe: Welche Zahl mal ${a} ergibt 0?`,
      `0 : ${a} = 0, denn 0 · ${a} = 0. Hier wird durch ${a} geteilt, nicht durch 0.`,
      [wk("Probe ansetzen", `0 : ${a} = ☐ würde bedeuten: ☐ · ${a} = 0.`), wk("Probe prüfen", `0 · ${a} = 0 stimmt. Hier wird durch ${a} geteilt, nicht durch 0.`, `0 · ${a} = 0`)],
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.5 quotient-situation-zuordnen

function situationZuordnen(level: Level, rng: Rng): Draft {
  const item = pick(rng, DIST);
  type Sit = { text: string; label: string; key: string; kind: "part" | "share" | "mixed"; info: string };
  const sits: Sit[] = [];
  const one = (w: number) => (w === 1 ? `${item.fem ? "Eine" : "Ein"} ${item.one} wird` : `${w} ${item.many} werden`);
  const part = (n: number, d: number): Sit => ({ text: `${item.fem ? "Eine" : "Ein"} ${item.one} wird in ${d} gleiche Stücke geteilt. Du nimmst ${n} davon.`, label: fs(n, d), key: `${n}/${d}`, kind: "part", info: `Das Ganze ist in ${d} gleiche Stücke geteilt, ${n} werden genommen.` });
  const share = (w: number, n: number): Sit => ({ text: `${one(w)} gerecht auf ${n} Kinder verteilt. So viel bekommt ein Kind.`, label: w > n && level === 3 ? ms(Math.floor(w / n), w % n, n) : fs(w, n), key: `${w}/${n}`, kind: "share", info: `${w} Ganze werden gerecht auf ${n} Kinder verteilt.` });
  const mixedWhole = (w: number, r: number, d: number): Sit => ({ text: `${w === 1 ? (item.fem ? "Eine ganze" : "Ein ganzer") : w + " ganze"} ${w === 1 ? item.one : item.many} und ${r} von ${d} Stücken ${item.fem ? "einer weiteren" : "eines weiteren"}.`, label: ms(w, r, d), key: `${w * d + r}/${d}`, kind: "mixed", info: `${w} ganze und ${r} von ${d} Stücken.` });
  const values = new Set<string>();
  const labels = new Set<string>();
  const add = (s: Sit) => {
    const [p, q] = s.key.split("/").map(Number);
    const v = reduce(p, q).join("/");
    if (values.has(v) || labels.has(s.label)) return;
    values.add(v);
    labels.add(s.label);
    sits.push(s);
  };
  for (let guard = 0; guard < 300 && sits.length < 4; guard++) {
    const d = randInt(rng, 2, 9);
    if (level === 1) add(part(randInt(rng, 1, d - 1), d));
    else if (level === 2) {
      if (sits.length === 0) { const [x, y] = sample(rng, range(2, 8), 2).sort((p, q) => p - q); add(part(x, y)); add(share(y, x)); continue; }
      const w = randInt(rng, 1, 2 * d);
      if (rng() < 0.5) add(part(randInt(rng, 1, d - 1), d));
      else if (w % d !== 0) add(share(w, d));
    } else {
      const r = pickCoprime(rng, d, 1, d - 1);
      const w = randInt(rng, 1, 3);
      if (rng() < 0.5) add(share(w * d + r, d));
      else add(mixedWhole(w, r, d));
    }
  }
  const right = shuffle(rng, sits.map((s) => s.label));
  // Bildkarten (F027): Situationen mit Stücken als Bild (Teile genommen bzw. Ganze und Stücke). Kommt Verteilen vor, bleibt
  // die Aufgabe bei Sätzen – ein Bild von vielen Ganzen und Kindern würde zu groß, die gemischte Zahl soll gerechnet werden.
  const pic = sharePic(item.ctx, true);
  const cardOfSit = (s: Sit): Content => {
    const [p, d] = s.key.split("/").map(Number);
    if (s.kind === "part" && pic) return { t: "share", shape: pic.shape, wholes: [shareWhole(pic, d, [{ n: p, color: "blue" }])] };
    const w = Math.floor(p / d);
    // Kreis-Gegenstände (Pizza, Pfannkuchen …): ganze Stücke und ein geteiltes als Bild, damit der Sachbezug bleibt
    if (pic?.shape === "circle" && w <= 3) return { t: "share", shape: "circle", wholes: [...range(1, w).map(() => shareWhole(pic, undefined, [{ n: 1, color: "blue" }])), shareWhole(pic, d, [{ n: p % d, color: "blue" }])] };
    return { t: "share", shape: "bar", wholes: [...range(1, w).map((): ShareWhole => ({ segs: [{ n: 1, color: "blue" }] })), { parts: d, segs: [{ n: p % d, color: "blue" }] }] };
  };
  // nur wenn jede Karte ein Bild ist – Sätze in schmalen Kärtchen lesen sich schlecht
  const cards = sits.every((s) => s.kind !== "share") && !!pic;
  const names = right.map((_, k) => String.fromCharCode(65 + k));
  const cardOrder = right.map((label) => sits.find((s) => s.label === label)!);
  const oldMatch: Content = { t: "match", left: sits.map((s) => s.text), right, answer: sits.map((s) => right.indexOf(s.label)) };
  const cardCheck = (number: string, name: string): OptCard => {
    const sit = cardOrder[names.indexOf(name)];
    const [x, y] = sit.label.split("/").map(Number);
    const swapped = sit.kind !== "mixed" && number === `${y}/${x}`;
    const rule = sit.kind === "part" ? "Der Nenner ist die Zahl der gleichen Stücke, der Zähler die Zahl der genommenen Stücke."
      : sit.kind === "share" ? "Bei gerechtem Verteilen ist Ganze : Personen der Anteil für eine Person."
        : "Ganze und ein Bruchteil bilden zusammen eine gemischte Zahl.";
    return swapped
      ? oc("Prüfe, welche Zahl in den Zähler und welche in den Nenner gehört.", "Zähler und Nenner vertauscht", "Du hast Zähler und Nenner vertauscht.", rule,
        sit.kind === "part" ? "Zähle, in wie viele Stücke geteilt ist (Nenner) und wie viele gefärbt sind (Zähler)." : "Lies ab, wie viele Ganze verteilt werden (Zähler) und auf wie viele Kinder (Nenner).", `Zu dieser Karte gehört ${sit.label}.`)
      : oc("Prüfe diese Zuordnung noch einmal an der Karte.", "Situation falsch gelesen", "Diese Zahl gehört zu einer anderen Karte.", rule,
        sit.kind === "part" ? "Zähle, in wie viele Stücke geteilt ist und wie viele gefärbt sind." : sit.kind === "share" ? "Lies ab, wie viele Ganze verteilt werden und auf wie viele Kinder." : "Zähle die vollen Ganzen und die gefärbten Stücke des letzten Ganzen.", `Zu dieser Karte gehört ${sit.label}.`);
  };
  if (cards) {
    const match = matchContent(sits.map((s) => s.label), names, sits.map((s) => cardOrder.indexOf(s)), cardCheck);
    return {
      context: "situation: " + item.ctx,
      steps: [step(
        "Welche Zahl passt zu welcher Situation? Ordne zu.",
        [keyLike({ ...match, rightCards: cardOrder.map(cardOfSit) } as Content, oldMatch)],
        level === 1 ? "Zähle, in wie viele gleiche Stücke geteilt ist (Nenner) und wie viele gefärbt sind (Zähler)." : "Beim Verteilen gilt: Anzahl der Ganzen : Anzahl der Kinder = Anteil für ein Kind.",
        sits.map((s) => `${names[cardOrder.indexOf(s)]}: ${s.label}`).join("; "),
        sits.map((s) => wk(`Karte ${names[cardOrder.indexOf(s)]}`, s.kind === "part" ? `In ${s.key.split("/")[1]} gleiche Stücke geteilt, ${s.key.split("/")[0]} gefärbt.` : s.info, s.label)),
      )],
    };
  }
  return {
    context: "situation: " + item.ctx,
    steps: [step(
      "Welche Zahl passt zu welcher Situation? Ordne zu.",
      [matchContent(sits.map((s) => s.text), right, sits.map((s) => right.indexOf(s.label)), (l, r) => {
        const sit = sits.find((s) => s.text === l)!;
        const [x, y] = sit.label.split("/").map(Number);
        const swapped = sit.kind !== "mixed" && r === `${y}/${x}`;
        const rule = sit.kind === "part" ? "Der Nenner ist die Zahl der gleichen Stücke, der Zähler die Zahl der genommenen Stücke."
          : sit.kind === "share" ? "Bei gerechtem Verteilen ist Ganze : Personen der Anteil für eine Person."
            : "Ganze und ein Bruchteil bilden zusammen eine gemischte Zahl.";
        return swapped
          ? oc("Prüfe, welche Zahl in den Zähler und welche in den Nenner gehört.", "Zähler und Nenner vertauscht", "Du hast Zähler und Nenner vertauscht.", rule,
            sit.kind === "part" ? "Lies ab, in wie viele Stücke geteilt wird (Nenner) und wie viele du nimmst (Zähler)." : "Lies ab, wie viele Ganze verteilt werden (Zähler) und auf wie viele Kinder (Nenner).", `Zu dieser Situation gehört ${sit.label}.`)
          : oc("Prüfe diese Zuordnung noch einmal an der Situation.", "Situation falsch gelesen", "Diese Zahl gehört zu einer anderen Situation.", rule,
            sit.kind === "part" ? "Lies ab, in wie viele Stücke geteilt wird und wie viele du nimmst." : sit.kind === "share" ? "Lies ab, wie viele Ganze verteilt werden und auf wie viele Kinder." : "Lies ab, wie viele ganze Stücke da sind und wie viele Stücke des nächsten Ganzen.", `Zu dieser Situation gehört ${sit.label}.`);
      })],
      level === 1 ? "Der Nenner sagt, in wie viele Stücke geteilt wird, der Zähler, wie viele du nimmst." : "Beim Verteilen gilt: Anzahl der Ganzen : Anzahl der Kinder = Anteil für ein Kind.",
      sits.map((s) => `${s.label}`).join("; "),
      sits.map((s) => wk("Situation zuordnen", s.info, s.label)),
    )],
  };
}

// ---------------------------------------------------------------------------
// 7.6 Größen

interface UnitPair { big: string; small: string; f: number; bigName: string; smallName: string }
const UNIT_PAIRS: UnitPair[] = [
  { big: "h", small: "min", f: 60, bigName: "Stunde", smallName: "Minuten" },
  { big: "min", small: "s", f: 60, bigName: "Minute", smallName: "Sekunden" },
  { big: "d", small: "h", f: 24, bigName: "Tag", smallName: "Stunden" },
  { big: "kg", small: "g", f: 1000, bigName: "Kilogramm", smallName: "Gramm" },
  { big: "t", small: "kg", f: 1000, bigName: "Tonne", smallName: "Kilogramm" },
  { big: "km", small: "m", f: 1000, bigName: "Kilometer", smallName: "Meter" },
  { big: "m", small: "cm", f: 100, bigName: "Meter", smallName: "Zentimeter" },
  { big: "cm", small: "mm", f: 10, bigName: "Zentimeter", smallName: "Millimeter" },
  { big: "€", small: "ct", f: 100, bigName: "Euro", smallName: "Cent" },
  { big: "l", small: "ml", f: 1000, bigName: "Liter", smallName: "Milliliter" },
];
const q = (v: number, unit: string) => `${formatNumber(v)} ${unit}`;

/** „d“ ist in Klasse 6 kaum bekannt: beim ersten Vorkommen im Aufgabentext „d (Tag, englisch day)“ (Kinder-Rückmeldung 27.11.2026).
 *  Nur Darstellung: Die Zeile zählt für den Fingerabdruck wie vorher (keyAs). */
const DAY = /(?<=^|[\s\d])d(?=$|[\s:=])/;
function dayNoted(gen: (level: Level, rng: Rng) => Draft): (level: Level, rng: Rng) => Draft {
  return (level, rng) => {
    const draft = gen(level, rng);
    let done = false;
    const note = (content: Content[]): Content[] => content.map((node) => {
      if (done || node.t !== "text") return node;
      let hit = false;
      const parts = node.parts.map((part) => (typeof part === "string" && !hit && DAY.test(part) ? ((hit = true), part.replace(DAY, "d (Tag, englisch day)")) : part));
      if (!hit) return node;
      done = true;
      return { ...node, parts, keyAs: [node] };
    });
    return { ...draft, steps: draft.steps.map((step) => ({ ...step, content: note(step.content) })) };
  };
}

// 7.6 anteil-groesse-berechnen ------------------------------------------------

const PLAIN_UNITS: { unit: string; scale: number[]; max: number }[] = [
  { unit: "€", scale: [1, 1, 2, 5], max: 300 }, { unit: "kg", scale: [1, 1, 2], max: 100 }, { unit: "g", scale: [10, 50, 100], max: 1000 }, { unit: "m", scale: [1, 5, 10], max: 500 },
  { unit: "km", scale: [1, 1, 2], max: 100 }, { unit: "cm", scale: [1, 2, 5], max: 200 }, { unit: "min", scale: [1, 2, 5], max: 180 }, { unit: "h", scale: [1], max: 24 }, { unit: "l", scale: [1, 1, 2], max: 50 }, { unit: "ml", scale: [10, 50, 100], max: 1000 },
];

function groesseBerechnen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const rows: { n: number; m: number; V: number; unit: string }[] = [];
    while (rows.length < (level === 1 ? 3 : 2)) {
      const u = pick(rng, PLAIN_UNITS);
      const n = randInt(rng, 2, 10);
      const m = level === 1 ? 1 : pickCoprime(rng, n, 2, n - 1) ?? 1;
      if (level === 2 && m === 1) continue;
      const V = n * randInt(rng, 1, 12) * pick(rng, u.scale);
      if (V > u.max || rows.some((r) => r.unit === u.unit)) continue;
      rows.push({ n, m, V, unit: u.unit });
    }
    if (level === 1) {
      return {
        steps: [step(
          "Berechne den Anteil.",
          rows.map(({ n, V, unit }) => text(F(1, n), ` von ${q(V, unit)} = `, num(V / n, { unit, mistakes: [mistake(V * n, `Ein Bruchteil ist kleiner als das Ganze. Teile durch ${n}.`, "groesse-durch-nenner-mal"), mistake(V - n, `Teile durch ${n}, statt ${n} abzuziehen.`, "groesse-minus")] }))),
          "Ein n-tel von etwas: Teile durch den Nenner.",
          rows.map(({ n, V, unit }) => `${q(V, unit)} : ${n} = ${q(V / n, unit)}`).join("; "),
          rows.map(({ n, V, unit }) => wk("Durch den Nenner teilen", `Der Anteil ${fs(1, n)} bedeutet: Teile das Ganze durch ${n}.`, `${q(V, unit)} : ${n} = ${q(V / n, unit)}`)),
        )],
      };
    }
    const stammMistakes = (n: number, V: number) => [mistake(V * n, `Teile durch ${n}.`, "groesse-durch-nenner-mal")];
    const anteilMistakes = (n: number, m: number, V: number) => [mistake(V / n, `Das ist erst ${fs(1, n)}. Multipliziere noch mit ${m}.`, "stamm-nicht-vervielfacht"), mistake((V / m) * n, "Erst durch den Nenner teilen, dann mit dem Zähler malnehmen.", "groesse-zaehler-nenner"), mistake(V * m, `Du musst auch noch durch ${n} teilen.`, "groesse-nenner-fehlt")];
    // frühere Fassung („1/6 = ☐ kg“) nur noch für den Fingerabdruck: Statistik und Wiederholungssperre bleiben erhalten
    const oldTable: Content = {
      t: "table",
      head: [["Ganzes"], ["Stammbruch"], ["Anteil"]],
      rows: rows.map(({ n, m, V, unit }): Inline[][] => [[q(V, unit)], [F(1, n), " = ", num(V / n, { unit, mistakes: stammMistakes(n, V) })], [F(m, n), " = ", num((V / n) * m, { unit, mistakes: anteilMistakes(n, m, V) })]]),
    };
    // „1/6 von 48 kg = ☐ kg“: der Bruch ist ein Anteil VON der Größe, nicht gleich einer Größe
    const table: Content = {
      t: "table",
      head: [["Stammbruch (Zähler 1)"], ["gesuchter Anteil"]],
      rows: rows.map(({ n, m, V, unit }): Inline[][] => [
        [F(1, n), ` von ${q(V, unit)} = `, num(V / n, { unit, mistakes: stammMistakes(n, V) })],
        [F(m, n), ` von ${q(V, unit)} = `, num((V / n) * m, { unit, mistakes: anteilMistakes(n, m, V) })],
      ]),
    };
    const s2 = step(
      "Berechne zuerst den Stammbruch (Zähler 1) vom Ganzen, dann den gesuchten Anteil.",
      [keyLike(table, oldTable)],
      "Durch den Nenner teilen, mal den Zähler nehmen.",
      rows.map(({ n, m, V, unit }) => `${q(V, unit)} : ${n} = ${q(V / n, unit)}; ${q(V / n, unit)} · ${m} = ${q((V / n) * m, unit)}`).join("; "),
      rows.map(({ n, m, V, unit }) => wk("Stammbruch, dann Anteil", `Erst durch den Nenner ${n} teilen, dann mit dem Zähler ${m} malnehmen.`, `${q(V, unit)} : ${n} = ${q(V / n, unit)}`, `${q(V / n, unit)} · ${m} = ${q((V / n) * m, unit)}`)),
      `Bei der ersten Zeile: ${q(rows[0].V, rows[0].unit)} : ${rows[0].n}, dann das Ergebnis mit ${rows[0].m} mal.`,
    );
    return { steps: [{ ...s2, keyInstruction: "Berechne erst den Stammbruch-Anteil, dann den gesuchten Anteil." }] };
  }
  const rows: { n: number; m: number; V: number; u: UnitPair }[] = [];
  for (let guard = 0; guard < 400 && rows.length < 2; guard++) {
    const u = pick(rng, UNIT_PAIRS.filter((p) => p.f >= 24));
    const n = pick(rng, [3, 4, 5, 6, 8, 10, 12, 20, 25]);
    const m = pickCoprime(rng, n, 2, n - 1);
    const V = randInt(rng, 1, 3);
    if ((V * u.f) % n !== 0 || V % n === 0 || rows.some((r) => r.u === u)) continue;
    rows.push({ n, m, V, u });
  }
  return {
    steps: [step(
      "Rechne zuerst in die kleinere Einheit um. Berechne dann den Anteil.",
      rows.map(({ n, m, V, u }) => text(F(m, n), ` von ${q(V, u.big)} = `, num((V * u.f * m) / n, { unit: u.small, mistakes: [mistake((V * u.f) / n, `Das ist erst ${fs(1, n)}. Multipliziere noch mit ${m}.`, "stamm-nicht-vervielfacht"), mistake((u.f * m) / n, `Du hast nur mit 1 ${u.big} gerechnet – es sind ${q(V, u.big)}.`, "einheit-ganze-fehlen")] }))),
      rows[0] && rows[1]
        ? `Wie viele ${rows[0].u.small} sind ${q(rows[0].V, rows[0].u.big)}? Und wie viele ${rows[1].u.small} sind ${q(rows[1].V, rows[1].u.big)}?`
        : rows[0]
          ? `Wie viele ${rows[0].u.small} sind ${q(rows[0].V, rows[0].u.big)}?`
          : "Wandle zuerst in die kleinere Einheit um.",
      rows.map(({ n, m, V, u }) => `${q(V, u.big)} = ${q(V * u.f, u.small)}; ${q(V * u.f, u.small)} : ${n} = ${q((V * u.f) / n, u.small)}; ${q((V * u.f) / n, u.small)} · ${m} = ${q((V * u.f * m) / n, u.small)}`).join("; "),
      rows.map(({ n, m, V, u }) => wk("Umrechnen und Anteil berechnen", `Rechne zuerst in ${u.small} um, teile dann durch ${n} und nimm mit ${m} mal.`, `${q(V, u.big)} = ${q(V * u.f, u.small)}`, `${q(V * u.f, u.small)} : ${n} = ${q((V * u.f) / n, u.small)}`, `${q((V * u.f) / n, u.small)} · ${m} = ${q((V * u.f * m) / n, u.small)}`)),
      `Bei der ersten Zeile: 1 ${rows[0].u.big} = ${q(rows[0].u.f, rows[0].u.small)}. Rechne ${q(rows[0].V, rows[0].u.big)} in ${rows[0].u.small} um.`,
    )],
  };
}

// 7.6 anteil-strecke ----------------------------------------------------------

function strecke(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 500; guard++) {
    const L = level === 3 ? pick(rng, [4, 5, 6, 6, 7, 8]) : randInt(rng, 4, 12);
    const n = randInt(rng, 2, 20);
    const m = pickCoprime(rng, n, 1, n - 1);
    const mm = (L * 10 * m) / n;
    if (!Number.isInteger(mm)) continue;
    if (level === 1 && (mm % 10 !== 0 || n >= L)) continue;
    if (level === 2 && (mm % 10 === 0 || mm % 5 !== 0)) continue;
    if (level === 3 && (L % n === 0 || mm % 5 === 0 || n > 15)) continue;
    const stepCm = level === 1 ? 1 : level === 2 ? 0.5 : 0.1;
    const unit = level === 1 ? "cm" : "mm";
    const answer = level === 1 ? mm / 10 : mm;
    const line: Content = { t: "numberline", line: { start: 0, end: L, step: stepCm, labelEvery: 1 }, marks: [{ value: 0, label: "A" }, { value: L, label: "B" }], point: { gap: "point", answer: mm / 10, tolerance: level === 3 ? 0.049 : 1e-9 } };
    const thing = pick(rng, ["Die Strecke AB", "Ein Bleistift", "Ein Stück Geschenkband", "Ein Holzstäbchen", "Ein Papierstreifen", "Eine Wollschnur"]);
    return {
      context: "strecke: " + thing,
      intro: [text(`${thing} ist ${L} cm lang. Der Zahlenstrahl zeigt ${thing === "Die Strecke AB" ? "die Strecke" : "es"} wie ein Lineal in cm.`.replace("zeigt es", thing.startsWith("Eine") ? "zeigt sie" : thing.startsWith("Ein Bleistift") || thing.startsWith("Ein Papier") ? "zeigt ihn" : "zeigt es"))],
      steps: [
        step(
          "Berechne die Länge.",
          [text(F(m, n), ` von ${L} cm = `, num(answer, { unit, mistakes: level === 1 ? [mistake((L * m) / n * 10, "Gib das Ergebnis in cm an.", "einheit-falsch")] : [mistake(mm / 10, "Gib das Ergebnis in mm an: 1 cm = 10 mm.", "einheit-falsch"), mistake((L * 10) / n, `Das ist erst ${fs(1, n)}. Multipliziere noch mit ${m}.`, "stamm-nicht-vervielfacht")] }))],
          level === 1
            ? `Teile ${L} cm durch ${n}` + (m > 1 ? ` und nimm mit ${m} mal.` : ".")
            : `Wie viele Millimeter sind ${L} cm? Teile diese Zahl durch ${n}.`,
          (level === 1 ? `${L} cm : ${n} = ${L / n} cm` : `${L * 10} mm : ${n} = ${(L * 10) / n} mm`) + (m > 1 ? `; ${level === 1 ? `${L / n} cm` : `${(L * 10) / n} mm`} · ${m} = ${level === 1 ? mm / 10 + " cm" : mm + " mm"}` : ""),
          [
            ...(level === 1 ? [] : [wk("In Millimeter umrechnen", "Rechne zuerst in mm um, damit das Ergebnis genau angegeben werden kann.", `${L} cm = ${L * 10} mm`)]),
            wk("Durch den Nenner teilen", `Teile die Länge durch ${n}.`, level === 1 ? `${L} cm : ${n} = ${L / n} cm` : `${L * 10} mm : ${n} = ${(L * 10) / n} mm`),
            ...(m > 1 ? [wk("Mit dem Zähler malnehmen", `Nimm das Ergebnis mit ${m} mal.`, level === 1 ? `${L / n} cm · ${m} = ${mm / 10} cm` : `${(L * 10) / n} mm · ${m} = ${mm} mm`)] : [wk("Ergebnis", `Die Länge ist ${level === 1 ? `${mm / 10} cm` : `${mm} mm`}.`)]),
          ],
          level === 1
            ? (m > 1 ? `Teile zuerst ${L} cm durch ${n}: ${L} cm : ${n} = ${q(L / n, "cm")}. Nimm das dann mit ${m} mal.` : undefined)
            : level === 2
              ? `${L} cm = ${L * 10} mm. Teile ${L * 10} durch ${n}${m > 1 ? ` und nimm mit ${m} mal` : ""}.`
              : `${L} cm = ${L * 10} mm. Wie viele Millimeter sind ${fs(m, n)} davon?`,
        ),
        step(
          `Markiere den Punkt, der ${level === 1 ? `${mm / 10} cm` : `${mm} mm`} von A entfernt ist.`,
          [line],
          level === 1 ? "Ein Strich ist 1 cm." : level === 2 ? "Ein Strich ist ein halber Zentimeter, also 5 mm." : "Ein kleiner Strich ist 1 mm.",
          `Der Punkt liegt bei ${level === 1 ? `${mm / 10} cm` : `${Math.floor(mm / 10)} cm ${mm % 10} mm`}.`,
          [
            wk("Skala lesen", level === 1 ? "Ein Strich auf dem Zahlenstrahl ist 1 cm." : level === 2 ? "Ein Strich auf dem Zahlenstrahl ist ein halber Zentimeter, also 5 mm." : "Ein kleiner Strich auf dem Zahlenstrahl ist 1 mm."),
            wk("Punkt setzen", `Der Punkt liegt bei ${level === 1 ? `${mm / 10} cm` : `${Math.floor(mm / 10)} cm ${mm % 10} mm`}, gemessen von A aus.`),
          ],
        ),
      ],
    };
  }
  return strecke(1, rng);
}

// 7.6 anteil-bruch-als-masszahl -------------------------------------------------

function alsMasszahl(level: Level, rng: Rng): Draft {
  const rows: { w: number; n: number; d: number; u: UnitPair }[] = [];
  for (let guard = 0; guard < 500 && rows.length < 3; guard++) {
    const u = pick(rng, UNIT_PAIRS);
    const d = level === 2 ? pick(rng, [3, 5, 6, 8, 10, 12, 20, 100, 1000]) : pick(rng, [2, 4, 4, 3, 5, 10].slice(0, level === 1 ? 3 : 6));
    if (u.f % d !== 0 || rows.some((r) => r.u === u)) continue;
    const n = pickCoprime(rng, d, 1, d - 1);
    const w = level === 3 ? randInt(rng, 1, 4) : 0;
    rows.push({ w, n, d, u });
  }
  return {
    steps: [step(
      "Rechne in die kleinere Einheit um.",
      rows.map(({ w, n, d, u }) => text(w ? F(n, d, w) : F(n, d), ` ${u.big} = `, num(w * u.f + (u.f / d) * n, {
        unit: u.small,
        mistakes: [
          mistake(u.f / d, `Das ist erst ${fs(1, d)} ${u.big}. Nimm noch mit ${n} mal.`, "stamm-nicht-vervielfacht"),
          mistake(u.f * n, `Du musst noch durch ${d} teilen.`, "groesse-nenner-fehlt"),
          ...(w ? [mistake((u.f / d) * n, "Die Ganzen fehlen noch.", "ganze-fehlen-masz"), mistake(w * u.f, "Der Bruchteil fehlt noch.", "bruchteil-fehlt")] : []),
        ],
      }))),
      "Wie viele kleine Einheiten hat eine große? Teile durch den Nenner, nimm mit dem Zähler mal.",
      rows.map(({ w, n, d, u }) => `1 ${u.big} = ${q(u.f, u.small)}; ${w ? `${ms(w, n, d)} ${u.big} = ${q(w * u.f + (u.f / d) * n, u.small)}` : `${fs(n, d)} ${u.big} = ${q((u.f / d) * n, u.small)}`}`).join("; "),
      rows.map(({ w, n, d, u }) => wk("In die kleinere Einheit umrechnen", `1 ${u.big} = ${q(u.f, u.small)}. Teile durch ${d} und nimm mit ${n} mal${w ? "; die Ganzen rechnest du extra um" : ""}.`,
        ...(w ? [`${w} ${u.big} = ${q(w * u.f, u.small)}`] : []), `${q(u.f, u.small)} : ${d} = ${q(u.f / d, u.small)}`, ...(n > 1 ? [`${q(u.f / d, u.small)} · ${n} = ${q((u.f / d) * n, u.small)}`] : []),
        ...(w ? [`${q(w * u.f, u.small)} + ${q((u.f / d) * n, u.small)} = ${q(w * u.f + (u.f / d) * n, u.small)}`] : []))),
      rows[0]
        ? level === 1
          ? `Bei der ersten Angabe: 1 ${rows[0].u.big} = ${q(rows[0].u.f, rows[0].u.small)}. Teile die ${q(rows[0].u.f, rows[0].u.small)} in ${rows[0].d} gleich große Teile.`
          : rows[0].w
            ? `Bei der ersten Angabe: 1 ${rows[0].u.big} = ${q(rows[0].u.f, rows[0].u.small)}. Teile ${q(rows[0].u.f, rows[0].u.small)} durch ${rows[0].d}${rows[0].n > 1 ? ` und nimm das Ergebnis mit ${rows[0].n} mal` : ""}. Addiere dann die ${q(rows[0].w * rows[0].u.f, rows[0].u.small)} des Ganzen.`
            : `Bei der ersten Angabe: 1 ${rows[0].u.big} = ${q(rows[0].u.f, rows[0].u.small)}. Teile ${q(rows[0].u.f, rows[0].u.small)} durch ${rows[0].d}.`
        : undefined,
    )],
  };
}

// 7.6 anteil-in-groessere-einheit ---------------------------------------------

/** Mehrzahl der großen Einheit für „Wie viele ganze …?“ */
const bigPlural = (name: string): string => ({ Stunde: "Stunden", Minute: "Minuten", Tag: "Tage", Tonne: "Tonnen" } as Record<string, string>)[name] ?? name;

/** Falscher Umrechnungsfaktor im Nenner: „1 min sind nicht 100 s.“ stimmt immer, solange der Faktor nicht der richtige ist */
function factorMistakes(u: UnitPair, a: number, b: number): Mistake[] {
  return [10, 24, 60, 100, 1000].filter((f) => f !== u.f && f !== a && f !== b).map((f) => mistake(f, `1 ${u.big} sind nicht ${q(f, u.small)}.`, "einheit-faktor"));
}

function inGroessere(level: Level, rng: Rng): Draft {
  const rows: { w: number; a: number; b: number; u: UnitPair }[] = [];
  for (let guard = 0; guard < 500 && rows.length < 2; guard++) {
    const u = pick(rng, UNIT_PAIRS);
    const [a, b] = level === 1 ? pick(rng, [[1, 2], [1, 4], [3, 4]]) : (() => { const bb = pick(rng, divisorsAbove1(u.f).filter((t) => t < u.f && t <= 50)); return [pickCoprime(rng, bb, 1, bb - 1), bb]; })();
    if (!b || u.f % b !== 0 || rows.some((r) => r.u === u)) continue;
    const w = level === 3 ? randInt(rng, 1, 3) : 0;
    rows.push({ w, a, b, u });
  }
  const first = rows[0];
  const hint1 = rows[0] && rows[1]
    ? `Wie viele ${rows[0].u.smallName} hat 1 ${rows[0].u.bigName}? Und wie viele ${rows[1].u.smallName} hat 1 ${rows[1].u.bigName}?`
    : rows[0]
      ? `Wie viele ${rows[0].u.smallName} hat 1 ${rows[0].u.bigName}?`
      : "Wie viele kleine Einheiten hat eine große?";
  const hint = level === 3 ? `Trenne zuerst die ganzen Einheiten ab. ${hint1}` : hint1;
  const hintRetry = first
    ? level === 3
      ? `Bei der ersten Angabe: 1 ${first.u.big} = ${q(first.u.f, first.u.small)}. Wie oft passen ${q(first.u.f, first.u.small)} in ${q(first.w * first.u.f + (first.u.f / first.b) * first.a, first.u.small)}? Das sind die Ganzen. Der Rest steht im Zähler, im Nenner steht ${first.u.f}. Kürze dann den Bruch vollständig.`
      : `Bei der ersten Angabe: 1 ${first.u.big} = ${q(first.u.f, first.u.small)}. Das ist der Nenner. Der Zähler ist die Angabe ${q((first.u.f / first.b) * first.a, first.u.small)}. ${level === 1 ? "Kürzen darfst du, musst du aber nicht." : "Kürze dann vollständig: Suche eine Zahl, die Zähler und Nenner teilt."}`
    : "Der Nenner ist die Zahl der kleinen Einheiten in einer großen. Der Zähler ist die Angabe.";
  return {
    steps: [step(
      level === 3 ? "Schreibe als gemischte Zahl in der größeren Einheit. Kürze vollständig." : level === 2 ? "Schreibe als Bruch der größeren Einheit. Kürze vollständig." : "Schreibe als Bruch der größeren Einheit.",
      rows.map(({ w, a, b, u }) => {
        const v = w * u.f + (u.f / b) * a;
        const fm = factorMistakes(u, a, b);
        const fr = w
          ? mixedGap(w, a, b, { whole: [mistake(v, `Wie viele ganze ${bigPlural(u.bigName)}?`, "ganze-einheit-zaehlen")], den: fm })
          : fracGap(a, b, { den: fm });
        // Level 1: jeder wertgleiche Bruch ist richtig. Ab Level 2: wertgleich, aber nicht gekürzt, meldet die Prüfung für den ganzen Bruch.
        if (level === 1) reduceAny(fr); else fr.frac.reduce = "error";
        return text(`${q(v, u.small)} = `, fr, ` ${u.big}`);
      }),
      hint,
      rows.map(({ w, a, b, u }) => {
        const part = (u.f / b) * a;
        return `1 ${u.big} = ${q(u.f, u.small)}; ${w ? `${q(w * u.f + part, u.small)} = ${w} ${u.big} + ${q(part, u.small)}; ` : ""}${fs(part, u.f)} = ${fs(a, b)}; ${w ? ms(w, a, b) : fs(a, b)} ${u.big}`;
      }).join("; "),
      rows.map(({ w, a, b, u }, i) => {
        const part = (u.f / b) * a;
        const v = w * u.f + part;
        const g = u.f / b;
        const intro = i === 0
          ? `1 ${u.big} = ${q(u.f, u.small)}. Das ist der Nenner des ungekürzten Bruchs. ${w ? "Trenne zuerst die ganzen Einheiten ab. Der Rest ist der Zähler." : "Die Angabe ist der Zähler."} ${level === 1 ? "Gekürzt sieht der Bruch einfacher aus, aber ungekürzt ist er genauso richtig." : "Kürze danach vollständig."}`
          : `Rechne wie in der ersten Zeile: Nenner ${u.f}${w ? ", Ganze abtrennen" : ""}${level === 1 ? "." : ", dann kürzen."}`;
        return wk("Als Bruch der größeren Einheit schreiben", intro,
          `1 ${u.big} = ${q(u.f, u.small)}`,
          ...(w ? [`${q(v, u.small)} = ${w} ${u.big} + ${q(part, u.small)}`] : []),
          fs(part, u.f), `Kürzen mit ${g}`, fs(a, b),
          `${q(v, u.small)} = ${w ? ms(w, a, b) : fs(a, b)} ${u.big}`);
      }),
      hintRetry,
    )],
  };
}

// 7.6 anteil-bruch-bestimmen --------------------------------------------------

function bruchBestimmen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const rows: { p: number; W: number; unit: string }[] = [];
    for (let guard = 0; guard < 500 && rows.length < 2; guard++) {
      const unit = pick(rng, ["cm", "m", "€", "kg", "min", "l", "km", "g"]);
      const W = level === 1 ? randInt(rng, 3, 20) : pick(rng, [12, 20, 24, 30, 40, 50, 60, 100]);
      const p = randInt(rng, 1, W - 1);
      if ((level === 1) !== coprime(p, W) || rows.some((r) => r.unit === unit)) continue;
      rows.push({ p, W, unit });
    }
    return {
      steps: [step(
        level === 1 ? "Welcher Anteil ist das? Schreibe als Bruch." : "Welcher Anteil ist das? Kürze vollständig.",
        rows.map(({ p, W, unit }) => { const [a, b] = reduce(p, W); return text(`${q(p, unit)} von ${q(W, unit)}: `, fracGap(a, b, level === 2 ? notFullyReduced(p, W) : {})); }),
        level === 1 ? "Die ganze Größe steht im Nenner, der Teil im Zähler." : "Schreibe erst $\\displaystyle \\frac{\\text{Teil}}{\\text{Ganzes}}$, dann kürze vollständig.",
        rows.map(({ p, W, unit }) => `${q(p, unit)} von ${q(W, unit)} = ${fs(p, W)}${gcd(p, W) > 1 ? ` = ${fs(...reduce(p, W))}` : ""}`).join("; "),
        rows.map(({ p, W, unit }) => wk("Teil durch Ganzes", `${q(p, unit)} von ${q(W, unit)}: Der Teil ${p} kommt in den Zähler, das Ganze ${W} in den Nenner.${gcd(p, W) > 1 ? " Kürze danach vollständig." : ""}`, gcd(p, W) > 1 ? `${fs(p, W)} = ${fs(...reduce(p, W))}` : fs(p, W))),
        level === 2 ? `Im ersten Beispiel: Kürze ${rows[0].p} und ${rows[0].W} vollständig. Beginne mit dem größten gemeinsamen Teiler.` : undefined,
      )],
    };
  }
  const rows: { p: number; V: number; u: UnitPair }[] = [];
  for (let guard = 0; guard < 500 && rows.length < 2; guard++) {
    const u = pick(rng, UNIT_PAIRS.filter((x) => x.f >= 24));
    const V = randInt(rng, 1, 3);
    const W = V * u.f;
    const b = pick(rng, divisorsAbove1(W).filter((t) => t <= 12 && t < W));
    if (!b) continue;
    const a = pickCoprime(rng, b, 1, b - 1);
    const p = (W / b) * a;
    if (rows.some((r) => r.u === u)) continue;
    rows.push({ p, V, u });
  }
  return {
    steps: [step(
      "Rechne das Ganze in die kleinere Einheit um. Gib dann den Anteil vollständig gekürzt an.",
      rows.flatMap(({ p, V, u }, ri) => {
        const W = V * u.f;
        const [a, b] = reduce(p, W);
        const at = (list: Mistake[]) => list.map((item) => ({ ...item, row: 2 * ri + 1 }));
        return [text(`${q(p, u.small)} von ${q(V, u.big)}:   ${q(V, u.big)} = `, num(W, { unit: u.small, mistakes: [mistake(V * 100, `1 ${u.big} sind ${q(u.f, u.small)}.`, "einheit-faktor", { row: 2 * ri })] }), "   Anteil: ",
          fracGap(a, b, { num: at(notFullyReduced(p, W).num.concat(mistake(p, "Kürze vollständig.", "kuerz-nicht-voll"))), den: [...at(notFullyReduced(p, W).den), mistake(V, `Rechne erst ${q(V, u.big)} in ${u.small} um.`, "einheit-nicht-umgerechnet", { row: 2 * ri })], swapRow: 2 * ri + 1 }))];
      }),
      "Beide Größen müssen dieselbe Einheit haben. Dann $\\displaystyle \\frac{\\text{Teil}}{\\text{Ganzes}}$ und kürzen.",
      rows.map(({ p, V, u }) => `${q(V, u.big)} = ${q(V * u.f, u.small)}; ${fs(p, V * u.f)} = ${fs(...reduce(p, V * u.f))}`).join("; "),
      rows.flatMap(({ p, V, u }) => [
        wk("Ganzes umrechnen", `Beide Größen brauchen dieselbe Einheit: Rechne ${q(V, u.big)} in ${u.small} um.`, `${q(V, u.big)} = ${q(V * u.f, u.small)}`),
        wk("Anteil schreiben und kürzen", `Teil durch Ganzes: ${q(p, u.small)} von ${q(V * u.f, u.small)}. Kürze vollständig.`, `${fs(p, V * u.f)} = ${fs(...reduce(p, V * u.f))}`),
      ]),
      `Im ersten Beispiel zuerst ${rows[0].u.big} in ${rows[0].u.small} umrechnen. Damit hast du das Ganze in der kleineren Einheit.`,
    )],
  };
}

// 7.6 anteil-vergleichen ------------------------------------------------------

interface CmpCtx { ctx: string; share?: [number, number]; names: [string, string]; totals: number[]; has: (x: string, a: number, A: number) => string; kth?: (x: string, k: number) => string; question: string }
const CMP_CTX: CmpCtx[] = [
  { ctx: "lose", share: [0.1, 0.5], names: ["Losbude A", "Losbude B"], totals: [20, 24, 30, 40, 50, 60], has: (x, a, A) => `Bei ${x} gewinnen ${a} von ${A} Losen.`, kth: (x, k) => `Bei ${x} gewinnt jedes ${k}. Los.`, question: "Bei welcher Losbude ist der Anteil der Gewinnlose größer?" },
  { ctx: "klasse", share: [0.35, 0.65], names: ["der 5a", "der 5b"], totals: [24, 25, 26, 27, 28, 30], has: (x, a, A) => `In ${x} sind ${a} von ${A} Kindern Mädchen.`, question: "In welcher Klasse ist der Anteil der Mädchen größer?" },
  { ctx: "bus", share: [0.05, 0.5], names: ["Linie 3", "Linie 7"], totals: [20, 24, 30, 36, 40, 50], has: (x, a, A) => `Bei ${x} waren ${a} von ${A} Bussen verspätet.`, kth: (x, k) => `Bei ${x} war jeder ${k}. Bus verspätet.`, question: "Bei welcher Linie ist der Anteil der verspäteten Busse größer?" },
  { ctx: "freiwurf", names: ["Mia", "Ole"], totals: [10, 12, 15, 16, 18, 20], has: (x, a, A) => `${x} trifft ${a} von ${A} Freiwürfen.`, kth: (x, k) => `${x} trifft jeden ${k}. Freiwurf.`, question: "Wer trifft beim Basketball den größeren Anteil?" },
  { ctx: "rad", names: ["der 5c", "der 5d"], totals: [24, 25, 27, 28, 30], has: (x, a, A) => `In ${x} kommen ${a} von ${A} Kindern mit dem Rad.`, kth: (x, k) => `In ${x} kommt jedes ${k}. Kind mit dem Rad.`, question: "In welcher Klasse ist der Anteil der Radfahrer größer?" },
  { ctx: "samen", share: [0.5, 0.95], names: ["Beet 1", "Beet 2"], totals: [10, 12, 15, 20, 24, 30], has: (x, a, A) => `In ${x} keimen ${a} von ${A} Bohnensamen.`, question: "In welchem Beet keimt der größere Anteil der Samen?" },
  { ctx: "haustier", names: ["der 5a", "der 5e"], totals: [24, 25, 28, 30], has: (x, a, A) => `In ${x} haben ${a} von ${A} Kindern ein Haustier.`, kth: (x, k) => `In ${x} hat jedes ${k}. Kind ein Haustier.`, question: "In welcher Klasse ist der Anteil der Kinder mit Haustier größer?" },
  { ctx: "elfmeter", share: [0.1, 0.5], names: ["Torwart Jonas", "Torwart Finn"], totals: [8, 10, 12, 15, 16, 20], has: (x, a, A) => `${x} hält ${a} von ${A} Elfmetern.`, kth: (x, k) => `${x} hält jeden ${k}. Elfmeter.`, question: "Welcher Torwart hält den größeren Anteil der Elfmeter?" },
];
const shortName = (x: string) => x.replace(/^der /, "Klasse ").replace(/^Torwart /, "");

function anteilVergleichen(level: Level, rng: Rng): Draft {
  const pool = level === 3 ? CMP_CTX.filter((c) => c.kth) : CMP_CTX;
  const c = pick(rng, pool);
  const [X, Y] = c.names;
  const options = [shortName(X), shortName(Y), "Beide Anteile sind gleich groß."];
  const cmpRule = level === 1 ? "Bei gleichem Nenner ist der Anteil mit dem größeren Zähler größer."
    : "Anteile mit verschiedenen Nennern vergleicht man, indem man beide auf denselben Nenner bringt und dann die Zähler vergleicht.";
  const cmpNext = level === 1 ? "Vergleiche die beiden Zähler." : "Bringe beide Anteile auf denselben Nenner und vergleiche die Zähler.";
  const cmpCard = (label: string): OptCard => (label === options[2]
    ? oc("Prüfe noch einmal, ob beide Anteile gleich groß sind.", "Gleich vermutet", "Du hast angenommen, dass beide Anteile gleich groß sind.", cmpRule, cmpNext, "Die beiden Anteile sind verschieden groß.")
    : oc("Vergleiche die Anteile noch einmal.", "Anteil falsch verglichen", `Du hast angenommen, dass ${label} den größeren Anteil hat.`, cmpRule, cmpNext, `${label} hat nicht den größeren Anteil.`));
  const [lo, hi] = c.share ?? [0.1, 0.9];
  const fits = (a: number, A: number) => a >= lo * A && a <= hi * A;
  for (let guard = 0; guard < 500; guard++) {
    if (level === 1) {
      const A = pick(rng, c.totals);
      const [a, b] = sample(rng, range(1, A - 1), 2);
      if (!fits(a, A) || !fits(b, A)) continue;
      const bigger = a > b ? 0 : 1;
      return {
        context: "vergleich: " + c.ctx,
        intro: [text(`${c.has(X, a, A)} ${c.has(Y, b, A)}`)],
        steps: [step(
          c.question,
          [text(`${shortName(X)}: `, F(num(a), A), `      ${shortName(Y)}: `, F(num(b), A)), choice(rng, options[bigger], options, cmpCard)],
          `Vergleiche ${fs(a, A)} und ${fs(b, A)}: Welcher Zähler ist größer?`,
          `${fs(a, A)} ${a > b ? ">" : "<"} ${fs(b, A)} → ${options[bigger]}`,
          [wk("Anteile als Brüche", `${shortName(X)}: ${fs(a, A)}, ${shortName(Y)}: ${fs(b, A)}. Die Nenner sind gleich.`), wk("Zähler vergleichen", "Bei gleichem Nenner ist der Bruch mit dem größeren Zähler größer.", `${fs(a, A)} ${a > b ? ">" : "<"} ${fs(b, A)}`)],
        )],
      };
    }
    let a: number;
    let A: number;
    let first: Content;
    let firstExplain: string;
    const B = pick(rng, c.totals);
    const b = randInt(rng, 1, B - 1);
    if (!fits(b, B)) continue;
    let steps0: ReturnType<typeof step>[] = [];
    if (level === 2) {
      A = pick(rng, c.totals);
      a = randInt(rng, 1, A - 1);
      if (A === B || !fits(a, A)) continue;
      first = text(c.has(X, a, A), " ", c.has(Y, b, B));
      firstExplain = "";
    } else {
      const k = randInt(rng, 2, 6);
      if (!fits(1, k)) continue;
      a = 1;
      A = k;
      first = text(c.kth!(X, k), " ", c.has(Y, b, B));
      firstExplain = `jedes ${k}. = ${fs(1, k)}`;
      steps0 = [step(
        `Welcher Anteil ist „jede${c.kth!(X, k).includes("jeder ") ? "r" : c.kth!(X, k).includes("jeden ") ? "n" : "s"} ${k}.“?`,
        [text(`${shortName(X)}: `, fracGap(1, k, { den: [mistake(k - 1, "Prüfe, wie viele in einer Gruppe stehen.", "jedes-kte")] }))],
        `Denke an Gruppen aus je ${k}. In jeder Gruppe ist es genau einer.`,
        `Jede${c.kth!(X, k).includes("jeder ") ? "r" : c.kth!(X, k).includes("jeden ") ? "n" : "s"} ${k}. bedeutet ${fs(1, k)}.`,
        [wk("Gruppen bilden", `Denke an Gruppen aus je ${k}. In jeder Gruppe gehört genau einer dazu.`), wk("Bruch schreiben", `Ein Element von ${k} ergibt den Bruch ${fs(1, k)}.`, fs(1, k))],
      )];
    }
    const [ra, rA] = reduce(a, A);
    const [rb, rB] = reduce(b, B);
    const D = lcm(rA, rB);
    if (D > 60 || D === rA && D === rB && A === B) continue;
    const cmp = cmpFrac(a, A, b, B);
    const ansIdx = cmp > 0 ? 0 : cmp < 0 ? 1 : 2;
    const conv = (n: number, d: number, row: number) => F(num((n * D) / d, { mistakes: [mistake(n, "Kürze oder erweitere auf den neuen Nenner – Zähler UND Nenner.", "kuerz-erw-beide", { row })] }), D);
    const toD = (name: string, n: number, d: number): WorkedLine => {
      const [rn, rd] = reduce(n, d);
      if (d === D) return wk(name, `Der Nenner ist schon ${D}.`, fs(n, d));
      const calc: string[] = [];
      if (rd !== d) calc.push(`${fs(n, d)} = ${fs(rn, rd)}`);
      if (rd !== D) calc.push(`${fs(rn, rd)} = ${fs((rn * D) / rd, D)}`);
      return wk(name, rd !== d ? `Kürze zuerst und ${rd !== D ? "erweitere dann" : "erhalte so"} den Nenner ${D}.` : `Erweitere mit ${D / d}, damit der Nenner ${D} wird.`, ...calc);
    };
    // Weg zum Zielnenner: nie über einen gekürzten Zwischenbruch zurück auf den Ausgangsbruch
    const toDText = (n: number, d: number, rn: number, rd: number, target: number) => (d === D ? `${fs(n, d)} (Nenner schon ${D})` : `${fs(n, d)}${rd !== d && rd !== D ? ` = ${fs(rn, rd)}` : ""} = ${fs(target, D)}`);
    const nx = (a * D) / A;
    const ny = (b * D) / B;
    const rel = `${fs(nx, D)} ${relOf(cmp)} ${fs(ny, D)}`;
    return {
      context: "vergleich: " + c.ctx,
      intro: [first],
      steps: [
        ...steps0,
        step(
          `Bringe beide Anteile auf den Nenner ${D}.`,
          [text(`${shortName(X)}: `, F(a, A), " = ", conv(a, A, 0), `      ${shortName(Y)}: `, F(b, B), " = ", conv(b, B, 1))],
          "Kürze zuerst, wenn es geht. Erweitere dann auf den gemeinsamen Nenner.",
          `${shortName(X)}: ${toDText(a, A, ra, rA, nx)}; ${shortName(Y)}: ${toDText(b, B, rb, rB, ny)}`,
          [toD(shortName(X), a, A), toD(shortName(Y), b, B)],
        ),
        step(
          c.question,
          [choice(rng, options[ansIdx], options, cmpCard)],
          "Gleicher Nenner: Der größere Zähler gehört zum größeren Anteil.",
          `${firstExplain ? firstExplain + "; " : ""}${rel} → ${options[ansIdx]}`,
          [wk("Zähler vergleichen", cmp === 0 ? "Bei gleichem Nenner sind auch die Zähler gleich: Die Anteile sind gleich groß." : "Bei gleichem Nenner ist der Bruch mit dem größeren Zähler größer.", ...(cmp === 0 ? [] : [rel])), wk("Antwort", cmp === 0 ? "Beide Anteile sind gleich groß." : `Der Anteil ist bei ${options[ansIdx]} größer.`)],
          `Die erweiterten Zähler sind ${nx} und ${ny}.`,
        ),
      ],
    };
  }
  return anteilVergleichen(1, rng);
}

// 7.6 anteil-sachaufgaben -----------------------------------------------------

interface SachCtx { ctx: string; unit: string; values: number[]; setup: (v: string, f: string, nm: string) => string; part: (nm: string) => string; rest: (nm: string) => string }
const SACH: SachCtx[] = [
  { ctx: "taschengeld", unit: "€", values: [12, 16, 18, 20, 24, 30, 40], setup: (v, f, nm) => `${nm} bekommt ${v} Taschengeld im Monat und spart ${f} davon.`, part: (nm) => `Wie viel spart ${nm}?`, rest: () => "Wie viel bleibt zum Ausgeben?" },
  { ctx: "harz", unit: "km", values: [12, 15, 16, 18, 20, 24], setup: (v, f) => `Eine Wanderung im Harz ist ${v} lang. Bis zur Mittagspause schafft die Klasse ${f} der Strecke.`, part: () => "Wie viel ist bis zur Pause geschafft?", rest: () => "Wie viel fehlt dann noch?" },
  { ctx: "film", unit: "min", values: [60, 80, 90, 100, 120], setup: (v, f) => `Ein Film dauert ${v}. ${f} des Films sind schon vorbei.`, part: () => "Wie lange läuft der Film schon?", rest: () => "Wie lange dauert er noch?" },
  { ctx: "nordsee", unit: "€", values: [120, 150, 160, 180, 200, 240], setup: (v, f) => `Die Klassenfahrt an die Nordsee kostet ${v} pro Kind. Der Förderverein übernimmt ${f} der Kosten.`, part: () => "Wie viel zahlt der Förderverein pro Kind?", rest: () => "Wie viel müssen die Eltern noch zahlen?" },
  { ctx: "backen", unit: "g", values: [400, 500, 600, 750, 800, 1000], setup: (v, f, nm) => `Für einen Kuchen braucht man ${v} Mehl. ${nm} hat schon ${f} davon abgewogen.`, part: () => "Wie viel Mehl ist schon abgewogen?", rest: () => "Wie viel Mehl fehlt noch?" },
  { ctx: "schwimmen", unit: "m", values: [200, 300, 400, 500, 600, 800], setup: (v, f, nm) => `${nm} schwimmt beim Training ${v}. ${f} der Strecke schwimmt ${nm} Kraul.`, part: () => "Wie viele Meter sind Kraul?", rest: () => "Wie viele Meter sind es in anderen Lagen?" },
  { ctx: "buch", unit: "Seiten", values: [120, 150, 180, 200, 240], setup: (v, f, nm) => `Ein Buch hat ${v}. ${nm} hat schon ${f} des Buches gelesen.`, part: (nm) => `Wie viele Seiten hat ${nm} gelesen?`, rest: () => "Wie viele Seiten fehlen noch?" },
  { ctx: "angebot", unit: "€", values: [20, 24, 30, 36, 40, 60], setup: (v, f) => `Ein Fußball kostet ${v}. Im Angebot wird er um ${f} des Preises billiger.`, part: () => "Um wie viel Euro wird er billiger?", rest: () => "Was kostet der Ball im Angebot?" },
  { ctx: "heide", unit: "km", values: [24, 30, 36, 40, 45], setup: (v, f) => `Die Radtour durch die Lüneburger Heide ist ${v} lang. Bis zur Pause fahren alle ${f} der Strecke.`, part: () => "Wie weit fahren sie bis zur Pause?", rest: () => "Wie weit ist es danach noch?" },
];

interface MixCtx { ctx: string; three: boolean; u: UnitPair; text: (items: string[], nm: string) => string; question: string }
const MIX_CTX: MixCtx[] = [
  { ctx: "klavier", three: false, u: UNIT_PAIRS[0], text: (i, nm) => `${nm} übt am Samstag ${i[0]} und am Sonntag ${i[1]} Klavier.`, question: "Wie lange übt sie insgesamt?" },
  { ctx: "einkauf", three: true, u: UNIT_PAIRS[3], text: (i) => `Im Einkaufskorb liegen ${i[0]} Mehl, ${i[1]} Zucker${i[2] ? ` und ${i[2]} Butter` : ""}.`, question: "Wie schwer ist das zusammen?" },
  { ctx: "etappen", three: true, u: UNIT_PAIRS[5], text: (i) => `Die Klasse wandert am ersten Tag ${i[0]}, am zweiten Tag ${i[1]}${i[2] ? ` und am dritten Tag ${i[2]}` : ""}.`, question: "Wie weit wandert sie insgesamt?" },
  { ctx: "nachmittag", three: true, u: UNIT_PAIRS[0], text: (i, nm) => `${nm} braucht am Nachmittag ${i[0]} für Hausaufgaben, ${i[1]} für das Fußballtraining${i[2] ? ` und ${i[2]} zum Lesen` : ""}.`, question: "Wie viel Zeit ist das zusammen?" },
  { ctx: "saft", three: true, u: UNIT_PAIRS[9], text: (i) => `Für die Klassenparty gibt es ${i[0]} Apfelsaft und ${i[1]} Orangensaft${i[2] ? ` und ${i[2]} Kirschsaft` : ""}.`, question: "Wie viel Saft ist das zusammen?" },
  { ctx: "fahrt", three: false, u: UNIT_PAIRS[0], text: (i) => `Die Fahrt nach Hannover dauert ${i[0]} mit dem Zug und danach noch ${i[1]} mit der Straßenbahn.`, question: "Wie lange dauert die Fahrt insgesamt?" },
  { ctx: "baeckerei", three: true, u: UNIT_PAIRS[3], text: (i) => `Für Brötchen braucht der Bäcker ${i[0]} Weizenmehl und ${i[1]} Roggenmehl${i[2] ? ` und ${i[2]} Körner` : ""}.`, question: "Wie viel ist das zusammen?" },
];

function sachaufgaben(level: Level, rng: Rng): Draft {
  const nm = pick(rng, NAMES);
  if (level < 3) {
    const c = pick(rng, SACH);
    for (let guard = 0; guard < 200; guard++) {
      const v = pick(rng, c.values);
      const n = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
      if (v % n !== 0) continue;
      const m = level === 1 && rng() < 0.3 ? 1 : pickCoprime(rng, n, 1, n - 1);
      const part = (v / n) * m;
      const V = q(v, c.unit);
      const partGap = num(part, { unit: c.unit, mistakes: [mistake(v / n, `Das ist erst ${fs(1, n)}. Nimm noch mit ${m} mal.`, "stamm-nicht-vervielfacht", { row: 1 }), mistake(v - part, "Das ist der Rest – gesucht ist der Anteil.", "rest-statt-anteil", { row: 1 })] });
      const steps = [step(c.part(nm), [text(partGap)], `Teile ${V} durch ${n}${m > 1 ? ` und nimm mit ${m} mal` : ""}.`, `${V} : ${n} = ${q(v / n, c.unit)}${m > 1 ? `; ${q(v / n, c.unit)} · ${m} = ${q(part, c.unit)}` : ""}`, [
        wk("Durch den Nenner teilen", `Teile das Ganze durch ${n}.`, `${V} : ${n} = ${q(v / n, c.unit)}`),
        m > 1 ? wk("Mit dem Zähler malnehmen", `Nimm das Ergebnis mit ${m} mal.`, `${q(v / n, c.unit)} · ${m} = ${q(part, c.unit)}`) : wk("Ergebnis", `Der Anteil ist ${q(part, c.unit)}.`),
      ], m > 1 ? `Teile zuerst ${V} durch ${n}: ${V} : ${n} = ${q(v / n, c.unit)}. Nimm das dann mit ${m} mal.` : undefined)];
      if (level === 2) {
        steps.push(step(c.rest(nm), [text(num(v - part, { unit: c.unit, mistakes: [mistake(part, "Das ist der Anteil selbst – gesucht ist der Rest.", "anteil-statt-rest")] }))], `Wie viel bleibt von ${V} übrig, wenn du ${fs(m, n)} davon abziehst?`, `${V} − ${q(part, c.unit)} = ${q(v - part, c.unit)}`, [
          wk("Vom Ganzen abziehen", `Der Rest ist das Ganze ohne den Anteil.`, `${V} − ${q(part, c.unit)} = ${q(v - part, c.unit)}`),
          wk("Probe mit dem Restbruch", `Der Rest ist ${fs(n - m, n)} des Ganzen.`, `${V} : ${n} · ${n - m} = ${q(v - part, c.unit)}`),
        ], `Ziehe den Anteil aus dem ersten Schritt von ${V} ab.`));
      }
      // Bild (F042, Stufe 1): das Ganze als Balken in n Teilen, m Teile gefärbt; die Größe nur als Klammer am Ganzen
      const bar: Content[] = level === 1 ? [keyless({ t: "share", shape: c.unit === "km" || c.unit === "m" ? "line" : "bar", wholes: [{ parts: n, segs: [{ n: m, color: "blue" }], braces: [{ label: V }] }] })] : [];
      return { context: "sach: " + c.ctx, intro: [text(c.setup(V, fs(m, n), nm)), ...bar], steps };
    }
  }
  const c = pick(rng, MIX_CTX);
  const u = c.u;
  const parts: { w: number; n: number; d: number }[] = [];
  const count = c.three && rng() < 0.5 ? 3 : 2;
  for (let guard = 0; guard < 200 && parts.length < count; guard++) {
    const d = pick(rng, (u.small === "min" ? [2, 4, 4, 3, 6] : [2, 4, 4, 5, 8, 10]).filter((x) => u.f % x === 0));
    const n = pickCoprime(rng, d, 1, d - 1);
    const w = parts.length === 0 || rng() < 0.4 ? randInt(rng, 1, 2) : 0;
    parts.push({ w, n, d });
  }
  const small = parts.map(({ w, n, d }) => w * u.f + (u.f / d) * n);
  const total = small.reduce((a, b) => a + b, 0);
  if (total % u.f === 0) return sachaufgaben(3, rng);
  const label = ({ w, n, d }: { w: number; n: number; d: number }) => `${ms(w, n, d)} ${u.big}`;
  // Bild (F042, Stufe 3, Saft): Messbecher mit den Saftschichten – ohne Skala, nur die Füllstände im Verhältnis
  const cap = Math.ceil(total / u.f) * u.f;
  let filled = 0;
  const beaker: Content[] = c.ctx === "saft" ? [keyless({ t: "sketch", width: 4, height: 4.2, items: [{ k: "vessel", at: [2, 0.3], h: 3.6, w: 2.2, shape: "cylinder",
    layers: small.map((amount, i) => ({ to: (filled += amount) / cap, label: ["Apfel", "Orange", "Kirsch"][i] })) }] })] : [];
  return {
    context: "gemischt: " + c.ctx,
    intro: [text(c.text(parts.map(label), nm)), ...beaker],
    steps: [
      step(
        `Rechne jede Angabe in ${u.small} um.`,
        parts.map((p, i) => text(p.w ? F(p.n, p.d, p.w) : F(p.n, p.d), ` ${u.big} = `, num(small[i], { unit: u.small, mistakes: [mistake((u.f / p.d) * p.n, "Die Ganzen fehlen noch.", "ganze-fehlen-masz"), mistake(p.w * u.f + p.n, `${fs(p.n, p.d)} ${u.big} sind nicht ${p.n} ${u.small}. Teile ${u.f} durch ${p.d}.`, "einheit-bruch-als-zahl")] }))),
        `1 ${u.big} = ${q(u.f, u.small)}. Teile durch den Nenner und nimm mit dem Zähler mal, beim Bruchteil ${fs(parts[1].n, parts[1].d)} ${u.big} also ${q(u.f, u.small)} : ${parts[1].d}${parts[1].n > 1 ? ` und mal ${parts[1].n}` : ""}.`,
        parts.map((p, i) => `${label(p)} = ${q(small[i], u.small)}`).join("; "),
        parts.map((pt, i) => wk("In die kleinere Einheit umrechnen", `1 ${u.big} = ${q(u.f, u.small)}. Rechne den Bruchteil aus${pt.w ? " und addiere die Ganzen" : ""}.`,
          ...(pt.w ? [`${pt.w} ${u.big} = ${q(pt.w * u.f, u.small)}`] : []), `${q(u.f, u.small)} : ${pt.d} = ${q(u.f / pt.d, u.small)}`,
          ...(pt.n > 1 ? [`${q(u.f / pt.d, u.small)} · ${pt.n} = ${q((u.f / pt.d) * pt.n, u.small)}`] : []),
          ...(pt.w ? [`${q(pt.w * u.f, u.small)} + ${q((u.f / pt.d) * pt.n, u.small)} = ${q(small[i], u.small)}`] : []))),
        `Bei der ersten Angabe: 1 ${u.big} = ${q(u.f, u.small)}. Wie viele ${u.small} sind ${fs(parts[0].n, parts[0].d)} ${u.big}?`,
      ),
      step(
        c.question.replace("sie", nm === "Tim" || nm === "Ole" || nm === "Finn" || nm === "Jonas" || nm === "Paul" || nm === "Noah" ? "er" : "sie"),
        [text(num(Math.floor(total / u.f), { unit: u.big, mistakes: [mistake(total, `Schreibe die Ganzen in ${u.big} und den Rest in ${u.small}.`, "einheit-gemischt")] }), " ", num(total % u.f, { unit: u.small }))],
        `Addiere alles in ${u.small}. Wie viele ganze ${u.big} sind darin?`,
        `${small.map((s) => q(s, u.small)).join(" + ")} = ${q(total, u.small)}; ${Math.floor(total / u.f)} ${u.big} ${q(total % u.f, u.small)}`,
        [
          wk("Alles addieren", `Addiere alle Angaben in ${u.small}.`, `${small.map((s) => q(s, u.small)).join(" + ")} = ${q(total, u.small)}`),
          wk("Ganze Einheiten abtrennen", `Wie oft passen ${q(u.f, u.small)} in ${q(total, u.small)}? Der Rest bleibt in ${u.small}.`, `${q(total, u.small)} = ${Math.floor(total / u.f)} ${u.big} ${q(total % u.f, u.small)}`),
        ],
        `Addiere zuerst ${small.map((s) => q(s, u.small)).join(" + ")}. Wie viel ${u.small} sind das zusammen?`,
      ),
    ],
  };
}

// 7.6 anteil-ganzes-bestimmen -------------------------------------------------

interface WholeCtx { ctx: string; unit: string; min: number; max: number; text: (f: string, p: string, nm: string) => string; question: string; scale: number[] }
const WHOLE_CTX: WholeCtx[] = [
  { ctx: "strecke", unit: "km", min: 4, max: 30, scale: [1, 2, 3], text: (f, p) => `${f} der Wanderstrecke sind ${p}.`, question: "Wie lang ist die ganze Strecke?" },
  { ctx: "taschengeld", unit: "€", min: 10, max: 60, scale: [1, 2, 5], text: (f, p, nm) => `${nm} hat ${f} des Taschengeldes ausgegeben, das sind ${p}.`, question: "Wie viel Taschengeld gab es insgesamt?" },
  { ctx: "klasse", unit: "Kinder", min: 20, max: 32, scale: [1, 2], text: (f, p) => `${f} der Klasse fahren mit dem Bus zur Schule, das sind ${p}.`, question: "Wie viele Kinder hat die Klasse?" },
  { ctx: "buch", unit: "Seiten", min: 60, max: 400, scale: [10, 20, 30], text: (f, p, nm) => `${nm} hat ${f} des Buches gelesen, das sind ${p}.`, question: "Wie viele Seiten hat das Buch?" },
  { ctx: "flasche", unit: "ml", min: 250, max: 1500, scale: [50, 100, 250], text: (f, p) => `${f} der Flasche sind ${p} Wasser.`, question: "Wie viel Wasser passt in die volle Flasche?" },
  { ctx: "freibad", unit: "Liegen", min: 40, max: 400, scale: [5, 10, 20], text: (f, p) => `Im Freibad sind ${f} der Liegen belegt, das sind ${p}.`, question: "Wie viele Liegen gibt es?" },
  { ctx: "skateboard", unit: "€", min: 30, max: 150, scale: [5, 10, 20], text: (f, p, nm) => `${nm} spart für ein Skateboard und hat schon ${f} des Preises: ${p}.`, question: "Wie viel kostet das Skateboard?" },
  { ctx: "fahrt", unit: "min", min: 30, max: 300, scale: [2, 5, 10], text: (f, p) => `${f} der Busfahrt ins Schullandheim sind vorbei, das sind ${p}.`, question: "Wie lange dauert die ganze Fahrt?" },
];

function ganzesBestimmen(level: Level, rng: Rng): Draft {
  const nm = pick(rng, NAMES);
  if (level < 3) {
    const c = pick(rng, WHOLE_CTX);
    for (let guard = 0; guard < 200; guard++) {
      const n = randInt(rng, 2, 10);
      const m = level === 1 ? 1 : pickCoprime(rng, n, 2, n - 1);
      if (m === undefined) continue;
      const unitPart = randInt(rng, 1, 12) * pick(rng, c.scale);
      const whole = unitPart * n;
      const p = unitPart * m;
      if (whole < c.min || whole > c.max) continue;
      const P = q(p, c.unit);
      const wholeGap = num(whole, { unit: c.unit, mistakes: [mistake(p / n, "Das Ganze ist größer als der Anteil. Multipliziere.", "ganzes-geteilt"), level === 1 ? mistake(p, `Das ist der gegebene Anteil. Rechne erst aus, wie viel ${fs(1, n)} ist.`, "ganzes-anteil-statt") : mistake(p * m, `Rechne erst aus, wie viel ${fs(1, n)} ist.`, "ganzes-zaehler-mal"), ...(level === 2 ? [mistake(p * n, `${P} sind ${fs(m, n)}, nicht ${fs(1, n)}. Teile zuerst durch ${m}.`, "ganzes-nicht-durch-zaehler")] : [])] });
      const steps = level === 1
        ? [step(c.question, [text(wholeGap)], `${P} sind ${fs(1, n)}. Das Ganze ist ${n}-mal so groß.`, `${P} · ${n} = ${q(whole, c.unit)}`, [
          wk("Anteil verstehen", `${P} sind ${fs(1, n)} des Ganzen.`),
          wk("Ganzes bestimmen", `Das Ganze ist ${n}-mal so groß wie ein Teil.`, `${P} · ${n} = ${q(whole, c.unit)}`),
        ])]
        : [
          step(`Wie viel ist ${fs(1, n)}?`, [text(F(1, n), " = ", num(unitPart, { unit: c.unit, mistakes: [mistake(p / n, `${P} sind ${fs(m, n)} – also ${m} solche Teile. Teile durch ${m}.`, "ganzes-nicht-durch-zaehler")] }))], `${P} sind ${m} Teile zu je ${fs(1, n)}.`, `${P} : ${m} = ${q(unitPart, c.unit)}`, [
            wk("Teile zählen", `${P} sind ${fs(m, n)}, also ${m} Teile zu je ${fs(1, n)}.`),
            wk("Einen Teil bestimmen", `Teile durch die Zahl der Teile ${m}.`, `${P} : ${m} = ${q(unitPart, c.unit)}`),
          ]),
          step(c.question, [text(wholeGap)], `Das Ganze sind ${n} Teile zu je ${fs(1, n)}.`, `${q(unitPart, c.unit)} · ${n} = ${q(whole, c.unit)}`, [
            wk("Teile des Ganzen", `Das Ganze besteht aus ${n} Teilen zu je ${fs(1, n)}.`),
            wk("Ganzes berechnen", "Nimm den einen Teil mit der Zahl aller Teile mal.", `${q(unitPart, c.unit)} · ${n} = ${q(whole, c.unit)}`),
          ]),
        ];
      return { context: "ganzes: " + c.ctx, intro: [text(c.text(fs(m, n), P, nm))], steps };
    }
  }
  // Stufe 3: fehlender Bruch, fehlende Einheit, fehlendes Ganzes
  const lines: Content[] = [];
  const explain: string[] = [];
  const workedRows: WorkedLine[] = [];
  let retryLine = "";
  {
    const unit = pick(rng, ["€", "kg", "km", "m", "l"]);
    const b = randInt(rng, 3, 10);
    const a = pickCoprime(rng, b, 1, b - 1);
    const k = randInt(rng, 2, 10);
    const V = b * k;
    lines.push(text(fracGap(a, b, { num: [mistake(a * k, "Kürze vollständig.", "kuerz-nicht-voll")], den: [mistake(V, "Kürze vollständig.", "kuerz-nicht-voll")] }), ` von ${q(V, unit)} = ${q(a * k, unit)}   (vollständig gekürzt)`));
    explain.push(`${q(a * k, unit)} von ${q(V, unit)} = ${fs(a * k, V)} = ${fs(a, b)}`);
    workedRows.push(wk("Bruch bestimmen", `Teil durch Ganzes: ${q(a * k, unit)} von ${q(V, unit)}. Kürze vollständig.`, `${fs(a * k, V)} = ${fs(a, b)}`));
  }
  {
    const u = pick(rng, UNIT_PAIRS.filter((x) => x.f >= 24));
    const d = pick(rng, [2, 3, 4, 5, 10].filter((x) => u.f % x === 0));
    const n = pickCoprime(rng, d, 1, d - 1);
    const optionSet = [...new Set([u.big, u.small, ...UNIT_PAIRS.filter((x) => x.small === u.big).map((x) => x.big), ...UNIT_PAIRS.filter((x) => x.big === u.small).map((x) => x.small)])];
    const options = shuffle(rng, optionSet);
    lines.push(text(F(n, d), " von 1 ", sel(options, options.indexOf(u.big), (label) => oc(
      "Rechne nach: Wie viele kleine Einheiten hat eine große?", "Einheit verwechselt", `Du hast „${label}“ gewählt. Mit dieser Einheit passt der Umrechnungsfaktor nicht zum Ergebnis in ${u.small}.`,
      "Eine große Einheit besteht aus einer festen Zahl kleiner Einheiten, zum Beispiel 1 h aus 60 min.", `Überlege, welche große Einheit zusammen mit ${u.small} und dem Bruch zum Ergebnis passt.`, `Zum Ergebnis in ${u.small} gehört die Einheit ${u.big}.`)), ` = ${q((u.f / d) * n, u.small)}`));
    explain.push(`${fs(n, d)} von 1 ${u.big} = ${q((u.f / d) * n, u.small)}, denn 1 ${u.big} = ${q(u.f, u.small)}`);
    workedRows.push(wk("Einheit bestimmen", `Rechne mit 1 ${u.big} = ${q(u.f, u.small)}: erst durch den Nenner teilen, dann mit dem Zähler malnehmen.`, `${q(u.f, u.small)} : ${d} = ${q(u.f / d, u.small)}`, ...(n > 1 ? [`${q(u.f / d, u.small)} · ${n} = ${q((u.f / d) * n, u.small)}`] : [])));
    const bigOptions = options.filter((o) => o !== u.small);
    retryLine = bigOptions.length >= 2
      ? `Rechne zuerst ${fs(n, d)} von 1 ${bigOptions[0]} und von 1 ${bigOptions[1]} aus. Vergleiche beide Ergebnisse mit ${q((u.f / d) * n, u.small)}.`
      : "";
  }
  {
    const unit = pick(rng, ["€", "kg", "min", "km", "ml"]);
    const n = randInt(rng, 3, 10);
    const m = pickCoprime(rng, n, 2, n - 1) ?? 1;
    const k = randInt(rng, 2, 12) * (unit === "ml" ? 10 : 1);
    lines.push(text(F(m, n), " von ", num(k * n, { mistakes: [mistake(k * m, "Das ist der gegebene Anteil. Gesucht ist das Ganze – multipliziere den Anteil mit dem Nenner.", "ganzes-anteil-statt"), mistake((k * m * m) / n, "Rechne erst aus, wie viel 1/" + n + " ist, und vervielfache es dann mit " + n + ".", "ganzes-stamm-falsch")] }), ` ${unit} = ${q(k * m, unit)}`));
    explain.push(`${fs(1, n)} sind ${q(k * m, unit)} : ${m} = ${q(k, unit)}; ${q(k, unit)} · ${n} = ${q(k * n, unit)}`);
    workedRows.push(wk("Ganzes bestimmen", `Erst durch den Zähler ${m} teilen, dann mit dem Nenner ${n} malnehmen.`, `${q(k * m, unit)} : ${m} = ${q(k, unit)}`, `${q(k, unit)} · ${n} = ${q(k * n, unit)}`));
  }
  return {
    steps: [step(
      "Ergänze die Lücken.",
      lines,
      "Anteil = $\\displaystyle \\frac{\\text{Teil}}{\\text{Ganzes}}$. Vom Anteil zum Ganzen: erst durch den Zähler teilen, dann mit dem Nenner malnehmen.",
      explain.join("; "),
      workedRows,
      retryLine,
    )],
  };
}

export const bruecheBlocks: BlockDef[] = [
  block("bruch-anteil-ablesen", [1, 2, 3], anteilAblesen),
  block("bruch-anteil-faerben", [1, 2, 3], anteilFaerben),
  block("bruch-darstellung-pruefen", [1, 2, 3], darstellungPruefen),
  block("bruch-ergaenzen-ganzes", [1, 2, 3], ergaenzenGanzes),
  block("bruch-stammbrueche-vergleichen", [1, 2, 3], stammbruecheVergleichen),
  block("bruch-ganzes-rekonstruieren", [1, 2, 3], ganzesRekonstruieren),
  block("bruch-anteil-sachsituation", [1, 2, 3], anteilSachsituation),
  block("bruch-spielfeld-anteile", [1, 2, 3], spielfeldAnteile),
  block("bruch-spielfeld-max-min", [1, 2, 3], maxMin),
  block("gemischt-echt-unecht", [1, 2, 3], echtUnecht),
  block("gemischt-bild-ablesen", [1, 2, 3], bildAblesen),
  block("gemischt-in-unecht", [1, 2, 3], inUnecht),
  block("gemischt-aus-unecht", [1, 2, 3], ausUnecht),
  block("gemischt-natuerliche-zahl", [1, 2, 3], natuerlicheZahl),
  block("gemischt-luecken", [1, 2, 3], gemischtLuecken),
  block("gemischt-bis-ganzes", [1, 2, 3], bisGanzes),
  block("gemischt-darstellung-pruefen", [1, 2, 3], mixDarstellung),
  block("erweitern-kuerzen-bild", [1, 2, 3], kuerzenBild),
  block("erweitern-mit-zahl", [1, 2, 3], erweiternMitZahl),
  block("kuerzen-mit-zahl", [1, 2, 3], kuerzenMitZahl),
  block("kuerzen-vollstaendig", [1, 2, 3], kuerzenVollstaendig),
  block("erweitern-kuerzen-zielnenner", [1, 2, 3], zielnenner),
  block("erweitern-kuerzen-luecken", [1, 2, 3], kuerzenLuecken),
  block("erweitern-gleichwertig-pruefen", [1, 2, 3], gleichwertigPruefen),
  block("kuerzen-fehler-finden", [1, 2, 3], kuerzenFehler),
  block("bruch-vergleich-bild", [1, 2, 3], vergleichBild),
  block("bruch-vergleich-hauptnenner", [1, 2, 3], hauptnenner),
  block("bruch-vergleich-ordnen", [1, 2, 3], ordnen),
  block("bruch-zahlenstrahl-ablesen", [1, 2, 3], zahlenstrahlAblesen),
  block("bruch-zahlenstrahl-eintragen", [1, 2, 3], zahlenstrahlEintragen),
  block("bruch-vergleich-benchmark", [1, 2, 3], benchmark),
  block("bruch-vergleich-gemischt", [1, 2, 3], vergleichGemischt),
  block("bruch-vergleich-zwischen", [1, 2, 3], zwischen),
  block("quotient-verteilen", [1, 2, 3], verteilen),
  block("quotient-bruch-schreiben", [1, 2, 3], bruchSchreiben),
  block("quotient-gemischt-division", [1, 2, 3], gemischtDivision),
  block("quotient-null", [1, 2, 3], quotientNull),
  block("quotient-situation-zuordnen", [1, 2, 3], situationZuordnen),
  block("anteil-groesse-berechnen", [1, 2, 3], dayNoted(groesseBerechnen)),
  block("anteil-strecke", [1, 2, 3], strecke),
  block("anteil-bruch-als-masszahl", [1, 2, 3], dayNoted(alsMasszahl)),
  block("anteil-in-groessere-einheit", [1, 2, 3], dayNoted(inGroessere)),
  block("anteil-bruch-bestimmen", [1, 2, 3], dayNoted(bruchBestimmen)),
  block("anteil-vergleichen", [1, 2, 3], anteilVergleichen),
  block("anteil-sachaufgaben", [1, 2, 3], sachaufgaben),
  block("anteil-ganzes-bestimmen", [1, 2, 3], ganzesBestimmen),
];
