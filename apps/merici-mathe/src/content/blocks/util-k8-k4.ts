// Helfer für Klasse 8, Kapitel 4 (Lineare Funktionen): Geraden als exakte Brüche (Q aus util-f7-k3b), Anzeige als
// Formel (TeX), Koeffizientenfelder „f(x) = ☐x + ☐“ (Zahl oder Bruch-Gruppe), Graphen/Kärtchen im Koordinatensystem.

import { formatNumber } from "../check";
import { texNum } from "@schule/luecken/src/content/math";
import { roundTo } from "@schule/luecken/src/content/formats";
import type { Content, CurveGap, Inline, MathContent, MathGroup, MathSlot, Mistake, MistakeDetail, NumberGap, Pt, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { add, div, gcd, isInt, mul, neg, places, Q, sub, val } from "./util-f7-k3b";
import { pick, randInt, shuffle } from "./util-k1a";

export { add, div, gcd, isInt, mul, neg, places, Q, sub, val } from "./util-f7-k3b";
export { pick, randInt, sample, shuffle } from "./util-k1a";

export type Draft = Omit<Task, "blockId" | "level" | "key">;
export type Lin = { m: Q; b: Q };

// ---------------------------------------------------------------------------
// Zufall

export const coin = (rng: Rng, p = 0.5) => rng() < p;
export const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };
export function retry<T>(fn: () => T | null | undefined | false): T {
  for (let i = 0; i < 2000; i++) { const out = fn(); if (out !== null && out !== undefined && out !== false) return out; }
  throw new Error("kein passender Zufallswert gefunden");
}
/** gekürzter Bruch p/q mit q aus dens, kein Ganzes, |p/q| ≤ max */
export function rFracQ(rng: Rng, dens: readonly number[], max = 2): Q {
  return retry(() => {
    const d = pick(rng, dens);
    const n = nz(rng, -Math.floor(max * d), Math.floor(max * d));
    return gcd(n, d) === 1 && d > 1 ? Q(n, d) : null;
  });
}

// Namen aus src/content/names.ts (Gruppen f/m, „used“)
export const NAMES = ["Lea", "Mia", "Emma", "Hanna", "Ida", "Lina", "Aylin", "Nele", "Greta", "Karla", "Maja", "Paula", "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Luca", "Mats", "Emil", "Leon", "Theo", "Yusuf", "Felix", "Anton"];

// ---------------------------------------------------------------------------
// Zahlen anzeigen

export const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
/** Zahl deutsch: −2,5 */
export const fmt = (v: number) => formatNumber(r6(v));
/** negative Zahl in Klammern: (−2,5) */
export const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
/** abbrechender Dezimalbruch? */
export const isDec = (q: Q) => places(q) !== null;
/** Q als TeX: ganze bzw. Dezimalzahl, sonst \frac (sty "frac": Nicht-Ganze immer als Bruch) */
export function qTex(q: Q, sty: "dec" | "frac" = "dec"): string {
  if (isInt(q) || (sty === "dec" && isDec(q))) return texNum(val(q));
  return `${q.n < 0 ? "-" : ""}\\frac{${Math.abs(q.n)}}{${q.d}}`;
}
/** Q als TeX mit Klammer, wenn negativ */
export const qTexP = (q: Q, sty: "dec" | "frac" = "dec") => (q.n < 0 ? `\\left(${qTex(q, sty)}\\right)` : qTex(q, sty));
/** Q als Text: 2,5 bzw. 2/3 */
export const qText = (q: Q) => (isInt(q) || isDec(q) ? fmt(val(q)) : `${q.n < 0 ? "−" : ""}${Math.abs(q.n)}/${q.d}`);
/** Punkt als TeX „P(2 \mid -3)“ */
export const ptTex = (name: string, x: Q | number, y: Q | number, sty: "dec" | "frac" = "dec") =>
  `${name}\\left(${typeof x === "number" ? texNum(x) : qTex(x, sty)} \\mid ${typeof y === "number" ? texNum(y) : qTex(y, sty)}\\right)`;
/** Punkt als Text „P(2 | −3)“ */
export const ptText = (name: string, x: number, y: number) => `${name}(${fmt(x)} | ${fmt(y)})`;

