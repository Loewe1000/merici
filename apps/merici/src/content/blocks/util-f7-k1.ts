// Helfer für Klasse 7, Kapitel 1 (Zuordnungen, Dreisatz, Tabellenkalkulation).
// Werte werden als Kommazahlen gerechnet und über rnd() von Rundungsartefakten befreit
// (alle vorkommenden Werte haben höchstens 3 Nachkommastellen).

import { formatNumber } from "../check";
import type { Content, DreisatzChain, Inline, Level, Mistake, MistakeDetail, NumberGap, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { num, pick, randInt, shuffle } from "./util-k1b";
import { explanationLines } from "./worked-explanation";

export type Draft = Omit<Task, "blockId" | "level" | "key">;

export const rnd = (v: number) => Math.round(v * 1e6) / 1e6;
/** Zahl in deutscher Schreibweise (ohne Artefakte) */
export const f = (v: number) => formatNumber(rnd(v));
/** Geldbetrag ohne Einheit mit zwei Nachkommastellen: 1,20 · 6,00 */
export function money(v: number): string {
  const cents = Math.round(v * 100);
  const int = Math.floor(cents / 100);
  return `${formatNumber(int)},${String(cents % 100).padStart(2, "0")}`;
}
/** Geldbetrag im Text: 1,20 € · 6 € */
export const eur = (v: number) => (Number.isInteger(rnd(v)) ? `${f(v)} €` : `${money(v)} €`);
/** Geldbetrag mit Cent: immer zwei Nachkommastellen */
export const eur2 = (v: number) => `${money(v)} €`;

/** Zahl mit passendem Mengenwort: 1 Kind, 2 Kinder (Eins immer im Singular) */
export const cnt = (n: number, one: string, many: string) => `${f(n)} ${rnd(n) === 1 ? one : many}`;

export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
/** Hat v höchstens d Nachkommastellen? */
export const decOk = (v: number, d: number) => isInt(rnd(v * 10 ** d));

export const m = (value: number, message: string): Mistake => ({ value: rnd(value), message });

export const dropAnswers = (mistakes: Mistake[], answers: number[]): Mistake[] => mistakes.filter((mk) => !answers.some((a) => Math.abs(a - mk.value) < 1e-9));

/**
 * Zahlenlücke (ganzzahlig oder Kommazahl). Die Komma-Taste zeigt die App nur, wenn decimal gesetzt ist – also
 * immer, wenn Kommazahlen vorkommen (Lösung oder ein Fehlerwert). Feldbreite einheitlich (mind. 4 Zeichen).
 */
export function g(answer: number, mistakes: Mistake[] = [], opts: { dec?: boolean; unit?: string; width?: number; tol?: number } = {}): NumberGap {
  const a = rnd(answer);
  const tol = opts.tol ?? 0;
  const cleaned = mistakes.map((x) => (decOk(x.value, 3) ? x : { ...x, value: rnd(Math.round(x.value * 1000) / 1000) }));
  const kept = tol ? cleaned.filter((x) => Math.abs(x.value - a) > tol + 1e-9) : cleaned;
  const extra: Partial<NumberGap> = { mistakes: kept };
  if (tol) extra.tolerance = tol;
  if (opts.dec || !Number.isInteger(a) || kept.some((x) => !Number.isInteger(x.value))) extra.decimal = true;
  extra.width = Math.max(opts.width ?? (extra.decimal ? 5 : 4), String(a).length);
  if (opts.unit) extra.unit = opts.unit;
  return num(a, extra);
}
/** Geldlücke */
export const mg = (answer: number, mistakes: Mistake[] = [], unit?: string) => g(answer, mistakes, { dec: true, unit });

export type OptMistake = { option: number; message: string } & MistakeDetail;
export const sel = (options: string[], answer: number, mistakes?: OptMistake[]): SelectGap => (mistakes?.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer });
export const text = (...parts: Inline[]): Content => ({ t: "text", parts });
/** Lösungsweg-Zeile: Titel, Erklärsatz, optional Rechnung(en) */
export const W = (title: string, textLine: string, ...calc: string[]): WorkedLine => (calc.length ? { title, text: textLine, calc } : { title, text: textLine });
/** Schritt; worked = eigener Lösungsweg (sonst wird er aus explanation gebaut, siehe finishSteps) */
export const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step => (worked ? { instruction, content, hint, explanation, worked } : { instruction, content, hint, explanation });

/**
 * Gezielte Rückmeldung zu einer falschen Auswahl-Option: message = knappe Prüffrage am Feld (ohne Lösung),
 * why = was bei dieser Wahl schiefgelaufen ist, short = Zeile für den Lösungsweg, row = Zeile im Lösungsweg.
 */
