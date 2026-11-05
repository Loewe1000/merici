// Klasse 11 · Kapitel 1 (1.1–1.3): gemeinsame Helfer für die Statistik-Blöcke.
// Rechnen exakt: Zahlen sind ganze Zahlen oder Dezimalzahlen mit wenigen Stellen, nach jeder Rechnung clean().
// Regeln des Kapitels: Mittel, Varianz und Standardabweichung (empirisch) immer mit n; Quartile wie im Streifzug.

import { formatNumber } from "../check";
import { evaluateCondition } from "@schule/luecken/src/content/term";
import type { Content, Inline, MistakeDetail, NumberGap, Rng, SelectGap, Step, WorkedLine } from "../types";
import { pick, randInt, sample, shuffle, sum } from "./util-k1a";

export { pick, randInt, sample, shuffle, sum };
export const fmt = formatNumber;

/** Gleitkomma-Reste entfernen (0.1 + 0.2 → 0.3) */
export const clean = (x: number) => Math.round(x * 1e9) / 1e9;

// ---------------------------------------------------------------------------
// Bausteine: Zahlenlücke mit Fehlerhinweisen, Lösungsweg, Schritt, Auswahl

/** typischer falscher Wert mit Rückmeldung (message = ein Satz am Feld; why = was ist passiert, ohne Lösung) */
export interface Wr extends MistakeDetail {
  v: number;
  msg: string;
  /** greift auch in der Nähe des Werts */
  near?: number;
  remark?: boolean;
}

export interface GapOpts {
  unit?: string;
  decimal?: boolean;
  signed?: boolean;
  round?: number;
  tolerance?: number;
  accept?: string;
  width?: number;
  wrong?: Wr[];
}

/** Zahlenlücke: Kommataste bei Dezimalzahlen, Minustaste bei negativen Antworten; Fehlerwerte gleich der Lösung entfallen */
export function G(answer: number, o: GapOpts = {}): NumberGap {
  const a = clean(answer);
  const gap: NumberGap = { gap: "number", answer: a };
  if (o.unit) gap.unit = o.unit;
  if (o.decimal || !Number.isInteger(a)) gap.decimal = true;
  if (o.signed || a < 0) gap.signed = true;
  if (o.round !== undefined) gap.round = o.round;
  if (o.tolerance !== undefined) gap.tolerance = o.tolerance;
  if (o.accept) gap.accept = o.accept;
  if (o.width) gap.width = o.width;
  const seen = new Set<number>();
  const list = (o.wrong ?? []).flatMap((w) => {
    const v = clean(w.v);
    if (!Number.isFinite(v) || seen.has(v)) return [];
    if (o.accept ? evaluateCondition(o.accept, v) : Math.abs(v - a) < 1e-9) return [];
    if (o.round !== undefined && Math.abs(v - Math.round(a * 10 ** o.round) / 10 ** o.round) < 1e-9) return [];
    if (v < 0 && !gap.signed) return []; // ohne Minustaste nicht eingebbar
    if (!Number.isInteger(v) && !gap.decimal) return []; // ohne Kommataste nicht eingebbar
    if (!decimalsAtMost(v, 3)) return []; // krumme Fehlerwerte tippt niemand
    seen.add(v);
    const { v: _v, msg, ...rest } = w;
    return [{ ...rest, value: v, message: msg }];
  });
  if (list.length) gap.mistakes = list;
  return gap;
}

/** Auswahl-Lücke in Sätzen (Dropdown) */
export const SEL = (options: string[], answer: number, mistakes?: SelectGap["mistakes"]): SelectGap => ({ gap: "select", options, answer, ...(mistakes?.length ? { mistakes } : {}) });

export const P = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Zeile des ausführlichen Lösungswegs: Titel, Erklärsatz, Rechnung(en) */
export const W = (title: string, text: string, ...calc: string[]): WorkedLine => ({ title, text, ...(calc.length ? { calc } : {}) });

/** Schritt mit Lösungsweg (worked) */
export function S(instruction: string, content: Content[], hint: string, explanation: string, worked: WorkedLine[]): Step {
  return { instruction, content, hint, explanation, worked };
}

/** gezielte Rückmeldung zu einer falschen Option: Text + MistakeDetail */
export interface Opt extends MistakeDetail {
  text: string;
  msg: string;
}

/**
 * Einfachauswahl: richtige Option plus Ablenker mit Rückmeldung; gemischt, Duplikate entfallen.
 * Die Option mit dem Text `correct` ist richtig; jede falsche trägt msg/why als gezielte Rückmeldung.
 */