// ---------------------------------------------------------------------------
// Geraden

export const lin = (m: Q | number, b: Q | number): Lin => ({ m: typeof m === "number" ? dq(m) : m, b: typeof b === "number" ? dq(b) : b });
export const dq = (x: number) => Q(Math.round(x * 10000), 10000);
export const at = (f: Lin, x: Q | number): Q => add(mul(f.m, typeof x === "number" ? dq(x) : x), f.b);
export const atN = (f: Lin, x: number) => val(at(f, x));
/** Nullstelle −b/m (m ≠ 0) */
export const zeroOf = (f: Lin): Q => neg(div(f.b, f.m));
export const slope = (x1: Q, y1: Q, x2: Q, y2: Q): Q => div(sub(y2, y1), sub(x2, x1));

/** rechte Seite m·x + b als TeX: „-\frac{2}{3}x + 1“, „x“, „4“, „-x - 2{,}5“ */
export function rhsTex(f: Lin, sty: "dec" | "frac" = "dec", v = "x", bFirst = false): string {
  const { m, b } = f;
  let mx = "";
  if (m.n !== 0) {
    const a = Q(Math.abs(m.n), m.d);
    const body = a.n === 1 && a.d === 1 ? v : `${qTex(a, sty)}${v}`;
    mx = (m.n < 0 ? "-" : "") + body;
  }
  if (!mx) return qTex(b, sty);
  if (b.n === 0) return mx;
  if (bFirst) return `${qTex(b, sty)} ${m.n < 0 ? "-" : "+"} ${mx.replace(/^-/, "")}`;
  return `${mx} ${b.n < 0 ? "-" : "+"} ${qTex(Q(Math.abs(b.n), b.d), sty)}`;
}
export const lineTex = (f: Lin, lhs = "f(x)", sty: "dec" | "frac" = "dec", v = "x") => `${lhs} = ${rhsTex(f, sty, v)}`;
/** als Formel-Baustein */
export const lineMath = (f: Lin, lhs = "f(x)", sty: "dec" | "frac" = "dec"): MathContent => ({ t: "math", tex: lineTex(f, lhs, sty) });
/** Vorschrift für coord.graphs */
export const fnOf = (f: Lin): string => `(${f.m.n}/${f.m.d})*x+(${f.b.n}/${f.b.d})`;

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke; Fehlerwerte = Lösung/doppelt werden entfernt. Standard: Minus- und Komma-Taste (verrät nichts). */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer: extra.round !== undefined ? roundTo(r6(answer), extra.round) : r6(answer), signed: true, decimal: true, width: 4, ...extra };
  if (extra.mistakes) {
    const seen = new Set<number>();
    const tol = extra.tolerance ?? 0;
    // Fehlerwerte mit mehr als 2 Nachkommastellen auf Hundertstel runden (so tippt ein Kind sie ein)
    const typed = (v: number) => (Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 ? roundTo(v, 2) : r6(v));
    const same = (v: number) => Math.abs(v - answer) <= tol + 1e-9 || (extra.round !== undefined && roundTo(v, extra.round) === roundTo(answer, extra.round));
    // genauer Wert UND auf Hundertstel gerundeter Wert – ein Fehlerwert gilt nur dann als gleich, wenn er wirklich gleich ist
    gap.mistakes = extra.mistakes.flatMap((item) => {
      if (!Number.isFinite(item.value)) return [item];
      const exact = r6(item.value), rounded = typed(item.value);
      return exact === rounded ? [{ ...item, value: exact }] : !same(exact) ? [{ ...item, value: exact }, { ...item, value: rounded }] : [{ ...item, value: rounded }];
    }).filter((item) => {
      if (!Number.isFinite(item.value) || same(item.value) || seen.has(item.value)) return false;
      seen.add(item.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

/** Fehlerhinweis (message kurz; why = was ist passiert, ohne Lösung) */
export const mk = (value: number, message: string, why?: string, code?: string, more: MistakeDetail & { remark?: boolean } = {}): Mistake =>
  ({ value, message, ...(why ? { why } : {}), ...(code ? { code } : {}), ...more });

/** Auswahl im Text */
export const sel = (options: string[], answer: number, mistakes?: SelectGap["mistakes"]): SelectGap =>
  (mistakes?.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer });

/** Zahl als Lücke für Q: abbrechend → Zahlfeld; sonst Fehler */
export function qGap(q: Q, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap {
  if (!isDec(q)) throw new Error("qGap: nicht abbrechend " + q.n + "/" + q.d);
  return num(val(q), { mistakes: mistakes.filter((x) => Number.isFinite(x.value)), ...extra });
}

/**
 * Formel mit Lücken aus Stücken: Text-TeX, NumberGap (Zahlfeld) oder { frac: Q } (Bruch-Gruppe mit Zähler/Nenner-Feld,
 * gemeinsam nach dem Wert geprüft, Kürzen = Anmerkung).
 */
export type Piece = string | NumberGap | { frac: Q };
export function mathOf(pieces: Piece[], align?: "left" | "center"): MathContent {
  const slots: MathSlot[] = [];
  const groups: MathGroup[] = [];
  let tex = "";
  for (const p of pieces) {
    if (typeof p === "string") tex += p;
    else if ("frac" in p) {
      const q = p.frac;
      const ni = slots.push({ gap: "number", answer: q.n, signed: true, width: 3 }) - 1;
      const di = slots.push({ gap: "number", answer: q.d, signed: true, width: 3 }) - 1;
      groups.push({ kind: "frac", num: ni, den: di, value: [q.n, q.d], reduce: "remark" });
      tex += `\\frac{\\slot{${ni}}}{\\slot{${di}}}`;
    } else tex += `\\slot{${slots.push(p) - 1}}`;
  }
  const out: MathContent = { t: "math", tex };
  if (slots.length) out.slots = slots;
  if (groups.length) out.groups = groups;
  if (align) out.align = align;
  return out;
}

export interface CoefOpts {
  lhs?: string;
  /** "frac" = m als Bruch-Gruppe (Zähler/Nenner) */
  mMode?: "num" | "frac";
  mMistakes?: Mistake[];
  bMistakes?: Mistake[];
  v?: string;
}
/** Koeffizientenfelder „f(x) = ☐x + ☐“ */
export function coefFields(f: Lin, opts: CoefOpts = {}): MathContent {
  const lhs = opts.lhs ?? "f(x)";
  const v = opts.v ?? "x";
  const mPiece: Piece = opts.mMode === "frac" ? { frac: f.m } : qGap(f.m, opts.mMistakes ?? []);
  return mathOf([`${lhs} = `, mPiece, `\\,${v} + `, qGap(f.b, opts.bMistakes ?? [])]);
}

/** zusätzliche Fehlerkarten und Wortwahl: "plain" = ohne Graph (nur Gleichung/Tabelle) */
export interface MistakeOpts { extra?: Mistake[]; context?: "graph" | "plain" }

/** typische Fehler bei m: Vorzeichen, Kehrwert, m und b vertauscht */
export function mMistakes(f: Lin, extraOrOpts: Mistake[] | MistakeOpts = []): Mistake[] {
  const o = Array.isArray(extraOrOpts) ? { extra: extraOrOpts } : extraOrOpts;
  const plain = o.context === "plain";
  const out: Mistake[] = [...(o.extra ?? [])];
  if (f.m.n !== 0) out.push(mk(val(neg(f.m)), plain ? "Das Vorzeichen von m passt nicht zur Gleichung." : "Steigt die Gerade oder fällt sie? Prüfe das Vorzeichen von m.", plain ? "In y = m · x + b steht m mit Vorzeichen vor dem x." : "Die Steigung hat das falsche Vorzeichen: Fällt die Gerade von links nach rechts, ist m negativ.", "steigung.vorzeichen"));
  if (f.m.n !== 0 && isDec(div(Q(1), f.m)) && !(Math.abs(f.m.n) === 1 && f.m.d === 1)) out.push(mk(val(div(Q(1), f.m)), plain ? "Das ist der Kehrwert – lies m direkt aus y = m · x + b ab." : "Umgekehrt: senkrechter Unterschied geteilt durch waagerechten.", plain ? "Du hast die Zahl vor dem x umgekehrt – m steht schon direkt in der Gleichung." : "Du hast waagerecht durch senkrecht geteilt – das ist der Kehrwert der Steigung.", "steigung.kehrwert"));
  if (isDec(f.b) && !(f.b.n === f.m.n && f.b.d === f.m.d)) out.push(mk(val(f.b), "Das ist der y-Achsenabschnitt b – gesucht ist hier die Steigung m.", "m und b sind vertauscht: m steht vor dem x, b ist die Zahl ohne x.", "mb.vertauscht"));
  return out;
}
export function bMistakes(f: Lin, extraOrOpts: Mistake[] | MistakeOpts = []): Mistake[] {
  const o = Array.isArray(extraOrOpts) ? { extra: extraOrOpts } : extraOrOpts;
  const plain = o.context === "plain";
  const out: Mistake[] = [...(o.extra ?? [])];
  if (f.b.n !== 0) out.push(mk(val(neg(f.b)), plain ? "Prüfe das Vorzeichen von b." : "Prüfe das Vorzeichen des y-Achsenabschnitts.", plain ? "b ist die Zahl ohne x mit ihrem Vorzeichen." : "Schneidet die Gerade die y-Achse unterhalb von 0, ist b negativ – sonst positiv.", "b.vorzeichen"));
  if (isDec(f.m) && !(f.b.n === f.m.n && f.b.d === f.m.d)) out.push(mk(val(f.m), "Das ist die Steigung m – gesucht ist hier der y-Achsenabschnitt b.", plain ? "m und b sind vertauscht: b ist die Zahl ohne x." : "m und b sind vertauscht: b ist der Wert, an dem die Gerade die y-Achse schneidet.", "mb.vertauscht"));
  return out;
}

// ---------------------------------------------------------------------------
// Koordinatensystem

export type Coord = Extract<Content, { t: "coord" }>;
export interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep?: number; yStep?: number }
export const WIN6: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
export const coord = (w: Win, extra: Partial<Coord> = {}): Coord => ({ t: "coord", ...w, ...extra });
/** kleines Kärtchen */
export const card = (graphs: Coord["graphs"], extra: Partial<Coord> = {}, w: Win = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 }): Coord => ({ t: "coord", ...w, graphs, ...extra });

/** Gerade zeichnen (Anfasser) */
export const drawLine = (f: Lin, label?: string, extra: Partial<Extract<CurveGap, { kind: "line" }>> = {}): CurveGap =>
  ({ gap: "curve", kind: "line", answer: { m: val(f.m), b: val(f.b) }, ...(label ? { label } : {}), ...extra });

/** ganzzahlige Gitterpunkte der Geraden im Fenster */
export function gridPoints(f: Lin, w: Win): Pt[] {
  const out: Pt[] = [];
  for (let x = Math.ceil(w.xMin); x <= w.xMax; x++) {
    const y = at(f, x);
    if (isInt(y) && val(y) >= w.yMin && val(y) <= w.yMax) out.push([x, val(y)]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Schritte und Lösungswege

export const wl = (title: string, text: string, math?: string, calc?: string[]): WorkedLine =>
  ({ title, text, ...(math ? { math } : {}), ...(calc?.length ? { calc } : {}) });

export function step(instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintShow?: Content[]): Step {
  const s: Step = { instruction, content, hint, explanation };
  if (worked?.length) s.worked = worked;
  if (hintShow?.length) s.hintShow = hintShow;
  return s;
}
export const text = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Einfachauswahl, Optionen gemischt */
export function choice(rng: Rng, correct: string, wrong: string[], mistakes: Record<string, string> = {}): Extract<Content, { t: "choice" }> {
  const options = shuffle(rng, [correct, ...wrong.filter((w, i) => w !== correct && wrong.indexOf(w) === i)]);
  const ms = options.map((o, i) => (mistakes[o] ? { option: i, message: mistakes[o] } : null)).filter((x): x is { option: number; message: string } => !!x);
  return { t: "choice", options, answer: [options.indexOf(correct)], ...(ms.length ? { mistakes: ms } : {}) };
}

export const LETTERS = ["A", "B", "C", "D", "E", "F"];
