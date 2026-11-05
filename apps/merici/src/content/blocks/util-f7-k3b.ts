// Helfer für Klasse 7, Kapitel 3.5–3.9 (Rechnen mit rationalen Zahlen).
// Alle Zahlen werden exakt als gekürzte Brüche n/d (d > 0) gerechnet – auch Dezimalzahlen (d = 10, 100 …).
// Angezeigt werden sie je nach Stil als ganze Zahl, Dezimalzahl (Komma) oder Bruch (FracInline).

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, NumberGap, Rng, SelectGap, Task } from "../types";
import { pick, randInt, sel, shuffle } from "./util-k1a";

export { choice, mistake, multiChoice, pick, randInt, sample, sel, shuffle, step } from "./util-k1a";

export type Draft = Omit<Task, "blockId" | "level" | "key">;

// ---------------------------------------------------------------------------
// Rationale Zahlen

export interface Q { n: number; d: number }

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function Q(n: number, d = 1): Q {
  if (d === 0) throw new Error("Nenner 0");
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g + 0, d: d / g };
}

export const add = (a: Q, b: Q) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Q, b: Q) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Q, b: Q) => Q(a.n * b.n, a.d * b.d);
export const div = (a: Q, b: Q) => Q(a.n * b.d, a.d * b.n);
export const neg = (a: Q) => Q(-a.n, a.d);
export const abs = (a: Q) => Q(Math.abs(a.n), a.d);
export const cmp = (a: Q, b: Q) => Math.sign(a.n * b.d - b.n * a.d);
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
export const sgn = (a: Q) => Math.sign(a.n);
export const isInt = (a: Q) => a.d === 1;
export const sum = (list: readonly Q[]) => list.reduce(add, Q(0));
export const prod = (list: readonly Q[]) => list.reduce(mul, Q(1));
/** Dezimalzahl aus Gleitkommawert (höchstens 4 Nachkommastellen) */
export const dq = (x: number) => Q(Math.round(x * 10000), 10000);

/** Anzahl der Nachkommastellen, falls abbrechende Dezimalzahl (sonst null) */
export function places(a: Q): number | null {
  for (let k = 0; k <= 8; k++) if ((10 ** k) % a.d === 0) return k;
  return null;
}

/** exakter Zahlenwert (ohne Rundungsartefakte) */
export function val(a: Q): number {
  const k = places(a);
  if (k === null) return a.n / a.d;
  return Number(((a.n * (10 ** k / a.d)) / 10 ** k).toFixed(k));
}

// ---------------------------------------------------------------------------
// Darstellung

/** int = ganze Zahl · dec = Dezimalzahl · frac = Bruch */
export type Sty = "int" | "dec" | "frac";

/** Text ohne Klammern: „−2,5“, „−3/4“, „7“ */
export function qs(a: Q, sty: Sty = "dec"): string {
  if (sty === "frac" && !isInt(a)) return (a.n < 0 ? "−" : "") + `${Math.abs(a.n)}/${a.d}`;
  const k = places(a);
  if (k === null) return (a.n < 0 ? "−" : "") + `${Math.abs(a.n)}/${a.d}`;
  const scaled = Math.abs(a.n) * (10 ** k / a.d);
  const int = Math.floor(scaled / 10 ** k);
  const frac = k ? String(scaled % 10 ** k).padStart(k, "0") : "";
  return (a.n < 0 ? "−" : "") + formatNumber(int) + (frac ? "," + frac : "");
}

/** negative Zahlen in Klammern: „(−2,5)“ */
export const qp = (a: Q, sty: Sty = "dec") => (a.n < 0 ? `(${qs(a, sty)})` : qs(a, sty));

/** Zahl als Inline-Liste; Brüche als FracInline, negative wahlweise in Klammern */
export function qi(a: Q, sty: Sty = "dec", paren = false): Inline[] {
  if (sty !== "frac" || isInt(a)) return [paren ? qp(a, sty) : qs(a, sty)];
  const f: Inline = { frac: { num: Math.abs(a.n), den: a.d } };
  if (a.n > 0) return [f];
  return paren ? ["(−", f, ")"] : ["−", f];
}