export function om(option: number, message: string, why: string, short: string, row = 0, extra: { tag?: string; rule?: string; next?: string } = {}): OptMistake {
  return { option, message, why, short, row, tag: extra.tag ?? "Auswahl", rule: extra.rule, next: extra.next ?? "Prüfe die Aufgabe noch einmal mit dieser Frage im Kopf." };
}
/** Auswahl-Knöpfe in fester Reihenfolge mit gezielten Rückmeldungen */
export const fixedChoiceM = (options: string[], answer: number, mistakes: OptMistake[]): Content => ({ t: "choice", options, answer: [answer], mistakes });

const numRe = (v: string) => new RegExp(`(^|[^\\d,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\d]|,\\d)`);
/** Zeile des Lösungswegs, in der die Zahl vorkommt (die letzte); sonst die letzte Zeile */
function rowOf(worked: WorkedLine[], answer: number): number {
  const variants = [...new Set([f(answer), money(answer)])];
  let hit = -1;
  worked.forEach((line, i) => { if ([line.text, ...(line.calc ?? [])].some((t) => variants.some((v) => numRe(v).test(t)))) hit = i; });
  return hit >= 0 ? hit : worked.length - 1;
}

function withRows(source: Step): Step {
  let worked = source.worked;
  if (!worked) {
    const parts = explanationLines(source.explanation);
    if (parts.length >= 2) worked = parts.map((part) => ({ title: /\d/.test(part) && /[=≈<>≤≥]/.test(part) && !/[\p{L}]{4,}\s+[\p{L}]{4,}/u.test(part) ? "Rechnung" : "Überlegung", text: part }));
  }
  if (!worked) return source;
  const last = worked.length - 1;
  const fix = (node: unknown): void => {
    if (Array.isArray(node)) { node.forEach(fix); return; }
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (Array.isArray(o.mistakes)) {
      for (const m of o.mistakes as Record<string, unknown>[]) {
        if (m && typeof m === "object" && m.row === undefined) m.row = o.gap === "number" && typeof o.answer === "number" ? rowOf(worked!, o.answer) : last;
      }
    }
    for (const [k, v] of Object.entries(o)) if (k !== "mistakes") fix(v);
  };
  fix(source.content);
  return { ...source, worked };
}

/** Lösungswege und Zeilenverweise der Fehlerkarten für alle Schritte setzen */
export const finishSteps = (steps: Step[]): Step[] => steps.map(withRows);

/** Wertetabelle waagerecht: Kopfzeile = Ausgangswerte, zweite Zeile = zugeordnete Werte */
export function hTable(xHead: string, yHead: string, xs: Inline[][], ys: Inline[][]): Content {
  return { t: "table", head: [[xHead], ...xs], rows: [[[yHead], ...ys]], rowHeads: true };
}
/** Wertetabelle waagerecht mit weiteren Zeilen (z. B. Quotientenzeile) */
export function hTableRows(xHead: string, xs: Inline[][], rows: { head: string; cells: Inline[][] }[]): Content {
  return { t: "table", head: [[xHead], ...xs], rows: rows.map((r) => [[r.head], ...r.cells]), rowHeads: true };
}

// ---------------------------------------------------------------------------
// Dreisatz-Schema: Zeilen mit Werten, Operatoren zwischen den Zeilen (als Text „: 4“ bzw. Lücken)

export type Op = ":" | "·";
export const OPS: Op[] = [":", "·"];
export const opText = (op: Op, n: number) => `${op} ${f(n)}`;

/**
 * Operator-Zelle:
 * text = „↓ : 4“ · numgap = Zeichen vorgegeben, Zahl als Lücke · gap = Zeichen und Zahl als Lücke ·
 * sign = nur das Zeichen als Lücke, Zahl steht da („↓ {:|·} 4“) · signSame = nur das Zeichen, „gleiche Zahl“ (Zahl ist links eine Lücke) ·
 * none = leer (beim proportionalen Dreisatz ist rechts dasselbe wie links) ·
 * free = Zeichen und Zahl frei gewählt (Dreisatz mit freier Kette, schemaChain): Auswahl ohne Fehlerhinweise, Zahl mit Komma
 */
export type OpCell = { op: Op; n: number; show: "text" | "gap" | "numgap" | "sign" | "signSame" | "none" | "free"; policy?: "same" | "opposite" };
export type ValCell = { v: number; show: "text" | "gap"; mistakes?: Mistake[]; fmt?: (v: number) => string; dec?: boolean; money?: boolean };

