// Helfer für Klasse 10, Kapitel 3 (Exponentielles Wachstum, Zinseszins, exponentielle Abnahme).
// Nur k10-k3a-wachstum.ts ändert diese Datei; k10-k3b-expfkt.ts darf importieren.
// Zahlenfelder mit Rundungsvorgabe (eigener Taschenrechner), Geldbeträge, Kontexte für Wachstum und Abnahme,
// Formeln B(n) = B(0) · bⁿ als TeX, Tabellen.

import { formatNumber } from "../check";
import { roundName, roundTo } from "@schule/luecken/src/content/formats";
import { texNum } from "@schule/luecken/src/content/math";
import type { Content, Inline, Mistake, NumberGap, Rng } from "../types";
import { num, pick, randInt } from "./util-k8-k4";

export { roundName, roundTo } from "@schule/luecken/src/content/formats";
export { texNum } from "@schule/luecken/src/content/math";
export {
  card, choice, coin, coord, type Coord, type Draft, fmt, LETTERS, mk, NAMES, num, pick, r6, randInt, retry, sample, sel, shuffle, step, text, wl,
} from "./util-k8-k4";

// ---------------------------------------------------------------------------
// Zahlen

/** Zahl deutsch mit höchstens 6 Nachkommastellen (1,05; 12 500; −0,5) */
export const nf = (v: number) => formatNumber(Math.round(v * 1e6) / 1e6 + 0);
/** Geldbetrag „1 234,56 €“ */
export function eur(v: number): string {
  const [int, frac] = Math.abs(v).toFixed(2).split(".");
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : int;
  return (v < 0 ? "−" : "") + grouped + "," + frac + " €";
}
/** gerundet als Text: nfR(1.23456, 2) = „1,23“ */
export const nfR = (v: number, d: number) => nf(roundTo(v, d));
/** Prozent „2,5 %“ */
export const pct = (p: number) => nf(p) + " %";
/** Rundungsstelle in Worten mit Artikel: „auf Hundertstel“ */
export const aufR = (d: number) => "auf " + roundName(d);

/**
 * Zahlenfeld mit Rundungsvorgabe (answer ungerundet). Fehlerwerte werden auf dieselbe Stelle gerundet; Werte, die gerundet
 * der Lösung entsprechen oder doppelt sind, fallen weg. Einheitlich Komma- und Minus-Taste.
 */
export function rgap(raw: number, d: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  let answer = Number(raw.toPrecision(12));
  // Selbsttest-Regel gegen Gleitkomma-Reste: lange Null-/Neunerketten kürzen (Genauigkeit bleibt weit über der Rundungsstelle)
  if (/\.\d*0000000|\.\d*9999999/.test(String(answer))) answer = Number(raw.toPrecision(9));
  const want = roundTo(answer, d);
  const seen = new Set<number>();
  const ms = mistakes
    .map((m) => ({ ...m, value: roundTo(m.value, d) }))
    .filter((m) => {
      if (!Number.isFinite(m.value) || Math.abs(m.value - want) < 1e-9 || seen.has(m.value)) return false;
      seen.add(m.value);
      return true;
    });
  const width = Math.max(4, nfR(answer, d).length + 1);
  const gap: NumberGap = { gap: "number", answer, signed: true, decimal: true, round: d, width, ...extra };
  if (ms.length) gap.mistakes = ms;
  return gap;
}
/** Geldfeld (auf Cent gerundet) */
export const moneyGap = (answer: number, mistakes: Mistake[] = []) => rgap(answer, 2, mistakes, { unit: "€", roundLabel: "auf Cent" });
/** exaktes Zahlenfeld (kein Runden nötig) */
export const xgap = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}) => num(answer, { mistakes, width: Math.max(4, nf(answer).length + 1), ...extra });

// ---------------------------------------------------------------------------
// TeX

/** b^e als TeX, Basis mit Komma: 1{,}5^{n} */
export const powT = (b: number | string, e: number | string) => `${typeof b === "number" ? texNum(b) : b}^{${typeof e === "number" ? texNum(e) : e}}`;
/** explizite Formel „B(n) = 40 \cdot 1{,}5^{n}“ */
export const explT = (b0: number, b: number, lhs = "B(n)", v = "n") => `${lhs} = ${texNum(b0)} \\cdot ${powT(b, v)}`;
export const $ = (tex: string) => `$${tex}$`;

// ---------------------------------------------------------------------------
// Tabellen

export const tbl = (head: Inline[][] | null, rows: Inline[][][], rowHeads = true): Content =>
  (head ? { t: "table", head, rows, ...(rowHeads ? { rowHeads } : {}) } : { t: "table", rows, ...(rowHeads ? { rowHeads } : {}) });

// ---------------------------------------------------------------------------
// Zeiteinheiten und Sachkontexte

