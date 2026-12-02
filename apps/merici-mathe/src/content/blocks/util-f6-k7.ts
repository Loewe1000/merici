// Helfer für Klasse 6 · Kapitel 7 Daten (relative Häufigkeit, Diagramme, Klassen, Kennwerte, Tabellenkalkulation).
// Rechnen intern exakt: Prozent und Dezimalzahlen werden nach jeder Rechnung mit clean() von Gleitkomma-Resten befreit.

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, MistakeDetail, NumberGap, Rng, SelectGap, Step, WorkedLine } from "../types";
import { composition, pick, randInt, sample, shuffle, step } from "./util-k1a";

export const fmt = formatNumber;

/** Gleitkomma-Reste entfernen (0.1 + 0.2 → 0.3) */
export const clean = (x: number) => Math.round(x * 1e9) / 1e9;
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** „12,5 %“ */
export const pc = (x: number) => fmt(clean(x)) + " %";
/** „43,2°“ */
export const dg = (x: number) => fmt(clean(x)) + "°";
/** Prozentsatz von a an n */
export const pctOf = (a: number, n: number) => clean((a * 100) / n);
/** kleinster Prozentschritt, bei dem Anzahlen von n ganzzahlig bleiben (n = 25 → 4 %) */
export const pctStep = (n: number) => 100 / gcd(n, 100);

/** Zahlenlücke; Fehlerhinweise für die richtige Antwort, negative oder doppelte Werte werden entfernt. */
export function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const g: NumberGap = { gap: "number", answer: clean(answer), ...extra };
  if (!Number.isInteger(g.answer)) g.decimal = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    g.mistakes = extra.mistakes.filter((item) => {
      if (!Number.isFinite(item.value) || item.value < 0 || Math.abs(item.value - g.answer) < 1e-9) return false;
      if (extra.tolerance !== undefined && Math.abs(item.value - g.answer) <= extra.tolerance) return false;
      const key = Math.round(item.value * 1e6);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map((item) => ({ ...item, value: clean(item.value) }));
    if (!g.mistakes.length) delete g.mistakes;
  }
  return g;
}

/** Prozentlücke (feste Breite, Komma-Taste nach Wunsch) */
export const pgap = (p: number, mistakes: Mistake[] = [], decimal = false) => ng(p, { unit: "%", width: 4, mistakes, ...(decimal ? { decimal: true } : {}) });
/** Dezimalzahl-Lücke: Komma-Taste an, Breite verrät die Stellen nicht */
export const dgap = (x: number, mistakes: Mistake[] = []) => ng(x, { decimal: true, width: 5, mistakes });

export const mk = (value: number, message: string, remark = false): Mistake => (remark ? { value, message, remark } : { value, message });

/** Fehlerwert mit Zeile im Lösungsweg (Index in Step.worked), an der die Karte nach dem 2. Versuch markiert wird */
export const mkr = (value: number, message: string, row: number, extra: MistakeDetail & { remark?: boolean } = {}): Mistake => ({ value, message, row, ...extra });

/** Zeile des ausführlichen Lösungswegs: Titel, Erklärsatz, Rechnung(en) */
export const W = (title: string, text: string, ...calc: string[]): WorkedLine => ({ title, text, ...(calc.length ? { calc } : {}) });

/** Gleiche Ziffernfolge (der Vergleich liest „1,4“ und „14“ gleich) */
export const sameDigits = (a: number, b: number) => fmt(clean(a)).replace(/\D/g, "") === fmt(clean(b)).replace(/\D/g, "");

/** Schritt mit ausführlichem Lösungsweg und optionalem zweiten Tipp */
export const stepW = (instruction: string, content: Content[], hint: string, explanation: string, worked: WorkedLine[], hintRetry?: string): Step =>
  ({ ...step(instruction, content, hint, explanation), worked, ...(hintRetry ? { hintRetry } : {}) });

/** Schritt mit optionalem zweiten Tipp */
export const stepR = (instruction: string, content: Content[], hint: string, explanation: string, hintRetry?: string): Step =>
  ({ ...step(instruction, content, hint, explanation), ...(hintRetry ? { hintRetry } : {}) });

/** Umfragen mit genau vier natürlichen Antworten (Jahreszeiten): immer alle zeigen, sonst passt „alle Kinder“ nicht zur Tabelle */
export const fullSet = (survey: Survey, k: number) => (survey.key === "jahreszeit" ? survey.labels.length : k);

/** gezielte Rückmeldung zu einer Option: Meldung allein oder mit Details (ohne die Lösung zu nennen) */
export type OptionNote = string | ({ message: string } & MistakeDetail);
const noteOf = (n: OptionNote, row?: number) => (typeof n === "string" ? { message: n, ...(row === undefined ? {} : { row }) } : { ...n, ...(n.row === undefined && row !== undefined ? { row } : {}) });