/** Fehlerkarte zur falschen Rechenart (Rechenzeichen-Auswahl): proportional rechts wie links, antiproportional das Gegenteil */
function opMistakes(right: Op, row: number, policy: "same" | "opposite" = "opposite"): OptMistake[] {
  const wrong = OPS.indexOf(right === ":" ? "·" : ":");
  if (policy === "same") {
    const verb = (op: Op) => (op === ":" ? "geteilt" : "malgenommen");
    return [om(
      wrong,
      "Vergleiche mit dem Rechenzeichen links: Was passiert bei einer proportionalen Zuordnung auf der rechten Seite?",
      `Bei proportionalen Zuordnungen wird rechts genauso gerechnet wie links. Links wird ${verb(right)}, also wird auch rechts ${verb(right)} – nicht ${verb(right === ":" ? "·" : ":")}.`,
      `Rechts rechnet man dasselbe wie links: ${right === ":" ? "teilen" : "malnehmen"}.`,
      row,
      { tag: "Andere Rechenart", rule: "Bei proportionalen Zuordnungen rechnet man rechts dasselbe wie links: teilen bleibt teilen, malnehmen bleibt malnehmen.", next: "Sieh nach, welches Rechenzeichen links steht, und wähle rechts dasselbe." },
    )];
  }
  const name = (op: Op) => (op === ":" ? "Teilen" : "Malnehmen");
  return [om(
    wrong,
    "Vergleiche mit dem Rechenzeichen links: Was passiert bei einer antiproportionalen Zuordnung auf der rechten Seite?",
    `Bei antiproportionalen Zuordnungen gilt „doppelt so viel – halb so viel“. Deshalb rechnet man rechts nicht dasselbe wie links, sondern das Gegenteil: ${name(right)} passt zu ${right === ":" ? "einem linken Malnehmen" : "einem linken Teilen"}.`,
    `Links und rechts rechnet man gegensätzlich: ${right === ":" ? "links Malnehmen, rechts Teilen" : "links Teilen, rechts Malnehmen"}.`,
    row,
    { tag: "Gleiche Rechenart", rule: "Bei antiproportionalen Zuordnungen rechnet man rechts das Gegenteil von links: teilen ↔ malnehmen.", next: "Sieh nach, welches Rechenzeichen links steht, und wähle rechts das gegensätzliche." },
  )];
}

export function opCell(c: OpCell | null, mistakes: Mistake[] = [], row = 0): Inline[] {
  if (!c || c.show === "none") return [""];
  const policy = c.policy ?? "opposite";
  if (c.show === "text") return ["↓ " + opText(c.op, c.n)];
  if (c.show === "free") return ["↓ ", sel(OPS, OPS.indexOf(c.op)), " ", g(c.n, mistakes, { dec: true, width: 3 })];
  if (c.show === "numgap") return [`↓ ${c.op} `, g(c.n, mistakes, { dec: !isInt(c.n), width: 3 })];
  if (c.show === "sign") return ["↓ ", sel(OPS, OPS.indexOf(c.op), opMistakes(c.op, row, policy)), " " + f(c.n)];
  if (c.show === "signSame") return ["↓ ", sel(OPS, OPS.indexOf(c.op), opMistakes(c.op, row, policy)), " gleiche Zahl"];
  return ["↓ ", sel(OPS, OPS.indexOf(c.op), opMistakes(c.op, row, policy)), " ", g(c.n, mistakes, { dec: !isInt(c.n), width: 3 })];
}
export function valCell(c: ValCell): Inline[] {
  if (c.show === "text") return [(c.fmt ?? f)(c.v)];
  const gap = g(c.v, c.mistakes ?? [], { dec: c.dec || c.money });
  return [c.money ? { ...gap, money: true } : gap];
}

export interface SchemaRow { left: OpCell | null; x: ValCell; y: ValCell; right: OpCell | null; leftMistakes?: Mistake[]; rightMistakes?: Mistake[] }

/** Zeile „1“ (bzw. bei drei Zeilen der Zwischenwert) und Ergebniszeile einer Dreisatz-Tabelle – nur Darstellung (table.arrows) */
export function schemaMarks(xs: number[]): { unit?: number; result?: number } {
  const one = xs.findIndex((x, i) => i > 0 && i < xs.length - 1 && Math.abs(x - 1) < 1e-9);
  const unit = one >= 0 ? one : xs.length === 3 ? 1 : undefined;
  return { ...(unit !== undefined ? { unit } : {}), ...(xs.length > 1 ? { result: xs.length - 1 } : {}) };
}