export interface TimeUnit { sg: string; pl: string; /** Dativ Plural: „nach 3 Stunden“ */ dat: string; every: string; /** Kürzel für Tabellenköpfe */ short: string }
export const TIME: Record<"min" | "h" | "d" | "w" | "mo" | "y", TimeUnit> = {
  min: { sg: "Minute", pl: "Minuten", dat: "Minuten", every: "jede Minute", short: "min" },
  h: { sg: "Stunde", pl: "Stunden", dat: "Stunden", every: "jede Stunde", short: "h" },
  d: { sg: "Tag", pl: "Tage", dat: "Tagen", every: "jeden Tag", short: "Tagen" },
  w: { sg: "Woche", pl: "Wochen", dat: "Wochen", every: "jede Woche", short: "Wochen" },
  mo: { sg: "Monat", pl: "Monate", dat: "Monaten", every: "jeden Monat", short: "Monaten" },
  y: { sg: "Jahr", pl: "Jahre", dat: "Jahren", every: "jedes Jahr", short: "Jahren" },
};
/** „nach 1 Stunde“ / „nach 3 Stunden“ */
export const after = (n: number, t: TimeUnit) => `nach ${nf(n)} ${n === 1 ? t.sg : t.dat}`;
/** „3 Stunden“ / „1 Stunde“ */
export const dur = (n: number, t: TimeUnit) => `${nf(n)} ${n === 1 ? t.sg : t.pl}`;

export interface Ctx {
  key: string;
  /** Subjekt im Satz: „Die Zahl der Bakterien in einer Probe“ */
  thing: string;
  /** kurzer Name für Tabellen/Achsen: „Anzahl“, „Fläche in m²“ */
  label: string;
  /** Einheit hinter Werten ("" = Anzahl) */
  unit: string;
  time: TimeUnit;
  /** ganze Anzahl (Bakterien, Kaninchen) → auf Einer runden */
  count: boolean;
  /** Anfangsbestand: kleinster/größter Wert und Raster */
  min: number;
  max: number;
  grid: number;
  /** „Zu Beginn sind es 400 Bakterien.“ */
  start: (v: string) => string;
  /** Wert mit Einheit bzw. Nomen: „400 Bakterien“, „12 m²“ */
  show: (v: string) => string;
  /** Größe als Feldbeschriftung: „Anzahl“, „Fläche“, „Wert“ */
  name: string;
  /** Größe im Akkusativ mit Artikel: „die Anzahl“, „den Wert“ */
  acc: string;
}

const c = (key: string, thing: string, label: string, unit: string, time: TimeUnit, count: boolean, min: number, max: number, grid: number, noun: string, name: string, acc: string): Ctx => ({
  key, thing, label, unit, time, count, min, max, grid, name, acc,
  show: (v) => (unit ? `${v} ${unit}` : `${v} ${noun}`),
  start: (v) => (unit === "€" ? `Der Anfangswert beträgt ${v} €.` : unit ? `Zu Beginn sind es ${v} ${unit}.` : `Zu Beginn sind es ${v} ${noun}.`),
});

/** Kontexte für exponentielles Wachstum */
export const GROW: Ctx[] = [
  c("bakterien", "Die Zahl der Bakterien in einer Probe", "Anzahl Bakterien", "", TIME.h, true, 200, 2000, 50, "Bakterien", "Anzahl", "die Anzahl"),
  c("algen", "Die Algenfläche auf einem Teich", "Fläche in m²", "m²", TIME.w, false, 2, 12, 1, "", "Fläche", "die Fläche"),
  c("video", "Die Zahl der Aufrufe eines Erklärvideos", "Aufrufe", "", TIME.d, true, 100, 600, 20, "Aufrufe", "Aufrufe", "die Zahl der Aufrufe"),
  c("schimmel", "Die Schimmelfläche auf einer Scheibe Brot", "Fläche in cm²", "cm²", TIME.d, false, 2, 4, 0.5, "", "Fläche", "die Fläche"),
  c("kaninchen", "Die Zahl der Wildkaninchen auf einer Nordseeinsel", "Anzahl Kaninchen", "", TIME.y, true, 20, 80, 2, "Kaninchen", "Anzahl", "die Anzahl"),
  c("wasserlinsen", "Die Fläche der Wasserlinsen in einem Gartenteich", "Fläche in dm²", "dm²", TIME.d, false, 4, 30, 2, "", "Fläche", "die Fläche"),
  c("kaefer", "Die Zahl der Borkenkäfer in einem Waldstück im Harz", "Anzahl Käfer", "", TIME.w, true, 400, 3000, 100, "Käfer", "Anzahl", "die Anzahl"),
  c("hefe", "Die Zahl der Hefezellen in einer Nährlösung", "Anzahl Zellen", "", TIME.h, true, 1000, 5000, 100, "Zellen", "Anzahl", "die Anzahl"),
  c("joghurt", "Die Zahl der Milchsäurebakterien in einem Joghurtansatz", "Anzahl Bakterien", "", TIME.h, true, 1000, 6000, 100, "Bakterien", "Anzahl", "die Anzahl"),
  c("neuvideo", "Die Zahl der Aufrufe eines neuen Videos am ersten Tag", "Aufrufe", "", TIME.h, true, 40, 300, 10, "Aufrufe", "Aufrufe", "die Zahl der Aufrufe"),
  c("moos", "Die Fläche eines Moosteppichs auf einem Stein", "Fläche in cm²", "cm²", TIME.w, false, 2, 20, 1, "", "Fläche", "die Fläche"),
  c("seerosen", "Die Fläche der Seerosenblätter auf einem Weiher", "Fläche in m²", "m²", TIME.w, false, 1, 10, 0.5, "", "Fläche", "die Fläche"),
  c("follower", "Die Zahl der Follower eines Schulkanals", "Follower", "", TIME.mo, true, 100, 500, 10, "Follower", "Follower", "die Zahl der Follower"),
];