/** Inline-Stücke zusammenfügen (benachbarte Texte werden verbunden) */
export function ex(...pieces: (Inline | Inline[])[]): Inline[] {
  const out: Inline[] = [];
  for (const piece of pieces.flat()) {
    const last = out[out.length - 1];
    if (typeof piece === "string" && typeof last === "string") out[out.length - 1] = last + piece;
    else out.push(piece);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Lücken

/** Zahlenlücke; doppelte Fehlerhinweise und solche für die richtige Antwort werden entfernt (negative erlaubt). */
export function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap: NumberGap = { gap: "number", answer, ...extra };
  if (answer < 0) gap.signed = true;
  if (extra.mistakes) {
    const seen = new Set<number>();
    gap.mistakes = extra.mistakes.filter((item) => {
      if (Math.abs(item.value - answer) < 1e-9 || seen.has(item.value) || !Number.isFinite(item.value)) return false;
      seen.add(item.value);
      return true;
    });
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

export interface QMistake { q: Q; m: string }
export const qm = (q: Q, m: string): QMistake => ({ q, m });

/**
 * Ergebnislücke mit Vorzeichen (Minus-Taste). Brüche: Zähler (mit Vorzeichen) und Nenner als Lücken, vollständig gekürzt.
 * Die Feldbreite ist fest, damit sie weder Vorzeichen noch Stellenzahl verrät.
 */
export function gq(a: Q, sty: Sty, mistakes: QMistake[] = []): Inline[] {
  if (sty !== "frac" || isInt(a)) {
    return [num(val(a), {
      signed: true,
      decimal: sty === "dec" || !isInt(a),
      width: sty === "int" ? 3 : 5,
      mistakes: mistakes.filter((x) => places(x.q) !== null).map((x): Mistake => ({ value: val(x.q), message: x.m })),
    })];
  }
  const numM: Mistake[] = [];
  const denM: Mistake[] = [];
  for (const x of mistakes) {
    if (isInt(x.q)) continue;
    if (x.q.d === a.d) numM.push({ value: x.q.n, message: x.m });
    else if (Math.abs(x.q.n) === Math.abs(a.n)) denM.push({ value: x.q.d, message: x.m });
    else { numM.push({ value: x.q.n, message: x.m }); denM.push({ value: x.q.d, message: x.m }); }
  }
  // nicht vollständig gekürzt, aber wertgleich → Anmerkung (kostet keinen Versuch)
  return [{
    frac: {
      num: num(a.n, { signed: true, width: 3, mistakes: numM }),
      den: num(a.d, { width: 3, mistakes: denM }),
      reduce: "remark",
    },
  }];
}

export const SIGNS = ["+", "−"];

/** Gerüst (Stufe 1): erst Vorzeichen wählen, dann den Betrag eintragen. Ergebnis ≠ 0. */
export function signMag(a: Q, sty: Sty, magMistakes: QMistake[] = [], signMessage?: string): Inline[] {
  const b = abs(a);
  const signGap: SelectGap = sel(SIGNS, a.n < 0 ? 1 : 0);
  if (signMessage) signGap.mistakes = [{ option: a.n < 0 ? 0 : 1, message: signMessage }];
  return [
    signGap,
    num(val(b), {
      decimal: sty === "dec" || !isInt(a),
      width: sty === "int" ? 3 : 5,
      mistakes: magMistakes.filter((x) => places(x.q) !== null).map((x): Mistake => ({ value: val(abs(x.q)), message: x.m })),
    }),
  ];
}

/** Einfachauswahl mit gezielter Rückmeldung für jede falsche Option. */
export function choiceM(rng: Rng, correct: string, distractors: string[], message: (option: string) => string, count = 4): Content {
  const unique = distractors.filter((d, i, all) => d !== correct && all.indexOf(d) === i).slice(0, count - 1);
  const options = shuffle(rng, [correct, ...unique]);
  const answer = options.indexOf(correct);
  return { t: "choice", options, answer: [answer], mistakes: options.flatMap((option, index) => index === answer ? [] : [{ option: index, message: message(option) }]) };
}

/** Mehrfachauswahl mit gezielter Rückmeldung; isCorrect = true bedeutet, die Option fehlte. */
export function multiChoiceM(rng: Rng, correct: string[], wrong: string[], message: (option: string, isCorrect: boolean) => string): Content {
  const unique = wrong.filter((w, i, all) => !correct.includes(w) && all.indexOf(w) === i);
  const options = shuffle(rng, [...correct, ...unique]);
  const answer = correct.map((c) => options.indexOf(c));
  return { t: "choice", options, answer, multiple: true, mistakes: options.map((option, index) => ({ option: index, message: message(option, correct.includes(option)) })) };
}

/** Auswahl im Text mit gezielter Rückmeldung für jede falsche Option. */
export const selectM = (options: string[], answer: number, message: (option: string, index: number) => string): SelectGap => ({
  gap: "select", options, answer,
  mistakes: options.flatMap((option, index) => index === answer ? [] : [{ option: index, message: message(option, index) }]),
});

// ---------------------------------------------------------------------------
// Zufallszahlen

/** ganze Zahl ≠ 0 zwischen −max und max (Betrag ≥ min) */
export function rInt(rng: Rng, min: number, max: number, sign?: 1 | -1): Q {
  const s = sign ?? (rng() < 0.5 ? -1 : 1);
  return Q(s * randInt(rng, min, max));
}

/** Dezimalzahl mit 1 (oder 2) Nachkommastellen, Betrag zwischen lo und hi, keine ganze Zahl */
export function rDec(rng: Rng, lo: number, hi: number, digits: 1 | 2 = 1, sign?: 1 | -1): Q {
  const s = sign ?? (rng() < 0.5 ? -1 : 1);
  const scale = 10 ** digits;
  for (let i = 0; i < 50; i++) {
    const m = randInt(rng, Math.round(lo * scale), Math.round(hi * scale));
    if (m % 10 === 0 && digits === 2) continue;
    if (m % scale === 0) continue;
    return Q(s * m, scale);
  }
  return Q(s * (Math.round(lo * scale) + 1), scale);
}

/** echter Bruch (oder mit Betrag bis maxWhole) mit Nenner aus der Liste, gekürzt, kein Ganzes */
export function rFrac(rng: Rng, dens: readonly number[], sign?: 1 | -1, maxNumFactor = 1): Q {
  const s = sign ?? (rng() < 0.5 ? -1 : 1);
  for (let i = 0; i < 50; i++) {
    const d = pick(rng, dens);
    const n = randInt(rng, 1, d * maxNumFactor - 1);
    if (gcd(n, d) !== 1) continue;
    return Q(s * n, d);
  }
  return Q(s, 2);
}

export const flip = <T,>(rng: Rng, a: T, b: T): [T, T] => (rng() < 0.5 ? [a, b] : [b, a]);

export const coin = (rng: Rng, p = 0.5) => rng() < p;

export function shuffledNot<T>(rng: Rng, items: readonly T[], same: (a: readonly T[]) => boolean): T[] {
  let out = shuffle(rng, items);
  for (let i = 0; i < 20 && same(out); i++) out = shuffle(rng, items);
  return out;
}

// ---------------------------------------------------------------------------
// Terme: Zahlen, Rechenzeichen, Klammern – auswerten nach Vorrangregeln

export type Op = "+" | "−" | "·" | ":";
export type Tok = Q | Op | "(" | ")";
export const isQ = (t: Tok): t is Q => typeof t === "object";

/** Auswerten (Punkt vor Strich, Klammern zuerst); null bei Division durch 0 */
export function evalToks(toks: readonly Tok[]): Q | null {
  let pos = 0;
  const factor = (): Q | null => {
    const t = toks[pos++];
    if (t === "(") {
      const v = expr();
      pos++; // ")"
      return v;
    }
    if (t !== undefined && isQ(t)) return t;
    throw new Error("Term kaputt");
  };
  const term = (): Q | null => {
    let v = factor();
    while (toks[pos] === "·" || toks[pos] === ":") {
      const op = toks[pos++];
      const r = factor();
      if (v === null || r === null) v = null;
      else if (op === ":") v = r.n === 0 ? null : div(v, r);
      else v = mul(v, r);
    }
    return v;
  };
  const expr = (): Q | null => {
    let v = term();
    while (toks[pos] === "+" || toks[pos] === "−") {
      const op = toks[pos++];
      const r = term();
      if (v === null || r === null) v = null;
      else v = op === "+" ? add(v, r) : sub(v, r);
    }
    return v;
  };
  return expr();
}

/** Term als Text; negative Zahlen nach einem Rechenzeichen in Klammern */
export function toksText(toks: readonly Tok[], sty: Sty = "dec"): string {
  let out = "";
  toks.forEach((t, i) => {
    if (isQ(t)) {
      const prev = toks[i - 1];
      const bare = i === 0 || prev === "(";
      out += bare ? qs(t, sty) : qp(t, sty);
    } else if (t === "(") out += "(";
    else if (t === ")") out += ")";
    else out += ` ${t} `;
  });
  return out;
}

/** Term als Inline-Liste (für Brüche im Text) */
export function toksInline(toks: readonly Tok[], sty: Sty = "dec"): Inline[] {
  const parts: Inline[][] = toks.map((t, i) => {
    if (isQ(t)) {
      const prev = toks[i - 1];
      return qi(t, sty, !(i === 0 || prev === "("));
    }
    if (t === "(" || t === ")") return [t];
    return [` ${t} `];
  });
  return ex(...parts);
}

/** Textabsatz aus Stücken und Stück-Listen */
export const text = (...pieces: (Inline | Inline[])[]): Content => ({ t: "text", parts: ex(...pieces) });