/** Ankreuz-Auswahl mit gezielten Meldungen; Schlüssel = Text der (falschen) Option */
export function withOptionNotes(content: Content, notes: Record<string, OptionNote>, row?: number): Content {
  if (content.t !== "choice") return content;
  // Mehrfachwahl: auch eine vergessene richtige Option darf eine Meldung bekommen (gilt, wenn sie fehlt)
  const mistakes = content.options.flatMap((option, i) => (notes[option] !== undefined && (content.multiple || !content.answer.includes(i)) ? [{ option: i, ...noteOf(notes[option], row) }] : []));
  return mistakes.length ? { ...content, mistakes } : content;
}

/** Auswahl-Lücke mit gezielten Meldungen; Schlüssel = Text der (falschen) Option */
export function selNotes(options: string[], answer: number, notes: Record<string, OptionNote>, row?: number): SelectGap {
  const mistakes = options.flatMap((option, i) => (notes[option] !== undefined && i !== answer ? [{ option: i, ...noteOf(notes[option], row) }] : []));
  return { gap: "select", options, answer, ...(mistakes.length ? { mistakes } : {}) };
}

const decimalsOf = (x: number) => { const s = String(clean(x)); const i = s.indexOf("."); return i < 0 ? 0 : s.length - i - 1; };

/** Anmerkung für gerundete Eingaben, wenn der genaue Wert verlangt ist (kostet keinen Versuch) */
export function roundedRemarks(x: number, message = "Das ist gerundet – gib den genauen Wert an."): Mistake[] {
  const out: Mistake[] = [];
  for (let k = 0; k < decimalsOf(x); k++) {
    const r = clean(Math.round(x * 10 ** k) / 10 ** k);
    if (Math.abs(r - x) > 1e-9) out.push({ value: r, message, remark: true });
  }
  return out;
}

/**
 * Rundungsaufgabe: genauere (ungerundete) Eingaben geben eine Anmerkung, der abgeschnittene Wert einen gezielten Fehler.
 * digits = verlangte Nachkommastellen.
 */
export function unroundedRemarks(exact: number, digits: number, message: string): Mistake[] {
  const f = 10 ** digits;
  const ans = clean(Math.round(exact * f) / f);
  const out: Mistake[] = [];
  const trunc = clean(Math.floor(exact * f + 1e-9) / f);
  if (Math.abs(trunc - ans) > 1e-9) out.push({ value: trunc, message: "Runde richtig: Ist die nächste Ziffer 5 oder größer, wird aufgerundet." });
  for (let k = digits + 1; k <= digits + 3; k++) {
    const r = clean(Math.round(exact * 10 ** k) / 10 ** k);
    const tr = clean(Math.floor(exact * 10 ** k + 1e-9) / 10 ** k);
    for (const v of [r, tr]) if (Math.abs(v - ans) > 1e-9 && !out.some((m) => Math.abs(m.value - v) < 1e-9)) out.push({ value: v, message, remark: true });
  }
  return out;
}

export const list = (items: string[]) => (items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " und " + items[items.length - 1]);

// ---------------------------------------------------------------------------
// Namen und Umfragen

export const NAMES6 = [
  "Lina", "Jonas", "Emil", "Mila", "Paula", "Ben", "Noah", "Frieda", "Mats", "Ida", "Lotta", "Karl", "Ella", "Anton",
  "Leni", "Theo", "Yusuf", "Aylin", "Zoe", "Samira", "Luca", "Nele", "Janne", "Hamza", "Greta", "Milan",
];
export const CLASSES6 = ["6a", "6b", "6c", "6d", "6e"];

/** Genitiv eines Namens: „Linas“, aber „Mats’“, „Max’“ */
export const gen = (name: string) => (/[sßxz]$/.test(name) ? name + "’" : name + "s");

export function twoNames(rng: Rng): [string, string] {
  const [a, b] = sample(rng, NAMES6, 2);
  return [a, b];
}

export interface Survey {
  key: string;
  /** Thema ohne Gruppe, z. B. „Schulweg“ */
  topic: string;
  head: string;
  labels: string[];
  /** wer/was gezählt wird (Plural) */
  unit: string;
  /** false = keine Klasse davorsetzen (Würfeln, Wetter) */
  group?: boolean;
}

