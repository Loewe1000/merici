// Helfer für ausführliche Lösungswege (worked) und Fehler-Erklärungen (why) in Kapitel 1.1–1.4
// (Daten, große Zahlen, Runden, Zahlenstrahl). Nur von k1-daten, k1-zahlen, k1-runden und k1-zahlenstrahl benutzt.
// Keine Zufallsaufrufe hier – die Aufgaben selbst bleiben unverändert.

import type { BarGap, Content, Mistake, MistakeDetail, NumberGap, NumberLineSpec, PointGap, SelectGap, Step, WorkedLine } from "../types";
import { formatNumber } from "../check";
import { num, PLACE_SHORT, step } from "./util-k1a";

/** eine Zeile des Lösungswegs, optional mit Darstellung (ohne Lücken) – alt, ohne Titel */
export const W = (text: string, ...show: Content[]): WorkedLine => (show.length ? { text, show } : { text });

/**
 * eine Zeile des Lösungswegs: Titel („Was ich mache“), kurzer Text, Rechnung(en) (eine Zeile je Eintrag) und optional Bild.
 * calc = null/"" → keine Rechnung.
 */
export function L(title: string, text: string, calc?: string | (string | false | null | undefined)[] | null, ...show: Content[]): WorkedLine {
  const line: WorkedLine = { title, text };
  const list = (Array.isArray(calc) ? calc : [calc]).filter((item): item is string => !!item);
  if (list.length) line.calc = list;
  if (show.length) line.show = show;
  return line;
}

/** Zusatzangaben zu einem Fehler: tag, rule, next, nextShow, row, short (siehe MistakeDetail) */
export type Detail = Omit<MistakeDetail, "why">;

/**
 * erwarteter Fehler: kurze Meldung am Feld + ausführliche Erklärung (ohne die Lösung zu nennen) + Details (Objekt).
 * Weitere Texte = Ersatz-Erklärungen, falls `why` zufällig die Lösungszahl enthält (z. B. Schrittweite = gesuchte Zahl).
 */
export const mk = (value: number, message: string, why: string, ...rest: (string | Detail | undefined)[]): Mistake => {
  const alts = rest.filter((item): item is string => typeof item === "string");
  const detail = Object.assign({}, ...rest.filter((item): item is Detail => !!item && typeof item === "object")) as Detail;
  return (alts.length ? { value, message, why, ...detail, alts } : { value, message, why, ...detail }) as Mistake;
};

/** Enthält der Text die Zahl als eigenes Wort (nicht Teil einer längeren Zahl)? – wie im Selbsttest */
export function mentionsNumber(text: string, value: number): boolean {
  const spaces = /[\u202f\u00a0\u2009]/g;
  const formatted = formatNumber(value).replace(spaces, " ");
  const variants = [...new Set([formatted, formatted.replace(/ /g, ""), String(value).replace(".", ",")])];
  const clean = text.replace(spaces, " ");
  return variants.some((v) => new RegExp(`(^|[^\\d,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?")}(?![\\d]|,\\d)`).test(clean));
}

/** why so wählen, dass die Lösung nicht darin vorkommt (erste passende Ersatz-Erklärung), alts entfernen */
function settle(item: Mistake, answer: number): Mistake {
  const { alts, ...rest } = item as Mistake & { alts?: string[] };
  if (!alts || !rest.why || !mentionsNumber(rest.why, answer)) return rest;
  const better = alts.find((text) => !mentionsNumber(text, answer));
  return better ? { ...rest, why: better } : rest;
}

export type Hint = { message: string; why: string } & Detail;

type Maybe<T> = T | null | undefined | false;

/** Fehlerliste säubern: nur ganze Zahlen > 0, nicht die Lösung, keine doppelten, nicht in `avoid` */
function cleanMistakes(answer: number, list: Maybe<Mistake>[], avoid: number[] = [], allowDecimal = false, allowZero = false): Mistake[] {
  const seen = new Set<number>();
  const out: Mistake[] = [];
  for (const item of list) {
    if (!item) continue;
    const v = item.value;
    if (!Number.isFinite(v) || v < 0 || (v === 0 && !allowZero) || (!allowDecimal && !Number.isInteger(v))) continue;
    if (Math.abs(v - answer) < 1e-9 || seen.has(v) || avoid.some((a) => Math.abs(a - v) < 1e-9)) continue;
    seen.add(v);
    out.push(settle(item, answer));
  }
  return out;
}