export function pickOne(rng: Rng, correct: string, wrong: Opt[], count = 4): Content {
  const uniq: Opt[] = [];
  for (const w of wrong) if (w.text !== correct && !uniq.some((u) => u.text === w.text)) uniq.push(w);
  // Länge darf nichts verraten: Die Zahl der längeren Ablenker wird gleichverteilt gewählt, die richtige Option ist also
  // im Mittel weder die längste noch die kürzeste
  const longer = shuffle(rng, uniq.filter((w) => w.text.length > correct.length)), shorter = shuffle(rng, uniq.filter((w) => w.text.length <= correct.length));
  const need = Math.max(1, count - 1);
  const lo = Math.max(0, need - shorter.length), hi = Math.min(need, longer.length);
  const k = hi >= lo ? randInt(rng, lo, hi) : Math.min(need, longer.length);
  const chosen = [...longer.slice(0, k), ...shorter.slice(0, need - k)];
  if (chosen.length < need) for (const w of [...longer.slice(k), ...shorter.slice(need - k)]) if (chosen.length < need && !chosen.includes(w)) chosen.push(w);
  const options = shuffle(rng, [correct, ...chosen.map((w) => w.text)]);
  const mistakes = chosen.map((w) => {
    const { text, msg, ...rest } = w;
    return { ...rest, option: options.indexOf(text), message: msg };
  });
  return { t: "choice", options, answer: [options.indexOf(correct)], ...(mistakes.length ? { mistakes } : {}) };
}

/** Einfachauswahl mit fester Reihenfolge der Optionen (z. B. ja/nein, steigt/fällt/gleich) */
export function fixedOne(options: string[], answerIndex: number, notes: Record<string, string | (MistakeDetail & { msg: string })> = {}): Content {
  const mistakes = options.flatMap((text, option) => {
    const note = notes[text];
    if (option === answerIndex || note === undefined) return [];
    return [typeof note === "string" ? { option, message: note } : (() => { const { msg, ...rest } = note; return { ...rest, option, message: msg }; })()];
  });
  return { t: "choice", options, answer: [answerIndex], ...(mistakes.length ? { mistakes } : {}) };
}

/** Mehrfachauswahl: Aussagen mit Wahrheitswert; mistakes je falsch gewählter bzw. vergessener Aussage */
export function pickMany(rng: Rng, items: { text: string; ok: boolean; msg?: string; why?: string }[]): Content {
  const options = shuffle(rng, items);
  return {
    t: "choice",
    options: options.map((o) => o.text),
    answer: options.flatMap((o, i) => (o.ok ? [i] : [])),
    multiple: true,
    mistakes: options.map((o, i) => ({ option: i, message: o.msg ?? "Prüfe diese Aussage noch einmal.", ...(o.why ? { why: o.why } : {}) })),
  };
}

/** Tabelle mit Kopfzeile und Zeilen (Zellen als Inline-Listen) */
export function tbl(head: Inline[][], rows: Inline[][][], rowHeads = false): Content {
  return { t: "table", head, rows, ...(rowHeads ? { rowHeads: true } : {}) };
}

/**
 * Alle Zahlenfelder einer Aufgabe bekommen dieselben Tasten (Komma/Minus): das Tastenfeld verrät weder Vorzeichen noch
 * Dezimalzahl. Gilt für die ganze Aufgabe, damit sich die Tasten zwischen den Schritten nicht unterscheiden.
 */
export function uniform<T extends { steps: Step[] }>(draft: T): T {
  const gaps: NumberGap[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (o.gap === "number") gaps.push(o as unknown as NumberGap);
    for (const [key, v] of Object.entries(o)) if (key !== "mistakes" && key !== "worked" && key !== "hintShow") walk(v);
  };
  for (const s of draft.steps) walk(s.content);
  const signed = gaps.some((g) => g.signed), decimal = gaps.some((g) => g.decimal);
  for (const g of gaps) { if (g.round !== undefined || g.accept) continue; if (signed) g.signed = true; if (decimal) g.decimal = true; }
  return draft;
}

/**
 * Zeilenanker der Fehlerhinweise an vorhandene Lösungsweg-Zeilen binden: zu große row-Werte werden geklemmt,
 * Zahlenlücken ohne row zeigen nach dem 2. Fehlversuch auf die Ergebniszeile ihres Schritts.
 */