export const SURVEYS: Survey[] = [
  { key: "schulweg", topic: "Schulweg", head: "Schulweg", labels: ["Bus", "Fahrrad", "zu Fuß", "Auto", "Bahn", "Roller"], unit: "Kinder" },
  { key: "sport", topic: "Lieblingssport", head: "Sportart", labels: ["Fußball", "Schwimmen", "Handball", "Turnen", "Reiten", "Tanzen"], unit: "Kinder" },
  { key: "tier", topic: "Lieblingstier", head: "Tier", labels: ["Hund", "Katze", "Pferd", "Hase", "Hamster", "Vogel"], unit: "Kinder" },
  { key: "fach", topic: "Lieblingsfach", head: "Fach", labels: ["Mathe", "Deutsch", "Sport", "Kunst", "Musik", "Englisch"], unit: "Kinder" },
  { key: "snack", topic: "Pausensnack", head: "Snack", labels: ["Brot", "Obst", "Müsliriegel", "Gemüse", "Joghurt"], unit: "Kinder" },
  { key: "jahreszeit", topic: "Lieblingsjahreszeit", head: "Jahreszeit", labels: ["Frühling", "Sommer", "Herbst", "Winter"], unit: "Kinder" },
  { key: "instrument", topic: "Musikinstrument", head: "Instrument", labels: ["Klavier", "Gitarre", "Flöte", "Geige", "Schlagzeug", "keins"], unit: "Kinder" },
  { key: "freizeit", topic: "Liebste Freizeitbeschäftigung", head: "Beschäftigung", labels: ["Freunde treffen", "Sport", "Lesen", "Musik", "Zocken", "Malen"], unit: "Kinder" },
  { key: "getraenk", topic: "Getränk in der Pause", head: "Getränk", labels: ["Wasser", "Saft", "Tee", "Milch", "Schorle"], unit: "Kinder" },
  { key: "ferien", topic: "Ferienziel", head: "Ziel", labels: ["Nordsee", "Ostsee", "Harz", "zu Hause", "Ausland"], unit: "Kinder" },
  { key: "eis", topic: "Lieblingseis", head: "Sorte", labels: ["Schoko", "Vanille", "Erdbeere", "Zitrone", "Stracciatella", "Mango"], unit: "Kinder" },
  { key: "wuerfel", topic: "Augenzahlen beim Würfeln", head: "Augenzahl", labels: ["1", "2", "3", "4", "5", "6"], unit: "Würfe", group: false },
];

/** k Merkmale einer Umfrage in fester Reihenfolge */
export function surveyLabels(rng: Rng, survey: Survey, k: number): string[] {
  const idx = sample(rng, survey.labels.map((_, i) => i), Math.min(k, survey.labels.length)).sort((a, b) => a - b);
  return idx.map((i) => survey.labels[i]);
}

/** Titel wie „Schulweg der 6b“ */
export const surveyTitle = (survey: Survey, group: string) => (survey.group === false ? survey.topic : `${survey.topic} ${group}`);

/**
 * Zerlegt total in k Anzahlen, jede ein Vielfaches von unit und mindestens minUnits·unit;
 * bei distinct lauter verschiedene Werte.
 */
export function splitUnits(rng: Rng, total: number, k: number, unit: number, minUnits = 1, distinct = false): number[] {
  const units = total / unit;
  const maxUnits = Math.max(minUnits, units - minUnits * (k - 1));
  return composition(rng, units, k, minUnits, maxUnits, distinct).map((u) => u * unit);
}

// ---------------------------------------------------------------------------
// Tabellenkalkulation

export const COLS = ["A", "B", "C", "D", "E"];

/** Tabellenansicht: Spaltenköpfe A, B, C …, Zeilennummern ab 1 */
export function sheet(rows: (string | number)[][]): Content {
  const width = Math.max(...rows.map((r) => r.length));
  return {
    t: "table",
    head: [[""], ...COLS.slice(0, width).map((c): Inline[] => [c])],
    rows: rows.map((row, i) => [[String(i + 1)], ...Array.from({ length: width }, (_, j): Inline[] => [row[j] === undefined ? "" : typeof row[j] === "number" ? fmt(row[j] as number) : String(row[j])])]),
    rowHeads: true,
  };
}

// ---------------------------------------------------------------------------
// Zahlen-Datenreihen (Kennwerte, Klassen)

export interface NumCtx {
  key: string;
  /** „Körpergrößen in der 6b“ */
  title: (group: string) => string;
  /** Einheit hinter der Zahl ("" = keine) */
  unit: string;
  /** Wertebereich (ganzzahlig in der kleinsten Einheit) */
  lo: number;
  hi: number;
  /** Nachkommastellen der Anzeige */
  d: 0 | 1 | 2;
  /** größer = besser? (für Vergleiche) */
  better?: "high" | "low";
}

/** Zahl mit Einheit, z. B. „142 cm“ oder „8,4 s“ */
export function withUnit(v: number, unit: string, d = 0): string {
  const s = d ? fmt(clean(v)) : fmt(v);
  return unit ? `${s} ${unit}` : s;
}

export const listText = (values: number[], unit = "") => values.map((v) => fmt(clean(v))).join("; ") + (unit ? ` (in ${unit})` : "");

export function randomValues(rng: Rng, n: number, lo: number, hi: number): number[] {
  return Array.from({ length: n }, () => randInt(rng, lo, hi));
}

/** Einträge einer Liste als Tabelle ohne Kopf, perRow je Zeile */
export function valueTable(values: string[], perRow: number): Content {
  const rows: Inline[][][] = [];
  for (let i = 0; i < values.length; i += perRow) {
    const row: Inline[][] = values.slice(i, i + perRow).map((v) => [v]);
    while (row.length < perRow) row.push([""]);
    rows.push(row);
  }
  return { t: "table", rows };
}

export { pick, randInt, sample, shuffle };