/** Zahlenlücke mit erwarteten Fehlern (gesäubert, siehe cleanMistakes) */
export function numW(answer: number, mistakes: Maybe<Mistake>[], extra: Partial<NumberGap> = {}, avoid: number[] = []): NumberGap {
  return num(answer, { ...extra, mistakes: cleanMistakes(answer, mistakes, avoid, !!extra.decimal) });
}

/** Fehlerliste auffüllen: Ersatz-Fehler nur so lange anhängen, bis es `min` verschiedene gültige Werte (> 0, ≠ Lösung) gibt */
export function fill(answer: number, list: Maybe<Mistake>[], extras: Maybe<Mistake>[], min = 4, allowZero = false): Mistake[] {
  const out = list.filter((item): item is Mistake => !!item);
  const ok = (v: number) => (v > 0 || (allowZero && v === 0)) && v !== answer && Number.isInteger(v);
  const values = () => new Set(out.map((item) => item.value).filter(ok));
  for (const extra of extras) {
    if (values().size >= min) break;
    if (extra && ok(extra.value) && !values().has(extra.value)) out.push(extra);
  }
  return out;
}

/** Ziffernfeld (Stellenwerttafel): wie numW, aber 0 ist ein möglicher Fehlerwert */
export function digitW(answer: number, mistakes: Maybe<Mistake>[]): NumberGap {
  return num(answer, { mistakes: cleanMistakes(answer, mistakes, [], false, true) });
}

/** Auswahllücke (Dropdown) mit Hinweisen je falscher Option */
export function selW(options: string[], answer: number, mistakes: Maybe<{ option: number } & Hint>[]): SelectGap {
  const seen = new Set<number>();
  const list = mistakes.filter((item): item is { option: number } & Hint => {
    if (!item || item.option === answer || item.option < 0 || item.option >= options.length || seen.has(item.option)) return false;
    seen.add(item.option);
    return true;
  });
  return list.length ? { gap: "select", options, answer, mistakes: list } : { gap: "select", options, answer };
}

/**
 * Hinweise an eine Auswahl (t: "choice") hängen – je falscher Option über ihren Text.
 * missing (nur Mehrfachauswahl): Hinweis, wenn diese RICHTIGE Option vergessen wurde.
 */