export function clampRows<T extends { steps: Step[] }>(draft: T): T {
  const fix = (list: unknown, max: number, fill: boolean) => {
    if (!Array.isArray(list) || max <= 0) return;
    for (const m of list) {
      if (!m || typeof m !== "object") continue;
      const o = m as Record<string, unknown>;
      if (typeof o.row === "number") { if (o.row >= max) o.row = max - 1; }
      else if (fill) o.row = max - 1;
    }
  };
  const walk = (x: unknown, max: number) => {
    if (Array.isArray(x)) { x.forEach((v) => walk(v, max)); return; }
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (o.gap === "number") fix(o.mistakes, max, true);
    else if (Array.isArray(o.mistakes)) fix(o.mistakes, max, false);
    for (const [key, v] of Object.entries(o)) if (key !== "mistakes") walk(v, max);
  };
  draft.steps.forEach((s) => walk(s.content, s.worked?.length ?? 0));
  return draft;
}

// ---------------------------------------------------------------------------
// Kennwerte (Zahlen exakt: mit clean)

export const sorted = (v: readonly number[]) => [...v].sort((a, b) => a - b);
export const mean = (v: readonly number[]) => clean(sum(v) / v.length);
export function median(v: readonly number[]): number {
  const s = sorted(v), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : clean((s[n / 2 - 1] + s[n / 2]) / 2);
}
export const spanOf = (v: readonly number[]) => clean(Math.max(...v) - Math.min(...v));
export const sqSum = (v: readonly number[], m = mean(v)) => clean(sum(v.map((x) => (x - m) ** 2)));
export const variance = (v: readonly number[]) => clean(sqSum(v) / v.length);
export const isSquare = (x: number) => Number.isInteger(x) && Number.isInteger(Math.sqrt(x));
/** höchstens k Nachkommastellen */
export const decimalsAtMost = (x: number, k: number) => Math.abs(x * 10 ** k - Math.round(x * 10 ** k)) < 1e-9;

/** Zahl mit genau einer Nachkommastelle („4,0“, „−1,5“) */
export const f1 = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".", ",");

/** Liste für Texte: ganze Zahlen mit Komma, Dezimalzahlen mit Semikolon getrennt; one = immer eine Nachkommastelle */
export function lst(values: readonly number[], one = false): string {
  const dec = one || values.some((v) => !Number.isInteger(v));
  return values.map((v) => (one ? f1(v) : fmt(v))).join(dec ? "; " : ", ");
}

/** Zufallsliste aus Abweichungen: ganze Zahlen, Summe 0, |d| ≤ maxDev, nicht alle 0; ok = Zusatzbedingung */
export function devs(rng: Rng, n: number, maxDev: number, ok: (d: number[]) => boolean = () => true): number[] {
  for (let t = 0; t < 4000; t++) {
    const d = Array.from({ length: n - 1 }, () => randInt(rng, -maxDev, maxDev));
    const last = -sum(d);
    if (Math.abs(last) > maxDev) continue;
    d.push(last);
    if (d.every((x) => x === 0) || !ok(d)) continue;
    return shuffle(rng, d);
  }
  throw new Error("devs: keine passende Abweichungsliste");
}

const devCache = new Map<string, number[][]>();
/** alle nach Größe geordneten Abweichungslisten (ganze Zahlen, Summe 0, |d| ≤ maxDev, nicht alle 0) – für strenge Bedingungen */
export function allDevs(n: number, maxDev: number): number[][] {
  const key = `${n}|${maxDev}`;
  const hit = devCache.get(key);
  if (hit) return hit;
  const out: number[][] = [];
  const rec = (prefix: number[], lo: number, left: number) => {
    if (left === 0) { if (sum(prefix) === 0 && prefix.some((x) => x !== 0)) out.push([...prefix]); return; }
    for (let v = lo; v <= maxDev; v++) {
      // Restsumme muss noch erreichbar sein (alle weiteren ≥ v)
      const rest = -sum(prefix) - v;
      if (rest < (left - 1) * v || rest > (left - 1) * maxDev) continue;
      prefix.push(v); rec(prefix, v, left - 1); prefix.pop();
    }
  };
  rec([], -maxDev, n);
  devCache.set(key, out);
  return out;
}