/**
 * Dreisatz-Tabelle; sind alle rechten Operatoren leer, entfällt die rechte Spalte. Die Operatoren zeichnet die App als
 * gebogene Pfeile außen an der Tabelle (table.arrows, zählt nicht zum Fingerabdruck); im Text bleiben sie „↓ : 5“.
 */
export function schema(xHead: string, yHead: string, rows: SchemaRow[]): Content {
  const noRight = rows.every((r) => !r.right || r.right.show === "none");
  return {
    t: "table",
    head: noRight ? [[""], [xHead], [yHead]] : [[""], [xHead], [yHead], [""]],
    rows: rows.map((r, i) => {
      const cells = [opCell(r.left, r.leftMistakes, Math.max(0, i - 1)), valCell(r.x), valCell(r.y)];
      return noRight ? cells : [...cells, opCell(r.right, r.rightMistakes, Math.max(0, i - 1))];
    }),
    arrows: { left: true, ...(noRight ? {} : { right: true }), ...schemaMarks(rows.map((r) => r.x.v)) },
  };
}

/**
 * Dreisatz-Tabelle mit frei gewählter Kette (table.chain, Prüfung in dreisatz.ts): Das Kind wählt den Zwischenwert selbst oder
 * rechnet direkt (Zeilen in free dürfen ganz leer bleiben). rows = Musterweg (Operatoren meist show "free", Zwischenwerte als
 * Lücken); die Musterlösung steht in chain (x, y, ops). Fingerabdruck wie die frühere Fassung before (keyLike).
 */
export function schemaChain(xHead: string, yHead: string, rows: SchemaRow[], opts: { anti?: boolean; free?: number[] }, before: Content): Content {
  const chain: DreisatzChain = {
    x: rows.map((r) => r.x.v),
    y: rows.map((r) => r.y.v),
    ops: rows.slice(1).map((r) => ({ op: r.left?.op ?? "·", n: r.left?.n ?? 1 })),
    ...(opts.anti ? { anti: true } : {}),
    ...(opts.free?.length ? { free: opts.free } : {}),
  };
  return keyLike({ ...schema(xHead, yHead, rows), chain }, before);
}

/**
 * Ausgefüllte Dreisatz-Tabelle für den Lösungsweg (ohne Lücken, keyless): Werte als Text, Operatoren links und rechts
 * (proportional rechts dasselbe, antiproportional das Gegenteil). steps[i] = Schritt von Zeile i nach i + 1.
 */
export function schemaShow(xHead: string, yHead: string, xs: string[], ys: string[], steps: { op: Op; n: number | string; right?: { op: Op; n: number | string } }[], xVals?: number[]): Content {
  const lbl = (op: Op, nn: number | string) => `↓ ${op} ${typeof nn === "number" ? f(nn) : nn}`;
  return {
    t: "table",
    head: [[""], [xHead], [yHead], [""]],
    rows: xs.map((x, i) => {
      const s = i > 0 ? steps[i - 1] : undefined;
      return [[s ? lbl(s.op, s.n) : ""], [x], [ys[i]], [s ? lbl(s.right?.op ?? s.op, s.right?.n ?? s.n) : ""]];
    }),
    arrows: { left: true, right: true, ...schemaMarks(xVals ?? xs.map((x) => Number(x.replace(/\s/g, "").replace(",", ".")))) },
    keyAs: [],
  };
}

// ---------------------------------------------------------------------------
// Zufall/Kleinkram

export { num, pick, randInt, shuffle };
export const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Aylin", "Luca", "Sophie", "Elias", "Zoe", "Milan"];

/** Einfach- oder Mehrfachauswahl; Reihenfolge gemischt */
export function choice(rng: Rng, correct: string[], wrong: string[], multiple = correct.length > 1): Content {
  const uniqueWrong = [...new Set(wrong)].filter((item) => !correct.includes(item));
  const options = shuffle(rng, [...correct, ...uniqueWrong]);
  const answer = correct.map((item) => options.indexOf(item)).sort((a, b) => a - b);
  return multiple ? { t: "choice", options, answer, multiple: true } : { t: "choice", options, answer };
}
/** Auswahl in fester Reihenfolge (z. B. ja / nein) */
export const fixedChoice = (options: string[], answer: number): Content => ({ t: "choice", options, answer: [answer] });

/** k verschiedene Werte aus einer Liste, aufsteigend sortiert */
export function sortedSample(rng: Rng, items: readonly number[], k: number): number[] {
  return shuffle(rng, items).slice(0, k).sort((a, b) => a - b);
}

export const lv = <T,>(level: Level, a: T, b: T, c: T) => (level === 1 ? a : level === 2 ? b : c);

/** ggT */
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G"];