/** Kontexte für exponentielle Abnahme */
export const DECAY: Ctx[] = [
  c("medikament", "Die Wirkstoffmenge eines Medikaments im Blut", "Menge in mg", "mg", TIME.h, false, 200, 800, 50, "", "Menge", "die Menge"),
  c("koffein", "Die Koffeinmenge im Körper", "Menge in mg", "mg", TIME.h, false, 60, 200, 10, "", "Menge", "die Menge"),
  c("auto", "Der Wert eines Gebrauchtwagens", "Wert in €", "€", TIME.y, false, 8000, 24000, 500, "", "Wert", "den Wert"),
  c("handy", "Der Wert eines Smartphones", "Wert in €", "€", TIME.y, false, 400, 1000, 50, "", "Wert", "den Wert"),
  c("jod", "Die Masse an radioaktivem Jod in einer Probe", "Masse in mg", "mg", TIME.d, false, 20, 100, 5, "", "Masse", "die Masse"),
  c("schaum", "Die Höhe des Milchschaums in einer Tasse", "Höhe in mm", "mm", TIME.min, false, 20, 40, 2, "", "Höhe", "die Höhe"),
  c("chlor", "Die Chlormenge in einem Schwimmbecken", "Menge in g", "g", TIME.d, false, 300, 900, 50, "", "Menge", "die Menge"),
  c("tee", "Der Temperaturunterschied zwischen Tee und Zimmerluft", "Unterschied in °C", "°C", TIME.min, false, 60, 80, 2, "", "Unterschied", "den Unterschied"),
  c("hamster", "Die Zahl der Feldhamster in einem Schutzgebiet", "Anzahl Hamster", "", TIME.y, true, 200, 800, 20, "Feldhamster", "Anzahl", "die Anzahl"),
];

/** Anfangsbestand im Raster des Kontexts */
export const startOf = (rng: Rng, ctx: Ctx) => {
  const k0 = Math.ceil(ctx.min / ctx.grid), k1 = Math.floor(ctx.max / ctx.grid);
  return Math.round(randInt(rng, k0, k1) * ctx.grid * 1e6) / 1e6;
};
/** passende Rundungsstelle für Bestände des Kontexts */
export const digitsOf = (ctx: Ctx) => (ctx.count ? 0 : ctx.unit === "€" ? 2 : 1);
export const pickCtx = (rng: Rng, list: Ctx[]) => pick(rng, list);

// ---------------------------------------------------------------------------
// Geld

export const SAVERS = ["Lea", "Mia", "Emma", "Hanna", "Ida", "Lina", "Aylin", "Nele", "Greta", "Paula", "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Luca", "Mats", "Emil", "Theo", "Yusuf", "Felix"];
/** Anlass für Geld: „Zur Konfirmation bekommt …“ */
export const MONEY_OCCASIONS = [
  "hat Geld von der Konfirmation gespart",
  "hat Geld aus dem Ferienjob gespart",
  "hat Geld zum Geburtstag bekommen",
  "hat Geld von der Jugendweihe gespart",
  "hat Geld vom Zeitungsaustragen gespart",
  "hat ein Preisgeld bei einem Wettbewerb gewonnen",
  "hat Geld von den Großeltern geschenkt bekommen",
  "hat Geld vom Babysitten gespart",
];
/** Anlass passend zum Betrag: kleine Beträge aus Jobs/Geschenken, große aus Erbe oder langem Sparen */
export function occasionFor(rng: Rng, amount: number): string {
  return amount <= 2000 ? pick(rng, MONEY_OCCASIONS.filter((o) => amount <= 500 || !o.includes("Geburtstag"))) : pick(rng, [
    "hat ein kleines Erbe bekommen",
    "hat ein Sparbuch aus Kindertagen aufgelöst",
    "hat von den Großeltern Geld für die Ausbildung bekommen",
    "hat Geld aus einem Bausparvertrag der Eltern bekommen",
  ]);
}
export const ACCOUNTS = ["ein Sparkonto", "ein Festgeldkonto", "einen Sparbrief", "ein Tagesgeldkonto"];
/** dieselben Anlagen im Nominativ (als Subjekt) */
export const ACCOUNTS_NOM = ["Ein Sparkonto", "Ein Festgeldkonto", "Ein Sparbrief", "Ein Tagesgeldkonto"];