/** zufällige Abweichungsliste (gemischt) unter strenger Bedingung, durch Aufzählen aller Möglichkeiten */
export function devsPick(rng: Rng, n: number, maxDev: number, ok: (d: number[]) => boolean): number[] {
  const all = allDevs(n, maxDev).filter(ok);
  if (!all.length) throw new Error("devsPick: keine passende Abweichungsliste");
  return shuffle(rng, pick(rng, all));
}

/** Wiederholen, bis ok (Notbremse) */
export function retry<T>(make: () => T | null, tries = 20000): T {
  for (let i = 0; i < tries; i++) { const x = make(); if (x !== null) return x; }
  throw new Error("retry: keine passende Zufallsauswahl");
}

// ---------------------------------------------------------------------------
// Kontexte für Datenlisten

export interface DataCtx {
  key: string;
  /** Satz vor der Liste ohne Anzahl (damit die Anzahl nicht schon im Text steht) */
  lead?: string;
  /** Satz vor der Liste */
  intros: ((n: number) => string)[];
  unit: string;
  lo: number;
  hi: number;
  /** nicht für Rechnungen mit Mittelwert (zu große Zahlen) */
  big?: boolean;
  /** Dezimalwerte (Zehntel) erlaubt, Einheit der Zehntel-Werte */
  dec?: boolean;
  /** negative Werte vorgesehen (Temperaturen) */
  neg?: boolean;
}

export const DATA: DataCtx[] = [
  { key: "punkte", lead: "Punktzahlen in einer Mathearbeit:", unit: "Punkte", lo: 6, hi: 30, intros: [(n) => `In einer Mathearbeit erreichen ${n} Kinder diese Punktzahlen:`, (n) => `Ergebnisse eines Tests (Punkte) von ${n} Jugendlichen:`] },
  { key: "groesse", lead: "Körpergrößen einer Sportgruppe (in cm):", unit: "cm", lo: 150, hi: 190, intros: [(n) => `Die Körpergrößen von ${n} Jugendlichen einer Sportgruppe (in cm):`, (n) => `Gemessene Körpergrößen von ${n} Kindern (in cm):`] },
  { key: "schulweg", lead: "Schulwege von Jugendlichen in Minuten:", unit: "min", lo: 4, hi: 40, intros: [(n) => `Die Schulwege von ${n} Jugendlichen in Minuten:`, (n) => `So lange brauchen ${n} Kinder morgens zur Schule (in Minuten):`] },
  { key: "handy", lead: "Tägliche Handyzeit von Jugendlichen (in Minuten):", unit: "min", lo: 30, hi: 240, intros: [(n) => `Die tägliche Handyzeit von ${n} Jugendlichen (in Minuten):`, (n) => `Gemessene Bildschirmzeit am Handy bei ${n} Jugendlichen (Minuten pro Tag):`] },
  { key: "sprung", lead: "Weitsprung, gemessene Weiten (in cm):", unit: "cm", lo: 300, hi: 480, intros: [(n) => `Weitsprung: die Weiten von ${n} Sprüngen (in cm):`, (n) => `Beim Sportfest springen ${n} Kinder so weit (in cm):`] },
  { key: "warte", lead: "Wartezeiten an der Haltestelle (in Minuten):", unit: "min", lo: 1, hi: 24, intros: [(n) => `Wartezeiten von ${n} Fahrgästen an der Haltestelle (in Minuten):`, (n) => `So lange warten ${n} Kunden an der Kasse (in Minuten):`] },
  { key: "puls", lead: "Ruhepuls von Sportlern (Schläge pro Minute):", unit: "Schläge/min", lo: 52, hi: 98, intros: [(n) => `Der Ruhepuls von ${n} Sportlern (Schläge pro Minute):`, (n) => `Bei einer Untersuchung wird der Puls von ${n} Kindern gemessen (Schläge pro Minute):`] },
  { key: "schraube", lead: "Länge gefertigter Schrauben (in mm):", unit: "mm", lo: 40, hi: 62, intros: [(n) => `Die Länge von ${n} gefertigten Schrauben (in mm):`, (n) => `Bei einer Qualitätskontrolle werden ${n} Bauteile gemessen (Länge in mm):`] },
  { key: "temp", lead: "Tageshöchsttemperaturen im Winter (in °C):", unit: "°C", lo: -8, hi: 12, neg: true, intros: [(n) => `Die Tageshöchsttemperaturen an ${n} Wintertagen (in °C):`, (n) => `Gemessene Mittagstemperaturen an ${n} Tagen im Januar (in °C):`] },
  { key: "miete", lead: "Monatliche Mieten in einem Stadtteil (in €):", unit: "€", lo: 380, hi: 780, big: true, intros: [(n) => `Die monatlichen Mieten von ${n} Wohnungen in einem Stadtteil (in €):`, (n) => `Kaltmieten von ${n} Wohnungen (in € pro Monat):`] },
];