export function withChoice(node: Content, hint: (option: string, index: number) => Maybe<Hint>, missing?: (option: string, index: number) => Maybe<Hint>): Content {
  if (node.t !== "choice") return node;
  const mistakes = node.options.flatMap((option, index) => {
    const correct = node.answer.includes(index);
    if (correct && !(node.multiple && missing)) return [];
    const h = correct ? missing!(option, index) : hint(option, index);
    return h ? [{ option: index, ...h }] : [];
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Hinweise an eine Zuordnung (t: "match") für falsche Paare (Indizes links/rechts) */
export function withMatch(node: Content, pairs: Maybe<{ left: number; right: number } & Hint>[]): Content {
  if (node.t !== "match") return node;
  const seen = new Set<string>();
  const mistakes = pairs.flatMap((pair) => {
    if (!pair || node.answer[pair.left] === pair.right || pair.right < 0 || pair.right >= node.right.length) return [];
    const key = `${pair.left}/${pair.right}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ ...pair }];
  });
  return mistakes.length ? { ...node, mistakes } : node;
}

/** Punkt setzen am Zahlenstrahl: erwartete falsche Lagen (nur Striche auf dem Strahl) */
export function pointW(answer: number, line: NumberLineSpec, mistakes: Maybe<Mistake>[]): PointGap {
  const onLine = (v: number) => v >= line.start - 1e-9 && v <= line.end + 1e-9 && Math.abs((v - line.start) / line.step - Math.round((v - line.start) / line.step)) < 1e-9;
  const seen = new Set<number>();
  const list = mistakes.filter((item): item is Mistake => {
    if (!item || !onLine(item.value) || Math.abs(item.value - answer) < 1e-9 || seen.has(item.value)) return false;
    seen.add(item.value);
    return true;
  }).map((item) => settle(item, answer));
  return list.length ? { gap: "point", answer, tolerance: 0, mistakes: list } : { gap: "point", answer, tolerance: 0 };
}

/** Säule ziehen: erwartete falsche Höhen (nur erreichbare Werte: > 0, ≤ max, im Raster) */
export function barW(answer: number, max: number, snap: number, mistakes: Maybe<Mistake>[], extra: Partial<BarGap> = {}): BarGap {
  const seen = new Set<number>();
  const list = mistakes.filter((item): item is Mistake => {
    if (!item) return false;
    const v = item.value;
    if (!(v > 0) || v > max + 1e-9 || Math.abs(v / snap - Math.round(v / snap)) > 1e-9 || Math.abs(v - answer) < 1e-9 || seen.has(v)) return false;
    seen.add(v);
    return true;
  }).map((item) => settle(item, answer));
  return { gap: "bar", answer, ...extra, ...(list.length ? { mistakes: list } : {}) };
}

/** Schritt mit ausführlichem Lösungsweg */
export function stepW(instruction: string, content: Content[], hint: string, explanation: string, worked: WorkedLine[]): Step {
  return { ...step(instruction, content, hint, explanation), worked };
}

/** Stellenwerttafel ohne Lücken: jede Zahl eine Zeile, rechtsbündig */
export function placeTable(numbers: number[], minColumns = 0): Content {
  const len = Math.max(minColumns, ...numbers.map((n) => String(n).length));
  const row = (n: number) => {
    const s = String(n);
    return [...Array(len - s.length).fill(null), ...s.split("")] as (string | null)[];
  };
  return { t: "placevalue", columns: PLACE_SHORT.slice(0, len).reverse(), rows: numbers.map(row) };
}

/** „1 Schritt“ / „3 Schritte“ */
export const schritte = (k: number) => `${k} ${k === 1 ? "Schritt" : "Schritte"}`;

/** „eine Null“ / „3 Nullen“ */
export const nullen = (k: number) => (k === 1 ? "eine Null" : `${k} Nullen`);

/**
 * Stellenwerttafel mit einer Zahl und einer Zeigerzeile darunter (ohne Lücken), z. B. Pfeil unter der Rundungsstelle.
 * marks: Stelle (Exponent) → Zeichen, z. B. { 2: "↑" } oder { 2: "?", 1: "0", 0: "0" }.
 */
export function markTable(n: number, marks: Record<number, string>, minColumns = 0): Content {
  const len = Math.max(minColumns, String(n).length, ...Object.keys(marks).map((e) => Number(e) + 1));
  const s = String(n).padStart(len, " ");
  const top = s.split("").map((ch) => (ch === " " ? null : ch));
  const bottom = Array.from({ length: len }, (_, i) => marks[len - 1 - i] ?? null);
  return { t: "placevalue", columns: PLACE_SHORT.slice(0, len).reverse(), rows: [top, bottom] };
}

/** erster Text, der die Lösung nicht nennt (für next/rule; der letzte ist der sichere Ersatz) */
export function safe(answer: number, ...texts: string[]): string {
  return texts.find((text) => !mentionsNumber(text, answer)) ?? texts[texts.length - 1];
}

/** Zusatzangaben als Vorgabe an mehrere Fehler hängen (eigene Angaben eines Fehlers gehen vor; false/null bleiben stehen) */
export function dflt<T extends object>(detail: Detail, list: (T | false | null | undefined)[]): (T | false | null | undefined)[] {
  return list.map((item) => (item ? ({ ...detail, ...item } as T) : item));
}

/** „1 Stelle“ / „3 Stellen“ */
export const pl = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