/** Datenkontext (nicht „big“, wenn verlangt) */
export function dataCtx(rng: Rng, opts: { big?: boolean; neg?: boolean; noNeg?: boolean } = {}): DataCtx {
  return pick(rng, DATA.filter((c) => (opts.big || !c.big) && (!opts.neg || c.neg) && (!opts.noNeg || !c.neg)));
}

/** Text „… diese Werte: …“ als Absatz */
export const dataLine = (rng: Rng, ctx: DataCtx, values: readonly number[]) => P(`${pick(rng, ctx.intros)(values.length)} `, { bold: lst(values) });

// ---------------------------------------------------------------------------
// Häufigkeitskontexte (Tabellen)

export interface FreqCtx {
  key: string;
  intro: string;
  /** Name der Spalte „Ausprägung“ */
  head: string;
  /** Ausprägungen wie angezeigt */
  labels: string[];
  /** numerische Ausprägungen xᵢ (für Mittelwert/Median) – leer bei nicht-numerisch */
  values?: number[];
  /** relative Gewichte für die Verteilung */
  weights: number[];
  /** wer/was wurde gezählt, z. B. „Kinder“ */
  unit: string;
}

export const FREQ: FreqCtx[] = [
  { key: "geschwister", intro: "Anzahl der Geschwister", head: "Geschwister", labels: ["0", "1", "2", "3", "4"], values: [0, 1, 2, 3, 4], weights: [3, 6, 4, 2, 1], unit: "Kinder" },
  { key: "note", intro: "Noten einer Klassenarbeit", head: "Note", labels: ["1", "2", "3", "4", "5"], values: [1, 2, 3, 4, 5], weights: [2, 5, 6, 4, 2], unit: "Kinder" },
  { key: "haustiere", intro: "Anzahl der Haustiere im Haushalt", head: "Haustiere", labels: ["0", "1", "2", "3"], values: [0, 1, 2, 3], weights: [5, 6, 3, 1], unit: "Haushalte" },
  { key: "training", intro: "Trainingseinheiten pro Woche im Sportverein", head: "Einheiten", labels: ["0", "1", "2", "3", "4"], values: [0, 1, 2, 3, 4], weights: [2, 4, 6, 4, 2], unit: "Jugendliche" },
  { key: "buecher", intro: "Gelesene Bücher in den Sommerferien", head: "Bücher", labels: ["0", "1", "2", "3", "4"], values: [0, 1, 2, 3, 4], weights: [5, 6, 4, 2, 1], unit: "Kinder" },
  { key: "ziel", intro: "Trefferringe beim Dartwurf", head: "Ringe", labels: ["0", "1", "2", "3", "4", "5"], values: [0, 1, 2, 3, 4, 5], weights: [2, 3, 4, 4, 3, 2], unit: "Würfe" },
  { key: "tore", intro: "Tore pro Spiel einer Mannschaft", head: "Tore", labels: ["0", "1", "2", "3", "4", "5"], values: [0, 1, 2, 3, 4, 5], weights: [3, 5, 4, 2, 1, 1], unit: "Spiele" },
  { key: "buecher6", intro: "Gelesene Bücher pro Monat", head: "Bücher", labels: ["0", "1", "2", "3", "4", "5"], values: [0, 1, 2, 3, 4, 5], weights: [4, 5, 3, 1.5, 1, 0.5], unit: "Jugendliche" },
  { key: "sporttage", intro: "Sporttage pro Woche", head: "Tage", labels: ["0", "1", "2", "3", "4", "5"], values: [0, 1, 2, 3, 4, 5], weights: [1, 3, 5, 4, 1, 0.5], unit: "Jugendliche" },
  { key: "verkehr", intro: "Verkehrsmittel auf dem Schulweg", head: "Verkehrsmittel", labels: ["Bus", "Fahrrad", "zu Fuß", "Auto"], weights: [5, 6, 4, 2], unit: "Kinder" },
  { key: "sport", intro: "Lieblingssportart", head: "Sportart", labels: ["Fußball", "Schwimmen", "Tennis", "Handball", "Turnen"], weights: [6, 4, 2, 3, 2], unit: "Kinder" },
  { key: "eis", intro: "Lieblingseissorte", head: "Sorte", labels: ["Schoko", "Vanille", "Erdbeere", "Zitrone"], weights: [6, 4, 4, 2], unit: "Kinder" },
  { key: "fruehstueck", intro: "Frühstück vor der Schule", head: "Frühstück", labels: ["Müsli", "Brot", "Obst", "nichts"], weights: [4, 6, 2, 3], unit: "Kinder" },
];

/** Häufigkeiten mit Summe n, jede mindestens 1, grob nach den Gewichten verteilt */
export function counts(rng: Rng, n: number, weights: readonly number[], ok: (c: number[]) => boolean = () => true): number[] {
  const w = sum(weights);
  return retry(() => {
    const c = weights.map((x) => Math.max(1, Math.round(((n * x) / w) * (0.55 + 0.9 * rng()))));
    let diff = n - sum(c);
    let guard = 0;
    while (diff !== 0 && guard++ < 500) {
      const i = randInt(rng, 0, c.length - 1);
      if (diff > 0) { c[i]++; diff--; } else if (c[i] > 1) { c[i]--; diff++; }
    }
    return diff === 0 && ok(c) ? c : null;
  });
}

/** Urliste aus Häufigkeiten (gemischt) */
export function urliste(rng: Rng, labels: readonly string[], c: readonly number[]): string[] {
  return shuffle(rng, c.flatMap((k, i) => Array.from({ length: k }, () => labels[i])));
}

/** „a · b“ */
export const times = (a: number | string, b: number | string) => `${typeof a === "number" ? fmt(a) : a} · ${typeof b === "number" ? fmt(b) : b}`;
export const tx = (x: number) => fmt(x);

/** Symbol x̄ für Texte */
export const XB = "x̄";

// ---------------------------------------------------------------------------
// Block-Hülle und Zufallslisten

import type { BlockDef, Level } from "../types";

export type Draft = { context?: string; intro?: Content[]; steps: Step[] };

/** Block mit drei Stufen; alle Zahlenfelder einer Aufgabe bekommen dieselben Tasten; retry zieht neu */
export const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id, levels: [1, 2, 3],
  generate: (level, rng) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return clampRows(uniform(generate(level, rng)));
      } catch (error) {
        if (attempt >= 40 || !/retry|keine passende/.test((error as Error).message)) throw error;
      }
    }
  },
});

/** n verschiedene Werte aus [lo, hi] innerhalb einer Spanne span (Zehntel bei dec: lo/hi dann in Zehnteln), zufällige Reihenfolge */
export function distinctVals(rng: Rng, n: number, lo: number, hi: number, span: number, dec = false): number[] {
  const width = Math.max(n - 1, Math.min(span, hi - lo));
  const a = randInt(rng, lo, Math.max(lo, hi - width));
  const offs = sample(rng, Array.from({ length: width + 1 }, (_, i) => i), n);
  return shuffle(rng, offs.map((o) => clean((a + o) / (dec ? 10 : 1))));
}

/** Zehntel-Kontexte (Dezimalwerte) */
export const DEC: DataCtx[] = [
  { key: "weit", lead: "Weitsprung, gemessene Weiten (in m):", unit: "m", lo: 32, hi: 54, dec: true, intros: [(n) => `Weitsprung: die Weiten von ${n} Sprüngen (in m):`, (n) => `Beim Sportfest erreichen ${n} Kinder diese Weiten (in m):`] },
  { key: "lauf", lead: "Zeiten über 100 m (in s):", unit: "s", lo: 128, hi: 169, dec: true, intros: [(n) => `Die Zeiten von ${n} Läuferinnen und Läufern über 100 m (in s):`, (n) => `Beim Sportfest laufen ${n} Kinder diese Zeiten über 100 m (in s):`] },
  { key: "rucksack", lead: "Gewicht von Schulrucksäcken (in kg):", unit: "kg", lo: 41, hi: 98, dec: true, intros: [(n) => `Das Gewicht der Schulrucksäcke von ${n} Kindern (in kg):`, (n) => `Bei einer Aktion werden ${n} Rucksäcke gewogen (in kg):`] },
  { key: "regen", lead: "Niederschlag an einzelnen Tagen (in mm):", unit: "mm", lo: 2, hi: 98, dec: true, intros: [(n) => `Der Niederschlag an ${n} Tagen (in mm):`, (n) => `Eine Wetterstation misst an ${n} Tagen diese Niederschlagsmengen (in mm):`] },
];
